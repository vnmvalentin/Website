// scene/flieger.js — Event „Flieger“ (seit 27.11.2026, Idee des Nutzers: „Flugzeuge, die knapp rüberfliegen mit
// Nebelschweif“): Drei Düsenjäger ziehen in Formation knapp über die Dachterrasse und lassen farbige Rauchfahnen
// stehen, die langsam verwehen. Zu sehen vom Dach, von der Straße, vom Hof und aus dem Saal, solange das Dach offen ist.
//
// Ausgelöst vom Server (pk:partyfx { art: "flieger", seite }) — bei allen gleichzeitig; den Ablauf rechnet jeder
// Browser selbst. Alles in einer Gruppe, die nur während des Überflugs sichtbar ist: drei kleine Netze und je Jet eine
// Punktwolke (ein Zeichenaufruf je Fahne). Keine Lampen.
import * as THREE from "three";

const HOEHE = 21; // Flughöhe: die Terrasse liegt auf 9,8 m — gut elf Meter über den Köpfen (bei 17,5 füllte ein Jet das halbe Bild)
const BAHN_Z = 9; // quer über die Mitte der Terrasse
const WEG = 230; // so weit links und rechts des Hauses beginnt und endet der Überflug
const DAUER_S = 6.5;
const FAHNE_S = 5; // so lange steht ein Stück Rauch
const FARBEN = ["#ffffff", "#ff3f9e", "#19d3c5"];
// Formation: der Erste vorn in der Mitte, die beiden anderen versetzt dahinter (längs, quer, höher)
const PLATZ = [[0, 0, 0], [-9, 5, 1.2], [-9, -5, 1.2]];

/** Weicher runder Fleck für die Rauchpunkte. */
function fleck() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.45, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/**
 * @param {THREE.Scene} scene
 * @param {{ low?: boolean }} opts
 * @returns {{ start: (seite?: number) => void, update: (dt: number) => void, laeuft: () => boolean, dispose: () => void }}
 */
export function baueFlieger(scene, { low = false } = {}) {
  const gruppe = new THREE.Group();
  gruppe.visible = false;
  scene.add(gruppe);
  const geos = [];
  const mats = [];
  const rumpfM = new THREE.MeshBasicMaterial({ color: "#c9ced8", toneMapped: false });
  const dunkelM = new THREE.MeshBasicMaterial({ color: "#5b6170", toneMapped: false });
  mats.push(rumpfM, dunkelM);
  const tex = fleck();
  const PUNKTE = low ? 90 : 180; // je Fahne

  // Ein Jet, Nase nach +x: Rumpf, Spitze, Flügel, Leitwerk, zwei Positionslichter
  const rumpfG = new THREE.CylinderGeometry(0.55, 0.4, 7, 8).rotateZ(-Math.PI / 2);
  const naseG = new THREE.ConeGeometry(0.55, 2.2, 8).rotateZ(-Math.PI / 2);
  const fluegelG = new THREE.BoxGeometry(2.6, 0.12, 8.4);
  const hoeheG = new THREE.BoxGeometry(1.4, 0.1, 3.4);
  const seiteG = new THREE.BoxGeometry(1.6, 1.7, 0.12);
  const lichtG = new THREE.SphereGeometry(0.16, 6, 4);
  geos.push(rumpfG, naseG, fluegelG, hoeheG, seiteG, lichtG);
  const rotM = new THREE.MeshBasicMaterial({ color: "#ff3b3b", toneMapped: false });
  const gruenM = new THREE.MeshBasicMaterial({ color: "#3dff6e", toneMapped: false });
  mats.push(rotM, gruenM);

  const jets = PLATZ.map(([laengs, quer, mehr], i) => {
    const g = new THREE.Group();
    const teil = (geo, m, x, y, z) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
      o.frustumCulled = false;
      g.add(o);
    };
    teil(rumpfG, rumpfM, 0, 0, 0);
    teil(naseG, dunkelM, 4.6, 0, 0);
    teil(fluegelG, rumpfM, -0.4, -0.1, 0);
    teil(hoeheG, rumpfM, -3.1, 0.05, 0);
    teil(seiteG, dunkelM, -3.0, 0.9, 0);
    teil(lichtG, rotM, -0.4, -0.1, 4.2);
    teil(lichtG, gruenM, -0.4, -0.1, -4.2);
    gruppe.add(g);
    // Rauchfahne: Punkte, die am Heck entstehen, stehen bleiben, etwas steigen und ausbleichen (Farbe → Schwarz bei
    // additivem Mischen heißt: unsichtbar)
    const pos = new Float32Array(PUNKTE * 3);
    const farbe = new Float32Array(PUNKTE * 3);
    const alter = new Float32Array(PUNKTE).fill(FAHNE_S);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(farbe, 3));
    const m = new THREE.PointsMaterial({ size: 5.5, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false });
    const wolke = new THREE.Points(geo, m);
    wolke.frustumCulled = false;
    gruppe.add(wolke);
    geos.push(geo);
    mats.push(m);
    return { g, laengs, quer, mehr, pos, farbe, alter, geo, grund: new THREE.Color(FARBEN[i % FARBEN.length]), naechster: 0, rest: 0 };
  });

  let seit = -1; // Sekunden seit dem Start; −1 = es fliegt nichts
  let richtung = 1;

  return {
    /** Überflug starten. seite: +1 = von links nach rechts (−x → +x), −1 = umgekehrt. */
    start(seite = 1) {
      richtung = seite < 0 ? -1 : 1;
      seit = 0;
      gruppe.visible = true;
      for (const j of jets) {
        j.alter.fill(FAHNE_S);
        j.farbe.fill(0);
        j.rest = 0;
      }
    },
    laeuft: () => seit >= 0,
    update(dt) {
      if (seit < 0) return;
      seit += dt;
      const fliegt = seit < DAUER_S;
      const anteil = Math.min(1, seit / DAUER_S);
      for (const j of jets) {
        // Bahn: gerade über das Haus, dabei ein flacher Bogen nach unten zur Mitte hin (über der Terrasse am tiefsten)
        const x = richtung * (-WEG + anteil * WEG * 2 + j.laengs);
        const tief = 1 - Math.min(1, Math.abs(x) / 90) ** 2;
        const y = HOEHE + 14 * (1 - tief) + j.mehr;
        const z = BAHN_Z + j.quer;
        j.g.visible = fliegt;
        j.g.position.set(x, y, z);
        j.g.rotation.set(0, richtung > 0 ? 0 : Math.PI, 0);
        // neue Rauchpunkte am Heck: so viele, dass die Fahne über die ganze Strecke geschlossen bleibt
        if (fliegt) {
          j.rest += dt * (PUNKTE / FAHNE_S);
          while (j.rest >= 1) {
            j.rest -= 1;
            const i = j.naechster;
            j.naechster = (j.naechster + 1) % PUNKTE;
            j.pos[i * 3] = x - richtung * (3.6 + Math.random() * 2.5);
            j.pos[i * 3 + 1] = y + (Math.random() - 0.5) * 0.5;
            j.pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.5;
            j.alter[i] = 0;
          }
        }
        for (let i = 0; i < PUNKTE; i += 1) {
          if (j.alter[i] >= FAHNE_S) continue;
          j.alter[i] += dt;
          const a = Math.max(0, 1 - j.alter[i] / FAHNE_S);
          j.pos[i * 3 + 1] += dt * 0.5; // der Rauch steigt langsam
          const hell = a * a * 0.8;
          j.farbe[i * 3] = j.grund.r * hell;
          j.farbe[i * 3 + 1] = j.grund.g * hell;
          j.farbe[i * 3 + 2] = j.grund.b * hell;
        }
        j.geo.attributes.position.needsUpdate = true;
        j.geo.attributes.color.needsUpdate = true;
      }
      // vorbei, sobald der letzte Rauch verweht ist
      if (seit > DAUER_S + FAHNE_S) {
        seit = -1;
        gruppe.visible = false;
      }
    },
    dispose() {
      scene.remove(gruppe);
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      tex.dispose();
    },
  };
}
