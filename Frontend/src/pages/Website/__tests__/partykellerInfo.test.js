// npm test -- partykellerInfo — die Seite /partykeller/info behauptet nur, was der Server auch so hält, verrät keine
// Geheimnisse des Clubs und ist an allen Stellen angeschlossen (Route, Vorrendern, Sitemap).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BEREICHE, FRAGEN, INFO_PFAD, KOPF, MAX_LEUTE, SCHRITTE, SEO_TEXTE, TAENZE_ZAHL, baueJsonLd, spielJsonLd } from "../partykellerInfoTexte.js";

const FRONTEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const lies = (...teile) => fs.readFileSync(path.join(FRONTEND, ...teile), "utf8");
const keller = lies("..", "Backend", "partykeller", "keller.js");
const alleTexte = [SEO_TEXTE.title, SEO_TEXTE.description, KOPF.h1, KOPF.lead, ...BEREICHE.flatMap((b) => [b.titel, b.text]), ...SCHRITTE.flatMap((s) => [s.name, s.text]), ...FRAGEN.flatMap((f) => [f.q, f.a])];

test("Saalgröße und Zahl der Tänze stimmen mit dem Server überein", () => {
  assert.equal(Number(keller.match(/const MAX_LEUTE = (\d+)/)[1]), MAX_LEUTE, "MAX_LEUTE in keller.js hat sich geändert — Texte der Info-Seite (und Keller.jsx, og/ogMeta.js) mitziehen");
  const taenze = keller.match(/const TAENZE = \[([\s\S]*?)\];/)[1].match(/"[a-z0-9]+"/gi).length;
  assert.equal(taenze, TAENZE_ZAHL, "Das Tänze-Rad hat sich geändert — TAENZE_ZAHL mitziehen");
});

test("Keine Geheimnisse des Clubs im Text", () => {
  // (was man im Club selbst finden soll: Einsätze, Hausdrink, Tresor, lose Stelle am Geländer, stecken gebliebener Aufzug …)
  const tabu = /razzia|polizei|feuerwehr|krankenwagen|sanit|hausdrink|tresor|gel[aä]nder|stecken|kaugummi|spiegelregen|mondgesicht|andenken|stripp/i;
  for (const t of alleTexte) assert.ok(!tabu.test(t), `Geheimnis im Text: ${t.slice(0, 80)}`);
});

test("Beschreibung passt in die Suchvorschau, Titel ist nicht zu lang", () => {
  assert.ok(SEO_TEXTE.description.length <= 230, `Beschreibung ${SEO_TEXTE.description.length} Zeichen`);
  assert.ok(`${SEO_TEXTE.title} - vnmvalentin`.length <= 78, "Titel zu lang");
});

test("Strukturierte Daten: Spiel kostenlos, Fragen wie auf der Seite, Brotkrumen", () => {
  const [spiel, faq, krumen] = baueJsonLd();
  assert.deepEqual(spiel["@type"], ["VideoGame", "WebApplication"]);
  assert.equal(spiel.offers.price, "0");
  assert.equal(spiel.numberOfPlayers.maxValue, MAX_LEUTE);
  assert.equal(spiel.url, "https://vnmvalentin.de/partykeller");
  assert.equal(faq.mainEntity.length, FRAGEN.length);
  for (const [i, f] of FRAGEN.entries()) assert.equal(faq.mainEntity[i].acceptedAnswer.text, f.a);
  assert.equal(krumen.itemListElement.at(-1).item, `https://vnmvalentin.de${INFO_PFAD}`);
  assert.equal(spielJsonLd().name, "Partykeller");
  JSON.parse(JSON.stringify(baueJsonLd()));
});

test("Angeschlossen: Route, Vorrendern, Sitemap, Link von der Spielseite", () => {
  assert.match(lies("src", "App.jsx"), /path="partykeller\/info"/);
  assert.match(lies("prerender.js"), /'\/partykeller\/info'/);
  const sitemap = lies("public", "sitemap.xml");
  assert.match(sitemap, /<loc>https:\/\/vnmvalentin\.de\/partykeller<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/vnmvalentin\.de\/partykeller\/info<\/loc>/);
  // (seit Runde 66 steht der Link auf dem Startbildschirm: Keller.jsx und die vorgerenderte Fassung reichen den Pfad hinein)
  assert.match(lies("src", "pages", "Partykeller", "ui", "StartSchirm.jsx"), /href=\{infoPfad\}/);
  assert.match(lies("src", "pages", "Partykeller", "Keller.jsx"), /infoPfad=\{INFO_PFAD\}/);
  assert.match(lies("src", "pages", "Partykeller", "ui", "StartVorschau.jsx"), /infoPfad=\{INFO_PFAD\}/);
  // /partykeller selbst wird vorgerendert — sonst ist dist/partykeller/ ein Ordner ohne index.html, und nginx antwortet
  // auf /partykeller mit 301 nach /partykeller/ und 403 (Runde 66b, 2.12.2026)
  assert.match(lies("prerender.js"), /'\/partykeller',/);
});
