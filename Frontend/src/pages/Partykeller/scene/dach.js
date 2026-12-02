// scene/dach.js — das Dach des Partykellers mit der Luke über der Tanzfläche, die Stadt draußen und das Feuerwerk.
//
// „Dach auf“ (../flug.js): Über der Tanzfläche liegt eine Luke aus zwei Klappen. Sie fahren unter dem festen Dach
// nach hinten und nach vorn auseinander und nehmen alles mit, was an ihnen hängt (Traversen, Scheinwerfer,
// Discokugel — technik.js hängt es an `hinten` oder `vorn`). Durch die Öffnung steigt die Tanzfläche über die Dächer.
//
// Draußen: Nachthimmel mit Sternen und Mond, ein Kranz aus Häusern mit erleuchteten Fenstern, Laternen. Das alles
// wird nur gezeichnet, solange die Luke nicht ganz zu ist (sieben Zeichenaufrufe). Neue Lichter gibt es nicht:
// Häuser, Sterne und Raketen leuchten selbst.
//
// Das Feuerwerk ist eine Teilchenwolke in einem Zeichenaufruf (wie Flammen und CO₂). Wann welche Rakete wo platzt,
// steht im Plan aus ../flug.js — für alle gleich; nur die einzelnen Funken würfelt jeder Browser selbst.
import * as THREE from "three";
import { baueWolke, punktTextur } from "./technik.js";
import { DROHNEN, FEUERWERK_SCHLEIFE_S, FLUG, drohnenBilder, drohnenStand, feuerwerkPlan } from "../flug.js";
import { KAEFIGE } from "../ebenen.js";
import { HOCHHAEUSER, STADT_BODEN, bahnFrei, portalLoecher } from "../achterbahn.js";
import { SPASS } from "../aussen.js";
import { fontaeneAn, laserFigur } from "../himmel.js";
import { WIESE_BODEN } from "../feld.js";

/**
 * Die Luke im Dach: x = halbe Breite, z0…z1 = Tiefe, teilung = hier stoßen die beiden Klappen aneinander.
 * Die Teilung liegt hinter der Discokugel (z −2,4): die Kugel fährt mit der vorderen Klappe weg.
 * Hinten reicht die Luke bis über die Plattform des DJs (technik.js BUEHNE). Die hintere Klappe fährt dafür weit
 * über die Rückwand hinaus; was unter ihr hängt (Traverse, Scheinwerfer), fährt nur RIG_WEG mit — sonst stieße es an
 * LED-Wand und Laser — und bleibt dann am hinteren Rand der Öffnung stehen.
 */
/**
 * Kleine Luken über den beiden Gogo-Käfigen (seit 26.11.2026): Die Käfige stehen außerhalb der großen Luke und fliegen
 * bei „Dach auf“ durch ihr eigenes Loch. halb = halbe Kantenlänge; der Deckel fährt um `weg` nach vorn (+z) beiseite.
 */
export const KAEFIG_LUKE = { halb: 1.45, weg: 3.1 };
export const LUKE = { x: 9.3, z0: -13.2, z1: 4.0, teilung: -3.1 }; // z0 bis kurz vor die LED-Wand: die Plattform des DJs ist seit Runde 13 tiefer
const RIG_WEG = 6.2; // (5,8 bis Runde 12: mit der tieferen Luke fährt auch das Rig 40 cm weiter)

function zufall(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function fensterTextur() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const x = c.getContext("2d");
  x.fillStyle = "#0d0e16";
  x.fillRect(0, 0, 256, 512);
  const r = zufall(41);
  const farben = ["#ffd9a0", "#ffe9c4", "#ffc978", "#bfe0ff", "#ffd9a0"];
  const spalten = 6;
  const zeilen = 14;
  const bw = 256 / spalten;
  const bh = 512 / zeilen;
  for (let zl = 0; zl < zeilen; zl += 1) {
    for (let sp = 0; sp < spalten; sp += 1) {
      // dunkle Fenster sieht man gerade noch, erleuchtete in warmem oder kühlem Licht
      const an = r() < 0.36;
      x.globalAlpha = an ? 0.45 + r() * 0.55 : 1;
      x.fillStyle = an ? farben[Math.floor(r() * farben.length)] : "#141624";
      x.fillRect(sp * bw + bw * 0.24, zl * bh + bh * 0.26, bw * 0.52, bh * 0.5);
    }
  }
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// gesicht (Runde 55, GEHEIMNIS — nur durchs Teleskop auf dem Dach): 0 = Mond, 1 = mit Gesicht, 2 = Gesicht zwinkert
function mondTextur(gesicht = 0) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 62);
  g.addColorStop(0, "#f4efe2");
  g.addColorStop(0.82, "#e3dccb");
  g.addColorStop(0.97, "#cfc8b6");
  g.addColorStop(1, "rgba(207, 200, 182, 0)");
  x.fillStyle = g;
  x.beginPath();
  x.arc(64, 64, 63, 0, Math.PI * 2);
  x.fill();
  // Mare: ein paar dunklere Flecken
  x.fillStyle = "rgba(120, 118, 124, 0.3)";
  for (const [fx, fy, fr] of [[46, 44, 15], [76, 56, 11], [56, 82, 13], [86, 86, 7], [38, 70, 6]]) {
    x.beginPath();
    x.arc(fx, fy, fr, 0, Math.PI * 2);
    x.fill();
  }
  if (gesicht) {
    // ein freundliches Gesicht in der Farbe der Mare: zwei Augen (das rechte zwinkert bei 2), ein Lächeln, rote Wangen
    x.strokeStyle = "rgba(70, 64, 72, 0.85)";
    x.fillStyle = "rgba(70, 64, 72, 0.85)";
    x.lineWidth = 4;
    x.lineCap = "round";
    x.beginPath();
    x.arc(48, 54, 6, 0, Math.PI * 2);
    x.fill();
    x.beginPath();
    if (gesicht === 2) x.arc(80, 56, 7, Math.PI * 1.1, Math.PI * 1.9);
    else x.arc(80, 54, 6, 0, Math.PI * 2);
    if (gesicht === 2) x.stroke();
    else x.fill();
    x.beginPath();
    x.arc(64, 70, 20, Math.PI * 0.15, Math.PI * 0.85);
    x.stroke();
    x.fillStyle = "rgba(255, 120, 140, 0.35)";
    for (const wx of [38, 90]) {
      x.beginPath();
      x.arc(wx, 72, 7, 0, Math.PI * 2);
      x.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Dachhaut: dunkle Bitumenbahnen mit helleren Nähten und ein paar Flecken. */
function dachhautTextur() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#1d1e26";
  x.fillRect(0, 0, 256, 256);
  const r = zufall(23);
  for (let i = 0; i < 140; i += 1) {
    x.fillStyle = `rgba(${r() < 0.5 ? "70, 72, 86" : "6, 6, 10"}, ${0.05 + r() * 0.1})`;
    x.fillRect(r() * 256, r() * 256, 8 + r() * 46, 3 + r() * 14);
  }
  // Nähte der Bahnen (alle 64 Bildpunkte = 2 m), dazwischen versetzte Querstöße
  x.fillStyle = "#2c2e39";
  for (let i = 0; i < 4; i += 1) {
    x.fillRect(0, i * 64, 256, 2);
    x.fillRect(((i * 97) % 200) + 20, i * 64, 2, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Schein der Stadt am Horizont: unten hell, nach oben durchsichtig. */
function horizontTextur() {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 128;
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, "rgba(96, 62, 84, 0.9)");
  g.addColorStop(0.3, "rgba(58, 40, 78, 0.5)");
  g.addColorStop(1, "rgba(20, 16, 40, 0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * @param {{ root: THREE.Group, hoch: THREE.Group, low: boolean, halbX: number, halbZ: number, hoehe: number }} o
 * @returns {{ hinten: THREE.Group, vorn: THREE.Group, teilung: number, update: Function, dispose: Function,
 *   blitz: { hell: number, farbe: THREE.Color }, knalle: { x, y, z, gross }[] }}
 *   hinten/vorn: die beiden Klappen — was daran hängt, fährt mit; blitz: Schein der letzten Rakete (für das Licht im
 *   Saal); knalle: in diesem Bild geplatzte Raketen (der Aufrufer leert die Liste).
 */
export function baueDach({ root, hoch, low = false, halbX: HX, halbZ: HZ, hoehe: H }) {
  const geos = [];
  const mats = [];
  const texs = [];
  const std = (o) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 1, ...o });
    mats.push(m);
    return m;
  };
  const basis = (o) => {
    const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
    mats.push(m);
    return m;
  };
  const kasten = (w, h, d, m, x, y, z, eltern) => {
    const g = new THREE.BoxGeometry(w, h, d);
    geos.push(g);
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    eltern.add(o);
    return o;
  };

  // ── Festes Dach: vier Platten um die Luke, oben eine Brüstung und ein paar Aufbauten ──
  const DICK = 0.25;
  const deckeM = std({ color: "#0c0c11" });
  const balkenM = std({ color: "#15151b", roughness: 0.7 });
  const lukeT = LUKE.z1 - LUKE.z0;
  const lukeM = (LUKE.z0 + LUKE.z1) / 2;
  kasten(HX * 2, DICK, LUKE.z0 + HZ, deckeM, 0, H + DICK / 2, (-HZ + LUKE.z0) / 2, hoch);
  kasten(HX * 2, DICK, HZ - LUKE.z1, deckeM, 0, H + DICK / 2, (HZ + LUKE.z1) / 2, hoch);
  // die Seitenplatten haben je ein Loch über dem Gogo-Käfig: vier Stücke um das Loch herum
  // → [Breite, Tiefe, Mitte x (ohne Vorzeichen), Mitte z] der Stücke einer Seite
  const KL = KAEFIG_LUKE.halb;
  const kx = Math.abs(KAEFIGE[0].x);
  const kz = KAEFIGE[0].z;
  const seitenStuecke = [
    [HX - LUKE.x, LUKE.z1 - (kz + KL), (HX + LUKE.x) / 2, (LUKE.z1 + kz + KL) / 2], // vor dem Loch (zum Eingang hin)
    [HX - LUKE.x, kz - KL - LUKE.z0, (HX + LUKE.x) / 2, (kz - KL + LUKE.z0) / 2], // hinter dem Loch
    [kx - KL - LUKE.x, KL * 2, (kx - KL + LUKE.x) / 2, kz], // zwischen großer Luke und Loch
    [HX - (kx + KL), KL * 2, (HX + kx + KL) / 2, kz], // zwischen Loch und Außenwand
  ];
  for (const s of [-1, 1]) for (const [w, d, x, z] of seitenStuecke) kasten(w, DICK, d, deckeM, s * x, H + DICK / 2, z, hoch);
  // Balken längs: außen wie bisher, innen als Laufschienen der Klappen direkt neben der Luke
  for (const x of [-15, 15]) kasten(0.5, 0.6, HZ * 2, balkenM, x, H - 0.3, 0, hoch);
  for (const s of [-1, 1]) kasten(0.3, 0.5, HZ * 2, balkenM, s * (LUKE.x + 0.17), H - 0.25, 0, hoch);
  // Von oben fällt kein Licht auf das Dach (die Lampen hängen darunter) — beleuchtet gebaut war es eine schwarze
  // Fläche ohne Halt für das Auge. Dachhaut, Brüstung und Aufbauten leuchten deshalb matt selbst.
  const hautTex = dachhautTextur();
  texs.push(hautTex);
  const hautM = basis({ map: hautTex });
  const haut = (w, d, x, z) => {
    const g = new THREE.PlaneGeometry(w, d);
    // die Bahnen überall gleich breit: die Textur nach der Größe des Stücks kacheln
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (uv.getX(i) * w) / 8, (uv.getY(i) * d) / 8);
    geos.push(g);
    const o = new THREE.Mesh(g, hautM);
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, H + DICK + 0.006, z);
    hoch.add(o);
  };
  haut(HX * 2, LUKE.z0 + HZ, 0, (-HZ + LUKE.z0) / 2);
  haut(HX * 2, HZ - LUKE.z1, 0, (HZ + LUKE.z1) / 2);
  for (const s of [-1, 1]) for (const [w, d, x, z] of seitenStuecke) haut(w, d, s * x, z);
  // Deckel der Käfig-Luken: liegen AUF dem Dach über dem Loch (etwas größer als es) und fahren mit der großen Luke auf
  const deckelKM = deckeM; // (wie die Decke: von unten fällt die geschlossene Luke kaum auf)
  const kaefigDeckel = KAEFIGE.map((k) => kasten(KL * 2 + 0.3, 0.12, KL * 2 + 0.3, deckelKM, k.x, H + DICK + 0.07, k.z, hoch));
  const bruestungM = basis({ color: "#34363f" });
  for (const [w, d, x, z] of [[HX * 2, 0.3, 0, -HZ + 0.15], [HX * 2, 0.3, 0, HZ - 0.15], [0.3, HZ * 2, -HX + 0.15, 0], [0.3, HZ * 2, HX - 0.15, 0]]) kasten(w, 0.5, d, bruestungM, x, H + DICK + 0.25, z, hoch);
  // Rahmen um die Luke: ein heller Rand, an dem man von oben die Öffnung erkennt
  const rahmenM = basis({ color: "#4a4c57" });
  for (const [w, d, x, z] of [[LUKE.x * 2 + 0.5, 0.25, 0, LUKE.z0 - 0.125], [LUKE.x * 2 + 0.5, 0.25, 0, LUKE.z1 + 0.125], [0.25, lukeT, -LUKE.x - 0.125, lukeM], [0.25, lukeT, LUKE.x + 0.125, lukeM]]) kasten(w, 0.16, d, rahmenM, x, H + DICK + 0.08, z, hoch);
  // Lüftung und Aufbauten auf dem Dach: geben von oben den Maßstab; auf dem höchsten ein rotes Warnlicht
  const aufbauM = basis({ color: "#2b2d38" });
  const deckelM = basis({ color: "#41434f" });
  for (const [w, h, d, x, z] of [[2.2, 0.9, 1.4, -13, 9.5], [1.2, 0.6, 1.2, -10.2, 11.2], [3.0, 0.5, 2.0, 12.5, 8.6], [1.0, 1.3, 1.0, 16.2, -11.4], [1.6, 0.7, 2.4, -15.5, -4]]) {
    kasten(w, h, d, aufbauM, x, H + DICK + h / 2, z, hoch);
    kasten(w + 0.12, 0.06, d + 0.12, deckelM, x, H + DICK + h + 0.03, z, hoch);
  }
  kasten(0.14, 0.14, 0.14, basis({ color: "#ff3020" }), 16.2, H + DICK + 1.43, -11.4, hoch);

  // ── Die beiden Klappen: fahren knapp unter dem festen Dach nach hinten und nach vorn ──
  const warnM = basis({ color: "#1a1206" });
  const klappe = (z0, z1) => {
    const g = new THREE.Group();
    hoch.add(g);
    const lang = z1 - z0;
    const mitte = (z0 + z1) / 2;
    kasten(LUKE.x * 2, 0.1, lang, deckeM, 0, H - 0.07, mitte, g);
    // Balkenstücke, wo vorher die durchgehenden Deckenbalken lagen (flacher: sie fahren über die Laser hinweg)
    for (const x of [-7.5, 0, 7.5]) kasten(0.5, 0.4, lang - 0.1, balkenM, x, H - 0.32, mitte, g);
    return g;
  };
  const platteHinten = klappe(LUKE.z0, LUKE.teilung);
  // was unter der hinteren Klappe hängt, sitzt in einer eigenen Gruppe (fährt weniger weit als die Platte)
  const hinten = new THREE.Group();
  hoch.add(hinten);
  const vorn = klappe(LUKE.teilung, LUKE.z1);
  // Warnleisten an der Stoßkante: blinken orange, solange sich die Klappen bewegen
  kasten(LUKE.x * 2 - 0.6, 0.05, 0.08, warnM, 0, H - 0.15, LUKE.teilung - 0.08, platteHinten);
  kasten(LUKE.x * 2 - 0.6, 0.05, 0.08, warnM, 0, H - 0.15, LUKE.teilung + 0.08, vorn);
  const wegH = LUKE.teilung - LUKE.z0; // so weit fährt die hintere Klappe
  const wegV = LUKE.z1 - LUKE.teilung;

  // ── Draußen ──
  const draussen = new THREE.Group();
  draussen.visible = false;
  root.add(draussen);
  // (seit 27.11.2026 mit zwei Löchern: dort taucht die Röhre der Achterbahn in die Erde — ../achterbahn.js)
  const grundForm = new THREE.Shape();
  grundForm.moveTo(-450, -450);
  grundForm.lineTo(450, -450);
  grundForm.lineTo(450, 450);
  grundForm.lineTo(-450, 450);
  grundForm.closePath();
  for (const umriss of portalLoecher()) {
    const loch = new THREE.Path();
    // (die Fläche liegt um −90° um x gedreht: ihr y ist −z in der Welt)
    umriss.forEach(([x, z], i) => (i ? loch.lineTo(x, -z) : loch.moveTo(x, -z)));
    loch.closePath();
    grundForm.holes.push(loch);
  }
  // (und eines unter dem Spaßraum: sein Boden liegt 1,1 m tiefer — die Fläche ginge sonst quer durch die Halle;
  // die Kanten liegen unter ihren Wänden)
  {
    const S = SPASS;
    const loch = new THREE.Path();
    loch.moveTo(S.x0 - 0.1, -(S.z1 + 0.3));
    loch.lineTo(S.x1 + 0.1, -(S.z1 + 0.3));
    loch.lineTo(S.x1 + 0.1, -(S.z0 - 0.1));
    loch.lineTo(S.x0 - 0.1, -(S.z0 - 0.1));
    loch.closePath();
    grundForm.holes.push(loch);
  }
  // (und eines für die Festwiese — dort liegt seit Runde 59 eine eigene Wiese, scene/feld3d.js; ohne das Loch lägen
  // zwei Flächen aufeinander und flimmerten)
  {
    const W = WIESE_BODEN;
    const loch = new THREE.Path();
    loch.moveTo(W.x0, -W.z1);
    loch.lineTo(W.x1, -W.z1);
    loch.lineTo(W.x1, -W.z0);
    loch.lineTo(W.x0, -W.z0);
    loch.closePath();
    grundForm.holes.push(loch);
  }
  const grund = new THREE.Mesh(new THREE.ShapeGeometry(grundForm), basis({ color: "#07080d" }));
  grund.rotation.x = -Math.PI / 2;
  grund.position.y = STADT_BODEN;
  geos.push(grund.geometry);
  draussen.add(grund);

  // Häuser: ein Kranz um den Saal, nah niedrig, weiter weg auch hoch (ein Zeichenaufruf)
  const r = zufall(97);
  const hausGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  // das Dach jedes Hauses (Fläche +y, Ecken 8–11) zeigt auf eine dunkle Stelle der Fenster-Textur — sonst lägen
  // von oben gesehen Fenster auf den Dächern
  for (let i = 8; i < 12; i += 1) hausGeo.attributes.uv.setXY(i, 0.004, 0.004);
  geos.push(hausGeo);
  const fenster = fensterTextur();
  texs.push(fenster);
  // (dazu die Hochhäuser an der Achterbahn: sie stehen fest, damit der Zug knapp daran vorbeifährt)
  const HAEUSER = (low ? 60 : 120) + HOCHHAEUSER.length;
  const haeuser = new THREE.InstancedMesh(hausGeo, basis({ map: fenster }), HAEUSER);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const farbe = new THREE.Color();
  const achseY = new THREE.Vector3(0, 1, 0);
  let gesetzt = 0;
  const tuerme = []; // Dachmitte hoher Häuser (für rote Warnlichter)
  const daecher = []; // Dächer, von denen Scheinwerfer in den Himmel leuchten
  for (const h of HOCHHAEUSER) {
    haeuser.setMatrixAt(gesetzt, m4.compose(v.set(h.x, -0.12, h.z), q.identity(), s3.set(h.b, h.h, h.t)));
    tuerme.push(h.x, h.h + 0.5, h.z);
    if (gesetzt % 2 === 0) daecher.push([h.x, h.h, h.z]);
    const hell = 0.74 + ((gesetzt * 37) % 10) / 40;
    haeuser.setColorAt(gesetzt, farbe.setRGB(hell * 0.92, hell * 0.97, hell));
    gesetzt += 1;
  }
  for (let versuch = 0; versuch < 900 && gesetzt < HAEUSER; versuch += 1) {
    const winkel = r() * Math.PI * 2;
    const weit = 32 + Math.pow(r(), 1.4) * 150;
    const x = Math.sin(winkel) * weit * 1.15;
    const z = Math.cos(winkel) * weit;
    const breit = 7 + r() * 10;
    const tief = 7 + r() * 10;
    const hochH = weit < 62 ? 5 + r() * 7 : 8 + r() * r() * 40;
    // nicht im Saal und nicht direkt an seiner Wand
    if (Math.abs(x) < HX + 5 + breit / 2 && Math.abs(z) < HZ + 5 + tief / 2) continue;
    // und nicht im Hof mit dem Pool links neben dem Saal (../aussen.js HOF, mit Luft drumherum)
    // (seit 27.11.2026 bis z −13 hinunter: dort steht der Anbau mit den VIP-Räumen, ebenen.js VIP_RAEUME)
    if (x + breit / 2 > -52.5 && x - breit / 2 < -20 && z + tief / 2 > -16 && z - tief / 2 < 17) continue; // (seit Runde 37 bis x −52,5: Hof und Spaßraum größer)
    // und nicht auf dem Anbau rechts neben der Bar (Runde 59: Billardzimmer und Eisbar bis x 30,4, ../anbau.js ANBAU)
    if (x + breit / 2 > 18 && x - breit / 2 < 34 && z + tief / 2 > -18 && z - tief / 2 < 9) continue;
    // und nicht auf der Festwiese hinter dem Club (Runde 60: Platz, Gasse rechts am Haus, Weg an der Fahrbahn — ../festwiese.js ZAUN)
    if (x + breit / 2 > 6 && x - breit / 2 < 66 && z + tief / 2 > -66 && z - tief / 2 < 24) continue;
    // und nicht auf der Straße vor dem Club samt Fahrbahn (../aussen.js STRASSE, seit 27.11.2026 größer)
    if (x + breit / 2 > -24 && x - breit / 2 < 28 && z + tief / 2 > 13 && z - tief / 2 < 30) continue;
    // und nicht auf der Achterbahn: entlang der Schiene bleibt eine Gasse frei (die Hochhäuser oben stehen schon)
    if (!bahnFrei(x, z, Math.hypot(breit, tief) / 2) || HOCHHAEUSER.some((h) => Math.abs(x - h.x) < (breit + h.b) / 2 + 2 && Math.abs(z - h.z) < (tief + h.t) / 2 + 2)) continue;
    q.setFromAxisAngle(achseY, (r() - 0.5) * 0.5);
    haeuser.setMatrixAt(gesetzt, m4.compose(v.set(x, -0.12, z), q, s3.set(breit, hochH, tief)));
    if (hochH > 20) tuerme.push(x, hochH + 0.5, z);
    if (hochH > 9 && gesetzt % 4 === 0) daecher.push([x, hochH, z]);
    const hell = 0.55 + r() * 0.45;
    haeuser.setColorAt(gesetzt, farbe.setRGB(hell, hell * (0.9 + r() * 0.1), hell * (0.85 + r() * 0.2)));
    gesetzt += 1;
  }
  haeuser.count = gesetzt;
  haeuser.frustumCulled = false;
  draussen.add(haeuser);

  // Laternen: warme Punkte entlang der Straßen
  const punktTex = punktTextur();
  texs.push(punktTex);
  // Laternen in Reihen entlang der Straßen (ein Raster aus Längs- und Querstraßen): von oben liest sich die Stadt
  // so als Netz aus Lichterketten. Vorher standen sie nur an den Kreuzungen — von ganz oben war die Stadt dunkel.
  const lampen = [];
  for (let g = -9; g <= 9; g += 1) {
    for (let s = -190; s <= 190; s += 6.5) {
      for (const [x, z] of [[g * 21 + (r() - 0.5), s], [s, g * 19 + (r() - 0.5)]]) {
        if (Math.abs(x) < HX + 3 && Math.abs(z) < HZ + 3) continue;
        if (x > 7 && x < 64 && z > -64 && z < 23) continue; // (Runde 60: keine Laternen mitten auf der Festwiese)
        lampen.push(x, 4.5, z);
      }
    }
  }
  const lampenGeo = new THREE.BufferGeometry();
  lampenGeo.setAttribute("position", new THREE.Float32BufferAttribute(lampen, 3));
  geos.push(lampenGeo);
  const lampenMat = new THREE.PointsMaterial({ map: punktTex, size: 2.4, color: "#ffb866", transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  mats.push(lampenMat);
  const lampenP = new THREE.Points(lampenGeo, lampenMat);
  lampenP.frustumCulled = false;
  draussen.add(lampenP);

  // rote Warnlichter auf den hohen Häusern (blinken langsam)
  const warnGeo = new THREE.BufferGeometry();
  warnGeo.setAttribute("position", new THREE.Float32BufferAttribute(tuerme, 3));
  geos.push(warnGeo);
  const warnLichtMat = new THREE.PointsMaterial({ map: punktTex, size: 5, color: "#ff2a1a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  mats.push(warnLichtMat);
  const warnLichter = new THREE.Points(warnGeo, warnLichtMat);
  warnLichter.frustumCulled = false;
  draussen.add(warnLichter);

  // Scheinwerfer in den Himmel: von Dächern der Stadt und von den vier Ecken des eigenen Dachs (ein Zeichenaufruf).
  // Jeder Strahl ist ein schmaler, nach oben weiter werdender Kegel, der langsam über den Himmel schwenkt.
  const strahlGeo = new THREE.CylinderGeometry(3.4, 0.25, 1, 10, 1, true).translate(0, 0.5, 0);
  geos.push(strahlGeo);
  const strahlMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  mats.push(strahlMat);
  const strahlOrte = [...daecher.slice(0, low ? 8 : 18), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => [sx * (HX - 1.2), H + 0.6, sz * (HZ - 1.2)])];
  const strahlen = new THREE.InstancedMesh(strahlGeo, strahlMat, strahlOrte.length);
  const strahlFarben = ["#ff3f9e", "#19d3c5", "#dfeaff", "#8a4dff", "#ffd34d"];
  strahlOrte.forEach((o, i) => strahlen.setColorAt(i, farbe.set(strahlFarben[i % strahlFarben.length])));
  strahlen.frustumCulled = false;
  draussen.add(strahlen);
  const strahlE = new THREE.Euler();

  // Himmel: Sterne (feste Größe in Bildpunkten), Mond, Schein am Horizont
  // (seit Runde 59 in einer eigenen Gruppe, die mit der Kamera wandert — wie eine Himmelskugel. Vorher stand alles fest
  // um den Saal: Der Schein am Horizont ist ein Zylinder mit 395 m Halbmesser, und die Achterbahn fährt im Trichter bis
  // 407 m hinaus — sie fuhr zweimal je Runde durch ihn hindurch (Nutzer: „fährt man immer durch eine Nebelwand, sieht
  // aus wie die Map Border“). Auf der Festwiese stünde man sogar außerhalb von Himmel und Wolkendecke.)
  const himmel = new THREE.Group();
  draussen.add(himmel);
  const STERNE = low ? 300 : 700;
  const sternPos = new Float32Array(STERNE * 3);
  const sternFarbe = new Float32Array(STERNE * 3);
  for (let i = 0; i < STERNE; i += 1) {
    const w = r() * Math.PI * 2;
    const hoehe = Math.asin(0.04 + r() * 0.96); // nur über dem Horizont
    sternPos[i * 3] = Math.cos(hoehe) * Math.sin(w) * 380;
    sternPos[i * 3 + 1] = Math.sin(hoehe) * 380;
    sternPos[i * 3 + 2] = Math.cos(hoehe) * Math.cos(w) * 380;
    const hell = 0.25 + Math.pow(r(), 3) * 0.75;
    sternFarbe[i * 3] = hell;
    sternFarbe[i * 3 + 1] = hell * (0.92 + r() * 0.08);
    sternFarbe[i * 3 + 2] = hell * (0.85 + r() * 0.15);
  }
  const sternGeo = new THREE.BufferGeometry();
  sternGeo.setAttribute("position", new THREE.BufferAttribute(sternPos, 3));
  sternGeo.setAttribute("color", new THREE.BufferAttribute(sternFarbe, 3));
  geos.push(sternGeo);
  const sternMat = new THREE.PointsMaterial({ map: punktTex, size: low ? 3 : 4, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  mats.push(sternMat);
  const sterne = new THREE.Points(sternGeo, sternMat);
  sterne.frustumCulled = false;
  himmel.add(sterne);
  const mondTex = mondTextur();
  // (Runde 55: durchs Teleskop auf dem Dach hat der Mond ein Gesicht und zwinkert — sonst sieht man es nicht)
  const mondGesichter = [mondTextur(1), mondTextur(2)];
  let mondMitGesicht = false;
  texs.push(mondTex, ...mondGesichter);
  const mond = new THREE.Mesh(new THREE.CircleGeometry(17, 40), basis({ map: mondTex, transparent: true, depthWrite: false }));
  geos.push(mond.geometry);
  // steht hinter der Bühne schräg über der Luke: wer auf der Tanzfläche zur Bühne schaut, hat ihn vor sich
  mond.position.set(-90, 250, -265);
  mond.lookAt(0, 0, 0);
  himmel.add(mond);
  // ── GEHEIMNIS (Runde 55, nur durchs Teleskop zu erkennen): Im hohen Haus hinter dem Kettenlift tanzt jemand allein
  // in seinem Wohnzimmer — von der Terrasse aus ein warmes Fenster unter vielen. Bild alle 0,12 s neu, nur wenn man
  // draußen ist. ──
  const tanzHaus = HOCHHAEUSER.find((h) => h.x === 22 && h.z === -78);
  const tanzC = document.createElement("canvas");
  tanzC.width = 64;
  tanzC.height = 48;
  const tanzTex = new THREE.CanvasTexture(tanzC);
  tanzTex.colorSpace = THREE.SRGBColorSpace;
  texs.push(tanzTex);
  let tanzBild = -1;
  if (tanzHaus) {
    const fenster = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.42), basis({ map: tanzTex }));
    geos.push(fenster.geometry);
    fenster.position.set(tanzHaus.x - 1.2, 31.5, tanzHaus.z + tanzHaus.t / 2 + 0.07);
    draussen.add(fenster);
  }
  /** Ein Bild des Tänzers im Fenster: Zimmer, Lichtpunkte einer Discokugel, der Blob mit Armen hoch und runter. */
  function tanzMalen(n) {
    const x = tanzC.getContext("2d");
    x.fillStyle = "#3a2416";
    x.fillRect(0, 0, 64, 48);
    const licht = ["#ff3f9e", "#19d3c5", "#ffd23f"][Math.floor(n / 4) % 3];
    x.fillStyle = licht;
    x.globalAlpha = 0.35;
    for (let i = 0; i < 6; i += 1) x.fillRect((i * 13 + n * 5) % 64, (i * 7 + n * 3) % 30, 3, 3);
    x.globalAlpha = 1;
    // Fensterkreuz
    x.fillStyle = "#1a120c";
    x.fillRect(31, 0, 2, 48);
    x.fillRect(0, 22, 64, 2);
    // der Tänzer: wippt, schiebt sich hin und her, Arme abwechselnd hoch
    const px = 32 + Math.sin(n * 0.7) * 10;
    const hops = Math.abs(Math.sin(n * 1.3)) * 3;
    x.fillStyle = "#14100c";
    x.beginPath();
    x.ellipse(px, 34 - hops, 6, 9, 0, 0, Math.PI * 2);
    x.fill();
    x.beginPath();
    x.arc(px, 21 - hops, 5, 0, Math.PI * 2);
    x.fill();
    x.lineWidth = 2.5;
    x.strokeStyle = "#14100c";
    const hoch = n % 2;
    x.beginPath();
    x.moveTo(px - 5, 30 - hops);
    x.lineTo(px - 10, hoch ? 16 - hops : 34 - hops);
    x.moveTo(px + 5, 30 - hops);
    x.lineTo(px + 10, hoch ? 34 - hops : 16 - hops);
    x.stroke();
    tanzTex.needsUpdate = true;
  }
  const horizontTex = horizontTextur();
  texs.push(horizontTex);
  const horizont = new THREE.Mesh(new THREE.CylinderGeometry(395, 395, 150, 40, 1, true), basis({ map: horizontTex, transparent: true, depthWrite: false, side: THREE.BackSide }));
  geos.push(horizont.geometry);
  horizont.position.y = 70;
  horizont.renderOrder = -5; // hinter Sternen und Raketen
  himmel.add(horizont);

  // ── Wolkendecke (seit 27.11.2026, ../wetter.js): eine Kuppel über der Stadt, die bei Regen aufzieht. Sie verdeckt
  // Sterne und Mond (die blenden dafür aus) und leuchtet bei jedem Blitz auf. Ohne Wetter unsichtbar (kostet nichts).
  const wolkenTex = (() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#808080";
    x.fillRect(0, 0, 512, 256);
    const rw = zufall(77);
    // weiche helle und dunkle Ballen; was über den Rand geht, kommt auf der anderen Seite wieder (nahtlos ringsum)
    for (let i = 0; i < 260; i += 1) {
      const px = rw() * 512;
      const py = rw() * 256;
      const pr = 14 + rw() * 60;
      const hell = rw() < 0.5;
      for (const dx of [-512, 0, 512]) {
        const g = x.createRadialGradient(px + dx, py, 0, px + dx, py, pr);
        g.addColorStop(0, hell ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.26)");
        g.addColorStop(1, "rgba(128,128,128,0)");
        x.fillStyle = g;
        x.fillRect(px + dx - pr, py - pr, pr * 2, pr * 2);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(3, 1);
    return t;
  })();
  texs.push(wolkenTex);
  const wolkenGrund = new THREE.Color("#3a4152"); // (#1d2029 war vom Nachthimmel nicht zu unterscheiden)
  const wolkenBlitz = new THREE.Color("#d2dcff");
  const wolkenM = basis({ map: wolkenTex, color: wolkenGrund.clone(), transparent: true, opacity: 0, depthWrite: false, side: THREE.BackSide });
  const wolkenDecke = new THREE.Mesh(new THREE.SphereGeometry(360, 40, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), wolkenM);
  geos.push(wolkenDecke.geometry);
  wolkenDecke.renderOrder = -4; // vor dem Horizont, hinter Raketen und Blitzen
  // (sichtbar gebaut, damit sie mit dem Draußen vorab übersetzt wird — das erste wetter() blendet sie aus)
  himmel.add(wolkenDecke);
  /** Wetter: wolken 0…1 (Decke dicht, Sterne und Mond weg), hell 0…1 (ein Blitz erhellt die Wolken). */
  function wetter(wolken = 0, hell = 0, time = 0) {
    wolkenDecke.visible = wolken > 0.005;
    wolkenM.opacity = Math.min(0.94, wolken * 0.94);
    wolkenM.color.copy(wolkenGrund).lerp(wolkenBlitz, Math.min(1, hell));
    wolkenTex.offset.x = (time * 0.0016) % 1; // die Wolken ziehen langsam
    sternMat.opacity = 1 - 0.95 * wolken;
    mond.material.opacity = 1 - 0.97 * wolken;
  }

  // ── Feuerwerk ──
  const plan = feuerwerkPlan();
  const wolke = baueWolke(low ? 800 : 3400, punktTex);
  mats.push(wolke.mat);
  geos.push(wolke.geo);
  wolke.punkte.visible = false;
  root.add(wolke.punkte);
  const c1 = new THREE.Color();
  const c2 = new THREE.Color();
  const blitz = { hell: 0, farbe: new THREE.Color("#ffffff") };
  const knalle = [];
  const starts = []; // in diesem Bild gestartete Raketen (für das Pfeifen) — der Aufrufer leert die Liste
  let sekAlt = null;
  let lebend = 0;
  // Salve des DJs: zusätzliche Raketen mit eigener Startzeit (Sekunden des laufenden Flugs)
  let salven = [];
  let salveNr = 0;
  let sekJetzt = null;
  // Raketen von der Rampe auf der Dachterrasse (Runde 55): unabhängig vom Flug, nach der Uhr dieses Bilds; neueFunken:
  // in diesem Bild ist etwas dazugekommen (sonst blieb die Wolke aus, solange nichts lief — „lebend“ zählt erst danach)
  let eigene = [];
  let neueFunken = false;

  // ── Drohnen-Schau: Lichtpunkte, die hinter der Bühne am Himmel nacheinander Bilder formen (ein Zeichenaufruf) ──
  const bilder = drohnenBilder();
  const DR = { x: 0, y: 30, z: -70, gross: 13 }; // Mitte und halbe Größe des Bilds am Himmel
  const drPos = new Float32Array(DROHNEN * 3);
  const drGeo = new THREE.BufferGeometry();
  drGeo.setAttribute("position", new THREE.BufferAttribute(drPos, 3));
  geos.push(drGeo);
  const drMat = new THREE.PointsMaterial({ map: punktTex, size: 1.5, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  mats.push(drMat);
  const drohnen = new THREE.Points(drGeo, drMat);
  drohnen.frustumCulled = false;
  drohnen.visible = false;
  root.add(drohnen);
  const drFarben = bilder.map((b) => new THREE.Color(b.farbe));

  // ── Laser-Drohnen: ein Ring aus Drohnen kreist über den schwebenden Plattformen. Jede schießt drei Strahlen; wohin,
  // sagt die Figur, die alle 16 Schläge wechselt (../himmel.js): Netz zwischen den Drohnen, ein Zelt aus Licht mit
  // der Spitze hoch über der Fläche, lange Fächer hinaus in den Himmel, ein Wirbel, der sich über der Tanzfläche
  // dreht. Dazu Werfer am Rand der Dachluke, die schon beim Aufsteigen Scheren aus Licht in den Himmel legen (auch
  // wer unten bleibt, sieht sie durch die Luke). Körper, Lichter und alle Strahlen sind je ein Zeichenaufruf.
  // (Nutzer 24.11.2026: „irgendwie fehlen so Elemente über dem Dach“; 25.11.2026: „noch mehr Action im Himmel, die
  // Laser ein bisschen ändern“ — vorher gab es nur das Netz und je einen Strahl nach unten.)
  const LD = low ? 6 : 10;
  const LD_JE = 3; // Strahlen je Drohne
  const DL = low ? 4 : 8; // Werfer am Rand der Luke, je zwei Strahlen
  const LD_MITTE = { x: 0, z: -3.6, rx: 13, rz: 11, hoch: 8.5 }; // Ring um Tanzfläche und Bühne; hoch: über der Tanzfläche
  const ldKoerperGeo = new THREE.BoxGeometry(0.62, 0.12, 0.62);
  geos.push(ldKoerperGeo);
  const ldKoerper = new THREE.InstancedMesh(ldKoerperGeo, basis({ color: "#23252e" }), LD);
  ldKoerper.frustumCulled = false;
  const ldPos = new Float32Array(LD * 3);
  const ldGeo = new THREE.BufferGeometry();
  ldGeo.setAttribute("position", new THREE.BufferAttribute(ldPos, 3));
  geos.push(ldGeo);
  const ldLichtMat = new THREE.PointsMaterial({ map: punktTex, size: 1.3, color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  mats.push(ldLichtMat);
  const ldLichter = new THREE.Points(ldGeo, ldLichtMat);
  ldLichter.frustumCulled = false;
  const ldStrahlGeo = new THREE.CylinderGeometry(0.06, 0.06, 1, 5, 1, true).translate(0, 0.5, 0);
  geos.push(ldStrahlGeo);
  const ldStrahlMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  mats.push(ldStrahlMat);
  const LD_STRAHLEN = LD * LD_JE + DL * 2;
  const ldStrahlen = new THREE.InstancedMesh(ldStrahlGeo, ldStrahlMat, LD_STRAHLEN);
  ldStrahlen.frustumCulled = false;
  // (additiv gemischt: ein schwarzer Strahl ist unsichtbar — so blendet jeder Strahl einzeln über seine Farbe)
  for (let i = 0; i < LD_STRAHLEN; i += 1) ldStrahlen.setColorAt(i, farbe.set("#000000"));
  const ldGruppe = new THREE.Group();
  ldGruppe.visible = false;
  ldGruppe.add(ldKoerper, ldLichter, ldStrahlen);
  root.add(ldGruppe);
  let ldAn = 0;
  let dlAn = 0;
  const ldA = new THREE.Vector3();
  const ldB = new THREE.Vector3();
  const ldQ = new THREE.Quaternion();
  const ldS = new THREE.Vector3();
  const ldM = new THREE.Matrix4();
  const ldHoch = new THREE.Vector3(0, 1, 0);
  const LD_SPRUENGE = [3, 4, 2, 5]; // Figur „Netz“: zu welcher Drohne der Strahl geht (i + Sprung); wechselt alle paar Sekunden
  // Werfer am Rand der Luke: links und rechts, über ihre Länge verteilt
  const dlOrte = Array.from({ length: DL }, (_, j) => {
    const seite = j % 2 ? 1 : -1;
    const reihe = Math.floor(j / 2);
    const reihen = DL / 2;
    return { x: seite * (LUKE.x + 0.7), y: H + DICK + 0.3, z: LUKE.z0 + 1.6 + ((LUKE.z1 - LUKE.z0 - 3.2) * reihe) / Math.max(1, reihen - 1), seite };
  });
  const ldOrt = (i, time, hoehe, ziel) => {
    const w = (i / LD) * Math.PI * 2 + time * 0.14;
    return ziel.set(LD_MITTE.x + Math.cos(w) * LD_MITTE.rx, hoehe + LD_MITTE.hoch + Math.sin(time * 0.8 + i * 1.3) * 0.7, LD_MITTE.z + Math.sin(w) * LD_MITTE.rz);
  };
  /** Strahl Nr. n von a nach b legen. */
  const ldStrahl = (n, a, b) => {
    ldS.copy(b).sub(a);
    const lang = ldS.length();
    ldQ.setFromUnitVectors(ldHoch, ldS.multiplyScalar(1 / Math.max(0.001, lang)));
    ldStrahlen.setMatrixAt(n, ldM.compose(a, ldQ, ldS.set(1, lang, 1)));
  };

  // ── Lichtringe: drei Ringe aus Lichtpunkten kreisen wie Bahnen um die schwebende Fläche, kippen langsam
  // gegeneinander und weiten sich auf jeden Schlag (ein Zeichenaufruf; im Sparmodus weniger Punkte) ──
  const RING_JE = low ? 16 : 34;
  const RINGE = 3;
  const ringPos = new Float32Array(RINGE * RING_JE * 3);
  const ringFarbe = new Float32Array(RINGE * RING_JE * 3);
  const ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute("position", new THREE.BufferAttribute(ringPos, 3));
  ringGeo.setAttribute("color", new THREE.BufferAttribute(ringFarbe, 3));
  geos.push(ringGeo);
  const ringMat = new THREE.PointsMaterial({ map: punktTex, size: 0.7, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  mats.push(ringMat);
  const ringe = new THREE.Points(ringGeo, ringMat);
  ringe.frustumCulled = false;
  ringe.visible = false;
  root.add(ringe);
  const ringU = new THREE.Vector3();
  const ringV = new THREE.Vector3();
  const ringE = new THREE.Euler();

  // ── Sternschnuppen: ziehen alle paar Sekunden über den Himmel (Teilchen der Feuerwerks-Wolke, kein eigener
  // Zeichenaufruf). Fontänen am Rand der Luke sprühen im Takt nach oben (../himmel.js fontaeneAn). ──
  const schnuppen = [];
  let schnuppeIn = 3;
  const fontaenen = low ? [] : [-1, 1].flatMap((s) => [LUKE.z0 + 2.4, (LUKE.z0 + LUKE.z1) / 2, LUKE.z1 - 2.4].map((z) => ({ x: s * (LUKE.x + 1.3), z })));

  /** Ein Funke: wie neu() der Wolke, dazu Farbe, Bremsen, Fallen und ob er am Ende flackert. */
  function funke(x, y, z, vx, vy, vz, leben, gross, c, bremse, fall, flackern) {
    neueFunken = true;
    const i = wolke.neu(x, y, z, vx, vy, vz, leben, gross, gross * 0.4);
    Object.assign(wolke.teil[i], { r: c.r, g: c.g, b: c.b, bremse, fall, flackern });
  }
  /** Zufällige Richtung auf der Kugel. */
  function richtung(aus) {
    const y = Math.random() * 2 - 1;
    const w = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(1 - y * y);
    return aus.set(Math.cos(w) * rad, y, Math.sin(w) * rad);
  }

  function platzen(rk) {
    const n = Math.round((low ? 44 : 140) * rk.gross);
    c1.setHSL(rk.farbe, 1, 0.6);
    c2.setHSL((rk.farbe + (rk.art === 3 ? 0.45 : 0.07)) % 1, 1, 0.62);
    if (rk.art === 1) {
      // Ring: ein gekippter Kreis, in der Mitte ein kleiner weißer Kern
      const kippX = Math.random() * Math.PI;
      const kippZ = Math.random() * Math.PI;
      for (let i = 0; i < n; i += 1) {
        const w = (i / n) * Math.PI * 2;
        v.set(Math.cos(w), 0, Math.sin(w)).applyAxisAngle(s3.set(1, 0, 0), kippX).applyAxisAngle(s3.set(0, 0, 1), kippZ).multiplyScalar(19 * rk.gross);
        funke(rk.x, rk.y1, rk.z, v.x, v.y, v.z, 1.7 + Math.random() * 0.3, 1.6, c1, 1.7, 1.8, false);
      }
      c2.set("#ffffff");
      for (let i = 0; i < n / 5; i += 1) {
        richtung(v).multiplyScalar(5 + Math.random() * 4);
        funke(rk.x, rk.y1, rk.z, v.x, v.y, v.z, 1.0 + Math.random() * 0.5, 1.3, c2, 2, 1.5, true);
      }
    } else if (rk.art === 2) {
      // Weide: goldene Funken, die lange hängen und weit herabfallen
      c1.set("#ffc35a");
      for (let i = 0; i < n; i += 1) {
        richtung(v).multiplyScalar(12.5 * rk.gross * (0.7 + Math.random() * 0.4));
        funke(rk.x, rk.y1, rk.z, v.x, v.y, v.z, 2.6 + Math.random() * 1.0, 1.4, c1, 1.1, 3.6, true);
      }
    } else {
      // Kugel — bei „Doppelt“ eine zweite, kleinere in anderer Farbe darin
      const aussen = rk.art === 3 ? Math.round(n * 0.65) : n;
      for (let i = 0; i < n; i += 1) {
        const innen = i >= aussen;
        richtung(v).multiplyScalar((innen ? 9 : 17.5) * rk.gross * (0.88 + Math.random() * 0.24));
        funke(rk.x, rk.y1, rk.z, v.x, v.y, v.z, 1.7 + Math.random() * 0.7, 1.6, innen || i % 3 === 0 ? c2 : c1, 1.6, 2.2, i % 4 === 0);
      }
    }
    blitz.hell = Math.max(blitz.hell, 0.55 * rk.gross);
    blitz.farbe.copy(c1);
    knalle.push({ x: rk.x, y: rk.y1, z: rk.z, gross: rk.gross });
  }

  /**
   * Jedes Bild. fl: Stand aus ../flug.js (null = nichts läuft); punktMass: Meter → Bildpunkte in einem Meter Abstand;
   * kick: 0…1 auf den Schlag der Musik (die Laser der Drohnen pulsen damit); schlag: Zähler der Schläge (Kommazahl,
   * null ohne Musik) — danach wechseln die Figuren der Laser und zünden die Fontänen.
   */
  // aussen: jemand steht draußen oder eine Tür ist offen — dann sind Himmel und Stadt auch ohne offenes Dach zu sehen
  // kamera: Ort der Kamera — der Himmel (Sterne, Mond, Horizont, Wolkendecke) steht über ihr; null = fest um den Saal
  function update(dt, time, fl, punktMass, kick = 0, schlag = null, aussen = false, kamera = null) {
    const offen = fl ? fl.offen : 0;
    platteHinten.position.z = -offen * wegH;
    hinten.position.z = -offen * Math.min(wegH, RIG_WEG);
    vorn.position.z = offen * wegV;
    kaefigDeckel.forEach((d, i) => {
      d.position.z = KAEFIGE[i].z + offen * KAEFIG_LUKE.weg;
    });
    draussen.visible = offen > 0.001 || aussen;
    if (kamera) himmel.position.set(kamera.x, 0, kamera.z);
    else himmel.position.set(0, 0, 0);
    const faehrt = offen > 0.002 && offen < 0.998;
    warnM.color.set(faehrt && Math.floor(time * 4) % 2 ? "#ff9a1f" : "#1a1206");
    if (draussen.visible) {
      warnLichtMat.opacity = 0.25 + 0.75 * Math.max(0, Math.sin(time * 2.1));
      strahlOrte.forEach((o, i) => {
        // jeder Strahl schwenkt in seinem eigenen Tempo um die Senkrechte; je zwei kreuzen sich
        const kipp = 0.32 + 0.22 * Math.sin(time * (0.21 + (i % 5) * 0.045) + i * 1.9);
        strahlE.set(kipp, time * (0.13 + (i % 4) * 0.035) * (i % 2 ? 1 : -1) + i * 2.4, 0, "YXZ");
        strahlen.setMatrixAt(i, m4.compose(v.set(o[0], o[1], o[2]), q.setFromEuler(strahlE), s3.set(1, 150, 1)));
      });
      strahlen.instanceMatrix.needsUpdate = true;
    }

    const sek = fl ? fl.sek : null;
    sekJetzt = sek;
    if (sek !== null) {
      // nach einer Lücke (Fenster war im Hintergrund) nichts nachholen: nur was gerade dran ist
      const von = sekAlt !== null && sek - sekAlt >= 0 && sek - sekAlt < 0.6 ? sekAlt : sek;
      /** Eine Rakete, die zur Sekunde t0 startet: steigen lassen oder platzen, je nachdem, wo sie gerade ist. */
      const fliege = (rk, t0) => {
        const ende = t0 + rk.dauer;
        if (sek < t0 || von > ende) return;
        if (von <= t0) starts.push({ x: rk.x, y: rk.y0, z: rk.z });
        if (sek < ende) {
          // die Rakete steigt (schnell los, oben langsamer) und zieht einen goldenen Schweif
          const p = (sek - t0) / rk.dauer;
          const y = rk.y0 + (rk.y1 - rk.y0) * (1 - (1 - p) * (1 - p));
          c1.set("#ffd9a0");
          funke(rk.x, y, rk.z, 0, 0, 0, 0.09, 1.5, c1, 0, 0, false);
          if (Math.random() < dt * (low ? 35 : 70)) funke(rk.x + (Math.random() - 0.5) * 0.3, y - Math.random(), rk.z + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.8, -1.5, (Math.random() - 0.5) * 0.8, 0.35 + Math.random() * 0.35, 0.7, c1, 1, 1.5, true);
        } else if (von < ende) platzen(rk);
      };
      // Schleife: solange die Fläche oben ist, läuft die Runde immer wieder (gestartet wird nur bis zum Landen);
      // die vorige Runde mitrechnen — ihre letzten Raketen steigen noch
      const runde = Math.floor((sek - FLUG.feuerwerkAb) / FEUERWERK_SCHLEIFE_S);
      for (const n of [runde - 1, runde]) {
        if (n < 0) continue;
        const ab = FLUG.feuerwerkAb + n * FEUERWERK_SCHLEIFE_S;
        for (const rk of plan.schleife) if (ab + rk.t < fl.runter) fliege(rk, ab + rk.t);
      }
      // Finale: dichte Folge, sobald es hinuntergeht
      for (const rk of plan.finale) fliege(rk, fl.runter + rk.t);
      // Salven des DJs
      for (const s of salven) fliege(s.rk, s.t);
      salven = salven.filter((s) => sek < s.t + s.rk.dauer + 0.5 && sek >= s.t - 5);
    } else salven = [];
    sekAlt = sek;

    // Drohnen: erscheinen, wenn die Fläche oben ist, und verschwinden mit dem Landen
    const drSoll = fl && fl.oben ? 1 : 0;
    drMat.opacity += (drSoll - drMat.opacity) * Math.min(1, dt * 1.2);
    drohnen.visible = drMat.opacity > 0.01;
    if (drohnen.visible) {
      const st = drohnenStand(sek === null ? 0 : sek - FLUG.steigen[1], bilder.length);
      const a = bilder[st.von].punkte;
      const b = bilder[st.nach].punkte;
      for (let i = 0; i < DROHNEN; i += 1) {
        // jede Drohne schwebt ein wenig um ihren Platz; beim Wechsel fliegen sie nacheinander los (nicht alle zugleich)
        const eigen = Math.max(0, Math.min(1, st.anteil * 1.6 - (i / DROHNEN) * 0.6));
        const f = eigen * eigen * (3 - 2 * eigen);
        drPos[i * 3] = DR.x + (a[i][0] + (b[i][0] - a[i][0]) * f) * DR.gross + Math.sin(time * 0.9 + i) * 0.12;
        drPos[i * 3 + 1] = DR.y + (a[i][1] + (b[i][1] - a[i][1]) * f) * DR.gross + Math.cos(time * 0.7 + i * 1.7) * 0.12;
        drPos[i * 3 + 2] = DR.z + Math.sin(i * 12.9898) * 0.6;
      }
      drGeo.attributes.position.needsUpdate = true;
      drMat.color.copy(drFarben[st.von]).lerp(drFarben[st.nach], st.anteil);
    }
    // Laser-Drohnen: kommen mit der Fläche hoch, stehen oben über ihr und gehen beim Landen aus. Die Werfer am Rand
    // der Luke leuchten schon, sobald das Dach weit genug offen ist.
    ldAn += ((fl && fl.oben ? 1 : 0) - ldAn) * Math.min(1, dt * 1.5);
    dlAn += ((fl && offen > 0.7 ? 1 : 0) - dlAn) * Math.min(1, dt * 1.2);
    ldGruppe.visible = ldAn > 0.01 || dlAn > 0.01;
    ldKoerper.visible = ldLichter.visible = ldAn > 0.01;
    if (ldGruppe.visible) {
      const hoehe = fl ? fl.hoehe : 0;
      const zaehler = schlag ?? time * 2;
      const figur = laserFigur(schlag, time);
      const hell = ldAn * figur.blende;
      const sprung = LD_SPRUENGE[Math.floor(time / 7) % LD_SPRUENGE.length] % LD || 1;
      const mx = LD_MITTE.x;
      const mz = LD_MITTE.z + 1.2; // Mitte der Tanzfläche
      const boden = hoehe + 0.1;
      for (let i = 0; i < LD; i += 1) {
        ldOrt(i, time, hoehe, ldA);
        ldPos[i * 3] = ldA.x;
        ldPos[i * 3 + 1] = ldA.y - 0.1;
        ldPos[i * 3 + 2] = ldA.z;
        ldKoerper.setMatrixAt(i, ldM.compose(ldA, ldQ.identity(), ldS.set(1, 1, 1)));
        const wi = (i / LD) * Math.PI * 2 + time * 0.14; // Winkel der Drohne auf ihrem Ring
        // Farbe: im Netz und im Wirbel läuft der Regenbogen um den Ring, Zelt und Fächer sind zweifarbig
        const bunt = figur.nr === 0 || figur.nr === 3;
        farbe.setHSL(((((bunt ? i / LD : (i % 2) * 0.5) + time * 0.04) % 1) + 1) % 1, 1, 0.55);
        const n = i * LD_JE;
        let h0 = 1;
        let h1 = 1;
        let h2 = 0.5;
        if (figur.nr === 0) {
          // Netz: zur Drohne schräg gegenüber, ein Stern quer durch den Ring und ein Punkt, der über die Fläche wandert
          ldStrahl(n, ldA, ldOrt((i + sprung) % LD, time, hoehe, ldB));
          const w = wi + Math.PI + Math.sin(time * 0.7 + i) * 0.9;
          const weit = 1.5 + 3.5 * (0.5 + 0.5 * Math.sin(time * 0.5 + i * 2));
          ldStrahl(n + 1, ldA, ldB.set(mx + Math.cos(w) * weit, boden, mz + Math.sin(w) * weit));
          ldStrahl(n + 2, ldA, ldOrt((i + Math.floor(LD / 2)) % LD, time, hoehe, ldB));
          h2 = 0.35;
        } else if (figur.nr === 1) {
          // Zelt: alle treffen sich in einer Spitze hoch über der Fläche, darunter Wände aus Licht bis zum Boden
          ldStrahl(n, ldA, ldB.set(mx, hoehe + LD_MITTE.hoch + 10 + Math.sin(time * 0.9) * 2, mz));
          ldStrahl(n + 1, ldA, ldB.set(mx + (ldA.x - mx) * 0.4, boden, mz + (ldA.z - mz) * 0.4));
          ldStrahl(n + 2, ldA, ldOrt((i + 1) % LD, time, hoehe, ldB));
        } else if (figur.nr === 2) {
          // Fächer: zwei lange Strahlen hinaus in den Himmel, die als Welle um den Ring auf und ab schwenken
          const steil = 0.2 + 0.75 * (0.5 + 0.5 * Math.sin(zaehler * (Math.PI / 4) + i * ((Math.PI * 2) / LD) * 2));
          for (const [k, seit] of [[0, -0.3], [1, 0.3]]) {
            const w = wi + seit;
            ldStrahl(n + k, ldA, ldB.set(ldA.x + Math.cos(w) * Math.cos(steil) * 75, ldA.y + Math.sin(steil) * 75, ldA.z + Math.sin(w) * Math.cos(steil) * 75));
          }
          ldStrahl(n + 2, ldA, ldB.set(mx + (ldA.x - mx) * 0.15, boden, mz + (ldA.z - mz) * 0.15));
          h0 = h1 = 0.8;
        } else {
          // Wirbel: jeder Strahl trifft den Boden auf einem Kreis, weit um die Mitte verdreht — zusammen eine
          // Sanduhr aus Licht, die sich dreht und im Takt enger und weiter wird
          const dreh = time * 1.1;
          const eng = 2.2 + 2.2 * (0.5 + 0.5 * Math.sin(zaehler * (Math.PI / 8)));
          ldStrahl(n, ldA, ldB.set(mx + Math.cos(wi + 2.3 + dreh) * eng, boden, mz + Math.sin(wi + 2.3 + dreh) * eng));
          ldStrahl(n + 1, ldA, ldB.set(mx + Math.cos(wi - 2.3 - dreh) * eng, boden, mz + Math.sin(wi - 2.3 - dreh) * eng));
          ldStrahl(n + 2, ldA, ldOrt((i + 2) % LD, time, hoehe, ldB));
          h2 = 0.3;
        }
        ldStrahlen.setColorAt(n, c1.copy(farbe).multiplyScalar(hell * h0));
        ldStrahlen.setColorAt(n + 1, c1.copy(farbe).multiplyScalar(hell * h1));
        ldStrahlen.setColorAt(n + 2, c1.copy(farbe).multiplyScalar(hell * h2));
      }
      // Werfer am Rand der Luke: je zwei Strahlen als Schere, die sich im Takt öffnet und schließt; die ganze Reihe
      // neigt sich dabei langsam nach außen und zurück
      dlOrte.forEach((o, j) => {
        const reihe = Math.floor(j / 2);
        const aussen = o.seite * (0.12 + 0.5 * (0.5 + 0.5 * Math.sin(zaehler * (Math.PI / 16) + reihe * 0.7)));
        const schere = 0.1 + 0.55 * (0.5 + 0.5 * Math.sin(zaehler * (Math.PI / 4) + reihe * 1.1));
        ldA.set(o.x, o.y, o.z);
        farbe.setHSL((((reihe * 0.13 + time * 0.03 + 0.5) % 1) + 1) % 1, 1, 0.55);
        for (const k of [0, 1]) {
          const vz = k ? schere : -schere;
          ldStrahl(LD * LD_JE + j * 2 + k, ldA, ldB.set(o.x + Math.sin(aussen) * 130, o.y + Math.cos(aussen) * Math.cos(vz) * 130, o.z + Math.sin(vz) * 130));
          ldStrahlen.setColorAt(LD * LD_JE + j * 2 + k, c1.copy(farbe).multiplyScalar(dlAn * 0.7));
        }
      });
      ldKoerper.instanceMatrix.needsUpdate = true;
      ldStrahlen.instanceMatrix.needsUpdate = true;
      ldStrahlen.instanceColor.needsUpdate = true;
      ldGeo.attributes.position.needsUpdate = true;
      ldLichtMat.opacity = ldAn;
      ldStrahlMat.opacity = 0.26 + 0.34 * kick;
    }

    // Lichtringe um die schwebende Fläche
    ringMat.opacity = ldAn * 0.9;
    ringe.visible = ldAn > 0.01;
    if (ringe.visible) {
      const hoehe = fl ? fl.hoehe : 0;
      const weit = 15.5 + kick * 0.9;
      const kippen = 0.5 + 0.5 * Math.sin(time * 0.17); // 0 = alle drei liegen flach ineinander, 1 = weit gegeneinander gekippt
      for (let k = 0; k < RINGE; k += 1) {
        ringE.set((0.25 + k * 0.85) * kippen, time * 0.08 + k * 2.1, (k - 1) * 0.5 * kippen, "YXZ");
        ringU.set(1, 0, 0).applyEuler(ringE);
        ringV.set(0, 0, 1).applyEuler(ringE);
        c1.setHSL((((k / RINGE + time * 0.03) % 1) + 1) % 1, 1, 0.6);
        for (let j = 0; j < RING_JE; j += 1) {
          const a = (j / RING_JE) * Math.PI * 2 + time * (0.45 + k * 0.14) * (k % 2 ? -1 : 1);
          const n = (k * RING_JE + j) * 3;
          ringPos[n] = LD_MITTE.x + (Math.cos(a) * ringU.x + Math.sin(a) * ringV.x) * weit;
          ringPos[n + 1] = hoehe + 4.5 + (Math.cos(a) * ringU.y + Math.sin(a) * ringV.y) * weit;
          ringPos[n + 2] = LD_MITTE.z + (Math.cos(a) * ringU.z + Math.sin(a) * ringV.z) * weit;
          // jeder vierte Punkt ist ein heller „Kopf“, die anderen ziehen als Schweif hinterher
          const kopf = 1 - (j % 4) * 0.22;
          ringFarbe[n] = c1.r * kopf;
          ringFarbe[n + 1] = c1.g * kopf;
          ringFarbe[n + 2] = c1.b * kopf;
        }
      }
      ringGeo.attributes.position.needsUpdate = true;
      ringGeo.attributes.color.needsUpdate = true;
    }

    // Sternschnuppen und Fontänen (nur solange die Fläche oben ist)
    if (fl && fl.oben) {
      schnuppeIn -= dt;
      if (schnuppeIn <= 0) {
        schnuppeIn = 2.2 + Math.random() * 4;
        const w = Math.random() * Math.PI * 2;
        const steil = 0.45 + Math.random() * 0.55;
        const quer = w + Math.PI / 2 + (Math.random() - 0.5) * 0.8;
        schnuppen.push({ x: Math.sin(w) * Math.cos(steil) * 230, y: Math.sin(steil) * 230, z: Math.cos(w) * Math.cos(steil) * 230, vx: Math.sin(quer) * 150, vy: -45 - Math.random() * 40, vz: Math.cos(quer) * 150, t: 0.9 + Math.random() * 0.5 });
      }
      if (fontaenen.length && fontaeneAn(schlag, time)) {
        const zaehler = Math.floor(schlag ?? time * 2);
        c2.setHSL((((zaehler * 0.11) % 1) + 1) % 1, 1, 0.6);
        c1.set("#ffcf6a");
        for (const o of fontaenen) {
          const n = Math.random() < dt * 25 ? 2 : 1;
          for (let i = 0; i < n; i += 1) funke(o.x, H + 0.6, o.z, (Math.random() - 0.5) * 2.2, 17 + Math.random() * 5, (Math.random() - 0.5) * 2.2, 1.2 + Math.random() * 0.5, 0.4, Math.random() < 0.5 ? c1 : c2, 0.5, 13, true);
        }
      }
    }
    for (let i = schnuppen.length - 1; i >= 0; i -= 1) {
      const s = schnuppen[i];
      s.t -= dt;
      if (s.t <= 0 || sek === null) {
        schnuppen.splice(i, 1);
        continue;
      }
      c1.set("#dfeaff");
      // zwei Teilchen je Bild: der Schweif bleibt auch bei wenigen Bildern je Sekunde geschlossen
      for (const f of [0.5, 1]) funke(s.x + s.vx * dt * f, s.y + s.vy * dt * f, s.z + s.vz * dt * f, 0, 0, 0, 0.5, 6.5, c1, 0, 0, false);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
    }
    blitz.hell *= Math.exp(-dt * 4.5);

    // Raketen von der Rampe: steigen, ziehen einen Schweif, platzen in der Farbe dessen, der sie gezündet hat
    for (const rk of eigene) {
      if (time < rk.t0) continue;
      if (!rk.gestartet) {
        rk.gestartet = true;
        starts.push({ x: rk.x, y: rk.y0, z: rk.z });
      }
      const p = (time - rk.t0) / rk.dauer;
      if (p < 1) {
        const y = rk.y0 + (rk.y1 - rk.y0) * (1 - (1 - p) * (1 - p));
        c1.set("#ffd9a0");
        funke(rk.x, y, rk.z, 0, 0, 0, 0.09, 1.5, c1, 0, 0, false);
        if (Math.random() < dt * (low ? 35 : 70)) funke(rk.x + (Math.random() - 0.5) * 0.3, y - Math.random(), rk.z + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.8, -1.5, (Math.random() - 0.5) * 0.8, 0.35 + Math.random() * 0.35, 0.7, c1, 1, 1.5, true);
      } else if (!rk.geplatzt) {
        rk.geplatzt = true;
        platzen(rk);
      }
    }
    eigene = eigene.filter((rk) => !rk.geplatzt);
    // Mond mit Gesicht (Teleskop): alle dreieinhalb Sekunden zwinkert er kurz
    if (mondMitGesicht) {
      const zwinkert = time % 3.5 < 0.45;
      const soll = mondGesichter[zwinkert ? 1 : 0];
      if (mond.material.map !== soll) mond.material.map = soll;
    }
    // der Tänzer im Fenster (nur wenn draußen etwas zu sehen ist)
    if (tanzHaus && draussen.visible) {
      const n = Math.floor(time / 0.12);
      if (n !== tanzBild) {
        tanzBild = n;
        tanzMalen(n);
      }
    }
    // Funken bewegen (auch nach dem Ende, bis der letzte verglüht ist)
    const neu = neueFunken;
    neueFunken = false;
    if (sek === null && !lebend && !neu && !eigene.length) {
      wolke.punkte.visible = false;
      return;
    }
    lebend = 0;
    for (let i = 0; i < wolke.n; i += 1) {
      const t = wolke.teil[i];
      if (t.alter >= t.leben) {
        wolke.farbe[i * 4 + 3] = 0;
        continue;
      }
      lebend += 1;
      t.alter += dt;
      const a = Math.min(1, t.alter / t.leben);
      const brems = Math.exp(-dt * t.bremse);
      t.vx *= brems;
      t.vy = t.vy * brems - t.fall * dt;
      t.vz *= brems;
      wolke.pos[i * 3] += t.vx * dt;
      wolke.pos[i * 3 + 1] += t.vy * dt;
      wolke.pos[i * 3 + 2] += t.vz * dt;
      wolke.mass[i] = t.g0 + (t.g1 - t.g0) * a;
      // weißglühend im ersten Augenblick, dann die Farbe; zum Ende hin verglühen manche flackernd
      const weiss = Math.max(0, 1 - a * 6);
      wolke.farbe[i * 4] = t.r + (1 - t.r) * weiss;
      wolke.farbe[i * 4 + 1] = t.g + (1 - t.g) * weiss;
      wolke.farbe[i * 4 + 2] = t.b + (1 - t.b) * weiss;
      const flackern = t.flackern && a > 0.45 ? 0.35 + 0.65 * Math.abs(Math.sin(time * 31 + i * 1.7)) : 1;
      // lange hell, erst im letzten Drittel verglühen (gleichmäßig ausgeblendet war die Kugel schon beim Aufgehen blass)
      wolke.farbe[i * 4 + 3] = (1 - a * a * a) * flackern;
    }
    wolke.punkte.visible = lebend > 0;
    wolke.mat.uniforms.uMass.value = punktMass;
    wolke.geo.attributes.position.needsUpdate = true;
    wolke.geo.attributes.aFarbe.needsUpdate = true;
    wolke.geo.attributes.aMass.needsUpdate = true;
  }

  function dispose() {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  }

  /**
   * Rakete von der Rampe auf dem Dach (Runde 55): t0 = Startzeit (Uhr des Bilds), x/y0/z = Abschuss, farbe = Farbton
   * 0…1 (die Farbe des Blobs). Sie steigt gut 45 m und platzt — eine der vier Arten, wie beim Feuerwerk.
   */
  function rakete({ t0, x, y0, z, farbe }) {
    eigene.push({ t0, x, y0, z, y1: y0 + 46, dauer: 2.2, farbe, art: Math.floor(Math.random() * 4), gross: 0.85, gestartet: false, geplatzt: false });
  }
  /** Teleskop: der Mond mit Gesicht (an) oder wie immer (aus). */
  function mondGesicht(an) {
    mondMitGesicht = !!an;
    if (!mondMitGesicht) mond.material.map = mondTex;
  }

  /** Salve des DJs: acht Raketen kurz nacheinander rund um das Haus (nur während „Dach auf“). */
  function salve() {
    if (sekJetzt === null) return;
    for (let i = 0; i < 8; i += 1) {
      const quelle = plan.finale[(salveNr * 8 + i * 5) % plan.finale.length];
      salven.push({ t: sekJetzt + 0.05 + i * 0.13, rk: { ...quelle, art: (salveNr + i) % 4, farbe: ((salveNr * 0.17 + i * 0.11) % 1 + 1) % 1 } });
    }
    salveNr += 1;
  }

  return {
    hinten,
    vorn,
    teilung: LUKE.teilung,
    update,
    dispose,
    blitz,
    knalle,
    starts,
    salve,
    rakete,
    mondGesicht,
    /** Wetter über der Stadt (../wetter.js): Wolkendecke und Blitzschein. */
    wetter,
    spaeter: [draussen, wolke.punkte, drohnen, ldGruppe, ringe],
    /** Werden Himmel und Stadt gerade gezeichnet? (die Achterbahn gehört zur Stadt) */
    get draussenAn() {
      return draussen.visible;
    },
  };
}
