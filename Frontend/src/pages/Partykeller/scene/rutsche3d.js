// scene/rutsche3d.js — die lange Rutsche vom Dach in den Pool (Bahn: ../rutsche.js). Eine offene Rinne mit leuchtenden
// Kanten, Stützen auf dem Dach und im Hof, in der Mitte der Wendel ein Turm im Pool mit Armen zur Rinne, oben ein
// Startturm mit Treppe auf der Dachterrasse. Keine Lampen: die Rinne leuchtet selbst (MeshBasicMaterial).
import * as THREE from "three";
import { RUTSCHE, RUTSCHE_TURM, rutscheBahn } from "../rutsche.js";
import { DACH } from "../ebenen.js";

/** Rahmen an Stützstelle i: vorn, oben (zur Senkrechten, in Kurven zur Innenseite geneigt), rechts. */
export function rutscheRahmen(b, i) {
  const T = b.vorn[i];
  let up = [-T[0] * T[1], 1 - T[1] * T[1], -T[2] * T[1]];
  const l = Math.hypot(...up) || 1;
  up = up.map((v) => v / l);
  let r = [T[1] * up[2] - T[2] * up[1], T[2] * up[0] - T[0] * up[2], T[0] * up[1] - T[1] * up[0]];
  const w = b.neigung[i];
  const c = Math.cos(w);
  const s = Math.sin(w);
  const u2 = up.map((v, k) => v * c - r[k] * s);
  r = r.map((v, k) => v * c + up[k] * s);
  return { T, U: u2, R: r };
}

export function baueRutsche({ root, low = false }) {
  const geos = [];
  const mats = [];
  const g = new THREE.Group();
  root.add(g);
  const basis = (o) => {
    const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
    mats.push(m);
    return m;
  };
  const mesh = (geo, mat, eltern = g) => {
    geos.push(geo);
    const o = new THREE.Mesh(geo, mat);
    eltern.add(o);
    return o;
  };
  const b = rutscheBahn();
  const schritt = low ? 4 : 2;
  const idx = [];
  for (let i = 0; i < b.n; i += schritt) idx.push(i);
  if (idx[idx.length - 1] !== b.n - 1) idx.push(b.n - 1);
  /** Querschnitt (Punkte [seitlich, hoch] um die Sitzfläche) entlang der Bahn ziehen. */
  const zieh = (profil, vLang = 2) => {
    const n = profil.length;
    const pos = new Float32Array(idx.length * n * 3);
    const uv = new Float32Array(idx.length * n * 2);
    idx.forEach((i, k) => {
      const { R, U } = rutscheRahmen(b, i);
      const P = b.pos[i];
      profil.forEach(([a, h], j) => {
        const o = (k * n + j) * 3;
        for (let q = 0; q < 3; q += 1) pos[o + q] = P[q] + R[q] * a + U[q] * h;
        uv[(k * n + j) * 2] = j / (n - 1);
        uv[(k * n + j) * 2 + 1] = (i * 0.25) / vLang;
      });
    });
    const ind = [];
    for (let k = 0; k < idx.length - 1; k += 1) {
      for (let j = 0; j < n - 1; j += 1) {
        const a = k * n + j;
        ind.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geo.setIndex(ind);
    return geo;
  };
  // Rinne: Halbrohr (innen hell mit Streifen, außen dunkler), 1,3 m breit
  const streifen = document.createElement("canvas");
  streifen.width = 64;
  streifen.height = 64;
  const sc = streifen.getContext("2d");
  sc.fillStyle = "#ffb21f";
  sc.fillRect(0, 0, 64, 64);
  sc.fillStyle = "#ff7a1a";
  sc.fillRect(0, 0, 64, 18);
  const streifenTex = new THREE.CanvasTexture(streifen);
  streifenTex.colorSpace = THREE.SRGBColorSpace;
  streifenTex.wrapS = streifenTex.wrapT = THREE.RepeatWrapping;
  const rinneM = basis({ map: streifenTex, side: THREE.DoubleSide });
  const R0 = 0.66;
  const profil = [];
  for (let w = 200; w <= 340; w += 14) {
    const a = (w * Math.PI) / 180;
    profil.push([Math.cos(a) * R0, R0 + Math.sin(a) * R0 - 0.02]);
  }
  mesh(zieh(profil), rinneM);
  // Leuchtkanten oben an beiden Seiten
  const kanteM = basis({ color: "#19d3c5" });
  for (const s of [-1, 1]) {
    const x = s * Math.cos((20 * Math.PI) / 180) * R0;
    const y = R0 - Math.sin((20 * Math.PI) / 180) * R0;
    mesh(zieh([[x - 0.04, y], [x, y + 0.06], [x + 0.04, y], [x, y - 0.03], [x - 0.04, y]]), kanteM);
  }
  // Stützen: über dem Dach auf das Dach, im Hof auf den Boden — nicht in der Wendel (dort tragen Arme vom Turm)
  const T = RUTSCHE_TURM;
  const stuetzen = [];
  for (let i = 8; i < b.n; i += low ? 32 : 18) {
    const P = b.pos[i];
    const inWendel = Math.hypot(P[0] - T.x, P[2] - T.z) < T.r + 1.2;
    if (inWendel) continue;
    const boden = Math.abs(P[0]) < 20.1 ? DACH.hoch - 0.07 : 0;
    const h = P[1] - 0.05 - boden;
    if (h > 0.3) stuetzen.push([P[0], boden, P[2], h]);
  }
  const stuetzGeo = new THREE.CylinderGeometry(0.09, 0.11, 1, 8).translate(0, 0.5, 0);
  geos.push(stuetzGeo);
  const stahlM = basis({ color: "#7d8796" });
  const stuetzIM = new THREE.InstancedMesh(stuetzGeo, stahlM, stuetzen.length);
  const m4 = new THREE.Matrix4();
  stuetzen.forEach(([x, y, z, h], k) => stuetzIM.setMatrixAt(k, m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1))));
  stuetzIM.frustumCulled = false;
  g.add(stuetzIM);
  // Turm in der Mitte der Wendel (steht im Becken) und Arme zur Rinne alle 60°
  const turm = mesh(new THREE.CylinderGeometry(0.32, 0.4, T.oben + 0.8, 14), basis({ color: "#e9e4d8" }));
  turm.position.set(T.x, (T.oben + 0.8) / 2 - 0.1, T.z);
  mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 14), basis({ color: "#ff3f9e" })).position.set(T.x, T.oben + 0.8, T.z);
  const armGeo = new THREE.BoxGeometry(0.1, 0.1, 1).translate(0, 0, 0.5);
  geos.push(armGeo);
  const arme = [];
  for (let i = 0; i < b.n; i += 1) {
    const P = b.pos[i];
    const d = Math.hypot(P[0] - T.x, P[2] - T.z);
    if (d > T.r + 0.3 || P[1] < 1.2) continue;
    const w = Math.atan2(P[0] - T.x, P[2] - T.z);
    if (arme.length && Math.abs(arme[arme.length - 1].i - i) < 34) continue;
    arme.push({ i, w, d, y: P[1] - 0.04 });
  }
  const armIM = new THREE.InstancedMesh(armGeo, stahlM, arme.length);
  arme.forEach((a, k) => armIM.setMatrixAt(k, m4.compose(new THREE.Vector3(T.x, a.y, T.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a.w), new THREE.Vector3(1, 1, a.d))));
  armIM.frustumCulled = false;
  g.add(armIM);
  // Startturm: Plattform über dem Dach hinter der Terrasse, Treppe hinauf (über das Geländer), Geländer, Schild
  const start = b.pos[0];
  const holzM = basis({ color: "#6b4a2e" });
  const platte = mesh(new THREE.BoxGeometry(1.6, 0.12, 1.3), holzM);
  platte.position.set(start[0] + 0.1, start[1] - 0.1, start[2]);
  for (const [dx, dz] of [[-0.7, -0.55], [0.7, -0.55], [-0.7, 0.55], [0.7, 0.55]]) {
    const pf = mesh(new THREE.CylinderGeometry(0.05, 0.05, start[1] - DACH.hoch, 6), stahlM);
    pf.position.set(start[0] + 0.1 + dx, (start[1] + DACH.hoch) / 2 - 0.1, start[2] + dz);
  }
  const STUFEN = 7;
  const treppeZ0 = start[2] + 0.65;
  const treppeZ1 = RUTSCHE.start.z + 0.9; // Fuß der Treppe auf dem Deck
  for (let s = 0; s < STUFEN; s += 1) {
    const f = (s + 1) / (STUFEN + 1);
    const stufe = mesh(new THREE.BoxGeometry(1.1, 0.06, (treppeZ1 - treppeZ0) / STUFEN), holzM);
    stufe.position.set(start[0] + 0.1, DACH.hoch + (start[1] - 0.1 - DACH.hoch) * f, treppeZ1 - (treppeZ1 - treppeZ0) * f);
  }
  for (const s of [-1, 1]) {
    const holm = new THREE.CatmullRomCurve3([new THREE.Vector3(start[0] + 0.1 + s * 0.58, DACH.hoch + 0.9, treppeZ1), new THREE.Vector3(start[0] + 0.1 + s * 0.58, start[1] + 0.85, treppeZ0)]);
    mesh(new THREE.TubeGeometry(holm, 4, 0.03, 6), kanteM);
  }
  // Schild über dem Start (leuchtet)
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const x = c.getContext("2d");
  x.font = "900 86px Rubik, Arial, sans-serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = "#ffd23f";
  x.fillText("RUTSCHE", 256, 68, 500);
  const schildTex = new THREE.CanvasTexture(c);
  schildTex.colorSpace = THREE.SRGBColorSpace;
  const schild = mesh(new THREE.PlaneGeometry(1.8, 0.45), basis({ map: schildTex, transparent: true, depthWrite: false }));
  schild.position.set(start[0] + 0.1, start[1] + 1.55, start[2] - 0.62);
  // (zur Terrasse hin lesbar)
  const schildBogen = mesh(new THREE.BoxGeometry(0.06, 1.7, 0.06), stahlM);
  schildBogen.position.set(start[0] + 0.95, start[1] + 0.75, start[2] - 0.62);
  const schildBogen2 = mesh(new THREE.BoxGeometry(0.06, 1.7, 0.06), stahlM);
  schildBogen2.position.set(start[0] - 0.75, start[1] + 0.75, start[2] - 0.62);
  // unsichtbares Ziel für E (eigenes Material: wird es verschmolzen, ginge es sonst mit anderen Zielen auf)
  const ziel = mesh(new THREE.BoxGeometry(1.6, 2.6, 2.0), new THREE.MeshBasicMaterial({ visible: false }));
  mats.push(ziel.material);
  ziel.position.set(start[0] + 0.1, DACH.hoch + 1.3, (treppeZ0 + treppeZ1) / 2);
  ziel.userData.rutsche = true;

  function dispose() {
    g.removeFromParent();
    stuetzIM.dispose();
    armIM.dispose();
    schildTex.dispose();
    streifenTex.dispose();
    for (const o of [...geos, ...mats]) o.dispose();
  }
  // Hindernisse beim Laufen: die Stützen im Hof und der Turm im Becken (auf dem Dach stehen sie hinter dem Geländer)
  const kreise = [...stuetzen.filter(([, y]) => y === 0).map(([x, , z]) => ({ x, z, r: 0.2 })), { x: T.x, z: T.z, r: 0.45 }];
  return { gruppe: g, ziel, hindernisse: { kreise }, dispose };
}
