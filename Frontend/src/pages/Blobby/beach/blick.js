// beach/blick.js — der Blick in Blobby 3D (immer von hinter dem eigenen Blob). Eigene kleine Datei, damit BeachGame.jsx
// die Werte kennt, ohne renderBeach.js (und damit three.js) sofort zu laden.
//
// Die Kamera schaut um THIRD_TILT flacher, als der Schlag fliegt: Von hinten schaut man leicht von oben aufs Feld —
// wäre die Bildmitte das Ziel, schlüge man ständig flach oder nach unten (Nutzer 18.11.2026: Aufschläge ins Netz).
// Das Fadenkreuz steht deshalb über der Bildmitte und zeigt weiter genau die Schlagrichtung.
export const FOV_THIRD = 72;
// Abstand der Kamera zum eigenen Blob: mit dem Mausrad einstellbar (Faktor auf den Grundabstand), gemerkt im Browser
export const ZOOM_MIN = 0.6;
export const ZOOM_MAX = 1.8;
export const ZOOM_STEP = 0.1;
const ZOOM_KEY = "blobby3d_zoom";
export function readZoom() {
  try {
    const v = Number(localStorage.getItem(ZOOM_KEY));
    return v >= ZOOM_MIN && v <= ZOOM_MAX ? v : 1;
  } catch {
    return 1;
  }
}
/** Einen Schritt näher (richtung < 0) oder weiter weg; gibt den neuen Faktor zurück und merkt ihn */
export function stepZoom(zoom, richtung) {
  const v = Math.round(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zoom + Math.sign(richtung) * ZOOM_STEP)) * 100) / 100;
  try { localStorage.setItem(ZOOM_KEY, String(v)); } catch { /* privates Fenster */ }
  return v;
}
export const THIRD_TILT = 0.24;
/** Fadenkreuz: so viel Prozent der Bildhöhe über der Mitte */
export const THIRD_CROSS = (Math.tan(THIRD_TILT) / Math.tan((FOV_THIRD * Math.PI) / 360)) * 50;
