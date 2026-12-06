// scene/hoellenfuerst.js — Ganzkörper-Skin des Betreibers (Runde 75, 3.12.2026; Platz „ganz“ 1, ../teile.js). Nutzer:
// „Bitte erstelle einen EPISCHEN Betreiber-Skin, der komplett für den ganzen Körper ist … er sollte wirklich so krass
// sein, dass Leute direkt sehen, dass man der Boss ist im Partykeller … kann ruhig mythisch oder unmenschlich sein …
// unter ‚Betreiber‘ in der Umkleide als Ganzkörperteil anziehbar.“
//
// Der Höllenfürst: ein Blob aus Obsidian, durch dessen Risse Glut fließt (sie pulsiert auf den Schlag). Dazu
//   Kopf        große, nach hinten gebogene Hörner mit glühender Spitze, glühende Augenschlitze und ein glühendes
//               Grinsen, darüber eine schwebende Krone aus Flammen
//   Körper      das Wappen des Betreiber-Abzeichens (../betreiberWappen.js) brennt auf der Brust; gezackte
//               Schulterstücke
//   Glieder     Arme und Beine im selben Gestein (folgen dem Skelett wie die Kleidung, partyKleidung.js gliedStueck),
//               Krallen an Händen und Füßen
//   Rücken      riesige Dämonenflügel mit glühenden Adern (öffnen sich auf den Schlag) und ein Schwanz mit Spitze
//   Boden       ein Bannkreis aus Runen mit dem Wappen in der Mitte, der sich langsam dreht
//   Luft        Glut steigt von ihm auf und verglimmt im Raum (hängt wie der Sternenstaub an der Szene, nicht an ihm)
// Er ersetzt alle Kleidung und den Blob selbst (Hut, Outfit, Augen, Gesicht, Accessoire); die Sache in der Hand und
// die Effekte bleiben (../teile.js nurGanz).
//
// Alles leuchtet aus sich selbst: eigene Programme ohne Tonemapping, keine neuen Lichter (ein neues Licht übersetzt
// jedes Material neu — Standbild). Keine zwei Flächen in derselben Ebene (Hüllen mit festen Abständen, Prüfer im Test:
// flaechenPruefung.js); der Schwanz ist EIN Schlauch (Worldflip/scene/schlauch.js), keine Kugelkette.
//
// Maße wie in partyTeile.js: Kopf = Kugel 0,43 (Gesicht nach +z), Körper = Kapsel mit Radius 0,42 (gerades Stück
// ±0,095), Hände = Kugeln 0,14 ohne eigene Drehung, Füße = gestauchte Kugeln (blobRig.js fuesse, Zehen nach +z).
import * as THREE from "three";
import { createSchlauch } from "../../Worldflip/scene/schlauch.js";
import { gliedStueck, koerperZ, rumpfSchale } from "./partyKleidung.js";
import { SCHILD, STEIN, kronePunkte } from "../betreiberWappen.js";

const KOPF_R = 0.43;
const RUMPF_R = 0.42;
const RUMPF_GERADE = 0.095;
// Abstände der Hüllen über der Haut (keine zwei Flächen in derselben Ebene)
const HAUT_RUMPF = 0.022;
const HAUT_KOPF = 0.025;
const WAPPEN_UEBER = 0.034;
const HAND_R = 0.157; // Hand 0,14
/** Nummer am Platz „ganz“ */
export const HOELLENFUERST = 1;

// ── Programme ────────────────────────────────────────────────────────────────────────────────────────────────────
// Gestein mit Glut: Risse aus zwei Lagen Zellen (wo zwei Zellen gleich nah sind, glüht es). Feste Formen nehmen ihre
// Lage im eigenen Raum; Glieder (uRohr) ein Rohr aus ihren UV — so wandern die Risse beim Tanzen nicht über den Arm.
const LAVA_VERT = `
uniform float uRohr;
uniform vec2 uMass;
uniform float uFreq;
varying vec3 vP;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vV;
void main() {
  vUv = uv;
  float w = uv.x * 6.2831853;
  vP = (uRohr > 0.5 ? vec3(cos(w) * uMass.x, uv.y * uMass.y, sin(w) * uMass.x) : position) * uFreq;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;
const LAVA_FRAG = `
uniform float uZeit;
uniform float uKick;
uniform float uSpitze;
uniform float uRillen;
varying vec3 vP;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vV;
vec3 h33(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453);
}
// nächster und zweitnächster Zellpunkt und ein Wert je Zelle
vec3 zellen(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  float d1 = 8.0;
  float d2 = 8.0;
  float id = 0.0;
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      for (int z = -1; z <= 1; z++) {
        vec3 g = vec3(float(x), float(y), float(z));
        vec3 o = h33(i + g);
        vec3 r = g + o - f;
        float d = dot(r, r);
        if (d < d1) { d2 = d1; d1 = d; id = o.x; } else if (d < d2) { d2 = d; }
      }
    }
  }
  return vec3(sqrt(d1), sqrt(d2), id);
}
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(vV);
  vec3 z1 = zellen(vP);
  vec3 z2 = zellen(vP * 2.3 + 11.0);
  float riss = 1.0 - smoothstep(0.015, 0.075, z1.y - z1.x);
  float fein = (1.0 - smoothstep(0.01, 0.045, z2.y - z2.x)) * 0.5;
  // die Glut fließt langsam nach oben, jede Zelle in eigenem Takt, und schlägt auf den Schlag aus
  float fluss = 0.6 + 0.4 * sin(uZeit * 1.9 - vP.y * 1.3 + z1.z * 6.2831);
  float glut = max(riss, fein) * fluss * (0.8 + 0.75 * uKick);
  glut += uSpitze * smoothstep(0.6, 1.0, vUv.y) * (0.85 + 0.25 * sin(uZeit * 3.0) + 0.3 * uKick);
  float rille = uRillen * (0.5 + 0.5 * sin(vUv.y * 64.0)) * (1.0 - vUv.y);
  // Gestein: fast schwarz, je Zelle etwas anders, Licht von oben vorn, Glanz und ein roter Rand gegen dunkle Räume
  vec3 l = normalize(vec3(0.35, 0.85, 0.45));
  float diff = max(dot(n, l), 0.0);
  vec3 stein = vec3(0.07, 0.05, 0.058) * (0.7 + 0.6 * z1.z) * (0.38 + 1.2 * diff) * (1.0 - rille * 0.5);
  stein += vec3(0.24, 0.025, 0.0) * smoothstep(0.24, 0.0, z1.y - z1.x) * 0.5;
  float glanz = pow(max(dot(reflect(-l, n), v), 0.0), 28.0) * 0.3;
  float rand = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 farbe = stein + glanz + vec3(0.9, 0.1, 0.03) * rand * (0.5 + 0.5 * uKick);
  float g = clamp(glut, 0.0, 1.0);
  vec3 heiss = mix(vec3(0.75, 0.06, 0.0), vec3(1.0, 0.5, 0.07), g) + vec3(1.0, 0.86, 0.55) * pow(g, 4.0) * 0.7;
  gl_FragColor = vec4(mix(farbe, heiss * 1.25, g), 1.0);
}
`;
// Wert-Rauschen (Flügelhaut, Flammen)
const RAUSCHEN = `
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float rauschen(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * rauschen(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return s;
}
`;
// Flügelhaut: dunkles Rot, darin verzweigte Adern (Höhenlinien des Rauschens), in denen Glut vom Ansatz nach außen pumpt
const HAUT_VERT = `
varying vec2 vQ;
varying vec3 vN;
varying vec3 vV;
void main() {
  vQ = position.xy;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;
const HAUT_FRAG = `
uniform float uZeit;
uniform float uKick;
varying vec2 vQ;
varying vec3 vN;
varying vec3 vV;
${RAUSCHEN}
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float a = fbm(vQ * 3.2 + vec2(0.0, -uZeit * 0.04));
  float ader = 1.0 - smoothstep(0.0, 0.03, abs(a - 0.5));
  float ader2 = (1.0 - smoothstep(0.0, 0.018, abs(fbm(vQ * 7.0 + 3.0) - 0.5))) * 0.45;
  float puls = 0.5 + 0.5 * sin(uZeit * 2.2 - length(vQ) * 5.0);
  float glut = clamp(max(ader, ader2) * (0.35 + 0.65 * puls) * (0.75 + 0.8 * uKick), 0.0, 1.0);
  vec3 haut = mix(vec3(0.2, 0.014, 0.024), vec3(0.06, 0.008, 0.014), smoothstep(0.0, 1.3, length(vQ)));
  float diff = max(dot(n, normalize(vec3(0.35, 0.85, 0.45))), 0.0);
  haut *= 0.55 + 0.9 * diff;
  float rand = pow(1.0 - abs(dot(n, normalize(vV))), 2.0);
  haut += vec3(0.55, 0.04, 0.02) * rand * 0.3;
  gl_FragColor = vec4(mix(haut, vec3(1.0, 0.36, 0.05), glut), 1.0);
}
`;
// Flamme auf einer Fläche (zwei gekreuzte je Flamme), additiv
const FEUER_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const FEUER_FRAG = `
uniform float uZeit;
uniform float uKick;
uniform float uSaat;
varying vec2 vUv;
${RAUSCHEN}
void main() {
  float x = (vUv.x - 0.5) * 2.0;
  float y = vUv.y;
  float n = fbm(vec2(x * 1.6 + uSaat, y * 2.4 - uZeit * 3.2 + uSaat));
  float breite = 0.85 * pow(max(1.0 - y, 0.0), 0.75);
  float form = 1.0 - smoothstep(breite * 0.3, breite, abs(x + (n - 0.5) * 0.6 * y));
  form *= 1.0 - smoothstep(0.42, 1.0, y + (n - 0.5) * 0.35);
  form *= smoothstep(0.0, 0.12, y);
  float kern = form * form;
  vec3 farbe = mix(vec3(0.9, 0.12, 0.01), vec3(1.0, 0.62, 0.15), kern) + vec3(1.0, 0.95, 0.75) * pow(kern, 3.0) * 0.6;
  gl_FragColor = vec4(farbe * form * (1.0 + 0.5 * uKick), 1.0);
}
`;

// ── Leinwände (ohne Browser — Tests in Node — gibt es keine; die Stücke kommen dann ohne Bild aus) ──────────────
export function gemalt(b, h, malen, weg) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = b;
  c.height = h;
  malen(c.getContext("2d"), b, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  weg?.(t);
  return t;
}
/** Weicher, runder Lichtpunkt (Glut, Glanz um die Augen) */
export const lichtPunkt = (weg) =>
  gemalt(64, 64, (x) => {
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.3, "rgba(255,255,255,0.7)");
    gr.addColorStop(0.65, "rgba(255,255,255,0.15)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
  }, weg);
/** Wappen mit Krone (wie am Namensschild) mittig in ein Feld von s × s malen; farbe = Füllung, rand = Kontur */
export function maleWappen(x, cx, cy, s, { fuell, rand, krone }) {
  if (typeof Path2D === "undefined") return;
  x.save();
  x.translate(cx - s / 2, cy - s / 2);
  x.scale(s / 24, s / 24);
  const p = new Path2D(SCHILD);
  x.fillStyle = fuell;
  x.fill(p);
  x.lineWidth = 1.4;
  x.lineJoin = "round";
  x.strokeStyle = rand;
  x.stroke(p);
  x.beginPath();
  kronePunkte().forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)));
  x.closePath();
  x.fillStyle = krone;
  x.fill();
  x.beginPath();
  x.arc(STEIN.x, STEIN.y, STEIN.r, 0, Math.PI * 2);
  x.fillStyle = fuell;
  x.fill();
  x.restore();
}

/** Spitz zulaufendes Rohr entlang einer Kurve (Horn): UV u rundum, v von der Wurzel (0) zur Spitze (1). */
function hornGeo(punkte, r0, n = 30, rund = 12) {
  const kurve = new THREE.CatmullRomCurve3(punkte);
  const rahmen = kurve.computeFrenetFrames(n, false);
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    kurve.getPointAt(t, p);
    const r = r0 * Math.pow(1 - t, 0.8) + 0.003;
    const N = rahmen.normals[i];
    const B = rahmen.binormals[i];
    for (let j = 0; j <= rund; j += 1) {
      const w = (j / rund) * Math.PI * 2;
      const nx = Math.cos(w) * N.x + Math.sin(w) * B.x;
      const ny = Math.cos(w) * N.y + Math.sin(w) * B.y;
      const nz = Math.cos(w) * N.z + Math.sin(w) * B.z;
      pos.push(p.x + nx * r, p.y + ny * r, p.z + nz * r);
      nor.push(nx, ny, nz);
      uv.push(j / rund, t);
    }
  }
  // (Umlauf so, dass die Außenseite vorn ist: N × B = Tangente)
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < rund; j += 1) {
      const a = i * (rund + 1) + j;
      const b = a + rund + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

const HOCH = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();

/**
 * Zeichen am Boden unter der Figur (Bannkreis; Runde 76 auch der Bass-Titan): beim Zeichnen jeden Punkt um `meter` zur
 * Kamera hin ziehen — auf dem Schirm bleibt er, wo er ist, nur die Tiefe ändert sich. (Runde 76, Nutzer: „Das
 * Pentagramm unter meinem Betreiber-Skin ist irgendwie mal da und mal nicht“ — gemessen: Es lag auf Fußhöhe, und die
 * Füße sinken in jeden Boden, der etwas höher liegt — Tanzfläche, Dielen der Dachterrasse, die Wiese mit ihren Wellen
 * bis 11 cm: Dort steckte der Kreis im Boden. Nur auf dem glatten Saalboden war er zu sehen.) Was wirklich davor steht
 * (Wände, andere Figuren), verdeckt ihn weiter.
 */
export function vorDenBoden(m, meter = 0.32) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
  float zurKamera = length(mvPosition.xyz);
  mvPosition.xyz *= max(0.1, (zurKamera - ${meter.toFixed(3)}) / max(zurKamera, 0.001));
  gl_Position = projectionMatrix * mvPosition;`,
    );
  };
  m.customProgramCacheKey = () => `vorDenBoden-${meter}`;
  return m;
}

// ── Schlund (Runde 75) ── Im Gesicht gemessen: u nach rechts, v nach oben (Kopfmitte = 0), auf die Kopfkugel gelegt.
const MUND = { breit: 0.25, mitte: -0.1, hoch: 1.45, dick: 0.085, vorn: 0.011, tief: 0.02 };
const mundOben = (u) => MUND.mitte + MUND.hoch * u * u;
const mundUnten = (u) => mundOben(u) - 0.008 - MUND.dick * Math.max(0, 1 - (u / MUND.breit) ** 2) ** 0.8;
/** Punkt (u, v) im Gesicht auf der Kopfkugel im Abstand r von der Mitte (in o) */
function aufKopf(o, u, v, r) {
  const rk = KOPF_R + HAUT_KOPF;
  return o.set(u, v, Math.sqrt(Math.max(0, rk * rk - u * u - v * v))).setLength(r);
}
/**
 * Die Sichel als Körper: Vorderseite knapp über dem Gestein, Wände bis in den Kopf hinein — so liegt keine Fläche auf
 * der Kopfhülle, und von der Seite sieht man einen glühenden Rand statt einer aufgeklebten Folie.
 */
function schlundGeo() {
  const N = 26;
  const rk = KOPF_R + HAUT_KOPF;
  const p = [];
  const v = new THREE.Vector3();
  for (let i = 0; i <= N; i += 1) {
    const u = -MUND.breit + (2 * MUND.breit * i) / N;
    for (const [hoehe, r] of [[mundOben(u), rk + MUND.vorn], [mundUnten(u), rk + MUND.vorn], [mundOben(u), rk - MUND.tief], [mundUnten(u), rk - MUND.tief]]) {
      aufKopf(v, u, hoehe, r);
      p.push(v.x, v.y, v.z);
    }
  }
  const idx = [];
  const of = (i) => i * 4; // oben vorn
  const uf = (i) => i * 4 + 1; // unten vorn
  const oh = (i) => i * 4 + 2; // oben hinten
  const uh = (i) => i * 4 + 3; // unten hinten
  for (let i = 0; i < N; i += 1) {
    idx.push(uf(i), uf(i + 1), of(i + 1), uf(i), of(i + 1), of(i)); // vorn (schaut nach außen)
    idx.push(of(i), of(i + 1), oh(i + 1), of(i), oh(i + 1), oh(i)); // obere Wand
    idx.push(uf(i), uh(i + 1), uf(i + 1), uf(i), uh(i), uh(i + 1)); // untere Wand
  }
  idx.push(uh(0), uf(0), of(0), uh(0), of(0), oh(0)); // linkes Ende
  idx.push(uh(N), of(N), uf(N), uh(N), oh(N), of(N)); // rechtes Ende
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** Zähne: [u, oben (true: hängt von der Oberkante, false: steht auf der Unterkante), Länge, Dicke] — außen die Reißzähne */
const ZAEHNE = [
  [-0.115, true, 0.105, 0.021], [0.115, true, 0.105, 0.021],
  [-0.062, true, 0.046, 0.013], [-0.02, true, 0.04, 0.012], [0.02, true, 0.04, 0.012], [0.062, true, 0.046, 0.013],
  [-0.165, true, 0.034, 0.01], [0.165, true, 0.034, 0.01],
  [-0.085, false, 0.034, 0.011], [-0.04, false, 0.03, 0.01], [0, false, 0.028, 0.01], [0.04, false, 0.03, 0.01], [0.085, false, 0.034, 0.011],
];
/** Kegel z an der Kante des Schlunds bei u: Spitze die Kopfkugel entlang nach unten (oben) bzw. oben (unten) */
function zahnAufKopf(z, u, oben, lang, dick) {
  const rk = KOPF_R + HAUT_KOPF;
  const v0 = oben ? mundOben(u) : mundUnten(u);
  const v1 = v0 + (oben ? -lang : lang);
  const a = aufKopf(new THREE.Vector3(), u, v0, rk + MUND.vorn * 0.5);
  const b = aufKopf(new THREE.Vector3(), u, v1, rk + MUND.vorn * 0.5);
  const richtung = b.clone().sub(a);
  const l = richtung.length();
  z.scale.set(dick, l, dick * 0.8);
  z.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), richtung.normalize());
  z.position.copy(a).add(b).multiplyScalar(0.5);
}

/**
 * Baut den Höllenfürsten an die Figur (gerufen aus baueTeile, partyTeile.js, mit dessen Helfern h).
 * → { ohneHut, ohneOutfit, ohneAugen } — was baueTeile am Blob ausblendet (und beim Abbauen wieder zeigt)
 */
export function baueHoellenfuerst(h) {
  const { av, K, R, hands, teil, gruppe, laeufe, weg, dinge, geos, mats, nachher } = h;
  const innen = av.innen || null;
  const programme = []; // alle eigenen Programme: Zeit und Schlag jedes Bild
  const lava = ({ rohr = null, freq = 6.5, spitze = 0, rillen = 0, side = THREE.FrontSide } = {}) => {
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uZeit: { value: 0 },
        uKick: { value: 0 },
        uRohr: { value: rohr ? 1 : 0 },
        uMass: { value: new THREE.Vector2(...(rohr || [0.1, 0.8])) },
        uFreq: { value: freq },
        uSpitze: { value: spitze },
        uRillen: { value: rillen },
      },
      vertexShader: LAVA_VERT,
      fragmentShader: LAVA_FRAG,
      side,
    });
    mats.add(m);
    programme.push(m);
    return m;
  };
  const feuerMat = (saat) => {
    const m = new THREE.ShaderMaterial({
      uniforms: { uZeit: { value: 0 }, uKick: { value: 0 }, uSaat: { value: saat } },
      vertexShader: FEUER_VERT,
      fragmentShader: FEUER_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    mats.add(m);
    programme.push(m);
    return m;
  };
  const punktTex = lichtPunkt(weg);
  const glanz = (farbe, gross) => {
    const m = new THREE.SpriteMaterial({ map: punktTex, color: farbe, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    mats.add(m);
    const s = new THREE.Sprite(m);
    s.scale.setScalar(gross);
    return s;
  };

  // ── Körper und Kopf: Hüllen aus Gestein ──
  const stein = lava();
  teil(new THREE.CapsuleGeometry(RUMPF_R + HAUT_RUMPF, RUMPF_GERADE * 2, 10, 36), stein, R);
  const kopf = gruppe(K);
  teil(new THREE.SphereGeometry(KOPF_R + HAUT_KOPF, 40, 28), stein, kopf);

  // Augen: zwei schräge Schlitze (innen tiefer: böser Blick), dahinter weicher Glanz
  const augeM = new THREE.MeshBasicMaterial({ color: "#ffd04a", toneMapped: false });
  mats.add(augeM);
  const augenGlanz = [];
  for (const sx of [-1, 1]) {
    const x = sx * 0.15;
    const y = 0.07;
    const z = Math.sqrt((KOPF_R + HAUT_KOPF) ** 2 - x * x - y * y) + 0.004;
    const auge = teil(new THREE.SphereGeometry(1, 16, 10), augeM, kopf, x, y, z);
    auge.scale.set(0.1, 0.034, 0.03);
    auge.rotation.set(-0.12, sx * 0.34, sx * 0.34);
    auge.castShadow = false;
    const gl = glanz("#ff8a1e", 0.34);
    gl.position.set(x, y, z + 0.04);
    kopf.add(gl);
    augenGlanz.push(gl);
  }
  // Grinsen: ein breiter, glühender Schlund in Sichelform (Mitte am höchsten, Mundwinkel hochgezogen), oben und unten
  // Zähne aus Knochen, außen zwei lange Reißzähne. (Prüfstand Runde 75: der erste Mund war ein dünner Bogen — das sah
  // nach freundlichem Lächeln aus, nicht nach Boss.)
  const mundM = new THREE.MeshBasicMaterial({ color: "#ff7a1a", toneMapped: false });
  mats.add(mundM);
  teil(schlundGeo(), mundM, kopf).castShadow = false;
  const zahnM = new THREE.MeshStandardMaterial({ color: "#efe2c4", roughness: 0.45, metalness: 0, emissive: "#4a1c06", emissiveIntensity: 0.6 });
  mats.add(zahnM);
  const zahnGeo = new THREE.ConeGeometry(1, 1, 6);
  geos.add(zahnGeo);
  for (const [u, oben, lang, dick] of ZAEHNE) {
    const z = teil(zahnGeo, zahnM, kopf);
    zahnAufKopf(z, u, oben, lang, dick);
    z.castShadow = false;
  }

  // Hörner: von den Schläfen nach außen, hoch und nach hinten, die Spitzen wieder nach innen; Rillen, glühende Spitze
  const hornM = lava({ freq: 9, spitze: 1, rillen: 1 });
  const HORN = [[0.25, 0.24, 0.02], [0.42, 0.37, -0.02], [0.56, 0.58, -0.1], [0.58, 0.82, -0.2], [0.48, 1.0, -0.3], [0.37, 1.08, -0.36]];
  for (const sx of [-1, 1]) teil(hornGeo(HORN.map(([x, y, z]) => new THREE.Vector3(sx * x, y, z)), 0.088), hornM, kopf);

  // Flammenkrone: schwebender Reif aus Gestein, auf ihm sieben Flammen; dreht sich langsam und wippt
  const krone = gruppe(K, 0, KOPF_R + 0.17, -0.03);
  const reifM = lava({ freq: 14 });
  teil(new THREE.TorusGeometry(0.21, 0.018, 8, 40), reifM, krone).rotation.x = Math.PI / 2;
  const flammen = [];
  const FLAMME = new THREE.PlaneGeometry(0.12, 0.26);
  FLAMME.translate(0, 0.13, 0);
  geos.add(FLAMME);
  for (let i = 0; i < 7; i += 1) {
    const w = (i / 7) * Math.PI * 2;
    const fg = gruppe(krone, Math.sin(w) * 0.21, 0.01, Math.cos(w) * 0.21);
    fg.rotation.y = w;
    const m = feuerMat(i * 3.7);
    for (const dreh of [0, Math.PI / 2]) {
      const f = new THREE.Mesh(FLAMME, m);
      f.rotation.y = dreh;
      f.castShadow = false;
      fg.add(f);
    }
    flammen.push(fg);
  }

  // ── Wappen auf der Brust: das Zeichen des Abzeichens, brennend ──
  const WB = 0.44; // halbe Breite in Bogenmaß um die Hochachse
  const wappenTex = gemalt(256, 192, (x, b, hh) => {
    x.clearRect(0, 0, b, hh);
    // (die Schale ist 2·WB·(r + Abstand) ≈ 0,4 breit und 0,3 hoch — wie die Leinwand 4 : 3, so bleibt das Wappen rund)
    x.shadowColor = "rgba(255,120,30,0.9)";
    x.shadowBlur = 14;
    maleWappen(x, b / 2, hh / 2, hh * 0.9, { fuell: "#ff5a12", rand: "#ffd27a", krone: "#fff1c4" });
  }, weg);
  const wappenM = new THREE.MeshBasicMaterial({ map: wappenTex, color: "#ffffff", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, visible: !!wappenTex });
  mats.add(wappenM);
  teil(rumpfSchale({ dick: WAPPEN_UEBER, oben: 0.2, unten: -0.1, phiA: -WB, phiB: WB, nPhi: 20, nY: 10 }), wappenM, R).castShadow = false;

  // ── Schulterstücke: Kuppel über jeder Schulter mit drei Zacken ──
  const schulterM = lava({ freq: 10 });
  const zackeM = lava({ freq: 12, spitze: 0.8 });
  const zacke = new THREE.ConeGeometry(1, 1, 7);
  zacke.translate(0, 0.5, 0);
  geos.add(zacke);
  for (const sx of [-1, 1]) {
    const sg = gruppe(R, sx * 0.33, 0.25, 0);
    sg.rotation.z = -sx * 0.55; // nach außen gekippt
    teil(new THREE.SphereGeometry(0.19, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), schulterM, sg);
    for (const [w, kipp, lang, dick] of [[0, 0.05, 0.27, 0.042], [2.2, 0.55, 0.19, 0.034], [-2.2, 0.55, 0.19, 0.034]]) {
      _v.set(Math.sin(w) * Math.sin(kipp), Math.cos(kipp), Math.cos(w) * Math.sin(kipp));
      const z = teil(zacke, zackeM, sg, _v.x * 0.17, _v.y * 0.17, _v.z * 0.17);
      z.quaternion.setFromUnitVectors(HOCH, _w.set(_v.x, _v.y, _v.z - 0.18).normalize()); // (etwas nach hinten)
      z.scale.set(dick, lang, dick);
    }
  }

  // ── Arme und Beine: dasselbe Gestein, folgt dem Skelett jedes Bild ──
  const glieder = [];
  if (innen) {
    for (const seite of [0, 1]) {
      for (const bein of [false, true]) {
        const m = lava({ rohr: bein ? [0.11, 0.72] : [0.09, 0.78], freq: 7 });
        const s = gliedStueck(av, { seite, bein, ab: 0, bis: 1, dick: bein ? (t) => 1.14 + 0.06 * Math.sin(t * Math.PI) : (t) => 1.12 + 0.1 * Math.sin(t * Math.PI), material: m });
        innen.add(s.mesh);
        dinge.push(s.mesh);
        geos.add(s.mesh.geometry);
        glieder.push(s);
      }
    }
  }

  // ── Hände: Hülle und vier Krallen nach vorn unten ──
  const kralleM = lava({ freq: 16, spitze: 1 });
  const kralle = new THREE.ConeGeometry(1, 1, 8);
  kralle.translate(0, 0.5, 0);
  geos.add(kralle);
  const handM = lava({ freq: 11 });
  for (const hand of hands) {
    if (!hand) continue;
    const hg = gruppe(hand);
    teil(new THREE.SphereGeometry(HAND_R, 18, 12), handM, hg);
    for (let i = 0; i < 4; i += 1) {
      const w = (i - 1.5) * 0.36;
      _v.set(Math.sin(w), -0.32, Math.cos(w)).normalize();
      const k = teil(kralle, kralleM, hg, _v.x * (HAND_R - 0.012), _v.y * (HAND_R - 0.012), _v.z * (HAND_R - 0.012));
      k.quaternion.setFromUnitVectors(HOCH, _w.set(_v.x * 0.6, -0.55, 0.85).normalize());
      k.scale.set(0.022, 0.13, 0.022);
    }
  }

  // ── Füße: Hülle, drei Krallen vorn; folgen Lage und Drehung des Fußes (wie die Schuhe) ──
  const fussM = lava({ freq: 10 });
  const fuesse = innen && av.fuesse ? av.fuesse.map((fuss) => {
    const g = new THREE.Group();
    innen.add(g);
    dinge.push(g);
    const fx = fuss.scale.x;
    const fy = fuss.scale.y;
    const fz = fuss.scale.z;
    const s = teil(new THREE.SphereGeometry(1, 22, 14), fussM, g);
    s.scale.set(fx * 1.12, fy * 1.15, fz * 1.08);
    for (let i = 0; i < 3; i += 1) {
      const k = teil(kralle, kralleM, g, (i - 1) * fx * 0.55, -fy * 0.3, fz * 0.9);
      k.quaternion.setFromUnitVectors(HOCH, _w.set((i - 1) * 0.25, -0.3, 1).normalize());
      k.scale.set(0.024, 0.11, 0.024);
    }
    return { g, fuss };
  }) : [];

  // ── Flügel: Haut zwischen Knochen, unten in Bögen ausgeschnitten, Kralle am Daumen ──
  const hautM = new THREE.ShaderMaterial({ uniforms: { uZeit: { value: 0 }, uKick: { value: 0 } }, vertexShader: HAUT_VERT, fragmentShader: HAUT_FRAG, side: THREE.DoubleSide });
  mats.add(hautM);
  programme.push(hautM);
  const knochenM = lava({ freq: 13 });
  const umriss = new THREE.Shape();
  umriss.moveTo(0, 0.06);
  umriss.quadraticCurveTo(0.3, 0.6, 0.82, 0.64);
  umriss.lineTo(1.3, 0.8);
  umriss.quadraticCurveTo(1.08, 0.42, 1.16, 0.02);
  umriss.quadraticCurveTo(0.95, 0.16, 0.86, -0.26);
  umriss.quadraticCurveTo(0.68, -0.04, 0.5, -0.4);
  umriss.quadraticCurveTo(0.32, -0.12, 0.1, -0.3);
  umriss.lineTo(0, 0.06);
  const hautGeo = new THREE.ShapeGeometry(umriss, 18);
  geos.add(hautGeo);
  const knochenZwischen = (eltern, a, b, r0, r1) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = teil(new THREE.CylinderGeometry(r1, r0, len, 7), knochenM, eltern, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0);
    k.rotation.z = -Math.atan2(b[0] - a[0], b[1] - a[1]);
    return k;
  };
  const FY = 0.2;
  const FZ = -koerperZ(FY) - 0.03;
  const fluegel = [-1, 1].map((sx) => {
    const w = gruppe(R, sx * 0.12, FY, FZ);
    const inner = gruppe(w);
    inner.scale.set(sx, 1, 1); // der rechte gespiegelt
    teil(hautGeo, hautM, inner);
    const HAND = [0.82, 0.64];
    knochenZwischen(inner, [0, 0.06], HAND, 0.04, 0.028);
    for (const spitze of [[1.3, 0.8], [1.16, 0.02], [0.86, -0.26], [0.5, -0.4]]) knochenZwischen(inner, HAND, spitze, 0.022, 0.007);
    const daumen = teil(kralle, kralleM, inner, HAND[0], HAND[1] + 0.02, 0);
    daumen.rotation.z = 0.35;
    daumen.scale.set(0.03, 0.14, 0.03);
    return { w, sx };
  });

  // ── Schwanz: EIN Schlauch vom Steiß nach hinten, die Spitze schwingt; am Ende eine Pfeilspitze ──
  const SCHWANZ_N = 14;
  const schwanzM = new THREE.MeshStandardMaterial({ color: "#120a0c", roughness: 0.35, metalness: 0.2, emissive: "#5a0c00", emissiveIntensity: 0.55 });
  mats.add(schwanzM);
  const schwanz = createSchlauch({ punkte: SCHWANZ_N, radius: (k) => 0.065 * (1 - k * 0.78), rund: 9, material: schwanzM });
  schwanz.mesh.castShadow = true;
  const sg = gruppe(R, 0, -0.26, -koerperZ(-0.26) + 0.04);
  sg.add(schwanz.mesh);
  geos.add(schwanz.mesh.geometry);
  const spitzeG = gruppe(sg);
  const spitzeGeo = new THREE.OctahedronGeometry(1, 0);
  geos.add(spitzeGeo);
  const pfeil = teil(spitzeGeo, lava({ freq: 18 }), spitzeG, 0, 0.07, 0);
  pfeil.scale.set(0.09, 0.13, 0.03);
  const schwanzPunkte = Array.from({ length: SCHWANZ_N }, () => new THREE.Vector3());

  // ── Bannkreis am Boden: Runen, ein Siebenstern und das Wappen in der Mitte; dreht sich langsam ──
  const kreisTex = gemalt(512, 512, (x, b) => {
    const m = b / 2;
    x.clearRect(0, 0, b, b);
    x.strokeStyle = "#ffffff";
    x.fillStyle = "#ffffff";
    x.lineCap = "round";
    x.lineWidth = 7;
    x.beginPath();
    x.arc(m, m, 244, 0, Math.PI * 2);
    x.stroke();
    x.lineWidth = 3;
    x.beginPath();
    x.arc(m, m, 200, 0, Math.PI * 2);
    x.stroke();
    x.beginPath();
    x.arc(m, m, 150, 0, Math.PI * 2);
    x.stroke();
    // Runen im Ring: je zwei bis vier Striche in einem kleinen Feld, quer zum Ring ausgerichtet
    let saat = 7;
    const zuf = () => {
      saat = (saat * 1664525 + 1013904223) >>> 0;
      return saat / 2 ** 32;
    };
    x.lineWidth = 4;
    for (let i = 0; i < 26; i += 1) {
      const w = (i / 26) * Math.PI * 2;
      x.save();
      x.translate(m + Math.cos(w) * 222, m + Math.sin(w) * 222);
      x.rotate(w + Math.PI / 2);
      x.beginPath();
      x.moveTo(0, -13);
      x.lineTo(0, 13);
      const n = 1 + Math.floor(zuf() * 3);
      for (let k = 0; k < n; k += 1) {
        const y0 = -13 + zuf() * 18;
        x.moveTo(0, y0);
        x.lineTo((zuf() > 0.5 ? 1 : -1) * (6 + zuf() * 6), y0 + (zuf() - 0.5) * 14);
      }
      x.stroke();
      x.restore();
    }
    // Siebenstern zwischen den inneren Ringen
    x.lineWidth = 4;
    x.beginPath();
    for (let i = 0; i <= 7; i += 1) {
      const w = -Math.PI / 2 + ((i * 3) % 7) * ((Math.PI * 2) / 7);
      const px = m + Math.cos(w) * 196;
      const py = m + Math.sin(w) * 196;
      if (i) x.lineTo(px, py);
      else x.moveTo(px, py);
    }
    x.stroke();
    maleWappen(x, m, m, 190, { fuell: "rgba(255,255,255,0.55)", rand: "#ffffff", krone: "#ffffff" });
  }, weg);
  const kreisM = new THREE.MeshBasicMaterial({ map: kreisTex, color: "#ff4a12", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, visible: !!kreisTex, polygonOffset: true, polygonOffsetFactor: -2 });
  vorDenBoden(kreisM, 0.4); // (sonst steckt er in jedem Boden, der höher liegt als die Fußsohle; 0,4 m reicht für die Wellen der Wiese, von flach oben gesehen)
  mats.add(kreisM);
  const kreisGeo = new THREE.CircleGeometry(1.05, 48);
  kreisGeo.rotateX(-Math.PI / 2);
  geos.add(kreisGeo);
  const kreis = new THREE.Mesh(kreisGeo, kreisM);
  kreis.castShadow = false;
  kreis.renderOrder = 2;
  if (innen) {
    innen.add(kreis);
    dinge.push(kreis);
  }

  // ── Glut, die aufsteigt: hängt im Raum (an der Wurzel der Szene), nicht an der Figur ──
  const N = 70;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const glutGeo = new THREE.BufferGeometry();
  glutGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  glutGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geos.add(glutGeo);
  const glutMat = new THREE.PointsMaterial({ size: 0.07, map: punktTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true });
  mats.add(glutMat);
  const glut = new THREE.Points(glutGeo, glutMat);
  glut.frustumCulled = false;
  dinge.push(glut); // (beim Umziehen: removeFromParent, egal wo sie hängt)
  const GLUT_FARBEN = ["#ffb347", "#ff6a1a", "#ff3b1a", "#ffd27a"].map((c) => new THREE.Color(c));
  const korn = Array.from({ length: N }, (_, i) => ({ t0: -99, leben: 1, v: new THREE.Vector3(), farbe: GLUT_FARBEN[i % GLUT_FARBEN.length], saat: i * 1.7 }));
  let naechstes = 0;
  let quelle = 0;
  let bilder = 0;
  const ort = new THREE.Vector3();

  // Blob unsichtbar machen, was die Hüllen nicht ganz decken (Gesicht, Accessoire); Hut, Outfit, Augen macht baueTeile
  const weg2 = [av.gesichtExtra, av.zubehoer].filter((o) => o && o.visible);
  for (const o of weg2) o.visible = false;
  nachher.push(() => {
    for (const o of weg2) o.visible = true;
  });

  let schwung = 0;
  let falten = 0;
  laeufe.push((time, dt, ctx) => {
    const kick = ctx.kick || 0;
    for (const m of programme) {
      m.uniforms.uZeit.value = time;
      m.uniforms.uKick.value = kick;
    }
    for (const s of glieder) s.setze();
    for (const { g, fuss } of fuesse) {
      g.position.copy(fuss.position);
      g.quaternion.copy(fuss.quaternion);
      g.visible = fuss.visible !== false;
    }
    // Augen und Mund glimmen, auf den Schlag heller
    const glimm = 0.75 + 0.25 * Math.sin(time * 2.7) + kick * 0.5;
    augeM.color.setRGB(1, 0.82, 0.29).multiplyScalar(0.8 + glimm * 0.35);
    for (const gl of augenGlanz) gl.scale.setScalar(0.3 + glimm * 0.1);
    mundM.color.setRGB(1, 0.48, 0.1).multiplyScalar(0.7 + glimm * 0.4);
    // Krone: schwebt, dreht sich
    krone.position.y = KOPF_R + 0.17 + Math.sin(time * 1.6) * 0.018;
    krone.rotation.y = time * 0.45;
    // Flügel: langsamer, großer Schlag; auf den Schlag öffnen sie sich; im Sitzen eng angelegt
    falten += (((av.sitzGewicht || 0) > 0.4 ? 1 : 0) - falten) * Math.min(1, dt * 3);
    const auf = (0.5 + Math.sin(time * 1.35) * 0.1 - kick * 0.32) * (1 - falten) + 1.25 * falten;
    // (die Spitzen gehoben: über dem Kopf ragen sie heraus — die Silhouette des Bosses)
    for (const { w, sx } of fluegel) w.rotation.set(0.1, sx * auf, sx * (0.2 + Math.sin(time * 1.35 + 0.6) * 0.05) * (1 - falten));
    // Schwanz: nach hinten, im Bogen hoch, die Spitze schwingt (beim Gehen schneller)
    schwung += dt * (ctx.geht ? 3.2 : 1.6);
    for (let i = 0; i < SCHWANZ_N; i += 1) {
      const s = i / (SCHWANZ_N - 1);
      const welle = Math.sin(schwung - s * 2.4) * 0.22 * s;
      schwanzPunkte[i].set(welle, -0.12 * s + 0.5 * s ** 2.6, -0.62 * s - 0.12 * s * s);
    }
    schwanz.setze(schwanzPunkte);
    const a = schwanzPunkte[SCHWANZ_N - 1];
    const b = schwanzPunkte[SCHWANZ_N - 2];
    spitzeG.position.copy(a);
    spitzeG.quaternion.setFromUnitVectors(HOCH, _v.subVectors(a, b).normalize());
    // Bannkreis: unter dem tieferen Fuß, dreht sich; im Sitzen weg
    if (fuesse.length) {
      const boden = Math.min(...fuesse.map(({ fuss }) => fuss.position.y - fuss.scale.y));
      kreis.position.y = boden + 0.03; // (Runde 76: etwas höher, dazu vorDenBoden)
    }
    kreis.rotation.y = time * 0.25;
    kreisM.opacity = (0.55 + 0.2 * Math.sin(time * 2.1) + kick * 0.25) * (1 - Math.min(1, (av.sitzGewicht || 0) * 1.5));
    kreis.visible = kreisM.opacity > 0.02;

    // Glut an die Wurzel hängen und mit der Figur ein- und ausblenden
    let wurzel = R;
    let sicht = true;
    for (let o = R; o; o = o.parent) {
      if (!o.visible) sicht = false;
      wurzel = o;
    }
    if (wurzel.isScene && glut.parent !== wurzel) wurzel.add(glut);
    glut.visible = sicht && glut.parent === wurzel;
    if (!glut.visible) return;
    bilder += 1;
    // neue Körner von Körper, Schultern und Hörnern (erst ab dem dritten Bild: vorher steht die Figur im Ursprung)
    quelle += (bilder > 2 ? 16 + kick * 30 : 0) * dt;
    const e = R.matrixWorld.elements;
    const skala = Math.hypot(e[4], e[5], e[6]) || 1; // (Größe der Figur in der Szene)
    while (quelle >= 1) {
      quelle -= 1;
      const i = naechstes;
      naechstes = (naechstes + 1) % N;
      const kk = korn[i];
      const wo = Math.random();
      if (wo < 0.65) {
        const w = Math.random() * Math.PI * 2;
        const y = -0.4 + Math.random() * 0.8;
        ort.set(Math.sin(w) * (koerperZ(y) + 0.05), y, Math.cos(w) * (koerperZ(y) + 0.05)).applyMatrix4(R.matrixWorld);
      } else {
        const sx = Math.random() < 0.5 ? -1 : 1;
        const p = HORN[Math.floor(Math.random() * HORN.length)];
        ort.set(sx * p[0], p[1], p[2]).applyMatrix4(K.matrixWorld);
      }
      pos.set([ort.x, ort.y, ort.z], i * 3);
      kk.v.set((Math.random() - 0.5) * 0.25, 0.35 + Math.random() * 0.45, (Math.random() - 0.5) * 0.25).multiplyScalar(skala);
      kk.t0 = time;
      kk.leben = 1.1 + Math.random() * 1.1;
    }
    for (let i = 0; i < N; i += 1) {
      const kk = korn[i];
      const alter = time - kk.t0;
      const o = i * 3;
      if (alter < 0 || alter > kk.leben) {
        col[o] = col[o + 1] = col[o + 2] = 0;
        continue;
      }
      pos[o] += (kk.v.x + Math.sin(time * 3 + kk.saat) * 0.08 * skala) * dt;
      pos[o + 1] += kk.v.y * dt;
      pos[o + 2] += (kk.v.z + Math.cos(time * 2.6 + kk.saat) * 0.08 * skala) * dt;
      const hell = Math.sin((alter / kk.leben) * Math.PI) * (0.6 + 0.4 * Math.sin(time * 11 + kk.saat));
      col[o] = kk.farbe.r * hell;
      col[o + 1] = kk.farbe.g * hell;
      col[o + 2] = kk.farbe.b * hell;
    }
    glutGeo.attributes.position.needsUpdate = true;
    glutGeo.attributes.color.needsUpdate = true;
  });

  return { ohneHut: true, ohneOutfit: true, ohneAugen: true };
}
