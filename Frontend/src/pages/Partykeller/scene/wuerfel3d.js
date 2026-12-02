// scene/wuerfel3d.js — der Illusionswürfel im Saal (Runde 61, 2.12.2026; Ablauf und Maße: ../wuerfel.js, die Welten:
// ./wuerfelWelten.js). Vier Wände fahren rund um Tanzfläche und DJ-Bühne aus dem Boden, zwei Deckenhälften schieben
// sich darüber zusammen. Solange nichts läuft, ist von alldem nichts im Saal (alles unsichtbar, kein Zeichenaufruf).
//
// Innen: Wände, Decke und eine Fläche über dem Boden tragen denselben Welt-Shader — der Blick geht „durch“ sie hindurch.
// Außen: dieselbe Welt als grobes Leuchtpunkt-Gitter, gedimmt, darüber ein Band mit dem Namen der Welt.
// Im Würfel ziehen echte Dinge umher (Fische, Felsbrocken, Vögel, Lichtsplitter) und Schwebeteilchen; sie werden aus der
// Welt beleuchtet (eigener kleiner Shader), nicht von den Lampen des Saals.
//
// Wände und Decke wachsen per Skalierung aus ihrer Kante (die Shader rechnen mit Weltkoordinaten, da verzerrt nichts) —
// so braucht es keinen Schacht unter dem Boden und nichts ragt in Untergeschoss oder Dach.
import * as THREE from "three";
import { WELTEN, WUERFEL, zufall } from "../wuerfel.js";
import { DING_FRAGMENT, DING_VERTEX, STAUB_FRAGMENT, STAUB_VERTEX, WELT_VERTEX, weltFragment } from "./wuerfelWelten.js";

const WAND_HOCH = WUERFEL.hoch + 0.35; // die Wände stehen ein Stück über die Decke hinaus
const DECKE_DICK = 0.2;
/** So hoch über dem Saalboden liegt die Bild-Fläche des Bodens (über Podest und Leuchtkacheln der Tanzfläche). */
export const WUERFEL_BODEN = 0.2;
/** So hoch schwebt man im dichten Würfel über dem Boden (Mittel und Auf-und-ab in Metern). */
export const SCHWEBEN = { hoch: 0.42, wiegen: 0.14 };
/** Sprung im Würfel: langsam hinauf und wieder herunter (Scheitel 3 m, dreieinhalb Sekunden in der Luft). */
export const WUERFEL_SPRUNG = { v: 3.4, g: 1.9 };

// je Welt: Licht für die Dinge, was umherzieht, und die Schwebeteilchen
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const F = (r, g, b) => new THREE.Color(r, g, b);
const WELT_DINGE = [
  { art: "fisch", sonne: V3(0.2, 1, 0.1), licht: F(1, 1, 0.95), schatten: F(0.12, 0.3, 0.36), nebel: F(0, 0.15, 0.25), dichte: 0.055, wackel: 0.11, staub: { zug: V3(0.05, 0.55, 0), gross: 0.1, ring: 1, farbe: F(0.55, 0.85, 0.9), taumel: 0.22, flimmer: 0, anteil: 0.6 } },
  { art: "fels", sonne: V3(0.62, 0.3, -0.72), licht: F(1, 0.95, 0.85), schatten: F(0.02, 0.02, 0.045), nebel: F(0, 0, 0), dichte: 0, staub: { zug: V3(0, 0, 1.1), gross: 0.035, ring: 0, farbe: F(0.8, 0.85, 1), taumel: 0, flimmer: 0.5, anteil: 1 } },
  { art: "vogel", sonne: V3(-0.18, 0.3, -1), licht: F(1, 0.78, 0.58), schatten: F(0.2, 0.15, 0.3), nebel: F(0.95, 0.56, 0.36), dichte: 0.018, schlag: 0.55, staub: null },
  { art: "splitter", sonne: V3(0, 1, 0), licht: F(0, 0, 0), schatten: F(0, 0, 0), nebel: F(0, 0, 0), dichte: 0, selbst: 1, staub: { zug: V3(0, 0, 8), gross: 0.05, ring: 0, farbe: null, taumel: 0, flimmer: 0.3, anteil: 1 } },
  { art: "fels", sonne: V3(0, -1, 0), licht: F(0.5, 0.16, 0.05), schatten: F(0.05, 0.035, 0.03), nebel: F(0.115, 0.022, 0.006), dichte: 0.03, glut: F(0.95, 0.26, 0.03), staub: { zug: V3(0.08, 0.7, 0), gross: 0.06, ring: 0, farbe: F(1, 0.42, 0.08), taumel: 0.35, flimmer: 0.7, anteil: 1 } },
];

/** Fisch: Leib (flach gedrückte Kugel), Schwanzflosse, Rückenflosse — schaut nach +z. Ein Stück, eigene Eckpunkte. */
function fischGeo() {
  const pos = [];
  const leib = new THREE.SphereGeometry(0.5, 10, 7);
  leib.scale(0.2, 0.36, 1);
  const nimm = (g) => {
    const n = g.index ? g.toNonIndexed() : g;
    pos.push(...n.attributes.position.array);
    g.dispose();
    if (n !== g) n.dispose();
  };
  nimm(leib);
  // Flossen als flache Dreiecke (von beiden Seiten zu sehen: Material ist doppelseitig)
  pos.push(0, 0, -0.42, 0, 0.3, -0.82, 0, -0.3, -0.82); // Schwanz
  pos.push(0, 0.16, 0.12, 0, 0.36, -0.14, 0, 0.14, -0.22); // Rücken
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
/** Felsbrocken: ein Ikosaeder, jede Ecke nach festem Zufall verschoben (kantig, ohne Risse). */
function felsGeo() {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const k = 0.72 + 0.5 * zufall(Math.round(x * 31) + Math.round(y * 57) * 3.1 + Math.round(z * 91) * 7.7);
    p.setXYZ(i, x * k, y * k * 0.8, z * k);
  }
  g.computeVertexNormals();
  return g;
}
/** Vogel: schmaler Leib und zwei Flügel (die Spitzen schlagen im Shader) — schaut nach +z. */
function vogelGeo() {
  const pos = [];
  // Flügel: je zwei Dreiecke vom Leib zur Spitze
  for (const s of [-1, 1]) pos.push(0, 0, 0.16, s * 0.55, 0, 0.05, 0, 0, -0.14, s * 0.55, 0, 0.05, s * 1.05, 0, -0.16, 0, 0, -0.14);
  // Leib: flache Raute mit Kiel
  pos.push(0, 0.05, 0.42, 0.07, 0, 0, -0.07, 0, 0, 0, 0.05, -0.4, -0.07, 0, 0, 0.07, 0, 0, 0, -0.05, 0.42, -0.07, 0, 0, 0.07, 0, 0, 0, -0.05, -0.4, 0.07, 0, 0, -0.07, 0, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Baut den Würfel. eltern: Szene; low: Sparmodus (weniger Dinge, einfachere Welt).
 * → { gruppe, update, vorbereiten, dispose, … }
 */
export function baueWuerfel({ eltern, low = false }) {
  const W = WUERFEL;
  const D = W.dick;
  const gruppe = new THREE.Group();
  gruppe.name = "illusionswuerfel";
  gruppe.visible = false;
  eltern.add(gruppe);
  const weg = []; // Geometrien, Materialien, Texturen zum Abräumen

  // ── Bildschirme ──
  const gemeinsam = {
    uZeit: { value: 0 },
    uHell: { value: 0 },
    uWelt: { value: 0 },
    uWeltVor: { value: 0 },
    uMix: { value: 1 },
    uKick: { value: 0 },
    uBass: { value: 0 },
    uRuhig: { value: 0 },
    uFahrt: { value: 0 },
    uMitte: { value: new THREE.Vector3((W.x0 + W.x1) / 2, 2.4, (W.z0 + W.z1) / 2) },
    uA: { value: new THREE.Color("#ff3f9e") },
    uB: { value: new THREE.Color("#19d3c5") },
  };
  const schirmMat = (aussen, extra = {}) => {
    const m = new THREE.ShaderMaterial({ uniforms: { ...gemeinsam, uAussen: { value: aussen }, uDecken: { value: 1 } }, vertexShader: WELT_VERTEX, fragmentShader: weltFragment(low), ...extra });
    weg.push(m);
    return m;
  };
  const innen = schirmMat(0);
  const aussen = schirmMat(1);
  // (der Boden blendet mit der Welt ein — vorher sieht man die Tanzfläche)
  const bodenMat = schirmMat(0, { transparent: true, depthWrite: false });
  const kante = new THREE.MeshBasicMaterial({ color: "#0a0b10" });
  weg.push(kante);
  const flaeche = (b, h, mat, eltern2) => {
    const g = new THREE.PlaneGeometry(b, h);
    weg.push(g);
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false; // (skaliert und von innen gesehen: die Hüllkugel hilft hier nichts)
    eltern2.add(m);
    return m;
  };
  const LX = W.x1 - W.x0;
  const LZ = W.z1 - W.z0;
  const MX = (W.x0 + W.x1) / 2;
  const MZ = (W.z0 + W.z1) / 2;
  const waende = new THREE.Group();
  gruppe.add(waende);
  // Seitenwände (laufen über die Ecken hinweg), vorn und hinten dazwischen
  for (const s of [-1, 1]) {
    const x = s < 0 ? W.x0 : W.x1;
    flaeche(LZ, WAND_HOCH, innen, waende).position.set(x, WAND_HOCH / 2, MZ);
    waende.children.at(-1).rotation.y = -s * (Math.PI / 2);
    const a = flaeche(LZ + 2 * D, WAND_HOCH, aussen, waende);
    a.position.set(x + s * D, WAND_HOCH / 2, MZ);
    a.rotation.y = s * (Math.PI / 2);
    const oben = flaeche(D, LZ + 2 * D, kante, waende);
    oben.position.set(x + (s * D) / 2, WAND_HOCH, MZ);
    oben.rotation.x = -Math.PI / 2;
    // Stirnseiten der Wand (vorn zum Saal, hinten zur LED-Wand)
    const vorn = flaeche(D, WAND_HOCH, kante, waende);
    vorn.position.set(x + (s * D) / 2, WAND_HOCH / 2, W.z1 + D);
    const hinten = flaeche(D, WAND_HOCH, kante, waende);
    hinten.position.set(x + (s * D) / 2, WAND_HOCH / 2, W.z0 - D);
    hinten.rotation.y = Math.PI;
  }
  const vornInnen = flaeche(LX, WAND_HOCH, innen, waende);
  vornInnen.position.set(MX, WAND_HOCH / 2, W.z1);
  vornInnen.rotation.y = Math.PI;
  flaeche(LX, WAND_HOCH, aussen, waende).position.set(MX, WAND_HOCH / 2, W.z1 + D);
  flaeche(LX, WAND_HOCH, innen, waende).position.set(MX, WAND_HOCH / 2, W.z0);
  const hintenAussen = flaeche(LX, WAND_HOCH, kante, waende);
  hintenAussen.position.set(MX, WAND_HOCH / 2, W.z0 - D);
  hintenAussen.rotation.y = Math.PI;
  for (const z of [W.z1 + D / 2, W.z0 - D / 2]) {
    const oben = flaeche(LX, D, kante, waende);
    oben.position.set(MX, WAND_HOCH, z);
    oben.rotation.x = -Math.PI / 2;
  }
  // Decke: zwei Hälften, die von den Seitenwänden zur Mitte wachsen
  const decken = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s < 0 ? W.x0 : W.x1, W.hoch, MZ);
    gruppe.add(g);
    const unten = flaeche(LX / 2, LZ, innen, g);
    unten.position.x = (-s * LX) / 4;
    unten.rotation.x = Math.PI / 2;
    const oben = flaeche(LX / 2, LZ, kante, g);
    oben.position.set((-s * LX) / 4, DECKE_DICK, 0);
    oben.rotation.x = -Math.PI / 2;
    // die Kante, die zur Mitte fährt
    const stirn = flaeche(LZ, DECKE_DICK, kante, g);
    stirn.position.set((-s * LX) / 2, DECKE_DICK / 2, 0);
    stirn.rotation.y = -s * (Math.PI / 2);
    return g;
  });
  const boden = flaeche(LX, LZ, bodenMat, gruppe);
  boden.position.set(MX, WUERFEL_BODEN, MZ);
  boden.rotation.x = -Math.PI / 2;
  boden.renderOrder = -2; // (vor allem anderen Durchsichtigen: Bodennebel, Schatten-Scheiben und Lichtkegel liegen darüber)

  // ── Band außen: der Name der Welt (vorn und an beiden Seiten, ein Stück unter der Oberkante) ──
  const bandCv = document.createElement("canvas");
  bandCv.width = 1024;
  bandCv.height = 128;
  const bandTex = new THREE.CanvasTexture(bandCv);
  bandTex.colorSpace = THREE.SRGBColorSpace;
  const bandMat = new THREE.MeshBasicMaterial({ map: bandTex, toneMapped: false });
  weg.push(bandTex, bandMat);
  const baender = new THREE.Group();
  gruppe.add(baender);
  const BAND = { b: 8.8, h: 1.1, y: WAND_HOCH - 1.0, vor: 0.03 };
  const bandV = flaeche(BAND.b, BAND.h, bandMat, baender);
  bandV.position.set(MX, BAND.y, W.z1 + D + BAND.vor);
  for (const s of [-1, 1]) {
    const b = flaeche(BAND.b, BAND.h, bandMat, baender);
    b.position.set((s < 0 ? W.x0 : W.x1) + s * (D + BAND.vor), BAND.y, MZ + 2.5);
    b.rotation.y = s * (Math.PI / 2);
  }
  let bandWelt = -1;
  function bandMalen(nr) {
    if (nr === bandWelt) return;
    bandWelt = nr;
    const c = bandCv.getContext("2d");
    const w = WELTEN[nr] || WELTEN[0];
    c.fillStyle = "#07080d";
    c.fillRect(0, 0, 1024, 128);
    c.fillStyle = w.farbe;
    c.fillRect(0, 0, 1024, 6);
    c.fillRect(0, 122, 1024, 6);
    c.font = "700 74px Gabarito, 'DM Sans', sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(w.name.toUpperCase(), 512, 68);
    bandTex.needsUpdate = true;
  }
  bandMalen(0);

  // ── Dinge im Würfel ──
  const dingMat = (extra = {}) => {
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uZeit: gemeinsam.uZeit,
        uWackel: { value: 0 },
        uSchlag: { value: 0 },
        uSonne: { value: new THREE.Vector3(0, 1, 0) },
        uLicht: { value: new THREE.Color(1, 1, 1) },
        uSchatten: { value: new THREE.Color(0.1, 0.1, 0.1) },
        uNebel: { value: new THREE.Color(0, 0, 0) },
        uGlut: { value: new THREE.Color(0, 0, 0) },
        uSicht: { value: 0 },
        uNebelDichte: { value: 0 },
        uSelbst: { value: 0 },
      },
      vertexShader: DING_VERTEX,
      fragmentShader: DING_FRAGMENT,
      transparent: true,
      ...extra,
    });
    weg.push(m);
    return m;
  };
  const ZAHL = { fisch: low ? 28 : 64, fels: low ? 12 : 24, vogel: low ? 12 : 22, splitter: low ? 24 : 54 };
  const GEO = { fisch: fischGeo(), fels: felsGeo(), vogel: vogelGeo(), splitter: new THREE.BoxGeometry(0.035, 0.035, 1) };
  const dinge = {};
  const tmpF = new THREE.Color();
  for (const art of Object.keys(GEO)) {
    const geo = GEO[art];
    weg.push(geo);
    const n = ZAHL[art];
    const phasen = new Float32Array(n);
    for (let i = 0; i < n; i += 1) phasen[i] = zufall(i * 3.7 + art.length);
    geo.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phasen, 1));
    const mesh = new THREE.InstancedMesh(geo, dingMat({ side: art === "splitter" || art === "fels" ? THREE.FrontSide : THREE.DoubleSide }), n);
    mesh.frustumCulled = false;
    mesh.visible = false;
    for (let i = 0; i < n; i += 1) mesh.setColorAt(i, tmpF.set("#888888"));
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    gruppe.add(mesh);
    dinge[art] = mesh;
  }
  // feste Farben: Fische in vier Schwärmen, Vögel hell und dunkel
  const FISCH_FARBEN = ["#ff8a2a", "#ffd23f", "#9fd8ff", "#19d3c5", "#ff5f8f", "#e9eef5"];
  const SCHWARM = low ? 4 : 6;
  for (let i = 0; i < ZAHL.fisch; i += 1) dinge.fisch.setColorAt(i, tmpF.set(FISCH_FARBEN[i % SCHWARM % FISCH_FARBEN.length]).offsetHSL(0, 0, (zufall(i * 9.1) - 0.5) * 0.12));
  for (let i = 0; i < ZAHL.vogel; i += 1) dinge.vogel.setColorAt(i, tmpF.set(i % 5 === 0 ? "#3a3340" : "#f4ece4"));
  dinge.fisch.instanceColor.needsUpdate = true;
  dinge.vogel.instanceColor.needsUpdate = true;

  // Schwebeteilchen
  const STAUB = low ? 130 : 360;
  const staubGeo = new THREE.BufferGeometry();
  const start = new Float32Array(STAUB * 3);
  const zuf = new Float32Array(STAUB);
  for (let i = 0; i < STAUB; i += 1) {
    start[i * 3] = zufall(i * 1.37 + 1);
    start[i * 3 + 1] = zufall(i * 2.11 + 2);
    start[i * 3 + 2] = zufall(i * 3.73 + 3);
    zuf[i] = i / STAUB;
  }
  staubGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(STAUB * 3), 3));
  staubGeo.setAttribute("aStart", new THREE.BufferAttribute(start, 3));
  staubGeo.setAttribute("aZufall", new THREE.BufferAttribute(zuf, 1));
  const RAND = 0.25;
  const staubMat = new THREE.ShaderMaterial({
    uniforms: {
      uZeit: gemeinsam.uZeit,
      uGroesse: { value: 0.1 },
      uTaumel: { value: 0 },
      uHoehe: { value: 800 },
      uZug: { value: new THREE.Vector3() },
      uMin: { value: new THREE.Vector3(W.x0 + RAND, WUERFEL_BODEN + 0.1, W.z0 + RAND) },
      uSpanne: { value: new THREE.Vector3(LX - 2 * RAND, W.hoch - WUERFEL_BODEN - 0.3, LZ - 2 * RAND) },
      uFarbe: { value: new THREE.Color() },
      uSicht: { value: 0 },
      uRing: { value: 0 },
      uFlimmer: { value: 0 },
    },
    vertexShader: STAUB_VERTEX,
    fragmentShader: STAUB_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const staub = new THREE.Points(staubGeo, staubMat);
  staub.frustumCulled = false;
  staub.visible = false;
  gruppe.add(staub);
  weg.push(staubGeo, staubMat);

  // ── Bewegung der Dinge (auf der Uhr der Szene; jeder Browser für sich — es sind Kulissen) ──
  const helfer = new THREE.Object3D();
  const ziel = new THREE.Vector3();
  const IN = { x0: W.x0 + 0.9, x1: W.x1 - 0.9, z0: W.z0 + 0.9, z1: W.z1 - 0.9, y0: 1.1, y1: W.hoch - 0.7 };
  const BX = (IN.x1 - IN.x0) / 2;
  const BZ = (IN.z1 - IN.z0) / 2;
  function bewegeFische(t) {
    const m = dinge.fisch;
    for (let i = 0; i < ZAHL.fisch; i += 1) {
      const s = i % SCHWARM;
      // jeder Schwarm zieht eine eigene Schleife durch den Raum, die Fische hintereinander mit etwas Abstand
      const tempo = 0.16 + 0.07 * zufall(s * 5.3 + 1);
      const dir = s % 2 ? -1 : 1;
      const lage = (th) => {
        const rx = BX * (0.55 + 0.4 * zufall(s * 2.9 + 3));
        const rz = BZ * (0.5 + 0.45 * zufall(s * 4.1 + 5));
        ziel.set(MX + Math.cos(th) * rx + Math.sin(th * 3 + s) * 0.5, 1.5 + (IN.y1 - 1.9) * (0.5 + 0.5 * Math.sin(th * 0.7 + s * 2.1)) * (0.45 + 0.55 * zufall(s * 7.7)) + (zufall(i * 3.3) - 0.5) * 0.9, MZ + Math.sin(th) * rz * Math.cos(th * 0.5 + s) + (zufall(i * 5.9) - 0.5) * 0.9);
      };
      const th = dir * (t * tempo + s * 1.7) - dir * Math.floor(i / SCHWARM) * 0.085 + zufall(i * 1.9) * 0.05;
      lage(th);
      helfer.position.copy(ziel);
      lage(th + dir * 0.03);
      helfer.lookAt(ziel);
      const gr = 0.3 + 0.24 * zufall(i * 6.1 + s);
      helfer.scale.setScalar(gr);
      helfer.updateMatrix();
      m.setMatrixAt(i, helfer.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }
  function bewegeFelsen(t, lavaWelt) {
    const m = dinge.fels;
    for (let i = 0; i < ZAHL.fels; i += 1) {
      const a = zufall(i * 2.3 + 1);
      const b = zufall(i * 4.7 + 2);
      const c = zufall(i * 8.9 + 3);
      // langsam auf einer weiten Schleife (im All quer durch den Raum, über der Lava vor allem auf und ab)
      const w = lavaWelt ? 0.02 : 0.06;
      helfer.position.set(MX + Math.sin(t * w * (0.6 + a) + a * 40) * BX * (0.35 + 0.6 * b), 3.1 + (IN.y1 - 3.3) * (0.5 + 0.5 * Math.sin(t * (lavaWelt ? 0.35 : 0.05) * (0.5 + c) + c * 30)), MZ + Math.cos(t * w * (0.5 + b) + b * 50) * BZ * (0.35 + 0.6 * a));
      helfer.rotation.set(t * (0.1 + 0.2 * a) + a * 6, t * (0.08 + 0.15 * b), c * 6);
      helfer.scale.setScalar(0.14 + 0.36 * c * c);
      helfer.updateMatrix();
      m.setMatrixAt(i, helfer.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }
  function bewegeVoegel(t) {
    const m = dinge.vogel;
    const halb = Math.ceil(ZAHL.vogel / 2);
    for (let i = 0; i < ZAHL.vogel; i += 1) {
      const zug = i < halb ? 0 : 1;
      const k = i - zug * halb;
      // Keil: der erste vorn, die anderen abwechselnd links und rechts dahinter
      const reihe = Math.ceil(k / 2);
      const seite = k % 2 ? 1 : -1;
      const dir = zug ? -1 : 1;
      const lage = (th) => {
        const r = (zug ? 4.2 : 5.4) + seite * reihe * 0.42;
        ziel.set(MX + Math.cos(th) * r * (BX / 6.7), (zug ? 4.4 : 5.0) + Math.sin(th * 2 + zug) * 0.5 - reihe * 0.06, MZ + Math.sin(th) * r * (BZ / 6.7));
      };
      const th = dir * (t * (zug ? 0.24 : 0.19) + zug * 2.4 - reihe * 0.075);
      lage(th);
      helfer.position.copy(ziel);
      lage(th + dir * 0.03);
      helfer.lookAt(ziel);
      helfer.scale.setScalar(0.55);
      helfer.updateMatrix();
      m.setMatrixAt(i, helfer.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }
  function bewegeSplitter(t) {
    const m = dinge.splitter;
    const lang = IN.z1 - IN.z0 + 6;
    for (let i = 0; i < ZAHL.splitter; i += 1) {
      const a = zufall(i * 3.1 + 1);
      const b = zufall(i * 5.3 + 2);
      const tempo = 9 + 14 * zufall(i * 7.9 + 3);
      const weg2 = (t * tempo + a * lang) % lang;
      const z = IN.z0 - 3 + weg2;
      // nur über Kopfhöhe und eher am Rand: sie rasen an einem vorbei, nicht durch einen hindurch
      const winkel = b * Math.PI * 2;
      const rad = 0.55 + 0.45 * a;
      const x = MX + Math.cos(winkel) * BX * rad;
      const y = 3.0 + (IN.y1 - 3.0) * (0.5 + 0.5 * Math.sin(winkel)) * rad;
      // an den Enden schrumpfen sie weg (kommen aus der Wand, tauchen in die Wand)
      const ende = Math.min(1, Math.max(0, (z - IN.z0 + 0.5) / 2.5), Math.max(0, (IN.z1 + 0.5 - z) / 2.5));
      helfer.position.set(x, y, z);
      helfer.rotation.set(0, 0, 0);
      helfer.scale.set(ende, ende, (1.6 + 2.6 * b) * ende + 0.001);
      helfer.updateMatrix();
      m.setMatrixAt(i, helfer.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }

  let weltDinge = -1; // welche Welt die Dinge gerade zeigen
  let staubAn = false;
  function stelleDinge(nr, a, b) {
    weltDinge = nr;
    const d = WELT_DINGE[nr];
    for (const [art, mesh] of Object.entries(dinge)) {
      mesh.visible = art === d.art;
      if (!mesh.visible) continue;
      const u = mesh.material.uniforms;
      u.uSonne.value.copy(d.sonne).normalize();
      u.uLicht.value.copy(d.licht);
      u.uSchatten.value.copy(d.schatten);
      u.uNebel.value.copy(d.nebel);
      u.uNebelDichte.value = d.dichte;
      u.uWackel.value = d.wackel || 0;
      u.uSchlag.value = d.schlag || 0;
      u.uSelbst.value = d.selbst || 0;
      u.uGlut.value.copy(d.glut || tmpF.set(0, 0, 0));
    }
    if (d.art === "fels") {
      // im All graubraun, über der Lava fast schwarzer Basalt
      for (let i = 0; i < ZAHL.fels; i += 1) dinge.fels.setColorAt(i, nr === 4 ? tmpF.setRGB(0.09, 0.07, 0.07) : tmpF.setHSL(0.07 + 0.05 * zufall(i * 3.3), 0.18, 0.3 + 0.22 * zufall(i * 5.1)));
      dinge.fels.instanceColor.needsUpdate = true;
    }
    if (d.art === "splitter") {
      for (let i = 0; i < ZAHL.splitter; i += 1) dinge.splitter.setColorAt(i, tmpF.copy(i % 2 ? a : b).multiplyScalar(0.9));
      dinge.splitter.instanceColor.needsUpdate = true;
    }
    const s = staubMat.uniforms;
    staubAn = !!d.staub;
    if (!d.staub) return; // (Wolkenmeer: keine Schwebeteilchen — als Leuchtpunkte sähen Wolkenfetzen wie Lichtkugeln aus)
    s.uZug.value.copy(d.staub.zug);
    s.uGroesse.value = d.staub.gross;
    s.uRing.value = d.staub.ring;
    s.uTaumel.value = d.staub.taumel;
    s.uFlimmer.value = d.staub.flimmer;
    if (d.staub.farbe) s.uFarbe.value.copy(d.staub.farbe);
    else s.uFarbe.value.copy(a).lerp(b, 0.5).multiplyScalar(0.8);
    staubGeo.setDrawRange(0, Math.max(8, Math.round(STAUB * d.staub.anteil)));
  }

  let renderer = null;
  const groesse = new THREE.Vector2();
  let fahrt = 0;
  let ruhig = 0;
  let zuletzt = null; // letzter Stand (für Abfragen von außen)

  /**
   * Jedes Bild. stand: ../wuerfel.js wuerfelJetzt() oder null. o: { a, b (Farben der Stimmung), kick, bass, daempfen,
   * camera }
   */
  function update(dt, time, stand, o = {}) {
    zuletzt = stand;
    if (!stand || stand.wand <= 0.0005) {
      gruppe.visible = false;
      return;
    }
    gruppe.visible = true;
    const ruhe = o.daempfen ? 0.6 : 1;
    waende.scale.y = Math.max(0.001, stand.wand);
    for (const g of decken) {
      g.visible = stand.decke > 0.001;
      g.scale.x = Math.max(0.001, stand.decke);
    }
    baender.visible = stand.wand > 0.995;
    const u = gemeinsam;
    u.uZeit.value = time;
    u.uHell.value = stand.hell;
    u.uWelt.value = stand.welt;
    u.uWeltVor.value = stand.weltVor;
    u.uMix.value = stand.mix;
    u.uKick.value = (o.kick || 0) * ruhe;
    u.uBass.value = o.bass || 0;
    // (Tempo und Helligkeit folgen einem langsam geglätteten Bass — auf jeden Schlag zu springen flackert bei schneller
    // Musik, siehe hallenWand.js Runde 56)
    ruhig += (Math.min(1.2, o.bass || 0) - ruhig) * (1 - Math.exp(-dt * 2.5));
    u.uRuhig.value = ruhig * ruhe;
    fahrt = (fahrt + dt * (16 + 14 * ruhig)) % 100000;
    u.uFahrt.value = fahrt;
    if (o.a) u.uA.value.copy(o.a);
    if (o.b) u.uB.value.copy(o.b);
    boden.visible = stand.hell > 0.003;
    bodenMat.uniforms.uDecken.value = stand.hell;
    bandMalen(stand.mix < 0.5 ? stand.weltVor : stand.welt);
    // Dinge: wechseln in der Mitte des Sprungs, blenden dabei aus und wieder ein
    const zeigt = stand.mix < 0.5 ? stand.weltVor : stand.welt;
    const sicht = stand.hell * (stand.mix < 1 ? Math.abs(stand.mix * 2 - 1) : 1);
    if (sicht <= 0.003) {
      for (const m of Object.values(dinge)) m.visible = false;
      staub.visible = false;
      weltDinge = -1;
      return;
    }
    if (zeigt !== weltDinge) stelleDinge(zeigt, u.uA.value, u.uB.value);
    const art = WELT_DINGE[zeigt].art;
    dinge[art].material.uniforms.uSicht.value = sicht;
    if (art === "fisch") bewegeFische(time);
    else if (art === "fels") bewegeFelsen(time, zeigt === 4);
    else if (art === "vogel") bewegeVoegel(time);
    else bewegeSplitter(time);
    staub.visible = staubAn;
    staubMat.uniforms.uSicht.value = sicht * (zeigt === 2 ? 1 : 0.85);
    if (renderer && o.camera) {
      renderer.getDrawingBufferSize(groesse);
      staubMat.uniforms.uHoehe.value = (groesse.y * o.camera.projectionMatrix.elements[5]) / 2;
    }
  }

  /**
   * Alle Programme vorab übersetzen (sonst steht das Bild beim ersten Schließen): kurz alles zeigen, compileAsync, wieder
   * verstecken. three.js sammelt die Materialien gleich beim Aufruf ein — danach darf alles wieder unsichtbar sein.
   */
  function vorbereiten(r, camera, scene) {
    renderer = r;
    const vorher = [];
    gruppe.traverse((o) => {
      vorher.push([o, o.visible]);
      o.visible = true;
    });
    let fertig = null;
    try {
      fertig = r.compileAsync?.(gruppe, camera, scene);
    } finally {
      for (const [o, v] of vorher) o.visible = v;
    }
    return Promise.resolve(fertig).catch(() => {});
  }

  return {
    gruppe,
    update,
    vorbereiten,
    /** Ist der Würfel gerade dicht (Welt läuft, Rand gesperrt)? */
    dicht: () => !!zuletzt && zuletzt.dicht,
    /** Prüfstand: Zahl der Bildschirm-Flächen und was gerade umherzieht. */
    _info: () => ({ sichtbar: gruppe.visible, welt: zuletzt ? WELTEN[zuletzt.welt].id : null, dinge: weltDinge >= 0 ? WELT_DINGE[weltDinge].art : null, hell: zuletzt?.hell ?? 0 }),
    dispose() {
      gruppe.removeFromParent();
      for (const x of weg) x.dispose();
      for (const m of Object.values(dinge)) m.dispose();
    },
  };
}
