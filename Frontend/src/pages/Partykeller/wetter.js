// wetter.js — Regen und Gewitter über der Stadt (seit 27.11.2026, Nutzer: „Gewitter über der Stadt → Regen ab und zu“).
// Rein, ohne three.js: Ob es gerade regnet, wie stark und wann wo ein Blitz einschlägt, folgt allein aus der
// Serverzeit — jeder Browser rechnet dasselbe, alle sehen denselben Schauer und denselben Blitz, ohne dass der Server
// etwas schicken muss. Gezeichnet wird in scene/wetter3d.js, die Töne kommen aus Spieleabend/sound.js.
//
// Ablauf: Die Zeit ist in Abschnitte von ABSCHNITT_MS geteilt. Für jeden würfelt eine feste Zahl aus seiner Nummer, ob
// in ihm Wetter kommt (CHANCE) — und wenn ja, ob nur Regen oder ein Gewitter, wann es anfängt und wie lange es dauert.
// Jeder Schauer zieht auf (Wolken, dann Regen), bleibt und zieht wieder ab. Im Gewitter schlagen Blitze in die Stadt,
// der Donner kommt mit der Laufzeit des Schalls.

export const ABSCHNITT_MS = 15 * 60 * 1000;
/** So oft kommt in einem Abschnitt Wetter; davon ist dieser Teil ein Gewitter (der Rest leichter Regen). */
export const CHANCE = 0.4;
export const GEWITTER_ANTEIL = 0.4;
/** Aufziehen und Abziehen (Wolken und Regen blenden über diese Zeit). */
export const UEBERGANG_MS = 40 * 1000;
/** Schall: Meter je Sekunde (der Donner kommt so viel später als der Blitz). */
export const SCHALL = 343;

/** Fester Zufall aus zwei Zahlen (0…1). */
function zufall(a, b = 0) {
  const w = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453;
  return w - Math.floor(w);
}
const weich = (x) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

/**
 * Der Schauer im Abschnitt n oder null. → { ab, bis, gewitter, staerke } (Zeiten in ms Serverzeit; staerke 0…1: wie
 * dicht der Regen fällt).
 */
export function schauer(n) {
  if (zufall(n, 1) >= CHANCE) return null;
  const gewitter = zufall(n, 2) < GEWITTER_ANTEIL;
  const dauer = (gewitter ? 4 + 2 * zufall(n, 3) : 3 + 3 * zufall(n, 3)) * 60 * 1000;
  const ab = n * ABSCHNITT_MS + zufall(n, 4) * (ABSCHNITT_MS - dauer - UEBERGANG_MS);
  return { ab: Math.round(ab), bis: Math.round(ab + dauer), gewitter, staerke: gewitter ? 0.85 + 0.15 * zufall(n, 5) : 0.35 + 0.35 * zufall(n, 5) };
}

/**
 * Wetter zur Serverzeit ms. → { regen, wolken, gewitter, schauer } — regen/wolken 0…1 (Wolken ziehen etwas früher auf
 * und später ab als der Regen), gewitter: läuft gerade ein Gewitter (auch beim Auf- und Abziehen).
 */
export function wetterBei(ms) {
  const n = Math.floor(ms / ABSCHNITT_MS);
  // (Wolken ziehen UEBERGANG_MS vor dem Schauer auf und danach ab — der nächste und der vorige Abschnitt können also
  // schon bzw. noch hineinreichen)
  for (const k of [n, n - 1, n + 1]) {
    const s = schauer(k);
    if (!s || ms < s.ab - UEBERGANG_MS || ms > s.bis + UEBERGANG_MS) continue;
    const auf = (ms - s.ab) / UEBERGANG_MS; // 0…1 beim Aufziehen
    const zu = (s.bis - ms) / UEBERGANG_MS; // 1…0 beim Abziehen
    const wolken = weich(Math.min(auf + 1, zu + 1));
    const regen = s.staerke * weich(Math.min(auf, zu));
    return { regen, wolken, gewitter: s.gewitter, schauer: s };
  }
  return { regen: 0, wolken: 0, gewitter: false, schauer: null };
}

/**
 * Blitze eines Gewitters, die zwischen von und bis (ms) einschlagen. Abstand zwischen zwei Blitzen 5–16 s; Ort rund um
 * den Keller, 180–340 m weit (nie über dem Haus, unter der Wolkendecke). → [{ um, x, z, weit, stark }]
 */
export function blitzeZwischen(s, von, bis) {
  if (!s || !s.gewitter) return [];
  const aus = [];
  let t = s.ab + 20 * 1000; // der erste Blitz, wenn der Regen schon fällt
  for (let i = 0; t <= Math.min(bis, s.bis); i += 1) {
    if (t >= von) {
      const w = zufall(s.ab, i * 3 + 1) * Math.PI * 2;
      const weit = 180 + 160 * zufall(s.ab, i * 3 + 2); // (innerhalb der Wolkendecke, scene/dach.js: 360 m)
      aus.push({ um: t, x: Math.round(Math.sin(w) * weit), z: Math.round(Math.cos(w) * weit), weit: Math.round(weit), stark: 0.6 + 0.4 * zufall(s.ab, i * 3 + 3) });
    }
    t += 5000 + 11000 * zufall(s.ab, i * 3 + 7);
  }
  return aus;
}
