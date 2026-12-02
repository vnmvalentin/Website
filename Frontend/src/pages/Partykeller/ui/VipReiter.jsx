// ui/VipReiter.jsx — der Reiter „VIP“ im Menü des Partykellers: was der VIP-Pass bringt, ob man ihn hat, und der Weg
// zum Kauf bzw. zur Verwaltung (seit 26.11.2026).
//
// Der Pass ist ein eigenes Abo neben dem Premium-Abo der Streamer-Werkzeuge und hängt am Twitch-Konto. Ob man ihn im
// Saal HAT, sagt der Server des Partykellers (view.vip) — hier wird nur der Stand des Abos gezeigt (Backend/billing).
// Gekauft wird über denselben Dialog wie das Premium-Abo (components/PremiumDialog.jsx): mit Widerrufs-Hinweis und
// dem Knopf, der die Zahlungspflicht nennt.
import React, { useEffect, useState } from "react";
import { Check, Gem } from "lucide-react";
import PremiumDialog from "../../../components/PremiumDialog";
import VipTreue from "./VipTreue.jsx";
import { VIP_INCLUDES, VIP_PRICE, getBillingStatus, openPortal, untilText } from "../../../utils/billingApi";
import { salesVisible } from "../../../config/legal";

/**
 * @param {{ vip: boolean, admin: boolean }} props
 *   vip: der Server des Partykellers führt einen als VIP; admin: man ist der Betreiber der Seite
 */
export default function VipReiter({ vip, admin = false, monate = 0 }) {
  // null = lädt; { fehlt: true } = nicht mit Twitch angemeldet; sonst die Antwort von /api/billing/status
  const [stand, setStand] = useState(null);
  const [dialog, setDialog] = useState(false);
  const [oeffnet, setOeffnet] = useState(false);
  const [fehler, setFehler] = useState("");
  useEffect(() => {
    let da = true;
    getBillingStatus()
      .then((s) => da && setStand(s))
      .catch((e) => da && setStand(e?.status === 401 || e?.status === 403 ? { fehlt: true } : { kaputt: true }));
    return () => {
      da = false;
    };
  }, []);

  const abo = stand?.vip || null;
  const verwalten = async () => {
    setOeffnet(true);
    setFehler("");
    try {
      await openPortal("/partykeller");
    } catch (e) {
      setFehler(e?.message || "Die Verwaltung ließ sich nicht öffnen.");
      setOeffnet(false);
    }
  };
  // Zeile unter der Überschrift: woher der Pass kommt und wie lange er läuft
  const zeile = admin
    ? "Als Betreiber hast du alles ohne Pass."
    : abo?.source === "grant"
      ? `Dein Pass wurde freigeschaltet${abo.until ? ` (bis ${untilText(abo.until)})` : ""}.`
      : abo?.active && abo.cancelAtPeriodEnd
        ? `Gekündigt — dein Pass läuft noch bis ${untilText(abo.until)}.`
        : abo?.active
          ? `Aktiv. Nächste Abbuchung am ${untilText(abo.until)}.`
          : vip
            ? "Dein Pass ist aktiv."
            : `${VIP_PRICE} pro Monat, monatlich kündbar. Hängt an deinem Twitch-Konto.`;
  const hat = vip || admin || !!abo?.active;

  return (
    <>
      <section className={`pk-m-vip${hat ? " an" : ""}`}>
        <div className="pk-m-vip-kopf">
          <span className="pk-m-vip-marke"><Gem size={18} aria-hidden="true" /> VIP-Pass</span>
          <span>
            <b>{hat ? "Du bist VIP" : "Werde VIP im Partykeller"}</b>
            <small>{zeile}</small>
          </span>
        </div>
        <ul className="pk-m-vip-liste">
          {VIP_INCLUDES.map((punkt) => (
            <li key={punkt}><Check size={15} strokeWidth={3} aria-hidden="true" /><span>{punkt}</span></li>
          ))}
        </ul>
        {!hat && stand === null && <p className="pk-t-leer">Lade …</p>}
        {!hat && stand?.fehlt && <p className="pk-t-leer">Der Pass hängt an einem Twitch-Konto: Melde dich oben rechts mit Twitch an (über „Website“ kommst du zur Anmeldung), dann kannst du ihn hier holen.</p>}
        {!hat && stand?.kaputt && <p className="pk-t-leer pk-t-warn">Der Stand deines Passes ließ sich gerade nicht laden.</p>}
        {!hat && stand && !stand.fehlt && !stand.kaputt && (
          salesVisible() ? (
            <button type="button" className="pk-t-btn pk-t-haupt pk-t-gross" onClick={() => setDialog(true)}>
              <Gem size={17} /><span>VIP-Pass holen · {VIP_PRICE} im Monat</span>
            </button>
          ) : (
            <p className="pk-t-leer">Bald verfügbar.</p>
          )
        )}
        {abo?.source === "subscription" && stand?.hasCustomer && (
          <button type="button" className="pk-t-btn" onClick={verwalten} disabled={oeffnet} title="Kündigen, Zahlungsart ändern und Rechnungen: im Kundenportal von Stripe">
            <span>{oeffnet ? "Öffne …" : "Pass verwalten oder kündigen"}</span>
          </button>
        )}
        {fehler && <p className="pk-t-leer pk-t-warn" role="alert">{fehler}</p>}
        {!vip && !admin && abo?.active && <p className="pk-t-leer">Dein Pass ist bezahlt, aber in diesem Saal noch nicht angekommen: Lade die Seite einmal neu.</p>}
      </section>
      {/* Stufen nach Monaten (Runde 60): eigenes Abzeichen, Leiter, Treue-Stücke — monate zählt der Server */}
      <VipTreue monate={vip ? monate : 0} admin={admin} />
      <PremiumDialog open={dialog} onClose={() => setDialog(false)} includes={VIP_INCLUDES} returnPath="/partykeller" configured={!!stand?.vipConfigured} plan="vip" titel="VIP-Pass für den Partykeller" preis={VIP_PRICE} />
    </>
  );
}
