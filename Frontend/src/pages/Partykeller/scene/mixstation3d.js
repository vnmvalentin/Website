// scene/mixstation3d.js — die Mixstation hinter der großen Bar (Runde 82, 4.12.2026). Nutzer: „statt nur mit einem
// fenster … dass man vielleicht wirklich alle zutaten so am tresen oder hinter einem hat und die zusammenmischen muss?
// und ein fass für das bier und die verschiedenen gläser?“
//
// An der Rückwand der Bar liegt über den Kühlschränken eine Arbeitsplatte (Rückbar). Je Platz der Schicht
// (SCHICHT.plaetze) steht dort eine Station. Wer hinter der Bar steht, dreht sich um und hat sie vor sich (Blick +x,
// links −z, rechts +z):
//   links   Bierfass auf zwei Böcken, Messinghahn mit Hebel, Tropfblech
//   Mitte   Eiswanne (Würfel | Crushed), Barmatte mit dem Glas, an dem man mixt, Shaker, Glas mit dem Barlöffel
//   rechts  Schalen (Limette, Minze, Zucker), Spüle zum Wegkippen, Dekoschale mit sechs Fächern
//   hinten  zwei Reihen Flaschen mit Etikett (vorn Säfte und Limo, hinten auf einer Stufe Schnaps und Grenadine)
//   Regal   die sechs Gläser auf dem unteren Brett darüber
// Man zielt mit dem Fadenkreuz. Flaschen, Zapfhahn, Shaker und Löffel wirken, solange man hält (die Flasche hebt sich
// über das Glas und gießt, das Glas gleitet unter den Hahn …), alles andere mit einem Klick. Was im Glas ist, rechnet
// ../mixen.js; hier steht nur, wie es aussieht, wo man hinzielt und wie es sich bewegt.
//
// Leistung (Nutzer: „mit hohen fps spielbar“): Alles Feste beider Stationen in vier Teilen (Holz & Co., Metall, Glas,
// Eis), Flaschen, Kartons, Etiketten, Shaker, Löffel und Zapfhebel als Instanzen — zusammen 11 Zeichenaufrufe, keine
// Lichter, keine Schatten. Aus mehr als DETAIL_WEIT Metern bleiben nur Platte, Fass und Schalen (3 Aufrufe). Das Glas,
// an dem man mixt, gibt es nur an der eigenen Station und nur auf Schicht (bis zu 7 Aufrufe). Ohne Bewegung rechnet
// update() nichts außer dem Abstand.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { DEKO, EIS_NAMEN, GLAESER, SCHICHT, TECHNIK_NAMEN, ZUTATEN } from "../schicht.js";
import { fuellstand, schichtenVon, technikDauer } from "../mixen.js";
import { chromMatcap } from "./schicht3d.js";

const SCHRIFT = '"Rubik", "Inter", ui-sans-serif, system-ui, sans-serif';

// ── Maße (Saal-Koordinaten). Aus scene/saal.js: unteres Regalbrett Oberkante 1,93 bei x 19,61–19,95, Kühlschränke
// x 19,25–19,95 bis 1,1 m hoch (z −3,2…−0,8 und 0,9…3,3), Leuchtwand ab x 19,92. Die Schicht steht bei x 17,2–18,25. ──
export const RUECKBAR = { x0: 18.95, x1: 19.95, z0: -3.45, z1: 3.35, oben: 1.33 };
const STEH = RUECKBAR.oben - 0.003; // Fuß der Dinge auf der Platte (3 mm darin: keine Fläche in ihrer Ebene)
const BRETT = 1.93 - 0.003; // ebenso auf dem Regalbrett
const FASS = { x: 19.36, y: 1.75, dz: -1.2 };
const HAHN = { x: 19.05, y: 1.665, rohr: 1.72 }; // y: Unterkante des Auslaufs
const MATTE = { x: 19.15, y: STEH + 0.012 - 0.002 };
const TROPF_Y = STEH + 0.018 - 0.002; // Glas auf dem Tropfblech
const EIS_ORT = { wuerfel: { z0: -0.946, z1: -0.704 }, crushed: { z0: -0.696, z1: -0.454 } };
const EIS_X = [19.0, 19.3];
const SHAKER = { x: 19.45, dz: -0.32 };
const LOEFFEL = { x: 19.45, dz: -0.12 };
const SCHALE_X = 19.12;
const SCHALEN = { limette: 0.38, minze: 0.58, zucker: 0.78 };
const SPUELE = { x0: 19.0, x1: 19.3, dz0: 1.03, dz1: 1.33 };
const DEKO_X = 19.42;
const DEKO_IDS = Object.keys(DEKO);
const dekoDz = (i) => 0.39 + i * 0.18;
const HINTEN = ["wodka", "rum", "tequila", "pfeffi", "kaffeelikoer", "curacao", "grenadine"];
const VORN = ["osaft", "ananas", "kokos", "cola", "soda", "limo", "espresso"];
const KARTONS = new Set(["osaft", "ananas"]);
const REGAL = ["pint", "shot", "longdrink", "schale", "hurricane", "trichter"];
const regalDz = (i) => -0.75 + i * 0.3;
const REGAL_X = 19.78;
/** Von hier (Augen der eigenen Figur) bis zum Treffer darf es höchstens so weit sein — die äußerste Flasche hinten
 *  (Grenadine) steht von einem Platz aus gut 2,6 m entfernt. */
const REICHWEITE = 3.0;
/** Weiter weg (Kamera, m) bleiben die kleinen Dinge weg. */
const DETAIL_WEIT = 21;
/** So lange hebt sich eine Flasche über das Glas (s) — erst dann läuft es. */
const HEBEN = 0.22;
const KIPPWINKEL = 2.05; // Flasche beim Gießen (rad um z: der Hals zeigt zur Schicht hin nach unten)
const FLASCHE_H = 0.35;
const KARTON_H = 0.27;
/** Flaschen: Farbe (wie der Inhalt, klare etwas bläulich) und Maß [quer, hoch]. */
const FLASCHEN_FARBE = {
  wodka: "#d6ecf2", rum: "#eadcb4", tequila: "#e8cf7a", pfeffi: "#3fcf6a", kaffeelikoer: "#3b2216", curacao: "#1f7fe6", grenadine: "#b0102a",
  osaft: "#ffb04a", ananas: "#f7d54a", kokos: "#f4efe4", cola: "#3a1a0e", soda: "#bfe3f0", limo: "#e4f09a", espresso: "#2a160c",
};
const FLASCHEN_MASS = { pfeffi: [1, 0.92], kaffeelikoer: [1.05, 0.88], curacao: [1, 0.95], grenadine: [0.92, 0.82], kokos: [1.2, 0.72], cola: [0.95, 0.95], soda: [0.95, 0.95], limo: [0.95, 0.95], espresso: [0.95, 0.7] };
const ETIKETT_TEXT = {
  wodka: ["WODKA"], rum: ["WEISSER", "RUM"], tequila: ["TEQUILA"], pfeffi: ["PFEFFI"], kaffeelikoer: ["KAFFEE-", "LIKÖR"], curacao: ["BLUE", "CURAÇAO"],
  grenadine: ["GRENA-", "DINE"], osaft: ["ORANGEN-", "SAFT"], ananas: ["ANANAS-", "SAFT"], kokos: ["KOKOS-", "CREME"], cola: ["COLA"], soda: ["SODA"],
  limo: ["ZITRONEN-", "LIMO"], espresso: ["ESPRESSO"],
};
const ETIKETT_IDS = [...HINTEN, ...VORN];
const SP = 4; // Spalten und Zeilen im Etiketten-Bild
const ZE = 4;
const ZB = 96; // Bildpunkte je Etikett
const ZH = 128;

/**
 * Gläser in Metern (Nullpunkt: Mitte des Fußes). aussen: Umriss für die Drehform (Radius, Höhe) — außen hoch, über den
 * Rand, innen hinunter; innen: die Innenwand von unten nach oben (Radius, Höhe) — bis dahin steht der Inhalt.
 */
const GLAS_FORM = {
  pint: { aussen: [[0, 0], [0.05, 0], [0.068, 0.26], [0.064, 0.26], [0.047, 0.024], [0, 0.024]], innen: [[0.047, 0.024], [0.064, 0.26]] },
  shot: { aussen: [[0, 0], [0.03, 0], [0.035, 0.085], [0.031, 0.085], [0.026, 0.02], [0, 0.02]], innen: [[0.026, 0.02], [0.031, 0.085]] },
  longdrink: { aussen: [[0, 0], [0.055, 0], [0.055, 0.24], [0.051, 0.24], [0.051, 0.02], [0, 0.02]], innen: [[0.051, 0.02], [0.051, 0.24]] },
  schale: {
    aussen: [[0, 0], [0.06, 0], [0.06, 0.006], [0.009, 0.014], [0.007, 0.11], [0.016, 0.122], [0.034, 0.132], [0.062, 0.152], [0.086, 0.172], [0.1, 0.19], [0.096, 0.19], [0.081, 0.172], [0.057, 0.153], [0.028, 0.134], [0.01, 0.126], [0, 0.126]],
    innen: [[0.01, 0.126], [0.028, 0.134], [0.057, 0.153], [0.081, 0.172], [0.096, 0.19]],
  },
  hurricane: {
    aussen: [[0, 0], [0.05, 0], [0.05, 0.008], [0.012, 0.016], [0.011, 0.04], [0.032, 0.05], [0.058, 0.09], [0.06, 0.12], [0.048, 0.16], [0.052, 0.2], [0.066, 0.26], [0.07, 0.3], [0.066, 0.3], [0.062, 0.26], [0.048, 0.2], [0.044, 0.16], [0.056, 0.12], [0.054, 0.09], [0.028, 0.055], [0, 0.052]],
    innen: [[0.02, 0.053], [0.054, 0.09], [0.056, 0.12], [0.044, 0.16], [0.048, 0.2], [0.062, 0.26], [0.066, 0.3]],
  },
  // (der Trichter: Rohr und Trichter aus orangem Kunststoff — 0,31 hoch, damit er unter den Zapfhahn passt)
  trichter: { aussen: [[0.017, 0], [0.022, 0], [0.022, 0.12], [0.105, 0.31], [0.099, 0.31], [0.017, 0.125], [0.017, 0]], innen: [[0.016, 0.004], [0.016, 0.122], [0.099, 0.31]] },
};
for (const f of Object.values(GLAS_FORM)) {
  f.oben = Math.max(...f.aussen.map((p) => p[1]));
  f.rand = Math.max(...f.aussen.filter((p) => p[1] >= f.oben - 1e-6).map((p) => p[0]));
  f.y0 = f.innen[0][1];
  f.y1 = f.innen[f.innen.length - 1][1];
  f.knoten = f.innen.map((p) => (p[1] - f.y0) / (f.y1 - f.y0));
  f.breit = Math.max(...f.aussen.map((p) => p[0]));
}
/** Höhe des Inhalts beim Anteil a (0…1) im Glas. */
const innenY = (f, a) => f.y0 + Math.max(0, Math.min(1, a)) * (f.y1 - f.y0);
/** Weite der Innenwand beim Anteil a. */
function innenR(f, a) {
  const y = innenY(f, a);
  const p = f.innen;
  for (let i = 1; i < p.length; i += 1) {
    if (y <= p[i][1] + 1e-9) {
      const t = (y - p[i - 1][1]) / Math.max(1e-9, p[i][1] - p[i - 1][1]);
      return p[i - 1][0] + (p[i][0] - p[i - 1][0]) * Math.max(0, Math.min(1, t));
    }
  }
  return p[p.length - 1][0];
}

// ── Bauhelfer ──
function zufall(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Form mit einer Farbe je Ecke (ohne Index, damit alles zusammenpasst). faktor dunkelt ab. */
function farbig(geo, hex, faktor = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  const c = new THREE.Color(hex).multiplyScalar(faktor);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) c.toArray(a, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g;
}
const kiste = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const dreh = (pts, seg) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
function verschmelze(teile, was) {
  const g = mergeGeometries(teile, false);
  for (const t of teile) t.dispose();
  if (!g) throw new Error(`[mixstation] ${was}: Teile passen nicht zusammen`);
  return g;
}
const sanft = (a) => a * a * (3 - 2 * a);

/** Fass (Achse y, ±0,21) mit Dauben in zwei Tönen und dunklen Böden — danach liegt es auf der Seite. */
function fassGeo() {
  const g = dreh([[0, -0.21], [0.2, -0.21], [0.214, -0.12], [0.222, 0], [0.214, 0.12], [0.2, 0.21], [0, 0.21]], 20).toNonIndexed();
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const hell = new THREE.Color("#7a4b2a");
  const dunkel = new THREE.Color("#5c371e");
  const boden = new THREE.Color("#4a2c17");
  for (let t = 0; t < pos.count; t += 3) {
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let k = 0; k < 3; k += 1) {
      cx += pos.getX(t + k) / 3;
      cy += pos.getY(t + k) / 3;
      cz += pos.getZ(t + k) / 3;
    }
    const ende = Math.abs(cy) > 0.205 && Math.hypot(cx, cz) < 0.2;
    const daube = Math.floor((Math.atan2(cz, cx) + Math.PI) / ((Math.PI * 2) / 20)) % 2;
    const c = ende ? boden : daube ? hell : dunkel;
    for (let k = 0; k < 3; k += 1) c.toArray(col, (t + k) * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}

/** Flasche (Fuß im Nullpunkt, 0,35 hoch): Glas weiß (die Instanz färbt), Verschluss dunkel. */
function flaschenGeo() {
  const g = dreh([[0, 0], [0.042, 0], [0.044, 0.012], [0.044, 0.22], [0.037, 0.255], [0.017, 0.285], [0.014, 0.32], [0.0165, 0.322], [0.0165, FLASCHE_H], [0, FLASCHE_H]], 12).toNonIndexed();
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let t = 0; t < pos.count; t += 3) {
    const cy = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3;
    const w = cy > 0.318 ? 0.3 : 1;
    for (let k = 0; k < 3; k += 1) col.set([w, w, w], (t + k) * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}

/** Saftkarton (Fuß im Nullpunkt, 0,27 hoch) mit Giebel und Ausguss. */
function kartonGeo() {
  return verschmelze([
    farbig(kiste(-0.0425, 0.0425, 0, 0.24, -0.0425, 0.0425), "#ffffff"),
    farbig(kiste(-0.0425, 0.0425, 0.235, 0.262, -0.014, 0.014), "#ffffff", 0.9),
    farbig(new THREE.CylinderGeometry(0.011, 0.011, 0.03, 10).translate(-0.02, 0.255, 0.024), "#ffffff", 1.15),
  ], "Karton");
}

/** Etiketten aller Flaschen in einem Bild (SP × ZE Felder). */
function etikettAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = SP * ZB;
  canvas.height = ZE * ZH;
  const c = canvas.getContext("2d");
  c.fillStyle = "#f1e8d4";
  c.fillRect(0, 0, canvas.width, canvas.height);
  ETIKETT_IDS.forEach((id, i) => {
    const x = (i % SP) * ZB;
    const y = Math.floor(i / SP) * ZH;
    c.fillStyle = ZUTATEN[id].farbe;
    c.fillRect(x, y + 12, ZB, 24);
    c.fillRect(x, y + ZH - 22, ZB, 8);
    c.fillStyle = "#1b1418";
    c.textAlign = "center";
    c.textBaseline = "middle";
    const zeilen = ETIKETT_TEXT[id] || [ZUTATEN[id].name];
    let px = 22;
    c.font = `800 ${px}px ${SCHRIFT}`;
    while (px > 11 && Math.max(...zeilen.map((z) => c.measureText(z).width)) > ZB - 10) {
      px -= 1;
      c.font = `800 ${px}px ${SCHRIFT}`;
    }
    zeilen.forEach((z, k) => c.fillText(z, x + ZB / 2, y + 72 + (k - (zeilen.length - 1) / 2) * (px + 4)));
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
/** Feld im Etiketten-Bild (Versatz der Bildkoordinaten; das Bild steht kopf, flipY). */
function etikettFeld(id) {
  const i = Math.max(0, ETIKETT_IDS.indexOf(id));
  return [(i % SP) / SP, 1 - (Math.floor(i / SP) + 1) / ZE];
}

/**
 * @param {object} o
 * @param {THREE.Object3D} o.eltern  Gruppe der Schicht (scene/schicht3d.js): dort ist auch die Station zu sehen
 * @param {(art: "flasche" | "zapfen", id: string, dt: number) => void} o.onFluss  es läuft gerade ins Glas (je Bild)
 * @param {(technik: string) => void} o.onFertig  Shaken/Rühren lange genug gehalten
 */
export function baueMixstation({ eltern, onFluss, onFertig }) {
  const gruppe = new THREE.Group();
  gruppe.name = "mixstation";
  eltern.add(gruppe);
  const geos = [];
  const mats = [];
  const texs = [];
  const plaetze = SCHICHT.plaetze;

  // ── Materialien ──
  const holzM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05 });
  const chromTex = chromMatcap();
  const chromM = new THREE.MeshMatcapMaterial({ matcap: chromTex, vertexColors: true });
  const glasM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide });
  const eisM = new THREE.MeshStandardMaterial({ color: "#cdeeff", roughness: 0.15, transparent: true, opacity: 0.72 });
  const flaschenM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.12 });
  const kartonM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const atlas = etikettAtlas();
  const etikettM = new THREE.MeshBasicMaterial({ map: atlas, color: "#cfcfcf" });
  // je Instanz ein anderes Feld im Etiketten-Bild (Attribut „feld“) — ein Bild, ein Material, ein Aufruf
  etikettM.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 feld;")
      .replace("#include <uv_vertex>", `#include <uv_vertex>\n\tvMapUv = vMapUv * vec2(${(1 / SP).toFixed(5)}, ${(1 / ZE).toFixed(5)}) + feld;`);
  };
  etikettM.customProgramCacheKey = () => "pk-mix-etikett";
  mats.push(holzM, chromM, glasM, eisM, flaschenM, kartonM, etikettM);
  texs.push(chromTex, atlas);

  // ── Feste Teile beider Stationen (vier Zeichenaufrufe) ──
  const holzT = [];
  const chromT = [];
  const glasT = [];
  const eisT = [];
  const rnd = zufall(82);
  const { x0, x1, z0, z1, oben } = RUECKBAR;
  // Arbeitsplatte, Blende davor (deckt den Spalt über den Kühlschränken), Schrank in der Lücke zwischen ihnen
  holzT.push(farbig(kiste(x0, x1, oben - 0.04, oben, z0, z1), "#1b1b21"));
  holzT.push(farbig(kiste(x0 + 0.005, x0 + 0.045, 1.12, oben - 0.03, z0 + 0.01, z1 - 0.01), "#3a2416"));
  holzT.push(farbig(kiste(19.27, 19.95, 0, 1.1, -0.78, 0.88), "#22232a"));
  for (const [a, b] of [[-0.76, 0.03], [0.05, 0.86]]) {
    holzT.push(farbig(kiste(19.262, 19.27, 0.06, 1.04, a, b), "#2b2c34"));
    chromT.push(farbig(kiste(19.25, 19.262, 0.84, 0.96, a < 0 ? b - 0.06 : a + 0.04, a < 0 ? b - 0.04 : a + 0.06), "#d9a84a"));
  }

  for (const p of plaetze) {
    const pz = p.z;
    // Fass auf zwei Böcken, Reifen, Zapfhahn aus Messing, Tropfblech
    const fz = pz + FASS.dz;
    holzT.push(fassGeo().rotateZ(Math.PI / 2).translate(FASS.x, FASS.y, fz));
    for (const [dx, r] of [[-0.17, 0.209], [-0.07, 0.2203], [0.07, 0.2203], [0.17, 0.209]]) holzT.push(farbig(new THREE.TorusGeometry(r, 0.007, 6, 28).rotateY(Math.PI / 2).translate(FASS.x + dx, FASS.y, fz), "#2b2b30"));
    for (const bx of [19.22, 19.5]) holzT.push(farbig(kiste(bx - 0.025, bx + 0.025, STEH, STEH + 0.24, fz - 0.17, fz + 0.17), "#4f3221"));
    chromT.push(farbig(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 14).rotateZ(Math.PI / 2).translate(FASS.x - 0.212, HAHN.rohr, fz), "#d9a84a"));
    chromT.push(farbig(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 10).rotateZ(Math.PI / 2).translate(HAHN.x + 0.045, HAHN.rohr, fz), "#d9a84a"));
    chromT.push(farbig(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 12).translate(HAHN.x, HAHN.rohr, fz), "#d9a84a"));
    chromT.push(farbig(new THREE.CylinderGeometry(0.009, 0.011, 0.032, 10).translate(HAHN.x, HAHN.y + 0.016, fz), "#d9a84a"));
    chromT.push(farbig(kiste(HAHN.x - 0.07, HAHN.x + 0.07, STEH, STEH + 0.018, fz - 0.1, fz + 0.1), "#9aa0a8"));

    // Eiswanne: Boden, vier Wände, Trennblech; darin Eisbett, Würfel und Crushed Ice
    const e0 = pz + EIS_ORT.wuerfel.z0 - 0.004;
    const e1 = pz + EIS_ORT.crushed.z1 + 0.004;
    const [ex0, ex1] = EIS_X;
    chromT.push(farbig(kiste(ex0, ex1, STEH, STEH + 0.01, e0, e1), "#b8bec6"));
    chromT.push(farbig(kiste(ex0, ex0 + 0.008, STEH, STEH + 0.11, e0, e1), "#ffffff"));
    chromT.push(farbig(kiste(ex1 - 0.008, ex1, STEH, STEH + 0.11, e0, e1), "#ffffff"));
    chromT.push(farbig(kiste(ex0 + 0.008, ex1 - 0.008, STEH, STEH + 0.11, e0, e0 + 0.008), "#ffffff"));
    chromT.push(farbig(kiste(ex0 + 0.008, ex1 - 0.008, STEH, STEH + 0.11, e1 - 0.008, e1), "#ffffff"));
    chromT.push(farbig(kiste(ex0 + 0.008, ex1 - 0.008, STEH + 0.005, STEH + 0.1, pz - 0.704, pz - 0.696), "#ffffff"));
    for (const art of ["wuerfel", "crushed"]) {
      const o = EIS_ORT[art];
      eisT.push(kiste(ex0 + 0.008, ex1 - 0.008, STEH + 0.01, STEH + 0.06, pz + o.z0, pz + o.z1));
      if (art === "wuerfel") {
        for (let i = 0; i < 4; i += 1) {
          for (let j = 0; j < 3; j += 1) {
            const w = 0.034 + rnd() * 0.008;
            eisT.push(new THREE.BoxGeometry(w, w, w).rotateY(rnd() * 1.5).rotateX((rnd() - 0.5) * 0.4).translate(ex0 + 0.045 + i * 0.068, STEH + 0.068, pz + o.z0 + 0.04 + j * 0.08));
          }
        }
      } else {
        for (let i = 0; i < 34; i += 1) {
          const w = 0.012 + rnd() * 0.01;
          eisT.push(new THREE.BoxGeometry(w, w * 0.8, w).rotateY(rnd() * 3).rotateZ(rnd()).translate(ex0 + 0.02 + rnd() * 0.26, STEH + 0.062 + rnd() * 0.01, pz + o.z0 + 0.015 + rnd() * 0.21));
        }
      }
    }

    // Barmatte (dort steht das Glas)
    holzT.push(farbig(kiste(18.98, 19.32, STEH, STEH + 0.012, pz - 0.22, pz + 0.22), "#151517"));
    // Glas für den Barlöffel
    glasT.push(farbig(new THREE.CylinderGeometry(0.035, 0.032, 0.13, 14, 1, true).translate(LOEFFEL.x, STEH + 0.065, pz + LOEFFEL.dz), "#dff2ff"));
    glasT.push(farbig(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 14).translate(LOEFFEL.x, STEH + 0.006, pz + LOEFFEL.dz), "#dff2ff"));

    // Schalen mit Limetten, Minze, Zucker
    for (const [id, dz] of Object.entries(SCHALEN)) {
      const sz = pz + dz;
      holzT.push(farbig(dreh([[0, 0], [0.055, 0], [0.085, 0.055], [0.081, 0.058], [0.052, 0.008], [0, 0.008]], 16).translate(SCHALE_X, STEH, sz), "#e9e4da"));
      const n = id === "limette" ? 5 : id === "minze" ? 8 : 10;
      for (let i = 0; i < n; i += 1) {
        const w = (i / n) * Math.PI * 2 + rnd() * 0.5;
        const r = 0.018 + rnd() * 0.03;
        const x = SCHALE_X + Math.cos(w) * r;
        const z = sz + Math.sin(w) * r;
        const y = STEH + 0.022 + rnd() * 0.014;
        if (id === "limette") holzT.push(farbig(new THREE.SphereGeometry(0.022, 8, 6).scale(1.25, 0.6, 0.72).rotateY(rnd() * 3).translate(x, y, z), i % 2 ? "#6fc23a" : "#86d653"));
        else if (id === "minze") holzT.push(farbig(new THREE.SphereGeometry(0.02, 6, 4).scale(1.35, 0.25, 0.7).rotateY(rnd() * 3).rotateZ((rnd() - 0.5) * 0.6).translate(x, y, z), i % 2 ? "#2fa04f" : "#3cb85c"));
        else holzT.push(farbig(new THREE.BoxGeometry(0.016, 0.016, 0.016).rotateY(rnd() * 2).translate(x, y, z), i % 2 ? "#c9934a" : "#d9a560"));
      }
    }

    // Spüle (Becken aus Stahl, Abfluss, Hahn) — dort wird weggekippt
    const s0 = pz + SPUELE.dz0;
    const s1 = pz + SPUELE.dz1;
    chromT.push(farbig(kiste(SPUELE.x0, SPUELE.x1, STEH, STEH + 0.008, s0, s1), "#6d737b"));
    chromT.push(farbig(kiste(SPUELE.x0, SPUELE.x0 + 0.008, STEH, STEH + 0.07, s0, s1), "#ffffff"));
    chromT.push(farbig(kiste(SPUELE.x1 - 0.008, SPUELE.x1, STEH, STEH + 0.07, s0, s1), "#ffffff"));
    chromT.push(farbig(kiste(SPUELE.x0 + 0.008, SPUELE.x1 - 0.008, STEH, STEH + 0.07, s0, s0 + 0.008), "#ffffff"));
    chromT.push(farbig(kiste(SPUELE.x0 + 0.008, SPUELE.x1 - 0.008, STEH, STEH + 0.07, s1 - 0.008, s1), "#ffffff"));
    chromT.push(farbig(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 12).translate((SPUELE.x0 + SPUELE.x1) / 2, STEH + 0.01, (s0 + s1) / 2), "#2b2b30"));
    chromT.push(farbig(new THREE.CylinderGeometry(0.01, 0.011, 0.21, 10).translate(19.15, STEH + 0.105, s1 + 0.04), "#ffffff"));
    chromT.push(farbig(new THREE.CylinderGeometry(0.009, 0.009, 0.19, 10).rotateX(Math.PI / 2).translate(19.15, STEH + 0.2, s1 + 0.04 - 0.09), "#ffffff"));
    chromT.push(farbig(new THREE.CylinderGeometry(0.008, 0.01, 0.03, 10).translate(19.15, STEH + 0.19, s1 + 0.04 - 0.18), "#ffffff"));

    // Dekoschale: Boden, Rand, Fächer; darin Schirmchen, Orangenscheiben, Kirschen, Minzzweige, Bohnen, Ananas
    const d0 = pz + dekoDz(0) - 0.09;
    const d1 = pz + dekoDz(DEKO_IDS.length - 1) + 0.09;
    const tray = "#2b2b31";
    const db = STEH + 0.025; // Oberkante des Bodens
    holzT.push(farbig(kiste(DEKO_X - 0.1, DEKO_X + 0.1, STEH, db, d0, d1), tray));
    holzT.push(farbig(kiste(DEKO_X - 0.1, DEKO_X - 0.094, db - 0.005, db + 0.02, d0, d1), tray, 1.2));
    holzT.push(farbig(kiste(DEKO_X + 0.094, DEKO_X + 0.1, db - 0.005, db + 0.02, d0, d1), tray, 1.2));
    for (let k = 0; k <= DEKO_IDS.length; k += 1) {
      const z = d0 + k * 0.18;
      holzT.push(farbig(kiste(DEKO_X - 0.094, DEKO_X + 0.094, db - 0.005, db + 0.019, z - 0.003, z + 0.003), tray, 1.2));
    }
    DEKO_IDS.forEach((id, i) => {
      const cz = pz + dekoDz(i);
      const farbe = DEKO[id].farbe;
      if (id === "schirmchen") {
        [[-0.045, -0.035, "#ffd23f"], [0.0, 0.03, "#ff4fa0"], [0.045, -0.02, "#2ec4b6"]].forEach(([dx, dz, f]) => {
          holzT.push(farbig(new THREE.CylinderGeometry(0.0022, 0.0022, 0.07, 5).translate(DEKO_X + dx, db + 0.035, cz + dz), "#e8d8b0"));
          holzT.push(farbig(new THREE.ConeGeometry(0.028, 0.016, 10).translate(DEKO_X + dx, db + 0.074, cz + dz), f));
        });
      } else if (id === "orange") {
        for (let k = 0; k < 3; k += 1) holzT.push(farbig(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 14).translate(DEKO_X - 0.03 + k * 0.03, db + 0.004 + k * 0.006, cz + (k - 1) * 0.02), farbe));
      } else if (id === "kirsche") {
        for (let k = 0; k < 6; k += 1) holzT.push(farbig(new THREE.SphereGeometry(0.013, 8, 6).translate(DEKO_X - 0.05 + (k % 3) * 0.05, db + 0.012, cz - 0.025 + Math.floor(k / 3) * 0.05), farbe));
      } else if (id === "minzzweig") {
        for (let k = 0; k < 5; k += 1) holzT.push(farbig(new THREE.SphereGeometry(0.02, 6, 4).scale(1.4, 0.25, 0.7).rotateY(k * 1.3).translate(DEKO_X - 0.05 + k * 0.025, db + 0.008 + (k % 2) * 0.006, cz + (k % 2 ? 0.025 : -0.025)), k % 2 ? "#2fa04f" : "#3cb85c"));
      } else if (id === "bohnen") {
        for (let k = 0; k < 12; k += 1) holzT.push(farbig(new THREE.SphereGeometry(0.0075, 6, 4).scale(1, 0.7, 0.75).rotateY(rnd() * 3).translate(DEKO_X - 0.06 + rnd() * 0.12, db + 0.006, cz - 0.06 + rnd() * 0.12), farbe));
      } else if (id === "ananasstueck") {
        for (let k = 0; k < 4; k += 1) holzT.push(farbig(new THREE.BoxGeometry(0.036, 0.025, 0.02).rotateY(k * 0.8).translate(DEKO_X - 0.045 + k * 0.03, db + 0.013, cz + (k % 2 ? 0.03 : -0.03)), farbe));
      }
    });

    // Stufe für die hintere Flaschenreihe
    holzT.push(farbig(kiste(19.76, 19.95, STEH, 1.452, pz - 0.95, pz + 1.45), "#2a2a31"));
    // Gläser auf dem Regalbrett
    REGAL.forEach((id, i) => {
      glasT.push(farbig(dreh(GLAS_FORM[id].aussen, 20).translate(REGAL_X, BRETT, pz + regalDz(i)), id === "trichter" ? "#ff8a1f" : "#dff2ff"));
    });
  }
  const holz = new THREE.Mesh(verschmelze(holzT, "Holz"), holzM);
  holz.name = "rueckbar";
  holz.receiveShadow = true;
  const chrom = new THREE.Mesh(verschmelze(chromT, "Metall"), chromM);
  chrom.name = "rueckbar-metall";
  const glaeser = new THREE.Mesh(verschmelze(glasT, "Glas"), glasM);
  glaeser.name = "rueckbar-glaeser";
  glaeser.renderOrder = 2;
  const eisFest = new THREE.Mesh(verschmelze(eisT, "Eis"), eisM);
  eisFest.name = "rueckbar-eis";
  eisFest.renderOrder = 1;
  for (const m of [holz, chrom, glaeser, eisFest]) {
    m.castShadow = false;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    geos.push(m.geometry);
    gruppe.add(m);
  }

  // ── Bewegliches als Instanzen: Flaschen, Kartons, Etiketten, Shaker, Löffel, Zapfhebel ──
  const flaschenIds = ETIKETT_IDS.filter((id) => !KARTONS.has(id));
  const kartonIds = ETIKETT_IDS.filter((id) => KARTONS.has(id));
  const flaschen = new THREE.InstancedMesh(flaschenGeo(), flaschenM, plaetze.length * flaschenIds.length);
  const kartons = new THREE.InstancedMesh(kartonGeo(), kartonM, plaetze.length * kartonIds.length);
  const etikettFGeo = new THREE.CylinderGeometry(0.0447, 0.0447, 0.1, 10, 1, true, Math.PI * 1.5 - 0.85, 1.7).translate(0, 0.115, 0);
  const etikettKGeo = new THREE.PlaneGeometry(0.068, 0.1).rotateY(-Math.PI / 2).translate(-0.0436, 0.12, 0);
  const etikettF = new THREE.InstancedMesh(etikettFGeo, etikettM, flaschen.count);
  const etikettK = new THREE.InstancedMesh(etikettKGeo, etikettM, kartons.count);
  const feldF = new THREE.InstancedBufferAttribute(new Float32Array(flaschen.count * 2), 2);
  const feldK = new THREE.InstancedBufferAttribute(new Float32Array(kartons.count * 2), 2);
  etikettFGeo.setAttribute("feld", feldF);
  etikettKGeo.setAttribute("feld", feldK);
  const shakerGeo = verschmelze([
    farbig(new THREE.CylinderGeometry(0.05, 0.042, 0.15, 16).translate(0, 0.075, 0), "#ffffff"),
    farbig(new THREE.CylinderGeometry(0.044, 0.05, 0.06, 16).translate(0, 0.177, 0), "#ffffff"),
    farbig(new THREE.CylinderGeometry(0.02, 0.024, 0.032, 12).translate(0, 0.222, 0), "#ffffff", 0.85),
  ], "Shaker");
  const loeffelGeo = verschmelze([
    farbig(new THREE.SphereGeometry(0.012, 8, 6).scale(1, 0.35, 0.7).translate(0, 0.006, 0), "#ffffff"),
    farbig(new THREE.CylinderGeometry(0.0035, 0.0035, 0.32, 6).translate(0, 0.17, 0), "#ffffff"),
    farbig(new THREE.CylinderGeometry(0.01, 0.01, 0.006, 10).translate(0, 0.333, 0), "#ffffff"),
  ], "Löffel");
  const hebelGeo = verschmelze([
    farbig(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8).translate(0, 0.035, 0), "#d9a84a"),
    farbig(new THREE.CylinderGeometry(0.019, 0.013, 0.1, 10).translate(0, 0.115, 0), "#1c1514"),
  ], "Hebel");
  const shaker = new THREE.InstancedMesh(shakerGeo, chromM, plaetze.length);
  const loeffel = new THREE.InstancedMesh(loeffelGeo, chromM, plaetze.length);
  const hebel = new THREE.InstancedMesh(hebelGeo, chromM, plaetze.length);
  const inst = [flaschen, kartons, etikettF, etikettK, shaker, loeffel, hebel];
  shaker.name = "mix-shaker";
  loeffel.name = "mix-loeffel";
  hebel.name = "mix-hebel";
  flaschen.name = "mix-flaschen";
  kartons.name = "mix-kartons";
  etikettF.name = "mix-etiketten";
  etikettK.name = "mix-etiketten-karton";

  // Ruhelagen und wer wo steht
  const _p = new THREE.Vector3();
  const _q = new THREE.Quaternion();
  const _q2 = new THREE.Quaternion();
  const _e = new THREE.Euler();
  const _s = new THREE.Vector3();
  const _m = new THREE.Matrix4();
  const _v = new THREE.Vector3();
  const _w = new THREE.Vector3();
  const _a = new THREE.Vector3();
  const KEINE = new THREE.Quaternion();
  const _c = new THREE.Color();
  /** dinge[slot][key] = { mesh, etikett?, i, ort: Vector3, quat, skal: Vector3, spitze (Höhe der Öffnung) } */
  const dinge = plaetze.map(() => ({}));
  let fi = 0;
  let ki = 0;
  plaetze.forEach((p, slot) => {
    for (const id of ETIKETT_IDS) {
      const h = HINTEN.indexOf(id);
      const v = VORN.indexOf(id);
      const ort = h >= 0 ? new THREE.Vector3(19.86, 1.45, p.z - 0.75 + h * 0.33) : new THREE.Vector3(19.66, STEH, p.z - 0.6 + v * 0.33);
      const [q, hoch] = FLASCHEN_MASS[id] || [1, 1];
      const karton = KARTONS.has(id);
      const skal = new THREE.Vector3(q, hoch, q);
      const mesh = karton ? kartons : flaschen;
      const etikett = karton ? etikettK : etikettF;
      const i = karton ? ki++ : fi++;
      mesh.setMatrixAt(i, _m.compose(ort, KEINE, skal));
      etikett.setMatrixAt(i, _m);
      mesh.setColorAt(i, _c.set(FLASCHEN_FARBE[id] || ZUTATEN[id].farbe));
      const [u, w] = etikettFeld(id);
      (karton ? feldK : feldF).setXY(i, u, w);
      dinge[slot][`flasche:${id}`] = { mesh, etikett, i, ort, quat: KEINE.clone(), skal, spitze: (karton ? KARTON_H : FLASCHE_H) * hoch };
    }
    const sOrt = new THREE.Vector3(SHAKER.x, STEH, p.z + SHAKER.dz);
    shaker.setMatrixAt(slot, _m.compose(sOrt, KEINE, _s.set(1, 1, 1)));
    dinge[slot]["technik:shaken"] = { mesh: shaker, i: slot, ort: sOrt, quat: KEINE.clone(), skal: new THREE.Vector3(1, 1, 1) };
    const lOrt = new THREE.Vector3(LOEFFEL.x, STEH + 0.012, p.z + LOEFFEL.dz + 0.008);
    const lQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.13, 0, -0.05));
    loeffel.setMatrixAt(slot, _m.compose(lOrt, lQuat, _s.set(1, 1, 1)));
    dinge[slot]["technik:ruehren"] = { mesh: loeffel, i: slot, ort: lOrt, quat: lQuat, skal: new THREE.Vector3(1, 1, 1) };
    const hOrt = new THREE.Vector3(HAHN.x, HAHN.rohr + 0.025, p.z + FASS.dz);
    hebel.setMatrixAt(slot, _m.compose(hOrt, KEINE, _s.set(1, 1, 1)));
    dinge[slot]["hebel"] = { mesh: hebel, i: slot, ort: hOrt, quat: KEINE.clone(), skal: new THREE.Vector3(1, 1, 1) };
  });
  for (const m of inst) {
    m.castShadow = false;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
    geos.push(m.geometry);
    gruppe.add(m);
  }
  feldF.needsUpdate = true;
  feldK.needsUpdate = true;
  /** Die kleinen Dinge: aus der Ferne weg (Platte, Fass, Schalen bleiben). */
  const detail = [chrom, glaeser, eisFest, ...inst];

  // ── Ziele je Station ──
  const ziele = plaetze.map((p) => {
    const pz = p.z;
    const liste = [];
    const ziel = (art, id, text, halten, a, b) => liste.push({ key: `${art}:${id}`, art, id, text, halten, box: new THREE.Box3(new THREE.Vector3(...a), new THREE.Vector3(...b)) });
    REGAL.forEach((id, i) => {
      const f = GLAS_FORM[id];
      const r = Math.max(0.05, f.breit);
      ziel("glas", id, `${GLAESER[id].name} nehmen`, false, [REGAL_X - r, BRETT, pz + regalDz(i) - r], [REGAL_X + r, BRETT + f.oben + 0.02, pz + regalDz(i) + r]);
    });
    for (const [e, o] of Object.entries(EIS_ORT)) ziel("eis", e, `${EIS_NAMEN[e]} ins Glas`, false, [EIS_X[0], STEH, pz + o.z0], [EIS_X[1], STEH + 0.14, pz + o.z1]);
    for (const id of ETIKETT_IDS) {
      const d = dinge[plaetze.indexOf(p)][`flasche:${id}`];
      const r = 0.05 * d.skal.x;
      ziel("flasche", id, `${ZUTATEN[id].name} eingießen (halten)`, true, [d.ort.x - r, d.ort.y, d.ort.z - r], [d.ort.x + r, d.ort.y + d.spitze, d.ort.z + r]);
    }
    const fz = pz + FASS.dz;
    ziel("zapfen", "bier", "Bier zapfen (halten)", true, [HAHN.x - 0.08, STEH, fz - 0.23], [FASS.x + 0.22, FASS.y + 0.23, fz + 0.23]);
    for (const [id, dz] of Object.entries(SCHALEN)) ziel("stueck", id, `${ZUTATEN[id].name} ins Glas`, false, [SCHALE_X - 0.09, STEH, pz + dz - 0.09], [SCHALE_X + 0.09, STEH + 0.08, pz + dz + 0.09]);
    DEKO_IDS.forEach((id, i) => ziel("deko", id, `${DEKO[id].name} an den Rand`, false, [DEKO_X - 0.1, STEH, pz + dekoDz(i) - 0.09], [DEKO_X + 0.1, STEH + 0.09, pz + dekoDz(i) + 0.09]));
    ziel("technik", "shaken", `${TECHNIK_NAMEN.shaken} (halten)`, true, [SHAKER.x - 0.06, STEH, pz + SHAKER.dz - 0.06], [SHAKER.x + 0.06, STEH + 0.25, pz + SHAKER.dz + 0.06]);
    ziel("technik", "ruehren", `${TECHNIK_NAMEN.ruehren} (halten)`, true, [LOEFFEL.x - 0.045, STEH, pz + LOEFFEL.dz - 0.045], [LOEFFEL.x + 0.045, STEH + 0.36, pz + LOEFFEL.dz + 0.06]);
    // flach: die Deko-Fächer stehen dahinter, ein hoher Kasten würde den Blick auf sie abfangen
    ziel("weg", "glas", "Glas wegkippen", false, [SPUELE.x0, STEH, pz + SPUELE.dz0], [SPUELE.x1, STEH + 0.03, pz + SPUELE.dz1 + 0.06]);
    return liste;
  });

  // ── Das Glas, an dem man mixt (nur die eigene Station) ──
  const werk = new THREE.Group();
  werk.name = "mix-glas";
  werk.visible = false;
  gruppe.add(werk);
  const werkGlasM = new THREE.MeshStandardMaterial({ color: "#dff2ff", roughness: 0.1, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
  const fluessigM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, side: THREE.DoubleSide });
  const werkEisM = new THREE.MeshStandardMaterial({ color: "#d4f1ff", roughness: 0.1, transparent: true, opacity: 0.6 });
  const stueckM = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  const dekoM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  const strahlM = new THREE.MeshBasicMaterial({ color: "#e3a224" });
  const flugM = new THREE.MeshStandardMaterial({ roughness: 0.5 });
  mats.push(werkGlasM, fluessigM, werkEisM, stueckM, dekoM, strahlM, flugM);
  const schalenGeo = {};
  for (const [id, f] of Object.entries(GLAS_FORM)) {
    schalenGeo[id] = dreh(f.aussen, 24);
    geos.push(schalenGeo[id]);
  }
  const huelle = new THREE.Mesh(schalenGeo.pint, werkGlasM);
  huelle.renderOrder = 3;

  // Inhalt: Ringe in festen Puffern (Deckel zuerst, dann Streifen) — je Änderung neu beschrieben, nie neu angelegt
  const RS = 18;
  const MAX_STREIFEN = 32;
  const DECKEL_V = RS + 2;
  const VZ = DECKEL_V + MAX_STREIFEN * 2 * (RS + 1);
  const fPos = new Float32Array(VZ * 3);
  const fNor = new Float32Array(VZ * 3);
  const fCol = new Float32Array(VZ * 3);
  const fIdx = new Uint16Array(RS * 3 + MAX_STREIFEN * RS * 6);
  const COS = [];
  const SIN = [];
  for (let j = 0; j <= RS; j += 1) {
    COS.push(Math.cos((j / RS) * Math.PI * 2));
    SIN.push(Math.sin((j / RS) * Math.PI * 2));
  }
  {
    let k = 0;
    for (let j = 0; j < RS; j += 1) fIdx.set([0, 2 + j, 1 + j], (k += 3) - 3);
    for (let s = 0; s < MAX_STREIFEN; s += 1) {
      const b = DECKEL_V + s * 2 * (RS + 1);
      for (let j = 0; j < RS; j += 1) {
        fIdx.set([b + j, b + RS + 1 + j, b + j + 1, b + j + 1, b + RS + 1 + j, b + RS + 2 + j], k);
        k += 6;
      }
    }
  }
  const fluessigGeo = new THREE.BufferGeometry();
  fluessigGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3).setUsage(THREE.DynamicDrawUsage));
  fluessigGeo.setAttribute("normal", new THREE.BufferAttribute(fNor, 3).setUsage(THREE.DynamicDrawUsage));
  fluessigGeo.setAttribute("color", new THREE.BufferAttribute(fCol, 3).setUsage(THREE.DynamicDrawUsage));
  fluessigGeo.setIndex(new THREE.BufferAttribute(fIdx, 1));
  fluessigGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.16, 0), 0.26);
  fluessigGeo.setDrawRange(0, 0);
  const fluessig = new THREE.Mesh(fluessigGeo, fluessigM);
  fluessig.visible = false;
  const werkEis = new THREE.Mesh(new THREE.BufferGeometry(), werkEisM);
  werkEis.visible = false;
  werkEis.renderOrder = 2;
  const stueckGeo = new THREE.IcosahedronGeometry(1, 0);
  const stuecke = new THREE.InstancedMesh(stueckGeo, stueckM, 32);
  stuecke.setColorAt(0, new THREE.Color("#ffffff")); // (Farben je Stück von Anfang an: sonst bräuchte das Material beim ersten Stück ein neues Programm)
  stuecke.count = 0;
  stuecke.frustumCulled = false;
  const dekoMesh = new THREE.Mesh(new THREE.BufferGeometry(), dekoM);
  dekoMesh.visible = false;
  werk.add(fluessig, werkEis, stuecke, dekoMesh, huelle);
  for (const o of [fluessig, werkEis, stuecke, dekoMesh, huelle]) o.castShadow = false;
  geos.push(fluessigGeo, stueckGeo);
  const eisCache = new Map();

  // Strahl aus Flasche oder Hahn, und was beim Klicken ins Glas fliegt
  const strahlGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, -0.5, 0);
  const strahl = new THREE.Mesh(strahlGeo, strahlM);
  strahl.visible = false;
  strahl.castShadow = false;
  const flugGeo = new THREE.SphereGeometry(0.017, 8, 6);
  const flieger = new THREE.Mesh(flugGeo, flugM);
  flieger.visible = false;
  flieger.castShadow = false;
  gruppe.add(strahl, flieger);
  geos.push(strahlGeo, flugGeo);

  // ── Zustand ──
  let meinSlot = null;
  let typ = null;
  let pegel = 0; // Oberfläche des Inhalts (Höhe im Glas)
  let dekoKey = "";
  let wartet = null; // { slot, m }: nach dem Wegkippen zeigen
  /** Was sich gerade bewegt: key → { key, slot, a (0 Ruhe … 1 bei der Arbeit), ziel } */
  const bewegt = new Map();
  /** Was man hält: { art, id, slot, key, t (s gehalten in Pose) } */
  let halt = null;
  let zapfA = 0;
  let zapfZiel = 0;
  let zapfZurueck = 0; // so lange (s) bleibt das Glas nach dem Zapfen noch unter dem Hahn
  let glasFlug = null; // { von: Vector3, t }
  let kipp = null; // { von: Vector3, t }
  let wurf = null; // { von: Vector3, t }
  let nah = true;
  const MITTE = new THREE.Vector3(19.4, 1.5, (plaetze[0].z + plaetze[plaetze.length - 1].z) / 2);

  const matteOrt = (slot, out) => out.set(MATTE.x, MATTE.y, plaetze[slot].z);
  const hahnOrt = (slot, out) => out.set(HAHN.x, TROPF_Y, plaetze[slot].z + FASS.dz);
  const formJetzt = () => GLAS_FORM[typ] || GLAS_FORM.pint;
  /** Wo der Inhalt oben steht (Welt-y) — für Strahl und Flieger. */
  const pegelWelt = () => werk.position.y + pegel;

  function setzeTyp(id) {
    typ = id;
    huelle.geometry = schalenGeo[id];
    werkGlasM.color.set(id === "trichter" ? "#ff8a1f" : "#dff2ff");
    werkGlasM.opacity = id === "trichter" ? 0.55 : 0.3;
    dekoKey = "";
  }

  function ring(basis, f, a, farbe) {
    const y = innenY(f, a);
    const r = innenR(f, a) * 0.95;
    for (let j = 0; j <= RS; j += 1) {
      const o = (basis + j) * 3;
      fPos[o] = r * COS[j];
      fPos[o + 1] = y;
      fPos[o + 2] = r * SIN[j];
      fNor[o] = COS[j];
      fNor[o + 1] = 0.12;
      fNor[o + 2] = SIN[j];
      fCol[o] = farbe.r;
      fCol[o + 1] = farbe.g;
      fCol[o + 2] = farbe.b;
    }
  }
  function setzeFluessig(m) {
    const f = formJetzt();
    const stand = Math.min(1, fuellstand(m));
    const lagen = stand >= 0.004 ? schichtenVon(m) : [];
    pegel = innenY(f, lagen.length ? stand : 0);
    if (!lagen.length) {
      fluessig.visible = false;
      return;
    }
    const stufenSet = new Set([0, stand]);
    for (const l of lagen) if (l.bis > 0.002 && l.bis < stand - 0.002) stufenSet.add(l.bis);
    for (const k of f.knoten) if (k > 0.002 && k < stand - 0.002) stufenSet.add(k);
    const stufen = [...stufenSet].sort((a, b) => a - b).slice(0, MAX_STREIFEN + 1);
    let s = 0;
    for (; s < stufen.length - 1; s += 1) {
      const mitte = (stufen[s] + stufen[s + 1]) / 2;
      const lage = lagen.find((l) => l.bis >= mitte - 1e-6) || lagen[lagen.length - 1];
      _c.set(lage.farbe);
      const b = DECKEL_V + s * 2 * (RS + 1);
      ring(b, f, stufen[s], _c);
      ring(b + RS + 1, f, stufen[s + 1], _c);
    }
    // Deckel in der Farbe der obersten Lage (beim Bier: Schaum)
    const oberste = lagen.find((l) => l.bis >= stand - 1e-6) || lagen[lagen.length - 1];
    _c.set(oberste.farbe);
    ring(1, f, stand, _c);
    const y = innenY(f, stand);
    fPos.set([0, y, 0], 0);
    for (let j = 0; j < DECKEL_V; j += 1) fNor.set([0, 1, 0], j * 3);
    for (let j = 0; j < DECKEL_V; j += 1) _c.toArray(fCol, j * 3);
    fluessigGeo.attributes.position.needsUpdate = true;
    fluessigGeo.attributes.normal.needsUpdate = true;
    fluessigGeo.attributes.color.needsUpdate = true;
    fluessigGeo.setDrawRange(0, RS * 3 + s * RS * 6);
    fluessig.visible = true;
  }

  function eisGeo(id, art) {
    const key = `${id}:${art}`;
    if (eisCache.has(key)) return eisCache.get(key);
    const f = GLAS_FORM[id];
    const r0 = zufall(id.length * 31 + art.length);
    const teile = [];
    if (art === "wuerfel") {
      const n = id === "shot" ? 1 : id === "schale" ? 3 : 5;
      for (let k = 0; k < n; k += 1) {
        const a = n === 1 ? 0.35 : 0.12 + (0.6 * k) / (n - 1);
        const r = innenR(f, a) * 0.42;
        const w = Math.min(0.028, Math.max(0.012, innenR(f, a) * 0.55));
        teile.push(new THREE.BoxGeometry(w, w, w).rotateY(r0() * 3).rotateX((r0() - 0.5) * 0.8).translate(Math.cos(k * 2.4) * r, innenY(f, a) + w * 0.3, Math.sin(k * 2.4) * r));
      }
    } else {
      for (let k = 0; k < 26; k += 1) {
        const a = 0.04 + r0() * 0.76;
        const r = innenR(f, a) * 0.72 * Math.sqrt(r0());
        const w = 0.008 + r0() * 0.007;
        const wi = r0() * Math.PI * 2;
        teile.push(new THREE.BoxGeometry(w, w * 0.8, w).rotateY(r0() * 3).rotateZ(r0()).translate(Math.cos(wi) * r, innenY(f, a), Math.sin(wi) * r));
      }
    }
    const g = verschmelze(teile, "Eis im Glas");
    eisCache.set(key, g);
    geos.push(g);
    return g;
  }

  const STUECK = {
    limette: { s: [0.016, 0.011, 0.012], farbe: "#7fd34a" },
    minze: { s: [0.017, 0.004, 0.01], farbe: "#2fa04f" },
    zucker: { s: [0.009, 0.009, 0.009], farbe: "#c9934a" },
    bohnen: { s: [0.0075, 0.005, 0.006], farbe: DEKO.bohnen.farbe },
  };
  function setzeStuecke(m) {
    const f = formJetzt();
    let n = 0;
    const setze = (art, x, y, z, dreh) => {
      if (n >= 32) return;
      const st = STUECK[art];
      _q.setFromEuler(_e.set(dreh * 0.7, dreh * 2.1, dreh * 0.4));
      stuecke.setMatrixAt(n, _m.compose(_p.set(x, y, z), _q, _s.set(...st.s)));
      stuecke.setColorAt(n, _c.set(st.farbe));
      n += 1;
    };
    let k = 0;
    for (const art of ["limette", "minze", "zucker"]) {
      const anz = Math.min(9, Math.round(m.drink.zutaten[art] || 0));
      for (let i = 0; i < anz; i += 1, k += 1) {
        const a = 0.02 + Math.floor(k / 4) * 0.08;
        const r = innenR(f, a) * 0.5;
        setze(art, Math.cos(k * 2.3) * r, innenY(f, a) + 0.008, Math.sin(k * 2.3) * r, k + 1);
      }
    }
    if (m.drink.deko.includes("bohnen")) {
      const a = Math.max(0.02, (pegel - f.y0) / (f.y1 - f.y0));
      const r = innenR(f, Math.min(1, a)) * 0.35;
      for (let i = 0; i < 3; i += 1) setze("bohnen", Math.cos(i * 2.1) * r, pegel + 0.003, Math.sin(i * 2.1) * r, i + 7);
    }
    stuecke.count = n;
    stuecke.instanceMatrix.needsUpdate = true;
    if (stuecke.instanceColor) stuecke.instanceColor.needsUpdate = true;
  }

  function setzeDeko(m) {
    const liste = m.drink.deko.filter((d) => d !== "bohnen");
    const key = `${typ}|${liste.join(",")}`;
    if (key === dekoKey) return;
    dekoKey = key;
    if (!liste.length) {
      dekoMesh.visible = false;
      return;
    }
    const f = formJetzt();
    const rand = f.rand;
    const ob = f.oben;
    const teile = [];
    for (const id of liste) {
      const farbe = DEKO[id].farbe;
      if (id === "schirmchen") {
        const neig = -0.38;
        const lang = 0.13;
        const mitte = new THREE.Vector3(rand * 0.3, ob + 0.005, -rand * 0.25);
        const richt = new THREE.Vector3(-Math.sin(neig), Math.cos(neig), 0);
        teile.push(farbig(new THREE.CylinderGeometry(0.0018, 0.0018, lang, 5).rotateZ(neig).translate(mitte.x, mitte.y, mitte.z), "#e8d8b0"));
        const top = mitte.clone().addScaledVector(richt, lang / 2);
        teile.push(farbig(new THREE.ConeGeometry(0.038, 0.022, 12).rotateZ(neig).translate(top.x, top.y, top.z), farbe));
      } else if (id === "orange") {
        const w = Math.PI * 0.75;
        teile.push(farbig(new THREE.CylinderGeometry(0.032, 0.032, 0.006, 16).rotateX(Math.PI / 2).rotateY(-w).translate(Math.cos(w) * rand, ob - 0.01, Math.sin(w) * rand), farbe));
      } else if (id === "kirsche") {
        const w = Math.PI * 1.22;
        const x = Math.cos(w) * rand * 0.92;
        const z = Math.sin(w) * rand * 0.92;
        teile.push(farbig(new THREE.SphereGeometry(0.014, 10, 8).translate(x, ob + 0.006, z), farbe));
        teile.push(farbig(new THREE.CylinderGeometry(0.0015, 0.0015, 0.03, 4).rotateZ(0.4).translate(x + 0.005, ob + 0.026, z), "#5b7a2a"));
      } else if (id === "minzzweig") {
        for (let k = 0; k < 3; k += 1) {
          const w = Math.PI * 0.35 + k * 0.5;
          teile.push(farbig(new THREE.SphereGeometry(0.022, 6, 4).scale(1.4, 0.25, 0.7).rotateZ(0.7 - k * 0.3).rotateY(w).translate(Math.cos(w) * rand * 0.45, ob + 0.016 + k * 0.008, Math.sin(w) * rand * 0.45), k % 2 ? "#2fa04f" : "#3cb85c"));
        }
      } else if (id === "ananasstueck") {
        const w = Math.PI * 1.12;
        teile.push(farbig(new THREE.BoxGeometry(0.046, 0.034, 0.018).rotateZ(0.35).rotateY(-w).translate(Math.cos(w) * rand, ob - 0.004, Math.sin(w) * rand), farbe));
      }
    }
    const alt = dekoMesh.geometry;
    dekoMesh.geometry = verschmelze(teile, "Deko am Glas");
    alt.dispose();
    dekoMesh.visible = true;
  }

  // ── Bewegungen ──
  function lege(d, ort, quat) {
    d.mesh.setMatrixAt(d.i, _m.compose(ort, quat, d.skal));
    d.mesh.instanceMatrix.needsUpdate = true;
    if (d.etikett) {
      d.etikett.setMatrixAt(d.i, _m);
      d.etikett.instanceMatrix.needsUpdate = true;
    }
  }
  /** Pose einer Sache bei der Arbeit (a = 1): Flasche über dem Glas, Shaker darüber, Löffel im Glas, Hebel gezogen. */
  function arbeitsPose(key, d, zeit, outP, outQ) {
    const f = formJetzt();
    const g = werk.position;
    if (key.startsWith("flasche:")) {
      // die Öffnung knapp über dem Rand, der Hals zur Schicht hin geneigt
      const rand = g.y + f.oben;
      const sx = -Math.sin(KIPPWINKEL);
      const sy = Math.cos(KIPPWINKEL);
      outP.set(g.x + 0.012 - sx * d.spitze, rand + 0.035 - sy * d.spitze, g.z);
      outQ.setFromAxisAngle(_a.set(0, 0, 1), KIPPWINKEL);
    } else if (key === "technik:shaken") {
      const t = zeit * 26;
      outP.set(g.x - 0.02 + Math.sin(t + 1.3) * 0.012, g.y + f.oben + 0.06 + Math.sin(t) * 0.035, g.z + 0.15);
      outQ.setFromAxisAngle(_a.set(0, 0, 1), 0.25 + Math.sin(t) * 0.16);
    } else if (key === "technik:ruehren") {
      const w = zeit * 10;
      const r = innenR(f, 0.05) * 0.45;
      outP.set(g.x + Math.cos(w) * r, g.y + f.y0 + 0.012, g.z + Math.sin(w) * r);
      outQ.setFromAxisAngle(_a.set(0, 0, 1), 0.2);
    } else if (key === "hebel") {
      outP.copy(d.ort);
      outQ.setFromAxisAngle(_a.set(0, 0, 1), 0.6);
    }
  }
  function bewege(key, slot, ziel) {
    const k = `${slot}|${key}`;
    const b = bewegt.get(k);
    if (b) b.ziel = ziel;
    else if (ziel > 0) bewegt.set(k, { key, slot, a: 0, ziel });
  }
  const aVon = (key, slot) => bewegt.get(`${slot}|${key}`)?.a || 0;

  function strahlZeigen(von, farbe) {
    const bis = pegelWelt();
    const lang = von.y - bis;
    if (lang <= 0.005) {
      strahl.visible = false;
      return;
    }
    strahl.position.copy(von);
    strahl.scale.set(0.0055, lang, 0.0055);
    strahlM.color.set(farbe);
    strahl.visible = true;
  }

  const KIPP_S = 0.6;
  const FLUG_S = 0.35;
  const WURF_S = 0.28;

  function update(dt, zeit, kamera) {
    const jetztNah = !kamera || kamera.position.distanceToSquared(MITTE) < DETAIL_WEIT * DETAIL_WEIT;
    if (jetztNah !== nah) {
      nah = jetztNah;
      for (const o of detail) o.visible = nah;
    }
    if (!bewegt.size && !glasFlug && !kipp && !wurf && zapfA === 0 && zapfZiel === 0 && !halt && !strahl.visible) return;
    const schritt = dt / HEBEN;
    strahl.visible = false;

    // das Glas: kippt in die Spüle, fliegt vom Regal, gleitet unter den Hahn — sonst steht es auf der Matte
    if (meinSlot !== null) {
      if (zapfZiel === 0 && zapfZurueck > 0) zapfZurueck = Math.max(0, zapfZurueck - dt);
      const zz = zapfZiel || (zapfZurueck > 0 ? 1 : 0);
      zapfA = zz > zapfA ? Math.min(zz, zapfA + schritt) : Math.max(zz, zapfA - schritt);
      matteOrt(meinSlot, _v);
      if (kipp) {
        kipp.t += dt;
        const p = Math.min(1, kipp.t / KIPP_S);
        const hin = sanft(Math.min(1, p / 0.45));
        _w.set((SPUELE.x0 + SPUELE.x1) / 2, STEH + 0.16, plaetze[meinSlot].z + (SPUELE.dz0 + SPUELE.dz1) / 2);
        werk.position.lerpVectors(kipp.von, _w, hin);
        werk.position.y += Math.sin(hin * Math.PI) * 0.1;
        werk.rotation.set(sanft(Math.max(0, (p - 0.4) / 0.6)) * 1.9, 0, 0);
        fluessig.visible = fluessig.visible && p < 0.7;
        if (p >= 1) {
          kipp = null;
          werk.rotation.set(0, 0, 0);
          werk.visible = false;
          typ = null;
          if (wartet) {
            const w = wartet;
            wartet = null;
            zeige(w.slot, w.m);
          }
        }
      } else if (glasFlug) {
        glasFlug.t += dt;
        const p = sanft(Math.min(1, glasFlug.t / FLUG_S));
        werk.position.lerpVectors(glasFlug.von, _v, p);
        werk.position.y += Math.sin(p * Math.PI) * 0.12;
        if (glasFlug.t >= FLUG_S) glasFlug = null;
      } else {
        hahnOrt(meinSlot, _w);
        const p = sanft(zapfA);
        werk.position.lerpVectors(_v, _w, p);
        werk.position.y += Math.sin(p * Math.PI) * 0.08;
      }
    }

    // was man hält: es läuft (in der Pose), oder Shaken/Rühren zählt
    if (halt) {
      if (halt.art === "flasche") {
        if (aVon(halt.key, halt.slot) >= 1) {
          const d = dinge[halt.slot][halt.key];
          arbeitsPose(halt.key, d, zeit, _p, _q);
          _w.set(0, d.spitze, 0).applyQuaternion(_q).add(_p);
          strahlZeigen(_w, ZUTATEN[halt.id].farbe);
          onFluss("flasche", halt.id, dt);
        }
      } else if (halt.art === "zapfen") {
        if (zapfA >= 1 && aVon("hebel", halt.slot) >= 1) {
          strahlZeigen(_w.set(HAHN.x, HAHN.y, plaetze[halt.slot].z + FASS.dz), "#e3a224");
          onFluss("zapfen", "bier", dt);
        }
      } else if (halt.art === "technik" && aVon(halt.key, halt.slot) >= 1) {
        halt.t += dt;
        if (halt.t >= technikDauer(halt.id)) {
          const fertig = halt.id;
          bewege(halt.key, halt.slot, 0);
          halt = null;
          onFertig(fertig);
        }
      }
    }

    // Flaschen, Shaker, Löffel, Hebel zwischen Ruhe und Arbeit
    for (const [k, b] of bewegt) {
      b.a = b.ziel > b.a ? Math.min(b.ziel, b.a + schritt) : Math.max(b.ziel, b.a - schritt * 1.1);
      const d = dinge[b.slot][b.key];
      if (b.a <= 0 && b.ziel <= 0) {
        lege(d, d.ort, d.quat);
        bewegt.delete(k);
        continue;
      }
      arbeitsPose(b.key, d, zeit, _p, _q);
      const p = sanft(b.a);
      _w.lerpVectors(d.ort, _p, p);
      if (b.key !== "hebel") _w.y += Math.sin(p * Math.PI) * 0.1;
      lege(d, _w, _q2.slerpQuaternions(d.quat, _q, p));
    }

    // was beim Klicken ins Glas fliegt
    if (wurf) {
      wurf.t += dt;
      const p = Math.min(1, wurf.t / WURF_S);
      const f = formJetzt();
      _w.set(werk.position.x, werk.position.y + f.oben + 0.02, werk.position.z);
      flieger.position.lerpVectors(wurf.von, _w, p);
      flieger.position.y += Math.sin(p * Math.PI) * 0.12;
      flieger.visible = p < 1;
      if (p >= 1) wurf = null;
    }
  }

  // ── Was die Szene ruft ──
  /** Ziel unter dem Strahl an der eigenen Station (ray: THREE.Ray, auge: Vector3 der eigenen Figur). */
  function ziel(ray, slot, auge) {
    const liste = ziele[slot];
    if (!liste) return null;
    let bestes = null;
    let bestW = Infinity;
    for (const z of liste) {
      if (!ray.intersectBox(z.box, _v)) continue;
      const w = _v.distanceToSquared(ray.origin);
      if (w >= bestW || _v.distanceTo(auge) > REICHWEITE) continue;
      bestW = w;
      bestes = z;
    }
    return bestes ? { key: bestes.key, art: bestes.art, id: bestes.id, text: bestes.text, halten: bestes.halten } : null;
  }
  /** Gedrückt halten beginnt (Flasche, Zapfhahn, Shaken, Rühren). */
  function halten(slot, art, id) {
    loslassen();
    if (kipp) return false;
    zapfZurueck = 0;
    const key = `${art}:${id}`;
    if (art === "zapfen") {
      zapfZiel = 1;
      bewege("hebel", slot, 1);
    } else if (dinge[slot]?.[key]) bewege(key, slot, 1);
    else return false;
    halt = { art, id, slot, key, t: 0 };
    return true;
  }
  /** Losgelassen: alles geht an seinen Platz. → was man gehalten hat (oder null) */
  function loslassen() {
    if (!halt) return null;
    const h = halt;
    halt = null;
    if (h.art === "zapfen") {
      zapfZiel = 0;
      zapfZurueck = 0.35;
      bewege("hebel", h.slot, 0);
    } else bewege(h.key, h.slot, 0);
    strahl.visible = false;
    return { art: h.art, id: h.id, anteil: h.art === "technik" ? Math.min(1, h.t / technikDauer(h.id)) : 1 };
  }
  /** Ein neues Glas vom Regal holen (die Szene hat es in ../mixen.js schon genommen). */
  function nimmGlas(slot, id) {
    const i = REGAL.indexOf(id);
    if (i < 0) return;
    glasFlug = { von: new THREE.Vector3(REGAL_X, BRETT, plaetze[slot].z + regalDz(i)), t: 0 };
    zapfA = 0;
    werk.position.copy(glasFlug.von);
  }
  /** Eis, Stück oder Deko fliegt ins Glas. */
  function wirf(slot, art, id) {
    const p = plaetze[slot];
    let von = null;
    let farbe = "#ffffff";
    if (art === "eis") {
      von = new THREE.Vector3((EIS_X[0] + EIS_X[1]) / 2, STEH + 0.08, p.z + (EIS_ORT[id].z0 + EIS_ORT[id].z1) / 2);
      farbe = "#d4f1ff";
    } else if (art === "stueck") {
      von = new THREE.Vector3(SCHALE_X, STEH + 0.05, p.z + SCHALEN[id]);
      farbe = ZUTATEN[id].farbe;
    } else if (art === "deko") {
      von = new THREE.Vector3(DEKO_X, STEH + 0.05, p.z + dekoDz(DEKO_IDS.indexOf(id)));
      farbe = DEKO[id].farbe;
    }
    if (!von) return;
    flugM.color.set(farbe);
    flieger.position.copy(von);
    flieger.visible = true;
    wurf = { von, t: 0 };
  }
  /** Wegkippen: das Glas fährt in die Spüle und kippt (danach zeigt zeige(), was die Szene inzwischen hat). */
  function kippe(slot) {
    loslassen();
    if (meinSlot !== slot || !werk.visible) return;
    glasFlug = null;
    zapfA = 0;
    zapfZiel = 0;
    kipp = { von: werk.position.clone(), t: 0 };
  }
  /** Zeigen, was im Glas ist (m: Stand aus ../mixen.js), an Station slot — null: kein Glas zu sehen. */
  function zeige(slot, m) {
    if (kipp) {
      wartet = { slot, m };
      return;
    }
    if (slot !== meinSlot) {
      loslassen();
      glasFlug = null;
      zapfA = 0;
      zapfZiel = 0;
    }
    meinSlot = slot;
    if (slot === null || !m?.drink?.glas || !GLAS_FORM[m.drink.glas]) {
      werk.visible = false;
      typ = null;
      return;
    }
    if (typ !== m.drink.glas) setzeTyp(m.drink.glas);
    if (!werk.visible && !glasFlug) {
      matteOrt(slot, werk.position);
      werk.rotation.set(0, 0, 0);
    }
    werk.visible = true;
    setzeFluessig(m);
    if (m.drink.eis) {
      werkEis.geometry = eisGeo(typ, m.drink.eis);
      werkEis.visible = true;
    } else werkEis.visible = false;
    setzeStuecke(m);
    setzeDeko(m);
  }

  return {
    gruppe,
    ziel,
    halten,
    loslassen,
    nimmGlas,
    wirf,
    kippe,
    zeige,
    update,
    /** Wie weit Shaken/Rühren ist (0…1) — für die Anzeige; sonst null. */
    haltStand: () => (halt ? { art: halt.art, id: halt.id, anteil: halt.art === "technik" ? Math.min(1, halt.t / technikDauer(halt.id)) : null } : null),
    /** Für den Prüfstand. */
    _stand: () => ({
      slot: meinSlot,
      typ,
      sichtbar: werk.visible,
      ort: werk.visible ? [werk.position.x, werk.position.y, werk.position.z].map((v) => Math.round(v * 1000) / 1000) : null,
      pegel: Math.round(pegel * 1000) / 1000,
      streifen: fluessig.visible ? (fluessigGeo.drawRange.count - RS * 3) / (RS * 6) : 0,
      stuecke: stuecke.count,
      eis: werkEis.visible,
      deko: dekoMesh.visible ? dekoKey : null,
      halt: halt ? halt.key : null,
      bewegt: [...bewegt.keys()],
      nah,
    }),
    /** Für den Prüfstand: Mitte eines Ziels (zum Hinschauen). */
    _zielMitte: (slot, key) => {
      const z = ziele[slot]?.find((x) => x.key === key);
      return z ? z.box.getCenter(new THREE.Vector3()) : null;
    },
    _ziele: (slot) => (ziele[slot] || []).map((z) => z.key),
    dispose() {
      gruppe.removeFromParent();
      const alt = dekoMesh.geometry;
      for (const g of new Set([...geos, werkEis.geometry, alt])) g.dispose();
      for (const m of inst) m.dispose?.();
      stuecke.dispose?.();
      for (const m of mats) m.dispose();
      for (const t of texs) t.dispose();
    },
  };
}
