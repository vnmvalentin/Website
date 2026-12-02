// ShellLegalLinks.jsx — Impressum, Datenschutz & Co. als schmale Zeile für Seiten in eigenen Hüllen (Spiele,
// CR-Hub), die keine Website-Fußzeile haben. Erscheint wie LegalFooter erst, wenn die Rechtsseiten
// freigeschaltet sind (config/legal.js). Aussehen über className, damit es in jeden Look passt.
import React from "react";
import { Link } from "react-router-dom";
import { LEGAL_LINKS, LEGAL_LANGS, legalLabel, salesVisible } from "../../config/legal";
import { useLanguage } from "../../i18n/language.js";

export default function ShellLegalLinks({ className = "", linkClassName = "" }) {
  const { lang } = useLanguage({ supported: LEGAL_LANGS });
  if (!salesVisible()) return null;
  return (
    <nav aria-label={lang === "en" ? "Legal" : "Rechtliches"} className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs ${className}`}>
      {LEGAL_LINKS.map((l) => (
        <Link key={l.to} to={l.to} className={linkClassName || "opacity-60 hover:opacity-100 transition-opacity"}>{legalLabel(l, lang)}</Link>
      ))}
    </nav>
  );
}
