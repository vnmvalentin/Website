// utils/pixelfx/abspielen.js — spielt pixelfx-Effekte (core/ + fx/, MIT, siehe README.md) auf einer 2D-Leinwand ab.
//
// Ein Effekt rechnet in seinem eigenen kleinen Bild aus Effektpunkten (meta.size) zwei Schichten: Farbe (deckend
// oder durchscheinend) und Licht (wird dazugezählt). Hier wird jedes Bild EINMAL gerechnet, auf seinen Inhalt
// zugeschnitten und als kleine Leinwand aufgehoben (Filmstreifen). Danach kostet ein Effekt je Bild nur noch zwei
// drawImage — egal wie viele Schmetterlinge denselben Streifen benutzen.
//
// Licht: pixelfx zählt Licht auf die Farbe darunter. Auf einer deckenden Leinwand täte das „lighter“ allein. Die
// Spiele zeichnen aber auch auf durchsichtige Ebenen über einem 3D-Bild (Farm 2,5D, adVentures); dort ergäbe
// „lighter“ auf leeren Stellen fast schwarze, deckende Punkte. Deshalb wird Licht wie in pixelfx' composite() für
// Durchsichtiges umgerechnet: Deckkraft = hellster Kanal, Farbe entsprechend aufgehellt. Mit „lighter“ gemalt
// ergibt das auf deckendem Grund genau die Summe und auf leerem Grund einen Schein, der wie Licht wirkt.

import { createFrame, clearFrame, createFx } from "./core/index.js";

/**
 * Leuchten, das am Bildrand abgeschnitten würde, zum Rand hin auslaufen lassen (Farbe bleibt). Nach edgeFade aus
 * pixelfx' tools/lib/fxlib.mjs (MIT) — ohne das zeichnet sich der Rahmen des Effekts als Kasten im Spiel ab.
 * Auch von adVentures' render3d/pixelSprites.js benutzt.
 */
export function randAusblenden(f, E = 8) {
  const { w, h, light: L } = f;
  for (let y = 0; y < h; y++) {
    const ey = Math.min(y, h - 1 - y);
    for (let x = 0; x < w; x++) {
      const e = Math.min(ey, x, w - 1 - x);
      if (e >= E) { x = w - 1 - E; continue; }
      const i = y * w + x, l = L[i];
      if (!(l & 0xffffff)) continue;
      const u = (e + 0.5) / E, k = u * u * (3 - 2 * u);
      L[i] = (l & 0xff000000) | Math.round((l & 255) * k) | (Math.round(((l >>> 8) & 255) * k) << 8) | (Math.round(((l >>> 16) & 255) * k) << 16);
    }
  }
}

function neueLeinwand(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
}

/**
 * Ein gerechnetes Bild auf seinen Inhalt zuschneiden. Ergebnis: eine Leinwand doppelter Breite, links die Farbe,
 * rechts das Licht (umgerechnet, siehe oben), oder null, wenn das Bild leer ist.
 */
function zuschneiden(f) {
  const { w, h, color: C, light: L } = f;
  let x0 = w, y0 = h, x1 = -1, y1 = -1, farbe = false, licht = false;
  for (let y = 0; y < h; y++) {
    const z = y * w;
    for (let x = 0; x < w; x++) {
      const c = C[z + x], l = L[z + x] & 0xffffff;
      if (!(c >>> 24) && !l) continue;
      if (c >>> 24) farbe = true;
      if (l) licht = true;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return null;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const lw = neueLeinwand(bw * 2, bh);
  const g = lw.getContext("2d");
  const bild = g.createImageData(bw * 2, bh);
  const aus = new Uint32Array(bild.data.buffer);
  for (let y = 0; y < bh; y++) {
    const q = (y + y0) * w + x0, z = y * bw * 2;
    for (let x = 0; x < bw; x++) {
      // Farbe liegt in pixelfx schon als RGBA-Bytes (a<<24 | b<<16 | g<<8 | r) vor — wie ImageData
      aus[z + x] = C[q + x];
      const l = L[q + x];
      const r = l & 255, gr = (l >>> 8) & 255, b = (l >>> 16) & 255;
      const m = Math.max(r, gr, b);
      if (m) aus[z + bw + x] = ((m << 24) | (Math.round((b * 255) / m) << 16) | (Math.round((gr * 255) / m) << 8) | Math.round((r * 255) / m)) >>> 0;
    }
  }
  g.putImageData(bild, 0, 0);
  return { leinwand: lw, x0, y0, w: bw, h: bh, farbe, licht };
}

/**
 * Die Bilder eines Effekts bei festem Takt, je Bild einmal gerechnet und danach wiederverwendet. Gerechnet wird der
 * Reihe nach, sobald ein Bild zum ersten Mal gebraucht wird (simulierte Effekte gehen nur vorwärts) — so gibt es
 * beim Start keinen Hänger. Schleifen rechnen eine Runde, einmalige Effekte bis zum Ende.
 */
export class Filmstreifen {
  /**
   * @param {object} modul    ein Effekt aus fx/<art>/<name>.js
   * @param {object} optionen seine Optionen (palette, text, seed …) — x/y setzt der Streifen selbst
   * @param {{ fps?: number }} [weiteres]
   */
  constructor(modul, optionen = {}, { fps } = {}) {
    const meta = modul.meta;
    this.meta = meta;
    this.w = meta.size[0];
    this.h = meta.size[1];
    this.ox = meta.origin[0];
    this.oy = meta.origin[1];
    this.fps = fps || meta.fps || 30;
    this.dauer = meta.duration || 1;
    this.schleife = Boolean(meta.loop);
    this.anzahl = Math.max(1, Math.round(this.dauer * this.fps) + (this.schleife ? 0 : 1));
    this._modul = modul;
    this._optionen = optionen;
    this._bilder = new Array(this.anzahl);
    this._naechstes = 0;
    this._inst = null;
    this._frame = null;
  }

  _rechneBis(i) {
    if (!this._inst) {
      this._inst = createFx(this._modul, { ...this._optionen, x: this.ox, y: this.oy });
      this._frame = createFrame(this.w, this.h);
    }
    while (this._naechstes <= i && this._naechstes < this.anzahl) {
      const k = this._naechstes;
      if (k > 0) this._inst.update(1 / this.fps);
      clearFrame(this._frame);
      this._inst.draw(this._frame);
      randAusblenden(this._frame);
      this._bilder[k] = zuschneiden(this._frame);
      this._naechstes++;
    }
    // Alles gerechnet: die Rechenhilfe wird nicht mehr gebraucht
    if (this._naechstes >= this.anzahl) {
      this._inst = null;
      this._frame = null;
    }
  }

  /** Das Bild zur Zeit t (Sekunden seit dem Start) oder null (leer, noch nicht begonnen oder vorbei). */
  bild(t) {
    if (!(t >= 0)) return null;
    let i = Math.floor(t * this.fps);
    if (this.schleife) i %= this.anzahl;
    else if (i >= this.anzahl) return null;
    if (i >= this._naechstes) this._rechneBis(i);
    return this._bilder[i] || null;
  }

  /** Einmalige Effekte sind nach ihrer Dauer vorbei, Schleifen nie. */
  vorbei(t) {
    return !this.schleife && t >= this.dauer + 1 / this.fps;
  }

  /**
   * Malt das Bild zur Zeit t so, dass der Ursprung des Effekts (meta.origin, meist der Fußpunkt) auf (x, y) im
   * aktuellen Koordinatensystem von ctx liegt; k = Einheiten je Effektpunkt.
   * @param {{ spiegeln?: boolean, deckkraft?: number, licht?: number }} [art]
   */
  male(ctx, t, x, y, k, art) {
    const b = this.bild(t);
    if (!b) return;
    // Was der Aufrufer schon an Deckkraft gesetzt hat (Nebel in der Ferne), gilt mit
    const deckkraft = (art?.deckkraft ?? 1) * ctx.globalAlpha;
    const licht = art?.licht ?? 1;
    if (deckkraft <= 0.004) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y);
    if (art?.spiegeln) ctx.scale(-1, 1);
    const dx = (b.x0 - this.ox) * k, dy = (b.y0 - this.oy) * k, dw = b.w * k, dh = b.h * k;
    if (b.farbe) {
      ctx.globalAlpha = deckkraft;
      ctx.drawImage(b.leinwand, 0, 0, b.w, b.h, dx, dy, dw, dh);
    }
    if (b.licht && licht > 0) {
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.min(1, deckkraft * licht);
      ctx.drawImage(b.leinwand, b.w, 0, b.w, b.h, dx, dy, dw, dh);
    }
    ctx.restore();
  }
}

/**
 * Hält Filmstreifen nach Effekt und Optionen vor (gleiche Optionen = gleicher Streifen) und die gerade laufenden
 * Abspielungen. Was wohin gemalt wird (Kamera, 3D-Projektion), entscheidet das Spiel: es läuft über `laufend`.
 */
export class FxSpieler {
  constructor({ grenze = 32 } = {}) {
    this.laufend = [];
    this._streifen = new Map();
    this._grenze = grenze;
  }

  /** Streifen für Effekt + Optionen; die zuletzt benutzten bleiben, die ältesten fallen bei Platzmangel heraus. */
  streifen(modul, optionen = {}, fps) {
    const schluessel = `${modul.meta?.name}|${fps || ""}|${JSON.stringify(optionen)}`;
    let s = this._streifen.get(schluessel);
    if (s) {
      this._streifen.delete(schluessel);
    } else {
      s = new Filmstreifen(modul, optionen, { fps });
      if (this._streifen.size >= this._grenze) this._streifen.delete(this._streifen.keys().next().value);
    }
    this._streifen.set(schluessel, s);
    return s;
  }

  /**
   * Startet einen Effekt. Alles außer modul/optionen/fps/verzoegerung landet unverändert im Eintrag (x, y, k,
   * spiegeln … — wie das Spiel es zum Malen braucht).
   */
  spiele(modul, { optionen = {}, fps, verzoegerung = 0, ...rest } = {}) {
    const eintrag = { ...rest, streifen: this.streifen(modul, optionen, fps), t: -verzoegerung };
    this.laufend.push(eintrag);
    return eintrag;
  }

  /** Zeit weiterzählen und Vorbeigegangenes entfernen. */
  weiter(dt) {
    const liste = this.laufend;
    for (let i = liste.length - 1; i >= 0; i--) {
      const e = liste[i];
      e.t += dt;
      if (e.stop || e.streifen.vorbei(e.t)) liste.splice(i, 1);
    }
  }

  leeren() {
    this.laufend.length = 0;
  }
}

/**
 * Eine Farbreihe von dunkel nach hell (pixelfx nennt sie palette) um eine Grundfarbe: unten fast schwarz in ihrem
 * Ton, in der Mitte die Farbe selbst, oben weiß. So bekommt ein Effekt z. B. die Farbe einer Seltenheit.
 */
export function farbreihe(grund, stufen = 8) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(grund || "").trim());
  const n = m ? parseInt(m[1], 16) : 0xffffff;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const aus = [];
  for (let i = 0; i < stufen; i++) {
    const q = i / (stufen - 1);
    // erste Hälfte: aus dem Dunkel zur Farbe, zweite: von der Farbe zu Weiß
    const mische = (c) => (q < 0.55 ? c * (0.12 + (q / 0.55) * 0.88) : c + (255 - c) * ((q - 0.55) / 0.45));
    const hex = [mische(r), mische(g), mische(b)].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
    aus.push(`#${hex}`);
  }
  return aus;
}
