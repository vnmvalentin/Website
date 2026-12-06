// scene/technik.js — die Licht- und Tontechnik des Partykellers: Tanzfläche, DJ-Pult, LED-Wand, Boxen, Scheinwerfer,
// Lichtleisten, Discokugel, Laser, Nebel, Flammen, CO₂-Düsen, Konfetti. Die Möbel stehen in saal.js.
//
// Alles Licht läuft im Takt: Scheinwerfer springen auf den Schlag in neue Stellungen, Laser und Tanzboden wechseln
// ihre Muster alle acht Schläge, das Blitzlicht blitzt auf Schläge. Der Takt ist tempo × Zeit seit dem Takt-Anker
// (taktAb: ein Schlag, den der DJ mitgetippt hat; ohne Anker ab Liedanfang).
//
// Boxen, Pult, Nebelmaschine und Scheinwerfer sind dieselben Bauteile wie im Party-Saal der Stream-Szenen
// (StreamScenes/partyProps.js), nur ohne deren Foto-Materialien. Was läuft und wie die Regler stehen, kommt vom Server
// (Backend/partykeller) über setze(); der Takt der Lichter hängt an der Serverzeit und am Tempo-Regler des DJs, damit
// alle im Saal dasselbe sehen — der Ton von YouTube lässt sich im Browser nicht auswerten.
//
// „Dach auf“ (../flug.js): Die Tanzfläche ist eine Plattform (Gruppe `flaeche`) und hebt ab; Traversen, Scheinwerfer
// und Discokugel hängen an den beiden Klappen der Dachluke (scene/dach.js) und fahren mit ihnen zur Seite.
//
// Koordinaten: Boden bei y = 0, Bühne hinten (−z), Eingang vorn (+z). Nichts hier legt Lichter an: Die Szene hat eine
// feste Zahl Lampen (saalSzene.js), licht() färbt und dimmt sie. Kegel, Laser, Tanzboden, LED-Wand und Kugelpunkte
// leuchten selbst.
import * as THREE from "three";
import { buildDjBooth, buildFlameUnit, buildFogMachine, buildMovingHead, buildSpeakerTower } from "../../StreamScenes/partyProps.js";
import { flameTexture, smokeTexture } from "../../StreamScenes/partyTextures.js";
import { TOR, zugMatrix } from "../achterbahn.js";
import { KAMERA_SCHILD, kameraArt, kameraLage } from "../kamera.js";
import { baueEffekte } from "./effekte.js";
import { kamerabildAuf } from "./kamera3d.js";
import { baueLaserKaefig } from "./laserKaefig.js";
import { NEBEL_GLSL, baueFaecher, baueNebelBank, nebelUniforms, strahlMaterial } from "./nebelBank.js";
import { verschmelze, verschmelzeTief } from "./verschmelzen.js";

/** Farbstimmungen (Regler „Farbe“; Anzahl wie FARBEN in Backend/partykeller/party.js). farben: null = läuft durch alle. */
export const STIMMUNGEN = [
  { name: "Bunt", farben: null },
  { name: "Pink & Türkis", farben: ["#ff3f9e", "#19d3c5"] },
  { name: "Blau & Magenta", farben: ["#2f6bff", "#e23bd0"] },
  { name: "Rot & Orange", farben: ["#ff2a2a", "#ff9a1f"] },
  { name: "Grün & Gelb", farben: ["#35e06a", "#f2e21b"] },
  { name: "Eisweiß", farben: ["#dfeaff", "#7fb4ff"] },
  { name: "Hardtech Rot", farben: ["#ff1414", "#ffffff"] },
  { name: "Säure", farben: ["#a6ff1a", "#16e0ff"] },
  // die letzte: zwei Farben, die der DJ selbst wählt (party.eigen); farben hier ist nur der Rückfall
  { name: "Eigene", farben: ["#ff3f9e", "#19d3c5"], eigen: true },
];
/**
 * Blitzlicht ohne Musik: Blitze je Sekunde für die Stufen 0–3. Mit Musik blitzt es im Takt (jeden zweiten Schlag,
 * jeden Schlag, doppelt so oft) — in beiden Fällen bewusst höchstens 5 Blitze je Sekunde: schnelleres Flackern ist
 * für manche gefährlich.
 */
export const STROBO_HZ = [0, 1.5, 3, 5];
export const STROBO_NAMEN = ["Aus", "Langsam", "Mittel", "Schnell"];
const BLITZ_S = 0.045; // Dauer eines Blitzes
const BLITZ_MAX_HZ = 5;
/** Stand, solange der Server noch nichts gesagt hat — und für Felder, die ein älterer Server nicht kennt. */
/**
 * Musikvideo an der LED-Wand: ein Feld unten links (Maße in Metern; links/unten = Abstand vom Rand der Wand). Dort hat
 * das Spielbild ein Loch, hinter dem der YouTube-Player liegt (../videoWand.js, ui/PartyMusik.jsx) — was davor steht
 * (DJ, Boxen, Nebel, Dach), verdeckt es wie jede andere Fläche. Rechts daneben steht, wer als Nächstes auflegt.
 */
export const VIDEO_WAND = { b: 3.73, h: 2.1, links: 0.3, unten: 0.25 };
/**
 * Kamera-Leinwand an der LED-Wand (seit 27.11.2026, ../kamera.js): unten rechts, spiegelbildlich zum Video. Dort stand
 * vorher die Wertung für den DJ — die steht seitdem vorn am Pult (Nutzer: „Bewertung nicht zeigen, sondern im
 * Mischpult eine Info von dem DJ, der dran ist, mit Bewertung, und lieber dann so eine DJ-Cam“).
 */
export const KAMERA_WAND = { b: 3.73, h: 2.1, rechts: 0.3, unten: 0.25 };
/**
 * Leinwand auf der DJ-Bühne (seit 27.11.2026, Nutzer: „Bildschirm/Leinwand mit hoch und runter fliegen lassen“): fährt
 * bei „Dach auf“, bei der Abfahrt und (seit Runde 47) auf der Achterbahn hinter dem DJ aus der Bühne hoch und fährt
 * mit — oben über den Dächern, unten in der Halle und auf der Strecke sieht man die LED-Wand nicht mehr. Sie zeigt Titel und DJ, darunter das Musikvideo (dasselbe
 * Loch-Verfahren wie an der LED-Wand); steht sie ganz oben, wandert der Player von der LED-Wand auf sie.
 * b/h: Größe, unten: Unterkante über der Bühne (der DJ ist mit Armen oben gut 2,6 m groß), z: wo sie auf der Bühne
 * steht — 40 cm vor deren Hinterkante. video/kamera: Felder in der Leinwand (x/y: Mitte relativ zur Leinwand).
 */
// (Video zuerst 5,2 m breit: dann blieb oben nur ein Streifen von 55 cm, Titel und DJ waren von der Tanzfläche kaum zu
// lesen — jetzt 78 cm Kopf)
// (seit 27.11.2026 8,4 statt 6,4 m breit: rechts neben dem Video läuft die Kamera-Leinwand — beim Fliegen sieht man die
// LED-Wand nicht, die Drohne aber gerade dann. Kamera oben bündig mit dem Video, darunter die Balken der Leinwand.)
export const SCHIRM = { b: 8.4, h: 3.6, unten: 2.9, z: -12.6, video: { b: 4.8, h: 2.7, x: -1.68, y: -0.33 }, kamera: { b: 3.2, h: 1.8, x: 2.48, y: 0.12 } };
const VORGABE = { dj: null, djName: null, video: null, wuensche: [], laut: 60, rauch: 45, strobo: 0, tempo: 150, farbe: 0, eigen: null, laser: true, kugel: true, kegel: true, boden: true, beben: true, pyro: true, uv: false, bass: 60, wunschAn: true, wunschJe: 0, wunschOrt: "ende", kamera: "auto", sterne: null, drop: null, flug: null, flugNr: 0, taktAb: null, wechsel: null, pultLook: "standard", rev: -1 };
// Drop: so lange vor dem Sprung zählt die Leinwand herunter (wie DROP_VORLAUF_MS in Backend/partykeller/party.js)
export const DROP_S = 4;
const UV_FARBE = "#5a1dff";
/** Fester Zufall aus einer Zahl (0…1): gleiche Zahl, gleicher Wert — so sehen alle im Saal dasselbe Muster. */
const zufall = (n) => {
  const w = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return w - Math.floor(w);
};

// Lage im Saal
const NX = 10; // Kacheln der Tanzfläche quer
const NZ = 8; // und in die Tiefe
const KACHEL = 1.3;
/** Tanzfläche (wer hier steht und Musik hört, tanzt). */
export const TANZFLAECHE = { x0: -(NX * KACHEL) / 2, x1: (NX * KACHEL) / 2, z0: -2.4 - (NZ * KACHEL) / 2, z1: -2.4 + (NZ * KACHEL) / 2 };
/**
 * Plattform des DJs auf der Bühne: Bei „Dach auf“ hebt sie getrennt von der Tanzfläche ab (Nutzer 25.11.2026 — einen
 * Tag lang stand das Pult auf einem Podest AUF der Tanzfläche, das wollte er nicht). Das Pult steht dafür ein Stück
 * weiter vorn als früher: Zwischen DJ und LED-Wand bleibt Platz, damit Wand, Laser und die hintere Traverse nicht im
 * Weg sind. x: halbe Breite, z0…z1: Tiefe, mehr: so viel höher als die Tanzfläche schwebt sie.
 */
// (x war zuerst 2,5: Wer mitfahren wollte, musste „im Pult drin stehen“ — die gesperrte DJ-Fläche füllte fast alles.
// Jetzt ist links und rechts je 2 m Platz für Gäste; der Rand ist am Boden als Lichtkante markiert.)
// (z0 war −12,0: hinter dem DJ blieb ein halber Meter. Wer als DJ einen Schritt zurück stand, stand neben der Plattform
// und sie flog ohne ihn los — Nutzer 24.11.2026. Jetzt reicht sie fast bis zur LED-Wand: 1,5 m hinter dem DJ-Platz.)
export const BUEHNE = { x: 4.4, z0: -13.0, z1: -9.5, mehr: 1.5 };
const PULT = { x: 0, z: -10.25 };
/** Wo der DJ steht (hinter dem Pult, Blick in den Saal). */
export const DJ_PLATZ = { x: 0, z: -11.5 };
/** Die DJ-Fläche hinter dem Pult (wie DJ_ZONE in Backend/partykeller/keller.js): steht jemand am Pult, ist sie für alle anderen gesperrt. */
export const DJ_ZONE = { x0: -2.4, x1: 2.4, z0: BUEHNE.z0, z1: -10.95 };
/** Zu welcher Plattform gehört (x, z)? → "flaeche" (Tanzfläche) | "buehne" (DJ) | null */
export function plattformBei(x, z) {
  if (x > TANZFLAECHE.x0 && x < TANZFLAECHE.x1 && z > TANZFLAECHE.z0 && z < TANZFLAECHE.z1) return "flaeche";
  if (Math.abs(x) < BUEHNE.x && z > BUEHNE.z0 && z < BUEHNE.z1) return "buehne";
  return null;
}
/**
 * Wie plattformBei, aber großzügig — für den Augenblick des Abhebens: Wer bis zu `rand` Meter neben einer Plattform
 * steht, gehört noch dazu (die Szene stellt ihn dann auf die Fläche). So fliegt niemand „knapp daneben“ nicht mit.
 */
export function plattformNah(x, z, rand = 0.7) {
  const genau = plattformBei(x, z);
  if (genau) return genau;
  if (x > TANZFLAECHE.x0 - rand && x < TANZFLAECHE.x1 + rand && z > TANZFLAECHE.z0 - rand && z < TANZFLAECHE.z1 + rand) return "flaeche";
  if (Math.abs(x) < BUEHNE.x + rand && z > BUEHNE.z0 - rand && z < BUEHNE.z1 + rand) return "buehne";
  return null;
}
/** So hoch schwebt die Plattform des DJs, wenn die Tanzfläche auf `hoehe` ist: beim Steigen zieht sie etwas davon. */
// (hoehe ist bei der Abfahrt negativ: auch unten hängt die Bühne anderthalb Meter über der Tanzfläche)
export const buehneHoch = (hoehe) => hoehe + BUEHNE.mehr * Math.min(1, Math.abs(hoehe) / 5);
/**
 * Knöpfe auf dem Pult (zum DJ hin): Effekte lösen einmal aus, Schalter bleiben an oder aus. Die Reihenfolge ist die
 * Lage auf der Leiste: links (zuerst) alles zum Auslösen mit runden Kappen, nach einer Lücke rechts die Schalter mit
 * eckigen Kappen. Neue Knöpfe in ihre Gruppe einsortieren — die Lücke sitzt vor dem ersten Schalter.
 */
// Links stehen seit dem 26.11.2026 nur noch Effekte (Nutzer: „kein Dach, Drop oder Takt“) — Takt, Drop und „Dach auf“
// bedient der DJ im Tablet. Namen und Farben wie die Felder dort (ui/PartyPult.jsx).
export const KNOEPFE = [
  { id: "feuer", name: "Feuer", farbe: "#ff7a1a", effekt: true },
  { id: "co2", name: "CO₂", farbe: "#bfe8ff", effekt: true },
  { id: "nebel", name: "Nebel", farbe: "#c9cedb", effekt: true },
  { id: "blitz", name: "Blitz", farbe: "#ffffff", effekt: true },
  { id: "konfetti", name: "Konfetti", farbe: "#f2e21b", effekt: true },
  { id: "funken", name: "Funken", farbe: "#ffd98a", effekt: true },
  { id: "blasen", name: "Blasen", farbe: "#9fe0ff", effekt: true },
  { id: "ballons", name: "Ballons", farbe: "#ff5f8f", effekt: true },
  { id: "laserkaefig", name: "Laserkäfig", farbe: "#35ff7a", effekt: true },
  // Kamera (Runde 50, Nutzer: „die Kamera selber auch umschalten können als DJ“): jeder Druck die nächste Einstellung
  // (KAMERA_FARBEN: die Kappe leuchtet in der Farbe der Einstellung)
  { id: "kamera", name: "Kamera", farbe: "#ffffff", kamera: true },
  { id: "kegel", name: "Kegel", farbe: "#ff3f9e" },
  { id: "laser", name: "Laser", farbe: "#35ff7a" },
  { id: "kugel", name: "Kugel", farbe: "#7fb4ff" },
  { id: "uv", name: "UV", farbe: "#8a4dff" },
];
/** Farbe der Kappe des Kamera-Knopfs je Einstellung (../kamera.js KAMERAS) */
export const KAMERA_FARBEN = { auto: "#ffffff", dj: "#ff3f9e", menge: "#19d3c5", drohne: "#ffd34d" };
const KONFETTI_FARBEN = ["#ffd34d", "#ff5fa2", "#5fd0ff", "#7cff8a", "#ffffff", "#ff8a3d"];

/**
 * Lichtkegel: hell an der Lampe, weich an den Rändern, läuft zum Boden hin aus (wie im Party-Saal der Stream-Szenen).
 * Runde 77: in der Nebelbank (nebelBank.js) heller und bis zum Boden zu sehen — die Schwaden ziehen durch den Kegel.
 * U: die gemeinsamen Nebel-Uniforms.
 */
function kegelMaterial(U) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uColor: { value: new THREE.Color() }, uOpacity: { value: 0.3 }, uImNebel: { value: 0.9 } },
    vertexShader: `
      varying float vAlong;
      varying vec3 vN;
      varying vec3 vView;
      varying vec3 vWelt;
      void main() {
        vAlong = uv.y;
        vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vView = normalize(-mv.xyz);
        vWelt = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uImNebel;
      varying float vAlong;
      varying vec3 vN;
      varying vec3 vView;
      varying vec3 vWelt;
      ${NEBEL_GLSL}
      void main() {
        float along = pow(clamp(vAlong, 0.0, 1.0), 1.6);
        float edge = clamp(abs(dot(normalize(vN), normalize(vView))), 0.0, 1.0);
        float nb = nebelDichte(vWelt).x;
        float a = uOpacity * edge * (along * (1.0 + 0.6 * nb) + uImNebel * nb * (0.25 + 0.75 * along));
        gl_FragColor = vec4(uColor * a, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Teilchenwolke in EINEM Zeichenaufruf (Flammen, CO₂): Punkte mit eigener Größe und Farbe, additiv gezeichnet.
 * uMass rechnet Meter in Bildpunkte um (Bildhöhe / (2 · tan(Blickwinkel / 2))) — die Szene setzt es jedes Bild.
 */
export function baueWolke(n, tex) {
  const pos = new Float32Array(n * 3);
  const farbe = new Float32Array(n * 4);
  const mass = new Float32Array(n);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aFarbe", new THREE.BufferAttribute(farbe, 4));
  geo.setAttribute("aMass", new THREE.BufferAttribute(mass, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: tex }, uMass: { value: 500 } },
    vertexShader: `
      attribute vec4 aFarbe;
      attribute float aMass;
      uniform float uMass;
      varying vec4 vFarbe;
      void main() {
        vFarbe = aFarbe;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aMass * uMass / max(0.2, -mv.z);
      }`,
    fragmentShader: `
      uniform sampler2D uTex;
      varying vec4 vFarbe;
      void main() {
        float a = texture2D(uTex, gl_PointCoord).a * vFarbe.a;
        gl_FragColor = vec4(vFarbe.rgb, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const punkte = new THREE.Points(geo, mat);
  punkte.frustumCulled = false;
  // je Teilchen: Lage in pos, dazu Geschwindigkeit, Alter, Lebensdauer (alter >= leben: frei)
  const teil = Array.from({ length: n }, () => ({ vx: 0, vy: 0, vz: 0, alter: 1, leben: 1, g0: 0, g1: 0, hell: 1 }));
  let naechstes = 0;
  return {
    punkte, geo, mat, pos, farbe, mass, teil, n,
    /** Ein Teilchen losschicken (das älteste wird überschrieben). → seine Nummer */
    neu(x, y, z, vx, vy, vz, leben, g0, g1, hell = 1) {
      const i = naechstes;
      naechstes = (naechstes + 1) % n;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      Object.assign(teil[i], { vx, vy, vz, alter: 0, leben, g0, g1, hell });
      return i;
    },
  };
}

export function punktTextur() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.5, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Baut die Technik in den Saal.
 * @param {{ root: THREE.Group, hoch: { hinten: THREE.Group, vorn: THREE.Group, teilung: number }, low: boolean, halbX: number, halbZ: number, hoehe: number }} o
 *   hoch: die beiden Klappen der Dachluke (scene/dach.js). Was unter der Decke hängt, kommt an die Klappe, unter der
 *   es liegt (hinter oder vor `teilung`), und fährt mit ihr weg, wenn das Dach aufgeht.
 * @returns Hindernisse ({ kreise, rechtecke }, ohne Blob-Radius) und die Schnittstelle (update, licht, effekt, setze …)
 */
export function baueTechnik({ root, hoch, low = false, halbX, halbZ, hoehe }) {
  const gruppe = new THREE.Group();
  root.add(gruppe);
  /** Unter die Decke hängen: an die Klappe, unter der das Teil liegt. */
  const haenge = (...teile) => {
    for (const t of teile) (t.position.z < hoch.teilung ? hoch.hinten : hoch.vorn).add(t);
  };
  const mats = [];
  const texs = [];
  const geos = []; // verschmolzene Formen (Boxentürme, Nebelmaschinen): beim Aufräumen entsorgen
  const std = (p) => {
    const x = new THREE.MeshStandardMaterial({ roughness: 0.8, ...p });
    mats.push(x);
    return x;
  };
  const basis = (p) => {
    const x = new THREE.MeshBasicMaterial({ toneMapped: false, ...p });
    mats.push(x);
    return x;
  };
  const m = {
    tolex: std({ color: "#17171c", roughness: 0.9 }),
    metal: std({ color: "#4a4d57", metalness: 0.8, roughness: 0.4 }),
    darkMetal: std({ color: "#1f2026", metalness: 0.6, roughness: 0.5 }),
    rubber: std({ color: "#0a0a0c", roughness: 0.95 }),
    hole: basis({ color: "#020203" }),
    cone: std({ color: "#22232a", roughness: 0.85 }),
    cap: std({ color: "#50535e", roughness: 0.3, metalness: 0.7 }),
  };
  const farbeA = new THREE.Color("#ff3f9e");
  const farbeB = new THREE.Color("#19d3c5");
  const weiss = new THREE.Color("#ffffff");
  const tmpC = new THREE.Color();
  const tmpV = new THREE.Vector3();
  const mitteX = (TANZFLAECHE.x0 + TANZFLAECHE.x1) / 2;
  const mitteZ = (TANZFLAECHE.z0 + TANZFLAECHE.z1) / 2;

  // ── Tanzfläche ──
  // Die Fläche ist eine Plattform: bei „Dach auf“ hebt sie mit allen darauf ab (flaeche.position.y). Unterbau,
  // Düsen und Lichtkante liegen im Boden versenkt und kommen erst beim Abheben zum Vorschein.
  const flaeche = new THREE.Group();
  gruppe.add(flaeche);
  const FB = NX * KACHEL + 0.2;
  const FT = NZ * KACHEL + 0.2;
  // Kippboden (../kippen.js): ein Hydraulik-Stempel unter der Mitte, auf dem die Fläche kippt (nur dann zu sehen; er
  // kippt nicht mit). Chromstange, die aus dem Schacht unter der Fläche kommt (der reicht für die Abfahrt tief hinab).
  const STEMPEL_TIEF = 4;
  const stempel = new THREE.Group();
  stempel.visible = false;
  gruppe.add(stempel);
  const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1, 20), std({ color: "#c9ccd6", metalness: 0.85, roughness: 0.25 }));
  stempel.add(stange);
  stempel.position.set(mitteX, 0, mitteZ);
  const rahmen = new THREE.Mesh(new THREE.BoxGeometry(FB, 0.03, FT), std({ color: "#0c0c10", roughness: 0.6 }));
  rahmen.position.set(mitteX, 0.015, mitteZ);
  flaeche.add(rahmen);
  // leuchtet selbst ein wenig: von unten gesehen fällt kein Licht darauf — sie wäre ein schwarzes Loch im Himmel
  const unterbau = new THREE.Mesh(new THREE.BoxGeometry(FB - 0.1, 0.5, FT - 0.1), basis({ color: "#1b1c26" }));
  unterbau.position.set(mitteX, -0.26, mitteZ);
  flaeche.add(unterbau);
  // Lichtkante rund um den Unterbau und ein Raster darunter (leuchten selbst, in den Farben der Stimmung)
  const kanteUnten = basis({ color: "#000000" });
  for (const [w, d, x, z2] of [[FB, 0.06, 0, -FT / 2], [FB, 0.06, 0, FT / 2], [0.06, FT, -FB / 2, 0], [0.06, FT, FB / 2, 0]]) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), kanteUnten);
    k.position.set(mitteX + x, -0.3, mitteZ + z2);
    flaeche.add(k);
  }
  const rasterUnten = basis({ color: "#000000" });
  const rasterGeoL = new THREE.BoxGeometry(0.1, 0.03, FT - 1.2);
  const rasterGeoQ = new THREE.BoxGeometry(FB - 1.2, 0.03, 0.1);
  for (let i = 0; i < 5; i += 1) {
    const s = new THREE.Mesh(rasterGeoL, rasterUnten);
    s.position.set(mitteX + (i - 2) * 2.6, -0.52, mitteZ);
    flaeche.add(s);
  }
  for (let i = 0; i < 4; i += 1) {
    const s = new THREE.Mesh(rasterGeoQ, rasterUnten);
    s.position.set(mitteX, -0.52, mitteZ + (i - 1.5) * 2.6);
    flaeche.add(s);
  }
  // vier Düsen unter den Ecken: aus ihnen schlagen Flammen, solange die Fläche schwebt
  const duesenUnten = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx2, sz]) => {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.2, 0.42, 14), m.darkMetal);
    d.position.set(mitteX + sx2 * (FB / 2 - 1.1), -0.7, mitteZ + sz * (FT / 2 - 1.1));
    flaeche.add(d);
    return d.position;
  });
  // Geländer: fährt vor dem Abheben aus der Kante hoch (niemand kommt dann hinauf oder herunter)
  const gelaender = new THREE.Group();
  gelaender.visible = false;
  flaeche.add(gelaender);
  const holmM = basis({ color: "#ffffff" });
  // (Holme enden 1 cm vor der Außenkante im Eckpfosten, die Pfosten stehen AUF dem Rahmen: bündig lagen die Stirn
  // der Holme und der Fuß der Pfosten in einer Ebene mit Pfosten bzw. Rahmenkante — Flächen-Prüfer bei „Dach auf“)
  for (const [w, d, x, z2] of [[FB - 0.02, 0.05, 0, -FT / 2 + 0.03], [FB - 0.02, 0.05, 0, FT / 2 - 0.03], [0.05, FT - 0.02, -FB / 2 + 0.03, 0], [0.05, FT - 0.02, FB / 2 - 0.03, 0]]) {
    for (const y of [0.55, 1.05]) {
      const holm = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), holmM);
      holm.position.set(mitteX + x, y, mitteZ + z2);
      gelaender.add(holm);
    }
  }
  const pfostenOrte = [];
  for (let i = 0; i <= 10; i += 1) for (const sz of [-1, 1]) pfostenOrte.push([mitteX - FB / 2 + 0.03 + (i * (FB - 0.06)) / 10, mitteZ + sz * (FT / 2 - 0.03)]);
  for (let i = 1; i < 8; i += 1) for (const sx2 of [-1, 1]) pfostenOrte.push([mitteX + sx2 * (FB / 2 - 0.03), mitteZ - FT / 2 + 0.03 + (i * (FT - 0.06)) / 8]);
  const pfosten = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.02, 0.06), m.metal, pfostenOrte.length);
  pfostenOrte.forEach(([x, z2], i) => pfosten.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.54, z2)));
  pfosten.frustumCulled = false;
  gelaender.add(pfosten);
  const kacheln = new THREE.InstancedMesh(new THREE.BoxGeometry(KACHEL - 0.07, 0.03, KACHEL - 0.07), basis({ color: "#ffffff" }), NX * NZ);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < NX * NZ; i += 1) {
    kacheln.setMatrixAt(i, m4.makeTranslation(TANZFLAECHE.x0 + ((i % NX) + 0.5) * KACHEL, 0.035, TANZFLAECHE.z0 + (Math.floor(i / NX) + 0.5) * KACHEL));
    kacheln.setColorAt(i, tmpC.set("#101014"));
  }
  kacheln.frustumCulled = false;
  flaeche.add(kacheln);

  // ── Bühne: flaches Podest, darauf das Pult, dahinter die LED-Wand ──
  // (in vier Stücken um die Plattform des DJs herum: bei der Abfahrt fährt sie durch die Bühne nach unten)
  const podestM = std({ color: "#121218", roughness: 0.5 });
  const pz0 = -halbZ;
  const pz1 = -halbZ + 4.6;
  for (const [x0, x1, z0, z1] of [[-8.5, -BUEHNE.x, pz0, pz1], [BUEHNE.x, 8.5, pz0, pz1], [-BUEHNE.x, BUEHNE.x, pz0, BUEHNE.z0], [-BUEHNE.x, BUEHNE.x, BUEHNE.z1, pz1]]) {
    if (x1 - x0 < 0.01 || z1 - z0 < 0.01) continue;
    const podest = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.08, z1 - z0), podestM);
    podest.position.set((x0 + x1) / 2, 0.04, (z0 + z1) / 2);
    podest.receiveShadow = !low;
    gruppe.add(podest);
  }
  const kante = new THREE.Mesh(new THREE.BoxGeometry(17, 0.05, 0.06), basis({ color: "#ffffff" }));
  kante.position.set(0, 0.06, -halbZ + 4.62);
  gruppe.add(kante);
  // ── Plattform des DJs: liegt auf der Bühne, hebt bei „Dach auf“ getrennt von der Tanzfläche ab ──
  const BU = BUEHNE;
  const buTief = BU.z1 - BU.z0;
  const buMitte = (BU.z0 + BU.z1) / 2;
  const DECK = 0.15; // Oberkante der Plattform (die Bühne selbst ist 8 cm hoch)
  const buehne = new THREE.Group();
  gruppe.add(buehne);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(BU.x * 2, 0.07, buTief), std({ color: "#1b1b24", roughness: 0.45, metalness: 0.25 }));
  deck.position.set(0, DECK - 0.035, buMitte);
  deck.receiveShadow = !low;
  buehne.add(deck);
  // Unterbau, Lichtkante und zwei Düsen liegen in der Bühne versenkt und kommen erst beim Abheben zum Vorschein
  const buUnten = new THREE.Mesh(new THREE.BoxGeometry(BU.x * 2 - 0.1, 0.45, buTief - 0.1), basis({ color: "#1b1c26" }));
  buUnten.position.set(0, -0.2, buMitte);
  buehne.add(buUnten);
  const podestKante = basis({ color: "#ffffff" });
  // (die langen Leisten reichen über die Ecken hinaus, die kurzen enden zwischen ihnen: so liegt keine Stirn einer
  // Leiste in der Ebene einer Seitenfläche der Plattform)
  for (const [w, d, x, z2] of [[BU.x * 2 + 0.05, 0.05, 0, BU.z1], [BU.x * 2 + 0.05, 0.05, 0, BU.z0], [0.05, buTief - 0.05, -BU.x, buMitte], [0.05, buTief - 0.05, BU.x, buMitte]]) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), podestKante);
    k.position.set(x, DECK - 0.03, z2);
    buehne.add(k);
  }
  const buDuesen = [-1, 1].map((s) => {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.18, 0.4, 14), m.darkMetal);
    d.position.set(s * (BU.x - 1.0), -0.62, buMitte);
    buehne.add(d);
    return d.position;
  });
  // Geländer an den Seiten und hinten (vorn steht das Pult): fährt mit dem der Tanzfläche aus
  const buGelaender = new THREE.Group();
  buGelaender.visible = false;
  buGelaender.position.y = DECK;
  buehne.add(buGelaender);
  const buHolm = basis({ color: "#ffffff" });
  for (const [w, d, x, z2] of [[BU.x * 2, 0.05, 0, BU.z0 + 0.03], [0.05, buTief, -BU.x + 0.03, buMitte], [0.05, buTief, BU.x - 0.03, buMitte]]) {
    for (const y of [0.55, 1.05]) {
      const holm = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), buHolm);
      holm.position.set(x, y, z2);
      buGelaender.add(holm);
    }
  }
  const insel = new THREE.Group();
  insel.position.y = DECK;
  buehne.add(insel);
  // Pult-Looks (Runde 69, 3.12.2026, VIP: Gold, Holz, Neon): Korpus und Tischplatte bekommen eigene Materialien, denn
  // m.tolex und m.darkMetal tragen auch Boxentürme, Rahmen und die Anzeige. Player und Mischpult bleiben schwarz.
  const pultKorpus = std({ color: "#17171c", roughness: 0.9 });
  const pultPlatte = std({ color: "#1f2026", metalness: 0.6, roughness: 0.5 });
  const leiste = basis({ color: "#ffffff" });
  const pult = buildDjBooth({ ...m, tolex: pultKorpus }, leiste);
  // die Tischplatte ist das einzige Teil auf 1,125 m (buildDjBooth: H + 0,025); Player und Mischpult stehen höher
  for (const o of pult.group.children) if (o.isMesh && Math.abs(o.position.y - 1.125) < 1e-3) o.material = pultPlatte;
  pult.group.position.set(PULT.x, 0, PULT.z);
  insel.add(pult.group);
  // Das Bauteil kommt aus den Stream-Szenen und ist für den Blick von vorn gebaut: Laptop und Anzeigen zeigten in
  // den Saal, der DJ sah ihre Rückseite. Alles, was auf der Tischplatte steht, um eine halbe Drehung zum DJ wenden.
  const geraete = new THREE.Group();
  geraete.rotation.y = Math.PI;
  for (const o of [...pult.group.children]) if (o.isInstancedMesh || o.position.y > 1.14) geraete.add(o);
  pult.group.add(geraete);
  // Leistung (27.11.2026): Am Pult bewegt sich nur die LED-Front (Instanzen, bleiben außen vor) — alles andere je
  // Material zu einer Form: rund 40 Zeichenaufrufe weniger, sobald die Bühne im Bild ist.
  geos.push(...verschmelzeTief(pult.group));
  // Neon-Look: Leuchtröhren an den vier Ecken (knapp außerhalb der gerundeten Kanten, unter dem Überstand der Platte),
  // am Boden vorn und an Vorder- und Hinterkante der Platte. Nur in diesem Look zu sehen; leuchten selbst (kein Licht).
  const neonM = basis({ color: "#ffffff" });
  const neonRohre = new THREE.Group();
  neonRohre.visible = false;
  const rohrSenk = new THREE.CylinderGeometry(0.018, 0.018, 1.06, 8);
  const rohrQuer = new THREE.CylinderGeometry(0.013, 0.013, 3.2, 8).rotateZ(Math.PI / 2);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const r = new THREE.Mesh(rohrSenk, neonM);
      r.position.set(sx * 1.612, 0.56, sz * 0.512);
      neonRohre.add(r);
    }
  }
  for (const [y, zz] of [[0.03, 0.53], [1.125, 0.566], [1.125, -0.566]]) {
    const r = new THREE.Mesh(rohrQuer, neonM);
    r.position.set(0, y, zz);
    neonRohre.add(r);
  }
  pult.group.add(neonRohre);
  geos.push(...verschmelzeTief(neonRohre));
  rohrSenk.dispose();
  rohrQuer.dispose();
  // Holz: Poly-Haven-Maserung (CC0, liegt schon für die CR-Szenen bereit), erst geladen, wenn jemand den Look wählt
  let holzTex = null;
  const holz = () => {
    if (holzTex) return holzTex;
    const lader = new THREE.TextureLoader();
    const lade = (datei, farbe) => {
      const t = lader.load(`/media/cr3d/tex/wood_table_001/${datei}`);
      if (farbe) t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2.5, 1);
      t.anisotropy = 4;
      texs.push(t);
      return t;
    };
    holzTex = { map: lade("diff.webp", true), normalMap: lade("nor.webp", false) };
    return holzTex;
  };
  // k: Korpus, p: Tischplatte. Ohne Umgebungsbild wirkt echtes Metall schwarz — Gold glänzt darum nur halb metallisch
  // und leuchtet ein wenig von selbst.
  const PULT_STOFF = {
    standard: { k: ["#17171c", 0.9, 0, "#000000"], p: ["#1f2026", 0.5, 0.6, "#000000"] },
    gold: { k: ["#c9962e", 0.32, 0.35, "#4a3008"], p: ["#e2b54a", 0.25, 0.4, "#5a3c0a"] },
    // (Holz leuchtet mit seiner eigenen Maserung ein wenig: im Prüfstand war es vor der Bühne sonst fast schwarz)
    holz: { k: ["#c49468", 0.7, 0, "#7a5a40"], p: ["#7a5232", 0.55, 0, "#4a3020"], holz: true },
    neon: { k: ["#0b0b10", 0.3, 0.2, "#000000"], p: ["#101018", 0.25, 0.5, "#000000"] },
  };
  const GOLD_LEISTE = new THREE.Color("#ffd77a");
  const HOLZ_LEISTE = new THREE.Color("#c9a24a");
  let pultLookJetzt = "standard";
  const setzePultLook = (look) => {
    pultLookJetzt = PULT_STOFF[look] ? look : "standard";
    const s = PULT_STOFF[pultLookJetzt];
    for (const [mat, [farbe, rauh, metall, glut]] of [[pultKorpus, s.k], [pultPlatte, s.p]]) {
      mat.color.set(farbe);
      mat.roughness = rauh;
      mat.metalness = metall;
      mat.emissive.set(glut);
      const tex = s.holz ? holz() : { map: null, normalMap: null };
      if (mat.map !== tex.map) {
        mat.map = tex.map;
        mat.emissiveMap = tex.map;
        mat.normalMap = tex.normalMap;
        mat.needsUpdate = true; // (eine Textur dazu oder weg braucht einen neuen Shader)
      }
    }
    neonRohre.visible = pultLookJetzt === "neon";
  };
  // Anzeige vorn am Pult (seit 27.11.2026, Nutzer: „im Mischpult irgendwie eine Info von dem DJ, der dran ist, mit
  // Bewertung“ — vorher stand die Wertung an der LED-Wand, wo jetzt die Kamera läuft): wer auflegt, fünf Sterne, Schnitt
  // und Stimmen. Sitzt mitten auf der LED-Front des Pults (die läuft links und rechts weiter), zum Saal hin, und fliegt
  // mit der Bühne. Nur, solange jemand am Pult steht. Gemalt nur, wenn sich Name oder Wertung ändern.
  // (Nicht mitverschmolzen: Sie wird ein- und ausgeblendet. Rahmen 8 mm vor der LED-Front, Bild 4 mm vor dem Rahmen.)
  const pultFront = PULT.z + 0.5; // Vorderseite des Pults (buildDjBooth: 1 m tief)
  const PA = { b: 1.9, h: 0.556, y: 0.53 }; // y: Mitte über der Bühne (wie die LED-Front)
  const pultC = document.createElement("canvas");
  pultC.width = 1024;
  pultC.height = 300;
  const pultTex = new THREE.CanvasTexture(pultC);
  pultTex.colorSpace = THREE.SRGBColorSpace;
  pultTex.anisotropy = 4;
  texs.push(pultTex);
  const pultAnz = new THREE.Group();
  pultAnz.visible = false;
  const paRahmen = new THREE.Mesh(new THREE.BoxGeometry(PA.b + 0.08, PA.h + 0.08, 0.02), m.darkMetal);
  paRahmen.position.set(PULT.x, PA.y, pultFront + 0.018);
  const paBild = new THREE.Mesh(new THREE.PlaneGeometry(PA.b, PA.h), basis({ map: pultTex }));
  paBild.position.set(PULT.x, PA.y, pultFront + 0.032);
  pultAnz.add(paRahmen, paBild);
  insel.add(pultAnz);
  let pultKey = null;
  function pultMalen() {
    const zahl = z.djName && z.sterne ? z.sterne.zahl || 0 : 0;
    const schnitt = zahl > 0 ? z.sterne.schnitt : 0;
    const key = `${z.djName}|${zahl}|${schnitt}`;
    if (key === pultKey) return;
    pultKey = key;
    pultAnz.visible = !!z.djName;
    if (!z.djName) return;
    const c = pultC.getContext("2d");
    const w = pultC.width;
    const h = pultC.height;
    c.fillStyle = "#07060c";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#ff3f9e";
    c.fillRect(0, 0, w / 2, 8);
    c.fillStyle = "#19d3c5";
    c.fillRect(w / 2, 0, w / 2, 8);
    c.textBaseline = "middle";
    c.textAlign = "left";
    c.fillStyle = "rgba(255,255,255,0.66)";
    c.font = "700 34px Rubik, Arial, sans-serif";
    c.fillText("AM PULT", 40, 78);
    c.fillStyle = "#ffffff";
    c.font = "900 92px Rubik, Arial, sans-serif";
    c.fillText(z.djName, 40, 178, 560);
    // rechts: Sterne (gerundeter Schnitt), darunter Schnitt und Stimmen
    c.font = "900 76px Rubik, Arial, sans-serif";
    for (let i = 0; i < 5; i += 1) {
      c.fillStyle = i < Math.round(schnitt) ? "#ffd34d" : "rgba(255, 255, 255, 0.2)";
      c.fillText("★", 640 + i * 72, 132);
    }
    c.fillStyle = "rgba(255,255,255,0.75)";
    c.font = "700 34px Rubik, Arial, sans-serif";
    c.fillText(zahl > 0 ? `${String(schnitt.toFixed(1)).replace(".", ",")} von 5 · ${zahl} ${zahl === 1 ? "Stimme" : "Stimmen"}` : "noch keine Wertung", 644, 222, 360);
    pultTex.needsUpdate = true;
  }
  const pultZiel =new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.6, 1.2), new THREE.MeshBasicMaterial({ visible: false }));
  mats.push(pultZiel.material);
  pultZiel.position.set(PULT.x, 0.8, PULT.z);
  insel.add(pultZiel);

  // Knöpfe für den DJ: eine schräge Leiste an der Rückseite des Pults (zum DJ geneigt), über jedem Knopf sein Name.
  // Auf der Pultplatte selbst war kein Platz — dort stehen Laptop, Player und Mischpult.
  const knopfTeile = [];
  const knopfKappen = [];
  const leisteG = new THREE.Group();
  leisteG.position.set(PULT.x, 1.05, PULT.z - 0.74);
  leisteG.rotation.x = -0.6; // die Fläche schaut schräg nach hinten oben, dem DJ entgegen
  insel.add(leisteG);
  leisteG.add(new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.05, 0.46), m.darkMetal));
  const schildC = document.createElement("canvas");
  schildC.width = 1024;
  schildC.height = 48;
  const sx = schildC.getContext("2d");
  sx.fillStyle = "#0c0c10";
  sx.fillRect(0, 0, 1024, 48);
  sx.font = "700 19px Rubik, Arial, sans-serif";
  sx.textAlign = "center";
  sx.textBaseline = "middle";
  // (seit Runde 50 enger: 14 Knöpfe auf der 3,5 m langen Leiste — mit 0,285 m standen schon 13 an beiden Enden über)
  const TEIL = 0.235; // Abstand der Knöpfe
  const LUECKE = 0.2; // zusätzlicher Abstand zwischen den Auslösern (links) und den Schaltern (rechts)
  const istSchalter = (k) => !k.effekt && !k.takt;
  const ersterSchalter = KNOEPFE.findIndex(istSchalter);
  const BREITE = (KNOEPFE.length - 1) * TEIL + (ersterSchalter > 0 ? LUECKE : 0); // vom ersten bis zum letzten Knopf
  /** Lage von Knopf i längs der Leiste, vom ersten Knopf aus gemessen. */
  const lage = (i) => i * TEIL + (ersterSchalter > 0 && i >= ersterSchalter ? LUECKE : 0);
  KNOEPFE.forEach((k, i) => {
    // der DJ schaut nach +z: sein Links ist +x — der erste Knopf sitzt links
    const x = BREITE / 2 - lage(i);
    const schalter = istSchalter(k);
    // Auslöser rund, Schalter eckig: die Gruppen erkennt man auch an der Form
    const sockel = new THREE.Mesh(schalter ? new THREE.BoxGeometry(0.21, 0.04, 0.21) : new THREE.CylinderGeometry(0.105, 0.113, 0.04, 18), m.metal);
    sockel.position.set(x, 0.045, -0.08);
    const kappe = new THREE.Mesh(schalter ? new THREE.BoxGeometry(0.16, 0.06, 0.16) : new THREE.CylinderGeometry(0.084, 0.084, 0.06, 18), basis({ color: k.farbe }));
    kappe.position.set(x, 0.085, -0.08);
    const ziel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 10), new THREE.MeshBasicMaterial({ visible: false }));
    mats.push(ziel.material);
    ziel.position.set(x, 0.12, -0.08);
    ziel.userData.knopf = k.id;
    leisteG.add(sockel, kappe, ziel);
    knopfTeile.push(ziel);
    knopfKappen.push({ k, kappe, farbe: new THREE.Color(k.farbe) });
    sx.fillStyle = k.farbe;
    sx.fillText(k.name, ((lage(i) + TEIL / 2) / (BREITE + TEIL)) * 1024, 25, (TEIL / (BREITE + TEIL)) * 1024 - 4);
  });
  // Trennsteg in der Lücke
  if (ersterSchalter > 0) {
    const mitte = BREITE / 2 - (lage(ersterSchalter - 1) + lage(ersterSchalter)) / 2;
    const steg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.4), m.metal);
    steg.position.set(mitte, 0.04, 0);
    leisteG.add(steg);
  }
  const schildTex = new THREE.CanvasTexture(schildC);
  schildTex.colorSpace = THREE.SRGBColorSpace;
  schildTex.anisotropy = 4;
  texs.push(schildTex);
  // flach auf der Leiste, oberhalb der Knöpfe; so gedreht, dass der DJ die Schrift richtig herum liest
  const schild = new THREE.Mesh(new THREE.PlaneGeometry(BREITE + TEIL, 0.15), basis({ map: schildTex }));
  // (6 mm über der Leiste statt 2 mm: aus der Tiefe des Saals reichte der Abstand nicht — flaechenPruefung.js, Runde 60)
  schild.position.set(0, 0.031, 0.13);
  schild.rotation.set(-Math.PI / 2, 0, Math.PI);
  leisteG.add(schild);
  // Bodenmarkierung der DJ-Fläche: rot, solange sie gesperrt ist
  const zoneMat = basis({ color: "#1c3a3a" });
  for (const x of [DJ_ZONE.x0, DJ_ZONE.x1]) {
    const strich = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, DJ_ZONE.z1 - DJ_ZONE.z0 - 0.1), zoneMat);
    strich.position.set(x, 0.012, (DJ_ZONE.z0 + DJ_ZONE.z1) / 2);
    insel.add(strich);
  }

  const WAND_B = 15;
  const WAND_H = 4.2;
  const wandCanvas = document.createElement("canvas");
  wandCanvas.width = 1024;
  wandCanvas.height = 288;
  const wandCtx = wandCanvas.getContext("2d");
  const wandTex = new THREE.CanvasTexture(wandCanvas);
  wandTex.colorSpace = THREE.SRGBColorSpace;
  texs.push(wandTex);
  const wandRahmen = new THREE.Mesh(new THREE.BoxGeometry(WAND_B + 0.24, WAND_H + 0.24, 0.14), m.darkMetal);
  wandRahmen.position.set(0, 2.1 + WAND_H / 2, -halbZ + 0.12);
  const wand = new THREE.Mesh(new THREE.PlaneGeometry(WAND_B, WAND_H), basis({ map: wandTex }));
  wand.position.set(0, 2.1 + WAND_H / 2, -halbZ + 0.2);
  // davor eine Fläche, die auf jeden Schlag aufleuchtet (die Wand selbst malt nur zehnmal je Sekunde neu)
  const wandPuls = new THREE.Mesh(new THREE.PlaneGeometry(WAND_B, WAND_H), new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  mats.push(wandPuls.material);
  wandPuls.position.set(0, 2.1 + WAND_H / 2, -halbZ + 0.22);
  // (in einer eigenen Gruppe: bei der Achterbahn fährt die ganze Wand samt Video-Loch hoch — ../achterbahn.js TOR)
  const ledWand = new THREE.Group();
  gruppe.add(ledWand);
  ledWand.add(wandRahmen, wand, wandPuls);
  // Das Loch für das Musikvideo: schreibt „durchsichtig“ ins Bild und in den Tiefenpuffer (ohne Mischen, früh
  // gezeichnet) — Nebel, Laser und Figuren davor zeichnen normal darüber. Nur da, solange ein Player dahinter liegt.
  const videoLoch = new THREE.Mesh(new THREE.PlaneGeometry(VIDEO_WAND.b, VIDEO_WAND.h), new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0, blending: THREE.NoBlending, toneMapped: false }));
  mats.push(videoLoch.material);
  videoLoch.position.set(-WAND_B / 2 + VIDEO_WAND.links + VIDEO_WAND.b / 2, 2.1 + VIDEO_WAND.unten + VIDEO_WAND.h / 2, -halbZ + 0.23);
  videoLoch.renderOrder = -10;
  videoLoch.visible = false;
  ledWand.add(videoLoch);
  let videoAn = false;

  // ── Kamera-Leinwand (../kamera.js, scene/kamera3d.js): unten rechts an der LED-Wand und rechts auf der Leinwand der
  // Bühne. Das Bild setzt die Szene (kameraBild), bis dahin bleiben die Flächen aus und die Wand zeigt dort ein
  // schwarzes Feld. Oben links im Bild ein Schild, welche Kamera läuft.
  const schildK = document.createElement("canvas");
  schildK.width = 512;
  schildK.height = 96;
  const schildKTex = new THREE.CanvasTexture(schildK);
  schildKTex.colorSpace = THREE.SRGBColorSpace;
  texs.push(schildKTex);
  let schildArt = null;
  function kamSchildMalen(art) {
    if (art === schildArt) return;
    schildArt = art;
    const c = schildK.getContext("2d");
    c.clearRect(0, 0, 512, 96);
    c.font = "800 44px Rubik, Arial, sans-serif";
    const text = KAMERA_SCHILD[art] || "";
    const b = Math.min(512, 112 + c.measureText(text).width + 28);
    c.fillStyle = "rgba(5, 5, 10, 0.72)";
    c.fillRect(0, 0, b, 96);
    c.fillStyle = "#ff2d3d";
    c.beginPath();
    c.arc(44, 48, 17, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#ffffff";
    c.textBaseline = "middle";
    c.fillText(text, 84, 50, 512 - 100);
    schildKTex.needsUpdate = true;
  }
  // (Tonemapping und Farbraum stellt kamerabildAuf je nach Herkunft des Bilds — scene/kamera3d.js)
  const kamMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  mats.push(kamMat);
  const schildMat = basis({ map: schildKTex, transparent: true, depthWrite: false });
  /** Fläche für das Kamerabild (b × h) mit Schild oben links; schaut nach +z. */
  const kameraTafel = (b, h) => {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(b, h), kamMat);
    const sh = h * 0.12;
    const schild = new THREE.Mesh(new THREE.PlaneGeometry(sh * (512 / 96), sh), schildMat);
    schild.position.set(-b / 2 + (sh * (512 / 96)) / 2 + h * 0.04, h / 2 - sh / 2 - h * 0.04, 0.006);
    t.add(schild);
    t.visible = false;
    return t;
  };
  const KW = KAMERA_WAND;
  const kamWand = kameraTafel(KW.b, KW.h);
  kamWand.position.set(WAND_B / 2 - KW.rechts - KW.b / 2, 2.1 + KW.unten + KW.h / 2, -halbZ + 0.235);
  ledWand.add(kamWand);
  let kamAn = false; // liegt ein Kamerabild auf den Flächen?
  let kamArtJetzt = "dj";
  const kamLage = { pos: [0, 0, 0], posBezug: "welt", ziel: [0, 0, 0], zielBezug: "welt", fov: 50 };
  const kamFrustum = new THREE.Frustum();
  const kamPV = new THREE.Matrix4();
  const kamKugel = new THREE.Sphere();

  /** Text in höchstens zwei Zeilen der Breite b (bricht an Wörtern; was nicht passt, endet mit …). */
  const zweiZeilen = (c, text, b) => {
    const aus = [""];
    for (const w of String(text).split(/\s+/)) {
      const i = aus.length - 1;
      const probe = aus[i] ? `${aus[i]} ${w}` : w;
      if (!aus[i] || i === 1 || c.measureText(probe).width <= b) aus[i] = probe;
      else aus.push(w);
    }
    const letzte = aus.length - 1;
    if (c.measureText(aus[letzte]).width > b) {
      let t = aus[letzte];
      while (t.length > 1 && c.measureText(`${t}…`).width > b) t = t.slice(0, -1);
      aus[letzte] = `${t}…`;
    }
    return aus;
  };
  /** Was oben über dem Titel steht und wer gerade dran ist (für Leinwand und Spaßraum gleich). */
  const kopfZeile = () => (z.video ? (z.wechsel ? (z.wechsel.titel ? "GLEICH KOMMT" : "ÜBERGANG") : z.video.pauseBei !== null ? "PAUSE" : "JETZT LÄUFT") : z.djName ? "GLEICH GEHT’S LOS" : "DAS PULT IST FREI");
  const titelZeile = () => (z.video ? z.wechsel?.titel || z.video.titel || "…" : z.djName ? `${z.djName} legt gleich auf` : "Geh ans Pult und leg auf");
  const werZeile = () => (z.djName ? `AM PULT: ${z.djName}` : z.video?.von ? `GEWÜNSCHT VON ${z.video.von}` : "");
  // Leinwand und LED-Wand (seit Runde 50, Nutzer: „Namen von der Leinwand oben entfernen, wenn wir unten schon haben“):
  // Wer auflegt, steht vorn am Pult (pultMalen) — oben nur, von wem ein Wunsch kommt, wenn es nicht der DJ selbst ist
  const wunschVon = () => (z.video?.von && z.video.von !== z.djName ? z.video.von : null);
  const obenTitel = () => (z.video ? z.wechsel?.titel || z.video.titel || "…" : z.djName ? "Gleich geht’s los" : "Geh ans Pult und leg auf");
  const obenZeile = () => (z.video && wunschVon() ? `WUNSCH VON ${wunschVon()}` : z.video || !z.djName ? kopfZeile() : "");

  // ── Titel und wer dran ist als kleines Bild (seit 27.11.2026): die Bildschirme im Spaßraum zeigen es ──
  const infoCanvas = document.createElement("canvas");
  infoCanvas.width = 640;
  infoCanvas.height = 360;
  const infoTex = new THREE.CanvasTexture(infoCanvas);
  infoTex.colorSpace = THREE.SRGBColorSpace;
  texs.push(infoTex);
  let infoKey = null;
  /** Neu malen, sobald sich Titel, Pause oder DJ ändern (sonst nichts zu tun). */
  function infoMalen() {
    const key = `${kopfZeile()}|${titelZeile()}|${werZeile()}`;
    if (key === infoKey) return;
    infoKey = key;
    const c = infoCanvas.getContext("2d");
    c.fillStyle = "#07060c";
    c.fillRect(0, 0, 640, 360);
    // oben eine Leiste in den Farben des Kellers
    c.fillStyle = "#ff3f9e";
    c.fillRect(0, 0, 320, 10);
    c.fillStyle = "#19d3c5";
    c.fillRect(320, 0, 320, 10);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "rgba(255,255,255,0.66)";
    c.font = "700 30px Rubik, Arial, sans-serif";
    c.fillText(kopfZeile(), 320, 56, 600);
    c.fillStyle = "#ffffff";
    c.font = "900 58px Rubik, Arial, sans-serif";
    const zeilen = zweiZeilen(c, titelZeile(), 590);
    zeilen.forEach((l, i) => c.fillText(l, 320, (zeilen.length > 1 ? 148 : 180) + i * 68, 600));
    c.font = "800 32px Rubik, Arial, sans-serif";
    c.fillStyle = "#ff8fc7";
    c.fillText(werZeile(), 320, 312, 600);
    infoTex.needsUpdate = true;
    bandMalen();
  }
  // ── Dasselbe als Laufzeile (seit 3.12.2026): Der Bildschirm der Festwiese zeigt das Kamerabild aus dem Saal (Nutzer:
  // „beim Screen die Kamera vom DJ abgebildet, damit man es besser sieht“) — Lied und DJ stehen dann in einer Zeile
  // unten im Bild statt auf dem ganzen Schirm ──
  const bandCanvas = document.createElement("canvas");
  bandCanvas.width = 1024;
  bandCanvas.height = 112;
  const bandTex = new THREE.CanvasTexture(bandCanvas);
  bandTex.colorSpace = THREE.SRGBColorSpace;
  texs.push(bandTex);
  function bandMalen() {
    const c = bandCanvas.getContext("2d");
    c.clearRect(0, 0, 1024, 112);
    c.fillStyle = "rgba(7, 6, 12, 0.86)";
    c.fillRect(0, 0, 1024, 112);
    c.fillStyle = "#ff3f9e";
    c.fillRect(0, 0, 12, 112);
    c.fillStyle = "#19d3c5";
    c.fillRect(12, 0, 6, 112);
    c.textBaseline = "middle";
    c.textAlign = "left";
    c.fillStyle = "rgba(255,255,255,0.66)";
    c.font = "800 24px Rubik, Arial, sans-serif";
    c.fillText(kopfZeile(), 40, 30, 560);
    c.fillStyle = "#ffffff";
    c.font = "900 42px Rubik, Arial, sans-serif";
    const wer = werZeile();
    // (der Titel bekommt, was die rechte Seite übrig lässt — zu lang endet er mit …)
    c.font = "800 26px Rubik, Arial, sans-serif";
    const werB = wer ? Math.min(340, c.measureText(wer).width) : 0;
    c.font = "900 42px Rubik, Arial, sans-serif";
    const titelB = 1024 - 40 - (werB ? werB + 60 : 30);
    let titel = titelZeile();
    while (titel.length > 1 && c.measureText(titel).width > titelB) titel = titel.slice(0, -1);
    if (titel !== titelZeile()) titel = `${titel.trimEnd()}…`;
    c.fillText(titel, 40, 74);
    if (wer) {
      c.textAlign = "right";
      c.fillStyle = "#ff8fc7";
      c.font = "800 26px Rubik, Arial, sans-serif";
      c.fillText(wer, 1024 - 28, 74, 340);
    }
    bandTex.needsUpdate = true;
  }

  // ── Leinwand auf der DJ-Bühne: fährt bei „Dach auf“ und der Abfahrt hoch und fliegt mit (SCHIRM) ──
  const SB = SCHIRM;
  const schirmCanvas = document.createElement("canvas");
  schirmCanvas.width = 1024;
  schirmCanvas.height = 576;
  const schirmCtx = schirmCanvas.getContext("2d");
  const schirmTex = new THREE.CanvasTexture(schirmCanvas);
  schirmTex.colorSpace = THREE.SRGBColorSpace;
  texs.push(schirmTex);
  const schirm = new THREE.Group();
  schirm.visible = false;
  const schirmOk = SB.unten + SB.h; // Oberkante der Leinwand über der Bühne
  // Zwei Pfosten hinter der Leinwand (seit sie 8,4 m breit ist, passt neben ihr keiner mehr auf die Bühne). x ±1,6: Dort
  // schwenkt keiner der Scheinwerfer der hinteren Traverse (x 0 und ±3,2, je ~0,45 m), die bei „Dach auf“ 40 cm hinter
  // der Leinwand stehen bleibt. Kurze Arme stecken in Pfosten und Rahmen.
  const pfostenZ = -0.2;
  for (const s of [-1, 1]) {
    const pfosten = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, schirmOk + 0.15, 10), m.darkMetal);
    pfosten.position.set(s * 1.6, (schirmOk + 0.15) / 2, pfostenZ);
    schirm.add(pfosten);
    for (const y of [SB.unten + 0.25, schirmOk - 0.25]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.16), m.darkMetal);
      arm.position.set(s * 1.6, y, -0.12);
      schirm.add(arm);
    }
  }
  const schirmRahmen = new THREE.Mesh(new THREE.BoxGeometry(SB.b + 0.18, SB.h + 0.18, 0.08), m.darkMetal);
  schirmRahmen.position.set(0, SB.unten + SB.h / 2, -0.05);
  const schirmBild = new THREE.Mesh(new THREE.PlaneGeometry(SB.b, SB.h), basis({ map: schirmTex }));
  schirmBild.position.set(0, SB.unten + SB.h / 2, 0);
  // Leuchtkante oben in der Farbe der Stimmung (wie die Balken der LED-Wand)
  const schirmKanteM = basis({ color: "#ff3f9e" });
  const schirmKante = new THREE.Mesh(new THREE.BoxGeometry(SB.b + 0.24, 0.05, 0.1), schirmKanteM);
  schirmKante.position.set(0, schirmOk + 0.115, -0.05);
  schirm.add(schirmRahmen, schirmBild, schirmKante);
  // das Loch für das Musikvideo in der Leinwand (wie videoLoch an der LED-Wand)
  const flugLoch = new THREE.Mesh(new THREE.PlaneGeometry(SB.video.b, SB.video.h), new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0, blending: THREE.NoBlending, toneMapped: false }));
  mats.push(flugLoch.material);
  flugLoch.position.set(SB.video.x, SB.unten + SB.h / 2 + SB.video.y, 0.01);
  flugLoch.renderOrder = -10;
  flugLoch.visible = false;
  schirm.add(flugLoch);
  // rechts daneben die Kamera-Leinwand (dort zeigt sie beim Fliegen die Drohne)
  const kamSchirm = kameraTafel(SB.kamera.b, SB.kamera.h);
  kamSchirm.position.set(SB.kamera.x, SB.unten + SB.h / 2 + SB.kamera.y, 0.012);
  schirm.add(kamSchirm);
  buehne.add(schirm);
  let schirmAus = 0; // 0 = in der Bühne versenkt, 1 = ganz oben
  /** Die Leinwand malen: Balken im Takt, oben Titel und wer dran ist, darunter das Feld des Musikvideos. */
  function schirmMalen(time) {
    const c = schirmCtx;
    const w = 1024;
    const h = 576;
    c.fillStyle = "#05050a";
    c.fillRect(0, 0, w, h);
    const balken = 40;
    const bb = w / balken;
    for (let i = 0; i < balken; i += 1) {
      const mitte = 1 - Math.abs(i - balken / 2) / (balken / 2);
      let f = 0.5 + 0.5 * Math.sin(i * 0.45 + time * 2.1) * Math.sin(i * 0.13 - time * 1.3);
      f = spielt ? 0.12 + f * (0.3 + 0.35 * mitte) + kick * 0.3 * mitte : 0.05 + f * 0.08;
      tmpC.copy(farbeA).lerp(farbeB, i / balken);
      c.fillStyle = `#${tmpC.getHexString()}`;
      const bh = Math.min(1, f) * h * 0.6;
      c.fillRect(i * bb + 2, h - bh, bb - 4, bh);
    }
    // Feld des Videos (Lage wie flugLoch): schwarz, solange ein Player dahinter liegt; ebenso das Feld der Kamera
    const feld = (f, an) => {
      if (!an) return;
      const fb = (f.b / SB.b) * w;
      const fh = (f.h / SB.h) * h;
      const fx = w / 2 + (f.x / SB.b) * w - fb / 2;
      const fy = h / 2 - ((f.y + f.h / 2) / SB.h) * h;
      c.fillStyle = "#000000";
      c.fillRect(fx - 4, fy - 4, fb + 8, fh + 8);
    };
    feld(SB.video, videoAn);
    feld(SB.kamera, kamAn);
    const vy = h / 2 - ((SB.video.y + SB.video.h / 2) / SB.h) * h;
    // Kopf über dem Video: Titel groß, darunter wer am Pult steht
    c.fillStyle = "rgba(5, 5, 10, 0.8)";
    c.fillRect(0, 0, w, vy - 6);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#ffffff";
    c.font = "900 56px Rubik, Arial, sans-serif";
    c.fillText(obenTitel(), w / 2, vy * 0.36, w - 60);
    c.fillStyle = "#ff8fc7";
    c.font = "800 32px Rubik, Arial, sans-serif";
    c.fillText(obenZeile(), w / 2, vy * 0.77, w - 60);
    schirmTex.needsUpdate = true;
  }

  // ── Boxentürme: zwei neben der Bühne, zwei weiter außen ──
  const tuerme = [];
  const turmOrte = [[-8.2, -halbZ + 1.5, 0.25], [8.2, -halbZ + 1.5, -0.25], [-11.2, -halbZ + 1.3, 0.5], [11.2, -halbZ + 1.3, -0.5]];
  for (const [x, z, r] of turmOrte) {
    const t = buildSpeakerTower(m);
    t.tower.position.set(x, 0, z);
    t.tower.rotation.y = r;
    gruppe.add(t.tower);
    tuerme.push(t);
    // Leistung (27.11.2026): Ein Turm hat 107 Einzelteile — die vier kosteten zusammen rund 430 Zeichenaufrufe.
    // Alles Feste je Material zu einer Form; die Membranen (sie wippen im Takt) bleiben, wie sie sind.
    geos.push(...verschmelzeTief(t.tower, { ausser: t.cabinets.flatMap((c) => c.cones) }));
  }

  // ── Nebelmaschinen links und rechts vor der Bühne ──
  const nebler = [[-6.2, -halbZ + 5.2, 0.6], [6.2, -halbZ + 5.2, -0.6]].map(([x, z, r]) => {
    const n = buildFogMachine(m);
    n.group.position.set(x, 0, z);
    n.group.rotation.y = r;
    gruppe.add(n.group);
    geos.push(...verschmelzeTief(n.group, { nehmen: (o) => o !== n.led }));
    return { n, r };
  });
  // Nebel für alle, die ihn abfragen (Runde 77, nebelBank.js): Lichtkegel, Laser, Laserkäfig, Fächer und die Bank. Die
  // Bank liegt zwischen den Maschinen und der Tanzfläche (bis knapp über ihre Ränder), der Dunst im ganzen Saal.
  const nebelU = nebelUniforms({
    quellen: nebler.map((q) => ({ x: q.n.group.position.x, z: q.n.group.position.z })),
    mitte: { x: mitteX, z: (TANZFLAECHE.z0 + TANZFLAECHE.z1) / 2 - 0.8 },
    halb: { x: (TANZFLAECHE.x1 - TANZFLAECHE.x0) / 2 + 0.7, z: (TANZFLAECHE.z1 - TANZFLAECHE.z0) / 2 + 0.8 },
    saal: { x: halbX, z: halbZ },
  });
  texs.push(nebelU.uNebelTex.value);

  // ── Flammen: sechs Einheiten an der Bühnenkante ──
  // (die beiden inneren stehen neben der Plattform des DJs, nicht darauf)
  const flammenOrte = [-7.6, -6.3, -5.0, 5.0, 6.3, 7.6].map((x) => new THREE.Vector3(x, 0.08, -halbZ + 4.25));
  const flammenTeile = [];
  for (const o of flammenOrte) {
    const f = buildFlameUnit(m);
    flammenTeile.push(f);
    f.position.copy(o);
    f.traverse((t) => t.isMesh && !mats.includes(t.material) && mats.push(t.material));
    gruppe.add(f);
  }
  const flammenTex = flameTexture();
  texs.push(flammenTex);
  const feuer = baueWolke(low ? 220 : 460, flammenTex);
  const dampf = baueWolke(low ? 160 : 340, flammenTex);
  mats.push(feuer.mat, dampf.mat);
  gruppe.add(feuer.punkte, dampf.punkte);
  // weitere Effekte (Funken, Seifenblasen, Luftballons, Schaum) — eigenes Bauteil
  // Laserkäfig (seit 27.11.2026): hängt an der Tanzfläche — fährt bei „Dach auf“, Abfahrt und Achterbahn mit ihr
  const laserKaefig = baueLaserKaefig({ gruppe: flaeche, low, flaeche: TANZFLAECHE, hoehe, nebelU });
  // Funkenvorhang: an der Bühnenkante über die ganze Breite des Podests (±8,5 m), 15 cm hinter seiner weißen Kante —
  // vor dem Pult auf der Plattform des DJs (BUEHNE.x), daneben auf dem Podest (8 cm hoch)
  const vorhang = { halb: 8.1, z: -halbZ + 4.45, y: 0.08, plattformX: BUEHNE.x, deck: DECK };
  // (seit Runde 50 regnet beim Vorhang auch von oben ein Funkenwasserfall — aus einer Leiste unter der Decke genau
  // über dieser Linie; fliegt die Bühne, aus der Oberkante der Leinwand: fxFahrt.schirm)
  vorhang.oben = hoehe - 0.5;
  const extras = baueEffekte({ gruppe, boden: flaeche, low, flaeche: TANZFLAECHE, kante: flammenOrte.map((o) => new THREE.Vector3(o.x, 0.35, o.z)), hoehe, raum: { x: halbX, z: halbZ }, vorhang });

  // die Funkenleiste: ein dunkles Rohr mit 28 Düsen, an zwei Stangen von der Decke (fährt bei „Dach auf“ mit ihr weg)
  {
    const leiste = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, vorhang.halb * 2 + 0.4, 8), m.darkMetal);
    leiste.rotation.z = Math.PI / 2;
    leiste.position.set(0, vorhang.oben + 0.06, vorhang.z);
    haenge(leiste);
    const duesenGeo = new THREE.CylinderGeometry(0.03, 0.045, 0.09, 8);
    geos.push(duesenGeo);
    const duesen = new THREE.InstancedMesh(duesenGeo, m.metal, 28);
    for (let i = 0; i < 28; i += 1) duesen.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-vorhang.halb + (i * vorhang.halb * 2) / 27, 0, 0));
    duesen.position.set(0, vorhang.oben + 0.005, vorhang.z);
    duesen.frustumCulled = false;
    haenge(duesen);
    for (const sx2 of [-1, 1]) {
      const stange = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, hoehe - vorhang.oben, 6), m.darkMetal);
      stange.position.set(sx2 * (vorhang.halb - 1), (hoehe + vorhang.oben) / 2 + 0.03, vorhang.z);
      haenge(stange);
    }
  }

  // ── Traversen unter der Decke mit zehn Scheinwerfern, zwei Blitzer ──
  const TRAV_Y = hoehe - 1.3;
  // CO₂-Düsen an der vorderen Traverse: sie schießen weiße Säulen nach unten auf die Tanzfläche
  const duesenOrte = [-5.2, -1.8, 1.8, 5.2].map((x) => new THREE.Vector3(x, TRAV_Y - 0.28, TANZFLAECHE.z0 + 1.25));
  for (const o of duesenOrte) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.34, 10), m.metal);
    d.position.copy(o);
    haenge(d);
  }
  // Lichtleisten unter beiden Traversen: je zehn Stücke, die im Takt als Lauflicht laufen (je Traverse ein eigenes
  // Bauteil — die Traversen fahren mit verschiedenen Klappen weg)
  const LEISTEN = 10;
  const leistenGeo = new THREE.BoxGeometry(1.36, 0.07, 0.07);
  const leistenMat = basis({ color: "#ffffff" });
  const leisten = [TANZFLAECHE.z0 + 0.6, TANZFLAECHE.z1 - 0.6].map((zz) => {
    const l = new THREE.InstancedMesh(leistenGeo, leistenMat, LEISTEN);
    l.position.set(0, TRAV_Y - 0.1, zz + 0.16);
    for (let i = 0; i < LEISTEN; i += 1) {
      l.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-7.2 + i * 1.6, 0, 0));
      l.setColorAt(i, new THREE.Color("#101014"));
    }
    l.frustumCulled = false;
    haenge(l);
    return l;
  });
  for (const z of [TANZFLAECHE.z0 + 0.6, TANZFLAECHE.z1 - 0.6]) {
    for (const dy of [0, 0.26]) {
      const rohr = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 16, 8), m.metal);
      rohr.rotation.z = Math.PI / 2;
      rohr.position.set(0, TRAV_Y + dy, z);
      haenge(rohr);
    }
    for (let i = 0; i <= 20; i += 1) {
      const strebe = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.37, 5), m.metal);
      strebe.position.set(-8 + i * 0.8, TRAV_Y + 0.13, z);
      strebe.rotation.z = i % 2 ? 0.75 : -0.75;
      haenge(strebe);
    }
    for (const x of [-7.6, 0, 7.6]) {
      const seil = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.1, 5), m.metal);
      seil.position.set(x, TRAV_Y + 0.8, z);
      haenge(seil);
    }
  }
  const KEGEL_L = TRAV_Y + 2.4;
  const kegelGeo = new THREE.ConeGeometry(0.95, KEGEL_L, low ? 14 : 24, 1, true).translate(0, -KEGEL_L / 2, 0).rotateX(-Math.PI / 2);
  const koepfe = [];
  const kopfOrte = [];
  for (const z of [TANZFLAECHE.z0 + 0.6, TANZFLAECHE.z1 - 0.6]) for (const x of [-6.4, -3.2, 0, 3.2, 6.4]) kopfOrte.push([x, z]);
  kopfOrte.forEach(([x, z], i) => {
    const p = new THREE.Vector3(x, TRAV_Y - 0.5, z);
    const pivot = new THREE.Group();
    pivot.position.copy(p);
    const rig = buildMovingHead(m, pivot);
    rig.base.position.copy(p);
    const linse = new THREE.Mesh(new THREE.CircleGeometry(0.14, 18), basis({ color: "#ffffff" }));
    linse.position.z = 0.02;
    const km = kegelMaterial(nebelU);
    mats.push(km);
    const kegel = new THREE.Mesh(kegelGeo, km);
    kegel.frustumCulled = false;
    pivot.add(linse, kegel);
    haenge(rig.base, pivot);
    koepfe.push({ p, pivot, rig, linse, km, kegel, i, ziel: new THREE.Vector3(x, 0, z), ist: new THREE.Vector3(x, 0, z) });
  });
  const blitzMat = basis({ color: "#15151a" });
  for (const x of [-4.8, -1.6, 1.6, 4.8]) {
    const kasten = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.22), m.darkMetal);
    kasten.position.set(x, TRAV_Y - 0.15, TANZFLAECHE.z1 - 0.6);
    const roehre = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.14), blitzMat);
    roehre.position.set(x, TRAV_Y - 0.15, TANZFLAECHE.z1 - 0.72);
    roehre.rotation.set(0.5, Math.PI, 0);
    haenge(kasten, roehre);
  }

  // Leistung: Rohre, Streben, Seile und Düsen jeder Traverse zu einer Form (vorher 56 einzelne Teile)
  const traversenFormen = [hoch.hinten, hoch.vorn].flatMap((g) => verschmelze(g, (o) => o.material === m.metal));

  // ── Discokugel über der Tanzfläche ──
  const KUGEL = new THREE.Vector3(mitteX, hoehe - 1.9, mitteZ);
  const kugel = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 3), std({ color: "#cfd3dc", metalness: 0.55, roughness: 0.22, flatShading: true, emissive: "#30333b", emissiveIntensity: 0.6 }));
  kugel.position.copy(KUGEL);
  const kette = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.3, 5), m.metal);
  kette.position.set(KUGEL.x, KUGEL.y + 1.25, KUGEL.z);
  haenge(kugel, kette);
  const PUNKTE = low ? 60 : 150;
  const richtungen = [];
  for (let i = 0; i < PUNKTE; i += 1) {
    const y = 0.6 - (i / (PUNKTE - 1)) * 1.5;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = i * 2.39996;
    richtungen.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const punktPos = new Float32Array(PUNKTE * 3);
  const punktGeo = new THREE.BufferGeometry();
  punktGeo.setAttribute("position", new THREE.BufferAttribute(punktPos, 3));
  const punktTex = punktTextur();
  texs.push(punktTex);
  const punktMat = new THREE.PointsMaterial({ map: punktTex, size: 0.5, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, color: "#ffffff" });
  mats.push(punktMat);
  const punkte = new THREE.Points(punktGeo, punktMat);
  punkte.frustumCulled = false;
  gruppe.add(punkte);
  const G = { x0: -halbX + 0.06, x1: halbX - 0.06, z0: -halbZ + 0.06, z1: halbZ - 0.06, y0: 0.04, y1: hoehe - 0.06 };

  // ── Laser: drei Quellen an der LED-Wand (Ecken und Mitte oben), Fächer in den Saal ──
  const LASER = low ? 6 : 10;
  const laserQuellen = [new THREE.Vector3(-7.2, 6.6, -halbZ + 0.4), new THREE.Vector3(7.2, 6.6, -halbZ + 0.4), new THREE.Vector3(0, 6.95, -halbZ + 0.4)];
  // (Runde 77: im Nebel der Bank leuchten sie auf — nebelBank.js; Farbe uFarbe, Helligkeit uHell statt opacity)
  const laserMat = strahlMaterial(nebelU, { farbe: "#35ff7a", hell: 0.75, imNebel: 1.2 });
  mats.push(laserMat);
  const laser = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.034, 1, 5, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), laserMat, LASER * laserQuellen.length);
  laser.frustumCulled = false;
  laser.visible = false;
  gruppe.add(laser);
  for (const q of laserQuellen) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.3), m.darkMetal);
    k.position.copy(q);
    gruppe.add(k);
  }
  const blick = new THREE.Object3D();
  // Lichtfächer zwischen benachbarten Lasern einer Quelle (Runde 77, meine Zutat zu „wie in echt“: im Nebel sieht man
  // zwischen den Strahlen Flächen aus Licht — Decke, Fächer, beim Tunnel ein Trichter). Nur im Nebel, im Sparmodus nicht.
  const laserEnden = laserQuellen.map(() => Array.from({ length: LASER }, () => new THREE.Vector3()));
  const faecher = low ? null : baueFaecher(nebelU, gruppe, laserQuellen.length * LASER);
  if (faecher) {
    mats.push(faecher.mesh.material);
    geos.push(faecher.mesh.geometry);
  }

  // ── Nebel: additiv und in der Farbe des Lichts (grau gemalt läge er wie Milchglas über dem Bild) ──
  const rauchTex = smokeTexture();
  texs.push(rauchTex);
  const schwadenMat = new THREE.SpriteMaterial({ map: rauchTex, transparent: true, opacity: 0, depthWrite: false, color: "#c9cedb", blending: THREE.AdditiveBlending });
  mats.push(schwadenMat);
  const SCHWADEN = low ? 14 : 38;
  const schwaden = [];
  for (let i = 0; i < SCHWADEN; i += 1) {
    const s = new THREE.Sprite(schwadenMat);
    // jede vierte Schwade liegt als breiter, flacher Bodennebel knapp über der Tanzfläche
    const boden = i % 4 === 3;
    s.userData = { a: (i / SCHWADEN) * Math.PI * 2, r: 2 + ((i * 37) % 10) * 0.8, y: boden ? 0.45 : 0.9 + ((i * 13) % 7) * 0.5, tempo: 0.04 + ((i * 7) % 5) * 0.012, g: 6.5 + ((i * 11) % 6) * 0.9, boden };
    if (boden) s.scale.set(s.userData.g * 1.7, s.userData.g * 0.34, 1);
    else s.scale.setScalar(s.userData.g);
    gruppe.add(s);
    schwaden.push(s);
  }
  const STOSS = low ? 14 : 28;
  const STOSS_S = 20; // so lange hängt ein Nebelstoß im Raum (vorher 6 s — dem Nutzer zu kurz)
  const STOSS_AUS_S = 9; // die letzten Sekunden davon löst er sich auf
  const stoesse = [];
  for (let i = 0; i < STOSS; i += 1) {
    const sm = new THREE.SpriteMaterial({ map: rauchTex, transparent: true, opacity: 0, depthWrite: false, color: "#e4e8f2", blending: THREE.AdditiveBlending });
    mats.push(sm);
    const s = new THREE.Sprite(sm);
    s.visible = false;
    gruppe.add(s);
    stoesse.push({ s, t: 999, v: new THREE.Vector3() }); // 999 = verflogen
  }
  // Bodennebel: drei waagerechte Lagen knapp über dem Boden, über die eine Wolkentextur in verschiedene Richtungen
  // zieht — additiv in der Farbe des Lichts, zum Rand hin auslaufend. Er liegt unter Kniehöhe und nimmt deshalb
  // nie die Sicht. (Der Nebel war vorher fast nicht zu sehen — Nutzer 25.11.2026: „fühlt sich so useless an“. Die
  // Schwaden im Raum blieben blass, weil sie hell eine weiße Wand vor der Kamera wurden; am Boden gibt es das
  // Problem nicht.) Zweite Hälfte der Wirkung: Lichtkegel und Laser stehen umso kräftiger im Raum, je mehr Nebel.
  const bodenTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d");
    x.fillStyle = "#000000";
    x.fillRect(0, 0, 256, 256);
    let s = 91;
    const r = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 2 ** 32;
    };
    for (let i = 0; i < 20; i += 1) {
      const px = r() * 256;
      const py = r() * 256;
      const rad = 20 + r() * 46;
      const hell = 0.1 + r() * 0.3;
      // auch über die Ränder hinaus: die Textur kachelt nahtlos
      for (const dx of [-256, 0, 256]) {
        for (const dy of [-256, 0, 256]) {
          const g = x.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, rad);
          g.addColorStop(0, `rgba(255,255,255,${hell})`);
          g.addColorStop(1, "rgba(255,255,255,0)");
          x.fillStyle = g;
          x.fillRect(px + dx - rad, py + dy - rad, rad * 2, rad * 2);
        }
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  })();
  texs.push(bodenTex);
  const bodenGeo = new THREE.PlaneGeometry(30, 22, 14, 10).rotateX(-Math.PI / 2);
  {
    // zum Rand hin schwarz (additiv = unsichtbar): keine Kante, an der der Nebel aufhört
    const p = bodenGeo.attributes.position;
    const rand = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 1) {
      const f = Math.max(0, Math.min(1, Math.min(1 - Math.abs(p.getX(i)) / 15, 1 - Math.abs(p.getZ(i)) / 11) * 3.2));
      rand.set([f, f, f], i * 3);
    }
    bodenGeo.setAttribute("color", new THREE.BufferAttribute(rand, 3));
  }
  const bodenNebel = [[0.14, 1.6, 0.011, 0.004], [0.4, 1.15, -0.007, 0.009], [0.74, 0.85, 0.005, -0.012]].map(([y, kachel, vx, vz], i) => {
    const tex = i ? bodenTex.clone() : bodenTex;
    if (i) {
      tex.needsUpdate = true;
      texs.push(tex);
    }
    tex.repeat.set(kachel, kachel * 0.73);
    const mat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    mats.push(mat);
    const mesh = new THREE.Mesh(bodenGeo, mat);
    mesh.position.set(mitteX, y, mitteZ + 1.2);
    mesh.visible = false;
    gruppe.add(mesh);
    return { mesh, mat, tex, vx, vz, stark: 1 - i * 0.22 };
  });
  let nebelSchub = 0; // Nebelstoß: hebt ein paar Sekunden lang Bodennebel, Kegel und Laser (klingt mit dem Stoß ab)
  let stossNr = 0;
  let stossRest = 0;
  let stossTakt = 0;
  const duese = new THREE.Vector3();
  // ── Nebelbank (Runde 77, nebelBank.js): ein Nebelstoß füllt die Tanzfläche bis über die Köpfe ──
  // Ablauf: quillt in gut 2 s aus den Maschinen, rollt in rund 6 s über die Fläche, steigt bis 4,6 m, hängt bis 24 s und
  // löst sich bis 42 s auf; ein neuer Stoß, solange sie noch da ist, füllt sie wieder auf (ohne dass sie zusammensackt).
  // Die Schwaden des Stoßes werden dann nur noch kurze Strahlen an den Düsen. Im Sparmodus keine Bank (dann wie bisher).
  const nebelBank = low ? null : baueNebelBank({ U: nebelU, gruppe, stufen: 20, kegel: koepfe.map((k) => ({ o: k.pivot, km: k.km, kegel: k.kegel })), kegelTan: 0.95 / KEGEL_L });
  if (nebelBank) {
    mats.push(nebelBank.mesh.material);
    geos.push(nebelBank.mesh.geometry);
  }
  const BANK_HALTEN = 24;
  const BANK_AUS = 18;
  const DUESE_S = 5; // so lange lebt eine Schwade des Stoßes, wenn es die Bank gibt
  // Aussehen von Bank, Fächern und Strahlen im Nebel (Prüfstand: _nebelLook zum Abstimmen)
  // grau/stimmung: Grundlicht im Nebel (grau, Farbe der Stimmung); boden: Licht von unten aus der Tanzfläche; sigma: wie
  // stark er abdeckt; faecher: Helligkeit der Lichtfächer; laser/kegel: wie viel heller Strahlen und Lichtkegel im dichten Nebel werden
  const nebelLook = { grau: 0.12, stimmung: 0.11, boden: 0.32, sigma: 0.11, faecher: 0.06, laser: 0.7, kegel: 0.9 };
  const schubGewicht = nebelBank ? 0.3 : 0.8; // wie stark der Stoß Kegel, Laser und Käfig überall hebt
  let bankT = 999; // Sekunden seit dem letzten Stoß (999: keine Bank)
  let bankW = 0; // Sekunden, seit diese Bank wächst (Höhe, Ausbreitung)
  let bankIst = 0; // Stärke 0…1 (geglättet)
  const bankLage = new THREE.Matrix4();
  const bankLicht = new THREE.Color();
  const bankBoden = new THREE.Color();
  const glatt01 = (x) => {
    const t = Math.max(0, Math.min(1, x));
    return t * t * (3 - 2 * t);
  };

  // ── Konfetti ──
  const KONFETTI = low ? 120 : 320;
  const konfetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.1, 0.16), basis({ color: "#ffffff", side: THREE.DoubleSide }), KONFETTI);
  konfetti.frustumCulled = false;
  konfetti.visible = false;
  // (seit Runde 48 an der Tanzfläche: es fährt bei „Dach auf“, der Abfahrt und auf der Achterbahn mit)
  flaeche.add(konfetti);
  const schnipsel = Array.from({ length: KONFETTI }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), d: 0, dv: 0 }));
  KONFETTI_FARBEN.forEach((f, i) => {
    for (let k = i; k < KONFETTI; k += KONFETTI_FARBEN.length) konfetti.setColorAt(k, tmpC.set(f));
  });
  let konfettiT = 9;

  // ── Zustand ──
  let z = { ...VORGABE };
  let blitz = 0; // weißer Blitz in diesem Bild (0 | 1)
  // „Blitzlicht dämpfen“ (eigene Einstellung im Menü): statt des weißen Blitzes nur
  // ein farbiger Puls — vorher kam gar nichts, und es sah aus, als wäre das Blitzlicht kaputt (Nutzer 30.11.2026)
  let blitzSanft = false;
  // Lichtblitz (Effekt): seit 30.11.2026 eine kurze Salve statt eines einzelnen Blitzes von 0,14 s (Nutzer: „bei
  // Lichtblitz kommt nur ein kurzer“) — vier Blitze, fünf je Sekunde (nicht öfter: BLITZ_MAX_HZ)
  const SALVE = { n: 4, abstand: 0.2, dauer: 0.07 };
  let salveAb = -1;
  // Takt, Serverzeit und Uhr des letzten Bilds: Das Blitzlicht tastet die Zeit dazwischen ab (siehe update)
  let taktVor = null;
  let jetztVor = null;
  let zeitVor = null;
  let kick = 0;
  let feuerBis = 0; // Flammen auf Knopfdruck brennen bis zu dieser Zeit
  let co2Bis = 0;
  let feuerHell = 0; // 0…1, weich: wie viel Feuerschein gerade im Raum liegt
  let feuerRest = 0; // Bruchteile noch nicht losgeschickter Teilchen
  let co2Rest = 0;
  const feuerAn = flammenOrte.map(() => false);
  const orange = new THREE.Color("#ff7a1a");
  let wandAb = 0;
  let wandRev = null;
  let blenderBis = 0; // Blender: alle Lichter kurz weiß auf die Menge
  let gedaempft = false; // eigene Einstellung „Blitzlicht dämpfen“ (gilt auch für den Blender)
  let dropIn = null; // Sekunden bis zum Sprung (negativ: seitdem), null = kein Drop in Sicht
  let dropGezuendet = 0; // Drop (seine Zeit), für den Flammen und Konfetti schon losgingen
  let fl = null; // „Dach auf“: Stand aus ../flug.js (null = nichts läuft)
  let flugHoch = 0; // so hoch schwebt die Tanzfläche gerade
  // Achterbahn: Lage des Zugs (Matrix, Hilfswerte für die Düsen)
  const zugM = new THREE.Matrix4();
  const zugArr = new Array(16);
  const zugS = new THREE.Vector3();
  const duesePos = new THREE.Vector3();
  const dueseV = new THREE.Vector3();
  let zugUnterwegs = false;
  // Kippboden (../kippen.js): Drehung der Tanzfläche um ihre Mitte
  const TANZ_MITTE = { x: (TANZFLAECHE.x0 + TANZFLAECHE.x1) / 2, z: (TANZFLAECHE.z0 + TANZFLAECHE.z1) / 2 };
  const kippQ = new THREE.Quaternion();
  const kippE = new THREE.Euler();
  const kippV = new THREE.Vector3();
  let kippWar = false;
  let schubRest = 0;
  const zielHoch = new THREE.Vector3();
  /** Liegt (x, z) auf der Tanzfläche? */
  const aufFlaeche = (x, zz) => x > TANZFLAECHE.x0 - 0.1 && x < TANZFLAECHE.x1 + 0.1 && zz > TANZFLAECHE.z0 - 0.1 && zz < TANZFLAECHE.z1 + 0.1;
  const uvFarbe = new THREE.Color(UV_FARBE);
  let uvA = 0; // 0…1: wie weit das Schwarzlicht gerade an ist (weich)
  /** Wucht des Schlags (Regler „Bass“): 0 … 1,67, 1 = Vorgabe. */
  const bassF = () => (Number.isFinite(z.bass) ? z.bass : 60) / 60;
  let takt = 0;
  let spielt = false;
  // Effekte unterwegs (Runde 48): Lage der fliegenden Plattform des DJs; FX_BREIT bringt die Flammen der Bühnenkante
  // (bis x ±7,6) auf ihre Breite
  let fxUnterwegs = false;
  // (schirm: unterwegs die Oberkante der Leinwand in Koordinaten der Bühne { y, z, halb } — dort beginnt der
  // Funkenwasserfall, Runde 50; null, solange sie nicht ganz oben steht)
  const fxFahrt = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), breit: (BUEHNE.x - 0.2) / 8.1, schirm: null };
  const FX_BREIT = (BUEHNE.x - 0.35) / 7.6;
  const fxP = new THREE.Vector3();
  const fxV = new THREE.Vector3();
  let zeit = 0;

  function wandMalen(time) {
    const c = wandCtx;
    const w = wandCanvas.width;
    const h = wandCanvas.height;
    c.fillStyle = "#05050a";
    c.fillRect(0, 0, w, h);
    const balken = 56;
    const bb = w / balken;
    for (let i = 0; i < balken; i += 1) {
      const mitte = 1 - Math.abs(i - balken / 2) / (balken / 2);
      let f = 0.5 + 0.5 * Math.sin(i * 0.45 + time * 2.1) * Math.sin(i * 0.13 - time * 1.3);
      f = spielt ? 0.12 + f * (0.3 + 0.35 * mitte) + kick * 0.3 * mitte : 0.05 + f * 0.08;
      tmpC.copy(farbeA).lerp(farbeB, i / balken);
      c.fillStyle = `#${tmpC.getHexString()}`;
      const bh = Math.min(1, f) * h * 0.7;
      c.fillRect(i * bb + 2, h - bh, bb - 4, bh);
    }
    c.textAlign = "center";
    c.textBaseline = "middle";
    // Dach auf: bis zum Abheben zählt die Leinwand herunter — so lange kommt man noch auf die Tanzfläche
    if (fl && (fl.zaehler !== null || fl.sek < 10.5)) {
      c.fillStyle = "rgba(5, 5, 10, 0.78)";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#ffffff";
      if (fl.zaehler !== null) {
        c.font = "900 54px Rubik, Arial, sans-serif";
        c.fillText(fl.kipp ? "KIPPBODEN — ALLE AUF DIE TANZFLÄCHE" : `${fl.bahn ? "ACHTERBAHN" : fl.unten ? "ABFAHRT" : "DACH AUF"} — AUF DIE TANZFLÄCHE ODER ZUM DJ`, w / 2, 62, w - 60);
        c.font = `900 ${Math.round(h * 0.52)}px Rubik, Arial, sans-serif`;
        c.fillText(String(Math.ceil(fl.zaehler)), w / 2, 190, w - 40);
      } else {
        c.font = `900 ${Math.round(h * 0.5)}px Rubik, Arial, sans-serif`;
        c.fillText(fl.kipp ? "FESTHALTEN" : fl.bahn ? "LOS GEHT’S" : fl.unten ? "ABFAHRT" : "ABFLUG", w / 2, h / 2 + 8, w - 40);
      }
      wandTex.needsUpdate = true;
      return;
    }
    // Drop: die Leinwand zählt groß herunter, danach steht kurz „DROP“ da
    if (dropIn !== null && dropIn > -1.3 && dropIn <= DROP_S + 0.2) {
      c.fillStyle = "rgba(5, 5, 10, 0.72)";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#ffffff";
      const text = dropIn > 0 ? String(Math.min(DROP_S, Math.ceil(dropIn))) : "DROP";
      // jede Zahl springt groß auf und schrumpft bis zur nächsten
      const puls = dropIn > 0 ? 1 - (Math.ceil(dropIn) - dropIn) * 0.25 : 1;
      c.font = `900 ${Math.round(h * (dropIn > 0 ? 0.72 : 0.5) * puls)}px Rubik, Arial, sans-serif`;
      c.fillText(text, w / 2, h / 2 + 8, w - 40);
      wandTex.needsUpdate = true;
      return;
    }
    c.fillStyle = "rgba(5, 5, 10, 0.55)";
    c.fillRect(0, 0, w, 118);
    const klein = "rgba(255,255,255,0.7)";
    // Abstimmung über den DJ (Runde 47): oben rechts, wie es steht — dann bleibt dem Titel weniger Breite
    const stim = z.stimmen;
    const stimText = stim && z.djName ? [stim.skip > 0 ? `WEITER? ${stim.skip}/${stim.skipNoetig}` : null, stim.kick > 0 ? `NEUER DJ? ${stim.kick}/${stim.kickNoetig}` : null].filter(Boolean) : [];
    const kopfB = stimText.length ? w - 520 : w - 60;
    if (stimText.length) {
      c.textAlign = "right";
      c.font = "800 22px Rubik, Arial, sans-serif";
      c.fillStyle = "#ffd34d";
      stimText.forEach((t, i) => c.fillText(t, w - 24, 34 + i * 30, 230));
      c.textAlign = "center";
    }
    // Wertung der Gäste für den DJ, der gerade auflegt
    if (z.video) {
      c.font = "700 22px Rubik, Arial, sans-serif";
      c.fillStyle = klein;
      c.fillText(z.wechsel ? (z.wechsel.titel ? `GLEICH: ${z.wechsel.titel}` : "ÜBERGANG") : z.video.pauseBei !== null ? "PAUSE" : "JETZT LÄUFT", w / 2, 24, kopfB);
      c.fillStyle = "#ffffff";
      c.font = "900 44px Rubik, Arial, sans-serif";
      c.fillText(z.video.titel || "…", w / 2, 64, kopfB);
      c.font = "600 20px Rubik, Arial, sans-serif";
      c.fillStyle = klein;
      // (wer auflegt, steht seit Runde 50 nur noch vorn am Pult)
      if (wunschVon()) c.fillText(`Wunsch von ${wunschVon()}`, w / 2, 100, kopfB);
    } else {
      c.fillStyle = "#ffffff";
      c.font = "900 48px Rubik, Arial, sans-serif";
      c.fillText(z.djName ? "Gleich geht’s los" : "Das Pult ist frei", w / 2, 46, w - 60);
      c.font = "600 21px Rubik, Arial, sans-serif";
      c.fillStyle = klein;
      c.fillText(z.djName ? "Musikwünsche nimmt das Pult entgegen" : "Geh ans Pult und starte ein YouTube-Video", w / 2, 90, w - 60);
    }
    // Unten links das Feld des Musikvideos (schwarz hinterlegt — das Video selbst liegt hinter dem Loch davor), unten
    // rechts das der Kamera (das Bild liegt als eigene Fläche davor; schwarz wie ein Rahmen darum). Die Wertung für den
    // DJ stand bis zum 27.11.2026 neben dem Video — seitdem vorn am Pult (pultMalen).
    const vb = (VIDEO_WAND.b / WAND_B) * w;
    const vh = (VIDEO_WAND.h / WAND_H) * h;
    const vx = (VIDEO_WAND.links / WAND_B) * w;
    const vy = h - ((VIDEO_WAND.unten + VIDEO_WAND.h) / WAND_H) * h;
    c.fillStyle = "#000000";
    if (videoAn) c.fillRect(vx - 5, vy - 5, vb + 10, vh + 10);
    if (kamAn) {
      const kb = (KAMERA_WAND.b / WAND_B) * w;
      const kh = (KAMERA_WAND.h / WAND_H) * h;
      c.fillRect(w - (KAMERA_WAND.rechts / WAND_B) * w - kb - 5, h - ((KAMERA_WAND.unten + KAMERA_WAND.h) / WAND_H) * h - 5, kb + 10, kh + 10);
    }
    if (z.djName) {
      c.textAlign = "left";
      // Neben dem Video die DJ-Schlange (seit 27.11.2026, Wunsch des Nutzers): wer danach auflegt und wie viele Lieder
      // der DJ am Pult noch hat. Nur, wenn jemand wartet — sonst legt der DJ einfach weiter auf.
      const wartet = Array.isArray(z.schlange) ? z.schlange : [];
      const qx = videoAn ? vx + vb + 18 : vx;
      const qb = 250;
      if (wartet.length) {
        c.fillStyle = "rgba(5, 5, 10, 0.74)";
        c.fillRect(qx, vy - 5, qb, vh + 10);
        c.fillStyle = klein;
        c.font = "700 16px Rubik, Arial, sans-serif";
        c.fillText("DANACH AM PULT", qx + 14, vy + 16);
        c.font = "800 22px Rubik, Arial, sans-serif";
        wartet.slice(0, 3).forEach((p, i) => {
          c.fillStyle = p.vip ? "#ffd34d" : "#ffffff";
          c.fillText(`${i + 1}. ${p.name}`, qx + 14, vy + 46 + i * 27, qb - 28);
        });
        c.font = "600 17px Rubik, Arial, sans-serif";
        c.fillStyle = klein;
        const rest = Math.max(0, (z.djMax || 0) - (z.djLieder || 0));
        const mehr = wartet.length > 3 ? ` · +${wartet.length - 3}` : "";
        c.fillText((rest > 0 ? `Wechsel in ${rest} ${rest === 1 ? "Lied" : "Liedern"}` : "Wechsel nach diesem Lied") + mehr, qx + 14, vy + 126, qb - 28);
      }
      c.textAlign = "center";
    }
    wandTex.needsUpdate = true;
  }

  function strahlTreffer(d, aus) {
    let t = Infinity;
    if (d.x > 1e-4) t = Math.min(t, (G.x1 - KUGEL.x) / d.x);
    else if (d.x < -1e-4) t = Math.min(t, (G.x0 - KUGEL.x) / d.x);
    if (d.z > 1e-4) t = Math.min(t, (G.z1 - KUGEL.z) / d.z);
    else if (d.z < -1e-4) t = Math.min(t, (G.z0 - KUGEL.z) / d.z);
    if (d.y > 1e-4) t = Math.min(t, (G.y1 - KUGEL.y) / d.y);
    else if (d.y < -1e-4) t = Math.min(t, (G.y0 - KUGEL.y) / d.y);
    return aus.copy(d).multiplyScalar(t).add(KUGEL);
  }

  /**
   * Jedes Bild. jetzt: Serverzeit in ms (gemeinsamer Takt); daempfen: eigene Einstellung „Blitzlicht dämpfen“;
   * punktMass: Meter → Bildpunkte in einem Meter Abstand (für Flammen und CO₂).
   */
  /** Blitzt das Blitzlicht an der Stelle tk (Takt, mit Musik) bzw. ms (Serverzeit, ohne Musik)? */
  function stroboBei(tk, ms) {
    if (!(z.strobo > 0)) return false;
    if (spielt) {
      const proS = z.tempo / 60;
      const breite = BLITZ_S * proS; // Dauer eines Blitzes in Schlägen
      const mal = [0, 0.5, 1, 2][z.strobo] || 1;
      if (proS * mal <= BLITZ_MAX_HZ) return (((tk * mal) % 1) + 1) % 1 < breite * mal;
      if (proS * 1.5 <= BLITZ_MAX_HZ) {
        // doppelt wäre zu schnell: jeder Schlag und dazu jeder zweite Zwischenschlag
        const p2 = ((tk % 2) + 2) % 2;
        return p2 % 1 < breite || (p2 >= 1.5 && p2 - 1.5 < breite);
      }
      return ((tk % 1) + 1) % 1 < breite;
    }
    const hz = STROBO_HZ[z.strobo] || 0;
    return ((ms / 1000) * hz) % 1 < BLITZ_S * hz;
  }
  /** Gehört die Uhrzeit t der Szene zu einem Blitz der Salve des Lichtblitzes? */
  function salveBei(t) {
    const s = t - salveAb;
    return salveAb >= 0 && s >= 0 && s < SALVE.n * SALVE.abstand && s % SALVE.abstand < SALVE.dauer;
  }

  function update(dt, time, { jetzt = Date.now(), daempfen = false, gesperrt = false, punktMass = 500, flug = null } = {}) {
    zeit = time;
    fl = flug;
    uvA += ((z.uv ? 1 : 0) - uvA) * Math.min(1, dt * 4);
    flugHoch = fl ? fl.hoehe : 0;
    // Achterbahn (../achterbahn.js): beide Plattformen fahren als ein starrer Zug — Lage aus der Matrix des Zugs;
    // die LED-Wand fährt dafür mit dem Tor in der Rückwand hoch
    if (fl && fl.bahn) {
      zugM.fromArray(zugMatrix(fl.bahn, zugArr));
      zugM.decompose(flaeche.position, flaeche.quaternion, zugS);
      buehne.position.copy(flaeche.position);
      buehne.quaternion.copy(flaeche.quaternion);
      ledWand.position.y = TOR.hub * fl.bahn.tor;
      zugUnterwegs = fl.bahn.unterwegs;
    } else {
      if (zugUnterwegs || ledWand.position.y !== 0 || kippWar) {
        zugM.identity();
        flaeche.quaternion.identity();
        buehne.quaternion.identity();
        flaeche.position.set(0, 0, 0);
        buehne.position.set(0, 0, 0);
        ledWand.position.y = 0;
        zugUnterwegs = false;
        kippWar = false;
      }
      if (fl && fl.kipp) {
        // Kippboden (../kippen.js): nur die Tanzfläche — hub hoch und um ihre Mitte gedreht; die Bühne bleibt unten
        kippQ.setFromEuler(kippE.set(fl.kipp.kx, 0, fl.kipp.kz));
        kippV.set(TANZ_MITTE.x, 0, TANZ_MITTE.z).applyQuaternion(kippQ);
        flaeche.quaternion.copy(kippQ);
        flaeche.position.set(TANZ_MITTE.x - kippV.x, flugHoch - kippV.y, TANZ_MITTE.z - kippV.z);
        buehne.position.y = 0;
        kippWar = true;
        // der Stempel reicht aus dem Schacht bis unter den Unterbau (0,5 m unter der Oberfläche)
        const lang = flugHoch - 0.5 + STEMPEL_TIEF;
        stempel.visible = flugHoch > 0.03;
        stange.scale.y = lang;
        stange.position.y = -STEMPEL_TIEF + lang / 2;
      } else {
        stempel.visible = false;
        flaeche.position.y = flugHoch;
        buehne.position.y = buehneHoch(flugHoch);
      }
    }
    // Effekte unterwegs (Runde 48): Flammen, CO₂, Funken, Vorhang und Nebel kommen aus der fliegenden Plattform des DJs
    fxUnterwegs = !!fl && !fl.kipp && (zugUnterwegs || Math.abs(flugHoch) > 0.05);
    if (fxUnterwegs) {
      buehne.updateMatrix();
      fxFahrt.m.copy(buehne.matrix);
      fxFahrt.q.copy(buehne.quaternion);
    }
    gelaender.visible = !!fl && fl.gelaender > 0.01;
    buGelaender.visible = gelaender.visible;
    // Leinwand auf der Bühne: fährt mit dem Geländer aus (bei „Dach auf“ und der Abfahrt, seit Runde 47 auch bei der
    // Achterbahn — dort erst draußen: ../achterbahn.js schirm; nicht beim Kippboden) und versinkt nach der Landung wieder
    // in der Bühne; das Video wandert, sobald sie ganz oben steht
    const schirmSoll = !fl || fl.kipp ? 0 : fl.bahn ? fl.bahn.schirm || 0 : fl.gelaender;
    schirmAus += (schirmSoll - schirmAus) * Math.min(1, dt * 1.6);
    if (schirmSoll === 0 && schirmAus < 0.005) schirmAus = 0;
    schirm.visible = schirmAus > 0.005;
    if (schirm.visible) {
      const sa = schirmAus * schirmAus * (3 - 2 * schirmAus);
      schirm.position.set(0, DECK - (1 - sa) * (schirmOk + 0.3), SB.z);
      schirmKanteM.color.copy(farbeA);
    }
    fxFahrt.schirm = schirmAus > 0.95 ? { y: DECK + schirmOk + 0.05, z: SB.z + 0.12, halb: SB.b / 2 } : null;
    const lochOben = videoAn && schirmAus > 0.98;
    if (flugLoch.visible !== lochOben) {
      flugLoch.visible = lochOben;
      wandAb = 0; // gleich neu malen
    }
    videoLoch.visible = videoAn && !lochOben;
    infoMalen();
    if (gelaender.visible) {
      gelaender.scale.y = Math.max(0.01, fl.gelaender);
      buGelaender.scale.y = gelaender.scale.y;
    }
    zoneMat.color.set(gesperrt ? "#ff2a2a" : "#1c3a3a");
    spielt = !!z.video && z.video.pauseBei === null;
    takt = spielt ? ((jetzt - (z.taktAb ?? z.video.startAt)) / 60000) * z.tempo : time * 0.5;
    const schlag = ((takt % 1) + 1) % 1;
    const b0 = Math.floor(takt);
    kick = spielt ? Math.max(0, 1 - schlag * 2.4) : 0.12;
    gedaempft = daempfen;
    // Drop: zur angesagten Zeit zünden Flammen, Funken, Blender und Konfetti (einmal je Drop)
    dropIn = z.drop && Number.isFinite(z.drop.um) && jetzt - z.drop.um < 8000 ? (z.drop.um - jetzt) / 1000 : null;
    if (dropIn !== null && dropIn <= 0 && dropIn > -1 && dropGezuendet !== z.drop.um) {
      dropGezuendet = z.drop.um;
      for (const art of ["feuer", "funken", "blender", "konfetti"]) effekt(art);
    }
    // Anzeige vorn am Pult (malt nur bei neuem Namen oder neuer Wertung)
    pultMalen();
    // Kamera-Leinwand: welche Kamera läuft und wo sie steht — aus der Serverzeit, für alle gleich (../kamera.js). Das
    // Bild zeichnet die Szene mit kameraLage (scene/kamera3d.js).
    {
      const sek = jetzt / 1000;
      kamArtJetzt = kameraArt(z.kamera, { sek, fliegt: !!fl, dropIn });
      Object.assign(kamLage, kameraLage(kamArtJetzt, sek, { dj: DJ_PLATZ, mitte: TANZ_MITTE, deck: DECK, hoch: flugHoch, unten: !!fl?.unten, bahn: !!fl?.bahn, kipp: !!fl?.kipp }));
      if (kamAn) kamSchildMalen(kamArtJetzt);
    }
    // Schalter leuchten, wenn sie an sind; Effekt-Knöpfe immer; der Takt-Knopf blinkt auf jeden Schlag
    for (const { k, kappe, farbe } of knopfKappen) {
      if (k.kamera) kappe.material.color.set(KAMERA_FARBEN[z.kamera] || KAMERA_FARBEN.auto);
      else kappe.material.color.copy(farbe).multiplyScalar(k.takt ? (spielt ? 0.2 + 0.8 * kick : 0.3) : k.effekt || z[k.id] ? 1 : 0.18);
    }
    const st = STIMMUNGEN[z.farbe] || STIMMUNGEN[0];
    if (st.farben) {
      const paar = st.eigen && Array.isArray(z.eigen) && z.eigen.length === 2 ? z.eigen : st.farben;
      farbeA.set(paar[0]);
      farbeB.set(paar[1]);
    } else {
      // Bunt: alle vier Schläge ein neuer Farbton (springt, statt zu gleiten)
      const ton = spielt ? zufall(Math.floor(takt / 4) + 0.5) : (takt / 32) % 1;
      farbeA.setHSL(ton, 0.95, 0.55);
      farbeB.setHSL((ton + 0.38) % 1, 0.95, 0.55);
    }
    // Blitzlicht: mit Musik auf Schläge, ohne nach der Uhr — nie öfter als BLITZ_MAX_HZ. Ein Blitz dauert nur 45 ms: Bei
    // 20–30 Bildern je Sekunde fiel er oft ganz zwischen zwei Bilder. Deshalb wird die Zeit seit dem letzten Bild in
    // Schritten von höchstens 30 ms abgetastet — ein Blitz, der dazwischen lag, kommt in diesem Bild (nach einem Sprung
    // im Takt — neues Lied, Spulen — nur die Stelle jetzt). Läuft die Salve des Lichtblitzes, schweigt das Blitzlicht.
    const tv = taktVor ?? takt;
    const jv = jetztVor ?? jetzt;
    const zv = zeitVor ?? time;
    const sprung = Math.abs(takt - tv) > 2 || Math.abs(jetzt - jv) > 1000;
    const salve = time - salveAb < SALVE.n * SALVE.abstand + 0.05;
    const schritte = sprung ? 0 : Math.min(12, Math.ceil(Math.max(time - zv, (jetzt - jv) / 1000) / 0.03));
    let blitzAn = false;
    // (ab dem ersten Schritt nach dem letzten Bild — das wurde schon geprüft, sonst würde jeder Blitz ein Bild länger)
    for (let k = schritte ? 1 : 0; k <= schritte && !blitzAn; k += 1) {
      const f = schritte ? k / schritte : 1;
      blitzAn = salve ? salveBei(zv + (time - zv) * f) : stroboBei(tv + (takt - tv) * f, jv + (jetzt - jv) * f);
    }
    taktVor = takt;
    jetztVor = jetzt;
    zeitVor = time;
    blitz = blitzAn && !daempfen ? 1 : 0;
    blitzSanft = blitzAn && daempfen;
    if (blitz) blitzMat.color.set("#ffffff");
    else if (blitzSanft) blitzMat.color.copy(farbeA).multiplyScalar(0.8);
    else blitzMat.color.set("#15151a");

    // Tanzboden: alle 8 Schläge ein anderes Muster
    const muster = Math.floor(takt / 8) % 6;
    for (let i = 0; i < NX * NZ; i += 1) {
      const kx = i % NX;
      const kz = Math.floor(i / NX);
      let hell;
      let mix;
      if (!z.boden) {
        hell = 0.05;
        mix = 0;
      } else if (!spielt) {
        hell = 0.16 + 0.1 * Math.sin(time * 0.8 + kx * 0.9 + kz * 0.6);
        mix = (kx + kz) % 2;
      } else if (muster === 0) {
        const an = (kx + kz + b0) % 2 === 0;
        hell = an ? 0.45 + 0.55 * kick : 0.1;
        mix = an ? 0 : 1;
      } else if (muster === 1) {
        const d = Math.floor(Math.max(Math.abs(kx - (NX - 1) / 2), Math.abs(kz - (NZ - 1) / 2)));
        const an = d === b0 % 5;
        hell = an ? 0.5 + 0.5 * kick : 0.12;
        mix = d % 2;
      } else if (muster === 2) {
        const an = kz === b0 % NZ || kx === (b0 + 3) % NX;
        hell = an ? 0.55 + 0.45 * kick : 0.1;
        mix = kz === b0 % NZ ? 0 : 1;
      } else if (muster === 3) {
        const zuf = zufall(i * 7.31 + b0 * 3.17);
        hell = zuf > 0.55 ? 0.4 + 0.6 * kick : 0.1;
        mix = zuf > 0.78 ? 1 : 0;
      } else if (muster === 4) {
        // die ganze Fläche schlägt mit jedem Schlag auf
        hell = 0.06 + 0.94 * kick;
        mix = b0 % 2;
      } else {
        // Säulen wie ein Pegel, auf jeden Schlag neu
        const hoch2 = Math.floor(zufall(kx * 5.7 + b0 * 1.37) * (NZ + 1));
        const an = NZ - 1 - kz < hoch2;
        hell = an ? 0.4 + 0.6 * kick : 0.06;
        mix = NZ - 1 - kz >= NZ - 2 ? 1 : 0;
      }
      tmpC.copy(mix ? farbeB : farbeA).multiplyScalar(hell);
      if (uvA > 0.001) tmpC.multiplyScalar(1 - 0.82 * uvA).lerp(uvFarbe, 0.08 * uvA); // Schwarzlicht: der Boden glimmt nur noch
      if (blitz) tmpC.lerp(weiss, 0.5);
      kacheln.setColorAt(i, tmpC);
    }
    kacheln.instanceColor.needsUpdate = true;
    // Plattform: Lichtkante und Raster darunter pumpen mit, das Geländer leuchtet in der zweiten Farbe
    podestKante.color.copy(farbeA).multiplyScalar((0.45 + 0.55 * kick) * (1 - 0.7 * uvA));
    wand.material.color.setScalar(1 - 0.7 * uvA);
    kanteUnten.color.copy(farbeB).multiplyScalar(0.5 + 0.5 * kick);
    rasterUnten.color.copy(farbeA).multiplyScalar(0.25 + 0.6 * kick);
    holmM.color.copy(farbeB).lerp(weiss, 0.25).multiplyScalar(0.55 + 0.45 * kick);
    buHolm.color.copy(holmM.color);

    if ((z.pultLook || "standard") !== pultLookJetzt) setzePultLook(z.pultLook);
    pult.update(time, farbeA, farbeB, kick);
    if (pultLookJetzt === "gold") leiste.color.copy(GOLD_LEISTE).multiplyScalar(0.75 + 0.25 * kick);
    else if (pultLookJetzt === "holz") leiste.color.copy(HOLZ_LEISTE);
    else leiste.color.copy(farbeA).lerp(farbeB, 0.5 + 0.5 * Math.sin(time * 0.8));
    // Neon: Röhren laufen langsam durch alle Farben und schlagen mit
    if (pultLookJetzt === "neon") neonM.color.setHSL((time * 0.07) % 1, 1, 0.55).multiplyScalar(0.55 + 0.45 * kick);
    kante.material.color.copy(farbeB).multiplyScalar(0.3 + 0.7 * kick);
    wandPuls.material.color.copy(b0 % 2 ? farbeB : farbeA).multiplyScalar(spielt ? kick * 0.3 : 0);
    for (const t of tuerme) {
      for (const l of t.logos) l.color.copy(farbeB).multiplyScalar(0.4 + 0.6 * kick);
      for (const cab of t.cabinets) for (const k of cab.cones) k.position.z = (spielt ? kick : 0) * 0.05 * bassF();
    }

    // Lichtleisten: Lauflicht je halbem Schlag, alle acht Schläge andersherum; auf jeden Schlag pumpen alle mit
    const lauf = Math.floor(takt * 2);
    const rueck = Math.floor(takt / 8) % 2 === 1;
    for (let r = 0; r < 2; r += 1) {
      for (let i = 0; i < LEISTEN; i += 1) {
        const stelle = (((rueck ? -lauf : lauf) + r * 5) % LEISTEN + LEISTEN) % LEISTEN;
        const ab = Math.min((i - stelle + LEISTEN) % LEISTEN, (stelle - i + LEISTEN) % LEISTEN);
        const hell = spielt ? (ab === 0 ? 1 : ab === 1 ? 0.35 : 0.05) + 0.3 * kick : 0.1;
        tmpC.copy((i + r) % 2 ? farbeB : farbeA).multiplyScalar(Math.min(1, hell) * (1 - 0.8 * uvA));
        if (blitz) tmpC.lerp(weiss, 0.7);
        leisten[r].setColorAt(i, tmpC);
      }
      leisten[r].instanceColor.needsUpdate = true;
    }

    // Scheinwerfer: alle 16 Schläge eine andere Figur; die Stellungen springen auf den Schlag
    const figur = spielt ? Math.floor(takt / 16) % 5 : 4;
    const nach = 1 - Math.exp(-dt * 14);
    for (const k of koepfe) {
      const spalte = k.i % 5;
      const seite = k.p.z > mitteZ ? 1 : -1;
      if (figur === 0) {
        // Fächer auf und zu
        const offen = b0 % 2 === 0;
        k.ziel.set(k.p.x * (offen ? 1.5 : 0.2), 0, mitteZ + seite * (offen ? 3.6 : 0.5));
      } else if (figur === 1) {
        // jeder Schlag eine neue zufällige Stelle
        k.ziel.set(mitteX + (zufall(b0 * 3.1 + k.i * 17.7) - 0.5) * 12, 0, mitteZ + (zufall(b0 * 5.3 + k.i * 9.1) - 0.5) * 8.5);
      } else if (figur === 2) {
        // Lauflicht quer über die Fläche, je halbem Schlag ein Platz weiter
        k.ziel.set(-6.4 + ((lauf + spalte) % 5) * 3.2, 0, mitteZ + seite * 1.6);
      } else if (figur === 3) {
        // abwechselnd ins Publikum und über Kreuz in die Mitte
        if ((b0 + (seite > 0 ? 1 : 0)) % 2) k.ziel.set(k.p.x * 1.2, 0, mitteZ + 7.5);
        else k.ziel.set(-k.p.x * 0.7, 0, mitteZ - 1.5);
      } else {
        // weiches Schwenken (auch ohne Musik)
        const ph = takt * (Math.PI / 4) + k.i * 0.63;
        k.ziel.set(mitteX + Math.sin(ph) * 5.6, 0, mitteZ + Math.cos(ph * 0.5 + k.i) * 4.2);
      }
      k.ist.lerp(k.ziel, nach);
      // lookAt will Weltkoordinaten; der Saal steht im Ursprung, Raum = Welt. Schwebt die Tanzfläche, leuchten die
      // Köpfe ihr nach (die Traversen sind mit den Klappen zur Seite gefahren, die Kegel stehen dann schräg im Himmel).
      zielHoch.set(k.ist.x, Math.max(0, flugHoch), k.ist.z); // bei der Abfahrt bleiben die Kegel im Saal
      k.pivot.lookAt(zielHoch);
      k.rig.aim(zielHoch);
      const f = (k.i + (spielt ? b0 : 0)) % 2 ? farbeB : farbeA;
      k.km.uniforms.uColor.value.copy(f).lerp(uvFarbe, uvA);
      k.km.uniforms.uImNebel.value = nebelLook.kegel;
      // im Nebel stehen die Kegel kräftig im Raum, ohne Nebel sind sie nur zu ahnen
      k.km.uniforms.uOpacity.value = z.kegel ? (0.24 + 0.42 * kick) * (0.3 + 1.2 * Math.min(1.5, z.rauch / 100 + schubGewicht * nebelSchub)) * (1 - 0.72 * uvA) + blitz * 0.25 : 0;
      k.kegel.visible = z.kegel;
      k.linse.material.color.copy(z.kegel ? f : tmpC.set("#22232a"));
    }

    // Discokugel
    kugel.rotation.y = time * 0.5;
    punkte.visible = z.kugel && !(fl && fl.offen > 0.01);
    if (punkte.visible) {
      const w = time * 0.32;
      const c = Math.cos(w);
      const s = Math.sin(w);
      for (let i = 0; i < PUNKTE; i += 1) {
        const d = richtungen[i];
        strahlTreffer(tmpV.set(d.x * c - d.z * s, d.y, d.x * s + d.z * c), tmpV);
        punktPos[i * 3] = tmpV.x;
        punktPos[i * 3 + 1] = tmpV.y;
        punktPos[i * 3 + 2] = tmpV.z;
      }
      punktGeo.attributes.position.needsUpdate = true;
      punktMat.color.copy(farbeA).lerp(weiss, 0.6);
      punktMat.opacity = 0.45 + 0.4 * kick;
    }

    // Laser: alle acht Schläge eine andere Figur
    laser.visible = z.laser;
    if (z.laser) {
      const lfig = spielt ? Math.floor(takt / 8) % 4 : 0;
      for (let q = 0; q < laserQuellen.length; q += 1) {
        const qx = laserQuellen[q].x;
        for (let i = 0; i < LASER; i += 1) {
          const f = (i / (LASER - 1) - 0.5) * 2;
          if (lfig === 0) {
            // Fächer auf den Boden, auf jeden Schlag weit oder eng
            const breit = spielt ? (b0 % 2 ? 6.5 : 1.4) : 2.5 + 2 * Math.sin(time * 0.6);
            tmpV.set(qx * 0.25 + f * breit, 0.05, mitteZ + 1.2 + Math.sin(i * 1.7 + b0) * 1.6);
          } else if (lfig === 1) {
            // flache Lichtdecke bis zur Wand am Eingang, springt je Schlag in der Höhe. Sie bleibt UNTER der Brücke der
            // VIP-Empore (Boden auf 3,8 m) und über den Köpfen: 2,3 bis 3,5 m an der Wand. (Erst reichte sie von 1,6 bis
            // 5,4 m — Nutzer: „zeigen zur Tür“; dann lag sie über der Brücke — Nutzer 27.11.2026: „tiefer, nicht auf die
            // Brücke der VIPs“.)
            tmpV.set(qx * 0.4 + f * 15, 2.3 + ((b0 + q) % 4) * 0.4, halbZ - 0.4);
          } else if (lfig === 2) {
            // Tunnel: ein Ring an der Rückwand, der sich dreht und mit dem Schlag weitet
            const w = (i / LASER) * Math.PI * 2 + takt * (Math.PI / 4) * (q % 2 ? -1 : 1);
            const rad = 2.2 + q * 1.3 + 1.6 * kick;
            // (der Ring ist breit und flach und liegt wie die Lichtdecke unter der Brücke der VIPs: 2,3 bis 3,5 m)
            tmpV.set(Math.cos(w) * rad * 1.5, 2.9 + Math.sin(w) * rad * 0.09, halbZ - 0.4);
          } else {
            // Scanner: jede Quelle fährt mit einem engen Bündel quer durch den Saal
            tmpV.set(Math.sin(takt * (Math.PI / 2) + q * 2.1) * 13 + f * 1.4, 0.05, mitteZ + 3 + f * 2);
          }
          blick.position.copy(laserQuellen[q]);
          blick.lookAt(tmpV);
          blick.scale.set(1, 1, laserQuellen[q].distanceTo(tmpV));
          blick.updateMatrix();
          laser.setMatrixAt(q * LASER + i, blick.matrix);
          laserEnden[q][i].copy(tmpV);
        }
      }
      blick.scale.set(1, 1, 1);
      laser.instanceMatrix.needsUpdate = true;
      laserMat.uniforms.uFarbe.value.copy(farbeB).lerp(weiss, 0.15);
      laserMat.uniforms.uImNebel.value = nebelLook.laser;
      // (die Nebelbank hebt die Strahlen selbst, dort, wo sie liegt — der Stoß zählt hier nur noch wenig)
      laserMat.uniforms.uHell.value = Math.min(1, (0.4 + 0.45 * kick) * (0.5 + 0.9 * Math.min(1.5, z.rauch / 100 + schubGewicht * nebelSchub)));
      if (faecher) {
        // je Quelle ein Dreieck zwischen benachbarten Strahlen; der Tunnel ist ein geschlossener Ring
        let k = 0;
        for (let q = 0; q < laserQuellen.length; q += 1) {
          const e = laserEnden[q];
          for (let i = 0; i < LASER - 1; i += 1) faecher.setze(k++, laserQuellen[q], e[i], e[i + 1]);
          if (lfig === 2) faecher.setze(k++, laserQuellen[q], e[LASER - 1], e[0]);
        }
        faecher.fertig(k);
        faecher.mesh.material.uniforms.uFarbe.value.copy(laserMat.uniforms.uFarbe.value);
        faecher.mesh.material.uniforms.uHell.value = nebelLook.faecher * (0.6 + 0.6 * kick);
      }
    }
    if (faecher) faecher.mesh.visible = z.laser && (nebelU.uNebelBank.value > 0.01 || z.rauch > 5);

    // Flammen: auf Knopfdruck alle; mit Automatik zum Anfang jeder 32 Schläge alle, in der Mitte dazwischen ein Lauf
    // von links nach rechts (je halbem Schlag die nächste Einheit)
    const imSatz = ((takt % 32) + 32) % 32;
    let brennt = 0;
    for (let i = 0; i < flammenOrte.length; i += 1) {
      let an = time < feuerBis;
      if (!an && z.pyro && spielt && takt > 4) {
        if (imSatz < 1.4) an = true;
        else if (imSatz >= 16 && imSatz < 19) an = Math.floor((imSatz - 16) * 2) === i;
      }
      if (versenkt > 0.2) an = false; // (Illusionswürfel: die Flammenwerfer stecken im Boden)
      feuerAn[i] = an;
      if (an) brennt += 1;
    }
    feuerHell += ((brennt ? 0.45 + 0.55 * (brennt / flammenOrte.length) : 0) - feuerHell) * Math.min(1, dt * (brennt ? 16 : 5));
    if (brennt) {
      feuerRest += dt * (low ? 60 : 130);
      while (feuerRest >= 1) {
        feuerRest -= 1;
        for (let i = 0; i < flammenOrte.length; i += 1) {
          if (!feuerAn[i]) continue;
          const o = flammenOrte[i];
          fxV.set((Math.random() - 0.5) * 0.9, 7.2 + Math.random() * 3.2, (Math.random() - 0.5) * 0.9);
          if (fxUnterwegs) {
            // unterwegs aus der Vorderkante der fliegenden Plattform (die Flammenwerfer bleiben im Saal)
            fxP.set(o.x * FX_BREIT + (Math.random() - 0.5) * 0.12, DECK + 0.36, BUEHNE.z1 - 0.25 + (Math.random() - 0.5) * 0.12).applyMatrix4(fxFahrt.m);
            fxV.applyQuaternion(fxFahrt.q);
          } else fxP.set(o.x + (Math.random() - 0.5) * 0.12, o.y + 0.36, o.z + (Math.random() - 0.5) * 0.12);
          feuer.neu(fxP.x, fxP.y, fxP.z, fxV.x, fxV.y, fxV.z, 0.38 + Math.random() * 0.24, 0.5, 1.25 + Math.random() * 0.5);
        }
      }
    }
    const bahnDuese = fl && fl.bahn ? fl.bahn.duesen : 0;
    if (bahnDuese > 0.05) {
      // Achterbahn: im Saal, beim Aufsetzen und auf dem Rückflug brennen die Düsen — mit dem Zug gedreht
      schubRest += dt * (low ? 14 : 30) * bahnDuese;
      while (schubRest >= 1) {
        schubRest -= 1;
        for (const d of [...duesenUnten, ...buDuesen]) {
          duesePos.set(d.x + (Math.random() - 0.5) * 0.2, d.y - 0.2, d.z + (Math.random() - 0.5) * 0.2).applyMatrix4(zugM);
          dueseV.set((Math.random() - 0.5) * 0.7, -5.5 - Math.random() * 2.5, (Math.random() - 0.5) * 0.7).applyQuaternion(flaeche.quaternion);
          feuer.neu(duesePos.x, duesePos.y, duesePos.z, dueseV.x, dueseV.y, dueseV.z, 0.3 + Math.random() * 0.2, 0.55, 1.1 + Math.random() * 0.4);
        }
      }
    } else if (Math.abs(flugHoch) > 0.05 && !fl?.kipp) {
      // (der Kippboden fährt auf Hydraulik — keine Düsen)
      schubRest += dt * (low ? 14 : 30);
      while (schubRest >= 1) {
        schubRest -= 1;
        for (const d of duesenUnten) feuer.neu(d.x + (Math.random() - 0.5) * 0.2, flugHoch + d.y - 0.2, d.z + (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.7, -5.5 - Math.random() * 2.5, (Math.random() - 0.5) * 0.7, 0.3 + Math.random() * 0.2, 0.55, 1.1 + Math.random() * 0.4);
        for (const d of buDuesen) feuer.neu(d.x + (Math.random() - 0.5) * 0.2, buehne.position.y + d.y - 0.2, d.z + (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.6, -5 - Math.random() * 2, (Math.random() - 0.5) * 0.6, 0.3 + Math.random() * 0.2, 0.5, 1.0 + Math.random() * 0.3);
      }
    }
    for (let i = 0; i < feuer.n; i += 1) {
      const t = feuer.teil[i];
      if (t.alter >= t.leben) {
        feuer.farbe[i * 4 + 3] = 0;
        continue;
      }
      t.alter += dt;
      const a = Math.min(1, t.alter / t.leben);
      t.vy -= dt * 4.5;
      feuer.pos[i * 3] += t.vx * dt;
      feuer.pos[i * 3 + 1] += t.vy * dt;
      feuer.pos[i * 3 + 2] += t.vz * dt;
      feuer.mass[i] = t.g0 + (t.g1 - t.g0) * Math.sin(Math.min(1, a * 1.5) * Math.PI * 0.5) * (1 - a * a * 0.5);
      // weißgelber Kern → orange → dunkelrot
      feuer.farbe[i * 4] = 1;
      feuer.farbe[i * 4 + 1] = Math.max(0.08, 0.86 - a * 0.95);
      feuer.farbe[i * 4 + 2] = Math.max(0.01, 0.42 - a * 1.4);
      feuer.farbe[i * 4 + 3] = Math.min(1, a * 9) * (1 - a) * 0.6;
    }
    // CO₂: weiße Säulen von der Traverse nach unten, die am Boden auseinanderlaufen
    if (time < co2Bis) {
      co2Rest += dt * (low ? 45 : 85);
      while (co2Rest >= 1) {
        co2Rest -= 1;
        for (const o of duesenOrte) {
          if (fxUnterwegs) {
            // unterwegs: CO₂-Säulen schießen aus der Vorderkante der fliegenden Plattform nach oben
            fxP.set(o.x * 0.7, DECK + 0.1, BUEHNE.z1 - 0.3).applyMatrix4(fxFahrt.m);
            fxV.set((Math.random() - 0.5) * 1.2, 11 + Math.random() * 4, (Math.random() - 0.5) * 1.2).applyQuaternion(fxFahrt.q);
            dampf.neu(fxP.x, fxP.y, fxP.z, fxV.x, fxV.y, fxV.z, 0.9 + Math.random() * 0.6, 0.45, 2.6 + Math.random() * 1.2);
          } else dampf.neu(o.x, o.y - 0.2, o.z + hoch.hinten.position.z, (Math.random() - 0.5) * 1.2, -13 - Math.random() * 4, (Math.random() - 0.5) * 1.2, 0.9 + Math.random() * 0.6, 0.45, 2.6 + Math.random() * 1.2);
        }
      }
    }
    tmpC.copy(farbeA).lerp(farbeB, 0.5).lerp(weiss, 0.7).multiplyScalar(0.34 + 0.2 * kick);
    if (blitz) tmpC.lerp(weiss, 0.6);
    for (let i = 0; i < dampf.n; i += 1) {
      const t = dampf.teil[i];
      if (t.alter >= t.leben) {
        dampf.farbe[i * 4 + 3] = 0;
        continue;
      }
      t.alter += dt;
      const a = Math.min(1, t.alter / t.leben);
      const brems = Math.exp(-dt * 2.2);
      t.vx *= brems;
      t.vz *= brems;
      t.vy *= Math.exp(-dt * 1.6);
      dampf.pos[i * 3] += t.vx * dt;
      dampf.pos[i * 3 + 1] += t.vy * dt;
      dampf.pos[i * 3 + 2] += t.vz * dt;
      if (dampf.pos[i * 3 + 1] < 0.35) {
        // am Boden: nicht hindurch, sondern zur Seite
        dampf.pos[i * 3 + 1] = 0.35;
        t.vy = 0;
        t.vx += (Math.random() - 0.5) * 9 * dt * 10;
        t.vz += (Math.random() - 0.5) * 9 * dt * 10;
      }
      dampf.mass[i] = t.g0 + (t.g1 - t.g0) * a;
      dampf.farbe[i * 4] = tmpC.r;
      dampf.farbe[i * 4 + 1] = tmpC.g;
      dampf.farbe[i * 4 + 2] = tmpC.b;
      dampf.farbe[i * 4 + 3] = Math.min(1, a * 8) * (1 - a) * 0.55;
    }
    for (const w of [feuer, dampf]) {
      w.mat.uniforms.uMass.value = punktMass;
      w.geo.attributes.position.needsUpdate = true;
      w.geo.attributes.aFarbe.needsUpdate = true;
      w.geo.attributes.aMass.needsUpdate = true;
    }

    // Nebel: additiv in der Farbe des Lichts, pumpt mit dem Schlag; Feuerschein färbt ihn orange
    const dichte = z.rauch / 100;
    schwadenMat.opacity = Math.min(1, dichte);
    schwadenMat.color.copy(farbeA).lerp(farbeB, 0.5 + 0.5 * Math.sin(time * 0.4)).lerp(weiss, 0.15);
    // helle Stimmungen (Weiß, Eisweiß) auf die Helligkeit einer satten Farbe bringen: Die Schwaden liegen additiv
    // übereinander, mit Weiß wurde aus dichtem Nebel eine weiße Wand, hinter der nichts mehr zu sehen war
    const summe = schwadenMat.color.r + schwadenMat.color.g + schwadenMat.color.b;
    if (summe > 1.1) schwadenMat.color.multiplyScalar(1.1 / summe);
    nebelSchub = Math.max(0, nebelSchub - dt / STOSS_S);
    // Nebelbank (Runde 77): Stärke, Höhe, Ausbreitung; Lage und Licht (oben bei den Zahlen der Bank beschrieben)
    nebelU.uNebelZeit.value = time;
    nebelU.uNebelDunst.value = Math.min(1.5, dichte);
    if (nebelBank) {
      bankT = Math.min(999, bankT + dt);
      bankW += dt;
      const soll = bankT < BANK_HALTEN + BANK_AUS ? 1 - glatt01((bankT - BANK_HALTEN) / BANK_AUS) : 0;
      bankIst = soll > bankIst ? bankIst + (soll - bankIst) * Math.min(1, dt / 0.9) : soll;
      nebelU.uNebelBank.value = bankIst;
      nebelU.uNebelOben.value = 0.9 + 3.7 * (1 - Math.exp(-bankW / 3.4));
      nebelU.uNebelAus.value = 2 + 17 * (1 - Math.exp(-bankW / 2.4));
      nebelBank.mesh.visible = bankIst > 0.003;
      // in der Lage der Tanzfläche: Sie fliegt, kippt und fährt Achterbahn — die Bank mit ihr
      flaeche.updateMatrix();
      bankLage.multiplyMatrices(gruppe.matrixWorld, flaeche.matrix);
      nebelU.uNebelInv.value.copy(bankLage).invert();
      if (nebelBank.mesh.visible) {
        // Licht im Nebel: schwach in der Farbe der Stimmung (beim Blitz hell, im Feuerschein orange, unter Schwarzlicht
        // violett), von unten aus der Tanzfläche kräftiger; die Lichtkegel rechnet die Bank selbst
        bankLicht.copy(schwadenMat.color).lerp(uvFarbe, uvA * 0.7).multiplyScalar(nebelLook.stimmung * (1 + kick));
        bankLicht.r += nebelLook.grau;
        bankLicht.g += nebelLook.grau;
        bankLicht.b += nebelLook.grau * 1.1;
        if (feuerHell > 0.02) bankLicht.lerp(tmpC.copy(orange).multiplyScalar(0.25), feuerHell * 0.6);
        if (blitz) bankLicht.lerp(tmpC.setScalar(0.7), 0.8);
        bankBoden.copy(schwadenMat.color).lerp(uvFarbe, uvA * 0.7).multiplyScalar(nebelLook.boden * (1 + 0.5 * kick));
        nebelBank.update({ lage: bankLage, umgebung: bankLicht, boden: bankBoden, sigma: nebelLook.sigma });
      }
    }
    const nebelIst = Math.min(1.5, dichte + 0.8 * nebelSchub);
    // Bodennebel: Farbe des Lichts (vor dem Abdunkeln der Schwaden abgegriffen), pumpt mit dem Schlag
    for (const lage of bodenNebel) {
      lage.mesh.visible = nebelIst > 0.02 && uvA < 0.98;
      if (!lage.mesh.visible) continue;
      lage.tex.offset.x += lage.vx * dt * (1 + 2 * nebelSchub);
      lage.tex.offset.y += lage.vz * dt * (1 + 2 * nebelSchub);
      lage.mat.color.copy(schwadenMat.color).multiplyScalar((0.15 + 0.11 * kick) * (0.2 + nebelIst) * lage.stark * (1 - 0.75 * uvA)); // (erste Fassung 0,34 + 0,3: bei 100 % war der ganze Boden weiß)
    }
    schwadenMat.color.multiplyScalar((0.04 + 0.05 * kick) * (0.5 + dichte * 0.85));
    if (feuerHell > 0.02) schwadenMat.color.lerp(tmpC.copy(orange).multiplyScalar(0.16), feuerHell * 0.6);
    if (blitz) schwadenMat.color.lerp(tmpC.set("#6a6a6a"), 0.5);
    for (const s of schwaden) {
      const u = s.userData;
      u.a += dt * u.tempo;
      s.position.set(mitteX + Math.cos(u.a) * u.r * 1.4, u.y + (u.boden ? 0 : Math.sin(u.a * 2.3 + u.r) * 0.3), mitteZ - 0.5 + Math.sin(u.a) * u.r);
      s.visible = dichte > 0.01;
    }
    if (stossRest > 0) {
      stossTakt -= dt;
      if (stossTakt <= 0) {
        stossTakt = 0.06;
        stossRest -= 1;
        const st2 = stoesse[stossNr % STOSS];
        const quelle = nebler[stossNr % nebler.length];
        stossNr += 1;
        st2.v.set(Math.sin(quelle.r) * 4.2 + (Math.random() - 0.5) * 1.4, 0.3 + Math.random() * 0.5, Math.cos(quelle.r) * 4.2 + (Math.random() - 0.5) * 1.4);
        if (fxUnterwegs) {
          // unterwegs: aus den vorderen Ecken der fliegenden Plattform
          duese.set(Math.sign(quelle.n.group.position.x) * (BUEHNE.x - 0.3), DECK + 0.5, BUEHNE.z1 - 0.2).applyMatrix4(fxFahrt.m);
          st2.v.applyQuaternion(fxFahrt.q);
        } else quelle.n.group.localToWorld(duese.copy(quelle.n.nozzle));
        st2.s.position.copy(duese);
        st2.t = 0;
        st2.s.visible = true;
      }
    }
    // (mit der Nebelbank sind die Schwaden nur noch die kurzen Strahlen an den Düsen — den Raum füllt die Bank)
    const leben = nebelBank ? DUESE_S : STOSS_S;
    const ausS = nebelBank ? 2.5 : STOSS_AUS_S;
    for (const st2 of stoesse) {
      if (st2.t > leben) continue;
      st2.t += dt;
      if (st2.t > leben) {
        st2.s.visible = false;
        continue;
      }
      st2.v.multiplyScalar(Math.exp(-dt * 0.8));
      st2.s.position.addScaledVector(st2.v, dt);
      // die Wolke quillt schnell auf und steht dann lange im Raum, statt immer weiter zu wachsen; je größer, desto
      // dünner (die Schwaden liegen additiv übereinander — groß UND dicht wäre eine helle Wand)
      const gross = nebelBank ? 0.8 + 4.2 * (1 - Math.exp(-st2.t / 1.3)) : 1.2 + 10.5 * (1 - Math.exp(-st2.t / 3.2));
      st2.s.scale.setScalar(gross);
      // (bei 5,5 / gross und 0,9 wurde der Stoß in den ersten Sekunden bei viel Nebel zur weißen Wand)
      st2.s.material.opacity = Math.min(1, st2.t * 5) * Math.min(1, (leben - st2.t) / ausS) * 0.6 * Math.min(1, 2.6 / gross);
      st2.s.material.color.copy(schwadenMat.color).multiplyScalar(2.8);
    }
    for (const q of nebler) q.n.led.material.color.set(stossRest > 0 ? "#3dff6a" : "#ff2a2a");

    // Konfetti
    if (konfettiT < 6) {
      konfettiT += dt;
      for (let i = 0; i < KONFETTI; i += 1) {
        const k = schnipsel[i];
        k.v.y = Math.max(-1.6, k.v.y - dt * 2.2);
        k.v.x += Math.sin(time * 3 + i) * dt * 0.8;
        k.p.addScaledVector(k.v, dt);
        // (in der Lage der Tanzfläche — unterwegs gibt es neben ihr keinen Boden)
        const grund = aufFlaeche(k.p.x, k.p.z) || !fxUnterwegs ? 0.05 : -40;
        if (k.p.y < grund) {
          k.p.y = grund;
          k.v.set(0, 0, 0);
        } else k.d += k.dv * dt;
        blick.position.copy(k.p);
        blick.rotation.set(k.d, k.d * 0.7, k.d * 1.3);
        blick.scale.setScalar(konfettiT > 5 ? Math.max(0.001, 6 - konfettiT) : 1);
        blick.updateMatrix();
        konfetti.setMatrixAt(i, blick.matrix);
      }
      blick.rotation.set(0, 0, 0);
      blick.scale.set(1, 1, 1);
      konfetti.instanceMatrix.needsUpdate = true;
      if (konfettiT >= 6) konfetti.visible = false;
    }

    extras.update(dt, time, time, spielt ? kick : 0, flugHoch, zugUnterwegs ? null : buehne.position.y, fxUnterwegs ? fxFahrt : null);
    // (in den Tunneln der Achterbahn nur bis knapp über die Köpfe — sonst stächen die Strahlen durch die Decke)
    laserKaefig.update(dt, { spielt, takt, zeit: time }, spielt ? kick : 0.3, farbeA, farbeB, Math.min(1.5, z.rauch / 100 + schubGewicht * nebelSchub), zugUnterwegs ? 3.6 : null);

    // LED-Wand: etwa zehnmal je Sekunde neu malen
    if (time >= wandAb || z.rev !== wandRev) {
      wandAb = time + (low ? 0.2 : 0.1);
      wandRev = z.rev;
      wandMalen(time);
      if (schirm.visible) schirmMalen(time);
    }
  }

  /**
   * Die Lampen der Szene in Partylicht tauchen (saal.js ruft das jedes Bild). Neue Lichter gibt es dafür nicht —
   * ihre Zahl bestimmt den Shader. h: { spotA, spotB, fuell, hemi, buehne } — zwei Strahler über der Tanzfläche,
   * Aufhellung, Grundlicht, die Lampe über der Bühne (trägt den Feuerschein).
   */
  function licht(h) {
    h.spotA.color.copy(farbeA).lerp(weiss, 0.2);
    h.spotB.color.copy(farbeB).lerp(weiss, 0.2);
    h.spotA.intensity = spielt ? 30 + 170 * kick : 70;
    h.spotB.intensity = spielt ? 30 + 170 * kick : 70;
    h.fuell.color.copy(farbeA).lerp(farbeB, 0.5).lerp(weiss, 0.5);
    h.fuell.intensity = 0.2;
    h.hemi.intensity = spielt ? 0.34 + 0.12 * kick : 0.46;
    if (h.buehne) {
      h.buehne.color.copy(weiss).lerp(orange, Math.min(1, feuerHell * 1.6));
      h.buehne.intensity = 18 + 260 * feuerHell;
      h.buehne.distance = 11 + 14 * feuerHell;
    }
    h.hemi.intensity += feuerHell * 0.35;
    // Schwarzlicht: der Saal wird dunkel und violett — zu sehen ist, was selbst leuchtet (Leuchtstäbe, Knicklichter,
    // Brillen, Laser). Vorher blieben Bar, Sitzecken, Eingang und Bühne hell wie immer: „macht gar nichts dunkler“
    // (Nutzer 24.11.2026). Jetzt dimmen alle Lampen mit (h.mehr), und die Szene nimmt zusätzlich die Belichtung
    // herunter (uvAnteil) — das trifft alles Beleuchtete, aber nicht, was selbst leuchtet.
    if (uvA > 0.001) {
      h.spotA.color.lerp(uvFarbe, uvA);
      h.spotB.color.lerp(uvFarbe, uvA);
      h.spotA.intensity *= 1 - 0.75 * uvA;
      h.spotB.intensity *= 1 - 0.75 * uvA;
      h.fuell.color.lerp(uvFarbe, uvA);
      h.fuell.intensity += (0.3 - h.fuell.intensity) * uvA;
      h.hemi.intensity += (0.05 + 0.03 * kick + feuerHell * 0.35 - h.hemi.intensity) * uvA;
      if (h.buehne) h.buehne.intensity *= 1 - 0.8 * uvA * (1 - Math.min(1, feuerHell * 2));
    }
    // (Lampen mit uvBleibt — die Hängelampen über den Sitzecken — bleiben an und gleichen die gesenkte Belichtung aus)
    for (const l of h.mehr || []) l.licht.intensity = l.basis * (l.uvBleibt ? 1 + 1.3 * uvA : 1 - 0.9 * uvA);
    if (blitz) {
      h.hemi.intensity = 2.6;
      h.fuell.color.copy(weiss);
      h.fuell.intensity = 2.2;
    } else if (blitzSanft) {
      // gedämpft: kein Weiß, nur ein Puls in der Farbe der Stimmung
      h.hemi.intensity += 0.3;
      h.fuell.color.copy(farbeA);
      h.fuell.intensity = Math.max(h.fuell.intensity, 0.8);
    }
    // Blender: ein warmer weißer Schlag auf die Menge, der in einer halben Sekunde ausklingt (gedämpft: halb so hell)
    if (zeit < blenderBis) {
      const p = Math.min(1, (blenderBis - zeit) / 0.5) * (gedaempft ? 0.45 : 1);
      h.hemi.intensity = Math.max(h.hemi.intensity, 2.3 * p);
      h.fuell.color.set("#fff1d0");
      h.fuell.intensity = Math.max(h.fuell.intensity, 2 * p);
    }
  }

  function effekt(art) {
    if (art === "konfetti") {
      konfettiT = 0;
      konfetti.visible = true;
      for (const k of schnipsel) {
        k.p.set(mitteX + (Math.random() - 0.5) * NX * KACHEL, hoehe - 1.6 + Math.random() * 0.8, mitteZ + (Math.random() - 0.5) * NZ * KACHEL);
        k.v.set((Math.random() - 0.5) * 1.4, -0.3 - Math.random() * 0.9, (Math.random() - 0.5) * 1.4);
        k.d = Math.random() * 6;
        k.dv = 3 + Math.random() * 6;
      }
    } else if (art === "nebel") {
      stossRest = STOSS;
      stossTakt = 0;
      nebelSchub = 1;
      // Nebelbank: von vorn anwachsen, wenn keine (mehr) da ist; sonst auffüllen und wieder halten
      if (bankIst < 0.05) bankW = 0;
      bankT = 0;
    } else if (art === "blitz") salveAb = zeit;
    else if (art === "feuer") feuerBis = zeit + 1.2;
    else if (art === "co2") co2Bis = zeit + 1.5;
    else if (art === "blender") blenderBis = zeit + 0.75;
    else if (art === "laserkaefig") laserKaefig.start({ spielt, takt, zeit });
    else extras.effekt(art, zeit);
  }

  function dispose() {
    for (const x of mats) x.dispose();
    for (const x of texs) x.dispose();
    extras.dispose();
    laserKaefig.dispose();
    for (const g of traversenFormen) g.dispose();
    for (const g of geos) g.dispose();
    for (const g of [gruppe, hoch.hinten, hoch.vorn]) g.traverse((o) => (o.isMesh || o.isPoints) && o.geometry?.dispose?.());
  }

  // ── Illusionswürfel (Runde 62, Nutzer 2.12.2026: „hat an den Ecken noch die Boxen rausstehen → kriegt man auch
  // Nebelwerfer und Schaumkanonen da raus?“): Die beiden inneren Boxentürme stehen genau in der Seitenwand des Würfels
  // (x ±8,2 bei Wand ±7,6…7,84), die äußeren Flammenwerfer auch; Nebelmaschinen, Schaumkanonen und die übrigen
  // Flammenwerfer stehen mitten in der „Welt“. Alles davon fährt in den Boden, während die Wände hochfahren, und kommt
  // beim Öffnen wieder herauf — für alle im Saal sichtbar, drinnen wie draußen. Solange es unten ist, ist es auch kein
  // Hindernis (`weg` an Kreis bzw. Rechteck; saalSzene.js überspringt solche).
  const kreiseNebler = nebler.map(({ n }) => ({ x: n.group.position.x, z: n.group.position.z, r: 0.45 }));
  const kreiseFlammen = flammenOrte.map((o) => ({ x: o.x, z: o.z, r: 0.3 }));
  const rechteckeTuerme = turmOrte.map(([x, z2]) => ({ x0: x - 0.85, x1: x + 0.85, z0: -halbZ, z1: z2 + 0.75 }));
  const kasten3 = new THREE.Box3();
  const versenkbar = [
    ...tuerme.slice(0, 2).map((t, i) => ({ o: t.tower, hind: rechteckeTuerme[i] })),
    ...nebler.map(({ n }, i) => ({ o: n.group, hind: kreiseNebler[i] })),
    ...flammenTeile.map((f, i) => ({ o: f, hind: kreiseFlammen[i] })),
    ...extras.kanonen.map((k, i) => ({ o: k.teil, hind: extras.kreise[i], kanone: k })),
  ].map((v) => {
    // so tief, dass auch die Oberkante 5 cm unter dem Boden liegt (die Flammenwerfer stehen auf dem Bühnenpodest)
    kasten3.setFromObject(v.o);
    return { ...v, y0: v.o.position.y, tief: kasten3.max.y + 0.05 };
  });
  let versenkt = 0;
  /** k = 0…1: wie weit Boxen, Nebelmaschinen, Flammenwerfer und Schaumkanonen im Boden stecken (1 = ganz weg). */
  function versenke(k) {
    const ziel = Math.max(0, Math.min(1, k));
    if (ziel === versenkt) return;
    versenkt = ziel;
    for (const v of versenkbar) {
      v.o.position.y = v.y0 - ziel * v.tief;
      v.o.visible = ziel < 0.999;
      v.hind.weg = ziel > 0.6;
      if (v.kanone) v.kanone.unten = ziel > 0.2;
    }
  }

  return {
    kreise: [...kreiseNebler, ...kreiseFlammen, ...extras.kreise],
    rechtecke: [
      { x0: PULT.x - 1.7, x1: PULT.x + 1.7, z0: PULT.z - 0.56, z1: PULT.z + 0.56, umgehen: true },
      ...rechteckeTuerme,
    ],
    versenke,
    /** Prüfstand: wie weit die Bühnentechnik gerade versenkt ist und was dazugehört. */
    _versenkt: () => ({ k: versenkt, teile: versenkbar.map((v) => ({ y: v.o.position.y, tief: v.tief, sichtbar: v.o.visible, weg: !!v.hind.weg })) }),
    update,
    licht,
    effekt,
    /** Luftballons treten: Figuren auf dem Saalboden ([{ x, z, y, vx, vz }]); ballonsDa: liegen gerade welche herum? */
    // (die Ballons liegen seit Runde 48 an der Tanzfläche: die Füße in ihrer Lage — unterwegs nur wer auf ihr steht)
    ballonFuesse: (liste) => extras.fuesse(Array.isArray(liste) ? liste.filter((x) => !fxUnterwegs || aufFlaeche(x.x, x.z)).map((x) => ({ ...x, y: x.y - (aufFlaeche(x.x, x.z) ? flugHoch : 0) })) : []),
    get ballonsDa() {
      return extras.ballonsDa;
    },
    /** Das Bild der LED-Wand (Titel, DJ, Drop) — die Bildschirme auf der Dachterrasse zeigen dasselbe. */
    wandTex,
    dispose,
    /** Stand vom Server (pk:party bzw. view.party). */
    /** Liegt gerade ein YouTube-Player hinter der LED-Wand? Dann ist das Loch offen (ui/PartyMusik.jsx onWand). */
    videoWand(an) {
      videoAn = !!an;
      flugLoch.visible = videoAn && schirmAus > 0.98;
      videoLoch.visible = videoAn && !flugLoch.visible;
      wandAb = 0; // gleich neu malen
    },
    /** Die Fläche des Lochs (für die Ecken im Bild). */
    videoLoch,
    /** Loch in der Leinwand auf der Bühne: offen statt videoLoch, solange sie ganz oben steht und ein Video läuft. */
    flugLoch,
    /** Steht die Leinwand auf der Bühne ganz oben? Dann liegt das Musikvideo auf ihr. */
    /** Prüfstand: wie weit die Leinwand auf der Bühne ausgefahren ist (0…1). */
    get schirmAus() {
      return schirmAus;
    },
    get schirmOben() {
      return schirmAus > 0.98;
    },
    /** Titel und wer dran ist als Bild (der Bildschirm im Spaßraum zeigt es). */
    infoTex,
    /** Titel und wer dran ist als Laufzeile (1024 × 112) — unten im Kamerabild auf der Festwiese. */
    bandTex,
    /**
     * Kamera-Leinwand (../kamera.js): art/lage — welche Kamera gerade läuft und wo sie steht (jedes Bild neu, aus der
     * Serverzeit); bezug — die Gruppen, in deren Koordinaten lage rechnet; tafeln — die Flächen mit dem Kamerabild
     * (beim Zeichnen des Kamerabilds ausblenden); bild(textur | null) — Bild an (Flächen sichtbar) oder aus;
     * imBild(kamera) — liegt eine der Flächen im Blick der Spielkamera (sonst braucht es kein neues Bild)?
     */
    kamera: {
      get art() {
        return kamArtJetzt;
      },
      lage: kamLage,
      /** Schild „DJ-KAMERA“ / „PUBLIKUM“ / „DROHNE“ als Bild (die Festwiese zeigt es mit). */
      schild: schildKTex,
      bezug: { welt: gruppe, buehne, flaeche },
      tafeln: [kamWand, kamSchirm],
      bild(tex) {
        const an = !!tex;
        if (an) kamerabildAuf(kamMat, tex);
        if (an !== kamAn) {
          kamAn = an;
          wandAb = 0; // gleich neu malen (schwarzer Rahmen ums Feld)
        }
        kamWand.visible = an;
        kamSchirm.visible = an;
        if (an) kamSchildMalen(kamArtJetzt);
      },
      imBild(kam) {
        kamPV.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse);
        kamFrustum.setFromProjectionMatrix(kamPV);
        for (const t of [kamWand, kamSchirm]) {
          let sichtbar = true;
          for (let p = t.parent; p; p = p.parent) if (!p.visible) sichtbar = false;
          if (!sichtbar) continue;
          if (!t.geometry.boundingSphere) t.geometry.computeBoundingSphere();
          kamKugel.copy(t.geometry.boundingSphere).applyMatrix4(t.matrixWorld);
          if (kamFrustum.intersectsSphere(kamKugel)) return true;
        }
        return false;
      },
    },
    setze(neu) {
      if (neu) z = { ...VORGABE, ...neu };
    },
    /** Wie stark der Schlag gerade ist (0…1, 1 genau auf dem Schlag) — für Bildwackeln und Säulenlichter. */
    get kick() {
      return spielt ? kick : 0;
    },
    /** Die beiden Farben der laufenden Stimmung (nicht verändern). */
    farben: { a: farbeA, b: farbeB },
    /** 0…1: wie viel Feuerschein gerade im Raum liegt. */
    get feuer() {
      return feuerHell;
    },
    get stand() {
      return z;
    },
    get spielt() {
      return spielt;
    },
    get takt() {
      return takt;
    },
    /** Wucht des Schlags (Regler „Bass“ des DJs): 0 … 1,67, 1 = Vorgabe. */
    get bass() {
      return bassF();
    },
    /** 0…1: wie weit das Schwarzlicht an ist (weich) — die Szene nimmt damit die Belichtung herunter. */
    get uvAnteil() {
      return uvA;
    },
    /** Teile, die erst bei „Dach auf“ zu sehen sind (zum Vorab-Übersetzen). */
    spaeter: [gelaender, buGelaender, ...laserKaefig.spaeter, ...(nebelBank ? [nebelBank.mesh] : []), ...(faecher ? [faecher.mesh] : [])],
    /** Was durch die Bildschirme des Illusionswürfels scheinen würde (durchsichtig, reicht von außen hinein): Wer drin steht, sieht es nicht (saalSzene sichtAus). */
    wuerfelWeg: [laser, punkte, kugel, ...koepfe.map((k) => k.kegel), ...bodenNebel.map((b) => b.mesh), ...schwaden, ...stoesse.map((x) => x.s), ...(nebelBank ? [nebelBank.mesh] : []), ...(faecher ? [faecher.mesh] : [])],
    /** Die Gruppe mit der ganzen Technik (saal.js blendet für die Halle unter dem Keller alles andere aus). */
    gruppe,
    /** Prüfstand: Aussehen der Nebelbank zum Abstimmen (Werte siehe nebelLook). */
    _nebelLook: nebelLook,
    /** „Dach auf“: so hoch schwebt die Tanzfläche gerade (0 = am Boden). */
    get flugHoch() {
      return flugHoch;
    },
    /**
     * Achterbahn: Lage des Zugs (Tanzfläche + DJ-Bühne) als Matrix — bringt einen Punkt im Saal (Ruhelage der
     * Plattformen) dorthin, wo er gerade ist. Einheitsmatrix, solange nichts fährt. (nicht verändern)
     */
    zugMatrix: zugM,
    /** Die Achterbahn ist unterwegs: wer auf den Plattformen steht, wird mit zugMatrix gezeichnet. */
    get imZug() {
      return zugUnterwegs;
    },
    /** Der Teil des Zugs, der mit ihm fährt (Fahrgestell der Achterbahn hängt sich hier an). */
    zugTeile: { flaeche, buehne },
    /** Drop: Sekunden bis zum gemeinsamen Sprung (negativ: seitdem) oder null. */
    get dropIn() {
      return dropIn;
    },
    pult: { teile: [pultZiel], ort: new THREE.Vector3(PULT.x, 1.35, PULT.z) },
    knoepfe: { teile: knopfTeile },
  };
}
