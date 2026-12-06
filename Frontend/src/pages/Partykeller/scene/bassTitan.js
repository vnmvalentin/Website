// scene/bassTitan.js — zweiter Ganzkörper-Skin des Betreibers (Runde 76, 3.12.2026; Platz „ganz“ 2, ../teile.js).
// Nutzer: „Ich mag den Höllenfürst, kriegen wir noch ein genauso episch geiles Ganzkörperoutfit für meinen
// Betreiber-Blob? Du hast wirklich krank gekocht bei dem.“
//
// Der Bass-Titan: das Gegenstück zum Feuerdämon — ein Mech aus Chrom, der selbst die Anlage ist. Er hört den Schlag
// (der einzige Musikwert im Saal ist der Kick, saal.technik.kick) und zeigt ihn überall:
//   Kopf        Chromhelm, vorn ein Visier aus LED-Punkten: zwei entschlossene Augen, die blinzeln und umherschauen;
//               tanzt er zur Musik, wird das Visier zum Equalizer. Darunter ein Lautsprecher-Mund, an den Seiten
//               große DJ-Kopfhörer mit Mikrofon
//   Über ihm    das Wappen des Betreiber-Abzeichens als Hologramm, geworfen von einem Projektor am Kopfhörerbügel
//   Brust       ein Subwoofer: die Membran pumpt auf den Schlag, die Staubkappe glüht, Schallringe fliegen nach vorn
//   Schultern   Kuppeln mit je einem Lautsprecher; auf den Schlag sprühen Lichtpixel heraus
//   Rücken      ein Gerät mit zwei Düsen (Schub, beim Gehen stärker) und die Flügel: zwei Fächer aus Equalizer-
//               Balken aus Licht — innen die Bässe (folgen dem Schlag), außen die Höhen, oben je ein Spitzenwert
//   Glieder     Chromrohre mit leuchtenden Fugen (dasselbe Programm wie Körper und Helm), Handschuhe und Stiefel
//               mit Lichtringen
//   Boden       ein Spektrumkreis; auf jeden Schlag läuft eine Druckwelle nach außen (ohne Musik ein ruhiger Puls)
// Farben wie die Website: Türkis #19d3c5 und Pink #ff3f9e.
//
// Wie der Höllenfürst (hoellenfuerst.js): alles leuchtet aus sich selbst (eigene Programme ohne Tonemapping, keine
// neuen Lichter — ein neues Licht übersetzt jedes Material neu, Standbild); keine zwei Flächen in derselben Ebene;
// was am Boden liegt, zieht beim Zeichnen zur Kamera (wie vorDenBoden — sonst steckt es in jedem höheren Boden).
// Er ersetzt alle Kleidung und den Blob selbst; Sache in der Hand, Effekte und Abzeichen bleiben (../teile.js nurGanz).
//
// Maße wie in partyTeile.js: Kopf = Kugel 0,43 (Gesicht nach +z, links der Figur = +x), Körper = Kapsel mit Radius
// 0,42 (gerades Stück ±0,095), Hände = Kugeln 0,14 ohne eigene Drehung, Füße = gestauchte Kugeln (blobRig.js).
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { gliedStueck, koerperZ } from "./partyKleidung.js";
import { gemalt, maleWappen } from "./hoellenfuerst.js";

const KOPF_R = 0.43;
const RUMPF_R = 0.42;
const RUMPF_GERADE = 0.095;
// Abstände der Hüllen über der Haut (keine zwei Flächen in derselben Ebene)
const HAUT_RUMPF = 0.022;
const HAUT_KOPF = 0.025;
const HELM = KOPF_R + HAUT_KOPF;
const HAND_R = 0.157; // Hand 0,14
/** Nummer am Platz „ganz“ */
export const BASS_TITAN = 2;

// Farben für die eigenen Programme: so, wie sie auf dem Schirm stehen sollen (die Programme schreiben ohne Umrechnung)
const roh = (hex) => new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace);
const TUERKIS = 0x19d3c5;
const PINK = 0xff3f9e;

// ── Programme ────────────────────────────────────────────────────────────────────────────────────────────────────
// Chrom mit Fugen: Spiegelung eines Clubs (Decke hell, Boden dunkel, Horizont, links Türkis, rechts Pink), dazu
// Platten wie bei einer Rüstung — Bänder in der Höhe, versetzt wie Mauerwerk — deren Fugen leuchten; Licht läuft in
// ihnen nach oben, auf den Schlag leuchten sie auf. Feste Formen nehmen Winkel und Höhe aus dem eigenen Raum, Glieder
// (uRohr) aus ihren UV (so wandern die Fugen beim Tanzen nicht über den Arm). Breiten in Metern: Die Fugen sind auf
// jedem Teil gleich dünn.
const CHROM_VERT = `
uniform float uRohr;
uniform vec2 uMass;
varying vec3 vP;
varying vec3 vN;
varying vec3 vV;
void main() {
  if (uRohr > 0.5) {
    vP = vec3(uv.x, uv.y * uMass.y, uMass.x);
  } else {
    vP = vec3(atan(position.z, position.x) / 6.2831853 + 0.5, position.y, length(position.xz));
  }
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;
const CHROM_FRAG = `
uniform float uZeit;
uniform float uKick;
uniform vec3 uA;
uniform vec3 uB;
uniform float uPlatten;
uniform float uVersatz;
uniform float uBand;
uniform float uNaht;
uniform float uHell;
varying vec3 vP;
varying vec3 vN;
varying vec3 vV;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(vV);
  vec3 r = reflect(-v, n);
  float hor = r.y;
  vec3 env = hor > 0.0
    ? mix(vec3(0.2, 0.21, 0.25), vec3(0.86, 0.89, 0.96), smoothstep(0.0, 0.85, hor))
    : mix(vec3(0.07, 0.07, 0.09), vec3(0.02, 0.02, 0.025), smoothstep(0.0, -0.7, hor));
  env += vec3(0.9) * (1.0 - smoothstep(0.0, 0.05, abs(hor - 0.03)));
  env += uA * smoothstep(0.25, 0.95, r.x) * 0.6 + uB * smoothstep(0.25, 0.95, -r.x) * 0.6;
  env += vec3(1.0) * smoothstep(0.93, 0.99, dot(r, normalize(vec3(0.25, 0.9, 0.35)))) * 0.9;
  float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 farbe = env * (0.6 + 0.4 * fres) * uHell + mix(uA, uB, 0.5 + 0.5 * n.x) * fres * 0.4;
  if (uNaht > 0.0) {
    float band = vP.y / uBand;
    float bi = floor(band);
    float spalte = vP.x * uPlatten + mod(bi, 2.0) * uVersatz;
    float dY = (0.5 - abs(fract(band) - 0.5)) * uBand;
    float dX = (0.5 - abs(fract(spalte) - 0.5)) * 6.2831853 * max(vP.z, 0.03) / uPlatten;
    float d = min(dX, dY);
    float naht = 1.0 - smoothstep(0.0035, 0.009, d);
    float kante = 1.0 - smoothstep(0.009, 0.018, d);
    float lauf = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(vP.y * 8.0 - uZeit * 3.6 + bi * 1.7), 5.0);
    vec3 neon = mix(uA, uB, 0.5 + 0.5 * sin(vP.y * 2.6 + uZeit * 0.6 + vP.x * 6.2831853));
    farbe *= 1.0 - kante * 0.6 * uNaht;
    farbe += neon * naht * uNaht * (0.22 + lauf * 0.75 + uKick * 1.0) * 1.25;
  }
  gl_FragColor = vec4(farbe, 1.0);
}
`;
// Visier: dunkles Glas mit LED-Punkten (34 × 9). Augen oder Equalizer (uModus), der Rand ist dunkles Chrom.
const VISIER_VERT = `
attribute float aRand;
varying vec2 vUv;
varying float vRand;
varying vec3 vN;
varying vec3 vV;
void main() {
  vUv = uv;
  vRand = aRand;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;
const VISIER_FRAG = `
uniform float uZeit;
uniform float uKick;
uniform vec3 uA;
uniform vec3 uB;
uniform float uModus;
uniform float uLid;
uniform float uBlick;
varying vec2 vUv;
varying float vRand;
varying vec3 vN;
varying vec3 vV;
float h11(float n) { return fract(sin(n * 91.345) * 47453.21); }
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(vV);
  vec3 r = reflect(-v, n);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  if (vRand > 0.5) {
    vec3 env = mix(vec3(0.04, 0.04, 0.05), vec3(0.7, 0.73, 0.8), smoothstep(-0.2, 0.85, r.y));
    gl_FragColor = vec4(env * 0.75 + uB * fres * 0.35, 1.0);
    return;
  }
  vec3 glas = vec3(0.008, 0.01, 0.016) + vec3(0.55, 0.6, 0.7) * pow(max(r.y, 0.0), 5.0) * 0.3 + uA * fres * 0.22;
  vec2 g = vec2(vUv.x * 34.0, vUv.y * 9.0);
  vec2 z = floor(g);
  float punkt = 1.0 - smoothstep(0.24, 0.4, length(fract(g) - 0.5));
  float cx = z.x - 16.5;
  float cy = z.y - 4.0;
  // Augen: zwei Ovale, oben zur Mitte hin abgeschrägt (entschlossen), blinzeln (uLid) und schauen zur Seite (uBlick)
  float auge = 0.0;
  for (int s = 0; s < 2; s++) {
    float seite = s == 0 ? -1.0 : 1.0;
    float ex = seite * 7.5 + uBlick * 1.6;
    float dx = (cx - ex) / 3.1;
    float dy = (cy - 0.2) / max(2.5 * uLid, 0.3);
    float oben = 1.7 + seite * (cx - ex) * 0.32;
    auge = max(auge, step(dx * dx + dy * dy, 1.0) * step(cy - 0.2, oben * max(uLid, 0.15)));
  }
  // Equalizer: von der Mittelzeile nach oben und unten, die Bässe in der Mitte (folgen dem Schlag)
  float idx = abs(cx) - 0.5;
  float pegel = 0.18 + 0.55 * pow(0.5 + 0.5 * sin(uZeit * (3.0 + h11(idx) * 7.0) + h11(idx + 5.0) * 6.2831), 2.0) + uKick * 0.65 * (1.0 - idx / 16.0);
  float eq = step(abs(cy), pegel * 4.6);
  float an = mix(auge, eq, uModus);
  vec3 led = mix(uA, mix(uA, uB, abs(cy) / 4.0), uModus);
  gl_FragColor = vec4(glas + led * punkt * (an * (1.3 + 0.5 * uKick) + 0.05), 1.0);
}
`;
// Equalizer-Balken der Flügel: Licht in Stücken; aPegel = wie weit sie leuchten, aSpitze = Spitzenwert (Anteil der
// Länge), die Länge steckt in der Matrix jedes Balkens (Spalte 1)
const EQ_VERT = `
attribute float aPegel;
attribute float aSpitze;
varying float vL;
varying float vLaenge;
varying float vPegel;
varying float vSpitze;
void main() {
#ifdef USE_INSTANCING
  float laenge = length(instanceMatrix[1].xyz);
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
#else
  float laenge = 1.0;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
#endif
  vL = position.y * laenge;
  vLaenge = laenge;
  vPegel = aPegel * laenge;
  vSpitze = aSpitze * laenge;
  gl_Position = projectionMatrix * mv;
}
`;
const EQ_FRAG = `
uniform float uKick;
uniform vec3 uA;
uniform vec3 uB;
varying float vL;
varying float vLaenge;
varying float vPegel;
varying float vSpitze;
void main() {
  float stueck = 0.052;
  float s = vL / stueck;
  float f = fract(s);
  float mitte = (floor(s) + 0.5) * stueck;
  float form = smoothstep(0.0, 0.1, f) * (1.0 - smoothstep(0.72, 0.84, f));
  float an = step(mitte, vPegel);
  float spitze = step(abs(mitte - vSpitze), stueck * 0.5) * step(0.06, vSpitze);
  vec3 farbe = mix(uA, uB, clamp(mitte / vLaenge, 0.0, 1.0));
  vec3 c = farbe * (an * (0.85 + 0.35 * uKick) + 0.07) + vec3(1.0, 0.86, 0.95) * spitze * 0.7;
  gl_FragColor = vec4(c * form, 1.0);
}
`;
const RAUSCH = `
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float rauschen(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;
const FLAECHE_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
// Schub aus den Düsen (zwei gekreuzte Flächen je Düse, additiv): heller Kern, Schockdiamanten, flackernder Rand
const SCHUB_FRAG = `
uniform float uZeit;
uniform float uKick;
uniform float uSchub;
uniform float uSaat;
uniform vec3 uA;
varying vec2 vUv;
${RAUSCH}
void main() {
  float x = (vUv.x - 0.5) * 2.0;
  float y = 1.0 - vUv.y;
  float t = y / (0.4 + 0.6 * uSchub);
  float n = rauschen(vec2(x * 3.0 + uSaat, y * 9.0 - uZeit * 22.0 + uSaat));
  float breite = 0.6 * (1.0 - t * 0.65);
  float form = 1.0 - smoothstep(breite * 0.35, breite, abs(x));
  form *= 1.0 - smoothstep(0.55, 1.0, t + (n - 0.5) * 0.3);
  float kern = (1.0 - smoothstep(0.0, breite * 0.3, abs(x))) * (1.0 - smoothstep(0.0, 0.5, t));
  float diamant = pow(0.5 + 0.5 * cos(t * 20.0 - uZeit * 4.0), 6.0) * (1.0 - t) * 0.7;
  vec3 farbe = uA * form * (0.55 + 0.45 * n) + vec3(0.85, 1.0, 1.0) * (kern + diamant * form) * 0.9;
  gl_FragColor = vec4(farbe * (0.55 + 0.45 * uSchub + 0.4 * uKick) * step(t, 1.0), 1.0);
}
`;
// Hologramm: das Wappen aus der Leinwand in Türkis bis Pink, mit Zeilen, Flackern und ab und zu einer Störung
const HOLO_FRAG = `
uniform sampler2D uBild;
uniform float uZeit;
uniform float uKick;
uniform vec3 uA;
uniform vec3 uB;
varying vec2 vUv;
void main() {
  float zeile = floor(vUv.y * 70.0);
  float stoer = step(0.9, fract(sin(floor(uZeit * 6.0) * 12.9898 + zeile * 0.71) * 43758.5453)) * step(0.8, fract(uZeit * 0.37)) * 0.04;
  vec4 t = texture2D(uBild, vec2(vUv.x + stoer, vUv.y));
  float linien = 0.62 + 0.38 * sin(vUv.y * 240.0 - uZeit * 8.0);
  float flackern = 0.88 + 0.12 * sin(uZeit * 29.0) * sin(uZeit * 6.7);
  vec3 farbe = mix(uA, uB, vUv.y) * t.a * linien * flackern * (1.05 + 0.6 * uKick) + vec3(1.0) * t.r * t.a * 0.22;
  gl_FragColor = vec4(farbe, 1.0);
}
`;
// Lichtkegel des Projektors (offenes Rohr, unten eng): unten hell, Zeilen laufen hinauf
const STRAHL_FRAG = `
uniform float uZeit;
uniform vec3 uA;
varying vec2 vUv;
void main() {
  float y = vUv.y;
  float hell = pow(1.0 - y, 1.6) * 0.45 + (0.5 + 0.5 * sin(y * 40.0 - uZeit * 6.0)) * (1.0 - y) * 0.15;
  gl_FragColor = vec4(uA * hell, 1.0);
}
`;
// Boden: Spektrumkreis (64 Balken, gespiegelt), zwei Ringe, innen ein Sechseckgitter wie vor einer Box, die Druckwelle.
// Zieht zur Kamera wie vorDenBoden (hoellenfuerst.js) — hier direkt im eigenen Programm.
const BODEN_R = 1.35;
const BODEN_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float zurKamera = length(mv.xyz);
  mv.xyz *= max(0.1, (zurKamera - 0.4) / max(zurKamera, 0.001));
  gl_Position = projectionMatrix * mv;
}
`;
const BODEN_FRAG = `
uniform float uZeit;
uniform float uKick;
uniform float uWelle;
uniform float uWelleHell;
uniform float uSicht;
uniform vec3 uA;
uniform vec3 uB;
varying vec2 vUv;
float h11(float n) { return fract(sin(n * 91.345) * 47453.21); }
void main() {
  vec2 p = (vUv - 0.5) * 2.0 * ${BODEN_R.toFixed(2)};
  float r = length(p);
  float a = atan(p.y, p.x);
  float k = a / 6.2831853 + 0.5;
  vec3 farbe = mix(uA, uB, 0.5 + 0.5 * sin(a * 2.0 + uZeit * 0.6));
  float n = 64.0;
  float bi = floor(k * n);
  float bf = fract(k * n);
  float idx = min(bi, n - 1.0 - bi);
  float pegel = 0.22 + 0.42 * pow(0.5 + 0.5 * sin(uZeit * (2.0 + h11(idx) * 6.0) + h11(idx + 3.0) * 6.2831), 2.0) + uKick * 0.5 * (1.0 - idx / (n * 0.5));
  float balken = step(0.22, bf) * step(bf, 0.78) * step(0.78, r) * step(r, 0.78 + pegel * 0.3);
  float ring = 1.0 - smoothstep(0.006, 0.016, abs(r - 0.72));
  float ring2 = (1.0 - smoothstep(0.004, 0.011, abs(r - 0.5))) * 0.55;
  vec2 q = p * 9.0;
  vec2 s = vec2(1.0, 1.7320508);
  vec4 hc = floor(vec4(q, q - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
  vec4 h = vec4(q - hc.xy * s, q - (hc.zw + 0.5) * s);
  vec2 e = abs(dot(h.xy, h.xy) < dot(h.zw, h.zw) ? h.xy : h.zw);
  float gitter = smoothstep(0.41, 0.47, max(dot(e, vec2(0.5, 0.8660254)), e.x)) * (1.0 - smoothstep(0.3, 0.48, r));
  float welle = (1.0 - smoothstep(0.0, 0.06, abs(r - (0.4 + uWelle * 2.3)))) * max(0.0, 1.0 - uWelle * 1.7) * uWelleHell;
  float kern = (1.0 - smoothstep(0.0, 0.32, r)) * uKick * 0.35;
  float alles = balken * (0.85 + 0.6 * uKick) + ring * (0.7 + 0.5 * uKick) + ring2 + gitter * (0.16 + 0.3 * uKick) + welle * 1.3 + kern;
  alles *= 1.0 - smoothstep(${(BODEN_R - 0.08).toFixed(2)}, ${BODEN_R.toFixed(2)}, r);
  gl_FragColor = vec4(farbe * alles * uSicht, 1.0);
}
`;

// ── Formen ───────────────────────────────────────────────────────────────────────────────────────────────────────
/** Punkt auf der Kugel wie bei THREE.SphereGeometry: phi um die Hochachse (π/2 = vorn, +z), th von oben (0) */
const kugelPunkt = (r, phi, th, o = new THREE.Vector3()) =>
  o.set(-r * Math.cos(phi) * Math.sin(th), r * Math.cos(th), r * Math.sin(phi) * Math.sin(th));

/**
 * Visier: ein Stück Kugelschale zwischen ri und ra — Vorderseite, Rückseite und vier Wände, geschlossen, damit man von
 * der Seite eine Kante sieht statt einer aufgeklebten Folie. Attribut aRand: 0 = Vorderseite (dort sind die LEDs),
 * 1 = Wände und Rückseite. UV der Vorderseite: u von links nach rechts (von vorn gesehen), v von unten nach oben.
 * Jedes Dreieck wird so gedreht, dass es nach außen schaut (Richtung, die es haben soll) — kein Raten am Umlauf.
 */
function schaleGeo(ri, ra, phiA, phiB, thA, thB, nP = 40, nT = 10) {
  const pos = [];
  const nor = [];
  const uv = [];
  const rand = [];
  const N = new THREE.Vector3();
  const W = new THREE.Vector3();
  // ecken: 4 Punkte im Kreis; normalen: 4 (glatt) oder null (Wand: Flächennormale); aussen: wohin es schauen soll
  const viereck = (ecken, normalen, uvs, r, aussen) => {
    N.subVectors(ecken[1], ecken[0]).cross(W.subVectors(ecken[2], ecken[0]));
    const folge = N.dot(aussen) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    if (N.dot(aussen) < 0) N.negate();
    N.normalize();
    for (const i of folge) {
      const p = ecken[i];
      const n = normalen ? normalen[i] : N;
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      uv.push(uvs[i][0], uvs[i][1]);
      rand.push(r);
    }
  };
  const ph = (j) => phiA + ((phiB - phiA) * j) / nP;
  const th = (i) => thA + ((thB - thA) * i) / nT;
  // Vorder- und Rückseite
  for (const [r, vorn] of [[ra, true], [ri, false]]) {
    for (let i = 0; i < nT; i += 1) {
      for (let j = 0; j < nP; j += 1) {
        const e = [kugelPunkt(r, ph(j), th(i)), kugelPunkt(r, ph(j + 1), th(i)), kugelPunkt(r, ph(j + 1), th(i + 1)), kugelPunkt(r, ph(j), th(i + 1))];
        const n = e.map((p) => p.clone().normalize().multiplyScalar(vorn ? 1 : -1));
        const u = [[j / nP, 1 - i / nT], [(j + 1) / nP, 1 - i / nT], [(j + 1) / nP, 1 - (i + 1) / nT], [j / nP, 1 - (i + 1) / nT]];
        const mitte = kugelPunkt(1, ph(j + 0.5), th(i + 0.5)).multiplyScalar(vorn ? 1 : -1);
        viereck(e, n, u, vorn ? 0 : 1, mitte);
      }
    }
  }
  // Wände: oben und unten entlang phi, links und rechts entlang th
  const u0 = [[0, 0], [0, 0], [0, 0], [0, 0]];
  const wand = (a0, a1, b0, b1, aussen) => viereck([a0, a1, b1, b0], null, u0, 1, aussen);
  for (let j = 0; j < nP; j += 1) {
    for (const [t, d] of [[thA, -0.01], [thB, 0.01]]) {
      const aussen = kugelPunkt(1, ph(j + 0.5), t + d).sub(kugelPunkt(1, ph(j + 0.5), t));
      wand(kugelPunkt(ra, ph(j), t), kugelPunkt(ra, ph(j + 1), t), kugelPunkt(ri, ph(j), t), kugelPunkt(ri, ph(j + 1), t), aussen);
    }
  }
  for (let i = 0; i < nT; i += 1) {
    for (const [p, d] of [[phiA, -0.01], [phiB, 0.01]]) {
      const aussen = kugelPunkt(1, p + d, th(i + 0.5)).sub(kugelPunkt(1, p, th(i + 0.5)));
      wand(kugelPunkt(ra, p, th(i)), kugelPunkt(ra, p, th(i + 1)), kugelPunkt(ri, p, th(i)), kugelPunkt(ri, p, th(i + 1)), aussen);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aRand", new THREE.Float32BufferAttribute(rand, 1));
  return g;
}

/** Bogen eines Rings (Torus) in der waagerechten Ebene, mittig vorn (+z): Radius r, Dicke d, Bogen in Bogenmaß */
function bogenGeo(r, d, bogen) {
  const g = new THREE.TorusGeometry(r, d, 6, 28, bogen);
  g.rotateZ(-Math.PI / 2 - bogen / 2);
  g.rotateX(-Math.PI / 2);
  return g;
}

const HOCH = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _e = new THREE.Euler();

/**
 * Baut den Bass-Titan an die Figur (gerufen aus baueTeile, partyTeile.js, mit dessen Helfern h).
 * → { ohneHut, ohneOutfit, ohneAugen } — was baueTeile am Blob ausblendet (und beim Abbauen wieder zeigt)
 */
export function baueBassTitan(h) {
  const { av, K, R, hands, teil, gruppe, laeufe, weg, dinge, geos, mats, nachher } = h;
  const innen = av.innen || null;
  // gemeinsame Werte aller eigenen Programme (dieselben Objekte: einmal je Bild setzen reicht)
  const U = { uZeit: { value: 0 }, uKick: { value: 0 }, uA: { value: roh(TUERKIS) }, uB: { value: roh(PINK) } };
  const programm = (vert, frag, eigene = {}, mehr = {}) => {
    const m = new THREE.ShaderMaterial({ uniforms: { ...U, ...eigene }, vertexShader: vert, fragmentShader: frag, ...mehr });
    mats.add(m);
    return m;
  };
  const chrom = ({ rohr = null, platten = 6, band = 0.25, versatz = 0, naht = 1, hell = 1, side = THREE.FrontSide } = {}) =>
    programm(CHROM_VERT, CHROM_FRAG, {
      uRohr: { value: rohr ? 1 : 0 },
      uMass: { value: new THREE.Vector2(...(rohr || [0.1, 0.8])) },
      uPlatten: { value: platten },
      uVersatz: { value: versatz },
      uBand: { value: band },
      uNaht: { value: naht },
      uHell: { value: hell },
    }, { side });
  const additiv = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const licht = (farbe, mehr = {}) => {
    const m = new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false, ...mehr });
    mats.add(m);
    return m;
  };
  const ohneSchatten = (o) => {
    o.castShadow = false;
    return o;
  };

  // ── Körper und Helm: Chrom mit Fugen ──
  const koerperM = chrom({ platten: 6, band: 0.26, versatz: 0.5 });
  teil(new THREE.CapsuleGeometry(RUMPF_R + HAUT_RUMPF, RUMPF_GERADE * 2, 10, 36), koerperM, R);
  const kopf = gruppe(K);
  teil(new THREE.SphereGeometry(HELM, 40, 28), chrom({ platten: 4, band: 0.3 }), kopf);

  // Visier: Schale vor dem Helm, 2 cm vor ihm, innen 1,5 cm in ihm
  const visierM = programm(VISIER_VERT, VISIER_FRAG, { uModus: { value: 0 }, uLid: { value: 1 }, uBlick: { value: 0 } });
  teil(schaleGeo(HELM - 0.015, HELM + 0.02, Math.PI / 2 - 0.95, Math.PI / 2 + 0.95, 1.25, 1.75), visierM, kopf);

  // Lautsprecher-Mund: drei leuchtende Schlitze unter dem Visier (Bögen, halb im Helm)
  // (Leistung: Paare und Reihen gleicher Stücke am Kopf als EINE Form — je ein Zeichenaufruf statt zwei oder drei)
  const mundM = licht(PINK);
  ohneSchatten(teil(mergeGeometries([-0.14, -0.18, -0.22].map((y) => bogenGeo(Math.sqrt(HELM * HELM - y * y) + 0.003, 0.011, 1.0 + y * 1.5).translate(0, y, 0))), mundM, kopf));

  // Kopfhörer: Muscheln an den Seiten (Achse quer), Polster als Ring am Helm, außen ein Lichtring; Bügel darüber
  const muschelM = chrom({ naht: 0 });
  const polsterM = new THREE.MeshStandardMaterial({ color: "#15161b", roughness: 0.7, metalness: 0.1 });
  mats.add(polsterM);
  const ringM = licht(TUERKIS);
  const beide = (geo, x) => {
    const g = mergeGeometries([-1, 1].map((sx) => geo.clone().translate(sx * x, 0, 0)));
    geo.dispose();
    return g;
  };
  teil(beide(new THREE.CylinderGeometry(0.15, 0.15, 0.11, 30).rotateZ(Math.PI / 2), 0.55), muschelM, kopf);
  ohneSchatten(teil(beide(new THREE.TorusGeometry(0.105, 0.04, 10, 30).rotateY(Math.PI / 2), 0.47), polsterM, kopf));
  ohneSchatten(teil(beide(new THREE.TorusGeometry(0.112, 0.013, 6, 36).rotateY(Math.PI / 2), 0.606), ringM, kopf));
  const buegelPunkte = [];
  for (let i = 0; i <= 10; i += 1) {
    const t = (i / 10) * Math.PI;
    buegelPunkte.push(new THREE.Vector3(0.55 * Math.cos(t), 0.05 + 0.43 * Math.sin(t), -0.02));
  }
  // (dünne und kleine Stücke ohne Schatten: liegen im Schatten des Kopfes — Leistungs-Check 29.11.)
  ohneSchatten(teil(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(buegelPunkte), 40, 0.026, 8), chrom({ naht: 0 }), kopf));
  // Mikrofon am linken Hörer, vor den Mund gebogen
  const mikro = new THREE.CatmullRomCurve3([[0.55, -0.06, 0.06], [0.5, -0.17, 0.25], [0.34, -0.235, 0.4], [0.15, -0.22, 0.49]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  ohneSchatten(teil(new THREE.TubeGeometry(mikro, 24, 0.011, 6), muschelM, kopf));
  const mikroM = licht(PINK);
  ohneSchatten(teil(new THREE.SphereGeometry(0.028, 14, 10), mikroM, kopf, 0.13, -0.215, 0.5));

  // ── Hologramm über dem Kopf: Projektor auf dem Bügel, Lichtkegel, das Wappen ──
  ohneSchatten(teil(new THREE.CylinderGeometry(0.03, 0.034, 0.05, 14), muschelM, kopf, 0, 0.5, -0.02));
  const linseM = licht(TUERKIS);
  ohneSchatten(teil(new THREE.SphereGeometry(0.02, 12, 8), linseM, kopf, 0, 0.53, -0.02));
  const strahlGeo = new THREE.CylinderGeometry(0.13, 0.012, 0.13, 24, 1, true);
  const strahlM = programm(FLAECHE_VERT, STRAHL_FRAG, {}, { ...additiv, side: THREE.DoubleSide });
  ohneSchatten(teil(strahlGeo, strahlM, kopf, 0, 0.595, -0.02));
  const wappenTex = gemalt(256, 256, (x, b) => {
    x.clearRect(0, 0, b, b);
    x.shadowColor = "rgba(255,255,255,0.9)";
    x.shadowBlur = 10;
    maleWappen(x, b / 2, b / 2, b * 0.86, { fuell: "rgba(255,255,255,0.55)", rand: "#ffffff", krone: "#ffffff" });
  }, weg);
  const holoM = programm(FLAECHE_VERT, HOLO_FRAG, { uBild: { value: wappenTex } }, { ...additiv, side: THREE.DoubleSide, visible: !!wappenTex });
  const holo = gruppe(kopf, 0, 0.8, -0.02);
  ohneSchatten(teil(new THREE.PlaneGeometry(0.34, 0.34), holoM, holo));

  // ── Lautsprecher: Korb (offenes Rohr in die Figur hinein), Membran (flacher Trichter — kein Stück waagerecht), ──
  // Staubkappe, Sicke, Lichtring außen um den Korb. Schaut nach lokal +y; die Membran (→) pumpt auf den Schlag.
  const korbM = chrom({ naht: 0, side: THREE.DoubleSide, hell: 0.8 });
  const membranM = new THREE.MeshStandardMaterial({ color: "#1a1c22", roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide, emissive: "#071318", emissiveIntensity: 1 });
  mats.add(membranM);
  const sickeM = new THREE.MeshStandardMaterial({ color: "#0e0f12", roughness: 0.85 });
  mats.add(sickeM);
  const kappeM = licht(PINK);
  const lautsprecher = (eltern, r, tiefe) => {
    const s = r / 0.2;
    const korb = new THREE.CylinderGeometry(r * 1.07, r * 1.02, tiefe, 32, 1, true);
    korb.translate(0, 0.085 * s - tiefe / 2, 0);
    const gross = r >= 0.15; // (die kleinen Boxen auf den Schultern werfen keinen Schatten)
    teil(korb, korbM, eltern).castShadow = gross;
    const membran = gruppe(eltern);
    const profil = [[0.27, 0], [0.45, 0.02], [0.66, 0.042], [0.83, 0.062], [0.95, 0.078]].map(([x, y]) => new THREE.Vector2(x * r, y * s));
    teil(new THREE.LatheGeometry(profil, 32), membranM, membran).castShadow = gross;
    const kappe = ohneSchatten(teil(new THREE.SphereGeometry(r * 0.3, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), kappeM, membran));
    kappe.scale.y = 0.55;
    ohneSchatten(teil(new THREE.TorusGeometry(r * 0.985, r * 0.05, 8, 40), sickeM, eltern, 0, 0.082 * s, 0)).rotation.x = Math.PI / 2;
    ohneSchatten(teil(new THREE.TorusGeometry(r * 1.11, r * 0.035, 6, 40), ringM, eltern, 0, 0.055 * s, 0)).rotation.x = Math.PI / 2;
    return { membran, s };
  };

  // ── Brust: Subwoofer, 9 cm vor dem Körper ──
  const brust = gruppe(R, 0, 0.08, RUMPF_R + HAUT_RUMPF + 0.013);
  brust.rotation.x = Math.PI / 2; // (lokal +y schaut nach vorn)
  const woofer = lautsprecher(brust, 0.2, 0.2);
  // Schallringe: fliegen auf den Schlag nach vorn und werden weit (ein Zeichenaufruf für alle)
  const RINGE = 5;
  const schallGeo = new THREE.TorusGeometry(1, 0.035, 6, 48);
  geos.add(schallGeo);
  const schallM = licht("#ffffff", additiv);
  const schall = new THREE.InstancedMesh(schallGeo, schallM, RINGE);
  schall.frustumCulled = false;
  schall.castShadow = false;
  const schwarz = new THREE.Color(0, 0, 0);
  for (let i = 0; i < RINGE; i += 1) {
    schall.setMatrixAt(i, _m.makeScale(0, 0, 0));
    schall.setColorAt(i, schwarz);
  }
  R.add(schall);
  dinge.push(schall);
  const ringe = Array.from({ length: RINGE }, () => ({ t0: -99, hell: 1 }));
  const RING_VON = new THREE.Color(PINK);
  const RING_BIS = new THREE.Color(TUERKIS);
  const ringFarbe = new THREE.Color();
  let naechsterRing = 0;

  // ── Schultern: Kuppeln mit je einem Lautsprecher, schräg nach außen oben ──
  const kuppelM = chrom({ platten: 4, band: 0.12, side: THREE.DoubleSide }); // (von unten sieht man in die Kuppel)
  const schulterBoxen = [-1, 1].map((sx) => {
    const sg = gruppe(R, sx * 0.34, 0.26, 0);
    sg.rotation.z = -sx * 0.6;
    teil(new THREE.SphereGeometry(0.2, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), kuppelM, sg);
    const lg = gruppe(sg, 0, 0.205, 0);
    return { lg, ...lautsprecher(lg, 0.085, 0.09) };
  });

  // ── Arme und Beine: Chromrohre, folgen dem Skelett jedes Bild ──
  const glieder = [];
  if (innen) {
    for (const seite of [0, 1]) {
      for (const bein of [false, true]) {
        const m = chrom({ rohr: bein ? [0.11, 0.72] : [0.09, 0.78], platten: 3, band: 0.22 });
        const s = gliedStueck(av, { seite, bein, ab: 0, bis: 1, dick: bein ? (t) => 1.14 + 0.06 * Math.sin(t * Math.PI) : (t) => 1.12 + 0.1 * Math.sin(t * Math.PI), material: m });
        innen.add(s.mesh);
        dinge.push(s.mesh);
        geos.add(s.mesh.geometry);
        glieder.push(s);
      }
    }
  }

  // ── Handschuhe: Chromkugel mit Lichtring um die Mitte und einem Punkt auf dem Handrücken ──
  const handM = chrom({ naht: 0 });
  const handRing = new THREE.TorusGeometry(HAND_R * 0.985, 0.016, 6, 32);
  handRing.rotateX(Math.PI / 2);
  geos.add(handRing);
  const punktM = licht(PINK);
  for (const hand of hands) {
    if (!hand) continue;
    const hg = gruppe(hand);
    teil(new THREE.SphereGeometry(HAND_R, 20, 14), handM, hg);
    ohneSchatten(teil(handRing, ringM, hg));
    ohneSchatten(teil(new THREE.SphereGeometry(0.026, 10, 8), punktM, hg, 0, HAND_R * 0.55, HAND_R * 0.82));
  }

  // ── Stiefel: Chromhülle und ein Lichtring um die Sohle; folgen Lage und Drehung des Fußes (wie die Schuhe) ──
  const stiefelM = chrom({ platten: 4, band: 0.5 });
  const sohleGeo = new THREE.TorusGeometry(1, 0.06, 6, 36);
  sohleGeo.rotateX(Math.PI / 2);
  geos.add(sohleGeo);
  const sohleM = licht(PINK);
  const fuesse = innen && av.fuesse ? av.fuesse.map((fuss) => {
    const g = new THREE.Group();
    innen.add(g);
    dinge.push(g);
    const fx = fuss.scale.x;
    const fy = fuss.scale.y;
    const fz = fuss.scale.z;
    // (Maße in der Form, nicht als Skalierung: das Programm misst die Fugen in Metern)
    teil(new THREE.SphereGeometry(1, 22, 14).scale(fx * 1.12, fy * 1.15, fz * 1.08), stiefelM, g);
    ohneSchatten(teil(sohleGeo, sohleM, g, 0, -fy * 0.55, 0)).scale.set(fx, 0.2, fz);
    return { g, fuss };
  }) : [];

  // ── Rücken: das Gerät, zwei Düsen mit Schub ──
  const RY = 0.1;
  const ruecken = gruppe(R, 0, RY, -(koerperZ(RY) + HAUT_RUMPF) - 0.06);
  teil(new THREE.SphereGeometry(1, 28, 18).scale(0.3, 0.34, 0.14), chrom({ platten: 6, band: 0.17 }), ruecken);
  const duesenGeo = new THREE.CylinderGeometry(0.045, 0.07, 0.14, 18, 1, true);
  geos.add(duesenGeo);
  const schubGeo = new THREE.PlaneGeometry(0.17, 0.5);
  schubGeo.translate(0, -0.25, 0);
  geos.add(schubGeo);
  const schub = [];
  for (const sx of [-1, 1]) {
    ohneSchatten(teil(duesenGeo, korbM, ruecken, sx * 0.12, -0.35, -0.03));
    const sg = gruppe(ruecken, sx * 0.12, -0.42, -0.03);
    sg.rotation.x = 0.25; // (etwas nach hinten)
    const m = programm(FLAECHE_VERT, SCHUB_FRAG, { uSchub: { value: 0.3 }, uSaat: { value: sx * 5.3 } }, { ...additiv, side: THREE.DoubleSide });
    for (const dreh of [0, Math.PI / 2]) {
      const f = new THREE.Mesh(schubGeo, m);
      f.rotation.y = dreh;
      f.castShadow = false;
      sg.add(f);
    }
    schub.push({ sg, m });
  }

  // ── Flügel: zwei Fächer aus Equalizer-Balken aus Licht (ein Zeichenaufruf). Innen die Bässe, außen die Höhen. ──
  const JE = 9;
  const eqGeo = new THREE.BoxGeometry(1, 1, 1);
  eqGeo.translate(0, 0.5, 0);
  const pegelAttr = new THREE.InstancedBufferAttribute(new Float32Array(JE * 2), 1);
  const spitzeAttr = new THREE.InstancedBufferAttribute(new Float32Array(JE * 2), 1);
  eqGeo.setAttribute("aPegel", pegelAttr);
  eqGeo.setAttribute("aSpitze", spitzeAttr);
  geos.add(eqGeo);
  const eqM = programm(EQ_VERT, EQ_FRAG, {}, additiv);
  const eq = new THREE.InstancedMesh(eqGeo, eqM, JE * 2);
  eq.frustumCulled = false;
  eq.castShadow = false;
  ruecken.add(eq);
  dinge.push(eq);
  const balken = Array.from({ length: JE * 2 }, (_, k) => ({ sx: k < JE ? -1 : 1, i: k % JE, pegel: 0.1, spitze: 0.1, halten: 0 }));
  const setzeFluegel = (falten) => {
    for (let k = 0; k < balken.length; k += 1) {
      const { sx, i } = balken[k];
      const w = (0.42 + i * 0.145) * (1 - 0.8 * falten);
      const lang = (1.18 - 0.025 * i) * (1 - 0.5 * falten);
      // Drehpunkt oben seitlich am Gerät; der Fächer ist nach hinten gekippt; jeder Balken ein Stück weiter hinten
      _e.set(-0.18, 0, -sx * w, "XYZ");
      _q.setFromEuler(_e);
      _v.set(0, 0.12, 0).applyQuaternion(_q).add(_s.set(sx * 0.17, 0.16, -0.05 - i * 0.006));
      _m.compose(_v, _q, _s.set(0.075, lang, 0.028));
      eq.setMatrixAt(k, _m);
    }
    eq.instanceMatrix.needsUpdate = true;
  };
  setzeFluegel(0);

  // ── Boden: Spektrumkreis unter dem tieferen Fuß ──
  const bodenM = programm(BODEN_VERT, BODEN_FRAG, { uWelle: { value: 9 }, uWelleHell: { value: 1 }, uSicht: { value: 1 } }, { ...additiv, side: THREE.DoubleSide });
  const bodenGeo = new THREE.CircleGeometry(BODEN_R, 64);
  bodenGeo.rotateX(-Math.PI / 2);
  geos.add(bodenGeo);
  const boden = new THREE.Mesh(bodenGeo, bodenM);
  boden.castShadow = false;
  boden.renderOrder = 2;
  if (innen) {
    innen.add(boden);
    dinge.push(boden);
  }

  // ── Lichtpixel aus den Schulterboxen: hängen im Raum (an der Wurzel der Szene), nicht an der Figur ──
  const N = 64;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const pixGeo = new THREE.BufferGeometry();
  pixGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  pixGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geos.add(pixGeo);
  // (ohne Bild: eckige Punkte — Pixel)
  const pixM = new THREE.PointsMaterial({ size: 0.045, vertexColors: true, ...additiv, toneMapped: false, sizeAttenuation: true });
  mats.add(pixM);
  const pixel = new THREE.Points(pixGeo, pixM);
  pixel.frustumCulled = false;
  dinge.push(pixel);
  const PIX_FARBEN = [TUERKIS, PINK, 0xffffff, TUERKIS].map((c) => new THREE.Color(c));
  const korn = Array.from({ length: N }, (_, i) => ({ t0: -99, leben: 1, v: new THREE.Vector3(), farbe: PIX_FARBEN[i % PIX_FARBEN.length] }));
  let naechstesKorn = 0;
  const ort = new THREE.Vector3();
  const richtung = new THREE.Vector3();

  // Blob unsichtbar machen, was die Hüllen nicht ganz decken (Gesicht, Accessoire); Hut, Outfit, Augen macht baueTeile
  const weg2 = [av.gesichtExtra, av.zubehoer].filter((o) => o && o.visible);
  for (const o of weg2) o.visible = false;
  nachher.push(() => {
    for (const o of weg2) o.visible = true;
  });

  let vorKick = 0;
  let letzterSchlag = -99;
  let welleAb = -99;
  let welleHell = 1;
  let falten = 0;
  let modus = 0;
  let lidZu = 2.5;
  let blick = 0;
  let blickZiel = 0;
  let blickWechsel = 1.5;
  let bilder = 0;
  laeufe.push((time, dt, ctx) => {
    const kick = ctx.kick || 0;
    U.uZeit.value = time;
    U.uKick.value = kick;
    const schlag = kick > 0.55 && vorKick <= 0.55;
    vorKick = kick;
    if (schlag) letzterSchlag = time;
    const musik = time - letzterSchlag < 2;
    for (const s of glieder) s.setze();
    for (const { g, fuss } of fuesse) {
      g.position.copy(fuss.position);
      g.quaternion.copy(fuss.quaternion);
      g.visible = fuss.visible !== false;
    }
    falten += (((av.sitzGewicht || 0) > 0.4 ? 1 : 0) - falten) * Math.min(1, dt * 3);

    // Visier: blinzeln, umherschauen; tanzt er zur Musik, wird es zum Equalizer (alle 12 s kurz wieder die Augen)
    lidZu -= dt;
    if (lidZu < -0.16) lidZu = 2.2 + Math.random() * 3;
    visierM.uniforms.uLid.value = lidZu < 0 ? Math.abs(lidZu + 0.08) / 0.08 : 1;
    blickWechsel -= dt;
    if (blickWechsel < 0) {
      blickWechsel = 1.2 + Math.random() * 2.4;
      blickZiel = Math.random() < 0.4 ? 0 : (Math.random() - 0.5) * 2;
    }
    blick += (blickZiel - blick) * Math.min(1, dt * 9);
    visierM.uniforms.uBlick.value = blick;
    modus += ((musik && ctx.tanzt && time % 12 < 9.5 ? 1 : 0) - modus) * Math.min(1, dt * 6);
    visierM.uniforms.uModus.value = modus;
    mundM.color.set(PINK).multiplyScalar(0.55 + 0.45 * Math.abs(Math.sin(time * 5.3)) * (musik ? 1 : 0.3) + kick * 0.6);

    // Lautsprecher pumpen
    woofer.membran.position.y = kick * 0.035 * woofer.s;
    for (const b of schulterBoxen) b.membran.position.y = kick * 0.035 * b.s;
    kappeM.color.set(PINK).multiplyScalar(0.7 + kick * 0.8);
    ringM.color.set(TUERKIS).multiplyScalar(0.75 + 0.25 * Math.sin(time * 2.2) + kick * 0.5);

    // Hologramm: schwebt, dreht sich
    holo.position.y = 0.8 + Math.sin(time * 1.5) * 0.02;
    holo.rotation.y = time * 0.7;

    // Schallringe: auf den Schlag einer; ohne Musik alle 2,4 s ein ruhiger (Bereitschaft)
    const ruhig = !musik && time - ringe[(naechsterRing + RINGE - 1) % RINGE].t0 > 2.4;
    if (schlag || ruhig) {
      ringe[naechsterRing] = { t0: time, hell: schlag ? 1 : 0.35 };
      naechsterRing = (naechsterRing + 1) % RINGE;
    }
    for (let i = 0; i < RINGE; i += 1) {
      const a = time - ringe[i].t0;
      if (a < 0 || a > 0.6) {
        schall.setMatrixAt(i, _m.makeScale(0, 0, 0));
        continue;
      }
      const r = 0.22 + a * 0.85;
      _m.makeScale(r, r, r).setPosition(0, 0.08, RUMPF_R + 0.11 + a * 1.3);
      schall.setMatrixAt(i, _m);
      const hell = (1 - a / 0.6) ** 2 * ringe[i].hell * (1 - falten) * 0.8;
      schall.setColorAt(i, ringFarbe.copy(RING_VON).lerp(RING_BIS, a / 0.6).multiplyScalar(hell));
    }
    schall.instanceMatrix.needsUpdate = true;
    schall.instanceColor.needsUpdate = true;

    // Düsen: Schub beim Gehen stärker, im Sitzen aus
    for (const { m } of schub) m.uniforms.uSchub.value += (((ctx.geht ? 1 : 0.3) + kick * 0.3) * (1 - falten) - m.uniforms.uSchub.value) * Math.min(1, dt * 5);

    // Equalizer-Flügel: schnell hinauf, langsam hinab; Spitzenwert hält kurz und sinkt
    setzeFluegel(falten);
    for (let k = 0; k < balken.length; k += 1) {
      const b = balken[k];
      const f = b.i / (JE - 1);
      const ziel = musik
        ? 0.28 + kick * (0.7 - 0.45 * f) + 0.32 * (0.5 + 0.5 * Math.sin(time * (4 + f * 9) + b.i * 1.9 + (b.sx > 0 ? 0.7 : 0))) ** 2 * (0.4 + 0.6 * f) + (ctx.tanzt ? 0.08 : 0)
        : 0.2 + 0.08 * Math.sin(time * 1.3 + b.i * 0.7);
      const z = Math.min(1, ziel * (1 - falten * 0.8));
      b.pegel = z > b.pegel ? b.pegel + (z - b.pegel) * Math.min(1, dt * 25) : Math.max(z, b.pegel - dt * 1.6);
      if (b.pegel >= b.spitze) {
        b.spitze = b.pegel;
        b.halten = 0.35;
      } else if ((b.halten -= dt) < 0) b.spitze = Math.max(b.pegel, b.spitze - dt * 0.5);
      pegelAttr.array[k] = b.pegel;
      spitzeAttr.array[k] = b.spitze;
    }
    pegelAttr.needsUpdate = true;
    spitzeAttr.needsUpdate = true;

    // Boden: unter dem tieferen Fuß; Druckwelle auf den Schlag (ohne Musik ein ruhiger Puls); im Sitzen weg
    if (fuesse.length) boden.position.y = Math.min(...fuesse.map(({ fuss }) => fuss.position.y - fuss.scale.y)) + 0.03;
    if (schlag || ruhig) {
      welleAb = time;
      welleHell = schlag ? 1 : 0.4;
    }
    bodenM.uniforms.uWelle.value = time - welleAb;
    bodenM.uniforms.uWelleHell.value = welleHell;
    const sicht = 1 - Math.min(1, (av.sitzGewicht || 0) * 1.5);
    bodenM.uniforms.uSicht.value = sicht;
    boden.visible = sicht > 0.02;

    // Lichtpixel an die Wurzel hängen und mit der Figur ein- und ausblenden
    let wurzel = R;
    let zuSehen = true;
    for (let o = R; o; o = o.parent) {
      if (!o.visible) zuSehen = false;
      wurzel = o;
    }
    if (wurzel.isScene && pixel.parent !== wurzel) wurzel.add(pixel);
    pixel.visible = zuSehen && pixel.parent === wurzel;
    if (!pixel.visible) return;
    bilder += 1;
    const e = R.matrixWorld.elements;
    const skala = Math.hypot(e[4], e[5], e[6]) || 1;
    // auf den Schlag aus jeder Schulterbox ein Schwall (erst ab dem dritten Bild: vorher steht die Figur im Ursprung)
    if (schlag && bilder > 2 && falten < 0.5) {
      for (const b of schulterBoxen) {
        b.lg.getWorldPosition(ort);
        richtung.set(0, 1, 0).transformDirection(b.lg.matrixWorld);
        for (let n = 0; n < 6; n += 1) {
          const i = naechstesKorn;
          naechstesKorn = (naechstesKorn + 1) % N;
          const kk = korn[i];
          pos.set([ort.x, ort.y, ort.z], i * 3);
          kk.v.copy(richtung).multiplyScalar(1.3 + Math.random() * 0.9).add(_v.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).multiplyScalar(0.9)).multiplyScalar(skala);
          kk.t0 = time;
          kk.leben = 0.7 + Math.random() * 0.5;
        }
      }
    }
    for (let i = 0; i < N; i += 1) {
      const kk = korn[i];
      const alter = time - kk.t0;
      const o = i * 3;
      if (alter < 0 || alter > kk.leben) {
        col[o] = col[o + 1] = col[o + 2] = 0;
        continue;
      }
      kk.v.y -= 3.2 * skala * dt;
      pos[o] += kk.v.x * dt;
      pos[o + 1] += kk.v.y * dt;
      pos[o + 2] += kk.v.z * dt;
      const hell = (1 - alter / kk.leben) * (0.7 + 0.3 * Math.sin(time * 17 + i));
      col[o] = kk.farbe.r * hell;
      col[o + 1] = kk.farbe.g * hell;
      col[o + 2] = kk.farbe.b * hell;
    }
    pixGeo.attributes.position.needsUpdate = true;
    pixGeo.attributes.color.needsUpdate = true;
  });

  return { ohneHut: true, ohneOutfit: true, ohneAugen: true };
}
