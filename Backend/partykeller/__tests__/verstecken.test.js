// node --test partykeller/__tests__/*.test.js — Verstecken im Dunkeln (Runde 59): Tafel, Start, Sucher blind, Orte nur
// aus der Nähe, Finden mit Prüfung, Pfeifen, Ende; Sperren für VIP-Bereiche und Events während der Runde
const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const V = require("../verstecken");
const { createKeller } = require("../keller");

const { VERSTECK } = V;

test("Regeln: eröffnen, mitmachen, starten nur durch den Eröffner und ab zwei", () => {
  const r = V.eroeffnen(null, 1, 1000);
  assert.equal(r.ok, true);
  const v = r.v;
  assert.equal(V.eroeffnen(v, 2, 1000).ok, false, "zweite Tafel geht nicht");
  assert.equal(V.starten(v, 1, 1000).ok, false, "allein geht es nicht");
  assert.equal(V.mitmachen(v, 2).ok, true);
  assert.equal(V.mitmachen(v, 2).ok, true, "doppelt mitmachen schadet nicht");
  assert.deepEqual(v.leute, [1, 2]);
  assert.equal(V.starten(v, 2, 1000).ok, false, "nur wer eröffnet hat");
  assert.equal(V.starten(v, 1, 1000, () => 0.99).ok, true);
  assert.equal(v.sucher, 2);
  assert.equal(v.phase, "verstecken");
  assert.equal(V.mitmachen(v, 3).ok, false, "während der Runde kommt niemand dazu");
  assert.equal(V.rolle(v, 2), "sucher");
  assert.equal(V.rolle(v, 1), "versteckt");
  assert.equal(V.rolle(v, 3), null);
});

test("Regeln: Phasen nach der Zeit, Finden mit Abstand/Richtung/Ebene, Pfeifen mit Pause, Ergebnis", () => {
  const v = V.eroeffnen(null, 1, 0).v;
  V.mitmachen(v, 2);
  V.mitmachen(v, 3);
  V.starten(v, 1, 0, () => 0);
  assert.equal(v.sucher, 1);
  assert.equal(V.takt(v, VERSTECK.verstecktMs - 1).wechsel, null);
  assert.equal(V.finden(v, 1, 2, { x: 0, z: 0, r: 0 }, { x: 0, z: 3 }, 1).ok, false, "beim Verstecken findet niemand");
  assert.equal(V.pfeifen(v, 2, 1).ok, false, "beim Verstecken pfeift niemand");
  assert.equal(V.takt(v, VERSTECK.verstecktMs).wechsel, "suchen");
  const t = VERSTECK.verstecktMs + 10;
  // Sucher bei (0,0) schaut nach +z (r = 0)
  const s = { x: 0, z: 0, r: 0 };
  assert.equal(V.finden(v, 2, 3, s, { x: 0, z: 3 }, t).ok, false, "nur der Sucher findet");
  assert.equal(V.finden(v, 1, 2, s, { x: 0, z: -4 }, t).ok, false, "hinter ihm");
  assert.equal(V.finden(v, 1, 2, s, { x: 0, z: VERSTECK.pruefen.weit + 1 }, t).ok, false, "zu weit");
  assert.equal(V.finden(v, 1, 2, s, { x: 0, z: 4, e: 3 }, t).ok, false, "andere Ebene");
  assert.equal(V.pfeifen(v, 2, t).ok, true);
  const nochmal = V.pfeifen(v, 2, t + 1000);
  assert.equal(nochmal.ok, false);
  assert.ok(nochmal.warte > 15);
  assert.equal(V.pfeifen(v, 2, t + VERSTECK.pfiffMs).ok, true);
  assert.equal(V.pfeifen(v, 1, t).ok, false, "der Sucher pfeift nicht");
  const f = V.finden(v, 1, 2, s, { x: 1, z: 6 }, t);
  assert.equal(f.ok, true);
  assert.equal(f.alle, false);
  assert.equal(V.rolle(v, 2), "gefunden");
  assert.equal(V.pfeifen(v, 2, t + 60000).ok, false, "Gefundene pfeifen nicht mehr");
  assert.equal(V.finden(v, 1, 2, s, { x: 1, z: 6 }, t).ok, false, "zweimal finden geht nicht");
  assert.deepEqual(V.stand(v), { noch: 1, von: 2 });
  const g = V.finden(v, 1, 3, s, { x: -2, z: 8 }, t + 5);
  assert.equal(g.alle, true);
  assert.equal(v.phase, "ende");
  assert.equal(v.ergebnis.gewinner, "sucher");
  assert.equal(v.ergebnis.mutigster, 2);
  assert.equal(v.ergebnis.pfiffe, 2);
  assert.equal(V.takt(v, v.bis).wechsel, "zu");
});

test("Regeln: die Lampe reicht durch den Saal — gefunden wird auch aus 15 m, die Seite meldet bis finden.weit (Runde 70)", () => {
  const v = V.eroeffnen(null, 1, 0).v;
  V.mitmachen(v, 2);
  V.mitmachen(v, 3);
  V.starten(v, 1, 0, () => 0);
  V.takt(v, VERSTECK.verstecktMs);
  const t = VERSTECK.verstecktMs + 10;
  const s = { x: 0, z: 0, r: 0 };
  // was die Seite noch meldet (finden.weit, Kopf schräg vor der Lampe), lässt der Server gelten
  assert.ok(VERSTECK.pruefen.weit >= VERSTECK.finden.weit + 1);
  assert.equal(V.finden(v, 1, 2, s, { x: 1.5, z: VERSTECK.finden.weit }, t).ok, true, "am Rand der Reichweite");
  assert.equal(V.finden(v, 1, 3, s, { x: 0, z: 15 }, t + 5).ok, true, "15 m quer durch den Saal");
  assert.equal(v.phase, "ende");
  // der Sucher bekommt die Orte so weit, wie er finden kann
  assert.ok(VERSTECK.sichtNah >= VERSTECK.finden.weit);
});

test("Regeln: Zeit um → die Versteckten gewinnen; Sucher geht → ebenso; letzter Versteckter geht → Sucher", () => {
  const a = V.eroeffnen(null, 1, 0).v;
  V.mitmachen(a, 2);
  V.starten(a, 1, 0, () => 0);
  V.takt(a, VERSTECK.verstecktMs);
  assert.equal(V.takt(a, VERSTECK.verstecktMs + VERSTECK.suchMs).wechsel, "ende");
  assert.equal(a.ergebnis.gewinner, "versteckte");
  const b = V.eroeffnen(null, 1, 0).v;
  V.mitmachen(b, 2);
  V.starten(b, 1, 0, () => 0);
  const r = V.aussteigen(b, 1, 5);
  assert.equal(r.ende, true);
  assert.equal(b.ergebnis.gewinner, "versteckte");
  const c = V.eroeffnen(null, 1, 0).v;
  V.mitmachen(c, 2);
  V.mitmachen(c, 3);
  V.starten(c, 1, 0, () => 0);
  V.takt(c, VERSTECK.verstecktMs);
  V.finden(c, 1, 2, { x: 0, z: 0, r: 0 }, { x: 0, z: 2 }, VERSTECK.verstecktMs + 1);
  assert.equal(V.aussteigen(c, 3, VERSTECK.verstecktMs + 2).ende, true);
  assert.equal(c.ergebnis.gewinner, "sucher");
  // Tafel offen: der Eröffner geht → der Nächste eröffnet; der Letzte geht → Tafel zu
  const d = V.eroeffnen(null, 1, 0).v;
  V.mitmachen(d, 2);
  assert.equal(V.aussteigen(d, 1, 1).v.eroeffner, 2);
  assert.equal(V.aussteigen(d, 2, 1).v, null);
});

test("Regeln: Orte für den Sucher nur aus der Nähe, beim Verstecken gar nicht", () => {
  const v = V.eroeffnen(null, 1, 0).v;
  V.mitmachen(v, 2);
  V.mitmachen(v, 3);
  V.starten(v, 1, 0, () => 0);
  const s = { x: 0, z: 0 };
  assert.equal(V.ortFuer(v, 1, 2, s, { x: 1, z: 1 }), false, "beim Verstecken nichts");
  assert.equal(V.ortFuer(v, 2, 3, s, { x: 30, z: 1 }), true, "andere sehen alles");
  V.takt(v, VERSTECK.verstecktMs);
  assert.equal(V.ortFuer(v, 1, 2, s, { x: 5, z: 1 }), true);
  assert.equal(V.ortFuer(v, 1, 2, s, { x: VERSTECK.sichtNah + 1, z: 0 }), false);
  assert.equal(V.ortFuer(v, 1, 2, s, { x: 2, z: 0, e: 4 }), false, "andere Ebene");
  V.finden(v, 1, 2, { x: 0, z: 0, r: 0 }, { x: 0, z: 2 }, VERSTECK.verstecktMs + 1);
  assert.equal(V.ortFuer(v, 1, 2, s, { x: 40, z: 0 }), true, "Gefundene sieht man wieder");
  // die Startplätze stehen nicht aufeinander
  const plaetze = new Set(VERSTECK.plaetze.map((p) => `${p.x}|${p.z}`));
  assert.equal(plaetze.size, VERSTECK.plaetze.length);
  assert.ok(VERSTECK.plaetze.length >= VERSTECK.max - 1);
});

function aufbau() {
  let t = 10_000_000;
  const gesendet = [];
  const k = createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => t, random: () => 0 });
  const er = k.erstellen("s1", { name: "Ana", token: "tok-ana-versteck" }, {});
  k.beitreten("s2", { code: er.code, name: "Ben", token: "tok-ben-versteck" }, {});
  k.beitreten("s3", { code: er.code, name: "Cem", token: "tok-cem-versteck" }, { vip: true });
  const room = [...k._rooms.values()][0];
  return { k, room, gesendet, weiter: (ms) => { t += ms; }, jetzt: () => t, an: (s, ev) => gesendet.filter((g) => g.id === s && g.ev === ev) };
}
const tafel = (w, s) => w.k.ort(s, { x: VERSTECK.tafel.x, z: VERSTECK.tafel.z - 1, r: 0 });

test("Im Saal: Tafel, Start, Sucher blind, Orte gefiltert, Finden, VIP gesperrt, Events gesperrt, Ende", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    const [ana, ben, cem] = w.room.leute;
    // nicht an der Tafel: nichts
    w.k.ort("s1", { x: 5, z: 0, r: 0 });
    assert.equal(w.k.versteck("s1", { art: "eroeffnen" }).ok, false);
    tafel(w, "s1");
    assert.equal(w.k.versteck("s1", { art: "eroeffnen" }).ok, true);
    assert.equal(w.k.versteck("s1", { art: "starten" }).ok, false, "allein");
    tafel(w, "s2");
    tafel(w, "s3");
    assert.equal(w.k.versteck("s2", { art: "mitmachen" }).ok, true);
    assert.equal(w.k.versteck("s3", { art: "eroeffnen" }).ok, true, "eröffnen bei offener Tafel = mitmachen");
    assert.equal(w.k.versteck("s2", { art: "starten" }).ok, false, "nur der Eröffner");
    assert.equal(w.k.versteck("s1", { art: "starten" }).ok, true);
    const v = w.room.versteck;
    assert.equal(v.phase, "verstecken");
    assert.equal(v.sucher, ana.id, "random 0 → der Erste");
    assert.ok(v.nr >= 1);
    // alle stehen an der Tafel
    assert.deepEqual([ana.ort.x, ana.ort.z], [VERSTECK.sucher.x, VERSTECK.sucher.z]);
    assert.ok(Math.hypot(ben.ort.x - VERSTECK.tafel.x, ben.ort.z - VERSTECK.tafel.z) < 8);
    // der Sucher steht fest
    w.k.ort("s1", { x: 0, z: 0, r: 0 });
    assert.equal(ana.ort.x, VERSTECK.sucher.x);
    // Ben läuft weg: Cem sieht es, Ana (Sucher) nicht
    w.gesendet.length = 0;
    w.k.ort("s2", { x: -15, z: -10, r: 0 });
    assert.equal(w.an("s3", "pk:ort").length, 1);
    assert.equal(w.an("s1", "pk:ort").length, 0);
    // im Saalstand des Suchers steht Bens Ort nicht
    w.k.profil("s2", { name: "Ben" });
    const sichtAna = w.an("s1", "pk:keller").at(-1).d;
    assert.equal(sichtAna.leute.find((p) => p.id === ben.id).ort, null);
    assert.ok(sichtAna.versteck && sichtAna.versteck.phase === "verstecken");
    const sichtCem = w.an("s3", "pk:keller").at(-1).d;
    assert.ok(sichtCem.leute.find((p) => p.id === ben.id).ort);
    // Cem (VIP) darf als Versteckter nicht auf die Empore
    w.k.ort("s3", { x: 16, z: -2, r: 0, e: 2 });
    assert.equal(cem.ort.e || 0, 0);
    // Events bleiben möglich (seit Runde 61 sperrt die Runde nichts mehr für die anderen) — nur die Razzia nicht
    cem.pass = true;
    assert.doesNotMatch(String(w.k.event("s3", { art: "gewitter" }).error || ""), /Verstecken/);
    ana.admin = true;
    assert.match(w.k.event("s1", { art: "razzia" }).error, /Verstecken/);
    ana.admin = false;
    // nach 45 s wird gesucht
    w.weiter(VERSTECK.verstecktMs + 10);
    mock.timers.tick(VERSTECK.verstecktMs + 10);
    assert.equal(w.room.versteck.phase, "suchen");
    // der Sucher läuft zu Ben: in der Nähe bekommt er ihn
    w.gesendet.length = 0;
    w.k.ort("s1", { x: -15, z: -4, r: Math.PI });
    const orte = w.an("s1", "pk:orte").flatMap((g) => g.d);
    assert.ok(orte.some((o) => o.id === ben.id), "Ben in der Nähe kommt mit");
    // Fund: nur, wenn Ben vor ihm steht (Ben bei z −10, Ana schaut nach −z)
    assert.equal(w.k.versteck("s1", { art: "gefunden", person: ben.id }).ok, true);
    assert.equal(w.an("s3", "pk:partyfx").some((g) => g.d.art === "versteckGefunden" && g.d.id === ben.id), true);
    // Cem pfeift (zweimal schnell: einmal zählt)
    assert.equal(w.k.versteck("s3", { art: "pfeifen" }).ok, true);
    assert.equal(w.k.versteck("s3", { art: "pfeifen" }).ok, false);
    assert.equal(w.an("s1", "pk:partyfx").filter((g) => g.d.art === "pfiff").length, 1);
    // Zeit um: die Versteckten gewinnen, danach ist die Tafel wieder zu
    w.weiter(VERSTECK.suchMs);
    mock.timers.tick(VERSTECK.suchMs);
    assert.equal(w.room.versteck.phase, "ende");
    assert.equal(w.room.versteck.ergebnis.gewinner, "versteckte");
    assert.equal(w.room.versteck.ergebnis.mutigster, cem.id);
    w.weiter(VERSTECK.endeMs + 10);
    mock.timers.tick(VERSTECK.endeMs + 10);
    assert.equal(w.room.versteck, null);
    // nach der Runde: wieder auf die Empore
    w.k.ort("s3", { x: 16, z: -2, r: 0, e: 2 });
    assert.equal(cem.ort.e, 2);
  } finally {
    mock.timers.reset();
  }
});

// Runde 61 (Nutzer 2.12.2026: „es könnte alle beeinflussen, die nicht dran teilnehmen“)
test("Wer nicht mitspielt, bekommt von der Runde nichts ab: keine Meldungen, keine Pfiffe, keine Sperre am Pult", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    const code = w.room.code;
    w.k.beitreten("s4", { code, name: "Dia", token: "tok-dia-versteck" }, {});
    const [ana, ben, cem, dia] = w.room.leute;
    // Dia legt auf und tanzt irgendwo — sie spielt nicht mit
    assert.equal(w.k.party("s4", { art: "dj" }).ok, true);
    w.k.ort("s4", { x: 0, z: -11.5, r: 0 });
    for (const s of ["s1", "s2", "s3"]) tafel(w, s);
    w.gesendet.length = 0;
    assert.equal(w.k.versteck("s1", { art: "eroeffnen" }).ok, true);
    // die Einladung an die Tafel bekommen alle — auch Dia
    assert.equal(w.an("s4", "pk:hinweis").length, 1);
    w.k.versteck("s2", { art: "mitmachen" });
    w.k.versteck("s3", { art: "mitmachen" });
    w.gesendet.length = 0;
    assert.equal(w.k.versteck("s1", { art: "starten" }).ok, true);
    assert.equal(w.an("s2", "pk:hinweis").some((g) => /Licht aus/.test(g.d.text)), true, "Mitspielende erfahren es");
    assert.equal(w.an("s4", "pk:hinweis").length, 0, "Dia nicht");
    // Dias Ort fasst der Start nicht an, und sie sieht weiter alle Orte
    assert.deepEqual([dia.ort.x, dia.ort.z], [0, -11.5]);
    w.gesendet.length = 0;
    w.k.ort("s2", { x: -15, z: -10, r: 0 });
    assert.equal(w.an("s4", "pk:ort").length, 1, "Unbeteiligte sehen Versteckte ganz normal");
    // das Pult bleibt frei: Drop und „Dach auf“ scheitern nicht mehr am Verstecken
    for (const art of ["drop", "flug"]) assert.doesNotMatch(String(w.k.party("s4", { art }).error || ""), /Verstecken/);
    assert.doesNotMatch(String(w.k.event("s4", { art: "wuerfel" }).error || ""), /Verstecken/);
    // Suchen, Fund, Pfiff, Ende: alles geht an Ana, Ben, Cem — nichts davon an Dia
    w.weiter(VERSTECK.verstecktMs + 10);
    mock.timers.tick(VERSTECK.verstecktMs + 10);
    assert.equal(w.room.versteck.phase, "suchen");
    w.gesendet.length = 0;
    w.k.ort("s1", { x: -15, z: -4, r: Math.PI });
    assert.equal(w.k.versteck("s1", { art: "gefunden", person: ben.id }).ok, true);
    assert.equal(w.k.versteck("s3", { art: "pfeifen" }).ok, true);
    w.weiter(VERSTECK.suchMs);
    mock.timers.tick(VERSTECK.suchMs);
    assert.equal(w.room.versteck.phase, "ende");
    const nurRunde = (g) => (g.ev === "pk:hinweis" && /gefunden|Licht an|sucht jetzt|Zeit um/.test(g.d.text)) || (g.ev === "pk:partyfx" && ["pfiff", "versteckGefunden"].includes(g.d.art));
    assert.equal(w.gesendet.filter((g) => g.id === "s4" && nurRunde(g)).length, 0, "nichts für Dia");
    for (const s of ["s1", "s2", "s3"]) assert.ok(w.gesendet.filter((g) => g.id === s && nurRunde(g)).length >= 3, `${s} bekommt Fund, Pfiff und Ergebnis`);
    void ana;
    void cem;
  } finally {
    mock.timers.reset();
  }
});

test("Maße und Zeiten wie im Browser (Partykeller/verstecken.js)", async () => {
  const F = await import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/verstecken.js")).href);
  assert.deepEqual(F.VERSTECK, VERSTECK);
});
