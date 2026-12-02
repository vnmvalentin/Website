// npm test -- Partykeller — Regen und Gewitter (wetter.js): ab und zu, für alle gleich, weich ein und aus.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ABSCHNITT_MS, UEBERGANG_MS, blitzeZwischen, schauer, wetterBei } from "../wetter.js";

const T0 = 1_790_000_000_000;

test("Ab und zu: in etwa 40 % der Viertelstunden, davon ein Teil Gewitter — nie zwei Schauer übereinander", () => {
  let mit = 0;
  let gew = 0;
  for (let n = 0; n < 4000; n += 1) {
    const s = schauer(n);
    if (!s) continue;
    mit += 1;
    if (s.gewitter) gew += 1;
    assert.ok(s.ab >= n * ABSCHNITT_MS && s.bis + UEBERGANG_MS <= (n + 1) * ABSCHNITT_MS, "bleibt in seinem Abschnitt (nur das Aufziehen der Wolken reicht davor)");
    assert.ok(s.bis - s.ab >= 3 * 60 * 1000 && s.bis - s.ab <= 6 * 60 * 1000);
  }
  assert.ok(mit / 4000 > 0.33 && mit / 4000 < 0.47, `Anteil ${mit / 4000}`);
  assert.ok(gew / mit > 0.3 && gew / mit < 0.5, `Gewitter ${gew / mit}`);
});

test("Weich: Regen und Wolken springen nie, Wolken ziehen vor dem Regen auf", () => {
  let vor = wetterBei(T0);
  let gesehen = false;
  for (let ms = T0; ms < T0 + 6 * 3600 * 1000; ms += 250) {
    const w = wetterBei(ms);
    assert.ok(Math.abs(w.regen - vor.regen) < 0.02 && Math.abs(w.wolken - vor.wolken) < 0.02, `Sprung bei ${ms}`);
    assert.ok(w.wolken >= w.regen - 1e-9, "kein Regen ohne Wolken");
    if (w.regen > 0.3) gesehen = true;
    vor = w;
  }
  assert.ok(gesehen, "in sechs Stunden regnet es mindestens einmal");
});

test("Blitze nur im Gewitter, mit Abstand, weit weg vom Haus; jeder Browser bekommt dieselben", () => {
  let n = 0;
  while (!schauer(n)?.gewitter) n += 1;
  const s = schauer(n);
  const b = blitzeZwischen(s, s.ab, s.bis);
  assert.ok(b.length >= 10, `${b.length} Blitze`);
  for (let i = 1; i < b.length; i += 1) assert.ok(b[i].um - b[i - 1].um >= 5000);
  for (const x of b) assert.ok(x.weit >= 180 && Math.hypot(x.x, x.z) > 170);
  assert.deepEqual(blitzeZwischen(s, s.ab, s.bis), b);
  // ein Ausschnitt liefert genau die Blitze darin
  const mitte = blitzeZwischen(s, b[3].um, b[5].um);
  assert.deepEqual(mitte.map((x) => x.um), [b[3].um, b[4].um, b[5].um]);
  let r = 0;
  while (!schauer(r) || schauer(r).gewitter) r += 1;
  assert.deepEqual(blitzeZwischen(schauer(r), 0, Infinity), [], "leichter Regen ohne Blitze");
});
