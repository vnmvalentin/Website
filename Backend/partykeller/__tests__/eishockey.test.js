// node --test partykeller/__tests__/*.test.js — Runde 60: Eishockey auf der Eisfläche der Eisbar.
// Seite und Server rechnen den Puck gleich; Regeln (Schlag prüfen, Tor, Sieg, Neustart); Ablauf über die Sockets.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const E = require("../eishockey");
const { createKeller } = require("../keller");

const SEITE = path.join(__dirname, "../../../Frontend/src/pages/Partykeller");
const laden = (datei) => import(pathToFileURL(path.join(SEITE, datei)).href);

function zufall(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test("Rechnung: Seite und Server gleich (Maße, jeder Teilschritt, Verlauf, Anlaufen)", async () => {
  const F = await laden("eishockey.js");
  for (const k of ["EIS", "PUCK", "TOR", "TOR_X", "MITTE", "DT", "MAX_SCHRITTE", "SIEG", "NEU_MS", "SCHLAG_PAUSE_MS", "SCHUSS", "STOSS", "TEAMS"]) assert.deepEqual(F[k], E[k], k);
  const r = zufall(60);
  let tore = 0;
  for (let n = 0; n < 80; n += 1) {
    const st = { x: E.EIS.x0 + 1.2 + r() * (E.EIS.x1 - E.EIS.x0 - 2.4), z: E.EIS.z0 + 0.3 + r() * (E.EIS.z1 - E.EIS.z0 - 0.6), vx: (r() * 2 - 1) * 12, vz: (r() * 2 - 1) * 8, ab: 1000 };
    const a = E.verlauf(st);
    assert.deepEqual(F.verlauf(st), a, `Verlauf ${n}`);
    assert.ok(a.ms < 30000, "kommt zur Ruhe");
    assert.ok(a.x >= E.EIS.x0 && a.x <= E.EIS.x1 && a.z >= E.EIS.z0 && a.z <= E.EIS.z1, "bleibt auf dem Eis");
    if (a.tor) tore += 1;
    assert.deepEqual(F.bei(st, 1000 + 700), E.bei(st, 1000 + 700));
  }
  assert.ok(tore > 3 && tore < 60, `manche Schüsse gehen ins Tor, nicht alle (${tore})`);
  const p = { x: 36, z: 1, vx: 9, vz: 3.3 };
  const q = { ...p };
  for (let i = 0; i < 1500; i += 1) {
    assert.deepEqual(F.schritt(q), E.schritt(p));
    assert.deepEqual(q, p, `Schritt ${i}`);
  }
  const ich = { x: 35, z: 1, vx: 4, vz: 0.5 };
  const puck = { x: 35.5, z: 1.1, vx: 0, vz: 0 };
  assert.deepEqual(F.anlaufen(ich, puck), E.anlaufen(ich, puck));
});

test("Puck: gerader Schuss aufs Tor zählt, am Tor vorbei prallt er ab, von der Seite ans Netz kein Tor; Eis bremst", () => {
  const mitte = { x: E.TOR_X, z: E.MITTE.z, ab: 0 };
  const insTor1 = E.verlauf({ ...mitte, vx: 0, vz: 10 });
  assert.deepEqual(insTor1.tor && insTor1.tor.seite, 1);
  assert.equal(E.verlauf({ ...mitte, vx: 0, vz: -10 }).tor.seite, 0);
  // neben dem Tor an die Bande: kein Tor
  assert.equal(E.verlauf({ x: E.EIS.x0 + 0.6, z: E.MITTE.z, vx: 0, vz: 10, ab: 0 }).tor, null);
  // von der Seite gegen das Netz (parallel zur Torlinie, hinter der Öffnung): kein Tor
  assert.equal(E.verlauf({ x: E.EIS.x0 + 0.5, z: E.EIS.z1 - 0.4, vx: 9, vz: 0, ab: 0 }).tor, null);
  // ein leichter Stoß bleibt nach ein paar Metern liegen
  const sanft = E.verlauf({ ...mitte, vx: 2, vz: 0, ab: 0 });
  assert.equal(sanft.tor, null);
  assert.ok(sanft.x - E.TOR_X > 1 && sanft.x - E.TOR_X < 2.2, `rutscht ${sanft.x - E.TOR_X} m`);
  // bei(): vor dem Stand nichts, später weiter
  const st = { ...mitte, vx: 0, vz: 4, ab: 5000 };
  assert.equal(E.bei(st, 4000).z, st.z);
  assert.ok(E.bei(st, 5500).z > st.z + 1.5);
});

test("Anlaufen: nur wer auf den Puck zuläuft, stößt ihn — in Laufrichtung, schneller als man selbst", () => {
  const puck = { x: 36, z: 1, vx: 0, vz: 0 };
  assert.equal(E.anlaufen({ x: 34, z: 1, vx: 5, vz: 0 }, puck), null, "zu weit weg");
  assert.equal(E.anlaufen({ x: 35.6, z: 1, vx: -3, vz: 0 }, puck), null, "läuft weg");
  assert.equal(E.anlaufen({ x: 35.6, z: 1, vx: 0, vz: 0 }, puck), null, "steht");
  const s = E.anlaufen({ x: 35.6, z: 1, vx: 5, vz: 0 }, puck);
  assert.ok(s && s.vx > 5 && Math.abs(s.vz) < 0.01);
  // ein Puck, der auf einen Stehenden zurutscht, prallt ab
  const ab = E.anlaufen({ x: 35.6, z: 1, vx: 0, vz: 0 }, { ...puck, vx: -4 });
  assert.ok(ab && ab.vx > 0);
});

test("Regeln: Schlag nur vom Eis und nah am Puck; Tor zählt für die anderen; fünf gewinnen; danach 0:0", () => {
  const st = E.neu(0);
  const wer = { id: 3, name: "Anna", ort: { x: E.TOR_X, z: E.MITTE.z - 0.5, e: 0 } };
  assert.equal(E.schlag(st, { ...wer, ort: { x: 25, z: 0, e: 0 } }, { x: st.x, z: st.z, vx: 5, vz: 0 }, 1000).ok, false, "steht an der Bar");
  assert.equal(E.schlag(st, wer, { x: st.x + 5, z: st.z, vx: 5, vz: 0 }, 1000).ok, false, "der Puck liegt woanders");
  assert.equal(E.schlag(st, wer, { x: st.x, z: st.z, vx: NaN, vz: 0 }, 1000).ok, false);
  assert.equal(E.schlag(st, wer, { x: st.x, z: st.z, vx: 0, vz: 40 }, 1000).ok, true);
  assert.ok(Math.abs(Math.hypot(st.vx, st.vz) - E.PUCK.max) < 1e-9, "Tempo gedeckelt");
  assert.equal(st.nr, 2);
  assert.equal(E.schlag(st, wer, { x: st.x, z: st.z, vx: 5, vz: 0 }, 1050).ok, false, "zu schnell hintereinander");
  const lauf = E.verlauf(st);
  assert.equal(lauf.tor.seite, 1);
  assert.equal(E.tor(st, 1, 2000), false);
  assert.deepEqual(st.tore, [1, 0], "Tor im blauen Tor = Punkt für Rot");
  assert.equal(st.schuetze, "Anna");
  assert.deepEqual([st.x, st.z, st.vx, st.vz], [E.MITTE.x, E.MITTE.z, 0, 0]);
  for (let i = 0; i < 3; i += 1) E.tor(st, 1, 3000);
  assert.equal(E.tor(st, 1, 4000), true);
  assert.equal(st.sieger, 0);
  assert.equal(E.schlag(st, wer, { x: st.x, z: st.z, vx: 5, vz: 0 }, 5000).ok, false, "nach dem Sieg ruht das Spiel");
  E.zurueck(st, 13000);
  assert.deepEqual(st.tore, [0, 0]);
  assert.equal(st.sieger, null);
  assert.equal(E.schlag(st, wer, { x: st.x, z: st.z, vx: 5, vz: 0 }, 13500).ok, true);
});

test("Ablauf über den Keller: Schlag geht an alle, das Tor kommt zur vorausgerechneten Zeit, der Saalstand trägt den Stand", async () => {
  const gesendet = [];
  let zeit = 100000;
  const k = createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => zeit, random: () => 0.5 });
  const r = k.erstellen("s1", { name: "Anna", token: "tok-anna-eis" }, {});
  assert.equal(r.ok, true);
  assert.equal(k.beitreten("s2", { code: r.code, name: "Ben", token: "tok-ben-eis" }, {}).ok, true);
  assert.equal(k.eishockey("s1", { x: E.MITTE.x, z: E.MITTE.z, vx: 0, vz: 12 }).ok, false, "vom Eingang aus nicht");
  k.ort("s1", { x: E.TOR_X, z: E.MITTE.z - 0.5, r: 0, e: 0 });
  gesendet.length = 0;
  zeit += 500;
  const a = k.eishockey("s1", { x: E.MITTE.x, z: E.MITTE.z, vx: 0, vz: 12 });
  assert.equal(a.ok, true);
  const st = gesendet.filter((g) => g.ev === "pk:eishockey");
  assert.deepEqual(st.map((g) => g.id).sort(), ["s1", "s2"]);
  assert.equal(st[0].d.stand.vz, 12);
  assert.deepEqual(st[0].d.stand.tore, [0, 0]);
  const lauf = E.verlauf(st[0].d.stand);
  assert.ok(lauf.tor && lauf.tor.seite === 1 && lauf.tor.ms < 1500);
  gesendet.length = 0;
  await new Promise((f) => setTimeout(f, lauf.tor.ms + 120));
  const tor = gesendet.filter((g) => g.ev === "pk:eishockey");
  assert.equal(tor.length, 2, "Tor an beide");
  assert.deepEqual(tor[0].d.stand.tore, [1, 0]);
  assert.equal(tor[0].d.stand.schuetze, "Anna");
  // der Saalstand (wer später kommt) trägt den Stand
  const raum = [...k._rooms.values()][0];
  assert.deepEqual(raum.eishockey.tore, [1, 0]);
});
