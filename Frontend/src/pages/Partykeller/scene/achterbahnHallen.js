// scene/achterbahnHallen.js — die zwei Hallen der Achterbahn, die mit Runde 38 dazukamen (Maße: ../achterbahn.js
// HALLEN): die Lava-Höhle (offene Schiene über einem Lavasee, Felssäulen, Lavafälle, Feuerstöße neben der Schiene,
// aufsteigende Glut) und der Weltraum (Sterne, Erde unter der Schiene, Ringplanet, Mond, Nebel, Raumstation,
// treibende Brocken — hier schweben die Fahrgäste). Dazu baueWaende: die undurchsichtige Hülle einer Halle mit Löchern,
// durch die die Röhre hereinkommt (auch für die Unterwasser-Halle in scene/achterbahn3d.js).
//
// Keine Lichter (feste Zahl): alles leuchtet selbst (MeshBasicMaterial); Feuer, Glut und Sterne sind Punkte in einem
// Zeichenaufruf je Art. Gezeichnet wird eine Halle nur, solange der Zug in ihrer Nähe unter der Erde ist.
import * as THREE from "three";
import { HALLEN, ROEHRE, hallenLoecher, strecke } from "../achterbahn.js";

const zufall = (n) => {
  const w = Math.sin(n * 12.9898 + 3.7) * 43758.5453;
  return w - Math.floor(w);
};

/**
 * Hülle einer Halle: Decke, (Boden), vier Wände — wo die Röhre hindurchgeht, ist ein Loch (../achterbahn.js
 * hallenLoecher). faerbe(geo) gibt Farben an den Ecken (z. B. nach der Tiefe), mesh(geo, mat, eltern) legt an.
 */
export function baueWaende(h, gruppe, mat, mesh, faerbe = (g) => g, { boden = true, decke = true } = {}) {
  const loecher = hallenLoecher().filter((l) => l.halle === h.name);
  const wx = (h.x0 + h.x1) / 2;
  const wz = (h.z0 + h.z1) / 2;
  if (decke) mesh(faerbe(new THREE.PlaneGeometry(h.x1 - h.x0, h.z1 - h.z0).rotateX(Math.PI / 2).translate(wx, h.oben, wz)), mat, gruppe);
  if (boden) mesh(faerbe(new THREE.PlaneGeometry(h.x1 - h.x0, h.z1 - h.z0).rotateX(-Math.PI / 2).translate(wx, h.unten, wz)), mat, gruppe);
  for (const [achse, wert] of [["x", h.x0], ["x", h.x1], ["z", h.z0], ["z", h.z1]]) {
    const [a0, a1] = achse === "x" ? [h.z0, h.z1] : [h.x0, h.x1];
    const form = new THREE.Shape();
    form.moveTo(a0, h.unten);
    form.lineTo(a1, h.unten);
    form.lineTo(a1, h.oben);
    form.lineTo(a0, h.oben);
    form.closePath();
    for (const l of loecher) {
      if (l.achse !== achse || l.wert !== wert) continue;
      const pfad = new THREE.Path();
      l.punkte.forEach(([a, y], i) => (i ? pfad.lineTo(a, y) : pfad.moveTo(a, y)));
      pfad.closePath();
      form.holes.push(pfad);
    }
    const g = new THREE.ShapeGeometry(form);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 1) {
      const a = p.getX(i);
      const y = p.getY(i);
      if (achse === "x") p.setXYZ(i, wert, y, a);
      else p.setXYZ(i, a, y, wert);
    }
    g.computeVertexNormals();
    mesh(faerbe(g), mat, gruppe);
  }
}

/** Farben an den Ecken nach der Höhe: von `unten` (Farbe a) nach `oben` (Farbe b). */
export function faerbeNachHoehe(unten, oben, a, b) {
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  const c = new THREE.Color();
  return (geo) => {
    const pos = geo.attributes.position;
    const f = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i += 1) {
      c.copy(ca).lerp(cb, Math.max(0, Math.min(1, (pos.getY(i) - unten) / (oben - unten))));
      f.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(f, 3));
    return geo;
  };
}

function leinwand(b, h, malen) {
  const c = document.createElement("canvas");
  c.width = b;
  c.height = h;
  malen(c.getContext("2d"), b, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** Weiche runde Punkt-Textur (sonst sind Punkte Quadrate). */
function punktTextur() {
  return leinwand(64, 64, (x, b) => {
    const v = x.createRadialGradient(b / 2, b / 2, 0, b / 2, b / 2, b / 2);
    v.addColorStop(0, "rgba(255,255,255,1)");
    v.addColorStop(0.35, "rgba(255,255,255,0.8)");
    v.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = v;
    x.fillRect(0, 0, b, b);
  });
}

/** Wie weit liegt (x, y, z) von der Strecke? (für Säulen, Brocken, Feuer: nicht in den Zug stellen) */
function abstandZurStrecke(x, y, z) {
  const st = strecke();
  let d = Infinity;
  for (let i = 0; i < st.n; i += 4) d = Math.min(d, Math.hypot(st.pos[i][0] - x, st.pos[i][1] + 1.5 - y, st.pos[i][2] - z));
  return d;
}

// ════════════════════════════ Lava-Höhle ════════════════════════════
export function baueLava({ root, low = false }) {
  const h = HALLEN.find((x) => x.name === "lava");
  const geos = [];
  const mats = [];
  const texs = [];
  const g = new THREE.Group();
  g.visible = false;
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
  const wx = (h.x0 + h.x1) / 2;
  const wz = (h.z0 + h.z1) / 2;
  // Fels: dunkel mit glühenden Rissen (Textur je 14 m), unten rot vom Licht der Lava
  const fels = leinwand(256, 256, (x, b) => {
    x.fillStyle = "#2a1a14";
    x.fillRect(0, 0, b, b);
    for (let i = 0; i < 900; i += 1) {
      const gr = 20 + Math.floor(zufall(i) * 30);
      x.fillStyle = `rgb(${gr + 8}, ${gr}, ${gr - 4})`;
      x.fillRect(zufall(i * 3.1) * b, zufall(i * 5.7) * b, 3 + zufall(i * 7) * 6, 3 + zufall(i * 9) * 6);
    }
    x.strokeStyle = "#ff6a1a";
    x.lineWidth = 2;
    for (let i = 0; i < 9; i += 1) {
      x.beginPath();
      let px = zufall(i * 11) * b;
      let py = zufall(i * 13) * b;
      x.moveTo(px, py);
      for (let k = 0; k < 6; k += 1) {
        px += (zufall(i * 17 + k) - 0.5) * 50;
        py += (zufall(i * 19 + k) - 0.3) * 40;
        x.lineTo(px, py);
      }
      x.stroke();
    }
  });
  fels.wrapS = fels.wrapT = THREE.RepeatWrapping;
  fels.repeat.set(1 / 14, 1 / 14);
  texs.push(fels);
  const wandM = basis({ map: fels, vertexColors: true, side: THREE.DoubleSide });
  // (Decke und Wände: die Textur läuft in Metern — ShapeGeometry legt die Koordinaten der Form als uv an)
  const faerbe = faerbeNachHoehe(h.grund, h.oben, "#ff7a2e", "#3a2a26");
  const meterUv = (geo, breit, tief) => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * breit, uv.getY(i) * tief);
    return geo;
  };
  baueWaende(h, g, wandM, mesh, (geo) => faerbe(geo.type === "PlaneGeometry" ? meterUv(geo, h.x1 - h.x0, h.z1 - h.z0) : geo), { boden: false });
  // Lavasee: zwei Lagen, die gegeneinander fließen (die obere leuchtet dazu)
  // (erste Fassung: gleichmäßige Fünfecke als Kruste — auf dem Bild wie gezeichnet. Jetzt: dunkle, erstarrte Schollen
  // als gefüllte unregelmäßige Flecken, dazwischen glühende Adern; die Ränder wiederholen sich nahtlos)
  const lavaTex = leinwand(256, 256, (x, b) => {
    x.fillStyle = "#e8500c";
    x.fillRect(0, 0, b, b);
    const nahtlos = (fn) => {
      for (const dx of [-b, 0, b]) for (const dy of [-b, 0, b]) fn(dx, dy);
    };
    for (let i = 0; i < 120; i += 1) {
      const r = 6 + zufall(i * 2.3) * 18;
      const cx = zufall(i * 3.7) * b;
      const cy = zufall(i * 5.3) * b;
      nahtlos((dx, dy) => {
        const v = x.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, r);
        v.addColorStop(0, i % 3 ? "rgba(255, 214, 96, 0.85)" : "rgba(255, 150, 40, 0.7)");
        v.addColorStop(1, "rgba(255, 120, 20, 0)");
        x.fillStyle = v;
        x.fillRect(cx + dx - r, cy + dy - r, 2 * r, 2 * r);
      });
    }
    // erstarrte Schollen: unregelmäßig, mit weichem Rand, etwas heller an der Kante (dort glüht es durch)
    for (let i = 0; i < 18; i += 1) {
      const cx = zufall(i * 7.1) * b;
      const cy = zufall(i * 9.3) * b;
      const r = 9 + zufall(i * 4.4) * 16;
      const ecken = 14;
      nahtlos((dx, dy) => {
        x.beginPath();
        for (let k = 0; k <= ecken; k += 1) {
          const w = (k / ecken) * Math.PI * 2;
          const rr = r * (0.55 + zufall(i * 13 + (k % ecken)) * 0.6);
          if (k) x.lineTo(cx + dx + Math.cos(w) * rr, cy + dy + Math.sin(w) * rr * 0.8);
          else x.moveTo(cx + dx + Math.cos(w) * rr, cy + dy + Math.sin(w) * rr * 0.8);
        }
        x.closePath();
        x.fillStyle = "rgba(70, 18, 6, 0.75)";
        x.fill();
        x.strokeStyle = "rgba(255, 120, 30, 0.6)";
        x.lineWidth = 1.5;
        x.stroke();
      });
    }
  });
  lavaTex.wrapS = lavaTex.wrapT = THREE.RepeatWrapping;
  lavaTex.repeat.set(5, 5);
  texs.push(lavaTex);
  const lavaM = basis({ map: lavaTex });
  const see = mesh(new THREE.PlaneGeometry(h.x1 - h.x0, h.z1 - h.z0).rotateX(-Math.PI / 2).translate(wx, h.grund, wz), lavaM);
  see.renderOrder = -1;
  const glutTex = lavaTex.clone();
  glutTex.repeat.set(3, 3);
  texs.push(glutTex);
  const glutM = basis({ map: glutTex, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
  mesh(new THREE.PlaneGeometry(h.x1 - h.x0, h.z1 - h.z0).rotateX(-Math.PI / 2).translate(wx, h.grund + 0.25, wz), glutM);
  // Lavafälle an den Wänden: ein glühender Vorhang, der zu den Seiten ausläuft, mit helleren und dunkleren Strähnen
  // (erste Fassung: einzelne Streifen mit Lücken — sah aus wie Leuchtröhren)
  const fallTex = leinwand(128, 256, (x, b, hh) => {
    const quer = x.createLinearGradient(0, 0, b, 0);
    quer.addColorStop(0, "rgba(255, 90, 15, 0)");
    quer.addColorStop(0.25, "rgba(255, 100, 18, 0.85)");
    quer.addColorStop(0.75, "rgba(255, 100, 18, 0.85)");
    quer.addColorStop(1, "rgba(255, 90, 15, 0)");
    x.fillStyle = quer;
    x.fillRect(0, 0, b, hh);
    for (let i = 0; i < 26; i += 1) {
      const xx = b * 0.18 + zufall(i * 3.3) * b * 0.64;
      const breit = 2 + zufall(i * 7) * 6;
      const hell = i % 3 === 0;
      for (let y = 0; y < hh; y += 4) {
        const wackel = Math.sin(y * 0.05 + i) * 2;
        x.fillStyle = hell ? "rgba(255, 220, 110, 0.55)" : "rgba(120, 25, 5, 0.35)";
        x.fillRect(xx + wackel, y, breit, 4);
      }
    }
  });
  fallTex.wrapS = fallTex.wrapT = THREE.RepeatWrapping;
  fallTex.repeat.set(1, 3);
  texs.push(fallTex);
  const fallM = basis({ map: fallTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  for (const [x, z, ry] of [[h.x0 + 22, h.z0 + 0.4, 0], [h.x1 - 0.4, h.z0 + 30, -Math.PI / 2], [h.x0 + 0.4, h.z0 + 18, Math.PI / 2], [h.x1 - 28, h.z0 + 0.4, 0]]) {
    const f = mesh(new THREE.PlaneGeometry(7, h.oben - h.grund), fallM);
    f.position.set(x, (h.oben + h.grund) / 2, z);
    f.rotation.y = ry;
  }
  // Felssäulen aus dem See und Zapfen von der Decke (nicht in den Zug)
  const kegel = new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0);
  geos.push(kegel);
  const SAEULEN = low ? 18 : 34;
  const saeulen = new THREE.InstancedMesh(kegel, basis({ vertexColors: false, color: "#ffffff" }), SAEULEN * 2);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s3 = new THREE.Vector3();
  const v3 = new THREE.Vector3();
  const farbe = new THREE.Color();
  let n = 0;
  for (let i = 0; i < 400 && n < SAEULEN * 2; i += 1) {
    const x = h.x0 + 4 + zufall(i * 1.3) * (h.x1 - h.x0 - 8);
    const z = h.z0 + 4 + zufall(i * 2.9) * (h.z1 - h.z0 - 8);
    const vonOben = i % 2 === 1;
    const hoch = vonOben ? 4 + zufall(i * 4.1) * 10 : 6 + zufall(i * 4.1) * 22;
    const r = 1.2 + zufall(i * 6.7) * 2.4;
    const yMitte = vonOben ? h.oben - hoch / 2 : h.grund + hoch / 2;
    if (abstandZurStrecke(x, yMitte, z) < r + 9 + hoch / 2) continue;
    q.setFromAxisAngle(v3.set(1, 0, 0), vonOben ? Math.PI : 0);
    saeulen.setMatrixAt(n, m4.compose(v3.set(x, vonOben ? h.oben : h.grund - 0.5, z), q, s3.set(r, hoch, r)));
    saeulen.setColorAt(n, farbe.set(vonOben ? "#3a241a" : "#5a2a18"));
    n += 1;
  }
  saeulen.count = n;
  saeulen.frustumCulled = false;
  g.add(saeulen);
  // Feuerstöße neben der Schiene: Düsen im See, die abwechselnd hochschießen
  const st = strecke();
  const duesen = [];
  for (let i = 0; i < st.n && duesen.length < (low ? 6 : 10); i += 18) {
    const p = st.pos[i];
    if (!(p[0] > h.x0 + 6 && p[0] < h.x1 - 6 && p[2] > h.z0 + 6 && p[2] < h.z1 - 6 && p[1] < h.oben - 4)) continue;
    const seite = duesen.length % 2 ? 1 : -1;
    const x = p[0] + st.rechts[i][0] * seite * 9;
    const z = p[2] + st.rechts[i][2] * seite * 9;
    if (duesen.some((d) => Math.hypot(d.x - x, d.z - z) < 10)) continue;
    duesen.push({ x, z, hoch: p[1] + 6 - h.grund, phase: duesen.length * 0.83 });
  }
  const JE = low ? 40 : 70;
  const feuerPos = new Float32Array(duesen.length * JE * 3);
  const feuerFarbe = new Float32Array(duesen.length * JE * 3);
  const feuerGeo = new THREE.BufferGeometry();
  feuerGeo.setAttribute("position", new THREE.BufferAttribute(feuerPos, 3));
  feuerGeo.setAttribute("color", new THREE.BufferAttribute(feuerFarbe, 3));
  geos.push(feuerGeo);
  const punkt = punktTextur();
  texs.push(punkt);
  const feuerM = new THREE.PointsMaterial({ size: 2.6, map: punkt, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  mats.push(feuerM);
  const feuer = new THREE.Points(feuerGeo, feuerM);
  feuer.frustumCulled = false;
  g.add(feuer);
  // Glut: kleine Funken, die überall langsam aufsteigen
  const GLUT = low ? 160 : 360;
  const glutPos = new Float32Array(GLUT * 3);
  const glutGeo = new THREE.BufferGeometry();
  glutGeo.setAttribute("position", new THREE.BufferAttribute(glutPos, 3));
  geos.push(glutGeo);
  for (let i = 0; i < GLUT; i += 1) glutPos.set([h.x0 + zufall(i * 1.7) * (h.x1 - h.x0), h.grund + zufall(i * 2.3) * (h.oben - h.grund), h.z0 + zufall(i * 3.9) * (h.z1 - h.z0)], i * 3);
  const glutPM = new THREE.PointsMaterial({ size: 0.35, map: punkt, color: "#ffa040", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  mats.push(glutPM);
  const glut = new THREE.Points(glutGeo, glutPM);
  glut.frustumCulled = false;
  g.add(glut);

  const gelb = new THREE.Color("#fff2a0");
  const rot = new THREE.Color("#ff3a08");
  const c = new THREE.Color();
  function update(dt, time) {
    if (!g.visible) return;
    lavaTex.offset.set(time * 0.006, time * 0.011);
    glutTex.offset.set(-time * 0.009, time * 0.004);
    fallTex.offset.y = time * 0.35;
    // Feuer: jede Düse schießt etwa alle 2,4 s für eine knappe Sekunde, die Teilchen steigen und verglühen
    duesen.forEach((d, k) => {
      const zyklus = (time * 0.42 + d.phase) % 1;
      const an = zyklus < 0.38;
      for (let j = 0; j < JE; j += 1) {
        const o = (k * JE + j) * 3;
        const u = ((j / JE + time * 1.6) % 1) * (an ? 1 : 0);
        const breit = 0.5 + u * 2.2;
        feuerPos[o] = d.x + Math.sin(j * 2.4 + time * 7) * breit;
        feuerPos[o + 1] = an ? h.grund + u * d.hoch : -999;
        feuerPos[o + 2] = d.z + Math.cos(j * 3.1 + time * 6) * breit;
        c.copy(gelb).lerp(rot, u);
        const hell = an ? 1 - u * 0.7 : 0;
        feuerFarbe[o] = c.r * hell;
        feuerFarbe[o + 1] = c.g * hell;
        feuerFarbe[o + 2] = c.b * hell;
      }
    });
    feuerGeo.attributes.position.needsUpdate = true;
    feuerGeo.attributes.color.needsUpdate = true;
    for (let i = 0; i < GLUT; i += 1) {
      let y = glutPos[i * 3 + 1] + dt * (0.8 + (i % 7) * 0.25);
      if (y > h.oben - 0.5) y = h.grund + 0.3;
      glutPos[i * 3 + 1] = y;
      glutPos[i * 3] += Math.sin(time + i) * dt * 0.3;
    }
    glutGeo.attributes.position.needsUpdate = true;
  }
  function dispose() {
    g.removeFromParent();
    for (const x of [...geos, ...mats, ...texs]) x.dispose();
    saeulen.dispose();
  }
  return { gruppe: g, halle: h, update, dispose };
}

// ════════════════════════════ Weltraum ════════════════════════════
export function baueAll({ root, low = false }) {
  const h = HALLEN.find((x) => x.name === "all");
  const geos = [];
  const mats = [];
  const texs = [];
  const g = new THREE.Group();
  g.visible = false;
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
  const wx = (h.x0 + h.x1) / 2;
  const wz = (h.z0 + h.z1) / 2;
  baueWaende(h, g, basis({ color: "#03030a", side: THREE.DoubleSide }), mesh);
  const punkt = punktTextur();
  texs.push(punkt);
  // Sterne: auf allen Innenflächen (etwas davor), zwei Größen, leicht farbig
  const sterne = (zahl, groesse, saat) => {
    const pos = new Float32Array(zahl * 3);
    const col = new Float32Array(zahl * 3);
    const c = new THREE.Color();
    for (let i = 0; i < zahl; i += 1) {
      const f = zufall(i * 1.3 + saat);
      const a = zufall(i * 2.7 + saat);
      const b = zufall(i * 4.1 + saat);
      let x;
      let y;
      let z;
      // Fläche nach ihrer Größe wählen: Decke, Boden, vier Wände
      if (f < 0.22) [x, y, z] = [h.x0 + a * (h.x1 - h.x0), h.oben - 0.3, h.z0 + b * (h.z1 - h.z0)];
      else if (f < 0.4) [x, y, z] = [h.x0 + a * (h.x1 - h.x0), h.unten + 0.3, h.z0 + b * (h.z1 - h.z0)];
      else if (f < 0.55) [x, y, z] = [h.x0 + 0.3, h.unten + a * (h.oben - h.unten), h.z0 + b * (h.z1 - h.z0)];
      else if (f < 0.7) [x, y, z] = [h.x1 - 0.3, h.unten + a * (h.oben - h.unten), h.z0 + b * (h.z1 - h.z0)];
      else if (f < 0.85) [x, y, z] = [h.x0 + a * (h.x1 - h.x0), h.unten + b * (h.oben - h.unten), h.z0 + 0.3];
      else [x, y, z] = [h.x0 + a * (h.x1 - h.x0), h.unten + b * (h.oben - h.unten), h.z1 - 0.3];
      pos.set([x, y, z], i * 3);
      c.setHSL(0.55 + zufall(i * 5 + saat) * 0.15, 0.4 * zufall(i * 7 + saat), 0.7 + 0.3 * zufall(i * 9 + saat));
      col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geos.push(geo);
    const m = new THREE.PointsMaterial({ size: groesse, sizeAttenuation: false, map: punkt, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false });
    mats.push(m);
    const p = new THREE.Points(geo, m);
    p.frustumCulled = false;
    g.add(p);
    return p;
  };
  sterne(low ? 900 : 2200, 2.2, 1);
  sterne(low ? 120 : 260, 4.2, 9);
  // Nebel an den Wänden (weiche, farbige Schwaden, additiv)
  const nebelTex = (a, b) =>
    leinwand(256, 256, (x, w) => {
      for (let i = 0; i < 40; i += 1) {
        const r = 20 + zufall(i * 3.3 + a.length) * 70;
        const v = x.createRadialGradient(0, 0, 0, 0, 0, r);
        v.addColorStop(0, i % 2 ? a : b);
        v.addColorStop(1, "rgba(0,0,0,0)");
        x.save();
        x.translate(w / 2 + (zufall(i * 1.9) - 0.5) * w * 0.7, w / 2 + (zufall(i * 2.6) - 0.5) * w * 0.5);
        x.fillStyle = v;
        x.fillRect(-r, -r, 2 * r, 2 * r);
        x.restore();
      }
    });
  for (const [x, y, z, ry, a, b] of [
    [h.x0 + 0.6, -30, wz, Math.PI / 2, "rgba(255, 60, 170, 0.22)", "rgba(120, 60, 255, 0.18)"],
    [wx, -24, h.z0 + 0.6, 0, "rgba(40, 200, 230, 0.18)", "rgba(80, 90, 255, 0.16)"],
    [wx - 8, -40, h.z1 - 0.6, Math.PI, "rgba(255, 140, 60, 0.14)", "rgba(255, 60, 120, 0.14)"],
  ]) {
    const t = nebelTex(a, b);
    texs.push(t);
    const n = mesh(new THREE.PlaneGeometry(64, 46), basis({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    n.position.set(x, y, z);
    n.rotation.y = ry;
  }
  // Erde unter der Schiene: Meere, Kontinente, Wolken; dazu ein Lichtsaum
  const erdTex = leinwand(512, 256, (x, b, hh) => {
    x.fillStyle = "#1b4e9c";
    x.fillRect(0, 0, b, hh);
    for (let i = 0; i < 26; i += 1) {
      x.fillStyle = i % 3 ? "#3c8a46" : "#8a7a48";
      x.beginPath();
      const cx = zufall(i * 3.1) * b;
      const cy = hh * 0.15 + zufall(i * 4.7) * hh * 0.7;
      for (let k = 0; k <= 10; k += 1) {
        const w = (k / 10) * Math.PI * 2;
        const r = (14 + zufall(i * 2.3) * 34) * (0.6 + zufall(i * 5 + k) * 0.6);
        if (k) x.lineTo(cx + Math.cos(w) * r * 1.6, cy + Math.sin(w) * r);
        else x.moveTo(cx + Math.cos(w) * r * 1.6, cy + Math.sin(w) * r);
      }
      x.fill();
    }
    x.fillStyle = "#e9f2fb";
    x.fillRect(0, 0, b, 10);
    x.fillRect(0, hh - 10, b, 10);
    x.strokeStyle = "rgba(255,255,255,0.7)";
    x.lineWidth = 6;
    for (let i = 0; i < 30; i += 1) {
      x.beginPath();
      const cx = zufall(i * 8.1) * b;
      const cy = zufall(i * 6.3) * hh;
      x.arc(cx, cy, 10 + zufall(i * 2) * 26, zufall(i) * 6, zufall(i) * 6 + 2.2);
      x.stroke();
    }
  });
  texs.push(erdTex);
  // (seit Runde 49 fährt der Zug eine Runde um die Erde — ../achterbahn.js WELTRAUM; Abstände nachgerechnet: Erde 5,7 m,
  // Ringplanet 12 m, Station 7 m bis zum Zug)
  const ERDE = { x: -137, y: -48, z: -164.5, r: 15 };
  const erde = mesh(new THREE.SphereGeometry(ERDE.r, 48, 32), basis({ map: erdTex }));
  erde.position.set(ERDE.x, ERDE.y, ERDE.z);
  const saum = mesh(new THREE.SphereGeometry(ERDE.r * 1.07, 40, 28), basis({ color: "#5ab8ff", transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false }));
  saum.position.copy(erde.position);
  // Ringplanet in der Ecke vorn links, mit schrägem Ring
  const gasTex = leinwand(256, 128, (x, b, hh) => {
    for (let y = 0; y < hh; y += 4) {
      const t = Math.sin(y * 0.21) * 0.5 + 0.5;
      x.fillStyle = `rgb(${200 + t * 40}, ${120 + t * 60}, ${60 + t * 30})`;
      x.fillRect(0, y, b, 4);
    }
  });
  texs.push(gasTex);
  const PLANET = { x: -155, y: -50, z: -199, r: 5.5 }; // (unten in der Ecke hinter dem südlichen Bogen)
  const gas = mesh(new THREE.SphereGeometry(PLANET.r, 36, 24), basis({ map: gasTex }));
  gas.position.set(PLANET.x, PLANET.y, PLANET.z);
  const ringTex = leinwand(256, 8, (x, b) => {
    for (let i = 0; i < b; i += 2) {
      x.fillStyle = `rgba(230, 200, 160, ${0.25 + 0.6 * zufall(i * 0.37)})`;
      x.fillRect(i, 0, 2, 8);
    }
  });
  texs.push(ringTex);
  const ringGeo = new THREE.RingGeometry(PLANET.r * 1.35, PLANET.r * 2.1, 64, 1);
  // (u läuft quer über den Ring: von innen nach außen)
  const rp = ringGeo.attributes.position;
  const ruv = ringGeo.attributes.uv;
  for (let i = 0; i < rp.count; i += 1) ruv.setXY(i, (Math.hypot(rp.getX(i), rp.getY(i)) - PLANET.r * 1.35) / (PLANET.r * 0.75), 0.5);
  const ring = mesh(ringGeo, basis({ map: ringTex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  ring.position.copy(gas.position);
  ring.rotation.set(-Math.PI / 2 + 0.45, 0.2, 0.3);
  // Mond
  const mondTex = leinwand(128, 64, (x, b, hh) => {
    x.fillStyle = "#a9a9b4";
    x.fillRect(0, 0, b, hh);
    for (let i = 0; i < 40; i += 1) {
      x.fillStyle = `rgba(60, 60, 70, ${0.2 + zufall(i) * 0.4})`;
      x.beginPath();
      x.arc(zufall(i * 3) * b, zufall(i * 5) * hh, 2 + zufall(i * 7) * 7, 0, Math.PI * 2);
      x.fill();
    }
  });
  texs.push(mondTex);
  const mond = mesh(new THREE.SphereGeometry(4.2, 28, 18), basis({ map: mondTex }));
  mond.position.set(-112, -10, -208);
  // Raumstation: ein Ring mit Speichen und Fenstern, dreht sich langsam
  const station = new THREE.Group();
  station.position.set(-137, -22, -164.5); // (über der Erde, mitten in der Runde)
  station.rotation.x = 0.5;
  g.add(station);
  const fensterTex = leinwand(256, 16, (x, b) => {
    x.fillStyle = "#8c96a8";
    x.fillRect(0, 0, b, 16);
    for (let i = 0; i < b; i += 12) {
      x.fillStyle = (i / 12) % 3 ? "#fff3b0" : "#6fe6ff";
      x.fillRect(i + 3, 5, 6, 6);
    }
  });
  fensterTex.wrapS = THREE.RepeatWrapping;
  fensterTex.repeat.set(4, 1);
  texs.push(fensterTex);
  mesh(new THREE.TorusGeometry(8, 0.9, 10, 48), basis({ map: fensterTex }), station);
  const grauM = basis({ color: "#8c96a8" });
  for (let i = 0; i < 4; i += 1) {
    const sp = mesh(new THREE.CylinderGeometry(0.18, 0.18, 16, 6), grauM, station);
    sp.rotation.z = (i * Math.PI) / 4;
  }
  mesh(new THREE.CylinderGeometry(1.6, 1.6, 3.2, 16), basis({ color: "#c9d2e0" }), station).rotation.x = Math.PI / 2;
  // treibende Brocken (nicht im Weg des Zugs)
  const BROCKEN = low ? 10 : 22;
  // (ohne Licht wäre jeder Brocken ein flaches Sechseck: Helligkeit je Fläche in die Form backen, wie von oben links
  // angestrahlt — die Fläche dreht mit dem Brocken, das liest sich trotzdem als Körper)
  const brockenGeo = new THREE.IcosahedronGeometry(1, 1);
  {
    const p = brockenGeo.attributes.position;
    const f = new Float32Array(p.count * 3);
    const licht = new THREE.Vector3(-0.5, 0.8, 0.35).normalize();
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i);
      b.fromBufferAttribute(p, i + 1);
      c.fromBufferAttribute(p, i + 2);
      const n = b.sub(a).cross(c.sub(a)).normalize();
      const s = 0.3 + 0.7 * Math.max(0, n.dot(licht));
      for (let k = 0; k < 3; k += 1) f.set([s, s, s], (i + k) * 3);
    }
    brockenGeo.setAttribute("color", new THREE.BufferAttribute(f, 3));
  }
  geos.push(brockenGeo);
  const brocken = new THREE.InstancedMesh(brockenGeo, basis({ color: "#ffffff", vertexColors: true }), BROCKEN);
  const orte = [];
  for (let i = 0; i < 300 && orte.length < BROCKEN; i += 1) {
    const x = h.x0 + 4 + zufall(i * 1.1) * (h.x1 - h.x0 - 8);
    const y = h.unten + 8 + zufall(i * 2.2) * (h.oben - h.unten - 12);
    const z = h.z0 + 4 + zufall(i * 3.3) * (h.z1 - h.z0 - 8);
    const s = 0.8 + zufall(i * 4.4) * 2.2;
    if (abstandZurStrecke(x, y, z) < s + 10) continue;
    if (Math.hypot(x - ERDE.x, y - ERDE.y, z - ERDE.z) < ERDE.r + 4 || Math.hypot(x - PLANET.x, y - PLANET.y, z - PLANET.z) < PLANET.r * 2.3) continue;
    orte.push({ x, y, z, s, w: zufall(i * 5.5) * 6 });
  }
  const fc = new THREE.Color();
  orte.forEach((o, i) => brocken.setColorAt(i, fc.setHSL(0.08, 0.15, 0.22 + zufall(i) * 0.2)));
  brocken.count = orte.length;
  brocken.frustumCulled = false;
  g.add(brocken);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  function update(dt, time) {
    if (!g.visible) return;
    erde.rotation.y = time * 0.03;
    gas.rotation.y = time * 0.05;
    station.rotation.z = time * 0.12;
    orte.forEach((o, i) => {
      e.set(time * 0.2 + o.w, time * 0.13 + o.w * 2, 0);
      brocken.setMatrixAt(i, m4.compose(v3.set(o.x, o.y + Math.sin(time * 0.3 + o.w) * 0.6, o.z), q.setFromEuler(e), s3.setScalar(o.s)));
    });
    brocken.instanceMatrix.needsUpdate = true;
  }
  function dispose() {
    g.removeFromParent();
    for (const x of [...geos, ...mats, ...texs]) x.dispose();
    brocken.dispose();
  }
  return { gruppe: g, halle: h, update, dispose };
}

/** Ringe an den Tunnelmündern in den offenen Hallen (wo die Röhre in der Wand endet). → Liste von Stützstellen */
export function muenderInHallen() {
  return hallenLoecher()
    .filter((l) => l.halle !== "wasser")
    .map((l) => l.i);
}
export const MUND_R = ROEHRE.r + 0.4;
