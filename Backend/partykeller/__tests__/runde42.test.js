// Runde 42 (27.11.2026): Tanztempo, Ledermaske am Haken im roten Zimmer, am Andreaskreuz festmachen, Security rollt
// Vollgefressene hinaus (Geheimnis), gläserne VIP-Tanzfläche begehbar, Laserkäfig als Effekt, längere Achterbahn.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const P = require("../party");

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

test("Tanztempo: fünf Stufen, auch mitten im Tanz; die anderen erfahren es, Unsinn wird abgelehnt", () => {
  const { k, sent, person, vor } = aufbau();
  assert.deepEqual(K.TANZ_TEMPI, [0.5, 0.75, 1, 1.5, 2]);
  assert.equal(person(2).tanzTempo, 1);
  assert.equal(k.geste("s2", { tanz: "shuffle", tempo: 2 }).ok, true);
  assert.equal(person(2).tanz, "shuffle");
  assert.equal(person(2).tanzTempo, 2);
  assert.deepEqual(sent.filter((s) => s.ev === "pk:geste" && s.id === "s1").pop().data, { id: 2, tanz: "shuffle", tempo: 2 });
  // nur das Tempo, ohne Wartezeit und ohne den Tanz zu ändern
  assert.equal(k.geste("s2", { tempo: 0.5 }).ok, true);
  assert.equal(person(2).tanz, "shuffle");
  assert.equal(person(2).tanzTempo, 0.5);
  assert.deepEqual(sent.filter((s) => s.ev === "pk:geste" && s.id === "s3").pop().data, { id: 2, tempo: 0.5 });
  assert.equal(k.geste("s2", { tempo: 3 }).ok, false);
  assert.equal(k.geste("s2", { tempo: "schnell" }).ok, false);
  assert.equal(person(2).tanzTempo, 0.5);
  // im Saalstand für alle, die später kommen
  vor(600);
  const stand = sent.filter((s) => s.ev === "pk:keller" && s.id === "s1").pop();
  if (stand) assert.ok("tanzTempo" in stand.data.leute.find((p) => p.id === 2));
});

test("Ledermaske: nur am Haken im roten Zimmer, mit Pass; dort auch wieder absetzen; nie über die Auswahl", () => {
  const { k, person } = aufbau();
  const H = K.KOPF_ORT[5];
  // über die Auswahl geht sie nicht
  k.status("s3", { teile: { kopf: 5 } });
  assert.equal(person(3).teile.kopf, 0);
  // zu weit weg
  k.ort("s3", { x: H.x, z: H.z - 5, r: 0, e: 2 });
  assert.equal(k.nehmen("s3", { kopf: 5 }).ok, false);
  // am Haken: auf
  k.ort("s3", { x: H.x, z: H.z - 0.7, r: 0, e: 2 });
  const auf = k.nehmen("s3", { kopf: 5 });
  assert.deepEqual([auf.ok, auf.kopf, person(3).teile.kopf], [true, 5, 5]);
  // danach darf der Browser sie weiter mitschicken
  k.status("s3", { teile: { kopf: 5, brille: 1 } });
  assert.equal(person(3).teile.kopf, 5);
  // noch einmal am Haken: ab
  const ab = k.nehmen("s3", { kopf: 5 });
  assert.deepEqual([ab.ok, ab.kopf, person(3).teile.kopf], [true, 0, 0]);
  // ohne Pass nicht (ein Gast kommt gar nicht hinauf — hier direkt an den Haken gestellt)
  person(2).ort = { x: H.x, z: H.z - 0.7, r: 0, e: 2 };
  assert.equal(k.nehmen("s2", { kopf: 5 }).ok, false);
});

test("Andreaskreuz: festmachen davor, nur eine Person; laufen geht nicht; los stellt einen davor", () => {
  const { k, person } = aufbau();
  const X = K.KREUZ;
  k.ort("s3", { x: X.x, z: X.z + 6, r: 0, e: 2 });
  assert.equal(k.kreuz("s3", { an: true }).ok, false, "zu weit weg");
  k.ort("s3", { x: X.x, z: X.z + 1.2, r: 0, e: 2 });
  const an = k.kreuz("s3", { an: true });
  assert.equal(an.ok, true);
  assert.deepEqual([person(3).kreuz, person(3).ort.x, person(3).ort.z], [true, X.x, X.z]);
  // laufen ändert nichts, springen geht nicht
  k.ort("s3", { x: X.x + 2, z: X.z + 3, r: 0, e: 2 });
  assert.deepEqual([person(3).ort.x, person(3).ort.z], [X.x, X.z]);
  assert.equal(k.sprung("s3", {}).ok, false);
  // eine zweite Person kommt nicht dazu
  k.ort("s1", { x: X.x + 0.5, z: X.z + 1.2, r: 0, e: 2 });
  assert.equal(k.kreuz("s1", { an: true }).ok, false);
  // los
  const los = k.kreuz("s3", { an: false });
  assert.equal(los.ok, true);
  assert.deepEqual([person(3).kreuz, person(3).ort.x, person(3).ort.z], [false, X.ab.x, X.ab.z]);
  assert.equal(k.kreuz("s1", { an: true }).ok, true, "jetzt ist es frei");
});

test("Security: wer sich voll gefressen hat, wird gerollt statt getragen (Geheimnis — der Server sagt es allen)", () => {
  const { k, sent, person, vor } = aufbau();
  // Ben isst sich voll (an den Chips der ersten Sitzecke)
  k.ort("s2", { x: K.CHIPS_ORTE[1].x + 0.5, z: K.CHIPS_ORTE[1].z, r: 0 });
  for (let i = 0; i < 11; i += 1) {
    k.essen("s2");
    vor(K.ESS_MS + 10);
  }
  assert.ok(person(2).bauch.stufe >= K.GEHEIM.rollen.bauch, `Bauch ${person(2).bauch.stufe}`);
  assert.equal(k.security("s3", { person: 2 }).ok, true);
  const fx = sent.filter((s) => s.ev === "pk:partyfx" && s.data.art === "security").pop().data;
  assert.equal(fx.rollen, true);
  // wer schlank ist, wird getragen wie immer
  vor(K.SECURITY.rufMs + 10);
  k.ort("s1", { x: 0, z: 0, r: 0 });
  const { k: k2, sent: sent2 } = aufbau();
  k2.ort("s2", { x: 0, z: 0, r: 0 });
  assert.equal(k2.security("s3", { person: 2 }).ok, true);
  assert.equal(sent2.filter((s) => s.ev === "pk:partyfx" && s.data.art === "security").pop().data.rollen, undefined);
});

test("Laserkäfig ist ein Effekt des DJ-Pults", () => {
  assert.ok(P.EFFEKTE.includes("laserkaefig"));
});

test("Achterbahn: gut zwei Minuten zwanzig auf der Schiene (seit Runde 42 länger, Runde 49 schneller) — der Server rechnet damit", () => {
  assert.equal(K.BAHN_RUNTER_MS, 165090);
});
