// KopfNav.jsx — die Punkte der Kopfzeile am großen Bildschirm, gemeinsam für das Website-Layout (Layout.jsx) und die
// Kopfzeile außerhalb davon (SiteKopf.jsx: Streamer-Werkzeuge, Spielmenüs): Spiele, Für Streamer, Community, Clash Royale
// und Shop. Jeder Punkt führt direkt auf seine Übersicht — ohne Aufklappmenü beim Überfahren (Nutzerwunsch 20.11.2026);
// die Unterseiten stehen auf den Übersichten. „Contact“ steht in der Fußzeile und im Handy-Menü.
import React, { useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { navigationFuer } from "../config/navigationEn";
import { shopKategorie } from "../config/shopNavigation.js";
import { salesVisible } from "../config/legal";
import { HUELLE_TEXTE } from "./huelleTexte.js";

const KOPF_PUNKTE = ["fun", "tools", "community", "clash-royale", "shop"];
// Adressen der Streamer-Werkzeuge außerhalb von /tools — dort ist „Für Streamer“ der aktive Punkt
const WERKZEUG_PFAD = /^\/(tools|streamer-zentrale|winchallenge|twitch-tools|bingo|discord-bot|stream-szenen)/i;

/**
 * @param {object} props
 * @param {string} props.lang                       Sprache der Namen ("de" | "en")
 * @param {(kategorie: object) => boolean} [props.hatPunkt]  kleiner Punkt „da wartet etwas“ neben dem Namen
 * @param {boolean} [props.kompakt]                 niedrigere Punkte
 * @param {string} [props.label]                    aria-label der Navigation
 */
export default function KopfNav({ lang, hatPunkt, kompakt = false, label, className = "" }) {
  const t = HUELLE_TEXTE.dict(lang);
  const { pathname } = useLocation();
  const pfad = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const punkte = useMemo(() => {
    const alle = salesVisible() ? [...navigationFuer(lang), shopKategorie(lang)] : navigationFuer(lang);
    return KOPF_PUNKTE.map((key) => alle.find((c) => c.key === key)).filter(Boolean);
  }, [lang]);

  const istAktiv = (cat) =>
    pfad === cat.to ||
    (cat.key === "clash-royale" && pfad.startsWith("/clash")) ||
    (cat.key === "tools" && WERKZEUG_PFAD.test(pfad)) ||
    (cat.key === "shop" && pfad === "/laden") ||
    cat.links.some((l) => l.to && pfad === l.to);

  return (
    <nav aria-label={label} className={`items-center gap-1 ${className}`}>
      {punkte.map((cat) => {
        const aktiv = istAktiv(cat);
        return (
          <Link key={cat.key} to={cat.to} aria-current={aktiv ? "page" : undefined}
            className={`flex items-center gap-1.5 rounded-md font-semibold whitespace-nowrap transition-colors ${
              kompakt ? "h-8 px-2.5 text-sm" : "h-9 px-2.5 xl:px-3.5 text-sm xl:text-[15px]"
            } ${aktiv ? "bg-white text-on-accent" : "text-white/75 hover:text-white hover:bg-white/[0.07]"}`}>
            {t.kopf?.[cat.key] || cat.label}
            {hatPunkt?.(cat) && <span className="h-1.5 w-1.5 rounded-full bg-pink-400" />}
          </Link>
        );
      })}
    </nav>
  );
}
