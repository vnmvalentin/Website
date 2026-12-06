// ui/VipKarte.jsx — der VIP-Pass oben rechts auf dem Startbildschirm des Tablets (Runde 86, Nutzer 4.12.2026: „VIP
// größer und oben rechts showcasen bzw. bewerben“). Bis Runde 85 war VIP eine App unter vielen; jetzt ist es eine große
// Karte mit echten Bildern aus dem Spiel, die alle fünf Sekunden wechseln (Klick aufs Bild: das nächste; die Punkte
// unten rechts wählen eins; solange der Zeiger auf der Karte ist, bleibt das Bild stehen). Die App „VIP“ bleibt im Dock
// und liegt hinter dem Knopf der Karte.
//
//   ohne Pass  oben „VIP-Pass“ und der Preis (nur, wenn verkauft wird: config/legal.js salesVisible), unten in einem
//              Satz, was er sonst noch bringt, und „Ansehen“ (öffnet die App „VIP“)
//   mit Pass   oben Abzeichen und Stufe; „Hingehen“ läuft zum Ort auf dem Bild (wie die Karte, ui/KarteApp.jsx),
//              „Dein Pass“ öffnet die App
//
// Bilder: public/media/partykeller/vip/ (Glas-Tanzfläche und Casino, Runde 86 im Prüfstand aufgenommen) und das Bild
// vom Bullen auf den Plakaten am Spaßraum (public/media/partykeller/spassraum/). Texte nach VIP_INCLUDES
// (utils/billingApi.js) und dem, was dort wirklich steht (../casino.js ORTE).
import React, { useEffect, useState } from "react";
import { ChevronRight, Footprints, Gem } from "lucide-react";
import { VIP_PRICE } from "../../../utils/billingApi";
import { salesVisible } from "../../../config/legal";
import { MARKEN } from "../orte.js";
import { monateText, stufenName } from "../treue.js";
import VipAbzeichen from "./VipAbzeichen.jsx";
import "./vipKarte.css";

/** Die Bilder der Karte. ort: Name des Orts in ../orte.js MARKEN (für „Hingehen“); lage: welcher Teil des Bilds zu sehen ist. */
const VIP_BILDER = [
  { bild: "/media/partykeller/vip/tanzflaeche.webp", titel: "Eigene Glas-Tanzfläche", text: "über der großen Halle", ort: "VIP-Tanzfläche", lage: "50% 55%" },
  { bild: "/media/partykeller/vip/casino.webp", titel: "Casino", text: "Roulette, Blackjack, Glücksrad, Pferderennen", ort: "Casino", lage: "50% 50%" },
  { bild: "/media/partykeller/spassraum/bulle.webp", titel: "Spaßraum im Hof", text: "Bulle, Darts, Kicker, Greifer, Flipper", ort: "Spaßraum", lage: "50% 42%" },
];
const WECHSEL_MS = 5000;

/**
 * @param {{ vip: boolean, admin: boolean, stufe: number, monate: number, onApp: () => void,
 *   onGehe: (ziel: object, name: string) => { ok: boolean, hinweis?: string } }} props
 *   vip: hat den Pass (oder ist der Betreiber); stufe/monate: VIP-Stufe und wie lange schon (ohne Betreiber);
 *   onApp: öffnet die App „VIP“; onGehe: läuft hin (bei ok schließt Keller.jsx das Menü)
 */
export default function VipKarte({ vip, admin = false, stufe = 1, monate = 0, onApp, onGehe }) {
  const [nr, setNr] = useState(0);
  const [ruht, setRuht] = useState(false); // Zeiger oder Fokus auf der Karte: kein Wechsel
  const [fehler, setFehler] = useState("");
  useEffect(() => {
    if (ruht) return undefined;
    const t = setTimeout(() => setNr((n) => (n + 1) % VIP_BILDER.length), WECHSEL_MS);
    return () => clearTimeout(t);
  }, [nr, ruht]);
  useEffect(() => {
    if (!fehler) return undefined;
    const t = setTimeout(() => setFehler(""), 4000);
    return () => clearTimeout(t);
  }, [fehler]);
  const b = VIP_BILDER[nr];
  const preis = !vip && salesVisible() ? `${VIP_PRICE} im Monat` : null;
  const hingehen = () => {
    const ziel = MARKEN.find((m) => m.name === b.ort);
    if (!ziel || !onGehe) return;
    const r = onGehe(ziel, b.ort) || { ok: false };
    if (!r.ok) setFehler(r.hinweis || "Von hier kommst du gerade nicht hin.");
  };

  return (
    <section
      className={`pk-vk${vip ? " hat" : ""}`}
      aria-label="VIP-Pass"
      onPointerEnter={() => setRuht(true)}
      onPointerLeave={() => setRuht(false)}
      onFocus={() => setRuht(true)}
      onBlur={() => setRuht(false)}
    >
      <div className="pk-vk-buehne">
        <button type="button" className="pk-vk-bild" onClick={() => setNr((n) => (n + 1) % VIP_BILDER.length)} aria-label={`Bild ${nr + 1} von ${VIP_BILDER.length}: ${b.titel}. Zum nächsten Bild`}>
          {VIP_BILDER.map((x, i) => (
            <img key={x.bild} src={x.bild} alt="" className={i === nr ? "an" : ""} style={{ objectPosition: x.lage }} draggable={false} decoding="async" />
          ))}
          <span className="pk-vk-text">
            <b>{b.titel}</b>
            <small>{b.text}</small>
          </span>
        </button>
        <span className="pk-vk-kopf">
          {vip && !admin ? (
            <>
              <VipAbzeichen stufe={stufe || 1} gross={15} />
              <span>VIP · {stufenName(stufe || 1)}</span>
            </>
          ) : (
            <>
              <Gem size={14} aria-hidden="true" />
              <span>{admin ? "VIP · alles frei" : "VIP-Pass"}</span>
            </>
          )}
        </span>
        {preis && <span className="pk-vk-preis">{preis}</span>}
        <span className="pk-vk-punkte">
          {VIP_BILDER.map((x, i) => (
            <button key={x.bild} type="button" className={i === nr ? "an" : ""} aria-label={`Bild ${i + 1}: ${x.titel}`} aria-current={i === nr || undefined} onClick={() => setNr(i)}>
              <i />
            </button>
          ))}
        </span>
      </div>
      <div className="pk-vk-fuss">
        {vip ? (
          <>
            {fehler ? <small className="pk-vk-fehler" role="alert">{fehler}</small> : <small>{admin ? "Als Betreiber hast du alles ohne Pass." : `Dabei ${monateText(Math.max(1, monate))}`}</small>}
            <button type="button" className="pk-vk-knopf zweit" onClick={hingehen} title={`Zu: ${b.ort}`}>
              <Footprints size={14} aria-hidden="true" /><span>Hingehen</span>
            </button>
            <button type="button" className="pk-vk-knopf" onClick={onApp}>
              <span>{admin ? "VIP-App" : "Dein Pass"}</span><ChevronRight size={15} aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <small>Dazu „VIP“ an deinem Namen, fünf Stimm-Effekte, 13 VIP-Stücke und vorn in der DJ-Schlange</small>
            <button type="button" className="pk-vk-knopf" onClick={onApp}>
              <span>Ansehen</span><ChevronRight size={15} aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
