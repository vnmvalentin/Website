// scene/strasse3d.js — was seit dem 27.11.2026 zusätzlich auf der Straße vor dem Club steht (Wunsch des Nutzers:
// „Straße größer und breiter und mehr Sachen“, die Auswahl ist von mir): Fahrbahn mit Zebrastreifen und einem
// wartenden Taxi, eine Nachtbus-Haltestelle mit Bank, eine Litfaßsäule mit den VIP-Plakaten, ein Fahrradständer,
// ein Kaugummiautomat an der Fassade, ein Mülleimer und eine zweite Laterne.
//
// Alles steht fest und hängt direkt in der Gruppe von aussen3d.js (wird dort verschmolzen). Keine Lampen: Leuchtfarben
// und Lichtflecke. Was im Weg steht, trägt sich in `rechtecke` und `kreise` ein.
import * as THREE from "three";
import { plakatListe, plakatTabelle } from "./vipPlakat.js";

/** Zeichenfläche → Textur (die Farben stimmen nur mit dem richtigen Farbraum). */
function leinwand(w, h, malen) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  malen(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * @param {object} o Helfer aus aussen3d.js: { S (Gehweg), kasten, zyl, teil, basis, matt, std, messing, mastM, fleck,
 *   schrift, rechtecke, kreise, schilder, weg, g }
 */
export function baueStrasse({ S, g, kasten, zyl, teil, basis, matt, std, messing, mastM, fleck, schrift, rechtecke, kreise, schilder, weg }) {
  const mitteX = (S.x0 + S.x1) / 2;
  const breit = S.x1 - S.x0;
  const BORD = S.z1; // Bordsteinkante

  // ── Fahrbahn: Asphalt, Mittelstriche, Zebrastreifen vor der Tür ──
  const BAHN = 7.5;
  kasten(breit + 14, 0.06, BAHN, matt("#17171c", 0.18, { roughness: 1 }), mitteX, -0.14, BORD + 0.3 + BAHN / 2);
  const strichM = basis("#cfcab8");
  for (let x = S.x0 - 5; x < S.x1 + 5; x += 3.2) kasten(1.6, 0.012, 0.14, strichM, x + 0.8, -0.1, BORD + 0.3 + BAHN / 2);
  for (let i = 0; i < 6; i += 1) kasten(0.5, 0.012, BAHN * 0.42, strichM, -1.9 + i * 0.76, -0.1, BORD + 0.5 + BAHN * 0.21);

  // ── Taxi: wartet am Bordstein rechts der Tür ──
  const TX = 5.2;
  const TZ = BORD + 1.55;
  const gelb = std("#f2c21b", { roughness: 0.4, metalness: 0.3, emissive: "#6b5208", emissiveIntensity: 0.55 });
  const glas = matt("#11161f", 0.3, { roughness: 0.2, metalness: 0.6 });
  const reifenM = matt("#0c0c10", 0.2);
  kasten(4.3, 0.62, 1.8, gelb, TX, 0.62, TZ);
  kasten(2.3, 0.6, 1.62, glas, TX - 0.15, 1.23, TZ);
  kasten(2.4, 0.06, 1.7, gelb, TX - 0.15, 1.56, TZ);
  for (const [dx, dz] of [[-1.4, -0.92], [1.4, -0.92], [-1.4, 0.92], [1.4, 0.92]]) {
    const rad = zyl(0.34, 0.34, 0.22, reifenM, TX + dx, 0.2, TZ + dz, 14);
    rad.rotation.x = Math.PI / 2;
  }
  for (const dz of [-0.6, 0.6]) {
    kasten(0.05, 0.16, 0.3, basis("#fff6d8"), TX + 2.16, 0.7, TZ + dz); // Scheinwerfer
    kasten(0.05, 0.14, 0.26, basis("#ff2a2a"), TX - 2.16, 0.72, TZ + dz); // Rücklichter
  }
  kasten(0.7, 0.2, 0.26, basis("#ffe9a0"), TX - 0.15, 1.7, TZ); // Dachzeichen
  const taxi = schrift("TAXI", "#16131a", 0.6);
  taxi.mesh.position.set(TX - 0.15, 1.7, TZ - 0.14);
  taxi.mesh.rotation.y = Math.PI;
  g.add(taxi.mesh);
  schilder.push(taxi);
  fleck(TX + 3.6, TZ, 2.4, "#fff2c8", 0.16);

  // ── Nachtbus-Haltestelle links: Dach auf zwei Pfosten, Rückwand aus Glas, Bank, Schild ──
  const HX = S.x0 + 5.2;
  const HZ = BORD - 0.75;
  const rahmen = matt("#2a2d38", 0.3, { metalness: 0.5, roughness: 0.4 });
  kasten(3.8, 0.1, 1.5, rahmen, HX, 2.55, HZ);
  for (const dx of [-1.8, 1.8]) {
    zyl(0.05, 0.05, 2.5, rahmen, HX + dx, 1.25, HZ + 0.65, 8);
    kreise.push({ x: HX + dx, z: HZ + 0.65, r: 0.12 });
  }
  // Rückwand: milchiges Glas zum Bordstein hin, mit einem Leuchtrand oben
  kasten(3.6, 1.7, 0.04, basis("#19d3c5", { transparent: true, opacity: 0.16, depthWrite: false }), HX, 1.4, HZ + 0.66);
  kasten(3.6, 0.05, 0.05, basis("#19d3c5"), HX, 2.28, HZ + 0.66);
  // Bank: Sitz auf zwei Füßen
  kasten(2.6, 0.08, 0.5, matt("#5a3a22", 0.35, { roughness: 0.8 }), HX, 0.55, HZ + 0.3);
  for (const dx of [-1.0, 1.0]) kasten(0.08, 0.5, 0.4, rahmen, HX + dx, 0.26, HZ + 0.3);
  rechtecke.push({ x0: HX - 1.4, x1: HX + 1.4, z0: HZ - 0.05, z1: HZ + 0.75, umgehen: true });
  // Schild auf einer Tafel, die auf dem Dach steht (vorher schwebte die Schrift frei über der Dachkante)
  kasten(2.9, 0.6, 0.05, rahmen, HX, 2.88, HZ - 0.6);
  const bus = schrift("NACHTBUS N7", "#ffd23f", 2.6);
  bus.mesh.position.set(HX, 2.88, HZ - 0.64);
  bus.mesh.rotation.y = Math.PI;
  g.add(bus.mesh);
  schilder.push(bus);
  fleck(HX, HZ - 0.3, 2.6, "#7ff3ff", 0.14);

  // ── Litfaßsäule mit den beiden VIP-Plakaten rundherum ──
  const LX = S.x0 + 10.4;
  const LZ = BORD - 1.3;
  const plakate = leinwand(1024, 512, (c) => {
    // vier Plakate nebeneinander (zweimal Liste, zweimal Tabelle), jedes 256 breit
    [plakatListe, plakatTabelle, plakatListe, plakatTabelle].forEach((malen, i) => {
      const k = document.createElement("canvas");
      k.width = 600;
      k.height = 840;
      malen(k.getContext("2d"), 600, 840);
      c.drawImage(k, i * 256 + 6, 6, 244, 500);
    });
  });
  weg.push(plakate);
  zyl(0.78, 0.78, 0.3, matt("#2a2d38", 0.3), LX, 0.15, LZ, 20);
  zyl(0.72, 0.72, 2.7, basis("#d8d8e0", { map: plakate }), LX, 1.65, LZ, 28);
  zyl(0.86, 0.78, 0.22, matt("#2a2d38", 0.3), LX, 3.11, LZ, 20);
  teil(new THREE.ConeGeometry(0.5, 0.36, 16), matt("#2a2d38", 0.3), LX, 3.4, LZ);
  kreise.push({ x: LX, z: LZ, r: 0.82 });
  fleck(LX, LZ - 1.3, 2.2, "#ffd9a0", 0.12);

  // ── Fahrradständer an der Fassade rechts: drei Bügel, daran zwei Räder ──
  // (Mitte 1,3 m vor der Wand: die Räder sind 1,7 m lang — bei 0,75 m steckten sie zur Hälfte in der Fassade)
  const FX = 11.0;
  const FZ = S.z0 + 1.3;
  for (let i = 0; i < 3; i += 1) {
    const buegel = teil(new THREE.TorusGeometry(0.42, 0.03, 6, 14, Math.PI), messing, FX + i * 0.9, 0.02, FZ);
    buegel.rotation.y = Math.PI / 2;
  }
  const radM = matt("#0c0c10", 0.2);
  [["#ff3f9e", 0.3, 0.14], ["#19d3c5", 1.2, -0.16]].forEach(([farbe, dx, kipp]) => {
    const rad = new THREE.Group();
    rad.position.set(FX + dx, 0, FZ);
    rad.rotation.z = kipp;
    g.add(rad);
    const lack = matt(farbe, 0.45, { metalness: 0.4, roughness: 0.4 });
    for (const dz of [-0.52, 0.52]) {
      const reifen = teil(new THREE.TorusGeometry(0.33, 0.03, 6, 18), radM, 0, 0.36, dz, rad);
      reifen.rotation.y = Math.PI / 2;
    }
    const stange = (laenge, y, z, neigung) => {
      const s = teil(new THREE.CylinderGeometry(0.02, 0.02, laenge, 6), lack, 0, y, z, rad);
      s.rotation.x = neigung;
    };
    stange(0.95, 0.62, 0, Math.PI / 2); // Oberrohr
    stange(0.62, 0.55, -0.3, 0.55); // Sattelrohr
    stange(0.66, 0.55, 0.3, -0.5); // Gabel
    kasten(0.1, 0.04, 0.24, radM, 0, 0.88, -0.42, rad); // Sattel
    kasten(0.46, 0.03, 0.03, radM, 0, 0.92, 0.46, rad); // Lenker
    // (die Teile eines Rads hängen in seiner eigenen Gruppe: sie wird in aussen3d.js mit verschmolzen)
    rad.userData.verschmelzen = true;
  });
  rechtecke.push({ x0: FX - 0.5, x1: FX + 2.3, z0: S.z0 + 0.1, z1: FZ + 0.95 });

  // ── Kaugummiautomat vor der Fassade links der Schlange: auf einem Ständer, der Kasten 2 cm vor der Wand ──
  // (Die Fassade samt Schildtafel reicht bis z = 14,34 — vorher steckte der Automat zur Hälfte darin.)
  const KX = -9.6;
  const KZ = S.z0 + 0.52; // Mitte des Kastens
  zyl(0.035, 0.035, 0.92, mastM, KX, 0.46, KZ, 8);
  zyl(0.16, 0.18, 0.04, mastM, KX, 0.02, KZ, 12);
  kasten(0.5, 0.7, 0.3, matt("#c22a2a", 0.45), KX, 1.25, KZ);
  teil(new THREE.SphereGeometry(0.24, 14, 10), basis("#bfe8ff", { transparent: true, opacity: 0.35, depthWrite: false }), KX, 1.86, KZ + 0.04);
  [["#ff3f9e", -0.08, 1.78], ["#ffd23f", 0.06, 1.8], ["#19d3c5", 0.0, 1.9], ["#3dff6e", -0.04, 1.86], ["#ff8a1e", 0.1, 1.9]].forEach(([farbe, dx, y]) => teil(new THREE.SphereGeometry(0.06, 8, 6), basis(farbe), KX + dx, y, KZ + 0.06));
  kasten(0.16, 0.1, 0.04, messing, KX, 1.1, KZ + 0.17);
  kreise.push({ x: KX, z: KZ, r: 0.3 });
  // unsichtbares Ziel fürs Fadenkreuz (eigenes Material: so wird es nicht mit anderem verschmolzen)
  const zielM = new THREE.MeshBasicMaterial({ visible: false });
  weg.push(zielM);
  const kaugummiZiel = kasten(0.9, 1.6, 0.7, zielM, KX, 1.5, KZ + 0.2);
  // das Taxi: E öffnet die Fahrt in einen anderen offenen Partykeller (seit 27.11.2026, ui/TaxiWahl.jsx). Eigenes
  // Material: zwei Ziele mit demselben würden zu EINER Form verschmolzen — beide wären als Ziel verloren.
  const taxiM = new THREE.MeshBasicMaterial({ visible: false });
  weg.push(taxiM);
  const taxiZiel = kasten(4.6, 2.0, 2.2, taxiM, TX, 1.0, TZ);

  // ── Mülleimer am Bordstein und eine zweite Laterne rechts ──
  zyl(0.26, 0.22, 0.8, matt("#2f5a3a", 0.35, { metalness: 0.3 }), -2.6, 0.4, BORD - 0.5, 14);
  zyl(0.28, 0.28, 0.06, mastM, -2.6, 0.83, BORD - 0.5, 14);
  kreise.push({ x: -2.6, z: BORD - 0.5, r: 0.3 });
  const L2 = 11.4;
  zyl(0.07, 0.1, 5.2, mastM, L2, 2.6, BORD - 0.25, 10);
  kasten(0.08, 0.08, 1.5, mastM, L2, 5.15, BORD - 0.95);
  kasten(0.5, 0.1, 0.34, basis("#ffd28a"), L2, 5.07, BORD - 1.6);
  fleck(L2, BORD - 1.7, 4.2, "#ffc477", 0.2);
  kreise.push({ x: L2, z: BORD - 0.25, r: 0.16 });
  return { kaugummiZiel, taxiZiel };
}
