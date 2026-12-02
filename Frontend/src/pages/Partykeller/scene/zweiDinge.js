// scene/zweiDinge.js — was Runde 22 in den Saal stellt: Knutschflecken am Kopf, Scheine an den Stangen, der
// Stehtisch fürs Armdrücken. Reine Darstellung; die Regeln stehen im Backend (keller.js, armdruecken.js),
// Maße und Lage in ../zuzweit.js und ../tanzen.js.
import * as THREE from "three";
import { STANGE } from "../tanzen.js";
import { ARM, GELD, KUSS_MAX } from "../zuzweit.js";

// ── Knutschflecken ──────────────────────────────────────────────────────────────────────────
// Flache Flecken knapp über der Kopfhaut (wie die Wangen in barDinge.js), an festen Stellen rund ums Gesicht.
const KUSS_ORTE = [[0.3, -0.2, 0.25], [-0.15, 0.22, 0.35], [-0.32, -0.05, 0.28], [0.06, -0.31, 0.3], [0.33, 0.16, 0.22]];
let kussGeo = null;
let kussMat = null;

/** @param {THREE.Object3D} kopf → { setze(anzahl) } */
export function baueKuss(kopf) {
  kussGeo ||= new THREE.SphereGeometry(0.058, 10, 6);
  kussMat ||= new THREE.MeshBasicMaterial({ color: "#b3124f", transparent: true, opacity: 0.88, depthWrite: false });
  const teile = KUSS_ORTE.slice(0, KUSS_MAX).map(([x, y, z], i) => {
    const m = new THREE.Mesh(kussGeo, kussMat);
    m.position.set(x, y, z).setLength(0.433);
    m.lookAt(m.position.clone().multiplyScalar(3));
    m.rotateZ(i * 1.1);
    m.scale.set(1.3, 0.72, 0.16);
    m.renderOrder = 2;
    m.visible = false;
    kopf.add(m);
    return m;
  });
  return {
    setze(anzahl) {
      teile.forEach((m, i) => {
        m.visible = i < anzahl;
      });
    },
  };
}

// ── Scheine an den Stangen ──────────────────────────────────────────────────────────────────
const FLUG_S = 0.75;

/** @param {{ root: THREE.Group }} o → { setze, wurf, update, dispose } — Stange 0 = rechts, 1 = links */
export function baueGeld({ root }) {
  const g = new THREE.Group();
  root.add(g);
  const geo = new THREE.PlaneGeometry(0.3, 0.14);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: "#7fb568", roughness: 0.85, side: THREE.DoubleSide, emissive: "#2f5f2a", emissiveIntensity: 0.25 });
  const stangeX = (nr) => (nr ? -STANGE.x : STANGE.x);
  // Wo der i-te Schein einer Stange liegt: gleichmäßig über das Podest gestreut (Goldener Winkel), leicht gestapelt
  const ort = (nr, i) => {
    const w = i * 2.399963 + nr;
    const r = 0.32 + (STANGE.podestR - 0.5) * Math.sqrt(((i * 0.618034) % 1));
    return { x: stangeX(nr) + Math.sin(w) * r, y: STANGE.podestH + 0.012 + i * 0.0012, z: STANGE.z + Math.cos(w) * r, dreh: i * 1.7 };
  };
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const oben = new THREE.Vector3(0, 1, 0);
  const eins = new THREE.Vector3(1, 1, 1);
  const liegt = [0, 1].map((nr) => {
    const im = new THREE.InstancedMesh(geo, mat, GELD.max);
    for (let i = 0; i < GELD.max; i += 1) {
      const o = ort(nr, i);
      im.setMatrixAt(i, m4.compose(new THREE.Vector3(o.x, o.y, o.z), q.setFromAxisAngle(oben, o.dreh), eins));
    }
    im.count = 0;
    im.frustumCulled = false;
    im.castShadow = false;
    im.receiveShadow = false;
    g.add(im);
    return im;
  });
  // Scheine im Flug: ein kleiner Vorrat einzelner Blätter
  const fliegt = Array.from({ length: 8 }, () => {
    const m = new THREE.Mesh(geo, mat);
    m.visible = false;
    g.add(m);
    return { m, t: -1, nr: 0, von: new THREE.Vector3(), nach: new THREE.Vector3(), dreh: 0, zahl: 0 };
  });
  const soll = [0, 0];

  return {
    /** Stand vom Server: [Scheine rechts, Scheine links]. Weniger gilt sofort (jemand kam herunter), mehr erst mit der Landung. */
    setze(zahlen) {
      if (!Array.isArray(zahlen)) return;
      zahlen.forEach((n, nr) => {
        if (!liegt[nr]) return;
        soll[nr] = Math.max(0, Math.min(GELD.max, n | 0));
        const unterwegs = fliegt.some((f) => f.t >= 0 && f.nr === nr);
        if (soll[nr] < liegt[nr].count || !unterwegs) liegt[nr].count = soll[nr];
      });
    },
    /** Ein Schein fliegt von der Hand (Saalmaß) aufs Podest der Stange nr (0 | 1); zahl = so viele liegen danach. */
    wurf(nr, von, zahl) {
      const f = fliegt.find((x) => x.t < 0);
      if (!f || !liegt[nr]) {
        this.setze(nr ? [soll[0], zahl] : [zahl, soll[1]]);
        return;
      }
      const o = ort(nr, Math.max(0, Math.min(GELD.max, zahl) - 1));
      f.t = 0;
      f.nr = nr;
      f.zahl = Math.min(GELD.max, zahl);
      f.von.set(von.x, von.y, von.z);
      f.nach.set(o.x, o.y, o.z);
      f.dreh = o.dreh;
      f.m.visible = true;
      soll[nr] = f.zahl;
    },
    update(dt) {
      for (const f of fliegt) {
        if (f.t < 0) continue;
        f.t += dt;
        const p = Math.min(1, f.t / FLUG_S);
        // im Bogen hinüber, dabei flattert das Blatt und legt sich am Ende flach hin
        f.m.position.lerpVectors(f.von, f.nach, p);
        f.m.position.y += Math.sin(p * Math.PI) * 0.9;
        const flatter = (1 - p) * (1 - p);
        f.m.rotation.set(Math.sin(f.t * 19) * 1.2 * flatter, f.dreh + (1 - p) * 4, Math.cos(f.t * 15) * 1.0 * flatter);
        if (p >= 1) {
          f.t = -1;
          f.m.visible = false;
          liegt[f.nr].count = Math.max(liegt[f.nr].count, Math.min(soll[f.nr], f.zahl));
        }
      }
    },
    dispose() {
      g.removeFromParent();
      geo.dispose();
      mat.dispose();
      for (const im of liegt) im.dispose();
    },
    _liegt: () => liegt.map((im) => im.count),
  };
}

// ── Stehtisch fürs Armdrücken ───────────────────────────────────────────────────────────────
/** @param {{ root: THREE.Group, low: boolean }} o → { ziele, kreis, dispose } */
export function baueArmTisch({ root, low }) {
  const g = new THREE.Group();
  g.position.set(ARM.x, 0, ARM.z);
  root.add(g);
  const weg = [];
  const teil = (geo, m, x, y, z) => {
    weg.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = !low && m.visible !== false;
    o.receiveShadow = !low;
    g.add(o);
    return o;
  };
  // Platte und Polster leuchten leicht selbst: am Ende der Bar ist es dunkel, der Tisch war sonst kaum zu sehen
  const dunkel = new THREE.MeshStandardMaterial({ color: "#3a2416", roughness: 0.5, emissive: "#5a3418", emissiveIntensity: 0.55 });
  const messing = new THREE.MeshStandardMaterial({ color: "#c9982f", metalness: 0.7, roughness: 0.35 });
  const matte = new THREE.MeshStandardMaterial({ color: "#c23a4e", roughness: 0.7, emissive: "#c23a4e", emissiveIntensity: 0.5 });
  const zielMat = new THREE.MeshBasicMaterial({ visible: false });
  weg.push(dunkel, messing, matte, zielMat);
  teil(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24), dunkel, 0, ARM.hoch - 0.025, 0);
  teil(new THREE.CylinderGeometry(0.05, 0.05, ARM.hoch - 0.08, 10), messing, 0, (ARM.hoch - 0.08) / 2 + 0.03, 0);
  teil(new THREE.CylinderGeometry(0.3, 0.34, 0.04, 20), messing, 0, 0.02, 0);
  // zwei Polster, auf die die Ellbogen kommen — daran erkennt man, wofür der Tisch da ist
  for (const v of [-1, 1]) teil(new THREE.BoxGeometry(0.26, 0.02, 0.2), matte, 0, ARM.hoch + 0.01, v * 0.2).castShadow = false;
  // unsichtbare Ziele: die Tischhälfte samt Stehplatz je Seite
  const ziele = [0, 1].map((s) => {
    const z = teil(new THREE.BoxGeometry(1.3, 2.0, 1.25), zielMat, 0, 1.0, (s ? 1 : -1) * 0.625);
    z.userData.seite = s;
    return z;
  });
  return {
    ziele,
    /** Standfläche des Tischs (Saalmaß), um die die Blobs herumlaufen. */
    kreis: { x: ARM.x, z: ARM.z, r: 0.34 },
    dispose() {
      g.removeFromParent();
      for (const x of weg) x.dispose();
    },
  };
}
