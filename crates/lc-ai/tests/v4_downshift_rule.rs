//! V4's two rules for the automatic box's downshifts (`VehiclePhysics::auto_downshift_suits`). The box takes the gear
//! below only once it lands at 80 % of the redline or less (or at the car's own brake point, where that is lower),
//! braking or not; the player's lift downshift keeps that only under braking. First goes in only once second is under
//! 50 % of the redline, or would lug. The paddles go their own way, a stop and a standing start are in first, and V3
//! shifts as before. The AMG is built in; the rest of the fleet is read where its export is.

use std::path::PathBuf;

use lc_ai::{MAX_GRID_CARS, SimWorld};
use lc_sim::PhysicsModel;
use lc_sim::config::builtin::VEHICLE_CODE_AMG_GT3;
use lc_sim::vehicle::{V4_AUTO_DOWNSHIFT_LAND, V4_AUTO_FIRST_GEAR_BELOW, VehicleInputs};

const DT: f64 = 0.002;
const CODE: u32 = 60;
/// The player's layer with the automatic box and clutch, the steering assist off.
const AIDS: &str = r#"{"version": 1, "levels": {"tc": 3, "tc2": 4, "tc_slip_angle": 0, "abs": 3}, "auto_shift": true, "auto_clutch": true,
    "steering": {"gamepad_assist": false, "rim_speed_deg_s": 900, "steer_ratio": 12.6}, "car": {"factory_tc": true}}"#;

/// A downshift the car took: the gear it went to, the pedal, and at the road speed then both gears' engine speeds as
/// shares of the redline.
#[derive(Debug)]
struct Down {
    to: i32,
    brake: f64,
    land: f64,
    from: f64,
    /// Whether the gear it left was lugging
    lugging: bool,
}

/// The built-in AMG, or a fleet car by its exported config, the player's layer on or off.
fn car(model: PhysicsModel, fleet: Option<(&str, &str)>, aids: bool, speed_ms: f64) -> SimWorld {
    let mut w = SimWorld::on_flat_ground().with_physics_model(model);
    if aids {
        w.set_driver_aids(0, AIDS).unwrap();
    }
    let code = match fleet {
        None => VEHICLE_CODE_AMG_GT3,
        Some((id, config)) => {
            w.register_car_config_json(CODE, &format!(r#"{{"config": {config}, "carId": "{id}"}}"#)).unwrap_or_else(|e| panic!("{id}: {e}"));
            CODE
        }
    };
    w.spawn_car(0, code, 0.0, 0.0, 0.0, 0.0, speed_ms).unwrap();
    assert!(w.cars()[0].vehicle.auto_shift, "the automatic box");
    w
}

fn step(w: &mut SimWorld, inputs: VehicleInputs) {
    let mut all = [VehicleInputs::default(); MAX_GRID_CARS];
    all[0] = inputs;
    w.step_500hz(&all);
}

fn pedals(throttle: f64, brake: f64) -> VehicleInputs {
    VehicleInputs { throttle, brake, ..VehicleInputs::default() }
}

fn gear(w: &SimWorld) -> i32 {
    w.cars()[0].vehicle.gear
}

/// Steps with these inputs for `seconds`, or until the car has stopped, noting every downshift.
fn run(w: &mut SimWorld, seconds: f64, inputs: VehicleInputs, downs: &mut Vec<Down>) {
    for _ in 0..(seconds / DT) as usize {
        let before = gear(w);
        step(w, inputs);
        let v = &w.cars()[0].vehicle;
        if v.gear < before && v.gear >= 1 {
            let redline = v.config.gearbox.gears.redline_rpm;
            // At the forward speed, as the box reads it
            let from_rpm = v.road_rpm(before, None);
            downs.push(Down {
                to: v.gear,
                brake: inputs.brake,
                land: v.road_rpm(v.gear, None) / redline,
                from: from_rpm / redline,
                lugging: from_rpm < v.auto_shift_schedule.lug_rpm,
            });
        }
        if inputs.throttle == 0.0 && v.speed_ms() < 0.5 {
            break;
        }
    }
}

/// Flat out for `flat_out_s`, then `brake` on the pedal (0 = off both pedals) to a stop.
fn to_a_stop(w: &mut SimWorld, flat_out_s: f64, brake: f64) -> Vec<Down> {
    run(w, flat_out_s, pedals(1.0, 0.0), &mut Vec::new());
    let mut downs = Vec::new();
    run(w, 60.0, pedals(0.0, brake), &mut downs);
    downs
}

/// What either rule forbids among `downs`, `cap` the landing share allowed: under braking, and for the box without
/// the player's layer (`alone`) whatever the pedals.
fn broken(downs: &[Down], cap: f64, alone: bool) -> Vec<String> {
    let mut out = Vec::new();
    for d in downs.iter().filter(|d| !d.lugging) {
        if (alone || d.brake > 0.05) && d.land > cap + 1e-3 {
            out.push(format!("lands at {:.1} % (at most {:.1} %): {d:?}", d.land * 100.0, cap * 100.0));
        }
        if d.to == 1 && d.from >= V4_AUTO_FIRST_GEAR_BELOW + 1e-3 {
            out.push(format!("first with second at {:.1} %: {d:?}", d.from * 100.0));
        }
    }
    out
}

fn landing_cap(w: &SimWorld) -> f64 {
    let v = &w.cars()[0].vehicle;
    let redline = v.config.gearbox.gears.redline_rpm;
    v.auto_shift_schedule.brake_downshift.map_or(V4_AUTO_DOWNSHIFT_LAND, |b| V4_AUTO_DOWNSHIFT_LAND.min(b.rpm / redline))
}

/// The speed at which gear `g` turns the engine at `share` of the redline.
fn speed_at(w: &SimWorld, g: i32, share: f64) -> f64 {
    let v = &w.cars()[0].vehicle;
    share * v.config.gearbox.gears.redline_rpm * 10.0 / v.road_rpm(g, Some(10.0))
}

/// The car rolling in gear `g` with that gear at `share` of the redline.
fn rolling(model: PhysicsModel, aids: bool, g: i32, share: f64) -> SimWorld {
    let mut w = SimWorld::on_flat_ground().with_physics_model(model);
    if aids {
        w.set_driver_aids(0, AIDS).unwrap();
    }
    w.spawn_car(0, VEHICLE_CODE_AMG_GT3, 0.0, 0.0, 0.0, 0.0, 30.0).unwrap();
    let speed = speed_at(&w, g, share);
    w.spawn_car(0, VEHICLE_CODE_AMG_GT3, 0.0, 0.0, 0.0, 0.0, speed).unwrap();
    w.cars_mut()[0].vehicle.gear = g;
    w
}

#[test]
fn under_braking_the_gear_below_lands_at_80_per_cent_or_less() {
    for pedal in [1.0, 0.4, 0.1] {
        let mut w = car(PhysicsModel::V4, None, false, 5.0);
        let cap = landing_cap(&w);
        let downs = to_a_stop(&mut w, 12.0, pedal);
        assert!(downs.len() >= 3, "pedal {pedal}: {downs:?}");
        let bad = broken(&downs, cap, true);
        assert!(bad.is_empty(), "pedal {pedal}:\n  {}", bad.join("\n  "));
        // V3 keeps the car's own points: the AMG's brake point is 85 % of its redline, and first comes early
        let mut w = car(PhysicsModel::V3, None, false, 5.0);
        let old = to_a_stop(&mut w, 12.0, pedal);
        assert!(old.iter().any(|d| d.to == 1 && d.from > V4_AUTO_FIRST_GEAR_BELOW), "pedal {pedal}: {old:?}");
        if pedal > 0.3 {
            assert!(old.iter().any(|d| d.land > V4_AUTO_DOWNSHIFT_LAND + 0.02), "pedal {pedal}: {old:?}");
        }
    }
}

#[test]
fn first_waits_for_second_to_fall_under_half_the_redline() {
    // Braking, and coasting with the box alone: no first with second at 50 % or more
    for brake in [0.6, 0.0] {
        let mut w = rolling(PhysicsModel::V4, false, 2, 0.62);
        let mut downs = Vec::new();
        run(&mut w, 40.0, pedals(0.0, brake), &mut downs);
        assert_eq!(downs.len(), 1, "brake {brake}: {downs:?}");
        assert!(downs[0].from < V4_AUTO_FIRST_GEAR_BELOW, "brake {brake}: {downs:?}");
    }
    // The player lifting with the driver layer, whose own downshift by drive asks the same: second is held at 60 %
    let mut w = rolling(PhysicsModel::V4, true, 2, 0.60);
    for _ in 0..500 {
        step(&mut w, pedals(0.0, 0.0));
        let v = &w.cars()[0].vehicle;
        let share = v.road_rpm(2, None) / v.config.gearbox.gears.redline_rpm;
        assert!(v.gear == 2 || share < V4_AUTO_FIRST_GEAR_BELOW, "first with second at {:.1} %", share * 100.0);
    }
}

/// Where AI laps of Spielberg and Monaco took a gear held under braking as the brake came off at turn-in, at 81-87 %
/// of the redline and 1.5-1.9 g: the car, the gear it was in and the speed (km/h).
const TURN_INS: [(&str, i32, f64); 4] =
    [("ferrari-488-gte", 3, 127.0), ("ferrari-488-gte", 4, 152.0), ("aston-vantage-gte", 3, 129.0), ("aston-vantage-gte", 4, 155.0)];

#[test]
fn a_gear_held_under_braking_does_not_drop_in_at_turn_in() {
    let Some(dir) = fleet_dir() else {
        println!("SKIP  fleet: not exported here");
        return;
    };
    for (id, from, kmh) in TURN_INS {
        let config = std::fs::read_to_string(dir.join(format!("{id}.json"))).unwrap();
        let mut w = car(PhysicsModel::V4, Some((id, &config)), false, (kmh + 40.0) / 3.6);
        w.cars_mut()[0].vehicle.gear = from;
        let cap = landing_cap(&w);
        let mut downs = Vec::new();
        while w.cars()[0].vehicle.speed_ms() * 3.6 > kmh {
            run(&mut w, DT, pedals(0.0, 0.6), &mut downs);
        }
        // Braked to turn-in, the gear is held: the one below would still land over the cap
        let v = &w.cars()[0].vehicle;
        let below = v.road_rpm(from - 1, None) / v.config.gearbox.gears.redline_rpm;
        assert_eq!(v.gear, from, "{id}: {downs:?}");
        assert!(below > cap, "{id}: {from}>{} would land at {:.1} %", from - 1, below * 100.0);
        // Off both pedals round the corner: it comes in once it fits
        downs.clear();
        let mut lat = 0.0f64;
        for _ in 0..1500 {
            run(&mut w, DT, VehicleInputs { steer: 0.15, ..VehicleInputs::default() }, &mut downs);
            lat = lat.max(w.cars()[0].vehicle.telemetry.lat_g.abs());
        }
        println!("{id:>22} {from}>{} from {:.1} % at turn-in, {lat:.2} g: {downs:?}", from - 1, below * 100.0);
        assert!(lat > 1.0, "{id}: cornering, {lat:.2} g");
        let bad = broken(&downs, cap, true);
        assert!(bad.is_empty(), "{id}:\n  {}", bad.join("\n  "));
        assert_eq!(gear(&w), from - 1, "{id}: {downs:?}");
    }
}

#[test]
fn a_second_gear_that_would_lug_still_gives_way_to_first() {
    // A car whose lug point is above the rules' two: second at 65 % of the redline lugs, and first goes in, braking or not
    for brake in [0.6, 0.0] {
        let mut w = rolling(PhysicsModel::V4, false, 2, 0.65);
        let v = &mut w.cars_mut()[0].vehicle;
        v.auto_shift_schedule.lug_rpm = 0.70 * v.config.gearbox.gears.redline_rpm;
        let mut downs = Vec::new();
        run(&mut w, 0.5, pedals(0.0, brake), &mut downs);
        assert_eq!(gear(&w), 1, "brake {brake}");
        assert!(downs[0].from > 0.6 && downs[0].lugging, "brake {brake}: {downs:?}");
    }
}

#[test]
fn the_paddles_always_win() {
    // First with second at 62 %, and third with fourth braked at a speed where third lands at 90 %
    for (from, share, brake) in [(2, 0.62, 0.0), (2, 0.62, 0.8), (4, 0.75, 0.8)] {
        let mut w = rolling(PhysicsModel::V4, true, from, share);
        step(&mut w, pedals(0.0, brake));
        assert_eq!(gear(&w), from, "the box holds gear {from}");
        step(&mut w, VehicleInputs { brake, shift_down: Some(true), ..VehicleInputs::default() });
        assert_eq!(gear(&w), from - 1, "the paddle takes gear {}", from - 1);
    }
}

#[test]
fn a_stop_and_a_standing_start_are_in_first() {
    for brake in [1.0, 0.1] {
        let mut w = car(PhysicsModel::V4, None, false, 5.0);
        to_a_stop(&mut w, 8.0, brake);
        assert_eq!(gear(&w), 1, "stopped with {brake} on the brake");
        for _ in 0..1000 {
            step(&mut w, pedals(0.0, 1.0));
        }
        assert_eq!(gear(&w), 1, "held on the brake");
        let mut gears = vec![gear(&w)];
        for _ in 0..3000 {
            step(&mut w, pedals(1.0, 0.0));
            if gears.last() != Some(&gear(&w)) {
                gears.push(gear(&w));
            }
        }
        assert!(gears.windows(2).all(|p| p[1] == p[0] + 1), "away from the stop: {gears:?}");
    }
    let w = car(PhysicsModel::V4, None, false, 0.0);
    assert_eq!(gear(&w), 1, "on the grid");
}

fn fleet_dir() -> Option<PathBuf> {
    let dir = std::env::var_os("LC_SIM_ORACLE_DIR")
        .map_or_else(|| PathBuf::from(concat!(env!("CARGO_MANIFEST_DIR"), "/../../target/lc-sim-oracle")), Into::into)
        .join("fleet");
    if dir.is_dir() {
        Some(dir)
    } else {
        assert!(std::env::var_os("LC_SIM_REQUIRE_FLEET").is_none(), "LC_SIM_REQUIRE_FLEET set but {} is missing", dir.display());
        None
    }
}

#[test]
fn every_fleet_car_keeps_both_rules() {
    let Some(dir) = fleet_dir() else {
        println!("SKIP  fleet: not exported here");
        return;
    };
    let mut cars: Vec<(String, String)> = std::fs::read_dir(&dir)
        .unwrap()
        .filter_map(Result::ok)
        .map(|e| e.path())
        .filter(|p| p.extension().is_some_and(|x| x == "json"))
        .map(|p| (p.file_stem().unwrap().to_string_lossy().into_owned(), std::fs::read_to_string(&p).unwrap()))
        .collect();
    cars.sort();
    if std::env::var_os("LC_SIM_REQUIRE_FLEET").is_some() {
        assert_eq!(cars.len(), 36, "the fleet is 36 cars");
    }
    let mut fails = Vec::new();
    for (id, config) in &cars {
        let mut shifted = 0;
        // The box alone, braking and coasting, and with the player's layer (TC, ABS and its own downshift by drive)
        for (aids, pedal) in [(false, 1.0), (false, 0.1), (false, 0.0), (true, 1.0), (true, 0.1)] {
            let mut w = car(PhysicsModel::V4, Some((id, config)), aids, 5.0);
            let cap = landing_cap(&w);
            let downs = to_a_stop(&mut w, if cfg!(debug_assertions) { 8.0 } else { 14.0 }, pedal);
            let land = downs.iter().filter(|d| !d.lugging).map(|d| d.land).fold(0.0, f64::max);
            let first = downs.iter().find(|d| d.to == 1).map(|d| d.from);
            println!(
                "{id:>22} layer {aids} pedal {pedal:.1}: {} downshifts, highest landing {:.1} %, first at second's {:?}",
                downs.len(),
                land * 100.0,
                first.map(|f| (f * 1000.0).round() / 10.0)
            );
            shifted += downs.len();
            fails.extend(broken(&downs, cap, !aids).into_iter().map(|f| format!("{id}, layer {aids}, pedal {pedal}: {f}")));
            // Held on the brake where it stopped, it is in first
            for _ in 0..1000 {
                step(&mut w, pedals(0.0, 1.0));
            }
            if w.cars()[0].vehicle.speed_ms() < 0.5 && gear(&w) != 1 {
                fails.push(format!("{id}, layer {aids}, pedal {pedal}: stopped in gear {}", gear(&w)));
            }
        }
        if shifted == 0 && *id != "ka100" {
            fails.push(format!("{id}: no downshift in any braking run"));
        }
    }
    assert!(fails.is_empty(), "{}", fails.join("\n  "));
}
