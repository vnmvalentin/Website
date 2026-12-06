// render/kisteAuf.js — wie eine Kiste aufgeht und ihr Inhalt herausspringt, für beide Zeichner (2D: flat/world.js
// und renderer.js, 3D: render3d/scene3d.js). Die Zeiten stehen in engine/loot.js: KISTE_AUF Sekunden rüttelt die
// Kiste (engine/interact.js setzt o.openedAt), dann springt sie auf, und der Inhalt kommt im selben Augenblick heraus,
// liegt BEUTE_HOLEN Sekunden und fliegt zum Helden.

import { KISTE_AUF, BEUTE_HOLEN } from "../engine/loot.js";

const AUSSCHWINGEN = 0.35;

/**
 * Lage einer Kiste beim Öffnen, oder null, wenn sie gerade ruht (zu oder längst offen).
 * @param {{ openedAt?: number }} o
 * @param {number} time  Spieluhr g.time
 * @returns {{ zu: boolean, dreh: number, hub: number, streck: number, quer: number } | null}
 *   zu = noch geschlossen zeichnen; dreh in Bogenmaß; hub in Kistenhöhen; streck/quer = Maßstab hoch/quer
 */
export function kisteAuf(o, time) {
  if (o.openedAt == null) return null;
  const a = time - o.openedAt;
  if (a < 0 || a >= KISTE_AUF + AUSSCHWINGEN) return null;
  if (a < KISTE_AUF) {
    // rüttelt immer heftiger, hüpft zuletzt und duckt sich zusammen (die Kiste ist im Spiel nur gut 50 Pixel breit —
    // leiser Ausschlag ist nicht zu sehen)
    const k = a / KISTE_AUF;
    return { zu: true, dreh: Math.sin(a * 50) * 0.15 * (0.4 + k), hub: Math.max(0, Math.sin(a * 34)) * 0.16 * k, streck: 1 - 0.16 * k * k, quer: 1 + 0.08 * k * k };
  }
  // springt auf: kurz gestreckt, schwingt aus
  const k = (a - KISTE_AUF) / AUSSCHWINGEN, w = Math.sin(k * Math.PI) * (1 - k);
  return { zu: false, dreh: 0, hub: 0, streck: 1 + 0.45 * w, quer: 1 - 0.12 * w };
}

/** Höhe der Beute, 0…1: Bogen beim Herausspringen, danach liegt sie (0) oder fliegt leicht angehoben zum Helden. */
export function beuteBogen(k) {
  if (k.t < BEUTE_HOLEN) return Math.sin((k.t / BEUTE_HOLEN) * Math.PI);
  return k.fliegt ? 0.35 * Math.min(1, (k.t - BEUTE_HOLEN) / 0.15) : 0;
}
