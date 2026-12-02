// Sprachchat (25.11.2026): Mikrofon an/aus, Zugangsdaten für den eigenen Vermittler, Weiterreichen der Verabredung.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const K = require("../keller");
const { baueSprachZugang, GILT_S } = require("../sprachZugang");

function aufbau(env = { PK_TURN_HOST: "turn.beispiel.de", PK_TURN_SECRET: "geheim" }) {
  let t = 1_700_000_000_000;
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => 0.5, sprachZugang: baueSprachZugang(env) });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  return { k, sent, letzte, code, vor: (ms) => { t += ms; }, jetzt: () => t };
}

test("Zugangsdaten: nur über den eigenen Vermittler, kurzlebig, mit dem Geheimnis unterschrieben", () => {
  const z = baueSprachZugang({ PK_TURN_HOST: "turn.beispiel.de", PK_TURN_SECRET: "geheim" })("ABCDE-3", 1_700_000_000_000);
  assert.equal(z.nurRelay, true, "der Browser darf nicht direkt verbinden — sonst sähen die Leute einander die IP");
  const s = z.iceServers[0];
  assert.ok(s.urls.every((u) => u.includes("turn.beispiel.de")) && s.urls.some((u) => u.startsWith("turns:")));
  assert.equal(s.username, `${1_700_000_000 + GILT_S}:ABCDE-3`);
  assert.equal(s.credential, crypto.createHmac("sha1", "geheim").update(s.username).digest("base64"));
  // ohne Vermittler gibt es keinen Sprachchat — auch nicht „dann eben direkt“
  assert.equal(baueSprachZugang({})("x", 1), null);
  assert.equal(baueSprachZugang({ PK_TURN_HOST: "turn.beispiel.de" })("x", 1), null, "ohne Geheimnis nicht");
  // nur zum Entwickeln am eigenen Rechner
  assert.deepEqual(baueSprachZugang({ PK_SPRACH_DIREKT: "1" })("x", 1), { iceServers: [], nurRelay: false });
});

test("Mikrofon: an gibt die Zugangsdaten und sagt es allen; aus ebenso; wer die Verbindung verliert, ist stumm", () => {
  const { k, letzte } = aufbau();
  const r = k.sprach("s1", { an: true });
  assert.equal(r.ok, true);
  assert.equal(r.zugang.nurRelay, true);
  assert.deepEqual(letzte("s2", "pk:sprachAn"), { id: 1, an: true, hoert: false });
  k.profil("s3", {});
  assert.equal(letzte("s3").leute[0].sprach, true, "wer später kommt, sieht es im Saalstand");
  assert.equal(k.sprach("s1", { an: false }).zugang, undefined);
  assert.deepEqual(letzte("s2", "pk:sprachAn"), { id: 1, an: false, hoert: false });
  k.sprach("s1", { an: true });
  k.trennen("s1");
  assert.equal(letzte("s2").leute[0].sprach, false);
  // Server ohne Vermittler
  const ohne = aufbau({});
  assert.equal(ohne.k.sprach("s1", { an: true }).ok, false);
});

test("Verabredung: nur zwischen zweien mit Mikrofon, nur Angebot/Antwort/Wege, nicht beliebig groß, nicht an sich selbst", () => {
  const { k, sent, letzte } = aufbau();
  const angebot = { sdp: { type: "offer", sdp: "v=0…" } };
  assert.equal(k.signal("s1", { an: 2, daten: angebot }).ok, false, "ohne Mikrofon nicht");
  k.sprach("s1", { an: true });
  assert.equal(k.signal("s1", { an: 2, daten: angebot }).ok, false, "der andere hat keins an");
  k.sprach("s2", { an: true });
  assert.equal(k.signal("s1", { an: 2, daten: angebot }).ok, true);
  assert.deepEqual(letzte("s2", "pk:signal"), { von: 1, daten: angebot });
  assert.equal(sent.filter((m) => m.ev === "pk:signal" && m.id === "s3").length, 0, "ein Dritter bekommt nichts");
  assert.equal(k.signal("s2", { an: 1, daten: { ice: { candidate: "candidate:1 1 udp …", sdpMid: "0", sdpMLineIndex: 0 } } }).ok, true);
  assert.equal(letzte("s1", "pk:signal").von, 2);
  // Unsinn
  assert.equal(k.signal("s1", { an: 1, daten: angebot }).ok, false, "nicht an sich selbst");
  assert.equal(k.signal("s1", { an: 99, daten: angebot }).ok, false);
  assert.equal(k.signal("s1", { an: 2, daten: { fremd: 1 } }).ok, false);
  assert.equal(k.signal("s1", { an: 2, daten: { sdp: { type: "rollback", sdp: "x" } } }).ok, false);
  assert.equal(k.signal("s1", { an: 2, daten: { sdp: { type: "offer", sdp: "x".repeat(30000) } } }).ok, false, "zu groß");
  // fremde Felder werden nicht weitergereicht
  k.signal("s1", { an: 2, daten: { ...angebot, boese: "<script>" } });
  assert.deepEqual(Object.keys(letzte("s2", "pk:signal").daten), ["sdp"]);
});
