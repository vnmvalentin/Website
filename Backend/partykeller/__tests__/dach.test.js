// Partykeller, Runde 55: Dachterrasse — Sitzen auf dem Dach, Flaschendreh-Runde mit Aufgaben, Marshmallows, Raketen.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const K = require("../keller");
const D = require("../dachSpiele");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let wert = 0.5;
  let fest = false;
  let saat = 9;
  const zufall = () => {
    if (fest) return wert;
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" });
  fest = true;
  const letzte = (id, ev) => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  return { k, sent, letzte, vor: (ms) => { t += ms; }, setze: (w) => { wert = w; }, jetzt: () => t };
}
// erste Plätze auf dem Dach in K.SITZE: die Kissen der Runde, dann die Bänke an der Feuerschale
const ERSTER_DACH = K.SITZE.findIndex((s) => s.dach);
const KISSEN = Array.from({ length: D.DACH_RUNDE.kissen }, (_, i) => ERSTER_DACH + i);
const BANK = ERSTER_DACH + D.DACH_RUNDE.kissen;
const aufsDach = (k, s, x, z) => k.ort(s, { x, z, r: 0, e: 3 });

test("Seite und Server: dieselben Maße und Plätze auf dem Dach, gleich viele Aufgaben", async () => {
  const F = await import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/dachSpiele.js")).href);
  for (const name of ["DACH_RUNDE", "FEUERSCHALE", "MARSH_DOSE", "TELESKOP", "RAMPE", "BAENKE", "DACH_SITZE", "MARSH", "RAKETE"]) assert.deepEqual(F[name], D[name], name);
  assert.equal(F.AUFGABEN.length, D.AUFGABEN_ZAHL, "so viele Aufgaben würfelt der Server");
  for (const st of [0, 2, 4, 9, 20]) assert.equal(F.marshStufe(st), D.marshStufe(st));
  // die Dach-Plätze hängen in der Seite und im Server an derselben Stelle hinter den Sofas und Schwimmtieren
  const B = await import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/bar.js")).href);
  assert.equal(B.SITZE.length, K.SITZE.length);
  assert.equal(B.SITZE.findIndex((s) => s.dach), ERSTER_DACH);
  assert.equal(B.FLASCHEN.length, 4, "drei Sofa-Ecken und die Runde auf dem Dach");
});

test("Sitzen auf dem Dach: nur von dort oben; aufstehen lässt einen auf dem Dach", () => {
  const { k } = aufbau();
  const s = K.SITZE[KISSEN[0]];
  // vom Saal aus (gleiche Stelle, neun Meter tiefer) geht es nicht
  k.ort("s1", { x: s.x + 0.5, z: s.z, r: 0 });
  assert.equal(k.sitzen("s1", { platz: KISSEN[0] }).ok, false);
  aufsDach(k, "s1", s.x + 0.5, s.z);
  assert.equal(k.sitzen("s1", { platz: KISSEN[0] }).ok, true);
  const v = k._rooms ? [...k._rooms.values()][0] : null;
  if (v) assert.equal(v.leute[0].ort.e, 3, "sitzt auf dem Dach");
  const r = k.aufstehen("s1");
  assert.equal(r.ok, true);
  assert.equal(r.ort.e, 3, "steht danach auf dem Dach, nicht im Saal");
  // auf einem Sofa im Saal sitzt man weiter von unten
  const sofa = K.SITZE[0];
  k.ort("s2", { x: sofa.x + 1, z: sofa.z, r: 0 });
  assert.equal(k.sitzen("s2", { platz: 0 }).ok, true);
});

test("Flaschendrehen in der Runde auf dem Dach: zeigt auf jemand anderen, dazu eine Aufgabe; allein auf einen selbst", () => {
  const { k, letzte, vor, setze } = aufbau();
  const hin = (sock, platz) => {
    const s = K.SITZE[platz];
    aufsDach(k, sock, s.x + 0.4, s.z);
    assert.equal(k.sitzen(sock, { platz }).ok, true);
  };
  hin("s1", KISSEN[0]);
  setze(0.99);
  assert.equal(k.flasche("s1").ok, true);
  let d = letzte("s2", "pk:flasche");
  assert.deepEqual([d.ecke, d.wer, d.aufgabe], [D.DACH_RUNDE.ecke, 1, null], "allein: zeigt auf einen selbst, ohne Aufgabe");
  vor(K.FLASCHE_MS + K.FLASCHE_PAUSE_MS);
  hin("s2", KISSEN[3]);
  hin("s3", KISSEN[5]);
  for (const w of [0, 0.5, 0.99]) {
    setze(w);
    assert.equal(k.flasche("s1").ok, true);
    d = letzte("s3", "pk:flasche");
    assert.notEqual(d.wer, 1, "nie auf den, der dreht, wenn andere dasitzen");
    assert.ok([2, 3].includes(d.wer));
    assert.ok(Number.isInteger(d.aufgabe) && d.aufgabe >= 0 && d.aufgabe < D.AUFGABEN_ZAHL);
    assert.equal(k.flasche("s2").still, true, "solange sie dreht, nicht noch einmal");
    vor(K.FLASCHE_MS + K.FLASCHE_PAUSE_MS);
  }
  // wer auf der Bank am Feuer sitzt, gehört nicht zur Runde
  const { k: k2 } = aufbau();
  const b = K.SITZE[BANK];
  aufsDach(k2, "s1", b.x + 0.4, b.z);
  assert.equal(k2.sitzen("s1", { platz: BANK }).ok, true);
  assert.equal(k2.flasche("s1").ok, false);
});

test("Flaschendrehen im Saal: die Schwimmtiere gehören zu keiner Runde", () => {
  const { k } = aufbau();
  // Platz 15 ist ein Schwimmtier (vor Runde 55 hätte Math.floor(15 / 5) die „Ecke 3“ ergeben)
  assert.ok(K.SITZE[15] && !K.SITZE[15].dach);
  k.ort("s1", { x: K.SITZE[15].x, z: K.SITZE[15].z, r: 0 });
  if (k.sitzen("s1", { platz: 15 }).ok) assert.equal(k.flasche("s1").ok, false);
});

test("Marshmallow: an der Dose nehmen, am Feuer rösten (Zeit zählt nur dort), essen — alle sehen es", () => {
  const { k, letzte, vor } = aufbau();
  assert.equal(k.marsh("s1", { art: "nehmen" }).ok, false, "unten im Saal gibt es keine");
  aufsDach(k, "s1", D.MARSH_DOSE.x - 1, D.MARSH_DOSE.z - 0.5);
  assert.equal(k.marsh("s1", { art: "nehmen" }).ok, true);
  assert.deepEqual(letzte("s2", "pk:marsh").marsh, { roest: 0, halt: null });
  assert.equal(k.marsh("s1", { art: "nehmen" }).ok, false, "nur einer am Spieß");
  // weit weg vom Feuer: halten geht nicht
  aufsDach(k, "s1", 15, 8);
  assert.equal(k.marsh("s1", { art: "halten" }).ok, false);
  // am Feuer: 4 s halten → goldbraun
  aufsDach(k, "s1", D.FEUERSCHALE.x + 1.2, D.FEUERSCHALE.z);
  assert.equal(k.marsh("s1", { art: "halten" }).ok, true);
  assert.ok(letzte("s3", "pk:marsh").marsh.halt > 0, "die anderen sehen, dass er über dem Feuer ist");
  vor(4000);
  assert.equal(k.marsh("s1", { art: "los" }).ok, true);
  assert.equal(letzte("s2", "pk:marsh").marsh.roest, 4);
  const r = k.marsh("s1", { art: "essen" });
  assert.deepEqual([r.ok, r.stufe], [true, 1]);
  assert.deepEqual([letzte("s3", "pk:partyfx").art, letzte("s3", "pk:partyfx").stufe], ["marsh", 1]);
  assert.equal(letzte("s2", "pk:marsh").marsh, null);
  // zu lange drangehalten: verbrannt (am Stück höchstens zwölf Sekunden gezählt)
  vor(2000);
  aufsDach(k, "s1", D.MARSH_DOSE.x, D.MARSH_DOSE.z - 1);
  assert.equal(k.marsh("s1", { art: "nehmen" }).ok, true);
  aufsDach(k, "s1", D.FEUERSCHALE.x, D.FEUERSCHALE.z - 1.5);
  k.marsh("s1", { art: "halten" });
  vor(60_000);
  assert.equal(k.marsh("s1", { art: "essen" }).stufe, 2);
  assert.equal(k.marsh("s1", { art: "essen" }).ok, false, "aufgegessen");
});

test("Raketen: nur an der Rampe; je Person eine pro Minute, auf dem Dach höchstens alle zehn Sekunden", () => {
  const { k, letzte, vor, jetzt } = aufbau();
  assert.equal(k.rakete("s1").ok, false, "unten geht es nicht");
  aufsDach(k, "s1", D.RAMPE.x - 1, D.RAMPE.z);
  aufsDach(k, "s2", D.RAMPE.x + 1, D.RAMPE.z);
  assert.equal(k.rakete("s1").ok, true);
  const d = letzte("s3", "pk:rakete");
  assert.deepEqual([d.id, d.ab - jetzt()], [1, D.RAKETE.vor], "alle sehen sie zur selben Zeit starten");
  assert.equal(k.rakete("s2").ok, false, "die Rampe braucht zehn Sekunden");
  vor(D.RAKETE.gesamt);
  assert.equal(k.rakete("s2").ok, true);
  vor(D.RAKETE.gesamt);
  const nochmal = k.rakete("s1");
  assert.equal(nochmal.ok, false);
  assert.match(nochmal.error, /Sekunden/);
  vor(D.RAKETE.proPerson);
  assert.equal(k.rakete("s1").ok, true);
});
