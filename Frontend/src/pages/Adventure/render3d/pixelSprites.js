// render3d/pixelSprites.js — pixelfx-Effekte (utils/pixelfx, MIT, siehe README dort) als Flächen IN der 3D-Welt:
// Feuerbälle, Pfeile, Eislanzen, kreisende Klingen. Anders als die Anzeige-Ebene über dem 3D-Bild (render/pixelFx.js)
// stehen sie mit Tiefe in der Szene — Bäume, Säulen und Figuren davor verdecken sie.
//
// Ablauf: Jede Sorte (Effekt + Optionen) wird einmal Bild für Bild gerechnet und in einen Bildatlas gelegt, oben die
// Farbe, unten das Licht. Danach zeichnet die Grafikkarte alle Geschosse einer Sorte in zwei Aufrufen (Farbe, dann Licht
// dazugezählt), egal wie viele es sind. Je Instanz gehen nur Ort, Flugrichtung, Maßstab, Bild und Deckkraft hinüber.
//
// Die Fläche steht immer zur Kamera und wird in ihrer Ebene so gedreht, dass die rechte Seite des Effekts (pixelfx
// zeichnet Geschosse nach rechts fliegend) in Flugrichtung zeigt. Fliegt etwas nach links, wird gespiegelt statt auf
// den Kopf gestellt.
//
// Gerechnet wird in Häppchen von wenigen Millisekunden (setTimeout), nicht auf einen Schlag. Bis eine Sorte fertig ist,
// meldet setze() false und scene3d.js zeichnet die alte Form — es gibt also keinen Hänger beim Start.

import * as THREE from "three";
import { createFrame, clearFrame, createFx } from "../../../utils/pixelfx/core/index.js";
import { randAusblenden } from "../../../utils/pixelfx/abspielen.js";

const HAEPPCHEN_MS = 4; // so lange wird am Stück gerechnet, dann ist wieder das Spiel dran
const RAND = 1; // leere Punkte um jedes Bild im Atlas, damit beim Überblenden nichts vom Nachbarbild hereinblutet
const RAND_SCHEIN = 16; // auf so vielen Effektpunkten zum Bildrand hin läuft das Licht aus
// Die Tiefe einer Fläche wird um so viele Meter zur Kamera vorgezogen. Sonst schnitte der Boden den unteren Teil des
// Scheins ab (die Fläche steht schräg zum Boden); Figuren und Hindernisse, die weiter vorn stehen, verdecken weiterhin.
const VOR = 1.0;

const VERTEX = /* glsl */ `
attribute vec3 iOrt;
attribute vec2 iRicht;
attribute float iMass;
attribute float iBild;
attribute float iDeck;
uniform vec2 uZelle;
uniform vec2 uSchritt;
uniform vec2 uUrsprung;
uniform float uSpalten;
uniform float uZeilen;
uniform float uLicht;
uniform float uVor;
varying vec2 vTexel;
varying float vDeck;
void main() {
  vec4 mv = viewMatrix * vec4(iOrt, 1.0);
  // Flugrichtung im Blickraum; ohne Richtung bleibt der Effekt aufrecht
  vec2 d = (viewMatrix * vec4(iRicht.x, 0.0, iRicht.y, 0.0)).xy;
  float l = length(d);
  vec2 ax = l > 1e-5 ? d / l : vec2(1.0, 0.0);
  vec2 ay = vec2(-ax.y, ax.x) * (ax.x < 0.0 ? -1.0 : 1.0);
  // position.xy läuft über das Bild von 0 bis 1, y nach unten wie im Effekt
  vec2 pt = position.xy * uZelle - uUrsprung;
  mv.xy += (ax * pt.x - ay * pt.y) * iMass;
  vec4 clip = projectionMatrix * mv;
  vec4 vorn = projectionMatrix * vec4(mv.xyz + vec3(0.0, 0.0, uVor), 1.0);
  clip.z = vorn.z / vorn.w * clip.w;
  gl_Position = clip;
  float b = floor(iBild + 0.5);
  vec2 zelle = vec2(mod(b, uSpalten), floor(b / uSpalten) + uLicht * uZeilen);
  vTexel = zelle * uSchritt + ${RAND.toFixed(1)} + position.xy * uZelle;
  vDeck = iDeck;
}`;

// Scharfe Pixel ohne Flimmern bei krummen Maßstäben: innerhalb eines Effektpunkts eine Farbe, an seinen Kanten über
// einen Bildschirmpixel überblendet (die Textur filtert linear, die Koordinate springt sonst von Punkt zu Punkt).
const FRAGMENT = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec2 uGroesse;
varying vec2 vTexel;
varying float vDeck;
void main() {
  vec2 t = vTexel;
  vec2 kante = floor(t + 0.5);
  t = kante + clamp((t - kante) / max(fwidth(t), vec2(1e-4)), -0.5, 0.5);
  vec4 c = texture2D(uAtlas, t / uGroesse) * vDeck;
  if (c.a < 0.004) discard;
  gl_FragColor = c;
}`;

/** Eine Sorte: Effekt-Modul + Optionen, ihr Atlas und ihre beiden Instanzen-Töpfe (Farbe, Licht). */
class Sorte {
  constructor(key, def) {
    this.key = key;
    this.def = def;
    const meta = def.modul.meta;
    this.fps = meta.fps || 30;
    this.anzahl = Math.max(1, Math.round((meta.duration || 1) * this.fps) + (meta.loop ? 0 : 1));
    this.cap = def.cap || 100;
    this.bereit = false;
    this.n = 0;
    this._k = 0;
    this._bilder = [];
  }

  // Ein Bild weiterrechnen. true, wenn alle Bilder da sind.
  schritt() {
    const meta = this.def.modul.meta;
    if (!this._inst) {
      this._inst = createFx(this.def.modul, { ...(this.def.optionen || {}), x: meta.origin[0], y: meta.origin[1] });
      this._frame = createFrame(meta.size[0], meta.size[1]);
      this._box = [Infinity, Infinity, -1, -1];
    }
    const f = this._frame, box = this._box;
    if (this._k > 0) this._inst.update(1 / this.fps);
    clearFrame(f);
    this._inst.draw(f);
    // Breiter ausblenden als auf der Anzeige-Ebene (8): In der Szene liegt der Schein auf dunklem Boden, und bei
    // 8 Punkten zeichnete sich sein Rechteck noch als Kante ab
    randAusblenden(f, RAND_SCHEIN);
    for (let y = 0; y < f.h; y++) {
      const z = y * f.w;
      for (let x = 0; x < f.w; x++) {
        if (!(f.color[z + x] >>> 24) && !(f.light[z + x] & 0xffffff)) continue;
        if (x < box[0]) box[0] = x;
        if (x > box[2]) box[2] = x;
        if (y < box[1]) box[1] = y;
        if (y > box[3]) box[3] = y;
      }
    }
    this._bilder.push([f.color.slice(), f.light.slice()]);
    this._k++;
    return this._k >= this.anzahl;
  }

  // Alle Bilder auf den gemeinsamen Inhalt zuschneiden und in den Atlas legen (oben Farbe, unten Licht)
  atlas() {
    const meta = this.def.modul.meta, fw = meta.size[0];
    let [x0, y0, x1, y1] = this._box;
    if (x1 < 0) { x0 = 0; y0 = 0; x1 = 0; y1 = 0; }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, sw = w + RAND * 2, sh = h + RAND * 2;
    const spalten = Math.max(1, Math.min(this.anzahl, Math.round(Math.sqrt((this.anzahl * sh * 2) / sw))));
    const zeilen = Math.ceil(this.anzahl / spalten);
    const W = spalten * sw, H = zeilen * sh * 2;
    const leinwand = document.createElement("canvas");
    leinwand.width = W;
    leinwand.height = H;
    const g = leinwand.getContext("2d");
    const bild = g.createImageData(W, H);
    const aus = new Uint32Array(bild.data.buffer);
    this._bilder.forEach(([C, L], k) => {
      const zx = (k % spalten) * sw + RAND, zy = Math.floor(k / spalten) * sh + RAND, ly = zy + zeilen * sh;
      for (let y = 0; y < h; y++) {
        const q = (y + y0) * fw + x0, za = (zy + y) * W + zx, la = (ly + y) * W + zx;
        for (let x = 0; x < w; x++) {
          // Farbe liegt in pixelfx schon als RGBA-Bytes vor (wie ImageData)
          aus[za + x] = C[q + x];
          // Licht: Deckkraft = hellster Kanal, Farbe entsprechend aufgehellt (wie Filmstreifen in abspielen.js) —
          // dazugezählt ergibt das wieder genau das Licht
          const l = L[q + x], r = l & 255, gr = (l >>> 8) & 255, b = (l >>> 16) & 255, m = Math.max(r, gr, b);
          if (m) aus[la + x] = ((m << 24) | (Math.round((b * 255) / m) << 16) | (Math.round((gr * 255) / m) << 8) | Math.round((r * 255) / m)) >>> 0;
        }
      }
    });
    g.putImageData(bild, 0, 0);
    this._bilder = null;
    this._inst = null;
    this._frame = null;
    return { leinwand, w, h, sw, sh, spalten, zeilen, ox: meta.origin[0] - x0, oy: meta.origin[1] - y0 };
  }
}

function instanzAttribut(cap, groesse) {
  const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * groesse), groesse);
  a.setUsage(THREE.DynamicDrawUsage);
  return a;
}

/**
 * Alle Sorten einer 3D-Szene. Ablauf je Bild: beginne() → setze(…) für jedes Geschoss → fertig().
 * @param {THREE.Scene} scene
 * @param {Record<string, { modul: object, optionen?: object, cap?: number }>} sorten  Reihenfolge = Reihenfolge des Rechnens
 */
export class PixelWelt {
  constructor(scene, sorten) {
    this.scene = scene;
    this.sorten = new Map(Object.entries(sorten).map(([key, def]) => [key, new Sorte(key, def)]));
    this.licht = true;
    this.warte = [...this.sorten.values()];
    this.disposed = false;
    setTimeout(() => this.arbeite(), 0);
  }

  arbeite() {
    if (this.disposed) return;
    const t0 = performance.now();
    while (this.warte.length && performance.now() - t0 < HAEPPCHEN_MS) {
      const s = this.warte[0];
      try {
        if (s.schritt()) { this.warte.shift(); this.einrichten(s); }
      } catch (err) {
        // Eine Sorte, die nicht rechnet, bleibt bei der alten Form — das Spiel läuft weiter
        console.warn("[adVentures 3D] Pixel-Effekt nicht gerechnet:", s.key, err);
        this.warte.shift();
      }
    }
    if (this.warte.length) setTimeout(() => this.arbeite(), 0);
  }

  einrichten(s) {
    const a = s.atlas();
    const tex = new THREE.CanvasTexture(a.leinwand);
    tex.flipY = false;
    tex.premultiplyAlpha = true; // Licht hat Deckkraft und wird dazugezählt — vorgerechnet geht beides mit einer Textur
    tex.generateMipmaps = false;
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.colorSpace = THREE.NoColorSpace; // die Farben gehen so auf den Schirm, wie pixelfx sie malt
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 3));
    geo.setIndex([0, 2, 1, 1, 2, 3]);
    s.ort = instanzAttribut(s.cap, 3);
    s.richt = instanzAttribut(s.cap, 2);
    s.mass = instanzAttribut(s.cap, 1);
    s.bild = instanzAttribut(s.cap, 1);
    s.deck = instanzAttribut(s.cap, 1);
    geo.setAttribute("iOrt", s.ort);
    geo.setAttribute("iRicht", s.richt);
    geo.setAttribute("iMass", s.mass);
    geo.setAttribute("iBild", s.bild);
    geo.setAttribute("iDeck", s.deck);
    geo.instanceCount = 0;
    const material = (licht) => new THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: tex },
        uZelle: { value: new THREE.Vector2(a.w, a.h) },
        uSchritt: { value: new THREE.Vector2(a.sw, a.sh) },
        uUrsprung: { value: new THREE.Vector2(a.ox, a.oy) },
        uSpalten: { value: a.spalten },
        uZeilen: { value: a.zeilen },
        uGroesse: { value: new THREE.Vector2(a.leinwand.width, a.leinwand.height) },
        uLicht: { value: licht ? 1 : 0 },
        uVor: { value: VOR },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide, // gespiegelt (nach links fliegend) dreht sich die Fläche um
      premultipliedAlpha: true,
      blending: licht ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    s.farbe = new THREE.Mesh(geo, material(false));
    s.schein = new THREE.Mesh(geo, material(true));
    for (const m of [s.farbe, s.schein]) { m.frustumCulled = false; m.visible = false; }
    // Nach allen anderen durchsichtigen Teilen (Flächen am Boden, Ringe), Licht zuletzt
    s.farbe.renderOrder = 8;
    s.schein.renderOrder = 9;
    s.tex = tex;
    s.geo = geo;
    this.scene.add(s.farbe, s.schein);
    s.bereit = true;
  }

  /** Licht (Schein) zeichnen oder nicht — im Sparmodus ohne Grafikkarte kostet das Dazuzählen großer Flächen zu viel. */
  setLicht(an) {
    this.licht = an;
  }

  bereit(key) {
    return !!this.sorten.get(key)?.bereit;
  }

  beginne() {
    for (const s of this.sorten.values()) s.n = 0;
  }

  /**
   * Eine Instanz setzen. x/y/z in Metern (Szene), rx/rz Flugrichtung am Boden (beliebige Länge, 0/0 = aufrecht),
   * mass = Meter je Effektpunkt, t = Sekunden seit Beginn (für das Bild), deck = Deckkraft.
   * @returns {boolean} false, wenn die Sorte noch rechnet oder voll ist (dann zeichnet der Aufrufer die alte Form)
   */
  setze(key, x, y, z, rx, rz, mass, t, deck = 1) {
    const s = this.sorten.get(key);
    if (!s?.bereit || s.n >= s.cap) return false;
    const i = s.n++;
    s.ort.array[i * 3] = x; s.ort.array[i * 3 + 1] = y; s.ort.array[i * 3 + 2] = z;
    s.richt.array[i * 2] = rx; s.richt.array[i * 2 + 1] = rz;
    s.mass.array[i] = mass;
    s.bild.array[i] = Math.floor(Math.max(0, t) * s.fps) % s.anzahl;
    s.deck.array[i] = deck;
    return true;
  }

  fertig() {
    for (const s of this.sorten.values()) {
      if (!s.bereit) continue;
      s.geo.instanceCount = s.n;
      s.farbe.visible = s.n > 0;
      s.schein.visible = s.n > 0 && this.licht;
      if (!s.n) continue;
      for (const [a, k] of [[s.ort, 3], [s.richt, 2], [s.mass, 1], [s.bild, 1], [s.deck, 1]]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, s.n * k);
        a.needsUpdate = true;
      }
    }
  }

  dispose() {
    this.disposed = true;
    for (const s of this.sorten.values()) {
      if (!s.bereit) continue;
      this.scene.remove(s.farbe, s.schein);
      s.geo.dispose();
      s.farbe.material.dispose();
      s.schein.material.dispose();
      s.tex.dispose();
    }
  }
}
