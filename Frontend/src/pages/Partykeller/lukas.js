// lukas.js — Hau den Lukas im Spaßraum (seit 27.11.2026, Vorschlag 12, vom Nutzer gewählt: „Hau den Lukas mit
// Bestenliste“). Rein, ohne three.js; gezeichnet in scene/lukas3d.js, Regeln am Server (Backend/partykeller/keller.js
// `lukas`, LUKAS und lukasKraft — gleich halten).
//
// Ablauf: E am Gerät nimmt den Hammer. Seitlich pendelt ein Kraftmesser zwischen 0 und 100; die Leertaste schlägt zu.
// Wie hoch der Klotz fliegt, ist der Stand des Messers im Augenblick des Schlags (der Browser schickt, wann er
// zugeschlagen hat; der Server glaubt das höchstens 0,45 s zurück — so zählt, was man gesehen hat, auch mit etwas
// Verzögerung im Netz). Bei 100 klingelt die Glocke. Die besten Schläge des Abends stehen auf der Tafel daneben.

/**
 * Lage im Spaßraum: x/z = Mitte der Schlagfläche, der Turm steht 0,6 m dahinter (zur Rückwand hin), frei vorn rechts
 * vor den Flippern; steh = wo man mit dem Hammer steht (1,94 m vor der Schlagfläche zur Raummitte hin, Blick zur
 * Rückwand: dort landet der Kopf des Hammers, siehe hammerLage), nah = so nah muss man für E stehen, best = so viele
 * Einträge auf der Tafel, pauseMs = so lange ruht der Messer nach einem Schlag (Klotz fliegt).
 */
// (zuerst an der Hofmauer — dort führen aber Stufen über die ganze Breite hinauf, und in der Mauer ist das Fenster;
// bis Runde 73 frei vorn rechts vor den Flippern, x −24 / z −2,35 — Nutzer: „links neben Dart, da dort noch Platz ist,
// damit es nicht so im Raum steht“: jetzt an der linken Wand vor der zweiten Scheibe, der Turm zur Wand)
// blick: wohin man mit dem Hammer schaut (Blick (sin r, cos r); −π/2 = zur linken Wand, −x). Gebaut wird der Lukas wie
// vorher mit Blick nach −z und als Ganzes gedreht (lukasWelt).
export const LUKAS = { x: -37.03, z: -3.1, blick: -Math.PI / 2, steh: { x: -35.09, z: -3.04 }, nah: 2.4, best: 8, pauseMs: 1800, glocke: 99 };
/**
 * Ein Punkt am Lukas in Weltkoordinaten: dx, dz wie im ungedrehten Bau (Ursprung Mitte der Schlagfläche, man schaut
 * nach −z, +x ist rechts) → { x, z }. Der Stehplatz ist lukasWelt(−0.06, 1.94).
 */
export function lukasWelt(dx, dz) {
  const th = LUKAS.blick + Math.PI;
  const c = Math.cos(th);
  const s = Math.sin(th);
  return { x: LUKAS.x + dx * c + dz * s, z: LUKAS.z - dx * s + dz * c };
}
/** Höhen am Turm (über dem Boden des Spaßraums): Unterkante der Schiene, Glocke. */
export const LUKAS_TURM = { schieneVon: 0.75, schieneBis: 3.75, glocke: 3.95, flugS: 0.62, obenS: 0.35, fallS: 0.85 };

/**
 * Kraftmesser: ms = Zeit seit Beginn der Runde (Serverzeit), seed = Zahl der Runde (vom Server). Pendelt dreieckig
 * zwischen 0 und 100, eine Schwingung dauert 0,9–1,3 s (je Runde anders). Oben schmal (Potenz 1,6): 100 ist schwer.
 */
export function lukasKraft(ms, seed) {
  if (!(ms >= 0)) return 0;
  const p = 900 + (Math.abs(Math.round(seed)) % 5) * 100;
  const ph = (ms % p) / p;
  const tri = 1 - Math.abs(2 * ph - 1);
  return Math.round(100 * Math.pow(tri, 1.6));
}

/**
 * Wie hoch der Klotz gerade steht (0…1 der Schiene) — t = Sekunden seit dem Schlag, kraft 0…100. Er fliegt
 * hinauf (bremst ab), bleibt kurz oben und fällt zurück. → { h, fertig }
 */
export function klotzHoehe(t, kraft) {
  const T = LUKAS_TURM;
  const ziel = Math.max(0, Math.min(1, kraft / 100));
  if (t < 0) return { h: 0, fertig: false };
  if (t < T.flugS) {
    const u = t / T.flugS;
    return { h: ziel * (1 - (1 - u) * (1 - u)), fertig: false };
  }
  if (t < T.flugS + T.obenS) return { h: ziel, fertig: false };
  const u = (t - T.flugS - T.obenS) / T.fallS;
  if (u >= 1) return { h: 0, fertig: true };
  return { h: ziel * (1 - u * u), fertig: false };
}

/** Schild an der Skala je Höhe (unten nach oben). */
export const LUKAS_STUFEN = ["Lauwarm", "Na ja", "Geht doch", "Kräftig", "Bärenstark", "HAU DEN LUKAS"];

/**
 * Lage des Hammers in den Koordinaten der Figur (wie die Hände, ohne die Größe der Figur): a = 0 ausgeholt (über der
 * Schulter), a = 1 auf der Schlagfläche. → { griff: [x, y, z], richtung: [x, y, z] } (richtung: vom Griff zum Kopf)
 */
export function hammerLage(a) {
  const t = Math.max(0, Math.min(1, a));
  const w0 = Math.atan2(0.55, -0.84); // über die Schulter nach hinten oben
  const w1 = Math.atan2(-0.6, 0.8); // nach vorn unten
  const w = w0 + (w1 - w0) * t;
  return { griff: [-0.1 + 0.05 * t, 1.55 - 0.7 * t, 0.15 + 0.6 * t], richtung: [0, Math.sin(w), Math.cos(w)] };
}
/** Länge des Stiels in Figur-Koordinaten (Griff bis Mitte des Kopfs). */
export const HAMMER_STIEL = 1.0;
