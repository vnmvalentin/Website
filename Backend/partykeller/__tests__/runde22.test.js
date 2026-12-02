// Runde 22 (25.11.2026): Geld zuwerfen an der Stange, Sprechblasen, Gesten zu zweit, Armdrücken am Tresen.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const A = require("../armdruecken");
const L = require("../lallen");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let wert = 0.99; // 0,99: der Zufall verwäscht nichts
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: () => wert });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const wer = (name) => letzte("s1").leute.find((p) => p.name === name);
  return { k, sent, letzte, wer, code, vor: (ms) => { t += ms; }, jetzt: () => t, zufall: (w) => { wert = w; } };
}

test("Geld zuwerfen: nur wenn jemand an der Stange tanzt, aus der Nähe, nicht im Dauerfeuer; die Scheine bleiben, bis er herunterkommt", () => {
  const { k, letzte, vor } = aufbau();
  k.ort("s2", { x: K.STANGE.x - 2, z: K.STANGE.z + 2, r: 0 });
  assert.equal(k.geld("s2", { nr: 1 }).ok, false, "an der Stange tanzt niemand");
  k.ort("s1", { x: K.STANGE.x - 2, z: K.STANGE.z, r: 0 });
  assert.equal(k.stange("s1", { an: true, nr: 1 }).ok, true);
  assert.equal(k.geld("s1", { nr: 1 }).ok, false, "sich selbst wirft man nichts zu");
  assert.equal(k.geld("s3", { nr: 1 }).ok, false, "vom Eingang aus zu weit");
  assert.equal(k.geld("s2", { nr: 2 }).ok, false, "an der anderen Stange ist niemand");
  assert.equal(k.geld("s2", { nr: 1 }).ok, true);
  assert.deepEqual(letzte("s3", "pk:geld"), { von: 2, nr: 1, zahl: 1 });
  assert.equal(k.geld("s2", { nr: 1 }).still, true, "nicht im Dauerfeuer");
  for (let i = 0; i < K.GELD_MAX + 5; i += 1) {
    vor(K.GELD_MS + 5);
    k.geld("s2", { nr: 1 });
  }
  assert.equal(letzte("s3", "pk:geld").zahl, K.GELD_MAX, "mehr liegt nicht da");
  k.profil("s3", {});
  assert.deepEqual(letzte("s3").geld, [K.GELD_MAX, 0], "wer später kommt, sieht sie liegen");
  k.stange("s1", { an: false });
  assert.deepEqual(letzte("s3").geld, [0, 0], "herunter: die Scheine sind weg");
});

test("Sprechblase: gesäubert, begrenzt, nicht im Dauerfeuer; nüchtern unverändert, betrunken verwaschen", () => {
  const { k, letzte, vor, zufall } = aufbau();
  assert.equal(k.sagen("s1", { text: "   " }).ok, false);
  assert.equal(k.sagen("s1", { text: 42 }).ok, false);
  assert.equal(k.sagen("s1", { text: "  Hallo\n\tzusammen  " }).ok, true);
  assert.equal(letzte("s2", "pk:sagt").text, "Hallo zusammen");
  assert.equal(letzte("s1", "pk:sagt").id, 1, "man liest die eigene Blase auch");
  assert.equal(k.sagen("s1", { text: "gleich noch eins" }).ok, false, "ein Satz nach dem anderen");
  vor(K.SAG_MS + 10);
  k.sagen("s1", { text: "x".repeat(300) });
  assert.equal(letzte("s2", "pk:sagt").text.length, L.TEXT_MAX);
  assert.ok(letzte("s2", "pk:sagt").ms <= 9000);
  // betrunken: der Server verwäscht — alle bekommen denselben Text
  k._rooms.values().next().value.leute[0].rausch = { stufe: 5, seit: 1e15 };
  zufall(0.01);
  vor(K.SAG_MS + 10);
  k.sagen("s1", { text: "ich liebe dich" });
  const raus = letzte("s2", "pk:sagt").text;
  assert.notEqual(raus, "ich liebe dich");
  assert.equal(raus, letzte("s3", "pk:sagt").text);
  assert.ok(raus.length <= L.AUS_MAX);
});

test("Lallen: nüchtern nichts, je Stufe mehr; nie länger als erlaubt; Unsichtbares fliegt raus", () => {
  let saat = 7;
  const zufall = () => ((saat = (saat * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  assert.equal(L.lallen("Prost zusammen", 1, zufall), "Prost zusammen");
  const satz = "Das ist so ein schöner Abend mit euch allen hier im Keller";
  const anders = (stufe) => Array.from({ length: 40 }, () => L.lallen(satz, stufe, zufall)).filter((x) => x !== satz).length;
  assert.ok(anders(2) > 10 && anders(5) >= anders(2), "betrunkener = öfter verwaschen");
  assert.ok(L.lallen("a".repeat(80), 6, () => 0).length <= L.AUS_MAX);
  assert.equal(L.sauberText("a​b‮c\u0007d"), "a b c d");
  assert.equal(L.sauberText(null), "");
});

test("Gesten zu zweit: erst fragen, der andere macht mit; nur nah und im Stehen; Küsschen lässt einen Fleck, das Waschbecken nimmt ihn", () => {
  const { k, letzte, wer, vor } = aufbau();
  k.ort("s1", { x: 0, z: 0, r: 0 });
  k.ort("s2", { x: 1.5, z: 0, r: 0 });
  k.ort("s3", { x: 12, z: 0, r: 0 });
  assert.equal(k.zuzweit("s1", { art: "kuss", person: 3 }).ok, false, "zu weit weg");
  assert.equal(k.zuzweit("s1", { art: "kuss", person: 1 }).ok, false, "nicht mit sich selbst");
  assert.equal(k.zuzweit("s1", { art: "tritt", person: 2 }).ok, false);
  assert.equal(k.zuzweit("s2", { ja: true, person: 1 }).ok, false, "ohne Frage kein Ja");
  assert.equal(k.zuzweit("s1", { art: "kuss", person: 2 }).fragt, true);
  assert.deepEqual(letzte("s2", "pk:frage"), { von: 1, art: "kuss", ms: K.ZWEI_FRAGE_MS });
  assert.equal(letzte("s3", "pk:frage"), undefined, "die Frage sieht nur der Gefragte");
  assert.equal(letzte("s3", "pk:zuzweit"), undefined, "noch ist nichts geschehen");
  assert.equal(k.zuzweit("s3", { ja: true, person: 1 }).ok, false, "ein Dritter kann nicht annehmen");
  assert.equal(k.zuzweit("s2", { ja: true, person: 1 }).ok, true);
  assert.deepEqual([letzte("s3", "pk:zuzweit").a, letzte("s3", "pk:zuzweit").b, letzte("s3", "pk:zuzweit").art, letzte("s3", "pk:zuzweit").kuss], [1, 2, "kuss", 1]);
  assert.equal(k.zuzweit("s2", { ja: true, person: 1 }).ok, false, "eine Frage, ein Ja");
  k.profil("s3", {});
  assert.deepEqual([wer("Anna").kuss, wer("Ben").kuss], [0, 1], "der Fleck sitzt beim Geküssten");
  // die Frage verfällt
  vor(K.ZWEI_MS + 10);
  k.zuzweit("s1", { art: "five", person: 2 });
  vor(K.ZWEI_FRAGE_MS + 10);
  assert.equal(k.zuzweit("s2", { ja: true, person: 1 }).ok, false, "zu spät");
  // wer sitzt, hat keine Hand frei
  k.ort("s2", { x: K.SITZE[0].x, z: K.SITZE[0].z + 1, r: 0 });
  k.ort("s1", { x: K.SITZE[0].x, z: K.SITZE[0].z + 2, r: 0 });
  assert.equal(k.sitzen("s2", { platz: 0 }).ok, true);
  assert.equal(k.zuzweit("s1", { art: "umarmen", person: 2 }).ok, false);
  // Waschbecken
  k.aufstehen("s2");
  k.ort("s2", { x: (K.KLO.x0 + K.KLO.x1) / 2, z: (K.KLO.z0 + K.KLO.z1) / 2, r: 0 });
  assert.equal(k.waschen("s2").ok, true);
  k.profil("s3", {});
  assert.equal(wer("Ben").kuss, 0);
});

test("Armdrücken, Regeln: erst zu zweit, erst nach dem Herunterzählen, nur im Wechsel der Tasten; Vorsprung ZIEL gewinnt, dann Revanche", () => {
  const st = A.neu();
  assert.equal(A.setze(st, 0, 1, 1000), true);
  assert.equal(st.phase, "warten");
  assert.equal(A.setze(st, 0, 2, 1000), false, "besetzt");
  assert.equal(A.setze(st, 1, 2, 1000), true);
  assert.deepEqual([st.phase, st.losAb], ["zaehlen", 1000 + A.ZAEHL_MS]);
  assert.equal(A.druck(st, 1, 0, 1500), null, "noch nicht los");
  let t = 1000 + A.ZAEHL_MS;
  assert.deepEqual(A.druck(st, 1, 0, t), { sieg: null });
  assert.equal(A.druck(st, 1, 0, t + 200), null, "dieselbe Taste zählt nicht");
  assert.equal(A.druck(st, 1, 1, t + 10), null, "zu schnell");
  assert.equal(A.druck(st, 9, 1, t + 200), null, "wer nicht dran ist, drückt nicht");
  assert.deepEqual(A.druck(st, 2, 1, t + 200), { sieg: null });
  assert.equal(st.stand, 0, "einer hin, einer zurück");
  let r = null;
  for (let i = 0; i < A.ZIEL; i += 1) {
    t += A.DRUCK_MS + 5;
    r = A.druck(st, 1, i % 2 ? 0 : 1, t);
  }
  assert.deepEqual([r.sieg, st.phase, A.sicht(st).sg], [0, "ende", 0]);
  assert.equal(A.druck(st, 2, 0, t + 100), null, "vorbei");
  assert.equal(A.frisch(st, t + A.ENDE_MS + 1), true);
  assert.deepEqual([st.phase, st.stand, st.sieger], ["zaehlen", 0, null], "Revanche");
  assert.equal(A.verlasse(st, 2, t), true);
  assert.equal(st.phase, "warten");
  assert.equal(A.verlasse(st, 2, t), false);
});

test("Armdrücken im Saal: nur aus der Nähe; wer drückt, steht fest; der Verlierer trinkt einen Kurzen; wer geht, steht daneben", () => {
  const { k, letzte, wer, vor } = aufbau();
  assert.equal(k.arm("s1", { art: "an", seite: 0 }).ok, false, "vom Eingang aus zu weit");
  k.ort("s1", { x: K.ARM.x - 1, z: K.ARM.z, r: 0 });
  k.ort("s2", { x: K.ARM.x - 1, z: K.ARM.z + 1, r: 0 });
  k.ort("s3", { x: K.ARM.x - 2, z: K.ARM.z, r: 0 });
  assert.equal(k.arm("s1", { art: "an", seite: 0 }).ok, true);
  assert.equal(k.arm("s3", { art: "an", seite: 0 }).ok, false, "besetzt");
  assert.equal(k.arm("s3", { art: "druck", taste: 0 }).ok, false, "nur wer dran ist");
  assert.equal(k.arm("s2", { art: "an", seite: 1 }).ok, true);
  assert.deepEqual([wer("Anna").arm, wer("Ben").arm, wer("Anna").ort.z, wer("Ben").ort.z], [0, 1, K.ARM.z - K.ARM.ab, K.ARM.z + K.ARM.ab]);
  assert.equal(letzte("s3", "pk:arm").ph, "zaehlen");
  k.ort("s1", { x: 0, z: 0, r: 0 });
  k.profil("s3", {});
  assert.equal(wer("Anna").ort.x, K.ARM.x, "wer drückt, läuft nicht weg");
  assert.equal(k.arm("s1", { art: "druck", taste: 0 }).still, true, "noch wird gezählt");
  vor(A.ZAEHL_MS);
  for (let i = 0; i < A.ZIEL; i += 1) {
    vor(A.DRUCK_MS + 5);
    assert.equal(k.arm("s2", { art: "druck", taste: i % 2 }).ok, true);
  }
  assert.deepEqual([letzte("s3", "pk:arm").ph, letzte("s3", "pk:arm").sg, letzte("s3", "pk:arm").sieg], ["ende", 1, 1]);
  const r = letzte("s3", "pk:rausch");
  assert.deepEqual([r.id, r.stufe], [1, K.GETRAENKE.kurzer.staerke], "Anna hat verloren und trinkt");
  // gehen: daneben, und der andere wartet wieder
  assert.equal(k.arm("s1", { art: "ab" }).ok, true);
  assert.deepEqual([wer("Anna").arm, letzte("s3", "pk:arm").ph, letzte("s3", "pk:arm").sp], [null, "warten", [null, 2]]);
  assert.ok(wer("Anna").ort.x < K.ARM.x - 1);
  // wer sich setzt oder den Saal verlässt, gibt den Platz frei
  k.verlassen("s2");
  assert.equal(letzte("s3", "pk:arm").ph, "leer");
});
