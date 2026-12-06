// scene/casinoTiere.js — die Tiere vom Preisschalter im Casino (Runde 59, Platz „schulter“ in ../teile.js; Preise in
// ../casino.js TIERE): Hamster, Frosch, Katze, Papagei, Mini-Drache. Jedes sitzt auf der linken Schulter der Figur und
// lebt: der Hamster schnuppert, der Frosch bläht die Kehle, die Katze schwingt den Schwanz, der Papagei nickt im Takt,
// der Drache schlägt mit den Flügeln. Dieselben Formen stehen im Regal hinter dem Preisschalter (scene/casino3d.js).
//
// Maße im Raum des Körpers R (Kapsel mit Radius 0,42, gerades Stück ±0,095, vorn +z — wie scene/partyTeile.js): ein
// Tier ist gut 0,3 hoch. Keine Kugelketten (Schwänze sind ein Schlauch), keine Flächen aufeinander: Augen und Nasen
// sitzen ein Stück vor der Haut.
import * as THREE from "three";
import { createSchlauch } from "../../Worldflip/scene/schlauch.js";

/**
 * Wo das Tier auf dem Körper sitzt: außen auf der linken Schulter, ein Stück vor der Mitte (gross: Maßstab). Weiter innen
 * (x 0,33) verdeckte es von vorn der große Kopf — im Prüfstand von vorn fotografiert.
 */
export const SCHULTER = { x: 0.4, y: 0.2, z: 0.04, gross: 1.25 };

/**
 * Ein Tier bauen. h: { std(farbe, mehr), teil(geo, mat, eltern, x, y, z), gruppe(eltern, x, y, z), kugel(r, seg), laeufe,
 * geos (Set), mats (Set) } — die Helfer aus baueTeile (sie räumen beim Entsorgen alles mit ab). → die Gruppe des Tiers
 */
export function baueTier(nr, eltern, h) {
  const { std, teil, gruppe, kugel, laeufe } = h;
  const g = gruppe(eltern, 0, 0, 0);
  const schwarz = std("#0f0d12", { roughness: 0.3 });
  const weiss = std("#f4f1ea", { roughness: 0.5 });
  const auge = (x, y, z, r = 0.025) => {
    teil(kugel(r, 10), schwarz, g, x, y, z);
    teil(kugel(r * 0.35, 6), weiss, g, x + r * 0.25, y + r * 0.35, z + r * 0.75); // Glanzpunkt vor dem Auge
  };
  /**
   * Kugel mit Farben an den Eckpunkten: farbe(x, y, z) bekommt den Punkt auf der Einheitskugel und gibt "#rrggbb".
   * Farbfelder ohne zweite Schale darüber (der Bauch des Drachen war bis 3.12.2026 eine zweite Kugel, die gezackt durch
   * den Leib stach). Material dazu mit vertexColors und weißer Grundfarbe.
   */
  const bunt = (r, seg, farbe) => {
    const geo = kugel(r, seg);
    const p = geo.attributes.position;
    const f = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i += 1) {
      c.set(farbe(p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r));
      f[i * 3] = c.r;
      f[i * 3 + 1] = c.g;
      f[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(f, 3));
    return geo;
  };
  /**
   * Gruppe auf der Haut eines (gestauchten) Kugelkörpers: m Mitte, rad Halbachsen [x, y, z], dir Richtung von der Mitte,
   * tief: so weit über (+) oder unter (−) der Haut. Ihr +z zeigt nach außen. Augen, Gesichtsfelder und Nasenlöcher sitzen
   * so sicher auf dem Kopf (der Papagei hatte bis 3.12.2026 keine Augen: sie hingen am Leib auf Höhe der Füße).
   */
  const aufHaut = (eltern, m, rad, dir, tief = 0) => {
    const d = new THREE.Vector3(...dir).normalize();
    const t = 1 / Math.hypot(d.x / rad[0], d.y / rad[1], d.z / rad[2]);
    const n = new THREE.Vector3(d.x / (rad[0] * rad[0]), d.y / (rad[1] * rad[1]), d.z / (rad[2] * rad[2])).normalize();
    const o = gruppe(eltern, m[0] + d.x * t + n.x * tief, m[1] + d.y * t + n.y * tief, m[2] + d.z * t + n.z * tief);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    return o;
  };
  /** Blinzeln: alle paar Sekunden für einen Augenblick die Lider zu (Augen-Gruppen in y stauchen). */
  const blinzeln = (augen, time, takt, versatz = 0) => {
    const p = (time + versatz) % takt;
    const zu = p < 0.13 ? 0.12 : 1;
    for (const a of augen) a.scale.y = zu;
  };

  if (nr === 1) {
    // ── Hamster: rundlich, goldbraun mit weißem Bauch, schnuppert mit der Nase, wippt auf den Schlag
    const fell = std("#c98a3d", { roughness: 0.9, emissive: "#3a2008", emissiveIntensity: 0.35 });
    const leib = teil(kugel(0.11, 16), fell, g, 0, 0.1, 0);
    leib.scale.set(1, 0.92, 1.05);
    const bauch = teil(kugel(0.075, 12), weiss, g, 0, 0.085, 0.05);
    bauch.scale.set(1, 1, 0.6);
    const kopf = gruppe(g, 0, 0.18, 0.05);
    const kf = teil(kugel(0.075, 14), fell, kopf, 0, 0, 0);
    kf.scale.set(1.05, 0.95, 1);
    for (const s of [-1, 1]) {
      const ohr = teil(kugel(0.03, 8), std("#e7a7a0", { roughness: 0.8 }), kopf, s * 0.05, 0.055, -0.01);
      ohr.scale.set(1, 1, 0.45);
      teil(kugel(0.016, 8), schwarz, kopf, s * 0.032, 0.018, 0.064);
      teil(kugel(0.03, 8), weiss, kopf, s * 0.026, -0.025, 0.06).scale.set(1, 0.8, 0.6); // Backen
    }
    const nase = teil(kugel(0.012, 8), std("#ff7f94", { roughness: 0.5 }), kopf, 0, -0.006, 0.076);
    for (const s of [-1, 1]) teil(kugel(0.018, 8), std("#e7a7a0"), g, s * 0.045, 0.09, 0.1); // Pfötchen vorn
    laeufe.push((time, dt, ctx) => {
      nase.position.y = -0.006 + Math.sin(time * 18) * 0.004;
      g.position.y = (ctx?.kick || 0) * 0.025;
      kopf.rotation.y = Math.sin(time * 0.9) * 0.35;
    });
  } else if (nr === 2) {
    // ── Frosch: flach und breit, große Augenhügel, die Kehle bläht sich, auf den Schlag ein kleiner Hüpfer
    const haut = std("#3fae3a", { roughness: 0.45, emissive: "#0d3a0b", emissiveIntensity: 0.4 });
    const bauchM = std("#d9e8a0", { roughness: 0.6 });
    const leib = teil(kugel(0.12, 16), haut, g, 0, 0.07, 0);
    leib.scale.set(1.15, 0.6, 1);
    const kehle = teil(kugel(0.06, 12), bauchM, g, 0, 0.055, 0.085);
    for (const s of [-1, 1]) {
      teil(kugel(0.04, 10), haut, g, s * 0.055, 0.125, 0.06);
      auge(s * 0.058, 0.142, 0.092, 0.022);
      const bein = teil(kugel(0.05, 10), haut, g, s * 0.1, 0.035, -0.03);
      bein.scale.set(0.8, 0.5, 1.4);
    }
    const mund = teil(new THREE.TorusGeometry(0.06, 0.006, 4, 16, Math.PI), std("#123d10"), g, 0, 0.085, 0.108);
    mund.rotation.z = Math.PI;
    laeufe.push((time, dt, ctx) => {
      const b = 1 + Math.max(0, Math.sin(time * 3.2)) * 0.35;
      kehle.scale.set(b, b * 0.8, b * 0.7);
      g.position.y = Math.max(0, (ctx?.kick || 0) - 0.4) * 0.07;
    });
  } else if (nr === 3) {
    // ── Katze: sitzt, rot getigert, Ohren gespitzt; der Schwanz schwingt langsam (ein Schlauch)
    // (orange statt grau: im roten Licht des Casinos sah die graue Katze lila aus)
    const fell = std("#d9822b", { roughness: 0.85, emissive: "#4a2408", emissiveIntensity: 0.35 });
    const hell = std("#e9e4dc", { roughness: 0.85 });
    const leib = teil(kugel(0.09, 14), fell, g, 0, 0.09, -0.01);
    leib.scale.set(0.9, 1.15, 1);
    teil(kugel(0.05, 10), hell, g, 0, 0.1, 0.06).scale.set(1, 1.3, 0.5);
    const kopf = gruppe(g, 0, 0.22, 0.03);
    teil(kugel(0.065, 14), fell, kopf, 0, 0, 0);
    for (const s of [-1, 1]) {
      const ohr = teil(new THREE.ConeGeometry(0.028, 0.06, 4), fell, kopf, s * 0.04, 0.062, -0.005);
      ohr.rotation.z = -s * 0.25;
      const augeM = std("#c9e83a", { emissive: "#5a7010", emissiveIntensity: 0.8, roughness: 0.2 });
      teil(kugel(0.014, 8), augeM, kopf, s * 0.026, 0.012, 0.056);
      teil(kugel(0.006, 6), schwarz, kopf, s * 0.026, 0.012, 0.069);
    }
    teil(kugel(0.01, 6), std("#e48a9a"), kopf, 0, -0.01, 0.066);
    for (const s of [-1, 1]) teil(kugel(0.022, 8), hell, g, s * 0.04, 0.015, 0.06); // Pfoten
    const N = 10;
    const punkte = Array.from({ length: N }, () => new THREE.Vector3());
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, emissive: "#4a2408", emissiveIntensity: 0.35 });
    h.mats.add(mat);
    const schwanz = createSchlauch({ punkte: N, rund: 8, material: mat, radius: (k) => 0.02 - 0.008 * k, farbe: (k) => (k > 0.85 ? "#f4e8d8" : "#d9822b") });
    g.add(schwanz.mesh);
    h.geos.add(schwanz.mesh.geometry);
    laeufe.push((time) => {
      for (let i = 0; i < N; i += 1) {
        const s = i / (N - 1);
        punkte[i].set(0.04 + Math.sin(time * 1.4 - s * 2.4) * 0.07 * s, 0.03 + 0.2 * s * s, -0.08 - 0.1 * s);
      }
      schwanz.setze(punkte);
      kopf.rotation.y = Math.sin(time * 0.5) * 0.4;
    });
  } else if (nr === 4) {
    // ── Papagei (Hellroter Ara), neu am 3.12.2026 (Nutzer: „Papagei hat keine Augen“): rot, Flügel oben gelb, dann grün,
    // Spitze blau (Farbe an den Eckpunkten, eine Form je Flügel), weiße Gesichtsfelder mit den Augen darin, heller
    // Oberschnabel über dunklem Unterschnabel, langer Schwanz nach hinten unten, Füße mit zwei Zehen vorn und hinten.
    // Nickt auf jeden Schlag, schaut sich um, blinzelt.
    const rot = std("#d8262f", { roughness: 0.55, emissive: "#5a0a0e", emissiveIntensity: 0.45 });
    const federM = std("#ffffff", { vertexColors: true, roughness: 0.5, emissive: "#2a1a12", emissiveIntensity: 0.45 });
    const gesichtM = std("#f6f2ea", { roughness: 0.7 });
    const schnabelM = std("#efe6d2", { roughness: 0.35 });
    const dunkel = std("#2a2420", { roughness: 0.4 });
    const grau = std("#5a524c", { roughness: 0.7 });
    // Leib: aufrecht, oben ein wenig nach vorn
    const leib = teil(kugel(0.07, 16), rot, g, 0, 0.115, 0);
    leib.scale.set(0.88, 1.3, 0.92);
    leib.rotation.x = 0.12;
    // Flügel: an den Seiten angelegt, Schulter gelb → grün → blaue Spitze unten (eine Form, Farbe nach Höhe)
    const fluegelGeo = bunt(0.05, 14, (x, y) => (y > 0.42 ? "#ffc83d" : y > -0.25 ? "#2fa35a" : "#2a5bd7"));
    const fluegel = [-1, 1].map((s) => {
      const fl = teil(fluegelGeo, federM, g, s * 0.057, 0.112, -0.012);
      fl.scale.set(0.36, 1.4, 0.82);
      fl.rotation.set(0.3, 0, s * 0.08);
      return fl;
    });
    // Schwanz: zwei lange Federn (rot an der Wurzel, dann blau), leicht gefächert, nach hinten unten
    const schwanz = gruppe(g, 0, 0.06, -0.05);
    schwanz.rotation.x = 0.5;
    // (sechs Ringe der Länge nach: mit nur Wurzel und Spitze lief die Farbe über die ganze Feder ins Lila)
    const federGeo = new THREE.ConeGeometry(0.02, 0.2, 6, 6);
    federGeo.rotateX(Math.PI); // Spitze nach unten
    {
      const p = federGeo.attributes.position;
      const f = new Float32Array(p.count * 3);
      const c = new THREE.Color();
      for (let i = 0; i < p.count; i += 1) {
        c.set(p.getY(i) > 0.04 ? "#d8262f" : "#2a5bd7");
        f[i * 3] = c.r;
        f[i * 3 + 1] = c.g;
        f[i * 3 + 2] = c.b;
      }
      federGeo.setAttribute("color", new THREE.BufferAttribute(f, 3));
    }
    for (const [x, lang, dreh] of [[-0.011, 1, 0.1], [0.011, 0.85, -0.12]]) {
      const fe = teil(federGeo, federM, schwanz, x, -0.09 * lang, 0);
      fe.scale.set(1, lang, 0.32);
      fe.rotation.z = dreh;
    }
    // Kopf mit Gesicht
    const kopfM = [0, 0, 0];
    const kopfR = [0.056, 0.056, 0.056];
    const kopf = gruppe(g, 0, 0.228, 0.022);
    teil(kugel(0.056, 16), rot, kopf, 0, 0, 0);
    const augen = [];
    for (const s of [-1, 1]) {
      // weißes Gesichtsfeld um das Auge, ein Stück aus der Haut heraus
      const feld = aufHaut(kopf, kopfM, kopfR, [s * 0.62, 0.08, 0.78], -0.006);
      teil(kugel(0.026, 12), gesichtM, feld, 0, 0, 0).scale.set(1, 1.15, 0.36);
      const a = aufHaut(kopf, kopfM, kopfR, [s * 0.6, 0.2, 0.78], 0);
      teil(kugel(0.0105, 10), schwarz, a, 0, 0, 0.004);
      teil(kugel(0.0035, 6), weiss, a, s * 0.003, 0.004, 0.013); // Glanzpunkt
      augen.push(a);
    }
    // Schnabel: hell und gebogen über dunklem Unterschnabel
    const oben = teil(new THREE.ConeGeometry(0.025, 0.056, 10), schnabelM, kopf, 0, -0.01, 0.058);
    oben.rotation.x = Math.PI / 2 + 0.85;
    oben.scale.set(1, 1, 0.82);
    // (klein und hinter der Spitze des Oberschnabels — größer wirkte er von vorn wie ein offenes schwarzes Maul)
    const unten = teil(new THREE.ConeGeometry(0.012, 0.02, 8), dunkel, kopf, 0, -0.026, 0.05);
    unten.rotation.x = Math.PI / 2 - 0.1;
    // Füße: kurzes Bein, je zwei Zehen nach vorn und hinten (umgreifen die Schulter)
    for (const s of [-1, 1]) {
      teil(new THREE.CylinderGeometry(0.007, 0.008, 0.03, 6), grau, g, s * 0.026, 0.02, 0.012);
      for (const dz of [0.016, -0.012]) {
        const zeh = teil(new THREE.CapsuleGeometry(0.006, 0.018, 3, 6), grau, g, s * 0.026, 0.005, 0.012 + dz);
        zeh.rotation.x = Math.PI / 2;
      }
    }
    laeufe.push((time, dt, ctx) => {
      const k = ctx?.kick || 0;
      kopf.rotation.x = 0.35 * k - 0.05;
      kopf.position.z = 0.022 + 0.02 * k;
      kopf.rotation.z = Math.sin(time * 0.45) * 0.18; // schief legen
      g.rotation.y = Math.sin(time * 0.7) * 0.25;
      schwanz.rotation.z = Math.sin(time * 1.3) * 0.08;
      const plustern = 1 + Math.max(0, Math.sin(time * 0.6) - 0.9) * 0.6; // ab und zu Flügel kurz lüften
      for (const fl of fluegel) fl.scale.x = 0.36 * plustern;
      blinzeln(augen, time, 3.7);
    });
  } else if (nr === 5) {
    // ── Mini-Drache, neu am 3.12.2026 (Nutzer: „Drache sieht komisch aus“ — der Bauch lag als zweite Kugel gezackt im
    // Leib, die gelben Augen saßen wie Ohren oben auf dem Kopf, die Nasenlöcher wirkten wie Augen, die Flügel waren flache
    // Dreiecke, die von vorn wie Fahnen standen): ein Drachenkind mit großem Kopf, kurzer Schnauze mit Lächeln, großen
    // goldenen Augen mit Schlitz unter Brauenwülsten, Bauchschuppen als Farbe am Leib, Hörner und Stacheln den Rücken
    // hinab, Flügel mit Fingerknochen und Bogenkante, die auf und ab schlagen, Schwanz mit Spitze in Laufrichtung.
    const HAUT = "#6a3fb8";
    const haut = std(HAUT, { roughness: 0.45, emissive: "#24104a", emissiveIntensity: 0.5 });
    const buntM = std("#ffffff", { vertexColors: true, roughness: 0.5, emissive: "#1c0e38", emissiveIntensity: 0.5 });
    const hornM = std("#f0e4c4", { roughness: 0.4 });
    const stachelM = std("#7fd16a", { roughness: 0.5, emissive: "#1e4a14", emissiveIntensity: 0.4 });
    const augenM = std("#ffcf3a", { emissive: "#ff9a10", emissiveIntensity: 1.1, roughness: 0.25 });
    const hautM = std("#a47cf2", { side: THREE.DoubleSide, roughness: 0.55, emissive: "#3a1a7a", emissiveIntensity: 0.5 });
    const knochenM = std("#4a2a8a", { roughness: 0.5 });
    // Leib: sitzende Birne; Bauch hell mit Querschuppen (Farbe an den Eckpunkten — keine zweite Schale)
    const leibM = [0, 0.095, 0];
    const leibR = [0.085 * 0.95, 0.085 * 1.08, 0.085];
    const leibGeo = bunt(0.085, 20, (x, y, z) => (z > 0.4 && y < 0.72 && y > -0.86 ? (Math.floor((y + 1) * 7) % 2 ? "#a6e48f" : "#86cc72") : HAUT));
    teil(leibGeo, buntM, g, ...leibM).scale.set(0.95, 1.08, 1);
    for (const s of [-1, 1]) {
      teil(kugel(0.04, 12), haut, g, s * 0.058, 0.045, 0.012).scale.set(0.8, 1, 1.15); // Schenkel
      teil(kugel(0.026, 10), haut, g, s * 0.05, 0.012, 0.06).scale.set(0.9, 0.55, 1.3); // Fuß
      for (const k of [-1, 0, 1]) {
        const kr = teil(new THREE.ConeGeometry(0.005, 0.014, 5), hornM, g, s * 0.05 + k * 0.011, 0.008, 0.092);
        kr.rotation.x = Math.PI / 2;
      }
      teil(kugel(0.016, 8), haut, g, s * 0.038, 0.112, 0.074).scale.set(0.8, 1.3, 0.9); // Ärmchen vor dem Bauch
    }
    // Stacheln den Rücken hinab
    for (const [y, z] of [[0.75, -0.66], [0.38, -0.92], [0.0, -1], [-0.36, -0.93]]) {
      const st = aufHaut(g, leibM, leibR, [0, y, z], -0.004);
      teil(new THREE.ConeGeometry(0.011, 0.026, 5), stachelM, st, 0, 0, 0.011).rotation.x = Math.PI / 2;
    }
    // Kopf: groß und rund, Schnauze vorn, Lächeln, Nasenlöcher
    const kopfM = [0, 0, 0];
    const kopfR = [0.062, 0.0558, 0.0639];
    const kopf = gruppe(g, 0, 0.215, 0.03);
    teil(kugel(0.062, 18), haut, kopf, 0, 0, 0).scale.set(1, 0.9, 1.03);
    const schnM = [0, -0.016, 0.052];
    const schnR = [0.036, 0.0259, 0.036];
    teil(kugel(0.036, 14), haut, kopf, ...schnM).scale.set(1, 0.72, 1);
    for (const s of [-1, 1]) {
      const n = aufHaut(kopf, schnM, schnR, [s * 0.35, 0.35, 0.87], -0.002);
      teil(kugel(0.0055, 6), schwarz, n, 0, 0, 0).scale.set(1, 0.7, 0.5);
    }
    const mund = teil(new THREE.TorusGeometry(0.02, 0.0024, 4, 14, Math.PI * 0.6), schwarz, kopf, 0, -0.012, 0.082);
    mund.rotation.z = Math.PI * 1.2;
    // Augen: golden mit Schlitz, Glanzpunkt; darüber ein Brauenwulst
    const augen = [];
    for (const s of [-1, 1]) {
      const a = aufHaut(kopf, kopfM, kopfR, [s * 0.5, 0.2, 0.84], -0.004);
      teil(kugel(0.017, 12), augenM, a, 0, 0, 0);
      teil(kugel(0.011, 8), schwarz, a, 0, 0, 0.0135).scale.set(0.32, 1, 0.4); // Schlitz, steht 1 mm vor der Iris
      teil(kugel(0.0035, 6), weiss, a, s * 0.005, 0.006, 0.0165);
      augen.push(a);
      const braue = aufHaut(kopf, kopfM, kopfR, [s * 0.46, 0.5, 0.73], -0.004);
      const b = teil(kugel(0.016, 10), haut, braue, 0, 0, 0);
      b.scale.set(1.35, 0.42, 0.75);
      b.rotation.z = -s * 0.22; // innen höher: freundlich (andersherum schaute er grimmig)
      // Hörner nach hinten oben, kleine Ohrflossen seitlich
      const ho = aufHaut(kopf, kopfM, kopfR, [s * 0.42, 0.72, -0.4], -0.004);
      const horn = teil(new THREE.ConeGeometry(0.011, 0.055, 7), hornM, ho, 0, 0, 0.024);
      horn.rotation.x = Math.PI / 2 - 0.35;
      const oh = aufHaut(kopf, kopfM, kopfR, [s * 0.95, 0.2, -0.25], -0.004);
      const flosse = teil(new THREE.ConeGeometry(0.016, 0.036, 3), stachelM, oh, 0, 0, 0.014);
      flosse.rotation.x = Math.PI / 2;
      flosse.scale.set(1, 1, 0.3);
    }
    const nackenSt = aufHaut(kopf, kopfM, kopfR, [0, 0.42, -0.9], -0.004);
    teil(new THREE.ConeGeometry(0.009, 0.02, 5), stachelM, nackenSt, 0, 0, 0.008).rotation.x = Math.PI / 2;
    // Flügel: Haut mit Bogenkante hinten, Knochen zu den Spitzen; liegen waagerecht (Vorderkante vorn) und schlagen
    // um die Längsachse des Körpers auf und ab, ein wenig nach hinten gepfeilt
    const form = new THREE.Shape();
    form.moveTo(0, 0);
    form.lineTo(0.035, 0.04);
    form.lineTo(0.11, 0.08);
    form.quadraticCurveTo(0.085, 0.045, 0.115, 0.012);
    form.quadraticCurveTo(0.08, -0.002, 0.075, -0.035);
    form.quadraticCurveTo(0.045, -0.015, 0.01, -0.03);
    form.lineTo(0, 0);
    const hautGeo = new THREE.ShapeGeometry(form, 8);
    const knochenGeo = new THREE.CylinderGeometry(0.0032, 0.0022, 1, 5);
    const fluegel = [-1, 1].map((s) => {
      const pfeil = gruppe(g, s * 0.034, 0.152, -0.058);
      pfeil.rotation.y = s * 0.35;
      const schlag = gruppe(pfeil, 0, 0, 0);
      const f = teil(hautGeo, hautM, schlag, 0, 0, 0);
      f.rotation.x = Math.PI / 2;
      f.scale.set(1.25 * s, 1.25, 1);
      for (const [x0, y0, x1, y1] of [[0, 0, 0.035, 0.04], [0.035, 0.04, 0.11, 0.08], [0.035, 0.04, 0.115, 0.012], [0.035, 0.04, 0.075, -0.035]]) {
        const lang = Math.hypot(x1 - x0, y1 - y0);
        const kn = teil(knochenGeo, knochenM, f, (x0 + x1) / 2, (y0 + y1) / 2, 0);
        kn.scale.set(1, lang, 1);
        kn.rotation.z = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2;
      }
      return { schlag, s };
    });
    // Schwanz: ein Schlauch, dick an der Wurzel; die Spitze folgt seiner Richtung
    const N = 10;
    const punkte = Array.from({ length: N }, () => new THREE.Vector3());
    const smat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, emissive: "#24104a", emissiveIntensity: 0.5 });
    h.mats.add(smat);
    const schwanz = createSchlauch({ punkte: N, rund: 8, material: smat, radius: (k) => 0.032 * (1 - k) + 0.006, farbe: () => HAUT });
    g.add(schwanz.mesh);
    h.geos.add(schwanz.mesh.geometry);
    const spitze = teil(new THREE.ConeGeometry(0.024, 0.05, 4), stachelM, g, 0, 0, 0);
    const richtung = new THREE.Vector3();
    const HOCH = new THREE.Vector3(0, 1, 0);
    laeufe.push((time, dt, ctx) => {
      const schlag = Math.sin(time * 6);
      for (const f of fluegel) f.schlag.rotation.z = f.s * (0.55 + 0.4 * schlag);
      for (let i = 0; i < N; i += 1) {
        const s = i / (N - 1);
        punkte[i].set(Math.sin(time * 1.8 - s * 2.6) * 0.05 * s + 0.05 * s * s, 0.045 - 0.035 * s + 0.07 * s * s, -0.068 - 0.15 * s);
      }
      schwanz.setze(punkte);
      richtung.subVectors(punkte[N - 1], punkte[N - 2]).normalize();
      spitze.position.copy(punkte[N - 1]).addScaledVector(richtung, 0.018);
      spitze.quaternion.setFromUnitVectors(HOCH, richtung);
      kopf.rotation.y = Math.sin(time * 0.8) * 0.3;
      kopf.rotation.x = -0.12 * (ctx?.kick || 0);
      blinzeln(augen, time, 4.3, 1.1);
    });
  }
  return g;
}
