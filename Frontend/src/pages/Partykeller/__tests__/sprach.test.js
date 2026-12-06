// Sprachchat (25.11.2026): Regeln für Nähe, Räume und Verbindungen. Ausführen: npm test -- Partykeller
import { test } from "node:test";
import assert from "node:assert/strict";
import { FILTER, PTT_BELEGT, PTT_VORGABE, SPRACH, auswahl, filterId, mikroLaut, pegelAnzeige, pegelAusAnzeige, persLaut, pttTaste, raumFaktor, sendet, stimmLaut, stimmenLaut, tastenName, torWert } from "../sprach.js";

test("Nähe: nah voll, mit dem Abstand leiser, weit weg nichts", () => {
  assert.equal(stimmLaut(0), 1);
  assert.equal(stimmLaut(SPRACH.voll), 1);
  assert.equal(stimmLaut(SPRACH.weit), 0);
  assert.equal(stimmLaut(40), 0);
  assert.equal(stimmLaut(NaN), 1, "ohne Abstand lieber hörbar als stumm");
  let vorher = 1;
  for (let d = SPRACH.voll + 0.5; d < SPRACH.weit; d += 0.5) {
    const l = stimmLaut(d);
    assert.ok(l < vorher && l > 0, `fällt stetig (${d} m)`);
    vorher = l;
  }
});

test("Räume: Saal, Treppe und Empore sind ein Raum; das Dach ist zu; nach draußen nur an der Tür", () => {
  const saal = { zone: "saal", ebene: 0 };
  assert.equal(raumFaktor(saal, { zone: "saal", ebene: 2 }, 5), 1);
  assert.equal(raumFaktor(saal, { zone: "saal", ebene: 3 }, 1), 0);
  assert.equal(raumFaktor({ zone: "saal", ebene: 3 }, { zone: "saal", ebene: 3 }, 4), 1, "auf dem Dach untereinander");
  assert.equal(raumFaktor(saal, { zone: "strasse", ebene: 0 }, 3), 0.5);
  assert.equal(raumFaktor(saal, { zone: "strasse", ebene: 0 }, 9), 0);
  assert.equal(raumFaktor({ zone: "hof", ebene: 0 }, { zone: "hof", ebene: 0 }, 9), 1);
  assert.equal(raumFaktor(saal, { zone: "saal", ebene: 4 }, 3), 0, "das Untergeschoss liegt unter dem Boden");
  assert.equal(raumFaktor({ zone: "saal", ebene: 4 }, { zone: "saal", ebene: 4 }, 3), 1, "im Flur untereinander");
  // Karaoke-Kabinen sind schalldicht
  assert.equal(raumFaktor({ zone: "kabine0", ebene: 0 }, { zone: "kabine0", ebene: 0 }, 2), 1);
  assert.equal(raumFaktor({ zone: "kabine0", ebene: 0 }, { zone: "hof", ebene: 0 }, 2), 0);
  assert.equal(raumFaktor({ zone: "kabine0", ebene: 0 }, { zone: "kabine1", ebene: 0 }, 2), 0);
});

test("Verbindungen: neu erst näher dran, bestehende halten länger, höchstens so viele wie erlaubt — die nächsten", () => {
  const zwischen = (SPRACH.verbinden + SPRACH.trennen) / 2;
  assert.deepEqual([...auswahl([{ id: 1, abstand: zwischen, verbunden: false }, { id: 2, abstand: zwischen, verbunden: true }])], [2]);
  assert.deepEqual([...auswahl([{ id: 1, abstand: SPRACH.trennen + 1, verbunden: true }, { id: 2, abstand: NaN, verbunden: false }])], []);
  const viele = Array.from({ length: 15 }, (_, i) => ({ id: i + 1, abstand: 15 - i, verbunden: false }));
  const s = auswahl(viele);
  assert.equal(s.size, SPRACH.max);
  assert.ok(s.has(15) && !s.has(1), "die Nächsten zuerst");
});

test("Einstellungen: Unsinn wird zum Standard", () => {
  assert.equal(filterId("roboter"), "roboter");
  assert.equal(filterId("<x>"), "normal");
  assert.equal(new Set(FILTER.map((f) => f.id)).size, FILTER.length);
  assert.equal(persLaut(5), 2);
  assert.equal(persLaut(-1), 0);
  assert.equal(persLaut("x"), 1);
  assert.equal(stimmenLaut(undefined), 100);
  assert.equal(stimmenLaut(null), 100);
  assert.equal(stimmenLaut(0), 0);
  assert.equal(stimmenLaut(250), 100);
});

test("Mikrofon: Lautstärke 0–200, Vorgabe 100", () => {
  assert.deepEqual([mikroLaut(undefined), mikroLaut(""), mikroLaut(null), mikroLaut(250), mikroLaut(0), mikroLaut(140.4)], [100, 100, 100, 100, 0, 140]);
});

test("Push-to-talk: T ist die Vorgabe, Tasten des Spiels werden nicht angenommen", () => {
  assert.deepEqual(pttTaste(null), PTT_VORGABE);
  assert.equal(PTT_BELEGT.has(PTT_VORGABE.code), false);
  for (const code of ["KeyW", "KeyE", "Space", "KeyM", "Enter"]) assert.deepEqual(pttTaste({ code, name: "x" }), PTT_VORGABE, code);
  // (bis Runde 85 stand hier R — R kippt aber seit Runde 60/82 weg, H, P und 4–9 sind auch belegt: jetzt gesperrt)
  for (const code of ["KeyR", "KeyH", "KeyP", "KeyO", "Digit4", "Digit9"]) assert.deepEqual(pttTaste({ code, name: "x" }), PTT_VORGABE, code);
  assert.deepEqual(pttTaste({ code: "KeyN", name: "N" }), { code: "KeyN", name: "N" });
  assert.deepEqual(pttTaste({ code: "ControlLeft" }), { code: "ControlLeft", name: "Strg links" });
  assert.deepEqual(pttTaste({ code: "<script>", name: "x" }), PTT_VORGABE);
  assert.equal(tastenName({ code: "KeyY", key: "z" }), "Z", "es zählt, was auf der Taste steht");
  assert.equal(tastenName({ code: "F8", key: "F8" }), "F8");
});

test("Wann die eigene Stimme hinausgeht: nie stumm, nie im Test, mit Push-to-talk nur bei gehaltener Taste", () => {
  assert.equal(sendet({}), true);
  assert.equal(sendet({ stumm: true }), false);
  assert.equal(sendet({ ptt: true }), false);
  assert.equal(sendet({ ptt: true, haelt: true }), true);
  assert.equal(sendet({ ptt: true, haelt: true, stumm: true }), false);
  assert.equal(sendet({ test: true }), false);
});

test("Pegelanzeige: Stille 0, laut 1, Sprache dazwischen und stetig", () => {
  assert.equal(pegelAnzeige(0), 0);
  assert.equal(pegelAnzeige(1), 1);
  assert.ok(pegelAnzeige(0.02) > 0.3 && pegelAnzeige(0.02) < 0.6, "leises Sprechen ist gut zu sehen");
  assert.ok(pegelAnzeige(0.1) > pegelAnzeige(0.02));
});

test("Rauschsperre: Vorgabe 50 %, 0 schaltet sie aus; die Schwelle auf der Anzeige und der Pegel rechnen ineinander um", () => {
  assert.deepEqual([torWert(undefined), torWert(""), torWert(140), torWert(42.4), torWert(0)], [50, 50, 50, 42, 0]);
  assert.equal(pegelAusAnzeige(0), 0, "aus bleibt aus");
  for (const a of [0.2, 0.45, 0.8, 1]) assert.ok(Math.abs(pegelAnzeige(pegelAusAnzeige(a)) - a) < 1e-9, `${a}`);
  assert.ok(pegelAusAnzeige(0.4) < pegelAusAnzeige(0.6));
});
