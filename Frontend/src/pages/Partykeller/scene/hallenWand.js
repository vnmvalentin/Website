// scene/hallenWand.js — die Wand der Halle unter dem Keller als EIN riesiger Bildschirm (Runde 55, 29.11.2026; Nutzer:
// „noch krasser — mir gefällt die Richtung schon sehr, aber irgendwie catched es mich nicht“). Vorher war die Wand eine
// dunkle Textur mit Deko davor (Runde 53: Banden, Lichtorgel); jetzt lebt die Wand selbst: ein ShaderMaterial auf dem
// Zylinder (ein Zeichenaufruf, im Wasserspiegel ein zweiter) mit fünf Motiven, die mit Bass und Schlag gehen und alle
// 16 Schläge wechseln:
//   Sog          Ringe ziehen in die Stelle der Wand hinter dem Kern, Speichen drehen sich
//   Wellen       auf jeden Schlag läuft ein Lichtring vom Kern über die ganze Wand nach außen
//   Hyperraum    senkrechte Lichtstreifen rasen nach oben (als stürze man noch immer)
//   Waben        ein Gitter, das im Takt atmet; die Zellen leuchten mit dem Bass von unten herauf
//   Kaleidoskop  Plasma, achtfach gespiegelt um den Kern
// Beim Kern-Kollaps (Countdown zum Drop) wird alles dunkel und zieht sich zum Kern zusammen, beim Drop springt das Motiv
// und leuchtet kurz kräftiger. Keine Lichter, kein Weiß: Der hellste Punkt bleibt bei der Farbe der Stimmung (Nutzer:
// „niemanden flashbangen“); mit gedämpftem Blitzlicht bleibt die Wand ruhiger.
// Dazu die Schachtwände als Warp: Lichtstreifen und Ringe rasen mit der Fahrt nach oben, je schneller, desto länger.
import * as THREE from "three";

export const WAND_MOTIVE = ["Sog", "Wellen", "Hyperraum", "Waben", "Kaleidoskop"];

const HILFE = `
float hash11(float p) { return fract(sin(p * 127.1 + 11.3) * 43758.5453); }
float hash21(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float zacke(float x, float k) { return pow(1.0 - abs(fract(x) * 2.0 - 1.0), k); }
`;

const WAND_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const WAND_FRAGMENT = `
uniform float uZeit, uBass, uKick, uKnall, uEng, uHell, uMotiv, uMotivAlt, uMix, uKernU, uKernV, uWelle, uUmfang, uHoehe;
uniform float uRuhig, uSog, uHyper, uKalei; // geglätteter Bass und die mitlaufenden Phasen (Runde 56, siehe update)
uniform vec3 uA, uB, uC;
varying vec2 vUv;
${HILFE}
// drei Farben: die beiden der Stimmung und eine dritte, im Farbkreis daneben (sonst wirkt alles zweifarbig blass)
vec3 palette(float t) {
  t = fract(t);
  return t < 0.5 ? mix(uA, uB, t * 2.0) : mix(uB, uC, (t - 0.5) * 2.0);
}
// x = Helligkeit (0 … 1+), y = Farbe (0 = A, 1 = B). k: vom Punkt hinter dem Kern in Metern, w: Stelle auf der Wand in m
vec2 motiv(float m, vec2 k, vec2 w) {
  float r = length(k) * (1.0 + 1.8 * uEng);
  float a = atan(k.y, k.x);
  if (m < 0.5) {
    float ph = r * 0.045 + uSog;
    float ring = zacke(ph, 3.0);
    float speiche = pow(abs(sin(a * 10.0 - uZeit * 0.25)), 14.0) * 0.6;
    return vec2((ring + speiche) * (0.8 + 0.7 * uRuhig), fract(r * 0.004 + uZeit * 0.05));
  } else if (m < 1.5) {
    float ph = r * 0.018 - uWelle;
    float band = zacke(ph, 5.0) * exp(-r * 0.0016);
    float fein = zacke(r * 0.12 - uZeit * 2.0, 3.0) * 0.18;
    return vec2(band * (1.1 + 0.8 * uKick) + fein, fract(floor(ph) * 0.37));
  } else if (m < 2.5) {
    // (Runde 56: gut halb so viele, breitere Stäbe, langsamer — vorher flackerte es bei schneller Musik)
    float spalte = floor(w.x / 2.4);
    float h = hash11(spalte);
    float zyklus = 110.0 + 80.0 * h;
    float y = mod(w.y - uHyper * (12.0 + 26.0 * h) + h * 400.0, zyklus);
    float lang = 12.0 + 10.0 * uRuhig + 18.0 * h;
    float s = smoothstep(lang, 0.0, y) * step(0.35, h);
    float mitte = zacke(w.x / 2.4, 1.5);
    return vec2(s * mitte * 1.5, h);
  } else if (m < 3.5) {
    float groesse = 9.0 * (1.0 - 0.14 * uKick);
    vec2 p = w / groesse;
    float reihe = floor(p.y);
    vec2 q = vec2(p.x + 0.5 * mod(reihe, 2.0), p.y);
    vec2 zelle = floor(q);
    vec2 f = fract(q) - 0.5;
    float kante = smoothstep(0.4, 0.5, max(abs(f.x), abs(f.y)));
    float h = hash21(zelle);
    float pegel = 0.12 + 0.8 * uBass * (0.65 + 0.35 * sin(zelle.x * 0.21 + uZeit * 1.7));
    float an = step(vUv.y, pegel + 0.18 * h) * step(0.2, h) * (0.5 + 0.5 * abs(sin(uZeit * (1.0 + h * 3.0) + h * 20.0)));
    return vec2(an * 1.2 + kante * (0.15 + 0.45 * uKick), h);
  }
  float aa = abs(mod(a, 0.785398) - 0.392699);
  // (Runde 56: halb so schnell, breitere Bänder, die Helligkeit mit dem geglätteten Bass statt auf jeden Schlag)
  float t = uKalei;
  float v = sin(r * 0.05 - t * 2.0) + sin(aa * 9.0 + t) + sin((r * 0.02 + aa * 4.0) * 3.0 - t * 1.3);
  float band = pow(abs(sin(v * 1.15)), 3.0);
  return vec2(band * (0.85 + 0.5 * uRuhig), fract(v * 0.15 + 0.5));
}
void main() {
  vec2 w = vec2(vUv.x * uUmfang, vUv.y * uHoehe);
  float du = vUv.x - uKernU;
  du -= floor(du + 0.5);
  vec2 k = vec2(du * uUmfang, (vUv.y - uKernV) * uHoehe);
  // (das alte Motiv nur, solange überblendet wird: sonst rechnete jeder Bildpunkt zwei Motive)
  vec2 m = motiv(uMotiv, k, w);
  if (uMix < 0.999) m = mix(motiv(uMotivAlt, k, w), m, uMix);
  // ein Lichtband läuft um die ganze Halle (gut 14 s je Runde, auf den Schlag kräftiger), ein zweites schmal dagegen
  float licht = m.x + zacke(vUv.x - uZeit * 0.07, 50.0) * (0.45 + 0.6 * uKick) + zacke(vUv.x + uZeit * 0.045 + 0.5, 80.0) * 0.3;
  // feine Fugen (nur ein Hauch: die Wand bleibt als Wand lesbar, das Motiv steht vorn) und ein Glühen oben und unten
  float fuge = max(step(0.99, fract(w.x / 12.0)), step(0.985, fract(w.y / 9.0)));
  float rand = pow(abs(vUv.y - 0.5) * 2.0, 3.0) * 0.14;
  vec3 farbe = palette(m.y);
  vec3 col = vec3(0.007, 0.008, 0.015) + farbe * (licht + rand + fuge * 0.04) * uHell;
  // sehr helle Stellen werden satter, aber nie weiß
  col += farbe * pow(max(licht * uHell - 0.75, 0.0), 2.0) * 0.7;
  gl_FragColor = vec4(min(col, vec3(1.0)), 1.0);
  #include <colorspace_fragment>
}`;

const DECKE_VERTEX = `
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const DECKE_FRAGMENT = `
uniform float uZeit, uBass, uHell, uKx, uKz;
uniform vec3 uA, uB, uC;
varying vec3 vW;
${HILFE}
void main() {
  vec2 d = vW.xz - vec2(uKx, uKz);
  float r = length(d);
  float a = atan(d.y, d.x);
  float arm = zacke(a * 0.477465 + r * 0.011 - uZeit * (0.12 + 0.35 * uBass), 3.0);
  float ringe = zacke(r * 0.03 - uZeit * 0.5, 10.0) * 0.3;
  float l = (arm * 0.75 + ringe) * smoothstep(280.0, 30.0, r);
  vec3 farbe = mix(uA, uB, fract(r * 0.004 + a * 0.159));
  vec3 col = vec3(0.006, 0.007, 0.012) + farbe * l * uHell * 0.6;
  gl_FragColor = vec4(min(col, vec3(1.0)), 1.0);
  #include <colorspace_fragment>
}`;

const SCHACHT_VERTEX = `
varying vec3 vPos;
void main() {
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SCHACHT_FRAGMENT = `
uniform float uWeg, uTempo, uHell;
uniform vec3 uA, uB;
varying vec3 vPos;
${HILFE}
void main() {
  // fein: man fährt eine Armlänge an der Wand vorbei (erste Fassung mit 45-cm-Spalten wirkte wie Balken)
  float quer = vPos.x + vPos.z;
  float spalte = floor(quer / 0.22);
  float h = hash11(spalte);
  float zyklus = 5.0 + 5.0 * h;
  float y = mod(vPos.y - uWeg * (1.2 + h) + h * 50.0, zyklus);
  float lang = 0.4 + uTempo * 0.25 * (0.6 + h);
  float s = smoothstep(lang, 0.0, y) * step(0.12, h);
  vec3 farbe = mix(uA, uB, h);
  vec3 col = vec3(0.002, 0.002, 0.004) + farbe * s * zacke(quer / 0.22, 1.2) * (0.5 + 0.07 * uTempo) * uHell;
  // quer laufende Ringe, die mit der Fahrt vorbeirasen
  col += mix(uB, uA, 0.5) * zacke((vPos.y - uWeg * 1.4) / 2.2, 10.0) * (0.3 + 0.05 * uTempo) * uHell;
  // von unten scheint die Halle herauf: der Schacht „reißt“ zur Halle hin auf
  col += mix(uA, uB, 0.5) * smoothstep(3.0, -7.0, vPos.y) * 0.3 * uHell;
  gl_FragColor = vec4(min(col, vec3(1.0)), 1.0);
  #include <colorspace_fragment>
}`;

/**
 * Die Wand als Bildschirm. radius/hoehe: Maße des Zylinders (Halle), → { mesh, update, dispose }.
 * update(dt, time, { glatt, kick, schub, eng, knall, schlag, a, b, kernU, kernV, daempfen })
 *   glatt: Bass geglättet, kick: auf den Schlag, eng: Kern-Kollaps 0…1, knall: Ausbruch (klingt ab), schlag: Zahl der
 *   Schläge (null ohne Musik), a/b: Farben der Stimmung, kernU/kernV: Stelle der Wand hinter dem Kern (0…1)
 */
export function baueHallenWand({ radius, hoehe, kern = null }) {
  const geo = new THREE.CylinderGeometry(radius, radius, hoehe, 128, 1, true);
  const uniforms = {
    uZeit: { value: 0 },
    uBass: { value: 0 },
    uKick: { value: 0 },
    uKnall: { value: 0 },
    uEng: { value: 0 },
    uHell: { value: 0.8 },
    uMotiv: { value: 0 },
    uMotivAlt: { value: 0 },
    uMix: { value: 1 },
    uKernU: { value: 0.5 },
    uKernV: { value: 0.25 },
    uWelle: { value: 0 },
    uUmfang: { value: Math.PI * 2 * radius },
    uHoehe: { value: hoehe },
    uA: { value: new THREE.Color() },
    uB: { value: new THREE.Color() },
    uC: { value: new THREE.Color() },
    uKx: { value: 0 },
    uKz: { value: 0 },
    uRuhig: { value: 0 },
    uSog: { value: 0 },
    uHyper: { value: 0 },
    uKalei: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: WAND_VERTEX, fragmentShader: WAND_FRAGMENT, side: THREE.BackSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  let abschnitt = -1; // Nummer des 16-Schläge-Abschnitts, in dem das jetzige Motiv begann
  let motiv = 0;
  let knallAlt = 0;
  let welle = 0; // Schläge seit dem Start (ohne Musik: zwei je Sekunde)
  function wechsel(nach) {
    uniforms.uMotivAlt.value = uniforms.uMix.value < 0.5 ? uniforms.uMotivAlt.value : motiv;
    motiv = nach;
    uniforms.uMotiv.value = motiv;
    uniforms.uMix.value = 0;
  }
  function update(dt, time, { glatt = 0, kick = 0, schub = 0, eng = 0, knall = 0, schlag = null, a, b, kernU = 0.5, kernV = 0.25, daempfen = false }) {
    uniforms.uZeit.value = time;
    uniforms.uBass.value = Math.min(1.2, glatt + 0.6 * schub);
    // Runde 56 (Nutzer: „die Stäbe und das Kaleidoskop flackern bei viel BPM sehr krass“): Die Motive rechneten ihre
    // Stelle als Zeit × Tempo, und das Tempo ging mit dem Bass. Änderte er sich auf einen Schlag, sprang die Stelle um
    // Zeit × Änderung — nach zehn Minuten um Hunderte Meter je Bild: bei schneller Musik ein Stroboskop. Jetzt laufen
    // die Phasen hier mit (dt × Tempo, kein Sprung), das Tempo folgt einem langsam geglätteten Bass und ist niedriger.
    const bassRuhig = uniforms.uRuhig.value + (Math.min(1.2, glatt) - uniforms.uRuhig.value) * (1 - Math.exp(-dt * 2.5));
    uniforms.uRuhig.value = bassRuhig;
    uniforms.uSog.value = (uniforms.uSog.value + dt * (0.6 + 1.1 * bassRuhig + 3 * eng)) % 1000;
    uniforms.uHyper.value += dt * (1 + 0.7 * bassRuhig);
    uniforms.uKalei.value = (uniforms.uKalei.value + dt * 0.3) % (Math.PI * 2000);
    uniforms.uKick.value = kick;
    uniforms.uKnall.value = knall;
    uniforms.uEng.value = eng;
    // alle 16 Schläge ein neues Motiv (der Reihe nach, damit jedes drankommt)
    const s = schlag ?? time * 2;
    welle = s;
    uniforms.uWelle.value = welle;
    const ab = Math.floor(s / 16);
    if (abschnitt === -1) abschnitt = ab;
    else if (ab !== abschnitt) {
      abschnitt = ab;
      wechsel((motiv + 1) % WAND_MOTIVE.length);
    }
    // der Drop: das Motiv springt sofort (übernächstes — nicht das, das als Nächstes ohnehin käme)
    if (knall > 0.9 && knallAlt <= 0.9) wechsel((motiv + 2) % WAND_MOTIVE.length);
    knallAlt = knall;
    // Überblenden: ein Motivwechsel dauert gut eine Sekunde, nach dem Drop nur einen Augenblick
    uniforms.uMix.value = Math.min(1, uniforms.uMix.value + dt * (knall > 0.5 ? 4 : 0.85));
    const ruhig = daempfen ? 0.72 : 1;
    uniforms.uHell.value = Math.min(1.5, (0.85 + 0.45 * glatt + 0.45 * schub + 0.7 * knall) * (1 - 0.88 * eng) * ruhig);
    uniforms.uKernU.value = kernU;
    uniforms.uKernV.value = kernV;
    if (a) uniforms.uA.value.copy(a);
    if (b) uniforms.uB.value.copy(b);
    // die dritte Farbe: A, im Farbkreis um ein Drittel weitergedreht, etwas heller
    uniforms.uC.value.copy(uniforms.uA.value).offsetHSL(0.33, 0.05, 0.04);
  }
  // Decke der Halle: ein Wirbel aus drei Lichtarmen um die Achse des Kerns (teilt die Werte mit der Wand)
  const deckenMat = new THREE.ShaderMaterial({ uniforms, vertexShader: DECKE_VERTEX, fragmentShader: DECKE_FRAGMENT, side: THREE.DoubleSide });
  uniforms.uKx.value = kern?.x ?? 0;
  uniforms.uKz.value = kern?.z ?? 0;
  return {
    mesh,
    deckenMat,
    update,
    /** Prüfstand: welches Motiv gerade läuft (Name) — und zum Durchschalten. */
    motiv: () => WAND_MOTIVE[motiv],
    naechstes: () => wechsel((motiv + 1) % WAND_MOTIVE.length),
    dispose() {
      mesh.removeFromParent();
      geo.dispose();
      mat.dispose();
      deckenMat.dispose();
    },
  };
}

/** Material der Schachtwände (Warp). → { mat, update(dt, { weg, tempo, a, b, daempfen }) } — weg: Meter seit dem Start. */
export function baueSchachtWarp() {
  const uniforms = { uWeg: { value: 0 }, uTempo: { value: 0 }, uHell: { value: 1 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: SCHACHT_VERTEX, fragmentShader: SCHACHT_FRAGMENT, side: THREE.BackSide });
  return {
    mat,
    update({ weg = 0, tempo = 0, a, b, daempfen = false }) {
      uniforms.uWeg.value = weg;
      uniforms.uTempo.value = Math.min(30, tempo);
      uniforms.uHell.value = daempfen ? 0.75 : 1;
      if (a) uniforms.uA.value.copy(a);
      if (b) uniforms.uB.value.copy(b);
    },
  };
}
