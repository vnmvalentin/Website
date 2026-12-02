// node --test partykeller/__tests__/*.test.js — Spielzeit als Kronkorken (29.11.2026): je aktiver Minute einer, nur
// mit Konto, nicht wer nur den Tab offen hat
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createKeller } = require("../keller");

function aufbau() {
  let t = 1_000_000;
  const gesendet = [];
  const gutschriften = [];
  const keller = createKeller({
    send: (id, ev, d) => gesendet.push({ id, ev, d }),
    now: () => t,
    random: () => 0.5,
    spielzeit: (konto) => {
      gutschriften.push(konto);
      return { gutgeschrieben: 1, stand: gutschriften.length };
    },
  });
  return { keller, gesendet, gutschriften, weiter: (ms) => { t += ms; }, jetzt: () => t };
}

test("aktiv mit Konto: je volle Minute ein Kronkorken, Meldung an den eigenen Socket", () => {
  const w = aufbau();
  const er = w.keller.erstellen("s1", { name: "Ana", token: "tok-ana-0001" }, { kontoId: "kAAAAAAAAAAAAAAAA" });
  assert.equal(er.ok, true);
  for (let i = 0; i < 26; i += 1) {
    w.keller.ort("s1", { x: i * 0.2, z: 0, r: 0 }); // läuft
    w.weiter(5000);
    w.keller.tick();
  }
  assert.equal(w.gutschriften.length, 2, "130 s aktiv → zwei Minuten");
  assert.ok(w.gutschriften.every((k) => k === "kAAAAAAAAAAAAAAAA"));
  const meldung = w.gesendet.filter((g) => g.ev === "pk:kronkorken");
  assert.equal(meldung.length, 2);
  assert.equal(meldung[0].id, "s1");
  assert.deepEqual(meldung[1].d, { stand: 2, plus: 1 });
});

test("ohne Konto nichts, und wer nur dasteht, sammelt nach drei Minuten nicht weiter", () => {
  const w = aufbau();
  w.keller.erstellen("s1", { name: "Ana", token: "tok-ana-0002" }, { kontoId: null });
  w.keller.ort("s1", { x: 1, z: 1, r: 0 });
  for (let i = 0; i < 30; i += 1) {
    w.weiter(5000);
    w.keller.tick();
  }
  assert.equal(w.gutschriften.length, 0, "ohne Konto");
  const v = aufbau();
  v.keller.erstellen("s2", { name: "Ben", token: "tok-ben-0002" }, { kontoId: "kBBBBBBBBBBBBBBBB" });
  v.keller.ort("s2", { x: 1, z: 1, r: 0 });
  // zehn Minuten im Stand: dieselbe Stelle alle zwei Sekunden (wie der Browser im Stand meldet)
  for (let i = 0; i < 300; i += 1) {
    v.weiter(2000);
    v.keller.ort("s2", { x: 1, z: 1, r: 0 });
    if (i % 2 === 0) v.keller.tick();
  }
  // (aktiv bleibt man drei Minuten nach dem letzten Schritt; gezählt wird in Schritten des Zeitgebers → zwei volle Minuten)
  assert.ok(v.gutschriften.length >= 2 && v.gutschriften.length <= 3, `nur die ersten drei Minuten zählen (${v.gutschriften.length})`);
});

test("ohne Spielzeit-Funktion (Tests, Prüfstand) läuft alles wie vorher", () => {
  let t = 0;
  const keller = createKeller({ send: () => {}, now: () => t });
  keller.erstellen("s1", { name: "Ana", token: "tok-ana-0003" }, { kontoId: "kAAAAAAAAAAAAAAAA" });
  t += 120000;
  assert.doesNotThrow(() => keller.tick());
});
