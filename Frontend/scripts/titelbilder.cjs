// scripts/titelbilder.cjs — baut die Titelbilder der Karten (src/assets/titelbilder/<id>.webp, gezeigt über
// config/titelbilder.js auf Startseite und Übersichten): ein echtes Bild als Hintergrund, weichgezeichnet, und groß in
// der Mitte der Name in der Schrift, die das Spiel selbst für seinen Schriftzug benutzt. Keine Bild-KI (Nutzer 4.12.2026:
// die KI-Titelbilder sahen genau nach dem aus, was die Seite nicht sein soll; danach: Titel wesentlich größer und mittig,
// Hintergrund unscharf, bei Werkzeugen und Community keine Fotos aus dem Netz, sondern die eigenen Overlays).
//
//   node scripts/titelbilder.cjs [id …]      ohne id: alle
//   node scripts/titelbilder.cjs --bogen     dazu ein Übersichtsbogen aller Bilder (Pfad steht in der Ausgabe)
//   node scripts/titelbilder.cjs --aus=<ordner>   Probelauf: Bilder dorthin statt nach src/assets/titelbilder
//
// Ausgabe je Karte <id>.webp, mit `en` dazu <id>.en.webp (englische Seite), mit `banner` dazu banner/<id>.webp ohne Schrift
// (Bild im Kopf einer Übersicht, config/uebersichtLook.js — dort steht der Titel schon als Text).
//
// Hintergründe: docs/titelbilder/<id>/hintergrund.(webp|jpg|png) — Spiele als Aufnahme aus dem laufenden Spiel ohne
// Bedienleisten. Werkzeuge und Community nehmen die Szene eines eigenen Spiels und legen darauf ihre echten Overlays
// (docs/titelbilder/<id>/ebene-*.webp, freigestellt aufgenommen), so wie sie im Stream über dem Spiel stehen.
// Herkunft: docs/titelbilder/QUELLEN.md.
// Die Schriften lädt der Browser von Google Fonts, wie die Spiele selbst (braucht Netz).
const path = require('path');
const fs = require('fs');
const os = require('os');
const puppeteer = require('puppeteer');

const FRONT = path.join(__dirname, '..');
const QUELLE = path.join(FRONT, '..', 'docs', 'titelbilder');
const AUS_ARG = process.argv.find((a) => a.startsWith('--aus='));
const AUS = AUS_ARG ? path.resolve(AUS_ARG.slice(6)) : path.join(FRONT, 'src', 'assets', 'titelbilder');
const W = 1440;
const H = 900; // 16:10 wie die Karten (.tile3d-media) und das Bild im Kopf der Startseite
const RAND_X = 64; // Karten zeigen 104 % und schneiden ringsum etwas ab — Schrift bleibt weiter innen
// Weichzeichner in px (bei 1440 px Breite; die Karte zeigt das Bild gut 300 px breit, dort bleibt davon ein Fünftel):
// Spiele bleiben erkennbar, der Titel steht trotzdem vorn
const UNSCHAERFE = 9;
const EBENE_UNSCHAERFE = 2.5;

const gf = (familien) => `https://fonts.googleapis.com/css2?${familien.map((f) => `family=${f}`).join('&')}&display=block`;

/**
 * Schriftzüge — je Spiel derselbe wie in seinem Menü (Quelle steht dahinter). `html` bekommt den Text und liefert das
 * Element, `schrift` die Google-Fonts-Familien, `max` die größte Schriftgröße in px (passt sonst in die Breite).
 */
const STILE = {
  // Partykeller: Neonröhren aus Strichen, kein Weichzeichner (pages/Partykeller/ui/startSchirm.css, StartSchirm.jsx)
  neon: {
    schrift: ['Gabarito:wght@800'],
    max: 260,
    css: `.t{font-family:Gabarito;font-weight:800;letter-spacing:.05em}
      .t svg{display:block;overflow:visible}
      .t text{font-family:Gabarito;font-weight:800;letter-spacing:.05em;fill:none;stroke-linejoin:round}`,
    html: (text) => `<div class="t neon" data-text="${text}">${text}</div>`,
    // als SVG nachgebaut, sobald die Größe feststeht (siehe zeichne())
  },
  // Virtual Farm: Creme mit dunklem Holzrand (pages/GardenGame/ui/menu/theme.css .gf-title)
  farm: {
    schrift: ['Pixelify+Sans:wght@700'],
    max: 250,
    css: `.t{font-family:"Pixelify Sans";font-weight:700;line-height:.95;letter-spacing:-.01em;color:#fffbeb;
      -webkit-text-stroke:.095em #451a03;paint-order:stroke fill}`,
  },
  // adVentures: Silkscreen, harte Pixel-Kante (pages/Adventure/ui/theme.css .av-title)
  pixel: {
    schrift: ['Silkscreen:wght@700'],
    max: 220,
    css: `.t{font-family:Silkscreen;font-weight:700;letter-spacing:.02em;line-height:1;color:#efe6d2;
      text-shadow:.06em .06em 0 #0a090d}`,
  },
  // Lights Out: Schreibmaschine (pages/LightsOut/*.css .lo-title)
  schreibmaschine: {
    schrift: ['Special+Elite'],
    max: 250,
    css: '.t{font-family:"Special Elite";font-weight:400;line-height:1;color:#e9e4d6}',
  },
  // Flick Soccer: breit, kursiv, Großbuchstaben, davor der Limettenstrich (pages/FlickSoccer/ui/*.css .fk-logo)
  flick: {
    schrift: ['Archivo:ital,wdth,wght@1,125,900'],
    max: 210,
    css: `.t{font-family:Archivo;font-stretch:125%;font-weight:900;font-style:italic;text-transform:uppercase;line-height:1;
      color:#eef3ef;display:flex;align-items:center;gap:.28em}
      .t i{display:block;width:.36em;height:.82em;background:#c8f03c;transform:skewX(-14deg);flex:none}`,
    html: (text) => `<div class="t"><i></i>${text}</div>`,
  },
  // Worldflip: Rubik 900, Großbuchstaben, davor das Windrad der vier Welten (pages/Worldflip/ui/theme.css .wf-logo)
  worldflip: {
    schrift: ['Rubik:wght@900'],
    max: 230,
    css: `.t{font-family:Rubik;font-weight:900;text-transform:uppercase;letter-spacing:-.01em;line-height:1;color:#f4eedf;
      display:flex;align-items:center;gap:.42em}
      .t .m{width:.62em;height:.62em;display:grid;grid-template-columns:1fr 1fr;gap:.06em;transform:rotate(45deg);flex:none}
      .t .m i{display:block}.t .m i:nth-child(1){background:#f0562b}.t .m i:nth-child(2){background:#2b93f0}
      .t .m i:nth-child(3){background:#9b62f2}.t .m i:nth-child(4){background:#3dbb4f}`,
    html: (text) => `<div class="t"><span class="m"><i></i><i></i><i></i><i></i></span>${text}</div>`,
  },
  // Spieleabend: Rubik 900 in Creme (pages/Spieleabend/ui/theme.css .sa-wechsel)
  spieleabend: {
    schrift: ['Rubik:wght@900'],
    max: 250,
    css: '.t{font-family:Rubik;font-weight:900;letter-spacing:.01em;line-height:1;color:#f6ecdf}',
  },
  // Blobby 3D: Lilita One wie das Blobby-Menü (pages/Blobby/ui/Shell.jsx)
  blobby: {
    schrift: ['Lilita+One'],
    max: 250,
    css: `.t{font-family:"Lilita One";line-height:1;color:#fff;-webkit-text-stroke:.08em #0b3a5c;paint-order:stroke fill}`,
  },
  // Clash-Royale-Seiten: Lilita One mit dunklem Rand wie in den Minigames (pages/ClashRoyale/ui/CrShell.jsx)
  cr: {
    schrift: ['Lilita+One'],
    max: 230,
    css: `.t{font-family:"Lilita One";line-height:1;color:#fff;-webkit-text-stroke:.085em #14213d;paint-order:stroke fill}`,
  },
  // Website-Seiten (Werkzeuge, Community): Gabarito wie die Überschriften der Seite (index.css, Block WEBSITE-LOOK)
  seite: {
    schrift: ['Gabarito:wght@800'],
    max: 240,
    css: '.t{font-family:Gabarito;font-weight:800;letter-spacing:-.01em;line-height:1;color:#fff}',
  },
};

/**
 * Je Karte: Text, Stil, Hintergrund (`bild` = Pfad ab Frontend, `szene` = Hintergrund einer anderen Karte, sonst
 * docs/titelbilder/<id>/hintergrund.*), `fokus` = object-position des Bilds, `zoom` = vergrößern um diesen Punkt
 * (schneidet Ränder ab, z. B. Handkarten), `unschaerfe` = Weichzeichner in px (sonst UNSCHAERFE), `hell` = Helligkeit
 * des Hintergrunds, `ebenen` = Overlays darüber ({ datei aus docs/titelbilder/<id>/, x, y = Mitte in %, breite in px,
 * dreh in Grad, unschaerfe, hell }), `schleier` = Abdunklung hinter der Schrift (0–1), `breite` = höchstens so viel der
 * Bildbreite für die Schrift, `en` = Titel der englischen Fassung (nur wo er anders lautet), `banner` = zusätzlich ohne
 * Schrift fürs Banner einer Übersicht.
 */
// Werkzeuge und Community: Szene eines eigenen Spiels kräftig weichgezeichnet, darauf die echten Overlays
const WERKZEUG = { stil: 'seite', unschaerfe: 22, hell: 0.85 };
const CR_BILD = (name) => `src/assets/clashRoyale/bg/${name}.webp`;
const TITEL = {
  // Spiele: Aufnahme aus dem Spiel, Schriftzug wie im Spielmenü
  partykeller: { text: 'PARTYKELLER', stil: 'neon', schleier: 0.75 },
  garden: { text: 'Virtual Farm', stil: 'farm', schleier: 0.25 },
  adventures: { text: 'adVentures', stil: 'pixel', schleier: 0.5, banner: true },
  spieleabend: { text: 'Spieleabend', en: 'Game Night', stil: 'spieleabend', schleier: 0.55 },
  'blobby-3d': { text: 'Blobby 3D', stil: 'blobby', schleier: 0.35 },
  'flick-soccer': { text: 'Flick Soccer', stil: 'flick', schleier: 0.55 },
  worldflip: { text: 'Worldflip', stil: 'worldflip', zoom: 1.35, fokus: '50% 4%', schleier: 0.55 },
  'lights-out': { text: 'Lights Out', stil: 'schreibmaschine', schleier: 0.4 },
  // Royallion: Szene aus dem Spiel (Trophäenstraße nach einer Champion-Antwort), Schriftzug Lilita One wie sein Logo
  royallion: { text: 'Royallion', stil: 'cr', schleier: 0.45 },
  // Community: die eigene Seite bzw. das Giveaway-Overlay auf einer Spielszene, Schrift der Website
  abstimmungen: { ...WERKZEUG, text: 'Abstimmungen', en: 'Polls', szene: 'flick-soccer', schleier: 0.6,
    ebenen: [{ datei: 'ebene-ergebnis.webp', x: 50, y: 50, breite: 1180, dreh: -3 }] },
  giveaways: { ...WERKZEUG, text: 'Giveaways', szene: 'garden', schleier: 0.6,
    ebenen: [{ datei: 'ebene-gewinner.webp', x: 50, y: 27, breite: 1000, dreh: -2 }, { datei: 'ebene-karte.webp', x: 50, y: 77, breite: 760, dreh: 2 }] },
  tanzfigur: { text: 'Dein Blob', en: 'Your Blob', stil: 'spieleabend', schleier: 0.55, banner: true },
  // Für Streamer: das echte Overlay des Werkzeugs auf einer Spielszene, Schrift der Website
  // (Win Challenge: der Kopf des Overlays trägt denselben Namen wie der Titel — abgeschnitten, die Aufgaben stehen darunter)
  'win-challenge': { ...WERKZEUG, text: 'Win Challenge', szene: 'worldflip', schleier: 0.6,
    ebenen: [{ datei: 'ebene-overlay.webp', x: 50, y: 80, breite: 940, dreh: -3, ohneOben: 19 }] },
  'twitch-tools': { ...WERKZEUG, text: 'Twitch-\nOverlays', en: 'Twitch\nOverlays', szene: 'blobby-3d', schleier: 0.55, banner: true,
    ebenen: [{ datei: 'ebene-abstimmung.webp', x: 29, y: 19, breite: 800, dreh: -4 }, { datei: 'ebene-ziel.webp', x: 74, y: 80, breite: 640, dreh: 3 }] },
  bingo: { ...WERKZEUG, text: 'Bingo', szene: 'spieleabend', schleier: 0.5,
    ebenen: [{ datei: 'ebene-overlay.webp', x: 50, y: 50, breite: 840, dreh: -4 }] },
  'ytm-bot': { ...WERKZEUG, text: 'YTM\nSongrequest', en: 'YTM\nSong Request', szene: 'partykeller', schleier: 0.6,
    ebenen: [{ datei: 'ebene-app.webp', x: 50, y: 50, breite: 1150, dreh: -2 }] },
  'discord-bot': { ...WERKZEUG, text: 'Discord-Bot', en: 'Discord Bot', szene: 'adventures', schleier: 0.55,
    ebenen: [{ datei: 'ebene-chat.webp', x: 50, y: 58, breite: 1120, dreh: -3 }] },
  // Clash Royale: offizielle Saisonbilder (nur für Clash-Royale-Seiten), Schrift wie die Minigames
  'cr-stats': { text: 'Spieler-Stats', en: 'Player Stats', stil: 'cr', bild: CR_BILD('evergreen'), schleier: 0.5, banner: true },
  'cr-minigames': { text: 'Mini Games', stil: 'cr', bild: CR_BILD('chaos_draft_modes'), schleier: 0.5 },
  nuzlocke: { text: 'Nuzlocke', stil: 'cr', bild: CR_BILD('skeleton_king'), schleier: 0.45 },
  'win-tracker': { text: 'Win Tracker', stil: 'cr', bild: CR_BILD('crown_series'), schleier: 0.5 },
  'cr-viewer-games': { text: 'Viewer Games', stil: 'cr', bild: CR_BILD('the_heist'), schleier: 0.45 },
  'cr-daily': { text: 'Daily Games', stil: 'cr', bild: CR_BILD('card_evolution'), schleier: 0.5 },
};

/** Hintergrund der Karte: `bild` (ab Frontend), sonst docs/titelbilder/<szene oder id>/hintergrund.* */
function hintergrund(id, eintrag) {
  if (eintrag.bild) return path.join(FRONT, eintrag.bild);
  const ordnerId = eintrag.szene || id;
  const ordner = path.join(QUELLE, ordnerId);
  const datei = fs.existsSync(ordner) && fs.readdirSync(ordner).find((f) => /^hintergrund\.(webp|jpe?g|png)$/.test(f));
  if (!datei) throw new Error(`kein Hintergrund: docs/titelbilder/${ordnerId}/hintergrund.webp fehlt`);
  return path.join(ordner, datei);
}

const MIME = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const datenUrl = (datei) => {
  if (!fs.existsSync(datei)) throw new Error(`fehlt: ${path.relative(path.join(FRONT, '..'), datei)}`);
  return `data:${MIME[path.extname(datei).toLowerCase()]};base64,${fs.readFileSync(datei).toString('base64')}`;
};

/**
 * Eine Ebene über dem Hintergrund (Overlay, freigestellt): Mitte bei x/y in %, `breite` in px, leicht unscharf;
 * `ohneOben` schneidet so viel % oben ab (z. B. einen Kopf, der denselben Namen trägt wie der Titel)
 */
function ebene(id, l) {
  const filter = [`blur(${l.unschaerfe ?? EBENE_UNSCHAERFE}px)`, `brightness(${l.hell ?? 0.9})`, 'drop-shadow(0 26px 40px rgb(0 0 0 / .55))'];
  const schnitt = l.ohneOben ? `;clip-path:inset(${l.ohneOben}% -10% -10% -10%)` : '';
  return `<img class="ebene" src="${datenUrl(path.join(QUELLE, id, l.datei))}" alt=""
    style="left:${l.x}%;top:${l.y}%;width:${l.breite}px;transform:translate(-50%,-50%) rotate(${l.dreh || 0}deg);filter:${filter.join(' ')}${schnitt}">`;
}

function seite(id, e, { text: titel = e.text, ohneText = false } = {}) {
  const stil = STILE[e.stil];
  if (!stil) throw new Error(`unbekannter Stil ${e.stil}`);
  const daten = datenUrl(hintergrund(id, e));
  const schleier = e.schleier ?? 0.45;
  const weich = e.unschaerfe ?? UNSCHAERFE;
  // Der Weichzeichner zieht vom Rand her Schwarz ins Bild: der Hintergrund ragt deshalb ringsum über die Fläche hinaus
  const ueber = Math.ceil(weich * 2.5);
  const fokus = e.fokus || '50% 50%';
  // \n im Titel = zweite Zeile (lange Namen werden so größer); der Neon-Schriftzug wird als eine SVG-Zeile gebaut
  if (titel.includes('\n') && e.stil === 'neon') throw new Error('Neon-Titel nur einzeilig');
  const text = esc(titel).replace(/\n/g, '<br>');
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${gf(stil.schrift)}">
<style>
  html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#000}
  .hg{position:absolute;inset:-${ueber}px;filter:blur(${weich}px) brightness(${e.hell ?? 1})}
  .bild{display:block;width:100%;height:100%;object-fit:cover;object-position:${fokus};transform:scale(${e.zoom || 1});transform-origin:${fokus}}
  .ebene{position:absolute;display:block}
  .schleier{position:absolute;inset:0;background:radial-gradient(ellipse 66% 48% at 50% 50%, rgb(0 0 0 / ${schleier}) 0%, rgb(0 0 0 / ${schleier * 0.6}) 48%, rgb(0 0 0 / 0) 100%)}
  .platz{position:absolute;inset:0 ${RAND_X}px;display:flex;align-items:center;justify-content:center;text-align:center}
  .t{white-space:nowrap;display:inline-block}
  ${stil.css}
</style></head><body>
  <div class="hg"><img class="bild" src="${daten}" alt=""></div>
  ${(e.ebenen || []).map((l) => ebene(id, l)).join('\n  ')}
  ${ohneText ? '' : `<div class="schleier"></div>
  <div class="platz">${stil.html ? stil.html(text) : `<div class="t">${text}</div>`}</div>`}
</body></html>`;
}

/** Schriftgröße so wählen, dass der Schriftzug in die Breite passt; Neon danach als SVG aus drei Strichen bauen */
async function zeichne(p, e) {
  const stil = STILE[e.stil];
  await p.evaluate(async (max, breite) => {
    await document.fonts.ready;
    const t = document.querySelector('.t');
    t.style.fontSize = `${max}px`;
    const platz = document.querySelector('.platz');
    // zweizeilige Titel dürfen höchstens gut sechs Zehntel der Höhe füllen
    const r = t.getBoundingClientRect();
    const faktor = Math.min(1, platz.clientWidth * breite / r.width, platz.clientHeight * 0.62 / r.height);
    if (faktor < 1) t.style.fontSize = `${Math.floor(max * faktor)}px`;
  }, stil.max, e.breite ?? 0.94);
  if (e.stil === 'neon') {
    await p.evaluate(() => {
      const t = document.querySelector('.t.neon');
      const text = t.dataset.text;
      const gr = parseFloat(t.style.fontSize);
      const r = t.getBoundingClientRect();
      // Aufbau wie im Spiel (breiter blasser Schein, farbige Röhre, heller Kern), die Röhren aber gut doppelt so dick:
      // die Karte zeigt das Bild nur gut 300 px breit
      const s = gr / 118;
      const lagen = [['#ff3f9e', 26, 0.2], ['#ff3f9e', 9, 1], ['#ffd6ea', 3, 0.9]];
      const pad = 16 * s;
      t.innerHTML = `<svg width="${r.width + pad * 2}" height="${r.height + pad * 2}" style="margin:${-pad}px">${lagen.map(([f, b, o]) =>
        `<text x="${pad}" y="${pad + gr * 0.86}" font-size="${gr}" stroke="${f}" stroke-width="${b * s}" stroke-opacity="${o}">${text}</text>`).join('')}</svg>`;
    });
  }
  const fehlt = await p.evaluate((fam) => fam.filter((f) => !document.fonts.check(`40px "${f}"`)), stil.schrift.map((f) => decodeURIComponent(f.split(':')[0]).replace(/\+/g, ' ')));
  if (fehlt.length) throw new Error(`Schrift nicht geladen: ${fehlt.join(', ')}`);
}

async function bogen(browser, ids) {
  const p = await browser.newPage();
  const sp = 4;
  const bw = 480;
  const bh = 300;
  await p.setViewport({ width: sp * bw, height: Math.ceil(ids.length / sp) * bh });
  const zellen = ids.map((id) => {
    const d = fs.readFileSync(path.join(AUS, `${id}.webp`)).toString('base64');
    return `<img src="data:image/webp;base64,${d}" style="width:${bw}px;height:${bh}px;object-fit:cover;display:block">`;
  }).join('');
  await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${sp},${bw}px);background:#000">${zellen}</body>`);
  const datei = path.join(os.tmpdir(), 'titelbilder-bogen.png');
  await p.screenshot({ path: datei });
  await p.close();
  return datei;
}

(async () => {
  const args = process.argv.slice(2);
  const nurIds = args.filter((a) => !a.startsWith('--'));
  const ids = nurIds.length ? nurIds : Object.keys(TITEL);
  const unbekannt = ids.filter((id) => !TITEL[id]);
  if (unbekannt.length) throw new Error(`unbekannt: ${unbekannt.join(', ')}`);
  fs.mkdirSync(AUS, { recursive: true });
  const browser = await puppeteer.launch({ headless: true });
  let fehler = 0;
  for (const id of ids) {
    try {
      const e = TITEL[id];
      const fassungen = [[`${id}.webp`, { text: e.text }], ...(e.en ? [[`${id}.en.webp`, { text: e.en }]] : []),
        ...(e.banner ? [[`banner/${id}.webp`, { ohneText: true }]] : [])];
      // (je Fassung eine frische Seite: ein zweites setContent auf derselben Seite wartete vergeblich auf Ruhe im Netz)
      for (const [name, wahl] of fassungen) {
        const p = await browser.newPage();
        await p.setViewport({ width: W, height: H });
        await p.setContent(seite(id, e, wahl), { waitUntil: 'networkidle0' });
        if (!wahl.ohneText) await zeichne(p, e);
        const datei = path.join(AUS, name);
        fs.mkdirSync(path.dirname(datei), { recursive: true });
        await p.screenshot({ path: datei, type: 'webp', quality: 82 });
        console.log('ok  ', name, `${Math.round(fs.statSync(datei).size / 1024)} KB`);
        await p.close();
      }
    } catch (e) {
      fehler++;
      console.log('FEHLER', id, e.message);
    }
  }
  if (args.includes('--bogen')) console.log('Bogen:', await bogen(browser, ids.filter((id) => fs.existsSync(path.join(AUS, `${id}.webp`)))));
  await browser.close();
  if (fehler) process.exit(1);
})().catch((e) => { console.error(e.message); process.exit(1); });
