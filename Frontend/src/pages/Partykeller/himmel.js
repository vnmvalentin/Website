// himmel.js — was über dem offenen Dach im Takt geschieht: die Figuren der Laser-Drohnen und die Fontänen am Rand
// der Luke. Rein, ohne three.js (gezeichnet wird in scene/dach.js). Alles folgt aus dem Zähler der Schläge, den alle
// im Saal gleich haben (technik.takt) — so sehen alle dieselbe Figur. Ohne Musik zählt die Uhr zwei Schläge je Sekunde.

/** Die Figuren der Laser, in dieser Reihenfolge. */
export const LASER_FIGUREN = ["netz", "zelt", "faecher", "wirbel"];
/** So viele Schläge steht eine Figur. */
export const FIGUR_SCHLAEGE = 16;
/** Die Fontänen zünden einen Schlag lang, alle so viele Schläge. */
export const FONTAENE_ALLE = 8;

const zaehler = (schlag, zeit) => (Number.isFinite(schlag) ? schlag : (Number.isFinite(zeit) ? zeit : 0) * 2);

/**
 * Welche Figur die Laser gerade zeigen. schlag: Zähler der Schläge (null ohne Musik), zeit: Uhr in Sekunden.
 * → { nr, name, blende } — blende 0…1: am Anfang und Ende jeder Figur blenden die Strahlen kurz aus und ein.
 */
export function laserFigur(schlag, zeit) {
  const lage = zaehler(schlag, zeit) / FIGUR_SCHLAEGE;
  const ganz = Math.floor(lage);
  const im = lage - ganz;
  const nr = ((ganz % LASER_FIGUREN.length) + LASER_FIGUREN.length) % LASER_FIGUREN.length;
  return { nr, name: LASER_FIGUREN[nr], blende: Math.max(0, Math.min(1, im * 10, (1 - im) * 10)) };
}

/** Sprühen die Fontänen gerade? (ein Schlag lang, alle FONTAENE_ALLE Schläge) */
export function fontaeneAn(schlag, zeit) {
  const s = Math.floor(zaehler(schlag, zeit));
  return ((s % FONTAENE_ALLE) + FONTAENE_ALLE) % FONTAENE_ALLE === 0;
}
