// VIP-Monate für die Stufen im Partykeller (01.12.2026). Datenbank im Arbeitsspeicher, kein Stripe.
// Aufruf: npm test -- billing
process.env.BILLING_DB = ":memory:";
process.env.STREAMER_TWITCH_ID = "owner-1";

const test = require("node:test");
const assert = require("node:assert/strict");
const store = require("../billingStore");
const { vipMonate, gesammelt, MONATE_BETREIBER } = require("../vipTreue");

const DAY = 24 * 60 * 60 * 1000;
const START = Date.UTC(2026, 11, 1);
/** Stand des Abos so speichern, wie es der Webhook tut */
const abo = (twitchId, ende, status = "active", plan = "vip") =>
  store.savePlanSub({ twitchId, plan, subscriptionId: `sub_${twitchId}`, status, currentPeriodEnd: ende, cancelAtPeriodEnd: false, updatedAt: ende - 30 * DAY });

test("ohne Pass: 0 Monate; Betreiber: höchste Stufe", () => {
  assert.equal(vipMonate("niemand", START), 0);
  assert.equal(vipMonate("", START), 0);
  assert.equal(vipMonate("owner-1", START), MONATE_BETREIBER);
});

test("jede Verlängerung zählt einen Monat — dieselbe Meldung zweimal zählt nicht doppelt", () => {
  abo("a", START + 30 * DAY);
  assert.equal(vipMonate("a", START + DAY), 1);
  abo("a", START + 30 * DAY); // Stripe meldet denselben Zeitraum noch einmal (z. B. Zahlungsart geändert)
  assert.equal(vipMonate("a", START + DAY), 1);
  abo("a", START + 60 * DAY);
  abo("a", START + 90 * DAY);
  assert.equal(vipMonate("a", START + 70 * DAY), 3);
});

test("eine Pause setzt nichts zurück; ohne laufenden Pass 0, die Monate bleiben liegen", () => {
  abo("b", START + 30 * DAY);
  abo("b", START + 60 * DAY);
  abo("b", START + 60 * DAY, "canceled");
  assert.equal(vipMonate("b", START + 100 * DAY), 0);
  assert.equal(gesammelt("b"), 2);
  abo("b", START + 230 * DAY); // ein halbes Jahr später wieder da
  assert.equal(vipMonate("b", START + 201 * DAY), 3);
});

test("eine unbezahlte Verlängerung (past_due) zählt erst, wenn sie bezahlt ist", () => {
  abo("c", START + 30 * DAY);
  abo("c", START + 60 * DAY, "past_due");
  assert.equal(vipMonate("c", START + 59 * DAY), 1);
  abo("c", START + 60 * DAY, "active");
  assert.equal(vipMonate("c", START + 59 * DAY), 2);
});

test("der Zahlverlauf zählt, wenn er mehr weiß — erstattete Rechnungen nicht", () => {
  abo("d", START + 30 * DAY);
  for (let i = 0; i < 4; i += 1) store.saveAboZahlung({ rechnung: `in_d_${i}`, twitchId: "d", plan: "vip", cent: 400, bezahlt: START - i * 30 * DAY, zahlung: `pi_d_${i}` });
  store.saveAboZahlung({ rechnung: "in_d_premium", twitchId: "d", plan: "premium", cent: 400, bezahlt: START, zahlung: "pi_d_p" });
  assert.equal(vipMonate("d", START + DAY), 4);
  store.aboZahlungZurueck("pi_d_0", "erstattet");
  assert.equal(vipMonate("d", START + DAY), 3);
});

test("vom Betreiber vergebener Pass: Monat 1, gleich wie lange er läuft", () => {
  store.setPlanGrant("e", "vip", "Tester", 0, START - 400 * DAY);
  assert.equal(vipMonate("e", START), 1);
  store.setPlanGrant("f", "vip", "abgelaufen", START - DAY, START - 40 * DAY);
  assert.equal(vipMonate("f", START), 0);
});

test("geschenkte Monate zählen dazu (addPlanMonate), auch zu eigenen", () => {
  store.setPlanGrant("g", "vip", "Geschenk", START + 90 * DAY, START);
  store.addPlanMonate("g", "vip", 3);
  assert.equal(vipMonate("g", START + DAY), 3);
  store.addPlanMonate("g", "vip", 0); // Unsinn ändert nichts
  store.addPlanMonate("g", "vip", 1000);
  assert.equal(gesammelt("g"), 3);
  // ein erstattetes Geschenk zieht wieder ab — nie unter 0
  store.addPlanMonate("g", "vip", 12);
  store.addPlanMonate("g", "vip", -12);
  assert.equal(gesammelt("g"), 3);
  store.addPlanMonate("x", "vip", -5);
  store.addPlanMonate("x", "vip", 2);
  store.addPlanMonate("x", "vip", -5);
  assert.equal(gesammelt("x"), 0);
  abo("g", START + 120 * DAY);
  assert.equal(vipMonate("g", START + 95 * DAY), 4);
  assert.equal(vipMonate("g", START + 95 * DAY) > 0 && store.planBonusOf("g", "premium"), 0, "anderer Plan bleibt leer");
});
