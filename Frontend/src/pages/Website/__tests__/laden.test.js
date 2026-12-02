// npm test -- Website — Laden: Texte vollständig auf Englisch, Preise lesbar, die Schnellsuche zeigt /laden nur, wenn
// verkauft werden darf.
import { test } from "node:test";
import assert from "node:assert/strict";
import { missingKeys } from "../../../i18n/core.js";
import { LADEN_TEXTE } from "../ladenTexte.js";
import { euro, nachSpiel, eigenerBetragCent } from "../../../utils/laden.js";
import { seitenIndex, suche } from "../../../utils/schnellsuche.js";
import { PREMIUM_INCLUDES } from "../../../utils/billingApi.js";

test("Englisch ist vollständig (Laden)", () => {
  assert.deepEqual(missingKeys(LADEN_TEXTE.dict("de"), LADEN_TEXTE.dict("en")), []);
});

test("Preise: ganze Euro ohne Nachkommastellen, sonst mit zwei", () => {
  assert.equal(euro(500).replace(/\s/g, " "), "5 €");
  assert.equal(euro(199).replace(/\s/g, " "), "1,99 €");
  assert.equal(euro(2500, "en"), "€25");
});

test("Schnellsuche: Laden und Unterstützen nur mit freigegebenem Verkauf, jede Seite für sich", () => {
  assert.ok(!seitenIndex([], "de").some((e) => e.ziel === "/laden" || e.ziel === "/unterstuetzen"));
  assert.equal(suche(seitenIndex([], "de", { verkauf: true }), "unterstützen")[0].ziel, "/unterstuetzen");
  assert.equal(suche(seitenIndex([], "en", { verkauf: true }), "support")[0].ziel, "/unterstuetzen");
  assert.equal(suche(seitenIndex([], "de", { verkauf: true }), "laden")[0].ziel, "/laden");
  assert.equal(suche(seitenIndex([], "en", { verkauf: true }), "shop")[0].ziel, "/laden");
  assert.equal(suche(seitenIndex([], "de", { verkauf: true }), "abo")[0].ziel, "/laden");
});

test("Abo im Laden: die ausführliche Liste nennt genau die Punkte der Kurzliste", () => {
  for (const lang of ["de", "en"]) {
    const a = LADEN_TEXTE.dict(lang).abo;
    assert.equal(a.szenen.length + a.extras.length, PREMIUM_INCLUDES.length, lang);
    for (const p of [...a.szenen, ...a.extras]) assert.ok(p.titel && p.text, `${lang}: ${p.titel}`);
  }
  // Kurzliste (Dialog, AGB) beginnt jeden Punkt mit demselben Namen wie die ausführliche
  const de = LADEN_TEXTE.dict("de").abo;
  for (const p of [...de.szenen, ...de.extras]) assert.ok(PREMIUM_INCLUDES.some((z) => z.startsWith(p.titel)), p.titel);
});

test("Designs nach Spiel: Reihenfolge des Katalogs, Infos vom Server, ohne Info trotzdem eine Gruppe", () => {
  const artikel = [
    { id: "fs-a", spiel: "flick-soccer" }, { id: "wf-a", spiel: "worldflip" }, { id: "fs-b", spiel: "flick-soccer" }, { id: "x-a", spiel: "neu" },
  ];
  const spiele = { "flick-soccer": { name: { de: "Flick Soccer", en: "Flick Soccer" }, pfad: "/flick-soccer", wo: { de: "Profil", en: "Profile" } } };
  const g = nachSpiel(artikel, spiele);
  assert.deepEqual(g.map((x) => x.spiel), ["flick-soccer", "worldflip", "neu"]);
  assert.deepEqual(g[0].artikel.map((a) => a.id), ["fs-a", "fs-b"]);
  assert.equal(g[0].info.pfad, "/flick-soccer");
  assert.equal(g[1].info.pfad, "/");
  assert.equal(g[1].info.wo, null);
  assert.deepEqual(nachSpiel(), []);
});

test("Eigener Betrag: ganze Euro innerhalb der Grenzen des Servers, sonst nichts", () => {
  assert.equal(eigenerBetragCent("2", 200, 50000), 200);
  assert.equal(eigenerBetragCent(" 42 ", 200, 50000), 4200);
  assert.equal(eigenerBetragCent("500", 200, 50000), 50000);
  for (const t of ["", "1", "501", "7,50", "7.5", "-5", "zehn", "5€", null, undefined]) assert.equal(eigenerBetragCent(t, 200, 50000), null, String(t));
});
