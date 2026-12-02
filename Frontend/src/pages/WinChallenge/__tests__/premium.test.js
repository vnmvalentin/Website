// npm test -- WinChallenge — Abo-Extras des Overlays: dieselben Schriften wie am Server, Rückfälle im aufgelösten Stil.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { OVERLAY_FONTS } from "../../StreamTool/streamToolConfig.js";
import { OVERLAY_FONT, resolveOverlayStyle } from "../overlayUtils.js";
import { PREMIUM_INCLUDES } from "../../../utils/billingApi.js";

// premiumExtras.js hat keine Abhängigkeiten (kein Speicher) — gefahrlos per require lesbar
const { WC_FONTS } = createRequire(import.meta.url)("../../../../../Backend/winchallenge/premiumExtras.js");

test("Schriften: Auswahl im Editor und Liste am Server sind dieselben", () => {
  assert.deepEqual(OVERLAY_FONTS.map((f) => f.id), WC_FONTS);
});

test("Aufgelöster Stil: ohne Angabe Inter und keine Zielfeier; gewählte Schrift und Feier kommen durch", () => {
  const alt = resolveOverlayStyle({});
  assert.equal(alt.fontFamily, OVERLAY_FONT, "bestehende Overlays ändern sich nicht");
  assert.equal(alt.finish, "off");
  const neu = resolveOverlayStyle({ font: "oswald", finish: "card" });
  assert.match(neu.fontFamily, /Oswald/);
  assert.equal(neu.finish, "card");
  assert.equal(resolveOverlayStyle({ font: "gibt-es-nicht", finish: "x" }).fontFamily, OVERLAY_FONT);
  assert.equal(resolveOverlayStyle({ font: "lilita" }).fontSingle, true);
});

test("Die Abo-Liste nennt die vier Win-Challenge-Extras", () => {
  assert.equal(PREMIUM_INCLUDES.filter((z) => z.startsWith("Win Challenge:")).length, 4);
});
