// Spaßraum-Spiele (Runde 38): Darts (Punkte wie auf einer echten Scheibe, drei Pfeile je Runde, beste Runde an der
// Tafel, nur von der Wurflinie), Greifautomat (einer spielt, der Server entscheidet beim Fallen, der Gewinn landet in
// der Hand) und Kicker (Physik, Automat als Gegner, Tore, gehen).
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const D = require("../darts");
const G = require("../greifer");
const KI = require("../kicker");

function aufbau(zufall = [0.5]) {
  let t = 1_000_000;
  let i = 0;
  const sent = [];
  const random = () => zufall[i++ % zufall.length];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random });
  // (der Spaßraum ist seit Runde 39 nur mit VIP-Pass: beide haben einen; Cleo nicht)
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" }, { vip: true });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" }, { vip: true });
  k.beitreten("s3", { code, name: "Cleo", token: "token-3-abcdef" });
  const room = k._rooms.get(code);
  const p = (id) => room.leute.find((q) => q.id === id);
  return { k, sent, room, code, p, vor: (ms) => { t += ms; }, jetzt: () => t };
}

test("Darts: Punkte wie auf einer echten Scheibe", () => {
  const R = D.SCHEIBE;
  assert.deepEqual(D.punkte(0, 0), { p: 50, feld: "Bull" });
  assert.deepEqual(D.punkte(0.025, 0), { p: 25, feld: "25" });
  assert.deepEqual(D.punkte(0, 0.1), { p: 20, feld: "20" }, "oben ist die 20");
  assert.deepEqual(D.punkte(0, (R.dreifach[0] + R.dreifach[1]) / 2), { p: 60, feld: "T20" });
  assert.deepEqual(D.punkte(0, (R.doppel[0] + R.doppel[1]) / 2), { p: 40, feld: "D20" });
  // rechts neben der 20 liegt die 1, rechts (3 Uhr) die 6, unten die 3, links die 11
  const bei = (grad, r = 0.12) => D.punkte(Math.sin((grad * Math.PI) / 180) * r, Math.cos((grad * Math.PI) / 180) * r).p;
  assert.equal(bei(18), 1);
  assert.equal(bei(90), 6);
  assert.equal(bei(180), 3);
  assert.equal(bei(270), 11);
  assert.equal(D.punkte(0, 0.36).p, 0, "außerhalb des Doppelrings zählt nichts");
});

test("Darts: nüchtern trifft man in der Nähe, betrunken streut es weiter", () => {
  let z = 3;
  const random = () => {
    z = (z * 16807) % 2147483647;
    return z / 2147483647;
  };
  const weit = (rausch) => {
    let s = 0;
    for (let i = 0; i < 400; i += 1) {
      const w = D.wurf(0, 0.2, rausch, random);
      s += Math.hypot(w.u, w.v - 0.2);
    }
    return s / 400;
  };
  const n = weit(0);
  const b = weit(5);
  assert.ok(n < 0.04, `nüchtern im Mittel ${n.toFixed(3)} m daneben`);
  assert.ok(b > n * 2, `betrunken ${b.toFixed(3)} gegen ${n.toFixed(3)}`);
});

test("Darts: nur von der Wurflinie, drei Pfeile je Runde, beste Runde an der Tafel, Scheibe gehört dem Werfer", () => {
  const { k, sent, room, vor } = aufbau([0.5]);
  const L = K.DARTS[0];
  k.ort("s1", { x: -30, z: -8, r: 0 });
  assert.match(k.dart("s1", { nr: 0, u: 0, v: 0.2 }).error, /Wurflinie/);
  k.ort("s1", { x: L.x, z: L.z, r: -Math.PI / 2 });
  // (Zufall 0,5 → kein Streuen: der Pfeil landet genau, wohin man zielt)
  const a = k.dart("s1", { nr: 0, u: 0, v: (D.SCHEIBE.dreifach[0] + D.SCHEIBE.dreifach[1]) / 2 });
  assert.equal(a.ok, true);
  assert.equal(a.p, 60);
  assert.equal(a.n, 1);
  assert.equal(k.dart("s1", { nr: 0, u: 0, v: 0 }).ok, false, "nicht im Dauerfeuer");
  // Ben will an derselben Scheibe werfen, solange Anna dran ist
  k.ort("s2", { x: L.x, z: L.z + 0.5, r: 0 });
  vor(700);
  assert.match(k.dart("s2", { nr: 0, u: 0, v: 0 }).error, /Anna wirft gerade/);
  assert.equal(k.dart("s1", { nr: 0, u: 0, v: 0 }).p, 50);
  vor(700);
  const c = k.dart("s1", { nr: 0, u: 0, v: 0.1 });
  assert.deepEqual([c.n, c.summe], [3, 130]);
  assert.deepEqual(room.dartsBest, [{ name: "Anna", punkte: 130 }]);
  assert.equal(sent.filter((m) => m.ev === "pk:partyfx" && m.data.art === "dart").length, 9, "drei Würfe an alle drei");
  // die Runde ist fertig: jetzt darf Ben, seine Runde beginnt neu
  const d = k.dart("s2", { nr: 0, u: 0, v: 0.1 });
  assert.deepEqual([d.ok, d.n, d.summe], [true, 1, 20]);
  assert.equal(room.darts[0].name, "Ben");
});

test("Greifautomat: einer spielt, die Stelle geht an die anderen, der Fang landet in der Hand", () => {
  // Zufall: Tiere füllen (9×), dann der Fang (0,1 → gefangen, wenn ganz nah)
  const { k, sent, room, code, p, vor } = aufbau([0.1]);
  const o = G.ORTE[4];
  k.ort("s1", { x: -30, z: -8, r: 0 });
  assert.match(k.greifer("s1", { art: "an" }).error, /Greifautomaten/);
  k.ort("s1", { x: K.GREIFER.x, z: K.GREIFER.z + 0.5, r: Math.PI });
  assert.equal(k.greifer("s1", { art: "an" }).ok, true);
  assert.deepEqual(p(1).geraet, { art: "greifer" });
  k.ort("s2", { x: K.GREIFER.x + 0.6, z: K.GREIFER.z, r: Math.PI });
  assert.match(k.greifer("s2", { art: "an" }).error, /Anna spielt gerade/);
  sent.length = 0;
  k.greifer("s1", { art: "zug", x: o.x, z: o.z });
  assert.deepEqual(sent.filter((m) => m.ev === "pk:greifer").map((m) => m.id), ["s2", "s3"], "die anderen sehen ihn fahren");
  const tier = room.greifer.tiere[4];
  const los = k.greifer("s1", { art: "los" });
  assert.equal(los.faellt.fang, true);
  assert.equal(los.faellt.platz, 4);
  assert.equal(room.greifer.tiere[4], 0, "das Tier hängt jetzt im Greifer");
  assert.match(k.greifer("s1", { art: "ab" }).error, /zurück/, "während er fällt, geht man nicht weg");
  k.ort("s1", { x: 0, z: 0, r: 0 });
  assert.equal(p(1).ort.x, K.GREIFER.x, "man steht fest davor");
  vor(G.ABLAUF.ende + 10);
  k._greiferEnde(code);
  assert.equal(p(1).geraet, null);
  assert.equal(p(1).teile.ding, tier, "das Tier ist in der Hand");
  assert.ok(sent.some((m) => m.ev === "pk:gewinn" && m.id === "s1"));
  // ohne Pass darf man es tragen; wer keins gewonnen hat, nicht
  k.status("s1", { teile: { ding: tier } });
  assert.equal(p(1).teile.ding, tier);
  k.status("s2", { teile: { ding: tier } });
  assert.equal(p(2).teile.ding, 0);
  assert.equal(room.greifer.id, null, "der Automat ist wieder frei");
});

test("Greifautomat: daneben fängt nichts; wer geht, gibt ihn frei", () => {
  const { k, room, p } = aufbau([0.1]);
  k.ort("s1", { x: K.GREIFER.x, z: K.GREIFER.z, r: Math.PI });
  k.greifer("s1", { art: "an" });
  // weit weg von allen Tieren: über der Klappe
  room.greifer.tiere = room.greifer.tiere.map(() => 14);
  k.greifer("s1", { art: "zug", x: G.KLAPPE.x, z: G.KLAPPE.z });
  assert.equal(k.greifer("s1", { art: "los" }).faellt.platz, -1);
  const { k: k2, p: p2 } = aufbau([0.1]);
  k2.ort("s1", { x: K.GREIFER.x, z: K.GREIFER.z, r: Math.PI });
  k2.greifer("s1", { art: "an" });
  assert.equal(k2.greifer("s1", { art: "ab" }).ok, true);
  assert.equal(p2(1).geraet, null);
  k2.ort("s2", { x: K.GREIFER.x, z: K.GREIFER.z, r: Math.PI });
  assert.equal(k2.greifer("s2", { art: "an" }).ok, true);
  assert.ok(p(1));
});

test("Greifautomat: Fang ist Glückssache — ganz nah oft, ein Stück daneben selten, weit daneben nie", () => {
  let z = 11;
  const random = () => {
    z = (z * 16807) % 2147483647;
    return z / 2147483647;
  };
  const quote = (dx) => {
    let f = 0;
    for (let i = 0; i < 600; i += 1) {
      const g = G.neu(random);
      g.tiere = g.tiere.map((_, j) => (j === 4 ? 15 : 0)); // nur ein Tier, sonst fängt er ein Nachbartier
      G.start(g, 1, "A", 0);
      G.ziel(g, G.ORTE[4].x + dx, G.ORTE[4].z);
      if (G.fallen(g, 0, random).fang) f += 1;
    }
    return f / 600;
  };
  const genau = quote(0);
  const knapp = quote(0.1);
  assert.ok(genau > 0.5 && genau < 0.75, `genau ${genau}`);
  assert.ok(knapp > 0.15 && knapp < 0.35, `knapp ${knapp}`);
  assert.equal(quote(0.2), 0);
});

test("Kicker: an eine Seite, der Automat spielt die andere; Tore zählen; Ball bleibt im Tisch", () => {
  const { k, room, code, p } = aufbau([0.37, 0.81, 0.12, 0.55]);
  k.ort("s1", { x: K.KICKER.x, z: K.KICKER.z - 2, r: 0 });
  const r = k.kicker("s1", { art: "an", seite: 0 });
  assert.equal(r.ok, true);
  assert.deepEqual(p(1).geraet, { art: "kicker", seite: 0 });
  assert.equal(room.kicker.bot, 1, "allein: der Automat spielt die andere Seite");
  k.ort("s2", { x: K.KICKER.x, z: K.KICKER.z + 2, r: 0 });
  assert.equal(k.kicker("s2", { art: "an", seite: 0 }).error, "Da spielt schon jemand.");
  assert.equal(k.kicker("s2", { art: "an", seite: 1 }).ok, true);
  assert.equal(room.kicker.bot, null, "zu zweit spielt kein Automat");
  // ein Ball, der auf das Tor bei +x rollt (an allen Füßen vorbei, nahe der Bande wäre die Bande — mitten durchs Tor)
  room.kicker.ball = { x: 1.12, y: 0, vx: 3, vy: 0 };
  room.kicker.c = [1, -1];
  room.kicker.ziel = [1, -1];
  k._kickerSchritt(code, 0.033);
  assert.deepEqual(room.kicker.tore, [1, 0], "Seite 0 trifft ins Tor bei +x");
  assert.equal(room.kicker.phase, "tor");
  // gehen: Seite 1 frei, der Automat übernimmt sie
  const ab = k.kicker("s2", { art: "ab" });
  assert.equal(ab.ok, true);
  assert.equal(p(2).geraet, null);
  assert.equal(room.kicker.bot, 1);
  // die Verbindung bricht ab: auch der Tisch ist frei
  k.trennen("s1");
  assert.equal(p(1).geraet, null);
  assert.equal(room.kicker.phase, "leer");
});

test("Kicker: ein Schuss vor dem Fuß fliegt Richtung gegnerisches Tor; ohne Schuss prallt der Ball am Fuß ab", () => {
  let jetzt = 0;
  const random = () => 0.5;
  const k = KI.neu();
  KI.setze(k, 0, 1, "A", jetzt, random);
  KI.setze(k, 1, 2, "B", jetzt, random);
  const i = KI.STANGEN.findIndex((s) => s.seite === 0 && s.n === 3); // eigener Sturm
  const fy = KI.figurenY(i, 0)[1];
  k.ball = { x: KI.STANGEN[i].x + 0.06, y: fy, vx: 0, vy: 0 };
  jetzt += 33;
  assert.equal(KI.schuss(k, 0, jetzt), true);
  KI.schritt(k, 0.033, jetzt, random);
  assert.ok(k.ball.vx > 3, `Ball fliegt nach +x: ${k.ball.vx}`);
  // ohne Schuss: ein Ball, der auf einen Fuß zurollt, prallt ab
  const k2 = KI.neu();
  KI.setze(k2, 0, 1, "A", 0, random);
  KI.setze(k2, 1, 2, "B", 0, random);
  const j = KI.STANGEN.findIndex((s) => s.seite === 1 && s.n === 3);
  const y = KI.figurenY(j, 0)[1];
  k2.ball = { x: KI.STANGEN[j].x - 0.3, y, vx: 2, vy: 0 };
  for (let n = 0; n < 8; n += 1) KI.schritt(k2, 0.033, 33 * (n + 1), random);
  assert.ok(k2.ball.vx < 0, "zurückgeprallt");
  assert.ok(k2.ball.x < KI.STANGEN[j].x, "nicht hindurch");
});

test("Kicker: der Automat gegen eine einfache Hand — ein Spiel endet, nichts verlässt den Tisch", () => {
  let z = 5;
  const random = () => {
    z = (z * 16807) % 2147483647;
    return z / 2147483647;
  };
  const k = KI.neu();
  let t = 0;
  KI.setze(k, 1, 2, "B", t, random);
  let sieg = false;
  for (let n = 0; n < 30 * 60 * 6 && !sieg; n += 1) {
    t += 33;
    if (n % 5 === 0) {
      KI.zug(k, 1, Math.sin(n / 20));
      if (KI.vorFuss(k, 1)) KI.schuss(k, 1, t);
    }
    sieg = KI.schritt(k, 0.033, t, random).includes("sieg");
    const b = k.ball;
    assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y));
    if (k.phase === "spiel") assert.ok(Math.abs(b.y) <= KI.TISCH.b / 2 + 1e-9 && Math.abs(b.x) <= KI.TISCH.l / 2 + 1e-9, `Ball bei ${b.x}, ${b.y}`);
  }
  assert.ok(sieg, `nach sechs Minuten noch kein Ende: ${k.tore}`);
});

test("Spaßraum nur mit VIP-Pass (Runde 39): ohne kommt man nicht hinein und an kein Gerät; wer drin steht, steht danach vor der Tür", () => {
  const { k, room, p } = aufbau([0.5]);
  const A = require("../aussen");
  // Cleo (ohne Pass) läuft durch die Tür hinunter: sie bleibt im Hof
  k.ort("s3", { x: -30.5, z: 4.5, r: 0 });
  k.ort("s3", { x: -30.5, z: 1.0, r: 0 });
  assert.equal(A.zoneBei(p(3).ort.x, p(3).ort.z), "hof");
  k.ort("s3", { x: -29.5, z: -7.5, r: 0 });
  assert.equal(A.zoneBei(p(3).ort.x, p(3).ort.z), "hof", "auch nicht mit einem Sprung mitten hinein");
  // stünde sie doch drin (Pass abgelaufen): beim nächsten Schritt im Hof vor der Tür
  p(3).ort = { x: -29, z: -6, r: 0, e: 0 };
  k.ort("s3", { x: -29.2, z: -6.1, r: 0 });
  assert.deepEqual([p(3).ort.x, p(3).ort.z], [A.SPASS_RAUS.x, A.SPASS_RAUS.z]);
  // an keinem Gerät, selbst wenn sie davor stünde
  p(3).ort = { x: K.GREIFER.x, z: K.GREIFER.z, r: 0, e: 0 };
  assert.equal(k.greifer("s3", { art: "an" }).error, K.SPASS_NEIN);
  assert.equal(k.kicker("s3", { art: "an", seite: 0 }).error, K.SPASS_NEIN);
  assert.equal(k.flipper("s3", { art: "an", nr: 0 }).error, K.SPASS_NEIN);
  assert.equal(k.dart("s3", { nr: 0, u: 0, v: 0 }).error, K.SPASS_NEIN);
  assert.equal(k.bulle("s3", { an: true }).error, K.SPASS_NEIN);
  // mit Pass geht es hinein
  k.ort("s1", { x: -30.5, z: 1.0, r: 0 });
  assert.equal(A.zoneBei(p(1).ort.x, p(1).ort.z), "spass");
  // der Betreiber gibt Cleo einen Pass: dann darf sie auch
  room.leute.find((q) => q.id === 3).pass = true;
  k.ort("s3", { x: -30.5, z: 1.0, r: 0 });
  assert.equal(A.zoneBei(p(3).ort.x, p(3).ort.z), "spass");
});

test("Flipper (Runde 39): einer je Gerät, Kugel geht an die anderen, Punkte an die Tafel — nur, was zur Spielzeit passt", () => {
  const { k, sent, room, p, vor } = aufbau([0.5]);
  const o = K.FLIPPER.orte[1];
  k.ort("s1", { x: o.x - 0.5, z: o.z, r: 0 });
  assert.equal(k.flipper("s1", { art: "an", nr: 1 }).ok, true);
  assert.deepEqual(p(1).geraet, { art: "flipper", nr: 1 });
  assert.deepEqual(room.flipper, [null, 1, null]);
  k.ort("s2", { x: o.x - 0.5, z: o.z + 0.3, r: 0 });
  assert.match(k.flipper("s2", { art: "an", nr: 1 }).error, /Anna spielt/);
  sent.length = 0;
  k.flipper("s1", { art: "zug", b: [0.1, 0.5], f: [1, 0], p: 1200, k: 2 });
  const zug = sent.filter((m) => m.ev === "pk:flipper");
  assert.deepEqual(zug.map((m) => m.id).sort(), ["s2", "s3"]);
  assert.deepEqual(zug[0].data, { nr: 1, b: [0.1, 0.5], f: [1, 0], p: 1200, k: 2 });
  // zu viele Punkte für die Spielzeit: abgelehnt
  vor(2000);
  assert.equal(k.flipper("s1", { art: "ende", punkte: 999999 }).ok, false);
  vor(60000);
  const e = k.flipper("s1", { art: "ende", punkte: 48210 });
  assert.equal(e.ok, true);
  assert.equal(e.rekord, true);
  assert.deepEqual(room.flipperBest, [{ name: "Anna", punkte: 48210 }]);
  // gehen: das Gerät ist frei, man steht davor
  assert.equal(k.flipper("s1", { art: "ab" }).ok, true);
  assert.equal(p(1).geraet, null);
  assert.deepEqual(room.flipper, [null, null, null]);
  assert.equal(k.flipper("s2", { art: "an", nr: 1 }).ok, true);
  k.trennen("s2");
  assert.equal(p(2).geraet, null, "wer die Verbindung verliert, steht nicht mehr am Flipper");
  assert.deepEqual(room.flipper, [null, null, null]);
});
