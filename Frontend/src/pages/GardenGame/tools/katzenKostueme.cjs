// tools/katzenKostueme.cjs — Katzen-Kostüme der Farm aus den gelieferten Bögen (18.11.2026): je Bogen vier Katzen auf
// einem eingebrannten Schachbrett (keine echte Durchsicht). Die Bögen liegen unter
// garden-art-vorschau/lieferung/katzen/bogen-<n>.webp (nicht ausgeliefert).
//
//   node src/pages/GardenGame/tools/katzenKostueme.cjs            → Bogen garden-art-vorschau/katzenkostueme.png
//   node src/pages/GardenGame/tools/katzenKostueme.cjs schreiben  → public/garden-assets/wardrobe/<id>.png (128 hoch wie
//                                                                   die anderen Kostüme) und Laden-Bilder gf-kostuem-<id>.webp
//
// Im Spiel: LADEN_KOSTUEME in core/wardrobe.js (Server) und ui/wardrobe.js, Besitz über core/reskins.js „kostuem“.
// Neuer Bogen: dazulegen, die vier IDs in BOEGEN eintragen (links oben, rechts oben, links unten, rechts unten),
// dieselben IDs an den genannten Stellen und im Laden-Katalog ergänzen, „schreiben“ laufen lassen.
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");
const { schneideBogen, alsPng, vorschau } = require("./lieferung.cjs");

const WURZEL = path.resolve(__dirname, "../../../..");
const QUELLE = path.join(WURZEL, "garden-art-vorschau/lieferung/katzen");
const ZIEL = path.join(WURZEL, "public/garden-assets/wardrobe");
const LADEN = path.join(WURZEL, "public/media/laden");
const BOEGEN = {
  "bogen-1": ["drachenritter", "waldlaeufer", "frostsoldat", "geisterpirat"],
  "bogen-2": ["kapitaen", "pharao", "samurai", "tiefsee"],
  "bogen-3": ["cyborg", "schattenninja", "sternenmagier", "hoellenritter"],
  "bogen-4": ["wikinger", "tueftler", "nekromant", "paladin"],
};

(async () => {
  const katzen = [];
  for (const [bogen, ids] of Object.entries(BOEGEN)) {
    const figuren = await schneideBogen(path.join(QUELLE, bogen + ".webp"), { anzahl: 4, hoehe: 64 });
    ids.forEach((id, i) => katzen.push({ id, figur: figuren[i] }));
  }
  const bilder = [];
  for (const k of katzen) bilder.push(await alsPng(k.figur, { raster: 2 }));
  await vorschau(path.join(WURZEL, "garden-art-vorschau/katzenkostueme.png"), bilder, { z: 3, spalten: 8, feld: [112, 136] });
  console.log(katzen.map((k) => k.id).join(" "));
  if (process.argv[2] !== "schreiben") return;

  const hash = (i, s) => Math.abs((Math.sin(i * 12.9898 + s * 78.233) * 43758.5453) % 1);
  for (const [n, k] of katzen.entries()) {
    fs.writeFileSync(path.join(ZIEL, k.id + ".png"), bilder[n].png);
    // Laden-Bild 800 × 600: Katze groß auf Wiese, mit Schatten am Boden (wie die Fellmuster)
    const z = 8, gross = await alsPng(k.figur, { raster: z });
    const wiese = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">
      <rect width="800" height="600" fill="#6fae5c"/>
      <g fill="#64a352">${Array.from({ length: 90 }, (_, i) => `<rect x="${Math.round(hash(i, 1) * 784)}" y="${Math.round(hash(i, 2) * 584)}" width="16" height="8"/>`).join("")}</g>
      <g fill="#7dbb69">${Array.from({ length: 60 }, (_, i) => `<rect x="${Math.round(hash(i, 3) * 784)}" y="${Math.round(hash(i, 4) * 584)}" width="8" height="8"/>`).join("")}</g>
      <ellipse cx="400" cy="${44 + gross.h - 10}" rx="130" ry="20" fill="#3f7a38" opacity="0.55"/>
    </svg>`);
    await sharp(wiese).composite([{ input: gross.png, left: Math.round((800 - gross.w) / 2), top: 44 }])
      .webp({ quality: 90 }).toFile(path.join(LADEN, `gf-kostuem-${k.id}.webp`));
  }
  console.log("geschrieben:", katzen.length, "Kostüme und Laden-Bilder");
})().catch((e) => { console.error(e); process.exit(1); });
