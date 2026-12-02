// partyDj.js — der Streamer steht selbst hinter dem DJ-Pult (Stream Starting).
//
// Der Blob des Betreibers mit seinem Aussehen aus dem Partykeller (blobFigure.js; ohne Aussehen am Konto ein fester
// Zufalls-Blob). Fest am Pult: Hände auf dem Mischpult, kleine Dreh- und Schiebebewegungen, Kopfnicken im Takt, ab und
// zu eine Faust hoch (Clip „djdesk“ aus raveMoves.js, taktgekoppelt). Schreibt er selbst im Chat, erscheint die
// Nachricht als Sprechblase über ihm — er geht dann nicht auf die Tanzfläche.
//
// Er ist 1,2× so groß wie die Tänzer und steht auf einem Podest hinter dem Pult (von vorn verdeckt) — sonst schaute
// er nicht über das 1,1 m hohe Pult.
import * as THREE from 'three';
import { requestBlob, cachedBlob } from './sceneLink';
import { loadBlobFigures, buildBlobFigure, blobSeed, BLOB_WALK_MPS } from './blobFigure';
import { requestChatAvatar } from './chatAvatars';
import { buildLabel, fillBubble } from './partyDancers';

/** Der Blob am Pult: etwas größer als auf der Fläche, damit er über das Pult schaut. */
const DJ_BLOB_SCALE = 1.2;
/** Podest hinter dem Pult (Pult-Koordinaten): Höhe und wie weit hinter der Pultmitte die Figur steht. */
const RISER_H = 0.36;
const STAND_Z = -0.66;
const BUBBLE_MS = 8000;

/**
 * @param {THREE.Object3D} desk  Gruppe des DJ-Pults (Ursprung: Boden unter der Pultmitte, Blick nach +z)
 * @param {HTMLElement} overlay  Ebene für Namensschild und Sprechblase
 * @param {{ riserMat: THREE.Material }} opts
 */
export function createDj(desk, overlay, { riserMat }) {
  const riser = new THREE.Mesh(new THREE.BoxGeometry(1.6, RISER_H, 0.8), riserMat);
  riser.position.set(0, RISER_H / 2, STAND_Z - 0.05);
  desk.add(riser);
  // Tritt an der Seite: über ihn steigt die Figur beim Auftritt (Intro) auf das Podest
  const sideStep = new THREE.Mesh(new THREE.BoxGeometry(0.45, RISER_H / 2, 0.8), riserMat);
  sideStep.position.set(1.02, RISER_H / 4, STAND_Z - 0.05);
  desk.add(sideStep);

  let channel = '';
  let fig = null;
  let bereit = false;            // Bewegungen geladen (oder aufgegeben — dann steht der Blob still)
  const scale = DJ_BLOB_SCALE;
  let visible = true;
  let disposed = false;
  let bubbleAt = 0;
  let label = null;
  let lookSeq = 0;
  let festive = null;            // Festtagshut, solange der Streamer keine eigene Figur gebaut hat
  let labelOn = true;            // Namensschild (beim Auftritt aus)
  let lookKnown = false;         // Antwort zum Aussehen am Konto ist da (eigenes oder keins)
  const tmp = new THREE.Vector3();

  const buildFor = (ch) => {
    if (!bereit || disposed) return;
    if (fig) { desk.remove(fig.group); fig.dispose(); fig = null; }
    label?.el.remove();
    label = null;
    if (!ch) return;
    const cachedBlobAtBuild = cachedBlob('streamer');
    fig = buildBlobFigure({ seed: blobSeed(ch), look: cachedBlobAtBuild, thema: festive ? 'christmas' : null, chef: true });
    fig.group.scale.setScalar(scale);
    fig.group.position.set(0, RISER_H, STAND_Z);
    fig.group.visible = visible;
    fig.play('djdesk', { fade: 0 });
    desk.add(fig.group);
    // Aussehen des Betreibers aus dem Partykeller (am Konto gemerkt)
    const seq = ++lookSeq;
    const mine = fig;
    lookKnown = false;
    requestBlob('streamer', (blob) => {
      if (seq !== lookSeq || fig !== mine) return;
      lookKnown = true;
      if (blob && blob !== cachedBlobAtBuild) fig.setOutfit(blob);
    });

    label = buildLabel(ch, '#ffffff', true);
    label.el.classList.add('sp-tag--dj');
    label.el.hidden = !visible;
    overlay.append(label.el);
    const lb = label;
    requestChatAvatar({ login: ch }, (img) => {
      if (img && lb.avatar) { lb.avatar.src = img.src; lb.avatar.hidden = false; }
    });
  };

  const ready = loadBlobFigures().then(() => {
    bereit = true;
    if (channel) buildFor(channel);
  });

  return {
    ready,
    /** Kanal (= Streamer). Neuer Kanal → neue Figur. */
    setChannel(ch) {
      const c = String(ch || '').toLowerCase();
      if (c === channel) return;
      channel = c;
      buildFor(c);
    },
    /** Weihnachten: Mütze für den Streamer (eine eigene Figur aus dem Baukasten geht vor). */
    setFestive(hat) {
      if ((hat || null) === festive) return;
      festive = hat || null;
      if (channel) buildFor(channel);
    },
    setVisible(on) {
      visible = !!on;
      if (fig) fig.group.visible = visible;
      if (label) label.el.hidden = !visible;
    },
    get visible() { return visible && !!fig; },
    /** Figur steht endgültig: Modell geladen und die eigene Figur aus dem Baukasten (falls es eine gibt) eingebaut. */
    get loaded() { return !!fig && lookKnown && fig.settled; },
    /** Nachricht des Streamers: Sprechblase über ihm; der Anzeigename (Groß/klein) kommt aus dem Chat. */
    onMessage(msg) {
      if (!label) return;
      // Testmodus: simulierte Nachrichten zeigen nur die Blase, der Name bleibt der des Kanals
      const nameNode = [...label.el.querySelector('.sp-name').childNodes].find((n) => n.nodeType === 3);
      if (nameNode && msg.name && !String(msg.userId).startsWith('demo-')) nameNode.textContent = msg.name;
      fillBubble(label.bubble, msg.parts);
      label.bubble.classList.add('is-on');
      bubbleAt = performance.now();
    },
    /** Platz hinter dem Pult (Pult-Koordinaten) und Gehtempo des Clips „walk“ bei timeScale 1. */
    stand: { x: 0, y: RISER_H, z: STAND_Z },
    get walkMps() { return BLOB_WALK_MPS * scale; },
    /**
     * Auftritt (Intro): die Szene führt die Figur frei durch den Saal. Lage in Pult-Koordinaten,
     * yaw 0 = Blick zum Saal. Jedes Bild rufen; eine neu gebaute Figur steht sonst wieder am Pult.
     */
    perform(x, y, z, yaw, clip, timeScale = 1) {
      if (!fig) return;
      fig.group.position.set(x, y, z);
      fig.group.rotation.y = yaw;
      if (fig.current !== clip) fig.play(clip, { fade: 0.35, timeScale });
      else fig.setTimeScale(timeScale);
    },
    /** Zurück ans Pult und auflegen. */
    home() {
      if (!fig) return;
      fig.group.position.set(0, RISER_H, STAND_Z);
      fig.group.rotation.y = 0;
      if (fig.current !== 'djdesk') fig.play('djdesk', { fade: 0.6 });
    },
    setLabelVisible(on) { labelOn = !!on; },
    update(beat, dt, camera, w, h) {
      if (!fig || !visible) return;
      fig.update(dt, beat);
      if (!labelOn) { label.el.style.display = 'none'; return; }
      if (bubbleAt && performance.now() - bubbleAt > BUBBLE_MS) { bubbleAt = 0; label.bubble.classList.remove('is-on'); }
      // Namensschild über dem Kopf
      tmp.set(0, fig.headTop() + 0.12, 0);
      fig.group.localToWorld(tmp);
      const dist = camera.position.distanceTo(tmp);
      tmp.project(camera);
      const el = label.el;
      if (tmp.z > 1 || Math.abs(tmp.x) > 1.2 || Math.abs(tmp.y) > 1.2) { el.style.display = 'none'; return; }
      const scale = Math.min(1.1, Math.max(0.55, 11 / dist));
      el.style.display = '';
      el.style.transform = `translate(${((tmp.x + 1) / 2) * w}px, ${((1 - tmp.y) / 2) * h}px) translate(-50%, -100%) scale(${scale.toFixed(3)})`;
      el.style.zIndex = String(bubbleAt ? 2500 : 900);
    },
    dispose() {
      disposed = true;
      if (fig) { desk.remove(fig.group); fig.dispose(); }
      label?.el.remove();
      desk.remove(riser, sideStep);
      riser.geometry.dispose();
      sideStep.geometry.dispose();
    },
  };
}
