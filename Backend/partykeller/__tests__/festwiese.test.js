// node --test partykeller/__tests__/*.test.js — Festwiese (Runde 59, seit Runde 60 hinter dem Club und zu Fuß):
// Weg dorthin, Riesenrad zu zweit, Schießbude mit Bestenliste und Preis, Bierstand, Werte gleich mit dem Browser
// (festwiese.js, feld.js, aussen.js).
const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const { createKeller } = require("../keller");
const W = require("../festwiese");
const aussen = require("../aussen");

function aufbau(n = 3) {
  let t = 30_000_000;
  const gesendet = [];
  const k = createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => t, random: () => 0.5 });
  const er = k.erstellen("s0", { name: "P0", token: "tok-wiese-0" }, {});
  for (let i = 1; i < n; i += 1) k.beitreten(`s${i}`, { code: er.code, name: `P${i}`, token: `tok-wiese-${i}` }, {});
  return { k, room: [...k._rooms.values()][0], gesendet, weiter: (ms) => (t += ms), jetzt: () => t, fx: (art, an = "s0") => gesendet.filter((g) => g.id === an && g.ev === "pk:partyfx" && g.d.art === art) };
}

test("Wiese: zu Fuß vom Gehweg durch Weg und Gasse auf den Platz — jeder Schritt ist begehbar; Zonen", () => {
  const w = aufbau(1);
  const p = w.room.leute[0];
  // vom Gehweg vor dem Club (x 20) nach rechts, die Gasse hinunter, auf den Platz bis vor die Bühne
  const weg = [];
  for (let x = 20; x <= 48.5; x += 0.5) weg.push([x, 17.5]);
  for (let z = 17.5; z >= -20; z -= 0.5) weg.push([48.5, z]);
  for (let x = 48.5; x >= 27; x -= 0.5) weg.push([x, -20]);
  for (const [x, z] of weg) {
    w.k.ort("s0", { x, z, r: 0 });
    w.weiter(60);
    assert.deepEqual([p.ort.x, p.ort.z], [x, z], `${x} | ${z}`);
    assert.deepEqual(aussen.begehbar(x, z), { x, z });
  }
  assert.equal(aussen.zoneBei(20, 17.5), "strasse");
  assert.equal(aussen.zoneBei(30, 17.5), "festwiese");
  assert.equal(aussen.zoneBei(48.5, 0), "festwiese");
  assert.equal(aussen.zoneBei(27, -20), "festwiese");
  assert.equal(aussen.zoneBei(0, 0), "saal");
  // Saal, Anbau (bis x 44), Hof und Spaßraum sind keine Wiese; hinter dem Tor der Achterbahn (x ±8) auch nicht
  for (const [x, z] of [[19, -13], [30, 0], [43.5, 3], [25, 10], [-30, 8], [-30, -5], [0, -20], [-20, -30]]) assert.notEqual(aussen.zoneBei(x, z), "festwiese", `${x} | ${z}`);
  // durch die Rückwand kommt man nicht: wer aus dem Saal nach hinten will, bleibt an der Wand
  // (seit Runde 81 liegt bei x 15,25–16,75 der Notausgang — geprüft wird deshalb ein Stück weiter links, runde81.test.js)
  assert.equal(aussen.begehbar(13, -14.2).z, -13.4);
  // der Platz endet am Zaun zur Achterbahn (x 9,5): dahinter wird man zurückgeschoben
  assert.equal(aussen.begehbar(8.9, -30).x, 9.5);
});

test("Bierstand: Maß und Glühwein gibt es nur dort; die übrigen Getränke auch", () => {
  const w = aufbau(2);
  w.k.ort("s0", { x: W.WIESE_BAR.x, z: W.WIESE_BAR.z, r: 0 });
  w.k.ort("s1", { x: 15, z: 0, r: 0 }); // an der großen Bar im Saal
  assert.equal(w.k.trinken("s1", { art: "mass" }).ok, false, "die Maß gibt es im Saal nicht");
  const a = w.k.trinken("s0", { art: "mass" });
  assert.equal(a.ok, true);
  assert.deepEqual(a.glas, { art: "mass", rest: 6 });
  assert.equal(w.k.trinken("s1", { art: "gluehwein" }).ok, false);
  assert.equal(w.k.trinken("s1", { art: "bier" }).ok, true);
  // weit weg vom Stand gibt es auf der Wiese nichts
  const v = aufbau(1);
  v.k.ort("s0", { x: 30, z: -40, r: 0 });
  assert.equal(v.k.trinken("s0", { art: "bier" }).ok, false);
  assert.equal(v.k.trinken("s0", { art: "gluehwein" }).ok, false);
});

test("Riesenrad: zu zweit in dieselbe Gondel, der Dritte in die nächste; eine Runde, dann am Tor", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau(3);
    for (let i = 0; i < 3; i += 1) w.k.ort(`s${i}`, { x: W.RAD_FAHRT.tor.x + i * 0.5, z: W.RAD_FAHRT.tor.z, r: 0 });
    const a = w.k.rad("s0");
    const b = w.k.rad("s1");
    const c = w.k.rad("s2");
    assert.equal(a.ok && b.ok && c.ok, true);
    assert.equal(a.gondel, b.gondel);
    assert.notEqual(a.platz, b.platz);
    assert.notEqual(c.gondel, a.gondel);
    assert.ok(a.ab >= w.jetzt() + W.RAD_FAHRT.vorlauf * 1000, "Vorlauf für die Zweite");
    assert.ok(Math.abs(W.gondelWinkel(a.gondel, a.ab) - (Math.PI * 3) / 2) < 1e-3, "beim Einsteigen ganz unten");
    assert.equal(a.bis - a.ab, W.RAD_RUNDE_MS);
    assert.equal(w.fx("rad", "s2").length, 3);
    // unterwegs zählen Ortsmeldungen nicht
    const p0 = w.room.leute[0];
    const vorher = { ...p0.ort };
    w.k.ort("s0", { x: 30, z: -25, r: 0 });
    assert.deepEqual([p0.ort.x, p0.ort.z], [vorher.x, vorher.z]);
    mock.timers.tick(a.bis - w.jetzt() + 5);
    assert.equal(p0.rad, null);
    assert.ok(Math.hypot(p0.ort.x - W.RAD_FAHRT.aus.x, p0.ort.z - W.RAD_FAHRT.aus.z) < 1.5);
  } finally {
    mock.timers.reset();
  }
});

test("Riesenrad nur am Tor", () => {
  const w = aufbau(1);
  w.k.ort("s0", { x: 30, z: -25, r: 0 });
  assert.equal(w.k.rad("s0").ok, false);
});

test("Schießbude: einer zur Zeit, unmögliche Ergebnisse zählen nicht, Bestenliste", () => {
  const w = aufbau(2);
  w.k.ort("s0", { ...W.SCHIESSBUDE.stand, r: 0 });
  w.k.ort("s1", { ...W.SCHIESSBUDE.stand, r: 0 });
  assert.equal(w.k.schiess("s0", { art: "start" }).ok, true);
  assert.equal(w.k.schiess("s1", { art: "start" }).ok, false, "besetzt");
  w.weiter(8000);
  assert.equal(w.k.schiess("s0", { art: "ende", treffer: 4, punkte: 17 }).ok, false, "4 Treffer geben höchstens 16 (zwei goldene Enten, zwei Scheiben)");
  assert.equal(w.k.schiess("s1", { art: "start" }).ok, true);
  w.weiter(500);
  assert.equal(w.k.schiess("s1", { art: "ende", treffer: 3, punkte: 7 }).ok, false, "zu schnell");
  assert.equal(w.k.schiess("s0", { art: "start" }).ok, true);
  w.weiter(12000);
  const r = w.k.schiess("s0", { art: "ende", treffer: 6, punkte: 14 });
  assert.equal(r.ok, true);
  assert.equal(r.rekord, true);
  const best = w.fx("schiessBest", "s1").at(-1).d.liste;
  assert.deepEqual(best, [{ name: "P0", punkte: 14 }]);
  // Preis: ab 12 Punkten die Ente in die rechte Hand, alle sehen es; darunter nichts, ab 20 der Hase, ab 28 der Bär
  assert.equal(r.preis, 16);
  assert.equal(w.room.leute[0].teile.ding, 16);
  assert.ok(w.gesendet.some((g) => g.id === "s1" && g.ev === "pk:status" && g.d.teile?.ding === 16));
  assert.deepEqual([0, 11, 12, 19, 20, 27, 28, 30].map(W.schiessPreis), [0, 0, 16, 16, 15, 15, 14, 14]);
  w.k.ort("s0", { x: 30, z: -25, r: 0 });
  assert.equal(w.k.schiess("s0", { art: "start" }).ok, false, "nur an der Theke");
});

test("Werte wie im Browser (festwiese.js, feld.js, aussen.js)", async () => {
  const F = await import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/festwiese.js")).href);
  const feld = await import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/feld.js")).href);
  const AF = await import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/aussen.js")).href);
  assert.deepEqual(W.RIESENRAD, feld.RIESENRAD);
  assert.deepEqual(W.FESTWIESE, F.FESTWIESE);
  assert.deepEqual(W.WIESE_FLAECHEN, F.WIESE_FLAECHEN);
  assert.deepEqual(W.WIESE_BAR, F.BIERSTAND.bar);
  assert.deepEqual(W.SCHIESSBUDE.preis, F.SCHIESSBUDE.preis);
  assert.equal(W.SCHIESSBUDE.punkteMax, Math.max(...F.SCHIESSBUDE.reihen.map((r) => r.punkte)));
  assert.equal(F.SCHIESSBUDE.reihen.filter((r) => r.punkte === 5).reduce((n, r) => n + r.zahl, 0), 2, "zwei goldene Enten — damit rechnet schiessErgebnis");
  for (let x = -60; x <= 70; x += 2.5) for (let z = -70; z <= 30; z += 2.5) assert.equal(W.aufWiese(x, z), F.aufWiese(x, z), `aufWiese ${x} | ${z}`);
  for (const p of [[30, 17], [48, 0], [27, -20], [0, 0], [-30, 8], [5, 17]]) assert.equal(aussen.zoneBei(...p), AF.zoneBei(...p), `Zone ${p}`);
  const B = await import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/bar.js")).href);
  for (const art of ["mass", "gluehwein"]) assert.equal(B.GETRAENKE[art].nur, "wiese", art);
  // (Runde 62: alle Getränke an Seite und Server mit denselben Zahlen und demselben Ort; Karte der Eisbar = nur ihre vier)
  const K = require("../keller");
  assert.deepEqual(Object.keys(B.GETRAENKE).sort(), Object.keys(K.GETRAENKE).sort());
  for (const [art, g] of Object.entries(K.GETRAENKE)) assert.deepEqual([B.GETRAENKE[art].schlucke, B.GETRAENKE[art].staerke, B.GETRAENKE[art].nur], [g.schlucke, g.staerke, g.nur], art);
  assert.deepEqual(B.karteFuer("eis").map(([art]) => art), ["eiswodka", "eisbock", "gletscher", "jagertee"]);
  assert.deepEqual(B.karteFuer(null).map(([art]) => art), ["bier", "cocktail", "kurzer", "trichter"]);
  assert.deepEqual(B.karteFuer("wiese").map(([art]) => art), ["bier", "cocktail", "kurzer", "trichter", "mass", "gluehwein"]);
  for (const k of ["tempo", "plaetze", "vorlauf", "nah"]) assert.equal(W.RAD_FAHRT[k], F.RAD_FAHRT[k], k);
  assert.deepEqual(W.RAD_FAHRT.tor, F.RAD_FAHRT.tor);
  assert.ok(Math.abs(W.RAD_FAHRT.aus.x - F.RAD_FAHRT.aus.x) < 1e-9 && Math.abs(W.RAD_FAHRT.aus.z - F.RAD_FAHRT.aus.z) < 1e-9);
  assert.equal(W.RAD_RUNDE_MS, F.RAD_RUNDE_MS);
  for (const t of [0, 123456, 9_876_543_210]) for (const g of [0, 5, 15]) assert.equal(W.gondelUnten(g, t), F.gondelUnten(g, t));
  assert.deepEqual(W.SCHIESSBUDE.stand, F.SCHIESSBUDE.stand);
  for (const k of ["nah", "schuss", "sek", "best"]) assert.equal(W.SCHIESSBUDE[k], F.SCHIESSBUDE[k], k);
  assert.equal(W.SCHIESS_MAX, F.SCHIESS_MAX);
  for (const n of ["festwiese", "wieseGasse", "wieseWeg"]) assert.deepEqual(aussen.FLAECHEN.find((f) => f.name === n), AF.FLAECHEN.find((f) => f.name === n), n);
  // Musik (seit 3.12.2026): auf der Tanzfläche vor den Boxen so laut wie im Saal, im Umkreis noch lange laut, mit dem
  // Abstand leiser, am Weg wie auf der Straße — nie lauter als im Saal
  const T = F.WIESE_TANZ;
  for (const [x, z] of [[T.x0, T.z0], [T.x1, T.z1], [(T.x0 + T.x1) / 2, (T.z0 + T.z1) / 2], [F.BUEHNE.x, F.BUEHNE.z - 1]]) assert.equal(AF.musikFaktor(x, z), 1, `Tanzfläche ${x} | ${z}`);
  assert.ok(AF.musikFaktor(27, -40) > 0.7, "13 m hinter der Tanzfläche noch fast so laut wie drin");
  assert.ok(AF.musikFaktor(27, -30) < AF.musikFaktor(27, -20));
  assert.ok(AF.musikFaktor(27, -50) < AF.musikFaktor(27, -40));
  for (let x = 10; x <= 61; x += 3) for (let z = -61; z <= 20; z += 3) if (F.aufWiese(x, z)) assert.ok(AF.musikFaktor(x, z) <= 1 && AF.musikFaktor(x, z) >= F.WIESE_LAUT.fern, `${x} | ${z}`);
  assert.equal(AF.musikFaktor(30, 17.5), F.WIESE_LAUT.fern);
  assert.ok(AF.musikFaktor(43, -37) > F.WIESE_LAUT.fern, "am Riesenrad hört man die Boxen noch");
  // Tor, Theke, Ankunft und Ausstieg liegen auf der Wiese und in keinem Hindernis
  const frei = (x, z) => F.FESTWIESE_HINDERNISSE.rechtecke.every((r) => x < r.x0 - 0.4 || x > r.x1 + 0.4 || z < r.z0 - 0.4 || z > r.z1 + 0.4) && F.FESTWIESE_HINDERNISSE.kreise.every((c) => Math.hypot(x - c.x, z - c.z) > c.r + 0.4);
  for (const p of [F.RAD_FAHRT.tor, F.RAD_FAHRT.aus, { x: F.RAD_FAHRT.aus.x + 0.9, z: F.RAD_FAHRT.aus.z }, F.SCHIESSBUDE.stand, F.BIERSTAND.bar]) {
    assert.ok(F.aufWiese(p.x, p.z), JSON.stringify(p));
    assert.deepEqual(AF.begehbar(p.x, p.z), { x: p.x, z: p.z }, `begehbar: ${JSON.stringify(p)}`);
    assert.ok(frei(p.x, p.z), `frei: ${JSON.stringify(p)}`);
  }
  // der Weg durch die Gasse und über den Platz ist frei von Hindernissen
  for (let z = 14; z >= -20; z -= 0.5) assert.ok(frei(48.6, z), `Gasse ${z}`);
  for (let x = 48; x >= 36; x -= 0.5) assert.ok(frei(x, -18.2), `Platz ${x}`);
});
