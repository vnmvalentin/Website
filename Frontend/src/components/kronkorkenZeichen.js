// components/kronkorkenZeichen.js — das Zeichen der Website-Währung als reines JavaScript (ohne JSX), damit es auch
// Dateien benutzen können, die die Tests unter Node laden (config/shopNavigation.js). Für Seiten:
// components/Kronkorken.jsx (KronkorkenIcon, KronkorkenBetrag).
//
// Ein Kronkorken von oben: außen der gecrimpte Rand mit 21 Zacken wie bei einem echten Kronkorken, innen die glatte
// Deckfläche mit einem Ring und dem eingeprägten „v“ der Website. Farben nur über Tokens: Fläche in der Schriftfarbe
// (currentColor; Standard text-accent), der Rand etwas dunkler über die Deckkraft, Ring und Prägung in on-accent.
// Außerhalb von .site (Spiel-Hüllen) gelten die Tokens des Spiels; dort Farbe per className und Prägung per
// CSS-Variable `--kk-praegung` setzen.
import { createElement as h } from "react";

const ZACKEN = 21;
const AUSSEN = 11.6; // Spitze eines Zackens (Kontrollpunkt etwas weiter außen, die Rundung bleibt im Bild)
const INNEN = 10.2; // Tal zwischen zwei Zacken
const PRAEGUNG = "var(--kk-praegung, var(--color-on-accent))";

// Der Rand als ein Pfad: je Zacken eine Rundung von Tal zu Tal über die Spitze (quadratische Kurve), einmal berechnet
const RAND = (() => {
  const punkt = (r, w) => `${(12 + r * Math.cos(w)).toFixed(3)} ${(12 + r * Math.sin(w)).toFixed(3)}`;
  const schritt = (2 * Math.PI) / ZACKEN;
  const start = -Math.PI / 2 - schritt / 2;
  let d = `M ${punkt(INNEN, start)}`;
  for (let i = 0; i < ZACKEN; i++) {
    const w = start + i * schritt;
    d += ` Q ${punkt(AUSSEN * 1.04, w + schritt / 2)} ${punkt(INNEN, w + schritt)}`;
  }
  return `${d} Z`;
})();

/**
 * @param {object} props
 * @param {number} [props.size]       Kantenlänge in px (Standard 16)
 * @param {string} [props.className]  Farbe über text-* (Standard text-accent; "" = Farbe des Elternteils)
 * @param {string} [props.title]      nur wenn das Zeichen allein steht und etwas bedeuten soll
 */
export function KronkorkenIcon({ size = 16, className = "text-accent", title } = {}) {
  return h("svg", {
    width: size, height: size, viewBox: "0 0 24 24", className: `shrink-0 ${className}`.trim(), focusable: "false",
    role: title ? "img" : undefined, "aria-hidden": title ? undefined : true, "aria-label": title || undefined,
  },
  // Rand: gecrimpt, etwas dunkler als die Deckfläche
  h("path", { d: RAND, fill: "currentColor", opacity: "0.72" }),
  // Deckfläche
  h("circle", { cx: "12", cy: "12", r: "8.6", fill: "currentColor" }),
  // Ring, an dem die Deckfläche in den Rand übergeht
  h("circle", { cx: "12", cy: "12", r: "7.2", fill: "none", stroke: PRAEGUNG, strokeOpacity: "0.28", strokeWidth: "0.9" }),
  // eingeprägtes „v“
  h("path", { d: "M8.9 9.6 L12 15.1 L15.1 9.6", fill: "none", stroke: PRAEGUNG, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }));
}

/** Für Menüs mit neutralen Symbolen: das Zeichen in der Farbe des Elternteils */
export function KronkorkenIconNeutral({ size = 16 } = {}) {
  return KronkorkenIcon({ size, className: "" });
}
