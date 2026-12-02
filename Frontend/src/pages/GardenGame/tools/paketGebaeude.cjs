// tools/paketGebaeude.cjs — Schuppen und Briefkästen der Deko-Pakete (21.11.2026): gelieferte Bögen (mehrere Stücke
// auf weißem Grund) in einzelne, freigestellte Bilder zerlegen. Quellen: Frontend/garden-art-vorschau/lieferung/gebaeude/
// (nicht ausgeliefert), Ziel: public/garden-assets/world/shed_variants/paket_<thema>.png und
// …/mailbox_variants/paket_<thema>.png. Die Namen stehen in core/reskins.js (Backend), ui/reskins.js und
// engine/Renderer.js (MAILBOX_RESKIN_BILD); die Türmaße der Schuppen in engine/hausTuer.js.
//
//   node src/pages/GardenGame/tools/paketGebaeude.cjs pruefen <ordner>   alle Stücke auf Wiese + Verdachts-Löcher
//   node src/pages/GardenGame/tools/paketGebaeude.cjs schreiben          Bilder ins Projekt
//
// Zugeschnitten wird mit denselben Schritten wie die Deko (tools/dekoPakete.cjs). Anders als dort ist ein Gebäude
// eine geschlossene Form: eingeschlossene Löcher, die im Bogen nicht fast ganz reines Weiß sind (leuchtende Fenster,
// Bullaugen, Augen), werden von selbst wieder gefüllt. Was trotzdem falsch ist, steht je Stück in `fuelle` / `offen`.
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { zerlege, schneide, findeLoecher } = require("./dekoPakete.cjs");

const FRONTEND = path.resolve(__dirname, "../../../..");
const QUELLE = path.join(FRONTEND, "garden-art-vorschau/lieferung/gebaeude");
const ZIEL = path.join(FRONTEND, "public/garden-assets/world");

// box = Rechteck auf dem Bogen: zum Stück gehört jedes Teil, dessen Mitte darin liegt.
// fuelle = Punkte: dieses Loch auf jeden Fall füllen. offen = Punkte: dieses Loch NICHT füllen (echte Lücke).
// ohne = Rechtecke: Teile, deren Mitte darin liegt, gehören nicht dazu.
const BOEGEN = [
  { datei: "schuppen-1.webp", art: "shed", stuecke: [
    { thema: "tiefsee", box: [0, 0, 512, 385] },
    { thema: "galaxie", box: [512, 0, 1024, 385], fuelle: [[786, 251]] }, // Wirbel in der Tür
    { thema: "lava", box: [0, 385, 512, 765] },
    { thema: "schrott", box: [512, 385, 1024, 765] },
  ] },
  { datei: "schuppen-2.webp", art: "shed", stuecke: [
    { thema: "spuk", box: [0, 0, 512, 572] },
    { thema: "feen", box: [512, 0, 1024, 572] },
  ] },
  { datei: "briefkasten-1.webp", art: "mailbox", stuecke: [
    { thema: "tiefsee", box: [0, 0, 262, 572] },
    { thema: "galaxie", box: [262, 0, 512, 572], fuelle: [[337, 183]] }, // Wirbel in der Klappe
    { thema: "lava", box: [512, 0, 770, 572] },
    { thema: "schrott", box: [770, 0, 1024, 572] },
  ] },
  { datei: "briefkasten-2.jpg", art: "mailbox", stuecke: [
    // Die zwei blassen Geister neben dem Kasten überstehen das Freistellen nur als graue Krümel — ganz weglassen
    { thema: "spuk", box: [0, 0, 262, 600], ohne: [[20, 190, 48, 230], [248, 165, 265, 197]] },
    { thema: "feen", box: [262, 0, 520, 600], fuelle: [[366, 87]] }, // heller Punkt auf dem Pilzhut
  ] },
];
const ORDNER = { shed: "shed_variants", mailbox: "mailbox_variants" };
// Löcher ab dieser Größe, die im Bogen zu weniger als diesem Anteil reines Weiß sind, gehören zum Gebäude. Bewusst
// streng: bei 0,6 wurden Lücken im Fischernetz, zwischen Seegras und in Spinnweben zu weißen Flecken.
const LOCH_MIN = 6, LOCH_WEISS = 0.15;
const nah = (punkte, l) => (punkte || []).some(([x, y]) => Math.abs(x - l.x) <= 4 && Math.abs(y - l.y) <= 4);

async function alleStuecke() {
  const aus = [];
  for (const b of BOEGEN) {
    const bogen = await zerlege(path.join(QUELLE, b.datei));
    for (const s of b.stuecke) {
      const roh = schneide(bogen, s.box, s.ohne || []);
      if (!roh) throw new Error(`${b.datei}/${s.thema}: im Rechteck ${s.box} liegt nichts`);
      const loecher = findeLoecher(bogen, roh);
      const fuellen = loecher.filter((l) => !nah(s.offen, l) && (nah(s.fuelle, l) || (l.n >= LOCH_MIN && l.rein < LOCH_WEISS)));
      const bild = fuellen.length ? schneide(bogen, s.box, s.ohne || [], fuellen.map((l) => [l.x, l.y])) : roh;
      aus.push({ art: b.art, thema: s.thema, bild, gefuellt: fuellen, bleibt: loecher.filter((l) => !fuellen.includes(l) && l.n >= 30) });
    }
  }
  return aus;
}

const alsPng = ({ roh, w, h }) => sharp(roh, { raw: { width: w, height: h, channels: 4 } })
  .png({ palette: true, colours: 255, dither: 0, compressionLevel: 9, effort: 10 }).toBuffer();

async function befehlPruefen(ordner) {
  fs.mkdirSync(ordner, { recursive: true });
  const alle = await alleStuecke();
  for (const art of ["shed", "mailbox"]) {
    const meine = alle.filter((a) => a.art === art);
    const comp = [], svg = [];
    let x = 10, hoch = 0;
    for (const a of meine) {
      // gefüllte Löcher magenta daneben, damit man sieht, was ergänzt wurde
      const markiert = Buffer.from(a.bild.roh);
      for (const l of a.gefuellt) for (const i of l.punkte) { markiert[i * 4] = 255; markiert[i * 4 + 1] = 0; markiert[i * 4 + 2] = 255; }
      for (const roh of [a.bild.roh, markiert]) {
        comp.push({ input: await sharp(roh, { raw: { width: a.bild.w, height: a.bild.h, channels: 4 } }).png().toBuffer(), left: x, top: 10 });
        x += a.bild.w + 8;
      }
      svg.push(`<text x="${x - a.bild.w * 2 - 16}" y="HOEHE" font-size="15" font-family="Arial" fill="#fff">${a.thema} ${a.bild.w}×${a.bild.h}</text>`);
      hoch = Math.max(hoch, a.bild.h);
      console.log(`${art}/${a.thema}: ${a.bild.w}×${a.bild.h}, gefüllt ${a.gefuellt.length}` + (a.bleibt.length ? `, offen geblieben: ${a.bleibt.map((l) => `[${l.x}, ${l.y}] ${l.n} Punkte ${Math.round(l.rein * 100)} % weiß`).join(" · ")}` : ""));
    }
    comp.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${x}" height="${hoch + 40}">${svg.join("").replace(/HOEHE/g, String(hoch + 32))}</svg>`) });
    await sharp({ create: { width: x, height: hoch + 40, channels: 4, background: "#5f9e4f" } }).composite(comp).png().toFile(path.join(ordner, `${art}.png`));
  }
}

async function befehlSchreiben() {
  let bytes = 0;
  for (const a of await alleStuecke()) {
    const png = await alsPng(a.bild);
    fs.writeFileSync(path.join(ZIEL, ORDNER[a.art], `paket_${a.thema}.png`), png);
    bytes += png.length;
    console.log(`${ORDNER[a.art]}/paket_${a.thema}.png ${a.bild.w}×${a.bild.h} ${(png.length / 1024).toFixed(0)} KB`);
  }
  console.log(`zusammen ${(bytes / 1024).toFixed(0)} KB`);
}

if (require.main === module) {
  const [befehl, ordner] = process.argv.slice(2);
  const lauf = befehl === "pruefen" ? befehlPruefen(ordner) : befehl === "schreiben" ? befehlSchreiben() : Promise.reject(new Error("pruefen <ordner> | schreiben"));
  lauf.catch((e) => { console.error(e.message); process.exit(1); });
}
