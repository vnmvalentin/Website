// Runde 17 (25.11.2026): Pass vom Betreiber und die großen Events (Abfahrt nach unten, Lichtgewitter, Überladung).
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createKeller, GEWITTER_MS, UEBERLADUNG_MS } = require("../keller");
const party = require("../party");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let saat = 5;
  const zufall = () => {
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  const k = createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Chef", token: "token-3-abcdef" }, { admin: true });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const idVon = (name) => letzte("s1").leute.find((p) => p.name === name).id;
  return { k, sent, letzte, idVon, code, vor: (ms) => { t += ms; }, jetzt: () => t };
}

test("Events: ohne Pass geht nichts — auch nicht für Gastgeber oder DJ", () => {
  const { k, sent } = aufbau();
  k.party("s1", { art: "dj" });
  for (const art of ["abfahrt", "gewitter", "ueberladung", "auftauchen"]) {
    assert.equal(k.event("s1", { art }).ok, false, art);
    assert.equal(k.event("s2", { art }).ok, false, art);
  }
  assert.equal(sent.some((m) => m.ev === "pk:partyfx"), false);
});

test("Pass: nur der Betreiber vergibt ihn; mit Pass gehen die Events, ohne wieder nicht", () => {
  const { k, letzte, idVon } = aufbau();
  assert.equal(k.admin("s1", { art: "pass", person: idVon("Ben") }).ok, false);
  assert.equal(k.admin("s3", { art: "pass", person: idVon("Ben") }).pass, true);
  assert.equal(letzte("s2").pass, true);
  assert.equal(letzte("s1").leute.find((p) => p.name === "Ben").pass, true);
  assert.equal(k.event("s2", { art: "gewitter" }).ok, true);
  assert.equal(letzte("s1", "pk:partyfx").art, "gewitter");
  assert.equal(k.admin("s3", { art: "pass", person: idVon("Ben") }).pass, false);
  assert.equal(k.event("s2", { art: "ueberladung" }).ok, false);
});

test("Abfahrt: ohne Musik, Zeitleiste wie beim Dach, nur nach unten; hinauf erst, wenn die Fläche unten ist", () => {
  const { k, letzte, vor, jetzt } = aufbau();
  assert.equal(k.event("s3", { art: "auftauchen" }).ok, false, "nichts läuft");
  assert.equal(k.event("s3", { art: "abfahrt" }).ok, true);
  const f = letzte("s1", "pk:party").flug;
  assert.deepEqual(f, { ab: jetzt(), runter: null, unten: true });
  assert.equal(k.event("s3", { art: "abfahrt" }).ok, false, "läuft schon");
  vor(5000);
  assert.equal(k.event("s3", { art: "auftauchen" }).ok, false, "noch nicht unten");
  vor(party.FLUG_AUF_MS);
  assert.equal(k.event("s3", { art: "auftauchen" }).ok, true);
  assert.equal(letzte("s1", "pk:party").flug.runter, jetzt());
  // danach, wenn alles wieder oben ist, geht es von vorn
  vor(party.FLUG_ENDE_MS + 1);
  assert.equal(k.event("s3", { art: "abfahrt" }).ok, true);
});

test("Abfahrt und „Dach auf“ schließen einander aus; unten springt man leicht", () => {
  const { k, letzte, vor } = aufbau();
  k.party("s1", { art: "dj" });
  k.party("s1", { art: "video", url: "https://youtu.be/K4DyBUG242c" });
  k.event("s3", { art: "abfahrt" });
  assert.equal(k.party("s1", { art: "flug" }).ok, false, "während der Abfahrt kein Dach");
  vor(party.FLUG_AUF_MS + 500);
  k.sprung("s2", { leicht: true });
  assert.equal(letzte("s1", "pk:sprung").leicht, true);
  // der DJ kann sie auch zurückholen (sein Knopf „landen“)
  assert.equal(k.party("s1", { art: "landen" }).ok, true);
  assert.equal(letzte("s1", "pk:party").flug.unten, true);
});

test("Druckwelle: nur, solange die Tanzfläche unten ist; an alle; mit Pause", () => {
  const K = require("../keller");
  const { k, sent, vor } = aufbau();
  assert.equal(k.event("s3", { art: "druckwelle" }).ok, false, "oben im Saal gibt es keinen Kern");
  assert.equal(k.event("s3", { art: "abfahrt" }).ok, true);
  vor(3000);
  assert.equal(k.event("s3", { art: "druckwelle" }).ok, false, "noch auf der Fahrt");
  vor(party.FLUG_AUF_MS);
  sent.length = 0;
  assert.equal(k.event("s3", { art: "druckwelle" }).ok, true);
  assert.equal(sent.filter((m) => m.ev === "pk:partyfx" && m.data.art === "druckwelle").length, 3);
  assert.equal(k.event("s3", { art: "druckwelle" }).ok, false, "der Kern lädt");
  vor(K.DRUCKWELLE_MS + 1);
  assert.equal(k.event("s3", { art: "druckwelle" }).ok, true);
});

test("Flieger: an alle mit derselben Seite, mit Pause dazwischen; nur mit Recht auf Events", () => {
  const { k, sent, letzte, vor } = aufbau();
  sent.length = 0;
  assert.equal(k.event("s3", { art: "flieger" }).ok, true);
  const fx = sent.filter((m) => m.ev === "pk:partyfx");
  assert.equal(fx.length, 3, "alle drei im Saal");
  assert.ok(fx.every((m) => m.data.art === "flieger" && m.data.seite === fx[0].data.seite && Math.abs(m.data.seite) === 1));
  assert.equal(k.event("s3", { art: "flieger" }).ok, false, "gleich noch einmal geht nicht");
  vor(require("../keller").FLIEGER_MS + 1);
  assert.equal(k.event("s3", { art: "flieger" }).ok, true);
  assert.equal(letzte("s1", "pk:partyfx").art, "flieger");
});

test("Lichtgewitter und Überladung: an alle, mit Pause dazwischen; die Überladung trägt Startzeit und Schlaglänge", () => {
  const { k, sent, letzte, vor, jetzt } = aufbau();
  assert.equal(k.event("s3", { art: "gewitter" }).ok, true);
  assert.equal(sent.filter((m) => m.ev === "pk:partyfx").length, 3, "alle drei im Saal");
  assert.equal(k.event("s3", { art: "gewitter" }).ok, false);
  vor(GEWITTER_MS + 1);
  assert.equal(k.event("s3", { art: "gewitter" }).ok, true);
  assert.equal(k.event("s3", { art: "ueberladung" }).ok, true);
  const u = letzte("s2", "pk:partyfx");
  assert.equal(u.art, "ueberladung");
  assert.ok(u.um > jetzt() && u.um < jetzt() + 2000);
  assert.equal(u.schlagMs, 400, "150 Schläge je Minute");
  assert.equal(k.event("s3", { art: "ueberladung" }).ok, false);
  vor(UEBERLADUNG_MS + 1);
  assert.equal(k.event("s3", { art: "ueberladung" }).ok, true);
  assert.equal(k.event("s3", { art: "quatsch" }).ok, false);
});

test("Zwei Stangen: rechts und gespiegelt links, an jeder eine Person; herunter stellt neben die eigene", () => {
  const { STANGE } = require("../keller");
  const { k, letzte, idVon } = aufbau();
  const wer = (name) => letzte("s1").leute.find((p) => p.id === idVon(name));
  k.ort("s1", { x: STANGE.x - 2, z: STANGE.z, r: 0 });
  k.ort("s2", { x: -STANGE.x + 2, z: STANGE.z, r: 0 });
  k.ort("s3", { x: -STANGE.x + 1, z: STANGE.z + 1, r: 0 });
  assert.equal(k.stange("s1", { an: true, nr: 1 }).ok, true);
  assert.equal(k.stange("s2", { an: true }).ok, true, "ohne Nummer: die Stange auf der eigenen Seite");
  assert.deepEqual([wer("Anna").stange, wer("Ben").stange, wer("Ben").ort.x], [1, 2, -STANGE.x]);
  assert.equal(k.stange("s3", { an: true, nr: 2 }).ok, false, "die linke ist besetzt");
  assert.equal(k.stange("s3", { an: true, nr: 1 }).ok, false, "die rechte ist zu weit weg und besetzt");
  assert.equal(k.stange("s2", { an: false }).ok, true);
  assert.deepEqual([wer("Ben").stange, wer("Ben").ort.x], [false, -STANGE.x]);
  assert.equal(k.stange("s3", { an: true, nr: 2 }).ok, true);
});

test("Musikwünsche: der DJ kann sie sperren oder je Gast begrenzen — gezählt wird, was noch in der Liste steht", () => {
  const { k, letzte, vor } = aufbau();
  const lied = (n) => `https://youtu.be/AAAAAAAAAA${n}`;
  k.party("s1", { art: "dj" });
  assert.deepEqual([letzte("s1", "pk:party").wunschAn, letzte("s1", "pk:party").wunschJe], [true, 0]);
  assert.equal(k.party("s2", { art: "regler", wunschAn: false }).ok, false, "nur der DJ stellt das ein");
  // begrenzen auf einen offenen Wunsch je Gast
  assert.equal(k.party("s1", { art: "regler", wunschJe: 1 }).ok, true);
  assert.equal(k.party("s2", { art: "wunsch", url: lied(1) }).ok, true);
  vor(3100); // zwischen zwei Wünschen derselben Person liegen mindestens drei Sekunden
  const r = k.party("s2", { art: "wunsch", url: lied(2) });
  assert.equal(r.ok, false);
  assert.match(r.error, /schon einen Wunsch/);
  assert.equal(k.party("s3", { art: "wunsch", url: lied(3) }).ok, true, "die Grenze gilt je Gast");
  // ist der Wunsch gespielt oder entfernt, ist der Platz wieder frei
  const i = letzte("s1", "pk:party").wuensche.findIndex((w) => w.von === "Ben");
  assert.equal(k.party("s1", { art: "wunschWeg", i }).ok, true);
  vor(3100);
  assert.equal(k.party("s2", { art: "wunsch", url: lied(2) }).ok, true);
  // sperren: niemand kann wünschen, der DJ legt weiter Lieder in die Playlist
  assert.equal(k.party("s1", { art: "regler", wunschAn: false }).ok, true);
  assert.equal(letzte("s2", "pk:party").wunschAn, false);
  assert.match(k.party("s3", { art: "wunsch", url: lied(4) }).error, /keine Musikwünsche/);
  assert.equal(k.party("s1", { art: "liste", url: lied(5) }).ok, true);
  // Unsinn wird in die Grenzen geholt
  k.party("s1", { art: "regler", wunschJe: 99 });
  assert.equal(letzte("s1", "pk:party").wunschJe, require("../party").WUNSCH_JE_MAX);
});
