// npm test -- Partykeller — Runde 75 (3.12.2026): Ganzkörper-Skin des Betreibers (Platz „ganz“, Höllenfürst), Geschenk-
// Fenster mit Grund, Markierung des Streamer-Modus in der Umkleide.
// Nutzer: „einen EPISCHEN Betreiber-Skin, der komplett für den ganzen Körper ist … unter ‚Betreiber‘ in der Umkleide als
// Ganzkörperteil anziehbar“; „ein richtiges Aufploppfenster … mit dem Bild, was man bekommen hat, und warum“; „besser
// markieren, was in der Umkleide beim Streamer-Modus verborgen ist und was nicht“.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import * as THREE from "three";
import { GANZ_BLEIBT, GRUPPEN, NUR_ADMIN, STREAMER_OHNE, TEILE, nurGanz, sauberTeile, streamerVerborgen } from "../teile.js";
import { HOELLENFUERST, baueHoellenfuerst } from "../scene/hoellenfuerst.js";
import { findeFlaechen, berichte } from "../scene/flaechenPruefung.js";

const require = createRequire(import.meta.url);
const server = require("../../../../../Backend/partykeller/keller.js");
const quelle = (datei) => readFileSync(new URL(datei, import.meta.url), "utf8");

test("Platz „ganz“: ein Stück, wie am Server, nur für den Betreiber, in seinem Reiter", () => {
  assert.equal(TEILE.ganz[0], "Höllenfürst"); // (seit Runde 76 dahinter der Bass-Titan)
  assert.equal(server.TEILE.ganz, TEILE.ganz.length);
  assert.equal(HOELLENFUERST, 1);
  assert.ok(NUR_ADMIN.has("ganz"));
  const chef = GRUPPEN.find((g) => g.nurAdmin);
  assert.deepEqual(chef.plaetze[0], ["ganz", "Ganzkörper"], "als Erstes im Reiter des Betreibers");
  assert.equal(server.sauberTeile({ ganz: 1 }, false).ganz, 0);
});

test("nurGanz: mit dem Skin bleiben nur Sache in der Hand, Effekte und Abzeichen — ohne ihn ändert sich nichts", () => {
  const alles = Object.fromEntries(Object.keys(sauberTeile(null)).map((p) => [p, 1]));
  const aus = nurGanz(alles);
  for (const [platz, nr] of Object.entries(aus)) assert.equal(nr, GANZ_BLEIBT.has(platz) ? 1 : 0, platz);
  for (const platz of ["ding", "spur", "glitzer", "herzen", "namensfarbe", "aura", "abzeichen", "ganz"]) assert.ok(GANZ_BLEIBT.has(platz), platz);
  const ohne = { ...alles, ganz: 0 };
  assert.equal(nurGanz(ohne), ohne);
  assert.equal(nurGanz(null), null);
  // baueTeile nimmt den Satz durch nurGanz — außer beim Vorab-Übersetzen (dort wird jedes Stück gebaut)
  assert.match(quelle("../scene/partyTeile.js"), /mehr\.vorab \? teile : nurGanz\(teile\)/);
});

/** Eine Figur wie die des Blobs, so weit sie der Skin braucht (Kopf, Körper, Hände, Glieder, Füße). */
function figur() {
  const wurzel = new THREE.Scene();
  const innen = new THREE.Group();
  wurzel.add(innen);
  const R = new THREE.Group();
  R.position.set(0, 1.03, 0);
  innen.add(R);
  R.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.19, 8, 24), new THREE.MeshStandardMaterial({ color: "#d04050" })));
  const K = new THREE.Group();
  K.position.set(0, 0.75, 0);
  R.add(K);
  K.add(new THREE.Mesh(new THREE.SphereGeometry(0.43, 24, 16), new THREE.MeshStandardMaterial({ color: "#d04050" })));
  const hands = [-1, 1].map((sx) => {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshStandardMaterial({ color: "#d04050" }));
    h.position.set(sx * 0.5, 0.98, 0.5);
    innen.add(h);
    return h;
  });
  const reihe = (a, b) => Array.from({ length: 9 }, (_, i) => new THREE.Vector3().lerpVectors(a, b, i / 8));
  const armPunkte = [-1, 1].map((sx) => reihe(new THREE.Vector3(sx * 0.33, 1.28, 0), new THREE.Vector3(sx * 0.5, 0.98, 0.5)));
  const beinPunkte = [-1, 1].map((sx) => reihe(new THREE.Vector3(sx * 0.18, 0.67, 0), new THREE.Vector3(sx * 0.18, 0.06, 0.05)));
  const fuesse = [-1, 1].map((sx) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: "#d04050" }));
    f.scale.set(0.14, 0.095, 0.21);
    f.position.set(sx * 0.18, 0.06, 0.12);
    innen.add(f);
    return f;
  });
  const gesichtExtra = new THREE.Group();
  const zubehoer = new THREE.Group();
  innen.add(gesichtExtra, zubehoer);
  const av = { innen, kopf: K, rumpf: R, hands, armPunkte, beinPunkte, fuesse, gliedRadius: (i, bein) => (bein ? 0.098 : 0.078), sitzGewicht: 0, gesichtExtra, zubehoer };
  const dinge = [];
  const laeufe = [];
  const geos = new Set();
  const mats = new Set();
  const texs = new Set();
  const nachher = [];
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
  const h = { av, teile: { ganz: 1 }, K, R, hands, teil, gruppe, laeufe, weg: (t) => texs.add(t), dinge, geos, mats, nachher };
  return { wurzel, innen, R, K, av, h, dinge, laeufe, geos, mats, nachher };
}

test("Höllenfürst: bauen, Tanzen und Sitzen durchspielen, abbauen — ohne Flächen in derselben Ebene, ohne Lichter", () => {
  const f = figur();
  const zaehle = (o) => {
    let n = 0;
    o.traverse(() => (n += 1));
    return n;
  };
  const vorher = zaehle(f.wurzel);
  const aus = baueHoellenfuerst(f.h);
  assert.deepEqual(aus, { ohneHut: true, ohneOutfit: true, ohneAugen: true });
  assert.equal(f.av.gesichtExtra.visible, false, "Gesicht des Blobs weg");
  assert.equal(f.av.zubehoer.visible, false, "Accessoire weg");
  for (let i = 0; i < 240; i += 1) {
    f.av.sitzGewicht = i > 180 ? 1 : 0;
    f.wurzel.updateMatrixWorld(true);
    for (const lauf of f.laeufe) lauf(i / 60, 1 / 60, { kick: i % 30 < 4 ? 1 : 0, geht: i > 60 && i < 120, tanzt: i >= 120, camera: null });
  }
  let lichter = 0;
  f.wurzel.traverse((o) => {
    if (o.isLight) lichter += 1;
  });
  assert.equal(lichter, 0);
  const glut = f.wurzel.children.find((o) => o.isPoints);
  assert.ok(glut, "die Glut hängt im Raum");
  const funde = findeFlaechen(f.wurzel);
  assert.equal(funde.length, 0, berichte(funde));
  // abbauen: nichts bleibt an der Figur oder im Raum
  for (const fn of f.nachher) fn();
  for (const d of f.dinge) d.removeFromParent();
  assert.equal(zaehle(f.wurzel), vorher, "nichts ist geblieben");
  assert.equal(f.av.gesichtExtra.visible, true);
  assert.equal(f.av.zubehoer.visible, true);
  for (const g of f.geos) g.dispose();
  for (const m of f.mats) m.dispose();
});

test("Streamer-Modus: verborgen sind genau die Plätze, die die Szene bei niemandem zeichnet", () => {
  assert.deepEqual([...STREAMER_OHNE].sort(), ["brust", "kostuem", "po", "unten"]); // (po seit Runde 76)
  assert.equal(streamerVerborgen("brust"), true);
  assert.equal(streamerVerborgen("waesche"), false);
  assert.equal(streamerVerborgen("flitzer"), false);
  // die Szene nimmt dieselbe Liste (kein zweiter Stand, der auseinanderlaufen kann)
  assert.match(quelle("../scene/saalSzene.js"), /STREAMER_OHNE/);
  assert.doesNotMatch(quelle("../scene/saalSzene.js"), /const STREAMER_OHNE = \[/);
});
