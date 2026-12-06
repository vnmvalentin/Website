// tabletLook.js — der Startbildschirm der beiden Tablets (Runde 65, Nutzer 2.12.2026: „die Hintergründe beim Öffnen
// sollten nicht der [Club-]Hintergrund sein, sondern schlichter dunkler Hintergrund mit z. B. Neonwellen oder Neonkreisen
// in der Ecke … auf jeden Fall unterscheiden bei DJ-Tablet und Menü“). Rein, ohne React und three.js: Dieselben Linien
// zeichnet ui/TabletGeraet.jsx als SVG und scene/… als Bild auf das Tablet in der Hand der Figur.
//
//   Menü  dunkles Blauschwarz, unten links Neonwellen in Pink und Türkis
//   Pult  fast Schwarz, oben rechts Neonkreise wie die Rillen einer Platte, in Orange und Pink
//
// Neon = jede Linie zweimal: breit und blass darunter, schmal und satt darüber (kein Weichzeichner, kein Leuchtschatten).

export const HINTERGRUND = { menue: "#0b0c14", pult: "#0a090d" };

const PINK = "#ff3f9e";
const TUERKIS = "#19d3c5";
const ORANGE = "#ff8a2a";

/**
 * Linien des Hintergrunds für einen Bildschirm b × h (Bildpunkte oder beliebige Einheiten).
 * → { grund, linien: [{ art: "pfad", punkte: [[x, y], …] } | { art: "kreis", cx, cy, r, strich? }, farbe, breite, deckung] }
 *   breite: Stärke der satten Linie; deckung: wie kräftig (0…1). strich: [Strich, Lücke] für gestrichelte Kreise.
 */
export function tabletHintergrund(art, b, h) {
  const m = Math.min(b, h);
  if (art === "pult") {
    // Rillen einer Platte, Mitte knapp außerhalb der oberen rechten Ecke
    const cx = b + m * 0.06;
    const cy = -m * 0.08;
    const ringe = [
      { r: 0.2, farbe: ORANGE, breite: 2.4, deckung: 0.95 },
      { r: 0.27, farbe: ORANGE, breite: 1.2, deckung: 0.55, strich: [m * 0.05, m * 0.025] },
      { r: 0.34, farbe: PINK, breite: 2.2, deckung: 0.9 },
      { r: 0.42, farbe: PINK, breite: 1.1, deckung: 0.45 },
      { r: 0.5, farbe: ORANGE, breite: 1.6, deckung: 0.6, strich: [m * 0.012, m * 0.03] },
      { r: 0.6, farbe: PINK, breite: 1, deckung: 0.28 },
    ];
    return { grund: HINTERGRUND.pult, linien: ringe.map((x) => ({ art: "kreis", cx, cy, r: x.r * m, farbe: x.farbe, breite: x.breite * (m / 600), deckung: x.deckung, strich: x.strich })) };
  }
  // Menü: vier Wellen von links unten nach rechts auslaufend
  const wellen = [
    { y: 0.9, amp: 0.035, lang: 0.42, phase: 0, farbe: PINK, breite: 2.4, deckung: 0.95, bis: 0.62 },
    { y: 0.935, amp: 0.03, lang: 0.36, phase: 1.3, farbe: TUERKIS, breite: 2.2, deckung: 0.9, bis: 0.5 },
    { y: 0.86, amp: 0.025, lang: 0.5, phase: 2.2, farbe: PINK, breite: 1.1, deckung: 0.45, bis: 0.44 },
    { y: 0.97, amp: 0.022, lang: 0.3, phase: 0.6, farbe: TUERKIS, breite: 1.1, deckung: 0.4, bis: 0.36 },
  ];
  return {
    grund: HINTERGRUND.menue,
    linien: wellen.map((w) => {
      const punkte = [];
      const n = 48;
      for (let i = 0; i <= n; i += 1) {
        const t = i / n;
        const x = -b * 0.02 + t * b * (w.bis + 0.02);
        // zum Ende hin flacher und etwas höher: die Welle läuft aus
        const aus = 1 - t * 0.55;
        const y = h * (w.y - t * 0.03) + Math.sin((x / (b * w.lang)) * Math.PI * 2 + w.phase) * h * w.amp * aus;
        punkte.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
      }
      return { art: "pfad", punkte, farbe: w.farbe, breite: w.breite * (m / 600), deckung: w.deckung };
    }),
  };
}

/** Eine Linie als SVG-Pfad (d) — Kreise als zwei Bögen. */
export function svgPfad(l) {
  if (l.art === "kreis") return `M ${l.cx - l.r} ${l.cy} a ${l.r} ${l.r} 0 1 0 ${l.r * 2} 0 a ${l.r} ${l.r} 0 1 0 ${-l.r * 2} 0`;
  return l.punkte.map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ");
}

/**
 * Farben der Menü-Apps in ihrer Reihenfolge (ui/KellerMenue.jsx REITER, ohne Events — gleich halten). Das Tablet in der
 * Hand zeigt sie als Symbole; lesen kann man auf ihm nichts, erkennen soll man den Startbildschirm.
 */
// (Runde 85: Karte nach Leute, Hilfe vor Feedback)
export const MENUE_APP_FARBEN = ["#19d3c5", "#f2efe6", "#e8ff5a", "#ff3f9e", "#2fb873", "#3d8bff", "#ff8a3d", "#e9b93a", "#aab4c8", "#8fd1ff"];

const rund = (c, x, y, b, h, r) => {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + b, y, x + b, y + h, r);
  c.arcTo(x + b, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + b, y, r);
  c.closePath();
};

/**
 * Der Startbildschirm des Menüs in klein (Tablet in der Hand der Figur, Runde 65): Hintergrund mit Neonwellen, oben die
 * Uhr, Balken und Akku, das Widget „Du“ als Kasten und die App-Symbole. uhr: "HH:MM".
 */
export function maleHandTablet(c, b, h, uhr = "") {
  maleHintergrund(c, "menue", b, h);
  const k = b / 512;
  // Statusleiste
  c.fillStyle = "#e9eaf2";
  c.font = `700 ${Math.round(17 * k)}px "DM Sans", Arial, sans-serif`;
  c.textBaseline = "middle";
  c.fillText(uhr, 16 * k, 18 * k);
  for (let i = 0; i < 4; i += 1) c.fillRect(b - 96 * k + i * 7 * k, (24 - 4 - i * 3) * k, 5 * k, (4 + i * 3) * k);
  rund(c, b - 56 * k, 11 * k, 30 * k, 14 * k, 3 * k);
  c.lineWidth = 2 * k;
  c.strokeStyle = "#e9eaf2";
  c.stroke();
  c.fillRect(b - 53 * k, 14 * k, 19 * k, 8 * k);
  c.fillRect(b - 25 * k, 15 * k, 3 * k, 6 * k);
  // Widget „Du“: Kasten mit Farbpunkt und zwei Zeilen
  rund(c, 22 * k, 40 * k, 250 * k, 82 * k, 14 * k);
  c.fillStyle = "rgba(255,255,255,0.07)";
  c.fill();
  c.strokeStyle = "rgba(255,255,255,0.14)";
  c.lineWidth = 1.5 * k;
  c.stroke();
  c.fillStyle = "#ff5f8f";
  c.beginPath();
  c.arc(58 * k, 81 * k, 20 * k, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "rgba(233,234,242,0.85)";
  rund(c, 90 * k, 66 * k, 120 * k, 12 * k, 6 * k);
  c.fill();
  c.fillStyle = "rgba(233,234,242,0.4)";
  rund(c, 90 * k, 88 * k, 150 * k, 10 * k, 5 * k);
  c.fill();
  // App-Symbole in einer Reihe wie auf dem großen Startbildschirm, darunter je ein Strich als Name
  // (seit Runde 85 zehn Apps: die Symbole werden schmaler, statt aneinanderzustoßen)
  const n = MENUE_APP_FARBEN.length;
  const s = Math.min(44 * k, (b - 44 * k - (n - 1) * 8 * k) / n);
  const luecke = (b - 44 * k - n * s) / (n - 1);
  MENUE_APP_FARBEN.forEach((f, i) => {
    const x = 22 * k + i * (s + luecke);
    rund(c, x, 142 * k, s, s, s * 0.24);
    c.fillStyle = f;
    c.fill();
    c.fillStyle = "rgba(233,234,242,0.55)";
    c.fillRect(x + s * 0.18, 142 * k + s + 8 * k, s * 0.64, 4 * k);
  });
  // Home-Leiste
  c.fillStyle = "rgba(233,234,242,0.5)";
  rund(c, b / 2 - 50 * k, h - 12 * k, 100 * k, 5 * k, 2.5 * k);
  c.fill();
}

/** Dieselben Linien auf ein Canvas (2D-Kontext) — fürs Tablet in der Hand. */
export function maleHintergrund(c, art, b, h) {
  const { grund, linien } = tabletHintergrund(art, b, h);
  c.fillStyle = grund;
  c.fillRect(0, 0, b, h);
  c.lineCap = "round";
  c.lineJoin = "round";
  for (const durchgang of [0, 1]) {
    for (const l of linien) {
      c.save();
      c.strokeStyle = l.farbe;
      c.globalAlpha = durchgang ? l.deckung : l.deckung * 0.18;
      c.lineWidth = durchgang ? l.breite : l.breite * 4.5;
      c.setLineDash(l.strich && durchgang ? l.strich : []);
      c.beginPath();
      if (l.art === "kreis") c.arc(l.cx, l.cy, l.r, 0, Math.PI * 2);
      else l.punkte.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
      c.restore();
    }
  }
}
