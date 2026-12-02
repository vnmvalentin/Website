// flut.js — Event „Flut“ (seit 27.11.2026, Vorschlag 6, vom Nutzer gewählt: „Der Saal läuft voll Wasser, alle waten,
// Schwimmtiere treiben herein“). Rein, ohne three.js; gezeichnet in scene/flut3d.js, ausgelöst am Server (keller.js
// event „flut“, FLUT_MS — gleich halten).
//
// Ablauf (Sekunden seit dem Start, für alle gleich): Durch die Eingangstür schießt Wasser herein, der Pegel steigt auf
// gut einen Meter, bleibt eine Weile und läuft wieder ab. Wer drin steht, watet (langsamer), sechs Schwimmtiere treiben
// von der Tür aus in den Saal und schaukeln auf den Wellen.

/** Zeiten in s, Pegel in m (über dem Saalboden), Tempo beim Waten (Anteil), ab welchem Pegel man watet. */
export const FLUT = { steigen: 12, oben: 40, sinken: 12, hoch: 1.1, waten: 0.55, watenAb: 0.4, tuer: { x: 0, z: 13.2 } };
export const FLUT_DAUER = FLUT.steigen + FLUT.oben + FLUT.sinken;

const weich = (x) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

/** Pegel im Saal (m über dem Boden) zur Zeit sek seit dem Start. */
export function flutPegel(sek) {
  const F = FLUT;
  if (sek <= 0 || sek >= FLUT_DAUER) return 0;
  if (sek < F.steigen) return F.hoch * weich(sek / F.steigen);
  if (sek < F.steigen + F.oben) return F.hoch;
  return F.hoch * (1 - weich((sek - F.steigen - F.oben) / F.sinken));
}

/** Wie stark das Wasser durch die Tür schießt (0…1): nur beim Steigen. */
export const flutSchwall = (sek) => (sek > 0 && sek < FLUT.steigen ? Math.min(1, sek / 1.2, (FLUT.steigen - sek) / 2) : 0);

/** Schwimmtiere: Art, wann es durch die Tür kommt (s), wohin es treibt (x, z). */
export const SCHWIMMTIERE = [
  { art: "ente", ab: 2.0, ziel: { x: -4.5, z: 4.5 } },
  { art: "ring", ab: 3.2, ziel: { x: 5.5, z: 2.0 } },
  { art: "flamingo", ab: 4.5, ziel: { x: -1.0, z: -3.0 } },
  { art: "ring", ab: 5.6, ziel: { x: 9.0, z: -4.5 } },
  { art: "ente", ab: 6.8, ziel: { x: -9.0, z: -1.5 } },
  { art: "flamingo", ab: 8.0, ziel: { x: 3.0, z: -7.0 } },
];

/**
 * Lage von Schwimmtier i zur Zeit sek. → { x, z, y (Höhe der Wasserlinie), dreh, sichtbar }. Es treibt in 14 s von der
 * Tür zu seinem Ziel, dort kreist es langsam; beim Ablaufen sinkt es mit dem Pegel und verschwindet am Ende.
 */
export function tierLage(sek, i) {
  const t = SCHWIMMTIERE[i];
  const pegel = flutPegel(sek);
  if (sek < t.ab || pegel < 0.12) return { x: FLUT.tuer.x, z: FLUT.tuer.z, y: 0, dreh: 0, sichtbar: false };
  const u = weich((sek - t.ab) / 14);
  const kreis = Math.max(0, sek - t.ab - 14);
  const x = FLUT.tuer.x + (t.ziel.x - FLUT.tuer.x) * u + Math.sin(kreis * 0.3 + i) * 1.2 * Math.min(1, kreis / 4);
  const z = FLUT.tuer.z + (t.ziel.z - FLUT.tuer.z) * u + Math.cos(kreis * 0.27 + i * 2) * 1.2 * Math.min(1, kreis / 4);
  return { x, z, y: pegel, dreh: sek * (0.25 + 0.05 * i) + i, sichtbar: true };
}
