// npm test -- Partykeller — Runde 76 (3.12.2026): Riesen-Hintern im Streamer-Modus verborgen, Pult-Look direkt auf dem
// Startbildschirm des DJ-Tablets, Playlist leeren, Bannkreis des Höllenfürsten nicht mehr im Boden, zweiter
// Ganzkörper-Skin (Bass-Titan).
// Nutzer: „die Farben vom DJ-Pult als extra App oder direkt als Buttons im DJ-Tablet hinpacken“; „das Pentagramm unter
// meinem Betreiber-Skin ist irgendwie mal da und mal nicht“; „als aktiver DJ die komplette Queue leeren können“;
// „kriegen wir noch ein genauso episch geiles Ganzkörperoutfit für meinen Betreiber-Blob?“
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import * as THREE from "three";
import { TEILE, streamerVerborgen } from "../teile.js";
import { BASS_TITAN, baueBassTitan } from "../scene/bassTitan.js";
import { HOELLENFUERST } from "../scene/hoellenfuerst.js";
import { findeFlaechen, berichte } from "../scene/flaechenPruefung.js";

const require = createRequire(import.meta.url);
const server = require("../../../../../Backend/partykeller/keller.js");
const quelle = (datei) => readFileSync(new URL(datei, import.meta.url), "utf8");

test("Streamer-Modus: auch der Riesen-Hintern ist verborgen", () => {
  assert.equal(streamerVerborgen("po"), true);
});

test("Bannkreis: zieht beim Zeichnen zur Kamera und liegt etwas über dem tieferen Fuß (steckt nicht mehr im Boden)", () => {
  const q = quelle("../scene/hoellenfuerst.js");
  assert.ok(q.includes("vorDenBoden(kreisM, 0.4)"));
  assert.ok(q.includes("kreis.position.y = boden + 0.03"));
  assert.ok(q.includes("customProgramCacheKey"));
});

test("DJ-Tablet: Pult-Look auf dem Startbildschirm (nur wer auflegt), nicht mehr in „Licht“; Playlist leeren mit Rückfrage", () => {
  const pult = quelle("../ui/PartyPult.jsx");
  const unten = pult.slice(pult.indexOf("unten={"), pult.indexOf("dockRechts={"));
  assert.ok(unten.includes("istDj &&"));
  assert.ok(unten.includes('art: "pultlook"'));
  assert.equal(pult.split('art: "pultlook"').length - 1, 1, "nur noch an einer Stelle");
  assert.ok(quelle("../ui/TabletGeraet.jsx").includes('{unten && <div className="pk-tg-unten">{unten}</div>}'));
  // Leeren: erst „Wirklich alle …?“, dann senden
  assert.ok(pult.includes("if (!leerSicher) return setLeerSicher(true);"));
  assert.ok(pult.includes('senden({ art: "leeren" })'));
});

test("Platz „ganz“: zwei Skins, wie am Server", () => {
  assert.deepEqual(TEILE.ganz, ["Höllenfürst", "Bass-Titan"]);
  assert.equal(server.TEILE.ganz, TEILE.ganz.length);
  assert.equal(HOELLENFUERST, 1);
  assert.equal(BASS_TITAN, 2);
  assert.ok(quelle("../scene/partyTeile.js").includes("teile.ganz === BASS_TITAN ? baueBassTitan : baueHoellenfuerst"));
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
  const h = { av, teile: { ganz: 2 }, K, R, hands, teil, gruppe, laeufe, weg: (t) => texs.add(t), dinge, geos, mats, nachher };
  return { wurzel, innen, R, K, av, h, dinge, laeufe, geos, mats, nachher };
}

test("Bass-Titan: bauen, ohne und mit Musik tanzen, gehen, sitzen, abbauen — ohne Flächen in derselben Ebene, ohne Lichter", () => {
  const f = figur();
  const zaehle = (o) => {
    let n = 0;
    o.traverse(() => (n += 1));
    return n;
  };
  const vorher = zaehle(f.wurzel);
  const aus = baueBassTitan(f.h);
  assert.deepEqual(aus, { ohneHut: true, ohneOutfit: true, ohneAugen: true });
  assert.equal(f.av.gesichtExtra.visible, false, "Gesicht des Blobs weg");
  assert.equal(f.av.zubehoer.visible, false, "Accessoire weg");
  let pixelGesehen = false;
  let ringGesehen = false;
  for (let i = 0; i < 420; i += 1) {
    // 0–90 still, ohne Musik; 90–300 mit Schlag (alle 30 Bilder); 150–210 geht; ab 360 sitzt
    const musik = i >= 90 && i < 300;
    f.av.sitzGewicht = i >= 360 ? 1 : 0;
    f.wurzel.updateMatrixWorld(true);
    for (const lauf of f.laeufe) lauf(i / 60, 1 / 60, { kick: musik ? Math.max(0, 1 - (i % 30) / 8) : 0, geht: i >= 150 && i < 210, tanzt: musik && i >= 210, camera: null });
    const pix = f.wurzel.children.find((o) => o.isPoints);
    if (pix && pix.geometry.attributes.color.array.some((c) => c > 0)) pixelGesehen = true;
    f.wurzel.traverse((o) => {
      if (o.isInstancedMesh && o.geometry.type === "TorusGeometry") {
        const m = new THREE.Matrix4();
        for (let k = 0; k < o.count; k += 1) {
          o.getMatrixAt(k, m);
          if (m.elements[0] > 0) ringGesehen = true;
        }
      }
    });
  }
  assert.ok(pixelGesehen, "auf den Schlag sprühen Pixel aus den Schulterboxen");
  assert.ok(ringGesehen, "Schallringe fliegen");
  // die Werte bleiben Zahlen (kein NaN im Equalizer)
  f.wurzel.traverse((o) => {
    if (o.isInstancedMesh && o.geometry.attributes.aPegel) {
      for (const v of o.geometry.attributes.aPegel.array) assert.ok(Number.isFinite(v) && v >= 0 && v <= 1, String(v));
      for (const v of o.instanceMatrix.array) assert.ok(Number.isFinite(v));
    }
  });
  let lichter = 0;
  f.wurzel.traverse((o) => {
    if (o.isLight) lichter += 1;
  });
  assert.equal(lichter, 0);
  // Flächen: einmal stehend prüfen (im Sitzen sind Boden und Flügel eingeklappt)
  f.av.sitzGewicht = 0;
  for (let i = 0; i < 120; i += 1) {
    f.wurzel.updateMatrixWorld(true);
    for (const lauf of f.laeufe) lauf(8 + i / 60, 1 / 60, { kick: 0, geht: false, tanzt: false, camera: null });
  }
  f.wurzel.updateMatrixWorld(true);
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
