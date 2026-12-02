// tools/lieferung.cjs — gelieferte Bildbögen der Farm zuschneiden: mehrere Figuren auf EINEM Bild (2 × 2), entweder auf
// weißem Grund (Tiere) oder auf einem eingebrannten Schachbrett statt echter Durchsicht (Katzen-Kostüme).
//
// Was passiert: Hintergrund vom Rand her wegfluten (hell und fast farblos — die Figuren haben dunkle Konturen, die den
// Lauf stoppen), eingeschlossenen Hintergrund entfernen, zusammenhängende Figuren finden, lose Teile (Funken, Sterne)
// der nächsten Figur zuschlagen, jede Figur ausschneiden, auf die Zielhöhe im Pixelraster des Spiels rechnen,
// Durchsicht hart machen (kein Halbtransparent), Farben auf eine Palette begrenzen, um das Raster vergrößert speichern.
//
//   const { schneideBogen, alsPng, laufBild, vorschau } = require("./lieferung.cjs");
//   const figuren = await schneideBogen(datei, { anzahl: 4, hoehe: 64 });   // von links oben nach rechts unten
//   const png = await alsPng(figuren[0], { raster: 2 });
// Aufgerufen von tools/katzenKostueme.cjs und tools/tierThemen.cjs.
const sharp = require("sharp");

function hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  return [mx ? (mx - mn) / mx : 0, mx / 255];
}

/**
 * @param {string} datei
 * @param {object} o
 * @param {number} o.anzahl         so viele Figuren stehen auf dem Bogen
 * @param {number} o.hoehe          Zielhöhe in Rasterpunkten
 * @param {number} [o.maxSatt]      Hintergrund: höchstens so farbig (0..1)
 * @param {boolean} [o.gleichGross] alle Figuren im selben Maßstab (die höchste bekommt `hoehe`) statt jede auf volle Höhe
 * @param {object} [o.schaelen]     heller Schein um eine Figur (z. B. Schatten-Tiere mit lila Hof): in dem Bildbereich
 *                                  { bereich: [x0, y0, x1, y1] (Anteile), satt, hell, runden } werden vom Rand der Figur
 *                                  her helle, blasse Punkte abgetragen, bis die dunkle Kontur erreicht ist
 * @returns {Promise<{ roh: Buffer, w: number, h: number }[]>}  RGBA im Raster des Spiels, Durchsicht nur 0 oder 255
 */
async function schneideBogen(datei, { anzahl, hoehe, maxSatt = 0.1, gleichGross = false, schaelen = null }) {
  const { data, info } = await sharp(datei).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H;
  const sv = (i) => hsv(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  // Wie dunkel der Hintergrund höchstens ist, steht am Bildrand: bei einem Schachbrett das dunklere der beiden Felder
  // (je Bogen verschieden grau), bei weißem Grund fast Weiß. Etwas Luft für die Unschärfe der Bildkompression.
  const werte = [];
  const rand = (x, y) => { const [s, v] = sv(y * W + x); if (s <= maxSatt) werte.push(v); };
  for (let x = 0; x < W; x++) for (let k = 0; k < 6; k++) { rand(x, k); rand(x, H - 1 - k); }
  for (let y = 0; y < H; y++) for (let k = 0; k < 6; k++) { rand(k, y); rand(W - 1 - k, y); }
  werte.sort((a, b) => a - b);
  const dunkelstes = werte.length ? werte[Math.floor(werte.length * 0.03)] : 0.8;
  const schachbrett = dunkelstes < 0.93;
  const minHell = dunkelstes - 0.05;
  const istGrund = (i) => { const [s, v] = sv(i); return s <= maxSatt && v >= minHell; };

  // 1) Hintergrund vom Rand her fluten
  const grund = new Uint8Array(N);
  const stapel = [];
  const rein = (i) => { if (!grund[i] && istGrund(i)) { grund[i] = 1; stapel.push(i); } };
  for (let x = 0; x < W; x++) { rein(x); rein((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { rein(y * W); rein(y * W + W - 1); }
  const nachbarn = (i) => { const x = i % W; return [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i >= W ? i - W : -1, i < N - W ? i + W : -1]; };
  while (stapel.length) for (const j of nachbarn(stapel.pop())) if (j >= 0) rein(j);

  // 1b) Eingeschlossener Hintergrund (zwischen Arm und Körper, zwischen den Beinen): helle, farblose Inseln, die der
  // Lauf vom Rand nicht erreicht. Ein Schachbrett verrät sich dadurch, dass BEIDE Feldfarben darin vorkommen — ein
  // weißes Halstuch oder eine silberne Rüstung hat nur eine. Auf weißem Grund zählt nur reines Weiß ab einer Größe.
  const mitte = (1 + dunkelstes) / 2;
  const gesehen = new Uint8Array(N);
  const istInsel = schachbrett ? istGrund : (i) => { const [s, v] = sv(i); return s <= 0.02 && v >= 0.985; };
  for (let start = 0; start < N; start++) {
    if (grund[start] || gesehen[start] || !istInsel(start)) continue;
    const insel = [];
    let helle = 0;
    gesehen[start] = 1;
    stapel.push(start);
    while (stapel.length) {
      const i = stapel.pop();
      insel.push(i);
      if (sv(i)[1] > mitte) helle++;
      for (const j of nachbarn(i)) if (j >= 0 && !grund[j] && !gesehen[j] && istInsel(j)) { gesehen[j] = 1; stapel.push(j); }
    }
    const anteil = helle / insel.length;
    const weg = schachbrett ? insel.length >= 40 && anteil > 0.15 && anteil < 0.85 : insel.length >= 60;
    if (weg) for (const i of insel) grund[i] = 1;
  }

  // 1c) Hellen Schein abtragen (nur im genannten Bereich)
  if (schaelen) {
    const [bx0, by0, bx1, by1] = schaelen.bereich;
    const drin = (i) => { const x = (i % W) / W, y = Math.floor(i / W) / H; return x >= bx0 && x < bx1 && y >= by0 && y < by1; };
    for (let runde = 0; runde < (schaelen.runden || 8); runde++) {
      const weg = [];
      for (let i = 0; i < N; i++) {
        if (grund[i] || !drin(i)) continue;
        const [s, v] = sv(i);
        if (s > schaelen.satt || v < schaelen.hell) continue;
        if (nachbarn(i).some((j) => j < 0 || grund[j])) weg.push(i);
      }
      if (!weg.length) break;
      for (const i of weg) grund[i] = 1;
    }
  }

  // 2) Zusammenhängende Figuren (8er-Nachbarschaft)
  const marke = new Int32Array(N);
  const teile = [];
  for (let start = 0; start < N; start++) {
    if (grund[start] || marke[start]) continue;
    const nr = teile.length + 1;
    const t = { nr, n: 0, x0: W, y0: H, x1: 0, y1: 0 };
    marke[start] = nr;
    stapel.push(start);
    while (stapel.length) {
      const i = stapel.pop(), x = i % W, y = (i - x) / W;
      t.n++;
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
    teile.push(t);
  }
  const gross = [...teile].sort((a, b) => b.n - a.n).slice(0, anzahl);
  if (gross.length < anzahl) throw new Error(`${datei}: nur ${gross.length} Figuren gefunden`);

  // 3) Lose Teile der nächsten Figur zuschlagen (Abstand der Rahmen); Krümel weit weg von allem fallen weg
  const zu = new Map(gross.map((g) => [g.nr, g.nr]));
  const abstand = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1));
  for (const t of teile) {
    if (zu.has(t.nr) || t.n < 6) continue;
    let best = null, d = 40;
    for (const g of gross) { const a = abstand(t, g); if (a < d) { d = a; best = g; } }
    if (best) zu.set(t.nr, best.nr);
  }
  const rahmen = new Map(gross.map((g) => [g.nr, { x0: g.x0, y0: g.y0, x1: g.x1, y1: g.y1 }]));
  for (const t of teile) {
    const ziel = zu.get(t.nr);
    if (!ziel || ziel === t.nr) continue;
    const r = rahmen.get(ziel);
    r.x0 = Math.min(r.x0, t.x0); r.y0 = Math.min(r.y0, t.y0); r.x1 = Math.max(r.x1, t.x1); r.y1 = Math.max(r.y1, t.y1);
  }

  // 4) Je Figur: ausschneiden, aufs Raster des Spiels rechnen, Durchsicht hart
  const reihen = [...gross].sort((a, b) => (Math.abs(a.y0 - b.y0) > H / 4 ? a.y0 - b.y0 : a.x0 - b.x0));
  const hoechste = Math.max(...reihen.map((g) => rahmen.get(g.nr).y1 - rahmen.get(g.nr).y0 + 1));
  const fertig = [];
  for (const g of reihen) {
    const r = rahmen.get(g.nr);
    const w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1;
    const aus = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (r.y0 + y) * W + r.x0 + x;
      if (zu.get(marke[i]) !== g.nr) continue;
      data.copy(aus, (y * w + x) * 4, i * 4, i * 4 + 3);
      aus[(y * w + x) * 4 + 3] = 255;
    }
    const zielH = gleichGross ? Math.max(1, Math.round((hoehe * h) / hoechste)) : hoehe;
    const zielW = Math.max(1, Math.round((w * zielH) / h));
    const roh = await sharp(aus, { raw: { width: w, height: h, channels: 4 } }).resize(zielW, zielH, { kernel: "lanczos3" }).raw().toBuffer();
    for (let i = 3; i < roh.length; i += 4) roh[i] = roh[i] >= 128 ? 255 : 0;
    fertig.push({ roh, w: zielW, h: zielH });
  }
  return fertig;
}

/** Figur als PNG: um `raster` hart vergrößert, Farben auf eine Palette begrenzt. → { png, w, h } */
async function alsPng({ roh, w, h }, { raster = 2, farben = 255 } = {}) {
  const png = await sharp(roh, { raw: { width: w, height: h, channels: 4 } })
    .resize(w * raster, h * raster, { kernel: "nearest" })
    .png({ palette: true, colours: farben, dither: 0, compressionLevel: 9 }).toBuffer();
  return { png, w: w * raster, h: h * raster };
}

/** Figur unten bündig und mittig auf eine Leinwand w × h setzen (zwei Laufbilder müssen gleich groß sein) */
function aufLeinwand({ roh, w, h }, lw, lh) {
  const out = Buffer.alloc(lw * lh * 4);
  const ox = Math.floor((lw - w) / 2), oy = lh - h;
  for (let y = 0; y < h; y++) roh.copy(out, ((oy + y) * lw + ox) * 4, y * w * 4, (y + 1) * w * 4);
  return { roh: out, w: lw, h: lh };
}

/**
 * Zweites Laufbild aus dem Standbild: unterhalb von beinStart (Anteil der Höhe) werden die Zeilen zunehmend seitlich
 * verschoben — hinten in die eine, vorn in die andere Richtung (Scherenschritt), Zweibeiner als Ganzes. Der Körper
 * bleibt punktgleich. Wie laufBild in farmArtUebernehmen.js, aber auf dem Raster und ohne Mischfarben.
 */
function laufBild({ roh, w, h }, { beinStart = 0.62, zweibeiner = false } = {}) {
  const out = Buffer.from(roh);
  const y0 = Math.round(h * beinStart);
  const maxVersatz = Math.max(1, w * 0.06);
  const gewicht = (x) => (zweibeiner ? -1 : Math.cos(Math.PI * Math.min(1, Math.max(0, (x / w - 0.35) / 0.3))));
  for (let y = y0; y < h; y++) {
    const tiefe = (y - y0) / Math.max(1, h - 1 - y0);
    for (let x = 0; x < w; x++) {
      const sx = Math.round(x - gewicht(x) * maxVersatz * tiefe);
      const o = (y * w + x) * 4;
      if (sx >= 0 && sx < w) roh.copy(out, o, (y * w + sx) * 4, (y * w + sx) * 4 + 4);
      else out.fill(0, o, o + 4);
    }
  }
  return { roh: out, w, h };
}

/** Bogen zum Ansehen: PNG-Bilder ({ png, w, h }) nebeneinander auf Wiesengrün, z-fach vergrößert */
async function vorschau(datei, bilder, { z = 3, spalten = 8, feld = [120, 140] } = {}) {
  const [fw, fh] = feld;
  const comp = [];
  for (const [i, b] of bilder.entries()) {
    comp.push({
      input: await sharp(b.png).resize(b.w * z, b.h * z, { kernel: "nearest" }).png().toBuffer(),
      left: (i % spalten) * fw * z + Math.round((fw * z - b.w * z) / 2), top: Math.floor(i / spalten) * fh * z + (fh * z - b.h * z - 4 * z),
    });
  }
  await sharp({ create: { width: Math.min(spalten, bilder.length) * fw * z, height: Math.ceil(bilder.length / spalten) * fh * z, channels: 4, background: "#6fae5c" } })
    .composite(comp).png().toFile(datei);
}

module.exports = { schneideBogen, alsPng, aufLeinwand, laufBild, vorschau };
