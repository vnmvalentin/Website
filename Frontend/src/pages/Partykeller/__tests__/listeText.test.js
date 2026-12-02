// npm test -- Partykeller — Runde 61 (listeText.js): Was das Tablet sagt, wenn der DJ viele Lieder auf einmal in die
// Playlist legt. Anlass: „nimmt er manchmal Playlisten nicht, weil die zu groß sind?“ — jede Antwort nennt Zahlen und Grund.
import { test } from "node:test";
import assert from "node:assert/strict";
import { YOUTUBE_LISTE_MAX, leseFehlerText, vieleText } from "../listeText.js";

const viele = (v) => ({ neu: 0, von: 0, doppelt: 0, gesperrt: 0, uebrig: 0, max: 100, ...v });

test("Alles passt: schlichte Zahl, kein Fehler", () => {
  const t = vieleText({ ok: true, viele: viele({ neu: 41, von: 41 }) }, { gelesen: 41 });
  assert.equal(t.fehler, false);
  assert.equal(t.text, "41 Lieder übernommen.");
  assert.equal(vieleText({ ok: true, viele: viele({ neu: 1, von: 1 }) }).text, "1 Lied übernommen.");
});

test("Große Playlist: „100 von 200 Liedern“, mit Grund und dem Hinweis auf YouTubes Grenze", () => {
  const t = vieleText({ ok: true, viele: viele({ neu: 100, von: 200, uebrig: 100 }) }, { gelesen: YOUTUBE_LISTE_MAX });
  assert.equal(t.fehler, false);
  assert.match(t.text, /^100 von 200 Liedern übernommen — 100 passten nicht mehr hinein \(die Playlist fasst 100 Lieder\)\./);
  assert.match(t.text, /YouTube nennt von einer Playlist nur die ersten 200 Lieder\.$/);
  // zufällig: es wurde nur aus den ersten 200 gemischt — das steht da
  assert.match(vieleText({ ok: true, viele: viele({ neu: 100, von: 200, uebrig: 100 }) }, { gelesen: 200, zufall: true }).text, /zufällige Reihenfolge.*gemischt wurde aus diesen/);
});

test("Teilweise: Doppelte und Gesperrte werden einzeln genannt", () => {
  const t = vieleText({ ok: true, viele: viele({ neu: 7, von: 12, doppelt: 3, gesperrt: 2 }) }, { gelesen: 12 });
  assert.equal(t.text, "7 von 12 Liedern übernommen — 3 standen schon drin, 2 laufen nur direkt auf YouTube.");
  assert.match(vieleText({ ok: true, viele: viele({ neu: 1, von: 3, doppelt: 1, gesperrt: 1 }) }).text, /1 stand schon drin, 1 läuft nur direkt/);
});

test("Nichts übernommen: immer mit Grund, als Fehler", () => {
  const voll = vieleText({ ok: false, error: "x", viele: viele({ von: 50, uebrig: 50 }) }, { gelesen: 50 });
  assert.equal(voll.fehler, true);
  assert.match(voll.text, /Die Playlist ist voll \(100 Lieder\): nichts übernommen\. Nimm erst Lieder heraus/);
  const doppelt = vieleText({ ok: false, error: "x", viele: viele({ von: 5, doppelt: 5 }) });
  assert.equal(doppelt.text, "Nichts übernommen — 5 standen schon drin.");
  assert.equal(vieleText({ ok: false, viele: viele({}) }).text, "In der Liste war kein Lied.");
  // keine Antwort (Verbindung weg) und Ablehnung ohne Zahlen (z. B. „Das macht der DJ.“)
  assert.equal(vieleText(null).fehler, true);
  assert.deepEqual(vieleText({ ok: false, error: "Das macht der DJ." }), { text: "Das macht der DJ.", fehler: true });
});

test("Nicht lesbare Playlist: der Grund hängt an der Art der Kennung", () => {
  assert.match(leseFehlerText("WL"), /privat/);
  assert.match(leseFehlerText("LL"), /privat/);
  assert.match(leseFehlerText("RDdQw4w9WgXcQ"), /Mix/);
  assert.match(leseFehlerText("OLAK5uy_kFMjEDqyBx3Sx_CEVwsoZ1p-3EJZcZVhQ"), /Album/);
  assert.match(leseFehlerText("PLxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"), /öffentlich oder „nicht gelistet“/);
});
