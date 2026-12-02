// Partykeller (30.11.2026, Nutzer: „eine Playlist random abspielen können oder einen Ordner, den man hat“): Der DJ legt
// eine YouTube-Playlist oder einen Ordner seiner Favoriten in zufälliger Reihenfolge hinein und kann die Playlist
// mischen; Wünsche der Gäste bleiben dabei an ihrer Stelle.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const P = require("../party");

const LIED = (n) => `DDDDDDDDD${String(n).padStart(2, "0")}`;
const leute = [
  { id: 1, name: "Anna", raum: P.PARTY, connected: true },
  { id: 2, name: "Ben", raum: P.PARTY, connected: true },
];
const [anna, ben] = leute;

/** Würfel mit fester Folge (wiederholt sich) — so ist jede Mischung im Test vorhersagbar. */
const wuerfel = (folge) => {
  let i = 0;
  return () => folge[i++ % folge.length];
};

function aufbau() {
  const p = P.neueParty();
  let t = 1_000_000;
  for (const x of leute) delete x.wunschAb;
  const tu = (wer, daten, zufall) => {
    t += 5000;
    return P.aktion(p, wer, leute, daten, t, zufall);
  };
  assert.equal(tu(anna, { art: "dj" }).ok, true);
  assert.equal(tu(anna, { art: "regler", blende: 0 }).ok, true);
  return { p, tu, ids: () => p.wuensche.map((w) => w.id) };
}

test("Ordner zufällig: alle Lieder kommen hinein, in anderer Reihenfolge, und das erste startet", () => {
  const a = aufbau();
  const lieder = [1, 2, 3, 4, 5, 6].map((n) => ({ id: LIED(n), titel: `Lied ${n}` }));
  const r = a.tu(anna, { art: "listeViele", lieder, zufall: true }, wuerfel([0.1, 0.8, 0.3, 0.6, 0.05]));
  assert.equal(r.ok, true);
  assert.match(r.hinweis, /in zufälliger Reihenfolge/);
  const gespielt = [a.p.video.id, ...a.ids()];
  assert.deepEqual([...gespielt].sort(), lieder.map((l) => l.id).sort(), "kein Lied fehlt, keins doppelt");
  assert.notDeepEqual(gespielt, lieder.map((l) => l.id), "die Reihenfolge ist eine andere");
  // die Titel wandern mit ihrem Lied
  for (const w of a.p.wuensche) assert.equal(w.titel, `Lied ${Number(w.id.slice(-2))}`);
});

test("Ohne zufall bleibt die Reihenfolge wie geschickt", () => {
  const a = aufbau();
  const lieder = [1, 2, 3, 4].map((n) => ({ id: LIED(n) }));
  assert.equal(a.tu(anna, { art: "listeViele", lieder }).ok, true);
  assert.deepEqual([a.p.video.id, ...a.ids()], lieder.map((l) => l.id));
});

test("Passt nicht alles hinein, ist es eine zufällige Auswahl — nicht immer der Anfang", () => {
  const a = aufbau();
  // die Playlist ist bis auf zwei Plätze voll
  const fuell = Array.from({ length: P.LISTE_MAX - 1 }, (_, i) => ({ id: `FFFFFFF${String(i).padStart(4, "0")}` }));
  assert.equal(a.tu(anna, { art: "listeViele", lieder: fuell }).ok, true); // (das erste davon läuft)
  assert.equal(a.p.wuensche.length, P.LISTE_MAX - 2);
  const neu = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ id: LIED(n) }));
  // Würfel 0: jedes Lied tauscht mit dem ersten Platz → die letzten kommen nach vorn
  const r = a.tu(anna, { art: "listeViele", lieder: neu, zufall: true }, () => 0);
  assert.equal(r.ok, true);
  const hinein = a.ids().slice(-2);
  assert.notDeepEqual(hinein, [LIED(1), LIED(2)]);
  assert.equal(a.p.wuensche.length, P.LISTE_MAX);
});

test("Mischen: die Lieder des DJs tauschen, Wünsche der Gäste bleiben an ihrem Platz", () => {
  const a = aufbau();
  assert.equal(a.tu(anna, { art: "video", url: LIED(90) }).ok, true);
  for (const n of [1, 2, 3]) assert.equal(a.tu(anna, { art: "liste", url: LIED(n) }).ok, true);
  assert.equal(a.tu(ben, { art: "wunsch", url: LIED(50) }).ok, true); // ans Ende (Vorgabe)
  for (const n of [4, 5]) assert.equal(a.tu(anna, { art: "liste", url: LIED(n) }).ok, true);
  assert.deepEqual(a.ids(), [LIED(1), LIED(2), LIED(3), LIED(50), LIED(4), LIED(5)]);
  const vorher = a.p.rev;
  const r = a.tu(anna, { art: "mischen" }, wuerfel([0, 0.99, 0.4, 0.2]));
  assert.equal(r.ok, true);
  assert.match(r.hinweis, /mischt die Playlist/);
  assert.equal(a.p.rev, vorher + 1);
  const nachher = a.ids();
  assert.equal(nachher[3], LIED(50), "der Wunsch steht noch an Stelle 4");
  assert.equal(a.p.wuensche[3].wunsch, true);
  assert.deepEqual([...nachher].sort(), [LIED(1), LIED(2), LIED(3), LIED(50), LIED(4), LIED(5)].sort());
  assert.notDeepEqual(nachher, [LIED(1), LIED(2), LIED(3), LIED(50), LIED(4), LIED(5)]);
  // das laufende Lied bleibt, wie es ist
  assert.equal(a.p.video.id, LIED(90));
});

test("Mischen nur als DJ und erst ab zwei eigenen Liedern", () => {
  const a = aufbau();
  assert.equal(a.tu(anna, { art: "video", url: LIED(90) }).ok, true);
  assert.equal(a.tu(anna, { art: "liste", url: LIED(1) }).ok, true);
  assert.equal(a.tu(ben, { art: "wunsch", url: LIED(50) }).ok, true);
  const eins = a.tu(anna, { art: "mischen" });
  assert.equal(eins.ok, false);
  assert.match(eins.error, /mindestens zwei/);
  assert.equal(a.tu(anna, { art: "liste", url: LIED(2) }).ok, true);
  const gast = a.tu(ben, { art: "mischen" });
  assert.equal(gast.ok, false);
  assert.match(gast.error, /DJ/);
  assert.equal(a.tu(anna, { art: "mischen" }).ok, true);
});
