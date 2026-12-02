// scene/themen.js — der Raum-Baukasten: Jedes Spiel hat seinen eigenen Raum. Ein Thema legt fest, wie der Raum
// aussieht (Boden, Teppich, Tapete, Holz, Licht), welche Möbel des Wohnzimmers dort stehen (Sofa, Umkleide, Regal) und
// was nur dieser Raum hat (deko). raum.js baut daraus das Zimmer; die Hülle (Wände, Fenster, Tisch, Tür, Türenwand zu
// den anderen Räumen, Snacktisch) ist überall dieselbe.
//
// Neuer Raum = ein Eintrag in THEMEN (Schlüssel = Spiel-ID aus spiele.js). `deko(b)` bekommt den Baukasten von raum.js
// ({ root, hoch, mesh, mat, tex, low, BODEN, RAUM }; hoch = Gruppe für alles unter der Decke, siehe raum.js) und gibt zusätzliche Hindernisse zurück ({ kreise, rechtecke }, schon
// ohne Blob-Radius — den zählt raum.js dazu).
import * as THREE from "three";

function zufall(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

// ── Maler für Boden, Teppich und Tapete ─────────────────────────────────────────────────────

/** Holzdielen in einem Grundton [r, g, b]. */
export function dielenMaler([r0, g0, b0]) {
  return (ctx, w, h) => {
    const rnd = zufall(11);
    const reihen = 8;
    const rh = h / reihen;
    for (let r = 0; r < reihen; r += 1) {
      let x = -rnd() * 200;
      while (x < w) {
        const len = 160 + rnd() * 220;
        const t = rnd();
        ctx.fillStyle = `rgb(${Math.round(r0 + t * 34)}, ${Math.round(g0 + t * 22)}, ${Math.round(b0 + t * 14)})`;
        ctx.fillRect(x, r * rh, len, rh);
        // Maserung
        ctx.strokeStyle = "rgba(60, 34, 18, 0.18)";
        ctx.lineWidth = 1;
        for (let k = 0; k < 4; k += 1) {
          const y = r * rh + 4 + rnd() * (rh - 8);
          ctx.beginPath();
          ctx.moveTo(x + 4, y);
          ctx.bezierCurveTo(x + len * 0.3, y + rnd() * 6 - 3, x + len * 0.7, y + rnd() * 6 - 3, x + len - 4, y);
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(40, 22, 12, 0.55)";
        ctx.fillRect(x, r * rh, 2, rh);
        x += len;
      }
      ctx.fillStyle = "rgba(40, 22, 12, 0.6)";
      ctx.fillRect(0, r * rh, w, 2);
    }
  };
}

/** Schachbrett-Fliesen in zwei Farben mit dunkler Fuge. */
export function fliesenMaler(a, b) {
  return (ctx, w, h) => {
    const rnd = zufall(7);
    const n = 4;
    const s = w / n;
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        ctx.fillStyle = (x + y) % 2 ? a : b;
        ctx.fillRect(x * s, y * s, s, s);
        ctx.fillStyle = `rgba(0, 0, 0, ${rnd() * 0.07})`;
        ctx.fillRect(x * s, y * s, s, s);
      }
    }
    ctx.fillStyle = "rgba(30, 22, 18, 0.55)";
    for (let i = 0; i <= n; i += 1) {
      ctx.fillRect(i * s - 1.5, 0, 3, h);
      ctx.fillRect(0, i * s - 1.5, w, 3);
    }
  };
}

/** Runder Teppich aus Ringen [[Radius 0–1, Farbe], …] mit einem Rautenkranz. */
export function ringTeppich(ringe, rauten = "#e8c070") {
  return (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    for (const [r, f] of ringe) {
      ctx.fillStyle = f;
      ctx.beginPath();
      ctx.arc(cx, cy, (w / 2) * r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!rauten) return;
    ctx.fillStyle = rauten;
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * Math.PI * 2;
      const r = (w / 2) * 0.56;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(0, -8);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  };
}

/** Runder Teppich in vier Farbvierteln (wie das Brett von Mensch ärgere dich nicht) mit hellem Rand. */
function viertelTeppich(farben, rand = "#efe2c0") {
  return (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = rand;
    ctx.beginPath();
    ctx.arc(cx, cy, w / 2, 0, Math.PI * 2);
    ctx.fill();
    farben.forEach((f, i) => {
      ctx.fillStyle = f;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, (w / 2) * 0.9, (i * Math.PI) / 2 + 0.03, ((i + 1) * Math.PI) / 2 - 0.03);
      ctx.closePath();
      ctx.fill();
    });
    ctx.fillStyle = rand;
    ctx.beginPath();
    ctx.arc(cx, cy, (w / 2) * 0.5, 0, Math.PI * 2);
    ctx.fill();
    // Felderkranz
    ctx.fillStyle = "#3a2a22";
    for (let i = 0; i < 32; i += 1) {
      const a = (i / 32) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (w / 2) * 0.7, cy + Math.sin(a) * (w / 2) * 0.7, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  };
}

/** Malerplane: heller Stoff voller Farbkleckse. */
function klecksTeppich(farben) {
  return (ctx, w, h) => {
    const rnd = zufall(91);
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = "#d9d3c4";
    ctx.beginPath();
    ctx.arc(cx, cy, w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 70; i += 1) {
      ctx.fillStyle = farben[Math.floor(rnd() * farben.length)];
      ctx.globalAlpha = 0.55 + rnd() * 0.45;
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 4 + rnd() * rnd() * 34;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      // Spritzer drumherum
      for (let k = 0; k < 5; k += 1) {
        const a = rnd() * Math.PI * 2;
        const d = r * (1.2 + rnd() * 1.6);
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1 + rnd() * r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  };
}

/** Tapete mit feinen Streifen und kleinen Blüten (Wohnzimmer). */
function bluetenTapete(grund, bluete) {
  return (ctx, w, h) => {
    ctx.fillStyle = grund;
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.035)";
      ctx.fillRect(x, 0, 12, h);
    }
    ctx.fillStyle = bluete;
    for (let y = 24; y < h; y += 64) {
      for (let x = (y / 64) % 2 ? 22 : 54; x < w; x += 64) {
        for (let k = 0; k < 4; k += 1) {
          const a = (k / 4) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  };
}

/** Verputzte Wand mit ein paar Farbspritzern (Atelier). */
function putzTapete(grund, farben) {
  return (ctx, w, h) => {
    const rnd = zufall(53);
    ctx.fillStyle = grund;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i += 1) {
      ctx.fillStyle = `rgba(${rnd() < 0.5 ? "255, 255, 255" : "120, 110, 100"}, ${0.03 + rnd() * 0.05})`;
      ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 26, 1 + rnd() * 3);
    }
    for (let i = 0; i < 9; i += 1) {
      ctx.fillStyle = farben[Math.floor(rnd() * farben.length)];
      ctx.globalAlpha = 0.5;
      const x = rnd() * w;
      const y = h * (0.35 + rnd() * 0.6);
      ctx.beginPath();
      ctx.arc(x, y, 2 + rnd() * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 1, y, 2, 6 + rnd() * 22); // läuft ein Stück herunter
    }
    ctx.globalAlpha = 1;
  };
}

/** Senkrechte Holzbretter (Stube). */
function bretterTapete([r0, g0, b0]) {
  return (ctx, w, h) => {
    const rnd = zufall(29);
    const n = 8;
    const bw = w / n;
    for (let i = 0; i < n; i += 1) {
      const t = rnd();
      ctx.fillStyle = `rgb(${Math.round(r0 + t * 26)}, ${Math.round(g0 + t * 18)}, ${Math.round(b0 + t * 12)})`;
      ctx.fillRect(i * bw, 0, bw, h);
      ctx.strokeStyle = "rgba(50, 28, 14, 0.16)";
      for (let k = 0; k < 5; k += 1) {
        const x = i * bw + 3 + rnd() * (bw - 6);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + rnd() * 6 - 3, h * 0.3, x + rnd() * 6 - 3, h * 0.7, x, h);
        ctx.stroke();
      }
      // Astloch
      if (rnd() < 0.5) {
        ctx.fillStyle = "rgba(50, 28, 14, 0.4)";
        ctx.beginPath();
        ctx.ellipse(i * bw + bw / 2, rnd() * h, 4, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(40, 22, 12, 0.5)";
      ctx.fillRect(i * bw, 0, 2, h);
    }
  };
}

/** Bild an der Wand: bunte Flächen (Wohnzimmer) … */
function abstrakt(seed) {
  return (ctx, w, h) => {
    const rnd = zufall(seed);
    const farben = ["#e07a5f", "#3d405b", "#81b29a", "#f2cc8f", "#f4f1de", "#c8553d"];
    ctx.fillStyle = "#f2e8cf";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i += 1) {
      ctx.fillStyle = farben[Math.floor(rnd() * farben.length)];
      if (rnd() < 0.5) {
        ctx.beginPath();
        ctx.arc(rnd() * w, rnd() * h, 14 + rnd() * 40, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(rnd() * w * 0.8, rnd() * h * 0.8, 20 + rnd() * 70, 14 + rnd() * 50);
      }
    }
  };
}

/** … oder ein Gemälde mit kräftigen Pinselstrichen (Atelier). */
function gemaelde(seed) {
  return (ctx, w, h) => {
    const rnd = zufall(seed);
    const paletten = [
      ["#143a5c", "#2f7fb8", "#f2c14e", "#f78154", "#f4f1de"],
      ["#3a1c4a", "#b23a7a", "#f29e4c", "#f1c453", "#efe9d5"],
      ["#12372a", "#436850", "#adbc9f", "#fbfada", "#e8a13a"],
    ];
    const p = paletten[Math.floor(rnd() * paletten.length)];
    ctx.fillStyle = p[0];
    ctx.fillRect(0, 0, w, h);
    ctx.lineCap = "round";
    for (let i = 0; i < 46; i += 1) {
      ctx.strokeStyle = p[1 + Math.floor(rnd() * (p.length - 1))];
      ctx.globalAlpha = 0.6 + rnd() * 0.4;
      ctx.lineWidth = 5 + rnd() * 16;
      const x = rnd() * w;
      const y = rnd() * h;
      const a = rnd() * Math.PI;
      const l = 14 + rnd() * 50;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rnd() * 16 - 8, y + Math.sin(a) * l * 0.5 + rnd() * 16 - 8, x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
}

const FARBTOEPFE = ["#e23a3a", "#f4c20d", "#2f6fd6", "#2f9e4a", "#8a4fd1", "#ee8a1f", "#18a3a3", "#f4f1de"];

// ── Deko je Raum ────────────────────────────────────────────────────────────────────────────

/** Atelier: Staffeleien mit Leinwänden, Farbeimer, Pinselglas, an die Wand gelehnte Leinwände, Kleckse am Boden. */
function atelierDeko({ root, mesh, mat, tex, BODEN }) {
  const holz = mat({ color: "#c79a62", roughness: 0.7 });
  const staffelei = (x, z, ry, seed, hoch = false) => {
    const g = new THREE.Group();
    const bw = hoch ? 1.0 : 1.35;
    const bh = hoch ? 1.4 : 1.05;
    for (const sx of [-1, 1]) {
      const bein = mesh(new THREE.BoxGeometry(0.07, 2.9, 0.07), holz);
      bein.position.set(sx * 0.5, 1.42, 0.05);
      bein.rotation.set(-0.16, 0, sx * -0.13);
      g.add(bein);
    }
    const hinten = mesh(new THREE.BoxGeometry(0.07, 2.75, 0.07), holz);
    hinten.position.set(0, 1.33, -0.55);
    hinten.rotation.x = 0.3;
    const ablage = mesh(new THREE.BoxGeometry(1.25, 0.06, 0.16), holz);
    ablage.position.set(0, 1.12, 0.2);
    const leinwand = mesh(new THREE.BoxGeometry(bw, bh, 0.05), mat({ color: "#f3efe4", roughness: 0.9 }));
    leinwand.position.set(0, 1.16 + bh / 2, 0.16);
    leinwand.rotation.x = -0.16;
    const bildM = mesh(new THREE.PlaneGeometry(bw - 0.06, bh - 0.06), mat({ map: tex(192, 160, gemaelde(seed)), roughness: 0.85 }), false);
    bildM.position.set(0, 1.16 + bh / 2 + 0.004, 0.19);
    bildM.rotation.x = -0.16;
    g.add(hinten, ablage, leinwand, bildM);
    g.position.set(x, BODEN, z);
    g.rotation.y = ry;
    root.add(g);
  };
  staffelei(5.7, -5.5, -Math.PI / 4, 301);
  staffelei(6.6, -1.4, -Math.PI / 2 + 0.25, 317, true);
  staffelei(-5.3, -6.5, 0.35, 333, true);

  // Farbeimer und offene Töpfe
  const eimerMat = mat({ color: "#d8d8d4", metalness: 0.5, roughness: 0.4 });
  const eimer = (x, z, farbe, s = 1) => {
    const g = new THREE.Group();
    const e = mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.34, 18, 1, true), eimerMat);
    e.material.side = THREE.DoubleSide;
    e.position.y = 0.17;
    const f = mesh(new THREE.CircleGeometry(0.19, 18), mat({ color: farbe, roughness: 0.25 }), false);
    f.rotation.x = -Math.PI / 2;
    f.position.y = 0.3;
    const bodenE = mesh(new THREE.CircleGeometry(0.17, 18), eimerMat, false);
    bodenE.rotation.x = -Math.PI / 2;
    bodenE.position.y = 0.005;
    g.add(e, f, bodenE);
    g.scale.setScalar(s);
    g.position.set(x, BODEN, z);
    root.add(g);
  };
  eimer(4.6, -6.5, FARBTOEPFE[0]);
  eimer(5.0, -6.9, FARBTOEPFE[2], 0.8);
  eimer(6.9, -2.6, FARBTOEPFE[1]);
  eimer(7.1, -0.3, FARBTOEPFE[3], 0.85);
  eimer(-4.2, -7.0, FARBTOEPFE[4], 0.9);
  eimer(-6.2, 6.6, FARBTOEPFE[5]);

  // Leinwände, die an der rechten Wand lehnen
  for (const [z, w, h, seed, neig] of [[2.2, 1.5, 1.9, 351, 0.2], [3.3, 1.2, 1.4, 367, 0.26], [4.6, 1.7, 1.2, 379, 0.3]]) {
    const g = new THREE.Group();
    const rahmen = mesh(new THREE.BoxGeometry(w, h, 0.06), mat({ color: "#efe9dc", roughness: 0.9 }));
    const b = mesh(new THREE.PlaneGeometry(w - 0.08, h - 0.08), mat({ map: tex(192, 160, gemaelde(seed)), roughness: 0.85 }), false);
    b.position.z = 0.035;
    g.add(rahmen, b);
    g.rotation.order = "YXZ";
    g.rotation.set(-neig, -Math.PI / 2, 0);
    g.position.set(7.55 - Math.sin(neig) * h * 0.5, BODEN + (h / 2) * Math.cos(neig), z);
    root.add(g);
  }

  // Kleckse auf dem Boden
  const rnd = zufall(77);
  for (let i = 0; i < 16; i += 1) {
    const k = mesh(new THREE.CircleGeometry(0.12 + rnd() * 0.3, 14), mat({ color: FARBTOEPFE[Math.floor(rnd() * 7)], roughness: 0.35 }), false);
    k.rotation.x = -Math.PI / 2;
    const a = rnd() * Math.PI * 2;
    const r = 4.8 + rnd() * 2.6;
    k.position.set(Math.cos(a) * r, BODEN + 0.013 + i * 0.0004, Math.sin(a) * r);
    k.scale.set(1, 0.6 + rnd() * 0.5, 1);
    root.add(k);
  }

  // Hocker mit Pinselglas neben dem Snacktisch
  const hocker = new THREE.Group();
  const sitz = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 20), holz);
  sitz.position.y = 0.8;
  hocker.add(sitz);
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    const b = mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.8, 8), holz);
    b.position.set(Math.cos(a) * 0.2, 0.4, Math.sin(a) * 0.2);
    hocker.add(b);
  }
  const glas = mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.2, 14, 1, true), mat({ color: "#bcd8e8", transparent: true, opacity: 0.45, roughness: 0.1 }), false);
  glas.position.y = 0.93;
  hocker.add(glas);
  for (let i = 0; i < 5; i += 1) {
    const p = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), mat({ color: FARBTOEPFE[i], roughness: 0.6 }), false);
    p.position.set((i - 2) * 0.025, 1.05, ((i * 7) % 3) * 0.02 - 0.02);
    p.rotation.z = (i - 2) * 0.12;
    hocker.add(p);
  }
  hocker.position.set(7.0, BODEN, -4.0);
  root.add(hocker);

  return {
    kreise: [
      { x: 5.7, z: -5.5, r: 0.8 },
      { x: 6.6, z: -1.4, r: 0.75 },
      { x: -5.3, z: -6.5, r: 0.75 },
      { x: 7.0, z: -4.0, r: 0.35 },
    ],
    rechtecke: [{ x0: 6.6, x1: 8, z0: 1.3, z1: 5.5 }],
  };
}

/** Stube: Kachelofen mit Ofenbank, Anrichte mit Spielesammlung, Wimpelkette in den vier Spielfarben. */
function stubeDeko({ root, hoch, mesh, mat, tex, BODEN, RAUM }) {
  const farben = ["#d93a32", "#2f6fd6", "#2f9e4a", "#f2c21b"];
  // Kachelofen in der Ecke hinten rechts
  const kachelTex = tex(128, 128, (c, w, h) => {
    c.fillStyle = "#2f6b4f";
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y += 1) {
      for (let x = 0; x < 4; x += 1) {
        const g = c.createRadialGradient(x * 32 + 16, y * 32 + 16, 2, x * 32 + 16, y * 32 + 16, 20);
        g.addColorStop(0, "#4f9a74");
        g.addColorStop(1, "#27573f");
        c.fillStyle = g;
        c.fillRect(x * 32 + 2, y * 32 + 2, 28, 28);
      }
    }
  }, { wiederholen: [2, 3] });
  const kachel = mat({ map: kachelTex, roughness: 0.25 });
  const putz = mat({ color: "#e8dfc8", roughness: 0.9 });
  const ofen = new THREE.Group();
  const sockel = mesh(new THREE.BoxGeometry(2.0, 0.45, 1.5), putz);
  sockel.position.y = 0.225;
  const unten = mesh(new THREE.BoxGeometry(1.8, 1.7, 1.3), kachel);
  unten.position.y = 1.3;
  const sims = mesh(new THREE.BoxGeometry(2.0, 0.12, 1.5), putz);
  sims.position.y = 2.2;
  const oben = mesh(new THREE.BoxGeometry(1.35, 1.25, 1.0), kachel);
  oben.position.y = 2.88;
  const kranz = mesh(new THREE.BoxGeometry(1.55, 0.12, 1.2), putz);
  kranz.position.y = 3.56;
  // Ofentür mit Glut dahinter
  const tuerO = mesh(new THREE.BoxGeometry(0.5, 0.42, 0.05), mat({ color: "#1c1a1a", metalness: 0.6, roughness: 0.4 }), false);
  tuerO.position.set(0, 0.95, 0.67);
  const glut = mesh(new THREE.PlaneGeometry(0.3, 0.2), mat({ color: "#ff8a2a", emissive: "#ff6a10", emissiveIntensity: 1.4 }), false);
  glut.position.set(0, 0.95, 0.7);
  ofen.add(sockel, unten, sims, oben, kranz, tuerO, glut);
  ofen.rotation.y = -Math.PI / 4;
  ofen.position.set(6.25, BODEN, -6.25);
  root.add(ofen);
  // Ofenbank
  const bankHolz = mat({ color: "#8a5a36", roughness: 0.6 });
  const bank = new THREE.Group();
  const brett = mesh(new THREE.BoxGeometry(2.3, 0.1, 0.55), bankHolz);
  brett.position.y = 0.62;
  bank.add(brett);
  for (const sx of [-1, 1]) {
    const w = mesh(new THREE.BoxGeometry(0.1, 0.6, 0.5), bankHolz);
    w.position.set(sx * 1.0, 0.3, 0);
    bank.add(w);
  }
  const kissenB = mesh(new THREE.BoxGeometry(0.7, 0.14, 0.45), mat({ color: farben[0], roughness: 1 }));
  kissenB.position.set(-0.5, 0.74, 0);
  bank.add(kissenB);
  bank.position.set(7.35, BODEN, -2.6);
  bank.rotation.y = -Math.PI / 2;
  root.add(bank);

  // Anrichte an der Rückwand links mit gestapelten Spieleschachteln
  const anrichte = new THREE.Group();
  const korpus = mesh(new THREE.BoxGeometry(3.2, 1.25, 0.62), bankHolz);
  korpus.position.y = 0.7;
  anrichte.add(korpus);
  for (const x of [-1.05, 0, 1.05]) {
    const t = mesh(new THREE.BoxGeometry(0.95, 0.95, 0.04), mat({ color: "#7a4c2c", roughness: 0.6 }), false);
    t.position.set(x, 0.72, 0.32);
    const k = mesh(new THREE.SphereGeometry(0.04, 8, 6), mat({ color: "#d9a73a", metalness: 0.7, roughness: 0.3 }), false);
    k.position.set(x + 0.32, 0.75, 0.36);
    anrichte.add(t, k);
  }
  const rnd = zufall(123);
  let y = 1.33;
  for (let i = 0; i < 5; i += 1) {
    const hK = 0.12 + rnd() * 0.08;
    const k = mesh(new THREE.BoxGeometry(0.9 + rnd() * 0.3, hK, 0.45), mat({ color: farben[i % 4], roughness: 0.7 }));
    k.position.set(-0.9 + rnd() * 0.1, y + hK / 2, 0);
    k.rotation.y = (rnd() - 0.5) * 0.3;
    y += hK;
    anrichte.add(k);
  }
  // Würfelbecher und ein paar Kegelfiguren
  const becher = mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.3, 16), mat({ color: "#5a2f1c", roughness: 0.6 }));
  becher.position.set(0.5, 1.48, 0.05);
  anrichte.add(becher);
  farben.forEach((f, i) => {
    const g = new THREE.Group();
    const fuss = mesh(new THREE.ConeGeometry(0.09, 0.24, 14), mat({ color: f, roughness: 0.4 }));
    fuss.position.y = 0.12;
    const kopf = mesh(new THREE.SphereGeometry(0.065, 12, 10), fuss.material);
    kopf.position.y = 0.27;
    g.add(fuss, kopf);
    g.position.set(0.95 + i * 0.2, 1.33, 0.1 - (i % 2) * 0.16);
    anrichte.add(g);
  });
  anrichte.position.set(-5.2, BODEN, -RAUM + 0.36);
  root.add(anrichte);

  // Wimpelkette quer durchs Zimmer (ein Netz mit Farben je Ecke: ein einziger Zeichenaufruf)
  const pos = [];
  const col = [];
  const farbe = new THREE.Color();
  const ketten = [
    [[-7.9, 4.3, -3.5], [7.9, 4.3, 2.5]],
    [[-7.9, 4.3, 5.5], [3.0, 4.3, -7.9]],
  ];
  let nr = 0;
  for (const [a, b] of ketten) {
    const n = 20;
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const len = Math.hypot(dx, dz);
    const ux = dx / len;
    const uz = dz / len;
    for (let i = 0; i < n; i += 1) {
      const t0 = (i + 0.12) / n;
      const t1 = (i + 0.88) / n;
      const durchhang = (t) => a[1] - Math.sin(t * Math.PI) * 0.7;
      const x0 = a[0] + dx * t0;
      const z0 = a[2] + dz * t0;
      const x1 = a[0] + dx * t1;
      const z1 = a[2] + dz * t1;
      const tm = (t0 + t1) / 2;
      pos.push(x0, durchhang(t0), z0, x1, durchhang(t1), z1, a[0] + dx * tm + uz * 0.02, durchhang(tm) - 0.5, a[2] + dz * tm - ux * 0.02);
      farbe.set(farben[nr % 4]);
      for (let k = 0; k < 3; k += 1) col.push(farbe.r, farbe.g, farbe.b);
      nr += 1;
    }
  }
  const wimpelGeo = new THREE.BufferGeometry();
  wimpelGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  wimpelGeo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  wimpelGeo.computeVertexNormals();
  const wimpel = mesh(wimpelGeo, mat({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }), false);
  wimpel.receiveShadow = false;
  hoch.add(wimpel);

  return {
    kreise: [{ x: 6.25, z: -6.25, r: 1.35 }],
    rechtecke: [
      { x0: 6.9, x1: 8, z0: -3.9, z1: -1.3 },
      { x0: -6.9, x1: -3.5, z0: -8, z1: -7.25 },
    ],
  };
}

/** Ein Seestück fürs Bild an der Wand: Himmel, Wasser, ein kleines Schiff (Kajüte). */
function seestueck(seed) {
  return (ctx, w, h) => {
    const rnd = zufall(seed);
    const himmel = ctx.createLinearGradient(0, 0, 0, h * 0.6);
    himmel.addColorStop(0, rnd() < 0.5 ? "#f2c28a" : "#bcd6ea");
    himmel.addColorStop(1, "#f4ead2");
    ctx.fillStyle = himmel;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2a6f9c";
    ctx.fillRect(0, h * 0.58, w, h);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i += 1) {
      const x = rnd() * w;
      const y = h * (0.64 + rnd() * 0.32);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 10, y - 5, x + 20, y);
      ctx.stroke();
    }
    // Schiff: Rumpf, Mast, Segel
    const x = w * (0.3 + rnd() * 0.4);
    const y = h * 0.6;
    ctx.fillStyle = "#3a2618";
    ctx.beginPath();
    ctx.moveTo(x - 26, y - 6);
    ctx.lineTo(x + 26, y - 6);
    ctx.lineTo(x + 18, y + 6);
    ctx.lineTo(x - 18, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 1.5, y - 44, 3, 40);
    ctx.fillStyle = "#f4f1de";
    ctx.beginPath();
    ctx.moveTo(x + 3, y - 42);
    ctx.lineTo(x + 24, y - 12);
    ctx.lineTo(x + 3, y - 12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 36);
    ctx.lineTo(x - 18, y - 12);
    ctx.lineTo(x - 3, y - 12);
    ctx.closePath();
    ctx.fill();
  };
}

/** Dachboden: Dachbalken, gestapelte Umzugskartons, alte Truhe, Schneiderpuppe, aufgerollter Teppich. */
function dachbodenDeko({ root, hoch, mesh, mat, BODEN }) {
  const balken = mat({ color: "#3a2a1c", roughness: 0.85 });
  for (const z of [-4.5, 0, 4.5]) {
    // etwas kürzer als der Raum: bündig lägen die Stirnflächen genau in der Wand und schauten nebenan durch
    const b = mesh(new THREE.BoxGeometry(15.8, 0.34, 0.34), balken, false);
    b.position.set(0, BODEN + 5.7, z);
    hoch.add(b);
  }
  for (const x of [-4.5, 4.5]) {
    const b = mesh(new THREE.BoxGeometry(0.3, 0.3, 15.8), balken, false);
    b.position.set(x, BODEN + 6.0, 0);
    hoch.add(b);
  }
  // Umzugskartons mit Klebeband
  const pappe = mat({ color: "#b98a56", roughness: 0.95 });
  const pappeDunkel = mat({ color: "#a2743f", roughness: 0.95 });
  const band = mat({ color: "#e6d3a8", roughness: 0.6 });
  const karton = (x, y, z, w, h, d, ry, m = pappe) => {
    const g = new THREE.Group();
    const k = mesh(new THREE.BoxGeometry(w, h, d), m);
    const b = mesh(new THREE.BoxGeometry(w + 0.01, 0.012, 0.12), band, false);
    b.position.y = h / 2;
    g.add(k, b);
    g.position.set(x, BODEN + y + h / 2, z);
    g.rotation.y = ry;
    root.add(g);
  };
  karton(5.9, 0, -5.9, 1.3, 0.9, 1.0, 0.5);
  karton(5.85, 0.9, -5.95, 1.0, 0.7, 0.9, 0.2, pappeDunkel);
  karton(5.9, 1.6, -5.9, 0.7, 0.5, 0.6, 0.7);
  karton(4.5, 0, -6.8, 1.0, 0.7, 0.8, -0.2, pappeDunkel);
  karton(7.1, 0, 2.4, 1.1, 0.8, 0.9, 0.1);
  karton(7.15, 0.8, 2.45, 0.8, 0.6, 0.7, -0.3, pappeDunkel);
  karton(7.1, 0, 4.0, 0.9, 0.6, 0.8, 0.4, pappeDunkel);

  // Truhe an der Rückwand links
  const truheHolz = mat({ color: "#5a3a24", roughness: 0.7 });
  const beschlag = mat({ color: "#b8862f", metalness: 0.6, roughness: 0.4 });
  const truhe = new THREE.Group();
  const kasten = mesh(new THREE.BoxGeometry(1.9, 0.75, 0.9), truheHolz);
  kasten.position.y = 0.375;
  const deckel = mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.9, 16, 1, false, 0, Math.PI), truheHolz);
  deckel.rotation.set(0, 0, Math.PI / 2);
  deckel.rotation.order = "ZXY";
  deckel.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  deckel.position.y = 0.75;
  truhe.add(kasten, deckel);
  for (const x of [-0.7, 0, 0.7]) {
    const b = mesh(new THREE.BoxGeometry(0.09, 0.78, 0.93), beschlag, false);
    b.position.set(x, 0.385, 0);
    truhe.add(b);
  }
  const schloss = mesh(new THREE.BoxGeometry(0.2, 0.22, 0.05), beschlag, false);
  schloss.position.set(0, 0.62, 0.47);
  truhe.add(schloss);
  truhe.position.set(-5.2, BODEN, -7.25);
  root.add(truhe);

  // Schneiderpuppe
  const puppe = new THREE.Group();
  const stoff = mat({ color: "#d8c8a8", roughness: 1 });
  const fuss = mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.06, 18), balken);
  fuss.position.y = 0.03;
  const stab = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 8), balken);
  stab.position.y = 0.7;
  const torso = mesh(new THREE.CapsuleGeometry(0.3, 0.55, 6, 14), stoff);
  torso.position.y = 1.85;
  torso.scale.set(1, 1, 0.72);
  const hals = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.16, 10), balken);
  hals.position.y = 2.5;
  puppe.add(fuss, stab, torso, hals);
  puppe.position.set(7.0, BODEN, -2.2);
  root.add(puppe);

  // aufgerollter Teppich lehnt in der Ecke vorne links
  const rolle = mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.6, 16), mat({ color: "#8c2f3c", roughness: 1 }));
  rolle.position.set(-7.0, BODEN + 1.25, 6.9);
  rolle.rotation.set(-0.16, 0, -0.16);
  root.add(rolle);
  const rolle2 = mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.2, 16), mat({ color: "#2c4a5a", roughness: 1 }));
  rolle2.position.set(-6.4, BODEN + 1.06, 7.1);
  rolle2.rotation.set(-0.2, 0, 0.1);
  root.add(rolle2);

  return {
    kreise: [
      { x: 5.9, z: -5.9, r: 1.0 },
      { x: 4.5, z: -6.8, r: 0.6 },
      { x: 7.0, z: -2.2, r: 0.4 },
      { x: -6.7, z: 6.9, r: 0.6 },
    ],
    rechtecke: [
      { x0: 6.4, x1: 8, z0: 1.7, z1: 4.6 },
      { x0: -6.2, x1: -4.2, z0: -8, z1: -6.8 },
    ],
  };
}

/** Kajüte: Fässer, Seekiste, Steuerrad und Rettungsring an der Wand, Tauwerk, Laterne. */
function kajueteDeko({ root, mesh, mat, BODEN, RAUM }) {
  const fassHolz = mat({ color: "#7a4c2c", roughness: 0.7 });
  const eisen = mat({ color: "#2b2b30", metalness: 0.6, roughness: 0.45 });
  const messing = mat({ color: "#c9982f", metalness: 0.7, roughness: 0.35 });
  const fassGeo = new THREE.LatheGeometry([[0, 0], [0.36, 0], [0.45, 0.3], [0.47, 0.55], [0.45, 0.8], [0.36, 1.1], [0, 1.1]].map(([a, b]) => new THREE.Vector2(a, b)), 20);
  const fass = (x, z, s = 1, liegt = false) => {
    const g = new THREE.Group();
    g.add(mesh(fassGeo, fassHolz));
    for (const y of [0.2, 0.55, 0.9]) {
      const r = mesh(new THREE.TorusGeometry(y === 0.55 ? 0.475 : 0.435, 0.018, 6, 24), eisen, false);
      r.rotation.x = Math.PI / 2;
      r.position.y = y;
      g.add(r);
    }
    g.scale.setScalar(s);
    g.position.set(x, BODEN + (liegt ? 0.47 * s : 0), z);
    if (liegt) g.rotation.set(Math.PI / 2, 0, 0.5);
    root.add(g);
  };
  fass(6.3, -6.3);
  fass(5.2, -6.6, 0.85);
  fass(6.7, -5.1, 0.9);
  fass(7.0, 3.2, 0.9, true);

  // Seekiste an der Rückwand links
  const kiste = new THREE.Group();
  const kHolz = mat({ color: "#274a5e", roughness: 0.7 });
  const kasten = mesh(new THREE.BoxGeometry(2.0, 0.85, 0.95), kHolz);
  kasten.position.y = 0.425;
  kiste.add(kasten);
  for (const x of [-0.8, 0.8]) {
    const b = mesh(new THREE.BoxGeometry(0.1, 0.88, 0.98), messing, false);
    b.position.set(x, 0.43, 0);
    kiste.add(b);
  }
  const griff = mesh(new THREE.TorusGeometry(0.12, 0.02, 6, 14, Math.PI), messing, false);
  griff.position.set(0, 0.5, 0.49);
  griff.rotation.x = Math.PI;
  kiste.add(griff);
  kiste.position.set(-5.2, BODEN, -7.25);
  root.add(kiste);
  // Laterne auf der Kiste
  const laterne = new THREE.Group();
  const lBoden = mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 12), eisen, false);
  const lGlas = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 12, 1, true), mat({ color: "#ffd98a", emissive: "#ffb040", emissiveIntensity: 1.1, transparent: true, opacity: 0.8 }), false);
  lGlas.position.y = 0.15;
  const lDach = mesh(new THREE.ConeGeometry(0.14, 0.1, 12), eisen, false);
  lDach.position.y = 0.32;
  laterne.add(lBoden, lGlas, lDach);
  laterne.position.set(-5.8, BODEN + 0.88, -7.2);
  root.add(laterne);

  // Steuerrad an der rechten Wand
  const rad = new THREE.Group();
  const radHolz = mat({ color: "#8a5a36", roughness: 0.55 });
  const kranz = mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 32), radHolz, false);
  const nabe = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 14), messing, false);
  nabe.rotation.x = Math.PI / 2;
  rad.add(kranz, nabe);
  for (let i = 0; i < 8; i += 1) {
    const sp = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.75, 8), radHolz, false);
    sp.rotation.z = (i / 8) * Math.PI;
    rad.add(sp);
    if (i >= 4) continue;
  }
  rad.rotation.y = -Math.PI / 2;
  rad.position.set(RAUM - 0.2, BODEN + 3.3, -0.6);
  root.add(rad);

  // Rettungsring neben dem Fenster
  const ring = new THREE.Group();
  ring.add(mesh(new THREE.TorusGeometry(0.46, 0.13, 10, 28), mat({ color: "#f3f1ea", roughness: 0.6 }), false));
  const rotM = mat({ color: "#c8372d", roughness: 0.6 });
  for (let i = 0; i < 4; i += 1) {
    const s = mesh(new THREE.TorusGeometry(0.46, 0.135, 10, 8, 0.5), rotM, false);
    s.rotation.z = (i / 4) * Math.PI * 2 + 0.55;
    ring.add(s);
  }
  ring.position.set(4.1, BODEN + 3.3, -RAUM + 0.22);
  root.add(ring);

  // aufgeschossenes Tau in der Ecke vorne links
  const tau = mat({ color: "#c9b27c", roughness: 1 });
  for (let i = 0; i < 4; i += 1) {
    const t = mesh(new THREE.TorusGeometry(0.5 - i * 0.05, 0.07, 8, 24), tau);
    t.rotation.x = Math.PI / 2;
    t.position.set(-6.6, BODEN + 0.07 + i * 0.13, 6.4);
    root.add(t);
  }

  return {
    kreise: [
      { x: 6.3, z: -6.3, r: 0.55 },
      { x: 5.2, z: -6.6, r: 0.5 },
      { x: 6.7, z: -5.1, r: 0.5 },
      { x: 7.0, z: 3.2, r: 0.7 },
      { x: -6.6, z: 6.4, r: 0.6 },
    ],
    rechtecke: [{ x0: -6.3, x1: -4.1, z0: -8, z1: -6.75 }],
  };
}

/** Kneipe: Tresen mit Barhockern, Flaschenregal dahinter, Bierfass mit Stehtisch, Dartscheibe an der Wand. */
function kneipeDeko({ root, mesh, mat, tex, BODEN, RAUM }) {
  const dunkel = mat({ color: "#3a2014", roughness: 0.55 });
  const platteM = mat({ color: "#7b4a2a", roughness: 0.35 });
  const messing = mat({ color: "#c9982f", metalness: 0.7, roughness: 0.35 });
  // Tresen an der Rückwand links
  const tresen = new THREE.Group();
  const korpus = mesh(new THREE.BoxGeometry(4.2, 1.35, 0.7), dunkel);
  korpus.position.y = 0.675;
  const platte = mesh(new THREE.BoxGeometry(4.5, 0.1, 0.95), platteM);
  platte.position.y = 1.4;
  const stange = mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.2, 8), messing, false);
  stange.rotation.z = Math.PI / 2;
  stange.position.set(0, 0.3, 0.45);
  tresen.add(korpus, platte, stange);
  // Zapfhahn und ein paar Gläser
  const hahn = mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.5, 10), messing);
  hahn.position.set(-1.2, 1.7, 0);
  const griffH = mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.24, 8), mat({ color: "#1c1a1a", roughness: 0.4 }), false);
  griffH.position.set(-1.2, 2.02, 0.05);
  griffH.rotation.x = 0.4;
  tresen.add(hahn, griffH);
  const glasM = mat({ color: "#ffffff", transparent: true, opacity: 0.3, roughness: 0.05 });
  const bierM = mat({ color: "#e8a92a", roughness: 0.3, transparent: true, opacity: 0.92 });
  for (const [x, voll] of [[0.2, true], [0.6, false], [1.5, true]]) {
    const g = mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.24, 14, 1, true), glasM, false);
    g.position.set(x, 1.57, 0.1);
    tresen.add(g);
    if (voll) {
      const b = mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.17, 14), bierM, false);
      b.position.set(x, 1.54, 0.1);
      const schaum = mesh(new THREE.CylinderGeometry(0.07, 0.068, 0.04, 14), mat({ color: "#fbf6e8", roughness: 0.9 }), false);
      schaum.position.set(x, 1.645, 0.1);
      tresen.add(b, schaum);
    }
  }
  tresen.position.set(-4.6, BODEN, -6.6);
  root.add(tresen);
  // Flaschenregal an der Wand dahinter
  const regal = new THREE.Group();
  const flaschenFarben = ["#2f6b4f", "#7a3b12", "#c8a23a", "#1f3d5a", "#8c2f3c", "#d8d2c4"];
  const rnd = zufall(61);
  for (const y of [2.3, 3.15]) {
    const brett = mesh(new THREE.BoxGeometry(4.0, 0.06, 0.3), dunkel);
    brett.position.y = y;
    regal.add(brett);
    for (let i = 0; i < 11; i += 1) {
      const h = 0.34 + rnd() * 0.2;
      const f = mesh(new THREE.CylinderGeometry(0.055, 0.065, h, 10), mat({ color: flaschenFarben[Math.floor(rnd() * flaschenFarben.length)], roughness: 0.2, metalness: 0.1 }), false);
      f.position.set(-1.8 + i * 0.36 + rnd() * 0.06, y + 0.03 + h / 2, 0);
      const hals = mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.14, 8), f.material, false);
      hals.position.set(f.position.x, y + 0.03 + h + 0.07, 0);
      regal.add(f, hals);
    }
  }
  regal.position.set(-4.6, BODEN, -RAUM + 0.2);
  root.add(regal);
  // Barhocker
  const leder = mat({ color: "#8c2f3c", roughness: 0.6 });
  for (const x of [-6.0, -4.6, -3.2]) {
    const h = new THREE.Group();
    const sitz = mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.1, 18), leder);
    sitz.position.y = 1.05;
    const bein = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 8), messing);
    bein.position.y = 0.5;
    const fuss = mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.04, 18), messing);
    fuss.position.y = 0.02;
    const ring = mesh(new THREE.TorusGeometry(0.22, 0.015, 6, 20), messing, false);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.38;
    h.add(sitz, bein, fuss, ring);
    h.position.set(x, BODEN, -5.55);
    root.add(h);
  }
  // Bierfass als Stehtisch in der Ecke hinten rechts
  const fassHolz = mat({ color: "#7a4c2c", roughness: 0.7 });
  const eisen = mat({ color: "#2b2b30", metalness: 0.6, roughness: 0.45 });
  const fass = new THREE.Group();
  fass.add(mesh(new THREE.LatheGeometry([[0, 0], [0.42, 0], [0.54, 0.4], [0.56, 0.7], [0.54, 1.0], [0.42, 1.4], [0, 1.4]].map(([a, b]) => new THREE.Vector2(a, b)), 22), fassHolz));
  for (const y of [0.25, 0.7, 1.15]) {
    const r = mesh(new THREE.TorusGeometry(y === 0.7 ? 0.565 : 0.51, 0.02, 6, 26), eisen, false);
    r.rotation.x = Math.PI / 2;
    r.position.y = y;
    fass.add(r);
  }
  fass.position.set(6.1, BODEN, -6.1);
  root.add(fass);
  // Plakat an der linken Wand: Der Partykeller war kurz ein Raum hinter dieser Wand und ist jetzt ein eigenes Spiel
  // (pages/Partykeller, Adresse /partykeller)
  const plakatTex = tex(256, 320, (c, w, h) => {
    c.fillStyle = "#14121a";
    c.fillRect(0, 0, w, h);
    for (const [f, x, y, r] of [["#ff3f9e", 60, 70, 46], ["#19d3c5", 190, 96, 58], ["#f2e21b", 128, 150, 30]]) {
      c.fillStyle = f;
      c.globalAlpha = 0.85;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    c.fillStyle = "#ffffff";
    c.textAlign = "center";
    c.font = '900 34px Rubik, "Arial Black", sans-serif';
    c.fillText("PARTYKELLER", w / 2, 226, w - 20);
    c.font = "700 17px Rubik, Arial, sans-serif";
    c.fillText("Tanzfläche, Bar, DJ-Pult", w / 2, 256, w - 20);
    c.fillStyle = "#f2e21b";
    c.fillText("jetzt ein eigenes Spiel", w / 2, 284, w - 20);
  });
  const plakat = new THREE.Group();
  const plakatRahmen = mesh(new THREE.BoxGeometry(1.34, 1.66, 0.05), dunkel, false);
  const plakatBild = mesh(new THREE.PlaneGeometry(1.2, 1.5), mat({ map: plakatTex, roughness: 0.85 }), false);
  plakatBild.position.z = 0.03;
  plakat.add(plakatRahmen, plakatBild);
  plakat.rotation.y = Math.PI / 2;
  plakat.position.set(-RAUM + 0.1, BODEN + 3.1, 0.4);
  root.add(plakat);
  // Dartscheibe an der rechten Wand
  const dartTex = tex(256, 256, (c, w) => {
    const m = w / 2;
    c.fillStyle = "#1c1a1a";
    c.beginPath();
    c.arc(m, m, m, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 20; i += 1) {
      // Feld i im Uhrzeigersinn ab oben (wie DART_ZAHLEN in Backend/spieleabend/zimmer.js)
      const a0 = (i / 20) * Math.PI * 2 - Math.PI / 20 - Math.PI / 2;
      const a1 = a0 + Math.PI / 10;
      for (const [r1, r0, f] of [[0.84, 0.78, i % 2 ? "#2f9e4a" : "#c8372d"], [0.78, 0.5, i % 2 ? "#efe6d2" : "#22201f"], [0.5, 0.44, i % 2 ? "#2f9e4a" : "#c8372d"], [0.44, 0.1, i % 2 ? "#efe6d2" : "#22201f"]]) {
        c.fillStyle = f;
        c.beginPath();
        c.arc(m, m, m * r1, a0, a1);
        c.arc(m, m, m * r0, a1, a0, true);
        c.closePath();
        c.fill();
      }
    }
    c.fillStyle = "#2f9e4a";
    c.beginPath();
    c.arc(m, m, m * 0.1, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#c8372d";
    c.beginPath();
    c.arc(m, m, m * 0.045, 0, Math.PI * 2);
    c.fill();
    // Zahlen auf dem Rand
    c.fillStyle = "#efe6d2";
    c.font = "700 17px Rubik, Arial, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5].forEach((zahl, i) => {
      const w = (i / 20) * Math.PI * 2;
      c.fillText(String(zahl), m + Math.sin(w) * m * 0.92, m - Math.cos(w) * m * 0.92);
    });
  });
  const dart = new THREE.Group();
  const schrank = mesh(new THREE.BoxGeometry(1.7, 1.7, 0.08), dunkel, false);
  const scheibe = mesh(new THREE.CircleGeometry(0.7, 40), mat({ map: dartTex, roughness: 0.9 }), false);
  scheibe.position.z = 0.05;
  dart.add(schrank, scheibe);
  dart.rotation.y = -Math.PI / 2;
  dart.position.set(RAUM - 0.14, BODEN + 3.0, 1.2);
  root.add(dart);

  return {
    kreise: [{ x: 6.1, z: -6.1, r: 0.65 }],
    rechtecke: [{ x0: -6.9, x1: -2.3, z0: -8, z1: -5.2 }],
    // zum Werfen: Pfeile stecken in dieser Gruppe (x, y in Anteilen des Radius, z aus der Scheibe heraus)
    dart: { gruppe: dart, teile: [scheibe, schrank], radius: 0.7, steh: { x: RAUM - 3.6, z: 1.2 }, ort: new THREE.Vector3(RAUM - 0.14, BODEN + 3.0, 1.2) },
  };
}

/** Flur: Sitzbank mit Kissen und ein Schirmständer an der vorderen Wand. */
function flurDeko({ root, mesh, mat, BODEN, RAUM }) {
  const holzM = mat({ color: "#8a5a36", roughness: 0.6 });
  const bank = new THREE.Group();
  const brett = mesh(new THREE.BoxGeometry(2.6, 0.1, 0.6), holzM);
  brett.position.y = 0.62;
  bank.add(brett);
  for (const sx of [-1, 1]) {
    const w = mesh(new THREE.BoxGeometry(0.1, 0.6, 0.55), holzM);
    w.position.set(sx * 1.15, 0.3, 0);
    bank.add(w);
  }
  ["#c8372d", "#2f6fd6", "#f2c21b"].forEach((f, i) => {
    const k = mesh(new THREE.BoxGeometry(0.62, 0.16, 0.48), mat({ color: f, roughness: 1 }));
    k.position.set((i - 1) * 0.78, 0.75, 0);
    k.rotation.y = (i - 1) * 0.12;
    bank.add(k);
  });
  bank.position.set(0, BODEN, RAUM - 0.6);
  root.add(bank);
  // Schirmständer
  const staender = mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.7, 16, 1, true), mat({ color: "#2b2b30", metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide }));
  staender.position.set(2.1, BODEN + 0.35, RAUM - 0.5);
  root.add(staender);
  ["#2f6b4f", "#8c2f3c"].forEach((f, i) => {
    const schirm = mesh(new THREE.ConeGeometry(0.07, 1.2, 10), mat({ color: f, roughness: 0.8 }));
    schirm.position.set(2.04 + i * 0.12, BODEN + 0.75, RAUM - 0.5 + (i ? 0.05 : -0.04));
    schirm.rotation.set(Math.PI + (i ? 0.1 : -0.08), 0, i ? 0.1 : -0.1);
    root.add(schirm);
  });
  return {
    kreise: [{ x: 2.1, z: RAUM - 0.5, r: 0.3 }],
    rechtecke: [{ x0: -1.4, x1: 1.4, z0: RAUM - 0.95, z1: RAUM }],
  };
}

// ── Die Räume ───────────────────────────────────────────────────────────────────────────────

const WOHNZIMMER = {
  boden: dielenMaler([112, 72, 44]),
  bodenWdh: [3, 3],
  teppich: ringTeppich([
    [1, "#7a2633"], [0.93, "#d9a441"], [0.9, "#7a2633"], [0.74, "#2c4a5a"], [0.7, "#d9a441"], [0.67, "#8c2f3c"],
    [0.45, "#d9a441"], [0.42, "#2c4a5a"], [0.2, "#d9a441"], [0.16, "#8c2f3c"],
  ]),
  tapete: bluetenTapete("#2c4743", "rgba(226, 198, 140, 0.16)"),
  tapeteWdh: [6, 2.4],
  holz: "#5a3a24",
  holzHell: "#8a5a36",
  // was man durch einen Durchgang von diesem Raum sieht: Boden- und Wandfarbe
  blickBoden: "#6f4a2c",
  blickWand: "#2c4743",
  decke: "#1e1a1c",
  vorhang: "#7c2232",
  lampe: "#1f3d36",
  tuer: "#7a4a2a",
  sofa: true,
  umkleide: true,
  regal: true,
  pflanze: true,
  bildMaler: abstrakt,
  // Bilder: [Saat, x, y, z, Drehung, Breite, Höhe] — die linke Wand gehört den Türen zu den anderen Räumen
  bilder: [
    [21, 7.94, 2.0, 2.8, -Math.PI / 2, 1.6, 1.15],
    [33, 7.94, 1.75, 0.7, -Math.PI / 2, 0.9, 1.25],
    [47, -2.5, 2.1, 7.94, Math.PI, 1.4, 1.0],
    [52, 2.6, 1.9, 7.94, Math.PI, 1.0, 1.3],
  ],
  deko: null,
};

export const THEMEN = {
  vierGewinnt: WOHNZIMMER,
  maedn: {
    ...WOHNZIMMER,
    boden: fliesenMaler("#b9523a", "#e6d3ae"),
    bodenWdh: [4, 4],
    teppich: viertelTeppich(["#d93a32", "#2f6fd6", "#2f9e4a", "#f2c21b"]),
    tapete: bretterTapete([150, 104, 62]),
    blickBoden: "#b9523a",
    blickWand: "#96683e",
    tapeteWdh: [5, 1],
    holz: "#3f6b4c",
    holzHell: "#e8dfc8",
    decke: "#3a2a1e",
    vorhang: "#c8372d",
    lampe: "#c8372d",
    tuer: "#2f6b4f",
    sofa: false,
    umkleide: false,
    regal: false,
    bilder: [
      [121, 7.94, 2.0, 3.4, -Math.PI / 2, 1.3, 1.0],
      [133, -2.5, 2.1, 7.94, Math.PI, 1.4, 1.0],
      [147, 2.6, 1.9, 7.94, Math.PI, 1.0, 1.3],
    ],
    deko: stubeDeko,
  },
  zeichnen: {
    ...WOHNZIMMER,
    boden: dielenMaler([186, 158, 118]),
    teppich: klecksTeppich(FARBTOEPFE),
    tapete: putzTapete("#e9e4d8", FARBTOEPFE),
    blickBoden: "#ba9e76",
    blickWand: "#e9e4d8",
    tapeteWdh: [4, 1],
    holz: "#b9b2a3",
    holzHell: "#f3efe4",
    decke: "#d8d2c4",
    vorhang: "#f1c453",
    lampe: "#2f6fd6",
    tuer: "#2f6fd6",
    sofa: false,
    umkleide: false,
    regal: false,
    pflanze: false,
    bildMaler: gemaelde,
    bilder: [
      [201, -2.6, 2.2, 7.94, Math.PI, 2.2, 1.5],
      [213, 1.9, 2.1, 7.94, Math.PI, 1.3, 1.7],
      [227, 7.94, 2.3, -3.2, -Math.PI / 2, 1.8, 1.4],
      [239, -3.9, 2.3, -7.94, 0, 1.6, 1.3],
      [251, 3.9, 2.3, -7.94, 0, 1.6, 1.3],
    ],
    deko: atelierDeko,
  },
  memory: {
    ...WOHNZIMMER,
    boden: dielenMaler([92, 70, 50]),
    bodenWdh: [2.5, 2.5],
    teppich: ringTeppich([[1, "#4a3a52"], [0.92, "#c9b27c"], [0.86, "#4a3a52"], [0.62, "#6b4e6e"], [0.58, "#c9b27c"], [0.54, "#3a2f44"], [0.2, "#c9b27c"], [0.16, "#6b4e6e"]], "#c9b27c"),
    tapete: bretterTapete([118, 90, 62]),
    blickBoden: "#5c4632",
    blickWand: "#765a3e",
    tapeteWdh: [5, 1],
    holz: "#4a3524",
    holzHell: "#6b4e34",
    decke: "#2a1f18",
    vorhang: "#8a7a5a",
    lampe: "#b8862f",
    tuer: "#6b4e6e",
    sofa: false,
    umkleide: false,
    regal: false,
    pflanze: false,
    bilder: [
      [411, -2.5, 2.1, 7.94, Math.PI, 1.4, 1.0],
      [423, 2.6, 1.9, 7.94, Math.PI, 1.0, 1.3],
    ],
    deko: dachbodenDeko,
  },
  schiffe: {
    ...WOHNZIMMER,
    boden: dielenMaler([104, 76, 50]),
    bodenWdh: [2.5, 2.5],
    teppich: ringTeppich([[1, "#1f3d5a"], [0.92, "#f3f1ea"], [0.86, "#1f3d5a"], [0.62, "#c8372d"], [0.57, "#f3f1ea"], [0.52, "#1f3d5a"], [0.2, "#f3f1ea"], [0.16, "#c8372d"]], "#f3f1ea"),
    tapete: bretterTapete([84, 112, 128]),
    blickBoden: "#684c32",
    blickWand: "#54707f",
    tapeteWdh: [5, 1],
    holz: "#1f3d5a",
    holzHell: "#d8c8a0",
    decke: "#20303c",
    vorhang: "#f3f1ea",
    lampe: "#c9982f",
    tuer: "#1f6f8f",
    sofa: false,
    umkleide: false,
    regal: false,
    pflanze: false,
    bildMaler: seestueck,
    bilder: [
      [511, -2.6, 2.1, 7.94, Math.PI, 1.6, 1.1],
      [523, 2.4, 2.0, 7.94, Math.PI, 1.3, 1.0],
      [537, 7.94, 2.0, 3.6, -Math.PI / 2, 1.5, 1.0],
      [541, -3.9, 2.2, -7.94, 0, 1.4, 1.0],
    ],
    deko: kajueteDeko,
  },
  kniffel: {
    ...WOHNZIMMER,
    boden: fliesenMaler("#2a2422", "#8a7458"),
    bodenWdh: [4, 4],
    teppich: ringTeppich([[1, "#0e3a26"], [0.93, "#c9982f"], [0.88, "#0e3a26"], [0.62, "#14503a"], [0.58, "#c9982f"], [0.54, "#0e3a26"], [0.2, "#c9982f"], [0.16, "#14503a"]], "#c9982f"),
    tapete: bluetenTapete("#4a1f26", "rgba(226, 190, 120, 0.2)"),
    blickBoden: "#5a4a3c",
    blickWand: "#4a1f26",
    holz: "#3a2014",
    holzHell: "#7b4a2a",
    decke: "#1c1416",
    vorhang: "#0e3a26",
    lampe: "#0e3a26",
    tuer: "#8c2f3c",
    sofa: false,
    umkleide: false,
    regal: false,
    pflanze: true,
    bilder: [
      [611, -2.5, 2.1, 7.94, Math.PI, 1.4, 1.0],
      [623, 2.6, 1.9, 7.94, Math.PI, 1.0, 1.3],
      [637, 7.94, 2.0, 4.2, -Math.PI / 2, 1.2, 0.9],
    ],
    deko: kneipeDeko,
  },
  // Der Flur: hier kommt man an. Kein Spieltisch — Garderobe mit Spiegel (die Umkleide), Sitzbank, Schirmständer und
  // rundherum die Durchgänge in die Räume.
  flur: {
    ...WOHNZIMMER,
    boden: dielenMaler([150, 114, 78]),
    teppich: ringTeppich([[1, "#8c2f3c"], [0.94, "#e2c98f"], [0.9, "#8c2f3c"], [0.5, "#a23a48"], [0.46, "#e2c98f"], [0.42, "#8c2f3c"]], "#e2c98f"),
    tapete: bluetenTapete("#cfc3a6", "rgba(120, 84, 40, 0.22)"),
    blickBoden: "#96724e",
    blickWand: "#cfc3a6",
    holz: "#6b4a30",
    holzHell: "#a87c4f",
    decke: "#e6dcc6",
    vorhang: "#2f6b4f",
    lampe: "#c9982f",
    tisch: false,
    fenster: false,
    snack: { x: 6.3, z: -6.3 },
    furz: { x: 0, z: -7.0 },
    schalterX: 0, // Lichtschalter in der Mitte der Vorderwand (über der Bank), links und rechts hängen Spielbilder
    sofa: false,
    umkleide: true,
    regal: false,
    pflanze: true,
    bilder: [
      [723, 0, 2.5, 7.94, Math.PI, 1.3, 0.9],
      [731, 0, 2.3, -7.94, 0, 2.2, 1.5],
    ],
    deko: flurDeko,
  },
};

/** Thema eines Spiels (unbekannt: Wohnzimmer). */
export const themaVon = (spielId) => THEMEN[spielId] || WOHNZIMMER;
