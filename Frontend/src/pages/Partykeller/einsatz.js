// einsatz.js — zwei Einsätze im Partykeller, die jeder Browser aus derselben Startzeit gleich abspielt (der Server
// schickt nur, wann es losgeht: pk:partyfx razzia | security). Rein, ohne three.js. Gebaut in scene/einsatz3d.js, die
// Gäste lenkt scene/saalSzene.js.
//
//   Razzia (Betreiber, Idee des Nutzers vom 27.11.2026): Drei Streifenwagen fahren mit Blaulicht vor, vier Polizisten
//   stürmen herein und ziehen die Waffen, alle Gäste kommen nach vorn zum Eingang und halten die Hände hoch — dann reißen
//   sich die Polizisten die Uniform vom Leib: Es ist die Stripper-Truppe. Zwei tanzen an den Stangen, zwei in den Käfigen.
//   Security (VIP, Pass, Betreiber): Zwei Security-Leute kommen durch die Tür, holen die gerufene Person, tragen sie
//   hinaus und werfen sie auf die Straße.

/**
 * Abschnitte der Razzia in Sekunden (in dieser Reihenfolge). Seit dem 27.11.2026 (Rückmeldung des Nutzers) mit
 * Zwischensequenz: anfahrt = alle sehen dieselbe Kamerafahrt — die Wagen fahren vor, die Polizisten steigen aus und
 * stellen sich vor der Tür auf; sammeln = zurück ins eigene Bild, alle laufen vor die Tanzfläche (auch wer draußen ist)
 * und schauen zum Eingang; sturm = die Polizisten kommen herein; haende = Waffen gezogen, Hände hoch; dann enthüllen.
 */
// (Runde 36, Nutzer: am Ende der Zwischensequenz werden alle direkt an ihren Platz gestellt — beim Hinlaufen blieb man
// draußen am roten Band hängen —, deshalb ist „sammeln“ nur noch ein kurzer Moment; getanzt wird gut 2 Minuten.
// Die Musik hält der Server beim Start an und lässt sie beim Enthüllen weiterlaufen: Backend keller.js RAZZIA_MUSIK_MS.)
export const RAZZIA = { anfahrt: 6.5, sammeln: 1.5, sturm: 3, haende: 7, enthuellen: 2.6, tanzen: 120, abgang: 7 };
/** Beginn und Ende jedes Abschnitts ab dem Start: { anfahrt: [0, 4.5], sturm: [4.5, 8], … , ende: 76.6 }. */
export const RAZZIA_T = (() => {
  let t = 0;
  const o = {};
  for (const [k, v] of Object.entries(RAZZIA)) {
    o[k] = [t, t + v];
    t += v;
  }
  o.ende = t;
  return o;
})();
export const RAZZIA_MS = Math.round(RAZZIA_T.ende * 1000);
/** In welchem Abschnitt ist die Razzia sek Sekunden nach dem Start? → Name oder null (vorbei / noch nicht). */
export function razziaPhase(sek) {
  if (!(sek >= 0) || sek >= RAZZIA_T.ende) return null;
  return Object.keys(RAZZIA).find((k) => sek < RAZZIA_T[k][1]) || null;
}
/** Halteplätze der Streifenwagen auf der Fahrbahn (sie kommen von links; die Straße endet bei z 21). */
export const RAZZIA_WAGEN = [{ x: -11.5, z: 23.4 }, { x: -6.2, z: 23.4 }, { x: -1.0, z: 25.6 }];
/**
 * Die vier Polizisten: aus welchem Wagen, wo sie draußen vor der Tür warten (reihe), wo sie im Saal stehen (zwischen
 * Tür und Gästen, den Gästen zugewandt — Bierpong und Airhockey stehen ab |x| 3,75) und wohin sie danach zum Tanzen
 * gehen (Stange 0 = rechts, 1 = links; Käfig 0 = rechts, 1 = links).
 */
export const RAZZIA_POLIZEI = [
  { wagen: 0, reihe: { x: -1.8, z: 16.2 }, stand: { x: -2.8, z: 9.3 }, buehne: { art: "stange", nr: 1 } },
  { wagen: 1, reihe: { x: -0.6, z: 16.2 }, stand: { x: -0.95, z: 9.6 }, buehne: { art: "kaefig", nr: 1 } },
  { wagen: 1, reihe: { x: 0.6, z: 16.2 }, stand: { x: 0.95, z: 9.6 }, buehne: { art: "kaefig", nr: 0 } },
  { wagen: 2, reihe: { x: 1.8, z: 16.2 }, stand: { x: 2.8, z: 9.3 }, buehne: { art: "stange", nr: 0 } },
];
/** Die Tür, durch die alle hinein- und hinausgehen (innen und außen davor). */
export const EINSATZ_TUER = { innen: { x: 0, z: 12.6 }, aussen: { x: 0, z: 15.4 } };
/**
 * Krankenwagen (seit dem Abend des 30.11.2026): Die gestürzte Person liegt hinten rechts neben der Bühne (absturz.js
 * LOSE.landung). Gerade von der Tür aus liefen die Schwestern durch die rechte Stange; sie nehmen deshalb den Gang
 * zwischen Tanzfläche und Bar (rechts der Stange und der Schaumkanone, links der Stützen der Empore). Der Weg ist gut
 * doppelt so lang wie zur Brücke, deshalb laufen sie SANI_LAUF Sekunden länger (bis in den Abschnitt „haende“, die
 * Spritze kommt erst danach) — sonst rannten sie mit 12 m/s.
 */
export const SANI_WEG = [{ x: 11.8, z: 3.2 }, { x: 12.4, z: -6.6 }];
export const SANI_LAUF = 1.4;
/**
 * Aufstellung der Gäste vor der Tanzfläche (ihre Vorderkante liegt bei z 2,8), mit Blick zum Eingang: Reihen zu sechst,
 * die erste vorn, der i-te Gast (nach ID sortiert) steht hier.
 */
export function razziaPlatz(i) {
  const reihe = Math.floor(i / 6);
  return { x: -3.25 + (i % 6) * 1.3, z: 6.6 - reihe * 1.2, r: 0 };
}
/** Kamera der Zwischensequenz (alle sehen dieselbe): zwei Einstellungen auf der Straße. Zeiten ab Start. */
export const RAZZIA_KAMERA = [
  { bis: 4.0, pos: { x: 5, y: 2.1, z: 28.6 }, ziel: "wagen" }, // die Wagen kommen heran
  { bis: 6.5, pos: { x: 4.2, y: 2.4, z: 20.6 }, ziel: "reihe" }, // die Polizisten steigen aus und stellen sich auf
];

/** Abschnitte des Security-Einsatzes in Sekunden: hingehen, packen, hinaustragen, werfen. */
export const SECURITY = { hin: 3.0, packen: 0.8, raus: 3.2, wurf: 1.1 };
export const SECURITY_T = (() => {
  let t = 0;
  const o = {};
  for (const [k, v] of Object.entries(SECURITY)) {
    o[k] = [t, t + v];
    t += v;
  }
  o.ende = t;
  return o;
})();
export const SECURITY_MS = Math.round(SECURITY_T.ende * 1000);
/** Wohin man fliegt, wenn man hinausgeworfen wird (Türsteher wie Security): ans linke Ende der Straße. */
export const RAUSWURF_ZIEL = { x: -17.5, z: 17.6 };

/** Punkt auf einer Strecke von a nach b beim Anteil p (0…1). */
export const zwischen = (a, b, p) => ({ x: a.x + (b.x - a.x) * p, z: a.z + (b.z - a.z) * p });
