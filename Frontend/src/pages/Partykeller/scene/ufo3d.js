// scene/ufo3d.js — das Ufo (../ufo.js): eine Untertasse aus Metall mit Glaskuppel, ein Kranz bunter Lichter darunter,
// die im Kreis laufen, und der Lichtstrahl, der einen Gast hinaufhebt bzw. auf der Straße absetzt (mit hellem Fleck am
// Boden). Keine Lichter (feste Zahl) — alles Leuchtende leuchtet selbst.
import * as THREE from "three";

/** @param {{ eltern: THREE.Object3D }} o → { gruppe, update(dt, time, lage, boden), dispose } */
export function baueUfo({ eltern }) {
  const g = new THREE.Group();
  g.visible = false;
  eltern.add(g);
  const weg = [];
  const metall = new THREE.MeshStandardMaterial({ color: "#aeb4c2", metalness: 0.85, roughness: 0.25, emissive: "#3a3f4c", emissiveIntensity: 0.6 });
  const glas = new THREE.MeshBasicMaterial({ color: "#7ff6e0", transparent: true, opacity: 0.5, toneMapped: false });
  const lichtM = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
  weg.push(metall, glas, lichtM);
  const koerper = new THREE.Group();
  g.add(koerper);
  // Untertasse: Profil von der Mitte nach außen und zurück (Lathe)
  const profil = [[0, -0.5], [1.6, -0.42], [3.4, -0.12], [3.6, 0], [3.3, 0.2], [1.9, 0.42], [1.4, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
  const tasse = new THREE.Mesh(new THREE.LatheGeometry(profil, 48), metall);
  const kuppel = new THREE.Mesh(new THREE.SphereGeometry(1.45, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glas);
  kuppel.position.y = 0.48;
  const unten = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32), new THREE.MeshBasicMaterial({ color: "#9ffff0", toneMapped: false }));
  unten.rotation.x = Math.PI / 2;
  unten.position.y = -0.51;
  weg.push(tasse.geometry, kuppel.geometry, unten.geometry, unten.material);
  koerper.add(tasse, kuppel, unten);
  // Lichterkranz
  const N = 16;
  const lichtGeo = new THREE.SphereGeometry(0.16, 10, 8);
  weg.push(lichtGeo);
  const lichter = new THREE.InstancedMesh(lichtGeo, lichtM, N);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i += 1) {
    const w = (i / N) * Math.PI * 2;
    lichter.setMatrixAt(i, m4.makeTranslation(Math.sin(w) * 3.1, -0.16, Math.cos(w) * 3.1));
    lichter.setColorAt(i, new THREE.Color("#ffffff"));
  }
  koerper.add(lichter);
  // Strahl: offener Kegel, oben schmal, unten breit; Verlauf in der Textur (oben hell, unten weich)
  const verlaufC = document.createElement("canvas");
  verlaufC.width = 8;
  verlaufC.height = 128;
  {
    const x = verlaufC.getContext("2d");
    const v = x.createLinearGradient(0, 0, 0, 128);
    v.addColorStop(0, "rgba(160,255,235,0.85)");
    v.addColorStop(1, "rgba(160,255,235,0.12)");
    x.fillStyle = v;
    x.fillRect(0, 0, 8, 128);
  }
  const verlauf = new THREE.CanvasTexture(verlaufC);
  // (nur von außen: wer im Strahl hängt, hat die Kamera darin — von innen gezeichnet war sein ganzes Bild milchig)
  const strahlM = new THREE.MeshBasicMaterial({ map: verlauf, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide, toneMapped: false });
  const strahl = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.6, 1, 32, 1, true).translate(0, -0.5, 0), strahlM);
  const fleckM = new THREE.MeshBasicMaterial({ color: "#a0ffeb", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const fleck = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), fleckM);
  fleck.rotation.x = -Math.PI / 2;
  weg.push(verlauf, strahlM, strahl.geometry, fleckM, fleck.geometry);
  g.add(strahl);
  eltern.add(fleck);
  fleck.visible = false;
  const c = new THREE.Color();
  return {
    gruppe: g,
    /** Jedes Bild. lage: ../ufo.js ufoLage; boden: Höhe des Bodens unter dem Ufo (für Länge des Strahls und Fleck). */
    update(dt, time, lage, boden = 0) {
      g.visible = !!lage && lage.sichtbar;
      fleck.visible = g.visible && lage.strahl > 0.02;
      if (!g.visible) return;
      g.position.set(lage.x, lage.y, lage.z);
      koerper.rotation.y = lage.dreh;
      koerper.rotation.z = 0.05 * Math.sin(time * 1.3);
      for (let i = 0; i < N; i += 1) lichter.setColorAt(i, c.setHSL((i / N + time * 0.4) % 1, 1, Math.floor(time * 8 + i) % 4 === 0 ? 0.75 : 0.45));
      lichter.instanceColor.needsUpdate = true;
      const lang = Math.max(0.5, lage.y - 0.5 - boden);
      strahl.visible = lage.strahl > 0.02;
      strahl.scale.set(1, lang, 1);
      strahl.position.y = -0.5;
      strahlM.opacity = lage.strahl;
      fleck.position.set(lage.x, boden + 0.03, lage.z);
      fleckM.opacity = 0.5 * lage.strahl;
    },
    dispose() {
      g.removeFromParent();
      fleck.removeFromParent();
      for (const x of weg) x.dispose();
    },
  };
}
