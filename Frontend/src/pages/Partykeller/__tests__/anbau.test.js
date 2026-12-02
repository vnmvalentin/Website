// Runde 59/60: Anbau rechts neben der Bar — seit Runde 60 ein Flur, von dem Billardzimmer und Eisbar mit eigener Tür
// abgehen: Räume fürs Fadenkreuz, Kamera, Musik, Ziellinie, Schlittschuhlaufen.
// (Physik und Flächen gegen den Server: Backend/partykeller/__tests__/billard.test.js und eishockey.test.js)
import { test } from "node:test";
import assert from "node:assert/strict";
import { ANBAU, BILLARD_ORT, BILLARD_RAUM, EISBAR, EIS_ECKE, EIS_HALLE, EIS_RAUM, eckeFrei, inEishalle, FLUR, FLUR_WAND, TUER_ANBAU, TUER_BILLARD, TUER_EIS, anBillardTuer, anEisTuer, anbauKamera, anbauLaut, imAnbau, imBillardzimmer, imFlur, inEisbar } from "../anbau.js";
import { aufbauen, richtung, stehOrt, TISCH, ziellinie } from "../billard.js";
import { EIS, MITTE, SCHLITTSCHUH, SCHUSS, aufEis, gleite, schuss } from "../eishockey.js";
import { erreichbar, raumBei } from "../raeume.js";
import { begehbar, zoneBei } from "../aussen.js";

const mitte = (t) => (t.z0 + t.z1) / 2;

test("Räume: Flur, Billardzimmer und Eisbar sind eigene Räume — durch Wände greift das Fadenkreuz nicht, durch die Türen schon", () => {
  assert.equal(raumBei(BILLARD_ORT.x, BILLARD_ORT.z), "billard");
  assert.equal(raumBei(EISBAR.x, EISBAR.z), "eisbar");
  assert.equal(raumBei(MITTE.x, MITTE.z), "eisbar", "die Eisfläche gehört zur Eisbar");
  assert.equal(raumBei(21.5, -6), "flur");
  assert.equal(raumBei(21.5, 4.5), "flur");
  assert.equal(raumBei(15, -9), "saal");
  assert.equal(raumBei(23, 9), "klo", "das WC bleibt das WC");
  // (zoneBei zählt den Anbau weiter zum Saal — Musik draußen, Einsätze usw. bleiben, wie sie sind)
  assert.equal(zoneBei(EISBAR.x, EISBAR.z), "saal");
  assert.equal(zoneBei(EIS.x1 - 0.5, MITTE.z), "saal", "auch ganz hinten auf dem Eis (die Festwiese beginnt erst jenseits der Wand)");
  // vom Saal nicht an den Tisch (hinter zwei Wänden), aus der Saaltür heraus in den Flur schon
  assert.equal(erreichbar({ x: 15, z: -9, ebene: 0 }, BILLARD_ORT), false);
  assert.equal(erreichbar({ x: 19.6, z: mitte(TUER_ANBAU), ebene: 0 }, { x: 21.5, z: -11 }), true);
  // vom Flur nicht an den Billardtisch und nicht an den Tresen — von der jeweiligen Tür aus schon
  assert.equal(erreichbar({ x: 21.5, z: -5, ebene: 0 }, BILLARD_ORT), false);
  assert.equal(erreichbar({ x: 21.5, z: -5, ebene: 0 }, { x: EISBAR.x, z: EISBAR.tresen.z1 }), false);
  assert.equal(erreichbar({ x: FLUR_WAND - 0.4, z: mitte(TUER_BILLARD), ebene: 0 }, BILLARD_ORT), true);
  assert.equal(erreichbar({ x: FLUR_WAND + 0.4, z: mitte(TUER_EIS), ebene: 0 }, { x: EISBAR.x, z: EISBAR.tresen.z1 }), true);
  // vom Billardzimmer nicht in die Eisbar (dazwischen liegt das freie Grundstück)
  assert.equal(erreichbar({ x: BILLARD_ORT.x, z: -9, ebene: 0 }, { x: EISBAR.x, z: 0 }), false);
});

test("Grundriss: jeder Raum liegt im Anbau, die Räume berühren sich nicht, die Türen fahren nur an ihrer Tür auf", () => {
  for (const q of [FLUR, BILLARD_RAUM, EIS_RAUM]) assert.ok(q.x0 >= ANBAU.x0 && q.x1 <= ANBAU.x1 && q.z0 >= ANBAU.z0 && q.z1 <= ANBAU.z1);
  assert.ok(FLUR.x1 < BILLARD_RAUM.x0 && FLUR.x1 < EIS_RAUM.x0, "Wand zwischen Flur und Räumen");
  assert.ok(BILLARD_RAUM.z1 < EIS_RAUM.z0 - 4, "zwischen Billardzimmer und Eisbar bleibt Platz für einen weiteren Raum");
  assert.ok(imFlur(21.5, 0) && !imBillardzimmer(21.5, -11) && !inEisbar(21.5, 1));
  assert.ok(imBillardzimmer(BILLARD_ORT.x, BILLARD_ORT.z) && inEisbar(EISBAR.x, EISBAR.z) && !imAnbau(27, -5.5), "im freien Grundstück steht niemand");
  assert.ok(anBillardTuer(21.8, mitte(TUER_BILLARD)) && anBillardTuer(23.6, mitte(TUER_BILLARD)) && !anBillardTuer(21.8, mitte(TUER_EIS)));
  assert.ok(anEisTuer(21.8, mitte(TUER_EIS)) && !anEisTuer(21.8, -5) && !anEisTuer(28, mitte(TUER_EIS)));
});

test("Eishalle (Runde 61): das Feld liegt längs z in der Halle östlich des Billardzimmers; die Eisbar ist ein L, die Kamera bleibt aus der Ecke", () => {
  assert.ok(EIS.z1 - EIS.z0 > 18 && EIS.x1 - EIS.x0 > 10 && EIS.z1 - EIS.z0 > EIS.x1 - EIS.x0, "größer als vorher (12,8 × 8) und längs z");
  assert.ok(EIS_HALLE.x0 >= BILLARD_RAUM.x1 + ANBAU.wand - 1e-9 && EIS_HALLE.z0 >= ANBAU.z0 && EIS_HALLE.x1 <= ANBAU.x1 && EIS_HALLE.z1 === EIS_RAUM.z1);
  assert.ok(EIS.x0 > EIS_HALLE.x0 && EIS.x1 < EIS_HALLE.x1 && EIS.z0 > EIS_HALLE.z0 && EIS.z1 < EIS_HALLE.z1);
  // hinten in der Halle ist Eisbar, nebenan das Billardzimmer bleibt Billardzimmer, das freie Grundstück frei
  assert.ok(inEishalle(38, -12) && inEisbar(38, -12) && inEisbar(33, -3.5));
  assert.equal(raumBei(38, -12), "eisbar");
  assert.equal(raumBei(31.5, -11), "billard");
  assert.ok(!inEisbar(31.5, -11) && !inEisbar(30, -5.5) && !imAnbau(30, -5.5));
  assert.equal(zoneBei(38, EIS.z0 + 0.3), "saal", "hinter dem roten Tor ist noch nicht Festwiese");
  assert.deepEqual(begehbar(38, -12), { x: 38, z: -12 });
  assert.notDeepEqual(begehbar(30, -5.5), { x: 30, z: -5.5 });
  // Kamera: ein Rechteck um das L, dazu die gesperrte Ecke
  const k = anbauKamera(38, -12);
  assert.ok(k && k.z0 === EIS_HALLE.z0 && k.x0 === EIS_RAUM.x0 && k.ecke.x > EIS_ECKE.x && k.ecke.z > EIS_ECKE.z && k.weit > 3);
  assert.deepEqual(anbauKamera(EISBAR.x, EISBAR.z).ecke, k.ecke);
  // Figur in der Halle, Kamera wäre im Billardzimmer → rückt auf der Linie zur Figur heran, bis an die Kante
  const [x1, z1] = eckeFrei(k.ecke, 34, -8, 30, -8);
  assert.ok(Math.abs(x1 - k.ecke.x) < 1e-9 && z1 === -8);
  // Figur an der Bar, Kamera wäre im freien Grundstück
  const [x2, z2] = eckeFrei(k.ecke, 28, -1, 28, -4.5);
  assert.ok(x2 === 28 && Math.abs(z2 - k.ecke.z) < 1e-9);
  // schräg um die Ecke: der Punkt liegt auf der Linie und nicht mehr im gesperrten Viertel
  const [x3, z3] = eckeFrei(k.ecke, 33.5, -1.5, 30.5, -4.5);
  assert.ok((x3 >= k.ecke.x - 1e-9 || z3 >= k.ecke.z - 1e-9) && Math.abs(x3 - 33.5 - (z3 + 1.5)) < 1e-9);
  // wo nichts gesperrt ist, bleibt die Kamera, wo sie ist
  assert.deepEqual(eckeFrei(k.ecke, 38, -8, 38, -12), [38, -12]);
  assert.deepEqual(eckeFrei(undefined, 1, 2, 3, 4), [3, 4]);
});

test("Kamera: in jedem Durchgang ein enger Gang durch die Öffnung, sonst der Raum mit seiner Höhe; draußen nichts", () => {
  const tuer = anbauKamera(20.0, mitte(TUER_ANBAU));
  assert.ok(tuer && tuer.eng && tuer.z0 >= TUER_ANBAU.z0 && tuer.z1 <= TUER_ANBAU.z1 && tuer.x0 < 19 && tuer.x1 > ANBAU.x0);
  const f = anbauKamera(21.5, -5);
  assert.ok(f && !f.eng && f.x0 === FLUR.x0 && f.x1 === FLUR.x1 && f.hoch === ANBAU.hoch);
  const b = anbauKamera(BILLARD_ORT.x, BILLARD_ORT.z);
  assert.ok(b && !b.eng && b.z1 === BILLARD_RAUM.z1 && b.x0 === BILLARD_RAUM.x0 && b.hoch === ANBAU.hoch);
  const e = anbauKamera(MITTE.x, MITTE.z);
  assert.ok(e && !e.eng && e.x1 === EIS_RAUM.x1 && e.hoch === EIS_RAUM.hoch && e.hoch > ANBAU.hoch);
  for (const t of [TUER_BILLARD, TUER_EIS]) {
    const d = anbauKamera(FLUR_WAND, mitte(t));
    assert.ok(d && d.eng && d.z0 >= t.z0 && d.z1 <= t.z1);
  }
  assert.equal(anbauKamera(10, 0), null);
  assert.equal(anbauKamera(23, 9), null, "nicht im WC");
  assert.equal(anbauKamera(27, -5.5), null, "nicht im freien Grundstück");
});

test("Musik: im Anbau gedämpft, bei offener Saaltür lauter; Flur am lautesten, Eisbar am leisesten; begehbar wie gewollt", () => {
  const flur = anbauLaut(21.5, -5, 0);
  const zu = anbauLaut(BILLARD_ORT.x, BILLARD_ORT.z, 0);
  const auf = anbauLaut(BILLARD_ORT.x, BILLARD_ORT.z, 1);
  const eis = anbauLaut(EISBAR.x, EISBAR.z, 0);
  assert.ok(eis < zu && zu < flur && zu < auf && anbauLaut(21.5, -5, 1) < 1);
  assert.deepEqual(begehbar(EISBAR.x, EISBAR.z), { x: EISBAR.x, z: EISBAR.z });
  assert.deepEqual(begehbar(MITTE.x, MITTE.z), { x: MITTE.x, z: MITTE.z });
});

test("Billard: Ziellinie trifft die Spitze des Dreiecks; man steht hinter der Weißen außen am Tisch", () => {
  const k = aufbauen();
  const z = ziellinie(k, 1, 0);
  assert.equal(z.kugel, 1);
  assert.ok(Math.abs(z.geist.x - (k[1].x - 2 * TISCH.r)) < 1e-9 && Math.abs(z.geist.y) < 1e-9);
  // zur Bande: keine Kugel
  assert.equal(ziellinie(k, -1, 0).kugel, -1);
  const d = richtung(1, 0.3);
  const s = stehOrt(k[0].x, k[0].y, d[0], d[1]);
  assert.ok(Math.abs(s.x) >= TISCH.l + TISCH.rahmen + 0.49 || Math.abs(s.y) >= TISCH.b + TISCH.rahmen + 0.49, "außen am Tisch");
  // hinter der Weißen: entgegen der Stoßrichtung
  assert.ok((s.x - k[0].x) * d[0] + (s.y - k[0].y) * d[1] < 0);
});

test("Schlittschuhe: man kommt langsam in Fahrt, gleitet ohne Taste weit aus und lenkt träge", () => {
  assert.ok(aufEis(MITTE.x, MITTE.z) && !aufEis(EISBAR.x, EISBAR.z) && !aufEis(EIS.x0 - 0.2, MITTE.z));
  const v = { x: 0, z: 0 };
  const dt = 1 / 60;
  let t = 0;
  // anschieben: nach einer halben Sekunde erst gut die Hälfte des Tempos, nach drei Sekunden fast alles
  for (; t < 0.5; t += dt) gleite(v, 1, 0, false, dt);
  assert.ok(v.x > SCHLITTSCHUH.tempo * 0.4 && v.x < SCHLITTSCHUH.tempo * 0.65, `nach 0,5 s: ${v.x}`);
  for (; t < 3; t += dt) gleite(v, 1, 0, false, dt);
  assert.ok(v.x > SCHLITTSCHUH.tempo * 0.95 && v.x <= SCHLITTSCHUH.tempo + 1e-9);
  // loslassen: man gleitet mehrere Meter weiter und steht irgendwann
  let weg = 0;
  let dauer = 0;
  while ((v.x !== 0 || v.z !== 0) && dauer < 60) {
    gleite(v, 0, 0, false, dt);
    weg += Math.hypot(v.x, v.z) * dt;
    dauer += dt;
  }
  assert.ok(weg > 8 && weg < 20, `Ausgleiten ${weg} m`);
  assert.ok(dauer > 4 && dauer < 20, `steht nach ${dauer} s`);
  // querstellen: nach 0,3 s fährt man noch überwiegend geradeaus
  const w = { x: SCHLITTSCHUH.tempo, z: 0 };
  for (let s = 0; s < 0.3; s += dt) gleite(w, 0, 1, false, dt);
  assert.ok(w.x > w.z, "träge");
  // Schuss: nur wenn der Puck nah und vor einem liegt, in Blickrichtung
  const ich = { x: MITTE.x - 1, z: MITTE.z, r: Math.PI / 2 }; // schaut nach +x
  const s = schuss(ich, MITTE);
  assert.ok(s && Math.abs(s.vx - SCHUSS.tempo) < 1e-9 && Math.abs(s.vz) < 1e-9);
  assert.equal(schuss({ ...ich, r: -Math.PI / 2 }, MITTE), null, "Puck im Rücken");
  assert.equal(schuss({ ...ich, x: MITTE.x - 3 }, MITTE), null, "zu weit weg");
});
