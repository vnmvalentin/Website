// node --test partykeller/__tests__/*.test.js — eigene Aufnahme für die Peitsche (VIP, 29.11.2026)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createKeller } = require("../keller");

const AUFNAHME = "data:audio/webm;codecs=opus;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwH/////////FUmpZpkq17GDD0JATYCGQ2hyb21lV0GGQ2hyb21lFlSua7+uvdeBAXPFhw==";

test("nur mit VIP-Pass; geht an die anderen, Neue bekommen sie beim Betreten; Unsinn und Löschen", () => {
  let t = 1_000_000;
  const gesendet = [];
  const k = createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => t });
  const er = k.erstellen("s1", { name: "Ana", token: "tok-ana-stimme1" }, { vip: true });
  k.beitreten("s2", { code: er.code, name: "Ben", token: "tok-ben-stimme1" }, {});
  assert.equal(k.stimme("s2", { daten: AUFNAHME }).ok, false, "ohne Pass");
  assert.equal(k.stimme("s1", { daten: "data:text/html;base64,PHNjcmlwdD4=" }).ok, false, "kein Ton");
  assert.equal(k.stimme("s1", { daten: "x".repeat(70000) }).ok, false, "zu groß");
  assert.equal(k.stimme("s1", { daten: AUFNAHME }).ok, true);
  const an = gesendet.filter((g) => g.ev === "pk:stimme");
  assert.equal(an.length, 1);
  assert.equal(an[0].id, "s2", "nur an die anderen");
  assert.equal(an[0].d.daten, AUFNAHME);
  k.beitreten("s3", { code: er.code, name: "Cy", token: "tok-cy-stimme1" }, {});
  assert.ok(gesendet.some((g) => g.ev === "pk:stimme" && g.id === "s3" && g.d.daten === AUFNAHME), "wer später kommt, bekommt sie");
  t += 5000;
  assert.equal(k.stimme("s1", { daten: null }).ok, true);
  assert.ok(gesendet.some((g) => g.ev === "pk:stimme" && g.id === "s2" && g.d.daten === null), "gelöscht geht auch an alle");
});
