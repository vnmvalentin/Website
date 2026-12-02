// tornado.js — Event „Tornado“ (seit 27.11.2026, Vorschlag 5, vom Nutzer gewählt: „wirbelt die Leute auf der
// Tanzfläche in einer Spirale hoch“). Rein, ohne three.js; gezeichnet in scene/tornado3d.js, ausgelöst am Server
// (keller.js event „tornado“, TORNADO_MS — gleich halten).
//
// Ablauf (Sekunden seit dem Start, für alle gleich): Über der Tanzfläche dreht sich ein Wirbel zusammen (Staub, dann
// der Trichter). Beim Sog werden alle, die auf der Tanzfläche stehen, gepackt: Sie kreisen um die Mitte und steigen
// in einer Spirale bis unter die Traversen, dann wirft der Wirbel sie hinaus — jeder landet an einer anderen Stelle
// der Tanzfläche. Danach fällt der Trichter in sich zusammen.

/** Mitte (Tanzfläche), Zeiten in s, Höhe der Spirale (m), Drehung (rad/s). */
export const TORNADO = { mitte: { x: 0, z: -2.4 }, dauer: 13, sog: 2.6, heben: 1.2, wurf: 8.4, landen: 10.6, hoch: 5.8, dreh: 3.3, radius: { innen: 1.5, aussen: 5.0 } };

const weich = (x) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
const zufall = (a, b) => {
  const w = Math.sin(a * 91.7 + b * 47.3 + 12.9) * 43758.5453;
  return w - Math.floor(w);
};

/**
 * Wie weit sich eine gepackte Figur seit dem Sog gedreht hat (rad), t = Sekunden seit dem Sog: Die Drehung setzt
 * über T.heben gleichmäßig ein (kein Ruck), läuft, und wird beim Wurf bis auf ein Drittel langsamer.
 */
function drehung(t) {
  const T = TORNADO;
  const H = T.heben;
  const W = T.wurf - T.sog;
  if (t < H) return (T.dreh * t * t) / (2 * H);
  const bisWurf = (T.dreh * H) / 2 + T.dreh * (Math.min(t, W) - H);
  if (t <= W) return bisWurf;
  const L = T.landen - T.wurf;
  const u = Math.min(t - W, L);
  return bisWurf + T.dreh * (u - (0.67 * u * u) / (2 * L));
}

/** Wie kräftig der Trichter steht (0…1): baut sich bis zum Sog auf, hält, fällt nach dem Landen zusammen. */
export function tornadoStaerke(sek) {
  const T = TORNADO;
  if (sek < 0 || sek > T.dauer) return 0;
  return Math.min(weich(sek / T.sog), 1 - weich((sek - T.landen) / (T.dauer - T.landen)));
}

/**
 * Lage einer gepackten Figur. start = { x, z } beim Sog, id = Nummer der Person (wo sie landet, hängt an ihr).
 * → { x, z, h, w, kipp, roll } (h: Höhe über dem Boden, w: Blickrichtung, kipp/roll: schief in der Luft) oder null
 * (vor dem Sog oder schon gelandet).
 */
export function tornadoBahn(sek, start, id) {
  const T = TORNADO;
  if (sek < T.sog || sek >= T.landen) return null;
  const M = T.mitte;
  const r0 = Math.hypot(start.x - M.x, start.z - M.z);
  const w0 = Math.atan2(start.x - M.x, start.z - M.z);
  const rKreis = T.radius.innen + 0.7 * zufall(id, 1);
  const rEnde = 2.6 + (T.radius.aussen - 2.6) * zufall(id, 2);
  const t = sek - T.sog;
  const w = w0 + drehung(t);
  let r;
  let h;
  if (sek < T.wurf) {
    const u = weich(t / T.heben);
    r = r0 + (rKreis - r0) * u;
    const steigt = weich((sek - T.sog) / (T.wurf - T.sog - 0.6));
    h = T.hoch * steigt + 0.35 * Math.sin(sek * 5 + id) * u;
  } else {
    const u = (sek - T.wurf) / (T.landen - T.wurf);
    r = rKreis + (rEnde - rKreis) * weich(u);
    // hinaus und hinunter in einem Bogen (erst noch ein wenig hoch)
    h = T.hoch * (1 - u) + 1.6 * 4 * u * (1 - u);
  }
  return {
    x: M.x + Math.sin(w) * r,
    z: M.z + Math.cos(w) * r,
    h: Math.max(0, h),
    w: w + Math.PI / 2,
    kipp: sek < T.wurf ? 0.5 * weich(t / T.heben) : 0.5 * (1 - (sek - T.wurf) / (T.landen - T.wurf)),
    roll: sek * 4 + id,
  };
}
