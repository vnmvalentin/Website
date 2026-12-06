// scene/steherGeheim.js — GEHEIMNIS „Polizei“ am Türsteher (Runde 70, 3.12.2026; Nutzer: „man kann den Security
// Guard mit den Handschellen aus dem roten Raum fesseln und dann seine Waffe entnehmen und ein mal schießen -> Polizei
// kommt“). Nicht ins Update-Log.
//
// Er trägt rechts (x −) an der Hüfte ein Holster mit Pistole. Gefesselt hält er beide Hände hinter dem Rücken, um
// jedes Handgelenk ein Ring der Handschellen, dazwischen die Kette. Nimmt jemand die Pistole, ist das Holster leer.
// Den Stand schickt der Server (pk:keller tuer: { gefesselt, waffe, bis } oder null — Backend keller.js sichtFuer).
//
// Maße im Raum der Figur (wie blobRig.js HAND_RUHE): Hände sind Kugeln mit 0,14 Halbmesser, der Körper eine Kapsel
// mit 0,46 um y 0,78; sein Smoking (Worldflip tracht.js, Outfit 1) liegt bei 0,485 — das Holster hängt außen daran.
import * as THREE from "three";
import { HAND_RUHE } from "../../Worldflip/scene/blobRig.js";

/** Hände hinter dem Rücken (rechts, links): eng beieinander, auf Hüfthöhe, knapp hinter dem Smoking. */
export const HAENDE_HINTEN = [new THREE.Vector3(-0.21, 0.84, -0.6), new THREE.Vector3(0.21, 0.84, -0.6)];
// ungefähr dorthin, wo der Unterarm in die Hand geht (zur Schulter hin): darum sitzt der Ring
const ZUR_SCHULTER = new THREE.Vector3(0.4, 0.48, 0.78).normalize();
const Z_ACHSE = new THREE.Vector3(0, 0, 1);

export function baueSteherGeheim(av) {
  const geos = [];
  const mats = [];
  const teil = (geo, mat, eltern, x = 0, y = 0, z = 0) => {
    geos.push(geo);
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    o.castShadow = true;
    eltern.add(o);
    return o;
  };
  const std = (o) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.55, ...o });
    mats.push(m);
    return m;
  };
  const leder = std({ color: "#0c0c10", roughness: 0.35, metalness: 0.2 });
  const stahl = std({ color: "#c9ccd4", metalness: 0.85, roughness: 0.25, emissive: "#5a5d66", emissiveIntensity: 0.5 });

  // Holster: Ledertasche außen am Smoking, eine Lasche greift unter die Jacke; oben schaut der Griff heraus
  const holster = new THREE.Group();
  holster.position.set(-0.535, -0.1, 0.06);
  holster.rotation.z = 0.12;
  av.rumpf.add(holster);
  teil(new THREE.BoxGeometry(0.075, 0.2, 0.13), leder, holster);
  teil(new THREE.BoxGeometry(0.03, 0.07, 0.06), leder, holster, 0.045, 0.07, 0); // Lasche (steckt im Smoking)
  const griff = teil(new THREE.BoxGeometry(0.05, 0.1, 0.07), std({ color: "#26282e", roughness: 0.5 }), holster, 0, 0.13, 0.02);
  griff.rotation.x = -0.2;

  // Handschellen hinter dem Rücken: zwei Ringe um die Handgelenke, fünf Kettenglieder dazwischen (quer, abwechselnd
  // gedreht, jedes greift ins nächste)
  const schellen = new THREE.Group();
  schellen.visible = false;
  av.hands[0].parent.add(schellen);
  HAENDE_HINTEN.forEach((h, i) => {
    const richtung = ZUR_SCHULTER.clone();
    if (i === 0) richtung.x = -richtung.x;
    const ring = teil(new THREE.TorusGeometry(0.135, 0.018, 6, 20), stahl, schellen);
    ring.position.copy(h).addScaledVector(richtung, 0.06);
    ring.quaternion.setFromUnitVectors(Z_ACHSE, richtung);
  });
  for (let i = 0; i < 5; i += 1) {
    const glied = teil(new THREE.TorusGeometry(0.02, 0.006, 5, 10), stahl, schellen, (i - 2) * 0.035, HAENDE_HINTEN[0].y - 0.02, HAENDE_HINTEN[0].z);
    glied.rotation.x = i % 2 ? Math.PI / 2 : 0; // (abwechselnd stehend und liegend, beide längs der Kette)
  }

  let gefesselt = false;
  return {
    /** Stand vom Server: tuer = { gefesselt, waffe } oder null (frei, Pistole im Holster). */
    setze(tuer) {
      const jetzt = !!tuer?.gefesselt;
      griff.visible = !tuer || tuer.waffe !== false;
      schellen.visible = jetzt;
      // frei: die Hände zurück in die Ruhelage — dann übernimmt wieder das Skelett (blobRig.js)
      if (gefesselt && !jetzt) av.hands.forEach((h, i) => h.position.copy(HAND_RUHE[i]));
      gefesselt = jetzt;
    },
    get gefesselt() {
      return gefesselt;
    },
    /** Jedes Bild vor av.update: gefesselt bleiben die Hände hinten (auch wenn sonst etwas an ihnen zieht). */
    update() {
      if (gefesselt) av.hands.forEach((h, i) => h.position.copy(HAENDE_HINTEN[i]));
    },
    dispose() {
      holster.removeFromParent();
      schellen.removeFromParent();
      for (const x of [...geos, ...mats]) x.dispose();
    },
  };
}
