// config/kronkorken.js — Name und Zahlformat der Währung der Website („Kronkorken“, seit 29.11.2026). An EINER Stelle,
// damit Name und Schreibweise überall gleich sind (Laden, Profil, Kopfzeile, Partykeller). Wie man sie verdient und was
// sie kosten, entscheidet der Server (Backend/konto/kronkorken.js); das Zeichen dazu steht in components/Kronkorken.jsx.

export const KRONKORKEN_NAME = {
  de: "Kronkorken",
  en: "Bottle caps",
};

/** Name der Währung in der Sprache (Einzahl und Mehrzahl sind im Deutschen gleich) */
export function kkName(lang = "de", anzahl = 2) {
  if (lang === "en") return anzahl === 1 ? "bottle cap" : "bottle caps";
  return KRONKORKEN_NAME.de;
}

/** 12345 → „12.345“ (en: „12,345“); keine Kommastellen, ungültig → „0“ */
export function formatKk(n, lang = "de") {
  const z = Math.trunc(Number(n));
  return (Number.isFinite(z) ? z : 0).toLocaleString(lang === "en" ? "en-GB" : "de-DE");
}

/** „1.240 Kronkorken“ / „1,240 bottle caps“ — für Fließtext und Bildschirmleser */
export function kkText(n, lang = "de") {
  return `${formatKk(n, lang)} ${kkName(lang, Math.trunc(Number(n)))}`;
}
