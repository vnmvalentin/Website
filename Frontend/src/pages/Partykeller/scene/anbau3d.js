// scene/anbau3d.js — der Anbau rechts neben der Bar (Maße: ../anbau.js). Runde 59 (Nutzer 30.11.2026) baute hier ein
// Billardzimmer und dahinter die Eisbar; seit Runde 60 (Nutzer 1.12.2026: „hinter die Bar einen neuen Flur … mit den
// einzelnen Räumen“) führt die Tür in der Saalwand in einen Flur, von dem jeder Raum mit eigener Schiebetür abgeht:
// das Billardzimmer mit dem spielbaren Tisch (Physik: ../billard.js) und die Eisbar — Tresen aus Eis, Barkeeper,
// Pelzmantel, Fellmütze und Schlittschuhe für jeden, dampfender Atem, Zittern nach einer Weile und eine Eisfläche mit
// Eishockey (scene/eishockey3d.js, Rechnung ../eishockey.js).
//
// Wie beim WC: Wände, Böden, Decken und Möbel leuchten matt selbst (keine neue Lampe — die Zahl der Lichter bestimmt
// den Shader, siehe docs/ARBEITSWEISE-SPIELE.md); die Lampe über dem Billardtisch ist eine leuchtende Fläche, ihr Licht
// ist ins Tuch gemalt. Die Kugeln tragen ein Matcap-Material (Licht und Glanzpunkt im Bild selbst, ohne Lampe).
//
// Keine Flächen aufeinander (Nutzer 1.12.2026: „Billard-Tisch Ecken sehen komisch aus … genau das gleiche wie bei den
// Buden und Hau den Lukas!!! Ganz wichtig für weitere Objekte“): Innenflächen liegen 1 cm vor den Wänden, Möbel stehen
// auf dem Boden, nicht in ihm. Am alten Tisch lagen die Deckel der Taschen-Becher genau in der Ebene des Holzrahmens
// und steckten in Banden und Tuch. Der Tisch ist deshalb aus Umrissen gebaut: Der Rahmen ist EIN Stück mit einem Loch
// für Spielfläche und Taschen, das Tuch EIN Stück mit Ausschnitten an den Taschen, die Banden sechs Keile dazwischen
// (siehe baueTisch). Nichts liegt mehr in einer Ebene mit etwas anderem.
// Leistung: Was fest steht, wird je Material zu einer Form verschmolzen; jeder Raum wird nur gezeichnet, wenn die
// Kamera drin ist oder man durch offene Türen hineinsieht (von außen sieht man nur Wände und Dach).
import * as THREE from "three";
import { ANBAU, BILLARD_ORT, BILLARD_RAUM, EISBAR, EIS_HALLE, EIS_RAUM, FLUR, FLUR_WAND, TUER_ANBAU, TUER_BILLARD, TUER_EIS, anAnbauTuer, anBillardTuer, anEisTuer, imBillardzimmer, imFlur, inEisbar } from "../anbau.js";
import { DT, MAX_SCHRITTE, TISCH, ZUG_MS, anstossen, kopie, ruht, schritt, stehOrt, wartOrt, ziellinie } from "../billard.js";
import { aufEis } from "../eishockey.js";
import { EIS_WARM_S, GETRAENKE } from "../bar.js";
import { SCHLITTSCHUH_HUB, baueEisflaeche, baueSchlittschuhe } from "./eishockey3d.js";
import { verschmelze } from "./verschmelzen.js";
import { schrift } from "./aussen3d.js";
import { createAvatar } from "../../Worldflip/scene/avatars.js";
import { normalizeSkin } from "../../Worldflip/skins.js";
import { baueTeile } from "./partyTeile.js";
import { sauberTeile } from "../teile.js";
import { gliedStueck, rumpfSchale } from "./partyKleidung.js";
import { HAND_RUHE } from "../../Worldflip/scene/blobRig.js";

const GROESSE = 1.25; // wie scene/saalSzene.js GROESSE und FUSS (Maßstab und Halterhöhe der Figuren)
const FUSS = 0.55;
const H = ANBAU.hoch; // Flur und Billardzimmer
const HE = EIS_RAUM.hoch; // Eisbar
const W = ANBAU.wand;
const TUER_H = TUER_ANBAU.hoch;
const TZ = (TUER_ANBAU.z0 + TUER_ANBAU.z1) / 2;
const TB = TUER_ANBAU.z1 - TUER_ANBAU.z0;
const BR = BILLARD_RAUM;
const ER = EIS_RAUM; // Eisbar: der Teil mit der Bar
const EH = EIS_HALLE; // Eisbar: die Eishalle (mit ER zusammen ein L, Runde 61)
const KUGEL_FARBEN = ["#f6f2e6", "#f2c21b", "#2456c8", "#d42a2a", "#6b2fa8", "#f07a1a", "#1f8a4a", "#7a1f2a", "#141418", "#f2c21b", "#2456c8"];
const FELL_FARBEN = ["#8a6240", "#ece6da", "#9a9590", "#3a2e26"];
/**
 * So sieht man die Taschen (Mitte und Radius im Tischmaß): etwas nach außen gerückt, damit das Loch ins Holz reicht —
 * gefangen wird weiter nach ../billard.js TASCHEN.
 */
const LOCH = [
  ...[-1, 1].flatMap((sx) => [-1, 1].map((sy) => ({ x: sx * (TISCH.l + 0.02), y: sy * (TISCH.b + 0.02), r: 0.105 }))),
  ...[-1, 1].map((sy) => ({ x: 0, y: sy * (TISCH.b + 0.03), r: 0.09 })),
];

/**
 * Umriss eines Rechtecks (halbe Seiten a, b) mit Kreisen an Ecken und Seiten: aussen = true → Rechteck PLUS Kreise (das
 * Loch im Rahmen: an den Taschen buchtet es ins Holz aus), false → Rechteck OHNE Kreise (das Tuch: an den Taschen
 * ausgeschnitten). Läuft den Rand in kleinen Schritten ab; wo er in einem Kreis liegt, tritt ein Bogen an seine Stelle.
 * → Punkte gegen den Uhrzeigersinn.
 */
function umriss(a, b, kreise, aussen) {
  const ecken = [[a, 0], [a, b], [-a, b], [-a, -b], [a, -b], [a, 0]];
  const pts = [];
  const drauf = (p) => {
    const l = pts[pts.length - 1];
    if (!l || Math.hypot(l.x - p.x, l.y - p.y) > 1e-6) pts.push(new THREE.Vector2(p.x, p.y));
  };
  let kreis = null;
  let rein = null;
  let letzter = null;
  const bogen = (k, p1, p2) => {
    const a1 = Math.atan2(p1.y - k.y, p1.x - k.x);
    const a2 = Math.atan2(p2.y - k.y, p2.x - k.x);
    let d = (((a2 - a1) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const mx = k.x + Math.cos(a1 + d / 2) * k.r;
    const my = k.y + Math.sin(a1 + d / 2) * k.r;
    const innen = Math.abs(mx) < a && Math.abs(my) < b;
    if (innen === aussen) d -= Math.PI * 2;
    const n = Math.max(2, Math.ceil(Math.abs(d) / 0.2));
    for (let i = 1; i < n; i += 1) drauf({ x: k.x + Math.cos(a1 + (d * i) / n) * k.r, y: k.y + Math.sin(a1 + (d * i) / n) * k.r });
  };
  for (let e = 0; e < ecken.length - 1; e += 1) {
    const [x0, y0] = ecken[e];
    const [x1, y1] = ecken[e + 1];
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.004);
    for (let i = e === 0 ? 0 : 1; i <= n; i += 1) {
      const p = { x: x0 + ((x1 - x0) * i) / n, y: y0 + ((y1 - y0) * i) / n };
      const k = kreise.find((q) => Math.hypot(p.x - q.x, p.y - q.y) < q.r);
      if (k) {
        if (!kreis) {
          kreis = k;
          rein = letzter;
          drauf(rein);
        }
      } else {
        if (kreis) {
          bogen(kreis, rein, p);
          kreis = null;
          drauf(p);
        } else if (i === n || !letzter) drauf(p); // Ecke oder Anfang
        letzter = p;
      }
    }
  }
  // (Anfang und Ende sind derselbe Punkt)
  if (pts.length > 1 && Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) < 1e-6) pts.pop();
  return pts;
}

/** Eine ausgezogene Form (ExtrudeGeometry) in ihre zwei Teile zerlegen: [Deckel und Boden, Seiten] — für zwei Farben. */
function nachGruppen(geo) {
  const aus = geo.groups.map((gr) => {
    const g = new THREE.BufferGeometry();
    for (const name of ["position", "normal", "uv"]) {
      const at = geo.attributes[name];
      g.setAttribute(name, new THREE.BufferAttribute(at.array.slice(gr.start * at.itemSize, (gr.start + gr.count) * at.itemSize), at.itemSize));
    }
    return g;
  });
  geo.dispose();
  return aus;
}

/**
 * Umriss (x | z im Tischmaß) nach unten ausziehen: Deckel bei y = oben, Boden bei oben − tief.
 * → [Deckel und Boden, Seiten] als Formen.
 */
function ausziehen(form, oben, tief) {
  const g = new THREE.ExtrudeGeometry(form, { depth: tief, bevelEnabled: false, curveSegments: 8 });
  g.rotateX(Math.PI / 2);
  g.translate(0, oben, 0);
  return nachGruppen(g);
}

function leinwand(b, h, malen) {
  const c = document.createElement("canvas");
  c.width = b;
  c.height = h;
  malen(c.getContext("2d"), b, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** Leichtes Rauschen (fester Zufall: jedes Laden sieht gleich aus). */
function zufall(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Wandflächen mit Löchern (Türen): achse "z" = Wand entlang z bei x = fest, achse "x" = entlang x bei z = fest; nach =
 * Richtung der Fläche (+1 / −1 entlang der anderen Achse); a0 … a1 entlang der Wand; loecher { a0, a1, y0, y1 }. Die
 * Formen liegen schon in Weltkoordinaten (Mesh bei 0); Textur-Koordinaten: u = Meter entlang / wiederholen, v = y / H.
 */
function wandFormen({ achse, fest, nach, a0, a1, y1 = H, loecher = [], wiederholen = 2 }) {
  const kanten = [...new Set([a0, a1, ...loecher.flatMap((l) => [l.a0, l.a1])])].filter((k) => k >= a0 && k <= a1).sort((p, q) => p - q);
  const formen = [];
  for (let i = 0; i < kanten.length - 1; i += 1) {
    const [p0, p1] = [kanten[i], kanten[i + 1]];
    const zu = loecher.filter((l) => l.a0 <= p0 && l.a1 >= p1).map((l) => [l.y0 || 0, l.y1]).sort((p, q) => p[0] - q[0]);
    let y = 0;
    const stuecke = [];
    for (const [ya, yb] of zu) {
      if (ya > y) stuecke.push([y, ya]);
      y = Math.max(y, yb);
    }
    if (y < y1) stuecke.push([y, y1]);
    for (const [ya, yb] of stuecke) {
      const g = new THREE.PlaneGeometry(p1 - p0, yb - ya);
      // Normale der Ebene ist +z; drehen, dann verschieben
      if (achse === "z") g.rotateY(nach > 0 ? Math.PI / 2 : -Math.PI / 2);
      else if (nach < 0) g.rotateY(Math.PI);
      const m = (p0 + p1) / 2;
      if (achse === "z") g.translate(fest, (ya + yb) / 2, m);
      else g.translate(m, (ya + yb) / 2, fest);
      const pos = g.attributes.position;
      const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k += 1) uv.setXY(k, (achse === "z" ? pos.getZ(k) : pos.getX(k)) / wiederholen, pos.getY(k) / H);
      formen.push(g);
    }
  }
  return formen;
}

/** Matcap-Bild: eine Kugel mit Licht von oben links und einem Glanzpunkt (die Kugeln brauchen so keine Lampe). */
function matcapBild() {
  return leinwand(128, 128, (x) => {
    const g = x.createRadialGradient(46, 40, 4, 64, 64, 64);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.12, "#f4f4f4");
    g.addColorStop(0.55, "#b8b8b8");
    g.addColorStop(0.9, "#5a5a5a");
    g.addColorStop(1, "#2a2a2a");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  });
}

/** Kugelbild (Breite × Höhe = Rundum × von oben nach unten): Grundfarbe, bei 9 und 10 nur ein Streifen, vorn und hinten die Zahl. */
function kugelBild(nr) {
  return leinwand(128, 64, (x, b, h) => {
    const f = KUGEL_FARBEN[nr];
    const streifen = nr >= 9;
    x.fillStyle = streifen ? "#f6f2e6" : f;
    x.fillRect(0, 0, b, h);
    if (streifen) {
      x.fillStyle = f;
      x.fillRect(0, h * 0.3, b, h * 0.4);
    }
    if (nr === 0) {
      x.fillStyle = "#d42a2a";
      for (const u of [0.25, 0.75]) {
        x.beginPath();
        x.arc(b * u, h / 2, 3, 0, Math.PI * 2);
        x.fill();
      }
      return;
    }
    for (const u of [0.25, 0.75]) {
      x.fillStyle = "#fbf8f0";
      x.beginPath();
      x.ellipse(b * u, h / 2, 9, 13, 0, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = "#141418";
      x.font = "bold 15px sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(String(nr), b * u, h / 2 + 1);
    }
  });
}

/** Fell (Mantel, Mütze, Felle auf den Bänken): kurze helle und dunkle Striche auf der Grundfarbe. */
function fellBild(farbe, seed) {
  return leinwand(128, 128, (x, b, h) => {
    x.fillStyle = farbe;
    x.fillRect(0, 0, b, h);
    const r = zufall(seed);
    for (let i = 0; i < 700; i += 1) {
      const px = r() * b;
      const py = r() * h;
      x.strokeStyle = r() < 0.5 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.18)";
      x.lineWidth = 1 + r();
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + (r() - 0.5) * 4, py + 4 + r() * 5);
      x.stroke();
    }
  });
}

/**
 * Pelzmantel und Fellmütze für eine Figur (Eisbar): Mantel als Schale auf dem Rumpf (über allen Jacken: 0,075), Ärmel
 * als Schläuche auf den Armen (wie die Kleidung, partyKleidung.js — jedes Bild nach av.update nachziehen), Kragen aus
 * hellem Fell, Mütze mit Ohrenklappen. → { setze(), dispose(), av }
 */
function baueFell(av, nr) {
  const geos = [];
  const mats = [];
  const dinge = [];
  const tex = fellBild(FELL_FARBEN[nr % FELL_FARBEN.length], 7 + nr);
  const fell = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, emissive: FELL_FARBEN[nr % FELL_FARBEN.length], emissiveIntensity: 0.28 });
  const kragenTex = fellBild("#f1ece2", 3);
  const kragenM = new THREE.MeshStandardMaterial({ map: kragenTex, roughness: 1, emissive: "#8a857c", emissiveIntensity: 0.35 });
  mats.push(fell, kragenM);
  const teil = (geo, m, eltern, x = 0, y = 0, z = 0) => {
    geos.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = false;
    eltern.add(o);
    dinge.push(o);
    return o;
  };
  if (av.rumpf) {
    teil(rumpfSchale({ dick: 0.075, oben: 0.39, unten: -0.44 }), fell, av.rumpf);
    teil(new THREE.TorusGeometry(0.34, 0.08, 8, 28), kragenM, av.rumpf, 0, 0.38, 0).rotation.x = Math.PI / 2;
    // Knebelknöpfe vorn
    const knopf = new THREE.MeshStandardMaterial({ color: "#3a2416", roughness: 0.6 });
    mats.push(knopf);
    for (const y of [0.18, 0.02, -0.14]) teil(new THREE.CapsuleGeometry(0.018, 0.07, 4, 8), knopf, av.rumpf, 0, y, 0.42 + 0.075 + 0.02).rotation.z = Math.PI / 2;
  }
  const aermel = [];
  if (av.innen) {
    for (const seite of [0, 1]) {
      const s = gliedStueck(av, { seite, ab: 0, bis: 0.78, dick: 1.9, material: fell });
      av.innen.add(s.mesh);
      geos.push(s.mesh.geometry);
      dinge.push(s.mesh);
      aermel.push(s);
    }
  }
  if (av.kopf) {
    const m = new THREE.Group();
    m.position.set(0, 0.27, -0.02);
    av.kopf.add(m);
    dinge.push(m);
    teil(new THREE.CylinderGeometry(0.36, 0.41, 0.26, 24), fell, m, 0, 0.11, 0);
    teil(new THREE.TorusGeometry(0.41, 0.085, 8, 30), kragenM, m, 0, 0, 0).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) {
      const klappe = teil(new THREE.CapsuleGeometry(0.1, 0.22, 4, 10), fell, m, s * 0.42, -0.2, -0.04);
      klappe.scale.set(0.55, 1, 1.25);
    }
  }
  return {
    av,
    setze() {
      for (const s of aermel) s.setze();
    },
    dispose() {
      for (const d of dinge) d.removeFromParent();
      for (const g of geos) g.dispose();
      for (const x of mats) x.dispose();
      tex.dispose();
      kragenTex.dispose();
    },
  };
}
/**
 * @param {{ root: THREE.Group, low: boolean }} o
 * → { rechtecke, kreise (ohne Blob-Radius), ziele, billard, eis, figur, keeper, update, tuerOffen, licht, dispose }
 */
export function baueAnbau({ root, low }) {
  const weg = [];
  const aussenG = new THREE.Group();
  const flurG = new THREE.Group();
  const billardG = new THREE.Group();
  const eisG = new THREE.Group();
  const tuerG = new THREE.Group();
  for (const g of [aussenG, flurG, billardG, eisG, tuerG]) root.add(g);
  const leuchtM = []; // { m, farbe } — alles, was selbst leuchtet (licht() dimmt es)
  const basis = (farbe, mehr = {}) => {
    const m = new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false, ...mehr });
    weg.push(m);
    leuchtM.push({ m, farbe: m.color.clone() });
    return m;
  };
  const std = (farbe, mehr = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.85, ...mehr });
    weg.push(m);
    return m;
  };
  const tex = (...a) => {
    const t = leinwand(...a);
    weg.push(t);
    return t;
  };
  const teil = (geo, m, eltern, x = 0, y = 0, z = 0) => {
    weg.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = false;
    o.receiveShadow = false;
    eltern.add(o);
    return o;
  };
  const kasten = (w, h, d, m, eltern, x, y, z) => teil(new THREE.BoxGeometry(w, h, d), m, eltern, x, y, z);
  const zyl = (r0, r1, h, m, eltern, x, y, z, seg = 14) => teil(new THREE.CylinderGeometry(r0, r1, h, seg), m, eltern, x, y, z);
  const formen = (liste, m, eltern) => liste.forEach((g) => teil(g, m, eltern));
  const rechtecke = [];
  const kreise = [];
  const beweglich = new Set(); // was sich bewegt oder neu gemalt wird: nicht verschmelzen
  const zielMat = new THREE.MeshBasicMaterial({ visible: false });
  weg.push(zielMat);
  const schild = (text, farbe, breite, eltern, x, y, z, drehY) => {
    const s = schrift(text, farbe, breite);
    s.mesh.rotation.y = drehY;
    s.mesh.position.set(x, y, z);
    eltern.add(s.mesh);
    beweglich.add(s.mesh);
    weg.push(s.mesh.geometry, s.mat, s.tex);
    leuchtM.push({ m: s.mat, farbe: s.mat.color.clone() });
    return s.mesh;
  };

  // ── Außen: die Schale aus Putz. Zwei Baukörper: hinten der flache (Flur, Billardzimmer und das freie Grundstück
  // dazwischen), vorn die höhere Halle der Eisbar; der Flur läuft an der Hauswand unter beiden durch. Die Westwand des
  // Flurs ist die Außenschale des Saals (scene/aussen3d.js). Jede Wand endet an der Innenseite der nächsten. ──
  const putz = std("#3b3946", { emissive: "#3b3946", emissiveIntensity: 0.42 });
  const FX0 = FLUR.x0;
  const FX1 = FLUR.x1;
  const WX = FLUR_WAND;
  const Z0 = ANBAU.z0;
  const Z1 = ANBAU.z1;
  const HN = ER.z0 - W; // Außenseite der Hallenwand zum flachen Baukörper hin (z −3,12)
  // flacher Baukörper: Rückwand und Dach. Seine Ostwand ist seit Runde 61 die Westwand der Eishalle (so hoch wie sie,
  // von der Rückwand bis zur Rückwand der Bar); Rückwand und Dach enden an ihr bzw. stecken 3 cm in ihr.
  kasten(BR.x1 - FX0, H, W, putz, aussenG, (FX0 + BR.x1) / 2, H / 2, Z0 - W / 2);
  kasten(W, HE, HN - (Z0 - W), putz, aussenG, BR.x1 + W / 2, HE / 2, (Z0 - W + HN) / 2);
  kasten(BR.x1 + 0.03 - (FX0 - 0.05), 0.14, HN - (Z0 - W - 0.05), putz, aussenG, (FX0 - 0.05 + BR.x1 + 0.03) / 2, H + 0.07, (Z0 - W - 0.05 + HN) / 2);
  // Wand zwischen Billardzimmer und dem freien Grundstück
  kasten(BR.x1 - BR.x0, H, W, putz, aussenG, (BR.x0 + BR.x1) / 2, H / 2, BR.z1 + W / 2);
  // Flur vorn: Stirnwand und Dach (ab der Halle; dahinter deckt ihn das Dach des flachen Baukörpers)
  kasten(FX1 - FX0, H, W, putz, aussenG, (FX0 + FX1) / 2, H / 2, Z1 + W / 2);
  kasten(FX1 - (FX0 - 0.05), 0.14, Z1 + W + 0.05 - HN, putz, aussenG, (FX0 - 0.05 + FX1) / 2, H + 0.07, (HN + Z1 + W + 0.05) / 2);
  // Eisbar (ein L): Rückwand der Bar bis an die Hallenwand, Rückwand der Halle, Vorderwand über die ganze Breite,
  // Ostwand über die ganze Tiefe; das Dach ist EIN Stück in L-Form (zwei Platten lägen an der Naht in einer Ebene)
  kasten(EH.x0 - FX1, HE, W, putz, aussenG, (FX1 + EH.x0) / 2, HE / 2, ER.z0 - W / 2);
  kasten(EH.x1 + W - EH.x0, HE, W, putz, aussenG, (EH.x0 + EH.x1 + W) / 2, HE / 2, Z0 - W / 2);
  kasten(ER.x1 + W - FX1, HE, W, putz, aussenG, (FX1 + ER.x1 + W) / 2, HE / 2, ER.z1 + W / 2);
  kasten(W, HE, ER.z1 - Z0, putz, aussenG, ER.x1 + W / 2, HE / 2, (Z0 + ER.z1) / 2);
  {
    const u = 0.05; // Überstand
    const ecken = [[FX1 - u, HN - u], [BR.x1 - u, HN - u], [BR.x1 - u, Z0 - W - u], [EH.x1 + W + u, Z0 - W - u], [EH.x1 + W + u, ER.z1 + W + u], [FX1 - u, ER.z1 + W + u]];
    for (const g of ausziehen(new THREE.Shape(ecken.map(([x, z]) => new THREE.Vector2(x, z))), HE + 0.14, 0.14)) teil(g, putz, aussenG);
  }
  // Wand zwischen Flur und Räumen (x 22,71 … 22,83) in Stücken um die beiden Türen; neben der Halle so hoch wie sie
  const wandStueck = (za, zb, y0, y1) => kasten(W, y1 - y0, zb - za, putz, aussenG, WX, (y0 + y1) / 2, (za + zb) / 2);
  wandStueck(Z0, TUER_BILLARD.z0, 0, H);
  wandStueck(TUER_BILLARD.z0, TUER_BILLARD.z1, TUER_H, H);
  wandStueck(TUER_BILLARD.z1, HN, 0, H);
  wandStueck(HN, TUER_EIS.z0, 0, HE);
  wandStueck(TUER_EIS.z0, TUER_EIS.z1, TUER_H, HE);
  wandStueck(TUER_EIS.z1, Z1, 0, HE);

  // ── Schiebetüren: Zarge durch die Wand (steht beidseits 1 cm vor), Blatt davor, Lichtband um die Öffnung ──
  const zargeM = std("#1d1c24", { metalness: 0.5, roughness: 0.4, emissive: "#1d1c24", emissiveIntensity: 0.4 });
  /**
   * xa … xb: so weit reicht die Zarge durch die Wand; blattX: Mitte des Blatts (auf der Seite, von der man kommt);
   * bandX: Mitte des Lichtbands (an der Wand, hinter dem Blatt); t: { z0, z1 }; nach: Seite, zu der das Blatt und das
   * Bullauge zeigen (−1: nach −x). → das Blatt (fährt nach −z auf)
   */
  function schiebetuer(eltern, xa, xb, blattX, bandX, t, blattM, bandM, nach) {
    const tb = t.z1 - t.z0;
    const tz = (t.z0 + t.z1) / 2;
    const zl = xb - xa;
    const zm = (xa + xb) / 2;
    kasten(zl, 0.04, tb, zargeM, eltern, zm, TUER_H - 0.02, tz);
    // (die Pfosten enden unter dem Sturz der Zarge: 4 cm kürzer, damit oben nichts ineinandersteckt)
    for (const z of [t.z0 + 0.02, t.z1 - 0.02]) kasten(zl, TUER_H - 0.04, 0.04, zargeM, eltern, zm, (TUER_H - 0.04) / 2, z);
    const blatt = kasten(0.06, TUER_H, tb + 0.1, blattM, eltern, blattX, TUER_H / 2, tz);
    beweglich.add(blatt);
    const auge = teil(new THREE.CircleGeometry(0.2, 24), basis("#bfe9f5"), blatt, nach * 0.036, 0.45, 0);
    auge.rotation.y = nach * (Math.PI / 2);
    // Lichtband: oben quer, an den Seiten bis unter das obere Stück (nichts überlappt)
    kasten(0.02, 0.06, tb + 0.32, bandM, eltern, bandX, TUER_H + 0.07, tz);
    for (const z of [t.z0 - 0.13, t.z1 + 0.13]) kasten(0.02, TUER_H + 0.04, 0.06, bandM, eltern, bandX, (TUER_H + 0.04) / 2, z);
    return { blatt, tz, tb };
  }
  // Tür in der Saalwand (Blatt auf der Saalseite), Schild darüber
  const eisBlattM = std("#1b4a5a", { roughness: 0.45, metalness: 0.25, emissive: "#1b5568", emissiveIntensity: 0.75 });
  const eisBandM = basis("#7fe3f0");
  const saalTuer = schiebetuer(tuerG, 19.99, FX0 + 0.005, 19.92, 19.975, TUER_ANBAU, eisBlattM, eisBandM, -1);
  schild("BILLARD · EISBAR", "#9fe6ff", 2.7, tuerG, 19.95, 2.95, TZ, -Math.PI / 2);
  rechtecke.push(
    { x0: 19.97, x1: FX0 + 0.05, z0: TUER_ANBAU.z0 - 0.3, z1: TUER_ANBAU.z0 + 0.04 },
    { x0: 19.97, x1: FX0 + 0.05, z0: TUER_ANBAU.z1 - 0.04, z1: TUER_ANBAU.z1 + 0.3 },
  );
  // Türen vom Flur in die Räume (Blatt auf der Flurseite, 2 cm vor der Wandfläche)
  const billardBlattM = std("#1f4a33", { roughness: 0.5, metalness: 0.2, emissive: "#1f5a3a", emissiveIntensity: 0.75 });
  const billardBandM = basis("#d9b23a");
  const billardTuer = schiebetuer(flurG, WX - W / 2 - 0.01, WX + W / 2 + 0.01, FX1 - 0.05, FX1 - 0.005, TUER_BILLARD, billardBlattM, billardBandM, -1);
  const eisTuer = schiebetuer(flurG, WX - W / 2 - 0.01, WX + W / 2 + 0.01, FX1 - 0.05, FX1 - 0.005, TUER_EIS, eisBlattM, eisBandM, -1);
  schild("BILLARD", "#f0d98a", 1.7, flurG, FX1 - 0.03, 2.9, billardTuer.tz, -Math.PI / 2);
  schild("EISBAR", "#9fe6ff", 1.5, flurG, FX1 - 0.03, 2.9, eisTuer.tz, -Math.PI / 2);

  // ── Flur: dunkle Wände mit halbhoher Vertäfelung, ein Läufer, Deckenleuchten ──
  const flurWand = tex(256, 512, (x, b, h) => {
    const unten = h * (1 - 1.05 / H);
    x.fillStyle = "#2a2c3a";
    x.fillRect(0, 0, b, unten);
    const r = zufall(61);
    for (let i = 0; i < 1400; i += 1) {
      x.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.06)";
      x.fillRect(r() * b, r() * unten, 2, 2);
    }
    x.fillStyle = "#1a1b24";
    x.fillRect(0, unten, b, h - unten);
    for (let i = 0; i < b; i += 64) {
      x.fillStyle = "rgba(255,255,255,0.04)";
      x.fillRect(i + 8, unten + 18, 48, h - unten - 36);
      x.fillStyle = "#101118";
      x.fillRect(i, unten, 2, h - unten);
    }
    x.fillStyle = "#b8913a";
    x.fillRect(0, unten - 6, b, 6);
  });
  flurWand.wrapS = THREE.RepeatWrapping;
  const flurWandM = basis("#b4b0aa", { map: flurWand });
  const loch = (t) => ({ a0: t.z0, a1: t.z1, y0: 0, y1: TUER_H });
  formen(wandFormen({ achse: "z", fest: FX0 + 0.01, nach: 1, a0: Z0, a1: Z1, loecher: [loch(TUER_ANBAU)], wiederholen: 2 }), flurWandM, flurG);
  formen(wandFormen({ achse: "z", fest: FX1 - 0.01, nach: -1, a0: Z0, a1: Z1, loecher: [loch(TUER_BILLARD), loch(TUER_EIS)], wiederholen: 2 }), flurWandM, flurG);
  formen(wandFormen({ achse: "x", fest: Z0 + 0.01, nach: 1, a0: FX0, a1: FX1, wiederholen: 2 }), flurWandM, flurG);
  formen(wandFormen({ achse: "x", fest: Z1 - 0.01, nach: -1, a0: FX0, a1: FX1, wiederholen: 2 }), flurWandM, flurG);
  const laeufer = tex(128, 256, (x, b, h) => {
    // dunkler Estrich, in der Mitte ein roter Läufer mit zwei hellen Randstreifen
    x.fillStyle = "#24242c";
    x.fillRect(0, 0, b, h);
    x.fillStyle = "#6a1c22";
    x.fillRect(b * 0.17, 0, b * 0.66, h);
    x.fillStyle = "#c9a45a";
    x.fillRect(b * 0.21, 0, 3, h);
    x.fillRect(b * 0.79 - 3, 0, 3, h);
    const r = zufall(71);
    for (let i = 0; i < 900; i += 1) {
      x.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.08)";
      x.fillRect(b * 0.17 + r() * b * 0.66, r() * h, 2, 2);
    }
  });
  laeufer.wrapT = THREE.RepeatWrapping;
  laeufer.repeat.set(1, (Z1 - Z0) / 4);
  const flurBoden = teil(new THREE.PlaneGeometry(FX1 - FX0, Z1 - Z0), basis("#b0aaa2", { map: laeufer }), flurG, (FX0 + FX1) / 2, 0.006, (Z0 + Z1) / 2);
  flurBoden.rotation.x = -Math.PI / 2;
  const flurDecke = teil(new THREE.PlaneGeometry(FX1 - FX0, Z1 - Z0), basis("#121218"), flurG, (FX0 + FX1) / 2, H - 0.01, (Z0 + Z1) / 2);
  flurDecke.rotation.x = Math.PI / 2;
  // Deckenleuchten: runde Scheiben 2 cm unter der Decke, alle 2,6 m
  const leuchteM = basis("#ffe9c0");
  for (let z = Z0 + 1.5; z < Z1 - 0.8; z += 2.6) {
    const l = teil(new THREE.CircleGeometry(0.2, 20), leuchteM, flurG, (FX0 + FX1) / 2, H - 0.03, z);
    l.rotation.x = Math.PI / 2;
  }
  // Garderobe mit Pelzmänteln im Flur neben der Tür zur Eisbar (angezogen wird der eigene drinnen)
  const messingM = basis("#b8913a");
  const garderobe = { z0: TUER_EIS.z1 + 0.55, z1: TUER_EIS.z1 + 2.25, x: FX1 - 0.3 };
  zyl(0.025, 0.025, garderobe.z1 - garderobe.z0, messingM, flurG, garderobe.x, 2.25, (garderobe.z0 + garderobe.z1) / 2, 8).rotation.x = Math.PI / 2;
  for (const z of [garderobe.z0, garderobe.z1]) zyl(0.03, 0.03, 2.25, messingM, flurG, garderobe.x, 1.125 + 0.006, z, 8);
  const fellM = [0, 1, 3].map((i) => {
    const t = fellBild(FELL_FARBEN[i], 20 + i);
    weg.push(t);
    return basis("#ffffff", { map: t });
  });
  [0, 1, 2].forEach((i) => {
    const mantel = teil(new THREE.CapsuleGeometry(0.26, 0.95, 4, 12), fellM[i], flurG, garderobe.x, 1.6, garderobe.z0 + 0.35 + i * 0.5);
    mantel.scale.set(0.45, 1, 1);
  });
  rechtecke.push({ x0: garderobe.x - 0.22, x1: FX1, z0: garderobe.z0 - 0.05, z1: garderobe.z1 + 0.05 });

  // ── Billardzimmer ──
  const holz = tex(256, 512, (x, b, h) => {
    // oben Tapete (dunkles Grün mit Streifen), unten Holzvertäfelung bis 1,1 m, dazwischen eine Leiste
    const unten = h * (1 - 1.1 / H);
    x.fillStyle = "#1c3528";
    x.fillRect(0, 0, b, unten);
    for (let i = 0; i < b; i += 32) {
      x.fillStyle = "rgba(255, 236, 190, 0.05)";
      x.fillRect(i + 10, 0, 6, unten);
    }
    x.fillStyle = "#3a2416";
    x.fillRect(0, unten, b, h - unten);
    for (let i = 0; i < b; i += 64) {
      x.fillStyle = "#2a190e";
      x.fillRect(i, unten, 3, h - unten);
      x.fillStyle = "rgba(255,220,170,0.06)";
      x.fillRect(i + 12, unten + 20, 38, h - unten - 40);
    }
    x.fillStyle = "#24150b";
    x.fillRect(0, unten - 10, b, 14);
  });
  holz.wrapS = THREE.RepeatWrapping;
  const holzM = basis("#b9b0a2", { map: holz });
  const bmx = (BR.x0 + BR.x1) / 2;
  const bmz = (BR.z0 + BR.z1) / 2;
  formen(wandFormen({ achse: "z", fest: BR.x0 + 0.01, nach: 1, a0: BR.z0, a1: BR.z1, loecher: [loch(TUER_BILLARD)], wiederholen: 2 }), holzM, billardG);
  formen(wandFormen({ achse: "z", fest: BR.x1 - 0.01, nach: -1, a0: BR.z0, a1: BR.z1, wiederholen: 2 }), holzM, billardG);
  formen(wandFormen({ achse: "x", fest: BR.z0 + 0.01, nach: 1, a0: BR.x0, a1: BR.x1, wiederholen: 2 }), holzM, billardG);
  formen(wandFormen({ achse: "x", fest: BR.z1 - 0.01, nach: -1, a0: BR.x0, a1: BR.x1, wiederholen: 2 }), holzM, billardG);
  const dielen = tex(256, 256, (x, b, h) => {
    x.fillStyle = "#2c1a10";
    x.fillRect(0, 0, b, h);
    const r = zufall(11);
    for (let i = 0; i < 8; i += 1) {
      x.fillStyle = `rgb(${52 + r() * 14}, ${32 + r() * 9}, ${20 + r() * 6})`;
      x.fillRect(0, i * 32 + 1, b, 30);
      x.fillStyle = "rgba(0,0,0,0.4)";
      x.fillRect(((i * 97) % b) | 0, i * 32, 2, 32);
    }
  });
  dielen.wrapS = dielen.wrapT = THREE.RepeatWrapping;
  dielen.repeat.set((BR.x1 - BR.x0) / 2.2, (BR.z1 - BR.z0) / 2.2);
  const bodenB = teil(new THREE.PlaneGeometry(BR.x1 - BR.x0, BR.z1 - BR.z0), basis("#a8a096", { map: dielen }), billardG, bmx, 0.006, bmz);
  bodenB.rotation.x = -Math.PI / 2;
  const deckeB = teil(new THREE.PlaneGeometry(BR.x1 - BR.x0, BR.z1 - BR.z0), basis("#14100e"), billardG, bmx, H - 0.01, bmz);
  deckeB.rotation.x = Math.PI / 2;
  // Bank an der Ostwand: Sockel, darauf das Polster (schmaler und kürzer als der Sockel), darüber die Lehne an der Wand
  const lederM = basis("#5a1c18");
  const dunkelHolz = basis("#2a1a10");
  kasten(0.6, 0.42, 4.2, dunkelHolz, billardG, BR.x1 - 0.33, 0.21 + 0.006, BILLARD_ORT.z);
  kasten(0.54, 0.1, 4.1, lederM, billardG, BR.x1 - 0.33, 0.47 + 0.004, BILLARD_ORT.z);
  kasten(0.1, 0.6, 4.1, lederM, billardG, BR.x1 - 0.07, 0.9, BILLARD_ORT.z);
  rechtecke.push({ x0: BR.x1 - 0.63, x1: BR.x1, z0: BILLARD_ORT.z - 2.1, z1: BILLARD_ORT.z + 2.1, sprung: 0.52 });
  // Queue-Ständer an der Rückwand: ein Brett 1 cm vor der Wandfläche, die Queues lehnen davor
  const staender = { x: BR.x0 + 2.0, z: BR.z0 };
  kasten(1.3, 1.7, 0.04, dunkelHolz, billardG, staender.x, 1.25, staender.z + 0.04);
  const queueM = basis("#c9a46c");
  for (let i = 0; i < 5; i += 1) {
    const q = zyl(0.014, 0.022, 1.55, queueM, billardG, staender.x - 0.5 + i * 0.25, 0.85, staender.z + 0.15, 8);
    q.rotation.x = -0.08;
  }

  // Tafel an der Rückwand: wer spielt, Punkte, wer dran ist (neu gemalt, wenn sich der Stand ändert)
  const tafelBild = document.createElement("canvas");
  tafelBild.width = 512;
  tafelBild.height = 256;
  const tafelTex = new THREE.CanvasTexture(tafelBild);
  tafelTex.colorSpace = THREE.SRGBColorSpace;
  weg.push(tafelTex);
  // (Rahmen: Kasten, dessen Rückseite in der Wand steckt; das Bild 5 mm vor seiner Vorderseite und kleiner als er)
  kasten(2.0, 1.05, 0.04, dunkelHolz, billardG, BILLARD_ORT.x, 2.05, BR.z0 + 0.015);
  const tafel = teil(new THREE.PlaneGeometry(1.9, 0.95), basis("#ffffff", { map: tafelTex }), billardG, BILLARD_ORT.x, 2.05, BR.z0 + 0.04);
  beweglich.add(tafel);
  let tafelKey = "";
  function maleTafel(st) {
    const key = st ? JSON.stringify([st.namen, st.punkte, st.dran, st.sieger, st.plaetze]) : "-";
    if (key === tafelKey) return;
    tafelKey = key;
    const x = tafelBild.getContext("2d");
    x.fillStyle = "#16241c";
    x.fillRect(0, 0, 512, 256);
    x.fillStyle = "#f2e9d6";
    x.textAlign = "center";
    x.font = "900 40px Rubik, 'Arial Black', sans-serif";
    x.fillText("BILLARD", 256, 52);
    x.font = "700 30px Rubik, Arial, sans-serif";
    const namen = st ? st.namen.map((n, i) => n || (st.plaetze[i] === null ? "frei" : "?")) : ["frei", "frei"];
    const punkte = st ? st.punkte : [0, 0];
    for (const i of [0, 1]) {
      const y = 116 + i * 58;
      const dran = st && st.sieger === null && st.dran === i && st.plaetze[i] !== null;
      x.fillStyle = dran ? "#ffd23f" : "#f2e9d6";
      x.textAlign = "left";
      x.fillText(`${dran ? "▸ " : ""}${namen[i].slice(0, 16)}`, 40, y);
      x.textAlign = "right";
      x.fillText(String(punkte[i]), 472, y);
    }
    x.textAlign = "center";
    x.font = "600 24px Rubik, Arial, sans-serif";
    x.fillStyle = "#9fe6ff";
    const rest = st ? st.k.filter((q, i) => i > 0 && !q.drin).length : 10;
    x.fillText(st && st.sieger !== null ? (st.sieger === -1 ? "Unentschieden" : `${namen[st.sieger]} gewinnt`) : `${rest} Kugeln auf dem Tisch`, 256, 236);
    tafelTex.needsUpdate = true;
  }
  maleTafel(null);

  // ── Billardtisch (Tischmaß: ../billard.js TISCH; x längs, z = y des Tischmaßes) ──
  // Aufbau von oben nach unten, nichts in derselben Ebene:
  //   Rahmen  — EIN Stück Holz, Oberkante 1,2 cm über den Banden, mit einem Loch: Spielfläche samt Banden, an den
  //             sechs Taschen in Bögen ins Holz ausgebuchtet. Geht als Zarge 34 cm nach unten (das ist der Korpus).
  //   Banden  — sechs Keile zwischen den Taschen, an den Enden schräg; stecken hinten 3 mm im Rahmen und unten 4 mm
  //             unter dem Tuch.
  //   Tuch    — EIN Stück im Loch des Rahmens, an den Taschen ausgeschnitten.
  //   Taschen — schwarze Röhren unter den Ausschnitten (nur von innen zu sehen) mit schwarzem Boden.
  //   Boden   — eine Platte, die 1 cm in der Zarge steckt; die Beine stecken 2 mm in ihr.
  const tischG = new THREE.Group();
  tischG.position.set(BILLARD_ORT.x, 0, BILLARD_ORT.z);
  billardG.add(tischG);
  const { l: L, b: B, r: KR, rahmen: RA, hoch: HO } = TISCH;
  const BH = 0.045; // so hoch ragen die Banden über das Tuch
  const BD = 0.05; // so breit sind sie
  const RB = RA - BD; // Holz außen um die Banden
  const TA = L + BD; // halbes Loch im Rahmen (ohne die Taschen)
  const TBb = B + BD;
  const OBEN = HO + BH + 0.012; // Oberkante des Rahmens
  const ZARGE = 0.34;
  const UNTEN = OBEN - ZARGE;
  const filz = tex(512, 256, (x, b, h) => {
    // grünes Tuch, in der Mitte heller (dort scheint die Lampe hin), leicht gesprenkelt
    const g = x.createRadialGradient(b / 2, h / 2, 10, b / 2, h / 2, b * 0.62);
    g.addColorStop(0, "#2fa862");
    g.addColorStop(0.55, "#1f8a4c");
    g.addColorStop(1, "#14603a");
    x.fillStyle = g;
    x.fillRect(0, 0, b, h);
    const r = zufall(5);
    for (let i = 0; i < 2500; i += 1) {
      x.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.05)";
      x.fillRect(r() * b, r() * h, 1.5, 1.5);
    }
    // Kopfpunkt und Fußpunkt
    x.fillStyle = "rgba(255,255,255,0.5)";
    for (const u of [0.25, 0.75]) {
      x.beginPath();
      x.arc(b * u, h / 2, 2.2, 0, Math.PI * 2);
      x.fill();
    }
  });
  // Rahmen: außen ein Rechteck mit runden Ecken, innen das Loch
  const rahmenForm = new THREE.Shape();
  const ax = TA + RB;
  const az = TBb + RB;
  const rund = 0.07;
  rahmenForm.moveTo(ax - rund, -az);
  rahmenForm.absarc(ax - rund, -az + rund, rund, -Math.PI / 2, 0, false);
  rahmenForm.absarc(ax - rund, az - rund, rund, 0, Math.PI / 2, false);
  rahmenForm.absarc(-ax + rund, az - rund, rund, Math.PI / 2, Math.PI, false);
  rahmenForm.absarc(-ax + rund, -az + rund, rund, Math.PI, Math.PI * 1.5, false);
  rahmenForm.closePath();
  rahmenForm.holes.push(new THREE.Path(umriss(TA, TBb, LOCH, true)));
  const maserung = tex(256, 256, (x, b, h) => {
    x.fillStyle = "#6a3c1e";
    x.fillRect(0, 0, b, h);
    const r = zufall(17);
    for (let i = 0; i < 90; i += 1) {
      x.strokeStyle = r() < 0.5 ? "rgba(255,210,150,0.10)" : "rgba(40,15,0,0.22)";
      x.lineWidth = 1 + r() * 2;
      const y = r() * h;
      x.beginPath();
      x.moveTo(0, y);
      x.bezierCurveTo(b * 0.3, y + (r() - 0.5) * 10, b * 0.7, y + (r() - 0.5) * 10, b, y + (r() - 0.5) * 6);
      x.stroke();
    }
  });
  maserung.wrapS = maserung.wrapT = THREE.RepeatWrapping;
  maserung.repeat.set(0.7, 3.2);
  const rahmenObenM = basis("#ffffff", { map: maserung });
  const rahmenSeiteM = basis("#3d2110");
  const [rahmenOben, rahmenSeite] = ausziehen(rahmenForm, OBEN, ZARGE);
  teil(rahmenOben, rahmenObenM, tischG);
  teil(rahmenSeite, rahmenSeiteM, tischG);
  // Tuch: das Loch ohne die Taschen, als eine Fläche; das Bild liegt über der ganzen Spielfläche
  const tuchGeo = new THREE.ShapeGeometry(new THREE.Shape(umriss(TA, TBb, LOCH, false)), 8);
  tuchGeo.rotateX(Math.PI / 2);
  {
    // (um x gedreht zeigt die Fläche nach unten: Reihenfolge der Ecken und Flächenrichtung umdrehen)
    const idx = tuchGeo.index.array;
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    const pos = tuchGeo.attributes.position;
    const uv = tuchGeo.attributes.uv;
    const nor = tuchGeo.attributes.normal;
    for (let i = 0; i < pos.count; i += 1) {
      uv.setXY(i, (pos.getX(i) + TA) / (2 * TA), (pos.getZ(i) + TBb) / (2 * TBb));
      nor.setXYZ(i, 0, 1, 0);
    }
  }
  teil(tuchGeo, basis("#ffffff", { map: filz }), tischG, 0, HO, 0);
  // Banden: sechs Keile (oben heller, an den Seiten dunkler — sonst sähe man ihre Kante nicht)
  const bandeObenM = basis("#1d7a45");
  const bandeSeiteM = basis("#115231");
  const keil = (punkte) => {
    const [oben, seite] = ausziehen(new THREE.Shape(punkte.map(([x, y]) => new THREE.Vector2(x, y))), HO + BH, BH + 0.004);
    teil(oben, bandeObenM, tischG);
    teil(seite, bandeSeiteM, tischG);
  };
  const HINTEN = 0.003; // so tief stecken die Banden im Rahmen
  for (const s of [-1, 1]) {
    // lange Seite: je ein Keil links und rechts der Mitteltasche
    for (const t of [-1, 1]) keil([[t * 0.095, s * (TBb + HINTEN)], [t * (L - 0.09), s * (TBb + HINTEN)], [t * (L - 0.135), s * B], [t * 0.14, s * B]]);
    // kurze Seite
    keil([[s * (TA + HINTEN), -(B - 0.09)], [s * (TA + HINTEN), B - 0.09], [s * L, B - 0.135], [s * L, -(B - 0.135)]]);
  }
  // Taschen: schwarze Röhre (von innen zu sehen) vom Tuch bis zur Bodenplatte, darin ein schwarzer Boden
  const taschenM = basis("#060608", { side: THREE.BackSide });
  const taschenBodenM = basis("#060608");
  for (const t of LOCH) {
    const hh = HO - 0.003 - (UNTEN + 0.031);
    teil(new THREE.CylinderGeometry(t.r - 0.002, t.r - 0.002, hh, 20, 1, true), taschenM, tischG, t.x, UNTEN + 0.031 + hh / 2, t.y);
    const bd = teil(new THREE.CircleGeometry(t.r - 0.003, 20), taschenBodenM, tischG, t.x, UNTEN + 0.034, t.y);
    bd.rotation.x = -Math.PI / 2;
  }
  // Bodenplatte (steckt ringsum in der Zarge) und Beine
  kasten(2 * (TA + 0.09), 0.02, 2 * (TBb + 0.09), rahmenSeiteM, tischG, 0, UNTEN + 0.02, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kasten(0.2, UNTEN + 0.012, 0.2, dunkelHolz, tischG, sx * (L - 0.15), (UNTEN + 0.012) / 2, sz * (B - 0.12));
  // Rauten auf dem Holz (je Seite): 1 mm im Rahmen, 5 mm darüber
  const perlM = basis("#efe6cf");
  for (const s of [-1, 1]) {
    for (let i = 1; i < 8; i += 1) if (i !== 4) kasten(0.03, 0.006, 0.03, perlM, tischG, -L + (i * L) / 4, OBEN + 0.002, s * (TBb + RB / 2 + 0.01));
    for (let i = 1; i < 4; i += 1) kasten(0.03, 0.006, 0.03, perlM, tischG, s * (TA + RB / 2 + 0.01), OBEN + 0.002, -B + (i * B) / 2);
  }
  rechtecke.push({ x0: BILLARD_ORT.x - L - RA, x1: BILLARD_ORT.x + L + RA, z0: BILLARD_ORT.z - B - RA, z1: BILLARD_ORT.z + B + RA });
  const tischZiel = kasten(2 * (L + RA) + 0.4, 1.6, 2 * (B + RA) + 0.4, zielMat, tischG, 0, 0.8, 0);
  // Lampe über dem Tisch: grüner Schirm, 4 mm darunter eine leuchtende Fläche (kleiner als er); zwei Stangen zur Decke
  const LY = 2.78;
  kasten(2.5, 0.16, 0.56, basis("#1a4a2c"), tischG, 0, LY + 0.08, 0);
  const lampeUnten = teil(new THREE.PlaneGeometry(2.36, 0.44), basis("#fff1c8"), tischG, 0, LY - 0.004, 0);
  lampeUnten.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) zyl(0.015, 0.015, H - LY - 0.15, messingM, tischG, s * 0.9, (H + LY + 0.15) / 2, 0, 6);

  // Kugeln, Queue, Ziellinie (bewegt sich — nicht verschmelzen)
  const kugelG = new THREE.Group();
  kugelG.position.copy(tischG.position);
  billardG.add(kugelG);
  const matcap = matcapBild();
  weg.push(matcap);
  const kugelGeo = new THREE.SphereGeometry(KR, 18, 14);
  weg.push(kugelGeo);
  const kugeln = KUGEL_FARBEN.map((_, nr) => {
    const t = kugelBild(nr);
    const m = new THREE.MeshMatcapMaterial({ matcap, map: t });
    weg.push(t, m);
    const o = new THREE.Mesh(kugelGeo, m);
    o.castShadow = false;
    o.rotation.set(0.3 * nr, nr, 0);
    kugelG.add(o);
    return { o, fall: -1 };
  });
  const queue = new THREE.Group();
  kugelG.add(queue);
  // (die Queue liegt entlang +z der Gruppe: Spitze bei z 0, Griff hinten)
  const QL = 1.55;
  const schaft = teil(new THREE.CylinderGeometry(0.011, 0.02, QL * 0.72, 10), basis("#d8b47a"), queue, 0, 0, -QL * 0.36);
  schaft.rotation.x = Math.PI / 2;
  const griff = teil(new THREE.CylinderGeometry(0.02, 0.025, QL * 0.28, 10), basis("#2a1208"), queue, 0, 0, -QL * 0.86);
  griff.rotation.x = Math.PI / 2;
  const spitze = teil(new THREE.CylinderGeometry(0.011, 0.011, 0.02, 10), basis("#3a6cd0"), queue, 0, 0, -0.01);
  spitze.rotation.x = Math.PI / 2;
  queue.visible = false;
  const zielM = basis("#ffffff", { transparent: true, opacity: 0.42, depthWrite: false });
  const zielStrich = teil(new THREE.PlaneGeometry(0.012, 1), zielM, kugelG, 0, HO + 0.004, 0);
  zielStrich.rotation.x = -Math.PI / 2;
  const geist = teil(new THREE.RingGeometry(KR - 0.006, KR, 28), zielM, kugelG, 0, HO + 0.005, 0);
  geist.rotation.x = -Math.PI / 2;
  const folgeStrich = teil(new THREE.PlaneGeometry(0.01, 0.4), zielM, kugelG, 0, HO + 0.004, 0);
  folgeStrich.rotation.x = -Math.PI / 2;
  for (const o of [zielStrich, geist, folgeStrich]) o.visible = false;

  // ── Eisbar: vorn die Bar (Tresen vor der Rückwand), dahinter die Eisfläche (scene/eishockey3d.js) ──
  const eisWand = tex(256, 256, (x, b, h) => {
    // Eisblöcke (60 × 30 cm im Bild 2 × 2 Blöcke breit), hell mit bläulichen Fugen und ein paar Rissen
    x.fillStyle = "#8fc8dc";
    x.fillRect(0, 0, b, h);
    const r = zufall(23);
    for (let reihe = 0; reihe < 8; reihe += 1) {
      for (let s = -1; s < 3; s += 1) {
        const bx = s * 128 + (reihe % 2 ? 64 : 0) + 3;
        const g = x.createLinearGradient(bx, reihe * 32, bx + 122, reihe * 32 + 28);
        const hell = 205 + r() * 30;
        g.addColorStop(0, `rgb(${hell - 20}, ${hell + 10}, 248)`);
        g.addColorStop(1, `rgb(${hell - 50}, ${hell - 8}, 236)`);
        x.fillStyle = g;
        x.fillRect(bx, reihe * 32 + 3, 122, 26);
      }
    }
    x.strokeStyle = "rgba(255,255,255,0.55)";
    x.lineWidth = 1;
    for (let i = 0; i < 14; i += 1) {
      let px = r() * b;
      let py = r() * h;
      x.beginPath();
      x.moveTo(px, py);
      for (let k = 0; k < 4; k += 1) {
        px += (r() - 0.5) * 30;
        py += (r() - 0.3) * 22;
        x.lineTo(px, py);
      }
      x.stroke();
    }
  });
  eisWand.wrapS = THREE.RepeatWrapping;
  const eisWandM = basis("#c8dde6", { map: eisWand });
  // (v = y/H: das Bild deckt die Höhe gut zweimal — Blöcke 30 cm)
  eisWand.repeat.set(1, 2.1);
  eisWand.wrapT = THREE.RepeatWrapping;
  formen(wandFormen({ achse: "z", fest: ER.x0 + 0.01, nach: 1, a0: ER.z0, a1: ER.z1, y1: HE, loecher: [loch(TUER_EIS)], wiederholen: 1.2 }), eisWandM, eisG);
  // (das L: Ostwand über die ganze Tiefe der Halle; Rückwand der Bar bis zur inneren Ecke, dort Westwand der Halle
  // nach hinten — beide Flächen treffen sich genau in der Ecke —, dann die Rückwand der Halle)
  formen(wandFormen({ achse: "z", fest: EH.x1 - 0.01, nach: -1, a0: EH.z0, a1: EH.z1, y1: HE, wiederholen: 1.2 }), eisWandM, eisG);
  formen(wandFormen({ achse: "x", fest: ER.z0 + 0.01, nach: 1, a0: ER.x0, a1: EH.x0 + 0.01, y1: HE, wiederholen: 1.2 }), eisWandM, eisG);
  formen(wandFormen({ achse: "z", fest: EH.x0 + 0.01, nach: 1, a0: EH.z0, a1: ER.z0 + 0.01, y1: HE, wiederholen: 1.2 }), eisWandM, eisG);
  formen(wandFormen({ achse: "x", fest: EH.z0 + 0.01, nach: 1, a0: EH.x0, a1: EH.x1, y1: HE, wiederholen: 1.2 }), eisWandM, eisG);
  formen(wandFormen({ achse: "x", fest: ER.z1 - 0.01, nach: -1, a0: ER.x0, a1: ER.x1, y1: HE, wiederholen: 1.2 }), eisWandM, eisG);
  // Eisfläche mit Banden, Toren, Puck und Tafel; der Reifboden der Bar endet an ihrer Bande (nichts liegt übereinander)
  const eis = baueEisflaeche({ gruppe: eisG, basis, weg });
  rechtecke.push(...eis.rechtecke);
  const BX1 = eis.barBis; // dort beginnt das Eis
  const reif = tex(256, 256, (x, b, h) => {
    x.fillStyle = "#cfe6ee";
    x.fillRect(0, 0, b, h);
    const r = zufall(31);
    for (let i = 0; i < 900; i += 1) {
      x.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.35})`;
      x.beginPath();
      x.arc(r() * b, r() * h, 0.6 + r() * 2.4, 0, Math.PI * 2);
      x.fill();
    }
  });
  reif.wrapS = reif.wrapT = THREE.RepeatWrapping;
  reif.repeat.set((BX1 - ER.x0) / 3, (ER.z1 - ER.z0) / 3);
  const bodenE = teil(new THREE.PlaneGeometry(BX1 - ER.x0, ER.z1 - ER.z0), basis("#b6cbd4", { map: reif }), eisG, (ER.x0 + BX1) / 2, 0.006, (ER.z0 + ER.z1) / 2);
  bodenE.rotation.x = -Math.PI / 2;
  // Decke in zwei Stücken nebeneinander: über der Bar (bis zur Halle) und über der Halle
  const deckeM = basis("#7fa6b6");
  for (const q of [{ x0: ER.x0, x1: EH.x0, z0: ER.z0, z1: ER.z1 }, EH]) teil(new THREE.PlaneGeometry(q.x1 - q.x0, q.z1 - q.z0), deckeM, eisG, (q.x0 + q.x1) / 2, HE - 0.01, (q.z0 + q.z1) / 2).rotation.x = Math.PI / 2;
  // Eiszapfen an der Decke: die Spitze oben steckt 1 cm in der Decke, jeder an eigener Stelle (festes Raster mit Streuung)
  const zapfenM = basis("#e6f7fc");
  const rz = zufall(41);
  for (const [q, nx, nz] of [[{ x0: ER.x0, x1: EH.x0, z0: ER.z0, z1: ER.z1 }, 9, 7], [EH, 10, 17]]) {
    for (let ix = 0; ix < nx; ix += 1) {
      for (let iz = 0; iz < nz; iz += 1) {
        if (rz() < 0.3) continue;
        const zl2 = 0.14 + rz() * 0.3;
        const zx = q.x0 + 0.5 + ((ix + 0.15 + rz() * 0.7) * (q.x1 - q.x0 - 1)) / nx;
        const zz = q.z0 + 0.5 + ((iz + 0.15 + rz() * 0.7) * (q.z1 - q.z0 - 1)) / nz;
        const z = teil(new THREE.ConeGeometry(0.03 + rz() * 0.03, zl2, 6), zapfenM, eisG, zx, HE - zl2 / 2, zz);
        z.rotation.x = Math.PI;
      }
    }
  }
  // Tresen aus Eisblöcken (mit 1 cm Fuge, damit man die Blöcke sieht), darauf eine Platte und Gläser aus Eis
  const T = EISBAR.tresen;
  const tmx = (T.x0 + T.x1) / 2;
  const tmz = (T.z0 + T.z1) / 2;
  const blockM = basis("#b7dcea", { map: eisWand });
  const nBl = Math.round((T.x1 - T.x0) / 0.6);
  for (let i = 0; i < nBl; i += 1) {
    for (const [y0, hh] of [[0.006, 0.55], [0.566, 0.52]]) kasten((T.x1 - T.x0) / nBl - 0.012, hh, T.z1 - T.z0, blockM, eisG, T.x0 + ((T.x1 - T.x0) * (i + 0.5)) / nBl, y0 + hh / 2, tmz);
  }
  // (hinter den Fugen ein dunklerer Kern, 1,5 cm zurück — sonst sähe man durch die Fugen hindurch)
  kasten(T.x1 - T.x0 - 0.03, 1.05, T.z1 - T.z0 - 0.03, basis("#6fa3b8"), eisG, tmx, 0.02 + 0.525, tmz);
  // (die Platte steckt 6 mm in der oberen Blockreihe und steht ringsum über)
  const platteM = basis("#dff4fb");
  kasten(T.x1 - T.x0 + 0.1, 0.06, T.z1 - T.z0 + 0.12, platteM, eisG, tmx, 1.11, tmz);
  rechtecke.push({ x0: T.x0, x1: T.x1, z0: ER.z0, z1: T.z1 });
  const glasM = basis("#e9fbff", { transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 6; i += 1) zyl(0.045, 0.04, 0.12, glasM, eisG, T.x0 + 0.5 + i * 0.62, 1.14 + 0.062, T.z0 + 0.18 + (i % 2) * 0.2, 10);
  // Eisrutsche für Kurze am Ende des Tresens zur Eisfläche hin (ein schräger Block, steckt mit der unteren Kante in der Platte)
  const rutsche = kasten(0.95, 0.36, 0.5, blockM, eisG, T.x1 - 0.6, 1.36, tmz);
  rutsche.rotation.z = -0.28;
  // Regal an der Rückwand hinter dem Barkeeper: Eisborde (stecken 2 cm in der Wand) mit Flaschen
  const bordM = basis("#d7eef6");
  for (const y of [1.35, 1.85, 2.35]) kasten(4.0, 0.05, 0.3, bordM, eisG, EISBAR.keeper.x, y, ER.z0 + 0.13);
  const flaschenM = ["#2f5a8a", "#f2f4f7", "#8a1f2a", "#1f6a3a"].map((f) => basis(f));
  for (const [j, y] of [1.35, 1.85, 2.35].entries()) {
    for (let i = 0; i < 8; i += 1) zyl(0.045, 0.05, 0.28, flaschenM[(i + j) % 4], eisG, EISBAR.keeper.x - 1.75 + i * 0.5, y + 0.025 + 0.141, ER.z0 + 0.15, 8);
  }
  // Bänke aus Eis mit Fellen an der Vorderwand (das Fell ist schmaler und kürzer als der Block und liegt 2 mm darüber)
  const felle = [0, 1].map((i) => {
    const t = fellBild(FELL_FARBEN[i], 50 + i);
    weg.push(t);
    return basis("#ffffff", { map: t });
  });
  for (const [i, [xa, xb]] of [[ER.x0 + 0.8, ER.x0 + 3.6], [ER.x0 + 4.2, ER.x0 + 6.4]].entries()) {
    kasten(xb - xa, 0.44, 0.62, blockM, eisG, (xa + xb) / 2, 0.22 + 0.006, ER.z1 - 0.34);
    kasten(xb - xa - 0.4, 0.06, 0.56, felle[i], eisG, (xa + xb) / 2, 0.444 + 0.03, ER.z1 - 0.34);
    rechtecke.push({ x0: xa, x1: xb, z0: ER.z1 - 0.66, z1: ER.z1, sprung: 0.5 });
  }
  // zwei Stehtische aus Eis (die Platte steckt 1 cm über dem Fuß — der Fuß reicht in sie hinein)
  for (const [tx, tz] of [[ER.x0 + 2.2, 2.9], [ER.x0 + 5.4, 2.4]]) {
    zyl(0.16, 0.22, 1.06, blockM, eisG, tx, 0.53 + 0.006, tz, 14);
    zyl(0.42, 0.42, 0.06, platteM, eisG, tx, 1.08, tz, 20);
    kreise.push({ x: tx, z: tz, r: 0.42 });
  }
  schild("EISBAR", "#e8fbff", 3.4, eisG, EISBAR.keeper.x, 3.55, ER.z0 + 0.03, 0);
  // (Zielkasten erst ab der Vorderkante des Tresens: reichte er davor, stünde die Kamera in der Ich-Sicht schon darin,
  // und der Strahl von innen träfe nichts)
  const barZiel = kasten(T.x1 - T.x0, 2.4, 1.0, zielMat, eisG, tmx, 1.2, T.z1 - 0.5);

  // ── Verschmelzen: alles Feste je Material eine Form ──
  const fest = (o) => o.material !== zielMat && !beweglich.has(o);
  for (const g of [aussenG, flurG, billardG, eisG, tischG, tuerG]) weg.push(...verschmelze(g, fest));

  // ── Barkeeper der Eisbar: im Pelz, schaut sonst in den Raum (+z) und dreht sich zu Gästen vor dem Tresen ──
  const keeperAv = createAvatar(9007, normalizeSkin({ c: 2, h: 0, f: 2, m: 0, o: 0, a: 0 }, 9007));
  const keeperHolder = new THREE.Group();
  keeperHolder.scale.setScalar(GROESSE);
  keeperHolder.add(keeperAv.group);
  keeperAv.group.position.y = -FUSS / GROESSE;
  keeperHolder.position.set(EISBAR.keeper.x, FUSS, EISBAR.keeper.z);
  keeperHolder.rotation.y = 0;
  eisG.add(keeperHolder);
  const keeperTeile = baueTeile(keeperAv, { ...sauberTeile(null), bart: 2 }, 9007, {});
  const keeperFell = baueFell(keeperAv, 3);
  let keeperR = 0;
  let keeperGibt = 0;

  // ── Atem: weiße Wölkchen vor dem Mund (Punkte mit eigener Deckkraft, ein Zeichenaufruf) ──
  const ATEM = low ? 0 : 120;
  const atemGeo = new THREE.BufferGeometry();
  const atemPos = new Float32Array(Math.max(1, ATEM) * 3);
  const atemFarbe = new Float32Array(Math.max(1, ATEM) * 4);
  atemGeo.setAttribute("position", new THREE.BufferAttribute(atemPos, 3));
  atemGeo.setAttribute("color", new THREE.BufferAttribute(atemFarbe, 4));
  const atemTex = tex(64, 64, (x) => {
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.5, "rgba(255,255,255,0.4)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
  });
  // (ohne Tonwert und Nebel: sonst blieb vom Weiß vor dem dunklen Gesicht nur ein grauer Hauch)
  const atemM = new THREE.PointsMaterial({ size: 0.46, map: atemTex, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true, toneMapped: false, fog: false });
  weg.push(atemGeo, atemM);
  const atem = new THREE.Points(atemGeo, atemM);
  atem.frustumCulled = false;
  eisG.add(atem);
  const wolken = []; // { x, y, z, vx, vy, vz, ab }
  const atemNaechst = new Map(); // id → Uhr der Szene für den nächsten Atemzug
  const atemV = new THREE.Vector3();
  function atmen(id, kopf, r, time) {
    if (!ATEM || !kopf) return;
    const n = atemNaechst.get(id);
    if (n === undefined) {
      atemNaechst.set(id, time + ((id * 0.73) % 2.4));
      return;
    }
    if (time < n) return;
    atemNaechst.set(id, time + 2.6 + ((id * 1.37 + time) % 0.9));
    kopf.getWorldPosition(atemV);
    const fx = Math.sin(r);
    const fz = Math.cos(r);
    for (let k = 0; k < 3; k += 1) {
      if (wolken.length >= ATEM) wolken.shift();
      // (vor dem Gesicht: der Kopf hat gut einen halben Meter Radius — näher entstanden die Wölkchen im Kopf)
      wolken.push({ x: atemV.x + fx * 0.78, y: atemV.y - 0.1, z: atemV.z + fz * 0.78, vx: fx * (0.22 + k * 0.08) + (k - 1) * 0.05 * fz, vy: 0.06 + k * 0.03, vz: fz * (0.22 + k * 0.08) - (k - 1) * 0.05 * fx, ab: time + k * 0.12 });
    }
  }
  function atemZeigen(time) {
    let n = 0;
    for (let i = wolken.length - 1; i >= 0; i -= 1) {
      const w = wolken[i];
      const s = time - w.ab;
      if (s > 1.7) {
        wolken.splice(i, 1);
        continue;
      }
      if (s < 0) continue;
      atemPos[n * 3] = w.x + w.vx * s;
      atemPos[n * 3 + 1] = w.y + w.vy * s;
      atemPos[n * 3 + 2] = w.z + w.vz * s;
      atemFarbe.set([0.95, 0.98, 1, 0.78 * Math.min(1, s / 0.15) * (1 - s / 1.7)], n * 4);
      n += 1;
    }
    atemGeo.setDrawRange(0, n);
    atemGeo.attributes.position.needsUpdate = true;
    atemGeo.attributes.color.needsUpdate = true;
  }

  // ── Pelz, Schlittschuhe und Zittern je Figur (Gäste) ──
  const pelz = new Map(); // id → { fell, schuhe, gesehen }
  const drinSeit = new Map(); // id → Uhr der Szene beim Hineingehen
  const ablegen = (p) => {
    p.fell.dispose();
    p.schuhe.dispose();
  };

  /**
   * Jedes Bild je Figur (nach av.update): in der Eisbar Pelzmantel, Mütze, Schlittschuhe, Atem und — nach einer halben
   * Minute — Zittern. f: { id, av, holder, x, z, r }; ebene: ihre Ebene; ruht: verdeckt (dann nichts rechnen).
   */
  function figur(f, ebene, time, ruht) {
    const drin = ebene === 0 && inEisbar(f.x, f.z);
    let p = pelz.get(f.id);
    const h = f.holder;
    if (drin) {
      if (p && p.fell.av !== f.av) {
        ablegen(p);
        p = null;
      }
      if (!p) {
        p = { fell: baueFell(f.av, f.id), schuhe: baueSchlittschuhe(f.av), gesehen: time };
        pelz.set(f.id, p);
      }
      p.gesehen = time;
      if (!drinSeit.has(f.id)) drinSeit.set(f.id, time);
      // auf Kufen steht man höher (die Szene setzt die Höhe der Figur meist jedes Bild neu — aber nicht in jedem
      // Zustand: den Hub vom letzten Bild nur abziehen, wenn der Wert seitdem unverändert ist, sonst sammelte er sich an)
      if (p.hy !== undefined && h.position.y === p.hyIst) h.position.y -= p.hy;
      p.hy = SCHLITTSCHUH_HUB;
      h.position.y += p.hy;
      p.hyIst = h.position.y;
      if (ruht || !h.visible) return;
      p.fell.setze();
      atmen(f.id, f.av.kopf, f.r, time);
      // Zittern: ab 30 s langsam stärker, nach einer Minute voll (klein — es soll nur auffallen); wer auf dem Eis
      // unterwegs ist, bleibt warm (die Zeit zählt nur abseits der Eisfläche)
      // (Runde 62: ein heißes Getränk vom Eistresen wärmt — solange man es hält und noch eine Weile danach)
      if (GETRAENKE[f.glas?.art]?.warm) p.warmBis = time + EIS_WARM_S;
      if (aufEis(f.x, f.z) || time < (p.warmBis || 0)) drinSeit.set(f.id, time);
      const a = Math.max(0, Math.min(1, (time - drinSeit.get(f.id) - 30) / 30));
      if (p.zr !== undefined && h.rotation.z === p.zrIst) h.rotation.z -= p.zr;
      if (p.zx !== undefined && h.position.x === p.zxIst) h.position.x -= p.zx;
      p.zr = Math.sin(time * 41 + f.id) * 0.022 * a;
      p.zx = Math.sin(time * 53 + f.id * 2.1) * 0.006 * a;
      h.rotation.z += p.zr;
      h.position.x += p.zx;
      p.zrIst = h.rotation.z;
      p.zxIst = h.position.x;
    } else {
      drinSeit.delete(f.id);
      if (p) {
        if (p.hy !== undefined && h.position.y === p.hyIst) h.position.y -= p.hy;
        ablegen(p);
        pelz.delete(f.id);
      }
    }
  }

  // ── Billard: Stand, Abspielen eines Stoßes, Zielen ──
  let stand = null; // letzter Stand vom Server (sicht)
  let anim = null; // { k, acc, ende, nr, schritte, stossBis }
  let gezeigt = null; // Kugeln, die gerade zu sehen sind
  let bereitAb = 0; // performance.now(), ab dem man wieder stoßen kann (nach dem Abspielen)
  let winkel = 0; // eigene Zielrichtung im Tischmaß (Bogenmaß, 0 = +x)
  let winkelGesendet = NaN;
  let zielGesendetAb = 0;
  let laden = null; // { phase } — Maus/Leertaste gehalten
  let kraftJetzt = 0;
  let wartetBis = 0; // nach dem eigenen Stoß: bis die Antwort kommt
  let dranVorher = false;
  const klaenge = []; // Ereignisse des Abspielens für den Ton ({ art, v, x, z }) — der Aufrufer leert
  const rollQ = new THREE.Quaternion();
  const rollAchse = new THREE.Vector3();
  const vorher = KUGEL_FARBEN.map(() => ({ x: 0, y: 0 }));
  function zeigeKugeln(k, time = 0, dt = 0) {
    gezeigt = k;
    k.forEach((q, i) => {
      const o = kugeln[i];
      if (!o) return;
      if (q.drin) {
        // (fällt gerade: kurz in die Tasche sinken lassen)
        if (o.fall >= 0 && time - o.fall < 0.3) {
          o.o.visible = true;
          o.o.position.set(q.x, HO + KR - ((time - o.fall) / 0.3) * 0.12, q.y);
        } else o.o.visible = false;
        return;
      }
      o.fall = -1;
      o.o.visible = true;
      const dx = q.x - vorher[i].x;
      const dz = q.y - vorher[i].y;
      const weit = Math.hypot(dx, dz);
      if (dt > 0 && weit > 1e-5 && weit < 0.5) {
        rollAchse.set(dz / weit, 0, -dx / weit);
        rollQ.setFromAxisAngle(rollAchse, weit / KR);
        o.o.quaternion.premultiply(rollQ);
      }
      vorher[i].x = q.x;
      vorher[i].y = q.y;
      o.o.position.set(q.x, HO + KR, q.y);
    });
  }
  zeigeKugeln(KUGEL_FARBEN.map((_, i) => (i === 0 ? { x: -L / 2, y: 0, drin: false } : { x: 0, y: 0, drin: true })));

  const billard = {
    /** Stand vom Server (pk:billard ohne Stoß oder im Saalstand). Läuft gerade ein Stoß, gilt er erst danach. */
    setze(st) {
      if (!st || !Array.isArray(st.k)) return;
      if (stand && st.nr < stand.nr) return;
      if (anim) {
        if (st.nr >= anim.nr) anim.ende = st;
        return;
      }
      stand = st;
      zeigeKugeln(st.k);
      maleTafel(st);
    },
    /** Ein Stoß (pk:billard mit stoss): vom Stand davor abspielen; ab = Serverzeit des Stoßes, jetzt = Serverzeit jetzt. */
    stoss(msg, jetzt) {
      const s = msg?.stoss;
      if (!s || !Array.isArray(s.vorher)) return;
      if (stand && s.nr <= stand.nr && !anim) return;
      if (anim && s.nr <= anim.nr) return;
      const k = kopie(s.vorher);
      anstossen(k, s.dx, s.dy, s.kraft);
      anim = { k, acc: 0, ende: msg.stand, nr: s.nr, schritte: 0, dx: s.dx, dy: s.dy, stossAb: 0, von: s.von, platz: s.platz };
      wartetBis = 0;
      laden = null;
      // wer spät dran ist (Netz, Tab im Hintergrund): vorspulen, ohne Töne
      const spaet = Math.min(30, Math.max(0, ((Number(jetzt) || 0) - (Number(s.ab) || 0)) / 1000));
      if (spaet > 0.12) {
        for (let n = Math.round(spaet / DT); n > 0 && !ruht(anim.k); n -= 1) {
          schritt(anim.k);
          anim.schritte += 1;
        }
        anim.stossAb = -1;
      }
      zeigeKugeln(anim.k);
    },
    /**
     * Eigenes Spiel am Tisch, jedes Bild (wer selbst am Tisch steht). e: { ich, platz, drehen (−1 … 1 je Sekunde),
     * halten (Maus/Leertaste gedrückt), jetzt (Serverzeit) }. → { ort?: { x, z, r } (wo man steht), ziel?: [dx, dy]
     * (an den Server), stoss?: { dx, dy, kraft } }
     */
    lauf(dt, e) {
      const aus = {};
      const st = stand;
      const meins = !!st && st.plaetze[e.platz] === e.ich;
      const k0 = gezeigt && gezeigt[0];
      const dran = meins && !anim && st.sieger === null && k0 && !k0.drin && performance.now() >= bereitAb && performance.now() >= wartetBis && (st.dran === e.platz || st.plaetze[1 - e.platz] === null || (Number(e.jetzt) || 0) - st.seit > ZUG_MS);
      if (dran && !dranVorher) {
        // neu dran: auf die nächste bunte Kugel zielen
        let best = null;
        for (let i = 1; i < gezeigt.length; i += 1) {
          const q = gezeigt[i];
          if (q.drin) continue;
          const d = Math.hypot(q.x - k0.x, q.y - k0.y);
          if (!best || d < best.d) best = { d, w: Math.atan2(q.y - k0.y, q.x - k0.x) };
        }
        if (best) winkel = best.w;
      }
      dranVorher = dran;
      if (!dran) {
        laden = null;
        kraftJetzt = 0;
        return aus;
      }
      winkel += (e.drehen || 0) * dt;
      const dx = Math.cos(winkel);
      const dy = Math.sin(winkel);
      const so = stehOrt(k0.x, k0.y, dx, dy);
      aus.ort = { x: BILLARD_ORT.x + so.x, z: BILLARD_ORT.z + so.y, r: Math.atan2(dx, dy) };
      const uhr = performance.now();
      if (Math.abs(winkel - winkelGesendet) > 0.008 && uhr - zielGesendetAb > 180) {
        winkelGesendet = winkel;
        zielGesendetAb = uhr;
        aus.ziel = [Math.round(dx * 1e5) / 1e5, Math.round(dy * 1e5) / 1e5];
      }
      if (e.halten) {
        if (!laden) laden = { phase: 0 };
        laden.phase += dt / 1.25;
        kraftJetzt = 1 - Math.abs((laden.phase % 2) - 1);
      } else if (laden) {
        if (laden.phase > 0.04) {
          aus.stoss = { dx: Math.round(dx * 1e6) / 1e6, dy: Math.round(dy * 1e6) / 1e6, kraft: Math.round(kraftJetzt * 1000) / 1000 };
          wartetBis = uhr + 1500;
        }
        laden = null;
        kraftJetzt = 0;
      }
      return aus;
    },
    /** Mit der Maus zielen (dw im Bogenmaß). */
    drehe(dw) {
      winkel += dw;
    },
    /** Kraft beim Laden (0 … 1) oder null — für die Anzeige. */
    get kraft() {
      return laden ? kraftJetzt : null;
    },
    get stand() {
      return stand;
    },
    get rollt() {
      return !!anim;
    },
    /** Ist man (ich, platz) dran und kann stoßen? (für die Hinweise) */
    meinZug: () => dranVorher,
    /**
     * Kamera für den, der am Tisch steht: zielt man, hinter der Weißen entlang der Queue; sonst von der eigenen Seite
     * schräg von oben auf den ganzen Tisch. Weich nachgeführt (dt). → { pos, ziel } in Weltkoordinaten.
     */
    kamera(platz, dt) {
      const k0 = gezeigt && gezeigt[0];
      let pos;
      let ziel;
      if (dranVorher && k0 && !k0.drin) {
        const dx = Math.cos(winkel);
        const dy = Math.sin(winkel);
        pos = { x: BILLARD_ORT.x + k0.x - dx * 2.25, y: HO + 1.2, z: BILLARD_ORT.z + k0.y - dy * 2.25 };
        ziel = { x: BILLARD_ORT.x + k0.x + dx * 0.9, y: HO, z: BILLARD_ORT.z + k0.y + dy * 0.9 };
      } else {
        const w = wartOrt(platz);
        pos = { x: BILLARD_ORT.x + w.x * 0.4, y: H - 0.25, z: BILLARD_ORT.z + w.y * 2.05 };
        ziel = { x: BILLARD_ORT.x, y: HO, z: BILLARD_ORT.z };
      }
      // (im Raum bleiben)
      pos.x = Math.max(BR.x0 + 0.3, Math.min(BR.x1 - 0.3, pos.x));
      pos.z = Math.max(BR.z0 + 0.3, Math.min(BR.z1 - 0.3, pos.z));
      const a = 1 - Math.exp(-dt * 7);
      if (!kamIst.da) {
        Object.assign(kamIst.pos, pos);
        Object.assign(kamIst.ziel, ziel);
        kamIst.da = true;
      }
      for (const [ist, soll] of [[kamIst.pos, pos], [kamIst.ziel, ziel]]) for (const c of ["x", "y", "z"]) ist[c] += (soll[c] - ist[c]) * a;
      return kamIst;
    },
    /** Kamera beim nächsten Mal ohne Übergang setzen (eingestiegen). */
    einsteigen() {
      kamIst.da = false;
      dranVorher = false;
      winkelGesendet = NaN;
    },
    /** Töne dieses Bilds ({ art: "kugel" | "bande" | "tasche", v, x, z }) — der Aufrufer leert die Liste. */
    klaenge,
  };
  const kamIst = { pos: { x: 0, y: 0, z: 0 }, ziel: { x: 0, y: 0, z: 0 }, da: false };

  /** Den laufenden Stoß weiterrechnen (feste Teilschritte wie am Server) und am Ende den Stand des Servers setzen. */
  function abspielen(dt, time) {
    if (!anim) return;
    anim.acc += Math.min(dt, 0.1);
    while (anim.acc >= DT && !ruht(anim.k) && anim.schritte < MAX_SCHRITTE) {
      anim.acc -= DT;
      anim.schritte += 1;
      for (const w of schritt(anim.k)) {
        const q = anim.k[w.art === "kugel" ? w.a : w.i];
        if (w.art === "tasche") kugeln[w.i].fall = time;
        if (w.art !== "tasche" && w.v < 0.08) continue;
        if (klaenge.length < 12) klaenge.push({ art: w.art, v: w.v || 1, x: BILLARD_ORT.x + q.x, z: BILLARD_ORT.z + q.y });
      }
    }
    zeigeKugeln(anim.k, time, dt);
    if (ruht(anim.k) || anim.schritte >= MAX_SCHRITTE) {
      const ende = anim.ende;
      anim = null;
      bereitAb = performance.now() + 450;
      if (ende) {
        stand = ende;
        zeigeKugeln(ende.k, time);
        maleTafel(ende);
      }
    }
  }

  /** Queue und Ziellinie: wer dran ist, hält die Queue hinter der Weißen (zu ihm hin); man selbst sieht die Ziellinie. */
  function queueZeigen(time, wo) {
    const k0 = gezeigt && gezeigt[0];
    let dx = 0;
    let dy = 0;
    let zurueck = 0.05;
    let zeigen = false;
    if (anim && anim.schritte < 40 && anim.stossAb !== -1) {
      // gerade gestoßen: die Queue schnellt nach vorn und verschwindet
      const k = anim.k[0];
      dx = anim.dx;
      dy = anim.dy;
      zurueck = 0.02 + anim.schritte * 0.002;
      zeigen = true;
      queue.position.set(k.x - dx * (KR + zurueck), HO + KR + 0.02, k.y - dy * (KR + zurueck));
    } else if (!anim && stand && stand.sieger === null && k0 && !k0.drin && stand.plaetze[stand.dran] !== null) {
      if (dranVorher) {
        dx = Math.cos(winkel);
        dy = Math.sin(winkel);
        zurueck = 0.04 + (laden ? kraftJetzt * 0.32 : 0);
        zeigen = true;
      } else {
        // die anderen: die Queue zeigt von dem, der dran ist, zur Weißen
        const o = wo(stand.plaetze[stand.dran]);
        if (o) {
          const vx = k0.x - (o.x - BILLARD_ORT.x);
          const vy = k0.y - (o.z - BILLARD_ORT.z);
          const l = Math.hypot(vx, vy);
          if (l > 0.2) {
            dx = vx / l;
            dy = vy / l;
            zeigen = true;
          }
        }
      }
      if (zeigen) queue.position.set(k0.x - dx * (KR + zurueck), HO + KR + 0.02, k0.y - dy * (KR + zurueck));
    }
    queue.visible = zeigen;
    // (die Queue liegt entlang +z ihrer Gruppe, Spitze vorn: drehen, bis +z zur Kugel zeigt; der Griff liegt höher)
    if (zeigen) queue.rotation.set(0.11, Math.atan2(dx, dy), 0, "YXZ");
    // Ziellinie für einen selbst
    const linie = !anim && dranVorher && k0 && !k0.drin;
    for (const o of [zielStrich, geist, folgeStrich]) o.visible = !!linie;
    if (linie) {
      const z = ziellinie(gezeigt, dx, dy);
      const bis = Math.min(z.bis, 4);
      zielStrich.scale.y = Math.max(0.01, bis);
      zielStrich.position.set(k0.x + (dx * bis) / 2, HO + 0.004, k0.y + (dy * bis) / 2);
      zielStrich.rotation.set(-Math.PI / 2, 0, Math.atan2(dx, dy) + Math.PI);
      geist.position.set(z.geist.x, HO + 0.005, z.geist.y);
      folgeStrich.visible = z.kugel > 0;
      if (z.kugel > 0) {
        const q = gezeigt[z.kugel];
        const fx = q.x - z.geist.x;
        const fy = q.y - z.geist.y;
        const fl = Math.hypot(fx, fy) || 1;
        folgeStrich.position.set(q.x + (fx / fl) * 0.2, HO + 0.004, q.y + (fy / fl) * 0.2);
        folgeStrich.rotation.set(-Math.PI / 2, 0, Math.atan2(fx, fy) + Math.PI);
      }
    }
  }

  let tuerOffen = 0; // Tür in der Saalwand
  let tuerBillard = 0;
  let tuerEis = 0;
  let pruefAus = false; // Prüfstand: den ganzen Anbau ausblenden (Zeichenaufrufe mit und ohne vergleichen)
  /**
   * Jedes Bild. ctx: { kamera (Vector3), figuren (iterierbar: { id, x, z }), ebeneVon(f), wo(id) → { x, z } | null,
   * jetzt (Serverzeit, ms), ich ({ id, x, z, vx, vz, r, ebene } — die eigene Figur mit ihrem Tempo, fürs Eishockey) }.
   */
  function update(dt, time, ctx) {
    let nahSaal = false;
    let nahBillard = false;
    let nahEis = false;
    let gast = null;
    let gastD = 6.5;
    for (const f of ctx.figuren || []) {
      if ((ctx.ebeneVon ? ctx.ebeneVon(f) : 0) !== 0) continue;
      if (anAnbauTuer(f.x, f.z)) nahSaal = true;
      if (anBillardTuer(f.x, f.z)) nahBillard = true;
      if (anEisTuer(f.x, f.z)) nahEis = true;
      if (inEisbar(f.x, f.z)) {
        const d = Math.hypot(f.x - EISBAR.keeper.x, f.z - EISBAR.keeper.z);
        if (f.z > EISBAR.tresen.z1 && d < gastD) {
          gast = f;
          gastD = d;
        }
      }
    }
    const a = Math.min(1, dt * 7);
    tuerOffen += ((nahSaal ? 1 : 0) - tuerOffen) * a;
    tuerBillard += ((nahBillard ? 1 : 0) - tuerBillard) * a;
    tuerEis += ((nahEis ? 1 : 0) - tuerEis) * a;
    saalTuer.blatt.position.z = saalTuer.tz - tuerOffen * (saalTuer.tb + 0.12);
    billardTuer.blatt.position.z = billardTuer.tz - tuerBillard * (billardTuer.tb + 0.12);
    eisTuer.blatt.position.z = eisTuer.tz - tuerEis * (eisTuer.tb + 0.12);
    // Was wird gezeichnet? Der Raum, in dem die Kamera ist; der Flur dazu, sobald man im Anbau ist oder durch die offene
    // Saaltür hineinsieht; ein Raum hinter seiner Tür nur, wenn sie offen steht und man im Anbau oder vor der Saaltür ist.
    const k = ctx.kamera;
    const kFlur = !!k && k.y < H + 0.1 && imFlur(k.x, k.z);
    const kBillard = !!k && k.y < H + 0.1 && imBillardzimmer(k.x, k.z);
    const kEis = !!k && k.y < HE + 0.1 && inEisbar(k.x, k.z);
    const drin = kFlur || kBillard || kEis;
    const vomSaal = !!k && !drin && tuerOffen > 0.01 && k.y < 4 && k.x > 0 && k.x < FX0;
    flurG.visible = !k || drin || vomSaal;
    billardG.visible = !k || kBillard || ((drin || vomSaal) && tuerBillard > 0.01);
    eisG.visible = !k || kEis || ((drin || vomSaal) && tuerEis > 0.01);
    if (pruefAus) for (const g of [aussenG, flurG, billardG, eisG, tuerG]) g.visible = false;
    else aussenG.visible = tuerG.visible = true;
    abspielen(dt, time);
    if (billardG.visible) queueZeigen(time, ctx.wo || (() => null));
    // Eishockey: der Puck läuft weiter, auch wenn gerade niemand hinsieht (der eigene Schlag wird hier erkannt)
    const ich = ctx.ich && (ctx.ich.ebene || 0) === 0 && aufEis(ctx.ich.x, ctx.ich.z) ? ctx.ich : null;
    eis.update(time, Number.isFinite(ctx.jetzt) ? ctx.jetzt : Date.now(), ich, eisG.visible);
    // Barkeeper (nur wenn die Eisbar zu sehen ist)
    if (eisG.visible) {
      keeperR += ((gast ? Math.atan2(gast.x - EISBAR.keeper.x, gast.z - EISBAR.keeper.z) : 0) - keeperR) * Math.min(1, dt * 5);
      keeperHolder.rotation.y = keeperR;
      if (keeperGibt > 0) {
        // ein Glas über den Tresen reichen (wie die anderen Barkeeper in saalSzene.js)
        keeperGibt = Math.max(0, keeperGibt - dt);
        const p = Math.min(1, keeperGibt / 0.25, (1 - keeperGibt) / 0.25);
        const ruhe = HAND_RUHE[0];
        keeperAv.hands[0].position.set(ruhe.x + (-0.25 - ruhe.x) * p, ruhe.y + (1.3 - ruhe.y) * p, ruhe.z + (1.05 - ruhe.z) * p);
        if (keeperGibt === 0) keeperAv.hands[0].position.copy(ruhe);
      }
      keeperAv.bewegung?.("idle");
      keeperAv.update(time, dt);
      keeperTeile.update(time, dt, { kick: 0, geht: false });
      keeperFell.setze();
      atmen(9007, keeperAv.kopf, keeperR, time);
      atemZeigen(time);
    }
    // Pelze von Figuren, die es nicht mehr gibt, wegräumen
    for (const [id, p] of pelz) {
      if (time - p.gesehen > 2) {
        ablegen(p);
        pelz.delete(id);
        drinSeit.delete(id);
      }
    }
  }

  /** Helligkeit aller selbstleuchtenden Teile (1 = normal; z. B. für „Licht aus“). */
  function licht(f) {
    const a = Math.max(0, Math.min(1, f));
    for (const { m, farbe } of leuchtM) m.color.copy(farbe).multiplyScalar(a);
  }

  function dispose() {
    for (const p of pelz.values()) ablegen(p);
    pelz.clear();
    keeperFell.dispose();
    keeperTeile.dispose();
    for (const g of [aussenG, flurG, billardG, eisG, tuerG]) g.removeFromParent();
    for (const x of weg) x.dispose?.();
  }

  return {
    rechtecke,
    kreise,
    /** Ziele fürs Fadenkreuz: der Billardtisch (einsteigen) und der Tresen der Eisbar (bestellen). */
    ziele: { billard: tischZiel, eisbar: barZiel },
    billard,
    /** Eishockey (scene/eishockey3d.js): setze(stand, ich), schuss(), schlaege, klaenge. */
    eis,
    figur,
    /** Der Barkeeper der Eisbar reicht ein Glas herüber. */
    keeperGibt: () => {
      keeperGibt = 1;
    },
    update,
    /** Die Gruppen des Anbaus (scene/saalSzene.js blendet bei geschlossener Saaltür alles andere aus, wenn die Kamera drin ist). */
    gruppen: [aussenG, flurG, billardG, eisG, tuerG],
    /** Steht die Kamera (Vector3) in einem der Räume, unter dessen Decke und über dem Boden? */
    kameraDrin: (k) => k.y > 0.2 && ((k.y < H - 0.1 && (imFlur(k.x, k.z) || imBillardzimmer(k.x, k.z))) || (k.y < HE - 0.1 && inEisbar(k.x, k.z))),
    get tuerOffen() {
      return tuerOffen;
    },
    licht,
    dispose,
    /** Prüfstand: wie viele Atemwölkchen gerade zu sehen sind. */
    _atem: () => ({ n: atemGeo.drawRange.count, erste: Array.from(atemPos.slice(0, atemGeo.drawRange.count * 3)).map((v) => Math.round(v * 100) / 100), farbe: Array.from(atemFarbe.slice(0, 4)).map((v) => Math.round(v * 100) / 100), sichtbar: atem.visible && eisG.visible }),
    /** Prüfstand: alles ausblenden (an) — zum Zählen der Zeichenaufrufe ohne den Anbau. */
    _pruefAus: (an) => {
      pruefAus = !!an;
    },
    /** Prüfstand: Türen und was gerade gezeichnet wird. */
    _sicht: () => ({ tuerOffen, tuerBillard, tuerEis, flur: flurG.visible, billard: billardG.visible, eis: eisG.visible }),
    /** Prüfstand: die Gruppen (für den Flächen-Prüfer). */
    _gruppen: () => ({ aussenG, flurG, billardG, eisG, tuerG, tischG }),
  };
}
