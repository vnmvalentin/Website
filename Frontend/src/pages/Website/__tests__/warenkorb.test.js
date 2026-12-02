// npm test -- Website — Warenkorb und Verschenken (Runde 60): der Korb im Browser (Grenze wie am Server, keine
// Doppelten, Leeren nach dem Kauf), Texte in beiden Sprachen vollständig, und der Wortlaut der Zustimmung steht genau so
// in der Widerrufsbelehrung (deutsch und englisch) — die beiden dürfen nur gemeinsam geändert werden.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { missingKeys } from "../../../i18n/core.js";
import { LADEN_TEXTE } from "../ladenTexte.js";

// Browser-Attrappe: Speicher und Ereignisse
const speicher = new Map();
const ereignisse = [];
globalThis.localStorage = { getItem: (k) => (speicher.has(k) ? speicher.get(k) : null), setItem: (k, v) => speicher.set(k, String(v)) };
globalThis.window = { dispatchEvent: (e) => ereignisse.push(e.type), addEventListener() {}, removeEventListener() {} };
const { KORB_MAX, korbInhalt, legeInKorb, nimmAusKorb, leereKorb } = await import("../../../utils/warenkorb.js");

const require = createRequire(import.meta.url);
const lies = (datei) => fs.readFileSync(new URL(datei, import.meta.url), "utf8").replace(/\s+/g, " ");

test("Warenkorb: hinein, heraus, keine Doppelten, Grenze wie am Server, Leeren nur des Bezahlten", () => {
  assert.deepEqual(korbInhalt(), []);
  assert.equal(legeInKorb("a"), "ok");
  assert.equal(legeInKorb("a"), "schon");
  assert.equal(legeInKorb("b"), "ok");
  assert.deepEqual(korbInhalt(), ["a", "b"]);
  assert.deepEqual(JSON.parse(speicher.get("laden-korb")), ["a", "b"], "liegt im Browser");
  assert.ok(ereignisse.length >= 2, "wer zusieht, erfährt es");
  nimmAusKorb("a");
  assert.deepEqual(korbInhalt(), ["b"]);
  for (let i = 0; korbInhalt().length < KORB_MAX; i += 1) legeInKorb(`x${i}`);
  assert.equal(legeInKorb("zu-viel"), "voll");
  assert.equal(korbInhalt().length, KORB_MAX);
  leereKorb(["b", "x0"]);
  assert.equal(korbInhalt().length, KORB_MAX - 2);
  assert.ok(!korbInhalt().includes("b"));
  leereKorb();
  assert.deepEqual(korbInhalt(), []);
  // kaputter Speicher (fremde Hand): leer statt Absturz
  speicher.set("laden-korb", "{kaputt");
  assert.deepEqual(korbInhalt(), []);
  speicher.set("laden-korb", JSON.stringify(["a", 5, "a", null]));
  assert.deepEqual(korbInhalt(), ["a"]);
  assert.equal(KORB_MAX, require("../../../../../Backend/laden/ladenDienst.js").KORB_MAX, "Grenze wie Backend/laden/ladenDienst.js");
});

test("Texte: Englisch vollständig; Laufzeiten und Fehler des Servers haben einen Satz", () => {
  assert.deepEqual(missingKeys(LADEN_TEXTE.dict("de"), LADEN_TEXTE.dict("en")), []);
  for (const lang of ["de", "en"]) {
    const g = LADEN_TEXTE.dict(lang).geschenk;
    for (const code of ["empfaenger", "selbst", "name", "twitch", "geschenk-grenze", "aus", "sonst"]) assert.ok(g.fehler[code], `${lang}: fehler.${code}`);
    for (const grund of ["abo-laeuft", "dauerhaft", "betreiber"]) assert.match(g.passNicht[grund]("Bert"), /Bert/);
  }
});

test("Zustimmung beim Verschenken steht wörtlich in der Widerrufsbelehrung (DE und EN)", () => {
  const de = LADEN_TEXTE.dict("de");
  const en = LADEN_TEXTE.dict("en");
  const widerruf = lies("../../Legal/Widerruf.jsx");
  const widerrufEn = lies("../../Legal/WiderrufEn.jsx");
  assert.ok(widerruf.includes(de.geschenk.zustimmung), "Design-Geschenk (DE)");
  assert.ok(widerruf.includes(de.geschenk.zustimmungPass), "Pass-Geschenk (DE)");
  assert.ok(widerrufEn.includes(en.geschenk.zustimmung), "Design-Geschenk (EN)");
  assert.ok(widerrufEn.includes(en.geschenk.zustimmungPass), "Pass-Geschenk (EN)");
});

test("Geschenk-Pässe: Laufzeiten der AGB (30, 90, 180, 360 Tage) wie am Server", () => {
  const { PASS_LAUFZEITEN } = require("../../../../../Backend/laden/paesse.js");
  const tage = Object.values(PASS_LAUFZEITEN).join(", ").replace(/, (\d+)$/, " oder $1");
  assert.ok(lies("../../Legal/Agb.jsx").includes(`${tage} Tagen`), `AGB nennen ${tage} Tage`);
  assert.ok(lies("../../Legal/AgbEn.jsx").includes(`${tage.replace(" oder ", " or ")} days`));
});
