// scene/laserKaefig.js — der Laserkäfig (seit 27.11.2026, Nutzer: „Effekte, die noch krasser sind → Laserkäfig“).
//
// Ein Effekt des DJ-Pults: Rund um die Tanzfläche schießen Laser aus einer Leuchtschiene am Boden bis unter die Decke und
// bilden einen Käfig aus Licht. Er läuft 36 Schläge lang und wechselt dabei seine Figur:
//   Schlag  0 –  2  Aufbau: die Strahlen wachsen vom Boden nach oben, die Schiene glüht auf
//   Schlag  2 – 10  Käfig: senkrechte Gitterstäbe, auf jeden Schlag blitzt jeder zweite auf
//   Schlag 10 – 18  Wirbel: die oberen Enden drehen sich gegen die unteren — der Käfig verdreht sich zur Sanduhr
//   Schlag 18 – 26  Scanner: zwei Fächer aus Strahlen fahren quer durch die Menge auf und ab, der Käfig zieht sich auf
//                   jeden Schlag zusammen
//   Schlag 26 – 33  Zelt: alle oberen Enden laufen über der Mitte zusammen, das Zelt dreht sich immer schneller, jeder
//                   Strahl in einer anderen Farbe
//   Schlag 33 – 36  Ausbruch: die Strahlen fliegen nach außen weg und verglühen
// Ohne Musik zählt die eigene Uhr (150 Schläge je Minute — der Takt der Technik ginge dann nur halb so schnell wie die
// Sekunden). Mit Musik hängt der Käfig am Takt der Technik, damit alle Browser auf den Schlag dasselbe sehen; er beginnt
// auf dem nächsten ganzen Schlag nach dem Auslösen. Er hängt an der Gruppe der Tanzfläche und fährt mit ihr.
//
// Gezeichnet wird alles mit einem Zeichenaufruf für die Strahlen (Instanzen, additiv, Farbe je Strahl — Schwarz ist
// unsichtbar) und einem für die Schiene am Boden. Keine neuen Lichter.
import * as THREE from "three";
import { strahlMaterial } from "./nebelBank.js";

const STAEBE = 64; // Gitterstäbe rund um die Fläche
const FAECHER = 2; // Scanner
const JE_FAECHER = 14; // Strahlen je Scanner
const SCHLAEGE = 36;
const PHASEN = { aufbau: 2, kaefig: 10, wirbel: 18, scanner: 26, zelt: 33 };

const klemm = (x) => Math.max(0, Math.min(1, x));
const glatt = (x) => {
  const t = klemm(x);
  return t * t * (3 - 2 * t);
};

/**
 * @param {{ gruppe: THREE.Group, low: boolean, flaeche: { x0, x1, z0, z1 }, hoehe: number, nebelU?: object }} o
 *   flaeche: die Tanzfläche (um sie herum steht der Käfig); hoehe: Deckenhöhe des Saals; nebelU: die Nebel-Uniforms
 *   (nebelBank.js) — dann leuchten die Strahlen in der Nebelbank auf (Runde 77)
 * → { start(uhr), update(dt, uhr, kick, farbeA, farbeB, nebel, oben), aktiv, spaeter, dispose }
 *   uhr: { spielt, takt, zeit } — läuft Musik, zählt der Takt der Technik, sonst die Zeit der Szene
 */
export function baueLaserKaefig({ gruppe, low, flaeche, hoehe, nebelU = null }) {
  const cx = (flaeche.x0 + flaeche.x1) / 2;
  const cz = (flaeche.z0 + flaeche.z1) / 2;
  // eine Ellipse knapp außerhalb der Kacheln: die Schiene steht dort, wo niemand tanzt, aber jeder davor
  const ax = (flaeche.x1 - flaeche.x0) / 2 + 0.55;
  const az = (flaeche.z1 - flaeche.z0) / 2 + 0.55;
  const OBEN = Math.min(hoehe - 1.2, 8.2);
  const n = (low ? STAEBE / 2 : STAEBE) + FAECHER * JE_FAECHER;
  const staebe = low ? STAEBE / 2 : STAEBE;

  // Strahl: dünner Zylinder der Höhe 1 von (0,0,0) nach (0,1,0) — gestreckt und gedreht je Instanz
  // (dünner als die Laser an der LED-Wand: wer im Käfig steht, hat Strahlen dicht vor der Kamera — dicke wurden dort
  // zu breiten Bändern)
  const geo = new THREE.CylinderGeometry(0.016, 0.022, 1, 5, 1, true).translate(0, 0.5, 0);
  const mat = nebelU ? strahlMaterial(nebelU, { hell: 0.95, imNebel: 1.1 }) : new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const strahlen = new THREE.InstancedMesh(geo, mat, n);
  strahlen.frustumCulled = false;
  strahlen.visible = false;
  const schwarz = new THREE.Color(0, 0, 0);
  for (let i = 0; i < n; i += 1) strahlen.setColorAt(i, schwarz);
  gruppe.add(strahlen);

  // Leuchtschiene am Boden: ein flacher Ring um die Fläche (als Ellipse gestaucht), glüht in der Farbe der Strahlen
  const schieneGeo = new THREE.TorusGeometry(1, 0.012, 4, 96).rotateX(Math.PI / 2);
  const schieneMat = new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const schiene = new THREE.Mesh(schieneGeo, schieneMat);
  // (in x/z zur Ellipse gestreckt — die Röhre wird dabei flach und breit: ein leuchtendes Band auf dem Boden)
  schiene.scale.set(ax, 1, az);
  schiene.position.set(cx, 0.03, cz);
  schiene.visible = false;
  gruppe.add(schiene);

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const d = new THREE.Vector3();
  const HOCH = new THREE.Vector3(0, 1, 0);
  const farbe = new THREE.Color();
  const bunt = new THREE.Color();
  let startTakt = null; // Schlag, auf dem der Käfig beginnt (Takt der Technik)
  let startZeit = null; // ohne Musik: Zeit der Szene beim Auslösen
  let mitMusik = false; // lief beim Auslösen (bzw. beim letzten Umstellen) Musik?
  let letztesB = null; // wie weit der Käfig im letzten Bild war (Schläge seit dem Start)
  const OHNE_MUSIK = 150 / 60; // Schläge je Sekunde ohne Musik

  /** Strahl i von a nach b, Farbe c (Helligkeit steckt in der Farbe — additiv: Schwarz ist unsichtbar). */
  function strahl(i, c) {
    d.subVectors(b, a);
    const len = d.length();
    if (len < 1e-3) {
      m4.makeScale(0, 0, 0);
      strahlen.setMatrixAt(i, m4);
      strahlen.setColorAt(i, schwarz);
      return;
    }
    q.setFromUnitVectors(HOCH, d.divideScalar(len));
    m4.compose(a, q, s.set(1, len, 1));
    strahlen.setMatrixAt(i, m4);
    strahlen.setColorAt(i, c);
  }

  return {
    /** Auslösen (DJ-Pult): beginnt auf dem nächsten ganzen Schlag. */
    start({ spielt, takt, zeit }) {
      startTakt = Math.floor(spielt ? takt : 0) + 1;
      startZeit = zeit;
      mitMusik = !!spielt;
      letztesB = null;
    },
    /** Läuft der Käfig gerade? */
    get aktiv() {
      return startTakt !== null;
    },
    /**
     * Jedes Bild. uhr: { spielt, takt, zeit }; kick: Wucht des Schlags (0…1); farbeA/B: Farben der Stimmung;
     * nebel: 0…1,5; oben: Höhe der Strahlen begrenzen (Achterbahn) oder null.
     */
    update(dt, { spielt, takt, zeit }, kick, farbeA, farbeB, nebel = 1, oben = null) {
      if (startTakt === null) return;
      let B = mitMusik ? takt - startTakt : (zeit - startZeit) * OHNE_MUSIK - 1;
      // Der Takt kann springen: neues Lied (er beginnt wieder bei 0), anderes Tempo, Zurückspulen — oder die Musik geht an
      // bzw. aus. Dann lag der Startschlag plötzlich weit in der Zukunft: Der Ring am Boden glühte minutenlang, und der
      // Käfig kam viel später „verspätet“ (Nutzer 30.11.2026). Jetzt macht er dort weiter, wo er im letzten Bild war, am
      // neuen Takt bzw. an der eigenen Uhr. (Ein Sprung nach vorn — Vorspulen, Tab im Hintergrund — beendet ihn einfach.)
      if (letztesB !== null && (!!spielt !== mitMusik || B < letztesB - 0.5)) {
        B = letztesB;
        mitMusik = !!spielt;
        if (mitMusik) startTakt = takt - B;
        else startZeit = zeit - (B + 1) / OHNE_MUSIK;
      }
      // (warten auf den ersten Schlag höchstens einen Schlag lang — sonst ist der Takt schon vor dem ersten Bild
      // gesprungen: dann jetzt neu ansetzen)
      if (B < -1.05) {
        B = -1;
        if (mitMusik) startTakt = takt + 1;
        else startZeit = zeit;
      }
      letztesB = B;
      const flugHoch = 0; // (die Gruppe der Tanzfläche hebt den Käfig selbst)
      const hoch = oben === null ? OBEN : Math.min(OBEN, oben);
      if (B > SCHLAEGE) {
        startTakt = null;
        strahlen.visible = false;
        schiene.visible = false;
        return;
      }
      strahlen.visible = B >= 0;
      schiene.visible = true;
      // Nebel macht die Strahlen kräftiger (wie bei den anderen Lasern), ganz ohne Nebel bleiben sie trotzdem gut zu sehen
      const hell = Math.min(1.35, 0.75 + 0.45 * nebel);
      const auf = glatt(B / PHASEN.aufbau); // Aufbau: wachsen und aufglühen
      const ende = B > PHASEN.zelt ? klemm(1 - (B - PHASEN.zelt) / (SCHLAEGE - PHASEN.zelt)) : 1;
      const schlag = ((B % 1) + 1) % 1;
      const puls = Math.max(0, 1 - schlag * 3); // kurz nach jedem Schlag
      const ganz = Math.floor(B);
      // Schiene: glüht im Takt
      schieneMat.color.copy(farbeA).lerp(farbeB, 0.5 + 0.5 * Math.sin(B * Math.PI * 0.5)).multiplyScalar(B < 0 ? 0.3 : (0.5 + 0.6 * puls) * hell * ende * Math.max(0.3, auf));
      schiene.position.y = flugHoch + 0.03;
      // Figur je Phase: Verdrehung der oberen Enden, Radius unten/oben, Spitze in der Mitte
      let dreh = 0;
      let rUnten = 1;
      let rOben = 1;
      let zelt = 0;
      if (B >= PHASEN.kaefig) dreh = glatt((B - PHASEN.kaefig) / 4) * 1.25 + Math.max(0, B - PHASEN.kaefig) * 0.12;
      if (B >= PHASEN.wirbel && B < PHASEN.scanner) rUnten = rOben = 1 - 0.16 * puls * glatt((B - PHASEN.wirbel) / 2);
      if (B >= PHASEN.scanner) {
        zelt = glatt((B - PHASEN.scanner) / 3);
        dreh += (B - PHASEN.scanner) ** 1.6 * 0.18; // immer schneller
      }
      if (B >= PHASEN.zelt) {
        const raus = (B - PHASEN.zelt) / (SCHLAEGE - PHASEN.zelt);
        rUnten = 1 + raus * raus * 4.5;
        rOben = rUnten;
        zelt *= 1 - glatt(raus * 1.6);
      }
      const yU = flugHoch + 0.04;
      const yO = yU + (hoch - 0.04) * auf;
      for (let i = 0; i < staebe; i += 1) {
        const w = (i / staebe) * Math.PI * 2;
        a.set(cx + Math.cos(w) * ax * rUnten, yU, cz + Math.sin(w) * az * rUnten);
        const wo = w + dreh;
        b.set(cx + Math.cos(wo) * ax * rOben, yO, cz + Math.sin(wo) * az * rOben);
        if (zelt > 0) b.lerp(d.set(cx, hoch + 0.3, cz), zelt * 0.92);
        // Käfig: auf jeden Schlag blitzt jeder zweite Stab (abwechselnd), im Zelt jeder in seiner eigenen Farbe
        let k;
        if (B < PHASEN.kaefig) k = (i + ganz) % 2 ? 0.45 + 0.55 * puls : 0.35;
        else if (B < PHASEN.scanner) k = 0.55 + 0.45 * Math.max(puls, (i + ganz * 3) % 8 === 0 ? 1 : 0);
        else k = 0.7 + 0.3 * puls;
        if (B >= PHASEN.scanner) farbe.copy(bunt.setHSL((i / staebe + B * 0.06) % 1, 1, 0.55));
        else farbe.copy(farbeA).lerp(farbeB, (i % 2) * 0.85);
        strahl(i, farbe.multiplyScalar(k * hell * ende * auf));
      }
      // Scanner: zwei Fächer von den Enden der Ellipse quer über die Fläche, fahren gemeinsam auf und ab
      const scan = B >= PHASEN.wirbel && B < PHASEN.zelt ? glatt((B - PHASEN.wirbel) / 1.5) * klemm((PHASEN.zelt - B) / 1.5) : 0;
      const hScan = flugHoch + 0.7 + (Math.sin(((B - PHASEN.wirbel) / 4) * Math.PI) * 0.5 + 0.5) * 2.4; // 0,7 … 3,1 m
      for (let f = 0; f < FAECHER; f += 1) {
        const seite = f ? 1 : -1;
        a.set(cx + seite * ax, hScan, cz);
        for (let j = 0; j < JE_FAECHER; j += 1) {
          const i = staebe + f * JE_FAECHER + j;
          if (scan <= 0.001) {
            m4.makeScale(0, 0, 0);
            strahlen.setMatrixAt(i, m4);
            strahlen.setColorAt(i, schwarz);
            continue;
          }
          // der Fächer schwenkt im Takt hin und her
          const breit = 1.1;
          const w = Math.PI + (f ? 0 : Math.PI) + ((j / (JE_FAECHER - 1)) * 2 - 1) * breit * 0.5 + Math.sin(B * Math.PI * 0.5 + f) * 0.25;
          b.set(a.x + Math.cos(w) * ax * 2, hScan + Math.sin(B * Math.PI + j) * 0.15, a.z + Math.sin(w) * az * 2);
          farbe.copy(f ? farbeB : farbeA).multiplyScalar(scan * (0.6 + 0.4 * puls) * hell);
          strahl(i, farbe);
        }
      }
      strahlen.instanceMatrix.needsUpdate = true;
      if (strahlen.instanceColor) strahlen.instanceColor.needsUpdate = true;
      if (mat.uniforms) mat.uniforms.uHell.value = Math.min(1, 0.75 + 0.25 * kick);
      else mat.opacity = Math.min(1, 0.75 + 0.25 * kick);
    },
    /** Teile, die erst beim Auslösen sichtbar werden (zum Vorab-Übersetzen). */
    spaeter: [strahlen, schiene],
    dispose() {
      strahlen.removeFromParent();
      schiene.removeFromParent();
      geo.dispose();
      mat.dispose();
      schieneGeo.dispose();
      schieneMat.dispose();
    },
  };
}
