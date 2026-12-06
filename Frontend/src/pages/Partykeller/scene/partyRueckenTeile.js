// scene/partyRueckenTeile.js — was am Rücken neu ist (Runde 53, 29.11.2026; Liste: ../teile.js): Katzen- und
// Fuchsschwanz (Platz „ruecken“ 3–4), Engels-, Fledermaus- und Feenflügel und der Rucksack (Platz „fluegel“).
// Gerufen aus baueTeile (partyTeile.js) mit dessen Helfern; alles hängt am Körper R (Kapsel mit Radius 0,42, gerades
// Stück ±0,095, vorn +z).
//
// Schwänze sind EIN Schlauch (Worldflip/scene/schlauch.js, keine Kugelketten), der jedes Bild neu gebogen wird — nach
// eigener Uhr, nicht im Takt (Nutzer 29.11.2026 zum Teufelsschwanz: „hakt mit dem Beat statt clean zu schwenken“).
// Flügel dagegen SCHLAGEN im Takt (Wunsch des Nutzers): auf den Schlag weiter auf, dazwischen ruhig.
import * as THREE from "three";
import { createSchlauch } from "../../Worldflip/scene/schlauch.js";
import { koerperZ } from "./partyKleidung.js";

/** Flügel-Umriss aus Punkten und Bögen (x nach außen, y nach oben, Ansatz im Nullpunkt) */
function umriss(fn) {
  const s = new THREE.Shape();
  fn(s);
  return new THREE.ShapeGeometry(s, 16);
}

/**
 * @param {object} h Helfer aus baueTeile: teile, R, std, leucht, teil, gruppe, kugel, laeufe, weg, geos, mats
 */
export function baueRueckenTeile(h) {
  const { teile, R, std, teil, gruppe, kugel, laeufe } = h;

  // ── Schwänze ──
  const ru = teile.ruecken || 0;
  if (ru === 3 || ru === 4) {
    const katze = ru === 3;
    const yA = -0.3;
    const g = gruppe(R, 0, yA, -koerperZ(yA) + 0.03);
    const N = 14;
    // Katze: schlank, zur Spitze dünner; Fuchs: buschig, in der Mitte am dicksten
    const dicke = katze ? (k) => 0.048 - 0.02 * k : (k) => 0.05 + 0.11 * Math.sin(Math.min(1, k * 1.05) * Math.PI * 0.92);
    const punkte = Array.from({ length: N }, () => new THREE.Vector3());
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: katze ? 0.55 : 0.95, emissive: katze ? "#1a1a22" : "#5a2408", emissiveIntensity: 0.35 });
    h.mats.add(mat);
    const schwanz = createSchlauch({
      punkte: N,
      rund: 10,
      material: mat,
      radius: dicke,
      farbe: katze ? (k) => (k > 0.92 ? "#3a3a44" : "#16151b") : (k) => (k > 0.8 ? "#f6f3ee" : "#d9661e"),
    });
    schwanz.mesh.castShadow = true;
    g.add(schwanz.mesh);
    h.geos.add(schwanz.mesh.geometry);
    // Im Liegen (Körperachse quer zur Schwerkraft) zeigte der Schwanz nach hinten — also in den Boden: dann liegt er
    // auf ihm (Boden = tiefster Punkt der Körperkapsel in Richtung der Schwerkraft; Runde 70)
    const unten = new THREE.Vector3();
    const inv = new THREE.Matrix4();
    let liegt = 0;
    laeufe.push((time, dt, ctx) => {
      const geht = ctx.geht ? 1 : 0;
      R.updateWorldMatrix(true, false);
      inv.copy(R.matrixWorld).invert();
      unten.setFromMatrixPosition(R.matrixWorld);
      unten.y -= 1;
      unten.applyMatrix4(inv).normalize(); // „unten“ im Raum des Körpers (sein Nullpunkt ist die Mitte)
      // (quer zur Schwerkraft UND Rücken oder Seite unten — vornübergebeugt beim Twerk zeigt der Schwanz nach oben)
      liegt += ((Math.abs(unten.y) < 0.5 && unten.z < 0.3 ? 1 : 0) - liegt) * Math.min(1, (dt || 0.016) * 3);
      const boden = 0.42 + 0.095 * Math.abs(unten.y) - 0.015 - (g.position.x * unten.x + g.position.y * unten.y + g.position.z * unten.z);
      for (let i = 0; i < N; i += 1) {
        const s = i / (N - 1);
        if (katze) {
          // nach hinten, dann in einem Bogen hoch, die Spitze ringelt sich; die Welle läuft von der Wurzel zur Spitze
          const welle = Math.sin(time * 2.0 - s * 2.6) * 0.2 * s;
          punkte[i].set(welle, -0.18 * s + 0.62 * s ** 2.2 - 0.1 * s ** 8, -0.04 - 0.62 * s + 0.16 * s ** 6);
        } else {
          // buschig nach hinten, leicht nach oben gebogen; beim Gehen etwas höher getragen
          const welle = Math.sin(time * 1.6 - s * 1.9) * 0.18 * s;
          punkte[i].set(welle, -0.12 * s + 0.16 * s * s + geht * 0.1 * s, -0.06 - 0.58 * s);
        }
        if (liegt > 0.001) {
          // statt nach hinten (unter den Körper) zur Seite hinaus — zu der, die oben liegt —, dann auf den Boden; die
          // Mitte bleibt um die Dicke an dieser Stelle über ihm
          const p = punkte[i];
          const hinten = -Math.min(0, p.z) * liegt;
          p.z += hinten;
          p.x += hinten * (unten.x > 0 ? -1 : 1);
          const zuTief = p.dot(unten) - (boden - dicke(s));
          if (zuTief > 0) p.addScaledVector(unten, -zuTief * liegt);
        }
      }
      schwanz.setze(punkte);
    });
  }

  // ── Flügel und Rucksack ──
  const fl = teile.fluegel || 0;
  if (fl >= 1 && fl <= 3) {
    const y0 = 0.16;
    const z0 = -koerperZ(y0) - 0.02;
    let mat;
    let form;
    if (fl === 1) {
      // Engel: weiße Federn in drei Reihen; jede Reihe mit gemalten Federn (ShapeGeometry: UV = Lage im Umriss, 0…1)
      const federTex = new THREE.CanvasTexture((() => {
        const c = document.createElement("canvas");
        c.width = c.height = 256;
        const x = c.getContext("2d");
        x.fillStyle = "#fbf8f2";
        x.fillRect(0, 0, 256, 256);
        x.strokeStyle = "rgba(120,110,100,0.45)";
        x.lineWidth = 2;
        // Federn als lange Bögen von oben innen nach unten außen, dazu Kiele
        for (let i = 0; i < 14; i += 1) {
          const sx = 10 + i * 17;
          x.beginPath();
          x.moveTo(sx, 256);
          x.quadraticCurveTo(sx + 30, 120, sx + 60, 0);
          x.stroke();
        }
        x.strokeStyle = "rgba(150,140,130,0.25)";
        for (let j = 0; j < 9; j += 1) {
          x.beginPath();
          x.moveTo(0, 40 + j * 26);
          x.quadraticCurveTo(128, 20 + j * 26, 256, 40 + j * 26);
          x.stroke();
        }
        return c;
      })());
      federTex.colorSpace = THREE.SRGBColorSpace;
      h.weg(federTex);
      mat = std("#ffffff", { map: federTex, side: THREE.DoubleSide, roughness: 0.9, emissive: "#d8d4cc", emissiveIntensity: 0.35 });
      form = (s) => {
        s.moveTo(0, 0.02);
        s.quadraticCurveTo(0.12, 0.3, 0.46, 0.34);
        s.quadraticCurveTo(0.8, 0.36, 0.95, 0.18);
        // Federspitzen unten: Bögen zurück zum Ansatz
        const spitzen = [[0.86, -0.02], [0.72, -0.16], [0.56, -0.26], [0.4, -0.32], [0.24, -0.3], [0.1, -0.18]];
        let vor = [0.95, 0.18];
        for (const [x, y] of spitzen) {
          s.quadraticCurveTo((vor[0] + x) / 2 + 0.03, (vor[1] + y) / 2 + 0.06, x, y);
          vor = [x, y];
        }
        s.quadraticCurveTo(0.04, -0.08, 0, 0.02);
      };
    } else if (fl === 2) {
      // Fledermaus: Haut zwischen Fingerknochen, unten in Bögen ausgeschnitten, Kralle an der Spitze
      mat = std("#1c1424", { side: THREE.DoubleSide, roughness: 0.55, emissive: "#3a1a4a", emissiveIntensity: 0.45 });
      form = (s) => {
        s.moveTo(0, 0.04);
        s.quadraticCurveTo(0.3, 0.36, 0.62, 0.34);
        s.lineTo(0.95, 0.3);
        s.quadraticCurveTo(0.8, 0.12, 0.82, -0.08);
        s.quadraticCurveTo(0.66, 0.0, 0.56, -0.2);
        s.quadraticCurveTo(0.42, -0.06, 0.3, -0.26);
        s.quadraticCurveTo(0.18, -0.08, 0.04, -0.14);
        s.lineTo(0, 0.04);
      };
    } else {
      // Fee: zwei durchscheinende Flügelpaare, schillernd
      const tex = new THREE.CanvasTexture((() => {
        const c = document.createElement("canvas");
        c.width = c.height = 128;
        const x = c.getContext("2d");
        const gr = x.createLinearGradient(0, 0, 128, 128);
        gr.addColorStop(0, "#7ff0ff");
        gr.addColorStop(0.5, "#d9a8ff");
        gr.addColorStop(1, "#ff9ad8");
        x.fillStyle = gr;
        x.fillRect(0, 0, 128, 128);
        x.strokeStyle = "rgba(255,255,255,0.7)";
        x.lineWidth = 2;
        for (let i = 0; i < 6; i += 1) {
          x.beginPath();
          x.moveTo(0, 64);
          x.quadraticCurveTo(64, i * 25, 128, i * 26);
          x.stroke();
        }
        return c;
      })());
      tex.colorSpace = THREE.SRGBColorSpace;
      h.weg(tex);
      mat = std("#ffffff", { map: tex, side: THREE.DoubleSide, transparent: true, opacity: 0.62, depthWrite: false, roughness: 0.2, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.55 });
      form = null;
    }
    const fluegel = [-1, 1].map((s) => {
      const w = gruppe(R, s * 0.09, y0, z0);
      const inner = gruppe(w);
      inner.scale.set(s, 1, 1); // rechter Flügel gespiegelt
      if (form) {
        const geo = umriss(form);
        teil(geo, mat, inner);
        if (fl === 1) {
          // zwei Reihen kürzerer Federn darüber (etwas grauer — gibt Tiefe), versetzt nach vorn
          const reihe = std("#e9e4dc", { map: mat.map, side: THREE.DoubleSide, roughness: 0.9, emissive: "#c8c2b8", emissiveIntensity: 0.3 });
          for (const [sk, dz] of [[0.72, 0.012], [0.46, 0.024]]) {
            const r = teil(umriss(form), reihe, inner, 0.02, 0.06 * (1 - sk), dz);
            r.scale.set(sk, sk, 1);
          }
        } else {
          // Knochen und Kralle
          const knochen = std("#3a2a44", { roughness: 0.5 });
          for (const [x, y] of [[0.95, 0.3], [0.82, -0.08], [0.56, -0.2], [0.3, -0.26]]) {
            const len = Math.hypot(x, y);
            const k = teil(new THREE.CylinderGeometry(0.008, 0.014, len, 5), knochen, inner, x / 2, 0.04 + y / 2, 0.004);
            k.rotation.z = -Math.atan2(x, y - 0.04);
          }
          const kralle = teil(new THREE.ConeGeometry(0.02, 0.07, 6), knochen, inner, 0.97, 0.33, 0);
          kralle.rotation.z = -0.9;
        }
      } else {
        // Fee: oben ein großer, unten ein kleiner Tropfen
        for (const [sx, sy, dreh] of [[1, 1, 0.5], [0.62, 0.7, -0.6]]) {
          const tropfen = umriss((sh) => {
            sh.moveTo(0, 0);
            sh.quadraticCurveTo(0.2, 0.42, 0.55, 0.36);
            sh.quadraticCurveTo(0.7, 0.18, 0.4, 0.06);
            sh.quadraticCurveTo(0.18, 0.0, 0, 0);
          });
          const t = teil(tropfen, mat, inner);
          t.scale.set(sx, sy, 1);
          t.rotation.z = dreh;
        }
      }
      return { w, s };
    });
    laeufe.push((time, dt, ctx) => {
      const kick = ctx.kick || 0;
      for (const { w, s } of fluegel) {
        // Ruhelage leicht nach hinten gestellt; auf den Schlag öffnen sie sich (Fee: schnelles Flattern dazu)
        const auf = fl === 3 ? 0.3 + Math.sin(time * 22) * 0.12 + kick * 0.35 : 0.55 - kick * 0.5 + Math.sin(time * 1.7) * 0.05;
        w.rotation.set(0.12, s * auf, s * -0.12);
      }
    });
  } else if (fl === 4) {
    // Rucksack: abgerundeter Sack auf dem Rücken, Deckel, Riemen über beiden Schultern
    const y = 0.02;
    const z = -koerperZ(y) - 0.09;
    const stoffM = std("#2f6bff", { roughness: 0.8, emissive: "#1a3a8a", emissiveIntensity: 0.3 });
    const dunkel = std("#16224a", { roughness: 0.85 });
    teil(kugel(1, 18), stoffM, R, 0, y, z).scale.set(0.27, 0.3, 0.12);
    teil(kugel(1, 14), dunkel, R, 0, y + 0.17, z - 0.02).scale.set(0.25, 0.12, 0.11);
    teil(kugel(1, 12), std("#ffd23f", { roughness: 0.7, emissive: "#8a6a10", emissiveIntensity: 0.3 }), R, 0, y - 0.12, z - 0.1).scale.set(0.14, 0.08, 0.04);
    for (const s of [-1, 1]) {
      const kurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.16, -0.12, -koerperZ(-0.12) - 0.04),
        new THREE.Vector3(s * 0.2, 0.36, -0.24),
        new THREE.Vector3(s * 0.21, 0.43, 0.02),
        new THREE.Vector3(s * 0.19, 0.3, koerperZ(0.3, 0.03)),
        new THREE.Vector3(s * 0.18, 0.05, koerperZ(0.05, 0.03)),
      ]);
      teil(new THREE.TubeGeometry(kurve, 24, 0.022, 6), dunkel, R);
    }
  }
}
