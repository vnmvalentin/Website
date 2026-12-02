// npm test -- Partykeller — Effekte (Runde 53): Plätze, Farben, Preise und VIP-Pass wie Server und Katalog; mit Pass
// bleiben sie im eigenen Satz, ohne Pass nur gekauft. Dazu die Preise der Sets wie am Server.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { EFFEKT_FARBEN, GRUPPEN, LADEN, TEILE, imVipPass, nurBesessen } from "../teile.js";
import { setPreis } from "../../../utils/laden.js";

const require = createRequire(import.meta.url);
const server = require("../../../../../Backend/partykeller/keller.js");
const { PARTYKELLER_ARTIKEL, PK_SETS } = require("../../../../../Backend/laden/katalogPartykeller.js");
const katalogJs = require("../../../../../Backend/laden/katalog.js");

test("Effekt-Plätze: Zahl wie am Server, je Nummer eine Farbe, in der Gruppe „Effekte“", () => {
  const gruppe = GRUPPEN.find((g) => g.name === "Effekte");
  assert.ok(gruppe);
  for (const [platz, zahl] of Object.entries(server.TEILE_EFFEKTE)) {
    assert.equal(TEILE[platz].length, zahl, platz);
    assert.equal(EFFEKT_FARBEN[platz].length, zahl, `${platz}: Farben`);
    assert.ok(gruppe.plaetze.some(([p]) => p === platz), `${platz} in der Gruppe`);
  }
});

test("Laden-Stücke: Kronkorken, Geld und VIP-Pass wie im Katalog", () => {
  const katalog = new Map(PARTYKELLER_ARTIKEL.map((a) => [a.id, a]));
  for (const [platz, stuecke] of Object.entries(LADEN)) {
    for (const [nr, s] of Object.entries(stuecke)) {
      const a = katalog.get(s.id);
      assert.ok(a, s.id);
      assert.equal(a.preisCent ?? undefined, s.cent ?? undefined, `${s.id}: Geldpreis`);
      assert.equal(a.vip === true, s.vip === true, `${s.id}: VIP-Pass`);
      assert.equal(imVipPass(platz, Number(nr)), a.vip === true);
    }
  }
});

test("eigener Satz: Effekte mit Pass ohne Kauf, ohne Pass nur gekauft; normale Laden-Stücke nie über den Pass", () => {
  const satz = { aura: 2, spur: 1, kopf: 6 };
  assert.deepEqual(nurBesessen(satz, new Set(), false, true), { aura: 2, spur: 1, kopf: 0 });
  assert.deepEqual(nurBesessen(satz, new Set(["pk-effekt-spuren"]), false, false), { aura: 0, spur: 1, kopf: 0 });
  assert.deepEqual(nurBesessen(satz, new Set(), true, false), satz);
});

test("Set-Preis im Browser wie am Server", () => {
  const artikel = katalogJs.gueltigeArtikel(undefined, { error() {} });
  const von = new Map(artikel.map((a) => [a.id, a]));
  for (const s of PK_SETS) {
    for (const besitz of [[], s.teile.slice(0, 1), s.teile.slice(0, 2)]) {
      assert.deepEqual(setPreis(s, von, besitz), katalogJs.setPreis(s, von, new Set(besitz)), `${s.id} mit ${besitz.length}`);
    }
  }
});
