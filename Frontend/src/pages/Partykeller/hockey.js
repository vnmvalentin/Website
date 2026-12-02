// hockey.js — der Airhockey-Tisch: Maße und Lage, die Seite und Server teilen (Backend/partykeller/airhockey.js TISCH
// und keller.js HOCKEY — Werte gleich halten). Rein, ohne three.js.

/** Tischmaß in Metern: Mitte (0 | 0), x längs (Seite 0 bei −x), y quer. l/b: halbe Länge und Breite der Spielfläche. */
export const TISCH = { l: 1.65, b: 0.9, puck: 0.09, schlaeger: 0.15, tor: 0.34 };
/** So schnell fährt ein Schläger höchstens (m/s) — die Anzeige des eigenen Schlägers hält sich daran wie der Server. */
export const SCHLAEGER_MAX = 9.5;
/** Lage im Saal: Tischmitte, Höhe der Spielfläche, Abstand des Stehplatzes von der Mitte. */
// (bis 27.11.2026 bei x 12,6 an der rechten Wand — seitdem wie der Bierpong-Tisch nahe beim Eingang, gespiegelt)
export const HOCKEY = { x: 6.0, z: 9.8, hoch: 0.95, steh: 2.3, nah: 4.5 };
export const HOCKEY_ZIEL = 7;

/** Schläger-Ziel auf die eigene Hälfte begrenzen (wie der Server). */
export function begrenze(seite, x, y) {
  const r = TISCH.schlaeger;
  return {
    x: seite ? Math.max(r, Math.min(TISCH.l - r, x)) : Math.max(-TISCH.l + r, Math.min(-r, x)),
    y: Math.max(-TISCH.b + r, Math.min(TISCH.b - r, y)),
  };
}
/** Wo der Schläger einer Seite beim Anstoß steht. */
export const startPlatz = (seite) => ({ x: (seite ? 1 : -1) * TISCH.l * 0.67, y: 0 });

// ── Physik wie am Server (Backend/partykeller/airhockey.js — gleich halten, __tests__/runde46.test.js vergleicht) ──
// Seit Runde 46 (28.11.2026) erkennt der Browser Schläge mit dem eigenen Schläger selbst und meldet sie: Der Server
// bekam den Schläger erst eine Weile nach der Anzeige und der Puck „ging durch den Schläger“. Dafür rechnet der
// Browser den Puck vom letzten Stand des Servers bis jetzt weiter (puckLauf) und stößt ihn am eigenen Schläger (schlage).
export const PUCK_MAX = 9;
export const PRALL = 0.9;
export const SCHLAG = 0.85;
export const REIBUNG = 0.25;

/** Puck p ({ x, y, vx, vy }) um t Sekunden weiter. → "bande" | "tor0" | "tor1" (der Puck bleibt im Tor liegen) | null. */
export function puckLauf(p, t) {
  const brems = Math.max(0, 1 - REIBUNG * t);
  p.vx *= brems;
  p.vy *= brems;
  const v = Math.hypot(p.vx, p.vy);
  if (v > PUCK_MAX) {
    p.vx *= PUCK_MAX / v;
    p.vy *= PUCK_MAX / v;
  }
  p.x += p.vx * t;
  p.y += p.vy * t;
  let was = null;
  const by = TISCH.b - TISCH.puck;
  if (Math.abs(p.y) > by) {
    p.y = Math.sign(p.y) * by;
    p.vy = -p.vy * PRALL;
    was = "bande";
  }
  const bx = TISCH.l - TISCH.puck;
  if (Math.abs(p.x) > bx) {
    if (Math.abs(p.y) < TISCH.tor - TISCH.puck * 0.5) {
      if (Math.abs(p.x) > TISCH.l + TISCH.puck) {
        p.x = Math.sign(p.x) * (TISCH.l + TISCH.puck);
        p.vx = 0;
        p.vy = 0;
        return p.x > 0 ? "tor0" : "tor1";
      }
    } else {
      p.x = Math.sign(p.x) * bx;
      p.vx = -p.vx * PRALL;
      was = "bande";
    }
  }
  return was;
}

/**
 * Schläger s ({ x, y }, Tempo sv { x, y }) gegen den Puck p: hinausschieben, abprallen lassen (höchstens PUCK_MAX);
 * an der Bande eingeklemmt weicht der Schläger (s wird verschoben). → true, wenn es ein Schlag war.
 */
export function schlage(p, s, sv) {
  const R = TISCH.puck + TISCH.schlaeger;
  const dx = p.x - s.x;
  const dy = p.y - s.y;
  const d = Math.hypot(dx, dy);
  if (d >= R) return false;
  const nx = d > 1e-6 ? dx / d : s.x < 0 ? 1 : -1;
  const ny = d > 1e-6 ? dy / d : 0;
  p.x = s.x + nx * R;
  p.y = s.y + ny * R;
  let schlag = false;
  const vn = (p.vx - sv.x) * nx + (p.vy - sv.y) * ny;
  if (vn < 0) {
    p.vx -= (1 + SCHLAG) * vn * nx;
    p.vy -= (1 + SCHLAG) * vn * ny;
    const v = Math.hypot(p.vx, p.vy);
    if (v > PUCK_MAX) {
      p.vx *= PUCK_MAX / v;
      p.vy *= PUCK_MAX / v;
    }
    schlag = true;
  }
  const by = TISCH.b - TISCH.puck;
  const bx = TISCH.l - TISCH.puck;
  const imTor = Math.abs(p.y) < TISCH.tor - TISCH.puck * 0.5;
  let gedrueckt = false;
  if (Math.abs(p.y) > by) {
    p.y = Math.sign(p.y) * by;
    gedrueckt = true;
  }
  if (Math.abs(p.x) > bx && !imTor) {
    p.x = Math.sign(p.x) * bx;
    gedrueckt = true;
  }
  if (gedrueckt) {
    const ex = s.x - p.x;
    const ey = s.y - p.y;
    const e = Math.hypot(ex, ey) || 1;
    if (e < R) {
      s.x = p.x + (ex / e) * R;
      s.y = p.y + (ey / e) * R;
    }
  }
  return schlag;
}

/** In der Pause liegt der Puck still: ein Schläger, der hineinfährt, bleibt davor stehen (s wird verschoben). */
export function weiche(s, p) {
  const R = TISCH.puck + TISCH.schlaeger;
  if (Math.abs(p.x) > TISCH.l) return;
  const dx = s.x - p.x;
  const dy = s.y - p.y;
  const d = Math.hypot(dx, dy);
  if (d >= R) return;
  const nx = d > 1e-6 ? dx / d : s.x < 0 ? -1 : 1;
  const ny = d > 1e-6 ? dy / d : 0;
  s.x = p.x + nx * R;
  s.y = p.y + ny * R;
}

/** Den Puck p um t Sekunden in Teilschritten weiterrechnen (ohne Schläger). → "tor0" | "tor1" | null. */
export function puckVoraus(p, t) {
  const n = Math.min(60, Math.max(1, Math.ceil(t / 0.004)));
  for (let i = 0; i < n; i += 1) {
    const w = puckLauf(p, t / n);
    if (w === "tor0" || w === "tor1") return w;
  }
  return null;
}
