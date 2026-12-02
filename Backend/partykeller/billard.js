// partykeller/billard.js — der Billardtisch im Anbau rechts neben der Bar (Runde 59): Physik und Regeln, rein (ohne Netz
// und Zeitgeber). Die Physik ist dieselbe wie im Browser (Frontend pages/Partykeller/billard.js — gleich halten; der Test
// billard.test.js spielt dieselben Stöße mit beiden Rechnungen und vergleicht jede Kugel bitgenau).
//
// Regeln (Runde 59, meine Wahl — „wer mehr versenkt“): zehn bunte Kugeln im Dreieck, eine weiße, zwei Plätze, abwechselnd.
// Wer eine bunte Kugel versenkt, bekommt je Kugel einen Punkt und bleibt dran. Fällt die Weiße, bekommt der andere einen
// Punkt, die Weiße kommt auf den Anstoßpunkt, und der andere ist dran. Trifft man nichts oder versenkt nichts, ist der
// andere dran. Sind alle zehn weg, gewinnt, wer mehr hat (oder unentschieden). Warum so: keine Gruppen (Volle/Halbe), die
// man erklären müsste, jede Kugel zählt, und man kann auch allein üben (dann bleibt man einfach dran).
//
// Maße in Metern, Tischmitte = (0 | 0), x längs, y quer.

const TISCH = { l: 1.45, b: 0.74, r: 0.05, rahmen: 0.17, hoch: 0.86 };
const TASCHEN = [
  { x: -TISCH.l, y: -TISCH.b, r: 0.115 },
  { x: 0, y: -TISCH.b, r: 0.095 },
  { x: TISCH.l, y: -TISCH.b, r: 0.115 },
  { x: -TISCH.l, y: TISCH.b, r: 0.115 },
  { x: 0, y: TISCH.b, r: 0.095 },
  { x: TISCH.l, y: TISCH.b, r: 0.115 },
];
const KUGELN = 10;
const DT = 1 / 240;
const MAX_SCHRITTE = 240 * 40;
const ANSTOSS = { x: -TISCH.l / 2, y: 0 };
const SPITZE = { x: TISCH.l / 2, y: 0 };
const TEMPO = { min: 0.35, max: 6.2 };
const ROLLEN = 0.8;
const BANDE = 0.74;
const STOSS = 0.94;
const D2 = 2 * TISCH.r * (2 * TISCH.r); // (nicht ** — Potenzen rechnet nicht jede Maschine gleich)

/** Wer dran ist, hat so lange Zeit; danach darf der andere stoßen. */
const ZUG_MS = 60000;
/** Nach dem Stillstand noch so lange, bevor der nächste Stoß angenommen wird (der Browser spielt den Stoß ja erst ab). */
const NACH_MS = 350;
/** So lange nach dem Spielende steht das Ergebnis da, dann wird neu aufgebaut. */
const NEU_MS = 7000;

function aufbauen() {
  const k = [{ x: ANSTOSS.x, y: ANSTOSS.y, vx: 0, vy: 0, drin: false }];
  const abstand = 2 * TISCH.r * 1.004;
  const reihe = abstand * (Math.sqrt(3) / 2);
  for (let i = 0; k.length <= KUGELN; i += 1) {
    for (let j = 0; j <= i && k.length <= KUGELN; j += 1) k.push({ x: SPITZE.x + i * reihe, y: (j - i / 2) * abstand, vx: 0, vy: 0, drin: false });
  }
  return k;
}

const kopie = (k) => k.map((b) => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, drin: b.drin }));
const ruht = (k) => k.every((b) => b.drin || (b.vx === 0 && b.vy === 0));

function anstossen(k, dx, dy, kraft) {
  const f = Math.max(0, Math.min(1, kraft));
  const v = TEMPO.min + (TEMPO.max - TEMPO.min) * f;
  k[0].vx = dx * v;
  k[0].vy = dy * v;
}

function schritt(k, dt = DT) {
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

function simuliere(k0, dx, dy, kraft) {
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

function richtung(dx, dy) {
  const x = Number(dx);
  const y = Number(dy);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const l = Math.sqrt(x * x + y * y);
  if (!(l > 1e-6)) return null;
  return [Math.round((x / l) * 1e6) / 1e6, Math.round((y / l) * 1e6) / 1e6];
}

function stehOrt(x, y, dx, dy) {
  const L = TISCH.l + TISCH.rahmen + 0.5;
  const B = TISCH.b + TISCH.rahmen + 0.5;
  const tx = dx > 1e-6 ? (x + L) / dx : dx < -1e-6 ? (L - x) / -dx : Infinity;
  const ty = dy > 1e-6 ? (y + B) / dy : dy < -1e-6 ? (B - y) / -dy : Infinity;
  const t = Math.min(tx, ty);
  return { x: x - t * dx, y: y - t * dy };
}

const wartOrt = (platz) => ({ x: platz ? 0.5 : -0.5, y: (platz ? 1 : -1) * (TISCH.b + TISCH.rahmen + 0.55) });

// ── Regeln ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** Neues Spiel: aufgebaut, Platz `beginnt` ist dran; die Spieler bleiben. */
function neu(t = 0, alt = null, beginnt = 0) {
  return {
    k: aufbauen(),
    plaetze: alt ? alt.plaetze.slice() : [null, null],
    namen: alt ? alt.namen.slice() : ["", ""],
    punkte: [0, 0],
    dran: beginnt,
    sieger: null, // 0 | 1 | −1 (unentschieden) | null (läuft)
    nr: alt ? alt.nr + 1 : 0, // zählt Stöße über Spiele hinweg (der Browser nimmt nur Neueres)
    spiel: alt ? alt.spiel + 1 : 1,
    seit: t, // seit wann der dran ist, der dran ist
    frei: t, // ab wann der nächste Stoß angenommen wird
  };
}

/** Einen Platz nehmen (der erste freie; wer schon spielt, behält seinen). → Platz oder null (voll). */
function setze(st, id, name) {
  const hat = st.plaetze.indexOf(id);
  if (hat >= 0) return hat;
  const frei = st.plaetze.indexOf(null);
  if (frei < 0) return null;
  st.plaetze[frei] = id;
  st.namen[frei] = String(name || "").slice(0, 24);
  return frei;
}

/** Jemand geht weg. Ist danach niemand mehr am Tisch, wird neu aufgebaut. → true, wenn neu aufgebaut wurde. */
function weg(st, id, t = 0) {
  const p = st.plaetze.indexOf(id);
  if (p < 0) return false;
  st.plaetze[p] = null;
  st.namen[p] = "";
  if (st.plaetze.every((x) => x === null)) {
    Object.assign(st, neu(t, st), { plaetze: [null, null], namen: ["", ""] });
    return true;
  }
  return false;
}

/** Darf Platz `platz` jetzt stoßen? → null (ja) | "aus" (Spiel entschieden) | "rollt" (Kugeln laufen noch) | "zug" (der andere ist dran). */
function darf(st, platz, t) {
  if (st.sieger !== null) return "aus";
  if (t < st.frei) return "rollt";
  const anderer = 1 - platz;
  if (st.dran !== platz && st.plaetze[anderer] !== null && t - st.seit < ZUG_MS) return "zug";
  return null;
}

/** Die Weiße zurück auf den Anstoßpunkt — liegt dort eine bunte, ein Stück weiter zur Kopfbande. */
function weisseZurueck(k) {
  const r2 = 2 * TISCH.r * (2 * TISCH.r);
  for (let n = 0; n < 40; n += 1) {
    const x = ANSTOSS.x - n * 0.05;
    if (k.every((q, i) => i === 0 || q.drin || (q.x - x) * (q.x - x) + q.y * q.y >= r2)) {
      Object.assign(k[0], { x, y: 0, vx: 0, vy: 0, drin: false });
      return;
    }
  }
  Object.assign(k[0], { x: ANSTOSS.x, y: 0, vx: 0, vy: 0, drin: false });
}

/**
 * Platz `platz` stößt (Richtung dx/dy, Kraft 0 … 1) — vorher darf() fragen. Rechnet den Stoß, wendet die Regeln an und
 * ändert st. → { vorher (Kugeln vor dem Stoß), dx, dy, kraft, schritte, versenkt, weisse (fiel sie?), erste, ms (so lange
 * läuft der Stoß) } oder null (ungültige Richtung).
 */
function stoss(st, platz, dx, dy, kraft, t) {
  const ri = richtung(dx, dy);
  if (!ri) return null;
  const f = Math.round(Math.max(0, Math.min(1, Number(kraft) || 0)) * 1000) / 1000;
  const vorher = kopie(st.k);
  const e = simuliere(vorher, ri[0], ri[1], f);
  const bunte = e.versenkt.filter((i) => i > 0);
  const weisse = e.versenkt.includes(0);
  const anderer = 1 - platz;
  const andererDa = st.plaetze[anderer] !== null;
  st.k = e.kugeln;
  if (weisse) {
    weisseZurueck(st.k);
    if (andererDa) st.punkte[anderer] += 1;
  }
  st.punkte[platz] += bunte.length;
  st.dran = !weisse && bunte.length > 0 ? platz : andererDa ? anderer : platz;
  if (st.k.every((q, i) => i === 0 || q.drin)) st.sieger = st.punkte[0] === st.punkte[1] ? -1 : st.punkte[0] > st.punkte[1] ? 0 : 1;
  const ms = Math.round(e.schritte * DT * 1000);
  st.nr += 1;
  st.seit = t + ms;
  st.frei = t + ms + NACH_MS;
  return { vorher, dx: ri[0], dy: ri[1], kraft: f, schritte: e.schritte, versenkt: e.versenkt, weisse, erste: e.erste, ms };
}

/** Was alle sehen (Kugeln mit voller Genauigkeit — die Browser rechnen damit weiter). */
function sicht(st) {
  return { k: st.k.map((q) => ({ x: q.x, y: q.y, vx: 0, vy: 0, drin: q.drin })), plaetze: st.plaetze.slice(), namen: st.namen.slice(), punkte: st.punkte.slice(), dran: st.dran, sieger: st.sieger, nr: st.nr, spiel: st.spiel, seit: st.seit, frei: st.frei };
}

module.exports = { TISCH, TASCHEN, KUGELN, DT, MAX_SCHRITTE, ANSTOSS, SPITZE, TEMPO, ZUG_MS, NACH_MS, NEU_MS, aufbauen, kopie, ruht, anstossen, schritt, simuliere, richtung, stehOrt, wartOrt, neu, setze, weg, darf, stoss, sicht, weisseZurueck };
