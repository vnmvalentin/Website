// Runde 76 (3.12.2026): Beim DJ-Wechsel bleibt die ganze Playlist, der DJ kann sie leeren; zweiter Ganzkörper-Skin.
// Nutzer: „Beim Wechsel vom DJ die übrigen Lieder immer übernehmen und als aktiver DJ die komplette Queue leeren können.“
// Ausführen: node tools/test.js partykeller (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");

const LIED = (n) => `BBBBBBBBB${String(n).padStart(2, "0")}`; // elf Zeichen wie eine YouTube-ID

function aufbau() {
  let t = 2_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-r76" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-r76" });
  k.beitreten("s3", { code, name: "Cy", token: "token-3-r76" });
  const p = () => {
    const m = [...sent].reverse().find((x) => x.id === "s1" && (x.ev === "pk:party" || x.ev === "pk:keller"));
    return m.ev === "pk:party" ? m.data : m.data.party;
  };
  const hinweise = () => sent.filter((m) => m.id === "s1" && m.ev === "pk:hinweis").map((m) => m.data.text);
  return { k, p, hinweise, vor: (ms) => (t += ms) };
}

test("Pult freigeben, jemand wartet: Die Playlist bleibt ganz — eigene Lieder des alten DJs und Wünsche", () => {
  const a = aufbau();
  a.k.party("s1", { art: "dj" });
  a.k.party("s1", { art: "regler", blende: 0 });
  a.k.party("s1", { art: "video", url: LIED(1) });
  a.k.party("s1", { art: "liste", url: LIED(2) });
  a.k.party("s1", { art: "liste", url: LIED(3) });
  a.k.party("s3", { art: "wunsch", url: LIED(9) });
  a.k.party("s2", { art: "schlange" });
  a.k.party("s2", { art: "vormerken", url: LIED(20) });
  const vorher = a.p().wuensche.map((w) => w.id);
  assert.equal(a.k.party("s1", { art: "dj", an: false }).ok, true);
  assert.equal(a.p().dj, 2, "Ben ist dran");
  const nachher = a.p().wuensche.map((w) => w.id);
  // Bens vorgemerktes Lied steht vorn (oder läuft schon); alles, was vorher in der Playlist stand, ist noch da
  for (const id of vorher) assert.ok(nachher.includes(id), `${id} bleibt`);
  assert.ok(nachher.includes(LIED(20)) || a.p().video?.id === LIED(20), "Bens Lied ist vorn oder läuft");
});

test("Playlist leeren: nur der DJ, alles auf einmal (auch Wünsche und die, die noch auf das Okay warten); das laufende Lied bleibt", () => {
  const a = aufbau();
  a.k.party("s1", { art: "dj" });
  a.k.party("s1", { art: "regler", blende: 0 });
  a.k.party("s1", { art: "video", url: LIED(1) });
  for (const n of [2, 3, 4]) a.k.party("s1", { art: "liste", url: LIED(n) });
  a.k.party("s3", { art: "wunsch", url: LIED(9) });
  assert.ok(a.p().wuensche.length >= 4);
  assert.equal(a.k.party("s2", { art: "leeren" }).ok, false, "Ben legt nicht auf");
  assert.ok(a.p().wuensche.length >= 4, "nichts passiert");
  const r = a.k.party("s1", { art: "leeren" });
  assert.equal(r.ok, true);
  assert.deepEqual(a.p().wuensche, []);
  assert.equal(a.p().video.id, LIED(1), "das laufende Lied spielt weiter");
  assert.ok(a.hinweise().some((h) => /Anna leert die Playlist \(\d+ Lieder\)/.test(h)), a.hinweise().join(" | "));
  // leer: still, kein zweiter Hinweis
  const n = a.hinweise().length;
  assert.equal(a.k.party("s1", { art: "leeren" }).ok, true);
  assert.equal(a.hinweise().length, n);
});

test("Zweiter Ganzkörper-Skin (Bass-Titan): Nummer 2 am Platz „ganz“, nur für den Betreiber", () => {
  assert.equal(K.TEILE.ganz, 2);
  assert.equal(K.sauberTeile({ ganz: 2 }, true).ganz, 2);
  assert.equal(K.sauberTeile({ ganz: 2 }, false).ganz, 0, "ohne Anmeldung als Betreiber nicht");
  assert.equal(K.sauberTeile({ ganz: 2 }, false, true).ganz, 0, "auch nicht mit VIP-Pass");
  assert.equal(K.sauberTeile({ ganz: 3 }, true).ganz, 0);
});
