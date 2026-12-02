// scene/huepfburg3d.js — die Hüpfburg im Hof (seit 27.11.2026, bis Runde 46 im Spaßraum; ../huepfburg.js): ein Polster,
// aufgeblasene Wände mit dicken Wülsten oben, vier Türme mit Kuppeln, ein Bogen über der Öffnung, davor eine weiche
// Stufe. Die Wände wiegen
// sich ein wenig (aufgeblasen steht nichts ganz still), das Polster gibt nach, solange jemand darauf hüpft.
// Eigene Gruppe: der Spaßraum verschmilzt seine direkten Teile je Material; hier verschmilzt nur, was stillsteht.
// Keine Lichter (feste Zahl); die Farben leuchten leicht selbst, damit sie im dunklen Raum satt bleiben.
import * as THREE from "three";
import { HUEPFBURG } from "../huepfburg.js";
import { verschmelze } from "./verschmelzen.js";

/** @param {{ g: THREE.Group, F: number }} o → { update(dt, time, belegt), dispose } */
export function baueHuepfburg({ g: raum, F }) {
  const g = new THREE.Group();
  raum.add(g);
  const bewegt = new THREE.Group(); // Wände und Türme wiegen sich: nicht verschmelzen
  g.add(bewegt);
  const weg = [];
  const farbe = (f, glanz = 0.4) => {
    const m = new THREE.MeshStandardMaterial({ color: f, roughness: 0.55, emissive: f, emissiveIntensity: glanz });
    weg.push(m);
    return m;
  };
  const neu = (geo, m, x, y, z, eltern = g) => {
    weg.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    eltern.add(o);
    return o;
  };
  const H = HUEPFBURG;
  const rot = farbe("#e23b3b");
  const gelb = farbe("#ffd23f");
  const blau = farbe("#2f7bff", 0.35);
  const gruen = farbe("#35c46a");
  const w = H.wand;
  const cx = (H.x0 + H.x1) / 2;
  const cz = (H.z0 + H.z1) / 2;
  // Polster: blau, etwas größer als die Innenfläche (die Wände stehen darauf)
  const polster = neu(new THREE.BoxGeometry(H.x1 - H.x0 + 2 * w, H.polster, H.z1 - H.z0 + 2 * w), blau, cx, F + H.polster / 2, cz);
  // Muster auf dem Polster: gelbe Rauten 1 cm darüber
  for (let i = 0; i < 4; i += 1) {
    for (let k = 0; k < 4; k += 1) {
      const r = neu(new THREE.PlaneGeometry(0.5, 0.5), gelb, H.x0 + 0.7 + i * ((H.x1 - H.x0 - 1.4) / 3), F + H.polster + 0.01, H.z0 + 0.8 + k * ((H.z1 - H.z0 - 1.6) / 3));
      r.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
    }
  }
  // Wände: Kasten plus Wulst oben, rot und gelb im Wechsel (Teilstücke an der Öffnung)
  const wandTeile = [
    { x0: H.x0 - w, x1: H.x0, z0: H.z0, z1: H.z1 }, // links
    { x0: H.x0 - w, x1: H.x1 + w, z0: H.z0 - w, z1: H.z0 }, // hinten
    { x0: H.x0 - w, x1: H.x1 + w, z0: H.z1, z1: H.z1 + w }, // vorn
    { x0: H.x1, x1: H.x1 + w, z0: H.z0, z1: H.eingang.z0 },
    { x0: H.x1, x1: H.x1 + w, z0: H.eingang.z1, z1: H.z1 },
  ];
  const waende = [];
  wandTeile.forEach((t, i) => {
    const m = i % 2 ? gelb : rot;
    const b = t.x1 - t.x0;
    const d = t.z1 - t.z0;
    const wand = new THREE.Group();
    wand.position.set((t.x0 + t.x1) / 2, F + H.polster, (t.z0 + t.z1) / 2);
    bewegt.add(wand);
    neu(new THREE.BoxGeometry(b - 0.02, H.hoch, d - 0.02), m, 0, H.hoch / 2, 0, wand);
    const lang = Math.max(b, d);
    const wulst = neu(new THREE.CylinderGeometry(w * 0.62, w * 0.62, lang + 0.1, 16), i % 2 ? rot : gelb, 0, H.hoch + w * 0.2, 0, wand);
    if (b > d) wulst.rotation.z = Math.PI / 2;
    else wulst.rotation.x = Math.PI / 2;
    waende.push({ wand, phase: i * 1.7 });
  });
  // Türme an den Ecken mit Kuppel
  const tuerme = [];
  for (const [x, z, i] of [[H.x0 - w / 2, H.z0 - w / 2, 0], [H.x1 + w / 2, H.z0 - w / 2, 1], [H.x0 - w / 2, H.z1 + w / 2, 2], [H.x1 + w / 2, H.z1 + w / 2, 3]]) {
    const turm = new THREE.Group();
    turm.position.set(x, F + H.polster, z);
    bewegt.add(turm);
    neu(new THREE.CylinderGeometry(0.42, 0.46, 2.0, 18), i % 2 ? gruen : blau, 0, 1.0, 0, turm);
    neu(new THREE.SphereGeometry(0.46, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? rot : gelb, 0, 2.0, 0, turm);
    neu(new THREE.ConeGeometry(0.12, 0.45, 10), gelb, 0, 2.62, 0, turm);
    tuerme.push({ turm, phase: i * 2.3 });
  }
  // Bogen über der Öffnung (rechte Wand) und eine weiche Stufe davor
  const ez = (H.eingang.z0 + H.eingang.z1) / 2;
  const eb = (H.eingang.z1 - H.eingang.z0) / 2;
  const bogen = neu(new THREE.TorusGeometry(eb + 0.05, 0.24, 12, 24, Math.PI), gruen, H.x1 + w / 2, F + H.polster + H.hoch + 0.1, ez, bewegt);
  bogen.rotation.y = Math.PI / 2;
  neu(new THREE.BoxGeometry(0.6, 0.16, eb * 2 + 0.2), rot, H.x1 + w + 0.3, F + 0.08, ez);
  // Leistung: Polster, Muster und Stufe sind fest (je Material eine Form)
  weg.push(...verschmelze(g, (o) => o !== polster));

  return {
    /** Die Gruppe (saal.js blendet sie aus, solange man nicht in den Spaßraum sehen kann). */
    gruppe: g,
    /** Jedes Bild. belegt: wie viele gerade auf dem Polster hüpfen (dann gibt es nach). */
    update(dt, time, belegt = 0) {
      for (const { wand, phase } of waende) wand.scale.set(1, 1 + 0.025 * Math.sin(time * 1.3 + phase), 1);
      for (const { turm, phase } of tuerme) turm.rotation.z = 0.025 * Math.sin(time * 1.1 + phase);
      // das Polster federt im Takt der Hüpfer (im Mittel); leer liegt es ruhig
      const ziel = belegt ? 1 - 0.12 * (0.5 + 0.5 * Math.sin(time * ((2 * Math.PI) / 0.82))) : 1;
      polster.scale.y += (ziel - polster.scale.y) * Math.min(1, dt * 10);
      polster.position.y = F + (H.polster * polster.scale.y) / 2;
    },
    dispose() {
      g.removeFromParent();
      for (const x of weg) x.dispose();
    },
  };
}
