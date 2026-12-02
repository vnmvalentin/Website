// npm test -- Partykeller — Runde 25 (ebenen.js): Treppe, Empore, Dachterrasse — Höhe und Wechsel der Ebene.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DACH, DACH_HINDERNISSE, EBENE, EMPORE, EMPORE_HINDERNISSE, OBEN, TREPPE, VIP_SOFAS, VIP_TISCHE, VIP_RAEUME, amTreppenfuss, begrenzeOben, ebeneHoch, sofaFlaeche, vipRaumBei, vipTuerZ } from "../ebenen.js";

test("Höhe: Saal 0, Empore und Dach fest, die Treppe steigt gleichmäßig und endet auf Höhe der Empore", () => {
  assert.equal(ebeneHoch(EBENE.saal, 0), 0);
  assert.equal(ebeneHoch(EBENE.empore, 0), EMPORE.hoch);
  assert.equal(ebeneHoch(EBENE.dach, 9), DACH.hoch);
  assert.equal(ebeneHoch(EBENE.treppe, TREPPE.unten), 0);
  assert.equal(ebeneHoch(EBENE.treppe, TREPPE.oben + 0.45), EMPORE.hoch);
  assert.equal(ebeneHoch(EBENE.treppe, TREPPE.oben), EMPORE.hoch, "der Absatz liegt auf Höhe der Empore");
  const mitte = ebeneHoch(EBENE.treppe, (TREPPE.unten + TREPPE.oben + 0.45) / 2);
  assert.ok(Math.abs(mitte - EMPORE.hoch / 2) < 1e-9);
});

test("Treppe: unten zurück in den Saal, oben auf die Empore — und von dort nur über den Absatz wieder hinunter", () => {
  const x = (OBEN[1].x0 + OBEN[1].x1) / 2;
  assert.equal(amTreppenfuss(x, TREPPE.unten + 0.1), true);
  assert.equal(amTreppenfuss(OBEN[1].x0 - 1, TREPPE.unten + 0.1), false, "neben der Treppe nicht");
  assert.equal(begrenzeOben(EBENE.treppe, x, 5).ebene, EBENE.treppe);
  assert.equal(begrenzeOben(EBENE.treppe, x, TREPPE.unten + 0.3).ebene, EBENE.saal);
  assert.equal(begrenzeOben(EBENE.treppe, x, TREPPE.oben + 0.2).ebene, EBENE.empore);
  // seitlich von der Treppe geht es nicht herunter
  assert.equal(begrenzeOben(EBENE.treppe, 10, 5).x, OBEN[1].x0);
  // Empore: am Geländer ist Schluss; nach vorn nur in der Breite der Treppe
  // (bei x 10 statt 5: seit 27.11.2026 liegt die gläserne VIP-Tanzfläche bei x ±3,1 — x 5 wäre näher an ihr)
  assert.equal(begrenzeOben(EBENE.empore, 10, 0).x, OBEN[2][0].x0);
  // die gläserne VIP-Tanzfläche hängt über den Pfad an der Brücke; an ihrem Rand ist Schluss
  for (const [x, z] of [[0, 10], [0, 6.5], [2.5, 5]]) assert.deepEqual(begrenzeOben(EBENE.empore, x, z), { x, z, ebene: EBENE.empore });
  assert.equal(begrenzeOben(EBENE.empore, 0, 3.0).z, 4.8, "zur großen Tanzfläche hin ist am Geländer Schluss");
  assert.equal(begrenzeOben(EBENE.empore, 1.5, 9.5).x, 0.7, "neben dem Pfad geht es nicht hinunter");
  // vor der Empore beginnt der Steg: daneben wird man auf ihn geschoben, nicht in die Luft
  const vorn = begrenzeOben(EBENE.empore, 16.5, 9);
  assert.deepEqual([vorn.ebene, vorn.x, vorn.z], [EBENE.empore, 15.3, 9]);
  // über Steg und Brücke kommt man zur zweiten VIP-Fläche über den Sofas — alles hängt zusammen
  for (const [x, z] of [[14.5, 8], [14.5, 12], [0, 12.2], [-15.4, 12.2], [-17, 5], [-17, -8]]) assert.deepEqual(begrenzeOben(EBENE.empore, x, z), { x, z, ebene: EBENE.empore });
  const ueberlappt = (a, b) => a.x0 <= b.x1 && b.x0 <= a.x1 && a.z0 <= b.z1 && b.z0 <= a.z1;
  OBEN[2].slice(1).forEach((r, i) => assert.ok(OBEN[2].some((s) => s !== r && ueberlappt(r, s)), `Fläche ${i + 1} hängt an einer anderen`));
  // (bei x −10: in der Mitte hängt seit 27.11.2026 der gläserne Pfad zur VIP-Tanzfläche an der Brücke)
  assert.equal(begrenzeOben(EBENE.empore, -10, 9).z, 11.5, "von der Brücke geht es nicht in den Saal hinunter");
  assert.ok(EMPORE.hoch > 3);
  assert.equal(begrenzeOben(EBENE.empore, x, TREPPE.oben + 0.42).ebene, EBENE.treppe);
  // kein Flattern am oberen Ende: wer gerade auf die Empore kam, bleibt dort
  const oben = begrenzeOben(EBENE.treppe, x, TREPPE.oben + 0.29);
  assert.equal(begrenzeOben(oben.ebene, oben.x, oben.z).ebene, EBENE.empore);
});

test("Dach: innerhalb des Decks, um die Aufbauten herum; wer drinnen landet, wird hinausgeschoben", () => {
  assert.deepEqual(begrenzeOben(EBENE.dach, 0, 10), { x: 0, z: 10, ebene: EBENE.dach });
  assert.equal(begrenzeOben(EBENE.dach, 0, 0).z, OBEN[3].z0, "nicht über die Luke");
  for (const r of DACH_HINDERNISSE) {
    const p = begrenzeOben(EBENE.dach, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2);
    assert.ok(p.x <= r.x0 || p.x >= r.x1 || p.z <= r.z0 || p.z >= r.z1, "nicht im Hindernis");
  }
  assert.ok(OBEN[3].x0 > DACH.x0 && OBEN[3].x1 < DACH.x1 && OBEN[3].z0 > DACH.z0 && OBEN[3].z1 < DACH.z1);
});

test("VIP-Möbel: niemand steht in Sofas oder Tischen, Treppe und Durchgänge bleiben frei", () => {
  assert.equal(EMPORE_HINDERNISSE.length, 2, "je Sitzgruppe eine Sperrfläche (die VIP-Räume brauchen keine: dort ist der Platz vor den Möbeln die Fläche selbst)");
  assert.ok(VIP_TISCHE.length >= 2);
  const frei = (p) => EMPORE_HINDERNISSE.every((r) => p.x <= r.x0 || p.x >= r.x1 || p.z <= r.z0 || p.z >= r.z1);
  const drin = (p) => OBEN[2].some((f) => p.x >= f.x0 && p.x <= f.x1 && p.z >= f.z0 && p.z <= f.z1);
  for (const r of EMPORE_HINDERNISSE) {
    const p = begrenzeOben(EBENE.empore, Math.max(-19.2, Math.min(19.2, (r.x0 + r.x1) / 2)), (r.z0 + r.z1) / 2);
    assert.ok(frei(p), "aus dem Möbel hinausgeschoben");
    assert.ok(drin(p), "und dabei auf der Fläche geblieben");
  }
  // mitten auf dem Sofa an der Wand: man landet davor, nicht dahinter
  assert.ok(begrenzeOben(EBENE.empore, 19.1, -2.6).x < 18.9);
  // oben an der Treppe und am Geländer entlang kommt man durch
  for (const [x, z] of [[18.4, 3.2], [18.4, 2.0], [14.5, -2.6], [14.5, -6.5], [-16.5, -6], [-16.5, 1.6], [-17, 9]]) assert.deepEqual(begrenzeOben(EBENE.empore, x, z), { x, z, ebene: EBENE.empore });
  // Sofas stehen auf ihrer Fläche und nicht ineinander
  const flaechen = VIP_SOFAS.map(sofaFlaeche);
  flaechen.forEach((a, i) => flaechen.forEach((b, j) => i < j && assert.ok(a.x1 <= b.x0 || b.x1 <= a.x0 || a.z1 <= b.z0 || b.z1 <= a.z0, `Sofa ${i} und ${j} überschneiden sich`)));
});

test("VIP-Räume im Anbau: hinter der Saalwand, durch die Tür erreichbar, man bleibt im eigenen Zimmer", () => {
  VIP_RAEUME.raeume.forEach((r, i) => {
    const zc = vipTuerZ(r);
    // vom Rand der VIP-Fläche durch die Tür bis tief ins Zimmer: jeder Schritt bleibt, wo er ist
    // (im roten Zimmer bis vors Bett — es ist seit 27.11.2026 3 m lang)
    const bis = r.id === "rot" ? VIP_RAEUME.bett.x1 + 0.5 : -23.5;
    for (let x = -19.2; x >= bis; x -= 0.25) {
      const p = begrenzeOben(EBENE.empore, x, zc);
      assert.ok(Math.abs(p.x - x) < 1e-9 && Math.abs(p.z - zc) < 1e-9, `${r.id}: bei x ${x} verschoben`);
    }
    assert.equal(vipRaumBei(-22, zc, EBENE.empore), i);
    assert.equal(vipRaumBei(-22, zc, EBENE.saal), -1, "nur auf Höhe der Empore");
    // gegen die Trennwand gelaufen: man bleibt im eigenen Zimmer
    const an = begrenzeOben(EBENE.empore, -22, r.z1 + 0.05);
    assert.equal(vipRaumBei(an.x, an.z, EBENE.empore), i);
    assert.ok(an.z < r.z1);
  });
  // neben den Türen ist Wand: wer dort hineinläuft, bleibt auf der VIP-Fläche
  assert.equal(begrenzeOben(EBENE.empore, -19.45, -5.5).x, -19.2); // (ein Schritt gegen die Wand)
  // die Räume liegen hinter der Saalwand (x = −20) und vor der Mauer des Hofs (z = 3,1)
  assert.ok(VIP_RAEUME.x1 < -20 && VIP_RAEUME.raeume.at(-1).z1 + 0.2 < 3.1);
});
