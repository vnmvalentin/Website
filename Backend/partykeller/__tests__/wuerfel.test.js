// Illusionswürfel (Runde 61, 2.12.2026): Event für den DJ am Pult (dazu Betreiber und Pass). party.wuerfel mit Start,
// Ende, Welt; schließt sich mit Flügen, Flut, Tornado, Razzia und Verstecken gegenseitig aus; im dichten Würfel sind
// Sprünge „leicht“.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const P = require("../party");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" }, { admin: true });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cleo", token: "token-3-abcdef" });
  const room = k._rooms.get(code);
  // (seit Runde 67 schließt nur ein DJ mit VIP-Pass den Würfel: Ben hat ihn, Cleo nicht)
  room.leute.find((p) => p.id === 2).vip = true;
  return { k, sent, room, vor: (ms) => { t += ms; }, jetzt: () => t };
}

test("Würfel: der DJ am Pult schließt ihn — nur mit VIP-Pass; Gäste nicht; der Stand geht an alle", () => {
  const { k, room, sent, jetzt } = aufbau();
  assert.equal(k.event("s2", { art: "wuerfel" }).ok, false, "Gast, nicht am Pult");
  room.party.dj = 3;
  assert.equal(k.event("s3", { art: "wuerfel" }).error, "Den Illusionswürfel gibt es mit dem VIP-Pass.", "DJ ohne Pass (Runde 67)");
  room.party.dj = 2;
  sent.length = 0;
  assert.equal(k.event("s2", { art: "wuerfel" }).ok, true, "DJ mit VIP-Pass");
  // random 0,5 → erste Welt der Automatik: Nummer 2
  assert.deepEqual(room.party.wuerfel, { ab: jetzt(), bis: null, welt: -1, weltAb: null, vor: null, start: 2 });
  assert.deepEqual(P.sicht(room.party, room.leute).wuerfel, room.party.wuerfel);
  assert.ok(sent.some((n) => n.ev === "pk:party" && n.data.wuerfel?.ab === jetzt()), "pk:party mit dem Würfel");
  assert.equal(k.event("s2", { art: "wuerfel" }).error, "Der Würfel ist schon zu.");
  assert.equal(k.event("s1", { art: "wuerfelAuf" }).error, "Erst wenn der Würfel ganz zu ist.", "auch der Betreiber wartet");
});

test("Würfel: öffnen frühestens nach WUERFEL_FRUEH_MS, sonst von selbst nach WUERFEL_MAX_MS; danach kurze Pause", () => {
  const { k, room, vor, jetzt } = aufbau();
  room.party.dj = 2;
  assert.equal(k.event("s2", { art: "wuerfel", welt: 1 }).ok, true);
  assert.equal(room.party.wuerfel.welt, 1);
  vor(K.WUERFEL_FRUEH_MS);
  assert.equal(k.event("s3", { art: "wuerfelAuf" }).ok, false, "Gast öffnet nicht");
  assert.equal(k.event("s2", { art: "wuerfelAuf" }).ok, true);
  assert.equal(room.party.wuerfel.bis, jetzt());
  assert.equal(k.event("s2", { art: "wuerfelAuf" }).error, "Der Würfel ist nicht zu.");
  vor(K.WUERFEL_AUF_MS + 10);
  assert.match(k.event("s2", { art: "wuerfel" }).error, /fahren noch ein/);
  vor(K.WUERFEL_PAUSE_MS);
  assert.equal(k.event("s2", { art: "wuerfel" }).ok, true);
  // von selbst: nach WUERFEL_MAX_MS ist er wieder offen, ohne dass jemand etwas tut
  vor(K.WUERFEL_MAX_MS + K.WUERFEL_AUF_MS + K.WUERFEL_PAUSE_MS + 10);
  assert.equal(room.party.wuerfel.bis, null);
  assert.equal(k.event("s2", { art: "wuerfel" }).ok, true, "der alte ist abgelaufen");
});

test("Würfel: sperrt Dach auf, Abfahrt, Achterbahn, Kippboden, Flut, Tornado und Verstecken — und umgekehrt", () => {
  const { k, room, vor } = aufbau();
  room.party.dj = 1;
  room.party.video = { id: "abc", nr: 1, pauseBei: null, ab: 0 };
  assert.equal(k.event("s1", { art: "wuerfel" }).ok, true);
  for (const art of ["abfahrt", "achterbahn", "kippen", "flut", "tornado", "razzia"]) assert.match(k.event("s1", { art }).error || "", /Würfel/, art);
  assert.match(k.party("s1", { art: "flug" }).error || "", /Würfel/);
  vor(K.WUERFEL_FRUEH_MS);
  assert.equal(k.event("s1", { art: "wuerfelAuf" }).ok, true);
  vor(K.WUERFEL_AUF_MS + K.WUERFEL_PAUSE_MS + 10);
  // umgekehrt: solange die Tanzfläche kippt, schließt sich der Würfel nicht
  assert.equal(k.event("s1", { art: "kippen" }).ok, true);
  assert.match(k.event("s1", { art: "wuerfel" }).error, /Tanzfläche/);
  vor(K.KIPP_MS + 10);
  assert.equal(k.event("s1", { art: "flut" }).ok, true);
  assert.match(k.event("s1", { art: "wuerfel" }).error, /Wasser/);
});

test("Würfel: Welt wählen — merkt die gezeigte zum Überblenden; Automatik läuft ohne Sprung weiter", () => {
  const { k, room, vor, jetzt } = aufbau();
  room.party.dj = 2;
  assert.equal(k.event("s2", { art: "wuerfelWelt", welt: 3 }).error, "Der Würfel ist nicht zu.");
  k.event("s2", { art: "wuerfel" }); // Automatik ab Welt 2
  vor(K.WUERFEL_ZU_MS + K.WUERFEL_WECHSEL_MS + 1000); // jetzt zeigt die Automatik Welt 3
  assert.equal(k.event("s2", { art: "wuerfelWelt", welt: 0 }).ok, true);
  assert.deepEqual([room.party.wuerfel.welt, room.party.wuerfel.vor, room.party.wuerfel.weltAb], [0, 3, jetzt()]);
  assert.equal(k.event("s2", { art: "wuerfelWelt", welt: 0 }).still, true, "dieselbe noch einmal");
  assert.match(k.event("s2", { art: "wuerfelWelt", welt: 4 }).error, /wechselt gerade/);
  vor(3000);
  assert.equal(k.event("s2", { art: "wuerfelWelt", welt: 99 }).ok, true, "Unbekanntes = Automatik");
  const w = room.party.wuerfel;
  assert.deepEqual([w.welt, w.vor], [-1, 0]);
  // die Automatik zeigt jetzt weiter Welt 0 (kein Sprung) und danach die nächste
  const abschnitt = Math.floor((jetzt() - w.ab - K.WUERFEL_ZU_MS) / K.WUERFEL_WECHSEL_MS);
  assert.equal((w.start + abschnitt) % K.WUERFEL_WELTEN, 0);
});

test("Würfel: Sprünge sind nur im dichten Würfel und nur für die drinnen leicht", () => {
  const { k, room, sent, vor } = aufbau();
  room.party.dj = 1;
  const [, ben, cleo] = room.leute;
  ben.ort = { x: 0, z: -2, r: 0, e: 0 };
  cleo.ort = { x: 12, z: 6, r: 0, e: 0 };
  const leicht = (s) => {
    sent.length = 0;
    k.sprung(s, { leicht: true });
    vor(400);
    return sent.find((n) => n.ev === "pk:sprung")?.data.leicht;
  };
  assert.equal(leicht("s2"), false, "ohne Würfel");
  k.event("s1", { art: "wuerfel" });
  vor(K.WUERFEL_ZU_MS - 1000);
  assert.equal(leicht("s2"), false, "er schließt sich noch");
  vor(1500);
  assert.equal(leicht("s2"), true, "drin");
  assert.equal(leicht("s3"), false, "draußen");
  assert.ok(ben.ort.x > K.WUERFEL.x0 && ben.ort.z < K.WUERFEL.z1);
});

test("Würfel: ein Einsatz (hier das Geheimnis mit der Feuerwehr) öffnet ihn sofort", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const { k, room, jetzt, vor } = aufbau();
    room.party.dj = 1;
    k.event("s1", { art: "wuerfel" });
    vor(20000);
    k.ort("s1", { x: -22.4, z: 11.2, r: 0 });
    assert.equal(k.nehmen("s1", { ding: 8 }).ok, true);
    k.ort("s1", { x: -17.6, z: -0.4, r: -Math.PI / 2 });
    vor(3000);
    k.ding("s1");
    assert.equal(room.party.wuerfel.bis, null, "es brennt erst");
    mock.timers.tick(K.FEUER_VOR_MS + 10);
    assert.equal(room.party.wuerfel.bis, jetzt());
  } finally {
    mock.timers.reset();
  }
});

test("Würfel: der Server lässt niemanden durch die dichte Wand — drinnen bleibt drin, draußen bleibt draußen", () => {
  const { k, room, vor } = aufbau();
  room.party.dj = 1;
  const [, ben, cleo] = room.leute;
  k.ort("s2", { x: 0, z: -2, r: 0 });
  k.ort("s3", { x: 9.5, z: 0, r: 0 });
  k.event("s1", { art: "wuerfel" });
  // solange die Wände fahren, läuft man frei hinein und hinaus
  vor(3000);
  k.ort("s3", { x: 6.8, z: 0, r: 0 });
  assert.equal(cleo.ort.x, 6.8);
  k.ort("s3", { x: 9.5, z: 0, r: 0 });
  vor(K.WUERFEL_ZU_MS);
  // die erste Meldung nach dem Schließen legt die Seite fest, danach hält die Wand
  k.ort("s2", { x: 0.3, z: -2, r: 0 });
  k.ort("s3", { x: 9.2, z: 0, r: 0 });
  k.ort("s2", { x: 1.2, z: -2, r: 0 });
  for (let x = 2; x <= 9; x += 0.7) k.ort("s2", { x, z: -2, r: 0 });
  assert.equal(ben.ort.x, K.WUERFEL.x1 - 0.5, "Ben läuft gegen die Wand");
  for (let x = 9; x >= 6; x -= 0.6) k.ort("s3", { x, z: 0, r: 0 }); // (kleine Schritte: mehr als 2,5 m auf einmal wäre ein Versetzen)
  assert.equal(cleo.ort.x, K.WUERFEL.x1 + 0.5, "Cleo kommt nicht hinein");
  // versetzt (mehr als 2,5 m auf einmal): gilt als neue Seite — so kommt ein neuer DJ ans Pult
  k.ort("s3", { x: 3.5, z: -11.5, r: 0 });
  assert.deepEqual([cleo.ort.x, cleo.ort.z], [3.5, -11.5]);
  k.ort("s3", { x: 3.5, z: -13.2, r: 0 });
  assert.ok(cleo.ort.z >= K.WUERFEL.z0 + 0.5, "und ist jetzt drinnen gefangen");
  // nach dem Öffnen ist die Wand weg
  vor(K.WUERFEL_FRUEH_MS);
  k.event("s1", { art: "wuerfelAuf" });
  for (let x = ben.ort.x; x <= 9.5; x += 0.6) k.ort("s2", { x, z: -2, r: 0 });
  assert.ok(ben.ort.x > K.WUERFEL.x1);
});
