// npm test -- Partykeller — Geschenke vom Betreiber (Runde 69, 3.12.2026): Nummern wie am Server, nicht zu kaufen, in
// der Umkleide nur bei denen, die sie haben; die drei Stücke lassen sich bauen, bewegen und abbauen, ohne Flächen in
// derselben Ebene.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import * as THREE from "three";
import { AB_VIP, GESCHENKE, GRUPPEN, NUR_ADMIN, TEILE, andenkenVon, geschenkFehlt, ladenStueck, nurGeschenkt, nurVip } from "../teile.js";
import { treueAb } from "../treue.js";
import { stueckStand } from "../umkleide.js";
import { GESCHENK, baueGeschenkTeile, createGeschenkMoment, ohneUnterGeschenk } from "../scene/partyGeschenke.js";
import { findeFlaechen, berichte } from "../scene/flaechenPruefung.js";

const require = createRequire(import.meta.url);
const server = require("../../../../../Backend/partykeller/keller.js");
const regeln = require("../../../../../Backend/partykeller/geschenke.js");

test("Nummern, Schlüssel und Namen wie am Server", () => {
  assert.deepEqual({ ...GESCHENKE }, { ...regeln.GESCHENKE });
  assert.deepEqual({ ...GESCHENKE }, { ...server.TEILE_GESCHENK });
  assert.equal(server.TEILE.geschenk, TEILE.geschenk.length);
  for (const [nr, art] of Object.entries(GESCHENKE)) assert.equal(TEILE.geschenk[nr - 1], regeln.GESCHENK_NAMEN[art], art);
  assert.deepEqual({ ...GESCHENK }, { mantel: 1, ring: 2, platte: 3 });
});

test("nirgends zu kaufen: kein Laden, kein VIP-Pass, kein Treue-Stück, kein Andenken, nicht nur für den Betreiber", () => {
  assert.equal(AB_VIP.geschenk, undefined);
  assert.equal(NUR_ADMIN.has("geschenk"), false);
  for (let nr = 1; nr <= TEILE.geschenk.length; nr += 1) {
    assert.equal(ladenStueck("geschenk", nr), null);
    assert.equal(nurVip("geschenk", nr), false);
    assert.equal(treueAb("geschenk", nr), 0);
    assert.equal(andenkenVon("geschenk", nr), null);
  }
  // die Gruppe steht nur bei denen, die eins haben (PartyUmkleide.jsx prüft nurGeschenk)
  const gruppe = GRUPPEN.find((g) => g.plaetze.some(([platz]) => platz === "geschenk"));
  assert.equal(gruppe.nurGeschenk, true);
  assert.equal(gruppe.nurAdmin, undefined);
});

test("Umkleide und eigener Satz: nur, was man geschenkt bekam; der Betreiber hat alle", () => {
  const hat = new Set(["planetenring"]);
  assert.equal(geschenkFehlt("geschenk", 2, hat), false);
  assert.equal(geschenkFehlt("geschenk", 1, hat), true);
  assert.equal(geschenkFehlt("geschenk", 1, null), true);
  assert.equal(geschenkFehlt("geschenk", 1, null, true), false, "Betreiber");
  assert.equal(geschenkFehlt("geschenk", 0, null), false, "„Nichts“ steht immer da");
  assert.equal(geschenkFehlt("kopf", 3, null), false, "andere Plätze unberührt");
  const satz = { kopf: 2, geschenk: 1 };
  assert.deepEqual(nurGeschenkt(satz, hat), { kopf: 2, geschenk: 0 });
  assert.equal(nurGeschenkt(satz, new Set(["sternenmantel"])), satz, "unverändert, wenn man es hat");
  assert.equal(nurGeschenkt(satz, null, true), satz);
  // der Server sieht es genauso
  assert.equal(server.sauberTeile({ geschenk: 1 }, false, true, null, null, 99, hat).geschenk, 0);
  assert.equal(server.sauberTeile({ geschenk: 2 }, false, false, null, null, 0, hat).geschenk, 2);
  // in der Umkleide ist ein Geschenk, das man hat, frei (kein Schloss, kein Preis)
  assert.deepEqual(stueckStand("geschenk", 2, { besitz: null, vip: false, admin: false }), { art: "frei" });
});

test("Sternenmantel ersetzt Rückenstücke — außer beim Vorab-Übersetzen", () => {
  const satz = { ruecken: 5, fluegel: 2, kopf: 1, geschenk: GESCHENK.mantel };
  assert.deepEqual(ohneUnterGeschenk(satz), { ruecken: 0, fluegel: 0, kopf: 1, geschenk: 1 });
  assert.equal(ohneUnterGeschenk(satz, true), satz);
  const ring = { ruecken: 5, geschenk: GESCHENK.ring };
  assert.equal(ohneUnterGeschenk(ring), ring);
});

/** Kopf und Körper wie am Blob (partyTeile.js) und die Helfer von baueTeile, so knapp wie möglich */
function figur(nr) {
  const wurzel = new THREE.Scene();
  const R = new THREE.Group();
  wurzel.add(R);
  const K = new THREE.Group();
  K.position.y = 0.75;
  R.add(K);
  K.add(new THREE.Mesh(new THREE.SphereGeometry(0.43, 24, 16), new THREE.MeshStandardMaterial({ color: "#ff9f40" })));
  R.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.19, 8, 20), new THREE.MeshStandardMaterial({ color: "#ff9f40" })));
  const dinge = [];
  const laeufe = [];
  const geos = new Set();
  const mats = new Set();
  const texs = new Set();
  const std = (color, mehr = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, ...mehr });
    mats.add(m);
    return m;
  };
  const leucht = (color, mehr = {}) => {
    const m = new THREE.MeshBasicMaterial({ color, toneMapped: false, ...mehr });
    mats.add(m);
    return m;
  };
  const teil = (geo, mat, eltern, x = 0, y = 0, z = 0) => {
    geos.add(geo);
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    eltern.add(o);
    dinge.push(o);
    return o;
  };
  const gruppe = (eltern, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    eltern.add(g);
    dinge.push(g);
    return g;
  };
  const h = {
    teile: { geschenk: nr }, K, R, std, leucht, gold: () => std("#e9b93a", { metalness: 0.75 }), teil, gruppe,
    kugel: (r, seg = 14) => new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.7))),
    laeufe, weg: (t) => texs.add(t), dinge, geos, mats,
  };
  return { wurzel, R, K, h, dinge, laeufe, geos, mats };
}

for (const [name, nr] of Object.entries(GESCHENK)) {
  test(`${name}: bauen, ein paar Sekunden bewegen, abbauen — ohne Flächen in derselben Ebene`, () => {
    const f = figur(nr);
    const vorher = f.wurzel.children.length;
    baueGeschenkTeile(f.h);
    assert.ok(f.dinge.length > 0, "etwas hängt an der Figur");
    assert.ok(f.laeufe.length > 0, "es bewegt sich");
    for (let i = 0; i < 180; i += 1) {
      f.wurzel.updateMatrixWorld(true);
      for (const lauf of f.laeufe) lauf(i / 60, 1 / 60, { kick: i % 30 < 4 ? 1 : 0, geht: i > 90, tanzt: false, camera: null });
    }
    // alles leuchtet selbst: keine neuen Lichter
    let lichter = 0;
    f.wurzel.traverse((o) => {
      if (o.isLight) lichter += 1;
    });
    assert.equal(lichter, 0);
    const funde = findeFlaechen(f.wurzel);
    assert.equal(funde.length, 0, berichte(funde));
    // abbauen: nichts bleibt an der Figur oder im Raum hängen
    for (const d of f.dinge) d.removeFromParent();
    assert.equal(f.wurzel.children.length, vorher, "im Raum ist nichts geblieben");
    assert.equal(f.R.children.length, 2, "am Körper: nur Kopf und Rumpf");
    assert.equal(f.K.children.length, 1, "am Kopf: nur die Kugel");
    for (const g of f.geos) g.dispose();
    for (const m of f.mats) m.dispose();
  });
}

test("Sternenstaub hängt im Raum, solange die Figur zu sehen ist", () => {
  const f = figur(GESCHENK.mantel);
  baueGeschenkTeile(f.h);
  const lauf = (t) => {
    f.wurzel.updateMatrixWorld(true);
    for (const l of f.laeufe) l(t, 1 / 60, { kick: 0, geht: true });
  };
  for (let i = 0; i < 30; i += 1) lauf(i / 60);
  const staub = f.wurzel.children.find((o) => o.isPoints);
  assert.ok(staub && staub.visible, "Staub an der Wurzel");
  f.R.visible = false; // (Ich-Sicht: die eigene Figur ist aus)
  lauf(0.6);
  assert.equal(staub.visible, false);
});

test("Moment des Schenkens: folgt der Person, endet von selbst, endet ohne sie", () => {
  const szene = new THREE.Scene();
  const m = createGeschenkMoment(szene, { low: false });
  const gruppe = szene.children[szene.children.length - 1];
  assert.equal(gruppe.visible, false);
  const ort = { x: 3, y: 0, z: -2, zeigen: true };
  m.start(7, 10);
  m.update(10.5, (id) => (id === 7 ? ort : null));
  assert.equal(gruppe.visible, true);
  assert.deepEqual([gruppe.position.x, gruppe.position.z], [3, -2]);
  ort.zeigen = false; // (anderes Stockwerk)
  m.update(11, () => ort);
  assert.equal(gruppe.visible, false);
  ort.zeigen = true;
  m.update(12, () => ort);
  assert.equal(gruppe.visible, true);
  m.update(30, () => ort);
  assert.equal(gruppe.visible, false, "nach gut sieben Sekunden vorbei");
  m.start(8, 40);
  m.update(41, () => null);
  assert.equal(gruppe.visible, false, "Person weg: vorbei");
  m.dispose();
  assert.equal(szene.children.includes(gruppe), false);
});
