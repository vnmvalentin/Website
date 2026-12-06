// scene/vipPlakat.js — Plakate im Saal, die zeigen, was der VIP-Pass bringt (seit 26.11.2026, Wunsch des Nutzers:
// „Free – VIP Tabellen in cool“). Zwei Motive als Zeichenfunktion für `textur(w, h, fn)`:
//   plakatTabelle  — Vergleich Spalte „Frei“ gegen Spalte „VIP“ (hängt neben dem WC und links beim Hof)
//   plakatListe    — „Werde VIP“ mit der langen Liste (hängt vorn bei den Konzertplakaten)
// Die Zahlen kommen aus denselben Stellen wie im Spiel (kontoStand.js, billingApi.js) — ändert sich dort etwas, stimmen
// die Plakate von selbst. Was hier steht, muss zu VIP_INCLUDES in utils/billingApi.js passen (das ist die verbindliche Liste).
import { FAVORITEN_FREI, FAVORITEN_MAX, ORDNER_FREI, ORDNER_VIP } from "../kontoStand.js";
import { VIP_PRICE } from "../../../utils/billingApi.js";
import { STUFEN } from "../treue.js";
import { vipStueckZahl } from "../teile.js";

const GOLD = "#f2c24a";
const PINK = "#ff3f9e";
const TUERKIS = "#19d3c5";
const SCHRIFT = 'Rubik, "Arial Black", Arial, sans-serif';

/** Dunkler Grund mit schrägen Neonstreifen oben und einem goldenen Rahmen. */
function grund(c, w, h) {
  c.fillStyle = "#0a0a0f";
  c.fillRect(0, 0, w, h);
  // schräge Streifen hinter dem Kopf des Plakats
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h * 0.3);
  c.clip();
  c.translate(w / 2, 0);
  c.rotate(-0.32);
  [PINK, TUERKIS, PINK, TUERKIS, PINK].forEach((f, i) => {
    c.fillStyle = f;
    c.globalAlpha = 0.16;
    c.fillRect(-w, -40 + i * 84, w * 2, 34);
  });
  c.restore();
  c.globalAlpha = 1;
  c.strokeStyle = GOLD;
  c.lineWidth = 6;
  c.strokeRect(14, 14, w - 28, h - 28);
  c.lineWidth = 2;
  c.strokeRect(26, 26, w - 52, h - 52);
}

/** Krone aus fünf Zacken, Mitte unten bei (x, y), Breite b. */
function krone(c, x, y, b) {
  const hoch = b * 0.5;
  c.fillStyle = GOLD;
  c.beginPath();
  c.moveTo(x - b / 2, y);
  c.lineTo(x - b / 2, y - hoch * 0.75);
  c.lineTo(x - b / 4, y - hoch * 0.4);
  c.lineTo(x, y - hoch);
  c.lineTo(x + b / 4, y - hoch * 0.4);
  c.lineTo(x + b / 2, y - hoch * 0.75);
  c.lineTo(x + b / 2, y);
  c.closePath();
  c.fill();
}

/** Fußzeile: Preis und wo man den Pass bekommt. */
function fuss(c, w, h) {
  c.fillStyle = PINK;
  c.fillRect(40, h - 122, w - 80, 76);
  c.fillStyle = "#12060c";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `900 34px ${SCHRIFT}`;
  c.fillText(`${VIP_PRICE} im Monat`, w / 2, h - 96, w - 110);
  c.font = `700 21px ${SCHRIFT}`;
  c.fillText("Menü (Taste M) → VIP", w / 2, h - 64, w - 110);
}

/** Vergleich „Frei“ gegen „VIP“. Gezeichnet für 600 × 840. */
export function plakatTabelle(c, w, h) {
  grund(c, w, h);
  c.textAlign = "center";
  c.textBaseline = "middle";
  krone(c, w / 2, 96, 96);
  c.fillStyle = GOLD;
  c.font = `900 96px ${SCHRIFT}`;
  c.fillText("VIP-PASS", w / 2, 158, w - 90);
  c.fillStyle = "#ffffff";
  c.font = `700 24px ${SCHRIFT}`;
  c.fillText("Was du frei hast — und was mit Pass", w / 2, 222, w - 100);

  const zeilen = [
    ["Tanzen, Bar, Auflegen", "✓", "✓"],
    ["Favoriten", String(FAVORITEN_FREI), String(FAVORITEN_MAX)],
    ["Ordner", String(ORDNER_FREI), String(ORDNER_VIP)],
    ["DJ-Schlange", "hinten", "vorn"],
    ["Lounge, Pool, Automaten", "–", "✓"],
    ["Spaßraum: Bulle, Spiele", "–", "✓"],
    // (Runde 67: Würfel dazu; Achterbahn, Kippboden, Tornado, Flut waren schon VIP)
    ["Würfel, Keller, Achterbahn …", "–", "✓"],
    ["Gewitter, Überladung", "–", "✓"],
    ["Stimm-Effekte", "–", "5"],
    ["VIP-Stücke", "–", String(vipStueckZahl())],
    // (Runde 53: die Effekte gibt es ohne Pass einzeln zu kaufen)
    ["Effekte: Spuren, Aura …", "kaufen", "✓"],
    // (Runde 60: das Abzeichen am Namen steigt mit den Monaten — acht Stufen, treue.js STUFEN)
    ["VIP-Stufen am Namen", "–", String(STUFEN.length)],
  ];
  const X_FREI = w - 196;
  const X_VIP = w - 88;
  const OBEN = 262;
  const ZEILE = 34; // (zwölf Zeilen seit Runde 53 — sonst rutscht die letzte unter den Fuß)
  // die VIP-Spalte ist als Ganzes golden hinterlegt
  c.fillStyle = "rgba(242, 194, 74, 0.16)";
  c.fillRect(X_VIP - 50, OBEN, 100, ZEILE * (zeilen.length + 1) + 8);
  c.strokeStyle = GOLD;
  c.lineWidth = 2;
  c.strokeRect(X_VIP - 50, OBEN, 100, ZEILE * (zeilen.length + 1) + 8);
  c.font = `900 24px ${SCHRIFT}`;
  c.fillStyle = "rgba(255, 255, 255, 0.6)";
  c.fillText("FREI", X_FREI, OBEN + ZEILE / 2 + 4);
  c.fillStyle = GOLD;
  c.fillText("VIP", X_VIP, OBEN + ZEILE / 2 + 4);
  zeilen.forEach(([name, frei, vip], i) => {
    const y = OBEN + ZEILE * (i + 1) + ZEILE / 2 + 4;
    c.fillStyle = "rgba(255, 255, 255, 0.14)";
    c.fillRect(46, y - ZEILE / 2, w - 92, 1);
    c.textAlign = "left";
    c.fillStyle = "#ffffff";
    c.font = `700 23px ${SCHRIFT}`;
    c.fillText(name, 52, y, X_FREI - 110);
    c.textAlign = "center";
    c.fillStyle = frei === "–" ? "rgba(255, 255, 255, 0.35)" : "rgba(255, 255, 255, 0.75)";
    c.fillText(frei, X_FREI, y, 96);
    c.fillStyle = GOLD;
    c.font = `900 25px ${SCHRIFT}`;
    c.fillText(vip, X_VIP, y, 92);
  });
  fuss(c, w, h);
}

/** „Werde VIP“ mit der langen Liste. Gezeichnet für 600 × 840. */
export function plakatListe(c, w, h) {
  grund(c, w, h);
  c.textAlign = "center";
  c.textBaseline = "middle";
  krone(c, w / 2, 100, 110);
  c.fillStyle = "#ffffff";
  c.font = `900 50px ${SCHRIFT}`;
  c.fillText("WERDE", w / 2, 140, w - 90);
  c.fillStyle = GOLD;
  c.font = `900 150px ${SCHRIFT}`;
  c.fillText("VIP", w / 2, 236, w - 90);

  const punkte = [
    `VIP am Namen, ${STUFEN.length} Stufen nach Monaten`,
    "Lounge, Whirlpool, Automaten",
    "Spaßraum: Bulle, Darts, Flipper",
    "Vorn in die DJ-Schlange",
    "Als DJ: Würfel, Keller, Achterbahn …",
    "Lichtgewitter und Überladung",
    "Krone, Goldkette, Spaßteile …",
    `${FAVORITEN_MAX} Favoriten, ${ORDNER_VIP} Ordner`,
    "5 Stimm-Effekte im Sprachchat",
    "Lichtspuren, Aura, Glitzer …",
  ];
  const OBEN = 336;
  const ZEILE = 37;
  c.textAlign = "left";
  punkte.forEach((text, i) => {
    const y = OBEN + i * ZEILE;
    // Raute als Aufzählungszeichen
    c.fillStyle = i % 2 ? TUERKIS : PINK;
    c.beginPath();
    c.moveTo(66, y - 9);
    c.lineTo(75, y);
    c.lineTo(66, y + 9);
    c.lineTo(57, y);
    c.closePath();
    c.fill();
    c.fillStyle = "#ffffff";
    c.font = `700 26px ${SCHRIFT}`;
    c.fillText(text, 92, y + 1, w - 140);
  });
  fuss(c, w, h);
}
