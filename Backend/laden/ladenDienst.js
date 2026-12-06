// laden/ladenDienst.js — Laden der Website: Einmalkäufe über Stripe (Bezahlseite im Modus „payment“, Preis direkt
// im Aufruf, nichts muss in Stripe angelegt werden), Verbuchen nach dem Webhook (billing/billingService.js reicht
// Sitzungen mit metadata.art = "laden" hierher), Abzeichen „Unterstützer“, Dankesliste, Besitz für die Spiele.
// Volle Erstattung oder Rückbuchung nimmt den Kauf wieder zurück (ruecknahme, ebenfalls vom Webhook).
//
// Vor jedem Kauf ist die Zustimmung Pflicht, dass die Leistung sofort beginnt und damit das Widerrufsrecht erlischt
// (digitale Inhalte, § 356 Abs. 5 BGB) — der Wortlaut steht im Kauf-Fenster und unter /widerruf.
'use strict';

const { unterstuetzerBetragGueltig, gueltigeArtikel, spielInfo, saisonOffen, gueltigeSets, setPreis, AUSGELAUFEN } = require('./katalog');
const { PK_SETS } = require('./katalogPartykeller');
const { PASS_PLAENE, passGueltig, passPreisCent, passTage, passId, lesePassId, passAngebot } = require('./paesse');

// Warenkorb (Runde 60): höchstens so viele Designs in einer Zahlung
const KORB_MAX = 20;
// Geschenke: so viele Geschenk-Bezahlseiten darf ein Konto in 24 Stunden öffnen (gegen Belästigung)
const GESCHENKE_JE_TAG = 10;
const TAG_MS = 24 * 60 * 60 * 1000;

/**
 * Posten eines Warenkorbs für Stripes metadata (je Wert höchstens 500 Zeichen): „id:cent,id:cent“ auf mehrere
 * Schlüssel posten_1, posten_2 … verteilt. Der Preis je Posten steht mit drin, damit der Kaufverlauf den bezahlten
 * Preis zeigt, auch wenn der Katalog sich bis zum Webhook ändert.
 */
function packePosten(posten) {
  const aus = {};
  let nr = 1;
  let zeile = '';
  for (const p of posten) {
    const stueck = `${p.artikelId}:${p.betragCent}`;
    if (zeile && zeile.length + 1 + stueck.length > 480) { aus[`posten_${nr}`] = zeile; nr += 1; zeile = ''; }
    zeile = zeile ? `${zeile},${stueck}` : stueck;
  }
  if (zeile) aus[`posten_${nr}`] = zeile;
  return aus;
}
function lesePosten(metadata = {}) {
  const posten = [];
  for (let nr = 1; metadata[`posten_${nr}`]; nr += 1) {
    for (const stueck of String(metadata[`posten_${nr}`]).split(',')) {
      const i = stueck.lastIndexOf(':');
      if (i > 0) posten.push({ artikelId: stueck.slice(0, i), betragCent: Number(stueck.slice(i + 1)) || 0 });
    }
  }
  return posten;
}

const RUECKWEGE = new Set(['/laden', '/unterstuetzen', '/profile']);

/**
 * Ausgelaufene Designs (katalog.js AUSGELAUFEN): Wer eines besitzt, besitzt damit auch seinen Ersatz. Der Laden sieht
 * den Speicher nur durch diese Hülle — Besitzliste, „schon gekauft?“, Wunschliste und die Spiele rechnen den Ersatz so
 * überall gleich mit. Wird der alte Kauf erstattet, ist auch der Ersatz wieder weg. In der Datenbank ändert sich nichts.
 */
function mitErsatz(store, ausgelaufen = AUSGELAUFEN) {
  const ersatzVon = new Map(ausgelaufen.filter((a) => a.ersatz).map((a) => [a.id, a.ersatz]));
  if (!ersatzVon.size) return store;
  const besitz = (kontoId) => {
    const ids = store.besitz(kontoId);
    const dazu = [...new Set(ids.map((id) => ersatzVon.get(id)).filter((e) => e && !ids.includes(e)))];
    return dazu.length ? [...ids, ...dazu] : ids;
  };
  const besitzt = (kontoId, artikelId) => store.besitzt(kontoId, artikelId)
    || [...ersatzVon].some(([alt, neu]) => neu === artikelId && store.besitzt(kontoId, alt));
  // Alles andere reicht die Hülle zur Laufzeit durch (auch Funktionen, die ein Test später am Speicher austauscht)
  return new Proxy(store, { get: (ziel, name) => (name === 'besitz' ? besitz : name === 'besitzt' ? besitzt : ziel[name]) });
}

// Steht auf der Bezahlseite und (als Beschreibung der Zahlung) auf dem Beleg von Stripe — damit die Zustimmung zum
// sofortigen Beginn auch in der Bestätigung steht (§ 312f Abs. 3 BGB). Belege per E-Mail im Stripe-Dashboard einschalten.
const BELEG_HINWEIS = {
  de: 'Sie haben ausdrücklich zugestimmt, dass die Bereitstellung sofort beginnt, und bestätigt, dass Ihr Widerrufsrecht damit erlischt.',
  en: 'You expressly agreed that delivery starts immediately and confirmed that you thereby lose your right of withdrawal.',
};

// Verschenkter Pass (Runde 60): eine Leistung über eine Zeit, wie das Abo — das Widerrufsrecht erlischt NICHT; wer
// sofortigen Beginn verlangt, zahlt bei einem Widerruf den Anteil der vergangenen Zeit (Frontend: geschenk.zustimmungPass)
const BELEG_HINWEIS_PASS = {
  de: 'Sie haben ausdrücklich verlangt, dass die geschenkte Laufzeit sofort beginnt. Bei einem Widerruf innerhalb von 14 Tagen ist der Anteil für die bereits vergangene Zeit zu zahlen.',
  en: 'You expressly requested that the gifted period starts immediately. If you withdraw within 14 days, the share for the time that has already passed is payable.',
};

/**
 * @param {object} deps
 * @param {ReturnType<import('./ladenStore').createLadenStore>} deps.store
 * @param {object} deps.kontoStore
 * @param {() => object} deps.stripe        Stripe-Client (Tests: Attrappe)
 * @param {(n: object) => Promise<any>} deps.melde   lib/mitteilungen.js meldeMitteilung
 * @param {(name: string) => Promise<{ kontoId: string, name: string, twitchId: string, login: string } | null>} [deps.empfaenger]
 *   Geschenke (Runde 60): Konto zu einem Twitch-Namen — null, wenn es den Kanal nicht gibt oder er kein Konto hier hat;
 *   wirft, wenn Twitch nicht antwortet. Ohne diese Anbindung gibt es keine Geschenke.
 * @param {ReturnType<import('./paesse').createPaesse>} [deps.paesse]   verschenkte Pässe (billing.db); ohne: keine Pässe
 */
function createLadenDienst({ store: speicher, kontoStore, stripe, melde = async () => null, empfaenger = null, paesse = null, frontendUrl = process.env.FRONTEND_URL || '', artikel = gueltigeArtikel(), sets = null, now = Date.now, log = console }) {
  const store = mitErsatz(speicher);
  const artikelVon = new Map(artikel.map((a) => [a.id, a]));
  // Spiel und Name auch der ausgelaufenen Designs: Blobby Volley erkennt alte Käufe weiter, der Kaufverlauf nennt sie
  const auchAusgelaufen = new Map([...AUSGELAUFEN, ...artikel].map((a) => [a.id, a]));
  // Sets (Runde 53): ohne eigene Liste die aus dem Katalog, soweit es ihre Stücke in diesem Laden gibt (Tests mit
  // eigener Artikelliste bekommen so keine Fehlermeldungen); eine eigene Liste wird voll geprüft
  const setListe = gueltigeSets(sets || PK_SETS.filter((s) => s.teile.every((id) => artikelVon.has(id))), artikel, log);
  const setVon = new Map(setListe.map((s) => [s.id, s]));
  const basis = String(frontendUrl).replace(/\/+$/, '');

  /**
   * Bezahlseite öffnen.
   * @returns {Promise<{ url: string } | { fehler: string }>}
   */
  async function checkout({ kontoId, typ, artikelId = null, betragCent, aufListe = false, returnPath = '/laden', lang = 'de' }) {
    let betrag;
    let name;
    if (typ === 'unterstuetzer') {
      betrag = Number(betragCent);
      if (!unterstuetzerBetragGueltig(betrag)) return { fehler: 'betrag' };
      name = lang === 'en' ? 'Support vnmvalentin.de' : 'Unterstützung für vnmvalentin.de';
    } else if (typ === 'artikel') {
      const a = artikelVon.get(artikelId);
      if (!a) return { fehler: 'artikel' };
      if (!a.preisCent) return { fehler: 'nur-kronkorken' }; // gibt es nur für Kronkorken (kaufeMitKronkorken)
      if (store.besitzt(kontoId, a.id)) return { fehler: 'schon' };
      if (!saisonOffen(a, now())) return { fehler: 'saison' }; // Saison-Stück außerhalb seiner Zeit
      betrag = a.preisCent;
      name = a.name[lang] || a.name.de;
    } else {
      return { fehler: 'typ' };
    }
    store.merkeZustimmung(kontoId, `widerruf-${typ}`);
    const zurueck = `${basis}${RUECKWEGE.has(returnPath) ? returnPath : '/laden'}`;
    const metadata = { art: 'laden', konto_id: kontoId, typ, artikel_id: artikelId || '', auf_liste: aufListe ? '1' : '0' };
    const beleg = BELEG_HINWEIS[lang === 'en' ? 'en' : 'de'];
    const session = await stripe().checkout.sessions.create({
      mode: 'payment',
      // Betrag ist der Endpreis inkl. Umsatzsteuer (AGB); Stripe Tax rechnet den Steueranteil aus der Rechnungsadresse heraus
      line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: betrag, tax_behavior: 'inclusive', product_data: { name } } }],
      automatic_tax: { enabled: true },
      client_reference_id: kontoId,
      metadata,
      payment_intent_data: { metadata, description: `${name}. ${beleg}` },
      custom_text: { submit: { message: beleg } },
      billing_address_collection: 'required',
      locale: lang === 'en' ? 'en' : 'de',
      success_url: `${zurueck}?kauf=ok`,
      cancel_url: `${zurueck}?kauf=abbruch`,
    });
    return { url: session.url };
  }

  // ── Warenkorb und Geschenke (Runde 60, 01.12.2026) ───────────────────────────────────────────────────────────
  const passName = (id, lang = 'de') => { const p = lesePassId(id); return p ? `${PASS_PLAENE[p.plan].name[lang]} (${p.monate} ${lang === 'en' ? (p.monate === 1 ? 'month' : 'months') : (p.monate === 1 ? 'Monat' : 'Monate')})` : ''; };
  const nameVon = (kontoId) => kontoStore.ansicht(kontoId)?.name || '';

  /**
   * Empfänger eines Geschenks zu einem Twitch-Namen. Beschenkt werden können nur Konten, die mit Twitch verknüpft
   * sind: Der Name ist dort eindeutig (Kontonamen der Website sind es nicht), und Pässe hängen an der Twitch-ID.
   * @returns {Promise<{ fehler: string } | { kontoId: string, name: string, twitchId: string, login: string }>}
   *   fehler: aus (keine Anbindung) | name | twitch (Twitch antwortet nicht) | empfaenger (gibt es nicht / kein Konto) | selbst
   */
  async function holeEmpfaenger(kontoId, name) {
    if (!empfaenger) return { fehler: 'aus' };
    const login = String(name || '').trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9_]{2,25}$/.test(login)) return { fehler: 'name' };
    let e;
    try { e = await empfaenger(login); } catch (err) { log.error?.('[laden] Empfänger-Suche:', err?.message || err); return { fehler: 'twitch' }; }
    if (!e || !e.kontoId) return { fehler: 'empfaenger' };
    if (e.kontoId === kontoId) return { fehler: 'selbst' };
    return e;
  }

  /**
   * Vorschau fürs Geschenk-Fenster: Gibt es den Empfänger, welche der Designs hat er schon, und ginge der Pass?
   * @returns {Promise<{ fehler: string } | { name: string, login: string, hat: string[], pass: null | { moeglich: boolean, grund: string|null, ab: number } }>}
   */
  async function findeEmpfaenger({ kontoId, name, artikelIds = [], plan = null }) {
    const e = await holeEmpfaenger(kontoId, name);
    if (e.fehler) return e;
    const hat = artikelIds.filter((id) => artikelVon.has(id) && store.besitzt(e.kontoId, id));
    let pass = null;
    if (plan && paesse && Object.hasOwn(PASS_PLAENE, plan)) {
      const l = paesse.passLage(e.twitchId, plan);
      pass = { moeglich: l.moeglich, grund: l.grund, ab: l.ab };
    }
    return { name: e.name, login: e.login, hat, pass };
  }

  /** Zu viele Geschenk-Bezahlseiten in 24 Stunden? Sonst den Versuch merken (zugleich die Zustimmung des Käufers). */
  function geschenkBremse(kontoId, art) {
    if (store.geschenkVersuche(kontoId, now() - TAG_MS) >= GESCHENKE_JE_TAG) return false;
    store.merkeZustimmung(kontoId, `widerruf-geschenk-${art}`);
    return true;
  }

  const zurueckZu = (returnPath) => `${basis}${RUECKWEGE.has(returnPath) ? returnPath : '/laden'}`;

  /**
   * Bezahlseite für einen Warenkorb: mehrere Designs in EINER Zahlung, für sich selbst oder als Geschenk
   * (`fuer` = Twitch-Name des Empfängers).
   * @returns {Promise<{ url: string } | { fehler: string, ids?: string[] }>}
   *   fehler: leer | zu-viele | artikel | nur-kronkorken | schon (ids) | saison (ids) | geschenk-grenze
   *           | empfaenger-hat (ids) | und die von holeEmpfaenger
   */
  async function checkoutKorb({ kontoId, artikelIds, fuer = null, returnPath = '/laden', lang = 'de' }) {
    const ids = [...new Set((Array.isArray(artikelIds) ? artikelIds : []).map(String))];
    if (!ids.length) return { fehler: 'leer' };
    if (ids.length > KORB_MAX) return { fehler: 'zu-viele' };
    const liste = ids.map((id) => artikelVon.get(id));
    if (liste.some((a) => !a)) return { fehler: 'artikel' };
    if (liste.some((a) => !a.preisCent)) return { fehler: 'nur-kronkorken', ids: liste.filter((a) => !a.preisCent).map((a) => a.id) };
    const zu = liste.filter((a) => !saisonOffen(a, now())).map((a) => a.id);
    if (zu.length) return { fehler: 'saison', ids: zu };

    let an = null;
    if (fuer) {
      an = await holeEmpfaenger(kontoId, fuer);
      if (an.fehler) return an;
      const hat = ids.filter((id) => store.besitzt(an.kontoId, id));
      if (hat.length) return { fehler: 'empfaenger-hat', ids: hat };
      if (!geschenkBremse(kontoId, 'korb')) return { fehler: 'geschenk-grenze' };
    } else {
      const schon = ids.filter((id) => store.besitzt(kontoId, id));
      if (schon.length) return { fehler: 'schon', ids: schon };
      store.merkeZustimmung(kontoId, 'widerruf-korb');
    }

    const en = lang === 'en';
    const posten = liste.map((a) => ({ artikelId: a.id, betragCent: a.preisCent }));
    const metadata = { art: 'laden', konto_id: kontoId, typ: 'korb', fuer_konto: an?.kontoId || '', ...packePosten(posten) };
    const beleg = BELEG_HINWEIS[en ? 'en' : 'de'];
    const namen = liste.map((a) => a.name[lang] || a.name.de).join(', ');
    const kopf = an ? (en ? `Gift for ${an.name}: ` : `Geschenk für ${an.name}: `) : '';
    const zurueck = zurueckZu(returnPath);
    const session = await stripe().checkout.sessions.create({
      mode: 'payment',
      line_items: liste.map((a) => ({ quantity: 1, price_data: { currency: 'eur', unit_amount: a.preisCent, tax_behavior: 'inclusive', product_data: { name: a.name[lang] || a.name.de } } })),
      automatic_tax: { enabled: true },
      client_reference_id: kontoId,
      metadata,
      payment_intent_data: { metadata, description: `${`${kopf}${namen}`.slice(0, 600)}. ${beleg}` },
      custom_text: { submit: { message: an ? `${en ? `Gift for ${an.name}.` : `Geschenk für ${an.name}.`} ${beleg}` : beleg } },
      billing_address_collection: 'required',
      locale: en ? 'en' : 'de',
      success_url: `${zurueck}?kauf=ok`,
      cancel_url: `${zurueck}?kauf=abbruch`,
    });
    return { url: session.url };
  }

  /**
   * Bezahlseite für einen verschenkten Pass (paesse.js): Einmalzahlung, feste Laufzeit, kein Abo.
   * @returns {Promise<{ url: string } | { fehler: string, grund?: string }>}
   *   fehler: aus | pass | pass-nicht (grund: betreiber|dauerhaft|abo-laeuft) | geschenk-grenze | und die von holeEmpfaenger
   */
  async function checkoutPass({ kontoId, plan, monate, fuer, returnPath = '/laden', lang = 'de' }) {
    if (!paesse) return { fehler: 'aus' };
    if (!passGueltig(plan, monate)) return { fehler: 'pass' };
    const an = await holeEmpfaenger(kontoId, fuer);
    if (an.fehler) return an;
    const lage = paesse.passLage(an.twitchId, plan);
    if (!lage.moeglich) return { fehler: 'pass-nicht', grund: lage.grund };
    if (!geschenkBremse(kontoId, 'pass')) return { fehler: 'geschenk-grenze' };

    const en = lang === 'en';
    const id = passId(plan, Number(monate));
    const name = `${en ? `Gift for ${an.name}` : `Geschenk für ${an.name}`}: ${passName(id, en ? 'en' : 'de')}`;
    const metadata = { art: 'laden', konto_id: kontoId, typ: 'pass', artikel_id: id, fuer_konto: an.kontoId, fuer_twitch: an.twitchId, fuer_login: an.login || '' };
    const beleg = BELEG_HINWEIS_PASS[en ? 'en' : 'de'];
    const zurueck = zurueckZu(returnPath);
    const session = await stripe().checkout.sessions.create({
      mode: 'payment',
      line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: passPreisCent(plan, monate), tax_behavior: 'inclusive', product_data: { name } } }],
      automatic_tax: { enabled: true },
      client_reference_id: kontoId,
      metadata,
      payment_intent_data: { metadata, description: `${name}. ${beleg}` },
      custom_text: { submit: { message: beleg } },
      billing_address_collection: 'required',
      locale: en ? 'en' : 'de',
      success_url: `${zurueck}?kauf=ok`,
      cancel_url: `${zurueck}?kauf=abbruch`,
    });
    return { url: session.url };
  }

  /** „A“, „A und 2 weitere“ — für die Glocke */
  function aufzaehlung(ids, lang) {
    const erster = artikelVon.get(ids[0])?.name?.[lang] || ids[0];
    const mehr = ids.length - 1;
    if (!mehr) return erster;
    return lang === 'en' ? `${erster} and ${mehr} more` : `${erster} und ${mehr} weitere${mehr === 1 ? 's' : ''}`;
  }

  /** Geschenk angekommen: Glocke + Mitteilung beim Beschenkten (Thema „geschenke“), Glocke beim Schenkenden */
  function meldeGeschenk({ von, an, was, dazu = null, url, tag }) {
    const vonName = nameVon(von) || { de: 'Jemand', en: 'Someone' };
    const n = (lang) => (typeof vonName === 'string' ? vonName : vonName[lang]);
    try {
      Promise.resolve(melde({
        thema: 'geschenke', konten: [an],
        titel: { de: 'Du hast ein Geschenk bekommen', en: 'You received a gift' },
        text: { de: `${n('de')} hat dir ${was.de} geschenkt.${dazu ? ` ${dazu.de}` : ''}`, en: `${n('en')} gifted you ${was.en}.${dazu ? ` ${dazu.en}` : ''}` },
        url, tag,
      })).catch(() => {});
      Promise.resolve(melde({
        thema: 'laden', konten: [von], nurGlocke: true,
        titel: { de: 'Geschenk angekommen', en: 'Gift delivered' },
        text: { de: `${nameVon(an) || 'Der Empfänger'} hat ${was.de} bekommen.`, en: `${nameVon(an) || 'The recipient'} received ${was.en}.` },
        url: '/laden', tag: `${tag}-von`,
      })).catch(() => {});
    } catch (e) { log.error?.('[laden] Hinweis zum Geschenk:', e.message); }
  }

  /** Bezahlten Warenkorb verbuchen (typ „korb“) */
  function schliesseKorbAb(session, kontoId) {
    const posten = lesePosten(session.metadata).filter((p) => p.artikelId);
    if (!posten.length) { log.error?.(`[laden] Warenkorb ${session.id} ohne Posten — nicht verbucht`); return false; }
    const fuerKonto = session.metadata?.fuer_konto || null;
    const paymentIntent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id || null;
    const r = store.verbucheKorb({ sessionId: session.id, kontoId, fuerKonto, paymentIntent, posten });
    if (!r) return false;
    if (r.schon.length) log.error?.(`[laden] Warenkorb ${session.id}: ${r.schon.join(', ')} besaß das Konto ${fuerKonto || kontoId} schon — bezahlt, aber nichts Neues (ggf. von Hand erstatten)`);
    const ids = posten.map((p) => p.artikelId);
    if (fuerKonto && fuerKonto !== kontoId) {
      const info = spielInfo(artikelVon.get(ids[0])?.spiel);
      meldeGeschenk({ von: kontoId, an: fuerKonto, was: { de: aufzaehlung(ids, 'de'), en: aufzaehlung(ids, 'en') }, url: ids.length === 1 ? info?.pfad || '/laden' : '/laden', tag: `laden-${session.id}` });
    } else if (ids.length === 1) {
      meldeKauf(kontoId, ids[0], `laden-${session.id}`);
    } else {
      try {
        Promise.resolve(melde({
          thema: 'laden', konten: [kontoId], nurGlocke: true,
          titel: { de: 'Kauf angekommen', en: 'Purchase received' },
          text: { de: `${aufzaehlung(ids, 'de')} gehören jetzt dir.`, en: `${aufzaehlung(ids, 'en')} are yours now.` },
          url: '/laden', tag: `laden-${session.id}`,
        })).catch(() => {});
      } catch (e) { log.error?.('[laden] Hinweis zum Warenkorb:', e.message); }
    }
    return true;
  }

  /** Bezahlten Geschenk-Pass verbuchen (typ „pass“): Zahlung merken, dann die Zeit beim Beschenkten eintragen */
  function schliessePassAb(session, kontoId) {
    const pass = lesePassId(session.metadata?.artikel_id);
    const fuerKonto = session.metadata?.fuer_konto || null;
    const twitchId = session.metadata?.fuer_twitch || null;
    if (!pass || !fuerKonto || !twitchId || !paesse) { log.error?.(`[laden] Geschenk-Pass ${session.id} unvollständig — nicht verbucht`); return false; }
    const paymentIntent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id || null;
    const neu = store.verbuche({ sessionId: session.id, kontoId, typ: 'pass', artikelId: passId(pass.plan, pass.monate), paymentIntent, betragCent: Number(session.amount_total) || 0, fuerKonto });
    if (!neu) return false;
    let r;
    try {
      r = paesse.verlaengere(twitchId, pass.plan, passTage(pass.monate), { von: nameVon(kontoId), login: session.metadata?.fuer_login || '' });
    } catch (e) {
      log.error?.(`[laden] Geschenk-Pass ${session.id} bezahlt, aber NICHT eingetragen (${pass.plan}, ${pass.monate} Monate für Twitch ${twitchId}):`, e.message);
      return true;
    }
    if (r.uebersprungen) {
      log.error?.(`[laden] Geschenk-Pass ${session.id}: Empfänger hat ${pass.plan} schon ${r.uebersprungen} — bezahlt, aber nichts eingetragen (von Hand erstatten)`);
      return true;
    }
    paesse.zaehleMonate(twitchId, pass.plan, pass.monate);
    const id = passId(pass.plan, pass.monate);
    const bis = (lang) => new Date(r.bis).toLocaleDateString(lang === 'en' ? 'en-GB' : 'de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' });
    meldeGeschenk({
      von: kontoId, an: fuerKonto,
      was: { de: `${pass.plan === 'vip' ? 'den' : 'das'} ${passName(id, 'de')}`, en: `the ${passName(id, 'en')}` },
      dazu: { de: `Gültig bis ${bis('de')}.`, en: `Valid until ${bis('en')}.` },
      url: pass.plan === 'vip' ? '/partykeller' : '/twitch-tools', tag: `laden-${session.id}`,
    });
    return true;
  }

  /** Bezahlte Stripe-Sitzung verbuchen (vom Webhook, schon EU-geprüft). Doppelte Zustellung bucht nichts doppelt. */
  async function abschliessen(session) {
    const kontoId = session.metadata?.konto_id || session.client_reference_id;
    const typ = session.metadata?.typ;
    if (kontoId && typ === 'korb') return schliesseKorbAb(session, kontoId);
    if (kontoId && typ === 'pass') return schliessePassAb(session, kontoId);
    if (!kontoId || !['unterstuetzer', 'artikel'].includes(typ)) {
      log.error?.(`[laden] Sitzung ${session.id} ohne Konto oder Art — nicht verbucht`);
      return false;
    }
    const artikelId = typ === 'artikel' ? session.metadata?.artikel_id || null : null;
    const paymentIntent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id || null;
    const neu = store.verbuche({
      sessionId: session.id, kontoId, typ, artikelId, paymentIntent,
      betragCent: Number(session.amount_total) || 0, aufListe: session.metadata?.auf_liste === '1',
    });
    if (!neu) return false;
    if (typ === 'unterstuetzer') {
      try { kontoStore.meldeErfolge(kontoId, 'website', ['unterstuetzer']); } catch (e) { log.error?.('[laden] Abzeichen:', e.message); }
      melde({
        thema: 'laden', konten: [kontoId], nurGlocke: true,
        titel: { de: 'Danke für deine Unterstützung!', en: 'Thanks for your support!' },
        text: { de: 'Dein Abzeichen „Unterstützer“ steht jetzt im Profil und auf deiner Visitenkarte.', en: 'Your “Supporter” badge is now in your profile and on your profile card.' },
        url: '/profile', tag: `laden-${session.id}`,
      });
    } else {
      meldeKauf(kontoId, artikelId, `laden-${session.id}`);
    }
    return true;
  }

  /**
   * Volle Erstattung (vom Betreiber im Stripe-Dashboard) oder Rückbuchung über die Bank (vom Webhook): Kauf
   * zurücknehmen. Design weg; war es der letzte Beitrag, sind auch Abzeichen „Unterstützer“ und Dankesliste weg.
   * Zahlungen, die nicht aus dem Laden stammen (Abo), kennt der Laden nicht — dann passiert nichts.
   * @param {{ paymentIntent: string, grund: 'erstattet'|'rueckbuchung' }} r
   * @returns {boolean} true, wenn etwas zurückgenommen wurde
   */
  function ruecknahme({ paymentIntent, grund }) {
    const r = store.nimmZurueck(paymentIntent);
    if (!r) return false;
    // Verschenkter Pass: die geschenkte Zeit wieder abziehen (die Freischaltung liegt in billing.db)
    for (const p of r.posten || []) {
      const pass = p.typ === 'pass' ? lesePassId(p.artikelId) : null;
      if (!pass || !paesse) continue;
      try {
        const twitchId = kontoStore.ansicht(p.besitzer)?.twitch?.id;
        // (und die für die VIP-Stufen mitgezählten Monate — sonst blieben sie nach einer Erstattung stehen)
        if (twitchId && paesse.kuerze(twitchId, pass.plan, passTage(pass.monate))) paesse.zaehleMonate(twitchId, pass.plan, -pass.monate);
      } catch (e) { log.error?.('[laden] Geschenk-Pass zurücknehmen:', e.message); }
    }
    if (r.typ === 'unterstuetzer' && !r.nochUnterstuetzer) {
      try { kontoStore.entziehErfolg(r.kontoId, 'website', 'unterstuetzer'); } catch (e) { log.error?.('[laden] Abzeichen entziehen:', e.message); }
    }
    log.warn?.(`[laden] ${grund === 'rueckbuchung' ? 'Rückbuchung' : 'Erstattung'}: ${r.typ}${r.artikelId ? ` ${r.artikelId}` : ''} von Konto ${r.kontoId} zurückgenommen`);
    return true;
  }

  /** Glocke nach einem Kauf: führt ins Spiel und sagt, wo das Design auszuwählen ist (katalog.js SPIEL_INFO) */
  function meldeKauf(kontoId, artikelId, tag) {
    const a = artikelVon.get(artikelId);
    const info = a ? spielInfo(a.spiel) : null;
    const satz = (lang) => [`${a?.name[lang] || artikelId} ${lang === 'en' ? 'is yours now.' : 'gehört jetzt dir.'}`, info?.wo?.[lang]].filter(Boolean).join(' ');
    return melde({
      thema: 'laden', konten: [kontoId], nurGlocke: true,
      titel: { de: 'Kauf angekommen', en: 'Purchase received' },
      text: { de: satz('de'), en: satz('en') },
      url: info?.pfad || '/laden', tag,
    });
  }

  /**
   * Kauf mit Kronkorken (konto/kronkorken.js): erst im Geldbeutel abbuchen (kontoStore, konten.db), dann den Besitz
   * eintragen (laden.db). Beides läuft synchron im selben Schritt; scheitert das Eintragen, wird zurückgebucht.
   * @returns {{ fehler: string, stand?: number, fehlt?: number } | { kronkorken: number, mein: object }}
   */
  function kaufeMitKronkorken({ kontoId, artikelId }) {
    const a = artikelVon.get(artikelId);
    if (!a || !a.preisKk) return { fehler: 'artikel' };
    if (store.besitzt(kontoId, a.id)) return { fehler: 'schon' };
    if (!saisonOffen(a, now())) return { fehler: 'saison' };
    const z = kontoStore.zahleKronkorken(kontoId, a.preisKk, { grund: 'laden', ref: a.id });
    if (!z.ok) return { fehler: z.fehler, stand: z.stand ?? null, fehlt: z.fehlt ?? null };
    try {
      store.verbucheKronkorkenKauf(kontoId, a.id, a.preisKk);
    } catch (e) {
      kontoStore.erstatteKronkorken(kontoId, a.preisKk, { grund: 'zurueck', ref: a.id });
      log.error?.(`[laden] Kronkorken-Kauf ${a.id} nicht verbucht, zurückgebucht:`, e.message);
      return { fehler: 'server' };
    }
    try {
      Promise.resolve(meldeKauf(kontoId, a.id, `laden-kk-${kontoId}-${a.id}`)).catch(() => {});
    } catch (e) { log.error?.('[laden] Hinweis zum Kronkorken-Kauf:', e.message); }
    return { kronkorken: z.stand, mein: meinStand(kontoId) };
  }

  /**
   * Set mit Kronkorken (Runde 53, katalogPartykeller.js PK_SETS): bezahlt wird nur, was noch fehlt, mit dem Rabatt des
   * Sets (katalog.setPreis) — ganz oder gar nicht, EINE Abbuchung im Geldbeutel (ein Eintrag im Verlauf). In laden.db
   * steht jedes Stück einzeln als Kronkorken-Kauf mit seinem Anteil am Preis (so schützt es vor Rücknahmen wie ein
   * Einzelkauf). Scheitert das Eintragen, wird zurückgebucht.
   * @returns {{ fehler: string, stand?: number, fehlt?: number } | { kronkorken: number, preis: number, neu: string[], mein: object }}
   */
  function kaufeSetMitKronkorken({ kontoId, setId }) {
    const set = setVon.get(setId);
    if (!set) return { fehler: 'set' };
    const { fehlen, summe, preis } = setPreis(set, artikelVon, new Set(store.besitz(kontoId)));
    if (!fehlen.length) return { fehler: 'schon' };
    if (fehlen.some((id) => !saisonOffen(artikelVon.get(id), now()))) return { fehler: 'saison' };
    if (preis < 1) return { fehler: 'set' };
    const z = kontoStore.zahleKronkorken(kontoId, preis, { grund: 'laden', ref: set.id });
    if (!z.ok) return { fehler: z.fehler, stand: z.stand ?? null, fehlt: z.fehlt ?? null };
    // Anteile: je Stück sein Preis × (preis / summe), abgerundet; der Rest geht aufs letzte Stück
    let rest = preis;
    const posten = fehlen.map((id, i) => {
      const anteil = i === fehlen.length - 1 ? rest : Math.floor((artikelVon.get(id).preisKk * preis) / summe);
      rest -= anteil;
      return { artikelId: id, preisKk: anteil };
    });
    try {
      store.verbucheSetKauf(kontoId, posten);
    } catch (e) {
      kontoStore.erstatteKronkorken(kontoId, preis, { grund: 'zurueck', ref: set.id });
      log.error?.(`[laden] Set ${set.id} nicht verbucht, zurückgebucht:`, e.message);
      return { fehler: 'server' };
    }
    try {
      const info = spielInfo(artikelVon.get(fehlen[0]).spiel);
      const satz = (lang) => [`${set.name[lang]} ${lang === 'en' ? 'is yours now.' : 'gehört jetzt dir.'}`, info?.wo?.[lang]].filter(Boolean).join(' ');
      Promise.resolve(melde({
        thema: 'laden', konten: [kontoId], nurGlocke: true,
        titel: { de: 'Kauf angekommen', en: 'Purchase received' },
        text: { de: satz('de'), en: satz('en') },
        url: info?.pfad || '/laden', tag: `laden-set-${kontoId}-${set.id}`,
      })).catch(() => {});
    } catch (e) { log.error?.('[laden] Hinweis zum Set-Kauf:', e.message); }
    return { kronkorken: z.stand, preis, neu: fehlen, mein: meinStand(kontoId) };
  }

  function meinStand(kontoId) {
    const besitz = store.besitz(kontoId);
    // Wunschliste: nur, was es noch gibt und noch nicht gekauft ist
    const wunsch = store.wunsch(kontoId).filter((id) => artikelVon.has(id) && !besitz.includes(id));
    return { besitz, wunsch, unterstuetzer: store.unterstuetzer(kontoId) };
  }

  /**
   * Designs ohne Zahlung vergeben (Admin-Reiter „Designs“). Schon Besessenes wird übersprungen. Der Beschenkte
   * bekommt EINEN Hinweis in die Glocke, auch bei mehreren Designs.
   * @returns {{ fehler: string } | { neu: string[], schon: string[] }}
   */
  function schenke({ kontoId, artikelIds, notiz = '', login = '' }) {
    if (!artikelIds.every((id) => artikelVon.has(id))) return { fehler: 'artikel' };
    const neu = [];
    const schon = [];
    for (const id of artikelIds) {
      if (store.besitzt(kontoId, id)) { schon.push(id); continue; }
      store.schenke(kontoId, id, notiz, login);
      neu.push(id);
    }
    if (neu.length) {
      const erster = artikelVon.get(neu[0]);
      const info = spielInfo(erster.spiel);
      const mehr = neu.length - 1;
      const was = (lang) => (mehr ? `${erster.name[lang]} ${lang === 'en' ? `and ${mehr} more` : `und ${mehr} weitere${mehr === 1 ? 's' : ''}`}` : erster.name[lang]);
      try {
        melde({
          thema: 'laden', konten: [kontoId], nurGlocke: true,
          titel: { de: mehr ? 'Du hast Designs bekommen' : 'Du hast ein Design bekommen', en: mehr ? 'You received designs' : 'You received a design' },
          text: { de: `${was('de')} ${mehr ? 'gehören' : 'gehört'} jetzt dir. Viel Spaß!`, en: `${was('en')} ${mehr ? 'are' : 'is'} yours now. Have fun!` },
          url: mehr ? '/laden' : info?.pfad || '/laden', tag: `laden-geschenk-${kontoId}-${neu[0]}`,
        });
      } catch (e) { log.error?.('[laden] Hinweis zum Geschenk:', e.message); }
    }
    return { neu, schon };
  }

  /**
   * „Neu im Inventar“: was dieses Konto bekommen, aber noch nicht als Hinweis gesehen hat.
   *   kaeufe      frisch Gekauftes oder vom Betreiber Vergebenes, mit allem, was drinsteckt (katalog.js inhalt)
   *   nachtraege  was zu einem schon länger besessenen Design später dazugekommen ist (katalog.js nachtrag)
   * Jede Zeile: { de, en, bild }. Gezeigt wird das Fenster von components/LadenNeu.jsx auf jeder Seite der Website.
   */
  function neu(kontoId) {
    const kopf = (a) => { const info = spielInfo(a.spiel); return { artikelId: a.id, spiel: a.spiel, name: a.name, spielName: info.name, pfad: info.pfad }; };
    const gesehen = new Set(store.nachtraegeGezeigt(kontoId).map((n) => `${n.artikelId}|${n.nachtragId}`));
    const kaeufe = [];
    const nachtraege = [];
    for (const b of store.besitzMitStand(kontoId)) {
      const a = artikelVon.get(b.artikelId);
      if (!a) continue;
      if (!b.gezeigt) {
        // Ohne eigenen Inhalt: eine Zeile mit dem Bild und dem Satz, wo man das Design auswählt (katalog.js SPIEL_INFO)
        const wo = spielInfo(a.spiel).wo;
        // von: Name des Schenkenden (Runde 60) — null bei eigenen Käufen und Vergaben des Betreibers
        kaeufe.push({ ...kopf(a), von: b.vonKonto ? kontoStore.ansicht(b.vonKonto)?.name || null : null, zeilen: a.inhalt || [{ de: wo?.de || a.name.de, en: wo?.en || a.name.en, bild: a.bild || null }] });
      } else {
        for (const n of a.nachtrag || []) {
          if (!gesehen.has(`${a.id}|${n.id}`)) nachtraege.push({ ...kopf(a), nachtragId: n.id, zeilen: n.zeilen });
        }
      }
    }
    return { kaeufe, nachtraege };
  }

  /**
   * Der Hinweis wurde gesehen. Der Browser nennt, was er gezeigt hat — was inzwischen dazugekommen ist, bleibt offen.
   * Mit einem Kauf gelten auch alle Nachträge des Designs als gesehen (sie standen als Inhalt mit im Fenster).
   */
  function neuGesehen(kontoId, { artikel: ids = [], nachtraege = [] } = {}) {
    const meine = new Set(store.besitzMitStand(kontoId).map((b) => b.artikelId));
    const gekauft = [...new Set(ids.map(String))].filter((id) => meine.has(id) && artikelVon.has(id));
    store.markiereGezeigt(kontoId, gekauft);
    const paare = [];
    for (const id of gekauft) for (const n of artikelVon.get(id).nachtrag || []) paare.push([id, n.id]);
    for (const n of nachtraege) {
      const a = artikelVon.get(String(n?.artikelId || ''));
      if (a && meine.has(a.id) && (a.nachtrag || []).some((x) => x.id === String(n.nachtragId || ''))) paare.push([a.id, String(n.nachtragId)]);
    }
    store.markiereNachtraege(kontoId, paare);
    return neu(kontoId);
  }

  /**
   * Kaufverlauf für den Betreiber (Admin-Reiter „Designs“): jede Zahlung mit Konto, Twitch-Name und Design.
   * Zahlungen gelöschter Konten stehen ohne Namen da (Aufbewahrungspflicht, aber kein Konto-Bezug mehr).
   */
  function kaufListe(limit = 500) {
    return store.kaeufe(limit).map((z) => {
      const k = z.kontoId === 'geloescht' ? null : kontoStore.ansicht(z.kontoId);
      return {
        ...z,
        name: k?.name || '',
        twitch: k?.twitch?.name || '',
        artikelName: z.artikelId ? auchAusgelaufen.get(z.artikelId)?.name?.de || passName(z.artikelId) || z.artikelId : '',
        // Geschenk: für wen (Name des beschenkten Kontos; leer bei eigenen Käufen)
        fuerName: z.fuerKonto ? (z.fuerKonto === 'geloescht' ? 'gelöschtes Konto' : kontoStore.ansicht(z.fuerKonto)?.name || z.fuerKonto) : '',
      };
    });
  }

  /** Alle Vergaben, neueste zuerst, mit dem Namen des Kontos */
  const geschenkListe = () => store.geschenke().map((g) => ({ ...g, name: kontoStore.ansicht(g.kontoId)?.name || '' }));

  /** Design merken oder vergessen. @returns {{ fehler: string } | object} der neue eigene Stand */
  function setzeWunsch({ kontoId, artikelId, an }) {
    if (!artikelVon.has(artikelId)) return { fehler: 'artikel' };
    if (an && store.besitzt(kontoId, artikelId)) return { fehler: 'schon' };
    if (!store.setzeWunsch(kontoId, artikelId, an === true)) return { fehler: 'voll' };
    return meinStand(kontoId);
  }

  /** Namen auf der Dankesliste (nur wer zugestimmt hat; Name wie im Konto) */
  function dankesliste() {
    return store.dankesliste().map((e) => ({ name: kontoStore.ansicht(e.kontoId)?.name || null, seit: e.seit })).filter((e) => e.name);
  }

  /** Discord-IDs der Unterstützer mit verknüpftem Discord (für eine Discord-Rolle, Anschluss unterstuetzer-discord) */
  function discordIdsDerUnterstuetzer() {
    return store.unterstuetzerIds().map((k) => kontoStore.ansicht(k)?.discord?.id).filter(Boolean);
  }

  return {
    checkout,
    checkoutKorb,
    checkoutPass,
    findeEmpfaenger,
    paesse: () => (paesse && empfaenger ? passAngebot() : []),
    geschenkeAn: () => Boolean(empfaenger),
    kaufeMitKronkorken,
    kaufeSetMitKronkorken,
    abschliessen,
    ruecknahme,
    meinStand,
    setzeWunsch,
    schenke,
    neu,
    neuGesehen,
    kaufListe,
    summen: () => store.summen(),
    geschenkListe,
    nimmGeschenk: (kontoId, artikelId) => store.nimmGeschenk(kontoId, artikelId),
    dankesliste,
    discordIdsDerUnterstuetzer,
    besitzt: (kontoId, artikelId) => store.besitzt(kontoId, artikelId),
    besitzImSpiel: (kontoId, spiel) => store.besitz(kontoId).filter((id) => auchAusgelaufen.get(id)?.spiel === spiel),
    // preisCent / preisKk: null, wenn es das Design auf diesem Weg nicht gibt; vip: im VIP-Pass enthalten;
    // saison: { von, bis, offen } — nur in diesem Zeitraum kaufbar (offen: gerade jetzt)
    artikel: () => artikel.map(({ id, spiel, name, text, preisCent, preisKk, bild, vip, saison }) => ({
      id, spiel, name, text, preisCent: preisCent ?? null, preisKk: preisKk ?? null, bild: bild || null, vip: vip === true,
      saison: saison ? { von: saison.von, bis: saison.bis, offen: saisonOffen({ saison }, now()) } : null,
    })),
    /** Sets: [{ id, name, teile, rabatt }] — der Preis hängt am eigenen Besitz (katalog.setPreis, rechnet auch der Browser) */
    sets: () => setListe.map(({ id, name, teile, rabatt }) => ({ id, name, teile: [...teile], rabatt })),
  };
}

module.exports = { createLadenDienst, mitErsatz, KORB_MAX, GESCHENKE_JE_TAG, packePosten, lesePosten };
