// Partykeller, VIP-Pass (26.11.2026): Kennzeichen am Namen, Lounge, vorn in die DJ-Schlange, Abfahrt als DJ,
// VIP-Stücke. Ob jemand den Pass hat, sagt die Anmeldung hinter dem Socket (drittes Argument) — nie der Browser.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const party = require("../party");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let saat = 5;
  const zufall = () => {
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall });
  // Anna öffnet (ohne Pass), Ben und Cy kommen ohne, Vera und Vito mit VIP-Pass
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" });
  k.beitreten("s4", { code, name: "Vera", token: "token-4-abcdef" }, { vip: true });
  k.beitreten("s5", { code, name: "Vito", token: "token-5-abcdef" }, { vip: true });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const p = () => {
    const m = [...sent].reverse().find((x) => x.id === "s1" && (x.ev === "pk:party" || x.ev === "pk:keller"));
    return m.ev === "pk:party" ? m.data : m.data.party;
  };
  return { k, sent, letzte, p, code, vor: (ms) => { t += ms; } };
}

test("VIP: nur die Anmeldung hinter dem Socket zählt; alle sehen das Kennzeichen", () => {
  const { k, letzte, code } = aufbau();
  assert.deepEqual(letzte("s1").leute.map((x) => x.vip), [false, false, false, true, true]);
  assert.equal(letzte("s4").vip, true);
  assert.equal(letzte("s1").vip, false);
  // wer „vip“ nur in die Daten schreibt, hat keinen Pass
  k.beitreten("s6", { code, name: "Schummler", token: "token-6-abcdef", vip: true });
  assert.equal(letzte("s6").vip, false);
  // abgelaufen: beim nächsten Betreten ist das Kennzeichen weg — und die VIP-Stücke auch
  k.status("s4", { teile: { kopf: K.TEILE.kopf } });
  k.beitreten("s4", { code, name: "Vera", token: "token-4-abcdef" }, {});
  const vera = letzte("s1").leute.find((x) => x.name === "Vera");
  assert.deepEqual([vera.vip, vera.teile.kopf], [false, 0]);
});

test("Lounge: auf die Empore kommt man mit VIP-Pass, ohne nicht", () => {
  const { k, letzte } = aufbau();
  const oben = { x: 16, z: -2, r: 0, e: 2 };
  k.ort("s4", oben);
  k.ort("s2", oben);
  const leute = () => letzte("s1").leute;
  k.status("s1", { stab: 1 }); // irgendetwas, damit ein neuer Stand hinausgeht
  k.profil("s1", { name: "Anna" });
  assert.equal(leute().find((x) => x.name === "Vera").ort.e, 2);
  assert.equal(leute().find((x) => x.name === "Ben").ort.e, undefined, "ohne Pass bleibt man unten");
});

test("DJ-Schlange: mit VIP-Pass stellt man sich vorn an — hinter die VIPs, die schon warten", () => {
  const { k, p } = aufbau();
  k.party("s1", { art: "dj" });
  k.party("s2", { art: "schlange" });
  k.party("s3", { art: "schlange" });
  k.party("s4", { art: "schlange" });
  assert.deepEqual(p().schlange.map((x) => x.name), ["Vera", "Ben", "Cy"]);
  k.party("s5", { art: "schlange" });
  assert.deepEqual(p().schlange.map((x) => [x.name, x.vip]), [["Vera", true], ["Vito", true], ["Ben", false], ["Cy", false]]);
});

test("Events: mit VIP-Pass nur als DJ am Pult — Abfahrt, Lichtgewitter und Überladung; ohne Pass gar nicht", () => {
  const { k, p, vor } = aufbau();
  assert.equal(k.event("s2", { art: "abfahrt" }).ok, false, "ohne Pass");
  assert.equal(k.event("s4", { art: "abfahrt" }).ok, false, "VIP, aber nicht DJ");
  k.party("s4", { art: "dj" });
  assert.equal(k.event("s5", { art: "gewitter" }).ok, false, "VIP, aber nicht am Pult");
  assert.equal(k.event("s4", { art: "gewitter" }).ok, true, "Lichtgewitter gehört zum VIP-Pass");
  assert.equal(k.event("s4", { art: "gewitter" }).ok, false, "nicht im Dauerfeuer");
  assert.equal(k.event("s4", { art: "ueberladung" }).ok, true);
  assert.equal(k.event("s2", { art: "ueberladung" }).ok, false, "ohne Pass");
  assert.equal(k.event("s4", { art: "abfahrt" }).ok, true);
  assert.equal(p().flug.unten, true);
  assert.equal(k.event("s4", { art: "auftauchen" }).ok, false, "erst wenn die Fläche unten ist");
  vor(party.FLUG_AUF_MS + 100);
  assert.equal(k.event("s4", { art: "auftauchen" }).ok, true);
  // Ben wird DJ: ohne Pass bleibt ihm die Abfahrt verschlossen
  k.party("s4", { art: "dj", an: false });
  k.party("s2", { art: "dj" });
  vor(party.FLUG_ENDE_MS + 1000);
  assert.equal(k.event("s2", { art: "abfahrt" }).ok, false);
});

test("VIP-Stücke: ab der VIP-Nummer nur mit Pass (oder als Betreiber), alles davor für alle", () => {
  for (const [platz, ab] of Object.entries(K.TEILE_AB_VIP)) {
    // (seit Runde 67 auch ganze Plätze ab Nummer 1: Brüste, Pimmel, Pimmel-Kostüm — dann gibt es kein freies Stück davor)
    assert.ok(ab >= 1 && ab <= K.TEILE[platz], platz);
    assert.equal(K.sauberTeile({ [platz]: ab }, false, false)[platz], 0, `${platz} ohne Pass`);
    if (ab > 1) assert.equal(K.sauberTeile({ [platz]: ab - 1 }, false, false)[platz], ab - 1, `${platz}: das Stück davor ist frei`);
    // (das letzte VIP-Stück: dahinter hängen seit 29.11.2026 die Laden-Stücke, die der Pass nicht freischaltet, und seit
    // Runde 53 die Andenken)
    let letztes = K.TEILE[platz];
    // (und seit Runde 60 die Treue-Stücke: die gibt es erst ab ihrem Monat — treue.test.js)
    while (K.TEILE_LADEN[platz]?.[letztes] || K.TEILE_ANDENKEN[platz]?.[letztes] || require("../treue").treueAb(platz, letztes)) letztes -= 1;
    assert.equal(K.sauberTeile({ [platz]: letztes }, false, true)[platz], letztes, `${platz} mit Pass`);
    assert.equal(K.sauberTeile({ [platz]: ab }, true, false)[platz], ab, `${platz} als Betreiber`);
  }
  assert.equal(K.sauberTeile({ chef: 1 }, false, true).chef, 0, "die Betreiber-Outfits gehören nicht zum VIP-Pass");
  const { k, letzte } = aufbau();
  k.status("s4", { teile: { ding: K.TEILE_AB_VIP.ding } });
  assert.equal(letzte("s1", "pk:status").teile.ding, K.TEILE_AB_VIP.ding);
  k.status("s2", { teile: { ding: K.TEILE_AB_VIP.ding, brille: 1 } });
  assert.deepEqual([letzte("s1", "pk:status").teile.ding, letzte("s1", "pk:status").teile.brille], [0, 1]);
});
