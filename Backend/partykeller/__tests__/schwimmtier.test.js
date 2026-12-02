// node --test partykeller/__tests__/*.test.js — Flut: in ein Schwimmtier setzen und aussteigen (29.11.2026)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createKeller, FLUT_MS } = require("../keller");

test("nur bei Wasser, je Tier eine Person, beim Aussteigen geht die Stelle an alle", () => {
  let t = 5_000_000;
  const gesendet = [];
  const k = createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => t, random: () => 0.5 });
  const er = k.erstellen("s1", { name: "Ana", token: "tok-ana-tier01" }, { admin: true });
  k.beitreten("s2", { code: er.code, name: "Ben", token: "tok-ben-tier01" }, {});
  k.ort("s1", { x: 1, z: 2, r: 0 });
  k.ort("s2", { x: 2, z: 2, r: 0 });
  assert.equal(k.schwimmtier("s1", { nr: 0 }).ok, false, "ohne Flut");
  assert.equal(k.event("s1", { art: "flut" }, { admin: true }).ok, true);
  t += 15000;
  assert.equal(k.schwimmtier("s1", { nr: 0 }).ok, true);
  assert.equal(k.schwimmtier("s2", { nr: 0 }).ok, false, "besetzt");
  assert.equal(k.schwimmtier("s2", { nr: 6 }).ok, false, "gibt es nicht");
  assert.equal(k.schwimmtier("s2", { nr: 3 }).ok, true);
  const an = gesendet.filter((g) => g.ev === "pk:tier" && g.id === "s2");
  const ana = [...k._rooms.values()][0].leute[0].id;
  assert.deepEqual(an[0].d, { id: ana, nr: 0 });
  k.ort("s1", { x: 4, z: -1, r: 0 });
  assert.equal(k.schwimmtier("s1", { nr: null }).ok, true);
  const raus = gesendet.filter((g) => g.ev === "pk:tier" && g.id === "s2").pop();
  assert.deepEqual(raus.d, { id: ana, nr: null, tier: 0, los: { x: 4, z: -1 } });
  // kurz vor dem Ende steigt niemand mehr ein
  t += FLUT_MS - 15000 - 3000;
  assert.equal(k.schwimmtier("s1", { nr: 1 }).ok, false);
});
