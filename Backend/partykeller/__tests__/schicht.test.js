// node --test partykeller/__tests__/*.test.js — Barkeeper-Schicht (Runde 78, 4.12.2026): hinter die Bar, Zettel von
// Gästen aus dem Saal und von Stammgästen, Bewertung gegen das Rezept, Trinkgeld als Kronkorken, stärker gemixt =
// stärker im Rausch, Feierabend. Rezepte und Zutaten stehen auch auf der Seite — der letzte Test vergleicht.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const { createKeller } = require("../keller");
const S = require("../schicht");

/** Das Getränk genau nach Rezept. */
function perfekt(id) {
  const r = S.REZEPTE[id];
  return { glas: r.glas, eis: r.eis, zapfen: r.zapfen ?? 0, zutaten: { ...r.zutaten }, technik: r.technik, deko: [...r.deko] };
}

function aufbau(n = 2, { konten = true } = {}) {
  let t = 50_000_000;
  const gesendet = [];
  const kk = [];
  const k = createKeller({
    send: (id, ev, d) => gesendet.push({ id, ev, d }),
    now: () => t,
    random: () => 0.5,
    trinkgeld: (konto, menge) => {
      kk.push({ konto, menge });
      return { gutgeschrieben: menge, stand: 100 + menge };
    },
  });
  const er = k.erstellen("s0", { name: "Mixer", token: "tok-schicht-0" }, konten ? { kontoId: "konto-0" } : {});
  for (let i = 1; i < n; i += 1) k.beitreten(`s${i}`, { code: er.code, name: `Gast${i}`, token: `tok-schicht-${i}` }, konten ? { kontoId: `konto-${i}` } : {});
  const room = [...k._rooms.values()][0];
  // alle vor die Bar stellen (Saalboden, vor dem Tresen bei x 16,4)
  for (let i = 0; i < n; i += 1) k.ort(`s${i}`, { x: 14.5, z: -1 + i * 0.8, r: 0 });
  const w = { k, room, gesendet, kk, code: er.code, weiter: (ms) => (t += ms), jetzt: () => t };
  w.an = (s = "s0") => {
    const r = k.schicht(s, { art: "an" });
    k._schichtUhrAus(er.code); // (die Uhr je Saal: in Tests rechnet _schichtTakt von Hand)
    return r;
  };
  w.takt = () => k._schichtTakt(er.code);
  w.person = (i) => room.leute[i];
  w.ev = (name, id = null) => gesendet.filter((g) => g.ev === name && (id === null || g.id === id));
  return w;
}

test("Jedes Rezept genau nach Vorschrift: 100 Punkte, fünf Sterne, normale Stärke", () => {
  for (const id of Object.keys(S.REZEPTE)) {
    const u = S.bewerte(id, perfekt(id));
    assert.equal(u.note, 100, id);
    assert.equal(u.sterne, 5, id);
    assert.equal(u.mal, 1, id);
    assert.deepEqual(u.fehler, [], id);
  }
});

test("Fehler kosten Punkte und werden benannt", () => {
  const glas = S.bewerte("mojito", { ...perfekt("mojito"), glas: "pint" });
  assert.equal(glas.note, 85);
  assert.match(glas.fehler[0], /Glas/);
  const ohneDeko = S.bewerte("pinacolada", { ...perfekt("pinacolada"), deko: ["schirmchen"] });
  assert.ok(ohneDeko.note < 100 && ohneDeko.note >= 90);
  assert.ok(ohneDeko.fehler.some((f) => /Ananasstück/.test(f)));
  const nichtsDrin = S.bewerte("sunrise", { glas: "longdrink", eis: "wuerfel", zutaten: {}, deko: ["orange"] });
  assert.ok(nichtsDrin.sterne <= 2, `nur Glas, Eis, Deko: ${nichtsDrin.note}`);
  const fremd = S.bewerte("cubalibre", { ...perfekt("cubalibre"), zutaten: { ...perfekt("cubalibre").zutaten, curacao: 2 } });
  assert.ok(fremd.fehler.some((f) => /Blue Curaçao gehört nicht/.test(f)));
  assert.equal(S.bewerte("kurzer", { glas: "shot" }).sterne <= 3, true);
  assert.equal(S.bewerte("mojito", null).note, 0);
  assert.equal(S.bewerte("gibtsnicht", perfekt("bier")).note, 0);
});

test("Zapfen: am Strich voll, Schaum zu hoch weniger, übergelaufen fast nichts", () => {
  assert.equal(S.bewerte("bier", { ...perfekt("bier"), zapfen: 0.93 }).sterne, 5);
  assert.ok(S.bewerte("bier", { ...perfekt("bier"), zapfen: 0.7 }).note < 90);
  const ueber = S.bewerte("bier", { ...perfekt("bier"), zapfen: 1.1 });
  assert.ok(ueber.note <= 60);
  assert.ok(ueber.fehler.includes("Übergelaufen."));
  assert.ok(S.bewerte("bier", { ...perfekt("bier"), eis: "wuerfel" }).note <= 90, "Eis im Bier");
});

test("Mehr Schnaps = stärker (mal), weniger = dünner; gedeckelt", () => {
  assert.equal(S.bewerte("kurzer", { glas: "shot", zutaten: { pfeffi: 4 } }).mal, 1.6);
  assert.equal(S.bewerte("bluelagoon", { ...perfekt("bluelagoon"), zutaten: { wodka: 6, curacao: 3, limo: 12 } }).mal, 1.5);
  assert.equal(S.bewerte("espresso", { ...perfekt("espresso"), zutaten: { wodka: 2, kaffeelikoer: 1, espresso: 3 } }).mal, 0.5);
  assert.equal(S.bewerte("bier", perfekt("bier")).mal, 1);
});

test("Eingaben werden gesäubert", () => {
  const d = S.sauberDrink({ glas: "longdrink", eis: "lava", zapfen: 9, zutaten: { rum: 999, gift: 3, minze: -2 }, technik: "werfen", deko: ["kirsche", "kirsche", "bombe"] });
  assert.deepEqual(d, { glas: "longdrink", eis: null, zapfen: 1.2, zutaten: { rum: 60 }, technik: null, deko: ["kirsche"] });
  assert.equal(S.sauberDrink({ glas: "eimer" }), null);
});

test("Trinkgeld nach Sternen, schnell +1, jedes fünfte in Folge +2", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((s) => S.trinkgeldFuer(s)), [0, 0, 1, 2, 3]);
  assert.equal(S.trinkgeldFuer(5, true), 4);
  assert.equal(S.trinkgeldFuer(2, true), 0, "schlecht gibt auch schnell nichts");
  assert.equal(S.trinkgeldFuer(5, true, 5), 6);
  assert.equal(S.trinkgeldFuer(3, false, 5), 1, "Serie zählt nur ab vier Sternen");
});

test("Hinter die Bar: nur vor der großen Bar, nicht mit Glas, nicht betrunken, höchstens zwei", () => {
  const w = aufbau(4);
  w.k.ort("s3", { x: 0, z: 0, r: 0 });
  assert.equal(w.k.schicht("s3", { art: "an" }).ok, false, "mitten im Saal");
  w.person(2).glas = { art: "bier", rest: 2 };
  assert.match(w.k.schicht("s2", { art: "an" }).error, /Trink erst aus/);
  w.person(2).glas = null;
  w.person(1).rausch = { stufe: 4.5, seit: w.jetzt() };
  assert.equal(w.an("s1").ok, false);
  w.person(1).rausch = null;
  const a = w.an("s0");
  assert.equal(a.ok, true);
  assert.equal(a.slot, 0);
  assert.ok(S.hinterBar(w.person(0).ort.x, w.person(0).ort.z), "steht hinter dem Tresen");
  assert.equal(w.an("s1").slot, 1);
  assert.match(w.an("s2").error, /voll/);
  const st = w.k._rooms.get(w.code).schicht;
  assert.ok(st);
  const sicht = w.ev("pk:keller", "s3").at(-1).d.schicht;
  assert.deepEqual(sicht.leute.map((l) => l.slot), [0, 1]);
  assert.equal(sicht.pause, true, "der Barkeeper macht Pause");
});

test("Gast aus dem Saal bestellt: Zettel statt Glas; die Schicht serviert, Trinkgeld als Kronkorken", () => {
  const w = aufbau(2);
  w.an("s0");
  const r = w.k.trinken("s1", { art: "cocktail", sorte: "mojito" });
  assert.equal(r.ok, true);
  assert.equal(r.bestellt, true);
  assert.equal(w.person(1).glas, null, "noch kein Glas");
  assert.match(w.k.trinken("s1", { art: "bier" }).error, /Einen Moment|kommt gleich/);
  w.weiter(3000);
  assert.match(w.k.trinken("s1", { art: "bier" }).error, /kommt gleich/);
  const zettel = w.ev("pk:schicht", "s0").at(-1).d.bestellungen;
  assert.equal(zettel.length, 1);
  assert.deepEqual({ von: zettel[0].von, rezept: zettel[0].rezept }, { von: w.person(1).id, rezept: "mojito" });
  assert.equal("haus" in zettel[0], false, "das Geheimnis steht nie auf dem Zettel");
  w.weiter(4000);
  const s = w.k.schicht("s0", { art: "servieren", nr: zettel[0].nr, drink: perfekt("mojito") });
  assert.equal(s.ok, true);
  assert.equal(s.sterne, 5);
  assert.equal(s.kk, 4, "drei für fünf Sterne, einer für schnell");
  assert.deepEqual(w.kk, [{ konto: "konto-0", menge: 4 }]);
  assert.deepEqual(w.person(1).glas, { art: "cocktail", sorte: "mojito", rest: 3 });
  const glas = w.ev("pk:glas", "s1").at(-1).d;
  assert.equal(glas.von, w.person(0).id, "die Schicht reicht es herüber");
  assert.equal(w.person(1).bestellung, null);
  assert.equal(w.ev("pk:kronkorken", "s0").at(-1).d.plus, 4);
  assert.equal(w.ev("pk:schichtfx", "s1").at(-1).d.art, "serviert");
  assert.match(w.k.trinken("s0", { art: "bier" }).error, /hinter der Bar/);
});

test("Ohne Konto: Trinkgeld nur als Punkte", () => {
  const w = aufbau(2, { konten: false });
  w.an("s0");
  w.k.trinken("s1", { art: "bier" });
  const nr = w.ev("pk:schicht", "s0").at(-1).d.bestellungen[0].nr;
  const s = w.k.schicht("s0", { art: "servieren", nr, drink: perfekt("bier") });
  assert.equal(s.kk, 4);
  assert.equal(s.gutgeschrieben, 0);
  assert.equal(s.konto, false);
  assert.equal(w.kk.length, 0);
  const ab = w.k.schicht("s0", { art: "aus" }).abrechnung;
  assert.deepEqual({ gedient: ab.gedient, schnitt: ab.schnitt, punkte: ab.punkte, trinkgeld: ab.trinkgeld }, { gedient: 1, schnitt: 5, punkte: 4, trinkgeld: 0 });
});

test("Stärker gemixt: der Schluck zählt mehr", () => {
  const w = aufbau(2);
  w.an("s0");
  w.k.trinken("s1", { art: "kurzer" });
  const nr = w.ev("pk:schicht", "s0").at(-1).d.bestellungen[0].nr;
  const s = w.k.schicht("s0", { art: "servieren", nr, drink: { glas: "shot", zutaten: { pfeffi: 3 } } });
  assert.equal(s.mal, 1.5);
  assert.equal(w.person(1).glas.mal, 1.5);
  assert.match(w.ev("pk:hinweis", "s1").at(-1).d.text, /stark/);
  w.k.schluck("s1");
  assert.equal(w.person(1).rausch.stufe, 1.5, "ein Kurzer zählt 1, anderthalbfach 1,5");
});

test("Hausdrink: die Schicht mixt das Bestellte, der Gast bekommt trotzdem den Hausdrink", () => {
  const w = aufbau(2);
  w.an("s0");
  w.person(1).bestellt = ["kurzer", "kurzer", "dach:cocktail", "kurzer"];
  w.k.trinken("s1", { art: "bier" });
  const zettel = w.ev("pk:schicht", "s0").at(-1).d.bestellungen[0];
  assert.equal(zettel.rezept, "bier");
  w.k.schicht("s0", { art: "servieren", nr: zettel.nr, drink: perfekt("bier") });
  assert.equal(w.person(1).glas.art, "haus");
  assert.ok(w.ev("pk:partyfx", "s1").some((g) => g.d.wer === "hausdrink"));
});

test("Zu langsam: nach der Wartezeit schenkt der Barkeeper selbst ein, die Serie ist weg", () => {
  const w = aufbau(2);
  w.an("s0");
  w.person(0).schicht.serie = 3;
  w.k.trinken("s1", { art: "bier" });
  w.weiter(S.ZEIT.geduldEcht + 10);
  w.takt();
  assert.deepEqual(w.person(1).glas, { art: "bier", rest: 4 });
  assert.equal(w.ev("pk:glas", "s1").at(-1).d.von, null, "vom Barkeeper");
  assert.equal(w.person(0).schicht.serie, 0);
  assert.match(w.ev("pk:hinweis", "s0").at(-1).d.text, /Zu langsam/);
});

test("Stammgäste: kommen an freie Hocker, bestellen, trinken, gehen; der Hocker des Barkeepers bleibt frei", () => {
  const w = aufbau(1);
  w.an("s0");
  w.takt();
  let st = w.ev("pk:schicht", "s0").at(-1).d;
  assert.equal(st.gaeste.length, 0, "erst nach einem Moment");
  w.weiter(S.ZEIT.erster);
  w.takt();
  st = w.ev("pk:schicht", "s0").at(-1).d;
  assert.equal(st.gaeste.length, 1);
  const g = st.gaeste[0];
  assert.notEqual(g.hocker, S.SCHICHT.pause);
  assert.ok(S.NAMEN.includes(g.name));
  const b = st.bestellungen.find((x) => x.gast === g.nr);
  assert.ok(b && S.REZEPTE[b.rezept]);
  assert.match(w.k.schicht("s0", { art: "servieren", nr: b.nr, drink: perfekt(b.rezept) }).error, /sitzt noch nicht/);
  w.weiter(S.ZEIT.kommt);
  const s = w.k.schicht("s0", { art: "servieren", nr: b.nr, drink: perfekt(b.rezept) });
  assert.equal(s.ok, true);
  assert.equal(s.gast, g.name);
  st = w.ev("pk:schicht", "s0").at(-1).d;
  assert.equal(st.gaeste[0].zustand, "trinkt");
  assert.equal(st.gaeste[0].sterne, 5);
  // nie mehr als drei mit einer Person Schicht
  for (let i = 0; i < 12; i += 1) {
    w.weiter(S.ZEIT.abstand[1]);
    w.takt();
    const jetzt = w.k._rooms.get(w.code).schicht;
    assert.ok(jetzt.gaeste.filter((x) => x.zustand !== "geht").length <= S.GAESTE_MAX[1]);
    assert.ok(!jetzt.gaeste.some((x) => x.hocker === S.SCHICHT.pause));
    assert.equal(new Set(jetzt.gaeste.map((x) => x.hocker)).size, jetzt.gaeste.length, "ein Hocker, ein Gast");
  }
});

test("Stammgast wartet zu lange: geht sauer, kein Trinkgeld, Serie weg", () => {
  const w = aufbau(1);
  w.an("s0");
  w.weiter(S.ZEIT.erster);
  w.takt();
  w.person(0).schicht.serie = 4;
  w.weiter(S.ZEIT.kommt + S.ZEIT.geduld + 10);
  w.takt();
  const fx = w.ev("pk:schichtfx", "s0").find((g) => g.d.art === "sauer");
  assert.ok(fx);
  assert.equal(w.person(0).schicht.serie, 0);
  w.weiter(S.ZEIT.geht + 10);
  w.takt();
  const st = w.k._rooms.get(w.code).schicht;
  assert.equal(st.gaeste.some((g) => g.nr === fx.d.gast), false, "weg");
});

test("Laufen: hinter dem Tresen bleibt man; weggesetzt ist Feierabend mit Abrechnung", () => {
  const w = aufbau(2);
  w.an("s0");
  // eine alte Meldung von vor dem Tresen, die noch unterwegs war: man bleibt auf seinem Platz
  w.weiter(300);
  w.k.ort("s0", { x: 12.8, z: -1, r: 0 });
  assert.ok(w.person(0).schicht, "kurz nach „an“ kein Feierabend");
  assert.deepEqual([w.person(0).ort.x, w.person(0).ort.z], [S.SCHICHT.plaetze[0].x, S.SCHICHT.plaetze[0].z]);
  w.weiter(S.ZEIT.anlauf);
  w.k.ort("s0", { x: 16.9, z: 5.5, r: 0 });
  assert.deepEqual([w.person(0).ort.x, w.person(0).ort.z], [S.SCHICHT.hinter.x0, S.SCHICHT.hinter.z1]);
  assert.ok(w.person(0).schicht);
  w.k.ort("s0", { x: -10, z: 0, r: 0 });
  assert.equal(w.person(0).schicht, null);
  const ab = w.ev("pk:feierabend", "s0").at(-1).d;
  assert.equal(ab.gedient, 0);
});

test("Feierabend der letzten Schicht: Stammgäste gehen ohne Ärger, wartende Gäste bedient der Barkeeper", () => {
  const w = aufbau(2);
  w.an("s0");
  w.weiter(S.ZEIT.erster);
  w.takt();
  w.k.trinken("s1", { art: "kurzer" });
  const r = w.k.schicht("s0", { art: "aus" });
  assert.equal(r.ok, true);
  assert.ok(w.person(0).ort.x < 16, "steht wieder vor dem Tresen");
  assert.deepEqual(w.person(1).glas, { art: "kurzer", rest: 1 });
  const st = w.k._rooms.get(w.code).schicht;
  assert.ok(st.gaeste.every((g) => g.zustand === "geht"));
  assert.equal(w.ev("pk:schichtfx", "s0").some((g) => g.d.art === "sauer"), false);
  w.weiter(S.ZEIT.geht + 10);
  w.takt();
  assert.equal(w.k._rooms.get(w.code).schicht, null, "alles weg");
  assert.equal(w.ev("pk:schicht", "s1").at(-1).d, null);
  // ohne Schicht bestellt man wieder direkt beim Barkeeper
  w.person(1).glas = null;
  w.weiter(5000);
  assert.equal(w.k.trinken("s1", { art: "bier" }).glas.art, "bier");
});

test("Verbindung weg: Schicht endet sofort", () => {
  const w = aufbau(2);
  w.an("s0");
  w.k.trennen("s0");
  assert.equal(w.person(0).schicht, null);
  assert.equal(w.ev("pk:keller", "s1").at(-1).d.schicht.leute.length, 0);
});

test("„Einer für dich“: nach einem perfekten Getränk gibt ein Stammgast manchmal einen aus", () => {
  let t = 60_000_000;
  let zufall = 0.5;
  const gesendet = [];
  const k = createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => t, random: () => zufall });
  const er = k.erstellen("s0", { name: "Mixer", token: "tok-einer-0" }, {});
  k.ort("s0", { x: 14.5, z: -1, r: 0 });
  k.schicht("s0", { art: "an" });
  k._schichtUhrAus(er.code);
  t += S.ZEIT.erster;
  k._schichtTakt(er.code);
  t += S.ZEIT.kommt;
  const room = [...k._rooms.values()][0];
  const b = room.schicht.bestellungen[0];
  zufall = 0.05;
  const s = k.schicht("s0", { art: "servieren", nr: b.nr, drink: perfekt(b.rezept) });
  assert.equal(s.einen, true);
  assert.deepEqual(room.leute[0].glas, { art: "kurzer", rest: 1 });
});

test("Rezepte, Zutaten und Zeiten wie auf der Seite (Frontend pages/Partykeller/schicht.js)", async () => {
  const seite = await import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/schicht.js")).href);
  const nurDaten = (o) => JSON.parse(JSON.stringify(o));
  assert.deepEqual(nurDaten(seite.REZEPTE), nurDaten(S.REZEPTE));
  assert.deepEqual(Object.keys(seite.ZUTATEN), Object.keys(S.ZUTATEN));
  for (const [id, z] of Object.entries(S.ZUTATEN)) assert.equal(seite.ZUTATEN[id].art, z.art, id);
  assert.deepEqual(Object.keys(seite.DEKO), Object.keys(S.DEKO));
  assert.deepEqual(Object.keys(seite.GLAESER), Object.keys(S.GLAESER));
  assert.deepEqual(nurDaten(seite.COCKTAILS), nurDaten(S.COCKTAILS));
  assert.deepEqual(nurDaten(seite.SCHICHT.hinter), nurDaten(S.SCHICHT.hinter));
  assert.deepEqual(nurDaten(seite.SCHICHT.hocker), nurDaten(S.SCHICHT.hocker));
  assert.equal(seite.SCHICHT.pause, S.SCHICHT.pause);
  assert.equal(seite.ZEIT.kommt, S.ZEIT.kommt);
  assert.equal(seite.ZEIT.geht, S.ZEIT.geht);
  // die Seite rechnet die Sterne zur Vorschau mit derselben Bewertung
  for (const id of Object.keys(S.REZEPTE)) {
    const roh = { ...perfekt(id), zutaten: { ...perfekt(id).zutaten } };
    for (const z of Object.keys(roh.zutaten)) roh.zutaten[z] *= 1.3;
    assert.deepEqual(seite.bewerte(id, roh), S.bewerte(id, roh), id);
  }
});
