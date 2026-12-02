// tools/fellmuster.cjs — Fellmuster der Farm-Katze für den Laden der Website (Backend/laden/katalog.js gf-fell-*).
// Rechnet die gelieferte Standard-Katze (public/garden-assets/wardrobe/farmer/normal.png) um: NUR das Fell wird
// umgefärbt, Hut, Hemd, Hose, Schattierung und Zeichnung bleiben. So passt der Stil von selbst zu den gelieferten
// Bildern (18.11.2026: selbst erzeugte Katzen hatte der Nutzer abgelehnt, echte Kostüme liefert er aus seiner Quelle).
//
//   node src/pages/GardenGame/tools/fellmuster.cjs            → Bogen garden-art-vorschau/fellmuster.png zum Ansehen
//   node src/pages/GardenGame/tools/fellmuster.cjs schreiben  → Spielbilder wardrobe/farmer/<id>.png (doppelte Größe wie
//                                                               die gelieferten) und Laden-Bilder media/laden/gf-fell-<id>.webp
//
// Neues Muster: Eintrag in MUSTER (hinten), dann dieselbe ID in FELLMUSTER (Backend garden/core/wardrobe.js UND
// ui/wardrobe.js), in core/reskins.js (Kategorie fell) und im Laden-Katalog. Der Test npm test -- Website gleicht ab.
// Die gelieferten Bilder haben ein Raster von 2 Pixeln; gerechnet wird auf dem halben Bild.
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");

const PUBLIC = path.resolve(__dirname, "../../../../public");
const W = path.join(PUBLIC, "garden-assets/wardrobe");
const OUT = path.resolve(__dirname, "../../../../garden-art-vorschau");
fs.mkdirSync(OUT, { recursive: true });

/** Bild auf dem echten Raster: jedes zweite Pixel. → { w, h, px: Uint8Array RGBA } */
async function lies(rel) {
  const { data, info } = await sharp(path.join(W, rel)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width / 2, h = info.height / 2;
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.copy(px, (y * w + x) * 4, (y * 2 * info.width + x * 2) * 4, (y * 2 * info.width + x * 2) * 4 + 4);
  return { w, h, px };
}
const kopie = (b) => ({ w: b.w, h: b.h, px: new Uint8Array(b.px) });

function hsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, mx ? d / mx : 0, mx];
}
function rgb(h, s, v) {
  const f = (n) => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); };
  return [f(5), f(3), f(1)];
}

/** fn(x, y, [r,g,b], [h,s,v]) → neues [r,g,b] oder nichts (unverändert); nur deckende Pixel */
function jedes(b, fn) {
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    const i = (y * b.w + x) * 4;
    if (b.px[i + 3] === 0) continue;
    const c = [b.px[i], b.px[i + 1], b.px[i + 2]];
    const n = fn(x, y, c, hsv(...c));
    if (n) { b.px[i] = n[0]; b.px[i + 1] = n[1]; b.px[i + 2] = n[2]; }
  }
  return b;
}

const png = (b, z) => sharp(Buffer.from(b.px), { raw: { width: b.w, height: b.h, channels: 4 } }).resize(b.w * z, b.h * z, { kernel: "nearest" }).png().toBuffer();

/** Bogen aus [{ bild, titel }] — z-fach vergrößert auf Wiesengrün, je Reihe `spalten` */
async function bogen(datei, teile, { z = 8, spalten = 4 } = {}) {
  const cw = 56 * z, ch = 70 * z;
  const comp = [];
  for (const [i, t] of teile.entries()) {
    const left = (i % spalten) * cw + Math.round((cw - t.bild.w * z) / 2), top = Math.floor(i / spalten) * ch + 2 * z;
    comp.push({ input: await png(t.bild, z), left, top });
  }
  await sharp({ create: { width: spalten * cw, height: Math.ceil(teile.length / spalten) * ch, channels: 4, background: "#6fae5c" } })
    .composite(comp).png().toFile(path.join(OUT, datei));
}

// Zuordnung der Pixel der Standard-Katze (41 × 64 auf dem halben Raster) zu ihren Teilen: nach Farbton, Sättigung,
// Helligkeit und Lage (Hut oben, Hemd nur am Rumpf) — am Bild nachgestellt.
function klasse(x, y, [r, g, b], [h, s, v]) {
  if (h >= 95 && h <= 185 && s > 0.12) return "hose";                       // dunkelgrüne Latzhose samt Schatten
  if (v < 0.2) return "rand";                                                // Pupillen, schwarze Kontur
  if (y >= 31 && y <= 47 && x > 8 && x < 34 && (h >= 325 || h < 8) && s > 0.25 && v > 0.35) return "hemd"; // rot kariertes Hemd
  if (y >= 31 && y <= 47 && s < 0.2 && v > 0.75 && x > 8 && x < 33) return "hemd";      // seine weißen Karos
  if ((y <= 13 || (y <= 18 && (x <= 8 || x >= 33))) && h >= 18 && h <= 50 && s < 0.64) return "hut";               // Strohhut: matter als das Fell
  if ((h >= 325 || h < 8) && s > 0.2 && s < 0.6 && v > 0.6) return "rosa";   // Ohren innen, Nase, Wangen
  if ((h >= 350 || h <= 52) && s >= 0.5) return "fell";                      // orange bis rotbraun (Streifen, Schwanz)
  if (h >= 15 && h <= 60 && s < 0.5 && v > 0.72) return "hell";              // Schnauze, Latz, Pfoten-Lichter
  return "rest";
}

const klemme = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hash = (i, s = 0) => Math.abs((Math.sin(i * 12.9898 + s * 78.233) * 43758.5453) % 1);
const fellN = (v) => klemme((v - 0.3) / 0.7);          // Helligkeit des Fells auf 0..1
const hellN = (v) => klemme((v - 0.7) / 0.3);
const misch = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
const istFell = (k) => k === "fell" || k === "hell";
const streifen = (v) => v < 0.78;                        // dunkles, sattes Orange = die Tigerstreifen des Originals

const ohren = (y) => y < 9;
const schwanz = (x, y) => x <= 10 && y >= 32 && y <= 57;
const fuesse = (y) => y >= 59;
const haende = (x, y) => y >= 43 && y <= 52 && (x <= 12 || x >= 31);
// Wo eine Siamkatze dunkel ist: Ohren, Schwanz, Pfoten, Maske ums Gesicht (0..1)
function abzeichen(x, y) {
  if (ohren(y) || schwanz(x, y) || fuesse(y) || haende(x, y)) return 1;
  return klemme(1.25 - Math.hypot(x - 20, (y - 26) * 1.15) / 7.5);
}
const KUH = [[9, 21, 5], [31, 15, 6], [21, 12, 3.5], [33, 47, 4], [5, 45, 5], [12, 61, 3], [28, 29, 3]];
const imFleck = (x, y) => KUH.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) + (hash(x * 7 + y * 13, 1) - 0.5) * 1.2 < r);
const imAuge = (x, y) => y >= 18 && y <= 26 && ((x >= 9 && x <= 16) || (x >= 24 && x <= 31));
const augenfleck = (x, y) => Math.hypot((x - 12.5) * 0.95, y - 22.5) < 5.2 || Math.hypot((x - 27.5) * 0.95, y - 22.5) < 5.2;
const auge = (x, y, [, s, v], k, ton) => (k === "rest" && imAuge(x, y) && s < 0.35 && v > 0.3 ? rgb(ton, 0.48, klemme(v * 1.05)) : null);

const weiss = (v, k) => rgb(40, 0.05, k === "hell" ? 0.9 + 0.1 * hellN(v) : 0.8 + 0.2 * fellN(v));
const schwarz = (v) => rgb(250, 0.12, 0.13 + 0.2 * fellN(v));

const MUSTER = [
  {
    id: "siam", name: "Siam",
    fn: (x, y, c, t, k) => {
      const a = auge(x, y, t, k, 205);
      if (a) return a;
      if (!istFell(k)) return;
      const hellTon = rgb(36, k === "hell" ? 0.1 : 0.2, 0.62 + 0.38 * fellN(t[2]));
      return misch(hellTon, rgb(24, 0.5, 0.2 + 0.3 * fellN(t[2])), abzeichen(x, y) * (k === "hell" ? 0.55 : 1));
    },
  },
  {
    id: "schneetiger", name: "Schneetiger",
    fn: (x, y, c, t, k) => {
      const a = auge(x, y, t, k, 190);
      if (a) return a;
      if (k === "hell") return rgb(210, 0.03, 0.9 + 0.1 * hellN(t[2]));
      if (k !== "fell") return;
      return streifen(t[2]) ? rgb(215, 0.12, 0.16 + (t[2] - 0.3) * 0.7) : rgb(210, 0.05, 0.86 + (t[2] - 0.78) * 0.6);
    },
  },
  {
    id: "kuh", name: "Kuhflecken",
    fn: (x, y, c, t, k) => (istFell(k) ? (imFleck(x, y) ? schwarz(t[2]) : weiss(t[2], k)) : undefined),
  },
  {
    id: "galaxie", name: "Galaxie",
    fn: (x, y, c, t, k) => {
      if (k === "hell") return rgb(275, 0.22, 0.82 + 0.18 * hellN(t[2]));
      if (k !== "fell") return;
      if (hash(x * 31 + y * 17, 2) > 0.955) return hash(x + y, 3) > 0.5 ? [255, 255, 255] : [255, 236, 150];
      return rgb(285 - y * 1.1, 0.62, 0.24 + 0.52 * fellN(t[2]));
    },
  },
  {
    id: "panda", name: "Panda",
    fn: (x, y, c, t, k) => {
      if (!istFell(k)) return;
      const dunkel = ohren(y) || schwanz(x, y) || fuesse(y) || haende(x, y) || (y >= 17 && y <= 28 && augenfleck(x, y));
      return dunkel ? schwarz(t[2]) : weiss(t[2], k);
    },
  },
  {
    id: "fuchs", name: "Fuchs",
    fn: (x, y, c, t, k) => {
      if (k === "hell") return rgb(40, 0.04, 0.92 + 0.08 * hellN(t[2]));
      if (k !== "fell") return;
      const n = fellN(t[2]);
      // Schwarze Strümpfe und Ohrspitzen, weiße Schwanzspitze, sonst sattes Rotorange mit kaum sichtbaren Streifen
      if (fuesse(y) || haende(x, y) || y < 5) return rgb(20, 0.35, 0.14 + 0.2 * n);
      if (x <= 9 && y >= 32 && y <= 38) return rgb(40, 0.05, 0.82 + 0.18 * n);
      return rgb(17, 0.86, 0.58 + 0.4 * n);
    },
  },
  {
    id: "rauch", name: "Rauch",
    fn: (x, y, c, t, k) => {
      const a = auge(x, y, t, k, 48);
      if (a) return a;
      if (k === "hell") return rgb(215, 0.03, 0.9 + 0.1 * hellN(t[2]));
      if (k !== "fell") return;
      const n = fellN(t[2]);
      if (fuesse(y) || haende(x, y)) return rgb(215, 0.04, 0.82 + 0.18 * n); // weiße Socken
      return rgb(216, 0.16, 0.3 + 0.36 * n);
    },
  },
  {
    id: "biene", name: "Biene",
    fn: (x, y, c, t, k) => {
      if (k === "hell") return rgb(50, 0.3, 0.92 + 0.08 * hellN(t[2]));
      if (k !== "fell") return;
      // Die Tigerstreifen werden schwarz, dazu Ringe um den Schwanz; der Rest honiggelb
      const ring = schwanz(x, y) && Math.floor((y - 32) / 3) % 2 === 1;
      return streifen(t[2]) || ring ? rgb(40, 0.3, 0.12 + (t[2] - 0.3) * 0.35) : rgb(47, 0.88, 0.74 + (t[2] - 0.78) * 1.1);
    },
  },
];

(async () => {
  const basis = await lies("farmer/normal.png");
  const teile = MUSTER.map((m) => {
    const b = kopie(basis);
    jedes(b, (x, y, c, t) => m.fn(x, y, c, t, klasse(x, y, c, t)));
    return { ...m, bild: b };
  });
  await bogen("fellmuster.png", teile, { z: 8, spalten: 4 });
  console.log(teile.map((t) => t.id).join(" "));
  if (process.argv[2] !== "schreiben") return;

  const LADEN = path.join(PUBLIC, "media/laden");
  for (const t of teile) {
    // Spielbild: doppelte Größe, hart vergrößert — genau das Format der gelieferten Bilder
    await sharp(await png(t.bild, 2)).png({ compressionLevel: 9 }).toFile(path.join(W, "farmer", t.id + ".png"));
    // Laden-Bild 800 × 600: Katze groß auf Wiese, mit Schatten am Boden
    const z = 8, kw = t.bild.w * z, kh = t.bild.h * z;
    const wiese = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">
      <rect width="800" height="600" fill="#6fae5c"/>
      <g fill="#64a352">${Array.from({ length: 90 }, (_, i) => `<rect x="${Math.round(hash(i, 1) * 784)}" y="${Math.round(hash(i, 2) * 584)}" width="16" height="8"/>`).join("")}</g>
      <g fill="#7dbb69">${Array.from({ length: 60 }, (_, i) => `<rect x="${Math.round(hash(i, 3) * 784)}" y="${Math.round(hash(i, 4) * 584)}" width="8" height="8"/>`).join("")}</g>
      <ellipse cx="400" cy="${44 + kh - 10}" rx="118" ry="20" fill="#3f7a38" opacity="0.55"/>
    </svg>`);
    await sharp(wiese).composite([{ input: await png(t.bild, z), left: Math.round((800 - kw) / 2), top: 44 }])
      .webp({ quality: 90 }).toFile(path.join(LADEN, `gf-fell-${t.id}.webp`));
  }
  console.log("geschrieben:", teile.length, "Spielbilder und Laden-Bilder");
})();
