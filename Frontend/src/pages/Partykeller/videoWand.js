// videoWand.js — das Musikvideo an den Leinwänden im Saal: Rechnung, die ein flaches Rechteck (den YouTube-Player) so
// verzerrt, dass es genau auf vier Bildpunkte passt. Rein, ohne React und three.js.
//
// Der Player ist ein fremdes Fenster und lässt sich nicht als Bild in die 3D-Welt legen. Er liegt deshalb HINTER dem
// Spielbild; das Spielbild hat an der Stelle der Leinwand ein Loch (scene/technik.js). Damit das Video genau im Loch
// sitzt, bekommt sein Rahmen jedes Bild eine Verzerrung, die seine vier Ecken auf die vier Ecken der Leinwand im Bild
// legt — Figuren, Boxen und Nebel davor zeichnet das Spielbild ganz normal darüber.

/** Größe des Player-Rahmens in Bildpunkten, bevor er verzerrt wird (16:9). */
export const PLAYER = { b: 640, h: 360 };

/**
 * CSS-Verzerrung (matrix3d), die das Rechteck b × h (Ursprung oben links) auf vier Punkte legt.
 * ecken: [oben links, oben rechts, unten rechts, unten links] als { x, y } in Bildpunkten.
 * → Zeichenkette für style.transform oder null, wenn die Ecken kein gültiges Viereck bilden.
 */
export function verzerrung(ecken, b = PLAYER.b, h = PLAYER.h) {
  if (!ecken || ecken.length !== 4) return null;
  const [p0, p1, p2, p3] = ecken;
  const dx1 = p1.x - p2.x;
  const dx2 = p3.x - p2.x;
  const dx3 = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y;
  const dy2 = p3.y - p2.y;
  const dy3 = p0.y - p1.y + p2.y - p3.y;
  const nenner = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(nenner) < 1e-9) return null;
  const g = (dx3 * dy2 - dx2 * dy3) / nenner;
  const k = (dx1 * dy3 - dx3 * dy1) / nenner;
  const a = p1.x - p0.x + g * p1.x;
  const bb = p3.x - p0.x + k * p3.x;
  const d = p1.y - p0.y + g * p1.y;
  const e = p3.y - p0.y + k * p3.y;
  const werte = [a / b, d / b, 0, g / b, bb / h, e / h, 0, k / h, 0, 0, 1, 0, p0.x, p0.y, 0, 1];
  if (!werte.every(Number.isFinite)) return null;
  // zehn Stellen: die Glieder der Verzerrung sind winzig (1/Bildbreite) — gröber gerundet liegen die Ecken daneben
  return `matrix3d(${werte.map((w) => +w.toFixed(10)).join(",")})`;
}

/** Wohin ein Punkt (x, y) des Rechtecks nach der Verzerrung fällt — zum Prüfen der Rechnung. */
export function abbild(ecken, x, y, b = PLAYER.b, h = PLAYER.h) {
  const m = verzerrung(ecken, b, h);
  if (!m) return null;
  const w = m.slice(9, -1).split(",").map(Number);
  const n = w[3] * x + w[7] * y + w[15];
  return { x: (w[0] * x + w[4] * y + w[12]) / n, y: (w[1] * x + w[5] * y + w[13]) / n };
}
