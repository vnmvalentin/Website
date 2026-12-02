// npm test -- Partykeller — Prüfer für Flächen in derselben Ebene (Runde 60, ../scene/flaechenPruefung.js)
import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { berichte, findeFlaechen } from "../scene/flaechenPruefung.js";

const rot = () => new THREE.MeshStandardMaterial({ color: "#d8262a" });
const holz = () => new THREE.MeshStandardMaterial({ color: "#7a4a26" });
const summe = (funde) => funde.reduce((a, f) => a + f.flaeche, 0);
const kasten = (w, h, d, m, x, y, z) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  return o;
};

test("zwei bündige Kästen (Band so breit wie sein Träger) sind ein Fund", () => {
  const g = new THREE.Group();
  // Theke 2 × 1 × 0,6 und ein rotes Band gleicher Tiefe und Breite um ihre Mitte: vier Seiten teilen sich die Ebene
  g.add(kasten(2, 1, 0.6, holz(), 0, 0.5, 0), kasten(2, 0.2, 0.6, rot(), 0, 0.5, 0));
  const funde = findeFlaechen(g);
  // je Ebene ein Fund: vorn + hinten 2 × 0,2, links + rechts 0,6 × 0,2 (die größten zuerst)
  assert.equal(funde.length, 4);
  assert.ok(Math.abs(summe(funde) - (2 * 2 * 0.2 + 2 * 0.6 * 0.2)) < 1e-3, String(summe(funde)));
  assert.ok(Math.abs(funde[0].flaeche - 0.4) < 1e-3 && Math.abs(funde[3].flaeche - 0.12) < 1e-3);
  assert.ok(Math.abs(Math.abs(funde[0].ort.z) - 0.3) < 1e-3, "der Ort liegt in der Ebene");
  assert.equal(funde[0].inSich, false);
  assert.match(funde[0].text, /Box 2×1×0.6 #7a4a26/);
  assert.match(berichte(funde), /^4 Fund/);
});

test("1 cm davor und schmaler: kein Fund", () => {
  const g = new THREE.Group();
  g.add(kasten(2, 1, 0.6, holz(), 0, 0.5, 0), kasten(1.9, 0.2, 0.02, rot(), 0, 0.5, 0.31));
  assert.deepEqual(findeFlaechen(g), []);
  assert.equal(berichte([]), "Keine Flächen in derselben Ebene.");
});

test("Kästen, die aneinanderstoßen oder aufeinanderstehen, sind kein Fund (Rücken an Rücken)", () => {
  const g = new THREE.Group();
  g.add(kasten(1, 1, 1, holz(), 0, 0.5, 0), kasten(1, 1, 1, rot(), 0, 1.5, 0)); // gestapelt, gleiche Seitenflächen übereinander
  g.add(kasten(1, 1, 1, rot(), 3, 0.5, 0), kasten(0.5, 0.5, 0.5, holz(), 3.75, 0.25, 0)); // seitlich angesetzt
  assert.deepEqual(findeFlaechen(g), []);
});

test("Stab, der bis zur Oberkante einer Scheibe reicht (Hau den Lukas): Fund auf der Oberseite", () => {
  const g = new THREE.Group();
  const stab = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.48, 12), holz());
  stab.position.y = 0.46;
  const kissen = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 20), rot());
  kissen.position.y = 0.64;
  g.add(stab, kissen);
  const funde = findeFlaechen(g);
  assert.equal(funde.length, 1);
  assert.ok(Math.abs(funde[0].ort.y - 0.7) < 1e-3);
  assert.ok(funde[0].flaeche > 0.03 && funde[0].flaeche < 0.05, String(funde[0].flaeche)); // Kreis r 0,12 ≈ 0,045 (Zwölfeck 0,043)
});

test("gedreht und verschoben in einer Gruppe: die Lage in der Welt zählt", () => {
  const g = new THREE.Group();
  g.position.set(40, 3, -7);
  g.rotation.set(0.3, 1.1, -0.2);
  g.add(kasten(2, 1, 0.6, holz(), 0, 0.5, 0), kasten(1, 0.2, 0.6, rot(), 0, 0.5, 0));
  const w = new THREE.Group();
  w.add(g);
  const funde = findeFlaechen(w);
  assert.equal(funde.length, 2); // nur vorn und hinten
  assert.ok(Math.abs(summe(funde) - 2 * 1 * 0.2) < 1e-3, String(summe(funde)));
  assert.deepEqual(findeFlaechen(w, { bei: { x: 0, z: 0, r: 5 } }), []);
  assert.equal(findeFlaechen(w, { bei: { x: 40, z: -7, r: 5 } }).length, 2);
});

test("verschmolzene Form: der Fund steckt in einem einzigen Mesh", () => {
  const a = new THREE.BoxGeometry(2, 1, 0.6).toNonIndexed();
  const b = new THREE.BoxGeometry(2, 0.2, 0.6).toNonIndexed().translate(0, 0.1, 0);
  const tex = new THREE.Texture();
  const m = new THREE.Mesh(mergeGeometries([a, b], false), new THREE.MeshStandardMaterial({ map: tex }));
  const funde = findeFlaechen(m);
  assert.equal(funde.length, 4);
  assert.equal(funde[0].inSich, true);
  // ohne Textur sieht man es nicht (gleiche Farbe) → nur mit alle
  const ohne = new THREE.Mesh(m.geometry, holz());
  assert.deepEqual(findeFlaechen(ohne), []);
  assert.equal(findeFlaechen(ohne, { alle: true }).length, 4);
});

test("ausgenommen: Durchsichtiges, Unsichtbares, Abziehbilder, flaechenOk, Ausgeblendetes (das nur auf Wunsch, mit „versteckt“)", () => {
  const paar = (m) => {
    const g = new THREE.Group();
    g.add(kasten(2, 1, 0.6, holz(), 0, 0.5, 0), kasten(2, 0.2, 0.6, m, 0, 0.5, 0));
    return g;
  };
  assert.deepEqual(findeFlaechen(paar(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4 }))), []);
  assert.deepEqual(findeFlaechen(paar(new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending }))), []);
  assert.deepEqual(findeFlaechen(paar(new THREE.MeshBasicMaterial({ visible: false }))), []);
  assert.deepEqual(findeFlaechen(paar(new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: -1 }))), []);
  const ok = paar(rot());
  ok.children[1].userData.flaechenOk = true;
  assert.deepEqual(findeFlaechen(ok), []);
  const aus = paar(rot());
  aus.children[1].visible = false;
  assert.deepEqual(findeFlaechen(aus), []);
  assert.equal(findeFlaechen(aus, { auchAusgeblendet: true })[0].versteckt, true);
});

test("von beiden Seiten sichtbar (DoubleSide): auch Rücken an Rücken flimmert", () => {
  const g = new THREE.Group();
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), holz());
  const schild = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide }));
  schild.rotation.y = Math.PI; // schaut nach hinten
  g.add(boden, schild);
  assert.equal(findeFlaechen(g).length, 1);
  schild.material.side = THREE.FrontSide;
  assert.deepEqual(findeFlaechen(g), []);
});

test("was auf einem von beiden Seiten sichtbaren Boden steht, ist kein Fund (nur mit alle)", () => {
  const g = new THREE.Group();
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ color: "#333333", side: THREE.DoubleSide }));
  boden.rotation.x = -Math.PI / 2;
  g.add(boden, kasten(1, 1, 1, rot(), 0, 0.5, 0));
  assert.deepEqual(findeFlaechen(g), []);
  assert.equal(findeFlaechen(g, { alle: true }).length, 1);
});

test("InstancedMesh: jede Kopie zählt", () => {
  const g = new THREE.Group();
  g.add(kasten(4, 0.2, 1, holz(), 0, 0.1, 0));
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.2, 0.5), rot(), 2);
  inst.setMatrixAt(0, new THREE.Matrix4().makeTranslation(-1, 0.1, 0)); // Oberseite bündig mit dem Träger
  inst.setMatrixAt(1, new THREE.Matrix4().makeTranslation(1, 0.3, 0)); // steht obenauf
  g.add(inst);
  const funde = findeFlaechen(g);
  assert.equal(funde.length, 1); // die Oberseite 0,5 × 0,5 (die Unterseiten schauen beide nach unten: nur mit alle)
  assert.ok(Math.abs(summe(funde) - 0.25) < 1e-3, String(summe(funde)));
  assert.equal(findeFlaechen(g, { alle: true }).length, 2);
});
