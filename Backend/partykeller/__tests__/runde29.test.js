// Runde 29 (27.11.2026): Automaten im VIP-Raum.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");

function aufbau(wuerfe) {
  let t = 1_000_000;
  const sent = [];
  let i = 0;
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => wuerfe[i++ % wuerfe.length] });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" }, { admin: true });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  return { k, sent, vor: (ms) => { t += ms; }, ab: (n) => { i = n; } };
}

test("Automat: nur oben und aus der Nähe; der Server würfelt, alle sehen die Walzen; Pause je Person", () => {
  const { k, sent, vor, ab } = aufbau([0.0, 0.2, 0.9, 0.5, 0.5, 0.5, 0.1, 0.1, 0.7]);
  const ort = K.AUTOMAT.orte[1];
  let n0 = 0; // ab welchem Wurf der nächste Zug liest (je Zug drei)
  k.ort("s1", { x: 0, z: 0, r: 0 });
  assert.equal(k.automat("s1", { nr: 1 }).ok, false, "unten im Saal");
  assert.equal(k.automat("s1", { nr: 9 }).ok, false, "den gibt es nicht");
  k.ort("s1", { x: ort.x + 1.5, z: ort.z, r: 0, e: 2 });
  sent.length = 0;
  ab(n0); n0 += 3;
  assert.equal(k.automat("s1", { nr: 1 }).ok, true);
  const erste = sent.filter((m) => m.ev === "pk:automat");
  assert.equal(erste.length, 2, "beide im Saal");
  assert.deepEqual([erste[0].data.walzen, erste[0].data.gewinn, erste[0].data.nr], [[0, 1, 5], 0, 1]);
  assert.equal(k.automat("s1", { nr: 1 }).still, true, "gleich noch einmal: nichts");
  vor(K.AUTOMAT.ms + 1);
  sent.length = 0;
  ab(n0); n0 += 3;
  k.automat("s1", { nr: 1 });
  assert.deepEqual([sent[0].data.walzen, sent[0].data.gewinn], [[3, 3, 3], 2], "drei Gleiche: Jackpot");
  vor(K.AUTOMAT.ms + 1);
  sent.length = 0;
  ab(n0); n0 += 3;
  k.automat("s1", { nr: 1 });
  assert.deepEqual([sent[0].data.walzen, sent[0].data.gewinn], [[0, 0, 4], 1], "zwei Gleiche");
});

test("Peitsche und Handschellen sind VIP-Stücke: ohne Pass lässt der Server die Hand leer", () => {
  assert.equal(K.sauberTeile({ ding: 12 }, false, false).ding, 0);
  assert.equal(K.sauberTeile({ ding: 13 }, false, true).ding, 13);
  assert.equal(K.sauberTeile({ ding: 18 }, true, true).ding, 0, "mehr als 17 gibt es nicht (14–16: Kuscheltiere aus dem Greifautomaten, Runde 38; 17: Pistole des Türstehers, Runde 70)");
});

test("Klaps: nur, wenn der andere den Riesen-Hintern trägt; seit Runde 47 ohne Nachfrage (Soloaktion)", () => {
  const { k, sent } = aufbau([0.5]);
  k.ort("s1", { x: 0, z: 0, r: 0 });
  k.ort("s2", { x: 1, z: 0, r: 0 });
  assert.equal(k.zuzweit("s1", { person: 2, art: "klaps" }).ok, false, "Ben trägt keinen");
  k.status("s2", { teile: { po: 1 } });
  sent.length = 0;
  const r = k.zuzweit("s1", { person: 2, art: "klaps" });
  assert.equal(r.ok, true);
  assert.equal(r.fragt, undefined, "keine Frage mehr");
  assert.equal(sent.find((m) => m.ev === "pk:frage"), undefined);
  const z = sent.filter((m) => m.ev === "pk:zuzweit")[0].data;
  assert.deepEqual([z.a, z.b, z.art, z.solo], [1, 2, "klaps", true]);
});

test("Trichter: allein geht er nicht — jemand muss danebenstehen", () => {
  const { k, sent } = aufbau([0.5]);
  k.ort("s1", { x: 15, z: 0, r: 0 });
  k.ort("s2", { x: 0, z: 10, r: 0 });
  assert.equal(k.trinken("s1", { art: "trichter" }).ok, true);
  assert.equal(k.schluck("s1").ok, false, "niemand in der Nähe");
  k.ort("s2", { x: 15, z: K.TRICHTER_NAH - 0.5, r: 0 });
  sent.length = 0;
  assert.equal(k.schluck("s1").ok, true);
  assert.equal(sent.find((m) => m.ev === "pk:rausch").data.halter, 2, "alle erfahren, wer den Trichter hält");
});

test("Geheimnisse: das Richtige in der Nähe sagen — an alle, je Figur mit Pause; woanders passiert nichts", () => {
  const { k, sent, vor } = aufbau([0.5]);
  const fx = () => sent.filter((m) => m.ev === "pk:partyfx" && m.data.art === "geheim");
  k.ort("s1", { x: 0, z: 0, r: 0 });
  k.sagen("s1", { text: "Tanz mal, Barkeeper!" });
  assert.equal(fx().length, 0, "mitten im Saal hört er es nicht");
  vor(K.SAG_MS + 1);
  k.ort("s1", { x: 14, z: 0, r: 0 });
  k.sagen("s1", { text: "Tanz mal, Barkeeper!" });
  assert.deepEqual(fx().map((m) => [m.id, m.data.wer, m.data.id]), [["s1", "bar", 1], ["s2", "bar", 1]]);
  vor(K.SAG_MS + 1);
  k.sagen("s1", { text: "und noch ein Tanz" });
  assert.equal(fx().length, 2, "gleich noch einmal: nichts");
  vor(K.GEHEIM.ms);
  sent.length = 0;
  k.ort("s2", { x: K.GEHEIM.tuer.x - 1, z: K.GEHEIM.tuer.z + 1, r: 0 });
  k.sagen("s2", { text: "Na du Glatze" });
  assert.deepEqual(fx().map((m) => [m.data.wer, m.data.id]), [["tuer", 2], ["tuer", 2]]);
});

test("Hausdrink: Kurzer, Kurzer, Cocktail oben an der Dachbar, Kurzer, Bier — das Bier wird zum Hausdrink; wer trinkt, leuchtet", () => {
  const { k, sent, vor } = aufbau([0.5]);
  const unten = () => k.ort("s1", { x: 14, z: 0, r: 0 });
  const oben = () => k.ort("s1", { x: -7.5, z: 10.5, r: 0, e: 3 });
  unten();
  assert.equal(k.trinken("s1", { art: "haus" }).ok, false, "direkt bestellen geht nicht");
  // (zwischen zwei Gläsern 60 s warten: so bleibt der Rausch unter der Grenze des Barkeepers)
  const leer = () => { while (k.schluck("s1").ok) vor(5000); vor(60000); };
  const bestelle = (art) => {
    const g = k.trinken("s1", { art }).glas;
    leer();
    return g?.art;
  };
  // die alte, leichte Folge reicht nicht mehr
  for (const art of ["bier", "cocktail"]) bestelle(art);
  assert.equal(bestelle("kurzer"), "kurzer", "Bier, Cocktail, Kurzer gibt es nicht mehr");
  // ganz unten bestellt (ohne Dachbar) auch nicht
  for (const art of ["kurzer", "kurzer", "cocktail", "kurzer"]) bestelle(art);
  assert.equal(bestelle("bier"), "bier", "ohne den Cocktail oben bleibt es ein Bier");
  // richtig: der Cocktail oben an der Dachbar
  bestelle("kurzer");
  bestelle("kurzer");
  oben();
  assert.equal(bestelle("cocktail"), "cocktail");
  unten();
  bestelle("kurzer");
  sent.length = 0;
  assert.equal(k.trinken("s1", { art: "bier" }).glas.art, "haus", "die Folge stimmt: statt des Biers kommt der Hausdrink");
  assert.ok(sent.some((m) => m.ev === "pk:partyfx" && m.data.wer === "hausdrink" && m.data.id === 1));
  sent.length = 0;
  assert.equal(k.schluck("s1").ok, true);
  assert.equal(sent.filter((m) => m.ev === "pk:partyfx" && m.data.art === "hausGlanz").length, 2, "beide im Saal sehen das Leuchten");
});

test("Kippe für den Türsteher: nur mit Kippe in der Hand und in seiner Nähe; danach ist die Hand leer, Pause für alle", () => {
  const { k, sent } = aufbau([0.5]);
  const G = K.GEHEIM;
  const ascher = K.DING_ORT[8];
  // (seit 27.11.2026 gibt es die Kippe nur am Aschenbecher im Hof — nicht mehr bei den Sachen für die Hand)
  const holen = () => {
    k.ort("s1", { x: ascher.x + 1, z: ascher.z, r: 0 });
    assert.equal(k.nehmen("s1", { ding: 8 }).ok, true);
    k.ort("s1", { x: G.tuer.x - 1, z: G.tuer.z + 1, r: 0 });
  };
  k.ort("s1", { x: G.tuer.x - 1, z: G.tuer.z + 1, r: 0 });
  assert.equal(k.kippe("s1").ok, false, "ohne Kippe");
  holen();
  sent.length = 0;
  assert.equal(k.kippe("s1").ok, true);
  assert.ok(sent.some((m) => m.ev === "pk:partyfx" && m.data.wer === "tuerTanz" && m.data.ms === G.tanzMs));
  assert.equal(k.kippe("s1").ok, false, "die Kippe ist weg");
  holen();
  assert.equal(k.kippe("s1").error, "Der Türsteher raucht noch.");
});

test("Spiegelregen, Kaugummi, Prost: je an alle, nur am richtigen Ort", () => {
  const { k, sent, vor } = aufbau([0.5]);
  const fx = (art) => sent.filter((m) => m.ev === "pk:partyfx" && m.data.art === art).length;
  // Konfetti-Kanone: flach geschossen passiert nichts, steil nach oben unter der Kugel regnet es
  k.status("s1", { teile: { ding: 7 } });
  k.ort("s1", { x: 0, z: -2, r: 0, n: 0 });
  k.ding("s1");
  assert.equal(fx("kugelRegen"), 0);
  vor(5000);
  k.ort("s1", { x: 0, z: -2, r: 0, n: 0.6 });
  k.ding("s1");
  assert.equal(fx("kugelRegen"), 2);
  // Kaugummi: nur am Automaten
  assert.equal(k.kaugummi("s1").ok, false);
  k.ort("s1", { x: K.GEHEIM.kaugummi.x + 1, z: 16, r: 0 });
  assert.equal(k.kaugummi("s1").ok, true);
  assert.equal(fx("kaugummi"), 2);
  // Prost: nur wer ein Glas hält und nah genug steht
  k.ort("s1", { x: 14, z: 0, r: 0 });
  k.ort("s2", { x: 14, z: 2, r: 0 });
  k.trinken("s2", { art: "bier" });
  vor(5000);
  sent.length = 0;
  k.sagen("s1", { text: "Prost zusammen!" });
  assert.deepEqual(sent.filter((m) => m.ev === "pk:partyfx" && m.data.art === "prost").map((m) => m.data.ids), [[2], [2]]);
});
