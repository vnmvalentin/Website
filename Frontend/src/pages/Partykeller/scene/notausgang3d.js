// scene/notausgang3d.js — der Notausgang hinten rechts in der Rückwand des Saals (Runde 81, Nutzer 4.12.2026: „eine
// kleine Hintertür links von der Billard-Eisbar-Tür, wie eine Art Notausgang, die zum Festivalplatz führt“). Maße und
// der begehbare Durchgang: ../aussen.js NOTAUSGANG; das Loch in der Saalwand baut scene/saal.js, das in der Außenschale
// scene/aussen3d.js, die Lücke im Zaun der Festwiese scene/festwiese3d.js.
//
//   drinnen   Stahlzarge, graue Stahltür mit Panikstange, darüber das grüne Schild mit dem laufenden Männchen (leuchtet
//             selbst — man findet die Tür im dunklen Saal)
//   draußen   auf der Tür ein Schild „NOTAUSGANG · Bitte freihalten“, über der Tür eine Lampe mit Lichtfleck, davor ein
//             Weg aus Betonplatten über den Streifen zwischen Haus und Zaun bis auf die Wiese
//
// Die Tür schwingt nach außen auf (wie jeder Notausgang), solange jemand davor oder dahinter steht (../aussen.js
// amNotausgang) — und schließt wieder, wenn niemand mehr da ist. Neue Lichter gibt es nicht (feste Zahl): Was man
// draußen im Dunkeln sehen soll, leuchtet leicht selbst.
//
// Keine Flächen aufeinander (docs/ARBEITSWEISE-SPIELE.md): Die Zarge steckt 1 cm in den Kanten des Lochs und steht
// 4 cm vor Innenwand und Außenschale, das Schild hängt 1 cm vor der Wand, die Platten liegen 3 cm über dem Boden.
import * as THREE from "three";
import { NOTAUSGANG } from "../aussen.js";
import { ZAUN } from "../festwiese.js";
import { fleckTextur } from "./aussen3d.js";
import { verschmelze } from "./verschmelzen.js";

const N = NOTAUSGANG;
const ZARGE = 0.07; // Breite der Zarge (Stahlrahmen) im Loch
const INNEN = N.z + 0.04; // Vorderkante der Zarge im Saal (die Innenwand liegt bei z = −14)
const AUSSEN = N.z - 0.34; // Hinterkante draußen (die Außenschale endet bei −14,30)
const BLATT_Z = N.z - 0.15; // Mitte des Türblatts, wenn es zu ist
const AUF = 1.62; // so weit schwingt die Tür auf (rad, gut 90°)

/** Das grüne Rettungszeichen: laufendes Männchen in eine Tür, Pfeil nach unten (die Tür ist darunter). */
function zeichenTextur() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 224;
  const x = c.getContext("2d");
  const gruen = "#0b8f45";
  x.fillStyle = gruen;
  x.fillRect(0, 0, 512, 224);
  x.strokeStyle = "#ffffff";
  x.fillStyle = "#ffffff";
  x.lineCap = "round";
  x.lineJoin = "round";
  // Pfeil links, nach unten
  x.lineWidth = 22;
  x.beginPath();
  x.moveTo(96, 44);
  x.lineTo(96, 150);
  x.stroke();
  x.beginPath();
  x.moveTo(54, 128);
  x.lineTo(96, 184);
  x.lineTo(138, 128);
  x.closePath();
  x.fill();
  // Tür rechts: weißer Rahmen, grün innen
  x.fillRect(338, 34, 128, 160);
  x.fillStyle = gruen;
  x.fillRect(356, 52, 92, 142);
  x.fillStyle = "#ffffff";
  // Männchen läuft nach rechts in die Tür
  x.beginPath();
  x.arc(286, 58, 19, 0, Math.PI * 2);
  x.fill();
  x.lineWidth = 24;
  const linie = (...p) => {
    x.beginPath();
    x.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]);
    x.stroke();
  };
  linie(270, 88, 246, 138); // Rumpf (nach vorn geneigt)
  linie(270, 92, 302, 104, 322, 86); // vorderer Arm
  linie(266, 94, 238, 104, 218, 126); // hinterer Arm
  linie(246, 138, 280, 152, 290, 190); // vorderes Bein
  linie(246, 138, 222, 166, 190, 172); // hinteres Bein
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Schild außen auf der Tür: weiß mit grünem Rand, „NOTAUSGANG“ und „Bitte freihalten“. */
function schildTextur() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 200;
  const x = c.getContext("2d");
  x.fillStyle = "#f4f6f2";
  x.fillRect(0, 0, 512, 200);
  x.strokeStyle = "#0b8f45";
  x.lineWidth = 14;
  x.strokeRect(7, 7, 498, 186);
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = "#0b8f45";
  x.font = "900 76px Rubik, \"Arial Black\", sans-serif";
  x.fillText("NOTAUSGANG", 256, 82, 470);
  x.fillStyle = "#2a2d33";
  x.font = "700 40px Rubik, Arial, sans-serif";
  x.fillText("Bitte freihalten", 256, 150, 440);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Betonplatten: Fugen in einem Raster (eine Platte = 0,5 m). */
function plattenTextur() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = "#5a5a62";
  x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 160; i += 1) {
    const h = 70 + ((i * 37) % 30);
    x.fillStyle = `rgba(${h}, ${h}, ${h + 6}, 0.35)`;
    x.fillRect((i * 53) % 128, (i * 29) % 128, 2, 2);
  }
  x.fillStyle = "#2c2c33";
  x.fillRect(0, 0, 128, 3);
  x.fillRect(0, 0, 3, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * @param {{ root: THREE.Group, low?: boolean }} o
 * @returns {{ gruppe: THREE.Group, readonly offen: number, update: (dt: number, nah: boolean) => void, dispose: () => void }}
 *   offen: 0 (zu) … 1 (ganz auf) — solange die Tür offen ist, zeichnet der Saal das Draußen mit (Stadt, Festwiese)
 */
export function baueNotausgang({ root, low = false }) {
  const g = new THREE.Group();
  g.name = "notausgang";
  root.add(g);
  const weg = [];
  const std = (farbe, mehr = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.6, emissive: farbe, emissiveIntensity: 0.22, ...mehr });
    weg.push(m);
    return m;
  };
  const basis = (o) => {
    const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
    weg.push(m);
    return m;
  };
  const teil = (geo, m, x, y, z, eltern = g) => {
    weg.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = false;
    o.receiveShadow = !low;
    eltern.add(o);
    return o;
  };
  const kasten = (w, h, d, m, x, y, z, eltern) => teil(new THREE.BoxGeometry(w, h, d), m, x, y, z, eltern);

  const mx = (N.x0 + N.x1) / 2;
  const breit = N.x1 - N.x0;
  const tief = INNEN - AUSSEN;
  const zm = (INNEN + AUSSEN) / 2;

  // ── Zarge: zwei Pfosten und der Sturz, je 1 cm in die Kanten des Lochs (Saalwand und Außenschale) ──
  const zargeM = std("#30333a", { metalness: 0.55, roughness: 0.45 });
  // (die Pfosten 2 cm in die Wand darüber, der Sturz 1 cm — ihre Oberseiten liegen nicht in einer Ebene)
  for (const x of [N.x0 - 0.01 + ZARGE / 2, N.x1 + 0.01 - ZARGE / 2]) kasten(ZARGE, N.hoch + 0.02, tief, zargeM, x, (N.hoch + 0.02) / 2, zm);
  // (der Sturz reicht 1 cm in beide Pfosten und 1 cm in die Wand darüber)
  kasten(breit - 2 * ZARGE + 0.04, 0.08, tief, zargeM, mx, N.hoch - 0.03, zm);
  // Schwelle: ein Stahlband im Boden, 1 cm hoch (liegt über Saalboden und Platten)
  kasten(breit - 2 * ZARGE + 0.04, 0.01, tief, zargeM, mx, 0.005, zm);

  // ── Türblatt an Bändern auf der rechten Seite (zum Hauseck hin), schwingt nach außen ──
  const angel = new THREE.Group();
  const bx = N.x1 + 0.01 - ZARGE - 0.005; // Drehachse an der Innenkante des rechten Pfostens
  angel.position.set(bx, 0, BLATT_Z);
  g.add(angel);
  const bw = bx - (N.x0 - 0.01 + ZARGE) - 0.01; // bis 5 mm vor den linken Pfosten
  const bh = N.hoch - 0.07 - 0.015;
  const blattM = std("#5d636d", { metalness: 0.45, roughness: 0.5, emissiveIntensity: 0.28 });
  kasten(bw, bh, 0.05, blattM, -bw / 2, 0.012 + bh / 2, 0, angel);
  // innen: Panikstange über die ganze Breite — Gehäuse an beiden Enden, dazwischen die Stange (Saalseite = +z)
  const stangeM = std("#c9ced6", { metalness: 0.85, roughness: 0.28, emissiveIntensity: 0.12 });
  const kappeM = std("#2a7d4a", { metalness: 0.3, roughness: 0.5 });
  for (const x of [-0.16, -bw + 0.16]) kasten(0.12, 0.13, 0.07, kappeM, x, 1.0, 0.055, angel);
  const stange = teil(new THREE.CylinderGeometry(0.024, 0.024, bw - 0.4, 12), stangeM, -bw / 2, 1.0, 0.07, angel);
  stange.rotation.z = Math.PI / 2;
  // außen: Schild auf der Tür (1 cm vor dem Blatt) und ein Schließzylinder
  const schildTex = schildTextur();
  const schild = teil(new THREE.PlaneGeometry(0.62, 0.242), basis({ map: schildTex, color: "#e6e8e4" }), -bw / 2, 1.58, -0.035, angel);
  schild.rotation.y = Math.PI;
  const zyl = teil(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 12), stangeM, -bw + 0.09, 1.02, -0.035, angel);
  zyl.rotation.x = Math.PI / 2;

  // ── Rettungszeichen über der Tür im Saal (leuchtet selbst) ──
  const zeichenTex = zeichenTextur();
  const sw = 0.78;
  const sh = (sw * 224) / 512;
  const sy = N.hoch + 0.42;
  kasten(sw + 0.06, sh + 0.06, 0.06, std("#e8ece8", { emissiveIntensity: 0.5 }), mx, sy, N.z + 0.01 + 0.03);
  teil(new THREE.PlaneGeometry(sw, sh), basis({ map: zeichenTex }), mx, sy, N.z + 0.01 + 0.06 + 0.006);

  // ── draußen: Lampe über der Tür mit Lichtfleck auf den Platten ──
  const lampeY = N.hoch + 0.55;
  const lampeZ = N.z - 0.4; // das Gehäuse steckt 2 cm in der Außenschale (deren Außenseite liegt bei −14,30)
  kasten(0.4, 0.1, 0.24, std("#1d1e24", { metalness: 0.5, emissiveIntensity: 0.1 }), mx, lampeY + 0.07, lampeZ);
  // (das Glas darunter, 5 mm unter dem Gehäuse und 2 cm schmaler — keine gemeinsame Fläche)
  kasten(0.32, 0.08, 0.16, basis({ color: "#ffd59a" }), mx, lampeY - 0.025, lampeZ - 0.02);
  const fleckTex = fleckTextur();
  // (nur draußen: 2,4 m groß, die Kante zum Saal liegt in der Schwelle — sonst schiene er drinnen auf den Boden)
  const fleck = teil(new THREE.PlaneGeometry(2.4, 2.4), basis({ map: fleckTex, color: "#ffb866", transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }), mx, 0.04, N.z - 0.1 - 1.2);
  fleck.rotation.x = -Math.PI / 2;
  fleck.renderOrder = 2;

  // ── draußen: Plattenweg von der Schwelle über den Streifen bis 0,4 m auf die Wiese ──
  const plattenTex = plattenTextur();
  const pz0 = AUSSEN - 0.005;
  const pz1 = ZAUN.z1 - 0.45;
  const pb = breit + 0.5;
  plattenTex.repeat.set(pb / 0.5, (pz0 - pz1) / 0.5);
  kasten(pb, 0.05, pz0 - pz1, std("#6a6a72", { map: plattenTex, roughness: 0.95, emissiveIntensity: 0.18 }), mx, 0.005, (pz0 + pz1) / 2);

  // Leistung: das Feste zu wenigen Formen (die Tür dreht sich, Schild und Lichtfleck scheinen durch)
  weg.push(...verschmelze(g, (o) => o !== fleck && !o.material.transparent));

  let offen = 0;
  return {
    gruppe: g,
    get offen() {
      return offen;
    },
    /** nah: steht jemand am Notausgang (../aussen.js amNotausgang) — dann schwingt die Tür auf, sonst zu. */
    update(dt, nah) {
      const ziel = nah ? 1 : 0;
      offen += (ziel - offen) * Math.min(1, dt * (nah ? 5 : 3));
      if (Math.abs(ziel - offen) < 0.001) offen = ziel;
      // weich auf und zu: am Anfang und am Ende langsamer
      const k = offen * offen * (3 - 2 * offen);
      angel.rotation.y = -k * AUF;
    },
    dispose() {
      g.removeFromParent();
      for (const x of weg) x.dispose();
      zeichenTex.dispose();
      schildTex.dispose();
      fleckTex.dispose();
      plattenTex.dispose();
    },
  };
}
