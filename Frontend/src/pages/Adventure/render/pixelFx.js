// render/pixelFx.js — malt die Pixel-Effekte aus g.fx.pix (engine/fx.js → pixel) und die Lichtsäulen über
// liegender Ausrüstung. Die Effekte stammen aus utils/pixelfx (MIT, siehe dort README.md) und laufen als Filmstreifen:
// jedes Bild wird einmal gerechnet und danach nur noch gemalt.
//
// Beide Zeichner benutzen dieses Modul — der flache (Renderer.draw) und die Anzeigen-Ebene über der 3D-Ansicht
// (Renderer.drawOverlay). Was sie unterscheidet, steckt im „Abbild“: wo ein Weltpunkt auf der Leinwand landet (in
// Gerätepixeln) und wie viele Gerätepixel ein Welt-Pixel dort misst.
//
// Pixelgenau: Die Effekte sind Pixelkunst. Ein Effektpunkt bekommt deshalb immer eine ganze Zahl von Gerätepixeln und
// liegt auf ganzen Gerätepixeln — sonst wären manche Punkte doppelt so breit wie ihre Nachbarn.

import { Filmstreifen, farbreihe } from "../../../utils/pixelfx/abspielen.js";
import * as stufeFx from "../../../utils/pixelfx/fx/ui/level-up.js";
import * as funkelnFx from "../../../utils/pixelfx/fx/pickups/collect-burst.js";
import * as portalFx from "../../../utils/pixelfx/fx/spawn/spawn-portal.js";
import * as saeuleFx from "../../../utils/pixelfx/fx/pickups/loot-beam.js";
import { BEUTE_HOLEN } from "../engine/loot.js";

// Welt-Pixel je Effektpunkt: die Heldenfigur ist rund 60 Welt-Pixel hoch, die Figur, für die pixelfx zeichnet, 38 Punkte
const K = 1.6;
// Lichtsäulen über Beute etwas schmaler — es liegen manchmal mehrere nebeneinander
const K_SAEULE = 1;
const AUSRUESTUNG = "#f0a33c"; // dieselbe Farbe wie Ring und Kugel der Ausrüstung am Boden
// Im flachen Bild steht eine Figur nicht auf ihrem Mittelpunkt, sondern tiefer (drawPlayer: p.y + 22; Item-Schatten
// k.y + 8, Ausrüstung k.y + 16; Boss-Schatten e.y + r · 0,85). In der 3D-Ansicht steht alles auf dem Boden unter dem
// Mittelpunkt.
const FUSS_FLACH = { stufe: 22, funkeln: 22, item: 8, equipment: 16 };
const fussFlach = (e) => (e.art === "portal" ? (e.r || 0) * 0.85 : FUSS_FLACH[e.art] || 0);

// Gerechnete Streifen. Säulen und Funkeln je Farbe (höchstens vier Seltenheiten + Ausrüstung), die Lichtsäule beim
// Stufenaufstieg nur für die laufende Stufe (der Text steht im Bild).
const saeulen = new Map();
const funkeln = new Map();
let portal = null;
let stufe = { level: -1, streifen: null };

function saeuleIn(farbe) {
  let s = saeulen.get(farbe);
  if (!s) { s = new Filmstreifen(saeuleFx, { item: false, palette: farbreihe(farbe) }); saeulen.set(farbe, s); }
  return s;
}

function streifenFuer(e) {
  if (e.art === "stufe") {
    if (stufe.level !== e.level) stufe = { level: e.level, streifen: new Filmstreifen(stufeFx, { text: `STUFE ${e.level}!` }) };
    return stufe.streifen;
  }
  if (e.art === "funkeln") {
    let s = funkeln.get(e.farbe);
    if (!s) { s = new Filmstreifen(funkelnFx, { palette: farbreihe(e.farbe) }); funkeln.set(e.farbe, s); }
    return s;
  }
  if (e.art === "portal") return portal || (portal = new Filmstreifen(portalFx));
  return null;
}

/** Abbild des flachen Zeichners: die gerade gesetzte Kamera-Umrechnung von ctx (ohne Drehung). */
export function flachesAbbild(ctx) {
  const m = ctx.getTransform();
  return { flach: true, ort: (x, y) => ({ x: m.a * x + m.e, y: m.d * y + m.f, k: m.a }) };
}

/** Abbild über der 3D-Ansicht: view.project liefert CSS-Pixel; der Maßstab kommt aus einem Schritt zur Seite. */
export function abbild3d(view, dpr) {
  return {
    flach: false,
    ort: (x, y) => {
      const a = view.project(x, y, 0);
      if (a.behind) return null;
      const b = view.project(x + 100, y, 0);
      return { x: a.x * dpr, y: a.y * dpr, k: (Math.hypot(b.x - a.x, b.y - a.y) / 100) * dpr };
    },
  };
}

function male(ctx, streifen, t, ort, kWelt, art) {
  if (!ort) return;
  const k = Math.max(1, Math.round(kWelt * ort.k));
  // Weit außerhalb des Bilds: nicht malen (der Streifen müsste sonst Bilder rechnen, die keiner sieht)
  const rw = streifen.w * k, rh = streifen.h * k;
  if (ort.x + rw < 0 || ort.x - rw > ctx.canvas.width || ort.y + rh < 0 || ort.y - rh > ctx.canvas.height) return;
  streifen.male(ctx, t, Math.round(ort.x), Math.round(ort.y), k, art);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} g          Spielzustand
 * @param {{ flach: boolean, ort: (x: number, y: number) => ({ x: number, y: number, k: number } | null) }} abbild
 * @param {"boden" | "oben" | undefined} schicht  boden = Säulen und Portal (unter Beute und Figuren), oben = Stufe und
 *   Funkeln; ohne Angabe beides (über der 3D-Ansicht liegt ohnehin alles auf einer Ebene)
 */
export function zeichnePixelFx(ctx, g, abbild, schicht) {
  const boden = schicht !== "oben", oben = schicht !== "boden";
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  if (boden) {
    // Seit 4.12.2026 fliegen Items zum Helden (engine/loot.js) — eine Säule steht nur noch über Ausrüstung, die liegen
    // bleibt, weil ihr Platz belegt ist (aufnehmen = tauschen, mit E)
    const fliegtGleich = g.player.alive && !g.player.equipment;
    for (const k of g.pickups) {
      if (k.type !== "equipment" || fliegtGleich || k.fliegt || k.warte > 0 || k.t < BEUTE_HOLEN) continue;
      // Versatz je Lage, damit nebeneinander liegende Säulen nicht im Gleichtakt pulsieren
      const versatz = ((k.x * 7 + k.y * 13) % 240) / 100;
      male(ctx, saeuleIn(AUSRUESTUNG), g.time + versatz, abbild.ort(k.x, k.y + (abbild.flach ? FUSS_FLACH.equipment : 0)), K_SAEULE);
    }
  }
  for (const e of g.fx.pix || []) {
    if (e.art === "portal" ? !boden : !oben) continue;
    const s = streifenFuer(e);
    if (!s) continue;
    const an = e.folgt === "spieler" ? g.player : e;
    male(ctx, s, e.t, abbild.ort(an.x, an.y + (abbild.flach ? fussFlach(e) : 0)), e.gross || K);
  }
  ctx.restore();
}
