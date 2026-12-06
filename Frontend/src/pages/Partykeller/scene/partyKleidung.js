// scene/partyKleidung.js — Kleidung am Körper und an den Gliedern (Runde 53, 29.11.2026; Liste: ../teile.js, Plätze
// oberteil, jacke, beine, struempfe, schuhe, handschuhe, schmuck, tattoo, guertel). Gerufen aus baueTeile
// (partyTeile.js) mit dessen Helfern.
//
// Der Wunsch des Nutzers: Schuhe und Hosen, „die perfekt an den Füßen/Beinen sitzen und nicht random bei Tänzen
// rausgucken“. Deshalb ist hier nichts an den Gliedern starr: Ärmel, Hosenbeine, Strümpfe, Stiefelschäfte und Tattoos
// sind eigene Schläuche, die jedes Bild auf denselben Punkten liegen wie Arm und Bein der Figur (blobRig.js armPunkte,
// beinPunkte — der Arm wird gedehnt dünner, der Ärmel mit), Schuhe übernehmen jedes Bild Lage und Drehung des Fußes.
// Der Rumpf trägt Schalen, die genau auf der Kapsel liegen (Radius 0,42, gerades Stück ±0,095, Naht zum Kopf bei
// y ≈ 0,42) — mit festen Abständen je Schicht, damit sich keine zwei Flächen schneiden:
//   Strumpfhose 0,012 · Shirt 0,016 · Partner-Motiv 0,03 · Hose 0,03 · Weste 0,038 · Gürtel 0,046 · Jacke 0,054
// und an den Gliedern (× Radius des nackten Glieds): Tattoo 1,03 · Strumpf 1,05–1,09 · Hose 1,28–1,62 ·
// Ärmel 1,38–1,55 · Jackenärmel 1,62–1,7 · Stiefelschaft 1,66.
import * as THREE from "three";

const RUMPF_R = 0.42;
const G = 0.095; // gerades Stück der Kapsel (±)

/** z der Körperoberfläche vorn auf Höhe y (mehr: so weit darüber) */
export const koerperZ = (y, mehr = 0) => {
  const d = Math.max(0, Math.abs(y) - G);
  return Math.sqrt(Math.max(0, (RUMPF_R + mehr) ** 2 - d * d));
};

/**
 * Schale auf dem Rumpf: ein Stück Kapsel mit Radius RUMPF_R + dick. phi = Winkel um die Hochachse (0 = vorn, +z;
 * π/2 = links der Figur, +x), von phiA bis phiB; y von oben(phi) bis unten(phi) (Zahl oder Funktion). UV: u über phi,
 * v von unten (0) nach oben (1).
 */
export function rumpfSchale({ dick = 0.02, oben = 0.39, unten = -0.2, phiA = -Math.PI, phiB = Math.PI, nPhi = 44, nY = 16 } = {}) {
  const top = typeof oben === "function" ? oben : () => oben;
  const bot = typeof unten === "function" ? unten : () => unten;
  const Ru = RUMPF_R + dick;
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= nPhi; i += 1) {
    const phi = phiA + (phiB - phiA) * (i / nPhi);
    const sx = Math.sin(phi);
    const cz = Math.cos(phi);
    const y0 = top(phi);
    const y1 = bot(phi);
    for (let j = 0; j <= nY; j += 1) {
      const y = y0 + (y1 - y0) * (j / nY);
      const d = Math.min(Ru, Math.max(0, Math.abs(y) - G));
      const rad = Math.sqrt(Math.max(0, Ru * Ru - d * d));
      const ny = (Math.sign(y) * d) / Ru;
      const nr = rad / Ru;
      pos.push(sx * rad, y, cz * rad);
      nor.push(sx * nr, ny, cz * nr);
      uv.push(i / nPhi, 1 - j / nY);
    }
  }
  const zeile = nY + 1;
  for (let i = 0; i < nPhi; i += 1) {
    for (let j = 0; j < nY; j += 1) {
      const a = i * zeile + j;
      const b = (i + 1) * zeile + j;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
/** Punkt an der Stelle t (0 = Ansatz, 1 = Hand bzw. Fuß) der Punktreihe eines Glieds */
function punktAuf(P, t, out) {
  const m = P.length - 1;
  const u = Math.min(m - 1e-6, Math.max(0, t * m));
  const i = Math.floor(u);
  return out.lerpVectors(P[i], P[i + 1], u - i);
}

/**
 * Ein Stück Stoff um ein Glied (Ärmel, Hosenbein, Strumpf, Stiefelschaft, Tattoo): Schlauch von ab bis bis (Anteil der
 * Länge), so dick wie das nackte Glied × dick (Zahl oder Funktion des Anteils 0…1 innerhalb des Stücks). An beiden
 * Enden schließt eine Lippe bis an die Haut (kein Blick ins Innere). UV: u rundum, v entlang (0 am Ansatz).
 * → { mesh, setze() } — setze jedes Bild NACH av.update (dann liegen die Punkte des Skeletts fürs Bild vor).
 */
export function gliedStueck(av, { seite, bein = false, ab = 0, bis = 1, dick = 1.3, rund = 14, n = 12, material }) {
  const dickF = typeof dick === "function" ? dick : () => dick;
  const zeilen = n + 3; // + Lippe vorn und hinten
  const spalten = rund + 1;
  const pos = new Float32Array(zeilen * spalten * 3);
  const nor = new Float32Array(zeilen * spalten * 3);
  const uv = new Float32Array(zeilen * spalten * 2);
  const idx = [];
  for (let i = 0; i < zeilen; i += 1) {
    for (let j = 0; j < spalten; j += 1) {
      const o = (i * spalten + j) * 2;
      uv[o] = j / rund;
      uv[o + 1] = Math.min(1, Math.max(0, (i - 1) / n));
    }
  }
  for (let i = 0; i < zeilen - 1; i += 1) {
    for (let j = 0; j < rund; j += 1) {
      const a = i * spalten + j;
      const b = a + 1;
      const c = a + spalten;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, material);
  // Die Form ändert sich jedes Bild — die Kugel drumherum rechnet setze() mit (Runde 82: vorher frustumCulled = false,
  // dann zeichnete three.js jeden Ärmel und jedes Hosenbein auch hinter einem und in jedem Schattenbild)
  geo.boundingSphere = new THREE.Sphere();
  mesh.userData.kugelJeBild = true; // (Prüfstand: Weglassen außerhalb des Bilds geprüft)
  mesh.castShadow = true;
  const t = new THREE.Vector3();
  const nn = new THREE.Vector3();
  const bb = new THREE.Vector3();
  const c = new THREE.Vector3();
  const kMin = new THREE.Vector3();
  const kMax = new THREE.Vector3();
  const ring = (zeile, r) => {
    for (let j = 0; j < spalten; j += 1) {
      const w = (j / rund) * Math.PI * 2;
      const cw = Math.cos(w);
      const sw = Math.sin(w);
      const nx = nn.x * cw + bb.x * sw;
      const ny = nn.y * cw + bb.y * sw;
      const nz = nn.z * cw + bb.z * sw;
      const o = (zeile * spalten + j) * 3;
      pos[o] = c.x + nx * r;
      pos[o + 1] = c.y + ny * r;
      pos[o + 2] = c.z + nz * r;
      nor[o] = nx;
      nor[o + 1] = ny;
      nor[o + 2] = nz;
    }
  };
  function setze() {
    const P = bein ? av.beinPunkte?.[seite] : av.armPunkte?.[seite];
    if (!P) {
      mesh.visible = false;
      return;
    }
    const r0 = av.gliedRadius ? av.gliedRadius(seite, bein) : bein ? 0.098 : 0.078;
    kMin.set(Infinity, Infinity, Infinity);
    kMax.set(-Infinity, -Infinity, -Infinity);
    let rMax = r0;
    for (let k = 0; k <= n; k += 1) {
      const tt = ab + ((bis - ab) * k) / n;
      punktAuf(P, tt, c);
      kMin.min(c);
      kMax.max(c);
      rMax = Math.max(rMax, r0 * dickF(k / n));
      punktAuf(P, Math.min(1, tt + 0.02), _a);
      punktAuf(P, Math.max(0, tt - 0.02), _b);
      t.subVectors(_a, _b);
      if (t.lengthSq() < 1e-10) t.set(0, -1, 0);
      t.normalize();
      if (k === 0) {
        // Startrahmen: an Beinen und Armen nach außen (Naht der Jeans an der Außenseite)
        nn.set(seite ? 1 : -1, 0, 0);
        if (Math.abs(nn.dot(t)) > 0.9) nn.set(0, 0, 1);
      }
      nn.addScaledVector(t, -nn.dot(t));
      if (nn.lengthSq() < 1e-10) nn.crossVectors(bb, t);
      nn.normalize();
      bb.crossVectors(t, nn);
      ring(k + 1, r0 * dickF(k / n));
      if (k === 0) ring(0, r0 * 0.98);
      if (k === n) ring(n + 2, r0 * 0.98);
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
    // Kugel: um die Ringmitten, plus der dickste Ring
    geo.boundingSphere.center.addVectors(kMin, kMax).multiplyScalar(0.5);
    geo.boundingSphere.radius = kMin.distanceTo(kMax) / 2 + rMax;
  }
  return { mesh, setze };
}

/** Leinwand → Textur (wiederholt, sRGB) */
function leinwand(b, h, malen) {
  const cv = document.createElement("canvas");
  cv.width = b;
  cv.height = h;
  malen(cv.getContext("2d"), b, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
/** kleiner Zufall mit Startwert (Muster sehen bei allen gleich aus) */
function zufall(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

// ── Muster (gemalt) ───────────────────────────────────────────────────────────────────────────────────────────────
const MUSTER = {
  /** Jeans: Köper-Schräglinien, helle Flecken, eine Naht */
  jeans: (hell = false) => (x, b, h) => {
    x.fillStyle = hell ? "#5a86c4" : "#2f4f86";
    x.fillRect(0, 0, b, h);
    const z = zufall(7);
    for (let i = 0; i < 900; i += 1) {
      x.fillStyle = `rgba(${hell ? "220,235,255" : "170,195,235"},${0.05 + z() * 0.1})`;
      x.fillRect(z() * b, z() * h, 2 + z() * 6, 1);
    }
    x.strokeStyle = "rgba(255,255,255,0.07)";
    x.lineWidth = 1;
    for (let i = -h; i < b; i += 4) {
      x.beginPath();
      x.moveTo(i, h);
      x.lineTo(i + h, 0);
      x.stroke();
    }
    // Naht (Außenseite, u = 0): doppelte gelbe Steppnaht
    x.strokeStyle = "#d9a441";
    x.setLineDash([6, 4]);
    x.lineWidth = 2;
    for (const u of [3, 9, b - 9, b - 3]) {
      x.beginPath();
      x.moveTo(u, 0);
      x.lineTo(u, h);
      x.stroke();
    }
    x.setLineDash([]);
  },
  hawaii: (x, b, h) => {
    x.fillStyle = "#14808a";
    x.fillRect(0, 0, b, h);
    const z = zufall(11);
    for (let i = 0; i < 22; i += 1) {
      // Palmblätter
      const px = z() * b;
      const py = z() * h;
      x.fillStyle = z() > 0.5 ? "#1f5a2c" : "#2f8a3a";
      x.beginPath();
      x.ellipse(px, py, 26, 8, z() * Math.PI, 0, Math.PI * 2);
      x.fill();
    }
    for (let i = 0; i < 16; i += 1) {
      // Hibiskus: fünf Blütenblätter und gelber Stempel
      const px = z() * b;
      const py = z() * h;
      const f = ["#ff4f6f", "#ff9a3c", "#ffe0f0"][i % 3];
      x.fillStyle = f;
      for (let k = 0; k < 5; k += 1) {
        const w = (k / 5) * Math.PI * 2 + i;
        x.beginPath();
        x.ellipse(px + Math.cos(w) * 9, py + Math.sin(w) * 9, 10, 6, w, 0, Math.PI * 2);
        x.fill();
      }
      x.fillStyle = "#ffe23a";
      x.beginPath();
      x.arc(px, py, 4, 0, Math.PI * 2);
      x.fill();
    }
  },
  /** Pailletten: Raster aus Plättchen mit Glanzpunkt */
  pailletten: (x, b, h) => {
    x.fillStyle = "#3a1a3e";
    x.fillRect(0, 0, b, h);
    const s = 10;
    for (let j = 0; j < h / s + 1; j += 1) {
      for (let i = 0; i < b / s + 1; i += 1) {
        const px = i * s + (j % 2 ? s / 2 : 0);
        const py = j * s;
        const g = x.createRadialGradient(px - 2, py - 2, 1, px, py, s * 0.62);
        g.addColorStop(0, "#fff2ff");
        g.addColorStop(0.35, "#ff6ad8");
        g.addColorStop(1, "#7a2a8a");
        x.fillStyle = g;
        x.beginPath();
        x.arc(px, py, s * 0.55, 0, Math.PI * 2);
        x.fill();
      }
    }
  },
  /** Funkeln für die Pailletten (Eigenleuchten): einzelne helle Punkte, sonst schwarz */
  funkeln: (x, b, h) => {
    x.fillStyle = "#000";
    x.fillRect(0, 0, b, h);
    const z = zufall(23);
    for (let i = 0; i < 70; i += 1) {
      const px = z() * b;
      const py = z() * h;
      const g = x.createRadialGradient(px, py, 0, px, py, 5);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(px - 5, py - 5, 10, 10);
    }
  },
  ringel: (x, b, h) => {
    const n = 8;
    for (let i = 0; i < n; i += 1) {
      x.fillStyle = i % 2 ? "#f4f1ea" : "#c8243c";
      x.fillRect(0, (i * h) / n, b, h / n + 1);
    }
  },
  /** Netz: schwarze Rauten, dazwischen durchsichtig (alphaTest) */
  netz: (x, b, h) => {
    x.clearRect(0, 0, b, h);
    x.strokeStyle = "#0c0b10";
    x.lineWidth = 3;
    for (let i = -h; i < b + h; i += 16) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i + h, h);
      x.stroke();
      x.beginPath();
      x.moveTo(i, h);
      x.lineTo(i + h, 0);
      x.stroke();
    }
  },
  rippe: (farbe) => (x, b, h) => {
    x.fillStyle = farbe;
    x.fillRect(0, 0, b, h);
    x.fillStyle = "rgba(0,0,0,0.08)";
    for (let i = 0; i < b; i += 6) x.fillRect(i, 0, 2, h);
  },
  palmen: (x, b, h) => {
    x.fillStyle = "#ff8a3c";
    x.fillRect(0, 0, b, h);
    const z = zufall(31);
    for (let i = 0; i < 9; i += 1) {
      const px = z() * b;
      const py = z() * h;
      x.strokeStyle = "#7a4a24";
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(px, py + 26);
      x.quadraticCurveTo(px + 6, py + 10, px, py);
      x.stroke();
      x.fillStyle = "#127a7a";
      for (let k = 0; k < 5; k += 1) {
        const w = -Math.PI / 2 + (k - 2) * 0.6;
        x.beginPath();
        x.ellipse(px + Math.cos(w) * 12, py + Math.sin(w) * 12, 14, 4, w, 0, Math.PI * 2);
        x.fill();
      }
    }
    x.fillStyle = "#ffe23a";
    for (let i = 0; i < 14; i += 1) {
      x.beginPath();
      x.arc(z() * b, z() * h, 3, 0, Math.PI * 2);
      x.fill();
    }
  },
  /**
   * Kniestrümpfe: weiß, oben drei Streifen in Pink und Türkis. Am Bein ist v = 0 am Knie und 1 am Knöchel; die
   * Leinwand steht dabei auf dem Kopf (oben auf der Leinwand = v 1) — die Streifen gehören also nach unten.
   */
  streifen: (x, b, h) => {
    x.fillStyle = "#f6f3ee";
    x.fillRect(0, 0, b, h);
    const f = ["#ff4fa3", "#19c8d3", "#ff4fa3"];
    f.forEach((farbe, i) => {
      x.fillStyle = farbe;
      x.fillRect(0, h * (0.9 - i * 0.12), b, h * 0.07);
    });
  },
  /** Tattoos: auf durchsichtigem Grund (u rundum, v entlang des Arms) */
  rosen: (x, b, h) => {
    x.clearRect(0, 0, b, h);
    const z = zufall(41);
    // Ranken
    x.strokeStyle = "#1b4a2a";
    x.lineWidth = 6;
    for (let i = 0; i < 3; i += 1) {
      x.beginPath();
      x.moveTo(z() * b, 0);
      for (let k = 1; k <= 8; k += 1) x.quadraticCurveTo(z() * b, (k - 0.5) * (h / 8), z() * b, k * (h / 8));
      x.stroke();
    }
    for (let i = 0; i < 6; i += 1) {
      const px = (0.15 + (i % 2) * 0.5 + z() * 0.2) * b;
      const py = (i + 0.5) * (h / 6);
      // Rose: Kreise in Rot mit dunkler Kontur
      x.fillStyle = "#c81e3a";
      x.strokeStyle = "#1a0a0e";
      x.lineWidth = 2;
      x.beginPath();
      x.arc(px, py, 30, 0, Math.PI * 2);
      x.fill();
      x.stroke();
      x.lineWidth = 3;
      x.beginPath();
      x.arc(px + 3, py - 2, 17, 0.4, Math.PI * 1.7);
      x.stroke();
      x.beginPath();
      x.arc(px - 2, py + 1, 8, 1.2, Math.PI * 2.2);
      x.stroke();
      x.fillStyle = "#2f7a3a";
      x.beginPath();
      x.ellipse(px + 38, py + 14, 18, 8, 0.6, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = "#1a0a0e";
    for (let i = 0; i < 6; i += 1) {
      const px = z() * b;
      const py = z() * h;
      x.beginPath();
      for (let k = 0; k < 10; k += 1) {
        const r = k % 2 ? 3 : 8;
        const w = (k / 10) * Math.PI * 2;
        x.lineTo(px + Math.cos(w) * r, py + Math.sin(w) * r);
      }
      x.fill();
    }
  },
  tribal: (x, b, h) => {
    x.clearRect(0, 0, b, h);
    x.fillStyle = "#0c0b10";
    for (let i = 0; i < 5; i += 1) {
      const y0 = (i / 5) * h;
      x.beginPath();
      x.moveTo(0, y0 + 10);
      x.bezierCurveTo(b * 0.3, y0 - 10, b * 0.55, y0 + 30, b, y0 + 6);
      x.lineTo(b, y0 + 18);
      x.bezierCurveTo(b * 0.6, y0 + 44, b * 0.35, y0 + 8, 0, y0 + 26);
      x.closePath();
      x.fill();
      // Dornen
      for (let k = 0; k < 4; k += 1) {
        const px = (k + 0.5) * (b / 4);
        x.beginPath();
        x.moveTo(px - 8, y0 + 22);
        x.lineTo(px, y0 + 52);
        x.lineTo(px + 8, y0 + 22);
        x.fill();
      }
    }
  },
};

/** Motiv der Partner-Shirts (9–12): Herzhälften oder Pfeile mit Spruch, auf durchsichtigem Grund */
function partnerMotiv(nr) {
  return (x, b, h) => {
    x.clearRect(0, 0, b, h);
    if (nr === 9 || nr === 10) {
      // ein Herz über die volle Breite; links (9) bzw. rechts (10) zur Hälfte — die gezackte Bruchkante in der Mitte
      // 9 = linke Hälfte des Herzens: steht man links (vom Gegenüber aus), liegt die Bruchkante auf der Seite zum
      // Partner hin (vom Gegenüber aus rechts, u groß); 10 = rechte Hälfte, Bruchkante links
      const cx = nr === 9 ? b * 0.78 : b * 0.22;
      x.save();
      x.beginPath();
      if (nr === 9) x.rect(0, 0, cx, h);
      else x.rect(cx, 0, b - cx, h);
      x.clip();
      const s = h * 0.42;
      x.translate(cx, h * 0.52);
      x.fillStyle = "#e8233f";
      x.beginPath();
      x.moveTo(0, s * 0.9);
      x.bezierCurveTo(-s * 1.6, -s * 0.2, -s * 0.7, -s * 1.3, 0, -s * 0.45);
      x.bezierCurveTo(s * 0.7, -s * 1.3, s * 1.6, -s * 0.2, 0, s * 0.9);
      x.fill();
      x.restore();
      // Bruchkante
      x.strokeStyle = "#ffffff";
      x.lineWidth = 5;
      x.beginPath();
      for (let k = 0; k <= 8; k += 1) x.lineTo(cx + (k % 2 ? 7 : -7), h * 0.1 + (k * h * 0.8) / 8);
      x.stroke();
    } else {
      // Pfeil mit Spruch: 11 zeigt zur linken Seite der Figur (+x, vom Gegenüber aus nach rechts), 12 zur rechten
      const rechts = nr === 11;
      x.fillStyle = "#ffe23a";
      x.font = `900 ${Math.round(h * 0.16)}px Gabarito, Arial, sans-serif`;
      x.textAlign = "center";
      x.fillText("ICH GEHÖR", b / 2, h * 0.28);
      x.fillText("ZU DEM DA", b / 2, h * 0.46);
      x.save();
      x.translate(b / 2, h * 0.7);
      if (!rechts) x.scale(-1, 1);
      x.beginPath();
      x.moveTo(-b * 0.32, -h * 0.06);
      x.lineTo(b * 0.16, -h * 0.06);
      x.lineTo(b * 0.16, -h * 0.15);
      x.lineTo(b * 0.34, 0);
      x.lineTo(b * 0.16, h * 0.15);
      x.lineTo(b * 0.16, h * 0.06);
      x.lineTo(-b * 0.32, h * 0.06);
      x.closePath();
      x.fill();
      x.restore();
    }
  };
}

/**
 * @param {object} h Helfer und Stand aus baueTeile: av, teile, R (Körper), hands, std, leucht, gold, teil, gruppe,
 *   kugel, laeufe, HOCH, tmpA, armHinauf, weg (Textur zum Aufräumen), dazu
 *   nachher: Liste von Funktionen, die beim Entsorgen laufen (Höhe der Figur zurücksetzen)
 */
export function baueKleidung(h) {
  const { av, teile, R, hands, std, leucht, gold, teil, gruppe, kugel, laeufe, HOCH, tmpA, armHinauf, weg, nachher } = h;
  const innen = av.innen;
  const textur = (b, hh, malen, wdh = [1, 1]) => {
    const t = leinwand(b, hh, malen);
    t.repeat.set(wdh[0], wdh[1]);
    weg(t);
    return t;
  };
  // Glieder: jedes Stück ein Schlauch an der Figur, jedes Bild nachgezogen
  const glieder = [];
  const glied = (opts) => {
    if (!innen) return null;
    const s = gliedStueck(av, opts);
    innen.add(s.mesh);
    h.dinge.push(s.mesh);
    h.geos.add(s.mesh.geometry);
    glieder.push(s);
    return s;
  };
  const beideArme = (opts) => [0, 1].forEach((seite) => glied({ ...opts, seite }));
  const beideBeine = (opts) => [0, 1].forEach((seite) => glied({ ...opts, seite, bein: true }));
  const schale = (opts, mat, eltern = R) => teil(rumpfSchale(opts), mat, gruppe(eltern));
  const stoff = (farbe, mehr = {}) => std(farbe, { roughness: 0.85, emissive: farbe, emissiveIntensity: 0.12, ...mehr });
  // eine kleine Fliege (Weste): zwei Dreiecke und ein Knoten, vorn am Hals
  const fliege = (y = 0.31) => {
    const z = koerperZ(y, 0.04);
    const halter = gruppe(R, 0, y, z);
    halter.rotation.x = -Math.atan2(y - G, z);
    const rot = std("#c8243c", { roughness: 0.5, emissive: "#c8243c", emissiveIntensity: 0.25 });
    for (const vx of [-1, 1]) {
      const f = teil(new THREE.ConeGeometry(0.07, 0.15, 4), rot, halter, vx * 0.08, 0, 0.02);
      f.rotation.z = vx * Math.PI / 2;
      f.scale.z = 0.45;
    }
    teil(new THREE.BoxGeometry(0.05, 0.055, 0.05), std("#9a1a2e", { roughness: 0.5 }), halter, 0, 0, 0.025);
  };
  const knoepfe = (ys, farbe, mehr = 0.03) => {
    const m = std(farbe, { roughness: 0.4 });
    for (const y of ys) teil(kugel(0.018, 8), m, R, 0, y, koerperZ(y, mehr));
  };
  const SEAT_UNTEN = -(G + RUMPF_R) - 0.02; // ganz unten an der Kapsel (Hose schließt dort)

  // ── Oberteil ──
  const ob = teile.oberteil || 0;
  if (ob) {
    const dick = 0.016;
    if (ob === 1) {
      // Hawaiihemd: offener Kragen (V), kurze Ärmel, drei Knöpfe
      const tex = textur(256, 256, MUSTER.hawaii, [3, 1.4]);
      const m = std("#ffffff", { map: tex, roughness: 0.75, side: THREE.DoubleSide, emissive: "#14808a", emissiveIntensity: 0.12 });
      schale({ dick, oben: (phi) => 0.39 - 0.25 * Math.max(0, 1 - Math.abs(phi) / 0.42), unten: -0.24 }, m);
      const armTex = textur(256, 256, MUSTER.hawaii, [1, 0.5]);
      beideArme({ ab: 0, bis: 0.3, dick: 1.55, material: std("#ffffff", { map: armTex, roughness: 0.75, emissive: "#14808a", emissiveIntensity: 0.12 }) });
      knoepfe([0.08, -0.04, -0.15], "#f6f3ee", dick + 0.012);
    } else if (ob === 2) {
      // Pailletten-Top: tiefer Ausschnitt; funkelt im Licht, auf den Schlag stärker
      const tex = textur(256, 256, MUSTER.pailletten, [4, 2]);
      const funk = textur(256, 256, MUSTER.funkeln, [2, 1]);
      const m = std("#ffffff", { map: tex, metalness: 0.65, roughness: 0.28, emissive: "#ff8ae6", emissiveMap: funk, emissiveIntensity: 0.6 });
      schale({ dick, oben: (phi) => 0.39 - 0.12 * Math.max(0, Math.cos(phi)) ** 2, unten: -0.14 }, m);
      laeufe.push((time, dt, ctx) => {
        funk.offset.set(Math.floor(time * 5) * 0.137, Math.floor(time * 5) * 0.291);
        m.emissiveIntensity = 0.45 + (ctx.kick || 0) * 1.2;
      });
    } else if (ob === 3 || ob === 4) {
      // Hoodie: Bauchtasche, Kordeln, Bündchen; Kapuze ab (Wulst im Nacken) oder auf (über dem Kopf)
      const farbe = "#7d6aa8";
      const dunkel = "#5d4c86";
      const tex = textur(64, 64, MUSTER.rippe(farbe), [8, 1]);
      const m = std("#ffffff", { map: tex, roughness: 0.95, emissive: farbe, emissiveIntensity: 0.14 });
      const md = stoff(dunkel);
      schale({ dick: 0.02, oben: 0.39, unten: -0.22 }, m);
      schale({ dick: 0.028, oben: -0.2, unten: -0.28 }, md); // Bund
      schale({ dick: 0.032, phiA: -0.62, phiB: 0.62, oben: -0.02, unten: -0.2, nPhi: 16, nY: 6 }, md); // Bauchtasche
      const kordel = stoff("#f4f1ea");
      for (const vx of [-0.07, 0.07]) {
        const k = teil(new THREE.CapsuleGeometry(0.011, 0.13, 3, 6), kordel, R, vx, 0.26, koerperZ(0.26, 0.04));
        k.rotation.x = -0.5;
      }
      beideArme({ ab: 0, bis: 0.72, dick: 1.42, material: m });
      beideArme({ ab: 0.7, bis: 0.78, dick: 1.36, material: md }); // Bündchen
      if (ob === 3) {
        const wulst = teil(new THREE.TorusGeometry(0.3, 0.075, 8, 22, Math.PI * 1.1), md, R, 0, 0.36, -0.02);
        wulst.rotation.x = Math.PI / 2;
        wulst.rotation.z = Math.PI * 0.95;
        wulst.scale.set(1, 1.15, 0.8);
      } else {
        // Kapuze auf: Schale um Hinterkopf und Oberkopf, vorn offen ums Gesicht
        const kap = new THREE.SphereGeometry(0.5, 26, 16, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, Math.PI * 0.8);
        teil(kap, std(farbe, { roughness: 0.95, side: THREE.DoubleSide, emissive: farbe, emissiveIntensity: 0.14 }), gruppe(h.K), 0, 0.0, -0.02);
      }
    } else if (ob === 5) {
      // Tanktop: weiß gerippt, tiefer Ausschnitt vorn und hinten
      const tex = textur(64, 64, MUSTER.rippe("#f4f1ea"), [10, 1]);
      const m = std("#ffffff", { map: tex, roughness: 0.9, emissive: "#d8d4cc", emissiveIntensity: 0.2 });
      schale({ dick, oben: (phi) => 0.39 - 0.15 * Math.max(0, Math.cos(phi)) ** 2 - 0.08 * Math.max(0, -Math.cos(phi)) ** 2, unten: -0.22 }, m);
    } else if (ob === 6) {
      // Netzshirt: schwarzes Netz, die Farbe des Blobs scheint durch
      const tex = textur(128, 128, MUSTER.netz, [10, 4]);
      const m = std("#ffffff", { map: tex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 });
      schale({ dick: 0.014, oben: 0.39, unten: -0.22 }, m);
      const armTex = textur(128, 128, MUSTER.netz, [3, 2]);
      beideArme({ ab: 0, bis: 0.32, dick: 1.25, material: std("#ffffff", { map: armTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 }) });
    } else if (ob === 7) {
      // Weste mit Fliege über weißem Hemd mit langen Ärmeln
      const hemd = stoff("#f4f1ea", { emissiveIntensity: 0.22 });
      schale({ dick, oben: 0.39, unten: -0.2 }, hemd);
      beideArme({ ab: 0, bis: 0.76, dick: 1.32, material: hemd });
      const weste = std("#1d1b26", { roughness: 0.55, emissive: "#1d1b26", emissiveIntensity: 0.2 });
      schale({ dick: 0.038, oben: (phi) => 0.38 - 0.3 * Math.max(0, 1 - Math.abs(phi) / 0.62), unten: (phi) => -0.24 - 0.06 * Math.max(0, 1 - Math.abs(phi) / 0.5) }, weste);
      knoepfe([0.04, -0.05, -0.14], "#c9ced8", 0.05);
      fliege(0.31);
    } else if (ob === 8) {
      // Ringelshirt (Pirat): rot-weiß, Dreiviertelärmel
      const tex = textur(32, 128, MUSTER.ringel, [1, 2.2]);
      const m = std("#ffffff", { map: tex, roughness: 0.85, emissive: "#ffffff", emissiveIntensity: 0.08 });
      schale({ dick, oben: (phi) => 0.39 - 0.06 * Math.max(0, Math.cos(phi)) ** 2, unten: -0.22 }, m);
      const armTex = textur(32, 128, MUSTER.ringel, [1, 1.6]);
      beideArme({ ab: 0, bis: 0.55, dick: 1.38, material: std("#ffffff", { map: armTex, roughness: 0.85, emissive: "#ffffff", emissiveIntensity: 0.08 }) });
    } else if (ob >= 9 && ob <= 12) {
      // Partner-Shirt: Grundfarbe, darauf das Motiv; leuchtet, wenn die passende Hälfte nah ist (ctx.partner)
      const herz = ob <= 10;
      const grund = stoff(herz ? "#f4f1ea" : "#16151c", { emissiveIntensity: herz ? 0.2 : 0.1 });
      schale({ dick, oben: 0.39, unten: -0.22 }, grund);
      beideArme({ ab: 0, bis: 0.28, dick: 1.4, material: grund });
      const tex = textur(256, 192, partnerMotiv(ob));
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      const motiv = std("#ffffff", { map: tex, transparent: true, alphaTest: 0.05, roughness: 0.6, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.15, polygonOffset: true, polygonOffsetFactor: -2 });
      schale({ dick: 0.03, phiA: -0.78, phiB: 0.78, oben: 0.27, unten: -0.12, nPhi: 20, nY: 8 }, motiv);
      let glanz = 0;
      laeufe.push((time, dt, ctx) => {
        glanz += ((ctx.partner ? 1 : 0) - glanz) * Math.min(1, dt * 4);
        motiv.emissiveIntensity = 0.15 + glanz * (1.1 + Math.sin(time * 5) * 0.25);
      });
    }
  }

  // ── Jacke ──
  const ja = teile.jacke || 0;
  if (ja) {
    if (ja === 1) {
      // Lederjacke: offen, Reißverschlüsse an den Kanten, Kragen mit Nieten
      const leder = std("#121116", { roughness: 0.28, metalness: 0.25, emissive: "#1a1820", emissiveIntensity: 0.3, side: THREE.DoubleSide });
      schale({ dick: 0.054, phiA: 0.28, phiB: Math.PI * 2 - 0.28, oben: 0.39, unten: -0.32 }, leder);
      const silber = std("#c9ced8", { metalness: 0.85, roughness: 0.25, emissive: "#4a4f58", emissiveIntensity: 0.4 });
      for (const [a, b] of [[0.28, 0.33], [Math.PI * 2 - 0.33, Math.PI * 2 - 0.28]]) schale({ dick: 0.058, phiA: a, phiB: b, oben: 0.36, unten: -0.31, nPhi: 2, nY: 10 }, silber);
      // Kragen: Bogen hinten herum, vorn offen (Bogen in der Ebene des Torus ab Winkel a0: x = r·cos a, z = r·sin a)
      const kragen = teil(new THREE.TorusGeometry(0.33, 0.045, 6, 24, Math.PI * 2 - 1.0), leder, R, 0, 0.37, 0);
      kragen.rotation.x = Math.PI / 2;
      kragen.rotation.z = Math.PI / 2 + 0.5;
      for (let i = 0; i < 7; i += 1) {
        const phi = 0.7 + (i / 6) * (Math.PI * 2 - 1.4);
        teil(new THREE.ConeGeometry(0.016, 0.03, 6), silber, R, Math.sin(phi) * 0.33, 0.42, Math.cos(phi) * 0.33);
      }
      beideArme({ ab: 0, bis: 0.77, dick: 1.62, material: leder });
    } else if (ja === 2) {
      // Bomberjacke: olivgrün, Bündchen an Kragen, Saum und Ärmeln, Reißverschluss vorn, Futter orange am Kragen
      const oliv = std("#56603a", { roughness: 0.55, emissive: "#3a4226", emissiveIntensity: 0.3 });
      const bund = std("#2c3020", { roughness: 0.9, map: textur(64, 64, MUSTER.rippe("#2c3020"), [12, 1]) });
      schale({ dick: 0.056, oben: 0.37, unten: -0.24 }, oliv);
      schale({ dick: 0.064, oben: -0.22, unten: -0.31 }, bund);
      const kragen = teil(new THREE.TorusGeometry(0.31, 0.04, 6, 26), bund, R, 0, 0.385, 0);
      kragen.rotation.x = Math.PI / 2;
      teil(new THREE.TorusGeometry(0.29, 0.012, 6, 26), stoff("#ff7a1a", { emissiveIntensity: 0.4 }), R, 0, 0.4, 0).rotation.x = Math.PI / 2;
      schale({ dick: 0.06, phiA: -0.025, phiB: 0.025, oben: 0.36, unten: -0.24, nPhi: 2, nY: 10 }, std("#c9ced8", { metalness: 0.8, roughness: 0.3 }));
      beideArme({ ab: 0, bis: 0.72, dick: 1.7, material: oliv });
      beideArme({ ab: 0.7, bis: 0.79, dick: 1.48, material: bund });
    } else if (ja === 3) {
      // Smoking: weißes Hemd, schwarzes Sakko mit V und glänzendem Revers, weiße Manschetten (Fliege: Platz „Hals“)
      const hemd = stoff("#f4f1ea", { emissiveIntensity: 0.22 });
      if (!ob) schale({ dick: 0.016, oben: 0.39, unten: -0.2 }, hemd);
      const v = (phi) => 0.38 - 0.42 * Math.max(0, 1 - Math.abs(phi) / 0.56);
      const sakko = std("#15141a", { roughness: 0.5, emissive: "#15141a", emissiveIntensity: 0.25, side: THREE.DoubleSide });
      schale({ dick: 0.054, oben: v, unten: -0.34 }, sakko);
      const satin = std("#26242e", { roughness: 0.12, metalness: 0.35, emissive: "#2a2733", emissiveIntensity: 0.35 });
      for (const s of [-1, 1]) {
        const a = s > 0 ? 0.04 : -0.62;
        const b = s > 0 ? 0.62 : -0.04;
        schale({ dick: 0.06, phiA: a, phiB: b, oben: v, unten: (phi) => v(phi) - 0.09, nPhi: 14, nY: 3 }, satin);
      }
      knoepfe([-0.1, -0.2], "#0a0a0e", 0.068);
      beideArme({ ab: 0, bis: 0.76, dick: 1.6, material: sakko });
      beideArme({ ab: 0.74, bis: 0.8, dick: 1.4, material: hemd });
    }
  }

  // ── Gürtel und Tasche ──
  const gu = teile.guertel || 0;
  if (gu) {
    const band = gu === 1 ? std("#5a3418", { roughness: 0.55 }) : gu === 2 ? std("#121116", { roughness: 0.35, metalness: 0.2 }) : std("#2a2a34", { roughness: 0.8 });
    schale({ dick: 0.046, oben: gu === 3 ? -0.05 : -0.035, unten: gu === 3 ? -0.08 : -0.105 }, band);
    if (gu === 1) {
      // Cowboy: große ovale Goldschnalle mit Stern
      const z = koerperZ(-0.07, 0.07);
      const schnalle = teil(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 24), gold(), R, 0, -0.07, z);
      schnalle.rotation.x = Math.PI / 2;
      schnalle.scale.set(1.35, 1, 1);
      const stern = new THREE.Shape();
      for (let i = 0; i < 10; i += 1) {
        const r = i % 2 ? 0.018 : 0.042;
        const w = Math.PI / 2 + (i * Math.PI) / 5;
        if (i) stern.lineTo(Math.cos(w) * r, Math.sin(w) * r);
        else stern.moveTo(Math.cos(w) * r, Math.sin(w) * r);
      }
      teil(new THREE.ShapeGeometry(stern), std("#8a5a1a", { roughness: 0.4, metalness: 0.5 }), R, 0, -0.07, z + 0.012);
    } else if (gu === 2) {
      // Nieten rundum, silberne Schnalle
      const silber = std("#d8dde6", { metalness: 0.85, roughness: 0.22, emissive: "#4a4f58", emissiveIntensity: 0.45 });
      const nach = new THREE.Vector3();
      for (let i = 0; i < 18; i += 1) {
        const w = (i / 18) * Math.PI * 2 + 0.2;
        const r = RUMPF_R + 0.056;
        const n = teil(new THREE.ConeGeometry(0.014, 0.03, 6), silber, R, Math.sin(w) * r, -0.07, Math.cos(w) * r);
        n.quaternion.setFromUnitVectors(HOCH, nach.set(Math.sin(w), 0, Math.cos(w))); // Spitze nach außen
      }
      const z = koerperZ(-0.07, 0.06);
      teil(new THREE.TorusGeometry(0.04, 0.009, 6, 4), silber, R, 0, -0.07, z).rotation.z = Math.PI / 4;
    } else {
      // Bauchtasche: bunte Tasche vorn, pinker Reißverschluss
      const z = koerperZ(-0.15, 0.1);
      const tasche = teil(kugel(1, 18), std("#19b8b0", { roughness: 0.6, emissive: "#0f6e6a", emissiveIntensity: 0.3 }), R, 0, -0.15, z);
      tasche.scale.set(0.2, 0.095, 0.075);
      const zipp = teil(new THREE.TorusGeometry(0.2, 0.008, 4, 20, Math.PI * 0.8), std("#ff4fa3", { emissive: "#ff4fa3", emissiveIntensity: 0.4 }), R, 0, -0.15 - 0.01, z + 0.01);
      zipp.scale.set(0.95, 0.38, 1);
      zipp.rotation.z = Math.PI * 0.1;
    }
  }

  // ── Hose ──
  const be = teile.beine || 0;
  if (be) {
    let m;
    let dick = 1.32;
    let bis = 1;
    if (be === 1 || be === 4) {
      const tex = textur(128, 128, MUSTER.jeans(be === 4), [1, be === 4 ? 0.6 : 2]);
      m = std("#ffffff", { map: tex, roughness: 0.9, emissive: be === 4 ? "#3a5a8a" : "#1f3560", emissiveIntensity: 0.18 });
      dick = be === 4 ? 1.48 : 1.36;
      bis = be === 4 ? 0.18 : 1;
    } else if (be === 2) {
      m = std("#ffffff", { map: textur(64, 64, MUSTER.rippe("#7d828c"), [6, 1]), roughness: 0.95, emissive: "#5a5e68", emissiveIntensity: 0.2 });
      dick = (t) => (t > 0.86 ? 1.22 : 1.52);
    } else if (be === 3) {
      m = std("#141317", { roughness: 0.22, metalness: 0.35, emissive: "#1c1a22", emissiveIntensity: 0.3 });
      dick = 1.28;
    } else if (be === 5) {
      m = std("#ffffff", { map: textur(256, 256, MUSTER.palmen, [1.5, 0.8]), roughness: 0.8, emissive: "#7a3a14", emissiveIntensity: 0.15 });
      dick = 1.62;
      bis = 0.45;
    } else {
      m = std("#17161c", { roughness: 0.5, emissive: "#17161c", emissiveIntensity: 0.25 });
      dick = 1.32;
    }
    // Sitzteil: untere Hälfte des Körpers bis zum Bund
    schale({ dick: 0.03, oben: be === 4 ? -0.05 : -0.02, unten: SEAT_UNTEN }, be === 1 || be === 4 || be === 5 ? std("#ffffff", { map: m.map, roughness: 0.9, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity }) : m);
    beideBeine({ ab: 0, bis, dick, material: m });
    if (be === 1) beideBeine({ ab: 0.9, bis: 1, dick: 1.48, material: std("#ffffff", { map: textur(128, 128, MUSTER.jeans(true), [1, 0.3]), roughness: 0.9 }) }); // umgeschlagen
    if (be === 2) beideBeine({ ab: 0.88, bis: 1, dick: 1.28, material: std("#5e626c", { roughness: 0.95 }) }); // Bündchen
    if (be === 4) beideBeine({ ab: 0.16, bis: 0.2, dick: 1.5, material: std("#dfe8f4", { roughness: 1 }) }); // Fransen
  }

  // ── Strümpfe ──
  const st = teile.struempfe || 0;
  if (st === 1) {
    const tex = textur(128, 128, MUSTER.netz, [6, 7]);
    const m = std("#ffffff", { map: tex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 });
    beideBeine({ ab: 0, bis: 1, dick: 1.05, material: m });
    const seatTex = textur(128, 128, MUSTER.netz, [16, 3]);
    schale({ dick: 0.012, oben: -0.1, unten: SEAT_UNTEN }, std("#ffffff", { map: seatTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 }));
  } else if (st === 2) {
    const tex = textur(32, 128, MUSTER.streifen, [1, 1]);
    tex.wrapT = THREE.ClampToEdgeWrapping;
    beideBeine({ ab: 0.52, bis: 1, dick: 1.09, material: std("#ffffff", { map: tex, roughness: 0.9, emissive: "#d8d4cc", emissiveIntensity: 0.2 }) });
  }

  // ── Schuhe ──
  const sc = teile.schuhe || 0;
  if (sc && av.fuesse) {
    baueSchuhe({ ...h, sc, glied, beideBeine, stoff });
  }

  // ── Handschuhe ──
  const hs = teile.handschuhe || 0;
  if (hs) {
    hands.forEach((hand, i) => {
      const farbe = hs === 1 ? "#141317" : hs === 2 ? (i ? "#ff3fd0" : "#39ff14") : "#f6f4ee";
      const m = hs === 1 ? std(farbe, { roughness: 0.3, metalness: 0.2, emissive: "#1c1a22", emissiveIntensity: 0.3 }) : hs === 2 ? std(farbe, { emissive: farbe, emissiveIntensity: 0.9, roughness: 0.6 }) : std(farbe, { emissive: "#d8dde6", emissiveIntensity: 0.3, roughness: 0.8 });
      teil(kugel(0.152, 16), m, gruppe(hand));
      glied({ seite: i, ab: hs === 3 ? 0.42 : 0.72, bis: 0.84, dick: hs === 3 ? 1.14 : 1.32, material: m });
    });
  }

  // ── Schmuck an den Händen (wie Schweißbänder zur Schulter ausgerichtet) ──
  const sm = teile.schmuck || 0;
  if (sm) {
    const g2 = gold();
    hands.forEach((hand, i) => {
      if (sm === 2 && i === 0) return; // die Uhr nur links
      const g = gruppe(hand);
      if (sm === 1) {
        // zwei Ringe vorn um die Faust, je ein Stein
        for (const [y, r, f] of [[-0.075, 0.12, "#e8233f"], [-0.108, 0.094, "#2fd07a"]]) {
          teil(new THREE.TorusGeometry(r, 0.016, 6, 22), g2, g, 0, y, 0).rotation.x = Math.PI / 2;
          teil(new THREE.OctahedronGeometry(0.024), leucht(f), g, 0, y, r + 0.012);
        }
      } else if (sm === 2) {
        teil(new THREE.TorusGeometry(0.098, 0.02, 6, 22), g2, g, 0, 0.17, 0).rotation.x = Math.PI / 2;
        const zb = teil(new THREE.CylinderGeometry(0.052, 0.052, 0.022, 20), g2, g, 0, 0.17, 0.104);
        zb.rotation.x = Math.PI / 2;
        teil(new THREE.CircleGeometry(0.042, 20), leucht("#f6f4ee"), g, 0, 0.17, 0.116);
        teil(new THREE.BoxGeometry(0.006, 0.032, 0.004), leucht("#14121a"), g, 0, 0.182, 0.118);
        teil(new THREE.BoxGeometry(0.024, 0.005, 0.004), leucht("#14121a"), g, 0.01, 0.17, 0.118);
      } else {
        // Handkette: Kette ums Handgelenk, über den Handrücken zu einem Ring vorn, Stein in der Mitte
        teil(new THREE.TorusGeometry(0.1, 0.009, 5, 22), g2, g, 0, 0.15, 0).rotation.x = Math.PI / 2;
        teil(new THREE.TorusGeometry(0.09, 0.008, 5, 20), g2, g, 0, -0.1, 0).rotation.x = Math.PI / 2;
        const kette = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.15, 0.1), new THREE.Vector3(0, 0.03, 0.15), new THREE.Vector3(0, -0.1, 0.09)]);
        teil(new THREE.TubeGeometry(kette, 12, 0.006, 4), g2, g);
        teil(new THREE.OctahedronGeometry(0.028), leucht("#9fe8ff"), g, 0, 0.03, 0.155);
      }
      laeufe.push(() => {
        armHinauf(i, tmpA);
        g.quaternion.setFromUnitVectors(HOCH, tmpA);
      });
    });
  }

  // ── Tattoo-Ärmel ──
  const ta = teile.tattoo || 0;
  if (ta) {
    const tex = textur(256, 512, ta === 1 ? MUSTER.rosen : MUSTER.tribal, [1, 1]);
    const m = std("#ffffff", { map: tex, transparent: true, alphaTest: 0.35, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
    beideArme({ ab: 0.04, bis: 0.7, dick: 1.03, material: m });
  }

  // Glieder jedes Bild auf das Skelett legen (baueTeile ruft update nach av.update)
  if (glieder.length) laeufe.push(() => { for (const s of glieder) s.setze(); });
  void nachher;
}

/**
 * Schuhe: jedes Bild an Lage, Drehung und Größe des Fußes (blobRig.js fuesse — der Fuß ist eine gestauchte Kugel,
 * Zehen nach +z). Gebaut in echten Maßen aus den Halbachsen des Fußes. Sohlen und Absätze heben die ganze Figur um
 * ihre Höhe an (nur im Stand — im Sitzen nicht); mit High Heels wackelt man beim Gehen leicht.
 */
function baueSchuhe(h) {
  const { av, sc, std, leucht, teil, laeufe, glied, nachher, dinge } = h;
  const innen = av.innen;
  // Farben und Formen je Schuh
  const ART = {
    1: { farbe: "#f4f2ee", sohle: "#ffffff", hoch: 0.035, sneaker: true, akzent: "#19c8d3" },
    2: { farbe: "#16151b", sohle: "#f4f2ee", hoch: 0.035, sneaker: true, akzent: "#ff4fa3" },
    3: { farbe: "#e8ff3a", sohle: "#ff3fd0", hoch: 0.04, sneaker: true, akzent: "#ff3fd0", leuchtSohle: true },
    4: { farbe: "#121116", sohle: "#121116", hoch: 0.13, lack: true, schaft: [0.6, 1.66] },
    5: { farbe: "#f6f4ee", sohle: "#d8d4cc", hoch: 0.045, schaft: [0.5, 1.6] },
    6: { farbe: "#d6182e", sohle: "#1a0a0e", hoch: 0.11, absatz: true, lack: true },
    7: { farbe: "#121116", sohle: "#d6182e", hoch: 0.11, absatz: true, lack: true },
    8: { farbe: "#7a4a24", sohle: "#3a2010", hoch: 0.05, schaft: [0.58, 1.62], spitz: true },
    9: { farbe: "#5a3418", sohle: "#2a180c", hoch: 0.04, schaft: [0.4, 1.62], stulpe: true },
    10: { farbe: "#0e0d12", sohle: "#0e0d12", hoch: 0.025, lack: true },
    11: { farbe: "#ff4fa3", sohle: "#19c8d3", hoch: 0.02, flipflop: true },
  }[sc];
  if (!ART) return;
  const lack = ART.lack ? { roughness: 0.12, metalness: 0.3, emissive: ART.farbe, emissiveIntensity: 0.25 } : { roughness: 0.7, emissive: ART.farbe, emissiveIntensity: 0.15 };
  const oben = std(ART.farbe, lack);
  const sohleM = ART.leuchtSohle ? leucht(ART.sohle) : std(ART.sohle, { roughness: 0.8, emissive: ART.sohle, emissiveIntensity: 0.12 });
  const halter = av.fuesse.map((fuss) => {
    const g = new THREE.Group();
    innen.add(g);
    dinge.push(g);
    const fx = fuss.scale.x;
    const fy = fuss.scale.y;
    const fz = fuss.scale.z * (ART.spitz ? 1.12 : 1);
    if (!ART.flipflop) {
      // Schaft des Schuhs: Kugel etwas größer als der Fuß; Pumps sind oben offen (nur die untere Hälfte und die Spitze)
      const geo = ART.absatz ? new THREE.SphereGeometry(1, 22, 14, 0, Math.PI * 2, Math.PI * 0.38, Math.PI * 0.62) : new THREE.SphereGeometry(1, 22, 14);
      const s = teil(geo, ART.absatz ? std(ART.farbe, { ...lack, side: THREE.DoubleSide }) : oben, g);
      s.scale.set(fx * 1.13, fy * 1.16, fz * 1.1);
      if (ART.spitz) s.position.z = fz * 0.06;
    }
    // Sohle: flacher Zylinder unter dem Fuß (bei Plateau dick), vorn und hinten rund
    const flach = ART.absatz ? 0.035 : ART.hoch;
    // (Pumps: die flache Sohle nur unter dem Ballen, hinten bleibt der Bogen bis zum Absatz frei)
    const sohle = teil(new THREE.CylinderGeometry(1, 1, 1, 24), sohleM, g, 0, -fy - flach / 2 + 0.012, ART.absatz ? fz * 0.45 : 0);
    sohle.scale.set(fx * 1.1, flach + 0.012, ART.absatz ? fz * 0.55 : fz * 1.08);
    if (ART.absatz) {
      // Plateau unter den Zehen und dünner Absatz hinten bis zum Boden: dazwischen der Bogen
      const vorn = teil(new THREE.CylinderGeometry(1, 1, 1, 20), sohleM, g, 0, -fy - ART.hoch / 2 + 0.01, fz * 0.5);
      vorn.scale.set(fx * 0.98, ART.hoch, fz * 0.45);
      // (gut sichtbar dick: von der Seite muss man den Absatz als Absatz erkennen)
      teil(new THREE.CylinderGeometry(0.042, 0.02, ART.hoch, 12), sohleM, g, 0, -fy - ART.hoch / 2 + 0.01, -fz * 0.8);
      // Riemchen über den Spann
      const riemen = teil(new THREE.TorusGeometry(1, 0.06, 6, 22, Math.PI), oben, g, 0, -fy * 0.1, -fz * 0.15);
      riemen.scale.set(fx * 1.12, fy * 1.15, 1);
    }
    if (ART.sneaker) {
      // Schnürung: drei Querstreifen oben auf dem Spann, ein Streifen an der Seite
      const senkel = std("#fdfcf8", { emissive: "#fdfcf8", emissiveIntensity: 0.25 });
      for (let k = 0; k < 3; k += 1) {
        const z = fz * (0.05 + k * 0.22);
        const y = fy * 1.16 * Math.sqrt(Math.max(0, 1 - (z / (fz * 1.1)) ** 2));
        const q = teil(new THREE.BoxGeometry(fx * 0.8, 0.012, 0.018), senkel, g, 0, y - 0.004, z);
        q.rotation.x = -Math.atan2(z / (fz * 1.1), 1) * 0.8;
      }
      for (const vx of [-1, 1]) {
        const streifen = teil(new THREE.BoxGeometry(0.008, 0.026, fz * 0.9), std(ART.akzent, { emissive: ART.akzent, emissiveIntensity: 0.4 }), g, vx * fx * 1.135, -fy * 0.15, -fz * 0.05);
        streifen.rotation.x = -0.25;
      }
    }
    if (ART.flipflop) {
      // Flip-Flop: nur Sohle und ein Y-Riemen von der Zehe zu den Seiten
      const r = std(ART.farbe, { emissive: ART.farbe, emissiveIntensity: 0.35 });
      for (const vx of [-1, 1]) {
        const kurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -fy * 0.6, fz * 0.75), new THREE.Vector3(vx * fx * 0.6, fy * 0.35, fz * 0.1), new THREE.Vector3(vx * fx * 1.02, -fy * 0.75, -fz * 0.1)]);
        teil(new THREE.TubeGeometry(kurve, 10, 0.014, 5), r, g);
      }
    }
    return { g, fuss };
  });
  // Stiefelschaft: am Bein entlang (folgt dem Skelett), bei Stulpenstiefeln oben ein weiter Umschlag
  if (ART.schaft) {
    for (const seite of [0, 1]) {
      glied({ seite, bein: true, ab: ART.schaft[0], bis: 1, dick: ART.schaft[1], material: oben });
      if (ART.stulpe) glied({ seite, bein: true, ab: ART.schaft[0] - 0.03, bis: ART.schaft[0] + 0.09, dick: (t) => 2.0 - t * 0.3, material: std("#7a4a24", { roughness: 0.75, emissive: "#3a2010", emissiveIntensity: 0.2 }) });
    }
  }
  // jedes Bild: an den Fuß, die Figur um die Sohle anheben, mit Absätzen beim Gehen etwas wackeln
  let gesetztY = null;
  let gesetztZ = null;
  let hub = 0;
  let wackel = 0;
  laeufe.push((time, dt, ctx) => {
    for (const { g, fuss } of halter) {
      g.position.copy(fuss.position);
      g.quaternion.copy(fuss.quaternion);
      g.visible = fuss.visible !== false;
    }
    // (update der Figur setzt die Gruppe jedes Bild neu — war sie seitdem unverändert, ist der alte Hub noch drin)
    if (gesetztY !== null && innen.position.y === gesetztY) innen.position.y -= hub;
    if (gesetztZ !== null && innen.rotation.z === gesetztZ) innen.rotation.z -= wackel;
    hub = Math.max(0, ART.hoch - 0.012) * (1 - (av.sitzGewicht || 0));
    innen.position.y += hub;
    gesetztY = innen.position.y;
    wackel = ART.absatz && ctx.geht ? Math.sin(time * 7.3) * 0.045 + Math.sin(time * 12.9) * 0.02 : 0;
    innen.rotation.z += wackel;
    gesetztZ = innen.rotation.z;
  });
  nachher.push(() => {
    if (gesetztY !== null && innen.position.y === gesetztY) innen.position.y -= hub;
    if (gesetztZ !== null && innen.rotation.z === gesetztZ) innen.rotation.z -= wackel;
  });
}
