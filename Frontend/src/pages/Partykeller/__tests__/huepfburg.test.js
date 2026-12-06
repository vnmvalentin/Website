// npm test -- Partykeller — Runde 71 (3.12.2026): Hüpfburg federt wie echt (Nutzer: „wirklich bouncy“) — Einsinken,
// Schwung mit der Leertaste, Abklingen ohne, Katapult durch harte Landungen daneben.
import { test } from "node:test";
import assert from "node:assert/strict";
import { HUEPFEN, einsinken, huepfFlug, huepfStand, katapult, naechsteHoehe } from "../huepfburg.js";

test("Schwung: von Mal zu Mal höher bis zur Obergrenze, ohne Taste zurück auf die Grundhöhe", () => {
  let h = HUEPFEN.basis;
  const hoehen = [h];
  for (let i = 0; i < 8; i += 1) hoehen.push((h = naechsteHoehe(h, true)));
  for (let i = 1; i < hoehen.length; i += 1) assert.ok(hoehen[i] >= hoehen[i - 1] && hoehen[i] <= HUEPFEN.max);
  assert.ok(hoehen[4] >= HUEPFEN.max - 1e-9, `nach vier Hüpfern mit Schwung oben: ${hoehen.map((x) => x.toFixed(2))}`);
  assert.ok(hoehen[1] > HUEPFEN.basis * 1.6, "schon der erste Schwung ist deutlich höher");
  let n = 0;
  while (h > HUEPFEN.basis + 1e-9 && n < 10) {
    h = naechsteHoehe(h, false);
    n += 1;
  }
  assert.ok(n <= 4, `ohne Taste nach ${n} Hüpfern wieder auf der Grundhöhe`);
  assert.equal(naechsteHoehe(HUEPFEN.basis, false), HUEPFEN.basis);
});

test("Bahn: Flug bis zur Höhe, Landung bei 0, Einsinken, dann fertig — stetig", () => {
  for (const h of [HUEPFEN.basis, 2, HUEPFEN.max]) {
    const s = { ab: 10, h };
    const flug = huepfFlug(h);
    const e = einsinken(h);
    let vor = huepfStand(s, 10).y;
    let tiefst = 0;
    let hoechst = 0;
    for (let t = 10; t < 10 + flug + e.dauer - 1e-6; t += 0.002) {
      const st = huepfStand(s, t);
      assert.ok(!st.fertig, `h ${h}: bei ${(t - 10).toFixed(3)} s noch nicht fertig`);
      assert.ok(Math.abs(st.y - vor) < 0.06, `h ${h}: kein Sprung in der Bahn bei ${(t - 10).toFixed(3)} s`);
      vor = st.y;
      tiefst = Math.min(tiefst, st.y);
      hoechst = Math.max(hoechst, st.y);
      assert.ok(st.quetsch >= 0 && st.quetsch <= 1 + 1e-9);
    }
    assert.ok(Math.abs(hoechst - h) < 0.01, `h ${h}: Scheitel ${hoechst}`);
    assert.ok(tiefst < -0.05 && tiefst >= -HUEPFEN.tief[1] - 1e-9, `h ${h}: sinkt ein (${tiefst})`);
    assert.equal(huepfStand(s, 10 + flug + e.dauer + 0.01).fertig, true);
  }
  // je höher, desto tiefer und länger
  assert.ok(einsinken(HUEPFEN.max).tief > einsinken(HUEPFEN.basis).tief);
  assert.ok(huepfFlug(HUEPFEN.max) > 1.5 && huepfFlug(HUEPFEN.basis) < 0.75, "oben hängt man lange, unten ist es ein schneller Hüpfer");
});

test("Bahn aus der Höhe y0 (Meldung kommt mitten im Hüpfer) und Fall durch die Öffnung hinaus", () => {
  const s = { ab: 0, h: 2.5, y0: 0.4 };
  assert.ok(Math.abs(huepfStand(s, 0).y - 0.4) < 1e-9, "beginnt dort, wo man gerade ist");
  // hinaus: unter den Füßen liegt der Hof, 0,32 m tiefer — man fällt bis dorthin, ohne einzusinken
  const flug = huepfFlug(2.5, 0.4);
  const draussen = huepfStand({ ab: 0, h: 2.5, y0: 0.4 }, flug + 0.02, -0.32);
  assert.ok(draussen.y < 0 && draussen.y > -0.32 && draussen.luft);
  const unten = huepfStand({ ab: 0, h: 2.5, y0: 0.4 }, flug + 0.5, -0.32);
  assert.equal(unten.fertig, true);
  assert.equal(unten.y, -0.32);
});

test("Katapult: nur bei harter Landung in der Nähe, je näher und höher, desto mehr", () => {
  const K = HUEPFEN.katapult;
  assert.equal(katapult(K.ab - 0.1, 0.2), 0, "zu niedrig gelandet");
  assert.equal(katapult(4, K.r + 0.1), 0, "zu weit weg");
  assert.ok(katapult(4, 0.3) > katapult(4, 1.2));
  assert.ok(katapult(4, 0.5) > katapult(2, 0.5));
  assert.ok(katapult(HUEPFEN.max, 0) <= K.max);
  assert.ok(naechsteHoehe(HUEPFEN.basis, false, katapult(4, 0.4)) > 1.5, "daneben gelandet → man fliegt mit hoch");
});
