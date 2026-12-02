// vipTreue.js — wie viele Monate hat diese Twitch-ID den VIP-Pass des Partykellers schon? (seit 01.12.2026)
//
// Daraus macht der Partykeller die Stufe am Namensschild und die Treue-Stücke (partykeller/treue.js) — wie die
// Sub-Abzeichen bei Twitch: Die Monate zählen zusammen, eine Pause setzt nichts zurück.
//
// Nur lesen. Gezählt wird:
//   - jeder Abrechnungszeitraum, den Stripe als laufend gemeldet hat (billingStore plan_perioden — kommt mit
//     customer.subscription.created/updated, also auch ohne den Webhook invoice.paid),
//   - oder, falls das mehr ist, die gültigen Monatsrechnungen aus dem Zahlverlauf (abo_zahlungen ohne Erstattete),
//   - plus dazugezählte Monate ohne eigenes Abo (plan_bonus: geschenkte Monate, billingStore.addPlanMonate).
// Ein Pass, den der Betreiber von Hand vergeben hat, zählt nicht mit: Wer nur so einen Pass hat, steht auf Monat 1.
// Wer gerade keinen Pass hat, bekommt 0 — die gesammelten Monate bleiben liegen, bis er wieder einen hat.
const store = require("./billingStore");
const { vipStatus } = require("./entitlements");

const PLAN = "vip";
// Der Betreiber zahlt nicht: Er steht auf der höchsten Stufe (im Partykeller trägt er ohnehin alles).
const MONATE_BETREIBER = 24;

/** Gesammelte Monate, gleich ob der Pass gerade läuft (für die Anzeige „du hattest schon …“). */
function gesammelt(twitchId) {
  const id = String(twitchId || "");
  if (!id) return 0;
  return Math.max(store.planPerioden(id, PLAN), store.planZahlungen(id, PLAN)) + store.planBonusOf(id, PLAN);
}

/** @returns {number} Monate mit VIP-Pass (0 = hat gerade keinen; sonst mindestens 1) */
function vipMonate(twitchId, now = Date.now()) {
  const stand = vipStatus(twitchId, now);
  if (!stand.active) return 0;
  if (stand.source === "owner") return MONATE_BETREIBER;
  return Math.max(1, gesammelt(twitchId));
}

module.exports = { vipMonate, gesammelt, MONATE_BETREIBER };
