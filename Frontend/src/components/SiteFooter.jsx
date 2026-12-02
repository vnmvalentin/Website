// SiteFooter.jsx — Fußzeile unter jedem Seiteninhalt im Website-Layout (components/Layout.jsx): Kontakt, Updates,
// Barrierefreiheit, darunter die Rechtsseiten. Das Text-Verzeichnis aller Bereiche stand hier bis 20.11.2026 und ist auf
// Wunsch entfallen (die Bereiche erreicht man über die Kopfzeile). Breite wie die breiten Seiten (Page width="wide").
// Die Sprachwahl steht hier nur am Handy (unter 640 px) — darüber im Kopf.
import React from "react";
import LegalFooter from "./LegalFooter";
import LanguageSwitch from "../i18n/LanguageSwitch";
import { useLanguage } from "../i18n/language.js";
import { HUELLE_TEXTE } from "./huelleTexte.js";
import { BARRIEREFREI_TEXTE } from "./barrierefreiTexte.js";
import { Link } from "react-router-dom";
import { Accessibility } from "lucide-react";

export default function SiteFooter() {
  const { lang, setLang } = useLanguage({ supported: HUELLE_TEXTE.langs });
  const t = HUELLE_TEXTE.dict(lang);
  const tb = BARRIEREFREI_TEXTE.dict(lang);
  return (
    <div className="w-full max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-16 md:mt-20">
        {/* Kontakt (Discord, Instagram, Feedback) — steht nicht in der Kopfzeile, deshalb hier auf jeder Seite */}
        <Link to="/contact" className="text-xs text-white/55 hover:text-white transition-colors">{t.kontakt}</Link>
        <Link to="/updates" className="text-xs text-white/55 hover:text-white transition-colors">{t.updates}</Link>
        {/* Einstellungen für Barrierefreiheit — von jeder Seite aus erreichbar, auch ohne Rechtsseiten-Leiste */}
        <Link to="/barrierefreiheit" className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-white transition-colors">
          <Accessibility size={14} aria-hidden="true" /> {tb.fussLink}
        </Link>
        {/* Die Sprachwahl steht nur dort, wo der Kopf keinen Platz für sie hat (Handy) — Menü öffnet nach oben */}
        <span className="ml-auto sm:hidden">
          <LanguageSwitch lang={lang} langs={HUELLE_TEXTE.langs} onChange={setLang} label={t.sprache} oben />
        </span>
      </div>
      <LegalFooter />
    </div>
  );
}
