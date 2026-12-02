// scene/flut3d.js — das Wasser im Saal bei der Flut (../flut.js): eine Wasserfläche über den ganzen Saal mit
// wandernden Wellen (die Party-Lichter glänzen darauf), der Schwall durch die Eingangstür, Schwimmtiere und Ringe um
// jeden, der durchs Wasser watet. Unsichtbar, solange kein Wasser steht. Keine Lichter.
import * as THREE from "three";
import { FLUT, SCHWIMMTIERE, tierLage } from "../flut.js";

function wellenTextur() {
  // Normalen aus einem weichen Wellenmuster (nahtlos): hell/dunkel → Neigung
  const n = 256;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const x = c.getContext("2d");
  const bild = x.createImageData(n, n);
  const h = (i, k) => Math.sin((i / n) * Math.PI * 6 + Math.sin((k / n) * Math.PI * 4) * 1.5) + Math.sin((k / n) * Math.PI * 8 + Math.cos((i / n) * Math.PI * 2) * 2) * 0.6;
  for (let k = 0; k < n; k += 1) {
    for (let i = 0; i < n; i += 1) {
      const dx = h(i + 1, k) - h(i - 1, k);
      const dz = h(i, k + 1) - h(i, k - 1);
      const o = (k * n + i) * 4;
      bild.data[o] = 128 + dx * 40;
      bild.data[o + 1] = 128 + dz * 40;
      bild.data[o + 2] = 255;
      bild.data[o + 3] = 255;
    }
  }
  x.putImageData(bild, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(8, 6);
  return t;
}

/** @param {{ eltern: THREE.Object3D, halbX: number, halbZ: number, low?: boolean }} o → { update(dt, time, o), dispose } */
export function baueFlut({ eltern, halbX, halbZ, low = false }) {
  const g = new THREE.Group();
  g.visible = false;
  eltern.add(g);
  const weg = [];
  const wellen = wellenTextur();
  weg.push(wellen);
  const wasserM = new THREE.MeshStandardMaterial({ color: "#1d6f86", roughness: 0.12, metalness: 0.35, normalMap: wellen, normalScale: new THREE.Vector2(0.6, 0.6), transparent: true, opacity: 0.62, emissive: "#0c3440", emissiveIntensity: 0.5, depthWrite: false });
  weg.push(wasserM);
  const wasser = new THREE.Mesh(new THREE.PlaneGeometry(halbX * 2 - 0.1, halbZ * 2 - 0.1), wasserM);
  weg.push(wasser.geometry);
  wasser.rotation.x = -Math.PI / 2;
  wasser.renderOrder = 2; // (nach den Figuren: sie stehen sichtbar im Wasser)
  g.add(wasser);
  // Schwall durch die Tür: ein Vorhang aus Wasser von der Oberkante der Tür herunter, mit Schaum unten
  const strahlC = document.createElement("canvas");
  strahlC.width = 64;
  strahlC.height = 256;
  {
    const x = strahlC.getContext("2d");
    x.clearRect(0, 0, 64, 256);
    for (let i = 0; i < 90; i += 1) {
      x.fillStyle = `rgba(220,240,255,${0.15 + Math.random() * 0.35})`;
      x.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 2, 20 + Math.random() * 60);
    }
  }
  const strahlTex = new THREE.CanvasTexture(strahlC);
  strahlTex.wrapT = THREE.RepeatWrapping;
  weg.push(strahlTex);
  const strahlM = new THREE.MeshBasicMaterial({ map: strahlTex, color: "#cfefff", transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  weg.push(strahlM);
  const strahl = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.0), strahlM);
  weg.push(strahl.geometry);
  strahl.position.set(FLUT.tuer.x, 1.5, halbZ - 0.15);
  strahl.rotation.x = 0.25; // (kippt in den Saal: es schießt herein)
  g.add(strahl);
  // Schwimmtiere
  const farbe = (f) => {
    const m = new THREE.MeshStandardMaterial({ color: f, roughness: 0.35, emissive: f, emissiveIntensity: 0.35 });
    weg.push(m);
    return m;
  };
  const gelb = farbe("#ffd23f");
  const orange = farbe("#ff8a1f");
  const rosa = farbe("#ff7fbf");
  const rot = farbe("#e23b3b");
  const weiss = farbe("#f4efe6");
  const form = (geo, m, x, y, z, eltern) => {
    weg.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    eltern.add(o);
    return o;
  };
  const tiere = SCHWIMMTIERE.map((t) => {
    const k = new THREE.Group();
    g.add(k);
    // Kopf nach +z (vorn): wer drinsitzt, schaut in dieselbe Richtung (seit dem 29.11.2026; man sitzt hinten auf dem
    // Rücken der Ente, beim Flamingo ragt der Hals vorn vor einem auf, nicht mehr durchs Gesicht)
    if (t.art === "ente") {
      form(new THREE.SphereGeometry(0.42, 16, 12), gelb, 0, 0.12, 0.1, k).scale.set(1, 0.7, 1.25);
      form(new THREE.SphereGeometry(0.26, 14, 10), gelb, 0, 0.56, 0.66, k);
      form(new THREE.ConeGeometry(0.1, 0.24, 10), orange, 0, 0.53, 0.94, k).rotation.x = Math.PI / 2;
    } else if (t.art === "ring") {
      for (let i = 0; i < 6; i += 1) {
        const b = form(new THREE.TorusGeometry(0.55, 0.2, 10, 8, Math.PI / 3), i % 2 ? weiss : rot, 0, 0.08, 0, k);
        b.rotation.set(Math.PI / 2, 0, (i * Math.PI) / 3);
      }
    } else {
      form(new THREE.TorusGeometry(0.5, 0.22, 10, 20), rosa, 0, 0.08, 0, k).rotation.x = Math.PI / 2;
      const hals = form(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.12, 0.55), new THREE.Vector3(0, 0.6, 0.68), new THREE.Vector3(0, 0.86, 0.64), new THREE.Vector3(0, 0.92, 0.78)]), 16, 0.07, 8), rosa, 0, 0, 0, k);
      hals.castShadow = false;
      form(new THREE.SphereGeometry(0.13, 12, 10), rosa, 0, 0.92, 0.8, k);
      form(new THREE.ConeGeometry(0.05, 0.18, 8), orange, 0, 0.86, 0.94, k).rotation.x = Math.PI / 2 + 0.6;
    }
    return k;
  });
  // Ringe um Watende (wiederverwendet: 24 Stück)
  const RINGE = low ? 10 : 24;
  const ringGeo = new THREE.RingGeometry(0.35, 0.42, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const ringM = new THREE.MeshBasicMaterial({ color: "#dff6ff", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  weg.push(ringGeo, ringM);
  const ringe = new THREE.InstancedMesh(ringGeo, ringM, RINGE);
  ringe.frustumCulled = false;
  ringe.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(RINGE * 3), 3);
  g.add(ringe);
  const ringZustand = Array.from({ length: RINGE }, () => ({ t: 9, x: 0, z: 0 }));
  let ringNr = 0;
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const schwarz = new THREE.Color();
  const zuletzt = new Map(); // id → Zeit des letzten Rings
  return {
    /**
     * Jedes Bild. sek: Sekunden seit dem Start (null: keine Flut), pegel/schwall aus ../flut.js, waten: [{ id, x, z,
     * geht }] — wer im Wasser steht.
     */
    update(dt, time, { sek = null, pegel = 0, schwall = 0, waten = [], lagen = null } = {}) {
      g.visible = sek !== null && (pegel > 0.01 || schwall > 0.01);
      if (!g.visible) return;
      wasser.position.y = pegel;
      wasser.visible = pegel > 0.01;
      wellen.offset.set(time * 0.02, time * 0.013);
      strahl.visible = schwall > 0.01;
      strahlM.opacity = 0.85 * schwall;
      strahlTex.offset.y = (time * 2.6) % 1;
      tiere.forEach((k, i) => {
        // (lagen: von der Szene — wer drin sitzt oder wo es nach dem Aussteigen treibt; sonst der feste Weg)
        const l = lagen?.[i] || tierLage(sek, i);
        k.visible = l.sichtbar;
        if (!l.sichtbar) return;
        k.position.set(l.x, l.y + 0.03 * Math.sin(time * 2 + i), l.z);
        k.rotation.set(0.06 * Math.sin(time * 1.7 + i), l.dreh, 0.06 * Math.cos(time * 1.3 + i));
      });
      // Ringe: wer watet, zieht alle 0,35 s einen; jeder wächst und verblasst in 1,2 s
      for (const w of waten) {
        if (!w.geht || time - (zuletzt.get(w.id) || 0) < 0.35) continue;
        zuletzt.set(w.id, time);
        const r = ringZustand[ringNr % RINGE];
        ringNr += 1;
        Object.assign(r, { t: 0, x: w.x, z: w.z });
      }
      ringZustand.forEach((r, i) => {
        r.t += dt;
        const a = r.t < 1.2 ? 1 - r.t / 1.2 : 0;
        const gross = 1 + r.t * 2.2;
        ringe.setMatrixAt(i, m4.compose(v.set(r.x, pegel + 0.01, r.z), q, s3.set(gross, 1, gross)));
        ringe.setColorAt(i, schwarz.setScalar(0.6 * a));
      });
      ringe.instanceMatrix.needsUpdate = true;
      ringe.instanceColor.needsUpdate = true;
    },
    dispose() {
      g.removeFromParent();
      for (const x of weg) x.dispose();
    },
  };
}
