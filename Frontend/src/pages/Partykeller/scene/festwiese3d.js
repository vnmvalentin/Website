// scene/festwiese3d.js — die Festwiese direkt hinter dem Club (seit Runde 60; was wo steht: ../festwiese.js). Tor am
// Ende des Gehwegs, Weg an der Fahrbahn, Budengasse an der rechten Hausseite, hinter dem Haus der Platz: Bühne mit
// Boxentürmen und Bildschirm (laufendes Lied + DJ), Bierstand zum Selberzapfen, Garnituren, Schießbude mit laufenden
// Zielen und Bestenliste, Bühne, Treppe, Tor und Kasse am Riesenrad und seine offenen Gondeln (sie fahren nach der
// Serverzeit — ../festwiese.js gondelOrt). Dazu weiter die Wiese am Trichter der Achterbahn (Gras statt des schwarzen
// Stadtbodens, Runde 59).
// Seit 3.12.2026 (Nutzer): LED-Tanzfläche vor den Boxen im Takt des Saals, der Bildschirm zeigt das Kamerabild aus dem
// Saal (scene/kamera3d.js) mit Lied und DJ in einer Zeile darunter, Absperrgitter ums Riesenrad, mehr Deko
// (Wimpelketten, Strohballen, Feuerkörbe, Lichterbäume, Klohäuschen, Ballonwagen, Trampelpfade im Gras).
//
// Keine Lichter (ihre Zahl bestimmt die Shader, docs/ARBEITSWEISE-SPIELE.md): Alles leuchtet selbst, das Licht auf dem
// Boden ist in die Farben der Wiese eingerechnet. Festes je Material verschmolzen, Gleiches als InstancedMesh.
// Gras: Poly Haven „leafy_grass“ (CC0, public/media/cr3d/README.md) — eine echte Aufnahme statt eines gemalten Musters.
//
// BAUREGEL (Nutzer, Runde 60: „überlappende Visuals hinten … das hatten wir jetzt schon sehr oft“): Die Buden aus
// Runde 59 waren Kästen gleicher Breite, die ineinandersteckten — Seitenwände liefen durch die Rückwand, Boden und Deckel
// schlossen bündig mit den Wänden ab; an jeder Ecke lagen zwei gleich gerichtete Flächen in derselben Ebene und
// flimmerten. Hier gilt deshalb für jedes Teil: Wände stoßen stumpf aneinander (die Seitenwand endet an der Innenseite
// der Rückwand), was innen steht, ist schmaler als der Raum zwischen den Wänden, Deckel und Platten stehen über, Bilder
// und Schilder liegen 1–2 cm VOR ihrer Tafel und sind kleiner als sie, Gestreiftes ist EINE Fläche mit gemaltem Bild.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { schrift } from "./aussen3d.js";
import { kamerabildAuf } from "./kamera3d.js";
import { verschmelze } from "./verschmelzen.js";
import { MASTEN, RIESENRAD, TRICHTER_KUGEL, WIESE, WIESE_BODEN, ZELTE } from "../feld.js";
import { BALLEN, BALLONWAGEN, BIERSTAND, BIERTISCHE, BUDE, BUDEN, BUEHNE, DIXI, DIXIS, FEUERKOERBE, GASSE_MASTEN, LICHTBAEUME, LICHTERKETTE_MASTEN, RAD_BUEHNE, RAD_FAHRT, SCHIESSBUDE, STROHBALLEN, WEG_MASTEN, WIESE_TANZ, WIMPEL, ZAUN, gondelOrt, radZaunLinien, zielOrt } from "../festwiese.js";
import { STADT_BODEN } from "../achterbahn.js";
import { NOTAUSGANG } from "../aussen.js";

const B0 = STADT_BODEN; // Boden der Stadt (dort liegt die ferne Wiese am Trichter)
const DICK = 0.08; // Dicke der Zaunbretter

/** Farbe als [r, g, b] (0…1, linear wie im Bild). */
const rgb = (hex) => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};

/**
 * @param {{ g: THREE.Object3D, low?: boolean }} o — g: Gruppe der Festwiese (in der Gruppe der Achterbahn: sichtbar, wenn
 * draußen gezeichnet wird)
 */
export function baueFestwiese({ g, low = false }) {
  const geos = [];
  const mats = [];
  const texs = [];
  const instanzen = [];
  const schilder = [];
  const fest = new THREE.Group(); // alles, was sich nie bewegt — am Ende je Material verschmolzen
  g.add(fest);
  const basis = (o) => {
    const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
    mats.push(m);
    return m;
  };
  const farbM = new Map();
  /** Einfarbiges Material je Farbe nur einmal (so verschmilzt alles Gleichfarbige zu einer Form). */
  const farbe = (hex) => {
    if (!farbM.has(hex)) farbM.set(hex, basis({ color: hex }));
    return farbM.get(hex);
  };
  const teil = (geo, m, x, y, z, eltern = fest) => {
    geos.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    eltern.add(o);
    return o;
  };
  const kasten = (w, h, d, m, x, y, z, eltern) => teil(new THREE.BoxGeometry(w, h, d), m, x, y, z, eltern);
  const zyl = (r0, r1, h, m, x, y, z, seg = 10, eltern) => teil(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, eltern);
  const schild = (text, hex, breite, x, y, z, ry, eltern = g) => {
    const s = schrift(text, hex, breite);
    s.mesh.position.set(x, y, z);
    s.mesh.rotation.y = ry;
    eltern.add(s.mesh);
    schilder.push(s);
    return s;
  };
  const leinwand = (b, h) => {
    const c = document.createElement("canvas");
    c.width = b;
    c.height = h;
    return [c, c.getContext("2d")];
  };
  // Bilder, die 1–2 cm vor ihrer Tafel liegen (Bildschirm, Boxenfront, Karten): aus der Nähe reicht der Abstand, vom
  // Riesenrad oder aus der Achterbahn (über 100 m) löst der Tiefenpuffer ihn nicht mehr auf — dafür polygonOffset.
  const VORN = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const bildTex = (c, wiederholen = false) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    if (wiederholen) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    texs.push(t);
    return t;
  };
  const zielM = () => {
    // (je Ziel ein eigenes unsichtbares Material: zwei mit demselben würden zu EINER Form verschmolzen)
    const m = new THREE.MeshBasicMaterial({ visible: false });
    mats.push(m);
    return m;
  };
  const m4 = new THREE.Matrix4();
  const Z = ZAUN;
  const S = SCHIESSBUDE;
  const R = RIESENRAD;
  const RB = RAD_BUEHNE;
  const T = RAD_FAHRT.tor;
  const BU = BUEHNE;
  const BS = BIERSTAND;

  // ── Licht auf dem Boden: Grundlicht der Nacht plus alles, was in der Nähe leuchtet ──
  const lichtVon = (quellen, grund) => (x, z) => {
    const f = grund(x, z);
    for (const q of quellen) {
      const d = Math.hypot(x - q.x, z - q.z);
      if (d >= q.r) continue;
      const w = (1 - d / q.r) ** 2 * q.s;
      f[0] += q.c[0] * w;
      f[1] += q.c[1] * w;
      f[2] += q.c[2] * w;
    }
    return f.map((v) => Math.min(1.45, v));
  };
  const grasTex = new THREE.TextureLoader().load("/media/cr3d/tex/leafy_grass/diff.webp");
  grasTex.colorSpace = THREE.SRGBColorSpace;
  grasTex.wrapS = grasTex.wrapT = THREE.RepeatWrapping;
  grasTex.anisotropy = 4;
  texs.push(grasTex);
  // (die Karte gleich mitgeben: kommt sie erst nach dem Laden dazu, übersetzt die Grafikkarte den Shader neu)
  const grasM = basis({ map: grasTex, vertexColors: true });
  /** Ein Stück Boden: Rechteck in der Höhe y, Raster `masche` Meter, Farbe je Ecke aus `licht`, getönt mit `ton`. */
  const bodenStueck = (x0, x1, z0, z1, y, masche, licht, ton = [1, 1, 1]) => {
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.max(1, Math.round((x1 - x0) / masche)), Math.max(1, Math.round((z1 - z0) / masche))).rotateX(-Math.PI / 2);
    geo.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    const p = geo.attributes.position;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 1) {
      const x = p.getX(i);
      const z = p.getZ(i);
      geo.attributes.uv.setXY(i, x / 4.5, z / 4.5); // eine Kachel Gras alle 4,5 m
      col.set(licht(x, z).map((v, k) => v * ton[k]), i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return geo;
  };

  // ── Die ferne Wiese am Trichter (Runde 59): Gras im Licht der Zelte, Masten und der Discokugel ──
  {
    const W = WIESE_BODEN;
    const licht = lichtVon(
      [
        ...ZELTE.map((z) => ({ x: z.x, z: z.z + z.r + 1, r: 9, c: [1.0, 0.82, 0.56], s: 0.5 })),
        ...MASTEN.map((m) => ({ x: m.x, z: m.z, r: 15, c: [0.78, 0.86, 1.0], s: 0.4 })),
        { x: TRICHTER_KUGEL.x, z: TRICHTER_KUGEL.z, r: 36, c: [0.78, 0.62, 1.0], s: 0.32 },
      ],
      (x, z) => {
        // über der Wiese mit den vielen Lichtern (../feld.js WIESE) ein bunter Hauch
        const menge = x > WIESE.x0 && x < WIESE.x1 && z > WIESE.z0 && z < WIESE.z1 ? 0.07 : 0;
        return [0.2 + menge, 0.25 + menge * 0.7, 0.3 + menge];
      },
    );
    const geo = bodenStueck(W.x0, W.x1, W.z0, W.z1, B0, low ? 4 : 2, licht);
    geos.push(geo);
    const fern = new THREE.Mesh(geo, grasM);
    fern.renderOrder = -1;
    g.add(fern);
  }

  // ── Der Boden hinter dem Club: Platz (Gras), Gasse und Weg (festgetretene Erde) ──
  const BIRN_FARBEN = ["#ffd27a", "#ff8fbf", "#8ff0ff", "#ffe9b0", "#b8ff8a"].map(rgb);
  {
    const warm = [1.0, 0.78, 0.46];
    const licht = lichtVon(
      [
        ...LICHTERKETTE_MASTEN.map((m) => ({ x: m.x, z: m.z, r: 9, c: warm, s: 0.5 })),
        ...GASSE_MASTEN.map((m) => ({ x: m.x, z: m.z, r: 7, c: warm, s: 0.45 })),
        ...WEG_MASTEN.map((m) => ({ x: m.x, z: m.z, r: 7, c: warm, s: 0.45 })),
        ...BUDEN.map((b) => ({ x: b.x - BUDE.tief / 2 - 1.2, z: b.z, r: 7.5, c: rgb(b.farbe).map((v) => 0.45 + 0.55 * v), s: 0.65 })),
        { x: S.theke + 1.4, z: S.z, r: 9, c: [1.0, 0.62, 0.55], s: 0.8 },
        { x: BS.x - BS.tief / 2 - 1.4, z: BS.z, r: 9, c: [0.75, 0.86, 1.0], s: 0.7 },
        { x: BU.x, z: BU.z - 3.5, r: 15, c: [1.0, 0.55, 0.85], s: 0.75 },
        { x: BU.x - 5, z: BU.z - 2, r: 8, c: [0.4, 0.95, 0.9], s: 0.5 },
        { x: BU.x + 5, z: BU.z - 2, r: 8, c: [0.4, 0.95, 0.9], s: 0.5 },
        { x: R.x, z: R.z + 3, r: 19, c: [1.0, 0.84, 0.62], s: 0.6 },
        { x: T.x, z: T.z, r: 6, c: [1.0, 0.9, 0.7], s: 0.5 },
        { x: Z.wx0, z: (Z.wz0 + Z.wz1) / 2, r: 8, c: [1.0, 0.5, 0.8], s: 0.7 },
        // (3.12.2026) Schein der Tanzfläche, Feuer in den Körben, Lichter in den Bäumen
        { x: (WIESE_TANZ.x0 + WIESE_TANZ.x1) / 2, z: (WIESE_TANZ.z0 + WIESE_TANZ.z1) / 2, r: 11, c: [0.75, 0.5, 1.0], s: 0.4 },
        ...FEUERKOERBE.map((f) => ({ x: f.x, z: f.z, r: 6.5, c: [1.0, 0.55, 0.22], s: 0.8 })),
        ...LICHTBAEUME.map((b) => ({ x: b.x, z: b.z, r: 5, c: warm, s: 0.35 })),
      ],
      () => [0.2, 0.25, 0.3],
    );
    const erde = [1.0, 0.86, 0.68];
    // Trampelpfade (3.12.2026): Wo alle laufen — vom Ende der Gasse zum Riesenrad, zur Tanzfläche, zum Bierstand und von
    // der Tanzfläche zur Schießbude —, ist das Gras zu Erde getreten (nur die Farbe der Ecken, keine eigene Fläche)
    const PFADE = [
      [[48.6, -16.4], [43, -36.8]],
      [[48.6, -16.4], [33.2, -22]],
      [[48.6, -16.4], [57, -24]],
      [[21, -24.5], [14.6, -30]],
    ];
    const pfadAnteil = (x, z) => {
      let d = 9;
      for (const [[ax, az], [bx, bz]] of PFADE) {
        const lx = bx - ax;
        const lz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * lx + (z - az) * lz) / (lx * lx + lz * lz)));
        d = Math.min(d, Math.hypot(x - ax - lx * t, z - az - lz * t));
      }
      return d < 1.0 ? 0.85 : d < 2.2 ? 0.85 * (1 - (d - 1.0) / 1.2) : 0;
    };
    const lichtPlatz = (x, z) => {
      const f = licht(x, z);
      const w = pfadAnteil(x, z);
      return w ? f.map((v, k) => v * (1 - w + w * erde[k] * 0.92)) : f;
    };
    const masche = low ? 2.4 : 1.2;
    // (drei Stücke nebeneinander, nirgends übereinander; der Weg beginnt, wo das Pflaster des Gehwegs endet — x 21,3)
    const stuecke = [
      bodenStueck(Z.x0, Z.x1, Z.z0, Z.z1, 0, masche, lichtPlatz),
      bodenStueck(Z.gx0, Z.gx1, Z.z1, Z.wz0, 0, masche, licht, erde),
      bodenStueck(21.3, Z.gx1, Z.wz0, Z.wz1, 0, masche, licht, erde),
    ];
    const geo = mergeGeometries(stuecke);
    for (const s of stuecke) s.dispose();
    geos.push(geo);
    const nah = new THREE.Mesh(geo, grasM);
    nah.renderOrder = -1;
    g.add(nah);
  }

  // ── Fahrbahn neben dem Weg: Die Straße vor dem Club (scene/strasse3d.js) endet bei x 30 — hier läuft sie weiter, bis
  // hinter die Gasse (sonst lag neben dem Weg nur der schwarze Boden der Stadt). Gleiche Höhe, schließt stumpf an.
  {
    const BAHN_Z = Z.wz1 + 0.3 + 3.75;
    kasten(28, 0.06, 7.5, farbe("#17171c"), 44, -0.14, BAHN_Z);
    for (let x = 30.6; x < 57; x += 3.2) kasten(1.6, 0.012, 0.14, farbe("#cfcab8"), x + 0.8, -0.1, BAHN_Z);
    // Bordstein zwischen Weg und Fahrbahn (hinter dem Zaun, 2 cm Luft)
    kasten(Z.gx1 - 21.3, 0.16, 0.24, farbe("#4a4a52"), (Z.gx1 + 21.3) / 2, -0.04, Z.wz1 + 0.18);
  }

  // ── Zäune: Bretter mit gemalter Maserung, stumpf gestoßen (kein Brett steckt im anderen) ──
  const brettTex = (() => {
    const [c, x] = leinwand(256, 256);
    for (let i = 0; i < 8; i += 1) {
      const hell = 46 + ((i * 37) % 5) * 5;
      x.fillStyle = `rgb(${hell + 28}, ${hell + 8}, ${hell - 8})`;
      x.fillRect(i * 32, 0, 32, 256);
      x.fillStyle = "rgba(0,0,0,0.42)";
      x.fillRect(i * 32, 0, 2, 256);
      x.fillStyle = "rgba(255,255,255,0.05)";
      x.fillRect(i * 32 + 9 + (i % 3) * 5, 0, 2, 256);
    }
    x.fillStyle = "rgba(0,0,0,0.3)";
    x.fillRect(0, 0, 256, 10);
    return bildTex(c, true);
  })();
  const zaunM = basis({ map: brettTex });
  /** Ein Zaunstück längs x (z fest) oder längs z (x fest), von a bis b, Höhe h. Die Maserung wiederholt sich alle 2 m. */
  const zaun = (achse, fest0, a, b, h = 2.3) => {
    const lang = b - a;
    const geo = new THREE.BoxGeometry(lang, h, DICK);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setX(i, uv.getX(i) * (lang / 2));
    if (achse === "z") geo.rotateY(Math.PI / 2);
    return teil(geo, zaunM, achse === "x" ? (a + b) / 2 : fest0, h / 2, achse === "x" ? fest0 : (a + b) / 2);
  };
  const d2 = DICK / 2;
  const TOR_P = 0.3; // Pfosten des Eingangstors (Kantenlänge)
  // Platz: hinten (durchgehend, hält die Ecken), links niedrig (dahinter steigt der Kettenlift der Achterbahn), rechts,
  // vorn zum Haus in zwei Stücken (dazwischen mündet die Gasse)
  zaun("x", Z.z0, Z.x0 - d2, Z.x1 + d2);
  zaun("z", Z.x0, Z.z0 + d2, Z.z1 - d2, 1.25);
  zaun("z", Z.x1, Z.z0 + d2, Z.z1 - d2);
  // (vorn zum Haus seit Runde 81 mit einer Lücke vor dem Notausgang des Clubs: zwei Stücke, an der Lücke je ein Pfosten,
  // der die Enden der Bretter umschließt)
  {
    const l0 = NOTAUSGANG.x0 - 0.15;
    const l1 = NOTAUSGANG.x1 + 0.15;
    zaun("x", Z.z1, Z.x0 - d2, l0);
    zaun("x", Z.z1, l1, Z.gx0 - d2);
    for (const x of [l0, l1]) kasten(0.16, 2.5, 0.16, farbe("#3b2a55"), x, 1.25, Z.z1);
  }
  zaun("x", Z.z1, Z.gx1 + d2, Z.x1 + d2);
  // Gasse: links am Anbau entlang durchgehend, rechts zwischen den Buden
  zaun("z", Z.gx0, Z.z1 - d2, Z.wz0 + d2);
  {
    const kanten = [Z.z1 - d2, ...BUDEN.flatMap((b) => [b.z - BUDE.breit / 2, b.z + BUDE.breit / 2]), Z.wz1 + d2];
    for (let i = 0; i < kanten.length; i += 2) zaun("z", Z.gx1, kanten[i], kanten[i + 1]);
  }
  // Weg: zum Haus hin und an der Fahrbahn, je vom Pfosten des Tors bis an den Zaun der Gasse
  zaun("x", Z.wz0, Z.wx0 + TOR_P / 2, Z.gx0 - d2);
  zaun("x", Z.wz1, Z.wx0 + TOR_P / 2, Z.gx1 - d2);

  // ── Tor am Ende des Gehwegs: zwei Pfosten in der Linie der Zäune, Balken dazwischen, Leuchtschrift zur Straße ──
  const torM = farbe("#3b2a55");
  const birnen = []; // alle Birnen (Ketten, Buden, Tore): Ort und Farbe
  const birnFarben = [];
  {
    const TH = 4.1;
    for (const z of [Z.wz0, Z.wz1]) kasten(TOR_P, TH, TOR_P, torM, Z.wx0, TH / 2, z);
    // (der Balken ist schmaler als die Pfosten und endet an ihren Innenseiten)
    const lang = Z.wz1 - Z.wz0 - TOR_P;
    kasten(0.2, 0.7, lang, farbe("#1f1c26"), Z.wx0, TH - 0.55, (Z.wz0 + Z.wz1) / 2);
    schild("FESTWIESE", "#ff5fb4", 5.2, Z.wx0 - 0.115, TH - 0.55, (Z.wz0 + Z.wz1) / 2, -Math.PI / 2);
    for (let i = 0; i <= 18; i += 1) {
      birnen.push(Z.wx0, TH + 0.12, Z.wz0 + ((Z.wz1 - Z.wz0) * i) / 18);
      birnFarben.push(...rgb(["#ff3f9e", "#ffcf3a", "#19d3c5"][i % 3]));
    }
  }

  // ── Lichterketten: Masten, Drähte, Birnen (je ein Zeichenaufruf) ──
  const MAST_H = 4.3;
  const alleMasten = [...LICHTERKETTE_MASTEN, ...GASSE_MASTEN, ...WEG_MASTEN];
  const mastGeo = new THREE.CylinderGeometry(0.06, 0.08, MAST_H, 6).translate(0, MAST_H / 2, 0);
  geos.push(mastGeo);
  const masten = new THREE.InstancedMesh(mastGeo, farbe("#2b2a33"), alleMasten.length);
  alleMasten.forEach((m, k) => masten.setMatrixAt(k, m4.makeTranslation(m.x, 0, m.z)));
  instanzen.push(masten);
  g.add(masten);
  const ketten = [];
  const raster = (liste) => {
    const xs = [...new Set(liste.map((m) => m.x))].sort((a, b) => a - b);
    const zs = [...new Set(liste.map((m) => m.z))].sort((a, b) => a - b);
    for (const z of zs) for (let i = 0; i < xs.length - 1; i += 1) ketten.push([{ x: xs[i], z }, { x: xs[i + 1], z }]);
    for (const x of xs) for (let i = 0; i < zs.length - 1; i += 1) ketten.push([{ x, z: zs[i] }, { x, z: zs[i + 1] }]);
    return { xs, zs };
  };
  raster(LICHTERKETTE_MASTEN);
  {
    // Gasse: zusätzlich schräg über Kreuz — über den Köpfen hängt ein Netz aus Licht
    const { xs, zs } = raster(GASSE_MASTEN);
    for (let i = 0; i < zs.length - 1; i += 1) ketten.push([{ x: xs[0], z: zs[i] }, { x: xs[1], z: zs[i + 1] }]);
    raster(WEG_MASTEN);
  }
  const draht = [];
  for (const [a, b] of ketten) {
    const lang = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.max(2, Math.round(lang / 0.7));
    const durch = Math.min(1.1, lang * 0.045);
    let vor = null;
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      const p = [a.x + (b.x - a.x) * t, MAST_H - 0.15 - durch * 4 * t * (1 - t), a.z + (b.z - a.z) * t];
      if (vor) draht.push(...vor, ...p);
      vor = p;
      if (i > 0 && i < n) {
        birnen.push(p[0], p[1] - 0.06, p[2]);
        birnFarben.push(...BIRN_FARBEN[(birnen.length / 3) % BIRN_FARBEN.length]);
      }
    }
  }
  const drahtGeo = new THREE.BufferGeometry();
  drahtGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(draht), 3));
  geos.push(drahtGeo);
  const drahtM = new THREE.LineBasicMaterial({ color: "#1c1b22" });
  mats.push(drahtM);
  g.add(new THREE.LineSegments(drahtGeo, drahtM));
  const punktTex = (() => {
    const [c, x] = leinwand(32, 32);
    const v = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    v.addColorStop(0, "rgba(255,255,255,1)");
    v.addColorStop(0.35, "rgba(255,255,255,0.75)");
    v.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = v;
    x.fillRect(0, 0, 32, 32);
    return bildTex(c);
  })();
  const punkte = (pos, farben, groesse, dynamisch = false) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(farben), 3));
    geos.push(geo);
    const m = new THREE.PointsMaterial({ size: groesse, sizeAttenuation: true, map: punktTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    mats.push(m);
    const p = new THREE.Points(geo, m);
    if (dynamisch) p.frustumCulled = false;
    g.add(p);
    return p;
  };

  // ── Buden ──
  const holzM = farbe("#5a3a22");
  const holzHell = farbe("#8a6038");
  const dunkelM = farbe("#1f1c26");
  const lampeM = farbe("#ffe0a8");
  /** Gestreiftes Tuch als Bild (eine Fläche statt vieler Streifen-Kästen). */
  const streifenTex = (hex) => {
    const [c, x] = leinwand(256, 32);
    for (let i = 0; i < 12; i += 1) {
      x.fillStyle = i % 2 ? hex : "#f4efe6";
      x.fillRect((i * 256) / 12, 0, 256 / 12 + 1, 32);
    }
    return bildTex(c);
  };
  /**
   * Eine Bude. Mitte (x, z), breit längs z, tief längs x, Öffnung nach r (−1: nach −x, +1: nach +x). Aufbau von außen
   * nach innen, nichts steckt ineinander:
   *   Rückwand über die ganze Breite · Seitenwände von der Vorderkante bis an die INNENSEITE der Rückwand · Boden und
   *   Theke zwischen den Seitenwänden mit 2 cm Luft · Thekenplatte über der Theke, steht über · Deckel liegt oben auf und
   *   steht ringsum 15 cm über · Blende über der Öffnung zwischen den Seitenwänden, 2 cm hinter der Vorderkante · Schild
   *   auf einer Tafel, die auf dem Deckel steht · Vordach: EINE schräge Fläche mit gemalten Streifen, 3 cm vor der Deckelkante.
   * → { vorn (x der Vorderkante), platte (Höhe der Thekenplatte) }
   */
  function bude({ x, z, breit, tief, hoch, r, tuch, name, innen = "#3b2433", thekeFarbe = null, schildFarbe = null, dachWeit = 1.45 }) {
    const W = 0.1; // Wandstärke
    const vorn = x + (r * tief) / 2;
    const hinten = x - (r * tief) / 2;
    const nachInnen = -r; // Richtung von der Vorderkante in die Bude
    // Rückwand (über die ganze Breite)
    kasten(W, hoch, breit, holzM, hinten + (r * W) / 2, hoch / 2, z);
    // (innen farbig: eine dünne Platte 1 cm vor der Rückwand, kleiner als der Raum — von außen bleibt die Bude aus Holz)
    kasten(0.02, hoch - 0.2, breit - 2 * W - 0.06, farbe(innen), hinten + r * (W + 0.02), hoch / 2, z);
    // Seitenwände: von der Vorderkante bis an die Innenseite der Rückwand
    for (const s of [-1, 1]) kasten(tief - W, hoch, W, holzHell, x + (r * W) / 2, hoch / 2, z + s * (breit / 2 - W / 2));
    // Deckel: liegt auf den Wänden, steht ringsum über
    kasten(tief + 0.3, 0.1, breit + 0.3, holzM, x, hoch + 0.05, z);
    // Boden zwischen den Wänden
    kasten(tief - W - 0.04, 0.09, breit - 2 * W - 0.04, holzM, x + (r * W) / 2, 0.045, z);
    // Theke und Platte
    const thekeX = vorn + nachInnen * 0.27;
    kasten(0.5, 1.0, breit - 2 * W - 0.06, thekeFarbe ? farbe(thekeFarbe) : holzHell, thekeX, 0.6, z);
    kasten(0.64, 0.05, breit - 2 * W - 0.02, dunkelM, vorn + nachInnen * 0.25, 1.135, z);
    // Blende über der Öffnung; das Schild steht als Tafel auf dem Deckel (unter dem Vordach sah man es vom Platz aus nur
    // halb): die Tafel 25 cm hinter der Vorderkante, die Schrift 1,5 cm davor und schmaler
    kasten(0.06, 0.6, breit - 2 * W - 0.02, dunkelM, vorn + nachInnen * 0.05, hoch - 0.32, z);
    const tafelB = Math.min(breit - 0.4, 5);
    kasten(0.08, 0.66, tafelB, dunkelM, vorn + nachInnen * 0.25, hoch + 0.43, z);
    schild(name, schildFarbe || tuch, tafelB - 0.5, vorn + nachInnen * 0.195, hoch + 0.43, z, r > 0 ? Math.PI / 2 : -Math.PI / 2);
    // Vordach: eine Fläche, oben 3 cm vor der Deckelkante, fällt nach außen ab
    const oben = vorn + r * 0.18;
    const aussen = vorn + r * dachWeit;
    const dachGeo = new THREE.BufferGeometry();
    const yO = hoch + 0.06;
    const yA = hoch - 0.42;
    const b2 = breit / 2 + 0.25;
    dachGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([oben, yO, z - b2, oben, yO, z + b2, aussen, yA, z - b2, aussen, yA, z + b2]), 3));
    dachGeo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 1, 1, 1, 0, 0, 1, 0]), 2));
    dachGeo.setIndex([0, 1, 2, 2, 1, 3]);
    geos.push(dachGeo);
    g.add(new THREE.Mesh(dachGeo, basis({ map: streifenTex(tuch), side: THREE.DoubleSide })));
    // Birnen an der Kante des Vordachs
    const n = Math.round(breit / 0.35);
    for (let i = 0; i <= n; i += 1) {
      birnen.push(aussen, yA - 0.07, z - b2 + (2 * b2 * i) / n);
      birnFarben.push(...rgb(i % 2 ? "#ffe2a0" : tuch).map((v) => 0.6 + 0.4 * v));
    }
    // innen warmes Licht: ein Leuchtkasten unter dem Deckel (4 cm Luft, kleiner als der Raum)
    kasten(tief - 0.7, 0.03, breit - 0.7, lampeM, x + (r * 0.1) / 2, hoch - 0.06, z);
    return { vorn, thekeX, platte: 1.16 };
  }
  // Seit Runde 84 verkaufen Zuckerwatte- und Crêpe-Bude wirklich (../festwiese.js BUDEN_ESSEN): E an der Theke, in jeder
  // Bude ein Verkäufer (die Szene stellt ihn in budenLeute — so ist er nur zu sehen, wenn die Wiese gezeichnet wird)
  const budenZiele = {};
  const budenLeute = new THREE.Group();
  g.add(budenLeute);
  let watteDreh = null; // die Wolke in der Zuckerwatte-Maschine (dreht sich)
  let watteOrt = null;
  for (const b of BUDEN) {
    const o = bude({ x: b.x, z: b.z, breit: BUDE.breit, tief: BUDE.tief, hoch: BUDE.hoch, r: -1, tuch: b.farbe, name: b.name });
    // was auf der Theke steht (alles steht auf der Platte, nichts steckt in ihr)
    if (b.name === "ZUCKERWATTE") {
      // drei fertige Zuckerwatten rechts, links die Maschine: Sockel, darauf der Kessel (offen, innen eine rosa Wolke,
      // die sich dreht). Kessel 2 cm über dem Sockel, die Wolke kleiner als der Kessel.
      for (let i = 0; i < 3; i += 1) {
        const zz = b.z + 0.35 + i * 0.38;
        zyl(0.012, 0.012, 0.3, farbe("#f4efe6"), o.thekeX, o.platte + 0.15, zz, 5);
        teil(new THREE.IcosahedronGeometry(0.15, 1), farbe(["#ffb3dc", "#b9e6ff", "#ffb3dc"][i]), o.thekeX, o.platte + 0.42, zz);
      }
      const mz = b.z - 0.65;
      zyl(0.16, 0.2, 0.2, farbe("#9aa3b2"), o.thekeX, o.platte + 0.1, mz, 16);
      const kessel = new THREE.CylinderGeometry(0.34, 0.27, 0.24, 24, 1, true);
      teil(kessel, basis({ color: "#d9dee6", side: THREE.DoubleSide }), o.thekeX, o.platte + 0.34, mz);
      watteDreh = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 8, 20), basis({ color: "#ffc4e4" }));
      geos.push(watteDreh.geometry);
      watteDreh.rotation.x = Math.PI / 2;
      watteDreh.position.set(o.thekeX, o.platte + 0.36, mz);
      g.add(watteDreh);
      watteOrt = { x: o.thekeX, z: mz };
    } else if (b.name === "LOSE") {
      for (let i = 0; i < 3; i += 1) zyl(0.22, 0.17, 0.3, farbe(["#ff3f9e", "#19d3c5", "#ffcf3a"][i]), o.thekeX, o.platte + 0.15, b.z - 0.9 + i * 0.9, 12);
    } else {
      for (const dz of [-0.5, 0.5]) zyl(0.3, 0.3, 0.05, farbe("#3a3a40"), o.thekeX, o.platte + 0.025, b.z + dz, 16);
      zyl(0.26, 0.26, 0.04, farbe("#e8c98a"), o.thekeX, o.platte + 0.07, b.z - 0.5, 16);
    }
    // E an der Theke (unsichtbarer Block wie am Bierstand: von der Vorderkante 0,5 m in die Gasse, bis über Augenhöhe)
    if (b.essen) budenZiele[b.essen] = kasten(0.9, 2.8, BUDE.breit - 0.5, zielM(), o.vorn - 0.2, 1.4, b.z, g);
  }

  // ── Bierstand: zapfen kann man selbst (E an der Theke) ──
  const barZiel = (() => {
    const o = bude({ x: BS.x, z: BS.z, breit: BS.breit, tief: BS.tief, hoch: BS.hoch, r: -1, tuch: BS.farbe, name: "BIERSTAND", innen: "#22304a", schildFarbe: "#ffe9a0" });
    // Zapfsäule mit zwei Hähnen, Krüge, ein Topf Glühwein
    zyl(0.09, 0.11, 0.5, farbe("#c9982f"), o.thekeX, o.platte + 0.25, BS.z - 0.2, 12);
    for (const dz of [-0.14, 0.14]) kasten(0.2, 0.04, 0.04, farbe("#2a2d38"), o.thekeX - 0.21, o.platte + 0.42, BS.z - 0.2 + dz);
    for (let i = 0; i < 4; i += 1) zyl(0.085, 0.08, 0.24, farbe(i % 2 ? "#f0c23a" : "#e8a92a"), o.thekeX - 0.05, o.platte + 0.12, BS.z - 1.9 + i * 0.3, 12);
    zyl(0.26, 0.22, 0.3, farbe("#3a1a22"), o.thekeX, o.platte + 0.15, BS.z + 1.5, 16);
    zyl(0.235, 0.235, 0.04, farbe("#8a1f2c"), o.thekeX, o.platte + 0.315, BS.z + 1.5, 16);
    // Karte an der Rückwand: eine Tafel, 2 cm vor der Wand
    const [c, x] = leinwand(512, 256);
    x.fillStyle = "#16202e";
    x.fillRect(0, 0, 512, 256);
    x.strokeStyle = "#ffe9a0";
    x.lineWidth = 6;
    x.strokeRect(6, 6, 500, 244);
    x.fillStyle = "#ffe9a0";
    x.textAlign = "center";
    x.font = "900 44px Rubik, 'Arial Black', sans-serif";
    x.fillText("SELBST GEZAPFT", 256, 64);
    x.font = "700 34px Rubik, Arial, sans-serif";
    x.fillStyle = "#f4efe6";
    x.fillText("Maß · Glühwein", 256, 132);
    x.fillText("Bier · Cocktail · Kurzer", 256, 190);
    const karte = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), basis({ map: bildTex(c), ...VORN }));
    geos.push(karte.geometry);
    karte.position.set(BS.x + BS.tief / 2 - 0.15, 1.9, BS.z);
    karte.rotation.y = -Math.PI / 2;
    g.add(karte);
    // E an der Theke (unsichtbarer Block: von der Vorderkante 0,5 m in den Platz, bis über Augenhöhe)
    return kasten(0.9, 2.8, BS.breit - 0.5, zielM(), o.vorn - 0.2, 1.4, BS.z, g);
  })();

  // ── Garnituren: Tisch und zwei Bänke, je auf zwei Böcken ──
  for (const t of BIERTISCHE) {
    kasten(2.2, 0.05, 0.5, holzHell, t.x, 0.765, t.z);
    for (const dx of [-0.85, 0.85]) kasten(0.06, 0.735, 0.42, dunkelM, t.x + dx, 0.3675, t.z);
    for (const s of [-1, 1]) {
      kasten(2.2, 0.04, 0.26, holzHell, t.x, 0.47, t.z + s * 0.62);
      for (const dx of [-0.85, 0.85]) kasten(0.05, 0.445, 0.2, dunkelM, t.x + dx, 0.2225, t.z + s * 0.62);
    }
  }

  // ── Tanzfläche vor den Boxen (3.12.2026): LED-Kacheln, die im Takt des Saals leuchten (Muster wie dort, aber eigene:
  // die Kacheln im Saal zählt scene/technik.js). Unterbau als dunkle Platte, deren Unterseite unter dem Gras liegt
  // (keine Fläche liegt auf dem Boden), Kacheln 5 mm in die Platte gesteckt und 1,5 cm darüber, ringsum eine Lichtkante
  // mit 2 cm Luft. Kein Hindernis: man läuft einfach drauf. ──
  const TF = WIESE_TANZ;
  const tfX = (TF.x0 + TF.x1) / 2;
  const tfZ = (TF.z0 + TF.z1) / 2;
  const tfB = TF.x1 - TF.x0;
  const tfT = TF.z1 - TF.z0;
  kasten(tfB, 0.1, tfT, farbe("#121118"), tfX, -0.01, tfZ);
  const kacheln = new THREE.InstancedMesh(new THREE.BoxGeometry(TF.kachel - 0.08, 0.02, TF.kachel - 0.08), basis({ color: "#ffffff" }), TF.nx * TF.nz);
  geos.push(kacheln.geometry);
  {
    const dunkel = new THREE.Color("#101014");
    for (let i = 0; i < TF.nx * TF.nz; i += 1) {
      kacheln.setMatrixAt(i, m4.makeTranslation(TF.x0 + ((i % TF.nx) + 0.5) * TF.kachel, 0.045, TF.z0 + (Math.floor(i / TF.nx) + 0.5) * TF.kachel));
      kacheln.setColorAt(i, dunkel);
    }
  }
  instanzen.push(kacheln);
  g.add(kacheln);
  const tanzKante = basis({ color: "#19d3c5" });
  {
    const K = 0.06;
    for (const s of [-1, 1]) {
      // vorn und hinten über die ganze Breite samt Ecken, links und rechts dazwischen (2 cm Luft an den Ecken)
      teil(new THREE.BoxGeometry(tfB + 2 * (K + 0.02), 0.08, K), tanzKante, tfX, 0.02, tfZ + s * (tfT / 2 + 0.02 + K / 2), g);
      teil(new THREE.BoxGeometry(K, 0.08, tfT), tanzKante, tfX + s * (tfB / 2 + 0.02 + K / 2), 0.02, tfZ, g);
    }
  }
  /** Takt aus dem Saal (musik()): spielt, Schlag-Zähler, Stärke des Schlags 0…1, die beiden Farben der Stimmung. */
  const takt = { spielt: false, takt: 0, kick: 0, a: new THREE.Color("#ff3f9e"), b: new THREE.Color("#19d3c5") };
  const kachelFarbe = new THREE.Color();
  function tanzMalen(time) {
    const b0 = Math.floor(takt.takt);
    const muster = Math.floor(takt.takt / 8) % 4;
    const kick = takt.kick;
    const mx = (TF.nx - 1) / 2;
    const mz = (TF.nz - 1) / 2;
    for (let i = 0; i < TF.nx * TF.nz; i += 1) {
      const kx = i % TF.nx;
      const kz = Math.floor(i / TF.nx);
      let hell;
      let mix;
      if (!takt.spielt) {
        // ohne Musik: langsame Welle in gedämpften Farben
        hell = 0.14 + 0.09 * Math.sin(time * 0.8 + kx * 0.9 + kz * 0.6);
        mix = (kx + kz) % 2;
      } else if (muster === 0) {
        const an = (kx + kz + b0) % 2 === 0;
        hell = an ? 0.45 + 0.55 * kick : 0.1;
        mix = an ? 0 : 1;
      } else if (muster === 1) {
        // Ringe von der Mitte nach außen, je Schlag einer weiter
        const d = Math.floor(Math.max(Math.abs(kx - mx), Math.abs(kz - mz)));
        const an = d === b0 % 5;
        hell = an ? 0.5 + 0.5 * kick : 0.12;
        mix = d % 2;
      } else if (muster === 2) {
        // Reihen laufen zur Bühne hin (die Bühne liegt bei +z)
        const an = kz === b0 % TF.nz || kx === (b0 * 3) % TF.nx;
        hell = an ? 0.55 + 0.45 * kick : 0.1;
        mix = kz === b0 % TF.nz ? 0 : 1;
      } else {
        // die ganze Fläche schlägt mit
        hell = 0.06 + 0.94 * kick;
        mix = b0 % 2;
      }
      kacheln.setColorAt(i, kachelFarbe.copy(mix ? takt.b : takt.a).multiplyScalar(hell));
    }
    kacheln.instanceColor.needsUpdate = true;
    tanzKante.color.copy(takt.a).multiplyScalar(takt.spielt ? 0.4 + 0.6 * kick : 0.35);
  }

  // ── Bühne an der Rückseite des Clubs: Gerüst, Bildschirm mit dem laufenden Lied, zwei Boxentürme ──
  const boxenLeiste = basis({ color: "#19d3c5" });
  const schirmM = basis({ color: "#ffffff", ...VORN });
  // (3.12.2026) Kamerabild aus dem Saal: ohne toneMapped-Ausnahme — das Bild der Kamera ist roh und wird wie das
  // Hauptbild abgemildert (wie scene/technik.js kamMat)
  const kamM = new THREE.MeshBasicMaterial({ color: "#ffffff", ...VORN });
  mats.push(kamM);
  const VORN2 = { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 };
  const bandM = basis({ transparent: true, depthWrite: false, ...VORN2 });
  const schildM = basis({ transparent: true, depthWrite: false, ...VORN2 });
  let bild = null;
  let band = null;
  let kamSchild = null;
  {
    const SCH = BU.schirm;
    const zS = BU.z + 0.35; // Mitte des Gerüsts (zum Haus hin hinter den Türmen)
    const stahl = farbe("#2a2d38");
    const beinX = SCH.breit / 2 + 0.2;
    const GH = SCH.unten + SCH.hoch + 0.9;
    for (const s of [-1, 1]) kasten(0.25, GH, 0.25, stahl, BU.x + s * beinX, GH / 2, zS);
    // Querträger zwischen den Innenseiten der Beine, schmaler als sie
    // (unten ein schmaler, oben ein hoher — er trägt die Schrift)
    kasten(beinX * 2 - 0.25, 0.22, 0.18, stahl, BU.x, SCH.unten - 0.2, zS);
    kasten(beinX * 2 - 0.25, 0.7, 0.18, stahl, BU.x, SCH.unten + SCH.hoch + 0.42, zS);
    // Rückplatte des Bildschirms (zwischen den Trägern), das Bild 1,5 cm davor und etwas kleiner
    kasten(SCH.breit, SCH.hoch, 0.1, farbe("#0b0a10"), BU.x, SCH.unten + SCH.hoch / 2, zS);
    const bB = SCH.breit - 0.2;
    const bH = (bB * 9) / 16;
    bild = new THREE.Mesh(new THREE.PlaneGeometry(bB, bH), schirmM);
    geos.push(bild.geometry);
    bild.position.set(BU.x, SCH.unten + SCH.hoch / 2, zS - 0.065);
    bild.rotation.y = Math.PI;
    g.add(bild);
    // Laufzeile unten und Schild oben links (wie an der LED-Wand im Saal), 1 cm vor dem Bild — nur mit Kamerabild
    const bandB = bB * 0.94;
    band = new THREE.Mesh(new THREE.PlaneGeometry(bandB, (bandB * 112) / 1024), bandM);
    geos.push(band.geometry);
    band.position.set(0, -bH / 2 + (bandB * 112) / 1024 / 2 + bH * 0.04, 0.01);
    band.visible = false;
    bild.add(band);
    const sh = bH * 0.1;
    kamSchild = new THREE.Mesh(new THREE.PlaneGeometry(sh * (512 / 96), sh), schildM);
    geos.push(kamSchild.geometry);
    kamSchild.position.set(-bB / 2 + (sh * (512 / 96)) / 2 + bH * 0.04, bH / 2 - sh / 2 - bH * 0.04, 0.01);
    kamSchild.visible = false;
    bild.add(kamSchild);
    schild("OPEN AIR", "#ffd23f", 3.2, BU.x, SCH.unten + SCH.hoch + 0.42, zS - 0.105, Math.PI);
    // Boxentürme: je ein Kasten, die Front als gemaltes Bild 1,2 cm davor, darüber eine Leuchtleiste
    const [c, x] = leinwand(128, 384);
    x.fillStyle = "#15141a";
    x.fillRect(0, 0, 128, 384);
    for (let i = 0; i < 3; i += 1) {
      const cy = 64 + i * 128;
      x.strokeStyle = "#3a3c46";
      x.lineWidth = 3;
      x.strokeRect(6, cy - 58, 116, 116);
      for (const [r, hex] of [[46, "#26262e"], [34, "#101014"], [14, "#3a3c46"]]) {
        x.fillStyle = hex;
        x.beginPath();
        x.arc(64, cy, r, 0, Math.PI * 2);
        x.fill();
      }
    }
    const frontM = basis({ map: bildTex(c), ...VORN });
    const TU = BU.turm;
    for (const s of [-1, 1]) {
      const tx = BU.x + s * TU.dx;
      kasten(TU.breit, TU.hoch, TU.tief, farbe("#0f0e14"), tx, TU.hoch / 2, BU.z);
      const front = new THREE.Mesh(new THREE.PlaneGeometry(TU.breit - 0.1, TU.hoch - 0.3), frontM);
      geos.push(front.geometry);
      front.position.set(tx, TU.hoch / 2 - 0.08, BU.z - TU.tief / 2 - 0.012);
      front.rotation.y = Math.PI;
      g.add(front);
      const leiste = new THREE.Mesh(new THREE.BoxGeometry(TU.breit - 0.16, 0.07, 0.05), boxenLeiste);
      geos.push(leiste.geometry);
      leiste.position.set(tx, TU.hoch - 0.1, BU.z - TU.tief / 2 - 0.03);
      g.add(leiste);
    }
  }

  // ── Schießbude: Rückwand mit Sternenhimmel, vier Reihen Ziele, Theke, Vordach, Schild, Bestenliste ──
  {
    const SH = 3.1;
    bude({ x: S.x, z: S.z, breit: S.breit, tief: S.tief, hoch: SH, r: 1, tuch: "#e2231a", name: "SCHIESSBUDE", innen: "#14183a", thekeFarbe: "#7a2633", schildFarbe: "#ffd23f", dachWeit: 1.7 });
    // Bild an der Rückwand: 2 cm vor ihrer Innenseite, kleiner als die Wand
    const [c, x] = leinwand(512, 256);
    x.fillStyle = "#14183a";
    x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 90; i += 1) {
      const px = (i * 137.5) % 512;
      const py = (i * 71.3) % 256;
      x.fillStyle = i % 7 ? "rgba(255,240,200,0.55)" : "rgba(255,210,120,0.95)";
      x.fillRect(px, py, i % 7 ? 2 : 4, i % 7 ? 2 : 4);
    }
    x.strokeStyle = "#c9982f";
    x.lineWidth = 10;
    x.strokeRect(5, 5, 502, 246);
    const rueck = new THREE.Mesh(new THREE.PlaneGeometry(S.breit - 0.5, 2.6), basis({ map: bildTex(c), ...VORN }));
    geos.push(rueck.geometry);
    rueck.position.set(S.wand + 0.05, 1.5, S.z);
    rueck.rotation.y = Math.PI / 2;
    g.add(rueck);
    // Schienen unter den Zielreihen (frei vor dem Bild)
    for (const r of S.reihen) kasten(0.05, 0.04, S.breit - 0.5, farbe("#8a8f9a"), S.wand + 0.21, r.y - 0.03, S.z);
    // ein Gewehr liegt auf der Theke (das zweite hält, wer schießt)
    // (Lauf und Kolben stoßen bei theke − 0,2 aneinander, keiner steckt im anderen)
    const lauf = zyl(0.02, 0.02, 0.6, farbe("#5a5f6a"), S.theke - 0.5, 1.19, S.z + 1.9, 6);
    lauf.rotation.z = Math.PI / 2;
    kasten(0.26, 0.08, 0.07, farbe("#2a2018"), S.theke - 0.07, 1.2, S.z + 1.9);
    // Preise: drei Kuscheltier-Farben auf einem Brett an der Seitenwand (Brett 3 cm vor der Wand)
    kasten(1.4, 0.04, 0.26, holzM, S.x + 0.5, 2.3, S.z - S.breit / 2 + 0.26);
    [["#8a5a2b", 0], ["#f4efe6", 1], ["#ffd23f", 2]].forEach(([hex, i]) => teil(new THREE.SphereGeometry(0.16, 12, 8), farbe(hex), S.x + 0.05 + i * 0.45, 2.48, S.z - S.breit / 2 + 0.26));
  }
  // Ziele: je Reihe ein InstancedMesh (Enten, Sterne, kleine Scheiben, goldene Enten); Grundfläche bei y = 0, Blick nach +x
  const ente = () => {
    const s = new THREE.Shape();
    s.moveTo(-0.17, 0);
    s.lineTo(0.15, 0);
    s.quadraticCurveTo(0.2, 0.1, 0.12, 0.16);
    s.quadraticCurveTo(0.17, 0.2, 0.15, 0.27);
    s.quadraticCurveTo(0.1, 0.34, 0.04, 0.29);
    s.lineTo(-0.01, 0.31);
    s.lineTo(0.02, 0.26);
    s.quadraticCurveTo(-0.02, 0.2, 0.03, 0.16);
    s.quadraticCurveTo(-0.15, 0.17, -0.19, 0.1);
    s.quadraticCurveTo(-0.22, 0.04, -0.17, 0);
    return new THREE.ShapeGeometry(s, 6);
  };
  const zielFormen = {
    ente,
    gold: ente,
    stern: () => {
      const s = new THREE.Shape();
      for (let i = 0; i <= 10; i += 1) {
        const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
        const r = i % 2 ? 0.07 : 0.17;
        const px = Math.cos(a) * r;
        const py = 0.17 + Math.sin(a) * r;
        if (i) s.lineTo(px, py);
        else s.moveTo(px, py);
      }
      return new THREE.ShapeGeometry(s);
    },
    scheibe: () => new THREE.CircleGeometry(0.12, 24).translate(0, 0.13, 0),
  };
  const scheibenTex = (() => {
    const [c, x] = leinwand(64, 64);
    for (let i = 0; i < 4; i += 1) {
      x.fillStyle = i % 2 ? "#f4efe6" : "#d12a2a";
      x.beginPath();
      x.arc(32, 32, 32 - i * 8, 0, Math.PI * 2);
      x.fill();
    }
    return bildTex(c);
  })();
  const ZIEL_FARBE = { ente: "#ffd23f", stern: "#f4f4f2", gold: "#ff9a1f" };
  const zielReihen = S.reihen.map((r, ri) => {
    const geo = zielFormen[r.form]().rotateY(Math.PI / 2);
    if (r.form === "scheibe") {
      // Textur-Koordinaten aus der Lage (der Kreis liegt nach der Drehung in der yz-Ebene)
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i += 1) geo.attributes.uv.setXY(i, 0.5 - p.getZ(i) / 0.24, (p.getY(i) - 0.01) / 0.24);
    }
    geos.push(geo);
    const m = r.form === "scheibe" ? basis({ map: scheibenTex, side: THREE.DoubleSide }) : basis({ color: ZIEL_FARBE[r.form], side: THREE.DoubleSide });
    const im = new THREE.InstancedMesh(geo, m, r.zahl);
    im.frustumCulled = false;
    im.userData.reihe = ri;
    instanzen.push(im);
    g.add(im);
    return im;
  });
  // Funken beim Treffer: bis zu 48 Punkte, die vom Ziel wegspritzen und fallen
  const FUNKEN = 48;
  const funkenP = punkte(new Array(FUNKEN * 3).fill(0), new Array(FUNKEN * 3).fill(0), 0.16, true);
  const funken = Array.from({ length: FUNKEN }, () => ({ ab: -9, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, c: [1, 1, 1] }));
  let funkenNr = 0;
  let funkenBis = -1;
  // Bestenliste: Tafel an einem Pfosten neben der Theke (die Tafel 1 cm vor dem Pfosten)
  const tafel = (() => {
    const [c, x] = leinwand(256, 320);
    const tex = bildTex(c);
    const tz = S.z - S.breit / 2 - 0.9;
    kasten(0.08, 2.4, 0.08, holzM, S.theke + 0.7, 1.2, tz);
    // (Brett vor dem Pfosten, das Bild 1 cm vor dem Brett und kleiner)
    kasten(0.03, 1.6, 1.3, dunkelM, S.theke + 0.755, 1.65, tz);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), basis({ map: tex, ...VORN }));
    geos.push(mesh.geometry);
    mesh.position.set(S.theke + 0.78, 1.65, tz);
    mesh.rotation.y = Math.PI / 2;
    g.add(mesh);
    const male = (liste) => {
      x.fillStyle = "#1b1a22";
      x.fillRect(0, 0, 256, 320);
      x.strokeStyle = "#ffd23f";
      x.lineWidth = 6;
      x.strokeRect(3, 3, 250, 314);
      x.fillStyle = "#ffd23f";
      x.font = "900 30px Rubik, 'Arial Black', sans-serif";
      x.textAlign = "center";
      x.fillText("BESTE", 128, 46);
      x.fillText("SCHÜTZEN", 128, 80);
      x.font = "700 24px Rubik, Arial, sans-serif";
      x.textAlign = "left";
      (liste || []).slice(0, S.best).forEach((e, i) => {
        x.fillStyle = i ? "#f4efe6" : "#ffd23f";
        x.fillText(`${i + 1}. ${String(e.name).slice(0, 11)}`, 16, 128 + i * 40);
        x.textAlign = "right";
        x.fillText(String(e.punkte), 240, 128 + i * 40);
        x.textAlign = "left";
      });
      if (!liste || !liste.length) {
        x.fillStyle = "#8a8f9a";
        x.fillText("noch niemand", 16, 140);
      }
      tex.needsUpdate = true;
    };
    male([]);
    return male;
  })();
  // E an der Theke (unsichtbarer Block vor ihr, bis in die Öffnung hinauf: die Kamera zielt meist über die Theke)
  const thekeZiel = kasten(0.8, 2.9, S.breit - 0.4, zielM(), S.theke + 0.35, 1.45, S.z, g);

  // ── Gewehr für die eigene Hand (Ich-Sicht an der Schießbude): hängt an der Kamera, solange man schießt ──
  const gewehr = new THREE.Group();
  gewehr.visible = false;
  {
    const schaft = farbe("#4a2f1a");
    const stahl = farbe("#3a3d46");
    kasten(0.05, 0.09, 0.42, schaft, 0, -0.03, 0.12, gewehr); // Kolben
    kasten(0.045, 0.055, 0.36, schaft, 0, 0.0, -0.26, gewehr); // Vorderschaft
    const lauf = zyl(0.013, 0.013, 0.62, stahl, 0, 0.045, -0.36, 8, gewehr);
    lauf.rotation.x = Math.PI / 2;
    kasten(0.012, 0.03, 0.012, stahl, 0, 0.075, -0.64, gewehr); // Korn
    kasten(0.03, 0.03, 0.02, stahl, 0, 0.07, -0.06, gewehr); // Kimme
  }
  const blitz = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), basis({ map: punktTex, color: "#ffd9a0", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  geos.push(blitz.geometry);
  blitz.position.set(0, 0.045, -0.7);
  blitz.visible = false;
  gewehr.add(blitz);
  // (rechts unten im Bild, leicht zur Mitte gedreht: die Mündung zeigt auf das Fadenkreuz)
  const GEWEHR_ORT = new THREE.Vector3(0.15, -0.17, -0.5);
  gewehr.position.copy(GEWEHR_ORT);
  gewehr.rotation.y = 0.14;
  gewehr.scale.setScalar(0.85);
  let schussUm = -9;

  // ── Riesenrad: Bühne unter der untersten Gondel, Treppe zum Club hin (+z), Tor mit Schild, Kasse ──
  kasten(RB.hx * 2, RB.hoch - 0.02, RB.hz * 2, holzM, R.x, (RB.hoch - 0.02) / 2, R.z);
  kasten(RB.hx * 2 + 0.06, 0.06, RB.hz * 2 + 0.06, holzHell, R.x, RB.hoch + 0.01, R.z);
  {
    // Stufen: jede steht für sich vor der nächsten (keine steckt in der anderen), 3 cm vor der Deckplatte beginnend
    const stufen = 3;
    const tief = (RB.treppe - RB.hz - 0.03) / stufen;
    for (let i = 0; i < stufen; i += 1) {
      const h = (RB.hoch * (stufen - i)) / (stufen + 1);
      kasten(2.4, h, tief, holzHell, R.x, h / 2, R.z + RB.hz + 0.03 + tief * (i + 0.5));
    }
    for (const s of [-1, 1]) {
      const st = zyl(0.035, 0.035, Math.hypot(RB.treppe - RB.hz, RB.hoch) + 0.2, farbe("#c9d2e0"), R.x + s * 1.25, RB.hoch / 2 + 0.9, R.z + (RB.hz + RB.treppe) / 2, 6);
      st.rotation.x = -Math.atan2(RB.treppe - RB.hz, RB.hoch);
    }
  }
  // Tor: zwei Pfosten, der Balken zwischen ihren Innenseiten (schmaler als sie), Schild 1,5 cm davor, Birnen darüber
  {
    const tz = T.z - 0.6;
    for (const s of [-1, 1]) kasten(0.25, 3.6, 0.25, torM, T.x + s * 1.9, 1.8, tz);
    kasten(3.55, 0.6, 0.18, dunkelM, T.x, 3.2, tz);
    schild("RIESENRAD", "#ffd23f", 3.2, T.x, 3.2, tz + 0.105, 0);
    for (let i = 0; i <= 12; i += 1) {
      birnen.push(T.x - 2.0 + (4.0 * i) / 12, 3.72, tz);
      birnFarben.push(...rgb(["#ff3f9e", "#ffcf3a", "#19d3c5"][i % 3]));
    }
  }
  // Kasse (links vom Tor): Häuschen, Dach steht über, Fenster und Schild vor der Wand zum Club
  {
    const kx = T.x - 3.6;
    const kz = T.z + 0.4;
    kasten(2.0, 2.4, 1.6, farbe("#ff3f9e"), kx, 1.2, kz);
    kasten(2.3, 0.12, 1.9, holzM, kx, 2.46, kz);
    kasten(1.2, 0.7, 0.03, lampeM, kx, 1.4, kz + 0.8 + 0.02);
    schild("KASSE", "#f4efe6", 1.3, kx, 2.05, kz + 0.8 + 0.015, 0);
  }
  const radZiel = kasten(3.6, 3.0, 1.2, zielM(), T.x, 1.5, T.z - 0.4, g);

  // ── Absperrgitter ums Riesenrad (3.12.2026, ../festwiese.js RAD_ZAUN): verzinkte Gitter wie auf jeder Kirmes, je
  // Feld zwei Holme, Stäbe, zwei Pfosten mit Fuß. Ein Feld ist EINE Form (alle Teile nicht indiziert verschmolzen),
  // alle Felder ein InstancedMesh; zwischen zwei Feldern 6 cm Luft, kein Pfosten steckt im nächsten. ──
  {
    const L = 2.2;
    const H = 1.1;
    const teile = [
      new THREE.CylinderGeometry(0.022, 0.022, L - 0.05, 6).rotateZ(Math.PI / 2).translate(0, H - 0.03, 0),
      new THREE.CylinderGeometry(0.022, 0.022, L - 0.05, 6).rotateZ(Math.PI / 2).translate(0, 0.2, 0),
    ];
    for (const s of [-1, 1]) {
      teile.push(new THREE.CylinderGeometry(0.026, 0.026, H - 0.02, 6).translate(s * (L / 2 - 0.04), (H + 0.02) / 2, 0));
      teile.push(new THREE.BoxGeometry(0.08, 0.05, 0.55).translate(s * (L / 2 - 0.04), 0.015, 0));
    }
    const stabZahl = 17;
    for (let i = 1; i <= stabZahl; i += 1) teile.push(new THREE.CylinderGeometry(0.008, 0.008, H - 0.23, 4).translate(-L / 2 + 0.04 + ((L - 0.08) * i) / (stabZahl + 1), 0.2 + (H - 0.23) / 2, 0));
    const feldGeo = mergeGeometries(teile.map((t) => t.toNonIndexed()));
    for (const t of teile) t.dispose();
    geos.push(feldGeo);
    const felder = [];
    for (const { a, b } of radZaunLinien()) {
      const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.round(lang / (L + 0.06)));
      const schritt = lang / n;
      const dreh = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      for (let k = 0; k < n; k += 1) {
        const t = (k + 0.5) / n;
        felder.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dreh, sx: (schritt - 0.06) / L });
      }
    }
    const gitter = new THREE.InstancedMesh(feldGeo, farbe("#a9b2bd"), felder.length);
    const q = new THREE.Quaternion();
    const yAchse = new THREE.Vector3(0, 1, 0);
    const pos = new THREE.Vector3();
    const gr = new THREE.Vector3();
    felder.forEach((f, k) => gitter.setMatrixAt(k, m4.compose(pos.set(f.x, 0, f.z), q.setFromAxisAngle(yAchse, f.dreh), gr.set(f.sx, 1, 1))));
    instanzen.push(gitter);
    g.add(gitter);
  }

  // ── Deko (3.12.2026, ../festwiese.js): Strohballen, Feuerkörbe, Lichterbäume, Klohäuschen, Ballonwagen, Wimpelketten ──
  // Strohballen: Halme als Bild, zwei Schnüre; Unterseite 1 cm unter dem Gras
  {
    const [c, x] = leinwand(128, 64);
    x.fillStyle = "#b58e3c";
    x.fillRect(0, 0, 128, 64);
    for (let i = 0; i < 160; i += 1) {
      const px = (i * 47.3) % 128;
      const py = (i * 23.9) % 64;
      x.fillStyle = i % 3 ? "rgba(236, 200, 110, 0.55)" : "rgba(120, 86, 30, 0.45)";
      x.fillRect(px, py, 9 + (i % 5) * 3, 1.5);
    }
    x.fillStyle = "rgba(70, 48, 20, 0.85)";
    for (const sx of [38, 90]) x.fillRect(sx, 0, 4, 64);
    const strohM = basis({ map: bildTex(c) });
    for (const s of STROHBALLEN) {
      const geo = s.dreh ? new THREE.BoxGeometry(BALLEN.breit, BALLEN.hoch, BALLEN.lang) : new THREE.BoxGeometry(BALLEN.lang, BALLEN.hoch, BALLEN.breit);
      teil(geo, strohM, s.x, BALLEN.hoch / 2 - 0.01, s.z);
    }
  }
  // Feuerkörbe: drei Beine, ein offener Korb, Glut darin, die Flammen als drei gekreuzte Flächen mit gemaltem Feuer
  // (leuchten selbst, flackern im update — kein Licht)
  const flammen = [];
  {
    const korbM = basis({ color: "#2a2522", side: THREE.DoubleSide });
    const [c, x] = leinwand(64, 128);
    const v = x.createRadialGradient(32, 104, 2, 32, 92, 60);
    v.addColorStop(0, "rgba(255, 246, 200, 1)");
    v.addColorStop(0.25, "rgba(255, 196, 80, 0.95)");
    v.addColorStop(0.55, "rgba(255, 96, 24, 0.65)");
    v.addColorStop(1, "rgba(200, 30, 0, 0)");
    x.fillStyle = v;
    x.beginPath();
    x.moveTo(32, 2);
    x.bezierCurveTo(46, 40, 62, 70, 56, 104);
    x.bezierCurveTo(52, 122, 12, 122, 8, 104);
    x.bezierCurveTo(2, 70, 18, 40, 32, 2);
    x.fill();
    const flammeM = basis({ map: bildTex(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const flammeGeo = new THREE.PlaneGeometry(0.8, 1.2).translate(0, 0.6, 0);
    geos.push(flammeGeo);
    FEUERKOERBE.forEach((f, k) => {
      for (let i = 0; i < 3; i += 1) {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        const bein = zyl(0.02, 0.02, 0.62, dunkelM, f.x + Math.cos(a) * 0.3, 0.3, f.z + Math.sin(a) * 0.3, 5);
        bein.rotation.set(Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18);
      }
      teil(new THREE.CylinderGeometry(0.42, 0.28, 0.4, 14, 1, true), korbM, f.x, 0.75, f.z);
      teil(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 14), farbe("#2a2522"), f.x, 0.57, f.z); // Boden des Korbs
      const glut = teil(new THREE.SphereGeometry(0.33, 12, 6), farbe("#ff6a1c"), f.x, 0.74, f.z);
      glut.scale.y = 0.4;
      const gruppe = new THREE.Group();
      gruppe.position.set(f.x, 0.8, f.z);
      for (let i = 0; i < 3; i += 1) {
        const m = new THREE.Mesh(flammeGeo, flammeM);
        m.rotation.y = (i / 3) * Math.PI;
        gruppe.add(m);
      }
      g.add(gruppe);
      flammen.push({ gruppe, k });
    });
  }
  // Lichterbäume: Stamm, Krone aus drei Kugeln, Birnen auf der Krone (Punkte wie die Lichterketten)
  LICHTBAEUME.forEach((b, k) => {
    const gr = 0.9 + ((k * 37) % 5) * 0.06;
    zyl(0.17 * gr, 0.26 * gr, 2.7 * gr, farbe("#3b2a1e"), b.x, 1.35 * gr, b.z, 8);
    const kronen = [
      [0, 3.7, 0, 1.7],
      [0.95, 3.2, 0.45, 1.2],
      [-0.85, 3.3, -0.35, 1.25],
    ].map(([dx, y, dz, r]) => [b.x + dx * gr, y * gr, b.z + dz * gr, r * gr]);
    for (const [kx, ky, kz, r] of kronen) teil(new THREE.IcosahedronGeometry(r, 1), farbe(k % 2 ? "#1d3524" : "#21402a"), kx, ky, kz);
    for (let i = 0; i < 46; i += 1) {
      const [kx, ky, kz, r] = kronen[i % 3];
      // gleichmäßig auf der Kugel (Goldener Winkel), nur die obere drei Viertel
      const yy = 1 - ((i * 0.618) % 1) * 1.5;
      const w = i * 2.39996;
      const rr = Math.sqrt(Math.max(0, 1 - yy * yy));
      birnen.push(kx + Math.cos(w) * rr * (r + 0.06), ky + yy * (r + 0.06), kz + Math.sin(w) * rr * (r + 0.06));
      birnFarben.push(...rgb(i % 5 ? "#ffd9a0" : "#ffb35c"));
    }
  });
  // Klohäuschen hinten links: Kabine, Dach steht über (1 cm in die Kabine gesteckt), Tür 1 cm vor der Front, Lüftung
  for (const d of DIXIS) {
    const H = DIXI.hoch;
    kasten(DIXI.breit, H, DIXI.tief, farbe(d.farbe), d.x, H / 2 - 0.01, d.z);
    kasten(DIXI.breit + 0.12, 0.08, DIXI.tief + 0.12, farbe("#dfe6ee"), d.x, H - 0.01 + 0.03, d.z);
    kasten(0.8, 1.95, 0.03, farbe(d.farbe === "#2e9a52" ? "#257f43" : "#2253a8"), d.x, 0.05 + 0.975, d.z + DIXI.tief / 2 + 0.025);
    zyl(0.05, 0.05, 0.45, farbe("#dfe6ee"), d.x + 0.35, H + 0.25, d.z - 0.35, 8);
    schild("WC", "#f4efe6", 0.42, d.x, 1.78, d.z + DIXI.tief / 2 + 0.05, 0);
  }
  // Ballonwagen rechts vom Ende der Gasse: Wagen auf vier Rädern, Stange, Ballons an Schnüren (wiegen sich im Wind)
  const ballons = [];
  let ballonIM = null;
  let schnurGeo = null;
  const BW = BALLONWAGEN;
  const stangeOben = { x: BW.x + 0.55, y: 2.45, z: BW.z };
  {
    kasten(BW.breit - 0.1, 0.6, BW.tief - 0.1, farbe("#d8336a"), BW.x, 0.75, BW.z);
    kasten(BW.breit, 0.04, BW.tief, farbe("#f4efe6"), BW.x, 1.065, BW.z);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const rad = zyl(0.25, 0.25, 0.06, dunkelM, BW.x + sx * 0.5, 0.25, BW.z + sz * ((BW.tief - 0.1) / 2 + 0.05), 14);
        rad.rotation.x = Math.PI / 2;
      }
    }
    zyl(0.025, 0.025, 1.4, farbe("#c9d2e0"), stangeOben.x, 1.08 + 0.7, stangeOben.z, 6);
    const FARBEN = ["#ff3f9e", "#ffcf3a", "#19d3c5", "#8f6bff", "#ff7a2f", "#5fe36b", "#f4efe6"];
    for (let k = 0; k < 11; k += 1) {
      const w = k * 2.39996;
      const r = 0.25 + (k % 3) * 0.2;
      ballons.push({ x: stangeOben.x + Math.cos(w) * r, y: 2.95 + (k % 4) * 0.22, z: stangeOben.z + Math.sin(w) * r, p: k * 1.7, farbe: FARBEN[k % FARBEN.length] });
    }
    const ballonGeo = new THREE.SphereGeometry(0.26, 12, 9).scale(1, 1.18, 1);
    geos.push(ballonGeo);
    ballonIM = new THREE.InstancedMesh(ballonGeo, basis({ color: "#ffffff" }), ballons.length);
    ballons.forEach((b, k) => ballonIM.setColorAt(k, new THREE.Color(b.farbe)));
    ballonIM.frustumCulled = false;
    instanzen.push(ballonIM);
    g.add(ballonIM);
    schnurGeo = new THREE.BufferGeometry();
    schnurGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ballons.length * 6), 3));
    geos.push(schnurGeo);
    const schnurM = new THREE.LineBasicMaterial({ color: "#d9d4cc" });
    mats.push(schnurM);
    const schnur = new THREE.LineSegments(schnurGeo, schnurM);
    schnur.frustumCulled = false;
    g.add(schnur);
  }
  /** Ballons wiegen sich (time: Uhr der Szene). */
  function ballonsSchritt(time) {
    const p = schnurGeo.attributes.position;
    ballons.forEach((b, k) => {
      const ox = Math.sin(time * 1.1 + b.p) * 0.09;
      const oz = Math.cos(time * 0.8 + b.p * 1.3) * 0.07;
      ballonIM.setMatrixAt(k, m4.makeTranslation(b.x + ox, b.y, b.z + oz));
      p.setXYZ(k * 2, stangeOben.x, stangeOben.y, stangeOben.z);
      p.setXYZ(k * 2 + 1, b.x + ox, b.y - 0.3, b.z + oz);
    });
    ballonIM.instanceMatrix.needsUpdate = true;
    p.needsUpdate = true;
  }
  ballonsSchritt(0);
  // Wimpelketten: Schnur durchhängend, Wimpel als Dreiecke (ein InstancedMesh), quer zur Schnur ausgerichtet
  {
    const wimpelGeo = new THREE.BufferGeometry();
    wimpelGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-0.16, 0, 0, 0.16, 0, 0, 0, -0.36, 0]), 3));
    wimpelGeo.setIndex([0, 2, 1]);
    geos.push(wimpelGeo);
    const FARBEN = ["#ff3f9e", "#ffcf3a", "#19d3c5", "#8f6bff", "#ff7a2f", "#f4efe6"].map((c) => new THREE.Color(c));
    const orte = [];
    const schnur = [];
    for (const [a, b] of WIMPEL) {
      const lang = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const durch = Math.min(1.0, lang * 0.05);
      const n = Math.max(2, Math.round(lang / 0.5));
      const dreh = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
      let vor = null;
      for (let i = 0; i <= n; i += 1) {
        const t = i / n;
        const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - durch * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
        if (vor) schnur.push(...vor, ...p);
        vor = p;
        if (i > 0 && i < n) orte.push({ p, dreh });
      }
    }
    const wimpel = new THREE.InstancedMesh(wimpelGeo, basis({ color: "#ffffff", side: THREE.DoubleSide }), orte.length);
    const q = new THREE.Quaternion();
    const yAchse = new THREE.Vector3(0, 1, 0);
    const pos = new THREE.Vector3();
    const eins = new THREE.Vector3(1, 1, 1);
    orte.forEach((o, k) => {
      wimpel.setMatrixAt(k, m4.compose(pos.set(o.p[0], o.p[1] - 0.01, o.p[2]), q.setFromAxisAngle(yAchse, o.dreh), eins));
      wimpel.setColorAt(k, FARBEN[k % FARBEN.length]);
    });
    instanzen.push(wimpel);
    g.add(wimpel);
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(schnur), 3));
    geos.push(sGeo);
    g.add(new THREE.LineSegments(sGeo, drahtM));
  }

  // ── Offene Gondeln: Boden und Dach in der Farbe der Gondel, Gestell aus Stahl (Pfosten, Bank, Lehne, Reling,
  // Aufhängung). Die Mitte der Gondel ist ../festwiese.js gondelOrt; Sitzfläche 0,75 m darunter, Dach ab 1,3 m darüber
  // (für Blobs). Die Bank steht hinten (−z): man sitzt mit Blick nach +z — über den Platz auf den Club.
  const gondelFarbe = mergeGeometries([
    // (Unterseite 2 cm über der Bühne: bündig lag sie am tiefsten Punkt in einer Ebene mit deren Deckplatte)
    new THREE.CylinderGeometry(1.15, 1.15, 0.06, 16).translate(0, -1.19, 0).toNonIndexed(),
    new THREE.ConeGeometry(1.25, 0.6, 16, 1, true).translate(0, 1.6, 0).toNonIndexed(),
  ]);
  // (Pfosten nur hinten, hinter der Lehne: vorn bleibt die Aussicht frei)
  const posten = [-1, 1].map((b) => new THREE.CylinderGeometry(0.035, 0.035, 2.5, 5).translate(0.9, 0.05, b * 0.8).toNonIndexed());
  const gondelStahl = mergeGeometries([
    ...posten,
    new THREE.BoxGeometry(0.5, 0.36, 1.5).translate(0.5, -0.94, 0).toNonIndexed(), // Bank (Sitzfläche 0,75 m unter der Mitte; 4 cm über dem Boden der Gondel)
    new THREE.BoxGeometry(0.1, 0.7, 1.5).translate(0.82, -0.4, 0).toNonIndexed(), // Lehne
    new THREE.TorusGeometry(1.1, 0.03, 5, 28).rotateX(Math.PI / 2).translate(0, -0.42, 0).toNonIndexed(), // Reling
    new THREE.CylinderGeometry(0.05, 0.05, 0.42, 6).translate(0, 1.95, 0).toNonIndexed(), // Aufhängung bis zum Kranz
  ]).rotateY(Math.PI / 2); // (gebaut mit der Bank bei +x: um 90° gedreht steht sie bei −z)
  for (const p of posten) p.dispose();
  geos.push(gondelFarbe, gondelStahl);
  const gondelF = new THREE.InstancedMesh(gondelFarbe, basis({ color: "#ffffff", side: THREE.DoubleSide }), R.gondeln);
  const gondelS = new THREE.InstancedMesh(gondelStahl, farbe("#7d8594"), R.gondeln);
  const GONDEL_FARBEN = ["#ff3f9e", "#19d3c5", "#ffcf3a", "#8f6bff"].map((c) => new THREE.Color(c));
  for (let k = 0; k < R.gondeln; k += 1) gondelF.setColorAt(k, GONDEL_FARBEN[k % GONDEL_FARBEN.length]);
  for (const im of [gondelF, gondelS]) {
    im.frustumCulled = false;
    instanzen.push(im);
    g.add(im);
  }

  // Birnen aller Ketten, Buden und Tore
  punkte(birnen, birnFarben, 0.22);

  // Festes zusammenlegen (Wände, Theken, Zäune … je Material eine Form)
  const neu = verschmelze(fest);
  geos.push(...neu);

  // ── Jedes Bild ──
  const q0 = new THREE.Quaternion();
  const s1 = new THREE.Vector3(1, 1, 1);
  const v = new THREE.Vector3();
  const e = new THREE.Euler();
  const qz = new THREE.Quaternion();
  const leisteFarbe = new THREE.Color();
  // (für kameraImBild)
  const kamOrt = new THREE.Vector3();
  const kamNormal = new THREE.Vector3();
  const kamAbstand = new THREE.Vector3();
  const kamQ = new THREE.Quaternion();
  const kamKugel = new THREE.Sphere();
  const kamPV = new THREE.Matrix4();
  const kamFrustum = new THREE.Frustum();
  let runde = null; // { ab (Uhr der Szene) } — läuft gerade eine Runde an der Schießbude (hier im Browser)?
  const umgefallen = S.reihen.map((r) => new Array(r.zahl).fill(-1)); // Uhr der Szene beim Treffer, −1 = steht
  let zielZeit = 0;
  let zielGesetzt = false;
  /**
   * uhr: Serverzeit (ms) — das Rad dreht sich danach; kamera: Ort der Kamera (Ziele nur in der Nähe bewegen).
   */
  function update(dt, time, uhr, kamera) {
    // Gondeln
    for (let k = 0; k < R.gondeln; k += 1) {
      const o = gondelOrt(k, uhr);
      m4.compose(v.set(o.x, o.y, o.z), q0, s1);
      gondelF.setMatrixAt(k, m4);
      gondelS.setMatrixAt(k, m4);
    }
    gondelF.instanceMatrix.needsUpdate = true;
    gondelS.instanceMatrix.needsUpdate = true;
    // Leuchtleisten der Boxentürme: wandern langsam durch die Farben des Kellers
    boxenLeiste.color.copy(leisteFarbe.setHSL(0.48 + 0.42 * (0.5 + 0.5 * Math.sin(time * 0.6)), 0.85, 0.55));
    // (3.12.2026) Tanzfläche im Takt, Feuer flackert, Ballons wiegen sich — nur, wenn man nah genug ist, es zu sehen
    if (!kamera || Math.hypot(kamera.x - tfX, kamera.z - tfZ) < 140) tanzMalen(time);
    if (!kamera || Math.hypot(kamera.x - BW.x, kamera.z - BW.z) < 70) ballonsSchritt(time);
    // (Runde 84) die Wolke in der Zuckerwatte-Maschine dreht sich und wogt
    if (watteDreh && (!kamera || Math.hypot(kamera.x - watteOrt.x, kamera.z - watteOrt.z) < 45)) {
      watteDreh.rotation.z = time * 2.2;
      watteDreh.scale.set(1, 1, 1 + 0.25 * Math.sin(time * 3.1));
    }
    for (const { gruppe, k } of flammen) {
      gruppe.scale.set(1 + 0.08 * Math.sin(time * 13.1 + k * 2.1), 1 + 0.16 * Math.sin(time * 8.7 + k) + 0.08 * Math.sin(time * 21.3 + k * 3.3), 1 + 0.08 * Math.cos(time * 11.7 + k));
      gruppe.rotation.y = Math.sin(time * 0.7 + k) * 0.4;
    }
    // Gewehr: Rückstoß und Mündungsblitz klingen in 0,18 s ab
    if (gewehr.visible) {
      const k = Math.max(0, 1 - (time - schussUm) / 0.18);
      gewehr.position.set(GEWEHR_ORT.x, GEWEHR_ORT.y + k * 0.012, GEWEHR_ORT.z + k * 0.07);
      gewehr.rotation.x = 0.1 + k * 0.09;
      blitz.visible = time - schussUm < 0.06;
    }
    // Funken
    if (time < funkenBis) {
      const pos = funkenP.geometry.attributes.position;
      const col = funkenP.geometry.attributes.color;
      funken.forEach((f, i) => {
        const a = time - f.ab;
        const lebt = a >= 0 && a < 0.6;
        const hell = lebt ? 1 - a / 0.6 : 0;
        pos.setXYZ(i, f.x + f.vx * a, lebt ? f.y + f.vy * a - 4.9 * a * a : -50, f.z + f.vz * a);
        col.setXYZ(i, f.c[0] * hell, f.c[1] * hell, f.c[2] * hell);
      });
      pos.needsUpdate = true;
      col.needsUpdate = true;
      funkenP.visible = true;
    } else funkenP.visible = false;
    // Ziele der Schießbude: laufen nur, wenn jemand in der Nähe ist (sonst stehen sie, wo sie sind)
    const nah = !kamera || Math.hypot(kamera.x - S.x, kamera.z - S.z) < 45;
    // (beim ersten Mal immer: sonst liegen alle Ziele unbewegt am Ursprung der Welt — mitten in der Tanzfläche)
    if (!nah && !runde && zielGesetzt) return;
    zielGesetzt = true;
    zielZeit = runde ? time - runde.ab : time;
    S.reihen.forEach((r, ri) => {
      const im = zielReihen[ri];
      for (let k = 0; k < r.zahl; k += 1) {
        const o = zielOrt(ri, k, zielZeit);
        const um = umgefallen[ri][k];
        // getroffen: klappt in 0,16 s nach hinten weg und bleibt liegen (bis zur nächsten Runde)
        const kipp = um < 0 ? 0 : Math.min(1, (time - um) / 0.16) * (Math.PI / 2);
        qz.setFromEuler(e.set(0, 0, kipp));
        // (an den Rändern hinter den Seitenwänden verschwinden — dort springen sie auf die andere Seite)
        const rand = Math.abs(o.z - S.z) > S.breit / 2 - 0.5 ? 0.0001 : r.gross;
        im.setMatrixAt(k, m4.compose(v.set(o.x, o.y, o.z), qz, s1.set(rand, rand, rand)));
      }
      s1.set(1, 1, 1);
      im.instanceMatrix.needsUpdate = true;
    });
  }

  return {
    update,
    // (Runde 84: zuckerwatte, crepe — Theken der Buden, an denen es etwas zu essen gibt)
    ziele: { rad: radZiel, schiess: thekeZiel, bar: barZiel, ...budenZiele },
    /** Gruppe für die Verkäufer in den Buden (Runde 84): die Szene stellt sie hinein; sichtbar wie die Wiese. */
    budenLeute,
    /** Ziele der Schießbude zum Treffen (je Reihe ein InstancedMesh; userData.reihe). */
    zielReihen,
    /** Gewehr für die Ich-Sicht (die Szene hängt es an die Kamera und zeigt es, solange man schießt). */
    gewehr,
    /** Ein Schuss fällt (time: Uhr der Szene): Rückstoß und Mündungsblitz. */
    schuss(time) {
      schussUm = time;
    },
    /** Der Bildschirm der Bühne zeigt dieses Bild (scene/technik.js infoTex: laufendes Lied und wer auflegt). */
    setInfoTex(tex) {
      schirmM.map = tex;
      schirmM.needsUpdate = true;
    },
    /**
     * Bilder für den Bildschirm der Bühne (scene/technik.js), einmal beim Aufbau: info — Lied und DJ auf dem ganzen
     * Schirm (solange kein Kamerabild da ist: Sparmodus, die ersten Sekunden); band — dasselbe als Zeile unten im
     * Kamerabild; schild — welche Kamera läuft („DJ-KAMERA“ …).
     */
    setTafeln({ info, band: bandTex, schild }) {
      schirmM.map = info;
      bandM.map = bandTex;
      schildM.map = schild;
      for (const m of [schirmM, bandM, schildM]) m.needsUpdate = true;
    },
    /** Kamerabild aus dem Saal (scene/kamera3d.js) auf den Bildschirm; null: zurück zu Lied und DJ. */
    setKamera(tex) {
      const an = !!tex;
      if (an) kamerabildAuf(kamM, tex);
      bild.material = an ? kamM : schirmM;
      band.visible = an;
      kamSchild.visible = an;
    },
    /** Flächen, die beim Zeichnen des Kamerabilds aus sein müssen (sie zeigen es selbst). */
    kameraTafeln: [bild],
    /**
     * Liegt der Bildschirm im Blick dieser Kamera (sichtbar, von vorn, höchstens 120 m weit, im Bildausschnitt)? Nur
     * dann braucht er ein neues Kamerabild.
     */
    kameraImBild(cam) {
      for (let p = bild; p; p = p.parent) if (!p.visible) return false;
      bild.getWorldPosition(kamOrt);
      kamNormal.set(0, 0, 1).applyQuaternion(bild.getWorldQuaternion(kamQ));
      if (kamAbstand.subVectors(cam.position, kamOrt).dot(kamNormal) <= 0 || kamAbstand.length() > 120) return false;
      if (!bild.geometry.boundingSphere) bild.geometry.computeBoundingSphere();
      kamKugel.copy(bild.geometry.boundingSphere).applyMatrix4(bild.matrixWorld);
      kamPV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      return kamFrustum.setFromProjectionMatrix(kamPV).intersectsSphere(kamKugel);
    },
    /** Takt aus dem Saal, jedes Bild (scene/technik.js): läuft Musik, Schlag-Zähler, Stärke 0…1, { a, b } Farben. */
    musik(spielt, schlag, kick, farben) {
      takt.spielt = !!spielt;
      takt.takt = Number.isFinite(schlag) ? schlag : 0;
      takt.kick = spielt ? kick : 0;
      if (farben) {
        takt.a.copy(farben.a);
        takt.b.copy(farben.b);
      }
    },
    /** Eine Runde beginnt (time: Uhr der Szene): alle Ziele stehen wieder. null beendet sie. */
    schiessRunde(time) {
      runde = time === null ? null : { ab: time };
      for (const r of umgefallen) r.fill(-1);
    },
    /** Ziel k in Reihe ri ist getroffen (time: Uhr der Szene) → war es noch nicht umgefallen? Dann sprühen Funken. */
    treffer(ri, k, time) {
      if (!umgefallen[ri] || umgefallen[ri][k] === undefined || umgefallen[ri][k] >= 0) return false;
      umgefallen[ri][k] = time;
      const o = zielOrt(ri, k, zielZeit);
      const c = rgb(S.reihen[ri].form === "scheibe" ? "#ff6a5a" : ZIEL_FARBE[S.reihen[ri].form]);
      for (let i = 0; i < 12; i += 1) {
        const f = funken[funkenNr];
        funkenNr = (funkenNr + 1) % FUNKEN;
        const w = (i / 12) * Math.PI * 2 + ri;
        Object.assign(f, { ab: time, x: o.x + 0.05, y: o.y + 0.15, z: o.z, vx: 0.6 + (i % 3) * 0.5, vy: 1.2 + Math.sin(w) * 1.4, vz: Math.cos(w) * 1.6, c });
      }
      funkenBis = time + 0.65;
      return true;
    },
    /** Bestenliste neu malen ([{ name, punkte }]). */
    bestenliste: tafel,
    dispose() {
      gewehr.removeFromParent();
      for (const s of schilder) {
        s.mesh.removeFromParent();
        s.mesh.geometry.dispose();
        s.mat.dispose();
        s.tex.dispose();
      }
      for (const x of [...geos, ...mats, ...texs]) x.dispose();
      for (const im of instanzen) im.dispose();
    },
  };
}
