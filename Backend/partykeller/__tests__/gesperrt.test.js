// Partykeller: Lieder, die YouTube nicht eingebettet abspielt (ab 18, Einbetten verboten, gelöscht) — jeder Browser
// meldet sie, der Server überspringt sie oder nimmt sie aus der Playlist und merkt sie sich für den Abend.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const party = require("../party");

const lied = (i) => `lied${String(i).padStart(7, "0")}`;

function aufbau({ blende = 0, dj = true } = {}) {
  // je Test neue Personen: aktion merkt sich an ihnen Wartezeiten (wunschAb)
  const anna = { id: "a", name: "Anna", raum: party.PARTY, connected: true };
  const ben = { id: "b", name: "Ben", raum: party.PARTY, connected: true };
  const leute = [anna, ben];
  const p = party.neueParty();
  let t = 1_000_000;
  const tu = (wer, daten) => party.aktion(p, wer, leute, daten, t, () => 0);
  if (dj) assert.equal(tu(anna, { art: "dj" }).ok, true);
  if (dj) assert.equal(tu(anna, { art: "regler", blende }).ok, true);
  else p.blende = blende;
  return { p, tu, anna, ben, vor: (ms) => { t += ms; }, jetzt: () => t };
}

test("Gesperrtes laufendes Lied: sofort das nächste, auch gemeldet von einem Gast, und es zählt nicht zum DJ", () => {
  const { p, tu, anna, ben, vor } = aufbau();
  tu(anna, { art: "listeViele", lieder: [{ id: lied(1), titel: "Eins" }, { id: lied(2), titel: "Zwei" }] });
  assert.equal(p.video.id, lied(1));
  assert.equal(p.djLieder, 1);
  vor(1200); // kein Warten auf fünf Sekunden wie bei „ende“
  const r = tu(ben, { art: "gesperrt", id: lied(1), nr: p.video.nr, code: 150 });
  assert.equal(r.ok, true);
  assert.match(r.hinweis, /„Eins“ läuft nur direkt auf YouTube .*übersprungen/);
  assert.equal(p.video.id, lied(2), "das nächste läuft");
  assert.equal(p.djLieder, 1, "das gesperrte zählt nicht");
  // eine späte zweite Meldung zum selben Lied ändert nichts
  assert.equal(tu(anna, { art: "gesperrt", id: lied(1), nr: p.video.nr - 1, code: 150 }).still, true);
  assert.equal(p.video.id, lied(2));
});

test("Gesperrtes laufendes Lied ohne DJ und ohne Playlist: Stille", () => {
  const { p, tu, ben } = aufbau({ dj: false });
  p.video = { id: lied(1), nr: 1, von: "x", titel: "", startAt: 0, pauseBei: null };
  p.nr = 1;
  const r = tu(ben, { art: "gesperrt", id: lied(1), nr: 1, code: 101 });
  assert.match(r.hinweis, /^Ein Lied läuft nur direkt auf YouTube/);
  assert.equal(p.video, null);
});

test("Meldung zu einer älteren Nummer desselben Videos überspringt nichts", () => {
  const { p, tu, anna, ben } = aufbau();
  tu(anna, { art: "liste", url: lied(1) });
  const nr = p.video.nr;
  assert.equal(tu(ben, { art: "gesperrt", id: lied(1), nr: nr + 5, code: 150 }).still, true);
  assert.equal(p.video.nr, nr);
});

test("Gesperrtes Lied im Übergang: das laufende blendet ins übernächste über", () => {
  const { p, tu, anna, ben, vor, jetzt } = aufbau({ blende: 8 });
  tu(anna, { art: "listeViele", lieder: [{ id: lied(1) }, { id: lied(2), titel: "Zwei" }, { id: lied(3) }] });
  vor(60_000);
  assert.equal(tu(ben, { art: "ausklang", nr: p.video.nr }).ok, true);
  assert.equal(p.wechsel.ziel.id, lied(2));
  const djVorher = p.djLieder;
  vor(900);
  const r = tu(ben, { art: "gesperrt", id: lied(2), nr: p.wechsel.ziel.nr, code: 150 });
  assert.match(r.hinweis, /„Zwei“ .*übersprungen/);
  assert.equal(p.video.id, lied(1), "das alte Lied läuft weiter");
  assert.equal(p.wechsel.ziel.id, lied(3), "neuer Übergang ins übernächste");
  assert.equal(p.wechsel.ab, jetzt());
  assert.equal(p.djLieder, djVorher, "gesperrtes weg, neues dazu");
  assert.deepEqual(p.wuensche, []);
});

test("Gesperrtes Lied im Übergang ohne weiteres Lied: kein Übergang, das laufende spielt zu Ende", () => {
  const { p, tu, anna, ben, vor } = aufbau({ blende: 8 });
  tu(anna, { art: "listeViele", lieder: [{ id: lied(1) }, { id: lied(2) }] });
  vor(60_000);
  tu(ben, { art: "ausklang", nr: p.video.nr });
  tu(ben, { art: "gesperrt", id: lied(2), code: 150 });
  assert.equal(p.wechsel, null);
  assert.equal(p.video.id, lied(1));
});

test("Gesperrtes laufendes Lied mitten im Übergang: das kommende übernimmt sofort", () => {
  const { p, tu, anna, ben, vor } = aufbau({ blende: 8 });
  tu(anna, { art: "listeViele", lieder: [{ id: lied(1) }, { id: lied(2) }] });
  vor(60_000);
  tu(ben, { art: "ausklang", nr: p.video.nr });
  tu(ben, { art: "gesperrt", id: lied(1), nr: p.video.nr, code: 150 });
  assert.equal(p.wechsel, null);
  assert.equal(p.video.id, lied(2));
});

test("Vorab geprüft: gesperrte Lieder fliegen aus Playlist und Vormerkungen", () => {
  const { p, tu, anna, ben } = aufbau();
  tu(anna, { art: "listeViele", lieder: [{ id: lied(1) }, { id: lied(2), titel: "Zwei" }, { id: lied(3) }] });
  assert.equal(tu(ben, { art: "schlange" }).ok, true);
  assert.equal(tu(ben, { art: "vormerken", url: lied(3) }).ok, true);
  const r = tu(ben, { art: "gesperrt", id: lied(2), code: 150 });
  assert.match(r.hinweis, /„Zwei“ .*aus der Playlist genommen/);
  assert.deepEqual(p.wuensche.map((w) => w.id), [lied(3)]);
  assert.equal(tu(ben, { art: "gesperrt", id: lied(2), code: 150 }).still, true, "schon weg");
  // nur vorgemerkt: still herausnehmen, aber den Stand neu schicken
  tu(anna, { art: "wunschWeg", i: 0 });
  const r3 = tu(anna, { art: "gesperrt", id: lied(3), code: 100 });
  assert.equal(r3.ok, true);
  assert.equal(r3.still, undefined);
  assert.deepEqual(p.vor.b, []);
});

test("Gemerkte Sperre: Wunsch, Playlist, Jetzt spielen und Vormerken lehnen ab; viele auf einmal lassen sie weg", () => {
  const { p, tu, anna, ben } = aufbau();
  tu(ben, { art: "gesperrt", id: lied(7), code: 150 });
  tu(ben, { art: "gesperrt", id: lied(8), code: 100 });
  const w = tu(ben, { art: "wunsch", url: `https://youtu.be/${lied(7)}` });
  assert.equal(w.ok, false);
  assert.match(w.error, /läuft nur direkt auf YouTube/);
  assert.match(tu(ben, { art: "wunsch", url: lied(8) }).error, /gibt es bei YouTube nicht mehr/);
  assert.equal(tu(anna, { art: "liste", url: lied(7) }).ok, false);
  assert.equal(tu(anna, { art: "video", url: lied(7) }).ok, false);
  tu(ben, { art: "schlange" });
  assert.equal(tu(ben, { art: "vormerken", url: lied(7) }).ok, false);
  const r = tu(anna, { art: "listeViele", lieder: [{ id: lied(7) }, { id: lied(1) }, { id: lied(8) }] });
  assert.equal(r.ok, true);
  assert.match(r.hinweis, /1 Lied in die Playlist, 2 liefen nur direkt auf YouTube\.$/);
  assert.equal(p.video.id, lied(1));
  const nur = tu(anna, { art: "listeViele", lieder: [{ id: lied(7) }] });
  assert.equal(nur.ok, false);
  assert.match(nur.error, /nur direkt auf YouTube/);
});

test("Unsinnige Meldungen werden abgelehnt, IDs wie „constructor“ gelten nicht als gesperrt", () => {
  const { p, tu, ben } = aufbau();
  assert.equal(tu(ben, { art: "gesperrt", id: "kein lied", code: 150 }).ok, false);
  assert.equal(tu(ben, { art: "gesperrt", id: lied(1), code: 5 }).ok, false, "Fehler 5 kann am eigenen Browser liegen");
  assert.equal(tu(ben, { art: "gesperrt", id: lied(1) }).ok, false);
  assert.equal(tu(ben, { art: "wunsch", url: "constructor" }).ok, true);
  assert.equal(p.wuensche.at(-1).id, "constructor");
});

test("Die gemerkten Sperren bleiben begrenzt", () => {
  const { p, tu, ben } = aufbau();
  for (let i = 0; i < 320; i += 1) tu(ben, { art: "gesperrt", id: lied(i), code: 150 });
  assert.equal(Object.keys(p.gesperrt).length, 300);
  assert.equal(Object.hasOwn(p.gesperrt, lied(0)), false, "die ältesten fallen heraus");
  assert.equal(Object.hasOwn(p.gesperrt, lied(319)), true);
});
