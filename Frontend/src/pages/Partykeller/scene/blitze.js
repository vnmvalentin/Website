// scene/blitze.js — Blitze: gezackte Lichtbahnen zwischen zwei Punkten, alle in einem Zeichenaufruf.
//
// Jeder Blitz ist eine Kette aus dünnen Stäben (Instanzen), die von A nach B führt und unterwegs seitlich ausschlägt —
// in der Mitte am weitesten, an den Enden gar nicht, damit er genau dort ankommt, wo er soll. Ein Blitz lebt nur
// Zehntelsekunden; solange er lebt, zuckt er (die Bahn wird ein paarmal neu gewürfelt) und verblasst dann.
// Gebraucht von der Halle unter dem Keller (unterwelt.js: zwischen Ringen, Kern und Tanzfläche) und vom Lichtgewitter
// im Saal (saalSzene.js). Additiv gemischt: Schwarz ist unsichtbar — ausgeblendet wird über die Farbe je Stab.
import * as THREE from "three";

/**
 * @param {THREE.Object3D} eltern
 * @param {{ zahl?: number, glieder?: number, dick?: number }} o zahl: Blitze zugleich, glieder: Stäbe je Blitz, dick: Radius in Metern
 * @returns {{ schlag: Function, update: Function, dispose: Function, mesh: THREE.InstancedMesh, lebend: () => number }}
 */
export function baueBlitze(eltern, { zahl = 8, glieder = 12, dick = 0.12 } = {}) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true).translate(0, 0.5, 0);
  const mat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.InstancedMesh(geo, mat, zahl * glieder);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const schwarz = new THREE.Color("#000000");
  for (let i = 0; i < zahl * glieder; i += 1) mesh.setColorAt(i, schwarz);
  eltern.add(mesh);

  // je Blitz: von, nach, Farbe, Rest der Lebenszeit, ganze Lebenszeit, Ausschlag, wann zuletzt gezuckt, Dicke
  const liste = Array.from({ length: zahl }, () => ({ von: new THREE.Vector3(), nach: new THREE.Vector3(), farbe: new THREE.Color(), rest: 0, leben: 1, zack: 1, zuckAb: 0, dick, dickEnde: dick }));
  let naechster = 0;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const richtung = new THREE.Vector3();
  const quer1 = new THREE.Vector3();
  const quer2 = new THREE.Vector3();
  const hoch = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const m = new THREE.Matrix4();
  const c = new THREE.Color();

  /** Die Bahn eines Blitzes neu würfeln und seine Stäbe legen. */
  function lege(nr) {
    const bl = liste[nr];
    richtung.copy(bl.nach).sub(bl.von);
    const lang = richtung.length();
    richtung.multiplyScalar(1 / Math.max(0.001, lang));
    quer1.crossVectors(richtung, Math.abs(richtung.y) > 0.9 ? s.set(1, 0, 0) : hoch).normalize();
    quer2.crossVectors(richtung, quer1);
    a.copy(bl.von);
    for (let k = 1; k <= glieder; k += 1) {
      const p = k / glieder;
      b.copy(bl.von).addScaledVector(richtung, lang * p);
      if (k < glieder) {
        const weit = Math.sin(p * Math.PI) * bl.zack * lang;
        b.addScaledVector(quer1, (Math.random() - 0.5) * 2 * weit).addScaledVector(quer2, (Math.random() - 0.5) * 2 * weit);
      }
      s.copy(b).sub(a);
      const stueck = s.length();
      q.setFromUnitVectors(hoch, s.multiplyScalar(1 / Math.max(0.001, stueck)));
      // die Dicke läuft vom Anfang zum Ende über (ein Blitz quer durch die Halle: fern dick, vor der Kamera dünn)
      const d = bl.dick + (bl.dickEnde - bl.dick) * p;
      mesh.setMatrixAt(nr * glieder + k - 1, m.compose(a, q, s.set(d, stueck, d)));
      a.copy(b);
    }
  }

  return {
    mesh,
    /**
     * Ein Blitz von `von` nach `nach` (Weltpunkte bzw. Punkte im Elternteil). leben: Sekunden; zack: seitlicher
     * Ausschlag als Anteil der Länge; dick: Radius der Stäbe am Anfang (ohne Angabe der des Bauteils), dickEnde: am
     * Ende (ohne Angabe gleich dick).
     */
    schlag(von, nach, farbe = "#cfe4ff", leben = 0.14, zack = 0.06, dickJetzt = dick, dickEnde = dickJetzt) {
      const bl = liste[naechster];
      const nr = naechster;
      naechster = (naechster + 1) % zahl;
      bl.von.copy(von);
      bl.nach.copy(nach);
      bl.farbe.set(farbe);
      bl.rest = bl.leben = leben;
      bl.zack = zack;
      bl.dick = dickJetzt;
      bl.dickEnde = dickEnde;
      bl.zuckAb = 0;
      lege(nr);
      mesh.instanceMatrix.needsUpdate = true;
    },
    /** Jedes Bild: zucken lassen, verblassen. */
    update(dt) {
      let lebend = 0;
      let neu = false;
      liste.forEach((bl, nr) => {
        if (bl.rest <= 0) return;
        bl.rest -= dt;
        bl.zuckAb -= dt;
        if (bl.rest > 0 && bl.zuckAb <= 0) {
          bl.zuckAb = 0.045;
          lege(nr);
          neu = true;
        }
        const hell = bl.rest > 0 ? Math.min(1, (bl.rest / bl.leben) * 1.6) * (0.6 + Math.random() * 0.4) : 0;
        c.copy(bl.farbe).multiplyScalar(hell);
        for (let k = 0; k < glieder; k += 1) mesh.setColorAt(nr * glieder + k, c);
        mesh.instanceColor.needsUpdate = true;
        if (bl.rest > 0) lebend += 1;
      });
      if (neu) mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = lebend > 0;
      return lebend;
    },
    lebend: () => liste.filter((bl) => bl.rest > 0).length,
    dispose() {
      mesh.removeFromParent();
      geo.dispose();
      mat.dispose();
    },
  };
}
