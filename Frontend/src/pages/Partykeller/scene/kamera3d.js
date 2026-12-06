// scene/kamera3d.js — das Bild der Kamera-Leinwand (seit 27.11.2026): Eine zweite Kamera zeichnet den Saal in ein
// kleines eigenes Bild (512 × 288), das die Leinwände an LED-Wand und Bühne zeigen (scene/technik.js). Wo sie steht und
// was sie zeigt, rechnet ../kamera.js — für alle gleich aus der Serverzeit.
//
// Kosten und Fallen (docs/ARBEITSWEISE-SPIELE.md, „Ruckler beim ersten Spiegelbild“ und Runde 82):
// - Seit Runde 82 (4.12.2026) zeichnet die Kamera VOR dem Hauptbild in eine Ecke des Spielbilds (Schere an) und kopiert
//   das Rechteck auf der Grafikkarte in ihr Bild — wie die Fotowand. Vorher zeichnete sie in ein eigenes Bildziel; das
//   braucht für jedes Material eine zweite Programm-Variante (ohne Tonemapping, anderer Farbraum), und three.js wählt das
//   Programm dann bei jedem Wechsel zwischen Hauptbild und Kamerabild neu aus: gemessen mit zwölf tanzenden Gästen
//   160–240 Neuwahlen je Bild und 6–15 ms je Kamerabild. In der Ecke gelten dieselben Varianten wie im Hauptbild.
// - Das kopierte Bild ist schon fertig (Tonemapping, Bildschirm-Farbraum): Die Leinwände zeigen es ohne zweites
//   Tonemapping und rechnen den Farbraum im Shader zurück — kamerabildAuf() unten. Das Bild selbst bleibt ohne
//   Farbraum-Angabe, weil die Grafikkarte nicht vom Spielbild in ein sRGB-Bild kopieren darf.
// - Klappt das Kopieren nicht (Fehler der Grafikkarte nach dem ersten Mal), zeichnet sie wie vorher in ein eigenes
//   Bildziel mit halben Fließkommazahlen — die Leinwände schalten dann einmal auf rohes Bild mit Tonemapping um.
// - Die Leinwände selbst dürfen nicht im eigenen Bild vorkommen (die Grafikkarte läse und schriebe dasselbe Bild):
//   Sie und alles, was an der Spielkamera hängt (Gläser, Leuchtstäbe in der Ich-Sicht), sind beim Zeichnen aus.
//   Die eigene Figur dagegen ist an — in der Ich-Sicht sonst unsichtbar.
// - Die Kamera zeichnet mit dem Rechnen der Matrizen (sie ist das erste Bild des Durchgangs); das Hauptbild danach
//   rechnet sie nicht noch einmal (saalSzene.js frame()).
import * as THREE from "three";

export const KAMERA_BILD = { b: 512, h: 288 };

// Im Shader: das Kamerabild aus der Ecke liegt im Bildschirm-Farbraum vor — vor dem Mischen zurück ins Lineare
const ZURUECK = `#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef KAMERA_SRGB
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`;
function kamerabildShader(s) {
  s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", ZURUECK);
}

/**
 * Das Kamerabild auf ein Material der Leinwände legen (MeshBasicMaterial). Bild aus der Ecke: kein zweites
 * Tonemapping, Farbraum im Shader zurück; aus dem eigenen Bildziel (Rückfall): roh, mit Tonemapping wie das Hauptbild.
 * Ein neues Programm nur, wenn sich das Bild ändert — nicht je Bild.
 */
export function kamerabildAuf(mat, tex) {
  if (!tex || mat.map === tex) return;
  const srgb = !!tex.userData.kameraSrgb;
  mat.map = tex;
  mat.toneMapped = !srgb;
  mat.defines = srgb ? { KAMERA_SRGB: "" } : {};
  if (mat.onBeforeCompile !== kamerabildShader) mat.onBeforeCompile = kamerabildShader;
  mat.needsUpdate = true;
}

/**
 * @param {{ renderer: THREE.WebGLRenderer }} o
 * → { textur, stelle(lage, bezug), zeichne(scene, aus, an) → gezeichnet?, kamera, dispose }
 */
export function baueKamera({ renderer }) {
  const cam = new THREE.PerspectiveCamera(50, KAMERA_BILD.b / KAMERA_BILD.h, 0.1, 600);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const q = new THREE.Quaternion();
  let ecke = true; // false: Kopieren aus dem Spielbild ging nicht — eigenes Bildziel wie vor Runde 82
  let geprueft = false; // nach dem ersten Kopieren einmal nach Fehlern der Grafikkarte gefragt?
  let textur = null; // das Bild, das die Leinwände zeigen (aus der Ecke kopiert oder das des Bildziels)
  let rt = null;
  const bereich = new THREE.Vector4();
  const schnitt = new THREE.Vector4();
  const null2 = new THREE.Vector2(0, 0);
  /** Bild für die Ecke in dieser Größe (neu, wenn sich die Größe ändert — dann zeigt saalSzene.js das neue). */
  const eckBild = (bb, hh) => {
    if (textur && textur.image.width === bb && textur.image.height === hh) return;
    textur?.dispose();
    textur = new THREE.FramebufferTexture(bb, hh);
    textur.minFilter = THREE.LinearFilter;
    textur.magFilter = THREE.LinearFilter;
    textur.userData.kameraSrgb = true;
  };
  /** Punkt aus dem Bezug (Gruppe der Plattform oder des Saals) in die Welt. */
  const inWelt = (v, gruppe) => {
    if (!gruppe) return v;
    gruppe.updateWorldMatrix(true, false);
    return v.applyMatrix4(gruppe.matrixWorld);
  };
  /** In die Ecke unten links zeichnen und kopieren. → false, wenn das Spielbild zu klein ist. */
  function inEcke(scene) {
    const lw = renderer.domElement;
    // so groß wie möglich bis 512 × 288 — auf kleinen Bildschirmen, was in die Ecke passt (Seitenverhältnis bleibt)
    const s = Math.min(1, lw.width / KAMERA_BILD.b, lw.height / KAMERA_BILD.h);
    const bb = Math.floor(KAMERA_BILD.b * s);
    const hh = Math.floor(KAMERA_BILD.h * s);
    if (bb < 32 || hh < 18) return false;
    eckBild(bb, hh);
    const pr = renderer.getPixelRatio();
    renderer.getViewport(bereich);
    renderer.getScissor(schnitt);
    const schnittAn = renderer.getScissorTest();
    const gl = renderer.getContext();
    try {
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, bb / pr, hh / pr);
      renderer.setViewport(0, 0, bb / pr, hh / pr);
      renderer.render(scene, cam);
      if (!geprueft) gl.getError(); // (alte Fehler vergessen — gefragt wird nach denen des Kopierens)
      renderer.copyFramebufferToTexture(textur, null2);
    } finally {
      renderer.setScissorTest(schnittAn);
      renderer.setScissor(schnitt);
      renderer.setViewport(bereich);
    }
    if (!geprueft) {
      geprueft = true;
      const fehler = gl.getError();
      if (fehler !== gl.NO_ERROR) {
        console.warn("[partykeller] Kamerabild: Kopieren aus dem Spielbild geht hier nicht — eigenes Bildziel", fehler);
        ecke = false;
        textur.dispose();
        textur = null;
        return false;
      }
    }
    return true;
  }
  /** Rückfall: eigenes Bildziel (halbe Fließkommazahlen — Helles bleibt hell bis zum Tonemapping auf der Leinwand). */
  function inZiel(scene) {
    if (!rt) {
      rt = new THREE.WebGLRenderTarget(KAMERA_BILD.b, KAMERA_BILD.h, { type: THREE.HalfFloatType, samples: 4 });
      textur = rt.texture;
    }
    const vorher = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, cam);
    } finally {
      renderer.setRenderTarget(vorher);
    }
    return true;
  }
  return {
    /** Das aktuelle Bild (null vor dem ersten Kamerabild; kann wechseln, wenn sich die Größe des Spielbilds ändert). */
    get textur() {
      return textur;
    },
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
     * Das Kamerabild zeichnen — VOR dem Hauptbild (die Ecke malt es danach wieder über). aus: was dabei unsichtbar
     * sein muss; an: was dabei sichtbar sein soll (die eigene Figur). Beides wird danach wieder so gestellt, wie es
     * war. Schatten werden nicht neu gerechnet (sie stammen vom letzten Hauptbild); die Matrizen der Szene rechnet
     * dieses Zeichnen — das Hauptbild braucht es danach nicht noch einmal. → true, wenn gezeichnet wurde.
     */
    zeichne(scene, aus = [], an = []) {
      const warAus = aus.map((o) => o.visible);
      const warAn = an.map((o) => o.visible);
      for (const o of aus) o.visible = false;
      for (const o of an) o.visible = true;
      const schatten = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      try {
        return ecke ? inEcke(scene) : inZiel(scene);
      } finally {
        renderer.shadowMap.autoUpdate = schatten;
        aus.forEach((o, i) => (o.visible = warAus[i]));
        an.forEach((o, i) => (o.visible = warAn[i]));
      }
    },
    /** Für den Prüfstand: wo die Kamera gerade steht. */
    get kamera() {
      return cam;
    },
    /** Für den Prüfstand: Ecke (Kopie aus dem Spielbild) oder eigenes Bildziel? */
    get weg() {
      return ecke ? "ecke" : "ziel";
    },
    /** Für den Prüfstand: Weg erzwingen — "ziel" zeichnet wie vor Runde 82 (zum Vergleich der Bilder). */
    set weg(w) {
      const e = w !== "ziel";
      if (e === ecke) return;
      ecke = e;
      if (rt) {
        rt.dispose();
        rt = null;
      } else textur?.dispose();
      textur = null;
    },
    dispose() {
      if (rt) rt.dispose();
      else textur?.dispose();
    },
  };
}
