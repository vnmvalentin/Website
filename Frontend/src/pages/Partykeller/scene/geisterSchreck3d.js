// scene/geisterSchreck3d.js — die Schrecks der Geisterbahn (Runde 71; in Runde 73 neu gebaut — Nutzer: „nicht die
// sounds und direkten designs von lights out nehmen … nicht immer anhalten … mehr mit der umgebung arbeiten“).
// Jeder Schreck folgt allein aus tau, den Sekunden seit der Abfahrt des eigenen Wagens (../geisterbahn.js
// schreckZeiten, stilleHalte, fahrplan().marken): Wer im selben Wagen sitzt, sieht ihn im selben Moment; der Ton
// (../geisterKlang.js) rechnet von denselben Zeitpunkten aus.
//
// Alle Gestalten sind hier gebaut, im Comic-Stil der Festwiese: Bettlaken-Geist, Gerippe, Riesenspinne, Sensenmann,
// Fledermäuse, Kürbiskopf. Totenschädel, Brustkorb und Kürbis kommen aus KayKit „Halloween Bits“ (CC0, dieselbe Datei wie
// Festtage und Stream-Szenen), alles andere aus Röhren, Drehkörpern und Formen (keine Kugelketten). Unbeleuchtet mit
// MeshMatcapMaterial: keine neuen Lichter, die Helligkeit ist eine Zahl, die die Schrecks drehen.
//
// Die Räume erschrecken mit: Blitze und ein Geist hinter den Friedhofsfenstern (Bild: scene/geisterbahn3d.js, hier nur
// der Zustand), das Gerippe im Spiegel, die Quetschwände, die Tür am falschen Ausgang. Was auf einen zukommt, kommt
// geradewegs von seinem Ort (Fenster, Spiegel, Tür) und hält eine Handbreit vor der Kamera.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GEISTER, KULISSE, RAEUME, fahrplan, ortBei, schreckZeiten, stilleHalte } from "../geisterbahn.js";

const TIEF = GEISTER.tief;
const R = Object.fromEntries(RAEUME.map((q) => [q.name, q]));
const glatt = (u) => {
  const k = Math.max(0, Math.min(1, u));
  return k * k * (3 - 2 * k);
};
const raus = (u) => 1 - (1 - Math.max(0, Math.min(1, u))) ** 3; // schnell los, weich am Ziel
const zwischen = (t, a, b) => t >= a && t < b;
/** 0 → 1 (in `an` s ab a) → 1 → 0 (in `ab` s bis b) */
const huckel = (t, a, an, b, ab) => (t < a || t > b ? 0 : Math.min(glatt((t - a) / an), glatt((b - t) / ab)));

/** Kugelbild für MeshMatcapMaterial (hell, mitte, dunkel; Licht von oben vorn oder von unten). */
export function matcapBild(hell = "#f4ece2", mitte = "#a8a096", dunkel = "#060505", vonUnten = false) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#000";
  x.fillRect(0, 0, 256, 256);
  const g = x.createRadialGradient(118, vonUnten ? 200 : 84, 8, 128, 128, 128);
  g.addColorStop(0, hell);
  g.addColorStop(0.4, mitte);
  g.addColorStop(0.8, dunkel);
  g.addColorStop(1, "#030303");
  x.fillStyle = g;
  x.beginPath();
  x.arc(128, 128, 128, 0, 7);
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Röhre, die von r0 auf r1 zuläuft, durch Punkte [x, y, z] (Arme, Beine, Finger, Ärmel — ein Stück, keine Kugelkette).
 */
export function rohr(punkte, r0, r1, seg = 20, rund = 8) {
  const kurve = new THREE.CatmullRomCurve3(punkte.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const g = new THREE.TubeGeometry(kurve, seg, 1, rund, false);
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const P = new THREE.Vector3();
  for (let i = 0; i <= seg; i += 1) {
    const r = r0 + (r1 - r0) * (i / seg);
    kurve.getPointAt(i / seg, P);
    for (let j = 0; j <= rund; j += 1) {
      const k = i * (rund + 1) + j;
      pos.setXYZ(k, P.x + nor.getX(k) * r, P.y + nor.getY(k) * r, P.z + nor.getZ(k) * r);
    }
  }
  g.deleteAttribute("uv");
  return g;
}

/** Drehkörper aus [Halbmesser, Höhe] mit welligem Saum (unterhalb `saumBis`): Laken, Kutte, Mantel. */
function drehkoerper(profil, { teile = 28, saumBis = 0.25, welle = 0.07, wellen = 6, zipfel = 0 } = {}) {
  const g = new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), teile);
  const p = g.attributes.position;
  const y0 = Math.min(...profil.map((q) => q[1]));
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const w = Math.atan2(z, x);
    const k = Math.max(0, 1 - (y - y0) / saumBis);
    if (k <= 0) continue;
    const zack = zipfel ? Math.max(0, Math.sin(w * zipfel * 0.5 + 0.7)) ** 6 * zipfel * 0.04 : 0;
    p.setY(i, y + (Math.sin(w * wellen) * welle - zack) * k);
    const s = 1 + Math.sin(w * (wellen - 1) + 1) * 0.06 * k;
    p.setX(i, x * s);
    p.setZ(i, z * s);
  }
  g.deleteAttribute("uv");
  g.computeVertexNormals();
  return g;
}

function ellipsoid(rx, ry, rz, x, y, z, seg = 12) {
  const g = new THREE.SphereGeometry(1, seg, Math.max(6, seg - 4));
  g.scale(rx, ry, rz);
  g.translate(x, y, z);
  g.deleteAttribute("uv");
  return g;
}

/** Vorlage aus dem KayKit-Bausatz, auf Höhe h gebracht (Mitte unten bei 0) — oder null. */
function vorlage(bausatz, name, h) {
  const v = bausatz?.vorlagen?.get(name);
  if (!v) return null;
  const bb = v.boundingBox;
  const k = h / Math.max(1e-3, bb.max.y - bb.min.y);
  const g = v.clone();
  g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  g.scale(k, k, k);
  return g;
}

// ── Gestalten (auch für die Fassade: scene/geisterbahn3d.js) ─────────────────────────────────────────────────────
/**
 * Bettlaken-Geist, 1,7 m hoch, Gesicht nach +z: Laken (Drehkörper mit welligem Saum), zwei Ärmel nach vorn, schwarze
 * Augen und ein offener Mund (stecken 2–3 cm im Laken: keine Fläche liegt auf einer anderen).
 * → { gruppe, arme: [Gruppe links, Gruppe rechts], geos }
 */
export function geistForm(stoffM, schwarzM) {
  const gruppe = new THREE.Group();
  const geos = [];
  const koerper = drehkoerper(
    [[0.001, 1.7], [0.16, 1.68], [0.27, 1.6], [0.33, 1.47], [0.345, 1.3], [0.36, 1.1], [0.41, 0.8], [0.48, 0.5], [0.56, 0.2], [0.63, 0.02]],
    { saumBis: 0.32, welle: 0.08, wellen: 7, zipfel: 3 },
  );
  const gesicht = mergeGeometries([ellipsoid(0.055, 0.085, 0.04, -0.115, 1.44, 0.31), ellipsoid(0.055, 0.085, 0.04, 0.115, 1.44, 0.31), ellipsoid(0.065, 0.095, 0.04, 0, 1.25, 0.33)], false);
  geos.push(koerper, gesicht);
  gruppe.add(new THREE.Mesh(koerper, stoffM), new THREE.Mesh(gesicht, schwarzM));
  const arme = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.28, 1.22, 0.02);
    const geo = rohr([[0, 0, 0], [s * 0.2, 0.06, 0.2], [s * 0.26, 0.04, 0.5]], 0.13, 0.05, 16, 9);
    geos.push(geo);
    a.add(new THREE.Mesh(geo, stoffM));
    gruppe.add(a);
    return a;
  });
  return { gruppe, arme, geos };
}

/** Riesenspinne (Körper 1,1 m lang), Kopf nach +z; acht Beine an Gelenken (beine[i].rotation wackelt). */
export function spinneForm(koerperM, augenM) {
  const gruppe = new THREE.Group();
  const geos = [];
  const leib = mergeGeometries([ellipsoid(0.4, 0.33, 0.52, 0, 0.05, -0.55, 18), ellipsoid(0.26, 0.2, 0.3, 0, 0, 0.02, 14)], false);
  const augen = mergeGeometries(
    [[-0.07, 0.09, 0.29], [0.07, 0.09, 0.29], [-0.14, 0.06, 0.25], [0.14, 0.06, 0.25], [-0.05, 0.13, 0.25], [0.05, 0.13, 0.25]].map(([x, y, z], i) => ellipsoid(i < 2 ? 0.04 : 0.026, i < 2 ? 0.04 : 0.026, 0.03, x, y, z, 8)),
    false,
  );
  const zangen = mergeGeometries([-1, 1].map((s) => rohr([[s * 0.06, -0.05, 0.25], [s * 0.08, -0.16, 0.36], [s * 0.03, -0.26, 0.38]], 0.035, 0.006, 10, 6)), false);
  geos.push(leib, augen, zangen);
  gruppe.add(new THREE.Mesh(leib, koerperM), new THREE.Mesh(augen, augenM), new THREE.Mesh(zangen, koerperM));
  const beine = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i += 1) {
      const dz = 0.16 - i * 0.11;
      const huefte = new THREE.Group();
      huefte.position.set(s * 0.18, 0, dz);
      const spreiz = (1.5 - i) * 0.35;
      const geo = rohr(
        [[0, 0, 0], [s * 0.42, 0.42, spreiz * 0.4], [s * 0.85, 0.3, spreiz * 0.85], [s * 1.1, -0.45, spreiz * 1.1]],
        0.05,
        0.01,
        18,
        7,
      );
      geos.push(geo);
      huefte.add(new THREE.Mesh(geo, koerperM));
      gruppe.add(huefte);
      beine.push({ huefte, s, i });
    }
  }
  return { gruppe, beine, geos };
}

/** Gerippe, 1,75 m: Schädel und Brustkorb aus dem Bausatz (sonst eigene Formen), Wirbelsäule, Becken, Arme mit Fingern. */
function gerippeForm(bausatz, knochenM, kitM) {
  const gruppe = new THREE.Group();
  const geos = [];
  const teile = [];
  const kit = [];
  const schaedel = vorlage(bausatz, "skull", 0.27);
  if (schaedel) {
    schaedel.translate(0, 1.5, 0.02);
    kit.push(schaedel);
  } else teile.push(ellipsoid(0.11, 0.13, 0.13, 0, 1.62, 0.02), ellipsoid(0.07, 0.04, 0.08, 0, 1.49, 0.06));
  const korb = vorlage(bausatz, "ribcage", 0.42);
  if (korb) {
    korb.translate(0, 1.0, 0.0);
    kit.push(korb);
  } else for (let i = 0; i < 5; i += 1) teile.push(new THREE.TorusGeometry(0.17 - i * 0.012, 0.016, 5, 16).rotateX(Math.PI / 2).translate(0, 1.36 - i * 0.075, 0.02));
  teile.push(rohr([[0, 0.92, -0.04], [0, 1.15, -0.07], [0, 1.4, -0.03], [0, 1.52, 0]], 0.03, 0.022, 12, 6));
  teile.push(new THREE.TorusGeometry(0.12, 0.035, 6, 14, Math.PI * 1.3).rotateX(Math.PI / 2 - 0.3).rotateY(-Math.PI * 0.15).translate(0, 0.9, 0));
  for (const s of [-1, 1]) {
    teile.push(rohr([[s * 0.1, 0.88, 0], [s * 0.13, 0.5, 0.05], [s * 0.12, 0.08, 0]], 0.035, 0.022, 12, 6));
    teile.push(rohr([[s * 0.04, 1.37, 0], [s * 0.19, 1.38, -0.02]], 0.022, 0.02, 4, 6)); // Schlüsselbein
  }
  for (const t of teile) for (const k of Object.keys(t.attributes)) if (!["position", "normal"].includes(k)) t.deleteAttribute(k);
  const rumpf = mergeGeometries(teile, false);
  teile.forEach((t) => t.dispose());
  geos.push(rumpf);
  gruppe.add(new THREE.Mesh(rumpf, knochenM));
  if (kit.length) {
    const f = mergeGeometries(kit, false);
    kit.forEach((t) => t.dispose());
    geos.push(f);
    gruppe.add(new THREE.Mesh(f, kitM));
  }
  // Arme: Schulter als Gelenk, Ober- und Unterarm ein Stück, vier lange Finger und ein Daumen
  const arme = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.2, 1.37, -0.02);
    const st = [rohr([[0, 0, 0], [s * 0.05, -0.3, 0.03], [s * 0.02, -0.33, 0.32]], 0.026, 0.018, 14, 6)];
    for (let f = 0; f < 5; f += 1) {
      const q = (f - 2) * 0.022;
      const daumen = f === 4;
      st.push(rohr(daumen ? [[s * 0.03, -0.33, 0.33], [s * 0.07, -0.31, 0.38], [s * 0.08, -0.3, 0.42]] : [[s * 0.02 + q, -0.33, 0.33], [s * 0.025 + q * 1.4, -0.335, 0.43], [s * 0.025 + q * 1.6, -0.37, 0.5]], 0.008, 0.003, 8, 5));
    }
    const geo = mergeGeometries(st, false);
    st.forEach((t) => t.dispose());
    geos.push(geo);
    a.add(new THREE.Mesh(geo, knochenM));
    gruppe.add(a);
    return a;
  });
  return { gruppe, arme, geos };
}

/** Sensenmann, 2,3 m: Kutte mit zerrissenem Saum, Kapuze (vorn offen), Schädel darin, Ärmel, Sense (Stiel und Blatt). */
function sensenmannForm(bausatz, kutteM, knochenM, kitM, metallM) {
  const gruppe = new THREE.Group();
  const geos = [];
  const kutte = drehkoerper([[0.2, 1.78], [0.27, 1.7], [0.31, 1.5], [0.34, 1.1], [0.42, 0.6], [0.5, 0.05], [0.47, 0.0]], { saumBis: 0.45, welle: 0.12, wellen: 9, zipfel: 7 });
  const kapuze = new THREE.SphereGeometry(0.28, 20, 12, Math.PI / 2 + 0.75, Math.PI * 2 - 1.5, 0, 2.1);
  kapuze.scale(1, 1.15, 1.1);
  kapuze.translate(0, 1.86, -0.02);
  kapuze.deleteAttribute("uv");
  const kutteF = mergeGeometries([kutte, kapuze], false);
  geos.push(kutteF);
  gruppe.add(new THREE.Mesh(kutteF, kutteM));
  const schaedel = vorlage(bausatz, "skull", 0.24);
  if (schaedel) {
    schaedel.translate(0, 1.74, 0.02);
    geos.push(schaedel);
    gruppe.add(new THREE.Mesh(schaedel, kitM));
  } else {
    const s = ellipsoid(0.1, 0.12, 0.11, 0, 1.86, 0.03);
    geos.push(s);
    gruppe.add(new THREE.Mesh(s, knochenM));
  }
  // der Schwung: Arme und Sense drehen um die Schultern
  const schwung = new THREE.Group();
  schwung.position.set(0, 1.55, 0);
  gruppe.add(schwung);
  const aermel = mergeGeometries([-1, 1].map((s) => rohr([[s * 0.26, 0, -0.02], [s * 0.34, -0.12, 0.25], [s * 0.18, -0.08, 0.5]], 0.11, 0.07, 14, 8)), false);
  const haende = mergeGeometries([-1, 1].flatMap((s) => [0, 1, 2, 3].map((f) => rohr([[s * 0.17, -0.08, 0.52], [s * (0.14 - f * 0.012), -0.1 + f * 0.02, 0.6], [s * 0.1, -0.06 + f * 0.02, 0.6]], 0.01, 0.004, 6, 5))), false);
  const stiel = new THREE.CylinderGeometry(0.024, 0.03, 2.2, 8);
  stiel.rotateZ(Math.PI / 2 - 0.25);
  stiel.translate(0, -0.05, 0.58);
  stiel.deleteAttribute("uv");
  const blattForm = new THREE.Shape();
  blattForm.moveTo(0, 0);
  blattForm.quadraticCurveTo(0.45, 0.32, 1.05, 0.02);
  blattForm.quadraticCurveTo(0.5, 0.14, 0.02, -0.12);
  blattForm.closePath();
  const blatt = new THREE.ExtrudeGeometry(blattForm, { depth: 0.012, bevelEnabled: false, curveSegments: 10 });
  blatt.rotateX(-Math.PI / 2);
  blatt.rotateY(Math.PI);
  blatt.translate(-1.02, 0.26, 0.6);
  blatt.deleteAttribute("uv");
  const holz = mergeGeometries([aermel, stiel], false);
  geos.push(holz, haende, blatt);
  schwung.add(new THREE.Mesh(holz, kutteM), new THREE.Mesh(haende, knochenM), new THREE.Mesh(blatt, metallM));
  return { gruppe, schwung, geos };
}

/** Kürbiskopf (Vogelscheuche), 2,1 m: Kürbis aus dem Bausatz, schiefer Hut, Mantel, Ärmel mit Zweigfingern. */
function kuerbisForm(bausatz, kitM, mantelM, hutM, zweigM) {
  const gruppe = new THREE.Group();
  const geos = [];
  const kopf = vorlage(bausatz, "pumpkin_orange_jackolantern", 0.62);
  let kopfMesh;
  if (kopf) {
    kopf.translate(0, 1.42, 0);
    geos.push(kopf);
    kopfMesh = new THREE.Mesh(kopf, kitM);
  } else {
    const k = ellipsoid(0.36, 0.3, 0.34, 0, 1.72, 0);
    geos.push(k);
    kopfMesh = new THREE.Mesh(k, zweigM);
  }
  gruppe.add(kopfMesh);
  const hut = new THREE.ConeGeometry(0.3, 0.62, 16, 4);
  const hp = hut.attributes.position;
  for (let i = 0; i < hp.count; i += 1) {
    const y = hp.getY(i) + 0.31;
    hp.setX(i, hp.getX(i) + (y / 0.62) ** 2 * 0.18);
  }
  hut.translate(0, 1.98 + 0.31, 0);
  const krempe = new THREE.CylinderGeometry(0.5, 0.52, 0.025, 24);
  krempe.translate(0, 1.99, 0);
  const mantel = drehkoerper([[0.16, 1.4], [0.3, 1.32], [0.36, 1.0], [0.42, 0.5], [0.48, 0.1]], { saumBis: 0.35, welle: 0.1, wellen: 8, zipfel: 6 });
  const huete = mergeGeometries([hut, krempe].map((g) => {
    g.deleteAttribute("uv");
    return g;
  }), false);
  geos.push(huete, mantel);
  gruppe.add(new THREE.Mesh(huete, hutM), new THREE.Mesh(mantel, mantelM));
  const arme = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.3, 1.28, 0);
    const st = [rohr([[0, 0, 0], [s * 0.15, 0.05, 0.3], [s * 0.2, 0.1, 0.62]], 0.1, 0.07, 12, 8)];
    for (let f = 0; f < 4; f += 1) st.push(rohr([[s * 0.2, 0.1, 0.62], [s * (0.18 + f * 0.04), 0.12 + (f - 1.5) * 0.05, 0.82], [s * (0.16 + f * 0.07), 0.1 + (f - 1.5) * 0.09, 0.98]], 0.018, 0.004, 8, 5));
    const aermel = st.shift();
    const finger = mergeGeometries(st, false);
    st.forEach((t) => t.dispose());
    geos.push(aermel, finger);
    a.add(new THREE.Mesh(aermel, mantelM), new THREE.Mesh(finger, zweigM));
    gruppe.add(a);
    return a;
  });
  return { gruppe, arme, kopfMesh, geos };
}

/** Fledermaus: Leib und ein Flügel (links, Spannweite längs −x, flach in xz; rechts gespiegelt). */
function fledermausFormen() {
  const leib = ellipsoid(0.05, 0.045, 0.09, 0, 0, 0, 10);
  const ohren = mergeGeometries([-1, 1].map((s) => new THREE.ConeGeometry(0.018, 0.05, 5).translate(s * 0.025, 0.06, 0.06)), false);
  for (const g of [ohren]) g.deleteAttribute("uv");
  const koerper = mergeGeometries([leib, ohren], false);
  const s = new THREE.Shape();
  s.moveTo(0, 0.03);
  for (const [x, y] of [[-0.08, 0.06], [-0.2, 0.1], [-0.33, 0.06], [-0.37, -0.04], [-0.29, -0.02], [-0.25, -0.09], [-0.17, -0.04], [-0.11, -0.1], [-0.05, -0.03], [0, -0.05]]) s.lineTo(x, y);
  s.closePath();
  const fl = new THREE.ShapeGeometry(s);
  fl.rotateX(-Math.PI / 2);
  fl.deleteAttribute("uv");
  const fr = fl.clone();
  fr.scale(-1, 1, 1);
  // (gespiegelt: die Dreiecke andersherum, damit beide Seiten gleich aussehen — das Material ist ohnehin beidseitig)
  return { koerper, fl, fr };
}

/**
 * Die Schrecks und beweglichen Kulissen. eltern: Gruppe „innen“; licht: { raum: Helligkeit } (wird hier gesetzt);
 * spiegelWelt: Gruppe der Spiegelwelt (gespiegelt an der Spiegelwand);
 * faerbeLicht(geo, raum, k): Eckfarben aus dem Licht eines Raums; bild(name): Steinbilder; nebel(m): Material nebelt.
 */
export function baueSchrecks({ eltern, licht, low = false, spiegelWelt, faerbeLicht, bild, nebel }) {
  const Z = schreckZeiten();
  const M = fahrplan().marken;
  const S = stilleHalte();
  const geos = [];
  const mats = [];
  const texs = [];
  const g = new THREE.Group();
  g.name = "geister-schrecks";
  eltern.add(g);
  const capStoff = matcapBild("#ffffff", "#c7ced8", "#3a4250");
  const capKnochen = matcapBild("#fbf3df", "#bdb096", "#2c261c");
  const capDunkel = matcapBild("#6a6a78", "#24232c", "#060608");
  const capMetall = matcapBild("#ffffff", "#8d939c", "#16181c");
  const capSpinne = matcapBild("#9a7a66", "#3a2a22", "#080606");
  const capKitt = matcapBild("#ffffff", "#bdb8b0", "#3a3632");
  texs.push(capStoff, capKnochen, capDunkel, capMetall, capSpinne, capKitt);
  /** Figurenmaterial: Matcap mit Grundfarbe; jede Figur hat ihre Liste, deren Helligkeit sie setzt. */
  const cap = (matcap, farbe, o = {}) => {
    const m = new THREE.MeshMatcapMaterial({ matcap, color: farbe, ...o });
    m.userData.grund = new THREE.Color(farbe);
    nebel?.(m);
    mats.push(m);
    return m;
  };
  const basis = (o) => {
    const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
    nebel?.(m);
    mats.push(m);
    return m;
  };
  const hell = (liste, k) => {
    for (const m of liste) m.color.copy(m.userData.grund).multiplyScalar(k);
  };
  const schwarzM = basis({ color: "#050304" });
  const augenRotM = basis({ color: "#d81c22" });
  const stoffM = cap(capStoff, "#eef2f8", { side: THREE.DoubleSide });
  const knochenM = cap(capKnochen, "#efe6d0");
  const kutteM = cap(capDunkel, "#3a3846", { side: THREE.DoubleSide });
  const metallM = cap(capMetall, "#d8dde4", { side: THREE.DoubleSide });
  const spinneM = cap(capSpinne, "#ffffff");
  const kitM = cap(capKitt, "#ffffff");
  const mantelM = cap(capDunkel, "#5a4a32", { side: THREE.DoubleSide });
  const hutM = cap(capDunkel, "#2e2a24");
  const zweigM = cap(capKnochen, "#6a4e30");
  const batM = cap(capDunkel, "#2a2630", { side: THREE.DoubleSide });

  // ── Augen und Richtung zur Kamera ──
  const cam = new THREE.Vector3();
  const w = new THREE.Vector3();
  /** Ziel: d Meter vor der Kamera, auf dem Weg vom Ursprung o zur Kamera (dy: Höhe dazu). */
  const zielVor = (o, d, aus, dy = 0) => {
    w.copy(cam).sub(o);
    w.y = 0;
    const l = Math.max(1e-3, w.length());
    aus.copy(cam).addScaledVector(w, -d / l);
    aus.y = cam.y + dy;
    return aus;
  };
  /**
   * Ziel aus dem Wagen schieben (nichts steckt im Wagen oder im Nachbarn): seite −1/+1 = von links/rechts gekommen →
   * mindestens `quer` neben der Gleismitte; 0 = von vorn → mindestens `laengs` vor der Wagenmitte.
   */
  const ausDemWagen = (p, tau, seite, quer = 1.0, laengs = 1.45) => {
    const o = ortBei(tau);
    const r = o.r + o.dreh;
    const fx = Math.sin(r);
    const fz = Math.cos(r);
    const dx = p.x - o.x;
    const dz = p.z - o.z;
    let f = dx * fx + dz * fz;
    let l = dx * -fz + dz * fx; // (rechts von der Fahrt: (−cos r, sin r) = (−fz, fx))
    if (seite && Math.abs(f) < 1.2 && l * seite < quer) l = seite * quer;
    if (!seite && Math.abs(l) < 1.0) f = Math.max(f, laengs);
    p.x = o.x + fx * f - fz * l;
    p.z = o.z + fz * f + fx * l;
    return p;
  };

  // ── 1. Friedhofsfenster: Zustand fürs Bild (scene/geisterbahn3d.js), der Geist, der durchs Glas bricht, Scherben ──
  const fenster = KULISSE.fenster.map(() => ({ geist: new THREE.Vector4(0, 20, 0, 1.6), kaputt: 0 }));
  const F3 = KULISSE.fenster[2];
  const fensterGeist = geistForm(stoffM, schwarzM);
  fensterGeist.gruppe.visible = false;
  g.add(fensterGeist.gruppe);
  geos.push(...fensterGeist.geos);
  const scherbenN = low ? 0 : 26;
  const scherbeGeo = new THREE.BufferGeometry();
  scherbeGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.07, 0, -0.04, -0.05, 0, 0.05, -0.03, 0], 3));
  geos.push(scherbeGeo);
  const scherbeM = basis({ color: "#bcd0dc", transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
  const scherben = new THREE.InstancedMesh(scherbeGeo, scherbeM, Math.max(1, scherbenN));
  scherben.frustumCulled = false;
  scherben.visible = false;
  g.add(scherben);
  const scherbenStart = Array.from({ length: scherbenN }, (_, i) => {
    const a = i * 2.39996;
    const r = 0.15 + ((i * 0.618) % 1) * 0.75;
    return { z: F3.z + Math.cos(a) * r, y: TIEF + (F3.unten + F3.oben) / 2 + Math.sin(a) * r * 0.75, vx: 1.6 + ((i * 0.37) % 1) * 2.2, vz: Math.cos(a) * 0.9, vy: 0.4 + Math.sin(a) * 0.8, dreh: i };
  });

  // ── 2. Spiegel: das Gerippe hinter dem eigenen Wagen (nur in der Spiegelwelt) und das, das herausgreift ──
  let gerippeSpiegel = null;
  let gerippeEcht = null;
  let spiegelRiss = 0;

  // ── 3. Riesenspinne über dem Ende des Wirbeltunnels ──
  const spinne = spinneForm(spinneM, augenRotM);
  spinne.gruppe.scale.setScalar(1.15);
  g.add(spinne.gruppe);
  geos.push(...spinne.geos);
  const fadenGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 4);
  fadenGeo.translate(0, 0.5, 0);
  geos.push(fadenGeo);
  const faden = new THREE.Mesh(fadenGeo, basis({ color: "#cfcfd6" }));
  g.add(faden);
  // (auf dem Bogen hinter dem Tunnel, gut einen Meter vor der Nase des Wagens, wenn sie fällt; ihr Kopf hängt über den
  // Hörnern der Wagenfront, und sie ist wieder oben, bevor der Wagen darunter ist)
  const SP = { x: 41.0, z: -73.85, oben: TIEF + R.spinnen.h - 0.35, unten: TIEF + 2.1 };
  // kleine Spinnen an den Wänden der Höhle (laufen langsam hin und her)
  const kleine = [];
  for (let i = 0; i < (low ? 3 : 7); i += 1) {
    const k = spinneForm(spinneM, augenRotM);
    k.gruppe.scale.setScalar(0.16 + (i % 3) * 0.04);
    g.add(k.gruppe);
    geos.push(...k.geos);
    const anWand = i % 2 ? { achse: "z", wert: R.spinnen.z0 + 0.05, von: 39.5, bis: 45.4 } : { achse: "x", wert: R.spinnen.x1 - 0.05, von: -76.4, bis: -69.6 };
    kleine.push({ k, anWand, y: TIEF + 0.9 + ((i * 0.53) % 1) * 2.4, phase: i * 1.7 });
  }

  // ── 4. Quetschgang: zwei Wände mit Dornen und eine Deckenplatte ──
  const Q = KULISSE.quetsch;
  const QR = R.quetsch;
  const quetsch = (() => {
    const lang = Q.z1 - Q.z0;
    const hoch = QR.h - 0.12;
    const wandM = basis({ map: bild("stein"), vertexColors: true });
    wandM.userData.grund = 1;
    const dornM = basis({ color: "#5c5650", vertexColors: true });
    const teile = [];
    for (const s of [-1, 1]) {
      const b = new THREE.BoxGeometry(0.15, hoch, lang);
      const uv = b.attributes.uv;
      for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * lang * 0.45, uv.getY(i) * hoch * 0.45);
      faerbeLicht(b, "quetsch", 1.2, Q.x + s * 1.6, -66.5, TIEF + hoch / 2);
      const m = new THREE.Mesh(b, wandM);
      geos.push(b);
      g.add(m);
      // Dornen auf der Seite zum Gleis (10 cm lang, in Reihen)
      const dorne = [];
      for (let y = 0.45; y < hoch - 0.3; y += 0.42) {
        for (let z = Q.z0 + 0.3; z < Q.z1 - 0.2; z += 0.45) {
          const c = new THREE.ConeGeometry(0.03, 0.1, 6);
          c.rotateZ((s * Math.PI) / 2);
          c.translate((-s * (0.075 + 0.05)) / 1, y - hoch / 2, z - (Q.z0 + Q.z1) / 2);
          c.deleteAttribute("uv");
          dorne.push(c);
        }
      }
      const df = mergeGeometries(dorne, false);
      dorne.forEach((x) => x.dispose());
      faerbeLicht(df, "quetsch", 1.6, Q.x + s * 1.4, -66.5, TIEF + hoch / 2);
      geos.push(df);
      m.add(new THREE.Mesh(df, dornM));
      teile.push({ m, s, ruhe: s * (Math.abs(QR.x1 - Q.x) - 0.03 - 0.075), eng: s * (Q.eng + 0.075) });
    }
    const platte = new THREE.BoxGeometry(QR.x1 - QR.x0 - 0.5, 0.1, lang);
    faerbeLicht(platte, "quetsch", 1.0, Q.x, -66.5, TIEF + QR.h - 0.1);
    geos.push(platte);
    const decke = new THREE.Mesh(platte, wandM);
    g.add(decke);
    for (const t of teile) t.m.position.set(Q.x + t.ruhe, TIEF + hoch / 2 + 0.04, (Q.z0 + Q.z1) / 2);
    decke.position.set(Q.x, TIEF + QR.h - 0.08, (Q.z0 + Q.z1) / 2);
    return { teile, decke, mats: [wandM, dornM] };
  })();

  // ── 5. Fledermäuse ──
  const batN = low ? 18 : 34;
  const fm = fledermausFormen();
  geos.push(fm.koerper, fm.fl, fm.fr);
  const bats = [fm.koerper, fm.fl, fm.fr].map((geo) => {
    const im = new THREE.InstancedMesh(geo, batM, batN);
    im.frustumCulled = false;
    im.visible = false;
    g.add(im);
    return im;
  });
  const batWege = Array.from({ length: batN }, (_, i) => ({
    x: R.gruft.x0 + 0.6 + ((i * 0.37) % 1) * 2.2,
    y: TIEF + 2.2 + ((i * 0.61) % 1) * 2.2,
    z: R.gruft.z0 + 0.8 + ((i * 0.53) % 1) * 4.8,
    seit: ((i * 0.29) % 1) - 0.5,
    hoch: ((i * 0.83) % 1) - 0.5,
    spaet: ((i * 0.47) % 1) * 0.7 - 0.35,
    k: 0.9 + ((i * 0.71) % 1) * 0.6,
  }));

  // ── 6. Sensenmann ──
  let mann = null;
  const MANN_Z = R.gruft.z0 + 0.6; // (Saum der Kutte 5 cm vor der Wand, 9 cm neben der Ecke des gedrehten Wagens)

  // ── 7. Falscher Ausgang: Türflügel (die Tür selbst: geisterbahn3d.js) und der Kürbiskopf ──
  const T = KULISSE.tuer;
  const tuerM = basis({ map: bild("holz"), vertexColors: true });
  tuerM.userData.grund = 1;
  const tuerFluegel = [-1, 1].map((s) => {
    const b = new THREE.BoxGeometry(0.05, T.hoch - 0.04, T.breit / 2 - 0.02);
    b.translate(0, (T.hoch - 0.04) / 2, (-s * (T.breit / 2 - 0.02)) / 2);
    const uv = b.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * 0.4, uv.getY(i) * 1.1);
    faerbeLicht(b, "falsch", 1.4, T.x + 0.3, T.z, TIEF);
    geos.push(b);
    const angel = new THREE.Group();
    angel.position.set(T.x + 0.06, TIEF + 0.02, T.z + s * (T.breit / 2 - 0.01));
    angel.add(new THREE.Mesh(b, tuerM));
    g.add(angel);
    return { angel, s };
  });
  let kuerbis = null;

  // ── 8. Finale: der Geist in der Ausgangstür (hängt kopfüber) ──
  const finaleGeist = geistForm(stoffM, schwarzM);
  finaleGeist.gruppe.visible = false;
  g.add(finaleGeist.gruppe);
  geos.push(...finaleGeist.geos);

  // Bausatz da (Schädel, Brustkorb, Kürbis): Gerippe, Sensenmann, Kürbiskopf bauen
  function bausatz(b) {
    if (gerippeEcht) return;
    if (b?.map) kitM.map = b.map;
    kitM.needsUpdate = true;
    gerippeEcht = gerippeForm(b, knochenM, kitM);
    gerippeSpiegel = gerippeForm(b, knochenM, kitM);
    mann = sensenmannForm(b, kutteM, knochenM, kitM, metallM);
    kuerbis = kuerbisForm(b, kitM, mantelM, hutM, zweigM);
    for (const f of [gerippeEcht, gerippeSpiegel, mann, kuerbis]) {
      geos.push(...f.geos);
      f.gruppe.visible = false;
    }
    g.add(gerippeEcht.gruppe, mann.gruppe, kuerbis.gruppe);
    spiegelWelt?.add(gerippeSpiegel.gruppe);
  }

  let wackeln = 0;
  let figurLicht = 0.12;
  let blitz = 0;
  let tuerLicht = 1;
  let letzteTau = -1;
  const ziel = new THREE.Vector3();
  const ursprung = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const qq = new THREE.Quaternion();
  const ee = new THREE.Euler();
  const sv = new THREE.Vector3();
  const pv = new THREE.Vector3();

  /** Blitze (0 … 1) am Fenster: im stillen Halt zwei starke, sonst ab und zu ein ferner. */
  function blitzBei(tau) {
    const [a] = S.blitzHalt;
    let b = 0;
    for (const [t0, k] of [[a + 0.9, 1], [a + 1.12, 0.7], [a + 2.25, 0.55], [M.fenster + 3.5, 0.35], [M.fensterGeist - 6.5, 0.3]]) b = Math.max(b, k * huckel(tau, t0, 0.03, t0 + 0.16, 0.12));
    return b;
  }

  function update(dt, tau, kamera, { drin = true, time = 0 } = {}) {
    letzteTau = tau;
    wackeln = 0;
    figurLicht = 0.12;
    blitz = 0;
    const sichtbar = tau >= 0 && drin && !!kamera;
    g.visible = sichtbar;
    if (!sichtbar) return;
    cam.copy(kamera.position);

    // Absacken: Ruck, Licht flackert
    if (zwischen(tau, Z.sacken - 0.1, Z.sacken + 0.9)) {
      wackeln = Math.max(wackeln, 1 - (tau - Z.sacken) / 0.9);
      licht.schachtA = Math.sin(time * 47) > 0 ? 1.5 : 0.08;
    }

    // ── Fenster ──
    blitz = blitzBei(tau);
    licht.fenster = 1 + blitz * 2.6;
    const fg = fenster[2];
    fg.geist.set(0, 20, F3.z, 1.6);
    fg.kaputt = tau >= Z.fensterGeist ? 1 : 0;
    const anflug = 4.6;
    if (zwischen(tau, Z.fensterGeist - anflug, Z.fensterGeist)) {
      const u = (tau - (Z.fensterGeist - anflug)) / anflug;
      // von weit hinten über den Friedhof heran (schneller werdend), schwankend, zur Mitte des dritten Fensters
      const tiefe = 26 * (1 - u) ** 2.2 + 0.25;
      fg.geist.set(1, tiefe, F3.z - 7 * (1 - u) ** 1.5 + Math.sin(u * 9) * 0.5 * (1 - u), 1.45 + 0.3 * u + Math.sin(u * 13) * 0.12);
    }
    fensterGeist.gruppe.visible = false;
    if (zwischen(tau, Z.fensterGeist, Z.fensterGeist + 0.9)) {
      const u = (tau - Z.fensterGeist) / 0.32;
      ursprung.set(R.fenster.x0 - 0.2, TIEF + 0.4, F3.z);
      ausDemWagen(zielVor(ursprung, 0.5, ziel, -1.45), tau, -1, 1.05);
      const k = raus(u);
      const fg3 = fensterGeist.gruppe;
      fg3.visible = true;
      fg3.position.lerpVectors(ursprung, ziel, k);
      // danach steigt er über die Köpfe weg
      if (tau > Z.fensterGeist + 0.42) fg3.position.y += (tau - Z.fensterGeist - 0.42) * 6;
      fg3.lookAt(cam.x, fg3.position.y, cam.z);
      fg3.rotateX(0.25);
      for (const [i, a] of fensterGeist.arme.entries()) a.rotation.x = -0.6 - Math.sin(time * 14 + i) * 0.25;
      fg3.scale.setScalar(1.05);
      wackeln = Math.max(wackeln, 0.9 * (1 - (tau - Z.fensterGeist) / 0.9));
      figurLicht = 0.35;
      licht.fenster = Math.max(licht.fenster, 2.2);
    }
    hell([stoffM], 0.75 + blitz * 0.6);
    // Scherben fliegen ins Gesicht
    scherben.visible = scherbenN > 0 && zwischen(tau, Z.fensterGeist, Z.fensterGeist + 1.3);
    if (scherben.visible) {
      const t = tau - Z.fensterGeist;
      scherbenStart.forEach((s, i) => {
        sv.set(R.fenster.x0 + 0.02 + s.vx * t, s.y + s.vy * t - 4.9 * t * t, s.z + s.vz * t);
        if (sv.y < TIEF + 0.02) sv.y = TIEF + 0.02;
        ee.set(s.dreh + t * 9, s.dreh * 0.7 + t * 6, 0);
        scherben.setMatrixAt(i, m4.compose(sv, qq.setFromEuler(ee), pv.set(1, 1, 1)));
      });
      scherben.instanceMatrix.needsUpdate = true;
    }

    // ── Spiegel ──
    spiegelRiss = tau >= Z.spiegelGeist ? 1 : 0;
    if (gerippeSpiegel) {
      const im = zwischen(tau, Z.spiegelGeist - 3.4, Z.spiegelGeist);
      gerippeSpiegel.gruppe.visible = im;
      if (im) {
        const o = ortBei(tau);
        const r = o.r + o.dreh;
        const gr = gerippeSpiegel.gruppe;
        gr.position.set(o.x - Math.sin(r) * 1.05, o.y + 0.05, o.z - Math.cos(r) * 1.05);
        gr.rotation.set(0.42, r, 0, "YXZ");
        gerippeSpiegel.arme[0].rotation.set(-0.35, 0, 0.15);
        gerippeSpiegel.arme[1].rotation.set(-0.35 + Math.sin(time * 2) * 0.05, 0, -0.15);
        // (es neigt den Kopf, je näher der Schreck)
        gr.rotation.z = Math.sin(time * 1.3) * 0.06;
      }
    }
    if (zwischen(tau, Z.spiegelGeist - 0.7, Z.spiegelGeist + 0.2)) licht.spiegel = Math.sin(time * 38) > 0.2 ? 1.2 : 0.06;
    if (gerippeEcht) {
      const an = zwischen(tau, Z.spiegelGeist, Z.spiegelGeist + 1.1);
      gerippeEcht.gruppe.visible = an;
      if (an) {
        const sp = KULISSE.spiegel[2];
        ursprung.set(sp.x, TIEF + 0.1, R.spiegel.z0 - 0.3);
        ausDemWagen(zielVor(ursprung, 0.62, ziel, -1.55), tau, -1, 0.98);
        const u = tau - Z.spiegelGeist;
        const k = u < 0.7 ? raus(u / 0.3) : 1 - glatt((u - 0.7) / 0.4);
        const gr = gerippeEcht.gruppe;
        gr.position.lerpVectors(ursprung, ziel, k);
        gr.lookAt(cam.x, gr.position.y, cam.z);
        gr.rotateX(0.3);
        for (const [i, a] of gerippeEcht.arme.entries()) a.rotation.set(-0.9 - Math.sin(time * 18 + i * 2) * 0.2, 0, (i ? -1 : 1) * 0.25);
        wackeln = Math.max(wackeln, 0.85 * (1 - u / 1.1));
        figurLicht = 0.4;
        licht.spiegel = Math.max(licht.spiegel ?? 1, u < 0.3 ? 2.0 : 1);
      }
    }

    // ── Wirbeltunnel: das Licht pulst ──
    if (zwischen(tau, M.wirbel - 1, M.spinne + 0.5)) {
      licht.wirbel = 0.75 + 0.25 * Math.sin(time * 3.1);
      wackeln = Math.max(wackeln, 0.12 + 0.06 * Math.sin(time * 1.7));
    }

    // ── Spinne ──
    {
      const t = tau - Z.spinne;
      let y = SP.oben;
      let wild = 0.15;
      if (t > -0.25 && t < 0.05) y = SP.oben + (SP.unten - SP.oben) * glatt((t + 0.25) / 0.3) ** 2;
      else if (t >= 0.05 && t < 0.55) {
        y = SP.unten + Math.sin((t - 0.05) * 22) * 0.12 * (1 - (t - 0.05) / 0.5);
        wild = 1;
      } else if (t >= 0.55 && t < 0.95) y = SP.unten + (SP.oben - SP.unten) * raus((t - 0.55) / 0.3);
      const sg = spinne.gruppe;
      sg.position.set(SP.x, y, SP.z);
      sg.rotation.set(Math.PI / 2 - 0.2, Math.PI / 2, 0, "YXZ"); // Kopf nach unten, Bauch und Beine zum Wagen (−x)
      for (const b of spinne.beine) {
        b.huefte.rotation.z = b.s * (0.25 + Math.sin(time * (wild > 0.5 ? 26 : 3) + b.i * 1.3) * 0.22 * wild);
        b.huefte.rotation.x = Math.sin(time * (wild > 0.5 ? 19 : 2) + b.i) * 0.15 * wild;
      }
      faden.position.set(SP.x, y + 0.35, SP.z);
      faden.scale.y = Math.max(0.01, TIEF + R.spinnen.h - (y + 0.35));
      if (t > 0 && t < 0.8) {
        wackeln = Math.max(wackeln, 0.7 * (1 - t / 0.8));
        figurLicht = 0.3;
        licht.spinnen = 1.6;
      }
      hell([spinneM], Math.min(1.4, 0.55 * (licht.spinnen ?? 1) + 0.25));
    }
    for (const s of kleine) {
      const p = (Math.sin(time * 0.25 + s.phase) + 1) / 2;
      const a = s.anWand;
      const u = a.von + (a.bis - a.von) * p;
      if (a.achse === "z") {
        s.k.gruppe.position.set(u, s.y, a.wert + 0.04);
        s.k.gruppe.rotation.set(Math.PI / 2, 0, Math.cos(time * 0.25 + s.phase) > 0 ? -Math.PI / 2 : Math.PI / 2, "XYZ");
      } else {
        s.k.gruppe.position.set(a.wert - 0.04, s.y, u);
        s.k.gruppe.rotation.set(0, -Math.PI / 2, Math.cos(time * 0.25 + s.phase) > 0 ? 0 : Math.PI, "YXZ");
        s.k.gruppe.rotateX(Math.PI / 2);
      }
      for (const b of s.k.beine) b.huefte.rotation.z = b.s * (0.25 + Math.sin(time * 9 + b.i * 1.7 + s.phase) * 0.18);
    }

    // ── Quetschgang ──
    {
      const [h0, h1] = S.quetschHalt;
      const zu = Math.min(glatt((tau - (M.quetsch + 1.2)) / (h0 + 0.3 - (M.quetsch + 1.2))), 1 - glatt((tau - (h1 - 0.5)) / 2.2));
      for (const t of quetsch.teile) t.m.position.x = Q.x + t.ruhe + (t.eng - t.ruhe) * Math.max(0, zu) + (zu > 0.95 ? Math.sin(time * 31) * 0.004 : 0);
      const ruck = tau > h0 + 1.25 ? 0.12 : 0;
      quetsch.decke.position.y = TIEF + QR.h - 0.08 - (Q.decke - 0.12) * Math.max(0, zu) - ruck * Math.max(0, zu);
      if (zu > 0.05) wackeln = Math.max(wackeln, zu * 0.18 + (zwischen(tau, h0 + 1.25, h0 + 1.6) ? 0.6 : 0));
      if (zwischen(tau, h0, h1)) licht.quetsch = Math.sin(time * 23) > 0.75 ? 0.25 : 1;
      for (const m of quetsch.mats) m.color.setScalar(Math.max(0, licht.quetsch ?? 1));
    }

    // ── Fledermäuse ──
    {
      const t0 = Z.fledermaus - 1.0;
      const an = zwischen(tau, t0, Z.fledermaus + 1.6);
      for (const im of bats) im.visible = an;
      if (an) {
        const flap = Math.sin(time * 34);
        batWege.forEach((b, i) => {
          const u = (tau - t0 + b.spaet * 0.5) / 1.0; // 1 = an der Kamera
          // Ziel: knapp neben und über dem Kopf vorbei
          ziel.set(cam.x - 0.3, cam.y + b.hoch * 0.9 + 0.15, cam.z + b.seit * 1.3);
          sv.set(b.x, b.y, b.z);
          if (u < 1) pv.lerpVectors(sv, ziel, Math.max(0, u) ** 1.3);
          else pv.copy(ziel).add(w.set(1.5 * (u - 1) * 3, (u - 1) * 1.5, b.seit * (u - 1) * 3));
          const hinten = u > 1.6;
          const yaw = Math.atan2(ziel.x - sv.x, ziel.z - sv.z);
          ee.set(0, yaw, 0, "YXZ");
          qq.setFromEuler(ee);
          const sc = hinten ? 0 : b.k;
          m4.compose(pv, qq, w.set(sc, sc, sc));
          bats[0].setMatrixAt(i, m4);
          ee.set(0, yaw, -flap * 0.9 - 0.2, "YXZ");
          bats[1].setMatrixAt(i, m4.compose(pv, qq.setFromEuler(ee), w.set(sc, sc, sc)));
          ee.set(0, yaw, flap * 0.9 + 0.2, "YXZ");
          bats[2].setMatrixAt(i, m4.compose(pv, qq.setFromEuler(ee), w.set(sc, sc, sc)));
        });
        for (const im of bats) im.instanceMatrix.needsUpdate = true;
        if (zwischen(tau, Z.fledermaus - 0.15, Z.fledermaus + 0.9)) {
          wackeln = Math.max(wackeln, 0.55);
          figurLicht = 0.22;
        }
      }
      hell([batM], 0.55 * Math.max(0.2, licht.gruft ?? 1));
    }

    // ── Sensenmann ──
    if (mann) {
      const an = zwischen(tau, M.sensenmann - 1.5, Z.sense + 1.6);
      mann.gruppe.visible = an;
      if (an) {
        const o = ortBei(tau);
        const u = tau - Z.sense;
        const x = Math.max(R.gruft.x0 + 0.8, o.x - 0.55 - (u > 0 ? u * 0.8 : 0));
        const schweb = 0.8 + Math.sin(time * 1.6) * 0.06 + (u > -0.7 ? glatt((u + 0.7) / 0.5) * 0.2 : 0);
        mann.gruppe.position.set(x, TIEF + schweb - 0.05, MANN_Z);
        mann.gruppe.rotation.set(0, Math.PI * 0.08, 0);
        // ausholen (−0,7 … 0), dann durch: das Blatt zieht waagrecht vor den Gesichtern vorbei
        const sw = mann.schwung;
        if (u < -0.7) sw.rotation.set(0, 0.2, 0);
        else if (u < 0) sw.rotation.set(-0.1, 0.2 + glatt((u + 0.7) / 0.7) * 1.3, 0.35 * glatt((u + 0.7) / 0.7));
        else sw.rotation.set(-0.1, 1.5 - raus(u / 0.3) * 2.6, 0.35 - raus(u / 0.3) * 0.3);
        let k = 0.55 + 0.25 * Math.sin(time * 2.3);
        if (u > -0.05 && u < 0.5) {
          wackeln = Math.max(wackeln, 0.8 * (1 - u / 0.5));
          figurLicht = 0.3;
          k = 1.3;
          licht.gruft = 1.5;
        }
        if (u > 0.6) k *= 1 - glatt((u - 0.6) / 0.9);
        hell([kutteM, metallM], k);
      }
    }

    // ── falscher Ausgang ──
    {
      const h0 = M.falschHalt;
      tuerLicht = 1;
      if (tau > h0 + 2.0) tuerLicht = tau < h0 + 2.5 ? (Math.sin(time * 41) > 0 ? 1 : 0.1) : 0;
      if (tau > Z.falsch + 0.15) tuerLicht = Math.max(0, 0.6 - (tau - Z.falsch) * 0.4);
      licht.falsch = Math.max(0.05, tuerLicht);
      const auf = tau < Z.falsch ? 0.1 : 0.1 + raus((tau - Z.falsch) / 0.15) * 1.5;
      for (const f of tuerFluegel) f.angel.rotation.y = f.s * auf;
      for (const m of [tuerM]) m.color.setScalar(0.35 + licht.falsch * 0.65);
      if (kuerbis) {
        const u = tau - Z.falsch;
        const an = u > -0.05 && u < 1.5;
        kuerbis.gruppe.visible = an;
        if (an) {
          ursprung.set(T.x - 1.1, TIEF + 0.05, T.z);
          // (bleibt vor der Nase des Wagens stehen und beugt sich vor; die Zweigfinger greifen bis eine Handbreit vors Gesicht)
          ausDemWagen(zielVor(ursprung, 1.5, ziel, -1.68), tau, 0, 1, 1.5);
          const k = u < 0.8 ? raus(u / 0.35) : 1 - glatt((u - 0.8) / 0.6);
          kuerbis.gruppe.position.lerpVectors(ursprung, ziel, k);
          kuerbis.gruppe.lookAt(cam.x, kuerbis.gruppe.position.y, cam.z);
          kuerbis.gruppe.rotateX(0.27);
          for (const [i, a] of kuerbis.arme.entries()) a.rotation.set(-0.45 + Math.sin(time * 16 + i) * 0.15, (i ? 1 : -1) * 0.12, 0);
          const glut = u < 0.6 ? (Math.sin(time * 30) > -0.3 ? 1.7 : 0.9) : 1.1 - u * 0.4;
          hell([kitM], glut);
          hell([mantelM, hutM, zweigM], 0.7);
          if (u < 0.6) {
            licht.falsch = Math.sin(time * 28) > 0 ? 1.3 : 0.1;
            wackeln = Math.max(wackeln, 0.9 * (1 - u / 0.6));
            figurLicht = 0.4;
          }
        }
      }
    }

    // ── Finale: kopfüber in der Ausgangstür ──
    {
      const u = tau - Z.finale;
      const an = u > -0.15 && u < 0.75;
      const fg = finaleGeist.gruppe;
      fg.visible = an;
      if (an) {
        const o = ortBei(Z.finale);
        const x = GEISTER.tuerB.x;
        const z = Math.min(GEISTER.haus.z1 - 0.3, o.z + 0.85);
        const unten = cam.y + 1.62; // (kopfüber: die Augen bei 1,44 m der Figur → auf Augenhöhe)
        const oben = GEISTER.haus.hoch + 1.6;
        const y = u < 0.12 ? oben + (unten - oben) * glatt((u + 0.15) / 0.27) : u < 0.42 ? unten + Math.sin((u - 0.12) * 30) * 0.05 : unten + (oben - unten) * raus((u - 0.42) / 0.2);
        fg.position.set(x, y, z);
        fg.rotation.set(Math.PI, 0, 0); // kopfüber, das Gesicht nach −z: zum Wagen, der von dort kommt
        for (const [i, a] of finaleGeist.arme.entries()) a.rotation.x = -0.9 + Math.sin(time * 15 + i) * 0.3;
        if (u > 0 && u < 0.5) {
          wackeln = Math.max(wackeln, 0.9 * (1 - u / 0.5));
          figurLicht = 0.5;
        }
      }
    }

    hell([knochenM], Math.min(1.3, 0.6 * Math.max(0.15, licht.spiegel ?? 1) + 0.25));
    if (!kuerbis?.gruppe.visible) hell([kitM], Math.min(1.2, 0.5 * Math.max(0.2, licht.spiegel ?? 1) + 0.3));
  }

  return {
    update,
    /** Zustand der Friedhofsfenster fürs Bild: je Fenster { geist: (an, Tiefe, z, Höhe), kaputt } */
    fenster,
    get blitz() {
      return blitz;
    },
    get spiegelRiss() {
      return spiegelRiss;
    },
    get tuerLicht() {
      return tuerLicht;
    },
    get wackeln() {
      return wackeln;
    },
    get figurLicht() {
      return figurLicht;
    },
    bausatz,
    /** (Prüfstand) was gebaut ist */
    _stand: () => ({ gerippe: !!gerippeEcht, sensenmann: !!mann, kuerbis: !!kuerbis, tau: letzteTau, fledermaeuse: batN }),
    dispose() {
      for (const x of [...geos, ...mats, ...texs]) x.dispose();
      g.removeFromParent();
      gerippeSpiegel?.gruppe.removeFromParent();
    },
  };
}
