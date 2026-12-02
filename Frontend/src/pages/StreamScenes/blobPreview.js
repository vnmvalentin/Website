// blobPreview.js — 3D-Vorschau für die Seite /tanzfigur: der eigene Blob, wie er in den Stream-Szenen zu sehen ist.
//
// Gebaut mit derselben Figur wie die Szenen (blobFigure.js) — also auch mit derselben Auswahl: Freizügiges fehlt hier
// genauso wie im Stream. Ziehen dreht den Blob, losgelassen bleibt er so stehen (resetView: wieder von vorn). setLook
// baut ihn um, ohne den Tanz zu unterbrechen.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadBlobFigures, buildBlobFigure, BLOB_S } from './blobFigure';

/** Tänze zum Ansehen (Namen wie in den Szenen: aufgenommene Clips und errechnete Rave-Tänze). */
export const PREVIEW_DANCES = [
  { id: 'idle', label: 'Stehen' },
  { id: 'handsup', label: 'Hände hoch' },
  { id: 'jumpstyle', label: 'Jumpstyle' },
  { id: 'shuffle', label: 'Shuffle' },
  { id: 'floss', label: 'Floss' },
  { id: 'twist', label: 'Twist' },
  { id: 'robot', label: 'Roboter' },
  { id: 'salsa', label: 'Salsa' },
];

const BPM = 128;
/** Höhe des Blobs samt Hut in der Vorschau (Blob-Einheiten 2,6 × Maßstab). */
const HOCH = 2.6 * BLOB_S;

/**
 * @param {HTMLCanvasElement} canvas
 * @returns {{ ready: Promise<boolean>, setLook(look: { skin: object, teile?: object }): void, setDance(id: string): void,
 *   resetView(): void, dispose(): void }}
 */
export function createBlobPreview(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, HOCH * 0.56, 5.3);
  camera.lookAt(0, HOCH * 0.47, 0);

  scene.add(new THREE.HemisphereLight('#ffffff', '#1a2030', 1.0));
  const key = new THREE.DirectionalLight('#fff6ec', 2.0);
  key.position.set(2, 4, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#9fdfe6', 1.2);
  rim.position.set(-3, 2.5, -2.5);
  scene.add(rim);

  // Kleine runde Bühne (Oberkante bei 0 — der Blob steht darauf, nicht darin)
  const stageGeo = new THREE.CylinderGeometry(0.95, 1.0, 0.08, 48);
  const stageMat = new THREE.MeshStandardMaterial({ color: '#232a3a', roughness: 0.7, metalness: 0.1 });
  const stage = new THREE.Mesh(stageGeo, stageMat);
  stage.position.y = -0.04;
  scene.add(stage);

  const holder = new THREE.Group();
  scene.add(holder);
  let fig = null;
  let dance = 'handsup';
  let look = null;
  let disposed = false;
  let beat = 0;

  // Drehen nur per Ziehen — von selbst bleibt der Blob stehen (Blick nach vorn)
  let yaw = 0, dragging = false, lastX = 0;
  const down = (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture?.(e.pointerId); };
  const move = (e) => {
    if (!dragging) return;
    yaw += (e.clientX - lastX) * 0.012;
    lastX = e.clientX;
  };
  const up = () => { dragging = false; };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);

  const play = () => fig?.play(dance, { fade: 0.35, bpm: BPM });

  const ready = loadBlobFigures().then((ok) => {
    if (disposed || !ok) return false;
    // chef: true — die Seite zeigt, was am eigenen Konto liegt; ob jemand Betreiber-Stücke tragen darf, prüft der Server
    fig = buildBlobFigure({ seed: 7, look, chef: true });
    holder.add(fig.group);
    play();
    return true;
  });

  const resize = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  let last = performance.now();
  let raf = 0;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    beat += dt * (BPM / 60);
    holder.rotation.y = yaw;
    fig?.update(dt, beat, Math.max(0, 1 - (beat % 1) * 3));
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  return {
    ready,
    setLook(lk) {
      look = lk;
      fig?.setOutfit(lk);
      play();
    },
    setDance(id) {
      dance = id;
      play();
    },
    /** Wieder von vorn ansehen. */
    resetView() { yaw = 0; },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      fig?.dispose();
      stageGeo.dispose();
      stageMat.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
