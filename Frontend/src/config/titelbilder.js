// config/titelbilder.js — Titelbilder der Spiele und Werkzeuge: Frontend/src/assets/titelbilder/<id>.webp (oder .png/.jpg),
// <id> wie der Eintrag in navigation.js (z. B. „garden“, „twitch-tools“, „cr-minigames“). Ein neues Bild mit passendem
// Namen dort ablegen genügt: Es steht von selbst als erstes Bild auf der Karte (Übersichten, Startseite), die übrigen
// Bilder des Eintrags laufen beim Überfahren als Diashow.
//
// Gebaut werden die Bilder mit scripts/titelbilder.cjs (echtes Bild + Name in der Schrift des Spiels, seit 4.12.2026
// statt der Bilder aus der Bild-KI). Dazu gehören <id>.en.webp (Titel auf Englisch, nur wo er anders lautet) und
// banner/<id>.webp (dasselbe Bild ohne Schrift, für den Kopf einer Übersicht). Herkunft: docs/titelbilder/QUELLEN.md.
//
// Nur aus Komponenten importieren (import.meta.glob gibt es nur im Vite-Bau, nicht in den node-Tests).
const DATEIEN = import.meta.glob("../assets/titelbilder/*.{webp,png,jpg}", { eager: true, query: "?url", import: "default" });
const BANNER = import.meta.glob("../assets/titelbilder/banner/*.webp", { eager: true, query: "?url", import: "default" });

const dateiname = (pfad) => pfad.split("/").pop().replace(/\.\w+$/, "");

/** id → { src, fit } je Sprache; „de“ ist die Grundfassung, „en“ nur, wo es eine eigene Datei gibt */
const TITELBILDER = { de: {}, en: {} };
for (const [pfad, url] of Object.entries(DATEIEN)) {
  const name = dateiname(pfad);
  const en = name.endsWith(".en");
  TITELBILDER[en ? "en" : "de"][en ? name.slice(0, -3) : name] = { src: url, fit: "cover" };
}

/** Titelbild einer Unterseite ({ src, fit }) oder null — auf Englisch die englische Fassung, falls es eine gibt */
export const titelbild = (id, lang = "de") => (lang === "en" && TITELBILDER.en[id]) || TITELBILDER.de[id] || null;

/** Bild ohne Schrift für das Banner einer Übersicht (URL) oder null */
export const bannerBild = (id) => BANNER[`../assets/titelbilder/banner/${id}.webp`] || null;

/** Bilder einer Karte: zuerst das Titelbild, dann die Vorschaubilder — ohne Vorschau das kleine Symbolbild, ganz gezeigt */
export function kartenBilder(link, lang = "de") {
  const titel = titelbild(link.id, lang);
  const rest = link.previews?.length ? link.previews : link.thumb ? [{ src: link.thumb, fit: "contain" }] : [];
  return titel ? [titel, ...rest] : rest;
}
