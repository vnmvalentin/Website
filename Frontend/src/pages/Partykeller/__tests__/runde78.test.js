// npm test -- Partykeller — Runde 78 (4.12.2026): Barkeeper-Schicht an der großen Bar. Seite: Rezepte, Mixfenster
// (wie schnell Flaschen laufen, ob man mit normaler Reaktion einen Haken schafft), Bar-Karte mit Cocktail-Sorten,
// Verdrahtung zum Server. Die Regeln selbst prüft Backend/partykeller/__tests__/schicht.test.js (auch den Abgleich).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  COCKTAILS, DEKO, GLAESER, REZEPTE, SCHICHT, ZAPF_TEMPO, ZUTATEN, bewerte, hinterBar,
  inHinterBar, leererDrink, mischFarbe, rezeptFarbe, sterneText, spruch, SPRUECHE,
} from "../schicht.js";
import { GETRAENKE } from "../bar.js";

const quelle = (datei) => readFileSync(new URL(datei, import.meta.url), "utf8");

/** Ein Getränk so, wie das Mixfenster es nach Rezept baut. */
const nachRezept = (id) => {
  const r = REZEPTE[id];
  return { ...leererDrink(r.glas), eis: r.eis, zapfen: r.zapfen || 0, zutaten: { ...r.zutaten }, technik: r.technik, deko: [...r.deko] };
};

test("Jedes Rezept genau nach Karte gemixt: 100 Punkte, fünf Sterne, normale Stärke", () => {
  for (const id of Object.keys(REZEPTE)) {
    const u = bewerte(id, nachRezept(id));
    assert.equal(u.note, 100, id);
    assert.equal(u.sterne, 5, id);
    assert.equal(u.mal, 1, id);
    assert.deepEqual(u.fehler, [], id);
  }
});

test("Rezepte nutzen nur, was am Tresen steht; Cocktails sind Cocktails der Bar-Karte", () => {
  for (const [id, r] of Object.entries(REZEPTE)) {
    assert.ok(GLAESER[r.glas], `${id}: Glas`);
    for (const z of Object.keys(r.zutaten)) assert.ok(ZUTATEN[z], `${id}: ${z}`);
    for (const d of r.deko) assert.ok(DEKO[d], `${id}: ${d}`);
    assert.ok(GETRAENKE[r.art], `${id}: Glas-Art ${r.art} gibt es an der Bar`);
  }
  for (const id of COCKTAILS) assert.equal(REZEPTE[id].art, "cocktail", id);
  // jede Zutat ist Flasche (Schnaps, Saft) oder Stück — so gießt oder legt die Mixstation sie ins Glas (mixen.js)
  for (const [z, d] of Object.entries(ZUTATEN)) assert.ok(["sprit", "saft", "stueck"].includes(d.art), `${z}: ${d.art}`);
});

test("Flaschen und Zapfhahn: jede Menge aus einem Rezept braucht zwischen 0,8 und 3 Sekunden Drücken", () => {
  for (const [id, r] of Object.entries(REZEPTE)) {
    for (const [z, m] of Object.entries(r.zutaten)) {
      if (ZUTATEN[z].art === "stueck") continue;
      const s = m / ZUTATEN[z].fluss;
      assert.ok(s >= 0.8 && s <= 3, `${id}: ${z} ${m} cl dauert ${s.toFixed(2)} s`);
    }
    if (r.zapfen !== null) {
      const s = r.zapfen / ZAPF_TEMPO;
      assert.ok(s >= 0.8 && s <= 3, `${id}: zapfen dauert ${s.toFixed(2)} s`);
    }
  }
});

test("Wer 0,15 s zu spät loslässt, bekommt bei jeder Zutat noch den Haken (Genauigkeit ab 0,75)", () => {
  for (const [id, r] of Object.entries(REZEPTE)) {
    for (const [z, m] of Object.entries(r.zutaten)) {
      if (ZUTATEN[z].art === "stueck") continue;
      const toleranz = ZUTATEN[z].art === "sprit" ? 0.5 : 0.6;
      const a = 1 - (ZUTATEN[z].fluss * 0.15) / (m * toleranz);
      assert.ok(a >= 0.75, `${id}: ${z} nur ${a.toFixed(2)}`);
    }
    // ein perfekter Drink mit dieser Ungenauigkeit überall ist noch mindestens vier Sterne wert
    const d = nachRezept(id);
    for (const z of Object.keys(d.zutaten)) if (ZUTATEN[z].art !== "stueck") d.zutaten[z] += ZUTATEN[z].fluss * 0.15;
    if (r.zapfen !== null) d.zapfen += ZAPF_TEMPO * 0.15;
    assert.ok(bewerte(id, d).sterne >= 4, `${id}: ${bewerte(id, d).note}`);
  }
});

test("Mehr Schnaps als im Rezept macht den Drink stärker, weniger dünner (Grenzen 0,5 bis 1,6)", () => {
  const d = nachRezept("cubalibre");
  d.zutaten.rum = 6;
  assert.equal(bewerte("cubalibre", d).mal, 1.5);
  d.zutaten.rum = 20;
  assert.equal(bewerte("cubalibre", d).mal, 1.6);
  d.zutaten.rum = 1;
  assert.equal(bewerte("cubalibre", d).mal, 0.5);
  assert.equal(bewerte("bier", nachRezept("bier")).mal, 1, "Bier hat keinen Schnaps");
});

test("Farben: jeder Cocktail sieht anders aus, Grenadine färbt kräftig", () => {
  const farben = COCKTAILS.map(rezeptFarbe);
  assert.equal(new Set(farben).size, COCKTAILS.length);
  assert.equal(rezeptFarbe("bier"), "#e8a92a");
  const ohne = mischFarbe({ tequila: 4, osaft: 12 });
  const mit = mischFarbe({ tequila: 4, osaft: 12, grenadine: 2 });
  assert.ok(parseInt(mit.slice(3, 5), 16) < parseInt(ohne.slice(3, 5), 16), "mit Grenadine weniger Grün = röter");
  assert.equal(mischFarbe({ limette: 2 }), null, "Stücke färben nicht");
});

test("Hinter dem Tresen: Plätze liegen drin, eigenes Laufen wird hineingeschoben", () => {
  for (const p of SCHICHT.plaetze) assert.ok(hinterBar(p.x, p.z));
  assert.deepEqual(inHinterBar(10, 9), [SCHICHT.hinter.x0, SCHICHT.hinter.z1]);
  assert.ok(!hinterBar(SCHICHT.vor, 0));
  assert.equal(SCHICHT.hocker.length - 1, SCHICHT.pause, "der letzte Hocker ist die Pause des Barkeepers");
});

test("Kleinkram: Sterne als Text, Sprüche fest je Gast", () => {
  assert.equal(sterneText(3), "★★★☆☆");
  assert.equal(sterneText(9), "★★★★★");
  assert.equal(spruch(SPRUECHE.gut, 7), spruch(SPRUECHE.gut, 7));
  assert.equal(spruch([], 1), "");
  for (const id of Object.keys(REZEPTE)) if (id !== "trichter") assert.ok(SPRUECHE.bestellt[id]?.length, `Spruch für ${id}`);
});

test("Verdrahtung: Bar-Karte mit Sorten und „Schicht übernehmen“, Mixfenster schickt an pk:schicht", () => {
  const karte = quelle("../ui/BarKarte.jsx");
  assert.match(karte, /onWahl\("cocktail", id\)/);
  assert.match(karte, /tresen\.onSchicht/);
  const seite = quelle("../Keller.jsx");
  assert.match(seite, /emit\("pk:trinken", sorte \? \{ art, sorte \} : \{ art \}/);
  for (const art of ["an", "aus", "servieren", "tut"]) assert.match(seite, new RegExp(`"pk:schicht", \\{ art: "${art}"`), art);
  assert.match(seite, /socket\.on\("pk:feierabend"/);
  assert.match(seite, /tresenDa \|\| !!abrechnung/, "Mixfenster und Abrechnung halten das Spiel an");
  const server = quelle("../../../../../Backend/partykeller/socket.js");
  assert.match(server, /"pk:schicht": "schicht"/);
});
