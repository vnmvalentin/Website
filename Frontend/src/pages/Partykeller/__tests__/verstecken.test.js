// npm test -- Partykeller — Runde 59 (verstecken.js): Lichtkegel, Rollen, Stand, Uhr; die Startplätze liegen frei
// (nicht im Bierpong-Tisch, nicht in der Umkleide, nicht vor der Wand) und im Saal.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LAMPE, TAFEL, VERSTECK, imKegel, laeuft, mutigster, restSek, rolle, stand, uhr } from "../verstecken.js";
import { PONG, TISCH } from "../bierpong.js";
import { UMKLEIDE } from "../fotobox.js";
import { begehbar, zoneBei } from "../aussen.js";

test("Lichtkegel: vorn ja, hinten/zu weit/zu schräg nein; Neigung zählt", () => {
  // Lampe bei (0, 1.5, 0), Blick nach +z, waagrecht
  assert.ok(imKegel(0, 1.5, 0, 0, 0, 0, 1.5, 5) > 0);
  assert.equal(imKegel(0, 1.5, 0, 0, 0, 0, 1.5, -5), -1);
  assert.equal(imKegel(0, 1.5, 0, 0, 0, 0, 1.5, VERSTECK.finden.weit + 2), -1, "zu weit");
  assert.ok(imKegel(0, 1.5, 0, 0, 0, 0, 1.5, 15) > 0, "15 m quer durch den Saal (Runde 70)");
  assert.equal(imKegel(0, 1.5, 0, 0, 0, 3, 1.5, 5), -1, "gut 31° daneben");
  assert.ok(imKegel(0, 1.5, 0, 0, 0, 1, 1.5, 5) > 0, "gut 11° daneben");
  // nach unten geneigt: eine Figur am Boden vor einem
  assert.ok(imKegel(0, 1.5, 0, 0, -0.3, 0, 0.3, 4) > 0);
  assert.equal(imKegel(0, 1.5, 0, 0, 0.5, 0, 0.3, 4), -1, "Lampe zur Decke");
  // r wie bei den Figuren: π/2 = +x
  assert.ok(imKegel(0, 1.5, 0, Math.PI / 2, 0, 6, 1.5, 0) > 0);
});

test("Taschenlampe und Finden passen zusammen (Runde 70: leuchtet durch den Saal)", () => {
  // gefunden wird nur, was die Lampe noch deutlich anleuchtet — die Reichweite des Lichts liegt weit darüber
  assert.ok(VERSTECK.finden.weit >= 15, "quer durch den Saal");
  assert.ok(LAMPE.weit >= VERSTECK.finden.weit * 1.5);
  // der Fleck: Öffnung der Lampe weiter als der Fundkegel, weicher Rand, Licht klingt sanft ab
  assert.ok(LAMPE.winkel > VERSTECK.finden.winkel);
  assert.ok(LAMPE.rand > 0 && LAMPE.rand <= 1);
  assert.ok(LAMPE.abfall > 0 && LAMPE.abfall < 1.5);
  // Helligkeit über die Entfernung wie bei three.js (Abklingen, weich bis zur Reichweite): bis finden.weit fast so hell
  // wie bei 15 m; Orte bekommt der Sucher so weit, wie noch sichtbar Licht hinfällt (dahinter unter 30 % von 15 m)
  const hell = (d) => (d ** -LAMPE.abfall) * Math.max(0, 1 - (d / LAMPE.weit) ** 4) ** 2;
  assert.ok(hell(VERSTECK.finden.weit) / hell(15) > 0.8);
  assert.ok(hell(VERSTECK.sichtNah) / hell(15) < 0.3, "hinter sichtNah ist es dunkel");
  assert.ok(hell(VERSTECK.sichtNah - 3) / hell(15) > 0.4, "kurz davor noch hell — da muss man Versteckte sehen");
  assert.ok(VERSTECK.sichtNah >= VERSTECK.finden.weit);
  // der Server rechnet etwas großzügiger nach
  assert.ok(VERSTECK.pruefen.weit >= VERSTECK.finden.weit + 1);
  assert.ok(VERSTECK.pruefen.winkel > VERSTECK.finden.winkel);
});

test("Rollen, Stand, Uhr, Mutigster", () => {
  const v = { phase: "suchen", leute: [1, 2, 3, 4], sucher: 2, gefunden: [3], pfiffe: { 1: 2, 4: 3 }, bis: 100_000 };
  assert.equal(laeuft(v), true);
  assert.equal(rolle(v, 2), "sucher");
  assert.equal(rolle(v, 3), "gefunden");
  assert.equal(rolle(v, 1), "versteckt");
  assert.equal(rolle(v, 9), null);
  assert.equal(rolle({ ...v, phase: "offen" }, 1), "dabei");
  assert.deepEqual(stand(v), { noch: 2, von: 3 });
  assert.equal(restSek(v, 100_000 - 61_500), 62);
  assert.equal(uhr(125), "2:05");
  assert.deepEqual(mutigster(v), { id: 4, zahl: 3 });
  assert.equal(mutigster({ pfiffe: {} }), null);
});

test("Tafel und Startplätze: an der Vorderwand, frei von Bierpong-Tisch und Umkleide, im Saal", () => {
  assert.ok(Math.abs(TAFEL.x - VERSTECK.tafel.x) < 1e-9);
  assert.ok(TAFEL.x - TAFEL.breit / 2 > UMKLEIDE.x + UMKLEIDE.breit / 2 + 0.2, "neben der Umkleide");
  const blob = 0.45;
  for (const p of [VERSTECK.sucher, ...VERSTECK.plaetze]) {
    assert.equal(zoneBei(p.x, p.z), "saal");
    const b = begehbar(p.x, p.z);
    assert.ok(Math.hypot(b.x - p.x, b.z - p.z) < 1e-9, `begehbar: ${p.x}/${p.z}`);
    const imTisch = p.x > PONG.x - TISCH.l - blob && p.x < PONG.x + TISCH.l + blob && p.z > PONG.z - TISCH.b - blob && p.z < PONG.z + TISCH.b + blob;
    assert.equal(imTisch, false, `nicht im Bierpong-Tisch: ${p.x}/${p.z}`);
    const inUmkleide = p.x > UMKLEIDE.x - UMKLEIDE.breit / 2 - blob && p.x < UMKLEIDE.x + UMKLEIDE.breit / 2 + blob && p.z > UMKLEIDE.z0 - blob;
    assert.equal(inUmkleide, false, `nicht in der Umkleide: ${p.x}/${p.z}`);
  }
  // nah genug an der Tafel, um sie zu benutzen (der Sucher steht direkt davor)
  assert.ok(Math.hypot(VERSTECK.sucher.x - VERSTECK.tafel.x, VERSTECK.sucher.z - VERSTECK.tafel.z) < VERSTECK.nah);
});

// Runde 61: Dunkelheit, Lampe, Ringe, Pfiffe und Anzeige gelten nur für die, die mitspielen
test("dabei: nur wer in der laufenden Runde mitspielt (auch Gefundene) — Unbeteiligte und offene Tafel nicht", async () => {
  const { dabei } = await import("../verstecken.js");
  const v = { phase: "suchen", leute: [1, 2, 3], sucher: 1, gefunden: [3] };
  assert.equal(dabei(v, 1), true);
  assert.equal(dabei(v, 2), true);
  assert.equal(dabei(v, 3), true, "Gefundene schauen im Dunkeln zu");
  assert.equal(dabei(v, 4), false, "wer nicht mitspielt, sieht den Club wie immer");
  assert.equal(dabei({ ...v, phase: "offen" }, 1), false);
  assert.equal(dabei({ ...v, phase: "ende" }, 1), false);
  assert.equal(dabei(null, 1), false);
});
