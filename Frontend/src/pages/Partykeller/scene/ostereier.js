// scene/ostereier.js — was man bei den Geheimnissen SIEHT (seit 27.11.2026, Auswahl des Nutzers):
//   glitzer(ort)    Spiegelregen: jemand hat die Discokugel mit der Konfetti-Kanone getroffen — Splitter rieseln herab
//   kaugummi(id)    eine Kaugummiblase vor dem Gesicht: wächst gut zwei Sekunden und platzt
//   glanz(id, sek)  Hausdrink getrunken: Funken in allen Farben kreisen eine Weile um die Figur
// Ausgelöst vom Server (pk:partyfx), damit alle dasselbe sehen. Je Effekt ein Zeichenaufruf (Punkte) bzw. ein kleines
// Netz je Blase; sichtbar nur, solange etwas läuft. Keine Lampen.
import * as THREE from "three";

const GLITZER_S = 6;
const KAUGUMMI_S = 2.6;
const GLANZ_JE = 24; // Funken je leuchtender Figur (bei 14 ging das Leuchten im Saallicht unter)
const GLANZ_MAX = 4; // so viele Figuren leuchten höchstens gleichzeitig

/** Weicher runder Fleck für die Punkte. */
function fleck() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const x = c.getContext("2d");
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.5, "rgba(255,255,255,0.5)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

/**
 * @param {THREE.Scene} scene
 * @param {{ low?: boolean }} o
 * @returns {{ glitzer: Function, kaugummi: Function, glanz: Function, update: Function, dispose: Function }}
 *   update(dt, time, figurOrt, mundBei): figurOrt(id) → { x, y, z, r } (Halter der Figur, Blickrichtung) oder null;
 *   mundBei(id) → Mund der Figur in Weltkoordinaten (dort wächst die Kaugummiblase) oder null
 */
export function baueOstereier(scene, { low = false } = {}) {
  const tex = fleck();
  const weg = [tex];
  const punkte = (zahl, groesse) => {
    const pos = new Float32Array(zahl * 3);
    const farbe = new Float32Array(zahl * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(farbe, 3));
    const mat = new THREE.PointsMaterial({ size: groesse, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const netz = new THREE.Points(geo, mat);
    netz.frustumCulled = false;
    netz.visible = false;
    scene.add(netz);
    weg.push(geo, mat);
    return { netz, pos, farbe, geo };
  };

  // ── Spiegelregen ──
  const GN = low ? 110 : 260;
  const gl = punkte(GN, 0.16);
  const glTempo = new Float32Array(GN * 3);
  const glFunkel = new Float32Array(GN);
  let glSeit = -1;

  // ── Leuchten vom Hausdrink ──
  const gz = punkte(GLANZ_JE * GLANZ_MAX, 0.3);
  const glanzVon = new Map(); // id -> Restzeit in Sekunden
  const bunt = new THREE.Color();

  // ── Kaugummiblasen (höchstens drei gleichzeitig) ──
  const blaseGeo = new THREE.SphereGeometry(1, 16, 12);
  const blaseMat = new THREE.MeshBasicMaterial({ color: "#ff7fc0", transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false });
  weg.push(blaseGeo, blaseMat);
  const blasen = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(blaseGeo, blaseMat);
    m.visible = false;
    scene.add(m);
    return { m, id: null, t: 0 };
  });

  return {
    /** Spiegelregen von der Discokugel (ort: THREE.Vector3 der Kugel). */
    glitzer(ort) {
      glSeit = 0;
      gl.netz.visible = true;
      for (let i = 0; i < GN; i += 1) {
        const w = Math.random() * Math.PI * 2;
        const raus = 0.6 + Math.random() * 3.2;
        gl.pos[i * 3] = ort.x + Math.cos(w) * 0.5;
        gl.pos[i * 3 + 1] = ort.y + (Math.random() - 0.5) * 0.6;
        gl.pos[i * 3 + 2] = ort.z + Math.sin(w) * 0.5;
        glTempo[i * 3] = Math.cos(w) * raus;
        glTempo[i * 3 + 1] = 1.5 + Math.random() * 2.5; // erst ein Stück hoch, dann fällt es
        glTempo[i * 3 + 2] = Math.sin(w) * raus;
        glFunkel[i] = Math.random() * 10;
      }
    },
    /** Kaugummiblase vor dem Gesicht der Figur id. */
    kaugummi(id) {
      const frei = blasen.find((b) => b.id === id) || blasen.find((b) => b.id === null);
      if (!frei) return;
      frei.id = id;
      frei.t = 0;
    },
    /** Die Figur id leuchtet `sek` Sekunden lang (Hausdrink). */
    glanz(id, sek = 20) {
      if (glanzVon.size >= GLANZ_MAX && !glanzVon.has(id)) return;
      glanzVon.set(id, sek);
    },
    update(dt, time, figurOrt, mundBei = null) {
      // Spiegelregen: fällt, bremst seitlich ab, funkelt; verblasst zum Ende
      if (glSeit >= 0) {
        glSeit += dt;
        const blass = Math.max(0, Math.min(1, (GLITZER_S - glSeit) / 1.5));
        for (let i = 0; i < GN; i += 1) {
          glTempo[i * 3 + 1] -= 5.2 * dt;
          glTempo[i * 3] *= 1 - Math.min(1, dt * 0.9);
          glTempo[i * 3 + 2] *= 1 - Math.min(1, dt * 0.9);
          gl.pos[i * 3] += glTempo[i * 3] * dt;
          gl.pos[i * 3 + 1] = Math.max(0.05, gl.pos[i * 3 + 1] + Math.max(-3.2, glTempo[i * 3 + 1]) * dt);
          gl.pos[i * 3 + 2] += glTempo[i * 3 + 2] * dt;
          const hell = blass * (0.35 + 0.65 * Math.abs(Math.sin(time * 9 + glFunkel[i])));
          gl.farbe[i * 3] = hell * 0.9;
          gl.farbe[i * 3 + 1] = hell * 0.95;
          gl.farbe[i * 3 + 2] = hell;
        }
        gl.geo.attributes.position.needsUpdate = true;
        gl.geo.attributes.color.needsUpdate = true;
        if (glSeit > GLITZER_S) {
          glSeit = -1;
          gl.netz.visible = false;
        }
      }
      // Leuchten: Funken kreisen um jede leuchtende Figur, die Farbe wandert durch den Regenbogen
      gz.netz.visible = glanzVon.size > 0;
      if (glanzVon.size) {
        gz.farbe.fill(0);
        let platz = 0;
        for (const [id, rest] of glanzVon) {
          const neu = rest - dt;
          if (neu <= 0) glanzVon.delete(id);
          else glanzVon.set(id, neu);
          const o = figurOrt(id);
          if (!o || neu <= 0) continue;
          const stark = Math.min(1, neu / 2);
          for (let k = 0; k < GLANZ_JE; k += 1) {
            const i = platz * GLANZ_JE + k;
            const w = time * (1.4 + (k % 3) * 0.5) + (k / GLANZ_JE) * Math.PI * 2;
            gz.pos[i * 3] = o.x + Math.cos(w) * (0.75 + 0.15 * Math.sin(time * 2 + k));
            gz.pos[i * 3 + 1] = o.y + 0.3 + ((k * 0.37 + time * 0.5) % 2.1);
            gz.pos[i * 3 + 2] = o.z + Math.sin(w) * (0.75 + 0.15 * Math.sin(time * 2 + k));
            bunt.setHSL((time * 0.25 + k / GLANZ_JE) % 1, 1, 0.6);
            gz.farbe[i * 3] = bunt.r * stark;
            gz.farbe[i * 3 + 1] = bunt.g * stark;
            gz.farbe[i * 3 + 2] = bunt.b * stark;
          }
          platz += 1;
        }
        gz.geo.attributes.position.needsUpdate = true;
        gz.geo.attributes.color.needsUpdate = true;
      }
      // Kaugummiblasen: wachsen vor dem Gesicht, zittern kurz vor Schluss, dann sind sie weg
      for (const b of blasen) {
        if (b.id === null) continue;
        b.t += dt;
        const o = figurOrt(b.id);
        if (!o || b.t > KAUGUMMI_S) {
          b.id = null;
          b.m.visible = false;
          continue;
        }
        const p = b.t / KAUGUMMI_S;
        const gross = 0.06 + 0.42 * p * p + (p > 0.85 ? Math.sin(time * 60) * 0.015 : 0);
        b.m.visible = true;
        b.m.scale.setScalar(gross);
        // vor dem Mund (bis 27.11.2026 fest 1,72 m über dem Halter — das war Augenhöhe, Meldung des Nutzers)
        const m = mundBei?.(b.id);
        if (m) b.m.position.set(m.x + Math.sin(o.r) * gross * 0.9, m.y, m.z + Math.cos(o.r) * gross * 0.9);
        else b.m.position.set(o.x + Math.sin(o.r) * (0.62 + gross), o.y + 1.2, o.z + Math.cos(o.r) * (0.62 + gross));
      }
    },
    dispose() {
      scene.remove(gl.netz, gz.netz, ...blasen.map((b) => b.m));
      for (const x of weg) x.dispose();
    },
  };
}
