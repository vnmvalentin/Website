// Spieleabend: Memory und Schiffe versenken — Regeln, Sicht (was geheim bleibt), Bots, Ablauf im Zimmer.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const M = require("../spiele/memory");
const S = require("../spiele/schiffe");
const { createZimmer } = require("../zimmer");

function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

test("Memory: Paar gibt einen Punkt und noch einen Zug, falsches Paar bleibt kurz offen und der Nächste ist dran", () => {
  const z = M.neu({ beginner: 0, aktiv: [true, false, true, false], random: seeded(3) });
  assert.equal(z.karten.length, 24);
  assert.equal(new Set(z.karten).size, 12);
  const paar = (m) => z.karten.map((x, i) => (x === m ? i : -1)).filter((i) => i >= 0);
  const [a, b] = paar(z.karten[0]);
  assert.equal(M.zug(z, 2, { karte: a }).ok, false, "nicht dran");
  assert.equal(M.zug(z, 0, { karte: a }).ok, true);
  assert.equal(M.sicht(z).karten[a], z.karten[a], "offene Karte zeigt ihr Motiv");
  assert.equal(M.sicht(z).karten[b], null, "verdeckte Karten bleiben geheim");
  assert.equal(M.zug(z, 0, { karte: a }).ok, false, "dieselbe Karte nicht zweimal");
  assert.equal(M.zug(z, 0, { karte: b }).ok, true);
  assert.equal(z.punkte[0], 1);
  assert.equal(M.amZug(z), 0, "nach einem Paar noch einmal dran");
  assert.equal(M.zug(z, 0, { karte: a }).ok, false, "gefundene Karten sind weg");
  // falsches Paar
  const c = z.karten.findIndex((m, i) => z.gefunden[i] === null);
  const d = z.karten.findIndex((m, i) => z.gefunden[i] === null && m !== z.karten[c]);
  M.zug(z, 0, { karte: c }, { jetzt: 1000 });
  M.zug(z, 0, { karte: d }, { jetzt: 1000 });
  assert.equal(M.amZug(z), null, "solange das falsche Paar offen liegt, zieht niemand");
  assert.equal(M.zug(z, 2, { karte: a }).ok, false);
  assert.equal(M.tick(z, 1000 + M.ZEIGEN_MS - 1), false);
  assert.equal(M.tick(z, 1000 + M.ZEIGEN_MS), true);
  assert.equal(M.amZug(z), 2, "Platz 1 ist leer und wird übersprungen");
  assert.deepEqual(M.sicht(z).offen, []);
});

test("Memory: Bots spielen eine Partie zu Ende; der starke Bot braucht weniger Züge als der schwache", () => {
  const spiele = (stufe, seed) => {
    const rnd = seeded(seed);
    const z = M.neu({ aktiv: [true, true, false, false], random: rnd });
    let t = 0;
    for (let i = 0; i < 2000 && !z.fertig; i += 1) {
      t += 2000;
      M.tick(z, t);
      const dran = M.amZug(z);
      if (dran === null) continue;
      assert.equal(M.zug(z, dran, M.botZug(z, dran, stufe, rnd), { jetzt: t }).ok, true);
    }
    assert.equal(z.fertig, true);
    assert.equal(z.punkte[0] + z.punkte[1], 12);
    return z.zuege;
  };
  const mittel = (stufe) => [1, 2, 3, 4, 5, 6].map((s) => spiele(stufe, s)).reduce((a, b) => a + b, 0) / 6;
  assert.ok(mittel("schwer") < mittel("leicht"), "gutes Gedächtnis spart Züge");
});

test("Schiffe: Flotte passt aufs Meer und berührt sich nicht; Treffer = nochmal, Wasser = Wechsel, alle versenkt = Sieg", () => {
  for (let seed = 1; seed < 30; seed += 1) {
    const f = S.flotte(seeded(seed));
    assert.deepEqual(f.map((s) => s.felder.length), S.LAENGEN);
    const alle = f.flatMap((s) => s.felder);
    assert.equal(new Set(alle).size, alle.length);
    f.forEach((s, i) => f.forEach((t, j) => {
      if (i >= j) return;
      for (const a of s.felder) for (const b of t.felder) assert.ok(Math.abs(Math.floor(a / 8) - Math.floor(b / 8)) > 1 || Math.abs((a % 8) - (b % 8)) > 1, "Schiffe berühren sich nicht");
    }));
  }
  const z = S.neu({ beginner: 0, random: seeded(5) });
  const ziel = z.meere[1];
  const wasser = [...Array(64).keys()].find((f) => !ziel.schiffe.some((s) => s.felder.includes(f)));
  assert.equal(S.zug(z, 1, { feld: 0 }).ok, false, "nicht dran");
  const erstes = ziel.schiffe[4].felder;
  assert.equal(S.zug(z, 0, { feld: erstes[0] }).ok, true);
  assert.equal(z.letzter.treffer, true);
  assert.equal(S.amZug(z), 0, "Treffer: gleich noch einmal");
  assert.equal(S.zug(z, 0, { feld: erstes[0] }).ok, false, "nicht zweimal aufs selbe Feld");
  S.zug(z, 0, { feld: erstes[1] });
  assert.deepEqual(z.letzter.versenkt, erstes);
  S.zug(z, 0, { feld: wasser });
  assert.equal(S.amZug(z), 1, "Wasser: der andere ist dran");
  // Sicht: eigene Schiffe nur für den Besitzer, versenkte für alle
  assert.equal(S.sicht(z, 0).meere[1].schiffe, null);
  assert.equal(S.sicht(z, null).meere[0].schiffe, null, "Zuschauer sehen keine Flotte");
  assert.equal(S.sicht(z, 1).meere[1].schiffe.length, 5);
  assert.deepEqual(S.sicht(z, 0).meere[1].versenkt, [erstes]);
  // Platz 1 schießt daneben, Platz 0 räumt ab
  const w0 = [...Array(64).keys()].find((f) => !z.meere[0].schiffe.some((s) => s.felder.includes(f)));
  S.zug(z, 1, { feld: w0 });
  for (const f of ziel.schiffe.flatMap((s) => s.felder)) if (ziel.schuesse[f] === 0) assert.equal(S.zug(z, 0, { feld: f }).ok, true);
  assert.deepEqual(S.ende(z), { sieger: 0 });
  assert.equal(S.sicht(z, 0).meere[1].schiffe.length, 5, "nach dem Ende liegen alle Schiffe offen");
});

test("Schiffe: Bots schießen nur auf freie Felder und werden mit der Stufe besser", () => {
  const schuesse = (stufe, seed) => {
    const rnd = seeded(seed);
    const z = S.neu({ random: rnd });
    // nur Platz 0 schießt, bis alles versenkt ist
    let n = 0;
    while (!z.fertig && n < 80) {
      z.amZug = 0;
      const a = S.botZug(z, 0, stufe, rnd);
      assert.equal(S.zug(z, 0, a).ok, true);
      n += 1;
    }
    assert.equal(z.fertig, true);
    return n;
  };
  const mittel = (stufe) => [1, 2, 3, 4, 5, 6, 7, 8].map((s) => schuesse(stufe, s)).reduce((a, b) => a + b, 0) / 8;
  const [l, m, s] = ["leicht", "mittel", "schwer"].map(mittel);
  assert.ok(s < m && m < l, `schwer ${s} < mittel ${m} < leicht ${l}`);
});

test("Zimmer: Memory gegen einen Bot läuft bis zum Ende durch (Karten drehen sich um, der Bot zieht)", () => {
  let jetzt = 1000;
  const gesendet = [];
  const zim = createZimmer({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => jetzt, random: seeded(11) });
  zim.erstellen("s1", { name: "Ada", token: "token-ada-0001" });
  assert.equal(zim.spielWaehlen("s1", { spiel: "memory" }).ok, true);
  assert.equal(zim.platz("s1", { platz: 0 }).ok, true);
  zim.leerLassen("s1", { platz: 2, leer: true });
  zim.leerLassen("s1", { platz: 3, leer: true });
  assert.equal(zim.start("s1").ok, true);
  const stand = () => gesendet.filter((m) => m.id === "s1" && m.ev === "sa:zimmer").pop().d;
  for (let i = 0; i < 4000 && stand().phase === "spiel"; i += 1) {
    jetzt += 400;
    zim.tick();
    const s = stand().partie.sicht;
    if (stand().phase === "spiel" && !s.wartet && s.amZug === 0) {
      const frei = s.gefunden.map((g, k) => (g === null && !s.offen.includes(k) ? k : -1)).filter((k) => k >= 0);
      zim.zug("s1", { aktion: { karte: frei[0] } });
    }
  }
  const ende = stand();
  assert.equal(ende.phase, "lobby");
  assert.equal(ende.partie.sicht.fertig, true);
  assert.equal(ende.partie.sicht.punkte[0] + ende.partie.sicht.punkte[1], 12);
});
