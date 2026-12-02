// malen.js — die Flächen der Laden-Designs (designs.js): Stoffe für den Blob und die Bälle.
//
// Ein Stoff wird EINMAL als Abwicklung gemalt (waagrecht einmal rund um den Blob, senkrecht vom Scheitel bis zum
// Boden) und von allen Ansichten benutzt: die 3D-Ansichten legen sie als Textur auf den Drehkörper, das 2D-Feld
// schneidet die vordere Hälfte in den Umriss. So sieht ein Stoff überall gleich aus und wird nur an einer Stelle
// gepflegt. Die Muster schließen links und rechts aneinander an (ganzzahlige Wiederholungen, Rand-Motive doppelt).
//
// Die Teamfarbe bleibt in jedem Stoff die Hauptfarbe — man muss weiter auf einen Blick sehen, wer zu wem gehört.
// Alles Zufällige kommt aus einem festen Hash, nie aus Math.random: jeder im Raum sieht dasselbe.

const TAU = Math.PI * 2;
const hash = (i, s = 0) => Math.abs((Math.sin(i * 12.9898 + s * 78.233) * 43758.5453) % 1);

/** Farbe aufhellen (f > 0) oder abdunkeln (f < 0), f zwischen -1 und 1 */
export function ton(hex, f) {
  const ziel = f < 0 ? 0 : 255;
  const a = Math.abs(f);
  const c = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(v + (ziel - v) * a);
  });
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

// Motiv an x und zusätzlich um eine Breite versetzt malen, damit es über die Naht hinweg vollständig ist
const rundum = (w, x, male) => { for (const dx of [-w, 0, w]) male(x + dx); };

// ── Stoffe ──────────────────────────────────────────────────────────────────

const CREME = "#f5eee2";

function pudding(g, farbe, w, h) {
  g.fillStyle = farbe;
  g.fillRect(0, 0, w, h);
  const licht = g.createLinearGradient(0, 0, 0, h);
  licht.addColorStop(0, "rgba(255, 255, 255, 0.3)");
  licht.addColorStop(0.45, "rgba(255, 255, 255, 0)");
  licht.addColorStop(1, "rgba(0, 0, 0, 0.14)");
  g.fillStyle = licht;
  g.fillRect(0, 0, w, h);
  // Luftblasen im Inneren
  for (let i = 0; i < 34; i++) {
    const y = h * (0.12 + hash(i, 2) * 0.8);
    const r = w * (0.012 + hash(i, 3) * 0.026);
    rundum(w, hash(i, 1) * w, (x) => {
      g.fillStyle = "rgba(255, 255, 255, 0.16)";
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
      g.strokeStyle = "rgba(255, 255, 255, 0.5)";
      g.lineWidth = w * 0.005;
      g.stroke();
      g.fillStyle = "rgba(255, 255, 255, 0.78)";
      g.beginPath();
      g.arc(x - r * 0.35, y - r * 0.35, r * 0.24, 0, TAU);
      g.fill();
    });
  }
}

function tiger(g, farbe, w, h) {
  g.fillStyle = farbe;
  g.fillRect(0, 0, w, h);
  g.fillStyle = ton(farbe, -0.66);
  // Ein Streifen: oben breit, läuft in einer leichten Welle spitz aus. richtung 1 = vom Scheitel, -1 = vom Boden
  const streifen = (x0, start, laenge, breite, richtung, phase) => {
    const N = 18;
    const punkt = (t, seite) => {
      const halb = breite * Math.pow(1 - t, 0.7) * (0.55 + 0.45 * Math.sin(Math.min(1, t * 4) * Math.PI / 2));
      return [x0 + Math.sin(t * 4.2 + phase) * w * 0.012 + seite * halb, start + richtung * t * laenge];
    };
    g.beginPath();
    for (let i = 0; i <= N; i++) g.lineTo(...punkt(i / N, -1));
    for (let i = N; i >= 0; i--) g.lineTo(...punkt(i / N, 1));
    g.closePath();
    g.fill();
  };
  const N = 10;
  for (let k = 0; k < N; k++) {
    streifen(((k + 0.5) / N) * w, h * 0.03, h * (k % 2 ? 0.46 : 0.66), w * 0.021, 1, k * 1.7);
    rundum(w, (k / N) * w, (x) => streifen(x, h * 0.99, h * (k % 2 ? 0.3 : 0.2), w * 0.017, -1, k * 2.3));
  }
}

function donut(g, farbe, w, h) {
  const teig = g.createLinearGradient(0, h * 0.4, 0, h);
  teig.addColorStop(0, "#e0ad68");
  teig.addColorStop(1, "#b98443");
  g.fillStyle = teig;
  g.fillRect(0, 0, w, h);
  // Rand der Glasur: zwei Wellen mit ganzzahliger Wiederholung, dazu einzelne Nasen
  const rand = (x) => h * (0.5 + 0.045 * Math.sin((TAU * 3 * x) / w) + 0.03 * Math.sin((TAU * 5 * x) / w + 1.3));
  g.fillStyle = farbe;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w, 0);
  for (let x = w; x >= 0; x -= 4) g.lineTo(x, rand(x));
  g.closePath();
  g.fill();
  for (let k = 0; k < 6; k++) {
    const x = ((k + 0.3 + hash(k, 5) * 0.4) / 6) * w;
    const lang = h * (0.05 + hash(k, 6) * 0.09);
    const b = w * 0.017;
    g.beginPath();
    g.moveTo(x - b, rand(x) - 6);
    g.lineTo(x - b, rand(x) + lang);
    g.arc(x, rand(x) + lang, b, Math.PI, 0, true);
    g.lineTo(x + b, rand(x) - 6);
    g.closePath();
    g.fill();
  }
  // Glanz knapp über dem Rand
  g.strokeStyle = "rgba(255, 255, 255, 0.34)";
  g.lineWidth = h * 0.012;
  g.lineCap = "round";
  g.beginPath();
  for (let x = 0; x <= w; x += 4) g.lineTo(x, rand(x) - h * 0.04);
  g.stroke();
  // Streusel
  const bunt = ["#ffffff", "#ffe066", "#ff8fb1", "#8fd3ff", "#9af0c3"];
  g.lineWidth = w * 0.011;
  for (let i = 0; i < 110; i++) {
    const x = hash(i, 7) * w;
    const y = h * (0.05 + hash(i, 8) * 0.4);
    if (y > rand(x) - h * 0.06) continue;
    const a = hash(i, 9) * Math.PI;
    const l = w * 0.014;
    g.strokeStyle = bunt[i % bunt.length];
    g.beginPath();
    g.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
}

function ringel(g, farbe, w, h) {
  const N = 7;
  for (let i = 0; i < N; i++) {
    g.fillStyle = i % 2 ? CREME : farbe;
    g.fillRect(0, Math.floor((i * h) / N), w, Math.ceil(h / N) + 1);
  }
}

function strick(g, farbe, w, h) {
  g.fillStyle = farbe;
  g.fillRect(0, 0, w, h);
  const cw = w / 32;
  const ch = h / 24;
  g.lineCap = "round";
  g.lineJoin = "round";
  // Rechte Maschen: Reihe für Reihe kleine V
  for (const [farbton, dy, lw] of [[ton(farbe, -0.3), 0, cw * 0.22], [ton(farbe, 0.22), -ch * 0.12, cw * 0.09]]) {
    g.strokeStyle = farbton;
    g.lineWidth = lw;
    g.beginPath();
    for (let r = 0; r < 21; r++) {
      for (let c = 0; c < 32; c++) {
        const x = c * cw, y = r * ch + dy;
        g.moveTo(x + cw * 0.1, y + ch * 0.12);
        g.lineTo(x + cw * 0.5, y + ch * 0.92);
        g.lineTo(x + cw * 0.9, y + ch * 0.12);
      }
    }
    g.stroke();
  }
  // Bündchen unten: Rippen
  g.fillStyle = ton(farbe, -0.14);
  g.fillRect(0, ch * 21, w, h - ch * 21);
  g.strokeStyle = ton(farbe, -0.42);
  g.lineWidth = cw * 0.16;
  g.beginPath();
  for (let c = 0; c < 32; c++) {
    g.moveTo((c + 0.5) * cw, ch * 21.2);
    g.lineTo((c + 0.5) * cw, h);
  }
  g.stroke();
}

function flecken(g, farbe, w, h) {
  g.fillStyle = CREME;
  g.fillRect(0, 0, w, h);
  g.fillStyle = farbe;
  // Verteilt über ein versetztes Raster (5 rundum × 4 hoch) mit etwas Streuung — reiner Zufall klumpt
  for (let i = 0; i < 20; i++) {
    const spalte = i % 5, zeile = Math.floor(i / 5);
    const y = (h * (zeile + 0.5 + (hash(i, 2) - 0.5) * 0.55)) / 4;
    const r = w * (0.034 + hash(i, 3) * 0.03);
    rundum(w, (w * (spalte + (zeile % 2 ? 0.75 : 0.25) + (hash(i, 1) - 0.5) * 0.5)) / 5, (x) => {
      // Ein Fleck = drei überlappende Ellipsen, jede für sich gefüllt (ein gemeinsamer Pfad zöge Striche dazwischen)
      for (let k = 0; k < 3; k++) {
        const a = hash(i, 4 + k) * TAU;
        const ox = x + Math.cos(a) * r * 0.6, oy = y + Math.sin(a) * r * 0.6;
        g.beginPath();
        g.ellipse(ox, oy, r * (0.7 + hash(i, 7 + k) * 0.4), r * (0.55 + hash(i, 10 + k) * 0.35), a, 0, TAU);
        g.fill();
      }
    });
  }
}

const STOFF_MALER = [null, pudding, tiger, donut, ringel, strick, flecken];

/** Wie der Stoff in 3D glänzt; `deckkraft` < 1 = durchscheinend (auch im 2D-Feld) */
export const STOFF_FLAECHE = [
  null,
  { roughness: 0.06, deckkraft: 0.8 },
  { roughness: 0.5 },
  { roughness: 0.35 },
  { roughness: 0.7 },
  { roughness: 0.95 },
  { roughness: 0.6 },
];

/** Abwicklung eines Stoffs in der Teamfarbe malen (w × h, füllt die ganze Fläche) */
export function maleStoff(g, stoff, farbe, w, h) {
  const maler = STOFF_MALER[stoff];
  if (maler) {
    g.save();
    maler(g, farbe, w, h);
    g.restore();
  } else {
    g.fillStyle = farbe;
    g.fillRect(0, 0, w, h);
  }
}

const stoffBilder = new Map();
/** Fertige Abwicklung (512 × 512) für das 2D-Feld, je Stoff und Farbe einmal gemalt */
export function stoffBild(stoff, farbe) {
  const key = `${stoff}:${farbe}`;
  let c = stoffBilder.get(key);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = 512;
    maleStoff(c.getContext("2d"), stoff, farbe, 512, 512);
    stoffBilder.set(key, c);
  }
  return c;
}

// ── Bälle ───────────────────────────────────────────────────────────────────
// 2D: gemalt wird im schon gedrehten Ball (Mitte 0/0), der Kreis ist als Schnittmaske gesetzt.
// 3D: Kugelabwicklung (doppelt so breit wie hoch), die Mitte der Breite zeigt nach vorn.

const WASSERBALL = ["#e8443a", "#ffffff", "#f2c22e", "#ffffff", "#2a7fd4", "#ffffff"];
const DISCO = ["#7f889c", "#9aa3b6", "#b4bccd", "#8a93a7", "#a7b0c2"];
const discoFarbe = (i, j) => (hash(i * 31 + j, 3) > 0.84 ? "#f1f4fb" : DISCO[Math.floor(hash(i * 17 + j, 5) * DISCO.length)]);

function fischFlecken(g, punkte) {
  g.fillStyle = "#b98a2e";
  for (const [x, y, r] of punkte) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
}

function fischAuge(g, x, y, r) {
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.fillStyle = "#15151c";
  g.beginPath();
  g.arc(x, y + r * 0.1, r * 0.5, 0, TAU);
  g.fill();
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(x - r * 0.2, y - r * 0.15, r * 0.17, 0, TAU);
  g.fill();
}

const BALL_2D = [
  null,
  (g, r) => {
    for (let i = 0; i < 6; i++) {
      g.fillStyle = WASSERBALL[i];
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, r * 1.2, (i * TAU) / 6, ((i + 1) * TAU) / 6);
      g.closePath();
      g.fill();
    }
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(0, 0, r * 0.2, 0, TAU);
    g.fill();
    g.strokeStyle = "rgba(40, 40, 48, 0.3)";
    g.lineWidth = 1;
    g.stroke();
  },
  (g, r) => {
    g.fillStyle = "#4a9a3f";
    g.fillRect(-r, -r, r * 2, r * 2);
    g.strokeStyle = "#22602a";
    g.lineWidth = r * 0.13;
    for (const k of [0.04, 0.42, 0.78]) {
      g.beginPath();
      g.ellipse(0, 0, r * k, r, 0, 0, TAU);
      g.stroke();
    }
    g.strokeStyle = "rgba(190, 230, 150, 0.35)";
    g.lineWidth = r * 0.04;
    for (const k of [0.23, 0.61]) {
      g.beginPath();
      g.ellipse(0, 0, r * k, r, 0, 0, TAU);
      g.stroke();
    }
  },
  (g, r) => {
    // Spiegelkacheln entlang der Längen- und Breitengrade einer Kugel
    const N = 8;
    const p = (i, j) => {
      const th = -Math.PI / 2 + (j / N) * Math.PI, ph = -Math.PI / 2 + (i / N) * Math.PI;
      return [r * Math.cos(th) * Math.sin(ph), r * Math.sin(th)];
    };
    g.strokeStyle = "#4b5263";
    g.lineWidth = 1;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        g.fillStyle = discoFarbe(i, j);
        g.beginPath();
        g.moveTo(...p(i, j));
        g.lineTo(...p(i + 1, j));
        g.lineTo(...p(i + 1, j + 1));
        g.lineTo(...p(i, j + 1));
        g.closePath();
        g.fill();
        g.stroke();
      }
    }
  },
  (g, r) => {
    g.fillStyle = "#f6fafd";
    g.fillRect(-r, -r, r * 2, r * 2);
    g.strokeStyle = "rgba(140, 172, 205, 0.5)";
    g.lineWidth = r * 0.07;
    g.lineCap = "round";
    for (let i = 0; i < 13; i++) {
      const a = hash(i, 1) * TAU, d = Math.sqrt(hash(i, 2)) * r * 0.82;
      g.beginPath();
      g.arc(Math.cos(a) * d, Math.sin(a) * d, r * (0.08 + hash(i, 3) * 0.1), hash(i, 4) * TAU, hash(i, 4) * TAU + 1.6);
      g.stroke();
    }
  },
  (g, r) => {
    g.fillStyle = "#e7bf55";
    g.fillRect(-r, -r, r * 2, r * 2);
    g.fillStyle = "#f9eecb";
    g.beginPath();
    g.ellipse(0, r * 0.62, r * 1.05, r * 0.62, 0, 0, TAU);
    g.fill();
    fischFlecken(g, [[-0.55, -0.55, 0.09], [-0.1, -0.7, 0.11], [0.4, -0.62, 0.08], [0.7, -0.3, 0.07], [-0.78, -0.15, 0.07], [0.05, -0.42, 0.06]]
      .map(([x, y, s]) => [x * r, y * r, s * r]));
    fischAuge(g, -r * 0.36, -r * 0.1, r * 0.22);
    fischAuge(g, r * 0.36, -r * 0.1, r * 0.22);
    g.fillStyle = "#b5533f";
    g.beginPath();
    g.ellipse(0, r * 0.3, r * 0.11, r * 0.08, 0, 0, TAU);
    g.fill();
  },
];

/** Fläche eines Laden-Balls ins 2D-Feld malen; false = Standard-Volleyball zeichnen */
export function maleBall2d(g, ball, r) {
  const maler = BALL_2D[ball];
  if (!maler) return false;
  g.save();
  maler(g, r);
  g.restore();
  return true;
}

/** Was über den Kreis hinausragt (Stacheln des Kugelfischs) — vor der Schnittmaske malen */
export function maleBallAussen2d(g, ball, r) {
  if (ball !== 5) return;
  g.fillStyle = "#c99a3a";
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    g.beginPath();
    g.moveTo(Math.cos(a - 0.1) * r * 0.97, Math.sin(a - 0.1) * r * 0.97);
    g.lineTo(Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2);
    g.lineTo(Math.cos(a + 0.1) * r * 0.97, Math.sin(a + 0.1) * r * 0.97);
    g.closePath();
    g.fill();
  }
}

const BALL_3D = [
  null,
  (g, w, h) => {
    for (let i = 0; i < 6; i++) {
      g.fillStyle = WASSERBALL[i];
      g.fillRect((i * w) / 6, 0, w / 6 + 1, h);
    }
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h * 0.09);
    g.fillRect(0, h * 0.91, w, h * 0.09);
  },
  (g, w, h) => {
    g.fillStyle = "#4a9a3f";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#22602a";
    const N = 9;
    for (let k = 0; k < N; k++) {
      const x0 = ((k + 0.5) / N) * w;
      const halb = (y) => w * 0.017 * (0.35 + Math.sin((y / h) * Math.PI)) + Math.sin(y * 0.21 + k) * w * 0.006;
      g.beginPath();
      for (let y = 0; y <= h; y += 6) g.lineTo(x0 - halb(y), y);
      for (let y = h; y >= 0; y -= 6) g.lineTo(x0 + halb(y + 3), y);
      g.closePath();
      g.fill();
    }
  },
  (g, w, h) => {
    const NX = 24, NY = 12;
    g.strokeStyle = "#4b5263";
    g.lineWidth = 2;
    for (let i = 0; i < NX; i++) {
      for (let j = 0; j < NY; j++) {
        g.fillStyle = discoFarbe(i, j);
        g.fillRect((i * w) / NX, (j * h) / NY, w / NX, h / NY);
        g.strokeRect((i * w) / NX, (j * h) / NY, w / NX, h / NY);
      }
    }
  },
  (g, w, h) => {
    g.fillStyle = "#f6fafd";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(140, 172, 205, 0.5)";
    g.lineWidth = h * 0.02;
    g.lineCap = "round";
    for (let i = 0; i < 60; i++) {
      const y = h * (0.08 + hash(i, 2) * 0.84);
      rundum(w, hash(i, 1) * w, (x) => {
        g.beginPath();
        g.arc(x, y, h * (0.02 + hash(i, 3) * 0.03), hash(i, 4) * TAU, hash(i, 4) * TAU + 1.6);
        g.stroke();
      });
    }
  },
  (g, w, h) => {
    const haut = g.createLinearGradient(0, h * 0.5, 0, h * 0.68);
    haut.addColorStop(0, "#e7bf55");
    haut.addColorStop(1, "#f9eecb");
    g.fillStyle = haut;
    g.fillRect(0, 0, w, h);
    const punkte = [];
    for (let i = 0; i < 26; i++) punkte.push([hash(i, 1) * w, h * (0.08 + hash(i, 2) * 0.3), h * (0.018 + hash(i, 3) * 0.022)]);
    fischFlecken(g, punkte);
    fischAuge(g, w * 0.44, h * 0.44, h * 0.085);
    fischAuge(g, w * 0.56, h * 0.44, h * 0.085);
    g.fillStyle = "#b5533f";
    g.beginPath();
    g.ellipse(w * 0.5, h * 0.6, h * 0.04, h * 0.03, 0, 0, TAU);
    g.fill();
  },
];

/** Wie der Ball in 3D glänzt */
export const BALL_FLAECHE = [
  null,
  { roughness: 0.25 },
  { roughness: 0.4 },
  { roughness: 0.28, metalness: 0.55 },
  { roughness: 1 },
  { roughness: 0.6 },
];

/** Kugelabwicklung eines Laden-Balls malen; false = Standard-Volleyball */
export function maleBallTextur(g, ball, w, h) {
  const maler = BALL_3D[ball];
  if (!maler) return false;
  g.save();
  maler(g, w, h);
  g.restore();
  return true;
}
