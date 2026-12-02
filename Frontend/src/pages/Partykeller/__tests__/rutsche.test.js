// Rutsche (Runde 37): Start auf der Dachterrasse, über das Dach (nie hinein), über den Hof in den Pool; Zeiten wie im
// Server; die Wendel steht über dem Becken.
import { test } from "node:test";
import assert from "node:assert/strict";
import { RUTSCHE, RUTSCHE_TURM, rutscheBahn, rutscheDauer, rutscheStand } from "../rutsche.js";
import { DACH } from "../ebenen.js";
import { HOF, POOL } from "../aussen.js";

test("Wie im Server: Start, Nähe, Landung, Dauer (Backend keller.js RUTSCHE)", () => {
  assert.deepEqual(RUTSCHE, { start: { x: -7.2, z: 5.85 }, nah: 2.4, landung: { x: -37.1, z: 6.3 } });
  assert.equal(Math.round((rutscheDauer() * 1000) / 10) * 10, 11860, "Backend keller.js RUTSCHE.ms gleich halten");
});

test("Start auf der Dachterrasse, Landung im Pool; die Wendel steht über dem Becken", () => {
  assert.ok(RUTSCHE.start.x > DACH.x0 && RUTSCHE.start.z > DACH.z0 && RUTSCHE.start.z < DACH.z1);
  const P = POOL;
  const imPool = (x, z) => x > P.x0 + 0.5 && x < P.x1 - 0.5 && z > P.z0 + 0.5 && z < P.z1 - 0.5;
  assert.ok(imPool(RUTSCHE.landung.x, RUTSCHE.landung.z));
  assert.ok(imPool(RUTSCHE_TURM.x, RUTSCHE_TURM.z), "der Turm steht im Becken");
  const ende = rutscheStand(rutscheDauer() - 0.001);
  assert.ok(imPool(ende.pos[0], ende.pos[2]) && ende.pos[1] < 1, "unten im Wasser");
  assert.ok(Math.hypot(ende.pos[0] - RUTSCHE.landung.x, ende.pos[2] - RUTSCHE.landung.z) < 1, "der Server stellt einen dort hin, wo die Bahn endet");
});

test("Nie durch Dach, Brüstung oder Hofmauer; im Hof bleibt sie über den Köpfen, bis sie im Wasser ist", () => {
  const b = rutscheBahn();
  for (const [x, y, z] of b.pos) {
    if (Math.abs(x) < 20.2 && Math.abs(z) < 14.2) assert.ok(y > 10.3, `durchs Dach bei ${x.toFixed(1)}, ${y.toFixed(2)}`);
    assert.ok(x > HOF.x0 + 0.5 && z > HOF.z0 && z < HOF.z1, `außerhalb des Hofs bei ${x.toFixed(1)}, ${z.toFixed(1)}`);
    // über dem Hof (nicht im Becken) mindestens 3 m hoch: darunter laufen Leute
    const ueberBecken = x > POOL.x0 && x < POOL.x1 && z > POOL.z0 && z < POOL.z1;
    if (x < -20.2 && !ueberBecken) assert.ok(y > 3, `zu tief über dem Hof bei ${x.toFixed(1)}, ${z.toFixed(1)}: ${y.toFixed(2)}`);
  }
  // keine Sprünge, und es geht nur bergab
  for (let i = 1; i < b.n; i += 1) {
    assert.ok(b.pos[i][1] <= b.pos[i - 1][1] + 1e-6, `bergauf bei ${i}`);
    assert.ok(Math.hypot(b.pos[i][0] - b.pos[i - 1][0], b.pos[i][1] - b.pos[i - 1][1], b.pos[i][2] - b.pos[i - 1][2]) < 0.3);
  }
  assert.ok(b.lang > 60, `schön lang (Nutzer): ${b.lang.toFixed(0)} m`);
  assert.ok(Math.max(...b.v) < 10, "nicht schneller als 36 km/h");
});
