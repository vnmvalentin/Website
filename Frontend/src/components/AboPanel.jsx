// AboPanel.jsx — Stand des Premium-Abos mit den Knöpfen zum Abschließen, Verwalten und Kündigen.
// Sitzt im Profil und auf der Seite /abo. Verwalten und Kündigen laufen über das Kundenportal
// von Stripe; abgeschlossen wird über den PremiumDialog.
// Mit plan="vip" (seit 27.11.2026, im Laden) zeigt es dasselbe für den VIP-Pass des Partykellers.
//
// Kommt man von der Bezahlseite zurück (?abo=ok bzw. ?vip=ok), ist das Abo beim Backend oft noch nicht
// angekommen — Stripe meldet es per Webhook. Deshalb wird der Stand dann kurz nachgefragt.
import React, { useEffect, useState } from "react";
import PremiumDialog from "./PremiumDialog";
import Button from "./ui/Button";
import { PREMIUM_INCLUDES, VIP_INCLUDES, VIP_PRICE, getBillingStatus, openPortal, untilText } from "../utils/billingApi";

const STRINGS = {
  de: {
    loading: "Lade…",
    owner: "Du bist der Betreiber — alles ist ohne Abo freigeschaltet.",
    grant: (until) => `Dein Zugang wurde freigeschaltet${until ? ` (bis ${until})` : ""}.`,
    canceled: (until) => `Gekündigt — dein Zugang läuft noch bis ${until}.`,
    active: (until) => `Aktiv. Nächste Abbuchung am ${until}.`,
    none: "Du hast kein laufendes Abo.",
    manage: "Abo verwalten oder kündigen",
    opening: "Öffne…",
    subscribe: "Abo abschließen",
    portalHint: "Kündigen, Zahlungsart ändern und Rechnungen findest du im Kundenportal von Stripe.",
    pending: "Danke! Dein Abo wird gerade freigeschaltet …",
    late: "Die Zahlung ist noch nicht bestätigt. Lade die Seite in einer Minute neu.",
  },
  en: {
    loading: "Loading…",
    owner: "You run this site — everything is unlocked without a subscription.",
    grant: (until) => `Your access has been unlocked${until ? ` (until ${until})` : ""}.`,
    canceled: (until) => `Canceled — your access runs until ${until}.`,
    active: (until) => `Active. Next charge on ${until}.`,
    none: "You have no active subscription.",
    manage: "Manage or cancel subscription",
    opening: "Opening…",
    subscribe: "Subscribe",
    portalHint: "Cancel, change your payment method and find invoices in Stripe's customer portal.",
    pending: "Thanks! Your subscription is being unlocked …",
    late: "The payment has not been confirmed yet. Reload the page in a minute.",
  },
};
// Abweichende Sätze für den VIP-Pass (der Rest gilt für beide)
const VIP_STRINGS = {
  de: {
    owner: "Du bist der Betreiber — im Partykeller hast du alles ohne Pass.",
    grant: (until) => `Dein Pass wurde freigeschaltet${until ? ` (bis ${until})` : ""}.`,
    canceled: (until) => `Gekündigt — dein Pass läuft noch bis ${until}.`,
    none: "Du hast keinen VIP-Pass.",
    manage: "Pass verwalten oder kündigen",
    subscribe: "VIP-Pass holen",
    pending: "Danke! Dein Pass wird gerade freigeschaltet …",
  },
  en: {
    owner: "You run this site — you have everything in the Partykeller without a pass.",
    grant: (until) => `Your pass has been unlocked${until ? ` (until ${until})` : ""}.`,
    canceled: (until) => `Canceled — your pass runs until ${until}.`,
    none: "You have no VIP pass.",
    manage: "Manage or cancel pass",
    subscribe: "Get the VIP pass",
    pending: "Thanks! Your pass is being unlocked …",
  },
};

/**
 * @param {object} props
 * @param {string} props.returnPath  Seite, auf die Stripe zurückschickt (muss das Backend kennen: billingRoutes.js)
 * @param {"de"|"en"} [props.lang]
 * @param {"premium"|"vip"} [props.plan]  welches Abo (Vorgabe: das Premium-Abo)
 */
export default function AboPanel({ returnPath, lang = "de", plan = "premium" }) {
  const vip = plan === "vip";
  const t = { ...(STRINGS[lang] || STRINGS.de), ...(vip ? VIP_STRINGS[lang] || VIP_STRINGS.de : {}) };
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(false);

  useEffect(() => {
    let alive = true;
    let timer = 0;
    const params = new URLSearchParams(window.location.search);
    const merker = vip ? "vip" : "abo";
    const back = params.get(merker);
    if (back) {
      params.delete(merker);
      window.history.replaceState(null, "", window.location.pathname + (params.toString() ? `?${params}` : ""));
    }
    let tries = 0;
    const load = () => {
      getBillingStatus()
        .then((s) => {
          if (!alive) return;
          setStatus(s);
          if (back !== "ok") return;
          if ((vip ? s.vip : s.premium)?.active) {
            setNote("");
          } else if (tries < 10) {
            tries += 1;
            setNote(t.pending);
            timer = setTimeout(load, 2000);
          } else {
            setNote(t.late);
          }
        })
        .catch((e) => { if (alive) setError(e.message); });
    };
    load();
    return () => { alive = false; clearTimeout(timer); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const portal = async () => {
    setBusy(true);
    setError("");
    try {
      await openPortal(returnPath);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  if (!status) return <p className="text-sm text-white/55">{error || t.loading}</p>;

  // Fehlt der Abschnitt (alter Server-Stand), gilt „kein Abo“ statt die ganze Profilseite abstürzen zu lassen
  const p = (vip ? status.vip : status.premium) || {};
  // Verwalten: beim Premium-Abo wie bisher, sobald es ein Kundenkonto gibt; beim Pass nur, wenn er selbst ein bezahltes
  // Abo ist (sonst stünde „Pass verwalten“ bei jemandem, der nur das Premium-Abo hat)
  const verwaltbar = status.hasCustomer && (!vip || p.source === "subscription");
  let line = t.none;
  if (p.source === "owner") line = t.owner;
  else if (p.source === "grant") line = t.grant(untilText(p.until));
  else if (p.active && p.cancelAtPeriodEnd) line = t.canceled(untilText(p.until));
  else if (p.active) line = t.active(untilText(p.until));

  return (
    <>
      <p className="text-sm text-white/85">{line}</p>
      {note && <p className="mt-2 text-xs text-accent-soft">{note}</p>}
      {error && <p className="mt-2 text-xs text-red-300">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {verwaltbar && (
          <Button onClick={portal} loading={busy} loadingText={t.opening}>{t.manage}</Button>
        )}
        {!p.active && (
          <Button variant={verwaltbar ? "secondary" : "primary"} onClick={() => setDialog(true)}>{t.subscribe}</Button>
        )}
      </div>
      {verwaltbar && <p className="mt-3 text-xs text-white/55">{t.portalHint}</p>}
      {vip ? (
        <PremiumDialog open={dialog} onClose={() => setDialog(false)} includes={VIP_INCLUDES} returnPath={returnPath} configured={!!status.vipConfigured} plan="vip" titel="VIP-Pass für den Partykeller" preis={VIP_PRICE} />
      ) : (
        <PremiumDialog open={dialog} onClose={() => setDialog(false)} includes={PREMIUM_INCLUDES} returnPath={returnPath} configured={status.configured !== false} />
      )}
    </>
  );
}
