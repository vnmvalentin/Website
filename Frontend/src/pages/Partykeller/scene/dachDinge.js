// scene/dachDinge.js — was seit Runde 55 auf der Dachterrasse steht (Nutzer 29.11.2026: „mehr Sachen für die
// Dachterrasse … ist ziemlich langweilig momentan oben“): die Feuerschale mit drei Bänken und einer Dose Marshmallows,
// der Teppich mit acht Kissen für die Flaschendreh-Runde (die Flasche selbst baut scene/saal.js aus ../bar.js
// FLASCHEN), das Teleskop an der Brüstung, die Raketenrampe, Lichterketten über dem Deck und Pflanzkübel.
// Lage und Regeln: ../dachSpiele.js. Gebaut wird mit den Helfern von scene/oben3d.js (Materialien werden dort geteilt
// und verschmolzen). Keine neuen Lichter: Flammen, Glut, Birnen leuchten selbst. Keine Flächen aufeinander: Teppich
// 8 mm über dem Deck, Kissen darauf, Bankbretter auf ihren Beinen; die Ketten hängen frei zwischen ihren Masten.
import * as THREE from "three";
import { BAENKE, DACH_KUEBEL, DACH_RUNDE, FEUERSCHALE, MARSH, MARSH_DOSE, RAMPE, TELESKOP } from "../dachSpiele.js";
import { SITZE } from "../bar.js";
import { schrift } from "./aussen3d.js";
import { verschmelze } from "./verschmelzen.js";

/** Höhe des Teleskopkopfs über dem Deck (die Blobs sind gut zwei Meter groß: Augenhöhe 2,25 in der Ich-Sicht). */
const KOPF_H = 2.25;
/**
 * Blickpunkt durchs Teleskop und Richtung des Rohrs (Weltkoordinaten; H = Höhe des Decks): der Kopf dreht erst um
 * die Senkrechte (blick), dann nach oben (neigung). Die Kamera sitzt vor der Öffnung des Rohrs — am Okular sähe sie
 * nur das Innere des eigenen Rohrs (erstes Prüfbild: schwarz).
 */
export function teleskopAuge(H, ziel = { auge: new THREE.Vector3(), richtung: new THREE.Vector3() }) {
  const n = TELESKOP.neigung;
  const b = TELESKOP.blick;
  ziel.richtung.set(Math.sin(b) * Math.cos(n), Math.sin(n), Math.cos(b) * Math.cos(n));
  ziel.auge.set(TELESKOP.x, H + KOPF_H, TELESKOP.z).addScaledVector(ziel.richtung, 0.85);
  return ziel;
}

/**
 * @param {{ g: THREE.Group, H: number, teil, kasten, zyl, basis, matt, std, fleck, weg: any[], zielMat: THREE.Material,
 *   schilder: any[], low?: boolean }} h — Helfer aus oben3d.js; H = Höhe des Terrassenbodens
 * → { ziele: { sitze, dose, teleskop, rampe }, frei: Objekte, die nicht verschmolzen werden dürfen, update, abschuss }
 */
export function baueDachDinge({ g, H, teil, kasten, zyl, basis, matt, std, fleck, weg, zielMat, schilder, low = false }) {
  const frei = []; // bewegt sich, flackert oder ist eine Instanz-Wolke: nicht verschmelzen
  const holz = matt("#5a3b22", 0.38, { roughness: 0.7 });
  const holzHell = matt("#7a5434", 0.4, { roughness: 0.7 });
  const eisen = matt("#2b2a30", 0.3, { metalness: 0.5, roughness: 0.5 });
  const sitzZiele = [];
  const zielBox = (w, h, d, x, y, z, daten = {}) => {
    const o = kasten(w, h, d, zielMat, x, y, z);
    Object.assign(o.userData, daten);
    return o;
  };
  // Nummern der Dach-Plätze in SITZE (hinter Sofas und Schwimmtieren)
  const dachPlaetze = SITZE.map((s, i) => (s.dach ? i : -1)).filter((i) => i >= 0);

  // ── Feuerschale: Schale auf drei Beinen, Glut, Scheite, Flammen; Lichtschein auf dem Deck ──
  const F = FEUERSCHALE;
  const schaleM = matt("#5a321c", 0.35, { roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide });
  const schale = teil(new THREE.CylinderGeometry(F.r + 0.02, 0.48, 0.3, 28, 1, true), schaleM, F.x, H + 0.57, F.z);
  frei.push(schale); // (DoubleSide — eigenes Material, nicht mit dem Rest verschmelzen)
  teil(new THREE.CylinderGeometry(0.48, 0.48, 0.03, 24), schaleM, F.x, H + 0.415, F.z);
  for (let i = 0; i < 3; i += 1) {
    const w = (i / 3) * Math.PI * 2 + 0.4;
    const bein = zyl(0.035, 0.035, 0.46, eisen, F.x + Math.sin(w) * 0.42, H + 0.21, F.z + Math.cos(w) * 0.42, 8);
    bein.rotation.set(Math.cos(w) * 0.25, 0, -Math.sin(w) * 0.25);
  }
  teil(new THREE.CircleGeometry(F.r - 0.04, 28), basis("#ff6a1f"), F.x, H + 0.6, F.z).rotation.x = -Math.PI / 2;
  const scheitM = matt("#3a2414", 0.45);
  for (let i = 0; i < 3; i += 1) {
    const s = zyl(0.065, 0.075, 0.95, scheitM, F.x, H + 0.68, F.z, 10);
    s.rotation.set(Math.PI / 2, (i / 3) * Math.PI, 0.12);
  }
  const flammenFarben = ["#ff6a1f", "#ff8a2a", "#ffb52e", "#ffd15a", "#ffe9a0"];
  const flammen = flammenFarben.map((farbe, i) => {
    const w = i * 2.4;
    const r = i === 4 ? 0 : 0.22;
    const f = teil(new THREE.ConeGeometry(0.26 - i * 0.03, 0.9 - i * 0.06, 9), basis(farbe, { transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }), F.x + Math.sin(w) * r, H + 1.05, F.z + Math.cos(w) * r);
    frei.push(f);
    return f;
  });
  const schein = fleck(F.x, H + 0.012, F.z, 3.4, "#ff9a3d", 0.3);
  frei.push(schein);
  // drei Bänke ringsum (Lehne nach außen); je Platz ein Ziel zum Hinsetzen
  BAENKE.forEach((w) => {
    const b = new THREE.Group();
    b.position.set(F.x + Math.sin(w) * F.bank, H, F.z + Math.cos(w) * F.bank);
    b.rotation.y = w; // lokale x = entlang der Bank, lokale z = nach außen
    g.add(b);
    kasten(1.6, 0.06, 0.42, holzHell, 0, 0.42, 0.02, b);
    for (const x of [-0.66, 0.66]) kasten(0.08, 0.39, 0.36, holz, x, 0.195, 0.02, b);
    const lehne = kasten(1.6, 0.34, 0.05, holzHell, 0, 0.72, 0.27, b);
    lehne.rotation.x = 0.16;
    for (const x of [-0.66, 0.66]) kasten(0.07, 0.42, 0.06, holz, x, 0.66, 0.24, b);
    weg.push(...verschmelze(b));
  });
  dachPlaetze.filter((i) => SITZE[i].feuer).forEach((platz) => {
    const s = SITZE[platz];
    sitzZiele.push(zielBox(0.75, 1.1, 0.7, s.x, H + 0.6, s.z, { platz }));
  });

  // ── Marshmallows: Kiste, darauf die Dose mit Spießen ──
  const M = MARSH_DOSE;
  kasten(0.56, 0.46, 0.5, holz, M.x, H + 0.23, M.z);
  const etikettC = document.createElement("canvas");
  etikettC.width = 256;
  etikettC.height = 64;
  {
    const c = etikettC.getContext("2d");
    c.fillStyle = "#ff7fbf";
    c.fillRect(0, 0, 256, 64);
    c.fillStyle = "#ffffff";
    for (let i = 0; i < 8; i += 1) c.fillRect(i * 32 + 4, 6, 14, 10);
    c.font = '900 30px Rubik, "Arial Black", sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("MARSHMALLOWS", 128, 42, 240);
  }
  const etikett = new THREE.CanvasTexture(etikettC);
  etikett.colorSpace = THREE.SRGBColorSpace;
  weg.push(etikett);
  zyl(0.14, 0.14, 0.24, std("#ffffff", { map: etikett, emissive: "#ffffff", emissiveMap: etikett, emissiveIntensity: 0.35 }), M.x - 0.08, H + 0.585, M.z, 20);
  zyl(0.145, 0.145, 0.02, matt("#e9e4d8", 0.35), M.x - 0.08, H + 0.715, M.z, 20);
  // ein Becher mit Spießen daneben
  zyl(0.06, 0.05, 0.14, matt("#2b6b7a", 0.4), M.x + 0.15, H + 0.53, M.z + 0.05, 12);
  for (let i = 0; i < 4; i += 1) {
    const sp = zyl(0.008, 0.008, 0.42, matt("#b9a27a", 0.35), M.x + 0.15 + Math.sin(i * 1.7) * 0.02, H + 0.66, M.z + 0.05 + Math.cos(i * 1.7) * 0.02, 5);
    sp.rotation.set(Math.sin(i * 2.3) * 0.18, 0, Math.cos(i * 2.3) * 0.18);
  }
  const doseZiel = zielBox(0.9, 1.4, 0.9, M.x, H + 0.7, M.z);

  // ── Teppich mit acht Kissen (die Flasche liegt in der Mitte: scene/saal.js) ──
  const R = DACH_RUNDE;
  const tepC = document.createElement("canvas");
  tepC.width = tepC.height = 256;
  {
    const c = tepC.getContext("2d");
    const ringe = ["#2a1838", "#ff3f9e", "#2a1838", "#19d3c5", "#3a2450", "#ffd23f", "#2a1838", "#8fd1ff", "#3a2450"];
    ringe.forEach((farbe, i) => {
      c.fillStyle = farbe;
      c.beginPath();
      c.arc(128, 128, 128 - i * 14, 0, Math.PI * 2);
      c.fill();
    });
    // Zacken am Rand wie bei einem Kelim
    c.fillStyle = "#ffd23f";
    for (let i = 0; i < 24; i += 1) {
      const w = (i / 24) * Math.PI * 2;
      c.beginPath();
      c.moveTo(128 + Math.cos(w) * 116, 128 + Math.sin(w) * 116);
      c.lineTo(128 + Math.cos(w + 0.12) * 102, 128 + Math.sin(w + 0.12) * 102);
      c.lineTo(128 + Math.cos(w - 0.12) * 102, 128 + Math.sin(w - 0.12) * 102);
      c.fill();
    }
  }
  const tepTex = new THREE.CanvasTexture(tepC);
  tepTex.colorSpace = THREE.SRGBColorSpace;
  weg.push(tepTex);
  teil(new THREE.CircleGeometry(R.teppich, 40), std("#ffffff", { map: tepTex, emissive: "#ffffff", emissiveMap: tepTex, emissiveIntensity: 0.28, roughness: 1 }), R.x, H + 0.008, R.z).rotation.x = -Math.PI / 2;
  const kissenFarben = ["#ff3f9e", "#19d3c5", "#ffd23f", "#8fd1ff"];
  dachPlaetze.filter((i) => SITZE[i].ecke === R.ecke).forEach((platz, n) => {
    const s = SITZE[platz];
    const k = teil(new THREE.SphereGeometry(1, 16, 10), matt(kissenFarben[n % kissenFarben.length], 0.32, { roughness: 0.95 }), s.x, H + 0.075, s.z);
    k.scale.set(0.34, 0.07, 0.34);
    sitzZiele.push(zielBox(0.75, 1.0, 0.75, s.x, H + 0.5, s.z, { platz }));
  });

  // ── Teleskop an der vorderen Brüstung: Stativ, Rohr (zeigt über die Luke hinaus), Okular hinten ──
  const T = TELESKOP;
  const messing = std("#c9982f", { metalness: 0.7, roughness: 0.35, emissive: "#6b4d12", emissiveIntensity: 0.5 });
  const rohrM = matt("#1f2a44", 0.35, { metalness: 0.4, roughness: 0.4 });
  for (let i = 0; i < 3; i += 1) {
    const w = (i / 3) * Math.PI * 2;
    const bein = zyl(0.025, 0.025, KOPF_H + 0.05, eisen, T.x + Math.sin(w) * 0.3, H + KOPF_H / 2 - 0.05, T.z + Math.cos(w) * 0.3, 6);
    bein.rotation.set(Math.cos(w) * 0.13, 0, -Math.sin(w) * 0.13);
  }
  const kopf = new THREE.Group();
  kopf.position.set(T.x, H + KOPF_H, T.z);
  kopf.rotation.order = "YXZ";
  kopf.rotation.y = T.blick;
  kopf.rotation.x = -T.neigung; // Rohr zeigt nach lokal +z; negativ gekippt = die Öffnung nach oben
  g.add(kopf);
  const rohr = zyl(0.085, 0.11, 1.15, rohrM, 0, 0, 0.1, 18, kopf);
  rohr.rotation.x = Math.PI / 2;
  const ring = zyl(0.118, 0.118, 0.06, messing, 0, 0, 0.66, 18, kopf);
  ring.rotation.x = Math.PI / 2;
  const okular = zyl(0.035, 0.045, 0.18, messing, 0, 0.02, -0.55, 10, kopf);
  okular.rotation.x = Math.PI / 2;
  zyl(0.05, 0.05, 0.16, eisen, 0, -0.1, 0, 8, kopf);
  weg.push(...verschmelze(kopf));
  const teleskopZiel = zielBox(0.9, 2.6, 1.2, T.x, H + 1.3, T.z + 0.1);

  // ── Raketenrampe: Bodenplatte, Gestell, drei Raketen, daneben das Schild ──
  const RA = RAMPE;
  // Runde 62 (Nutzer 2.12.2026: „stehen die Raketen noch falschrum“): Die Rampe stand zur Hauswand gedreht — das Schild
  // zeigte nach hinten, die drei Raketen standen von der Terrasse aus hintereinander unter einem Deckel, und ihre
  // Kasten-Finnen lasen sich als Pfeilspitze nach unten. Jetzt: Blick von der Terrasse (von −x): drei Raketen
  // nebeneinander, offen nach oben, lange Spitze, nach hinten gepfeilte Finnen, Düse; dahinter zwei Pfosten mit dem
  // Schild, je Rakete ein Haltearm (bleibt leer stehen, solange die Rakete unterwegs ist).
  kasten(1.1, 0.1, 1.1, eisen, RA.x, H + 0.05, RA.z);
  for (const dz of [-0.45, 0.45]) zyl(0.03, 0.03, 1.72, eisen, RA.x + 0.45, H + 0.96, RA.z + dz, 8);
  kasten(0.04, 0.04, 0.84, eisen, RA.x + 0.45, H + 0.7, RA.z);
  const raketenFarben = ["#ff3f9e", "#19d3c5", "#ffd23f"];
  const spitzeM = matt("#f4efe6", 0.45);
  // Finne: unten breit und nach hinten gezogen (x = vom Rumpf weg, y = hoch), 12 mm dick
  const finne = new THREE.Shape();
  finne.moveTo(0, 0.4);
  finne.lineTo(0.13, 0.15);
  finne.lineTo(0.13, 0.005);
  finne.lineTo(0, 0.14);
  finne.closePath();
  const finneGeo = new THREE.ExtrudeGeometry(finne, { depth: 0.012, bevelEnabled: false }).translate(0, 0, -0.006);
  weg.push(finneGeo);
  const raketen = raketenFarben.map((farbe, i) => {
    const dz = -0.28 + i * 0.28;
    kasten(0.41, 0.03, 0.03, eisen, RA.x + 0.235, H + 0.7, RA.z + dz); // Haltearm vom Querholm zur Rakete
    const r = new THREE.Group();
    r.position.set(RA.x, H + 0.1, RA.z + dz);
    g.add(r);
    const rumpf = matt(farbe, 0.5);
    zyl(0.06, 0.06, 0.72, rumpf, 0, 0.5, 0, 14, r);
    zyl(0.0, 0.078, 0.32, spitzeM, 0, 1.01, 0, 14, r); // Spitze nach oben, steht rundum 2 cm über den Rumpf
    zyl(0.035, 0.052, 0.09, eisen, 0, 0.115, 0, 10, r); // Düse
    for (let k = 0; k < 3; k += 1) {
      const a = (k / 3) * Math.PI * 2 + Math.PI / 2; // eine Finne zeigt zur Terrasse, keine in den Haltearm
      const fl = new THREE.Mesh(finneGeo, rumpf);
      fl.position.set(Math.sin(a) * 0.05, 0, Math.cos(a) * 0.05);
      fl.rotation.y = a - Math.PI / 2;
      r.add(fl);
    }
    frei.push(r);
    return { r, weg: 0 };
  });
  const schild = schrift("RAKETEN", "#ffd23f", 1.3);
  schild.mesh.position.set(RA.x + 0.36, H + 1.62, RA.z);
  schild.mesh.rotation.y = -Math.PI / 2; // lesbar von der Terrasse
  g.add(schild.mesh);
  schilder.push(schild);
  kasten(0.04, 0.36, 1.4, matt("#141218", 0.3), RA.x + 0.4, H + 1.62, RA.z);
  fleck(RA.x, H + 0.012, RA.z, 1.7, "#ffd23f", 0.14);
  const rampeZiel = zielBox(1.4, 2.1, 1.4, RA.x, H + 1.05, RA.z);

  // ── Lichterketten: Masten an den Brüstungen, dazwischen durchhängende Ketten (je eine Form), Birnen als Instanzen ──
  const MAST_H = 4.4;
  const vorn = [-4.5, 2.0, 8.0, 13.5].map((x) => ({ x, z: 5.38 }));
  const hinten = [-4.5, 0.25, 10.3, 15.6].map((x) => ({ x, z: 12.9 }));
  for (const m of [...vorn, ...hinten]) {
    zyl(0.035, 0.045, MAST_H, eisen, m.x, H + MAST_H / 2, m.z, 8);
    zyl(0.05, 0.05, 0.06, messing, m.x, H + MAST_H + 0.03, m.z, 8);
  }
  const ketten = [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3]].map(([a, b]) => [vorn[a], hinten[b]]);
  const drahtM = matt("#1a1a1f", 0.2);
  const birnenOrte = [];
  for (const [a, b] of ketten) {
    const lang = Math.hypot(b.x - a.x, b.z - a.z);
    const durch = 0.55 + lang * 0.04; // wie weit die Kette in der Mitte durchhängt
    const punkt = (t) => new THREE.Vector3(a.x + (b.x - a.x) * t, H + MAST_H - 0.08 - durch * 4 * t * (1 - t), a.z + (b.z - a.z) * t);
    const kurve = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => punkt(i / 12)));
    teil(new THREE.TubeGeometry(kurve, 40, 0.01, 4), drahtM, 0, 0, 0);
    const n = Math.max(4, Math.round(lang / 0.55));
    for (let i = 1; i < n; i += 1) birnenOrte.push(punkt(i / n).add(new THREE.Vector3(0, -0.07, 0)));
  }
  const birnenGeo = new THREE.SphereGeometry(0.055, 8, 6);
  weg.push(birnenGeo);
  const birnenM = basis("#ffffff");
  const birnen = new THREE.InstancedMesh(birnenGeo, birnenM, birnenOrte.length);
  const m4 = new THREE.Matrix4();
  birnenOrte.forEach((p, i) => birnen.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)));
  const BIRNEN_FARBEN = ["#ffd9a0", "#ffd9a0", "#ffd9a0", "#ff7fbf", "#ffd9a0", "#ffd9a0", "#7fe8df", "#ffd9a0", "#ffe27a"].map((f) => new THREE.Color(f));
  const birnenGrund = birnenOrte.map((_, i) => BIRNEN_FARBEN[i % BIRNEN_FARBEN.length]);
  const bc = new THREE.Color();
  birnenGrund.forEach((c, i) => birnen.setColorAt(i, c));
  birnen.frustumCulled = false;
  g.add(birnen);
  frei.push(birnen);

  // ── Pflanzkübel: Topf, Erde, Blätter (Kegel, nach außen gekippt) ──
  const topfM = matt("#6b3a24", 0.3, { roughness: 0.8 });
  const erdeM = matt("#2a1c12", 0.2);
  const blattM = [matt("#2f7a4d", 0.38, { roughness: 0.8 }), matt("#3f9a5a", 0.38, { roughness: 0.8 })];
  DACH_KUEBEL.forEach((k, n) => {
    zyl(0.4, 0.3, 0.62, topfM, k.x, H + 0.31, k.z, 16);
    zyl(0.36, 0.36, 0.03, erdeM, k.x, H + 0.6, k.z, 16);
    const zahl = low ? 6 : 9;
    for (let i = 0; i < zahl; i += 1) {
      const w = (i / zahl) * Math.PI * 2 + n;
      const lang = 0.9 + ((i * 7) % 5) * 0.12;
      const b = teil(new THREE.ConeGeometry(0.07, lang, 5), blattM[i % 2], k.x + Math.sin(w) * 0.08, H + 0.6 + lang / 2 - 0.05, k.z + Math.cos(w) * 0.08);
      b.rotation.set(Math.cos(w) * 0.45, 0, -Math.sin(w) * 0.45);
    }
  });

  const abschussBis = [0, 0, 0];
  let naechste = 0;
  return {
    ziele: { sitze: sitzZiele, dose: doseZiel, teleskop: teleskopZiel, rampe: rampeZiel },
    frei,
    /** Eine Rakete verlässt die Rampe (sichtbar: sie fehlt im Gestell, bis nachgeladen ist). */
    abschuss(time) {
      abschussBis[naechste] = time + 8;
      naechste = (naechste + 1) % raketen.length;
    },
    /** Jedes Bild: Flammen flackern (mit dem Bass ein wenig höher), Birnen glimmen, Raketen kommen zurück. */
    update(dt, time, kick = 0) {
      flammen.forEach((f, i) => {
        const s = 0.75 + Math.sin(time * (7 + i * 2.1) + i * 1.3) * 0.18 + Math.sin(time * 13.7 + i) * 0.06 + kick * 0.12;
        f.scale.set(1 + Math.sin(time * 5 + i) * 0.08, s, 1 + Math.cos(time * 4.3 + i) * 0.08);
        f.position.y = H + 0.62 + 0.45 * s * (1 - i * 0.06);
        f.rotation.y = time * (0.6 + i * 0.2);
      });
      schein.material.opacity = 0.26 + Math.sin(time * 9) * 0.03 + Math.sin(time * 23) * 0.02;
      for (let i = 0; i < birnenGrund.length; i += 1) {
        const hell = 0.78 + 0.22 * Math.sin(time * (0.9 + (i % 7) * 0.13) + i * 2.17) + kick * 0.15;
        birnen.setColorAt(i, bc.copy(birnenGrund[i]).multiplyScalar(hell));
      }
      birnen.instanceColor.needsUpdate = true;
      raketen.forEach((r, i) => {
        r.r.visible = time >= abschussBis[i];
      });
    },
  };
}

/**
 * Marshmallow am Spieß für die rechte Hand (Runde 55): ein dünner Stab schräg nach vorn oben, vorn der Marshmallow.
 * faerben(sek, ueberFeuer, time): wie lange er schon geröstet ist (weiß → goldbraun → schwarz; MARSH in
 * ../dachSpiele.js) — über dem Feuer glüht er leicht. Hände haben keine Drehung: der Stab ist in Figur-Richtungen gebaut.
 */
const ROH = new THREE.Color("#f6f1e6");
const GOLD = new THREE.Color("#d39a45");
const KOHLE = new THREE.Color("#2a1a10");
export function baueMarshSpiess() {
  const g = new THREE.Group();
  const stab = new THREE.Group();
  stab.rotation.x = 1.05; // nach vorn (+z) gekippt, die Spitze etwas oben
  g.add(stab);
  const holzM = new THREE.MeshStandardMaterial({ color: "#b9a27a", roughness: 0.8, emissive: "#3a2c18", emissiveIntensity: 0.3 });
  const stock = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.62, 6), holzM);
  stock.position.y = 0.26;
  stab.add(stock);
  const mM = new THREE.MeshStandardMaterial({ color: ROH.clone(), roughness: 0.9, emissive: "#ff7a1f", emissiveIntensity: 0 });
  const marsh = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.085, 14), mM);
  marsh.position.y = 0.53;
  stab.add(marsh);
  return {
    g,
    faerben(sek, ueberFeuer, time) {
      const MG = MARSH.golden;
      const MV = MARSH.verbrannt;
      if (sek < MG) mM.color.copy(ROH).lerp(GOLD, sek / MG);
      else mM.color.copy(GOLD).lerp(KOHLE, Math.min(1, (sek - MG) / (MV - MG)));
      mM.emissiveIntensity = ueberFeuer ? 0.25 + 0.15 * Math.sin(time * 11) : 0;
      // über dem Feuer zeigt der Spieß nach vorn und etwas nach unten in die Flammen, sonst schräg nach oben
      stab.rotation.x += ((ueberFeuer ? 1.72 : 1.05) - stab.rotation.x) * 0.2;
    },
  };
}
