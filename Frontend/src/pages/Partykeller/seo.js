// seo.js — Angaben für Suchmaschinen und Link-Vorschauen der Adresse /partykeller. Eine Stelle für das Spiel (Keller.jsx)
// und die vorgerenderte Fassung des Startbildschirms (ui/StartVorschau.jsx, Runde 66b) — beide sollen dasselbe sagen.
export const KELLER_SEO = {
  title: "Partykeller",
  description: "Ein Partykeller im Browser: Freunde per Link einladen, als Blob auf die Tanzfläche, am DJ-Pult YouTube-Videos für alle starten und Licht, Nebel und Blitzlicht einstellen. Ohne Anmeldung.",
  path: "/partykeller",
  image: "/media/previews/partykeller.webp",
};

/**
 * Läuft die Seite gerade im Vorrendern (prerender.js setzt window.__vorrendern)? Dann gibt es weder 3D noch einen
 * Server — /partykeller zeigt nur den Startbildschirm. (navigator.webdriver taugt dafür nicht: das setzen auch die
 * Prüfstände, die das echte Spiel brauchen.)
 */
export const imVorrendern = () => typeof window !== "undefined" && window.__vorrendern === true;
