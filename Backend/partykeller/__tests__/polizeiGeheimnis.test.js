// node --test partykeller/__tests__/*.test.js — Geheimnis „Polizei“ (Runde 70, 3.12.2026; Nutzer: „den Security Guard
// mit den Handschellen aus dem roten Raum fesseln und dann seine Waffe entnehmen und ein mal schießen -> Polizei
// kommt“): Handschellen am Türsteher → gefesselt, dann die Pistole aus dem Holster, ein Schuss → Polizei-Einsatz; beim
// Hereinstürmen ist er frei und die Pistole weg. Ohne Platz für einen Einsatz befreit er sich nach kurzer Zeit selbst.
const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { pathToFileURL } = require("url");
const K = require("../keller");

const VORN = { x: 2.4, z: 16.6, r: Math.PI, e: 0 }; // auf dem Gehweg vor dem Türsteher
const GESTELL = K.DING_ORT[13];

function aufbau() {
  let t = 20_000_000;
  const gesendet = [];
  const k = K.createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => t, random: () => 0.5 });
  const er = k.erstellen("s1", { name: "Ana", token: "tok-ana-polizei" }, {});
  k.beitreten("s2", { code: er.code, name: "Ben", token: "tok-ben-polizei" }, {});
  k.beitreten("s3", { code: er.code, name: "Cleo", token: "tok-cleo-polizei" }, { vip: true });
  const room = k._rooms.get(er.code);
  const person = (id) => room.leute.find((p) => p.id === id);
  const an = (s, ev) => gesendet.filter((g) => g.id === s && g.ev === ev);
  const handschellen = (s) => {
    k.ort(s, { x: GESTELL.x, z: GESTELL.z - 0.3, r: 0, e: 2 });
    assert.equal(k.nehmen(s, { ding: 13 }).ok, true, "Handschellen vom Gestell");
    k.ort(s, { ...VORN });
  };
  return { k, room, person, an, gesendet, handschellen, weiter: (ms) => { t += ms; }, jetzt: () => t };
}

test("Fesseln: nur mit Handschellen und am Türsteher; sie bleiben an ihm, alle sehen es (erst der Stand, dann der Moment)", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    w.k.ort("s3", { ...VORN });
    assert.equal(w.k.steher("s3", { art: "fesseln" }).ok, false, "ohne Handschellen");
    w.handschellen("s3");
    w.k.ort("s3", { x: -8, z: 18, r: 0, e: 0 });
    assert.equal(w.k.steher("s3", { art: "fesseln" }).error, "Geh näher zum Türsteher.");
    w.k.ort("s3", { ...VORN });
    const vorher = w.gesendet.length;
    assert.equal(w.k.steher("s3", { art: "fesseln" }).ok, true);
    assert.equal(w.person(3).teile.ding, 0, "die Handschellen hängen jetzt am Türsteher");
    assert.equal(w.person(3).genommen.includes(13), false, "für die nächsten wieder ans Gestell");
    const neu = w.gesendet.slice(vorher).filter((g) => g.id === "s2");
    const stand = neu.findIndex((g) => g.ev === "pk:keller" && g.d.tuer?.gefesselt);
    const moment = neu.findIndex((g) => g.ev === "pk:partyfx" && g.d.art === "geheim" && g.d.wer === "tuerFessel");
    assert.ok(stand >= 0 && moment > stand, "Stand vor dem Moment");
    assert.deepEqual({ ...neu[stand].d.tuer, bis: 0 }, { gefesselt: true, waffe: true, bis: 0 });
    assert.equal(w.k.steher("s3", { art: "fesseln" }).ok, false, "zweimal geht nicht");
  } finally {
    mock.timers.reset();
  }
});

test("Pistole: erst wenn er gefesselt ist, nur einmal, nicht über die Auswahl; ein Schuss → Polizei, beim Stürmen frei", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    w.k.ort("s1", { ...VORN });
    assert.equal(w.k.steher("s1", { art: "waffe" }).ok, false, "nicht freiwillig");
    w.k.status("s1", { teile: { ding: K.PISTOLE } });
    assert.equal(w.person(1).teile.ding, 0, "aus der Auswahl gibt es sie nicht");
    w.handschellen("s3");
    assert.equal(w.k.steher("s3", { art: "fesseln" }).ok, true);
    // Ben (ohne Pass) bekommt sie nicht, Cleo schon — danach ist das Holster leer
    w.k.ort("s2", { ...VORN });
    assert.equal(w.k.steher("s2", { art: "waffe" }).ok, false, "VIP-Stück");
    assert.equal(w.k.steher("s3", { art: "waffe" }).ding, K.PISTOLE);
    assert.equal(w.person(3).teile.ding, K.PISTOLE);
    assert.equal(w.k.steher("s1", { art: "waffe" }).error, "Das Holster ist leer.");
    w.k.status("s3", { teile: { ding: K.PISTOLE, brille: 1 } });
    assert.equal(w.person(3).teile.ding, K.PISTOLE, "die genommene darf der Browser weiter mitschicken");
    // der Schuss: alle sehen ihn, Ben steht nah und zuckt
    w.weiter(3000);
    assert.equal(w.k.ding("s3").ok, true);
    const schuss = w.an("s1", "pk:ding").at(-1).d;
    assert.equal(schuss.ding, K.PISTOLE);
    assert.deepEqual(schuss.zucken.sort(), [1, 2]);
    w.weiter(3000);
    assert.equal(w.k.ding("s3").error, "Klick. Das Magazin ist leer.", "nur ein Schuss");
    // die Polizei kommt — derselbe Einsatz wie die Razzia
    mock.timers.tick(K.SCHUSS_VOR_MS + 10);
    const e = w.an("s2", "pk:partyfx").filter((g) => g.d.art === "razzia");
    assert.equal(e.length, 1);
    assert.equal(e[0].d.einsatz, "polizei");
    assert.equal(w.person(3).teile.ding, K.PISTOLE, "bis die Polizei hereinstürmt, hält man sie noch");
    mock.timers.tick(K.TUER_FREI_NACH_MS + 50);
    assert.equal(w.room.tuerFessel, null, "frei");
    assert.equal(w.person(3).teile.ding, 0, "Pistole weg");
    assert.match(w.an("s3", "pk:dingWeg").at(-1).d.text, /Polizei/);
    assert.equal(w.an("s1", "pk:status").at(-1).d.teile.ding, 0, "die anderen sehen die leere Hand");
  } finally {
    mock.timers.reset();
  }
});

test("Ohne Platz für einen Einsatz: Schuss ja, Polizei nein — er befreit sich bald und holt die Pistole zurück", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    w.room.einsatzAb = w.jetzt() + 10 * 60 * 1000; // (gerade erst war ein Einsatz)
    w.handschellen("s3");
    assert.equal(w.k.steher("s3", { art: "fesseln" }).ok, true);
    assert.equal(w.k.steher("s3", { art: "waffe" }).ok, true);
    w.weiter(3000);
    assert.equal(w.k.ding("s3").ok, true);
    assert.match(w.an("s3", "pk:hinweis").at(-1).d.text, /woanders zu tun \(noch 10 min\)/);
    mock.timers.tick(K.SCHUSS_VOR_MS + 100);
    assert.equal(w.an("s2", "pk:partyfx").filter((g) => g.d.art === "razzia").length, 0, "keine Polizei");
    mock.timers.tick(K.TUER_FREI_OHNE_MS);
    assert.equal(w.room.tuerFessel, null);
    assert.equal(w.person(3).teile.ding, 0);
    assert.match(w.an("s3", "pk:dingWeg").at(-1).d.text, /befreit/);
  } finally {
    mock.timers.reset();
  }
});

test("Gefesselt: keine Kippe, kein Rauswurf; schießt niemand, ist er nach TUER_FESSEL_MS von selbst frei", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const w = aufbau();
    w.handschellen("s3");
    assert.equal(w.k.steher("s3", { art: "fesseln" }).ok, true);
    // Kippe vom Aschenbecher holen und hinhalten
    w.k.ort("s2", { x: K.DING_ORT[8].x + 1, z: K.DING_ORT[8].z, r: 0 });
    assert.equal(w.k.nehmen("s2", { ding: 8 }).ok, true);
    w.k.ort("s2", { ...VORN });
    assert.equal(w.k.kippe("s2").error, "Der Türsteher hat gerade keine Hand frei.");
    // beleidigen: er kann niemanden hinauswerfen
    w.k.sagen("s2", { text: "Du Lappen" });
    assert.equal(w.an("s1", "pk:partyfx").filter((g) => g.d.art === "geheim" && g.d.wer === "tuer").length, 0);
    w.weiter(K.TUER_FESSEL_MS + 10);
    mock.timers.tick(K.TUER_FESSEL_MS + 50);
    assert.equal(w.room.tuerFessel, null);
    assert.equal(w.k.kippe("s2").ok, true, "danach nimmt er die Kippe wieder");
  } finally {
    mock.timers.reset();
  }
});

test("gleich gehalten: Hereinstürmen der Polizei (Frontend einsatz.js), Pistole in teile.js", async () => {
  const fe = (datei) => import(pathToFileURL(path.join(__dirname, "../../../Frontend/src/pages/Partykeller", datei)).href);
  const { RAZZIA_T } = await fe("einsatz.js");
  assert.equal(K.TUER_FREI_NACH_MS, Math.round(RAZZIA_T.sturm[0] * 1000));
  const { DING, TEILE, nichtWaehlbar } = await fe("teile.js");
  assert.equal(DING.pistole, K.PISTOLE);
  assert.equal(TEILE.ding.length, K.PISTOLE);
  assert.equal(nichtWaehlbar(DING.pistole), true, "nie in der Auswahl, nie gemerkt");
});
