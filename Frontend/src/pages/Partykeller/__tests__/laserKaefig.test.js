// Laserkäfig (30.11.2026, Nutzer: „großer Ring am Boden um den Tanzfloor … von einem delayed Laserkäfig“): Springt der
// Takt mitten im Käfig zurück (neues Lied, anderes Tempo) oder geht die Musik aus, macht er dort weiter, wo er war —
// vorher lag sein Startschlag dann weit in der Zukunft, der Ring glühte minutenlang, und der Käfig kam viel später.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { baueLaserKaefig } from "../scene/laserKaefig.js";

const FARBE = new THREE.Color("#ff3f9e");

function aufbau() {
  const gruppe = new THREE.Group();
  const k = baueLaserKaefig({ gruppe, low: true, flaeche: { x0: -6.5, x1: 6.5, z0: -7.6, z1: 2.8 }, hoehe: 9.5 });
  const [strahlen, schiene] = k.spaeter;
  // ein Bild: uhr = { spielt, takt, zeit }
  const bild = (uhr) => k.update(1 / 60, uhr, 0.5, FARBE, FARBE, 1, null);
  return { k, strahlen, schiene, bild };
}

test("Neues Lied mitten im Käfig: kein langes Warten mit glühendem Ring, er läuft weiter und endet", () => {
  const { k, schiene, strahlen, bild } = aufbau();
  // 150 Schläge je Minute → 2,5 Schläge je Sekunde; Lied läuft seit 400 Schlägen
  let takt = 400.3;
  let zeit = 100;
  k.start({ spielt: true, takt, zeit });
  const schritt = (s, sprung = 0) => {
    takt += s * 2.5 + sprung;
    zeit += s;
    bild({ spielt: true, takt, zeit });
  };
  for (let i = 0; i < 60 * 3; i += 1) schritt(1 / 60); // 3 s: 7,5 Schläge
  assert.equal(strahlen.visible, true);
  // Liedwechsel: der Takt beginnt wieder bei 0 (eigentlich kurz davor)
  takt = -0.4;
  schritt(1 / 60);
  assert.equal(k.aktiv, true);
  assert.equal(strahlen.visible, true, "die Strahlen bleiben an — kein Warten bis Schlag 400 des neuen Lieds");
  // nach höchstens 36 Schlägen insgesamt ist er fertig — nicht erst Minuten später
  let bilder = 0;
  while (k.aktiv && bilder < 60 * 20) {
    schritt(1 / 60);
    bilder += 1;
  }
  assert.equal(k.aktiv, false, "der Käfig endet");
  assert.ok(bilder / 60 < 36 / 2.5, `endet nach ${(bilder / 60).toFixed(1)} s`);
  assert.equal(schiene.visible, false, "der Ring ist weg");
});

test("Tempo langsamer gestellt (Takt springt zurück): dasselbe", () => {
  const { k, schiene, bild } = aufbau();
  let takt = 300.2;
  let zeit = 10;
  k.start({ spielt: true, takt, zeit });
  for (let i = 0; i < 60; i += 1) bild({ spielt: true, takt: (takt += 2.5 / 60), zeit: (zeit += 1 / 60) });
  // DJ stellt von 150 auf 140: der Takt, aus derselben Zeit gerechnet, ist 20 Schläge weniger
  takt -= 20;
  let bilder = 0;
  while (k.aktiv && bilder < 60 * 30) {
    bild({ spielt: true, takt: (takt += 140 / 60 / 60), zeit: (zeit += 1 / 60) });
    bilder += 1;
  }
  assert.equal(k.aktiv, false);
  assert.ok(bilder / 60 < 36 / (140 / 60), `endet nach ${(bilder / 60).toFixed(1)} s`);
  assert.equal(schiene.visible, false);
});

test("Musik geht mitten im Käfig aus: er läuft an der eigenen Uhr weiter und endet", () => {
  const { k, bild } = aufbau();
  let takt = 50.5;
  let zeit = 0;
  k.start({ spielt: true, takt, zeit });
  for (let i = 0; i < 120; i += 1) bild({ spielt: true, takt: (takt += 2.5 / 60), zeit: (zeit += 1 / 60) });
  let bilder = 0;
  // ohne Musik ist der Takt der Technik die halbe Uhrzeit — ein ganz anderer Wert
  while (k.aktiv && bilder < 60 * 30) {
    zeit += 1 / 60;
    bild({ spielt: false, takt: zeit * 0.5, zeit });
    bilder += 1;
  }
  assert.equal(k.aktiv, false);
  assert.ok(bilder / 60 < 36 / 2.5);
});

test("Ohne Sprung: wie bisher — der Käfig beginnt auf dem nächsten Schlag und dauert 36 Schläge", () => {
  const { k, strahlen, bild } = aufbau();
  let takt = 10.6;
  let zeit = 0;
  k.start({ spielt: true, takt, zeit });
  bild({ spielt: true, takt, zeit });
  assert.equal(strahlen.visible, false, "wartet auf Schlag 11");
  let bilder = 0;
  while (k.aktiv && bilder < 60 * 30) {
    bild({ spielt: true, takt: (takt += 2.5 / 60), zeit: (zeit += 1 / 60) });
    bilder += 1;
  }
  const schlaege = (bilder / 60) * 2.5;
  assert.ok(schlaege > 36 && schlaege < 37.6, `${schlaege.toFixed(1)} Schläge`);
});
