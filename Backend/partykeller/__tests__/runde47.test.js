// Partykeller, Runde 47 (28.11.2026): Abstimmen über den DJ (Lied überspringen, DJ abwählen), Klaps als Soloaktion.
// (Der Lichtshow-Schalter von Runde 47 ist in Runde 48 der Show des DJs gewichen: runde48.test.js.)
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const P = require("../party");
const K = require("../keller");

/** DJ und n Gäste im Saal, ein Lied läuft (ohne Übergang). */
function saal(n, { admin = false } = {}) {
  const p = P.neueParty();
  const dj = { id: 0, name: "Lina", raum: P.PARTY, connected: true, admin };
  const gaeste = Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `Gast ${i + 1}`, raum: P.PARTY, connected: true }));
  const leute = [dj, ...gaeste];
  let t = 100_000;
  assert.equal(P.aktion(p, dj, leute, { art: "dj" }, t).ok, true);
  assert.equal(P.aktion(p, dj, leute, { art: "regler", blende: 0 }, t).ok, true);
  assert.equal(P.aktion(p, dj, leute, { art: "video", url: "K4DyBUG242c" }, t).ok, true);
  const stimme = (g, was, an = true) => {
    t += 1000;
    return P.aktion(p, g, leute, { art: "abstimmen", was, an }, t);
  };
  return { p, dj, gaeste, leute, stimme, jetzt: () => t, vor: (ms) => { t += ms; } };
}

test("Abstimmen: wie viele Stimmen es braucht (Hälfte bzw. 60 %, mindestens zwei)", () => {
  assert.equal(P.stimmenNoetig("skip", 1), 2);
  assert.equal(P.stimmenNoetig("skip", 3), 2);
  assert.equal(P.stimmenNoetig("skip", 10), 5);
  assert.equal(P.stimmenNoetig("kick", 3), 2);
  assert.equal(P.stimmenNoetig("kick", 10), 6);
});

test("Lied überspringen: ab genug Stimmen läuft das nächste Lied; Stimmen zählen nur für dieses Lied", () => {
  const s = saal(4); // braucht 2
  const nr = s.p.video.nr;
  assert.equal(s.stimme(s.dj, "skip").ok, false, "der DJ stimmt nicht über sich ab");
  assert.deepEqual(s.stimme(s.gaeste[0], "skip"), { ok: true, meine: true });
  assert.equal(P.sicht(s.p, s.leute).stimmen.skip, 1);
  assert.equal(P.sicht(s.p, s.leute).stimmen.skipNoetig, 2);
  // zurücknehmen und wieder dafür
  assert.equal(s.stimme(s.gaeste[0], "skip", false).meine, false);
  assert.equal(P.sicht(s.p, s.leute).stimmen.skip, 0);
  assert.equal(s.stimme(s.gaeste[0], "skip").meine, true);
  assert.equal(s.stimme(s.gaeste[0], "skip").still, true, "doppelt zählt nicht");
  const r = s.stimme(s.gaeste[1], "skip");
  assert.equal(r.ok, true);
  assert.match(r.hinweis, /übersprungen/);
  assert.ok(!s.p.video || s.p.video.nr !== nr, "das Lied ist weg");
  assert.equal(P.sicht(s.p, s.leute).stimmen.skip, 0);
  // ohne Lied keine Abstimmung übers Überspringen
  if (!s.p.video) assert.equal(s.stimme(s.gaeste[2], "skip").ok, false);
});

test("DJ abwählen: ab 60 % ist das Pult frei (oder der Nächste aus der Schlange dran); fünf Minuten Sperre", () => {
  const s = saal(5); // braucht 3
  // Gast 5 stellt sich an
  assert.equal(P.aktion(s.p, s.gaeste[4], s.leute, { art: "schlange" }, s.jetzt()).ok, true);
  assert.equal(s.stimme(s.gaeste[0], "kick").meine, true);
  assert.equal(s.stimme(s.gaeste[1], "kick").meine, true);
  assert.equal(P.sicht(s.p, s.leute).stimmen.kick, 2);
  assert.equal(P.sicht(s.p, s.leute).stimmen.kickNoetig, 3);
  const r = s.stimme(s.gaeste[2], "kick");
  assert.match(r.hinweis, /Lina gibt das Pult ab/);
  assert.equal(s.p.dj, 5, "der Nächste aus der Schlange legt auf");
  assert.equal(P.sicht(s.p, s.leute).stimmen.kick, 0, "die Stimmen gelten nur für den alten DJ");
  // Lina darf nicht gleich wieder: weder anstellen noch (wenn frei) ans Pult
  const an = P.aktion(s.p, s.dj, s.leute, { art: "schlange" }, s.jetzt());
  assert.equal(an.ok, false);
  assert.match(an.error, /abgewählt/);
  assert.equal(P.aktion(s.p, s.gaeste[4], s.leute, { art: "dj", an: false }, s.jetzt()).ok, true);
  assert.equal(P.aktion(s.p, s.dj, s.leute, { art: "dj" }, s.jetzt()).ok, false);
  s.vor(P.ABGEWAEHLT_MS + 1);
  assert.equal(P.aktion(s.p, s.dj, s.leute, { art: "dj" }, s.jetzt()).ok, true, "nach der Sperre wieder");
});

test("DJ abwählen: den Betreiber nicht; wer geht, nimmt seine Stimme mit", () => {
  const a = saal(3, { admin: true });
  assert.match(a.stimme(a.gaeste[0], "kick").error, /Betreiber/);
  const s = saal(3); // braucht 2
  s.stimme(s.gaeste[0], "kick");
  P.verlaesst(s.p, 1, s.leute);
  s.leute.splice(1, 1);
  assert.equal(P.sicht(s.p, s.leute).stimmen.kick, 0);
});

test("Klaps: ohne Frage, nicht im Dauerfeuer, nicht an jemanden, der sitzt", () => {
  let t = 1_700_000_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.ort("s1", { x: 0, z: 0, r: 0 });
  k.ort("s2", { x: 1, z: 0, r: 0 });
  k.status("s2", { teile: { po: 1 } });
  assert.equal(k.zuzweit("s1", { person: 2, art: "klaps" }).ok, true);
  assert.equal(k.zuzweit("s1", { person: 2, art: "klaps" }).still, true, "nicht im Dauerfeuer");
  assert.equal(sent.filter((m) => m.ev === "pk:zuzweit" && m.id === "s2").length, 1);
  t += K.ZWEI_MS + 10;
  // Ben setzt sich
  const s = K.SITZE[0];
  k.ort("s2", { x: s.x, z: s.z + 0.5, r: 0, e: 0 });
  k.ort("s1", { x: s.x + 1, z: s.z + 0.5, r: 0, e: 0 });
  assert.equal(k.sitzen("s2", { platz: 0 }).ok, true);
  const r = k.zuzweit("s1", { person: 2, art: "klaps" });
  assert.equal(r.ok, false);
  assert.match(r.error, /Hintern/);
});

test("Abstimmen in einem Raum von vor dem Update (ohne die neuen Felder): geht auch", () => {
  const s = saal(3);
  delete s.p.stimmen;
  delete s.p.abgewaehlt;
  assert.equal(P.sicht(s.p, s.leute).stimmen.kick, 0);
  s.stimme(s.gaeste[0], "kick");
  const r = s.stimme(s.gaeste[1], "kick");
  assert.match(r.hinweis, /gibt das Pult ab/);
});
