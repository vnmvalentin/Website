// Runde 75 (3.12.2026): Geschenk-Fenster mit Grund und „Danke sagen“, Ganzkörper-Skin des Betreibers (Platz „ganz“).
// Nutzer: „ein richtiges Aufploppfenster … wenn ich ihnen was von den Betreiber-Items schenke (am besten mit dem Bild,
// was man bekommen hat, und warum)“ und „einen EPISCHEN Betreiber-Skin, der komplett für den ganzen Körper ist“.
// Ausführen: node tools/test.js partykeller (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createKeller, TEILE, sauberTeile } = require("../keller");
const { GESCHENKE } = require("../geschenke");

const NR = Object.fromEntries(Object.entries(GESCHENKE).map(([nr, art]) => [art, Number(nr)]));

function aufbau() {
  let jetzt = 5_000_000;
  const sent = [];
  const k = createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => jetzt, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Chef", token: "token-1-r75" }, { admin: true });
  k.beitreten("s2", { code, name: "Mia", token: "token-2-r75" }, {});
  k.beitreten("s3", { code, name: "Tom", token: "token-3-r75" }, {});
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const id = (name) => letzte("s1").leute.find((p) => p.name === name).id;
  return { k, sent, letzte, id, spaeter: (ms) => (jetzt += ms) };
}

test("Grund beim Schenken: nur die beschenkte Person bekommt ihn (gekürzt, ohne Steuerzeichen), dazu ob es bleibt und von wem", () => {
  const { k, sent, id } = aufbau();
  const mia = id("Mia");
  const vorher = sent.length;
  const lang = `Weil du\n\theute   die beste Stimmung gemacht hast ${"!".repeat(200)}`;
  assert.equal(k.admin("s1", { art: "geschenk", person: mia, stueck: NR.planetenring, grund: lang }).ok, true);
  const neu = sent.slice(vorher).filter((m) => m.ev === "pk:partyfx" && m.data.art === "geschenk");
  const beiMia = neu.find((m) => m.id === "s2").data;
  assert.equal(beiMia.grund.length, 140);
  assert.ok(beiMia.grund.startsWith("Weil du heute die beste Stimmung gemacht hast !"), beiMia.grund);
  assert.equal(beiMia.dauerhaft, false, "Mia ist ohne Konto da");
  assert.equal(beiMia.von, "Chef");
  for (const s of ["s1", "s3"]) {
    const d = neu.find((m) => m.id === s).data;
    assert.equal(d.grund, undefined, `kein Grund bei ${s}`);
    assert.equal(d.von, undefined);
  }
  // ohne Grund (oder mit etwas, das kein Text ist): leer — die Seite zeigt dann den festen Satz
  assert.equal(k.admin("s1", { art: "geschenk", person: mia, stueck: NR.schallplatte, grund: { boese: 1 } }).ok, true);
  assert.equal([...sent].reverse().find((m) => m.id === "s2" && m.ev === "pk:partyfx").data.grund, "");
});

test("Danke sagen: einmal je Geschenk, nur die beschenkte Person, nur eine Weile; der Betreiber bekommt es als Hinweis", () => {
  const { k, sent, id, spaeter } = aufbau();
  assert.equal(k.danke("s2").ok, false, "ohne Geschenk nichts zu danken");
  k.admin("s1", { art: "geschenk", person: id("Mia"), stueck: NR.sternenmantel });
  assert.equal(k.danke("s3").ok, false, "Tom hat nichts bekommen");
  const vorher = sent.length;
  assert.deepEqual(k.danke("s2"), { ok: true, an: 1 });
  const neu = sent.slice(vorher);
  assert.deepEqual(neu.map((m) => [m.id, m.ev, m.data.text]), [["s1", "pk:hinweis", "Mia sagt Danke für den Sternenmantel!"]]);
  assert.equal(k.danke("s2").ok, false, "nur einmal");
  // nach zehn Minuten nicht mehr
  k.admin("s1", { art: "geschenk", person: id("Tom"), stueck: NR.schallplatte });
  spaeter(10 * 60_000 + 1);
  assert.equal(k.danke("s3").ok, false);
});

test("Ganzkörper-Skin: ein Stück am Platz „ganz“, nur für den Betreiber", () => {
  assert.ok(TEILE.ganz >= 1); // (seit Runde 76 zwei: Höllenfürst und Bass-Titan — runde76.test.js)
  assert.equal(sauberTeile({ ganz: 1 }, true).ganz, 1);
  assert.equal(sauberTeile({ ganz: 1 }, false).ganz, 0, "ohne Anmeldung als Betreiber nicht");
  assert.equal(sauberTeile({ ganz: 1 }, false, true).ganz, 0, "auch nicht mit VIP-Pass");
  assert.equal(sauberTeile({ ganz: TEILE.ganz + 1 }, true).ganz, 0, "nur die Stücke, die es gibt");
  const { k, letzte } = aufbau();
  k.status("s1", { teile: { ganz: 1, kopf: 4 } });
  assert.equal(letzte("s2", "pk:status").teile.ganz, 1, "die anderen sehen ihn");
  k.status("s2", { teile: { ganz: 1, kopf: 1 } });
  assert.equal(letzte("s1", "pk:status").teile.ganz, 0, "Mia kann ihn nicht tragen");
});
