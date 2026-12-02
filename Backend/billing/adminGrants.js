// billing/adminGrants.js — Admin-Reiter „Abos“: ein Abo von Hand vergeben (ohne Bezahlung), befristet oder dauerhaft,
// und wieder nehmen. Dazu die Liste der bezahlten Abos zur Übersicht. Seit 26.11.2026 für beide Pläne: das
// Streamer-Abo (premium, Tabellen grants/subscriptions) und den VIP-Pass des Partykellers (vip, plan_grants/plan_subs).
// Dazu der Zahlverlauf der Abos für den Reiter „Käufe“. Nur für den Betreiber.
//
//   GET    /api/billing/admin/abos?plan=premium|vip       { plan, freischaltungen: [...], bezahlt: [...] }
//   POST   /api/billing/admin/abos            { login, tage, notiz, plan }  → Twitch-Name wird zu seiner ID aufgelöst
//   DELETE /api/billing/admin/abos/:twitchId?plan=premium|vip
//   GET    /api/billing/admin/zahlungen?abgleich=1         { zahlungen: [...], summen, abgleich: { um, fehler? } }
//          Monatszahlungen der Abos, neueste zuerst. Vorher wird mit Stripe abgeglichen (höchstens alle 5 Minuten,
//          mit abgleich=1 sofort) — so erscheinen auch Zahlungen, die vor dem Webhook-Ereignis invoice.paid lagen.
//
// Eine Freischaltung ist nur ein Eintrag in der Tabelle grants bzw. plan_grants (billingStore.js); ob jemand das Abo
// hat, entscheidet weiter allein entitlements.js. Mit Stripe hat das nichts zu tun — es wird nichts berechnet und
// nichts gekündigt.
const express = require("express");
const defaultStore = require("./billingStore");

const TAG_MS = 24 * 60 * 60 * 1000;
const MAX_TAGE = 3650;
const LOGIN_RE = /^[a-z0-9][a-z0-9_]{2,24}$/;
const PLAENE = new Set(["premium", "vip"]);
const ABGLEICH_MS = 5 * 60 * 1000;
const ABGLEICH_WARTEN_MS = 15000;

/**
 * @param {object} deps
 * @param {Function} deps.requireAuth
 * @param {(req: object) => boolean} deps.istBetreiber
 * @param {(login: string) => Promise<{ id: string, login: string, name: string } | null>} deps.twitchNutzer
 *   Twitch-Konto zu einem Login (null = gibt es nicht); darf werfen, wenn Twitch nicht erreichbar ist
 * @param {(twitchId: string, info: { bis: number, plan: string }) => void} [deps.benachrichtige]  Hinweis an den Beschenkten (Glocke)
 * @param {(twitchId: string) => { kontoId?: string, name?: string, twitch?: string } | null} [deps.namen]
 *   Konto der Website zu einer Twitch-ID (für Namen in den Listen)
 * @param {() => Promise<object>} [deps.abgleichen]  Abgleich mit Stripe (billingService.abgleich); fehlt er, nur Gespeichertes
 */
function createAboAdminRouter({ requireAuth, istBetreiber, twitchNutzer, benachrichtige = null, namen = () => null, abgleichen = null, store = defaultStore, now = Date.now }) {
  const router = express.Router();
  router.use(requireAuth, (req, res, next) => (istBetreiber(req) ? next() : res.status(403).json({ error: "Access Denied" })));

  const planVon = (v) => (PLAENE.has(String(v || "")) ? String(v) : "premium");
  const name = (twitchId) => {
    try {
      return (twitchId && namen(String(twitchId))) || null;
    } catch {
      return null;
    }
  };

  const liste = (plan) => {
    const t = now();
    const vip = plan === "vip";
    return {
      plan,
      freischaltungen: (vip ? store.listPlanGrants("vip") : store.listGrants()).map((g) => ({
        twitchId: g.twitch_id, login: g.login || "", notiz: g.note || "", bis: g.until || 0, seit: g.created_at,
        aktiv: !g.until || g.until > t,
      })),
      bezahlt: (vip ? store.listPlanSubs("vip") : store.listSubscriptions()).map((s) => {
        const n = name(s.twitch_id);
        return { twitchId: s.twitch_id, name: n?.twitch || n?.name || "", status: s.status, bis: s.current_period_end || 0, gekuendigt: !!s.cancel_at_period_end };
      }),
    };
  };

  router.get("/abos", (req, res) => res.json(liste(planVon(req.query.plan))));

  router.post("/abos", async (req, res, next) => {
    try {
      const plan = planVon(req.body?.plan);
      const login = String(req.body?.login || "").trim().toLowerCase().replace(/^@/, "");
      if (!LOGIN_RE.test(login)) return res.status(400).json({ error: "Das ist kein gültiger Twitch-Name." });
      const tage = Math.floor(Number(req.body?.tage) || 0);
      if (tage < 0 || tage > MAX_TAGE) return res.status(400).json({ error: `Dauer: 0 (dauerhaft) bis ${MAX_TAGE} Tage.` });
      const notiz = String(req.body?.notiz || "").trim().slice(0, 120);

      let nutzer;
      try {
        nutzer = await twitchNutzer(login);
      } catch (e) {
        console.error("[abo-admin] Twitch-Suche:", e?.message || e);
        return res.status(503).json({ error: "Twitch ist gerade nicht erreichbar. Bitte gleich noch einmal." });
      }
      if (!nutzer) return res.status(404).json({ error: `Den Twitch-Kanal „${login}“ gibt es nicht.` });

      const t = now();
      const bis = tage > 0 ? t + tage * TAG_MS : 0;
      if (plan === "vip") store.setPlanGrant(nutzer.id, "vip", notiz, bis, t, nutzer.login);
      else store.setGrant(nutzer.id, notiz, bis, t, nutzer.login);
      if (benachrichtige) {
        try { benachrichtige(nutzer.id, { bis, plan }); } catch (e) { console.error("[abo-admin] Hinweis:", e?.message || e); }
      }
      return res.json({ ...liste(plan), neu: { twitchId: nutzer.id, login: nutzer.login, name: nutzer.name, bis } });
    } catch (e) {
      return next(e);
    }
  });

  router.delete("/abos/:twitchId", (req, res) => {
    const plan = planVon(req.query.plan);
    const id = String(req.params.twitchId || "");
    if (!/^\d{1,20}$/.test(id)) return res.status(400).json({ error: "Ungültige ID." });
    if (plan === "vip") store.removePlanGrant(id, "vip");
    else store.removeGrant(id);
    res.json(liste(plan));
  });

  // ── Zahlverlauf der Abos ──────────────────────────────────────────────────────────────────────────────────────
  let abgleichUm = 0;
  let abgleichFehler = "";
  let laeuft = null;
  async function vielleichtAbgleichen(sofort) {
    if (!abgleichen) return;
    if (!sofort && now() - abgleichUm < ABGLEICH_MS) return;
    // (zwei Aufrufe zugleich teilen sich einen Abgleich)
    laeuft = laeuft || (async () => {
      try {
        let uhr;
        await Promise.race([abgleichen(), new Promise((_, nein) => { uhr = setTimeout(() => nein(new Error("Stripe antwortet nicht")), ABGLEICH_WARTEN_MS); })]).finally(() => clearTimeout(uhr));
        abgleichFehler = "";
      } catch (e) {
        console.error("[abo-admin] Abgleich mit Stripe:", e?.message || e);
        abgleichFehler = "Der Abgleich mit Stripe hat nicht geklappt — gezeigt wird, was gespeichert ist.";
      } finally {
        abgleichUm = now();
        laeuft = null;
      }
    })();
    await laeuft;
  }

  router.get("/zahlungen", async (req, res, next) => {
    try {
      await vielleichtAbgleichen(req.query.abgleich === "1");
      const zahlungen = store.listAboZahlungen(Number(req.query.limit) || 500).map((z) => {
        const n = name(z.twitch_id);
        return {
          rechnung: z.rechnung, plan: z.plan, twitchId: z.twitch_id, kontoId: n?.kontoId || "", name: n?.name || "", twitch: n?.twitch || "",
          betragCent: z.cent, waehrung: z.waehrung, bezahlt: z.bezahlt, zurueck: z.zurueck || 0, grund: z.grund || "",
        };
      });
      res.json({ zahlungen, summen: store.aboSummen(), abgleich: { um: abgleichUm, aktiv: !!abgleichen, ...(abgleichFehler ? { fehler: abgleichFehler } : {}) } });
    } catch (e) {
      next(e);
    }
  });

  return router;
}

module.exports = { createAboAdminRouter };
