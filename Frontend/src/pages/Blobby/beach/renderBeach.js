// Ego-Volleyball — Darstellung des Feldes.
//
// Zeichnet nur, was beach/sim.js ausgerechnet hat (über BeachGame.jsx, interpoliert).
// Koordinaten 1:1 wie in der Simulation: x entlang des Feldes, z quer, y nach oben.
// Die Figuren sind die Blobs aus Worldflip und vom Spieleabend (figur3d.js), beim Schlag gibt es Funken, Ringe und
// einen Schweif (effekte3d.js).
// Spieler sehen aus den Augen ihres Blobs (der eigene Körper wird nicht gezeichnet), die
// Blickrichtung kommt direkt von der Maus und nie aus dem Netz — sie darf nicht hängen.
// Zuschauer bekommen die Übersicht von der Seite.
// Die Bausteine (Strand, Palmen, Blob-Form, Ball) teilt sich die Datei mit der
// 3D-Seitenansicht des klassischen Modus (../render3d.js).
import * as THREE from "three";
import {
  sandTexture, seaTexture, netTexture, shadowTexture, ballTexture,
  labelTexture, makePalm, canvasTexture, powerupTexture,
} from "../render3d";
import { TEAM_COLOR } from "../render";
import { sauberDesign } from "../designs.js";
import { ballWechsler, platzWechsler } from "../look3d.js";
import { setzeFigur, entsorgeFigur, bewegeArme, bewegeBeine, endeHaltung, setzeGeist } from "./figur3d.js";

// Schlussbild (render-Option `ende` = Siegerteam): alle Figuren stehen vorn am Netz und schauen zur Kamera
const ENDE_KAMERA = { pos: [0, 125, 450], at: [0, 92, 130] };
const ENDE_Z = 130;
import { FOV_THIRD, THIRD_TILT } from "./blick.js";
import { erzeugeEffekte } from "./effekte3d.js";
import { kulisseWechsler } from "./kulisse3d.js";
import { isLowGfx } from "../../../utils/lowGfx";
import {
  COURTS, NET_TOP, NET_RADIUS, BALL_RADIUS, UPPER_SPHERE, UPPER_RADIUS, LOWER_RADIUS, teamOf, POWERUP_TYPES,
  ATTACK_ZONE,
} from "./sim";

const TAU = Math.PI * 2;
const FOV_EGO = 84;        // weit: der Ball ist oft schräg über einem
const FOV_WATCH = 58;
// Ansicht von hinten: Die Kamera hängt in Blickrichtung hinter dem eigenen Blob. Der
// Drehpunkt liegt über dem Kopf, damit die Figur unter dem Fadenkreuz steht und nicht davor.
const THIRD_DIST = 280;
const THIRD_LIFT = 45;     // Drehpunkt so weit über dem Scheitel
const THIRD_MIN_Y = 24;    // nicht in den Sand tauchen, wenn man steil nach oben schaut
const THIRD_OPACITY = 0.55; // eigene Figur durchscheinend: Der Ball dahinter bleibt sichtbar
const GLASS_HEIGHT = 520;  // so hoch ist die Bande sichtbar (sie wirkt in jeder Höhe)

// Ring mit Punkt in der Mitte, liegt im Sand genau unter dem Ball. Bewusst kräftig — er ist
// DIE Hilfe, um in 3D die Entfernung zum Ball abzuschätzen.
function ringTexture() {
  return canvasTexture(128, 128, (g, w, h) => {
    g.strokeStyle = "rgba(255, 255, 255, 0.95)";
    g.lineWidth = 9;
    g.beginPath();
    g.arc(w / 2, h / 2, 52, 0, TAU);
    g.stroke();
    g.fillStyle = "rgba(255, 255, 255, 0.9)";
    g.beginPath();
    g.arc(w / 2, h / 2, 9, 0, TAU);
    g.fill();
  }, { srgb: false });
}

export function createBeach3D(canvas, { mode }) {
  const low = isLowGfx();
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const court = COURTS[mode] || COURTS["1v1"];
  const { L, W } = court;
  const disposables = [];
  const own = (x) => { disposables.push(x); return x; };

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xbfe0ea, 2400, 7500);
  // Nah-Ebene klein: In der Ich-Sicht kommt der Ball bis auf eine Handbreit ans Auge
  const camera = new THREE.PerspectiveCamera(FOV_WATCH, 16 / 9, 4, 16000);

  // Himmel, Lichtfarben, Boden- und Wasserfläche und die Bäume setzt der Platz (look3d.js platzWechsler, unten)
  const hemi = new THREE.HemisphereLight(0xd6ecff, 0xd8b078, 1.6);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
  sun.position.set(-700, 1500, 900);
  scene.add(sun);

  // ── Kulisse ───────────────────────────────────────────────────────────────
  const sandMat = own(new THREE.MeshLambertMaterial());
  const sand = new THREE.Mesh(own(new THREE.PlaneGeometry(12000, 9000)), sandMat);
  sand.rotation.x = -Math.PI / 2;
  sand.position.z = 1500;
  scene.add(sand);

  // Meer an einer Längsseite — vom eigenen Platz aus liegt es seitlich
  const seaMat = own(new THREE.MeshLambertMaterial());
  const sea = new THREE.Mesh(own(new THREE.PlaneGeometry(16000, 7000)), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, 1, -W - 1100 - 3500);
  scene.add(sea);
  const foamMat = own(new THREE.MeshBasicMaterial({ color: 0xeefcff }));
  const foam = new THREE.Mesh(own(new THREE.PlaneGeometry(16000, 60)), foamMat);
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(0, 1.5, -W - 1100);
  scene.add(foam);


  // ── Feld ──────────────────────────────────────────────────────────────────
  const lineMat = own(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
  const addLine = (w, d, x, z) => {
    const m = new THREE.Mesh(own(new THREE.PlaneGeometry(w, d)), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.8, z);
    scene.add(m);
  };
  addLine(L * 2, 8, 0, -W);
  addLine(L * 2, 8, 0, W);
  addLine(8, W * 2, -L, 0);
  addLine(8, W * 2, L, 0);
  // Angriffslinien: Davor wird ein Schlag im Sprung zum Schmetterball (sim.js ATTACK_ZONE)
  addLine(8, W * 2, -L * ATTACK_ZONE, 0);
  addLine(8, W * 2, L * ATTACK_ZONE, 0);

  // Bande an den beiden Längsseiten: dort prallt der Ball ab. Niedrige Bretter machen sichtbar, wo das passiert;
  // darüber ist die Wand unsichtbar. Hinter den Grundlinien ist offen — dort geht der Ball ins Aus (sim.js).
  const boardMat = own(new THREE.MeshLambertMaterial({ color: 0x2b7fb8 }));
  const boardH = 26;
  const addBoard = (w, d, x, z) => {
    const m = new THREE.Mesh(own(new THREE.BoxGeometry(w, boardH, d)), boardMat);
    m.position.set(x, boardH / 2, z);
    scene.add(m);
  };
  addBoard(L * 2 + 16, 8, 0, -W - 4);
  addBoard(L * 2 + 16, 8, 0, W + 4);
  // Darüber eine Scheibe: Aus der Ich-Sicht muss man sehen, woran der Ball abprallt
  const glassMat = own(new THREE.MeshBasicMaterial({
    color: 0xd9f1ff, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide,
  }));
  const railMat = own(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
  const addGlass = (len, x, z, turn) => {
    const pane = new THREE.Mesh(own(new THREE.PlaneGeometry(len, GLASS_HEIGHT - boardH)), glassMat);
    pane.position.set(x, boardH + (GLASS_HEIGHT - boardH) / 2, z);
    pane.rotation.y = turn;
    scene.add(pane);
    const rail = new THREE.Mesh(own(new THREE.BoxGeometry(len, 5, 5)), railMat);
    rail.position.set(x, GLASS_HEIGHT, z);
    rail.rotation.y = turn;
    scene.add(rail);
  };
  addGlass(L * 2, 0, -W - 4, 0);
  addGlass(L * 2, 0, W + 4, 0);

  // Netz über die ganze Breite: Maschen, weißes Band oben, zwei Pfosten. Die Höhe ändert
  // sich mit den Powerups (Netz hoch/tief) — deshalb Einheitsformen, die in render()
  // auf die aktuelle Höhe gestreckt werden.
  const netTex = own(netTexture());
  const net = new THREE.Mesh(
    own(new THREE.PlaneGeometry(W * 2, 1)),
    own(new THREE.MeshBasicMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false })),
  );
  net.rotation.y = Math.PI / 2;
  scene.add(net);
  const band = new THREE.Mesh(
    own(new THREE.CylinderGeometry(NET_RADIUS * 0.7, NET_RADIUS * 0.7, W * 2, 12)),
    own(new THREE.MeshLambertMaterial({ color: 0xffffff })),
  );
  band.rotation.x = Math.PI / 2;
  scene.add(band);
  const postMat = own(new THREE.MeshStandardMaterial({ color: 0x9d9db2, roughness: 0.5 }));
  const postGeo = own(new THREE.CylinderGeometry(7, 7, 1, 12));
  const posts = [-W - 10, W + 10].map((z) => {
    const post = new THREE.Mesh(postGeo, postMat);
    post.userData.z = z;
    scene.add(post);
    return post;
  });
  let shownNetTop = -1;
  function setNetTop(top) {
    if (top === shownNetTop) return;
    shownNetTop = top;
    netTex.repeat.set((W * 2) / 24, top / 24);
    net.scale.y = top;
    net.position.set(0, top / 2, 0);
    band.position.set(0, top, 0);
    for (const p of posts) {
      p.scale.y = top + 20;
      p.position.set(0, (top + 20) / 2, p.userData.z);
    }
  }
  setNetTop(NET_TOP);

  // Powerup: schwebendes Schild über dem Netz, das immer zur Kamera schaut
  const powerupTex = Object.fromEntries(POWERUP_TYPES.map((t) => [t, own(powerupTexture(t))]));
  const powerupMat = own(new THREE.SpriteMaterial({ map: powerupTex.speed }));
  const powerup = new THREE.Sprite(powerupMat);
  powerup.scale.set(52, 52, 1);
  powerup.visible = false;
  scene.add(powerup);

  // ── Schatten, Landepunkt ──────────────────────────────────────────────────
  const shadowMat = own(new THREE.MeshBasicMaterial({ map: own(shadowTexture()), transparent: true, depthWrite: false }));
  const shadowGeo = own(new THREE.PlaneGeometry(1, 1));
  const makeShadow = () => {
    const s = new THREE.Mesh(shadowGeo, shadowMat);
    s.rotation.x = -Math.PI / 2;
    s.renderOrder = 1;
    scene.add(s);
    return s;
  };
  const ringMat = own(new THREE.MeshBasicMaterial({
    map: own(ringTexture()), transparent: true, depthWrite: false, color: 0xfff3b0,
  }));
  const ring = new THREE.Mesh(own(new THREE.PlaneGeometry(BALL_RADIUS * 2.6, BALL_RADIUS * 2.6)), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 2;
  scene.add(ring);

  // Ballanzeige am Boden: Ring GENAU UNTER dem Ball, wandert mit ihm mit (nicht schon an der
  // Landestelle — Wunsch: man soll sehen, wo der Ball gerade ist). Der Kreis drumherum ist
  // groß, solange der Ball hoch fliegt, und schließt sich mit sinkender Höhe; kurz vor dem
  // Boden liegt er auf dem Ring. Farbe wandert dabei von Hellgelb über Gelb nach Rot.
  const CLOSE_FULL_HEIGHT = 600;    // ab dieser Höhe über dem Ball-Aufsetzpunkt ist der Kreis ganz offen
  const closeMat = own(new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide,
  }));
  const closeGeo = own(new THREE.RingGeometry(0.88, 1, 64));
  const closing = new THREE.Mesh(closeGeo, closeMat);
  closing.rotation.x = -Math.PI / 2;
  closing.renderOrder = 3;
  closing.visible = false;
  scene.add(closing);
  const colWhite = new THREE.Color(0xfff6d8);
  const colYellow = new THREE.Color(0xffd23f);
  const colRed = new THREE.Color(0xff3b30);

  // Bäume rund ums Feld: am Strand Palmen, auf den Laden-Plätzen Tannen oder Sonnenschirme
  const platz = platzWechsler({
    scene, hemi, sun, sandMat, seaMat, foamMat, lineMat, shadowMat,
    baeume: [
      [-L - 380, -W - 300, 340, 1, 0.3], [L + 400, -W - 340, 320, -1, 2.0],
      [-L * 0.3, -W - 840, 300, -1, 1.1], [L * 0.4, -W - 860, 360, 1, -0.6],
      [-L - 420, W + 380, 360, 1, -0.8], [L + 440, W + 360, 330, -1, 0.9],
      // (nicht mittig vor die Zuschauerkamera: die steht bei x = 0 hinter dieser Seite und sähe nur Palmwedel)
      [-L * 0.95, W + 900, 380, 1, 2.6], [-L - 1010, 0, 300, -1, 0.2], [L + 1010, 80, 320, 1, 1.4],
    ],
    bausteine: { sandTexture, seaTexture, makePalm },
  });
  platz.setze(0);
  // Tribünen mit Publikum, Stände und Kleinkram je Platz (kulisse3d.js)
  const kulisse = kulisseWechsler({ scene, L, W, low });
  kulisse.setze(0);

  // ── Blobs ─────────────────────────────────────────────────────────────────
  // Je Platz ein Halter; die Figur selbst (Worldflip-Blob) setzt setzeFigur, sobald das Aussehen bekannt ist
  const blobs = {};
  for (const slot of [1, 2, 3, 4]) {
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);
    blobs[slot] = {
      group, figur: null, figurKey: null, arm: null, ghost: null, shadow: makeShadow(), yaw: teamOf(slot) === 1 ? 0 : Math.PI,
      label: null, labelText: "",
    };
  }

  // Schaufigur fürs Hauptmenü: der eigene Blob groß im Vordergrund (render-Option `schau`), spielt nicht mit
  const schauBlob = { group: new THREE.Group(), figur: null, figurKey: null, arm: null, ghost: null, shadow: makeShadow() };
  schauBlob.group.visible = false;
  schauBlob.shadow.visible = false;
  scene.add(schauBlob.group);

  const ball = new THREE.Mesh(
    own(new THREE.SphereGeometry(BALL_RADIUS, 32, 20)),
    own(new THREE.MeshStandardMaterial({ map: own(ballTexture()), roughness: 0.45 })),
  );
  scene.add(ball);
  const ballShadow = makeShadow();
  // Gelber Ring um den Ball: „jetzt darfst du schlagen“ (render-Option `reach`)
  const reachRing = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: own(ringTexture()), color: 0xf6b73c, transparent: true, depthTest: false, depthWrite: false })));
  reachRing.renderOrder = 6;
  reachRing.visible = false;
  scene.add(reachRing);
  // Zweiter Ball fürs Hauptmenü: schwebt neben der Schaufigur und zeigt das gewählte Ball-Design aus der Nähe
  const schauBall = new THREE.Mesh(ball.geometry, ball.material);
  schauBall.visible = false;
  scene.add(schauBall);
  const ballDesign = ballWechsler([ball, schauBall], ball.material, BALL_RADIUS);
  const spinAxis = new THREE.Vector3();
  const spinQ = new THREE.Quaternion();
  // Treffer: Ring, Funken, Schweif, Sand (effekte3d.js); der Ball pulst kurz
  const effekte = erzeugeEffekte(scene);
  const treff = { gesehen: -1, puls: 0, schmetter: false, unten: true };

  const cam = { pos: new THREE.Vector3(), at: new THREE.Vector3(), init: false };
  const goalPos = new THREE.Vector3();
  const goalAt = new THREE.Vector3();
  const view = new THREE.Vector3();
  // Wo der Ball im Bild ist: off = außerhalb, (ax, ay) = Richtung dorthin (y nach oben)
  const ballView = { off: false, ax: 0, ay: 1 };
  let time = 0;
  let punch = 0;             // kurzer Ruck im Bild nach dem eigenen Schlag (klingt ab)
  let shownFov = FOV_WATCH;

  function setLabel(b, text) {
    if (b.labelText === text) return;
    b.labelText = text;
    if (b.label) {
      b.group.remove(b.label);
      b.label.material.map.dispose();
      b.label.material.dispose();
      b.label = null;
    }
    if (!text) return;
    const { tex, w, h } = labelTexture(text);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
    sprite.scale.set(w * 0.55, h * 0.55, 1);
    // über dem Hut der Figur (Worldflip-Hüte ragen über den Scheitel hinaus)
    sprite.position.set(0, UPPER_SPHERE + UPPER_RADIUS + 46, 0);
    sprite.renderOrder = 5;
    b.group.add(sprite);
    b.label = sprite;
  }

  /**
   * @param st    interpolierter Stand: ball {x,y,z,vx,vz}, blobs {slot: {x,y,z,s,yaw,pitch}}
   * @param opts  slots, names, mySlot, dt; look {yaw, pitch} = eigener Blick (nur Spieler),
   *              punch = true im Bild, in dem der eigene Schlag den Ball getroffen hat,
   *              third = Ansicht von hinten statt aus den Augen,
   *              kamera { pos, at } = fester Blick statt der Zuschauer-Tribüne (Hauptmenü),
   *              schau { skin, x, z, mass } = Schaufigur an dieser Stelle im Sand (Hauptmenü),
   *              reach = der eigene Spieler darf den Ball jetzt schlagen (Ring um den Ball),
   *              zoom = Faktor auf den Abstand der Kamera hinter dem eigenen Blob (Mausrad)
   * @returns     Lage des Balls im Bild (für den Pfeil am Rand) — dasselbe Objekt jedes Mal
   */
  function render(st, { slots, names, skins, ev, ball: ballWahl, platz: platzWahl, mySlot, look: myLook, punch: hitNow, third = false, kamera = null, schau = null, reach = false, zoom = 1, dt = 16, ende = 0 }) {
    time += dt;
    if (ende && !kamera) kamera = ENDE_KAMERA;
    const k = 1 - Math.exp(-dt / 160);
    const active = new Set(slots);
    const ego = !!(mySlot && myLook && st.blobs[mySlot]);
    // Laden-Designs (designs.js): wechseln nur, wenn sich die Wahl ändert
    platz.setze(sauberDesign("platz", platzWahl));
    kulisse.setze(sauberDesign("platz", platzWahl));
    ballDesign.setze(sauberDesign("ball", ballWahl));

    for (const slot of [1, 2, 3, 4]) {
      const b = blobs[slot];
      const src = st.blobs[slot];
      const on = active.has(slot) && !!src;
      const mine = ego && slot === mySlot;
      // Aus den Augen sieht man den eigenen Körper nicht — er stünde sonst vor der Kamera.
      // Von hinten ist er durchscheinend, damit er den Ball nicht verdeckt.
      b.group.visible = on && !(mine && !third);
      b.shadow.visible = on;
      if (!on) continue;
      // Figur zuerst: ein Wechsel setzt b.ghost zurück, das Durchscheinen wird dann neu angewendet
      setzeFigur(b, slot, skins?.[slot], TEAM_COLOR[teamOf(slot)]);
      const ghost = mine && third;
      if (b.ghost !== ghost) {
        b.ghost = ghost;
        setzeGeist(b, ghost, THIRD_OPACITY);
      }
      if (ende) {
        // jede Seite auf ihrer Hälfte, im 2 gegen 2 nebeneinander
        const seite = teamOf(slot) === 1 ? -1 : 1;
        const reihe = (slot - 1) >> 1;
        b.group.position.set(seite * (125 + reihe * 150), 44.5, ENDE_Z);
        b.group.scale.setScalar(1);
        b.yaw = -Math.PI / 2;
        b.group.rotation.y = b.yaw;
        endeHaltung(b, teamOf(slot) === ende, time / 1000);
        b.figur.update(time / 1000, dt / 1000);
        b.shadow.position.set(b.group.position.x, 0.9, ENDE_Z);
        b.shadow.scale.set(LOWER_RADIUS * 2.6, LOWER_RADIUS * 2.6, 1);
        setLabel(b, names?.[slot] || "");
        continue;
      }
      b.group.position.set(src.x, src.y, src.z);
      // Größer/kleiner per Powerup — gedämpft, damit es wächst statt springt
      const sc = b.group.scale.x + ((src.s || 1) - b.group.scale.x) * Math.min(1, k * 2);
      b.group.scale.setScalar(sc);

      // Dorthin drehen, wohin der Spieler schaut (lokal +x ist vorn), gedämpft — man sieht
      // dem Gegner an, wohin er zielt. Sim-yaw wächst nach +z, die Drehung um y nach -z.
      // Die eigene Figur folgt der Maus sofort (wie die Kamera), nicht dem Stand aus dem Netz.
      const target = -(mine ? myLook.yaw : src.yaw || 0);
      let diff = target - b.yaw;
      while (diff > Math.PI) diff -= TAU;
      while (diff < -Math.PI) diff += TAU;
      b.yaw += mine ? diff : diff * Math.min(1, k * 4);
      b.group.rotation.y = b.yaw;

      // Die Figur lebt (wippt, blinzelt) und bewegt die Hände zum Schlag
      // erst die Hände (Schlag), dann die Figur: ihre Arme ziehen sich zu den Händen
      bewegeArme(b, src.sw || 0, mine ? myLook.pitch : src.pitch || 0, dt, !!st.hv && st.sv === slot);
      bewegeBeine(b, src, sc, dt);
      b.figur.update(time / 1000, dt / 1000);

      const air = Math.max(0, src.y - 44.5 * sc);
      const s = Math.max(0.35, 1 - air / 420) * sc;
      b.shadow.position.set(src.x, 0.9, src.z);
      b.shadow.scale.set(LOWER_RADIUS * 2.6 * s, LOWER_RADIUS * 2.6 * s, 1);
      setLabel(b, slot === mySlot ? "" : names?.[slot] || "");
    }

    schauBlob.group.visible = !!schau;
    if (!schau) schauBall.visible = false;
    schauBlob.shadow.visible = !!schau;
    if (schau) {
      setzeFigur(schauBlob, 1, schau.skin, null);
      const m = schau.mass || 1.8;
      schauBlob.group.scale.setScalar(m);
      // schwebt: ein Stück über dem Sand und wippt, damit man die ganze Figur samt Füßen sieht
      const hoch = schau.schwebt ? 26 * m + Math.sin(time * 0.0016) * 7 : 0;
      schauBlob.group.position.set(schau.x, 44.5 * m + hoch, schau.z);
      // schaut zur Kamera (+z); dreh = mit der Maus gedreht, sonst dreht sie sich langsam hin und her
      schauBlob.group.rotation.y = -Math.PI / 2 + (Number.isFinite(schau.dreh) ? schau.dreh : Math.sin(time * 0.0007) * 0.55);
      schauBall.visible = !!schau.ball;
      if (schau.ball) {
        schauBall.position.set(schau.x + 70 * m, 96 * m + hoch * 0.6 + Math.sin(time * 0.0021 + 1) * 9, schau.z - 40);
        schauBall.scale.setScalar(0.5 * m);
        schauBall.rotation.set(time * 0.0004, time * 0.0007, 0);
      }
      schauBlob.figur.update(time / 1000, dt / 1000);
      schauBlob.shadow.position.set(schau.x, 0.9, schau.z);
      schauBlob.shadow.scale.set(LOWER_RADIUS * 2.6 * m, LOWER_RADIUS * 2.6 * m, 1);
    }

    // Treffer (ev = [laufende Nummer, Art, Platz] aus sim.js): Ring und Funken am Ball, der Ball pulst; nach einem
    // Schmetterball zieht er einen Schweif, bis ihn jemand berührt oder er landet
    if (ev && ev[0] !== treff.gesehen) {
      const erster = treff.gesehen < 0;
      treff.gesehen = ev[0];
      if (!erster && ev[1] > 0) {
        effekte.treffer(ball.position.set(st.ball.x, st.ball.y, st.ball.z), ev[1]);
        treff.puls = ev[1] === 3 ? 1 : 0.6;
        treff.schmetter = ev[1] === 3;
      }
    }
    const amBoden = st.ball.y <= BALL_RADIUS + 3;
    if (amBoden && !treff.unten) {
      effekte.landung(st.ball);
      treff.schmetter = false;
    }
    treff.unten = amBoden;
    treff.puls *= Math.exp(-dt / 110);
    if (treff.schmetter) effekte.spur(st.ball, BALL_RADIUS);
    effekte.update(dt);

    // Ball mit Rollbewegung passend zur Flugrichtung
    ball.position.set(st.ball.x, st.ball.y, st.ball.z);
    reachRing.visible = !!reach;
    if (reach) {
      const g = BALL_RADIUS * 3.1;
      reachRing.position.copy(ball.position);
      reachRing.scale.set(g, g, 1);
    }
    ball.scale.setScalar(1 + treff.puls * 0.28);
    const sp = Math.hypot(st.ball.vx || 0, st.ball.vz || 0);
    if (sp > 0.05) {
      spinAxis.set(st.ball.vz, 0, -st.ball.vx).normalize();
      spinQ.setFromAxisAngle(spinAxis, (sp / BALL_RADIUS) * (dt / 13.3));
      ball.quaternion.premultiply(spinQ);
    }
    const ballAir = Math.max(0, st.ball.y - BALL_RADIUS);
    const bs = Math.max(0.3, 1 - ballAir / 900);
    ballShadow.position.set(st.ball.x, 1, st.ball.z);
    ballShadow.scale.set(BALL_RADIUS * 2.2 * bs, BALL_RADIUS * 2.2 * bs, 1);

    setNetTop(st.netTop || NET_TOP);
    if (st.powerup) {
      const tex = powerupTex[st.powerup.type] || powerupTex.speed;
      if (powerupMat.map !== tex) { powerupMat.map = tex; powerupMat.needsUpdate = true; }
      powerup.visible = true;
      powerup.position.set(st.powerup.x, st.powerup.y + Math.sin(time * 0.004) * 8, st.powerup.z);
    } else {
      powerup.visible = false;
    }

    const ballHeight = st.ball.y - BALL_RADIUS;
    if (st.rally && ballHeight > 1) {
      ring.visible = true;
      ring.position.set(st.ball.x, 1.4, st.ball.z);
      ring.scale.set(1, 1, 1);

      // Höhe 0…1 (1 = hoch oben). Der Radius schrumpft mit der Höhe — ein Blick auf den
      // Boden genügt, um zu wissen, wie viel Zeit noch bleibt.
      const left = Math.min(1, ballHeight / CLOSE_FULL_HEIGHT);
      const minR = BALL_RADIUS * 1.3;
      const r = minR + left * BALL_RADIUS * 5;
      closing.visible = true;
      closing.position.set(st.ball.x, 1.6, st.ball.z);
      closing.scale.set(r, r, 1);
      if (left > 0.5) closeMat.color.copy(colWhite).lerp(colYellow, (1 - left) * 2);
      else closeMat.color.copy(colYellow).lerp(colRed, 1 - left * 2);
      closeMat.opacity = 0.8 + (1 - left) * 0.2;
    } else {
      ring.visible = false;
      closing.visible = false;
    }

    // ── Kamera ──────────────────────────────────────────────────────────────
    if (hitNow) punch = 1;
    punch *= Math.exp(-dt / 90);
    let fov = FOV_WATCH;
    if (ego && third) {
      // Hinter dem eigenen Blob, ungedämpft. myLook.pitch ist die SCHLAGrichtung; die Kamera schaut THIRD_TILT
      // flacher, das Fadenkreuz steht entsprechend höher im Bild und zeigt, wohin der Ball fliegt.
      const me = st.blobs[mySlot];
      const sc = me.s || 1;
      const kp = myLook.pitch - THIRD_TILT;
      const cp = Math.cos(kp);
      const fx = Math.cos(myLook.yaw) * cp;
      const fy = Math.sin(kp);
      const fz = Math.sin(myLook.yaw) * cp;
      const pivotY = me.y + (UPPER_SPHERE + UPPER_RADIUS + THIRD_LIFT) * sc;
      const dist = THIRD_DIST * zoom;
      camera.position.set(
        me.x - fx * dist,
        Math.max(THIRD_MIN_Y, pivotY - fy * dist),
        me.z - fz * dist,
      );
      cam.at.set(camera.position.x + fx, camera.position.y + fy, camera.position.z + fz);
      camera.lookAt(cam.at);
      cam.init = false;
      fov = FOV_THIRD + punch * 4;
    } else if (ego) {
      // Aus den Augen des eigenen Blobs. Ort ungedämpft aus dem Spielstand, Blick direkt
      // von der Maus: Jede Dämpfung hier fühlt sich wie Verzögerung an.
      const me = st.blobs[mySlot];
      const sc = me.s || 1;
      const cp = Math.cos(myLook.pitch);
      camera.position.set(me.x, me.y + (UPPER_SPHERE + 6) * sc, me.z);
      cam.at.set(
        me.x + Math.cos(myLook.yaw) * cp,
        camera.position.y + Math.sin(myLook.pitch),
        me.z + Math.sin(myLook.yaw) * cp,
      );
      camera.lookAt(cam.at);
      cam.init = false;
      fov = FOV_EGO + punch * 5;
    } else {
      if (kamera) {
        goalPos.set(kamera.pos[0], kamera.pos[1], kamera.pos[2]);
        goalAt.set(kamera.at[0], kamera.at[1], kamera.at[2]);
      } else {
        goalPos.set(0, 700, W + 1250);
        goalAt.set(0, 80, 0);
      }
      // Fester Blick (Menü): ohne Nachziehen — er ändert sich nur mit der Fenstergröße
      if (!cam.init || kamera) { cam.pos.copy(goalPos); cam.at.copy(goalAt); cam.init = true; }
      cam.pos.lerp(goalPos, k);
      cam.at.lerp(goalAt, k);
      camera.position.copy(cam.pos);
      camera.lookAt(cam.at);
    }
    if (Math.abs(fov - shownFov) > 0.01) {
      shownFov = fov;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    // Ball im Bild? Im Kameraraum zeigt -z nach vorn, x nach rechts, y nach oben.
    camera.updateMatrixWorld();
    view.set(st.ball.x, st.ball.y, st.ball.z).applyMatrix4(camera.matrixWorldInverse);
    const tanY = Math.tan((camera.fov * Math.PI) / 360);
    const tanX = tanY * camera.aspect;
    const inFront = view.z < -1;
    const nx = inFront ? view.x / (-view.z * tanX) : 0;
    const ny = inFront ? view.y / (-view.z * tanY) : 0;
    ballView.off = !inFront || Math.abs(nx) > 0.94 || Math.abs(ny) > 0.94;
    const al = Math.hypot(view.x, view.y);
    if (al > 1e-3) { ballView.ax = view.x / al; ballView.ay = view.y / al; }

    kulisse.update(time, dt, st.ball, !!st.rally, camera.position);
    renderer.render(scene, camera);
    return ballView;
  }

  function setSize(cssW, cssH, dpr) {
    renderer.setPixelRatio(low ? 1 : Math.min(2, dpr || 1));
    renderer.setSize(cssW, cssH, true);
    camera.aspect = cssW / Math.max(1, cssH);
    camera.updateProjectionMatrix();
  }

  function dispose() {
    for (const b of Object.values(blobs)) { setLabel(b, ""); entsorgeFigur(b); }
    entsorgeFigur(schauBlob);
    effekte.dispose();
    ballDesign.dispose();
    platz.dispose();
    kulisse.dispose();
    for (const d of disposables) d.dispose?.();
    renderer.dispose();
  }

  return { render, setSize, dispose };
}
