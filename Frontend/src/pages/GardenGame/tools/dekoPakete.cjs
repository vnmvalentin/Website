// tools/dekoPakete.cjs — gelieferte Deko-Bögen (viele Stücke frei verteilt auf weißem Grund, je Bogen ein Thema) in
// einzelne, freigestellte Deko-Bilder zerlegen. Quellen: Frontend/garden-art-vorschau/lieferung/deko/<thema>.webp
// (nicht ausgeliefert), Ziel: public/garden-assets/deco/pakete/<thema>/<stück>.png. Welche Stücke es gibt, wie sie
// heißen und wo sie auf dem Bogen stehen, steht in tools/dekoPaketeListe.cjs.
//
//   node src/pages/GardenGame/tools/dekoPakete.cjs teile <ordner>       Bögen mit nummerierten Teilen zum Ansehen
//   node src/pages/GardenGame/tools/dekoPakete.cjs pruefen <ordner>     zugeschnittene Stücke je Thema als Bogen auf Wiese
//   node src/pages/GardenGame/tools/dekoPakete.cjs loecher <ordner>     Verdacht auf herausgeschnittene helle Flächen: Liste + Vorher/Nachher-Bogen
//   node src/pages/GardenGame/tools/dekoPakete.cjs schreiben            Spielbilder und Laden-Bilder ins Projekt
//
// Was passiert: Weiß vom Rand her wegfluten, eingeschlossenes Weiß entfernen (Lücken im Zaun, zwischen Ästen), den
// blassen Schein um leuchtende Stücke abtragen (auf der Wiese sähe er wie ein Schmutzrand aus), zusammenhängende Teile
// finden. Ein Stück ist alles, dessen Mitte in seinem Rechteck aus der Liste liegt (Pilzgruppen, Funken, Laternen).
//
// FALLE (21.11.2026): Schritt 2 und 3 können nicht wissen, ob eine helle Fläche im Inneren Hintergrund ist (Lücke im
// Zaun) oder zum Stück gehört (Laternenglas, Kristall, Stern im Laub). Solche Flächen fehlten dann als Loch. Dafür gibt
// es in der Liste `fuelle: [[x, y], …]` — Punkte auf dem Bogen; das Loch, dessen Mitte dort liegt, bekommt die Farben
// des Bogens zurück. `loecher` zeigt die Verdachtsfälle samt Punkt zum Übernehmen.
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const FRONTEND = path.resolve(__dirname, "../../../..");
const QUELLE = path.join(FRONTEND, "garden-art-vorschau/lieferung/deko");
const ZIEL = path.join(FRONTEND, "public/garden-assets/deco/pakete");
const LADEN = path.join(FRONTEND, "public/media/laden");
// Schuppen und Briefkasten eines Pakets (tools/paketGebaeude.cjs) — stehen im Laden-Bild vorne mit
const GEBAEUDE = ["shed_variants", "mailbox_variants"].map((o) => path.join(FRONTEND, "public/garden-assets/world", o));

/** Die Gebäude-Bilder eines Pakets als Stücke fürs Laden-Bild (fehlt eines, fehlt es eben). */
async function gebaeudeVon(paketId) {
  const aus = [];
  for (const ordner of GEBAEUDE) {
    const datei = path.join(ordner, `paket_${paketId}.png`);
    if (!fs.existsSync(datei)) continue;
    const { data, info } = await sharp(datei).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    aus.push({ bild: { roh: data, w: info.width, h: info.height } });
  }
  return aus;
}

const sv = (d, i) => {
  const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  return [mx ? (mx - mn) / mx : 0, mx / 255];
};

/** Bogen laden und in Teile zerlegen → { data, W, H, marke (Teilnummer je Punkt, 0 = Grund), teile: [{ nr, n, x0, y0, x1, y1 }] } */
async function zerlege(datei) {
  const { data, info } = await sharp(datei).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H;
  const grund = new Uint8Array(N);
  const stapel = [];
  const nachbarn = (i) => { const x = i % W; return [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i >= W ? i - W : -1, i < N - W ? i + W : -1]; };
  // 1) Weiß vom Rand her fluten
  const istWeiss = (i) => { const [s, v] = sv(data, i); return s <= 0.1 && v >= 0.9; };
  const rein = (i) => { if (!grund[i] && istWeiss(i)) { grund[i] = 1; stapel.push(i); } };
  for (let x = 0; x < W; x++) { rein(x); rein((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { rein(y * W); rein(y * W + W - 1); }
  while (stapel.length) for (const j of nachbarn(stapel.pop())) if (j >= 0) rein(j);
  // 2) Eingeschlossenes reines Weiß (Lücken im Zaun, im Geäst) ab einer kleinen Größe
  const gesehen = new Uint8Array(N);
  const reinWeiss = (i) => { const [s, v] = sv(data, i); return s <= 0.04 && v >= 0.965; };
  for (let start = 0; start < N; start++) {
    if (grund[start] || gesehen[start] || !reinWeiss(start)) continue;
    const insel = [];
    gesehen[start] = 1;
    stapel.push(start);
    while (stapel.length) {
      const i = stapel.pop();
      insel.push(i);
      for (const j of nachbarn(i)) if (j >= 0 && !grund[j] && !gesehen[j] && reinWeiss(j)) { gesehen[j] = 1; stapel.push(j); }
    }
    if (insel.length >= 14) for (const i of insel) grund[i] = 1;
  }
  // 3) Blassen Schein abtragen: vom Rand her helle, wenig farbige Punkte, bis etwas Kräftiges kommt
  for (let runde = 0; runde < 10; runde++) {
    const weg = [];
    for (let i = 0; i < N; i++) {
      if (grund[i]) continue;
      const [s, v] = sv(data, i);
      if (v < 0.8 || s > 0.3) continue;
      if (nachbarn(i).some((j) => j < 0 || grund[j])) weg.push(i);
    }
    if (!weg.length) break;
    for (const i of weg) grund[i] = 1;
  }
  // 4) Zusammenhängende Teile (8er-Nachbarschaft)
  const marke = new Int32Array(N);
  const teile = [];
  for (let start = 0; start < N; start++) {
    if (grund[start] || marke[start]) continue;
    const nr = teile.length + 1;
    const t = { nr, n: 0, x0: W, y0: H, x1: 0, y1: 0, satt: 0 };
    marke[start] = nr;
    stapel.push(start);
    while (stapel.length) {
      const i = stapel.pop(), x = i % W, y = (i - x) / W;
      t.n++;
      t.satt += sv(data, i)[0];
      if (x < t.x0) t.x0 = x;
      if (x > t.x1) t.x1 = x;
      if (y < t.y0) t.y0 = y;
      if (y > t.y1) t.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (!grund[j] && !marke[j]) { marke[j] = nr; stapel.push(j); }
      }
    }
    t.satt /= t.n;
    teile.push(t);
  }
  return { data, W, H, marke, teile };
}

/**
 * Ein Stück ausschneiden: alle Teile, deren Mitte im Rechteck [x0, y0, x1, y1] liegt — außer denen in einem der
 * Rechtecke `ohne` (ein Nachbarstück, das in den Rahmen ragt). Kleine graue Krümel (Rauchfetzen) bleiben weg.
 * `fuelle`: Punkte [x, y] auf dem Bogen — eingeschlossene Löcher, deren Mitte dort liegt, werden wieder gefüllt.
 * `weg`: Rechtecke wie `ohne`, aber der Rahmen des Stücks bleibt, wie er mit diesen Teilen wäre. Für Krümel, die
 * zum Stück gezählt wurden (Rauchfetzen, lose Blätter): Das Spiel passt jedes Bild in seine Felder ein — würde der
 * Rahmen schrumpfen, stünde das Stück danach größer da als vorher.
 * → { roh, w, h, x0, y0 } oder null
 */
function schneide(bogen, [rx0, ry0, rx1, ry1], ohne = [], fuelle = [], weg = []) {
  const { data, W, marke, teile } = bogen;
  const in_ = (t, [a, b, c, d]) => (t.x0 + t.x1) / 2 >= a && (t.x0 + t.x1) / 2 <= c && (t.y0 + t.y1) / 2 >= b && (t.y0 + t.y1) / 2 <= d;
  const drin = teile.filter((t) => t.n >= 3 && !(t.n < 60 && t.satt < 0.18) && in_(t, [rx0, ry0, rx1, ry1]) && !ohne.some((o) => in_(t, o)));
  if (!drin.length) return null;
  const nrs = new Set(drin.filter((t) => !weg.some((o) => in_(t, o))).map((t) => t.nr));
  const x0 = Math.min(...drin.map((t) => t.x0)), y0 = Math.min(...drin.map((t) => t.y0));
  const x1 = Math.max(...drin.map((t) => t.x1)), y1 = Math.max(...drin.map((t) => t.y1));
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const roh = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y0 + y) * W + x0 + x;
    if (!nrs.has(marke[i])) continue;
    data.copy(roh, (y * w + x) * 4, i * 4, i * 4 + 3);
    roh[(y * w + x) * 4 + 3] = 255;
  }
  const stueck = { roh, w, h, x0, y0 };
  if (fuelle.length) {
    const offen = new Set(fuelle.map((_, i) => i));
    for (const l of findeLoecher(bogen, stueck)) {
      const i = fuelle.findIndex(([px, py]) => Math.abs(px - l.x) <= FUELL_NAEHE && Math.abs(py - l.y) <= FUELL_NAEHE);
      if (i < 0) continue;
      offen.delete(i);
      for (const p of l.punkte) {
        data.copy(roh, p * 4, ((y0 + Math.floor(p / w)) * W + x0 + (p % w)) * 4, ((y0 + Math.floor(p / w)) * W + x0 + (p % w)) * 4 + 3);
        roh[p * 4 + 3] = 255;
      }
    }
    // Ein Punkt ohne Loch heißt: die Liste passt nicht mehr zum Bogen — nicht still übergehen.
    if (offen.size) throw new Error(`fuelle: kein Loch bei ${[...offen].map((i) => fuelle[i].join(",")).join(" und ")}`);
  }
  return stueck;
}

// Wie weit die Mitte eines Lochs vom Punkt aus der Liste entfernt sein darf (Bildpunkte auf dem Bogen)
const FUELL_NAEHE = 4;

/**
 * Eingeschlossene Löcher eines zugeschnittenen Stücks: durchsichtige Flächen ohne Verbindung zum Rand des Zuschnitts.
 * → [{ n, x, y (Mitte auf dem Bogen), rein (Anteil reines Weiß im Bogen, 0…1), punkte (Lage im Zuschnitt) }]
 * Hintergrund ist fast ganz reines Weiß; eine Fläche mit wenig reinem Weiß gehörte vermutlich zum Stück.
 */
function findeLoecher(bogen, { roh, w, h, x0, y0 }) {
  const N = w * h, aussen = new Uint8Array(N), gesehen = new Uint8Array(N), stapel = [];
  const nachbarn = (i) => { const x = i % w; return [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i >= w ? i - w : -1, i < N - w ? i + w : -1]; };
  const rein = (i) => { if (!aussen[i] && !roh[i * 4 + 3]) { aussen[i] = 1; stapel.push(i); } };
  for (let x = 0; x < w; x++) { rein(x); rein((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { rein(y * w); rein(y * w + w - 1); }
  while (stapel.length) for (const j of nachbarn(stapel.pop())) if (j >= 0) rein(j);
  const loecher = [];
  for (let start = 0; start < N; start++) {
    if (roh[start * 4 + 3] || aussen[start] || gesehen[start]) continue;
    const punkte = [];
    let sx = 0, sy = 0, weiss = 0;
    gesehen[start] = 1;
    stapel.push(start);
    while (stapel.length) {
      const i = stapel.pop(), x = i % w, y = (i - x) / w, q = ((y0 + y) * bogen.W + x0 + x) * 4;
      punkte.push(i); sx += x; sy += y;
      if (Math.min(bogen.data[q], bogen.data[q + 1], bogen.data[q + 2]) >= 250) weiss++;
      for (const j of nachbarn(i)) if (j >= 0 && !roh[j * 4 + 3] && !aussen[j] && !gesehen[j]) { gesehen[j] = 1; stapel.push(j); }
    }
    loecher.push({ n: punkte.length, x: x0 + Math.round(sx / punkte.length), y: y0 + Math.round(sy / punkte.length), rein: weiss / punkte.length, punkte });
  }
  return loecher;
}

/** Freigestelltes Stück als PNG: doppelt so groß (harte Kanten bleiben hart), Farben auf eine Palette begrenzt */
async function alsPng({ roh, w, h }, mal = 2) {
  return sharp(roh, { raw: { width: w, height: h, channels: 4 } })
    .resize(w * mal, h * mal, { kernel: "nearest" })
    .png({ palette: true, colours: 255, dither: 0, compressionLevel: 9, effort: 10 }).toBuffer();
}

async function befehlTeile(ordner) {
  fs.mkdirSync(ordner, { recursive: true });
  for (const f of fs.readdirSync(QUELLE).filter((x) => x.endsWith(".webp"))) {
    const b = await zerlege(path.join(QUELLE, f));
    const gross = b.teile.filter((t) => t.n >= 40);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${b.W * 2}" height="${b.H * 2}">` + gross.map((t) =>
      `<rect x="${t.x0 * 2}" y="${t.y0 * 2}" width="${(t.x1 - t.x0) * 2}" height="${(t.y1 - t.y0) * 2}" fill="none" stroke="#e00" stroke-width="1.5"/>` +
      `<text x="${t.x0 * 2 + 2}" y="${t.y0 * 2 + 15}" font-size="15" font-family="Arial" font-weight="bold" fill="#00c" stroke="#fff" stroke-width="0.6">${t.x0},${t.y0}</text>`).join("") + "</svg>";
    // Was übrig bleibt, auf Wiesengrün — so sieht man auch, was der Schein-Abtrag weggenommen hat
    const frei = Buffer.alloc(b.W * b.H * 4);
    for (let i = 0; i < b.W * b.H; i++) if (b.marke[i]) { b.data.copy(frei, i * 4, i * 4, i * 4 + 3); frei[i * 4 + 3] = 255; }
    await sharp({ create: { width: b.W * 2, height: b.H * 2, channels: 4, background: "#6fae5c" } })
      .composite([{ input: await sharp(frei, { raw: { width: b.W, height: b.H, channels: 4 } }).resize(b.W * 2, b.H * 2, { kernel: "nearest" }).png().toBuffer() }, { input: Buffer.from(svg) }])
      .png().toFile(path.join(ordner, f.replace(".webp", "-teile.png")));
    console.log(f, "Teile:", b.teile.length, "davon groß:", gross.length);
  }
}

async function alleStuecke() {
  const { PAKETE } = require("./dekoPaketeListe.cjs");
  const aus = [];
  for (const p of PAKETE) {
    const bogen = await zerlege(path.join(QUELLE, `${p.id}.webp`));
    for (const s of p.stuecke) {
      let bild;
      try { bild = schneide(bogen, s.box, s.ohne || [], s.fuelle || [], s.weg || []); } catch (e) { throw new Error(`${p.id}/${s.datei}: ${e.message}`); }
      if (!bild) throw new Error(`${p.id}/${s.datei}: im Rechteck ${s.box} liegt nichts`);
      aus.push({ paket: p, stueck: s, bild });
    }
  }
  return aus;
}

/**
 * Verdachtsfälle zeigen: Löcher ab 30 Punkten, die im Bogen zu weniger als VERDACHT reines Weiß sind und noch nicht in
 * `fuelle` stehen. Je Paket ein Bogen: links wie jetzt geschnitten (Loch magenta), rechts gefüllt.
 */
const VERDACHT = 0.3;
async function befehlLoecher(ordner) {
  fs.mkdirSync(ordner, { recursive: true });
  const { PAKETE } = require("./dekoPaketeListe.cjs");
  for (const p of PAKETE) {
    const bogen = await zerlege(path.join(QUELLE, `${p.id}.webp`));
    const comp = [], svg = [];
    let x = 8, hoch = 0;
    for (const s of p.stuecke) {
      const jetzt = schneide(bogen, s.box, s.ohne || [], s.fuelle || [], s.weg || []);
      const verdacht = findeLoecher(bogen, jetzt).filter((l) => l.n >= 30 && l.rein < VERDACHT);
      if (!verdacht.length) continue;
      console.log(`${p.id}/${s.datei}: ` + verdacht.map((l) => `[${l.x}, ${l.y}] ${l.n} Punkte, ${Math.round(l.rein * 100)} % weiß`).join(" · "));
      const markiert = Buffer.from(jetzt.roh);
      for (const l of verdacht) for (const i of l.punkte) { markiert[i * 4] = 255; markiert[i * 4 + 1] = 0; markiert[i * 4 + 2] = 255; markiert[i * 4 + 3] = 255; }
      const voll = schneide(bogen, s.box, s.ohne || [], [...(s.fuelle || []), ...verdacht.map((l) => [l.x, l.y])], s.weg || []);
      for (const roh of [markiert, voll.roh]) {
        comp.push({ input: await sharp(roh, { raw: { width: jetzt.w, height: jetzt.h, channels: 4 } }).resize(jetzt.w * 2, jetzt.h * 2, { kernel: "nearest" }).png().toBuffer(), left: x, top: 8 });
        x += jetzt.w * 2 + 6;
      }
      svg.push(`<text x="${x - jetzt.w * 4 - 12}" y="HOEHE" font-size="14" font-family="Arial" fill="#fff">${s.datei}</text>`);
      x += 16;
      hoch = Math.max(hoch, jetzt.h * 2);
    }
    if (!comp.length) continue;
    comp.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${x}" height="${hoch + 36}">${svg.join("").replace(/HOEHE/g, String(hoch + 28))}</svg>`) });
    await sharp({ create: { width: x, height: hoch + 36, channels: 4, background: "#5f9e4f" } }).composite(comp).png().toFile(path.join(ordner, `${p.id}-loecher.png`));
  }
}

async function befehlPruefen(ordner) {
  fs.mkdirSync(ordner, { recursive: true });
  const alle = await alleStuecke();
  const { PAKETE } = require("./dekoPaketeListe.cjs");
  for (const p of PAKETE) {
    const meine = alle.filter((a) => a.paket === p);
    const FW = 230, FH = 250, SP = 7;
    const comp = [];
    const svg = [];
    for (const [i, a] of meine.entries()) {
      const x = (i % SP) * FW, y = Math.floor(i / SP) * FH;
      comp.push({ input: await sharp(a.bild.roh, { raw: { width: a.bild.w, height: a.bild.h, channels: 4 } }).png().toBuffer(), left: x + Math.round((FW - a.bild.w) / 2), top: y + FH - 28 - a.bild.h });
      svg.push(`<text x="${x + FW / 2}" y="${y + FH - 8}" font-size="14" font-family="Arial" text-anchor="middle" fill="#fff">${a.stueck.name} ${a.stueck.w}×${a.stueck.h}</text>`);
    }
    const W = SP * FW, H = Math.ceil(meine.length / SP) * FH;
    comp.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${svg.join("")}</svg>`) });
    await sharp({ create: { width: W, height: H, channels: 4, background: "#5f9e4f" } }).composite(comp).png().toFile(path.join(ordner, `${p.id}-stuecke.png`));
    console.log(p.id, meine.length, "Stücke");
  }
}

async function befehlSchreiben() {
  const alle = await alleStuecke();
  const { PAKETE } = require("./dekoPaketeListe.cjs");
  let bytes = 0;
  for (const a of alle) {
    const dir = path.join(ZIEL, a.paket.id);
    fs.mkdirSync(dir, { recursive: true });
    const png = await alsPng(a.bild);
    fs.writeFileSync(path.join(dir, `${a.stueck.datei}.png`), png);
    bytes += png.length;
  }
  // Laden-Bild je Paket (800 × 600): Schuppen, Briefkasten und die Stücke des Pakets auf Wiese, in Reihen
  for (const p of PAKETE) {
    const meine = [...(await gebaeudeVon(p.id)), ...alle.filter((a) => a.paket === p)];
    const W = 800, H = 600, RAND = 14;
    // Reihen füllen: Stücke nach Höhe sortiert, verkleinert, bis alles passt
    let mass = 1.0, lage = null;
    for (; mass > 0.2; mass -= 0.03) {
      const reihen = [];
      let x = RAND, y = RAND, hoch = 0, ok = true;
      for (const a of [...meine].sort((u, v) => v.bild.h - u.bild.h)) {
        const w = Math.round(a.bild.w * mass), h = Math.round(a.bild.h * mass);
        if (x + w > W - RAND) { x = RAND; y += hoch + 8; hoch = 0; }
        if (y + h > H - RAND) { ok = false; break; }
        reihen.push({ a, x, y, w, h, reihe: y });
        x += w + 8;
        hoch = Math.max(hoch, h);
      }
      if (ok) { lage = reihen; break; }
    }
    const hoeheJe = new Map();
    for (const l of lage) hoeheJe.set(l.reihe, Math.max(hoeheJe.get(l.reihe) || 0, l.h));
    const comp = [];
    for (const l of lage) {
      comp.push({ input: await sharp(l.a.bild.roh, { raw: { width: l.a.bild.w, height: l.a.bild.h, channels: 4 } }).resize(l.w, l.h, { kernel: "lanczos3" }).png().toBuffer(), left: l.x, top: l.y + hoeheJe.get(l.reihe) - l.h });
    }
    await sharp({ create: { width: W, height: H, channels: 4, background: "#5f9e4f" } }).composite(comp).webp({ quality: 86 }).toFile(path.join(LADEN, `gf-deko-${p.id}.webp`));
  }
  console.log(`${alle.length} Stücke geschrieben, ${(bytes / 1024).toFixed(0)} KB, ${PAKETE.length} Laden-Bilder`);
}

module.exports = { zerlege, schneide, alsPng, findeLoecher };
if (require.main === module) {
  const [befehl, ordner] = process.argv.slice(2);
  const lauf = befehl === "teile" ? befehlTeile(ordner) : befehl === "pruefen" ? befehlPruefen(ordner) : befehl === "loecher" ? befehlLoecher(ordner) : befehl === "schreiben" ? befehlSchreiben() : Promise.reject(new Error("teile <ordner> | pruefen <ordner> | loecher <ordner> | schreiben"));
  lauf.catch((e) => { console.error(e.message); process.exit(1); });
}
