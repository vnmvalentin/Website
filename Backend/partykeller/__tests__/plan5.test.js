// Partykeller, Ausbauplan Runde 5: neue Tänze im Rad, Polonaise, Tanzkreis, Stange.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");

function aufbau(n = 3) {
  let t = 1_000_000;
  const sent = [];
  let saat = 21;
  const zufall = () => {
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  for (let i = 2; i <= n; i += 1) k.beitreten(`s${i}`, { code, name: ["", "", "Ben", "Cy", "Dan"][i], token: `token-${i}-abcdef` });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const wer = (name) => letzte("s1").leute.find((p) => p.name === name);
  return { k, sent, letzte, wer, code, jetzt: () => t, vor: (ms) => { t += ms; } };
}

test("Neue Tänze stehen im Rad", () => {
  const { k, vor } = aufbau();
  for (const tanz of ["macarena", "toprock", "breakdance", "russian2", "bhangra2", "bhangra3", "bhangra4", "charleston3", "twistTanz", "salsa3", "salsa2", "charleston2", "mickey"]) {
    vor(600);
    assert.equal(k.geste("s1", { tanz }).ok, true, tanz);
  }
});

test("Polonaise: anhängen aus der Nähe, Ketten ja, im Kreis herum nein; loslassen; wer sich setzt, löst sich", () => {
  const { k, wer } = aufbau(4);
  k.ort("s1", { x: 0, z: 0, r: 0 });
  k.ort("s2", { x: 0, z: -1.2, r: 0 });
  k.ort("s3", { x: 0, z: -2.4, r: 0 });
  k.ort("s4", { x: 15, z: 10, r: 0 });
  assert.equal(k.folgen("s4", { person: 1 }).ok, false, "zu weit weg");
  assert.equal(k.folgen("s2", { person: 2 }).ok, false, "nicht an sich selbst");
  assert.equal(k.folgen("s2", { person: 99 }).ok, false);
  assert.equal(k.folgen("s2", { person: 1 }).ok, true);
  assert.equal(k.folgen("s3", { person: 2 }).ok, true, "Kette: Cy hinter Ben hinter Anna");
  assert.deepEqual([wer("Ben").folgt, wer("Cy").folgt, wer("Anna").folgt], [1, 2, null]);
  assert.equal(k.folgen("s1", { person: 3 }).ok, false, "Anna kann sich nicht ans Ende ihrer eigenen Schlange hängen");
  assert.equal(k.folgen("s3", {}).ok, true, "loslassen");
  assert.equal(wer("Cy").folgt, null);
  // Anna setzt sich: Ben hängt an niemandem mehr
  k.ort("s1", { x: K.SITZE[0].ab.x, z: K.SITZE[0].ab.z, r: 0 });
  k.sitzen("s1", { platz: 0 });
  assert.equal(wer("Ben").folgt, null);
  assert.equal(k.folgen("s2", { person: 1 }).ok, false, "an Sitzende hängt man sich nicht");
  // wer geht, an dem hängt auch niemand mehr
  k.ort("s2", { x: 0, z: 0, r: 0 });
  k.ort("s3", { x: 0, z: 1, r: 0 });
  k.folgen("s3", { person: 2 });
  k.verlassen("s2");
  assert.equal(wer("Cy").folgt, null);
});

test("Tanzkreis: eröffnen legt die Mitte auf die Tanzfläche, dazukommen aus der Nähe, höchstens KREIS.max, leer = weg", () => {
  const { k, letzte, jetzt } = aufbau(4);
  assert.equal(k.kreis("s1", { art: "dazu" }).ok, false, "es gibt noch keinen");
  k.ort("s1", { x: 12, z: -9, r: 0 });
  assert.equal(k.kreis("s1", { art: "auf" }).ok, true);
  const kr = letzte("s2").kreis;
  assert.deepEqual([kr.x, kr.z, kr.leute, kr.seit], [K.KREIS.x1, K.KREIS.z0, [1], jetzt()], "an den Rand der erlaubten Fläche geschoben");
  k.ort("s2", { x: 19, z: 13, r: 0 });
  assert.equal(k.kreis("s2", { art: "dazu" }).ok, false, "zu weit weg");
  k.ort("s2", { x: 3, z: -3, r: 0 });
  assert.equal(k.kreis("s2", { art: "auf" }).ok, true, "„auf“ bei bestehendem Kreis heißt dazukommen");
  k.ort("s3", { x: 2, z: -3, r: 0 });
  k.kreis("s3", { art: "dazu" });
  assert.deepEqual(letzte("s1").kreis.leute, [1, 2, 3], "Reihenfolge des Dazukommens = Reihenfolge in der Mitte");
  // wer sich in die Polonaise hängt, verlässt den Kreis
  k.ort("s4", { x: 2, z: -2, r: 0 });
  k.folgen("s3", { person: 4 });
  assert.deepEqual(letzte("s1").kreis.leute, [1, 2]);
  k.kreis("s1", { art: "raus" });
  k.kreis("s2", { art: "raus" });
  assert.equal(letzte("s1").kreis, null, "der letzte geht: der Kreis ist weg");
  assert.equal(k.kreis("s1", { art: "quatsch" }).ok, false);
  // voll
  const voll = aufbau(2);
  voll.k.ort("s1", { x: 0, z: -2, r: 0 });
  voll.k.kreis("s1", { art: "auf" });
  for (let i = 0; i < K.KREIS.max - 1; i += 1) {
    voll.k.beitreten(`x${i}`, { code: voll.code, name: `X${i}`, token: `token-x${i}-abcdef` });
    voll.k.ort(`x${i}`, { x: 1, z: -2, r: 0 });
    assert.equal(voll.k.kreis(`x${i}`, { art: "dazu" }).ok, true);
  }
  voll.k.ort("s2", { x: 1, z: -2, r: 0 });
  assert.equal(voll.k.kreis("s2", { art: "dazu" }).ok, false, "voll");
});

test("Stange: nur eine Person, aus der Nähe; wer dran ist, steht fest und tanzt nichts anderes; herunter stellt daneben", () => {
  const { k, wer } = aufbau(3);
  assert.equal(k.stange("s1", { an: true }).ok, false, "vom Eingang aus zu weit");
  k.ort("s1", { x: K.STANGE.x - 2, z: K.STANGE.z, r: 0 });
  k.ort("s2", { x: K.STANGE.x - 2, z: K.STANGE.z + 1, r: 0 });
  k.ort("s3", { x: K.STANGE.x - 3, z: K.STANGE.z, r: 0 });
  k.folgen("s3", { person: 1 });
  k.geste("s1", { tanz: "salsa" });
  assert.equal(k.stange("s1", { an: true }).ok, true);
  assert.deepEqual([wer("Anna").stange, wer("Anna").ort.x, wer("Anna").ort.z, wer("Anna").tanz], [1, K.STANGE.x, K.STANGE.z, null]);
  assert.equal(wer("Cy").folgt, null, "die Polonaise hinter ihr löst sich");
  assert.equal(k.stange("s2", { an: true }).ok, false, "besetzt");
  k.ort("s1", { x: 0, z: 0, r: 0 });
  assert.equal(wer("Anna").ort.x, K.STANGE.x, "an der Stange läuft man nicht weg");
  assert.equal(k.geste("s1", { tanz: "hop" }).ok, false);
  assert.equal(k.sitzen("s1", { platz: 0 }).ok, false, "erst herunterkommen");
  assert.equal(k.folgen("s2", { person: 1 }).ok, false, "an die Stangentänzerin hängt man sich nicht");
  assert.equal(k.stange("s1", { an: false }).ok, true);
  assert.equal(wer("Anna").stange, false);
  assert.ok(Math.hypot(wer("Anna").ort.x - K.STANGE.x, wer("Anna").ort.z - K.STANGE.z) > 1.5, "steht neben dem Podest");
  assert.equal(k.stange("s2", { an: true }).ok, true, "jetzt ist sie frei");
  // wer geht, gibt sie frei
  k.verlassen("s2");
  assert.equal(k.stange("s1", { an: true }).ok, true);
});
