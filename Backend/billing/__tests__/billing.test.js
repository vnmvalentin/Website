// Abo-Logik ohne Netz: Stripe ist eine Attrappe, die Datenbank liegt im Arbeitsspeicher.
// Aufruf: npm test -- billing
process.env.BILLING_DB = ":memory:";
process.env.STREAMER_TWITCH_ID = "owner-1";
process.env.STRIPE_SECRET_KEY = "sk_test_x";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_x";
process.env.STRIPE_PRICE_PREMIUM = "price_x";
process.env.FRONTEND_URL = "https://example.test/";

const test = require("node:test");
const assert = require("node:assert/strict");
const store = require("../billingStore");
const { premiumStatus, isPremium, GRACE_MS } = require("../entitlements");
const { createBillingService, missingConfig, periodEndMs } = require("../billingService");

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 9, 14);

/** Stripe-Attrappe: merkt sich die Aufrufe und liefert vorbereitete Abos zurück */
function fakeStripe(subs = {}) {
  const calls = [];
  return {
    calls,
    checkout: { sessions: { create: async (p) => { calls.push(["checkout", p]); return { url: "https://stripe.test/pay" }; } } },
    billingPortal: { sessions: { create: async (p) => { calls.push(["portal", p]); return { url: "https://stripe.test/portal" }; } } },
    subscriptions: {
      retrieve: async (id) => subs[id],
      cancel: async (id) => { calls.push(["cancel", id]); },
    },
    charges: { list: async (p) => { calls.push(["charges", p]); return { data: [{ id: "ch_1", paid: true, refunded: false }] }; } },
    refunds: { create: async (p) => { calls.push(["refund", p]); } },
  };
}
const sub = (over = {}) => ({
  id: "sub_1", status: "active", customer: "cus_1", cancel_at_period_end: false, metadata: { twitch_id: "u1", plan: "premium" },
  items: { data: [{ current_period_end: (NOW + 20 * DAY) / 1000 }] }, ...over,
});
const session = (over = {}) => ({
  id: "cs_1", mode: "subscription", client_reference_id: "u1", customer: "cus_1", subscription: "sub_1",
  customer_details: { address: { country: "DE" } }, ...over,
});
let eventNo = 0;
const event = (type, object) => ({ id: `evt_${++eventNo}`, type, data: { object } });

test("Konfiguration vollständig", () => {
  assert.deepEqual(missingConfig(), []);
});

test("Betreiber ist immer frei, Fremde nicht", () => {
  assert.equal(premiumStatus("owner-1", NOW).source, "owner");
  assert.equal(isPremium("owner-1", NOW), true);
  assert.equal(isPremium("niemand", NOW), false);
  assert.equal(isPremium("", NOW), false);
});

test("Freischaltung von Hand: unbefristet, befristet, abgelaufen", () => {
  store.setGrant("g1", "Tester");
  store.setGrant("g2", "bis morgen", NOW + DAY);
  store.setGrant("g3", "abgelaufen", NOW - DAY);
  assert.equal(isPremium("g1", NOW), true);
  assert.equal(isPremium("g2", NOW), true);
  assert.equal(isPremium("g3", NOW), false);
  store.removeGrant("g1");
  assert.equal(isPremium("g1", NOW), false);
});

test("Periodenende: neue API (je Position) und alte (am Abo)", () => {
  assert.equal(periodEndMs({ items: { data: [{ current_period_end: 100 }] } }), 100000);
  assert.equal(periodEndMs({ current_period_end: 200 }), 200000);
  assert.equal(periodEndMs({}), 0);
});

test("Checkout: Twitch-ID geht mit, Rückweg zeigt auf die eigene Seite", async () => {
  const stripe = fakeStripe();
  const svc = createBillingService({ stripe, now: () => NOW });
  const out = await svc.createCheckout({ twitchId: "u9", twitchLogin: "neu", returnPath: "/twitch-tools" });
  assert.equal(out.url, "https://stripe.test/pay");
  const [, p] = stripe.calls[0];
  assert.equal(p.mode, "subscription");
  assert.equal(p.client_reference_id, "u9");
  assert.equal(p.subscription_data.metadata.twitch_id, "u9");
  assert.equal(p.line_items[0].price, "price_x");
  assert.equal(p.billing_address_collection, "required");
  assert.deepEqual(p.automatic_tax, { enabled: true }, "Stripe Tax rechnet die Umsatzsteuer");
  assert.equal(p.success_url, "https://example.test/twitch-tools?abo=ok");
  assert.equal("customer" in p, false, "ohne bekannten Kunden legt Stripe einen neuen an");
  assert.equal("customer_update" in p, false, "customer_update nur zusammen mit customer erlaubt");
});

test("Kauf aus Deutschland schaltet frei; doppelte Zustellung ändert nichts", async () => {
  const stripe = fakeStripe({ sub_1: sub() });
  const svc = createBillingService({ stripe, now: () => NOW });
  const ev = event("checkout.session.completed", session());
  assert.equal(await svc.handleEvent(ev), true);
  assert.equal(await svc.handleEvent(ev), false, "dasselbe Ereignis wird übersprungen");
  assert.equal(store.customerOf("u1"), "cus_1");
  const st = premiumStatus("u1", NOW);
  assert.equal(st.active, true);
  assert.equal(st.source, "subscription");
  assert.equal(st.until, NOW + 20 * DAY);
  // zweiter Kauf nutzt denselben Stripe-Kunden
  await svc.createCheckout({ twitchId: "u1", twitchLogin: "x" });
  const zweiter = stripe.calls.find((c) => c[0] === "checkout")[1];
  assert.equal(zweiter.customer, "cus_1");
  assert.deepEqual(zweiter.customer_update, { address: "auto" }, "Steuer braucht die Adresse am bekannten Kunden");
  // Portal kennt den Kunden
  assert.equal((await svc.createPortal({ twitchId: "u1" })).url, "https://stripe.test/portal");
  assert.equal((await svc.createPortal({ twitchId: "fremd" })).error, "no_customer");
});

test("Kündigung zum Periodenende: bleibt bis dahin aktiv", async () => {
  const svc = createBillingService({ stripe: fakeStripe(), now: () => NOW });
  await svc.handleEvent(event("customer.subscription.updated", sub({ cancel_at_period_end: true })));
  const st = premiumStatus("u1", NOW);
  assert.equal(st.active, true);
  assert.equal(st.cancelAtPeriodEnd, true);
});

test("Zahlung fehlgeschlagen: Schonfrist, danach gesperrt", async () => {
  const svc = createBillingService({ stripe: fakeStripe(), now: () => NOW });
  const end = NOW - DAY; // bezahlter Zeitraum gestern abgelaufen
  await svc.handleEvent(event("customer.subscription.updated", sub({ status: "past_due", items: { data: [{ current_period_end: end / 1000 }] } })));
  assert.equal(isPremium("u1", NOW), true, "innerhalb der Schonfrist");
  assert.equal(isPremium("u1", end + GRACE_MS + 1), false, "nach der Schonfrist");
});

test("Abo beendet: gesperrt; ein altes beendetes Abo überschreibt kein neues", async () => {
  const svc = createBillingService({ stripe: fakeStripe(), now: () => NOW });
  await svc.handleEvent(event("customer.subscription.deleted", sub({ status: "canceled" })));
  assert.equal(isPremium("u1", NOW), false);
  // neues Abo
  await svc.handleEvent(event("customer.subscription.created", sub({ id: "sub_2" })));
  assert.equal(isPremium("u1", NOW), true);
  // verspätetes Ende des ALTEN Abos
  await svc.handleEvent(event("customer.subscription.deleted", sub({ id: "sub_1", status: "canceled" })));
  assert.equal(isPremium("u1", NOW), true);
});

test("Abo ohne mitgegebene Twitch-ID wird über den Kunden zugeordnet", async () => {
  const svc = createBillingService({ stripe: fakeStripe(), now: () => NOW });
  store.linkCustomer("u5", "cus_5", NOW);
  await svc.handleEvent(event("customer.subscription.updated", sub({ id: "sub_5", customer: "cus_5", metadata: {} })));
  assert.equal(isPremium("u5", NOW), true);
});

test("Kauf von außerhalb der EU: Abo beendet, Zahlung erstattet, nichts freigeschaltet", async () => {
  const stripe = fakeStripe({ sub_7: sub({ id: "sub_7", customer: "cus_7", metadata: { twitch_id: "u7" } }) });
  const svc = createBillingService({ stripe, now: () => NOW, log: {} });
  await svc.handleEvent(event("checkout.session.completed", session({ client_reference_id: "u7", customer: "cus_7", subscription: "sub_7", customer_details: { address: { country: "US" } } })));
  assert.equal(isPremium("u7", NOW), false);
  assert.deepEqual(stripe.calls.find((c) => c[0] === "cancel"), ["cancel", "sub_7"]);
  assert.deepEqual(stripe.calls.find((c) => c[0] === "refund"), ["refund", { charge: "ch_1" }]);
});

test("Scheitert die Verarbeitung, kommt das Ereignis beim nächsten Versuch noch einmal dran", async () => {
  const stripe = fakeStripe({});
  let fail = true;
  stripe.subscriptions.retrieve = async () => { if (fail) throw new Error("Netz weg"); return sub({ id: "sub_8", metadata: { twitch_id: "u8" } }); };
  const svc = createBillingService({ stripe, now: () => NOW });
  const ev = event("checkout.session.completed", session({ client_reference_id: "u8", customer: "cus_8", subscription: "sub_8" }));
  await assert.rejects(() => svc.handleEvent(ev));
  assert.equal(isPremium("u8", NOW), false);
  fail = false;
  assert.equal(await svc.handleEvent(ev), true);
  assert.equal(isPremium("u8", NOW), true);
});

// ── VIP-Pass des Partykellers (26.11.2026): eigenes Abo neben dem Premium-Abo ──────────────────────────────────
const { vipStatus, isVip } = require("../entitlements");
const { vipConfigured } = require("../billingService");

test("VIP-Pass: ohne eigenen Preis nicht zu kaufen; Betreiber hat ihn immer, das Premium-Abo schaltet ihn nicht frei", () => {
  delete process.env.STRIPE_PRICE_VIP;
  assert.equal(vipConfigured(), false);
  assert.deepEqual(missingConfig(), [], "das Premium-Abo braucht den VIP-Preis nicht");
  process.env.STRIPE_PRICE_VIP = "price_vip";
  assert.equal(vipConfigured(), true);
  assert.equal(vipStatus("owner-1", NOW).source, "owner");
  assert.equal(isPremium("u1", NOW), true, "u1 hat aus den Tests oben das Premium-Abo");
  assert.equal(isVip("u1", NOW), false);
  assert.equal(isVip("", NOW), false);
});

test("VIP-Pass: Checkout nimmt den VIP-Preis, merkt den Plan und kommt mit ?vip=ok zurück", async () => {
  const stripe = fakeStripe();
  const svc = createBillingService({ stripe, now: () => NOW });
  await svc.createCheckout({ twitchId: "v1", twitchLogin: "vau", returnPath: "/partykeller", plan: "vip" });
  const [, p] = stripe.calls[0];
  assert.equal(p.line_items[0].price, "price_vip");
  assert.equal(p.subscription_data.metadata.plan, "vip");
  assert.equal(p.success_url, "https://example.test/partykeller?vip=ok");
  assert.equal(p.cancel_url, "https://example.test/partykeller?vip=abbruch");
});

test("VIP-Pass: Kauf schaltet nur VIP frei; Kündigung, Ende und ein verspätetes altes Ende wie beim Abo", async () => {
  const vipSub = (over = {}) => sub({ id: "sub_v1", customer: "cus_v1", metadata: { twitch_id: "v1", plan: "vip" }, ...over });
  const stripe = fakeStripe({ sub_v1: vipSub() });
  const svc = createBillingService({ stripe, now: () => NOW });
  await svc.handleEvent(event("checkout.session.completed", session({ client_reference_id: "v1", customer: "cus_v1", subscription: "sub_v1" })));
  assert.equal(isVip("v1", NOW), true);
  assert.equal(vipStatus("v1", NOW).until, NOW + 20 * DAY);
  assert.equal(isPremium("v1", NOW), false, "der VIP-Pass ist nicht das Premium-Abo");
  await svc.handleEvent(event("customer.subscription.updated", vipSub({ cancel_at_period_end: true })));
  assert.deepEqual([isVip("v1", NOW), vipStatus("v1", NOW).cancelAtPeriodEnd], [true, true]);
  await svc.handleEvent(event("customer.subscription.deleted", vipSub({ status: "canceled" })));
  assert.equal(isVip("v1", NOW), false);
  await svc.handleEvent(event("customer.subscription.created", vipSub({ id: "sub_v2" })));
  await svc.handleEvent(event("customer.subscription.deleted", vipSub({ status: "canceled" })));
  assert.equal(isVip("v1", NOW), true, "das alte beendete Abo überschreibt das neue nicht");
});

test("VIP-Pass und Premium-Abo nebeneinander: beide bleiben, jedes in seiner Tabelle", async () => {
  const svc = createBillingService({ stripe: fakeStripe(), now: () => NOW });
  await svc.handleEvent(event("customer.subscription.created", sub({ id: "sub_b1", customer: "cus_b", metadata: { twitch_id: "b1", plan: "premium" } })));
  await svc.handleEvent(event("customer.subscription.created", sub({ id: "sub_b2", customer: "cus_b", metadata: { twitch_id: "b1", plan: "vip" } })));
  assert.deepEqual([isPremium("b1", NOW), isVip("b1", NOW)], [true, true]);
  await svc.handleEvent(event("customer.subscription.deleted", sub({ id: "sub_b2", customer: "cus_b", status: "canceled", metadata: { twitch_id: "b1", plan: "vip" } })));
  assert.deepEqual([isPremium("b1", NOW), isVip("b1", NOW)], [true, false]);
});

test("VIP-Pass von Hand: unbefristet, befristet, abgelaufen, wieder genommen", () => {
  store.setPlanGrant("h1", "vip", "Tester");
  store.setPlanGrant("h2", "vip", "abgelaufen", NOW - DAY);
  assert.deepEqual([isVip("h1", NOW), isVip("h2", NOW), isPremium("h1", NOW)], [true, false, false]);
  store.removePlanGrant("h1", "vip");
  assert.equal(isVip("h1", NOW), false);
});

// ── Zahlverlauf der Abos (26.11.2026): Monatsrechnungen für den Admin-Reiter „Käufe“ ─────────────────────────────
/** Rechnung wie in der neuen Stripe-API (parent.subscription_details, pricing.price_details); payments nur, wenn mitgegeben */
const rechnung = (over = {}) => ({
  id: "in_1", customer: "cus_r", amount_paid: 400, currency: "eur", created: 1_790_000_000,
  status_transitions: { paid_at: 1_790_000_100 },
  parent: { type: "subscription_details", subscription_details: { subscription: "sub_r", metadata: { twitch_id: "r1", plan: "vip" } } },
  lines: { data: [{ pricing: { price_details: { price: "price_vip" } } }] },
  ...over,
});
const mitZahlung = (inv, pi = "pi_1") => ({ ...inv, payments: { data: [{ status: "paid", payment: { type: "payment_intent", payment_intent: pi } }] } });

test("Zahlverlauf: invoice.paid merkt die Monatszahlung des VIP-Passes; die Zahlung wird dafür einmal geholt", async () => {
  const stripe = fakeStripe();
  stripe.invoices = { retrieve: async (id, p) => { stripe.calls.push(["invoice", id, p]); return mitZahlung(rechnung({ id })); } };
  const svc = createBillingService({ stripe, now: () => NOW });
  await svc.handleEvent(event("invoice.paid", rechnung()));
  assert.deepEqual(stripe.calls.find((c) => c[0] === "invoice"), ["invoice", "in_1", { expand: ["payments"] }]);
  const z = store.listAboZahlungen().find((x) => x.rechnung === "in_1");
  assert.deepEqual([z.twitch_id, z.plan, z.cent, z.bezahlt, z.zahlung, z.zurueck], ["r1", "vip", 400, 1_790_000_100_000, "pi_1", 0]);
  assert.equal(store.aboSummen().vip.cent >= 400, true);
  // doppelt zugestellt (neues Ereignis, dieselbe Rechnung): bleibt eine Zeile
  await svc.handleEvent(event("invoice.paid", rechnung()));
  assert.equal(store.listAboZahlungen().filter((x) => x.rechnung === "in_1").length, 1);
});

test("Zahlverlauf: alte Form der Rechnung, Plan aus dem Preis, Twitch-ID über den Kunden; Fremdes bleibt draußen", () => {
  store.linkCustomer("r2", "cus_alt", NOW);
  const svc = createBillingService({ stripe: fakeStripe(), now: () => NOW });
  const alt = { id: "in_alt", customer: "cus_alt", amount_paid: 400, currency: "eur", created: 1_790_000_000, subscription: "sub_alt", subscription_details: { metadata: {} }, lines: { data: [{ price: { id: "price_x" } }] }, payment_intent: "pi_alt" };
  assert.deepEqual(svc.rechnungZuZahlung(alt), { rechnung: "in_alt", twitchId: "r2", plan: "premium", cent: 400, waehrung: "eur", bezahlt: 1_790_000_000_000, zahlung: "pi_alt" });
  // Rechnung ohne Abo (z. B. Ladenkauf), unbekannter Preis, nichts bezahlt → nicht im Zahlverlauf
  assert.equal(svc.rechnungZuZahlung({ ...alt, subscription: null, subscription_details: null }), null);
  assert.equal(svc.rechnungZuZahlung({ ...alt, lines: { data: [{ price: { id: "price_fremd" } }] } }), null);
  assert.equal(svc.rechnungZuZahlung(rechnung({ amount_paid: 0 })), null);
});

test("Zahlverlauf: volle Erstattung und Rückbuchung markieren die Zahlung, eine Teilerstattung nicht", async () => {
  store.saveAboZahlung({ rechnung: "in_e1", twitchId: "e1", plan: "vip", cent: 400, bezahlt: NOW, zahlung: "pi_e1" });
  store.saveAboZahlung({ rechnung: "in_e2", twitchId: "e2", plan: "vip", cent: 400, bezahlt: NOW, zahlung: "pi_e2" });
  store.saveAboZahlung({ rechnung: "in_e3", twitchId: "e3", plan: "premium", cent: 400, bezahlt: NOW, zahlung: "pi_e3" });
  const svc = createBillingService({ stripe: fakeStripe(), now: () => NOW + 1 });
  await svc.handleEvent(event("charge.refunded", { id: "ch_e1", payment_intent: "pi_e1", refunded: true }));
  await svc.handleEvent(event("charge.refunded", { id: "ch_e2", payment_intent: "pi_e2", refunded: false }));
  await svc.handleEvent(event("charge.dispute.created", { id: "dp_1", charge: "ch_e3", payment_intent: "pi_e3" }));
  const von = (r) => store.listAboZahlungen().find((x) => x.rechnung === r);
  assert.deepEqual([von("in_e1").zurueck, von("in_e1").grund], [NOW + 1, "erstattet"]);
  assert.equal(von("in_e2").zurueck, 0);
  assert.equal(von("in_e3").grund, "rueckbuchung");
  // ein späterer Abgleich derselben Rechnung nimmt die Erstattung nicht zurück und löscht keine Angaben
  store.saveAboZahlung({ rechnung: "in_e1", twitchId: "", plan: "vip", cent: 400, bezahlt: NOW, zahlung: "" });
  assert.deepEqual([von("in_e1").zurueck, von("in_e1").twitch_id, von("in_e1").zahlung], [NOW + 1, "e1", "pi_e1"]);
});

test("Zahlverlauf: Abgleich holt alle Seiten der bezahlten Rechnungen und erkennt volle Erstattungen", async () => {
  const seiten = [
    { data: [mitZahlung(rechnung({ id: "in_a1" }), "pi_a1"), mitZahlung(rechnung({ id: "in_laden", parent: null }), "pi_l")], has_more: true },
    { data: [mitZahlung(rechnung({ id: "in_a2", lines: { data: [{ pricing: { price_details: { price: "price_x" } } }] }, parent: { subscription_details: { subscription: "sub_p", metadata: { twitch_id: "a2" } } } }), "pi_a2")], has_more: false },
  ];
  const listen = [];
  const stripe = fakeStripe();
  stripe.invoices = { list: async (p) => { listen.push(p); return seiten[listen.length - 1]; } };
  stripe.refunds.list = async () => ({
    data: [
      { status: "succeeded", amount: 200, payment_intent: "pi_a1", created: 1_800_000_000 },
      { status: "succeeded", amount: 200, payment_intent: "pi_a1", created: 1_800_000_500 },
      { status: "succeeded", amount: 100, payment_intent: "pi_a2", created: 1 },
    ],
    has_more: false,
  });
  stripe.disputes = { list: async () => ({ data: [], has_more: false }) };
  const svc = createBillingService({ stripe, now: () => NOW });
  assert.deepEqual(await svc.abgleich(), { rechnungen: 3, abo: 2 });
  assert.deepEqual(listen.map((p) => [p.status, p.starting_after || null, p.expand[0]]), [["paid", null, "data.payments"], ["paid", "in_laden", "data.payments"]]);
  const von = (r) => store.listAboZahlungen().find((x) => x.rechnung === r);
  assert.deepEqual([von("in_a1").plan, von("in_a1").zurueck], ["vip", 1_800_000_500_000]);
  assert.deepEqual([von("in_a2").plan, von("in_a2").twitch_id, von("in_a2").zurueck], ["premium", "a2", 0]);
  assert.equal(von("in_laden"), undefined);
});
