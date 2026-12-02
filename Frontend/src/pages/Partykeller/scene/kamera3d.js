// scene/kamera3d.js — das Bild der Kamera-Leinwand (seit 27.11.2026): Eine zweite Kamera zeichnet den Saal in ein
// kleines eigenes Bild (512 × 288), das die Leinwände an LED-Wand und Bühne zeigen (scene/technik.js). Wo sie steht und
// was sie zeigt, rechnet ../kamera.js — für alle gleich aus der Serverzeit.
//
// Kosten und Fallen (docs/ARBEITSWEISE-SPIELE.md, „Ruckler beim ersten Spiegelbild“):
// - Ein eigenes Bild braucht für jedes Material eine zweite Programm-Variante (ohne Tonemapping, anderer Farbraum).
//   Dieselbe Variante braucht der Spiegel im WC — saalSzene.js bereitet sie 4 s nach dem Start vor. Die Kamera zeichnet
//   erst danach; vorher zeigt die Leinwand ihr Feld schwarz.
// - Gezeichnet wird nur jedes zweite Bild und nur, wenn eine der Leinwände im Blick ist; im Sparmodus gar nicht.
// - Die Leinwände selbst dürfen nicht im eigenen Bild vorkommen (die Grafikkarte läse und schriebe dasselbe Bild):
//   Sie und alles, was an der Spielkamera hängt (Gläser, Leuchtstäbe in der Ich-Sicht), sind beim Zeichnen aus.
//   Die eigene Figur dagegen ist an — in der Ich-Sicht sonst unsichtbar.
import * as THREE from "three";

export const KAMERA_BILD = { b: 512, h: 288 };

/**
 * @param {{ renderer: THREE.WebGLRenderer }} o
 * → { textur, stelle(lage, bezug), zeichne(scene, aus, an), dispose }
 */
export function baueKamera({ renderer }) {
  // Halbe Fließkommazahlen wie beim Spiegel: Helles (Laser, Funken) bleibt hell und wird erst beim Zeigen auf der
  // Leinwand wie der Rest des Bilds abgemildert (Tonemapping) — mit 8 Bit wäre es vorher abgeschnitten.
  const rt = new THREE.WebGLRenderTarget(KAMERA_BILD.b, KAMERA_BILD.h, { type: THREE.HalfFloatType, samples: 4 });
  const cam = new THREE.PerspectiveCamera(50, KAMERA_BILD.b / KAMERA_BILD.h, 0.1, 600);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const q = new THREE.Quaternion();
  /** Punkt aus dem Bezug (Gruppe der Plattform oder des Saals) in die Welt. */
  const inWelt = (v, gruppe) => {
    if (!gruppe) return v;
    gruppe.updateWorldMatrix(true, false);
    return v.applyMatrix4(gruppe.matrixWorld);
  };
  return {
    textur: rt.texture,
    /**
     * Kamera an die Stelle aus ../kamera.js kameraLage setzen.
     * @param {{ pos: number[], posBezug: string, ziel: number[], zielBezug: string, fov: number }} lage
     * @param {{ welt: THREE.Object3D, buehne: THREE.Object3D, flaeche: THREE.Object3D }} bezug
     */
    stelle(lage, bezug) {
      inWelt(a.fromArray(lage.pos), bezug[lage.posBezug]);
      inWelt(b.fromArray(lage.ziel), bezug[lage.zielBezug]);
      cam.position.copy(a);
      // „oben“ der Plattform, an der die Kamera hängt: in der Achterbahn (Looping) kippt sie mit dem Zug
      const g = bezug[lage.posBezug];
      if (g && lage.posBezug !== "welt") cam.up.set(0, 1, 0).applyQuaternion(g.getWorldQuaternion(q));
      else cam.up.set(0, 1, 0);
      cam.lookAt(b);
      const weit = lage.weit || 600;
      if (cam.fov !== lage.fov || cam.far !== weit) {
        cam.fov = lage.fov;
        cam.far = weit;
        cam.updateProjectionMatrix();
      }
    },
    /**
     * Ins eigene Bild zeichnen. aus: was dabei unsichtbar sein muss; an: was dabei sichtbar sein soll (die eigene
     * Figur). Beides wird danach wieder so gestellt, wie es war. Schatten werden nicht neu gerechnet (das tut das
     * Hauptbild), das Ziel danach zurückgestellt.
     */
    zeichne(scene, aus = [], an = []) {
      const warAus = aus.map((o) => o.visible);
      const warAn = an.map((o) => o.visible);
      for (const o of aus) o.visible = false;
      for (const o of an) o.visible = true;
      const vorher = renderer.getRenderTarget();
      const schatten = renderer.shadowMap.autoUpdate;
      const matrizen = scene.matrixWorldAutoUpdate;
      renderer.shadowMap.autoUpdate = false;
      // Gezeichnet wird direkt nach dem Hauptbild: Alle Matrizen stimmen schon — sie ein zweites Mal durch die ganze
      // Szene zu rechnen, kostete mehr als das kleine Bild selbst. (Die Kamera hat keine Eltern: ihre Matrix rechnet
      // render() trotzdem.)
      scene.matrixWorldAutoUpdate = false;
      try {
        renderer.setRenderTarget(rt);
        renderer.clear();
        renderer.render(scene, cam);
      } finally {
        renderer.setRenderTarget(vorher);
        renderer.shadowMap.autoUpdate = schatten;
        scene.matrixWorldAutoUpdate = matrizen;
        aus.forEach((o, i) => (o.visible = warAus[i]));
        an.forEach((o, i) => (o.visible = warAn[i]));
      }
    },
    /** Für den Prüfstand: wo die Kamera gerade steht. */
    get kamera() {
      return cam;
    },
    dispose() {
      rt.dispose();
    },
  };
}
