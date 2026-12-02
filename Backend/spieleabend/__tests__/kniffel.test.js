// Spieleabend: Kniffel — Punkte je Feld, Ablauf eines Zugs (würfeln, halten, eintragen), Bonus, Bots.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../spiele/kniffel");

function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

test("Kniffel: Punkte je Feld", () => {
  assert.equal(K.punkte([3, 3, 3, 5, 6], 2), 9, "Dreier");
  assert.equal(K.punkte([3, 3, 3, 5, 6], 6), 20, "Dreierpasch zählt alle Augen");
  assert.equal(K.punkte([3, 3, 3, 5, 6], 7), 0, "kein Viererpasch");
  assert.equal(K.punkte([2, 2, 2, 2, 6], 7), 14);
  assert.equal(K.punkte([2, 2, 5, 5, 5], 8), 25, "Full House");
  assert.equal(K.punkte([5, 5, 5, 5, 5], 8), 0, "fünf gleiche sind kein Full House");
  assert.equal(K.punkte([1, 2, 3, 4, 6], 9), 30, "kleine Straße");
  assert.equal(K.punkte([1, 2, 3, 4, 6], 10), 0);
  assert.equal(K.punkte([2, 3, 4, 5, 6], 10), 40, "große Straße");
  assert.equal(K.punkte([1, 3, 4, 5, 6], 9), 30);
  assert.equal(K.punkte([4, 4, 4, 4, 4], 11), 50, "Kniffel");
  assert.equal(K.punkte([1, 2, 2, 5, 6], 12), 16, "Chance");
  assert.deepEqual(K.summen([3, 6, 9, 12, 15, 18, null, null, null, null, null, null, null]), { oben: 63, bonus: 35, unten: 0, gesamt: 98 });
});

test("Kniffel: würfeln (höchstens dreimal), halten, eintragen; danach ist der Nächste dran", () => {
  const rnd = seeded(4);
  const z = K.neu({ beginner: 0, aktiv: [true, false, true, false] });
  assert.equal(K.zug(z, 0, { art: "halten", wuerfel: 0 }).ok, false, "vor dem ersten Wurf nichts halten");
  assert.equal(K.zug(z, 0, { art: "eintragen", feld: 0 }).ok, false, "vor dem ersten Wurf nichts eintragen");
  assert.equal(K.zug(z, 2, { art: "wuerfeln" }, { random: rnd }).ok, false, "nicht dran");
  assert.equal(K.zug(z, 0, { art: "wuerfeln" }, { random: rnd }).ok, true);
  const erster = z.wuerfel.slice();
  assert.equal(K.zug(z, 0, { art: "halten", wuerfel: 1 }).ok, true);
  assert.equal(K.zug(z, 0, { art: "halten", wuerfel: 3 }).ok, true);
  K.zug(z, 0, { art: "wuerfeln" }, { random: rnd });
  assert.equal(z.wuerfel[1], erster[1], "gehaltene Würfel bleiben liegen");
  assert.equal(z.wuerfel[3], erster[3]);
  K.zug(z, 0, { art: "wuerfeln" }, { random: rnd });
  assert.equal(K.zug(z, 0, { art: "wuerfeln" }, { random: rnd }).ok, false, "nach drei Würfen ist Schluss");
  assert.deepEqual(K.sicht(z).moeglich.length, 13);
  const p = K.punkte(z.wuerfel, 12);
  assert.equal(K.zug(z, 0, { art: "eintragen", feld: 12 }).ok, true);
  assert.equal(z.zettel[0][12], p);
  assert.equal(K.amZug(z), 2, "Platz 1 ist leer und wird übersprungen");
  assert.equal(z.wuerfe, 0);
  assert.deepEqual(z.gehalten, [false, false, false, false, false]);
  K.zug(z, 2, { art: "wuerfeln" }, { random: rnd });
  K.zug(z, 2, { art: "eintragen", feld: 12 });
  K.zug(z, 0, { art: "wuerfeln" }, { random: rnd });
  assert.equal(K.zug(z, 0, { art: "eintragen", feld: 12 }).ok, false, "jedes Feld nur einmal");
});

test("Kniffel: Bots spielen zu Ende; der starke Bot holt im Schnitt mehr Punkte als der leichte", () => {
  const partie = (stufe, seed) => {
    const rnd = seeded(seed);
    const z = K.neu({ aktiv: [true, true, false, false] });
    for (let i = 0; i < 5000 && !z.fertig; i += 1) {
      const dran = K.amZug(z);
      const a = K.botZug(z, dran, stufe, rnd);
      assert.equal(K.zug(z, dran, a, { random: rnd }).ok, true, JSON.stringify(a));
    }
    assert.equal(z.fertig, true);
    assert.ok(z.zettel[0].every((x) => x !== null) && z.zettel[1].every((x) => x !== null));
    return (K.summen(z.zettel[0]).gesamt + K.summen(z.zettel[1]).gesamt) / 2;
  };
  const mittel = (stufe) => [1, 2, 3, 4, 5, 6].map((s) => partie(stufe, s)).reduce((a, b) => a + b, 0) / 6;
  const l = mittel("leicht");
  const m = mittel("mittel");
  const s = mittel("schwer");
  assert.ok(s > l + 20 && m > l, `schwer ${s.toFixed(0)}, mittel ${m.toFixed(0)}, leicht ${l.toFixed(0)}`);
  assert.ok(s > 170, `der starke Bot spielt ordentlich (${s.toFixed(0)})`);
});

test("Kniffel: der starke Bot rechnet schnell genug (ein Zug unter 60 ms)", () => {
  const z = K.neu({ aktiv: [true, true, false, false] });
  K.zug(z, 0, { art: "wuerfeln" }, { random: seeded(9) });
  const t = process.hrtime.bigint();
  K.botZug(z, 0, "schwer", seeded(1));
  const ms = Number(process.hrtime.bigint() - t) / 1e6;
  assert.ok(ms < 60, `${ms.toFixed(1)} ms`);
});
