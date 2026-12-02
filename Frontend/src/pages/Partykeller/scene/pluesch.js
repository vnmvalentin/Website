// scene/pluesch.js — die Kuscheltiere aus dem Greifautomaten (Runde 38): Bär, Hase, Ente. Einmal gebaut, an zwei
// Stellen benutzt: im Automaten (scene/spassSpiele3d.js) und in der Hand des Gewinners (scene/partyTeile.js).
//
// Gebaut wird mit den Helfern des Aufrufers (teil, std, gruppe) — so räumt jeder seine Teile selbst wieder weg. Die
// Tiere sind etwa 0,26 m hoch, stehen mit dem Boden bei y = 0 und schauen nach +z. Weich und matt, mit etwas
// Eigenleuchten in ihrer Farbe (im Spaßraum hängen keine Lampen).
import * as THREE from "three";
import { verschmelzeTief } from "./verschmelzen.js";

/** Die Tiere nach ihrer Nummer als Sache für die Hand (teile.js DING.baer/hase/ente). */
export const PLUESCH = { 14: "baer", 15: "hase", 16: "ente" };

/**
 * Ein Kuscheltier bauen. art: "baer" | "hase" | "ente"; h: { teil(geo, mat, eltern, x, y, z), std(farbe, mehr),
 * gruppe(eltern, x, y, z), merke?(geo) }. → THREE.Group
 * Ein Tier bewegt sich nur als Ganzes: Am Ende werden seine 13–16 Teile je Material zu einer Form zusammengelegt
 * (Leistung 26.11.2026 — neun Tiere im Automaten waren gut 140 Zeichenaufrufe). merke: die neuen Formen zum Aufräumen.
 */
export function bauePluesch(art, h, eltern) {
  const g = h.gruppe(eltern);
  const fell = (farbe, glanz = 0.35) => h.std(farbe, { roughness: 1, emissive: farbe, emissiveIntensity: glanz });
  const kugel = (r) => new THREE.SphereGeometry(r, 16, 12);
  const auge = h.std("#111114", { roughness: 0.3, emissive: "#000000" });
  const augen = (y, z, abstand, r = 0.011) => {
    for (const s of [-1, 1]) h.teil(kugel(r), auge, g, s * abstand, y, z);
  };
  if (art === "baer") {
    const braun = fell("#8a5a34");
    const hell = fell("#e2c39a", 0.4);
    const rumpf = h.teil(kugel(0.085), braun, g, 0, 0.09, 0);
    rumpf.scale.set(1, 1.1, 0.9);
    // Bauch: ein helles Stück, das ein wenig aus dem Rumpf ragt (nicht in derselben Fläche)
    const bauch = h.teil(kugel(0.06), hell, g, 0, 0.085, 0.036);
    bauch.scale.set(1, 1.1, 0.7);
    h.teil(kugel(0.07), braun, g, 0, 0.2, 0.005);
    for (const s of [-1, 1]) {
      h.teil(kugel(0.026), braun, g, s * 0.052, 0.258, -0.005);
      h.teil(kugel(0.014), hell, g, s * 0.052, 0.259, 0.012);
      // Arme und Beine
      const arm = h.teil(new THREE.CapsuleGeometry(0.022, 0.05, 4, 8), braun, g, s * 0.085, 0.1, 0.02);
      arm.rotation.z = s * 0.7;
      h.teil(kugel(0.032), braun, g, s * 0.048, 0.022, 0.03).scale.set(1, 0.8, 1.2);
    }
    const schnauze = h.teil(kugel(0.03), hell, g, 0, 0.188, 0.058);
    schnauze.scale.set(1.15, 0.85, 0.8);
    h.teil(kugel(0.011), auge, g, 0, 0.198, 0.083);
    augen(0.218, 0.066, 0.026);
  } else if (art === "hase") {
    const weiss = fell("#f3eef2", 0.3);
    const rosa = fell("#ff9cc8", 0.45);
    const rumpf = h.teil(kugel(0.08), weiss, g, 0, 0.085, 0);
    rumpf.scale.set(1, 1.08, 0.92);
    h.teil(kugel(0.066), weiss, g, 0, 0.19, 0.008);
    for (const s of [-1, 1]) {
      // lange Ohren (ein Stück je Ohr), innen rosa — die Innenseite liegt etwas davor
      const ohr = h.gruppe(g, s * 0.03, 0.235, -0.005);
      ohr.rotation.z = -s * 0.22;
      h.teil(new THREE.CapsuleGeometry(0.02, 0.11, 4, 8), weiss, ohr, 0, 0.07, 0).scale.set(1, 1, 0.55);
      h.teil(new THREE.CapsuleGeometry(0.011, 0.085, 4, 8), rosa, ohr, 0, 0.07, 0.009).scale.set(1, 1, 0.4);
      const arm = h.teil(new THREE.CapsuleGeometry(0.02, 0.045, 4, 8), weiss, g, s * 0.078, 0.095, 0.02);
      arm.rotation.z = s * 0.6;
      h.teil(kugel(0.03), weiss, g, s * 0.045, 0.02, 0.035).scale.set(0.9, 0.75, 1.4);
    }
    h.teil(kugel(0.013), rosa, g, 0, 0.183, 0.07);
    h.teil(kugel(0.03), weiss, g, 0, 0.07, -0.075); // Puschel
    augen(0.205, 0.066, 0.025);
  } else {
    const gelb = fell("#ffd23f", 0.4);
    const orange = fell("#ff8a1f", 0.45);
    const rumpf = h.teil(kugel(0.09), gelb, g, 0, 0.085, -0.01);
    rumpf.scale.set(1, 0.95, 1.2);
    h.teil(kugel(0.062), gelb, g, 0, 0.19, 0.03);
    // Schnabel: flach und breit, ragt nach vorn
    const schnabel = h.teil(kugel(0.03), orange, g, 0, 0.178, 0.092);
    schnabel.scale.set(1.3, 0.45, 1.1);
    for (const s of [-1, 1]) {
      const fluegel = h.teil(kugel(0.045), gelb, g, s * 0.083, 0.095, -0.01);
      fluegel.scale.set(0.35, 0.8, 1.1);
      h.teil(new THREE.BoxGeometry(0.04, 0.012, 0.05), orange, g, s * 0.04, 0.006, 0.05);
    }
    // Schwanz: ein kleiner Zipfel hinten oben
    const schwanz = h.teil(new THREE.ConeGeometry(0.03, 0.06, 10), gelb, g, 0, 0.14, -0.105);
    schwanz.rotation.x = -1.0;
    augen(0.205, 0.082, 0.026);
  }
  for (const form of verschmelzeTief(g)) h.merke?.(form);
  return g;
}
