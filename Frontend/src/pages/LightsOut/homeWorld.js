// homeWorld.js — Lenas Wohnung, der Anfang von Lights Out (Ablauf: prolog.js).
//
// Grundriss (Meter, x nach Osten, z nach Süden):
//   Wohnzimmer  x 0…5,   z 0…4,4   Esstisch unter der Glühbirne, Sofa, Fenster nach Westen, Konsole mit Telefon
//   Flur        x 5…6,6, z 0…6,4   Durchgang zum Wohnzimmer bei z 1,6…2,6; Kommode an der Ostwand
//   Bad         x 3…5,   z 4,4…6,4 Tür zum Flur bei z 5,0…5,9; Wanne an der Westwand, Waschbecken im Norden
//   Küche       x 0…3,   z 4,4…7,0 Durchgang vom Wohnzimmer bei x 2,1…2,95; Zeile an der Südwand: Kühlschrank,
//                                  Spüle, Herd, Ablage mit Topf, Tellern und Nudeln
//   Wohnungstür in der Nordwand des Flurs (dahinter das Treppenhaus), Schlafzimmertür in seiner Südwand
//   Treppenhaus x 4,4…8,9, z −4,5…0 Podest vor der Tür; östlich davon Lauf A nach Norden hinunter (x 6,5…7,6),
//                                  Zwischenpodest im Norden, Lauf B nach Süden hinunter (x 7,75…8,85)
//   Keller      x 6,72…8,9, z −1,2…6,8, Boden bei y = −3,06 (liegt im Grundriss östlich NEBEN der Wohnung, damit
//                                  die Hindernisse flach bleiben können): Gang, westlich drei Lattenabteile
//                                  (das mittlere gehört Lena), am Südende der Sicherungskasten
// Höhe des Bodens an jeder Stelle: bodenY(x, z).
// Die Lichter stehen von Anfang an alle in der Szene und werden nur über ihre Helligkeit geschaltet: ihre Anzahl
// steckt in jedem Shader, ein neues Licht mitten im Spiel hielte das Bild an.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { paperGeometry } from './items';
import { paperTexture } from './textures';

export const HOME = {
  H: 2.5,
  T: 0.12,
  // Man kommt gerade zur Tür herein und schaut den dunklen Flur hinunter
  // Man kommt aus dem Regen zur Haustür herein und steht am Hauseingang, eine halbe Treppe unter der Wohnung
  start: { x: 8.25, z: -3.95, yaw: Math.PI / 2 },
  // Das Paket liegt draußen vor der Wohnungstür (der Nachbar hat es angenommen)
  paket: [5.78, 0, -0.5],
  briefkasten: [6.78, -0.23, -4.38],
  /** Sitzplätze: wo man sitzt, wohin man schaut, wo man beim Aufstehen steht */
  sitze: {
    sofa: { x: -1.8, z: 3.82, yaw: 0, auf: [-1.8, 3.15] },
    stuhl: { x: 2.0, z: 1.62, yaw: Math.PI, auf: [2.8, 1.45] },
  },
  tisch: [2.0, 0.76, 2.3],
  /** Lichtschalter je Raum: [x, y, z, Richtung in den Raum] */
  schalter: { flur: [5.06, 1.15, 2.95, [1, 0]], wohn: [4.94, 1.15, 2.75, [-1, 0]], bad: [5.06, 1.15, 4.85, [1, 0]], kueche: [2.94, 1.15, 4.8, [-1, 0]], schlaf: [5.06, 1.15, 6.72, [1, 0]], stube: [-0.06, 1.15, 0.42, [-1, 0]] },
  /** Wohnzimmer (x −3,6…0, z 0…4,4): Couchtisch (Mitte der Platte) und Fernseher (Mitte des Bilds) */
  couchtisch: [-1.8, 0.42, 2.3],
  tv: [-1.8, 0.84, 0.26],
  stubeLicht: [-1.8, 2.3, 2.2],
  /** Schlafzimmer: Vorraum hinter der Tür (x 5…6,6, z 6,4…7), dann das Zimmer x 3…6,6, z 7…9,6 */
  schlaf: { licht: [4.8, 2.3, 8.7], schrank: [4.32, 1.1, 7.64], karton: [4.3, 0.2, 7.36], nachttisch: [3.3, 0.56, 8.62], bett: [4.0, 0.62, 9.6], fenster: [5.5, 1.5, 10.3] },
  /** Haustür auf dem Zwischenpodest (Hauseingang; die Wohnungen liegen eine halbe Treppe höher) */
  haustuer: [8.3, -0.5, -4.44],
  /** Küche: Arbeitsplatte bei y = 0,9 */
  kueche: {
    licht: [1.5, 2.3, 5.6], hahn: [1.15, 1.09, 6.7], spuele: [1.15, 0.74, 6.62], herd: [2.04, 0.905, 6.52],
    topf: [2.04, 0.908, 6.78], teller: [2.78, 0.9, 6.58], nudeln: [2.3, 0.9, 6.84], kuehl: [0.38, 1.1, 6.34],
    messer: [2.56, 0.9, 6.86], brett: [2.42, 0.9, 6.47], pfanne: [1.76, 0.908, 6.52], glas: [0.79, 0.9, 6.8], kalender: [2.936, 1.5, 5.7],
    essen: [2.08, 0.76, 2.12],
  },
  /** Keller: Boden bei y */
  keller: {
    y: -3.06, licht: [8.3, -0.95, 3.0], kasten: [8.3, -1.56, 6.7], kiste: [7.08, -2.72, 2.72], abteilTuer: [7.7, -1.9, 3.05],
    fluegel: [8.25, -3.06, 2.3],
  },
  /** Taster fürs Treppenlicht (Zeitschaltuhr): [x, y, z, Richtung in den Raum] */
  taster: [[5.18, 1.15, -0.06, [0, -1]], [7.2, -0.38, -4.44, [0, 1]], [8.84, -1.91, -0.6, [-1, 0]], [8.84, -1.91, 5.7, [-1, 0]]],
  bad: { hahn: [3.43, 0.74, 4.62], wanne: [3.43, 0.5, 5.35], tuer: [5.0, 1.0, 5.45], licht: [4.0, 2.3, 5.4] },
  telefon: [4.72, 0.86, 3.2],
  familie: [4.74, 0.95, 3.9],
  lampe: [2.0, 1.92, 2.3],
  flurLampe: [5.8, 2.3, 3.0],
  treppenLampe: [5.6, 2.3, -3.1],
  schrift: [2.2, 1.52, 0.06],
  wohnungstuer: [5.8, 1.2, 0],
  schlafTuer: [5.8, 1.2, 6.4],
  hand: [5.4, 1.25, 6.42],
  kommode: [6.33, 3.7],
  schluessel: [6.5, 1.42, 0.85],
};

/** Treppe: zwei Läufe mit je neun Stufen (17 cm hoch, 27 cm tief) */
const LAUF = { oben: -1.2, unten: -3.63, fall: 1.53, mitte: 7.675 };

/** Höhe des Bodens: Wohnung und Podest 0, Zwischenpodest −1,53, Keller −3,06; auf den Läufen dazwischen. */
export function bodenY(x, z) {
  if (z > 0.05) return x < 6.69 ? 0 : HOME.keller.y;
  if (x < 6.5) return 0;
  const k = Math.min(1, Math.max(0, (LAUF.oben - z) / (LAUF.oben - LAUF.unten)));
  // Lauf A (westlich der Mittelwand) fällt nach Norden, Lauf B (östlich) von dort nach Süden weiter
  return x < LAUF.mitte ? -LAUF.fall * k : -LAUF.fall - LAUF.fall * (1 - k);
}

function leinwand(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}
function textur(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Kasten, dessen Bildkoordinaten zur wirklichen Größe passen (ein Foto je `kachel` Meter) — Wände verschiedener Länge sehen sonst verzerrt aus. */
function kasten(w, h, d, kachel = 1.5) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const mass = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, (uv.getX(k) * mass[f][0]) / kachel, (uv.getY(k) * mass[f][1]) / kachel);
    }
  }
  return g;
}

/** Nachtfenster: dunkelblauer Himmel, Fensterkreuz, unten der Schein einer Straßenlaterne, Regenstreifen. */
function fensterTextur() {
  const [c, x] = leinwand(256, 256);
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#070b16');
  g.addColorStop(1, '#141c2c');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  const l = x.createRadialGradient(190, 250, 6, 190, 250, 150);
  l.addColorStop(0, 'rgba(255,190,110,0.5)');
  l.addColorStop(1, 'rgba(255,190,110,0)');
  x.fillStyle = l;
  x.fillRect(0, 0, 256, 256);
  // Hausdächer gegenüber
  x.fillStyle = '#04060b';
  x.beginPath();
  x.moveTo(0, 256); x.lineTo(0, 170); x.lineTo(50, 140); x.lineTo(100, 172); x.lineTo(100, 150); x.lineTo(170, 150); x.lineTo(170, 256);
  x.fill();
  x.strokeStyle = 'rgba(170,190,220,0.16)';
  x.lineWidth = 1;
  for (let i = 0; i < 70; i++) {
    const rx = (i * 53) % 256;
    const ry = (i * 97) % 256;
    x.beginPath();
    x.moveTo(rx, ry);
    x.lineTo(rx - 3, ry + 14 + (i % 5) * 4);
    x.stroke();
  }
  x.fillStyle = '#1b1a18';
  x.fillRect(0, 0, 256, 12); x.fillRect(0, 244, 256, 12); x.fillRect(0, 0, 12, 256); x.fillRect(244, 0, 12, 256);
  x.fillRect(122, 0, 12, 256); x.fillRect(0, 122, 256, 10);
  return textur(c);
}

/** Der alte Prospekt des Sanatoriums: vergilbt, Titel, kleine Ansicht des Hauses. */
function prospektTextur(k = 1, roh = false) {
  const [c, x] = leinwand(256 * k, 360 * k);
  x.scale(k, k);
  x.fillStyle = '#cdbf9a';
  x.fillRect(0, 0, 256, 360);
  x.fillStyle = 'rgba(90,60,30,0.18)';
  for (let i = 0; i < 40; i++) x.fillRect((i * 71) % 256, (i * 113) % 360, 30, 2);
  x.fillStyle = '#3a2c1c';
  x.textAlign = 'center';
  x.font = 'bold 26px Georgia, serif';
  x.fillText('Sanatorium', 128, 46);
  x.fillText('Erlengrund', 128, 78);
  x.fillRect(48, 92, 160, 2);
  // Haus mit Mittelgiebel
  x.fillRect(40, 150, 176, 70);
  x.beginPath(); x.moveTo(100, 150); x.lineTo(128, 116); x.lineTo(156, 150); x.fill();
  x.fillStyle = '#cdbf9a';
  for (let r = 0; r < 2; r++) for (let k = 0; k < 8; k++) x.fillRect(50 + k * 20, 162 + r * 26, 10, 16);
  x.fillStyle = '#3a2c1c';
  x.font = 'italic 21px Georgia, serif';
  x.fillText('Die Dunkelkur', 128, 262);
  x.font = '16px Georgia, serif';
  x.fillText('nach Dr. med. A. Vogt', 128, 288);
  x.fillRect(48, 304, 160, 1);
  x.font = '13px Georgia, serif';
  x.fillText('Aufnahme auf eigenen Wunsch', 128, 328);
  return roh ? c : textur(c);
}

/**
 * Echte Aufnahmen als Grundlage der Fotos (gemeinfrei, Quellen in public/media/lightsout/README.md). Bis eine
 * geladen ist, bleibt die gemalte Fassung; danach malt sich die Textur neu.
 */
const AUFNAHME = {};
function aufnahme(name) {
  if (!AUFNAHME[name]) {
    const a = { img: new Image(), bereit: false, warten: [] };
    a.img.onload = () => { a.bereit = true; for (const f of a.warten.splice(0)) f(); };
    a.img.src = `/media/lightsout/foto/${name}.jpg`;
    AUFNAHME[name] = a;
  }
  return AUFNAHME[name];
}
/** Abzug altern lassen: ausgeblichen, warmer Stich, Korn */
function altern(x, x0, y0, w, h, seed) {
  x.fillStyle = 'rgba(214,168,104,0.2)';
  x.fillRect(x0, y0, w, h);
  x.fillStyle = 'rgba(255,248,230,0.1)';
  x.fillRect(x0, y0, w, h);
  let z = seed;
  const zuf = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
  for (let i = 0; i < 1400; i++) {
    x.fillStyle = i % 2 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)';
    x.fillRect(x0 + zuf() * w, y0 + zuf() * h, 0.5, 0.5);
  }
}
const GEGENLICHT = '#17130f';
/** Haare: kurz | lang (bis auf die Schultern) | zoepfe (zwei kurze Zöpfe) — Kopfmitte (cx, ky), r = halbe Kopfbreite */
function haare(x, cx, ky, r, frisur) {
  if (frisur === 'lang') {
    x.beginPath();
    x.moveTo(cx - r * 1.12, ky - r * 0.3);
    x.quadraticCurveTo(cx - r * 1.5, ky + r * 2.2, cx - r * 0.9, ky + r * 3.1);
    x.lineTo(cx + r * 0.9, ky + r * 3.1);
    x.quadraticCurveTo(cx + r * 1.5, ky + r * 2.2, cx + r * 1.12, ky - r * 0.3);
    x.fill();
  } else if (frisur === 'zoepfe') {
    for (const k of [-1, 1]) {
      x.beginPath();
      x.ellipse(cx + k * r * 1.35, ky + r * 0.75, r * 0.42, r * 0.95, k * 0.35, 0, 7);
      x.fill();
    }
  }
}
/** Schmale helle Kante dort, wo das Abendlicht die Gestalt streift */
function lichtkante(x, punkte, breit) {
  x.save();
  x.strokeStyle = 'rgba(255,214,168,0.42)';
  x.lineWidth = breit;
  x.lineCap = 'round';
  x.beginPath();
  x.moveTo(punkte[0][0], punkte[0][1]);
  for (const [px, py] of punkte.slice(1)) x.lineTo(px, py);
  x.stroke();
  x.restore();
}
/** Sitzende Gestalt von hinten im Gegenlicht: Becken bei (cx, cy), h = Höhe bis zum Scheitel */
function sitzend(x, cx, cy, h, frisur) {
  const b = h * 0.44;
  // Schatten auf den Planken
  x.fillStyle = 'rgba(20,14,10,0.35)';
  x.beginPath();
  x.ellipse(cx + h * 0.1, cy + h * 0.06, b * 0.9, h * 0.07, 0.1, 0, 7);
  x.fill();
  x.fillStyle = GEGENLICHT;
  x.strokeStyle = GEGENLICHT;
  x.beginPath();
  x.moveTo(cx - b * 0.52, cy);
  x.quadraticCurveTo(cx - b * 0.66, cy - h * 0.42, cx - b * 0.5, cy - h * 0.62);
  x.quadraticCurveTo(cx - b * 0.3, cy - h * 0.7, cx, cy - h * 0.7);
  x.quadraticCurveTo(cx + b * 0.3, cy - h * 0.7, cx + b * 0.5, cy - h * 0.62);
  x.quadraticCurveTo(cx + b * 0.66, cy - h * 0.42, cx + b * 0.52, cy);
  x.fill();
  x.fillRect(cx - h * 0.045, cy - h * 0.77, h * 0.09, h * 0.1);
  const ky = cy - h * 0.87;
  x.beginPath();
  x.ellipse(cx, ky, h * 0.112, h * 0.135, 0, 0, 7);
  x.fill();
  haare(x, cx, ky, h * 0.112, frisur);
  // Arme, hinter dem Körper aufgestützt
  x.lineWidth = h * 0.075;
  x.lineCap = 'round';
  for (const k of [-1, 1]) {
    x.beginPath();
    x.moveTo(cx + k * b * 0.5, cy - h * 0.58);
    x.lineTo(cx + k * b * 0.8, cy - h * 0.03);
    x.stroke();
  }
  lichtkante(x, [[cx + b * 0.56, cy - h * 0.12], [cx + b * 0.62, cy - h * 0.42], [cx + b * 0.5, cy - h * 0.62]], h * 0.03);
  lichtkante(x, [[cx + h * 0.1, cy - h * 0.8], [cx + h * 0.115, cy - h * 0.9], [cx + h * 0.06, cy - h * 0.99]], h * 0.028);
}
/** Stehende Gestalt im Gegenlicht: Füße bei (cx, fy), h = Körpergröße */
function stehend(x, cx, fy, h, frisur) {
  x.fillStyle = 'rgba(20,14,10,0.3)';
  x.beginPath();
  x.ellipse(cx + h * 0.12, fy + h * 0.015, h * 0.2, h * 0.035, 0, 0, 7);
  x.fill();
  x.fillStyle = GEGENLICHT;
  x.strokeStyle = GEGENLICHT;
  x.lineCap = 'round';
  x.lineWidth = h * 0.085;
  for (const k of [-1, 1]) {
    x.beginPath();
    x.moveTo(cx + k * h * 0.055, fy - h * 0.48);
    x.lineTo(cx + k * h * 0.075, fy);
    x.stroke();
  }
  x.beginPath();
  x.moveTo(cx - h * 0.11, fy - h * 0.45);
  x.quadraticCurveTo(cx - h * 0.155, fy - h * 0.7, cx - h * 0.125, fy - h * 0.81);
  x.quadraticCurveTo(cx, fy - h * 0.85, cx + h * 0.125, fy - h * 0.81);
  x.quadraticCurveTo(cx + h * 0.155, fy - h * 0.7, cx + h * 0.11, fy - h * 0.45);
  x.fill();
  x.lineWidth = h * 0.06;
  for (const k of [-1, 1]) {
    x.beginPath();
    x.moveTo(cx + k * h * 0.135, fy - h * 0.79);
    x.lineTo(cx + k * h * 0.175, fy - h * 0.5);
    x.stroke();
  }
  const ky = fy - h * 0.915;
  x.beginPath();
  x.ellipse(cx, ky, h * 0.072, h * 0.088, 0, 0, 7);
  x.fill();
  haare(x, cx, ky, h * 0.072, frisur);
  lichtkante(x, [[cx + h * 0.12, fy - h * 0.5], [cx + h * 0.15, fy - h * 0.7], [cx + h * 0.12, fy - h * 0.81]], h * 0.025);
}

/**
 * Das Foto vom See: der Badesteg am Abend, an seiner Kante sitzen drei Kinder mit dem Rücken zur Kamera — die
 * Kleinste in der Mitte, mit orangen Schwimmflügeln. k = Feinheit, roh = Leinwand statt Textur.
 */
function fotoTextur(k = 1, roh = false) {
  const [c, x] = leinwand(240 * k, 170 * k);
  const a = aufnahme('steg');
  const male = () => {
    x.setTransform(k, 0, 0, k, 0, 0);
    x.fillStyle = '#efe9da';
    x.fillRect(0, 0, 240, 170);
    if (!a.bereit) {
      const g = x.createLinearGradient(0, 10, 0, 160);
      g.addColorStop(0, '#d9a56a');
      g.addColorStop(0.5, '#b9806a');
      g.addColorStop(0.51, '#4d5b6a');
      g.addColorStop(1, '#27323e');
      x.fillStyle = g;
      x.fillRect(10, 10, 220, 150);
      return;
    }
    x.drawImage(a.img, 0, 0, 938, 640, 10, 10, 220, 150);
    // Die Kante des Stegs läuft im Bild von (10 | 89,7) nach (160 | 110,8)
    const kante = (px) => 89.7 + (px - 10) * 0.1407;
    // leicht weichgezeichnet, damit die Gestalten zur Körnung der Aufnahme passen
    x.filter = 'blur(0.3px)';
    sitzend(x, 42, kante(42) + 2, 31, 'kurz');
    sitzend(x, 98, kante(98) + 2, 27, 'lang');
    sitzend(x, 70, kante(70) + 2, 18, 'zoepfe');
    x.fillStyle = '#d8641c';
    for (const d of [-6.6, 6.6]) {
      x.beginPath();
      x.ellipse(70 + d, kante(70) - 7.6, 2.7, 3.5, d > 0 ? 0.2 : -0.2, 0, 7);
      x.fill();
    }
    x.filter = 'none';
    altern(x, 10, 10, 220, 150, 5);
  };
  male();
  if (roh) return c;
  const t = textur(c);
  if (!a.bereit) a.warten.push(() => { male(); t.needsUpdate = true; });
  return t;
}

/**
 * Familienfoto im Rahmen: der Zeltplatz am See; unten am Wasser stehen die Kinder im Gegenlicht.
 * ohneMarie = die Kleinste fehlt (nach dem Stromausfall).
 */
function familieTextur(ohneMarie, k = 1, roh = false) {
  const [c, x] = leinwand(200 * k, 260 * k);
  const a = aufnahme('zelt');
  const male = () => {
    x.setTransform(k, 0, 0, k, 0, 0);
    if (!a.bereit) {
      const g = x.createLinearGradient(0, 0, 0, 260);
      g.addColorStop(0, '#9fb4c2');
      g.addColorStop(0.55, '#c7c9b0');
      g.addColorStop(0.56, '#6f8a52');
      g.addColorStop(1, '#4c6238');
      x.fillStyle = g;
      x.fillRect(0, 0, 200, 260);
      return;
    }
    x.drawImage(a.img, 406, 0, 554, 720, 0, 0, 200, 260);
    x.filter = 'blur(0.3px)';
    stehend(x, 114, 129, 28, 'kurz');
    stehend(x, 134, 129.5, 24, 'lang');
    if (!ohneMarie) stehend(x, 123.6, 130, 15.5, 'zoepfe');
    x.filter = 'none';
    altern(x, 0, 0, 200, 260, 9);
    // Glas spiegelt leicht
    x.fillStyle = 'rgba(255,255,255,0.06)';
    x.beginPath(); x.moveTo(0, 0); x.lineTo(90, 0); x.lineTo(0, 150); x.fill();
  };
  male();
  if (roh) return c;
  const t = textur(c);
  if (!a.bereit) a.warten.push(() => { male(); t.needsUpdate = true; });
  return t;
}

/** Nachthimmel mit Häuserzeile (Straße) oder Bäumen und einem fernen Haus (Garten): die Kulisse hinter den Fenstern */
function kulisseTextur(art) {
  const [c, x] = leinwand(1024, 384);
  const g = x.createLinearGradient(0, 0, 0, 384);
  g.addColorStop(0, '#04060b');
  g.addColorStop(1, '#0f1622');
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 384);
  let z = art === 'strasse' ? 17 : 41;
  const zuf = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
  if (art === 'strasse') {
    for (let hx = -20; hx < 1024;) {
      const w = 120 + zuf() * 70;
      const oben = 120 + zuf() * 60;
      x.fillStyle = '#080a0f';
      x.fillRect(hx, oben, w - 3, 384 - oben);
      x.fillStyle = '#05070a';
      x.beginPath(); x.moveTo(hx - 6, oben); x.lineTo(hx + w / 2, oben - 34 - zuf() * 16); x.lineTo(hx + w + 3, oben); x.fill();
      for (let r = 0; r < 4; r++) {
        for (let fx = hx + 16; fx < hx + w - 28; fx += 30) {
          const hell = zuf() < 0.13;
          x.fillStyle = hell ? '#d2a45c' : '#0c1017';
          x.fillRect(fx, oben + 22 + r * 50, 16, 26);
          if (hell) { x.fillStyle = 'rgba(210,164,92,0.14)'; x.fillRect(fx - 5, oben + 17 + r * 50, 26, 36); }
        }
      }
      hx += w;
    }
  } else {
    // ferne Baumkronen, dazwischen ein Haus mit einem erleuchteten Fenster
    x.fillStyle = '#070a0e';
    x.fillRect(600, 190, 150, 194);
    x.beginPath(); x.moveTo(590, 190); x.lineTo(675, 140); x.lineTo(760, 190); x.fill();
    x.fillStyle = '#c9984e';
    x.fillRect(700, 230, 16, 24);
    x.fillStyle = '#04070a';
    for (let i = 0; i < 26; i++) {
      const bx = zuf() * 1024;
      const r = 50 + zuf() * 70;
      x.beginPath(); x.ellipse(bx, 300 - zuf() * 90, r * 0.7, r, 0, 0, 7); x.fill();
    }
    x.fillRect(0, 300, 1024, 84);
  }
  const t = textur(c);
  return t;
}

/** Regenschlieren, kachelbar: zieht als Fläche vor den Fenstern herunter */
function regenTextur() {
  const [c, x] = leinwand(128, 256);
  x.strokeStyle = 'rgba(175,195,225,0.5)';
  x.lineWidth = 1;
  for (let i = 0; i < 46; i++) {
    const rx = (i * 53) % 128;
    const ry = (i * 97) % 256;
    const l = 12 + (i % 5) * 5;
    x.beginPath();
    x.moveTo(rx, ry);
    x.lineTo(rx - 1.5, ry + l);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * Bild eines Fundstücks für die große Ansicht beim Ansehen (Daten-Adresse) — dasselbe Bild wie in der Wohnung,
 * dreimal so fein gemalt. null, wenn das Fundstück kein Bild hat.
 */
export function homeBild(id, ohneMarie = false) {
  let c = null;
  if (id === 'p2') c = prospektTextur(3, true);
  else if (id === 'p3') c = fotoTextur(4, true);
  else if (id === 'p4') c = familieTextur(ohneMarie, 3, true);
  return c ? c.toDataURL('image/jpeg', 0.86) : null;
}

/**
 * @param {{ scene: THREE.Scene, keep: (x:any)=>any, assets: any }} p
 */
export function buildHome({ scene, keep, assets }) {
  const { H, T } = HOME;
  const gruppe = new THREE.Group();
  scene.add(gruppe);
  /** Hindernisse für den Spieler */
  const kaesten = [];
  /** Liefert den Kasten zurück — mit `aus = true` lässt er sich abschalten (offene Tür) */
  const hindernis = (minX, maxX, minZ, maxZ) => {
    const b = { minX, maxX, minZ, maxZ, aus: false };
    kaesten.push(b);
    return b;
  };

  // Die Wohnung ist bewohnt: gestrichene Wand in einer Farbe, vom Putzfoto nur die feine Struktur (abblätternde Farbe
  // gehört ins Sanatorium, nicht hierher). Mittlerer Ton: Eine helle Wand überstrahlt im Lichtkegel aus der Nähe alles.
  const putz = assets.pbr(keep(new THREE.MeshStandardMaterial({ color: 0x7f796e, roughness: 0.95 })), 'worn_plaster_wall', 1, 1, { normalScale: 0.35, noMap: true });
  const beton = assets.pbr(keep(new THREE.MeshStandardMaterial({ color: 0x6f6d68, roughness: 0.95 })), 'rough_concrete', 1, 1);
  const holz = assets.pbr(keep(new THREE.MeshStandardMaterial({ color: 0x8a7458, roughness: 0.7 })), 'wood_table_001', 1, 1);
  const tuerHolz = assets.pbr(keep(new THREE.MeshStandardMaterial({ color: 0x6d5a48, roughness: 0.75 })), 'dark_paneled_wood', 1, 1);
  const stoff = assets.pbr(keep(new THREE.MeshStandardMaterial({ color: 0x4d5a54, roughness: 1 })), 'velour_velvet', 1, 1, { noMap: true });
  const weissHolz = keep(new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.8 }));
  const messing = keep(new THREE.MeshStandardMaterial({ color: 0x8a7440, roughness: 0.4, metalness: 0.8 }));

  const teil = (geo, mat, x, y, z, eltern = gruppe) => {
    const m = new THREE.Mesh(keep(geo), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    eltern.add(m);
    return m;
  };
  /** Wand von (x0, z0) bis (x1, z1), achsparallel, T dick; y0…y1 = Höhe (Sturz über einer Tür: ab 2,05). */
  const wand = (x0, z0, x1, z1, y0 = 0, y1 = H, mat = putz, fest = y0 < 1.8) => {
    const laengs = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const w = laengs ? Math.abs(x1 - x0) : T;
    const d = laengs ? T : Math.abs(z1 - z0);
    teil(kasten(w, y1 - y0, d), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    if (fest) hindernis(Math.min(x0, x1) - (laengs ? 0 : T / 2), Math.max(x0, x1) + (laengs ? 0 : T / 2), Math.min(z0, z1) - (laengs ? T / 2 : 0), Math.max(z0, z1) + (laengs ? T / 2 : 0));
  };
  const boden = (x0, z0, x1, z1, mat, y = 0, kachel = 1.2, decke = y > 1) => {
    const w = x1 - x0;
    const d = z1 - z0;
    const g = new THREE.PlaneGeometry(w, d);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / kachel, (uv.getY(i) * d) / kachel);
    const m = teil(g, mat, (x0 + x1) / 2, y, (z0 + z1) / 2);
    m.rotation.x = decke ? Math.PI / 2 : -Math.PI / 2;
    m.castShadow = false;
    return m;
  };

  // ── Fenster, durch die man hinaussieht ──────────────────────────────────
  // Die Wand bekommt eine echte Öffnung mit Rahmen und Scheibe; dahinter liegt draußen eine kleine Welt (siehe
  // „Draußen“ weiter unten). Vorher klebte ein gemaltes Bild auf der Wand — der Nutzer wollte hinaussehen können.
  // Alles draußen ist unbeleuchtet gemalt (MeshBasic): kein zusätzliches Licht, kaum Rechenzeit.
  const regenFlaechen = [];
  const regenMap = keep(regenTextur());
  const glasMat = keep(new THREE.MeshStandardMaterial({ color: 0x8fa6bc, roughness: 0.04, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }));
  /**
   * Wand mit Fenster. (x, z) = Mitte des Fensters auf der Wandachse, n = Richtung nach draußen, von…bis = Lauf der
   * Wand entlang ihrer Achse, breit = Fensterbreite, y0…y1 = Brüstung bis Sturz.
   */
  function fensterWand({ x, z, n, von, bis, breit, y0, y1, regenBreit = breit + 3.4 }) {
    const laengs = n[0] === 0; // Wand läuft entlang x
    const m = laengs ? x : z;
    const a0 = m - breit / 2;
    const a1 = m + breit / 2;
    const stueck = (p, q, yu, yo) => (laengs ? wand(p, z, q, z, yu, yo) : wand(x, p, x, q, yu, yo));
    stueck(von, a0, 0, H);
    stueck(a1, bis, 0, H);
    stueck(a0, a1, 0, y0);
    stueck(a0, a1, y1, H);
    const h = y1 - y0;
    const my = (y0 + y1) / 2;
    // Rahmen: vier Leisten und ein Kreuz
    const leiste = (lang, hoch, entlang, dy) => teil(new THREE.BoxGeometry(laengs ? lang : 0.06, hoch, laengs ? 0.06 : lang), weissHolz, x + (laengs ? entlang : 0), my + dy, z + (laengs ? 0 : entlang));
    leiste(breit, 0.05, 0, h / 2 - 0.025);
    leiste(breit, 0.05, 0, -h / 2 + 0.025);
    leiste(0.05, h, -breit / 2 + 0.025, 0);
    leiste(0.05, h, breit / 2 - 0.025, 0);
    leiste(0.035, h, 0, 0);
    leiste(breit, 0.03, 0, h * 0.18);
    // Fensterbank innen
    teil(new THREE.BoxGeometry(laengs ? breit + 0.14 : 0.2, 0.035, laengs ? 0.2 : breit + 0.14), weissHolz, x - n[0] * 0.11, y0 + 0.012, z - n[1] * 0.11);
    const drehung = Math.atan2(n[0], n[1]);
    const scheibe = new THREE.Mesh(keep(new THREE.PlaneGeometry(breit - 0.08, h - 0.08)), glasMat);
    scheibe.position.set(x, my, z);
    scheibe.rotation.y = drehung;
    gruppe.add(scheibe);
    // Regen: zwei Schleier in verschiedener Tiefe, verschieden schnell
    for (const [ab, tempo, deck] of [[0.6, 1.5, 0.34], [1.9, 1.15, 0.26]]) {
      const tex = keep(regenMap.clone());
      tex.needsUpdate = true;
      tex.repeat.set(regenBreit * 1.5, 3);
      const fl = new THREE.Mesh(keep(new THREE.PlaneGeometry(regenBreit, 4.6)), keep(new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: deck, depthWrite: false, side: THREE.DoubleSide, fog: false })));
      fl.position.set(x + n[0] * ab, 1.2, z + n[1] * ab);
      fl.rotation.y = drehung;
      gruppe.add(fl);
      regenFlaechen.push({ tex, tempo });
    }
  }

  // ── Böden und Decke ─────────────────────────────────────────────────────
  const parkett = assets.pbr(keep(new THREE.MeshStandardMaterial({ color: 0x9aa3a6, roughness: 0.7 })), 'herringbone_parquet', 1, 1);
  boden(-3.7, -0.1, 6.7, 10.5, parkett);
  // Treppenhaus: Podest vor der Wohnungstür, östlich davon der Antritt der Treppe
  boden(4.3, -4.6, 6.5, -0.06, beton, 0.001, 2);
  boden(-3.8, -4.7, 9.0, 10.6, keep(new THREE.MeshStandardMaterial({ color: 0x7d786f, roughness: 1 })), H);

  // ── Wände ───────────────────────────────────────────────────────────────
  // Wohnzimmer; in der Südwand der Durchgang zur Küche (x 2,1…2,95)
  wand(0, 0, 5, 0);
  // Zwischen Essplatz und Wohnzimmer steht nur noch ein breiter Durchbruch (z 0,7…3,7)
  wand(0, 0, 0, 0.7);
  wand(0, 3.7, 0, 4.4);
  wand(0, 0.7, 0, 3.7, 2.15, H);
  // Wohnzimmer (x −3,6…0): Nord- und Südwand, im Westen das Fenster zur Straße
  wand(-3.6, 0, 0, 0);
  wand(-3.6, 4.4, 0, 4.4);
  fensterWand({ x: -3.6, z: 2.3, n: [-1, 0], von: 0, bis: 4.4, breit: 1.6, y0: 0.85, y1: 2.1 });
  wand(0, 4.4, 2.1, 4.4);
  wand(2.95, 4.4, 5, 4.4);
  wand(2.1, 4.4, 2.95, 4.4, 2.05, H);
  // Küche: West- und Südwand, das Stück Ostwand hinter dem Bad
  // (schmaler Regenschleier: Ein breiter ragte nördlich ins Wohnzimmer hinein — dort regnete es im Zimmer)
  fensterWand({ x: 0, z: 5.5, n: [-1, 0], von: 4.4, bis: 7.0, breit: 1.0, y0: 1.05, y1: 2.1, regenBreit: 1.9 });
  wand(0, 7.0, 3, 7.0);
  wand(3, 6.4, 3, 7.0);
  // Wand zwischen Wohnzimmer und Flur mit Durchgang (z 1,6…2,6); läuft als Flurwand bis zur Schlafzimmerwand
  wand(5, 0, 5, 1.6);
  wand(5, 2.6, 5, 5.0);
  wand(5, 5.9, 5, 6.4);
  wand(5, 5.0, 5, 5.9, 2.05, H);
  // Bad: Westwand und Südwand (die Nordwand ist die Südwand des Wohnzimmers)
  wand(3, 4.4, 3, 6.4);
  wand(3, 6.4, 5, 6.4);
  wand(5, 1.6, 5, 2.6, 2.05, H);
  // Flur: Nordwand mit Wohnungstür (x 5,35…6,25), Ostwand, Südwand mit Schlafzimmertür
  wand(5, 0, 5.35, 0);
  wand(6.25, 0, 6.6, 0);
  wand(5.35, 0, 6.25, 0, 2.05, H);
  wand(6.6, -0.06, 6.6, 10.4);
  wand(5, 6.4, 5.35, 6.4);
  wand(6.25, 6.4, 6.6, 6.4);
  wand(5.35, 6.4, 6.25, 6.4, 2.05, H);
  // Schlafzimmer (nur das Stück hinter der Tür) und Treppenhaus
  wand(5, 6.4, 5, 7.0);
  wand(3, 7.0, 5, 7.0);
  wand(3, 7.0, 3, 10.4);
  fensterWand({ x: 5.5, z: 10.4, n: [0, 1], von: 3, bis: 6.6, breit: 1.3, y0: 0.9, y1: 2.1 });
  const KY = HOME.keller.y;
  const KH = 2.3; // lichte Höhe im Keller
  wand(4.4, -4.5, 8.9, -4.5, -1.7, H, beton);
  wand(4.4, -4.5, 4.4, 0, 0, H, beton);
  wand(8.9, -4.5, 8.9, 0, KY, H, beton);
  // Mittelwand zwischen den beiden Läufen, vom Keller bis unter die Decke
  wand(LAUF.mitte, LAUF.unten, LAUF.mitte, 0, KY, H, beton);
  // Südseite: neben der Wohnung zu; über dem Durchgang zum Kellergang nur der Sturz
  wand(6.6, 0, LAUF.mitte, 0, 0, H, beton);
  wand(LAUF.mitte + T / 2, 0, 8.9, 0, KY + KH, H, beton, false);
  // Geländer am Podest (bis zum Antritt bei z −1,2) und die Tür des Nachbarn gegenüber
  const eisen = keep(new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.5, metalness: 0.7 }));
  teil(new THREE.BoxGeometry(0.04, 0.04, 3.2), eisen, 6.5, 0.95, -2.85);
  for (let i = 0; i < 8; i++) teil(new THREE.BoxGeometry(0.018, 0.95, 0.018), eisen, 6.5, 0.475, -1.3 - i * 0.44);
  hindernis(6.44, 6.53, -4.5, LAUF.oben);
  // Stirn des Podests: von Lauf A und vom Zwischenpodest aus die Wand zur Linken
  teil(kasten(0.06, 1.75, 3.3, 2), beton, 6.47, -0.875, -2.85);
  teil(kasten(0.9, 2.03, 0.05, 1.1), tuerHolz, 5.2, 1.015, -4.5 + T / 2 + 0.02);
  // Durch die Türen kommt man nicht hinaus (das Blatt selbst ist kein Hindernis — es schwingt). Die Sperre der
  // Wohnungstür lässt sich abschalten: Für den Weg in den Keller steht die Tür offen.
  const tuerSperre = hindernis(5.35, 6.25, -0.2, 0.06);
  const schlafSperre = hindernis(5.35, 6.25, 6.34, 6.6);

  // ── Treppe ──────────────────────────────────────────────────────────────
  boden(6.5, LAUF.oben, 7.62, -0.06, beton, 0.001, 2);
  boden(6.5, -4.5, 8.85, LAUF.unten, beton, -LAUF.fall, 2);
  {
    const stufen = [];
    const tiefe = (LAUF.oben - LAUF.unten) / 9;
    const hoch = LAUF.fall / 9;
    for (let i = 0; i < 9; i++) {
      // Jede Stufe reicht ein Stück unter die nächste, damit die Setzstufe geschlossen ist
      stufen.push(new THREE.BoxGeometry(1.12, hoch * 2, tiefe).translate(7.05, -(i + 1) * hoch - hoch, LAUF.oben - (i + 0.5) * tiefe));
      stufen.push(new THREE.BoxGeometry(1.12, hoch * 2, tiefe).translate(8.3, -LAUF.fall - (i + 1) * hoch - hoch, LAUF.unten + (i + 0.5) * tiefe));
    }
    // Kante des oberen Podests und des Zwischenpodests
    stufen.push(new THREE.BoxGeometry(1.12, 0.3, 0.06).translate(7.05, -0.15, LAUF.oben + 0.03));
    stufen.push(new THREE.BoxGeometry(1.12, 0.3, 0.06).translate(8.3, -LAUF.fall - 0.15, LAUF.unten - 0.03));
    const g = mergeGeometries(stufen);
    for (const s of stufen) s.dispose();
    teil(g, beton, 0, 0, 0);
  }
  // Handlauf an der Mittelwand, auf beiden Seiten
  for (const [x, y0, y1] of [[LAUF.mitte - T / 2 - 0.04, 0.9, 0.9 - LAUF.fall], [LAUF.mitte + T / 2 + 0.04, 0.9 - LAUF.fall * 2, 0.9 - LAUF.fall]]) {
    const lang = Math.hypot(LAUF.oben - LAUF.unten, y1 - y0);
    const lauf = teil(new THREE.BoxGeometry(0.035, 0.035, lang), eisen, x, (y0 + y1) / 2, (LAUF.oben + LAUF.unten) / 2);
    lauf.rotation.x = Math.atan2(y1 - y0, LAUF.oben - LAUF.unten);
  }

  // Hauseingang auf dem Zwischenpodest: Die beiden Wohnungen liegen im Hochparterre, eine halbe Treppe über der
  // Haustür, der Keller eine halbe darunter (vorher führte die Treppe von zwei Wohnungstüren geradewegs in den
  // Keller — der Nutzer fand den Aufbau des Hauses seltsam). Haustür mit Glas, zwei Briefkästen, Fußmatte; über
  // dem Abgang das Schild zum Keller.
  {
    const [hx, , hz] = HOME.haustuer;
    const by = -LAUF.fall;
    teil(kasten(0.95, 2.05, 0.05, 1.1), tuerHolz, hx, by + 1.025, hz + 0.03);
    const glas = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.6, 0.85)), keep(new THREE.MeshBasicMaterial({ map: keep(fensterTextur()), fog: false })));
    glas.position.set(hx, by + 1.42, hz + 0.058);
    gruppe.add(glas);
    teil(new THREE.BoxGeometry(0.03, 0.2, 0.05), messing, hx - 0.38, by + 1.02, hz + 0.08);
    teil(new THREE.BoxGeometry(0.8, 0.012, 0.5), keep(new THREE.MeshStandardMaterial({ color: 0x2b261f, roughness: 1 })), hx, by + 0.008, hz + 0.42).castShadow = false;
    const kasten2 = keep(new THREE.MeshStandardMaterial({ color: 0x4a4f54, roughness: 0.7 }));
    const schlitz = keep(new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 1 }));
    ['Brandt', 'Albrecht'].forEach((name, i) => {
      const x = 6.78 + i * 0.3;
      teil(new THREE.BoxGeometry(0.26, 0.2, 0.08), kasten2, x, by + 1.3, hz + 0.04);
      teil(new THREE.BoxGeometry(0.2, 0.012, 0.004), schlitz, x, by + 1.36, hz + 0.082).castShadow = false;
      const [c, cx] = leinwand(160, 36);
      cx.fillStyle = '#b9b5a8';
      cx.fillRect(0, 0, 160, 36);
      cx.fillStyle = '#1c1b18';
      cx.font = '22px Arial, sans-serif';
      cx.textAlign = 'center';
      cx.fillText(name, 80, 26);
      teil(new THREE.PlaneGeometry(0.16, 0.036), keep(new THREE.MeshStandardMaterial({ map: keep(textur(c)), color: 0x77746c, roughness: 0.9 })), x, by + 1.26, hz + 0.082).castShadow = false;
    });
    const [c, cx] = leinwand(256, 72);
    cx.fillStyle = '#c9c5b6';
    cx.fillRect(0, 0, 256, 72);
    cx.fillStyle = '#1c1b18';
    cx.font = 'bold 44px Arial, sans-serif';
    cx.textAlign = 'center';
    cx.fillText('Keller', 128, 52);
    const schild = teil(new THREE.PlaneGeometry(0.5, 0.14), keep(new THREE.MeshStandardMaterial({ map: keep(textur(c)), color: 0x6f6c64, roughness: 0.9 })), 8.3, KY + KH + 0.22, -T / 2 - 0.004);
    schild.rotation.y = Math.PI;
    schild.castShadow = false;
  }

  // ── Keller ──────────────────────────────────────────────────────────────
  const kellerBoden = assets.pbr(keep(new THREE.MeshStandardMaterial({ color: 0x6a6a66, roughness: 0.9 })), 'damaged_concrete_floor', 1, 1);
  const kellerWand = assets.pbr(keep(new THREE.MeshStandardMaterial({ color: 0x5c5a55, roughness: 0.95 })), 'concrete_wall_008', 1, 1);
  const latte = assets.pbr(keep(new THREE.MeshStandardMaterial({ color: 0x7a6a56, roughness: 0.9 })), 'weathered_planks', 1, 1);
  boden(6.72, LAUF.oben, 8.9, 6.8, kellerBoden, KY + 0.001, 1.6);
  boden(6.7, 0, 8.92, 6.82, kellerWand, KY + KH, 2, true);
  wand(8.9, 0, 8.9, 6.8, KY, KY + KH, kellerWand);
  wand(6.72, 0.1, 6.72, 6.8, KY, KY + KH, kellerWand);
  wand(6.72, 6.8, 8.9, 6.8, KY, KY + KH, kellerWand);
  wand(6.72, 0.1, LAUF.mitte, 0.1, KY, KY + KH, kellerWand);
  // Lattenabteile an der Westseite: Front bei x 7,7, Trennwände bei z 2,2 und 4,2, Ende bei 6,2. Das mittlere
  // Abteil (z 2,2…4,2) gehört Lena; seine Tür (z 2,6…3,5) hängt an einer Angel.
  const AX = 7.7;
  const latteHoch = (x, z, quer, h = 2.12) => new THREE.BoxGeometry(quer ? 0.075 : 0.022, h, quer ? 0.022 : 0.075).translate(x, h / 2, z);
  {
    const teile = [];
    for (let z = 0.2; z <= 6.2; z += 0.125) {
      if (z > 2.58 && z < 3.52) continue;
      teile.push(latteHoch(AX, z, false));
    }
    for (const zt of [2.2, 4.2, 6.2]) for (let x = 6.82; x < AX - 0.05; x += 0.125) teile.push(latteHoch(x, zt, true));
    // Querriegel innen an der Front, je Abschnitt
    for (const y of [0.45, 1.75]) {
      teile.push(new THREE.BoxGeometry(0.03, 0.09, 2.42).translate(AX - 0.028, y, 1.39));
      teile.push(new THREE.BoxGeometry(0.03, 0.09, 2.7).translate(AX - 0.028, y, 4.85));
    }
    // Pfosten neben Lenas Tür
    for (const z of [2.58, 3.52]) teile.push(new THREE.BoxGeometry(0.07, 2.2, 0.07).translate(AX, 1.1, z));
    const g = mergeGeometries(teile);
    for (const t of teile) t.dispose();
    teil(g, latte, 0, KY, 0);
  }
  hindernis(AX - 0.04, AX + 0.04, 0.1, 2.6);
  hindernis(AX - 0.04, AX + 0.04, 3.5, 6.3);
  hindernis(6.72, AX, 2.16, 2.24);
  hindernis(6.72, AX, 4.16, 4.24);
  hindernis(6.72, AX, 6.16, 6.8);
  const abteilSperre = hindernis(AX - 0.04, AX + 0.04, 2.6, 3.5);
  // Lenas Tür: Angel am südlichen Pfosten, schwingt ins Abteil
  const abteilTuer = new THREE.Group();
  abteilTuer.position.set(AX, KY, 3.5);
  gruppe.add(abteilTuer);
  {
    const teile = [];
    for (let i = 0; i < 7; i++) teile.push(latteHoch(0, -0.07 - i * 0.125, false, 2.05));
    for (const y of [0.4, 1.7]) teile.push(new THREE.BoxGeometry(0.03, 0.09, 0.86).translate(-0.028, y, -0.45));
    const g = mergeGeometries(teile);
    for (const t of teile) t.dispose();
    teil(g, latte, 0, 0, 0, abteilTuer);
    // Vorhängeschloss
    teil(new THREE.BoxGeometry(0.03, 0.05, 0.04), messing, 0.025, 1.05, -0.84, abteilTuer);
  }
  // Sicherungskasten am Südende des Gangs: grauer Blechkasten, Tür steht offen, sechs Schalter. Lenas ist gefallen.
  const [skx, sky] = HOME.keller.kasten;
  const blech = keep(new THREE.MeshStandardMaterial({ color: 0x6b7074, roughness: 0.6, metalness: 0.2 }));
  const sicherung = new THREE.Group();
  sicherung.position.set(skx, sky, 6.8 - T / 2);
  sicherung.rotation.y = Math.PI;
  gruppe.add(sicherung);
  const hebelMat = keep(new THREE.MeshStandardMaterial({ color: 0x8a1c14, roughness: 0.5 }));
  /** Zwölf Schalter in zwei Reihen (Nummer 1…12): Lage im Kasten und der Hebel */
  const schalter = [];
  {
    teil(new THREE.BoxGeometry(0.56, 0.74, 0.1), blech, 0, 0, 0.05, sicherung);
    teil(new THREE.BoxGeometry(0.5, 0.68, 0.004), keep(new THREE.MeshStandardMaterial({ color: 0x23262a, roughness: 0.8 })), 0, 0, 0.102, sicherung).castShadow = false;
    // offene Blechtür, zur Seite geklappt
    const klappe = teil(new THREE.BoxGeometry(0.56, 0.74, 0.012), blech, 0.28 + 0.2, 0, 0.3, sicherung);
    klappe.rotation.y = -1.25;
    const schwarz = keep(new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.6 }));
    // (matt und dunkel gehalten: Aus der Nähe überstrahlt die Taschenlampe helle Flächen)
    const hell = keep(new THREE.MeshStandardMaterial({ color: 0x77746c, roughness: 0.7 }));
    // Zwei Reihen mit je sechs Schaltern. Welche zu welcher Wohnung gehören, steht nur auf dem Zettel darunter —
    // die Sicherung wieder einzuschalten ist ein kleines Suchspiel statt eines einzigen Tastendrucks.
    for (let n = 1; n <= 12; n++) {
      const lx = -0.19 + ((n - 1) % 6) * 0.076;
      const ly = n <= 6 ? 0.21 : 0.03;
      teil(new THREE.BoxGeometry(0.05, 0.11, 0.03), schwarz, lx, ly, 0.117, sicherung);
      const h = teil(new THREE.BoxGeometry(0.022, 0.05, 0.03), hell, lx, ly + 0.025, 0.14, sicherung);
      schalter[n] = { h, lx, ly, hell };
    }
    for (const [von, ly] of [[1, 0.135], [7, -0.045]]) {
      const [c, x] = leinwand(512, 40);
      x.fillStyle = '#d8d3c4';
      x.fillRect(0, 0, 512, 40);
      x.fillStyle = '#20201c';
      x.font = 'bold 26px Arial, sans-serif';
      x.textAlign = 'center';
      for (let i = 0; i < 6; i++) x.fillText(String(von + i), 54 + i * 81, 30);
      teil(new THREE.PlaneGeometry(0.46, 0.036), keep(new THREE.MeshStandardMaterial({ map: keep(textur(c)), color: 0x5a574f, roughness: 0.95 })), 0, ly, 0.105, sicherung).castShadow = false;
    }
    // Der Zettel des Hausmeisters
    const [c, x] = leinwand(512, 150);
    x.fillStyle = '#d6cfb6';
    x.fillRect(0, 0, 512, 150);
    x.fillStyle = '#1f2a44';
    x.font = '25px "Segoe Print", "Comic Sans MS", cursive';
    x.textAlign = 'left';
    x.fillText('Albrecht:  1 · 2 · 5 · 9', 22, 40);
    x.fillText('Brandt:  3 · 7 · 8 · 11', 22, 82);
    x.fillText('Haus:  4 · 6 · 10 · 12', 22, 124);
    const schild = teil(new THREE.PlaneGeometry(0.44, 0.13), keep(new THREE.MeshStandardMaterial({ map: keep(textur(c)), color: 0x5e5a50, roughness: 0.95 })), 0, -0.2, 0.105, sicherung);
    schild.rotation.z = -0.03;
    schild.castShadow = false;
  }
  // Rohr unter der Decke den Gang entlang
  const rost = assets.pbr(keep(new THREE.MeshStandardMaterial({ color: 0x6b5a4c, roughness: 0.85 })), 'rusty_metal_02', 1, 1);
  teil(new THREE.CylinderGeometry(0.045, 0.045, 6.7, 10), rost, 8.74, KY + KH - 0.14, 3.4).rotation.x = Math.PI / 2;
  // Der Karton in Lenas Abteil: „See“. Er lässt sich öffnen (zwei Klappen), darin Maries Sachen. Später liegt er
  // umgekippt da, die Sachen auf dem Boden.
  const [kix, , kiz] = HOME.keller.kiste;
  const kiste = new THREE.Group();
  kiste.position.set(kix, KY, kiz);
  kiste.rotation.y = 0.12;
  gruppe.add(kiste);
  const klappen = [];
  const verstreut = new THREE.Group();
  verstreut.visible = false;
  gruppe.add(verstreut);
  {
    const pappe = keep(new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.95, side: THREE.DoubleSide }));
    const orange = keep(new THREE.MeshStandardMaterial({ color: 0xd4631c, roughness: 0.45 }));
    const frottee = keep(new THREE.MeshStandardMaterial({ color: 0xc9b458, roughness: 1 }));
    const sandale = keep(new THREE.MeshStandardMaterial({ color: 0x7a3a48, roughness: 0.8 }));
    teil(new THREE.BoxGeometry(0.46, 0.008, 0.34), pappe, 0, 0.004, 0, kiste);
    teil(new THREE.BoxGeometry(0.46, 0.34, 0.008), pappe, 0, 0.17, -0.17, kiste);
    teil(new THREE.BoxGeometry(0.46, 0.34, 0.008), pappe, 0, 0.17, 0.17, kiste);
    teil(new THREE.BoxGeometry(0.008, 0.34, 0.34), pappe, -0.23, 0.17, 0, kiste);
    teil(new THREE.BoxGeometry(0.008, 0.34, 0.34), pappe, 0.23, 0.17, 0, kiste);
    for (const k of [-1, 1]) {
      const kl = new THREE.Group();
      kl.position.set(0, 0.342, k * 0.17);
      kiste.add(kl);
      teil(new THREE.BoxGeometry(0.455, 0.006, 0.168), pappe, 0, 0, -k * 0.085, kl);
      klappen.push({ kl, k });
    }
    // Inhalt: Handtuch, obenauf die beiden Schwimmflügel, daneben die Sandalen
    teil(new THREE.BoxGeometry(0.4, 0.05, 0.28), frottee, 0, 0.2, 0, kiste);
    for (const dx of [-0.09, 0.1]) {
      const f = teil(new THREE.TorusGeometry(0.06, 0.03, 8, 18), orange, dx, 0.255, dx * 0.2, kiste);
      f.rotation.x = Math.PI / 2;
    }
    for (const dz of [-0.04, 0.04]) teil(new THREE.BoxGeometry(0.11, 0.025, 0.05), sandale, 0.14, 0.24, dz + 0.09, kiste);
    const [c, x] = leinwand(256, 128);
    x.fillStyle = '#8a6a45';
    x.fillRect(0, 0, 256, 128);
    x.fillStyle = '#17120c';
    x.font = 'bold 76px "Comic Sans MS", "Segoe Print", cursive';
    x.textAlign = 'center';
    x.fillText('See', 128, 90);
    const schrift = teil(new THREE.PlaneGeometry(0.3, 0.15), keep(new THREE.MeshStandardMaterial({ map: keep(textur(c)), roughness: 0.95 })), 0.236, 0.18, 0, kiste);
    schrift.rotation.y = Math.PI / 2;
    schrift.castShadow = false;
    // Was herausgefallen ist, wenn der Karton umgekippt daliegt
    const tuch = teil(new THREE.BoxGeometry(0.42, 0.012, 0.3), frottee, kix + 0.34, KY + 0.008, kiz + 0.34, verstreut);
    tuch.rotation.y = 0.5;
    teil(new THREE.BoxGeometry(0.11, 0.025, 0.05), sandale, kix + 0.1, KY + 0.014, kiz + 0.62, verstreut).rotation.y = 1.1;
    teil(new THREE.BoxGeometry(0.11, 0.025, 0.05), sandale, kix + 0.42, KY + 0.014, kiz + 0.72, verstreut).rotation.y = -0.4;
  }
  // Das Mädchen im Kellergang: klein, schwarz wie ein Schatten, nur die Schwimmflügel haben Farbe. Unbeleuchtet
  // gemalt — man erkennt den Umriss, nichts weiter. Steht dort, wo danach der Schwimmflügel liegt.
  const kind = new THREE.Group();
  kind.position.set(HOME.keller.fluegel[0], KY, HOME.keller.fluegel[2]);
  kind.visible = false;
  gruppe.add(kind);
  {
    const schatten = keep(new THREE.MeshBasicMaterial({ color: 0x030304 }));
    const armband = keep(new THREE.MeshBasicMaterial({ color: 0xc8571a }));
    const st = (geo, mat, x, y, z) => {
      const m = new THREE.Mesh(keep(geo), mat);
      m.position.set(x, y, z);
      kind.add(m);
      return m;
    };
    for (const dx of [-0.05, 0.05]) st(new THREE.CylinderGeometry(0.026, 0.022, 0.42, 8), schatten, dx, 0.21, 0);
    st(new THREE.CylinderGeometry(0.075, 0.165, 0.5, 12), schatten, 0, 0.64, 0);
    st(new THREE.SphereGeometry(0.098, 14, 10).scale(1, 1.1, 1), schatten, 0, 1.0, 0);
    st(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 12), schatten, 0, 0.9, 0.02);
    for (const k of [-1, 1]) {
      st(new THREE.CylinderGeometry(0.022, 0.02, 0.38, 8), schatten, k * 0.15, 0.66, 0).rotation.z = k * 0.22;
      const f = st(new THREE.TorusGeometry(0.04, 0.026, 8, 16), armband, k * 0.125, 0.77, 0);
      f.rotation.x = Math.PI / 2;
      f.rotation.y = k * 0.22;
    }
  }
  hindernis(kix - 0.26, kix + 0.2, kiz - 0.2, kiz + 0.2);
  // Schwimmflügel: liegt später mitten im Gang. Ein Stück, kein Kugelkranz.
  const fluegel = new THREE.Mesh(keep(new THREE.TorusGeometry(0.075, 0.038, 10, 22)), keep(new THREE.MeshStandardMaterial({ color: 0xd4631c, roughness: 0.45 })));
  fluegel.rotation.x = Math.PI / 2;
  fluegel.scale.set(1.25, 1.25, 1.1);
  fluegel.position.set(HOME.keller.fluegel[0], KY + 0.045, HOME.keller.fluegel[2]);
  fluegel.castShadow = true;
  fluegel.visible = false;
  gruppe.add(fluegel);
  // Taster fürs Treppenlicht: kleines Gehäuse mit Glimmlämpchen
  const glimm = keep(new THREE.MeshBasicMaterial({ color: 0xff8a2a }));
  for (const [x, y, z, n] of HOME.taster) {
    teil(new THREE.BoxGeometry(n[0] ? 0.02 : 0.07, 0.07, n[0] ? 0.07 : 0.02), keep(new THREE.MeshStandardMaterial({ color: 0x9a968c, roughness: 0.6 })), x + n[0] * 0.01, y, z + n[1] * 0.01).castShadow = false;
    const p = new THREE.Mesh(keep(new THREE.SphereGeometry(0.008, 8, 6)), glimm);
    p.position.set(x + n[0] * 0.022, y, z + n[1] * 0.022);
    gruppe.add(p);
  }

  // ── Fenster ─────────────────────────────────────────────────────────────
  // ── Draußen ─────────────────────────────────────────────────────────────
  // Die Wohnung liegt im Hochparterre: Der Boden draußen ist anderthalb Meter tiefer. Im Westen die Straße
  // (Wohnzimmer- und Küchenfenster sehen in dieselbe Welt), im Süden der Garten (Schlafzimmer).
  {
    const GY = -1.5;
    const nass = keep(new THREE.MeshBasicMaterial({ color: 0x0a0c10 }));
    const schwarz = keep(new THREE.MeshBasicMaterial({ color: 0x030405 }));
    const dunkelgrau = keep(new THREE.MeshBasicMaterial({ color: 0x11151b }));
    const fest = (geo, mat, x, y, z) => {
      const m = new THREE.Mesh(keep(geo), mat);
      m.position.set(x, y, z);
      gruppe.add(m);
      return m;
    };
    const lichtfleck = (() => {
      const [c, x] = leinwand(128, 128);
      const g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
      g.addColorStop(0, 'rgba(255,200,130,0.85)');
      g.addColorStop(0.35, 'rgba(255,190,120,0.3)');
      g.addColorStop(1, 'rgba(255,190,120,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
      return keep(textur(c));
    })();
    // Westen: Straße
    fest(new THREE.PlaneGeometry(18, 30), nass, -9, GY, 3).rotation.x = -Math.PI / 2;
    fest(new THREE.PlaneGeometry(2.2, 30), dunkelgrau, -5.2, GY + 0.01, 3).rotation.x = -Math.PI / 2;
    const haeuser = fest(new THREE.PlaneGeometry(30, 11.25), keep(new THREE.MeshBasicMaterial({ map: keep(kulisseTextur('strasse')), fog: false })), -15, GY + 5.6, 3);
    haeuser.rotation.y = Math.PI / 2;
    // Laterne: Mast, Kopf, Schein und der helle Fleck auf dem nassen Pflaster
    fest(new THREE.CylinderGeometry(0.05, 0.07, 4.3, 8), schwarz, -6.2, GY + 2.15, 4.6);
    fest(new THREE.BoxGeometry(0.5, 0.1, 0.22), schwarz, -6.4, GY + 4.3, 4.6);
    fest(new THREE.SphereGeometry(0.09, 10, 8), keep(new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false })), -6.5, GY + 4.22, 4.6);
    const schein = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: lichtfleck, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
    schein.position.set(-6.5, GY + 4.1, 4.6);
    schein.scale.setScalar(3.4);
    gruppe.add(schein);
    const pfuetze = fest(new THREE.PlaneGeometry(6.5, 6.5), keep(new THREE.MeshBasicMaterial({ map: lichtfleck, transparent: true, opacity: 0.5, depthWrite: false, fog: false })), -6.6, GY + 0.02, 4.6);
    pfuetze.rotation.x = -Math.PI / 2;
    // Geparkter Wagen am Straßenrand
    fest(new THREE.BoxGeometry(1.75, 0.75, 4.2), schwarz, -8.6, GY + 0.55, 0.4);
    fest(new THREE.BoxGeometry(1.55, 0.55, 2.2), dunkelgrau, -8.6, GY + 1.15, 0.2);
    // Fahrrad von Herrn Albrecht, an die Hauswand gelehnt (vom Küchenfenster aus zu sehen)
    for (const dx of [-0.52, 0.52]) fest(new THREE.TorusGeometry(0.33, 0.022, 6, 20), dunkelgrau, -1.5 + dx, GY + 0.34, 4.72);
    fest(new THREE.BoxGeometry(1.0, 0.03, 0.03), dunkelgrau, -1.5, GY + 0.72, 4.72);
    fest(new THREE.BoxGeometry(0.03, 0.5, 0.03), dunkelgrau, -1.72, GY + 0.62, 4.72).rotation.z = 0.25;
    fest(new THREE.BoxGeometry(0.03, 0.55, 0.03), dunkelgrau, -1.12, GY + 0.62, 4.72).rotation.z = -0.35;
    fest(new THREE.BoxGeometry(0.2, 0.04, 0.09), schwarz, -1.8, GY + 0.92, 4.72);
    // Süden: Garten mit Bäumen, weiter hinten ein Haus
    fest(new THREE.PlaneGeometry(16, 14), keep(new THREE.MeshBasicMaterial({ color: 0x070b09 })), 5.5, GY, 17.4).rotation.x = -Math.PI / 2;
    const garten = fest(new THREE.PlaneGeometry(24, 9), keep(new THREE.MeshBasicMaterial({ map: keep(kulisseTextur('garten')), fog: false })), 5.5, GY + 4.5, 23);
    garten.rotation.y = Math.PI;
    for (const [bx, bz, bh] of [[3.2, 14.6, 5.4], [7.6, 13.8, 6.2], [5.9, 17.6, 5]]) {
      fest(new THREE.CylinderGeometry(0.12, 0.17, 2.2, 7), schwarz, bx, GY + 1.1, bz);
      fest(new THREE.ConeGeometry(1.5, bh, 8), keep(new THREE.MeshBasicMaterial({ color: 0x05090a })), bx, GY + 1.6 + bh / 2, bz);
    }
    // Wäschespinne
    fest(new THREE.CylinderGeometry(0.025, 0.025, 1.9, 6), dunkelgrau, 5.2, GY + 0.95, 12.4);
    for (const r of [0, Math.PI / 2]) fest(new THREE.BoxGeometry(1.6, 0.02, 0.02), dunkelgrau, 5.2, GY + 1.88, 12.4).rotation.y = r;
  }

  // ── Esstisch mit dem Paket ──────────────────────────────────────────────
  const TY = 0.76;
  teil(kasten(1.3, 0.04, 0.8, 0.9), holz, 2.0, TY - 0.02, 2.3);
  for (const [bx, bz] of [[-0.58, -0.33], [0.58, -0.33], [-0.58, 0.33], [0.58, 0.33]]) {
    teil(new THREE.BoxGeometry(0.06, TY - 0.04, 0.06), holz, 2.0 + bx, (TY - 0.04) / 2, 2.3 + bz);
  }
  hindernis(1.35, 2.65, 1.9, 2.7);
  // Karton, aufgerissen
  const pappe = keep(new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.95, side: THREE.DoubleSide }));
  const karton = new THREE.Group();
  karton.position.set(HOME.paket[0], 0, HOME.paket[2]);
  karton.rotation.y = 0.5;
  gruppe.add(karton);
  // zugeklebt mit Adressaufkleber, bis es auf dem Tisch geöffnet wird
  const deckel = teil(new THREE.BoxGeometry(0.34, 0.006, 0.26), pappe, 0, 0.133, 0, karton);
  const aufkleber = teil(new THREE.BoxGeometry(0.13, 0.002, 0.08), keep(new THREE.MeshStandardMaterial({ color: 0xd8d4c6, roughness: 0.9 })), 0.04, 0.137, 0.03, karton);
  aufkleber.castShadow = false;
  teil(new THREE.BoxGeometry(0.34, 0.006, 0.26), pappe, 0, 0.003, 0, karton);
  teil(new THREE.BoxGeometry(0.34, 0.13, 0.006), pappe, 0, 0.065, -0.13, karton);
  teil(new THREE.BoxGeometry(0.34, 0.13, 0.006), pappe, 0, 0.065, 0.13, karton);
  teil(new THREE.BoxGeometry(0.006, 0.13, 0.26), pappe, -0.17, 0.065, 0, karton);
  teil(new THREE.BoxGeometry(0.006, 0.13, 0.26), pappe, 0.17, 0.065, 0, karton);
  const klappe = teil(new THREE.BoxGeometry(0.34, 0.006, 0.13), pappe, 0, 0.15, -0.19, karton);
  klappe.rotation.x = 0.5;
  const klappe2 = teil(new THREE.BoxGeometry(0.34, 0.006, 0.13), pappe, 0, 0.11, 0.2, karton);
  klappe2.rotation.x = 0.9;
  klappe.visible = false;
  klappe2.visible = false;

  const blattGeo = keep(paperGeometry());
  const brief = new THREE.Mesh(blattGeo, keep(new THREE.MeshStandardMaterial({ map: keep(paperTexture(41)), roughness: 0.95 })));
  brief.position.set(1.72, TY + 0.001, 2.5);
  brief.rotation.y = -0.2;
  gruppe.add(brief);
  const prospekt = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.15, 0.21)), keep(new THREE.MeshStandardMaterial({ map: keep(prospektTextur()), roughness: 0.9 })));
  prospekt.rotation.set(-Math.PI / 2, 0, 0.18);
  prospekt.position.set(2.08, TY + 0.003, 2.5);
  gruppe.add(prospekt);
  const foto = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.15, 0.106)), keep(new THREE.MeshStandardMaterial({ map: keep(fotoTextur()), roughness: 0.5 })));
  foto.rotation.set(-Math.PI / 2, 0, -0.3);
  foto.position.set(2.4, TY + 0.003, 2.52);
  gruppe.add(foto);
  // Diktiergerät: flacher Kasten mit Kassettenfenster und Lämpchen
  const band = new THREE.Group();
  band.position.set(2.42, TY, 2.2);
  band.rotation.y = -0.35;
  gruppe.add(band);
  teil(new THREE.BoxGeometry(0.075, 0.026, 0.125), keep(new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.5, metalness: 0.3 })), 0, 0.013, 0, band);
  teil(new THREE.BoxGeometry(0.052, 0.002, 0.04), keep(new THREE.MeshStandardMaterial({ color: 0x4a4436, roughness: 0.2 })), 0, 0.027, -0.012, band).castShadow = false;
  teil(new THREE.BoxGeometry(0.058, 0.004, 0.022), keep(new THREE.MeshStandardMaterial({ color: 0x55585e, roughness: 0.6, metalness: 0.5 })), 0, 0.028, 0.042, band).castShadow = false;
  const laempchen = keep(new THREE.MeshBasicMaterial({ color: 0x2a0806 }));
  const led = new THREE.Mesh(keep(new THREE.SphereGeometry(0.0035, 8, 6)), laempchen);
  led.position.set(0.026, 0.028, -0.05);
  band.add(led);
  /** Was im Paket ist — erscheint erst beim Auspacken */
  const inhalt = [brief, prospekt, foto, band];
  for (const o of inhalt) o.visible = false;

  // Stühle, Sofa, Teppich, Kleinmöbel
  /**
   * Scan-Modell aufstellen. Nach dem Laden wird es auf die erlaubte Breite/Tiefe gebracht und mit dem Rücken an
   * die Wand geschoben (wand = { achse, bei }): die Maße der Scans sind vorher nicht bekannt.
   */
  const stelle = (id, h, { x, z, y = 0, dreh = 0, maxW = 2, maxD = 2, wand: an = null, fertig = null, tint = null }) => {
    const halter = assets.model(id, h, tint ? { tweak: (m) => m.color.multiply(new THREE.Color(tint)) } : {});
    const g = new THREE.Group();
    g.add(halter);
    g.rotation.y = dreh;
    g.position.set(x, y, z);
    gruppe.add(g);
    const setzen = () => {
      const quer = Math.abs(Math.sin(dreh)) > 0.7;
      let box = new THREE.Box3().setFromObject(g);
      let gr = box.getSize(new THREE.Vector3());
      // Breite = entlang der Wand, Tiefe = in den Raum hinein (bei gedrehten Möbeln liegen sie auf x und z vertauscht)
      const k = Math.min(1, maxW / (quer ? gr.z : gr.x), maxD / (quer ? gr.x : gr.z));
      g.scale.setScalar(k);
      box = new THREE.Box3().setFromObject(g);
      gr = box.getSize(new THREE.Vector3());
      const mitte = box.getCenter(new THREE.Vector3());
      g.position.x += x - mitte.x;
      g.position.z += z - mitte.z;
      if (an) {
        box = new THREE.Box3().setFromObject(g);
        if (an.achse === 'x') g.position.x += an.bei - (an.bei > x ? box.max.x : box.min.x);
        else g.position.z += an.bei - (an.bei > z ? box.max.z : box.min.z);
      }
      fertig?.(new THREE.Box3().setFromObject(g));
    };
    if (halter.userData.loaded) setzen(); else halter.addEventListener('loaded', setzen);
    return g;
  };
  stelle('dining_chair_02', 0.92, { x: 1.02, z: 2.3, dreh: Math.PI / 2, maxW: 0.5, maxD: 0.55 });
  const stuhlNord = stelle('dining_chair_02', 0.92, { x: 2.0, z: 1.55, dreh: 0, maxW: 0.5, maxD: 0.55 });
  hindernis(0.8, 1.26, 2.05, 2.55);
  hindernis(1.76, 2.24, 1.3, 1.8);
  // Sofa an der Südwand des Wohnzimmers, Lehne zur Wand, Blick zum Fernseher
  const SX = -3.3;
  const polster = (w, h, d, x, y, z) => teil(new RoundedBoxGeometry(w, h, d, 3, 0.05), stoff, x + SX, y, z);
  polster(0.77, 0.24, 0.72, 1.1, 0.31, 3.88);
  polster(0.77, 0.24, 0.72, 1.9, 0.31, 3.88);
  polster(0.77, 0.46, 0.2, 1.1, 0.64, 4.2);
  polster(0.77, 0.46, 0.2, 1.9, 0.64, 4.2);
  polster(0.2, 0.5, 0.84, 0.63, 0.42, 3.92);
  polster(0.2, 0.5, 0.84, 2.37, 0.42, 3.92);
  teil(new THREE.BoxGeometry(1.86, 0.17, 0.78), keep(new THREE.MeshStandardMaterial({ color: 0x1d1b19, roughness: 1 })), 1.5 + SX, 0.085, 3.93);
  hindernis(0.55 + SX, 2.45 + SX, 3.5, 4.34);
  const teppich = boden(0.9, 1.4, 3.1, 3.2, assets.pbr(keep(new THREE.MeshStandardMaterial({ color: 0x47525a, roughness: 1 })), 'quatrefoil_jacquard_fabric', 1, 1, { noMap: true }), 0.004, 0.8);
  teppich.receiveShadow = true;
  // Auf der Konsole: Telefon mit Anrufbeantworter und das Familienfoto
  const telefon = new THREE.Group();
  telefon.position.set(...HOME.telefon);
  telefon.rotation.y = -Math.PI / 2 + 0.2;
  gruppe.add(telefon);
  const abLed = keep(new THREE.MeshBasicMaterial({ color: 0x220504 }));
  {
    const kunststoff = keep(new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.55 }));
    teil(new RoundedBoxGeometry(0.2, 0.045, 0.17, 2, 0.012), kunststoff, 0, 0.0225, 0, telefon);
    teil(new RoundedBoxGeometry(0.055, 0.035, 0.2, 2, 0.012), kunststoff, -0.06, 0.058, 0, telefon);
    teil(new THREE.BoxGeometry(0.07, 0.003, 0.05), keep(new THREE.MeshStandardMaterial({ color: 0x2f3a34, roughness: 0.3 })), 0.045, 0.046, -0.04, telefon).castShadow = false;
    const l = new THREE.Mesh(keep(new THREE.SphereGeometry(0.006, 8, 6)), abLed);
    l.position.set(0.05, 0.048, 0.05);
    telefon.add(l);
  }
  const familie = new THREE.Group();
  familie.position.set(...HOME.familie);
  familie.rotation.order = 'YXZ';
  familie.rotation.set(-0.16, -Math.PI / 2 - 0.25, 0);
  gruppe.add(familie);
  const familieBild = keep(familieTextur(false));
  const familieOhne = keep(familieTextur(true));
  const familieMat = keep(new THREE.MeshStandardMaterial({ map: familieBild, roughness: 0.35 }));
  teil(new THREE.BoxGeometry(0.2, 0.26, 0.014), tuerHolz, 0, 0.13, 0, familie);
  teil(new THREE.PlaneGeometry(0.168, 0.228), familieMat, 0, 0.13, 0.008, familie).castShadow = false;
  let konsoleOben = 0.8;
  stelle('ClassicConsole_01', 0.8, {
    x: 4.7, z: 3.55, dreh: -Math.PI / 2, maxW: 1.2, maxD: 0.42, wand: { achse: 'x', bei: 5 - T / 2 },
    fertig: (box) => { konsoleOben = box.max.y; telefon.position.y = konsoleOben; familie.position.y = konsoleOben; },
  });
  hindernis(4.5, 4.94, 2.9, 4.2);
  stelle('potted_plant_02', 1.15, { x: 0.5, z: 0.55, maxW: 0.7, maxD: 0.7 });
  hindernis(0.3, 0.7, 0.35, 0.75);
  stelle('fancy_picture_frame_01', 0.55, { x: 4.25, z: 0.1, y: 1.25, maxW: 0.6, maxD: 0.12, wand: { achse: 'z', bei: T / 2 } });
  stelle('fancy_picture_frame_02', 0.42, { x: 5.14, z: 4.6, y: 1.35, dreh: Math.PI / 2, maxW: 0.5, maxD: 0.1, wand: { achse: 'x', bei: 5 + T / 2 } });

  // ── Wohnzimmer ──────────────────────────────────────────────────────────
  // Couchtisch vor dem Sofa (darauf die Fernbedienung), an der Nordwand das Lowboard mit dem Fernseher, in der
  // Ecke ein Bücherregal. Der Fernseher zeigt, was setTv vorgibt.
  const CT = HOME.couchtisch;
  const kunststoff = keep(new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.5 }));
  teil(kasten(1.0, 0.035, 0.5, 0.9), holz, CT[0], CT[1] - 0.018, CT[2]);
  for (const [bx, bz] of [[-0.44, -0.2], [0.44, -0.2], [-0.44, 0.2], [0.44, 0.2]]) teil(new THREE.BoxGeometry(0.04, CT[1] - 0.035, 0.04), holz, CT[0] + bx, (CT[1] - 0.035) / 2, CT[2] + bz);
  hindernis(CT[0] - 0.5, CT[0] + 0.5, CT[2] - 0.25, CT[2] + 0.25);
  teil(new THREE.BoxGeometry(0.045, 0.014, 0.15), kunststoff, CT[0] + 0.3, CT[1] + 0.007, CT[2] + 0.06).rotation.y = 0.3;
  boden(-3.0, 1.2, -0.6, 3.4, keep(new THREE.MeshStandardMaterial({ color: 0x54463e, roughness: 1 })), 0.004, 0.8).receiveShadow = true;
  const [tvx, tvy] = HOME.tv;
  teil(new THREE.BoxGeometry(1.7, 0.42, 0.4), tuerHolz, tvx, 0.21, T / 2 + 0.2);
  teil(new THREE.BoxGeometry(0.34, 0.07, 0.18), kunststoff, tvx, 0.455, T / 2 + 0.2);
  teil(new THREE.BoxGeometry(1.12, 0.67, 0.045), kunststoff, tvx, tvy, T / 2 + 0.2);
  hindernis(tvx - 0.85, tvx + 0.85, 0.06, 0.46);
  const [tvC, tvX] = leinwand(512, 288);
  const tvTex = keep(textur(tvC));
  const tvSchirm = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.05, 0.6)), keep(new THREE.MeshBasicMaterial({ map: tvTex, fog: false })));
  tvSchirm.position.set(tvx, tvy, T / 2 + 0.2235);
  gruppe.add(tvSchirm);
  let tvModus = 'aus';
  /** Wer im Erlenwald verschwunden ist: [Name, Alter, seit wann] */
  const VERMISSTE = [['Marta Kühn', '62', 'seit März'], ['Deniz Aydın', '27', 'seit Mai'], ['Rolf Petersen', '48', 'seit August'], ['Jan Hofer', '31', 'seit Oktober']];
  const tvMale = () => {
    const x = tvX;
    x.fillStyle = '#020203';
    x.fillRect(0, 0, 512, 288);
    if (tvModus === 'wetter') {
      const g = x.createLinearGradient(0, 0, 0, 288);
      g.addColorStop(0, '#1d3a66');
      g.addColorStop(1, '#0d1c36');
      x.fillStyle = g;
      x.fillRect(0, 0, 512, 288);
      x.fillStyle = '#31557e';
      x.beginPath(); x.moveTo(120, 60); x.lineTo(330, 40); x.lineTo(400, 120); x.lineTo(360, 230); x.lineTo(200, 250); x.lineTo(110, 170); x.fill();
      x.fillStyle = '#c9d3df';
      for (const [wx, wy] of [[180, 100], [270, 150], [320, 90], [220, 200]]) {
        x.beginPath(); x.ellipse(wx, wy, 26, 13, 0, 0, 7); x.fill();
        x.fillRect(wx - 12, wy + 14, 2, 12); x.fillRect(wx, wy + 14, 2, 12); x.fillRect(wx + 12, wy + 14, 2, 12);
      }
      x.fillStyle = '#e9edf2';
      x.font = 'bold 22px Arial, sans-serif';
      x.fillText('Das Wetter', 24, 34);
      x.font = '16px Arial, sans-serif';
      x.fillText('Regen bis in die Nacht · 6 °C', 24, 272);
    } else if (tvModus === 'vermisst' || tvModus === 'vermisst5') {
      x.fillStyle = '#10151d';
      x.fillRect(0, 0, 512, 288);
      x.fillStyle = '#9a1d17';
      x.fillRect(0, 0, 512, 44);
      x.fillStyle = '#f1ece2';
      x.font = 'bold 25px Arial, sans-serif';
      x.textAlign = 'left';
      x.fillText('VERMISST IM ERLENWALD', 16, 31);
      const leute = tvModus === 'vermisst5' ? [...VERMISSTE, ['Jonas Brandt', '27', 'seit heute']] : VERMISSTE;
      const w = 492 / leute.length;
      leute.forEach(([name, alter, seit], i) => {
        const cx = 10 + w * (i + 0.5);
        const bw = Math.min(96, w - 12);
        x.fillStyle = i === 4 ? '#3a3f48' : '#2a313b';
        x.fillRect(cx - bw / 2, 58, bw, 118);
        // Brustbild im Schatten, jede Gestalt ein wenig anders
        x.fillStyle = '#0c0f14';
        x.beginPath(); x.ellipse(cx, 104 + (i % 2) * 3, 19 + (i % 3) * 2, 24, 0, 0, 7); x.fill();
        x.beginPath(); x.ellipse(cx, 178, bw * 0.42, 44, 0, Math.PI, 0); x.fill();
        x.fillStyle = '#f1ece2';
        x.textAlign = 'center';
        x.font = `bold ${leute.length > 4 ? 13 : 15}px Arial, sans-serif`;
        x.fillText(name, cx, 198);
        x.font = '13px Arial, sans-serif';
        x.fillStyle = '#b9c0c9';
        x.fillText(`${alter} Jahre`, cx, 216);
        x.fillText(seit, cx, 233);
      });
      x.fillStyle = '#d9b34a';
      x.fillRect(0, 252, 512, 36);
      x.fillStyle = '#15120a';
      x.textAlign = 'left';
      x.font = 'bold 16px Arial, sans-serif';
      x.fillText('Hinweise an jede Polizeidienststelle · Gelände am Sanatorium gesperrt', 12, 275);
    } else if (tvModus === 'show') {
      const g = x.createLinearGradient(0, 0, 512, 288);
      g.addColorStop(0, '#5a1f6e');
      g.addColorStop(1, '#1f3f8a');
      x.fillStyle = g;
      x.fillRect(0, 0, 512, 288);
      x.fillStyle = '#e7c23c';
      for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(40 + i * 54, 40, 9, 0, 7); x.fill(); }
      x.fillStyle = '#12141c';
      x.fillRect(60, 190, 150, 98); x.fillRect(300, 190, 150, 98);
      x.fillStyle = '#d9c3a8';
      x.beginPath(); x.ellipse(135, 160, 22, 27, 0, 0, 7); x.fill();
      x.beginPath(); x.ellipse(375, 160, 22, 27, 0, 0, 7); x.fill();
      x.fillStyle = '#f1ece2';
      x.font = 'bold 30px Arial, sans-serif';
      x.textAlign = 'center';
      x.fillText('2 500', 135, 250); x.fillText('1 800', 375, 250);
    } else if (tvModus === 'koch') {
      x.fillStyle = '#c9b89a';
      x.fillRect(0, 0, 512, 288);
      x.fillStyle = '#7a5a3c';
      x.fillRect(0, 190, 512, 98);
      x.fillStyle = '#2a2c30';
      x.beginPath(); x.ellipse(170, 196, 62, 16, 0, 0, 7); x.fill();
      x.fillRect(108, 196, 124, 40);
      x.fillStyle = '#e8e2d4';
      x.fillRect(300, 60, 90, 130);
      x.fillStyle = '#d9b99a';
      x.beginPath(); x.ellipse(345, 48, 26, 30, 0, 0, 7); x.fill();
      x.fillStyle = '#f1ece2';
      x.fillRect(318, 4, 54, 26);
      x.fillStyle = '#20201c';
      x.font = 'bold 20px Arial, sans-serif';
      x.textAlign = 'left';
      x.fillText('Heute: Gulasch für sechs', 20, 272);
    } else if (tvModus === 'film') {
      x.fillStyle = '#000';
      x.fillRect(0, 0, 512, 288);
      const g = x.createLinearGradient(0, 40, 0, 248);
      g.addColorStop(0, '#8a8a86');
      g.addColorStop(1, '#3a3a38');
      x.fillStyle = g;
      x.fillRect(0, 40, 512, 208);
      x.fillStyle = '#1a1a19';
      x.fillRect(60, 80, 14, 168); x.fillRect(430, 60, 16, 188);
      x.beginPath(); x.ellipse(210, 118, 24, 30, 0, 0, 7); x.fill();
      x.fillRect(176, 146, 68, 102);
      x.beginPath(); x.ellipse(310, 128, 22, 28, 0, 0, 7); x.fill();
      x.fillRect(282, 154, 58, 94);
    } else if (tvModus === 'rauschen') {
      for (let i = 0; i < 2600; i++) {
        const v = 40 + ((i * 7919) % 180);
        x.fillStyle = `rgb(${v},${v},${v})`;
        x.fillRect((i * 37) % 512, (i * 113) % 288, 5, 3);
      }
    }
    tvTex.needsUpdate = true;
  };
  tvMale();
  // Bücherregal in der Nordwestecke
  {
    teil(new THREE.BoxGeometry(0.3, 1.8, 0.9), tuerHolz, -3.6 + T / 2 + 0.15, 0.9, 0.62);
    const farben = [0x6b2f2a, 0x2f4a5c, 0x7a6a3a, 0x3a5a44, 0x4a3a5c, 0x8a7a66];
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 9; i++) {
        teil(new THREE.BoxGeometry(0.2, 0.26 + ((i * 7 + r) % 4) * 0.02, 0.05 + ((i + r) % 3) * 0.012), keep(new THREE.MeshStandardMaterial({ color: farben[(i + r * 2) % 6], roughness: 0.9 })), -3.6 + T / 2 + 0.2, 0.3 + r * 0.42, 0.26 + i * 0.085).castShadow = false;
      }
    }
    hindernis(-3.54, -3.2, 0.14, 1.1);
  }
  stelle('fancy_picture_frame_01', 0.5, { x: -1.8, z: 4.3, y: 1.5, dreh: Math.PI, maxW: 0.7, maxD: 0.12, wand: { achse: 'z', bei: 4.4 - T / 2 } });

  // ── Kommode im Flur, darauf die Taschenlampe ────────────────────────────
  const [kx, kz] = HOME.kommode;
  const lampeAblage = new THREE.Group();
  lampeAblage.position.set(kx, 0.85, kz - 0.12);
  lampeAblage.rotation.y = 0.5;
  gruppe.add(lampeAblage);
  {
    const gelb = keep(new THREE.MeshStandardMaterial({ color: 0x7a6a22, roughness: 0.5 }));
    const rohr = teil(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 14), gelb, 0, 0.024, 0, lampeAblage);
    rohr.rotation.z = Math.PI / 2;
    const kopf = teil(new THREE.CylinderGeometry(0.03, 0.02, 0.06, 16), gelb, 0.105, 0.03, 0, lampeAblage);
    kopf.rotation.z = -Math.PI / 2;
  }
  let kommodeOben = 0.85;
  stelle('drawer_cabinet', 0.85, {
    x: kx, z: kz, dreh: -Math.PI / 2, maxW: 0.95, maxD: 0.42, wand: { achse: 'x', bei: 6.6 - T / 2 },
    fertig: (box) => { kommodeOben = box.max.y; lampeAblage.position.y = kommodeOben; },
  });
  hindernis(6.1, 6.54, kz - 0.5, kz + 0.5);

  // Schlüsselbrett neben der Wohnungstür
  const [, sy, sz] = HOME.schluessel;
  teil(new THREE.BoxGeometry(0.02, 0.1, 0.3), holz, 6.6 - T / 2 - 0.01, sy + 0.06, sz);
  const schluessel = new THREE.Group();
  schluessel.position.set(6.6 - T / 2 - 0.045, sy, sz);
  schluessel.scale.setScalar(1.7);
  gruppe.add(schluessel);
  {
    const metall = keep(new THREE.MeshStandardMaterial({ color: 0x9a9da2, roughness: 0.35, metalness: 0.9 }));
    const ring = teil(new THREE.TorusGeometry(0.016, 0.0018, 6, 18), metall, 0, 0.03, 0, schluessel);
    ring.rotation.y = Math.PI / 2;
    teil(new THREE.BoxGeometry(0.003, 0.05, 0.012), metall, 0, -0.012, 0.004, schluessel);
    teil(new THREE.BoxGeometry(0.012, 0.034, 0.024), keep(new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.6 })), 0, 0.002, -0.014, schluessel);
    teil(new THREE.CylinderGeometry(0.003, 0.003, 0.03, 6), messing, 0.02, 0.05, 0, schluessel).rotation.z = Math.PI / 2;
  }

  // Bett im Schlafzimmer (man sieht es nur durch den Türspalt)
  // ── Schlafzimmer ────────────────────────────────────────────────────────
  // Hinter der Tür am Ende des Flurs ein kurzer Vorraum, dann das Zimmer (x 3…6,6, z 7…10,4): Kleiderschrank an
  // der Nordwand, das Bett mit dem Kopf an der Westwand in der Südwestecke (1,3 m Abstand zum Schrank — vorher
  // stand er am Bett an und ging nicht auf), Nachttisch, Teppich, Wäschekorb, Fenster nach Süden.
  const schrankTuer = new THREE.Group();
  {
    const decke = keep(new THREE.MeshStandardMaterial({ color: 0x626a74, roughness: 1 }));
    const laken = keep(new THREE.MeshStandardMaterial({ color: 0x8e8a80, roughness: 1 }));
    const fuge = keep(new THREE.MeshStandardMaterial({ color: 0x3a3833, roughness: 1 }));
    // Bett: Holzkasten mit Kopfteil, darauf Matratze, Decke und Kissen
    teil(new THREE.BoxGeometry(1.92, 0.3, 1.36), holz, 4.02, 0.2, 9.6);
    for (const [bx, bz] of [[-0.9, -0.62], [0.9, -0.62], [-0.9, 0.62], [0.9, 0.62]]) teil(new THREE.BoxGeometry(0.07, 0.1, 0.07), holz, 4.02 + bx, 0.05, 9.6 + bz);
    teil(new THREE.BoxGeometry(0.05, 0.95, 1.4), holz, 3 + T / 2 + 0.03, 0.475, 9.6);
    teil(new RoundedBoxGeometry(1.85, 0.2, 1.3, 3, 0.05), laken, 4.03, 0.44, 9.6);
    teil(new RoundedBoxGeometry(1.2, 0.1, 1.34, 3, 0.04), decke, 4.38, 0.56, 9.6);
    teil(new RoundedBoxGeometry(0.36, 0.12, 0.6, 3, 0.05), laken, 3.4, 0.58, 9.6);
    hindernis(3.06, 4.98, 8.92, 10.34);
    // Kleiderschrank: linke Hälfte zu, rechte Hälfte offen gebaut mit einer Tür an der Angel
    const sz = 7.0 + T / 2;
    teil(new THREE.BoxGeometry(0.75, 2.05, 0.56), weissHolz, 3.575, 1.025, sz + 0.28);
    teil(new THREE.BoxGeometry(0.75, 2.05, 0.02), weissHolz, 4.325, 1.025, sz + 0.01);
    teil(new THREE.BoxGeometry(0.02, 2.05, 0.56), weissHolz, 4.69, 1.025, sz + 0.28);
    teil(new THREE.BoxGeometry(0.75, 0.03, 0.56), weissHolz, 4.325, 2.035, sz + 0.28);
    teil(new THREE.BoxGeometry(0.75, 0.06, 0.56), weissHolz, 4.325, 0.03, sz + 0.28);
    teil(new THREE.BoxGeometry(0.006, 1.95, 0.004), fuge, 3.575, 1.03, sz + 0.562).castShadow = false;
    teil(new THREE.BoxGeometry(0.012, 0.14, 0.016), messing, 3.9, 1.05, sz + 0.57);
    // drinnen: Kleiderstange, ein paar Sachen auf Bügeln, unten der Schuhkarton
    teil(new THREE.CylinderGeometry(0.012, 0.012, 0.72, 8), messing, 4.325, 1.82, sz + 0.28).rotation.z = Math.PI / 2;
    [[0x3a4654, 0.9], [0x6a3a34, 0.74], [0x8a8676, 1.0], [0x2c3a2e, 0.82], [0x54545c, 0.94]].forEach(([farbe, lang], i) => {
      teil(new THREE.BoxGeometry(0.035, lang, 0.4), keep(new THREE.MeshStandardMaterial({ color: farbe, roughness: 1 })), 4.06 + i * 0.13, 1.8 - lang / 2, sz + 0.28).castShadow = false;
    });
    teil(new THREE.BoxGeometry(0.32, 0.12, 0.2), keep(new THREE.MeshStandardMaterial({ color: 0x7a5c3c, roughness: 0.95 })), HOME.schlaf.karton[0], 0.12, HOME.schlaf.karton[2]);
    schrankTuer.position.set(4.7, 0, sz + 0.57);
    gruppe.add(schrankTuer);
    teil(new THREE.BoxGeometry(0.74, 1.97, 0.02), weissHolz, -0.37, 1.025, 0, schrankTuer);
    teil(new THREE.BoxGeometry(0.012, 0.14, 0.016), messing, -0.68, 1.05, 0.016, schrankTuer);
    hindernis(3.2, 4.7, 7.06, 7.64);
    // Nachttisch mit Lampe, Wecker, Glas und Buch
    const [nx, , nz] = HOME.schlaf.nachttisch;
    teil(new THREE.BoxGeometry(0.4, 0.5, 0.38), holz, nx, 0.25, nz);
    teil(new THREE.CylinderGeometry(0.035, 0.05, 0.03, 12), fuge, nx - 0.08, 0.515, nz - 0.1);
    teil(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), fuge, nx - 0.08, 0.62, nz - 0.1);
    teil(new THREE.CylinderGeometry(0.06, 0.09, 0.13, 14, 1, true), keep(new THREE.MeshStandardMaterial({ color: 0xb9a888, roughness: 0.9, side: THREE.DoubleSide })), nx - 0.08, 0.76, nz - 0.1);
    teil(new THREE.BoxGeometry(0.04, 0.07, 0.09), fuge, nx + 0.1, 0.535, nz - 0.09);
    teil(new THREE.CylinderGeometry(0.03, 0.026, 0.1, 12), keep(new THREE.MeshStandardMaterial({ color: 0xa9b4b8, roughness: 0.1, transparent: true, opacity: 0.45 })), nx + 0.08, 0.55, nz + 0.1).castShadow = false;
    teil(new THREE.BoxGeometry(0.19, 0.025, 0.13), keep(new THREE.MeshStandardMaterial({ color: 0x5a2a22, roughness: 0.9 })), nx - 0.06, 0.5125, nz + 0.07).rotation.y = 0.3;
    hindernis(3.06, nx + 0.22, nz - 0.21, nz + 0.21);
    // Teppich vor dem Bett, Wäschekorb in der Ecke
    boden(5.1, 7.9, 6.3, 9.7, keep(new THREE.MeshStandardMaterial({ color: 0x6a5a4a, roughness: 1 })), 0.004, 0.8).receiveShadow = true;
    teil(new THREE.CylinderGeometry(0.2, 0.17, 0.5, 14), keep(new THREE.MeshStandardMaterial({ color: 0x8a7a5c, roughness: 1 })), 6.3, 0.25, 7.35);
    teil(new RoundedBoxGeometry(0.3, 0.1, 0.3, 2, 0.04), keep(new THREE.MeshStandardMaterial({ color: 0x4a5a6a, roughness: 1 })), 6.3, 0.52, 7.35);
    hindernis(6.08, 6.54, 7.14, 7.56);
  }

  // ── Bad ─────────────────────────────────────────────────────────────────
  const fliesen = assets.pbr(keep(new THREE.MeshStandardMaterial({ color: 0x9aa4a6, roughness: 0.35 })), 'floor_tiles_04', 1, 1);
  boden(3.06, 4.46, 4.94, 6.34, fliesen, 0.003, 0.7);
  const keramik = keep(new THREE.MeshStandardMaterial({ color: 0xc9cbc6, roughness: 0.3 }));
  // (ohne Spiegelbild der Umgebung wäre echtes Metall schwarz — deshalb nur halb metallisch)
  const chrom = keep(new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.3, metalness: 0.25 }));
  // Wanne an der Westwand: Boden und vier Wände, innen hohl
  const [wx, , wz] = HOME.bad.wanne;
  teil(new THREE.BoxGeometry(0.74, 0.06, 1.7), keramik, wx, 0.09, wz);
  teil(new THREE.BoxGeometry(0.05, 0.5, 1.7), keramik, wx - 0.345, 0.31, wz);
  teil(new THREE.BoxGeometry(0.05, 0.5, 1.7), keramik, wx + 0.345, 0.31, wz);
  teil(new THREE.BoxGeometry(0.74, 0.5, 0.05), keramik, wx, 0.31, wz - 0.825);
  teil(new THREE.BoxGeometry(0.74, 0.5, 0.05), keramik, wx, 0.31, wz + 0.825);
  teil(new THREE.BoxGeometry(0.74, 0.07, 1.7), keep(new THREE.MeshStandardMaterial({ color: 0x55585a, roughness: 0.8 })), wx, 0.035, wz);
  hindernis(wx - 0.37, wx + 0.37, wz - 0.85, wz + 0.85);
  // Wasser in der Wanne: dunkel, fast spiegelnd; die Höhe setzt setWasser
  const wasser = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.64, 1.6)), keep(new THREE.MeshStandardMaterial({ color: 0x0a1513, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.92 })));
  wasser.rotation.x = -Math.PI / 2;
  wasser.position.set(wx, 0.13, wz);
  wasser.visible = false;
  gruppe.add(wasser);
  // Hahn am Kopfende, darunter der Strahl
  const [hx, hy, hz] = HOME.bad.hahn;
  teil(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 10), chrom, hx, hy - 0.04, hz - 0.1);
  const auslauf = teil(new THREE.CylinderGeometry(0.011, 0.011, 0.15, 10), chrom, hx, hy + 0.03, hz - 0.03);
  auslauf.rotation.x = Math.PI / 2;
  for (const dx of [-0.07, 0.07]) teil(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10), chrom, hx + dx, hy - 0.1, hz - 0.1);
  const strahl = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.006, 0.008, 1, 8)), keep(new THREE.MeshBasicMaterial({ color: 0x8fa0a4, transparent: true, opacity: 0.55 })));
  strahl.visible = false;
  gruppe.add(strahl);
  // Waschbecken an der Nordwand, darüber ein Schränkchen
  teil(new RoundedBoxGeometry(0.52, 0.15, 0.4, 2, 0.03), keramik, 4.45, 0.82, 4.67);
  teil(new THREE.BoxGeometry(0.16, 0.74, 0.16), keramik, 4.45, 0.37, 4.6);
  teil(new THREE.BoxGeometry(0.5, 0.6, 0.13), weissHolz, 4.45, 1.55, 4.53);
  hindernis(4.19, 4.71, 4.46, 4.88);
  // Badtür: steht anfangs offen, ins Bad hinein an die Wand geklappt. Zu sperrt sie die Öffnung, offen das Stück
  // Wand, an dem das Blatt liegt (Blatt selbst: siehe Türen).
  const badSperre = hindernis(4.94, 5.06, 5.0, 5.9);
  badSperre.aus = true;
  const badBlatt = hindernis(4.04, 4.94, 5.9, 5.98);
  // ── Küche ───────────────────────────────────────────────────────────────
  // Zeile an der Südwand (Tiefe 0,6, Platte bei 0,9): Kühlschrank, Spüle, Herd, Ablage. Hier wird gekocht —
  // ohne Schreck: Topf füllen, aufsetzen, Nudeln hinein, Teller an den Tisch (Ablauf: prolog.js).
  const K = HOME.kueche;
  const PY = 0.9;
  boden(0.06, 4.46, 2.94, 6.94, assets.pbr(keep(new THREE.MeshStandardMaterial({ color: 0x8f8a7c, roughness: 0.6 })), 'old_linoleum_flooring_01', 1, 1), 0.003, 1.2);
  // (helle Schichtstoffplatte ohne Foto: mit dem dunklen Tischholz war sie im Bild schwarz)
  const platte = keep(new THREE.MeshStandardMaterial({ color: 0x8d877a, roughness: 0.55 }));
  // Fliesenspiegel zwischen Platte und Hängeschränken
  const spiegel = teil(new THREE.PlaneGeometry(2.22, 0.62), fliesen, 1.81, 1.21, 6.936);
  spiegel.rotation.y = Math.PI;
  spiegel.castShadow = false;
  {
    const uv = spiegel.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7, uv.getY(i) * 2);
  }
  const stahl = keep(new THREE.MeshStandardMaterial({ color: 0x8d9296, roughness: 0.35, metalness: 0.25 }));
  const topfStahl = keep(new THREE.MeshStandardMaterial({ color: 0x4a4d50, roughness: 0.45, metalness: 0.25, side: THREE.DoubleSide }));
  // Unterschränke: links und rechts der Spüle volle Höhe, unter dem Becken niedriger
  teil(new THREE.BoxGeometry(0.18, 0.86, 0.58), weissHolz, 0.79, 0.43, 6.65);
  teil(new THREE.BoxGeometry(0.54, 0.7, 0.58), weissHolz, 1.15, 0.35, 6.65);
  teil(new THREE.BoxGeometry(1.5, 0.86, 0.58), weissHolz, 2.17, 0.43, 6.65);
  // Fugen und Griffe der Schranktüren
  for (const x of [0.88, 1.42, 1.6, 2.2, 2.56]) teil(new THREE.BoxGeometry(0.006, 0.8, 0.004), keep(new THREE.MeshStandardMaterial({ color: 0x3a3833, roughness: 1 })), x, 0.42, 6.358).castShadow = false;
  for (const x of [1.0, 1.3, 2.3, 2.66]) teil(new THREE.BoxGeometry(0.012, 0.12, 0.014), stahl, x, 0.68, 6.352);
  // Arbeitsplatte um das Becken herum
  teil(kasten(0.2, 0.04, 0.62, 0.9), platte, 0.78, PY - 0.02, 6.63);
  teil(kasten(1.52, 0.04, 0.62, 0.9), platte, 2.18, PY - 0.02, 6.63);
  teil(kasten(0.54, 0.04, 0.1, 0.9), platte, 1.15, PY - 0.02, 6.37);
  teil(kasten(0.54, 0.04, 0.12, 0.9), platte, 1.15, PY - 0.02, 6.88);
  // Becken
  teil(new THREE.BoxGeometry(0.54, 0.012, 0.4), stahl, 1.15, 0.716, 6.62);
  for (const dx of [-0.264, 0.264]) teil(new THREE.BoxGeometry(0.012, 0.18, 0.4), stahl, 1.15 + dx, 0.8, 6.62);
  for (const dz of [-0.194, 0.194]) teil(new THREE.BoxGeometry(0.54, 0.18, 0.012), stahl, 1.15, 0.8, 6.62 + dz);
  // Wasserhahn: Säule an der Wandseite, Auslauf über das Becken
  const [khx, khy, khz] = K.hahn;
  teil(new THREE.CylinderGeometry(0.013, 0.016, khy - PY + 0.02, 10), chrom, khx, (khy + PY) / 2, 6.86);
  teil(new THREE.CylinderGeometry(0.011, 0.011, 6.86 - khz + 0.01, 10), chrom, khx, khy + 0.01, (6.86 + khz) / 2).rotation.x = Math.PI / 2;
  teil(new THREE.BoxGeometry(0.012, 0.012, 0.07), chrom, khx + 0.03, PY + 0.06, 6.84).rotation.y = 0.5;
  const kStrahl = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.005, 0.007, khy - 0.73, 8)), keep(new THREE.MeshBasicMaterial({ color: 0x8fa0a4, transparent: true, opacity: 0.55 })));
  kStrahl.position.set(khx, (khy + 0.73) / 2, khz);
  kStrahl.visible = false;
  gruppe.add(kStrahl);
  // Herd: schwarzes Kochfeld mit vier Ringen, Backofen mit dunkler Scheibe, vier Knebel
  teil(new THREE.BoxGeometry(0.58, 0.006, 0.54), keep(new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.25 })), 1.9, PY + 0.003, 6.64).castShadow = false;
  const ringGeo = keep(new THREE.RingGeometry(0.055, 0.095, 28));
  // Die Platte unter dem Topf ist größer: Ihr Rand glüht unter dem Topfboden hervor
  const ringGross = keep(new THREE.RingGeometry(0.06, 0.128, 32));
  const ringAus = keep(new THREE.MeshBasicMaterial({ color: 0x1c1d1f }));
  const glut = keep(new THREE.MeshBasicMaterial({ color: 0x1c1d1f }));
  const glut2 = keep(new THREE.MeshBasicMaterial({ color: 0x1c1d1f }));
  for (const [rx, rz] of [[1.76, 6.52], [2.04, 6.52], [1.76, 6.78], [2.04, 6.78]]) {
    const heiss = rx === K.herd[0] && rz === K.herd[2];
    const pfannenPlatz = rx === K.pfanne[0] && rz === K.pfanne[2];
    const r = new THREE.Mesh(heiss || pfannenPlatz ? ringGross : ringGeo, heiss ? glut : pfannenPlatz ? glut2 : ringAus);
    r.rotation.x = -Math.PI / 2;
    r.position.set(rx, PY + 0.0075, rz);
    gruppe.add(r);
  }
  teil(new THREE.BoxGeometry(0.5, 0.42, 0.008), keep(new THREE.MeshStandardMaterial({ color: 0x101113, roughness: 0.2 })), 1.9, 0.4, 6.354).castShadow = false;
  teil(new THREE.BoxGeometry(0.46, 0.016, 0.03), stahl, 1.9, 0.66, 6.335);
  const knebel = [];
  const knebelMat = keep(new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: 0.5 }));
  const strichMat = keep(new THREE.MeshStandardMaterial({ color: 0xc9c6bc, roughness: 0.5 }));
  for (let i = 0; i < 4; i++) {
    const k = teil(new THREE.CylinderGeometry(0.017, 0.017, 0.022, 12), knebelMat, 1.72 + i * 0.12, 0.78, 6.348);
    k.rotation.x = Math.PI / 2;
    teil(new THREE.BoxGeometry(0.004, 0.003, 0.02), strichMat, 0, 0.0115, -0.006, k).castShadow = false;
    knebel.push(k);
  }
  // Hängeschränke und das Küchenfenster
  teil(new THREE.BoxGeometry(2.22, 0.62, 0.33), weissHolz, 1.81, 1.83, 6.775);
  for (const x of [1.25, 1.81, 2.37]) teil(new THREE.BoxGeometry(0.006, 0.58, 0.004), keep(new THREE.MeshStandardMaterial({ color: 0x3a3833, roughness: 1 })), x, 1.83, 6.608).castShadow = false;
  // Kalender an der Wand zum Bad: der Sonntag ist eingekreist
  {
    const [c, x] = leinwand(200, 260);
    x.fillStyle = '#d9d4c6';
    x.fillRect(0, 0, 200, 260);
    x.fillStyle = '#7a2a22';
    x.fillRect(0, 0, 200, 46);
    x.fillStyle = '#efe9da';
    x.font = 'bold 24px Georgia, serif';
    x.textAlign = 'center';
    x.fillText('November', 100, 31);
    x.fillStyle = '#2a2620';
    x.font = '15px Arial, sans-serif';
    for (let d = 1; d <= 30; d++) {
      const i = d + 5; // der Erste ist ein Sonntag
      x.fillText(String(d), 22 + (i % 7) * 26, 80 + Math.floor(i / 7) * 34);
    }
    // Sonntag, der 22.
    x.strokeStyle = '#a3261c';
    x.lineWidth = 2.5;
    x.beginPath();
    x.ellipse(22 + ((22 + 5) % 7) * 26, 75 + Math.floor((22 + 5) / 7) * 34, 13, 12, 0, 0, 7);
    x.stroke();
    const kal = teil(new THREE.PlaneGeometry(0.24, 0.31), keep(new THREE.MeshStandardMaterial({ map: keep(textur(c)), roughness: 0.9 })), K.kalender[0], K.kalender[1], K.kalender[2]);
    kal.rotation.y = -Math.PI / 2;
    kal.castShadow = false;
  }
  // Dunstabzug über dem Herd, Wasserkocher neben der Spüle, Geschirrtuch am Backofengriff
  teil(new THREE.BoxGeometry(0.6, 0.07, 0.42), stahl, 1.9, 1.49, 6.72);
  teil(new THREE.CylinderGeometry(0.06, 0.07, 0.17, 14), stahl, 0.79, PY + 0.085, 6.48);
  teil(new THREE.BoxGeometry(0.02, 0.1, 0.05), knebelMat, 0.79, PY + 0.1, 6.4);
  teil(new THREE.BoxGeometry(0.16, 0.26, 0.012), keep(new THREE.MeshStandardMaterial({ color: 0x7a3a30, roughness: 1 })), 2.02, 0.53, 6.326);
  hindernis(0.06, 2.94, 6.3, 6.94);
  // Kühlschrank: Korpus, innen hell, Tür an der Angel (Westseite)
  const kuehlInnen = keep(new THREE.MeshBasicMaterial({ color: 0x0b0c0d }));
  let saft = null;
  {
    const weiss = keep(new THREE.MeshStandardMaterial({ color: 0xa9aaa6, roughness: 0.45 }));
    teil(new THREE.BoxGeometry(0.6, 1.75, 0.02), weiss, 0.38, 0.875, 6.93);
    teil(new THREE.BoxGeometry(0.02, 1.75, 0.58), weiss, 0.09, 0.875, 6.64);
    teil(new THREE.BoxGeometry(0.02, 1.75, 0.58), weiss, 0.67, 0.875, 6.64);
    teil(new THREE.BoxGeometry(0.6, 0.02, 0.58), weiss, 0.38, 1.74, 6.64);
    teil(new THREE.BoxGeometry(0.6, 0.1, 0.58), weiss, 0.38, 0.05, 6.64);
    const innen = teil(new THREE.PlaneGeometry(0.56, 1.6), kuehlInnen, 0.38, 0.92, 6.915);
    innen.rotation.y = Math.PI;
    innen.castShadow = false;
    // Was noch drin ist: zwei Böden, ein Glas, eine Schachtel Eier, eine Flasche
    for (const y of [0.55, 0.95, 1.35]) teil(new THREE.BoxGeometry(0.54, 0.008, 0.4), keep(new THREE.MeshStandardMaterial({ color: 0xcfd4d6, roughness: 0.2, transparent: true, opacity: 0.5 })), 0.38, y, 6.7).castShadow = false;
    teil(new THREE.CylinderGeometry(0.035, 0.035, 0.09, 12), keep(new THREE.MeshStandardMaterial({ color: 0xb59a2c, roughness: 0.4 })), 0.25, 1.0, 6.72);
    teil(new THREE.BoxGeometry(0.16, 0.05, 0.1), keep(new THREE.MeshStandardMaterial({ color: 0x8c8676, roughness: 0.9 })), 0.48, 0.58, 6.7);
    saft = teil(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 12), keep(new THREE.MeshStandardMaterial({ color: 0x8a5a1c, roughness: 0.3 })), 0.52, 1.075, 6.76);
  }
  const kuehlTuer = new THREE.Group();
  // (Angel rechts, an der Seite zur Küchenzeile: Links steht die Wand, dort hinein schwang die Tür vorher)
  kuehlTuer.position.set(0.68, 0, 6.34);
  gruppe.add(kuehlTuer);
  teil(new RoundedBoxGeometry(0.6, 1.74, 0.045, 2, 0.012), keep(new THREE.MeshStandardMaterial({ color: 0xb4b5b0, roughness: 0.4 })), -0.3, 0.875, -0.022, kuehlTuer);
  teil(new THREE.BoxGeometry(0.016, 0.34, 0.03), stahl, -0.55, 1.05, -0.06, kuehlTuer);
  // Mülleimer in der Ecke
  stelle('metal_trash_can', 0.62, { x: 0.36, z: 4.82, maxW: 0.45, maxD: 0.45 });
  hindernis(0.14, 0.58, 4.6, 5.04);

  // Nudeln: kurze Röhren, als Haufen geschichtet (ein Zeichenaufruf). Vorher lag ein glatter Klumpen auf dem Teller.
  const penneGeo = keep(new THREE.CylinderGeometry(0.0058, 0.0058, 0.036, 6));
  const penneMat = keep(new THREE.MeshStandardMaterial({ color: 0xd8bc68, roughness: 0.6 }));
  const penne = (n, r, h, seed) => haufenAus(penneGeo, penneMat, n, r, h, seed);
  /** n Stück einer Form als flacher Hügel (Radius r, Höhe h) — ein Zeichenaufruf */
  const haufenAus = (geo, mat, n, r, h, seed) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    const d = new THREE.Object3D();
    d.rotation.order = 'YXZ';
    let z = seed;
    const zuf = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
    for (let i = 0; i < n; i++) {
      // von unten nach oben: die ersten liegen außen am Boden, die letzten oben in der Mitte
      const k = i / n;
      const rr = r * (1 - k * 0.75) * Math.sqrt(zuf());
      const a = zuf() * Math.PI * 2;
      d.position.set(Math.cos(a) * rr, 0.006 + k * h, Math.sin(a) * rr);
      d.rotation.set(Math.PI / 2 + (zuf() - 0.5) * 0.7, zuf() * Math.PI * 2, 0);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    }
    m.castShadow = true;
    return keep(m);
  };
  // Topf: Mantel, Boden, zwei Griffe; Wasser und Nudeln erscheinen darin
  const topf = new THREE.Group();
  topf.position.set(...K.topf);
  gruppe.add(topf);
  const topfWasser = new THREE.Mesh(keep(new THREE.CircleGeometry(0.103, 24)), keep(new THREE.MeshStandardMaterial({ color: 0x6f7c80, roughness: 0.08, transparent: true, opacity: 0.8 })));
  const topfNudeln = penne(36, 0.088, 0.014, 3);
  {
    teil(new THREE.CylinderGeometry(0.11, 0.105, 0.13, 24, 1, true), topfStahl, 0, 0.065, 0, topf);
    teil(new THREE.CylinderGeometry(0.105, 0.105, 0.008, 24), topfStahl, 0, 0.004, 0, topf);
    for (const s of [-1, 1]) teil(new THREE.BoxGeometry(0.05, 0.012, 0.03), topfStahl, s * 0.13, 0.11, 0, topf);
    topfWasser.rotation.x = -Math.PI / 2;
    topfWasser.position.y = 0.09;
    topfWasser.visible = false;
    topfNudeln.position.y = 0.072;
    topfNudeln.visible = false;
    topf.add(topfWasser, topfNudeln);
  }
  // Dampf über dem Topf: drei weiche Schwaden, die aufsteigen und vergehen
  const dampf = [];
  {
    const [c, x] = leinwand(64, 64);
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    const map = keep(textur(c));
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false, color: 0xbfc4c8 })));
      s.visible = false;
      gruppe.add(s);
      dampf.push({ s, t: i / 3 });
    }
  }
  // Teller: ein Stapel auf der Ablage, der oberste lässt sich nehmen; darauf später die Nudeln
  const tellerGeo = keep(new THREE.CylinderGeometry(0.115, 0.075, 0.018, 24));
  for (let i = 0; i < 3; i++) teil(tellerGeo, keramik, K.teller[0], PY + 0.009 + i * 0.011, K.teller[2]);
  const teller = new THREE.Group();
  teller.position.set(K.teller[0], PY + 0.033, K.teller[2]);
  gruppe.add(teller);
  teil(tellerGeo, keramik, 0, 0.009, 0, teller);
  const HAUFEN = 80;
  const haufen = penne(HAUFEN, 0.08, 0.032, 7);
  haufen.position.y = 0.016;
  teller.add(haufen);
  haufen.visible = false;
  const gabel = teil(new THREE.BoxGeometry(0.012, 0.004, 0.17), stahl, 0.15, 0.004, 0, teller);
  gabel.visible = false;
  // Nudelpackung
  const nudeln = new THREE.Group();
  nudeln.position.set(...K.nudeln);
  nudeln.rotation.y = 0.3;
  gruppe.add(nudeln);
  teil(new THREE.BoxGeometry(0.075, 0.2, 0.045), keep(new THREE.MeshStandardMaterial({ color: 0x27477a, roughness: 0.7 })), 0, 0.1, 0, nudeln);
  teil(new THREE.BoxGeometry(0.077, 0.05, 0.047), keep(new THREE.MeshStandardMaterial({ color: 0xc9a83a, roughness: 0.7 })), 0, 0.12, 0, nudeln).castShadow = false;
  // Soße auf dem Teller
  const sosseMat = keep(new THREE.MeshStandardMaterial({ color: 0x74190f, roughness: 0.5 }));
  const sosseTeller = teil(mergeGeometries([[0, 0, 0.046], [0.034, 0.014, 0.03], [-0.03, -0.022, 0.028], [0.012, -0.036, 0.024], [-0.022, 0.032, 0.026], [0.05, -0.02, 0.016]]
    .map(([dx, dz, r]) => new THREE.SphereGeometry(1, 10, 6).scale(r, 0.005 + r * 0.1, r * 0.9).translate(dx, 0, dz))), sosseMat, 0, 0.044, 0, teller);
  sosseTeller.visible = false;
  // Messerblock; ein Messer lässt sich herausnehmen (zum Zwiebelschneiden und für das Paketband)
  const griff = keep(new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.6 }));
  teil(new THREE.BoxGeometry(0.09, 0.2, 0.12), tuerHolz, K.messer[0], PY + 0.1, K.messer[2]).rotation.x = -0.25;
  for (const dx of [-0.026, 0.026]) teil(new THREE.BoxGeometry(0.018, 0.07, 0.022), griff, K.messer[0] + dx, PY + 0.228, K.messer[2] - 0.03).rotation.x = -0.25;
  const messer = new THREE.Group();
  teil(new THREE.BoxGeometry(0.018, 0.022, 0.1), griff, 0, 0, 0.05, messer);
  teil(new THREE.BoxGeometry(0.003, 0.034, 0.17), stahl, 0, 0.004, -0.085, messer);
  /** Wo das Messer ist: block | hand | brett | tisch */
  const legeMesser = (wo, camera) => {
    (wo === 'hand' ? camera : gruppe).add(messer);
    if (wo === 'block') { messer.position.set(K.messer[0], PY + 0.25, K.messer[2] - 0.035); messer.rotation.set(-Math.PI / 2 - 0.25, 0, 0); }
    else if (wo === 'hand') { messer.position.set(0.17, -0.2, -0.42); messer.rotation.set(-0.5, 0.25, 0); }
    else if (wo === 'brett') { messer.position.set(K.brett[0] + 0.1, PY + 0.022, K.brett[2] + 0.02); messer.rotation.set(0, 0.4, Math.PI / 2); }
    else { messer.position.set(1.98, TY + 0.004, 2.0); messer.rotation.set(0, -0.7, Math.PI / 2); }
  };
  legeMesser('block');
  // Schneidebrett mit einer Zwiebel; geschnitten liegt sie als Häufchen Würfel da
  // (helles Buchenbrett ohne Foto: mit dem dunklen Tischholz war es schwarz)
  teil(new THREE.BoxGeometry(0.3, 0.018, 0.2), keep(new THREE.MeshStandardMaterial({ color: 0x9c7c52, roughness: 0.7 })), K.brett[0], PY + 0.009, K.brett[2]);
  const zwiebel = teil(new THREE.SphereGeometry(0.034, 12, 10), keep(new THREE.MeshStandardMaterial({ color: 0xa8743a, roughness: 0.55 })), K.brett[0] - 0.09, PY + 0.05, K.brett[2] - 0.02);
  const wuerfelGeo = keep(new THREE.BoxGeometry(0.012, 0.009, 0.012));
  const wuerfelMat = keep(new THREE.MeshStandardMaterial({ color: 0xe2d8ba, roughness: 0.7 }));
  const WUERFEL = 64;
  // (der Haufen liegt NEBEN der Zwiebel: Unter ihr sah man die Würfel beim Schneiden nicht)
  const zwiebelBrett = haufenAus(wuerfelGeo, wuerfelMat, WUERFEL, 0.06, 0.016, 11);
  zwiebelBrett.position.set(K.brett[0] + 0.02, PY + 0.018, K.brett[2] + 0.02);
  zwiebelBrett.count = 0;
  gruppe.add(zwiebelBrett);
  // Pfanne auf der vorderen linken Platte: darin später Zwiebeln, Soße und der Kochlöffel
  const pfanne = new THREE.Group();
  pfanne.position.set(...K.pfanne);
  gruppe.add(pfanne);
  teil(new THREE.CylinderGeometry(0.125, 0.11, 0.04, 24, 1, true), topfStahl, 0, 0.02, 0, pfanne);
  teil(new THREE.CylinderGeometry(0.11, 0.11, 0.006, 24), topfStahl, 0, 0.003, 0, pfanne);
  teil(new THREE.BoxGeometry(0.028, 0.016, 0.2), griff, 0, 0.034, -0.22, pfanne);
  const zwiebelPfanne = haufenAus(wuerfelGeo, wuerfelMat, 48, 0.08, 0.006, 5);
  zwiebelPfanne.position.y = 0.006;
  zwiebelPfanne.visible = false;
  pfanne.add(zwiebelPfanne);
  const sossePfanne = teil(new THREE.CircleGeometry(0.108, 24), sosseMat, 0, 0.024, 0, pfanne);
  sossePfanne.rotation.x = -Math.PI / 2;
  sossePfanne.visible = false;
  const loeffel = new THREE.Group();
  loeffel.visible = false;
  pfanne.add(loeffel);
  teil(new THREE.BoxGeometry(0.014, 0.012, 0.3), holz, 0, 0.09, -0.07, loeffel).rotation.x = 0.5;
  let ruehrT = 0;
  // Glas mit passierten Tomaten neben der Spüle
  const glas = new THREE.Group();
  glas.position.set(...K.glas);
  gruppe.add(glas);
  const glasInhalt = teil(new THREE.CylinderGeometry(0.031, 0.031, 0.12, 14), sosseMat, 0, 0.062, 0, glas);
  teil(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 14, 1, true), keep(new THREE.MeshStandardMaterial({ color: 0xbfd0cc, roughness: 0.08, transparent: true, opacity: 0.28 })), 0, 0.066, 0, glas).castShadow = false;
  teil(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 14), keep(new THREE.MeshStandardMaterial({ color: 0xb9b6ac, roughness: 0.5 })), 0, 0.14, 0, glas);
  let pfanneAn = false;
  let pfanneHitze = 0;
  let herdAn = false;
  let herdHitze = 0;
  let dampfAn = false;
  let kuehlZiel = 0;
  let kuehlK = 0;

  // Lichtschalter
  const schalterMat = keep(new THREE.MeshStandardMaterial({ color: 0xc9c6bc, roughness: 0.5 }));
  for (const [x, y, z, n] of Object.values(HOME.schalter)) {
    teil(new THREE.BoxGeometry(n[0] ? 0.012 : 0.08, 0.08, n[0] ? 0.08 : 0.012), schalterMat, x + n[0] * 0.006, y, z + n[1] * 0.006).castShadow = false;
    teil(new THREE.BoxGeometry(n[0] ? 0.016 : 0.03, 0.045, n[0] ? 0.03 : 0.016), schalterMat, x + n[0] * 0.012, y, z + n[1] * 0.012).castShadow = false;
  }

  // ── Lichter ─────────────────────────────────────────────────────────────
  const [lx, ly, lz] = HOME.lampe;
  const licht = new THREE.PointLight(0xffdcb4, 0, 11, 1.6);
  licht.position.set(lx, ly - 0.12, lz);
  const flurLicht = new THREE.PointLight(0xffdcb4, 0, 8, 1.6);
  flurLicht.position.set(...HOME.flurLampe);
  const treppenLicht = new THREE.PointLight(0xdfe6ff, 0, 9, 1.5);
  treppenLicht.position.set(...HOME.treppenLampe);
  const badLicht = new THREE.PointLight(0xe8ecf0, 0, 6, 1.6);
  badLicht.position.set(...HOME.bad.licht);
  const kuecheLicht = new THREE.PointLight(0xfff0d8, 0, 7, 1.6);
  kuecheLicht.position.set(...K.licht);
  // Treppenlicht: drei Lampen an einer Zeitschaltuhr — Podest, Zwischenpodest, Kellergang
  const treppeUnten = new THREE.PointLight(0xdfe6ff, 0, 8, 1.5);
  treppeUnten.position.set(7.7, 0.45, -4.05);
  const kellerLicht = new THREE.PointLight(0xffe2b8, 0, 9, 1.5);
  kellerLicht.position.set(...HOME.keller.licht);
  const stubeLicht = new THREE.PointLight(0xffdcb4, 0, 9, 1.6);
  stubeLicht.position.set(...HOME.stubeLicht);
  const stubeMat = keep(new THREE.MeshBasicMaterial({ color: 0x0a0a0c }));
  const stubeSchale = new THREE.Mesh(keep(new THREE.SphereGeometry(0.15, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), stubeMat);
  stubeSchale.position.set(HOME.stubeLicht[0], H - 0.005, HOME.stubeLicht[2]);
  stubeSchale.scale.y = 0.45;
  // Schein des Fernsehers
  const tvLicht = new THREE.PointLight(0x9fb8ff, 0, 5, 1.6);
  tvLicht.position.set(HOME.tv[0], 0.9, 0.9);
  gruppe.add(stubeSchale, stubeLicht, tvLicht);
  const schlafLicht = new THREE.PointLight(0xffe6c4, 0, 7, 1.6);
  schlafLicht.position.set(...HOME.schlaf.licht);
  const schlafMat = keep(new THREE.MeshBasicMaterial({ color: 0x0a0a0c }));
  const schlafSchale = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.13, 0.13, 0.035, 16)), schlafMat);
  schlafSchale.position.set(HOME.schlaf.licht[0], H - 0.018, HOME.schlaf.licht[2]);
  gruppe.add(schlafSchale);
  gruppe.add(licht, flurLicht, treppenLicht, badLicht, kuecheLicht, treppeUnten, kellerLicht, schlafLicht);
  const kuecheMat = keep(new THREE.MeshBasicMaterial({ color: 0x0a0a0c }));
  const kuecheSchale = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.13, 0.13, 0.035, 16)), kuecheMat);
  kuecheSchale.position.set(K.licht[0], H - 0.018, K.licht[2]);
  gruppe.add(kuecheSchale);
  // Kellerleuchte: ovales Glas auf einem Sockel an der Decke; dieselbe am Zwischenpodest an der Wand
  const kellerMat = keep(new THREE.MeshBasicMaterial({ color: 0x0a0a0c }));
  for (const [x, y, z] of [[8.3, KY + KH - 0.06, 3.0], [7.7, 0.62, -4.4]]) {
    teil(new THREE.BoxGeometry(0.16, 0.03, 0.1), eisen, x, y + 0.045, z).castShadow = false;
    const glas = new THREE.Mesh(keep(new THREE.SphereGeometry(0.06, 12, 8).scale(1.25, 0.75, 0.8)), kellerMat);
    glas.position.set(x, y, z);
    gruppe.add(glas);
  }
  const badMat = keep(new THREE.MeshBasicMaterial({ color: 0x0a0a0c }));
  const badSchale = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.12, 0.12, 0.035, 16)), badMat);
  badSchale.position.set(HOME.bad.licht[0], H - 0.018, HOME.bad.licht[2]);
  gruppe.add(badSchale);
  // Die Glühbirne am Kabel über dem Tisch
  const kabel = keep(new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.8 }));
  teil(new THREE.CylinderGeometry(0.004, 0.004, H - ly - 0.06, 6), kabel, lx, (H + ly + 0.06) / 2, lz).castShadow = false;
  teil(new THREE.CylinderGeometry(0.02, 0.024, 0.06, 12), kabel, lx, ly + 0.03, lz).castShadow = false;
  const birneMat = keep(new THREE.MeshBasicMaterial({ color: 0xffe2b0 }));
  const birne = new THREE.Mesh(keep(new THREE.SphereGeometry(0.036, 14, 10)), birneMat);
  birne.position.set(lx, ly - 0.04, lz);
  gruppe.add(birne);
  // Flurlampe: flache Schale unter der Decke
  const schaleMat = keep(new THREE.MeshBasicMaterial({ color: 0xffe2b0 }));
  const schale = new THREE.Mesh(keep(new THREE.SphereGeometry(0.14, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), schaleMat);
  schale.position.set(HOME.flurLampe[0], H - 0.005, HOME.flurLampe[2]);
  schale.scale.y = 0.45;
  gruppe.add(schale);
  // Lampe im Treppenhaus
  const treppeMat = keep(new THREE.MeshBasicMaterial({ color: 0x0a0a0c }));
  const treppeSchale = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16)), treppeMat);
  treppeSchale.position.set(HOME.treppenLampe[0], H - 0.02, HOME.treppenLampe[2]);
  gruppe.add(treppeSchale);
  // Scherben der Birne: liegen bereit und fallen erst, wenn sie platzt
  const scherbenMat = keep(new THREE.MeshStandardMaterial({ color: 0xe8e2d0, roughness: 0.15, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
  const scherbenGeo = keep(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.014, 0.004, 0), new THREE.Vector3(0.004, 0.016, 0.003)]));
  scherbenGeo.computeVertexNormals();
  const scherben = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(scherbenGeo, scherbenMat);
    m.visible = false;
    gruppe.add(m);
    const w = (i / 14) * Math.PI * 2;
    scherben.push({ m, vx: Math.cos(w) * (0.3 + (i % 3) * 0.25), vz: Math.sin(w) * (0.3 + (i % 4) * 0.2), vy: 0.4 + (i % 5) * 0.2, liegt: false });
  }
  let geplatzt = false;
  let strom = true;
  /** Licht je Raum: an = Schalterstellung, k = Flackern (1 = ruhig), max = volle Helligkeit */
  const raeume = {
    wohn: { licht, max: 11, an: false, k: 1, mat: birneMat, farbe: [1.0, 0.89, 0.69] },
    flur: { licht: flurLicht, max: 5, an: false, k: 1, mat: schaleMat, farbe: [0.9, 0.8, 0.62] },
    bad: { licht: badLicht, max: 3.6, an: false, k: 1, mat: badMat, farbe: [0.85, 0.88, 0.9] },
    kueche: { licht: kuecheLicht, max: 4.6, an: false, k: 1, mat: kuecheMat, farbe: [0.95, 0.9, 0.78] },
    schlaf: { licht: schlafLicht, max: 4.2, an: false, k: 1, mat: schlafMat, farbe: [0.95, 0.86, 0.7] },
    stube: { licht: stubeLicht, max: 6.5, an: false, k: 1, mat: stubeMat, farbe: [1.0, 0.89, 0.69] },
  };
  const zeigeLicht = () => {
    for (const r of Object.values(raeume)) {
      // (die geplatzte Birne über dem Tisch bleibt dunkel, auch wenn der Strom wieder da ist)
      const v = strom && r.an && !r.kaputt ? r.k : 0;
      r.licht.intensity = r.max * v;
      r.mat.color.setRGB(r.farbe[0] * v + 0.04, r.farbe[1] * v + 0.04, r.farbe[2] * v + 0.04);
    }
  };
  zeigeLicht();
  let blinkT = 0;
  let abModus = 'aus';

  // ── Türen ───────────────────────────────────────────────────────────────
  /** Türblatt an einem Drehpunkt (Angel). richtung = +1: Blatt reicht von der Angel nach +x, −1: nach −x. */
  const tuer = (hx, hz, richtung) => {
    const angel = new THREE.Group();
    angel.position.set(hx, 0, hz);
    gruppe.add(angel);
    teil(kasten(0.9, 2.03, 0.045, 1.1), tuerHolz, richtung * 0.45, 1.015, 0, angel);
    for (const s of [-1, 1]) {
      const griff = teil(new THREE.CylinderGeometry(0.009, 0.009, 0.11, 8), messing, richtung * 0.8, 1.02, s * 0.05, angel);
      griff.rotation.z = Math.PI / 2;
    }
    return angel;
  };
  // Wohnungstür: Angel im Westen, schwingt in den Flur (nach +z)
  const vorn = tuer(5.35, 0, 1);
  teil(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 10), messing, 0.45, 1.5, 0, vorn).rotation.x = Math.PI / 2;
  // Schlafzimmertür: Angel im Osten, schwingt ins Schlafzimmer (nach +z)
  const hinten = tuer(6.25, 6.4, -1);
  // Badtür: Angel am südlichen Rand der Öffnung, schwingt ins Bad
  const badTuer = tuer(5.0, 5.9, 1);
  badTuer.rotation.y = Math.PI / 2 + 1.5;

  // Die Hand an der Schlafzimmertür: vier Finger, die von hinten um die Türkante greifen. Jeder Finger ist ein
  // durchgehendes Stück entlang einer Kurve (keine aneinandergereihten Kugeln). Sie hängt am Türblatt.
  const hand = new THREE.Group();
  hand.position.set(-0.9, HOME.hand[1], 0);
  hand.visible = false;
  hinten.add(hand);
  /** Die vier Finger einzeln — sie heben sich nacheinander vom Türblatt und legen sich wieder ab */
  const finger = [];
  {
    const haut = keep(new THREE.MeshStandardMaterial({ color: 0x5c5650, roughness: 0.6 }));
    // [Länge auf dem Türblatt, Höhe an der Kante, wie weit die Spitze absinkt]
    const masse = [[0.086, 0.042, 0.008], [0.104, 0.014, 0.003], [0.098, -0.014, -0.004], [0.078, -0.041, -0.011]];
    masse.forEach(([len, y, sinkt], i) => {
      const r = 0.0128 - i * 0.0006;
      const kurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.07, y + 0.006, 0.075),
        new THREE.Vector3(0.0, y + 0.003, 0.05),
        new THREE.Vector3(-0.034, y, 0.0),
        new THREE.Vector3(0.004, y, -0.04),
        new THREE.Vector3(len * 0.45, y + sinkt * 0.3, -0.046), // Knöchel steht etwas ab
        new THREE.Vector3(len * 0.75, y + sinkt * 0.7, -0.036),
        new THREE.Vector3(len, y + sinkt, -0.03),
      ]);
      const f = new THREE.Group();
      const rohr = new THREE.Mesh(keep(new THREE.TubeGeometry(kurve, 28, r, 8, false)), haut);
      rohr.castShadow = true;
      const kuppe = new THREE.Mesh(keep(new THREE.SphereGeometry(r, 8, 6)), haut);
      kuppe.position.set(len, y + sinkt, -0.03);
      f.add(rohr, kuppe);
      hand.add(f);
      finger.push(f);
    });
  }
  let fingerT = 0;

  // ── Ratte ───────────────────────────────────────────────────────────────
  const ratteGeo = (() => {
    const teile = [
      new THREE.SphereGeometry(1, 8, 6).scale(0.11, 0.045, 0.045),
      new THREE.SphereGeometry(1, 6, 5).scale(0.045, 0.035, 0.035).translate(0.12, 0.004, 0),
      new THREE.CylinderGeometry(0.004, 0.009, 0.2, 5).rotateZ(Math.PI / 2).translate(-0.2, -0.01, 0),
    ];
    const g = mergeGeometries(teile.map((p) => p.toNonIndexed()));
    for (const p of teile) p.dispose();
    g.translate(0, 0.045, 0);
    return keep(g);
  })();
  const ratte = new THREE.Mesh(ratteGeo, keep(new THREE.MeshStandardMaterial({ color: 0x6a5d52, roughness: 0.9 })));
  ratte.scale.setScalar(1.9);
  ratte.visible = false;
  ratte.castShadow = true;
  gruppe.add(ratte);

  return {
    gruppe,
    kaesten,
    licht,
    flurLicht,
    treppenLicht,
    ratte,
    hand,
    lampeAblage,
    schluessel,
    get kommodeOben() { return kommodeOben; },
    /** Wo die Dinge auf dem Tisch liegen (für Blick und Reichweite) */
    orte: {
      brief: [1.72, TY, 2.5], prospekt: [2.08, TY, 2.5], foto: [2.4, TY, 2.52], band: [2.42, TY + 0.02, 2.2],
    },
    get konsoleOben() { return konsoleOben; },
    karton,
    /** Paket in die Hände nehmen: hängt vor der Kamera */
    tragen(camera) {
      camera.add(karton);
      karton.position.set(0.02, -0.3, -0.52);
      karton.rotation.set(0.12, 0.25, 0);
    },
    /** Paket ungeöffnet auf den Tisch stellen */
    abstellen() {
      gruppe.add(karton);
      karton.position.set(1.72, TY, 2.1);
      karton.rotation.set(0, 0.25, 0);
    },
    // ── Küche ──
    /** Topf in die Hände nehmen */
    topfNehmen(camera) {
      camera.add(topf);
      topf.position.set(0.02, -0.32, -0.5);
      topf.rotation.set(0.1, 0, 0);
    },
    /** Topf ins Spülbecken (unter den Hahn) oder auf die Herdplatte stellen */
    topfStellen(wo) {
      gruppe.add(topf);
      topf.rotation.set(0, 0, 0);
      if (wo === 'spuele') topf.position.set(K.spuele[0], 0.722, K.spuele[2] + 0.06);
      else topf.position.set(K.herd[0], PY + 0.008, K.herd[2]);
    },
    /** Wasserstand im Topf (0 = leer, 1 = voll) */
    setTopfWasser(k) {
      topfWasser.visible = k > 0.02;
      topfWasser.position.y = 0.012 + k * 0.085;
    },
    setKuechenhahn(an) { kStrahl.visible = an; },
    /** Herdplatte an/aus: der Ring glüht langsam auf (tick), der Knebel dreht sich */
    setHerd(an) {
      herdAn = an;
      knebel[1].rotation.y = an ? 1.9 : 0;
    },
    nudelnRein() {
      nudeln.visible = false;
      topfNudeln.visible = true;
    },
    setDampf(an) { dampfAn = an; },
    // ── Soße, Messer ──
    /** Messer: block | hand | brett | tisch */
    legeMesser,
    /** Zwiebel schneiden: k = wie weit (0…1) */
    setZwiebel(k) {
      zwiebel.visible = k < 1;
      zwiebel.scale.set(1 - k * 0.75, 1, 1);
      zwiebelBrett.count = Math.round(WUERFEL * k);
    },
    setPfanne(an) {
      pfanneAn = an;
      knebel[0].rotation.y = an ? 1.9 : 0;
    },
    zwiebelnInPfanne() {
      zwiebelBrett.count = 0;
      zwiebelPfanne.visible = true;
    },
    /** Tomatenglas: ablage | hand | leer (steht leer wieder an seinem Platz) */
    legeGlas(wo, camera) {
      (wo === 'hand' ? camera : gruppe).add(glas);
      if (wo === 'hand') { glas.position.set(0.1, -0.3, -0.45); return; }
      glas.position.set(...K.glas);
      glasInhalt.visible = wo !== 'leer';
    },
    sosseInPfanne() {
      sossePfanne.visible = true;
      // ein paar Zwiebelstücke schwimmen obenauf
      zwiebelPfanne.position.y = 0.021;
      zwiebelPfanne.count = 18;
      loeffel.visible = true;
    },
    ruehren() { ruehrT = 1.4; },
    /** Soße aus der Pfanne über die Nudeln */
    sosseAufTeller() {
      sosseTeller.visible = true;
      sossePfanne.visible = false;
      zwiebelPfanne.visible = false;
      loeffel.visible = false;
    },
    /** Teller auf den Couchtisch statt auf den Esstisch */
    tellerAufCouchtisch() {
      gruppe.add(teller);
      teller.position.set(CT[0] - 0.1, CT[1], CT[2]);
      teller.rotation.set(0, 0.4, 0);
      gabel.visible = true;
    },
    /** Saftflasche: in der Hand oder auf dem Couchtisch */
    legeSaft(wo, camera) {
      (wo === 'hand' ? camera : gruppe).add(saft);
      if (wo === 'hand') saft.position.set(0.15, -0.26, -0.42);
      else saft.position.set(CT[0] - 0.36, CT[1] + 0.12, CT[2] - 0.08);
    },
    /** Karton im Keller: Klappen 0 = zu, 1 = offen */
    setKiste(k) {
      for (const { kl, k: seite } of klappen) kl.rotation.x = seite * k * 2.3;
    },
    /** Karton liegt umgekippt da, die Sachen sind herausgefallen */
    kisteUmwerfen() {
      kiste.rotation.set(0, 0.12, -Math.PI / 2);
      kiste.position.set(kix + 0.16, KY + 0.235, kiz);
      for (const { kl, k: seite } of klappen) kl.rotation.x = seite * 2.3;
      verstreut.visible = true;
    },
    /** Das Mädchen im Kellergang zeigen oder verbergen */
    setKind(an) { kind.visible = an; },
    /** Fernseher: aus | wetter | vermisst | vermisst5 | show | koch | film | rauschen */
    setTv(modus) {
      tvModus = modus;
      tvMale();
    },
    get tv() { return tvModus; },
    /** Rechte Schranktür im Schlafzimmer: 0 = zu, 1 = offen */
    setSchrank(k) { schrankTuer.rotation.y = k * 1.7; },
    /** Obersten Teller vom Stapel nehmen */
    tellerNehmen(camera) {
      camera.add(teller);
      teller.position.set(0.04, -0.3, -0.5);
      teller.rotation.set(0.25, 0, 0);
    },
    /** Nudeln aus dem Topf auf den Teller */
    tellerFuellen() {
      haufen.visible = true;
      haufen.count = HAUFEN;
      topfNudeln.visible = false;
      topfWasser.visible = false;
    },
    /** Teller auf den Esstisch, Gabel daneben */
    tellerAufTisch() {
      gruppe.add(teller);
      teller.position.set(K.essen[0], TY, K.essen[2]);
      teller.rotation.set(0, 0.4, 0);
      gabel.visible = true;
    },
    /** Wie viel noch auf dem Teller liegt (1 = voll, 0 = leer gegessen) */
    setEssen(k) {
      // (die obersten Nudeln verschwinden zuerst)
      haufen.visible = k > 0.04;
      haufen.count = Math.round(HAUFEN * k);
      if (k < 0.5) sosseTeller.visible = false;
    },
    /** Kühlschrank auf (true) oder zu */
    setKuehl(auf) { kuehlZiel = auf ? 1 : 0; },
    get kuehlAuf() { return kuehlZiel > 0; },
    // ── Treppenhaus und Keller ──
    /** Sperre der Wohnungstür: aus = man kann hinaus ins Treppenhaus */
    setTuerSperre(an) { tuerSperre.aus = !an; },
    /** Strom in der Wohnung (Sicherung) */
    setStrom(an) {
      strom = an;
      zeigeLicht();
    },
    /** Schalter im Sicherungskasten: oben = drin */
    /** Schalter n (1…12) im Sicherungskasten: oben = drin */
    setSchalter(n, oben) {
      const sch = schalter[n];
      sch.h.position.y = sch.ly + (oben ? 0.025 : -0.025);
      sch.h.material = oben ? sch.hell : hebelMat;
    },
    /** Wo Schalter n in der Welt sitzt (zum Zielen) */
    schalterOrt(n) {
      const sch = schalter[n];
      return [HOME.keller.kasten[0] - sch.lx, HOME.keller.kasten[1] + sch.ly, 6.8 - T / 2 - 0.14];
    },
    /** Lattentür von Lenas Abteil: 0 = zu, 1 = offen */
    setAbteil(k) {
      // nach innen ins Abteil: Im schmalen Gang stünde das Blatt sonst quer im Weg
      abteilTuer.rotation.y = k * 1.7;
      abteilSperre.aus = k > 0.5;
    },
    fluegel,
    /** Paket auf den Tisch stellen und öffnen: der Inhalt liegt daneben */
    auspacken() {
      gruppe.add(karton);
      karton.position.set(1.72, TY, 2.1);
      karton.rotation.set(0, 0.25, 0);
      deckel.visible = false;
      aufkleber.visible = false;
      klappe.visible = true;
      klappe2.visible = true;
      for (const o of inhalt) o.visible = true;
    },
    /** Lämpchen am Anrufbeantworter: 'blink' (neue Nachricht), 'an' (spielt), 'aus' */
    setAb(modus) { abModus = modus; },
    /** Familienfoto: mit oder ohne die Kleinste */
    setFamilie(ohneMarie) { familieMat.map = ohneMarie ? familieOhne : familieBild; },
    /** Der Stuhl am Tisch steht plötzlich anders: vom Tisch abgerückt, Blick zur Nordwand */
    stuhlDrehen() {
      stuhlNord.rotation.y += Math.PI;
      stuhlNord.position.z -= 0.2;
    },
    /** Wasserstand in der Wanne (0 = leer, 1 = bis fast zum Rand) */
    setWasser(k) {
      wasser.visible = k > 0.01;
      wasser.position.y = 0.13 + k * 0.36;
      strahl.scale.y = Math.max(0.05, hy - wasser.position.y);
      strahl.position.set(hx, (hy + wasser.position.y) / 2, hz + 0.045);
    },
    /** Wasserhahn läuft */
    setHahn(an) { strahl.visible = an; },
    /** Lämpchen am Diktiergerät */
    setBand(an) { laempchen.color.set(an ? 0xff3a22 : 0x2a0806); },
    /** Ist das Licht in diesem Raum an (und gibt es Strom)? raum: wohn | flur | bad */
    istAn(raum) { return strom && !!raeume[raum]?.an && !raeume[raum].kaputt; },
    get strom() { return strom; },
    /** Lichtschalter: schaltet um und meldet den neuen Stand. Ohne Strom klickt er nur. */
    schalte(raum, an = !raeume[raum].an) {
      raeume[raum].an = an;
      zeigeLicht();
      return strom && an;
    },
    /** Flackern: Helligkeit eines Raums kurz verändern (1 = normal). */
    flackern(raum, k) {
      raeume[raum].k = k;
      zeigeLicht();
    },
    /** Die Birne platzt: der Strom ist weg, Scherben fallen auf den Tisch. */
    platzen() {
      geplatzt = true;
      strom = false;
      raeume.wohn.kaputt = true;
      zeigeLicht();
      birne.visible = false;
      for (const s of scherben) {
        s.m.visible = true;
        s.m.position.set(lx, ly - 0.04, lz);
      }
    },
    /** Lampe im Treppenhaus (Helligkeit des Lichts; 0 = aus) */
    setTreppe(v) {
      treppenLicht.intensity = v;
      treppeUnten.intensity = v * 1.2;
      kellerLicht.intensity = v;
      const hell = 0.04 + Math.min(1, v / 2.6) * 0.9;
      treppeMat.color.setScalar(hell);
      kellerMat.color.setRGB(hell, hell * 0.9, hell * 0.74);
    },
    /** Wohnungstür: 0 = zu, 1 = offen */
    setVorn(k) { vorn.rotation.y = -k * 1.62; },
    /** Schlafzimmertür: 0 = zu, 1 = einen Spalt offen */
    setHinten(k) { hinten.rotation.y = k * 0.55; },
    /** Schlafzimmertür: spalt = von selbst einen Spalt offen (Hand), auf = von einem selbst geöffnet (je 0…1) */
    setSchlafTuer(spalt, auf) {
      hinten.rotation.y = Math.max(spalt * 0.55, auf * 1.55);
      schlafSperre.aus = auf > 0.6;
    },
    /** Badtür: 0 = zu, 1 = offen */
    setBadTuer(k) {
      badTuer.rotation.y = Math.PI / 2 + k * 1.5;
      badSperre.aus = k > 0.6;
      badBlatt.aus = k < 0.6;
    },
    /** Hand zurückziehen (0 = greift um die Kante, 1 = weg) */
    setHand(k) {
      hand.position.z = k * 0.1;
      hand.position.x = -0.9 + k * 0.05;
      hand.visible = k < 1;
    },
    tick(dt) {
      blinkT += dt;
      abLed.color.set(strom && (abModus === 'an' || (abModus === 'blink' && blinkT % 1.2 < 0.5)) ? 0xff2a18 : 0x220504);
      // Herdplatte: glüht in etwa acht Sekunden auf und kühlt langsamer ab
      herdHitze = Math.min(1, Math.max(0, herdHitze + (herdAn && strom ? dt / 8 : -dt / 14)));
      glut.color.setRGB(0.012 + herdHitze * 0.9, 0.012 + herdHitze * 0.1, 0.014 - herdHitze * 0.01);
      pfanneHitze = Math.min(1, Math.max(0, pfanneHitze + (pfanneAn && strom ? dt / 8 : -dt / 14)));
      glut2.color.setRGB(0.012 + pfanneHitze * 0.9, 0.012 + pfanneHitze * 0.1, 0.014 - pfanneHitze * 0.01);
      // Umrühren: der Löffel zieht einen Kreis durch die Pfanne
      if (ruehrT > 0) {
        ruehrT = Math.max(0, ruehrT - dt);
        loeffel.rotation.y = (1.4 - ruehrT) * 5.5;
      }
      // Regen vor den Fenstern, Flimmern des Fernsehers
      for (const r of regenFlaechen) r.tex.offset.y += dt * r.tempo;
      tvLicht.intensity = tvModus === 'aus' || !strom ? 0 : 1.1 + Math.sin(blinkT * 9) * 0.12 + (Math.random() < 0.06 ? 0.35 : 0);
      // Kühlschrank: Tür schwingt, innen brennt Licht, solange sie offen ist
      if (kuehlK !== kuehlZiel) {
        kuehlK += Math.sign(kuehlZiel - kuehlK) * Math.min(Math.abs(kuehlZiel - kuehlK), dt * 2.2);
        kuehlTuer.rotation.y = -kuehlK * 1.75;
      }
      const innenHell = strom && kuehlK > 0.03 ? 1 : 0.01;
      kuehlInnen.color.setRGB(0.8 * innenHell, 0.78 * innenHell, 0.66 * innenHell);
      // Dampf steigt über dem Topf auf
      for (const d of dampf) {
        d.s.visible = dampfAn;
        if (!dampfAn) continue;
        d.t = (d.t + dt * 0.38) % 1;
        topf.getWorldPosition(d.s.position);
        d.s.position.y += 0.14 + d.t * 0.42;
        d.s.position.x += Math.sin(d.t * 5 + d.s.id) * 0.03;
        d.s.scale.setScalar(0.12 + d.t * 0.22);
        d.s.material.opacity = Math.sin(d.t * Math.PI) * 0.34;
      }
      if (hand.visible) {
        // Trommeln: ein Finger nach dem anderen hebt sich an der Kante ein Stück ab
        fingerT += dt;
        finger.forEach((f, i) => { f.rotation.y = Math.max(0, Math.sin(fingerT * 2.6 - i * 0.7)) ** 3 * 0.22; });
      }
      if (!geplatzt) return;
      for (const s of scherben) {
        if (s.liegt) continue;
        s.vy -= 9.8 * dt;
        s.m.position.x += s.vx * dt;
        s.m.position.y += s.vy * dt;
        s.m.position.z += s.vz * dt;
        s.m.rotation.x += dt * 9;
        s.m.rotation.z += dt * 7;
        // auf dem Tisch oder am Boden liegen bleiben
        const p = s.m.position;
        const aufTisch = p.x > 1.35 && p.x < 2.65 && p.z > 1.9 && p.z < 2.7;
        const grund = aufTisch ? TY + 0.004 : 0.006;
        if (p.y <= grund) {
          p.y = grund;
          s.m.rotation.set(-Math.PI / 2, 0, s.vx * 9);
          s.liegt = true;
        }
      }
    },
  };
}
