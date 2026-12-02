// scene/vipRaeume.js — die drei VIP-Räume als eigener Anbau außen an der linken Hauswand (seit 27.11.2026).
// Erst standen sie als abgetrennte Ecken auf der VIP-Fläche; der Nutzer wollte „eigene Räume … wie die WC-Räume am
// Haus, die man begehen kann“. Der Anbau steht auf Höhe der Empore: unten ein fester Block, darauf drei Zimmer mit
// Wänden, Boden und Decke, je mit einer Tür in der Saalwand zur zweiten VIP-Fläche:
//   hinten   das rote Zimmer: Bett, Andreaskreuz, Gestell mit Peitsche und Handschellen (E: in die Hand nehmen)
//   Mitte    der Whirlpool: man läuft über eine Stufe hinein und steht bis zu den Schultern im Wasser (../ebenen.js poolTief)
//   vorn     das Foyer des Casinos: nach hinten offen zur Halle auf dem Dach der Spielhalle (scene/casino3d.js)
// (Seit Runde 59, 30.11.2026 — Nutzer: „Whirlpool und Gamblingraum tauschen und den Gamblingraum wesentlich
// vergrößern“: Die drei Automaten stehen jetzt mit fünf weiteren im Casino, der Whirlpool ist in die Mitte gezogen.)
// Maße: ../ebenen.js VIP_RAEUME. Die Löcher für die Türen haben die Saalwand (saal.js) und die Außenschale
// (aussen3d.js) — beide aus denselben Maßen.
//
// Keine Flächen aufeinander: Außenwände in Putz, innen davor mit 1 cm Luft die Verkleidung des Zimmers; die Wände
// stehen auf dem Block und stecken oben im Dach. Alles Feste hängt direkt in der Gruppe von oben3d.js und wird dort
// verschmolzen; was sich bewegt (Walzen, Blasen, Wasser, Lichter der Automaten), liegt in einer eigenen Untergruppe.
// Keine Lampen: Leuchtfarben und Lichtflecke.
import * as THREE from "three";
import { KREUZ, VIP_RAEUME, vipTuerZ } from "../ebenen.js";

const ROT = "#b3122e";
const ROT_HELL = "#ff2a4d";

/** Kacheln für den Whirlpool-Raum (hell, türkise Fugen). */
function kachelTextur() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d");
  x.fillStyle = "#1c6f78";
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = "#cfeff2";
  for (const [a, b] of [[1, 1], [33, 1], [1, 33], [33, 33]]) x.fillRect(a, b, 30, 30);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * @param {object} o Helfer aus oben3d.js: { g, kasten, zyl, teil, basis, matt, std, messing, zielMat, fleck, schrift,
 *   schilder, hoch (Boden der Empore), low }
 * @returns {{ ziele: { gestell: THREE.Mesh, bett: THREE.Mesh, maske: THREE.Mesh, kreuz: THREE.Mesh }, update: Function, tuerOffen: Function, dispose: Function }}
 */
export function baueVipRaeume({ g, kasten, zyl, teil, basis, matt, std, messing, zielMat, fleck, schrift, schilder, hoch, low = false }) {
  const V = VIP_RAEUME;
  const [rot, pool, casino] = V.raeume;
  const lebendig = new THREE.Group(); // alles, was sich bewegt (wird nicht verschmolzen)
  g.add(lebendig);
  const geos = [];
  const mats = [];
  const texs = [];
  const neu = (geo, m, x, y, z) => {
    geos.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    lebendig.add(o);
    return o;
  };
  const eigen = (m) => {
    mats.push(m);
    return m;
  };

  // ══ Der Anbau ═════════════════════════════════════════════════════════════════════════════
  const WD = 0.2; // Wandstärke außen und zwischen den Zimmern
  const AX0 = V.x0 - WD; // Außenseite der Rückwand
  const AX1 = V.x1 - 0.02; // 2 cm vor der Außenschale des Hauses (keine Fläche auf ihr)
  const AZ0 = rot.z0 - WD;
  const AZ1 = casino.z1 + WD; // dahinter beginnt die Mauer des Hofs (aussen.js HOF.z0 = 3,4 — sie steht bei 3,1 … 3,4)
  const AXM = (AX0 + AX1) / 2;
  const AZM = (AZ0 + AZ1) / 2;
  const BLOCK = hoch - 0.16; // Oberkante des Blocks unter den Zimmern (die Böden liegen darauf)
  const DECKE = hoch + V.hoch;
  const WAND_OBEN = DECKE + 0.1; // Wände stecken oben im Dach
  const putz = matt("#3b3946", 0.42);
  // Unter den Zimmern stand bis Runde 37 ein fester Block — dort ist jetzt der Spaßraum (scene/spassraum3d.js, seine
  // Decke trägt die Böden). Die Wände stehen auf BLOCK (bündig außen, sie berühren sich nur an der Kante).
  const wandH = WAND_OBEN - BLOCK;
  const wandY = (BLOCK + WAND_OBEN) / 2;
  // Rückwand — seit Runde 59 nur hinter rotem Zimmer und Whirlpool: hinter dem Foyer geht es in die Halle des Casinos
  kasten(WD, wandH, casino.z0 - AZ0, putz, V.x0 - WD / 2, wandY, (AZ0 + casino.z0) / 2);
  const quer = (z0, z1) => kasten(AX1 - V.x0, wandH, z1 - z0, putz, (V.x0 + AX1) / 2, wandY, (z0 + z1) / 2);
  quer(AZ0, rot.z0); // Stirnwand hinten
  quer(rot.z1, pool.z0); // zwischen rotem Zimmer und Whirlpool
  quer(pool.z1, casino.z0); // zwischen Whirlpool und Foyer
  quer(casino.z1, AZ1); // Stirnwand vorn (zum Hof)
  // Dach: 2 cm über die Wände hinaus, damit seine Kanten nicht mit ihnen in einer Ebene liegen
  kasten(AX1 - AX0 + 0.04, 0.22, AZ1 - AZ0 + 0.04, matt("#1a1820", 0.3), AXM - 0.02, DECKE + 0.11, AZM);
  // außen ein Leuchtband unter der Dachkante (zum Hof und nach hinten), damit man den Anbau nachts sieht
  kasten(AX1 - AX0 - 0.2, 0.06, 0.04, basis("#ff3f9e"), AXM, DECKE - 0.25, AZ1 + 0.03);
  // (hinten nur bis zum Foyer — dort ist die Öffnung zur Halle)
  kasten(0.04, 0.06, casino.z0 - AZ0 - 0.2, basis("#ff3f9e"), AX0 - 0.03, DECKE - 0.25, (AZ0 + casino.z0) / 2);

  /**
   * Ein Zimmer: Boden, Verkleidung an allen vier Wänden (zur Saalwand hin mit Türloch), Lichtfeld an der Decke, Tür
   * wie beim WC (scene/saal.js): ein Leuchtrahmen AUF der Saalwand und ein Türblatt davor, das zur Seite fährt, sobald
   * jemand davor oder dahinter steht. Schild darüber. bodenM, wandM: Materialien; farbe: Leuchtfarbe.
   * (Bis 27.11.2026 steckten Pfosten und Sturz in der Laibung — ihre Flächen lagen genau auf den Kanten der Wände
   * und flackerten.)
   */
  const blaetter = [];
  const blattM = eigen(new THREE.MeshStandardMaterial({ color: "#1d1b26", roughness: 0.5, metalness: 0.3, emissive: "#1d1b26", emissiveIntensity: 0.4 }));
  // offenHinten: ohne Verkleidung an der Rückwand (das Foyer des Casinos geht dort in die Halle über)
  const zimmer = (r, bodenM, wandM, farbe, offenHinten = false) => {
    const zc = vipTuerZ(r);
    const lang = r.z1 - r.z0;
    // Boden (liegt im Block auf und reicht bis an die Außenschale)
    kasten(AX1 - V.x0, 0.2, lang, bodenM, (V.x0 + AX1) / 2, hoch - 0.1, (r.z0 + r.z1) / 2);
    // Verkleidung, 1 cm vor den Wänden: Rückwand, die beiden Seiten, vorn um die Tür herum
    const vy = hoch + (V.hoch - 0.01) / 2;
    const vh = V.hoch - 0.01;
    const vorn = V.x1 - 0.045; // Innenseite der Verkleidung vorn
    if (!offenHinten) kasten(0.03, vh, lang - 0.08, wandM, V.x0 + 0.025, vy, (r.z0 + r.z1) / 2);
    for (const [z, s] of [[r.z0, 1], [r.z1, -1]]) kasten(vorn - V.x0 - 0.01, vh, 0.03, wandM, (V.x0 + 0.01 + vorn) / 2, vy, z + s * 0.025);
    const TB = V.tuerB / 2;
    kasten(0.03, vh, zc - TB - (r.z0 + 0.04), wandM, vorn + 0.015, vy, (r.z0 + 0.04 + zc - TB) / 2);
    kasten(0.03, vh, r.z1 - 0.04 - (zc + TB), wandM, vorn + 0.015, vy, (zc + TB + r.z1 - 0.04) / 2);
    kasten(0.03, hoch + vh - (hoch + V.tuerH), 2 * TB, wandM, vorn + 0.015, (hoch + V.tuerH + hoch + vh) / 2, zc);
    // Schwelle über die Fuge zwischen Zimmerboden und Empore: 1 cm höher als beide Böden und 1 cm schmaler als das
    // Türloch — so liegt keine ihrer Flächen auf einer anderen
    kasten(-19.95 - (vorn - 0.02), 0.19, V.tuerB - 0.02, matt("#1c1a22", 0.3), (vorn - 0.02 - 19.95) / 2, hoch - 0.085, zc);
    // Leuchtrahmen auf der Saalwand (3,5 cm vor ihr, wie beim WC): zwei Pfosten neben dem Loch, ein Balken darüber
    const rahmen = basis(farbe);
    const RX = -19.95;
    for (const s of [-1, 1]) kasten(0.03, V.tuerH + 0.06, 0.06, rahmen, RX, hoch + (V.tuerH + 0.06) / 2, zc + s * (TB + 0.1));
    kasten(0.03, 0.06, V.tuerB + 0.3, rahmen, RX, hoch + V.tuerH + 0.06, zc);
    // Türblatt davor (vor dem Rahmen, damit es beim Aufschieben an ihm vorbeigleitet); fährt nach −z zur Seite
    const blatt = new THREE.Mesh(new THREE.BoxGeometry(0.06, V.tuerH, V.tuerB + 0.1), blattM);
    geos.push(blatt.geometry);
    blatt.position.set(-19.9, hoch + V.tuerH / 2, zc);
    const streifen = new THREE.Mesh(new THREE.BoxGeometry(0.02, V.tuerH - 0.3, 0.05), eigen(new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false })));
    geos.push(streifen.geometry);
    streifen.position.set(0.035, 0, V.tuerB / 2 - 0.12);
    blatt.add(streifen);
    lebendig.add(blatt);
    // Platz in der Liste = Platz des Zimmers in VIP_RAEUME.raeume — danach fragen saalSzene.js (update: tueren[i]) und
    // tuerOffen(i). (Runde 59 baute die Zimmer in der Reihenfolge rot, Foyer, Whirlpool und hängte die Blätter in
    // DIESER Reihenfolge an: Wer vor dem Whirlpool stand, öffnete die Casino-Tür und umgekehrt — Nutzer, 1.12.2026.)
    blaetter[V.raeume.indexOf(r)] = { blatt, zc, offen: 0 };
    // Schild über der Tür, an der Saalwand
    const s = schrift(r.name, farbe, Math.min(2.0, 0.24 * r.name.length));
    s.mesh.position.set(-19.915, hoch + V.tuerH + 0.33, zc);
    s.mesh.rotation.y = Math.PI / 2;
    g.add(s.mesh);
    schilder.push(s);
    // Lichtfeld an der Decke und ein Schein auf dem Boden
    kasten(2.2, 0.02, 0.6, basis(farbe), (V.x0 + V.x1) / 2, DECKE - 0.02, zc);
    fleck((V.x0 + V.x1) / 2, hoch + 0.02, zc, 2.8, farbe, 0.16);
    return zc;
  };

  // ══ Rotes Zimmer ══════════════════════════════════════════════════════════════════════════
  const samtM = matt(ROT, 0.5, { roughness: 0.95 });
  const rz = zimmer(rot, matt("#3a0610", 0.35, { roughness: 1 }), samtM, ROT_HELL);
  const WANDHINTEN = V.x0 + 0.04; // Oberfläche der Verkleidung an der Rückwand
  // Steppung: Knöpfe im Rautenmuster auf der Rückwand
  const knopfM = matt("#3a0610", 0.4, { roughness: 0.6 });
  for (let i = 0; i < Math.floor((rot.z1 - rot.z0 - 0.4) / 0.47); i += 1) for (let j = 0; j < 4; j += 1) zyl(0.035, 0.035, 0.02, knopfM, WANDHINTEN + 0.01, hoch + 0.45 + j * 0.56 + (i % 2) * 0.28, rot.z0 + 0.3 + i * 0.47, 8).rotation.z = Math.PI / 2;
  // rote Lichtleisten oben an Rück- und Seitenwänden
  kasten(0.04, 0.05, rot.z1 - rot.z0 - 0.2, basis(ROT_HELL), WANDHINTEN + 0.03, DECKE - 0.12, rz);
  for (const [z, s] of [[rot.z0 + 0.04, 1], [rot.z1 - 0.04, -1]]) kasten(V.x1 - V.x0 - 0.4, 0.05, 0.04, basis(ROT_HELL), (V.x0 + V.x1) / 2, DECKE - 0.12, z + s * 0.03);
  // Bett an der Rückwand: Gestell, Matratze in rotem Satin, Kopfteil, zwei Kissen, vier Pfosten mit Ösen
  const bt = V.bett;
  const bx = (bt.x0 + bt.x1) / 2;
  const bz = (bt.z0 + bt.z1) / 2;
  const blg = bt.x1 - bt.x0;
  const bbr = bt.z1 - bt.z0;
  const schwarzM = matt("#0d0b10", 0.3, { roughness: 0.5 });
  kasten(blg, 0.3, bbr, schwarzM, bx, hoch + 0.15, bz);
  kasten(blg - 0.12, 0.2, bbr - 0.12, std(ROT_HELL, { roughness: 0.3, metalness: 0.2, emissive: ROT, emissiveIntensity: 0.55 }), bx, hoch + 0.4, bz);
  kasten(0.14, 1.15, bbr, schwarzM, bt.x0 + 0.2, hoch + 0.575, bz); // Kopfteil
  for (const s of [-1, 1]) {
    // Kissen: 1 cm über der Matratze (Unterseite nie in ihrer Fläche), beim breiten Bett weiter auseinander
    kasten(0.46, 0.14, 0.7, schwarzM, bt.x0 + 0.58, hoch + 0.58, bz + s * Math.min(0.62, bbr / 2 - 0.45));
    for (const px of [bt.x0 + 0.3, bt.x1 - 0.08]) {
      zyl(0.05, 0.05, 1.5, messing, px, hoch + 0.75, bz + s * (bbr / 2 + 0.07), 10);
      const oese = teil(new THREE.TorusGeometry(0.07, 0.016, 6, 14), messing, px, hoch + 1.42, bz + s * (bbr / 2 + 0.07));
      oese.rotation.y = Math.PI / 2;
    }
  }
  // Andreaskreuz an der hinteren Seitenwand (zeigt ins Zimmer): zwei gekreuzte Balken, an den Enden Manschetten
  // (Maße seit 27.11.2026 in ebenen.js KREUZ: daran richten sich auch die Hände dessen, der festgemacht ist)
  const kx = KREUZ.kx;
  const ky = hoch + KREUZ.y;
  const kz = KREUZ.wandZ; // Oberfläche der Verkleidung
  [-1, 1].forEach((s, i) => {
    const balken = kasten(0.2, KREUZ.balken * 2, 0.1, schwarzM, kx, ky, kz + 0.06 + i * 0.105);
    balken.rotation.z = s * KREUZ.winkel;
    for (const e of [-1, 1]) teil(new THREE.TorusGeometry(0.085, 0.022, 6, 14), messing, kx - e * KREUZ.arm * Math.sin(s * KREUZ.winkel), ky + e * KREUZ.arm * Math.cos(s * KREUZ.winkel), kz + KREUZ.manschZ);
  });
  // unsichtbar vor dem Kreuz: E macht einen dort fest (Server pk:kreuz). Flach und dicht am Kreuz — die Kamera sitzt
  // 30 cm vor der Figur und darf nie im Ziel stecken
  const kreuzZiel = kasten(1.7, 2.4, 0.26, zielMat, kx, hoch + 1.3, kz + 0.33);
  // zwei Kerzenständer neben dem Kreuz (Flamme leuchtet, flackert nicht)
  for (const x of [kx - 1.0, kx + 1.0]) {
    zyl(0.03, 0.09, 1.1, messing, x, hoch + 0.57, kz + 0.3, 8);
    zyl(0.035, 0.035, 0.22, matt("#f2e9d8", 0.5), x, hoch + 1.23, kz + 0.3, 8);
    teil(new THREE.ConeGeometry(0.03, 0.09, 6), basis("#ffb347"), x, hoch + 1.39, kz + 0.3);
  }
  // Gestell an der vorderen Seitenwand: Leiste mit Haken, daran eine Peitsche und ein Paar Handschellen
  const gz = rot.z1 - 0.04; // Oberfläche der Verkleidung
  const gx = -22.4;
  kasten(1.3, 0.07, 0.05, messing, gx, hoch + 1.75, gz - 0.03);
  zyl(0.025, 0.03, 0.34, schwarzM, gx - 0.35, hoch + 1.55, gz - 0.08, 8);
  const riemen = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.06, -0.4, 0), new THREE.Vector3(0.24, -0.62, 0), new THREE.Vector3(0.4, -0.38, 0), new THREE.Vector3(0.36, -0.08, 0)]);
  teil(new THREE.TubeGeometry(riemen, 20, 0.013, 6), matt("#2a0a10", 0.4, { roughness: 0.7 }), gx - 0.35, hoch + 1.38, gz - 0.08);
  const stahlM = std("#c9ccd4", { metalness: 0.85, roughness: 0.25, emissive: "#5a5d66", emissiveIntensity: 0.5 });
  for (const s of [-1, 1]) teil(new THREE.TorusGeometry(0.075, 0.016, 6, 16), stahlM, gx + 0.38 + s * 0.11, hoch + 1.5, gz - 0.08);
  for (let i = 0; i < 3; i += 1) teil(new THREE.TorusGeometry(0.022, 0.008, 5, 8), stahlM, gx + 0.38, hoch + 1.6 + i * 0.045, gz - 0.08).rotation.y = (i % 2) * (Math.PI / 2);
  const gestell = kasten(1.5, 1.2, 0.4, zielMat, gx, hoch + 1.4, gz - 0.22);
  gestell.userData.gestell = true;
  // Ledermaske an einem eigenen Haken rechts vom Gestell (seit 27.11.2026, Server keller.js KOPF_ORT — Lage gleich
  // halten): glänzend schwarze Haube mit Augenringen und Reißverschluss vor dem Mund. E setzt sie auf bzw. ab.
  const mx = gx + 1.1;
  const lederM = std("#151217", { roughness: 0.22, metalness: 0.25, emissive: "#1c0b10", emissiveIntensity: 0.7 });
  kasten(0.08, 0.08, 0.02, messing, mx, hoch + 1.78, gz - 0.01);
  zyl(0.012, 0.012, 0.16, messing, mx, hoch + 1.74, gz - 0.09, 6).rotation.x = Math.PI / 2;
  const haubeG = new THREE.SphereGeometry(0.15, 16, 12);
  const haube = teil(haubeG, lederM, mx, hoch + 1.5, gz - 0.21);
  haube.scale.set(1, 1.22, 0.92);
  for (const s of [-1, 1]) teil(new THREE.TorusGeometry(0.033, 0.009, 6, 12), stahlM, mx + s * 0.055, hoch + 1.55, gz - 0.344);
  kasten(0.1, 0.014, 0.012, stahlM, mx, hoch + 1.42, gz - 0.345);
  // (bis auf Augenhöhe: wer davorsteht, schaut aus 2,25 m geradeaus darüber hinweg)
  const maskeZiel = kasten(0.55, 1.4, 0.36, zielMat, mx, hoch + 1.65, gz - 0.25);
  // unsichtbar über der Matratze: E legt einen aufs Bett (seit 27.11.2026, Server pk:bett)
  const bettZiel = kasten(blg, 1.1, bbr, zielMat, bx, hoch + 0.95, bz);
  fleck(bx + 0.6, hoch + 0.03, bz, 2.2, ROT_HELL, 0.2);
  // Sessel in der hinteren Ecke (Thron aus rotem Samt mit hoher Lehne und Messingfüßen), daneben ein Beistelltisch
  const se = V.sessel;
  const sx = (se.x0 + se.x1) / 2;
  const sz = (se.z0 + se.z1) / 2;
  const sessM = matt(ROT, 0.55, { roughness: 0.9 });
  kasten(se.x1 - se.x0 - 0.1, 0.25, se.z1 - se.z0 - 0.2, sessM, sx + 0.05, hoch + 0.5, sz);
  kasten(0.18, 1.6, se.z1 - se.z0, sessM, se.x0 + 0.09 + 0.02, hoch + 0.9, sz); // Lehne (2 cm vor der Verkleidung)
  for (const s of [-1, 1]) kasten(se.x1 - se.x0 - 0.2, 0.3, 0.1, sessM, sx + 0.1, hoch + 0.78, sz + s * ((se.z1 - se.z0) / 2 - 0.05));
  for (const [dx, dz] of [[-0.4, -0.38], [0.4, -0.38], [-0.4, 0.38], [0.4, 0.38]]) zyl(0.03, 0.02, 0.37, messing, sx + dx, hoch + 0.185, sz + dz, 6);
  zyl(0.25, 0.25, 0.04, schwarzM, se.x1 + 0.45, hoch + 0.6, se.z1 - 0.1, 16);
  zyl(0.04, 0.12, 0.58, messing, se.x1 + 0.45, hoch + 0.29, se.z1 - 0.1, 8);
  // Teppich vor dem Bett und eine zweite rote Lichtleiste quer an der Decke
  kasten(3.2, 0.012, rot.z1 - rot.z0 - 1.6, matt("#5a0a18", 0.4, { roughness: 1 }), -22.4, hoch + 0.006, (rot.z0 + rot.z1) / 2);
  kasten(V.x1 - V.x0 - 0.4, 0.03, 0.06, basis(ROT_HELL), (V.x0 + V.x1) / 2, DECKE - 0.04, rot.z0 + 2.0);

  // ══ Foyer des Casinos (Runde 59) — Preisschalter, Halle und Spiele baut scene/casino3d.js ══════════════════════
  // (Boden im Rot des Casino-Teppichs, Wände dunkelrot; nach hinten offen)
  zimmer(casino, matt("#3a0a16", 0.3, { roughness: 0.95 }), matt("#4a0f1c", 0.35, { roughness: 0.9 }), "#ffd23f", true);

  // ══ Whirlpool ═════════════════════════════════════════════════════════════════════════════
  const kTex = kachelTextur();
  kTex.repeat.set(8, 5);
  texs.push(kTex);
  const kachelM = eigen(new THREE.MeshStandardMaterial({ map: kTex, emissive: "#ffffff", emissiveMap: kTex, emissiveIntensity: 0.32, roughness: 0.4 }));
  const bodenTex = kachelTextur();
  bodenTex.repeat.set(8, 6);
  texs.push(bodenTex);
  const bodenM = eigen(new THREE.MeshStandardMaterial({ map: bodenTex, emissive: "#ffffff", emissiveMap: bodenTex, emissiveIntensity: 0.22, roughness: 0.3 }));
  zimmer(pool, bodenM, kachelM, "#7ff3ff");
  const P = V.pool;
  // Rand: flacher weißer Ring, darauf eine leuchtende Kante
  const rand = teil(new THREE.TorusGeometry(P.r + 0.05, 0.11, 8, 40), matt("#e9edf2", 0.55, { roughness: 0.35 }), P.x, hoch + 0.07, P.z);
  rand.rotation.x = Math.PI / 2;
  const kante = teil(new THREE.TorusGeometry(P.r - 0.08, 0.02, 6, 40), basis("#7ff3ff"), P.x, hoch + 0.11, P.z);
  kante.rotation.x = Math.PI / 2;
  // Haltegriff am Rand und ein Sektkühler daneben
  zyl(0.02, 0.02, 0.7, messing, P.x + P.r + 0.02, hoch + 0.5, P.z - 0.5, 8);
  zyl(0.02, 0.02, 0.7, messing, P.x + P.r + 0.02, hoch + 0.5, P.z + 0.5, 8);
  kasten(0.04, 0.04, 1.04, messing, P.x + P.r + 0.02, hoch + 0.86, P.z);
  zyl(0.14, 0.1, 0.24, std("#c9ccd4", { metalness: 0.8, roughness: 0.25, emissive: "#5a5d66", emissiveIntensity: 0.5 }), P.x - P.r + 0.25, hoch + 0.3, P.z - 0.9, 12);
  // zwei Liegen an der Rückwand
  for (const dz of [-0.85, 0.85]) {
    kasten(0.7, 0.3, 0.6, matt("#e9e4d8", 0.35), V.x0 + 0.55, hoch + 0.15, P.z + dz);
    kasten(0.12, 0.5, 0.6, matt("#e9e4d8", 0.35), V.x0 + 0.17, hoch + 0.45, P.z + dz);
  }
  // Wasser: leuchtende Scheibe knapp über dem Boden, atmet langsam
  const wasserM = eigen(new THREE.MeshBasicMaterial({ color: "#19d3c5", transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false }));
  const wasser = neu(new THREE.CircleGeometry(P.r - 0.06, 40), wasserM, P.x, hoch + 0.06, P.z);
  wasser.rotation.x = -Math.PI / 2;
  // Blasen: steigen an zufälligen Stellen aus dem Wasser und platzen knapp darüber
  const BLASEN = low ? 30 : 70;
  const bpos = new Float32Array(BLASEN * 3);
  const btempo = new Float32Array(BLASEN);
  const setzeBlase = (i, oben = false) => {
    const w = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * (P.r - 0.2);
    bpos[i * 3] = P.x + Math.cos(w) * r;
    bpos[i * 3 + 1] = hoch + 0.06 + (oben ? Math.random() * 0.3 : 0);
    bpos[i * 3 + 2] = P.z + Math.sin(w) * r;
    btempo[i] = 0.25 + Math.random() * 0.5;
  };
  for (let i = 0; i < BLASEN; i += 1) setzeBlase(i, true);
  const blasenGeo = new THREE.BufferGeometry();
  blasenGeo.setAttribute("position", new THREE.BufferAttribute(bpos, 3));
  geos.push(blasenGeo);
  const blasen = new THREE.Points(blasenGeo, eigen(new THREE.PointsMaterial({ color: "#eaffff", size: 0.07, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false })));
  blasen.frustumCulled = false;
  lebendig.add(blasen);

  return {
    ziele: { gestell, bett: bettZiel, maske: maskeZiel, kreuz: kreuzZiel },
    /** Wie weit die Tür von Zimmer i offen ist (0 … 1) — saalSzene.js blendet das Casino nur bei geschlossener Tür aus. */
    tuerOffen: (i) => blaetter[i]?.offen || 0,
    /** tueren: je VIP-Tür, ob gerade jemand davor oder dahinter steht (dann fährt das Blatt zur Seite). */
    update(dt, time, tueren = []) {
      blaetter.forEach((b, i) => {
        b.offen += ((tueren[i] ? 1 : 0) - b.offen) * Math.min(1, dt * 7);
        b.blatt.position.z = b.zc - b.offen * (V.tuerB + 0.12);
      });
      for (let i = 0; i < BLASEN; i += 1) {
        bpos[i * 3 + 1] += btempo[i] * dt;
        if (bpos[i * 3 + 1] > hoch + 0.42) setzeBlase(i);
      }
      blasenGeo.attributes.position.needsUpdate = true;
      wasserM.opacity = 0.74 + 0.08 * Math.sin(time * 2.3);
    },
    dispose() {
      for (const x of geos) x.dispose();
      for (const x of mats) x.dispose();
      for (const x of texs) x.dispose();
    },
  };
}
