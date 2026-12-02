// scene/tornado3d.js — der Trichter des Tornados über der Tanzfläche (../tornado.js). Staub als Teilchen auf einem
// gedrehten Kegel (unten schmal und schnell, oben breit und langsamer), dazu Becher und Fetzen, die mitkreisen, und ein
// Staubring am Boden. Drei Zeichenaufrufe, nur sichtbar, solange der Tornado läuft. Keine Lichter.
import * as THREE from "three";
import { TORNADO } from "../tornado.js";

function rundTextur() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d");
  const v = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  v.addColorStop(0, "rgba(255,255,255,1)");
  v.addColorStop(0.5, "rgba(255,255,255,0.5)");
  v.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = v;
  x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** @param {{ eltern: THREE.Object3D, low?: boolean, hoehe?: number }} o → { gruppe, update(dt, time, staerke, farbe), dispose } */
export function baueTornado({ eltern, low = false, hoehe = 7.2 }) {
  const g = new THREE.Group();
  g.position.set(TORNADO.mitte.x, 0, TORNADO.mitte.z);
  g.visible = false;
  eltern.add(g);
  const tex = rundTextur();
  const N = low ? 600 : 1600;
  const teil = Array.from({ length: N }, () => ({ u: Math.random(), w: Math.random() * Math.PI * 2, r: 0.75 + Math.random() * 0.5, tempo: 0.85 + Math.random() * 0.3 }));
  const pos = new Float32Array(N * 3);
  const farbe = new Float32Array(N * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(farbe, 3));
  const mat = new THREE.PointsMaterial({ map: tex, size: 0.55, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false });
  const staub = new THREE.Points(geo, mat);
  staub.frustumCulled = false;
  g.add(staub);
  // Becher und Fetzen
  const DING = low ? 18 : 40;
  const dingGeo = new THREE.BoxGeometry(0.16, 0.22, 0.16);
  const dingMat = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
  const dinge = new THREE.InstancedMesh(dingGeo, dingMat, DING);
  dinge.frustumCulled = false;
  const dingTeil = Array.from({ length: DING }, (_, i) => ({ u: 0.1 + Math.random() * 0.8, w: Math.random() * Math.PI * 2, f: new THREE.Color().setHSL(Math.random(), 0.8, 0.6), i }));
  dingTeil.forEach((d) => dinge.setColorAt(d.i, d.f));
  g.add(dinge);
  // Staubring am Boden
  const RING = low ? 140 : 320;
  const ringPos = new Float32Array(RING * 3);
  const ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute("position", new THREE.BufferAttribute(ringPos, 3));
  const ringMat = new THREE.PointsMaterial({ map: tex, size: 0.9, color: "#8d8796", transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false });
  const ring = new THREE.Points(ringGeo, ringMat);
  ring.frustumCulled = false;
  g.add(ring);
  const ringTeil = Array.from({ length: RING }, () => ({ w: Math.random() * Math.PI * 2, r: 1.5 + Math.random() * 2.5, y: Math.random() * 0.8 }));
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3(1, 1, 1);
  const grau = new THREE.Color("#5d5866");
  const hell = new THREE.Color("#c9c2d4");
  const c = new THREE.Color();
  /** Radius des Trichters in der Höhe u (0 unten … 1 oben). */
  const radius = (u, st) => (0.45 + 3.4 * u ** 1.5) * (0.4 + 0.6 * st);

  return {
    gruppe: g,
    /** Jedes Bild. staerke 0…1 (../tornado.js tornadoStaerke), licht: Farbe der Stimmung (tönt den Staub leicht). */
    update(dt, time, staerke, licht) {
      g.visible = staerke > 0.01;
      if (!g.visible) return;
      for (let i = 0; i < N; i += 1) {
        const p = teil[i];
        // jedes Teilchen steigt langsam und kreist — unten schneller als oben
        p.u = (p.u + dt * 0.18 * p.tempo) % 1;
        p.w += dt * (7 - 4 * p.u) * p.tempo;
        const r = radius(p.u, staerke) * p.r;
        const sichtbar = i < N * staerke;
        pos[i * 3] = Math.sin(p.w) * r + Math.sin(time * 1.3 + p.u * 4) * 0.4 * p.u;
        pos[i * 3 + 1] = sichtbar ? p.u * hoehe * (0.6 + 0.4 * staerke) : -50;
        pos[i * 3 + 2] = Math.cos(p.w) * r + Math.cos(time * 1.1 + p.u * 4) * 0.4 * p.u;
        c.copy(grau).lerp(hell, 0.5 + 0.5 * Math.sin(p.w * 2)).lerp(licht, 0.18);
        farbe[i * 3] = c.r;
        farbe[i * 3 + 1] = c.g;
        farbe[i * 3 + 2] = c.b;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
      for (const d of dingTeil) {
        d.w += dt * (5.5 - 3 * d.u);
        const r = radius(d.u, staerke) * 0.85;
        v.set(Math.sin(d.w) * r, d.u * hoehe * staerke, Math.cos(d.w) * r);
        q.setFromEuler(e.set(time * 3 + d.i, time * 2.3 + d.i, 0));
        dinge.setMatrixAt(d.i, m4.compose(v, q, s.setScalar(staerke)));
      }
      dinge.instanceMatrix.needsUpdate = true;
      ringTeil.forEach((p, i) => {
        p.w += dt * 2.2;
        ringPos[i * 3] = Math.sin(p.w) * p.r * (0.5 + 0.5 * staerke);
        ringPos[i * 3 + 1] = p.y * staerke;
        ringPos[i * 3 + 2] = Math.cos(p.w) * p.r * (0.5 + 0.5 * staerke);
      });
      ringGeo.attributes.position.needsUpdate = true;
      mat.opacity = 0.55 * Math.min(1, staerke * 1.5);
      ringMat.opacity = 0.4 * staerke;
    },
    dispose() {
      g.removeFromParent();
      for (const x of [geo, mat, dingGeo, dingMat, ringGeo, ringMat, tex]) x.dispose();
    },
  };
}
