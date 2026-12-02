// npm test -- Legal — die englischen Fassungen der Rechtsseiten laufen nicht still von den deutschen weg:
// gleiche Abschnitte, gleiche Verweise auf Gesetzesartikel, vollständige Beschriftungen und Abo-Liste.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LEGAL, LEGAL_LINKS, LEGAL_LANGS, legalLabel } from "../../../config/legal.js";
import { PREMIUM_INCLUDES, PREMIUM_INCLUDES_EN, VIP_INCLUDES, VIP_INCLUDES_EN } from "../../../utils/billingApi.js";
import { LADEN_TEXTE } from "../../Website/ladenTexte.js";

const hier = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const lies = (name) => fs.readFileSync(path.join(hier, name), "utf8");
const abschnitte = (text) => (text.match(/<Section title=/g) || []).length;
/** Nummern der genannten Artikel bzw. Paragrafen, sortiert — sprachunabhängig vergleichbar. */
const nummern = (text, muster) => [...text.matchAll(muster)].map((m) => m[1]).sort();

test("Verweise der Rechtsseiten haben eine englische Beschriftung", () => {
  assert.deepEqual(LEGAL_LANGS, ["de", "en"]);
  for (const l of LEGAL_LINKS) {
    assert.ok(l.labelEn, l.to);
    assert.equal(legalLabel(l, "en"), l.labelEn);
    assert.equal(legalLabel(l, "de"), l.label);
  }
  assert.ok(LEGAL.standEn && LEGAL.countryEn);
  // Dasselbe Datum in beiden Sprachen: Tag und Jahr stehen in beiden Angaben
  const [tag, jahr] = [LEGAL.stand.match(/^(\d+)\./)[1], LEGAL.stand.match(/(\d{4})$/)[1]];
  assert.ok(LEGAL.standEn.startsWith(`${tag} `) && LEGAL.standEn.endsWith(jahr), `${LEGAL.stand} / ${LEGAL.standEn}`);
});

test("Jede Rechtsseite hat auf Englisch dieselben Abschnitte wie auf Deutsch", () => {
  for (const seite of ["Datenschutz", "Agb", "Widerruf"]) {
    const de = lies(`${seite}.jsx`), en = lies(`${seite}En.jsx`);
    assert.equal(abschnitte(en), abschnitte(de), seite);
    assert.ok(de.includes(`import ${seite}En from "./${seite}En"`), `${seite}: englische Fassung eingebunden`);
    assert.ok(en.includes('lang="en"'), `${seite}En: Rahmen auf Englisch`);
  }
  // Impressum: beide Fassungen in einer Datei, also doppelt so viele Abschnitte wie eine Fassung
  assert.equal(abschnitte(lies("Impressum.jsx")) % 2, 0);
});

test("Datenschutz: dieselben DSGVO-Artikel in beiden Fassungen", () => {
  const de = nummern(lies("Datenschutz.jsx"), /Art\. (\d+)/g);
  const en = nummern(lies("DatenschutzEn.jsx"), /Art\. (\d+)/g);
  assert.ok(de.length >= 15, `nur ${de.length} Artikel gefunden`);
  assert.deepEqual(en, de);
  // Fristen und Aufbewahrung stehen gleich da
  for (const zahl of ["120", "1, 7 "]) assert.ok(lies("DatenschutzEn.jsx").includes(zahl) && lies("Datenschutz.jsx").includes(zahl), zahl);
});

test("AGB: Abo-Liste auf Englisch vollständig und mit denselben Namen wie im Laden", () => {
  assert.equal(PREMIUM_INCLUDES_EN.length, PREMIUM_INCLUDES.length);
  const en = LADEN_TEXTE.dict("en").abo;
  for (const p of [...en.szenen, ...en.extras]) assert.ok(PREMIUM_INCLUDES_EN.some((z) => z.startsWith(p.titel)), p.titel);
  // Reihenfolge wie im Deutschen: die Win-Challenge- und Bingo-Punkte stehen an denselben Stellen
  PREMIUM_INCLUDES.forEach((z, i) => {
    for (const kopf of ["Win Challenge:", "Bingo:", "Hype Train:"]) assert.equal(PREMIUM_INCLUDES_EN[i].startsWith(kopf), z.startsWith(kopf), `${i}: ${z}`);
  });
});

test("Widerruf: Frist und Formular in beiden Fassungen", () => {
  const de = lies("Widerruf.jsx"), en = lies("WiderrufEn.jsx");
  assert.ok(de.includes("vierzehn Tagen") && en.includes("14 days"));
  assert.deepEqual(nummern(en, /Section (\d+) \(/g), ["356"]);
  assert.ok(de.includes("§ 356 Abs. 5 BGB"));
  // Das Formular hat in beiden Sprachen gleich viele Zeilen zum Ausfüllen
  const zeilen = (t) => (t.split("Muster-Widerrufsformular\">")[1] || t.split("Model withdrawal form\">")[1]).match(/<p>/g).length;
  assert.equal(zeilen(en), zeilen(de));
});

test("AGB: VIP-Pass in beiden Fassungen, Liste gleich lang, Preis und Widerruf genannt", () => {
  assert.equal(VIP_INCLUDES_EN.length, VIP_INCLUDES.length);
  assert.ok(VIP_INCLUDES.length >= 5);
  for (const [datei, liste, preis] of [["Agb.jsx", "VIP_INCLUDES", "VIP_PRICE"], ["AgbEn.jsx", "VIP_INCLUDES_EN", "VIP_PRICE"]]) {
    const text = lies(datei);
    assert.ok(text.includes(`items={${liste}}`), `${datei}: Liste`);
    assert.ok(text.includes(`{${preis}}`), `${datei}: Preis`);
  }
  assert.ok(lies("Widerruf.jsx").includes("VIP-Pass (*)") && lies("WiderrufEn.jsx").includes("VIP pass (*)"), "im Muster-Formular");
});
