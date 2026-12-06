// Partykeller, DJ-Schlange (26.11.2026): anstellen, Lieder vormerken, Übergabe nach fünf Liedern — und nur, wenn
// jemand wartet.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const party = require("../party");

const LIED = (n) => `AAAAAAAAA${String(n).padStart(2, "0")}`; // elf Zeichen wie eine YouTube-ID

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let saat = 9;
  const zufall = () => {
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" });
  const stand = () => [...sent].reverse().find((m) => m.id === "s1" && (m.ev === "pk:party" || m.ev === "pk:keller"));
  const p = () => {
    const m = stand();
    return m.ev === "pk:party" ? m.data : m.data.party;
  };
  const hinweise = () => sent.filter((m) => m.id === "s1" && m.ev === "pk:hinweis").map((m) => m.data.text);
  const vor = (ms) => {
    t += ms;
  };
  /** Das laufende Lied ist zu Ende (meldet irgendein Browser). */
  const ende = () => {
    vor(60_000);
    return k.party("s3", { art: "ende", nr: p().video.nr });
  };
  return { k, sent, p, hinweise, vor, ende, code, jetzt: () => t };
}

/** Anna legt auf und spielt `n` Lieder an (das letzte läuft noch). */
function annaSpielt(a, n) {
  a.k.party("s1", { art: "dj" });
  a.k.party("s1", { art: "regler", blende: 0 }); // harte Wechsel: jedes Lied beginnt sofort
  for (let i = 1; i <= n; i += 1) {
    a.vor(1000);
    assert.equal(a.k.party("s1", { art: "video", url: LIED(i) }).ok, true, `Lied ${i}`);
  }
}

test("Anstellen geht nur, solange jemand auflegt — und nicht als DJ selbst", () => {
  const a = aufbau();
  assert.equal(a.k.party("s2", { art: "schlange" }).ok, false, "das Pult ist frei");
  a.k.party("s1", { art: "dj" });
  assert.equal(a.k.party("s1", { art: "schlange" }).ok, false, "der DJ selbst");
  assert.equal(a.k.party("s2", { art: "schlange" }).ok, true);
  assert.equal(a.k.party("s3", { art: "schlange" }).ok, true);
  assert.deepEqual(a.p().schlange.map((x) => x.name), ["Ben", "Cy"]);
  assert.equal(a.p().djMax, party.DJ_LIEDER);
  a.k.party("s2", { art: "schlange", an: false });
  assert.deepEqual(a.p().schlange.map((x) => x.name), ["Cy"]);
});

test("Vormerken: nur in der Schlange, höchstens fünf, nichts doppelt", () => {
  const a = aufbau();
  a.k.party("s1", { art: "dj" });
  assert.equal(a.k.party("s2", { art: "vormerken", url: LIED(50) }).ok, false, "erst anstellen");
  a.k.party("s2", { art: "schlange" });
  for (let i = 0; i < party.DJ_LIEDER; i += 1) assert.equal(a.k.party("s2", { art: "vormerken", url: LIED(50 + i), titel: `Titel ${i}` }).ok, true);
  assert.equal(a.k.party("s2", { art: "vormerken", url: LIED(50) }).ok, false, "doppelt");
  assert.equal(a.k.party("s2", { art: "vormerken", url: LIED(60) }).ok, false, "zu viele");
  assert.equal(a.k.party("s2", { art: "vormerken", url: "https://example.com/x" }).ok, false, "kein YouTube-Link");
  a.k.party("s2", { art: "vorWeg", i: 0 });
  assert.deepEqual(a.p().schlange[0].vor.map((l) => l.id), [51, 52, 53, 54].map(LIED));
  // wer die Schlange verlässt, nimmt seine Lieder mit
  a.k.party("s2", { art: "schlange", an: false });
  a.k.party("s2", { art: "schlange" });
  assert.deepEqual(a.p().schlange[0].vor, []);
});

test("Wartet niemand, legt der DJ nach fünf Liedern einfach weiter auf", () => {
  const a = aufbau();
  annaSpielt(a, 7);
  assert.equal(a.p().dj, 1);
  assert.equal(a.p().djLieder, 7);
  a.ende();
  assert.equal(a.p().dj, 1, "auch am Ende eines Lieds bleibt sie");
});

test("Nach fünf Liedern ist der Nächste dran: sein vorgemerktes Lied beginnt, die Zählung fängt neu an", () => {
  const a = aufbau();
  annaSpielt(a, 4);
  a.k.party("s2", { art: "schlange" });
  a.k.party("s2", { art: "vormerken", url: LIED(70), titel: "Bens Erstes" });
  a.k.party("s2", { art: "vormerken", url: LIED(71), titel: "Bens Zweites" });
  a.k.party("s1", { art: "liste", url: LIED(30) }); // Annas eigene Playlist
  a.k.party("s3", { art: "wunsch", url: LIED(40) }); // Wunsch eines Gasts
  // nach dem vierten Lied passiert noch nichts: das fünfte beginnt aus Annas Playlist
  a.ende();
  assert.deepEqual([a.p().dj, a.p().video.id, a.p().djLieder], [1, LIED(30), 5]);
  // ein sechstes startet sie nicht mehr
  assert.equal(a.k.party("s1", { art: "video", url: LIED(31) }).ok, false);
  a.k.party("s1", { art: "liste", url: LIED(32) }); // anhängen darf sie noch (seit Runde 76 bleibt es in der Playlist)
  // das fünfte ist zu Ende: Ben übernimmt
  a.ende();
  assert.equal(a.p().dj, 2);
  assert.equal(a.p().djName, "Ben");
  assert.deepEqual([a.p().video.id, a.p().video.titel, a.p().djLieder], [LIED(70), "Bens Erstes", 1]);
  assert.deepEqual(a.p().wuensche.map((w) => w.id), [LIED(71), LIED(40), LIED(32)], "Bens Lieder vorn, danach alles, was schon in der Playlist stand (Runde 76: auch Annas Rest)");
  assert.deepEqual(a.p().schlange, []);
  assert.ok(a.hinweise().some((h) => /jetzt legt Ben auf/.test(h)));
  // Anna ist keine DJ mehr
  assert.equal(a.k.party("s1", { art: "video", url: LIED(33) }).ok, false);
});

test("Mit Übergang: Der Nächste übernimmt schon im Ausklang des fünften Lieds", () => {
  const a = aufbau();
  a.k.party("s1", { art: "dj" });
  a.k.party("s1", { art: "regler", blende: 8 });
  a.k.party("s1", { art: "video", url: LIED(1) });
  for (let i = 2; i <= 5; i += 1) {
    a.vor(30_000);
    a.k.party("s1", { art: "video", url: LIED(i) });
    a.vor(20_000);
    // der Übergang ist durch (im Betrieb schließt ihn ein Zeitgeber — hier steht die Uhr des Tests)
    party.wechselFaellig(a.k._rooms.get(a.code).party, a.jetzt());
  }
  a.k.party("s2", { art: "schlange" });
  a.k.party("s2", { art: "vormerken", url: LIED(70) });
  a.vor(60_000);
  const nr = a.k._rooms.get(a.code).party.video.nr;
  assert.equal(a.k.party("s3", { art: "ausklang", nr }).ok, true);
  assert.equal(a.p().dj, 2, "Ben ist schon DJ");
  assert.equal(a.p().wechsel.video.id, LIED(70), "sein Lied läuft im Übergang an");
});

test("„Weiter“ nach fünf Liedern übergibt sofort; gibt der DJ das Pult frei oder geht, rückt der Nächste nach", () => {
  const a = aufbau();
  annaSpielt(a, 5);
  a.k.party("s2", { art: "schlange" });
  a.k.party("s3", { art: "schlange" });
  a.k.party("s1", { art: "weiter" });
  assert.equal(a.p().dj, 2);
  assert.deepEqual(a.p().schlange.map((x) => x.name), ["Cy"]);
  // Ben gibt frei: Cy rückt nach, obwohl Ben erst kein Lied gespielt hat
  a.k.party("s2", { art: "dj", an: false });
  assert.equal(a.p().dj, 3);
  // Anna stellt sich wieder an; Cy geht aus dem Saal
  a.k.party("s1", { art: "schlange" });
  a.k.verlassen("s3");
  assert.equal(a.p().dj, 1, "Anna rückt nach");
  assert.deepEqual(a.p().schlange, []);
});

test("Der DJ hat fünf gespielt, es ist still, jemand stellt sich an: das Pult geht sofort über", () => {
  const a = aufbau();
  annaSpielt(a, 5);
  a.ende(); // niemand wartet: Stille, Anna bleibt
  assert.equal(a.p().video, null);
  assert.equal(a.p().dj, 1);
  assert.equal(a.k.party("s2", { art: "schlange" }).ok, true);
  assert.equal(a.p().dj, 2);
});

test("Wer geht oder die Verbindung verliert, fällt aus der Schlange bzw. wird übersprungen", () => {
  const a = aufbau();
  annaSpielt(a, 5);
  a.k.party("s2", { art: "schlange" });
  a.k.party("s3", { art: "schlange" });
  a.k.trennen("s2"); // Ben ist kurz weg: Cy ist dran
  a.ende();
  assert.equal(a.p().dj, 3);
});
