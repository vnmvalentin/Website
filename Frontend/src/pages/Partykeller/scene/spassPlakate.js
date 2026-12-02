// scene/spassPlakate.js — drei Plakate an der Hofmauer links neben der Tür des Spaßraums (Runde 39, Wunsch des
// Nutzers: „schöne Plakate, was es alles im Spielbereich gibt, neben der Tür, damit man die Leute heiß macht“).
//
// Die Bilder sind Aufnahmen der echten Geräte aus dem Spiel (public/media/partykeller/spassraum/*.webp, aufgenommen im
// Prüfstand). Bis sie geladen sind, steht das Plakat ohne Bild da. Gezeichnet für 512 × 714 (Seitenverhältnis 1,62 × 2,26).
import * as THREE from "three";

const SCHRIFT = 'Rubik, "Arial Black", Arial, sans-serif';
const GOLD = "#f2c24a";
const PINK = "#ff3f9e";
const TUERKIS = "#19d3c5";

/** Was auf den Plakaten steht (links neben der Tür das erste). */
export const SPASS_PLAKATE = [
  { titel: "BULLE", zeile: "Er bockt, dreht und kippt —", zeile2: "wie lange hältst du dich?", bilder: ["bulle"], farbe: PINK },
  { titel: "DARTS & KICKER", zeile: "Drei Pfeile, eine Runde.", zeile2: "Kicker zu zweit oder gegen den Automaten.", bilder: ["darts", "kicker"], farbe: TUERKIS },
  { titel: "GREIFER & FLIPPER", zeile: "Kuscheltiere angeln,", zeile2: "Highscore jagen.", bilder: ["greifer", "flipper"], farbe: GOLD },
];
const BILD_PFAD = (name) => `/media/partykeller/spassraum/${name}.webp`;

/** Ein Bild so in ein Rechteck zeichnen, dass es es ganz füllt (Mitte bleibt sichtbar). */
function fuellen(c, img, x, y, w, h) {
  const s = Math.max(w / img.width, h / img.height);
  const bw = w / s;
  const bh = h / s;
  c.drawImage(img, (img.width - bw) / 2, (img.height - bh) / 2, bw, bh, x, y, w, h);
}

function male(c, w, h, p, bilder) {
  c.fillStyle = "#0c0a16";
  c.fillRect(0, 0, w, h);
  // Rahmen in der Farbe des Plakats, innen ein feiner zweiter
  c.strokeStyle = p.farbe;
  c.lineWidth = 8;
  c.strokeRect(10, 10, w - 20, h - 20);
  c.lineWidth = 2;
  c.strokeRect(24, 24, w - 48, h - 48);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#ffffff";
  c.font = `900 ${p.titel.length > 10 ? 50 : 76}px ${SCHRIFT}`;
  c.fillText(p.titel, w / 2, 84, w - 70);
  // Bilder: eines groß oder zwei übereinander
  const oben = 136;
  const unten = h - 210;
  const n = p.bilder.length;
  const luecke = 12;
  const hb = (unten - oben - luecke * (n - 1)) / n;
  p.bilder.forEach((name, i) => {
    const y = oben + i * (hb + luecke);
    const img = bilder[name];
    c.fillStyle = "#1d1830";
    c.fillRect(40, y, w - 80, hb);
    if (img) fuellen(c, img, 40, y, w - 80, hb);
    c.strokeStyle = "rgba(255,255,255,0.25)";
    c.lineWidth = 2;
    c.strokeRect(40, y, w - 80, hb);
  });
  c.fillStyle = "#e9e4d8";
  c.font = `700 25px ${SCHRIFT}`;
  c.fillText(p.zeile, w / 2, h - 168, w - 70);
  c.fillText(p.zeile2, w / 2, h - 136, w - 70);
  // VIP-Band unten
  c.fillStyle = GOLD;
  c.fillRect(40, h - 104, w - 80, 58);
  c.fillStyle = "#1a1426";
  c.font = `900 30px ${SCHRIFT}`;
  c.fillText("NUR MIT VIP-PASS · SPASSRAUM", w / 2, h - 74, w - 100);
}

/** Die Plakate als Materialien (je eine Leinwand); weg: Liste, in die alles zum Aufräumen kommt. → [{ mat }] */
export function baueSpassPlakate(weg) {
  const geladen = {};
  const plakate = SPASS_PLAKATE.map((p) => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 714;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
    weg.push(t, mat);
    const neu = () => {
      male(c.getContext("2d"), 512, 714, p, geladen);
      t.needsUpdate = true;
    };
    neu();
    return { p, neu, mat };
  });
  // Bilder laden; jedes fertige Bild malt die Plakate neu, auf denen es steht
  const namen = [...new Set(SPASS_PLAKATE.flatMap((p) => p.bilder))];
  for (const name of namen) {
    const img = new Image();
    img.onload = () => {
      geladen[name] = img;
      for (const pl of plakate) if (pl.p.bilder.includes(name)) pl.neu();
    };
    img.src = BILD_PFAD(name);
  }
  return plakate;
}
