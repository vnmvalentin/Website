// npm test -- Partykeller — Runde 77 (3.12.2026): Geisterbahn-Ton ohne Knirschen, kein Ruckeln beim Einfahren und im
// zweiten Aufzug, Nebelbank auf der Tanzfläche (hoch und dicht, Laser und Lichtkegel leuchten darin).
// Nutzer: „Der Sound in der Geisterbahn knirscht manchmal“; „Können wir den Nebel bei den Effekten viel höher und
// dichter auf der Tanzfläche machen? also wirklich wie in echt dass dann die laser mit dem nebel so cool wirken“;
// „Beim ersten einfahren hat es kurz gelagged (im ersten fahrstuhl der geisterbahn)“.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { baueFaecher, baueNebelBank, nebelUniforms, strahlMaterial, NEBEL_GLSL } from "../scene/nebelBank.js";
import { PEGEL } from "../geisterKlang.js";

const quelle = (datei) => readFileSync(new URL(datei, import.meta.url), "utf8");
const U = () => nebelUniforms({ quellen: [{ x: -6.2, z: -8.8 }, { x: 6.2, z: -8.8 }], mitte: { x: 0, z: -2.4 }, halb: { x: 6.5, z: 5.2 }, saal: { x: 22, z: 17 } });

test("Nebel: eine gemeinsame Dichte-Abfrage für alle Strahlen (Bank vom Stoß, Dunst vom Regler)", () => {
  const u = U();
  assert.ok(u.uNebelTex.value.isData3DTexture);
  assert.equal(u.uNebelTex.value.image.width, 32);
  assert.ok(NEBEL_GLSL.includes("nebelDichte"));
  const m = strahlMaterial(u, { imNebel: 0.7 });
  assert.equal(m.uniforms.uImNebel.value, 0.7);
  assert.equal(m.uniforms.uNebelBank, u.uNebelBank, "teilt die Uniforms, statt sie zu kopieren");
});

test("Lichtfächer: ein Dreieck je benachbartem Strahlenpaar, gezeichnet wird nur, was gesetzt ist", () => {
  const gruppe = new THREE.Group();
  const f = baueFaecher(U(), gruppe, 4);
  assert.equal(f.mesh.parent, gruppe);
  assert.equal(f.mesh.visible, false);
  assert.equal(f.mesh.geometry.drawRange.count, 0);
  f.setze(0, new THREE.Vector3(0, 4, 0), new THREE.Vector3(-1, 0, 2), new THREE.Vector3(1, 0, 2));
  f.setze(1, new THREE.Vector3(0, 4, 0), new THREE.Vector3(1, 0, 2), new THREE.Vector3(2, 0, 1));
  f.fertig(2);
  assert.equal(f.mesh.geometry.drawRange.count, 6);
  const p = f.mesh.geometry.attributes.position.array;
  assert.deepEqual([...p.slice(9, 18)], [0, 4, 0, 1, 0, 2, 2, 0, 1]);
  assert.equal(f.mesh.material.blending, THREE.AdditiveBlending);
  f.dispose();
  assert.equal(f.mesh.parent, null);
});

test("Nebelbank: Scheiben zur Kamera, Lichtkegel darin, ausgeschaltete Kegel leuchten nicht", () => {
  const gruppe = new THREE.Group();
  const kopf = () => {
    const o = new THREE.Object3D();
    gruppe.add(o);
    const km = new THREE.ShaderMaterial({ uniforms: { uOpacity: { value: 0.5 }, uColor: { value: new THREE.Color(1, 0, 0) } } });
    return { o, km, kegel: { visible: true } };
  };
  const kegel = [kopf(), kopf()];
  kegel[1].kegel.visible = false;
  const b = baueNebelBank({ U: U(), gruppe, stufen: 20, kegel, kegelTan: 0.2 });
  assert.equal(b.mesh.geometry.attributes.position.count, 20 * 4);
  assert.equal(b.mesh.material.defines.KEGEL, 2);
  gruppe.updateMatrixWorld(true);
  b.update({ lage: new THREE.Matrix4(), umgebung: new THREE.Color(0.1, 0.1, 0.11), boden: new THREE.Color(0.3, 0, 0), sigma: 0.11 });
  const u = b.mesh.material.uniforms;
  assert.equal(u.uSigma.value, 0.11);
  assert.ok(u.uKegelF.value[0].x > 0);
  assert.equal(u.uKegelF.value[1].x, 0);
  b.dispose();
});

test("Technik: Bank, Fächer und Strahlen nutzen das abgestimmte Aussehen; im Sparmodus keine Bank", () => {
  const q = quelle("../scene/technik.js");
  assert.ok(q.includes("const nebelLook = { grau: 0.12, stimmung: 0.11, boden: 0.32, sigma: 0.11, faecher: 0.06, laser: 0.7, kegel: 0.9 };"));
  assert.ok(q.includes("const nebelBank = low ? null : baueNebelBank("));
  assert.ok(q.includes("const faecher = low ? null : baueFaecher("));
  assert.ok(q.includes("laserMat.uniforms.uImNebel.value = nebelLook.laser;"));
  assert.ok(q.includes("k.km.uniforms.uImNebel.value = nebelLook.kegel;"));
  assert.ok(q.includes("sigma: nebelLook.sigma"));
  const kaefig = quelle("../scene/laserKaefig.js");
  assert.ok(kaefig.includes("strahlMaterial"));
});

test("Geisterbahn-Ton: größerer Puffer, sanfterer Begrenzer, Knackser über zwei feste Ketten, Mahlstein gefiltert", () => {
  assert.ok(PEGEL.vor <= 0.46);
  const q = quelle("../geisterKlang.js");
  assert.ok(q.includes('new AC({ latencyHint: "playback" })'));
  assert.ok(q.includes("const VORLAUF = 0.3;"));
  assert.ok(q.includes("c.outputLatency || c.baseLatency"));
  assert.ok(q.includes("const ketten = [0, 1].map(() => {"));
  assert.ok(q.includes('tief.type = "lowpass";'));
  assert.ok(q.includes("tief.frequency.value = 150;"));
  // Fackelknistern nach Uhrzeit geplant, nicht je Bild (sonst bei 144 Bildern pro Sekunde mehr als doppelt so viel)
  assert.ok(q.includes("if (naechstesKnistern < jetzt + 0.25)"));
});

test("Geisterbahn ohne Ruckeln: Inneres wird vorab gezeichnet, die Kamera-Leinwand rechnet in der Bahn nicht mit", () => {
  const s = quelle("../scene/saalSzene.js");
  assert.ok(s.includes("function geisterVorbereiten()"));
  assert.ok(s.includes("geisterVorbereiten();"));
  // (Runde 82: kameraSchritt meldet, ob gezeichnet wurde; die Liste steht in kamAus)
  assert.ok(s.includes('if (sichtJetzt === "geister") return false;'));
  assert.ok(s.includes("const aus = [...saal.technik.kamera.tafeln, ...saal.wiese.kameraTafeln, camera, saal.geister.innen];"));
  const g = quelle("../scene/geisterbahn3d.js");
  assert.ok(g.includes("get innenNeu()"));
  assert.ok(g.includes("innenNeu += 1;"));
});
