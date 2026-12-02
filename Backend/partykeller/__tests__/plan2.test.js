// Partykeller, Ausbauplan Runde 2: Glas mit Schlucken, Kotzen mit Pfütze, Sofa, Chips, Einschlafen, Gesicht anmalen.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");

function aufbau(zufallFest = null) {
  let t = 1_000_000;
  const sent = [];
  let saat = 5;
  const zufall = () => {
    if (zufallFest !== null && rooms) return zufallFest.wert;
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  let rooms = false;
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  rooms = true; // ab hier gilt der feste Zufall (vorher hätte er zwei Säle mit demselben Code gebaut)
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const anDieBar = (s) => k.ort(s, { x: K.BAR_ZONE.x0 + 1, z: 0, r: 0 });
  /** So lange Kurze trinken, bis der Rausch mindestens `stufe` ist (ohne über die Obergrenze zu kommen). */
  const betrinke = (s, stufe) => {
    anDieBar(s);
    for (let i = 0; i < stufe; i += 1) {
      t += K.TRINK_MS;
      assert.equal(k.trinken(s, { art: "kurzer" }).ok, true);
      k.schluck(s);
    }
  };
  return { k, sent, letzte, code, anDieBar, betrinke, jetzt: () => t, vor: (ms) => { t += ms; } };
}
const ich = (v, name) => v.leute.find((p) => p.name === name);

test("Glas: bestellen gibt das Glas in die Hand, getrunken wird in Schlucken, leer ist es weg", () => {
  const { k, sent, letzte, anDieBar, vor } = aufbau();
  assert.equal(k.schluck("s1").ok, false, "ohne Glas kein Schluck");
  anDieBar("s1");
  assert.equal(k.trinken("s1", { art: "limo" }).ok, false, "unbekanntes Getränk");
  sent.length = 0;
  assert.deepEqual(k.trinken("s1", { art: "bier" }).glas, { art: "bier", rest: K.GETRAENKE.bier.schlucke });
  assert.deepEqual(letzte("s2", "pk:glas"), { id: 1, glas: { art: "bier", rest: 4 }, neu: true });
  assert.equal(sent.some((m) => m.ev === "pk:rausch"), false, "vom Bestellen wird man nicht betrunken");
  vor(K.TRINK_MS);
  assert.equal(k.trinken("s1", { art: "cocktail" }).ok, false, "erst austrinken");
  // mit dem Glas weggehen und unterwegs trinken
  k.ort("s1", { x: 0, z: 0, r: 0 });
  assert.equal(k.schluck("s1").stufe, K.GETRAENKE.bier.staerke);
  assert.deepEqual(letzte("s2", "pk:rausch").glas, { art: "bier", rest: 3 });
  assert.equal(k.schluck("s1").still, true, "nicht im Dauerfeuer");
  for (let i = 0; i < 3; i += 1) {
    vor(K.SCHLUCK_MS);
    k.schluck("s1");
  }
  assert.equal(letzte("s2", "pk:rausch").glas, null, "leer: das Glas ist weg");
  assert.equal(k.schluck("s1").ok, false);
  k.profil("s2", {});
  assert.equal(ich(letzte("s2"), "Anna").glas, null);
  assert.ok(ich(letzte("s2"), "Anna").rausch.stufe > 1, "vier Schlucke Bier");
});

test("Kotzen: nur auf eigenen Wunsch — nüchterner, Pfütze vor den Füßen, alle sehen es", () => {
  const { k, sent, letzte, betrinke, jetzt, vor } = aufbau();
  assert.equal(k.uebergeben("s1").ok, false, "nüchtern geht es nicht");
  betrinke("s1", 6);
  assert.equal(sent.some((m) => m.ev === "pk:kotzen"), false, "auch ganz oben passiert nichts von selbst");
  k.tick();
  assert.equal(sent.some((m) => m.ev === "pk:kotzen"), false, "und mit der Zeit auch nicht");
  k.ort("s1", { x: 2, z: 3, r: 0 });
  assert.equal(k.uebergeben("s1").ok, true);
  const gekotzt = letzte("s2", "pk:kotzen");
  assert.equal(gekotzt.id, 1);
  assert.ok(gekotzt.ab > jetzt(), "es geht gleich danach los");
  assert.ok(gekotzt.rausch.stufe <= K.RAUSCH_MAX - K.KOTZ_NUECHTERN + 0.01, "danach nüchterner");
  assert.deepEqual([gekotzt.pfuetze.x, gekotzt.pfuetze.z], [2, 4.15], "die Pfütze liegt vor den Füßen (Blick nach +z)");
  assert.equal(k.uebergeben("s1").ok, false, "nicht im Dauerfeuer");
  k.profil("s2", {});
  assert.equal(letzte("s2").pfuetzen.length, 1, "wer später kommt, sieht sie");
  vor(K.PFUETZE_MS + 5000);
  k.profil("s2", {});
  assert.equal(letzte("s2").pfuetzen.length, 0, "nach einer Minute ist sie weg");
});

test("Kotzen: wer auf dem Sofa schläft, kann nicht", () => {
  const { k, betrinke } = aufbau();
  betrinke("s1", 6);
  k.ort("s1", { x: K.SITZE[0].x + 1, z: K.SITZE[0].z, r: 0 });
  assert.equal(k.sitzen("s1", { platz: 0 }).ok, true);
  assert.equal(k.uebergeben("s1").ok, false);
});

test("Sofa: hinsetzen nur in der Nähe und auf freie Plätze; wer sitzt, bleibt am Platz; aufstehen stellt davor", () => {
  const { k, letzte } = aufbau();
  assert.equal(k.sitzen("s1", { platz: 0 }).ok, false, "vom Eingang aus zu weit");
  assert.equal(k.sitzen("s1", { platz: 99 }).ok, false);
  const s = K.SITZE[4];
  k.ort("s1", { x: s.ab.x, z: s.ab.z, r: 0 });
  k.ort("s2", { x: s.ab.x, z: s.ab.z + 1, r: 0 });
  k.geste("s1", { tanz: "salsa" });
  assert.equal(k.sitzen("s1", { platz: 4 }).ok, true);
  const a = ich(letzte("s2"), "Anna");
  assert.deepEqual([a.sitz, a.ort.x, a.ort.z, a.tanz], [4, s.x, s.z, null], "sitzt am Platz, der Tanz ist vorbei");
  assert.equal(k.sitzen("s2", { platz: 4 }).ok, false, "besetzt");
  k.ort("s1", { x: 0, z: 0, r: 0 });
  k.profil("s2", {});
  assert.equal(ich(letzte("s2"), "Anna").ort.x, s.x, "Laufen im Sitzen geht nicht");
  assert.equal(k.geste("s1", { tanz: "hop" }).ok, false, "im Sitzen wird nicht getanzt");
  assert.equal(k.sitzen("s1", { platz: 3 }).ok, true, "umsetzen geht direkt");
  assert.equal(k.sitzen("s2", { platz: 4 }).ok, true, "der alte Platz ist frei");
  assert.deepEqual(k.aufstehen("s1").ort, { x: K.SITZE[3].ab.x, z: K.SITZE[3].ab.z, r: 0 });
  assert.equal(ich(letzte("s2"), "Anna").sitz, null);
  assert.equal(K.SITZE.length, 31); // 15 Sofaplätze, seit Runde 24 zwei Schwimmtiere im Pool, seit Runde 55 vierzehn auf dem Dach
  // kein Platz liegt auf einem anderen
  for (const p of K.SITZE) for (const q of K.SITZE) if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 1);
});

test("Chips: nur im Sitzen, machen dicker bis zur Obergrenze; klingt ab, beim Tanzen dreimal so schnell", () => {
  const { k, letzte, jetzt, vor } = aufbau();
  assert.equal(k.essen("s1").ok, false, "am Eingang steht keine Schale");
  // im Stehen an der Schale geht es auch (wer die Schale ansieht und E drückt, soll nicht erst sitzen müssen)
  k.ort("s2", { x: K.CHIPS_ORTE[2].x + 1.2, z: K.CHIPS_ORTE[2].z, r: 0 });
  assert.equal(k.essen("s2").stufe, K.CHIP);
  k.ort("s2", { x: K.CHIPS_ORTE[2].x + K.CHIPS_NAH + 1, z: K.CHIPS_ORTE[2].z, r: 0 });
  assert.equal(k.essen("s2").ok, false, "zu weit weg");
  k.ort("s1", { x: K.SITZE[1].ab.x, z: K.SITZE[1].ab.z, r: 0 });
  k.sitzen("s1", { platz: 1 });
  assert.equal(k.essen("s1").stufe, K.CHIP);
  assert.equal(k.essen("s1").still, true, "nicht im Dauerfeuer");
  for (let i = 0; i < 20; i += 1) {
    vor(K.ESS_MS);
    k.essen("s1");
  }
  const b = letzte("s2", "pk:bauch");
  assert.equal(b.biss, true);
  assert.equal(b.bauch.stufe, K.BAUCH_MAX, "nie über die Obergrenze");
  assert.ok(Math.abs(K.bauchJetzt(b.bauch, jetzt() + K.BAUCH_MS) - (K.BAUCH_MAX - 1)) < 0.01, "eine Stufe je Abklingzeit");
  // aufstehen und tanzen: ab jetzt dreimal so schnell
  k.aufstehen("s1");
  vor(600);
  k.geste("s1", { tanz: "hop" });
  const tanzt = letzte("s2", "pk:bauch");
  assert.equal(tanzt.bauch.schnell, true);
  assert.equal(tanzt.biss, undefined, "kein Biss, nur das Tempo wechselt");
  assert.ok(Math.abs(K.bauchJetzt(tanzt.bauch, jetzt() + K.BAUCH_MS) - (tanzt.bauch.stufe - K.BAUCH_TANZ)) < 0.01);
  vor(600);
  k.geste("s1", { tanz: "stopp" });
  assert.equal(letzte("s2", "pk:bauch").bauch.schnell, false);
  assert.equal(K.bauchJetzt(null, 5), 0);
});

test("Einschlafen: sehr betrunken auf dem Sofa kommt man nicht hoch, bis der Rausch gefallen ist", () => {
  const { k, betrinke, vor } = aufbau();
  betrinke("s1", 6);
  k.ort("s1", { x: K.SITZE[0].ab.x, z: K.SITZE[0].ab.z, r: 0 });
  k.sitzen("s1", { platz: 0 });
  const nein = k.aufstehen("s1");
  assert.equal(nein.ok, false);
  assert.equal(nein.schlaeft, true);
  assert.equal(k.essen("s1").ok, false, "im Schlaf isst man nicht");
  assert.equal(k.sitzen("s1", { platz: 1 }).ok, false, "und setzt sich nicht um");
  vor(K.RAUSCH_MS * 1.2);
  assert.equal(k.aufstehen("s1").ok, true, "ausgeschlafen");
});

test("Gesicht anmalen: nur bei Schlafenden, aus der Nähe, höchstens MAL_MAX verschiedene Motive", () => {
  const { k, sent, letzte, betrinke, vor } = aufbau();
  const s = K.SITZE[0];
  k.ort("s2", { x: s.ab.x, z: s.ab.z, r: 0 });
  k.ort("s1", { x: s.ab.x, z: s.ab.z, r: 0 });
  k.sitzen("s1", { platz: 0 });
  assert.equal(k.malen("s2", { person: 1 }).ok, false, "Anna ist wach");
  k.aufstehen("s1");
  betrinke("s1", 6);
  k.ort("s1", { x: s.ab.x, z: s.ab.z, r: 0 });
  k.sitzen("s1", { platz: 0 });
  assert.equal(k.malen("s2", { person: 2 }).ok, false, "sich selbst nicht");
  k.ort("s2", { x: 0, z: 0, r: 0 });
  assert.equal(k.malen("s2", { person: 1 }).ok, false, "zu weit weg");
  k.ort("s2", { x: s.ab.x, z: s.ab.z, r: 0 });
  sent.length = 0;
  assert.equal(k.malen("s2", { person: 1 }).ok, true);
  assert.equal(k.malen("s2", { person: 1 }).still, true, "nicht im Dauerfeuer");
  for (let i = 0; i < 5; i += 1) {
    vor(K.MAL_MS);
    k.malen("s2", { person: 1 });
  }
  const g = letzte("s1", "pk:gemalt");
  assert.equal(g.gemalt.length, K.MAL_MAX);
  assert.equal(new Set(g.gemalt).size, K.MAL_MAX, "jedes Motiv nur einmal");
  assert.ok(g.gemalt.every((m) => Number.isInteger(m) && m >= 0 && m < K.MOTIVE));
  assert.equal(g.von, 2);
  assert.ok(sent.some((m) => m.ev === "pk:hinweis" && /Ben malt Anna/.test(m.data.text)));
  k.profil("s2", {});
  assert.deepEqual(ich(letzte("s2"), "Anna").gemalt, g.gemalt, "bleibt im Saalstand");
});
