// scene/aufzug3d.js — der Aufzug zum Hineinlaufen (Runde 60; Regeln und Maße: ../aufzug.js). An jedem der drei Halte
// (Saal, Dachterrasse, Untergeschoss) steht ein Schacht mit Tür, Rufknopf, Schild und Anzeige; dazu EIN Kabinenraum
// (Stahlwände, Riffelblech, Handlauf, Tafel mit Knöpfen und rotem Notruf, Anzeige über der Tür, Lichtfeld), der an den
// Halt gestellt wird, an dem die Kabine gerade ist (update). Die Türen sind je Seite zwei Blätter, die in die Wand
// neben der Öffnung fahren.
//
// Keine Lampe (die Zahl der Lichter bestimmt die Shader): Der Kabinenraum leuchtet selbst, das Flackern beim
// Steckenbleiben ist nur die Farbe der Materialien. Die Schächte außen nehmen das Licht des Raums.
// Keine Flächen in derselben Ebene (flaechenPruefung.js): Die Auskleidung der Kabine liegt als 2 cm dünne Schicht INNEN
// vor der Schachtwand (Rücken an Rücken), der Kabinenboden 2 cm über dem Boden der Etage, die Türblätter in der Dicke
// der Vorderwand (zwei Tiefen), Rahmen, Schild und Knopf 1–2 cm vor der Wand.
import * as THREE from "three";
import { verschmelze } from "./verschmelzen.js";
import { AUFZUG_ETAGEN, AUFZUG_HALTE, AUFZUG_KABINE, ETAGE_HOCH, fahrtStand, kabineBei, standBei, tuerBei } from "../aufzug.js";

const ETAGEN_NAME = { 0: "SAAL", 3: "DACH", 4: "UG" };
const ETAGEN_FARBE = { 0: "#ff3f9e", 3: "#ffd23f", 4: "#19d3c5" };
const ARM = ["▲", "▼"];

/**
 * @param {{ scene: THREE.Scene, hoch: Record<number, number>, deckel?: Record<number, boolean> }} o hoch: so hoch ist
 *   der Schacht außen je Etage; deckel: wo er oben einen Deckel braucht (frei stehend)
 * → { kabine, halte, ziele, update(Z, t, time, mitfahrt), dispose }
 */
export function baueAufzug({ scene, hoch, deckel = { 3: true } }) {
  const K = AUFZUG_KABINE;
  const { b: B, t: T, h: H, tuer: TB, tuerH: TH, wand: W } = K;
  const geos = [];
  const mats = [];
  const texs = [];
  const basis = (o) => {
    const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
    mats.push(m);
    return m;
  };
  const std = (o) => {
    const m = new THREE.MeshStandardMaterial(o);
    mats.push(m);
    return m;
  };
  const kasten = (w, h, d, m, x, y, z, eltern) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    geos.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    eltern.add(o);
    return o;
  };
  const leinwand = (bb, hh, male) => {
    const c = document.createElement("canvas");
    c.width = bb;
    c.height = hh;
    male(c.getContext("2d"), bb, hh);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    texs.push(t);
    return { c, t };
  };
  const flaeche = (w, h, m, x, y, z, eltern, ry = 0) => {
    const geo = new THREE.PlaneGeometry(w, h);
    geos.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.rotation.y = ry;
    eltern.add(o);
    return o;
  };
  // gebürsteter Stahl: feine senkrechte Streifen
  const stahlTex = leinwand(128, 128, (x, bb, hh) => {
    x.fillStyle = "#8f97a3";
    x.fillRect(0, 0, bb, hh);
    for (let i = 0; i < 160; i += 1) {
      const px = (i * 37.3) % bb;
      x.fillStyle = i % 3 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.1)";
      x.fillRect(px, 0, 1 + (i % 2), hh);
    }
  }).t;
  stahlTex.wrapS = stahlTex.wrapT = THREE.RepeatWrapping;
  stahlTex.repeat.set(2, 1);
  const riffelTex = leinwand(64, 64, (x) => {
    x.fillStyle = "#3b3f47";
    x.fillRect(0, 0, 64, 64);
    x.strokeStyle = "#5a606b";
    x.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        const cx = i * 16 + 8;
        const cy = j * 16 + 8;
        x.beginPath();
        if ((i + j) % 2) x.moveTo(cx - 5, cy - 3), x.lineTo(cx + 5, cy + 3);
        else x.moveTo(cx - 5, cy + 3), x.lineTo(cx + 5, cy - 3);
        x.stroke();
      }
    }
  }).t;
  riffelTex.wrapS = riffelTex.wrapT = THREE.RepeatWrapping;
  riffelTex.repeat.set(3, 4);

  // ── der Kabinenraum (eigene Gruppe; Nullpunkt = Mitte der Türschwelle, +z hinein) ──
  const kabine = new THREE.Group();
  kabine.name = "aufzug-kabine";
  scene.add(kabine);
  const fest = new THREE.Group();
  kabine.add(fest);
  const GRUND = { wand: new THREE.Color("#c9ced8"), boden: new THREE.Color("#ffffff"), licht: new THREE.Color("#fff4dc") };
  const wandM = basis({ map: stahlTex, color: GRUND.wand.clone() });
  const bodenM = basis({ map: riffelTex, color: GRUND.boden.clone() });
  const deckeM = basis({ color: "#4a4f58" });
  const lichtM = basis({ color: GRUND.licht.clone() });
  const handM = basis({ color: "#d8c27a" });
  const D = 0.02; // Dicke der Auskleidung
  const BO = 0.02; // Kabinenboden über dem Boden der Etage
  kasten(B, BO, T, bodenM, 0, BO / 2, T / 2, fest);
  kasten(B, D, T, deckeM, 0, H + D / 2, T / 2, fest);
  kasten(B, H - BO, D, wandM, 0, BO + (H - BO) / 2, T + D / 2, fest); // Rückwand
  for (const s of [-1, 1]) kasten(D, H - BO, T, wandM, s * (B / 2 + D / 2), BO + (H - BO) / 2, T / 2, fest);
  // Innenseite der Vorderwand: neben und über der Öffnung (liegt in der Kabine, 2 cm dick)
  const seite = (B - TB) / 2;
  for (const s of [-1, 1]) kasten(seite, TH - BO, D, wandM, s * (TB / 2 + seite / 2), BO + (TH - BO) / 2, D / 2, fest);
  kasten(B, H - TH, D, wandM, 0, TH + (H - TH) / 2, D / 2, fest);
  // Lichtfeld unter der Decke, Handlauf an drei Wänden (6 cm vor der Wand)
  kasten(B - 0.7, 0.02, T - 0.8, lichtM, 0, H - 0.03, T / 2, fest);
  kasten(B - 0.3, 0.05, 0.05, handM, 0, 1.25, T - 0.07, fest);
  for (const s of [-1, 1]) kasten(0.05, 0.05, T - 0.5, handM, s * (B / 2 - 0.07), 1.25, T / 2 + 0.1, fest);
  // Tafel mit Knöpfen rechts neben der Tür (innen), oben der rote Notruf
  const TX = TB / 2 + seite / 2;
  kasten(0.3, 1.0, 0.02, basis({ color: "#2a2d34" }), TX, 1.7, D + 0.01, fest);
  const knopfM = basis({ color: "#e8e2c8" });
  for (let i = 0; i < 3; i += 1) kasten(0.11, 0.11, 0.02, knopfM, TX, 1.38 + i * 0.19, D + 0.03, fest);
  const notrufM = basis({ color: "#c41e1e" });
  const notruf = kasten(0.16, 0.16, 0.03, notrufM, TX, 2.05, D + 0.035, kabine);
  // Anzeige über der Tür (innen): Etage und Pfeil — neu gemalt nur, wenn sich etwas ändert
  const innen = leinwand(256, 96, () => {});
  flaeche(0.5, 0.19, basis({ map: innen.t }), 0, TH + (H - TH) / 2, D + 0.004, kabine);
  geos.push(...verschmelze(fest));
  const maleAnzeige = (lw, merk, text, farbe) => {
    const k = text + farbe;
    if (merk.k === k) return;
    merk.k = k;
    const x = lw.c.getContext("2d");
    x.fillStyle = "#0b0c10";
    x.fillRect(0, 0, 256, 96);
    x.fillStyle = farbe;
    x.font = "900 60px Rubik, 'Arial Black', sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(text, 128, 52, 240);
    lw.t.needsUpdate = true;
  };
  const innenMerk = { k: "" };

  // ── die drei Schächte ──
  const schachtM = std({ color: "#3b3946", roughness: 0.85, emissive: "#3b3946", emissiveIntensity: 0.4 });
  const rahmenM = std({ color: "#b9bcc6", metalness: 0.7, roughness: 0.3, emissive: "#55585f", emissiveIntensity: 0.45 });
  const blattM = std({ map: stahlTex, color: "#aeb4c0", metalness: 0.5, roughness: 0.4, emissive: "#6a7080", emissiveMap: stahlTex, emissiveIntensity: 0.5 });
  const zielM = new THREE.MeshBasicMaterial({ visible: false });
  mats.push(zielM);
  const schild = leinwand(512, 128, (x) => {
    x.clearRect(0, 0, 512, 128);
    x.fillStyle = "#19d3c5";
    x.font = "900 92px Rubik, 'Arial Black', sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText("AUFZUG", 256, 68, 500);
  });
  const schildM = basis({ map: schild.t, transparent: true });
  const AW = B / 2 + D + W; // halbe Außenbreite
  const halte = {};
  const ziele = {};
  for (const e of AUFZUG_ETAGEN) {
    const h = AUFZUG_HALTE[e];
    const HA = hoch[e];
    const g = new THREE.Group();
    g.name = `aufzug-schacht-${ETAGEN_NAME[e]}`;
    g.position.set(h.x, ETAGE_HOCH[e], h.z);
    g.rotation.y = h.w;
    scene.add(g);
    const starr = new THREE.Group();
    g.add(starr);
    // Vorderwand (z −W … 0): links und rechts der Öffnung, darüber der Sturz über die ganze Breite
    const sb = AW - TB / 2;
    for (const s of [-1, 1]) kasten(sb, TH, W, schachtM, s * (TB / 2 + sb / 2), TH / 2, -W / 2, starr);
    kasten(AW * 2, HA - TH, W, schachtM, 0, TH + (HA - TH) / 2, -W / 2, starr);
    // Seitenwände und Rückwand hinter der Auskleidung, Deckel
    for (const s of [-1, 1]) kasten(W, HA, T + D + W, schachtM, s * (B / 2 + D + W / 2), HA / 2, (T + D + W) / 2, starr);
    kasten(B + 2 * D, HA, W, schachtM, 0, HA / 2, T + D + W / 2, starr);
    // Deckel nur, wo der Schacht frei steht (Dach): im Saal und im Untergeschoss endet er an bzw. knapp unter der Decke —
    // ein überstehender Deckel läge dort mit seiner Unterseite in der Ebene der Decke
    if (deckel[e]) kasten(AW * 2 + 0.1, 0.08, T + D + W * 2 + 0.1, schachtM, 0, HA + 0.04, (T + D) / 2, starr);
    // Schwelle (so hoch wie der Kabinenboden) und Rahmen 2 cm vor der Wand
    kasten(TB, BO, W, rahmenM, 0, BO / 2, -W / 2, starr);
    for (const s of [-1, 1]) kasten(0.08, TH + 0.08, 0.02, rahmenM, s * (TB / 2 + 0.04), (TH + 0.08) / 2, -W - 0.01, starr);
    kasten(TB, 0.08, 0.02, rahmenM, 0, TH + 0.04, -W - 0.01, starr);
    // Rufknopf rechts neben dem Rahmen: Platte, Knopf (leuchtet, wenn die Kabine kommt)
    kasten(0.14, 0.24, 0.015, rahmenM, TB / 2 + 0.26, 1.45, -W - 0.0075, starr);
    const rufM = basis({ color: "#5a4a10" });
    kasten(0.07, 0.07, 0.012, rufM, TB / 2 + 0.26, 1.47, -W - 0.021, g);
    geos.push(...verschmelze(starr));
    // Schild und Anzeige über der Tür (zeigen nach außen, −z)
    // (im Untergeschoss ist über der Tür kein Platz für das große Schild: dort steht es klein neben der Anzeige)
    if (HA - TH > 0.95) flaeche(1.3, 0.325, schildM, 0, TH + 0.62, -W - 0.006, g, Math.PI);
    else flaeche(0.56, 0.14, schildM, -0.62, TH + 0.27, -W - 0.006, g, Math.PI);
    const aussen = leinwand(256, 96, () => {});
    flaeche(0.5, 0.19, basis({ map: aussen.t }), 0, TH + 0.27, -W - 0.006, g, Math.PI);
    // Tür: je Seite zwei Blätter in zwei Tiefen der Wand; offen stehen beide in der Wand neben der Öffnung
    const blaetter = [];
    for (const s of [-1, 1]) {
      const innenB = kasten(TB / 4, TH - BO, 0.025, blattM, 0, BO + (TH - BO) / 2, -0.035, g);
      const aussenB = kasten(TB / 4 + 0.02, TH - BO, 0.025, blattM, 0, BO + (TH - BO) / 2, -0.08, g);
      blaetter.push({ s, innenB, aussenB });
    }
    // Ziel fürs Fadenkreuz: flach vor der Tür
    const ziel = kasten(TB + 0.9, TH + 0.4, 0.3, zielM, 0, (TH + 0.4) / 2, -W - 0.17, g);
    ziele[e] = ziel;
    halte[e] = { gruppe: g, blaetter, rufM, aussen, merk: { k: "" } };
  }

  const stelleKabine = (e) => {
    const h = AUFZUG_HALTE[e];
    kabine.position.set(h.x, ETAGE_HOCH[e], h.z);
    kabine.rotation.y = h.w;
  };
  stelleKabine(0);
  let kabineAn = 0;

  /**
   * Jedes Bild. Z: Stand vom Server, t: Serverzeit, time: Uhr der Szene, drin: steht man selbst in der Kabine?
   * → wie stark die Kabine gerade ruckelt (0 … 1; nur wenn man drin steht)
   */
  function update(Z, t, time, drin) {
    const s = standBei(Z, t);
    const wo = kabineBei(Z, t);
    if (wo !== kabineAn) {
      kabineAn = wo;
      stelleKabine(wo);
    }
    const f = s.fahrt;
    const st = f && Array.isArray(f.leute) ? fahrtStand(f, t) : null;
    // Türen
    for (const e of AUFZUG_ETAGEN) {
      const H2 = halte[e];
      const offen = tuerBei(Z, e, t);
      const glatt = offen * offen * (3 - 2 * offen);
      for (const { s: sx, innenB, aussenB } of H2.blaetter) {
        // zu: inneres Blatt an der Mitte (0 … TB/4), äußeres daneben; offen: beide in der Wand (ab TB/2)
        innenB.position.x = sx * (TB / 8 + glatt * (TB / 2 + 0.02));
        aussenB.position.x = sx * ((TB * 3) / 8 - 0.01 + glatt * (TB / 4 + 0.03));
      }
      // Anzeige außen: wo die Kabine ist bzw. wohin sie fährt; Rufknopf leuchtet, solange sie hierher unterwegs ist
      const kommt = !!f && f.nach === e;
      H2.rufM.color.set(kommt ? "#ffd23f" : "#5a4a10");
      if (f) maleAnzeige(H2.aussen, H2.merk, `${ARM[(ETAGE_HOCH[f.nach] ?? 0) > (ETAGE_HOCH[f.von] ?? 0) ? 0 : 1]} ${ETAGEN_NAME[f.nach]}`, "#ffb347");
      else maleAnzeige(H2.aussen, H2.merk, ETAGEN_NAME[s.wo], s.wo === e ? "#7dff9a" : "#ffb347");
    }
    // Anzeige innen
    if (st?.phase === "steckt") maleAnzeige(innen, innenMerk, "– –", Math.floor(time * 2) % 2 ? "#c41e1e" : "#5a1010");
    else if (st) {
      const naechste = Object.entries(ETAGE_HOCH).sort((a, c) => Math.abs(a[1] - st.hoehe) - Math.abs(c[1] - st.hoehe))[0][0];
      maleAnzeige(innen, innenMerk, `${ARM[(ETAGE_HOCH[f.nach] ?? 0) > (ETAGE_HOCH[f.von] ?? 0) ? 0 : 1]} ${ETAGEN_NAME[naechste]}`, "#ffb347");
    } else maleAnzeige(innen, innenMerk, ETAGEN_NAME[wo], ETAGEN_FARBE[wo] || "#ffb347");
    // Licht: beim Steckenbleiben flackert es (nur Farbe — keine Lampe), der Notruf leuchtet
    let hell = 1;
    const steckt = st?.phase === "steckt";
    if (steckt) {
      const n = Math.sin(time * 23) + Math.sin(time * 7.3 + 1) + Math.sin(time * 41.7 + 2);
      hell = n > 1.1 ? 0.12 : n > 0.4 ? 0.55 : 0.85;
    }
    wandM.color.copy(GRUND.wand).multiplyScalar(0.35 + 0.65 * hell);
    bodenM.color.copy(GRUND.boden).multiplyScalar(0.35 + 0.65 * hell);
    lichtM.color.copy(GRUND.licht).multiplyScalar(hell);
    notrufM.color.set(steckt && Math.floor(time * 3) % 2 ? "#ff4a4a" : "#c41e1e");
    notruf.scale.setScalar(steckt ? 1.15 : 1);
    if (!drin || !st) return 0;
    return st.phase === "faehrt" ? 0.15 + st.ruck : st.ruck;
  }

  return {
    kabine,
    halte,
    ziele,
    /** alle Gruppen (zum Vorab-Übersetzen und für die Sicht-Regeln) */
    gruppen: [kabine, ...AUFZUG_ETAGEN.map((e) => halte[e].gruppe)],
    /** Höhe der Schächte außen je Etage */
    hoch,
    update,
    dispose() {
      kabine.removeFromParent();
      for (const e of AUFZUG_ETAGEN) halte[e].gruppe.removeFromParent();
      for (const x of [...geos, ...mats, ...texs]) x.dispose();
    },
  };
}
