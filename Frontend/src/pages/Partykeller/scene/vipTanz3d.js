// scene/vipTanz3d.js — gläserner Pfad und VIP-Tanzfläche (seit 27.11.2026, Nutzer: „gläserner Pfad von der Mitte der
// VIP-Brücke Richtung Tanzfläche mit einer kleinen Tanzfläche für die VIPs, auch gläsern, aber mit leichten Farben —
// Ende der Tanzfläche bis ca. Anfang der anderen, damit sie noch hochfahren kann“). Maße: ../ebenen.js VIP_PFAD,
// VIP_TANZ (dort auch, warum sie bei z 4,3 endet).
//
// Beides hängt auf Höhe der Empore an Stahlseilen von der Decke (schräg zu Ankern neben der Dachluke, siehe unten). Der Pfad ist klares Glas mit Leuchtkanten; die
// Tanzfläche hat Glaskacheln in hellen Farben, die im Takt der Musik pulsieren — von unten sieht man ihre Farben und
// die Sohlen der Tanzenden. Ringsum ein Geländer aus Glas mit Handlauf, offen nur dort, wo der Pfad ansetzt.
//
// Keine Lichter (feste Zahl), alles Leuchtende ist selbstleuchtend. Keine Flächen aufeinander: zwischen Brücke, Pfad
// und Tanzfläche je 1 cm Luft (durch das Glas sähe man die Stoßflächen sonst flimmern), Kanten 1 cm außen am Glas.
import * as THREE from "three";
import { EMPORE, VIP_PFAD, VIP_TANZ } from "../ebenen.js";
import { verschmelze } from "./verschmelzen.js";

const KACHEL = 0.9;
const GLAS_D = 0.06; // Dicke der Glasplatten
// helle Farben der Kacheln (pastell): je Kachel eine, sie wechseln im Takt reihum
const FARBEN = ["#ffc2e2", "#b8f4ee", "#d7c8ff", "#fff1b0", "#c2e4ff", "#ffd2b8"];

/**
 * @param {{ g: THREE.Group, decke: number }} o g: Gruppe der oberen Ebenen; decke: Höhe der Saaldecke
 * → { update(time, uhr), kreise, dispose }  uhr: { spielt, takt, kick }
 */
export function baueVipTanz({ g, decke = 9.5 }) {
  const weg = [];
  const gruppe = new THREE.Group();
  g.add(gruppe);
  const neu = (geo, m, x, y, z) => {
    weg.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    gruppe.add(o);
    return o;
  };
  const mat = (m) => {
    weg.push(m);
    return m;
  };
  const Y = EMPORE.hoch;
  const P = VIP_PFAD;
  const T = VIP_TANZ;

  // ── Glas: Pfad (klar) und Tanzfläche (Platte unter den Kacheln) ──
  const glasM = mat(new THREE.MeshBasicMaterial({ color: "#bfe8ff", transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }));
  neu(new THREE.BoxGeometry(P.x1 - P.x0, GLAS_D, P.z1 - P.z0 - 0.02), glasM, (P.x0 + P.x1) / 2, Y - GLAS_D / 2, (P.z0 + P.z1) / 2);
  neu(new THREE.BoxGeometry(T.x1 - T.x0, GLAS_D, T.z1 - T.z0), glasM, (T.x0 + T.x1) / 2, Y - GLAS_D / 2, (T.z0 + T.z1) / 2);

  // ── Kacheln der Tanzfläche: dünne leuchtende Glasscheiben 5 mm über der Platte (ein Zeichenaufruf) ──
  const nx = Math.round((T.x1 - T.x0) / KACHEL);
  const nz = Math.round((T.z1 - T.z0) / KACHEL);
  const kx = (T.x1 - T.x0) / nx;
  const kz = (T.z1 - T.z0) / nz;
  const kachelGeo = new THREE.BoxGeometry(kx - 0.06, 0.012, kz - 0.06);
  const kachelM = mat(new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
  const kacheln = new THREE.InstancedMesh(kachelGeo, kachelM, nx * nz);
  weg.push(kachelGeo);
  kacheln.frustumCulled = false;
  const m4 = new THREE.Matrix4();
  const farbe = new THREE.Color();
  const pastell = FARBEN.map((f) => new THREE.Color(f));
  for (let i = 0; i < nx; i += 1) {
    for (let j = 0; j < nz; j += 1) {
      m4.makeTranslation(T.x0 + (i + 0.5) * kx, Y + 0.011, T.z0 + (j + 0.5) * kz);
      kacheln.setMatrixAt(i * nz + j, m4);
      kacheln.setColorAt(i * nz + j, pastell[(i + j * 2) % pastell.length]);
    }
  }
  gruppe.add(kacheln);

  // ── Leuchtkanten: 1 cm außen an den Seiten der Glasplatten ──
  const kanteA = mat(new THREE.MeshBasicMaterial({ color: "#19d3c5", toneMapped: false }));
  const kanteB = mat(new THREE.MeshBasicMaterial({ color: "#ff8fc7", toneMapped: false }));
  const ky = Y - GLAS_D / 2;
  for (const x of [P.x0 - 0.015, P.x1 + 0.015]) neu(new THREE.BoxGeometry(0.02, 0.03, P.z1 - P.z0 - 0.04), kanteA, x, ky, (P.z0 + P.z1) / 2);
  for (const z of [T.z0 - 0.015, T.z1 + 0.015]) neu(new THREE.BoxGeometry(T.x1 - T.x0, 0.03, 0.02), kanteB, (T.x0 + T.x1) / 2, ky, z);
  for (const x of [T.x0 - 0.015, T.x1 + 0.015]) neu(new THREE.BoxGeometry(0.02, 0.03, T.z1 - T.z0 + 0.06), kanteB, x, ky, (T.z0 + T.z1) / 2);

  // ── Geländer: Glasscheiben mit Handlauf und Pfosten, 8 cm innen auf dem Glas ──
  const stahl = mat(new THREE.MeshStandardMaterial({ color: "#c9ccd4", metalness: 0.75, roughness: 0.3, emissive: "#55585f", emissiveIntensity: 0.45 }));
  const scheibeM = mat(new THREE.MeshBasicMaterial({ color: "#cfefff", transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  const HL = 1.1; // Höhe des Handlaufs
  const H = new THREE.Vector3(0, 1, 0);
  const strecke = (ax, az, bx, bz) => {
    const lang = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(lang / 1.5));
    for (let i = 0; i <= n; i += 1) neu(new THREE.CylinderGeometry(0.025, 0.025, HL, 8), stahl, ax + ((bx - ax) * i) / n, Y + HL / 2, az + ((bz - az) * i) / n);
    const lauf = neu(new THREE.CylinderGeometry(0.03, 0.03, lang + 0.06, 8), stahl, (ax + bx) / 2, Y + HL + 0.02, (az + bz) / 2);
    lauf.quaternion.setFromUnitVectors(H, new THREE.Vector3(bx - ax, 0, bz - az).normalize());
    const scheibe = neu(new THREE.PlaneGeometry(lang - 0.06, HL - 0.12), scheibeM, (ax + bx) / 2, Y + HL / 2, (az + bz) / 2);
    scheibe.rotation.y = Math.atan2(bx - ax, bz - az) + Math.PI / 2;
  };
  const G = 0.08;
  // Pfad: beide Seiten von der Brücke bis an die Ecke des Geländers der Tanzfläche
  strecke(P.x0 + G, P.z1 - 0.02, P.x0 + G, T.z1 - G);
  strecke(P.x1 - G, P.z1 - 0.02, P.x1 - G, T.z1 - G);
  // Tanzfläche: ringsum, hinten (zur Brücke) mit der Öffnung für den Pfad
  strecke(T.x0 + G, T.z0 + G, T.x1 - G, T.z0 + G);
  strecke(T.x0 + G, T.z0 + G, T.x0 + G, T.z1 - G);
  strecke(T.x1 - G, T.z0 + G, T.x1 - G, T.z1 - G);
  strecke(T.x0 + G, T.z1 - G, P.x0 + G, T.z1 - G);
  strecke(P.x1 - G, T.z1 - G, T.x1 - G, T.z1 - G);

  // ── „VIP“ in der Mitte der vorderen Glaswand, zum DJ-Pult hin (seit 29.11.2026, Nutzer: „vom DJ-Pult aus in der Mitte
  // der Glaswand von der VIP-Tanzfläche noch mal einen VIP-Schriftzug“): goldene Buchstaben mit dunklem Rand, 3 cm vor
  // der Scheibe auf der Seite zur Bühne; von der Fläche aus sieht man nur die Rückseite nicht (eine Seite). Pulsiert im Takt.
  const vipC = document.createElement("canvas");
  vipC.width = 512;
  vipC.height = 192;
  {
    const x = vipC.getContext("2d");
    x.font = '900 158px Rubik, "Arial Black", sans-serif';
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.lineJoin = "round";
    x.lineWidth = 14;
    x.strokeStyle = "rgba(20, 12, 4, 0.85)";
    x.strokeText("VIP", 256, 104, 480);
    x.fillStyle = "#ffffff";
    x.fillText("VIP", 256, 104, 480);
  }
  const vipTex = new THREE.CanvasTexture(vipC);
  vipTex.colorSpace = THREE.SRGBColorSpace;
  weg.push(vipTex);
  const vipM = mat(new THREE.MeshBasicMaterial({ map: vipTex, color: "#ffd23f", transparent: true, depthWrite: false, toneMapped: false }));
  // (2,6 m breit: mit 1,9 m war die Schrift vom Pult aus — 15 m weit — zu klein)
  const vipSchild = neu(new THREE.PlaneGeometry(2.6, (2.6 * 192) / 512), vipM, (T.x0 + T.x1) / 2, Y + 0.6, T.z0 + G - 0.03);
  vipSchild.rotation.y = Math.PI;
  vipSchild.renderOrder = 2;

  // ── Tragen: Schrägseile an die Decke, links und rechts neben der Dachluke ──
  // (Bis zum 27.11.2026 trugen vier Leuchtsäulen die Fläche — Nutzer: „Stelzen entfernen, lieber nach oben an die Decke,
  // sonst ist unten der Boden ziemlich vollgestellt“.) Senkrecht von der Decke geht nicht: Bei „Dach auf“ fährt die
  // vordere Klappe der Luke knapp unter der festen Decke bis z 11,1 nach vorn, ihre Traverse samt Scheinwerfern bis
  // z 9,3 (scene/dach.js, technik.js) — beide schnitten senkrechte Seile über der Fläche durch. Die Seile laufen deshalb
  // schräg zu Ankern neben der Luke (x ±10,4; die Luke ist ±9,3 breit) und unter allem durch, was dort fährt —
  // nachgerechnet: unter den Traversen (Unterkante 8,07 m) mindestens 0,7 m, unter den Scheinwerfern 1,3 m, unter den
  // Laufschienen der Klappen (9,0 m) 0,35 m. Unten greift je Seil ein Halter unter die Glasplatte.
  const ANKER_X = 10.4;
  const ankerY = decke - 0.03; // Mitte der Platte an der Decke: 3 cm dick, 1,5 cm Luft zur Decke (keine Flächen aufeinander)
  const unterY = Y - GLAS_D - 0.005; // Unterkante der Glasplatte, 5 mm Luft
  const seilR = 0.014;
  const auf = new THREE.Vector3();
  const seil = (ax, ay, az, bx, by, bz) => {
    auf.set(bx - ax, by - ay, bz - az);
    const lang = auf.length();
    const s = neu(new THREE.CylinderGeometry(seilR, seilR, lang, 6), stahl, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    s.quaternion.setFromUnitVectors(H, auf.normalize());
    neu(new THREE.BoxGeometry(0.14, 0.03, 0.14), stahl, bx, by, bz); // Platte an der Decke (das Seil endet in ihrer Mitte)
  };
  for (const z of [T.z0 + 0.35, (T.z0 + T.z1) / 2, T.z1 - 0.35]) {
    for (const s of [-1, 1]) {
      const kante = s > 0 ? T.x1 : T.x0;
      // Halter: ein Stahlwinkel unter dem Glasrand, 12 cm hinausragend — dort sitzt das Seil
      neu(new THREE.BoxGeometry(0.34, 0.05, 0.1), stahl, kante - s * 0.05, unterY - 0.025, z);
      seil(kante + s * 0.1, unterY - 0.03, z, s * ANKER_X, ankerY, z);
    }
  }
  // Am Pfad zwei Seile wie bisher, aber schräg nach vorn: Oben sitzen sie vor der Stelle, bis zu der die Klappe fährt
  // (vorher senkrecht bei z 10,3 — die offene Klappe lief durch sie hindurch)
  for (const x of [P.x0 + 0.2, P.x1 - 0.2]) {
    const z = (P.z0 + P.z1) / 2 + 0.4;
    seil(x, Y + 0.01, z, x, ankerY, 11.45);
  }

  // Leistung (Runde 82): Pfosten, Handläufe, Seile, Halter und Leuchtkanten stehen fest — je Material eine Form statt gut
  // 60 Einzelteilen (die Fläche hängt über der vorderen Saalhälfte und ist fast von überall im Bild). Glas, Kacheln und
  // Schriftzug bleiben einzeln (durchsichtig bzw. im Takt umgefärbt).
  weg.push(...verschmelze(gruppe, (o) => !o.material.transparent));

  let alt = -1;
  return {
    /** Jedes Bild: die Kacheln pulsieren im Takt (ohne Musik ziehen die Farben langsam weiter). */
    update(time, { spielt = false, takt = 0, kick = 0 } = {}) {
      // (takt ist kurz negativ, solange der Start des Takts noch ein paar Millisekunden in der Zukunft liegt — etwa
      // gleich am Anfang eines Lieds. Der Rest einer negativen Zahl ist in JavaScript negativ, pastell[-1] gab es nicht:
      // Absturz „can't access property r“ beim Farbe-Kopieren, gemeldet von der Live-Seite, Runde 56.)
      const b = spielt && Number.isFinite(takt) ? Math.floor(takt) : Math.floor(time * 0.8);
      kachelM.opacity = 0.42 + (spielt ? 0.3 * kick : 0.06 * Math.sin(time * 2));
      vipM.color.set("#ffd23f").multiplyScalar(0.85 + (spielt ? 0.4 * kick : 0.08 * Math.sin(time * 1.7)));
      if (b === alt) return;
      alt = b;
      // auf jeden Schlag rücken die Farben eine Kachel weiter (wie eine Welle von der Brücke zur Mitte)
      for (let i = 0; i < nx; i += 1) {
        for (let j = 0; j < nz; j += 1) kacheln.setColorAt(i * nz + j, farbe.copy(pastell[(((i + j * 2 + b) % pastell.length) + pastell.length) % pastell.length]));
      }
      if (kacheln.instanceColor) kacheln.instanceColor.needsUpdate = true;
    },
    /** Hindernisse im Saal unter der Fläche: keine mehr (seit 27.11.2026 hängt sie an Seilen). */
    kreise: [],
    dispose() {
      gruppe.removeFromParent();
      for (const x of weg) x.dispose();
    },
  };
}
