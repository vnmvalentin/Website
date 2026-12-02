// npm test -- Partykeller — Partykeller-Sachen aus dem Laden (Kronkorken, 29.11.2026): Browser, Server und Katalog gleich
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { AB_VIP, LADEN, TEILE, ladenStueck, nurBesessen, nurVip } from "../teile.js";

const require = createRequire(import.meta.url);
const server = require("../../../../../Backend/partykeller/keller.js");
const { PARTYKELLER_ARTIKEL } = require("../../../../../Backend/laden/katalogPartykeller.js");

test("Zahl der Stücke je Platz und Laden-Stücke wie am Server, Preise wie im Katalog", () => {
  for (const [platz, liste] of Object.entries(TEILE)) assert.equal(server.TEILE[platz], liste.length, platz);
  assert.deepEqual(Object.keys(server.TEILE).sort(), Object.keys(TEILE).sort());
  const katalog = new Map(PARTYKELLER_ARTIKEL.map((a) => [a.id, a]));
  for (const [platz, stuecke] of Object.entries(LADEN)) {
    for (const [nr, s] of Object.entries(stuecke)) {
      assert.equal(server.TEILE_LADEN[platz][nr], s.id, `${platz} ${nr}`);
      assert.equal(katalog.get(s.id)?.preisKk, s.preis, `${s.id}: Preis`);
      assert.ok(TEILE[platz][Number(nr) - 1], `${s.id}: Name in der Liste`);
    }
  }
});

test("Laden-Stücke sind keine VIP-Stücke; ohne Besitz fallen sie aus dem eigenen Satz, der Betreiber behält alles", () => {
  for (const [platz, stuecke] of Object.entries(LADEN)) {
    for (const nr of Object.keys(stuecke).map(Number)) {
      assert.equal(nurVip(platz, nr), false, `${platz} ${nr}`);
      assert.ok(ladenStueck(platz, nr));
    }
  }
  // die VIP-Stücke davor bleiben VIP
  assert.equal(nurVip("brille", AB_VIP.brille), true);
  assert.equal(nurVip("kopf", AB_VIP.kopf), true);
  const satz = { brille: 4, kopf: 6, hals: 1, ruecken: 2 };
  assert.deepEqual(nurBesessen(satz, new Set(["pk-kopf-cowboyhut"])), { brille: 0, kopf: 6, hals: 1, ruecken: 0 });
  assert.deepEqual(nurBesessen(satz, new Set(), true), satz);
});
