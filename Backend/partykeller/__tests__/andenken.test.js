// node --test partykeller/__tests__/*.test.js — Andenken an Einsätze (Runde 53, GEHEIMNIS): wer einen Einsatz im Saal
// erlebt, bekommt das Kopfstück seiner Art (Feuerwehrhelm, Schwesternhaube, Polizeimütze); mit Konto für immer.
const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const { createAndenken } = require("../andenken");

const KOPF = { feuerwehr: 12, sanitaeter: 13, polizei: 14 };

test("Speicher: nur die drei Arten, jede einmal; ohne Konto nichts", () => {
  const s = createAndenken({ datei: ":memory:" });
  assert.deepEqual(s.lies("k1"), []);
  assert.equal(s.gib("k1", "polizei", 1), true);
  assert.equal(s.gib("k1", "polizei", 2), false, "schon da");
  assert.equal(s.gib("k1", "feuerwehr", 3), true);
  assert.equal(s.gib("k1", "unsinn", 4), false);
  assert.equal(s.gib(null, "polizei"), false);
  assert.deepEqual(s.lies("k1"), ["polizei", "feuerwehr"]);
  assert.deepEqual(s.lies(""), []);
});

test("Tragen: Andenken nur, wer es hat — weder Pass noch Laden schalten es frei, der Betreiber hat alle", () => {
  for (const [art, nr] of Object.entries(KOPF)) {
    assert.equal(K.TEILE_ANDENKEN.kopf[nr], art);
    assert.ok(nr <= K.TEILE.kopf);
    assert.equal(K.TEILE_LADEN.kopf?.[nr], undefined, `${art}: nicht im Laden`);
    assert.equal(K.sauberTeile({ kopf: nr }, false, false).kopf, 0, `${art} ohne`);
    assert.equal(K.sauberTeile({ kopf: nr }, false, true).kopf, 0, `${art} mit VIP-Pass`);
    assert.equal(K.sauberTeile({ kopf: nr }, false, false, null, new Set([art])).kopf, nr, `${art} erlebt`);
    assert.equal(K.sauberTeile({ kopf: nr }, false, false, null, new Set(["anderes"])).kopf, 0);
    assert.equal(K.sauberTeile({ kopf: nr }, true, false).kopf, nr, `${art} als Betreiber`);
  }
});

test("Razzia: alle im Saal bekommen die Polizeimütze (mit Konto gemerkt, ohne für den Abend), der Hinweis kommt erst danach", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const gesendet = [];
    const speicher = createAndenken({ datei: ":memory:" });
    let jetzt = 5_000_000;
    const k = K.createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => jetzt, andenkenSpeicher: speicher });
    const er = k.erstellen("s1", { name: "Chef", token: "tok-chef-andenken" }, { admin: true });
    k.beitreten("s2", { code: er.code, name: "Ana", token: "tok-ana-andenken" }, { kontoId: "kANA" });
    k.beitreten("s3", { code: er.code, name: "Gast", token: "tok-gast-andenken" }, {});
    assert.equal(k.event("s1", { art: "razzia" }, { admin: true }).ok, true);
    const room = [...k._rooms.values()][0];
    for (const p of room.leute) assert.ok(p.andenken.has("polizei"), p.name);
    assert.deepEqual(speicher.lies("kANA"), ["polizei"], "am Konto gemerkt");
    const sicht = [...gesendet].reverse().find((g) => g.id === "s3" && g.ev === "pk:keller").d;
    assert.deepEqual(sicht.andenken, ["polizei"]);
    // tragen geht jetzt
    k.status("s3", { teile: { kopf: KOPF.polizei } }, {});
    assert.equal(room.leute[2].teile.kopf, KOPF.polizei);
    // Hinweis erst nach dem Einsatz
    const hinweise = () => gesendet.filter((g) => g.id === "s2" && g.ev === "pk:hinweis" && /Polizeimütze/.test(g.d.text));
    assert.equal(hinweise().length, 0);
    mock.timers.tick(K.RAZZIA_MS + 10);
    assert.equal(hinweise().length, 1);
    // wer mit demselben Konto in einen neuen Saal kommt, hat sie noch; der Gast ohne Konto nicht
    const k2 = K.createKeller({ send: () => {}, now: () => 6_000_000, andenkenSpeicher: speicher });
    const er2 = k2.erstellen("t1", { name: "Ana", token: "tok-ana-andenken2" }, { kontoId: "kANA" });
    k2.beitreten("t2", { code: er2.code, name: "Gast", token: "tok-gast-andenken2" }, {});
    const r2 = [...k2._rooms.values()][0];
    assert.ok(r2.leute[0].andenken.has("polizei"));
    assert.equal(r2.leute[1].andenken.has("polizei"), false);
    // ein zweiter Einsatz derselben Art bringt nichts Neues
    gesendet.length = 0;
    jetzt += K.RAZZIA_MS + 10;
    assert.equal(k.event("s1", { art: "razzia" }, { admin: true }).ok, true);
    mock.timers.tick(K.RAZZIA_MS + 10);
    assert.equal(hinweise().length, 0);
  } finally {
    mock.timers.reset();
  }
});

test("Ohne Speicher: Andenken gelten für den Abend", () => {
  const k = K.createKeller({ send: () => {}, now: () => 7_000_000 });
  const er = k.erstellen("s1", { name: "Chef", token: "tok-chef-andenken3" }, { admin: true, kontoId: "kX" });
  assert.equal(k.event("s1", { art: "razzia" }, { admin: true }).ok, true);
  assert.ok([...k._rooms.values()][0].leute[0].andenken.has("polizei"));
  assert.ok(er.ok);
});
