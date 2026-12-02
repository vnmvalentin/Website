// billingStore.js — wer hat was bezahlt? Verknüpft die Twitch-ID mit dem Stripe-Kunden, dem
// Abo-Stand und (später) einzeln gekauften Inhalten. Kartendaten liegen NIE hier: die kennt
// nur Stripe. Gespeichert wird, was zum Freischalten nötig ist.
//
// Tabellen:
//   customers      Twitch-ID <-> Stripe-Kunde (damit ein zweiter Kauf denselben Kunden nutzt)
//   subscriptions  letzter bekannter Stand des Abos je Twitch-ID (kommt per Webhook)
//   purchases      Einmalkäufe (Skins) — je Twitch-ID und Artikel höchstens eine Zeile
//   grants         von Hand vergebene Freischaltungen (Freunde, Tester), optional befristet
//   consents       Zustimmung vor dem Kauf (Widerrufs-Hinweis), als Nachweis mit Zeitpunkt
//   events         schon verarbeitete Webhook-Ereignisse (Stripe stellt mehrfach zu)
//   plan_subs      weitere Abos neben dem Premium-Abo, je Twitch-ID und Plan eine Zeile (seit 26.11.2026: „vip“,
//                  der VIP-Pass des Partykellers). Das Premium-Abo bleibt in subscriptions — an ihm hängen
//                  bestehende Kunden und der Admin-Reiter.
//   plan_grants    von Hand vergebene Freischaltungen für diese Pläne
//   abo_zahlungen  jede bezahlte Monatsrechnung der Abos (Premium und VIP-Pass) für den Zahlverlauf im Admin-Reiter
//                  „Käufe“ (seit 26.11.2026). Kommt per Webhook (invoice.paid) und beim Abgleich mit Stripe; zahlung
//                  ist der PaymentIntent (pi_…) bzw. die Charge (ch_…), über die Erstattungen zurückfinden.
const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

// BILLING_DB biegt den Pfad für Prüfstände und Tests um — nie gegen die echte Datei testen.
// Der Ordner data/ wird nicht ausgeliefert (deploy.sh) und die Datei steht in .gitignore.
const dbPath = process.env.BILLING_DB || path.join(__dirname, "..", "data", "billing.db");
if (dbPath !== ":memory:") {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    twitch_id TEXT PRIMARY KEY,
    stripe_customer_id TEXT NOT NULL UNIQUE,
    created_at INTEGER NOT NULL
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS subscriptions (
    twitch_id TEXT PRIMARY KEY,
    stripe_subscription_id TEXT NOT NULL,
    plan TEXT NOT NULL,
    status TEXT NOT NULL,
    current_period_end INTEGER NOT NULL DEFAULT 0,
    cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS purchases (
    twitch_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    stripe_ref TEXT NOT NULL DEFAULT '',
    bought_at INTEGER NOT NULL,
    PRIMARY KEY (twitch_id, item_id)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS grants (
    twitch_id TEXT PRIMARY KEY,
    note TEXT NOT NULL DEFAULT '',
    until INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS consents (
    twitch_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    at INTEGER NOT NULL
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS plan_subs (
    twitch_id TEXT NOT NULL,
    plan TEXT NOT NULL,
    stripe_subscription_id TEXT NOT NULL,
    status TEXT NOT NULL,
    current_period_end INTEGER NOT NULL DEFAULT 0,
    cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (twitch_id, plan)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS plan_grants (
    twitch_id TEXT NOT NULL,
    plan TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    until INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    login TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (twitch_id, plan)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS abo_zahlungen (
    rechnung TEXT PRIMARY KEY,
    twitch_id TEXT NOT NULL DEFAULT '',
    plan TEXT NOT NULL,
    cent INTEGER NOT NULL,
    waehrung TEXT NOT NULL DEFAULT 'eur',
    bezahlt INTEGER NOT NULL,
    zahlung TEXT NOT NULL DEFAULT '',
    zurueck INTEGER NOT NULL DEFAULT 0,
    grund TEXT NOT NULL DEFAULT ''
  ) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS abo_zahlungen_bezahlt ON abo_zahlungen (bezahlt);
  CREATE INDEX IF NOT EXISTS abo_zahlungen_zahlung ON abo_zahlungen (zahlung);
`);

// Freischaltungen aus dem Admin-Reiter „Abos“ (billing/adminGrants.js) merken den Twitch-Namen zur Anzeige
if (!db.prepare("PRAGMA table_info(grants)").all().some((c) => c.name === "login")) {
  db.exec("ALTER TABLE grants ADD COLUMN login TEXT NOT NULL DEFAULT ''");
}

// Treue (seit 01.12.2026, VIP-Stufen im Partykeller — billing/vipTreue.js): wie viele Monate jemand einen Plan schon
// hatte, über Pausen hinweg. Gezählt wird, was sich ohne den Webhook invoice.paid zählen lässt:
//   plan_perioden  jeder Abrechnungszeitraum, den Stripe als laufend gemeldet hat (customer.subscription.created/
//                  updated kommt bei jeder Verlängerung mit einem neuen Ende) — eine Zeile je Ende
//   plan_bonus     dazugezählte Monate ohne eigenes Abo (geschenkte Monate), je Twitch-ID und Plan eine Summe
db.exec(`
  CREATE TABLE IF NOT EXISTS plan_perioden (
    twitch_id TEXT NOT NULL,
    plan TEXT NOT NULL,
    ende INTEGER NOT NULL,
    PRIMARY KEY (twitch_id, plan, ende)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS plan_bonus (
    twitch_id TEXT NOT NULL,
    plan TEXT NOT NULL,
    monate INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (twitch_id, plan)
  ) WITHOUT ROWID;
`);
const treueStmt = {
  periode: db.prepare("INSERT OR IGNORE INTO plan_perioden (twitch_id, plan, ende) VALUES (?, ?, ?)"),
  perioden: db.prepare("SELECT COUNT(*) AS n FROM plan_perioden WHERE twitch_id = ? AND plan = ?"),
  zahlungen: db.prepare("SELECT COUNT(*) AS n FROM abo_zahlungen WHERE twitch_id = ? AND plan = ? AND zurueck = 0"),
  bonus: db.prepare("SELECT monate FROM plan_bonus WHERE twitch_id = ? AND plan = ?"),
  bonusWeg: db.prepare("UPDATE plan_bonus SET monate = MAX(0, monate - ?) WHERE twitch_id = ? AND plan = ?"),
  bonusDazu: db.prepare(
    `INSERT INTO plan_bonus (twitch_id, plan, monate) VALUES (?, ?, ?)
     ON CONFLICT(twitch_id, plan) DO UPDATE SET monate = plan_bonus.monate + excluded.monate`
  ),
};
// Nur ein Zeitraum, der wirklich läuft, zählt als Monat (past_due = die Verlängerung ist noch nicht bezahlt)
const PERIODE_ZAEHLT = new Set(["active", "trialing"]);
function merkePeriode(sub) {
  const ende = Number(sub.currentPeriodEnd) || 0;
  if (ende > 0 && PERIODE_ZAEHLT.has(String(sub.status))) treueStmt.periode.run(String(sub.twitchId), String(sub.plan), ende);
}

const stmt = {
  getCustomer: db.prepare("SELECT stripe_customer_id FROM customers WHERE twitch_id = ?"),
  getTwitchByCustomer: db.prepare("SELECT twitch_id FROM customers WHERE stripe_customer_id = ?"),
  setCustomer: db.prepare(
    `INSERT INTO customers (twitch_id, stripe_customer_id, created_at) VALUES (?, ?, ?)
     ON CONFLICT(twitch_id) DO UPDATE SET stripe_customer_id = excluded.stripe_customer_id`
  ),
  getSub: db.prepare("SELECT * FROM subscriptions WHERE twitch_id = ?"),
  setSub: db.prepare(
    `INSERT INTO subscriptions (twitch_id, stripe_subscription_id, plan, status, current_period_end, cancel_at_period_end, updated_at)
     VALUES (@twitchId, @subscriptionId, @plan, @status, @currentPeriodEnd, @cancelAtPeriodEnd, @updatedAt)
     ON CONFLICT(twitch_id) DO UPDATE SET
       stripe_subscription_id = excluded.stripe_subscription_id, plan = excluded.plan, status = excluded.status,
       current_period_end = excluded.current_period_end, cancel_at_period_end = excluded.cancel_at_period_end,
       updated_at = excluded.updated_at`
  ),
  getGrant: db.prepare("SELECT * FROM grants WHERE twitch_id = ?"),
  setGrant: db.prepare(
    `INSERT INTO grants (twitch_id, note, until, created_at, login) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(twitch_id) DO UPDATE SET note = excluded.note, until = excluded.until,
       login = CASE WHEN excluded.login != '' THEN excluded.login ELSE grants.login END`
  ),
  listGrants: db.prepare("SELECT * FROM grants ORDER BY created_at DESC"),
  listSubs: db.prepare("SELECT twitch_id, status, current_period_end, cancel_at_period_end FROM subscriptions ORDER BY updated_at DESC"),
  delGrant: db.prepare("DELETE FROM grants WHERE twitch_id = ?"),
  getPlanSub: db.prepare("SELECT * FROM plan_subs WHERE twitch_id = ? AND plan = ?"),
  setPlanSub: db.prepare(
    `INSERT INTO plan_subs (twitch_id, plan, stripe_subscription_id, status, current_period_end, cancel_at_period_end, updated_at)
     VALUES (@twitchId, @plan, @subscriptionId, @status, @currentPeriodEnd, @cancelAtPeriodEnd, @updatedAt)
     ON CONFLICT(twitch_id, plan) DO UPDATE SET
       stripe_subscription_id = excluded.stripe_subscription_id, status = excluded.status,
       current_period_end = excluded.current_period_end, cancel_at_period_end = excluded.cancel_at_period_end,
       updated_at = excluded.updated_at`
  ),
  listPlanSubs: db.prepare("SELECT twitch_id, status, current_period_end, cancel_at_period_end FROM plan_subs WHERE plan = ? ORDER BY updated_at DESC"),
  getPlanGrant: db.prepare("SELECT * FROM plan_grants WHERE twitch_id = ? AND plan = ?"),
  setPlanGrant: db.prepare(
    `INSERT INTO plan_grants (twitch_id, plan, note, until, created_at, login) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(twitch_id, plan) DO UPDATE SET note = excluded.note, until = excluded.until,
       login = CASE WHEN excluded.login != '' THEN excluded.login ELSE plan_grants.login END`
  ),
  listPlanGrants: db.prepare("SELECT * FROM plan_grants WHERE plan = ? ORDER BY created_at DESC"),
  delPlanGrant: db.prepare("DELETE FROM plan_grants WHERE twitch_id = ? AND plan = ?"),
  listPurchases: db.prepare("SELECT item_id FROM purchases WHERE twitch_id = ?"),
  addPurchase: db.prepare("INSERT OR IGNORE INTO purchases (twitch_id, item_id, stripe_ref, bought_at) VALUES (?, ?, ?, ?)"),
  addConsent: db.prepare("INSERT INTO consents (twitch_id, kind, at) VALUES (?, ?, ?)"),
  // Abo-Zahlungen: eine Zeile je Rechnung. Ein späterer Abgleich ergänzt fehlende Angaben, nimmt aber eine schon
  // vermerkte Erstattung nicht zurück.
  setAboZahlung: db.prepare(
    `INSERT INTO abo_zahlungen (rechnung, twitch_id, plan, cent, waehrung, bezahlt, zahlung)
     VALUES (@rechnung, @twitchId, @plan, @cent, @waehrung, @bezahlt, @zahlung)
     ON CONFLICT(rechnung) DO UPDATE SET
       twitch_id = CASE WHEN excluded.twitch_id != '' THEN excluded.twitch_id ELSE abo_zahlungen.twitch_id END,
       plan = excluded.plan, cent = excluded.cent, waehrung = excluded.waehrung, bezahlt = excluded.bezahlt,
       zahlung = CASE WHEN excluded.zahlung != '' THEN excluded.zahlung ELSE abo_zahlungen.zahlung END`
  ),
  listAboZahlungen: db.prepare("SELECT * FROM abo_zahlungen ORDER BY bezahlt DESC LIMIT ?"),
  aboZahlungZurueck: db.prepare("UPDATE abo_zahlungen SET zurueck = ?, grund = ? WHERE zahlung = ? AND zahlung != '' AND zurueck = 0"),
  aboZahlungCentSql: db.prepare("SELECT cent FROM abo_zahlungen WHERE zahlung = ? AND zahlung != ''"),
  aboSummen: db.prepare("SELECT plan, COUNT(*) AS anzahl, COALESCE(SUM(cent), 0) AS cent FROM abo_zahlungen WHERE zurueck = 0 GROUP BY plan"),
  hasEvent: db.prepare("SELECT 1 FROM events WHERE id = ?"),
  seenEvent: db.prepare("INSERT OR IGNORE INTO events (id, at) VALUES (?, ?)"),
  trimEvents: db.prepare("DELETE FROM events WHERE at < ?"),
};

const EVENT_KEEP_MS = 30 * 24 * 60 * 60 * 1000;

module.exports = {
  customerOf: (twitchId) => stmt.getCustomer.get(String(twitchId))?.stripe_customer_id || null,
  twitchOfCustomer: (customerId) => stmt.getTwitchByCustomer.get(String(customerId))?.twitch_id || null,
  linkCustomer: (twitchId, customerId, now = Date.now()) => stmt.setCustomer.run(String(twitchId), String(customerId), now),

  subscriptionOf: (twitchId) => stmt.getSub.get(String(twitchId)) || null,
  saveSubscription: (sub) => stmt.setSub.run({ ...sub, twitchId: String(sub.twitchId), cancelAtPeriodEnd: sub.cancelAtPeriodEnd ? 1 : 0 }),

  grantOf: (twitchId) => stmt.getGrant.get(String(twitchId)) || null,
  setGrant: (twitchId, note = "", until = 0, now = Date.now(), login = "") =>
    stmt.setGrant.run(String(twitchId), String(note), Number(until) || 0, now, String(login || "")),
  listGrants: () => stmt.listGrants.all(),
  listSubscriptions: () => stmt.listSubs.all(),
  removeGrant: (twitchId) => stmt.delGrant.run(String(twitchId)),

  // weitere Pläne neben dem Premium-Abo (plan: z. B. "vip")
  planSubOf: (twitchId, plan) => stmt.getPlanSub.get(String(twitchId), String(plan)) || null,
  savePlanSub: (sub) => (merkePeriode(sub), stmt.setPlanSub.run({ ...sub, twitchId: String(sub.twitchId), plan: String(sub.plan), cancelAtPeriodEnd: sub.cancelAtPeriodEnd ? 1 : 0 })),
  // Treue (billing/vipTreue.js): gezählte Zeiträume, gültige Monatsrechnungen und dazugezählte (geschenkte) Monate
  planPerioden: (twitchId, plan) => treueStmt.perioden.get(String(twitchId), String(plan)).n,
  planZahlungen: (twitchId, plan) => treueStmt.zahlungen.get(String(twitchId), String(plan)).n,
  planBonusOf: (twitchId, plan) => treueStmt.bonus.get(String(twitchId), String(plan))?.monate || 0,
  /** Monate dazuzählen, die jemand ohne eigenes Abo hatte (geschenkter Pass): ganze Zahl; negativ zieht wieder ab */
  addPlanMonate: (twitchId, plan, monate) => {
    const n = Math.trunc(Number(monate) || 0);
    if (n >= 1 && n <= 120) treueStmt.bonusDazu.run(String(twitchId), String(plan), n);
    // negativ = ein erstattetes Geschenk wieder abziehen (nie unter 0)
    else if (n <= -1 && n >= -120) treueStmt.bonusWeg.run(-n, String(twitchId), String(plan));
  },
  listPlanSubs: (plan) => stmt.listPlanSubs.all(String(plan)),
  planGrantOf: (twitchId, plan) => stmt.getPlanGrant.get(String(twitchId), String(plan)) || null,
  setPlanGrant: (twitchId, plan, note = "", until = 0, now = Date.now(), login = "") =>
    stmt.setPlanGrant.run(String(twitchId), String(plan), String(note), Number(until) || 0, now, String(login || "")),
  listPlanGrants: (plan) => stmt.listPlanGrants.all(String(plan)),
  removePlanGrant: (twitchId, plan) => stmt.delPlanGrant.run(String(twitchId), String(plan)),

  purchasesOf: (twitchId) => stmt.listPurchases.all(String(twitchId)).map((r) => r.item_id),
  addPurchase: (twitchId, itemId, ref = "", now = Date.now()) => stmt.addPurchase.run(String(twitchId), String(itemId), String(ref), now),

  addConsent: (twitchId, kind, now = Date.now()) => stmt.addConsent.run(String(twitchId), String(kind), now),

  // Zahlverlauf der Abos (Admin-Reiter „Käufe“)
  /** @param {{ rechnung: string, twitchId?: string, plan: string, cent: number, waehrung?: string, bezahlt: number, zahlung?: string }} z */
  saveAboZahlung: (z) =>
    stmt.setAboZahlung.run({
      rechnung: String(z.rechnung), twitchId: String(z.twitchId || ""), plan: String(z.plan), cent: Math.round(Number(z.cent) || 0),
      waehrung: String(z.waehrung || "eur").toLowerCase(), bezahlt: Number(z.bezahlt) || 0, zahlung: String(z.zahlung || ""),
    }),
  listAboZahlungen: (limit = 500) => stmt.listAboZahlungen.all(Math.max(1, Math.min(2000, Number(limit) || 500))),
  /** Erstattet oder über die Bank zurückgeholt (grund: "erstattet" | "rueckbuchung"); zahlung = pi_… oder ch_… */
  aboZahlungZurueck: (zahlung, grund, now = Date.now()) => stmt.aboZahlungZurueck.run(now, String(grund), String(zahlung || "")).changes,
  /** Betrag der Abo-Zahlung zu einer Zahlung (pi_…/ch_…), null = keine Abo-Zahlung */
  aboZahlungCent: (zahlung) => stmt.aboZahlungCentSql.get(String(zahlung || ""))?.cent ?? null,
  /** Gültige Zahlungen je Plan: { premium: { anzahl, cent }, vip: { … } } */
  aboSummen: () => Object.fromEntries(stmt.aboSummen.all().map((r) => [r.plan, { anzahl: r.anzahl, cent: r.cent }])),

  eventSeen: (id) => !!stmt.hasEvent.get(String(id)),
  /** Ereignis als verarbeitet merken (erst NACH der Verarbeitung aufrufen) */
  markEvent(id, now = Date.now()) {
    stmt.trimEvents.run(now - EVENT_KEEP_MS);
    stmt.seenEvent.run(String(id), now);
  },
};
