// billingService.js — alles, was mit Stripe spricht: Bezahlseite öffnen, Kundenportal öffnen,
// Webhook-Ereignisse in den Abo-Stand übersetzen. Der Stripe-Client ist austauschbar
// (createBillingService({ stripe })), damit die Tests ohne Netz und ohne Schlüssel laufen.
//
// Einstellungen in .env:
//   STRIPE_SECRET_KEY       geheimer Schlüssel (sk_test_… zum Ausprobieren, sk_live_… im Betrieb)
//   STRIPE_WEBHOOK_SECRET   Signatur-Geheimnis des Webhooks (whsec_…)
//   STRIPE_PRICE_PREMIUM    Preis-ID des Monats-Abos (price_…) — legt tools/setupStripe.js an
//   STRIPE_PRICE_VIP        Preis-ID des VIP-Passes für den Partykeller (tools/setupStripe.js --vip); fehlt sie,
//                           ist nur der VIP-Pass nicht zu kaufen — das Premium-Abo läuft unabhängig davon
//   FRONTEND_URL            wohin Stripe nach dem Bezahlen zurückschickt
//
// Verkauft wird zum Start nur nach Deutschland und in die EU (Umsatzsteuer). Stripe Checkout
// kann die Rechnungsadresse nicht auf Länder einschränken — deshalb wird sie verlangt und beim
// Abschluss geprüft: liegt sie außerhalb, wird das Abo sofort beendet und die Zahlung erstattet.
const store = require("./billingStore");

const PLAN_PREMIUM = "premium";
const PLAN_VIP = "vip"; // VIP-Pass des Partykellers: eigenes Abo, eigener Preis, eigene Tabelle (plan_subs)

// EU-Mitgliedstaaten (ISO 3166-1 alpha-2)
const EU_COUNTRIES = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU",
  "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
]);

const env = () => ({
  secretKey: process.env.STRIPE_SECRET_KEY || "",
  webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
  pricePremium: process.env.STRIPE_PRICE_PREMIUM || "",
  priceVip: process.env.STRIPE_PRICE_VIP || "",
  frontendUrl: String(process.env.FRONTEND_URL || "").replace(/\/+$/, ""),
});

/** Fehlt etwas in .env? Dann bleibt das Abo abgeschaltet statt halb zu funktionieren. */
function missingConfig() {
  const e = env();
  return [
    !e.secretKey && "STRIPE_SECRET_KEY",
    !e.webhookSecret && "STRIPE_WEBHOOK_SECRET",
    !e.pricePremium && "STRIPE_PRICE_PREMIUM",
    !e.frontendUrl && "FRONTEND_URL",
  ].filter(Boolean);
}

let realStripe = null;
function defaultStripe() {
  if (!realStripe) {
    const Stripe = require("stripe");
    realStripe = new Stripe(env().secretKey);
  }
  return realStripe;
}

/** Ende des bezahlten Zeitraums in ms. Neuere API-Versionen führen es je Abo-Position, ältere am Abo selbst. */
function periodEndMs(sub) {
  const sec = sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end ?? 0;
  return Number(sec) * 1000;
}

// ── Einmalkäufe des Ladens (laden/) ─────────────────────────────────────────────────────────────────────────────
// Bezahlseiten mit metadata.art = "laden" gehören nicht zum Abo: Sie hängen am Konto (nicht an der Twitch-ID) und
// werden hier nur an den Laden weitergereicht — nach derselben EU-Prüfung (außerhalb: Zahlung erstatten).
// Den Laden verbindet index.js (registriereEinmalkauf); ohne ihn bleiben solche Ereignisse liegen.
let einmalkauf = null;
function registriereEinmalkauf(fn) {
  einmalkauf = typeof fn === "function" ? fn : null;
}
// Volle Erstattung (charge.refunded) oder Rückbuchung über die Bank (charge.dispute.created) → ({ paymentIntent, grund }).
// Der Laden findet die Zahlung selbst; Abo-Zahlungen kennt er nicht (Abo beenden bleibt Handarbeit im Dashboard).
let ruecknahme = null;
function registriereRuecknahme(fn) {
  ruecknahme = typeof fn === "function" ? fn : null;
}
const idVon = (x) => (typeof x === "string" ? x : x?.id || null);

function createBillingService({ stripe, now = () => Date.now(), log = console } = {}) {
  const api = () => stripe || defaultStripe();

  /**
   * Bezahlseite für ein Monats-Abo (plan: "premium" oder "vip"). Liefert die Adresse, auf die der Browser wechselt.
   * Zurück kommt man mit ?abo=ok bzw. ?vip=ok.
   */
  async function createCheckout({ twitchId, twitchLogin, returnPath = "/twitch-tools", plan = PLAN_PREMIUM }) {
    const e = env();
    const vip = plan === PLAN_VIP;
    const marke = vip ? "vip" : "abo";
    const id = String(twitchId);
    const existing = store.customerOf(id);
    const back = `${e.frontendUrl}${returnPath.startsWith("/") ? returnPath : "/twitch-tools"}`;
    const session = await api().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: vip ? e.priceVip : e.pricePremium, quantity: 1 }],
      // Über diese Angaben findet der Webhook zurück zur Twitch-ID
      client_reference_id: id,
      metadata: { twitch_id: id, twitch_login: String(twitchLogin || ""), plan: vip ? PLAN_VIP : PLAN_PREMIUM },
      subscription_data: { metadata: { twitch_id: id, plan: vip ? PLAN_VIP : PLAN_PREMIUM } },
      // Stripe Tax rechnet die Umsatzsteuer aus der Rechnungsadresse heraus (Preis ist Endpreis: tax_behavior
      // "inclusive" am Preis, siehe tools/setupStripe.js) und führt sie im Abo weiter. Ein schon bekannter Kunde
      // braucht die neu eingegebene Adresse gespeichert, sonst lehnt Stripe die Steuerberechnung ab.
      automatic_tax: { enabled: true },
      ...(existing ? { customer: existing, customer_update: { address: "auto" } } : {}),
      billing_address_collection: "required",
      locale: "de",
      success_url: `${back}?${marke}=ok`,
      cancel_url: `${back}?${marke}=abbruch`,
    });
    return { url: session.url };
  }

  /** Stripe-Kundenportal: kündigen, Zahlungsart ändern, Rechnungen ansehen. */
  async function createPortal({ twitchId, returnPath = "/twitch-tools" }) {
    const customer = store.customerOf(twitchId);
    if (!customer) return { error: "no_customer" };
    const session = await api().billingPortal.sessions.create({
      customer,
      return_url: `${env().frontendUrl}${returnPath.startsWith("/") ? returnPath : "/twitch-tools"}`,
    });
    return { url: session.url };
  }

  /** Welcher Plan ist das? Steht am Abo (metadata.plan); alles ohne Angabe ist das Premium-Abo. */
  const planOf = (sub) => (sub.metadata?.plan === PLAN_VIP ? PLAN_VIP : PLAN_PREMIUM);

  /** Stand eines Stripe-Abos in die eigene Tabelle schreiben (Premium → subscriptions, VIP → plan_subs). */
  function saveSubscription(twitchId, sub) {
    if (planOf(sub) === PLAN_VIP) {
      store.savePlanSub({
        twitchId,
        plan: PLAN_VIP,
        subscriptionId: sub.id,
        status: sub.status,
        currentPeriodEnd: periodEndMs(sub),
        cancelAtPeriodEnd: !!sub.cancel_at_period_end,
        updatedAt: now(),
      });
      return;
    }
    store.saveSubscription({
      twitchId,
      subscriptionId: sub.id,
      plan: sub.metadata?.plan || PLAN_PREMIUM,
      status: sub.status,
      currentPeriodEnd: periodEndMs(sub),
      cancelAtPeriodEnd: !!sub.cancel_at_period_end,
      updatedAt: now(),
    });
  }

  /** Zu welcher Twitch-ID gehört dieses Abo? Erst die mitgegebene Angabe, sonst über den Kunden. */
  function twitchIdOfSubscription(sub) {
    const customer = typeof sub.customer === "string" ? sub.customer : sub.customer?.id;
    return sub.metadata?.twitch_id || (customer ? store.twitchOfCustomer(customer) : null);
  }

  /** Kauf von außerhalb der EU: Abo sofort beenden und die letzte Zahlung erstatten. */
  async function rejectOutsideEu(session, country) {
    const customer = typeof session.customer === "string" ? session.customer : session.customer?.id;
    const subId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
    log.warn?.(`[billing] Kauf aus ${country || "unbekanntem Land"} abgelehnt (nur DE/EU) — Kunde ${customer}`);
    if (subId) await api().subscriptions.cancel(subId);
    if (customer) {
      const charges = await api().charges.list({ customer, limit: 1 });
      const charge = charges.data?.[0];
      if (charge && charge.paid && !charge.refunded) await api().refunds.create({ charge: charge.id });
    }
  }

  /** Einmalkauf des Ladens: EU prüfen (sonst erstatten), erst bei bezahlt weiterreichen */
  async function onLadenCheckout(session) {
    const country = String(session.customer_details?.address?.country || "").toUpperCase();
    if (!EU_COUNTRIES.has(country)) {
      log.warn?.(`[billing] Ladenkauf aus ${country || "unbekanntem Land"} abgelehnt (nur DE/EU)`);
      const pi = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
      if (pi && session.payment_status === "paid") await api().refunds.create({ payment_intent: pi });
      return;
    }
    // Zahlarten mit Verzögerung (z. B. Überweisung) kommen später als async_payment_succeeded
    if (session.payment_status !== "paid") return;
    if (!einmalkauf) throw new Error("Laden nicht verbunden");
    await einmalkauf(session);
  }

  async function onCheckoutCompleted(session) {
    if (session.metadata?.art === "laden") return onLadenCheckout(session);
    const twitchId = session.client_reference_id || session.metadata?.twitch_id;
    if (!twitchId) return;
    const customer = typeof session.customer === "string" ? session.customer : session.customer?.id;
    if (customer) store.linkCustomer(twitchId, customer, now());

    const country = String(session.customer_details?.address?.country || "").toUpperCase();
    if (!EU_COUNTRIES.has(country)) {
      await rejectOutsideEu(session, country);
      return;
    }
    if (session.mode !== "subscription" || !session.subscription) return;
    const subId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
    const sub = await api().subscriptions.retrieve(subId);
    saveSubscription(twitchId, sub);
  }

  // ── Zahlverlauf der Abos (Admin-Reiter „Käufe“, seit 26.11.2026) ──────────────────────────────────────────────
  /**
   * Eine bezahlte Stripe-Rechnung → Zeile für abo_zahlungen, oder null, wenn sie zu keinem unserer Abos gehört (z. B.
   * eine Rechnung zu einem Ladenkauf) oder nichts gekostet hat. Felder in beiden Formen der Stripe-API: neu
   * parent.subscription_details / lines[].pricing.price_details.price / payments, alt subscription_details /
   * lines[].price / payment_intent bzw. charge.
   */
  function rechnungZuZahlung(inv) {
    if (!inv?.id) return null;
    const details = inv.parent?.subscription_details || inv.subscription_details || null;
    if (!idVon(details?.subscription) && !idVon(inv.subscription)) return null;
    const meta = details?.metadata || {};
    const e = env();
    const preise = (inv.lines?.data || []).map((l) => idVon(l.pricing?.price_details?.price) || idVon(l.price)).filter(Boolean);
    let plan = meta.plan === PLAN_VIP || meta.plan === PLAN_PREMIUM ? meta.plan : null;
    if (!plan && e.priceVip && preise.includes(e.priceVip)) plan = PLAN_VIP;
    if (!plan && e.pricePremium && preise.includes(e.pricePremium)) plan = PLAN_PREMIUM;
    if (!plan) return null;
    const cent = Number(inv.amount_paid) || 0;
    if (cent <= 0) return null;
    const customer = idVon(inv.customer);
    const zahlungen = inv.payments?.data || [];
    const bezahlt = zahlungen.find((p) => p.status === "paid") || zahlungen[0];
    return {
      rechnung: inv.id,
      twitchId: meta.twitch_id || (customer ? store.twitchOfCustomer(customer) : null) || "",
      plan,
      cent,
      waehrung: inv.currency || "eur",
      bezahlt: Number(inv.status_transitions?.paid_at || inv.created || 0) * 1000,
      zahlung: idVon(bezahlt?.payment?.payment_intent) || idVon(bezahlt?.payment?.charge) || idVon(inv.payment_intent) || idVon(inv.charge) || "",
    };
  }

  /** Rechnung merken, wenn sie zu einem Abo gehört. → true, wenn gespeichert */
  function speichereRechnung(inv) {
    const z = rechnungZuZahlung(inv);
    if (!z) return false;
    store.saveAboZahlung(z);
    return true;
  }

  /** Webhook invoice.paid: Die Zahlungen stehen nicht im Ereignis — die Rechnung dafür einmal mit ihnen holen. */
  async function onInvoicePaid(inv) {
    if (!rechnungZuZahlung(inv)) return;
    const voll = inv.payments ? inv : await api().invoices.retrieve(inv.id, { expand: ["payments"] });
    speichereRechnung(voll || inv);
  }

  /** Alle Seiten einer Stripe-Liste (höchstens max Einträge, neueste zuerst). */
  async function alle(liste, params, max) {
    const aus = [];
    let nach = null;
    for (;;) {
      const seite = await liste({ ...params, limit: 100, ...(nach ? { starting_after: nach } : {}) });
      const daten = seite?.data || [];
      aus.push(...daten);
      if (!seite?.has_more || daten.length === 0 || aus.length >= max) return aus;
      nach = daten[daten.length - 1].id;
    }
  }

  /**
   * Abgleich mit Stripe: bezahlte Abo-Rechnungen (auch solche von vor dem Webhook-Ereignis invoice.paid), volle
   * Erstattungen und Rückbuchungen. Für den Admin-Reiter „Käufe“; schreibt nur in abo_zahlungen.
   * @returns {Promise<{ rechnungen: number, abo: number }>}
   */
  async function abgleich() {
    const rechnungen = await alle((p) => api().invoices.list(p), { status: "paid", expand: ["data.payments"] }, 2000);
    let abo = 0;
    for (const inv of rechnungen) if (speichereRechnung(inv)) abo += 1;
    // Erstattungen: erst wenn zusammen der ganze Betrag zurückging (wie beim Laden: Teilerstattung = Kulanz)
    const zurueck = new Map(); // Zahlung → { cent, um }
    for (const r of await alle((p) => api().refunds.list(p), {}, 1000)) {
      if (r.status !== "succeeded") continue;
      for (const ref of new Set([idVon(r.payment_intent), idVon(r.charge)].filter(Boolean))) {
        const z = zurueck.get(ref) || { cent: 0, um: 0 };
        z.cent += Number(r.amount) || 0;
        z.um = Math.max(z.um, (Number(r.created) || 0) * 1000);
        zurueck.set(ref, z);
      }
    }
    for (const [ref, z] of zurueck) {
      const soll = store.aboZahlungCent(ref);
      if (soll !== null && z.cent >= soll) store.aboZahlungZurueck(ref, "erstattet", z.um || now());
    }
    for (const d of await alle((p) => api().disputes.list(p), {}, 500)) {
      for (const ref of [idVon(d.payment_intent), idVon(d.charge)].filter(Boolean)) store.aboZahlungZurueck(ref, "rueckbuchung", (Number(d.created) || 0) * 1000 || now());
    }
    return { rechnungen: rechnungen.length, abo };
  }

  function onSubscriptionChanged(sub) {
    const twitchId = twitchIdOfSubscription(sub);
    if (!twitchId) return;
    // Ein altes, beendetes Abo darf ein inzwischen neu abgeschlossenes nicht überschreiben
    const known = planOf(sub) === PLAN_VIP ? store.planSubOf(twitchId, PLAN_VIP) : store.subscriptionOf(twitchId);
    const ended = sub.status === "canceled" || sub.status === "incomplete_expired";
    if (known && known.stripe_subscription_id !== sub.id && ended) return;
    saveSubscription(twitchId, sub);
  }

  /**
   * Ein geprüftes Stripe-Ereignis verarbeiten. Stripe stellt Ereignisse mehrfach und nicht
   * unbedingt in Reihenfolge zu — doppelte werden übersprungen. Als verarbeitet gilt ein
   * Ereignis erst NACH dem Erfolg: scheitert die Verarbeitung, kommt es bei Stripes nächstem
   * Versuch noch einmal dran.
   * @returns {boolean} true, wenn das Ereignis (neu) verarbeitet wurde
   */
  async function handleEvent(event) {
    if (!event || !event.id || store.eventSeen(event.id)) return false;
    const obj = event.data?.object;
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await onCheckoutCompleted(obj);
        break;
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        onSubscriptionChanged(obj);
        break;
      case "invoice.paid":
        // eine Monatszahlung eines Abos (für den Zahlverlauf; freigeschaltet wird weiter über das Abo selbst)
        await onInvoicePaid(obj);
        break;
      case "charge.refunded":
        // Nur volle Erstattungen nehmen den Kauf zurück; eine Teilerstattung (Kulanz) lässt ihn bestehen
        if (obj?.refunded) {
          for (const ref of [idVon(obj.payment_intent), obj.id].filter(Boolean)) store.aboZahlungZurueck(ref, "erstattet", now());
          if (ruecknahme) await ruecknahme({ paymentIntent: idVon(obj.payment_intent), grund: "erstattet" });
        }
        break;
      case "charge.dispute.created":
        for (const ref of [idVon(obj?.payment_intent), idVon(obj?.charge)].filter(Boolean)) store.aboZahlungZurueck(ref, "rueckbuchung", now());
        if (ruecknahme) await ruecknahme({ paymentIntent: idVon(obj?.payment_intent), grund: "rueckbuchung" });
        break;
      default:
        break;
    }
    store.markEvent(event.id, now());
    return true;
  }

  /** Signatur prüfen und das Ereignis auspacken (wirft bei falscher Signatur). */
  function parseWebhook(rawBody, signature) {
    return api().webhooks.constructEvent(rawBody, signature, env().webhookSecret);
  }

  return { createCheckout, createPortal, handleEvent, parseWebhook, abgleich, rechnungZuZahlung, api };
}

/** Stripe-Zugang ist eingerichtet, wenn Schlüssel, Webhook-Geheimnis und Adresse da sind (der Laden braucht keinen Abo-Preis) */
const missingStripeConfig = () => missingConfig().filter((k) => k !== "STRIPE_PRICE_PREMIUM");

/** Lässt sich der VIP-Pass kaufen? Braucht den Stripe-Zugang und seinen eigenen Preis. */
const vipConfigured = () => missingStripeConfig().length === 0 && !!env().priceVip;

module.exports = {
  createBillingService, missingConfig, missingStripeConfig, vipConfigured, EU_COUNTRIES, PLAN_PREMIUM, PLAN_VIP, periodEndMs, registriereEinmalkauf, registriereRuecknahme, defaultStripe,
};
