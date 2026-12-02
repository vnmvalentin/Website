// components/Kronkorken.jsx — Zeichen und Betrag der Website-Währung „Kronkorken“ (Name und Zahlformat:
// config/kronkorken.js). Das Zeichen selbst (ein Kronkorken von oben, 21 Zacken, eingeprägtes „v“) steht als reines
// JavaScript in kronkorkenZeichen.js, damit es auch Dateien ohne JSX benutzen können.
//
//   <KronkorkenIcon size={16} />                         Zeichen allein (aria-hidden — die Zahl daneben spricht)
//   <KronkorkenBetrag wert={1240} />                     Zeichen + „1.240“ in tabular-nums, mit Text für Bildschirmleser
//
// Außerhalb von .site (Spiel-Hüllen) gelten die Farb-Tokens des Spiels: Farbe per className (text-…), die Prägung per
// CSS-Variable `--kk-praegung` setzen.
import { useLanguage } from "../i18n/language.js";
import { formatKk, kkText } from "../config/kronkorken.js";
import { KronkorkenIcon } from "./kronkorkenZeichen.js";

export { KronkorkenIcon };

/**
 * Betrag mit Zeichen. Die Zahl steht in tabular-nums; für Bildschirmleser ausgeschrieben („1.240 Kronkorken“).
 * @param {object} props
 * @param {number} props.wert
 * @param {number} [props.size]           Größe des Zeichens in px
 * @param {string} [props.className]      Schrift und Abstand der Zeile
 * @param {string} [props.iconClassName]  Farbe des Zeichens (Standard text-accent)
 */
export function KronkorkenBetrag({ wert, size = 16, className = "", iconClassName = "text-accent" }) {
  const { lang } = useLanguage();
  return (
    <span className={`inline-flex items-center gap-1.5 tabular-nums ${className}`}>
      <KronkorkenIcon size={size} className={iconClassName} />
      <span aria-hidden="true">{formatKk(wert, lang)}</span>
      <span className="sr-only">{kkText(wert, lang)}</span>
    </span>
  );
}
