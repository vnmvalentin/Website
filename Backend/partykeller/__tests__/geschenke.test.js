// node --test partykeller/__tests__/*.test.js — Geschenke vom Betreiber (Runde 69, 3.12.2026): Stücke, die es nirgends
// zu kaufen gibt. Nur der Betreiber verschenkt sie (Server prüft die Anmeldung, nie den Browser); mit Konto bleiben sie
// für immer, ohne Konto für den Abend. Zurücknehmen nimmt sie auch gleich von der Figur.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const { GESCHENKE, GESCHENK_NAMEN, GESCHENK_AKK, createGeschenke } = require("../geschenke");

const NR = Object.fromEntries(Object.entries(GESCHENKE).map(([nr, art]) => [art, Number(nr)]));

function aufbau(speicher = createGeschenke({ datei: ":memory:" })) {
  const gesendet = [];
  const k = K.createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => 7_000_000, geschenkeSpeicher: speicher });
  const er = k.erstellen("s1", { name: "Chef", token: "tok-chef-geschenk" }, { admin: true, kontoId: "kCHEF" });
  k.beitreten("s2", { code: er.code, name: "Mia", token: "tok-mia-geschenk" }, { kontoId: "kMIA" });
  k.beitreten("s3", { code: er.code, name: "Gast", token: "tok-gast-geschenk" }, {});
  k.beitreten("s4", { code: er.code, name: "Vip", token: "tok-vip-geschenk" }, { vip: true, vipMonate: 30, kontoId: "kVIP", ladenBesitz: () => ["alles"] });
  const room = [...k._rooms.values()][0];
  const id = (name) => room.leute.find((p) => p.name === name).id;
  const sicht = (sock) => [...gesendet].reverse().find((g) => g.id === sock && g.ev === "pk:keller").d;
  return { k, gesendet, speicher, room, id, sicht, code: er.code };
}

test("Speicher: nur die drei Arten, jede einmal je Konto; zurücknehmen; ohne Konto nichts", () => {
  const s = createGeschenke({ datei: ":memory:" });
  assert.deepEqual(s.lies("k1"), []);
  assert.equal(s.gib("k1", "sternenmantel", "kCHEF", 1), true);
  assert.equal(s.gib("k1", "sternenmantel", "kCHEF", 2), false, "schon da");
  assert.equal(s.gib("k1", "schallplatte", null, 3), true);
  assert.equal(s.gib("k1", "krone", null, 4), false, "gibt es nicht");
  assert.equal(s.gib(null, "planetenring"), false);
  assert.deepEqual(s.lies("k1"), ["sternenmantel", "schallplatte"]);
  assert.equal(s.nimm("k1", "sternenmantel"), true);
  assert.equal(s.nimm("k1", "sternenmantel"), false, "war schon weg");
  assert.deepEqual(s.lies("k1"), ["schallplatte"]);
  assert.deepEqual(s.lies(""), []);
});

test("Tragen: nur, wer es geschenkt bekam — weder VIP-Pass, Treue noch Laden schalten es frei; der Betreiber trägt alle", () => {
  assert.equal(K.TEILE.geschenk, Object.keys(GESCHENKE).length);
  assert.deepEqual(K.TEILE_GESCHENK, GESCHENKE);
  for (const [art, nr] of Object.entries(NR)) {
    assert.ok(GESCHENK_NAMEN[art] && GESCHENK_AKK[art], art);
    assert.equal(K.TEILE_LADEN.geschenk?.[nr], undefined, `${art}: nicht im Laden`);
    assert.equal(K.sauberTeile({ geschenk: nr }, false, false).geschenk, 0, `${art} ohne`);
    assert.equal(K.sauberTeile({ geschenk: nr }, false, true, new Set(["alles", art]), new Set([art]), 99).geschenk, 0, `${art} mit Pass, Laden, Andenken, 99 Monaten`);
    assert.equal(K.sauberTeile({ geschenk: nr }, false, false, null, null, 0, new Set([art])).geschenk, nr, `${art} geschenkt`);
    assert.equal(K.sauberTeile({ geschenk: nr }, false, false, null, null, 0, new Set(["anderes"])).geschenk, 0);
    assert.equal(K.sauberTeile({ geschenk: nr }, true, false).geschenk, nr, `${art} als Betreiber`);
  }
  assert.equal(K.sauberTeile({ geschenk: Object.keys(GESCHENKE).length + 1 }, true, false).geschenk, 0, "Nummer zu groß");
});

test("Schenken: nur der Betreiber; Moment und Meldung für alle; mit Konto gemerkt; dann trägt die Person es", () => {
  const { k, gesendet, speicher, room, id, sicht } = aufbau();
  const mia = id("Mia");
  // Mia (ohne Betreiber-Anmeldung) und die VIP-Person dürfen nicht — auch nicht, wenn der Browser es behauptet
  assert.equal(k.admin("s2", { art: "geschenk", person: mia, stueck: 1 }).ok, false);
  assert.equal(k.admin("s4", { art: "geschenk", person: mia, stueck: 1, admin: true }).ok, false);
  assert.equal(room.leute.find((p) => p.id === mia).geschenke.size, 0);
  // unbekanntes Stück, unbekannte Person, der Betreiber selbst
  assert.equal(k.admin("s1", { art: "geschenk", person: mia, stueck: 9 }).ok, false);
  assert.equal(k.admin("s1", { art: "geschenk", person: 999, stueck: 1 }).ok, false);
  assert.equal(k.admin("s1", { art: "geschenk", person: id("Chef"), stueck: 1 }).ok, false);
  const vorher = gesendet.length;
  const r = k.admin("s1", { art: "geschenk", person: mia, stueck: NR.sternenmantel });
  assert.deepEqual(r, { ok: true, dauerhaft: true });
  assert.deepEqual(speicher.lies("kMIA"), ["sternenmantel"]);
  const neu = gesendet.slice(vorher);
  for (const sock of ["s1", "s2", "s3", "s4"]) {
    assert.ok(neu.some((g) => g.id === sock && g.ev === "pk:partyfx" && g.d.art === "geschenk" && g.d.id === mia && g.d.stueck === NR.sternenmantel), `Moment bei ${sock}`);
    assert.ok(neu.some((g) => g.id === sock && g.ev === "pk:hinweis" && /Mia hat vom Betreiber ein Geschenk bekommen: Sternenmantel/.test(g.d.text)), `Meldung bei ${sock}`);
  }
  assert.equal(neu.some((g) => g.ev === "pk:hinweis" && /nur für heute Abend/.test(g.d.text)), false, "mit Konto kein Hinweis");
  // erst der Stand mit dem Geschenk, dann der Moment: Mias Browser zieht es beim Moment an und filtert es sonst weg
  const stand = neu.findIndex((g) => g.id === "s2" && g.ev === "pk:keller" && g.d.geschenke.includes("sternenmantel"));
  const moment = neu.findIndex((g) => g.id === "s2" && g.ev === "pk:partyfx" && g.d.art === "geschenk");
  assert.ok(stand >= 0 && stand < moment, "Stand vor dem Moment");
  // Mia sieht es in ihrer Sicht (Umkleide), die anderen nicht; nur der Betreiber sieht, wer was hat
  assert.deepEqual(sicht("s2").geschenke, ["sternenmantel"]);
  assert.deepEqual(sicht("s3").geschenke, []);
  assert.equal(sicht("s3").geschenkeVon, null);
  assert.deepEqual(sicht("s1").geschenkeVon[mia], { stuecke: ["sternenmantel"], konto: true });
  assert.equal(sicht("s1").geschenkeVon[id("Gast")].konto, false);
  // tragen: Mia ja, der Gast nicht
  k.status("s2", { teile: { geschenk: NR.sternenmantel } }, {});
  assert.equal(room.leute.find((p) => p.id === mia).teile.geschenk, NR.sternenmantel);
  k.status("s3", { teile: { geschenk: NR.sternenmantel } }, {});
  assert.equal(room.leute.find((p) => p.name === "Gast").teile.geschenk, 0);
  // eine Sache aufheben nimmt das Geschenk nicht ab (alle sauberTeile-Aufrufe kennen die Geschenke)
  k.status("s2", { teile: { geschenk: NR.sternenmantel, ding: 1 } }, {});
  assert.equal(room.leute.find((p) => p.id === mia).teile.geschenk, NR.sternenmantel);
  // zweimal dasselbe geht nicht, ein zweites Stück schon
  assert.equal(k.admin("s1", { art: "geschenk", person: mia, stueck: NR.sternenmantel }).ok, false);
  assert.equal(k.admin("s1", { art: "geschenk", person: mia, stueck: NR.schallplatte }).ok, true);
  // (beide zur selben Testzeit geschenkt — die Reihenfolge ist dann beliebig)
  assert.deepEqual(speicher.lies("kMIA").sort(), ["schallplatte", "sternenmantel"]);
});

test("Ohne Konto: gilt für den Abend (auch nach Neuladen im selben Saal), Betreiber und beschenkte Person bekommen es gesagt", () => {
  // (seit Runde 75 sagt es der beschenkten Person ihr Fenster: dauerhaft: false im Moment — kein zweiter Hinweis)
  const { k, gesendet, room, id, code } = aufbau();
  const gast = id("Gast");
  const vorher = gesendet.length;
  assert.deepEqual(k.admin("s1", { art: "geschenk", person: gast, stueck: NR.planetenring }), { ok: true, dauerhaft: false });
  const neu = gesendet.slice(vorher);
  assert.ok(neu.some((g) => g.id === "s1" && g.ev === "pk:hinweis" && /Gast ist ohne Konto da — das Geschenk gilt nur für heute Abend/.test(g.d.text)));
  assert.ok(neu.some((g) => g.id === "s3" && g.ev === "pk:partyfx" && g.d.art === "geschenk" && g.d.dauerhaft === false));
  assert.deepEqual(neu.filter((g) => g.ev === "pk:hinweis" && /nur für heute Abend/.test(g.d.text)).map((g) => g.id).sort(), ["s1"], "nur der Betreiber als Hinweis");
  // Neuladen: dieselbe Person (Token), weiter mit Geschenk
  k.beitreten("s3b", { code, name: "Gast", token: "tok-gast-geschenk" }, {});
  k.status("s3b", { teile: { geschenk: NR.planetenring } }, {});
  assert.equal(room.leute.find((p) => p.id === gast).teile.geschenk, NR.planetenring);
});

test("Mit Konto in einem neuen Saal: das Geschenk ist noch da; Zurücknehmen nimmt es von Konto und Figur", () => {
  const speicher = createGeschenke({ datei: ":memory:" });
  const a = aufbau(speicher);
  const mia = a.id("Mia");
  a.k.admin("s1", { art: "geschenk", person: mia, stueck: NR.schallplatte });
  // neuer Saal, neuer Keller (Neustart des Servers), dasselbe Konto
  const gesendet = [];
  const k2 = K.createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => 8_000_000, geschenkeSpeicher: speicher });
  const er = k2.erstellen("t1", { name: "Chef", token: "tok-chef-zwei" }, { admin: true, kontoId: "kCHEF" });
  k2.beitreten("t2", { code: er.code, name: "Mia", token: "tok-mia-zwei" }, { kontoId: "kMIA" });
  const room = [...k2._rooms.values()][0];
  const p = room.leute.find((q) => q.name === "Mia");
  assert.ok(p.geschenke.has("schallplatte"));
  k2.status("t2", { teile: { geschenk: NR.schallplatte } }, {});
  assert.equal(p.teile.geschenk, NR.schallplatte);
  // nur der Betreiber nimmt zurück
  assert.equal(k2.admin("t2", { art: "geschenk", person: p.id, stueck: NR.schallplatte, weg: true }).ok, false);
  const vorher = gesendet.length;
  assert.deepEqual(k2.admin("t1", { art: "geschenk", person: p.id, stueck: NR.schallplatte, weg: true }), { ok: true, weg: true });
  assert.equal(p.teile.geschenk, 0, "gleich von der Figur");
  assert.deepEqual(speicher.lies("kMIA"), []);
  const neu = gesendet.slice(vorher);
  assert.ok(neu.some((g) => g.id === "t2" && g.ev === "pk:hinweis" && /die Goldene Schallplatte wieder abgenommen/.test(g.d.text)));
  assert.equal(neu.some((g) => g.ev === "pk:partyfx"), false, "kein Moment beim Zurücknehmen");
  assert.equal(neu.some((g) => g.id === "t1" && g.ev === "pk:hinweis"), false, "keine Meldung an andere");
  assert.equal(k2.admin("t1", { art: "geschenk", person: p.id, stueck: NR.schallplatte, weg: true }).ok, false, "schon weg");
  // danach lässt sich nichts mehr anziehen
  k2.status("t2", { teile: { geschenk: NR.schallplatte } }, {});
  assert.equal(p.teile.geschenk, 0);
});

test("Dasselbe Konto zweimal da (zweites Gerät, anderer Saal): Geben und Zurücknehmen gilt für alle Figuren des Kontos", () => {
  const { k, gesendet, speicher, room, id, code } = aufbau();
  const mia = id("Mia");
  // Mia kommt mit einem zweiten Gerät (anderer Token, dasselbe Konto) in denselben Saal …
  k.beitreten("s5", { code, name: "Mia Handy", token: "tok-mia-handy" }, { kontoId: "kMIA" });
  const handy = room.leute.find((p) => p.name === "Mia Handy");
  // … und in einen zweiten Saal, den jemand anderes aufgemacht hat
  const er2 = k.erstellen("u1", { name: "Lea", token: "tok-lea-zwei" }, { kontoId: "kLEA" });
  k.beitreten("u2", { code: er2.code, name: "Mia Laptop", token: "tok-mia-laptop" }, { kontoId: "kMIA" });
  const room2 = k._rooms.get(er2.code);
  const laptop = room2.leute.find((p) => p.name === "Mia Laptop");
  // die Gäste ohne Konto teilen nichts miteinander
  k.beitreten("s6", { code, name: "Gast 2", token: "tok-gast-zwei" }, {});
  assert.equal(k.admin("s1", { art: "geschenk", person: mia, stueck: NR.planetenring }).ok, true);
  for (const p of [room.leute.find((q) => q.id === mia), handy, laptop]) assert.ok(p.geschenke.has("planetenring"), p.name);
  assert.equal(room.leute.find((p) => p.name === "Gast 2").geschenke.size, 0);
  assert.deepEqual(gesendet.filter((g) => g.ev === "pk:partyfx" && g.d.art === "geschenk").map((g) => g.d.id).filter((x) => x !== mia), [], "der Moment gilt nur der beschenkten Figur");
  assert.ok([...gesendet].reverse().find((g) => g.id === "u2" && g.ev === "pk:keller").d.geschenke.includes("planetenring"), "der andere Saal bekommt die neue Sicht");
  // alle drei ziehen es an; zurückgenommen über die Figur im Saal des Betreibers → von allen ab, auch im anderen Saal
  k.status("s2", { teile: { geschenk: NR.planetenring } }, {});
  k.status("s5", { teile: { geschenk: NR.planetenring } }, {});
  k.status("u2", { teile: { geschenk: NR.planetenring } }, {});
  assert.equal(laptop.teile.geschenk, NR.planetenring);
  const vorher = gesendet.length;
  assert.deepEqual(k.admin("s1", { art: "geschenk", person: handy.id, stueck: NR.planetenring, weg: true }), { ok: true, weg: true });
  assert.deepEqual(speicher.lies("kMIA"), []);
  for (const p of [room.leute.find((q) => q.id === mia), handy, laptop]) {
    assert.equal(p.geschenke.has("planetenring"), false, p.name);
    assert.equal(p.teile.geschenk, 0, `${p.name}: gleich von der Figur`);
  }
  const neu = gesendet.slice(vorher);
  assert.deepEqual(neu.filter((g) => g.ev === "pk:hinweis" && /wieder abgenommen/.test(g.d.text)).map((g) => g.id).sort(), ["s2", "s5", "u2"]);
  // wer neu lädt, bekommt es nicht zurück
  k.beitreten("u2b", { code: er2.code, name: "Mia Laptop", token: "tok-mia-laptop" }, { kontoId: "kMIA" });
  assert.equal(laptop.geschenke.has("planetenring"), false);
});

test("Fällt der Speicher aus, läuft der Saal weiter: das Geschenk gilt dann für den Abend", () => {
  const kaputt = { lies: () => { throw new Error("weg"); }, gib: () => { throw new Error("weg"); }, nimm: () => { throw new Error("weg"); } };
  const fehler = console.error;
  console.error = () => {};
  try {
    const { k, room, id } = aufbau(kaputt);
    const mia = id("Mia");
    assert.deepEqual(k.admin("s1", { art: "geschenk", person: mia, stueck: NR.sternenmantel }), { ok: true, dauerhaft: false });
    assert.ok(room.leute.find((p) => p.id === mia).geschenke.has("sternenmantel"));
    assert.equal(k.admin("s1", { art: "geschenk", person: mia, stueck: NR.sternenmantel, weg: true }).ok, true);
  } finally {
    console.error = fehler;
  }
});
