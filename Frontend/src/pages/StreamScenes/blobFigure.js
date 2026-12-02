// blobFigure.js — die Blobs mit Skelett (Worldflip/scene/avatars.js + blobRig.js) als Figur für „Stream Starting“.
//
// Seit dem 1.12.2026 tanzen im Party-Saal Blobs statt der Comic-Figuren (Wunsch des Betreibers). Diese Datei gibt dem
// Blob dieselbe Schnittstelle wie früher die Comic-Figuren (play, setTimeScale, isDone, update, headTop,
// setOutfit, dispose …), damit partyDancers.js und partyDj.js ihn wie jede andere Figurart führen.
//
// Aussehen:
//   • Wer im Partykeller sein Aussehen am Konto hat, kommt genau so (Blob + Party-Sachen; sceneLink.requestBlob).
//   • Alle anderen bekommen einen festen Zufalls-Blob aus ihrer Twitch-ID. Thema Halloween: verkleidet,
//     Thema Weihnachten: mit Mütze.
//   • Freizügige Party-Sachen (Brust, Pimmel, Pimmel-Kostüm) zeigt die Stream-Szene nie — wie der Streamer-Modus des
//     Partykellers (saalSzene.js `zahm`), egal was am Konto steht. Auch der Flitzer bleibt hier angezogen.
//
// Tänze: dieselben Clips wie bei den Comic-Figuren (clips.glb) und die errechneten Rave-Tänze (raveMoves.js) — der
// Blob trägt dasselbe Skelett. Aufgenommene Tänze passt blobRig über `bpm` an die Musik an, Rave-Tänze laufen über
// `takt` genau auf den Schlag.
import * as THREE from 'three';
import { createAvatar } from '../Worldflip/scene/avatars.js';
import { ladeBlobKit, ladeBlobRave } from '../Worldflip/scene/blobRig.js';
import { normalizeSkin, FREIE_FARBEN, FREIE_HUETE, SKIN_FACES } from '../Worldflip/skins.js';
import { baueTeile } from '../Partykeller/scene/partyTeile.js';
import { sauberTeile, ohneOrtsDing, hatTeile, NUR_ADMIN } from '../Partykeller/teile.js';

/** Maßstab: der Blob ist in eigenen Einheiten gut 2,2 hoch — im Saal so groß wie zuvor die Comic-Figuren (1,6 m). */
export const BLOB_S = 0.7;
/** Gehtempo des Clips „walk“ bei Tempo 1 (Mannequin 1,05 m/s × Beinlängen-Verhältnis × Skelett 0,7 × Maßstab). */
export const BLOB_WALK_MPS = 1.05 * 1.132 * 0.7 * BLOB_S;
/** Höhe für das Namensschild über dem Figur-Ursprung (Scheitel 2,21 + Platz für einen Hut), in Blob-Einheiten. */
const KOPF_OBEN = 2.55;

// Popcorn im Kino (Blob-Einheiten, Koordinaten der Figur): Eimer auf dem Schoß, Wege der rechten Hand
const EIMER_ORT = new THREE.Vector3(0.06, 0.62, 0.52);
const HAND_RUHE = new THREE.Vector3(0.5, 0.98, 0.5);
const HAND_EIMER = new THREE.Vector3(0.1, 0.9, 0.56);
const HAND_MUND = new THREE.Vector3(0.12, 1.5, 0.52);
const GRIFF_S = 2.2;

/** Party-Sachen, die im Stream nie zu sehen sind (wie STREAMER_OHNE im Partykeller, dazu der Flitzer). */
export const NIE_IM_STREAM = ['brust', 'unten', 'kostuem', 'flitzer'];

// Verkleidungen für Halloween: [Hut, Outfit, Accessoire] aus Worldflip/skins.js (Namen dort)
const KOSTUEME = [
  [1, 11, 9],   // Spitzhut, Zauberer-Robe, Zauberstab
  [4, 0, 4],    // Hörner, Fledermausflügel
  [17, 3, 0],   // Wikingerhelm, Ritter
  [0, 6, 0],    // Dino
  [0, 9, 0],    // Ninja
  [15, 0, 0],   // Piratenhut
  [10, 0, 7],   // Katzenohren, Mini-Geist
  [0, 8, 0],    // Roboter
];
// Weihnachten: Weihnachtsmütze, ab und zu Pudelmütze
const FEST_HUETE = [23, 23, 12, 23];

let kit = null;
let bereit = null;
let bereitSitz = null;
/**
 * Nur die Grundbewegungen (stehen, gehen, sitzen — die kleine Datei): reicht für Kino und Planet. Liefert true, wenn
 * sie da sind; sonst stehen die Blobs still in ihrer Ruhelage (blobRig), statt zu fehlen.
 */
export function loadBlobBasics() {
  if (!bereitSitz) {
    bereitSitz = ladeBlobKit()
      .then((k) => { kit = kit || k; return !!k && k.clips.has('sit') && k.clips.has('walk'); })
      .catch(() => false);
  }
  return bereitSitz;
}
/**
 * Bewegungen der Blobs samt Rave-Tänzen laden (einmal). Liefert true, wenn getanzt werden kann — sonst nimmt die
 * Szene die Comic-Figuren als Ersatz.
 */
export function loadBlobFigures() {
  if (!bereit) {
    bereit = ladeBlobKit()
      .then((k) => { kit = k; return ladeBlobRave(); })
      .then(() => !!kit && kit.clips.has('walk') && kit.clips.has('salsa'))
      .catch(() => false);
  }
  return bereit;
}

/** Fester Startwert je Person (Twitch-ID oder Name) — derselbe Blob in jeder Szene. */
export function blobSeed(str) {
  let h = 2166136261;
  for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Kleiner fester Zufall je Person. */
function wuerfel(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822519) >>> 0;
    s = Math.imul(s ^ (s >>> 13), 3266489917) >>> 0;
    return ((s ^= s >>> 16) >>> 0) / 4294967296;
  };
}

/** Fester Zufalls-Blob aus der Twitch-ID. thema: 'halloween' → verkleidet, 'christmas' → Mütze. */
export function zufallsBlob(seed, thema = null) {
  const r = wuerfel(seed);
  const skin = {
    c: Math.floor(r() * FREIE_FARBEN),
    f: Math.floor(r() * SKIN_FACES.length),
    // gut die Hälfte trägt einen Hut — sonst sähe die Fläche wie ein Kostümfest aus
    h: r() < 0.55 ? 1 + Math.floor(r() * (FREIE_HUETE - 1)) : 0,
    m: 0,
    o: r() < 0.3 ? 1 + Math.floor(r() * 2) : 0,   // Smoking oder Hawaii
    a: 0,
  };
  if (thema === 'halloween') {
    const [h, o, a] = KOSTUEME[Math.floor(r() * KOSTUEME.length)];
    Object.assign(skin, { h, o, a });
  } else if (thema === 'christmas') {
    skin.h = FEST_HUETE[Math.floor(r() * FEST_HUETE.length)];
  }
  return { skin, teile: null };
}

/** Party-Sachen fürs Bild: sauber, ohne Orts-Dinge, ohne Betreiber-Platz bei Gästen, nie freizügig. */
function teileFuerStream(roh, chef) {
  if (!roh) return null;
  const t = { ...ohneOrtsDing(sauberTeile(roh)) };
  for (const p of NIE_IM_STREAM) t[p] = 0;
  if (!chef) for (const p of NUR_ADMIN) t[p] = 0;
  return hatTeile(t) ? t : null;
}

/**
 * @param {{ seed: number, look?: { skin: object, teile?: object }|null, thema?: string|null, chef?: boolean,
 *   scale?: number, popcorn?: boolean }} opts
 *   look: Aussehen vom Konto (sceneLink.requestBlob) — fehlt es, kommt der Zufalls-Blob der Person
 *   chef: der Kanalbetreiber (darf seine Betreiber-Outfits tragen)
 *   scale: Maßstab (Kino: kleiner, damit die Köpfe nicht vor der Leinwand stehen)
 *   popcorn: Eimer auf dem Schoß, die rechte Hand greift ab und zu hinein (Kino)
 */
export function buildBlobFigure({ seed, look = null, thema = null, chef = false, scale = BLOB_S, popcorn = false }) {
  const group = new THREE.Group();       // Lage und Drehung setzt die Szene; der DJ skaliert sie zusätzlich
  const halter = new THREE.Group();
  halter.scale.setScalar(scale);
  group.add(halter);
  // Kino: Popcorn-Eimer auf dem Schoß (hängt am Halter, nicht an der Figur — er übersteht jeden Umbau des Aussehens)
  let eimer = null;
  let griffAb = 4 + (seed % 700) / 100;  // Zeitpunkt des nächsten Griffs ins Popcorn
  if (popcorn) {
    eimer = new THREE.Group();
    const becher = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.32, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#c92f2f', roughness: 0.8, side: THREE.DoubleSide }));
    const fuellung = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f3e3a6', roughness: 1 }));
    fuellung.position.y = 0.1;
    fuellung.scale.y = 0.55;
    eimer.add(becher, fuellung);
    eimer.position.copy(EIMER_ORT);
    halter.add(eimer);
  }

  let av = null;
  let teile = null;
  let zeit = (seed % 1000) / 37;         // eigene Uhr je Figur (Atmen, Wippen der Sachen)
  let jetzt = { name: 'idle', fade: 0.2, tempo: 1, bpm: 0, einmal: false };
  let einmalRest = 0;                    // Sekunden, bis ein Einmal-Clip (Salto) durch ist
  let geht = false;

  const raeume = () => {
    teile?.dispose();
    teile = null;
    if (!av) return;
    av.group.removeFromParent();
    av.group.traverse((o) => {
      if (!o.isMesh && !o.isLineSegments) return;
      o.geometry?.dispose?.();
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) m?.dispose?.();
    });
    av = null;
  };

  const baue = (lk) => {
    raeume();
    const quelle = lk?.skin ? lk : zufallsBlob(seed, thema);
    // der „Platz“ bestimmt nur den Versatz des Atmens und den Ersatz für fehlende Felder
    av = createAvatar(seed % 89, normalizeSkin(quelle.skin, seed % 89));
    halter.add(av.group);
    // Das reine Weiß der Augen liegt über der Bloom-Schwelle des Saals (0,92) — sie strahlten wie Scheinwerfer
    av.augen.traverse((o) => {
      if (o.isMesh && o.material.isMeshBasicMaterial && o.material.color.r > 0.9 && o.material.color.g > 0.9 && o.material.color.b > 0.9) o.material.color.setScalar(0.82);
    });
    // Metall-Farben aus dem Laden (Gold, Chrom) leuchten von sich aus leicht — unter den Scheinwerfern des Saals
    // wurde daraus mit dem Bloom eine strahlende Kugel
    av.group.traverse((o) => {
      if (o.isMesh && o.material.isMeshStandardMaterial && o.material.metalness > 0.5 && o.material.emissive) o.material.emissive.multiplyScalar(0.35);
    });
    const satz = teileFuerStream(quelle.teile, chef);
    if (satz) {
      try { teile = baueTeile(av, satz, seed % 1000, {}); } catch (err) { console.warn('[blob] Party-Sachen nicht gebaut', err); teile = null; }
    }
    // Schatten nur von den großen Teilen (wie im Partykeller) — Augen, Finger und Zierrat fallen nicht auf
    halter.traverse((o) => {
      if (!o.isMesh) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if ((o.geometry.boundingSphere?.radius || 0) < 0.2) o.castShadow = false;
    });
  };
  baue(look);

  const sende = (takt) => av.bewegung(jetzt.name, { einmal: jetzt.einmal, tempo: jetzt.tempo, fade: jetzt.fade, bpm: jetzt.bpm, takt });

  return {
    group,
    glow: new THREE.Color('#ffffff'),
    /** Figur steht (Bewegungen sind beim Bau schon geladen — loadBlobFigures). */
    settled: true,
    get current() { return jetzt.name; },
    /**
     * Bewegung starten. opts: fade (s), timeScale (Tempo), bpm (Musik — aufgenommene Tänze passen ihre Schleife an),
     * once (einmal abspielen, danach isDone()).
     */
    play(name, { fade = 0.25, timeScale = 1, bpm = 0, once = false } = {}) {
      const tempo = Math.round(timeScale * 20) / 20;
      jetzt = { name, fade, tempo, bpm: Math.round(bpm), einmal: once };
      geht = name === 'walk' || name === 'jog';
      einmalRest = once ? (kit?.clips.get(name)?.duration || 1.5) / Math.max(0.2, tempo) : 0;
      sende(null);
    },
    setTimeScale(k) {
      const tempo = Math.round(k * 20) / 20;
      if (tempo === jetzt.tempo) return;
      jetzt = { ...jetzt, tempo };
    },
    isDone() { return jetzt.einmal && einmalRest <= 0; },
    /** beat: Takt der Szene (fortlaufend) — setzt die Rave-Tänze genau auf den Schlag. kick: Impuls auf dem Schlag. */
    update(dt, beat = null, kick = 0) {
      zeit += dt;
      if (einmalRest > 0) einmalRest -= dt;
      sende(beat);
      // Griff ins Popcorn: die Hand VOR av.update setzen (der Arm zieht sich dann in diesem Bild hinterher);
      // sonst exakt die Ruhelage — sie heißt „Arm frei“ (blobRig)
      if (eimer && av.hands?.[1]) {
        if (zeit > griffAb + GRIFF_S) griffAb = zeit + 5 + ((seed + Math.floor(zeit)) % 9);
        const k = (zeit - griffAb) / GRIFF_S;
        if (k > 0 && k < 1) {
          // hinein (0…0,3), zum Mund (0,3…0,7), zurück (0,7…1)
          const [a, b, w] = k < 0.3 ? [HAND_RUHE, HAND_EIMER, k / 0.3] : k < 0.7 ? [HAND_EIMER, HAND_MUND, (k - 0.3) / 0.4] : [HAND_MUND, HAND_RUHE, (k - 0.7) / 0.3];
          av.hands[1].position.lerpVectors(a, b, w * w * (3 - 2 * w));
        } else av.hands[1].position.copy(HAND_RUHE);
      }
      av.update(zeit, dt);
      // Party-Sachen NACH der Figur: Kleidung an Armen und Beinen liest die Skelett-Punkte dieses Bilds
      teile?.update(zeit, dt, { kick, geht, tanzt: !geht && jetzt.name !== 'idle', twerk: false, camera: null, klaps: 0, partner: null });
    },
    /** Oberkante für das Namensschild (Figur-Koordinaten). */
    headTop() { return KOPF_OBEN * scale; },
    /** Kopf drehen (Kino: ab und zu umschauen) — der Blob dreht sich dafür als Ganzes ein Stück im Sessel. */
    setLook(yaw = 0) { halter.rotation.y = yaw * 0.55; },
    /** Einblenden (0…1): Der Blob hat zu viele Stoffe für echte Durchsicht — er wächst die letzten 15 % hinein. */
    setOpacity(o) {
      const k = Math.min(1, Math.max(0, o));
      halter.visible = k > 0.02;
      halter.scale.setScalar(scale * (0.85 + 0.15 * k));
    },
    /** Neues Aussehen ({ skin, teile } vom Konto oder null = Zufalls-Blob) — der laufende Tanz geht weiter. */
    setOutfit(lk) {
      baue(lk);
      sende(null);
    },
    /** Thema gewechselt: nur für Zufalls-Blobs von Bedeutung (die Szene baut dann neu). */
    setThema(t) { thema = t; },
    setAvatar() {},
    setGlow() {},
    dispose() { raeume(); },
  };
}
