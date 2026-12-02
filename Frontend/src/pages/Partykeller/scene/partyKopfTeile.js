// scene/partyKopfTeile.js — was am Kopf neu ist (Runde 53, 29.11.2026; Liste: ../teile.js): Bärte, Gesichtsbemalung, Ohrringe und Piercings, neue Kopfstücke (Bandana, Kopfhörer,
// die drei Andenken an Einsätze, Weihnachtsmütze, Kürbiskopf) und die Augenklappe. Gerufen aus baueTeile
// (partyTeile.js) mit dessen Helfern.
//
// Maße wie dort: Kopf = Kugel mit Radius 0,43 (Mitte im Nullpunkt der Gruppe K), Gesicht nach +z; die Augen sind Kugeln
// mit Radius 0,115 bei (±0,16 | 0,06 | 0,36) und ragen bis z ≈ 0,51 vor. Seiten des Kopfes bei x = ±0,43.
// SphereGeometry: Winkel phi = π/2 ist vorn (+z), 3π/2 hinten; theta = 0 oben.
import * as THREE from "three";
import { haarFarbe } from "../teile.js";
import { bartGeo, bartMaterial } from "./partyBart.js";

const KOPF_R = 0.43;

function leinwand(b, h, malen) {
  const cv = document.createElement("canvas");
  cv.width = b;
  cv.height = h;
  malen(cv.getContext("2d"), b, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function zufall(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
/** Fünfzackiger Stern (flach, Mitte im Nullpunkt, zeigt nach +z) */
function sternGeo(aussen, innen, tiefe = 0.012) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const w = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? innen : aussen;
    if (i === 0) s.moveTo(Math.cos(w) * r, Math.sin(w) * r);
    else s.lineTo(Math.cos(w) * r, Math.sin(w) * r);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: tiefe, bevelEnabled: false });
}
/** Stern mit vier Zacken auf einer Leinwand (Glitzer) */
function funkel(x, px, py, r, farbe) {
  x.fillStyle = farbe;
  x.beginPath();
  for (let k = 0; k < 8; k += 1) {
    const w = (k / 8) * Math.PI * 2;
    const rr = k % 2 ? r * 0.28 : r;
    x.lineTo(px + Math.cos(w) * rr, py + Math.sin(w) * rr);
  }
  x.fill();
}

/**
 * Gesichtsbemalung auf einer Leinwand, die als Stück Kugelschale vor dem Gesicht liegt: u = 0 … 1 von der rechten zur
 * linken Kopfseite der Figur (vom Gegenüber aus von links nach rechts), v = 0 … 1 von der Stirn bis unters Kinn. Die
 * Augen liegen bei u = 0,31 und 0,69, v = 0,40.
 */
const BEMALUNG = {
  1: (x, b, h) => {
    const z = zufall(5);
    const farben = ["#fff3b0", "#ffd23f", "#ff9ae6", "#bfefff"];
    for (let i = 0; i < 70; i += 1) {
      const wange = i < 50;
      const links = z() < 0.5;
      const u = wange ? (links ? 0.16 + z() * 0.24 : 0.6 + z() * 0.24) : 0.32 + z() * 0.36;
      const v = wange ? 0.58 + z() * 0.22 : 0.04 + z() * 0.16;
      funkel(x, u * b, v * h, 3 + z() * 7, farben[i % 4]);
    }
  },
  2: (x, b, h) => {
    // zwei Streifen unter jedem Auge, nach außen ansteigend
    for (const [u0, s] of [[0.31, -1], [0.69, 1]]) {
      [["#39ff14", 0.6], ["#ff3fd0", 0.69]].forEach(([f, v]) => {
        x.fillStyle = f;
        x.beginPath();
        x.moveTo((u0 - s * 0.03) * b, v * h);
        x.lineTo((u0 + s * 0.15) * b, (v - 0.06) * h);
        x.lineTo((u0 + s * 0.15) * b, (v - 0.015) * h);
        x.lineTo((u0 - s * 0.03) * b, (v + 0.045) * h);
        x.closePath();
        x.fill();
      });
    }
  },
  3: (x, b, h) => {
    // drei goldene Sterne am äußeren Winkel des linken Auges (vom Gegenüber aus rechts)
    for (const [u, v, r] of [[0.84, 0.33, 22], [0.88, 0.47, 15], [0.83, 0.56, 10]]) {
      x.fillStyle = "#ffd23f";
      x.beginPath();
      for (let k = 0; k < 10; k += 1) {
        const w = -Math.PI / 2 + (k / 10) * Math.PI * 2;
        const rr = k % 2 ? r * 0.42 : r;
        x.lineTo(u * b + Math.cos(w) * rr, v * h + Math.sin(w) * rr);
      }
      x.fill();
    }
  },
  4: (x, b, h) => {
    // rotes Herz auf der linken Wange (vom Gegenüber aus rechts)
    const s = b * 0.05;
    x.save();
    x.translate(b * 0.77, h * 0.66);
    x.fillStyle = "#e8233f";
    x.beginPath();
    x.moveTo(0, s * 0.9);
    x.bezierCurveTo(-s * 1.6, -s * 0.2, -s * 0.7, -s * 1.3, 0, -s * 0.45);
    x.bezierCurveTo(s * 0.7, -s * 1.3, s * 1.6, -s * 0.2, 0, s * 0.9);
    x.fill();
    x.restore();
  },
  5: (x, b, h) => {
    // Tiger: orange Wangen, schwarze Streifen von den Seiten und auf der Stirn
    x.fillStyle = "rgba(255,138,30,0.85)";
    for (const u of [0.18, 0.82]) {
      x.beginPath();
      x.ellipse(u * b, 0.66 * h, 0.16 * b, 0.2 * h, 0, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = "#121014";
    const strich = (x0, y0, x1, y1, dicke) => {
      x.beginPath();
      x.moveTo(x0, y0 - dicke);
      x.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - dicke * 0.5, x1, y1);
      x.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + dicke * 0.5, x0, y0 + dicke);
      x.closePath();
      x.fill();
    };
    for (const v of [0.55, 0.66, 0.77]) {
      strich(0, v * h, 0.2 * b, (v + 0.03) * h, 10);
      strich(b, v * h, 0.8 * b, (v + 0.03) * h, 10);
    }
    for (const u of [0.42, 0.5, 0.58]) strich(u * b, 0, u * b + (u - 0.5) * 30, 0.2 * h, 8);
  },
};

/**
 * @param {object} h Helfer aus baueTeile: teile, K (Kopf), std, leucht, gold, teil, gruppe, kugel, laeufe, weg
 * @returns {{ ohneAugen: boolean }}
 */
export function baueKopfTeile(h) {
  const { av, teile, K, std, leucht, gold, teil, gruppe, kugel, laeufe, weg } = h;
  let ohneAugen = false;
  const schale = (r, phi0, phiL, th0, thL, seg = 24) => new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.5)), phi0, phiL, th0, thL);

  // (Frisuren 6–10: seit Runde 55 in scene/partyHaare.js, zusammen mit den langen Haaren)

  // ── Bart (Farbe wie die Haare) ──
  // (unter der Ledermaske — Kopfstück 5 — liegt er verborgen: er stach sonst durch die Haube)
  const ba = teile.kopf === 5 ? 0 : teile.bart || 0;
  if (ba) {
    const farbe = haarFarbe(teile);
    // (seit Runde 62 wie die Haare gebaut: je Bart ein geformtes Stück mit Strähnen — scene/partyBart.js. Liegt flach
    // am Kopf und wirft deshalb keinen eigenen Schatten)
    teil(bartGeo(ba), std(farbe, { ...bartMaterial(), emissive: farbe, emissiveIntensity: 0.12 }), gruppe(K)).castShadow = false;
  }

  // ── Gesichtsbemalung: Stück Kugelschale vor dem Gesicht mit gemaltem Motiv ──
  const ge = teile.gesicht || 0;
  if (ge && BEMALUNG[ge]) {
    const tex = leinwand(512, 368, (x, b, hh) => {
      x.clearRect(0, 0, b, hh);
      BEMALUNG[ge](x, b, hh);
    });
    weg(tex);
    const glitzer = ge === 1;
    const opts = { map: tex, transparent: true, alphaTest: 0.08, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false };
    const m = ge === 2 ? leucht("#ffffff", opts) : std("#ffffff", { ...opts, roughness: 0.35, metalness: glitzer ? 0.6 : 0, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: glitzer ? 0.5 : 0.18 });
    teil(schale(KOPF_R + 0.006, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.25, Math.PI * 0.5, 32), m, gruppe(K));
    if (glitzer) laeufe.push((time, dt, ctx) => { m.emissiveIntensity = 0.35 + Math.abs(Math.sin(time * 6.3)) * 0.4 + (ctx.kick || 0) * 0.5; });
  }

  // ── Ohren und Piercings ──
  const oh = teile.ohr || 0;
  if (oh) {
    const g = gruppe(K);
    const silber = std("#d8dde6", { metalness: 0.85, roughness: 0.22, emissive: "#5a5f68", emissiveIntensity: 0.45 });
    if (oh === 1) {
      const ringe = [-1, 1].map((s) => {
        const halter = gruppe(g, s * 0.432, -0.05, 0.02);
        const r = teil(new THREE.TorusGeometry(0.07, 0.012, 6, 24), gold(), halter, 0, -0.07, 0);
        r.rotation.y = Math.PI / 2;
        return halter;
      });
      laeufe.push((time, dt, ctx) => ringe.forEach((r, i) => { r.rotation.x = Math.sin(time * 3.1 + i) * 0.18 + (ctx.kick || 0) * 0.25; }));
    } else if (oh === 2) {
      for (const s of [-1, 1]) {
        const d = teil(new THREE.OctahedronGeometry(0.032), leucht("#c8f2ff"), g, s * 0.44, -0.04, 0.03);
        d.scale.y = 1.3;
        laeufe.push((time) => { d.rotation.y = time * 1.5; });
      }
    } else if (oh === 3) {
      teil(new THREE.TorusGeometry(0.032, 0.008, 6, 16), silber, g, 0, -0.08, 0.432).rotation.x = -0.3;
    } else if (oh === 4) {
      // zwei Kugeln über dem rechten Auge der Figur (vom Gegenüber aus links)
      for (const [x, y] of [[-0.25, 0.18], [-0.17, 0.21]]) {
        const z = Math.sqrt(Math.max(0, (KOPF_R + 0.012) ** 2 - x * x - y * y));
        teil(kugel(0.017, 8), silber, g, x, y, z);
      }
    } else {
      teil(new THREE.TorusGeometry(0.028, 0.008, 6, 16), silber, g, 0, -0.21, Math.sqrt(KOPF_R ** 2 - 0.21 ** 2) + 0.012).rotation.x = -0.6;
    }
  }

  // ── Brille 6: Augenklappe ──
  if (teile.brille === 6) {
    const schwarz = std("#0c0b10", { roughness: 0.6, side: THREE.DoubleSide });
    // Das rechte Auge ist darunter weg (es ragt bis z ≈ 0,51 vor — eine Klappe davor wirkte wie eine schwarze Kugel);
    // die Klappe liegt als flaches Stück Kugelschale auf dem Kopf, wo das Auge saß
    const versteckt = (av.augen?.children || []).filter((o) => o.position.x < -0.01 && o.visible);
    for (const o of versteckt) o.visible = false;
    h.nachher.push(() => { for (const o of versteckt) o.visible = true; });
    const klappe = gruppe(K);
    klappe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.16, 0.06, 0.36).normalize());
    teil(new THREE.SphereGeometry(KOPF_R + 0.014, 20, 6, 0, Math.PI * 2, 0, 0.33), schwarz, klappe);
    // das Band als Großkreis um den Kopf: über dem rechten Auge, links über dem Ohr nach unten
    const neig = gruppe(K);
    neig.rotation.z = -Math.atan(0.06 / 0.16);
    teil(new THREE.TorusGeometry(KOPF_R + 0.012, 0.012, 6, 48), schwarz, neig).rotation.x = Math.PI / 2;
  }

  // ── Kopfstücke 10–16 (der Hut der Figur ist dann weg — das setzt baueTeile) ──
  const ko = teile.kopf || 0;
  if (ko >= 10 && ko <= 16) {
    const g = gruppe(K);
    if (ko === 10) {
      // Bandana: rotes Tuch mit weißen Tupfen über dem Oberkopf, hinten geknotet; die Enden schwingen
      const tex = leinwand(256, 128, (x, b, hh) => {
        x.fillStyle = "#c8243c";
        x.fillRect(0, 0, b, hh);
        x.fillStyle = "#fff6f0";
        for (let j = 0; j < 6; j += 1) for (let i = 0; i < 16; i += 1) {
          x.beginPath();
          x.arc(i * 16 + (j % 2 ? 8 : 0), j * 22 + 8, 3.5, 0, Math.PI * 2);
          x.fill();
        }
      });
      weg(tex);
      const m = std("#ffffff", { map: tex, roughness: 0.85, side: THREE.DoubleSide, emissive: "#c8243c", emissiveIntensity: 0.25 });
      teil(schale(KOPF_R + 0.024, 0, Math.PI * 2, 0, Math.PI * 0.4), m, g);
      const knoten = gruppe(g, 0, 0.1, -0.42);
      teil(kugel(0.055, 10), m, knoten);
      const enden = [-1, 1].map((s) => {
        const e = gruppe(knoten, s * 0.02, -0.02, -0.02);
        const lappen = teil(new THREE.BoxGeometry(0.09, 0.22, 0.012), m, e, 0, -0.11, 0);
        lappen.rotation.z = s * 0.2;
        return e;
      });
      laeufe.push((time) => enden.forEach((e, i) => { e.rotation.x = -0.25 + Math.sin(time * 3 + i) * 0.15; }));
    } else if (ko === 11) {
      // Kopfhörer: Bügel über den Kopf, große Muscheln, leuchtende Ringe pulsieren im Takt
      const schwarz = std("#18171d", { roughness: 0.35, metalness: 0.3 });
      teil(new THREE.TorusGeometry(KOPF_R + 0.04, 0.028, 6, 28, Math.PI), schwarz, g);
      const ring = std("#19d3ff", { emissive: "#19d3ff", emissiveIntensity: 1 });
      for (const s of [-1, 1]) {
        const muschel = teil(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 22), schwarz, g, s * (KOPF_R + 0.035), 0, 0);
        muschel.rotation.z = Math.PI / 2;
        teil(new THREE.TorusGeometry(0.1, 0.014, 6, 22), ring, g, s * (KOPF_R + 0.082), 0, 0).rotation.y = Math.PI / 2;
      }
      laeufe.push((time, dt, ctx) => { ring.emissiveIntensity = 0.6 + (ctx.kick || 0) * 1.6; });
    } else if (ko === 12 || ko === 13 || ko === 14) {
      // Andenken (Geheimnis): die Mützen der Truppen aus scene/uniform.js
      const goldM = gold();
      if (ko === 12) {
        const rot = std("#c8241c", { roughness: 0.3, emissive: "#5a0a08", emissiveIntensity: 0.45 });
        teil(schale(KOPF_R + 0.05, 0, Math.PI * 2, 0, Math.PI * 0.42, 28), rot, g, 0, 0.02, 0);
        const rand = teil(new THREE.CylinderGeometry(0.5, 0.52, 0.03, 32), rot, g, 0, 0.2, -0.05);
        rand.rotation.x = -0.12;
        teil(new THREE.BoxGeometry(0.09, 0.1, 0.02), goldM, g, 0, 0.36, Math.sqrt((KOPF_R + 0.05) ** 2 - 0.36 ** 2) + 0.012).rotation.x = -0.75;
      } else if (ko === 13) {
        const weiss = std("#ffffff", { emissive: "#d8dde6", emissiveIntensity: 0.35 });
        teil(new THREE.BoxGeometry(0.42, 0.13, 0.2), weiss, g, 0, KOPF_R - 0.02, 0.06).rotation.x = -0.35;
        const rotM = std("#d81e2e", { emissive: "#d81e2e", emissiveIntensity: 0.4 });
        const vorn = gruppe(g, 0, KOPF_R + 0.01, 0.17);
        vorn.rotation.x = -0.35;
        teil(new THREE.BoxGeometry(0.035, 0.09, 0.012), rotM, vorn);
        teil(new THREE.BoxGeometry(0.09, 0.035, 0.012), rotM, vorn, 0, 0, 0.001);
      } else {
        const kroneY = KOPF_R * 0.86;
        const blau = std("#1f2f55", { roughness: 0.62 });
        teil(new THREE.CylinderGeometry(0.37, 0.335, 0.2, 28), blau, g, 0, kroneY, -0.02);
        teil(new THREE.TorusGeometry(0.342, 0.022, 6, 32), goldM, g, 0, kroneY - 0.07, -0.02).rotation.x = Math.PI / 2;
        const schirm = teil(new THREE.CylinderGeometry(0.24, 0.24, 0.022, 20, 1, false, -Math.PI / 2, Math.PI), std("#0c0c10", { roughness: 0.35, metalness: 0.2 }), g, 0, kroneY - 0.1, 0.24);
        schirm.rotation.x = 0.28;
        teil(sternGeo(0.075, 0.032), goldM, g, 0, kroneY + 0.01, 0.34).rotation.x = -0.12;
      }
    } else if (ko === 15) {
      // Weihnachtsmütze: gebogene Spitze mit Bommel, weißer Fellrand; der Bommel wippt
      const fell = std("#fbf8f2", { roughness: 1, emissive: "#d8d4cc", emissiveIntensity: 0.3 });
      const kegel = new THREE.ConeGeometry(0.36, 0.6, 24, 10, true);
      const p = kegel.attributes.position;
      for (let i = 0; i < p.count; i += 1) {
        const t = (p.getY(i) + 0.3) / 0.6; // 0 unten, 1 Spitze
        p.setX(i, p.getX(i) + 0.32 * t * t);
        p.setY(i, p.getY(i) - 0.18 * t * t);
      }
      kegel.computeVertexNormals();
      const muetze = gruppe(g, 0, 0.36, -0.02);
      muetze.rotation.x = -0.15;
      teil(kegel, std("#c8243c", { roughness: 0.9, side: THREE.DoubleSide, emissive: "#6a0a14", emissiveIntensity: 0.35 }), muetze, 0, 0.26, 0);
      teil(new THREE.TorusGeometry(0.37, 0.075, 8, 28), fell, muetze, 0, -0.02, 0).rotation.x = Math.PI / 2;
      const bommel = gruppe(muetze, 0.32, 0.4, 0);
      teil(kugel(0.085, 12), fell, bommel);
      laeufe.push((time, dt, ctx) => { bommel.position.y = 0.4 + Math.sin(time * 3.4) * 0.02 - (ctx.kick || 0) * 0.04; });
    } else {
      // Kürbiskopf: gerippter Kürbis über dem ganzen Kopf, Augen und Mund leuchten von innen; die eigenen Augen sind weg
      ohneAugen = true;
      const tex = leinwand(512, 256, (x, b, hh) => {
        x.fillStyle = "#e8761a";
        x.fillRect(0, 0, b, hh);
        x.strokeStyle = "rgba(120,50,0,0.35)";
        x.lineWidth = 6;
        for (let i = 0; i < 12; i += 1) {
          x.beginPath();
          x.moveTo((i / 12) * b, 0);
          x.lineTo((i / 12) * b, hh);
          x.stroke();
        }
      });
      const glut = leinwand(512, 256, (x, b, hh) => {
        x.fillStyle = "#000";
        x.fillRect(0, 0, b, hh);
        x.fillStyle = "#ffd23f";
        // vorn ist u = 0,25 (SphereGeometry: phi = π/2)
        const u = 0.25 * b;
        for (const s of [-1, 1]) {
          x.beginPath();
          x.moveTo(u + s * 0.035 * b, 0.34 * hh);
          x.lineTo(u + s * 0.075 * b, 0.46 * hh);
          x.lineTo(u + s * 0.005 * b, 0.46 * hh);
          x.closePath();
          x.fill();
        }
        x.beginPath();
        x.moveTo(u - 0.09 * b, 0.56 * hh);
        for (let k = 0; k <= 8; k += 1) x.lineTo(u - 0.09 * b + (k * 0.18 * b) / 8, (k % 2 ? 0.6 : 0.56) * hh + Math.sin((k / 8) * Math.PI) * 0.06 * hh);
        x.lineTo(u + 0.08 * b, 0.68 * hh);
        x.lineTo(u - 0.08 * b, 0.68 * hh);
        x.closePath();
        x.fill();
      });
      weg(tex);
      weg(glut);
      const kugelG = new THREE.SphereGeometry(0.53, 40, 24);
      const p = kugelG.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i += 1) {
        v.fromBufferAttribute(p, i);
        const phi = Math.atan2(v.z, -v.x);
        const n = 1 + 0.045 * Math.cos(phi * 12);
        p.setXYZ(i, v.x * n, v.y * 0.86, v.z * n);
      }
      kugelG.computeVertexNormals();
      const kuerbis = std("#ffffff", { map: tex, roughness: 0.65, emissive: "#ffffff", emissiveMap: glut, emissiveIntensity: 1.2 });
      teil(kugelG, kuerbis, g, 0, 0.02, 0);
      teil(new THREE.CylinderGeometry(0.035, 0.05, 0.14, 8), std("#4a5a20", { roughness: 0.9 }), g, 0.02, 0.5, 0).rotation.z = -0.25;
      laeufe.push((time, dt, ctx) => { kuerbis.emissiveIntensity = 1 + Math.sin(time * 9) * 0.12 + (ctx.kick || 0) * 0.5; });
    }
  }
  return { ohneAugen };
}
