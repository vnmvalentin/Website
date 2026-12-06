// Partykeller, Runde 85 (4.12.2026, Nutzer: Ideen für mehr Komfort, „alles bis auf 8“): Der Saal merkt sich, welche
// Lieder liefen (Lied-Verlauf fürs Tablet, pk:verlauf). Er steht nicht im Pult-Stand, der bei jeder Aktion an alle geht.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const P = require("../party");
const { createKeller } = require("../keller");

const LIED = (n) => `VVVVVVV${String(n).padStart(4, "0")}`;
const leute = [{ id: 1, name: "Anna", raum: P.PARTY, connected: true }];
const [anna] = leute;

function aufbau(blende = 0) {
  const p = P.neueParty();
  let t = 1_000_000;
  const tu = (daten, schritt = 5000) => {
    t += schritt;
    return P.aktion(p, anna, leute, daten, t, () => 0.5);
  };
  assert.equal(tu({ art: "dj" }).ok, true);
  assert.equal(tu({ art: "regler", blende }).ok, true);
  return { p, tu, jetzt: () => t };
}

test("Verlauf: jedes gestartete Lied kommt hinein, das neueste zuerst, mit Titel, Wer und Zeit", () => {
  const a = aufbau(0);
  assert.equal(a.tu({ art: "video", url: `https://youtu.be/${LIED(1)}`, titel: "Erstes" }).ok, true);
  assert.equal(a.tu({ art: "listeViele", lieder: [{ id: LIED(2), titel: "Zweites" }, { id: LIED(3) }] }).ok, true);
  assert.equal(a.tu({ art: "weiter" }).ok, true);
  const v = P.verlaufFuer(a.p);
  assert.deepEqual(v.map((l) => l.id), [LIED(2), LIED(1)]);
  assert.equal(v[0].titel, "Zweites");
  assert.equal(v[1].von, "Anna");
  assert.equal(v[0].nr, a.p.video.nr, "das laufende steht mit drin (das Tablet nimmt es heraus)");
  assert.ok(v[0].um > v[1].um);
  // Titel, die erst der Browser meldet, kommen nachträglich in den Verlauf
  a.tu({ art: "weiter" });
  assert.equal(P.verlaufFuer(a.p)[0].titel, "");
  a.tu({ art: "titel", nr: a.p.video.nr, titel: "Drittes" });
  assert.equal(P.verlaufFuer(a.p)[0].titel, "Drittes");
  assert.equal(a.p.video.titel, "Drittes");
});

test("Verlauf mit Übergang: das nächste Lied steht ab dem Wechsel drin; ein Lied zu Ende gelaufen zählt genauso", () => {
  const a = aufbau(8);
  a.tu({ art: "video", url: `https://youtu.be/${LIED(10)}` });
  a.tu({ art: "listeViele", lieder: [{ id: LIED(11) }, { id: LIED(12) }] });
  a.tu({ art: "weiter" }, 60_000);
  assert.ok(a.p.wechsel?.ziel, "Übergang läuft");
  assert.deepEqual(P.verlaufFuer(a.p).map((l) => l.id), [LIED(11), LIED(10)]);
  P.wechselFaellig(a.p, a.jetzt() + 60_000);
  a.tu({ art: "ende", nr: a.p.video.nr }, 120_000);
  assert.deepEqual(P.verlaufFuer(a.p).map((l) => l.id), [LIED(12), LIED(11), LIED(10)]);
});

test("Verlauf hält höchstens VERLAUF_MAX Lieder und steht nicht im Pult-Stand", () => {
  const a = aufbau(0);
  a.tu({ art: "listeViele", lieder: Array.from({ length: 30 }, (_, i) => ({ id: LIED(100 + i) })) });
  for (let i = 0; i < 29; i += 1) a.tu({ art: "weiter" });
  const v = P.verlaufFuer(a.p);
  assert.equal(P.VERLAUF_MAX, 20);
  assert.equal(v.length, 20);
  assert.equal(v[0].id, LIED(129));
  assert.equal(v[19].id, LIED(110));
  const s = P.sicht(a.p, leute, a.jetzt());
  assert.equal("verlauf" in s, false);
  // die Kopie ist eine Kopie
  v[0].titel = "geändert";
  assert.notEqual(P.verlaufFuer(a.p)[0].titel, "geändert");
  // alte Säle ohne Verlauf
  assert.deepEqual(P.verlaufFuer({}), []);
});

test("pk:verlauf im Saal: Liste und Nummer des laufenden Lieds; ohne Saal ein Fehler", () => {
  let t = 5_000_000;
  const k = createKeller({ now: () => t, send: () => {}, random: () => 0.5 });
  const code = k.erstellen("s1", { name: "Anna", token: "tok-r85-0" }, {}).code;
  assert.ok(code);
  assert.deepEqual(k.verlauf("s1"), { ok: true, liste: [], nr: null });
  t += 5000;
  assert.equal(k.party("s1", { art: "dj" }).ok, true);
  t += 5000;
  assert.equal(k.party("s1", { art: "video", url: `https://youtu.be/${LIED(7)}`, titel: "Sieben" }).ok, true);
  const r = k.verlauf("s1");
  assert.equal(r.ok, true);
  assert.equal(r.liste.length, 1);
  assert.equal(r.liste[0].titel, "Sieben");
  assert.equal(r.nr, r.liste[0].nr);
  assert.equal(k.verlauf("fremd").ok, false);
});
