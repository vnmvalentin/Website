// npm test -- Website — Kronkorken im Browser: Zahlformat und Name (config/kronkorken.js), welcher Reiter des Ladens zu
// einer Adresse gehört (utils/laden.js ladenReiter), welche Artikel in welchen Reiter gehören, und dass die Texte der
// Seite in beiden Sprachen vollständig sind und mit den Regeln des Servers rechnen (Backend/konto/kronkorken.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { formatKk, kkName, kkText } from "../../../config/kronkorken.js";
import { fuerGeld, fuerKronkorken, ladenReiter } from "../../../utils/laden.js";
import { LADEN_TEXTE } from "../ladenTexte.js";
import { shopKategorie } from "../../../config/shopNavigation.js";

const require = createRequire(import.meta.url);
const { REGELN } = require("../../../../../Backend/konto/kronkorken.js");

test("Zahlformat und Name in beiden Sprachen", () => {
  assert.equal(formatKk(12345, "de"), "12.345");
  assert.equal(formatKk(12345, "en"), "12,345");
  assert.equal(formatKk("kaputt"), "0");
  assert.equal(formatKk(9.9), "9");
  assert.equal(kkText(1, "de"), "1 Kronkorken");
  assert.equal(kkText(1, "en"), "1 bottle cap");
  assert.equal(kkText(1240, "en"), "1,240 bottle caps");
  assert.equal(kkName("de", 1), "Kronkorken");
});

test("Reiter aus der Adresse: alte Sprungziele führen weiter an die richtige Stelle", () => {
  const geld = ["blobby", "worldflip"];
  const kk = ["partykeller", "worldflip"];
  // ohne Sprungziel: Abo & VIP-Pass (Startseite des Ladens seit 29.11.2026)
  assert.deepEqual(ladenReiter("", geld, kk), { reiter: "abo", scrollZiel: "" });
  assert.deepEqual(ladenReiter("kronkorken", geld, kk), { reiter: "kronkorken", scrollZiel: "kronkorken" });
  assert.deepEqual(ladenReiter("abo", geld, kk), { reiter: "abo", scrollZiel: "abo" });
  assert.deepEqual(ladenReiter("vip", geld, kk), { reiter: "abo", scrollZiel: "vip" });
  assert.deepEqual(ladenReiter("designs", geld, kk), { reiter: "designs", scrollZiel: "designs" });
  assert.deepEqual(ladenReiter("designs-blobby", geld, kk), { reiter: "designs", scrollZiel: "designs-blobby" });
  // Gibt es ein Spiel in beiden, bleibt #designs-<spiel> bei den Designs für Geld
  assert.deepEqual(ladenReiter("designs-worldflip", geld, kk), { reiter: "designs", scrollZiel: "designs-worldflip" });
  // Nur für Kronkorken: der Reiter Kronkorken an seinem Balken
  assert.deepEqual(ladenReiter("designs-partykeller", geld, kk), { reiter: "kronkorken", scrollZiel: "kronkorken-partykeller" });
  // Unbekanntes Spiel: zu den Designs (dort fängt die Seite es ab)
  assert.deepEqual(ladenReiter("designs-gibts-nicht", geld, kk), { reiter: "designs", scrollZiel: "designs-gibts-nicht" });
});

test("Artikel je Reiter: Geld und Kronkorken getrennt, beides geht in beide", () => {
  const a = [{ id: "a", preisCent: 199, preisKk: null }, { id: "b", preisCent: null, preisKk: 300 }, { id: "c", preisCent: 199, preisKk: 900 }];
  assert.deepEqual(fuerGeld(a).map((x) => x.id), ["a", "c"]);
  assert.deepEqual(fuerKronkorken(a).map((x) => x.id), ["b", "c"]);
});

test("Texte: Kronkorken und Reiter in beiden Sprachen gleich vollständig, Zahlen aus den Regeln des Servers", () => {
  const de = LADEN_TEXTE.dict("de");
  const en = LADEN_TEXTE.dict("en");
  const schluessel = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? schluessel(v, `${p}${k}.`) : [`${p}${k}`])).sort();
  assert.deepEqual(schluessel(en.kk), schluessel(de.kk));
  assert.deepEqual(schluessel(en.reiter), schluessel(de.reiter));
  for (const t of [de, en]) {
    for (const weg of Object.values(t.kk.wege)) {
      const satz = weg.text(REGELN);
      assert.ok(satz.length > 10 && !satz.includes("undefined") && !satz.includes("NaN"), satz);
    }
    assert.ok(t.kk.wege.spielen.text(REGELN).includes(String(REGELN.tagXp)));
    assert.ok(t.kk.wege.zeit.text(REGELN).includes(String(REGELN.tagZeit)));
    for (const g of ["start", "xp", "zeit", "abzeichen", "abzeichen-weg", "laden", "zurueck", "sonst"]) assert.equal(typeof t.kk.grund[g], "function", g);
    assert.ok(!t.kk.grund.start("4500/3").includes("NaN"));
  }
});

// (seit dem Abend des 29.11.2026 wie die Reiter im Laden: Abo & VIP-Pass, dann Kronkorken, dann Designs)
test("Reiter „Shop“: Abo zuerst, dann Kronkorken, dann Designs", () => {
  for (const lang of ["de", "en"]) {
    const links = shopKategorie(lang).links;
    assert.deepEqual(links.slice(0, 3).map((l) => l.to), ["/laden#abo", "/laden#kronkorken", "/laden#designs"]);
    for (const l of links.slice(0, 3)) assert.ok(l.label && l.description);
  }
});
