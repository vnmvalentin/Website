// Partykeller: Klo — in die Schüssel statt auf den Boden, Gesicht waschen, Kritzelwand.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let fest = false;
  let saat = 9;
  const zufall = () => {
    if (fest) return 0;
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  fest = true;
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const insKlo = (s) => k.ort(s, { x: (K.KLO.x0 + K.KLO.x1) / 2, z: (K.KLO.z0 + K.KLO.z1) / 2, r: 0 });
  const betrinke = (s, mal) => {
    k.ort(s, { x: K.BAR_ZONE.x0 + 1, z: 0, r: 0 });
    for (let i = 0; i < mal; i += 1) {
      t += K.TRINK_MS;
      assert.equal(k.trinken(s, { art: "kurzer" }).ok, true);
      k.schluck(s);
    }
  };
  return { k, sent, letzte, insKlo, betrinke, vor: (ms) => { t += ms; } };
}

test("In die Schüssel: wer sich im Klo übergibt, hinterlässt keine Pfütze", () => {
  const { k, letzte, insKlo, betrinke, vor } = aufbau();
  betrinke("s1", 6);
  k.ort("s1", { x: 0, z: 0, r: 0 });
  assert.equal(k.uebergeben("s1", { klo: true }).ok, true);
  assert.ok(letzte("s2", "pk:kotzen").pfuetze, "mitten im Saal hilft die Angabe nicht");
  vor(K.KOTZ_PAUSE_MS + 1000);
  betrinke("s1", 1);
  insKlo("s1");
  assert.equal(k.uebergeben("s1", { klo: true }).ok, true);
  const d = letzte("s2", "pk:kotzen");
  assert.equal(d.pfuetze, null);
  assert.ok(d.rausch.stufe < 6, "nüchterner wird man trotzdem");
  k.profil("s2", {});
  assert.equal(letzte("s2").pfuetzen.length, 1, "nur die erste liegt im Saal");
});

test("Waschbecken: die Bemalung geht ab — aber nur im Klo", () => {
  const { k, sent, letzte, insKlo, betrinke, vor } = aufbau();
  betrinke("s1", 6);
  k.ort("s1", { x: K.SITZE[0].x + 1, z: K.SITZE[0].z, r: 0 });
  assert.equal(k.sitzen("s1", { platz: 0 }).ok, true);
  k.ort("s2", { x: K.SITZE[0].x + 1.5, z: K.SITZE[0].z, r: 0 });
  assert.equal(k.malen("s2", { person: 1 }).ok, true);
  assert.equal(letzte("s2", "pk:gemalt").gemalt.length, 1);
  assert.equal(k.waschen("s1").ok, false, "vom Sofa aus nicht");
  assert.equal(k.waschen("s2").ok, false, "Ben steht nicht im Klo");
  insKlo("s2");
  assert.equal(k.waschen("s2").sauber, true, "Ben hat nichts im Gesicht");
  // Anna schläft ihren Rausch aus, steht auf und geht sich waschen
  vor(3 * K.RAUSCH_MS);
  assert.equal(k.aufstehen("s1").ok, true);
  k.profil("s2", {});
  assert.equal(letzte("s2").leute.find((q) => q.id === 1).gemalt.length, 1, "die Bemalung bleibt bis dahin");
  insKlo("s1");
  sent.length = 0;
  assert.equal(k.waschen("s1").ok, true);
  assert.deepEqual(letzte("s2", "pk:gemalt"), { id: 1, gemalt: [], kuss: 0, von: 1 }); // Knutschflecken gehen mit ab (Runde 22)
});

test("Kritzelwand: Striche werden geprüft, an alle verteilt und bleiben für Spätere stehen", () => {
  const { k, sent, letzte, insKlo, vor } = aufbau();
  assert.equal(k.kritzeln("s1", { punkte: [[0.1, 0.1], [0.2, 0.2]], farbe: 1 }).ok, false, "außerhalb des Klos nicht");
  insKlo("s1");
  for (const unsinn of [null, [], [["a", 1]], [[0.1]], "strich"]) assert.equal(k.kritzeln("s1", { punkte: unsinn, farbe: 1 }).ok, false, JSON.stringify(unsinn));
  sent.length = 0;
  assert.equal(k.kritzeln("s1", { punkte: [[0.1, 0.1], [2, -1], [0.33333, 0.5]], farbe: 99 }).ok, true);
  assert.deepEqual(letzte("s2", "pk:kritzel").strich, { p: [[0.1, 0.1], [1, 0], [0.333, 0.5]], f: 0 }, "begrenzt, gerundet, unbekannte Farbe = erste");
  assert.equal(k.kritzeln("s1", { punkte: [[0.5, 0.5]], farbe: 2 }).still, true, "nicht im Dauerfeuer");
  vor(K.KRITZEL_MS);
  const lang = Array.from({ length: K.KRITZEL_PUNKTE + 40 }, (_, i) => [i / 200, 0.5]);
  assert.equal(k.kritzeln("s1", { punkte: lang, farbe: 2 }).ok, true);
  assert.equal(letzte("s2", "pk:kritzel").strich.p.length, K.KRITZEL_PUNKTE, "ein Strich hat eine Höchstlänge");
  k.profil("s2", {});
  assert.equal(letzte("s2").kritzel.length, 2, "im Saalstand für alle, die später kommen");
  for (let i = 0; i < K.KRITZEL_MAX + 5; i += 1) {
    vor(K.KRITZEL_MS);
    k.kritzeln("s1", { punkte: [[0.5, 0.5]], farbe: i % K.KRITZEL_FARBEN });
  }
  k.profil("s2", {});
  assert.equal(letzte("s2").kritzel.length, K.KRITZEL_MAX, "die ältesten fallen weg");
});
