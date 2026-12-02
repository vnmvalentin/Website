// scene/keller3d.js — das Untergeschoss: eine Lobby mit dem Aufzug und dahinter vier Karaoke-Kabinen (seit 26.11.2026
// größer und mit Schiebetür, die auffährt, wenn jemand davor oder dahinter steht; seit 27.11.2026 vier statt zwei und
// die Lobby statt eines Flurs). Reine Darstellung; Maße und Ebenen stehen in ../ebenen.js (UG, KABINEN, KABINE,
// AUFZUG, LOBBY_ECKEN, KELLER_HINDERNISSE).
//
// Das Untergeschoss liegt unter der Ecke vorn rechts des Saals (zwischen Saalboden und der Decke der Halle darunter)
// und ist nur mit dem Aufzug zu erreichen — eine eigene Ebene wie die Dachterrasse. An der Rückwand jeder Kabine
// hängt ein Bildschirm: ohne Lied eine Tafel, mit Lied ein Loch im Spielbild, hinter dem der YouTube-Player liegt
// (wie das Musikvideo an der LED-Wand, technik.js).
//
// Keine neuen Lichter (alles leuchtet leicht selbst) und keine zwei sichtbaren Flächen in derselben Ebene: Wände,
// Decke und Boden berühren sich nur an verdeckten Stoßflächen; Leisten und Rahmen stecken einen Zentimeter in der Wand.
import * as THREE from "three";
import { AUFZUG, BAR3, KABINE, KABINEN, LOBBY_ECKEN, UG } from "../ebenen.js";
import { AUFZUG_HALTE, AUFZUG_KABINE } from "../aufzug.js";
import { fleckTextur, schrift } from "./aussen3d.js";
import { verschmelze } from "./verschmelzen.js";
import { plakatTextur, schaumTextur, tapeteTextur, uvMeter } from "./kellerWaende.js";

/**
 * @param {{ root: THREE.Group, infoTex?: THREE.Texture }} o — infoTex: Titel und DJ der Saalmusik (scene/technik.js,
 *   dasselbe Bild wie im Spaßraum) für den Bildschirm über der Theke
 * → { gruppe, ziele, karaokeLoecher, karaokeAn, update, dispose }
 */
export function baueKeller({ root, infoTex = null }) {
  const g = new THREE.Group();
  g.position.y = UG.hoch; // alle Höhen unten zählen ab dem Boden des Untergeschosses
  root.add(g);
  const weg = [];
  const std = (farbe, mehr = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.85, ...mehr });
    weg.push(m);
    return m;
  };
  const matt = (farbe, hell = 0.35, mehr = {}) => std(farbe, { emissive: farbe, emissiveIntensity: hell, ...mehr });
  const basis = (farbe, mehr = {}) => {
    const m = new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false, ...mehr });
    weg.push(m);
    return m;
  };
  const teil = (geo, m, x, y, z) => {
    weg.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = false;
    o.receiveShadow = false;
    g.add(o);
    return o;
  };
  // (Textur-Koordinaten in Metern: Muster an den Wänden kacheln je Meter statt gestreckt zu werden — kellerWaende.js)
  const kasten = (w, h, d, m, x, y, z) => teil(uvMeter(new THREE.BoxGeometry(w, h, d), w, h, d), m, x, y, z);
  const zyl = (r0, r1, h, m, x, y, z, seg = 12) => teil(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z);
  const schilder = [];
  const zielMat = new THREE.MeshBasicMaterial({ visible: false });
  weg.push(zielMat);
  const fleckTex = fleckTextur();
  weg.push(fleckTex);
  const fleck = (x, y, z, r, farbe, staerke) => {
    const o = teil(new THREE.CircleGeometry(r, 28), basis(farbe, { map: fleckTex, transparent: true, opacity: staerke, blending: THREE.AdditiveBlending, depthWrite: false }), x, y, z);
    o.rotation.x = -Math.PI / 2;
    return o;
  };

  const W = UG.wand;
  const KH = KABINE.hoch;
  const { x0, x1, z0, z1 } = UG;
  const fz = UG.flurZ; // ab hier nach vorn: der Flur
  const mx = (x0 + x1) / 2;
  const mz = (z0 + z1) / 2;
  const wandM = matt("#46325f", 0.7, { roughness: 0.92 });
  const flurWand = matt("#4d4763", 0.75, { roughness: 0.92 });
  const bodenM = matt("#3a3646", 0.6, { roughness: 0.95 });
  const deckeM = matt("#2a2038", 0.5);
  const teppich = matt("#3a2450", 0.55, { roughness: 1 });
  const rahmenM = matt("#0b0b10", 0.2);
  const sofaM = matt("#3b2a52", 0.45, { roughness: 0.9 });
  const stahl = std("#b9bcc6", { metalness: 0.7, roughness: 0.3, emissive: "#55585f", emissiveIntensity: 0.45 });
  const mastM = matt("#3a3c46", 0.3, { metalness: 0.5 });

  // ── Hülle: Boden und Decke (ringsum 10 cm größer als die Wände), vier Außenwände ──
  kasten(x1 - x0 + W * 2 + 0.2, 0.2, z1 - z0 + W * 2 + 0.2, bodenM, mx, -0.1, mz);
  kasten(x1 - x0 + W * 2 + 0.2, 0.2, z1 - z0 + W * 2 + 0.2, deckeM, mx, KH + 0.1, mz);
  kasten(x1 - x0 + W * 2, KH, W, wandM, mx, KH / 2, z0 - W / 2); // hinten (Rückwand der Kabinen)
  kasten(x1 - x0 + W * 2, KH, W, flurWand, mx, KH / 2, z1 + W / 2); // vorn
  // die Seitenwände in zwei Stücken: hinten gehören sie zu den Kabinen, vorn zum Flur
  for (const x of [x0 - W / 2, x1 + W / 2]) kasten(W, KH, fz - z0, wandM, x, KH / 2, (z0 + fz) / 2);
  kasten(W, KH, z1 - fz, flurWand, x0 - W / 2, KH / 2, (fz + z1) / 2);
  // Rechte Stirnwand der Lobby (Runde 62): In ihr sitzt der Aufzug — der Schacht (scene/aufzug3d.js) steckt in einer
  // Lücke der Wand und ragt 17 cm in die Lobby, die Kabine liegt dahinter. Die Wandstücke enden 1 cm IN der
  // Schachtwand (nicht bündig mit ihrer Außenseite: das wären zwei Flächen in einer Ebene).
  {
    const lz = AUFZUG_HALTE[4].z;
    const halb = AUFZUG_KABINE.b / 2 + 0.02 + AUFZUG_KABINE.wand - 0.01; // halbe Außenbreite des Schachts − 1 cm
    kasten(W, KH, lz - halb - fz, flurWand, x1 + W / 2, KH / 2, (fz + lz - halb) / 2);
    kasten(W, KH, z1 - (lz + halb), flurWand, x1 + W / 2, KH / 2, (lz + halb + z1) / 2);
  }
  // ── Wand zwischen Kabinen und Flur, mit einer Öffnung je Kabine (Sturz darüber) ──
  {
    let von = x0;
    const hb = KABINE.tuerBreit / 2;
    for (const k of [...KABINEN].sort((a, b) => a.tuer - b.tuer)) {
      kasten(k.tuer - hb - von, KH, W, flurWand, (von + k.tuer - hb) / 2, KH / 2, fz - W / 2);
      kasten(KABINE.tuerBreit, KH - KABINE.tuerHoch, W, flurWand, k.tuer, KABINE.tuerHoch + (KH - KABINE.tuerHoch) / 2, fz - W / 2);
      von = k.tuer + hb;
    }
    kasten(x1 - von, KH, W, flurWand, (von + x1) / 2, KH / 2, fz - W / 2);
  }
  // ── Trennwände zwischen den Kabinen ──
  const kab = [...KABINEN].sort((a, b) => a.x0 - b.x0);
  for (let i = 1; i < kab.length; i += 1) kasten(kab[i].x0 - kab[i - 1].x1, KH, kab[i].z1 - kab[i].z0, wandM, (kab[i].x0 + kab[i - 1].x1) / 2, KH / 2, (kab[i].z0 + kab[i].z1) / 2);

  // ── Kabinen ──
  const S = KABINE.schirm;
  const karaokeZiele = [];
  const karaokeLoecher = [];
  // Schiebetüren: je Kabine ein Blatt in der Öffnung. Offen steckt es ganz in der Wand daneben (die ist dicker als
  // das Blatt — dort sieht man es nicht, und es liegt mit nichts in einer Ebene).
  const tuerM = matt("#23202c", 0.45, { roughness: 0.5, metalness: 0.3 });
  const tueren = [];
  KABINEN.forEach((k, i) => {
    const cx = (k.x0 + k.x1) / 2;
    const cz = (k.z0 + k.z1) / 2;
    const leucht = basis(k.farbe);
    kasten(k.x1 - k.x0, 0.02, k.z1 - k.z0, teppich, cx, 0.01, cz);
    // Leuchtleisten unter der Decke
    kasten(k.x1 - k.x0 - 0.2, 0.05, 0.05, leucht, cx, KH - 0.18, k.z0 + 0.025); // (Rückseite an der Wand, nicht in der Ebene der Rahmen-Rückseite)
    kasten(0.05, 0.05, k.z1 - k.z0 - 0.2, leucht, k.x0 + 0.015, KH - 0.18, cz);
    kasten(0.05, 0.05, k.z1 - k.z0 - 0.2, leucht, k.x1 - 0.015, KH - 0.18, cz);
    fleck(cx, 0.032, cz, 1.7, k.farbe, 0.2);
    // Bildschirm: Rahmen, Tafel („Karaoke“), davor das Loch für das Video
    kasten(S.b + 0.16, S.h + 0.16, 0.08, rahmenM, cx, S.y, k.z0 + 0.03);
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 288;
    const x2 = c.getContext("2d");
    x2.fillStyle = "#120d1a";
    x2.fillRect(0, 0, 512, 288);
    x2.textAlign = "center";
    x2.textBaseline = "middle";
    x2.fillStyle = k.farbe;
    x2.font = '900 78px Rubik, "Arial Black", sans-serif';
    x2.fillText("KARAOKE", 256, 118);
    x2.fillStyle = "#f4efe6";
    x2.font = '700 26px "DM Sans", Arial, sans-serif';
    x2.fillText("Ansehen und E: Lied wählen", 256, 198);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    weg.push(tex);
    teil(new THREE.PlaneGeometry(S.b, S.h), basis("#ffffff", { map: tex }), cx, S.y, k.z0 + 0.075);
    const loch = teil(new THREE.PlaneGeometry(S.b, S.h), basis("#000000", { transparent: true, opacity: 0, blending: THREE.NoBlending }), cx, S.y, k.z0 + 0.085);
    loch.renderOrder = -10;
    loch.visible = false;
    karaokeLoecher.push(loch);
    // (flach und dicht am Schirm: die Kamera sitzt 30 cm vor der Figur und darf nicht im Ziel stecken)
    const ziel = kasten(S.b + 0.5, S.h + 0.7, 0.1, zielMat, cx, S.y, k.z0 + 0.14);
    ziel.userData.k = i;
    karaokeZiele.push(ziel);
    // Sofas an beiden Seitenwänden (in der größeren Kabine je 4,4 m lang), Mikrofonständer neben dem Bildschirm.
    // Sie sind nicht tiefer als der Rand, den ein Blob ohnehin von der Wand wegbleibt — im Weg stehen sie also nicht.
    for (const seite of [-1, 1]) {
      const wand = seite < 0 ? k.x0 : k.x1;
      kasten(0.46, 0.42, 4.4, sofaM, wand - seite * 0.25, 0.21, cz + 0.6);
      kasten(0.14, 0.5, 4.4, sofaM, wand - seite * 0.09, 0.67, cz + 0.6);
      kasten(0.36, 0.06, 4.3, leucht, wand - seite * 0.27, 0.45, cz + 0.6);
    }
    // Schiebetür: Blatt mit einem Lichtstreifen in der Farbe der Kabine und einem Griff
    {
      const blatt = new THREE.Group();
      blatt.position.set(k.tuer, 0, fz - W / 2);
      g.add(blatt);
      const add = (geo, m, x, y, z) => {
        weg.push(geo);
        const o = new THREE.Mesh(geo, m);
        o.position.set(x, y, z);
        blatt.add(o);
      };
      const TH = KABINE.tuerHoch - 0.03;
      add(new THREE.BoxGeometry(KABINE.tuerBreit + 0.08, TH, 0.07), tuerM, 0, TH / 2, 0);
      for (const vz of [-1, 1]) {
        add(new THREE.BoxGeometry(0.1, TH - 0.5, 0.012), leucht, -0.42, TH / 2, vz * 0.041);
        add(new THREE.BoxGeometry(0.05, 0.36, 0.03), stahl, 0.52, 1.1, vz * 0.05);
      }
      tueren.push({ blatt, zu: k.tuer, weg: KABINE.tuerBreit + 0.12, offen: 0 });
    }
    zyl(0.16, 0.18, 0.03, mastM, k.x1 - 0.4, 0.035, k.z0 + 0.4, 16);
    zyl(0.018, 0.018, 1.3, mastM, k.x1 - 0.4, 0.7, k.z0 + 0.4, 8);
    teil(new THREE.SphereGeometry(0.055, 10, 8), matt("#c9ccd6", 0.45, { metalness: 0.6 }), k.x1 - 0.4, 1.38, k.z0 + 0.4);
    // zum Flur hin: leuchtender Rahmen um die Öffnung und ein Schild darüber
    const hb = KABINE.tuerBreit / 2;
    // (einen Zentimeter neben bzw. über der Kante der Öffnung: bündig lägen Rahmen und Laibung in einer Ebene)
    kasten(0.06, KABINE.tuerHoch + 0.01, 0.06, leucht, k.tuer - hb - 0.04, (KABINE.tuerHoch + 0.01) / 2, fz + 0.02);
    kasten(0.06, KABINE.tuerHoch + 0.01, 0.06, leucht, k.tuer + hb + 0.04, (KABINE.tuerHoch + 0.01) / 2, fz + 0.02);
    kasten(KABINE.tuerBreit + 0.14, 0.06, 0.06, leucht, k.tuer, KABINE.tuerHoch + 0.04, fz + 0.02);
    const schild = schrift(`KARAOKE ${i + 1}`, k.farbe, 1.5);
    schild.mesh.position.set(k.tuer, KABINE.tuerHoch + 0.27, fz + 0.03);
    g.add(schild.mesh);
    schilder.push(schild);
    fleck(k.tuer, 0.012, fz + 0.9, 1.3, k.farbe, 0.16);
  });

  // ── Lobby (seit 27.11.2026, Nutzer: „eine größere Lobby“): über die ganze Breite vor den vier Kabinen, bis unter den
  // Gehweg. Lichtbänder an der Decke, in der rechten Stirnwand der Aufzug (Runde 62), an der Vorderwand drei Sitzecken
  // unter der Leuchtschrift, links eine kleine Theke und daneben die Tafel, was in welcher Kabine läuft. ──
  for (const lz of [fz + 1.6, z1 - 2.6]) kasten(x1 - x0 - 1.2, 0.04, 0.14, basis("#f4efe6"), mx, KH - 0.01, lz);
  // (8 mm dünn: die Lichtflecken vor den Türen liegen 12 mm hoch darüber)
  kasten(x1 - x0 - 0.2, 0.008, z1 - fz - 0.2, teppich, mx, 0.004, (fz + z1) / 2);
  // Aufzug: Schacht, Tür, Schild und Kabine baut scene/aufzug3d.js am Halt (../aufzug.js AUFZUG_HALTE[4]) — seit
  // Runde 62 in der rechten Stirnwand (bis dahin ein Block in der Ecke vorn rechts, Tür zur Kabinenwand: Wer ausstieg,
  // stand vor der Tür von Kabine 1 und öffnete sie). Hier nur der Lichtfleck davor und das Ziel fürs Fadenkreuz.
  const A = AUFZUG;
  const LH = AUFZUG_HALTE[4];
  fleck(A.keller.x, 0.012, A.keller.z, 1.4, "#19d3c5", 0.16);
  // (flach an der Tür: die Kamera steht davor, nicht darin)
  const aufzug = kasten(2.5, 2.7, 0.2, zielMat, A.keller.x + Math.sin(LH.w) * 1.1, 1.35, A.keller.z + Math.cos(LH.w) * 1.1);
  aufzug.rotation.y = LH.w;

  // Sitzecken: Rückenlehne an der Vorderwand, zwei Seitenteile, ein runder Tisch — in den Farben der Kabinen
  const ECK_FARBEN = ["#8fd1ff", "#ffd23f", "#19d3c5"];
  const tischM = matt("#1c1826", 0.35, { metalness: 0.4, roughness: 0.4 });
  LOBBY_ECKEN.forEach((cx, i) => {
    const leucht = basis(ECK_FARBEN[i % ECK_FARBEN.length]);
    kasten(3.6, 0.42, 0.6, sofaM, cx, 0.21, z1 - 0.32); // Sitz hinten
    kasten(3.6, 0.55, 0.16, sofaM, cx, 0.7, z1 - 0.1); // Lehne an der Wand
    kasten(3.5, 0.06, 0.04, leucht, cx, 0.45, z1 - 0.63); // Lichtkante am Sitz
    for (const s of [-1, 1]) {
      kasten(0.6, 0.42, 1.25, sofaM, cx + s * 1.5, 0.21, z1 - 1.27); // Seitenteile
      kasten(0.16, 0.55, 1.25, sofaM, cx + s * 1.88, 0.7, z1 - 1.27);
    }
    zyl(0.55, 0.55, 0.05, tischM, cx, 0.5, z1 - 1.25, 24);
    zyl(0.07, 0.12, 0.48, mastM, cx, 0.24, z1 - 1.25, 10);
    fleck(cx, 0.03, z1 - 1.2, 1.6, ECK_FARBEN[i % ECK_FARBEN.length], 0.14);
  });
  // Bildschirm an der linken Wand (seit 29.11.2026, Nutzer: „in der Karaoke-Lobby auch ein Screen, wo der Titel vom
  // laufenden Lied mit dem DJ steht“): dasselbe Bild wie im Spaßraum, 16:9, Oberkante unter der gelben Lichtleiste.
  // (Die kleine Theke darunter ist seit Runde 55 weg — es gibt jetzt eine richtige Bar an der Vorderwand.)
  if (infoTex) {
    const tz = 12.35;
    const sb = 2.4;
    const sh = (sb * 9) / 16;
    const sy = 1.95;
    kasten(0.06, sh + 0.1, sb + 0.1, rahmenM, x0 + 0.04, sy, tz);
    const s = teil(new THREE.PlaneGeometry(sb, sh), basis("#ffffff", { map: infoTex }), x0 + 0.08, sy, tz);
    s.rotation.y = Math.PI / 2;
  }
  // ── Bar an der Vorderwand (Runde 55, Nutzer: „eine Bar auch noch zu den Karaoke-Kabinen in den Flur“; Maße und Stelle
  // zum Bestellen: ../ebenen.js BAR3; der Barkeeper steht in scene/saalSzene.js keeperKeller). Tresen mit Platte und zwei
  // Leuchtkanten, dahinter an der Wand ein Regal mit Flaschen und „BAR“, davor vier Hocker. ──
  let bar3Ziel = null;
  {
    const T = BAR3.tresen;
    const bx = (T.x0 + T.x1) / 2;
    const bl = T.x1 - T.x0;
    const bz = (T.z0 + T.z1) / 2;
    const korpusM = matt("#2a1c30", 0.45, { roughness: 0.55 });
    kasten(bl, 1.08, T.z1 - T.z0, korpusM, bx, 0.54, bz);
    kasten(bl + 0.12, 0.05, T.z1 - T.z0 + 0.16, tischM, bx, 1.105, bz - 0.02); // Platte ragt rundum hinaus
    kasten(bl - 0.1, 0.035, 0.02, basis("#19d3c5"), bx, 0.16, T.z0 - 0.012);
    kasten(bl - 0.1, 0.03, 0.02, basis("#ff3f9e"), bx, 0.96, T.z0 - 0.012);
    // Regal: dunkle Rückwand 1 cm vor der Wand, zwei Bretter mit Flaschen, darüber die Schrift
    kasten(bl + 0.4, 1.9, 0.04, matt("#1a1424", 0.5), bx, 1.4, z1 - 0.03);
    const FLASCHEN = ["#2f6b4f", "#c8a23a", "#8c2f3c", "#1f3d5a", "#d8d2c4", "#7a3b12"];
    for (const y of [1.15, 1.7]) {
      kasten(bl, 0.04, 0.3, korpusM, bx, y, z1 - 0.21);
      for (let i = 0; i < 12; i += 1) zyl(0.045, 0.05, 0.3, matt(FLASCHEN[(i + (y > 1.5 ? 3 : 0)) % FLASCHEN.length], 0.5, { roughness: 0.25 }), bx - bl / 2 + 0.25 + (i * (bl - 0.5)) / 11, y + 0.17, z1 - 0.21, 8);
    }
    const barSchild = schrift("BAR", "#19d3c5", 1.6);
    barSchild.mesh.position.set(bx, 2.55, z1 - 0.06);
    barSchild.mesh.rotation.y = Math.PI;
    g.add(barSchild.mesh);
    schilder.push(barSchild);
    // Hocker vor dem Tresen (nur zum Ansehen — man steht an der Bar)
    const sitzM = matt("#ff3f9e", 0.4, { roughness: 0.7 });
    for (const hx of [2.7, 3.9, 5.3, 6.5]) {
      zyl(0.2, 0.2, 0.07, sitzM, hx, 0.78, T.z0 - 0.42, 16);
      zyl(0.035, 0.035, 0.74, mastM, hx, 0.39, T.z0 - 0.42, 8);
      zyl(0.18, 0.22, 0.03, mastM, hx, 0.016, T.z0 - 0.42, 14);
    }
    fleck(bx, 0.03, T.z0 - 1.0, 2.4, "#19d3c5", 0.16);
    // (unsichtbar: der Tresen samt Raum darüber — Ziel fürs Fadenkreuz)
    bar3Ziel = kasten(bl, 2.2, 0.9, zielMat, bx, 1.1, T.z0 + 0.2);
  }
  // Leuchtschrift über der rechten Sitzecke (bis Runde 55 über der mittleren — dort steht jetzt die Bar)
  const lobbySchild = schrift("KARAOKE", "#ff3f9e", 3.4);
  lobbySchild.mesh.position.set(LOBBY_ECKEN[1], 2.15, z1 - 0.03);
  lobbySchild.mesh.rotation.y = Math.PI;
  g.add(lobbySchild.mesh);
  schilder.push(lobbySchild);
  // Tafel an der linken Wand: welches Lied in welcher Kabine läuft (tafel(kabinen) malt neu, wenn sich etwas ändert)
  const tafelC = document.createElement("canvas");
  tafelC.width = 1024;
  tafelC.height = 512;
  const tafelTex = new THREE.CanvasTexture(tafelC);
  tafelTex.colorSpace = THREE.SRGBColorSpace;
  weg.push(tafelTex);
  {
    const tb = 2.6;
    const th = 1.3;
    const tz = 15.15; // (die Theke davor endet bei z 13,8)
    kasten(0.06, th + 0.12, tb + 0.12, rahmenM, x0 + 0.04, 1.65, tz);
    const t = teil(new THREE.PlaneGeometry(tb, th), basis("#ffffff", { map: tafelTex }), x0 + 0.08, 1.65, tz);
    t.rotation.y = Math.PI / 2;
  }
  let tafelKey = null;
  function tafel(kabinen = []) {
    const key = KABINEN.map((_, k) => (kabinen[k] ? kabinen[k].titel || "…" : "")).join("|");
    if (key === tafelKey) return;
    tafelKey = key;
    const c = tafelC.getContext("2d");
    c.fillStyle = "#120d1a";
    c.fillRect(0, 0, 1024, 512);
    c.textBaseline = "middle";
    c.textAlign = "left";
    c.fillStyle = "rgba(244,239,230,0.7)";
    c.font = '800 40px Rubik, "Arial Black", sans-serif';
    c.fillText("JETZT IN DEN KABINEN", 48, 58);
    KABINEN.forEach((k, i) => {
      const y = 140 + i * 96;
      c.fillStyle = k.farbe;
      c.beginPath();
      c.arc(66, y, 18, 0, Math.PI * 2);
      c.fill();
      c.font = '900 40px Rubik, "Arial Black", sans-serif';
      c.fillText(`${i + 1}`, 104, y + 2);
      const lied = kabinen[i];
      c.fillStyle = lied ? "#f4efe6" : "rgba(244,239,230,0.4)";
      c.font = lied ? '700 38px "DM Sans", Arial, sans-serif' : 'italic 600 36px "DM Sans", Arial, sans-serif';
      c.fillText(lied ? lied.titel || "läuft gerade" : "frei", 160, y + 2, 820);
    });
    tafelTex.needsUpdate = true;
  }
  tafel([]);
  // Pflanzen in den Ecken der Lobby
  const topfM = matt("#2b2433", 0.3);
  const blattM = matt("#2f7a4d", 0.35, { roughness: 0.8 });
  for (const [px, pz] of [[x0 + 0.45, z1 - 0.45], [x1 - 0.45, z1 - 0.45], [x0 + 0.45, fz + 0.5], [x1 - 0.45, fz + 0.5]]) {
    zyl(0.26, 0.2, 0.5, topfM, px, 0.25, pz, 14);
    for (let i = 0; i < 6; i += 1) {
      const b = teil(new THREE.ConeGeometry(0.09, 1.1, 5), blattM, px + Math.cos(i) * 0.08, 1.0, pz + Math.sin(i) * 0.08);
      b.rotation.set(Math.sin(i * 2.1) * 0.5, 0, Math.cos(i * 2.1) * 0.5);
    }
  }

  // ── Wände (seit 29.11.2026, Nutzer: „die Wände sind sehr nackig und langweilig“): Schaumstoff in den Kabinen, Tapete
  // in Flur und Lobby (die Wände sind oben schon gebaut — ihre Materialien bekommen das Muster), eine Lichtleiste unter
  // der Decke rundum und gerahmte Plakate zwischen den Kabinentüren ──
  {
    const schaum = schaumTextur();
    const tapete = tapeteTextur();
    weg.push(schaum, tapete);
    for (const [m, tex, hell] of [[wandM, schaum, 0.62], [flurWand, tapete, 0.55]]) {
      m.color.set("#ffffff");
      m.map = tex;
      m.emissive.set("#ffffff");
      m.emissiveMap = tex;
      m.emissiveIntensity = hell;
      m.needsUpdate = true;
    }
    // Lichtleisten 12 cm unter der Decke, 2 cm vor der Wand: vorn pink, an der Kabinenwand türkis, links gelb
    const leiste = (laenge, farbe, x, z, quer) => kasten(quer ? 0.03 : laenge, 0.045, quer ? laenge : 0.03, basis(farbe), x, KH - 0.12, z);
    leiste(x1 - x0 - 0.6, "#ff3f9e", (x0 + x1) / 2, z1 - 0.035);
    leiste(x1 - x0 - 0.6, "#19d3c5", (x0 + x1) / 2, fz + 0.035);
    leiste(z1 - fz - 0.6, "#ffd23f", x0 + 0.035, (fz + z1) / 2, true);
    // Plakate an der Kabinenwand, je zwischen zwei Türen (Blick in den Flur): Rahmen, davor das Bild
    const PLAKATE = [
      ["SING LAUTER", "die Kabine hält das aus", "#ff3f9e"],
      ["DUETT?", "nur mit Mut", "#19d3c5"],
      ["MIC DROP", "jeden Abend", "#ffd23f"],
      ["KARAOKE", "Kabine 1–4", "#8fd1ff"],
    ];
    const tueren = [...KABINEN].map((k) => k.tuer).sort((a, b) => a - b);
    const luecken = [(x0 + tueren[0] - 0.75) / 2, ...tueren.slice(1).map((tx, i) => (tueren[i] + tx) / 2)];
    luecken.forEach((px, i) => {
      const [titel, unter, farbe] = PLAKATE[i % PLAKATE.length];
      const tex = plakatTextur(titel, unter, farbe);
      weg.push(tex);
      kasten(1.0, 1.38, 0.02, rahmenM, px, 1.72, fz + 0.012);
      teil(new THREE.PlaneGeometry(0.9, 1.27), basis("#ffffff", { map: tex }), px, 1.72, fz + 0.026);
    });
  }

  // Leistung: alles Feste je Material zu einer Form (nicht: Ziele und Durchscheinendes)
  const fest = (o) => o.material !== zielMat && !o.material.transparent;
  weg.push(...verschmelze(g, fest));

  return {
    gruppe: g,
    /** Ziele fürs Fadenkreuz: die Aufzugtür in der Lobby, der Bildschirm je Kabine (userData.k), der Tresen der Bar. */
    ziele: { aufzug, karaoke: karaokeZiele, bar3: bar3Ziel },
    /** Karaoke: die Löcher für das Video (eins je Kabine) und welches gerade offen ist (k oder −1). */
    karaokeLoecher,
    karaokeAn(k) {
      karaokeLoecher.forEach((l, i) => {
        l.visible = i === k;
      });
    },
    /** Tafel in der Lobby neu malen: kabinen = je Kabine das laufende Lied ({ titel }) oder null. */
    tafel,
    /** Jedes Bild. auf: je Kabine, ob jemand an ihrer Tür steht — dann fährt sie auf, sonst wieder zu. */
    update(dt, auf = []) {
      tueren.forEach((t, i) => {
        t.offen += ((auf[i] ? 1 : 0) - t.offen) * Math.min(1, dt * 6);
        t.blatt.position.x = t.zu + t.offen * t.weg;
      });
    },
    dispose() {
      g.removeFromParent();
      for (const x of weg) x.dispose();
      for (const s of schilder) {
        s.mesh.geometry.dispose();
        s.mat.dispose();
        s.tex.dispose();
      }
    },
  };
}
