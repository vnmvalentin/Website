// ui/WcExtras.jsx — Unterreiter „Abo-Extras“ im Design-Bereich des Win-Challenge-Editors: eigene Schrift und Zielfeier.
// Einstellen und in der Vorschau ansehen darf jeder; in den Stream kommen die Extras mit dem Abo (der Server streicht
// sie sonst beim Ausliefern an die OBS-Quelle, Backend/winchallenge/premiumExtras.js). Der Hinweis oben sagt genau das.
import React from "react";
import { Link } from "react-router-dom";
import { OVERLAY_FONTS, ALL_FONTS_HREF, fontFamilyOf, fontIsSingle } from "../../StreamTool/streamToolConfig.js";
import { useFontLink } from "../../../components/shell/useFontLink";
import { salesVisible } from "../../../config/legal";
import { Switch } from "./editorKit";
import { LABEL } from "./editorStyles";

/**
 * @param {object} props
 * @param {object} props.style     doc.style
 * @param {(patch: object) => void} props.setStyle
 * @param {boolean} props.premium  das angemeldete Konto hat das Abo
 */
export default function WcExtras({ t, style, setStyle, premium }) {
  useFontLink(ALL_FONTS_HREF);
  const font = style.font || "inter";
  return (
    <div className="space-y-5">
      <p className={`rounded-sm px-3 py-2.5 text-xs leading-relaxed ${premium ? "bg-emerald-400/10 text-emerald-100" : "bg-amber-400/10 text-amber-100"}`}>
        {premium ? t.extrasActive : t.extrasNote}
        {!premium && salesVisible() && (
          <> <Link to="/laden#abo" className="font-semibold underline underline-offset-2">{t.extrasShop}</Link></>
        )}
      </p>

      <div>
        <h4 className={`${LABEL} mb-2.5`}>{t.extrasFont}</h4>
        <div className="grid grid-cols-2 gap-2">
          {OVERLAY_FONTS.map((f) => {
            const active = font === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStyle({ font: f.id })}
                aria-pressed={active}
                className={`rounded-sm px-3 py-2 text-left text-sm font-semibold ring-1 transition-colors ${active ? "ring-accent bg-accent/10 text-white" : "ring-transparent bg-white/[0.04] text-white/70 hover:bg-white/[0.08]"}`}
                // Schriften mit nur einer Stärke (Lilita One): keine vorgetäuschte Fettschrift, die verschmiert
                style={{ fontFamily: fontFamilyOf(f.id) || undefined, ...(fontIsSingle(f.id) ? { fontSynthesis: "none", fontWeight: 400 } : null) }}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h4 className={`${LABEL} mb-2.5`}>{t.extrasFinish}</h4>
        <Switch label={t.extrasFinishSwitch} hint={t.extrasFinishHint} checked={style.finish === "card"} onChange={(v) => setStyle({ finish: v ? "card" : "off" })} />
      </div>

      {/* Was das Abo außerdem bringt, ohne dass es hier etwas einzustellen gibt */}
      <p className="text-xs leading-relaxed text-white/50">{t.extrasMore}</p>
    </div>
  );
}
