// config/titelbilder.js — Titelbilder der Spiele und Werkzeuge: Frontend/src/assets/titelbilder/<id>.webp (oder .png/.jpg),
// <id> wie der Eintrag in navigation.js (z. B. „garden“, „twitch-tools“, „cr-minigames“). Ein neues Bild mit passendem
// Namen dort ablegen genügt: Es steht von selbst als erstes Bild auf der Karte (Übersichten, Startseite), die übrigen
// Bilder des Eintrags laufen beim Überfahren als Diashow. Format und Aufträge für die Bild-KI: docs/titelbilder/ANLEITUNG.md
//
// Nur aus Komponenten importieren (import.meta.glob gibt es nur im Vite-Bau, nicht in den node-Tests).
const DATEIEN = import.meta.glob("../assets/titelbilder/*.{webp,png,jpg}", { eager: true, query: "?url", import: "default" });

// Quadratische Bilder (Symbole) ganz zeigen, mit Rand ringsum
const GANZ = new Set(["discord-bot"]);
// Bilder, deren Schriftzug bis an den Rand geht: ganz zeigen, mit schmalen Streifen oben und unten statt beschnitten
const STREIFEN = new Set(["seed-runners"]);

export const TITELBILDER = Object.fromEntries(
  Object.entries(DATEIEN).map(([pfad, url]) => {
    const id = pfad.split("/").pop().replace(/\.\w+$/, "");
    return [id, { src: url, fit: GANZ.has(id) ? "contain" : STREIFEN.has(id) ? "streifen" : "cover" }];
  }),
);

/** Titelbild einer Unterseite ({ src, fit }) oder null */
export const titelbild = (id) => TITELBILDER[id] || null;

/** Bilder einer Karte: zuerst das Titelbild, dann die Vorschaubilder — ohne Vorschau das kleine Symbolbild, ganz gezeigt */
export function kartenBilder(link) {
  const titel = titelbild(link.id);
  const rest = link.previews?.length ? link.previews : link.thumb ? [{ src: link.thumb, fit: "contain" }] : [];
  return titel ? [titel, ...rest] : rest;
}
