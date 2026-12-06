// scene/huepfburg3d.js — die Hüpfburg im Hof (seit 27.11.2026, bis Runde 46 im Spaßraum; ../huepfburg.js): ein Polster,
// aufgeblasene Wände mit dicken Wülsten oben, vier Türme mit Kuppeln, ein Bogen über der Öffnung, davor eine weiche
// Stufe. Die Wände wiegen
// sich ein wenig (aufgeblasen steht nichts ganz still). Seit Runde 71 (Nutzer: „wirklich bouncy“) ist die Oberfläche des
// Polsters ein feines Netz, das unter jedem nachgibt, der gerade einsinkt (so tief wie seine Füße), und bei jeder
// Landung Wellen schlägt; harte Landungen bringen die Wände in der Nähe und die Türme ins Schwanken. Vorher federte
// der ganze Kasten gleichmäßig im Mittel aller Hüpfer.
// Eigene Gruppe: der Spaßraum verschmilzt seine direkten Teile je Material; hier verschmilzt nur, was stillsteht.
// Keine Lichter (feste Zahl); die Farben leuchten leicht selbst, damit sie im dunklen Raum satt bleiben.
import * as THREE from "three";
import { HUEPFBURG } from "../huepfburg.js";
import { verschmelze } from "./verschmelzen.js";

/** Dellen und Wellen: Breite einer Delle (m), Wellen: Tempo (m/s), Wellenlänge (m), Breite des Rings (m), Abklingen (s),
 * Höhe bei voller Stärke (m), höchstens so viele zugleich; rand: so weit vor den Wänden läuft alles weich aus (m). */
const DELLE = { sigma: 0.55, wTempo: 3.2, wLang: 1.1, wBreit: 0.6, wAb: 0.6, wHoch: 0.1, wMax: 10, rand: 0.4, raster: 0.17 };

/** Muster des Polsters: blaue Schläuche (dunklere Nähte längs x) und gelbe Rauten wie vorher, als Bild auf der Fläche. */
function polsterBild(breit, tief) {
  const px = 128; // Bildpunkte je Meter
  const c = document.createElement("canvas");
  c.width = Math.round(breit * px);
  c.height = Math.round(tief * px);
  const x = c.getContext("2d");
  x.fillStyle = "#2f7bff";
  x.fillRect(0, 0, c.width, c.height);
  // Nähte zwischen den Luftschläuchen, dazwischen ein heller Schimmer (die Schläuche wölben sich)
  const schlauch = 0.55 * px;
  for (let y = 0; y < c.height + schlauch; y += schlauch) {
    const v = x.createLinearGradient(0, y, 0, y + schlauch);
    v.addColorStop(0, "rgba(10,30,90,0.55)");
    v.addColorStop(0.12, "rgba(10,30,90,0)");
    v.addColorStop(0.5, "rgba(170,210,255,0.16)");
    v.addColorStop(0.88, "rgba(10,30,90,0)");
    v.addColorStop(1, "rgba(10,30,90,0.55)");
    x.fillStyle = v;
    x.fillRect(0, y, c.width, schlauch);
  }
  return { c, px };
}

/** @param {{ g: THREE.Group, F: number }} o → { update(dt, time, kontakte), landung(x, z, staerke, time), dispose } */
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
  // Polster: etwas größer als die Innenfläche (die Wände stehen darauf). Die Seiten als Kasten ohne Deckel und Boden —
  // oben liegt das Netz, das nachgibt (zwei Flächen in derselben Ebene flimmern)
  const PB = H.x1 - H.x0 + 2 * w;
  const PT = H.z1 - H.z0 + 2 * w;
  const seiten = new THREE.BoxGeometry(PB, H.polster, PT);
  {
    const idx = seiten.index.array;
    const bleibt = [];
    for (const gr of seiten.groups) if (gr.materialIndex !== 2 && gr.materialIndex !== 3) for (let i = gr.start; i < gr.start + gr.count; i += 1) bleibt.push(idx[i]);
    seiten.setIndex(bleibt);
    seiten.clearGroups();
  }
  neu(seiten, blau, cx, F + H.polster / 2, cz);
  // Oberfläche: Netz mit Bild (Schläuche + Rauten wie vorher an denselben Stellen)
  const { c: bild, px } = polsterBild(PB, PT);
  {
    const x = bild.getContext("2d");
    x.fillStyle = "#ffd23f";
    for (let i = 0; i < 4; i += 1) {
      for (let k = 0; k < 4; k += 1) {
        const mx = (H.x0 + 0.7 + i * ((H.x1 - H.x0 - 1.4) / 3) - (cx - PB / 2)) * px;
        const mz = (H.z0 + 0.8 + k * ((H.z1 - H.z0 - 1.6) / 3) - (cz - PT / 2)) * px;
        const r = 0.355 * px; // halbe Diagonale einer Raute von 0,5 m
        x.beginPath();
        x.moveTo(mx, mz - r);
        x.lineTo(mx + r, mz);
        x.lineTo(mx, mz + r);
        x.lineTo(mx - r, mz);
        x.closePath();
        x.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(bild);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  weg.push(tex);
  const obenMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.25 }); // (weniger Eigenleuchten als die Wände: sonst zeigt das Licht die Dellen nicht)
  weg.push(obenMat);
  const NX = Math.round(PB / DELLE.raster);
  const NZ = Math.round(PT / DELLE.raster);
  const obenGeo = new THREE.PlaneGeometry(PB, PT, NX, NZ);
  obenGeo.rotateX(-Math.PI / 2); // (liegt jetzt in x/z; Bildoberkante bei −z)
  const oben = neu(obenGeo, obenMat, cx, F + H.polster, cz);
  const lage = obenGeo.attributes.position;
  // je Punkt: wie weit er nachgeben darf (unter den Wänden gar nicht, davor weich auslaufend)
  const frei = new Float32Array(lage.count);
  for (let i = 0; i < lage.count; i += 1) {
    const x = cx + lage.getX(i);
    const z = cz + lage.getZ(i);
    const d = Math.min(x - H.x0, H.x1 - x, z - H.z0, H.z1 - z);
    const u = Math.min(1, Math.max(0, d / DELLE.rand));
    frei[i] = u * u * (3 - 2 * u);
  }
  const wellen = []; // { x, z, ab, a }
  let flach = true;
  /** Oberfläche neu formen: Dellen (kontakte) und Wellen zur Zeit time. */
  const formen = (kontakte, time) => {
    for (let k = wellen.length - 1; k >= 0; k -= 1) if (time - wellen[k].ab > 4 * DELLE.wAb + 0.3) wellen.splice(k, 1);
    if (!kontakte.length && !wellen.length) {
      if (flach) return;
      for (let i = 0; i < lage.count; i += 1) lage.setY(i, 0);
      flach = true;
    } else {
      flach = false;
      const s2 = 2 * DELLE.sigma * DELLE.sigma;
      const weit2 = 9 * DELLE.sigma * DELLE.sigma;
      const kw = (Math.PI * 2) / DELLE.wLang;
      for (let i = 0; i < lage.count; i += 1) {
        if (frei[i] <= 0) continue;
        const x = cx + lage.getX(i);
        const z = cz + lage.getZ(i);
        let y = 0;
        for (const c of kontakte) {
          const r2 = (x - c.x) ** 2 + (z - c.z) ** 2;
          if (r2 < weit2) y -= c.tief * Math.exp(-r2 / s2);
        }
        for (const wl of wellen) {
          const seit = time - wl.ab;
          const vorn = Math.hypot(x - wl.x, z - wl.z) - seit * DELLE.wTempo;
          if (Math.abs(vorn) > 2.2 * DELLE.wBreit) continue;
          y += wl.a * Math.exp(-seit / DELLE.wAb) * Math.cos(kw * vorn) * Math.exp(-((vorn / DELLE.wBreit) ** 2));
        }
        lage.setY(i, y * frei[i]);
      }
    }
    lage.needsUpdate = true;
    obenGeo.computeVertexNormals();
  };
  // Stöße an den Wänden und Türmen (klingen ab)
  let stossTuerme = 0;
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
    waende.push({ wand, phase: i * 1.7, t, quer: b > d ? "x" : "z", stoss: 0 });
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
  // Leistung: Polsterseiten und Stufe sind fest (je Material eine Form); die Oberfläche bewegt sich
  weg.push(...verschmelze(g, (o) => o !== oben));

  return {
    /** Die Gruppe (saal.js blendet sie aus, solange man nicht in den Spaßraum sehen kann). */
    gruppe: g,
    /**
     * Jedes Bild. kontakte: [{ x, z, tief }] — wer gerade einsinkt, und wie tief (m unter der Oberfläche).
     * Wände: wiegen sich immer ein wenig; nach einem Stoß schwanken sie nach außen und zurück, die Türme mit.
     */
    update(dt, time, kontakte = []) {
      const ab = Math.exp(-dt * 3.2);
      for (const wd of waende) {
        wd.stoss *= ab;
        const kipp = wd.stoss * 0.09 * Math.sin(time * 10.5 + wd.phase);
        wd.wand.scale.set(1, 1 + 0.025 * Math.sin(time * 1.3 + wd.phase) - wd.stoss * 0.05, 1);
        if (wd.quer === "x") wd.wand.rotation.x = kipp;
        else wd.wand.rotation.z = kipp;
      }
      stossTuerme *= ab;
      for (const { turm, phase } of tuerme) turm.rotation.z = 0.025 * Math.sin(time * 1.1 + phase) + stossTuerme * 0.07 * Math.sin(time * 8.3 + phase);
      if (g.visible || !flach) formen(kontakte, time);
    },
    /** Jemand landet bei (x, z), staerke 0 … 1 (aus welcher Höhe): Welle im Polster, die nahen Wände schwanken. */
    landung(x, z, staerke, time) {
      wellen.push({ x, z, ab: time, a: DELLE.wHoch * (0.35 + 0.65 * staerke) });
      if (wellen.length > DELLE.wMax) wellen.shift();
      for (const wd of waende) {
        const T = wd.t;
        const d = Math.hypot(Math.max(T.x0 - x, 0, x - T.x1), Math.max(T.z0 - z, 0, z - T.z1));
        wd.stoss = Math.min(1.2, wd.stoss + staerke * Math.max(0, 1 - d / 2.4));
      }
      stossTuerme = Math.min(1.2, stossTuerme + staerke * 0.5);
    },
    dispose() {
      g.removeFromParent();
      for (const x of weg) x.dispose();
    },
  };
}
