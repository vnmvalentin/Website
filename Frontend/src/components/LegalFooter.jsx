// LegalFooter.jsx — schmale Fußzeile mit den Rechtsseiten, unter jedem normalen Seiteninhalt
// (components/Layout.jsx). Impressum, Datenschutz und der Weg zum Kündigen müssen von jeder Seite aus
// mit einem Klick erreichbar sein.
import React from "react";
import { Link } from "react-router-dom";
import { LEGAL_LINKS, LEGAL_LANGS, legalLabel, salesVisible } from "../config/legal";
import { useLanguage } from "../i18n/language.js";

export default function LegalFooter() {
  const { lang } = useLanguage({ supported: LEGAL_LANGS });
  if (!salesVisible()) return null;
  return (
    <footer className="mt-12 pt-5 pb-2 border-t border-white/10 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/55">
      {/* Laden und Unterstützen (pages/Website/Laden.jsx, Unterstuetzen.jsx) — gleich sichtbar wie die Rechtsseiten */}
      <Link to="/laden" className="hover:text-white transition-colors">{lang === "en" ? "Shop" : "Laden"}</Link>
      <Link to="/unterstuetzen" className="hover:text-white transition-colors">{lang === "en" ? "Support" : "Unterstützen"}</Link>
      {LEGAL_LINKS.map((l) => (
        <Link key={l.to} to={l.to} className="hover:text-white transition-colors">{legalLabel(l, lang)}</Link>
      ))}
    </footer>
  );
}
