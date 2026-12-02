// npm test -- laden — Warenkorb und Geschenke (Runde 60, 01.12.2026), ohne Netz: Stripe ist eine Attrappe, alle
// Datenbanken liegen im Temp-Ordner. Prüft: mehrere Designs in EINER Zahlung (jeder Posten eine Buchung, Sitzung nur
// einmal), Erstattung nimmt alle Posten zurück, Geschenk an ein anderes Konto (Besitz beim Beschenkten, „von“ im Fenster
// „Neu im Inventar“, Mitteilung mit Thema „geschenke“), was vorher abgelehnt wird (hat der Empfänger schon, sich selbst,
// unbekannter Name, zu viele Geschenke am Tag), verschenkte Pässe (anhängen, laufendes Abo, Erstattung) und die Routen.
'use strict';

process.env.BILLING_DB = ':memory:';
process.env.STRIPE_SECRET_KEY = 'sk_test_x';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_x';
process.env.FRONTEND_URL = 'https://example.test/';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const express = require('express');
const { createLadenStore } = require('../ladenStore');
const { createLadenDienst, KORB_MAX, GESCHENKE_JE_TAG, packePosten, lesePosten } = require('../ladenDienst');
const { createLadenRouter } = require('../ladenRoutes');
const { createPaesse, passPreisCent, passTage, passAngebot, lesePassId, TAG_MS, PASS_CENT_JE_MONAT } = require('../paesse');
const { createBillingService, registriereEinmalkauf, registriereRuecknahme } = require('../../billing/billingService');

const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'laden-korb-'));
test.after(() => fs.rmSync(ordner, { recursive: true, force: true }));
const still = { error() {}, warn() {} };

const A = (id, extra = {}) => ({ id, spiel: 'sacrifice-and-sigils', name: { de: `De ${id}`, en: `En ${id}` }, text: { de: 't', en: 't' }, preisCent: 199, ...extra });
const ARTIKEL = [A('ss-eins'), A('ss-zwei', { preisCent: 299 }), A('ss-drei'), { ...A('ss-nurkk'), preisCent: undefined, preisKk: 500 }];

function fakeStripe() {
  const calls = [];
  return { calls, checkout: { sessions: { create: async (p) => { calls.push(p); return { url: 'https://stripe.test/pay' }; } } }, refunds: { create: async () => {} } };
}
const KONTEN = { kA: { name: 'Anna', twitch: { id: 't-a' } }, kB: { name: 'Bert', twitch: { id: 't-b' } }, kC: { name: 'Cleo', twitch: { id: 't-c' } } };
const fakeKonten = () => ({ meldeErfolge() {}, entziehErfolg: () => true, ansicht: (k) => KONTEN[k] || null });
// Empfänger-Suche: Twitch-Name → Konto; „weg“ = Twitch antwortet nicht
const sucheEmpfaenger = async (login) => {
  if (login === 'weg') throw new Error('Twitch 500');
  const k = { anna: 'kA', bert: 'kB', cleo: 'kC' }[login];
  return k ? { kontoId: k, name: KONTEN[k].name, twitchId: KONTEN[k].twitch.id, login } : null;
};
/** billingStore-Attrappe für Pässe */
function fakeBilling() {
  const grants = new Map();
  const plan = new Map();
  const subs = new Map();
  const bonus = [];
  return {
    grants, plan, subs, bonus,
    grantOf: (id) => grants.get(id) || null,
    setGrant: (id, note, until, _n, login) => grants.set(id, { note, until, login }),
    removeGrant: (id) => grants.delete(id),
    planGrantOf: (id) => plan.get(id) || null,
    setPlanGrant: (id, _p, note, until, _n, login) => plan.set(id, { note, until, login }),
    removePlanGrant: (id) => plan.delete(id),
    subscriptionOf: () => null,
    planSubOf: (id) => subs.get(id) || null,
    addPlanMonate: (id, p, m) => bonus.push([id, p, m]),
  };
}
function aufbau(name, { uhr = { t: 1_000_000 }, mitPaessen = true } = {}) {
  const store = createLadenStore({ datei: path.join(ordner, `${name}.db`), now: () => uhr.t });
  const stripe = fakeStripe();
  const glocke = [];
  const billing = fakeBilling();
  const paesse = createPaesse({ store: billing, entitlements: { GRACE_MS: 3 * TAG_MS }, betreiberId: () => 't-chef', now: () => uhr.t });
  const dienst = createLadenDienst({
    store, kontoStore: fakeKonten(), stripe: () => stripe, melde: async (n) => { glocke.push(n); }, empfaenger: sucheEmpfaenger,
    paesse: mitPaessen ? paesse : null, frontendUrl: 'https://example.test/', artikel: ARTIKEL, sets: [], now: () => uhr.t, log: still,
  });
  return { store, stripe, glocke, billing, paesse, dienst, uhr };
}
const sitzung = (id, metadata, betrag, pi = `pi_${id}`) => ({ id, metadata, client_reference_id: metadata.konto_id, amount_total: betrag, payment_intent: pi });

test('Posten in Stripes metadata: je Wert höchstens 500 Zeichen, hin und zurück gleich', () => {
  const posten = Array.from({ length: KORB_MAX }, (_, i) => ({ artikelId: `pk-ein-ziemlich-langer-artikelname-nummer-${i}`, betragCent: 199 + i }));
  const m = packePosten(posten);
  assert.ok(Object.keys(m).length > 1, 'verteilt sich auf mehrere Schlüssel');
  for (const v of Object.values(m)) assert.ok(v.length <= 500);
  assert.deepEqual(lesePosten(m), posten);
  assert.deepEqual(lesePosten({}), []);
});

test('Warenkorb: eine Bezahlseite mit einem Posten je Design; Leeres, Fremdes, schon Gekauftes und Kronkorken-Stücke lehnt er ab', async () => {
  const { store, stripe, dienst } = aufbau('korb1');
  try {
    assert.deepEqual(await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: [] }), { fehler: 'leer' });
    assert.deepEqual(await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: ['ss-eins', 'gibts-nicht'] }), { fehler: 'artikel' });
    assert.deepEqual(await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: ['ss-eins', 'ss-nurkk'] }), { fehler: 'nur-kronkorken', ids: ['ss-nurkk'] });
    assert.equal((await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: Array.from({ length: KORB_MAX + 1 }, (_, i) => `x${i}`) })).fehler, 'zu-viele');
    store.verbuche({ sessionId: 'cs_alt', kontoId: 'kA', typ: 'artikel', artikelId: 'ss-drei', betragCent: 199 });
    assert.deepEqual(await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: ['ss-eins', 'ss-drei'] }), { fehler: 'schon', ids: ['ss-drei'] });
    assert.equal(stripe.calls.length, 0);

    // doppelt genannte Designs zählen einmal
    assert.deepEqual(await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: ['ss-eins', 'ss-zwei', 'ss-eins'], lang: 'en', returnPath: 'https://boese.test' }), { url: 'https://stripe.test/pay' });
    const p = stripe.calls[0];
    assert.equal(p.mode, 'payment');
    assert.deepEqual(p.line_items.map((l) => [l.price_data.unit_amount, l.price_data.product_data.name, l.quantity]), [[199, 'En ss-eins', 1], [299, 'En ss-zwei', 1]]);
    assert.equal(p.metadata.art, 'laden');
    assert.equal(p.metadata.typ, 'korb');
    assert.equal(p.metadata.fuer_konto, '');
    assert.equal(p.metadata.posten_1, 'ss-eins:199,ss-zwei:299');
    assert.deepEqual(p.payment_intent_data.metadata, p.metadata);
    assert.equal(p.success_url, 'https://example.test/laden?kauf=ok', 'Rückweg nur auf eigene Seiten');
    assert.match(p.payment_intent_data.description, /right of withdrawal/);
  } finally { store.close(); }
});

test('Warenkorb bezahlt: alles gehört dem Käufer, jede Sitzung nur einmal, „Neu im Inventar“ zeigt alle, Erstattung nimmt alle zurück', async () => {
  const { store, glocke, dienst } = aufbau('korb2');
  try {
    const s = sitzung('cs_k', { art: 'laden', konto_id: 'kA', typ: 'korb', fuer_konto: '', posten_1: 'ss-eins:199,ss-zwei:299' }, 498);
    assert.equal(await dienst.abschliessen(s), true);
    assert.equal(await dienst.abschliessen(s), false, 'doppelt zugestellt');
    assert.deepEqual(store.besitz('kA'), ['ss-eins', 'ss-zwei']);
    assert.deepEqual(store.summen(), { artikel: { anzahl: 2, cent: 498 } }, 'je Posten eine Buchung mit seinem Preis');
    assert.deepEqual(dienst.neu('kA').kaeufe.map((k) => [k.artikelId, k.von]), [['ss-eins', null], ['ss-zwei', null]]);
    assert.equal(glocke.length, 1);
    assert.match(glocke[0].text.de, /De ss-eins und 1 weiteres gehören jetzt dir/);
    assert.equal(glocke[0].nurGlocke, true);
    // Kaufverlauf: zwei Zeilen
    assert.deepEqual(dienst.kaufListe().map((z) => [z.artikelId, z.betragCent, z.fuerName]).sort(), [['ss-eins', 199, ''], ['ss-zwei', 299, '']]);

    // Erstattung der einen Zahlung nimmt beide Designs
    assert.equal(dienst.ruecknahme({ paymentIntent: 'pi_cs_k', grund: 'erstattet' }), true);
    assert.deepEqual(store.besitz('kA'), []);
    assert.deepEqual(store.summen(), {});
    assert.equal(dienst.ruecknahme({ paymentIntent: 'pi_cs_k', grund: 'erstattet' }), false);

    // Sitzung ohne Posten wird nicht verbucht
    assert.equal(await dienst.abschliessen(sitzung('cs_leer', { art: 'laden', konto_id: 'kA', typ: 'korb' }, 0)), false);
  } finally { store.close(); }
});

test('Geschenk: nur an Konten mit Twitch, nicht an sich selbst, nicht was der Empfänger schon hat; Vorschau nennt es vorher', async () => {
  const { store, stripe, dienst } = aufbau('gesch1');
  try {
    store.verbuche({ sessionId: 'cs_b', kontoId: 'kB', typ: 'artikel', artikelId: 'ss-zwei', betragCent: 299 });
    assert.deepEqual(await dienst.findeEmpfaenger({ kontoId: 'kA', name: 'niemand' }), { fehler: 'empfaenger' });
    assert.deepEqual(await dienst.findeEmpfaenger({ kontoId: 'kA', name: 'kein name!' }), { fehler: 'name' });
    assert.deepEqual(await dienst.findeEmpfaenger({ kontoId: 'kA', name: 'weg' }), { fehler: 'twitch' });
    assert.deepEqual(await dienst.findeEmpfaenger({ kontoId: 'kA', name: 'Anna' }), { fehler: 'selbst' });
    assert.deepEqual(await dienst.findeEmpfaenger({ kontoId: 'kA', name: '@Bert', artikelIds: ['ss-eins', 'ss-zwei'], plan: 'vip' }),
      { name: 'Bert', login: 'bert', hat: ['ss-zwei'], pass: { moeglich: true, grund: null, ab: 1_000_000 } });

    assert.deepEqual(await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: ['ss-eins', 'ss-zwei'], fuer: 'bert' }), { fehler: 'empfaenger-hat', ids: ['ss-zwei'] });
    assert.deepEqual(await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: ['ss-eins'], fuer: 'anna' }), { fehler: 'selbst' });
    assert.deepEqual(await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: ['ss-eins'], fuer: 'niemand' }), { fehler: 'empfaenger' });
    assert.equal(stripe.calls.length, 0);

    // Der Käufer darf verschenken, was er selbst schon hat
    store.verbuche({ sessionId: 'cs_a', kontoId: 'kA', typ: 'artikel', artikelId: 'ss-eins', betragCent: 199 });
    assert.deepEqual(await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: ['ss-eins', 'ss-drei'], fuer: 'Bert' }), { url: 'https://stripe.test/pay' });
    const p = stripe.calls[0];
    assert.equal(p.metadata.fuer_konto, 'kB');
    assert.equal(p.metadata.konto_id, 'kA');
    assert.match(p.payment_intent_data.description, /^Geschenk für Bert: De ss-eins, De ss-drei\./);
    assert.match(p.custom_text.submit.message, /Geschenk für Bert/);
  } finally { store.close(); }
});

test('Geschenk bezahlt: Besitz beim Beschenkten mit „von“, Mitteilung an ihn, Glocke beim Schenkenden; Erstattung nimmt es ihm wieder', async () => {
  const { store, glocke, dienst } = aufbau('gesch2');
  try {
    const s = sitzung('cs_g', { art: 'laden', konto_id: 'kA', typ: 'korb', fuer_konto: 'kB', posten_1: 'ss-eins:199,ss-drei:199' }, 398);
    assert.equal(await dienst.abschliessen(s), true);
    // (gleicher Zeitpunkt: die Reihenfolge im Besitz folgt dann der ID)
    assert.deepEqual(store.besitz('kB'), ['ss-drei', 'ss-eins']);
    assert.deepEqual(store.besitz('kA'), [], 'der Käufer bekommt nichts');
    assert.deepEqual(dienst.neu('kB').kaeufe.map((k) => [k.artikelId, k.von]), [['ss-drei', 'Anna'], ['ss-eins', 'Anna']]);
    const [anB, anA] = glocke;
    assert.equal(anB.thema, 'geschenke');
    assert.deepEqual(anB.konten, ['kB']);
    assert.equal(anB.nurGlocke, undefined, 'geht auch als Mitteilung hinaus');
    assert.equal(anB.text.de, 'Anna hat dir De ss-eins und 1 weiteres geschenkt.');
    assert.equal(anB.text.en, 'Anna gifted you En ss-eins and 1 more.');
    assert.deepEqual(anA.konten, ['kA']);
    assert.equal(anA.nurGlocke, true);
    assert.match(anA.text.de, /^Bert hat /);
    assert.deepEqual(dienst.kaufListe().map((z) => [z.kontoId, z.fuerName]), [['kA', 'Bert'], ['kA', 'Bert']]);

    // Hat der Beschenkte dasselbe Stück zusätzlich selbst bezahlt, bleibt es ihm bei der Erstattung des Geschenks
    store.verbuche({ sessionId: 'cs_selbst', kontoId: 'kB', typ: 'artikel', artikelId: 'ss-eins', betragCent: 199, paymentIntent: 'pi_selbst' });
    assert.equal(dienst.ruecknahme({ paymentIntent: 'pi_cs_g', grund: 'rueckbuchung' }), true);
    assert.deepEqual(store.besitz('kB'), ['ss-eins']);

    // Konto des Schenkenden gelöscht: das Geschenk bleibt, der Name ist weg
    await dienst.abschliessen(sitzung('cs_g2', { art: 'laden', konto_id: 'kA', typ: 'korb', fuer_konto: 'kC', posten_1: 'ss-zwei:299' }, 299));
    store.kontoLoeschen('kA');
    assert.deepEqual(dienst.neu('kC').kaeufe.map((k) => [k.artikelId, k.von]), [['ss-zwei', null]]);
    // Konto des Beschenkten zusammengeführt: Besitz und Buchung wandern mit
    store.zusammenfuehren('kB', 'kC');
    assert.equal(store.besitzt('kB', 'ss-zwei'), true);
  } finally { store.close(); }
});

test('Geschenke sind begrenzt: mehr als die erlaubten Bezahlseiten in 24 Stunden gibt es nicht', async () => {
  const uhr = { t: 10 * TAG_MS };
  const { store, dienst } = aufbau('grenze', { uhr });
  try {
    for (let i = 0; i < GESCHENKE_JE_TAG; i += 1) assert.ok((await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: ['ss-eins'], fuer: 'bert' })).url);
    assert.deepEqual(await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: ['ss-eins'], fuer: 'bert' }), { fehler: 'geschenk-grenze' });
    assert.deepEqual(await dienst.checkoutPass({ kontoId: 'kA', plan: 'vip', monate: 1, fuer: 'bert' }), { fehler: 'geschenk-grenze' });
    assert.ok((await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: ['ss-eins'] })).url, 'für sich selbst kaufen geht weiter');
    uhr.t += TAG_MS + 1;
    assert.ok((await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: ['ss-eins'], fuer: 'bert' })).url);
  } finally { store.close(); }
});

test('Pässe: Angebot, Preis wie im Abo, Regeln (dauerhaft, laufendes Abo, gekündigtes Abo, anhängen)', () => {
  assert.deepEqual(passAngebot().map((p) => p.plan), ['premium', 'vip']);
  assert.equal(passPreisCent('vip', 3), 3 * PASS_CENT_JE_MONAT.vip);
  assert.equal(passTage(12), 360);
  assert.deepEqual(lesePassId('pass:vip:3'), { plan: 'vip', monate: 3 });
  assert.equal(lesePassId('pass:vip:2'), null);
  assert.equal(lesePassId('pass:gold:1'), null);

  const uhr = { t: 100 * TAG_MS };
  const b = fakeBilling();
  const p = createPaesse({ store: b, entitlements: { GRACE_MS: 3 * TAG_MS }, betreiberId: () => 't-chef', now: () => uhr.t });
  assert.deepEqual(p.passLage('t-chef', 'vip'), { moeglich: false, grund: 'betreiber', ab: uhr.t, hatBis: 0 });
  assert.deepEqual(p.passLage('t-b', 'vip'), { moeglich: true, grund: null, ab: uhr.t, hatBis: 0 });

  // sofort, dann anhängen
  assert.deepEqual(p.verlaengere('t-b', 'vip', 30, { von: 'Anna', login: 'bert' }), { bis: 130 * TAG_MS, uebersprungen: null });
  assert.deepEqual(b.plan.get('t-b'), { note: 'Geschenk von Anna', until: 130 * TAG_MS, login: 'bert' });
  assert.equal(p.passLage('t-b', 'vip').ab, 130 * TAG_MS);
  assert.equal(p.verlaengere('t-b', 'vip', 90).bis, 220 * TAG_MS);
  // Erstattung des zweiten: zurück auf 130; des ersten: weg
  assert.equal(p.kuerze('t-b', 'vip', 90), true);
  assert.equal(b.plan.get('t-b').until, 130 * TAG_MS);
  assert.equal(p.kuerze('t-b', 'vip', 30), true);
  assert.equal(b.plan.has('t-b'), false);
  assert.equal(p.kuerze('t-b', 'vip', 30), false);

  // unbefristet vom Betreiber: nicht schenkbar, und eine Erstattung fasst es nicht an
  b.grants.set('t-c', { note: 'Freund', until: 0, login: 'cleo' });
  assert.equal(p.passLage('t-c', 'premium').grund, 'dauerhaft');
  assert.deepEqual(p.verlaengere('t-c', 'premium', 30), { bis: 0, uebersprungen: 'dauerhaft' });
  assert.equal(p.kuerze('t-c', 'premium', 30), false);
  assert.equal(b.grants.get('t-c').until, 0);

  // laufendes Abo: nein; gekündigt: ab dessen Ende
  b.subs.set('t-a', { status: 'active', current_period_end: 110 * TAG_MS, cancel_at_period_end: 0 });
  assert.deepEqual(p.passLage('t-a', 'vip'), { moeglich: false, grund: 'abo-laeuft', ab: uhr.t, hatBis: 110 * TAG_MS });
  b.subs.set('t-a', { status: 'active', current_period_end: 110 * TAG_MS, cancel_at_period_end: 1 });
  assert.deepEqual(p.passLage('t-a', 'vip'), { moeglich: true, grund: null, ab: 110 * TAG_MS, hatBis: 110 * TAG_MS });
  assert.equal(p.verlaengere('t-a', 'vip', 30).bis, 140 * TAG_MS);
  // abgelaufenes Abo zählt nicht
  b.subs.set('t-b', { status: 'canceled', current_period_end: 50 * TAG_MS, cancel_at_period_end: 0 });
  assert.equal(p.passLage('t-b', 'vip').ab, uhr.t);
});

test('Pass verschenken: Einmalzahlung mit festem Preis, nach der Zahlung läuft die Zeit beim Beschenkten, Erstattung zieht sie ab', async () => {
  const uhr = { t: 200 * TAG_MS };
  const { store, stripe, glocke, billing, dienst } = aufbau('pass', { uhr });
  try {
    assert.deepEqual(await dienst.checkoutPass({ kontoId: 'kA', plan: 'gold', monate: 1, fuer: 'bert' }), { fehler: 'pass' });
    assert.deepEqual(await dienst.checkoutPass({ kontoId: 'kA', plan: 'vip', monate: 2, fuer: 'bert' }), { fehler: 'pass' });
    assert.deepEqual(await dienst.checkoutPass({ kontoId: 'kA', plan: 'vip', monate: 1, fuer: 'anna' }), { fehler: 'selbst' });
    assert.deepEqual(await dienst.checkoutPass({ kontoId: 'kA', plan: 'vip', monate: 1, fuer: '' }), { fehler: 'name' });
    billing.subs.set('t-c', { status: 'active', current_period_end: 220 * TAG_MS, cancel_at_period_end: 0 });
    assert.deepEqual(await dienst.checkoutPass({ kontoId: 'kA', plan: 'vip', monate: 1, fuer: 'cleo' }), { fehler: 'pass-nicht', grund: 'abo-laeuft' });
    assert.equal(stripe.calls.length, 0);

    assert.deepEqual(await dienst.checkoutPass({ kontoId: 'kA', plan: 'vip', monate: 3, fuer: 'bert' }), { url: 'https://stripe.test/pay' });
    const p = stripe.calls[0];
    assert.equal(p.mode, 'payment', 'kein Abo');
    assert.equal(p.line_items[0].price_data.unit_amount, 1200);
    assert.equal(p.line_items[0].price_data.product_data.name, 'Geschenk für Bert: VIP-Pass (3 Monate)');
    assert.deepEqual({ ...p.metadata }, { art: 'laden', konto_id: 'kA', typ: 'pass', artikel_id: 'pass:vip:3', fuer_konto: 'kB', fuer_twitch: 't-b', fuer_login: 'bert' });

    const s = sitzung('cs_p', p.metadata, 1200);
    assert.equal(await dienst.abschliessen(s), true);
    assert.equal(await dienst.abschliessen(s), false, 'doppelt zugestellt verlängert nicht doppelt');
    assert.equal(billing.plan.get('t-b').until, 290 * TAG_MS);
    assert.equal(billing.plan.get('t-b').note, 'Geschenk von Anna');
    assert.deepEqual(billing.bonus, [['t-b', 'vip', 3]], 'zählt für die Treue-Stufen mit');
    assert.deepEqual(store.summen(), { pass: { anzahl: 1, cent: 1200 } });
    assert.deepEqual(store.besitz('kB'), [], 'ein Pass ist kein Design');
    const [anB] = glocke;
    assert.equal(anB.thema, 'geschenke');
    assert.match(anB.text.de, /^Anna hat dir den VIP-Pass \(3 Monate\) geschenkt\. Gültig bis \d+\. \p{L}+ \d{4}\.$/u);
    assert.equal(anB.url, '/partykeller');
    assert.deepEqual(dienst.kaufListe().map((z) => [z.typ, z.artikelName, z.fuerName]), [['pass', 'VIP-Pass (3 Monate)', 'Bert']]);

    // Premium: „das Premium-Abo“
    await dienst.abschliessen(sitzung('cs_p2', { art: 'laden', konto_id: 'kA', typ: 'pass', artikel_id: 'pass:premium:1', fuer_konto: 'kB', fuer_twitch: 't-b' }, 400));
    assert.equal(billing.grants.get('t-b').until, 230 * TAG_MS);
    assert.match(glocke[2].text.de, /^Anna hat dir das Premium-Abo \(1 Monat\) geschenkt\./);

    // Erstattung
    assert.equal(dienst.ruecknahme({ paymentIntent: 'pi_cs_p', grund: 'erstattet' }), true);
    assert.equal(billing.plan.has('t-b'), false);
    assert.equal(billing.grants.get('t-b').until, 230 * TAG_MS, 'der andere Pass bleibt');

    // unvollständige Sitzung
    assert.equal(await dienst.abschliessen(sitzung('cs_p3', { art: 'laden', konto_id: 'kA', typ: 'pass', artikel_id: 'pass:vip:5', fuer_konto: 'kB', fuer_twitch: 't-b' }, 400)), false);
  } finally { store.close(); }
});

test('Ohne Anbindung: keine Geschenke, keine Pässe — der Warenkorb für sich selbst geht trotzdem', async () => {
  const store = createLadenStore({ datei: path.join(ordner, 'ohne.db') });
  const stripe = fakeStripe();
  try {
    const dienst = createLadenDienst({ store, kontoStore: fakeKonten(), stripe: () => stripe, frontendUrl: 'https://example.test', artikel: ARTIKEL, sets: [], log: still });
    assert.equal(dienst.geschenkeAn(), false);
    assert.deepEqual(dienst.paesse(), []);
    assert.deepEqual(await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: ['ss-eins'], fuer: 'bert' }), { fehler: 'aus' });
    assert.deepEqual(await dienst.checkoutPass({ kontoId: 'kA', plan: 'vip', monate: 1, fuer: 'bert' }), { fehler: 'aus' });
    assert.ok((await dienst.checkoutKorb({ kontoId: 'kA', artikelIds: ['ss-eins'] })).url);
  } finally { store.close(); }
});

test('Routen: Warenkorb, Geschenk und Pass über /checkout, Vorschau über /empfaenger, Katalog nennt das Angebot', async () => {
  const { store, stripe, dienst } = aufbau('routen');
  const app = express();
  app.use(express.json());
  const konto = (req, res, next) => { req.kontoId = req.get('x-konto') || null; next(); };
  app.use('/api/laden', createLadenRouter({
    dienst, store, optionalKonto: konto,
    requireKonto: (req, res, next) => konto(req, res, () => (req.kontoId ? next() : res.status(401).json({ error: 'anmelden' }))),
    log: still,
  }));
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const basis = `http://127.0.0.1:${server.address().port}/api/laden`;
  const post = async (pfad, body, k = 'kA') => {
    const r = await fetch(`${basis}${pfad}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(k ? { 'x-konto': k } : {}) }, body: JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  };
  try {
    const kat = await (await fetch(`${basis}/katalog`)).json();
    assert.equal(kat.geschenke, true);
    assert.equal(kat.korbMax, KORB_MAX);
    assert.deepEqual(kat.paesse.find((p) => p.plan === 'vip').laufzeiten.map((l) => [l.monate, l.tage, l.cent]), [[1, 30, 400], [3, 90, 1200], [6, 180, 2400], [12, 360, 4800]]);

    assert.equal((await post('/checkout', { typ: 'korb', artikelIds: ['ss-eins'] })).status, 400, 'Zustimmung Pflicht');
    assert.equal((await post('/checkout', { typ: 'korb', artikelIds: ['ss-eins'], zustimmung: true }, null)).status, 401);
    const ok = await post('/checkout', { typ: 'korb', artikelIds: ['ss-eins', 'ss-zwei'], zustimmung: true });
    assert.deepEqual([ok.status, ok.body.url], [200, 'https://stripe.test/pay']);
    assert.equal(stripe.calls[0].line_items.length, 2);
    // Warenkorb only (02.12.2026): der Einzelkauf eines Designs ist an der Schnittstelle zu, es öffnet sich keine Bezahlseite
    const einzeln = await post('/checkout', { typ: 'artikel', artikelId: 'ss-eins', zustimmung: true });
    assert.deepEqual([einzeln.status, einzeln.body.fehler, stripe.calls.length], [400, 'korb', 1]);

    store.verbuche({ sessionId: 'cs_b', kontoId: 'kB', typ: 'artikel', artikelId: 'ss-zwei', betragCent: 299 });
    const hat = await post('/checkout', { typ: 'korb', artikelIds: ['ss-eins', 'ss-zwei'], fuer: 'bert', zustimmung: true });
    assert.deepEqual([hat.status, hat.body.fehler, hat.body.ids], [409, 'empfaenger-hat', ['ss-zwei']]);
    assert.deepEqual([(await post('/checkout', { typ: 'korb', artikelIds: ['ss-eins'], fuer: 'niemand', zustimmung: true })).status], [404]);
    assert.equal((await post('/checkout', { typ: 'korb', artikelIds: ['ss-eins'], fuer: 'weg', zustimmung: true })).status, 503);
    assert.equal((await post('/checkout', { typ: 'pass', plan: 'vip', monate: 6, fuer: 'bert', zustimmung: true })).status, 200);
    assert.equal(stripe.calls.at(-1).line_items[0].price_data.unit_amount, 2400);
    assert.equal((await post('/checkout', { typ: 'pass', plan: 'vip', monate: 6, zustimmung: true })).body.fehler, 'name', 'ein Pass für sich selbst ist das Abo, kein Geschenk');

    const v = await post('/empfaenger', { name: 'Bert', artikelIds: ['ss-eins', 'ss-zwei'], plan: 'premium' });
    assert.deepEqual([v.status, v.body.name, v.body.hat, v.body.pass.moeglich], [200, 'Bert', ['ss-zwei'], true]);
    assert.equal((await post('/empfaenger', { name: 'niemand' })).status, 404);
    assert.equal((await post('/empfaenger', { name: 'anna' })).body.fehler, 'selbst');
    assert.equal((await post('/empfaenger', { name: 'bert' }, null)).status, 401);
  } finally {
    await new Promise((r) => server.close(r));
    store.close();
  }
});

test('Abo-Webhook reicht Warenkorb und Geschenk-Pass an den Laden weiter (EU-Prüfung gilt für den Käufer)', async () => {
  const { store, billing, dienst } = aufbau('webhook');
  const stripe = fakeStripe();
  const erstattet = [];
  stripe.refunds.create = async (p) => { erstattet.push(p); };
  const service = createBillingService({ stripe, log: still });
  registriereEinmalkauf((s) => dienst.abschliessen(s));
  registriereRuecknahme((r) => dienst.ruecknahme(r));
  try {
    const ereignis = (id, session) => ({ id, type: 'checkout.session.completed', data: { object: session } });
    const korb = { ...sitzung('cs_w1', { art: 'laden', konto_id: 'kA', typ: 'korb', fuer_konto: 'kB', posten_1: 'ss-eins:199,ss-zwei:299' }, 498), payment_status: 'paid', customer_details: { address: { country: 'DE' } } };
    assert.equal(await service.handleEvent(ereignis('evt_k1', korb)), true);
    assert.deepEqual(store.besitz('kB'), ['ss-eins', 'ss-zwei']);
    const pass = { ...sitzung('cs_w2', { art: 'laden', konto_id: 'kA', typ: 'pass', artikel_id: 'pass:vip:1', fuer_konto: 'kB', fuer_twitch: 't-b' }, 400), payment_status: 'paid', customer_details: { address: { country: 'AT' } } };
    await service.handleEvent(ereignis('evt_k2', pass));
    assert.ok(billing.plan.get('t-b').until > 0);
    // außerhalb der EU: erstattet, nichts verbucht
    const us = { ...sitzung('cs_w3', { art: 'laden', konto_id: 'kA', typ: 'korb', fuer_konto: 'kC', posten_1: 'ss-drei:199' }, 199), payment_status: 'paid', customer_details: { address: { country: 'US' } } };
    await service.handleEvent(ereignis('evt_k3', us));
    assert.deepEqual(erstattet, [{ payment_intent: 'pi_cs_w3' }]);
    assert.deepEqual(store.besitz('kC'), []);
    // volle Erstattung des Warenkorbs
    await service.handleEvent({ id: 'evt_k4', type: 'charge.refunded', data: { object: { id: 'ch_1', refunded: true, payment_intent: 'pi_cs_w1' } } });
    assert.deepEqual(store.besitz('kB'), []);
  } finally {
    registriereEinmalkauf(null);
    registriereRuecknahme(null);
    store.close();
  }
});
