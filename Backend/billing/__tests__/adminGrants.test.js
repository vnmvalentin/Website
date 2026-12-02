// npm test -- billing — Admin-Reiter „Abos“ (billing/adminGrants.js): vergeben, befristen, nehmen; nur der Betreiber
process.env.BILLING_DB = ":memory:";
process.env.STREAMER_TWITCH_ID = "owner-1";

const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const store = require("../billingStore");
const { isPremium } = require("../entitlements");
const { createAboAdminRouter } = require("../adminGrants");

const TAG = 24 * 60 * 60 * 1000;

async function mitServer(fn) {
  const uhr = { t: Date.UTC(2026, 10, 17) };
  const hinweise = [];
  const app = express();
  app.use(express.json());
  app.use("/abo", createAboAdminRouter({
    requireAuth: (req, res, next) => { req.twitchId = req.headers["x-wer"] || ""; return req.twitchId ? next() : res.status(401).json({ error: "Login" }); },
    istBetreiber: (req) => req.twitchId === "owner-1",
    twitchNutzer: async (login) => {
      if (login === "kaputt") throw new Error("Twitch 500");
      return login === "maxi_pro" ? { id: "4711", login: "maxi_pro", name: "Maxi_Pro" } : null;
    },
    benachrichtige: (id, info) => hinweise.push([id, info.bis]),
    now: () => uhr.t,
  }));
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const basis = `http://127.0.0.1:${server.address().port}/abo`;
  const ruf = async (method, pfad, body, wer = "owner-1") => {
    const r = await fetch(basis + pfad, { method, headers: { "content-type": "application/json", "x-wer": wer }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json() };
  };
  try {
    await fn({ ruf, uhr, hinweise });
  } finally {
    await new Promise((r) => server.close(r));
  }
}

test("Abo-Vergabe: nur der Betreiber", async () => {
  await mitServer(async ({ ruf }) => {
    assert.equal((await ruf("GET", "/abos", null, "")).status, 401);
    assert.equal((await ruf("GET", "/abos", null, "jemand")).status, 403);
    assert.equal((await ruf("POST", "/abos", { login: "maxi_pro", tage: 30 }, "jemand")).status, 403);
    assert.equal(isPremium("4711"), false);
  });
});

test("Abo-Vergabe: Twitch-Name wird aufgelöst, befristet gilt bis zum Ablauf, Entfernen nimmt es sofort", async () => {
  await mitServer(async ({ ruf, uhr, hinweise }) => {
    assert.equal((await ruf("POST", "/abos", { login: "x", tage: 30 })).status, 400);
    assert.equal((await ruf("POST", "/abos", { login: "gibtsnicht", tage: 30 })).status, 404);
    assert.equal((await ruf("POST", "/abos", { login: "kaputt", tage: 30 })).status, 503);
    assert.equal((await ruf("POST", "/abos", { login: "maxi_pro", tage: -1 })).status, 400);

    const r = await ruf("POST", "/abos", { login: " @Maxi_Pro ", tage: 30, notiz: "Giveaway" });
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.neu, { twitchId: "4711", login: "maxi_pro", name: "Maxi_Pro", bis: uhr.t + 30 * TAG });
    assert.deepEqual(r.body.freischaltungen.map((g) => [g.twitchId, g.login, g.notiz, g.aktiv]), [["4711", "maxi_pro", "Giveaway", true]]);
    assert.deepEqual(hinweise, [["4711", uhr.t + 30 * TAG]]);
    assert.equal(isPremium("4711", uhr.t + 29 * TAG), true);
    assert.equal(isPremium("4711", uhr.t + 31 * TAG), false);

    // noch einmal vergeben = ändern (hier: dauerhaft), kein zweiter Eintrag
    const dauer = await ruf("POST", "/abos", { login: "maxi_pro", tage: 0 });
    assert.equal(dauer.body.freischaltungen.length, 1);
    assert.equal(dauer.body.freischaltungen[0].bis, 0);
    assert.equal(isPremium("4711", uhr.t + 4000 * TAG), true);

    const weg = await ruf("DELETE", "/abos/4711");
    assert.deepEqual(weg.body.freischaltungen, []);
    assert.equal(isPremium("4711", uhr.t), false);
    assert.equal((await ruf("DELETE", "/abos/kein-id")).status, 400);
  });
});

test("Abo-Vergabe: alte Freischaltungen ohne Namen bleiben lesbar, bezahlte Abos stehen in der Übersicht", async () => {
  store.setGrant("900", "von Hand");
  store.saveSubscription({ twitchId: "555", subscriptionId: "sub_x", plan: "premium", status: "active", currentPeriodEnd: 123, cancelAtPeriodEnd: true, updatedAt: 1 });
  await mitServer(async ({ ruf }) => {
    const l = (await ruf("GET", "/abos")).body;
    assert.deepEqual(l.freischaltungen.find((g) => g.twitchId === "900").login, "");
    assert.deepEqual(l.bezahlt, [{ twitchId: "555", name: "", status: "active", bis: 123, gekuendigt: true }]);
  });
  store.removeGrant("900");
});

// ── seit 26.11.2026: VIP-Pass im Reiter „Abos“, Zahlverlauf der Abos ─────────────────────────────────────────────
const { isVip } = require("../entitlements");

test("VIP-Pass vergeben und nehmen (plan=vip); das Streamer-Abo bleibt davon unberührt", async () => {
  await mitServer(async ({ ruf, uhr, hinweise }) => {
    const r = await ruf("POST", "/abos", { login: "maxi_pro", tage: 90, notiz: "Gewinn", plan: "vip" });
    assert.equal(r.status, 200);
    assert.equal(r.body.plan, "vip");
    assert.deepEqual(r.body.freischaltungen.map((g) => [g.twitchId, g.login, g.bis]), [["4711", "maxi_pro", uhr.t + 90 * TAG]]);
    assert.deepEqual(hinweise.at(-1), ["4711", uhr.t + 90 * TAG]);
    assert.deepEqual([isVip("4711", uhr.t), isPremium("4711", uhr.t)], [true, false]);
    assert.equal((await ruf("GET", "/abos")).body.freischaltungen.some((g) => g.twitchId === "4711"), false, "nicht in der Liste des Streamer-Abos");
    assert.equal((await ruf("GET", "/abos?plan=vip")).body.freischaltungen.length, 1);
    const weg = await ruf("DELETE", "/abos/4711?plan=vip");
    assert.deepEqual(weg.body.freischaltungen, []);
    assert.equal(isVip("4711", uhr.t), false);
  });
});

test("Zahlverlauf: nur der Betreiber; Namen aus dem Konto; Abgleich höchstens alle 5 Minuten, auf Wunsch sofort", async () => {
  store.saveAboZahlung({ rechnung: "in_z1", twitchId: "4711", plan: "vip", cent: 400, bezahlt: 2000, zahlung: "pi_z1" });
  store.saveAboZahlung({ rechnung: "in_z2", twitchId: "999", plan: "premium", cent: 400, bezahlt: 1000, zahlung: "pi_z2" });
  const uhr = { t: Date.UTC(2026, 10, 26) };
  let abgleiche = 0;
  let kaputt = false;
  const app = express();
  app.use("/abo", createAboAdminRouter({
    requireAuth: (req, res, next) => { req.twitchId = req.headers["x-wer"] || ""; return next(); },
    istBetreiber: (req) => req.twitchId === "owner-1",
    twitchNutzer: async () => null,
    namen: (id) => (id === "4711" ? { kontoId: "k1", name: "Maxi", twitch: "maxi_pro" } : null),
    abgleichen: async () => { abgleiche += 1; if (kaputt) throw new Error("Stripe weg"); },
    now: () => uhr.t,
  }));
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const basis = "http://127.0.0.1:" + server.address().port + "/abo";
  const ruf = async (pfad, wer = "owner-1") => {
    const r = await fetch(basis + pfad, { headers: { "x-wer": wer } });
    return { status: r.status, body: await r.json() };
  };
  try {
    assert.equal((await ruf("/zahlungen", "jemand")).status, 403);
    const a = await ruf("/zahlungen");
    assert.equal(a.status, 200);
    const z1 = a.body.zahlungen.find((z) => z.rechnung === "in_z1");
    assert.deepEqual([z1.plan, z1.kontoId, z1.name, z1.twitch, z1.betragCent, z1.bezahlt], ["vip", "k1", "Maxi", "maxi_pro", 400, 2000]);
    assert.equal(a.body.zahlungen.find((z) => z.rechnung === "in_z2").twitch, "");
    assert.ok(a.body.zahlungen.findIndex((z) => z.rechnung === "in_z1") < a.body.zahlungen.findIndex((z) => z.rechnung === "in_z2"), "neueste zuerst");
    assert.equal(abgleiche, 1);
    await ruf("/zahlungen");
    assert.equal(abgleiche, 1, "innerhalb von 5 Minuten kein zweiter Abgleich");
    await ruf("/zahlungen?abgleich=1");
    assert.equal(abgleiche, 2);
    kaputt = true;
    uhr.t += 6 * 60 * 1000;
    const b = await ruf("/zahlungen");
    assert.equal(abgleiche, 3);
    assert.match(b.body.abgleich.fehler, /Stripe/);
    assert.equal(b.body.zahlungen.length >= 2, true, "Gespeichertes kommt trotzdem");
  } finally {
    await new Promise((r) => server.close(r));
  }
});
