// node --test partykeller/__tests__/*.test.js — der Aufzug (Runde 59: er fährt wirklich; Runde 60: man läuft selbst
// hinein): rufen öffnet die Tür, nur wer in der Kabine steht, fährt mit, bei der Abfahrt stehen die Mitfahrenden an
// derselben Stelle der Kabine der Ziel-Etage; eine Kabine je Saal; ab fünf Leuten bleibt sie stecken (GEHEIMNIS), der
// Notruf antwortet nur dann.
const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const { createKeller } = require("../keller");
const A = require("../aufzug");

function aufbau(n = 2) {
  let t = 20_000_000;
  const gesendet = [];
  const k = createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => t, random: () => 0.5 });
  const er = k.erstellen("s0", { name: "P0", token: "tok-aufzug-0" }, {});
  for (let i = 1; i < n; i += 1) k.beitreten(`s${i}`, { code: er.code, name: `P${i}`, token: `tok-aufzug-${i}` }, {});
  const room = [...k._rooms.values()][0];
  // in kleinen Schritten: Wecker sollen die Zeit sehen, zu der sie gestellt waren (nicht das Ende des Sprungs)
  const weiter = (ms) => {
    for (let rest = ms; rest > 0; rest -= 20) {
      const d = Math.min(20, rest);
      t += d;
      mock.timers.tick(d);
    }
  };
  return { k, room, gesendet, weiter, jetzt: () => t, fx: (art, an = "s0") => gesendet.filter((g) => g.id === an && g.ev === "pk:partyfx" && g.d.art === art), stand: () => gesendet.filter((g) => g.id === "s0" && g.ev === "pk:partyfx" && g.d.art === "aufzug").at(-1)?.d.z };
}
/** Person i steht an Etage e an der Stelle (la, ld) relativ zur Tür (ld > 0: in der Kabine). */
const stelle = (w, i, e, la, ld) => {
  const o = A.zuWelt(e, la, ld);
  return w.k.ort(`s${i}`, { x: o.x, z: o.z, r: 0, e });
};
const mitUhr = (fn) => () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    fn();
  } finally {
    mock.timers.reset();
  }
};

test("Rufen öffnet die Tür; nur wer in der Kabine steht, fährt mit — an derselben Stelle der Kabine oben; unterwegs kein zweiter Start", mitUhr(() => {
  const w = aufbau(3);
  const [p0, p1, p2] = w.room.leute;
  stelle(w, 0, 0, 0, -1.2);
  stelle(w, 1, 0, 0.3, -2.0); // wartet davor und bleibt davor
  w.k.ort("s2", { x: 0, z: 0, r: 0 });
  assert.equal(w.k.aufzug("s0", { nach: 3 }).ok, false, "von draußen lässt sich keine Etage wählen");
  assert.deepEqual(w.k.aufzug("s0", { art: "ruf" }), { ok: true, offen: true });
  const z0 = w.stand();
  assert.equal(z0.wo, 0);
  assert.equal(A.tuerBei(z0, 0, w.jetzt()), 0);
  w.weiter(A.AUFZUG_FAHRT.auf * 1000);
  assert.equal(A.tuerBei(z0, 0, w.jetzt()), 1, "nach auf Sekunden ganz offen");
  assert.equal(A.tuerBei(z0, 3, w.jetzt()), 0, "die Türen der anderen Etagen bleiben zu");
  // hineinlaufen (auch im Untergeschoss gäbe es dort sonst keine Fläche) und wählen
  stelle(w, 0, 0, 0.5, 1.4);
  assert.ok(A.inKabine(0, p0.ort.x, p0.ort.z));
  const r = w.k.aufzug("s0", { nach: 3 });
  assert.equal(r.ok, true);
  let z = w.stand();
  assert.equal(z.fahrt.leute, null, "wer mitfährt, steht erst fest, wenn die Tür zu ist");
  assert.equal(z.fahrt.zu, A.AUFZUG_FAHRT.zu * 1000);
  assert.equal(w.k.aufzug("s2", { art: "ruf" }).ok, false);
  w.weiter(z.fahrt.los - w.jetzt());
  z = w.stand();
  assert.deepEqual(z.fahrt.leute, [p0.id]);
  assert.equal(z.fahrt.stecken, false);
  assert.equal(z.fahrt.an - z.fahrt.los, A.fahrtMs(0, 3));
  // sofort in der Kabine oben, gleiche Stelle relativ zur Tür
  assert.equal(p0.ort.e, 3);
  const l = A.zuLokal(3, p0.ort.x, p0.ort.z);
  assert.ok(Math.abs(l.la - 0.5) < 0.02 && Math.abs(l.ld - 1.4) < 0.02, JSON.stringify(l));
  assert.equal(p1.ort.e || 0, 0, "wer davor wartete, steht noch unten");
  assert.ok(w.gesendet.some((g) => g.id === "s2" && (g.ev === "pk:ort" || g.ev === "pk:orte")), "die anderen erfahren die neue Stelle");
  // eine verspätete Meldung von unten zählt nicht; in der Kabine darf man sich bewegen
  w.k.ort("s0", { x: 17.5, z: 12.6, r: 0, e: 0 });
  assert.equal(p0.ort.e, 3);
  stelle(w, 0, 3, -0.4, 2.0);
  assert.ok(Math.abs(A.zuLokal(3, p0.ort.x, p0.ort.z).ld - 2.0) < 0.02);
  // Ankunft: Tür oben geht auf, unten bleibt sie zu; die Kabine steht jetzt oben
  w.weiter(z.fahrt.an - w.jetzt() + 1);
  z = w.stand();
  assert.equal(z.wo, 3);
  assert.equal(z.fahrt, null);
  w.weiter(A.AUFZUG_FAHRT.auf * 1000);
  assert.equal(A.tuerBei(z, 3, w.jetzt()), 1);
  assert.equal(A.tuerBei(z, 0, w.jetzt()), 0);
  // unten rufen: die Kabine kommt (die Tür oben schließt erst), der Mitfahrer von eben fährt wieder mit hinunter
  assert.equal(w.k.aufzug("s1", { art: "ruf" }).ok, true);
  z = w.stand();
  assert.equal(z.fahrt.nach, 0);
  w.weiter(z.fahrt.los - w.jetzt());
  assert.equal(p0.ort.e, 0, "wer in der Kabine stehen bleibt, fährt mit");
  assert.equal(p2.ort.e || 0, 0);
}));

test("Die Tür geht von selbst zu — außer es steht jemand in der Kabine; eine leere Kabine fährt mit geschlossener Tür sofort los", mitUhr(() => {
  const w = aufbau(2);
  stelle(w, 0, 0, 0, -1);
  w.k.aufzug("s0", { art: "ruf" });
  const z = w.stand();
  w.weiter(A.AUFZUG_FAHRT.offenMs + A.AUFZUG_FAHRT.zu * 1000 + 50);
  assert.equal(A.tuerBei(w.stand(), 0, w.jetzt()), 0, "niemand drin: zu");
  assert.equal(w.stand().rev, z.rev, "ohne neue Meldung");
  // von oben rufen: Tür war zu → Abfahrt ohne Warten, niemand fährt mit
  stelle(w, 1, 3, 0, -1);
  assert.equal(w.k.aufzug("s1", { art: "ruf" }).ok, true);
  let f = w.stand().fahrt;
  assert.equal(f.zu, 0);
  assert.deepEqual(f.leute, []);
  w.weiter(f.an - w.jetzt() + 1);
  // oben einsteigen und stehen bleiben: die Tür bleibt offen
  stelle(w, 1, 3, 0, 1.5);
  w.weiter(A.AUFZUG_FAHRT.offenMs + 4000);
  assert.equal(A.tuerBei(w.stand(), 3, w.jetzt()), 1, "jemand drin: offen");
  // die eigene Etage wählen heißt „Tür auf“
  assert.deepEqual(w.k.aufzug("s1", { nach: 3 }), { ok: true, offen: true });
  f = w.stand().fahrt;
  assert.equal(f, null);
}));

test("Untergeschoss: die Kabine liegt im Schacht außerhalb der Lobby — dort hinein darf man, daneben nicht", () => {
  const w = aufbau(1);
  const [p0] = w.room.leute;
  stelle(w, 0, 4, 0, 1.5);
  assert.ok(A.inKabine(4, p0.ort.x, p0.ort.z));
  assert.equal(p0.ort.e, 4);
  // neben dem Schacht (hinter der Lobby-Wand) gibt es keine Fläche: zurück in die Lobby
  w.k.ort("s0", { x: 14.0, z: 21.5, r: 0, e: 4 });
  assert.ok(p0.ort.z <= 19.11, String(p0.ort.z));
});

test("Unsinn: unbekannte Etage, ohne an der Tür zu stehen", () => {
  const w = aufbau(1);
  w.k.ort("s0", { x: 0, z: 0, r: 0 });
  assert.equal(w.k.aufzug("s0", { art: "ruf" }).ok, false);
  assert.equal(w.k.aufzug("s0", { nach: 3 }).ok, false);
  stelle(w, 0, 0, 0, 1);
  assert.equal(w.k.aufzug("s0", { nach: 7 }).ok, false);
});

test("GEHEIMNIS: ab fünf Leuten bleibt die Kabine stecken, der Notruf antwortet nur dann; danach zehn Minuten Ruhe", mitUhr(() => {
  const w = aufbau(5);
  w.k.ort("s0", { x: 15, z: 12.6, r: 0 });
  w.k.aufzug("s0", { art: "ruf" });
  w.weiter(1000);
  for (let i = 0; i < 5; i += 1) stelle(w, i, 0, -0.6 + (i % 3) * 0.6, 0.8 + Math.floor(i / 3));
  assert.equal(w.k.aufzug("s0", { nach: 3 }).ok, true);
  w.weiter(w.stand().fahrt.los - w.jetzt());
  const f = w.stand().fahrt;
  assert.equal(f.leute.length, 5);
  assert.equal(f.stecken, true);
  assert.equal(f.an - f.los, A.fahrtMs(0, 3, true));
  const s = A.steckZeit(f);
  w.k.aufzug("s1", { art: "notruf" });
  assert.equal(w.fx("aufzugNotruf", "s1").length, 0, "vor dem Steckenbleiben antwortet niemand");
  w.weiter(s.ab - w.jetzt() + 500);
  w.k.aufzug("s1", { art: "notruf" });
  assert.equal(w.fx("aufzugNotruf", "s3").length, 1, "die Antwort hören alle in der Kabine");
  w.k.aufzug("s1", { art: "notruf" });
  assert.equal(w.fx("aufzugNotruf", "s3").length, 1, "nicht im Sekundentakt");
  w.weiter(f.an - w.jetzt() + 1);
  assert.equal(w.stand().wo, 3);
  // gleich wieder zu fünft hinunter: kein zweites Mal
  assert.equal(w.k.aufzug("s0", { nach: 0 }).ok, true);
  w.weiter(w.stand().fahrt.los - w.jetzt());
  assert.equal(w.stand().fahrt.leute.length, 5);
  assert.equal(w.stand().fahrt.stecken, false);
}));

test("Wer später kommt, sieht im Saalstand, wo die Kabine steht", mitUhr(() => {
  const w = aufbau(1);
  stelle(w, 0, 0, 0, -1);
  w.k.aufzug("s0", { art: "ruf" });
  const er = w.k.beitreten("s9", { code: w.room.code, name: "Spät", token: "tok-aufzug-spaet" }, {});
  assert.equal(er.ok, true);
  const sicht = w.gesendet.filter((g) => g.id === "s9" && g.ev === "pk:keller").at(-1).d;
  assert.equal(sicht.aufzug.wo, 0);
  assert.ok(sicht.aufzug.offen.bis > w.jetzt());
}));

test("Werte und Rechnungen wie im Browser (aufzug.js)", async () => {
  const F = await import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/aufzug.js")).href);
  assert.deepEqual(F.AUFZUG_FAHRT, A.AUFZUG_FAHRT);
  assert.deepEqual(F.ETAGE_HOCH, A.ETAGE_HOCH);
  assert.deepEqual(F.AUFZUG_KABINE, A.AUFZUG_KABINE);
  assert.deepEqual(F.AUFZUG_HALTE, A.AUFZUG_HALTE);
  assert.deepEqual(F.AUFZUG_ETAGEN, A.AUFZUG_ETAGEN);
  assert.equal(F.AUFZUG_RUF_NAH, A.AUFZUG_RUF_NAH);
  for (const [v, n] of [[0, 3], [3, 4], [4, 0]]) for (const st of [false, true]) assert.equal(F.fahrtMs(v, n, st), A.fahrtMs(v, n, st));
  for (const e of A.AUFZUG_ETAGEN) {
    for (const [x, z] of [[17, 12.5], [16.2, 12.6], [17.5, 14.2], [0, 0]]) {
      assert.deepEqual(F.zuLokal(e, x, z), A.zuLokal(e, x, z));
      assert.equal(F.inKabine(e, x, z), A.inKabine(e, x, z));
    }
    assert.deepEqual(F.umsetzen(e, 3, { x: 17, z: 13, r: 1 }), A.umsetzen(e, 3, { x: 17, z: 13, r: 1 }));
  }
  // Tür und Stand: Fahrt aus offener Tür, im Browser und im Server gleich gerechnet
  const Z = { wo: 0, offen: { ab: 1000, bis: 9000 }, fahrt: null };
  const fahrt = A.abfahrt(A.planeFahrt(Z, 3000, 3), [1, 2, 3, 4, 5], null);
  const Z2 = { wo: 0, offen: null, fahrt };
  for (const t of [900, 1500, 2500, 3000, 3600, 4300, 9000, 9600, 20000, fahrt.an - 1, fahrt.an + 400, fahrt.an + 5000]) {
    for (const e of [0, 3, 4]) {
      assert.equal(F.tuerBei(Z, e, t), A.tuerBei(Z, e, t));
      assert.equal(F.tuerBei(Z2, e, t), A.tuerBei(Z2, e, t));
    }
    assert.deepEqual(F.standBei(Z2, t), A.standBei(Z2, t));
  }
  assert.equal(fahrt.stecken, true);
  // Stand der Fahrt im Browser: steckt genau dann, wenn der Server den Notruf annimmt
  const s = A.steckZeit(fahrt);
  assert.equal(F.fahrtStand(fahrt, s.ab + 50).phase, "steckt");
  assert.notEqual(F.fahrtStand(fahrt, s.ab - 50).phase, "steckt");
  assert.notEqual(F.fahrtStand(fahrt, s.bis + 50).phase, "steckt");
  assert.equal(F.fahrtStand(fahrt, fahrt.an), null);
  assert.ok(Math.abs(F.fahrtStand(fahrt, fahrt.an - 1).hoehe - 9.82) < 1e-3, "am Ende oben");
  assert.equal(F.kabineBei(Z2, fahrt.los - 1), 0);
  assert.equal(F.kabineBei(Z2, fahrt.los), 3);
});

// (Runde 60, gehört thematisch zur Bar: steht hier, weil der Strang dieselbe Runde war)
test("Trichter: allein geht er nicht — aber man kann ihn wieder wegstecken; andere Gläser nicht", () => {
  const w = aufbau(1);
  const [p0] = w.room.leute;
  w.k.ort("s0", { x: 18.5, z: -2, r: 0 }); // an der Bar
  const r = w.k.trinken("s0", { art: "trichter" });
  assert.equal(r.ok, true, JSON.stringify(r));
  const allein = w.k.schluck("s0", {});
  assert.equal(allein.ok, false);
  assert.match(allein.error, /Mit R/);
  assert.equal(w.k.trinken("s0", { art: "bier" }).ok, false, "mit Trichter in der Hand gibt es nichts anderes");
  assert.deepEqual(w.k.schluck("s0", { weg: true }), { ok: true, weg: true });
  assert.equal(p0.glas, null);
  assert.ok(w.gesendet.some((g) => g.ev === "pk:glas" && g.d.id === p0.id && g.d.glas === null));
  assert.equal(w.k.schluck("s0", { weg: true }).ok, false);
});
