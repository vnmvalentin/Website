// scene/stangenTanz3d.js — die Kür an der Stange im Saal (Runde 79): Figur um die Stange stellen, Hände an die Stange.
//
// Den Ablauf liefert ../stangenTanz.js (stangenStand), die Bewegungen scene/stangenMoves.js (lädt beim ersten Tanz).
// Benutzt von saalSzene.js (Gäste an der Stange) und einsatz3d.js (die Stripperinnen der Razzia).
import * as THREE from "three";
import { HAND_RUHE, ladeBlobPosen } from "../../Worldflip/scene/blobRig.js";
import { stangenClip } from "../stangenTanz.js";

/** Die Bewegungen der Kür laden (einmal; bis sie da sind, steht die Figur in der Ruhelage). */
export function ladeStangenTanz() {
  return ladeBlobPosen("stange", () => import("./stangenMoves.js").then((m) => m.baueStangenClips));
}

// so weit reicht ein Arm von der Schulter (Blob-Maß, ein wenig gedehnt — die Arme der Blobs sind aus Gummi)
const REICH = 0.72;
// die Faust sitzt so weit neben der Mitte der Stange zur Schulter hin, dass die Stange durch die Hand geht (Saal-Meter)
const GRIFF_AB = 0.09;
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const OBEN_ACHSE = new THREE.Vector3(0, 1, 0);

/**
 * Wo der Halter steht. stand: aus stangenStand; (sx, sz): die Stange im Saal; spiegel: linke Stange; groesse: Maßstab
 * des Halters → { x, z, r (Drehung des Halters), hoch (Boden der Figur über dem Podest, Saal-Meter), clip }.
 */
export function stangenHalter(stand, sx, sz, spiegel, groesse) {
  const px = spiegel ? -stand.stange[0] : stand.stange[0];
  const pz = stand.stange[1];
  const dreh = spiegel ? -stand.dreh : stand.dreh;
  const ab = Math.hypot(px, pz) * groesse;
  // Die Figur steht im Winkel `dreh` von der Stange aus; gedreht so, dass die Stange in ihrem Raum bei (px, pz) liegt
  return {
    x: sx + Math.sin(dreh) * ab,
    z: sz + Math.cos(dreh) * ab,
    r: dreh - Math.atan2(px, pz) - Math.PI,
    hoch: stand.hoch * groesse,
    clip: stangenClip(stand.figur, spiegel),
  };
}

/**
 * Hände an die Stange (jedes Bild, nachdem Lage und Drehung des Halters gesetzt sind, vor av.update): Die greifende
 * Hand kommt auf die Stange in der Höhe aus stand.griffe — höchstens so weit von der Schulter, wie der Arm reicht —,
 * die freie in die Ruhelage (dann führt die Bewegung den Arm). bodenY: Boden der Figur im Saal (Podest + Höhe).
 */
export function greifeStange(av, holder, stand, sx, sz, spiegel, bodenY) {
  holder.updateMatrixWorld(true);
  const g = holder.scale.y;
  // Wo „oben“ für die Figur gerade ist (kopfüber zeigt die Schulter nach unten): nur, um die Reichweite zu deckeln
  av.rumpf.getWorldQuaternion(_q);
  const aufrecht = _p.copy(OBEN_ACHSE).applyQuaternion(_q).y > 0.3;
  for (let i = 0; i < 2; i += 1) {
    const hand = av.hands[i];
    const y = stand.griffe[spiegel ? 1 - i : i];
    const schulter = av.armPunkte?.[i]?.[0];
    if (y === null || y === undefined || !schulter) {
      hand.position.copy(HAND_RUHE[i]);
      continue;
    }
    av.innen.localToWorld(_s.copy(schulter));
    const dx = sx - _s.x;
    const dz = sz - _s.z;
    const waag = Math.hypot(dx, dz) || 1e-6;
    let gy = bodenY + y * g;
    if (aufrecht) {
      const reich = REICH * g;
      const senk = waag < reich ? Math.sqrt(reich * reich - waag * waag) : 0;
      gy = Math.min(_s.y + senk, Math.max(_s.y - senk, gy));
    }
    const ab = Math.min(GRIFF_AB, waag) / waag;
    _p.set(sx - dx * ab, gy, sz - dz * ab);
    av.innen.worldToLocal(_p);
    hand.position.copy(_p);
  }
}
