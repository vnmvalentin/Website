// bar.js — Getränke, Sitzplätze, Chips-Bauch und Schlaf im Partykeller: die Zahlen, die Seite und Server teilen.
// Der Server entscheidet (Backend/partykeller/keller.js, gleiche Namen) — die Werte hier gleich halten. Rein, ohne
// React und three.js.
import { TIER_SITZE } from "./aussen.js";
import { DACH_RUNDE, DACH_SITZE } from "./dachSpiele.js";

/** Getränke an der Bar: so viele Schlucke hat ein Glas, so viel hebt ein Schluck den Rausch. */
export const GETRAENKE = {
  bier: { name: "Bier", schlucke: 4, staerke: 0.3, farbe: "#e8a92a", hinweis: "vier Schlucke, gemütlich" },
  cocktail: { name: "Cocktail", schlucke: 3, staerke: 0.45, farbe: "#ff5f8f", hinweis: "drei Schlucke, mit Schirmchen" },
  kurzer: { name: "Kurzer", schlucke: 1, staerke: 1, farbe: "#b8f2c4", hinweis: "einer, auf ex" },
  // Trichter: ein ganzes Bier durch den Schlauch, auf einen Zug (so viel wie anderthalb Gläser)
  trichter: { name: "Trichter", schlucke: 1, staerke: 1.8, farbe: "#e8a92a", hinweis: "ein ganzes Bier auf einen Zug" },
  // Hausdrink (geheim: steht nicht auf der Karte — der Barkeeper gibt ihn für die richtige Bestellfolge heraus)
  haus: { name: "Hausdrink", schlucke: 3, staerke: 0.4, farbe: "#b44dff", hinweis: "nur für Kenner", geheim: true },
  // nur am Bierstand auf der Festwiese (Runde 60, Nutzer: „weitere Trinkmöglichkeiten“; Backend keller.js gleich halten)
  mass: { name: "Maß", schlucke: 6, staerke: 0.3, farbe: "#f0b62e", hinweis: "ein Liter im Krug, sechs Schlucke", nur: "wiese" },
  gluehwein: { name: "Glühwein", schlucke: 3, staerke: 0.35, farbe: "#8a1f2c", hinweis: "drei Schlucke, dampft", nur: "wiese" },
  // nur am Eistresen der Eisbar (Runde 62, Nutzer 2.12.2026: „andere getränke in der eisbar“) — dort gibt es NUR diese
  // vier, die Karte der großen Bar nicht (Backend keller.js gleich halten; warm: siehe EIS_WARM_S)
  eiswodka: { name: "Wodka im Eisglas", schlucke: 1, staerke: 1, farbe: "#e6f6ff", hinweis: "einer, auf ex, aus einem Glas aus Eis", nur: "eis" },
  eisbock: { name: "Eisbock", schlucke: 4, staerke: 0.35, farbe: "#b06a1c", hinweis: "vier Schlucke, dunkel, im gefrosteten Krug", nur: "eis" },
  gletscher: { name: "Gletscher", schlucke: 3, staerke: 0.45, farbe: "#2fb4ff", hinweis: "drei Schlucke, blau, mit Eisbrocken", nur: "eis" },
  jagertee: { name: "Jagertee", schlucke: 3, staerke: 0.35, farbe: "#a8501a", hinweis: "drei Schlucke, heiß — wärmt dich auf", nur: "eis", warm: true },
};

/**
 * Welche Getränke stehen an einem Ort auf der Karte? ort: "wiese" (Bierstand der Festwiese: alles + Maß und Glühwein),
 * "eis" (Eistresen der Eisbar: nur die eigenen vier), sonst die Karte der Bars. → [[art, getraenk], …]
 */
export const karteFuer = (ort = null) => Object.entries(GETRAENKE).filter(([, g]) => !g.geheim && (ort === "eis" ? g.nur === "eis" : !g.nur || g.nur === ort));

/** So lange hält ein heißes Getränk (GETRAENKE.warm) in der Eisbar warm, nachdem man es ausgetrunken hat (Sekunden). */
export const EIS_WARM_S = 90;

/** Ab dieser Stufe schläft ein, wer auf dem Sofa sitzt (und kommt nicht hoch, bis der Rausch darunter fällt). */
export const SCHLAF_AB = 5;

/**
 * Sitzplätze auf den Sofas der drei Sitzecken: je Ecke drei auf dem Sofa an der Wand (Blick in den Saal) und zwei auf
 * dem Sofa über Eck (Blick zum Tisch). ab: wo man nach dem Aufstehen steht; ecke: Nummer der Sitzecke.
 */
export const ECKEN_Z = [-6.6, -0.4, 5.8];
export const SITZE = ECKEN_Z.flatMap((z, ecke) => [
  { x: -19.2, z: z - 1.1, r: Math.PI / 2, ab: { x: -18.0, z: z - 1.1 }, ecke },
  { x: -19.2, z, r: Math.PI / 2, ab: { x: -18.0, z }, ecke },
  { x: -19.2, z: z + 1.1, r: Math.PI / 2, ab: { x: -18.0, z: z + 1.1 }, ecke },
  { x: -17.6, z: z - 2.15, r: 0, ab: { x: -17.9, z: z - 1.05 }, ecke },
  { x: -16.4, z: z - 2.15, r: 0, ab: { x: -15.9, z: z - 1.05 }, ecke },
]).concat(TIER_SITZE.map((s) => ({ ...s, tier: true, hoch: -0.3 }))) // dahinter: die Schwimmtiere im Pool (tiefer: man sitzt im Ring auf dem Wasser)
  // dahinter (Runde 55): auf der Dachterrasse die Kissen der Flaschendreh-Runde (ecke 3) und die Bänke an der Feuerschale
  // (e: 3 = Ebene Dach, hoch: Sitzhöhe über dem Terrassenboden — dachSpiele.js)
  .concat(DACH_SITZE);
export const SITZ_NAH = 4.5;
/** Chips-Schalen auf den Tischen der Sitzecken: wer sitzt oder so nah an einer steht, kann zugreifen. */
export const CHIPS_ORTE = ECKEN_Z.map((z) => ({ x: -16.55, z: z + 0.25 }));
export const CHIPS_NAH = 3.4;

/** Flaschendrehen: je Sitzecke liegt eine Flasche auf dem Tisch; so lange dreht sie (wie FLASCHE_MS im Backend). */
// (y: Höhe der Flasche; die vierte liegt seit Runde 55 auf dem Teppich der Runde auf dem Dach — Höhe in scene/saal.js)
export const FLASCHEN = ECKEN_Z.map((z) => ({ x: -17.2, z: z - 0.3 })).concat([{ x: DACH_RUNDE.x, z: DACH_RUNDE.z, dach: true }]);
export const FLASCHE_MS = 3600;
/**
 * Winkel der Flasche zur Serverzeit t. dreh: { ecke, ab, sitz, runden } vom Server. Sie läuft aus (erst schnell,
 * dann immer langsamer) und bleibt so stehen, dass der Hals auf den Sitzplatz zeigt. → { winkel, fertig }
 */
export function flascheWinkel(dreh, t) {
  const f = FLASCHEN[dreh.ecke];
  const s = SITZE[dreh.sitz];
  const ziel = Math.atan2(s.x - f.x, s.z - f.z);
  const p = Math.max(0, Math.min(1, (t - dreh.ab) / FLASCHE_MS));
  return { winkel: ziel - Math.pow(1 - p, 3) * dreh.runden * Math.PI * 2, fertig: p >= 1 };
}

/** Der freie Sitzplatz, der einer Stelle am nächsten liegt (belegt: Menge besetzter Nummern) — oder -1. */
export function naechsterSitz(x, z, belegt) {
  let best = -1;
  let weit = Infinity;
  SITZE.forEach((s, i) => {
    const d = Math.hypot(s.x - x, s.z - z);
    if (!belegt.has(i) && d < weit) {
      best = i;
      weit = d;
    }
  });
  return best;
}

// Chips: jeder Griff macht dicker, es klingt ab wie der Rausch — beim Tanzen dreimal so schnell
export const BAUCH_MAX = 6;
export const BAUCH_MS = 120 * 1000;
export const BAUCH_TANZ = 3;
/** Bauch zur Serverzeit t (Kommazahl, 0 = normal). b: { stufe, seit, schnell } oder null. */
export const bauchJetzt = (b, t) => (b ? Math.max(0, b.stufe - (Math.max(0, t - b.seit) / BAUCH_MS) * (b.schnell ? BAUCH_TANZ : 1)) : 0);

/** Was einem im Schlaf ins Gesicht gemalt werden kann (Nummer = Motiv; Reihenfolge nie ändern, MOTIVE im Backend). */
export const MOTIVE = ["Schnurrbart", "Brille", "Pimmel auf der Stirn", "Herz auf der Wange", "Schnurrhaare", "Narbe"];
