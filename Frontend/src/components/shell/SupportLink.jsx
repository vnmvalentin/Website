// SupportLink.jsx — das Herz „Unterstützen“ für die Hüllen der Spiele und Werkzeuge (18.11.2026): derselbe Weg wie der
// Herz-Knopf im Kopf der Website (Layout.jsx → /unterstuetzen), nur als kleines Symbol im Stil der jeweiligen Hülle.
// Erst sichtbar, wenn verkauft werden darf (config/legal.js salesVisible) — vorher gibt es die Seite nicht.
import React from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { salesVisible } from "../../config/legal";

/**
 * @param {object} props
 * @param {string} props.className   Knopf-Klassen der Hülle (wie bei BackToSite)
 * @param {number} [props.iconSize]
 * @param {string} [props.title]     Hinweis beim Überfahren und Name für Vorleser
 */
export default function SupportLink({ className = "", iconSize = 16, title = "Unterstützen" }) {
  if (!salesVisible()) return null;
  return (
    <Link to="/unterstuetzen" className={className} title={title} aria-label={title}>
      <Heart size={iconSize} aria-hidden="true" className="text-rose-400" />
    </Link>
  );
}
