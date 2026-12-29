/**
 * Race A, B and C from Monday 4 January 2027, 52 weeks, written by scripts/online/plan-race-year.ts: the real race
 * weekends (scripts/online/race-weekends-2027.ts) in the nearest car, every other day from all the pairs that race. A
 * circuit and a car each ("monaco lc26", series-pairs.ts); after a bar the pair that races while the circuit isn't in
 * the game or is on hold. Never edit a week that has begun.
 *
 * Plain data, no imports: only the Worker and the checks read it (series-rotation.ts).
 */
export interface RaceWeek {
  /** Monday to Sunday */
  a: readonly string[];
  b: readonly string[];
  /** The whole week */
  c: string;
}

export const RACE_YEAR_2027: readonly RaceWeek[] = [
  // 4 Jan
  {
    a: ["grobnik ferrari-488-gte", "barbagallo nissan-gtr-gt1", "sachsenring_short legends-car", "oschersleben aston-vantage-gte", "riverside_short vw-scirocco-gtx", "vir_grand_east amg-gt3", "las_vegas lc25"],
    b: ["chang mx5-gt4", "rwanda_official_short lc-gt3", "korea_short ligier-jsp4", "okayama ferrari-488-gte", "qiddiya lc26", "sebring audi-r8-hit", "lusail lc-lmdh"],
    c: "watkins_glen porsche-911-rsr",
  },
  // 11 Jan
  {
    a: ["road_america porsche-911-rsr", "hokkaido nissan-r33-jgtc", "barbagallo ligier-jsp4", "okayama_piper nissan-r32-jtcc", "spielberg oreca-07", "monaco f1-2007", "riverside lc26"],
    b: ["willow_springs nissan-gtr-gt1", "jeddah f1-2007", "norisring amg-gt3", "rwanda_official vanwall-680", "vir_grand_west bmw-m6-gt3", "oschersleben aston-vantage-gte", "las_vegas lc25"],
    c: "istanbul_park ferrari-488-gte",
  },
  // 18 Jan. The Roar Before the 24 and the MX-5 Cup at Daytona
  {
    a: ["road_america audi-r8-hit", "sachsenring nissan-gtr-gt1", "rwanda_official_short lc-gt3", "bridgehampton bmw-m4-gt3", "norisring bmw-m1-procar", "daytona mx5-cup", "spielberg bmw-m6-gt3"],
    b: ["yas_marina_gp lc26", "mugello ferrari-488-gte", "watkins_glen porsche-911-rsr", "hokkaido nissan-r33-jgtc", "vir_north mx5-cup", "sebring vanwall-680", "daytona oreca-07"],
    c: "valencia mtr-496r",
  },
  // 25 Jan. IMSA: the Rolex 24 at Daytona
  {
    a: ["jeddah f1-2007", "vir_south liana", "las_vegas zonda-c12r", "sebring porsche-911-rsr", "okayama ferrari-488-gte", "bridgehampton aston-vantage-gte", "norisring lc-gt3"],
    b: ["monaco zonda-c12r", "valencia mtr-496r", "barbagallo ligier-jsp4", "las_vegas f1-2007", "istanbul_park lc-lmdh", "willow_springs lc26", "jeddah lc25"],
    c: "daytona amg-gt3",
  },
  // 1 Feb
  {
    a: ["road_america ligier-jsp4", "valencia mtr-496r", "grobnik lc26", "spielberg_south fr35-2014", "hokkaido_east nissan-r32-jtcc", "watkins_glen oreca-07", "chang bmw-m4-gt3"],
    b: ["watkins_glen_short mx5-gt4", "rwanda_official_short bmw-m4-gt3", "hokkaido_west mx5-cup", "okayama nissan-r33-jgtc", "barbagallo nissan-gtr-gt1", "willow_springs aston-vantage-gte", "madring lc26"],
    c: "vir_grand_west bmw-m6-gt3",
  },
  // 8 Feb
  {
    a: ["istanbul_park ferrari-488-gte", "riverside_nascar chaparral-2d", "sachsenring_short cat04", "las_vegas f1-2007", "bridgehampton bmw-m6-gt3", "willow_springs aston-vantage-gte", "sebring audi-r8-hit"],
    b: ["watkins_glen_short euronascar", "road_america audi-r8-hit", "jeddah mtr-496r", "grobnik ferrari-488-gte", "las_vegas zonda-c12r", "sachsenring amg-gt3", "norisring lc-gt3"],
    c: "qiddiya lc26",
  },
  // 15 Feb. NASCAR: the Daytona 500
  {
    a: ["korea_short ligier-jsp4", "okayama_piper mx5-gt4", "spielberg_south mclaren-mp4-13", "rwanda_official lc26", "speedvegas zonda-c12r", "daytona_oval copa-montana", "valencia lc25"],
    b: ["rwanda_official_short lc26", "lusail lc-lmdh", "chang mx5-gt4", "willow_springs nissan-gtr-gt1", "okayama ferrari-488-gte", "spielberg amg-gt3", "daytona_oval copa-montana"],
    c: "oschersleben aston-vantage-gte",
  },
  // 22 Feb. Porsche Sprint Challenge: Sebring
  {
    a: ["istanbul_park lc-lmdh", "okayama nissan-r33-jgtc", "watkins_glen porsche-934-rsr", "mugello amg-gt3", "spielberg_south chaparral-2d-67", "madring lc26", "riverside nissan-gtr-gt1"],
    b: ["sachsenring bmw-m6-gt3", "korea_short ligier-jsp4", "rwanda_official_short lc-gt3", "monaco lc26", "jeddah f1-2007", "norisring amg-gt3", "sebring porsche-911-rsr"],
    c: "valencia lc25",
  },
  // 1 Mar
  {
    a: ["monaco zonda-c12r", "sachsenring bmw-m6-gt3", "vir_patriot_reverse mtr-496r", "istanbul_park f1-2007", "sebring vanwall-680", "road_america_moto lc-lmdh", "jeddah lc25"],
    b: ["oschersleben aston-vantage-gte", "watkins_glen_short copa-montana", "las_vegas lc25", "mugello ferrari-488-gte", "hokkaido nissan-r33-jgtc", "vir_grand_west bmw-m6-gt3", "daytona oreca-07"],
    c: "rwanda_official lc26",
  },
  // 8 Mar
  {
    a: ["chang mx5-gt4", "watkins_glen porsche-911-rsr", "willow_springs lc26", "mugello ferrari-488-gte", "vir_north mx5-cup", "korea f1-2007", "daytona oreca-07"],
    b: ["yas_marina_gp lc26", "sebring audi-r8-hit", "rwanda_official vanwall-680", "valencia mtr-496r", "monaco zonda-c12r", "istanbul_park lc-lmdh", "barbagallo nissan-gtr-gt1"],
    c: "okayama bmw-m4-gt3",
  },
  // 15 Mar. IMSA: the 12 Hours of Sebring; F1: the Saudi Arabian Grand Prix
  {
    a: ["grobnik nissan-r33-jgtc", "watkins_glen_short copa-montana", "rwanda_official vanwall-680", "lusail lc-lmdh", "vir amg-gt3", "jeddah lc26", "oschersleben lc25"],
    b: ["las_vegas f1-2007", "oschersleben amg-gt3", "okayama nissan-r33-jgtc", "willow_springs aston-vantage-gte", "watkins_glen_short mx5-gt4", "road_america audi-r8-hit", "jeddah lc26"],
    c: "sebring porsche-911-rsr",
  },
  // 22 Mar. WEC: the Qatar 1812 km
  {
    a: ["chang f1-2007", "willow_springs nissan-gtr-gt1", "daytona bmw-m4-gt3", "hokkaido_west mx5-cup", "watkins_glen_short mx5-gt4", "yas_marina_gp lc26", "korea amg-gt3"],
    b: ["barbagallo ligier-jsp4", "vir_north mx5-cup", "las_vegas zonda-c12r", "rwanda_official_short bmw-m4-gt3", "grobnik ferrari-488-gte", "sebring vanwall-680", "watkins_glen porsche-911-rsr"],
    c: "lusail lc-lmdh",
  },
  // 29 Mar. SUPER GT: Okayama
  {
    a: ["vir_north nissan-r32-jtcc", "daytona lc-lmdh", "riverside_short vw-scirocco-gtx", "qiddiya lc26", "spielberg oreca-07", "rwanda_official_short bmw-m4-gt3", "road_america audi-r8-hit"],
    b: ["jeddah mtr-496r", "willow_springs lc26", "sachsenring amg-gt3", "hokkaido_west mx5-cup", "norisring lc-gt3", "lusail lc26", "jeddah lc25"],
    c: "okayama nissan-r33-jgtc",
  },
  // 5 Apr
  {
    a: ["hokkaido nissan-r33-jgtc", "jeddah mtr-496r", "okayama_piper nissan-r32-jtcc", "daytona mx5-cup", "sachsenring nissan-gtr-gt1", "oschersleben aston-vantage-gte", "las_vegas lc26"],
    b: ["watkins_glen_short euronascar", "sebring porsche-911-rsr", "chang mx5-gt4", "qiddiya lc26", "korea_national copa-montana", "rwanda_official_short lc-gt3", "sachsenring bmw-m6-gt3"],
    c: "vir amg-gt3",
  },
  // 12 Apr
  {
    a: ["riverside bmw-m4-gt3", "vir_south liana", "barbagallo copa-montana", "norisring bmw-m1-procar", "monaco f1-2007", "road_america bmw-m4-gt3", "bridgehampton aston-vantage-gte"],
    b: ["madring lc26", "okayama ferrari-488-gte", "jeddah f1-2007", "las_vegas lc25", "korea_short ligier-jsp4", "rwanda_official_short lc26", "vir_grand_west bmw-m6-gt3"],
    c: "daytona lc-lmdh",
  },
  // 19 Apr. DTM: the Red Bull Ring
  {
    a: ["grobnik ferrari-488-gte", "sachsenring_short legends-car", "hokkaido_east nissan-r32-jtcc", "norisring lc-gt3", "lusail lc26", "spielberg amg-gt3", "las_vegas lc25"],
    b: ["lusail lc-lmdh", "willow_springs nissan-gtr-gt1", "daytona oreca-07", "sebring audi-r8-hit", "watkins_glen_short copa-montana", "oschersleben aston-vantage-gte", "spielberg amg-gt3"],
    c: "road_america porsche-911-rsr",
  },
  // 26 Apr. GT World Challenge Asia: Buriram; Ferrari Challenge: Mugello
  {
    a: ["road_america porsche-911-rsr", "sachsenring_short cat04", "barbagallo nissan-gtr-gt1", "willow_springs aston-vantage-gte", "rwanda_official_short lc26", "mugello ferrari-488-gte | grobnik ferrari-488-gte", "las_vegas zonda-c12r"],
    b: ["monaco zonda-c12r", "valencia mtr-496r", "yas_marina_gp lc26", "las_vegas f1-2007", "istanbul_park lc-lmdh", "rwanda_official vanwall-680", "mugello ferrari-488-gte | grobnik ferrari-488-gte"],
    c: "chang bmw-m4-gt3",
  },
  // 3 May. DTM: Oschersleben
  {
    a: ["spielberg_south mclaren-mp4-13", "sebring audi-r8-hit", "bridgehampton bmw-m6-gt3", "watkins_glen oreca-07", "road_america ligier-jsp4", "oschersleben amg-gt3", "jeddah f1-2007"],
    b: ["watkins_glen_short mx5-gt4", "okayama nissan-r33-jgtc", "road_america audi-r8-hit", "barbagallo nissan-gtr-gt1", "willow_springs aston-vantage-gte", "lusail lc26", "oschersleben amg-gt3"],
    c: "istanbul_park lc-lmdh",
  },
  // 10 May
  {
    a: ["istanbul_park lc-lmdh", "riverside_nascar chaparral-2d", "madring lc26", "okayama nissan-r33-jgtc", "daytona amg-gt3", "spielberg bmw-m6-gt3", "speedvegas zonda-c12r"],
    b: ["grobnik ferrari-488-gte", "watkins_glen porsche-911-rsr", "las_vegas zonda-c12r", "sebring vanwall-680", "barbagallo ligier-jsp4", "willow_springs lc26", "jeddah lc25"],
    c: "valencia mtr-496r",
  },
  // 17 May. GT World Challenge America: Watkins Glen; Superrace: Yeongam
  {
    a: ["las_vegas f1-2007", "riverside nissan-gtr-gt1", "valencia lc25", "rwanda_official_short lc-gt3", "road_america_moto lc-lmdh", "korea_national copa-montana", "istanbul_park ferrari-488-gte"],
    b: ["vir_north mx5-cup", "mugello ferrari-488-gte", "hokkaido nissan-r33-jgtc", "sebring porsche-911-rsr", "madring lc26", "norisring lc-gt3", "korea_national copa-montana"],
    c: "watkins_glen bmw-m4-gt3",
  },
  // 24 May. Roadster Party Race: Okayama
  {
    a: ["grobnik nissan-r33-jgtc", "spielberg_south fr35-2014", "okayama bmw-m4-gt3", "valencia mtr-496r", "barbagallo ligier-jsp4", "sachsenring bmw-m6-gt3", "okayama mx5-cup"],
    b: ["sachsenring amg-gt3", "jeddah mtr-496r", "watkins_glen_short euronascar", "hokkaido_west mx5-cup", "okayama ferrari-488-gte", "norisring amg-gt3", "las_vegas lc25"],
    c: "qiddiya lc26",
  },
  // 31 May. F1: the Monaco Grand Prix
  {
    a: ["watkins_glen bmw-m4-gt3", "istanbul_park f1-2007", "sebring vanwall-680", "mugello ferrari-488-gte", "daytona oreca-07", "monaco lc26", "oschersleben lc25"],
    b: ["rwanda_official_short lc26", "korea_short ligier-jsp4", "chang mx5-gt4", "lusail lc-lmdh", "spielberg amg-gt3", "willow_springs nissan-gtr-gt1", "monaco lc26"],
    c: "vir_grand_west bmw-m6-gt3",
  },
  // 7 Jun. WEC: the 24 Hours of Le Mans; SCCA: the June Sprints at Road America; Porsche Sprint Challenge: VIR
  {
    a: ["hokkaido_west mx5-cup", "watkins_glen porsche-934-rsr", "okayama_piper mx5-gt4", "korea f1-2007", "daytona bmw-m4-gt3", "vir porsche-911-rsr", "willow_springs nissan-gtr-gt1"],
    b: ["sebring audi-r8-hit", "vir_grand_west bmw-m6-gt3", "rwanda_official_short bmw-m4-gt3", "watkins_glen_short copa-montana", "jeddah f1-2007", "qiddiya lc26", "road_america mx5-cup"],
    c: "le_mans_82 lc-lmdh",
  },
  // 14 Jun
  {
    a: ["riverside lc26", "jeddah lc25", "watkins_glen_short euronascar", "lusail lc-lmdh", "korea_short ligier-jsp4", "vir_grand_east amg-gt3", "chang f1-2007"],
    b: ["valencia mtr-496r", "monaco zonda-c12r", "oschersleben amg-gt3", "rwanda_official_short lc-gt3", "sachsenring bmw-m6-gt3", "daytona oreca-07", "barbagallo nissan-gtr-gt1"],
    c: "istanbul_park ferrari-488-gte",
  },
  // 21 Jun. IMSA: the Six Hours of the Glen; MX-5 Cup: Road America
  {
    a: ["sebring porsche-911-rsr", "jeddah mtr-496r", "okayama ferrari-488-gte", "spielberg_south chaparral-2d-67", "monaco zonda-c12r", "willow_springs lc26", "rwanda_official vanwall-680"],
    b: ["okayama nissan-r33-jgtc", "istanbul_park lc-lmdh", "lusail lc26", "oschersleben aston-vantage-gte", "grobnik ferrari-488-gte", "las_vegas f1-2007", "road_america mx5-cup"],
    c: "watkins_glen oreca-07",
  },
  // 28 Jun. DTM: the Norisring
  {
    a: ["chang mx5-gt4", "daytona lc-lmdh", "watkins_glen_short copa-montana", "vir_north mx5-cup", "qiddiya lc26", "norisring amg-gt3", "road_america audi-r8-hit"],
    b: ["watkins_glen porsche-911-rsr", "sebring vanwall-680", "yas_marina_gp lc26", "hokkaido nissan-r33-jgtc", "sachsenring amg-gt3", "mugello ferrari-488-gte", "norisring lc-gt3"],
    c: "valencia lc25",
  },
  // 5 Jul. F1: the Austrian Grand Prix; WEC: the 6 Hours of São Paulo
  {
    a: ["watkins_glen porsche-911-rsr", "vir_patriot_reverse mtr-496r", "korea amg-gt3", "grobnik ferrari-488-gte", "vir_north nissan-r32-jtcc", "spielberg lc26", "sachsenring nissan-gtr-gt1"],
    b: ["jeddah lc25", "willow_springs aston-vantage-gte", "watkins_glen_short mx5-gt4", "barbagallo ligier-jsp4", "sebring porsche-911-rsr", "las_vegas zonda-c12r", "spielberg lc26"],
    c: "interlagos lc-lmdh | istanbul_park lc-lmdh",
  },
  // 12 Jul
  {
    a: ["rwanda_official_short bmw-m4-gt3", "las_vegas lc25", "watkins_glen_short mx5-gt4", "jeddah lc26", "bridgehampton bmw-m4-gt3", "spielberg oreca-07", "norisring lc-gt3"],
    b: ["korea_national copa-montana", "norisring amg-gt3", "vir_north mx5-cup", "rwanda_official vanwall-680", "monaco lc26", "road_america audi-r8-hit", "lusail lc-lmdh"],
    c: "oschersleben aston-vantage-gte",
  },
  // 19 Jul. Italian GT Endurance: Mugello
  {
    a: ["road_america porsche-911-rsr", "rwanda_official_short lc26", "willow_springs aston-vantage-gte", "vir_south liana", "sachsenring_short cat04", "las_vegas zonda-c12r", "istanbul_park lc-lmdh"],
    b: ["jeddah mtr-496r", "hokkaido_west mx5-cup", "watkins_glen_short euronascar", "willow_springs lc26", "korea_short ligier-jsp4", "sebring audi-r8-hit", "madring lc26"],
    c: "mugello amg-gt3 | okayama bmw-m4-gt3",
  },
  // 26 Jul
  {
    a: ["bridgehampton bmw-m6-gt3", "hokkaido nissan-r33-jgtc", "oschersleben amg-gt3", "barbagallo nissan-gtr-gt1", "watkins_glen oreca-07", "vir porsche-911-rsr", "road_america bmw-m4-gt3"],
    b: ["spielberg amg-gt3", "okayama ferrari-488-gte", "chang mx5-gt4", "las_vegas lc25", "willow_springs nissan-gtr-gt1", "jeddah f1-2007", "sachsenring bmw-m6-gt3"],
    c: "rwanda_official lc26",
  },
  // 2 Aug. IMSA: Road America; Supercars: Perth
  {
    a: ["speedvegas zonda-c12r", "hokkaido_east nissan-r32-jtcc", "yas_marina_gp lc26", "riverside_short vw-scirocco-gtx", "daytona amg-gt3", "barbagallo copa-montana", "jeddah f1-2007"],
    b: ["rwanda_official_short lc26", "daytona oreca-07", "oschersleben amg-gt3", "valencia mtr-496r", "qiddiya lc26", "istanbul_park lc-lmdh", "barbagallo copa-montana"],
    c: "road_america porsche-911-rsr",
  },
  // 9 Aug
  {
    a: ["road_america_moto lc-lmdh", "bridgehampton aston-vantage-gte", "grobnik lc26", "spielberg amg-gt3", "istanbul_park ferrari-488-gte", "sebring audi-r8-hit", "sachsenring bmw-m6-gt3"],
    b: ["grobnik ferrari-488-gte", "rwanda_official_short bmw-m4-gt3", "monaco zonda-c12r", "watkins_glen porsche-911-rsr", "vir_grand_west bmw-m6-gt3", "las_vegas f1-2007", "yas_marina_gp lc26"],
    c: "okayama nissan-r33-jgtc",
  },
  // 16 Aug. IMSA: VIR
  {
    a: ["valencia mtr-496r", "rwanda_official lc26", "daytona oreca-07", "oschersleben aston-vantage-gte", "monaco f1-2007", "jeddah lc25", "lusail lc-lmdh"],
    b: ["mugello ferrari-488-gte", "sebring vanwall-680", "okayama nissan-r33-jgtc", "rwanda_official_short lc-gt3", "willow_springs aston-vantage-gte", "barbagallo nissan-gtr-gt1", "monaco lc26"],
    c: "vir amg-gt3",
  },
  // 23 Aug. NASCAR: the Daytona night race; GT World Challenge America: Road America
  {
    a: ["mugello amg-gt3", "spielberg bmw-m6-gt3", "barbagallo ligier-jsp4", "riverside lc26", "daytona_oval copa-montana", "willow_springs nissan-gtr-gt1", "monaco lc26"],
    b: ["las_vegas zonda-c12r", "vir_north mx5-cup", "watkins_glen_short mx5-gt4", "norisring lc-gt3", "rwanda_official vanwall-680", "daytona_oval copa-montana", "road_america bmw-m4-gt3"],
    c: "lusail lc-lmdh",
  },
  // 30 Aug. Superrace: Yeongam, the second time
  {
    a: ["okayama_piper mx5-gt4", "vir amg-gt3", "grobnik nissan-r33-jgtc", "istanbul_park f1-2007", "sachsenring_short legends-car", "korea_national copa-montana", "valencia lc25"],
    b: ["hokkaido nissan-r33-jgtc", "jeddah lc25", "lusail lc26", "oschersleben aston-vantage-gte", "barbagallo ligier-jsp4", "norisring amg-gt3", "korea_national copa-montana"],
    c: "watkins_glen porsche-911-rsr",
  },
  // 6 Sep. F1: the Spanish Grand Prix in Madrid
  {
    a: ["sebring porsche-911-rsr", "monaco zonda-c12r", "rwanda_official_short lc-gt3", "mugello ferrari-488-gte", "okayama mx5-cup", "madring lc26 | rwanda_official lc26", "las_vegas f1-2007"],
    b: ["road_america audi-r8-hit", "watkins_glen_short euronascar", "hokkaido_west mx5-cup", "jeddah mtr-496r", "lusail lc-lmdh", "okayama ferrari-488-gte", "madring lc26 | rwanda_official lc26"],
    c: "daytona amg-gt3",
  },
  // 13 Sep. NASCAR: Watkins Glen
  {
    a: ["chang mx5-gt4", "spielberg_south chaparral-2d-67", "norisring amg-gt3", "riverside_nascar chaparral-2d", "okayama_piper nissan-r32-jtcc", "watkins_glen_short euronascar", "oschersleben lc25"],
    b: ["sachsenring amg-gt3", "sebring porsche-911-rsr", "willow_springs lc26", "oschersleben amg-gt3", "korea_short ligier-jsp4", "rwanda_official_short lc26", "watkins_glen_short copa-montana"],
    c: "istanbul_park lc-lmdh",
  },
  // 20 Sep. DTM: the Sachsenring
  {
    a: ["spielberg lc26", "vir_patriot_reverse mtr-496r", "road_america ligier-jsp4", "norisring bmw-m1-procar", "chang f1-2007", "sachsenring amg-gt3", "rwanda_official vanwall-680"],
    b: ["chang mx5-gt4", "spielberg amg-gt3", "valencia mtr-496r", "istanbul_park lc-lmdh", "madring lc26", "willow_springs nissan-gtr-gt1", "sachsenring bmw-m6-gt3"],
    c: "sebring porsche-911-rsr",
  },
  // 27 Sep. F1: the Turkish Grand Prix
  {
    a: ["spielberg_south mclaren-mp4-13", "okayama nissan-r33-jgtc", "riverside nissan-gtr-gt1", "jeddah mtr-496r", "watkins_glen_short copa-montana", "istanbul_park lc26", "korea f1-2007"],
    b: ["monaco zonda-c12r", "jeddah f1-2007", "qiddiya lc26", "las_vegas lc25", "daytona oreca-07", "mugello ferrari-488-gte", "istanbul_park lc26"],
    c: "chang bmw-m4-gt3",
  },
  // 4 Oct. Supercars: the Bathurst 1000
  {
    a: ["hokkaido_west mx5-cup", "okayama ferrari-488-gte", "riverside bmw-m4-gt3", "watkins_glen porsche-934-rsr", "spielberg_south fr35-2014", "sebring vanwall-680", "daytona lc-lmdh"],
    b: ["rwanda_official_short bmw-m4-gt3", "barbagallo nissan-gtr-gt1", "vir_grand_west bmw-m6-gt3", "sebring audi-r8-hit", "monaco lc26", "watkins_glen porsche-911-rsr", "las_vegas f1-2007"],
    c: "bathurst copa-montana | oschersleben aston-vantage-gte",
  },
  // 11 Oct
  {
    a: ["chang bmw-m4-gt3", "jeddah lc26", "korea_short ligier-jsp4", "vir_north nissan-r32-jtcc", "watkins_glen bmw-m4-gt3", "spielberg oreca-07", "okayama bmw-m4-gt3"],
    b: ["korea_national copa-montana", "okayama nissan-r33-jgtc", "rwanda_official vanwall-680", "oschersleben aston-vantage-gte", "jeddah lc25", "yas_marina_gp lc26", "norisring lc-gt3"],
    c: "daytona lc-lmdh",
  },
  // 18 Oct
  {
    a: ["daytona mx5-cup", "madring lc26", "vir porsche-911-rsr", "watkins_glen_short mx5-gt4", "barbagallo copa-montana", "oschersleben amg-gt3", "qiddiya lc26"],
    b: ["las_vegas zonda-c12r", "watkins_glen_short copa-montana", "barbagallo ligier-jsp4", "hokkaido nissan-r33-jgtc", "road_america audi-r8-hit", "willow_springs aston-vantage-gte", "rwanda_official_short lc-gt3"],
    c: "valencia mtr-496r",
  },
  // 25 Oct. Italian GT Sprint: the finale at Mugello; Super Taikyu: Okayama
  {
    a: ["jeddah f1-2007", "riverside_short vw-scirocco-gtx", "istanbul_park lc-lmdh", "yas_marina_gp lc26", "speedvegas zonda-c12r", "mugello ferrari-488-gte | grobnik ferrari-488-gte", "las_vegas lc25"],
    b: ["sebring vanwall-680", "jeddah mtr-496r", "vir_north mx5-cup", "watkins_glen_short mx5-gt4", "madring lc26", "sebring porsche-911-rsr", "mugello ferrari-488-gte | grobnik ferrari-488-gte"],
    c: "okayama bmw-m4-gt3",
  },
  // 1 Nov. F1: the São Paulo Grand Prix
  {
    a: ["daytona_oval copa-montana", "grobnik lc26", "vir_grand_east amg-gt3", "barbagallo nissan-gtr-gt1", "hokkaido_east nissan-r32-jtcc", "interlagos lc26 | grobnik lc26", "lusail lc-lmdh"],
    b: ["oschersleben amg-gt3", "hokkaido_west mx5-cup", "sachsenring bmw-m6-gt3", "korea_short ligier-jsp4", "grobnik ferrari-488-gte", "spielberg amg-gt3", "interlagos lc26 | willow_springs lc26"],
    c: "watkins_glen oreca-07",
  },
  // 8 Nov
  {
    a: ["daytona bmw-m4-gt3", "oschersleben aston-vantage-gte", "watkins_glen porsche-911-rsr", "korea_national copa-montana", "rwanda_official lc26", "sachsenring amg-gt3", "jeddah lc25"],
    b: ["watkins_glen_short euronascar", "istanbul_park lc-lmdh", "willow_springs lc26", "norisring amg-gt3", "jeddah f1-2007", "qiddiya lc26", "monaco zonda-c12r"],
    c: "vir_grand_west bmw-m6-gt3",
  },
  // 15 Nov. F1: the Las Vegas Grand Prix
  {
    a: ["road_america audi-r8-hit", "valencia mtr-496r", "vir_north mx5-cup", "korea amg-gt3", "las_vegas lc26", "sachsenring bmw-m6-gt3", "sebring porsche-911-rsr"],
    b: ["vir_grand_west bmw-m6-gt3", "rwanda_official_short bmw-m4-gt3", "watkins_glen_short copa-montana", "chang mx5-gt4", "daytona oreca-07", "las_vegas lc26", "sachsenring amg-gt3"],
    c: "istanbul_park ferrari-488-gte",
  },
  // 22 Nov. Roadster Party Race: the Japan Tour at Okayama
  {
    a: ["watkins_glen_short euronascar", "road_america bmw-m4-gt3", "monaco f1-2007", "hokkaido nissan-r33-jgtc", "rwanda_official_short lc-gt3", "mugello ferrari-488-gte", "okayama mx5-cup"],
    b: ["korea_national copa-montana", "okayama ferrari-488-gte", "valencia mtr-496r", "willow_springs nissan-gtr-gt1", "watkins_glen porsche-911-rsr", "oschersleben aston-vantage-gte", "las_vegas f1-2007"],
    c: "qiddiya lc26",
  },
  // 29 Nov. F1: the Qatar Grand Prix
  {
    a: ["vir amg-gt3", "sachsenring_short legends-car", "spielberg bmw-m6-gt3", "road_america porsche-911-rsr", "sebring audi-r8-hit", "lusail lc26", "daytona amg-gt3"],
    b: ["monaco lc26", "jeddah lc25", "norisring lc-gt3", "rwanda_official vanwall-680", "barbagallo nissan-gtr-gt1", "mugello ferrari-488-gte", "lusail lc26"],
    c: "oschersleben aston-vantage-gte",
  },
  // 6 Dec. F1: the Abu Dhabi Grand Prix
  {
    a: ["watkins_glen oreca-07", "istanbul_park ferrari-488-gte", "willow_springs aston-vantage-gte", "sachsenring nissan-gtr-gt1", "mugello amg-gt3", "yas_marina_gp lc26 | qiddiya lc26", "monaco zonda-c12r"],
    b: ["okayama nissan-r33-jgtc", "road_america audi-r8-hit", "las_vegas zonda-c12r", "sebring vanwall-680", "rwanda_official_short lc26", "lusail lc-lmdh", "yas_marina_gp lc26 | qiddiya lc26"],
    c: "valencia lc25",
  },
  // 13 Dec
  {
    a: ["grobnik nissan-r33-jgtc", "istanbul_park lc26", "bridgehampton bmw-m4-gt3", "daytona oreca-07", "chang mx5-gt4", "willow_springs lc26", "las_vegas f1-2007"],
    b: ["vir_north mx5-cup", "barbagallo ligier-jsp4", "willow_springs aston-vantage-gte", "jeddah mtr-496r", "hokkaido nissan-r33-jgtc", "sachsenring bmw-m6-gt3", "rwanda_official_short lc-gt3"],
    c: "road_america porsche-911-rsr",
  },
  // 20 Dec
  {
    a: ["riverside nissan-gtr-gt1", "grobnik ferrari-488-gte", "rwanda_official_short bmw-m4-gt3", "road_america_moto lc-lmdh", "norisring lc-gt3", "monaco lc26", "bridgehampton bmw-m6-gt3"],
    b: ["spielberg amg-gt3", "watkins_glen_short mx5-gt4", "sebring audi-r8-hit", "madring lc26", "las_vegas lc25", "oschersleben amg-gt3", "istanbul_park lc-lmdh"],
    c: "okayama nissan-r33-jgtc",
  },
  // 27 Dec
  {
    a: ["vir_patriot_reverse mtr-496r", "okayama_piper mx5-gt4", "chang f1-2007", "watkins_glen porsche-934-rsr", "oschersleben lc25", "spielberg lc26", "willow_springs nissan-gtr-gt1"],
    b: ["hokkaido_west mx5-cup", "watkins_glen_short euronascar", "grobnik ferrari-488-gte", "willow_springs lc26", "sebring porsche-911-rsr", "jeddah f1-2007", "vir_grand_west bmw-m6-gt3"],
    c: "daytona amg-gt3",
  },
];
