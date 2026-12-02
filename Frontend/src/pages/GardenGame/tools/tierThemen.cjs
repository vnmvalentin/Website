// tools/tierThemen.cjs — Tier-Themen der Farm aus den gelieferten Bögen (18.11.2026): je Tier ein Bild mit vier Fassungen
// auf weißem Grund, immer in dieser Anordnung: oben links Lava, oben rechts Eis, unten links Schatten, unten rechts
// Roboter. Die Bögen liegen unter garden-art-vorschau/lieferung/tiere/<tier>.webp (nicht ausgeliefert).
//
//   node src/pages/GardenGame/tools/tierThemen.cjs            → Bogen garden-art-vorschau/tierthemen.png zum Ansehen
//   node src/pages/GardenGame/tools/tierThemen.cjs schreiben  → public/garden-assets/animals/<tier>/<thema>-1.png und
//                                                               -2.png (Laufbild, berechnet) und die vier Laden-Bilder
//
// Im Spiel: core/reskins.js Kategorie „tierthema“ (Laden-Bundles gf-tiere-<thema>), gezeichnet in engine/Renderer.js
// (_resolveThemaFrames). Neues Tier oder neues Thema: Bogen dazulegen, hier eintragen, „schreiben“ laufen lassen.
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");
const { schneideBogen, alsPng, aufLeinwand, laufBild, vorschau } = require("./lieferung.cjs");

const WURZEL = path.resolve(__dirname, "../../../..");
const QUELLE = path.join(WURZEL, "garden-art-vorschau/lieferung/tiere");
const ZIEL = path.join(WURZEL, "public/garden-assets/animals");
const LADEN = path.join(WURZEL, "public/media/laden");
const THEMEN = ["lava", "eis", "schatten", "roboter"];
// Wo die Beine anfangen (Anteil der Höhe) — wie BEIN_START in farmArtUebernehmen.js
const BEIN_START = { huhn: 0.72, ente: 0.74, phoenix: 0.72, schwein: 0.72, schaf: 0.74, waschbaer: 0.66 };
const ZWEIBEINER = new Set(["huhn", "ente", "phoenix"]);
const HOEHE = 48;   // Rasterpunkte der höchsten Fassung eines Bogens
const RASTER = 4;   // ein Rasterpunkt = 4 Bildpunkte in der Datei
// Welche Tiere auf dem Laden-Bild eines Themas stehen: [tier, x, y (Fußpunkt), Vergrößerung]
const GRUPPENBILD = [["drache", 400, 300, 6], ["kuh", 190, 330, 5], ["einhorn", 615, 330, 5], ["huhn", 300, 545, 5], ["schaf", 505, 550, 5], ["hund", 120, 560, 4], ["katze", 690, 560, 4]];

(async () => {
  const tiere = fs.readdirSync(QUELLE).filter((f) => f.endsWith(".webp")).map((f) => f.replace(".webp", "")).sort();
  const alle = {}; // tier → thema → { eins, zwei }
  const bogen = [];
  for (const tier of tiere) {
    const figuren = await schneideBogen(path.join(QUELLE, tier + ".webp"), {
      anzahl: 4, hoehe: HOEHE, maxSatt: 0.16, gleichGross: true,
      // Schatten-Fassung unten links: heller lila Hof um die Figur
      schaelen: { bereich: [0, 0.5, 0.5, 1], satt: 0.42, hell: 0.68, runden: 12 },
    });
    alle[tier] = {};
    for (const [i, thema] of THEMEN.entries()) {
      const eins = aufLeinwand(figuren[i], figuren[i].w + 4, figuren[i].h);
      const zwei = laufBild(eins, { beinStart: BEIN_START[tier] ?? 0.62, zweibeiner: ZWEIBEINER.has(tier) });
      alle[tier][thema] = { eins, zwei };
      bogen.push(await alsPng(eins, { raster: 2 }));
    }
  }
  await vorschau(path.join(WURZEL, "garden-art-vorschau/tierthemen.png"), bogen, { z: 2, spalten: 8, feld: [132, 104] });
  console.log("Tiere:", tiere.length, tiere.join(" "));
  if (process.argv[2] !== "schreiben") return;

  let bytes = 0;
  for (const tier of tiere) {
    fs.mkdirSync(path.join(ZIEL, tier), { recursive: true });
    for (const thema of THEMEN) {
      for (const [nr, bild] of [[1, alle[tier][thema].eins], [2, alle[tier][thema].zwei]]) {
        const { png } = await alsPng(bild, { raster: RASTER });
        fs.writeFileSync(path.join(ZIEL, tier, `${thema}-${nr}.png`), png);
        bytes += png.length;
      }
    }
  }
  // Laden-Bild je Thema: sieben Tiere auf der Wiese
  const hash = (i, s) => Math.abs((Math.sin(i * 12.9898 + s * 78.233) * 43758.5453) % 1);
  for (const thema of THEMEN) {
    const wiese = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">
      <rect width="800" height="600" fill="#6fae5c"/>
      <g fill="#64a352">${Array.from({ length: 90 }, (_, i) => `<rect x="${Math.round(hash(i, 1) * 784)}" y="${Math.round(hash(i, 2) * 584)}" width="16" height="8"/>`).join("")}</g>
      <g fill="#7dbb69">${Array.from({ length: 60 }, (_, i) => `<rect x="${Math.round(hash(i, 3) * 784)}" y="${Math.round(hash(i, 4) * 584)}" width="8" height="8"/>`).join("")}</g>
      ${GRUPPENBILD.map(([tier, x, y, z]) => `<ellipse cx="${x}" cy="${y - 4}" rx="${Math.round(alle[tier][thema].eins.w * z * 0.36)}" ry="${z * 3}" fill="#3f7a38" opacity="0.5"/>`).join("")}
    </svg>`);
    const comp = [];
    for (const [tier, x, y, z] of GRUPPENBILD) {
      const b = await alsPng(alle[tier][thema].eins, { raster: z });
      comp.push({ input: b.png, left: Math.round(x - b.w / 2), top: Math.round(y - b.h) });
    }
    await sharp(wiese).composite(comp).webp({ quality: 90 }).toFile(path.join(LADEN, `gf-tiere-${thema}.webp`));
  }
  console.log("geschrieben:", tiere.length * THEMEN.length * 2, "Tierbilder,", Math.round(bytes / 1024), "KB, und", THEMEN.length, "Laden-Bilder");
})().catch((e) => { console.error(e); process.exit(1); });
