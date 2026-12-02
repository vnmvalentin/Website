// billard.js — der Billardtisch im Anbau rechts neben der Bar (Runde 59): Maße und Physik, die Seite und Server gleich
// rechnen (Backend/partykeller/billard.js — gleich halten; der Test Backend/partykeller/__tests__/billard.test.js lässt
// beide Rechnungen dieselben Stöße spielen und vergleicht jede Kugel bitgenau). Rein, ohne three.js.
//
// Ablauf eines Stoßes: Der Browser meldet Richtung und Kraft, der Server rechnet den ganzen Stoß bis zum Stillstand,
// wendet die Regeln an und schickt allen den Stand davor, den Stoß (Richtung, so wie ER sie normiert hat, und Kraft) und
// den Stand danach. Jeder Browser spielt den Stoß mit derselben Rechnung ab und setzt am Ende den Stand des Servers.
// Damit beide wirklich dasselbe rechnen: feste Teilschritte (DT), nur + − × ÷ und Wurzel (die Wurzel ist nach IEEE 754
// in jedem Browser exakt gleich — Sinus und Kosinus wären es nicht; die Richtung kommt deshalb als Vektor).
//
// Maße in Metern, Tischmitte = (0 | 0), x längs, y quer (im Saal: x → x, y → z; Lage: ../anbau.js BILLARD_ORT). Die Kugeln
// sind gut 1,7-mal so groß wie echte — die Figuren sind 2,6 m groß, echte Kugeln wären aus der Kamera Krümel.

/** l, b: halbe Länge und Breite der Spielfläche; r: Kugel; rahmen: Breite der Bande samt Holz; hoch: Höhe des Tuchs. */
export const TISCH = { l: 1.45, b: 0.74, r: 0.05, rahmen: 0.17, hoch: 0.86 };
/** Taschen: Mitte und Fangradius (Ecken etwas großzügiger — dort kommt die Kugel schräg an). */
export const TASCHEN = [
  { x: -TISCH.l, y: -TISCH.b, r: 0.115 },
  { x: 0, y: -TISCH.b, r: 0.095 },
  { x: TISCH.l, y: -TISCH.b, r: 0.115 },
  { x: -TISCH.l, y: TISCH.b, r: 0.115 },
  { x: 0, y: TISCH.b, r: 0.095 },
  { x: TISCH.l, y: TISCH.b, r: 0.115 },
];
/** Bunte Kugeln (Nummer 1 … KUGELN); Nummer 0 ist die Weiße. */
export const KUGELN = 10;
/** Teilschritt der Rechnung (s). */
export const DT = 1 / 240;
/** Höchstens so viele Teilschritte je Stoß (40 s) — danach liegt alles still. */
export const MAX_SCHRITTE = 240 * 40;
/** Anstoßpunkt der Weißen und Spitze des Dreiecks. */
export const ANSTOSS = { x: -TISCH.l / 2, y: 0 };
export const SPITZE = { x: TISCH.l / 2, y: 0 };
/** Wer dran ist, hat so lange Zeit; danach darf auch der andere stoßen (Server: billard.js ZUG_MS). */
export const ZUG_MS = 60000;
/** Tempo der Weißen bei Kraft 0 und 1 (m/s). */
export const TEMPO = { min: 0.35, max: 6.2 };
const ROLLEN = 0.8; // Verzögerung durch das Tuch (m/s²)
const BANDE = 0.74; // so viel Tempo bleibt beim Abprall an der Bande
const STOSS = 0.94; // Kugeln untereinander (1 = ganz elastisch)
const D2 = 2 * TISCH.r * (2 * TISCH.r); // (nicht ** — Potenzen rechnet nicht jede Maschine gleich)

/** Die Kugeln zum Anstoß: Weiße am Anstoßpunkt, die bunten im Dreieck (Spitze zur Weißen). */
export function aufbauen() {
  const k = [{ x: ANSTOSS.x, y: ANSTOSS.y, vx: 0, vy: 0, drin: false }];
  const abstand = 2 * TISCH.r * 1.004;
  const reihe = abstand * (Math.sqrt(3) / 2);
  for (let i = 0; k.length <= KUGELN; i += 1) {
    for (let j = 0; j <= i && k.length <= KUGELN; j += 1) k.push({ x: SPITZE.x + i * reihe, y: (j - i / 2) * abstand, vx: 0, vy: 0, drin: false });
  }
  return k;
}

/** Tiefe Kopie (der Stand des Servers bleibt, wie er ist). */
export const kopie = (k) => k.map((b) => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, drin: b.drin }));

/** Liegt alles still (oder in den Taschen)? */
export const ruht = (k) => k.every((b) => b.drin || (b.vx === 0 && b.vy === 0));

/** Die Weiße anstoßen: Richtung (dx, dy) — Länge 1, so wie der Server sie normiert hat —, Kraft 0 … 1. */
export function anstossen(k, dx, dy, kraft) {
  const f = Math.max(0, Math.min(1, kraft));
  const v = TEMPO.min + (TEMPO.max - TEMPO.min) * f;
  k[0].vx = dx * v;
  k[0].vy = dy * v;
}

/**
 * Ein Teilschritt: bewegen, Kugeln untereinander, Taschen, Banden, Tuch. Ändert k. → Ereignisse dieses Schritts für
 * Klang und Regeln: { art: "kugel", a, b, v } (v = Tempo, mit dem sie sich treffen), { art: "bande", i, v },
 * { art: "tasche", i, t } (t = Nummer der Tasche).
 */
export function schritt(k, dt = DT) {
  const was = [];
  const { l, b, r } = TISCH;
  for (const q of k) {
    if (q.drin) continue;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
  }
  for (let i = 0; i < k.length; i += 1) {
    const a = k[i];
    if (a.drin) continue;
    for (let j = i + 1; j < k.length; j += 1) {
      const c = k[j];
      if (c.drin) continue;
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= D2) continue;
      const d = Math.sqrt(d2);
      const nx = d > 1e-9 ? dx / d : 1;
      const ny = d > 1e-9 ? dy / d : 0;
      const rel = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny;
      if (rel > 0) {
        const s = (rel * (1 + STOSS)) / 2;
        a.vx -= s * nx;
        a.vy -= s * ny;
        c.vx += s * nx;
        c.vy += s * ny;
        was.push({ art: "kugel", a: i, b: j, v: rel });
      }
      // auseinanderschieben, damit sie nicht ineinander stecken bleiben
      const halb = (2 * r - d) / 2;
      a.x -= nx * halb;
      a.y -= ny * halb;
      c.x += nx * halb;
      c.y += ny * halb;
    }
  }
  for (let i = 0; i < k.length; i += 1) {
    const q = k[i];
    if (q.drin) continue;
    let t = -1;
    for (let n = 0; n < TASCHEN.length; n += 1) {
      const p = TASCHEN[n];
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      if (dx * dx + dy * dy < p.r * p.r) {
        t = n;
        break;
      }
    }
    if (t >= 0) {
      q.drin = true;
      q.x = TASCHEN[t].x;
      q.y = TASCHEN[t].y;
      q.vx = 0;
      q.vy = 0;
      was.push({ art: "tasche", i, t });
      continue;
    }
    // Banden: gespiegelt, mit Verlust
    if (q.x < -l + r) {
      q.x = 2 * (-l + r) - q.x;
      was.push({ art: "bande", i, v: -q.vx });
      q.vx = -q.vx * BANDE;
    } else if (q.x > l - r) {
      q.x = 2 * (l - r) - q.x;
      was.push({ art: "bande", i, v: q.vx });
      q.vx = -q.vx * BANDE;
    }
    if (q.y < -b + r) {
      q.y = 2 * (-b + r) - q.y;
      was.push({ art: "bande", i, v: -q.vy });
      q.vy = -q.vy * BANDE;
    } else if (q.y > b - r) {
      q.y = 2 * (b - r) - q.y;
      was.push({ art: "bande", i, v: q.vy });
      q.vy = -q.vy * BANDE;
    }
    // Tuch: gleichmäßig langsamer, bis sie liegt
    const v2 = q.vx * q.vx + q.vy * q.vy;
    if (v2 === 0) continue;
    const v = Math.sqrt(v2);
    const neu = v - ROLLEN * dt;
    if (neu <= 0.004) {
      q.vx = 0;
      q.vy = 0;
    } else {
      q.vx *= neu / v;
      q.vy *= neu / v;
    }
  }
  return was;
}

/**
 * Einen ganzen Stoß rechnen (bis alles still liegt). → { kugeln (Stand danach), schritte, versenkt (Nummern, die in
 * diesem Stoß gefallen sind, in der Reihenfolge), erste (Nummer der ersten bunten Kugel, die die Weiße trifft, oder −1) }
 */
export function simuliere(k0, dx, dy, kraft) {
  const k = kopie(k0);
  anstossen(k, dx, dy, kraft);
  const versenkt = [];
  let erste = -1;
  let n = 0;
  while (n < MAX_SCHRITTE && !ruht(k)) {
    for (const e of schritt(k)) {
      if (e.art === "tasche") versenkt.push(e.i);
      else if (e.art === "kugel" && erste < 0 && (e.a === 0 || e.b === 0)) erste = e.a === 0 ? e.b : e.a;
    }
    n += 1;
  }
  for (const q of k) {
    q.vx = 0;
    q.vy = 0;
  }
  return { kugeln: k, schritte: n, versenkt, erste };
}

/** Richtung auf Länge 1 bringen und auf sechs Stellen runden (so geht sie übers Netz) → [dx, dy] oder null. */
export function richtung(dx, dy) {
  const x = Number(dx);
  const y = Number(dy);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const l = Math.sqrt(x * x + y * y);
  if (!(l > 1e-6)) return null;
  return [Math.round((x / l) * 1e6) / 1e6, Math.round((y / l) * 1e6) / 1e6];
}

/** Wo der Spieler steht, der die Weiße bei (x, y) in Richtung (dx, dy) stößt: hinter ihr außen am Tisch (Tischmaß). */
export function stehOrt(x, y, dx, dy) {
  const L = TISCH.l + TISCH.rahmen + 0.5;
  const B = TISCH.b + TISCH.rahmen + 0.5;
  const tx = dx > 1e-6 ? (x + L) / dx : dx < -1e-6 ? (L - x) / -dx : Infinity;
  const ty = dy > 1e-6 ? (y + B) / dy : dy < -1e-6 ? (B - y) / -dy : Infinity;
  const t = Math.min(tx, ty);
  return { x: x - t * dx, y: y - t * dy };
}

/** Wo die beiden Plätze stehen, solange sie nicht stoßen (Tischmaß): Platz 0 an der Längsseite −y, Platz 1 an +y. */
export const wartOrt = (platz) => ({ x: platz ? 0.5 : -0.5, y: (platz ? 1 : -1) * (TISCH.b + TISCH.rahmen + 0.55) });

/**
 * Ziellinie für den, der stößt: Wo trifft die Weiße bei (x, y) in Richtung (dx, dy) zuerst etwas? → { bis (Strecke der
 * Mitte), kugel (Nummer oder −1 = Bande), geist: { x, y } (wo die Weiße beim Treffen liegt) }.
 */
export function ziellinie(k, dx, dy) {
  const w = k[0];
  const { l, b, r } = TISCH;
  let bis = Infinity;
  let kugel = -1;
  for (let i = 1; i < k.length; i += 1) {
    const q = k[i];
    if (q.drin) continue;
    // Abstand entlang der Linie, an dem die Mitten 2r auseinander sind
    const ox = q.x - w.x;
    const oy = q.y - w.y;
    const t = ox * dx + oy * dy;
    if (t <= 0) continue;
    const quer2 = ox * ox + oy * oy - t * t;
    if (quer2 >= 4 * r * r) continue;
    const s = t - Math.sqrt(4 * r * r - quer2);
    if (s < bis) {
      bis = s;
      kugel = i;
    }
  }
  const tx = dx > 1e-6 ? (l - r - w.x) / dx : dx < -1e-6 ? (-l + r - w.x) / dx : Infinity;
  const ty = dy > 1e-6 ? (b - r - w.y) / dy : dy < -1e-6 ? (-b + r - w.y) / dy : Infinity;
  const wand = Math.min(tx, ty);
  if (wand < bis) {
    bis = wand;
    kugel = -1;
  }
  return { bis, kugel, geist: { x: w.x + dx * bis, y: w.y + dy * bis } };
}
