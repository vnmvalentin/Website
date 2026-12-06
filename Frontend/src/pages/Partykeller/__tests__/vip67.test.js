// Runde 67 (Nutzer 2.12.2026): Illusionswürfel und die Spaßteile Brüste, Pimmel zum Ankleben und Pimmel-Kostüm gibt es
// nur noch mit VIP-Pass. Seite und Server müssen dieselben Stücke sperren, und die Liste des Passes (Kauf-Dialog, AGB)
// sowie das Plakat im Saal nennen, was wirklich dazugehört.
// Ausführen: npm test -- Partykeller
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { AB_VIP, TEILE, nurVip, ohneVip, vipStueckZahl } from "../teile.js";
import { VIP_INCLUDES, VIP_INCLUDES_EN } from "../../../utils/billingApi.js";

const require = createRequire(import.meta.url);
const server = require("../../../../../Backend/partykeller/keller.js");
const HIER = path.dirname(fileURLToPath(import.meta.url));
const lies = (...teile) => fs.readFileSync(path.join(HIER, "..", ...teile), "utf8");

test("Spaßteile nur mit VIP-Pass: Seite und Server sperren dieselben Stücke", () => {
  assert.deepEqual(AB_VIP, server.TEILE_AB_VIP);
  for (const [platz, nr] of [["brust", 1], ["brust", 2], ["unten", 1], ["kostuem", 1]]) {
    assert.equal(nurVip(platz, nr), true, `${platz} ${nr}: ${TEILE[platz][nr - 1]}`);
  }
  // (Unterwäsche, Riesen-Hintern und Flitzer bleiben frei — der Nutzer hat nur diese vier genannt)
  for (const platz of ["waesche", "po", "flitzer"]) assert.equal(nurVip(platz, 1), false, platz);
  const satz = { brust: 2, unten: 1, kostuem: 1, waesche: 1 };
  assert.deepEqual({ ...ohneVip(satz) }, { brust: 0, unten: 0, kostuem: 0, waesche: 1 });
  // der Server nimmt sie jedem ohne Pass ab (auch wer sie gespeichert trägt) und lässt sie mit Pass und dem Betreiber
  const ohne = server.sauberTeile(satz, false, false);
  assert.deepEqual([ohne.brust, ohne.unten, ohne.kostuem, ohne.waesche], [0, 0, 0, 1]);
  const mit = server.sauberTeile(satz, false, true);
  assert.deepEqual([mit.brust, mit.unten, mit.kostuem], [2, 1, 1]);
  const betreiber = server.sauberTeile(satz, true, false);
  assert.deepEqual([betreiber.brust, betreiber.unten, betreiber.kostuem], [2, 1, 1]);
});

test("Liste des Passes und Plakat nennen Würfel und die richtige Zahl der VIP-Stücke", () => {
  const n = vipStueckZahl();
  assert.equal(n, 13);
  assert.ok(VIP_INCLUDES.some((x) => x.startsWith(`${n} VIP-Stücke:`)), "deutsche Liste");
  assert.ok(VIP_INCLUDES_EN.some((x) => x.startsWith(`${n} VIP items:`)), "englische Liste");
  assert.ok(VIP_INCLUDES.some((x) => x.includes("Illusionswürfel")) && VIP_INCLUDES_EN.some((x) => x.includes("illusion cube")));
  assert.ok(VIP_INCLUDES.some((x) => x.includes("Pimmel-Kostüm")) && VIP_INCLUDES.some((x) => x.includes("Brüste")));
  assert.match(lies("scene", "vipPlakat.js"), /\["VIP-Stücke", "–", String\(vipStueckZahl\(\)\)\]/);
});

test("Tablet: der Illusionswürfel trägt das VIP-Band", () => {
  assert.match(lies("ui", "PartyPult.jsx"), /\{ id: "wuerfel", vip: true,/);
});
