// fotowand.js — die Fotowand im Eingang (Runde 69, 3.12.2026, Nutzer wählte aus den Vorschlägen: „Fotowand im Eingang
// mit den Fotobox-Streifen des Abends“): Lage, Plätze und das Bild der Wand. Rein bis auf maleFotowand (braucht ein
// Canvas); die Wand selbst baut scene/saal.js.
//
// Woher die Streifen kommen: Löst jemand in der Fotobox aus, meldet sein Browser das dem Server (pk:foto); alle anderen
// machen in denselben Sekunden dieselben vier Bilder aus der Kamera der Box mit ihrer eigenen Szene
// (scene/saalSzene.js, fremdFoto). Über den Server geht kein Bild — ein geschicktes Bild ließe sich nicht prüfen.
// Darum sieht man die Streifen ab dem Moment, in dem man dazukommt (nicht die von davor).
import { STREIFEN, STREIFEN_H } from "./fotobox.js";

/**
 * Lage an der Eingangswand rechts neben der Tür, zwischen VIP-Plakat (x 4,85…6,35) und Konzertplakat (x 10,25…11,75):
 * x/y = Mitte der Bildfläche, breit × hoch in Metern. (Links neben der Tür hängt die Tafel fürs Verstecken: verstecken.js.)
 */
export const FOTOWAND = { x: 8.3, y: 1.75, breit: 3.1, hoch: 1.4, plaetze: 7 };
/** Bild der Wand in Bildpunkten (gleiches Seitenverhältnis wie die Fläche). */
export const WAND_PX = { b: 2048, h: Math.round((2048 * FOTOWAND.hoch) / FOTOWAND.breit) };
/** So groß hängt ein Streifen im Bild der Wand (px): 218 px = 33 cm breit, 1,02 m hoch. */
export const WAND_STREIFEN = { b: 218, h: Math.round((218 * STREIFEN_H) / STREIFEN.b) };
const OBEN = 64; // Rand über den Streifen (für die Nadeln)
// jeder Platz hängt ein wenig schief — fest je Platz, damit sich beim Nachrücken nichts zufällig verdreht
const DREH = [-0.035, 0.025, -0.015, 0.04, -0.03, 0.02, -0.04];

/** Neuer Streifen vorn (links), die ältesten fallen hinten heraus. */
export function aufhaengen(liste, eintrag, max = FOTOWAND.plaetze) {
  return [eintrag, ...liste].slice(0, max);
}

/** Platz i (ab 0, von links): Mitte (x, y) in px, Größe b × h, dreh im Bogenmaß. */
export function wandPlatz(i) {
  const luecke = (WAND_PX.b - FOTOWAND.plaetze * WAND_STREIFEN.b) / (FOTOWAND.plaetze + 1);
  return {
    x: luecke + WAND_STREIFEN.b / 2 + i * (WAND_STREIFEN.b + luecke),
    y: OBEN + WAND_STREIFEN.h / 2,
    b: WAND_STREIFEN.b,
    h: WAND_STREIFEN.h,
    dreh: DREH[i % DREH.length],
  };
}

/** Name unter dem Streifen: höchstens 20 Zeichen. */
export const wandName = (name) => {
  const n = String(name || "").trim();
  return n.length > 20 ? `${n.slice(0, 19)}…` : n;
};

/**
 * Das ganze Bild der Wand neu malen: Kork, je Platz der Streifen mit Nadel und „von Name“, leere Plätze gestrichelt.
 * @param {CanvasRenderingContext2D} c
 * @param {{ bild: CanvasImageSource, name: string }[]} liste neuester zuerst
 */
export function maleFotowand(c, liste) {
  const { b: W, h: H } = WAND_PX;
  c.save();
  c.fillStyle = "#9a6a3e";
  c.fillRect(0, 0, W, H);
  // Korkkrümel (fester Zufall: sieht bei allen gleich aus)
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 2600; i += 1) {
    c.fillStyle = r() < 0.5 ? "rgba(70, 42, 20, 0.35)" : "rgba(210, 160, 110, 0.3)";
    c.fillRect(r() * W, r() * H, 2 + r() * 5, 2 + r() * 4);
  }
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (let i = 0; i < FOTOWAND.plaetze; i += 1) {
    const p = wandPlatz(i);
    const e = liste[i];
    if (!e) {
      c.setLineDash([18, 12]);
      c.lineWidth = 4;
      c.strokeStyle = "rgba(45, 25, 10, 0.5)";
      c.strokeRect(p.x - p.b / 2, p.y - p.h / 2, p.b, p.h);
      c.setLineDash([]);
      if (i === liste.length) {
        // der erste freie Platz sagt, wie er voll wird
        c.fillStyle = "#2a1a0e";
        c.font = '800 30px Rubik, "Arial Black", Arial, sans-serif';
        ["Dein", "Streifen", "aus der", "Fotobox"].forEach((t, k) => c.fillText(t, p.x, p.y - 66 + k * 44, p.b - 16));
      }
      continue;
    }
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.dreh);
    c.fillStyle = "rgba(20, 10, 4, 0.45)";
    c.fillRect(-p.b / 2 + 7, -p.h / 2 + 9, p.b, p.h);
    c.drawImage(e.bild, -p.b / 2, -p.h / 2, p.b, p.h);
    // Nadel oben in der Mitte
    c.fillStyle = "#d8283c";
    c.beginPath();
    c.arc(0, -p.h / 2 + 16, 11, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(255, 255, 255, 0.7)";
    c.beginPath();
    c.arc(-3, -p.h / 2 + 12, 4, 0, Math.PI * 2);
    c.fill();
    c.restore();
    const name = wandName(e.name);
    if (name) {
      c.fillStyle = "#1c1008";
      c.font = '800 28px Rubik, "Arial Black", Arial, sans-serif';
      c.fillText(name, p.x, p.y + p.h / 2 + 42, p.b + 50);
    }
  }
  c.restore();
}
