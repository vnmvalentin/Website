// npm test -- Partykeller — Festtagsdeko (Runde 69, 3.12.2026): den ganzen Dezember Weihnachten mit Schnee, den ganzen
// Oktober Halloween, nach dem Kalender in deutscher Zeit; jedes Modell gibt es im Bausatz, nichts steht im Bällebad,
// auf dem Dach nichts in einem anderen Hindernis.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { FESTE, HALLOWEEN, ORTE, SCHNEE, SCHNEEDECKEN, WEIHNACHTEN, dachRechtecke, festHindernisse, festWetter, festtagBei, kellerRechtecke, monatInBerlin, ortBoden } from "../festtage.js";
import { BRUECKE, DACH, DACH_HINDERNISSE, EMPORE, EMPORE2, KABINE, KABINEN, STEG, UG } from "../ebenen.js";
import { BAD_AUSSEN } from "../baellebad.js";

/** Namen aller Knoten einer GLB-Datei (aus dem JSON-Block am Anfang). */
function knoten(pfad) {
  const b = fs.readFileSync(fileURLToPath(new URL(pfad, import.meta.url)));
  assert.equal(b.toString("utf8", 0, 4), "glTF");
  const laenge = b.readUInt32LE(12);
  const json = JSON.parse(b.toString("utf8", 20, 20 + laenge));
  return new Set((json.nodes || []).map((n) => n.name));
}

test("Fest nach dem Kalender in deutscher Zeit: Monatsgrenzen um Mitternacht in Berlin, nicht in UTC", () => {
  // 30.11. 23:00 UTC = 1.12. 0:00 in Berlin (Winterzeit)
  assert.equal(festtagBei(Date.UTC(2026, 10, 30, 23, 0)), "weihnachten");
  assert.equal(festtagBei(Date.UTC(2026, 10, 30, 22, 59)), null);
  // 31.12. 23:00 UTC = 1.1. 0:00 in Berlin
  assert.equal(festtagBei(Date.UTC(2026, 11, 31, 22, 59)), "weihnachten");
  assert.equal(festtagBei(Date.UTC(2026, 11, 31, 23, 0)), null);
  // 30.9. 22:00 UTC = 1.10. 0:00 in Berlin (Sommerzeit)
  assert.equal(festtagBei(Date.UTC(2026, 8, 30, 21, 59)), null);
  assert.equal(festtagBei(Date.UTC(2026, 8, 30, 22, 0)), "halloween");
  // 31.10. 23:00 UTC = 1.11. 0:00 in Berlin (die Uhr ist am 25.10. auf Winterzeit gesprungen)
  assert.equal(festtagBei(Date.UTC(2026, 9, 31, 22, 59)), "halloween");
  assert.equal(festtagBei(Date.UTC(2026, 9, 31, 23, 0)), null);
  // Mitte der übrigen Monate: nichts
  for (let m = 0; m < 12; m += 1) {
    const f = festtagBei(Date.UTC(2027, m, 15, 12, 0));
    assert.equal(f, m + 1 === FESTE.weihnachten ? "weihnachten" : m + 1 === FESTE.halloween ? "halloween" : null, `Monat ${m + 1}`);
    assert.equal(monatInBerlin(Date.UTC(2027, m, 15, 12, 0)), m + 1);
  }
  assert.equal(festtagBei(NaN), null);
  assert.equal(festtagBei(undefined), null);
});

test("Wetter im Dezember: Schnee statt Regen, kein Gewitter; sonst unverändert und ohne Schnee", () => {
  const schauer = { regen: 0.8, wolken: 0.9, gewitter: true, schauer: true };
  const w = festWetter(schauer, "weihnachten");
  assert.equal(w.regen, 0);
  assert.equal(w.gewitter, false);
  assert.equal(w.wolken, 0.9);
  assert.ok(Math.abs(w.schnee - (SCHNEE.grund + SCHNEE.schauer * 0.8)) < 1e-9);
  // ohne Schauer schneit es leicht, im dichtesten Schauer höchstens 1
  assert.equal(festWetter({ regen: 0, wolken: 0.2, gewitter: false }, "weihnachten").schnee, SCHNEE.grund);
  assert.equal(festWetter({ regen: 1, wolken: 1, gewitter: true }, "weihnachten").schnee, 1);
  for (const fest of ["halloween", null]) {
    const o = festWetter(schauer, fest);
    assert.deepEqual(o, { ...schauer, schnee: 0 });
  }
  // das Wetter von ../wetter.js bleibt unberührt
  assert.equal(schauer.regen, 0.8);
});

test("Jedes Modell gibt es im Bausatz; jedes Stück hat Lage, Größe und Platzbedarf", () => {
  const sets = [
    [WEIHNACHTEN, "WX_", knoten("../../../../public/media/partykeller/festtage/weihnachten.glb")],
    [HALLOWEEN, "HW_", knoten("../../../../public/media/stream3d/halloween/halloween.glb")],
  ];
  for (const [liste, praefix, namen] of sets) {
    assert.deepEqual(Object.keys(liste).sort(), [...ORTE].sort());
    for (const ort of ORTE) {
      assert.ok(liste[ort].length > 0, ort);
      for (const d of liste[ort]) {
        const wer = `${ort} ${d.m} ${d.x}/${d.z}`;
        assert.ok(namen.has(praefix + d.m), `${wer}: kein Knoten ${praefix}${d.m}`);
        assert.ok(Number.isFinite(d.x) && Number.isFinite(d.z), wer);
        assert.ok((d.h > 0) !== (d.s > 0), `${wer}: entweder h oder s`);
        assert.ok(Number.isFinite(d.rot), wer);
        assert.ok(d.r >= 0 && d.r < 2, wer);
        if (d.y !== undefined) assert.ok(Number.isFinite(d.y), wer);
      }
    }
  }
  // Schnee auf Dächern: nur draußen, mit Maßen
  for (const s of SCHNEEDECKEN) {
    assert.ok(["strasse", "wiese"].includes(s.ort));
    assert.ok(s.b > 0.5 && s.t > 0.5 && s.oben > 2, JSON.stringify(s));
  }
});

test("Hindernisse: nur was im Weg steht; im Hof nichts im Bällebad; auf dem Dach innerhalb der Terrasse und frei", () => {
  for (const fest of ["weihnachten", "halloween"]) {
    const liste = fest === "weihnachten" ? WEIHNACHTEN : HALLOWEEN;
    for (const ort of ORTE) assert.equal(festHindernisse(fest, ort).length, liste[ort].filter((d) => d.r > 0).length);
    // Hof: Bad samt Kissenrand (Strang B) bleibt frei, mit Platz für den Blob
    for (const k of festHindernisse(fest, "hof").concat(liste.hof.map((d) => ({ x: d.x, z: d.z, r: 0.2 })))) {
      const dx = Math.max(BAD_AUSSEN.x0 - k.x, 0, k.x - BAD_AUSSEN.x1);
      const dz = Math.max(BAD_AUSSEN.z0 - k.z, 0, k.z - BAD_AUSSEN.z1);
      assert.ok(Math.hypot(dx, dz) > k.r + 0.45, `${fest}: ${k.x}/${k.z} am Bällebad`);
    }
    // Dach: jedes Stück auf der Terrasse; die Rechtecke (mit 0,3 m Luft) in keinem anderen Hindernis
    for (const d of liste.dach) assert.ok(d.x - d.r > DACH.x0 && d.x + d.r < DACH.x1 && d.z - d.r > DACH.z0 && d.z + d.r < DACH.z1, `${fest}: ${d.m} außerhalb`);
    for (const r of dachRechtecke(fest)) {
      assert.equal(r.fest, true);
      for (const h of DACH_HINDERNISSE.filter((x) => !x.fest)) {
        const ueber = r.x0 < h.x1 && r.x1 > h.x0 && r.z0 < h.z1 && r.z1 > h.z0;
        assert.ok(!ueber, `${fest}: ${JSON.stringify(r)} in ${JSON.stringify(h)}`);
      }
    }
  }
  assert.deepEqual(festHindernisse(null, "saal"), []);
  assert.deepEqual(dachRechtecke(null), []);
  assert.equal(ortBoden("dach"), DACH.hoch);
  assert.equal(ortBoden("wiese"), 0);
});

test("Saal: was unter Empore, Steg, Brücke oder der zweiten VIP-Fläche steht, endet unter deren Boden (Runde 73)", () => {
  // (der Baum in der Ecke neben der Fotobox war 4,4 m hoch und stach mit dem Stern durch den Boden der VIP-Etage)
  const UNTERKANTE = EMPORE.hoch - 0.16; // Boden der Empore: 16 cm dick (scene/oben3d.js BODEN_D)
  const decken = [EMPORE, EMPORE2, STEG, BRUECKE];
  for (const fest of [WEIHNACHTEN, HALLOWEEN]) {
    for (const d of fest.saal || []) {
      const drunter = decken.some((r) => d.x + d.r > r.x0 && d.x - d.r < r.x1 && d.z + d.r > r.z0 && d.z - d.r < r.z1);
      if (!drunter) continue;
      assert.ok((d.y ?? 0) + d.h <= UNTERKANTE - 0.1, `${d.m} bei ${d.x}/${d.z}: ${(d.y ?? 0) + d.h} m, Boden darüber ab ${UNTERKANTE} m`);
    }
  }
});

test("Karaoke-Kabinen: Schmuck in der Ecke hinten links, nicht vor dem Bildschirm, nicht auf den Sofas, Tür frei (Runde 73)", () => {
  const S = KABINE.schirm;
  const schirmUnten = S.y - S.h / 2 - 0.08; // Unterkante des Rahmens (scene/keller3d.js: Rahmen 8 cm breiter)
  assert.equal(ortBoden("keller"), UG.hoch);
  for (const [name, fest, liste] of [["weihnachten", "weihnachten", WEIHNACHTEN], ["halloween", "halloween", HALLOWEEN]]) {
    assert.equal(liste.keller.length % KABINEN.length, 0, name);
    const rechtecke = kellerRechtecke(fest);
    assert.equal(rechtecke.length, KABINEN.length);
    KABINEN.forEach((k, i) => {
      const cx = (k.x0 + k.x1) / 2;
      const sofaAb = (k.z0 + k.z1) / 2 + 0.6 - 2.2; // Sofas: 4,4 m lang, Mitte 0,6 m vor der Kabinenmitte
      const drin = liste.keller.filter((d) => d.x > k.x0 && d.x < k.x1 && d.z > k.z0 && d.z < k.z1);
      assert.equal(drin.length, liste.keller.length / KABINEN.length, `${name} ${k.name}`);
      for (const d of drin) {
        const wer = `${name} ${k.name} ${d.m}`;
        const halb = d.r;
        assert.ok(d.r > 0, `${wer}: ohne Breite`);
        // in der Kabine, unter der Decke (mit Luft für Stern und Kerzen)
        assert.ok(d.x - halb > k.x0 && d.z - halb > k.z0, `${wer}: in der Wand`);
        assert.ok(d.h <= KABINE.hoch - 0.9, `${wer}: zu hoch`);
        // nicht vor dem Bildschirm (darunter nur, was niedriger ist als sein Rahmen)
        if (d.x + halb > cx - S.b / 2 - 0.08) assert.ok(d.h < schirmUnten - 0.1, `${wer}: vor dem Bildschirm`);
        // nicht auf dem Sofa an der linken Wand
        assert.ok(d.z + halb < sofaAb, `${wer}: auf dem Sofa`);
        // ganz im Hindernis (samt Rand für die Figur)
        const r = rechtecke[i];
        assert.ok(d.x + halb + 0.3 <= r.x1 && d.z + halb + 0.3 <= r.z1, `${wer}: ragt aus dem Hindernis`);
      }
      // das Hindernis: hinter den Wänden zu (niemand wird zur Wand hin geschoben), Tür und Mitte vor dem Bildschirm frei
      const r = rechtecke[i];
      assert.equal(r.fest, true);
      assert.ok(r.x0 < k.x0 && r.z0 < k.z0, `${k.name}: nicht bis hinter die Wand`);
      assert.ok(r.z1 < k.z1 - 3, `${k.name}: reicht zur Tür`);
      assert.ok(r.x1 < cx - 1, `${k.name}: steht vor dem Bildschirm`);
      assert.ok(r.x1 < k.tuer - KABINE.tuerBreit / 2, `${k.name}: vor der Tür`);
      // (die Bank des Sofas beginnt 0,3 m nach seinem Anfang: wer dort steht, soll nicht weggeschoben werden)
      assert.ok(r.z1 <= sofaAb + 0.3, `${k.name}: reicht auf die Bank`);
    });
  }
  assert.deepEqual(kellerRechtecke(null), []);
});
