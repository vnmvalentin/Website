// node --test partykeller/__tests__/*.test.js — Partykeller-Sachen aus dem Laden (Kronkorken, 29.11.2026)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const { PARTYKELLER_ARTIKEL } = require("../../laden/katalogPartykeller");

test("jedes Laden-Stück steht im Katalog (Kronkorken; Geld nur bei Stücken im VIP-Pass) und hat seinen Platz", () => {
  const imKatalog = new Map(PARTYKELLER_ARTIKEL.map((a) => [a.id, a]));
  const ids = new Set();
  for (const [platz, stuecke] of Object.entries(K.TEILE_LADEN)) {
    for (const [nr, id] of Object.entries(stuecke)) {
      ids.add(id);
      assert.ok(Number(nr) >= 1 && Number(nr) <= K.TEILE[platz], `${platz} ${nr}`);
      const a = imKatalog.get(id);
      assert.ok(a, `${id} fehlt im Katalog`);
      assert.equal(a.spiel, "partykeller");
      assert.ok(Number.isInteger(a.preisKk) && a.preisKk > 0, `${id} ohne Kronkorken-Preis`);
      // (seit Runde 53: was es auch für Geld gibt, ist im VIP-Pass enthalten — Effekte, Saison- und Partner-Stücke)
      if (a.preisCent !== undefined) assert.equal(a.vip, true, `${id}: Geldpreis nur bei Stücken im VIP-Pass`);
      assert.equal(K.TEILE_LADEN_VIP.has(id), a.vip === true, `${id}: VIP-Pass wie im Katalog`);
    }
  }
  // (ein Artikel darf mehrere Nummern eines Platzes freischalten — die Farben eines Effekts)
  assert.equal(ids.size, PARTYKELLER_ARTIKEL.length, "kein Katalog-Artikel ohne Stück im Spiel");
});

test("tragen darf ein Laden-Stück nur, wer es besitzt — der VIP-Pass nur die Stücke, die er einschließt, der Betreiber alles", () => {
  for (const [platz, stuecke] of Object.entries(K.TEILE_LADEN)) {
    for (const [nrText, id] of Object.entries(stuecke)) {
      const nr = Number(nrText);
      assert.equal(K.sauberTeile({ [platz]: nr }, false, false)[platz], 0, `${id} ohne Besitz`);
      assert.equal(K.sauberTeile({ [platz]: nr }, false, true)[platz], K.TEILE_LADEN_VIP.has(id) ? nr : 0, `${id} mit Pass, ohne Besitz`);
      assert.equal(K.sauberTeile({ [platz]: nr }, false, false, new Set([id]))[platz], nr, `${id} gekauft`);
      assert.equal(K.sauberTeile({ [platz]: nr }, true, false)[platz], nr, `${id} als Betreiber`);
      assert.equal(K.sauberTeile({ [platz]: nr }, false, false, new Set(["pk-anderes"]))[platz], 0, `${id}: anderer Besitz zählt nicht`);
    }
  }
});

test("im Saal: Besitz kommt beim Betreten und beim Umziehen frisch vom Laden", () => {
  const gesendet = [];
  const k = K.createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => 1_000_000 });
  let besitz = [];
  const ctx = { kontoId: "kAAAAAAAAAAAAAAAA", ladenBesitz: () => besitz };
  const er = k.erstellen("s1", { name: "Ana", token: "tok-ana-laden1" }, ctx);
  k.beitreten("s2", { code: er.code, name: "Ben", token: "tok-ben-laden1" }, {});
  const letzte = () => [...gesendet].reverse().find((g) => g.id === "s2" && g.ev === "pk:status")?.d;
  const ana = () => [...k._rooms.values()][0].leute[0];
  k.status("s1", { teile: { kopf: 6 } }, ctx);
  assert.equal(ana().teile.kopf, 0, "noch nicht gekauft");
  besitz = ["pk-kopf-cowboyhut"];
  k.status("s1", { teile: { kopf: 6 } }, ctx);
  assert.equal(letzte().teile.kopf, 6, "gerade gekauft — ohne neu zu betreten");
});
