// npm test -- Website — Designs aus dem Laden in den Spielen (Spur D, Anschluss kosmetik-artikel): Jedes Design, das ein
// Spiel als „aus dem Laden“ führt, ist ein gültiger Artikel desselben Spiels im Katalog des Servers
// (Backend/laden/katalog.js — ohne Datenbank, gefahrlos per require lesbar), und umgekehrt hat jeder Artikel ein Design.
// Dazu die Regeln: gekauft = wählbar, nicht gekauft = nie (auch nicht über Erfolge), fremde Blobs zeigen alles.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SKINS, SKIN_IDS, isUnlocked } from "../../FlickSoccer/engine/skins.js";
import { FREIE_FARBEN, LADEN_FARBEN, SKIN_COLORS, farbeErlaubt, waehlbareFarben, FREIE_ACCESSOIRES, FREIE_HUETE, FREIE_OUTFITS, LADEN_ACCESSOIRES, LADEN_BLOB, LADEN_HUETE, LADEN_MUSTER, LADEN_OUTFITS, SKIN_ACCESSOIRES, SKIN_HATS, SKIN_MUSTER, SKIN_OUTFITS, accessoireErlaubt, eigenerSkin, hutErlaubt, musterErlaubt, normalizeSkin, outfitErlaubt, randomSkin, waehlbareAccessoires, waehlbareHuete, waehlbareMuster, waehlbareOutfits } from "../../Worldflip/skins.js";
import { ZIER, eigeneZier, merkeZier, sauberZier, zierErlaubt } from "../../Blobby/zier.js";
import { ARTEN, ART_IDS, DESIGN_MAX, LADEN_DESIGNS, designErlaubt, eigenerLook, eigenesDesign, gezeigt, merkeDesign, sauberDesign } from "../../Blobby/designs.js";
import { ladenBesitzSofort } from "../../../utils/spielstand.js";
import { HUT_IDS } from "../../GardenGame/engine/huete.js";
import { ALLE_SKINS, FELLMUSTER, LADEN_KOSTUEME, istFreigeschaltet as farmSkinFrei } from "../../GardenGame/ui/wardrobe.js";
import { SHOP_SPIELE, shopKategorie } from "../../../config/shopNavigation.js";
import { LADEN as PARTYKELLER_LADEN } from "../../Partykeller/teile.js";

const require = createRequire(import.meta.url);
const { ARTIKEL, AUSGELAUFEN, gueltigeArtikel } = require("../../../../../Backend/laden/katalog.js");
// Farm: Katalog am Server (ohne Abhängigkeiten), gezeichnet im Browser (engine/huete.js)
const { RESKIN_KATALOG } = require("../../../../../Backend/garden/core/reskins.js");
const FARM_LADEN = Object.values(RESKIN_KATALOG).flat().filter((e) => e.laden);
// Farm: Deko-Pakete (ein Artikel je Thema, schaltet Stücke im Deko-Shop frei)
const { DEKO_PAKETE } = require("../../../../../Backend/garden/core/dekoPakete.js");
const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../public");

function speicher(start = {}) {
  const m = new Map(Object.entries(start).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

// Was die Spiele aus dem Laden führen: [Artikel-ID, Spiel]
const IM_SPIEL = [
  ...SKIN_IDS.filter((id) => SKINS[id].laden).map((id) => [SKINS[id].laden, "flick-soccer"]),
  ...Object.values(LADEN_FARBEN).map((id) => [id, "worldflip"]),
  ...Object.values(LADEN_HUETE).map((id) => [id, "worldflip"]),
  ...Object.values(LADEN_MUSTER).map((id) => [id, "worldflip"]),
  ...Object.values(LADEN_OUTFITS).map((id) => [id, "worldflip"]),
  ...Object.values(LADEN_ACCESSOIRES).map((id) => [id, "worldflip"]),
  ...ZIER.filter((z) => z.laden).map((z) => [z.laden, "blobby"]),
  ...LADEN_DESIGNS.map((d) => [d.laden, "blobby"]),
  ...FARM_LADEN.map((e) => [e.laden, "garden"]),
  ...DEKO_PAKETE.map((p) => [p.laden, "garden"]),
  ...Object.values(PARTYKELLER_LADEN).flatMap((platz) => Object.values(platz).map((s) => [s.id, "partykeller"])),
];

test("Reiter „Shop“: jedes Spiel mit Designs im Katalog hat seinen Punkt, und keiner führt ins Leere", () => {
  const imKatalog = [...new Set(gueltigeArtikel().map((a) => a.spiel))].sort();
  assert.deepEqual(SHOP_SPIELE.map((s) => s.spiel).sort(), imKatalog);
  for (const lang of ["de", "en"]) {
    const reiter = shopKategorie(lang);
    assert.equal(reiter.to, "/laden");
    for (const l of reiter.links) assert.ok(l.label && l.description && l.to.startsWith("/laden#"), `${lang}: ${l.id}`);
    for (const s of SHOP_SPIELE) assert.ok(reiter.links.some((l) => l.to === `/laden#designs-${s.spiel}`), `${lang}: ${s.spiel}`);
  }
});

test("Farm: jeder Laden-Hut wird im Browser gezeichnet", () => {
  const huete = RESKIN_KATALOG.hut.filter((e) => e.laden);
  assert.ok(huete.length >= 2);
  for (const e of huete) assert.ok(HUT_IDS.includes(e.id), e.id);
});

test("Spiel ↔ Katalog: jedes Laden-Design ist ein gültiger Artikel seines Spiels, jeder Artikel hat ein Design", () => {
  const gueltig = gueltigeArtikel(ARTIKEL, { error: (m) => assert.fail(m) });
  const nachId = new Map(gueltig.map((a) => [a.id, a]));
  // Blobby Volley (2D) kennt seine Stoffe und Accessoires weiter, verkauft werden sie seit 4.12.2026 nicht mehr
  const ausgelaufen = new Map(AUSGELAUFEN.map((a) => [a.id, a]));
  for (const [id, spiel] of IM_SPIEL) {
    const a = nachId.get(id) || ausgelaufen.get(id);
    assert.ok(a, `${id} fehlt im Katalog`);
    assert.equal(a.spiel, spiel, id);
  }
  const imSpiel = new Set(IM_SPIEL.map(([id]) => id));
  for (const a of gueltig) {
    assert.ok(imSpiel.has(a.id), `${a.id}: kein Spiel zeigt dieses Design`);
    // Einzelne Designs 1,99 €, besondere Katzen-Kostüme 2,99 € (beides Nutzerwahl), Bundles für alle Tiere 4,99 €
    // Artikel nur für Kronkorken (seit 29.11.2026, z. B. Partykeller) haben keinen Euro-Preis; ihren Rahmen prüft der Katalog
    if (a.preisCent == null) {
      assert.ok(Number.isInteger(a.preisKk), `${a.id}: Preis in Kronkorken`);
    } else {
      const preis = a.id.startsWith("gf-tiere-") ? 499 : a.id.startsWith("gf-deko-") ? 399 : a.id.startsWith("gf-kostuem-") ? 299 : 199;
      assert.equal(a.preisCent, preis, `${a.id}: Preis wie gewählt`);
    }
    assert.ok(a.text?.de && a.text?.en, `${a.id}: Text DE/EN`);
    assert.ok(fs.existsSync(path.join(PUBLIC, a.bild)), `${a.id}: Bild ${a.bild} fehlt`);
  }
});

test("Blobby: ausgelaufene Stoffe und Accessoires haben ihren Ersatz am Blob — dasselbe Muster, derselbe Hut", () => {
  for (const a of AUSGELAUFEN) {
    const stoff = ARTEN.stoff.liste.findIndex((e) => e.laden === a.id);
    const zier = ZIER.findIndex((e) => e.laden === a.id);
    assert.ok(stoff > 0 || zier > 0, `${a.id}: kein Blobby-Design`);
    if (stoff > 0) {
      assert.equal(LADEN_MUSTER[stoff], a.ersatz, `${a.id}: Muster mit derselben Nummer`);
      assert.equal(SKIN_MUSTER[stoff], ARTEN.stoff.liste[stoff].name);
    } else {
      const hut = Number(Object.keys(LADEN_HUETE).find((h) => LADEN_HUETE[h] === a.ersatz));
      assert.ok(Number.isInteger(hut), `${a.id}: Ersatz-Hut ${a.ersatz} fehlt in LADEN_HUETE`);
      assert.equal(SKIN_HATS[hut], ZIER[zier].name);
    }
  }
  // Blobby 3D verkauft nur noch Ball und Platz
  const verkauft = ARTIKEL.filter((a) => a.spiel === "blobby").map((a) => a.id);
  assert.ok(verkauft.length > 0 && verkauft.every((id) => /^bv-(ball|platz)-/.test(id)), verkauft.join(", "));
});

test("Flick Soccer: Laden-Scheiben nur mit Kauf, nie über Statistik", () => {
  const viel = { played: 999, wins: 999, goals: 999, tourStars: 999, trickDone: 99 };
  for (const id of SKIN_IDS.filter((x) => SKINS[x].laden)) {
    assert.equal(isUnlocked(id, viel), false, `${id} ohne Kauf`);
    assert.equal(isUnlocked(id, viel, new Set(["anderes"])), false);
    assert.equal(isUnlocked(id, {}, new Set([SKINS[id].laden])), true, `${id} mit Kauf`);
  }
  assert.equal(isUnlocked("klassik", {}), true, "freie Scheiben bleiben frei");
});

test("Worldflip/Spieleabend: Laden-Hüte nur mit Kauf wählbar, fremde Blobs zeigen sie, Bots würfeln sie nie", () => {
  assert.equal(SKIN_HATS.length, FREIE_HUETE + Object.keys(LADEN_HUETE).length);
  assert.ok(Number(Object.keys(LADEN_HUETE)[0]) === FREIE_HUETE);
  assert.ok(SKIN_HATS.length <= 64, "der Server lässt Hut-Nummern bis 63 durch");
  const krone = Number(Object.keys(LADEN_HUETE).find((h) => LADEN_HUETE[h] === "wf-hut-krone"));
  assert.equal(hutErlaubt(krone, new Set()), false);
  assert.equal(hutErlaubt(krone, new Set(["wf-hut-krone"])), true);
  assert.equal(waehlbareHuete(new Set()).length, FREIE_HUETE);
  assert.ok(waehlbareHuete(new Set(["wf-hut-krone"])).includes(krone));
  assert.equal(eigenerSkin({ c: 2, h: krone, f: 3 }, new Set()).h, 1, "eigener Skin ohne Kauf: Spitzhut");
  assert.equal(eigenerSkin({ c: 2, h: krone, f: 3 }, new Set(["wf-hut-krone"])).h, krone);
  assert.equal(normalizeSkin({ c: 2, h: krone, f: 3 }).h, krone, "andere am Tisch sehen den Hut");
  let zufall = 0;
  const random = () => (zufall = (zufall + 0.137) % 1);
  for (let i = 0; i < 200; i++) assert.ok(randomSkin([], random).h < FREIE_HUETE);
});

test("Blobs: Outfits und Accessoires — die ersten frei, der Rest nur mit Kauf, fremde Blobs zeigen alles, Zufall lässt sie stehen", () => {
  for (const [namen, frei, laden, erlaubt, waehlbar, feld] of [
    [SKIN_OUTFITS, FREIE_OUTFITS, LADEN_OUTFITS, outfitErlaubt, waehlbareOutfits, "o"],
    [SKIN_ACCESSOIRES, FREIE_ACCESSOIRES, LADEN_ACCESSOIRES, accessoireErlaubt, waehlbareAccessoires, "a"],
  ]) {
    assert.equal(namen.length, frei + Object.keys(laden).length, feld);
    assert.equal(new Set(namen).size, namen.length, `${feld}: Namen eindeutig`);
    assert.ok(namen.length <= 64, `${feld}: der Server lässt Nummern bis 63 durch`);
    assert.equal(waehlbar(new Set()).length, frei);
    for (const [nr, id] of Object.entries(laden)) {
      const n = Number(nr);
      assert.ok(n >= frei && n < namen.length, `${feld} ${nr}`);
      assert.equal(erlaubt(n, new Set()), false, `${id} ohne Kauf`);
      assert.equal(erlaubt(n, new Set([id])), true, `${id} mit Kauf`);
      assert.equal(eigenerSkin({ c: 1, [feld]: n }, new Set())[feld], 0, `${id}: eigener Skin ohne Kauf`);
      assert.equal(eigenerSkin({ c: 1, [feld]: n }, new Set([id]))[feld], n);
      assert.equal(normalizeSkin({ c: 1, [feld]: n })[feld], n, `${id}: andere sehen es`);
    }
    assert.equal(normalizeSkin({ c: 1, [feld]: 999 })[feld], 0);
    assert.equal(normalizeSkin({ c: 1 })[feld], 0, "alte gespeicherte Blobs ohne das Feld");
    assert.equal(feld in randomSkin(), false, "Zufall würfelt Farbe, Hut und Gesicht — Outfit und Accessoire bleiben");
  }
  assert.equal(new Set(LADEN_BLOB).size, LADEN_BLOB.length, "keine Artikel-ID doppelt");
  assert.equal(LADEN_BLOB.length, [LADEN_FARBEN, LADEN_HUETE, LADEN_MUSTER, LADEN_OUTFITS, LADEN_ACCESSOIRES].reduce((n, l) => n + Object.keys(l).length, 0));
  // Farben aus dem Laden: hinten angehängt, ohne Kauf nicht wählbar, Bots würfeln sie nie
  assert.equal(SKIN_COLORS.length, FREIE_FARBEN + Object.keys(LADEN_FARBEN).length);
  assert.equal(farbeErlaubt(FREIE_FARBEN, new Set()), false);
  assert.equal(farbeErlaubt(FREIE_FARBEN, new Set([LADEN_FARBEN[FREIE_FARBEN]])), true);
  assert.equal(waehlbareFarben(new Set()).length, FREIE_FARBEN);
  assert.equal(eigenerSkin({ c: FREIE_FARBEN, h: 1, f: 0 }, new Set(), 2).c, 2, "nicht gekaufte Farbe fällt auf die Farbe des Platzes zurück");
  for (let i = 0; i < 200; i += 1) assert.ok(randomSkin().c < FREIE_FARBEN);
});

test("Blobby: Accessoire gemerkt im Browser, nur solange gekauft; Zahlen vom Server gesäubert", () => {
  const s = speicher({ "laden.besitz.blobby": ["bv-zier-sonnenbrille"] });
  assert.deepEqual([...ladenBesitzSofort("blobby", s)], ["bv-zier-sonnenbrille"]);
  merkeZier(1, s);
  assert.equal(eigeneZier(s), 1);
  merkeZier(2, s);
  assert.equal(eigeneZier(s), 0, "Strohhut nicht gekauft");
  assert.equal(eigeneZier(speicher({ blobby_zier: "1" })), 0, "ohne Besitz-Merker: ohne");
  assert.equal(zierErlaubt(0, new Set()), true);
  for (const x of [99, -1, 1.5, "1", null]) assert.equal(sauberZier(x), 0, String(x));
  assert.equal(sauberZier(2), 2);
});

test("Blobby: Stoff, Ball und Platz — Standard frei, Laden-Designs nur mit Kauf, fremde Zahlen gesäubert", () => {
  for (const art of ART_IDS) {
    const { liste } = ARTEN[art];
    assert.ok(!liste[0].laden, `${art}: der Standard ist frei`);
    assert.ok(liste.length - 1 <= DESIGN_MAX, `${art}: der Server lässt Zahlen bis ${DESIGN_MAX} durch`);
    assert.equal(new Set(liste.map((e) => e.name)).size, liste.length, `${art}: Namen eindeutig`);
    assert.equal(designErlaubt(art, 0, new Set()), true);
    for (let i = 1; i < liste.length; i++) {
      assert.ok(liste[i].laden, `${art} ${i}: gehört in den Laden`);
      assert.equal(designErlaubt(art, i, new Set()), false, `${art} ${i} ohne Kauf`);
      assert.equal(designErlaubt(art, i, new Set([liste[i].laden])), true, `${art} ${i} mit Kauf`);
    }
    for (const x of [99, -1, 1.5, "1", null]) assert.equal(sauberDesign(art, x), 0, `${art}: ${x}`);
    assert.equal(sauberDesign(art, liste.length - 1), liste.length - 1);
  }
  const s = speicher({ "laden.besitz.blobby": ["bv-stoff-donut", "bv-ball-melone"] });
  merkeDesign("stoff", 3, s);
  merkeDesign("ball", 2, s);
  merkeDesign("platz", 1, s);
  assert.deepEqual(eigenerLook(s), { stoff: 3, ball: 2, platz: 0 }, "Nachtstrand nicht gekauft");
  assert.equal(eigenesDesign("stoff", speicher({ blobby_stoff: "3" })), 0, "ohne Besitz-Merker: Standard");
});

test("Blobby: Ball und Platz im Bild — eigene Wahl zuerst, sonst der erste Spieler mit einer Wahl", () => {
  const players = { 1: { ball: 0, platz: 0 }, 2: { ball: 4, platz: 0 }, 3: null, 4: { ball: 2, platz: 3 } };
  assert.equal(gezeigt("ball", 5, players), 5, "die eigene Wahl gewinnt");
  assert.equal(gezeigt("ball", 0, players), 4, "sonst der erste Platz mit einer Wahl");
  assert.equal(gezeigt("platz", 0, players), 3);
  assert.equal(gezeigt("platz", 0, players, [1, 2]), 0, "nur Plätze, die mitspielen");
  assert.equal(gezeigt("ball", 0, { 1: { ball: 77 } }), 0, "Unsinn vom Server: Standard");
  assert.equal(gezeigt("ball", 0, null), 0);
});

test("Farm: Fellmuster — Seite und Server führen dieselben, jedes hat sein Bild, wählbar nur mit Kauf", () => {
  const { FELLMUSTER: amServer } = require("../../../../../Backend/garden/core/wardrobe.js");
  assert.deepEqual(FELLMUSTER, amServer, "ui/wardrobe.js und core/wardrobe.js");
  assert.deepEqual(RESKIN_KATALOG.fell.map((e) => [e.id, e.laden]), FELLMUSTER.map((f) => [f.id, f.laden]), "core/reskins.js");
  assert.ok(FELLMUSTER.length >= 8);
  for (const f of FELLMUSTER) {
    const skin = ALLE_SKINS.find((s) => s.id === f.id && s.gruppe === "fell");
    assert.ok(skin, f.id);
    assert.ok(fs.existsSync(path.join(PUBLIC, skin.skin)), `${f.id}: Bild ${skin.skin} fehlt`);
    assert.equal(farmSkinFrei(skin.skin, 50), false, `${f.id} ohne Kauf, auch auf Level 50`);
    assert.equal(farmSkinFrei(skin.skin, 1, null, new Set([f.laden])), true, `${f.id} mit Kauf`);
  }
  assert.equal(farmSkinFrei(ALLE_SKINS[0].skin, 1), true, "Fellfarben bleiben frei");
});

test("Worldflip/Spieleabend: Muster nur mit Kauf wählbar, fremde Blobs zeigen sie, Bots und Zufall nie", () => {
  assert.equal(Object.keys(LADEN_MUSTER).length, SKIN_MUSTER.length - 1, "jedes Muster außer „Ohne“ kommt aus dem Laden");
  assert.ok(SKIN_MUSTER.length <= 32, "der Server lässt Nummern bis 31 durch");
  assert.deepEqual(waehlbareMuster(new Set()), [0]);
  assert.equal(musterErlaubt(3, new Set()), false);
  assert.equal(musterErlaubt(3, new Set([LADEN_MUSTER[3]])), true);
  assert.equal(eigenerSkin({ c: 2, h: 1, f: 0, m: 3 }, new Set()).m, 0, "eigener Skin ohne Kauf: ohne Muster");
  assert.equal(eigenerSkin({ c: 2, h: 1, f: 0, m: 3 }, new Set([LADEN_MUSTER[3]])).m, 3);
  assert.equal(normalizeSkin({ c: 2, h: 1, f: 0, m: 3 }).m, 3, "andere am Tisch sehen das Muster");
  assert.equal(normalizeSkin({ c: 2, h: 1, f: 0 }).m, 0, "alte Skins ohne Muster");
  assert.equal(normalizeSkin({ c: 2, h: 1, f: 0, m: 99 }).m, 0);
  for (let i = 0; i < 50; i++) assert.equal(randomSkin().m, 0);
});

test("Farm: besondere Kostüme — Seite und Server führen dieselben, jedes hat sein Bild, wählbar nur mit Kauf", () => {
  const { LADEN_KOSTUEME: amServer } = require("../../../../../Backend/garden/core/wardrobe.js");
  assert.deepEqual(LADEN_KOSTUEME, amServer, "ui/wardrobe.js und core/wardrobe.js");
  assert.deepEqual(RESKIN_KATALOG.kostuem.map((e) => [e.id, e.laden]), LADEN_KOSTUEME.map((k) => [k.id, k.laden]), "core/reskins.js");
  assert.equal(new Set(ALLE_SKINS.map((s) => s.id)).size, ALLE_SKINS.length, "IDs aller Skins eindeutig (Besitz wird nach ID geprüft)");
  for (const k of LADEN_KOSTUEME) {
    const skin = ALLE_SKINS.find((s) => s.id === k.id);
    assert.ok(fs.existsSync(path.join(PUBLIC, skin.skin)), `${k.id}: Bild ${skin.skin} fehlt`);
    assert.equal(farmSkinFrei(skin.skin, 50), false, `${k.id} ohne Kauf`);
    assert.equal(farmSkinFrei(skin.skin, 1, null, new Set([k.laden])), true, `${k.id} mit Kauf`);
  }
});

test("Farm: Tier-Themen — jedes Thema hat für jede Tierart beide Laufbilder", () => {
  const tiere = fs.readdirSync(path.join(PUBLIC, "garden-assets/animals"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  assert.ok(tiere.length >= 16);
  assert.ok(RESKIN_KATALOG.tierthema.length >= 4);
  for (const thema of RESKIN_KATALOG.tierthema) {
    assert.match(thema.id, /^[a-z]+$/, "der Zeichner nimmt nur Kleinbuchstaben als Thema an");
    assert.equal(thema.laden, `gf-tiere-${thema.id}`);
    for (const tier of tiere) for (const nr of [1, 2]) {
      assert.ok(fs.existsSync(path.join(PUBLIC, "garden-assets/animals", tier, `${thema.id}-${nr}.png`)), `${tier}/${thema.id}-${nr}.png fehlt`);
    }
  }
});
