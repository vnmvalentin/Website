// ui/KaufLeiste.jsx — wie man an ein Stück kommt, das man noch nicht hat (Runde 53): mit Kronkorken sofort, mit Geld
// über den Warenkorb (seit Runde 61 der einzige Weg für Geld: der Knopf mit dem Preis legt es hinein, bezahlt wird im
// Laden der Website, alles zusammen — die Zustimmung zum sofortigen Beginn steht dort in der Kasse), oder mit dem
// VIP-Pass, wenn er es einschließt. Steht unten in der Umkleide und im Ladenhaus vor dem Club.
import React, { useState } from "react";
import { Check, Gem, Shirt, ShoppingCart, X } from "lucide-react";
import { kkText } from "../../../config/kronkorken.js";
import { LADEN_TEXTE } from "../../Website/ladenTexte.js";
import { kaufeStueck } from "../ladenKauf.js";
import { legeInKorb, useWarenkorb } from "../../../utils/warenkorb.js";

const T = LADEN_TEXTE.dict("de");
const euro = (cent) => (cent / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });

/**
 * @param {{ name: string, artikelId: string | null, stand: { art: string, preis?: number, cent?: number, vip?: boolean,
 *   saisonZu?: boolean }, vip: boolean, onGekauft?: () => void, onVip?: () => void, onZu?: () => void,
 *   bild?: boolean, probe?: boolean, onAnprobieren?: () => void }} props
 *   stand: aus umkleide.js stueckStand; onGekauft: nach einem Kauf mit Kronkorken (z. B. gleich anziehen)
 *   bild: groß zeigen, wie das Stück aussieht (Laden — Runde 56); probe: man trägt es gerade zur Probe (Umkleide);
 *   onAnprobieren: in die Umkleide, dort an der eigenen Figur ansehen (Laden)
 */
export default function KaufLeiste({ name, artikelId, stand, vip, onGekauft, onVip, onZu, bild = false, probe = false, onAnprobieren, monate = 0 }) {
  const [laeuft, setLaeuft] = useState(false);
  const [text, setText] = useState("");
  const korb = useWarenkorb();
  const imKorb = Boolean(artikelId) && korb.includes(artikelId);

  const mitKk = async () => {
    if (!artikelId || laeuft) return;
    setLaeuft(true);
    setText("");
    const r = await kaufeStueck(artikelId);
    setLaeuft(false);
    if (r.ok) onGekauft?.();
    else setText(r.fehler);
  };
  // Für Geld: in den Warenkorb (Runde 60/61) — bezahlt wird im Laden der Website, alles in einer Zahlung
  const inDenKorb = () => {
    if (!artikelId) return;
    const r = legeInKorb(artikelId);
    setText(r === "voll" ? T.korb.voll(20) : "");
  };

  return (
    <footer className={`pk-uk-kauf${bild && artikelId ? " mit-bild" : ""}`} role="status">
      {bild && artikelId && <img className="pk-uk-kauf-bild" src={`/media/laden/${artikelId}.webp`} alt={name} />}
      <span className="pk-uk-kauf-was">
        <b>{name}</b>
        <small>
          {stand.art === "vip" && "Gibt es mit dem VIP-Pass."}
          {/* Treue-Stück (Runde 60): nicht zu kaufen — es kommt mit den Monaten (monate: eigene Monate, 0 ohne Pass) */}
          {stand.art === "treue" && (vip && monate > 0
            ? `Treue-Stück: gibt es ab dem ${stand.ab}. Monat mit VIP-Pass — du bist im ${monate}. Kaufen kann man es nicht.`
            : `Treue-Stück: gibt es ab dem ${stand.ab}. Monat mit VIP-Pass. Kaufen kann man es nicht.`)}
          {stand.art === "kaufen" && (stand.saisonZu ? "Gibt es nur zu seiner Jahreszeit." : stand.vip ? "Im VIP-Pass enthalten — oder einzeln kaufen." : "Mit Kronkorken, die du beim Spielen sammelst.")}
        </small>
        {probe && <small className="pk-uk-probe">Du trägst es gerade zur Probe — nur du siehst es.</small>}
      </span>
      {onAnprobieren && (
        <button type="button" className="pk-t-btn pk-t-schmal" onClick={onAnprobieren} title="In der Umkleide an dir ansehen">
          <Shirt size={14} /><span>Anprobieren</span>
        </button>
      )}
      {(stand.art === "vip" || (stand.art === "treue" && !vip)) && (
        <button type="button" className="pk-t-btn pk-t-haupt pk-t-schmal" onClick={() => onVip?.()}>
          <Gem size={14} /><span>VIP-Pass</span>
        </button>
      )}
      {stand.art === "kaufen" && !stand.saisonZu && (
        <>
          <button type="button" className="pk-t-btn pk-t-haupt pk-t-schmal" disabled={laeuft} onClick={mitKk}>
            <span>{kkText(stand.preis)}</span>
          </button>
          {stand.cent > 0 && (
            <button type="button" className="pk-t-btn pk-t-schmal" disabled={laeuft || imKorb} onClick={inDenKorb}
              title={imKorb ? T.korb.imKorb : `${T.korb.inDenKorb} – bezahlt wird im Laden der Website`}
              aria-label={imKorb ? `${name}: ${T.korb.imKorb}` : `${T.korb.inDenKorbAria(name)}, ${euro(stand.cent)}`}>
              {imKorb ? <Check size={14} /> : <ShoppingCart size={14} />}<span>{imKorb ? T.korb.imKorb : euro(stand.cent)}</span>
            </button>
          )}
        </>
      )}
      {stand.art === "kaufen" && stand.vip && !vip && (
        <button type="button" className="pk-t-btn pk-t-schmal pk-uk-vipknopf" onClick={() => onVip?.()}>
          <Gem size={14} /><span>VIP</span>
        </button>
      )}
      <button type="button" className="pk-t-rund pk-t-klein" onClick={() => onZu?.()} aria-label="Schließen">
        <X size={14} />
      </button>
      {/* Liegt das Stück im Warenkorb: sagen, wo bezahlt wird — der Laden öffnet sich in einem neuen Tab gleich mit der
          Kasse, der Saal bleibt offen */}
      {imKorb && stand.art === "kaufen" && (
        <p className="pk-uk-kauf-text">
          <span>Liegt im Warenkorb. Bezahlt wird im Laden der Website – alles zusammen in einer Zahlung. </span>
          <a href="/laden?korb=1" target="_blank" rel="noopener">Warenkorb öffnen</a>
        </p>
      )}
      {text && <p className="pk-uk-kauf-text">{text}</p>}
    </footer>
  );
}
