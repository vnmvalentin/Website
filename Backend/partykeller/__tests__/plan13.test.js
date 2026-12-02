// Partykeller, Runde 13: Dropzeit je Lied, Trichter, Radierer an der Kritzelwand, Bierpong.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const P = require("../party");
const B = require("../bierpong");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let wert = 0.5; // 0,5 = der Wurf landet genau dort, wohin gezielt wurde
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => wert });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  return { k, sent, letzte, vor: (ms) => { t += ms; }, jetzt: () => t, zufall: (w) => { wert = w; } };
}

test("Dropzeit: der Server zählt 4 Sekunden vor der eingestellten Stelle von selbst an", () => {
  const p = P.neueParty();
  const dj = { id: 0, name: "Anna", raum: P.PARTY, connected: true };
  const leute = [dj];
  let t = 50_000;
  assert.equal(P.aktion(p, dj, leute, { art: "dj" }, t).ok, true);
  assert.equal(P.aktion(p, dj, leute, { art: "dropzeit", sek: 30 }, t).ok, false, "ohne Lied nicht");
  assert.equal(P.aktion(p, dj, leute, { art: "video", url: "K4DyBUG242c" }, t).ok, true);
  // mit Übergang startet das erste Lied sofort (es lief nichts)
  assert.equal(P.aktion(p, dj, leute, { art: "dropzeit", sek: 2 }, t).ok, false, "zu nah am Anfang");
  assert.equal(P.aktion(p, dj, leute, { art: "dropzeit", sek: 30 }, t).ok, true);
  assert.equal(P.sicht(p, leute).video.dropBei, 30);
  const start = p.video.startAt;
  assert.equal(P.dropUm(p), start + 30_000);
  assert.equal(P.dropFaellig(p, start + 20_000), false, "noch nicht");
  assert.equal(p.drop, null);
  assert.equal(P.dropFaellig(p, start + 26_000), true);
  assert.equal(p.drop.um, start + 30_000, "der Sprung fällt genau auf die Stelle");
  assert.equal(P.dropFaellig(p, start + 26_500), false, "nur einmal je Durchlauf");
  assert.equal(P.dropUm(p), null);
  // zurückspulen: die Stelle kommt wieder dran
  t = start + 40_000;
  assert.equal(P.aktion(p, dj, leute, { art: "spulen", sek: 10 }, t).ok, true);
  assert.equal(P.dropUm(p), t + 20_000);
  // zu spät dran (weniger als eine Sekunde vorher): verfällt ohne Drop
  p.drop = null;
  assert.equal(P.dropFaellig(p, t + 19_500), false);
  assert.equal(p.drop, null);
  // löschen
  assert.equal(P.aktion(p, dj, leute, { art: "spulen", sek: 0 }, t).ok, true);
  assert.equal(P.aktion(p, dj, leute, { art: "dropzeit", sek: null }, t).ok, true);
  assert.equal(P.dropUm(p), null);
  // nur der DJ
  const gast = { id: 1, name: "Ben", raum: P.PARTY, connected: true };
  assert.equal(P.aktion(p, gast, [dj, gast], { art: "dropzeit", sek: 30 }, t).ok, false);
});

test("Dropzeit: in der Pause wird nicht angezählt; nach „Weiter“ gilt die neue Zeit", () => {
  const p = P.neueParty();
  const dj = { id: 0, name: "Anna", raum: P.PARTY, connected: true };
  let t = 10_000;
  P.aktion(p, dj, [dj], { art: "dj" }, t);
  P.aktion(p, dj, [dj], { art: "video", url: "K4DyBUG242c" }, t);
  P.aktion(p, dj, [dj], { art: "dropzeit", sek: 20 }, t);
  t += 5000;
  P.aktion(p, dj, [dj], { art: "pause" }, t);
  assert.equal(P.dropUm(p), null);
  t += 60_000;
  P.aktion(p, dj, [dj], { art: "pause" }, t);
  assert.equal(P.dropUm(p), t + 15_000, "es fehlen noch 15 Sekunden bis zur Stelle");
});

test("Trichter: ein Zug, deutlich stärker als ein Kurzer", () => {
  const { k, letzte, vor } = aufbau();
  k.ort("s1", { x: K.BAR_ZONE.x0 + 1, z: 0, r: 0 });
  vor(K.TRINK_MS);
  const r = k.trinken("s1", { art: "trichter" });
  assert.equal(r.ok, true);
  assert.deepEqual(r.glas, { art: "trichter", rest: 1 });
  // (seit 27.11.2026 geht der Trichter nur zu zweit: Ben stellt sich daneben)
  k.ort("s2", { x: K.BAR_ZONE.x0 + 2, z: 0, r: 0 });
  assert.equal(k.schluck("s1").ok, true);
  const d = letzte("s2", "pk:rausch");
  assert.equal(d.glas, null);
  assert.equal(d.stufe, K.GETRAENKE.trichter.staerke);
  assert.ok(K.GETRAENKE.trichter.staerke > K.GETRAENKE.kurzer.staerke);
});

test("Kritzelwand: der Radierer ist ein eigener Stift, höhere Nummern gibt es nicht", () => {
  const { k, letzte, vor } = aufbau();
  k.ort("s1", { x: (K.KLO.x0 + K.KLO.x1) / 2, z: (K.KLO.z0 + K.KLO.z1) / 2, r: 0 });
  assert.equal(k.kritzeln("s1", { punkte: [[0.1, 0.1], [0.4, 0.4]], farbe: 2 }).ok, true);
  vor(K.KRITZEL_MS + 10);
  assert.equal(k.kritzeln("s1", { punkte: [[0.1, 0.1], [0.4, 0.4]], farbe: K.RADIERER }).ok, true);
  assert.equal(letzte("s2", "pk:kritzel").strich.f, K.RADIERER);
  vor(K.KRITZEL_MS + 10);
  assert.equal(k.kritzeln("s1", { punkte: [[0.2, 0.2]], farbe: K.RADIERER + 1 }).ok, true);
  assert.equal(letzte("s2", "pk:kritzel").strich.f, 0, "unbekannte Nummer wird der erste Stift");
});

test("Bierpong: Becher stehen im Dreieck, ein genauer Wurf trifft, wer dort steht, trinkt", () => {
  const { k, letzte, vor } = aufbau();
  assert.equal(B.becherOrte(0).length, B.BECHER);
  assert.ok(B.becherOrte(0).every(([x]) => x < 0) && B.becherOrte(1).every(([x]) => x > 0));
  // Anna steht am linken Ende (Seite 0), Ben am rechten
  k.ort("s1", { x: K.PONG.x - 1.9, z: K.PONG.z, r: 0 });
  k.ort("s2", { x: K.PONG.x + 1.9, z: K.PONG.z, r: 0 });
  assert.equal(letzte("s1").pong.b[1].join(""), "111111");
  const [zx, zy] = B.becherOrte(1)[5];
  assert.equal(k.pong("s1", { x: zx, y: zy }).treffer, true);
  const d = letzte("s2", "pk:pong");
  assert.equal(d.wurf.von, 1);
  assert.equal(d.wurf.treffer, 5);
  assert.equal(d.stand.b[1][5], 0);
  const r = letzte("s1", "pk:rausch");
  assert.equal(r.id, 2, "Ben steht am getroffenen Ende");
  assert.equal(r.stufe, K.PONG_SCHLUCK);
  // nicht im Dauerfeuer (seit Runde 46: Ben ist dran); daneben trifft nichts
  assert.equal(k.pong("s1", { x: zx, y: zy }).still, true);
  vor(K.PONG_MS + 10);
  assert.equal(k.pong("s1", { x: zx, y: zy }).ok, false);
  assert.equal(k.pong("s2", { x: 0.3, y: 0 }).treffer, false);
  assert.equal(letzte("s1", "pk:pong").wurf.treffer, -1);
  // derselbe Becher steht nicht mehr
  vor(K.PONG_MS + 10);
  assert.equal(k.pong("s1", { x: zx, y: zy }).treffer, false);
});

test("Bierpong: nur von einem Ende aus; alle sechs Becher weg = Sieg, danach wird neu aufgebaut", () => {
  const { k, letzte, vor } = aufbau();
  k.ort("s1", { x: 0, z: 0, r: 0 });
  assert.equal(k.pong("s1", { x: 0.9, y: 0 }).ok, false, "zu weit weg");
  k.ort("s1", { x: K.PONG.x, z: K.PONG.z + 1.2, r: 0 });
  assert.equal(k.pong("s1", { x: 0.9, y: 0 }).ok, false, "an der Längsseite wirft man nicht");
  k.ort("s1", { x: K.PONG.x + 1.9, z: K.PONG.z, r: 0 });
  B.becherOrte(0).forEach(([x, y], i) => {
    vor(K.PONG_MS + 10);
    assert.equal(k.pong("s1", { x, y }).treffer, true, `Becher ${i}`);
  });
  const d = letzte("s2", "pk:pong");
  assert.equal(d.wurf.sieg, true);
  assert.equal(d.stand.sg, 1);
  vor(K.PONG_MS + 10);
  assert.equal(k.pong("s1", { x: -0.9, y: 0 }).still, true, "nach dem Sieg ruht der Tisch");
});

test("Bierpong: betrunken streut der Wurf weiter", () => {
  const st = B.neu();
  const [zx, zy] = B.becherOrte(1)[1];
  // ein Zufallswert neben der Mitte: nüchtern noch im Becher, mit vollem Rausch daneben
  const wert = 0.62;
  const a = B.wurf(st, 0, zx, zy, 0, () => wert, 0);
  assert.equal(a.treffer, 1);
  const st2 = B.neu();
  const b = B.wurf(st2, 0, zx, zy, 6, () => wert, 0);
  assert.equal(b.treffer, -1);
  assert.ok(Math.hypot(b.x - zx, b.y - zy) > Math.hypot(a.x - zx, a.y - zy));
});
