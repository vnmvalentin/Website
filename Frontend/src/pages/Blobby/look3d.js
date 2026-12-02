// look3d.js — die Laden-Designs (designs.js) in den beiden 3D-Ansichten: 3D-Ansicht (render3d.js) und Ego 3D
// (beach/renderBeach.js). Stoff als Textur auf dem Blob, Ball mit eigener Fläche, Platz als Wechsel der Kulisse.
// Die Flächen selbst malt malen.js — dieselben wie im 2D-Feld.
//
// Bewusst ohne Import aus render3d.js (das diese Datei einbindet): Strand-Bausteine reicht der Aufrufer herein.
// Die Zahl der Lichter bleibt bei jedem Platz gleich (nur Farbe und Stärke wechseln), sonst müsste three.js alle
// Materialien neu übersetzen und das Bild stünde kurz.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { maleStoff, STOFF_FLAECHE, maleBallTextur, BALL_FLAECHE } from "./malen.js";

const hash = (i, s = 0) => Math.abs((Math.sin(i * 12.9898 + s * 78.233) * 43758.5453) % 1);

function textur(w, h, male, repeat = null) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  male(c.getContext("2d"), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  if (repeat) {
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.anisotropy = 4;
  return tex;
}

// ── Stoff ───────────────────────────────────────────────────────────────────

/**
 * Stoff eines Blobs wechseln, wenn er sich geändert hat.
 * b = { body: Mesh des Körpers, grundMat: sein einfarbiges Material, farbe: Teamfarbe als "#rrggbb" }
 * Die Abwicklung liegt so auf dem Drehkörper, dass ihre vordere Hälfte nach vorn (+x, zum Ball) zeigt.
 */
export function setzeStoff(b, stoff) {
  if (b.stoff === stoff) return;
  b.stoff = stoff;
  if (b.stoffMat) {
    b.stoffMat.map.dispose();
    b.stoffMat.dispose();
    b.stoffMat = null;
  }
  const f = STOFF_FLAECHE[stoff];
  if (!f) {
    b.body.material = b.grundMat;
  } else {
    const deckkraft = f.deckkraft ?? 1;
    const mat = new THREE.MeshStandardMaterial({
      map: textur(512, 512, (g, w, h) => maleStoff(g, stoff, b.farbe, w, h)),
      roughness: f.roughness, transparent: deckkraft < 1, opacity: deckkraft,
    });
    b.body.material = mat;
    b.stoffMat = mat;
  }
  // Ego 3D lässt die eigene Figur von hinten durchscheinen — nach einem Materialwechsel neu anwenden
  b.ghost = null;
}

/** Deckkraft des Körpers ohne Durchscheinen (Wackelpudding ist auch so nicht ganz deckend) */
export const stoffDeckkraft = (b) => STOFF_FLAECHE[b.stoff]?.deckkraft ?? 1;

// ── Ball ────────────────────────────────────────────────────────────────────

// Stacheln des Kugelfischs: kleine Kegel, gleichmäßig über die Kugel verteilt, zu EINER Form verschmolzen
function stachelForm(r) {
  const teile = [];
  const oben = new THREE.Vector3(0, 1, 0);
  const n = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const N = 54;
  for (let i = 0; i < N; i++) {
    const y = 1 - ((i + 0.5) / N) * 2;
    const ring = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    n.set(Math.cos(a) * ring, y, Math.sin(a) * ring);
    // Vorn sitzt das Gesicht (Kugelmitte der Abwicklung zeigt nach +x): dort keine Stacheln
    if (n.x > 0.72 && Math.abs(n.y) < 0.5) continue;
    const kegel = new THREE.ConeGeometry(r * 0.085, r * 0.26, 6, 1);
    kegel.translate(0, r * 1.09, 0);
    kegel.applyQuaternion(q.setFromUnitVectors(oben, n));
    teile.push(kegel);
  }
  const form = mergeGeometries(teile);
  for (const t of teile) t.dispose();
  return form;
}

/**
 * Ball-Design für einen oder mehrere Bälle (Doppelball teilt sich Form und Fläche).
 * @param baelle   Meshes der Bälle
 * @param grundMat Material des Volleyballs (gehört dem Aufrufer)
 * @param radius   Radius der Ballform
 */
export function ballWechsler(baelle, grundMat, radius) {
  let aktuell = 0;
  let frei = [];
  let stacheln = [];
  function setze(design) {
    if (design === aktuell) return;
    aktuell = design;
    for (const s of stacheln) s.parent?.remove(s);
    stacheln = [];
    for (const d of frei) d.dispose();
    frei = [];
    const f = BALL_FLAECHE[design];
    if (!f) {
      for (const m of baelle) m.material = grundMat;
      return;
    }
    const map = textur(512, 256, (g, w, h) => maleBallTextur(g, design, w, h));
    const mat = new THREE.MeshStandardMaterial({ map, roughness: f.roughness, metalness: f.metalness || 0 });
    frei.push(map, mat);
    for (const m of baelle) m.material = mat;
    if (design === 5) {
      const form = stachelForm(radius);
      const stachelMat = new THREE.MeshStandardMaterial({ color: "#c99a3a", roughness: 0.6 });
      frei.push(form, stachelMat);
      for (const m of baelle) {
        const s = new THREE.Mesh(form, stachelMat);
        m.add(s);
        stacheln.push(s);
      }
    }
  }
  return { setze, dispose: () => setze(0) };
}

// ── Platz ───────────────────────────────────────────────────────────────────

const TAG = [[0, "#123f6d"], [0.45, "#2d78ab"], [0.8, "#79b6d1"], [1, "#cfe8ec"]];
const PLATZ_3D = [
  { himmel: TAG, nebel: 0xbfe0ea, hemi: [0xd6ecff, 0xd8b078, 1.6], sonne: [0xfff1d6, 2.2], boden: "sand", bodenTon: 0xffffff, wasser: "meer", wasserTon: 0xbfe9ff, schaum: 0xeefcff, baum: "palme", linie: 0xffffff, schatten: null },
  { himmel: [[0, "#050a1c"], [0.55, "#0f1f47"], [1, "#2a3f74"]], nebel: 0x18264d, hemi: [0xa9bef2, 0x57507a, 1.55], sonne: [0xc9d6ff, 1.4], boden: "sand", bodenTon: 0x9a90b4, wasser: "meer", wasserTon: 0x3c5c9c, schaum: 0xaebbe0, baum: "palmeNacht", linie: 0xffffff, schatten: 0x04041a },
  { himmel: [[0, "#4f7fb0"], [0.6, "#9cc3dc"], [1, "#e6f0f4"]], nebel: 0xdfeaf0, hemi: [0xeaf4ff, 0xcfd9e6, 1.7], sonne: [0xfff6e6, 1.9], boden: "schnee", bodenTon: 0xffffff, wasser: "eis", wasserTon: 0xffffff, schaum: 0xffffff, baum: "tanne", linie: 0x4f79a8, schatten: 0x46648a },
  { himmel: TAG, nebel: 0xbfe0ea, hemi: [0xd6ecff, 0xd8b078, 1.6], sonne: [0xfff1d6, 2.2], boden: "sand", bodenTon: 0xffffff, wasser: "becken", wasserTon: 0xffffff, schaum: 0xf1f1ec, baum: "schirm", linie: 0xffffff, schatten: null },
];

const FLAECHEN = {
  schnee: () => textur(256, 256, (g, w, h) => {
    g.fillStyle = "#f3f7fa";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = i % 3 ? "rgba(120, 150, 185, 0.14)" : "rgba(255, 255, 255, 0.7)";
      g.fillRect(hash(i, 1) * w, hash(i, 2) * h, 2, 2);
    }
  }, [24, 24]),
  eis: () => textur(512, 512, (g, w, h) => {
    g.fillStyle = "#bcd9e6";
    g.fillRect(0, 0, w, h);
    g.lineCap = "round";
    for (let i = 0; i < 80; i++) {
      const x = hash(i, 1) * w, y = hash(i, 2) * h, l = 20 + hash(i, 3) * 70;
      g.strokeStyle = i % 5 ? "rgba(255, 255, 255, 0.5)" : "rgba(90, 130, 160, 0.3)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + l, y + (i % 5 ? 0 : l * 0.3));
      g.stroke();
    }
  }, [10, 4]),
  becken: () => textur(256, 256, (g, w, h) => {
    g.fillStyle = "#3fb6dd";
    g.fillRect(0, 0, w, h);
    // Fugen der Beckenfliesen, darüber ein paar helle Lichtbögen
    g.strokeStyle = "rgba(20, 110, 160, 0.4)";
    g.lineWidth = 3;
    g.strokeRect(0, 0, w, h);
    g.strokeRect(0, 0, w / 2, h / 2);
    g.strokeRect(w / 2, h / 2, w / 2, h / 2);
    g.strokeStyle = "rgba(235, 252, 255, 0.5)";
    g.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      const x = hash(i, 1) * w * 0.8, y = hash(i, 2) * h;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 18, y - 5, x + 36, y);
      g.stroke();
    }
  }, [36, 16]),
};

const SCHIRM_FARBEN = ["#e2483d", "#2a7fd4", "#f2b632"];

function baueTanne(own, mats, h) {
  const g = new THREE.Group();
  const stamm = new THREE.Mesh(own(new THREE.CylinderGeometry(h * 0.035, h * 0.05, h * 0.26, 8)), mats.stamm);
  stamm.position.y = h * 0.13;
  g.add(stamm);
  for (const [i, r] of [0.3, 0.23, 0.16].entries()) {
    const hoch = h * 0.42;
    const mitte = h * (0.4 + i * 0.2);
    const lage = new THREE.Mesh(own(new THREE.ConeGeometry(h * r, hoch, 9, 1)), i % 2 ? mats.nadelHell : mats.nadel);
    lage.position.y = mitte;
    // Schneehaube: gleiche Spitze, etwas flacher geneigt als die Lage darunter, damit nichts aufeinanderliegt
    const haube = new THREE.Mesh(own(new THREE.ConeGeometry(h * r * 0.6, hoch * 0.5, 9, 1)), mats.schnee);
    haube.position.y = mitte + hoch * 0.26;
    g.add(lage, haube);
  }
  return g;
}

function baueSchirm(own, mats, h, nr) {
  const g = new THREE.Group();
  const stange = new THREE.Mesh(own(new THREE.CylinderGeometry(h * 0.012, h * 0.012, h, 8)), mats.stange);
  stange.position.y = h / 2;
  const dach = new THREE.Mesh(own(new THREE.ConeGeometry(h * 0.46, h * 0.17, 12, 1, true)), mats.dach[nr % mats.dach.length]);
  dach.position.y = h * 0.93;
  g.add(stange, dach);
  return g;
}

/**
 * Wechselt die Kulisse einer 3D-Ansicht auf einen Platz.
 * @param teile { scene, hemi, sun, sandMat, seaMat, foamMat, lineMat, shadowMat (Feldlinien, Kontaktschatten),
 *                baeume: [[x, z, hoehe, neigung, drehung], …],
 *                bausteine: { sandTexture, seaTexture, makePalm } aus render3d.js }
 */
export function platzWechsler({ scene, hemi, sun, sandMat, seaMat, foamMat, lineMat, shadowMat, baeume, bausteine }) {
  const sandSchatten = shadowMat.map;   // der braune Schatten des Strands gehört dem Aufrufer
  let aktuell = -1;
  let frei = [];
  let gruppe = null;
  function setze(platz) {
    const p = PLATZ_3D[platz] ? platz : 0;
    if (p === aktuell) return;
    aktuell = p;
    if (gruppe) scene.remove(gruppe);
    for (const d of frei) d.dispose();
    frei = [];
    const own = (x) => { frei.push(x); return x; };
    const k = PLATZ_3D[p];

    scene.background = own(textur(4, 256, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h);
      for (const [t, c] of k.himmel) sky.addColorStop(t, c);
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
    }));
    scene.fog.color.set(k.nebel);
    hemi.color.set(k.hemi[0]);
    hemi.groundColor.set(k.hemi[1]);
    hemi.intensity = k.hemi[2];
    sun.color.set(k.sonne[0]);
    sun.intensity = k.sonne[1];

    sandMat.map = own(k.boden === "sand" ? bausteine.sandTexture() : FLAECHEN[k.boden]());
    sandMat.color.set(k.bodenTon);
    sandMat.needsUpdate = true;
    seaMat.map = own(k.wasser === "meer" ? bausteine.seaTexture() : FLAECHEN[k.wasser]());
    seaMat.color.set(k.wasserTon);
    seaMat.needsUpdate = true;
    foamMat.color.set(k.schaum);
    lineMat.color.set(k.linie);
    // Braun passt nur auf Sand: sonst ein neutraler Fleck in der Schattenfarbe des Platzes
    shadowMat.map = k.schatten === null ? sandSchatten : own(textur(128, 128, (g, w, h) => {
      const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      r.addColorStop(0, "rgba(255, 255, 255, 0.5)");
      r.addColorStop(0.6, "rgba(255, 255, 255, 0.28)");
      r.addColorStop(1, "rgba(255, 255, 255, 0)");
      g.fillStyle = r;
      g.fillRect(0, 0, w, h);
    }));
    shadowMat.color.set(k.schatten === null ? 0xffffff : k.schatten);
    shadowMat.needsUpdate = true;

    gruppe = new THREE.Group();
    const lambert = (color, mehr) => own(new THREE.MeshLambertMaterial({ color, ...mehr }));
    let mats;
    if (k.baum === "tanne") {
      mats = { stamm: lambert(0x5a4030), nadel: lambert(0x1f5a41), nadelHell: lambert(0x266b4d), schnee: lambert(0xf4f8fb) };
    } else if (k.baum === "schirm") {
      mats = {
        stange: lambert(0xe4e6ec),
        dach: SCHIRM_FARBEN.map((farbe) => lambert(0xffffff, {
          side: THREE.DoubleSide,
          map: own(textur(96, 8, (g, w, h) => {
            for (let i = 0; i < 12; i++) {
              g.fillStyle = i % 2 ? "#fbfbf6" : farbe;
              g.fillRect((i * w) / 12, 0, w / 12, h);
            }
          })),
        })),
      };
    } else if (k.baum === "palmeNacht") {
      mats = { trunk: lambert(0x3a3040), leaf: lambert(0x1f4f4c), leafDark: lambert(0x153634) };
    } else {
      mats = { trunk: lambert(0x6d4a2f), leaf: lambert(0x2f9155), leafDark: lambert(0x1f6b41) };
    }
    baeume.forEach(([x, z, h, lean, yaw], nr) => {
      const baum = k.baum === "tanne" ? baueTanne(own, mats, h * 1.05)
        : k.baum === "schirm" ? baueSchirm(own, mats, h * 0.8, nr)
          : bausteine.makePalm(own, mats, h, lean, yaw);
      baum.position.set(x, 0, z);
      gruppe.add(baum);
    });
    scene.add(gruppe);
  }
  function dispose() {
    if (gruppe) scene.remove(gruppe);
    shadowMat.map = sandSchatten;
    for (const d of frei) d.dispose();
    frei = [];
    gruppe = null;
  }
  return { setze, dispose };
}
