// npm test -- Partykeller — Runde 74 (3.12.2026): Abzeichen des Betreibers in Rot oder Schatten (Platz „abzeichen“, nur
// für den Betreiber), und das Namensschild zeigt die Sachen nach dem Umziehen sofort — nicht erst beim nächsten vollen
// Saalstand (Nutzer: Namensschild auf Regenbogen, aber es blieb normal, bis er neu ausgerüstet hatte).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { EFFEKT_FARBEN, GRUPPEN, LEER_NAME, NUR_ADMIN, TEILE, betreiberArt, sauberTeile, teileFuerSchild } from "../teile.js";
import { zufallsOutfit } from "../umkleide.js";

const require = createRequire(import.meta.url);
const server = require("../../../../../Backend/partykeller/keller.js");

test("Abzeichen: ein Platz nur für den Betreiber — ohne Wahl rot, 1 = Schatten", () => {
  assert.deepEqual(TEILE.abzeichen, ["Schatten"]);
  assert.equal(NUR_ADMIN.has("abzeichen"), true);
  assert.equal(LEER_NAME.abzeichen, "Rot");
  const gruppe = GRUPPEN.find((g) => g.plaetze.some(([platz]) => platz === "abzeichen"));
  assert.ok(gruppe?.nurAdmin, "steht im Reiter „Nur für dich als Betreiber“");
  assert.equal(betreiberArt({ abzeichen: 1 }), "schatten");
  assert.equal(betreiberArt({ abzeichen: 0 }), "rot");
  assert.equal(betreiberArt(null), "rot");
  assert.equal(sauberTeile({ abzeichen: 1 }).abzeichen, 1);
  assert.equal(sauberTeile({ abzeichen: 2 }).abzeichen, 0);
  // Seite und Server zählen gleich viele Stücke
  assert.equal(server.TEILE.abzeichen, TEILE.abzeichen.length);
  // „Zufall“ in der Umkleide fasst den Platz nie an
  for (let i = 0; i < 40; i += 1) assert.equal(zufallsOutfit({ abzeichen: 1 }, () => true).abzeichen, 1);
});

test("Namensschild: eigene Sachen aus dem zuletzt geschickten Satz, fremde aus pk:status, sonst aus dem Saalstand", () => {
  // so stand es beim Betreten im Saalstand: noch keine Sachen (der Satz kommt erst danach mit pk:status)
  const ich = { id: 1, teile: {} };
  const ben = { id: 2, teile: { namensfarbe: 1 } };
  const regenbogen = EFFEKT_FARBEN.namensfarbe.indexOf("regenbogen") + 1;
  assert.ok(regenbogen > 0);
  // eigener Satz: Regenbogen — das Schild zeigt ihn, auch wenn der Saalstand noch nichts weiß
  assert.equal(teileFuerSchild(ich, 1, { namensfarbe: regenbogen }, {}).namensfarbe, regenbogen);
  // noch nichts geschickt: der Saalstand
  assert.equal(teileFuerSchild(ich, 1, null, {}), ich.teile);
  // Ben zieht sich um (pk:status): sein Schild folgt sofort
  assert.equal(teileFuerSchild(ben, 1, { namensfarbe: regenbogen }, { 2: { namensfarbe: 3 } }).namensfarbe, 3);
  // nach einem vollen Saalstand (neu leer): wieder der Saalstand
  assert.equal(teileFuerSchild(ben, 1, null, {}).namensfarbe, 1);
  // ohne Person nichts
  assert.equal(teileFuerSchild(null, 1, null, {}), null);
});

test("Keller.jsx: das Namensschild liest die Sachen über teileFuerSchild, pk:status hält sie mit", async () => {
  const fs = await import("node:fs");
  const quelle = fs.readFileSync(new URL("../Keller.jsx", import.meta.url), "utf8");
  assert.ok(!quelle.includes("namensFarbe(p)"), "Namensschild liest nicht mehr direkt aus dem Saalstand");
  assert.ok(quelle.includes("namensFarbe(schildTeile(p))"));
  assert.match(quelle, /setTeileNeu\(\(a\) => \(\{ \.\.\.a, \[s\.id\]: s\.teile \}\)\)/, "pk:status merkt sich die Sachen");
  assert.match(quelle, /setMeineTeile\(satz\)/, "der eigene Satz wird gemerkt");
  assert.match(quelle, /<BetreiberAbzeichen art=\{betreiberArt\(schildTeile\(p\)\)\} \/>/);
});
