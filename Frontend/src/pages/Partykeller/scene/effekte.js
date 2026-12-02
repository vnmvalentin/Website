// scene/effekte.js — weitere Effekte des DJ-Pults: Funkenfontänen an der Bühnenkante, Seifenblasen über der
// Tanzfläche, Luftballons von der Decke, Schaum aus der Kanone. Die Technik (technik.js) reicht Auslöser und Bildtakt
// hierher durch. Jeder Effekt kostet einen Zeichenaufruf (Instanzen bzw. Punkte) und ist unsichtbar, solange er ruht.
//
// Bewegt wird mit eigenem Zufall im Browser — die Teilchen liegen deshalb nicht bei jedem an derselben Stelle. Das
// stört hier nicht: Niemand muss sie treffen oder ihnen ausweichen.
//
// Fahrten (seit Runde 48, 28.11.2026 — Nutzer: „viele Effekte auch bei Achterbahn, Keller und Dach nutzen können“):
// Was auf der Tanzfläche liegt (Seifenblasen, Luftballons, Schaum samt Flocken), hängt an ihr (boden) und fährt
// mit — bei „Dach auf“, der Abfahrt und auf der Achterbahn. Funken und Funkenvorhang kommen unterwegs aus der Vorderkante
// der fliegenden Plattform des DJs (fahrt: ihre Lage); ihre Teilchen bleiben in der Welt (auf der Achterbahn ziehen
// sie hinter dem Zug her wie bei einem echten Fahrzeug).
import * as THREE from "three";

/** Runder, weicher Punkt: ohne Textur malt die Grafikkarte jedes Teilchen als Quadrat — aus der Nähe grobe „Pixel“. */
function rundTextur() {
  const bild = document.createElement("canvas");
  bild.width = bild.height = 32;
  const c = bild.getContext("2d");
  const verlauf = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  verlauf.addColorStop(0, "rgba(255,255,255,1)");
  verlauf.addColorStop(0.6, "rgba(255,255,255,0.85)");
  verlauf.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = verlauf;
  c.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(bild);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const BUNT = ["#ff3f5f", "#ffd23f", "#3fa7ff", "#5fe08a", "#c77dff", "#ff8a3d", "#ffffff"];

/**
 * @param {{ gruppe: THREE.Group, low: boolean, flaeche: { x0, x1, z0, z1 }, kante: THREE.Vector3[], hoehe: number, raum?: { x: number, z: number }, vorhang?: { halb: number, z: number, y: number, plattformX: number, deck: number, oben?: number } }} o
 *   flaeche: die Tanzfläche; kante: wo die Funkenfontänen stehen; hoehe: Deckenhöhe; raum: halbe Breite und Tiefe des
 *   Saals (an den Wänden prallen die Luftballons ab); vorhang: Linie des Funkenvorhangs an der Bühnenkante (halbe
 *   Breite, z, Höhe der Bühne; bis plattformX steht er auf der Plattform des DJs, deren Oberkante dann deck ist; oben:
 *   Höhe der Funkenleiste unter der Decke, aus der es beim Vorhang herunterregnet — Runde 50)
 */
export function baueEffekte({ gruppe, boden = gruppe, low, flaeche, kante, hoehe, raum = { x: 20, z: 14 }, vorhang = null }) {
  const breit = flaeche.x1 - flaeche.x0;
  const tief = flaeche.z1 - flaeche.z0;
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  const farbe = new THREE.Color();
  const weg = [];

  // ── Funkenfontänen: helle Punkte, die hochschießen und im Bogen fallen ──
  const FUNKEN = low ? 260 : 700;
  const funkenGeo = new THREE.BufferGeometry();
  const fPos = new Float32Array(FUNKEN * 3);
  const fFarbe = new Float32Array(FUNKEN * 3);
  funkenGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
  funkenGeo.setAttribute("color", new THREE.BufferAttribute(fFarbe, 3));
  const rund = rundTextur();
  weg.push(rund);
  // (vorher ohne Textur und 0,2 groß: aus der Nähe „sehr große Pixel“ — Nutzer 25.11.2026)
  const funkenMat = new THREE.PointsMaterial({ map: rund, size: 0.15, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const funken = new THREE.Points(funkenGeo, funkenMat);
  funken.frustumCulled = false;
  funken.visible = false;
  gruppe.add(funken);
  weg.push(funkenGeo, funkenMat);
  const funke = Array.from({ length: FUNKEN }, () => ({ t: 9, leben: 1, p: new THREE.Vector3(), v: new THREE.Vector3() }));
  let funkenBis = 0;
  let funkenNr = 0;
  let funkenRest = 0;

  // ── Funkenvorhang (seit 27.11.2026, Wunsch des Nutzers): eine Reihe kalter Funkenfontänen über die ganze Breite der
  // Bühne, die senkrecht hochschießen — eine Wand aus feinen Funken zwischen DJ und Tanzfläche. Startet als Welle von
  // der Mitte nach außen, schlägt im Takt höher und hört nach VORHANG_S auf. Die Fontänen vor dem Pult stehen auf der
  // Plattform des DJs und fliegen mit ihr (buehneY), die äußeren auf der Bühne.
  // (Anders als die Funken oben: nicht in zwei Büscheln an den Flammen, sondern eine dichte, gerade Linie, und die
  // Funken verglühen oben, statt im Bogen zurückzufallen.)
  const VORHANG_S = 5.5;
  const vorhangOrte = [];
  if (vorhang) for (let x = -vorhang.halb; x <= vorhang.halb + 1e-6; x += (vorhang.halb * 2) / 27) vorhangOrte.push({ x, plattform: Math.abs(x) < vorhang.plattformX });
  const VORHANG_N = low ? 1000 : 3400;
  const vorhangGeo = new THREE.BufferGeometry();
  const vPos = new Float32Array(VORHANG_N * 3).fill(-50);
  const vFarbe = new Float32Array(VORHANG_N * 3);
  vorhangGeo.setAttribute("position", new THREE.BufferAttribute(vPos, 3));
  vorhangGeo.setAttribute("color", new THREE.BufferAttribute(vFarbe, 3));
  const vorhangMat = new THREE.PointsMaterial({ map: rund, size: 0.12, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const vorhangPunkte = new THREE.Points(vorhangGeo, vorhangMat);
  vorhangPunkte.frustumCulled = false;
  vorhangPunkte.visible = false;
  gruppe.add(vorhangPunkte);
  weg.push(vorhangGeo, vorhangMat);
  const vFunke = Array.from({ length: VORHANG_N }, () => ({ t: 9, leben: 1, p: new THREE.Vector3(), v: new THREE.Vector3() }));
  let vorhangAb = -99;
  let vorhangNr = 0;
  const vorhangRest = vorhangOrte.map(() => 0);
  // Funkenwasserfall von oben (Runde 50, Nutzer: „beim Funkenvorhang maybe auch von oben die Funken?“): aus der Leiste
  // unter der Decke genau über der Linie des Vorhangs regnet es kurz nach den Fontänen herunter, ebenfalls als Welle von
  // der Mitte nach außen. Die Funken fallen nicht frei, sondern sinken wie Glut (höchstens 5,5 m/s) und flattern ein
  // wenig, werden orange und verglühen kurz über dem Boden — zusammen mit den Fontänen eine Wand von oben und unten.
  // Unterwegs (Dach auf, Abfahrt, Achterbahn) kommen sie aus der Oberkante der Leinwand hinter dem DJ (fahrt.schirm).
  const REGEN_N = low ? 1200 : 4200;
  const REGEN_MAX = 5.5;
  const regenGeo = new THREE.BufferGeometry();
  const rPos = new Float32Array(REGEN_N * 3).fill(-50);
  const rFarbe = new Float32Array(REGEN_N * 3);
  regenGeo.setAttribute("position", new THREE.BufferAttribute(rPos, 3));
  regenGeo.setAttribute("color", new THREE.BufferAttribute(rFarbe, 3));
  const regenMat = new THREE.PointsMaterial({ map: rund, size: 0.1, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const regenPunkte = new THREE.Points(regenGeo, regenMat);
  regenPunkte.frustumCulled = false;
  regenPunkte.visible = false;
  gruppe.add(regenPunkte);
  weg.push(regenGeo, regenMat);
  const rFunke = Array.from({ length: REGEN_N }, () => ({ t: 9, leben: 1, w: 0, p: new THREE.Vector3(), v: new THREE.Vector3() }));
  let regenNr = 0;
  const regenRest = vorhangOrte.map(() => 0);
  /** So lange braucht Glut, die mit 0,5 m/s losfällt und höchstens REGEN_MAX schnell wird, für h Meter. */
  const fallZeit = (h) => {
    const anlauf = (REGEN_MAX - 0.5) / 9.5;
    const strecke = 0.5 * anlauf + 0.5 * 9.5 * anlauf * anlauf;
    return h <= strecke ? anlauf * Math.sqrt(h / strecke) : anlauf + (h - strecke) / REGEN_MAX;
  };

  // ── Seifenblasen ──
  const BLASEN = low ? 40 : 90;
  const blasenMat = new THREE.MeshBasicMaterial({ color: "#cfefff", transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false });
  const blasenGeo = new THREE.SphereGeometry(0.13, 10, 8);
  const blasen = new THREE.InstancedMesh(blasenGeo, blasenMat, BLASEN);
  blasen.frustumCulled = false;
  blasen.visible = false;
  boden.add(blasen);
  weg.push(blasenGeo, blasenMat);
  const blase = Array.from({ length: BLASEN }, (_, i) => ({ t: 99, start: 0, x: 0, z: 0, gross: 0.6 + (i % 5) * 0.22, tempo: 0.5 + (i % 7) * 0.09 }));
  const BLASEN_S = 9;

  // ── Luftballons von der Decke ──
  const BALLONS = low ? 24 : 54;
  const ballonGeo = new THREE.SphereGeometry(0.3, 14, 10);
  ballonGeo.scale(1, 1.16, 1);
  const ballonMat = new THREE.MeshStandardMaterial({ roughness: 0.25 });
  const ballons = new THREE.InstancedMesh(ballonGeo, ballonMat, BALLONS);
  ballons.frustumCulled = false;
  ballons.visible = false;
  for (let i = 0; i < BALLONS; i += 1) ballons.setColorAt(i, farbe.set(BUNT[i % (BUNT.length - 1)]));
  boden.add(ballons);
  weg.push(ballonGeo, ballonMat);
  const ballon = Array.from({ length: BALLONS }, () => ({ p: new THREE.Vector3(), vy: 0, vx: 0, vz: 0, start: 0 }));
  let ballonT = 99;
  // so lange bleiben sie liegen, dann schrumpfen sie weg (seit 27.11.2026 länger als 26 s: man kann sie jetzt treten)
  const BALLON_S = 55;
  // Treten (Nutzer 27.11.2026: „die Ballons rumtreten lassen“): Wer in einen Ballon am Boden läuft, schiebt ihn weg und
  // kickt ihn hoch — je schneller, desto weiter. Gerechnet wird in jedem Browser selbst aus den Figuren im Saal.
  const TRITT_R = 0.82; // Blob (0,52 m) + Ballon (0,3 m)
  let fuesse = []; // [{ x, z, y, vx, vz }]: Figuren auf dem Saalboden (y: wie hoch ihre Füße gerade stehen)

  // ── Schaum: ein Teppich aus weißen Hügeln, der auf der Tanzfläche anwächst und wieder zusammenfällt ──
  const HUEGEL = low ? 60 : 150;
  const schaumGeo = new THREE.SphereGeometry(0.5, 14, 9);
  const schaumMat = new THREE.MeshStandardMaterial({ color: "#f4f8ff", roughness: 0.95, emissive: "#8fa0c8", emissiveIntensity: 0.25 });
  const schaum = new THREE.InstancedMesh(schaumGeo, schaumMat, HUEGEL);
  schaum.frustumCulled = false;
  schaum.visible = false;
  boden.add(schaum);
  weg.push(schaumGeo, schaumMat);
  const huegel = Array.from({ length: HUEGEL }, (_, i) => {
    // versetztes Raster mit Streuung (reiner Zufall klumpt)
    const spalten = Math.ceil(Math.sqrt(HUEGEL * (breit / tief)));
    const zeilen = Math.ceil(HUEGEL / spalten);
    const sx = i % spalten;
    const sz = Math.floor(i / spalten);
    const zf = (n) => {
      const w = Math.sin(n * 91.7 + 3.3) * 43758.5453;
      return w - Math.floor(w);
    };
    return {
      x: flaeche.x0 + ((sx + 0.5 + (sz % 2) * 0.5 - 0.25 + (zf(i) - 0.5) * 0.6) / spalten) * breit,
      z: flaeche.z0 + ((sz + 0.5 + (zf(i + 50) - 0.5) * 0.6) / zeilen) * tief,
      gross: 0.75 + zf(i + 9) * 0.7,
      // die Kanonen stehen links und rechts: an den Seiten kommt der Schaum zuerst an, in der Mitte zuletzt
      spaet: (1 - Math.abs((sx + 0.5) / spalten - 0.5) * 2) * 3.4 + zf(i + 3) * 0.8,
      ph: zf(i + 7) * 6.28,
    };
  });
  let schaumT = 99;
  const SCHAUM_S = 34;
  // Zwei Schaumkanonen links und rechts neben der Tanzfläche; solange sie sprühen (SPRUEH_S), fliegen weiße Flocken
  // im Bogen auf die Fläche (ein Zeichenaufruf)
  const SPRUEH_S = 6.5;
  const mitteZ = (flaeche.z0 + flaeche.z1) / 2;
  // (0,55 m neben der Kante: auf 1,15 m lagen Kanone und Podest der Stange so dicht, dass man nicht dazwischen
  // durchkam — Nutzer 29.11.2026; jetzt bleiben 1,3 m frei, gut eine Blob-Breite mit Luft)
  const kanonen = [-1, 1].map((s) => ({ s, x: (s < 0 ? flaeche.x0 : flaeche.x1) + s * 0.55, y: 1.25, z: mitteZ }));
  const kanoneM = new THREE.MeshStandardMaterial({ color: "#d9dde6", roughness: 0.35, metalness: 0.5 });
  const fussM = new THREE.MeshStandardMaterial({ color: "#1c1d24", roughness: 0.7 });
  const rohrGeo = new THREE.CylinderGeometry(0.2, 0.15, 0.85, 16);
  const fussGeo = new THREE.CylinderGeometry(0.06, 0.26, 1.0, 10);
  weg.push(kanoneM, fussM, rohrGeo, fussGeo);
  for (const k of kanonen) {
    const fuss = new THREE.Mesh(fussGeo, fussM);
    fuss.position.set(k.x, 0.5, k.z);
    const rohr = new THREE.Mesh(rohrGeo, kanoneM);
    rohr.position.set(k.x - k.s * 0.12, k.y, k.z);
    rohr.rotation.z = k.s * 1.05; // die weite Öffnung schräg nach oben zur Tanzfläche
    // (als eigene Gruppe: Die Kanone fährt in den Boden, wenn sich der Illusionswürfel schließt — technik.js versenke)
    k.teil = new THREE.Group();
    k.teil.add(fuss, rohr);
    k.unten = false; // gerade im Boden versenkt: dann sprüht sie auch keine Flocken
    gruppe.add(k.teil);
  }
  const FLOCKEN = low ? 120 : 320;
  const flockenGeo = new THREE.BufferGeometry();
  const flPos = new Float32Array(FLOCKEN * 3).fill(-50);
  flockenGeo.setAttribute("position", new THREE.BufferAttribute(flPos, 3));
  const flockenMat = new THREE.PointsMaterial({ map: rund, size: 0.26, color: "#f4f8ff", transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
  const flocken = new THREE.Points(flockenGeo, flockenMat);
  flocken.frustumCulled = false;
  flocken.visible = false;
  boden.add(flocken);
  weg.push(flockenGeo, flockenMat);
  const flocke = Array.from({ length: FLOCKEN }, () => ({ t: 9, p: new THREE.Vector3(), v: new THREE.Vector3() }));
  let flockenNr = 0;
  let flockenRest = 0;

  function effekt(art, zeit) {
    if (art === "funken") {
      funkenBis = zeit + 2.4;
      funken.visible = true;
    } else if (art === "vorhang") {
      if (!vorhangOrte.length) return;
      vorhangAb = zeit;
      vorhangPunkte.visible = true;
      if (vorhang.oben) regenPunkte.visible = true;
    } else if (art === "blasen") {
      blasen.visible = true;
      blase.forEach((b, i) => {
        b.t = -(i / BLASEN) * 5; // über fünf Sekunden nach und nach
        b.x = flaeche.x0 + Math.random() * breit;
        b.z = flaeche.z0 + Math.random() * tief;
        b.start = 0.2 + Math.random() * 0.8;
      });
    } else if (art === "ballons") {
      ballonT = 0;
      ballons.visible = true;
      for (const b of ballon) {
        b.p.set(flaeche.x0 - 1 + Math.random() * (breit + 2), hoehe - 0.8 + Math.random() * 1.2, flaeche.z0 - 1 + Math.random() * (tief + 2));
        b.vy = -0.2 - Math.random() * 0.5;
        b.vx = (Math.random() - 0.5) * 0.5;
        b.vz = (Math.random() - 0.5) * 0.5;
        b.start = Math.random() * 2.5; // sie lösen sich nicht alle zugleich
      }
    } else if (art === "schaum") {
      schaumT = 0;
      schaum.visible = true;
      flocken.visible = true;
    }
  }

  /**
   * flugHoch: so hoch schwebt die Tanzfläche gerade (nur noch für die Wahl „liegt es auf ihr?“ — was auf ihr liegt,
   * hängt an `boden`). buehneY: so hoch steht die Plattform des DJs. fahrt: unterwegs (Dach auf, Abfahrt, Achterbahn)
   * { m: Lage der Plattform des DJs (Matrix4), q: ihre Drehung, breit: Faktor, mit dem Stellen der Bühnenkante auf die
   * Breite der Plattform kommen } — sonst null.
   */
  function update(dt, time, zeit, kick, flugHoch = 0, buehneY = 0, fahrt = null) {
    const unterwegs = !!fahrt || Math.abs(flugHoch) > 0.05;
    // Funkenvorhang
    if (vorhangPunkte.visible) {
      const seit = zeit - vorhangAb;
      if (seit < VORHANG_S) {
        // je Fontäne gut 120 Funken in der Sekunde (im Sparmodus ein Drittel), auf dem Schlag mehr
        const rate = (low ? 36 : 120) * (0.7 + 0.6 * kick);
        vorhangOrte.forEach((o, j) => {
          // Welle von der Mitte nach außen: die äußersten Fontänen zünden 0,6 s nach der mittleren
          if (seit < (Math.abs(o.x) / vorhang.halb) * 0.6) return;
          if (!fahrt && o.plattform && buehneY === null) return;
          vorhangRest[j] += dt * rate;
          while (vorhangRest[j] >= 1) {
            vorhangRest[j] -= 1;
            const f = vFunke[vorhangNr % VORHANG_N];
            vorhangNr += 1;
            f.t = 0;
            f.leben = 0.7 + Math.random() * 0.35;
            f.v.set((Math.random() - 0.5) * 0.25, (7.4 + Math.random() * 1.5) * (0.92 + 0.12 * kick), (Math.random() - 0.5) * 0.2);
            if (fahrt) {
              // unterwegs: alle Fontänen über die Breite der fliegenden Plattform
              f.p.set(o.x * fahrt.breit + (Math.random() - 0.5) * 0.06, vorhang.deck + 0.02, vorhang.z + (Math.random() - 0.5) * 0.06).applyMatrix4(fahrt.m);
              f.v.applyQuaternion(fahrt.q);
            } else f.p.set(o.x + (Math.random() - 0.5) * 0.06, (o.plattform ? buehneY + vorhang.deck : vorhang.y) + 0.02, vorhang.z + (Math.random() - 0.5) * 0.06);
          }
        });
      }
      let lebt = false;
      for (let i = 0; i < VORHANG_N; i += 1) {
        const f = vFunke[i];
        if (f.t > f.leben) {
          vPos[i * 3 + 1] = -50;
          continue;
        }
        lebt = true;
        f.t += dt;
        f.v.y -= 9.5 * dt;
        f.p.addScaledVector(f.v, dt);
        vPos[i * 3] = f.p.x;
        vPos[i * 3 + 1] = f.p.y;
        vPos[i * 3 + 2] = f.p.z;
        // weißgolden, verglüht oben orange (kalte Funken: hell bis kurz vor dem Ende)
        const a = 1 - f.t / f.leben;
        const hell = Math.min(1, a * 1.6);
        vFarbe[i * 3] = hell;
        vFarbe[i * 3 + 1] = hell * (0.62 + 0.32 * a);
        vFarbe[i * 3 + 2] = hell * a * 0.45;
      }
      vorhangGeo.attributes.position.needsUpdate = true;
      vorhangGeo.attributes.color.needsUpdate = true;
      if (!lebt && seit >= VORHANG_S) vorhangPunkte.visible = false;
    }
    // Funkenwasserfall von oben
    if (regenPunkte.visible) {
      const seit = zeit - vorhangAb;
      // unterwegs aus der Oberkante der Leinwand (steht sie nicht ganz oben, regnet es nicht), im Saal aus der Leiste
      const quelle = fahrt ? fahrt.schirm || null : { y: vorhang.oben, z: vorhang.z, halb: vorhang.halb };
      if (seit < VORHANG_S && quelle) {
        const rate = (low ? 22 : 75) * (0.8 + 0.4 * kick);
        // (Höhe bis zur Bühne bzw. zum Boden: so lange lebt ein Funke höchstens)
        const fall = fallZeit(fahrt ? quelle.y - vorhang.deck - 0.3 : quelle.y - 0.3);
        vorhangOrte.forEach((o, j) => {
          if (seit < 0.35 + (Math.abs(o.x) / vorhang.halb) * 0.6) return;
          regenRest[j] += dt * rate;
          while (regenRest[j] >= 1) {
            regenRest[j] -= 1;
            const f = rFunke[regenNr % REGEN_N];
            regenNr += 1;
            f.t = 0;
            f.leben = fall * (0.78 + Math.random() * 0.22);
            f.w = Math.random() * Math.PI * 2;
            f.v.set((Math.random() - 0.5) * 0.3, -0.5 - Math.random() * 0.4, (Math.random() - 0.5) * 0.3);
            const x = (o.x / vorhang.halb) * quelle.halb + (Math.random() - 0.5) * 0.08;
            f.p.set(x, quelle.y - 0.05, quelle.z + (Math.random() - 0.5) * 0.06);
            if (fahrt) f.p.applyMatrix4(fahrt.m);
          }
        });
      }
      let lebt = false;
      for (let i = 0; i < REGEN_N; i += 1) {
        const f = rFunke[i];
        if (f.t > f.leben) {
          rPos[i * 3 + 1] = -50;
          continue;
        }
        lebt = true;
        f.t += dt;
        f.v.y = Math.max(-REGEN_MAX, f.v.y - 9.5 * dt);
        f.p.addScaledVector(f.v, dt);
        // flattern
        f.p.x += Math.sin(f.t * 9 + f.w) * 0.28 * dt;
        f.p.z += Math.cos(f.t * 7 + f.w) * 0.2 * dt;
        rPos[i * 3] = f.p.x;
        rPos[i * 3 + 1] = f.p.y;
        rPos[i * 3 + 2] = f.p.z;
        // weißgolden, im Fallen orange, zum Schluss dunkelrot
        const a = 1 - f.t / f.leben;
        const hell = Math.min(1, 0.25 + a * 1.1);
        rFarbe[i * 3] = hell;
        rFarbe[i * 3 + 1] = hell * (0.38 + 0.52 * a);
        rFarbe[i * 3 + 2] = hell * 0.3 * a * a;
      }
      regenGeo.attributes.position.needsUpdate = true;
      regenGeo.attributes.color.needsUpdate = true;
      if (!lebt && seit >= VORHANG_S) regenPunkte.visible = false;
    }
    // Funken
    if (funken.visible) {
      if (zeit < funkenBis) {
        funkenRest += dt * FUNKEN * 0.8;
        while (funkenRest >= 1) {
          funkenRest -= 1;
          const f = funke[funkenNr % FUNKEN];
          const ort = kante[funkenNr % kante.length];
          funkenNr += 1;
          f.t = 0;
          f.leben = 0.7 + Math.random() * 0.7;
          f.v.set((Math.random() - 0.5) * 2.4, 5.5 + Math.random() * 3.6, (Math.random() - 0.5) * 2.4);
          if (fahrt) {
            f.p.set(ort.x * fahrt.breit, ort.y, ort.z).applyMatrix4(fahrt.m);
            f.v.applyQuaternion(fahrt.q);
          } else f.p.copy(ort);
        }
      }
      let lebt = false;
      for (let i = 0; i < FUNKEN; i += 1) {
        const f = funke[i];
        if (f.t > f.leben) {
          fPos[i * 3 + 1] = -50;
          continue;
        }
        lebt = true;
        f.t += dt;
        f.v.y -= 9.5 * dt;
        f.p.addScaledVector(f.v, dt);
        fPos[i * 3] = f.p.x;
        fPos[i * 3 + 1] = fahrt ? f.p.y : Math.max(0.05, f.p.y);
        fPos[i * 3 + 2] = f.p.z;
        // weißgelb, glimmt orange aus
        const a = 1 - f.t / f.leben;
        fFarbe[i * 3] = a;
        fFarbe[i * 3 + 1] = a * (0.55 + 0.4 * a);
        fFarbe[i * 3 + 2] = a * a * 0.6;
      }
      funkenGeo.attributes.position.needsUpdate = true;
      funkenGeo.attributes.color.needsUpdate = true;
      if (!lebt && zeit >= funkenBis) funken.visible = false;
    }

    // Seifenblasen: steigen schaukelnd auf und platzen unter der Decke
    if (blasen.visible) {
      let lebt = false;
      blase.forEach((b, i) => {
        b.t += dt;
        const alter = b.t;
        if (alter < 0 || alter > BLASEN_S) {
          m4.makeScale(0, 0, 0);
          if (alter < 0) lebt = true;
        } else {
          lebt = true;
          const y = b.start + alter * b.tempo;
          const gross = b.gross * Math.min(1, alter * 2) * (y > hoehe - 1.2 ? 0 : 1);
          v.set(b.x + Math.sin(alter * 0.9 + i) * 0.5, y, b.z + Math.cos(alter * 0.7 + i * 2) * 0.5);
          m4.compose(v, q, s.setScalar(gross));
        }
        blasen.setMatrixAt(i, m4);
      });
      blasen.instanceMatrix.needsUpdate = true;
      if (!lebt) blasen.visible = false;
    }

    // Luftballons: sinken, federn am Boden nach, rollen aus, lassen sich treten und schrumpfen am Ende weg
    if (ballons.visible) {
      ballonT += dt;
      const ende = Math.max(0, Math.min(1, (BALLON_S - ballonT) / 2));
      ballon.forEach((b, i) => {
        if (ballonT > b.start) {
          b.vy -= 1.4 * dt;
          b.vy = Math.max(b.vy, -1.5); // Luftwiderstand: sie fallen gemächlich
          b.p.x += b.vx * dt;
          b.p.z += b.vz * dt;
          b.p.y += b.vy * dt;
          // (in der Lage der Tanzfläche: unterwegs gibt es neben ihr keinen Boden)
          const aufIhr = b.p.x > flaeche.x0 && b.p.x < flaeche.x1 && b.p.z > flaeche.z0 && b.p.z < flaeche.z1;
          const grund = aufIhr || !unterwegs ? 0.36 : -40;
          const amBoden = b.p.y < grund + 0.05;
          if (b.p.y < grund) {
            b.p.y = grund;
            b.vy = Math.abs(b.vy) > 0.25 ? -b.vy * 0.55 : 0;
            b.vx *= 0.9;
            b.vz *= 0.9;
          }
          // am Boden rollen sie aus, in der Luft bremst sie die Luft
          const bremse = Math.exp(-dt * (amBoden ? 0.9 : 0.35));
          b.vx *= bremse;
          b.vz *= bremse;
          // treten: aus dem Körper schieben und in Laufrichtung (plus vom Körper weg) davonkicken
          for (const f of fuesse) {
            const dx = b.p.x - f.x;
            const dz = b.p.z - f.z;
            const d = Math.hypot(dx, dz);
            if (d > TRITT_R || d < 1e-4 || b.p.y - f.y > 1.4 || b.p.y < f.y - 0.3) continue;
            const nx = dx / d;
            const nz = dz / d;
            b.p.x = f.x + nx * TRITT_R;
            b.p.z = f.z + nz * TRITT_R;
            const tempo = Math.min(10, Math.hypot(f.vx, f.vz));
            b.vx = nx * (1.1 + tempo * 1.05) + f.vx * 0.55;
            b.vz = nz * (1.1 + tempo * 1.05) + f.vz * 0.55;
            if (b.p.y < grund + 0.4) b.vy = Math.max(b.vy, 1.3 + tempo * 0.6);
          }
          // an den Wänden des Saals abprallen
          const wx = raum.x - 0.35;
          const wz = raum.z - 0.35;
          if (Math.abs(b.p.x) > wx) {
            b.p.x = Math.sign(b.p.x) * wx;
            b.vx = -b.vx * 0.6;
          }
          if (Math.abs(b.p.z) > wz) {
            b.p.z = Math.sign(b.p.z) * wz;
            b.vz = -b.vz * 0.6;
          }
        }
        m4.compose(b.p, q, s.setScalar(ende * (1 + kick * 0.03)));
        ballons.setMatrixAt(i, m4);
      });
      // aneinander stoßen: zwei Ballons, die sich überlappen, schieben sich auseinander (ein getretener schubst andere an)
      for (let i = 0; i < BALLONS; i += 1) {
        const a = ballon[i];
        if (ballonT <= a.start) continue;
        for (let k = i + 1; k < BALLONS; k += 1) {
          const b = ballon[k];
          if (ballonT <= b.start) continue;
          const dx = b.p.x - a.p.x;
          const dy = b.p.y - a.p.y;
          const dz = b.p.z - a.p.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > 0.36 || d2 < 1e-6) continue;
          const d = Math.sqrt(d2);
          const schub = (0.6 - d) / 2 / d;
          a.p.x -= dx * schub;
          a.p.z -= dz * schub;
          b.p.x += dx * schub;
          b.p.z += dz * schub;
          // Tempo längs der Verbindung tauschen (gleich schwer)
          const nx = dx / d;
          const nz = dz / d;
          const va = a.vx * nx + a.vz * nz;
          const vb = b.vx * nx + b.vz * nz;
          if (va - vb > 0) {
            a.vx += (vb - va) * nx * 0.9;
            a.vz += (vb - va) * nz * 0.9;
            b.vx += (va - vb) * nx * 0.9;
            b.vz += (va - vb) * nz * 0.9;
          }
        }
      }
      ballons.instanceMatrix.needsUpdate = true;
      if (ballonT > BALLON_S) ballons.visible = false;
    }

    // Flocken aus den Kanonen: im hohen Bogen quer über die Tanzfläche
    if (flocken.visible) {
      if (schaumT < SPRUEH_S) {
        flockenRest += dt * FLOCKEN * 0.55;
        while (flockenRest >= 1) {
          flockenRest -= 1;
          const k = kanonen[flockenNr % 2];
          const f = flocke[flockenNr % FLOCKEN];
          flockenNr += 1;
          if (k.unten) continue; // (im Illusionswürfel versenkt: der Schaum wächst trotzdem, nur ohne Bogen aus dem Nichts)
          f.t = 0;
          f.p.set(k.x - k.s * 0.4, k.y + 0.3, k.z + (Math.random() - 0.5) * 0.3);
          // unterschiedlich weit: von knapp vor der Kanone bis über die Mitte hinaus
          f.v.set(-k.s * (2.5 + Math.random() * 6.5), 3.2 + Math.random() * 2.6, (Math.random() - 0.5) * 9);
        }
      }
      let lebt = false;
      for (let i = 0; i < FLOCKEN; i += 1) {
        const f = flocke[i];
        if (f.t > 3) {
          flPos[i * 3 + 1] = -50;
          continue;
        }
        lebt = true;
        f.t += dt;
        f.v.y -= 7.5 * dt;
        f.p.addScaledVector(f.v, dt);
        // gelandet: im Schaum verschwunden
        if (f.p.y < 0.12) f.t = 9;
        flPos[i * 3] = f.p.x;
        flPos[i * 3 + 1] = f.p.y;
        flPos[i * 3 + 2] = f.p.z;
      }
      flockenGeo.attributes.position.needsUpdate = true;
      if (!lebt && schaumT >= SPRUEH_S) flocken.visible = false;
    }

    // Schaum
    if (schaum.visible) {
      schaumT += dt;
      huegel.forEach((h, i) => {
        const auf = Math.max(0, Math.min(1, (schaumT - h.spaet) / 2.5));
        const ab = Math.max(0, Math.min(1, (SCHAUM_S - schaumT) / 6));
        const hoch = auf * ab * (0.75 + 0.12 * Math.sin(time * 1.4 + h.ph) + kick * 0.06);
        v.set(h.x, 0.05 + hoch * h.gross * 0.14, h.z);
        m4.compose(v, q, s.set(h.gross * (0.5 + 0.5 * auf), Math.max(0.001, hoch * h.gross * 0.62), h.gross * (0.5 + 0.5 * auf)));
        schaum.setMatrixAt(i, m4);
      });
      schaum.instanceMatrix.needsUpdate = true;
      if (schaumT > SCHAUM_S) schaum.visible = false;
    }
  }

  return {
    effekt,
    update,
    /** Wer gerade auf dem Saalboden steht und läuft (für das Treten der Luftballons): [{ x, z, y, vx, vz }]. */
    fuesse: (liste) => {
      fuesse = Array.isArray(liste) ? liste : [];
    },
    /** Liegen gerade Luftballons im Saal? (Nur dann lohnt es, die Figuren hereinzureichen.) */
    get ballonsDa() {
      return ballons.visible;
    },
    /** Wo die Schaumkanonen stehen (Hindernisse, ohne Blob-Radius). */
    kreise: kanonen.map((k) => ({ x: k.x, z: k.z, r: 0.3 })),
    /** Die Schaumkanonen als Bauteile (je eine Gruppe; `unten` setzt, wer sie im Boden versenkt). */
    kanonen,
    dispose() {
      for (const x of weg) x.dispose();
    },
  };
}
