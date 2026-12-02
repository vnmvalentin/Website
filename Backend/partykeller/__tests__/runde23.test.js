// Runde 23 (25.11.2026): draußen — Straße vor dem Eingang, Raucherhof, Ankunft vor der Tür, Döner.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const A = require("../aussen");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const wer = (name) => {
    k.profil("s2", {});
    return letzte("s1").leute.find((p) => p.name === name);
  };
  return { k, sent, letzte, wer, vor: (ms) => { t += ms; } };
}

test("Begehbar: Saal, Straße, Hof und die Türdurchgänge — durch die Wand geht es nicht", () => {
  const gleich = (x, z) => assert.deepEqual(A.begehbar(x, z), { x, z }, `${x} | ${z}`);
  gleich(0, 0);
  gleich(0, 14); // mitten in der Eingangstür
  gleich(0, 16.5); // auf dem Gehweg
  gleich(-20, 9); // in der Hoftür
  gleich(-23, 8); // im Hof
  // neben der Tür gegen die Vorderwand: man bleibt im Saal
  assert.deepEqual(A.begehbar(6, 14.0), { x: 6, z: 13.4 });
  // vom Gehweg neben der Tür zurück in die Wand: man bleibt draußen
  assert.deepEqual(A.begehbar(6, 14.6), { x: 6, z: 14.9 });
  // weit weg: zurück in die nächste Fläche
  assert.deepEqual(A.begehbar(0, 40), { x: 0, z: 20.5 });
  // (der Hof reicht seit Runde 37 bis x −47,5)
  assert.deepEqual(A.begehbar(-55, 8), { x: -47.5, z: 8 });
  // jede Fläche hängt an einer anderen: die Türen überlappen Saal und draußen
  const ueberlappt = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
  const f = Object.fromEntries(A.FLAECHEN.map((x) => [x.name, x]));
  assert.ok(ueberlappt(f.tuerEingang, f.saal) && ueberlappt(f.tuerEingang, f.strasse));
  assert.ok(ueberlappt(f.tuerHof, f.saal) && ueberlappt(f.tuerHof, f.hof));
  assert.deepEqual([A.zoneBei(0, 0), A.zoneBei(0, 16), A.zoneBei(-22, 8), A.zoneBei(0, 13.9)], ["saal", "strasse", "hof", "saal"]);
});

test("Ankunft: draußen vor der Tür, jeder an einer eigenen Stelle, alle auf dem Gehweg", () => {
  const orte = Array.from({ length: 15 }, (_, i) => A.ankunft(i));
  assert.equal(new Set(orte.map((o) => `${o.x}|${o.z}`)).size, 15);
  for (const o of orte) assert.deepEqual(A.begehbar(o.x, o.z), { x: o.x, z: o.z });
  const { wer } = aufbau();
  assert.equal(A.zoneBei(wer("Anna").ort.x, wer("Anna").ort.z), "strasse");
});

test("Laufen: der Server lässt einen hinaus auf die Straße und in den Hof, aber nicht durch die Wand", () => {
  const { k, wer } = aufbau();
  k.ort("s1", { x: 0, z: 14, r: 0 });
  assert.deepEqual([wer("Anna").ort.x, wer("Anna").ort.z], [0, 14]);
  k.ort("s1", { x: -22.5, z: 9, r: 0 });
  assert.deepEqual([wer("Anna").ort.x, wer("Anna").ort.z], [-22.5, 9]);
  k.ort("s1", { x: 8, z: 14.0, r: 0 });
  assert.deepEqual([wer("Anna").ort.x, wer("Anna").ort.z], [8, 13.4]);
  // (weit hinten rechts: seit Runde 59 ist die nächste begehbare Ecke die des Billardzimmers im Anbau, nicht mehr die des Saals)
  k.ort("s1", { x: 300, z: -300, r: 0 });
  // (seit Runde 60 liegt dahinter die Festwiese: die nächste begehbare Ecke ist die hintere rechte Ecke ihres Platzes)
  const wiese = A.FLAECHEN.find((f) => f.name === "festwiese");
  assert.deepEqual([wer("Anna").ort.x, wer("Anna").ort.z], [wiese.x1, wiese.z0]);
});

test("Döner: nur an der Bude, einer zur Zeit; jeder Biss macht nüchterner, nach dem letzten ist die Hand leer", () => {
  const { k, letzte, wer, vor } = aufbau();
  const D = A.DOENER;
  k.ort("s1", { x: 0, z: 0, r: 0 });
  assert.equal(k.doener("s1", { art: "holen" }).ok, false, "im Saal gibt es keinen");
  assert.equal(k.doener("s1", { art: "biss" }).ok, false, "ohne Döner kein Biss");
  k.ort("s1", { x: D.x, z: D.z, r: 0 });
  assert.equal(k.doener("s1", { art: "holen" }).ok, true);
  assert.deepEqual(letzte("s2", "pk:doener"), { id: 1, rest: D.bisse, neu: true });
  assert.equal(k.doener("s1", { art: "holen" }).ok, false, "erst aufessen");
  assert.equal(wer("Anna").doener, D.bisse);
  // betrunken: je Biss ein Stück nüchterner
  k._rooms.values().next().value.leute[0].rausch = { stufe: 3, seit: 1_000_000 };
  assert.equal(k.doener("s1", { art: "biss" }).rest, D.bisse - 1);
  const d = letzte("s2", "pk:doener");
  assert.deepEqual([d.rest, d.biss, d.rausch.stufe], [D.bisse - 1, true, 3 - D.nuechtern]);
  assert.equal(k.doener("s1", { art: "biss" }).still, true, "nicht im Dauerfeuer");
  for (let i = 0; i < D.bisse - 1; i += 1) {
    vor(D.bissMs + 10);
    assert.equal(k.doener("s1", { art: "biss" }).ok, true);
  }
  assert.equal(wer("Anna").doener, 0);
  assert.ok(wer("Anna").rausch.stufe >= 0, "nie unter null");
  vor(D.bissMs + 10);
  assert.equal(k.doener("s1", { art: "biss" }).ok, false);
  // man nimmt ihn mit hinein und isst dort
  k.ort("s1", { x: D.x, z: D.z, r: 0 });
  k.doener("s1", { art: "holen" });
  k.ort("s1", { x: 0, z: 0, r: 0 });
  vor(D.bissMs + 10);
  assert.equal(k.doener("s1", { art: "biss" }).ok, true);
});
