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
    // ── Papagei: rot mit blauen und gelben Flügeln, krummer Schnabel; nickt auf jeden Schlag
    const rot = std("#d8262f", { roughness: 0.5, emissive: "#5a0a0e", emissiveIntensity: 0.45 });
    const blau = std("#2a5bd7", { roughness: 0.5, emissive: "#0c1f55", emissiveIntensity: 0.45 });
    const gelb = std("#ffc83d", { roughness: 0.5, emissive: "#6a4a08", emissiveIntensity: 0.45 });
    const leib = teil(kugel(0.07, 14), rot, g, 0, 0.12, 0);
    leib.scale.set(0.9, 1.35, 0.95);
    for (const s of [-1, 1]) {
      const fl = teil(kugel(0.055, 10), blau, g, s * 0.06, 0.12, -0.015);
      fl.scale.set(0.35, 1.2, 0.95);
      const fs = teil(kugel(0.03, 8), gelb, g, s * 0.064, 0.165, 0.005);
      fs.scale.set(0.35, 0.8, 0.8);
    }
    const schwanz = teil(new THREE.BoxGeometry(0.05, 0.16, 0.02), blau, g, 0, 0.02, -0.07);
    schwanz.rotation.x = -0.5;
    const kopf = gruppe(g, 0, 0.225, 0.02);
    teil(kugel(0.055, 14), rot, kopf, 0, 0, 0);
    const schnabel = teil(new THREE.ConeGeometry(0.022, 0.06, 8), std("#2a2420", { roughness: 0.4 }), kopf, 0, -0.012, 0.062);
    schnabel.rotation.x = Math.PI / 2 + 0.6;
    teil(kugel(0.024, 8), std("#f4f1ea"), kopf, 0, 0.005, 0.03).scale.set(1.6, 1, 0.8); // weißes Gesicht
    for (const s of [-1, 1]) auge(s * 0.036, 0.01, 0.038, 0.011);
    for (const s of [-1, 1]) teil(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 5), std("#3a3430"), g, s * 0.025, 0.012, 0.02); // Krallen
    laeufe.push((time, dt, ctx) => {
      const k = ctx?.kick || 0;
      kopf.rotation.x = 0.35 * k - 0.05;
      kopf.position.z = 0.02 + 0.02 * k;
      g.rotation.y = Math.sin(time * 0.7) * 0.25;
    });
  } else if (nr === 5) {
    // ── Mini-Drache: violett mit grünem Bauch, Hörner, Flügel aus Haut, die schlagen; glühende Augen, Schwanz mit Spitze
    const haut = std("#6a3fb8", { roughness: 0.45, emissive: "#24104a", emissiveIntensity: 0.5 });
    const bauchM = std("#7fd16a", { roughness: 0.6, emissive: "#1e4a14", emissiveIntensity: 0.4 });
    const hornM = std("#f0e4c4", { roughness: 0.4 });
    const leib = teil(kugel(0.085, 14), haut, g, 0, 0.1, -0.01);
    leib.scale.set(0.9, 1.05, 1.15);
    teil(kugel(0.05, 10), bauchM, g, 0, 0.09, 0.06).scale.set(1, 1.4, 0.5);
    const hals = teil(new THREE.CylinderGeometry(0.035, 0.05, 0.1, 10), haut, g, 0, 0.18, 0.04);
    hals.rotation.x = 0.4;
    const kopf = gruppe(g, 0, 0.245, 0.085);
    const kp = teil(kugel(0.05, 12), haut, kopf, 0, 0, 0);
    kp.scale.set(1, 0.85, 1.35);
    const augenM = std("#ffcf3a", { emissive: "#ff9a10", emissiveIntensity: 1.2 });
    for (const s of [-1, 1]) {
      teil(kugel(0.012, 8), augenM, kopf, s * 0.032, 0.018, 0.04);
      const horn = teil(new THREE.ConeGeometry(0.012, 0.06, 6), hornM, kopf, s * 0.025, 0.05, -0.03);
      horn.rotation.x = -0.6;
      teil(kugel(0.006, 6), schwarz, kopf, s * 0.012, -0.012, 0.066); // Nüstern
    }
    const fluegel = [-1, 1].map((s) => {
      const fg = gruppe(g, s * 0.05, 0.16, -0.04);
      const form = new THREE.Shape();
      form.moveTo(0, 0);
      form.lineTo(0.16, 0.08);
      form.lineTo(0.13, 0.0);
      form.lineTo(0.16, -0.05);
      form.lineTo(0.09, -0.04);
      form.lineTo(0.05, -0.07);
      form.lineTo(0, -0.02);
      const geo = new THREE.ShapeGeometry(form, 6);
      const fm = std("#9b6cf0", { side: THREE.DoubleSide, roughness: 0.5, emissive: "#3a1a7a", emissiveIntensity: 0.5 });
      const f = teil(geo, fm, fg, 0, 0, 0);
      f.scale.x = s;
      f.rotation.y = -s * 0.3;
      return { fg, s };
    });
    const N = 9;
    const punkte = Array.from({ length: N }, () => new THREE.Vector3());
    const smat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, emissive: "#24104a", emissiveIntensity: 0.5 });
    h.mats.add(smat);
    const schwanz = createSchlauch({ punkte: N, rund: 8, material: smat, radius: (k) => 0.03 * (1 - k) + 0.006, farbe: () => "#6a3fb8" });
    g.add(schwanz.mesh);
    h.geos.add(schwanz.mesh.geometry);
    const spitze = teil(new THREE.ConeGeometry(0.022, 0.045, 4), bauchM, g, 0, 0, 0);
    laeufe.push((time) => {
      const schlag = Math.sin(time * 7);
      for (const { fg, s } of fluegel) fg.rotation.z = s * (0.35 + 0.45 * schlag);
      for (let i = 0; i < N; i += 1) {
        const s = i / (N - 1);
        punkte[i].set(Math.sin(time * 1.8 - s * 2.6) * 0.05 * s, 0.05 - 0.04 * s + 0.08 * s * s, -0.07 - 0.16 * s);
      }
      schwanz.setze(punkte);
      spitze.position.copy(punkte[N - 1]);
      spitze.rotation.x = -Math.PI / 2;
      kopf.rotation.y = Math.sin(time * 0.8) * 0.3;
    });
  }
  return g;
}
