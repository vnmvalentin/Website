// node --test partykeller/__tests__/*.test.js — Geisterbahn auf der Festwiese (Runde 71): zu zweit in einen Wagen,
// fester Takt, unterwegs zählen Ortsmeldungen nicht, danach am Ausstieg; Werte gleich mit dem Browser
// (Frontend geisterbahn.js); die Strecke passt in die Räume, und die Wagen kommen sich nie in die Quere.
const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const { createKeller } = require("../keller");
const G = require("../geisterbahn");

const frontend = () => import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/geisterbahn.js")).href);

function aufbau(n = 3, t0 = 30_000_000) {
  let t = t0;
  const gesendet = [];
  const k = createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => t, random: () => 0.5 });
  const er = k.erstellen("s0", { name: "P0", token: "tok-geist-0" }, {});
  for (let i = 1; i < n; i += 1) k.beitreten(`s${i}`, { code: er.code, name: `P${i}`, token: `tok-geist-${i}` }, {});
  return { k, room: [...k._rooms.values()][0], gesendet, weiter: (ms) => (t += ms), jetzt: () => t, fx: (art, an = "s0") => gesendet.filter((g) => g.id === an && g.ev === "pk:partyfx" && g.d.art === art) };
}

test("Geisterbahn: zu zweit in denselben Wagen, der Dritte in den nächsten; fester Takt; danach am Ausstieg", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau(3);
    for (let i = 0; i < 3; i += 1) w.k.ort(`s${i}`, { x: G.KASSE.x - 0.5 + i * 0.5, z: G.KASSE.z, r: 0 });
    const t0 = w.jetzt();
    const a = w.k.geister("s0");
    const b = w.k.geister("s1");
    const c = w.k.geister("s2");
    assert.equal(a.ok && b.ok && c.ok, true);
    assert.equal(a.ab, b.ab);
    assert.deepEqual([a.platz, b.platz], [0, 1]);
    assert.equal(c.ab, a.ab + G.TAKT.abstand * 1000, "der Dritte fährt im nächsten Wagen");
    assert.equal(a.ab % (G.TAKT.abstand * 1000), 0, "Abfahrt im Takt");
    assert.ok(a.ab >= w.jetzt() + G.TAKT.vorlauf * 1000);
    assert.equal(a.bis - a.ab, G.TAKT.fahrt * 1000);
    assert.equal(a.ein, Math.max(w.jetzt(), a.ab - G.STEH_S * 1000));
    assert.equal(a.wagen, G.wagenFuer(a.ab));
    assert.notEqual(c.wagen, a.wagen);
    assert.equal(w.fx("geister", "s2").length, 3, "alle sehen, wer einsteigt");
    // noch einmal E: kein zweiter Platz
    const nochmal = w.k.geister("s0");
    assert.equal(nochmal.schon, true);
    assert.equal(w.room.geisterFahrten.find((f) => f.ab === a.ab).leute.length, 2);
    // unterwegs zählen Ortsmeldungen nicht
    const p0 = w.room.leute[0];
    const vorher = { ...p0.ort };
    w.weiter(a.ab - w.jetzt() + 40_000);
    w.k.ort("s0", { x: 40, z: -25, r: 0 });
    assert.deepEqual([p0.ort.x, p0.ort.z], [vorher.x, vorher.z]);
    // nach der Fahrt (die Uhr der Zeitgeber läuft ab dem Einsteigen): am Ausstieg, Platz 1 daneben
    mock.timers.tick(a.bis - t0 - 10);
    assert.ok(p0.geister, "kurz vor dem Ende sitzt man noch");
    mock.timers.tick(15);
    assert.equal(p0.geister, null);
    assert.ok(Math.hypot(p0.ort.x - G.AUS.x, p0.ort.z - G.AUS.z) < 0.1);
    const p1 = w.room.leute[1];
    assert.ok(Math.abs(p1.ort.x - (G.AUS.x + 0.9)) < 0.1);
  } finally {
    mock.timers.reset();
  }
});

test("Geisterbahn: nur an der Kasse, nicht aus dem Riesenrad heraus", () => {
  const w = aufbau(1);
  w.k.ort("s0", { x: 40, z: -25, r: 0 });
  const r = w.k.geister("s0");
  assert.equal(r.ok, false);
  assert.match(r.error, /Kasse/);
  assert.equal(w.room.leute[0].geister || null, null);
  // wer im Riesenrad sitzt, steigt nicht nebenbei in die Geisterbahn
  w.k.ort("s0", { x: G.KASSE.x, z: G.KASSE.z, r: 0 });
  w.room.leute[0].rad = { bis: w.jetzt() + 60_000 };
  const rad = w.k.geister("s0");
  assert.equal(rad.ok, false);
  assert.match(rad.error, /Riesenrad/);
});

test("Geisterbahn: knapp vor der Abfahrt kommt man in den nächsten Wagen; wer schon drin sitzt, sitzt ab `ein`", () => {
  const A = G.TAKT.abstand * 1000;
  // eine Sekunde vor einer Abfahrt
  const t = 1000 * A - 1000;
  const p = G.platz([], t);
  assert.equal(p.ab, 1001 * A);
  assert.equal(p.ein, p.ab - G.STEH_S * 1000);
  // volle Wagen werden übersprungen
  const voll = G.platz([{ ab: 1001 * A, leute: [1, 2] }], t);
  assert.equal(voll.ab, 1002 * A);
  assert.equal(voll.platz, 0);
});

test("Geisterbahn: Werte und Platzvergabe gleich mit dem Browser", async () => {
  const F = await frontend();
  assert.deepEqual(F.TAKT, G.TAKT);
  assert.equal(F.RUNDE_S, G.RUNDE_S);
  assert.equal(F.STEH_S, G.STEH_S);
  assert.deepEqual([F.GEISTER.kasse.stand.x, F.GEISTER.kasse.stand.z, F.GEISTER.kasse.nah], [G.KASSE.x, G.KASSE.z, G.KASSE.nah]);
  assert.deepEqual(F.GEISTER.aus, G.AUS);
  for (const t of [30_000_000, 30_017_400, 30_034_999, 31_234_567]) {
    for (const fahrten of [[], [{ ab: Math.ceil((t + 2500) / 35000) * 35000, leute: [7] }], [{ ab: Math.ceil((t + 2500) / 35000) * 35000, leute: [7, 8] }]]) {
      assert.deepEqual(F.geisterPlatz(fahrten, t), G.platz(fahrten, t), `${t}`);
    }
  }
});

test("Geisterbahn: die Fahrt passt in den Takt, endet am Ausstieg, und der Wagen hat überall Luft zu den Wänden", async () => {
  const F = await frontend();
  const P = F.fahrplan();
  // gut drei Minuten; der Wagen hält vor der Freigabe noch mindestens 1,5 s am Ausstieg
  assert.ok(P.dauer > 150 && P.dauer <= F.TAKT.fahrt - 1.5, `Fahrt ${P.dauer.toFixed(1)} s`);
  assert.ok(F.STEH_S >= 10, "Zeit zum Einsteigen");
  const e = F.strecke().ende;
  assert.ok(Math.hypot(e.x - F.AUSSTIEG.x, e.z - F.AUSSTIEG.z) < 0.02 && Math.abs(e.y - F.GEISTER.boden) < 1e-6);
  // alle Schreck-Marken da und in der Reihenfolge der Strecke (Runde 73: neue Strecke)
  const folge = ["ab", "tuerA", "aufzugA", "sacken", "unten", "fenster", "blitzHalt", "fensterGeist", "spiegel", "spiegelGeist", "wirbel", "spinne", "quetsch", "quetschHalt", "gruft", "fledermaus", "sensenmann", "sense", "falsch", "falschHalt", "aufzugB", "stillstand", "oben", "tuerB", "finale", "draussen"];
  for (const n of folge) assert.ok(Number.isFinite(P.marken[n]), n);
  for (let i = 1; i < folge.length; i += 1) assert.ok(P.marken[folge[i]] >= P.marken[folge[i - 1]], folge[i]);
  // unter der Erde: jeder Punkt des Wagens (1,9 × 1,56 m, samt Drehung zur Seite) mindestens 30 cm von jeder Wand, nie außerhalb der Räume
  const W = F.waende();
  for (let tau = 0; tau < P.dauer; tau += 0.1) {
    const st = F.standBei(tau);
    const p = F.streckeBei(st.s);
    if (p[1] > F.GEISTER.tief + 0.1) continue;
    const r = p[3] + st.dreh;
    const d = [Math.sin(r), Math.cos(r)];
    const R = [-Math.cos(r), Math.sin(r)];
    for (let l = -0.95; l <= 0.951; l += 0.19) {
      for (const q of [0.78, -0.78]) {
        const x = p[0] + d[0] * l + R[0] * q;
        const z = p[2] + d[1] * l + R[1] * q;
        assert.ok(F.raumBei(x, z), `außerhalb bei ${tau.toFixed(1)} s`);
        for (const w of W) {
          const [u, v] = w.achse === "x" ? [x, z] : [z, x];
          const dd = v < w.von ? Math.hypot(u - w.wert, w.von - v) : v > w.bis ? Math.hypot(u - w.wert, v - w.bis) : Math.abs(u - w.wert);
          assert.ok(dd > 0.3, `${tau.toFixed(1)} s: ${dd.toFixed(2)} m zur Wand ${w.raum} ${w.achse}=${w.wert}`);
        }
      }
    }
  }
});

test("Geisterbahn: nie zwei Wagen zugleich am Einstieg, am Ausstieg oder auf einem Aufzug; Abstand unterwegs", async () => {
  const F = await frontend();
  const P = F.fahrplan();
  const auf = (o, A) => Math.hypot(o.x - A.x, o.z - A.z) < 0.3;
  for (let ms = 40_000_000; ms < 40_000_000 + F.RUNDE_S * 1000; ms += 250) {
    const orte = Array.from({ length: F.TAKT.wagen }, (_, w) => F.wagenOrt(w, ms));
    // je zwei Wagen mindestens 2,4 m auseinander (Mitte zu Mitte, auch über die Etagen hinweg)
    for (let i = 0; i < orte.length; i += 1) {
      for (let j = i + 1; j < orte.length; j += 1) {
        const a = orte[i];
        const b = orte[j];
        assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 2.4, `${ms}: Wagen ${i} und ${j}`);
      }
    }
    // Aufzug A: höchstens ein Wagen im Schacht; Aufzug B ebenso
    assert.ok(orte.filter((o) => auf(o, F.AUFZUEGE.A)).length <= 1);
    assert.ok(orte.filter((o) => auf(o, F.AUFZUEGE.B)).length <= 1);
  }
  // der Aufzug A ist zurück oben, bevor der nächste Wagen kommt (Hinab + 8 s Rückweg < Abstand)
  assert.ok(P.marken.unten - P.marken.aufzugA + 2 + 8 < F.TAKT.abstand);
  assert.ok(P.marken.oben - P.marken.aufzugB + 2 + 8 < F.TAKT.abstand);
  // jeder Wagen fährt bei seiner Abfahrtszeit vom Einstieg los
  const ab = 35_000 * 1_200_001;
  const o = F.wagenOrt(F.wagenFuer(ab), ab);
  assert.ok(o.tau < 1e-6 && o.phase === "fahrt");
});
