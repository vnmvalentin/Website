// Partykeller, Ausbauplan Runde 7: Airhockey — Physik und Regeln (airhockey.js) und die Plätze am Tisch (keller.js).
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const A = require("../airhockey");
const K = require("../keller");

const DT = 1 / 30;
/** Spiel mit zwei Leuten; die Schläger stehen aus dem Weg (in den Ecken ihrer Hälfte). */
function spiel() {
  const h = A.neu();
  A.setze(h, 0, 1);
  A.setze(h, 1, 2);
  for (const s of [0, 1]) {
    A.ziel(h, s, s ? 1 : -1, 0.5);
    h.s[s].x = h.s[s].zx;
    h.s[s].y = h.s[s].zy;
  }
  return h;
}
function laufe(h, sek, ab = 0) {
  const alles = [];
  for (let i = 0; i < sek * 30; i += 1) alles.push(...A.schritt(h, DT, ab + i * (1000 / 30)));
  return alles;
}

test("Plätze: einer übt, zwei spielen; besetzt ist besetzt; wer geht, beendet das Spiel", () => {
  const h = A.neu();
  assert.equal(h.phase, "leer");
  assert.equal(A.setze(h, 0, 1), true);
  assert.equal(h.phase, "ueben");
  assert.equal(A.setze(h, 0, 2), false, "besetzt");
  assert.equal(A.setze(h, 5, 2), false);
  assert.equal(A.setze(h, 1, 2), true);
  assert.equal(h.phase, "spiel");
  assert.equal(A.setze(h, 1, 1), false, "die andere Seite ist besetzt");
  assert.equal(A.verlasse(h, 2), true);
  assert.deepEqual([h.phase, h.spieler], ["ueben", [1, null]]);
  assert.equal(A.verlasse(h, 2), false);
  A.verlasse(h, 1);
  assert.equal(h.phase, "leer");
});

test("Schläger: bleiben in der eigenen Hälfte und sind nicht beliebig schnell", () => {
  const h = spiel();
  A.ziel(h, 0, 5, 9);
  assert.ok(h.s[0].zx <= -A.TISCH.schlaeger && h.s[0].zy <= A.TISCH.b - A.TISCH.schlaeger, "nicht über die Mittellinie, nicht über die Bande");
  A.ziel(h, 1, -5, -9);
  assert.ok(h.s[1].zx >= A.TISCH.schlaeger);
  A.ziel(h, 0, NaN, 0);
  const vorher = { ...h.s[0] };
  A.schritt(h, DT, 0);
  assert.ok(Math.hypot(h.s[0].x - vorher.x, h.s[0].y - vorher.y) <= A.SCHLAEGER_MAX * DT + 1e-9, "höchstens Schläger-Tempo");
});

test("Puck: prallt von den Banden ab, wird nie schneller als erlaubt und verlässt den Tisch nicht", () => {
  const h = spiel();
  h.puck = { x: 0, y: 0, vx: 3, vy: 40 };
  const was = laufe(h, 3);
  assert.ok(was.includes("bande"));
  assert.ok(Math.hypot(h.puck.vx, h.puck.vy) <= A.PUCK_MAX + 1e-9);
  assert.ok(Math.abs(h.puck.y) <= A.TISCH.b && Math.abs(h.puck.x) <= A.TISCH.l + A.TISCH.puck * 2);
  // an der Stirnseite neben dem Tor: Bande, kein Tor
  const g = spiel();
  g.puck = { x: A.TISCH.l - 0.3, y: -A.TISCH.b + 0.15, vx: 5, vy: 0 }; // die Schläger stehen auf der anderen Seite (y +0,5)
  assert.ok(!laufe(g, 0.1).some((w) => w.startsWith("tor")));
  assert.ok(g.puck.vx < 0, "kommt zurück");
});

test("Schlag: ein Schläger, der auf den ruhenden Puck zufährt, treibt ihn nach vorn", () => {
  const h = spiel();
  h.puck = { x: -0.4, y: 0, vx: 0, vy: 0 };
  h.s[0].x = -0.8;
  h.s[0].y = 0;
  A.ziel(h, 0, -0.15, 0);
  const was = laufe(h, 0.1); // länger, und er läge schon im Tor
  assert.ok(was.includes("schlag"));
  assert.ok(h.puck.vx > 2, `Puck fliegt Richtung Gegner (${h.puck.vx.toFixed(2)})`);
});

test("Puck geht nicht durch den Schläger: auch wenn beide mit vollem Tempo aufeinander zufliegen", () => {
  // Gemeldet am 25.11.2026: Der Schläger sprang je Schritt bis zu 23 cm am Stück — mit einem schnellen Puck
  // entgegen lagen beide nach einem Schritt schon aneinander vorbei. Viele Abstände durchprobieren.
  for (let n = 0; n < 60; n += 1) {
    const h = spiel();
    const ab = A.TISCH.l * 0.2 + n * 0.011;
    h.s[0].x = -A.TISCH.l * 0.75;
    h.s[0].y = 0;
    A.ziel(h, 0, -A.TISCH.schlaeger, 0);
    h.puck = { x: h.s[0].x + A.TISCH.puck + A.TISCH.schlaeger + ab, y: 0.01 * (n % 5), vx: -A.PUCK_MAX, vy: 0 };
    let getroffen = false;
    for (let i = 0; i < 6 && !getroffen; i += 1) {
      getroffen = A.schritt(h, DT, i * 33).includes("schlag");
      assert.ok(h.puck.x > h.s[0].x, `Abstand ${ab.toFixed(3)}, Schritt ${i}: Puck liegt hinter dem Schläger`);
    }
    // gleich nach dem Schlag prüfen: später trifft der Puck schon den Schläger gegenüber
    assert.ok(getroffen && h.puck.vx > 0, `Abstand ${ab.toFixed(3)}: Puck fliegt zurück`);
  }
});

test("Tor: zählt für die Seite, die trifft; danach Pause und Anstoß beim Gegner; bei ZIEL ist Schluss, dann Revanche", () => {
  const h = spiel();
  h.puck = { x: 0.9, y: 0, vx: 5, vy: 0 }; // fliegt ins Tor von Seite 1 → Seite 0 trifft
  const was = laufe(h, 0.5);
  assert.ok(was.includes("tor0"));
  assert.deepEqual(h.tore, [1, 0]);
  assert.ok(h.puck.x > 0, "Anstoß bei dem, der das Tor bekommen hat");
  // in der Pause bewegt sich der Puck nicht
  h.puck.vx = 3;
  const x = h.puck.x;
  A.schritt(h, DT, 600);
  assert.equal(h.puck.x, x);
  // bis zum Sieg
  let t = 5000;
  while (h.phase === "spiel") {
    h.puck = { x: 0.9, y: 0, vx: 5, vy: 0 };
    laufe(h, 0.5, t);
    t += A.TOR_PAUSE_MS + 1000;
    assert.ok(t < 200000, "endet irgendwann");
  }
  assert.deepEqual([h.phase, h.sieger, h.tore[0]], ["ende", 0, A.ZIEL]);
  A.schritt(h, DT, t + A.ENDE_PAUSE_MS + 10000);
  assert.deepEqual([h.phase, h.tore], ["spiel", [0, 0]], "Revanche");
  // beim Üben zählt nichts
  const u = A.neu();
  A.setze(u, 0, 1);
  u.s[0].x = -1;
  u.s[0].y = 0.5;
  A.ziel(u, 0, -1, 0.5);
  u.puck = { x: A.TISCH.l - 0.2, y: 0, vx: 5, vy: 0 }; // hinter dem unbesetzten Schläger, der an seinem Startplatz steht
  assert.ok(laufe(u, 0.5).includes("tor0"));
  assert.deepEqual(u.tore, [0, 0]);
});

test("Am Tisch im Saal: nur aus der Nähe, Seite frei wählbar, wer spielt, steht fest; Stand geht an alle", () => {
  let t = 1_000_000;
  const sent = [];
  let saat = 4;
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => ((saat = (saat * 1664525 + 1013904223) >>> 0) / 2 ** 32) });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  assert.equal(k.hockey("s1", { art: "an", seite: 0 }).ok, false, "vom Eingang aus zu weit");
  k.ort("s1", { x: K.HOCKEY.x - 2.5, z: K.HOCKEY.z, r: 0 });
  k.ort("s2", { x: K.HOCKEY.x + 2.5, z: K.HOCKEY.z, r: 0 });
  k.ort("s3", { x: K.HOCKEY.x, z: K.HOCKEY.z - 2.5, r: 0 });
  assert.equal(k.hockey("s1", { art: "an", seite: 0 }).ok, true);
  assert.equal(k.hockey("s3", { art: "an", seite: 0 }).ok, false, "besetzt");
  assert.equal(k.hockey("s2", { art: "an", seite: 1 }).ok, true);
  const a = letzte("s3").leute[0];
  const stehX = Math.round((K.HOCKEY.x - K.HOCKEY.steh) * 100) / 100; // der Server rundet Orte auf Zentimeter
  assert.deepEqual([a.hockey, a.ort.x, a.ort.z], [0, stehX, K.HOCKEY.z]);
  assert.equal(letzte("s3").hockey.ph, "spiel");
  k.ort("s1", { x: 0, z: 0, r: 0 });
  k.profil("s3", {});
  assert.equal(letzte("s3").leute[0].ort.x, stehX, "wer spielt, läuft nicht weg");
  // Züge: nur wer spielt
  assert.equal(k.hockey("s3", { art: "zug", x: 0, y: 0 }).ok, false);
  assert.equal(k.hockey("s1", { art: "zug", x: -0.5, y: 0.2 }).ok, true);
  // ein Schritt des Tischs geht an alle im Saal
  sent.length = 0;
  k._hockeySchritt(code, 1 / 30);
  assert.deepEqual(sent.filter((m) => m.ev === "pk:hockey").map((m) => m.id).sort(), ["s1", "s2", "s3"]);
  // gehen
  assert.equal(k.hockey("s1", { art: "ab" }).ok, true);
  assert.equal(letzte("s3").leute[0].hockey, null);
  assert.equal(letzte("s3").hockey.ph, "ueben");
  k.verlassen("s2");
  assert.equal(letzte("s3").hockey.ph, "leer");
  void t;
});
