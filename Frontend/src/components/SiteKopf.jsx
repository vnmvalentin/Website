// SiteKopf.jsx — die Kopfzeile der Website für Seiten außerhalb des Website-Layouts: den Rahmen der Streamer-Werkzeuge
// (toolShell/ToolShell.jsx) und die Hauptmenüs der Spiele (zuerst Blobby, ui/Shell.jsx). Logo, die Punkte der Website
// (KopfNav), Sprachwahl, Herz, Glocke, Konto — wie im Website-Layout (Layout.jsx), nur ohne Handy-Menü und Live-Hinweis.
// Trägt selbst die Klasse .site, damit Farben und Schrift der Website auch in einer Spiel-Hülle stimmen (index.css).
import React, { useContext } from "react";
import { Link } from "react-router-dom";
import { LogOut, UserRound } from "lucide-react";
import { TwitchAuthContext } from "./TwitchAuthContext";
import { TwitchLoginButton } from "./ui";
import KontoBild from "./KontoBild";
import Glocke from "./Glocke";
import KopfNav from "./KopfNav.jsx";
import SupportLink from "./shell/SupportLink";
import { useKonto, oeffneAnmeldung } from "../utils/konto.js";
import { SHELL_TEXT } from "./toolShell/toolShellText";
import { HUELLE_TEXTE } from "./huelleTexte.js";
import logoHeader from "../assets/logo-header.webp";

// Tailwind braucht die Klassen ausgeschrieben
const NAV_AB = { lg: "hidden lg:flex", xl: "hidden xl:flex" };

/**
 * Kleiner Knopf für die Knöpfe eines Spiels in der Kopfzeile (`extra`): Symbol, Name ab 1280 px.
 * @param {{ icon: React.ComponentType<{size?: number}>, label: string, onClick?: () => void, to?: string, title?: string }} props
 */
export const KOPF_KNOPF_KLASSE = "h-9 inline-flex items-center gap-1.5 px-2.5 rounded-md text-sm font-semibold text-white/70 hover:text-white hover:bg-white/[0.07] transition-colors";

export function KopfKnopf({ icon: Icon, label, onClick, to, title }) {
  const klasse = KOPF_KNOPF_KLASSE;
  const inhalt = (
    <>
      <Icon size={16} aria-hidden="true" />
      <span className="hidden xl:inline">{label}</span>
    </>
  );
  if (to) return <Link to={to} className={klasse} title={title || label} aria-label={label}>{inhalt}</Link>;
  return <button type="button" onClick={onClick} className={klasse} title={title || label} aria-label={label}>{inhalt}</button>;
}

/**
 * @param {object} props
 * @param {string} props.lang                   Sprache der Texte und Punkte
 * @param {React.ReactNode} [props.sprachwahl]  Sprachwahl rechts (i18n/LanguageSwitch.jsx), wenn die Seite übersetzt ist
 * @param {boolean} [props.hideLogin]           kein Anmelde-Knopf (Seiten, die über einen geheimen Link laufen)
 * @param {"twitch"|"konto"} [props.anmeldung]  Twitch-Knopf (Streamer-Werkzeuge) oder die Anmeldung der Website mit jedem Konto
 * @param {"lg"|"xl"} [props.navAb]            ab welcher Breite die Punkte der Website stehen
 * @param {boolean} [props.kompakt]             immer 56 px hoch (Spielmenüs rechnen mit dieser Höhe)
 * @param {React.ReactNode} [props.extra]       Knöpfe des Spiels im Menü (Ton, Regeln …), rechts vor Sprache und Konto
 */
export default function SiteKopf({ lang, sprachwahl = null, hideLogin = false, anmeldung = "twitch", navAb = "xl", kompakt = false, extra = null, className = "" }) {
  const { user, logout } = useContext(TwitchAuthContext);
  const { konto } = useKonto();
  const t = SHELL_TEXT.dict(lang);
  const th = HUELLE_TEXTE.dict(lang);

  const abmelden = (
    <button type="button" onClick={logout} title={t.logout} aria-label={t.logout}
      className="hidden sm:inline-flex w-9 h-9 items-center justify-center rounded-md text-white/40 hover:text-white hover:bg-white/5 transition-colors">
      <LogOut size={16} />
    </button>
  );

  return (
    <header className={`site relative z-40 shrink-0 border-b border-line bg-[var(--site-bg)] font-sans text-white ${className}`}>
      <div className={`flex items-center ${kompakt ? "h-14" : "h-14 lg:h-16"} px-2 sm:px-4 md:px-6 gap-2 sm:gap-3`}>
        <Link to="/" title={t.home} className="flex items-center gap-2.5 shrink-0 sm:pr-2 hover:opacity-80 transition-opacity">
          <img src={logoHeader} alt="" width="32" height="32" className="h-8 w-auto" />
          <span className="max-sm:hidden font-display text-lg sm:text-xl font-extrabold tracking-tight text-white">vnmvalentin</span>
        </Link>

        <KopfNav lang={lang} label={t.home} className={NAV_AB[navAb] || NAV_AB.xl} />

        <div className="flex-1" />

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {extra && <div className="flex items-center gap-0.5 sm:mr-1 sm:pr-1.5 sm:border-r border-line">{extra}</div>}
          {sprachwahl}
          {/* Herz „Unterstützen“ und Glocke wie im Kopf der Website; ab sm, damit die Leiste am Handy nicht überläuft */}
          <SupportLink title={t.support} iconSize={17}
            className="max-sm:hidden w-9 h-9 shrink-0 inline-flex items-center justify-center rounded-md hover:bg-white/5 transition-colors" />
          <span className="hidden sm:block"><Glocke /></span>
          {user ? (
            <>
              <Link to="/profile" title={t.profile} aria-label={t.profile}
                className="h-9 inline-flex items-center gap-2 px-1 sm:pr-2.5 rounded-md hover:bg-white/5 transition-colors">
                {user.profileImageUrl
                  ? <img src={user.profileImageUrl} alt="" className="w-7 h-7 rounded-md object-cover" />
                  : <span className="w-7 h-7 rounded-md bg-white/10" />}
                <span className="hidden 2xl:inline text-sm font-semibold text-white/80 max-w-[9rem] truncate">{user.displayName}</span>
              </Link>
              {abmelden}
            </>
          ) : konto ? (
            // Mit Discord oder als Gast angemeldet (utils/konto.js) — Twitch-Werkzeuge fragen auf ihrer Seite selbst nach Twitch
            <>
              <Link to="/profile" title={t.profile} aria-label={t.profile}
                className="h-9 inline-flex items-center gap-2 px-1 sm:pr-2.5 rounded-md hover:bg-white/5 transition-colors">
                <KontoBild konto={konto} className="w-7 h-7 rounded-md" schrift="text-xs" />
                <span className="hidden 2xl:inline text-sm font-semibold text-white/80 max-w-[9rem] truncate">{konto.name}</span>
              </Link>
              {abmelden}
            </>
          ) : hideLogin ? null : anmeldung === "konto" ? (
            <button type="button" onClick={oeffneAnmeldung}
              className="h-9 inline-flex items-center gap-2 px-2.5 sm:pl-3 sm:pr-4 rounded-md bg-accent hover:bg-accent-hover text-on-accent text-sm font-semibold transition-colors">
              <UserRound size={16} />
              <span className="max-sm:sr-only">{th.anmelden}</span>
            </button>
          ) : (
            <TwitchLoginButton size="sm">
              <span className="hidden sm:inline">{t.login}</span>
              <span className="sm:hidden">{t.loginShort}</span>
            </TwitchLoginButton>
          )}
        </div>
      </div>
    </header>
  );
}
