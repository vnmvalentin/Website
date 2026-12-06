// Partykeller, Ausbauplan Runde 3: Party-Sachen am Blob (Sachen für die Hand, Kleidung, Spaßteile) und der Twerk.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let saat = 3;
  const zufall = () => {
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  return { k, sent, letzte, code, vor: (ms) => { t += ms; } };
}
const leer = Object.fromEntries(Object.keys(K.TEILE).map((p) => [p, 0]));

test("Party-Sachen: jeder Platz für sich geprüft, Unsinn wird 0, alle sehen es — auch wer später kommt", () => {
  const { k, sent, letzte, code } = aufbau();
  assert.deepEqual(letzte("s2").leute[0].teile, leer, "am Anfang trägt niemand etwas");
  sent.length = 0;
  k.status("s1", { teile: { ding: 2, brille: 1, kopf: 99, hals: -1, brust: "zwei", waesche: 1, fremd: 5 } });
  const s = letzte("s2", "pk:status");
  // (seit Runde 67 ist der Pimmel ein VIP-Stück — hier steht deshalb die Unterwäsche)
  assert.deepEqual(s.teile, { ...leer, ding: 2, brille: 1, waesche: 1 });
  assert.equal(sent.filter((m) => m.ev === "pk:status" && m.id === "s1").length, 0, "nicht an einen selbst");
  // dieselben Sachen noch einmal: nichts geht hinaus
  sent.length = 0;
  k.status("s1", { teile: { ding: 2, brille: 1, waesche: 1 } });
  assert.equal(sent.length, 0);
  // andere Felder der Statusmeldung lassen die Sachen in Ruhe
  k.status("s1", { stab: 3 });
  assert.equal(letzte("s2", "pk:status").teile.ding, 2);
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" });
  assert.deepEqual(letzte("s3").leute[0].teile, { ...leer, ding: 2, brille: 1, waesche: 1 });
  // jede Höchstzahl gilt (ohne VIP-Pass endet die Liste vor den VIP-Stücken — die prüft vip.test.js)
  for (const [platz, alle] of Object.entries(K.TEILE)) {
    if (platz === "chef") continue; // nur für den Betreiber der Seite — geprüft in runde15.test.js
    if (platz === "abzeichen") continue; // Abzeichen des Betreibers (Runde 74) — geprüft in runde74.test.js
    if (platz === "ganz") continue; // Ganzkörper-Skin des Betreibers (Runde 75) — geprüft in runde75.test.js
    if (platz === "schulter") continue; // nur, wer das Tier im Casino gekauft hat — geprüft in casino.test.js
    if (platz === "geschenk") continue; // nur, wem der Betreiber es geschenkt hat — geprüft in geschenke.test.js
    let max = K.TEILE_AB_VIP[platz] ? K.TEILE_AB_VIP[platz] - 1 : alle;
    // (die Kippe gibt es seit 27.11.2026 nur am Aschenbecher — runde33.test.js; die Sache davor ist die letzte freie)
    while (platz === "ding" && K.DING_ORT[max]) max -= 1;
    // (Stücke aus dem Laden hängen seit 29.11.2026 hinten an — die prüft laden.test.js)
    // (Treue-Stücke — Runde 60 — hängen ganz hinten: nur über die Monate mit VIP-Pass, geprüft in treue.test.js)
    while (K.TEILE_LADEN[platz]?.[max] || require("../treue").treueAb(platz, max)) max -= 1;
    k.status("s2", { teile: { [platz]: max } });
    assert.equal(letzte("s1", "pk:status").teile[platz], max, platz);
    k.status("s2", { teile: { [platz]: max + 1 } });
    assert.equal(letzte("s1", "pk:status").teile[platz], 0, `${platz}: eins zu viel`);
  }
});

test("Sache in der Hand benutzen: nur mit Sache, nicht im Dauerfeuer, alle sehen es — auch man selbst", () => {
  const { k, sent, vor } = aufbau();
  assert.equal(k.ding("s1").ok, false, "leere Hand");
  k.status("s1", { teile: { ding: 7 } });
  sent.length = 0;
  assert.equal(k.ding("s1").ok, true);
  assert.deepEqual(sent.filter((m) => m.ev === "pk:ding").map((m) => [m.id, m.data.id, m.data.ding]).sort(), [["s1", 1, 7], ["s2", 1, 7]]);
  assert.equal(k.ding("s1").still, true);
  vor(K.DING_MS);
  assert.equal(k.ding("s1").still, undefined);
});

test("Twerk steht im Tänze-Rad", () => {
  const { k, letzte, code } = aufbau();
  assert.equal(k.geste("s1", { tanz: "twerk" }).ok, true);
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" });
  assert.equal(letzte("s3").leute[0].tanz, "twerk");
});
