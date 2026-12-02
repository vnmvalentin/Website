// scene/casino3d.js — das Casino (Runde 59, 30.11.2026; Maße und Regeln: ../casino.js). Die Halle steht auf dem
// Flachdach der Spielhalle hinter den VIP-Zimmern (x −38 … −26,6, z −14 … 3), auf Höhe der Empore; das Foyer ist das
// vordere Zimmer des Anbaus (Wände, Tür und Schild baut scene/vipRaeume.js). Darin:
//   an der Wand zum Hof   acht Automaten in einer Reihe, darüber Jackpot-Anzeige und Rundumleuchte (C2)
//   vorn in der Mitte     Roulette mit Kessel, Kugel und Croupier (C4)
//   an der linken Wand    das Glücksrad mit Birnenkranz und der Tafel „ZULETZT“, davor freistehend das Setzpult (C5)
//   an der Rückwand       die Pferderennbahn mit sechs Pferden und der Tafel darüber (C3)
//   an der rechten Wand   der Blackjack-Tisch (Dealer mit dem Rücken zur Wand, vier Hocker, auf denen man sitzt — C7)
//                         und gleich neben dem Durchgang zum Foyer der Tresor (C8, GEHEIMNIS) — dazu im ganzen Club vier
//                         kleine Messingschilder mit den Ziffern
//   im Foyer              Preisschalter: die fünf Tiere vorn auf der Theke, die Dealerin dahinter (C6)
// (Einteilung seit Runde 60, 1.12.2026 — Nutzer: „besser spacen, damit man alles besser sehen, benutzen und interagieren
// kann“; Lage und Gänge: ../casino.js ORTE und CASINO_HINDERNISSE, der Server-Test prüft mindestens 1 m zwischen ihnen.)
//
// Leistung: Was fest steht, wird je Material zu einer Form verschmolzen; die Walzen sind EINE Instanz-Form, die Beine der
// Pferde eine, die Jetons auf den Tischen eine. Die ganze Halle ist eine Gruppe (gruppe), die saalSzene.js ausblendet,
// wenn man sie nicht sehen kann. Keine neuen Lichter (deren Zahl bestimmt die Shader): alles leuchtet in der eigenen
// Farbe, Lichtflecke sind Bilder. Keine Flächen aufeinander: Verkleidungen stehen 2–4 cm vor den Wänden.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createAvatar } from "../../Worldflip/scene/avatars.js";
import { normalizeSkin } from "../../Worldflip/skins.js";
import { baueTeile } from "./partyTeile.js";
import { sauberTeile } from "../teile.js";
import { baueTier } from "./casinoTiere.js";
import { fleckTextur, schrift } from "./aussen3d.js";
import { verschmelze } from "./verschmelzen.js";
import { AUTOMATEN, BAHN, BJ_DREH, BJ_HOCKER, BJ_PLAETZE, BJ_WINKEL, RAD_PULT, bjOrt, CASINO, FARBE, HALLE_DECKE, JETON_FARBEN, KESSEL, ORTE, PFERDE, PFERDE_NAMEN, FELL, RAD_AUSZAHLUNG, RAD_FARBEN, RAD_FELDER, RANG, RUNDEN, TIERE, TRESOR, TRESOR_HINWEISE, TRIKOTS, ROTE, rennStand, rundenPhase, tresorCode } from "../casino.js";

const B = CASINO.boden;
const H = CASINO.halle;
const XL = H.x0; // Innenseite der linken Wand
const XR = -26.66; // Innenseite der Verkleidung an der rechten Wand (vor der Rückwand des Anbaus)
const ZB = H.z0;
const ZV = H.z1;
const DECKE = HALLE_DECKE;
const FOYER_HOCH = 3.02; // Decke des Foyers über dem Boden (die Zimmer des Anbaus sind 3 m hoch) — darüber der Sturz
const glatt = (p) => p * p * (3 - 2 * p);
const klemm = (p) => Math.max(0, Math.min(1, p));
/** Zeichen auf den Walzen (Stelle = Nummer vom Server; 0 = die Sieben, drei davon sind der Jackpot). */
const WALZEN_ZEICHEN = ["7", "★", "♥", "♦", "♣", "BAR"];
const AUTOMATEN_NAMEN = ["LUCKY 7", "GOLDRAUSCH", "DIAMANT", "KLEEBLATT", "BASSDROP", "KRONKORKEN", "NEONHERZ", "SUPERSTAR"];
const ZEICHEN_FARBEN = ["#ff3b3b", "#ffd23f", "#ff3f9e", "#19d3c5", "#3dff6e", "#16131a"];

/**
 * @param {{ eltern: THREE.Object3D, hinweisEltern: THREE.Object3D, groesse: number, fuss: number, low?: boolean }} o
 *   eltern: hierhin kommt die Halle (eine Gruppe); hinweisEltern: hierhin die vier Schilder im Club (sie liegen außerhalb
 *   des Casinos und dürfen nicht mit ihm ausgeblendet werden); groesse/fuss: Maßstab der Figuren (wie saalSzene.js)
 */
export function baueCasino({ eltern, hinweisEltern, groesse, fuss, low = false }) {
  const gruppe = new THREE.Group();
  gruppe.name = "casino";
  eltern.add(gruppe);
  const fest = new THREE.Group(); // wird am Ende je Material verschmolzen
  gruppe.add(fest);
  const weg = []; // Formen, Materialien, Bilder — beim Entsorgen
  const geteilt = new Map();
  const std = (farbe, mehr = {}) => {
    const key = mehr.transparent || Object.values(mehr).some((x) => x && typeof x === "object") ? null : `std|${farbe}|${JSON.stringify(mehr)}`;
    if (key && geteilt.has(key)) return geteilt.get(key);
    const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.75, ...mehr });
    weg.push(m);
    if (key) geteilt.set(key, m);
    return m;
  };
  const matt = (farbe, hell = 0.35, mehr = {}) => std(farbe, { emissive: farbe, emissiveIntensity: hell, ...mehr });
  const basis = (farbe, mehr = {}) => {
    const key = mehr.transparent || Object.values(mehr).some((x) => x && typeof x === "object") ? null : `basis|${farbe}|${JSON.stringify(mehr)}`;
    if (key && geteilt.has(key)) return geteilt.get(key);
    const m = new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false, ...mehr });
    weg.push(m);
    if (key) geteilt.set(key, m);
    return m;
  };
  const teil = (geo, m, x, y, z, e = fest) => {
    weg.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = false;
    o.receiveShadow = false;
    e.add(o);
    return o;
  };
  const kasten = (w, h, d, m, x, y, z, e) => teil(new THREE.BoxGeometry(w, h, d), m, x, y, z, e);
  const zyl = (r0, r1, h, m, x, y, z, seg = 16, e) => teil(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, e);
  const leinwand = (b, h, malen) => {
    const c = document.createElement("canvas");
    c.width = b;
    c.height = h;
    const x = c.getContext("2d");
    if (malen) malen(x, b, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    weg.push(t);
    return { c, x, t };
  };
  const zielMat = new THREE.MeshBasicMaterial({ visible: false });
  weg.push(zielMat);
  const ziel = (w, h, d, x, y, z, daten) => {
    const o = kasten(w, h, d, zielMat, x, y, z, gruppe);
    Object.assign(o.userData, daten);
    return o;
  };
  const fleckTex = fleckTextur();
  weg.push(fleckTex);
  const fleck = (x, y, z, r, farbe, staerke, e = fest) => {
    const o = teil(new THREE.CircleGeometry(r, 28), basis(farbe, { map: fleckTex, transparent: true, opacity: staerke, blending: THREE.AdditiveBlending, depthWrite: false }), x, y, z, e);
    o.rotation.x = -Math.PI / 2;
    return o;
  };
  const schilder = [];
  const tafel = (text, farbe, breite, x, y, z, ry = 0, e = fest) => {
    const s = schrift(text, farbe, breite);
    s.mesh.position.set(x, y, z);
    s.mesh.rotation.y = ry;
    e.add(s.mesh);
    schilder.push(s);
    return s;
  };

  // ══ Materialien ═══════════════════════════════════════════════════════════════════════════
  const putz = matt("#3b3946", 0.42);
  const holz = matt("#3a1d12", 0.35, { roughness: 0.5 });
  const holzHell = matt("#6b3a1e", 0.35, { roughness: 0.45 });
  const gold = std("#d9a93a", { metalness: 0.75, roughness: 0.3, emissive: "#7a5410", emissiveIntensity: 0.6 });
  const schwarz = matt("#141118", 0.3, { roughness: 0.4 });

  // Teppich: dunkles Bordeaux mit goldenem Rautengitter und kleinen türkisen Sternen — der klassische Casino-Teppich
  const teppich = leinwand(256, 256, (x, b, h) => {
    x.fillStyle = "#3a0a16";
    x.fillRect(0, 0, b, h);
    x.strokeStyle = "#b9862c";
    x.lineWidth = 5;
    for (let i = -2; i < 4; i += 1) {
      x.beginPath();
      x.moveTo(i * 128, 0);
      x.lineTo(i * 128 + 256, 256);
      x.moveTo(i * 128 + 256, 0);
      x.lineTo(i * 128, 256);
      x.stroke();
    }
    x.fillStyle = "#1c8f87";
    for (const [cx, cy] of [[128, 0], [0, 128], [256, 128], [128, 256], [0, 0], [256, 0], [0, 256], [256, 256]]) {
      x.beginPath();
      for (let k = 0; k < 8; k += 1) {
        const w = (k / 8) * Math.PI * 2;
        const r = k % 2 ? 7 : 18;
        x.lineTo(cx + Math.cos(w) * r, cy + Math.sin(w) * r);
      }
      x.fill();
    }
    x.fillStyle = "#7a1a2c";
    for (const [cx, cy] of [[128, 128], [64, 64], [192, 64], [64, 192], [192, 192]]) {
      x.beginPath();
      x.arc(cx, cy, 6, 0, Math.PI * 2);
      x.fill();
    }
  });
  teppich.t.wrapS = teppich.t.wrapT = THREE.RepeatWrapping;
  // Stoff an den Wänden: dunkelrotes Damast-Muster
  const damast = leinwand(128, 128, (x) => {
    x.fillStyle = "#4a0f1c";
    x.fillRect(0, 0, 128, 128);
    x.fillStyle = "#5c1524";
    for (const [cx, cy] of [[64, 64], [0, 0], [128, 0], [0, 128], [128, 128]]) {
      x.beginPath();
      x.ellipse(cx, cy, 20, 34, 0, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(cx, cy, 34, 12, 0, 0, Math.PI * 2);
      x.fill();
    }
  });
  damast.t.wrapS = damast.t.wrapT = THREE.RepeatWrapping;
  damast.t.repeat.set(10, 3);

  // ══ Hülle: Boden, Wände, Decke ════════════════════════════════════════════════════════════
  const hb = XR - XL;
  const ht = ZV - ZB;
  const hmx = (XL + XR) / 2;
  const hmz = (ZB + ZV) / 2;
  teppich.t.repeat.set(hb / 1.6, ht / 1.6);
  // Boden: liegt auf dem Dach der Spielhalle (Oberkante 3,75) und stößt rechts an den Boden des Foyers (x −26,3)
  // (4 mm vor der Innenfläche der Anbau-Rückwand: genau bei −26,3 lag die Stirn des Teppichs in ihrer Ebene)
  kasten(-26.304 - XL, 0.04, ht, std("#ffffff", { map: teppich.t, emissive: "#ffffff", emissiveMap: teppich.t, emissiveIntensity: 0.28, roughness: 0.95 }), (XL - 26.304) / 2, B - 0.02, hmz);
  // Außenwände (Putz wie der Anbau), oben 1 cm im Dach
  const wy0 = 3.76;
  const wh = DECKE + 0.01 - wy0;
  kasten(0.2, wh, ht + 0.4, putz, XL - 0.1, wy0 + wh / 2, hmz); // links
  kasten(hb + 0.2, wh, 0.2, putz, hmx - 0.1, wy0 + wh / 2, ZB - 0.1); // hinten
  kasten(-26.3 - XL + 0.2, wh, 0.2, putz, (XL - 0.2 - 26.3) / 2, wy0 + wh / 2, ZV + 0.1); // vorn (zum Hof)
  // rechts: über dem Dach des Anbaus (Oberkante 7,02) eine eigene Wand; darunter die Rückwand des Anbaus
  kasten(0.08, DECKE + 0.01 - 7.03, ht + 0.4, putz, -26.58, (7.03 + DECKE + 0.01) / 2, hmz);
  // Dach: Platte über allem, 2 cm über die Wände hinaus
  kasten(-26.52 - (XL - 0.25), 0.22, ht + 0.45, matt("#1a1820", 0.3), (XL - 0.25 - 26.52) / 2, DECKE + 0.11, hmz); // (auch rechts 2 cm über die Wand hinaus)
  // Verkleidung innen: unten dunkles Holz (bis 1,1 m), darüber roter Stoff, dazwischen und oben goldene Leisten,
  // senkrechte goldene Lisenen. Rechts neben dem Foyer bleibt die Öffnung (z −1,2 … 2,85) frei; darüber ein Sturz.
  const wand = (ax, az, bx, bz, nx, nz, unten = B, oben = DECKE) => {
    const lang = Math.hypot(bx - ax, bz - az);
    const quer = Math.abs(bx - ax) < 1e-6; // läuft längs z
    const mx = (ax + bx) / 2 + nx * 0.02;
    const mz = (az + bz) / 2 + nz * 0.02;
    const stueck = (h, y, m, dicke = 0.03, vor = 0) => kasten(quer ? dicke : lang, h, quer ? lang : dicke, m, mx + nx * vor, y, mz + nz * vor);
    if (unten < B + 1.1) {
      stueck(B + 1.1 - unten, (unten + B + 1.1) / 2, holz);
      stueck(0.05, B + 1.12, gold, 0.03, 0.02);
    }
    const s0 = Math.max(unten, B + 1.15);
    stueck(oben - s0, (s0 + oben) / 2, std("#ffffff", { map: damast.t, emissive: "#ffffff", emissiveMap: damast.t, emissiveIntensity: 0.3, roughness: 0.9 }));
    stueck(0.06, oben - 0.2, gold, 0.03, 0.02);
    // Lisenen alle gut 2,4 m (vor dem Stoff)
    const n = Math.max(1, Math.round(lang / 2.4));
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      const px = ax + (bx - ax) * t + nx * 0.045;
      const pz = az + (bz - az) * t + nz * 0.045;
      kasten(quer ? 0.03 : 0.12, oben - s0 - 0.3, quer ? 0.12 : 0.03, gold, px, (s0 + oben - 0.3) / 2, pz);
    }
  };
  const TEX = damast.t;
  TEX.repeat.set(8, 2);
  wand(XL, ZB + 0.05, XL, ZV - 0.05, 1, 0); // links
  wand(XL + 0.05, ZB, XR - 0.05, ZB, 0, 1); // hinten
  wand(XL + 0.05, ZV, -26.36, ZV, 0, -1); // vorn (bis in das Foyer hinein endet sie an der Öffnung)
  wand(XR, ZB + 0.05, XR, CASINO.foyer.z0 - 0.02, -1, 0); // rechts bis zur Öffnung
  wand(XR, CASINO.foyer.z0 - 0.02, XR, ZV - 0.05, -1, 0, B + FOYER_HOCH, DECKE); // Sturz über der Öffnung
  // Decke: dunkel mit goldenem Kassettengitter (Leisten 1 cm unter der Decke)
  // (Oberseite 5 mm unter den Oberkanten der Wandverkleidung, Unterseite wie zuvor)
  kasten(hb, 0.015, ht, matt("#1c1216", 0.25), hmx, DECKE - 0.0125, hmz);
  for (let x = XL + 1.4; x < XR - 0.5; x += 2.8) kasten(0.05, 0.04, ht - 0.2, gold, x, DECKE - 0.04, hmz);
  for (let z = ZB + 1.4; z < ZV - 0.5; z += 2.8) kasten(hb - 0.2, 0.039, 0.05, gold, hmx, DECKE - 0.041, z);
  // Kronleuchter: drei über der Mittellinie (goldener Reif, darunter hängende Kristalle — sie leuchten selbst)
  const kristallM = basis("#fff4d8");
  for (const kz of [-9.6, -4.4, 0.6]) {
    const kx = -32.3;
    const reif = teil(new THREE.TorusGeometry(0.55, 0.04, 8, 32), gold, kx, DECKE - 0.75, kz);
    reif.rotation.x = Math.PI / 2;
    zyl(0.02, 0.02, 0.7, gold, kx, DECKE - 0.37, kz, 6);
    for (let i = 0; i < 12; i += 1) {
      const w = (i / 12) * Math.PI * 2;
      const k = teil(new THREE.OctahedronGeometry(0.07, 0), kristallM, kx + Math.cos(w) * 0.55, DECKE - 0.86 - (i % 2) * 0.06, kz + Math.sin(w) * 0.55);
      k.scale.y = 1.8;
    }
    teil(new THREE.OctahedronGeometry(0.14, 0), kristallM, kx, DECKE - 1.0, kz).scale.y = 1.6;
    fleck(kx, B + 0.016, kz, 2.6, "#ffcf8f", 0.14);
  }
  // Schriftzug innen über der Öffnung zum Foyer und außen an der Wand zum Hof (vom Pool aus zu sehen)
  // (8 cm vor der Verkleidung: deren Lisenen stehen 6 cm vor)
  tafel("CASINO", "#ffd23f", 3.2, XR - 0.08, B + 3.55, 0.82, -Math.PI / 2);
  tafel("CASINO", "#ffd23f", 6.0, -32.2, B + 2.75, ZV + 0.215, 0);
  // Glühbirnen rund um den Schriftzug draußen (wie an einem alten Casino) — leuchten selbst
  const birneM = basis("#ffe39a");
  for (let i = 0; i < 26; i += 1) {
    const t = i / 26;
    const umfang = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    const px = -35.6 + umfang * 6.8;
    const py = t < 0.5 ? B + 3.45 : B + 2.05;
    teil(new THREE.SphereGeometry(0.06, 8, 6), birneM, px, py, ZV + 0.235); // (halb in der Wand: sie sitzen in ihr)
  }

  // ══ C2 Automaten ══════════════════════════════════════════════════════════════════════════
  const streifen = leinwand(768, 128, (x) => {
    x.fillStyle = "#f4f1e8";
    x.fillRect(0, 0, 768, 128);
    x.textAlign = "center";
    x.textBaseline = "middle";
    WALZEN_ZEICHEN.forEach((z, i) => {
      x.save();
      x.translate(i * 128 + 64, 64);
      // (die Walze dreht um x und zeigt nach −z: Bild-x läuft am Umfang nach unten, Bild-y nach links — gegen den
      // Uhrzeigersinn gedreht steht das Zeichen aufrecht)
      x.rotate(-Math.PI / 2);
      x.fillStyle = "#16131a";
      x.fillRect(-64, 60, 128, 4);
      x.fillStyle = ZEICHEN_FARBEN[i];
      x.font = `900 ${z.length > 1 ? 44 : 84}px Rubik, "Arial Black", sans-serif`;
      x.fillText(z, 0, 4, 120);
      x.restore();
    });
  });
  const walzeG = new THREE.CylinderGeometry(0.17, 0.17, 0.2, 28, 1, true).rotateZ(Math.PI / 2);
  weg.push(walzeG);
  const A = AUTOMATEN;
  const walzen = new THREE.InstancedMesh(walzeG, basis("#ffffff", { map: streifen.t }), A.orte.length * 3);
  walzen.frustumCulled = false;
  gruppe.add(walzen);
  const lampenG = new THREE.BoxGeometry(0.74, 0.06, 0.03);
  weg.push(lampenG);
  const lampen = new THREE.InstancedMesh(lampenG, basis("#ffffff"), A.orte.length);
  lampen.frustumCulled = false;
  // (Farben je Instanz von Anfang an: legt man sie erst nach dem ersten Bild an, kennt der Shader sie nicht — alles grau)
  lampen.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(A.orte.length * 3).fill(0.2), 3);
  gruppe.add(lampen);
  const gehaeuseFarben = ["#7a1020", "#123a7a", "#5a1a7a", "#7a5410"];
  const automaten = [];
  const zieleAutomaten = [];
  const zz = 2.38; // Mitte der Gehäuse in z (Rückseite 2 cm vor der Verkleidung)
  A.orte.forEach((o, nr) => {
    const m = std(gehaeuseFarben[nr % 4], { roughness: 0.4, metalness: 0.3, emissive: gehaeuseFarben[nr % 4], emissiveIntensity: 0.45 });
    const x = o.x;
    kasten(0.86, 1.0, 0.8, m, x, B + 0.5, zz); // Sockel
    for (const s of [-1, 1]) kasten(0.06, 0.5, 0.6, m, x + s * 0.4, B + 1.25, zz - 0.02); // Wangen am Fenster
    kasten(0.74, 0.5, 0.08, schwarz, x, B + 1.25, zz + 0.3); // Rückwand hinter den Walzen
    kasten(0.86, 0.5, 0.8, m, x, B + 1.75, zz); // Aufsatz
    // Leuchtschild vorn mit dem Namen der Maschine
    const name = leinwand(256, 112, (c) => {
      c.fillStyle = "#ffd23f";
      c.fillRect(0, 0, 256, 112);
      c.strokeStyle = "#7a1020";
      c.lineWidth = 6;
      c.strokeRect(6, 6, 244, 100);
      c.fillStyle = "#7a1020";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = '900 40px Rubik, "Arial Black", sans-serif';
      c.fillText(AUTOMATEN_NAMEN[nr % AUTOMATEN_NAMEN.length], 128, 60, 232);
    });
    const schildV = teil(new THREE.PlaneGeometry(0.7, 0.3), basis("#ffffff", { map: name.t }), x, B + 1.78, zz - 0.405, gruppe);
    schildV.rotation.y = Math.PI;
    const pult = kasten(0.8, 0.05, 0.3, gold, x, B + 0.98, zz - 0.46);
    pult.rotation.x = 0.35;
    kasten(0.36, 0.08, 0.12, schwarz, x, B + 0.36, zz - 0.42); // Schale für die Münzen
    // Hebel rechts (vom Spieler aus — er schaut nach +z, rechts ist −x)
    zyl(0.025, 0.025, 0.55, gold, x - 0.5, B + 1.3, zz - 0.1, 8);
    teil(new THREE.SphereGeometry(0.07, 10, 8), basis("#ff3b3b"), x - 0.5, B + 1.6, zz - 0.1);
    // (im Ruhezustand zeigt jede Maschine etwas anderes — sonst stünden überall drei Siebener)
    const ws = [0.25, 0, -0.25].map((dx, i) => ({ i: nr * 3 + i, x: x + dx, y: B + 1.25, z: zz - 0.16, ziel: (nr * 2 + i * 5 + 1) % WALZEN_ZEICHEN.length, stopp: -1 }));
    automaten.push({ walzen: ws, gewinnAb: 0, gewinnBis: 0, gross: false, x });
    zieleAutomaten.push(ziel(0.9, 2.0, 1.0, x, B + 1.0, zz - 0.15, { automat: nr }));
  });
  kasten(-28.95 - -37.35, 0.012, 1.2, matt("#4a3a10", 0.4, { roughness: 1 }), (-37.35 - 28.95) / 2, B + 0.006, 1.25); // Läufer davor
  // Jackpot-Anzeige über der Reihe (Zahl ändert sich: eigenes Bild) und Rundumleuchte darauf
  const jpMitteX = (A.orte[0].x + A.orte[A.orte.length - 1].x) / 2;
  tafel("JACKPOT", "#ffd23f", 3.0, jpMitteX - 2.2, B + 2.95, ZV - 0.08, Math.PI);
  const jpBild = leinwand(512, 128);
  const jpTafel = teil(new THREE.PlaneGeometry(2.4, 0.6), basis("#ffffff", { map: jpBild.t }), jpMitteX + 1.4, B + 2.95, ZV - 0.085, gruppe);
  jpTafel.rotation.y = Math.PI;
  kasten(2.55, 0.75, 0.02, schwarz, jpMitteX + 1.4, B + 2.95, ZV - 0.065);
  let jpZahl = -1;
  const jpMalen = (n) => {
    if (n === jpZahl) return;
    jpZahl = n;
    const x = jpBild.x;
    x.fillStyle = "#0d0b10";
    x.fillRect(0, 0, 512, 128);
    x.fillStyle = "#ff3b3b";
    x.font = '900 96px "Courier New", monospace';
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(String(n).padStart(5, " "), 256, 68, 490);
    jpBild.t.needsUpdate = true;
  };
  jpMalen(A.jackpotStart);
  // Rundumleuchte: Kuppel, darin zwei Lichtkegel, die sich beim Jackpot drehen
  const leuchte = new THREE.Group();
  leuchte.position.set(jpMitteX, B + 3.55, ZV - 0.35);
  gruppe.add(leuchte);
  zyl(0.2, 0.22, 0.1, schwarz, jpMitteX, B + 3.35, ZV - 0.35, 16);
  kasten(0.1, 0.35, 0.36, schwarz, jpMitteX, B + 3.25, ZV - 0.2); // Halter an der Wand
  const kuppelM = new THREE.MeshBasicMaterial({ color: "#5a0a0a", transparent: true, opacity: 0.85, toneMapped: false });
  weg.push(kuppelM);
  const kuppel = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), kuppelM);
  weg.push(kuppel.geometry);
  kuppel.position.set(0, -0.15, 0);
  leuchte.add(kuppel);
  const strahlM = new THREE.MeshBasicMaterial({ color: "#ff3020", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  weg.push(strahlM);
  // (schmal und kurz: die Leuchte dreht sich nah an der Wand — ein breiter Kegel fegte als rote Wand durchs ganze Bild)
  const strahlG = new THREE.ConeGeometry(0.22, 1.6, 16, 1, true).translate(0, 0.8, 0).rotateZ(Math.PI / 2);
  weg.push(strahlG);
  for (const s of [0, Math.PI]) {
    const st = new THREE.Mesh(strahlG, strahlM);
    st.rotation.y = s;
    st.position.y = -0.1;
    leuchte.add(st);
  }
  let jackpotBis = 0;
  let jackpotNr = -1; // welcher Automat
  // goldene Lichtleisten an den Wänden (unten über der Holzverkleidung): blinken beim Jackpot
  const leisteM = new THREE.MeshBasicMaterial({ color: "#ffd23f", toneMapped: false });
  weg.push(leisteM);
  const leisteG = [];
  for (const [ax, az, bx, bz, nx, nz] of [[XL, ZB, XL, ZV, 1, 0], [XL, ZB, XR, ZB, 0, 1], [XL, ZV, -26.4, ZV, 0, -1]]) {
    const lang = Math.hypot(bx - ax, bz - az) - 0.3;
    const quer = ax === bx;
    const l = new THREE.Mesh(new THREE.BoxGeometry(quer ? 0.02 : lang, 0.03, quer ? lang : 0.02), leisteM);
    weg.push(l.geometry);
    l.position.set((ax + bx) / 2 + nx * 0.07, B + 1.2, (az + bz) / 2 + nz * 0.07);
    gruppe.add(l);
    leisteG.push(l);
  }

  // ══ C4 Roulette ═══════════════════════════════════════════════════════════════════════════
  const R = ORTE.roulette;
  const RT = { x0: R.x - 1.7, x1: R.x + 1.7, z0: R.z - 0.8, z1: R.z + 0.8, y: B + 0.9 };
  const kesselX = RT.x0 + 0.62;
  kasten(3.0, 0.82, 1.2, holz, R.x, B + 0.41, R.z); // Unterbau
  kasten(3.4, 0.08, 1.6, holzHell, R.x, RT.y - 0.04, R.z); // Platte mit Rand
  // Tuch mit dem Tableau (3,2 × 1,4 m): links der Platz für den Kessel, dann 0, die Zahlen, Dutzende, einfache Chancen
  const tuchB = 3.2;
  const tuchT = 1.4;
  const T0 = { x: RT.x0 + 0.1, z: RT.z0 + 0.1 }; // Bildecke oben links (fern, Seite des Kessels)
  const tuchPx = (cx, cy) => ({ x: T0.x + (cx / 1024) * tuchB, z: T0.z + (cy / 448) * tuchT });
  const AUSSEN = ["1-18", "gerade", "rot", "schwarz", "ungerade", "19-36"];
  /** Mitte eines Felds auf dem Tuch (Bildpunkte). */
  const feldPx = (feld) => {
    if (feld === "z0") return { cx: 392, cy: 168 };
    if (feld[0] === "z") {
      const n = Number(feld.slice(1));
      const col = Math.ceil(n / 3) - 1;
      const row = 2 - ((n - 1) % 3);
      return { cx: 416 + col * 48 + 24, cy: 24 + row * 96 + 48 };
    }
    if (feld[0] === "d") return { cx: 416 + (Number(feld[1]) - 1) * 192 + 96, cy: 336 };
    const i = AUSSEN.indexOf(feld);
    return { cx: 416 + i * 96 + 48, cy: 392 };
  };
  const tableau = leinwand(1024, 448, (x) => {
    x.fillStyle = "#0f5a35";
    x.fillRect(0, 0, 1024, 448);
    x.fillStyle = "#0b4a2b";
    x.beginPath();
    x.arc(168, 224, 190, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = "#f2e9d0";
    x.lineWidth = 3;
    x.fillStyle = "#f2e9d0";
    x.textAlign = "center";
    x.textBaseline = "middle";
    const zelle = (x0, y0, w, h, text, farbe = null, schrift = 26) => {
      x.strokeRect(x0, y0, w, h);
      if (farbe) {
        x.fillStyle = farbe;
        x.beginPath();
        x.ellipse(x0 + w / 2, y0 + h / 2, w * 0.34, h * 0.22, 0, 0, Math.PI * 2);
        x.fill();
      }
      x.fillStyle = "#f2e9d0";
      x.font = `700 ${schrift}px Rubik, Arial, sans-serif`;
      x.save();
      x.translate(x0 + w / 2, y0 + h / 2);
      if (h > w * 1.4 && text.length <= 2) x.rotate(0);
      x.fillText(text, 0, 2, w - 6);
      x.restore();
    };
    // 0
    x.fillStyle = "#1f8a3f";
    x.fillRect(368, 24, 48, 288);
    zelle(368, 24, 48, 288, "0");
    for (let n = 1; n <= 36; n += 1) {
      const col = Math.ceil(n / 3) - 1;
      const row = 2 - ((n - 1) % 3);
      zelle(416 + col * 48, 24 + row * 96, 48, 96, String(n), ROTE.has(n) ? "#c8202a" : "#16131a", 24);
    }
    ["1. 12", "2. 12", "3. 12"].forEach((t, i) => zelle(416 + i * 192, 312, 192, 48, t));
    ["1–18", "GERADE", "", "", "UNGER.", "19–36"].forEach((t, i) => zelle(416 + i * 96, 360, 96, 64, t, null, 20));
    // Rot und Schwarz als Rauten
    for (const [i, farbe] of [[2, "#c8202a"], [3, "#16131a"]]) {
      const cx = 416 + i * 96 + 48;
      x.fillStyle = farbe;
      x.beginPath();
      x.moveTo(cx - 30, 392);
      x.lineTo(cx, 374);
      x.lineTo(cx + 30, 392);
      x.lineTo(cx, 410);
      x.closePath();
      x.fill();
    }
  });
  const tuch = teil(new THREE.PlaneGeometry(tuchB, tuchT), std("#ffffff", { map: tableau.t, emissive: "#ffffff", emissiveMap: tableau.t, emissiveIntensity: 0.32, roughness: 0.95 }), T0.x + tuchB / 2, RT.y + 0.008, T0.z + tuchT / 2);
  tuch.rotation.x = -Math.PI / 2;
  // Kessel: Holzschüssel (fest), darin die Scheibe mit den Fächern (dreht) und der goldene Kreisel in der Mitte
  // (die Schüssel ist nur Wand — innen liegt die Scheibe; ein dunkler Ring füllt den Spalt zwischen Scheibe und Wand)
  teil(new THREE.CylinderGeometry(0.62, 0.56, 0.18, 40, 1, true), std("#6b3a1e", { emissive: "#6b3a1e", emissiveIntensity: 0.35, roughness: 0.45, side: THREE.DoubleSide }), kesselX, RT.y + 0.09, R.z);
  teil(new THREE.RingGeometry(0.49, 0.6, 40), matt("#2a1a10", 0.3), kesselX, RT.y + 0.095, R.z).rotation.x = -Math.PI / 2;
  teil(new THREE.TorusGeometry(0.6, 0.03, 8, 48), gold, kesselX, RT.y + 0.18, R.z).rotation.x = Math.PI / 2;
  const faecher = leinwand(512, 512, (x) => {
    x.fillStyle = "#2a1a10";
    x.fillRect(0, 0, 512, 512);
    const n = KESSEL.length;
    for (let i = 0; i < n; i += 1) {
      const z = KESSEL[i];
      const w0 = ((i - 0.5) / n) * Math.PI * 2;
      const w1 = ((i + 0.5) / n) * Math.PI * 2;
      x.fillStyle = z === 0 ? "#1f8a3f" : ROTE.has(z) ? "#c8202a" : "#16131a";
      x.beginPath();
      x.moveTo(256 + Math.cos(w0) * 150, 256 + Math.sin(w0) * 150);
      x.arc(256, 256, 252, w0, w1);
      x.lineTo(256 + Math.cos(w1) * 150, 256 + Math.sin(w1) * 150);
      x.arc(256, 256, 150, w1, w0, true);
      x.fill();
      x.strokeStyle = "#d9a93a";
      x.lineWidth = 2;
      x.stroke();
      x.save();
      x.translate(256 + Math.cos((i / n) * Math.PI * 2) * 222, 256 + Math.sin((i / n) * Math.PI * 2) * 222);
      x.rotate((i / n) * Math.PI * 2 + Math.PI / 2);
      x.fillStyle = "#f2e9d0";
      x.font = "700 22px Rubik, Arial, sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(String(z), 0, 0);
      x.restore();
    }
    x.fillStyle = "#8a6420";
    x.beginPath();
    x.arc(256, 256, 150, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = "#d9a93a";
    for (let i = 0; i < 8; i += 1) {
      x.beginPath();
      x.moveTo(256, 256);
      x.lineTo(256 + Math.cos((i / 8) * Math.PI * 2) * 150, 256 + Math.sin((i / 8) * Math.PI * 2) * 150);
      x.stroke();
    }
  });
  const scheibe = new THREE.Group();
  scheibe.position.set(kesselX, RT.y + 0.12, R.z);
  gruppe.add(scheibe);
  const scheibeG = new THREE.CylinderGeometry(0.5, 0.5, 0.04, 48);
  weg.push(scheibeG);
  scheibe.add(new THREE.Mesh(scheibeG, [std("#2a1a10"), std("#ffffff", { map: faecher.t, emissive: "#ffffff", emissiveMap: faecher.t, emissiveIntensity: 0.35, roughness: 0.4 }), std("#2a1a10")]));
  const kreiselG = new THREE.ConeGeometry(0.07, 0.16, 12).translate(0, 0.1, 0);
  weg.push(kreiselG);
  scheibe.add(new THREE.Mesh(kreiselG, gold));
  const kugel = teil(new THREE.SphereGeometry(0.022, 12, 8), basis("#f8f6f0"), kesselX, RT.y + 0.16, R.z, gruppe);
  // Winkel eines Fachs auf der Scheibe: das Bild ist so gemalt, dass Fach i im Bild bei Winkel i·2π/37 liegt — auf der
  // Kappe des Zylinders landet es bei −i·2π/37 (von +z nach +x gemessen; die Kappe spiegelt die y-Richtung des Bilds)
  const fachWinkel = (zahl) => -(KESSEL.indexOf(zahl) / KESSEL.length) * Math.PI * 2;
  const scheibeWinkel = (tSek) => (tSek * 0.5) % (Math.PI * 2);
  // Croupier am Kessel, schaut über den Tisch zu den Gästen (+z)
  const npcs = [];
  const npc = (id, skin, teile, x, z, r) => {
    const av = createAvatar(id, normalizeSkin(skin, id));
    av.group.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material) || !o.material?.emissive) return;
      o.material = o.material.clone();
      o.material.emissive.copy(o.material.color);
      o.material.emissiveIntensity = 0.3;
      weg.push(o.material);
    });
    const holder = new THREE.Group();
    holder.scale.setScalar(groesse);
    holder.add(av.group);
    av.group.position.y = -fuss / groesse;
    holder.position.set(x, B + fuss, z);
    holder.rotation.y = r;
    gruppe.add(holder);
    const t = baueTeile(av, { ...sauberTeile(null), ...teile }, id, {});
    const n = { av, holder, teile: t, x, z, r, r0: r };
    npcs.push(n);
    return n;
  };
  npc(9301, { c: 0, h: 0, f: 1, m: 0, o: 0, a: 0 }, { oberteil: 7, haare: 8, haarfarbe: 3 }, kesselX, R.z - 1.25, 0);

  // Jetons auf den Tischen: EINE Instanz-Form für alle Stapel (Roulette, Glücksrad, Pferde, Blackjack)
  const JETON_MAX = 260;
  const jetonG = new THREE.CylinderGeometry(0.035, 0.035, 0.012, 14);
  weg.push(jetonG);
  // (ohne Licht: im dunklen Saal machte das weiße Eigenleuchten jeden Jeton grau — so hat er genau seine Farbe)
  const jetons = new THREE.InstancedMesh(jetonG, basis("#ffffff"), JETON_MAX);
  jetons.frustumCulled = false;
  jetons.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(JETON_MAX * 3).fill(1), 3);
  jetons.count = 0;
  gruppe.add(jetons);
  const jM = new THREE.Matrix4();
  const jFarbe = new THREE.Color();
  /** Stapel aus `menge` Jetons bei (x, y, z): von den großen zu den kleinen Stufen, höchstens 12 hoch. */
  const stapel = (x, y, z, menge, liste) => {
    let rest = Math.max(0, Math.floor(menge));
    let h = 0;
    for (const st of [100, 25, 10, 5, 1]) {
      while (rest >= st && h < 12) {
        liste.push({ x, y: y + 0.006 + h * 0.0125, z, farbe: JETON_FARBEN[st] });
        rest -= st;
        h += 1;
      }
    }
  };

  // ══ C5 Glücksrad ══════════════════════════════════════════════════════════════════════════
  // (Runde 60, Nutzer 1.12.2026: „Glücksrad maybe auch verbessern“ — bis dahin stand der Setztisch direkt unter dem Rad
  // und verdeckte es von vorn. Jetzt hängt das Rad größer und auf Augenhöhe an der Wand, das Setzpult steht frei davor
  // (man steht dahinter und schaut darüber aufs Rad), rund ums Rad läuft ein Kranz aus Glühbirnen, und daneben zeigt
  // eine Tafel, was zuletzt kam.)
  const RD = ORTE.rad;
  const RAD = { x: XL + 0.35, y: B + 2.2, z: RD.z, r: 1.7 };
  const radScheibe = leinwand(1024, 1024, (x) => {
    const n = RAD_FELDER.length;
    const c = 512;
    for (let i = 0; i < n; i += 1) {
      const mitte = -Math.PI / 2 + (i / n) * Math.PI * 2;
      const w0 = mitte - Math.PI / n;
      const w1 = mitte + Math.PI / n;
      x.fillStyle = RAD_FARBEN[RAD_FELDER[i]];
      x.beginPath();
      x.moveTo(c, c);
      x.arc(c, c, 500, w0, w1);
      x.closePath();
      x.fill();
      x.strokeStyle = "#d9a93a";
      x.lineWidth = 6;
      x.stroke();
      x.save();
      x.translate(c + Math.cos(mitte) * 380, c + Math.sin(mitte) * 380);
      x.rotate(mitte + Math.PI / 2);
      x.fillStyle = RAD_FELDER[i] === "1" ? "#2a1a10" : "#ffffff";
      x.font = `900 ${RAD_FELDER[i].length > 1 ? 78 : 96}px Rubik, "Arial Black", sans-serif`;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(RAD_FELDER[i], 0, 0);
      x.restore();
    }
    x.fillStyle = "#2a1a10";
    x.beginPath();
    x.arc(c, c, 120, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#d9a93a";
    x.beginPath();
    x.arc(c, c, 100, 0, Math.PI * 2);
    x.fill();
  });
  const radDreh = new THREE.Group();
  radDreh.position.set(RAD.x, RAD.y, RAD.z);
  gruppe.add(radDreh);
  const radG = new THREE.CircleGeometry(RAD.r, 72).rotateY(Math.PI / 2);
  weg.push(radG);
  radDreh.add(new THREE.Mesh(radG, std("#ffffff", { map: radScheibe.t, emissive: "#ffffff", emissiveMap: radScheibe.t, emissiveIntensity: 0.42, roughness: 0.6 })));
  // Stifte am Rand zwischen den Feldern (eine Instanz-Form, dreht mit)
  const stiftG = new THREE.CylinderGeometry(0.018, 0.018, 0.08, 6).rotateZ(Math.PI / 2);
  weg.push(stiftG);
  const stifte = new THREE.InstancedMesh(stiftG, gold, RAD_FELDER.length);
  for (let i = 0; i < RAD_FELDER.length; i += 1) {
    const phi = Math.PI / 2 - ((i + 0.5) / RAD_FELDER.length) * Math.PI * 2;
    jM.makeTranslation(0.05, Math.sin(phi) * (RAD.r - 0.04), -Math.cos(phi) * (RAD.r - 0.04));
    stifte.setMatrixAt(i, jM);
  }
  radDreh.add(stifte);
  // Ring, Achse, Gehäuse hinten (fest)
  teil(new THREE.TorusGeometry(RAD.r + 0.06, 0.06, 10, 72), gold, RAD.x, RAD.y, RAD.z).rotation.y = Math.PI / 2;
  zyl(RAD.r + 0.3, RAD.r + 0.3, 0.22, holz, XL + 0.17, RAD.y, RAD.z, 48).rotation.z = Math.PI / 2;
  zyl(0.12, 0.12, 0.2, gold, RAD.x + 0.06, RAD.y, RAD.z, 16).rotation.z = Math.PI / 2;
  // Kranz aus Glühbirnen auf dem Gehäuse rund ums Rad (stehen fest, eine Instanz-Form; Lauflicht in update)
  const BIRNEN = 32;
  const radBirneG = new THREE.SphereGeometry(0.05, 8, 6);
  weg.push(radBirneG);
  const radBirnen = new THREE.InstancedMesh(radBirneG, basis("#ffffff"), BIRNEN);
  radBirnen.frustumCulled = false;
  radBirnen.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BIRNEN * 3).fill(0.6), 3);
  for (let i = 0; i < BIRNEN; i += 1) {
    const phi = ((i + 0.5) / BIRNEN) * Math.PI * 2; // (versetzt: oben in der Mitte sitzt der Halter der Zunge)
    // (halb im Gehäuse: sie sitzen in ihm wie in einer Fassung)
    jM.makeTranslation(XL + 0.285, RAD.y + Math.cos(phi) * (RAD.r + 0.2), RAD.z + Math.sin(phi) * (RAD.r + 0.2));
    radBirnen.setMatrixAt(i, jM);
  }
  gruppe.add(radBirnen);
  const birneAus = new THREE.Color("#4a3a12");
  const birneAn = new THREE.Color("#ffe39a");
  const birneFarbe = new THREE.Color();
  // Zeiger oben mit Lederzunge (wippt, wenn die Stifte vorbeilaufen)
  const zeiger = new THREE.Group();
  zeiger.position.set(RAD.x + 0.08, RAD.y + RAD.r + 0.16, RAD.z);
  gruppe.add(zeiger);
  const zungeG = new THREE.BoxGeometry(0.03, 0.26, 0.08).translate(0, -0.13, 0);
  weg.push(zungeG);
  zeiger.add(new THREE.Mesh(zungeG, matt("#6b1a10", 0.4)));
  // (der Halter der Zunge sitzt vor dem Gehäuse und über dem Kranz der Birnen)
  kasten(0.195, 0.12, 0.2, gold, XL + 0.3825, RAD.y + RAD.r + 0.21, RAD.z);
  // Schriftzug und die Tafel „ZULETZT“ an der Wand neben dem Rad (zur Hallenmitte hin; 8 cm vor der Verkleidung)
  const RAD_TAFEL_Z = RAD.z + RAD.r + 2.05;
  tafel("GLÜCKSRAD", "#ffd23f", 2.4, XL + 0.08, B + 3.45, RAD_TAFEL_Z, Math.PI / 2);
  const verlaufBild = leinwand(512, 192);
  const verlaufTafel = teil(new THREE.PlaneGeometry(2.0, 0.75), basis("#ffffff", { map: verlaufBild.t }), XL + 0.09, B + 2.5, RAD_TAFEL_Z, gruppe);
  verlaufTafel.rotation.y = Math.PI / 2;
  kasten(0.02, 0.87, 2.12, schwarz, XL + 0.075, B + 2.5, RAD_TAFEL_Z);
  const radVerlauf = []; // die letzten Felder (Stellen auf dem Rad), neueste zuerst
  let verlaufText = null;
  const verlaufMalen = () => {
    const text = radVerlauf.join(",");
    if (text === verlaufText) return;
    verlaufText = text;
    const x = verlaufBild.x;
    x.fillStyle = "#0d0b10";
    x.fillRect(0, 0, 512, 192);
    x.fillStyle = "#ffd23f";
    x.font = '900 34px Rubik, "Arial Black", sans-serif';
    x.textAlign = "left";
    x.textBaseline = "middle";
    x.fillText("ZULETZT", 24, 36);
    x.textAlign = "center";
    if (!radVerlauf.length) {
      x.fillStyle = "#8a8590";
      x.font = "700 30px Rubik, Arial, sans-serif";
      x.fillText("gleich dreht es sich", 256, 120);
    }
    radVerlauf.forEach((stelle, i) => {
      const f = RAD_FELDER[stelle];
      const cx = 52 + i * 81;
      const gross = i === 0;
      x.fillStyle = RAD_FARBEN[f];
      x.beginPath();
      x.arc(cx + (gross ? 6 : 0), 120, gross ? 44 : 32, 0, Math.PI * 2);
      x.fill();
      if (gross) {
        x.strokeStyle = "#ffffff";
        x.lineWidth = 5;
        x.stroke();
      }
      x.fillStyle = f === "1" ? "#2a1a10" : "#ffffff";
      x.font = `900 ${gross ? 46 : 32}px Rubik, "Arial Black", sans-serif`;
      x.fillText(f, cx + (gross ? 6 : 0), 123);
    });
    verlaufBild.t.needsUpdate = true;
  };
  verlaufMalen();
  const verlaufDazu = (stelle) => {
    radVerlauf.unshift(stelle);
    if (radVerlauf.length > 6) radVerlauf.length = 6;
  };
  // Setzpult davor, freistehend: sechs Felder (je Wert) mit dem, was sie bringen
  const ST = { x0: RAD_PULT.x0, x1: RAD_PULT.x1, z0: RAD_PULT.z0, z1: RAD_PULT.z1, y: B + RAD_PULT.hoch };
  const stx = (ST.x0 + ST.x1) / 2;
  kasten(ST.x1 - ST.x0 - 0.08, RAD_PULT.hoch - 0.05, ST.z1 - ST.z0 - 0.08, holz, stx, B + (RAD_PULT.hoch - 0.05) / 2, RD.z);
  kasten(ST.x1 - ST.x0 + 0.06, 0.05, ST.z1 - ST.z0 + 0.06, holzHell, stx, ST.y - 0.025, RD.z);
  // goldene Zierleiste auf der Seite zum Rad (2 cm vor dem Unterbau, schmaler als er)
  kasten(0.02, 0.05, ST.z1 - ST.z0 - 0.3, gold, ST.x0 + 0.03, B + 0.8, RD.z);
  const RAD_SETZ = ["1", "2", "5", "10", "20", "★"];
  const setzBild = leinwand(768, 192, (x) => {
    x.fillStyle = "#0f5a35";
    x.fillRect(0, 0, 768, 192);
    RAD_SETZ.forEach((f, i) => {
      const x0 = i * 128;
      x.fillStyle = RAD_FARBEN[f];
      x.fillRect(x0 + 8, 10, 112, 112);
      x.strokeStyle = "#f2e9d0";
      x.lineWidth = 3;
      x.strokeRect(x0 + 8, 10, 112, 112);
      x.fillStyle = f === "1" ? "#2a1a10" : "#ffffff";
      x.font = '900 64px Rubik, "Arial Black", sans-serif';
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(f, x0 + 64, 70);
      x.fillStyle = "#f2e9d0";
      x.font = "700 34px Rubik, Arial, sans-serif";
      x.fillText(`${RAD_AUSZAHLUNG[f]}×`, x0 + 64, 160);
    });
  });
  const setzTuch = teil(new THREE.PlaneGeometry(ST.z1 - ST.z0 - 0.1, ST.x1 - ST.x0 - 0.1), std("#ffffff", { map: setzBild.t, emissive: "#ffffff", emissiveMap: setzBild.t, emissiveIntensity: 0.32, roughness: 0.95 }), stx, ST.y + 0.008, RD.z);
  setzTuch.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  // (Bild-x läuft von +z nach −z — für jemanden, der zur Wand schaut, von links nach rechts)
  const radFeldOrt = (feld) => {
    const i = RAD_SETZ.indexOf(feld);
    const u = (i + 0.5) / RAD_SETZ.length;
    return { x: stx + 0.08, z: RD.z - (u - 0.5) * (ST.z1 - ST.z0 - 0.1) };
  };
  fleck(XL + 1.6, B + 0.012, RD.z, 2.4, "#ffd23f", 0.1);

  // ══ C3 Pferderennen ═══════════════════════════════════════════════════════════════════════
  const BA = { x0: XL + 0.4, x1: XR - 0.85, z0: ZB + 0.04, z1: -11.3, y: B + BAHN.hoch };
  kasten(BA.x1 - BA.x0, BAHN.hoch - 0.06, BA.z1 - BA.z0, holz, (BA.x0 + BA.x1) / 2, B + (BAHN.hoch - 0.06) / 2, (BA.z0 + BA.z1) / 2);
  kasten(BA.x1 - BA.x0 + 0.06, 0.06, BA.z1 - BA.z0 + 0.04, holzHell, (BA.x0 + BA.x1) / 2, BA.y - 0.03, (BA.z0 + BA.z1) / 2);
  const bahnBild = leinwand(2048, 512, (x) => {
    x.fillStyle = "#2f7a2a";
    x.fillRect(0, 0, 2048, 512);
    const px = (wx) => ((wx - BA.x0) / (BA.x1 - BA.x0)) * 2048;
    const pz = (wz) => ((wz - BA.z0) / (BA.z1 - BA.z0)) * 512;
    x.strokeStyle = "#f2efe6";
    x.lineWidth = 4;
    for (let i = 0; i <= PFERDE; i += 1) {
      const z = pz(BAHN.z0 + i * BAHN.breit);
      x.beginPath();
      x.moveTo(px(BAHN.x0 - 0.4), z);
      x.lineTo(px(BAHN.x1 + 0.6), z);
      x.stroke();
    }
    // Ziellinie kariert
    const zx = px(BAHN.x1);
    for (let j = 0; j < 24; j += 1) for (let k = 0; k < 2; k += 1) {
      x.fillStyle = (j + k) % 2 ? "#16131a" : "#f2efe6";
      x.fillRect(zx + k * 12, pz(BAHN.z0) + j * ((pz(BAHN.z0 + PFERDE * BAHN.breit) - pz(BAHN.z0)) / 24), 12, (pz(BAHN.z0 + PFERDE * BAHN.breit) - pz(BAHN.z0)) / 24 + 1);
    }
    // Startnummern
    x.font = '900 40px Rubik, "Arial Black", sans-serif';
    x.textAlign = "center";
    x.textBaseline = "middle";
    for (let i = 0; i < PFERDE; i += 1) {
      const z = pz(BAHN.z0 + (i + 0.5) * BAHN.breit);
      x.fillStyle = TRIKOTS[i];
      x.fillRect(px(BAHN.x0 - 0.75) - 26, z - 24, 52, 48);
      x.fillStyle = i === 5 || i === 2 ? "#16131a" : "#ffffff";
      x.fillText(String(i + 1), px(BAHN.x0 - 0.75), z + 2);
    }
  });
  const bahnTuch = teil(new THREE.PlaneGeometry(BA.x1 - BA.x0, BA.z1 - BA.z0), std("#ffffff", { map: bahnBild.t, emissive: "#ffffff", emissiveMap: bahnBild.t, emissiveIntensity: 0.34, roughness: 0.95 }), (BA.x0 + BA.x1) / 2, BA.y + 0.008, (BA.z0 + BA.z1) / 2);
  // Die drei Tücher (Roulette, Setzpult, Rennbahn) liegen 8 mm über dem Holz und zusätzlich mit Tiefen-Versatz:
  // mit 2 mm flimmerten sie aus ein paar Metern (Fund des Flächen-Prüfers, Runde 60).
  for (const t of [tuch, setzTuch, bahnTuch]) Object.assign(t.material, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  bahnTuch.rotation.x = -Math.PI / 2;
  // vorn eine goldene Reling auf Pfosten, am Start eine Box mit Klappen (die gehen beim Start auf)
  const reling = new THREE.LineCurve3(new THREE.Vector3(BA.x0 + 0.05, BA.y + 0.16, BA.z1 - 0.04), new THREE.Vector3(BA.x1 - 0.05, BA.y + 0.16, BA.z1 - 0.04));
  teil(new THREE.TubeGeometry(reling, 2, 0.018, 8), gold, 0, 0, 0);
  for (let i = 0; i <= 10; i += 1) zyl(0.015, 0.015, 0.16, gold, BA.x0 + 0.05 + ((BA.x1 - BA.x0 - 0.1) * i) / 10, BA.y + 0.08, BA.z1 - 0.04, 6);
  const klappen = new THREE.Group();
  gruppe.add(klappen);
  const klappeG = new THREE.BoxGeometry(0.02, 0.22, BAHN.breit - 0.03).translate(0, 0.11, 0);
  weg.push(klappeG);
  for (let i = 0; i < PFERDE; i += 1) {
    const k = new THREE.Mesh(klappeG, matt("#c8c4bc", 0.35));
    k.position.set(BAHN.x0 + 0.12, BA.y, BAHN.z0 + (i + 0.5) * BAHN.breit);
    klappen.add(k);
  }
  for (let i = 0; i <= PFERDE; i += 1) kasten(0.5, 0.3, 0.025, std("#c8c4bc", { roughness: 0.5 }), BAHN.x0 - 0.12, BA.y + 0.15, BAHN.z0 + i * BAHN.breit);
  kasten(0.5, 0.025, PFERDE * BAHN.breit + 0.03, std("#c8c4bc", { roughness: 0.5 }), BAHN.x0 - 0.12, BA.y + 0.31, BAHN.z0 + (PFERDE * BAHN.breit) / 2);
  // Pferde: Leib, Hals, Kopf, Schweif und Reiter als EINE Form je Pferd (Farben an den Ecken), die Beine als Instanzen
  const farbeAnEcken = (geo, farbe) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const c = new THREE.Color(farbe);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) {
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    if (g.attributes.uv) g.deleteAttribute("uv");
    return g;
  };
  const pferdM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: "#ffffff", emissiveIntensity: 0.0 });
  weg.push(pferdM);
  // (die Pferde laufen nach +x; Maße in Metern — ein Pferd ist gut 0,5 m lang)
  const pferdForm = (fell, trikot) => {
    const teile = [];
    const add = (geo, farbe, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
      geo.scale(sx, sy, sz);
      geo.rotateX(rx);
      geo.rotateY(ry);
      geo.rotateZ(rz);
      geo.translate(x, y, z);
      teile.push(farbeAnEcken(geo, farbe));
    };
    add(new THREE.SphereGeometry(0.12, 14, 10), fell, 0, 0.27, 0, 0, 0, 0, 1.6, 0.85, 0.8); // Leib
    add(new THREE.CylinderGeometry(0.045, 0.06, 0.2, 10), fell, 0.17, 0.36, 0, 0, 0, -0.75); // Hals
    add(new THREE.BoxGeometry(0.17, 0.07, 0.07), fell, 0.27, 0.43, 0, 0, 0, -0.35); // Kopf
    add(new THREE.BoxGeometry(0.08, 0.035, 0.09), "#1a1414", 0.14, 0.42, 0, 0, 0, -0.75); // Mähne
    add(new THREE.ConeGeometry(0.035, 0.18, 8), "#1a1414", -0.21, 0.24, 0, 0, 0, -2.4); // Schweif
    add(new THREE.BoxGeometry(0.09, 0.12, 0.1), trikot, -0.01, 0.4, 0, 0, 0, 0.25); // Reiter: Rumpf im Trikot
    add(new THREE.SphereGeometry(0.04, 10, 8), "#e8c39a", 0.03, 0.5, 0); // Kopf
    add(new THREE.SphereGeometry(0.043, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), trikot, 0.03, 0.51, 0); // Kappe
    add(new THREE.BoxGeometry(0.08, 0.025, 0.11), "#2a1a10", 0.0, 0.33, 0); // Sattel
    const g = mergeGeometries(teile, false);
    for (const t of teile) t.dispose();
    weg.push(g);
    return g;
  };
  const pferde = [];
  for (let i = 0; i < PFERDE; i += 1) {
    const m = new THREE.Mesh(pferdForm(FELL[i], TRIKOTS[i]), pferdM);
    m.position.set(BAHN.x0 - 0.3, BA.y, BAHN.z0 + (i + 0.5) * BAHN.breit);
    gruppe.add(m);
    pferde.push(m);
  }
  const beinG = new THREE.BoxGeometry(0.03, 0.2, 0.03).translate(0, -0.1, 0);
  weg.push(beinG);
  const beine = new THREE.InstancedMesh(beinG, std("#3a2416", { roughness: 0.7 }), PFERDE * 4);
  beine.frustumCulled = false;
  gruppe.add(beine);
  const beinM = new THREE.Matrix4();
  const beinQ = new THREE.Quaternion();
  const beinP = new THREE.Vector3();
  const beinS = new THREE.Vector3(1, 1, 1);
  const ACHSE_Z = new THREE.Vector3(0, 0, 1);
  // Tafel über der Bahn: Quoten, Stand, Sieger (eigenes Bild, neu gemalt, wenn sich etwas ändert)
  const tafelBild = leinwand(1024, 512);
  // (die Lisenen der Rückwand stehen bis 6 cm vor: der Rahmen der Tafel steht davor, die Tafel 5 mm vor ihm)
  teil(new THREE.PlaneGeometry(4.8, 2.4), basis("#ffffff", { map: tafelBild.t }), (BA.x0 + BA.x1) / 2, B + 3.0, ZB + 0.08, gruppe);
  kasten(5.0, 2.6, 0.02, schwarz, (BA.x0 + BA.x1) / 2, B + 3.0, ZB + 0.065);
  let tafelText = "";
  const tafelMalen = (zeile, quoten, sieger, ich) => {
    const text = JSON.stringify([zeile, quoten, sieger, ich]);
    if (text === tafelText) return;
    tafelText = text;
    const x = tafelBild.x;
    x.fillStyle = "#0d0b10";
    x.fillRect(0, 0, 1024, 512);
    x.fillStyle = "#ffd23f";
    x.font = '900 54px Rubik, "Arial Black", sans-serif';
    x.textAlign = "left";
    x.textBaseline = "middle";
    x.fillText("PFERDERENNEN", 36, 50);
    x.fillStyle = "#f2efe6";
    x.font = "700 34px Rubik, Arial, sans-serif";
    x.textAlign = "right";
    x.fillText(zeile, 990, 52);
    for (let i = 0; i < PFERDE; i += 1) {
      const y = 120 + i * 62;
      x.fillStyle = TRIKOTS[i];
      x.fillRect(36, y - 24, 56, 48);
      x.fillStyle = i === 5 || i === 2 ? "#16131a" : "#ffffff";
      x.font = '900 34px Rubik, "Arial Black", sans-serif';
      x.textAlign = "center";
      x.fillText(String(i + 1), 64, y + 2);
      x.textAlign = "left";
      x.fillStyle = sieger === i ? "#ffd23f" : "#f2efe6";
      x.font = "700 36px Rubik, Arial, sans-serif";
      x.fillText(`${PFERDE_NAMEN[i]}${sieger === i ? "  — SIEGER" : ""}${ich?.includes(i) ? "  ●" : ""}`, 120, y + 2);
      x.textAlign = "right";
      x.fillText(quoten ? `${String(quoten[i]).replace(".", ",")}×` : "–", 990, y + 2);
    }
    tafelBild.t.needsUpdate = true;
  };
  tafelMalen("Gleich geht es los", null, null, null);
  fleck(-32.2, B + 0.012, -10.0, 3.2, "#ffd23f", 0.08);

  // ══ C7 Blackjack ══════════════════════════════════════════════════════════════════════════
  const BC = ORTE.bj;
  const BR = 1.35;
  const HOCH = new THREE.Vector3(0, 1, 0);
  // halbrunder Tisch, gebaut mit der geraden Seite nach −z (dort steht der Dealer) und dem Bogen nach +z (zu den
  // Gästen) — und dann um BJ_DREH gedreht: seit Runde 60 steht der Dealer mit dem Rücken zur rechten Wand, die Gäste
  // sitzen zur Halle hin. dreh() dreht ein Teil um die Hochachse mit, bjOrt() rechnet seine Stelle um.
  const dreh = (o) => {
    o.rotateOnWorldAxis(HOCH, BJ_DREH);
    return o;
  };
  // (Bogen von −90° bis +90°: die Hälfte mit z ≥ 0 — zu den Gästen)
  const bjBau = new THREE.CylinderGeometry(BR - 0.15, BR - 0.15, 0.86, 32, 1, false, -Math.PI / 2, Math.PI);
  weg.push(bjBau);
  dreh(teil(bjBau, holz, BC.x, B + 0.43, BC.z));
  const bjPlatteG = new THREE.CylinderGeometry(BR, BR, 0.06, 40, 1, false, -Math.PI / 2, Math.PI);
  weg.push(bjPlatteG);
  dreh(teil(bjPlatteG, holzHell, BC.x, B + 0.87, BC.z));
  const bjFilz = leinwand(512, 512, (x) => {
    x.fillStyle = "#0f5a35";
    x.fillRect(0, 0, 512, 512);
    x.strokeStyle = "#f2e9d0";
    x.fillStyle = "#f2e9d0";
    x.lineWidth = 3;
    // Bogen mit Schrift (unten = vorn bei den Gästen)
    x.beginPath();
    x.arc(256, 256, 120, 0.12 * Math.PI, 0.88 * Math.PI);
    x.stroke();
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.font = "800 22px Rubik, Arial, sans-serif";
    x.fillText("BLACKJACK ZAHLT 3 : 2", 256, 282);
    x.font = "600 14px Rubik, Arial, sans-serif";
    x.fillText("DEALER ZIEHT BIS 16 · STEHT AUF 17", 256, 304);
    // vier Setzfelder auf dem Bogen, nah am Rand (vor jedem Hocker)
    for (const g of BJ_WINKEL) {
      const w = (g * Math.PI) / 180;
      x.beginPath();
      x.arc(256 + Math.cos(w) * 212, 256 + Math.sin(w) * 212, 24, 0, Math.PI * 2);
      x.stroke();
    }
  });
  const bjTuchG = new THREE.CircleGeometry(BR - 0.04, 48, Math.PI, Math.PI);
  weg.push(bjTuchG);
  const bjTuch = teil(bjTuchG, std("#ffffff", { map: bjFilz.t, emissive: "#ffffff", emissiveMap: bjFilz.t, emissiveIntensity: 0.32, roughness: 0.95 }), BC.x, B + 0.902, BC.z);
  bjTuch.rotation.x = -Math.PI / 2;
  dreh(bjTuch);
  const bjRand = teil(new THREE.TorusGeometry(BR, 0.045, 8, 40, Math.PI), matt("#2a1410", 0.35), BC.x, B + 0.9, BC.z);
  bjRand.rotation.x = Math.PI / 2;
  dreh(bjRand);
  const schlittenOrt = bjOrt(0.75, -0.15);
  dreh(kasten(0.24, 0.12, 0.14, schwarz, schlittenOrt.x, B + 0.96, schlittenOrt.z)); // Kartenschlitten
  // Hocker (Runde 60: man sitzt wirklich darauf — Sitzfläche auf BJ_HOCKER, saalSzene.js setzt die Figur über bjSitz)
  const polsterM = matt("#6b1020", 0.4);
  for (const p of BJ_PLAETZE) {
    zyl(0.27, 0.25, 0.08, polsterM, p.x, B + BJ_HOCKER - 0.04, p.z, 18);
    zyl(0.04, 0.05, BJ_HOCKER - 0.11, gold, p.x, B + 0.03 + (BJ_HOCKER - 0.11) / 2, p.z, 8);
    zyl(0.2, 0.22, 0.03, gold, p.x, B + 0.015, p.z, 16); // Fuß
    const ring = teil(new THREE.TorusGeometry(0.16, 0.014, 6, 20), gold, p.x, B + 0.24, p.z); // Fußstütze
    ring.rotation.x = Math.PI / 2;
  }
  const bjSitze = BJ_PLAETZE.map((p) => ({ x: p.x, z: p.z, r: p.r, hoch: BJ_HOCKER }));
  const dealerOrt = bjOrt(0, -0.78);
  npc(9302, { c: 5, h: 0, f: 2, m: 0, o: 0, a: 0 }, { jacke: 3, haare: 2 }, dealerOrt.x, dealerOrt.z, BJ_DREH);
  // Karten: ein Bild mit allen 52 und der Rückseite (13 × 5 Felder); jede Karte eine kleine Fläche mit eigenen UVs
  const KB = 96;
  const KH = 136;
  const kartenBild = leinwand(KB * 13, KH * 5, (x) => {
    for (let f = 0; f < 4; f += 1) {
      for (let r = 0; r < 13; r += 1) {
        const x0 = r * KB;
        const y0 = f * KH;
        x.fillStyle = "#f7f4ec";
        x.fillRect(x0 + 2, y0 + 2, KB - 4, KH - 4);
        x.strokeStyle = "#b9b2a4";
        x.lineWidth = 2;
        x.strokeRect(x0 + 2, y0 + 2, KB - 4, KH - 4);
        x.fillStyle = f === 1 || f === 2 ? "#c8202a" : "#16131a";
        x.textAlign = "center";
        x.textBaseline = "middle";
        x.font = '900 34px Rubik, "Arial Black", sans-serif';
        x.fillText(RANG[r], x0 + 26, y0 + 26);
        x.font = '900 60px "Segoe UI Symbol", Arial, sans-serif';
        x.fillText(FARBE[f], x0 + KB / 2, y0 + KH / 2 + 12);
      }
    }
    // Rückseite
    const y0 = 4 * KH;
    x.fillStyle = "#7a1020";
    x.fillRect(2, y0 + 2, KB - 4, KH - 4);
    x.strokeStyle = "#d9a93a";
    x.lineWidth = 3;
    x.strokeRect(8, y0 + 8, KB - 16, KH - 16);
  });
  const kartenM = basis("#ffffff", { map: kartenBild.t });
  const KARTEN_MAX = 28;
  const karten = [];
  const kartenGruppe = new THREE.Group();
  gruppe.add(kartenGruppe);
  for (let i = 0; i < KARTEN_MAX; i += 1) {
    const g = new THREE.PlaneGeometry(0.12, 0.17);
    weg.push(g);
    const m = new THREE.Mesh(g, kartenM);
    m.visible = false;
    kartenGruppe.add(m);
    karten.push({ m, k: -2 });
  }
  /** Karte k (0 … 51, null = verdeckt) auf Fläche i legen. */
  const karteZeigen = (i, k, x, z, ry) => {
    const c = karten[i];
    const nr = Number.isInteger(k) ? k : 52;
    if (c.k !== nr) {
      c.k = nr;
      const col = nr === 52 ? 0 : nr % 13;
      const row = nr === 52 ? 4 : Math.floor(nr / 13);
      const u0 = (col * KB) / (KB * 13);
      const u1 = ((col + 1) * KB) / (KB * 13);
      const v1 = 1 - (row * KH) / (KH * 5);
      const v0 = 1 - ((row + 1) * KH) / (KH * 5);
      const uv = c.m.geometry.attributes.uv;
      uv.setXY(0, u0, v1);
      uv.setXY(1, u1, v1);
      uv.setXY(2, u0, v0);
      uv.setXY(3, u1, v0);
      uv.needsUpdate = true;
    }
    c.m.visible = true;
    c.m.position.set(x, B + 0.905 + i * 0.0004, z);
    c.m.rotation.set(-Math.PI / 2, 0, 0);
    c.m.rotateOnWorldAxis(HOCH, ry);
  };
  const bjFleck = bjOrt(0, 0.6);
  fleck(bjFleck.x, B + 0.012, bjFleck.z, 2.2, "#ffcf8f", 0.1);

  // ══ C6 Preisschalter im Foyer ════════════════════════════════════════════════════════════
  // (Runde 60, Nutzer 1.12.2026: „man sieht die Katze nicht, weil die Person davor steht“ — die Tiere saßen in einem
  // Regal HINTER der Dealerin. Jetzt sitzen alle fünf vorn auf der Theke, jedes mit seinem Preisschild davor; die
  // Dealerin steht dahinter und kann keines mehr verdecken. Das Regal ist weg.)
  const S = ORTE.schalter;
  // (25 cm weiter hinten als bis Runde 59: Vor der Theke bleibt der gerade Weg von der Tür in die Halle frei, und in der
  // Ich-Sicht — Kamera 30 cm vor der Figur — steht man nicht mehr in der Platte)
  const THEKE = { z: 1.63, tief: 0.45, oben: B + 1.05 };
  kasten(3.7, 1.0, THEKE.tief, holz, S.x, B + 0.5, THEKE.z); // Theke
  kasten(3.78, 0.05, THEKE.tief + 0.1, std("#1c1a20", { roughness: 0.25, metalness: 0.2 }), S.x, THEKE.oben - 0.025, THEKE.z);
  kasten(3.5, 0.04, 0.02, gold, S.x, B + 0.85, THEKE.z - THEKE.tief / 2 - 0.01);
  tafel("PREISSCHALTER", "#ffd23f", 2.4, S.x, B + 2.55, 2.79, Math.PI);
  npc(9303, { c: 3, h: 0, f: 3, m: 0, o: 0, a: 0 }, { oberteil: 7, haare: 2, haarfarbe: 1 }, S.x, 2.36, Math.PI);
  // Die Tiere auf der Theke (wie auf der Schulter, nur größer), davor kleine Preisschilder
  const tierHilfe = (() => {
    const geos = new Set();
    const mats = new Set();
    const laeufe = [];
    return {
      std: (farbe, mehr = {}) => {
        const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.6, ...mehr });
        mats.add(m);
        return m;
      },
      teil: (geo, mat, e, x = 0, y = 0, z = 0) => {
        geos.add(geo);
        const o = new THREE.Mesh(geo, mat);
        o.position.set(x, y, z);
        e.add(o);
        return o;
      },
      gruppe: (e, x = 0, y = 0, z = 0) => {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        e.add(g);
        return g;
      },
      kugel: (r, seg = 14) => new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.7))),
      laeufe,
      geos,
      mats,
    };
  })();
  TIERE.forEach((t, i) => {
    // (vom Kunden aus von links nach rechts teurer: er schaut nach +z, links ist für ihn +x)
    const x = S.x - (i - (TIERE.length - 1) / 2) * 0.72;
    // kleines Podest je Tier (rund, 3 cm hoch — steht auf der Theke, nicht in ihr)
    zyl(0.17, 0.18, 0.03, gold, x, THEKE.oben + 0.015, THEKE.z + 0.08, 20);
    const halter = new THREE.Group();
    halter.position.set(x, THEKE.oben + 0.032, THEKE.z + 0.08);
    halter.rotation.y = Math.PI; // zum Foyer
    halter.scale.setScalar(1.8);
    gruppe.add(halter);
    baueTier(i + 1, halter, tierHilfe);
    const preis = leinwand(256, 96, (c) => {
      c.fillStyle = "#f2e9d0";
      c.fillRect(0, 0, 256, 96);
      c.fillStyle = "#2a1a10";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "700 30px Rubik, Arial, sans-serif";
      c.fillText(t.name, 128, 30, 240);
      c.font = '900 34px Rubik, "Arial Black", sans-serif';
      c.fillText(`${t.preis} Jetons`, 128, 70, 240);
    });
    // Preisschild vor dem Tier auf der Theke: wie ein Tischaufsteller nach hinten geneigt (von oben zu lesen)
    const schild = teil(new THREE.PlaneGeometry(0.36, 0.135), basis("#ffffff", { map: preis.t }), x, THEKE.oben + 0.06, THEKE.z - 0.2, gruppe);
    schild.rotation.order = "YXZ";
    schild.rotation.set(-0.6, Math.PI, 0);
  });
  weg.push(...tierHilfe.geos, ...tierHilfe.mats);
  fleck(S.x, B + 0.012, 0.6, 2.0, "#ffcf8f", 0.14);

  // ══ C8 Tresor (GEHEIMNIS) ═════════════════════════════════════════════════════════════════
  const TR = ORTE.tresor;
  const TF = TR.x - 0.5; // Vorderseite (zur Halle, −x)
  // Körper: Rückteil und ein Rahmen um die Öffnung (1 × 1 m), dahinter eine Nische mit Goldbarren und Jetons
  // (eigenes, helleres Stahlgrau: das glänzende Metall der Automaten blieb ohne Spiegelbild fast schwarz)
  const stahlT = std("#6b7380", { metalness: 0.35, roughness: 0.45, emissive: "#2c3038", emissiveIntensity: 0.6 });
  kasten(0.55, 2.0, 1.6, stahlT, TR.x + 0.075, B + 1.0, TR.z); // Rückteil (x −27,0 … −26,73)
  const oy0 = B + 0.55;
  const oy1 = B + 1.55;
  const oz0 = TR.z - 0.5;
  const oz1 = TR.z + 0.5;
  kasten(0.3, oy0 - B, 1.6, stahlT, TF + 0.15, (B + oy0) / 2, TR.z);
  kasten(0.3, B + 2.0 - oy1, 1.6, stahlT, TF + 0.15, (oy1 + B + 2.0) / 2, TR.z);
  kasten(0.3, oy1 - oy0, oz0 - (TR.z - 0.8), stahlT, TF + 0.15, (oy0 + oy1) / 2, (TR.z - 0.8 + oz0) / 2);
  kasten(0.3, oy1 - oy0, TR.z + 0.8 - oz1, stahlT, TF + 0.15, (oy0 + oy1) / 2, (oz1 + TR.z + 0.8) / 2);
  // goldene Kanten vorn (1 cm vor der Front) und ein Sockel
  for (const y of [B + 0.04, B + 1.97]) kasten(0.03, 0.05, 1.62, gold, TF - 0.015, y, TR.z);
  for (const z of [TR.z - 0.79, TR.z + 0.79]) kasten(0.03, 1.9, 0.05, gold, TF - 0.015, B + 1.0, z);
  const goldM = std("#ffcf3a", { metalness: 0.8, roughness: 0.25, emissive: "#9a6a08", emissiveIntensity: 0.9 });
  const innenGold = new THREE.Group();
  gruppe.add(innenGold);
  for (let i = 0; i < 9; i += 1) {
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.24), goldM);
    weg.push(g.geometry);
    g.position.set(TF + 0.2, oy0 + 0.04 + Math.floor(i / 3) * 0.075, TR.z - 0.3 + (i % 3) * 0.3);
    innenGold.add(g);
  }
  // Tür: schwere Platte mit Rad, an der Seite +z angeschlagen (dreht nach außen)
  const tuer = new THREE.Group();
  tuer.position.set(TF - 0.02, (oy0 + oy1) / 2, oz1 + 0.04);
  gruppe.add(tuer);
  const tuerPlatte = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.08, 1.08), std("#8a919c", { metalness: 0.4, roughness: 0.4, emissive: "#383c44", emissiveIntensity: 0.6 }));
  weg.push(tuerPlatte.geometry);
  tuerPlatte.position.set(0, 0, -0.58);
  tuer.add(tuerPlatte);
  const rad = new THREE.Group();
  rad.position.set(-0.08, 0, -0.58);
  tuer.add(rad);
  const radRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 24), gold);
  weg.push(radRing.geometry);
  radRing.rotation.y = Math.PI / 2;
  rad.add(radRing);
  for (let i = 0; i < 3; i += 1) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.4, 0.03), gold);
    weg.push(sp.geometry);
    sp.rotation.x = (i / 3) * Math.PI;
    rad.add(sp);
  }
  // Zahlenfeld rechts neben der Tür: darüber die vier Spielkarten-Farben (die Reihenfolge der Ziffern)
  const feldBild = leinwand(256, 384, (x) => {
    x.fillStyle = "#1c1a20";
    x.fillRect(0, 0, 256, 384);
    x.font = '900 40px "Segoe UI Symbol", Arial, sans-serif';
    x.textAlign = "center";
    x.textBaseline = "middle";
    FARBE.forEach((f, i) => {
      x.fillStyle = i === 1 || i === 2 ? "#ff4a4a" : "#f2efe6";
      x.fillText(f, 36 + i * 61, 36);
      x.fillStyle = "#0d2a12";
      x.fillRect(14 + i * 61, 62, 44, 40);
    });
    const tasten = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", ""];
    tasten.forEach((t, i) => {
      if (!t) return;
      const cx = 52 + (i % 3) * 76;
      const cy = 152 + Math.floor(i / 3) * 62;
      x.fillStyle = "#b9bcc6";
      x.fillRect(cx - 28, cy - 24, 56, 48);
      x.fillStyle = "#16131a";
      x.font = '900 32px Rubik, "Arial Black", sans-serif';
      x.fillText(t, cx, cy + 2);
    });
  });
  const feld = teil(new THREE.PlaneGeometry(0.22, 0.33), basis("#ffffff", { map: feldBild.t }), TF - 0.005, B + 1.25, TR.z - 0.65, gruppe);
  feld.rotation.y = -Math.PI / 2;
  let tresorAb = 0;
  let tresorLeer = false;
  // (beginnt 5 cm vor der Front — bis Runde 59 ragte der Kasten 75 cm in den Raum, die Ich-Sicht stand darin)
  const tresorZiel = ziel(0.4, 2.1, 1.7, TF + 0.15, B + 1.05, TR.z, { casino: "tresor", weit: 2.8 });

  // ══ Ziele fürs Fadenkreuz (E: Oberfläche öffnen) ═══════════════════════════════════════════
  // (Runde 60, Nutzer 1.12.2026: „Das Prompt für Pferderennen, Tresor oder Blackjack geht nicht weg, wenn ich woanders
  // hingucken will“ — die Kästen waren viel größer als die Dinge (der Tresor-Kasten ragte 75 cm in den Raum, der des
  // Rennens füllte die Rückwand bis über Kopfhöhe), standen in einer Ecke dicht beieinander und galten bis 8 m vor der
  // Kamera. Jetzt deckt jeder Kasten nur sein Ding, und `weit` sagt, wie nah die FIGUR dem getroffenen Punkt sein muss
  // — saalSzene.js zielOben prüft das statt des Abstands zur Kamera.)
  // (bis auf Augenhöhe: aus der Kamera hinter der Figur geht der Blick sonst über Tisch und Theke hinweg; nie vor das
  // Ding ragen lassen — in der Ich-Sicht sitzt die Kamera 30 cm vor der Figur und stünde sonst im Kasten)
  const zieleTische = [
    // (Tisch samt Croupier dahinter: wer ihn ansieht, meint den Tisch)
    ziel(3.4, 2.7, 2.5, R.x, B + 1.35, R.z - 0.45, { casino: "roulette", weit: 2.4 }),
    // Glücksrad: das Rad an der Wand (vom Pult aus 3 m weit weg) und das Setzpult davor
    ziel(0.5, 3.9, RAD.r * 2 + 0.6, XL + 0.25, RAD.y, RD.z, { casino: "rad", weit: 5.2 }),
    ziel(ST.x1 - ST.x0, 2.3, ST.z1 - ST.z0, stx, B + 1.15, RD.z, { casino: "rad", weit: 2.6 }),
    ziel(BA.x1 - BA.x0, 1.7, BA.z1 - BA.z0, (BA.x0 + BA.x1) / 2, B + 0.85, (BA.z0 + BA.z1) / 2, { casino: "rennen", weit: 3.0 }),
    // … und die Tafel darüber (hängt an der Wand hinter der Bahn: von der Reling aus gut 3 m weit weg)
    ziel(5.0, 2.6, 0.1, (BA.x0 + BA.x1) / 2, B + 3.0, ZB + 0.13, { casino: "rennen", weit: 4.6 }),
    // (Tisch samt Dealer bis an die Wand)
    dreh(ziel(2.7, 2.7, 2.5, bjOrt(0, 0.1).x, B + 1.35, bjOrt(0, 0.1).z, { casino: "bj", weit: 2.4 })),
    ziel(3.8, 2.7, 1.4, S.x, B + 1.35, 2.06, { casino: "schalter", weit: 2.8 }),
    tresorZiel,
  ];

  // ══ Schilder mit den Ziffern im Club (GEHEIMNIS) ══════════════════════════════════════════
  const hinweise = new THREE.Group();
  hinweise.name = "casinoHinweise";
  hinweisEltern.add(hinweise);
  const messing = std("#b98b3a", { metalness: 0.7, roughness: 0.35, emissive: "#5a3a10", emissiveIntensity: 0.55 });
  const hinweisBilder = TRESOR_HINWEISE.map((h) => {
    const bild = leinwand(128, 96);
    // (klein und unauffällig — aber aus der Nähe lesbar)
    const platte = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.012), messing);
    weg.push(platte.geometry);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.14), basis("#ffffff", { map: bild.t, transparent: true }));
    weg.push(front.geometry);
    front.position.z = 0.0075;
    platte.add(front);
    platte.position.set(h.x, h.boden + h.y, h.z);
    if (h.liegt) platte.rotation.x = -Math.PI / 2;
    else platte.rotation.y = h.ry;
    hinweise.add(platte);
    return bild;
  });
  let codeFuer = null;
  function setCode(saalCode) {
    if (saalCode === codeFuer) return;
    codeFuer = saalCode;
    const code = saalCode ? tresorCode(saalCode) : "????";
    TRESOR_HINWEISE.forEach((h, i) => {
      const { x, t } = hinweisBilder[i];
      x.clearRect(0, 0, 128, 96);
      x.fillStyle = "#1a0f05";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.font = '900 54px "Segoe UI Symbol", Arial, sans-serif';
      x.fillText(`${h.farbe} ${code[i]}`, 64, 52);
      t.needsUpdate = true;
    });
  }
  setCode(null);

  // ══ Münzregen (Tresor) und Münzfontäne (Jackpot) ══════════════════════════════════════════
  const MUENZEN = low ? 140 : 320;
  const mPos = new Float32Array(MUENZEN * 3);
  const mFarbe = new Float32Array(MUENZEN * 3);
  const mTempo = new Float32Array(MUENZEN * 3);
  const muenzGeo = new THREE.BufferGeometry();
  muenzGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3));
  muenzGeo.setAttribute("color", new THREE.BufferAttribute(mFarbe, 3));
  weg.push(muenzGeo);
  // (runde Münzen: ein Kreis als Bild mit alphaTest — ohne Bild wären es Quadrate)
  const muenzBild = leinwand(64, 64, (c) => {
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.arc(32, 32, 28, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(0, 0, 0, 0.35)";
    c.lineWidth = 6;
    c.beginPath();
    c.arc(32, 32, 19, 0, Math.PI * 2);
    c.stroke();
  });
  const muenzM = new THREE.PointsMaterial({ size: 0.09, map: muenzBild.t, alphaTest: 0.5, vertexColors: true, toneMapped: false });
  weg.push(muenzM);
  const muenzen = new THREE.Points(muenzGeo, muenzM);
  muenzen.frustumCulled = false;
  muenzen.visible = false;
  gruppe.add(muenzen);
  let muenzBis = 0;
  let muenzArt = "";
  const regen = (art, x0, z0, uhr) => {
    const palette = [JETON_FARBEN[5], JETON_FARBEN[10], JETON_FARBEN[25], "#ffd23f", "#ffd23f"].map((c) => new THREE.Color(c));
    for (let i = 0; i < MUENZEN; i += 1) {
      if (art === "tresor") {
        mPos[i * 3] = XL + 0.4 + Math.random() * (hb - 0.8);
        // (gestaffelt über der Decke: sie kommen nach und nach durch sie hindurch — so regnet es gut fünf Sekunden)
        mPos[i * 3 + 1] = DECKE + 0.1 + Math.random() * 5;
        mPos[i * 3 + 2] = ZB + 0.4 + Math.random() * (ht - 0.8);
        mTempo[i * 3] = (Math.random() - 0.5) * 0.3;
        mTempo[i * 3 + 1] = -0.9 - Math.random() * 0.6;
        mTempo[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
      } else {
        mPos[i * 3] = x0 + (Math.random() - 0.5) * 0.3;
        mPos[i * 3 + 1] = B + 0.4;
        mPos[i * 3 + 2] = z0 + (Math.random() - 0.5) * 0.2;
        mTempo[i * 3] = (Math.random() - 0.5) * 2.4;
        mTempo[i * 3 + 1] = 3 + Math.random() * 3;
        mTempo[i * 3 + 2] = -0.6 - Math.random() * 2.2;
      }
      const c = palette[i % palette.length];
      mFarbe[i * 3] = c.r;
      mFarbe[i * 3 + 1] = c.g;
      mFarbe[i * 3 + 2] = c.b;
    }
    muenzGeo.attributes.color.needsUpdate = true;
    muenzBis = uhr + (art === "tresor" ? 11 : 4);
    muenzen.visible = true;
    muenzArt = art;
  };

  // ── Leistung: alles Feste je Material zu einer Form ──
  const festM = (o) => o.material !== zielMat && !o.material.transparent;
  weg.push(...verschmelze(fest, festM));

  // ══ Zustand vom Server ════════════════════════════════════════════════════════════════════
  const stand = { jackpot: A.jackpotStart, runden: { roulette: null, rad: null, rennen: null }, bj: null, ich: null, leute: new Map() };
  let letzteZahl = 0; // wo die Kugel liegt, bevor gedreht wird
  let letztesFeld = 0; // wo das Rad steht
  let radWartet = null; // Ergebnis des Rads, das noch nicht auf der Tafel steht (erst, wenn das Rad steht)
  let radGemerkt = -1; // Nummer der letzten Runde, die auf der Tafel steht

  /** Ein Zug am Automaten nr (pk:automat): Walzen drehen und halten nacheinander; bei Jackpot Leuchte und Münzen. */
  let uhrJetzt = 0;
  function automat(nr, w, gewinn = 0, jackpot = false, topf = null) {
    const a = automaten[nr];
    if (!a || !Array.isArray(w)) return;
    a.walzen.forEach((wz, i) => {
      wz.ziel = (Number(w[i]) || 0) % WALZEN_ZEICHEN.length;
      wz.stopp = uhrJetzt + 1.1 + i * 0.45;
    });
    a.gross = gewinn === 2;
    a.gewinnAb = uhrJetzt + 2.0;
    a.gewinnBis = gewinn ? uhrJetzt + 2.0 + (gewinn === 2 ? 4 : 1.5) : 0;
    if (jackpot) {
      jackpotBis = uhrJetzt + 2.0 + 9;
      jackpotNr = nr;
      a.jackpotAb = uhrJetzt + 2.0;
    }
    if (Number.isFinite(topf)) stand.jackpot = topf;
  }

  /** Gesamter Stand (view.casino beim Betreten und mit jedem Saalstand). */
  function setStand(c) {
    if (!c) return;
    if (Number.isFinite(c.jackpot)) stand.jackpot = c.jackpot;
    if (c.runden) for (const sp of ["roulette", "rad", "rennen"]) if (c.runden[sp]) runde(sp, c.runden[sp]);
    if (c.bj) stand.bj = c.bj;
  }
  /** Eine Runde (pk:casino runde): Start, Einsätze, Ergebnis, Gewinne. */
  function runde(spiel, r) {
    if (!r) return;
    const alt = stand.runden[spiel];
    if (alt && alt.nr === r.nr && alt.ergebnis && !r.ergebnis) return; // (älterer Stand)
    if (alt && alt.nr !== r.nr && alt.ergebnis) {
      if (spiel === "roulette") letzteZahl = alt.ergebnis.zahl;
      if (spiel === "rad") letztesFeld = alt.ergebnis.feld;
    }
    // Glücksrad: jedes neue Ergebnis kommt (sobald das Rad steht — update) auf die Tafel „ZULETZT“
    if (spiel === "rad" && r.ergebnis && radGemerkt !== r.nr && (!alt || alt.nr !== r.nr || !alt.ergebnis)) radWartet = { nr: r.nr, feld: r.ergebnis.feld, ab: r.ab };
    stand.runden[spiel] = { ...r, einsaetze: [...(r.einsaetze || [])] };
  }
  /** Ein Einsatz (pk:casino einsatz): ein Stapel mehr auf dem Tisch. */
  function einsatz(spiel, nr, id, feld, menge) {
    const r = stand.runden[spiel];
    if (!r || r.nr !== nr) return;
    const e = r.einsaetze.find((q) => q.id === id && q.feld === feld);
    if (e) e.jetons = menge;
    else r.einsaetze.push({ id, feld, jetons: menge });
  }
  function bj(b) {
    stand.bj = b;
  }
  function tresor(ab, leer = false) {
    tresorAb = ab;
    tresorLeer = !!leer;
    if (!leer) regen("tresor", 0, 0, uhrJetzt);
  }

  // ══ Jedes Bild ════════════════════════════════════════════════════════════════════════════
  const wQ = new THREE.Quaternion();
  const wP = new THREE.Vector3();
  const wS = new THREE.Vector3(1, 1, 1);
  const ACHSE_X = new THREE.Vector3(1, 0, 0);
  const farbeAus = new THREE.Color("#3a2a08");
  const farbeAn = new THREE.Color("#ffd23f");
  const leisteGold = new THREE.Color("#ffd23f");
  const leisteRot = new THREE.Color("#ff3020");
  let tafelUhr = 0;

  /**
   * time: Uhr der Szene (s), tServer: Serverzeit (ms), sichtbar: ist die Halle im Bild (sonst nur das Nötigste),
   * kick: Schlag der Musik 0 … 1, ich: eigene ID, nahFig: (x, z) → nächste Figur (Dealer schauen sie an)
   */
  function update(dt, time, tServer, sichtbar, { kick = 0, ich = null, figuren = null } = {}) {
    uhrJetzt = time;
    if (!sichtbar) {
      muenzen.visible = false;
      return;
    }
    // ── Automaten: Walzen (Instanzen) und Lämpchen ──
    for (const a of automaten) {
      for (const w of a.walzen) {
        // Ziel: Zeichen k vorn (Winkel θk − π, siehe Bild); solange die Walze läuft, eilt sie ihm voraus
        const ziel = ((w.ziel + 0.5) / WALZEN_ZEICHEN.length) * Math.PI * 2 - Math.PI;
        const winkel = w.stopp > time ? ziel + (w.stopp - time) * 13 : ziel;
        wQ.setFromAxisAngle(ACHSE_X, winkel);
        wP.set(w.x, w.y, w.z);
        jM.compose(wP, wQ, wS);
        walzen.setMatrixAt(w.i, jM);
      }
      const blinkt = time > a.gewinnAb && time < a.gewinnBis;
      lampen.setColorAt(automaten.indexOf(a), blinkt && Math.sin(time * (a.gross ? 30 : 14)) > 0 ? farbeAn : farbeAus);
      jM.makeTranslation(a.x, B + 1.52, zz - 0.42);
      lampen.setMatrixAt(automaten.indexOf(a), jM);
    }
    walzen.instanceMatrix.needsUpdate = true;
    lampen.instanceMatrix.needsUpdate = true;
    if (lampen.instanceColor) lampen.instanceColor.needsUpdate = true;
    jpMalen(stand.jackpot);
    // Rundumleuchte und Leisten beim Jackpot
    const jp = time > (automaten[jackpotNr]?.jackpotAb || Infinity) && time < jackpotBis;
    strahlM.opacity = jp ? 0.2 : 0;
    kuppelM.color.set(jp ? "#ff3020" : "#5a0a0a");
    leuchte.rotation.y = jp ? time * 7 : 0;
    leisteM.color.copy(jp && Math.sin(time * 16) > 0 ? leisteRot : leisteGold);
    if (jp && automaten[jackpotNr] && !automaten[jackpotNr].muenzenAn) {
      automaten[jackpotNr].muenzenAn = true;
      regen("jackpot", automaten[jackpotNr].x, zz - 0.5, time);
    }
    if (!jp && automaten[jackpotNr]) automaten[jackpotNr].muenzenAn = false;

    // ── Roulette ──
    const tSek = tServer / 1000;
    const W = scheibeWinkel(tSek);
    scheibe.rotation.y = W;
    const rr = stand.runden.roulette;
    let kWinkel = W + fachWinkel(letzteZahl);
    let kRadius = 0.42;
    let kHoch = 0.015;
    if (rr) {
      const ph = rundenPhase("roulette", rr.ab, tServer);
      if (ph.phase === "laufen" && rr.ergebnis) {
        // die Kugel läuft gegen die Scheibe auf der Bahn außen, wird langsamer, fällt ab 6 s hinein und springt ins Fach
        const s = ph.sek;
        const e = 1 - Math.pow(1 - klemm(s / 9), 3);
        kWinkel = W + fachWinkel(rr.ergebnis.zahl) + 9 * Math.PI * (1 - e);
        const fall = klemm((s - 6) / 1.2);
        kRadius = 0.54 - 0.12 * glatt(fall);
        kHoch = 0.05 - 0.035 * fall + Math.abs(Math.sin(s * 11)) * 0.03 * fall * (1 - klemm((s - 7.2) / 1.5));
      } else if (rr.ergebnis && ph.phase === "fertig") {
        kWinkel = W + fachWinkel(rr.ergebnis.zahl);
      }
    }
    kugel.position.set(kesselX + Math.sin(kWinkel) * kRadius, RT.y + 0.14 + kHoch, R.z + Math.cos(kWinkel) * kRadius);

    // ── Glücksrad ──
    const rd = stand.runden.rad;
    let A2 = letztesFeld * ((Math.PI * 2) / RAD_FELDER.length);
    if (rd) {
      const ph = rundenPhase("rad", rd.ab, tServer);
      const st = (Math.PI * 2) / RAD_FELDER.length;
      if (ph.phase === "laufen" && rd.ergebnis) {
        const von = letztesFeld * st;
        const bis = rd.ergebnis.feld * st + Math.PI * 2 * (4 + (rd.nr % 2));
        const q = klemm(ph.sek / (RUNDEN.rad.laufen / 1000));
        A2 = von + (bis - von) * (1 - Math.pow(1 - q, 3));
      } else if (rd.ergebnis && ph.phase === "fertig") A2 = rd.ergebnis.feld * st;
    }
    radDreh.rotation.x = A2;
    // Tafel „ZULETZT“: das Ergebnis erscheint, sobald das Rad steht
    if (radWartet && (radWartet.nr !== rd?.nr || rundenPhase("rad", radWartet.ab, tServer).phase === "fertig")) {
      radGemerkt = radWartet.nr;
      verlaufDazu(radWartet.feld);
      radWartet = null;
      verlaufMalen();
    }
    // Birnenkranz: beim Setzen wandert ein ruhiges Lauflicht, beim Drehen jagt es rundum, steht das Rad, blinken alle
    // in der Farbe des Felds (drei Sekunden lang), danach wieder das Lauflicht
    {
      const phR = rd ? rundenPhase("rad", rd.ab, tServer) : null;
      const gewinnt = phR && phR.phase === "fertig" && rd.ergebnis && phR.sek < 3;
      const jagt = phR && phR.phase === "laufen";
      const lauf = time * (jagt ? 26 : 5);
      for (let i = 0; i < BIRNEN; i += 1) {
        if (gewinnt) birneFarbe.set(RAD_FARBEN[RAD_FELDER[rd.ergebnis.feld]]).lerp(birneAus, Math.sin(time * 14) > 0 ? 0 : 0.85);
        else {
          const d = (((i - lauf) % 8) + 8) % 8;
          birneFarbe.copy(d < (jagt ? 3 : 2) ? birneAn : birneAus);
        }
        radBirnen.setColorAt(i, birneFarbe);
      }
      radBirnen.instanceColor.needsUpdate = true;
    }
    // die Zunge wird von den Stiften angehoben
    // (die Stifte sitzen zwischen den Feldern: läuft einer unter der Zunge durch, hebt er sie an)
    const zwischen = (((A2 / ((Math.PI * 2) / RAD_FELDER.length)) % 1) + 1) % 1;
    zeiger.rotation.x = Math.max(0, 1 - Math.abs(zwischen - 0.5) / 0.14) * 0.4;

    // ── Pferderennen ──
    const rn = stand.runden.rennen;
    let fortschritt = null;
    let sieger = null;
    let rennZeile = "Gleich geht es los";
    let klappeAuf = 0;
    if (rn) {
      const ph = rundenPhase("rennen", rn.ab, tServer);
      if (ph.phase === "setzen") rennZeile = `Wetten offen · ${Math.ceil(ph.rest)} s`;
      else if (ph.phase === "laufen") {
        rennZeile = "Das Rennen läuft!";
        klappeAuf = klemm(ph.sek / 0.3);
        if (rn.ergebnis) fortschritt = rennStand(rn.ergebnis.seed, rn.ergebnis.sieger, ph.sek);
      } else {
        klappeAuf = 1;
        if (rn.ergebnis) {
          sieger = rn.ergebnis.sieger;
          fortschritt = rennStand(rn.ergebnis.seed, rn.ergebnis.sieger, RUNDEN.rennen.laufen / 1000);
          rennZeile = `Sieger: ${sieger + 1} ${PFERDE_NAMEN[sieger]}`;
        }
      }
      if (time - tafelUhr > 0.25) {
        tafelUhr = time;
        const meine = rn.einsaetze.filter((e) => e.id === ich).map((e) => Number(e.feld));
        tafelMalen(rennZeile, rn.quoten, sieger, meine.length ? meine : null);
      }
    }
    klappen.children.forEach((k) => {
      k.rotation.z = -klappeAuf * 1.4;
    });
    const lauflaenge = BAHN.x1 - BAHN.x0;
    for (let i = 0; i < PFERDE; i += 1) {
      const p = fortschritt ? fortschritt[i] : 0;
      const z = BAHN.z0 + (i + 0.5) * BAHN.breit;
      const x = fortschritt ? BAHN.x0 + p * lauflaenge : BAHN.x0 - 0.3;
      const laeuft = fortschritt && p < 1.07 && p > 0;
      const takt = laeuft ? time * 14 + i : time * 1.5 + i;
      const huepf = laeuft ? Math.abs(Math.sin(takt)) * 0.03 : 0;
      pferde[i].position.set(x, BA.y + huepf, z);
      pferde[i].rotation.z = laeuft ? Math.sin(takt) * 0.06 : 0;
      for (let b = 0; b < 4; b += 1) {
        const vorn = b < 2 ? 1 : -1;
        const seite = b % 2 ? 1 : -1;
        const schwung = laeuft ? Math.sin(takt + (b < 2 ? 0 : Math.PI) + (seite > 0 ? 0.6 : 0)) * 0.7 : 0;
        beinP.set(x + vorn * 0.13, BA.y + huepf + 0.22, z + seite * 0.045);
        beinQ.setFromAxisAngle(ACHSE_Z, schwung);
        beinM.compose(beinP, beinQ, beinS);
        beine.setMatrixAt(i * 4 + b, beinM);
      }
    }
    beine.instanceMatrix.needsUpdate = true;

    // ── Jetons auf den Tischen (Roulette, Glücksrad, Pferde, Blackjack) ──
    const liste = [];
    const zeigeEinsaetze = (spiel, ort) => {
      const r = stand.runden[spiel];
      if (!r) return;
      const ph = rundenPhase(spiel, r.ab, tServer);
      if (ph.phase === "fertig" && ph.sek > 3) return; // (nach der Auszahlung räumt der Croupier ab)
      const jeFeld = new Map();
      for (const e of r.einsaetze) {
        const n = jeFeld.get(e.feld) || 0;
        jeFeld.set(e.feld, n + 1);
        const o = ort(e.feld);
        // (der erste Stapel mitten im Feld, weitere Gäste daneben)
        if (o) stapel(o.x + [0, 0.075, -0.075][n % 3], o.y, o.z + Math.floor(n / 3) * 0.075, e.jetons, liste);
      }
    };
    zeigeEinsaetze("roulette", (f) => {
      const p = feldPx(f);
      const w = tuchPx(p.cx, p.cy);
      return { x: w.x, y: RT.y + 0.004, z: w.z };
    });
    zeigeEinsaetze("rad", (f) => {
      const o = radFeldOrt(f);
      return { x: o.x, y: ST.y + 0.004, z: o.z };
    });
    zeigeEinsaetze("rennen", (f) => ({ x: BAHN.x0 - 0.75, y: BA.y + 0.004, z: BAHN.z0 + (Number(f) + 0.5) * BAHN.breit }));
    const b = stand.bj;
    let kNr = 0;
    if (b) {
      b.plaetze.forEach((s, i) => {
        if (!s) return;
        const p = BJ_PLAETZE[i];
        const dx = p.x - BC.x;
        const dz = p.z - BC.z;
        const l = Math.hypot(dx, dz);
        const ux = dx / l;
        const uz = dz / l;
        if (s.einsatz > 0) stapel(BC.x + ux * 1.0, B + 0.906, BC.z + uz * 1.0, s.einsatz + (s.ergebnis ? s.plus : 0), liste);
        // (die Oberkante der Karte zeigt zur Tischmitte — so liest sie der Gast richtig herum)
        const ry = Math.atan2(ux, uz);
        s.karten.forEach((k, j) => {
          if (kNr >= KARTEN_MAX) return;
          // (gefächert quer zur Blickrichtung des Gasts)
          const off = (j - (s.karten.length - 1) / 2) * 0.07;
          karteZeigen(kNr, k, BC.x + ux * 0.72 - uz * off, BC.z + uz * 0.72 + ux * off, ry);
          kNr += 1;
        });
      });
      b.dealer.forEach((k, j) => {
        if (kNr >= KARTEN_MAX) return;
        const o = bjOrt((j - (b.dealer.length - 1) / 2) * 0.14, 0.3);
        karteZeigen(kNr, k, o.x, o.z, BJ_DREH);
        kNr += 1;
      });
    }
    for (let i = kNr; i < KARTEN_MAX; i += 1) karten[i].m.visible = false;
    jetons.count = Math.min(JETON_MAX, liste.length);
    for (let i = 0; i < jetons.count; i += 1) {
      const j = liste[i];
      jM.makeTranslation(j.x, j.y, j.z);
      jetons.setMatrixAt(i, jM);
      jetons.setColorAt(i, jFarbe.set(j.farbe));
    }
    jetons.instanceMatrix.needsUpdate = true;
    if (jetons.instanceColor) jetons.instanceColor.needsUpdate = true;

    // ── Tresor: Tür auf (12 s), Gold zu sehen, wenn er nicht leer war ──
    const offenS = tresorAb ? (tServer - tresorAb) / 1000 : 99;
    const auf = offenS < TRESOR.offenMs / 1000 ? glatt(klemm(offenS / 1.6)) * glatt(klemm((TRESOR.offenMs / 1000 - offenS) / 1.6)) : 0;
    tuer.rotation.y = auf * 1.7;
    rad.rotation.x = auf * 4;
    innenGold.visible = !tresorLeer;

    // ── Münzen ──
    if (muenzen.visible) {
      if (time > muenzBis) muenzen.visible = false;
      for (let i = 0; i < MUENZEN; i += 1) {
        // (Jetons segeln: leichter als ein Stein, sonst lägen sie nach einer Sekunde am Boden)
        mTempo[i * 3 + 1] -= 9.81 * dt * (muenzArt === "tresor" ? 0.04 : 0.45);
        mPos[i * 3] += mTempo[i * 3] * dt;
        mPos[i * 3 + 1] = Math.max(B + 0.02, mPos[i * 3 + 1] + mTempo[i * 3 + 1] * dt);
        mPos[i * 3 + 2] += mTempo[i * 3 + 2] * dt;
      }
      muenzGeo.attributes.position.needsUpdate = true;
    }

    // ── Dealer: schauen den nächsten Gast an, sonst geradeaus ──
    for (const n of npcs) {
      let best = null;
      let bestD = 3.2;
      if (figuren) {
        for (const f of figuren) {
          const d = Math.hypot(f.x - n.x, f.z - n.z);
          if (d < bestD) {
            bestD = d;
            best = f;
          }
        }
      }
      const zielR = best ? Math.atan2(best.x - n.x, best.z - n.z) : n.r0;
      let diff = zielR - n.r;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      n.r += diff * Math.min(1, dt * 4);
      n.holder.rotation.y = n.r;
      n.av.bewegung("idle");
      n.av.update(time, dt);
      n.teile.update(time, dt, { kick, geht: false });
    }
    tierHilfe.laeufe.forEach((l) => l(time, dt, { kick }));
  }

  return {
    gruppe,
    hinweise,
    ziele: { automaten: zieleAutomaten, tische: zieleTische },
    automat,
    setStand,
    runde,
    einsatz,
    bj,
    tresor,
    setCode,
    /**
     * Sitzt die Person id am Blackjack-Tisch? → ihr Hocker { x, z, r (Blick zum Tisch), hoch (Sitzfläche über dem Boden) }
     * oder null. saalSzene.js setzt die Figur dorthin (Runde 60, Nutzer: „bei Blackjack wirklich hinsetzen“).
     */
    bjSitz(id) {
      const i = stand.bj ? stand.bj.plaetze.findIndex((s) => s && s.id === id) : -1;
      return i < 0 ? null : bjSitze[i];
    },
    /** Mitte eines Roulette-Felds auf dem Tuch (Prüfstand). */
    _feldOrt: (f) => tuchPx(feldPx(f).cx, feldPx(f).cy),
    update,
    dispose() {
      gruppe.removeFromParent();
      hinweise.removeFromParent();
      for (const n of npcs) n.teile.dispose();
      for (const x of weg) x.dispose?.();
      for (const s of schilder) {
        s.mesh.geometry.dispose();
        s.mat.dispose();
        s.tex.dispose();
      }
    },
  };
}

