// ToolShell.jsx — Rahmen der Streamer-Werkzeuge (Win Challenge, Twitch-Overlays, Stream-Szenen, Bingo, Discord-Bot,
// Streamer-Zentrale).
//
// Seit 20.11.2026 EINE Kopfzeile, dieselbe wie auf der Website (components/SiteKopf.jsx): Logo, die Punkte der Website,
// Sprachwahl, Herz, Glocke, Konto. Die Knöpfe der Werkzeuge (Serverwahl, OBS-Link, Testen …) stehen auf der Seite
// selbst, dort wo sie wirken — nicht in der Kopfzeile. Kein Werkzeugname, kein Werkzeug-Menü: der Name steht auf der
// Seite, zu den anderen Werkzeugen führt „Für Streamer“. Farben und Schrift kommen über die Klasse .site (index.css).
//
// Unterschied zum Website-Layout (components/Layout.jsx): Darunter gehört die ganze Fensterhöhe der Seite (main ist
// flex-1 min-h-0 relative; Seiten nehmen h-full oder <ToolScroll>) — Editoren mit Vorschau brauchen eine feste
// Arbeitsfläche statt einer scrollenden Seite. OBS-Overlays laufen NICHT durch diesen Rahmen.
import React, { useContext } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { TwitchAuthContext } from "../TwitchAuthContext";
import SiteKopf from "../SiteKopf.jsx";
import Schnellsuche from "../Schnellsuche.jsx";
import { toolForPath } from "./tools";
import { SHELL_TEXT } from "./toolShellText";
import { useLanguage } from "../../i18n/language";
import LanguageSwitch from "../../i18n/LanguageSwitch";

const DE_ONLY = ["de"];

/**
 * @param {object} props
 * @param {React.ReactNode} [props.center]  Sprachwahl des Werkzeugs, wenn es sie selbst steuert (WcShell); ohne Angabe
 *                                          steht dort der Umschalter, sofern das Werkzeug laut tools.js (langs) mehrere
 *                                          Sprachen kann
 * @param {boolean} [props.hideLogin]       kein Anmelde-Knopf (Seiten, die über einen geheimen Link laufen)
 * @param {object} [props.outletContext]    wird an die Seiten durchgereicht (useOutletContext)
 * @param {string} [props.lang]             Sprache der Leiste, wenn ein Aufsatz sie selbst bestimmt (WcShell);
 *                                          sonst die gewählte Sprache, sofern das Werkzeug sie kann, und Deutsch
 */
export default function ToolShell({ center, hideLogin = false, outletContext, lang: langProp }) {
  const { user } = useContext(TwitchAuthContext);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const tool = toolForPath(pathname, user);
  // Nur Werkzeuge, die laut tools.js übersetzt sind, folgen der gewählten Sprache — sonst stünde eine englische
  // Leiste über deutschem Inhalt
  const toolLangs = tool?.langs || DE_ONLY;
  const site = useLanguage({ supported: toolLangs });
  const lang = langProp || site.lang;
  const sprachwahl = center !== undefined ? center
    : toolLangs.length > 1 ? <LanguageSwitch lang={lang} langs={toolLangs} onChange={site.setLang} label={SHELL_TEXT.dict(lang).language} />
    : null;

  return (
    <div className="site h-dvh flex flex-col overflow-hidden bg-[var(--site-bg)] text-white font-sans" lang={lang}>
      {/* Die Punkte der Website erst ab 1280 px — darunter führt das Logo zur Website */}
      <SiteKopf lang={lang} sprachwahl={sprachwahl} hideLogin={hideLogin} />

      <main className="flex-1 min-h-0 relative">
        <Outlet context={outletContext} />
      </main>

      {/* Schnellsuche (Strg+K) wie auf der Website; „Feedback“ führt hier auf die Kontaktseite */}
      <Schnellsuche onAktion={(aktion) => { if (aktion === "feedback") navigate("/contact"); }} />
    </div>
  );
}
