// laden/ladenRoutes.js — /api/laden (Ablauf in ladenDienst.js).
//
//   GET  /api/laden/katalog          { verfuegbar, unterstuetzer: { betraege, minCent, maxCent }, artikel (+ gruppe), spiele }  verfuegbar = Stripe
//                                    eingerichtet; spiele = { [spielId]: { name, pfad, wo } } (katalog.js SPIEL_INFO)
//   GET  /api/laden/mein             { besitz, wunsch, unterstuetzer }                      angemeldet
//   PUT  /api/laden/wunsch           { artikelId, an } — Design auf die Wunschliste setzen/herunternehmen → eigener Stand
//   POST /api/laden/checkout         { typ: unterstuetzer, betragCent, aufListe, zustimmung: true,
//                                      returnPath, lang } → { url } der Stripe-Bezahlseite. typ "artikel" (einzelnes Design)
//                                      ist seit 02.12.2026 zu (400, fehler "korb"): Designs gehen nur über den Warenkorb
//   POST /api/laden/checkout         Runde 60 dazu: { typ: "korb", artikelIds: [ids], fuer?: Twitch-Name } — Warenkorb in
//                                    einer Zahlung, mit `fuer` als Geschenk; { typ: "pass", plan: premium|vip, monate: 1|3|6|12,
//                                    fuer } — verschenkter Pass (Einmalzahlung, feste Laufzeit). Fehler tragen `fehler` und
//                                    ggf. `ids` (betroffene Designs) bzw. `grund` (pass-nicht: betreiber|dauerhaft|abo-laeuft)
//   POST /api/laden/empfaenger       { name: Twitch-Name, artikelIds?: [ids], plan?: premium|vip } → { name, login, hat: [ids],
//                                    pass: { moeglich, grund, ab } | null } — Vorschau fürs Geschenk-Fenster (404 empfaenger)
//   (katalog: geschenke = Geschenke möglich; paesse = [{ plan, name, laufzeiten: [{ monate, tage, cent }] }]; korbMax)
//   PUT  /api/laden/dankesliste      { an } — auf der Dankesliste stehen (nur Unterstützer)
//   GET  /api/laden/dankesliste      { namen: [{ name, seit }] }
//   POST /api/laden/kronkorken/kauf  { artikelId } → { kronkorken: neuer Stand, mein } — Kauf mit Kronkorken (ohne Stripe;
//                                    409 { fehler: "zu-wenig", stand, fehlt } wenn nicht genug da ist; 409 "saison")
//   POST /api/laden/kronkorken/set   { setId } → { kronkorken, preis, neu: [ids], mein } — Set (Runde 53): nur die
//                                    fehlenden Stücke mit Rabatt; 409 schon | saison | zu-wenig, 404 set
//   (katalog: artikel tragen vip (im VIP-Pass enthalten) und saison { von, bis, offen }; dazu sets [{ id, name, teile, rabatt }])
//   GET  /api/laden/besitz/:spiel    { artikel: [ids] } — ANDOCKSTELLE für Spiele im Browser (ohne Anmeldung leer)
//   GET  /api/laden/neu              { kaeufe, nachtraege } — „Neu im Inventar“: Bekommenes, das noch nicht gezeigt wurde
//   POST /api/laden/neu/gesehen      { artikel: [ids], nachtraege: [{ artikelId, nachtragId }] } → der neue Stand
'use strict';

const express = require('express');
const { bremseMiddleware } = require('../lib/bremse');
const { UNTERSTUETZER_BETRAEGE, UNTERSTUETZER_MIN_CENT, UNTERSTUETZER_MAX_CENT, spielInfo, gruppeVon } = require('./katalog');
const { REGELN: KK_REGELN } = require('../konto/kronkorken');
const { KORB_MAX } = require('./ladenDienst');

// Fehler rund um Warenkorb und Geschenke (der Browser zeigt seinen eigenen Text zum `fehler`; `error` ist der Rückfall)
const GESCHENK_STATUS = { aus: 503, twitch: 503, empfaenger: 404, selbst: 409, 'empfaenger-hat': 409, 'pass-nicht': 409, 'geschenk-grenze': 429 };
const FEHLER_TEXT = {
  saison: 'Das gibt es gerade nicht — nur zu seiner Zeit im Jahr.',
  schon: 'Das hast du schon.',
  leer: 'Der Warenkorb ist leer.',
  'zu-viele': 'Das sind zu viele Designs für eine Zahlung.',
  aus: 'Verschenken ist gerade nicht möglich.',
  name: 'Das ist kein gültiger Twitch-Name.',
  twitch: 'Twitch ist gerade nicht erreichbar. Bitte gleich noch einmal.',
  empfaenger: 'Zu diesem Twitch-Namen gibt es hier kein Konto.',
  selbst: 'Dir selbst kannst du nichts schenken.',
  'empfaenger-hat': 'Der Empfänger hat das schon.',
  'pass-nicht': 'Diesem Konto lässt sich der Pass gerade nicht schenken.',
  'geschenk-grenze': 'Das waren viele Geschenke für einen Tag. Morgen geht es weiter.',
};

function createLadenRouter({ dienst, store, optionalKonto, requireKonto, eingerichtet = () => true, log = console }) {
  const router = express.Router();
  const bremse = bremseMiddleware({ fensterMs: 60_000, max: 10, meldung: 'Zu viele Versuche. Bitte kurz warten.' });

  router.get('/katalog', (req, res) => {
    res.set('Cache-Control', 'no-store');
    // gruppe: Überschrift im Balken des Spiels (katalog.js GRUPPEN)
    const artikel = dienst.artikel().map((a) => ({ ...a, gruppe: gruppeVon(a.id) }));
    // Spiele in der Reihenfolge ihres ersten Artikels, mit Name, Adresse und wo man ein Design auswählt
    const spiele = {};
    for (const a of artikel) if (!spiele[a.spiel]) spiele[a.spiel] = spielInfo(a.spiel);
    // kronkorken.regeln: wie man sie verdient (auch ohne Anmeldung, für die Erklärung im Laden)
    res.json({ verfuegbar: eingerichtet(), geschenke: dienst.geschenkeAn ? dienst.geschenkeAn() : false, paesse: dienst.paesse ? dienst.paesse() : [], korbMax: KORB_MAX, unterstuetzer: { betraege: UNTERSTUETZER_BETRAEGE, minCent: UNTERSTUETZER_MIN_CENT, maxCent: UNTERSTUETZER_MAX_CENT }, artikel, sets: dienst.sets ? dienst.sets() : [], spiele, kronkorken: { regeln: KK_REGELN } });
  });

  // Set mit Kronkorken (Runde 53): nur die fehlenden Stücke, mit Rabatt, ganz oder gar nicht
  router.post('/kronkorken/set', requireKonto, bremse, (req, res) => {
    res.set('Cache-Control', 'no-store');
    const r = dienst.kaufeSetMitKronkorken({ kontoId: req.kontoId, setId: String(req.body?.setId || '') });
    if (r.fehler) {
      const status = { set: 404, schon: 409, saison: 409, 'zu-wenig': 409, 'konto-fehlt': 401 }[r.fehler] || 500;
      const text = r.fehler === 'zu-wenig' ? 'Dafür reichen deine Kronkorken noch nicht.' : r.fehler === 'schon' ? 'Das Set hast du schon komplett.' : r.fehler === 'saison' ? 'Ein Stück aus dem Set gibt es gerade nicht.' : 'Das geht so nicht.';
      return res.status(status).json({ error: text, fehler: r.fehler, stand: r.stand ?? null, fehlt: r.fehlt ?? null });
    }
    return res.json(r);
  });

  // Kauf mit Kronkorken: kein Geld, keine Bezahlseite, kein Widerruf — die Rückfrage stellt der Browser
  router.post('/kronkorken/kauf', requireKonto, bremse, (req, res) => {
    res.set('Cache-Control', 'no-store');
    const r = dienst.kaufeMitKronkorken({ kontoId: req.kontoId, artikelId: String(req.body?.artikelId || '') });
    if (r.fehler) {
      const status = { artikel: 404, schon: 409, saison: 409, 'zu-wenig': 409, 'konto-fehlt': 401 }[r.fehler] || 500;
      const text = r.fehler === 'zu-wenig' ? 'Dafür reichen deine Kronkorken noch nicht.' : r.fehler === 'saison' ? 'Das gibt es gerade nicht — nur zu seiner Zeit im Jahr.' : 'Das geht so nicht.';
      return res.status(status).json({ error: text, fehler: r.fehler, stand: r.stand ?? null, fehlt: r.fehlt ?? null });
    }
    return res.json(r);
  });

  router.get('/mein', requireKonto, (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json(dienst.meinStand(req.kontoId));
  });

  router.post('/checkout', requireKonto, bremse, async (req, res) => {
    if (!eingerichtet()) return res.status(503).json({ error: 'Bezahlen ist noch nicht eingerichtet.', fehler: 'aus' });
    const b = req.body || {};
    if (b.zustimmung !== true) return res.status(400).json({ error: 'Bitte bestätige zuerst den Hinweis zum Widerrufsrecht.', fehler: 'zustimmung' });
    try {
      const lang = b.lang === 'en' ? 'en' : 'de';
      const fuer = typeof b.fuer === 'string' && b.fuer.trim() ? b.fuer.trim().slice(0, 40) : null;
      let r;
      if (b.typ === 'korb') {
        r = await dienst.checkoutKorb({ kontoId: req.kontoId, artikelIds: Array.isArray(b.artikelIds) ? b.artikelIds.slice(0, 100) : [], fuer, returnPath: b.returnPath, lang });
      } else if (b.typ === 'pass') {
        r = await dienst.checkoutPass({ kontoId: req.kontoId, plan: String(b.plan || ''), monate: Number(b.monate), fuer, returnPath: b.returnPath, lang });
      } else if (b.typ === 'artikel') {
        // Seit 02.12.2026 (Runde 61, „Warenkorb only“) gibt es für Designs nur noch den Warenkorb: ein einzelnes Design
        // ist ein Warenkorb mit einem Posten. Der alte Einzelkauf bleibt nicht still offen; schon geöffnete
        // Bezahlseiten und Erstattungen alter Einzelkäufe verbucht der Dienst weiter (abschliessen, ruecknahme).
        return res.status(400).json({ error: 'Designs bezahlst du über den Warenkorb im Laden.', fehler: 'korb' });
      } else {
        r = await dienst.checkout({
          kontoId: req.kontoId, typ: b.typ, artikelId: b.artikelId, betragCent: b.betragCent,
          aufListe: b.aufListe === true, returnPath: b.returnPath, lang,
        });
      }
      if (r.fehler) return res.status(GESCHENK_STATUS[r.fehler] || (r.fehler === 'schon' || r.fehler === 'saison' ? 409 : 400)).json({ error: FEHLER_TEXT[r.fehler] || 'Das geht so nicht.', fehler: r.fehler, ids: r.ids || undefined, grund: r.grund || undefined });
      return res.json(r);
    } catch (e) {
      log.error('[laden] checkout:', e.message);
      return res.status(502).json({ error: 'Die Bezahlseite ließ sich nicht öffnen. Bitte später erneut versuchen.', fehler: 'stripe' });
    }
  });

  // Geschenk-Vorschau (Runde 60): Gibt es den Empfänger, was hat er schon? Eigene Bremse — beim Tippen eines Namens
  // fragt das Fenster ein paarmal nach; mehr als 20 Namen je Minute probiert niemand ehrlich aus.
  const empfaengerBremse = bremseMiddleware({ fensterMs: 60_000, max: 20, meldung: 'Zu viele Versuche. Bitte kurz warten.' });
  router.post('/empfaenger', requireKonto, empfaengerBremse, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const b = req.body || {};
    try {
      const r = await dienst.findeEmpfaenger({
        kontoId: req.kontoId, name: String(b.name || '').slice(0, 40),
        artikelIds: Array.isArray(b.artikelIds) ? b.artikelIds.slice(0, 100).map(String) : [], plan: b.plan ? String(b.plan) : null,
      });
      if (r.fehler) return res.status(GESCHENK_STATUS[r.fehler] || 400).json({ error: FEHLER_TEXT[r.fehler] || 'Das geht so nicht.', fehler: r.fehler });
      return res.json(r);
    } catch (e) {
      log.error('[laden] empfaenger:', e.message);
      return res.status(500).json({ error: 'Das hat nicht geklappt.', fehler: 'server' });
    }
  });

  // Wunschliste: großzügiger gebremst als das Bezahlen — Herzen klickt man schnell hintereinander
  const wunschBremse = bremseMiddleware({ fensterMs: 60_000, max: 90, meldung: 'Zu viele Versuche. Bitte kurz warten.' });
  router.put('/wunsch', requireKonto, wunschBremse, (req, res) => {
    const r = dienst.setzeWunsch({ kontoId: req.kontoId, artikelId: String(req.body?.artikelId || ''), an: req.body?.an === true });
    if (r.fehler) return res.status(r.fehler === 'artikel' ? 404 : 409).json({ error: 'Das geht so nicht.', fehler: r.fehler });
    res.set('Cache-Control', 'no-store');
    return res.json(r);
  });

  router.put('/dankesliste', requireKonto, bremse, (req, res) => {
    if (!store.unterstuetzer(req.kontoId)) return res.status(403).json({ error: 'Nur für Unterstützer.', fehler: 'kein-unterstuetzer' });
    store.setzeDankesliste(req.kontoId, req.body?.an === true);
    res.json(dienst.meinStand(req.kontoId));
  });

  router.get('/dankesliste', (req, res) => {
    // no-cache statt max-age: wer sich ein- oder austrägt, sieht es sofort (ETag spart trotzdem die Übertragung)
    res.set('Cache-Control', 'no-cache');
    res.json({ namen: dienst.dankesliste() });
  });

  router.get('/neu', requireKonto, (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json(dienst.neu(req.kontoId));
  });

  router.post('/neu/gesehen', requireKonto, wunschBremse, (req, res) => {
    const b = req.body || {};
    res.set('Cache-Control', 'no-store');
    res.json(dienst.neuGesehen(req.kontoId, {
      artikel: Array.isArray(b.artikel) ? b.artikel.slice(0, 500) : [],
      nachtraege: Array.isArray(b.nachtraege) ? b.nachtraege.slice(0, 500) : [],
    }));
  });

  router.get('/besitz/:spiel', optionalKonto, (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ artikel: req.kontoId ? dienst.besitzImSpiel(req.kontoId, String(req.params.spiel)) : [] });
  });

  return router;
}

module.exports = { createLadenRouter };
