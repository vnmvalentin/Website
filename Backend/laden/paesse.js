// laden/paesse.js — verschenkte Pässe (Runde 60, 01.12.2026): jemand zahlt EINMAL und ein anderes Konto bekommt das
// Premium-Abo oder den VIP-Pass für eine feste Zeit. Das ist kein Abo auf fremde Rechnung: nichts verlängert sich,
// nichts muss gekündigt werden. Freigeschaltet wird über die vorhandenen Freischaltungen von Hand in billing.db
// (Premium → grants, VIP → plan_grants, jeweils mit Ablauf) — dieselben, die der Admin-Reiter „Abos“ schreibt.
//
// Regeln (passLage):
//   - Betreiber oder unbefristet freigeschaltet        → schenken geht nicht (er hat ihn schon für immer)
//   - laufendes, NICHT gekündigtes Abo                 → schenken geht nicht (es verlängert sich von selbst; die
//                                                        geschenkte Zeit liefe daneben her und wäre verschenkt)
//   - gekündigtes Abo, das noch läuft                  → die geschenkte Zeit beginnt an dessen Ende
//   - befristete Freischaltung, die noch läuft         → die geschenkte Zeit hängt hinten an
//   - sonst                                            → beginnt sofort
//
// Preis: derselbe wie im Abo (PASS_CENT_JE_MONAT, gleich halten mit dem Preis bei Stripe und mit PREMIUM_PRICE /
// VIP_PRICE in Frontend/src/utils/billingApi.js), ohne Rabatt für längere Laufzeiten. Der Preis steht direkt im
// Aufruf der Bezahlseite — in Stripe muss dafür nichts angelegt werden.
'use strict';

const TAG_MS = 24 * 60 * 60 * 1000;

const PASS_PLAENE = {
  premium: { name: { de: 'Premium-Abo', en: 'Premium subscription' } },
  vip: { name: { de: 'VIP-Pass', en: 'VIP Pass' } },
};
const PASS_CENT_JE_MONAT = { premium: 400, vip: 400 };
// Monate → Tage Laufzeit (ein Monat = 30 Tage; so steht es auch im Geschenk-Fenster und in den AGB)
const PASS_LAUFZEITEN = { 1: 30, 3: 90, 6: 180, 12: 360 };

const passGueltig = (plan, monate) => Object.hasOwn(PASS_PLAENE, plan) && Object.hasOwn(PASS_LAUFZEITEN, String(monate));
const passPreisCent = (plan, monate) => PASS_CENT_JE_MONAT[plan] * Number(monate);
const passTage = (monate) => PASS_LAUFZEITEN[String(monate)];
const passId = (plan, monate) => `pass:${plan}:${monate}`;
/** „pass:vip:3“ → { plan, monate } oder null */
function lesePassId(id) {
  const m = /^pass:([a-z]+):(\d+)$/.exec(String(id || ''));
  return m && passGueltig(m[1], Number(m[2])) ? { plan: m[1], monate: Number(m[2]) } : null;
}
/** Für den Katalog: [{ plan, name, laufzeiten: [{ monate, tage, cent }] }] */
const passAngebot = () => Object.keys(PASS_PLAENE).map((plan) => ({
  plan, name: PASS_PLAENE[plan].name,
  laufzeiten: Object.keys(PASS_LAUFZEITEN).map(Number).map((monate) => ({ monate, tage: passTage(monate), cent: passPreisCent(plan, monate) })),
}));

/**
 * Anbindung an billing/ (billingStore + entitlements). Tests geben eine Attrappe mit derselben Form.
 * @param {object} deps
 * @param {object} deps.store          billing/billingStore.js
 * @param {{ GRACE_MS: number }} deps.entitlements
 * @param {() => string} [deps.betreiberId]
 */
function createPaesse({ store, entitlements, betreiberId = () => String(process.env.STREAMER_TWITCH_ID || ''), now = Date.now }) {
  const LIVE = new Set(['active', 'trialing', 'past_due']);
  const grantVon = (id, plan) => (plan === 'vip' ? store.planGrantOf(id, 'vip') : store.grantOf(id));
  const aboVon = (id, plan) => (plan === 'vip' ? store.planSubOf(id, 'vip') : store.subscriptionOf(id));

  /**
   * Lässt sich diesem Twitch-Konto der Plan schenken, und ab wann liefe die geschenkte Zeit?
   * @returns {{ moeglich: boolean, grund: null|'betreiber'|'dauerhaft'|'abo-laeuft', ab: number, hatBis: number }}
   *   ab: Beginn der geschenkten Zeit (ms); hatBis: so lange hat er den Plan schon (0 = gar nicht)
   */
  function passLage(twitchId, plan) {
    const id = String(twitchId || '');
    const t = now();
    if (betreiberId() && id === betreiberId()) return { moeglich: false, grund: 'betreiber', ab: t, hatBis: 0 };
    const grant = grantVon(id, plan);
    if (grant && !grant.until) return { moeglich: false, grund: 'dauerhaft', ab: t, hatBis: 0 };
    const grantBis = grant && grant.until > t ? grant.until : 0;
    const abo = aboVon(id, plan);
    const aboEnde = Number(abo?.current_period_end) || 0;
    const aboLaeuft = Boolean(abo) && LIVE.has(abo.status) && aboEnde + entitlements.GRACE_MS > t;
    if (aboLaeuft && !abo.cancel_at_period_end) return { moeglich: false, grund: 'abo-laeuft', ab: t, hatBis: aboEnde };
    const hatBis = Math.max(grantBis, aboLaeuft ? aboEnde : 0);
    return { moeglich: true, grund: null, ab: Math.max(t, hatBis), hatBis };
  }

  /**
   * Geschenkte Zeit eintragen (nach der Zahlung). Hängt an, was schon läuft; bei „dauerhaft“ / Betreiber ändert sich
   * nichts (uebersprungen). Läuft inzwischen doch ein Abo, beginnt die Zeit an dessen bezahltem Ende.
   * @returns {{ bis: number, uebersprungen: string|null }}
   */
  function verlaengere(twitchId, plan, tage, { von = '', login = '' } = {}) {
    const id = String(twitchId);
    const lage = passLage(id, plan);
    if (lage.grund === 'betreiber' || lage.grund === 'dauerhaft') return { bis: 0, uebersprungen: lage.grund };
    const ab = Math.max(now(), lage.hatBis, grantVon(id, plan)?.until || 0);
    const bis = ab + tage * TAG_MS;
    const notiz = `Geschenk${von ? ` von ${von}` : ''}`.slice(0, 120);
    if (plan === 'vip') store.setPlanGrant(id, 'vip', notiz, bis, now(), login);
    else store.setGrant(id, notiz, bis, now(), login);
    return { bis, uebersprungen: null };
  }

  /** Erstattung/Rückbuchung eines Geschenks: die Zeit wieder abziehen; bleibt nichts übrig, fällt die Freischaltung weg */
  function kuerze(twitchId, plan, tage) {
    const id = String(twitchId);
    const grant = grantVon(id, plan);
    if (!grant || !grant.until) return false; // nichts da oder unbefristet (vom Betreiber) — nicht anfassen
    const bis = grant.until - tage * TAG_MS;
    if (bis <= now()) {
      if (plan === 'vip') store.removePlanGrant(id, 'vip'); else store.removeGrant(id);
    } else if (plan === 'vip') store.setPlanGrant(id, 'vip', grant.note || '', bis, now(), grant.login || '');
    else store.setGrant(id, grant.note || '', bis, now(), grant.login || '');
    return true;
  }

  /** Geschenkte Monate für die Treue-Stufen im Partykeller mitzählen (billing/vipTreue.js), wenn es die Zählung gibt */
  const zaehleMonate = (twitchId, plan, monate) => { try { store.addPlanMonate?.(String(twitchId), plan, monate); } catch { /* Zählung ist Beiwerk */ } };

  return { passLage, verlaengere, kuerze, zaehleMonate };
}

module.exports = { PASS_PLAENE, PASS_CENT_JE_MONAT, PASS_LAUFZEITEN, TAG_MS, passGueltig, passPreisCent, passTage, passId, lesePassId, passAngebot, createPaesse };
