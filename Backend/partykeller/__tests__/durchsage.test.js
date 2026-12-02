// Partykeller (26.11.2026): Wünsche „erst nach Okay“ und Durchsagen des DJs.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");

const LIED = (n) => `BBBBBBBBB${String(n).padStart(2, "0")}`;

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let saat = 3;
  const zufall = () => {
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall, sprachZugang: () => ({ iceServers: [], nurRelay: false }) });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" });
  const letzte = (id, ev) => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const p = () => {
    const m = [...sent].reverse().find((x) => x.id === "s1" && (x.ev === "pk:party" || x.ev === "pk:keller"));
    return m.ev === "pk:party" ? m.data : m.data.party;
  };
  return { k, sent, letzte, p, code, vor: (ms) => { t += ms; } };
}

test("Wünsche von selbst (Vorgabe): der Wunsch läuft, wenn er dran ist", () => {
  const a = aufbau();
  a.k.party("s1", { art: "dj" });
  a.k.party("s1", { art: "regler", blende: 0 });
  a.k.party("s1", { art: "video", url: LIED(1) });
  a.k.party("s2", { art: "wunsch", url: LIED(2) });
  assert.equal(a.p().wunschAuto, true);
  assert.equal(a.p().wuensche[0].wartet, undefined);
  a.vor(60_000);
  a.k.party("s3", { art: "ende", nr: a.p().video.nr });
  assert.equal(a.p().video.id, LIED(2));
});

test("Wünsche erst nach Okay: sie warten, werden übersprungen und laufen nach dem Annehmen", () => {
  const a = aufbau();
  a.k.party("s1", { art: "dj" });
  a.k.party("s1", { art: "regler", blende: 0, wunschAuto: false });
  a.k.party("s1", { art: "video", url: LIED(1) });
  a.k.party("s2", { art: "wunsch", url: LIED(2) });
  a.k.party("s1", { art: "liste", url: LIED(3) });
  assert.deepEqual(a.p().wuensche.map((w) => [w.id, !!w.wartet]), [[LIED(2), true], [LIED(3), false]]);
  a.vor(60_000);
  a.k.party("s3", { art: "ende", nr: a.p().video.nr });
  assert.equal(a.p().video.id, LIED(3), "der wartende Wunsch wird übersprungen");
  assert.deepEqual(a.p().wuensche.map((w) => w.id), [LIED(2)], "und bleibt stehen");
  // nur wartende Wünsche übrig: am Ende ist es still
  a.vor(60_000);
  a.k.party("s3", { art: "ende", nr: a.p().video.nr });
  assert.equal(a.p().video, null);
  // nur der DJ nimmt an; danach beginnt der Wunsch (es läuft ja nichts)
  assert.equal(a.k.party("s2", { art: "wunschOk", i: 0 }).ok, false);
  assert.equal(a.k.party("s1", { art: "wunschOk", i: 0 }).ok, true);
  assert.equal(a.p().video.id, LIED(2));
});

test("Wünsche: wieder auf „von selbst“ stellen nimmt alle wartenden an; „Jetzt spielen“ auch", () => {
  const a = aufbau();
  a.k.party("s1", { art: "dj" });
  a.k.party("s1", { art: "regler", blende: 0, wunschAuto: false });
  a.k.party("s1", { art: "video", url: LIED(1) });
  a.k.party("s2", { art: "wunsch", url: LIED(2) });
  a.vor(4000);
  a.k.party("s3", { art: "wunsch", url: LIED(4) });
  a.k.party("s1", { art: "wunschSpielen", i: 1 });
  assert.equal(a.p().video.id, LIED(4));
  a.k.party("s1", { art: "regler", wunschAuto: true });
  assert.equal(a.p().wuensche.some((w) => w.wartet), false);
});

test("Durchsage: nur der DJ mit Mikrofon; alle erfahren Anfang und Ende", () => {
  const a = aufbau();
  a.k.party("s1", { art: "dj" });
  assert.equal(a.k.durchsage("s1", { an: true }).ok, false, "ohne Sprachchat");
  a.k.sprach("s1", { an: true });
  a.k.sprach("s2", { an: true });
  assert.equal(a.k.durchsage("s2", { an: true }).ok, false, "nicht der DJ");
  assert.equal(a.k.durchsage("s1", { an: true }).ok, true);
  assert.deepEqual(a.letzte("s3", "pk:durchsage"), { id: 1 });
  a.k.beitreten("s4", { code: a.code, name: "Dana", token: "token-4-abcdef" });
  assert.equal(a.letzte("s4", "pk:keller").durchsage, 1, "wer später kommt, sieht sie im Saalstand");
  a.k.durchsage("s1", { an: false });
  assert.deepEqual(a.letzte("s3", "pk:durchsage"), { id: null });
});

test("Durchsage endet von selbst: Mikrofon aus, Verbindung weg, nicht mehr DJ", () => {
  const a = aufbau();
  a.k.party("s1", { art: "dj" });
  a.k.sprach("s1", { an: true });
  a.k.durchsage("s1", { an: true });
  a.k.sprach("s1", { an: false });
  assert.deepEqual(a.letzte("s2", "pk:durchsage"), { id: null });
  a.k.sprach("s1", { an: true });
  a.k.durchsage("s1", { an: true });
  a.k.party("s1", { art: "dj", an: false });
  a.k.profil("s2", { name: "Ben" });
  assert.equal(a.letzte("s2", "pk:keller").durchsage, null, "wer das Pult freigibt, sagt nichts mehr durch");
  a.k.party("s1", { art: "dj" });
  a.k.durchsage("s1", { an: true });
  a.k.trennen("s1");
  assert.deepEqual(a.letzte("s2", "pk:durchsage"), { id: null });
});

test("Nur zuhören: zählt nicht als „Mikrofon an“, darf aber mit dem DJ verbinden — und keine Durchsage machen", () => {
  const a = aufbau();
  a.k.party("s1", { art: "dj" });
  a.k.sprach("s1", { an: true });
  assert.equal(a.k.sprach("s2", { an: true, hoeren: true }).ok, true);
  assert.deepEqual(a.letzte("s3", "pk:sprachAn"), { id: 2, an: false, hoert: true });
  a.k.profil("s3", { name: "Cy" });
  const ben = a.letzte("s3", "pk:keller").leute.find((x) => x.name === "Ben");
  assert.deepEqual([ben.sprach, ben.hoert], [false, true]);
  // Verabreden mit dem DJ geht in beide Richtungen
  assert.equal(a.k.signal("s2", { an: 1, daten: { ice: { candidate: "x" } } }).ok, true);
  assert.equal(a.k.signal("s1", { an: 2, daten: { ice: { candidate: "y" } } }).ok, true);
  // wer nur zuhört, macht keine Durchsage — auch nicht als DJ
  a.k.party("s1", { art: "dj", an: false });
  a.k.party("s2", { art: "dj" });
  assert.equal(a.k.durchsage("s2", { an: true }).ok, false);
});
