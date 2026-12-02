// Runde 26 (25.11.2026): Karaoke-Kabinen im Untergeschoss (Ebene 4, per Aufzug) — Flächen, ein eigenes Lied je Kabine.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const aussen = require("../aussen");

function aufbau() {
  let t = 1_700_000_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  return { k, sent, letzte, vor: (ms) => { t += ms; }, jetzt: () => t };
}
const IN_0 = { x: 16.0, z: 6.0, r: 0, e: 4 };
const IN_1 = { x: 10.2, z: 6.0, r: 0, e: 4 };
const LINK = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

test("Untergeschoss: für alle erlaubt; Flur, Kabinen und Durchgänge sind begehbar, die Wände nicht", () => {
  assert.equal(aussen.ebeneErlaubt(4, false), 4);
  assert.deepEqual(aussen.aufEbene(4, IN_0.x, IN_0.z), { x: IN_0.x, z: IN_0.z });
  assert.deepEqual(aussen.aufEbene(4, 17.4, 12.3), { x: 17.4, z: 12.3 }, "vor dem Aufzug im Flur");
  assert.deepEqual(aussen.aufEbene(4, 16.05, 9.9), { x: 16.05, z: 9.9 }, "im Durchgang");
  assert.deepEqual(aussen.aufEbene(4, 14.2, 4.0), { x: 14.2, z: 4.0 }, "hinten in der größeren Kabine");
  assert.notDeepEqual(aussen.aufEbene(4, 13.1, 6.0), { x: 13.1, z: 6.0 }, "in der Wand zwischen den Kabinen");
  assert.notDeepEqual(aussen.aufEbene(4, 14.6, 9.9), { x: 14.6, z: 9.9 }, "in der Wand neben der Tür");
  assert.notDeepEqual(aussen.aufEbene(4, 0, 0), { x: 0, z: 0 }, "nicht unter der Tanzfläche");
  assert.equal(aussen.kabineBei(IN_0.x, IN_0.z, 4), 0);
  assert.equal(aussen.kabineBei(IN_1.x, IN_1.z, 4), 1);
  assert.equal(aussen.kabineBei(17.4, 12.3, 4), -1, "im Flur");
  assert.equal(aussen.kabineBei(IN_0.x, IN_0.z, 0), -1, "dieselbe Stelle im Saal darüber ist keine Kabine");
});

test("Lied: nur wer in der Kabine steht, legt eins ein; jede Kabine hat ihr eigenes; alle erfahren es", () => {
  const { k, letzte, vor } = aufbau();
  assert.equal(k.kabine("s1", { art: "lied", link: LINK }).ok, false, "von der Straße aus nicht");
  k.ort("s1", { ...IN_0, e: 0 });
  assert.equal(k.kabine("s1", { art: "lied", link: LINK }).ok, false, "im Saal über der Kabine auch nicht");
  k.ort("s1", IN_0);
  assert.equal(k.kabine("s1", { art: "lied", link: "https://example.com/x" }).ok, false, "kein YouTube-Link");
  assert.equal(k.kabine("s1", { art: "lied", link: LINK }).ok, true);
  const m = letzte("s2", "pk:kabine");
  assert.equal(m.k, 0);
  assert.equal(m.video.id, "dQw4w9WgXcQ");
  assert.equal(m.video.von, "Anna");
  assert.ok(m.video.startAt > m.serverNow, "mit Vorlauf zum Laden");
  assert.equal(k.kabine("s1", { art: "lied", link: LINK }).ok, false, "nicht im Dauerfeuer");
  // die andere Kabine
  k.ort("s2", IN_1);
  vor(3000);
  assert.equal(k.kabine("s2", { art: "lied", link: "youtu.be/aaaaaaaaaaa" }).ok, true);
  k.profil("s1", {});
  const stand = letzte("s1").kabinen;
  assert.equal(stand[0].id, "dQw4w9WgXcQ");
  assert.equal(stand[1].id, "aaaaaaaaaaa");
  assert.notEqual(stand[0].nr, stand[1].nr);
  assert.equal(letzte("s1").leute[0].ort.e, 4, "die Ebene steht an der Stelle");
});

test("Titel, Ende, Stopp: gelten nur für das laufende Lied der eigenen Kabine", () => {
  const { k, letzte, vor } = aufbau();
  k.ort("s1", IN_0);
  k.ort("s2", IN_1);
  k.kabine("s1", { art: "lied", link: LINK });
  const nr = letzte("s1", "pk:kabine").video.nr;
  k.kabine("s2", { art: "titel", nr, titel: "falsche Kabine" });
  assert.equal(letzte("s1", "pk:kabine").video.titel, "");
  k.kabine("s1", { art: "titel", nr, titel: "  Never Gonna\u0007 Give You Up (Karaoke)  " });
  assert.equal(letzte("s2", "pk:kabine").video.titel, "Never Gonna  Give You Up (Karaoke)");
  k.kabine("s1", { art: "titel", nr, titel: "zweiter Versuch" });
  assert.equal(letzte("s2", "pk:kabine").video.titel, "Never Gonna  Give You Up (Karaoke)", "der erste Titel bleibt");
  // „zu Ende“ gleich nach dem Start glaubt der Server nicht
  k.kabine("s1", { art: "ende", nr });
  assert.ok(letzte("s2", "pk:kabine").video);
  vor(30000);
  k.kabine("s1", { art: "ende", nr: nr + 5 });
  assert.ok(letzte("s2", "pk:kabine").video, "falsche Nummer");
  k.kabine("s1", { art: "ende", nr });
  assert.equal(letzte("s2", "pk:kabine").video, null);
  // Stopp
  vor(3000);
  k.kabine("s1", { art: "lied", link: LINK });
  k.kabine("s2", { art: "stopp" });
  assert.ok(letzte("s1", "pk:kabine").video, "Ben steht in der anderen Kabine");
  k.kabine("s1", { art: "stopp" });
  assert.equal(letzte("s2", "pk:kabine").video, null);
});
