// Partykeller, Runde 48 (28.11.2026): Lichtshow des DJs je Lied (abspielen am Server), das Pult wartet auf einen DJ, dessen
// Verbindung kurz weg ist, aufs Bett springen (begehbar am Server).
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const P = require("../party");
const K = require("../keller");
const A = require("../aussen");

function saal() {
  const p = P.neueParty();
  const dj = { id: 0, name: "Lina", raum: P.PARTY, connected: true };
  const gast = { id: 1, name: "Ben", raum: P.PARTY, connected: true };
  const leute = [dj, gast];
  const t0 = 100_000;
  assert.equal(P.aktion(p, dj, leute, { art: "dj" }, t0).ok, true);
  assert.equal(P.aktion(p, dj, leute, { art: "video", url: "K4DyBUG242c" }, t0).ok, true);
  return { p, dj, gast, leute, start: p.video.startAt };
}

test("Lichtshow: Schritte werden geprüft — nur Bekanntes, sortiert, in Grenzen", () => {
  const s = P.sauberShow([
    { t: 12.34, e: "konfetti" },
    { t: 3, r: { farbe: 2, strobo: 99, laser: false, tempo: 200, eigen: ["#FF0000", "#00ff00"] } },
    { t: 5, e: "atombombe" },
    { t: -1, e: "feuer" },
    { t: 7, r: { nichts: 1 } },
    "Unsinn",
  ]);
  assert.deepEqual(s, [
    { t: 3, r: { farbe: 2, strobo: P.STROBO_STUFEN - 1, laser: false, eigen: ["#ff0000", "#00ff00"] } },
    { t: 12.3, e: "konfetti" },
  ]);
  assert.equal(P.sauberShow([]), null);
  assert.equal(P.sauberShow("x"), null);
  assert.equal(P.sauberShow(Array.from({ length: 900 }, (_, i) => ({ t: i, e: "blitz" }))).length, P.SHOW_MAX);
});

test("Lichtshow: nur der DJ, nur fürs laufende Lied; spielt zur Stelle im Lied ab, Pause hält an, Zurückspulen beginnt neu", () => {
  const { p, dj, gast, leute, start } = saal();
  const nr = p.video.nr;
  const schritte = [{ t: 0, r: { farbe: 3, laser: false } }, { t: 10, e: "konfetti" }, { t: 20, r: { strobo: 2 } }, { t: 20, e: "feuer" }];
  assert.equal(P.aktion(p, gast, leute, { art: "show", nr, schritte }, start).ok, false, "nur der DJ");
  assert.equal(P.aktion(p, dj, leute, { art: "show", nr: nr + 1, schritte }, start).ok, false, "nur fürs laufende Lied");
  assert.equal(P.aktion(p, dj, leute, { art: "show", nr, schritte }, start).ok, true);
  assert.deepEqual(P.sicht(p, leute, start).lichtshow, { nr, schritte: 4 });
  assert.equal(P.showNaechster(p, start), start);
  // Liedanfang: die Grundstellung
  let r = P.showFaellig(p, start);
  assert.deepEqual([r.effekte, r.geaendert, p.farbe, p.laser], [[], true, 3, false]);
  assert.equal(P.showNaechster(p, start + 1), start + 10_000);
  r = P.showFaellig(p, start + 10_000);
  assert.deepEqual(r.effekte, ["konfetti"]);
  r = P.showFaellig(p, start + 20_010);
  assert.deepEqual([r.effekte, p.strobo], [["feuer"], 2]);
  assert.equal(P.showNaechster(p, start + 21_000), null, "fertig");
  // zurückgespult auf 5 s: es geht von dort neu weiter (Konfetti bei 10 s kommt wieder)
  assert.equal(P.aktion(p, dj, leute, { art: "spulen", sek: 5 }, start + 30_000).ok, true);
  const nun = start + 30_000;
  r = P.showFaellig(p, nun);
  assert.deepEqual(r.effekte, [], "die Effekte davor sind vorbei");
  assert.equal(P.showNaechster(p, nun), p.video.startAt + 10_000);
  // Pause: nichts
  assert.equal(P.aktion(p, dj, leute, { art: "pause" }, nun + 1000).ok, true);
  assert.equal(P.showFaellig(p, nun + 9000), null);
  assert.equal(P.showNaechster(p, nun + 9000), null);
  // löschen
  assert.equal(P.aktion(p, dj, leute, { art: "show", nr, schritte: null }, nun).ok, true);
  assert.equal(P.sicht(p, leute, nun).lichtshow, null);
});

test("Lichtshow im Übergang: die Show des neuen Lieds beginnt mit seinem Anfang, nicht erst nach dem Übergang", () => {
  const { p, dj, leute, start } = saal();
  const jetzt = start + 60_000;
  assert.equal(P.aktion(p, dj, leute, { art: "video", url: "dQw4w9WgXcQ" }, jetzt).ok, true);
  const ziel = p.wechsel.ziel;
  assert.ok(ziel && ziel.nr !== p.video.nr, "Übergang läuft");
  assert.equal(P.aktion(p, dj, leute, { art: "show", nr: ziel.nr, schritte: [{ t: 1, e: "konfetti" }] }, jetzt).ok, true);
  assert.equal(P.showNaechster(p, jetzt), ziel.startAt + 1000);
  assert.deepEqual(P.showFaellig(p, ziel.startAt + 1000).effekte, ["konfetti"]);
  assert.equal(P.sicht(p, leute, jetzt).lichtshow.nr, ziel.nr);
});

test("Lichtshow mitten im Lied gesetzt: die Einstellungen von vorher gelten, verpasste Effekte nicht", () => {
  const { p, dj, leute, start } = saal();
  const nr = p.video.nr;
  P.aktion(p, dj, leute, { art: "show", nr, schritte: [{ t: 0, r: { farbe: 4 } }, { t: 30, e: "konfetti" }, { t: 60, e: "funken" }] }, start + 60_500);
  const r = P.showFaellig(p, start + 60_500);
  assert.deepEqual([r.effekte, p.farbe], [["funken"], 4], "Funken (vor 0,5 s) ja, Konfetti (vor 30 s) nicht");
});

test("Lichtshow im Saal: der Server schickt die Effekte zur rechten Zeit an alle", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let jetzt = 1_700_000_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => jetzt, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  assert.equal(k.party("s1", { art: "dj" }).ok, true);
  assert.equal(k.party("s1", { art: "video", url: "K4DyBUG242c" }).ok, true);
  const video = sent.filter((m) => m.ev === "pk:party").pop().data.video;
  assert.equal(k.party("s1", { art: "show", nr: video.nr, schritte: [{ t: 2, e: "konfetti" }] }).ok, true);
  const warte = video.startAt + 2000 - jetzt;
  jetzt += warte;
  t.mock.timers.tick(warte + 5);
  const fx = sent.filter((m) => m.ev === "pk:partyfx" && m.id === "s2");
  assert.deepEqual(fx.map((m) => m.data.art), ["konfetti"]);
});

test("Pult: reißt die Verbindung des DJs ab, wartet es eine Minute auf ihn", () => {
  let jetzt = 1_700_000_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => jetzt, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  assert.equal(k.party("s1", { art: "dj" }).ok, true);
  k.trennen("s1");
  const r = k.party("s2", { art: "dj" });
  assert.equal(r.ok, false);
  assert.match(r.error, /kurz weg/);
  assert.equal(sent.filter((m) => m.ev === "pk:party").pop().data.djWartet, true);
  // Anna ist wieder da: sie legt weiter auf
  jetzt += 20_000;
  assert.equal(k.beitreten("s3", { code, name: "Anna", token: "token-1-abcdef" }).ok, true);
  assert.equal(k.party("s2", { art: "dj" }).ok, false);
  // diesmal bleibt sie weg: nach einer Minute ist das Pult frei
  k.trennen("s3");
  jetzt += P.DJ_WEG_MS + 1000;
  assert.equal(k.party("s2", { art: "dj" }).ok, true);
});

test("Bett: am Server begehbar (der Sprung hinauf ist Sache der Seite)", () => {
  const z = A.OBEN[2].find((f) => f.x0 === -25.52 && f.x1 === -22.79);
  assert.ok(z, "Fläche überm Bett");
  assert.deepEqual(A.begehbar(-24.5, -9.7, A.OBEN[2]), { x: -24.5, z: -9.7 });
});
