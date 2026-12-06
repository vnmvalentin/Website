// npm test -- Partykeller — Runde 84 (4.12.2026): die sechs Cocktails der Mixstation an der großen Bar bestellen (auch ohne
// Schicht), Zuckerwatte und Crêpes an den Buden der Festwiese. Geprüft werden die Farben der Cocktails, die Dinge für die
// Hand (../scene/budenEssen3d.js), die Sorten und die Verdrahtung; wie es im Spiel aussieht und was die Verkäufer kosten,
// zeigt der Prüfstand (Bilder, Zeichenaufrufe). Die Serverseite: Backend/partykeller/__tests__/runde84.test.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { COCKTAILS, REZEPTE, rezeptFarbe } from "../schicht.js";
import { BUDEN, BUDEN_ESSEN, SPEISEN } from "../festwiese.js";
import { baueSpeiseHand, entsorgeSpeise, speiseKey } from "../scene/budenEssen3d.js";

const quelle = (datei) => readFileSync(new URL(datei, import.meta.url), "utf8");
const rgb = (hex) => {
  const c = parseInt(hex.slice(1), 16);
  return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
};
const hoehe = (ding) => new THREE.Box3().setFromObject(ding.group).max.y;

test("Bar-Karte: die sechs Cocktails nur an der großen Bar, mit Zutaten-Zeile; dort kein allgemeiner „Cocktail“", () => {
  const q = quelle("../ui/BarKarte.jsx");
  assert.match(q, /karteFuer\(ort\)\.filter\(\(\[art\]\) => !\(tresen && art === "cocktail"\)\)/);
  assert.match(q, /\{tresen && \(\s*<div className="pk-bar-wahl pk-bar-cocktails"/);
  assert.match(q, /onClick=\{\(\) => onWahl\("cocktail", id\)\}/);
  for (const id of COCKTAILS) assert.match(q, new RegExp(`\\b${id}: "[^"]+"`), `${id}: Zeile auf der Karte`);
  // die Sorte geht mit der Bestellung zum Server, der Hinweis nennt den Cocktail
  const k = quelle("../Keller.jsx");
  assert.match(k, /REZEPTE\[res\.glas\.sorte\]\?\.name/);
});

test("Cocktail-Farben: Blue Lagoon blau, Espresso Martini dunkel, alle sechs verschieden", () => {
  const farben = COCKTAILS.map((id) => rezeptFarbe(id));
  assert.equal(new Set(farben).size, COCKTAILS.length, `alle verschieden: ${farben.join(" ")}`);
  const [r, g, b] = rgb(rezeptFarbe("bluelagoon"));
  assert.ok(b > r + 50 && b > g, `Blue Lagoon blau: ${rezeptFarbe("bluelagoon")}`);
  const [er, eg, eb] = rgb(rezeptFarbe("espresso"));
  assert.ok((er + eg + eb) / 3 < 110, `Espresso Martini dunkel: ${rezeptFarbe("espresso")}`);
  const [sr, , sb] = rgb(rezeptFarbe("sunrise"));
  assert.ok(sr > sb + 120, `Tequila Sunrise orange: ${rezeptFarbe("sunrise")}`);
  for (const id of COCKTAILS) assert.equal(REZEPTE[id].art, "cocktail");
});

test("Buden-Sorten: jede Bude mit Essen hat ihren Eintrag, jede Sorte einen Namen und Farben", () => {
  const mitEssen = BUDEN.filter((b) => b.essen).map((b) => b.essen).sort();
  assert.deepEqual(mitEssen, ["crepe", "zuckerwatte"]);
  for (const b of BUDEN.filter((x) => x.essen)) {
    const E = BUDEN_ESSEN[b.essen];
    assert.equal(E.z, b.z, `${b.essen}: Standpunkt vor der eigenen Bude`);
    assert.ok(E.x < b.x, `${b.essen}: Standpunkt auf der Gassenseite (vor der Theke)`);
  }
  for (const [art, E] of Object.entries(BUDEN_ESSEN)) {
    const S = SPEISEN[art];
    assert.ok(S?.name && S.frage && S.hinweis, `${art}: Texte`);
    assert.deepEqual(Object.keys(S.sorten), E.sorten, `${art}: dieselben Sorten wie der Server`);
    for (const [id, s] of Object.entries(S.sorten)) {
      assert.ok(s.name, `${art}/${id}: Name`);
      assert.ok(s.farben.length >= 1 && s.farben.every((f) => /^#[0-9a-f]{6}$/i.test(f)), `${art}/${id}: Farben`);
    }
  }
  assert.ok(BUDEN_ESSEN.crepe.nuechtern > 0, "Crêpes machen etwas nüchterner");
  assert.equal(BUDEN_ESSEN.zuckerwatte.nuechtern, 0, "Zuckerwatte nicht");
});

test("Essen für die Hand: jede Sorte gebaut, wenige Netze, wird beim Essen kleiner, wird ganz freigegeben", () => {
  for (const [art, S] of Object.entries(SPEISEN)) {
    for (const sorte of Object.keys(S.sorten)) {
      const ding = baueSpeiseHand({ art, sorte });
      assert.ok(ding, `${art}/${sorte}: gebaut`);
      assert.equal(ding.key, `${art}:${sorte}`);
      let netze = 0;
      ding.group.traverse((o) => { if (o.isMesh) netze += 1; });
      assert.ok(netze <= 3, `${art}/${sorte}: ${netze} Netze`);
      const ganz = hoehe(ding);
      ding.setze(0.25);
      const rest = hoehe(ding);
      assert.ok(rest < ganz - 0.03, `${art}/${sorte}: kleiner nach dem Essen (${ganz.toFixed(3)} → ${rest.toFixed(3)})`);
      ding.setze(5);
      assert.ok(Math.abs(hoehe(ding) - ganz) < 1e-6, `${art}/${sorte}: mehr als ganz geht nicht`);
      const geos = [];
      ding.group.traverse((o) => { if (o.isMesh) geos.push(o.geometry); });
      let weg = 0;
      for (const geo of geos) geo.addEventListener("dispose", () => { weg += 1; });
      entsorgeSpeise(ding);
      assert.equal(weg, geos.length, `${art}/${sorte}: alles freigegeben`);
    }
  }
  // unbekannte Sorte: die erste; unbekanntes Essen und Döner: nichts (der Döner hat seinen eigenen Bau)
  assert.ok(baueSpeiseHand({ art: "crepe", sorte: "kaviar" }));
  assert.equal(baueSpeiseHand({ art: "pizza", sorte: "salami" }), null);
  assert.equal(baueSpeiseHand(null), null);
  assert.equal(speiseKey(null), "doener");
  assert.equal(speiseKey({ art: "pizza", sorte: "x" }), "doener");
  assert.equal(speiseKey({ art: "zuckerwatte", sorte: "blau" }), "zuckerwatte:blau");
});

test("Verdrahtung: Theke → Karte → pk:doener holen; Saalstand und Ereignis tragen die Sorte bis in die Hand", () => {
  const k = quelle("../Keller.jsx");
  assert.match(k, /emit\("pk:doener", \{ art: "holen", was, sorte \}/);
  assert.match(k, /onBude: \(was\) => cb\.current\.bude\(was\)/);
  assert.match(k, /<BudenKarte was=\{budeOffen\}/);
  assert.match(k, /\|\| !!budeOffen \|\|/, "die Karte gibt die Maus frei wie die anderen Fenster");
  assert.match(k, /d\.speise \|\| null/);
  const s = quelle("../scene/saalSzene.js");
  assert.match(s, /const speiseVon = new Map\(\);/);
  assert.match(s, /return \{ bude: was \}/);
  assert.match(s, /opts\.onBude\?\.\(z\.bude\)/);
  assert.match(s, /saal\.wiese\.budenLeute/);
  // die Verkäufer kosten Zeichenaufrufe: nur in der Budengasse zeichnen (Prüfstand: 45 Aufrufe, 0,5 ms)
  assert.match(s, /v\.holder\.visible = nah;/);
  const karte = quelle("../ui/BudenKarte.jsx");
  assert.match(karte, /SPEISEN\[was\]/);
});
