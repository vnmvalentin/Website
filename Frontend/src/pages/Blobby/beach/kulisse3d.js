// beach/kulisse3d.js — was rund ums Feld von Blobby 3D steht: Tribünen mit Publikum, Schiedsrichterstuhl, Stände
// und je Platz eigener Kleinkram (Strand: Steg, Rettungsturm, Segelboote · Nacht: Lagerfeuer, Lampions ·
// Schnee: Iglu, Schneemänner, Eisangler · Freibad: Sprungturm, Bahnen, Schwimmreifen).
//
// Damit das nichts kostet, gibt es pro Platz nur wenige Zeichenaufrufe:
//   · alles Feste ist EINE verschmolzene Form mit Farben an den Eckpunkten (keine Texturen, ein Material)
//   · das Publikum ist EINE Form, vielfach gesetzt (InstancedMesh), die Mützen eine zweite
//   · was selbst leuchtet (Flammen, Lampions) eine dritte, nur wo es das gibt
// Lichter kommen keine dazu — ihre Zahl bestimmt den Shader (docs/ARBEITSWEISE-SPIELE.md, Abschnitt 6).
//
// Freigehalten sind: der Streifen hinter den Grundlinien (dort hängt die Kamera hinter dem Aufschläger), ein
// Streifen neben den Banden (Kamera hinter einem Spieler, der zur Seite schaut) und auf der Kameraseite (+z)
// alles Hohe in Feldbreite — dort stehen die Zuschauerkamera und die Kamera des Hauptmenüs.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { SKIN_COLORS, FREIE_FARBEN } from "../../Worldflip/skins.js";

const TAU = Math.PI * 2;
const hash = (i, s = 0) => Math.abs((Math.sin(i * 12.9898 + s * 78.233) * 43758.5453) % 1);

const WEISS = "#f4f1e8";
const BUNT = ["#e2483d", "#f2b632", "#2a7fd4", "#3dbb6f", "#ff8a3d", "#f4f1e8"];

// Je Platz (Reihenfolge wie PLATZ_3D in look3d.js): Farben der Bauten und was dort steht
const THEMEN = [
  {
    art: "strand", holz: "#c9a273", holzDunkel: "#b58c5e", bank: "#f3ead8", wand: "#2b7fb8", blende: ["#2b7fb8", WEISS],
    mast: WEISS, standWand: "#e9dcc2", standDach: ["#e2483d", WEISS], hut: "kappe", hutAnteil: 0.35, dunkel: 0,
  },
  {
    art: "nacht", holz: "#8e7f93", holzDunkel: "#7a6c82", bank: "#b9b4c8", wand: "#274a86", blende: ["#274a86", "#b9b4c8"],
    mast: "#b9b4c8", standWand: "#a8a0b4", standDach: ["#b23a48", "#c9c4d6"], hut: "kappe", hutAnteil: 0.25, dunkel: 0.3,
  },
  {
    art: "schnee", holz: "#8a6a4c", holzDunkel: "#775a40", bank: "#f4f8fb", wand: "#b8443a", blende: ["#b8443a", "#f4f8fb"],
    mast: "#5a4030", standWand: "#8a6a4c", standDach: ["#f4f8fb", "#f4f8fb"], hut: "muetze", hutAnteil: 0.8, dunkel: 0,
  },
  {
    art: "freibad", holz: "#d9dde2", holzDunkel: "#c6cbd2", bank: "#2a9fd0", wand: "#f2b632", blende: ["#2a9fd0", WEISS],
    mast: WEISS, standWand: "#f4f1e8", standDach: ["#f2b632", WEISS], hut: "kappe", hutAnteil: 0.3, dunkel: 0,
  },
];

// ── Sammler: nimmt einzelne Formen, färbt sie und verschmilzt am Ende alles ───────────────────────────────
function sammler(dunkel) {
  const fest = [];
  const licht = [];
  const plaetze = [];
  let basis = new THREE.Matrix4();
  let basisDreh = 0;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  const nacht = new THREE.Color("#232a55");

  // farbe: "#rrggbb" oder Funktion (x, y, z der Dreiecksmitte in der Form) → "#rrggbb" (Streifen)
  function lege(liste, geo, farbe, x, y, z, dreh, mass, toenen) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    g.deleteAttribute("uv");
    const pos = g.attributes.position;
    const farben = new Float32Array(pos.count * 3);
    const fn = typeof farbe === "function" ? farbe : null;
    if (!fn) { c.set(farbe); if (toenen) c.lerp(nacht, dunkel); }
    for (let i = 0; i < pos.count; i += 3) {
      if (fn) {
        c.set(fn(
          (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3,
          (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3,
          (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3,
        ));
        if (toenen) c.lerp(nacht, dunkel);
      }
      for (let j = 0; j < 3; j++) farben.set([c.r, c.g, c.b], (i + j) * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(farben, 3));
    e.set(dreh?.[0] || 0, dreh?.[1] || 0, dreh?.[2] || 0, "YXZ");
    m.compose(p.set(x, y, z), q.setFromEuler(e), mass ? s.set(mass[0], mass[1], mass[2]) : s.set(1, 1, 1));
    m.premultiply(basis);
    g.applyMatrix4(m);
    liste.push(g);
  }

  const b = {
    teil: (geo, farbe, x, y, z, dreh, mass) => lege(fest, geo, farbe, x, y, z, dreh, mass, dunkel > 0),
    // leuchtet selbst (Flamme, Lampion): eigenes Material ohne Licht, wird nachts nicht abgedunkelt
    glut: (geo, farbe, x, y, z, dreh, mass) => lege(licht, geo, farbe, x, y, z, dreh, mass, false),
    // die folgenden stehen mit der Unterkante auf y
    kasten: (br, h, t, farbe, x, y, z, dreh) => b.teil(new THREE.BoxGeometry(br, h, t), farbe, x, y + h / 2, z, dreh),
    walze: (rOben, rUnten, h, farbe, x, y, z, seg = 8) => b.teil(new THREE.CylinderGeometry(rOben, rUnten, h, seg), farbe, x, y + h / 2, z),
    kegel: (r, h, farbe, x, y, z, seg = 8, dreh) => b.teil(new THREE.ConeGeometry(r, h, seg), farbe, x, y + h / 2, z, dreh),
    kugel: (r, farbe, x, y, z, mass, seg = 8) => b.teil(new THREE.SphereGeometry(r, seg, Math.max(4, seg - 2)), farbe, x, y, z, null, mass),
    // Etwas an einen Ort stellen und drehen: alles in fn zählt von dort aus
    an(x, z, ry, fn) {
      const alt = basis;
      const altDreh = basisDreh;
      basis = alt.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z));
      basisDreh += ry;
      fn();
      basis = alt;
      basisDreh = altDreh;
    },
    // Platz für einen Blob aus dem Publikum; ry = 0 schaut nach vorn (+z des Bauteils)
    sitz(x, y, z, ry = 0, mehr = null) {
      p.set(x, y, z).applyMatrix4(basis);
      plaetze.push({ x: p.x, y: p.y, z: p.z, ry: basisDreh + ry, ...mehr });
    },
    plaetze,
    fertig() {
      const form = fest.length ? mergeGeometries(fest) : null;
      const leucht = licht.length ? mergeGeometries(licht) : null;
      for (const g of fest) g.dispose();
      for (const g of licht) g.dispose();
      return { form, leucht };
    },
  };
  return b;
}

// Streifen quer über eine Form der Breite `breite` (in x), abwechselnd in den Farben
const streifenX = (breite, zahl, farben) => (x) => farben[Math.min(zahl - 1, Math.max(0, Math.floor(((x + breite / 2) / breite) * zahl))) % farben.length];
const streifenZ = (tiefe, zahl, farben) => (x, y, z) => farben[Math.min(zahl - 1, Math.max(0, Math.floor(((z + tiefe / 2) / tiefe) * zahl))) % farben.length];
const streifenRund = (zahl, farben) => (x, y, z) => farben[Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * zahl) % farben.length];

// ── Bauteile (jeweils um den eigenen Ursprung, vorn ist +z) ───────────────────────────────────────────────

// Leine zwischen zwei Masten mit Wimpeln (nachts Lampions), hängt in der Mitte durch
function kette(b, t, x0, x1, y, z, zahl) {
  const sack = Math.abs(x1 - x0) * 0.035;
  let vx = 0, vy = 0;
  for (let i = 0; i <= zahl; i++) {
    const u = i / zahl;
    const x = x0 + (x1 - x0) * u;
    const yy = y - sack * 4 * u * (1 - u);
    if (i > 0) {
      const dx = x - vx, dy = yy - vy;
      b.teil(new THREE.BoxGeometry(Math.hypot(dx, dy), 1.6, 1.6), "#3a3a44", (x + vx) / 2, (yy + vy) / 2, z, [0, 0, Math.atan2(dy, dx)]);
    }
    if (i > 0 && i < zahl) {
      const farbe = BUNT[i % (BUNT.length - 1)];
      if (t.art === "nacht") b.glut(new THREE.SphereGeometry(8, 8, 6), ["#ffd27a", "#ff9a5a", "#ffe9b0"][i % 3], x, yy - 9, z, null, [1, 1.25, 1]);
      else b.teil(new THREE.ConeGeometry(10, 24, 4), farbe, x, yy - 12, z, [Math.PI, 0, 0], [1, 1, 0.12]);
    }
    vx = x;
    vy = yy;
  }
}

// Tribüne: Die Stufen steigen nach +z an, das Publikum schaut nach −z (deshalb stellt baue() sie gedreht auf)
const STUFE_T = 78;
const STUFE_H = 50;
function tribuene(b, t, laenge, reihen, nr, fuellung) {
  for (let r = 0; r < reihen; r++) {
    b.kasten(laenge, (r + 1) * STUFE_H, STUFE_T, r % 2 ? t.holz : t.holzDunkel, 0, 0, r * STUFE_T + STUFE_T / 2);
    b.kasten(laenge, 5, STUFE_T * 0.56, t.bank, 0, (r + 1) * STUFE_H, r * STUFE_T + STUFE_T * 0.5);
  }
  // Blende vorn in den Farben des Platzes
  const felder = Math.max(4, Math.round(laenge / 130));
  b.teil(new THREE.BoxGeometry(laenge + 10, STUFE_H * 0.74, 6, felder, 1, 1), streifenX(laenge + 10, felder, t.blende), 0, STUFE_H * 0.37, -3);
  // Rückwand mit Abschluss, an den Ecken Masten mit einer Wimpelkette
  const hinten = reihen * STUFE_T + 5;
  const wandH = reihen * STUFE_H + 96;
  b.kasten(laenge, wandH, 10, t.wand, 0, 0, hinten);
  b.kasten(laenge + 12, 8, 18, t.art === "schnee" ? "#f4f8fb" : t.bank, 0, wandH, hinten);
  const mastH = wandH + 150;
  for (const seite of [-1, 1]) b.walze(4, 5, mastH, t.mast, seite * (laenge / 2 + 8), 0, hinten, 6);
  kette(b, t, -laenge / 2 - 8, laenge / 2 + 8, mastH - 6, hinten, Math.round(laenge / 62));
  if (t.art === "schnee") for (let i = 0; i < 5; i++) b.kugel(40 + hash(i, nr) * 30, "#f4f8fb", (hash(i, nr + 3) - 0.5) * laenge, 0, -30 - hash(i, nr + 5) * 30, [1.5, 0.35, 1], 7);
  // Plätze: je Reihe versetzt, ein paar bleiben frei
  const zahl = Math.floor((laenge - 50) / 82);
  for (let r = 0; r < reihen; r++) {
    for (let i = 0; i < zahl; i++) {
      const k = nr * 131 + r * 17 + i;
      if (hash(k, 4) > fuellung) continue;
      const x = (i - (zahl - 1) / 2) * 82 + (r % 2 ? 20 : -20) + (hash(k, 5) - 0.5) * 16;
      b.sitz(x, (r + 1) * STUFE_H + 5, r * STUFE_T + STUFE_T * 0.5, Math.PI);
    }
  }
}

// Hochstuhl des Schiedsrichters am Netz
function schiriStuhl(b) {
  for (const x of [-24, 24]) for (const z of [-22, 22]) b.walze(3, 3.5, 172, WEISS, x, 0, z, 6);
  for (let i = 1; i <= 4; i++) b.kasten(48, 4, 4, WEISS, 0, i * 34, 22);
  b.kasten(64, 6, 58, "#2b7fb8", 0, 172, 0);
  b.kasten(64, 44, 5, "#2b7fb8", 0, 178, -27);
  b.sitz(0, 178, 0, 0, { farbe: "#f1ede4", still: true });
}

// Verkaufsstand mit gestreifter Markise, Theke, zwei Hockern und jemandem hinter der Theke
function stand(b, t, schild) {
  b.kasten(232, 206, 6, t.standWand, 0, 0, -60);
  for (const x of [-116, 116]) b.kasten(6, 80, 126, t.standWand, x, 0, 0);
  b.kasten(238, 80, 36, t.standWand, 0, 0, 46);
  b.kasten(256, 6, 54, t.holz, 0, 80, 46);
  for (const x of [-114, 114]) b.walze(4, 4, 126, t.mast, x, 80, 58, 6);
  b.teil(new THREE.BoxGeometry(276, 6, 196, 9, 1, 1), streifenX(276, 9, t.standDach), 0, 212, 10, [0.2, 0, 0]);
  if (t.art === "schnee") b.teil(new THREE.BoxGeometry(260, 14, 180), "#f4f8fb", 0, 222, 6, [0.2, 0, 0]);
  // Waren auf der Theke
  for (const [i, x] of [-86, -58, 64, 92].entries()) b.walze(7, 6, 18, BUNT[i], x, 86, 46, 8);
  // Kiste, auf der die Bedienung steht
  b.kasten(54, 34, 50, t.holzDunkel, 10, 0, -14);
  b.sitz(10, 34, -14, 0, { farbe: "#f1ede4", still: true });
  for (const x of [-64, 70]) {
    b.walze(2.5, 2.5, 46, "#8d93a6", x, 0, 112, 6);
    b.walze(15, 15, 5, t.standDach[0], x, 46, 112, 10);
  }
  b.sitz(-64, 51, 112, Math.PI, { still: true });
  // Schild auf dem Dach
  if (schild === "eis") {
    b.kegel(20, 60, "#d9a55a", 0, 226, -40, 8, [Math.PI, 0, 0]);
    b.kugel(22, "#ff9ec4", 0, 296, -40);
    b.kugel(17, "#fff3d6", 0, 322, -40);
  } else if (schild === "becher") {
    b.walze(24, 17, 56, "#ff8a3d", 0, 226, -40, 10);
    b.walze(25, 25, 4, WEISS, 0, 282, -40, 10);
    b.teil(new THREE.CylinderGeometry(2, 2, 46, 5), "#e2483d", 8, 300, -40, [0, 0, -0.3]);
  } else if (schild === "kamin") {
    b.kasten(30, 64, 30, "#6e5846", 60, 214, -30);
    b.kasten(36, 8, 36, "#f4f8fb", 60, 278, -30);
  }
  if (t.art === "nacht") for (const x of [-80, 0, 80]) b.glut(new THREE.SphereGeometry(9, 8, 6), "#ffd27a", x, 178, 60, null, [1, 1.25, 1]);
}

function liege(b, farbe) {
  for (const [x, z] of [[-15, -34], [15, -34], [-15, 48], [15, 48]]) b.kasten(4, 16, 4, WEISS, x, 0, z);
  b.kasten(36, 4, 100, farbe, 0, 16, 8);
  b.teil(new THREE.BoxGeometry(36, 4, 52), farbe, 0, 37, -58, [0.95, 0, 0]);
}

function schirm(b, h, farbe) {
  b.walze(2.5, 2.5, h, WEISS, 0, 0, 0, 6);
  b.teil(new THREE.ConeGeometry(h * 0.46, h * 0.17, 12, 1), streifenRund(12, [farbe, "#fbfbf6"]), 0, h * 0.93, 0);
}

// Zwei Liegen unter einem Schirm, daneben ein Handtuch
function liegeplatz(b, nr, mitSchirm = true) {
  const farbe = BUNT[nr % 5];
  b.an(-34, 0, 0.08, () => liege(b, farbe));
  b.an(34, 0, -0.08, () => liege(b, BUNT[(nr + 2) % 5]));
  if (mitSchirm) b.an(0, -52, 0, () => schirm(b, 250, farbe));
  b.teil(new THREE.BoxGeometry(56, 1.6, 116, 1, 1, 7), streifenZ(116, 7, [BUNT[(nr + 1) % 5], WEISS]), 104, 1.2, 14, [0, 0.3, 0]);
}

// Rettungsturm (im Freibad der Bademeister): Häuschen auf Stelzen, vorn sitzt jemand
function turm(b, farbe) {
  for (const x of [-48, 48]) for (const z of [-48, 48]) b.walze(5, 6, 150, "#b58c5e", x, 0, z, 6);
  b.kasten(128, 8, 128, "#c9a273", 0, 150, 0);
  b.kasten(100, 84, 78, WEISS, 0, 158, -18);
  b.kasten(102, 16, 80, farbe, 0, 186, -18);
  b.teil(new THREE.ConeGeometry(86, 38, 4), farbe, 0, 261, -18, [0, Math.PI / 4, 0]);
  for (const x of [-60, 60]) b.kasten(4, 30, 4, WEISS, x, 158, 58);
  b.kasten(124, 4, 4, WEISS, 0, 188, 58);
  // Leiter schräg nach vorn
  for (const x of [-16, 16]) b.teil(new THREE.BoxGeometry(4, 176, 4), "#b58c5e", x, 77, 104, [0.5, 0, 0]);
  for (let i = 1; i <= 4; i++) b.kasten(30, 3, 4, "#b58c5e", 0, i * 30, 62 + (5 - i) * 16.4);
  b.walze(1.5, 1.5, 70, WEISS, 40, 242, -18, 5);
  b.teil(new THREE.BoxGeometry(34, 20, 1.5), "#e2483d", 58, 300, -18);
  b.sitz(-20, 158, 40, 0, { farbe: farbe, still: true });
}

function segelboot(b, rumpf, segel) {
  b.teil(new THREE.SphereGeometry(1, 8, 6), rumpf, 0, 8, 0, null, [70, 20, 24]);
  b.kasten(96, 4, 30, WEISS, 0, 16, 0);
  b.walze(2, 2, 170, WEISS, 6, 16, 0, 5);
  b.teil(new THREE.ConeGeometry(52, 140, 3), segel, -22, 100, 0, [0, Math.PI / 6, 0], [1, 1, 0.06]);
  b.teil(new THREE.ConeGeometry(34, 110, 3), WEISS, 34, 84, 0, [0, Math.PI / 6 + Math.PI, 0], [1, 1, 0.06]);
}

// Ständer mit Brettern (Surfbretter, im Schnee Ski)
function brettStaender(b, ski) {
  for (const x of [-100, 100]) b.kasten(6, 96, 6, "#8a6a4c", x, 0, 0);
  b.kasten(212, 6, 6, "#8a6a4c", 0, 92, 0);
  const zahl = ski ? 7 : 4;
  for (let i = 0; i < zahl; i++) {
    const x = (i - (zahl - 1) / 2) * (ski ? 26 : 46);
    const mass = ski ? [5, 88, 1.6] : [21, 98, 4];
    b.teil(new THREE.SphereGeometry(1, 8, 6), ski ? BUNT[i % 4] : streifenX(2, 3, [BUNT[i], WEISS, BUNT[i]]), x, mass[1] * 0.96, 12, [-0.16, 0, 0], mass);
  }
}

function sandburg(b) {
  const sand = "#d9b77e";
  b.kasten(96, 22, 96, sand, 0, 0, 0);
  for (const x of [-44, 44]) for (const z of [-44, 44]) {
    b.walze(13, 16, 44, sand, x, 0, z, 8);
    b.kegel(15, 20, "#c9a567", x, 44, z, 8);
  }
  b.walze(17, 21, 62, sand, 0, 14, 0, 8);
  b.kegel(20, 26, "#c9a567", 0, 76, 0, 8);
  b.walze(1, 1, 30, WEISS, 0, 100, 0, 4);
  b.teil(new THREE.BoxGeometry(16, 10, 1), "#e2483d", 9, 124, 0);
}

// Steg ins Wasser, am Ende sitzt jemand
function steg(b, laenge) {
  b.teil(new THREE.BoxGeometry(72, 6, laenge, 1, 1, Math.round(laenge / 40)), streifenZ(laenge, Math.round(laenge / 40), ["#b58c5e", "#a57d52"]), 0, 21, laenge / 2);
  for (let z = 30; z < laenge; z += 130) for (const x of [-32, 32]) b.walze(5, 5, 44, "#7d5c3c", x, -14, z, 6);
  b.sitz(0, 24, laenge - 30, 0, { still: true });
}

function schneemann(b, nr) {
  b.kugel(36, "#f4f8fb", 0, 30, 0);
  b.kugel(26, "#f4f8fb", 0, 80, 0);
  b.kugel(18, "#f4f8fb", 0, 116, 0);
  b.teil(new THREE.ConeGeometry(3.4, 18, 6), "#ff8a3d", 0, 116, 24, [Math.PI / 2, 0, 0]);
  for (const x of [-6.5, 6.5]) b.kugel(2.4, "#14121a", x, 122, 16, null, 5);
  for (const y of [70, 82, 94]) b.kugel(2.6, "#14121a", 0, y, 25.4 - Math.abs(y - 82) * 0.2, null, 5);
  for (const seite of [-1, 1]) b.teil(new THREE.BoxGeometry(44, 2.4, 2.4), "#5a4030", seite * 40, 92, 0, [0, 0, seite * 0.45]);
  if (nr % 2) {
    b.walze(13, 13, 18, "#14121a", 0, 131, 0, 10);
    b.walze(19, 19, 2.5, "#14121a", 0, 130, 0, 10);
  } else {
    b.walze(11, 14, 16, "#b8443a", 0, 130, 0, 10);
  }
  b.teil(new THREE.TorusGeometry(15, 4, 5, 12), BUNT[nr % 4], 0, 101, 0, [Math.PI / 2, 0, 0]);
}

function iglu(b) {
  const bloecke = (x, y) => (Math.floor(y / 22) % 2 ? "#e4eef5" : "#f4f8fb");
  b.teil(new THREE.SphereGeometry(118, 14, 6, 0, TAU, 0, Math.PI / 2), bloecke, 0, 0, 0);
  b.teil(new THREE.CylinderGeometry(40, 40, 70, 10, 1, false, 0, Math.PI), "#e4eef5", 0, 0, 122, [Math.PI / 2, Math.PI / 2, 0]);
  b.teil(new THREE.CircleGeometry(31, 10, 0, Math.PI), "#27313f", 0, 0, 157.5);
}

function schlitten(b) {
  for (const x of [-13, 13]) {
    b.kasten(3, 3, 78, "#8d93a6", x, 0, 0);
    for (const z of [-24, 24]) b.kasten(3, 14, 3, "#8a6a4c", x, 3, z);
  }
  b.teil(new THREE.BoxGeometry(34, 3, 70, 3, 1, 1), streifenX(34, 3, ["#b8443a", "#c9a273", "#b8443a"]), 0, 18.5, 0);
}

// Eisangler: Hocker, Angel, Loch im Eis
function eisangler(b) {
  b.teil(new THREE.CircleGeometry(26, 12), "#27485e", 0, 1.8, 70, [-Math.PI / 2, 0, 0]);
  b.walze(14, 12, 26, "#8a6a4c", 0, 0, 0, 8);
  b.teil(new THREE.BoxGeometry(2, 2, 96), "#5a4030", 22, 62, 44, [-0.45, 0, 0]);
  b.teil(new THREE.BoxGeometry(0.8, 78, 0.8), "#d8dde4", 22, 42, 86);
  b.sitz(0, 26, 0, 0, { still: true });
}

function lagerfeuer(b) {
  for (let i = 0; i < 9; i++) b.kugel(11, i % 2 ? "#6f6a7a" : "#8a8494", Math.cos((i / 9) * TAU) * 44, 5, Math.sin((i / 9) * TAU) * 44, [1, 0.7, 1], 6);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    b.teil(new THREE.CylinderGeometry(4.5, 5.5, 62, 6), "#4a3526", Math.cos(a) * 14, 26, Math.sin(a) * 14, [Math.sin(a) * -0.5, 0, Math.cos(a) * 0.5]);
  }
  b.glut(new THREE.ConeGeometry(22, 70, 7), "#ff8a2a", 0, 44, 0);
  b.glut(new THREE.ConeGeometry(13, 50, 7), "#ffd24a", 4, 38, 3);
  b.glut(new THREE.ConeGeometry(10, 36, 6), "#ff5a2a", -14, 28, -6);
  // Baumstämme zum Sitzen, darauf die Runde
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.5;
    const x = Math.cos(a) * 150, z = Math.sin(a) * 150;
    b.teil(new THREE.CylinderGeometry(15, 15, 120, 8), "#6d4a2f", x, 15, z, [0, -a, Math.PI / 2]);
    for (const seite of [-34, 34]) {
      if (hash(i * 2 + seite, 9) > 0.75) continue;
      b.sitz(x - Math.sin(a) * seite, 28, z + Math.cos(a) * seite, Math.atan2(-x, -z), { still: true });
    }
  }
}

function fackel(b) {
  b.walze(3, 3, 130, "#6d4a2f", 0, 0, 0, 6);
  b.walze(8, 5, 16, "#4a3526", 0, 126, 0, 8);
  b.glut(new THREE.ConeGeometry(8, 30, 6), "#ffb43a", 0, 156, 0);
}

function sprungturm(b) {
  b.kasten(46, 330, 46, "#d9dde2", 0, 0, 0);
  for (const [y, weit] of [[150, 150], [320, 190]]) {
    b.kasten(58, 8, weit, "#f4f1e8", 0, y, -weit / 2 + 23);
    b.kasten(54, 2, 60, "#2a9fd0", 0, y + 8, -weit + 53);
    for (const x of [-27, 27]) b.kasten(3, 34, weit - 70, "#8d93a6", x, y + 8, -weit / 2 + 58);
  }
  for (const x of [-12, 12]) b.kasten(3, 330, 3, "#8d93a6", x, 0, 26);
  for (let y = 24; y < 320; y += 26) b.kasten(24, 3, 3, "#8d93a6", 0, y, 26);
  b.sitz(0, 330, -130, Math.PI);
}

// ── Aufstellung je Platz ──────────────────────────────────────────────────────────────────────────────────

function baue(t, L, W, low) {
  const b = sammler(t.dunkel);
  const fuellung = low ? 0.5 : 0.88;
  const meer = -W - 1100;                       // dort beginnt das Wasser (renderBeach.js)

  // Tribünen: eine an der Wasserseite, je eine hinter den Grundlinien. Der Abstand ist so groß, dass die Kamera
  // auch ganz herausgefahren (blick.js ZOOM_MAX: gut 500 hinter dem Spieler) nicht hineinreicht — sonst füllen
  // die vorderen Stufen das halbe Bild.
  b.an(0, -W - 520, Math.PI, () => tribuene(b, t, L, 3, 1, fuellung));
  b.an(L + 620, 0, Math.PI / 2, () => tribuene(b, t, W * 1.5, 3, 2, fuellung));
  b.an(-L - 620, 0, -Math.PI / 2, () => tribuene(b, t, W * 1.5, 3, 3, fuellung));
  b.an(0, -W - 84, 0, () => schiriStuhl(b));

  const rechts = L * 0.5 + 250;
  const links = -rechts;
  b.an(rechts, -W - 610, -0.25, () => stand(b, t, { strand: "becher", nacht: "becher", schnee: "kamin", freibad: "eis" }[t.art]));

  if (t.art === "strand" || t.art === "nacht") {
    b.an(links - 150, -W - 620, 0.3, () => brettStaender(b, false));
    b.an(links + 60, -W - 430, 0.2, () => liegeplatz(b, 0));
    b.an(L + 270, W + 350, Math.PI + 0.5, () => liegeplatz(b, 1));
    b.an(-L - 270, W + 350, Math.PI - 0.5, () => liegeplatz(b, 2));
    b.an(L * 0.12, meer + 170, Math.PI, () => liegeplatz(b, 3));
    b.an(L * 0.8, meer + 200, 0, () => turm(b, "#e2483d"));
    b.an(-L * 0.95, meer + 110, Math.PI, () => steg(b, 720));
    b.an(-L * 0.74, W + 330, 0.4, () => sandburg(b));
    b.an(-L * 0.35, meer - 1250, 0.3, () => segelboot(b, "#2a7fd4", "#f4f1e8"));
    b.an(L * 1.05, meer - 2100, -0.5, () => segelboot(b, "#e2483d", "#f2b632"));
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * L * 0.55 + 90;
      b.walze(12, 12, 22, i % 2 ? "#e2483d" : WEISS, x, -4, meer - 520, 8);
      b.kegel(12, 20, i % 2 ? WEISS : "#e2483d", x, 18, meer - 520, 8);
    }
    if (t.art === "nacht") {
      b.an(links - 80, meer + 240, 0, () => lagerfeuer(b));
      for (const [x, z] of [[rechts - 190, -W - 500], [rechts + 150, -W - 470], [-L * 0.25, meer + 150], [L * 0.45, meer + 150]]) b.an(x, z, 0, () => fackel(b));
    }
  } else if (t.art === "schnee") {
    b.an(links - 130, -W - 620, 0.3, () => brettStaender(b, true));
    b.an(links + 40, -W - 440, -0.4, () => schlitten(b));
    b.an(links + 130, -W - 380, 0.9, () => schlitten(b));
    b.an(L * 1.05, meer + 260, -0.5, () => iglu(b));
    b.an(rechts + 230, -W - 380, -0.5, () => schneemann(b, 0));
    b.an(L + 250, W + 330, Math.PI + 0.6, () => schneemann(b, 1));
    b.an(-L - 250, W + 340, Math.PI - 0.6, () => schneemann(b, 2));
    b.an(-L * 0.74, W + 320, Math.PI, () => schneemann(b, 3));
    b.an(-L * 0.5, meer - 330, Math.PI, () => eisangler(b));
    for (let i = 0; i < 9; i++) {
      const x = (hash(i, 21) - 0.5) * (L * 2 + 1400);
      b.kugel(50 + hash(i, 22) * 50, "#f4f8fb", x, 0, meer + 60 + hash(i, 23) * 90, [1.7, 0.3, 1], 7);
    }
  } else {
    // Freibad: Becken mit Bahnen, Startblöcken und Sprungturm
    b.an(-L * 1.02, meer + 50, 0, () => sprungturm(b));
    for (let i = 0; i < 6; i++) {
      const x = -L * 0.85 + i * 120;
      b.kasten(44, 30, 50, "#f4f1e8", x, 0, meer + 26);
      b.kasten(44, 4, 50, "#2a9fd0", x, 30, meer + 26);
      if (i < 5) b.teil(new THREE.BoxGeometry(6, 6, 2400, 1, 1, 48), streifenZ(2400, 48, ["#e2483d", WEISS]), x + 60, 2, meer - 1210);
    }
    for (const [i, [x, z]] of [[-L * 0.2, -260], [L * 0.95, -420], [-L * 1.2, -640], [L * 1.35, -900]].entries()) {
      b.teil(new THREE.TorusGeometry(28, 10, 6, 14), streifenRund(8, [BUNT[i], WEISS]), x, 5, meer + z, [Math.PI / 2, 0, 0]);
    }
    b.teil(new THREE.BoxGeometry(56, 9, 130, 1, 1, 6), streifenZ(130, 6, ["#ff8a3d", WEISS]), L * 0.45, 4, meer - 330, [0, 0.5, 0]);
    b.an(L * 0.95, meer + 210, 0, () => turm(b, "#f2b632"));
    b.an(links + 20, -W - 440, 0.2, () => liegeplatz(b, 0, false));
    b.an(links - 190, -W - 470, 0.35, () => liegeplatz(b, 2, false));
    b.an(L + 270, W + 350, Math.PI + 0.5, () => liegeplatz(b, 1, false));
    b.an(-L - 270, W + 350, Math.PI - 0.5, () => liegeplatz(b, 3, false));
    b.an(L * 0.2, meer + 190, Math.PI, () => liegeplatz(b, 4, false));
  }
  return b;
}

// ── Publikum ──────────────────────────────────────────────────────────────────────────────────────────────

// Ein Blob wie die Spielfiguren (Worldflip/scene/avatars.js, Maßstab 40), stark vereinfacht und als EINE Form.
// Die Farbe kommt je Blob dazu und wird mit den Eckpunkt-Farben malgenommen: Kopf hell, Körper etwas dunkler.
function blobForm() {
  const b = sammler(0);
  // wie die Spielfiguren seit dem 20.11.2026: kürzerer Körper auf Beinen, Arme hängen an den Seiten (blobRig.js)
  b.teil(new THREE.CapsuleGeometry(16.8, 7.6, 3, 10), "#dcdcdc", 0, 41.2, 0);
  b.teil(new THREE.SphereGeometry(17.2, 12, 9), "#ffffff", 0, 71.2, 0);
  for (const s of [-1, 1]) {
    b.teil(new THREE.CapsuleGeometry(3.9, 20, 2, 6), "#dcdcdc", s * 7.4, 14, 0);
    b.teil(new THREE.SphereGeometry(1, 7, 5), "#ffffff", s * 7.6, 3.6, 3.4, null, [5.6, 3.8, 8.4]);
    b.teil(new THREE.CapsuleGeometry(3.1, 22, 2, 6), "#dcdcdc", s * 18.4, 38.5, 0.5, [0, 0, s * 0.2]);
    b.teil(new THREE.SphereGeometry(5.6, 7, 5), "#ffffff", s * 21.4, 25, 0.8);
  }
  for (const x of [-6.4, 6.4]) b.teil(new THREE.SphereGeometry(3.3, 7, 5), "#101014", x, 73.4, 15.2, null, [1, 1.35, 0.6]);
  return b.fertig().form;
}

function hutForm(art) {
  const b = sammler(0);
  if (art === "muetze") {
    b.teil(new THREE.SphereGeometry(18.6, 10, 5, 0, TAU, 0, Math.PI / 2), "#ffffff", 0, 73, 0);
    b.teil(new THREE.TorusGeometry(18, 3.6, 5, 12), "#d8d8d8", 0, 74, 0, [Math.PI / 2, 0, 0]);
    b.teil(new THREE.SphereGeometry(6.5, 7, 5), "#e8e8e8", 0, 94, 0);
  } else {
    b.teil(new THREE.SphereGeometry(18.4, 10, 5, 0, TAU, 0, Math.PI / 2), "#ffffff", 0, 74, 0);
    b.teil(new THREE.CylinderGeometry(15, 15, 2, 10, 1, false, -1, 2), "#b9b9b9", 0, 75.5, 8);
  }
  return b.fertig().form;
}

const NAH = 190;   // so nah an der Kamera verschwindet ein Blob aus dem Publikum
const HUT_FARBEN = ["#e2483d", "#2a7fd4", "#f2b632", "#f4f1e8", "#3dbb6f", "#8d5fd3"];

/**
 * Kulisse rund ums Feld, wechselt mit dem Platz.
 * @param {{ scene: THREE.Scene, L: number, W: number, low: boolean }} teile  L/W = halbe Feldlänge/-breite; low = Sparmodus
 */
export function kulisseWechsler({ scene, L, W, low }) {
  let aktuell = -1;
  let frei = [];
  let gruppe = null;
  let leute = [];
  let menge = null;
  let huete = null;
  let warRally = false;
  let runde = 0;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const hoch = new THREE.Vector3(0, 1, 0);
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();

  function leere() {
    if (gruppe) scene.remove(gruppe);
    for (const d of frei) d.dispose();
    frei = [];
    gruppe = null;
    leute = [];
    menge = null;
    huete = null;
  }

  function stelle(l, huepf, stauch) {
    q.setFromAxisAngle(hoch, l.yaw);
    if (stauch > 0) m.compose(p.set(l.x, l.y + huepf, l.z), q, s.set(l.mass, l.mass * stauch, l.mass));
    else m.makeScale(0, 0, 0);
    menge.setMatrixAt(l.nr, m);
    if (l.hut >= 0) huete.setMatrixAt(l.hut, m);
  }

  function setze(platz) {
    const nr = THEMEN[platz] ? platz : 0;
    if (nr === aktuell) return;
    aktuell = nr;
    leere();
    const own = (x) => { frei.push(x); return x; };
    const t = THEMEN[nr];
    const b = baue(t, L, W, low);
    const { form, leucht } = b.fertig();
    gruppe = new THREE.Group();
    // Die Formen liegen rund ums Feld verteilt: ein Sichttest über alles zusammen wäre immer wahr
    const feste = new THREE.Mesh(own(form), own(new THREE.MeshLambertMaterial({ vertexColors: true })));
    feste.frustumCulled = false;
    gruppe.add(feste);
    if (leucht) {
      const hell = new THREE.Mesh(own(leucht), own(new THREE.MeshBasicMaterial({ vertexColors: true })));
      hell.frustumCulled = false;
      gruppe.add(hell);
    }

    leute = b.plaetze.map((pl, i) => ({
      ...pl, nr: i, hut: -1, yaw: pl.ry,
      mass: pl.still ? 1 : 0.9 + hash(i, 31) * 0.2,
      takt: 0.8 + hash(i, 32) * 0.5, phase: hash(i, 33) * TAU, jubel: 0,
    }));
    const mitHut = leute.filter((l, i) => !l.farbe && hash(i, 34) < t.hutAnteil);
    mitHut.forEach((l, i) => { l.hut = i; });
    const mat = own(new THREE.MeshLambertMaterial({ vertexColors: true }));
    menge = new THREE.InstancedMesh(own(blobForm()), mat, leute.length);
    menge.frustumCulled = false;
    huete = new THREE.InstancedMesh(own(hutForm(t.hut)), mat, Math.max(1, mitHut.length));
    huete.count = mitHut.length;
    huete.frustumCulled = false;
    for (const l of leute) {
      // die Farben der Spielfiguren, ein wenig aufgehellt (der Körper wird über die Eckpunkt-Farbe wieder dunkler)
      c.set(l.farbe || SKIN_COLORS[Math.floor(hash(l.nr, 35) * FREIE_FARBEN)].hex).lerp(new THREE.Color("#ffffff"), 0.1);
      menge.setColorAt(l.nr, c);
      if (l.hut >= 0) huete.setColorAt(l.hut, c.set(HUT_FARBEN[Math.floor(hash(l.nr, 36) * HUT_FARBEN.length)]));
      stelle(l, 0, 1);
    }
    own(menge);
    own(huete);
    gruppe.add(menge, huete);
    scene.add(gruppe);
  }

  /**
   * Das Publikum lebt: schaut dem Ball nach, wippt und springt nach einem Punkt auf. Im Sparmodus steht es still.
   * @param zeit  Laufzeit in ms   @param dt  ms seit dem letzten Bild
   * @param ball  { x, z }         @param rally  läuft gerade ein Ballwechsel
   * @param kamera  Ort der Kamera: Wer ihr im Weg stünde, wird nicht gezeichnet. Mit weit herausgefahrener Kamera
   *                (Mausrad) kann sie hinter einem Spieler an der Bande bis in die Tribüne reichen.
   */
  function update(zeit, dt, ball, rally, kamera) {
    if (!menge || low) return;
    if (warRally && !rally) {
      runde += 1;
      for (const l of leute) if (!l.still && hash(l.nr, 40 + runde) < 0.7) l.jubel = 1 + hash(l.nr, 50 + runde) * 0.6;
    }
    warRally = rally;
    const k = 1 - Math.exp(-dt / 260);
    const ab = Math.exp(-dt / 650);
    for (const l of leute) {
      let d = Math.atan2(ball.x - l.x, ball.z - l.z) - l.ry;
      while (d > Math.PI) d -= TAU;
      while (d < -Math.PI) d += TAU;
      const ziel = l.ry + Math.max(-0.85, Math.min(0.85, d));
      l.yaw += (ziel - l.yaw) * k;
      l.jubel *= ab;
      const huepf = l.jubel > 0.05 ? Math.abs(Math.sin(zeit * 0.011 * l.takt + l.phase)) * 30 * Math.min(1, l.jubel) : 0;
      const imWeg = (l.x - kamera.x) ** 2 + (l.z - kamera.z) ** 2 < NAH * NAH;
      stelle(l, huepf, imWeg ? 0 : 1 + Math.sin(zeit * 0.003 * l.takt + l.phase) * 0.025);
    }
    menge.instanceMatrix.needsUpdate = true;
    if (huete.count) huete.instanceMatrix.needsUpdate = true;
  }

  return { setze, update, dispose: leere };
}
