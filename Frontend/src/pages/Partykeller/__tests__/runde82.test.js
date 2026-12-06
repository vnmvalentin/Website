// npm test -- Partykeller — Runde 82 (4.12.2026): Mixstation hinter der Bar statt Mixfenster. Geprüft wird das Glas
// (../mixen.js: was beim Halten hineinläuft, Schichten, Rezept-Haken, Fehlersätze) und die Verdrahtung; wie die Station
// aussieht und ob das Fadenkreuz trifft, zeigt der Prüfstand (Bilder, Zeichenaufrufe).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { kamerabildAuf } from "../scene/kamera3d.js";
import { gliedStueck } from "../scene/partyKleidung.js";
import { REZEPTE, ZAPF_TEMPO, ZUTATEN, bewerte } from "../schicht.js";
import {
  drinkFuerServer, fuellstand, gastVon, mixDeko, mixEis, mixGiessen, mixGlas, mixLeer, mixStueck, mixTechnik, mixWeg, mixZapfen, neuerMix,
  rezeptZeilen, schichtenVon, technikDauer,
} from "../mixen.js";

const quelle = (datei) => readFileSync(new URL(datei, import.meta.url), "utf8");
const BILD = 1 / 60;

/** So lange halten, wie es bei 60 Bildern je Sekunde braucht, bis soll erreicht ist (wie die Szene: dt je Bild). */
function halteBis(m, art, id, soll) {
  const tempo = art === "zapfen" ? ZAPF_TEMPO : ZUTATEN[id].fluss;
  const bilder = Math.round(soll / tempo / BILD);
  for (let i = 0; i < bilder; i += 1) {
    if (art === "zapfen") mixZapfen(m, BILD);
    else mixGiessen(m, id, BILD);
  }
  return bilder;
}

/** Ein Rezept an der Station mixen, Schritt für Schritt wie mit dem Fadenkreuz. */
function mixeNachRezept(id) {
  const r = REZEPTE[id];
  const m = neuerMix();
  assert.equal(mixGlas(m, r.glas), null, `${id}: Glas`);
  if (r.eis) assert.equal(mixEis(m, r.eis), null);
  if (r.zapfen !== null) halteBis(m, "zapfen", "bier", r.zapfen);
  for (const [z, menge] of Object.entries(r.zutaten)) {
    if (ZUTATEN[z].art === "stueck") for (let i = 0; i < menge; i += 1) assert.equal(mixStueck(m, z), null);
    else halteBis(m, "flasche", z, menge);
  }
  if (r.technik) assert.equal(mixTechnik(m, r.technik), null);
  for (const d of r.deko) assert.equal(mixDeko(m, d), null);
  return m;
}

test("Jedes Rezept an der Station gemixt (60 Bilder je Sekunde): 100 Punkte beim Server", () => {
  for (const id of Object.keys(REZEPTE)) {
    const m = mixeNachRezept(id);
    const u = bewerte(id, drinkFuerServer(m));
    assert.equal(u.note, 100, `${id}: ${u.fehler.join(" ")}`);
    assert.ok(rezeptZeilen(id, m.drink, m.gemischt).every((z) => z.stand === "ok"), `${id}: alle Haken`);
  }
});

test("Halten: Flaschen laufen mit ihrem Tempo, höchstens 60 cl; dieselbe Flasche nacheinander ist eine Schicht", () => {
  const m = neuerMix();
  mixGlas(m, "longdrink");
  mixGiessen(m, "rum", 1);
  assert.equal(m.drink.zutaten.rum, ZUTATEN.rum.fluss);
  mixGiessen(m, "rum", 0.5);
  assert.equal(m.folge.length, 1);
  mixGiessen(m, "cola", 0.25);
  mixGiessen(m, "rum", 0.1);
  assert.deepEqual(m.folge.map((s) => s.z), ["rum", "cola", "rum"]);
  mixGiessen(m, "soda", 100);
  assert.equal(m.drink.zutaten.soda, 60);
  // in 1,6 s Wodka: 4 cl (das Rezept will 4) — gut zu treffen mit normaler Reaktion
  const w = neuerMix();
  mixGlas(w, "shot");
  halteBis(w, "flasche", "wodka", 4);
  assert.ok(Math.abs(w.drink.zutaten.wodka - 4) < 0.05);
  assert.equal(drinkFuerServer(w).zutaten.wodka, 4);
  // Zapfen bis zum Strich: unter 3 s, höchstens 120 %
  const b = neuerMix();
  mixGlas(b, "pint");
  const bilder = halteBis(b, "zapfen", "bier", REZEPTE.bier.zapfen);
  assert.ok(bilder / 60 < 3, `${bilder / 60} s`);
  mixZapfen(b, 10);
  assert.equal(b.drink.zapfen, 1.2);
  assert.equal(technikDauer("shaken"), 1.4);
  assert.equal(technikDauer("ruehren"), 0.9);
});

test("Ohne Glas geht nichts, ein volles Glas tauscht man nicht — Wegkippen fängt neu an", () => {
  const m = neuerMix();
  assert.match(mixEis(m, "wuerfel"), /Erst ein Glas/);
  assert.match(mixGiessen(m, "rum", 1), /Erst ein Glas/);
  assert.match(mixZapfen(m, 1), /Erst ein Glas/);
  assert.match(mixStueck(m, "limette"), /Erst ein Glas/);
  assert.match(mixTechnik(m, "shaken"), /Erst ein Glas/);
  assert.equal(mixGlas(m, "longdrink"), null);
  assert.equal(mixGlas(m, "pint"), null, "leeres Glas: einfach ein anderes nehmen");
  mixGiessen(m, "cola", 1);
  assert.match(mixGlas(m, "longdrink"), /wegkippen/);
  assert.equal(mixGlas(m, "quatsch"), "Dieses Glas gibt es nicht.");
  assert.equal(mixGiessen(m, "limette", 1), "Das ist keine Flasche.");
  assert.equal(mixStueck(m, "rum"), "Das ist kein Stück.");
  const rev = m.rev;
  mixWeg(m);
  assert.ok(m.rev > rev);
  assert.equal(m.drink.glas, null);
  assert.ok(mixLeer(m));
  // Eis und Deko: noch einmal = wieder heraus
  mixGlas(m, "longdrink");
  mixEis(m, "crushed");
  mixEis(m, "crushed");
  assert.equal(m.drink.eis, null);
  mixDeko(m, "kirsche");
  mixDeko(m, "kirsche");
  assert.deepEqual(m.drink.deko, []);
  for (let i = 0; i < 12; i += 1) mixStueck(m, "minze");
  assert.equal(m.drink.zutaten.minze, 9);
});

test("Im Glas: Grenadine sinkt nach unten, nach dem Shaken eine Farbe, Bier mit Schaum oben", () => {
  const m = neuerMix();
  mixGlas(m, "longdrink");
  mixGiessen(m, "tequila", 1.6);
  mixGiessen(m, "osaft", 12 / 7);
  mixGiessen(m, "grenadine", 2 / 1.5);
  const lagen = schichtenVon(m);
  assert.equal(lagen[0].farbe, ZUTATEN.grenadine.farbe);
  assert.ok(lagen.every((l, i) => i === 0 || l.bis > lagen[i - 1].bis), "von unten nach oben");
  assert.ok(Math.abs(lagen[lagen.length - 1].bis - 18 / 30) < 0.01);
  assert.ok(Math.abs(fuellstand(m) - 18 / 30) < 0.01);
  // Stücke zählen nicht zum Füllstand
  mixStueck(m, "limette");
  assert.ok(Math.abs(fuellstand(m) - 18 / 30) < 0.01);
  mixTechnik(m, "shaken");
  assert.equal(schichtenVon(m).length, 1);
  assert.equal(m.gemischt, true);
  mixGiessen(m, "soda", 0.1);
  assert.equal(m.gemischt, false, "danach Gegossenes liegt wieder obenauf");
  const b = neuerMix();
  mixGlas(b, "pint");
  mixZapfen(b, 2);
  const bier = schichtenVon(b);
  assert.equal(bier.length, 2);
  assert.equal(bier[1].schaum, true);
  assert.ok(bier[1].bis === Math.min(1, b.drink.zapfen));
});

test("Rezept-Haken: offen, ok, falsch — wie im Bon", () => {
  const m = neuerMix();
  let z = rezeptZeilen("mojito", m.drink, m.gemischt);
  assert.ok(z.every((x) => x.stand === "offen"));
  mixGlas(m, "pint");
  z = rezeptZeilen("mojito", m.drink, m.gemischt);
  assert.equal(z.find((x) => x.key === "glas").stand, "falsch");
  mixWeg(m);
  mixGlas(m, "longdrink");
  mixGiessen(m, "rum", 1.6);
  mixGiessen(m, "cola", 0.5);
  z = rezeptZeilen("mojito", m.drink, m.gemischt);
  assert.equal(z.find((x) => x.key === "glas").stand, "ok");
  assert.equal(z.find((x) => x.key === "rum").stand, "ok");
  assert.equal(z.find((x) => x.key === "rum").wert, "4 cl");
  assert.equal(z.find((x) => x.key === "xcola").stand, "falsch");
  assert.equal(z.find((x) => x.key === "technik").stand, "offen");
  mixTechnik(m, "shaken");
  assert.equal(rezeptZeilen("mojito", m.drink, m.gemischt).find((x) => x.key === "technik").stand, "falsch");
  assert.deepEqual(rezeptZeilen("gibtsnicht", m.drink, false), []);
  const st = { gaeste: [{ nr: 5, name: "Lena" }] };
  assert.equal(gastVon(st, [], { gast: 5, von: null }), "Lena");
  assert.equal(gastVon(st, [{ id: 9, name: "Kai" }], { gast: null, von: 9 }), "Kai");
});

test("Verdrahtung: Station im Bild, Fadenkreuz hinter der Bar, Bon statt Mixfenster, Fass statt Zapfanlage", () => {
  const szene = quelle("../scene/saalSzene.js");
  assert.match(szene, /baueMixstation\(\{\s*eltern: schicht3d\.gruppe/);
  assert.match(szene, /if \(schichtIch\(\)\) return zielSchicht\(strahlAusMitte\)/);
  assert.match(szene, /opts\.onServieren\?\.\(nr, drinkFuerServer\(m\)\)/);
  assert.match(szene, /tasteHoch\(e\) \{[\s\S]{0,200}mixLoslassen\("e"\)/, "E loslassen hört auf zu gießen");
  assert.match(szene, /const onBlur = \(\) => \{\s*mixLoslassen\("alle"\)/, "Fenster verlassen: nichts läuft weiter");
  const seite = quelle("../Keller.jsx");
  assert.doesNotMatch(seite, /SchichtTresen/);
  assert.match(seite, /<SchichtBon /);
  assert.match(seite, /<SchichtKarte /);
  assert.match(seite, /onServieren: \(nr, drink\) => cb\.current\.servieren\(nr, drink\)/);
  const schicht3d = quelle("../scene/schicht3d.js");
  assert.doesNotMatch(schicht3d, /zapfanlage/, "die alten Zapfanlagen auf dem vorderen Tresen sind weg");
  assert.match(schicht3d, /ortVon\(nr\)/);
  const station = quelle("../scene/mixstation3d.js");
  for (const was of ["fassGeo", "REGAL", "etikettAtlas", "kippe", "DETAIL_WEIT"]) assert.match(station, new RegExp(was), was);
  assert.doesNotMatch(station, /Light\(/, "keine Lichter an der Station");
  const saal = quelle("../scene/saal.js");
  assert.match(saal, /glaeserFrei\(z\)\) continue/);
});

// ── Leistung (Runde 82, Nutzer: „alles gründlich nach performance überprüfen … mit hohen fps spielbar“) ──

test("Kamera-Leinwand: Bild aus der Ecke ohne zweites Tonemapping, Farbraum im Shader zurück — Rückfall roh", () => {
  const m = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const ecke = new THREE.FramebufferTexture(512, 288);
  ecke.userData.kameraSrgb = true;
  const v0 = m.version;
  kamerabildAuf(m, ecke);
  assert.equal(m.map, ecke);
  assert.equal(m.toneMapped, false, "das kopierte Bild ist schon fertig");
  assert.ok("KAMERA_SRGB" in m.defines);
  assert.ok(m.version > v0, "neues Programm beim ersten Bild");
  const s = { fragmentShader: "vorher\n#include <map_fragment>\nnachher" };
  m.onBeforeCompile(s);
  assert.match(s.fragmentShader, /sRGBTransferEOTF\( sampledDiffuseColor \)/);
  assert.doesNotMatch(s.fragmentShader, /#include <map_fragment>/);
  assert.notEqual(m.customProgramCacheKey(), new THREE.MeshBasicMaterial().customProgramCacheKey(), "eigene Programm-Variante");
  const v1 = m.version;
  kamerabildAuf(m, ecke);
  assert.equal(m.version, v1, "dasselbe Bild: kein neues Programm (nicht je Bild)");
  // Rückfall (Kopieren ging nicht): eigenes Bildziel, roh — Tonemapping wie das Hauptbild
  const rt = new THREE.WebGLRenderTarget(4, 4);
  kamerabildAuf(m, rt.texture);
  assert.equal(m.toneMapped, true);
  assert.deepEqual(m.defines, {});
});

test("Ärmel und Hosenbeine: die Kugel je Bild umschließt jeden Eckpunkt — gestreckt, gebeugt, hochgerissen", () => {
  const P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const av = { armPunkte: [P, P], beinPunkte: [P, P], gliedRadius: () => 0.08 };
  const stuecke = [
    gliedStueck(av, { seite: 0, ab: 0, bis: 0.6, dick: 1.3, material: new THREE.MeshBasicMaterial() }),
    gliedStueck(av, { seite: 1, bein: true, ab: 0.1, bis: 1, dick: (t) => 1.1 + 0.9 * t, material: new THREE.MeshBasicMaterial() }),
  ];
  const lagen = [
    [[0.4, 1.1, 0], [0.6, 1.0, 0], [0.8, 0.9, 0], [1.0, 0.8, 0]],
    [[0.4, 1.1, 0], [0.6, 0.8, 0.2], [0.45, 0.6, 0.45], [0.2, 0.7, 0.6]],
    [[0.4, 1.1, 0], [0.45, 1.5, -0.1], [0.5, 1.9, -0.2], [0.55, 2.3, -0.3]],
  ];
  for (const lage of lagen) {
    lage.forEach((p, i) => P[i].set(...p));
    for (const s of stuecke) {
      assert.equal(s.mesh.frustumCulled, true, "wird außerhalb des Bilds weggelassen");
      s.setze();
      const pos = s.mesh.geometry.attributes.position;
      const k = s.mesh.geometry.boundingSphere;
      for (let i = 0; i < pos.count; i += 1) {
        const d = Math.hypot(pos.getX(i) - k.center.x, pos.getY(i) - k.center.y, pos.getZ(i) - k.center.z);
        assert.ok(d <= k.radius + 1e-6, `Eckpunkt ${i} ${d.toFixed(3)} > ${k.radius.toFixed(3)}`);
      }
    }
  }
});

test("Leistung verdrahtet: Kamerabild vor dem Hauptbild, Matrizen einmal; Spaßraum; VIP-Geländer; Mähne mit Kugel", () => {
  const szene = quelle("../scene/saalSzene.js");
  const frame = szene.slice(szene.indexOf("  function frame() {"));
  const kam = frame.indexOf("const matrizenFertig = kameraSchritt(");
  assert.ok(kam > 0 && kam < frame.indexOf("renderer.render(scene, camera);"), "Kamerabild vor dem Hauptbild");
  assert.match(frame, /if \(matrizenFertig\) scene\.matrixWorldAutoUpdate = false;/);
  // was das Kamerabild verbirgt, nur unsichtbar: ohne KEINE_MATRIX stünde es im Hauptbild sonst ein Bild zurück
  const kamAus = szene.slice(szene.indexOf("function kamAus("), szene.indexOf("function kameraSchritt("));
  assert.match(kamAus, /keeperDach, keeperKeller/);
  assert.match(kamAus, /casino3d\.gruppe/);
  assert.doesNotMatch(kamAus, /KEINE_MATRIX/);
  assert.match(szene, /125 \/ kamMs/, "Zeitbudget der Kamera");
  const k3 = quelle("../scene/kamera3d.js");
  for (const was of ["copyFramebufferToTexture", "new THREE.FramebufferTexture", "gl.getError()", "function inZiel("]) assert.ok(k3.includes(was), was);
  for (const d of ["../scene/technik.js", "../scene/festwiese3d.js"]) assert.match(quelle(d), /kamerabildAuf\((kamMat|kamM), tex\)/, d);
  // Spaßraum bei geschlossener Tür: Saal-Ebenen und Geisterbahn weg, das Draußen bleibt (Fenster zum Hof)
  assert.match(szene, /spass: ohneLicht\(\[keller, g\(saal\.geister\)\]\)/);
  assert.match(szene, /if \(spassZu\(\)\) return "spass";/);
  assert.match(quelle("../scene/vipTanz3d.js"), /verschmelze\(gruppe, \(o\) => !o\.material\.transparent\)/);
  assert.doesNotMatch(quelle("../scene/partyKleidung.js"), /\w\.frustumCulled = false/);
  const haare = quelle("../scene/partyHaare.js");
  const maehne = haare.slice(haare.indexOf("function baueMaehne("), haare.indexOf("function baueZopf("));
  assert.doesNotMatch(maehne, /\w\.frustumCulled = false/);
  assert.match(maehne, /geo\.boundingSphere\.radius = /);
});
