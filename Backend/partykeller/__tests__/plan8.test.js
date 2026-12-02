// Partykeller, Ausbauplan Runde 8: „Dach auf“ — der DJ öffnet das Dach, die Tanzfläche hebt ab.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const party = require("../party");

const LIED_A = "K4DyBUG242c";
const LIED_B = "TW9d8vYrVFQ";

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let saat = 9;
  const zufall = () => {
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  const letzte = (id, ev = "pk:party") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  return { k, sent, letzte, code, jetzt: () => t, vor: (ms) => { t += ms; } };
}

test("Dach auf: nur der DJ, nur bei laufender Musik", () => {
  const { k, letzte } = aufbau();
  assert.equal(k.party("s2", { art: "flug" }).ok, false, "Gäste öffnen das Dach nicht");
  k.party("s1", { art: "dj" });
  assert.equal(k.party("s1", { art: "flug" }).ok, false, "ohne Musik bleibt es zu");
  assert.equal(letzte("s2").flug, null);
  k.party("s1", { art: "regler", blende: 0 });
  k.party("s1", { art: "video", url: LIED_A });
  k.party("s1", { art: "pause" });
  assert.equal(k.party("s1", { art: "flug" }).ok, false, "in der Pause bleibt es zu");
  k.party("s1", { art: "pause" });
  assert.equal(k.party("s1", { art: "flug" }).ok, true);
});

test("Dach auf: alle bekommen die Startzeit und einen Hinweis", () => {
  const { k, sent, letzte, jetzt } = aufbau();
  k.party("s1", { art: "dj" });
  k.party("s1", { art: "regler", blende: 0 });
  k.party("s1", { art: "video", url: LIED_A });
  sent.length = 0;
  assert.equal(k.party("s1", { art: "flug" }).ok, true);
  for (const id of ["s1", "s2"]) assert.deepEqual(letzte(id).flug, { ab: jetzt(), runter: null, unten: false }, id);
  assert.ok(sent.some((m) => m.id === "s2" && typeof m.data?.text === "string" && m.data.text.includes("Dach")), "Hinweis an die Gäste");
});

test("Dach auf: nicht zweimal zugleich und nur einmal je Lied", () => {
  const { k, letzte, vor } = aufbau();
  k.party("s1", { art: "dj" });
  k.party("s1", { art: "regler", blende: 0 });
  k.party("s1", { art: "video", url: LIED_A });
  assert.equal(k.party("s1", { art: "flug" }).ok, true);
  const ab = letzte("s2").flug.ab;
  vor(10_000);
  assert.equal(k.party("s1", { art: "flug" }).ok, false, "läuft noch");
  // ein neues Lied mitten im Flug: der Flug läuft weiter, ein zweiter beginnt erst danach
  k.party("s1", { art: "video", url: LIED_B });
  assert.equal(k.party("s1", { art: "flug" }).ok, false, "auch beim neuen Lied erst nach der Landung");
  assert.equal(letzte("s2").flug.ab, ab, "der laufende Flug bleibt");
  vor(party.FLUG_MS);
  assert.equal(k.party("s1", { art: "flug" }).ok, true, "neues Lied, Dach wieder zu: es geht");
  vor(party.FLUG_MS + 1000);
  assert.equal(k.party("s1", { art: "flug" }).ok, false, "dasselbe Lied: nicht noch einmal");
  assert.equal(letzte("s2").flugNr, letzte("s2").video.nr);
});

test("Dach auf: ein Lied, das von selbst beginnt (Playlist), darf wieder", () => {
  const { k, vor } = aufbau();
  k.party("s1", { art: "dj" });
  k.party("s1", { art: "regler", blende: 0 });
  k.party("s1", { art: "video", url: LIED_A });
  k.party("s1", { art: "liste", url: LIED_B });
  assert.equal(k.party("s1", { art: "flug" }).ok, true);
  vor(party.FLUG_MS + 5000);
  k.party("s1", { art: "weiter" });
  assert.equal(k.party("s1", { art: "flug" }).ok, true);
});

test("Landen: der DJ bestimmt, wann es hinuntergeht — erst wenn die Fläche oben ist, nur einmal", () => {
  const { k, letzte, jetzt, vor } = aufbau();
  k.party("s1", { art: "dj" });
  k.party("s1", { art: "regler", blende: 0 });
  assert.equal(k.party("s1", { art: "landen" }).ok, false, "ohne offenes Dach nichts zu landen");
  k.party("s1", { art: "video", url: LIED_A });
  assert.equal(k.party("s1", { art: "flug" }).ok, true);
  vor(5000);
  assert.equal(k.party("s1", { art: "landen" }).ok, false, "mitten im Steigen noch nicht");
  vor(party.FLUG_AUF_MS);
  assert.equal(k.party("s2", { art: "landen" }).ok, false, "Gäste landen nicht");
  assert.equal(k.party("s1", { art: "landen" }).ok, true);
  assert.equal(letzte("s2").flug.runter, jetzt());
  assert.equal(k.party("s1", { art: "landen" }).ok, false, "nicht zweimal");
  vor(party.FLUG_ENDE_MS - 1000);
  assert.equal(k.party("s1", { art: "flug" }).ok, false, "solange das Dach noch schließt, kein neuer Flug");
});

test("Landen: nach dem Landen ist beim nächsten Lied gleich wieder ein Flug möglich; ohne Landen erst nach der Höchstdauer", () => {
  const { k, vor } = aufbau();
  k.party("s1", { art: "dj" });
  k.party("s1", { art: "regler", blende: 0 });
  k.party("s1", { art: "video", url: LIED_A });
  k.party("s1", { art: "flug" });
  vor(party.FLUG_AUF_MS + 2000);
  k.party("s1", { art: "landen" });
  vor(party.FLUG_ENDE_MS + 100);
  k.party("s1", { art: "video", url: LIED_B });
  assert.equal(k.party("s1", { art: "flug" }).ok, true, "gelandet und Dach zu: es geht wieder");
  vor(party.FLUG_MAX_MS - 1000);
  assert.equal(k.party("s1", { art: "landen" }).ok, true, "kurz vor der Höchstdauer kann der DJ noch selbst landen");
});

test("Feuerwerk-Salve: ein Effekt wie die anderen, an alle im Saal", () => {
  const { k, sent, vor } = aufbau();
  k.party("s1", { art: "dj" });
  vor(1000);
  sent.length = 0;
  assert.equal(k.party("s1", { art: "effekt", effekt: "salve" }).ok, true);
  assert.deepEqual(sent.filter((m) => m.ev === "pk:partyfx").map((m) => m.data.art), ["salve", "salve"]);
});

test("Gogo-Käfige fliegen mit: in der Luft kommt niemand heraus oder hinein, nach dem Landen wieder", () => {
  const A = require("../aussen");
  const P = require("../party");
  const { k, vor } = aufbau();
  const [rechts, links] = A.KAEFIGE;
  k.party("s1", { art: "dj" });
  k.party("s1", { art: "regler", blende: 0 });
  k.party("s1", { art: "video", url: LIED_A });
  k.ort("s2", { x: rechts.x - 1.5, z: rechts.z + 1.5, r: 0 });
  assert.equal(k.stange("s2", { an: true, nr: 3 }).ok, true);
  assert.equal(k.party("s1", { art: "flug" }).ok, true);
  vor(3000);
  assert.equal(k.stange("s2", { an: false }).ok, true, "solange das Dach erst aufgeht, kann man noch heraus");
  assert.equal(k.stange("s2", { an: true, nr: 3 }).ok, true, "und wieder hinein");
  vor(6000);
  assert.equal(k.stange("s2", { an: false }).ok, false, "abgehoben: zu");
  k.ort("s1", { x: links.x + 1.5, z: links.z + 1.5, r: 0 });
  vor(10000);
  assert.equal(k.stange("s2", { an: false }).ok, false, "oben: zu");
  assert.equal(k.party("s1", { art: "landen" }).ok, true);
  vor(P.FLUG_ENDE_MS - 500);
  assert.equal(k.stange("s2", { an: false }).ok, false, "bis das Dach wieder zu ist");
  vor(1000);
  assert.equal(k.stange("s2", { an: false }).ok, true);
});

test("Gogo-Käfige: Auch bei der Abfahrt fahren sie mit — unterwegs kommt niemand heraus", () => {
  const A = require("../aussen");
  const K2 = require("../keller");
  let t = 1_000_000;
  const k = K2.createKeller({ send: () => {}, now: () => t, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" }, { admin: true });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  const [rechts] = A.KAEFIGE;
  k.ort("s2", { x: rechts.x - 1.5, z: rechts.z + 1.5, r: 0 });
  assert.equal(k.stange("s2", { an: true, nr: 3 }).ok, true);
  assert.equal(k.event("s1", { art: "abfahrt" }).ok, true);
  t += 3000;
  assert.equal(k.stange("s2", { an: false }).ok, true, "bevor es losgeht, kann man noch heraus");
  assert.equal(k.stange("s2", { an: true, nr: 3 }).ok, true);
  t += 17000;
  assert.equal(k.stange("s2", { an: false }).ok, false, "unten im Keller: zu");
});
