// Partykeller als eigenes Spiel: Saal öffnen, dazukommen, laufen, Gesten, DJ-Pult, Hinauswerfen, Aufräumen.
// Ausführen: npm test -- partykeller (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createKeller, rauschJetzt, MAX_LEUTE, SAAL, DJ_ZONE, BAR_ZONE, STAB_MAX, RAUSCH_MAX, RAUSCH_MS, TRINK_MS, GNADE_MS, LEER_NACH_MS } = require("../keller");
const party = require("../party");
const aussen = require("../aussen");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let saat = 7;
  const zufall = () => {
    saat = (saat * 1664525 + 1013904223) >>> 0; // wechselnde Werte: mit einem einzigen bekäme jeder Saal denselben Code
    return saat / 2 ** 32;
  };
  const k = createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef", skin: { c: 3, h: 99, f: 2 } });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  return { k, sent, letzte, code, vor: (ms) => { t += ms; } };
}

test("Saal öffnen und dazukommen: alle sehen alle, der Erste ist Gastgeber, Aussehen wird geprüft", () => {
  const { k, letzte, code } = aufbau();
  assert.match(code, /^[A-Z2-9]{5}$/);
  const a = letzte("s1");
  assert.deepEqual(a.leute.map((p) => p.name), ["Anna", "Ben"]);
  assert.equal(a.host, true);
  assert.equal(letzte("s2").host, false);
  assert.equal(letzte("s2").hostId, a.du);
  assert.deepEqual(a.leute[0].skin, { c: 3, h: 0, f: 2, m: 0, o: 0, a: 0 }, "Unsinn im Aussehen wird 0");
  assert.equal(a.max, MAX_LEUTE);
  assert.equal(a.party.dj, null);
  // seit Runde 23 kommt man draußen auf dem Gehweg vor der Tür an (hinter der Vorderwand bei z = SAAL.z)
  assert.ok(a.leute[0].ort.z > SAAL.z && a.leute[0].ort.z < SAAL.z + 6 && a.leute[0].ort.x !== a.leute[1].ort.x, "vor der Tür nebeneinander");
  assert.equal(k.beitreten("s3", { code: "NIXDA", name: "Cy", token: "token-3-abcdef" }).fehlt, true);
  assert.equal(k.erstellen("s4", { name: "Dan", token: "kurz" }).ok, false);
});

test("Voll: mehr als MAX_LEUTE kommen nicht hinein; wer wiederkommt, schon", () => {
  const { k, code } = aufbau();
  for (let i = 3; i <= MAX_LEUTE; i += 1) assert.equal(k.beitreten(`s${i}`, { code, name: `P${i}`, token: `token-${i}-abcdef` }).ok, true);
  const zuviel = k.beitreten("sx", { code, name: "Zu spät", token: "token-x-abcdef" });
  assert.equal(zuviel.ok, false);
  assert.equal(zuviel.voll, true);
  k.trennen("s2");
  assert.equal(k.beitreten("s2neu", { code, name: "Ben", token: "token-2-abcdef" }).ok, true, "eigener Platz bleibt");
});

test("Laufen: die Position geht an die anderen, nicht an einen selbst, und bleibt im Saal", () => {
  const { k, sent, letzte } = aufbau();
  sent.length = 0;
  assert.equal(k.ort("s1", { x: 999, z: -999, r: 7, n: -5 }).ok, true);
  assert.equal(sent.filter((m) => m.ev === "pk:ort" && m.id === "s1").length, 0);
  const o = letzte("s2", "pk:ort");
  // (seit Runde 59 liegt hinten rechts der Anbau: die nächste begehbare Ecke ist die des Billardzimmers; vorher [SAAL.x, −SAAL.z])
  // (seit Runde 60 liegt dahinter die Festwiese: die nächste begehbare Ecke ist die hintere rechte Ecke ihres Platzes)
  const wiese = aussen.FLAECHEN.find((f) => f.name === "festwiese");
  assert.deepEqual([o.x, o.z, o.n], [wiese.x1, wiese.z0, -1.2]);
  assert.ok(o.r >= 0 && o.r < Math.PI * 2);
  assert.equal(k.ort("s1", { x: "a", z: 0, r: 0 }).ok, false);
});

test("Tänze aus dem Rad: gehen an die anderen, nicht im Dauerfeuer; nur bekannte Tänze", () => {
  const { k, sent, vor } = aufbau();
  sent.length = 0;
  assert.equal(k.geste("s1", { tanz: "salsa" }).ok, true);
  k.geste("s1", { tanz: "hop" });
  assert.deepEqual(sent.filter((m) => m.ev === "pk:geste").map((m) => [m.id, m.data.tanz]), [["s2", "salsa"]]);
  vor(600);
  assert.equal(k.geste("s1", { tanz: "stopp" }).ok, true);
  assert.equal(sent.at(-1).data.tanz, "stopp");
  assert.equal(k.geste("s1", { tanz: "winken" }).ok, false);
  assert.equal(k.geste("s1", { art: "tanzen" }).ok, false);
});

test("DJ-Pult: dieselben Regeln wie im Spieleabend — einer zur Zeit, Video für alle, Effekte an alle im Saal", () => {
  const { k, sent, letzte, vor } = aufbau();
  assert.equal(k.party("s1", { art: "dj" }).ok, true);
  assert.equal(letzte("s2", "pk:party").djName, "Anna");
  assert.equal(k.party("s2", { art: "dj" }).ok, false);
  assert.equal(k.party("s2", { art: "video", url: "https://youtu.be/dQw4w9WgXcQ" }).ok, false, "nur der DJ");
  assert.equal(k.party("s1", { art: "video", url: "https://youtu.be/dQw4w9WgXcQ" }).ok, true);
  assert.equal(letzte("s2", "pk:party").video.id, "dQw4w9WgXcQ");
  assert.equal(typeof letzte("s2", "pk:party").serverNow, "number");
  k.party("s1", { art: "regler", rauch: 80, strobo: 2 });
  assert.deepEqual([letzte("s2", "pk:party").rauch, letzte("s2", "pk:party").strobo], [80, 2]);
  assert.equal(k.party("s2", { art: "wunsch", url: "https://youtu.be/bbbbbbbbbbb" }).ok, true);
  sent.length = 0;
  k.party("s1", { art: "effekt", effekt: "konfetti" });
  assert.deepEqual(sent.filter((m) => m.ev === "pk:partyfx").map((m) => m.id).sort(), ["s1", "s2"]);
  // der DJ geht: Pult frei, die Musik läuft weiter
  vor(10_000);
  k.verlassen("s1");
  assert.equal(letzte("s2").party.dj, null);
  assert.equal(letzte("s2").party.video.id, "dQw4w9WgXcQ");
  assert.equal(letzte("s2").host, true, "der Nächste ist Gastgeber");
});

test("Bar: nur an der Bar gibt es etwas; jedes Getränk hebt den Rausch, er klingt ab und hat eine Obergrenze", () => {
  const { k, sent, letzte, vor } = aufbau();
  assert.equal(k.trinken("s1").ok, false, "am Eingang steht kein Barkeeper");
  k.ort("s1", { x: BAR_ZONE.x0 + 1, z: 0, r: 0 });
  sent.length = 0;
  // ein Kurzer: ein Glas mit einem Schluck, der eine ganze Stufe macht (die Getränke im Einzelnen: plan2.test.js)
  assert.equal(k.trinken("s1", { art: "kurzer" }).ok, true);
  assert.equal(k.schluck("s1").stufe, 1);
  assert.deepEqual(sent.filter((m) => m.ev === "pk:rausch").map((m) => m.id).sort(), ["s1", "s2"], "alle sehen es, auch man selbst");
  assert.equal(k.trinken("s1", { art: "kurzer" }).ok, false, "der Barkeeper schenkt noch ein");
  vor(TRINK_MS);
  k.trinken("s1", { art: "kurzer" });
  assert.ok(Math.abs(k.schluck("s1").stufe - (2 - TRINK_MS / RAUSCH_MS)) < 0.02, "das erste ist schon ein wenig abgeklungen");
  // wer später kommt, sieht den Rausch im Saalstand
  k.profil("s2", { name: "Ben" });
  assert.ok(letzte("s2").leute[0].rausch.stufe > 1.8);
  assert.equal(letzte("s2").leute[1].rausch, null, "Ben ist nüchtern");
  for (let i = 0; i < 12; i += 1) {
    vor(TRINK_MS);
    k.trinken("s1", { art: "kurzer" });
    k.schluck("s1");
  }
  const r = letzte("s2", "pk:rausch");
  assert.ok(r.stufe <= RAUSCH_MAX, "nie über die Obergrenze");
  assert.ok(rauschJetzt(r, r.seit + RAUSCH_MS) < r.stufe - 0.99, "eine Stufe je Abklingzeit");
  assert.equal(rauschJetzt(r, r.seit + RAUSCH_MS * 20), 0);
  assert.equal(rauschJetzt(null, 5), 0);
});

test("Tablet in der Hand: wer ins Menü schaut, wird den anderen so gezeigt; nach dem Trennen nicht mehr", () => {
  const { k, sent, letzte } = aufbau();
  sent.length = 0;
  k.status("s1", { tablet: true });
  k.status("s1", { tablet: true });
  assert.deepEqual(sent.filter((m) => m.ev === "pk:status").map((m) => [m.id, m.data.tablet]), [["s2", true]], "einmal, nur an die anderen");
  k.profil("s2", { name: "Ben" });
  assert.equal(letzte("s2").leute[0].tablet, true, "steht auch im Saalstand");
  k.status("s1", { tablet: "ja" });
  assert.equal(sent.filter((m) => m.ev === "pk:status").at(-1).data.tablet, false, "nur echtes true zählt");
  k.status("s1", { tablet: true });
  k.trennen("s1");
  assert.equal(letzte("s2").leute[0].tablet, false);
});

test("Leuchtstäbe: alle sehen die Farbe, das Tablet bleibt davon unberührt, Unsinn heißt keine, sie überstehen das Trennen", () => {
  const { k, sent, letzte, code } = aufbau();
  sent.length = 0;
  k.status("s1", { tablet: true });
  k.status("s1", { stab: 3 });
  k.status("s1", { stab: 3 });
  const meldungen = () => sent.filter((m) => m.ev === "pk:status").map((m) => [m.id, m.data.tablet, m.data.stab]);
  assert.deepEqual(meldungen(), [["s2", true, 0], ["s2", true, 3]], "je Änderung einmal, nur an die anderen, das Tablet bleibt in der Hand");
  k.status("s1", { tablet: false });
  assert.deepEqual(meldungen().at(-1), ["s2", false, 3], "Tablet weg, Stäbe bleiben");
  k.profil("s2", { name: "Ben" });
  assert.equal(letzte("s2").leute[0].stab, 3, "steht im Saalstand für alle, die später kommen");
  assert.equal(letzte("s2").leute[1].stab, 0);
  for (const unsinn of [STAB_MAX + 1, -1, 2.5, "3", null]) {
    k.status("s1", { stab: 2 });
    k.status("s1", { stab: unsinn });
    assert.equal(meldungen().at(-1)[2], 0, `${JSON.stringify(unsinn)} heißt: keine`);
  }
  k.status("s1", { stab: STAB_MAX });
  k.trennen("s1");
  assert.equal(letzte("s2").leute[0].stab, STAB_MAX, "wer kurz weg ist, hält sie noch");
  k.beitreten("s9", { code, name: "Anna", token: "token-1-abcdef" });
  assert.equal(letzte("s9").leute[0].stab, STAB_MAX);
});

test("Hinauswerfen: nur der Gastgeber; wer fliegt, kommt nicht wieder herein", () => {
  const { k, sent, letzte, code } = aufbau();
  const ben = letzte("s1").leute[1].id;
  assert.equal(k.kicken("s2", { person: letzte("s1").du }).ok, false);
  assert.equal(k.kicken("s1", { person: ben }).ok, true);
  assert.ok(sent.some((m) => m.id === "s2" && m.ev === "pk:rausgeworfen"));
  assert.deepEqual(letzte("s1").leute.map((p) => p.name), ["Anna"]);
  assert.equal(k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" }).raus, true);
});

test("Aufräumen: getrennte Figuren verschwinden nach der Gnadenfrist, leere Säle ganz", async () => {
  const { k, letzte, vor, code } = aufbau();
  k.trennen("s2");
  assert.equal(letzte("s1").leute[1].connected, false);
  k.trennen("s1");
  assert.equal(k.stats().raeume, 1);
  vor(LEER_NACH_MS + 1);
  k.tick();
  assert.equal(k.stats().raeume, 0);
  assert.equal(k.beitreten("s9", { code, name: "Spät", token: "token-9-abcdef" }).fehlt, true);
  assert.ok(GNADE_MS > 0);
});

test("YouTube-Link: gängige Formen ergeben die Video-ID, fremde Seiten nicht", () => {
  const id = "dQw4w9WgXcQ";
  for (const l of [id, `https://www.youtube.com/watch?v=${id}`, `https://youtu.be/${id}?t=42`, `youtube.com/watch?v=${id}&list=PL1`, `https://music.youtube.com/watch?v=${id}`, `https://www.youtube.com/shorts/${id}`, `https://www.youtube.com/live/${id}`]) assert.equal(party.videoId(l), id, l);
  for (const l of ["", "hallo", "https://example.com/watch?v=dQw4w9WgXcQ", "https://youtube.com.boese.de/watch?v=dQw4w9WgXcQ", "javascript:alert(1)", null]) assert.equal(party.videoId(l), null, String(l));
});

test("DJ-Fläche: steht jemand am Pult, kommt sonst niemand dahinter; ohne DJ ist sie frei", () => {
  const { k, letzte } = aufbau();
  k.ort("s2", { x: 0.5, z: -11.5, r: 0 });
  assert.equal(letzte("s1", "pk:ort").x, 0.5, "ohne DJ darf jeder hinter das Pult");
  k.party("s1", { art: "dj" });
  k.ort("s2", { x: 0.5, z: -11.5, r: 0 });
  assert.deepEqual([letzte("s1", "pk:ort").x, letzte("s1", "pk:ort").z], [DJ_ZONE.x1, -11.5], "Gast bleibt neben der Fläche");
  k.ort("s2", { x: -1, z: -11.5, r: 0 });
  assert.equal(letzte("s1", "pk:ort").x, DJ_ZONE.x0, "von links genauso");
  k.ort("s1", { x: 0, z: -11.5, r: 0 });
  assert.equal(letzte("s2", "pk:ort").x, 0, "der DJ selbst darf hinein");
  k.ort("s2", { x: 0, z: -8.5, r: 0 });
  assert.equal(letzte("s1", "pk:ort").x, 0, "vor dem Pult ist frei");
  k.ort("s2", { x: 0, z: -13, r: 0 });
  assert.equal(letzte("s1", "pk:ort").z, -13, "an der LED-Wand dahinter auch");
});

test("Playlist: der DJ hängt Lieder an, das erste beginnt von selbst; als Nächstes, spielen, streichen", () => {
  const { k, letzte } = aufbau();
  const l = (n) => `https://youtu.be/${String(n).padStart(11, "a")}`;
  assert.equal(k.party("s2", { art: "liste", url: l(1) }).ok, false, "nur der DJ");
  k.party("s1", { art: "dj" });
  k.party("s1", { art: "regler", blende: 0 }); // ohne Übergang: Wechsel gelten sofort
  k.party("s1", { art: "liste", url: l(1), titel: "Eins" });
  assert.equal(letzte("s2", "pk:party").video.titel, "Eins", "läuft nichts, beginnt die Playlist gleich");
  for (const n of [2, 3, 4]) k.party("s1", { art: "liste", url: l(n), titel: `Lied ${n}` });
  assert.equal(k.party("s1", { art: "liste", url: l(3) }).ok, false, "nichts doppelt");
  assert.deepEqual(letzte("s2", "pk:party").wuensche.map((w) => w.titel), ["Lied 2", "Lied 3", "Lied 4"]);
  k.party("s1", { art: "wunschVor", i: 2 });
  assert.deepEqual(letzte("s2", "pk:party").wuensche.map((w) => w.titel), ["Lied 4", "Lied 2", "Lied 3"]);
  // an eine beliebige Stelle schieben: in die Mitte, ans Ende (auch darüber hinaus) und wieder zurück
  const reihe = () => letzte("s2", "pk:party").wuensche.map((w) => w.titel);
  const idVon = (titel) => letzte("s2", "pk:party").wuensche.find((w) => w.titel === titel).id;
  assert.equal(k.party("s1", { art: "wunschNach", id: idVon("Lied 4"), nach: 1 }).ok, true);
  assert.deepEqual(reihe(), ["Lied 2", "Lied 4", "Lied 3"]);
  k.party("s1", { art: "wunschNach", id: idVon("Lied 2"), nach: 99 });
  assert.deepEqual(reihe(), ["Lied 4", "Lied 3", "Lied 2"]);
  assert.equal(k.party("s2", { art: "wunschNach", id: idVon("Lied 2"), nach: 0 }).ok, false, "nur der DJ");
  assert.equal(k.party("s1", { art: "wunschNach", id: "gibtsnicht11", nach: 0 }).ok, false);
  assert.equal(k.party("s1", { art: "wunschNach", id: idVon("Lied 2"), nach: "x" }).ok, false);
  k.party("s1", { art: "wunschNach", id: idVon("Lied 2"), nach: 1 });
  assert.deepEqual(reihe(), ["Lied 4", "Lied 2", "Lied 3"]);
  k.party("s1", { art: "weiter" });
  assert.equal(letzte("s2", "pk:party").video.titel, "Lied 4");
  k.party("s1", { art: "wunschWeg", i: 0 });
  assert.deepEqual(letzte("s2", "pk:party").wuensche.map((w) => w.titel), ["Lied 3"]);
  // ein Wunsch eines Gastes steht in derselben Liste, als Wunsch markiert
  k.party("s2", { art: "wunsch", url: l(9) });
  assert.equal(letzte("s1", "pk:party").wuensche.at(-1).wunsch, true);
});

function pultAllein() {
  const z = { t: 5_000_000 };
  const p = party.neueParty();
  const dj = { id: 1, name: "Anna", raum: party.PARTY, connected: true };
  const leute = [dj];
  const tu = (daten) => party.aktion(p, dj, leute, daten, z.t);
  tu({ art: "dj" });
  return { z, p, leute, tu };
}

test("Übergang: beide Lieder laufen übereinander — das neue beginnt nach kurzem Vorlauf und übernimmt am Ende", () => {
  const { z, p, leute, tu } = pultAllein();
  tu({ art: "video", url: "https://youtu.be/aaaaaaaaaa1", titel: "Eins" });
  tu({ art: "liste", url: "https://youtu.be/aaaaaaaaaa2", titel: "Zwei" });
  tu({ art: "regler", blende: 6 });
  z.t += 30_000;
  const t = z.t;
  tu({ art: "weiter" });
  assert.equal(p.video.titel, "Eins", "läuft noch");
  const w = party.sicht(p, leute).wechsel;
  assert.deepEqual([w.ab, w.um], [t, t + party.VORLAUF_MS + 6000]);
  assert.deepEqual([w.video.id, w.video.startAt, w.video.pauseBei], ["aaaaaaaaaa2", t + party.VORLAUF_MS, null], "das neue Lied ist angekündigt");
  assert.ok(w.video.nr > p.video.nr, "es hat schon seine eigene Nummer");
  assert.equal(party.wechselFaellig(p, t + 3000), false);
  assert.equal(party.wechselFaellig(p, w.um), true);
  assert.equal(p.video.titel, "Zwei");
  assert.equal(p.video.nr, w.video.nr);
  assert.equal(p.video.startAt, t + party.VORLAUF_MS, "es läuft seit seinem Anfang im Übergang weiter, ohne Sprung");
  assert.equal(p.wechsel, null);
  // ohne Blende sofort; Stopp bricht einen laufenden Übergang ab
  tu({ art: "regler", blende: 0 });
  tu({ art: "video", url: "https://youtu.be/aaaaaaaaaa3", titel: "Drei" });
  assert.equal(p.video.titel, "Drei");
  tu({ art: "regler", blende: 99 });
  assert.equal(p.blende, party.BLENDE_MAX, "höchstens so lang");
  tu({ art: "weiter" });
  assert.ok(p.wechsel && p.wechsel.ziel === null, "Playlist leer: es blendet in die Stille");
  tu({ art: "stopp" });
  assert.equal(p.wechsel, null);
  assert.equal(p.video, null);
});

test("Übergang von selbst: meldet ein Browser „gleich zu Ende“, beginnt das nächste Lied der Playlist schon", () => {
  const { z, p, tu } = pultAllein();
  tu({ art: "regler", blende: 4 });
  tu({ art: "liste", url: "https://youtu.be/aaaaaaaaaa1", titel: "Eins" });
  const nr = p.video.nr;
  tu({ art: "ausklang", nr });
  assert.equal(p.wechsel, null, "ohne nächstes Lied passiert nichts");
  tu({ art: "liste", url: "https://youtu.be/aaaaaaaaaa2", titel: "Zwei" });
  z.t += 5000;
  tu({ art: "ausklang", nr });
  assert.equal(p.wechsel, null, "ganz am Anfang glaubt der Server es nicht");
  z.t += 200_000;
  tu({ art: "ausklang", nr: nr + 7 });
  assert.equal(p.wechsel, null, "nur für das laufende Lied");
  tu({ art: "ausklang", nr });
  assert.equal(p.wechsel.ziel.titel, "Zwei");
  assert.equal(p.wuensche.length, 0);
  const rev = p.rev;
  tu({ art: "ausklang", nr });
  assert.equal(p.rev, rev, "ein zweiter Browser, der dasselbe meldet, ändert nichts");
  // das alte Lied endet mitten im Übergang: das neue übernimmt sofort, ohne neu zu beginnen
  const start = p.wechsel.ziel.startAt;
  z.t += 2000;
  tu({ art: "ende", nr });
  assert.deepEqual([p.video.titel, p.video.startAt, p.wechsel], ["Zwei", start, null]);
});

test("Takt-Anker: der mitgetippte Schlag wandert beim Spulen mit und gilt nur für sein Lied — außer er ist fest", () => {
  const { z, p, leute, tu } = pultAllein();
  tu({ art: "regler", blende: 0 });
  tu({ art: "video", url: "https://youtu.be/aaaaaaaaaa1" });
  z.t += 10_000;
  assert.equal(tu({ art: "regler", tempo: 300, taktAb: z.t - 120 }).ok, true);
  assert.deepEqual([p.tempo, party.sicht(p, leute).taktAb], [220, z.t - 120], "Tempo bis 220");
  assert.equal(tu({ art: "regler", taktAb: "quatsch" }).ok, false);
  const ab = p.taktAb;
  tu({ art: "spulen", sek: 40 }); // 30 s nach vorn: der Schlag liegt jetzt 30 s früher
  assert.equal(p.taktAb, ab - 30_000);
  tu({ art: "video", url: "https://youtu.be/aaaaaaaaaa2" });
  assert.equal(p.taktAb, null, "neues Lied: wieder ab Liedanfang");
  tu({ art: "regler", taktAb: z.t, taktFest: true });
  tu({ art: "video", url: "https://youtu.be/aaaaaaaaaa3" });
  assert.equal(p.taktAb, z.t, "fest eingestellt bleibt er");
  tu({ art: "regler", taktAb: null });
  assert.equal(p.taktAb, null);
});

test("Effekte und Schalter für den harten Saal: Feuer und CO₂ gehen an alle, Beben und Flammen-Automatik sind Schalter", () => {
  const { k, sent, letzte, vor } = aufbau();
  k.party("s1", { art: "dj" });
  assert.deepEqual([letzte("s2", "pk:party").beben, letzte("s2", "pk:party").pyro], [true, true]);
  k.party("s1", { art: "regler", beben: false, pyro: false, farbe: 7 });
  assert.deepEqual([letzte("s2", "pk:party").beben, letzte("s2", "pk:party").pyro, letzte("s2", "pk:party").farbe], [false, false, 7]);
  sent.length = 0;
  k.party("s1", { art: "effekt", effekt: "feuer" });
  vor(1000);
  k.party("s1", { art: "effekt", effekt: "co2" });
  assert.deepEqual(sent.filter((m) => m.ev === "pk:partyfx" && m.id === "s2").map((m) => m.data.art), ["feuer", "co2"]);
  assert.equal(k.party("s1", { art: "effekt", effekt: "bombe" }).ok, false);
  assert.equal(k.geste("s1", { tanz: "hakken" }).ok, true, "Rave-Tänze sind erlaubt");
});

test("Takt: getipptes Tempo gilt als feste Einstellung, bis der DJ es wieder löst", () => {
  const { k, letzte } = aufbau();
  k.party("s1", { art: "dj" });
  assert.equal(letzte("s2", "pk:party").taktFest, false);
  k.party("s1", { art: "regler", tempo: 128, taktFest: true });
  assert.deepEqual([letzte("s2", "pk:party").tempo, letzte("s2", "pk:party").taktFest], [128, true]);
  k.party("s1", { art: "video", url: "https://youtu.be/dQw4w9WgXcQ" });
  assert.deepEqual([letzte("s2", "pk:party").tempo, letzte("s2", "pk:party").taktFest], [128, true], "bleibt über Lieder hinweg");
});

test("Öffentliche Säle stehen in der Liste (die vollsten zuerst), Säle „nur mit Link“ und leere nicht", () => {
  const { k, code } = aufbau();
  const privat = k.erstellen("p1", { name: "Pia", token: "token-p-abcdef1", oeffentlich: false }).code;
  const klein = k.erstellen("q1", { name: "Quin", token: "token-q-abcdef1" }).code;
  k.party("s1", { art: "dj" });
  k.party("s1", { art: "video", url: "https://youtu.be/dQw4w9WgXcQ", titel: "Ein Lied" });
  const { liste } = k.liste("irgendwer");
  assert.deepEqual(liste.map((l) => l.code), [code, klein]);
  assert.deepEqual(liste[0], { code, host: "Anna", leute: 2, max: MAX_LEUTE, dj: "Anna", titel: "Ein Lied" });
  assert.ok(!liste.some((l) => l.code === privat));
  assert.equal(k.beitreten("x1", { code: privat, name: "Xe", token: "token-x-abcdef1" }).ok, true, "mit dem Link kommt man trotzdem hinein");
  // alle getrennt: der Saal verschwindet aus der Liste
  k.trennen("q1");
  assert.ok(!k.liste("irgendwer").liste.some((l) => l.code === klein));
});
