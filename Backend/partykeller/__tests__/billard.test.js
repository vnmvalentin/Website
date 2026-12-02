// node --test partykeller/__tests__/*.test.js — Runde 59: Anbau rechts neben der Bar mit Billardzimmer und Eisbar.
// Billard: Seite und Server rechnen jeden Stoß bitgleich (der Browser spielt den Stoß ab, den der Server gerechnet hat);
// Regeln „wer mehr versenkt“; Ablauf über die Sockets; Bestellen an der Eisbar; begehbare Flächen gleich wie im Browser.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const B = require("../billard");
const aussen = require("../aussen");
const { createKeller } = require("../keller");

const SEITE = path.join(__dirname, "../../../Frontend/src/pages/Partykeller");
const laden = (datei) => import(pathToFileURL(path.join(SEITE, datei)).href);

/** Kleiner fester Zufall (die Stöße sollen bei jedem Lauf dieselben sein). */
function zufall(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test("Physik: Seite und Server rechnen dieselben Stöße bitgleich (Endstand, Schritte, Taschen, erste Kugel, jeder Teilschritt)", async () => {
  const F = await laden("billard.js");
  for (const k of ["TISCH", "TASCHEN", "KUGELN", "DT", "MAX_SCHRITTE", "ANSTOSS", "SPITZE", "TEMPO", "ZUG_MS"]) assert.deepEqual(F[k], B[k], k);
  assert.deepEqual(F.aufbauen(), B.aufbauen());
  const r = zufall(59);
  let gefallen = 0;
  for (let n = 0; n < 60; n += 1) {
    // Anstoß aufs Dreieck oder eine wild verteilte Lage
    let k = B.aufbauen();
    if (n % 3) {
      k = k.map((q) => ({ ...q, x: (r() * 2 - 1) * (B.TISCH.l - 0.1), y: (r() * 2 - 1) * (B.TISCH.b - 0.1), drin: r() < 0.15 }));
      k[0].drin = false;
    }
    const ri = B.richtung(r() * 2 - 1, r() * 2 - 1);
    const kraft = Math.round(r() * 1000) / 1000;
    const s = B.simuliere(k, ri[0], ri[1], kraft);
    const f = F.simuliere(k, ri[0], ri[1], kraft);
    assert.deepEqual(f, s, `Stoß ${n}`);
    assert.ok(s.schritte < B.MAX_SCHRITTE, "kommt zur Ruhe");
    for (const q of s.kugeln) {
      if (q.drin) continue;
      assert.ok(Math.abs(q.x) <= B.TISCH.l - B.TISCH.r + 1e-9 && Math.abs(q.y) <= B.TISCH.b - B.TISCH.r + 1e-9, "bleibt auf dem Tisch");
    }
    gefallen += s.versenkt.length;
  }
  assert.ok(gefallen > 5, `in 60 Stößen fällt etwas (${gefallen})`);
  // auch Schritt für Schritt (so spielt der Browser den Stoß ab)
  const a = B.aufbauen();
  const b = F.aufbauen();
  B.anstossen(a, 1, 0, 0.9);
  F.anstossen(b, 1, 0, 0.9);
  for (let i = 0; i < 2400; i += 1) {
    assert.deepEqual(F.schritt(b), B.schritt(a));
    assert.deepEqual(b, a, `Schritt ${i}`);
  }
});

test("Physik: Kugel vor der Ecke fällt, Weiße bleibt liegen; Anstoß kommt zur Ruhe; Abstände im Dreieck", () => {
  const k = B.aufbauen();
  for (let i = 1; i < k.length; i += 1) for (let j = i + 1; j < k.length; j += 1) assert.ok(Math.hypot(k[i].x - k[j].x, k[i].y - k[j].y) >= 2 * B.TISCH.r, "nicht ineinander");
  // eine Kugel kurz vor der Ecke (+l, +b), die Weiße dahinter auf derselben Linie
  const lage = B.aufbauen().map((q, i) => ({ ...q, drin: i > 1 }));
  lage[1] = { x: 1.1, y: 0.5, vx: 0, vy: 0, drin: false };
  const d = B.richtung(B.TISCH.l - 1.1, B.TISCH.b - 0.5);
  lage[0] = { x: 1.1 - d[0] * 0.5, y: 0.5 - d[1] * 0.5, vx: 0, vy: 0, drin: false };
  const s = B.simuliere(lage, d[0], d[1], 0.25);
  assert.deepEqual(s.versenkt, [1]);
  assert.equal(s.erste, 1);
  assert.equal(s.kugeln[0].drin, false);
  // Anstoß mit voller Kraft
  const an = B.simuliere(B.aufbauen(), 1, 0, 1);
  assert.ok(an.schritte > 240 && an.schritte < B.MAX_SCHRITTE);
});

test("Regeln: versenkt = Punkt und weiter; daneben = der andere; Weiße = Punkt für den anderen; alle weg = Sieg", () => {
  const st = B.neu(1000);
  assert.equal(B.setze(st, 7, "Ana"), 0);
  assert.equal(B.setze(st, 9, "Ben"), 1);
  assert.equal(B.setze(st, 11, "Cem"), null, "zwei Plätze");
  assert.equal(B.darf(st, 1, 1000), "zug", "Platz 0 fängt an");
  assert.equal(B.darf(st, 0, 1000), null);
  // daneben: kein Kontakt, nichts fällt → Ben ist dran
  st.k = st.k.map((q, i) => ({ ...q, drin: i > 1 }));
  st.k[1] = { x: 1.1, y: 0.5, vx: 0, vy: 0, drin: false };
  st.k[0] = { x: -0.5, y: -0.4, vx: 0, vy: 0, drin: false };
  let e = B.stoss(st, 0, 0, 1, 0.05, 1000);
  assert.equal(st.dran, 1);
  assert.deepEqual(st.punkte, [0, 0]);
  assert.ok(st.frei > 1000 + e.ms, "erst nach dem Abspielen der nächste Stoß");
  assert.equal(B.darf(st, 1, 1000 + 10), "rollt");
  // Ben versenkt die letzte bunte → Punkt, Spiel aus, Ben gewinnt
  const d = B.richtung(B.TISCH.l - 1.1, B.TISCH.b - 0.5);
  st.k[0] = { x: 1.1 - d[0] * 0.5, y: 0.5 - d[1] * 0.5, vx: 0, vy: 0, drin: false };
  e = B.stoss(st, 1, d[0], d[1], 0.25, st.frei);
  assert.deepEqual(e.versenkt, [1]);
  assert.deepEqual(st.punkte, [0, 1]);
  assert.equal(st.sieger, 1);
  assert.equal(B.darf(st, 0, st.frei + 1), "aus");
  // Weiße fällt: der andere bekommt einen Punkt, die Weiße liegt wieder am Anstoßpunkt
  const w = B.neu(0);
  B.setze(w, 1, "Ana");
  B.setze(w, 2, "Ben");
  w.k = w.k.map((q, i) => ({ ...q, drin: i > 1 }));
  w.k[1] = { x: 0.9, y: -0.6, vx: 0, vy: 0, drin: false };
  w.k[0] = { x: -1.2, y: -0.5, vx: 0, vy: 0, drin: false };
  const dw = B.richtung(-B.TISCH.l + 1.2, -B.TISCH.b + 0.5);
  B.stoss(w, 0, dw[0], dw[1], 0.3, 0);
  assert.deepEqual(w.punkte, [0, 1]);
  assert.equal(w.dran, 1);
  assert.equal(w.k[0].drin, false);
  assert.equal(w.k[0].x, B.ANSTOSS.x);
  // allein am Tisch: man bleibt dran, auch daneben; wer geht, gibt den Platz frei — ist niemand mehr da, neu aufgebaut
  const s = B.neu(0);
  B.setze(s, 3, "Solo");
  B.stoss(s, 0, 1, 0, 0.1, 0);
  assert.equal(s.dran, 0);
  assert.equal(B.weg(s, 3, 5000), true);
  assert.deepEqual(s.plaetze, [null, null]);
  assert.ok(s.k.every((q) => !q.drin));
  // nach einer Minute darf der andere, auch wenn er nicht dran ist (wer dran ist, ist eingeschlafen)
  const z = B.neu(0);
  B.setze(z, 1, "A");
  B.setze(z, 2, "B");
  assert.equal(B.darf(z, 1, B.ZUG_MS - 1), "zug");
  assert.equal(B.darf(z, 1, B.ZUG_MS + 1), null);
});

function aufbau() {
  let t = 10_000_000;
  const gesendet = [];
  const k = createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => t, random: () => 0.5 });
  const er = k.erstellen("s1", { name: "Ana", token: "tok-ana-billard" }, {});
  k.beitreten("s2", { code: er.code, name: "Ben", token: "tok-ben-billard" }, {});
  return { k, gesendet, weiter: (ms) => { t += ms; }, jetzt: () => t, an: (id, ev) => gesendet.filter((g) => g.id === id && g.ev === ev) };
}

test("Ablauf: an den Tisch, zielen, stoßen (alle bekommen Stoß und Stand), Züge, gehen", () => {
  const w = aufbau();
  const { BILLARD_ORT: O } = aussen;
  assert.equal(w.k.billard("s1", { art: "an" }).ok, false, "vom Eingang aus nicht");
  w.k.ort("s1", { x: O.x - 2.4, z: O.z, r: 0 });
  w.k.ort("s2", { x: O.x + 2.4, z: O.z, r: 0 });
  const a = w.k.billard("s1", { art: "an" });
  assert.deepEqual(a, { ok: true, platz: 0 });
  assert.equal(w.k.billard("s2", { art: "an" }).platz, 1);
  const raum = [...w.k._rooms.values()][0];
  const [ana, ben] = raum.leute;
  assert.equal(ana.geraet.art, "billard");
  // wer am Tisch steht, bleibt dort (eigene Orte zählen nicht), zielen stellt einen hinter die Weiße
  w.k.ort("s1", { x: 0, z: 0, r: 0 });
  assert.ok(Math.hypot(ana.ort.x - O.x, ana.ort.z - O.z) < 3);
  assert.equal(w.k.billard("s1", { art: "ziel", dx: 1, dy: 0 }).ok, true);
  assert.ok(ana.ort.x < O.x - B.TISCH.l, "hinter der Weißen an der Kopfseite");
  // Ben ist nicht dran
  assert.equal(w.k.billard("s2", { art: "stoss", dx: -1, dy: 0, kraft: 0.5 }).ok, false);
  const vorher = w.gesendet.length;
  assert.equal(w.k.billard("s1", { art: "stoss", dx: 1, dy: 0.01, kraft: 0.8 }).ok, true);
  const neu = w.gesendet.slice(vorher).filter((g) => g.ev === "pk:billard");
  assert.equal(neu.length, 2, "an beide");
  const m = neu.find((g) => g.id === "s2").d;
  assert.ok(m.stoss && m.stoss.von === ana.id && m.stoss.vorher.length === B.KUGELN + 1);
  // was der Browser daraus rechnet, ist der Stand des Servers (die Weiße legt der Server nach einem Foul zurück)
  const s = B.simuliere(m.stoss.vorher, m.stoss.dx, m.stoss.dy, m.stoss.kraft);
  for (let i = m.stoss.weisse ? 1 : 0; i < s.kugeln.length; i += 1) assert.deepEqual([s.kugeln[i].x, s.kugeln[i].y, s.kugeln[i].drin], [m.stand.k[i].x, m.stand.k[i].y, m.stand.k[i].drin], `Kugel ${i}`);
  // noch rollt es: der nächste Stoß wird still verworfen
  assert.deepEqual(w.k.billard(raum.billard.dran ? "s2" : "s1", { art: "stoss", dx: 1, dy: 0, kraft: 0.2 }), { ok: true, still: true });
  // im Saalstand mit dabei (für alle, die später kommen)
  const stand = w.an("s2", "pk:keller").at(-1)?.d;
  assert.ok(stand?.billard && stand.billard.plaetze[0] === ana.id, "pk:keller trägt den Billardstand");
  // gehen: Platz frei, man steht neben dem Tisch
  const ab = w.k.billard("s2", { art: "ab" });
  assert.equal(ab.ok, true);
  assert.equal(ben.geraet, null);
  assert.deepEqual(raum.billard.plaetze, [ana.id, null]);
});

test("Eisbar: dort bestellen geht, im Billardzimmer und hinter der Saalwand an der großen Bar nicht", () => {
  const w = aufbau();
  w.k.ort("s1", { x: aussen.EISBAR.x, z: aussen.EISBAR.z, r: Math.PI / 2 });
  // (Runde 62: eigene Karte — die Getränke der großen Bar gibt es am Eistresen nicht, auch nicht ohne Angabe)
  for (const art of ["bier", "cocktail", "kurzer", "trichter", "mass", "haus", undefined]) assert.equal(w.k.trinken("s1", { art }).ok, false, String(art));
  assert.deepEqual(w.k.trinken("s1", { art: "gletscher" }).glas, { art: "gletscher", rest: 3 });
  const w2 = aufbau();
  // die Getränke der Eisbar gibt es nirgends sonst (Flur, große Bar)
  w2.k.ort("s1", { x: 14.5, z: 0, r: 0 });
  for (const art of ["eiswodka", "eisbock", "gletscher", "jagertee"]) assert.equal(w2.k.trinken("s1", { art }).ok, false, art);
  // im Flur hinter der Bar: x > 20, z liegt in der Zone der großen Bar — trotzdem nicht
  w2.k.ort("s1", { x: 21.5, z: -6.0, r: 0 });
  assert.equal(w2.k.trinken("s1", { art: "bier" }).ok, false);
  // vor der großen Bar weiter wie bisher
  w2.k.ort("s1", { x: 14.5, z: 0, r: 0 });
  assert.equal(w2.k.trinken("s1", { art: "bier" }).ok, true);
});

test("Anbau: begehbare Flächen und Orte wie im Browser; ein Flur verbindet Saal, Billardzimmer und Eisbar (Runde 60); WC unberührt", async () => {
  const F = await laden("anbau.js");
  const A = await laden("aussen.js");
  const nah = (a, b) => Math.abs(a - b) < 1e-9;
  for (const f of F.ANBAU_FLAECHEN) {
    const s = aussen.FLAECHEN.find((x) => x.name === f.name);
    assert.ok(s, f.name);
    for (const k of ["x0", "x1", "z0", "z1"]) assert.ok(nah(s[k], f[k]), `${f.name}.${k}: ${s[k]} / ${f[k]}`);
  }
  assert.equal(A.FLAECHEN.length, aussen.FLAECHEN.length);
  assert.equal(aussen.EISBAR.x, F.EISBAR.x);
  assert.equal(aussen.EISBAR.z, F.EISBAR.z);
  assert.equal(aussen.EISBAR.nah, F.EISBAR.nah);
  assert.deepEqual(aussen.BILLARD_ORT, F.BILLARD_ORT);
  // Flur (ganze Länge hinter der Bar), Billardzimmer, Eisbar samt Eisfläche, alle drei Türen: man steht dort, wo man hinwill
  for (const [x, z] of [[19.5, -11.2], [20.6, -11.2], [21.5, -13], [21.5, -5], [21.5, 4.5], [22.8, -11.2], [24, -13], [22.8, 1.2], [25, 2], [38, 1], [42.9, 4.5], [38, -12], [32.8, -8], [43, -13.5], [aussen.EISBAR.x, aussen.EISBAR.z], [F.BILLARD_ORT.x, -13.2]]) assert.deepEqual(aussen.begehbar(x, z), { x, z }, `${x} | ${z}`);
  // durch die Wände nicht: neben der Saaltür, vom Flur neben den Türen, im freien Grundstück zwischen den Räumen
  assert.notDeepEqual(aussen.begehbar(19.9, -9), { x: 19.9, z: -9 });
  assert.notDeepEqual(aussen.begehbar(22.8, -9), { x: 22.8, z: -9 });
  assert.notDeepEqual(aussen.begehbar(22.8, 3.5), { x: 22.8, z: 3.5 });
  assert.notDeepEqual(aussen.begehbar(27, -5.5), { x: 27, z: -5.5 });
  // Türen der Räume liegen im Flur und in ihrem Raum, die zum Billardzimmer der Saaltür gegenüber
  for (const [t, q] of [[F.TUER_BILLARD, F.BILLARD_RAUM], [F.TUER_EIS, F.EIS_RAUM]]) assert.ok(t.z0 > q.z0 + 0.5 && t.z1 < q.z1 - 0.5 && t.z0 > F.FLUR.z0 && t.z1 < F.FLUR.z1);
  assert.ok(Math.abs((F.TUER_BILLARD.z0 + F.TUER_BILLARD.z1) / 2 - (F.TUER_ANBAU.z0 + F.TUER_ANBAU.z1) / 2) < 0.01);
  // der Anbau bleibt in seinem Grundstück (Runde 60: hinter dem Club liegt die Festwiese, rechts ihre Gasse)
  assert.ok(F.ANBAU.x1 <= 44 && F.ANBAU.z0 >= -14.2 && F.ANBAU.z1 <= 5.4);
  // der Tresen der Eisbar und die Eisfläche überschneiden sich nicht; die Eisfläche liegt ganz in der Halle
  const E = await laden("eishockey.js");
  assert.ok(F.EISBAR.tresen.x1 + 1.5 < E.EIS.x0 && E.EIS.x0 > F.EIS_HALLE.x0 && E.EIS.x1 < F.EIS_HALLE.x1 && E.EIS.z0 > F.EIS_HALLE.z0 && E.EIS.z1 < F.EIS_HALLE.z1);
  // Runde 61: die Eishalle liegt östlich des Billardzimmers (eine Wand dazwischen) und reicht nicht bis zur Festwiese
  assert.ok(F.EIS_HALLE.x0 >= F.BILLARD_RAUM.x1 + F.ANBAU.wand - 1e-9 && F.EIS_HALLE.z0 >= F.ANBAU.z0 && F.EIS_HALLE.x1 <= F.ANBAU.x1);
  assert.equal(aussen.zoneBei(38, F.EIS_HALLE.z0 + 0.5), "saal");
  assert.notDeepEqual(aussen.begehbar(30, -5.5), { x: 30, z: -5.5 }, "das freie Grundstück bleibt zu");
  // der Anbau überschneidet das WC nicht, und der Tisch steht ganz im Billardzimmer
  const klo = aussen.FLAECHEN.find((x) => x.name === "klo");
  const eis = aussen.FLAECHEN.find((x) => x.name === "eisbar");
  assert.ok(eis.z1 + 0.45 < klo.z0 - 0.45);
  const T = B.TISCH;
  const BR = F.BILLARD_RAUM;
  assert.ok(F.BILLARD_ORT.x - T.l - T.rahmen > BR.x0 + 2.5 && F.BILLARD_ORT.x + T.l + T.rahmen < BR.x1 - 2.5);
  assert.ok(F.BILLARD_ORT.z - T.b - T.rahmen > BR.z0 + 2.0 && F.BILLARD_ORT.z + T.b + T.rahmen < BR.z1 - 2.0);
  // die Tür liegt in der rechten Wand zwischen Bar-Ende (Tresen bis z −7,65) und Rückwand
  assert.ok(F.TUER_ANBAU.z1 < -7.65 - 1.5 && F.TUER_ANBAU.z0 > -14 + 1.5);
});
