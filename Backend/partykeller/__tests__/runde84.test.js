// node --test partykeller/__tests__/*.test.js — Runde 84 (4.12.2026): die Cocktails der Mixstation gibt es an der großen
// Bar auch ohne Schicht (Nutzer: „die erweiterte auswahl an getränken für spieler anbieten zum trinken … bei der mainbar
// bestellen“), und die Buden der Festwiese verkaufen Zuckerwatte und Crêpes (Nutzer: „die stände von der festwiese
// sollten auch sachen verkaufen (zuckerwatte und crepe)“).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const { createKeller } = require("../keller");
const W = require("../festwiese");
const A = require("../aussen");
const S = require("../schicht");

function aufbau() {
  let t = 40_000_000;
  const gesendet = [];
  const k = createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => t, random: () => 0.5 });
  const er = k.erstellen("s0", { name: "Anna", token: "tok-r84-0" }, {});
  k.beitreten("s1", { code: er.code, name: "Ben", token: "tok-r84-1" }, {});
  const room = [...k._rooms.values()][0];
  const letzte = (an, ev) => [...gesendet].reverse().find((g) => g.id === an && g.ev === ev)?.d;
  return { k, room, letzte, weiter: (ms) => (t += ms) };
}

test("Große Bar ohne Schicht: jeder Cocktail der Karte kommt als seine Sorte ins Glas — sonst wie bisher", () => {
  const w = aufbau();
  w.k.ort("s0", { x: 14.3, z: -2, r: 0 }); // vor dem Tresen
  for (const sorte of S.COCKTAILS) {
    const r = w.k.trinken("s0", { art: "cocktail", sorte });
    assert.equal(r.ok, true, sorte);
    assert.deepEqual(r.glas, { art: "cocktail", rest: 3, sorte });
    assert.deepEqual(w.letzte("s1", "pk:glas").glas, { art: "cocktail", rest: 3, sorte }, "alle sehen die Sorte");
    w.room.leute[0].glas = null;
    w.weiter(3000);
  }
  // ohne Sorte (alte Seite) oder mit einer erfundenen: der Cocktail von früher
  assert.deepEqual(w.k.trinken("s0", { art: "cocktail" }).glas, { art: "cocktail", rest: 3 });
  w.room.leute[0].glas = null;
  w.weiter(3000);
  assert.deepEqual(w.k.trinken("s0", { art: "cocktail", sorte: "giftig" }).glas, { art: "cocktail", rest: 3 });
  w.room.leute[0].glas = null;
  w.weiter(3000);
  // eine Sorte am Bier ändert nichts
  assert.deepEqual(w.k.trinken("s0", { art: "bier", sorte: "mojito" }).glas, { art: "bier", rest: 4 });
});

test("Große Bar mit Schicht: die Sorte geht weiter als Zettel an die Schicht", () => {
  const w = aufbau();
  w.k.ort("s1", { x: 14.3, z: 1, r: 0 });
  assert.equal(w.k.schicht("s1", { art: "an" }).ok, true);
  w.weiter(3000);
  w.k.ort("s0", { x: 14.3, z: -2, r: 0 });
  const r = w.k.trinken("s0", { art: "cocktail", sorte: "pinacolada" });
  assert.equal(r.ok, true);
  assert.equal(r.bestellt, true);
  assert.equal(r.rezept, "pinacolada");
  assert.equal(w.room.leute[0].glas, null, "kein Glas sofort — die Schicht mixt");
});

test("Zuckerwatte und Crêpes: nur an der eigenen Bude, Sorte aus der Liste, Bisse und Rausch", () => {
  const w = aufbau();
  const anna = w.room.leute[0];
  const Z = W.BUDEN_ESSEN.zuckerwatte;
  const C = W.BUDEN_ESSEN.crepe;
  // im Saal und an der falschen Bude gibt es nichts
  w.k.ort("s0", { x: 0, z: 0, r: 0 });
  assert.equal(w.k.doener("s0", { art: "holen", was: "zuckerwatte" }).ok, false);
  w.k.ort("s0", { x: C.x, z: C.z, r: 0 });
  assert.match(w.k.doener("s0", { art: "holen", was: "zuckerwatte" }).error, /Zuckerwatte-Bude/);
  assert.equal(w.k.doener("s0", { art: "holen", was: "burger" }).ok, false, "nur, was eine Bude verkauft");
  assert.equal(w.k.doener("s0", { art: "holen" }).ok, false, "Döner gibt es nur vor dem Club");
  // Crêpe holen: Sorte kommt an, alle sehen sie
  const r = w.k.doener("s0", { art: "holen", was: "crepe", sorte: "zimt" });
  assert.deepEqual([r.ok, r.rest, r.speise], [true, C.bisse, { art: "crepe", sorte: "zimt" }]);
  assert.deepEqual(w.letzte("s1", "pk:doener"), { id: anna.id, rest: C.bisse, neu: true, speise: { art: "crepe", sorte: "zimt" } });
  assert.match(w.k.doener("s0", { art: "holen", was: "crepe" }).error, /Iss erst auf/);
  // Saalstand: wer später kommt, sieht, was man isst
  w.k.profil("s1", {});
  const sicht = w.letzte("s1", "pk:keller").leute.find((p) => p.id === anna.id);
  assert.deepEqual([sicht.doener, sicht.speise], [C.bisse, { art: "crepe", sorte: "zimt" }]);
  // Crêpe macht etwas nüchterner
  anna.rausch = { stufe: 2, seit: 40_000_000 };
  w.k.doener("s0", { art: "biss" });
  assert.equal(anna.rausch.stufe, 2 - C.nuechtern);
  for (let i = 1; i < C.bisse; i += 1) {
    w.weiter(A.DOENER.bissMs + 10);
    assert.equal(w.k.doener("s0", { art: "biss" }).ok, true);
  }
  assert.deepEqual([anna.doener, anna.speise], [0, null], "aufgegessen: Hand leer");
  // Zuckerwatte: unbekannte Sorte → die erste; Zucker macht nicht nüchterner
  w.k.ort("s0", { x: Z.x, z: Z.z, r: 0 });
  assert.deepEqual(w.k.doener("s0", { art: "holen", was: "zuckerwatte", sorte: "lila" }).speise, { art: "zuckerwatte", sorte: "rosa" });
  anna.rausch = { stufe: 2, seit: w.weiter(0) };
  w.weiter(A.DOENER.bissMs + 10);
  w.k.doener("s0", { art: "biss" });
  assert.equal(anna.rausch.stufe, 2);
  assert.equal(anna.doener, Z.bisse - 1);
});

test("Döner bleibt, wie er war (kein speise-Feld im Ereignis)", () => {
  const w = aufbau();
  w.k.ort("s0", { x: A.DOENER.x, z: A.DOENER.z, r: 0 });
  const r = w.k.doener("s0", { art: "holen" });
  assert.deepEqual([r.ok, r.speise], [true, null]);
  assert.deepEqual(w.letzte("s1", "pk:doener"), { id: w.room.leute[0].id, rest: A.DOENER.bisse, neu: true });
});

test("Buden-Werte wie im Browser; die Stelle vor der Theke liegt in der Gasse, nah an der Bude", async () => {
  const F = await import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/festwiese.js")).href);
  assert.deepEqual(W.BUDEN_ESSEN, F.BUDEN_ESSEN);
  for (const [was, B] of Object.entries(W.BUDEN_ESSEN)) {
    const bude = F.BUDEN.find((b) => b.essen === was);
    assert.ok(bude, was);
    assert.equal(B.z, bude.z);
    assert.deepEqual(A.begehbar(B.x, B.z), { x: B.x, z: B.z }, `${was}: begehbar`);
    assert.equal(A.zoneBei(B.x, B.z), "festwiese");
    // Vorderkante der Bude (Theke) höchstens 1,2 m vor einem, und die Grenze reicht bis an sie heran
    const vorn = bude.x - F.BUDE.tief / 2;
    assert.ok(vorn - B.x > 0.5 && vorn - B.x < 1.2, `${was}: ${vorn - B.x}`);
    assert.ok(B.nah > vorn - B.x + 0.6);
    for (const s of B.sorten) assert.ok(F.SPEISEN[was].sorten[s], `${was}/${s}`);
  }
});
