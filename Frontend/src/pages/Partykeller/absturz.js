// absturz.js — Geheimnis (seit 30.11.2026, Idee des Nutzers: „irgendwo von der VIP-Brücke runterfallen (ganz besonderer
// Ort) → dadurch ist es ein VIP-only-Event“; es ersetzt den Krankenwagen fürs Betrinken: „betrinken schafft man zu
// einfach“). Am Geländer der VIP-Empore hängt ein Stück lose. Wer oben eine Weile dagegen drückt, bringt es zum
// Wackeln, dann gibt es nach — man stürzt mit ihm in den Saal und bleibt liegen, der Krankenwagen kommt (Ablauf wie die
// Razzia: einsatz.js, scene/einsatz3d.js). Hinauf kommt nur, wer den VIP-Pass oder einen Pass vom Betreiber hat.
// Nirgends im Spiel erklärt — nie ins Update-Log.
//
// (Seit dem Abend des 30.11.2026 — Nutzer: „Geländer ohne das Band und nicht so offensichtlich, z. B. nach dem
// Hochgehen der Treppe direkt ganz hinten links neben der Bühne“: Die Stelle liegt nicht mehr an der Brücke über dem
// Eingang, sondern im hinteren Geländer der Empore über der Bar, im ersten Feld an der Ecke zum Saal. Oben an der
// Treppe angekommen schaut man zur Bühne: Das ist die Ecke hinten links. Kein Absperrband mehr, kaum schief — man
// merkt es erst, wenn es beim Dagegendrücken wackelt.)
//
// Maße wie im Server (Backend/partykeller/keller.js LOSE, ABSTURZ_MS — der Test einsatzArten.test.js vergleicht). Gebaut
// in scene/oben3d.js (das Stück und wie es fällt), gespielt in scene/saalSzene.js. Rein, ohne three.js.

/**
 * Das lose Stück zwischen zwei Pfosten des hinteren Empore-Geländers (x0 = Eckpfosten … x1 = nächster Pfosten); wer
 * davor steht, hat die Mitte des Blobs bei z = kante (der hintere Rand der begehbaren Empore, OBEN[2] in ebenen.js) und
 * drückt in Richtung −z (zur Bühne). nah: Spielraum des Servers; landung: dort liegt man im Saal (zwischen dem Ende der
 * Bar und dem rechten Gogo-Käfig); blick: so liegt man dort und steht wieder auf — zur Tanzfläche und zu den Gästen,
 * die beim Einsatz davor stehen (mit Blick 0 schaute man unter die dunkle Empore).
 */
export const LOSE = { x0: 13.48, x1: 14.74, kante: -6.9, nah: 0.45, landung: -8.3, blick: -0.78 };
/**
 * druck: so lange (s) muss man dagegen drücken, bis man es dem Server meldet; s: so lange dauert der Sturz (= ABSTURZ_MS
 * im Server); fallen: ab da fällt man (davor kippt man über die Kante); wieder: so lange nach dem Sturz liegt das Stück
 * unten, dann hängt es wieder (der Einsatz ist dann vorbei: Anfahrt, Behandlung, Tanzen, Abgang ≈ 150 s).
 */
export const ABSTURZ = { druck: 1.4, s: 1.15, fallen: 0.3, wieder: 160 };

/** Drückt, wer bei (x, z) auf der Empore steht, in Laufrichtung (dx, dz — Länge 1) gegen das lose Stück? */
export function drueckt(x, z, dx, dz) {
  return dz < -0.55 && x > LOSE.x0 + 0.08 && x < LOSE.x1 - 0.08 && z <= LOSE.kante + 0.05;
}

const klemm = (v) => Math.max(0, Math.min(1, v));

/**
 * Wo das Stück Geländer gerade ist, s Sekunden nach dem Sturz (null = nie gestürzt). Es kippt mit der Person über die
 * Kante und fällt flach auf den Boden des Saals, ein Stück vor ihr; nach ABSTURZ.wieder hängt es wieder.
 * → { fallen: 0 … 1 (0 = hängt, 1 = liegt unten), weg: 0 … 1 (wie weit es nach vorn gekippt ist) }
 */
export function stueckStand(s) {
  if (s === null || !(s >= 0) || s >= ABSTURZ.wieder) return { fallen: 0, weg: 0 };
  const kippt = klemm(s / ABSTURZ.fallen);
  const faellt = klemm((s - ABSTURZ.fallen) / (ABSTURZ.s - ABSTURZ.fallen));
  return { fallen: faellt * faellt, weg: kippt };
}
