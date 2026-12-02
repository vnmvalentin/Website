// npm test -- Website — „Warenkorb only“ (Runde 61, 02.12.2026): Ein Design für Geld hat genau einen Weg, den Warenkorb.
// Der Server lehnt den Einzelkauf ab (Backend/laden/ladenRoutes.js, fehler "korb"); dieser Test hält fest, dass keine
// Seite ihn wieder anbietet — sonst stünde irgendwo ein Kaufen-Knopf, der nur eine Fehlermeldung bringt.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LADEN_TEXTE } from "../ladenTexte.js";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const lies = (datei) => fs.readFileSync(path.join(SRC, datei), "utf8");

test("kein Einzelkauf eines Designs für Geld: nur der Warenkorb öffnet eine Bezahlseite", () => {
  const laden = lies("pages/Website/Laden.jsx");
  assert.ok(!/KaufFenster/.test(laden), "Laden.jsx bindet das Kauf-Fenster für einzelne Designs nicht mehr ein");
  assert.ok(/WarenkorbFenster/.test(laden) && /onKorb: inDenKorb/.test(laden));
  const balken = lies("pages/Website/LadenBalken.jsx");
  assert.ok(!/t\.kaufen\b/.test(balken), "im Balken steht für Geld kein „Kaufen“ mehr");
  assert.ok(/t\.korb\.inDenKorb/.test(balken));
  for (const datei of ["utils/laden.js", "pages/Website/ladenKauf.jsx", "pages/Partykeller/ladenKauf.js", "pages/Partykeller/ui/KaufLeiste.jsx"]) {
    const text = lies(datei).split(/\r?\n/).filter((z) => !/^\s*(\/\/|\*|\/\*)/.test(z)).join("\n");
    assert.ok(!/typ:\s*["']artikel["']/.test(text), `${datei}: schickt keinen Einzelkauf (typ "artikel") mehr`);
    assert.ok(!/bezahleStueck/.test(text), `${datei}: keine eigene Bezahlseite je Stück`);
  }
  assert.ok(/legeInKorb/.test(lies("pages/Partykeller/ui/KaufLeiste.jsx")), "im Partykeller führt der Geldpreis in den Warenkorb");
});

test("Texte für den Warenkorb-Knopf und die Rückmeldung gibt es in beiden Sprachen", () => {
  for (const lang of LADEN_TEXTE.langs) {
    const t = LADEN_TEXTE.dict(lang);
    for (const n of [0, 1, 3]) assert.ok(t.korb.knopfAria(n).length > 5, `${lang}: knopfAria(${n})`);
    assert.ok(t.korb.hinein("Mondstoff").includes("Mondstoff"));
    assert.ok(t.oderGeldImKorb("1,99 €").includes("1,99 €") && t.oderGeld("1,99 €").includes("1,99 €"));
    for (const k of ["leerKurz", "herausnehmen", "zuDenDesigns", "leer"]) assert.equal(typeof t.korb[k], "string", `${lang}: korb.${k}`);
  }
});
