// Lange Haare und Körper (Runde 70, Nutzer: „die langen Haare gehen oft durch den Körper beim Strippen“): Eine Strähne,
// deren Weg quer durch den Körper führt (schräg an der Stange, vornübergebeugt beim Twerk), muss auf ihrer Seite bleiben.
// Vorher wurde jeder Punkt einzeln auf kürzestem Weg hinausgeschoben — jenseits der Achse kam er auf der anderen Seite
// heraus, und die Fläche zwischen zwei Punkten ging mitten durch den Körper. Jetzt geht die Strähne vom Punkt davor aus
// ihren Schritt weiter und wird mit ausKapsel (Seite des Vorgängers, höchstens 35° weiter) hinausgeschoben.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { ausKapsel } from "../scene/partyHaare.js";

const A = new THREE.Vector3(0, -0.095, 0); // Achse der Körperkapsel (blobRig.js: Radius 0,42, gerades Stück 0,19)
const B = new THREE.Vector3(0, 0.095, 0);
const HAUT = 0.42;
const RR = HAUT + 0.055; // mit der Luft der Mähne

/** Abstand eines Punkts von der Achse */
function abstand(p) {
  const ab = new THREE.Vector3().subVectors(B, A);
  const t = Math.max(0, Math.min(1, new THREE.Vector3().subVectors(p, A).dot(ab) / ab.lengthSq()));
  return p.distanceTo(A.clone().addScaledVector(ab, t));
}

/** Ziele einer Strähne, die schräg von hinten oben durch den Körper fällt (Schritt 0,07 wie in der Mähne) */
function ziele() {
  const start = new THREE.Vector3(0.004, 0.75, -0.45); // (eine der mittleren Strähnen: fast genau über der Achse)
  const richtung = new THREE.Vector3(0, -1, 0.55).normalize();
  return Array.from({ length: 17 }, (_, j) => start.clone().addScaledVector(richtung, 0.07 * j));
}

/** tiefste Mitte zwischen zwei Nachbarn (wie tief schneidet die Fläche dazwischen in den Körper?) */
function tiefsteMitte(punkte) {
  let tief = 0;
  for (let j = 1; j < punkte.length; j += 1) tief = Math.max(tief, HAUT - abstand(punkte[j - 1].clone().add(punkte[j]).multiplyScalar(0.5)));
  return tief;
}

test("vorher: jeder Punkt einzeln hinaus — die Strähne sticht durch den Körper", () => {
  const punkte = ziele().map((z) => {
    const p = z.clone();
    ausKapsel(p, A, B, RR, null);
    return p;
  });
  for (const p of punkte) assert.ok(abstand(p) >= RR - 1e-6, "jeder Punkt für sich liegt draußen");
  assert.ok(tiefsteMitte(punkte) > 0.2, `die Fläche zwischen zwei Punkten geht durch den Körper (${tiefsteMitte(punkte).toFixed(3)} tief)`);
});

test("jetzt: Schritt vom Punkt davor, Seite halten — nichts im Körper", () => {
  const z = ziele();
  const punkte = [z[0].clone()];
  for (let j = 1; j < z.length; j += 1) {
    const p = punkte[j - 1].clone().add(z[j]).sub(z[j - 1]);
    ausKapsel(p, A, B, RR, punkte[j - 1]);
    punkte.push(p);
  }
  for (const p of punkte) assert.ok(abstand(p) >= RR - 1e-6, "jeder Punkt draußen");
  assert.equal(tiefsteMitte(punkte), 0, "keine Fläche zwischen zwei Punkten im Körper");
  // die Strähne bleibt hinten (sie liegt auf dem Rücken, statt vorn wieder herauszukommen)
  for (const p of punkte) assert.ok(p.z < 0.05, `hinten geblieben (z ${p.z.toFixed(3)})`);
});

test("ausKapsel: höchstens 35° von der Seite des Punkts davor", () => {
  const vor = new THREE.Vector3(0, 0, -0.5); // hinten
  const p = new THREE.Vector3(0.02, 0, 0.3); // drin, jenseits der Achse (vorn)
  assert.equal(ausKapsel(p, A, B, RR, vor), true);
  assert.ok(Math.abs(abstand(p) - RR) < 1e-9, "auf der Oberfläche");
  const winkel = (Math.acos(Math.max(-1, Math.min(1, new THREE.Vector3(p.x, 0, p.z).normalize().dot(new THREE.Vector3(0, 0, -1))))) * 180) / Math.PI;
  assert.ok(winkel <= 35 + 1e-6, `${winkel.toFixed(2)}° von hinten`);
  // draußen und ohne Durchstich: bleibt, wo er ist
  const frei = new THREE.Vector3(0, 0, -0.6);
  assert.equal(ausKapsel(frei, A, B, RR, vor), false);
  assert.deepEqual(frei.toArray(), [0, 0, -0.6]);
});

test("Kugel (a = b): knapp drin geht auf kürzestem Weg hinaus", () => {
  const c = new THREE.Vector3(0.2, 0.2, 0.34); // Brust
  const p = new THREE.Vector3(0.2, 0.2, 0.34 + 0.2);
  assert.equal(ausKapsel(p, c, c, 0.235, null), true);
  assert.ok(Math.abs(p.distanceTo(c) - 0.235) < 1e-9);
  assert.ok(Math.abs(p.x - 0.2) < 1e-9 && Math.abs(p.y - 0.2) < 1e-9, "gerade nach vorn");
});
