// Runde 33 (27.11.2026): Kippe, Peitsche und Handschellen nur an ihrem Ort; Bett, Fesseln und Peitschenhieb im roten
// Zimmer; Airhockey-Tisch näher am Eingang.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" }, { admin: true });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cleo", token: "token-3-abcdef" }, { vip: true });
  const person = (id) => k._rooms.get(code).leute.find((p) => p.id === id);
  return { k, sent, person, vor: (ms) => { t += ms; } };
}

const GESTELL = K.DING_ORT[12];
const amBett = { x: K.BETT.x + 1.5, z: K.BETT.z, r: -Math.PI / 2, e: 2 };

test("Kippe, Peitsche, Handschellen: nicht aus der Auswahl — nur an ihrem Ort genommen", () => {
  const { k, person } = aufbau();
  k.status("s1", { teile: { ding: 12 } });
  k.status("s2", { teile: { ding: 8 } });
  assert.equal(person(1).teile.ding, 0, "Peitsche ohne Gestell: Hand bleibt leer");
  assert.equal(person(2).teile.ding, 0, "Kippe ohne Aschenbecher: Hand bleibt leer");
  // andere Sachen gehen weiter über die Auswahl
  k.status("s2", { teile: { ding: 2 } });
  assert.equal(person(2).teile.ding, 2);
  // Aschenbecher: zu weit weg, dann davor
  k.ort("s2", { x: 0, z: 0, r: 0 });
  assert.equal(k.nehmen("s2", { ding: 8 }).ok, false);
  k.ort("s2", { x: K.DING_ORT[8].x + 1, z: K.DING_ORT[8].z, r: 0 });
  assert.equal(k.nehmen("s2", { ding: 8 }).ok, true);
  assert.equal(person(2).teile.ding, 8);
  // danach darf der Browser sie weiter mitschicken
  k.status("s2", { teile: { ding: 8, brille: 1 } });
  assert.equal(person(2).teile.ding, 8);
  // Gestell im roten Zimmer: nur oben und mit VIP-Pass
  k.ort("s1", { x: GESTELL.x, z: GESTELL.z - 0.3, r: 0, e: 2 });
  assert.equal(k.nehmen("s1", { ding: 12 }).ok, true, "der Betreiber darf");
  assert.equal(person(1).teile.ding, 12);
  assert.equal(k.nehmen("s1", { ding: 13 }).ok, true, "tauschen gegen die Handschellen");
  assert.equal(person(1).teile.ding, 13);
  assert.equal(k.nehmen("s1", { ding: 5 }).ok, false, "Seifenblasen gibt es dort nicht");
});

test("Bett: nur im roten Zimmer, nur eine Person; liegend bleibt man am Platz; Aufstehen stellt einen davor", () => {
  const { k, person } = aufbau();
  assert.equal(k.bett("s1", { an: true }).ok, false, "unten im Saal");
  k.ort("s1", { ...amBett });
  const r = k.bett("s1", { an: true });
  assert.equal(r.ok, true);
  assert.deepEqual([person(1).bett, person(1).ort.x, person(1).ort.z], [true, K.BETT.x, K.BETT.z]);
  k.ort("s1", { x: -21, z: -7, r: 0, e: 2 });
  assert.equal(person(1).ort.x, K.BETT.x, "wer liegt, läuft nicht weg");
  k.ort("s3", { ...amBett });
  assert.equal(k.bett("s3", { an: true }).error, "Auf dem Bett liegt schon jemand.");
  assert.equal(k.zuzweit("s1", { person: 3, art: "umarmen" }).ok, false, "liegend keine Gesten im Stehen");
  const ab = k.bett("s1", { an: false });
  assert.equal(ab.ok, true);
  assert.deepEqual([person(1).bett, person(1).ort.x, person(1).ort.z, person(1).ort.e], [false, K.BETT.ab.x, K.BETT.ab.z, 2]);
});

test("Fesseln: nur mit Handschellen und mit Zustimmung; gefesselt kein Aufstehen; losrütteln, losmachen oder Zeit um", () => {
  const { k, sent, person, vor } = aufbau();
  k.ort("s1", { ...amBett });
  k.bett("s1", { an: true });
  k.ort("s3", { x: GESTELL.x, z: GESTELL.z - 0.3, r: 0, e: 2 });
  assert.equal(k.fesseln("s3", { art: "fragen", person: 1 }).ok, false, "ohne Handschellen");
  assert.equal(k.nehmen("s3", { ding: 13 }).ok, true);
  assert.equal(k.fesseln("s3", { art: "fragen", person: 1 }).error, "Geh ans Bett.");
  k.ort("s3", { ...amBett });
  sent.length = 0;
  assert.equal(k.fesseln("s3", { art: "fragen", person: 1 }).fragt, true);
  const frage = sent.find((m) => m.ev === "pk:frage");
  assert.deepEqual([frage.id, frage.data.art, frage.data.von], ["s1", "fesseln", 3]);
  assert.equal(k.zuzweit("s1", { ja: true, person: 3 }).ok, false, "eine Fessel-Frage ist keine Umarmung");
  assert.equal(k.fesseln("s1", { art: "ja", person: 3 }).ok, true);
  assert.equal(person(1).fessel.von, 3);
  assert.ok(sent.some((m) => m.ev === "pk:partyfx" && m.data.art === "fessel" && m.data.id === 1 && !m.data.los));
  assert.equal(k.bett("s1", { an: false }).gefesselt, true, "gefesselt kommt man nicht hoch");
  // losrütteln: zu schnell zählt nicht
  let r = null;
  for (let i = 0; i < K.RUETTELN - 1; i += 1) {
    r = k.fesseln("s1", { art: "ruetteln" });
    assert.equal(k.fesseln("s1", { art: "ruetteln" }).still, true);
    vor(K.RUETTEL_MS + 1);
  }
  assert.equal(r.rest, 1);
  assert.equal(k.fesseln("s1", { art: "ruetteln" }).los, true);
  assert.equal(person(1).fessel, null);
  assert.equal(k.bett("s1", { an: false }).ok, true);
  // noch einmal: diesmal macht Cleo los — Ben hat keinen Schlüssel
  k.ort("s1", { ...amBett, x: amBett.x + 0.3 });
  k.bett("s1", { an: true });
  vor(K.ZWEI_MS + 1);
  k.fesseln("s3", { art: "fragen", person: 1 });
  k.fesseln("s1", { art: "ja", person: 3 });
  assert.equal(k.fesseln("s2", { art: "los", person: 1 }).ok, false);
  assert.equal(k.fesseln("s3", { art: "los", person: 1 }).ok, true);
  assert.equal(person(1).fessel, null);
  // und noch einmal: die Zeit läuft ab
  vor(K.ZWEI_MS + 1);
  k.fesseln("s3", { art: "fragen", person: 1 });
  k.fesseln("s1", { art: "ja", person: 3 });
  vor(K.FESSEL_MS + 1);
  assert.equal(k.bett("s1", { an: false }).ok, true);
});

test("Peitsche: F trifft den Nächsten vor einem (nicht hinter einem), öfter als die anderen Sachen", () => {
  const { k, sent, vor } = aufbau();
  k.ort("s1", { x: GESTELL.x, z: GESTELL.z - 0.3, r: Math.PI, e: 2 });
  k.nehmen("s1", { ding: 12 });
  // Cleo steht 1,5 m vor Anna (Blick nach −z), Ben unten im Saal
  k.ort("s3", { x: GESTELL.x, z: GESTELL.z - 1.8, r: 0, e: 2 });
  sent.length = 0;
  k.ding("s1");
  assert.equal(sent.find((m) => m.ev === "pk:ding").data.an, 3);
  vor(K.PEITSCHE.ms + 1);
  k.ort("s1", { x: GESTELL.x, z: GESTELL.z - 0.3, r: 0, e: 2 }); // umgedreht: Cleo steht jetzt hinter ihr
  sent.length = 0;
  k.ding("s1");
  assert.equal(sent.find((m) => m.ev === "pk:ding").data.an, undefined);
  assert.ok(K.PEITSCHE.ms < K.DING_MS);
});

test("Automaten: die Pause gilt je Automat — an allen dreien zugleich ziehen geht", () => {
  const { k, sent } = aufbau();
  const ort = K.AUTOMAT.orte[1];
  k.ort("s1", { x: ort.x + 1.5, z: ort.z, r: 0, e: 2 });
  sent.length = 0;
  for (const nr of [0, 1, 2]) assert.equal(k.automat("s1", { nr }).still, undefined, `Automat ${nr}`);
  assert.equal(sent.filter((m) => m.ev === "pk:automat" && m.id === "s1").length, 3);
  assert.equal(k.automat("s1", { nr: 1 }).still, true, "derselbe Automat gleich noch einmal: nichts");
});

test("Razzia: nur der Betreiber, alle bekommen die Startzeit, nicht doppelt", () => {
  const { k, sent, vor } = aufbau();
  assert.equal(k.event("s3", { art: "razzia" }).ok, false, "VIP reicht nicht");
  sent.length = 0;
  assert.equal(k.event("s1", { art: "razzia" }).ok, true);
  assert.equal(sent.filter((m) => m.ev === "pk:partyfx" && m.data.art === "razzia").length, 3);
  assert.equal(k.event("s1", { art: "razzia" }).ok, false, "läuft noch");
  vor(K.RAZZIA_MS + 1);
  assert.equal(k.event("s1", { art: "razzia" }).ok, true);
});

test("Razzia: laufende Musik hält an (wie Pause); ohne Musik passiert damit nichts", () => {
  const { k, vor } = aufbau();
  assert.equal(k.party("s1", { art: "dj" }).ok, true);
  assert.equal(k.party("s1", { art: "video", url: "K4DyBUG242c", titel: "Testlied" }).ok, true);
  const room = k._rooms.values().next().value;
  vor(5000);
  assert.equal(room.party.video.pauseBei, null);
  assert.equal(k.event("s1", { art: "razzia" }).ok, true);
  assert.equal(room.party.video.pauseBei, 5, "angehalten an der Stelle, an der das Lied war");
  assert.ok(K.RAZZIA_MUSIK_MS > 10000 && K.RAZZIA_MUSIK_MS < K.RAZZIA_MS);
});

test("Security: mit VIP-Pass auf jemanden im Saal; nicht auf den Betreiber, nicht draußen, nicht im Dauerfeuer", () => {
  const { k, sent, vor } = aufbau();
  k.ort("s2", { x: 2, z: 3, r: 0 });
  assert.equal(k.security("s2", { person: 3 }).ok, false, "Ben hat keinen Pass");
  assert.equal(k.security("s3", { person: 1 }).ok, false, "nicht auf den Betreiber");
  sent.length = 0;
  assert.equal(k.security("s3", { person: 2 }).ok, true);
  const fx = sent.find((m) => m.ev === "pk:partyfx" && m.data.art === "security");
  assert.deepEqual([fx.data.an, fx.data.von, fx.data.ort], [2, 3, { x: 2, z: 3 }]);
  assert.equal(k.security("s3", { person: 2 }).ok, false, "gleich noch einmal: die Security hat zu tun");
  assert.equal(k.security("s1", { person: 2 }).error.includes("eben erst"), true, "Ben war eben erst dran");
  vor(K.SECURITY.ms + K.SECURITY.zielMs + 1);
  k.ort("s2", { x: -1, z: 17, r: 0 }); // draußen auf der Straße
  assert.equal(k.security("s1", { person: 2 }).ok, false, "nur im Saal");
});

test("Hinfallen: das Ausrutschen geht an die anderen, nicht im Dauerfeuer", () => {
  const { k, sent, vor } = aufbau();
  sent.length = 0;
  assert.equal(k.faellt("s2", { art: "rutsch", r: 1.2 }).ok, true);
  const an = sent.filter((m) => m.ev === "pk:partyfx" && m.data.art === "faellt");
  assert.deepEqual([an.length, an[0].data.id, an[0].data.r], [2, 2, 1.2]);
  assert.equal(an.some((m) => m.id === "s2"), false, "nicht an einen selbst");
  assert.equal(k.faellt("s2", { art: "rutsch" }).still, true);
  vor(K.FALL_MS + 1);
  assert.equal(k.faellt("s2", { art: "quatsch" }).ok, false);
});

test("Airhockey steht nahe beim Eingang (wie der Bierpong-Tisch, gespiegelt)", () => {
  assert.ok(Math.abs(K.HOCKEY.x) < 8 && K.HOCKEY.z > 8, JSON.stringify(K.HOCKEY));
  assert.ok(Math.abs(Math.abs(K.HOCKEY.x) - Math.abs(K.PONG.x)) < 1);
});
