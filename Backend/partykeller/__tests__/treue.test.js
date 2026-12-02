// Partykeller, VIP-Stufen nach Monaten (Runde 60, 01.12.2026): Stufe am Namen, Treue-Stücke nur ab ihrem Monat.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const K = require("../keller");
const T = require("../treue");

const seite = (datei) => import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller", datei)).href);

function aufbau() {
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => 1_000_000, random: () => 0.5 });
  const letzte = (id) => [...sent].reverse().find((m) => m.id === id && m.ev === "pk:keller")?.data;
  /** was Person `wer` zuletzt trägt, so wie es der Socket `an` gemeldet bekam (pk:status geht an alle anderen) */
  const traegt = (an, wer) => [...sent].reverse().find((m) => m.id === an && m.ev === "pk:status" && m.data.id === wer)?.data.teile;
  return { k, letzte, traegt };
}

test("Stufen: 1, 2, 3, 6, 9, 12, 18, 24 Monate — dazwischen bleibt die Stufe", () => {
  assert.deepEqual(T.STUFEN, [1, 2, 3, 6, 9, 12, 18, 24]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 8, 9, 11, 12, 17, 18, 23, 24, 60].map(T.stufeVon), [0, 1, 2, 3, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8]);
  assert.equal(T.stufeVon(-3), 0);
  assert.equal(T.stufeVon("unsinn"), 0);
});

test("Seite und Server: dieselben Stufen, dieselben Treue-Stücke, Listen gleich lang", async () => {
  const F = await seite("treue.js");
  const teile = await seite("teile.js");
  assert.deepEqual([...F.STUFEN], T.STUFEN);
  assert.deepEqual(JSON.parse(JSON.stringify(F.TEILE_TREUE)), T.TEILE_TREUE);
  assert.equal(F.ABZEICHEN.length, T.STUFEN.length, "je Stufe ein Abzeichen");
  for (const [platz, stuecke] of Object.entries(T.TEILE_TREUE)) {
    for (const [nr, ab] of Object.entries(stuecke)) {
      assert.ok(Number(nr) >= 1 && Number(nr) <= K.TEILE[platz], `${platz} ${nr} liegt in der Liste des Servers`);
      assert.ok(teile.TEILE[platz][Number(nr) - 1], `${platz} ${nr} hat auf der Seite einen Namen`);
      assert.ok(T.STUFEN.includes(ab), `${platz} ${nr}: Monat ${ab} ist eine Stufe`);
      // nichts davon ist kaufbar, ein Andenken oder ein altes VIP-Stück
      assert.equal(K.TEILE_LADEN[platz]?.[nr], undefined);
      assert.equal(K.TEILE_ANDENKEN[platz]?.[nr], undefined);
      assert.equal(teile.ladenStueck(platz, Number(nr)), null);
      assert.equal(teile.nurVip(platz, Number(nr)), false);
    }
  }
  for (const [platz, liste] of Object.entries(teile.TEILE)) assert.equal(liste.length, K.TEILE[platz], `Zahl der Stücke: ${platz}`);
});

test("Treue-Stücke: nur mit laufendem Pass und erst ab ihrem Monat; der Betreiber trägt alles", () => {
  for (const [platz, stuecke] of Object.entries(T.TEILE_TREUE)) {
    for (const [nrText, ab] of Object.entries(stuecke)) {
      const nr = Number(nrText);
      const trag = (admin, vip, monate, besitz = null) => K.sauberTeile({ [platz]: nr }, admin, vip, besitz, null, monate)[platz];
      assert.equal(trag(false, false, 0), 0, `${platz} ${nr} ohne Pass`);
      assert.equal(trag(false, false, 99), 0, `${platz} ${nr}: Monate ohne laufenden Pass zählen nicht`);
      assert.equal(trag(false, true, ab - 1), 0, `${platz} ${nr} einen Monat zu früh`);
      assert.equal(trag(false, true, ab), nr, `${platz} ${nr} ab Monat ${ab}`);
      assert.equal(trag(false, true, ab + 7), nr);
      assert.equal(trag(false, true, 0, new Set(["pk-kopf-cowboyhut", "alles"])), 0, "kaufen lässt es sich nicht");
      assert.equal(trag(true, false, 0), nr, "Betreiber");
    }
  }
});

test("im Saal: die anderen sehen nur die Stufe, man selbst die Monate; beim Umziehen prüft der Server die Monate", () => {
  const { k, letzte, traegt } = aufbau();
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Vera", token: "token-2-abcdef" }, { vip: true, vipMonate: 7 });
  k.beitreten("s3", { code, name: "Vito", token: "token-3-abcdef" }, { vip: true }); // Pass ohne Zählung (vom Betreiber): Monat 1
  k.beitreten("s4", { code, name: "Mogler", token: "token-4-abcdef" }, { vip: false, vipMonate: 30 });
  const v = letzte("s1");
  const [anna, vera, vito, mogler] = v.leute;
  assert.equal(anna.vipStufe, 0);
  assert.equal(vera.vipStufe, 4, "7 Monate = Stufe 4 (ab 6)");
  assert.equal(vito.vipStufe, 1);
  assert.equal(mogler.vipStufe, 0, "ohne Pass keine Stufe");
  for (const p of v.leute) assert.equal(p.vipMonate, undefined, "die Monate gehen an niemand anderen");
  assert.equal(letzte("s2").vipMonate, 7);
  assert.equal(letzte("s3").vipMonate, 1);
  assert.equal(letzte("s1").vipMonate, 0);

  // Vera (7 Monate): Orden (2), Lorbeerkranz (3), Umhang (6) ja — Diamantkrone (12) und Flügel (24) nein
  assert.equal(k.status("s2", { teile: { hals: 7, kopf: 17, ruecken: 5, fluegel: 5 } }).ok, true);
  let t = traegt("s1", vera.id);
  assert.deepEqual([t.hals, t.kopf, t.ruecken, t.fluegel], [7, 17, 5, 0]);
  k.status("s2", { teile: { kopf: 18 } });
  assert.equal(traegt("s1", vera.id).kopf, 0);
  // Vito (Monat 1) und Anna (ohne Pass): nichts davon
  k.status("s3", { teile: { hals: 7, kopf: 17 } });
  k.status("s1", { teile: { hals: 7, kopf: 17 } });
  assert.equal(traegt("s1", vito.id), undefined, "nichts geändert: keine Meldung");
  assert.equal(traegt("s2", anna.id), undefined);

  // Der Pass läuft aus: beim Wiederkommen sind Stufe und Stücke weg — und mit mehr Monaten kommt die Krone dazu
  k.beitreten("s2b", { code, token: "token-2-abcdef" }, { vip: false, vipMonate: 7 });
  let vera2 = letzte("s1").leute[1];
  assert.equal(vera2.vipStufe, 0);
  assert.deepEqual([vera2.teile.hals, vera2.teile.kopf, vera2.teile.ruecken], [0, 0, 0]);
  k.beitreten("s2c", { code, token: "token-2-abcdef" }, { vip: true, vipMonate: 12 });
  assert.equal(letzte("s1").leute[1].vipStufe, 6);
  assert.equal(k.status("s2c", { teile: { kopf: 18 } }).ok, true);
  assert.equal(traegt("s1", vera.id).kopf, 18);
});
