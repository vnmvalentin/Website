// scene/feld3d.js — das Feld hinter der Stadt (seit Runde 49; was wo steht: ../feld.js) und das Riesenrad, das seit
// Runde 60 auf der Festwiese direkt hinter dem Club steht (./festwiese3d.js baut alles Übrige dort). Leuchtringe
// um die Schrauben-Serie (ein Lauflicht läuft mit dem Takt der Zeit durch sie), Lichtmasten mit Suchscheinwerfern, ein
// Riesenrad und Festzelte am Trichter, im Trichter eine Discokugel mit Lichtflecken, Heißluftballons und Lichter
// auf der Wiese.
//
// Keine Lichter (feste Zahl, docs/ARBEITSWEISE-SPIELE.md): alles leuchtet selbst (MeshBasicMaterial, Punkte). Gleiche
// Teile sind je ein Zeichenaufruf (InstancedMesh).
import * as THREE from "three";
import { BALLONS, MASTEN, RIESENRAD, RING_DICKE, RING_R, SCHRAUBE, TRICHTER_KUGEL, WIESE, ZELTE, feldRinge, zufall } from "../feld.js";
import { STADT_BODEN } from "../achterbahn.js";
import { gondelWinkel } from "../festwiese.js";
import { baueFestwiese } from "./festwiese3d.js";

/**
 * @param {{ gruppe: THREE.Object3D, low?: boolean }} o — gruppe: die Gruppe der Achterbahn (sichtbar, wenn draußen
 * gezeichnet wird oder der Zug fährt)
 */
export function baueFeld({ gruppe, low = false }) {
  const geos = [];
  const mats = [];
  const texs = [];
  const instanzen = [];
  const g = new THREE.Group();
  gruppe.add(g);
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
  const viele = (geo, mat, zahl) => {
    geos.push(geo);
    const o = new THREE.InstancedMesh(geo, mat, zahl);
    o.frustumCulled = false;
    instanzen.push(o);
    g.add(o);
    return o;
  };
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const farbe = new THREE.Color();

  // ── Leuchtringe um die Schrauben-Serie ──
  const ringX = feldRinge();
  const ringe = viele(new THREE.TorusGeometry(RING_R, RING_DICKE, 8, low ? 48 : 80), basis({ color: "#ffffff" }), ringX.length);
  const RING_FARBEN = [new THREE.Color("#ff3f9e"), new THREE.Color("#19d3c5")];
  ringX.forEach((x, k) => {
    // (der Torus liegt in xy: um y gedreht steht er quer zur Schiene, die längs x läuft)
    ringe.setMatrixAt(k, m4.compose(v.set(x, SCHRAUBE.y, SCHRAUBE.z), q.setFromEuler(e.set(0, Math.PI / 2, 0)), s3.set(1, 1, 1)));
    ringe.setColorAt(k, RING_FARBEN[k % 2]);
  });

  // ── Lichtmasten mit Suchscheinwerfern ──
  const mastM = basis({ color: "#2a2e38" });
  const masten = viele(new THREE.CylinderGeometry(0.25, 0.4, 1, 8).translate(0, 0.5, 0), mastM, MASTEN.length);
  const koepfe = viele(new THREE.CylinderGeometry(0.7, 0.9, 1.2, 12), basis({ color: "#fff6d8" }), MASTEN.length);
  MASTEN.forEach((m, k) => masten.setMatrixAt(k, m4.compose(v.set(m.x, STADT_BODEN, m.z), q.identity(), s3.set(1, m.h, 1))));
  // Lichtkegel: offener Kegel, Spitze im Scheinwerfer, 140 m lang; hell am Scheinwerfer, nach oben auslaufend (ohne
  // den Verlauf sahen sie im Prüfstand aus wie graue Stangen)
  const verlauf = (() => {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 128;
    const x = c.getContext("2d");
    const v2 = x.createLinearGradient(0, 0, 0, 128);
    v2.addColorStop(0, "#ffffff");
    v2.addColorStop(0.35, "#5a5a5a");
    v2.addColorStop(1, "#000000");
    x.fillStyle = v2;
    x.fillRect(0, 0, 4, 128);
    const tx = new THREE.CanvasTexture(c);
    texs.push(tx);
    return tx;
  })();
  // (UV der Seite: v = 1 an der Spitze — das Bild oben, also hell am Scheinwerfer)
  const strahlGeo = new THREE.ConeGeometry(9, 140, 20, 1, true).translate(0, -70, 0).rotateX(Math.PI);
  const strahlM = basis({ color: "#ffffff", map: verlauf, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const strahlen = viele(strahlGeo, strahlM, MASTEN.length);
  const strahlFarben = ["#7fd8ff", "#ff7ccf", "#6fffe0", "#ffe27a"].map((c) => new THREE.Color(c));
  MASTEN.forEach((_, k) => strahlen.setColorAt(k, strahlFarben[k % strahlFarben.length]));

  // ── Riesenrad (seit Runde 60 auf der Festwiese hinter dem Club, ../feld.js RIESENRAD; die Füße stehen dort auf der
  // Wiese bei y 0 statt auf dem Boden der Stadt) ──
  const R = RIESENRAD;
  const rad = new THREE.Group();
  rad.position.set(R.x, R.mitte, R.z);
  g.add(rad);
  // (dunkler und die Speichen schlanker seit Runde 59: aus der Gondel ganz oben laufen sie dicht an einem vorbei)
  const stahlM = basis({ color: "#98a2b3" });
  for (const dz of [-1.6, 1.6]) {
    const kranz = mesh(new THREE.TorusGeometry(R.r, 0.32, 6, low ? 48 : 96), stahlM, rad);
    kranz.position.z = dz;
  }
  const speichen = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, R.r * 2, 0.08), stahlM, 16);
  geos.push(speichen.geometry);
  instanzen.push(speichen);
  for (let k = 0; k < 16; k += 1) speichen.setMatrixAt(k, m4.compose(v.set(0, 0, k < 8 ? -1.6 : 1.6), q.setFromEuler(e.set(0, 0, ((k % 8) / 8) * Math.PI)), s3.set(1, 1, 1)));
  rad.add(speichen);
  mesh(new THREE.CylinderGeometry(1.1, 1.1, 4.4, 16).rotateX(Math.PI / 2), basis({ color: "#30343e" }), rad);
  // Lichter auf dem Kranz (drehen mit)
  const kranzLichter = new Float32Array((low ? 48 : 96) * 3);
  const kranzFarben = new Float32Array(kranzLichter.length);
  for (let k = 0; k < kranzLichter.length / 3; k += 1) {
    const a = (k / (kranzLichter.length / 3)) * Math.PI * 2;
    kranzLichter.set([Math.cos(a) * (R.r + 0.4), Math.sin(a) * (R.r + 0.4), k % 2 ? 1.7 : -1.7], k * 3);
    farbe.set(["#ff3f9e", "#ffcf3a", "#19d3c5"][k % 3]);
    kranzFarben.set([farbe.r, farbe.g, farbe.b], k * 3);
  }
  const punktTex = (() => {
    const c = document.createElement("canvas");
    c.width = 32;
    c.height = 32;
    const x = c.getContext("2d");
    const v2 = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    v2.addColorStop(0, "rgba(255,255,255,1)");
    v2.addColorStop(0.4, "rgba(255,255,255,0.6)");
    v2.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = v2;
    x.fillRect(0, 0, 32, 32);
    const t = new THREE.CanvasTexture(c);
    texs.push(t);
    return t;
  })();
  const punkte = (pos, col, groesse, eltern) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geos.push(geo);
    const m = new THREE.PointsMaterial({ size: groesse, sizeAttenuation: false, map: punktTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    mats.push(m);
    const p = new THREE.Points(geo, m);
    p.frustumCulled = false;
    eltern.add(p);
    return p;
  };
  punkte(kranzLichter, kranzFarben, 5, rad);
  // Gestell: zwei Böcke (je zwei schräge Beine) bis zur Nabe
  const beinGeo = new THREE.BoxGeometry(0.5, 1, 0.5).translate(0, 0.5, 0);
  geos.push(beinGeo);
  for (const dz of [-3, 3]) {
    for (const sx of [-1, 1]) {
      const fuss = new THREE.Vector3(R.x + sx * 9, 0, R.z + dz);
      const nabe = new THREE.Vector3(R.x, R.mitte, R.z + dz * 0.6);
      const d = nabe.clone().sub(fuss);
      const bein = new THREE.Mesh(beinGeo, mastM);
      bein.position.copy(fuss);
      bein.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      bein.scale.y = d.length();
      g.add(bein);
    }
  }
  // Gondeln: seit Runde 59 offen und zum Mitfahren — gebaut in ./festwiese3d.js (dort auch Wiese, Buden, Schießbude)
  const wiese = baueFestwiese({ g, low });

  // ── Festzelte: gestreifte Spitzdächer auf einem niedrigen Rund, dazu ein Wimpel ──
  for (const z of ZELTE) {
    const dach = new THREE.ConeGeometry(z.r, z.h * 0.55, 16, 1, true).toNonIndexed();
    const wand = new THREE.CylinderGeometry(z.r, z.r, z.h * 0.45, 16, 1, true).toNonIndexed();
    const c1 = new THREE.Color(z.farbe);
    const c2 = new THREE.Color("#f4f1ea");
    for (const geo of [dach, wand]) {
      const p = geo.attributes.position;
      const col = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i += 3) {
        // Streifen nach dem Winkel der Fläche
        const a = Math.atan2(p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2), p.getX(i) + p.getX(i + 1) + p.getX(i + 2));
        const c = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 16) % 2 ? c1 : c2;
        for (let k = 0; k < 3; k += 1) col.set([c.r, c.g, c.b], (i + k) * 3);
      }
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    }
    const zeltM = basis({ vertexColors: true, side: THREE.DoubleSide });
    const w = mesh(wand, zeltM);
    w.position.set(z.x, STADT_BODEN + (z.h * 0.45) / 2, z.z);
    const d = mesh(dach, zeltM);
    d.position.set(z.x, STADT_BODEN + z.h * 0.45 + (z.h * 0.55) / 2, z.z);
    const stange = mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), mastM);
    stange.position.set(z.x, STADT_BODEN + z.h + 1.1, z.z);
    const wimpel = mesh(new THREE.PlaneGeometry(1.4, 0.7).translate(0.7, 0, 0), basis({ color: z.farbe, side: THREE.DoubleSide }));
    wimpel.position.set(z.x, STADT_BODEN + z.h + 1.9, z.z);
    // Eingang: ein warm leuchtendes Rechteck auf der Seite zum Trichter
    const tuer = mesh(new THREE.PlaneGeometry(z.r * 0.5, z.h * 0.35), basis({ color: "#ffd9a0", side: THREE.DoubleSide }));
    tuer.position.set(z.x, STADT_BODEN + z.h * 0.18, z.z + z.r + 0.05);
  }

  // ── Discokugel im Trichter ──
  const K = TRICHTER_KUGEL;
  const kugelTex = (() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const x = c.getContext("2d");
    for (let i = 0; i < 32; i += 1) {
      for (let j = 0; j < 16; j += 1) {
        const h = 150 + Math.floor(zufall(i * 17 + j * 3) * 105);
        x.fillStyle = zufall(i * 5 + j * 11) > 0.93 ? "#ffffff" : `rgb(${h - 20}, ${h - 10}, ${h + 0})`;
        x.fillRect(i * 8 + 0.5, j * 8 + 0.5, 7, 7);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    texs.push(t);
    return t;
  })();
  const kugel = mesh(new THREE.SphereGeometry(K.r, 32, 16), basis({ map: kugelTex }));
  kugel.position.set(K.x, K.y, K.z);
  // Lichtflecken der Kugel: Punkte auf einer großen Kugelschale, drehen mit ihr
  const FLECKEN = low ? 60 : 160;
  const fleckPos = new Float32Array(FLECKEN * 3);
  const fleckCol = new Float32Array(FLECKEN * 3);
  for (let k = 0; k < FLECKEN; k += 1) {
    const a = zufall(k * 1.7) * Math.PI * 2;
    const b = Math.acos(1 - 2 * zufall(k * 2.9));
    const r = 14 + zufall(k * 4.3) * 5;
    fleckPos.set([Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r * 0.6, Math.sin(b) * Math.sin(a) * r], k * 3);
    farbe.setHSL(zufall(k * 6.1), 0.6, 0.75);
    fleckCol.set([farbe.r, farbe.g, farbe.b], k * 3);
  }
  const flecken = new THREE.Group();
  flecken.position.copy(kugel.position);
  g.add(flecken);
  punkte(fleckPos, fleckCol, 4, flecken);

  // ── Heißluftballons ──
  const ballonForm = [];
  for (let k = 0; k <= 16; k += 1) {
    const t = k / 16;
    // unten schmal (Brennerring), oben rund
    const y = -1.3 + t * 2.2;
    const r = t < 0.55 ? 0.28 + (t / 0.55) * 0.72 : Math.sqrt(Math.max(0, 1 - ((t - 0.55) / 0.45) ** 2)) * 1.0;
    ballonForm.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  const huellen = viele(new THREE.LatheGeometry(ballonForm, 16), basis({ color: "#ffffff" }), BALLONS.length);
  const koerbe = viele(new THREE.BoxGeometry(0.5, 0.45, 0.5), basis({ color: "#8a5a2b" }), BALLONS.length);
  BALLONS.forEach((b, k) => huellen.setColorAt(k, farbe.set(b.farbe)));
  const flammen = viele(new THREE.SphereGeometry(0.18, 8, 6), basis({ color: "#ffb347" }), BALLONS.length);

  // ── Lichter auf der Wiese ──
  const W = WIESE;
  const zahl = low ? Math.round(W.zahl / 3) : W.zahl;
  const wPos = new Float32Array(zahl * 3);
  const wCol = new Float32Array(zahl * 3);
  for (let k = 0; k < zahl; k += 1) {
    const px = W.x0 + zufall(k * 1.31) * (W.x1 - W.x0);
    const pz = W.z0 + zufall(k * 3.71) * (W.z1 - W.z0);
    wPos.set([px, STADT_BODEN + 1 + zufall(k * 2.17) * 1.2, pz], k * 3);
    farbe.setHSL([0.92, 0.48, 0.13, 0.75, 0.0][k % 5], 0.85, 0.62);
    wCol.set([farbe.r, farbe.g, farbe.b], k * 3);
  }
  const wiesenLichter = punkte(wPos, wCol, 3, g);

  // uhr: Serverzeit (ms) — das Riesenrad dreht sich danach (alle sehen dieselbe Stellung, man fährt darin mit);
  // kamera: Ort der Kamera
  function update(dt, time, uhr = null, kamera = null) {
    if (!gruppe.visible) return;
    // Lauflicht durch die Ringe (eine Welle in 2,4 s von vorn nach hinten)
    ringX.forEach((_, k) => {
      const w = 0.5 + 0.5 * Math.sin(time * 2.6 - k * 0.55);
      ringe.setColorAt(k, farbe.copy(RING_FARBEN[k % 2]).multiplyScalar(0.35 + 0.65 * w));
    });
    ringe.instanceColor.needsUpdate = true;
    // Suchscheinwerfer schwenken über den Himmel
    MASTEN.forEach((m, k) => {
      const kipp = 0.35 + 0.25 * Math.sin(time * 0.31 + k * 1.7);
      const dreh = time * (k % 2 ? 0.23 : -0.19) + k * 0.9;
      q.setFromEuler(e.set(kipp, dreh, 0, "YXZ"));
      v.set(m.x, STADT_BODEN + m.h + 0.4, m.z);
      strahlen.setMatrixAt(k, m4.compose(v, q, s3.set(1, 1, 1)));
      koepfe.setMatrixAt(k, m4.compose(v, q, s3.set(1, 1, 1)));
    });
    strahlen.instanceMatrix.needsUpdate = true;
    koepfe.instanceMatrix.needsUpdate = true;
    // Riesenrad dreht sich (eine Runde in gut einer Minute) nach der Serverzeit; die Gondeln hängen senkrecht
    const uhrJetzt = uhr ?? time * 1000;
    rad.rotation.z = gondelWinkel(0, uhrJetzt);
    wiese.update(dt, time, uhrJetzt, kamera);
    // Discokugel und ihre Flecken drehen sich
    kugel.rotation.y = time * 0.5;
    flecken.rotation.y = time * 0.5;
    // Ballons treiben und schaukeln leicht, der Brenner flackert
    BALLONS.forEach((b, k) => {
      const x = b.x + Math.sin(time * 0.05 + b.w) * 12;
      const y = b.y + Math.sin(time * 0.21 + b.w) * 1.5;
      const z = b.z + Math.cos(time * 0.04 + b.w) * 8;
      q.setFromEuler(e.set(Math.sin(time * 0.4 + b.w) * 0.04, 0, Math.cos(time * 0.33 + b.w) * 0.04));
      huellen.setMatrixAt(k, m4.compose(v.set(x, y, z), q, s3.setScalar(b.r)));
      koerbe.setMatrixAt(k, m4.compose(v.set(x, y - b.r * 1.55, z), q, s3.setScalar(b.r * 0.5)));
      const an = Math.sin(time * 1.3 + b.w * 3) > 0.6 ? 1 : 0.001;
      flammen.setMatrixAt(k, m4.compose(v.set(x, y - b.r * 1.3, z), q, s3.setScalar(b.r * 0.5 * an)));
    });
    huellen.instanceMatrix.needsUpdate = true;
    koerbe.instanceMatrix.needsUpdate = true;
    flammen.instanceMatrix.needsUpdate = true;
    wiesenLichter.material.opacity = 0.75 + 0.25 * Math.sin(time * 1.7);
  }

  function dispose() {
    wiese.dispose();
    g.removeFromParent();
    for (const x of [...geos, ...mats, ...texs]) x.dispose();
    for (const im of instanzen) im.dispose();
  }
  return { gruppe: g, update, dispose, wiese };
}
