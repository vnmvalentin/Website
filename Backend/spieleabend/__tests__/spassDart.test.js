// Spieleabend: Furzkissen (in jedem Raum) und Dart (nur in der Kneipe, dem Raum von Kniffel).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createZimmer, dartPunkte } = require("../zimmer");

function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

test("Dart: Punkte je Stelle der Scheibe (20 oben, Ringe, Mitte, daneben)", () => {
  assert.equal(dartPunkte(0, 0), 50, "Mitte");
  assert.equal(dartPunkte(0.07, 0), 25, "äußere Mitte");
  assert.equal(dartPunkte(0, 0.3), 20, "oben liegt die 20");
  assert.equal(dartPunkte(0, 0.47), 60, "dreifach");
  assert.equal(dartPunkte(0, 0.8), 40, "doppelt");
  assert.equal(dartPunkte(0, 0.9), 0, "daneben");
  assert.equal(dartPunkte(0.3, 0), 6, "rechts liegt die 6");
  assert.equal(dartPunkte(0, -0.3), 3, "unten liegt die 3");
  assert.equal(dartPunkte(-0.3, 0), 11, "links liegt die 11");
});

test("Zimmer: Furzkissen geht überall und an alle (auch an den, der drückt); Dart nur in der Kneipe, mit Ergebnis", () => {
  let jetzt = 1000;
  const gesendet = [];
  const z = createZimmer({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => jetzt, random: seeded(2) });
  const { code } = z.erstellen("s1", { name: "Ada", token: "token-ada-0001" });
  z.beitreten("s2", { code, name: "Bo", token: "token-bo-00001" });
  const gesten = (id) => gesendet.filter((m) => m.id === id && m.ev === "sa:geste").map((m) => m.d);
  assert.equal(z.geste("s1", { art: "furz" }).ok, true);
  assert.equal(gesten("s1").at(-1).art, "furz");
  assert.equal(gesten("s2").at(-1).art, "furz");
  assert.equal(z.geste("s1", { art: "furz" }).ok, false, "nicht im Dauerfeuer");
  jetzt += 2000;
  assert.equal(z.geste("s1", { art: "dart" }).ok, false, "im Wohnzimmer hängt keine Scheibe");
  assert.equal(z.spielWaehlen("s1", { spiel: "kniffel" }).ok, true);
  jetzt += 2000;
  assert.equal(z.geste("s2", { art: "dart" }).ok, true);
  const wurf = gesten("s1").at(-1);
  assert.equal(wurf.art, "dart");
  assert.equal(wurf.dart.punkte, dartPunkte(wurf.dart.x, wurf.dart.y));
  assert.ok(Math.hypot(wurf.dart.x, wurf.dart.y) <= 0.21, "ohne Zielpunkt landet er nah der Mitte");
  assert.deepEqual(gesten("s2").at(-1), wurf, "der Werfer sieht denselben Pfeil");
  // gezielt: der Pfeil landet in der Nähe des Zielpunkts
  jetzt += 2000;
  assert.equal(z.geste("s1", { art: "dart", dart: { x: 0, y: 0.6 } }).ok, true);
  const gezielt = gesten("s2").at(-1).dart;
  assert.ok(Math.hypot(gezielt.x, gezielt.y - 0.6) <= 0.21, "nah am Ziel");
  jetzt += 2000;
  assert.equal(z.geste("s1", { art: "dart", dart: { x: 99, y: "x" } }).ok, true, "Unsinn wird begrenzt");
  assert.ok(Math.abs(gesten("s2").at(-1).dart.x) <= 1.31);
  // Flur: kein Spieltisch, taucht nicht in der Spieleliste auf, starten geht dort nicht
  jetzt += 2000;
  assert.equal(z.spielWaehlen("s1", { spiel: "flur" }).ok, true);
  const stand = gesendet.filter((m) => m.id === "s1" && m.ev === "sa:zimmer").pop().d;
  assert.equal(stand.spiel, "flur");
  assert.deepEqual(stand.stuehle, []);
  assert.ok(!stand.spiele.some((s) => s.id === "flur"));
  assert.equal(z.start("s1").ok, false);
  const neu = z.erstellen("s3", { name: "Cy", token: "token-cy-00001", spiel: "flur" });
  assert.equal(z._rooms.get(neu.code).start, "flur", "ein neues Zimmer kann im Flur beginnen");
});

test("Zimmer: jeder geht für sich durchs Haus — jeder Raum hat seinen Tisch, zwei Partien laufen nebeneinander", () => {
  let jetzt = 1000;
  const gesendet = [];
  const z = createZimmer({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => jetzt, random: seeded(7) });
  const stand = (id) => gesendet.filter((m) => m.id === id && m.ev === "sa:zimmer").pop().d;
  const { code } = z.erstellen("s1", { name: "Ada", token: "token-ada-0001", spiel: "flur" });
  z.beitreten("s2", { code, name: "Bo", token: "token-bo-00001" });
  assert.equal(stand("s2").spiel, "flur", "alle kommen im Flur an");
  assert.equal(z.raum("s1", { raum: "schloss" }).ok, false, "unbekannter Raum");
  assert.equal(z.raum("s1", { raum: "vierGewinnt" }).ok, true);
  assert.equal(stand("s1").spiel, "vierGewinnt");
  assert.equal(stand("s2").spiel, "flur", "der andere bleibt, wo er ist");
  assert.deepEqual(stand("s1").leute.map((p) => p.name), ["Ada"], "man sieht nur, wer im selben Raum ist");
  assert.deepEqual(stand("s1").alle.map((p) => p.raum), ["vierGewinnt", "flur"], "die Liste im Menü kennt alle");
  assert.ok(stand("s1").katze, "die Katze wohnt im Wohnzimmer");
  assert.ok(stand("s2").katze, "… und ist von überall zu sehen");
  assert.deepEqual(stand("s2").haus.vierGewinnt.leute.map((p) => p.name), ["Ada"], "vom Flur aus sieht man, wer im Wohnzimmer steht");
  assert.equal(stand("s2").haus.flur, undefined, "der eigene Raum steht nicht noch einmal unter den anderen");
  // Laufen sehen alle (mit dem Raum dazu), Gesten nur der eigene Raum
  const vorher = gesendet.length;
  z.ort("s1", { x: 1, z: 2, r: 0 });
  assert.deepEqual(gesendet.slice(vorher).filter((m) => m.id === "s2").map((m) => [m.ev, m.d.raum, m.d.x]), [["sa:ort", "vierGewinnt", 1]]);
  jetzt += 2000;
  const vorGeste = gesendet.length;
  assert.equal(z.geste("s1", { art: "winken" }).ok, true);
  assert.equal(gesendet.slice(vorGeste).filter((m) => m.id === "s2").length, 0);
  // Bo geht in die Stube und startet dort; Ada startet im Wohnzimmer — jeder ist an seinem Tisch der Chef
  assert.equal(z.raum("s2", { raum: "maedn" }).ok, true);
  assert.equal(stand("s2").host, true, "allein im Raum: man startet selbst");
  assert.equal(stand("s2").zimmerHost, false, "hinauswerfen darf nur, wer das Zimmer geöffnet hat");
  assert.equal(z.start("s2").ok, true);
  assert.equal(z.start("s1").ok, true);
  assert.equal(stand("s1").partie.spiel, "vierGewinnt");
  assert.equal(stand("s2").partie.spiel, "maedn");
  // jeder sieht die Partie im anderen Raum aus Zuschauersicht
  assert.equal(stand("s2").haus.vierGewinnt.partie.spiel, "vierGewinnt");
  assert.equal(stand("s2").haus.vierGewinnt.phase, "spiel");
  assert.equal(stand("s1").haus.maedn.partie.besetzung.length, 4);
  assert.equal(z.raum("s2", { raum: "flur" }).ok, false, "während der eigenen Partie bleibt man sitzen");
  // kommt der Gastgeber des Zimmers zum Zuschauen herein, bleibt die Partie in der Hand derer, die spielen
  const { code: c2 } = z.erstellen("s8", { name: "Eva", token: "token-eva-0001", spiel: "flur" });
  z.beitreten("s9", { code: c2, name: "Fin", token: "token-fin-0001" });
  z.raum("s9", { raum: "vierGewinnt" });
  assert.equal(z.start("s9").ok, true);
  z.raum("s8", { raum: "vierGewinnt" });
  assert.equal(stand("s8").host, false);
  assert.equal(stand("s9").host, true);
  assert.equal(z.beenden("s8").ok, false);
  // beide Partien laufen weiter (Bots ziehen an beiden Tischen)
  const zuege0 = [stand("s1").partie.sicht.zuege, stand("s2").partie.sicht];
  assert.equal(z.zug("s1", { aktion: { spalte: 3 } }).ok, true);
  for (let i = 0; i < 20; i += 1) {
    jetzt += 2500;
    z.tick();
  }
  assert.ok(stand("s1").partie.sicht.zuege > zuege0[0] + 1, "der Bot im Wohnzimmer hat gezogen");
  // Licht ist Sache des Raums
  assert.equal(z.licht("s1").ok, true);
  assert.equal(stand("s1").licht, false);
  assert.equal(stand("s2").licht, true);
});
