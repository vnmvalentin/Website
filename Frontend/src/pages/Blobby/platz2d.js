// platz2d.js — die Laden-Plätze (designs.js: Nachtstrand, Schneefeld, Freibad) als Kulisse des 2D-Felds.
// Gemalt wird einmal je Feldbreite in den Hintergrund-Puffer von render.js (getBackground). Das Feld selbst bleibt,
// wie es ist: gleiche Höhe des Bodens, gleicher Horizont — nur die Kulisse wechselt, nie etwas, das man zum Spielen
// lesen muss. Die Bausteine des Strands (Palme, Wolke, Wellen, Schaumkante, Boden) reicht render.js als `k` herein.
import { GROUND_Y } from "./physics";

const TAU = Math.PI * 2;
const hash = (i, s = 0) => Math.abs((Math.sin(i * 12.9898 + s * 78.233) * 43758.5453) % 1);

/** Farbe der Schatten unter Blobs, Ball und Pfeiler je Platz (r, g, b) — Braun passt nur auf Sand */
export const SCHATTEN = ["58, 36, 12", "6, 6, 24", "70, 100, 135", "58, 36, 12"];

function himmel(g, width, bis, stufen) {
  const sky = g.createLinearGradient(0, 0, 0, bis);
  for (const [t, c] of stufen) sky.addColorStop(t, c);
  g.fillStyle = sky;
  g.fillRect(0, 0, width, bis);
}

function flaeche(g, width, y0, y1, stufen) {
  const f = g.createLinearGradient(0, y0, 0, y1);
  for (const [t, c] of stufen) f.addColorStop(t, c);
  g.fillStyle = f;
  g.fillRect(0, y0, width, y1 - y0);
}

function scheibe(g, x, y, r, farbe, hof) {
  const halo = g.createRadialGradient(x, y, r * 0.3, x, y, r * 4.4);
  halo.addColorStop(0, hof);
  halo.addColorStop(1, hof.replace(/[\d.]+\)$/, "0)"));
  g.fillStyle = halo;
  g.beginPath();
  g.arc(x, y, r * 4.4, 0, TAU);
  g.fill();
  g.fillStyle = farbe;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}

// ── Nachtstrand ─────────────────────────────────────────────────────────────

function nacht(g, width, k) {
  const { HORIZON, SHORE } = k;
  himmel(g, width, HORIZON, [[0, "#050a1c"], [0.55, "#0f1f47"], [1, "#2a3f74"]]);
  for (let i = 0; i < 150; i++) {
    g.fillStyle = `rgba(235, 240, 255, ${0.3 + hash(i, 4) * 0.65})`;
    g.beginPath();
    g.arc(hash(i, 1) * width, hash(i, 2) * (HORIZON - 26), 0.6 + hash(i, 3) * 1.1, 0, TAU);
    g.fill();
  }
  const mx = width * 0.17, my = 100;
  scheibe(g, mx, my, 27, "#f1ecd6", "rgba(214, 224, 255, 0.26)");
  g.fillStyle = "rgba(168, 163, 140, 0.5)";
  for (const [dx, dy, r] of [[-9, -7, 6], [8, 4, 4.5], [-3, 11, 3.2], [11, -11, 2.6]]) {
    g.beginPath();
    g.arc(mx + dx, my + dy, r, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 0.13;
  k.wolke(g, width * 0.52, 74, 1);
  k.wolke(g, width * 0.85, 128, 0.72);
  g.globalAlpha = 1;

  flaeche(g, width, HORIZON, SHORE, [[0, "#040c20"], [0.35, "#0a2146"], [0.75, "#12365f"], [1, "#1d4f7a"]]);
  const glanz = g.createRadialGradient(mx, HORIZON, 10, mx, HORIZON, (SHORE - HORIZON) * 1.5);
  glanz.addColorStop(0, "rgba(214, 224, 255, 0.26)");
  glanz.addColorStop(0.5, "rgba(214, 224, 255, 0.08)");
  glanz.addColorStop(1, "rgba(214, 224, 255, 0)");
  g.fillStyle = glanz;
  g.fillRect(0, HORIZON, width, SHORE - HORIZON);
  k.wellen(g, width, "200, 215, 245", 0.6);
  k.schaum(g, width, "rgba(196, 210, 238, 0.78)");
  flaeche(g, width, SHORE + 6, GROUND_Y, [[0, "#4b4862"], [1, "#625b74"]]);

  const dunkel = { stamm: "#2b2433", ringe: "rgba(0, 0, 0, 0.35)", hinten: "#0f2a2c", vorn: "#184241", nuss: "#201a26" };
  k.palme(g, 168, SHORE + 22, 132, 1, dunkel);
  k.palme(g, width - 178, SHORE + 18, 122, -1, dunkel);
  k.palme(g, 44, GROUND_Y - 2, 246, -1, dunkel);
  k.palme(g, width - 44, GROUND_Y - 2, 262, 1, dunkel);
  k.boden(g, width, "#8d8296", "#5f566b", "#a99fb0", "rgba(20, 16, 40, 0.16)");
}

// ── Schneefeld ──────────────────────────────────────────────────────────────

function tanne(g, x, baseY, h) {
  g.fillStyle = "#5a4030";
  g.fillRect(x - h * 0.03, baseY - h * 0.2, h * 0.06, h * 0.2);
  for (let i = 0; i < 4; i++) {
    const top = baseY - h + i * h * 0.19;
    const hw = h * (0.13 + i * 0.07);
    g.fillStyle = i % 2 ? "#266b4d" : "#1f5a41";
    g.beginPath();
    g.moveTo(x, top);
    g.lineTo(x + hw, top + h * 0.3);
    g.lineTo(x - hw, top + h * 0.3);
    g.closePath();
    g.fill();
    // Schnee liegt oben auf jeder Lage, unten ausgefranst
    g.fillStyle = "#f4f8fb";
    g.beginPath();
    g.moveTo(x, top);
    g.lineTo(x + hw * 0.5, top + h * 0.15);
    g.lineTo(x + hw * 0.24, top + h * 0.115);
    g.lineTo(x, top + h * 0.16);
    g.lineTo(x - hw * 0.24, top + h * 0.115);
    g.lineTo(x - hw * 0.5, top + h * 0.15);
    g.closePath();
    g.fill();
  }
}

function berge(g, width, fuss, farbe, abstand, versatz, hoch, saat) {
  for (let i = -1; i * abstand < width + abstand; i++) {
    const cx = i * abstand + versatz;
    const ph = hoch * (0.6 + hash(i + 40, saat) * 0.4);
    g.fillStyle = farbe;
    g.beginPath();
    g.moveTo(cx - ph * 1.35, fuss);
    g.lineTo(cx, fuss - ph);
    g.lineTo(cx + ph * 1.35, fuss);
    g.closePath();
    g.fill();
    g.fillStyle = "#f4f8fb";
    g.beginPath();
    g.moveTo(cx, fuss - ph);
    g.lineTo(cx + ph * 0.42, fuss - ph * 0.69);
    g.lineTo(cx + ph * 0.2, fuss - ph * 0.74);
    g.lineTo(cx + ph * 0.04, fuss - ph * 0.62);
    g.lineTo(cx - ph * 0.17, fuss - ph * 0.75);
    g.lineTo(cx - ph * 0.42, fuss - ph * 0.69);
    g.closePath();
    g.fill();
  }
}

function schneemann(g, x, y, s) {
  g.fillStyle = "#fbfdfe";
  g.strokeStyle = "rgba(120, 150, 180, 0.55)";
  g.lineWidth = 1.2;
  for (const [dy, r] of [[-9, 11], [-25, 8], [-37, 6]]) {
    g.beginPath();
    g.arc(x, y + dy * s, r * s, 0, TAU);
    g.fill();
    g.stroke();
  }
  g.fillStyle = "#23262e";
  g.fillRect(x - 5.5 * s, y - 45 * s, 11 * s, 2 * s);
  g.fillRect(x - 3.6 * s, y - 52 * s, 7.2 * s, 7 * s);
  for (const dx of [-2.2, 2.2]) {
    g.beginPath();
    g.arc(x + dx * s, y - 38.5 * s, 0.9 * s, 0, TAU);
    g.fill();
  }
  g.fillStyle = "#e9792b";
  g.beginPath();
  g.moveTo(x, y - 37 * s);
  g.lineTo(x + 6.5 * s, y - 35.8 * s);
  g.lineTo(x, y - 34.8 * s);
  g.closePath();
  g.fill();
}

function schnee(g, width, k) {
  const { HORIZON, SHORE } = k;
  himmel(g, width, HORIZON, [[0, "#4f7fb0"], [0.6, "#9cc3dc"], [1, "#e6f0f4"]]);
  scheibe(g, width * 0.8, 92, 22, "#fff8e3", "rgba(255, 248, 227, 0.3)");
  k.wolke(g, width * 0.3, 80, 0.9);
  k.wolke(g, width * 0.6, 140, 0.6);
  berge(g, width, HORIZON, "#92abc6", 210, 60, 120, 1);
  berge(g, width, HORIZON, "#6f8fae", 170, 150, 84, 2);

  // Zugefrorener See
  flaeche(g, width, HORIZON, SHORE, [[0, "#8fb9d0"], [0.5, "#c4dde9"], [1, "#dcebf2"]]);
  g.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const t = hash(i, 2);
    const y = HORIZON + 6 + t * t * (SHORE - HORIZON - 16);
    const x = hash(i, 1) * width;
    g.strokeStyle = i % 5 === 0 ? "rgba(90, 130, 160, 0.3)" : "rgba(255, 255, 255, 0.55)";
    g.lineWidth = 1 + t * 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 18 + t * 70, y + (i % 5 === 0 ? 3 + t * 5 : 0));
    g.stroke();
  }
  k.schaum(g, width, "#fdfeff");
  flaeche(g, width, SHORE + 6, GROUND_Y, [[0, "#e3edf4"], [1, "#f2f7fa"]]);

  tanne(g, 168, SHORE + 24, 124);
  tanne(g, 236, SHORE + 30, 92);
  tanne(g, width - 178, SHORE + 20, 116);
  schneemann(g, width * 0.66, SHORE + 34, 1.15);
  tanne(g, 44, GROUND_Y - 2, 232);
  tanne(g, width - 44, GROUND_Y - 2, 246);
  k.boden(g, width, "#f4f8fb", "#c9d9e6", "#ffffff", "rgba(110, 140, 170, 0.18)");
}

// ── Freibad ─────────────────────────────────────────────────────────────────

function schirm(g, x, baseY, h, farbe) {
  const top = baseY - h;
  const rx = h * 0.46, ry = h * 0.2;
  g.fillStyle = "#e4e6ec";
  g.fillRect(x - h * 0.012, top, h * 0.024, h);
  g.save();
  g.beginPath();
  g.ellipse(x, top + ry, rx, ry, 0, Math.PI, TAU);
  g.closePath();
  g.clip();
  // Bahnen laufen von der Spitze nach unten auseinander
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? "#fbfbf6" : farbe;
    g.beginPath();
    g.moveTo(x, top - ry * 0.4);
    g.lineTo(x - rx + (i * rx) / 3, top + ry * 1.1);
    g.lineTo(x - rx + ((i + 1) * rx) / 3, top + ry * 1.1);
    g.closePath();
    g.fill();
  }
  g.restore();
  g.fillStyle = "#e4e6ec";
  g.beginPath();
  g.arc(x, top, h * 0.018, 0, TAU);
  g.fill();
}

function freibad(g, width, k) {
  const { HORIZON, SHORE } = k;
  himmel(g, width, HORIZON, [[0, "#123f6d"], [0.45, "#2d78ab"], [0.85, "#79b6d1"], [1, "#aed7e2"]]);
  scheibe(g, width * 0.17, 100, 29, "#ffefc6", "rgba(255, 237, 184, 0.34)");
  k.wolke(g, width * 0.52, 74, 1);
  k.wolke(g, width * 0.85, 128, 0.72);

  // Sprungturm hinter der Hecke
  const tx = width * 0.74;
  g.fillStyle = "#c9d3de";
  g.fillRect(tx - 3, HORIZON - 132, 6, 132);
  g.fillRect(tx + 30, HORIZON - 132, 6, 132);
  g.fillStyle = "#e9eef3";
  g.fillRect(tx - 34, HORIZON - 136, 76, 7);
  g.fillRect(tx - 22, HORIZON - 84, 64, 6);
  g.strokeStyle = "#c9d3de";
  g.lineWidth = 2;
  for (let y = HORIZON - 124; y < HORIZON - 30; y += 12) {
    g.beginPath();
    g.moveTo(tx + 3, y);
    g.lineTo(tx + 30, y);
    g.stroke();
  }

  // Hecke: hintere dunkle und vordere helle Reihe
  for (const [farbe, schritt, r, y] of [["#2c6e3f", 44, 31, HORIZON - 14], ["#3a8a4f", 52, 25, HORIZON - 1]]) {
    g.fillStyle = farbe;
    g.beginPath();
    for (let x = -20; x < width + schritt; x += schritt) {
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, TAU);
    }
    g.fill();
    g.fillRect(0, y, width, HORIZON + 8 - y);
  }

  // Becken mit Leinen
  flaeche(g, width, HORIZON + 6, SHORE, [[0, "#1c8fc4"], [0.5, "#3fb6dd"], [1, "#7fd8ea"]]);
  k.wellen(g, width, "240, 252, 255", 0.7);
  for (const t of [0.34, 0.58, 0.84]) {
    const y = HORIZON + 6 + t * t * (SHORE - HORIZON - 14);
    const stueck = 12 + t * 18;
    g.lineWidth = 2 + t * 3;
    g.lineCap = "butt";
    for (let x = 0, i = 0; x < width; x += stueck, i++) {
      g.strokeStyle = i % 2 ? "#f6f6f2" : "#e2483d";
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + stueck, y);
      g.stroke();
    }
  }
  // Beckenrand und Platten
  g.fillStyle = "#f1f1ec";
  g.fillRect(0, SHORE - 5, width, 14);
  g.fillStyle = "rgba(120, 120, 110, 0.35)";
  for (let x = 30; x < width; x += 62) g.fillRect(x, SHORE - 5, 1.5, 14);
  flaeche(g, width, SHORE + 9, GROUND_Y, [[0, "#d6cbb9"], [1, "#e8decd"]]);
  g.fillStyle = "rgba(120, 105, 85, 0.24)";
  const mitte = SHORE + 9 + (GROUND_Y - SHORE - 9) * 0.42;
  g.fillRect(0, mitte, width, 1.5);
  for (let x = 14; x < width; x += 48) {
    g.fillRect(x, SHORE + 9, 1.5, mitte - SHORE - 9);
    g.fillRect(x + 24, mitte, 1.5, GROUND_Y - mitte);
  }

  schirm(g, 168, SHORE + 30, 104, "#e2483d");
  schirm(g, width - 178, SHORE + 28, 98, "#2a7fd4");
  schirm(g, 52, GROUND_Y - 2, 218, "#f2b632");
  schirm(g, width - 52, GROUND_Y - 2, 230, "#e2483d");
  k.boden(g, width, "#e0b87d", "#b78d55", "#f6f6f0", "rgba(90, 62, 30, 0.13)");
}

const MALER = [null, nacht, schnee, freibad];

/** Kulisse eines Laden-Platzes malen; false = der Strand von render.js ist dran */
export function malePlatz(g, width, platz, k) {
  const maler = MALER[platz];
  if (!maler) return false;
  g.save();
  maler(g, width, k);
  g.restore();
  return true;
}
