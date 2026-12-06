// npm test -- Partykeller — Runde 79 (4.12.2026): Tanz an der Stange als Kür aus echten Figuren (../stangenTanz.js).
// Geprüft wird der Ablauf ohne three.js: dass nichts springt (Lage, Höhe, Griffe), dass jede Figur dort beginnt und
// endet, wo die nächste anfängt, und dass Gäste wie Stripperinnen ihn benutzen statt des Kreises.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KUER, OBEN, SEITE, STANGEN_FIGUREN, ZAEHLER, drehung, stangenClip, stangenStand, stangenTempo } from "../stangenTanz.js";

const lies = (pfad) => readFileSync(new URL(pfad, import.meta.url), "utf8");
// Lage der Figur (Blob-Maß) wie scene/stangenTanz3d.js stangenHalter, ohne three.js
const ort = (s) => {
  const ab = Math.hypot(s.stange[0], s.stange[1]);
  return { x: Math.sin(s.dreh) * ab, z: Math.cos(s.dreh) * ab, r: s.dreh - Math.atan2(s.stange[0], s.stange[1]) - Math.PI };
};

test("Runde 79: sieben Figuren zu je 8 Zählzeiten, die Kür beginnt mit dem Stangenlauf", () => {
  assert.deepEqual(STANGEN_FIGUREN, ["lauf", "feuer", "ruecken", "klettern", "kopf", "gleiten", "boden"]);
  assert.equal(KUER, 56);
  assert.equal(stangenStand(0).figur, "lauf");
  assert.equal(stangenStand(8).figur, "feuer");
  assert.equal(stangenStand(55.9).figur, "boden");
  assert.equal(stangenStand(56).figur, "lauf");
  assert.equal(stangenClip("kopf"), "stange_kopf");
  assert.equal(stangenClip("kopf", true), "stange_kopf_m");
});

test("Runde 79: nichts springt — Lage, Drehung, Höhe und Griffe laufen stetig, auch über die Grenzen der Figuren", () => {
  const schritt = 0.01;
  let vor = stangenStand(0);
  for (let z = schritt; z <= 2 * KUER; z += schritt) {
    const s = stangenStand(z);
    const a = ort(vor);
    const b = ort(s);
    const wo = `${s.figur} b=${s.b.toFixed(2)}`;
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.06, `Lage springt bei ${wo}`);
    const dr = Math.abs(Math.atan2(Math.sin(a.r - b.r), Math.cos(a.r - b.r)));
    assert.ok(dr < 0.06, `Drehung springt bei ${wo}: ${dr}`);
    assert.ok(Math.abs(s.hoch - vor.hoch) < 0.04, `Höhe springt bei ${wo}`);
    for (const i of [0, 1]) {
      if (s.griffe[i] !== null && vor.griffe[i] !== null) assert.ok(Math.abs(s.griffe[i] - vor.griffe[i]) < 0.05, `Griff ${i} springt bei ${wo}`);
    }
    vor = s;
  }
});

test("Runde 79: jede Figur beginnt und endet am Boden mit der Stange links daneben — oder oben in der Klammer", () => {
  for (const [i, figur] of STANGEN_FIGUREN.entries()) {
    const anfang = stangenStand(i * ZAEHLER);
    const ende = stangenStand((i + 1) * ZAEHLER - 1e-4);
    assert.deepEqual(anfang.stange.map((v) => +v.toFixed(3)), SEITE, `${figur} beginnt nicht mit der Stange links`);
    assert.deepEqual(ende.stange.map((v) => +v.toFixed(3)), SEITE, `${figur} endet nicht mit der Stange links`);
    const obenStart = figur === "kopf" || figur === "gleiten";
    const obenEnde = figur === "klettern" || figur === "kopf";
    assert.ok(Math.abs(anfang.hoch - (obenStart ? OBEN : 0)) < 1e-3, `${figur}: Höhe am Anfang ${anfang.hoch}`);
    assert.ok(Math.abs(ende.hoch - (obenEnde ? OBEN : 0)) < 1e-3, `${figur}: Höhe am Ende ${ende.hoch}`);
    // die linke Hand (an der Stange) hält an jeder Grenze
    assert.notEqual(anfang.griffe[1], null, `${figur}: linke Hand am Anfang frei`);
    assert.notEqual(ende.griffe[1], null, `${figur}: linke Hand am Ende frei`);
  }
});

test("Runde 79: jede Figur endet in genau der Pose, in der die nächste beginnt (die Bewegungen wechseln ohne Überblenden)", async () => {
  const { STANGEN_POSEN } = await import("../scene/stangenMoves.js");
  const zahlen = (p) => [p.hip, p.hipRot, p.spine, p.head, p.armL.pos, p.armL.pole, p.armR.pos, p.armR.pole, p.legL.pos, [p.legL.yaw, p.legL.toe], p.legR.pos, [p.legR.yaw, p.legR.toe]].flat();
  for (const [i, figur] of STANGEN_FIGUREN.entries()) {
    const naechste = STANGEN_FIGUREN[(i + 1) % STANGEN_FIGUREN.length];
    const ende = zahlen(STANGEN_POSEN[figur].pose(ZAEHLER));
    const anfang = zahlen(STANGEN_POSEN[naechste].pose(0));
    const weit = Math.max(...ende.map((v, j) => Math.abs(v - anfang[j])));
    assert.ok(weit < 0.02, `${figur} → ${naechste}: Pose springt um ${weit.toFixed(3)}`);
    // und innerhalb einer Figur nie ein Sprung (0,02 Zählzeiten Abstand)
    let vor = zahlen(STANGEN_POSEN[figur].pose(0));
    for (let b = 0.02; b <= ZAEHLER; b += 0.02) {
      const jetzt = zahlen(STANGEN_POSEN[figur].pose(b));
      const d = Math.max(...jetzt.map((v, j) => Math.abs(v - vor[j])));
      assert.ok(d < 0.12, `${figur} springt bei b=${b.toFixed(2)} um ${d.toFixed(3)}`);
      vor = jetzt;
    }
  }
});

test("Runde 79: nie unter das Podest, nie höher als oben; eine Kür ist genau eine Zahl ganzer Drehungen", () => {
  for (let z = 0; z < KUER; z += 0.05) {
    const s = stangenStand(z);
    assert.ok(s.hoch >= 0 && s.hoch <= OBEN + 1e-9, `Höhe ${s.hoch} bei ${z}`);
    // die Stange ist nie in der Figur (Körper: Radius 0,42)
    assert.ok(Math.hypot(...s.stange) >= 0.5, `Stange zu nah bei ${s.figur} b=${s.b.toFixed(2)}`);
  }
  const ganz = (stangenStand(KUER).dreh - stangenStand(0).dreh) / (2 * Math.PI);
  assert.ok(Math.abs(ganz - Math.round(ganz)) < 1e-9 && Math.round(ganz) > 0, `${ganz} Drehungen je Kür`);
  // beim Stangenlauf vorwärts herum (der Standfuß kann still stehen), nie rückwärts
  for (let b = 0; b < ZAEHLER; b += 0.1) assert.ok(drehung("lauf", b + 0.1) > drehung("lauf", b));
});

test("Runde 79: Tempo — mit Musik im Takt (ab 100 BPM auf halbe Schläge), ohne Musik eine Zählzeit je Sekunde", () => {
  assert.equal(stangenTempo(128, false), 1);
  assert.equal(stangenTempo(0, true), 1);
  assert.equal(stangenTempo(120, true), 1);
  assert.equal(stangenTempo(150, true), 1.25);
  assert.equal(stangenTempo(80, true), 80 / 60);
  assert.ok(stangenTempo(200, true) <= 1.4 && stangenTempo(40, true) >= 0.6);
});

test("Runde 79: Gäste und Stripperinnen tanzen die Kür (kein Kreis mit „jog“ mehr), die Hände greifen die Stange", () => {
  const saal = lies("../scene/saalSzene.js");
  assert.match(saal, /stangenStand\(f\.stangeZaehl\)/);
  assert.match(saal, /f\.av\.bewegung\(f\.stangeHalter\.clip/);
  assert.match(saal, /greifeStange\(f\.av, f\.holder, f\.stangeStand/);
  assert.doesNotMatch(saal, /anStange\) f\.av\.bewegung\("jog"/);
  const einsatz = lies("../scene/einsatz3d.js");
  assert.match(einsatz, /stangenStand\(p\.stangeZaehl\)/);
  assert.match(einsatz, /greifeStange\(p\.stripper\.av/);
  assert.doesNotMatch(einsatz, /holder\.rotation\.z = sp \* 0\.32/);
  // die Bewegungen laden erst beim ersten Tanz, gebaut mit demselben Verfahren wie die Rave-Tänze
  const moves = lies("../scene/stangenMoves.js");
  assert.match(moves, /buildPoseClips/);
  for (const f of STANGEN_FIGUREN) assert.match(moves, new RegExp(`\\n  ${f}: \\{`), `Pose für ${f} fehlt`);
});
