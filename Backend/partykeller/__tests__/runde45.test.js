// Partykeller, Runde 45 (27.11.2026): DJ ans Pult versetzen, größeres Untergeschoss mit vier Karaoke-Kabinen,
// Hau den Lukas, Events Tornado / Flut / Ufo.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");

function aufbau() {
  let t = 1_700_000_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const alle = (id, ev) => sent.filter((m) => m.id === id && m.ev === ev).map((m) => m.data);
  const ben = () => letzte("s1").leute.find((x) => x.name === "Ben");
  return { k, sent, letzte, alle, ben, vor: (ms) => { t += ms; }, jetzt: () => t };
}

test("DJ ans Pult: wer per Schlange drankommt, steht vom Sofa auf und wird hinter das Pult versetzt", () => {
  const a = aufbau();
  assert.equal(a.k.party("s1", { art: "dj" }).ok, true);
  assert.equal(a.alle("s1", "pk:zumPult").length, 1, "auch wer sich selbst anmeldet, steht danach am Platz des DJs");
  // Ben setzt sich aufs Sofa und stellt sich an
  const s = K.SITZE[0];
  a.k.ort("s2", { x: s.x, z: s.z + 0.5, r: 0, e: 0 });
  assert.equal(a.k.sitzen("s2", { platz: 0 }).ok, true);
  assert.equal(a.ben().sitz, 0);
  assert.equal(a.k.party("s2", { art: "schlange" }).ok, true);
  // Anna gibt frei → Ben ist dran
  assert.equal(a.k.party("s1", { art: "dj", an: false }).ok, true);
  const zu = a.letzte("s2", "pk:zumPult");
  assert.ok(zu, "Ben bekommt pk:zumPult");
  assert.deepEqual(zu.ort, { x: K.DJ_PLATZ.x, z: K.DJ_PLATZ.z, r: 0, e: 0 });
  assert.equal(a.ben().sitz, null, "nicht mehr auf dem Sofa");
  assert.deepEqual({ x: a.ben().ort.x, z: a.ben().ort.z }, { x: K.DJ_PLATZ.x, z: K.DJ_PLATZ.z });
  assert.equal(a.alle("s1", "pk:zumPult").length, 1, "Anna wird nicht noch einmal versetzt");
});

test("DJ ans Pult: kein zweites Versetzen, solange derselbe DJ auflegt", () => {
  const a = aufbau();
  a.k.party("s1", { art: "dj" });
  a.k.party("s1", { art: "regler", rauch: 10 });
  a.k.party("s1", { art: "regler", rauch: 20 });
  assert.equal(a.alle("s1", "pk:zumPult").length, 1);
});

test("Hau den Lukas: nur im Spaßraum mit Pass, vor dem Gerät; einer zur Zeit", () => {
  let t = 1_700_000_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" }, { vip: true });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" }, { vip: true });
  assert.equal(k.lukas("s1", { art: "an" }).ok, false, "vom Eingang aus nicht");
  k.ort("s1", { x: K.LUKAS.steh.x, z: K.LUKAS.steh.z - 0.5, r: 0, e: 0 });
  const an = k.lukas("s1", { art: "an" });
  assert.equal(an.ok, true, JSON.stringify(an));
  assert.ok(Number.isFinite(an.ab) && Number.isFinite(an.seed));
  k.ort("s3", { x: K.LUKAS.steh.x + 0.8, z: K.LUKAS.steh.z - 0.5, r: 0, e: 0 });
  assert.match(k.lukas("s3", { art: "an" }).error, /Anna hat gerade den Hammer/);
  k.ort("s2", { x: K.LUKAS.steh.x, z: K.LUKAS.steh.z - 1.2, r: 0, e: 0 });
  assert.equal(k.lukas("s2", { art: "an" }).ok, false, "ohne Pass nicht (Spaßraum)");
});

test("Hau den Lukas: die Kraft ist der Stand des Messers zur Zeit des Schlags — höchstens 0,45 s zurück", () => {
  let t = 1_700_000_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5 });
  k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" }, { vip: true });
  k.ort("s1", { x: K.LUKAS.steh.x, z: K.LUKAS.steh.z - 0.5, r: 0, e: 0 });
  const { ab, seed } = k.lukas("s1", { art: "an" });
  // Schwingung 900 + (seed % 5) * 100 ms: der Gipfel liegt bei der Hälfte
  const p = 900 + (seed % 5) * 100;
  assert.equal(K.lukasKraft(p / 2, seed), 100);
  assert.equal(K.lukasKraft(0, seed), 0);
  t = ab + p / 2 + 200; // der Browser hat 200 ms früher zugeschlagen, genau auf dem Gipfel
  const r = k.lukas("s1", { art: "schlag", bei: ab + p / 2 });
  assert.equal(r.kraft, 100);
  const fx = sent.filter((m) => m.ev === "pk:partyfx" && m.data.art === "lukas").pop().data;
  assert.equal(fx.glocke, true);
  assert.equal(fx.rekord, true);
  assert.equal(k.lukas("s1", { art: "schlag", bei: t }).still, true, "der Klotz fliegt noch");
  // zu weit zurück: zählt als „vor 0,45 s“
  t = r.ab + 5000;
  const r2 = k.lukas("s1", { art: "schlag", bei: t - 3000 });
  assert.equal(r2.kraft, K.lukasKraft(t - K.LUKAS.spaet - r.ab, r.seed));
  const best = sent.filter((m) => m.ev === "pk:keller").pop().data.lukasBest;
  assert.equal(best[0].kraft, 100);
  assert.equal(best.length, 2);
  assert.equal(k.lukas("s1", { art: "ab" }).ok, true);
  assert.equal(k.lukas("s1", { art: "schlag" }).ok, false);
});

function eventAufbau() {
  let t = 1_700_000_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" }, { vip: true });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" });
  k.ort("s1", { x: 0, z: -11.5, r: 0, e: 0 });
  k.party("s1", { art: "dj" });
  const fx = (art) => sent.filter((m) => m.id === "s2" && m.ev === "pk:partyfx" && m.data.art === art).map((m) => m.data);
  return { k, fx, vor: (ms) => { t += ms; }, jetzt: () => t };
}

test("Tornado und Flut: der VIP-DJ löst aus, alle bekommen die Startzeit; nicht doppelt, nicht zugleich", () => {
  const a = eventAufbau();
  assert.equal(a.k.event("s2", { art: "tornado" }).ok, false, "Gäste ohne Pass nicht");
  assert.equal(a.k.event("s1", { art: "tornado" }).ok, true);
  assert.equal(a.fx("tornado").length, 1);
  assert.equal(a.fx("tornado")[0].ab, a.jetzt());
  assert.equal(a.k.event("s1", { art: "tornado" }).ok, false, "der Wirbel legt sich noch");
  assert.match(a.k.event("s1", { art: "flut" }).error, /Tornado/);
  a.vor(K.TORNADO_MS + 1);
  assert.equal(a.k.event("s1", { art: "flut" }).ok, true);
  assert.match(a.k.event("s1", { art: "kippen" }).error, /Wasser/);
  assert.match(a.k.party("s1", { art: "flug" }).error, /Wasser/, "Dach auf wartet, bis das Wasser weg ist");
  a.vor(K.FLUT_MS + 1);
  assert.equal(a.k.event("s1", { art: "tornado" }).ok, true, "danach wieder");
});

test("Ufo: nur über dem Dach, holt einen Gast von der Tanzfläche (nie den DJ), einmal je Flug", () => {
  const a = eventAufbau();
  assert.match(a.k.event("s1", { art: "ufo" }).error, /über dem Dach/);
  a.k.party("s1", { art: "video", url: "dQw4w9WgXcQ" });
  assert.equal(a.k.party("s1", { art: "flug" }).ok, true);
  a.vor(4000);
  assert.match(a.k.event("s1", { art: "ufo" }).error, /über dem Dach/, "erst wenn sie oben ist");
  a.vor(20000);
  assert.match(a.k.event("s1", { art: "ufo" }).error, /niemand/, "Ben und Cy stehen noch am Eingang");
  a.k.ort("s3", { x: 2, z: -3, r: 0, e: 0 });
  const r = a.k.event("s1", { art: "ufo" });
  assert.equal(r.ok, true, JSON.stringify(r));
  const f = a.fx("ufo")[0];
  assert.equal(f.opfer, 3);
  assert.deepEqual(f.gast, { x: 2, z: -3 });
  assert.match(a.k.event("s1", { art: "ufo" }).error, /schon da/);
});
