// tanzen.js — Tanzkreis, Polonaise und Stange: die Zahlen und Rechnungen, die Seite und Server teilen.
// Der Server entscheidet (Backend/partykeller/keller.js KREIS, STANGE — Werte gleich halten). Rein, ohne three.js.

/** Tanzkreis: Radius des Rings, alle wechselMs tanzt der Nächste in der Mitte. */
export const KREIS = { r: 3.6, nah: 8, max: 14, wechselMs: 12000 };
/**
 * Tempo des eigenen Tanzes (Server: keller.js TANZ_TEMPI — gleich halten): Faktor auf den Takt der Musik bzw. das
 * Abspieltempo. Halb und doppelt bleiben genau auf dem Schlag; ¾ und 1½ laufen bewusst dagegen.
 */
export const TANZ_TEMPI = [0.5, 0.75, 1, 1.5, 2];
export const TANZ_TEMPO_NAMEN = { 0.5: "½×", 0.75: "¾×", 1: "1×", 1.5: "1½×", 2: "2×" };
/** Ein Tempo aus dem Speicher oder vom Server prüfen (sonst 1). */
export const tanzTempo = (v) => (TANZ_TEMPI.includes(Number(v)) ? Number(v) : 1);
/** Stange auf dem Podest neben der Tanzfläche. podest: Höhe und Radius des Podests. */
export const STANGE = { x: 9.9, z: -2.6, nah: 4.5, podestR: 1.25, podestH: 0.24 };

/** Wer tanzt gerade in der Mitte? kreis: { leute, seit }, t: Serverzeit. → ID oder null. */
export function kreisMitte(kreis, t) {
  const n = kreis?.leute?.length || 0;
  if (!n) return null;
  return kreis.leute[((Math.floor(Math.max(0, t - kreis.seit) / KREIS.wechselMs) % n) + n) % n];
}

/**
 * Wo steht diese Person im Tanzkreis? → { x, z, r, mitte } oder null, wenn sie nicht dazugehört. Wer in der Mitte
 * tanzt, steht im Mittelpunkt; alle anderen verteilen sich in der Reihenfolge des Dazukommens gleichmäßig auf dem
 * Ring und schauen zur Mitte.
 */
export function kreisPlatz(kreis, id, t) {
  if (!kreis || !kreis.leute.includes(id)) return null;
  const mitte = kreisMitte(kreis, t);
  if (id === mitte) return { x: kreis.x, z: kreis.z, r: 0, mitte: true };
  const ring = kreis.leute.filter((x) => x !== mitte);
  const w = (ring.indexOf(id) / ring.length) * Math.PI * 2;
  return { x: kreis.x + Math.sin(w) * KREIS.r, z: kreis.z + Math.cos(w) * KREIS.r, r: w + Math.PI, mitte: false };
}
