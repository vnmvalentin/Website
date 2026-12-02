// scene/festwiese3d.js — die Festwiese direkt hinter dem Club (seit Runde 60; was wo steht: ../festwiese.js). Tor am
// Ende des Gehwegs, Weg an der Fahrbahn, Budengasse an der rechten Hausseite, hinter dem Haus der Platz: Bühne mit
// Boxentürmen und Bildschirm (laufendes Lied + DJ), Bierstand zum Selberzapfen, Garnituren, Schießbude mit laufenden
// Zielen und Bestenliste, Bühne, Treppe, Tor und Kasse am Riesenrad und seine offenen Gondeln (sie fahren nach der
// Serverzeit — ../festwiese.js gondelOrt). Dazu weiter die Wiese am Trichter der Achterbahn (Gras statt des schwarzen
// Stadtbodens, Runde 59).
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
import { verschmelze } from "./verschmelzen.js";
import { MASTEN, RIESENRAD, TRICHTER_KUGEL, WIESE, WIESE_BODEN, ZELTE } from "../feld.js";
import { BIERSTAND, BIERTISCHE, BUDE, BUDEN, BUEHNE, GASSE_MASTEN, LICHTERKETTE_MASTEN, RAD_BUEHNE, RAD_FAHRT, SCHIESSBUDE, WEG_MASTEN, ZAUN, gondelOrt, zielOrt } from "../festwiese.js";
import { STADT_BODEN } from "../achterbahn.js";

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
      ],
      () => [0.2, 0.25, 0.3],
    );
    const erde = [1.0, 0.86, 0.68];
    const masche = low ? 2.4 : 1.2;
    // (drei Stücke nebeneinander, nirgends übereinander; der Weg beginnt, wo das Pflaster des Gehwegs endet — x 21,3)
    const stuecke = [
      bodenStueck(Z.x0, Z.x1, Z.z0, Z.z1, 0, masche, licht),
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
  zaun("x", Z.z1, Z.x0 - d2, Z.gx0 - d2);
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
  for (const b of BUDEN) {
    const o = bude({ x: b.x, z: b.z, breit: BUDE.breit, tief: BUDE.tief, hoch: BUDE.hoch, r: -1, tuch: b.farbe, name: b.name });
    // was auf der Theke steht (alles steht auf der Platte, nichts steckt in ihr)
    if (b.name === "ZUCKERWATTE") {
      for (let i = 0; i < 5; i += 1) {
        const zz = b.z - 1.1 + i * 0.55;
        zyl(0.012, 0.012, 0.3, farbe("#f4efe6"), o.thekeX, o.platte + 0.15, zz, 5);
        teil(new THREE.IcosahedronGeometry(0.17, 1), farbe(i % 2 ? "#ffb3dc" : "#b9e6ff"), o.thekeX, o.platte + 0.44, zz);
      }
    } else if (b.name === "LOSE") {
      for (let i = 0; i < 3; i += 1) zyl(0.22, 0.17, 0.3, farbe(["#ff3f9e", "#19d3c5", "#ffcf3a"][i]), o.thekeX, o.platte + 0.15, b.z - 0.9 + i * 0.9, 12);
    } else {
      for (const dz of [-0.5, 0.5]) zyl(0.3, 0.3, 0.05, farbe("#3a3a40"), o.thekeX, o.platte + 0.025, b.z + dz, 16);
      zyl(0.26, 0.26, 0.04, farbe("#e8c98a"), o.thekeX, o.platte + 0.07, b.z - 0.5, 16);
    }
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

  // ── Bühne an der Rückseite des Clubs: Gerüst, Bildschirm mit dem laufenden Lied, zwei Boxentürme ──
  const boxenLeiste = basis({ color: "#19d3c5" });
  const schirmM = basis({ color: "#ffffff", ...VORN });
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
    const bild = new THREE.Mesh(new THREE.PlaneGeometry(SCH.breit - 0.2, ((SCH.breit - 0.2) * 9) / 16), schirmM);
    geos.push(bild.geometry);
    bild.position.set(BU.x, SCH.unten + SCH.hoch / 2, zS - 0.065);
    bild.rotation.y = Math.PI;
    g.add(bild);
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
    ziele: { rad: radZiel, schiess: thekeZiel, bar: barZiel },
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
