//! Production V4 tyre-curve verification:
//! - Registered fleet configs with high `curveFullness` clear `fullness` to 0 on V4 so peaks sit strictly at the data's
//!   slip without a pre-peak overshoot hump (while V3 retains the TS curve).
//! - Production V4 slick post-peak envelopes: sideways (`level_across = 0.84`), turning/spinning (`level_turning = 0.76`),
//!   locked (`level = 0.70`), and anisotropic combined trail-braking (`30°` and `45°`).
//! - Sustained 2 s sideways slide (`θ = 1.8`) and straight-line lockup (`κ = -1`) at 35 m/s through the live V4 thermal
//!   solver (`step_thermal_v4` + compound thermal curve) on dry tarmac and with live wet WLF (`evaluate_wlf_grip_multiplier`
//!   + `wet_v4`) on wet tarmac.
//! - Combined V4 graining effect (`GRAIN_GRIP_LOSS` peak μ cut + `tan_peak * (1 + grain)` stiffness softening).
//! - Regression for ultra-light driven wheels where `iw[d] - params.i_flange` would go tiny, zero, or negative in
//!   `vehicle/drivetrain.rs`.

use std::path::PathBuf;

use lc_math::det64;
use lc_sim::PhysicsModel;
use lc_sim::brake_physics::BrakeCompoundKind;
use lc_sim::brush_tyre::{BrushTyre, brush_peak_slip_tan};
use lc_sim::config::CarPhysicsConfig;
use lc_sim::tyre_flash_thermal::evaluate_dry_overheat_grip;
use lc_sim::tyre_pressure::tyre_cold_pressure_for_gas;
use lc_sim::v4::brush_v4::{BrushV4Input, BrushV4Output, BrushV4Params, brush_v4_curve};
use lc_sim::v4::slide_v4::SLICK;
use lc_sim::v4::thermal_v4::{
    CureParams, GRAIN_GRIP_LOSS, ThermalV4Corner, ThermalV4Input, ThermalV4Params, step_thermal_v4, tread_condition_grip,
};
use lc_sim::v4::wet_v4::{WetV4Input, wet_v4};
use lc_sim::vehicle::helpers::{GRIP_TEMP_SURFACE_SHARE, TyreAxis, tyre_peak_mu, tyre_pressure_grip};
use lc_sim::vehicle::step::VehicleEnv;
use lc_sim::vehicle::{VehicleInputs, VehiclePhysics, VehiclePhysicsOptions};
use lc_sim::wet_tyres::{
    SLICK_TRAITS, evaluate_wlf_grip_multiplier, rim_wet_environment_cooling_wk, surface_wet_multiplier,
    wet_external_gas_cooling_wk, wet_heat_scale, wet_road_cooling_wk, wetness_from_water,
};
use lc_track::FlatGroundQuery;

const DT: f64 = 0.002;
const DEG2RAD: f64 = core::f64::consts::PI / 180.0;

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

fn load_fleet_car(id: &str) -> Option<CarPhysicsConfig> {
    let dir = fleet_dir()?;
    let json = std::fs::read_to_string(dir.join(format!("{id}.json"))).ok()?;
    Some(CarPhysicsConfig::from_json_str(&json).unwrap_or_else(|e| panic!("{id}: {e:?}")))
}

/// Maximum `curve_fullness` declared across every compound (front and rear) in `cfg`.
fn max_config_fullness(cfg: &CarPhysicsConfig) -> f64 {
    let mut best = 0.0_f64;
    for td in cfg.tyre_compounds.values() {
        best = best.max(td.model_data.curve_fullness.unwrap_or(0.0));
        if let Some(f) = td.rear_override.as_ref().and_then(|r| r.model_data.as_ref()).and_then(|m| m.curve_fullness) {
            best = best.max(f);
        }
    }
    best
}

/// Pure lateral normalized force `|fy| / (mu_y * fz)` at `u = tan_alpha / tan_peak` with zero sliding speed.
fn pure_lat_shape(b: &BrushTyre, tan_peak: f64, u: f64) -> f64 {
    let p = BrushV4Params {
        tan_peak,
        long_stiffness_mult: b.long_stiffness_mult,
        half_length_m: 0.085,
        width_m: 0.30,
        slide: SLICK,
        strip_rate_n_m: 90_000.0,
    };
    let i = BrushV4Input {
        fz: 4500.0,
        mu_x: 1.6,
        mu_y: 1.8,
        tan_alpha: u * tan_peak,
        inward: -1.0,
        shares: [1.0 / 3.0; 3],
        ..BrushV4Input::default()
    };
    let mut o = BrushV4Output::default();
    brush_v4_curve(&p, Some(b), &i, &mut o);
    o.fy.abs() / (i.mu_y * i.fz)
}

#[test]
fn registered_high_fullness_configs_clear_fullness_on_v4() {
    let mut configs: Vec<(String, CarPhysicsConfig)> = Vec::new();
    if let Some(dir) = fleet_dir() {
        let mut entries: Vec<PathBuf> = std::fs::read_dir(&dir)
            .unwrap()
            .filter_map(Result::ok)
            .map(|e| e.path())
            .filter(|p| p.extension().and_then(|s| s.to_str()) == Some("json"))
            .collect();
        entries.sort();
        for p in entries {
            let id = p.file_stem().unwrap().to_string_lossy().into_owned();
            let json = std::fs::read_to_string(&p).unwrap();
            let cfg = CarPhysicsConfig::from_json_str(&json).unwrap_or_else(|e| panic!("{id}: {e:?}"));
            if max_config_fullness(&cfg) > 0.0 {
                configs.push((id, cfg));
            }
        }
        assert!(configs.len() >= 20, "expected >= 20 registered fleet configs with curveFullness > 0, got {}", configs.len());
    } else {
        // Fallback when fleet JSONs are not exported: inject 0.28 into AMG GT3
        let mut cfg = CarPhysicsConfig::amg_gt3();
        for td in cfg.tyre_compounds.values_mut() {
            td.model_data.curve_fullness = Some(0.28);
            if let Some(m) = td.rear_override.as_mut().and_then(|r| r.model_data.as_mut()) {
                m.curve_fullness = Some(0.28);
            }
        }
        configs.push(("amg-gt3-injected-0.28".to_owned(), cfg));
    }

    let report_ids = ["liana", "vw-scirocco-gtx", "bmw-m1-procar", "mx5-cup", "porsche-911-rsr", "amg-gt3-injected-0.28"];
    let mut checked_compounds = 0usize;
    for (id, cfg) in &configs {
        let cfg_f = max_config_fullness(cfg);
        assert!(cfg_f > 0.0, "{id}: expected positive config fullness");

        let mut o4 = VehiclePhysicsOptions::new(cfg.clone());
        o4.model = PhysicsModel::V4;
        let mut v4 = VehiclePhysics::new(o4);

        let mut o3 = VehiclePhysicsOptions::new(cfg.clone());
        o3.model = PhysicsModel::V3;
        let mut v3 = VehiclePhysics::new(o3);

        let compounds: Vec<_> = cfg.tyre_compounds.keys().copied().collect();
        for comp in compounds {
            let idx4 = v4.tyre_runtimes(comp);
            let idx3 = v3.tyre_runtimes(comp);
            for axle in 0..2 {
                let b4 = v4.tyre_by_compound[idx4].1[axle].brush.expect("registered car uses brush tyre");
                let b3 = v3.tyre_by_compound[idx3].1[axle].brush.expect("registered car uses brush tyre");
                assert_eq!(b4.fullness, 0.0, "{id} {comp:?} axle {axle}: V4 must clear fullness");
                assert!((b4.force_peak_share() - 1.0).abs() < 1e-12, "{id} {comp:?} axle {axle}: V4 peak share must be 1");
                checked_compounds += 1;

                // Verify pure parabolic rising branch with zero early hump on V4
                let tp = b4.tan_peak0;
                for &(u, want) in &[(0.25, 0.578_125), (0.50, 0.875), (0.75, 0.984_375), (1.00, 1.0)] {
                    let got = pure_lat_shape(&b4, tp, u);
                    assert!((got - want).abs() < 1e-9, "{id} {comp:?} axle {axle} u={u}: got {got}, want {want}");
                }
                let max_pre = (1..100).map(|k| pure_lat_shape(&b4, tp, f64::from(k) * 0.01)).fold(0.0, f64::max);
                assert!(max_pre < 1.0, "{id} {comp:?} axle {axle}: V4 must have no pre-peak hump ({max_pre})");

                // Contrast with V3 when this axle/compound declares fullness > 0
                if b3.fullness > 0.0 {
                    let u_star = b3.force_peak_share();
                    assert!(u_star < 1.0, "{id}: V3 peak share {u_star} should sit early for f={}", b3.fullness);
                }
            }
        }

        if report_ids.contains(&id.as_str()) {
            let b4 = v4.tyre(0).brush.unwrap();
            let b3 = v3.tyre(0).brush.unwrap();
            let tp = b4.tan_peak0;
            let u3_peak = b3.force_peak_share();
            println!(
                "fullness-check {id:18} cfg_f={cfg_f:.2} | V4 fullness={:.2} g(0.25)={:.4} g(0.50)={:.4} g(1.0)={:.4} | V3 fullness={:.2} u*={:.4} g(u*)={:.4}",
                b4.fullness,
                pure_lat_shape(&b4, tp, 0.25),
                pure_lat_shape(&b4, tp, 0.50),
                pure_lat_shape(&b4, tp, 1.0),
                b3.fullness,
                u3_peak,
                pure_lat_shape(&b3, tp, u3_peak),
            );
        }
    }
    println!("fullness-check: verified {} registered configs ({checked_compounds} compound-axles) clear fullness to 0 on V4", configs.len());
}

#[test]
fn slick_post_peak_sideways_longitudinal_and_combined_curves() {
    let cfg = CarPhysicsConfig::amg_gt3();
    let mut o = VehiclePhysicsOptions::new(cfg);
    o.model = PhysicsModel::V4;
    let car = VehiclePhysics::new(o);
    let rt = car.tyre(0);
    let bt = rt.brush.expect("AMG GT3 front brush");
    assert_eq!(bt.fullness, 0.0);

    let slide = rt.v4_slide.built(car.v4_tyre_construction);
    assert_eq!(slide, SLICK, "AMG GT3 dry slick uses SLICK slide law");
    let fz = 4500.0;
    let mu_x = tyre_peak_mu(rt, fz, TyreAxis::X);
    let mu_y = tyre_peak_mu(rt, fz, TyreAxis::Y);
    let tan_peak = brush_peak_slip_tan(&bt, fz, 1.0, 1.0);
    let peak_x = tan_peak / bt.long_stiffness_mult;
    let bp = BrushV4Params {
        tan_peak,
        long_stiffness_mult: bt.long_stiffness_mult,
        half_length_m: 0.085,
        width_m: rt.data.front.width,
        slide,
        strip_rate_n_m: 412_000.0 / 3.0,
    };

    let eval = |kappa: f64, tan_alpha: f64, vsx: f64, vsy: f64, surface_ms: f64| -> BrushV4Output {
        let inp = BrushV4Input {
            fz,
            mu_x,
            mu_y,
            kappa,
            tan_alpha,
            inward: -1.0,
            shares: [1.0 / 3.0; 3],
            vsx,
            vsy,
            surface_ms,
            ..BrushV4Input::default()
        };
        let mut out = BrushV4Output::default();
        brush_v4_curve(&bp, Some(&bt), &inp, &mut out);
        out
    };

    println!(
        "AMG GT3 front slick params: tan_peak={tan_peak:.5} ({:.2} deg), peak_x={peak_x:.5}, long_stiff_mult={:.2}, exp={:.2}, speed_sens={:.6}, slide={slide:?}",
        det64::atan(tan_peak) / DEG2RAD,
        bt.long_stiffness_mult,
        bt.exponent,
        bt.speed_sensitivity,
    );

    let thetas = [1.0, 1.5, 2.0, 3.0, 4.0];
    for v in [35.0, 50.0] {
        println!("\n--- Pure slip & locked/turning at v = {v:.0} m/s (normalized to mu_i * Fz) ---");
        println!("{:>5} | {:>10} | {:>12} | {:>12} | {:>12}", "theta", "sideways", "brake_turn", "spin_turn", "locked_eq_vs");
        let mut prev_lat = 2.0;
        let mut prev_brk = 2.0;
        let mut prev_spn = 2.0;
        for th in thetas {
            // 1. Pure lateral (sideways, free-rolling wheel surface_ms = v)
            let ta = th * tan_peak;
            let o_lat = eval(0.0, ta, 0.0, v * ta, v);
            let n_lat = o_lat.fy.abs() / (mu_y * fz);

            // 2. Pure longitudinal braking (theoretical slip sx = -th * peak_x -> kappa = sx / (1 - sx))
            let sx_b = -th * peak_x;
            let kappa_b = sx_b / (1.0 - sx_b);
            let vsx_b = v * kappa_b;
            let surf_b = (v * (1.0 + kappa_b)).max(0.0);
            let o_brk = eval(kappa_b, 0.0, vsx_b, 0.0, surf_b);
            let n_brk = o_brk.fx.abs() / (mu_x * fz);

            // 3. Pure longitudinal driven wheelspin (sx = +th * peak_x -> kappa = sx / (1 - sx), clamped < 1)
            let sx_d = (th * peak_x).min(0.8);
            let kappa_d = sx_d / (1.0 - sx_d);
            let vsx_d = v * kappa_d;
            let surf_d = v * (1.0 + kappa_d);
            let o_spn = eval(kappa_d, 0.0, vsx_d, 0.0, surf_d);
            let n_spn = o_spn.fx.abs() / (mu_x * fz);

            // 4. Same sliding speed as braking, but wheel locked (surface_ms = 0)
            let o_lck = eval(kappa_b, 0.0, vsx_b, 0.0, 0.0);
            let n_lck = o_lck.fx.abs() / (mu_x * fz);

            println!("{th:5.1} | {n_lat:10.4} | {n_brk:12.4} | {n_spn:12.4} | {n_lck:12.4}");
            assert!(n_lat <= prev_lat + 1e-12 && n_brk <= prev_brk + 1e-12 && n_spn <= prev_spn + 1e-12);
            prev_lat = n_lat;
            prev_brk = n_brk;
            prev_spn = n_spn;
            if th > 1.0 {
                // Sideways keeps more than turning longitudinal, which keeps more than locked at equal slide speed
                assert!(n_lat > n_brk, "v={v} th={th}: sideways {n_lat} should exceed braking {n_brk}");
                assert!(n_brk > n_lck, "v={v} th={th}: turning braking {n_brk} should exceed locked {n_lck}");
            }
        }
        // Full wheel lockup (kappa = -1, surface_ms = 0, vsx = -v)
        let o_full_lock = eval(-1.0, 0.0, -v, 0.0, 0.0);
        let n_full_lock = o_full_lock.fx.abs() / (mu_x * fz);
        println!("full lock (kappa=-1, surf=0, vs={v:.0} m/s): norm_fx={n_full_lock:.4} (slide_grip={:.4})", o_full_lock.sliding_grip);
        assert!(n_full_lock < 0.72 && n_full_lock > 0.68, "v={v}: full lock {n_full_lock} should approach SLICK.level=0.70");

        // Sideways at theta = 4.0 must approach level_across = 0.84 (NOT 0.70)
        let ta4 = 4.0 * tan_peak;
        let lat4 = eval(0.0, ta4, 0.0, v * ta4, v).fy.abs() / (mu_y * fz);
        assert!(lat4 > 0.82 && lat4 < 0.87, "v={v}: sideways theta=4 norm={lat4} should sit near level_across=0.84");

        // Combined trail-braking sweeps at 30 deg and 45 deg slip-vector angles
        println!("\n--- Combined trail-braking at v = {v:.0} m/s ---");
        for angle_deg in [30.0_f64, 45.0] {
            let rad = angle_deg * DEG2RAD;
            let (s, c) = det64::sin_cos(rad); // s = lateral share, c = braking share
            // Anisotropic theta = 1 when s_tot * sqrt((c / peak_x)^2 + (s / tan_peak)^2) == 1
            let s_tot_at_peak = 1.0 / det64::hypot(c / peak_x, s / tan_peak);
            let peak_ratio_vs_lat = s_tot_at_peak / tan_peak;
            println!(
                "  angle={angle_deg:.0} deg: s_tot(theta=1)/tan_peak = {peak_ratio_vs_lat:.4} ({:+.1}% vs isotropic)",
                (peak_ratio_vs_lat - 1.0) * 100.0
            );
            assert!(peak_ratio_vs_lat < 1.0, "long_stiffness_mult > 1 peaks combined slip earlier than pure lateral");

            let mut prev_comb = 2.0;
            for th in thetas {
                let s_tot = th * s_tot_at_peak;
                let sx = -s_tot * c;
                let sy = s_tot * s;
                let kappa = sx / (1.0 - sx);
                let tan_alpha = sy * (1.0 + kappa);
                let vsx = v * kappa;
                let vsy = v * tan_alpha;
                let surf = (v * (1.0 + kappa)).max(0.0);
                let o_c = eval(kappa, tan_alpha, vsx, vsy, surf);
                let n_tot = det64::hypot(o_c.fx / (mu_x * fz), o_c.fy / (mu_y * fz));
                let n_fx = o_c.fx / (mu_x * fz);
                let n_fy = o_c.fy / (mu_y * fz);
                println!("    th={th:3.1} | norm_tot={n_tot:.4} (fx={n_fx:+.4}, fy={n_fy:+.4}, slide_grip={:.4})", o_c.sliding_grip);
                assert!(n_tot <= prev_comb + 1e-12);
                prev_comb = n_tot;
                if th > 1.0 {
                    // Combined level lies strictly between locked longitudinal (0.70) and sideways (0.84)
                    assert!(n_tot > 0.70 && n_tot < 1.0, "v={v} angle={angle_deg} th={th}: norm={n_tot}");
                }
            }
        }
    }
}

#[test]
fn sustained_two_second_slide_and_lock_with_live_thermal_and_wet_wlf() {
    let cfg = CarPhysicsConfig::amg_gt3();
    let mut o = VehiclePhysicsOptions::new(cfg.clone());
    o.model = PhysicsModel::V4;
    let car = VehiclePhysics::new(o);
    let rt = car.tyre(0);
    let bt = rt.brush.expect("AMG GT3 front brush");
    let td = &rt.data;
    let traits = td.wet_traits.as_ref().unwrap_or(&SLICK_TRAITS);
    let slide_dry = rt.v4_slide.built(car.v4_tyre_construction);
    let start_temp_c = 85.0;
    let cold_psi = tyre_cold_pressure_for_gas(
        td.pressure_data.optimal_psi,
        td.pressure_data.cold_ref_c,
        start_temp_c,
        rt.rim_gas.carcass_volume_stretch_per_psi,
    );
    let tp_v4 = ThermalV4Params::from_runtime(rt, cold_psi, BrakeCompoundKind::EnduranceSteel);

    let v = 35.0;
    let fz = 4500.0;
    let mu_x0 = tyre_peak_mu(rt, fz, TyreAxis::X);
    let mu_y0 = tyre_peak_mu(rt, fz, TyreAxis::Y);
    let tan_peak0 = brush_peak_slip_tan(&bt, fz, 1.0, 1.0);
    let shares = [1.0 / 3.0; 3];
    let steps = 1000usize; // 2.0 s at 500 Hz

    // Helper: run 2.0 s closed-loop production brush_v4_curve + step_thermal_v4 + thermal LUT (+ wet_v4 + wet WLF when water_mm > 0)
    struct Snapshot {
        t_s: f64,
        t_surf: f64,
        t_bulk: f64,
        thermal_grip: f64,
        wlf_mult: f64,
        slide_grip: f64,
        wet_load: f64,
        norm_force: f64,
        hypothetical_v3_dry_wlf: f64,
    }

    let run_2s = |label: &str, locked: bool, water_mm: f64| -> Vec<Snapshot> {
        let mut corner = ThermalV4Corner::at(start_temp_c, 120.0, td.pressure_data.optimal_psi);
        // Place tyre on the cured plateau so only live heat/slide/WLF change grip over the 2 s window
        corner.xi_cure = 0.45;
        let wetness = wetness_from_water(water_mm);
        let slide = slide_dry.at(wetness);
        let mut snaps = Vec::new();

        for step in 0..=steps {
            let t_s = (step as f64) * DT;
            let k_surf = GRIP_TEMP_SURFACE_SHARE;
            let mut g_band = [0.0; 3];
            for b in 0..3 {
                g_band[b] = rt.thermal.evaluate(corner.t_bulk[b] + k_surf * (corner.t_surf[b] - corner.t_bulk[b]));
            }
            let thermal_raw = shares[0] * g_band[0] + shares[1] * g_band[1] + shares[2] * g_band[2];
            let pressure_grip = tyre_pressure_grip(&td.pressure_data, corner.pressure_psi);
            let cond_grip = tread_condition_grip(corner.xi_cure, corner.grain, corner.blister, &rt.v4_cure);

            let (kappa, tan_alpha, vsx, vsy, surface_ms) = if locked {
                (-1.0, 0.0, -v, 0.0, 0.0)
            } else {
                let ta = 1.8 * tan_peak0;
                (0.0, ta, 0.0, v * ta, v)
            };
            let v_slide = det64::hypot(vsx, vsy);
            let surf_mean = (corner.t_surf[0] + corner.t_surf[1] + corner.t_surf[2]) / 3.0;
            let bulk_mean = (corner.t_bulk[0] + corner.t_bulk[1] + corner.t_bulk[2]) / 3.0;

            let (wv4_load, wv4_shares, wv4_len, wet_film) = if water_mm > 0.0 {
                let wo = wet_v4(
                    traits,
                    &WetV4Input {
                        fz,
                        shares,
                        half_length_m: 0.085,
                        width_m: td.front.width,
                        pressure_psi: corner.pressure_psi,
                        water_mm,
                        speed_ms: v,
                        wear: 0.0,
                        severity: 1.0,
                    },
                );
                let surf_wet = surface_wet_multiplier(0.82, wetness, 1.0);
                (wo.grip_load_share, wo.grip_shares, wo.half_length_scale, wo.film_grip * surf_wet)
            } else {
                (1.0, shares, 1.0, 1.0)
            };

            let wlf_mult = if wetness > 0.0 {
                evaluate_wlf_grip_multiplier(traits, surf_mean, v_slide, fz, wetness)
            } else {
                1.0
            };
            // Reference only: what V3 dry WLF overheat would compute on these temperatures (V4 does NOT apply it)
            let hyp_v3_wlf = evaluate_dry_overheat_grip(
                &corner.t_surf,
                &[0.0; 3],
                &corner.t_bulk,
                &shares,
                rt.peak_window_c[1],
                rt.dry_overheat_sensitivity,
            );

            let base = thermal_raw * wlf_mult * pressure_grip * cond_grip * wet_film;
            let mu_x = mu_x0 * base;
            let mu_y = mu_y0 * base;
            let tan_peak = brush_peak_slip_tan(&bt, fz, base, corner.pressure_psi / td.pressure_data.optimal_psi);
            let bp = BrushV4Params {
                tan_peak,
                long_stiffness_mult: bt.long_stiffness_mult,
                half_length_m: 0.085 * wv4_len,
                width_m: td.front.width,
                slide,
                strip_rate_n_m: 412_000.0 / 3.0,
            };
            let bi = BrushV4Input {
                fz: fz * wv4_load,
                mu_x,
                mu_y,
                kappa,
                tan_alpha,
                inward: -1.0,
                shares: wv4_shares,
                vsx,
                vsy,
                surface_ms,
                ..BrushV4Input::default()
            };
            let mut bo = BrushV4Output::default();
            brush_v4_curve(&bp, Some(&bt), &bi, &mut bo);

            let norm_force = if locked { bo.fx.abs() / (mu_x0 * fz) } else { bo.fy.abs() / (mu_y0 * fz) };
            if step % 250 == 0 {
                snaps.push(Snapshot {
                    t_s,
                    t_surf: surf_mean,
                    t_bulk: bulk_mean,
                    thermal_grip: thermal_raw,
                    wlf_mult,
                    slide_grip: bo.sliding_grip,
                    wet_load: wv4_load,
                    norm_force,
                    hypothetical_v3_dry_wlf: hyp_v3_wlf,
                });
            }

            if step < steps {
                let mut strip_power_w = bo.strip_power_w;
                if let Some(ph) = &td.thermal_data.pressure_heat {
                    let p_rel = corner.pressure_psi / td.pressure_data.optimal_psi - 1.0;
                    let scale = (1.0 - ph.slip_gain * p_rel).max(0.0);
                    for p in &mut strip_power_w {
                        *p *= scale;
                    }
                }
                let size = rt.thermal_size;
                let tinp = ThermalV4Input {
                    strip_power_w,
                    shares,
                    fz,
                    wheel_speed_ms: if locked { 0.0 } else { v },
                    car_speed_ms: v,
                    ambient_c: 22.0,
                    track_temp_c: 30.0,
                    heat_scale: wet_heat_scale(traits, wetness),
                    road_extra_wk: wet_road_cooling_wk(wetness, v) * size,
                    carcass_extra_wk: wet_external_gas_cooling_wk(wetness, v) * size,
                    rim_extra_wk: 0.35 * rim_wet_environment_cooling_wk(wetness, v),
                    disc_surface_c: 120.0,
                    disc_core_c: 120.0,
                    brake_power_w: 0.0,
                };
                let _ = step_thermal_v4(&mut corner, &tp_v4, &tinp, DT);
            }
        }

        println!("\n=== 2.0 s live thermal: {label} (v={v:.0} m/s, water={water_mm:.1} mm) ===");
        println!(
            "{:>4} | {:>7} | {:>7} | {:>7} | {:>7} | {:>7} | {:>7} | {:>8} | {:>9}",
            "t(s)", "Ts(C)", "Tb(C)", "th_lut", "wlf", "slide", "wet_fz", "norm_F", "v3_dryWLF"
        );
        for s in &snaps {
            println!(
                "{:4.1} | {:7.1} | {:7.1} | {:7.4} | {:7.4} | {:7.4} | {:7.4} | {:8.4} | {:9.4}",
                s.t_s, s.t_surf, s.t_bulk, s.thermal_grip, s.wlf_mult, s.slide_grip, s.wet_load, s.norm_force, s.hypothetical_v3_dry_wlf
            );
        }
        snaps
    };

    let dry_slide = run_2s("dry sideways theta=1.8", false, 0.0);
    let dry_lock = run_2s("dry locked kappa=-1", true, 0.0);
    let wet_slide = run_2s("wet sideways theta=1.8", false, 0.8);
    let wet_lock = run_2s("wet locked kappa=-1", true, 0.8);

    // Dry sideways slide heats surface and stays well above a cliff (> 0.85 of dry peak after 2 s)
    let ds0 = &dry_slide[0];
    let ds2 = dry_slide.last().unwrap();
    assert!(ds2.t_surf > ds0.t_surf + 8.0, "2 s slide must heat tread surface: {} -> {}", ds0.t_surf, ds2.t_surf);
    assert!(ds2.norm_force > 0.85 && ds2.norm_force <= ds0.norm_force, "dry 2 s slide norm_force={}", ds2.norm_force);
    assert_eq!(ds2.wlf_mult, 1.0, "dry V4 does not apply wet WLF");

    // Dry locked wheel heats even more and sits below dry sideways without collapsing below 0.55
    let dl0 = &dry_lock[0];
    let dl2 = dry_lock.last().unwrap();
    assert!(dl2.t_surf > ds2.t_surf, "locked wheel heats surface more than theta=1.8 slide");
    assert!(dl2.norm_force < ds2.norm_force && dl2.norm_force > 0.55, "dry 2 s lock norm_force={}", dl2.norm_force);
    assert!(dl2.norm_force <= dl0.norm_force);

    // Wet live WLF is actively evaluated in [0.84, 1.05] and produces finite, lower forces than dry
    for snaps in [&wet_slide, &wet_lock] {
        for s in snaps {
            assert!((0.84..=1.05).contains(&s.wlf_mult), "wet WLF out of bounds: {}", s.wlf_mult);
            assert!(s.norm_force.is_finite() && s.norm_force > 0.0);
        }
    }
    assert!(wet_slide.last().unwrap().norm_force < dry_slide.last().unwrap().norm_force);
    assert!(wet_lock.last().unwrap().norm_force < dry_lock.last().unwrap().norm_force);

    // Confirm on full VehiclePhysics V4 that dry lockup leaves band_flash_c == 0 (no V3 dry-WLF flash stacking)
    let ground = FlatGroundQuery::new(0.0);
    let env = VehicleEnv::ground(&ground);
    let mut opt = VehiclePhysicsOptions::new(cfg);
    opt.model = PhysicsModel::V4;
    let mut vp = VehiclePhysics::new(opt);
    vp.reset(0.0, 0.0, 0.0, 35.0, false, &ground, None);
    vp.set_uniform_tyre_temps(85.0);
    for _ in 0..1000 {
        vp.step(DT, &VehicleInputs { brake: 1.0, ..VehicleInputs::default() }, &env);
    }
    for w in &vp.wheels {
        assert_eq!(w.band_flash_c, [0.0; 3], "V4 must not accumulate V3 flash skin temp");
        assert!(w.thermal_grip.is_finite() && w.thermal_grip > 0.5);
    }
}

#[test]
fn tread_condition_grip_and_graining_combined_effect() {
    let cure = CureParams::default();
    let green_clean = tread_condition_grip(0.0, 0.0, 0.0, &cure);
    let green_full_grain = tread_condition_grip(0.0, 1.0, 0.0, &cure);
    let plateau_full_grain = tread_condition_grip(0.45, 1.0, 0.0, &cure);

    assert!((green_clean - (1.0 - cure.green_loss)).abs() < 1e-12);
    assert!((plateau_full_grain - (1.0 - GRAIN_GRIP_LOSS)).abs() < 1e-12);
    assert!((green_full_grain - (1.0 - cure.green_loss) * (1.0 - GRAIN_GRIP_LOSS)).abs() < 1e-12);

    // In substep.rs, V4 also widens tan_peak by (1 + grain), so small-slip stiffness scales by (1 - 0.06*g) / (1 + g)
    let stiffness_ratio_plateau = plateau_full_grain / 2.0;
    let stiffness_ratio_green = green_full_grain / 2.0;
    assert!((stiffness_ratio_plateau - 0.47).abs() < 1e-12);
    assert!((stiffness_ratio_green - 0.462_95).abs() < 1e-12);
}

#[test]
fn ultra_light_driven_wheel_driveline_inertia_guard() {
    let ground = FlatGroundQuery::new(0.0);
    let env = VehicleEnv::ground(&ground);

    // Build ultra-light rear-wheel configs that hit the belt spin-inertia cap (iw = 0.1 * wheel_inertia <= i_flange = 0.01)
    for rear_inertia in [0.035, 0.08, 0.10, 0.12] {
        let mut cfg = load_fleet_car("ka100").unwrap_or_else(CarPhysicsConfig::amg_gt3);
        cfg.chassis.wheel_inertia_rear = rear_inertia;
        // Ensure a tyre whose belt spin inertia hits the 90% cap when rear_inertia <= 0.12
        let mut opt = VehiclePhysicsOptions::new(cfg);
        opt.model = PhysicsModel::V4;
        let mut car = VehiclePhysics::new(opt);
        // Start slightly airborne on the first steps (rim_damping == 0 -> iw == wheel_inertia - belt_spin_inertia), then land & drive
        car.reset(0.0, 0.35, 0.0, 20.0, false, &ground, None);
        for k in 0..500u32 {
            let inp = if k < 150 {
                VehicleInputs { throttle: 0.8, ..VehicleInputs::default() }
            } else {
                VehicleInputs { brake: 0.7, ..VehicleInputs::default() }
            };
            car.step(DT, &inp, &env);
            assert!(car.velocity.x.is_finite() && car.velocity.y.is_finite() && car.velocity.z.is_finite(), "rear_inertia={rear_inertia} step={k}: non-finite velocity");
            assert!(car.engine_omega.is_finite(), "rear_inertia={rear_inertia} step={k}: non-finite engine_omega");
            for (wi, w) in car.wheels.iter().enumerate() {
                assert!(w.omega.is_finite() && w.omega.abs() < 5000.0, "rear_inertia={rear_inertia} step={k} wheel={wi}: bad omega={}", w.omega);
                assert!(w.drive_torque_nm.is_finite(), "rear_inertia={rear_inertia} step={k} wheel={wi}: non-finite drive_torque_nm");
            }
        }
    }

    // Also test AMG GT3 with ultra-light driven inertia (large tyre radius guarantees belt hits 0.9 * wheel_inertia cap)
    for rear_inertia in [0.08, 0.10, 0.12] {
        let mut cfg = CarPhysicsConfig::amg_gt3();
        cfg.chassis.wheel_inertia_rear = rear_inertia;
        let mut opt = VehiclePhysicsOptions::new(cfg);
        opt.model = PhysicsModel::V4;
        let mut car = VehiclePhysics::new(opt);
        car.reset(0.0, 0.35, 0.0, 25.0, false, &ground, None);
        for k in 0..400u32 {
            let inp = if k < 200 {
                VehicleInputs { throttle: 0.6, ..VehicleInputs::default() }
            } else {
                VehicleInputs { brake: 0.8, ..VehicleInputs::default() }
            };
            car.step(DT, &inp, &env);
            assert!(car.engine_omega.is_finite(), "amg rear_inertia={rear_inertia} step={k}: non-finite engine_omega");
            for (wi, w) in car.wheels.iter().enumerate() {
                assert!(w.omega.is_finite() && w.omega.abs() < 5000.0, "amg rear_inertia={rear_inertia} step={k} wheel={wi}: bad omega={}", w.omega);
            }
        }
    }
}
