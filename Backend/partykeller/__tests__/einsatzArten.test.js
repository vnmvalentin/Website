// node --test partykeller/__tests__/*.test.js — Geheimnisse: Feuer mit der Kippe am Sofa → Feuerwehr (29.11.2026),
// Sturz von der VIP-Empore an der losen Stelle des Geländers → Krankenwagen (30.11.2026; vorher: volltrunken; bis zum
// Abend desselben Tags lag die Stelle an der Brücke über dem Eingang); beide laufen wie die Razzia ab und halten Pause
// voneinander
const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const { createKeller, FEUER_VOR_MS, SANI_VOR_MS, EINSATZ_PAUSE_MS, RAUSCH_MAX, LOSE, ABSTURZ_MS } = require("../keller");

function aufbau() {
  let t = 10_000_000;
  const gesendet = [];
  const k = createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => t, random: () => 0.5 });
  const er = k.erstellen("s1", { name: "Ana", token: "tok-ana-einsatz" }, {});
  k.beitreten("s2", { code: er.code, name: "Ben", token: "tok-ben-einsatz" }, {});
  return { k, gesendet, weiter: (ms) => { t += ms; }, fx: (art) => gesendet.filter((g) => g.id === "s2" && g.ev === "pk:partyfx" && g.d.art === art) };
}

test("Feuer: Kippe am Sofa → es brennt, Feuerwehr kommt; woanders nichts; danach Pause", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    w.k.ort("s1", { x: -22.4, z: 11.2, r: 0 });
    assert.equal(w.k.nehmen("s1", { ding: 8 }).ok, true, "Kippe am Aschenbecher");
    w.k.ort("s1", { x: -5, z: 0, r: 0 });
    w.weiter(3000);
    w.k.ding("s1");
    assert.equal(w.fx("feuer").length, 0, "mitten im Saal brennt nichts");
    w.k.ort("s1", { x: -17.6, z: -0.4, r: -Math.PI / 2 });
    w.weiter(3000);
    w.k.ding("s1");
    assert.equal(w.fx("feuer").length, 1, "am Sofa");
    mock.timers.tick(FEUER_VOR_MS + 10);
    const e = w.fx("razzia");
    assert.equal(e.length, 1);
    assert.equal(e[0].d.einsatz, "feuerwehr");
    // gleich noch einmal: Pause
    w.weiter(5000);
    w.k.ding("s1");
    assert.equal(w.fx("feuer").length, 1, "keine zweite Feuerwehr in der Pause");
  } finally {
    mock.timers.reset();
  }
});

test("Volltrunken holt keinen Krankenwagen mehr (seit 30.11.2026: zu leicht)", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    const p = [...w.k._rooms.values()][0].leute[0];
    p.rausch = { stufe: RAUSCH_MAX - 0.5, seit: 10_000_000 };
    p.glas = { art: "kurzer", rest: 1 };
    w.k.ort("s1", { x: 14, z: 0, r: 0 });
    w.weiter(4000);
    assert.equal(w.k.schluck("s1").ok, true);
    mock.timers.tick(SANI_VOR_MS + ABSTURZ_MS + 10);
    assert.equal(w.fx("umgekippt").length, 0);
    assert.equal(w.fx("razzia").length, 0);
  } finally {
    mock.timers.reset();
  }
});

/** Ana steht (als VIP) oben auf der Empore am hinteren Geländer (zur Bühne), über x. */
const amHinterenGelaender = (w, x = 14.3) => w.k.ort("s1", { x, z: LOSE.kante, r: Math.PI, e: 2 });

test("Lose Stelle an der VIP-Empore → Sturz in den Saal, liegen, Krankenwagen; die Razzia des Betreibers bleibt Polizei", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    const ana = [...w.k._rooms.values()][0].leute[0];
    ana.vip = true;
    // unten im Saal unter der Stelle: nichts
    w.k.ort("s1", { x: 14.2, z: -8.3, r: 0 });
    assert.equal(w.k.absturz("s1").ok, false);
    // oben am selben Geländer, aber an einer festen Stelle: nichts
    amHinterenGelaender(w, 17);
    assert.equal(w.k.absturz("s1").ok, false);
    assert.equal(w.fx("absturz").length, 0);
    // die alte Stelle an der Brücke über dem Eingang hält jetzt auch
    w.k.ort("s1", { x: 10.4, z: 11.5, r: Math.PI, e: 2 });
    assert.equal(w.k.absturz("s1").ok, false);
    // an der losen Stelle: Sturz — alle sehen ihn, man steht danach unten im Saal
    amHinterenGelaender(w);
    assert.equal(ana.ort.e, 2);
    const r = w.k.absturz("s1");
    assert.equal(r.ok, true);
    const fall = w.fx("absturz");
    assert.equal(fall.length, 1);
    assert.equal(fall[0].d.id, ana.id);
    assert.ok(fall[0].d.x > LOSE.x0 && fall[0].d.x < LOSE.x1);
    assert.equal(ana.ort.e, 0);
    assert.equal(ana.ort.z, LOSE.landung);
    const liegt = w.fx("umgekippt");
    assert.equal(liegt.length, 1);
    assert.equal(liegt[0].d.ab - fall[0].d.ab, ABSTURZ_MS, "liegt ab dem Aufprall");
    assert.deepEqual(liegt[0].d.ziel, { x: ana.ort.x, z: LOSE.landung });
    // der Krankenwagen kommt erst nach dem Aufprall und der Wartezeit
    mock.timers.tick(ABSTURZ_MS + SANI_VOR_MS - 50);
    assert.equal(w.fx("razzia").length, 0);
    mock.timers.tick(100);
    const e = w.fx("razzia");
    assert.equal(e.length, 1);
    assert.equal(e[0].d.einsatz, "sanitaeter");
    assert.equal(e[0].d.patient, ana.id);
    assert.ok(EINSATZ_PAUSE_MS >= 60_000);
    // gleich noch einmal oben: Das Geländer hält (Pause), niemand stürzt
    amHinterenGelaender(w);
    const nochmal = w.k.absturz("s1");
    assert.equal(nochmal.ok, true);
    assert.equal(nochmal.haelt, true);
    assert.equal(w.fx("absturz").length, 1);
  } finally {
    mock.timers.reset();
  }
  const v = aufbau();
  [...v.k._rooms.values()][0].leute[0].admin = true;
  assert.equal(v.k.event("s1", { art: "razzia" }, { admin: true }).ok, true);
  assert.equal(v.fx("razzia")[0].d.einsatz, "polizei");
});

test("Empore ohne Pass: das Geländer bleibt, wie es ist", () => {
  const w = aufbau();
  const ana = [...w.k._rooms.values()][0].leute[0];
  // (hinauf käme man ohne Pass gar nicht — hier steht man trotzdem oben)
  ana.ort = { x: 14.3, z: LOSE.kante, r: Math.PI, e: 2 };
  assert.equal(w.k.absturz("s1").ok, false);
  assert.equal(w.fx("absturz").length, 0);
});

test("Maße der losen Stelle und Dauer des Sturzes wie im Browser (absturz.js)", async () => {
  const F = await import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/absturz.js")).href);
  assert.deepEqual(F.LOSE, LOSE);
  assert.equal(Math.round(F.ABSTURZ.s * 1000), ABSTURZ_MS);
  const E = await import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/ebenen.js")).href);
  // die Kante ist der hintere Rand der begehbaren Empore über der Bar; das Stück beginnt am Eckpfosten (Geländer 8 cm
  // innen auf dem Boden) und lässt davor mindestens einen halben Meter, auf dem man stehen und drücken kann
  const empore = E.OBEN[2].find((f) => f.z0 === LOSE.kante);
  assert.ok(empore, "Empore mit z0 = kante");
  assert.ok(Math.abs(LOSE.x0 - (E.EMPORE.x0 + 0.08)) < 0.005, "Eckpfosten");
  assert.ok(LOSE.x0 < empore.x0 && LOSE.x1 - 0.08 - empore.x0 >= 0.5);
  // man landet im Saal hinter der Empore — nicht in der Bar, nicht im rechten Käfig samt Treppe
  assert.ok(LOSE.landung < E.EMPORE.z0 - 0.5);
  const kaefig = E.KAEFIGE[0];
  assert.ok(LOSE.landung > kaefig.z + E.KAEFIG.radius + E.KAEFIG.treppe + 0.5 || LOSE.x0 + 0.3 > kaefig.x + 1.5);
  // Wer davor steht und gegen das Geländer läuft, drückt; wer daneben steht oder seitlich läuft, nicht
  assert.equal(F.drueckt(14.3, LOSE.kante, 0, -1), true);
  assert.equal(F.drueckt(14.3, LOSE.kante, -1, 0), false);
  assert.equal(F.drueckt(16.5, LOSE.kante, 0, -1), false);
  assert.equal(F.drueckt(14.3, LOSE.kante + 1, 0, -1), false);
});
