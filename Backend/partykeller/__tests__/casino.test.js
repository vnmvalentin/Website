// node --test partykeller/__tests__/*.test.js — Casino (Runde 59, 30.11.2026): Jetons, Automaten mit Jackpot,
// Roulette, Glücksrad, Pferderennen, Blackjack, Preisschalter mit Schulter-Tieren, Tresor (GEHEIMNIS).
const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const K = require("../keller");
const C = require("../casino");

/** Saal mit Anna (VIP) und Ben (VIP); Zeit und Zufall von Hand. wuerfe: Liste der Zufallszahlen (sonst 0,5). */
function aufbau(wuerfe = null) {
  let t = 5_000_000;
  let i = 0;
  const gesendet = [];
  const k = K.createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => t, random: () => (wuerfe ? wuerfe[i++ % wuerfe.length] : 0.5) });
  const { code } = k.erstellen("s1", { name: "Anna", token: "tok-anna-casino" }, { vip: true });
  k.beitreten("s2", { code, name: "Ben", token: "tok-ben-casino" }, { vip: true });
  const room = [...k._rooms.values()][0];
  return {
    k,
    room,
    code,
    gesendet,
    weiter: (ms) => {
      t += ms;
      mock.timers.tick(ms);
    },
    zeit: () => t,
    wuerfe: (neu) => {
      wuerfe = neu;
      i = 0;
    },
    an: (sid, ev, art) => gesendet.filter((g) => g.id === sid && g.ev === ev && (!art || g.d.art === art)),
    p: (n) => room.leute[n],
  };
}
/** Person s an eine Stelle auf der Empore (im Casino) stellen. */
const hin = (w, s, x, z) => w.k.ort(s, { x, z, r: 0, e: 2 });

test("Jetons: 100 beim ersten Betreten, nicht noch einmal; wer bei 0 ist, bekommt nach 3 min 20 neue", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    hin(w, "s1", -18, 0); // VIP-Fläche, noch nicht im Casino
    assert.equal(w.p(0).jetons, undefined);
    hin(w, "s1", -23, 0.3); // Foyer
    assert.equal(w.p(0).jetons, C.JETONS.start);
    assert.equal(w.an("s1", "pk:casino", "jetons").at(-1).d.plus, 100);
    hin(w, "s1", -18, 0);
    hin(w, "s1", -30, -4); // Halle
    assert.equal(w.p(0).jetons, 100, "kein zweites Mal");
    // pleite: nach drei Minuten 20 neue (beim nächsten Schritt im Casino)
    w.p(0).jetons = 0;
    w.p(0).pleiteAb = w.zeit();
    w.weiter(C.JETONS.pleiteMs - 1000);
    hin(w, "s1", -30, -4.1);
    assert.equal(w.p(0).jetons, 0);
    w.weiter(2000);
    hin(w, "s1", -30, -4.2);
    assert.equal(w.p(0).jetons, C.JETONS.pleiteNeu);
    // ohne Pass kommt niemand auf die Empore — also auch nicht ins Casino
    const k2 = K.createKeller({ send: () => {}, now: () => 1, random: () => 0.5 });
    k2.erstellen("x1", { name: "Gast", token: "tok-gast-casino" }, {});
    k2.ort("x1", { x: -30, z: -4, r: 0, e: 2 });
    assert.equal([...k2._rooms.values()][0].leute[0].jetons, undefined);
  } finally {
    mock.timers.reset();
  }
});

test("Automaten im Casino: kosten Jetons, zahlen zwei/drei Gleiche, drei Siebener = Jackpot für den Topf", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    const ort = K.AUTOMAT.orte[3];
    hin(w, "s1", ort.x, ort.z - 1.2);
    const p = w.p(0);
    assert.equal(p.jetons, 100);
    // nichts
    w.wuerfe([0.2, 0.4, 0.6]);
    let r = w.k.automat("s1", { nr: 3 });
    assert.equal(r.ok, true);
    assert.equal(p.jetons, 100 - C.AUTOMATEN.einsatz);
    // zwei Gleiche: Einsatz zurück
    w.weiter(K.AUTOMAT.ms + 1);
    w.wuerfe([0.4, 0.4, 0.9]);
    r = w.k.automat("s1", { nr: 3 });
    assert.equal(r.plus, C.AUTOMATEN.paar);
    assert.equal(p.jetons, 95);
    // drei Gleiche (keine Sieben)
    w.weiter(K.AUTOMAT.ms + 1);
    w.wuerfe([0.5, 0.5, 0.5]);
    r = w.k.automat("s1", { nr: 3 });
    assert.equal(r.plus, C.AUTOMATEN.drei);
    // Jackpot: der Topf ist mit jedem Zug gewachsen und fängt danach von vorn an
    const topf = w.room.casino.jackpot + 1;
    w.weiter(K.AUTOMAT.ms + 1);
    w.wuerfe([0.01, 0.02, 0.03]);
    r = w.k.automat("s1", { nr: 0 });
    assert.equal(r.ok, false, "Automat 0 steht zu weit weg");
    hin(w, "s1", K.AUTOMAT.orte[0].x, 1.2);
    r = w.k.automat("s1", { nr: 0 });
    assert.equal(r.plus, topf);
    assert.equal(w.room.casino.jackpot, C.AUTOMATEN.jackpotStart);
    const zug = w.an("s2", "pk:automat").at(-1).d;
    assert.equal(zug.jackpot, true);
    assert.deepEqual(zug.walzen, [0, 0, 0]);
    assert.equal(zug.plus, topf, "alle erfahren den Gewinn (die Meldung zeigt jeder Browser, wenn die Walzen stehen)");
    // ohne Jetons kein Zug
    p.jetons = 3;
    w.weiter(K.AUTOMAT.ms + 1);
    assert.equal(w.k.automat("s1", { nr: 0 }).ok, false);
  } finally {
    mock.timers.reset();
  }
});

test("Roulette: setzen nur in der Setzzeit; Zahl, Farbe, Dutzend werden richtig ausgezahlt", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    const R = C.ORTE.roulette;
    hin(w, "s1", R.x, R.z + 1.5);
    hin(w, "s2", R.x + 1, R.z + 1.5);
    const anna = w.p(0);
    const ben = w.p(1);
    // die Kugel fällt auf die 17 (schwarz, ungerade, 1–18, zweites Dutzend)
    w.wuerfe([17.5 / 37]);
    assert.equal(w.k.casino("s1", { art: "setzen", spiel: "roulette", feld: "z17", jetons: 5 }).ok, true);
    assert.equal(w.k.casino("s1", { art: "setzen", spiel: "roulette", feld: "ungerade", jetons: 10 }).ok, true);
    assert.equal(w.k.casino("s2", { art: "setzen", spiel: "roulette", feld: "d3", jetons: 25 }).ok, true);
    assert.equal(w.k.casino("s2", { art: "setzen", spiel: "roulette", feld: "z37", jetons: 5 }).ok, false, "gibt es nicht");
    assert.equal(w.k.casino("s2", { art: "setzen", spiel: "roulette", feld: "rot", jetons: 7 }).ok, false, "nur feste Stufen");
    assert.equal(anna.jetons, 85);
    assert.equal(ben.jetons, 75);
    w.weiter(C.RUNDEN.roulette.setzen + 10);
    assert.equal(w.k.casino("s1", { art: "setzen", spiel: "roulette", feld: "rot", jetons: 1 }).ok, false, "nichts geht mehr");
    const gezogen = w.an("s2", "pk:casino", "runde").filter((g) => g.d.spiel === "roulette" && g.d.runde.ergebnis).at(-1);
    assert.equal(gezogen.d.runde.ergebnis.zahl, 17);
    w.weiter(C.RUNDEN.roulette.laufen);
    assert.equal(anna.jetons, 85 + 5 * 36 + 10 * 2);
    assert.equal(ben.jetons, 75, "drittes Dutzend verliert");
    // Faktoren einzeln
    assert.equal(C.rouletteFaktor("rot", 0), 0);
    assert.equal(C.rouletteFaktor("z0", 0), 36);
    assert.equal(C.rouletteFaktor("schwarz", 2), 2);
    assert.equal(C.rouletteFaktor("d1", 12), 3);
    assert.equal(C.rouletteFaktor("19-36", 19), 2);
  } finally {
    mock.timers.reset();
  }
});

test("Glücksrad und Pferderennen: Auszahlung nach Feld bzw. Quote; ein Rennen hat genau einen Sieger", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    hin(w, "s1", C.ORTE.rad.x + 3, C.ORTE.rad.z);
    const anna = w.p(0);
    // erste Runde des Rads beginnt RUNDEN.rad.versatz nach dem Betreten
    w.weiter(C.RUNDEN.rad.versatz + 100);
    const stern = C.RAD_FELDER.indexOf("★");
    w.wuerfe([(stern + 0.5) / C.RAD_FELDER.length]);
    assert.equal(w.k.casino("s1", { art: "setzen", spiel: "rad", feld: "★", jetons: 5 }).ok, true);
    assert.equal(w.k.casino("s1", { art: "setzen", spiel: "rad", feld: "1", jetons: 5 }).ok, true);
    const vorher = anna.jetons;
    w.weiter(C.RUNDEN.rad.setzen + C.RUNDEN.rad.laufen);
    assert.equal(anna.jetons, vorher + 5 * C.RAD_AUSZAHLUNG["★"]);
    // Pferderennen: Quoten je Runde, gesetzt auf ein Pferd
    hin(w, "s1", C.ORTE.rennen.x, C.ORTE.rennen.z + 2.5);
    // bis in eine Setzzeit vorspulen (mit mindestens 2 s Luft)
    let rr = w.room.casino.runden.rennen;
    while (!rr || w.zeit() >= rr.ab + C.RUNDEN.rennen.setzen - 2000) {
      w.weiter(1000);
      rr = w.room.casino.runden.rennen;
    }
    assert.equal(rr.quoten.length, C.PFERDE);
    assert.ok(rr.quoten.every((q) => q > 2), "jede Quote zahlt mehr als das Doppelte");
    // auf Pferd 2 setzen; der Zufall macht Pferd 2 zum Sieger
    const vorPferd = rr.chancen.slice(0, 2).reduce((a, b) => a + b, 0);
    w.wuerfe([vorPferd + rr.chancen[2] / 2, 0.3]);
    const j0 = anna.jetons;
    // Runde 60: je Rennen EIN Pferd — ein neuer Tipp ersetzt den alten, dessen Jetons kommen zurück
    assert.equal(w.k.casino("s1", { art: "setzen", spiel: "rennen", feld: "4", jetons: 25 }).ok, true);
    assert.equal(anna.jetons, j0 - 25);
    const r2 = w.k.casino("s1", { art: "setzen", spiel: "rennen", feld: "2", jetons: 5 });
    assert.equal(r2.ok, true);
    assert.equal(r2.ersetzt, true);
    assert.equal(anna.jetons, j0 - 5, "die 25 vom ersten Pferd sind zurück");
    assert.deepEqual(rr.einsaetze.filter((e) => e.id === anna.id).map((e) => [e.feld, e.jetons]), [["2", 5]]);
    assert.deepEqual(w.an("s2", "pk:casino", "runde").at(-1).d.runde.einsaetze.map((e) => e.feld), ["2"], "alle sehen nur noch den neuen Tipp");
    // auf dasselbe Pferd nachlegen geht
    assert.equal(w.k.casino("s1", { art: "setzen", spiel: "rennen", feld: "2", jetons: 5 }).ok, true);
    // wer alles auf einem Pferd hat, kann mit dem zurückkommenden Einsatz umsetzen (auch wenn sonst nichts übrig ist)
    const rest = anna.jetons;
    anna.jetons = 0;
    assert.equal(w.k.casino("s1", { art: "setzen", spiel: "rennen", feld: "1", jetons: 10 }).ok, true);
    assert.equal(anna.jetons, 0);
    assert.equal(w.k.casino("s1", { art: "setzen", spiel: "rennen", feld: "2", jetons: 10 }).ok, true);
    anna.jetons = rest;
    assert.deepEqual(rr.einsaetze.filter((e) => e.id === anna.id).map((e) => [e.feld, e.jetons]), [["2", 10]]);
    assert.equal(w.k.casino("s1", { art: "setzen", spiel: "rennen", feld: "6", jetons: 10 }).ok, false, "nur Pferd 0 … 5");
    w.weiter(rr.ab + C.RUNDEN.rennen.setzen + C.RUNDEN.rennen.laufen - w.zeit() + 50);
    assert.equal(rr.ergebnis.sieger, 2);
    assert.equal(anna.jetons, j0 - 10 + Math.floor(10 * rr.quoten[2]));
  } finally {
    mock.timers.reset();
  }
});

test("Blackjack: hinsetzen, setzen, Karte/Stehen, Dealer zieht bis 17, Blackjack zahlt 3:2", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    const B = C.ORTE.bj;
    // (Runde 60: der Tisch steht an der rechten Wand, die Hocker zur Halle hin; ohne Wunsch bekommt man den nächsten)
    hin(w, "s1", C.BJ_PLAETZE[0].x - 0.6, C.BJ_PLAETZE[0].z + 0.3);
    hin(w, "s2", C.BJ_PLAETZE[1].x - 0.6, C.BJ_PLAETZE[1].z);
    assert.ok(Math.hypot(w.p(0).ort.x - B.x, w.p(0).ort.z - B.z) < C.BJ.nah, "vor dem Hocker steht man nah genug am Tisch");
    const anna = w.p(0);
    const ben = w.p(1);
    assert.equal(w.k.casino("s1", { art: "bj", was: "setzen", jetons: 10 }).ok, false, "erst hinsetzen");
    assert.equal(w.k.casino("s1", { art: "bj", was: "sitzen" }).ok, true);
    assert.equal(w.k.casino("s2", { art: "bj", was: "sitzen" }).ok, true);
    // wirklich hinsetzen: der Server stellt einen auf den Hocker, Blick zum Tisch, und sagt es den anderen
    assert.equal(anna.bjPlatz, 0);
    assert.equal(ben.bjPlatz, 1);
    assert.deepEqual([anna.ort.x, anna.ort.z, anna.ort.r, anna.ort.e], [C.BJ_PLAETZE[0].x, C.BJ_PLAETZE[0].z, C.BJ_PLAETZE[0].r, 2]);
    const gemeldet = [...w.an("s2", "pk:ort"), ...w.an("s2", "pk:orte").flatMap((g) => g.d.map((d) => ({ d })))].filter((g) => g.d.id === anna.id).at(-1);
    assert.deepEqual([gemeldet.d.x, gemeldet.d.z], [C.BJ_PLAETZE[0].x, C.BJ_PLAETZE[0].z], "die anderen sehen einen auf dem Hocker");
    // eine Laufmeldung von davor (noch unterwegs) hebt einen nicht gleich wieder vom Hocker
    hin(w, "s1", C.BJ_PLAETZE[0].x - 1.5, C.BJ_PLAETZE[0].z);
    assert.equal(anna.bjPlatz, 0);
    hin(w, "s1", C.BJ_PLAETZE[0].x, C.BJ_PLAETZE[0].z);
    assert.equal(w.k.casino("s1", { art: "bj", was: "setzen", jetons: 10 }).ok, true);
    assert.equal(w.k.casino("s2", { art: "bj", was: "setzen", jetons: 25 }).ok, true);
    const b = w.room.casino.bj;
    assert.equal(b.phase, "setzen");
    // den Schlitten so legen, dass Anna Blackjack bekommt (Ass + König), Ben 10 + 6, der Dealer 10 + 7
    // (ausgeteilt wird vom Ende: Anna, Ben, Dealer, Anna, Ben, Dealer)
    b.schlitten = [...Array(40).fill(5), 6, 5, 12, 9, 9, 0];
    w.weiter(C.BJ.setzenMs + 10);
    assert.equal(b.phase, "spielen");
    assert.deepEqual(b.plaetze[0].karten, [0, 12]);
    assert.equal(b.plaetze[0].fertig, true, "Blackjack ist sofort fertig");
    assert.equal(b.dran, 1);
    // die verdeckte Karte des Dealers geht nicht hinaus
    const sicht = w.an("s2", "pk:casino", "bj").at(-1).d.bj;
    assert.equal(sicht.dealer[1], null);
    assert.equal(w.k.casino("s1", { art: "bj", was: "karte" }).ok, false, "Anna ist nicht dran");
    assert.equal(w.k.casino("s2", { art: "bj", was: "stehen" }).ok, true);
    assert.equal(b.phase, "dealer");
    // (je Karte ein eigener Zeitgeber: in Schritten vorspulen)
    for (let n = 0; n < 4; n += 1) w.weiter(C.BJ.dealerMs + 10);
    assert.equal(b.phase, "ende");
    assert.equal(C.handWert(b.dealer), 17, "steht auf 17");
    assert.equal(b.plaetze[0].ergebnis, "blackjack");
    assert.equal(anna.jetons, 100 - 10 + 25);
    assert.equal(b.plaetze[1].ergebnis, "verloren");
    assert.equal(ben.jetons, 75);
    // nach der Runde bleiben beide sitzen, die Hände sind leer
    w.weiter(C.BJ.endeMs + 10);
    assert.equal(b.phase, "frei");
    assert.equal(b.plaetze[0].id, anna.id);
    assert.equal(b.plaetze[0].karten.length, 0);
    // wer vor dem Austeilen geht, bekommt den Einsatz zurück
    w.k.casino("s2", { art: "bj", was: "setzen", jetons: 5 });
    assert.equal(ben.jetons, 70);
    hin(w, "s2", -36, 1); // weit weg vom Tisch
    assert.equal(ben.jetons, 75);
    assert.equal(b.plaetze[1], null);
    // Handwerte
    assert.equal(C.handWert([0, 0, 8]), 21, "zwei Asse + Neun");
    assert.equal(C.handWert([12, 11, 1]), 22);
    assert.equal(C.istBlackjack([0, 9]), true);
  } finally {
    mock.timers.reset();
  }
});

test("Preisschalter: Tier gegen Jetons, tragen darf es nur, wer es gekauft hat", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    const S = C.ORTE.schalter;
    hin(w, "s1", S.x, S.z - 1.4);
    const anna = w.p(0);
    // ohne Kauf bleibt die Schulter leer
    w.k.status("s1", { teile: { schulter: 3 } });
    assert.equal(anna.teile.schulter, 0);
    // Runde 60: mit den 100 Jetons vom Eingang bekommt man nichts — jedes Tier kostet deutlich mehr
    assert.ok(C.TIERE.every((t) => t.preis >= 2 * C.JETONS.start), "alles kostet mindestens das Doppelte des Startguthabens");
    for (let nr = 1; nr <= C.TIERE.length; nr += 1) assert.equal(w.k.casino("s1", { art: "tier", nr }).ok, false, C.TIERE[nr - 1].name);
    assert.equal(anna.jetons, 100);
    anna.jetons = C.TIERE[2].preis + 100; // (erspielt)
    assert.equal(w.k.casino("s1", { art: "tier", nr: 5 }).ok, false, "Mini-Drache: zu teuer");
    const r = w.k.casino("s1", { art: "tier", nr: 3 });
    assert.equal(r.ok, true);
    assert.equal(anna.jetons, 100);
    w.k.status("s1", { teile: { schulter: 3 } });
    assert.equal(anna.teile.schulter, 3);
    assert.equal(w.an("s2", "pk:status").at(-1).d.teile.schulter, 3, "die anderen sehen es");
    // ein zweites Mal kostet es nichts
    assert.equal(w.k.casino("s1", { art: "tier", nr: 3 }).hat, true);
    assert.equal(anna.jetons, 100);
    // weit weg vom Schalter geht nichts
    hin(w, "s1", -36, -12);
    assert.equal(w.k.casino("s1", { art: "tier", nr: 1 }).ok, false);
    // Plätze wie im Browser
    assert.equal(K.TEILE.schulter, C.TIERE.length);
  } finally {
    mock.timers.reset();
  }
});

test("Tresor (Geheimnis): falscher Code sperrt kurz, richtiger Code → Jetonregen für alle im Casino, danach leer", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    const T = C.ORTE.tresor;
    hin(w, "s1", T.x - 1.4, T.z);
    hin(w, "s2", -30, 0);
    const code = C.tresorCode(w.code);
    assert.match(code, /^\d{4}$/);
    const falsch = code === "0000" ? "1111" : "0000";
    assert.equal(w.k.casino("s1", { art: "tresor", code: falsch }).falsch, true);
    assert.equal(w.k.casino("s1", { art: "tresor", code }).falsch, true, "kurz gesperrt");
    w.weiter(C.TRESOR.falschMs + 10);
    assert.equal(w.k.casino("s1", { art: "tresor", code }).auf, true);
    assert.equal(w.p(0).jetons, 100 + C.TRESOR.regen);
    assert.equal(w.p(1).jetons, 100 + C.TRESOR.regen, "alle im Casino");
    assert.equal(w.an("s2", "pk:casino", "tresor").length, 1);
    w.weiter(60_000);
    assert.equal(w.k.casino("s1", { art: "tresor", code }).leer, true);
    assert.equal(w.p(0).jetons, 100 + C.TRESOR.regen);
    // von weit weg nicht
    hin(w, "s1", -36, 1);
    assert.equal(w.k.casino("s1", { art: "tresor", code }).ok, false);
  } finally {
    mock.timers.reset();
  }
});

test("Maße und Regeln wie im Browser (casino.js)", async () => {
  const F = await import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/casino.js")).href);
  for (const name of ["CASINO", "JETONS", "STUFEN", "AUTOMATEN", "ROULETTE_FELDER", "RAD_FELDER", "RAD_AUSZAHLUNG", "CHANCEN", "RUNDEN", "BJ", "TRESOR", "ORTE"]) assert.deepEqual(F[name], C[name], name);
  assert.deepEqual(F.TIERE.map((t) => t.preis), C.TIERE.map((t) => t.preis));
  // Hocker am Blackjack-Tisch (Runde 60): gleiche Stellen, und keiner steht in einem Hindernis der Halle so tief, dass
  // man nach dem Aufstehen weit weggeschoben würde (höchstens 0,6 m bis zum Rand)
  assert.deepEqual(F.BJ_PLAETZE, C.BJ_PLAETZE);
  assert.equal(F.BJ_PLAETZE.length, C.BJ.plaetze);
  for (const p of F.BJ_PLAETZE) {
    assert.equal(C.imCasino(p.x, p.z, 2), true);
    assert.ok(Math.hypot(p.x - C.ORTE.bj.x, p.z - C.ORTE.bj.z) < C.BJ.nah);
  }
  // die Dinge der Halle stehen frei: zwischen je zwei Hindernissen (ohne die Wände) bleibt mindestens 1 m Gang — sie
  // sind schon um den Blob-Radius größer, also gut 1,8 m zwischen den Möbeln
  const kaesten = F.CASINO_HINDERNISSE.filter((h) => Number.isFinite(h.x0) && Number.isFinite(h.z1) && h.x0 < F.CASINO.foyer.x0);
  assert.equal(kaesten.length, 4, "Roulette, Setzpult, Blackjack, Tresor");
  for (let i = 0; i < kaesten.length; i += 1) {
    for (let j = i + 1; j < kaesten.length; j += 1) {
      const a = kaesten[i];
      const b = kaesten[j];
      const dx = Math.max(0, a.x0 - b.x1, b.x0 - a.x1);
      const dz = Math.max(0, a.z0 - b.z1, b.z0 - a.z1);
      assert.ok(Math.hypot(dx, dz) >= 1.0, `Gang zwischen Hindernis ${i} und ${j}: ${Math.hypot(dx, dz).toFixed(2)} m`);
    }
  }
  assert.deepEqual([...F.ROTE].sort(), [...C.ROTE].sort());
  for (const code of ["ABCDE", "QX7RT", "", "Z"]) assert.equal(F.tresorCode(code), C.tresorCode(code), code);
  for (const n of [0, 5, 17, 36]) for (const f of ["rot", "schwarz", "d2", "z17", "gerade"]) assert.equal(F.rouletteFaktor(f, n), C.rouletteFaktor(f, n));
  assert.equal(F.handWert([0, 12]), 21);
  // Rundenplan gleich
  assert.deepEqual(F.rundeBei("rennen", 1000, 99_000), C.rundeBei("rennen", 1000, 99_000));
  // die Automaten stehen im Casino, vor ihnen kann man stehen
  for (const o of C.AUTOMATEN.orte) assert.equal(C.imCasino(o.x, o.z - 1.1, 2), true);
});
