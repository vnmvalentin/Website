// baellebad.js — das Bällebad im Hof (Runde 69, 3.12.2026; Nutzer wählte aus der Ideenliste „Bällebad: reinspringen,
// nur der Kopf schaut raus“). Rein, ohne three.js; gezeichnet in scene/baellebad3d.js, eingehängt in
// scene/aussen3d.js (Bau) und scene/saalSzene.js (Einsinken, Spritzer, langsamer laufen).
//
// Für alle, ohne VIP-Pass: Der Spaßraum ist seit Runde 39 nur mit Pass offen, deshalb steht das Bad im vorderen Hof
// (vorn rechts, zwischen Liegen, Raucherecke und Mauer zum Gehweg — dort war bis dahin nur freier Boden). Achterbahn,
// Stützen und Rutsche haben dort Abstand (nachgerechnet mit achterbahn.js stuetzen/zugKreuzt, rutsche.js).
//
// Der Server muss davon nichts wissen: Wie tief jemand steckt, rechnet jeder Browser aus Lage und Haltung der Person
// (wie beim Pool im Hof) — alle sehen dasselbe. Der Rand aus Kissen ist kein Hindernis: Man steigt darüber (steht kurz
// auf dem Polster) und sinkt dann in die Bälle. Abtauchen ist die Haltung „sitzt“ (Taste H, geht schon über den
// Server an alle), obenauf treiben die Haltung „liegt“.

/**
 * Lage und Maße (Saal-Koordinaten, Boden des Hofs = 0):
 *   x0…z1: Innenfläche mit den Bällen; rand: Breite des Kissenrands rundum (außen daran); randHoch: seine Höhe
 *   oben: Höhe der Ball-Oberfläche; ball: Halbmesser eines Balls (größer als echt — sonst sähe man sie neben den
 *   2,6 m großen Figuren kaum)
 *   stehen / tauchen / treiben: so tief stehen die Füße (Versatz der Figur), wenn man darin steht (nur noch der Kopf
 *   schaut heraus: die Augen liegen 0,42 m über den Bällen), abgetaucht ist (Haltung „sitzt“: ganz unter den Bällen)
 *   oder obenauf liegt (Haltung „liegt“: halb eingesunken)
 *   lauf: so viel langsamer läuft man darin (Faktor)
 */
export const BAELLEBAD = {
  x0: -27.1,
  x1: -21.7,
  z0: 14.0,
  z1: 18.8,
  rand: 0.5,
  randHoch: 0.45,
  oben: 0.32,
  ball: 0.09,
  stehen: 0.32 - 1.83,
  tauchen: 0.32 - 2.75,
  treiben: 0.32 - 0.6,
  lauf: 0.5,
};
/** Augenhöhe der Figuren in der Ich-Sicht über ihren Füßen (scene/saalSzene.js AUGE). */
export const AUGE_FIGUR = 2.25;

/** Liegt (x, z) in der Innenfläche (bei den Bällen)? */
export const imBaellebad = (x, z) => x > BAELLEBAD.x0 && x < BAELLEBAD.x1 && z > BAELLEBAD.z0 && z < BAELLEBAD.z1;
/** Liegt (x, z) auf dem Kissenrand (außen um die Innenfläche)? */
export const aufBadRand = (x, z) => {
  const B = BAELLEBAD;
  return !imBaellebad(x, z) && x > B.x0 - B.rand && x < B.x1 + B.rand && z > B.z0 - B.rand && z < B.z1 + B.rand;
};
/** Das ganze Bad samt Rand (außen). */
export const BAD_AUSSEN = { x0: BAELLEBAD.x0 - BAELLEBAD.rand, x1: BAELLEBAD.x1 + BAELLEBAD.rand, z0: BAELLEBAD.z0 - BAELLEBAD.rand, z1: BAELLEBAD.z1 + BAELLEBAD.rand };

/**
 * Wie hoch stehen die Füße an (x, z) gegenüber dem Hof (Versatz der Figur, negativ = eingesunken)? haltung: null |
 * "sitzt" | "liegt". luft: wie hoch die Person gerade springt — in der Luft zählt nichts davon (wie beim Pool), beim
 * Landen sinkt man wieder ein.
 */
export function badSoll(x, z, haltung = null, luft = 0) {
  if (luft >= 0.3) return 0;
  if (imBaellebad(x, z)) return haltung === "sitzt" ? BAELLEBAD.tauchen : haltung === "liegt" ? BAELLEBAD.treiben : BAELLEBAD.stehen;
  if (aufBadRand(x, z)) return BAELLEBAD.randHoch;
  return 0;
}

/**
 * Wie weit die Bälle um eine Person ausweichen (Halbmesser an der Oberfläche) — je nach Haltung. Abgetaucht (0): die
 * Bälle schließen sich über einem, nur ein flacher Buckel verrät, wo man steckt.
 */
export const badPlatz = (haltung) => (haltung === "sitzt" ? 0 : haltung === "liegt" ? 0.75 : 0.58);
/** Halbmesser des Buckels über jemandem, der abgetaucht ist (m). */
const BUCKEL = 0.65;

/**
 * Wohin ein Ball an (bx, bz) ausweicht: Leute im Bad schieben ihn aus ihrem Platz hinaus (`r`), am Rand des Platzes
 * häufen sich die Bälle etwas (`dy`), wer läuft, schiebt eine kleine Welle vor sich her; über Abgetauchten (r 0) wölben
 * sie sich nur. Der Ball bleibt in der Innenfläche. leute: [{ x, z, r, laeuft }] → { x, z, dy }
 */
export function ballAusweichen(bx, bz, leute) {
  const B = BAELLEBAD;
  let x = bx;
  let z = bz;
  let dy = 0;
  for (const p of leute) {
    const dx = x - p.x;
    const dz = z - p.z;
    const d = Math.hypot(dx, dz);
    if (p.r <= 0) {
      if (d < BUCKEL) dy += B.ball * 0.55 * (1 + Math.cos((Math.PI * d) / BUCKEL)) * 0.5;
      continue;
    }
    const r = p.r + B.ball;
    if (d < r) {
      // genau in der Mitte: nach einer festen Seite (sonst teilte man durch null)
      const ux = d > 1e-6 ? dx / d : 1;
      const uz = d > 1e-6 ? dz / d : 0;
      x = p.x + ux * r;
      z = p.z + uz * r;
      dy += B.ball * 0.9;
    } else if (d < r + 0.45) dy += B.ball * 0.9 * (1 - (d - r) / 0.45) * (p.laeuft ? 1.3 : 1);
  }
  const m = B.ball * 0.6;
  return { x: Math.max(B.x0 + m, Math.min(B.x1 - m, x)), z: Math.max(B.z0 + m, Math.min(B.z1 - m, z)), dy: Math.min(dy, B.ball * 2.2) };
}
