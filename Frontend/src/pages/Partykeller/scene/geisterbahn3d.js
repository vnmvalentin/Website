// scene/geisterbahn3d.js — die Geisterbahn auf der Festwiese (Runde 71; in Runde 73 neu gebaut — Nutzer: „Besseres
// Design was auch gut reinpasst (Schriftzug sieht komisch aus …) … lights out komplett raus lassen“, „keine
// überlappenden texturen, sachen auf dem fahrweg die nicht hingehören, bessere atmosphäre (maybe nebel), schienen
// besser … mehr mit der umgebung arbeiten (können auch screens sein mit friedhof wie beim illusionswürfel)“).
// Was wo liegt und wann ein Wagen wo ist: ../geisterbahn.js.
//
// Oben: eine Kirmes-Geisterbahn im Comic-Stil der Festwiese — bemalte Vorderwand mit Türmen und Giebel, Mond,
// Fledermäusen und Totenkopf, darüber der Schriftzug aus einzelnen ausgesägten Buchstaben (wackeln wie auf der Kirmes),
// Glühbirnen an der Kante, oben ein riesiger Bettlaken-Geist, der winkt, am rechten Turm eine Spinne am Faden. Zwei
// Schwingtüren (bemalt als Maul), Bahnsteig, Kasse links, Gleis mit Schienenprofil auf Schwellen und Schotter, sechs Wagen.
//
// Unten (erst beim Einsteigen gebaut, nur gezeichnet, solange man drin sitzt): acht Räume — Fenstergang mit drei
// Fenstern auf einen Friedhof bei Nacht (ein Shader wie die Welten im Illusionswürfel: jeder Bildpunkt rechnet den Blick
// von der Kamera durchs Glas, mit Tiefe in Schichten — Zaun, Grabsteine, Bäume, Kapelle, Hügel, Mond, ziehende Wolken,
// Bodennebel, Blitze), Spiegelsaal (hinter den Spiegeln eine gespiegelte Kopie des Raums mit dem eigenen Wagen — ohne
// einen selbst), Wirbeltunnel (eine bemalte Röhre dreht sich um die Brücke), Spinnenhöhle, Quetschgang, Gruft, falscher
// Ausgang. Dazu Nebel: in jedem Material der Räume ein Tiefennebel (eigener Zusatz im Shader, damit die übrige Szene
// nicht neu übersetzt werden muss) und Bodennebel aus ziehenden Schichten.
//
// Keine neuen Lichter (ihre Zahl bestimmt die Shader): Alles ist MeshBasicMaterial, das Licht von Kerzen, Fackeln und
// Lampen ist in die Farben der Ecken eingerechnet; je Raum lässt eine Zahl (licht[raum]) alles heller oder dunkler
// werden. Die Figuren der Mitfahrenden werden nur fürs Zeichnen dunkler gestellt (vorRender/nachRender).
// Nichts aus Lights Out: keine Modelle, keine Bilder, keine Klänge von dort.
//
// BAUREGEL (docs/ARBEITSWEISE-SPIELE.md, _flaechen): keine zwei Flächen in derselben Ebene. Wände stoßen stumpf an,
// Rahmen stecken ineinander statt aufeinander zu liegen, Bilder liegen 1–2 cm vor ihrer Wand, Deckel stehen über.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { AUFZUEGE, AUSSTIEG, GEISTER, KULISSE, RAEUME, UNTEN_HUELLE, WAGEN_MASS, TAKT, aufzugStand, oeffnungen, ortBei, raumBei, strecke, streckeBei, tuerWinkel, waende, wagenOrt } from "../geisterbahn.js";
import { baueSchrecks, geistForm, matcapBild, rohr, spinneForm } from "./geisterSchreck3d.js";

const G = GEISTER;
const H = G.haus;
const TIEF = G.tief;
const BODEN = G.boden;
/** Vorderwand: steht 40 cm über das Haus hinaus, mit Türmen bis 8,6 m */
const FASSADE = { x0: H.x0 - 0.4, x1: H.x1 + 0.4, dick: 0.15, hoch: 8.6 };
/** Höhe des Galgens am rechten Turm (dort hängt die Spinne am Faden) */
const TURM_GALGEN = 7.9;
/** Innenmaße des Hauses (Wände 15 cm) */
const INNEN = { x0: H.x0 + 0.15, x1: H.x1 - 0.15, z0: H.z0 + 0.15, z1: H.z1 - FASSADE.dick, decke: H.hoch - 0.15 };
const SCHACHT = Object.fromEntries(RAEUME.filter((q) => q.schacht).map((q) => [q.name, q]));
const R = Object.fromEntries(RAEUME.map((q) => [q.name, q]));
const auf = (h) => TIEF + h;
const SCHRIFT = '700 200px Fredoka, "Arial Black", sans-serif';

/** Farbe als [r, g, b] linear. */
const lin = (hex) => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};

// ── Licht in den Räumen (Grundlicht + Lampen; Lampen wirken auch durch die Öffnungen in die Nachbarräume) ──
// art: kerze (kleine Flamme), fackel (große Flamme), birne (Glühbirne am Kabel), keine (nur Licht: Mond durchs Fenster,
// Schein der Tür)
const FL = KULISSE.fenster;
const SPG = KULISSE.spiegel;
const TUER = KULISSE.tuer;
const WIRBEL = KULISSE.wirbel;
export const LICHT = {
  schachtA: { grund: [0.045, 0.028, 0.03], lampen: [{ x: R.schachtA.x0 + 0.2, y: auf(3.4), z: AUFZUEGE.A.z, c: "#ff4a2a", r: 4.6, s: 1.1, art: "birne" }] },
  fenster: {
    grund: [0.016, 0.02, 0.032],
    lampen: [
      ...FL.map((f) => ({ x: R.fenster.x0 - 0.6, y: auf(1.9), z: f.z, c: "#9db8ff", r: 4.4, s: 1.05, art: "keine" })),
      ...[-59.2, -62.7, -66.5, -70.3].map((z) => ({ x: R.fenster.x1 - 0.12, y: auf(2.1), z, c: "#ffb060", r: 2.6, s: 0.7, art: "kerze" })),
    ],
  },
  spiegel: { grund: [0.02, 0.016, 0.014], lampen: [18.2, 21.0, 23.8, 26.6].map((x) => ({ x, y: auf(2.05), z: R.spiegel.z1 - 0.12, c: "#ffb868", r: 3.4, s: 0.85, art: "kerze" })) },
  wirbel: { grund: [0.03, 0.015, 0.04], lampen: [{ x: 33.8, y: auf(3.7), z: WIRBEL.z, c: "#b46bff", r: 6, s: 0.5, art: "keine" }] },
  spinnen: {
    grund: [0.012, 0.02, 0.01],
    lampen: [
      { x: 39.7, y: auf(3.8), z: R.spinnen.z0 + 0.6, c: "#8cff5a", r: 5.2, s: 0.9, art: "birne" },
      { x: 45.3, y: auf(3.8), z: -70.0, c: "#8cff5a", r: 5, s: 0.8, art: "birne" },
    ],
  },
  // (je eine Birne an den Enden des Gangs — dazwischen senkt sich die Deckenplatte)
  quetsch: { grund: [0.012, 0.01, 0.008], lampen: [-68.85, -64.25].map((z) => ({ x: KULISSE.quetsch.x, y: auf(2.75), z, c: "#ffd890", r: 3.4, s: 0.85, art: "birne" })) },
  gruft: {
    grund: [0.012, 0.014, 0.02],
    lampen: [
      ...[33.4, 38.0, 43.6].map((x) => ({ x, y: auf(2.5), z: R.gruft.z1 - 0.15, c: "#ff9a40", r: 4.2, s: 1.0, art: "fackel" })),
      { x: R.gruft.x1 - 0.15, y: auf(2.5), z: -61.0, c: "#ff9a40", r: 3.6, s: 0.8, art: "fackel" },
      { x: 37.0, y: auf(4.6), z: -60.8, c: "#7fa0d8", r: 4.5, s: 0.45, art: "keine" },
    ],
  },
  falsch: {
    grund: [0.014, 0.012, 0.01],
    lampen: [
      { x: R.falsch.x0 + 0.4, y: auf(1.3), z: TUER.z, c: "#ffcf8a", r: 7, s: 1.5, art: "keine" },
      { x: R.falsch.x0 + 0.14, y: auf(3.05), z: TUER.z, c: "#9dff8a", r: 2.4, s: 0.6, art: "birne" },
    ],
  },
  schachtB: { grund: [0.045, 0.028, 0.03], lampen: [{ x: R.schachtB.x1 - 0.2, y: auf(4.6), z: AUFZUEGE.B.z, c: "#ff4a2a", r: 4.6, s: 1.1, art: "birne" }] },
};
/** Bilder je Raum (Wände, Boden, Decke; null = keine Fläche) */
const LOOK = {
  schachtA: { wand: "stein", boden: "pflaster", decke: null },
  fenster: { wand: "tapete", boden: "holz", decke: "holz" },
  spiegel: { wand: "tapete", boden: "holz", decke: "stein" },
  wirbel: { wand: "stein", boden: null, decke: "stein" },
  spinnen: { wand: "moos", boden: "pflaster", decke: "moos" },
  quetsch: { wand: "stein", boden: "pflaster", decke: "stein" },
  gruft: { wand: "moos", boden: "pflaster", decke: "moos" },
  falsch: { wand: "stein", boden: "pflaster", decke: "stein" },
  schachtB: { wand: "stein", boden: "pflaster", decke: null },
};
const BILDER = {
  stein: "/media/cr3d/tex/old_stone_wall/diff.webp",
  moos: "/media/cr3d/tex/mossy_stone_wall/diff.webp",
  tapete: "/media/cr3d/tex/decrepit_wallpaper/diff.webp",
  pflaster: "/media/cr3d/tex/cobblestone_floor_08/diff.webp",
  holz: "/media/cr3d/tex/weathered_planks/diff.webp",
};
/** Löcher in den Wänden (Fenster, Spiegel, Tür): Wand (achse, wert), Stück (von … bis), Höhe über dem Boden (y0 … y1). */
const LOECHER = {
  fenster: FL.map((f) => ({ achse: "x", wert: R.fenster.x0, von: f.z - f.breit / 2, bis: f.z + f.breit / 2, y0: f.unten, y1: f.oben })),
  spiegel: SPG.map((s) => ({ achse: "z", wert: R.spiegel.z0, von: s.x - s.breit / 2, bis: s.x + s.breit / 2, y0: s.unten, y1: s.oben })),
  falsch: [{ achse: "x", wert: R.falsch.x0, von: TUER.z - TUER.breit / 2, bis: TUER.z + TUER.breit / 2, y0: 0, y1: TUER.hoch }],
};
/** Nachbarn über Öffnungen (für das Licht, das hinüberscheint). */
const NACHBARN = (() => {
  const n = Object.fromEntries(RAEUME.map((q) => [q.name, new Set([q.name])]));
  for (const o of oeffnungen()) {
    n[o.a].add(o.b);
    n[o.b].add(o.a);
  }
  return n;
})();

/** Licht an einem Punkt mit Flächenrichtung n (alle Lampen dieses Raums und seiner Nachbarn) → [r, g, b] */
function lichtBei(raum, x, y, z, nx, ny, nz) {
  const L = LICHT[raum];
  const f = [...L.grund];
  for (const name of NACHBARN[raum]) {
    for (const l of LICHT[name].lampen) {
      const dx = l.x - x;
      const dy = l.y - y;
      const dz = l.z - z;
      const d = Math.hypot(dx, dy, dz);
      if (d >= l.r) continue;
      const zu = d > 1e-4 ? (dx * nx + dy * ny + dz * nz) / d : 1;
      // (auch Flächen, die wegschauen, bekommen etwas — Streulicht)
      const w = (1 - d / l.r) ** 2 * l.s * Math.max(0.18, zu) * (name === raum ? 1 : 0.55);
      const c = l.farbe || (l.farbe = lin(l.c));
      f[0] += c[0] * w;
      f[1] += c[1] * w;
      f[2] += c[2] * w;
    }
  }
  return f.map((v) => Math.min(1.6, v));
}

// ── Nebel: Tiefennebel als Zusatz in jedem Material der Räume (an, solange man drin ist) ──
// (eingerechnet vor der Umrechnung in die Bildschirmfarben: die Nebelfarbe ist linear und wird mit dem Licht des Raums
// heller, in dem die Kamera ist — beim Blitz leuchtet der Nebel auf)
const NEBEL_FARBE = new THREE.Vector3(0.014, 0.017, 0.024);
const NEBEL_U = { uGbNebel: { value: NEBEL_FARBE.clone() }, uGbDichte: { value: 0.12 }, uGbAn: { value: 0 } };
const NEBEL_GLSL = "gl_FragColor.rgb = mix(gl_FragColor.rgb, uGbNebel, uGbAn * (1.0 - exp(-uGbDichte * uGbDichte * vGbTiefe * vGbTiefe)));";
function nebelEinbauen(shader) {
  Object.assign(shader.uniforms, NEBEL_U);
  shader.vertexShader = "varying float vGbTiefe;\n" + shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n\tvGbTiefe = -mvPosition.z;");
  shader.fragmentShader = "uniform vec3 uGbNebel;\nuniform float uGbDichte;\nuniform float uGbAn;\nvarying float vGbTiefe;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", "#include <opaque_fragment>\n\t" + NEBEL_GLSL);
}
const nebelSchluessel = () => "geisterNebel";
/** Material nebelt (Tiefennebel der Geisterbahn). */
function nebel(m) {
  m.onBeforeCompile = nebelEinbauen;
  m.customProgramCacheKey = nebelSchluessel;
  return m;
}

/**
 * Eine ebene Fläche: Ecke o, Kanten u und v (je [x, y, z]), nu × nv Felder, Bildkoordinaten in Metern / masche.
 * Zeigt nach `n` (dreht sich um, wenn u × v andersherum steht). → BufferGeometry mit position, normal, uv
 */
function flaeche(o, u, v, n, { felder = 0.45, masche = 2.4, uvU = null, uvV = null } = {}) {
  const lu = Math.hypot(...u);
  const lv = Math.hypot(...v);
  const nu = Math.max(1, Math.round(lu / felder));
  const nv = Math.max(1, Math.round(lv / felder));
  const pos = [];
  const uv = [];
  const nor = [];
  for (let j = 0; j <= nv; j += 1) {
    for (let i = 0; i <= nu; i += 1) {
      const a = i / nu;
      const b = j / nv;
      pos.push(o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b);
      uv.push((uvU ? uvU(a, b) : a * lu) / masche, (uvV ? uvV(a, b) : b * lv) / masche);
      nor.push(...n);
    }
  }
  const kreuz = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const andersrum = kreuz[0] * n[0] + kreuz[1] * n[1] + kreuz[2] * n[2] < 0;
  const idx = [];
  for (let j = 0; j < nv; j += 1) {
    for (let i = 0; i < nu; i += 1) {
      const a = j * (nu + 1) + i;
      const b = a + 1;
      const c = a + nu + 1;
      const d = c + 1;
      if (andersrum) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Farbe je Ecke aus einer Funktion (x, y, z, nx, ny, nz) → [r, g, b] (Lage in der Welt: die Formen liegen schon dort). */
function faerbe(geo, fn) {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 1) col.set(fn(p.getX(i), p.getY(i), p.getZ(i), n ? n.getX(i) : 0, n ? n.getY(i) : 1, n ? n.getZ(i) : 0), i * 3);
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return geo;
}

/** Nur position/normal/uv/color behalten, indiziert (damit mergeGeometries alles zusammenlegt). */
function sauber(geo, mitFarbe = true) {
  for (const k of Object.keys(geo.attributes)) if (!["position", "normal", "uv", ...(mitFarbe ? ["color"] : [])].includes(k)) geo.deleteAttribute(k);
  if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
  if (!geo.attributes.uv) geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  return geo;
}

/** Kasten als Form an seinem Platz (Mitte x, y, z; Drehung ry), einfarbig über Eckfarben. */
function kastenForm(w, h, d, x, y, z, farbe, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  const c = lin(farbe);
  return faerbe(sauber(g, false), () => c);
}

/** Leinwand → Textur (sRGB). */
function leinwand(b, h, malen) {
  const c = document.createElement("canvas");
  c.width = b;
  c.height = h;
  malen(c.getContext("2d"), b, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.userData.neu = () => {
    malen(c.getContext("2d"), b, h);
    t.needsUpdate = true;
  };
  return t;
}

// Kleiner Zufall mit festem Anfang (die Bilder sehen bei allen gleich aus)
function zufall(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Text mit dicker dunkler Kante (Comic-Schild). */
function kantenText(x, text, px, py, groesse, farbe, { kante = "#140a10", breite = 0.16, schatten = null, max = 0 } = {}) {
  x.font = SCHRIFT.replace("200px", `${groesse}px`);
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.lineJoin = "round";
  if (schatten) {
    x.lineWidth = groesse * breite;
    x.strokeStyle = kante;
    x.strokeText(text, px + groesse * 0.05, py + groesse * 0.06, max || undefined);
    x.fillStyle = schatten;
    x.fillText(text, px + groesse * 0.05, py + groesse * 0.06, max || undefined);
  }
  x.lineWidth = groesse * breite;
  x.strokeStyle = kante;
  x.strokeText(text, px, py, max || undefined);
  x.fillStyle = farbe;
  x.fillText(text, px, py, max || undefined);
}

// ── Bilder der Außenseite (gemalt, einmal beim Aufbau; nach dem Laden der Schrift noch einmal) ──
/** Senkrechte Bretter mit Fugen und Nägeln. */
function malBretter(x, b, h, { grund = [26, 38, 48], breite = 42 } = {}) {
  const z = zufall(7);
  for (let px = 0; px < b; px += breite) {
    const k = 0.78 + z() * 0.36;
    x.fillStyle = `rgb(${(grund[0] * k) | 0}, ${(grund[1] * k) | 0}, ${(grund[2] * k) | 0})`;
    x.fillRect(px, 0, breite - 3, h);
    x.fillStyle = "rgba(0,0,0,0.5)";
    x.fillRect(px + breite - 3, 0, 3, h);
    x.strokeStyle = "rgba(255,255,255,0.05)";
    for (let i = 0; i < 4; i += 1) {
      x.beginPath();
      const sx = px + 4 + z() * (breite - 10);
      x.moveTo(sx, 0);
      x.bezierCurveTo(sx + 6, h * 0.3, sx - 6, h * 0.6, sx + 3, h);
      x.stroke();
    }
    x.fillStyle = "rgba(10,8,8,0.8)";
    for (let py = 30; py < h; py += 220) {
      x.beginPath();
      x.arc(px + 8, py, 2.4, 0, 7);
      x.arc(px + breite - 12, py, 2.4, 0, 7);
      x.fill();
    }
  }
}

/** Fledermaus-Umriss bei (px, py), Spannweite s. */
function malFledermaus(x, px, py, s, farbe = "#0a0c12") {
  x.fillStyle = farbe;
  x.beginPath();
  x.moveTo(px, py);
  x.quadraticCurveTo(px - s * 0.2, py - s * 0.22, px - s * 0.5, py - s * 0.12);
  x.quadraticCurveTo(px - s * 0.38, py - s * 0.02, px - s * 0.4, py + s * 0.08);
  x.quadraticCurveTo(px - s * 0.28, py - s * 0.02, px - s * 0.2, py + s * 0.06);
  x.quadraticCurveTo(px - s * 0.12, py - s * 0.02, px, py + s * 0.08);
  x.quadraticCurveTo(px + s * 0.12, py - s * 0.02, px + s * 0.2, py + s * 0.06);
  x.quadraticCurveTo(px + s * 0.28, py - s * 0.02, px + s * 0.4, py + s * 0.08);
  x.quadraticCurveTo(px + s * 0.38, py - s * 0.02, px + s * 0.5, py - s * 0.12);
  x.quadraticCurveTo(px + s * 0.2, py - s * 0.22, px, py);
  x.fill();
}

/** Vorderwand 15,2 × 8,6 m: Nachtbretter, Mond mit Wolken, Fledermäuse, Turmfenster, Comic-Totenkopf zwischen den Türen,
 * „EINGANG“/„AUSGANG“ über den Türen, unten Grabsteine und Kürbisse. (Der Schriftzug ist eigens ausgesägt, nicht gemalt.) */
function fassadeBild() {
  const W = FASSADE.x1 - FASSADE.x0;
  const B = 1536;
  const Hh = Math.round((B * FASSADE.hoch) / W);
  const px = (mx) => ((mx + W / 2) / W) * B; // Meter ab Mitte → Bildpunkt
  const py = (my) => (1 - my / FASSADE.hoch) * Hh; // Meter über dem Boden → Bildpunkt
  const m = B / W; // Bildpunkte je Meter
  return leinwand(B, Hh, (x) => {
    malBretter(x, B, Hh, { grund: [24, 36, 50], breite: 46 });
    // Himmel oben (die Bretter scheinen durch)
    const g = x.createLinearGradient(0, 0, 0, py(3.5));
    g.addColorStop(0, "rgba(14,18,40,0.72)");
    g.addColorStop(1, "rgba(14,18,40,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, B, py(3.5));
    // Mond hinter dem Giebel, Krater, Wolkenstreifen davor
    x.fillStyle = "#f3e6b0";
    x.beginPath();
    x.arc(px(0), py(6.9), 0.95 * m, 0, 7);
    x.fill();
    x.fillStyle = "rgba(190,170,110,0.55)";
    for (const [dx, dy, r] of [[-0.35, 0.2, 0.18], [0.25, -0.15, 0.13], [0.1, 0.42, 0.09], [-0.1, -0.45, 0.11]]) {
      x.beginPath();
      x.arc(px(dx), py(6.9 + dy), r * m, 0, 7);
      x.fill();
    }
    x.strokeStyle = "rgba(20,26,44,0.9)";
    x.lineCap = "round";
    for (const [y0, w0, d] of [[6.55, 2.4, 0.12], [7.35, 1.8, 0.09]]) {
      x.lineWidth = d * m;
      x.beginPath();
      x.moveTo(px(-w0), py(y0));
      x.bezierCurveTo(px(-w0 / 3), py(y0 + 0.15), px(w0 / 3), py(y0 - 0.15), px(w0), py(y0 + 0.05));
      x.stroke();
    }
    for (const [fx, fy, s] of [[-2.4, 5.6, 0.9], [-1.5, 6.3, 0.6], [2.1, 5.9, 0.75], [2.9, 6.6, 0.5], [-5.2, 4.9, 0.55], [5.0, 5.1, 0.6]]) malFledermaus(x, px(fx), py(fy), s * m);
    // Turmfenster (gelb, mit Gitter), Turmspitzen dunkler
    for (const s of [-1, 1]) {
      const tx = s * (W / 2 - 1.3);
      x.fillStyle = "#ffcf5a";
      x.beginPath();
      x.moveTo(px(tx - 0.32), py(6.2));
      x.lineTo(px(tx - 0.32), py(6.95));
      x.quadraticCurveTo(px(tx), py(7.35), px(tx + 0.32), py(6.95));
      x.lineTo(px(tx + 0.32), py(6.2));
      x.closePath();
      x.fill();
      x.lineWidth = 0.05 * m;
      x.strokeStyle = "#1a1208";
      x.stroke();
      x.beginPath();
      x.moveTo(px(tx), py(6.2));
      x.lineTo(px(tx), py(7.1));
      x.moveTo(px(tx - 0.32), py(6.65));
      x.lineTo(px(tx + 0.32), py(6.65));
      x.stroke();
    }
    // Comic-Totenkopf zwischen den Türen (unter dem Schriftzug)
    {
      const cx = px(0);
      const cy = py(2.05);
      const r = 0.82 * m;
      x.fillStyle = "#efe6cf";
      x.strokeStyle = "#140a10";
      x.lineWidth = 0.09 * m;
      x.beginPath();
      x.ellipse(cx, cy - r * 0.15, r, r * 0.9, 0, Math.PI * 0.95, Math.PI * 2.05);
      x.lineTo(cx + r * 0.55, cy + r * 0.62);
      x.lineTo(cx - r * 0.55, cy + r * 0.62);
      x.closePath();
      x.fill();
      x.stroke();
      // Augenhöhlen mit grünen Lichtern, Nase, Zähne
      for (const s of [-1, 1]) {
        x.fillStyle = "#140a10";
        x.beginPath();
        x.ellipse(cx + s * r * 0.36, cy - r * 0.05, r * 0.25, r * 0.3, s * 0.2, 0, 7);
        x.fill();
        x.fillStyle = "#7dff5a";
        x.beginPath();
        x.arc(cx + s * r * 0.33, cy - r * 0.02, r * 0.07, 0, 7);
        x.fill();
      }
      x.fillStyle = "#140a10";
      x.beginPath();
      x.moveTo(cx, cy + r * 0.2);
      x.lineTo(cx - r * 0.1, cy + r * 0.38);
      x.lineTo(cx + r * 0.1, cy + r * 0.38);
      x.closePath();
      x.fill();
      x.lineWidth = 0.05 * m;
      for (let i = -2; i <= 2; i += 1) {
        x.beginPath();
        x.moveTo(cx + i * r * 0.18, cy + r * 0.45);
        x.lineTo(cx + i * r * 0.18, cy + r * 0.62);
        x.stroke();
      }
      // gekreuzte Knochen dahinter
      x.lineWidth = 0.16 * m;
      x.strokeStyle = "#140a10";
      for (const s of [-1, 1]) {
        x.beginPath();
        x.moveTo(cx - s * r * 1.45, cy - r * 0.9);
        x.lineTo(cx + s * r * 1.45, cy + r * 1.0);
        x.stroke();
      }
      x.lineWidth = 0.09 * m;
      x.strokeStyle = "#efe6cf";
      for (const s of [-1, 1]) {
        x.beginPath();
        x.moveTo(cx - s * r * 1.4, cy - r * 0.86);
        x.lineTo(cx - s * r * 1.02, cy - r * 0.58);
        x.moveTo(cx + s * r * 1.02, cy + r * 0.7);
        x.lineTo(cx + s * r * 1.4, cy + r * 0.96);
        x.stroke();
      }
    }
    // über den Türen: Bänder mit EINGANG / AUSGANG
    for (const [tx, wort, farbe] of [[G.tuerA.x - H.mitte, "EINGANG", "#7dff5a"], [G.tuerB.x - H.mitte, "AUSGANG", "#ff9a2a"]]) {
      x.fillStyle = "#140a10";
      x.fillRect(px(tx - 1.25), py(3.25), 2.5 * m, 0.42 * m);
      kantenText(x, wort, px(tx), py(3.04), Math.round(0.34 * m), farbe, { breite: 0.12, max: 2.3 * m });
    }
    // unten: Grabsteine, Kürbisse und Gras an der Wand entlang
    const z = zufall(31);
    for (let mx = -W / 2 + 0.3; mx < W / 2; mx += 0.55 + z() * 0.5) {
      const h = 0.35 + z() * 0.45;
      const b = 0.25 + z() * 0.2;
      x.fillStyle = z() > 0.3 ? "#3e4a56" : "#4a5662";
      x.strokeStyle = "#0c0e12";
      x.lineWidth = 0.04 * m;
      x.beginPath();
      x.moveTo(px(mx - b), py(0));
      x.lineTo(px(mx - b), py(h - b));
      x.arc(px(mx), py(h - b), b * m, Math.PI, 0);
      x.lineTo(px(mx + b), py(0));
      x.closePath();
      x.fill();
      x.stroke();
      if (z() > 0.55) {
        const kx = mx + 0.35;
        x.fillStyle = "#f08a24";
        x.beginPath();
        x.ellipse(px(kx), py(0.17), 0.22 * m, 0.17 * m, 0, 0, 7);
        x.fill();
        x.stroke();
        x.fillStyle = "#ffd25a";
        x.beginPath();
        x.moveTo(px(kx - 0.1), py(0.22));
        x.lineTo(px(kx - 0.04), py(0.26));
        x.lineTo(px(kx - 0.08), py(0.16));
        x.moveTo(px(kx + 0.1), py(0.22));
        x.lineTo(px(kx + 0.04), py(0.26));
        x.lineTo(px(kx + 0.08), py(0.16));
        x.fill();
      }
    }
    x.fillStyle = "#1f3a22";
    for (let i = 0; i < B; i += 9) x.fillRect(i, py(0.12 + ((i * 7) % 13) / 60), 5, py(0) - py(0.12 + ((i * 7) % 13) / 60));
  });
}

/** Die Buchstaben des Schriftzugs (Bildstreifen, je Buchstabe ein Feld): beinweiß, dicke dunkle Kante, grüner Schatten. */
const SCHRIFTZUG = "GEISTERBAHN";
function buchstabenBild() {
  const n = SCHRIFTZUG.length;
  return leinwand(2048, 256, (x, b, h) => {
    x.clearRect(0, 0, b, h);
    const zelle = b / n;
    for (let i = 0; i < n; i += 1) kantenText(x, SCHRIFTZUG[i], zelle * (i + 0.5) - 4, h * 0.5, 196, "#f3ead0", { schatten: "#4fb83a", breite: 0.13 });
  });
}

/** Schwingtüren: ein Comic-Maul über beide Flügel (oben und unten Zähne), daneben „REIN“. */
function tuerBild() {
  return leinwand(512, 512, (x, b, h) => {
    malBretter(x, b, h, { grund: [70, 22, 30], breite: 64 });
    x.fillStyle = "#140a10";
    x.beginPath();
    x.ellipse(b / 2, h * 0.52, b * 0.4, h * 0.3, 0, 0, 7);
    x.fill();
    x.fillStyle = "#efe6cf";
    for (let i = 0; i < 7; i += 1) {
      const zx = b * 0.16 + i * b * 0.112;
      for (const [y0, s] of [[h * 0.27, 1], [h * 0.77, -1]]) {
        x.beginPath();
        x.moveTo(zx, y0);
        x.lineTo(zx + b * 0.05, y0 + s * h * 0.09);
        x.lineTo(zx + b * 0.1, y0);
        x.closePath();
        x.fill();
      }
    }
    for (const s of [-1, 1]) {
      x.fillStyle = "#ffd25a";
      x.beginPath();
      x.arc(b / 2 + s * b * 0.2, h * 0.13, b * 0.06, 0, 7);
      x.fill();
      x.fillStyle = "#140a10";
      x.beginPath();
      x.arc(b / 2 + s * b * 0.19, h * 0.14, b * 0.025, 0, 7);
      x.fill();
    }
  });
}

/** Wagenfront: Comic-Fledermausgesicht mit großen Augen und Zähnen. */
function wagenBild() {
  return leinwand(256, 192, (x, b, h) => {
    x.fillStyle = "#24182e";
    x.fillRect(0, 0, b, h);
    x.fillStyle = "#3b2a4a";
    x.beginPath();
    x.ellipse(b / 2, h * 0.55, b * 0.42, h * 0.38, 0, 0, 7);
    x.fill();
    for (const s of [-1, 1]) {
      x.fillStyle = "#f3ead0";
      x.beginPath();
      x.ellipse(b / 2 + s * b * 0.16, h * 0.45, b * 0.11, h * 0.15, 0, 0, 7);
      x.fill();
      x.fillStyle = "#e23a2a";
      x.beginPath();
      x.arc(b / 2 + s * b * 0.14, h * 0.48, b * 0.045, 0, 7);
      x.fill();
      x.fillStyle = "#140a10";
      x.beginPath();
      x.arc(b / 2 + s * b * 0.14, h * 0.48, b * 0.02, 0, 7);
      x.fill();
    }
    x.fillStyle = "#140a10";
    x.beginPath();
    x.ellipse(b / 2, h * 0.75, b * 0.2, h * 0.08, 0, 0, Math.PI);
    x.fill();
    x.fillStyle = "#f3ead0";
    for (const s of [-1, 1]) {
      x.beginPath();
      x.moveTo(b / 2 + s * b * 0.1, h * 0.75);
      x.lineTo(b / 2 + s * b * 0.075, h * 0.86);
      x.lineTo(b / 2 + s * b * 0.05, h * 0.75);
      x.fill();
    }
    x.strokeStyle = "#ffcf5a";
    x.lineWidth = 6;
    x.strokeRect(5, 5, b - 10, h - 10);
  });
}

/** Kasse: Schild „KASSE“, im Fenster ein Gerippe mit Mütze, darunter „FREIE FAHRT · ZU ZWEIT“. */
function kasseBild() {
  return leinwand(256, 512, (x, b, h) => {
    malBretter(x, b, h, { grund: [70, 22, 30], breite: 40 });
    x.fillStyle = "#140a10";
    x.fillRect(0, 0, b, h * 0.15);
    kantenText(x, "KASSE", b / 2, h * 0.08, 58, "#ffcf5a", { breite: 0.12 });
    // Fenster mit dem Kassierer
    x.fillStyle = "#2a3a48";
    x.fillRect(b * 0.12, h * 0.22, b * 0.76, h * 0.3);
    x.fillStyle = "#efe6cf";
    x.beginPath();
    x.ellipse(b / 2, h * 0.36, b * 0.15, h * 0.07, 0, 0, 7);
    x.fill();
    x.fillRect(b * 0.4, h * 0.42, b * 0.2, h * 0.04);
    x.fillStyle = "#140a10";
    for (const s of [-1, 1]) {
      x.beginPath();
      x.arc(b / 2 + s * b * 0.06, h * 0.355, b * 0.04, 0, 7);
      x.fill();
    }
    x.fillStyle = "#c8323c";
    x.fillRect(b * 0.33, h * 0.27, b * 0.34, h * 0.035);
    x.strokeStyle = "#ffcf5a";
    x.lineWidth = 6;
    x.strokeRect(b * 0.12, h * 0.22, b * 0.76, h * 0.3);
    kantenText(x, "FREIE FAHRT", b / 2, h * 0.62, 30, "#7dff5a", { breite: 0.14, max: b * 0.9 });
    kantenText(x, "ZU ZWEIT", b / 2, h * 0.7, 30, "#f3ead0", { breite: 0.14 });
  });
}

/** Schindeln fürs Dach. */
function dachBild() {
  return leinwand(256, 256, (x, b, h) => {
    x.fillStyle = "#1c1a24";
    x.fillRect(0, 0, b, h);
    for (let r = 0; r < 8; r += 1) {
      for (let s = -1; s < 9; s += 1) {
        x.fillStyle = `rgb(${46 + ((r * 7 + s * 5) % 4) * 6}, ${34 + ((r + s) % 3) * 5}, ${52 + ((r * 3 + s) % 4) * 6})`;
        x.beginPath();
        x.ellipse(s * 32 + (r % 2 ? 16 : 0) + 16, r * 32 + 22, 15, 18, 0, 0, Math.PI);
        x.fill();
      }
    }
  });
}

/** Wirbeltunnel: Schwarzlicht-Farben auf Schwarz — schräge Streifen (drehen sich wie eine Schraube), Sterne, Augen. */
function wirbelBild() {
  return leinwand(1024, 512, (x, b, h) => {
    x.fillStyle = "#07050c";
    x.fillRect(0, 0, b, h);
    const farben = ["#6cff4a", "#ff3fb4", "#ff9a2a", "#48e0ff"];
    x.lineWidth = 34;
    for (let i = -6; i < 12; i += 1) {
      x.strokeStyle = farben[(i + 12) % 4];
      x.beginPath();
      x.moveTo(i * 120, 0);
      x.bezierCurveTo(i * 120 + 120, h * 0.33, i * 120 + 160, h * 0.66, i * 120 + 300, h);
      x.stroke();
    }
    const z = zufall(5);
    for (let i = 0; i < 70; i += 1) {
      const sx = z() * b;
      const sy = z() * h;
      const r = 6 + z() * 12;
      x.fillStyle = farben[i % 4];
      x.beginPath();
      for (let k = 0; k < 10; k += 1) {
        const a = (k / 10) * Math.PI * 2;
        const rr = k % 2 ? r * 0.45 : r;
        x.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
      }
      x.fill();
    }
    for (let i = 0; i < 14; i += 1) {
      const ax = z() * b;
      const ay = z() * h;
      const r = 16 + z() * 14;
      x.fillStyle = "#f3ead0";
      x.beginPath();
      x.ellipse(ax, ay, r, r * 0.7, 0, 0, 7);
      x.fill();
      x.fillStyle = farben[i % 4];
      x.beginPath();
      x.arc(ax, ay, r * 0.45, 0, 7);
      x.fill();
      x.fillStyle = "#07050c";
      x.beginPath();
      x.arc(ax, ay, r * 0.2, 0, 7);
      x.fill();
    }
  });
}

/** Spinnennetz (durchsichtig außerhalb der Fäden). */
function netzBild() {
  return leinwand(256, 256, (x, b) => {
    x.clearRect(0, 0, b, b);
    x.strokeStyle = "rgba(225,228,235,0.95)";
    x.lineWidth = 2;
    const c = b / 2;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      x.beginPath();
      x.moveTo(c, c);
      x.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c);
      x.stroke();
    }
    for (let r = 12; r < c; r += 13) {
      x.beginPath();
      for (let i = 0; i <= 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        const rr = r * (0.92 + 0.08 * Math.sin(i * 1.7));
        if (i === 0) x.moveTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
        else x.quadraticCurveTo(c + Math.cos(a - 0.26) * rr * 0.9, c + Math.sin(a - 0.26) * rr * 0.9, c + Math.cos(a) * rr, c + Math.sin(a) * rr);
      }
      x.stroke();
    }
  });
}

/** Zerrissener Samtvorhang (durchsichtig an den Rissen). */
function vorhangBild() {
  return leinwand(128, 512, (x, b, h) => {
    x.clearRect(0, 0, b, h);
    const z = zufall(19);
    for (let px = 0; px < b; px += 2) {
      const k = 0.55 + 0.45 * Math.sin(px * 0.25) ** 2;
      x.fillStyle = `rgb(${(110 * k) | 0}, ${(14 * k) | 0}, ${(26 * k) | 0})`;
      const unten = h * (0.82 + 0.18 * z());
      x.fillRect(px, 0, 2, unten);
    }
    x.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 9; i += 1) {
      x.beginPath();
      x.ellipse(z() * b, h * (0.3 + z() * 0.6), 3 + z() * 6, 10 + z() * 30, 0, 0, 7);
      x.fill();
    }
    x.globalCompositeOperation = "source-over";
  });
}

/** Bodennebel: weiche Schwaden (kachelbar). */
function nebelBild() {
  return leinwand(256, 256, (x, b) => {
    x.clearRect(0, 0, b, b);
    const z = zufall(13);
    for (let i = 0; i < 46; i += 1) {
      const px = z() * b;
      const py = z() * b;
      const r = 18 + z() * 46;
      for (const [dx, dy] of [[0, 0], [b, 0], [-b, 0], [0, b], [0, -b]]) {
        const g = x.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, r);
        g.addColorStop(0, `rgba(255,255,255,${0.14 + z() * 0.1})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = g;
        x.fillRect(px + dx - r, py + dy - r, r * 2, r * 2);
      }
    }
  });
}

/** Sprünge im Spiegel (durchsichtig außer den Linien). */
function rissBild() {
  return leinwand(256, 320, (x, b, h) => {
    x.clearRect(0, 0, b, h);
    x.strokeStyle = "rgba(235,240,245,0.9)";
    const z = zufall(23);
    const cx = b * 0.55;
    const cy = h * 0.4;
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2 + z() * 0.3;
      x.lineWidth = 1 + z() * 2;
      x.beginPath();
      x.moveTo(cx, cy);
      let px = cx;
      let py = cy;
      for (let k = 0; k < 5; k += 1) {
        px += Math.cos(a + (z() - 0.5) * 0.5) * (20 + z() * 30);
        py += Math.sin(a + (z() - 0.5) * 0.5) * (20 + z() * 30);
        x.lineTo(px, py);
      }
      x.stroke();
    }
    for (let r = 18; r < 70; r += 22) {
      x.beginPath();
      x.arc(cx, cy, r, 0, 7);
      x.stroke();
    }
  });
}

/** Hinter der falschen Tür: Kirmeslichter in der Ferne, ein Riesenrad, warmes Licht. */
function kirmesBild() {
  return leinwand(256, 320, (x, b, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#ffcf8a");
    g.addColorStop(1, "#ff9a4a");
    x.fillStyle = g;
    x.fillRect(0, 0, b, h);
    x.strokeStyle = "rgba(120,50,20,0.55)";
    x.lineWidth = 3;
    x.beginPath();
    x.arc(b * 0.62, h * 0.42, b * 0.3, 0, 7);
    x.stroke();
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      x.beginPath();
      x.moveTo(b * 0.62, h * 0.42);
      x.lineTo(b * 0.62 + Math.cos(a) * b * 0.3, h * 0.42 + Math.sin(a) * b * 0.3);
      x.stroke();
    }
    const z = zufall(3);
    for (let i = 0; i < 40; i += 1) {
      x.fillStyle = ["#fff6d0", "#ffe08a", "#ffb0c8", "#c8ffd0"][i % 4];
      x.beginPath();
      x.arc(z() * b, h * (0.55 + z() * 0.4), 3 + z() * 5, 0, 7);
      x.fill();
    }
  });
}

/** Schild über der falschen Tür: „AUSGANG“ mit Pfeil nach unten. */
function ausgangBild() {
  return leinwand(512, 128, (x, b, h) => {
    malBretter(x, b, h, { grund: [40, 30, 24], breite: 60 });
    kantenText(x, "AUSGANG ↓", b / 2, h * 0.55, 74, "#9dff8a", { breite: 0.12, max: b * 0.92 });
  });
}

/** Schild am Bahnsteig. */
function schildBild() {
  return leinwand(1024, 128, (x, b, h) => {
    malBretter(x, b, h, { grund: [70, 22, 30], breite: 64 });
    kantenText(x, "← EINSTEIGEN AN DER KASSE", b / 2, h * 0.55, 70, "#f3ead0", { breite: 0.12, max: b * 0.94 });
  });
}

/** Kies im Gleisbett. */
function schotterBild() {
  return leinwand(128, 128, (x, b) => {
    x.fillStyle = "#3a383c";
    x.fillRect(0, 0, b, b);
    const z = zufall(41);
    for (let i = 0; i < 260; i += 1) {
      const k = 40 + z() * 60;
      x.fillStyle = `rgb(${k | 0}, ${(k * 0.97) | 0}, ${(k * 1.02) | 0})`;
      x.beginPath();
      x.ellipse(z() * b, z() * b, 2 + z() * 4, 2 + z() * 3, z() * 3, 0, 7);
      x.fill();
    }
  });
}

// ── KayKit „Halloween Bits“ (CC0, public/media/stream3d/halloween — dieselbe Datei wie Stream-Szenen und Festtage) ──
let bausatzVersprechen = null;
function ladeBausatz() {
  if (!bausatzVersprechen) {
    bausatzVersprechen = new GLTFLoader()
      .loadAsync("/media/stream3d/halloween/halloween.glb")
      .then((gltf) => {
        const vorlagen = new Map();
        let map = null;
        gltf.scene.updateMatrixWorld(true);
        const inv = new THREE.Matrix4();
        const rel = new THREE.Matrix4();
        for (const wurzel of gltf.scene.children) {
          if (!wurzel.name.startsWith("HW_")) continue;
          inv.copy(wurzel.matrixWorld).invert();
          const teile = [];
          wurzel.traverse((o) => {
            if (!o.isMesh) return;
            if (!map && o.material?.map) map = o.material.map;
            const g = sauber(o.geometry.clone(), false);
            g.applyMatrix4(rel.multiplyMatrices(inv, o.matrixWorld));
            teile.push(g);
          });
          if (!teile.length) continue;
          const form = teile.length === 1 ? teile[0] : mergeGeometries(teile, false);
          form.computeBoundingBox();
          vorlagen.set(wurzel.name.slice(3), form);
        }
        if (map) map.colorSpace = THREE.SRGBColorSpace;
        return { vorlagen, map };
      })
      .catch(() => null);
  }
  return bausatzVersprechen;
}
/**
 * Deko je Raum aus dem Bausatz: [name, x, z, Höhe (m), Drehung, y über dem Boden]. Alles steht an den Wänden, auf
 * Fensterbänken oder in Ecken — nie auf dem Fahrweg (Runde 73: in Runde 71 lagen Knochen und Schädel im Gleis).
 */
const DEKO = {
  fenster: [
    ...FL.flatMap((f, i) => [["candle_melted", R.fenster.x0 + 0.12, f.z - 0.75, 0.22, i, f.unten + 0.032], [i === 1 ? "skull_candle" : "candle_thin", R.fenster.x0 + 0.12, f.z + 0.8, 0.26, 1.6, f.unten + 0.032]]),
    ["lantern_standing", 13.1, -75.5, 0.9, 0.3, 0],
  ],
  spiegel: [["shrine_candles", 27.95, -72.4, 0.95, Math.PI, 0]],
  spinnen: [["skull", 45.3, -76.3, 0.22, 2.0, 0], ["ribcage", 44.5, -76.4, 0.42, 0.6, 0], ["bone_A", 45.5, -75.4, 0.09, 1.2, 0], ["skull", 39.5, -76.4, 0.2, 0.7, 0], ["bone_A", 45.4, -70.0, 0.09, 0.3, 0], ["bone_A", 39.4, -69.7, 0.09, 2.4, 0]],
  gruft: [["gravestone", 32.6, -58.1, 1.1, Math.PI, 0], ["gravemarker_A", 36.1, -58.0, 0.9, 3.0, 0], ["candle_triple", 37.6, -57.95, 0.45, 0, 0], ["grave_A", 43.8, -58.5, 1.1, Math.PI, 0], ["skull", 44.4, -63.6, 0.22, 1, 0], ["post_skull", 45.5, -63.5, 2.0, -2.4, 0], ["ribcage", 31.7, -63.5, 0.4, 2, 0]],
  falsch: [["pumpkin_orange_jackolantern", 22.3, -63.4, 0.55, 0.6, 0], ["skull_candle", 21.85, -60.55, 0.26, 1.5, 0], ["candle_melted", 21.85, -63.05, 0.22, 0, 0]],
};
/** Särge in der Gruft (an der linken Wand, nicht auf der Seite des Sensenmanns) und Pfeiler. */
const SAERGE = [34.3, 39.8];
const PFEILER = [31.9, 36.9, 42.0, 45.6];

/** Schienenprofil (quer, hoch; Fuß, Steg, Kopf) — eine Schiene, gegen den Uhrzeigersinn. */
const PROFIL = [[-0.04, 0], [0.04, 0], [0.04, 0.008], [0.009, 0.015], [0.007, 0.045], [0.026, 0.05], [0.026, 0.068], [-0.026, 0.068], [-0.026, 0.05], [-0.007, 0.045], [-0.009, 0.015], [-0.04, 0.008]];
const SPUR = 0.45; // halbe Spurweite
const SCHWELLE = { lang: 1.3, hoch: 0.06, tief: 0.18, abstand: 0.6, ueber: 0.004 };
const SCHIENE_Y = SCHWELLE.ueber + SCHWELLE.hoch + 0.004; // Fuß der Schiene über der Gleisebene (4 mm über der Schwelle)

/**
 * Beide Schienen entlang einer Folge von Stellen [x, y, z, r] (Profil quer zur Fahrt), Eckfarben: Kopf hell, Steg
 * dunkel, Fuß mittel — mal hell(x, y, z) (Licht am Ort). → BufferGeometry
 */
function schienenForm(stellen, hell = () => 1) {
  const pos = [];
  const nor = [];
  const col = [];
  const idx = [];
  const kopf = lin("#d4d7de");
  const seite = lin("#8a8e96");
  const steg = lin("#4a4c52");
  const fuss = lin("#6a6c72");
  for (const q of [-SPUR, SPUR]) {
    for (let e = 0; e < PROFIL.length; e += 1) {
      const a = PROFIL[e];
      const b = PROFIL[(e + 1) % PROFIL.length];
      // Normale der Kante (außen: gegen den Uhrzeigersinn → rechts der Kante)
      const nl = b[1] - a[1];
      const nh = -(b[0] - a[0]);
      const nn = Math.hypot(nl, nh) || 1;
      const c = e === 6 ? kopf : e === 5 || e === 7 ? seite : e === 4 || e === 8 || e === 3 || e === 9 ? steg : fuss;
      const basis0 = pos.length / 3;
      for (const [x, y, z, r] of stellen) {
        const cr = -Math.cos(r);
        const sr = Math.sin(r);
        const k = hell(x, y, z);
        for (const p of [a, b]) {
          pos.push(x + cr * (q + p[0]), y + SCHIENE_Y + p[1], z + sr * (q + p[0]));
          nor.push((cr * nl) / nn, nh / nn, (sr * nl) / nn);
          col.push(c[0] * k, c[1] * k, c[2] * k);
        }
      }
      for (let i = 0; i < stellen.length - 1; i += 1) {
        const v0 = basis0 + i * 2;
        idx.push(v0, v0 + 2, v0 + 1, v0 + 1, v0 + 2, v0 + 3);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  // (Reihenfolge der Ecken: ist die Fläche falsch herum, dreht der Prüfstand sie auf — hier beidseitig unnötig, die
  // Kanten laufen gegen den Uhrzeigersinn, die Dreiecke zeigen nach außen)
  return g;
}

/**
 * @param {{ root: THREE.Object3D, low?: boolean }} o
 */
export function baueGeisterbahn({ root, low = false }) {
  const geos = [];
  const mats = [];
  const texs = [];
  const gruppe = new THREE.Group();
  gruppe.name = "geisterbahn";
  root.add(gruppe);
  const oben = new THREE.Group(); // Haus von außen, Bahnsteig, Kasse, Gleis draußen, Wagen
  const innen = new THREE.Group(); // unter der Erde, Schrecks — nur wenn man selbst drin sitzt
  innen.visible = false;
  gruppe.add(oben, innen);
  const basis = (o) => {
    const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
    mats.push(m);
    return m;
  };
  const mesh = (geo, m, eltern = oben) => {
    geos.push(geo);
    const x = new THREE.Mesh(geo, m);
    eltern.add(x);
    return x;
  };
  const tex = (t) => {
    texs.push(t);
    return t;
  };
  const neuMalen = []; // Bilder mit Schrift: nach dem Laden der Schrift neu malen
  let lauflicht = null; // Glühbirnen an der Oberkante der Fassade { im, n }
  const buchstaben = []; // { m, x, y, r }
  let dachGeist = null;
  let turmSpinne = null;

  // ── Fassade: Umriss mit Türmen und Giebel, unten die beiden Türöffnungen als Aussparung ──
  const capStoff = tex(matcapBild("#ffffff", "#c9d0dc", "#465064"));
  const capSpinne = tex(matcapBild("#a07e68", "#3a2a22", "#080606"));
  {
    const W = FASSADE.x1 - FASSADE.x0;
    const ta = G.tuerA.x - H.mitte;
    const tb = G.tuerB.x - H.mitte;
    const bw = G.tuerA.breit / 2;
    const th = G.tuerA.hoch;
    const s = new THREE.Shape();
    const unten = [[-W / 2, 0], [ta - bw, 0], [ta - bw, th], [ta + bw, th], [ta + bw, 0], [tb - bw, 0], [tb - bw, th], [tb + bw, th], [tb + bw, 0], [W / 2, 0]];
    const kante = [[W / 2, 7.0], [W / 2 - 0.9, 8.4], [W / 2 - 1.8, 7.0], [W / 2 - 1.8, 6.0], [3.4, 6.0], [3.4, 6.6], [0, FASSADE.hoch], [-3.4, 6.6], [-3.4, 6.0], [-W / 2 + 1.8, 6.0], [-W / 2 + 1.8, 7.0], [-W / 2 + 0.9, 8.4], [-W / 2, 7.0]];
    const p = [...unten, ...kante];
    s.moveTo(p[0][0], p[0][1]);
    for (const q of p.slice(1)) s.lineTo(q[0], q[1]);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: FASSADE.dick, bevelEnabled: false, curveSegments: 1 });
    // Bildkoordinaten neu: vorn (z = dick) das Bild, hinten die dunkle Ecke; Seiten (Gruppe 1) einfarbig
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const vorn = geo.groups[0];
    for (let i = vorn.start; i < vorn.start + vorn.count; i += 1) {
      if (pos.getZ(i) > FASSADE.dick / 2) uv.setXY(i, (pos.getX(i) + W / 2) / W, pos.getY(i) / FASSADE.hoch);
      else uv.setXY(i, 0.02, 0.5);
    }
    const bild = tex(fassadeBild());
    neuMalen.push(bild);
    const f = mesh(geo, [basis({ map: bild }), basis({ color: "#14121c" })]);
    // (1 cm im Boden: die Unterkante liegt nicht auf der Wiese)
    f.position.set(H.mitte, -0.01, H.z1 - FASSADE.dick);
    // Glühbirnen entlang der Oberkante (Lauflicht), 7 cm vor der Fassade
    const birnen = [];
    const linie = [[W / 2, 0.4], ...kante, [-W / 2, 0.4]];
    for (let i = 0; i < linie.length - 1; i += 1) {
      const [a, b] = [linie[i], linie[i + 1]];
      const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.round(lang / 0.4));
      for (let k = 0; k < n; k += 1) birnen.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n - (i ? 0.12 : 0)]);
    }
    const birneGeo = new THREE.IcosahedronGeometry(0.065, 1);
    geos.push(birneGeo);
    const im = new THREE.InstancedMesh(birneGeo, basis({ color: "#ffffff" }), birnen.length);
    const m4 = new THREE.Matrix4();
    birnen.forEach(([bx, by], i) => {
      // (an den Seitenkanten 12 cm nach innen, sonst säßen sie in der Luft)
      const ix = Math.abs(bx) > W / 2 - 0.05 ? bx - Math.sign(bx) * 0.12 : bx;
      im.setMatrixAt(i, m4.makeTranslation(H.mitte + ix, by, H.z1 + 0.07));
      im.setColorAt(i, new THREE.Color("#ffd25a"));
    });
    oben.add(im);
    lauflicht = { im, n: birnen.length };

    // Schriftzug: elf ausgesägte Buchstaben im Bogen, 30 cm vor der Wand, je an zwei Stangen
    const atlas = tex(buchstabenBild());
    neuMalen.push(atlas);
    const bM = basis({ map: atlas, alphaTest: 0.5, side: THREE.DoubleSide });
    const n = SCHRIFTZUG.length;
    // (Stange 1 m lang, je Buchstabe auf die Länge gezogen)
    const stangeGeo = new THREE.CylinderGeometry(0.014, 0.014, 1, 6);
    stangeGeo.rotateX(Math.PI / 2);
    geos.push(stangeGeo);
    const stangeM = basis({ color: "#2a2a30" });
    for (let i = 0; i < n; i += 1) {
      const geo2 = new THREE.PlaneGeometry(1.02, 1.02 * (256 / (2048 / n)));
      const uv2 = geo2.attributes.uv;
      for (let k = 0; k < uv2.count; k += 1) uv2.setX(k, (i + uv2.getX(k)) / n);
      const u = (i - (n - 1) / 2) / ((n - 1) / 2);
      const bx = H.mitte + u * 5.2;
      const by = 4.05 + 0.5 * (1 - u * u);
      const br = -u * 0.12 + (i % 2 ? 0.05 : -0.05);
      // (Nachbarn 3 cm versetzt: gekippte Buchstaben überlappen sich an den Ecken, dürfen dort aber nicht in einer Ebene liegen)
      const bz = H.z1 + (i % 2 ? 0.35 : 0.32);
      const b = mesh(geo2, bM);
      b.position.set(bx, by, bz);
      b.rotation.z = br;
      buchstaben.push({ m: b, y: by, r: br, i });
      // (Stangen stecken 1 cm in der Wand und enden 1 cm hinter dem Buchstaben: keine Fläche liegt auf einer anderen)
      for (const dy of [-0.25, 0.25]) {
        const st = mesh(stangeGeo, stangeM);
        st.position.set(bx, by + dy, (H.z1 - 0.01 + bz - 0.01) / 2);
        st.scale.z = bz - H.z1;
      }
    }

    // oben der Riesengeist (winkt, schwebt auf und ab), am rechten Turm die Spinne am Faden
    const stoffM = new THREE.MeshMatcapMaterial({ matcap: capStoff, color: "#f2f5fa", side: THREE.DoubleSide });
    const schwarzM = basis({ color: "#08060a" });
    mats.push(stoffM);
    dachGeist = geistForm(stoffM, schwarzM);
    geos.push(...dachGeist.geos);
    dachGeist.gruppe.scale.setScalar(1.9);
    oben.add(dachGeist.gruppe);
    const spM = new THREE.MeshMatcapMaterial({ matcap: capSpinne, color: "#ffffff" });
    mats.push(spM);
    turmSpinne = spinneForm(spM, basis({ color: "#d81c22" }));
    geos.push(...turmSpinne.geos);
    turmSpinne.gruppe.scale.setScalar(0.55);
    oben.add(turmSpinne.gruppe);
    const fadenGeo = new THREE.CylinderGeometry(0.006, 0.006, 1, 4);
    fadenGeo.translate(0, 0.5, 0);
    geos.push(fadenGeo);
    turmSpinne.faden = mesh(fadenGeo, basis({ color: "#d8d8de" }));
    // der Galgen am rechten Turm, an dem der Faden hängt (steckt 1 cm in der Wand)
    mesh(new THREE.BoxGeometry(0.07, 0.07, 0.5), stangeM).position.set(H.mitte + W / 2 - 0.9, TURM_GALGEN, H.z1 + 0.24);
  }

  // ── Haus: Seiten, Rückwand, Giebel, Dach ──
  const wandBild = tex(leinwand(512, 512, (x, b, h) => malBretter(x, b, h, { grund: [34, 28, 44] })));
  wandBild.wrapS = wandBild.wrapT = THREE.RepeatWrapping;
  const wandM = basis({ map: wandBild, vertexColors: true });
  {
    const teile = [];
    const hoch = H.hoch;
    const first = H.hoch + 1.35;
    const zm = (H.z0 + INNEN.z1) / 2;
    const hell = (x, y) => [0.85 + y * 0.02, 0.8 + y * 0.02, 0.9 + y * 0.02];
    teile.push(flaeche([H.x0, 0, H.z0], [0, 0, INNEN.z1 - H.z0], [0, hoch, 0], [-1, 0, 0], { masche: 3 }));
    teile.push(flaeche([H.x1, 0, H.z0], [0, 0, INNEN.z1 - H.z0], [0, hoch, 0], [1, 0, 0], { masche: 3 }));
    teile.push(flaeche([H.x0, 0, H.z0], [H.x1 - H.x0, 0, 0], [0, hoch, 0], [0, 0, -1], { masche: 3 }));
    for (const [gx, nx] of [[H.x0, -1], [H.x1, 1]]) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([gx, hoch, H.z0, gx, hoch, INNEN.z1, gx, first, zm], 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute([nx, 0, 0, nx, 0, 0, nx, 0, 0], 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute([0, hoch / 3, (INNEN.z1 - H.z0) / 3, hoch / 3, (zm - H.z0) / 3, first / 3], 2));
      g.setIndex(nx < 0 ? [0, 1, 2] : [0, 2, 1]);
      teile.push(g);
    }
    const form = mergeGeometries(teile.map((g) => faerbe(g, hell)), false);
    teile.forEach((g) => g.dispose());
    mesh(form, wandM);
    const dachTex = tex(dachBild());
    dachTex.wrapS = dachTex.wrapT = THREE.RepeatWrapping;
    const dachM = basis({ map: dachTex });
    const neig = (first - hoch) / (zm - H.z0);
    const yBei = (z) => first - Math.abs(z - zm) * neig;
    for (const [za, zb] of [[H.z0 - 0.3, zm], [zm, INNEN.z1 - 0.02]]) {
      const ya = yBei(za);
      const yb = yBei(zb);
      const lang = Math.hypot(zb - za, yb - ya);
      const geo = new THREE.BoxGeometry(H.x1 - H.x0 + 0.5, 0.12, lang);
      const uvA = geo.attributes.uv;
      for (let i = 0; i < uvA.count; i += 1) uvA.setXY(i, uvA.getX(i) * 6, uvA.getY(i) * 1.6);
      const pl = mesh(geo, dachM);
      const ang = -Math.atan2(yb - ya, zb - za);
      pl.rotation.x = ang;
      pl.position.set(H.mitte, (ya + yb) / 2 + 0.06 * Math.cos(ang), (za + zb) / 2 + 0.06 * Math.sin(ang));
    }
  }

  // ── Haus innen (dunkle Schale, Boden mit den Schachtöffnungen, Trennwand) ──
  {
    const teile = [];
    const I = INNEN;
    const h = I.decke - BODEN;
    teile.push(flaeche([I.x0, BODEN, I.z0], [0, 0, I.z1 - I.z0], [0, h, 0], [1, 0, 0]));
    teile.push(flaeche([I.x1, BODEN, I.z0], [0, 0, I.z1 - I.z0], [0, h, 0], [-1, 0, 0]));
    teile.push(flaeche([I.x0, BODEN, I.z0], [I.x1 - I.x0, 0, 0], [0, h, 0], [0, 0, 1]));
    teile.push(flaeche([I.x0, I.decke, I.z0], [I.x1 - I.x0, 0, 0], [0, 0, I.z1 - I.z0], [0, -1, 0]));
    teile.push(flaeche([H.mitte - 0.05, BODEN, I.z0], [0, 0, I.z1 - I.z0], [0, h, 0], [-1, 0, 0]));
    teile.push(flaeche([H.mitte + 0.05, BODEN, I.z0], [0, 0, I.z1 - I.z0], [0, h, 0], [1, 0, 0]));
    for (const [x0, x1, S] of [[I.x0, H.mitte - 0.05, SCHACHT.schachtA], [H.mitte + 0.05, I.x1, SCHACHT.schachtB]]) {
      for (const [a0, a1, b0, b1] of [[x0, x1, S.z1, I.z1], [x0, x1, I.z0, S.z0], [x0, S.x0, S.z0, S.z1], [S.x1, x1, S.z0, S.z1]]) {
        if (a1 - a0 > 0.01 && b1 - b0 > 0.01) teile.push(flaeche([a0, BODEN, b0], [a1 - a0, 0, 0], [0, 0, b1 - b0], [0, 1, 0]));
      }
    }
    const lampen = [[SCHACHT.schachtA.x0 + 1.3, 3.6, AUFZUEGE.A.z], [SCHACHT.schachtB.x0 + 1.3, 3.6, AUFZUEGE.B.z]];
    const form = mergeGeometries(
      teile.map((g) =>
        faerbe(g, (x, y, z) => {
          let k = 0.012;
          for (const [lx, ly, lz] of lampen) k += Math.max(0, 1 - Math.hypot(x - lx, y - ly, z - lz) / 4.5) ** 2 * 0.25;
          return [k * 1.4, k * 0.45, k * 0.4];
        }),
      ),
      false,
    );
    teile.forEach((g) => g.dispose());
    mesh(form, nebel(basis({ vertexColors: true })));
  }

  // ── Schwingtüren: je zwei Flügel, Angel außen, 5 cm dick, in der Laibung ──
  const tuerM = basis({ map: tex(tuerBild()) });
  const fluegel = { A: [], B: [] };
  for (const [name, T] of [["A", G.tuerA], ["B", G.tuerB]]) {
    for (const seite of [-1, 1]) {
      const breit = T.breit / 2 - 0.03;
      const geo = new THREE.BoxGeometry(breit, T.hoch - 0.15, 0.05);
      geo.translate((-seite * breit) / 2, (T.hoch - 0.15) / 2, 0);
      const uv = geo.attributes.uv;
      const nor = geo.attributes.normal;
      const p = geo.attributes.position;
      for (let i = 0; i < uv.count; i += 1) {
        const lx = p.getX(i) + (seite * breit) / 2;
        if (Math.abs(nor.getZ(i)) > 0.5) {
          const u = (lx / breit + 0.5) * 0.5 + (seite < 0 ? 0 : 0.5);
          uv.setXY(i, nor.getZ(i) > 0 ? u : 1 - u, p.getY(i) / (T.hoch - 0.15));
        } else uv.setXY(i, 0.005, 0.005);
      }
      const angel = new THREE.Group();
      angel.position.set(T.x + (seite * T.breit) / 2 - seite * 0.015, 0.08, H.z1 - FASSADE.dick / 2);
      oben.add(angel);
      mesh(geo, tuerM, angel);
      fluegel[name].push({ angel, seite });
    }
  }

  // ── Bahnsteig, Kasse, Schild ──
  const holzBild = tex(leinwand(256, 256, (x, b, h) => malBretter(x, b, h, { grund: [92, 64, 44], breite: 32 })));
  holzBild.wrapS = holzBild.wrapT = THREE.RepeatWrapping;
  const holzM = basis({ map: holzBild });
  {
    const S = G.steg;
    const geo = new THREE.BoxGeometry(S.x1 - S.x0, 0.045, S.z1 - S.z0);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * 4, uv.getY(i));
    mesh(geo, holzM).position.set((S.x0 + S.x1) / 2, 0.0275, (S.z0 + S.z1) / 2);
    // (gelbe Kante 5 mm in die Bretter gesteckt)
    const kante = mesh(new THREE.BoxGeometry(S.x1 - S.x0 - 0.1, 0.01, 0.1), basis({ color: "#d8b02a" }));
    kante.position.set((S.x0 + S.x1) / 2, 0.0545, S.z0 + 0.08);
  }
  const kasseZiel = (() => {
    const K = G.kasse;
    const w = K.x1 - K.x0;
    const d = K.z1 - K.z0;
    const hoch = 2.9;
    const geo = new THREE.BoxGeometry(w, hoch, d);
    const uv = geo.attributes.uv;
    const nor = geo.attributes.normal;
    for (let i = 0; i < uv.count; i += 1) if (nor.getZ(i) < 0.5) uv.setXY(i, uv.getX(i) * 0.3 + 0.35, uv.getY(i) * 0.1 + 0.18);
    const bild = tex(kasseBild());
    neuMalen.push(bild);
    // (1 cm im Boden; das Dach sitzt 2 cm tief auf dem Kasten, das Brett steckt 1 cm in der Front)
    const k = mesh(geo, basis({ map: bild }));
    k.position.set((K.x0 + K.x1) / 2, hoch / 2 - 0.01, (K.z0 + K.z1) / 2);
    const dach = new THREE.ConeGeometry(Math.hypot(w, d) / 2 + 0.2, 0.9, 4, 1);
    dach.rotateY(Math.PI / 4);
    mesh(dach, basis({ color: "#2a1a30" })).position.set((K.x0 + K.x1) / 2, hoch - 0.02 + 0.45, (K.z0 + K.z1) / 2);
    mesh(new THREE.BoxGeometry(w * 0.7, 0.05, 0.22), holzM).position.set((K.x0 + K.x1) / 2, hoch * 0.45, K.z1 + 0.1);
    const ziel = mesh(new THREE.BoxGeometry(w * 0.9, 2.4, 0.3), basis({ visible: false }));
    ziel.position.set((K.x0 + K.x1) / 2, 1.5, K.z1 + 0.05);
    return ziel;
  })();
  {
    // (niedrig, auf der Seite zur Kasse: von vorn verdeckt es nur die Grabsteine unten auf der Wand, nicht den Totenkopf)
    const S = G.steg;
    // Bild nur vorn; Kanten und Rückseite in Brettfarbe (sonst steht die Schrift gestaucht auf der Oberkante)
    const holz = basis({ color: "#4a1c26" });
    const brett = mesh(new THREE.BoxGeometry(3.2, 0.4, 0.06), [holz, holz, holz, holz, basis({ map: tex(schildBild()) }), holz]);
    brett.position.set(S.x0 + 1.6, 1.05, S.z1 + 0.19);
    // Pfosten: unten 1 cm im Boden, oben 4 cm unter der Brettkante (sonst liegen die Deckflächen in einer Ebene)
    for (const x of [S.x0 + 0.2, S.x0 + 3.0]) mesh(new THREE.BoxGeometry(0.1, 1.22, 0.1), basis({ color: "#2a1a20" })).position.set(x, 0.6, S.z1 + 0.13);
  }

  // ── Gleis: Schienen mit Profil auf Schwellen (draußen auf Schotter), unten auf dem Boden der Räume ──
  // Gleisstücke: wo die Strecke waagrecht liegt (oben oder unten), ohne die Bühnen der Aufzüge (die tragen eigene
  // Schienen), dazu das Stück vom Ausstieg zurück zum Einstieg (dort rollen die Wagen vor).
  const B = strecke();
  const START = B.pos[0];
  const aufBuehne = (x, z) => Object.values(AUFZUEGE).some((A) => Math.abs(x - A.x) < A.b / 2 + 0.02 && Math.abs(z - A.z) < A.t / 2 + 0.02);
  const laeufe = { oben: [], unten: [] };
  {
    let lauf = null;
    let art = null;
    const p = [0, 0, 0, 0];
    const schritt = 0.12;
    for (let s = 0; s <= B.lang + 1e-6; s += schritt) {
      streckeBei(Math.min(s, B.lang), p);
      const a = Math.abs(p[1] - BODEN) < 1e-4 ? "oben" : Math.abs(p[1] - TIEF) < 1e-4 ? "unten" : null;
      const gut = a && !aufBuehne(p[0], p[2]);
      if (gut && a === art && lauf) lauf.push([...p]);
      else {
        if (lauf && lauf.length > 1) laeufe[art].push(lauf);
        lauf = gut ? [[...p]] : null;
        art = gut ? a : null;
      }
    }
    if (lauf && lauf.length > 1) laeufe[art].push(lauf);
    const vor = [];
    for (let x = AUSSTIEG.x; x >= START[0] - 1e-6; x -= schritt) vor.push([x, BODEN, G.gleisZ, -Math.PI / 2]);
    laeufe.oben.push(vor);
  }
  const schwelleGeo = new THREE.BoxGeometry(SCHWELLE.lang, SCHWELLE.hoch, SCHWELLE.tief);
  geos.push(schwelleGeo);
  const schwellenOrte = (laeufeListe) => {
    const orte = [];
    for (const l of laeufeListe) for (let i = 2; i < l.length - 2; i += Math.round(SCHWELLE.abstand / 0.12)) orte.push(l[i]);
    return orte;
  };
  const m4 = new THREE.Matrix4();
  const qq = new THREE.Quaternion();
  const ee = new THREE.Euler();
  const v3 = new THREE.Vector3();
  const s1 = new THREE.Vector3(1, 1, 1);
  const schwellenIm = (orte, m, farbe) => {
    const im = new THREE.InstancedMesh(schwelleGeo, m, Math.max(1, orte.length));
    im.count = orte.length;
    orte.forEach(([x, y, z, r], i) => {
      im.setMatrixAt(i, m4.compose(v3.set(x, y + SCHWELLE.ueber + SCHWELLE.hoch / 2, z), qq.setFromEuler(ee.set(0, r, 0)), s1));
      if (farbe) im.setColorAt(i, farbe(x, y, z));
    });
    return im;
  };
  {
    const schieneM = basis({ vertexColors: true });
    mesh(mergeGeometries(laeufe.oben.map((l) => schienenForm(l)), false), schieneM);
    oben.add(schwellenIm(schwellenOrte(laeufe.oben), basis({ color: "#4a3426" })));
    // Schotterbett vor dem Haus: Band 1,7 m breit, Oberkante 2 mm unter der Gleisebene, Seiten bis auf die Wiese
    const pos = [];
    const uv = [];
    const idx = [];
    // (0,8 m zur Seite: endet 5 cm vor dem Bahnsteig und der Kasse)
    const breit = 0.8;
    const y = BODEN - 0.002;
    for (const l of laeufe.oben) {
      const draussen = l.filter((q) => q[2] > H.z1 + 0.05);
      if (draussen.length < 2) continue;
      for (const [k, bandY0, bandY1, q0, q1] of [[0, y, y, -breit, breit], [1, 0.0, y, -breit, -breit], [2, 0.0, y, breit, breit]]) {
        const b0 = pos.length / 3;
        draussen.forEach(([x, , z, r], i) => {
          const cr = -Math.cos(r);
          const sr = Math.sin(r);
          pos.push(x + cr * q0, bandY0, z + sr * q0, x + cr * q1, bandY1, z + sr * q1);
          uv.push(q0 / 0.8, (i * 0.12) / 0.8, q1 / 0.8 + (k ? 0.05 : 0), (i * 0.12) / 0.8);
        });
        for (let i = 0; i < draussen.length - 1; i += 1) {
          const v0 = b0 + i * 2;
          if (k === 2) idx.push(v0, v0 + 1, v0 + 2, v0 + 1, v0 + 3, v0 + 2);
          else idx.push(v0, v0 + 2, v0 + 1, v0 + 1, v0 + 2, v0 + 3);
        }
      }
    }
    const bett = new THREE.BufferGeometry();
    bett.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    bett.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    bett.setIndex(idx);
    bett.computeVertexNormals();
    const schotter = tex(schotterBild());
    schotter.wrapS = schotter.wrapT = THREE.RepeatWrapping;
    mesh(bett, basis({ map: schotter, side: THREE.DoubleSide }));
  }

  // ── Wagen: eine Form mit Eckfarben (Wanne, Bank, Seiten, Lehne, Bügel, Puffer) und die bemalte Front ──
  const wagenForm = (() => {
    const L = WAGEN_MASS.lang / 2;
    const Bq = WAGEN_MASS.breit / 2;
    // (Wanne 9 mm über den Schienenköpfen; alle Teile stecken ineinander, keine zwei Flächen in einer Ebene:
    // Unterkanten 0,385 / 0,39 / 0,392 / 0,395 über der Wannenkante 0,40, Seiten innen 0,62, Bank/Lehne bis 0,63,
    // Brüstung bis 0,65)
    const teile = [
      kastenForm(Bq * 2, 0.255, L * 2 - 0.04, 0, 0.2725, 0, "#1e1a26"), // Wanne 0,145 … 0,40
      kastenForm(1.26, 0.12, 0.55, 0, 0.445, -0.2, "#2a1030"), // Bank (Oberkante 0,505)
      kastenForm(0.12, 0.55, 1.5, -0.68, 0.67, -0.195, "#7a1d4a"), // Seite links (z −0,945 … 0,555)
      kastenForm(0.12, 0.55, 1.5, 0.68, 0.67, -0.195, "#7a1d4a"), // Seite rechts
      kastenForm(1.3, 0.5, 0.12, 0, 0.64, 0.6, "#7a1d4a"), // Brüstung vorn (z 0,54 … 0,66)
      kastenForm(1.26, 0.82, 0.14, 0, 0.802, -0.85, "#7a1d4a"), // Lehne
      kastenForm(1.62, 0.06, 0.1, 0, 0.18, L + 0.02, "#111014"), // Puffer vorn (0,15 … 0,21)
      kastenForm(1.62, 0.06, 0.1, 0, 0.18, -L - 0.02, "#111014"), // Puffer hinten
    ];
    const buegel = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.62, 0.9, 0.12), new THREE.Vector3(-0.3, 1.02, 0.3), new THREE.Vector3(0.3, 1.02, 0.3), new THREE.Vector3(0.62, 0.9, 0.12)]), 16, 0.032, 6);
    teile.push(faerbe(sauber(buegel, false), () => lin("#c9a227")));
    const form = mergeGeometries(teile, false);
    teile.forEach((g) => g.dispose());
    // Front: Fledermausohren, vorn bemalt, 5 mm dahinter dunkel
    const s = new THREE.Shape();
    s.moveTo(-0.75, 0.22);
    s.lineTo(0.75, 0.22);
    s.lineTo(0.75, 1.05);
    s.lineTo(0.85, 1.6);
    s.quadraticCurveTo(0.62, 1.38, 0.42, 1.3);
    s.quadraticCurveTo(0, 1.4, -0.42, 1.3);
    s.quadraticCurveTo(-0.62, 1.38, -0.85, 1.6);
    s.lineTo(-0.75, 1.05);
    s.closePath();
    const vorn = new THREE.ShapeGeometry(s, 8);
    const hinten = vorn.clone();
    const uvV = vorn.attributes.uv;
    const pv = vorn.attributes.position;
    for (let i = 0; i < uvV.count; i += 1) uvV.setXY(i, (pv.getX(i) + 0.95) / 1.9, (pv.getY(i) - 0.22) / 1.38);
    vorn.translate(0, 0, L + 0.01);
    hinten.rotateY(Math.PI);
    hinten.translate(0, 0, L + 0.005);
    const uvH = hinten.attributes.uv;
    // (Rückseite: das Lila zwischen den Augen — der Rand des Bildes ist gelb und sähe von hinten wie ein Brett aus)
    for (let i = 0; i < uvH.count; i += 1) uvH.setXY(i, 0.5, 0.62);
    const front = mergeGeometries([sauber(vorn, false), sauber(hinten, false)], false);
    vorn.dispose();
    hinten.dispose();
    geos.push(form, front);
    return { form, front };
  })();
  const wagenKoerperM = nebel(basis({ vertexColors: true }));
  const wagenBildM = nebel(basis({ map: tex(wagenBild()) }));
  const wagen = (() => {
    const koerper = new THREE.InstancedMesh(wagenForm.form, wagenKoerperM, TAKT.wagen);
    const bild = new THREE.InstancedMesh(wagenForm.front, wagenBildM, TAKT.wagen);
    for (const im of [koerper, bild]) {
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      for (let i = 0; i < TAKT.wagen; i += 1) im.setColorAt(i, new THREE.Color(1, 1, 1));
      oben.add(im);
    }
    return { koerper, bild };
  })();

  // ── Aufzüge: Bühne (Gitter), zwei Balken mit Schienen darauf, vier Seile zur Decke ──
  const aufzug = {};
  {
    const gitter = tex(
      leinwand(128, 128, (x, b) => {
        x.fillStyle = "#2a2a2e";
        x.fillRect(0, 0, b, b);
        x.strokeStyle = "#54545c";
        x.lineWidth = 4;
        for (let i = 0; i <= b; i += 16) {
          x.beginPath();
          x.moveTo(i, 0);
          x.lineTo(i, b);
          x.moveTo(0, i);
          x.lineTo(b, i);
          x.stroke();
        }
      }),
    );
    gitter.wrapS = gitter.wrapT = THREE.RepeatWrapping;
    gitter.repeat.set(3, 3);
    const seilGeo = new THREE.CylinderGeometry(0.02, 0.02, 1, 5);
    seilGeo.translate(0, 0.5, 0);
    geos.push(seilGeo);
    const seilM = nebel(basis({ color: "#3a3a40" }));
    for (const [name, A] of Object.entries(AUFZUEGE)) {
      const g = new THREE.Group();
      oben.add(g);
      const b = mesh(new THREE.BoxGeometry(A.b, 0.22, A.t), nebel(basis({ map: gitter, color: "#9a8a8a" })), g);
      b.position.y = -0.11;
      // Balken unter den Schienen (statt Schwellen), Schienen wie das Gleis (Fuß 4 mm über dem Balken)
      const lang = A.t - 0.04;
      for (const q of [-SPUR, SPUR]) mesh(new THREE.BoxGeometry(0.12, SCHWELLE.hoch, lang), b.material, g).position.set(q, SCHWELLE.ueber + SCHWELLE.hoch / 2, 0);
      const stellen = [];
      for (let z = -lang / 2; z <= lang / 2 + 1e-6; z += lang / 8) stellen.push([0, 0, z, 0]);
      mesh(schienenForm(stellen), nebel(basis({ vertexColors: true })), g);
      const seile = [];
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const s = new THREE.Mesh(seilGeo, seilM);
        s.position.set(A.x + sx * (A.b / 2 - 0.08), 0, A.z + sz * (A.t / 2 - 0.08));
        innen.add(s);
        seile.push(s);
      }
      g.position.set(A.x, name === "A" ? BODEN : TIEF, A.z);
      aufzug[name] = { g, seile, b };
    }
  }

  // ═════════════ Innen (erst beim Einsteigen gebaut) ═════════════
  /** Helligkeit je Raum (1 = wie gebaut); die Schrecks drehen sie (geisterSchreck3d.js). */
  const licht = Object.fromEntries(RAEUME.map((q) => [q.name, 1]));
  const raumMats = new Map(); // Raum → [Materialien]
  const raumGruppen = new Map(); // Raum → Gruppe
  const lampen = []; // { raum, l, i, flamme, k }
  let innenGebaut = false;
  // zählt hoch, wenn das Innere neue Teile bekommt (fertig gebaut; Bausatz da) — die Szene übersetzt und lädt sie dann
  // vorab, bevor der Wagen einfährt (Runde 77, Nutzer: „beim ersten Einfahren kurz gelagged“; saalSzene.js)
  let innenNeu = 0;
  let bauSchritte = null;
  let weg = false; // (abgebaut: spät geladene Teile nicht mehr einsetzen)
  let schreck = null;
  const bildCache = new Map();
  const bild = (name) => {
    if (!bildCache.has(name)) {
      const t = new THREE.TextureLoader().load(BILDER[name]);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
      texs.push(t);
      bildCache.set(name, t);
    }
    return bildCache.get(name);
  };
  const raumMat = (raum, o) => {
    const m = nebel(basis(o));
    m.userData.grund = 1;
    if (!raumMats.has(raum)) raumMats.set(raum, []);
    raumMats.get(raum).push(m);
    return m;
  };
  /** Eckfarben aus dem Licht eines Raums (Form um dx, dy, dz verschoben gedacht), mal k. */
  const faerbeLicht = (geo, raum, k = 1, dx = 0, dz = 0, dy = TIEF + 1.5) =>
    faerbe(geo, (x, y, z, nx, ny, nz) => lichtBei(raum, x + dx, y + dy, z + dz, nx, ny, nz).map((c) => Math.min(1.4, c * k + 0.01)));
  let flammen = null;
  let spiegelFlammen = null;
  const spiegelWelt = new THREE.Group(); // gespiegelt an der Spiegelwand z = spiegel.z0
  spiegelWelt.name = "geister-spiegelwelt";
  spiegelWelt.scale.set(1, 1, -1);
  spiegelWelt.position.z = 2 * R.spiegel.z0;
  innen.add(spiegelWelt);
  let spiegelWagen = null;
  let spiegelRiss = null;
  let wirbelRohr = null;
  let tuerKasten = null;
  const fensterMats = [];
  const nebelSchichten = []; // { m, tex }
  const FENSTER_U = { uKam: { value: new THREE.Vector3() }, uZeit: { value: 0 }, uBlitz: { value: 0 }, uBoden: { value: TIEF }, uWandX: { value: R.fenster.x0 }, uLicht: { value: 1 } };

  /** Stücke einer Wand ohne ihre Löcher → [[u0, u1, y0, y1]] (u längs der Wand, y absolut) */
  function wandTeile(w, y0, y1) {
    const l = (LOECHER[w.raum] || []).filter((h) => h.achse === w.achse && Math.abs(h.wert - w.wert) < 1e-6 && h.bis > w.von && h.von < w.bis).sort((a, b) => a.von - b.von);
    const aus = [];
    let u = w.von;
    for (const h of l) {
      if (h.von > u + 1e-6) aus.push([u, h.von, y0, y1]);
      if (TIEF + h.y0 > y0 + 1e-6) aus.push([h.von, h.bis, y0, TIEF + h.y0]);
      if (TIEF + h.y1 < y1 - 1e-6) aus.push([h.von, h.bis, TIEF + h.y1, y1]);
      u = h.bis;
    }
    if (w.bis > u + 1e-6) aus.push([u, w.bis, y0, y1]);
    return aus;
  }

  function raumBauen(q) {
    const L = LOOK[q.name];
    const g = new THREE.Group();
    g.name = `geister-${q.name}`;
    innen.add(g);
    raumGruppen.set(q.name, g);
    const boden0 = q.schacht ? TIEF - 0.3 : TIEF;
    const decke = TIEF + q.h;
    const wand = [];
    const spiegelWand = [];
    const boden = [];
    const deckeT = [];
    const stueck = (achse, wert, n, u0, u1, y0, y1) =>
      achse === "x"
        ? flaeche([wert, y0, u0], [0, 0, u1 - u0], [0, y1 - y0, 0], n, { uvU: (a) => u0 + a * (u1 - u0), uvV: (a, b) => y0 + b * (y1 - y0) })
        : flaeche([u0, y0, wert], [u1 - u0, 0, 0], [0, y1 - y0, 0], n, { uvU: (a) => u0 + a * (u1 - u0), uvV: (a, b) => y0 + b * (y1 - y0) });
    for (const w of waende().filter((x) => x.raum === q.name)) {
      const n = w.achse === "x" ? [w.innen, 0, 0] : [0, 0, w.innen];
      const ziel = q.name === "spiegel" && w.achse === "z" && Math.abs(w.wert - q.z0) < 1e-6 ? spiegelWand : wand;
      for (const [u0, u1, y0, y1] of wandTeile(w, boden0, decke)) ziel.push(stueck(w.achse, w.wert, n, u0, u1, y0, y1));
    }
    // Stürze über Öffnungen zu niedrigeren Räumen, Stufe am Rand der Grube (Schacht)
    for (const o of oeffnungen()) {
      if (o.a !== q.name && o.b !== q.name) continue;
      const nb = o.a === q.name ? R[o.b] : R[o.a];
      const n = o.achse === "x" ? [Math.abs(q.x0 - o.wert) < 1e-6 ? 1 : -1, 0, 0] : [0, 0, Math.abs(q.z0 - o.wert) < 1e-6 ? 1 : -1];
      if (q.h > nb.h + 0.01) wand.push(stueck(o.achse, o.wert, n, o.von, o.bis, TIEF + nb.h, decke));
      if (q.schacht && !nb.schacht) wand.push(stueck(o.achse, o.wert, n, o.von, o.bis, boden0, TIEF));
    }
    if (L.boden) boden.push(flaeche([q.x0, boden0, q.z0], [q.x1 - q.x0, 0, 0], [0, 0, q.z1 - q.z0], [0, 1, 0], { uvU: (a) => q.x0 + a * (q.x1 - q.x0), uvV: (a, b) => q.z0 + b * (q.z1 - q.z0) }));
    if (L.decke) deckeT.push(flaeche([q.x0, decke, q.z0], [q.x1 - q.x0, 0, 0], [0, 0, q.z1 - q.z0], [0, -1, 0], { uvU: (a) => q.x0 + a * (q.x1 - q.x0), uvV: (a, b) => q.z0 + b * (q.z1 - q.z0) }));
    for (const [teile, art, eltern] of [[wand, "wand", g], [spiegelWand, "wand", innen], [boden, "boden", g], [deckeT, "decke", g]]) {
      if (!teile.length) continue;
      const form = mergeGeometries(teile.map((t) => faerbe(t, (x, y, z, nx, ny, nz) => lichtBei(q.name, x, y, z, nx, ny, nz))), false);
      teile.forEach((t) => t.dispose());
      mesh(form, raumMat(q.name, { map: bild(L[art] || "stein"), vertexColors: true }), eltern);
    }
  }

  /**
   * Rahmen um ein Loch: Ober- und Unterbalken stehen 1 cm über, die Seiten stecken in ihnen (enden 5 mm vor deren
   * Außenkante) und sind 1 cm weniger tief; ohne Unterbalken stecken die Seiten 1 cm im Boden. → Formen
   */
  function rahmen(achse, wert, mitte, breit, y0, y1, dicke, tiefe, farbe) {
    const out = [];
    const quer = (b, h, d, u, y) => (achse === "x" ? kastenForm(d, h, b, wert, y, u, farbe) : kastenForm(b, h, d, u, y, wert, farbe));
    const unten = y0 > TIEF + 0.01;
    out.push(quer(breit + 2 * dicke + 0.02, dicke, tiefe, mitte, y1 + dicke / 2));
    if (unten) out.push(quer(breit + 2 * dicke + 0.02, dicke, tiefe, mitte, y0 - dicke / 2));
    const a = unten ? y0 - dicke + 0.005 : y0 - 0.01;
    const b = y1 + dicke - 0.005;
    for (const s of [-1, 1]) out.push(quer(dicke, b - a, tiefe - 0.01, mitte + s * (breit / 2 + dicke / 2), (a + b) / 2));
    return out;
  }

  // Friedhofsfenster: Rahmen, Kreuz, Fensterbank, Vorhänge, dahinter das Bild (Shader)
  function fensterBauen() {
    const g = raumGruppen.get("fenster");
    const X = R.fenster.x0;
    const teile = [];
    const vorhangM = raumMat("fenster", { map: tex(vorhangBild()), alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true });
    const vorhaenge = [];
    for (const f of FL) {
      const y0 = TIEF + f.unten;
      const y1 = TIEF + f.oben;
      teiler(teile, rahmen("x", X, f.z, f.breit, y0, y1, 0.12, 0.14, "#3a2416"));
      // Kreuz hinter der Wandfläche (die Enden stecken je 1 cm in der Wand): senkrecht x X−0.040…X−0.008, waagrecht
      // X−0.036…X−0.016 — keine Fläche in der Wandebene, keine auf dem Bild (X−0.045), keine gemeinsame untereinander
      teile.push(kastenForm(0.032, y1 - y0 + 0.02, 0.06, X - 0.024, (y0 + y1) / 2, f.z, "#2a1a10"));
      teile.push(kastenForm(0.02, 0.06, f.breit + 0.02, X - 0.026, y0 + (y1 - y0) * 0.55, f.z, "#2a1a10"));
      teile.push(kastenForm(0.28, 0.07, f.breit + 0.4, X + 0.08, y0 - 0.005, f.z, "#4a3020"));
      for (const s of [-1, 1]) {
        const v = new THREE.PlaneGeometry(0.5, 2.5);
        v.rotateY(Math.PI / 2);
        v.translate(X + 0.1, TIEF + 0.45 + 1.25, f.z + s * (f.breit / 2 + 0.38));
        vorhaenge.push(faerbe(sauber(v, false), (x, y, z) => lichtBei("fenster", x, y, z, 1, 0, 0).map((c) => c * 1.6 + 0.02)));
      }
      // das Bild hinter dem Glas
      const m = new THREE.ShaderMaterial({
        uniforms: { ...FENSTER_U, ...NEBEL_U, uGeist: { value: new THREE.Vector4(0, 20, f.z, 1.6) }, uKaputt: { value: 0 }, uMitte: { value: f.z } },
        vertexShader: FENSTER_VS,
        fragmentShader: (low ? "#define OKT 2\n" : "#define OKT 4\n") + FENSTER_FS,
      });
      mats.push(m);
      fensterMats.push(m);
      const geo = new THREE.PlaneGeometry(f.breit, f.oben - f.unten);
      geo.rotateY(Math.PI / 2);
      mesh(geo, m, g).position.set(X - 0.045, (y0 + y1) / 2, f.z);
    }
    mesh(mergeGeometries(vorhaenge, false), vorhangM, g);
    const form = mergeGeometries(teile.map((t) => faerbeLichtKopie(t, "fenster")), false);
    mesh(form, raumMat("fenster", { vertexColors: true }), g);
  }
  /** Formen aus einer Liste in eine andere übernehmen. */
  const teiler = (ziel, liste) => {
    for (const t of liste) ziel.push(t);
  };
  /** Eckfarbe (Grundfarbe) mal Licht am Ort. */
  const faerbeLichtKopie = (geo, raum, k = 2.4) => {
    const c = geo.attributes.color.array.slice();
    return faerbe(geo, (x, y, z, nx, ny, nz) => {
      const l = lichtBei(raum, x, y, z, nx, ny, nz);
      return [l[0] * k * c[0] + 0.01, l[1] * k * c[1] + 0.01, l[2] * k * c[2] + 0.01];
    });
  };

  // Spiegelsaal: Rahmen und Glas in der Wand, dahinter die Spiegelwelt (Kopie des Raums, gespiegelt) mit dem eigenen Wagen
  function spiegelBauen() {
    const Z0 = R.spiegel.z0;
    const teile = [];
    for (const s of SPG) teiler(teile, rahmen("z", Z0, s.x, s.breit, TIEF + s.unten, TIEF + s.oben, 0.14, 0.14, "#9a7a2a"));
    mesh(mergeGeometries(teile.map((t) => faerbeLichtKopie(t, "spiegel", 3.0)), false), raumMat("spiegel", { vertexColors: true }), innen);
    const flecken = tex(
      leinwand(128, 128, (x, b) => {
        x.fillStyle = "#ffffff";
        x.fillRect(0, 0, b, b);
        const z = zufall(9);
        for (let i = 0; i < 30; i += 1) {
          x.fillStyle = `rgba(90,80,70,${0.1 + z() * 0.25})`;
          x.beginPath();
          x.ellipse(z() * b, z() * b, 4 + z() * 18, 3 + z() * 10, z() * 3, 0, 7);
          x.fill();
        }
      }),
    );
    const glasM = nebel(basis({ map: flecken, color: "#9fb0b8", transparent: true, opacity: 0.2, depthWrite: false }));
    const rissM = nebel(basis({ map: tex(rissBild()), alphaTest: 0.4, transparent: false, color: "#dfe6ea" }));
    for (const [i, s] of SPG.entries()) {
      const geo = new THREE.PlaneGeometry(s.breit, s.oben - s.unten);
      mesh(geo, glasM, innen).position.set(s.x, TIEF + (s.unten + s.oben) / 2, Z0 - 0.02);
      if (i === 2) {
        spiegelRiss = mesh(new THREE.PlaneGeometry(s.breit * 0.9, (s.oben - s.unten) * 0.9), rissM, innen);
        spiegelRiss.position.set(s.x, TIEF + (s.unten + s.oben) / 2, Z0 - 0.01);
        spiegelRiss.visible = false;
      }
    }
    // die Spiegelwelt: alles aus dem Raum (ohne die Spiegelwand) und der eigene Wagen; das Gleis kommt mit den Schienen
    // der Räume dazu, Kerzen und Deko mit ihren Schritten
    const raum = raumGruppen.get("spiegel");
    for (const c of raum.children) spiegelWelt.add(c.clone());
    // (eigene Stoffe: der gespiegelte Wagen wird so hell wie der Raum, die echten Wagen über ihre Farbe je Wagen)
    const km = nebel(basis({ vertexColors: true }));
    const bm = nebel(basis({ map: wagenBildM.map }));
    spiegelWagen = new THREE.Group();
    spiegelWagen.add(new THREE.Mesh(wagenForm.form, km), new THREE.Mesh(wagenForm.front, bm));
    spiegelWagen.visible = false;
    spiegelWagen.userData.mats = [km, bm];
    spiegelWelt.add(spiegelWagen);
  }

  // Wirbeltunnel: die Röhre (dreht sich), Brücke, Stirnringe
  function wirbelBauen() {
    const g = raumGruppen.get("wirbel");
    const lang = WIRBEL.x1 - WIRBEL.x0;
    const geo = new THREE.CylinderGeometry(WIRBEL.r, WIRBEL.r, lang, 64, 1, true);
    geo.rotateZ(Math.PI / 2);
    const t = tex(wirbelBild());
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 2.5);
    wirbelRohr = mesh(geo, raumMat("wirbel", { map: t, side: THREE.BackSide }), g);
    wirbelRohr.position.set((WIRBEL.x0 + WIRBEL.x1) / 2, TIEF + WIRBEL.y, WIRBEL.z);
    const gitter = new THREE.BoxGeometry(R.wirbel.x1 - R.wirbel.x0, 0.05, WIRBEL.bruecke);
    const uv = gitter.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 1.5);
    faerbeLicht(gitter, "wirbel", 2.0, (R.wirbel.x0 + R.wirbel.x1) / 2, WIRBEL.z, TIEF - 0.025);
    mesh(gitter, raumMat("wirbel", { map: bild("holz"), vertexColors: true }), g).position.set((R.wirbel.x0 + R.wirbel.x1) / 2, TIEF - 0.025, WIRBEL.z);
    for (const [x, ry] of [[WIRBEL.x0 - 0.01, -Math.PI / 2], [WIRBEL.x1 + 0.01, Math.PI / 2]]) {
      const ring = new THREE.RingGeometry(WIRBEL.r, WIRBEL.r + 0.95, 64);
      ring.rotateY(ry);
      // (dunkel über Eckfarben: die Raumfarbe setzt das Licht jedes Bild auf Weiß mal Helligkeit — eine feste Farbe
      // ginge verloren, der Ring stand als weißes Viereck vor dem Tunnel)
      faerbe(ring, () => [0.0116, 0.0052, 0.0194]);
      mesh(ring, raumMat("wirbel", { vertexColors: true }), g).position.set(x, TIEF + WIRBEL.y, WIRBEL.z);
    }
  }

  // Spinnenhöhle, Fenstergang, Gruft: Netze in den oberen Ecken (schräg über die Ecke), Kokons, Särge, Pfeiler
  function netzeBauen() {
    const netzM = new Map();
    // (senkrecht quer über die Ecke: die Enden 3 cm vor beiden Wänden, oben 5 cm unter der Decke)
    const netz = (raum, x, y, z, ry, gr = 1.5) => {
      if (!netzM.has(raum)) netzM.set(raum, []);
      const p = new THREE.PlaneGeometry(gr, gr);
      p.rotateY(ry);
      p.translate(x, y, z);
      netzM.get(raum).push(faerbe(sauber(p, false), (px, py, pz) => lichtBei(raum, px, py, pz, 0, -1, 0).map((c) => c * 2.4 + 0.05)));
    };
    const ecke = (raum, cx, cz, sx, sz) => netz(raum, cx + sx * 0.55, auf(R[raum].h - 0.8), cz + sz * 0.55, Math.atan2(sx, sz) + Math.PI);
    const S = R.spinnen;
    ecke("spinnen", S.x1, S.z0, -1, 1);
    ecke("spinnen", S.x1, S.z1, -1, -1);
    ecke("spinnen", S.x0, S.z0, 1, 1);
    ecke("fenster", R.fenster.x1, R.fenster.z0, -1, 1);
    ecke("fenster", R.fenster.x0, R.fenster.z1, 1, -1);
    ecke("gruft", R.gruft.x1, R.gruft.z1, -1, -1);
    ecke("falsch", R.falsch.x0, R.falsch.z0, 1, 1);
    const netzT = tex(netzBild());
    for (const [raum, liste] of netzM) mesh(mergeGeometries(liste, false), raumMat(raum, { map: netzT, alphaTest: 0.35, side: THREE.DoubleSide, vertexColors: true }), raumGruppen.get(raum));
    // Kokons an der Decke der Höhle (an den Wänden, weit weg vom Gleis)
    const kokons = [];
    for (const [x, z, l] of [[45.4, -75.6, 0.9], [45.3, -72.6, 0.75], [43.0, -76.4, 0.8], [39.4, -76.4, 0.7]]) {
      const k = new THREE.SphereGeometry(0.22, 10, 8);
      k.scale(1, l / 0.44, 1);
      k.translate(x, auf(S.h) - 0.6 - l / 2, z);
      kokons.push(k, new THREE.CylinderGeometry(0.008, 0.008, 0.62, 4).translate(x, auf(S.h) - 0.3, z));
    }
    const kf = mergeGeometries(kokons.map((k) => faerbe(sauber(k, false), (x, y, z, nx, ny, nz) => lichtBei("spinnen", x, y, z, nx, ny, nz).map((c) => c * 3.2 * 0.85 + 0.02))), false);
    mesh(kf, raumMat("spinnen", { vertexColors: true }), raumGruppen.get("spinnen"));
    // Gruft: Pfeiler an der linken Wand (stecken je 1 cm in Boden, Decke und Wand), Särge (1 cm im Boden) mit
    // überstehendem Deckel, der 5 mm in den Kasten greift
    const gt = [];
    for (const x of PFEILER) gt.push(kastenForm(0.45, R.gruft.h + 0.02, 0.35, x, auf(R.gruft.h / 2), R.gruft.z1 + 0.01 - 0.175, "#56524e"));
    for (const x of SAERGE) {
      gt.push(kastenForm(2.1, 0.7, 0.85, x, auf(0.34), -58.4, "#3a2416"));
      gt.push(kastenForm(2.2, 0.08, 0.95, x, auf(0.725), -58.4, "#4a2e1c"));
    }
    mesh(mergeGeometries(gt.map((t) => faerbeLichtKopie(t, "gruft")), false), raumMat("gruft", { vertexColors: true }), raumGruppen.get("gruft"));
    // Schächte: Wurzeln brechen aus dem Stein und hängen herab — in A ziehen sie beim Sinken am Gesicht vorbei, in B
    // hängen sie vor den Augen, während der Aufzug still steht. Jede steckt 3 cm in der Wand und ragt höchstens 0,3 m
    // (Stirnwand) bzw. 0,18 m (Seiten) heraus: zum Wagen bleiben ≥ 0,35 m, zu den Seilen ≥ 0,25 m; das unterste Ende
    // hängt 3,7 m über dem Boden (über den Öffnungen unten)
    const zw = zufall(7303);
    const wz = { schachtA: [], schachtB: [] };
    const wurzel = (raum, wand, a, h, lang, raus) => {
      const Q = R[raum];
      const ort = (n, u, y) => (wand === "z0" ? [a + u, y, Q.z0 + n] : wand === "z1" ? [a + u, y, Q.z1 - n] : wand === "x0" ? [Q.x0 + n, y, a + u] : [Q.x1 - n, y, a + u]);
      const y = auf(h);
      const w1 = (zw() - 0.5) * 0.16;
      const w2 = (zw() - 0.5) * 0.16;
      wz[raum].push(rohr([ort(-0.03, 0, y), ort(raus * 0.55, w1 * 0.3, y - 0.04), ort(raus, w1, y - 0.22), ort(raus * 0.85, w2, y - lang * 0.6), ort(raus * 0.7, w2 + w1 * 0.5, y - lang)], 0.036, 0.005, 16, 6));
      // ein Seitentrieb: beginnt mitten im Hauptstrang, geht seitlich weg und wird dünn
      const s = zw() < 0.5 ? -1 : 1;
      wz[raum].push(rohr([ort(raus, w1, y - 0.22), ort(raus * 0.92, w1 + s * 0.08, y - 0.34), ort(raus * 0.8, w1 + s * 0.12, y - 0.6)], 0.018, 0.004, 8, 5));
    };
    wurzel("schachtA", "z0", 14.2, 5.55, 1.1, 0.28);
    wurzel("schachtA", "z0", 14.8, 4.7, 0.8, 0.22);
    wurzel("schachtA", "z0", 15.4, 5.2, 1.3, 0.3);
    wurzel("schachtA", "x0", -56.5, 5.0, 0.9, 0.18);
    wurzel("schachtA", "x0", -55.5, 5.45, 0.7, 0.15);
    wurzel("schachtA", "x1", -56.2, 5.3, 1.0, 0.18);
    wurzel("schachtA", "x1", -55.3, 4.5, 0.8, 0.16);
    wurzel("schachtB", "z1", 22.6, 5.7, 1.2, 0.27);
    wurzel("schachtB", "z1", 23.25, 4.9, 0.9, 0.22);
    wurzel("schachtB", "z1", 23.85, 5.4, 1.0, 0.3);
    wurzel("schachtB", "x0", -56.4, 5.2, 0.8, 0.16);
    wurzel("schachtB", "x1", -55.6, 5.5, 0.9, 0.18);
    for (const [raum, liste] of Object.entries(wz)) {
      const wf = mergeGeometries(liste.map((t) => faerbe(sauber(t, false), (x, y, z, nx, ny, nz) => lichtBei(raum, x, y, z, nx, ny, nz).map((c, i) => c * [0.5, 0.36, 0.26][i] * 1.6 + 0.006))), false);
      liste.forEach((t) => t.dispose());
      mesh(wf, raumMat(raum, { vertexColors: true }), raumGruppen.get(raum));
    }
  }

  // Falscher Ausgang: Türrahmen, Kasten mit Kirmeslicht hinter der Tür, Schild darüber
  function falschBauen() {
    const g = raumGruppen.get("falsch");
    const X = R.falsch.x0;
    const T = TUER;
    const teile = rahmen("x", X, T.z, T.breit, TIEF, TIEF + T.hoch, 0.12, 0.14, "#3a2416");
    mesh(mergeGeometries(teile.map((t) => faerbeLichtKopie(t, "falsch", 2.0)), false), raumMat("falsch", { vertexColors: true }), g);
    // (der Kasten liegt 1 cm tiefer als der Boden des Raums: sein Boden setzt nicht in derselben Ebene an)
    const tief = 1.1;
    const b = T.breit + 0.4;
    const h = T.hoch + 0.3;
    const y0 = TIEF - 0.01;
    const kasten = [
      flaeche([X - tief, y0, T.z - b / 2], [0, 0, b], [0, h, 0], [1, 0, 0], { uvU: (a) => 1 - a, uvV: (a, c) => c, masche: 1 }),
      flaeche([X - tief, y0, T.z - b / 2], [tief, 0, 0], [0, h, 0], [0, 0, 1], { uvU: () => 0.02, uvV: () => 0.9, masche: 1 }),
      flaeche([X - tief, y0, T.z + b / 2], [tief, 0, 0], [0, h, 0], [0, 0, -1], { uvU: () => 0.02, uvV: () => 0.9, masche: 1 }),
      flaeche([X - tief, y0, T.z - b / 2], [tief, 0, 0], [0, 0, b], [0, 1, 0], { uvU: () => 0.5, uvV: () => 0.05, masche: 1 }),
      flaeche([X - tief, y0 + h, T.z - b / 2], [tief, 0, 0], [0, 0, b], [0, -1, 0], { uvU: () => 0.5, uvV: () => 0.98, masche: 1 }),
    ];
    tuerKasten = mesh(mergeGeometries(kasten, false), nebel(basis({ map: tex(kirmesBild()) })), g);
    const schild = new THREE.PlaneGeometry(1.6, 0.4);
    schild.rotateY(Math.PI / 2);
    const st = tex(ausgangBild());
    neuMalen.push(st);
    mesh(schild, raumMat("falsch", { map: st, color: "#ffffff" }), g).position.set(X + 0.02, auf(T.hoch + 0.42), T.z);
  }

  // Bodennebel: zwei Schichten über dem Boden jedes Raums (nicht im Wirbel, nicht in den Schächten), ziehen langsam
  function nebelBauen() {
    const t = tex(nebelBild());
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    for (const [hoehe, staerke, tempo] of [[0.22, 0.5, 0.012], [0.58, 0.3, -0.008], ...(low ? [] : [[1.05, 0.16, 0.006]])]) {
      const liste = [];
      for (const q of RAEUME) {
        if (q.schacht || q.name === "wirbel") continue;
        const p = new THREE.PlaneGeometry(q.x1 - q.x0 - 0.04, q.z1 - q.z0 - 0.04);
        p.rotateX(-Math.PI / 2);
        p.translate((q.x0 + q.x1) / 2, TIEF + hoehe, (q.z0 + q.z1) / 2);
        const uv = p.attributes.uv;
        const pos = p.attributes.position;
        for (let i = 0; i < uv.count; i += 1) uv.setXY(i, pos.getX(i) / 3.2, pos.getZ(i) / 3.2);
        liste.push(p);
      }
      const tt = t.clone();
      tt.needsUpdate = true;
      texs.push(tt);
      const m = nebel(basis({ map: tt, color: "#b8c4d4", transparent: true, opacity: staerke, depthWrite: false }));
      const form = mergeGeometries(liste, false);
      liste.forEach((p) => p.dispose());
      const nm = mesh(form, m, innen);
      nm.renderOrder = 2;
      nebelSchichten.push({ m, t: tt, tempo });
    }
  }

  function lampenBauen() {
    const alle = [];
    for (const [raum, L] of Object.entries(LICHT)) for (const l of L.lampen) if (l.art !== "keine") alle.push({ raum, l });
    const flammeGeo = new THREE.ConeGeometry(0.028, 0.09, 6);
    flammeGeo.translate(0, 0.045, 0);
    const birneGeo = new THREE.IcosahedronGeometry(0.06, 1);
    geos.push(flammeGeo, birneGeo);
    const flM = nebel(basis({ color: "#ffffff" }));
    const imF = new THREE.InstancedMesh(flammeGeo, flM, alle.length);
    const imB = new THREE.InstancedMesh(birneGeo, flM, alle.length);
    const groesse = new THREE.Vector3();
    alle.forEach(({ raum, l }, i) => {
      const flamme = l.art === "kerze" || l.art === "fackel";
      const k = l.art === "fackel" ? 2.6 : 1;
      imF.setMatrixAt(i, flamme ? m4.compose(v3.set(l.x, l.y, l.z), qq.identity(), groesse.set(k, k, k)) : m4.makeScale(0, 0, 0));
      imB.setMatrixAt(i, flamme ? m4.makeScale(0, 0, 0) : m4.makeTranslation(l.x, l.y, l.z));
      imF.setColorAt(i, new THREE.Color(l.c));
      imB.setColorAt(i, new THREE.Color(l.c));
      lampen.push({ raum, l, i, flamme, k, farbe: lin(l.c) });
    });
    /** Arm von der Lampe (x, z) waagrecht zur nächsten Wand (steckt 1 cm darin), Höhe y — oder nichts. */
    const arm = (q, x, y, z) => {
      if (!q) return null;
      const d = [[x - q.x0, "x0"], [q.x1 - x, "x1"], [z - q.z0, "z0"], [q.z1 - z, "z1"]].sort((a, b) => a[0] - b[0])[0];
      if (d[0] > 0.45) return null;
      const lang = d[0] + 0.01;
      if (d[1] === "x0") return kastenForm(lang, 0.03, 0.03, x - lang / 2, y, z, "#2a2420");
      if (d[1] === "x1") return kastenForm(lang, 0.03, 0.03, x + lang / 2, y, z, "#2a2420");
      if (d[1] === "z0") return kastenForm(0.03, 0.03, lang, x, y, z - lang / 2, "#2a2420");
      return kastenForm(0.03, 0.03, lang, x, y, z + lang / 2, "#2a2420");
    };
    // Halter: Kerze/Fackel = Stiel (endet 4 mm unter der Flamme, steckt 1 cm im Teller) auf einem Teller, der Arm steckt
    // 5 mm im Teller; Birne = Kabel bis 1 cm in die Decke (im Schacht: Arm zur Wand und ein kurzes Kabel)
    const halter = { innen: [], spiegel: [] };
    for (const { raum, l, flamme, k } of lampen) {
      const q = raumBei(l.x, l.z);
      const ziel = raum === "spiegel" ? halter.spiegel : halter.innen;
      if (flamme) {
        const oben = l.y - 0.004;
        const teller = l.y - 0.16 * k;
        ziel.push(kastenForm(0.045, oben - (teller - 0.01), 0.045, l.x, (oben + teller - 0.01) / 2, l.z, l.art === "fackel" ? "#2a1a10" : "#e8e0cc"));
        ziel.push(kastenForm(0.16, 0.03, 0.16, l.x, teller - 0.015, l.z, "#3a3026"));
        const a = arm(q, l.x, teller - 0.04, l.z);
        if (a) ziel.push(a);
      } else if (q && !q.schacht) {
        const decke = TIEF + q.h + 0.01;
        ziel.push(kastenForm(0.015, decke - (l.y + 0.05), 0.015, l.x, (decke + l.y + 0.05) / 2, l.z, "#1a1a1c"));
      } else {
        ziel.push(kastenForm(0.015, 0.09, 0.015, l.x, l.y + 0.095, l.z, "#1a1a1c"));
        const a = arm(q, l.x, l.y + 0.135, l.z);
        if (a) ziel.push(a);
      }
    }
    const halterForm = (liste) => {
      const f = mergeGeometries(
        liste.map((g) =>
          faerbe(g, (x, y, z) => {
            const raum = raumBei(x, z)?.name;
            return raum ? lichtBei(raum, x, y, z, 0, 1, 0).map((v) => v * 1.4 + 0.05) : [0.1, 0.1, 0.1];
          }),
        ),
        false,
      );
      liste.forEach((g) => g.dispose());
      return f;
    };
    const halterM = nebel(basis({ vertexColors: true }));
    mesh(halterForm(halter.innen), halterM, innen);
    // die Kerzen des Spiegelsaals samt Haltern auch in der Spiegelwelt
    const hs = halterForm(halter.spiegel);
    mesh(hs, halterM, innen);
    spiegelWelt.add(new THREE.Mesh(hs, halterM));
    innen.add(imF, imB);
    flammen = { imF, imB };
    const sp = lampen.filter((L) => L.raum === "spiegel");
    spiegelFlammen = new THREE.InstancedMesh(flammeGeo, flM, Math.max(1, sp.length));
    sp.forEach((L, i) => {
      spiegelFlammen.setMatrixAt(i, m4.makeTranslation(L.l.x, L.l.y, L.l.z));
      spiegelFlammen.setColorAt(i, new THREE.Color(L.l.c));
    });
    spiegelWelt.add(spiegelFlammen);
  }

  function dekoBauen(bausatz) {
    if (!bausatz) return;
    for (const [raum, liste] of Object.entries(DEKO)) {
      const teile = [];
      for (const [name, x, z, h, rot, dy] of liste) {
        const v = bausatz.vorlagen.get(name);
        if (!v) continue;
        const bb = v.boundingBox;
        const k = h / Math.max(1e-3, bb.max.y - bb.min.y);
        const g = v.clone();
        g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
        g.scale(k, k, k);
        g.rotateY(rot);
        g.translate(x, TIEF + (dy || 0) + 0.002, z);
        teile.push(faerbe(g, (px, py, pz, nx, ny, nz) => lichtBei(raum, px, py, pz, nx, ny, nz).map((c) => c * 2.6 + 0.02)));
      }
      if (!teile.length) continue;
      const form = mergeGeometries(teile, false);
      teile.forEach((g) => g.dispose());
      const m = mesh(form, raumMat(raum, { map: bausatz.map, vertexColors: true }), raumGruppen.get(raum));
      if (raum === "spiegel") spiegelWelt.add(m.clone());
    }
  }

  /** Das Innere in kleinen Schritten bauen (je Bild einer — kein Ruckeln beim Einsteigen). */
  function innenBauen() {
    if (innenGebaut || bauSchritte) return;
    bauSchritte = [
      ...RAEUME.map((q) => () => raumBauen(q)),
      () => fensterBauen(),
      () => wirbelBauen(),
      () => netzeBauen(),
      () => falschBauen(),
      () => nebelBauen(),
      () => spiegelBauen(),
      () => lampenBauen(),
      () => {
        // (die Schienen unten: ein Stück je Raum, damit sie mit ihm dunkel werden und mit ihm ausgeblendet sind)
        const jeRaum = new Map();
        for (const l of laeufe.unten) {
          let teil = [];
          let raum = null;
          for (const p of l) {
            const r = raumBei(p[0], p[2])?.name || raum;
            if (r !== raum && teil.length) {
              if (!jeRaum.has(raum)) jeRaum.set(raum, []);
              jeRaum.get(raum).push([...teil, p]);
              teil = [];
            }
            raum = r;
            teil.push(p);
          }
          if (teil.length > 1) {
            if (!jeRaum.has(raum)) jeRaum.set(raum, []);
            jeRaum.get(raum).push(teil);
          }
        }
        for (const [raum, liste] of jeRaum) {
          if (!raum) continue;
          const hell = (x, y, z) => Math.min(1, lichtBei(raum, x, y, z, 0, 1, 0).reduce((a, b) => a + b, 0) * 0.9 + 0.04);
          const schienen = mesh(mergeGeometries(liste.map((l) => schienenForm(l, hell)), false), raumMat(raum, { vertexColors: true }), raumGruppen.get(raum));
          const orte = schwellenOrte(liste);
          const farbe = new THREE.Color();
          const holz = lin("#5a4030");
          const sm = raumMat(raum, { color: "#ffffff" });
          const fb = (x, y, z) => {
            const k = hell(x, y, z);
            return farbe.setRGB(holz[0] * k * 1.6, holz[1] * k * 1.6, holz[2] * k * 1.6);
          };
          raumGruppen.get(raum).add(schwellenIm(orte, sm, fb));
          // (im Spiegelsaal auch hinter dem Glas — eigene Schwellen statt einer Kopie der Vielfach-Form)
          if (raum === "spiegel") spiegelWelt.add(new THREE.Mesh(schienen.geometry, schienen.material), schwellenIm(orte, sm, fb));
        }
      },
      () => {
        schreck = baueSchrecks({ eltern: innen, licht, low, spiegelWelt, faerbeLicht, bild, nebel });
        ladeBausatz().then((b) => {
          if (weg) return;
          dekoBauen(b);
          schreck?.bausatz?.(b);
          if (b) innenNeu += 1;
        });
      },
    ];
  }

  // Schrift geladen → Bilder mit Schrift neu malen
  if (typeof document !== "undefined" && document.fonts?.load) {
    document.fonts
      .load(SCHRIFT)
      .then(() => {
        for (const t of neuMalen) t.userData.neu?.();
      })
      .catch(() => {});
  }

  // ── Bild für Bild ──
  const farbe = new THREE.Color();
  const flammenMass = new THREE.Vector3();
  let drinJetzt = false;
  /** Helligkeit des Raums, in dem ein Punkt liegt (oben 1). */
  const hellBei = (x, y, z) => {
    if (y > BODEN - 0.3 && !(x > INNEN.x0 && x < INNEN.x1 && z > INNEN.z0 && z < INNEN.z1 + 0.15)) return 1;
    const q = raumBei(x, z);
    if (!q) return 0.25;
    return Math.max(0.04, (licht[q.name] ?? 1) * 0.42);
  };

  /**
   * @param {number} dt
   * @param {number} time Uhr der Szene (s)
   * @param {number} ms Serverzeit
   * @param {{ kamera?: THREE.Camera, mein?: { tau: number, platz: number } | null, drin?: boolean }} o — mein: die eigene
   *   Fahrt (tau Sekunden nach der Abfahrt); drin: die Kamera ist im Haus oder darunter
   */
  function update(dt, time, ms, { kamera = null, mein = null, drin = false } = {}) {
    // Lauflicht, wackelnde Buchstaben, Riesengeist, Spinne am Turm
    if (lauflicht) {
      const { im, n } = lauflicht;
      const schritt = Math.floor(time * 6);
      for (let i = 0; i < n; i += 1) im.setColorAt(i, farbe.set((i + schritt) % 4 === 0 ? "#fff1b0" : (i + schritt) % 4 === 2 ? "#7dff5a" : "#c8901e"));
      im.instanceColor.needsUpdate = true;
    }
    for (const b of buchstaben) {
      b.m.position.y = b.y + Math.sin(time * 2.2 + b.i * 0.7) * 0.05;
      b.m.rotation.z = b.r + Math.sin(time * 1.6 + b.i * 1.3) * 0.04;
    }
    if (dachGeist) {
      const dg = dachGeist.gruppe;
      dg.position.set(H.mitte + Math.sin(time * 0.4) * 0.35, 7.0 + Math.sin(time * 1.1) * 0.25, H.z1 - 0.45);
      dg.rotation.set(0.12, Math.sin(time * 0.5) * 0.25, Math.sin(time * 0.8) * 0.06);
      dachGeist.arme[0].rotation.set(-0.5 + Math.sin(time * 2.6) * 0.5, 0, 0.4 + Math.sin(time * 2.6) * 0.3);
      dachGeist.arme[1].rotation.set(-0.5 + Math.sin(time * 2.6 + 1.5) * 0.5, 0, -0.4 - Math.sin(time * 2.6 + 1.5) * 0.3);
    }
    if (turmSpinne) {
      const W = FASSADE.x1 - FASSADE.x0;
      const sx = H.mitte + W / 2 - 0.9;
      const sy = 6.3 + Math.sin(time * 0.7) * 1.1 + Math.max(0, Math.sin(time * 0.23)) ** 30 * -1.6;
      turmSpinne.gruppe.position.set(sx, sy, H.z1 + 0.38);
      turmSpinne.gruppe.rotation.set(Math.PI / 2 - 0.1, Math.PI, 0, "YXZ");
      for (const l of turmSpinne.beine) l.huefte.rotation.z = l.s * (0.2 + Math.sin(time * 5 + l.i) * 0.12);
      turmSpinne.faden.position.set(sx, sy + 0.25, H.z1 + 0.38);
      turmSpinne.faden.scale.y = Math.max(0.01, TURM_GALGEN - 0.02 - (sy + 0.25));
    }
    // Wagen
    for (let w = 0; w < TAKT.wagen; w += 1) {
      const o = wagenOrt(w, ms);
      const r = o.r + o.dreh;
      m4.compose(v3.set(o.x, o.y, o.z), qq.setFromEuler(ee.set(0, r, 0)), s1);
      wagen.koerper.setMatrixAt(w, m4);
      wagen.bild.setMatrixAt(w, m4);
      farbe.setScalar(hellBei(o.x, o.y, o.z));
      wagen.koerper.setColorAt(w, farbe);
      wagen.bild.setColorAt(w, farbe);
    }
    for (const im of [wagen.koerper, wagen.bild]) {
      im.instanceMatrix.needsUpdate = true;
      im.instanceColor.needsUpdate = true;
    }
    // Aufzüge und Seile
    for (const [name, a] of Object.entries(aufzug)) {
      const st = aufzugStand(name, ms);
      a.g.position.y = st.y;
      a.b.material.color.setScalar(Math.min(1, hellBei(AUFZUEGE[name].x, st.y, AUFZUEGE[name].z) * 1.6));
      for (const s of a.seile) {
        s.position.y = st.y;
        s.scale.y = Math.max(0.01, INNEN.decke - st.y);
      }
    }
    // Türen
    for (const [name, liste] of Object.entries(fluegel)) {
      const w = tuerWinkel(name, ms) * (name === "A" ? 1 : -1);
      for (const { angel, seite } of liste) angel.rotation.y = -seite * w;
    }
    // Innen: bauen, wenn man selbst fährt; zeigen, solange man drin ist
    if (mein) innenBauen();
    if (bauSchritte) {
      bauSchritte.shift()?.();
      if (!bauSchritte.length) {
        bauSchritte = null;
        innenGebaut = true;
        innenNeu += 1;
      }
    }
    drinJetzt = !!(innenGebaut && mein && drin);
    innen.visible = drinJetzt;
    NEBEL_U.uGbAn.value = drinJetzt ? 1 : 0;
    if (!innenGebaut) return;
    for (const n of Object.keys(licht)) licht[n] = 1;
    schreck?.update(dt, mein ? mein.tau : -1, kamera, { platz: mein?.platz ?? 0, drin: drinJetzt, time });
    for (const [raum, mm] of raumMats) {
      const f = Math.max(0, licht[raum]);
      const zitter = raum === "gruft" || raum === "spiegel" || raum === "fenster" ? 0.92 + 0.08 * Math.sin(time * 13.1 + raum.length) * Math.sin(time * 7.3) : raum === "quetsch" ? (Math.sin(time * 31) > 0.93 ? 0.4 : 1) : 1;
      for (const m of mm) m.color.setScalar(f * zitter * (m.userData.grund ?? 1));
    }
    if (flammen) {
      for (const L of lampen) {
        const f = Math.max(0, licht[L.raum]);
        const z = L.flamme ? 0.8 + 0.2 * Math.sin(time * (9 + L.i) + L.i) : 1;
        const s = f > 0.05 ? L.k : 0;
        if (L.flamme) flammen.imF.setMatrixAt(L.i, m4.compose(v3.set(L.l.x, L.l.y, L.l.z), qq.identity(), flammenMass.set(s, s * (0.85 + 0.3 * z), s)));
        else flammen.imB.setColorAt(L.i, farbe.setRGB(L.farbe[0] * (0.2 + f * z), L.farbe[1] * (0.2 + f * z), L.farbe[2] * (0.2 + f * z)));
      }
      flammen.imF.instanceMatrix.needsUpdate = true;
      if (flammen.imB.instanceColor) flammen.imB.instanceColor.needsUpdate = true;
    }
    if (!drinJetzt || !kamera) return;
    // Nebelfarbe: so hell wie der Raum der Kamera (beim Blitz leuchtet der Nebel mit)
    const kamRaum = raumBei(kamera.position.x, kamera.position.z)?.name;
    const kamLicht = licht[kamRaum] ?? 1;
    NEBEL_U.uGbNebel.value.copy(NEBEL_FARBE).multiplyScalar(Math.max(0.35, Math.min(2.5, kamLicht)));
    // Fenster: Blick von der Kamera durchs Glas, Blitze, Geist, Bruch
    FENSTER_U.uKam.value.copy(kamera.position);
    FENSTER_U.uZeit.value = time;
    FENSTER_U.uBlitz.value = schreck?.blitz || 0;
    FENSTER_U.uLicht.value = licht.fenster;
    fensterMats.forEach((m, i) => {
      const f = schreck?.fenster?.[i];
      if (!f) return;
      m.uniforms.uGeist.value.copy(f.geist);
      m.uniforms.uKaputt.value = f.kaputt;
    });
    // Bodennebel zieht
    for (const s of nebelSchichten) {
      s.t.offset.x = (time * s.tempo) % 1;
      s.t.offset.y = (time * s.tempo * 0.6) % 1;
      s.m.color.setScalar(Math.min(1, 0.35 + 0.65 * Math.max(0.1, kamLicht)));
    }
    if (wirbelRohr) wirbelRohr.rotation.x = (time * WIRBEL.dreh) % (Math.PI * 2);
    if (tuerKasten) tuerKasten.material.color.setScalar(0.08 + 0.92 * (schreck?.tuerLicht ?? 1));
    if (spiegelRiss) spiegelRiss.visible = !!schreck?.spiegelRiss;
    // der eigene Wagen in der Spiegelwelt (dort, wo er wirklich ist — die Gruppe spiegelt ihn)
    if (spiegelWagen && mein) {
      const o = ortBei(mein.tau);
      const nah = o.y < TIEF + 0.1 && o.x > R.spiegel.x0 - 3 && o.x < R.spiegel.x1 + 1 && o.z < R.spiegel.z1 + 1;
      spiegelWagen.visible = nah;
      if (nah) {
        spiegelWagen.position.set(o.x, o.y, o.z);
        spiegelWagen.rotation.set(0, o.r + o.dreh, 0);
        const k = hellBei(o.x, o.y, o.z);
        for (const m of spiegelWagen.userData.mats) m.color.setScalar(k);
      }
    }
    // Räume, die weit weg sind, nicht zeichnen (die Wände sind dicht) — aber jeden Nachbarn (über eine Öffnung) eines
    // nahen Raums schon: sonst sah man durch die Öffnung ins Leere (ein schwarzer Pfeiler vor dem falschen Ausgang,
    // dahinter Schacht B, 14 m weg)
    const nah = new Set();
    for (const q of RAEUME) {
      const dx = Math.max(q.x0 - kamera.position.x, 0, kamera.position.x - q.x1);
      const dz = Math.max(q.z0 - kamera.position.z, 0, kamera.position.z - q.z1);
      if (Math.hypot(dx, dz) < 13) nah.add(q.name);
    }
    for (const q of RAEUME) {
      const g = raumGruppen.get(q.name);
      if (g) g.visible = [...NACHBARN[q.name]].some((n) => nah.has(n));
    }
    spiegelWelt.visible = raumGruppen.get("spiegel")?.visible ?? false;
  }

  // ── Figuren im Dunkeln: alle Lampen der Szene nur fürs Zeichnen dimmen ──
  let lichter = null;
  let sammelUhr = 0;
  const gemerkt = [];
  function vorRender(scene) {
    if (gemerkt.length) nachRender();
    if (!drinJetzt) return;
    if (!lichter || (sammelUhr += 1) > 120) {
      sammelUhr = 0;
      lichter = [];
      scene.traverse((o) => {
        if (o.isLight) lichter.push(o);
      });
    }
    const k = schreck?.figurLicht ?? 0.12;
    for (const l of lichter) {
      gemerkt.push(l, l.intensity);
      l.intensity *= l.isHemisphereLight ? Math.min(0.3, 0.06 + k) : Math.min(0.2, k * 0.5);
    }
  }
  function nachRender() {
    for (let i = 0; i < gemerkt.length; i += 2) gemerkt[i].intensity = gemerkt[i + 1];
    gemerkt.length = 0;
  }

  const U = UNTEN_HUELLE;
  const unterDerErde = (p) => p.y < BODEN - 0.4 && p.x > U.x0 - 1 && p.x < U.x1 + 1 && p.z > U.z0 - 1 && p.z < Math.max(U.z1, H.z1);
  return {
    gruppe,
    innen,
    ziele: { kasse: kasseZiel },
    /** Ist die Kamera im Haus (bei geschlossenen Türen) oder unter der Erde? */
    kameraDrin(p, ms) {
      if (unterDerErde(p)) return true;
      const imHaus = p.x > INNEN.x0 && p.x < INNEN.x1 && p.z > INNEN.z0 && p.z < INNEN.z1 && p.y < INNEN.decke;
      return imHaus && Math.abs(tuerWinkel("A", ms)) < 0.05 && Math.abs(tuerWinkel("B", ms)) < 0.05;
    },
    /** Im Haus oder darunter (auch bei offener Tür) — dort wird das Innere gezeichnet. */
    imHaus(p) {
      return unterDerErde(p) || (p.x > INNEN.x0 && p.x < INNEN.x1 && p.z > INNEN.z0 && p.z < INNEN.z1 + 0.1 && p.y < INNEN.decke);
    },
    update,
    vorRender,
    nachRender,
    /** Zähler: steigt, wenn das Innere neue Teile bekommen hat (dann vorab übersetzen und hochladen). */
    get innenNeu() {
      return innenNeu;
    },
    /** Wie stark die Kamera wackeln soll (Schrecks, Absacken, Quetschgang), 0 … 1. */
    get wackeln() {
      return schreck?.wackeln || 0;
    },
    /** (Prüfstand) Stand: gebaut?, Licht, Schrecks. */
    _stand: () => ({ innenGebaut, bauen: bauSchritte?.length || 0, sichtbar: innen.visible, licht: { ...licht }, schreck: schreck?._stand?.() || null }),
    dispose() {
      weg = true;
      schreck?.dispose();
      for (const x of [...geos, ...mats, ...texs]) x.dispose();
      gruppe.removeFromParent();
    },
  };
}

// ── Friedhof hinter den Fenstern (wie die Welten im Illusionswürfel: der Blick von der Kamera durchs Glas) ──
const FENSTER_VS = `
varying vec3 vWelt;
varying vec2 vUv;
varying float vGbTiefe;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWelt = w.xyz;
  vUv = uv;
  vec4 mv = viewMatrix * w;
  vGbTiefe = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const FENSTER_FS = `
uniform vec3 uKam;
uniform float uZeit;
uniform float uBlitz;
uniform float uBoden;
uniform float uWandX;
uniform float uLicht;
uniform vec4 uGeist;
uniform float uKaputt;
uniform float uMitte;
uniform vec3 uGbNebel;
uniform float uGbDichte;
uniform float uGbAn;
varying vec3 vWelt;
varying vec2 vUv;
varying float vGbTiefe;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < OKT; i++) {
    s += a * noise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return s;
}
vec3 li(vec3 c) { return pow(c, vec3(2.2)); }
float kapsel(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

vec3 ro;
vec3 rd;
// Punkt auf der Ebene d Meter hinter dem Glas: (z längs der Wand, Höhe über dem Boden)
vec2 eb(float d) {
  float t = (uWandX - d - ro.x) / min(rd.x, -1e-4);
  vec3 p = ro + rd * t;
  return vec2(p.z, p.y - uBoden);
}
vec3 dunst(vec3 c, float d) { return mix(c, li(vec3(0.16, 0.2, 0.27)) + uBlitz * 0.25, 1.0 - exp(-d * 0.03)); }
float bodenNebel(vec2 p, float d) { return exp(-max(p.y, 0.0) / 0.55) * (0.35 + 0.65 * fbm(vec2(p.x * 0.3 + uZeit * 0.12, p.y * 0.7 + d))); }

// Geist (Bettlaken) in seiner Ebene: Deckkraft, dunkle Stellen in a.y
vec2 geist(vec2 p) {
  vec2 q = vec2(p.x - uGeist.z, p.y - uGeist.w);
  float kopf = length(q - vec2(0.0, 0.2)) - 0.3;
  float b = 0.3 + (0.2 - q.y) * 0.28;
  float saum = -0.85 + 0.07 * sin(q.x * 18.0 + uZeit * 9.0);
  float leib = max(abs(q.x) - b, max(q.y - 0.2, saum - q.y));
  float arme = kapsel(q, vec2(-0.25, -0.05), vec2(-0.62, 0.12 + 0.08 * sin(uZeit * 7.0)), 0.08);
  arme = min(arme, kapsel(q, vec2(0.25, -0.05), vec2(0.62, 0.12 + 0.08 * sin(uZeit * 7.0 + 2.0)), 0.08));
  float form = min(min(kopf, leib), arme);
  float auge = min(length((q - vec2(-0.11, 0.25)) * vec2(1.0, 0.7)) - 0.055, length((q - vec2(0.11, 0.25)) * vec2(1.0, 0.7)) - 0.055);
  float mund = length((q - vec2(0.0, 0.05)) * vec2(1.0, 0.65)) - 0.06;
  float dunkel = 1.0 - smoothstep(0.0, 0.01, min(auge, mund));
  return vec2(1.0 - smoothstep(-0.01, 0.015, form), dunkel);
}
void geistMalen(inout vec3 col, float vorD, float hinterD) {
  if (uGeist.x < 0.5 || uGeist.y > hinterD || uGeist.y <= vorD) return;
  vec2 p = eb(uGeist.y);
  vec2 a = geist(p);
  vec3 g = mix(li(vec3(0.86, 0.9, 0.96)), li(vec3(0.02, 0.02, 0.03)), a.y);
  g *= 0.75 + 0.25 * smoothstep(-0.8, 0.5, p.y - uGeist.w);
  col = mix(col, dunst(g, uGeist.y), a.x * 0.94);
}

void main() {
  ro = uKam;
  rd = normalize(vWelt - uKam);
  float aus = max(-rd.x, 0.05);
  // Himmel: Verlauf, Sterne, Mond, ziehende Wolken, Blitz
  vec3 col = mix(li(vec3(0.1, 0.14, 0.2)), li(vec3(0.02, 0.035, 0.07)), smoothstep(-0.05, 0.6, rd.y));
  // (Sterne als runde Punkte in der Zelle — die ganze Zelle hell sah aus wie fliegende Zettel)
  vec2 sp = rd.zy / aus * 140.0;
  float stern = step(0.988, hash(floor(sp))) * smoothstep(0.2, 0.06, length(fract(sp) - 0.5));
  col += stern * smoothstep(0.05, 0.3, rd.y) * 0.4;
  vec3 md = normalize(vec3(-1.0, 0.42, -0.3));
  float mm = dot(rd, md);
  col = mix(col, li(vec3(0.95, 0.9, 0.74)) * (0.85 + 0.15 * noise(rd.zy * 160.0)), smoothstep(0.99935, 0.99955, mm));
  col += li(vec3(0.35, 0.4, 0.5)) * pow(max(mm, 0.0), 90.0) * 0.3;
  vec2 wp = rd.zy / aus;
  float w = fbm(wp * 1.3 + vec2(uZeit * 0.03, 0.0));
  float wd = smoothstep(0.45, 0.8, w) * smoothstep(-0.02, 0.25, rd.y);
  col = mix(col, li(vec3(0.1, 0.11, 0.15)) + li(vec3(0.3, 0.32, 0.36)) * pow(max(mm, 0.0), 20.0), wd * 0.85);
  col += uBlitz * li(vec3(0.75, 0.8, 0.95)) * (0.45 + 0.55 * w) * smoothstep(-0.1, 0.2, rd.y);
  // Boden
  if (rd.y < 0.0) {
    float tg = (uBoden - ro.y) / rd.y;
    vec3 pg = ro + rd * tg;
    float dg = uWandX - pg.x;
    vec3 gras = li(vec3(0.07, 0.09, 0.07)) * (0.6 + 0.6 * fbm(pg.xz * 1.5)) + uBlitz * 0.12;
    col = mix(dunst(gras, dg), col, smoothstep(40.0, 90.0, dg));
  }
  // Hügel (55 m)
  vec2 p = eb(55.0);
  float h = 4.0 + 6.0 * fbm(vec2(p.x * 0.03, 1.7));
  col = mix(col, dunst(li(vec3(0.03, 0.04, 0.06)), 55.0), 1.0 - smoothstep(-0.15, 0.15, p.y - h));
  // Kapelle mit Turm (24 m), ein warmes Fenster
  p = eb(24.0);
  float u = p.x + 66.0;
  float kap = max(abs(u) - 2.2, p.y - 4.0 - max(0.0, 2.2 - abs(u)) * 0.9);
  kap = min(kap, max(abs(u - 1.8) - 0.6, p.y - 8.5 - max(0.0, 0.6 - abs(u - 1.8)) * 3.0));
  kap = min(kap, max(abs(u - 1.8) - 0.05, abs(p.y - 10.6) - 0.5));
  kap = min(kap, max(abs(u - 1.8) - 0.3, abs(p.y - 10.7) - 0.05));
  vec3 kapF = li(vec3(0.03, 0.035, 0.05)) + uBlitz * 0.2;
  if (abs(u + 0.6) < 0.35 && p.y > 1.6 && p.y < 2.8) kapF = li(vec3(0.85, 0.55, 0.22)) * (0.7 + 0.3 * sin(uZeit * 3.0));
  col = mix(col, dunst(kapF, 24.0), 1.0 - smoothstep(-0.05, 0.05, kap));
  geistMalen(col, 10.0, 99.0);
  // tote Bäume (10 m)
  p = eb(10.0);
  float zelle = floor(p.x / 6.0);
  float lx = p.x - (zelle + 0.5) * 6.0 - (hash(vec2(zelle, 3.0)) - 0.5) * 2.5;
  float baum = 9.0;
  if (hash(vec2(zelle, 7.0)) > 0.3) {
    baum = max(abs(lx) - (0.2 - p.y * 0.025), p.y - 5.0);
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float s = mod(fi, 2.0) * 2.0 - 1.0;
      float y0 = 2.0 + fi * 0.75;
      baum = min(baum, kapsel(vec2(lx, p.y), vec2(0.0, y0), vec2(s * (1.1 + hash(vec2(zelle, fi)) * 0.9), y0 + 0.9 + hash(vec2(fi, zelle)) * 0.6), 0.06 - fi * 0.008));
    }
  }
  col = mix(col, dunst(li(vec3(0.02, 0.022, 0.03)) + uBlitz * 0.08, 10.0), 1.0 - smoothstep(-0.02, 0.02, baum));
  col = mix(col, dunst(li(vec3(0.42, 0.48, 0.56)), 10.0), bodenNebel(p, 10.0) * 0.45);
  geistMalen(col, 3.8, 10.0);
  // Grabsteine (3,8 m)
  p = eb(3.8);
  zelle = floor(p.x / 1.5);
  lx = p.x - (zelle + 0.5) * 1.5 - (hash(vec2(zelle, 1.0)) - 0.5) * 0.5;
  float kipp = (hash(vec2(zelle, 2.0)) - 0.5) * 0.25;
  vec2 q = vec2(lx * cos(kipp) - p.y * sin(kipp), lx * sin(kipp) + p.y * cos(kipp));
  float art = hash(vec2(zelle, 4.0));
  float br = 0.26 + hash(vec2(zelle, 5.0)) * 0.12;
  float ho = 0.6 + hash(vec2(zelle, 6.0)) * 0.4;
  float stein;
  if (art < 0.45) stein = min(max(abs(q.x) - br, max(q.y - ho, -q.y)), max(length(vec2(q.x, q.y - ho)) - br, -q.y));
  else if (art < 0.72) stein = min(max(abs(q.x) - 0.07, max(q.y - 1.15, -q.y)), max(abs(q.x) - 0.3, abs(q.y - 0.82) - 0.06));
  else stein = max(abs(q.x) - (0.2 - q.y * 0.06), max(q.y - 1.35 - max(0.0, 0.2 - abs(q.x)) * 1.5, -q.y));
  if (hash(vec2(zelle, 11.0)) < 0.15) stein = 9.0;
  vec3 steinF = li(vec3(0.2, 0.22, 0.26)) * (0.75 + 0.35 * smoothstep(-0.3, 0.3, -q.x) + 0.2 * noise(q * 18.0)) + uBlitz * 0.35;
  col = mix(col, dunst(steinF, 3.8), 1.0 - smoothstep(-0.01, 0.01, stein));
  col = mix(col, dunst(li(vec3(0.45, 0.5, 0.58)), 3.8), bodenNebel(p, 3.8) * 0.55);
  geistMalen(col, 1.3, 3.8);
  // Gitterzaun (1,3 m)
  p = eb(1.3);
  float f = abs(fract(p.x / 0.16) - 0.5);
  float zaun = max(f - 0.08, p.y - 1.25 - (1.0 - f / 0.08) * 0.12);
  zaun = min(zaun, max(abs(p.y - 0.22) - 0.025, -1.0));
  zaun = min(zaun, max(abs(p.y - 1.05) - 0.025, -1.0));
  zaun = max(zaun, -p.y);
  col = mix(col, li(vec3(0.015, 0.015, 0.02)) + uBlitz * 0.05, 1.0 - step(0.0, zaun));
  col = mix(col, li(vec3(0.42, 0.47, 0.55)), bodenNebel(p, 1.3) * 0.3);
  geistMalen(col, 0.0, 1.3);
  // Glas: Schmutz, dunkler Rand, beim Bruch ein Loch mit Sprüngen
  vec2 g = (vUv - 0.5) * vec2(2.4, 1.8);
  float r = length(g);
  float ang = atan(g.y, g.x);
  float loch = uKaputt * (1.0 - step(0.55 + 0.18 * noise(vec2(ang * 3.0, 1.0)), r));
  float riss = uKaputt * (1.0 - step(0.012, abs(fract(ang / 6.2832 * 9.0 + 0.3 * noise(vec2(r * 4.0, ang))) - 0.5))) * step(r, 1.3) * (1.0 - loch);
  if (loch < 0.5) {
    col *= 0.86 + 0.14 * fbm(vUv * vec2(6.0, 4.0));
    col += li(vec3(0.07, 0.08, 0.09)) * (1.0 - vUv.y) * 0.35;
  }
  col = mix(col, li(vec3(0.75, 0.8, 0.85)), riss);
  col *= 0.6 + 0.4 * min(1.0, uLicht);
  gl_FragColor = vec4(col, 1.0);
  ${NEBEL_GLSL}
  #include <colorspace_fragment>
}`;
