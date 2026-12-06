// scene/blobRig.js — das Skelett der Blobs: Arme und Beine, Gehen, Sitzen, Tanzen.
//
// Der Blob (avatars.js) hatte einen Körper bis zum Boden und zwei schwebende Hände. Seit dem 20.11.2026 trägt er das
// Skelett der Tanzfiguren (public/media/stream3d/people/clips.glb, dieselben 29 aufgenommenen Bewegungen): der Körper
// ist kürzer, darunter stehen Beine, die Hände hängen an Armen. Gebaut wird nichts neu geskinnt — das Skelett läuft
// unsichtbar mit, und die Teile des Blobs hängen sich jedes Bild an seine Gelenke:
//   Körper (+ Outfit, Accessoire)   folgt dem Knochen „Torso“
//   Kopf, Gesicht, Hut, Krone       folgen dem Knochen „Head“ — der Scheitel bleibt auf 2,21 wie beim alten Blob
//   Arme, Beine                     je EIN biegsamer Schlauch (schlauch.js) durch Schulter–Ellbogen–Hand, Hüfte–Knie–Fuß
//
// Gummi-Arme: Die Spiele dürfen die beiden Hände weiter frei setzen (Gesten am Spieleabend, Schlag in Blobby 3D,
// Karten halten in Worldflip). Steht eine Hand nicht in ihrer Ruhelage (±0,5 / 0,98 / 0,5), zieht sich der Arm dorthin
// und wird dabei dünner, wenn er sich strecken muss. Liegt die Hand in Ruhe, gehört der Arm der Bewegung des Skeletts.
//
// Bis die Bewegungen geladen sind (und wenn die Datei fehlt), steht der Blob in der Ruhelage aus RUHE_GELENK.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { fixLegTwist } from '../../StreamScenes/legTwistFix.js';
import { createSchlauch } from './schlauch.js';

const KS = 0.7;                 // Maßstab des Skeletts (Datei: 3,2 hoch) → Hüfte 0,67, Schulter 1,28, Kopfknochen 1,49
export const RUMPF_R = 0.42;    // Körper: Kapsel, Radius und gerades Stück
export const RUMPF_L = 0.19;
export const RUMPF_MITTE = 1.03;
const KOPF_MITTE = 1.78;        // wie beim alten Blob, damit Hüte, Namensschilder und Kameras passen
const SCHULTER_AUS = 0.09;      // Arme setzen weiter außen an als am Skelett (der Körper ist dicker als ein Mensch)
const ARM_R = 0.078;
const BEIN_R = 0.098;
const PUNKTE = 9;
// Zuerst kommt eine kleine Datei mit dem, was jedes Spiel sofort braucht; alles Weitere (Tänze …) lädt nach, sobald
// es jemand verlangt. Erzeugt von scripts/dancerBake/blobKern.mjs aus der großen Datei.
const KERN_DATEI = '/media/blobs/kern.glb';
const ALLES_DATEI = '/media/stream3d/people/clips.glb';
/** Ruhelage der Hände, in die die Spiele sie legen, wenn nichts geschieht (rechte Hand zuerst, x −0,5). */
export const HAND_RUHE = [new THREE.Vector3(-0.5, 0.98, 0.5), new THREE.Vector3(0.5, 0.98, 0.5)];
// Sitzen (Clip „sit“): so weit rückt das Skelett, damit der Körper auf der Sitzfläche liegt, auf der der alte Blob stand
const SITZ = new THREE.Vector3(0, -0.2, 0.1);

// Gelenke in Ruhe, in Einheiten der Datei (gemessen aus clips.glb). Rechts ist −x.
const RUHE_GELENK = {
  Torso: [0, 1.52, -0.006], Head: [0, 2.13, 0.004],
  UpperArm: [0.339, 1.832, 0.005], LowerArm: [0.487, 1.325, -0.019], Fist: [0.507, 0.902, 0.016],
  UpperLeg: [0.255, 0.959, 0.001], LowerLeg: [0.264, 0.522, 0.122], Foot: [0.264, 0.022, -0.045],
};
const ARM_LANG = (Math.hypot(0.148, 0.507) + Math.hypot(0.02, 0.423)) * KS; // Schulter–Ellbogen–Hand ohne Dehnung

// ── Bewegungen laden (einmal für alle Blobs) ────────────────────────────────────────────────
let kit = null;
let kitPromise = null;
let allesPromise = null;
let ravePromise = null;
let vollRest = null; // Skelett der großen Datei (daraus werden die Rave-Tänze errechnet)

/** Eine Bewegungs-Datei lesen → { clips, rest } oder null. */
function liesDatei(url) {
  return new Promise((resolve) => {
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(url, (g) => {
      const roh = new Map(g.animations.map((c) => [c.name, c]));
      let clips = roh;
      // die Datei hat in jedem Clip einen Fuß ohne Lage — dieselbe Korrektur wie bei den Tanzfiguren
      try { clips = fixLegTwist(g.scene, roh); } catch (err) { console.warn('[blob] Bein-Korrektur fehlgeschlagen', err); }
      resolve({ clips, rest: g.scene });
    }, undefined, (err) => {
      console.warn('[blob] Bewegungen nicht geladen:', url, err);
      resolve(null);
    });
  });
}

/** Alle übrigen Bewegungen nachladen (einmal). Sie laufen auf demselben Skelett, die Knochen heißen gleich. */
function ladeAlles() {
  if (!allesPromise) {
    allesPromise = liesDatei(ALLES_DATEI).then((voll) => {
      if (!voll) return;
      vollRest = voll.rest;
      if (!kit) kit = voll;
      else for (const [name, clip] of voll.clips) if (!kit.clips.has(name)) kit.clips.set(name, clip);
    });
  }
  return allesPromise;
}

/**
 * Die Rave-Tänze (Hakken, Jumpstyle, Shuffle … — StreamScenes/raveMoves.js) dazuholen. Sie sind nicht aufgenommen,
 * sondern werden einmal aus Posen errechnet und sind auf Schläge geeicht (clip.userData.beats): Mit `takt` in
 * bewegung() laufen sie genau auf den Schlag. Der Code lädt erst, wenn ein Spiel einen solchen Tanz verlangt.
 */
export function ladeBlobRave() {
  if (!ravePromise) {
    ravePromise = ladeBlobKit()
      .then(() => ladeAlles())
      .then(() => import('../../StreamScenes/raveMoves.js'))
      .then(({ buildRaveClips }) => {
        if (!kit || !vollRest) return;
        for (const [name, clip] of buildRaveClips(vollRest)) if (!kit.clips.has(name)) kit.clips.set(name, clip);
      })
      .catch((err) => console.warn('[blob] Rave-Tänze fehlgeschlagen', err));
  }
  return ravePromise;
}

const posenPromises = new Map();
/**
 * Weitere aus Posen errechnete Bewegungen dazuholen (wie die Rave-Tänze, aber aus einem Spiel — Partykeller: Tanz an
 * der Stange). laden() liefert (als Promise) eine Funktion Skelett → Map(Name → Clip); sie läuft einmal je schluessel.
 * Bis die Clips da sind, steht der Blob in der Ruhelage; danach startet bewegung() sie von selbst.
 */
export function ladeBlobPosen(schluessel, laden) {
  if (!posenPromises.has(schluessel)) {
    posenPromises.set(schluessel, ladeBlobKit()
      .then(() => ladeAlles())
      .then(() => laden())
      .then((bauen) => {
        if (!kit || !vollRest) return;
        for (const [name, clip] of bauen(vollRest)) if (!kit.clips.has(name)) kit.clips.set(name, clip);
      })
      .catch((err) => console.warn('[blob] Bewegungen fehlgeschlagen:', schluessel, err)));
  }
  return posenPromises.get(schluessel);
}

/**
 * Bewegungen der Blobs laden: erst die kleine Kern-Datei, fehlt sie, gleich die große. Liefert { clips, rest } oder
 * null, wenn nichts zu holen ist — dann stehen die Blobs in der Ruhelage.
 */
export function ladeBlobKit() {
  if (!kitPromise) {
    kitPromise = liesDatei(KERN_DATEI).then((kern) => {
      if (kern) {
        kit = kern;
        return kit;
      }
      return ladeAlles().then(() => kit);
    });
  }
  return kitPromise;
}

const _v = new THREE.Vector3();
const _q2 = new THREE.Quaternion();

/**
 * @param {object} o
 * @param {THREE.Group} o.inner        Gruppe des Blobs, in der alles hängt (avatars.js bewegt sie: wippen, hüpfen)
 * @param {THREE.Mesh} o.body          Körper (bekommt die kürzere Kapsel)
 * @param {THREE.Object3D} o.outfit    Outfit am Körper (für den alten, längeren Körper gebaut — schrumpft mit)
 * @param {THREE.Object3D} o.zubehoer  Accessoire (Rücken, um die Figur)
 * @param {THREE.Object3D[]} o.kopfTeile  Kopf, Gesicht, Hut, Krone … (Lage wie beim alten Blob, Kopfmitte 1,78)
 * @param {THREE.Mesh[]} o.hands       [rechte, linke] Hand
 * @param {THREE.Color} o.farbe        Farbe von Armen und Beinen
 * @param {number} [o.phase]           versetzt die Ruhe-Bewegung, damit nicht alle im Gleichschritt atmen
 * @param {object|null} [o.kleid]      Kleidung an Armen und Beinen (tracht.js OUTFIT_GLIEDER): aermel, hose, handschuh, schuh
 */
export function createBlobRig({ inner, body, outfit, zubehoer, kopfTeile, hands, farbe, phase = 0, kleid = null }) {
  ladeBlobKit();
  const rumpfA = new THREE.Group();
  const kopfA = new THREE.Group();
  rumpfA.position.set(0, RUMPF_MITTE, 0);
  kopfA.position.set(0, KOPF_MITTE, 0);
  inner.add(rumpfA, kopfA);

  body.geometry.dispose();
  body.geometry = new THREE.CapsuleGeometry(RUMPF_R, RUMPF_L, 8, 20);
  body.position.set(0, 0, 0);
  rumpfA.add(body);
  // Outfit: für einen Körper von 0,01 bis 1,55 gebaut (Mitte 0,78) → auf die neue Kapsel gestaucht
  const stauch = (RUMPF_L + 2 * RUMPF_R) / 1.54;
  outfit.scale.set(RUMPF_R / 0.46, stauch, RUMPF_R / 0.46);
  outfit.position.y = -0.78 * stauch;
  rumpfA.add(outfit);
  // Accessoire: bleibt auf seiner Höhe (Flügel und Rucksack sitzen an den Schultern), geht aber mit dem Körper mit
  zubehoer.position.y -= RUMPF_MITTE;
  rumpfA.add(zubehoer);
  for (const o of kopfTeile) {
    o.position.y -= KOPF_MITTE;
    kopfA.add(o);
  }

  // Arme und Beine: nackt in der Farbe des Blobs; Ärmel und Hosenbeine färben und verdicken ein Stück des Schlauchs
  const blank = kleid?.metall ? { roughness: 0.35, metalness: 0.5 } : { roughness: 0.55 };
  const gliedMat = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.55 });
  const stoffMat = kleid?.aermel || kleid?.hose ? new THREE.MeshStandardMaterial({ vertexColors: true, ...blank }) : null;
  const drin = (teil, k) => !!teil && k >= (teil.ab || 0) - 1e-6 && k <= teil.bis + 1e-6;
  const schlauch = (teil, radius) => createSchlauch({
    punkte: PUNKTE, rund: 10,
    radius: (k) => radius() * (drin(teil, k) ? teil.dick || 1.15 : 1),
    material: teil ? stoffMat : gliedMat,
    farbe: teil ? (k) => (drin(teil, k) ? teil.farbe : farbe) : null,
  });
  let hautMat = hands[0].material;
  if (kleid?.handschuh) {
    hautMat = new THREE.MeshStandardMaterial({ color: kleid.handschuh, ...blank });
    for (const h of hands) h.material = hautMat;
  }
  const fussMat = kleid?.schuh ? new THREE.MeshStandardMaterial({ color: kleid.schuh, ...blank }) : hands[0].material;
  const fussMass = kleid?.schuh ? 1.2 : 1;
  const fussGeo = new THREE.SphereGeometry(1, 14, 10);
  const seiten = ['R', 'L'].map((name, i) => {
    const s = { name, vz: name === 'L' ? 1 : -1, dick: 1, w: 0, ziel: new THREE.Vector3(), roh: new THREE.Vector3(), extern: false, meins: new THREE.Vector3().copy(hands[i].position), halt: null };
    s.arm = schlauch(kleid?.aermel, () => ARM_R * s.dick);
    s.bein = schlauch(kleid?.hose, () => BEIN_R);
    s.fuss = new THREE.Mesh(fussGeo, fussMat);
    s.fuss.scale.set(0.14 * fussMass, 0.095 * fussMass, 0.21 * fussMass);
    s.pa = Array.from({ length: PUNKTE }, () => new THREE.Vector3());
    s.pb = Array.from({ length: PUNKTE }, () => new THREE.Vector3());
    for (const o of [s.arm.mesh, s.bein.mesh, s.fuss]) {
      o.castShadow = true;
      o.frustumCulled = false; // die Form ändert sich jedes Bild, die Hüllkugel stimmt nicht
      inner.add(o);
    }
    return s;
  });

  // ── Skelett (sobald die Bewegungen da sind) ───────────────────────────────────────────────
  let skel = null;
  let mixer = null;
  let B = null;
  const ruhe = {};
  const iq = new THREE.Quaternion();
  const aktionen = new Map();
  let aktuell = null;
  let wunsch = { name: 'idle', einmal: false, tempo: 1, fade: 0, bpm: 0, takt: null };
  let sitzW = 0;
  const neig = { kopf: 0, rumpf: 0, kopfSoll: 0, rumpfSoll: 0 }; // nach vorn geneigt (Bogenmaß), weich nachgeführt
  const nq = new THREE.Quaternion();
  const X_ACHSE = new THREE.Vector3(1, 0, 0);
  let schulterAus = SCHULTER_AUS;
  let beineGerade = 0; // 0…1: Beine aus dem Knie gerade nach vorn gestreckt (am Boden sitzen, Partykeller Runde 49)
  let beineSoll = 0;
  const fussHoch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

  const lokalQ = (bone, out) => bone.getWorldQuaternion(out).premultiply(iq);
  const lokalP = (bone, out) => inner.worldToLocal(out.setFromMatrixPosition(bone.matrixWorld));
  /** Lage eines Gelenks in den Koordinaten des Blobs — vom Skelett oder aus der Ruhelage. */
  const gelenk = (name, seite, out) => {
    if (B) return lokalP(B[seite ? name + seite.name : name], out);
    const p = RUHE_GELENK[name];
    return out.set(p[0] * (seite ? seite.vz : 1) * KS, p[1] * KS, p[2] * KS);
  };

  /**
   * Abspieltempo einer Bewegung. Mit `bpm` (Tempo der Musik) läuft eine aufgenommene Schleife so, dass sie genau eine
   * ganze Zahl von Schlägen dauert — bei schneller Musik lieber etwas zu schnell als zu langsam.
   */
  function tempoVon(clip, w) {
    if (!w.bpm || clip.userData?.beats) return w.tempo;
    const schlag = 60 / w.bpm;
    const eile = Math.min(1.4, Math.max(1, w.bpm / 120));
    const n = Math.max(1, Math.round(clip.duration / schlag / eile));
    return Math.min(1.7, Math.max(0.8, clip.duration / (n * schlag))) * w.tempo;
  }

  function starte(w) {
    // nicht in der Kern-Datei: nachladen und so lange stehen (update startet die Bewegung, sobald sie da ist);
    // steht sie auch in der großen Datei nicht, ist es ein errechneter Rave-Tanz
    if (!kit.clips.has(w.name)) ladeAlles().then(() => { if (kit && !kit.clips.has(w.name)) ladeBlobRave(); });
    const clip = kit.clips.get(w.name) || kit.clips.get('idle');
    if (!clip) return;
    let a = aktionen.get(clip.name);
    if (!a) {
      a = mixer.clipAction(clip);
      aktionen.set(clip.name, a);
    }
    if (a === aktuell) {
      a.timeScale = tempoVon(clip, w);
      return;
    }
    a.reset();
    a.setLoop(w.einmal ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = w.einmal;
    a.timeScale = tempoVon(clip, w);
    if (!aktuell) a.time = ((phase % 1) + 1) % 1 * clip.duration;
    a.setEffectiveWeight(1);
    a.fadeIn(aktuell ? w.fade : 0).play();
    if (aktuell) aktuell.fadeOut(w.fade);
    aktuell = a;
  }

  function baueSkelett() {
    skel = SkeletonUtils.clone(kit.rest);
    // nur die Knochen: das Netz der Vorlage würde sonst mitgezeichnet und beim Entsorgen der Figur für alle zerstört
    const netze = [];
    skel.traverse((o) => { if (o.isMesh) netze.push(o); });
    for (const o of netze) o.removeFromParent();
    skel.scale.setScalar(KS);
    inner.add(skel);
    B = {};
    skel.traverse((o) => { if (o.isBone) B[o.name] = o; });
    const noetig = ['Torso', 'Head', 'UpperArmL', 'LowerArmL', 'FistL', 'UpperArmR', 'LowerArmR', 'FistR', 'UpperLegL', 'LowerLegL', 'FootL', 'UpperLegR', 'LowerLegR', 'FootR'];
    if (!noetig.every((n) => B[n])) {
      inner.remove(skel);
      skel = null;
      B = null;
      kit = null; // unbrauchbare Datei: bei der Ruhelage bleiben
      return;
    }
    // Ruhe-Drehungen gegenüber dem Blob (unabhängig davon, wie er gerade steht: nur relativ zu inner)
    const merk = { p: inner.position.clone(), q: inner.quaternion.clone() };
    inner.position.set(0, 0, 0);
    inner.quaternion.identity();
    inner.updateWorldMatrix(true, true);
    inner.getWorldQuaternion(iq).invert();
    for (const n of ['Torso', 'Head', 'FootL', 'FootR']) ruhe[n] = lokalQ(B[n], new THREE.Quaternion()).invert();
    ruhe.torsoY = RUMPF_MITTE - lokalP(B.Torso, _v).y;
    ruhe.kopfY = KOPF_MITTE - lokalP(B.Head, _v).y;
    inner.position.copy(merk.p);
    inner.quaternion.copy(merk.q);
    mixer = new THREE.AnimationMixer(skel);
    starte(wunsch);
  }

  // Bogen durch drei Punkte (läuft bei t = 0,5 durch die Mitte): Gummi-Arm statt Knick
  const S = new THREE.Vector3(), E = new THREE.Vector3(), H = new THREE.Vector3(), C = new THREE.Vector3();
  const Ez = new THREE.Vector3(), aus = new THREE.Vector3(), quer = new THREE.Vector3(), tq = new THREE.Quaternion();
  const bogen = (p, a, m, b) => {
    C.copy(m).multiplyScalar(2).addScaledVector(a, -0.5).addScaledVector(b, -0.5);
    for (let i = 0; i < PUNKTE; i += 1) {
      const t = i / (PUNKTE - 1), w = 1 - t;
      p[i].set(0, 0, 0).addScaledVector(a, w * w).addScaledVector(C, 2 * w * t).addScaledVector(b, t * t);
    }
  };

  /**
   * Jedes Bild: Skelett weiterführen, Teile an die Gelenke hängen, Arme zu den Händen ziehen.
   * still: eingefroren — die Bewegung steht.
   */
  function update(dt, still = false) {
    if (!skel && kit) baueSkelett();
    if (skel) {
      if (aktuell && aktuell.getClip().name !== wunsch.name && kit.clips.has(wunsch.name)) starte(wunsch); // nachgeladen
      const sitzt = aktuell && aktuell.getClip().name === 'sit';
      sitzW += ((sitzt ? 1 : 0) - sitzW) * Math.min(1, dt * 9);
      skel.position.copy(SITZ).multiplyScalar(sitzW);
      // auf Schläge geeichter Tanz mit Takt: die Stelle in der Schleife kommt vom Takt, nicht von der Uhr
      // (auch der Tanz, der gerade ausblendet — sonst friert er für die Dauer der Überblendung ein)
      for (const a of aktionen.values()) {
        const schlaege = a.getClip().userData?.beats;
        if (!schlaege || !a.isScheduled()) continue;
        if (wunsch.takt === null) a.timeScale = wunsch.tempo;
        else {
          a.timeScale = 0;
          a.time = (((wunsch.takt / schlaege) % 1) + 1) % 1 * a.getClip().duration;
        }
      }
      mixer.update(still ? 0 : dt);
      inner.updateWorldMatrix(true, true);
      inner.getWorldQuaternion(iq).invert();
      lokalQ(B.Torso, rumpfA.quaternion).multiply(ruhe.Torso);
      lokalP(B.Torso, rumpfA.position).add(_v.set(0, ruhe.torsoY, 0).applyQuaternion(rumpfA.quaternion));
      lokalQ(B.Head, kopfA.quaternion).multiply(ruhe.Head);
      lokalP(B.Head, kopfA.position).add(_v.set(0, ruhe.kopfY, 0).applyQuaternion(kopfA.quaternion));
    }
    // Neigen (Schlag ausholen, Kopf hängen lassen): der Körper kippt um seine Mitte, der Kopf geht mit und nickt dazu
    const kn = Math.min(1, dt * 12);
    neig.rumpf += (neig.rumpfSoll - neig.rumpf) * kn;
    neig.kopf += (neig.kopfSoll - neig.kopf) * kn;
    if (Math.abs(neig.rumpf) > 1e-3 || Math.abs(neig.kopf) > 1e-3) {
      nq.setFromAxisAngle(X_ACHSE, neig.rumpf);
      kopfA.position.sub(rumpfA.position).applyQuaternion(nq).add(rumpfA.position);
      rumpfA.quaternion.premultiply(nq);
      kopfA.quaternion.premultiply(nq.setFromAxisAngle(X_ACHSE, neig.rumpf + neig.kopf));
    }
    const k = Math.min(1, dt * 14);
    beineGerade += (beineSoll - beineGerade) * Math.min(1, dt * 9);
    seiten.forEach((s, i) => {
      const hand = hands[i];
      // Hat das Spiel die Hand seit dem letzten Bild gesetzt? Dann gilt seine Lage — außer es ist die Ruhelage.
      if (!hand.position.equals(s.meins)) {
        s.roh.copy(hand.position);
        s.extern = s.roh.distanceToSquared(HAND_RUHE[i]) > 1e-6;
      }
      const ziel = s.halt || (s.extern ? s.roh : null);
      if (ziel) s.ziel.copy(ziel);
      s.w += ((ziel ? 1 : 0) - s.w) * k;
      if (s.w < 0.002) s.w = 0;

      aus.set(s.vz * schulterAus, 0, 0).applyQuaternion(rumpfA.quaternion);
      gelenk('UpperArm', s, S).add(aus);
      gelenk('LowerArm', s, E).add(aus);
      gelenk('Fist', s, H).add(aus);
      s.dick = 1;
      if (s.w > 0) {
        H.lerp(s.ziel, s.w);
        // Ellbogen für die gezogene Hand: hängt nach außen unten durch, solange der Arm nicht gestreckt ist
        const d = H.distanceTo(S);
        Ez.addVectors(S, H).multiplyScalar(0.5);
        if (d < ARM_LANG) {
          quer.set(s.vz * 0.55, -0.7, -0.35);
          _v.subVectors(H, S).normalize();
          quer.addScaledVector(_v, -quer.dot(_v)).normalize();
          Ez.addScaledVector(quer, 0.4 * Math.sqrt(ARM_LANG * ARM_LANG - d * d));
        } else {
          s.dick = 1 + (Math.max(0.55, Math.sqrt(ARM_LANG / d)) - 1) * s.w; // gedehnt: dünner
        }
        E.lerp(Ez, s.w);
      }
      bogen(s.pa, S, E, H);
      s.arm.setze(s.pa);
      hand.position.copy(H);
      s.meins.copy(H);

      gelenk('UpperLeg', s, S);
      gelenk('LowerLeg', s, E);
      gelenk('Foot', s, H);
      // gestreckt: der Fuß liegt in Verlängerung des Oberschenkels (im Sitzen also vorn auf dem Boden)
      if (beineGerade > 0.001) {
        const unten = E.distanceTo(H);
        _v.subVectors(E, S).normalize();
        H.lerp(_v.multiplyScalar(unten).add(E), beineGerade);
      }
      bogen(s.pb, S, E, H);
      s.bein.setze(s.pb);
      if (B) lokalQ(B[`Foot${s.name}`], tq).multiply(ruhe[`Foot${s.name}`]);
      else tq.identity();
      if (beineGerade > 0.001) tq.slerp(_q2.copy(tq).multiply(fussHoch), beineGerade); // Zehen nach oben
      s.fuss.quaternion.copy(tq);
      s.fuss.position.copy(H).add(_v.set(0, 0.03, 0.09).applyQuaternion(tq));
    });
  }

  return {
    update,
    /**
     * Punkte entlang der Arme (je Seite Schulter → Hand, Raum der Figur; jedes Bild neu): wer etwas ans Handgelenk hängt
     * (Partykeller: Schweißbänder, Armreifen), richtet es am letzten Stück vor der Hand aus statt an einer Schätzung.
     */
    armPunkte: seiten.map((s) => s.pa),
    /**
     * Dasselbe für die Beine (Hüfte → Fuß) und die beiden Füße (Mesh, Lage und Drehung jedes Bild neu) — Partykeller:
     * Hosen, Strümpfe und Schuhe folgen damit genau dem Skelett, auch beim Tanzen (seit 29.11.2026).
     */
    beinPunkte: seiten.map((s) => s.pb),
    fuesse: seiten.map((s) => s.fuss),
    /** Radius des nackten Arms bzw. Beins je Seite jetzt (gedehnte Arme werden dünner). */
    gliedRadius: (i, bein = false) => (bein ? BEIN_R : ARM_R * seiten[i].dick),
    /** 0…1: sitzt gerade (Bewegung „sit“), Beine gestreckt — wer Absätze trägt, steht nur im Stand höher. */
    get sitzGewicht() { return Math.max(sitzW, beineGerade); },
    /**
     * Bewegung wählen (Name eines Clips: idle, walk, jog, sit, groove …). einmal: abspielen und in der letzten Haltung
     * stehen bleiben; tempo: schneller/langsamer; fade: Überblendzeit in Sekunden. Tanzen zur Musik: bpm = Tempo der
     * Musik (aufgenommene Tänze passen ihre Schleife an), takt = laufender Schlag (Kommazahl, jedes Bild neu) — damit
     * laufen die Rave-Tänze genau auf den Schlag.
     */
    bewegung(name, { einmal = false, tempo = 1, fade = 0.2, bpm = 0, takt = null } = {}) {
      if (wunsch.name === name && wunsch.einmal === einmal && wunsch.tempo === tempo && wunsch.bpm === bpm) {
        wunsch.takt = takt;
        return;
      }
      wunsch = { name, einmal, tempo, fade, bpm, takt };
      if (mixer) starte(wunsch);
    },
    /** Körper und Kopf nach vorn neigen (Bogenmaß, negativ = zurück): Ausholen beim Schlag, Kopf hängen lassen. */
    neige(rumpf = 0, kopf = 0) {
      neig.rumpfSoll = rumpf;
      neig.kopfSoll = kopf;
    },
    /** Beine gerade nach vorn strecken (true) oder der Bewegung überlassen (false) — mit „sit“: am Boden sitzen. */
    streckeBeine(an) {
      beineSoll = an ? 1 : 0;
    },
    /** Hände festhalten (Koordinaten des Blobs), z. B. am Kartenfächer; null gibt die Hand wieder frei. */
    halte(rechts, links) {
      seiten[0].halt = rechts;
      seiten[1].halt = links;
    },
    /** Spieleabend (Chips): Bauch breiter und höher; die Arme setzen entsprechend weiter außen an. */
    setBauch(breite = 1, hoehe = 1) {
      // richtig dick: feineres Gitter, sonst sieht man am Umriss die Kanten
      if (breite > 1.5 && !body.userData.fein) {
        body.geometry.dispose();
        body.geometry = new THREE.CapsuleGeometry(RUMPF_R, RUMPF_L, 12, 40);
        body.userData.fein = true;
      }
      rumpfA.scale.set(breite, hoehe, breite);
      schulterAus = SCHULTER_AUS + (breite - 1) * RUMPF_R * 0.9;
    },
    /** Material der nackten Arme und Beine (avatars.js färbt es bei besonderen Farben um). */
    gliedMat,
    /** Sind die Bewegungen geladen und das Skelett eingehängt? (Vorher steht der Blob in der Ruhelage.) */
    get bereit() { return !!skel; },
  };
}
