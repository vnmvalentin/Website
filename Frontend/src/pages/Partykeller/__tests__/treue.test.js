// node --test — VIP-Stufen nach Monaten (Runde 60, 01.12.2026): Stufen, Abzeichen, Treue-Stücke, Umkleide.
import test from "node:test";
import assert from "node:assert/strict";
import { GRUPPEN, TEILE, ladenStueck, nurVip, andenkenVon, vomOrt } from "../teile.js";
import { ABZEICHEN, STUFEN, TEILE_TREUE, monateText, naechste, nurTreue, sauberStufe, stueckeAb, stufeVon, stufenName, treueAb } from "../treue.js";
import { stueckStand, zufallsOutfit } from "../umkleide.js";

const name = (platz, nr) => TEILE[platz]?.[nr - 1] || "";

test("Stufen steigen mit 1, 2, 3, 6, 9, 12, 18, 24 Monaten; je Stufe ein eigenes Abzeichen", () => {
  assert.deepEqual(STUFEN, [1, 2, 3, 6, 9, 12, 18, 24]);
  assert.equal(ABZEICHEN.length, STUFEN.length);
  assert.deepEqual([0, 1, 2, 5, 6, 11, 12, 23, 24, 99].map(stufeVon), [0, 1, 2, 3, 4, 5, 6, 7, 8, 8]);
  assert.equal(new Set(ABZEICHEN.map((a) => a.name)).size, ABZEICHEN.length, "Namen verschieden");
  // von weitem unterscheidbar: keine zwei Stufen mit gleicher Form UND gleicher Grundfarbe und gleichem Schmuck
  const merkmal = (a) => [a.form, a.grund, a.zacken || 0, a.steine || 0, a.stein || "", !!a.fluegel].join("|");
  assert.equal(new Set(ABZEICHEN.map(merkmal)).size, ABZEICHEN.length);
  assert.equal(sauberStufe(9), 0);
  assert.equal(sauberStufe(-1), 0);
  assert.equal(sauberStufe(3.5), 0);
  assert.equal(stufenName(3), "Gold");
  assert.equal(stufenName(0), "");
  assert.equal(monateText(1), "im 1. Monat");
  assert.equal(monateText(7), "seit 7 Monaten");
});

test("Treue-Stücke: hinten an ihren Listen, mit Namen, nicht kaufbar, kein altes VIP-Stück, in der Umkleide zu finden", () => {
  const plaetze = new Set(GRUPPEN.flatMap((g) => g.plaetze.map(([p]) => p)));
  let zahl = 0;
  for (const [platz, stuecke] of Object.entries(TEILE_TREUE)) {
    assert.ok(plaetze.has(platz), `${platz} steht in der Umkleide`);
    for (const [nrText, ab] of Object.entries(stuecke)) {
      const nr = Number(nrText);
      zahl += 1;
      assert.ok(name(platz, nr), `${platz} ${nr} hat einen Namen`);
      assert.ok(STUFEN.includes(ab), `${platz} ${nr}: Monat ${ab} ist eine Stufe`);
      assert.ok(ab >= 2, "im ersten Monat gibt es das Abzeichen, Stücke erst später");
      assert.equal(treueAb(platz, nr), ab);
      assert.equal(ladenStueck(platz, nr), null);
      assert.equal(andenkenVon(platz, nr), null);
      assert.equal(nurVip(platz, nr), false, "läuft nicht über AB_VIP");
      assert.equal(vomOrt(platz, nr), false);
    }
  }
  assert.equal(zahl, 5);
  assert.equal(treueAb("kopf", 1), 0);
  assert.equal(treueAb("gibtsnicht", 1), 0);
});

test("Umkleide: Treue-Stück ist frei ab seinem Monat mit Pass, sonst „ab Monat N“ — nie zu kaufen", () => {
  const besitz = new Set(["pk-kopf-cowboyhut"]);
  assert.deepEqual(stueckStand("kopf", 17, { besitz, vip: false, admin: false, monate: 0 }), { art: "treue", ab: 3 });
  assert.deepEqual(stueckStand("kopf", 17, { besitz, vip: true, admin: false, monate: 2 }), { art: "treue", ab: 3 });
  assert.deepEqual(stueckStand("kopf", 17, { besitz, vip: true, admin: false, monate: 3 }), { art: "frei" });
  assert.deepEqual(stueckStand("kopf", 18, { besitz, vip: true, admin: false, monate: 11 }), { art: "treue", ab: 12 });
  assert.deepEqual(stueckStand("fluegel", 5, { besitz, vip: true, admin: false, monate: 24 }), { art: "frei" });
  // Monate ohne laufenden Pass zählen nicht; der Betreiber trägt alles
  assert.deepEqual(stueckStand("ruecken", 5, { besitz, vip: false, admin: false, monate: 30 }), { art: "treue", ab: 6 });
  assert.deepEqual(stueckStand("ruecken", 5, { besitz, vip: false, admin: true }), { art: "frei" });
  // (ohne Angabe der Monate — alte Aufrufer — bleibt es gesperrt)
  assert.deepEqual(stueckStand("hals", 7, { besitz, vip: true, admin: false }), { art: "treue", ab: 2 });
  // das Zufalls-Outfit nimmt nur, was man tragen darf
  const darf = (platz, nr) => stueckStand(platz, nr, { besitz: new Set(), vip: false, admin: false, monate: 0 }).art === "frei";
  let saat = 3;
  const zufall = () => {
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  for (let i = 0; i < 200; i += 1) {
    const o = zufallsOutfit({}, darf, zufall);
    for (const platz of Object.keys(TEILE_TREUE)) assert.equal(treueAb(platz, o[platz] || 0), 0);
  }
});

test("was als Nächstes kommt; der eigene Satz ohne Stücke, für die die Monate nicht reichen", () => {
  assert.deepEqual(naechste(0, name), { monate: 1, stufe: 1, name: "Bronze", stueck: "" });
  assert.deepEqual(naechste(1, name), { monate: 2, stufe: 2, name: "Silber", stueck: "VIP-Orden" });
  assert.deepEqual(naechste(4, name), { monate: 6, stufe: 4, name: "Goldstern", stueck: "Königsumhang" });
  assert.deepEqual(naechste(6, name), { monate: 9, stufe: 5, name: "Smaragd", stueck: "" });
  assert.equal(naechste(24, name), null);
  assert.deepEqual(stueckeAb(12, name), ["Diamantkrone"]);
  assert.deepEqual(stueckeAb(3, name), ["Goldener Lorbeerkranz"]);
  const satz = { kopf: 18, hals: 7, ruecken: 5, fluegel: 5, brille: 1 };
  assert.deepEqual(nurTreue(satz, 0), { kopf: 0, hals: 0, ruecken: 0, fluegel: 0, brille: 1 });
  assert.deepEqual(nurTreue(satz, 6), { kopf: 0, hals: 7, ruecken: 5, fluegel: 0, brille: 1 });
  assert.deepEqual(nurTreue(satz, 24), satz);
  assert.equal(nurTreue(satz, 0, true), satz, "Betreiber");
  assert.deepEqual(nurTreue({ kopf: 17 }, 3), { kopf: 17 });
});
