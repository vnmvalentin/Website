// scene/fassadenPlakate.js — Plakate an der Fassade vor dem Club (Runde 56, Nutzer: „Die Außenwand vom Partykeller beim
// Spawn ist ziemlich nackig, da könnten wir auch Plakate oder Ähnliches abbilden“). Wie an der Hofmauer
// (scene/spassPlakate.js): je Plakat eine Aufnahme aus dem Spiel (public/media/partykeller/plakate/*.webp, aufgenommen
// im Prüfstand), darüber der Name, darunter in zwei Zeilen, was es ist, unten ein Band, wo bzw. wie man hinkommt. Die
// Wörter stammen aus dem Spiel selbst (Aufzugtafel, Pult). Bis ein Bild geladen ist, steht das Plakat ohne Bild da.
// Gezeichnet für 512 × 714.
import * as THREE from "three";

const SCHRIFT = 'Rubik, "Arial Black", Arial, sans-serif';
const GOLD = "#f2c24a";
const PINK = "#ff3f9e";
const TUERKIS = "#19d3c5";

/** Was auf den Plakaten steht. */
export const FASSADEN_PLAKATE = [
  { titel: "KARAOKE", bild: "karaoke", zeile: "Vier Kabinen im Untergeschoss,", zeile2: "in jeder läuft ein eigenes Lied.", band: "MIT DEM AUFZUG · UNTERGESCHOSS", farbe: TUERKIS },
  { titel: "DACHTERRASSE", bild: "dach", zeile: "Flaschendrehen, Feuerschale,", zeile2: "Marshmallows und Raketen.", band: "MIT DEM AUFZUG · GANZ NACH OBEN", farbe: GOLD },
  { titel: "ABFAHRT", bild: "abfahrt", zeile: "Tanzfläche und Pult fahren", zeile2: "hinunter in die Halle.", band: "AM PULT · MIT VIP-PASS", farbe: PINK },
  { titel: "ACHTERBAHN", bild: "achterbahn", zeile: "Als Zug durch die Stadt, unter", zeile2: "Wasser und durch den Looping.", band: "AM PULT · MIT VIP-PASS", farbe: TUERKIS },
  { titel: "FLUT", bild: "flut", zeile: "Der Saal läuft eine Minute", zeile2: "lang voll Wasser.", band: "AM PULT · MIT VIP-PASS", farbe: GOLD },
];
const BILD_PFAD = (name) => `/media/partykeller/plakate/${name}.webp`;

/** Ein Bild so in ein Rechteck zeichnen, dass es es ganz füllt (Mitte bleibt sichtbar). */
function fuellen(c, img, x, y, w, h) {
  const s = Math.max(w / img.width, h / img.height);
  const bw = w / s;
  const bh = h / s;
  c.drawImage(img, (img.width - bw) / 2, (img.height - bh) / 2, bw, bh, x, y, w, h);
}

function male(c, w, h, p, img) {
  c.fillStyle = "#0c0a16";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = p.farbe;
  c.lineWidth = 8;
  c.strokeRect(10, 10, w - 20, h - 20);
  c.lineWidth = 2;
  c.strokeRect(24, 24, w - 48, h - 48);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = p.farbe;
  // (lange Titel kleiner — „DACHTERRASSE“ passte mit 76 px nicht auf das Blatt; maxWidth staucht nur den Rest)
  c.font = `900 ${p.titel.length > 9 ? 56 : 76}px ${SCHRIFT}`;
  c.fillText(p.titel, w / 2, 84, w - 70);
  const oben = 136;
  const hb = h - 210 - oben;
  c.fillStyle = "#1d1830";
  c.fillRect(40, oben, w - 80, hb);
  if (img) fuellen(c, img, 40, oben, w - 80, hb);
  c.strokeStyle = "rgba(255,255,255,0.25)";
  c.lineWidth = 2;
  c.strokeRect(40, oben, w - 80, hb);
  c.fillStyle = "#e9e4d8";
  c.font = `700 25px ${SCHRIFT}`;
  c.fillText(p.zeile, w / 2, h - 168, w - 70);
  c.fillText(p.zeile2, w / 2, h - 136, w - 70);
  c.fillStyle = p.farbe;
  c.fillRect(40, h - 104, w - 80, 58);
  c.fillStyle = "#1a1426";
  c.font = `900 ${p.band.length > 24 ? 25 : 30}px ${SCHRIFT}`;
  c.fillText(p.band, w / 2, h - 74, w - 100);
}

/** Die Plakate als Materialien (je eine Leinwand); weg: Liste, in die alles zum Aufräumen kommt. → [{ p, mat }] */
export function baueFassadenPlakate(weg) {
  return FASSADEN_PLAKATE.map((p) => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 714;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4; // (man sieht die Plakate meist schräg die Wand entlang)
    const mat = new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
    weg.push(t, mat);
    male(c.getContext("2d"), 512, 714, p, null);
    t.needsUpdate = true;
    const img = new Image();
    img.onload = () => {
      male(c.getContext("2d"), 512, 714, p, img);
      t.needsUpdate = true;
    };
    img.src = BILD_PFAD(p.bild);
    return { p, mat };
  });
}
