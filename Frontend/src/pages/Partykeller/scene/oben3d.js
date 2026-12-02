// scene/oben3d.js — was Runde 25 baut: Gogo-Käfige neben der Bühne, die VIP-Empore über der Bar mit ihrer Treppe, der
// Aufzug und die Dachterrasse. Reine Darstellung; Maße und Ebenen stehen in ../ebenen.js.
//
// Wie draußen gibt es keine neuen Lichter: alles leuchtet leicht in der eigenen Farbe. Und keine zwei Flächen liegen
// in derselben Ebene (siehe docs/ARBEITSWEISE-SPIELE.md): Geländer stehen auf dem Boden, nicht darin; Polster sitzen
// zwischen den Lehnen.
import * as THREE from "three";
import { baueVipRaeume } from "./vipRaeume.js";
import { AUFZUG, BAR2, BRUECKE, DACH, EMPORE, EMPORE2, KAEFIG, KAEFIGE, STEG, TREPPE, VIP_PFAD, VIP_SOFAS, VIP_TISCHE } from "../ebenen.js";
import { LOSE } from "../absturz.js";
import { baueVipTanz } from "./vipTanz3d.js";
import { fleckTextur, schrift } from "./aussen3d.js";
import { verschmelze } from "./verschmelzen.js";
import { baueTischLichter } from "./tischLicht.js";
import { baueDachDinge } from "./dachDinge.js";

/**
 * @param {{ root: THREE.Group, bild?: THREE.Texture }} o → { ziele, hindernisse, update, dispose }
 *   bild: das Bild der LED-Wand im Saal — die Bildschirme auf der Dachterrasse zeigen es mit
 */
export function baueOben({ root, bild = null, low = false, kaefigEltern = null }) {
  const g = new THREE.Group();
  root.add(g);
  const weg = [];
  const geteilt = new Map(); // Materialien, die sich mehrere Teile teilen (Schlüssel: Art, Farbe, Angaben)
  const std = (farbe, mehr = {}) => {
    // gleiche Farbe und gleiche Angaben → dasselbe Material (sonst bleibt jedes Teil beim Verschmelzen für sich:
    // ein Zeichenaufruf je Aufruf dieser Funktion). Nicht geteilt wird, was durchscheint oder eine Textur trägt —
    // solche Materialien werden später einzeln verändert (Deckkraft, Bild).
    const key = mehr.transparent || Object.values(mehr).some((x) => x && typeof x === "object") ? null : `std|${farbe}|${JSON.stringify(mehr)}`;
    if (key && geteilt.has(key)) return geteilt.get(key);
    const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.8, ...mehr });
    weg.push(m);
    if (key) geteilt.set(key, m);
    return m;
  };
  const matt = (farbe, hell = 0.35, mehr = {}) => std(farbe, { emissive: farbe, emissiveIntensity: hell, ...mehr });
  const basis = (farbe, mehr = {}) => {
    // gleiche Farbe und gleiche Angaben → dasselbe Material (sonst bleibt jedes Teil beim Verschmelzen für sich:
    // ein Zeichenaufruf je Aufruf dieser Funktion). Nicht geteilt wird, was durchscheint oder eine Textur trägt —
    // solche Materialien werden später einzeln verändert (Deckkraft, Bild).
    const key = mehr.transparent || Object.values(mehr).some((x) => x && typeof x === "object") ? null : `basis|${farbe}|${JSON.stringify(mehr)}`;
    if (key && geteilt.has(key)) return geteilt.get(key);
    const m = new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false, ...mehr });
    weg.push(m);
    if (key) geteilt.set(key, m);
    return m;
  };
  const teil = (geo, m, x, y, z, eltern = g) => {
    weg.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = false;
    o.receiveShadow = false;
    eltern.add(o);
    return o;
  };
  const kasten = (w, h, d, m, x, y, z, eltern) => teil(new THREE.BoxGeometry(w, h, d), m, x, y, z, eltern);
  const zyl = (r0, r1, h, m, x, y, z, seg = 12, eltern) => teil(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, eltern);
  const rechtecke = [];
  const kreise = [];
  const schilder = [];
  const zielMat = new THREE.MeshBasicMaterial({ visible: false });
  weg.push(zielMat);
  const dunkel = matt("#1b1a22", 0.3, { roughness: 0.5 });
  const messing = std("#c9982f", { metalness: 0.7, roughness: 0.35, emissive: "#6b4d12", emissiveIntensity: 0.5 });
  const stahl = std("#b9bcc6", { metalness: 0.7, roughness: 0.3, emissive: "#55585f", emissiveIntensity: 0.45 });
  const fleckTex = fleckTextur();
  weg.push(fleckTex);
  const fleck = (x, y, z, r, farbe, staerke) => {
    const o = teil(new THREE.CircleGeometry(r, 28), basis(farbe, { map: fleckTex, transparent: true, opacity: staerke, blending: THREE.AdditiveBlending, depthWrite: false }), x, y, z);
    o.rotation.x = -Math.PI / 2;
    return o;
  };
  /** Geländer von (ax, az) nach (bx, bz) auf Höhe y0: Pfosten, Handlauf und eine Strebe auf halber Höhe. */
  const gelaender = (ax, az, bx, bz, y0, m = stahl) => {
    const lang = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(lang / 1.3));
    for (let i = 0; i <= n; i += 1) zyl(0.035, 0.035, 1.25, m, ax + ((bx - ax) * i) / n, y0 + 0.625, az + ((bz - az) * i) / n, 8);
    for (const h of [1.27, 0.66]) {
      const stab = zyl(0.03, 0.03, lang, m, (ax + bx) / 2, y0 + h, (az + bz) / 2, 8);
      // der Zylinder steht längs y: in Richtung des Geländers drehen
      stab.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(bx - ax, 0, bz - az).normalize());
    }
  };

  // ── Gogo-Käfige links und rechts der Bühne ──
  // Jeder Käfig ist eine eigene Gruppe: Bei „Dach auf“ steigt er als Ganzes mit der Tanzfläche durch seine eigene
  // kleine Luke im Dach (scene/dach.js) — samt dem, der darin tanzt (seit 26.11.2026). Am Boden bleibt nur das
  // unsichtbare Ziel zum Einsteigen.
  const kaefigZiele = [];
  const kegel = [];
  const tueren = []; // je Käfig die Stäbe der Tür: zu, solange jemand drin tanzt
  const kaefigGruppen = [];
  KAEFIGE.forEach((k, nr) => {
    const farbe = nr ? "#19d3c5" : "#ff3f9e";
    const kg = new THREE.Group();
    (kaefigEltern || g).add(kg);
    kaefigGruppen.push(kg);
    zyl(KAEFIG.radius, KAEFIG.radius + 0.08, KAEFIG.hoch, dunkel, k.x, KAEFIG.hoch / 2, k.z, 28, kg);
    // Bodenplatte: füllt das quadratische Loch im Saalboden, durch das der Käfig bei der Abfahrt nach unten fährt
    kasten(2.38, 0.05, 2.38, dunkel, k.x, -0.026, k.z, kg);
    const kante = teil(new THREE.TorusGeometry(KAEFIG.radius + 0.01, 0.03, 6, 36), basis(farbe), k.x, KAEFIG.hoch + 0.01, k.z, kg);
    kante.rotation.x = Math.PI / 2;
    // Unterseite: eine leuchtende Scheibe — fliegt der Käfig, sieht man sie von unten wie eine Düse
    const duese = teil(new THREE.CircleGeometry(KAEFIG.radius - 0.15, 28), basis(farbe), k.x, -0.06, k.z, kg);
    duese.rotation.x = Math.PI / 2;
    const HOCH = 3.3;
    // Stäbe rundum; vorn (zum Saal) bleiben zwei weg: dort steigt man ein
    for (let i = 0; i < 14; i += 1) {
      const w = (i / 14) * Math.PI * 2;
      if (Math.cos(w) > 0.86) continue; // (die Lücke schließt die Tür weiter unten)
      zyl(0.03, 0.03, HOCH, messing, k.x + Math.sin(w) * (KAEFIG.radius - 0.06), KAEFIG.hoch + HOCH / 2, k.z + Math.cos(w) * (KAEFIG.radius - 0.06), 8, kg);
    }
    // Tür vorn: drei Stäbe und ein Querriegel — fällt zu, wenn jemand einsteigt (Nutzer 25.11.2026)
    const tuer = new THREE.Group();
    tuer.position.set(k.x, KAEFIG.hoch, k.z);
    kg.add(tuer);
    for (const w of [-0.32, 0, 0.32]) zyl(0.03, 0.03, HOCH, messing, Math.sin(w) * (KAEFIG.radius - 0.06), HOCH / 2, Math.cos(w) * (KAEFIG.radius - 0.06), 8, tuer);
    kasten(0.72, 0.06, 0.05, messing, 0, 1.25, KAEFIG.radius - 0.04, tuer);
    tuer.visible = false;
    tueren.push(tuer);
    const ring = teil(new THREE.TorusGeometry(KAEFIG.radius - 0.06, 0.045, 6, 36), messing, k.x, KAEFIG.hoch + HOCH, k.z, kg);
    ring.rotation.x = Math.PI / 2;
    zyl(0.16, 0.16, 0.12, basis(farbe), k.x, KAEFIG.hoch + HOCH + 0.1, k.z, 14, kg);
    // Lichtkegel von oben: wer drin tanzt, steht im Licht
    const kg2 = teil(new THREE.ConeGeometry(KAEFIG.radius - 0.1, HOCH, 24, 1, true), basis(farbe, { transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), k.x, KAEFIG.hoch + HOCH / 2, k.z, kg);
    kegel.push(kg2);
    // zwei Leuchtringe um das hohe Podest (je 1 cm vor seiner Wand)
    for (const y of [0.35, KAEFIG.hoch - 0.3]) {
      const r = teil(new THREE.TorusGeometry(KAEFIG.radius + 0.08 - (0.08 * y) / KAEFIG.hoch + 0.01, 0.02, 6, 36), basis(farbe), k.x, y, k.z, kg);
      r.rotation.x = Math.PI / 2;
    }
    const z = zyl(KAEFIG.radius + 0.15, KAEFIG.radius + 0.15, KAEFIG.hoch + HOCH + 0.2, zielMat, k.x, (KAEFIG.hoch + HOCH + 0.2) / 2, k.z, 12);
    z.userData.nr = nr;
    kaefigZiele.push(z);
    kreise.push({ x: k.x, z: k.z, r: KAEFIG.radius + 0.05 });
    // Treppe vor der Tür (zum Saal, +z): fünf Stufen, jede mit Leuchtkante. Sie gehört NICHT zur Gruppe des Käfigs —
    // fliegt er oder fährt er in den Keller, bleibt sie stehen (sie liegt auch außerhalb seines Lochs im Boden).
    const STUFEN = 5;
    const T0 = KAEFIG.radius + 0.17; // Beginn der Treppe vor dem Käfig (das Loch im Boden reicht bis 1,2 m)
    const tief = KAEFIG.treppe / STUFEN;
    for (let i = 0; i < STUFEN; i += 1) {
      const h = (KAEFIG.hoch * (STUFEN - i)) / STUFEN;
      const zs = k.z + T0 + tief * (i + 0.5);
      kasten(1.2, h, tief, dunkel, k.x, h / 2, zs);
      kasten(1.22, 0.025, 0.03, basis(farbe), k.x, h - 0.02, zs + tief / 2 + 0.006);
    }
    rechtecke.push({ x0: k.x - 0.65, x1: k.x + 0.65, z0: k.z + T0 - 0.05, z1: k.z + T0 + KAEFIG.treppe });
  });

  // ── VIP-Empore über der Bar ──
  const E = EMPORE;
  const eb = E.x1 - E.x0;
  const et = E.z1 - E.z0;
  const emx = (E.x0 + E.x1) / 2;
  const emz = (E.z0 + E.z1) / 2;
  const BODEN_D = 0.16;
  kasten(eb, BODEN_D, et, dunkel, emx, E.hoch - BODEN_D / 2, emz);
  // leuchtende Kante zur Tanzfläche hin und ein Teppich auf dem Boden
  kasten(0.05, 0.08, et - 0.1, basis("#ff3f9e"), E.x0 - 0.03, E.hoch - 0.08, emz);
  kasten(eb - 1.0, 0.012, et - 1.0, matt("#3a1620", 0.3, { roughness: 1 }), emx, E.hoch + 0.006, emz);
  gelaender(E.x0 + 0.08, E.z0 + 0.08, E.x0 + 0.08, E.z1 - 0.08, E.hoch, messing);
  // hinten (zur Bühne): seit dem 30.11.2026 erst ab dem zweiten Pfosten — im ersten Feld an der Ecke hängt das lose
  // Stück (Geheimnis, unten und ../absturz.js). Die Pfosten stehen an denselben Stellen wie vorher (±2 mm); den
  // Eckpfosten hat das Geländer zum Saal (vorher standen dort zwei Pfosten ineinander).
  gelaender(LOSE.x1, E.z0 + 0.08, E.x1 - 0.2, E.z0 + 0.08, E.hoch, messing);
  // (vorn links geht der Steg ab: das Geländer beginnt erst rechts davon)
  gelaender(STEG.x1 + 0.08, E.z1 - 0.08, TREPPE.x0 - 0.1, E.z1 - 0.08, E.hoch, messing);
  // zwei Stützen unter der Vorderkante
  for (const z of [E.z0 + 1.6, E.z1 - 1.6]) {
    zyl(0.16, 0.16, E.hoch - BODEN_D, dunkel, E.x0 + 0.35, (E.hoch - BODEN_D) / 2, z, 12);
    kreise.push({ x: E.x0 + 0.35, z, r: 0.2 });
  }
  // ── Einrichtung der beiden VIP-Flächen (Lage der Möbel: ../ebenen.js VIP_SOFAS, VIP_TISCHE — dort steht auch,
  // wo man deshalb nicht laufen kann). Seit 26.11.2026: Sitzgruppen statt zweier einzelner Sofas, die Wand dahinter
  // verkleidet, der Schriftzug groß AN der Wand (er hing vorher 56 cm davor in der Luft).
  const WAND_X = 19.97; // Innenseite der Saalwand, knapp davor (auf beiden Seiten gleich, links mit Minus)
  const stoffe = [
    [matt("#7a2633", 0.38, { roughness: 0.9 }), matt("#5a1a26", 0.38, { roughness: 0.9 })],
    [matt("#1f5a66", 0.38, { roughness: 0.9 }), matt("#15434c", 0.38, { roughness: 0.9 })],
  ];
  /** Ein Sofa: Sitz, Lehne und zwei Armlehnen. Die Armlehnen stehen 2 cm neben dem Sitz (keine geteilten Flächen). */
  const sofa = (s) => {
    const [sitzM, lehneM] = stoffe[s.fl];
    const quer = s.blick % 2 === 1; // steht längs z
    const vor = s.blick === 0 || s.blick === 1 ? 1 : -1; // die Sitzseite zeigt nach +z bzw. +x
    // u = entlang des Sofas, v = von der Lehne zur Sitzkante
    const stueck = (su, sv, h, u, v, m) => kasten(quer ? sv : su, h, quer ? su : sv, m, s.x + (quer ? v * vor : u), E.hoch + 0.02 + h / 2, s.z + (quer ? u : v * vor));
    stueck(s.lang - 0.52, 0.73, 0.5, 0, 0.135, sitzM);
    stueck(s.lang - 0.52, 0.26, 1.0, 0, -0.37, lehneM);
    for (const seite of [-1, 1]) stueck(0.24, 1.0, 0.72, seite * (s.lang / 2 - 0.12), 0, lehneM);
  };
  VIP_SOFAS.forEach(sofa);
  /** Niedriger Tisch mit Leuchtkante; darauf ein Sektkühler mit Flasche. */
  const kuehlerM = std("#c9ccd4", { metalness: 0.8, roughness: 0.25, emissive: "#5a5d66", emissiveIntensity: 0.5 });
  const flascheM = matt("#1f5a3c", 0.45, { roughness: 0.3 });
  VIP_TISCHE.forEach((t) => {
    const kante = basis(t.fl ? "#19d3c5" : "#ff3f9e");
    zyl(t.r, t.r, 0.05, dunkel, t.x, E.hoch + 0.47, t.z, 24);
    zyl(t.r + 0.012, t.r + 0.012, 0.018, kante, t.x, E.hoch + 0.43, t.z, 24);
    zyl(0.08, 0.3, 0.42, messing, t.x, E.hoch + 0.225, t.z, 12);
    zyl(0.15, 0.11, 0.24, kuehlerM, t.x, E.hoch + 0.615, t.z, 14);
    const flasche = zyl(0.045, 0.05, 0.3, flascheM, t.x + 0.03, E.hoch + 0.74, t.z, 10);
    flasche.rotation.z = -0.28;
    const hals = zyl(0.02, 0.03, 0.12, messing, t.x + 0.09, E.hoch + 0.93, t.z, 8);
    hals.rotation.z = -0.28;
  });
  // je VIP-Tisch eine kleine Lampe neben dem Sektkühler (seit 27.11.2026 — unter Schwarzlicht sah man die Tische kaum)
  const tischLichter = baueTischLichter(g, VIP_TISCHE.map((t) => ({ x: t.x, y: E.hoch + 0.495, z: t.z, r: t.r, lx: t.x - t.r * 0.55, lz: t.z + t.r * 0.35 })));
  /**
   * Wandverkleidung hinter einer Sitzgruppe: dunkle Tafel, senkrechte Leisten, oben eine Lichtleiste, zwei
   * Wandlampen mit ihrem Schein auf der Tafel — und darauf groß der Schriftzug. seite: +1 rechte Wand, −1 linke.
   */
  const verkleidung = (seite, z0, z1, hoch, farbe, licht, tafelFarbe) => {
    const lang = z1 - z0;
    const mz = (z0 + z1) / 2;
    const x = seite * (WAND_X - 0.03);
    kasten(0.04, hoch, lang, matt(tafelFarbe, 0.55, { roughness: 0.85 }), x, E.hoch + 0.02 + hoch / 2, mz);
    // Leisten: schmale Platten VOR der Tafel (nicht in ihr), in gleichem Abstand
    const leisteM = std(farbe, { metalness: 0.6, roughness: 0.4, emissive: farbe, emissiveIntensity: 0.22 });
    const n = Math.max(2, Math.round(lang / 1.5));
    for (let i = 0; i <= n; i += 1) kasten(0.02, hoch - 0.3, 0.05, leisteM, x - seite * 0.03, E.hoch + 0.02 + (hoch - 0.3) / 2, z0 + 0.06 + ((lang - 0.12) * i) / n);
    kasten(0.03, 0.045, lang - 0.04, basis(licht), x - seite * 0.035, E.hoch + 0.02 + hoch - 0.12, mz);
    // Wandlampen: kleiner leuchtender Zylinder, dahinter sein Schein als weicher Fleck auf der Tafel
    const scheinM = basis(licht, { map: fleckTex, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const lz of [z0 + lang * 0.14, z1 - lang * 0.14]) {
      zyl(0.06, 0.09, 0.26, basis("#fff1d0"), x - seite * 0.12, E.hoch + 1.95, lz, 10);
      kasten(0.1, 0.03, 0.03, messing, x - seite * 0.07, E.hoch + 1.84, lz);
      const schein = teil(new THREE.CircleGeometry(1.25, 28), scheinM, x - seite * 0.045, E.hoch + 1.9, lz);
      schein.rotation.y = -seite * (Math.PI / 2);
    }
  };
  // rechts, über der Bar (die Wand hinter der Treppe bleibt Ziegel)
  verkleidung(1, E.z0 + 0.1, 1.6, 3.1, "#c9982f", "#ffd23f", "#2a1420");
  const vip = schrift("VIP", "#ffd23f", 5.2);
  vip.mesh.position.set(WAND_X - 0.085, E.hoch + 2.35, -2.6);
  vip.mesh.rotation.y = -Math.PI / 2;
  g.add(vip.mesh);
  schilder.push(vip);
  // warmer Schein auf dem Teppich vor der Sitzgruppe (ein Lichtfleck, keine Lampe)
  fleck(17.2, E.hoch + 0.02, -2.6, 3.4, "#ffb86a", 0.16);
  // unsichtbares Ziel am Geländer zur Tanzfläche: von hier wirft man Konfetti hinunter
  // (eine hohe Wand knapp vor dem Geländer: man trifft sie, ob man aufs Geländer schaut oder hinunter in den Saal)
  const konfettiZiel = kasten(0.2, 6.5, et - 0.4, zielMat, E.x0 - 0.2, E.hoch + 0.4, emz);

  // ── Steg nach vorn, Brücke über den Eingang, zweite VIP-Fläche über den Sofas (alles auf Höhe der Empore) ──
  // Die Platten stoßen nur an ihren Kanten aneinander; Geländer stehen 8 cm innen auf dem Boden.
  const platte = (r) => kasten(r.x1 - r.x0, BODEN_D, r.z1 - r.z0, dunkel, (r.x0 + r.x1) / 2, E.hoch - BODEN_D / 2, (r.z0 + r.z1) / 2);
  platte(STEG);
  platte(BRUECKE);
  platte(EMPORE2);
  const G = 0.08;
  gelaender(STEG.x0 + G, STEG.z0, STEG.x0 + G, BRUECKE.z0 + G, E.hoch, messing); // Steg, Saalseite
  gelaender(STEG.x1 - G, STEG.z0, STEG.x1 - G, BRUECKE.z1 - G, E.hoch, messing); // Steg und Brückenkopf, Wandseite
  // Brücke, Saalseite — seit 27.11.2026 mit einer Öffnung in der Mitte: dort geht der gläserne Pfad ab (VIP_PFAD)
  // (am 30.11.2026 hing hier einen halben Tag lang das lose Stück — seit dem Abend hängt es hinten an der Empore)
  gelaender(STEG.x0 + G, BRUECKE.z0 + G, VIP_PFAD.x1 - G, BRUECKE.z0 + G, E.hoch, messing);
  gelaender(VIP_PFAD.x0 + G, BRUECKE.z0 + G, EMPORE2.x1 + G, BRUECKE.z0 + G, E.hoch, messing);
  gelaender(STEG.x1 - G, BRUECKE.z1 - G, EMPORE2.x0 + G, BRUECKE.z1 - G, E.hoch, messing); // Brücke, Wandseite
  gelaender(EMPORE2.x1 - G, BRUECKE.z0 + G, EMPORE2.x1 - G, EMPORE2.z0 + G, E.hoch, messing); // VIP 2, Saalseite
  gelaender(EMPORE2.x0 + G, EMPORE2.z0 + G, EMPORE2.x1 - G, EMPORE2.z0 + G, E.hoch, messing); // VIP 2, hinteres Ende
  // leuchtende Kanten zum Saal hin
  // (an der Brücke zwei Stücke: dazwischen setzt der gläserne Pfad an)
  kasten(STEG.x0 - VIP_PFAD.x1 - 0.05, 0.08, 0.05, basis("#19d3c5"), (VIP_PFAD.x1 + STEG.x0) / 2, E.hoch - 0.08, BRUECKE.z0 - 0.03);
  kasten(VIP_PFAD.x0 - EMPORE2.x1 - 0.05, 0.08, 0.05, basis("#19d3c5"), (EMPORE2.x1 + VIP_PFAD.x0) / 2, E.hoch - 0.08, BRUECKE.z0 - 0.03);
  // ── Das lose Stück Geländer (Geheimnis seit 30.11.2026, ../absturz.js): Handlauf und Strebe im ersten Feld des
  // hinteren Empore-Geländers, an der Ecke zum Saal. Seit dem Abend des 30.11.2026 ohne Absperrband und kaum schief
  // (Nutzer: „ohne das Band und nicht so offensichtlich“): Die Stäbe enden 3 cm vor der Mitte der Pfosten — noch in
  // ihnen —, und es hängt nur 3 cm nach außen. Von unten sieht es aus wie das übrige Geländer; wer davorsteht, kann es
  // bemerken, sicher erst, wenn es beim Dagegendrücken wackelt. Eigene Gruppe — sie wird nicht verschmolzen: Sie wackelt
  // und fällt beim Sturz mit hinunter in den Saal.
  const lose = new THREE.Group();
  g.add(lose);
  const loseMitte = (LOSE.x0 + LOSE.x1) / 2;
  const loseLang = LOSE.x1 - LOSE.x0 - 0.06;
  const loseZ = E.z0 + 0.08;
  const LOSE_SCHIEF = 0.025; // so weit hängt es nach außen (Bogenmaß; am Handlauf gut 3 cm)
  // wo es nach dem Sturz liegt: vor der Person (sie liegt bei LOSE.landung), außerhalb des Kreises der Schwestern (Radius
  // gut 1 m, siehe einsatz3d.js standVon) — liegend reicht es von hier noch 1,3 m weiter Richtung Bühne
  const LOSE_UNTEN = { x: loseMitte + 0.2, y: 0.06, z: LOSE.landung - 1.3 };
  for (const h of [1.27, 0.66]) {
    const stab = zyl(0.03, 0.03, loseLang, messing, 0, h, 0, 8, lose);
    stab.rotation.z = Math.PI / 2;
  }
  lose.position.set(loseMitte, E.hoch, loseZ);
  lose.rotation.x = -LOSE_SCHIEF;
  // gläserner Pfad und VIP-Tanzfläche (eigenes Bauteil; Säulen darunter sind Hindernisse im Saal)
  const vipTanz = baueVipTanz({ g, decke: 9.5 }); // (Decke des Saals: scene/saal.js SAAL.hoehe)
  kreise.push(...vipTanz.kreise);
  kasten(0.05, 0.08, BRUECKE.z0 - EMPORE2.z0 - 0.1, basis("#ff3f9e"), EMPORE2.x1 + 0.03, E.hoch - 0.08, (EMPORE2.z0 + BRUECKE.z0) / 2);
  // Stützen: unter der Brücke an der Wand, unter Steg und VIP 2 an der Saalkante (zwischen den Sitzecken)
  for (const [x, z] of [[-12.2, 13.2], [-4.2, 13.2], [4.2, 13.2], [12.2, 13.2], [STEG.x0 + 0.3, 7.4], [EMPORE2.x1 - 0.3, -3.5], [EMPORE2.x1 - 0.3, 2.7], [EMPORE2.x1 - 0.3, 9.2], [EMPORE2.x1 - 0.3, -9.0], [EMPORE2.x1 - 0.3, -13.4]]) {
    zyl(0.14, 0.14, E.hoch - BODEN_D, dunkel, x, (E.hoch - BODEN_D) / 2, z, 12);
    kreise.push({ x, z, r: 0.18 });
  }
  // VIP 2: Teppich; Sofas, Tische und Wandverkleidung baut der Abschnitt „Einrichtung“ weiter oben mit
  kasten(EMPORE2.x1 - EMPORE2.x0 - 1.0, 0.012, 7.1 - (EMPORE2.z0 + 0.5), matt("#12303a", 0.3, { roughness: 1 }), (EMPORE2.x0 + EMPORE2.x1) / 2, E.hoch + 0.006, (EMPORE2.z0 + 0.5 + 7.1) / 2);
  // (die Tafel endet unter dem Schriftzug „PARTYKELLER“, der an derselben Wand auf 7,2 m hängt)
  // (seit 27.11.2026 nur noch hinter dem Sofa: davor sind in der Wand die Türen zu den VIP-Räumen — scene/vipRaeume.js)
  verkleidung(-1, 2.0, 6.4, 2.45, "#3fb7ad", "#19d3c5", "#0f262c");
  const vip2 = schrift("VIP", "#19d3c5", 4.2);
  vip2.mesh.position.set(-(WAND_X - 0.085), E.hoch + 1.72, 4.2);
  vip2.mesh.rotation.y = Math.PI / 2;
  g.add(vip2.mesh);
  schilder.push(vip2);
  fleck(-17.6, E.hoch + 0.02, 4.2, 3.0, "#7fe6dc", 0.13);
  // die drei VIP-Räume auf dieser Fläche: rotes Zimmer, Whirlpool, Foyer des Casinos (scene/vipRaeume.js; seit Runde 59)
  const raeume = baueVipRaeume({ g, kasten, zyl, teil, basis, matt, std, messing, zielMat, fleck, schrift, schilder, hoch: E.hoch, low });
  const konfettiZiel2 = kasten(0.2, 6.5, BRUECKE.z0 - EMPORE2.z0 - 0.4, zielMat, EMPORE2.x1 + 0.2, E.hoch + 0.4, (EMPORE2.z0 + BRUECKE.z0) / 2);

  // ── Treppe an der rechten Wand: Stufen, Absatz oben, Handlauf, unten das VIP-Schild mit Seil ──
  const T = TREPPE;
  const tb = T.x1 - T.x0;
  const tmx = (T.x0 + T.x1) / 2;
  const stufenM = matt("#2a2831", 0.3, { roughness: 0.6 });
  const STUFEN = 12;
  const lauf = T.unten - (T.oben + 0.45);
  for (let i = 0; i < STUFEN; i += 1) {
    const h = (E.hoch * (i + 1)) / STUFEN;
    const tief = lauf / STUFEN;
    kasten(tb, h, tief, stufenM, tmx, h / 2, T.unten - tief * (i + 0.5));
    kasten(tb + 0.02, 0.03, 0.05, basis("#ffd23f"), tmx, h + 0.015, T.unten - tief * i - 0.025); // leuchtende Stufenkante
  }
  kasten(tb, BODEN_D, 0.448, dunkel, tmx, E.hoch - BODEN_D / 2, T.oben + 0.226); // (endet an der obersten Stufe; 2 mm weiter lag er auf ihr)
  const lauflinie = new THREE.LineCurve3(new THREE.Vector3(T.x0 - 0.02, 1.25, T.unten), new THREE.Vector3(T.x0 - 0.02, E.hoch + 1.27, T.oben + 0.45));
  teil(new THREE.TubeGeometry(lauflinie, 2, 0.035, 8), messing, 0, 0, 0);
  for (let i = 0; i <= 4; i += 1) {
    const p = lauflinie.getPoint(i / 4);
    zyl(0.03, 0.03, 1.25, messing, p.x, p.y - 0.625, p.z, 8);
  }
  rechtecke.push({ x0: T.x0 - 0.1, x1: T.x1 + 0.1, z0: T.oben, z1: T.unten - 0.45 });
  // Aufsteller am Fuß der Treppe: Pfosten, darauf eine Tafel, davor die Schrift (sie hing vorher frei über dem Pfosten)
  const vipUnten = schrift("VIP", "#ffd23f", 2.3);
  vipUnten.mesh.position.set(T.x0 - 0.45, 1.66, T.unten + 0.165);
  g.add(vipUnten.mesh);
  schilder.push(vipUnten);
  kasten(0.8, 0.42, 0.04, dunkel, T.x0 - 0.45, 1.66, T.unten + 0.13);
  zyl(0.035, 0.035, 1.45, messing, T.x0 - 0.45, 0.725, T.unten + 0.13, 8);
  zyl(0.2, 0.22, 0.05, messing, T.x0 - 0.45, 0.025, T.unten + 0.13, 14);
  kreise.push({ x: T.x0 - 0.45, z: T.unten + 0.13, r: 0.12 });

  // ── Aufzug: Tür unten in der Vorderwand ──
  // (seit Runde 60 steht dort ein Schacht mit begehbarer Kabine in der Ecke vorn rechts: scene/aufzug3d.js baut Schacht,
  // Tür, Schild und Kabine. Hier bleibt nur das Ziel fürs Fadenkreuz — flach vor der Tür, die nach −x schaut.)
  const A = AUFZUG;
  const aufzugUnten = kasten(0.2, 2.9, 2.5, zielMat, A.unten.x + 1.1, 1.45, A.unten.z); // (in der Türebene: die Kamera steht 15 cm davor, nicht darin)

  // ── Dachterrasse ──
  const D = DACH;
  const db = D.x1 - D.x0;
  const dt2 = D.z1 - D.z0;
  const dmx = (D.x0 + D.x1) / 2;
  const dmz = (D.z0 + D.z1) / 2;
  // Deck aus Holzdielen (eine Fläche mit gemalten Fugen)
  const dielen = document.createElement("canvas");
  dielen.width = 256;
  dielen.height = 64;
  const dc = dielen.getContext("2d");
  for (let i = 0; i < 8; i += 1) {
    dc.fillStyle = ["#6b4a2e", "#73512f", "#644528", "#7a5734"][i % 4];
    dc.fillRect(i * 32, 0, 31, 64);
    dc.fillStyle = "#2a1c10";
    dc.fillRect(i * 32 + 31, 0, 1, 64);
  }
  const dielenTex = new THREE.CanvasTexture(dielen);
  dielenTex.colorSpace = THREE.SRGBColorSpace;
  dielenTex.wrapS = dielenTex.wrapT = THREE.RepeatWrapping;
  dielenTex.repeat.set(db / 1.6, dt2 / 4);
  weg.push(dielenTex);
  kasten(db, 0.07, dt2, std("#ffffff", { map: dielenTex, emissive: "#ffffff", emissiveMap: dielenTex, emissiveIntensity: 0.32, roughness: 0.9 }), dmx, D.hoch - 0.035, dmz);
  gelaender(D.x0 + 0.1, D.z0 + 0.1, D.x1 - 0.1, D.z0 + 0.1, D.hoch);
  gelaender(D.x0 + 0.1, D.z1 - 0.1, D.x1 - 0.1, D.z1 - 0.1, D.hoch);
  gelaender(D.x0 + 0.1, D.z0 + 0.1, D.x0 + 0.1, D.z1 - 0.1, D.hoch);
  gelaender(D.x1 - 0.1, D.z0 + 0.1, D.x1 - 0.1, D.z1 - 0.1, D.hoch);
  // Aufzugkabine oben
  // (Runde 60: Schacht und Kabine baut scene/aufzug3d.js; hier nur das Ziel fürs Fadenkreuz vor der Tür)
  const aufzugOben = kasten(0.2, 2.9, 2.5, zielMat, A.oben.x + 1.1, D.hoch + 1.45, A.oben.z);
  // kleine Bar: Tresen, Platte, Regal mit Flaschen dahinter
  const holz = matt("#3a2416", 0.4, { roughness: 0.6 });
  // (seit 29.11.2026 einen halben Meter weiter vorn: dahinter steht jetzt die Barkeeperin, saalSzene.js keeperDach)
  kasten(2.8, 1.4, 0.5, holz, BAR2.x, D.hoch + 0.7, 11.6);
  kasten(3.0, 0.06, 0.7, dunkel, BAR2.x, D.hoch + 1.44, 11.58);
  // Rückwand hinter dem Tresen: daran hängt das Regal (vorher schwebten Brett und Flaschen frei in der Luft)
  kasten(3.2, 3.3, 0.1, matt("#2a1c12", 0.4), BAR2.x, D.hoch + 1.65, 13.06);
  kasten(2.8, 0.05, 0.3, holz, BAR2.x, D.hoch + 2.3, 12.85);
  const flaschenFarben = ["#2f6b4f", "#c8a23a", "#8c2f3c", "#1f3d5a", "#d8d2c4", "#7a3b12"];
  flaschenFarben.forEach((farbe, i) => zyl(0.06, 0.07, 0.42, matt(farbe, 0.45, { roughness: 0.25 }), BAR2.x - 1.1 + i * 0.44, D.hoch + 2.54, 12.85, 10));
  const barSchild = schrift("BAR", "#f2e21b", 1.3);
  // (D.hoch + 3,15: auf 3,0 verdeckte der Kopf der Barkeeperin die Schrift)
  barSchild.mesh.position.set(BAR2.x, D.hoch + 3.15, 12.99);
  barSchild.mesh.rotation.y = Math.PI;
  g.add(barSchild.mesh);
  schilder.push(barSchild);
  const bar2Ziel = kasten(3.0, 2.6, 1.2, zielMat, BAR2.x, D.hoch + 1.3, 11.7);
  fleck(BAR2.x, D.hoch + 0.012, 10.6, 2.6, "#ffcf8f", 0.2);
  // (die Feuertonne ist seit Runde 55 eine Feuerschale mit Bänken: scene/dachDinge.js)
  // drei Liegen mit Blick über die Luke (seit Runde 55 1,8 m weiter links — rechts daneben steht die Feuerschale)
  const liegeM = matt("#e9e4d8", 0.35);
  const tuchM = [matt("#19b8c4", 0.4), matt("#ff5d8f", 0.4), matt("#f2c21b", 0.4)];
  [-5.2, -3.4, -1.6].forEach((x, i) => {
    kasten(0.8, 0.12, 1.5, liegeM, x, D.hoch + 0.42, 6.75);
    const lehne = kasten(0.8, 0.1, 0.75, liegeM, x, D.hoch + 0.66, 7.55);
    lehne.rotation.x = -0.55;
    kasten(0.7, 0.02, 0.9, tuchM[i], x, D.hoch + 0.49, 6.7);
    for (const [dx, dz] of [[-0.33, -0.6], [0.33, -0.6], [-0.33, 0.55], [0.33, 0.55]]) kasten(0.06, 0.36, 0.06, liegeM, x + dx, D.hoch + 0.18, 6.75 + dz);
  });

  // ── Was seit Runde 55 auf der Terrasse steht: Feuerschale mit Bänken und Marshmallows, Flaschendreh-Runde, Teleskop,
  // Raketenrampe, Lichterketten, Pflanzkübel (scene/dachDinge.js, Regeln ../dachSpiele.js) ──
  const dachDinge = baueDachDinge({ g, H: D.hoch, teil, kasten, zyl, basis, matt, std, fleck, weg, zielMat, schilder, low });

  // ── Bildschirme auf der Dachterrasse (seit 26.11.2026): Wer oben steht, sieht dasselbe wie an der LED-Wand im Saal —
  // was läuft, wer auflegt, die Wertung, den Countdown zum Drop. Einer groß an der Rückseite (zur Straße hin, damit er
  // den Blick über die Luke und aufs Feuerwerk nicht verstellt), einer an der Schmalseite neben der Bar. Jeder steht
  // auf zwei Pfosten; die dunkle Rückwand sitzt 4 cm hinter dem Bild.
  if (bild) {
    const schirmM = basis("#ffffff", { map: bild });
    const gestell = matt("#17171c", 0.35, { roughness: 0.6 });
    const schirm = (cx, cz, breit, ry) => {
      const hoch2 = (breit * 4.2) / 15; // Seitenverhältnis der LED-Wand
      const mitteY = D.hoch + 1.55 + hoch2 / 2;
      const quer = Math.abs(Math.sin(ry)) > 0.5; // steht längs z
      const nx = Math.sin(ry); // wohin das Bild zeigt
      const nz = Math.cos(ry);
      const b = teil(new THREE.PlaneGeometry(breit, hoch2), schirmM, cx, mitteY, cz);
      b.rotation.y = ry;
      kasten(quer ? 0.06 : breit + 0.24, hoch2 + 0.24, quer ? breit + 0.24 : 0.06, gestell, cx - nx * 0.07, mitteY, cz - nz * 0.07);
      for (const s of [-1, 1]) {
        const px = cx - nx * 0.16 + (quer ? 0 : s * (breit / 2 - 0.3));
        const pz = cz - nz * 0.16 + (quer ? s * (breit / 2 - 0.3) : 0);
        zyl(0.07, 0.09, mitteY - D.hoch + hoch2 / 2, gestell, px, D.hoch + (mitteY - D.hoch + hoch2 / 2) / 2, pz, 10);
      }
    };
    schirm(5.2, D.z1 - 0.12, 9.0, Math.PI); // groß, an der Rückseite, zeigt über das Deck
    schirm(D.x0 + 0.14, 8.3, 5.4, Math.PI / 2); // an der Schmalseite, zeigt längs über das Deck
  }

  // Leistung: alles Feste je Material zu einer Form (nicht: Ziele, Durchscheinendes, was flackert)
  const fest = (o) => o.material !== zielMat && !o.material.transparent && !dachDinge.frei.includes(o);
  weg.push(...verschmelze(g, fest));
  // (die Käfige je für sich: sie bewegen sich als Gruppe)
  for (const kg of kaefigGruppen) weg.push(...verschmelze(kg, (o) => !o.material.transparent));

  return {
    /** Ziele fürs Fadenkreuz: Käfige (userData.nr), Geländer der Empore, Aufzug unten und oben, Bar auf dem Dach. */
    ziele: { dachSitze: dachDinge.ziele.sitze, dose: dachDinge.ziele.dose, teleskop: dachDinge.ziele.teleskop, rampe: dachDinge.ziele.rampe, kaefige: kaefigZiele, konfetti: [konfettiZiel, konfettiZiel2], aufzugUnten, aufzugOben, bar2: bar2Ziel, gestell: raeume.ziele.gestell, bett: raeume.ziele.bett, maske: raeume.ziele.maske, kreuz: raeume.ziele.kreuz },
    /** Eine Rakete verlässt die Rampe auf dem Dach (sie fehlt dann ein paar Sekunden im Gestell). */
    rampeAbschuss: (time) => dachDinge.abschuss(time),
    /** Wie weit die Tür des VIP-Zimmers i offen ist (0 … 1; Runde 59 — das Casino wird nur bei geschlossener Tür ausgeblendet). */
    vipTuerOffen: (i) => raeume.tuerOffen(i),
    /** Was im Saal im Weg steht (Käfige, Treppe, Stützen der Empore). */
    hindernisse: { rechtecke, kreise },
    /**
     * Das lose Stück Geländer hinten an der Empore (../absturz.js): wackeln 0 … 1 — jemand drückt dagegen; stueck:
     * stueckStand() — es kippt mit der Person über die Kante und fällt flach vor sie in den Saal. time: Uhr der Szene.
     */
    lose({ wackeln = 0, stueck = null, time = 0 } = {}) {
      const f = stueck?.fallen || 0;
      const k = stueck?.weg || 0;
      if (f > 0 || k > 0) {
        lose.position.set(loseMitte + (LOSE_UNTEN.x - loseMitte) * f, E.hoch + (LOSE_UNTEN.y - E.hoch) * f, loseZ + (LOSE_UNTEN.z - loseZ) * f);
        lose.rotation.set(-LOSE_SCHIEF - (Math.PI / 2 - LOSE_SCHIEF) * Math.max(k, f), 0, f * 0.3);
      } else {
        // (drückt jemand dagegen, schlägt es nach außen aus und zittert — je länger, desto mehr)
        lose.position.set(loseMitte, E.hoch, loseZ);
        lose.rotation.set(-LOSE_SCHIEF - wackeln * (0.05 + 0.05 * Math.sin(time * 21)), 0, wackeln * 0.025 * Math.sin(time * 13));
      }
    },
    /**
     * besetzt: [steht jemand im rechten Käfig, im linken] — dann ist sein Lichtkegel heller;
     * hub: so hoch schweben die Käfige gerade (wie die Tanzfläche bei „Dach auf“, sonst 0)
     */
    // vipTueren: je Tür eines VIP-Raums, ob jemand davor oder dahinter steht (das Blatt fährt dann zur Seite)
    update(dt, time, besetzt = [false, false], hub = 0, vipTueren = [], uhr = null) {
      for (const kg of kaefigGruppen) kg.position.y = hub;
      vipTanz.update(time, uhr || undefined);
      raeume.update(dt, time, vipTueren);
      tueren.forEach((t, i) => {
        t.visible = !!besetzt[i];
      });
      kegel.forEach((k, i) => {
        k.material.opacity += ((besetzt[i] ? 0.26 : 0.08) - k.material.opacity) * Math.min(1, dt * 5);
      });
      dachDinge.update(dt, time, uhr?.spielt ? uhr.kick || 0 : 0);
    },
    dispose() {
      g.removeFromParent();
      raeume.dispose();
      vipTanz.dispose();
      tischLichter.dispose();
      for (const x of weg) x.dispose();
      for (const s of schilder) {
        s.mesh.geometry.dispose();
        s.mat.dispose();
        s.tex.dispose();
      }
    },
  };
}
