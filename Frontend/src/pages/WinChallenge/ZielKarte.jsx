// ZielKarte.jsx — Abo-Extra „Zielfeier“ (style.finish = "card"): sind alle Challenges erledigt, erscheint unter dem
// Overlay eine Karte „Alle geschafft!“ mit der Zeit und einmal Konfetti. Gezeichnet von OverlayView.jsx, also im
// OBS-Overlay und in der Vorschau des Editors gleich. Ohne Abo liefert der Server das Feld nicht an die OBS-Quelle aus
// (Backend/winchallenge/premiumExtras.js).
//
// Das Overlay hat sonst keine eigenen Texte; die zwei Wörter hier richten sich nach der Sprache des Dokuments.
import React from "react";
import { Trophy } from "lucide-react";
import { msToClock, readableOn } from "./overlayUtils";

const KEYFRAMES = `
@keyframes wcZielRein { from { opacity: 0; transform: translateY(8px) scale(0.96) } to { opacity: 1; transform: none } }
@keyframes wcZielKonfetti { from { transform: translate(0, 0) rotate(0deg); opacity: 1 } to { transform: translate(var(--dx), 130px) rotate(var(--dr)); opacity: 0 } }
`;
const TEXT = {
  de: { titel: "Alle geschafft!", zeit: (z) => `in ${z}` },
  en: { titel: "All done!", zeit: (z) => `in ${z}` },
};

/**
 * @param {object} props
 * @param {object} props.st        aufgelöster Stil (resolveOverlayStyle)
 * @param {number|null} props.zeitMs  Zeit auf dem Timer, null = ohne Zeitzeile (kein Timer oder Countdown)
 * @param {string} [props.lang]    Sprache des Dokuments
 */
export default function ZielKarte({ st, zeitMs, lang }) {
  const t = TEXT[lang === "en" ? "en" : "de"];
  const accent = st.accent || "#9146FF";
  const farben = [accent, "#ffffff", "#f5c542"];
  return (
    <div
      style={{
        position: "relative", marginTop: 8, borderRadius: st.borderRadius, background: accent, color: readableOn(accent),
        padding: "10px 14px", display: "flex", alignItems: "center", gap: 10, fontFamily: st.fontFamily, textShadow: "none",
        boxShadow: "0 6px 18px rgba(0,0,0,.35)", animation: "wcZielRein 420ms ease-out both",
      }}
    >
      <style>{KEYFRAMES}</style>
      <Trophy size={Math.round(st.titleFontSize * 1.3)} aria-hidden="true" style={{ flexShrink: 0 }} />
      <div style={{ minWidth: 0, lineHeight: 1.15 }}>
        <div style={{ fontWeight: 800, fontSize: st.titleFontSize }}>{t.titel}</div>
        {zeitMs != null && (
          <div style={{ fontWeight: 600, fontSize: st.itemFontSize, opacity: 0.9, fontVariantNumeric: "tabular-nums" }}>{t.zeit(msToClock(zeitMs))}</div>
        )}
      </div>
      {/* Konfetti: fällt einmal beim Erscheinen von der Oberkante der Karte */}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {Array.from({ length: 16 }, (_, i) => (
          <span
            key={i}
            style={{
              position: "absolute", left: `${6 + (i * 88) / 15}%`, top: -8, width: 6, height: 6, background: farben[i % 3],
              "--dx": `${((i * 37) % 60) - 30}px`, "--dr": `${(i % 2 ? 1 : -1) * (180 + i * 20)}deg`,
              animation: `wcZielKonfetti ${1100 + (i % 5) * 160}ms ease-in ${i * 35}ms both`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
