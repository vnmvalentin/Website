// inDerHand.js — was man gerade in der Hand hat, für die Leiste unten (ui/Hotbar.jsx), und „Nochmal dasselbe“ an der
// Bar (ui/BarKarte.jsx). Runde 85, Nutzer 4.12.2026: „Name/Farbe des Cocktails, passende Symbole für Zuckerwatte und
// Crêpe“, „Nochmal dasselbe“. Rein, ohne React (die Symbole sind nur Verweise auf lucide).
import { Beer, CakeSlice, GlassWater, Lollipop, Martini, Sandwich, Wine } from "lucide-react";
import { GETRAENKE } from "./bar.js";
import { REZEPTE, rezeptFarbe } from "./schicht.js";
import { SPEISEN } from "./festwiese.js";

/**
 * Farbe fürs Symbol auf der dunklen Leiste: Zu dunkle (Schoko #4a2412, Glühwein #8a1f2c — Prüfstand Runde 85: kaum zu
 * sehen) werden zur Hälfte mit Weiß gemischt, die anderen bleiben, wie sie sind. → "#rrggbb" oder null
 */
export function lesbar(hex) {
  if (typeof hex !== "string" || !/^#[0-9a-f]{6}$/i.test(hex)) return null;
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const lin = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const hell = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  if (hell >= 0.12) return hex.toLowerCase();
  return `#${c.map((v) => Math.round(v + (255 - v) * 0.5).toString(16).padStart(2, "0")).join("")}`;
}

// Gläser je Getränk (ohne Eintrag: Bierglas)
const GLAS_ICON = { cocktail: Martini, haus: Martini, gletscher: Martini, kurzer: GlassWater, eiswodka: GlassWater, gluehwein: Wine, jagertee: Wine };
const SPEISE_ICON = { zuckerwatte: Lollipop, crepe: CakeSlice };

/** Was im Glas ist: { name, farbe, Icon } — Cocktail nach Rezept, sonst aus der Karte; null ohne Glas. */
export function glasAnzeige(glas) {
  if (!glas) return null;
  if (glas.art === "trichter") return { name: "Zu zweit", farbe: null, Icon: Beer };
  const r = glas.sorte && REZEPTE[glas.sorte];
  if (r) return { name: r.name, farbe: lesbar(rezeptFarbe(glas.sorte)), Icon: Martini };
  const g = GETRAENKE[glas.art];
  return { name: g?.name || "Trinken", farbe: lesbar(g?.farbe), Icon: GLAS_ICON[glas.art] || Beer };
}

/** Was man isst: Döner, Zuckerwatte oder Crêpe — { name, farbe, Icon }. speise: { art, sorte } oder null (Döner). */
export function speiseAnzeige(speise) {
  const S = speise && SPEISEN[speise.art];
  if (!S) return { name: "Döner", farbe: null, Icon: Sandwich };
  return { name: S.name, farbe: lesbar(S.sorten[speise.sorte]?.farben?.[0]), Icon: SPEISE_ICON[speise.art] || Sandwich };
}

/**
 * Das zuletzt Bestellte als erster Knopf der Bar-Karte — nur, wenn es diese Bar hat. letztes: { art, sorte? };
 * karte: die Zeilen dieser Bar ([art, getraenk], bar.js karteFuer, schon gefiltert); tresen: es ist die große Bar
 * (nur dort gibt es die Cocktails nach Rezept). → { name, farbe, art, sorte? } oder null
 */
export function nochmalFuer(letztes, karte, tresen) {
  if (!letztes) return null;
  if (letztes.sorte) return tresen && REZEPTE[letztes.sorte] ? { name: REZEPTE[letztes.sorte].name, farbe: rezeptFarbe(letztes.sorte), art: "cocktail", sorte: letztes.sorte } : null;
  const z = karte.find(([art]) => art === letztes.art);
  return z ? { name: z[1].name, farbe: z[1].farbe, art: letztes.art } : null;
}
