// config/uebersichtLook.js — Aussehen der Übersichten (/fun, /community, /tools) und der Karten auf der Startseite:
// eine feste Farbe je Unterseite, das Bild im Banner je Bereich und die Filter der Spiele-Übersicht.
// Bewusst nicht in navigation.js: dort steht, WAS es gibt; hier, wie es auf den Karten aussieht.
//
import { bannerBild } from "./titelbilder.js";

// Neue Unterseite in navigation.js → hier eine Farbe ergänzen (Kennung = id des Eintrags). Fehlt sie, bleibt die
// Karte dunkel wie bisher. Farben sind hell und satt, weil auf ihnen dunkle Schrift steht.

export const KARTEN_FARBE = {
  // Spiele
  adventures: "#ffb454",
  garden: "#a6e36a",
  spieleabend: "#ffd84d",
  partykeller: "#ff8fc7",
  blobby: "#7fd6ff",
  "blobby-3d": "#8fb8ff",
  "seed-runners": "#7de3c3",
  "sacrifice-and-sigils": "#d9c4a3",
  "flick-soccer": "#b6f09c",
  worldflip: "#c9b3ff",
  "lights-out": "#ff9d8a",
  // Community
  abstimmungen: "#ffc2e0",
  giveaways: "#ffe08a",
  tanzfigur: "#c9b3ff",
  // Für Streamer
  "win-challenge": "#ffb3a1",
  "twitch-tools": "#d3bcff",
  bingo: "#b9f0a8",
  "ytm-bot": "#ff9d8a",
  "discord-bot": "#aab6ff",
  // Clash Royale
  "cr-stats": "#7de3c3",
  "cr-minigames": "#ffd166",
  "win-tracker": "#9ad0ff",
  nuzlocke: "#d9c4a3",
  "cr-viewer-games": "#ffb3a1",
  "cr-daily": "#b9f0a8",
  royallion: "#ffcf4d",
};

/** Farbe der Karte einer Unterseite (id aus navigation.js) — undefined: Karte bleibt dunkel */
export const kartenFarbe = (id) => KARTEN_FARBE[id];

/** Bild hinter dem Banner einer Übersicht (Schlüssel = key der Kategorie): das Bild eines Titelbilds ohne Schrift
 *  (banner/<id>.webp, scripts/titelbilder.cjs) — im Banner steht der Titel als Text. */
export const BANNER_BILD = {
  fun: bannerBild("adventures"),
  "clash-royale": bannerBild("cr-stats"),
  tools: bannerBild("twitch-tools"),
  community: bannerBild("tanzfigur"),
};

/** Filter der Spiele-Übersicht: welche Spiele (id) zu welchem Filter gehören. Ein Spiel darf in beiden stehen. */
export const SPIEL_FILTER = {
  freunde: ["spieleabend", "partykeller", "blobby", "blobby-3d", "seed-runners", "sacrifice-and-sigils", "flick-soccer", "worldflip", "lights-out"],
  allein: ["adventures", "garden", "seed-runners", "sacrifice-and-sigils", "flick-soccer", "worldflip", "lights-out"],
};
