// node --test partykeller/__tests__/*.test.js — Fotowand im Eingang (Runde 69, 3.12.2026): Wer in der Fotobox
// auslöst, meldet es (pk:foto); die anderen machen die vier Bilder mit ihrer eigenen Szene und hängen den Streifen an
// ihre Fotowand. Über den Server geht kein Bild. Nur aus der Kabine, je Person einmal je Ablauf.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const { createKeller, FOTO_KABINE, FOTO_PAUSE_MS } = require("../keller");

function aufbau(n = 3) {
  let t = 40_000_000;
  const gesendet = [];
  const k = createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => t, random: () => 0.5 });
  const er = k.erstellen("s0", { name: "Fotograf", token: "tok-foto-0" }, {});
  for (let i = 1; i < n; i += 1) k.beitreten(`s${i}`, { code: er.code, name: `P${i}`, token: `tok-foto-${i}` }, {});
  return { k, room: [...k._rooms.values()][0], gesendet, weiter: (ms) => (t += ms) };
}
const fotos = (w) => w.gesendet.filter((g) => g.ev === "pk:foto");

test("Aus der Kabine: alle anderen bekommen pk:foto mit Name — ohne Bild", () => {
  const w = aufbau(3);
  w.k.ort("s0", { x: -13.2, z: 12.7, r: 0 });
  assert.equal(w.k.foto("s0").ok, true);
  const f = fotos(w);
  assert.deepEqual(f.map((g) => g.id).sort(), ["s1", "s2"], "nicht an den, der ausgelöst hat");
  for (const g of f) assert.deepEqual(g.d, { id: w.room.leute[0].id, name: "Fotograf" });
});

test("Außerhalb der Kabine nicht; während des Ablaufs nur einmal", () => {
  const w = aufbau(2);
  for (const [x, z] of [[0, 0], [-13.2, 9], [-8.6, 12.5], [-17, 12.7]]) {
    w.k.ort("s0", { x, z, r: 0 });
    assert.equal(w.k.foto("s0").ok, false, `${x} | ${z}`);
  }
  assert.equal(fotos(w).length, 0);
  // knapp davor zählt noch (der Ort kommt verzögert an — man läuft von vorn hinein)
  w.k.ort("s0", { x: -13.2, z: FOTO_KABINE.z0 - 0.4, r: 0 });
  assert.equal(w.k.foto("s0").ok, true);
  assert.equal(w.k.foto("s0").still, true);
  w.weiter(FOTO_PAUSE_MS - 1);
  assert.equal(w.k.foto("s0").still, true);
  assert.equal(fotos(w).length, 1);
  w.weiter(1);
  assert.equal(w.k.foto("s0").still, undefined);
  assert.equal(fotos(w).length, 2);
});

test("Kabine und Ablauf wie im Browser (fotobox.js)", async () => {
  const fb = await import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/fotobox.js")).href);
  assert.equal(FOTO_KABINE.x0, fb.FOTOBOX.x - fb.FOTOBOX.breit / 2);
  assert.equal(FOTO_KABINE.x1, fb.FOTOBOX.x + fb.FOTOBOX.breit / 2);
  assert.equal(FOTO_KABINE.z0, fb.FOTOBOX.z0);
  assert.equal(FOTO_KABINE.z1, fb.FOTOBOX.z1);
  // wer selbst noch knipst, löst nicht schon wieder aus
  assert.ok(FOTO_PAUSE_MS <= fb.FOTO_S * 1000 && FOTO_PAUSE_MS > fb.FOTO_S * 1000 - 500);
});
