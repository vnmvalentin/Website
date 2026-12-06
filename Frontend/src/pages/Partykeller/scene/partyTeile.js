// scene/partyTeile.js — die Party-Sachen am Blob (Liste: ../teile.js): Sachen für die Hand, Party-Kleidung, Spaßteile.
//
// baueTeile(av, teile) hängt die gewählten Stücke an Kopf, Körper und Hände der Figur und gibt zurück, was die Szene
// jedes Bild ruft (update) und beim Wechsel braucht (dispose). Die Spaßteile sind bewusst wie aus Knete: runde,
// einfarbige Formen in der Farbe des Blobs.
//
// Maße in Einheiten des Blobs. Kopf: Kugel mit Radius 0,43, das Gesicht zeigt nach +z, die Augen liegen bei
// (±0,16 | 0,06 | 0,47). Körper: Kapsel mit Radius 0,42, Mitte im Nullpunkt, von −0,515 bis +0,515 hoch, vorn ist +z
// (seit dem Skelett-Umbau; davor Radius 0,46 und ±0,77). Der Kopf sitzt 0,75 über der Körpermitte und taucht in den
// Körper ein: Die Naht zwischen beiden liegt bei y ≈ 0,42 (Kreis mit Radius 0,27) — alles um den Hals muss darunter
// auf der oberen Halbkugel des Körpers liegen (reifAuf), sonst schneidet es durch den Kopf.
// Hände: Kugeln mit Radius 0,14 ohne eigene Drehung — was daran hängt, steht aufrecht.
import * as THREE from "three";
import { DING, nurGanz } from "../teile.js";
import { PLUESCH, bauePluesch } from "./pluesch.js";
import { baueLadenTeile } from "./partyTeileLaden.js";
import { baueKleidung } from "./partyKleidung.js";
import { baueKopfTeile } from "./partyKopfTeile.js";
import { baueHaare } from "./partyHaare.js";
import { baueRueckenTeile } from "./partyRueckenTeile.js";
import { baueTreueTeile } from "./partyTreue.js";
import { baueGeschenkTeile, ohneUnterGeschenk } from "./partyGeschenke.js";
import { HOELLENFUERST, baueHoellenfuerst } from "./hoellenfuerst.js";
import { BASS_TITAN, baueBassTitan } from "./bassTitan.js";
import { SCHULTER, baueTier } from "./casinoTiere.js";
import { baueWaffe } from "./uniform.js";

const KOPF_R = 0.43;
// Der Körper des Blobs (blobRig.js RUMPF_R, RUMPF_L): Kapsel mit Radius 0,42; das gerade Stück reicht nur von −0,095
// bis +0,095, darüber und darunter sitzt je eine Halbkugel (Unterkante −0,515).
const RUMPF_R = 0.42;
const RUMPF_GERADE = 0.095;
// Slip: so weit unter dem „Äquator“ der unteren Halbkugel beginnt er (Anteil von π: 0,5 = am Äquator)
const SLIP_AB = 0.6;
const NEON = ["#39ff14", "#ff3fd0", "#19d3ff", "#fff23a", "#ff7a1a"];
const BALLON = ["#ff3f5f", "#ffd23f", "#3fa7ff", "#5fe08a", "#c77dff"];
const ROSA = "#ff4fa3";

/**
 * @param {object} av Figur (Worldflip/scene/avatars.js): kopf, rumpf, hands, hut, outfitTeile, color
 * @param {object} teile sauberer Satz aus ../teile.js
 * @param {number} id Nummer der Person (für Farben, die je Person verschieden sein sollen)
 * @param {{ stange?: boolean, vorab?: boolean }} mehr stange: an der Stange — eigenes Outfit und Hut weg, dafür lange
 *   Haare; vorab: Probe-Figur beim Vorab-Übersetzen (baut jedes Stück, auch wo eins das andere ersetzt)
 */
export function baueTeile(av, teile, id = 0, mehr = {}) {
  // (Runde 69: der Sternenmantel — Geschenk vom Betreiber — ersetzt Rückenstücke)
  // (Runde 75: der Ganzkörper-Skin des Betreibers deckt die ganze Figur — beim Vorab-Übersetzen wird trotzdem alles gebaut)
  teile = mehr.vorab ? teile : nurGanz(teile);
  teile = ohneUnterGeschenk(teile, !!mehr.vorab);
  const dinge = []; // alles, was beim Entsorgen wieder weg muss
  const laeufe = []; // (time, dt, ctx) => void
  const geos = new Set();
  const mats = new Set();
  const haut = av.color;

  const std = (color, mehr = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...mehr });
    mats.add(m);
    return m;
  };
  const leucht = (color, mehr = {}) => {
    const m = new THREE.MeshBasicMaterial({ color, toneMapped: false, ...mehr });
    mats.add(m);
    return m;
  };
  /**
   * Mesh an ein Elternteil hängen und zum Aufräumen merken. (Bis zum 29.11.2026 merkte sich nur `gruppe` seine Gruppen;
   * ein Stück, das direkt am Körper hing — Kragen und Kordeln des Hoodies, Nieten, Gürtelschnallen, Rucksack —, blieb
   * nach dem Ausziehen an der Figur hängen: die Geometrie war freigegeben, three.js lud sie beim nächsten Bild einfach
   * neu. Nutzer: „vom Hoodie bleibt der Kragen hinten stecken, wenn man ihn wieder auszieht“.)
   */
  const teil = (geo, mat, eltern, x = 0, y = 0, z = 0) => {
    geos.add(geo);
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    o.castShadow = true;
    eltern.add(o);
    dinge.push(o);
    return o;
  };
  /** Gruppe an der Figur (Kopf, Körper, Hand): alles darin verschwindet beim Entsorgen mit ihr. */
  const gruppe = (eltern, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    eltern.add(g);
    dinge.push(g);
    return g;
  };
  const kugel = (r, seg = 14) => new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.7)));
  /** Stück einer Kugelschale um den Körper oder Kopf: phi um die Hochachse (vorn = π/2), theta von oben. */
  const schale = (r, phi0, phiL, theta0, thetaL) => new THREE.SphereGeometry(r, 20, 12, phi0, phiL, theta0, thetaL);

  // Gold der VIP-Stücke: Metall ohne Spiegelbild wäre im Saal grau — deshalb leuchtet es leicht in der eigenen Farbe
  const gold = () => std("#e9b93a", { metalness: 0.75, roughness: 0.3, emissive: "#8a6410", emissiveIntensity: 0.6 });

  const K = av.kopf;
  const R = av.rumpf;
  const [re, li] = av.hands;
  let ohneHut = false;
  let ohneOutfit = false;
  let ohneAugen = false; // unter einem geschlossenen Helm (die Augen ragten sonst durch ihn hindurch)
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const UNTEN = new THREE.Vector3(0, -1, 0);
  /**
   * Stofflappen auf der unteren Halbkugel des Körpers: oben (am Bund) w0 breit, unten (im Schritt) w1 — Winkel im
   * Bogenmaß nach links und rechts. hinten: auf der Rückseite. So entsteht ein Slip mit hohem Beinausschnitt statt
   * einer rundum geschlossenen Halbkugel (die sah aus wie eine Windel — Nutzer 24.11.2026).
   */
  const lappen = (r, w0, w1, hinten = false, kurve = 0.75) => {
    const N = 10;
    const M = 12;
    const pos = [];
    const idx = [];
    for (let j = 0; j <= M; j += 1) {
      const v = j / M;
      const th = Math.PI * (SLIP_AB + (0.987 - SLIP_AB) * v);
      const halb = w0 + (w1 - w0) * Math.pow(v, kurve);
      for (let i = 0; i <= N; i += 1) {
        const a = ((i / N) * 2 - 1) * halb;
        pos.push(r * Math.sin(th) * Math.sin(a), r * Math.cos(th), r * Math.sin(th) * Math.cos(a) * (hinten ? -1 : 1));
      }
    }
    for (let j = 0; j < M; j += 1) {
      for (let i = 0; i < N; i += 1) {
        const p = j * (N + 1) + i;
        idx.push(p, p + N + 1, p + 1, p + 1, p + N + 1, p + N + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };

  /**
   * Ein Reif, der genau auf der oberen Halbkugel des Körpers aufliegt: vorn auf Höhe yVorn, hinten auf yHinten (über
   * der Körpermitte), dick = Radius des Reifs selbst. Jeder ebene Schnitt durch eine Kugel ist ein Kreis — der Reif
   * liegt also rundum auf, nicht nur vorn und hinten. → { y, z, kipp, r }: Mitte, Neigung um x (vorn tiefer), Radius.
   */
  const reifAuf = (yVorn, yHinten, dick = 0) => {
    const u = RUMPF_R + dick;
    const zBei = (y) => Math.sqrt(Math.max(0, u * u - (y - RUMPF_GERADE) ** 2));
    const zv = zBei(yVorn);
    const zh = -zBei(yHinten);
    return { y: (yVorn + yHinten) / 2, z: (zv + zh) / 2, kipp: Math.atan2(yHinten - yVorn, zv - zh), r: Math.hypot(yHinten - yVorn, zv - zh) / 2 };
  };
  const HOCH = new THREE.Vector3(0, 1, 0);
  /**
   * Richtung von der Hand den Unterarm hinauf (Seite i: 0 rechts, 1 links) → in ziel, normiert. Aus den Punkten des
   * Arm-Schlauchs (blobRig.js armPunkte) — das letzte Stück vor der Hand. Vorher stand hier eine geschätzte Schulter:
   * Bei gebeugtem Arm saßen Schweißbänder und Armreifen schief neben dem Arm (Nutzer 29.11.2026).
   */
  const armHinauf = (i, ziel) => {
    const p = av.armPunkte?.[i];
    const hand = av.hands[i];
    if (p && p.length > 3) return ziel.subVectors(p[p.length - 4], p[p.length - 1]).normalize();
    return ziel.set(i ? 0.4 : -0.4, 1.3, 0).sub(hand.position).normalize();
  };

  // ── Lange Haare: gewählt (Platz „haare“, für alle) oder an der Stange (Hut und eigenes Outfit sind dort weg; ohne
  // gewählte Farbe blond) ──
  if (mehr.stange) {
    ohneHut = true;
    ohneOutfit = true;
  }
  // (die Haare selbst — lange Haare und alle Frisuren — baut seit Runde 55 scene/partyHaare.js, unten bei den anderen
  // Teilen: baueHaare)

  // ── Sache in der linken Hand ──
  let nutzAb = -9; // wann zuletzt benutzt (Uhr der Szene)
  if (teile.ding) {
    // in der rechten Hand (Nutzer 25.11.2026; vorher links — das Glas ist dafür in die linke gewandert)
    const d = gruppe(re, 0, 0.08, 0.03);
    if (teile.ding === DING.wunderkerze) {
      teil(new THREE.CylinderGeometry(0.011, 0.011, 0.52, 6), std("#8a8f99", { metalness: 0.6, roughness: 0.4 }), d, 0, 0.26, 0);
      const glut = teil(kugel(0.03, 8), leucht("#ffe9a8"), d, 0, 0.52, 0);
      const funkenMat = leucht("#fff3c4");
      const funken = [0, 1, 2, 3, 4, 5].map(() => teil(new THREE.OctahedronGeometry(0.03), funkenMat, d));
      laeufe.push((time) => {
        glut.scale.setScalar(1 + Math.sin(time * 31) * 0.25);
        funken.forEach((f, i) => {
          // jeder Funke springt in kurzen Abständen an eine neue Stelle um die Spitze
          const schritt = Math.floor(time * 22 + i * 1.7);
          const w = schritt * 2.399 + i;
          const weit = 0.05 + ((schritt * 7 + i * 3) % 5) * 0.022;
          f.position.set(Math.cos(w) * weit, 0.52 + Math.sin(w * 1.7) * weit, Math.sin(w) * weit);
          f.scale.setScalar(0.5 + ((schritt + i) % 3) * 0.4);
          f.rotation.set(w, w * 1.3, 0);
        });
      });
    } else if (teile.ding === DING.troete) {
      const horn = teil(new THREE.ConeGeometry(0.075, 0.24, 14, 1, true), std("#ffd23f", { side: THREE.DoubleSide }), d, 0, 0.1, 0.12);
      horn.rotation.x = -Math.PI / 2; // die weite Öffnung nach vorn
      teil(new THREE.TorusGeometry(0.075, 0.012, 6, 16), std("#ff3f5f"), d, 0, 0.1, 0.24);
      // die Papierzunge rollt sich beim Blasen aus
      const zunge = teil(new THREE.BoxGeometry(0.06, 0.012, 0.34), std(ROSA), d, 0, 0.1, 0.24);
      zunge.geometry.translate(0, 0, 0.17);
      zunge.scale.z = 0.02;
      laeufe.push((time) => {
        const t = time - nutzAb;
        zunge.scale.z = t > 0 && t < 0.9 ? Math.max(0.02, Math.sin((t / 0.9) * Math.PI)) : 0.02;
      });
    } else if (teile.ding === DING.finger) {
      const schaum = std(NEON[id % NEON.length], { roughness: 0.9 });
      teil(new THREE.BoxGeometry(0.36, 0.3, 0.13), schaum, d, 0, 0.16, 0);
      teil(new THREE.BoxGeometry(0.11, 0.36, 0.13), schaum, d, 0.02, 0.48, 0);
      teil(new THREE.BoxGeometry(0.1, 0.16, 0.13), schaum, d, -0.2, 0.2, 0).rotation.z = 0.5;
    } else if (teile.ding === DING.ballon) {
      const halter = gruppe(d);
      teil(new THREE.CylinderGeometry(0.005, 0.005, 1.15, 5), std("#e8e8ee"), halter, 0, 0.58, 0);
      const ballon = teil(kugel(0.3, 18), std(BALLON[id % BALLON.length], { roughness: 0.25 }), halter, 0, 1.42, 0);
      ballon.scale.y = 1.16;
      teil(new THREE.ConeGeometry(0.04, 0.06, 8), ballon.material, halter, 0, 1.08, 0);
      laeufe.push((time, dt, ctx) => {
        // er hängt beim Laufen nach und wiegt sich sonst leicht
        halter.rotation.x = Math.sin(time * 1.3 + id) * 0.07 - (ctx.geht ? 0.3 : 0);
        halter.rotation.z = Math.sin(time * 0.9 + id * 2) * 0.09;
      });
    } else if (teile.ding === DING.blasen) {
      const plastik = std("#3fa7ff", { roughness: 0.4 });
      teil(new THREE.BoxGeometry(0.09, 0.12, 0.24), plastik, d, 0, 0.1, 0.08);
      teil(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12), std("#ffd23f"), d, 0, 0.1, 0.22).rotation.x = Math.PI / 2;
      const hauch = leucht("#c8eeff", { transparent: true, opacity: 0.5, depthWrite: false });
      const blasen = [0, 1, 2, 3, 4].map(() => teil(kugel(0.06, 10), hauch, d));
      laeufe.push((time) => {
        blasen.forEach((b, i) => {
          const p = (((time * 0.45 + i / 5) % 1) + 1) % 1;
          b.position.set(Math.sin(i * 2.1 + p * 4) * 0.2 * p, 0.1 + p * 0.95, 0.25 + p * 0.7);
          b.scale.setScalar(Math.max(0.001, Math.sin(p * Math.PI) * (0.7 + (i % 3) * 0.35)));
        });
      });
    } else if (teile.ding === DING.faecher) {
      const blatt = teil(new THREE.CircleGeometry(0.34, 14, 0, Math.PI), std("#ff5f8f", { side: THREE.DoubleSide, roughness: 0.8 }), d, 0, 0.06, 0);
      teil(new THREE.CircleGeometry(0.12, 10, 0, Math.PI), std("#3a2416", { side: THREE.DoubleSide }), d, 0, 0.06, 0.004);
      laeufe.push((time) => {
        d.rotation.y = Math.sin(time * 8) * 0.55;
        blatt.rotation.x = Math.sin(time * 8 + 1) * 0.12;
      });
    } else if (teile.ding === DING.kanone) {
      const rohr = teil(new THREE.CylinderGeometry(0.075, 0.06, 0.36, 12), std("#e0b030", { metalness: 0.6, roughness: 0.35 }), d, 0, 0.18, 0.06);
      rohr.rotation.x = 0.45;
      teil(new THREE.TorusGeometry(0.076, 0.014, 6, 14), std("#c8372d"), d, 0, 0.33, 0.13).rotation.x = Math.PI / 2 + 0.45;
      laeufe.push((time) => {
        // Rückstoß beim Schuss
        const t = time - nutzAb;
        d.position.y = 0.08 - (t > 0 && t < 0.25 ? Math.sin((t / 0.25) * Math.PI) * 0.1 : 0);
      });
    } else if (teile.ding === DING.kippe) {
      // Kippe zwischen den Fingern: Filter, Papier, Glut. Von der Spitze steigt ein dünner Faden Rauch; beim Ziehen
      // (F) glüht sie auf, und kurz darauf kommt der Rauch in drei Wolken aus dem Mund.
      const stab = gruppe(d, 0, 0.05, 0.05);
      stab.rotation.x = 1.15;
      teil(new THREE.CylinderGeometry(0.016, 0.016, 0.07, 8), std("#c98a3a"), stab, 0, 0.035, 0);
      teil(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 8), std("#f1ece0"), stab, 0, 0.15, 0);
      const glutMat = leucht("#ff6a1f");
      teil(new THREE.CylinderGeometry(0.0165, 0.0165, 0.025, 8), glutMat, stab, 0, 0.24, 0);
      const rauch = (eltern) => {
        const m = new THREE.MeshBasicMaterial({ color: "#c9ccd6", transparent: true, opacity: 0, depthWrite: false });
        mats.add(m);
        const o = teil(kugel(0.07, 8), m, eltern);
        o.castShadow = false;
        o.visible = false;
        return o;
      };
      const faden = rauch(stab);
      const mund = gruppe(av.kopf, 0, -0.16, 0.44);
      const wolken = [0, 1, 2].map(() => rauch(mund));
      laeufe.push((time) => {
        // der Faden von der Spitze: steigt alle 1,6 s neu auf und löst sich dabei auf
        const f = (time * 0.62) % 1;
        faden.visible = true;
        faden.position.set(Math.sin(time * 2.1) * 0.02 * f, 0.26 + f * 0.05, -f * 0.3);
        faden.scale.setScalar(0.25 + f * 0.7);
        faden.material.opacity = 0.32 * (1 - f);
        // ziehen und ausatmen
        const t = time - nutzAb;
        glutMat.color.set(t > 0 && t < 0.8 ? "#ffd27a" : "#ff6a1f");
        wolken.forEach((w, i) => {
          const s = (t - 1.0 - i * 0.22) / 1.7; // 0 … 1: so weit ist diese Wolke
          w.visible = s > 0 && s < 1;
          if (!w.visible) return;
          w.position.set((i - 1) * 0.06 * s, 0.1 * s + 0.16 * s * s, 0.12 + s * 0.75);
          w.scale.setScalar(0.5 + s * 2.6);
          w.material.opacity = 0.42 * (1 - s) * Math.min(1, s * 8);
        });
      });
    } else if (teile.ding === DING.sekt) {
      // VIP: Sektflasche — grüner Bauch, Schulter, Hals mit goldener Folie; sie wippt im Takt mit
      const glas = std("#1f6b45", { roughness: 0.2, emissive: "#0f3a25", emissiveIntensity: 0.6 });
      const fl = gruppe(d, 0, 0, 0.02);
      fl.rotation.x = 0.18;
      teil(new THREE.CylinderGeometry(0.062, 0.062, 0.24, 14), glas, fl, 0, 0.12, 0);
      teil(new THREE.CylinderGeometry(0.024, 0.062, 0.1, 14), glas, fl, 0, 0.29, 0);
      teil(new THREE.CylinderGeometry(0.0235, 0.0235, 0.07, 10), glas, fl, 0, 0.375, 0);
      const folie = gold();
      teil(new THREE.CylinderGeometry(0.027, 0.026, 0.09, 10), folie, fl, 0, 0.455, 0);
      teil(kugel(0.03, 8), folie, fl, 0, 0.51, 0);
      teil(new THREE.CylinderGeometry(0.0635, 0.0635, 0.09, 14, 1, true), std("#f4efe2", { roughness: 0.8 }), fl, 0, 0.13, 0);
      laeufe.push((time, dt, ctx) => {
        fl.rotation.z = Math.sin(time * 2.1 + id) * 0.06 + ctx.kick * 0.1;
      });
    } else if (teile.ding === DING.mikro) {
      // VIP: goldenes Mikrofon — Griff, Ring, Korb
      const g = gold();
      const mk = gruppe(d, 0, 0, 0.03);
      mk.rotation.x = 0.35;
      teil(new THREE.CylinderGeometry(0.026, 0.021, 0.27, 12), g, mk, 0, 0.13, 0);
      teil(new THREE.CylinderGeometry(0.034, 0.03, 0.03, 12), std("#17171c", { roughness: 0.4 }), mk, 0, 0.275, 0);
      teil(kugel(0.062, 14), std("#f6d877", { metalness: 0.6, roughness: 0.45, emissive: "#a67c1a", emissiveIntensity: 0.6, flatShading: true }), mk, 0, 0.34, 0);
    } else if (teile.ding === DING.peitsche) {
      // VIP (rotes Zimmer): Peitsche — Griff mit Knauf, daran ein Riemen, der in einem Bogen herabfällt
      const leder = std("#2a0a10", { roughness: 0.7, emissive: "#2a0a10", emissiveIntensity: 0.4 });
      const pt = gruppe(d, 0, 0, 0.03);
      pt.rotation.x = 0.5;
      teil(new THREE.CylinderGeometry(0.022, 0.028, 0.3, 10), std("#0d0b10", { roughness: 0.5 }), pt, 0, 0.12, 0);
      teil(kugel(0.036, 10), gold(), pt, 0, -0.04, 0);
      const bogen = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.27, 0), new THREE.Vector3(0, 0.5, 0.1), new THREE.Vector3(0, 0.52, 0.34), new THREE.Vector3(0, 0.3, 0.5), new THREE.Vector3(0, 0.02, 0.56)]);
      teil(new THREE.TubeGeometry(bogen, 18, 0.011, 6), leder, pt);
    } else if (teile.ding === DING.handschellen) {
      // VIP (rotes Zimmer): Handschellen — ein Ring um die Hand, der andere baumelt an drei Kettengliedern
      const stahl = std("#c9ccd4", { metalness: 0.85, roughness: 0.25, emissive: "#5a5d66", emissiveIntensity: 0.5 });
      const hs = gruppe(d, 0, 0.02, 0.02);
      teil(new THREE.TorusGeometry(0.075, 0.015, 6, 16), stahl, hs, 0, 0.05, 0);
      for (let i = 0; i < 3; i += 1) teil(new THREE.TorusGeometry(0.022, 0.008, 5, 8), stahl, hs, 0, -0.045 - i * 0.04, 0).rotation.y = (i % 2) * (Math.PI / 2);
      teil(new THREE.TorusGeometry(0.075, 0.015, 6, 16), stahl, hs, 0, -0.24, 0);
    } else if (teile.ding === DING.pistole) {
      // GEHEIMNIS (Runde 70): die Pistole des Türstehers — dieselbe wie bei der Polizei (scene/uniform.js). In Ruhe zeigt
      // der Lauf schräg nach unten, beim Schuss (F) nach oben: ein Schuss in die Luft. An der Mündung (gut 46 cm vor der
      // Hand) blitzt es kurz, danach steigt ein Wölkchen Rauch auf. Kein Licht dazu, nur Leuchtfarbe.
      const waffe = baueWaffe(d);
      waffe.traverse((o) => {
        if (!o.isMesh) return;
        geos.add(o.geometry);
        mats.add(o.material);
      });
      const blitz = gruppe(d, 0, 0.043, 0.62); // (die Flamme reicht 22 cm nach hinten: so bleibt sie vor der Mündung)
      const flamme = teil(new THREE.OctahedronGeometry(0.09), leucht("#ffc55a"), blitz);
      flamme.scale.set(1, 1, 2.4);
      teil(new THREE.OctahedronGeometry(0.045), leucht("#fff6d8"), blitz, 0, 0, -0.03);
      blitz.visible = false;
      const qualmMat = new THREE.MeshBasicMaterial({ color: "#c9ccd6", transparent: true, opacity: 0, depthWrite: false });
      mats.add(qualmMat);
      const qualm = teil(kugel(0.05, 8), qualmMat, d, 0, 0.043, 0.5);
      qualm.castShadow = false;
      qualm.visible = false;
      laeufe.push((time) => {
        const t = time - nutzAb;
        // hoch, solange die Hand oben ist (Szene: 0,2 s hinauf, bis 0,55 s oben, bis 0,8 s wieder unten)
        const w0 = Math.max(0, Math.min(1, (t + 0.2) / 0.2, (0.8 - t) / 0.25));
        const w = w0 * w0 * (3 - 2 * w0);
        const rueck = t > 0 && t < 0.12 ? Math.sin((t / 0.12) * Math.PI) * 0.35 : 0;
        d.rotation.x = 0.6 + (-1.45 - 0.6) * w - rueck;
        blitz.visible = t >= 0 && t < 0.09;
        blitz.rotation.z = t * 40;
        const s = (t - 0.05) / 0.9; // 0 … 1: so weit ist der Rauch
        qualm.visible = s > 0 && s < 1;
        if (!qualm.visible) return;
        qualm.position.set(0, 0.043 + s * 0.06, 0.5 + s * 0.12);
        qualm.scale.setScalar(0.6 + s * 2.2);
        qualmMat.opacity = 0.5 * (1 - s);
      });
    } else if (PLUESCH[teile.ding]) {
      // Gewinn aus dem Greifautomaten (Runde 38): das Kuscheltier sitzt in der Hand, größer als im Automaten, und
      // schaukelt ein wenig mit
      const pl = bauePluesch(PLUESCH[teile.ding], { teil, std, gruppe, merke: (f) => geos.add(f) }, d);
      pl.scale.setScalar(1.6);
      pl.position.set(0, -0.06, 0.1);
      laeufe.push((time) => {
        pl.rotation.y = Math.sin(time * 1.4 + id) * 0.3;
        pl.rotation.z = Math.sin(time * 2.1 + id) * 0.08;
      });
    } else if (teile.ding === DING.geld) {
      // VIP: Geldfächer — sieben Scheine, aufgefächert; jeder liegt ein paar Millimeter vor dem nächsten
      const schein = std("#5fb37a", { roughness: 0.85, side: THREE.DoubleSide, emissive: "#1f5a36", emissiveIntensity: 0.45 });
      const band = std("#e8f2e4", { roughness: 0.9, side: THREE.DoubleSide });
      const fa = gruppe(d, 0, 0.02, 0);
      for (let i = 0; i < 7; i += 1) {
        const blatt = gruppe(fa, 0, 0, (i - 3) * 0.005);
        blatt.rotation.z = (i - 3) * -0.24;
        teil(new THREE.PlaneGeometry(0.14, 0.32), schein, blatt, 0, 0.19, 0);
        teil(new THREE.PlaneGeometry(0.04, 0.32), band, blatt, 0, 0.19, 0.0015);
      }
      laeufe.push((time) => {
        fa.rotation.y = Math.sin(time * 7) * 0.5; // man fächelt sich damit Luft zu
      });
    }
  }

  // ── Brille ──
  if (teile.brille === 1) {
    // Regenbogen-Brille: jeder Rand aus sechs Bögen in sechs Farben, bunte Gläser
    const g = gruppe(K, 0, 0.06, 0.47);
    const farben = ["#ff3f3f", "#ff9a1f", "#f2e21b", "#35e06a", "#2f6bff", "#b44dff"];
    for (const vz of [-1, 1]) {
      farben.forEach((f, i) => {
        const bogen = teil(new THREE.TorusGeometry(0.125, 0.024, 6, 6, Math.PI / 3 + 0.03), leucht(f), g, vz * 0.16, 0, 0.02);
        bogen.rotation.z = (i * Math.PI) / 3;
      });
      teil(new THREE.CircleGeometry(0.115, 18), leucht(vz < 0 ? "#ff5fd0" : "#3fd0ff", { transparent: true, opacity: 0.5, depthWrite: false }), g, vz * 0.16, 0, 0.02);
      // Bügel am Kopf entlang nach hinten
      // (vom Rand des Glases nach hinten, bis er den Kopf berührt — vorher zeigte das vordere Ende
      // nach außen und das hintere steckte im Kopf: von vorn standen die Bügel wie Flügel ab)
      const buegel = teil(new THREE.BoxGeometry(0.02, 0.025, 0.31), leucht(farben[vz < 0 ? 0 : 4]), g, vz * 0.335, 0, -0.125);
      buegel.rotation.y = -vz * 0.33;
    }
    teil(new THREE.BoxGeometry(0.08, 0.025, 0.02), leucht("#f2e21b"), g, 0, 0.02, 0.02);
  } else if (teile.brille === 2) {
    // Lamellen-Brille: breiter Rahmen mit Querstreben
    const g = gruppe(K, 0, 0.06, 0.5);
    const m = leucht(NEON[1]);
    for (let i = 0; i < 5; i += 1) teil(new THREE.BoxGeometry(0.64, 0.024, 0.03), m, g, 0, -0.1 + i * 0.05, 0);
    for (const vz of [-1, 1]) {
      teil(new THREE.BoxGeometry(0.03, 0.24, 0.03), m, g, vz * 0.32, 0, 0);
      const buegel = teil(new THREE.BoxGeometry(0.025, 0.03, 0.31), m, g, vz * 0.36, 0.04, -0.15);
      buegel.rotation.y = -vz * 0.165; // hinten weiter außen: am Kopf entlang (siehe Regenbogen-Brille)
    }
    teil(new THREE.BoxGeometry(0.04, 0.24, 0.03), m, g, 0, 0, 0);
  } else if (teile.brille === 3) {
    // VIP: goldene Sonnenbrille — dunkle Gläser in goldenen Rändern, Steg, Bügel am Kopf entlang
    const g = gruppe(K, 0, 0.06, 0.47);
    const rand = gold();
    const dunkel = std("#0d0d12", { roughness: 0.15, metalness: 0.5, emissive: "#1a1408", emissiveIntensity: 0.5 });
    for (const vz of [-1, 1]) {
      teil(new THREE.TorusGeometry(0.128, 0.02, 6, 20), rand, g, vz * 0.16, 0, 0.02);
      teil(new THREE.CircleGeometry(0.122, 20), dunkel, g, vz * 0.16, 0, 0.022);
      const buegel = teil(new THREE.BoxGeometry(0.02, 0.025, 0.31), rand, g, vz * 0.335, 0, -0.125);
      buegel.rotation.y = -vz * 0.33;
    }
    teil(new THREE.BoxGeometry(0.09, 0.022, 0.02), rand, g, 0, 0.03, 0.02);
  }

  // ── Kopf (statt des Huts) ──
  if (teile.kopf) {
    ohneHut = true;
    const g = gruppe(K);
    if (teile.kopf === 1) {
      // Partyhut: schief sitzender Spitzhut mit Bommel und Krempe
      const hut = gruppe(g, 0.1, 0.36, 0);
      hut.rotation.z = -0.28;
      teil(new THREE.ConeGeometry(0.2, 0.5, 18), std("#ffd23f"), hut, 0, 0.25, 0);
      teil(new THREE.TorusGeometry(0.2, 0.03, 6, 18), std(ROSA), hut).rotation.x = Math.PI / 2;
      teil(new THREE.TorusGeometry(0.11, 0.022, 6, 16), std("#3fa7ff"), hut, 0, 0.23, 0).rotation.x = Math.PI / 2;
      teil(kugel(0.06, 10), std(ROSA), hut, 0, 0.52, 0);
    } else if (teile.kopf === 2) {
      // Bierhelm: Kappe, zwei Dosen an den Seiten, je ein Schlauch zum Mund (ein Stück, kein Perlenband)
      teil(schale(KOPF_R + 0.025, 0, Math.PI * 2, 0, Math.PI * 0.4), std("#f2c21b", { roughness: 0.35 }), g);
      teil(new THREE.BoxGeometry(0.36, 0.03, 0.2), std("#f2c21b", { roughness: 0.35 }), g, 0, 0.16, 0.46).rotation.x = 0.25;
      for (const vz of [-1, 1]) {
        teil(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 14), std(vz < 0 ? "#c8372d" : "#2f9d4f", { metalness: 0.5, roughness: 0.3 }), g, vz * 0.53, 0.14, 0);
        const weg = new THREE.CatmullRomCurve3([
          new THREE.Vector3(vz * 0.53, 0.03, 0),
          new THREE.Vector3(vz * 0.52, -0.16, 0.12),
          new THREE.Vector3(vz * 0.3, -0.24, 0.36),
          new THREE.Vector3(vz * 0.05, -0.15, 0.45),
        ]);
        teil(new THREE.TubeGeometry(weg, 14, 0.016, 6), std("#e8f4ff", { roughness: 0.3, transparent: true, opacity: 0.85 }), g);
      }
    } else if (teile.kopf === 4) {
      // VIP: Krone — Reif auf dem Kopf (so weit wie der Kopf an dieser Höhe), sechs Zacken, vorn und an den Seiten je ein Stein
      const g2 = gold();
      const y0 = 0.36;
      const r = Math.sqrt(Math.max(0.01, (KOPF_R + 0.012) ** 2 - y0 ** 2));
      teil(new THREE.CylinderGeometry(r + 0.012, r, 0.14, 24, 1, true), std("#e9b93a", { metalness: 0.75, roughness: 0.3, emissive: "#8a6410", emissiveIntensity: 0.6, side: THREE.DoubleSide }), g, 0, y0 + 0.07, 0);
      teil(new THREE.TorusGeometry(r, 0.022, 6, 24), g2, g, 0, y0, 0).rotation.x = Math.PI / 2;
      const steine = ["#e2324f", "#2f6bff", "#35c46a"];
      for (let i = 0; i < 6; i += 1) {
        const w = (i / 6) * Math.PI * 2 + Math.PI / 2; // die erste Zacke zeigt nach vorn
        teil(new THREE.ConeGeometry(0.062, 0.16, 4), g2, g, Math.cos(w) * (r + 0.006), y0 + 0.215, Math.sin(w) * (r + 0.006)).rotation.y = -w;
        teil(kugel(0.026, 8), g2, g, Math.cos(w) * (r + 0.006), y0 + 0.31, Math.sin(w) * (r + 0.006));
        if (i % 2 === 0) teil(kugel(0.032, 8), leucht(steine[i / 2]), g, Math.cos(w) * (r + 0.02), y0 + 0.07, Math.sin(w) * (r + 0.02));
      }
    } else if (teile.kopf === 5) {
      // Ledermaske (nur vom Haken im roten Zimmer): glänzend schwarze Haube über den ganzen Kopf bis zum Hals. Statt der
      // eigenen Augen (sie sind je Gesicht verschieden groß und lagen halb unter der Haube) zwei Augenlöcher mit
      // Stahlringen, darin weiße Augen mit Pupille; vor dem Mund ein Reißverschluss, hinten eine Schnürung, oben ein
      // Ring. Eine dunkelrote Naht über den Scheitel leuchtet leicht, sonst wäre die Haube im dunklen Saal ein Loch.
      ohneAugen = true;
      const leder = std("#141116", { roughness: 0.2, metalness: 0.3, emissive: "#1a0a0e", emissiveIntensity: 0.65 });
      const stahl = std("#c9ccd4", { metalness: 0.85, roughness: 0.22, emissive: "#55585f", emissiveIntensity: 0.55 });
      // (bis knapp über die Naht zum Körper: die liegt im Kopf bei y ≈ −0,33)
      teil(new THREE.SphereGeometry(KOPF_R + 0.016, 30, 20, 0, Math.PI * 2, 0, Math.PI * 0.76), leder, g);
      // Augenlöcher: Ring, Weiß und Pupille auf der Oberfläche der Haube, zur Blickrichtung des Auges gedreht
      const weiss = leucht("#ffffff");
      const schwarz = leucht("#14121a");
      // (Drehung im Raum des Kopfs: lookAt rechnet in Weltkoordinaten und taugt hier nicht)
      const Z = new THREE.Vector3(0, 0, 1);
      for (const vx of [-1, 1]) {
        const auge = new THREE.Vector3(vx * 0.16, 0.06, 0.38).normalize();
        const ring = teil(new THREE.TorusGeometry(0.1, 0.017, 6, 20), stahl, g);
        ring.position.copy(auge).multiplyScalar(KOPF_R + 0.024);
        ring.quaternion.setFromUnitVectors(Z, auge);
        const w = teil(new THREE.CircleGeometry(0.088, 20), weiss, g);
        w.position.copy(auge).multiplyScalar(KOPF_R + 0.02);
        w.quaternion.setFromUnitVectors(Z, auge);
        const p = teil(new THREE.CircleGeometry(0.042, 14), schwarz, g);
        p.position.copy(auge).multiplyScalar(KOPF_R + 0.026);
        p.position.y -= 0.01;
        p.quaternion.setFromUnitVectors(Z, auge);
      }
      // Reißverschluss vor dem Mund: ein Bogen auf der Haube, kleine Zähne darauf, der Zipper hängt an der Seite
      const zipY = -0.16;
      const zipR = Math.sqrt((KOPF_R + 0.022) ** 2 - zipY * zipY);
      const zip = teil(new THREE.TorusGeometry(zipR, 0.012, 5, 20, 0.9), stahl, g, 0, zipY, 0);
      zip.rotation.set(Math.PI / 2, 0, Math.PI / 2 - 0.45);
      for (let i = 0; i < 9; i += 1) {
        const w = Math.PI / 2 - 0.42 + (i / 8) * 0.84;
        const zahn = teil(new THREE.BoxGeometry(0.012, 0.03, 0.012), stahl, g, Math.cos(w) * (zipR + 0.008), zipY, Math.sin(w) * (zipR + 0.008));
        zahn.rotation.y = -w;
      }
      const zipper = teil(new THREE.BoxGeometry(0.022, 0.05, 0.012), stahl, g, Math.cos(Math.PI / 2 + 0.42) * (zipR + 0.012), zipY - 0.03, Math.sin(Math.PI / 2 + 0.42) * (zipR + 0.012));
      zipper.rotation.y = -(Math.PI / 2 + 0.42);
      // Naht über den Scheitel, Ring oben, Schnürung hinten
      const nahtHalter = gruppe(g);
      nahtHalter.rotation.y = Math.PI / 2;
      teil(new THREE.TorusGeometry(KOPF_R + 0.02, 0.008, 4, 30, Math.PI), leucht("#7a0f1e"), nahtHalter).rotation.z = -Math.PI * 0.12; // vom Nacken bis an die Stirn
      teil(new THREE.TorusGeometry(0.05, 0.012, 6, 14), stahl, g, 0, KOPF_R + 0.06, 0).rotation.y = Math.PI / 2;
      for (let i = 0; i < 4; i += 1) {
        const y = 0.2 - i * 0.12;
        const zh = -Math.sqrt(Math.max(0.01, (KOPF_R + 0.02) ** 2 - y * y));
        for (const vx of [-1, 1]) teil(kugel(0.014, 6), stahl, g, vx * 0.04, y, zh);
        const kreuzBand = teil(new THREE.BoxGeometry(0.1, 0.008, 0.008), leucht("#2a0d12"), g, 0, y - 0.06, zh + 0.004);
        kreuzBand.rotation.z = i % 2 ? 0.9 : -0.9;
      }
    } else if (teile.kopf === 3) {
      // Hasenohren: Reif von Ohr zu Ohr, zwei lange Ohren mit rosa Innenseite
      // (6–9 sind Stücke aus dem Laden: partyTeileLaden.js)
      teil(new THREE.TorusGeometry(KOPF_R + 0.01, 0.022, 6, 20, Math.PI), std("#f4f4f8"), g);
      for (const vz of [-1, 1]) {
        const ohr = gruppe(g, vz * 0.17, 0.4, 0);
        ohr.rotation.z = -vz * 0.16;
        teil(new THREE.CapsuleGeometry(0.075, 0.42, 4, 10), std("#f4f4f8", { roughness: 0.9 }), ohr, 0, 0.3, 0).scale.z = 0.5;
        teil(new THREE.CapsuleGeometry(0.04, 0.34, 4, 8), std("#ffb3cf", { roughness: 0.9 }), ohr, 0, 0.3, 0.03).scale.z = 0.4;
        laeufe.push((time, dt, ctx) => {
          ohr.rotation.x = -0.12 - ctx.kick * 0.22 - (ctx.geht ? 0.18 : 0); // sie wippen im Takt nach hinten
        });
      }
    }
  }

  // ── Hals ──
  if (teile.hals) {
    // Bis Runde 12 hing alles als waagerechter Ring auf Höhe 0,56 — mitten durch den Kopf (alte Körpermaße). Jetzt
    // liegt jedes Stück als Reif auf den „Schultern“: hinten knapp unter der Naht zum Kopf, vorn tiefer auf der Brust.
    /** Gruppe für einen Reif auf dem Körper: darin liegt der Reif in der x-z-Ebene um den Nullpunkt. */
    const reifGruppe = (lage, eltern = R) => {
      const g = gruppe(eltern, 0, lage.y, lage.z);
      g.rotation.x = lage.kipp;
      return g;
    };
    if (teile.hals === 1) {
      // Blumenkette: grüne Schnur, darauf elf Blüten
      const lage = reifAuf(0.13, 0.36, 0.03);
      const g = reifGruppe(lage);
      teil(new THREE.TorusGeometry(lage.r, 0.028, 6, 26), std("#2f9d4f"), g).rotation.x = Math.PI / 2;
      const bunt = ["#ff5f8f", "#ffd23f", "#ff8a3d", "#c77dff", "#ffffff"].map((f) => std(f, { roughness: 0.85 }));
      const bluete = new THREE.DodecahedronGeometry(0.075, 0);
      for (let i = 0; i < 11; i += 1) {
        const w = (i / 11) * Math.PI * 2;
        const b = teil(bluete, bunt[i % bunt.length], g, Math.cos(w) * (lage.r + 0.012), 0.01, Math.sin(w) * (lage.r + 0.012));
        b.scale.y = 0.55;
        b.rotation.y = w;
      }
    } else if (teile.hals === 2) {
      // Federboa: dicker, zottiger Ring auf den Schultern, zwei Enden hängen vorn am Körper herab
      const flausch = std(ROSA, { roughness: 1, flatShading: true });
      const DICK = 0.08;
      const lage = reifAuf(0.14, 0.34, DICK);
      const g = reifGruppe(lage);
      const ring = new THREE.TorusGeometry(lage.r, DICK, 7, 24);
      const p = ring.attributes.position;
      for (let i = 0; i < p.count; i += 1) {
        // zottig: jeder Punkt etwas nach außen oder innen (nur in der Dicke, der Ring selbst bleibt auf dem Körper)
        const f = 1 + Math.sin(i * 12.9898) * 0.05;
        p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * (1 + Math.sin(i * 78.233) * 0.3));
      }
      ring.computeVertexNormals();
      teil(ring, flausch, g).rotation.x = Math.PI / 2;
      for (const vz of [-1, 1]) {
        // das Ende hängt an der Stelle, wo der Ring vorn aufliegt, und liegt am Körper an
        const x = vz * 0.13;
        const oben = 0.14;
        const zOben = Math.sqrt(Math.max(0, (RUMPF_R + DICK * 0.8) ** 2 - x * x - (oben - RUMPF_GERADE) ** 2));
        const halter = gruppe(R, x, oben, zOben);
        const ende = teil(new THREE.CapsuleGeometry(DICK * 0.85, 0.34, 3, 7), flausch, halter, 0, -0.2, 0);
        halter.rotation.x = 0.12; // folgt der Wölbung des Bauchs nach unten
        laeufe.push((time, dt, ctx) => {
          halter.rotation.z = Math.sin(time * 2.2 + vz) * 0.07 + vz * ctx.kick * 0.1;
          ende.rotation.y = Math.sin(time * 1.7 + vz) * 0.2;
        });
      }
    } else if (teile.hals === 4) {
      // VIP: Goldkette — ein dicker Reif auf den Schultern, vorn tief auf der Brust, daran ein runder Anhänger
      const g2 = gold();
      const DICK = 0.026;
      const vorn = 0.0;
      const lage = reifAuf(vorn, 0.34, DICK);
      const g = reifGruppe(lage);
      teil(new THREE.TorusGeometry(lage.r, DICK, 7, 30), g2, g).rotation.x = Math.PI / 2;
      // der Anhänger hängt dort, wo die Kette vorn aufliegt, knapp über der Haut
      const yA = vorn - 0.1;
      const zA = Math.sqrt(Math.max(0, (RUMPF_R + 0.035) ** 2 - (yA - RUMPF_GERADE) ** 2));
      const anh = gruppe(R, 0, yA, zA);
      anh.rotation.x = Math.atan2(yA - RUMPF_GERADE, zA) * -1 + Math.PI / 2;
      teil(new THREE.CylinderGeometry(0.085, 0.085, 0.022, 20), g2, anh);
      teil(new THREE.CylinderGeometry(0.06, 0.06, 0.026, 6), std("#fff1b8", { metalness: 0.5, roughness: 0.35, emissive: "#c9982f", emissiveIntensity: 0.7 }), anh);
    } else if (teile.hals === 3) {
      // Knicklicht-Ketten: drei leuchtende Reifen, verschieden tief und leicht gegeneinander verdreht. Gedreht wird um
      // die Mitte der Körper-Halbkugel — so bleibt jeder Reif rundum auf der Haut.
      [[0.22, 0.37, 0.1], [0.14, 0.35, -0.12], [0.04, 0.32, 0.07]].forEach(([vorn, hinten, dreh], i) => {
        const achse = gruppe(R, 0, RUMPF_GERADE, 0);
        achse.rotation.z = dreh;
        const lage = reifAuf(vorn, hinten, 0.016);
        const g = new THREE.Group();
        g.position.set(0, lage.y - RUMPF_GERADE, lage.z);
        g.rotation.x = lage.kipp;
        achse.add(g);
        teil(new THREE.TorusGeometry(lage.r, 0.016, 6, 30), leucht(NEON[i]), g).rotation.x = Math.PI / 2;
      });
    }
  }

  // ── Arme: Neon-Schweißbänder ──
  if (teile.arm === 1) {
    // Das Band sitzt am Handgelenk: ein kurzer Schlauch um den Arm direkt hinter der Hand. Die Hände haben keine
    // eigene Drehung — das Band richtet sich deshalb jedes Bild zur Schulter aus (vorher hing es als schräger Ring
    // fest an der Handkugel und stand bei erhobenem Arm quer).
    [re, li].forEach((hand, i) => {
      const g = gruppe(hand);
      const stoff = std(NEON[i ? 1 : 0], { roughness: 0.95, emissive: NEON[i ? 1 : 0], emissiveIntensity: 0.35, side: THREE.DoubleSide });
      teil(new THREE.CylinderGeometry(0.105, 0.105, 0.11, 14, 1, true), stoff, g);
      for (const y of [-0.055, 0.055]) teil(new THREE.TorusGeometry(0.105, 0.016, 5, 14), stoff, g, 0, y, 0).rotation.x = Math.PI / 2;
      laeufe.push(() => {
        armHinauf(i, tmpA);
        g.quaternion.setFromUnitVectors(HOCH, tmpA);
        g.position.copy(tmpA).multiplyScalar(0.17);
      });
    });
  }

  // ── Kostüm: aufblasbarer Pimmel um den ganzen Blob (ersetzt Hut und Outfit) ──
  if (teile.kostuem) {
    ohneHut = true;
    ohneOutfit = true;
    // leuchtet ein wenig von selbst: im bunten Saallicht wäre das Rosa sonst grau
    const folie = std("#f4a6bd", { roughness: 0.3, emissive: "#f4a6bd", emissiveIntensity: 0.3 });
    const g = gruppe(R);
    // der Schaft endet am Hals — der Kopf schaut oben heraus und trägt die Spitze als Haube
    const schaft = teil(new THREE.CapsuleGeometry(0.62, 0.42, 6, 20), folie, g, 0, -0.22, 0);
    for (const vz of [-1, 1]) teil(kugel(0.44, 18), folie, g, vz * 0.46, -0.72, -0.05);
    // Falten: zwei Wülste um den Schaft
    for (const y of [-0.4, -0.02]) teil(new THREE.TorusGeometry(0.625, 0.03, 6, 26), folie, g, 0, y, 0).rotation.x = Math.PI / 2;
    // die Spitze sitzt als Haube auf dem Kopf (das Gesicht schaut darunter heraus)
    const haube = gruppe(K);
    const spitze = std("#e77b9c", { roughness: 0.3, emissive: "#e77b9c", emissiveIntensity: 0.3 });
    teil(schale(KOPF_R + 0.09, 0, Math.PI * 2, 0, Math.PI * 0.37), spitze, haube);
    teil(new THREE.TorusGeometry(0.47, 0.045, 6, 26), spitze, haube, 0, 0.21, 0).rotation.x = Math.PI / 2;
    teil(new THREE.BoxGeometry(0.03, 0.03, 0.14), std("#b8506e"), haube, 0, KOPF_R + 0.085, 0);
    laeufe.push((time, dt, ctx) => {
      // aufgeblasen: es pumpt leicht im Takt
      const s = 1 + ctx.kick * 0.035 + Math.sin(time * 1.6) * 0.012;
      schaft.scale.set(s, 1, s);
    });
  }

  // ── Flitzer: nackt (ohne Outfit), ein schwarzer Balken bleibt immer davor ──
  if (teile.flitzer) {
    ohneOutfit = true;
    const g = gruppe(R, 0, -0.4, 0);
    const balken = teil(new THREE.PlaneGeometry(1.0, 0.28), leucht("#000000", { depthTest: false, depthWrite: false, transparent: true }), g);
    balken.castShadow = false;
    balken.renderOrder = 60;
    laeufe.push((time, dt, ctx) => {
      if (ctx.camera) balken.lookAt(ctx.camera.position); // dreht sich immer zur Kamera
    });
  }

  // ── Brust ──
  if (teile.brust) {
    const g = gruppe(R);
    const hautM = std(haut, { roughness: 0.55 });
    const brueste = [-1, 1].map((vz) => {
      const b = gruppe(g, vz * 0.2, 0.2, 0.34);
      teil(kugel(0.18, 16), hautM, b);
      teil(kugel(0.032, 8), std("#c2526e"), b, 0, 0, 0.172);
      if (teile.brust === 2) {
        // Nippel-Quaste: goldene Kappe, daran eine Quaste, die im Kreis schwingt
        teil(new THREE.ConeGeometry(0.06, 0.04, 12), std("#e0b030", { metalness: 0.7, roughness: 0.3 }), b, 0, 0, 0.185).rotation.x = Math.PI / 2;
        const dreh = gruppe(b, 0, 0, 0.2);
        const faden = teil(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 5), std("#e0b030"), dreh, 0, -0.08, 0);
        faden.geometry.translate(0, 0, 0);
        teil(new THREE.ConeGeometry(0.045, 0.1, 8), std("#c8372d", { roughness: 0.9 }), dreh, 0, -0.2, 0);
        b.userData.dreh = dreh;
      }
      return b;
    });
    const QUASTE = 0.2; // Länge von der Kappe bis zur Spitze
    laeufe.push((time, dt, ctx) => {
      // sie federn im Takt und beim Laufen nach
      const wipp = ctx.kick * 0.035 + (ctx.geht ? Math.abs(Math.sin(time * 9)) * 0.03 : 0);
      brueste.forEach((b, i) => {
        b.position.y = 0.2 - wipp * (i ? 1 : 0.8);
        const dreh = b.userData.dreh;
        if (!dreh) return;
        // Die Quaste ist ein Pendel im Raum: Ihre Spitze hat Trägheit und Gewicht und hängt an der Kappe, die mit
        // dem Körper mitgeht. So schwingt sie von selbst nach, wenn die Figur tanzt, läuft, springt oder sich dreht
        // (vorher lief eine feste Kreisbewegung — das sah aufgezogen aus, Nutzer 24.11.2026).
        b.updateWorldMatrix(true, false);
        const anker = tmpA.copy(dreh.position).applyMatrix4(b.matrixWorld);
        const lang = QUASTE * b.getWorldScale(tmpB).y;
        const p = (b.userData.pendel ||= { spitze: null, alt: new THREE.Vector3() });
        if (!p.spitze || p.spitze.distanceTo(anker) > lang * 5) {
          p.spitze = anker.clone();
          p.spitze.y -= lang;
          p.alt.copy(p.spitze);
        }
        const schritt = Math.min(dt, 0.034);
        const tempo = tmpB.copy(p.spitze).sub(p.alt).multiplyScalar(Math.pow(0.16, schritt));
        p.alt.copy(p.spitze);
        p.spitze.add(tempo);
        p.spitze.y -= 9.8 * schritt * schritt;
        b.getWorldQuaternion(tmpQ);
        // beim Tanzen gibt die Brust einen kreisenden Schwung mit (links und rechts gegenläufig): so kommen die
        // Quasten ins Kreisen, wie es soll — und fallen aus dem Kreis, sobald man aufhört
        if (ctx.tanzt) {
          const w = time * 11 * (i ? 1 : -1);
          p.spitze.add(tmpB.set(Math.cos(w), Math.sin(w), 0).applyQuaternion(tmpQ).multiplyScalar(70 * lang * schritt * schritt));
        }
        // die Schnur ist immer gleich lang; die Quaste schlägt nicht durch die Brust hindurch nach hinten
        const richtung = tmpB.copy(p.spitze).sub(anker).normalize().applyQuaternion(tmpQ.invert());
        if (richtung.z < -0.25) {
          richtung.z = -0.25;
          richtung.normalize();
        }
        dreh.quaternion.setFromUnitVectors(UNTEN, richtung);
        p.spitze.copy(richtung).applyQuaternion(tmpQ.invert()).multiplyScalar(lang).add(anker);
      });
    });
  }

  // ── Wäsche ──
  // Bis 25.11.2026 war hier mit dem alten, größeren Körper gerechnet (Radius 0,46, untere Halbkugel bei −0,31): Slip
  // und BH schwebten deshalb als Reifen um den Blob („sitzt nicht direkt am Blob“, „mit dem Ring sieht es weird
  // aus“ — Nutzer). Jetzt liegt alles 6 mm über der Haut des echten Körpers; der BH hat keine Träger mehr (sie
  // liefen über die Schultern, wo sich Arme und Kopf unabhängig vom Körper bewegen).
  if (teile.waesche) {
    const g = gruppe(R);
    const stoff = std(teile.waesche === 1 ? ROSA : "#e02a52", { roughness: 0.8, side: THREE.DoubleSide });
    const u = RUMPF_R + 0.006;
    /** Radius des Körpers (samt Stoff) auf der Höhe y. */
    const umfang = (y) => Math.sqrt(Math.max(1e-4, u * u - Math.max(0, Math.abs(y) - RUMPF_GERADE) ** 2));
    // der Bund sitzt dort, wo der Slip beginnt
    const bundY = -RUMPF_GERADE + u * Math.cos(Math.PI * SLIP_AB);
    if (teile.waesche === 1) {
      // Slip: klein und tief — vorn ein Dreieck, hinten ein etwas breiterer Lappen, dazwischen nur der dünne Bund
      teil(lappen(u, 0.6, 0.13, false, 0.6), stoff, g, 0, -RUMPF_GERADE, 0);
      teil(lappen(u, 0.68, 0.13, true, 0.5), stoff, g, 0, -RUMPF_GERADE, 0);
      teil(new THREE.TorusGeometry(umfang(bundY), 0.011, 6, 30), stoff, g, 0, bundY, 0).rotation.x = Math.PI / 2;
      // BH: zwei Körbchen (über den Brüsten, falls welche da sind) und ein dünnes Band, das am Körper anliegt
      const bandY = 0.17;
      for (const vz of [-1, 1]) {
        if (teile.brust) teil(new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI), stoff, g, vz * 0.2, 0.19, 0.345);
        else teil(new THREE.SphereGeometry(0.105, 14, 10, 0, Math.PI), stoff, g, vz * 0.15, 0.2, 0.315);
      }
      teil(new THREE.TorusGeometry(umfang(bandY), 0.011, 6, 30), stoff, g, 0, bandY, 0).rotation.x = Math.PI / 2;
    } else {
      // Tanga: schmaler Bund, vorn ein kleines Dreieck, hinten nur eine Schnur
      teil(new THREE.TorusGeometry(umfang(bundY), 0.01, 6, 26), stoff, g, 0, bundY, 0).rotation.x = Math.PI / 2;
      teil(lappen(u, 0.34, 0.07, false, 0.7), stoff, g, 0, -RUMPF_GERADE, 0);
      teil(lappen(u, 0.035, 0.03, true, 1), stoff, g, 0, -RUMPF_GERADE, 0);
    }
  }

  // ── Unten: Pimmel zum Ankleben (federt nach) ──
  if (teile.unten) {
    const hautM = std(haut, { roughness: 0.55 });
    const gelenk = gruppe(R, 0, -0.3, 0.365); // auf der Haut des echten Körpers (Radius 0,42)
    const schaft = teil(new THREE.CapsuleGeometry(0.068, 0.26, 4, 10), hautM, gelenk, 0, 0, 0.2);
    schaft.rotation.x = Math.PI / 2;
    teil(kugel(0.08, 12), std("#e58aa5", { roughness: 0.5 }), gelenk, 0, 0, 0.37);
    for (const vz of [-1, 1]) teil(kugel(0.09, 12), hautM, gelenk, vz * 0.08, -0.07, 0.02);
    let aus = 0.6;
    let tempo = 0;
    let seit = 0;
    laeufe.push((time, dt, ctx) => {
      // gedämpfte Feder um die hängende Lage; Schritte und Schläge stoßen sie an
      const stoss = (ctx.geht ? Math.sin(time * 10) * 22 : 0) + ctx.kick * (ctx.tanzt ? 30 : 8);
      tempo += (-(aus - 0.6) * 60 - tempo * 5 + stoss) * dt;
      aus = Math.max(-0.5, Math.min(1.3, aus + tempo * dt));
      seit += (Math.sin(time * 7.3) * (ctx.geht || ctx.tanzt ? 0.35 : 0.04) - seit) * Math.min(1, dt * 8);
      gelenk.rotation.set(aus, seit, 0);
    });
  }

  // ── Riesen-Hintern (wippt, beim Twerk besonders) ──
  if (teile.po) {
    const hautM = std(haut, { roughness: 0.55 });
    const g = gruppe(R, 0, -0.34, -0.26);
    const backen = [-1, 1].map((vz) => teil(kugel(0.38, 18), hautM, g, vz * 0.22, 0, 0));
    laeufe.push((time, dt, ctx) => {
      const stark = ctx.twerk ? 0.16 : ctx.tanzt ? 0.07 : ctx.geht ? 0.05 : 0.015;
      // nach einem Klaps (ctx.klaps 1 → 0, seit Runde 47) wackeln sie heftig und klingen aus
      const klaps = ctx.klaps > 0 ? ctx.klaps * ctx.klaps : 0;
      backen.forEach((b, i) => {
        // die Backen wippen gegeneinander versetzt
        const w = Math.sin(time * (ctx.twerk ? 21 : 9) + i * Math.PI) * stark + ctx.kick * stark * 0.6 + Math.sin(time * 26 + i * 2.4) * 0.22 * klaps;
        b.position.y = w;
        b.scale.set(1 + w * 0.3, 1 - w * 0.5, 1 + w * 0.2);
      });
    });
  }

  // ── Outfits des Betreibers der Seite (Platz „chef“ — der Server lässt ihn bei allen anderen leer) ──
  const texs = new Set();
  /** Radius des Körpers auf der Höhe y, mit `ueber` Abstand zur Haut. */
  const umfangBei = (y, ueber) => Math.sqrt(Math.max(1e-4, (RUMPF_R + ueber) ** 2 - Math.max(0, Math.abs(y) - RUMPF_GERADE) ** 2));
  if (teile.chef === 1) {
    // Lichtanzug mit Helm: schwarzer Anzug mit sechs Lichtreifen, über die ein Lauflicht von unten nach oben zieht
    // (auf jeden Schlag ein Schub), dazu ein geschlossener Helm, in dessen Visier ein Pegel aus Lichtbalken tanzt.
    ohneHut = true;
    ohneOutfit = true;
    ohneAugen = true;
    const g = gruppe(R);
    teil(new THREE.CapsuleGeometry(RUMPF_R + 0.012, RUMPF_GERADE * 2, 6, 24), std("#0b0c13", { roughness: 0.45, metalness: 0.3 }), g);
    const HOEHEN = [-0.38, -0.25, -0.11, 0.03, 0.17, 0.3];
    const reifen = HOEHEN.map((y) => {
      const m = leucht("#19d3c5");
      teil(new THREE.TorusGeometry(umfangBei(y, 0.016), 0.014, 6, 36), m, g, 0, y, 0).rotation.x = Math.PI / 2;
      return m;
    });
    // Helm: glatte dunkle Kugel um den ganzen Kopf, vorn das Visier
    const helm = gruppe(K);
    teil(kugel(KOPF_R + 0.035, 28), std("#0a0a10", { roughness: 0.18, metalness: 0.85 }), helm);
    // Lichtkamm über den Scheitel bis in den Nacken: an ihm erkennt man den schwarzen Helm auch von hinten im Dunkeln
    const kammM = leucht("#19d3c5");
    const kammHalter = gruppe(helm);
    kammHalter.rotation.y = Math.PI / 2; // der Bogen liegt jetzt von hinten über den Scheitel nach vorn
    teil(new THREE.TorusGeometry(KOPF_R + 0.04, 0.02, 6, 30, Math.PI * 1.1), kammM, kammHalter).rotation.z = -Math.PI * 0.35; // vom Nacken bis über die Stirn
    const bild = document.createElement("canvas");
    bild.width = 64;
    bild.height = 16;
    const stift = bild.getContext("2d");
    const visierTex = new THREE.CanvasTexture(bild);
    visierTex.colorSpace = THREE.SRGBColorSpace;
    visierTex.magFilter = THREE.NearestFilter;
    texs.add(visierTex);
    teil(schale(KOPF_R + 0.045, Math.PI / 2 - 1.2, 2.4, Math.PI * 0.33, Math.PI * 0.25), leucht("#ffffff", { map: visierTex }), helm).castShadow = false;
    const farbe = new THREE.Color();
    let lauf = 0;
    laeufe.push((time, dt, ctx) => {
      // das Lauflicht zieht gleichmäßig hoch, jeder Schlag schiebt es an
      lauf += dt * (2.2 + ctx.kick * 9);
      reifen.forEach((m, i) => {
        const nah = Math.abs(((lauf - i + HOEHEN.length * 100) % HOEHEN.length) - HOEHEN.length / 2) / (HOEHEN.length / 2); // 1 = das Licht ist hier
        m.color.setHSL((((time * 0.07 + i * 0.045) % 1) + 1) % 1, 1, 0.5).multiplyScalar(0.18 + 0.82 * Math.pow(nah, 3));
      });
      kammM.color.setHSL((((time * 0.07 + 0.3) % 1) + 1) % 1, 1, 0.5).multiplyScalar(0.55 + 0.45 * ctx.kick);
      // Visier: 16 Balken, die im Takt ausschlagen (jede Spalte 4 Bildpunkte breit, 1 Punkt Lücke)
      stift.fillStyle = "#05060a";
      stift.fillRect(0, 0, 64, 16);
      for (let i = 0; i < 16; i += 1) {
        const mitte = 1 - Math.abs(i - 7.5) / 9;
        const hoch = Math.max(1, Math.round((0.18 + 0.5 * ctx.kick * mitte + 0.32 * (0.5 + 0.5 * Math.sin(time * (3.1 + (i % 5) * 0.9) + i * 1.7))) * 14));
        stift.fillStyle = `#${farbe.setHSL((((time * 0.07 + i * 0.03) % 1) + 1) % 1, 1, 0.58).getHexString()}`;
        stift.fillRect(i * 4, 15 - hoch, 3, hoch);
      }
      visierTex.needsUpdate = true;
    });
  } else if (teile.chef === 2) {
    // Discokugel-Kopf: ein Helm aus Spiegelkacheln, das Gesicht schaut vorn heraus. Die Kacheln leuchten selbst und
    // funkeln, als drehte sich die Kugel im Licht: helle Streifen wandern schräg um sie herum, einzelne Kacheln
    // blitzen farbig auf — auf den Schlag alle etwas heller. (Als beleuchtetes Metall ohne Spiegelbild war sie nur
    // ein grauer Helm — erst das Bild zeigte es.)
    ohneHut = true;
    const g = gruppe(K);
    const r = KOPF_R + 0.07;
    const spiegel = leucht("#ffffff", { vertexColors: true, side: THREE.DoubleSide });
    const felder = []; // je Kachel: { attr, ab (erste Ecke), w (Winkel um die Hochachse), h (Höhe −1…1), saat }
    const kacheln = (phi0, phiL, th0, thL, sw, sh) => {
      const geo = new THREE.SphereGeometry(r, sw, sh, phi0, phiL, th0, thL).toNonIndexed();
      const pos = geo.attributes.position;
      const attr = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
      geo.setAttribute("color", attr);
      // zwei Dreiecke = eine Kachel (sechs Ecken); an den Polen sind es einzelne Dreiecke — dort zählt jedes für sich
      // (die erste Reihe einer Kappe besteht aus einzelnen Dreiecken)
      const spitze = th0 === 0 ? sw * 3 : 0;
      for (let ab = 0, je = 3; ab < pos.count; ab += je) {
        je = ab < spitze ? 3 : 6;
        let x = 0;
        let y = 0;
        let z = 0;
        for (let k = 0; k < je; k += 1) {
          x += pos.getX(ab + k);
          y += pos.getY(ab + k);
          z += pos.getZ(ab + k);
        }
        felder.push({ attr, ab, je, w: Math.atan2(x, z), h: y / je / r, saat: Math.abs(Math.sin(felder.length * 12.9898) * 43758.5453) % 1 });
      }
      teil(geo, spiegel, g);
    };
    kacheln(0, Math.PI * 2, 0, Math.PI * 0.34, 22, 5); // Kappe
    kacheln(Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, Math.PI * 0.34, Math.PI * 0.3, 16, 5); // Seiten und Hinterkopf
    kacheln(0, Math.PI * 2, Math.PI * 0.64, Math.PI * 0.2, 22, 3); // Kinnband
    // Aufhängung: kurzer Stift mit Öse
    const stahl = std("#8a8f99", { metalness: 0.7, roughness: 0.35 });
    teil(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 6), stahl, g, 0, r + 0.04, 0);
    teil(new THREE.TorusGeometry(0.035, 0.01, 5, 12), stahl, g, 0, r + 0.11, 0);
    const bunt = new THREE.Color();
    const farbAttr = [...new Set(felder.map((f) => f.attr))];
    laeufe.push((time, dt, ctx) => {
      for (const f of felder) {
        // Grundton je Kachel verschieden, darüber zwei wandernde Lichtstreifen; jede zwölfte Kachel blitzt farbig
        const streif = Math.pow(0.5 + 0.5 * Math.sin(f.w * 2 + f.h * 3.2 - time * 1.5), 10);
        const blitz = Math.pow(0.5 + 0.5 * Math.sin(time * (2 + f.saat * 3) + f.saat * 40), 24);
        const hell = 0.2 + f.saat * 0.3 + streif * 0.95 + ctx.kick * 0.22;
        if (f.saat > 0.92) bunt.setHSL((f.saat * 37 + time * 0.1) % 1, 1, 0.6).multiplyScalar(0.5 + blitz);
        else bunt.setRGB(hell * 0.94 + blitz * 0.7, hell * 0.98 + blitz * 0.7, hell * 1.06 + blitz * 0.7);
        for (let k = 0; k < f.je; k += 1) f.attr.setXYZ(f.ab + k, bunt.r, bunt.g, bunt.b);
      }
      for (const a of farbAttr) a.needsUpdate = true;
    });
  } else if (teile.chef === 3) {
    // Goldkönig: Krone, roter Umhang mit weißem Kragen, goldene Kette mit Anhänger
    ohneHut = true;
    const gold = std("#f2c21b", { roughness: 0.28, metalness: 0.75, emissive: "#8a6200", emissiveIntensity: 0.45 });
    const krone = gruppe(K, 0, 0.33, -0.02);
    krone.rotation.set(-0.1, 0, 0.12);
    teil(new THREE.CylinderGeometry(0.3, 0.27, 0.12, 24, 1, true), std("#f2c21b", { roughness: 0.28, metalness: 0.75, emissive: "#8a6200", emissiveIntensity: 0.45, side: THREE.DoubleSide }), krone, 0, 0.06, 0);
    teil(new THREE.TorusGeometry(0.272, 0.022, 6, 24), gold, krone).rotation.x = Math.PI / 2;
    const STEIN_FARBEN = ["#ff2a4f", "#19d3c5", "#b44dff", "#35e06a"];
    const steine = STEIN_FARBEN.map((f) => leucht(f));
    const zacke = new THREE.ConeGeometry(0.062, 0.2, 4);
    const stein = new THREE.OctahedronGeometry(0.034);
    for (let i = 0; i < 8; i += 1) {
      const w = (i / 8) * Math.PI * 2;
      const z = teil(zacke, gold, krone, Math.sin(w) * 0.29, 0.21, Math.cos(w) * 0.29);
      z.rotation.y = w + Math.PI / 4;
      teil(kugel(0.03, 8), gold, krone, Math.sin(w) * 0.29, 0.325, Math.cos(w) * 0.29);
      teil(stein, steine[i % steine.length], krone, Math.sin(w) * 0.305, 0.06, Math.cos(w) * 0.305).rotation.y = w;
    }
    // Umhang: ein Stück Stoff vom Kragen über den Rücken, unten weiter; er weht beim Laufen und wippt im Takt
    const samt = std("#a80f2a", { roughness: 0.85, side: THREE.DoubleSide, emissive: "#3d0510", emissiveIntensity: 0.5 });
    const umhang = gruppe(R, 0, 0.3, -0.06);
    const bahn = new THREE.CylinderGeometry(RUMPF_R + 0.05, RUMPF_R + 0.34, 1.02, 20, 5, true, Math.PI - 1.25, 2.5);
    bahn.translate(0, -0.51, 0);
    teil(bahn, samt, umhang);
    // goldene Borte am Saum
    const saum = new THREE.TorusGeometry(RUMPF_R + 0.34, 0.016, 5, 20, 2.5);
    teil(saum, gold, umhang, 0, -1.02, 0).rotation.set(Math.PI / 2, 0, Math.PI / 2 - 1.25 + Math.PI); // Bogen hinten herum
    // Kragen aus weißem Pelz, rundum auf den Schultern
    const kragen = reifAuf(0.2, 0.37, 0.06);
    const kg = gruppe(R, 0, kragen.y, kragen.z);
    kg.rotation.x = kragen.kipp;
    teil(new THREE.TorusGeometry(kragen.r, 0.065, 7, 26), std("#f6f3ec", { roughness: 1, emissive: "#55524c", emissiveIntensity: 0.4 }), kg).rotation.x = Math.PI / 2;
    // Kette mit Anhänger vorn auf der Brust
    const kette = reifAuf(-0.02, 0.33, 0.014);
    const ng = gruppe(R, 0, kette.y, kette.z);
    ng.rotation.x = kette.kipp;
    teil(new THREE.TorusGeometry(kette.r, 0.014, 6, 30), gold, ng).rotation.x = Math.PI / 2;
    const anh = teil(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 8), gold, ng, 0, 0, kette.r + 0.012);
    anh.rotation.x = Math.PI / 2 - kette.kipp;
    teil(new THREE.OctahedronGeometry(0.036), steine[0], ng, 0, 0, kette.r + 0.03);
    let weht = 0;
    laeufe.push((time, dt, ctx) => {
      weht += ((ctx.geht ? 0.42 : 0.05) - weht) * Math.min(1, dt * 4);
      umhang.rotation.x = -weht - ctx.kick * 0.06 + Math.sin(time * 2.3) * 0.03;
      umhang.rotation.z = Math.sin(time * 1.4) * 0.03;
      // die Steine funkeln reihum
      steine.forEach((m, i) => m.color.set(STEIN_FARBEN[i]).multiplyScalar(0.6 + 0.4 * Math.abs(Math.sin(time * 2.6 + i * 1.9))));
    });
  }

  // Stücke aus dem Laden (Kronkorken): Brillen 4–5, Kopf 6–9, Hals 5–6, Armreifen, Rücken — eigene Datei
  baueLadenTeile({ teile, K, R, hands: [re, li], std, leucht, gold, teil, gruppe, kugel, laeufe, HOCH, tmpA, armHinauf, weg: (tex) => texs.add(tex) });
  // Kleidung, Kopf- und Rückenstücke aus Runde 53 — eigene Dateien; Glieder und Schuhe folgen dem Skelett jedes Bild
  // (update läuft nach av.update), nachher: was beim Entsorgen zurückgesetzt wird (Höhe der Figur bei Absätzen)
  const nachher = [];
  const hilfe = { av, teile, K, R, hands: [re, li], std, leucht, gold, teil, gruppe, kugel, laeufe, HOCH, tmpA, armHinauf, weg: (tex) => texs.add(tex), dinge, geos, mats, nachher };
  baueKleidung(hilfe);
  baueHaare(hilfe, { stange: !!mehr.stange });
  if (baueKopfTeile(hilfe).ohneAugen) ohneAugen = true;
  baueRueckenTeile(hilfe);
  baueTreueTeile(hilfe); // (Runde 60: Stücke, die es nur über die Monate mit VIP-Pass gibt)
  baueGeschenkTeile(hilfe); // (Runde 69: Geschenke vom Betreiber — gibt es nur von ihm)
  // (Runde 75: Ganzkörper-Skin des Betreibers — eigene Datei; er blendet Hut, Outfit und Augen des Blobs aus)
  // (Runde 76: zweiter Skin, der Bass-Titan — eigene Datei)
  if (teile.ganz === HOELLENFUERST || teile.ganz === BASS_TITAN) {
    const aus = (teile.ganz === BASS_TITAN ? baueBassTitan : baueHoellenfuerst)(hilfe);
    if (aus.ohneHut) ohneHut = true;
    if (aus.ohneOutfit) ohneOutfit = true;
    if (aus.ohneAugen) ohneAugen = true;
  }
  // das Tier vom Preisschalter im Casino (Runde 59) auf der linken Schulter — eigene Datei
  if (teile.schulter) {
    const sg = gruppe(R, SCHULTER.x, SCHULTER.y, SCHULTER.z);
    sg.scale.setScalar(SCHULTER.gross);
    baueTier(teile.schulter, sg, hilfe);
  }

  if (ohneHut && av.hut) av.hut.visible = false;
  if (ohneOutfit) for (const o of av.outfitTeile || []) o.visible = false;
  if (ohneAugen && av.augen) av.augen.visible = false;

  return {
    /** Jedes Bild. ctx: { kick (0…1 auf den Schlag), geht, tanzt, twerk, camera } */
    update(time, dt, ctx) {
      for (const lauf of laeufe) lauf(time, dt, ctx);
    },
    /** Die Sache in der Hand wird benutzt (Tröte, Kanone): time = Uhr der Szene. */
    benutze(time) {
      nutzAb = time;
    },
    dispose() {
      for (const fn of nachher) fn();
      for (const d of dinge) d.removeFromParent();
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of texs) t.dispose();
      if (ohneHut && av.hut) av.hut.visible = true;
      if (ohneOutfit) for (const o of av.outfitTeile || []) o.visible = true;
      if (ohneAugen && av.augen) av.augen.visible = true;
    },
  };
}

// ── Konfetti aus der Kanone ─────────────────────────────────────────────────────────────────────────────────────
const SCHNIPSEL_JE = 46;
const SCHUESSE = 4;
const SCHUSS_S = 2.6;
/**
 * Konfetti-Schüsse: Schnipsel in einem Zeichenaufruf, ihre Bahn folgt aus der Zeit seit dem Schuss.
 * → { schuss(x, y, z, r, time), update(time), dispose }
 */
export function createKonfettiSchuesse(scene) {
  const geo = new THREE.PlaneGeometry(0.09, 0.05);
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.InstancedMesh(geo, mat, SCHNIPSEL_JE * SCHUESSE);
  mesh.frustumCulled = false;
  mesh.count = 0;
  const farbe = new THREE.Color();
  const bunt = ["#ffd34d", "#ff5fa2", "#5fd0ff", "#7cff8a", "#ffffff", "#ff8a3d"];
  for (let i = 0; i < SCHNIPSEL_JE * SCHUESSE; i += 1) mesh.setColorAt(i, farbe.set(bunt[i % bunt.length]));
  scene.add(mesh);
  const liste = [];
  const m4 = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const eins = new THREE.Vector3(1, 1, 1);
  const zufall = (n) => {
    const s = Math.sin(n * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
  return {
    schuss(x, y, z, r, time) {
      liste.push({ x, y, z, r, t0: time, saat: liste.length * 17 + Math.floor(time * 10) });
      if (liste.length > SCHUESSE) liste.shift();
    },
    update(time) {
      let n = 0;
      for (const s of liste) {
        const t = time - s.t0;
        if (t < 0 || t > SCHUSS_S) continue;
        for (let i = 0; i < SCHNIPSEL_JE; i += 1) {
          const a = zufall(s.saat + i) * Math.PI * 2;
          const weit = 0.4 + zufall(s.saat + i * 3 + 1) * 1.5;
          const hoch = 3.2 + zufall(s.saat + i * 5 + 2) * 2.4;
          // schießt nach oben vorn, wird von der Luft gebremst und trudelt herunter
          const brems = 1 - Math.exp(-t * 2.2);
          const y = s.y + (hoch * brems) / 2.2 - 1.15 * t * t * 0.55 - Math.max(0, t - 0.5) * 0.7;
          v.set(
            s.x + (Math.sin(s.r) * 1.3 + Math.cos(a) * weit) * brems + Math.sin(t * 3 + i) * 0.12,
            Math.max(0.03, y),
            s.z + (Math.cos(s.r) * 1.3 + Math.sin(a) * weit) * brems + Math.cos(t * 2.6 + i) * 0.12,
          );
          q.setFromEuler(e.set(t * 7 + i, t * 5 + i * 2, i));
          m4.compose(v, q, eins);
          mesh.setMatrixAt(n, m4);
          n += 1;
        }
      }
      mesh.count = n;
      if (n) mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      mesh.removeFromParent();
      geo.dispose();
      mat.dispose();
    },
  };
}
