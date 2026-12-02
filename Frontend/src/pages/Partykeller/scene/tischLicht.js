// scene/tischLicht.js — kleine Tischlampen: Messingfuß, leuchtende Kugel, ein warmer Lichtfleck auf der Platte und (bei
// niedrigen Tischen) ein schwacher Schein auf dem Boden ringsum.
//
// Nutzer 27.11.2026: „den Tischen kleine eigene Lichter geben — wenn UV an ist, sieht man dort fast nichts mehr“. Echte
// Lampen gibt es dafür nicht (ihre Zahl bestimmt den Shader jedes Materials): Kugel, Fleck und Schein leuchten selbst
// und sind vom Tonwert ausgenommen. Das Schwarzlicht nimmt die Belichtung der ganzen Szene herunter — Selbstleuchtendes
// ohne Tonwert bleibt dabei hell, so bleiben die Tische auch unter UV zu sehen.
import * as THREE from "three";

/** Weicher runder Fleck (Mitte hell, Rand durchsichtig). */
function fleckTextur() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  v.addColorStop(0, "rgba(255,255,255,1)");
  v.addColorStop(0.45, "rgba(255,255,255,0.55)");
  v.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = v;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * @param {THREE.Object3D} eltern
 * @param {{ x: number, y: number, z: number, r: number, lx?: number, lz?: number, boden?: number }[]} orte
 *   je Tisch: Mitte und Oberkante der Platte (y), Radius; lx/lz: wo die Lampe auf der Platte steht (Vorgabe: Mitte);
 *   boden: Höhe des Bodens darunter — dann leuchtet auch ein Schein um den Tisch
 * @param {{ farbe?: string }} o
 * @returns {{ dispose: Function }}
 */
export function baueTischLichter(eltern, orte, { farbe = "#ffc27a" } = {}) {
  const tex = fleckTextur();
  const fussM = new THREE.MeshStandardMaterial({ color: "#b8893a", metalness: 0.8, roughness: 0.3 });
  const kugelM = new THREE.MeshBasicMaterial({ color: new THREE.Color(farbe).multiplyScalar(1.6), toneMapped: false });
  const fleckM = new THREE.MeshBasicMaterial({ map: tex, color: farbe, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const scheinM = new THREE.MeshBasicMaterial({ map: tex, color: farbe, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const hofM = new THREE.SpriteMaterial({ map: tex, color: farbe, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const fussGeo = new THREE.CylinderGeometry(0.05, 0.065, 0.03, 14);
  const stielGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.17, 6);
  const kugelGeo = new THREE.SphereGeometry(0.075, 16, 12);
  const kreisGeo = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
  for (const o of orte) {
    const lx = o.lx ?? o.x;
    const lz = o.lz ?? o.z;
    const fuss = new THREE.Mesh(fussGeo, fussM);
    fuss.position.set(lx, o.y + 0.015, lz);
    const stiel = new THREE.Mesh(stielGeo, fussM);
    stiel.position.set(lx, o.y + 0.115, lz);
    const kugel = new THREE.Mesh(kugelGeo, kugelM);
    kugel.position.set(lx, o.y + 0.27, lz);
    // Lichtfleck 4 mm über der Platte (nie in ihrer Ebene), mittig unter der Lampe, so groß wie die Platte
    const fleck = new THREE.Mesh(kreisGeo, fleckM);
    fleck.position.set(lx, o.y + 0.004, lz);
    fleck.scale.setScalar(o.r * 1.05);
    fleck.renderOrder = 2;
    const hof = new THREE.Sprite(hofM);
    hof.position.copy(kugel.position);
    hof.scale.setScalar(0.62);
    for (const m of [fuss, stiel]) {
      m.castShadow = true;
      m.receiveShadow = false;
    }
    eltern.add(fuss, stiel, kugel, fleck, hof);
    if (o.boden !== undefined) {
      const schein = new THREE.Mesh(kreisGeo, scheinM);
      schein.position.set(o.x, o.boden + 0.012, o.z);
      schein.scale.setScalar(o.r * 2.6);
      schein.renderOrder = 1;
      eltern.add(schein);
    }
  }
  return {
    dispose() {
      for (const x of [tex, fussM, kugelM, fleckM, scheinM, hofM, fussGeo, stielGeo, kugelGeo, kreisGeo]) x.dispose();
    },
  };
}

/**
 * Hängelampen unter einer Decke (seit 27.11.2026 über den Sitzecken unter der VIP-Empore — Nutzer: „eher oben an die
 * Decke des Balkons statt auf den Tisch, sodass der komplette Bereich mit den Sofas beleuchtet wird“): Kabel, Schirm
 * aus Messing, leuchtende Birne, ein schwacher Lichtkegel nach unten — und je Lampe ein echtes, warmes Licht, das Tisch,
 * Sofas und Boden ringsum erhellt. Dieses Licht trägt `uvBleibt`: Beim Schwarzlicht dimmt es nicht mit, es wird sogar
 * etwas stärker (das Schwarzlicht nimmt die Belichtung der ganzen Szene herunter) — so bleiben die Ecken zu sehen.
 *
 * @param {THREE.Object3D} eltern
 * @param {{ x: number, z: number }[]} orte
 * @param {{ decke: number, haengt?: number, licht?: boolean, farbe?: string }} o
 *   decke: Unterkante der Decke; haengt: so tief hängt der Schirm darunter; licht: echte Lampen dazu (im Sparmodus aus)
 * @returns {{ lichter: { licht: THREE.PointLight, basis: number, uvBleibt: true }[], dispose: Function }}
 */
export function baueHaengeLampen(eltern, orte, { decke, haengt = 0.7, licht = true, farbe = "#ffc27a" } = {}) {
  const kabelM = new THREE.MeshStandardMaterial({ color: "#121216", roughness: 0.6 });
  const schirmM = new THREE.MeshStandardMaterial({ color: "#b8893a", metalness: 0.75, roughness: 0.32, side: THREE.DoubleSide });
  const birneM = new THREE.MeshBasicMaterial({ color: new THREE.Color(farbe).multiplyScalar(1.8), toneMapped: false });
  const kegelM = new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const kabelGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 5);
  // Schirm: offene Glocke, unten weit
  const schirmGeo = new THREE.CylinderGeometry(0.07, 0.3, 0.26, 20, 1, true);
  const birneGeo = new THREE.SphereGeometry(0.075, 14, 10);
  const lichter = [];
  const kegelGeos = [];
  for (const o of orte) {
    const y = decke - haengt;
    const kabel = new THREE.Mesh(kabelGeo, kabelM);
    kabel.position.set(o.x, (decke + y + 0.13) / 2, o.z);
    kabel.scale.y = Math.max(0.01, decke - y - 0.13);
    const schirm = new THREE.Mesh(schirmGeo, schirmM);
    schirm.position.set(o.x, y, o.z);
    const birne = new THREE.Mesh(birneGeo, birneM);
    birne.position.set(o.x, y - 0.06, o.z);
    // Lichtkegel bis knapp über den Boden (ein Zeichenaufruf, kein Licht)
    const lang = y - 0.15;
    const kegelGeo = new THREE.CylinderGeometry(0.28, 1.7, lang, 24, 1, true);
    kegelGeos.push(kegelGeo);
    const kegel = new THREE.Mesh(kegelGeo, kegelM);
    kegel.position.set(o.x, y - 0.1 - lang / 2, o.z);
    kegel.renderOrder = 3;
    for (const m of [kabel, schirm, birne, kegel]) {
      m.castShadow = false;
      m.receiveShadow = false;
    }
    eltern.add(kabel, schirm, birne, kegel);
    if (licht) {
      const l = new THREE.PointLight(farbe, 9, 6.5, 1.4);
      l.position.set(o.x, y - 0.2, o.z);
      eltern.add(l);
      lichter.push({ licht: l, basis: l.intensity, uvBleibt: true });
    }
  }
  return {
    lichter,
    dispose() {
      for (const x of [kabelM, schirmM, birneM, kegelM, kabelGeo, schirmGeo, birneGeo, ...kegelGeos]) x.dispose();
    },
  };
}
