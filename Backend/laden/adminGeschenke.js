// laden/adminGeschenke.js — Admin-Reiter „Designs“: Designs aus dem Laden von Hand vergeben (ohne Bezahlung) und wieder
// nehmen. Nur für den Betreiber. Gegenstück zu billing/adminGrants.js (Abo vergeben).
//
//   GET    /api/laden/admin/geschenke                       { geschenke: [...], artikel: [...] }
//   POST   /api/laden/admin/geschenke                       { login, artikelIds: [...], notiz }
//   DELETE /api/laden/admin/geschenke/:kontoId/:artikelId
//   GET    /api/laden/admin/kaeufe                          { kaeufe: [...], summen } — Kaufverlauf, neueste zuerst
//
// Designs hängen am Konto der Website, nicht am Twitch-Kanal: der Twitch-Name wird zu seiner ID aufgelöst und dazu das
// Konto gesucht. Wer sich noch nie mit Twitch auf der Website angemeldet hat, hat keines — dann geht es nicht (404).
// Mit Stripe hat das nichts zu tun: es wird nichts berechnet. Ein vergebenes Design bleibt auch dann, wenn eine
// Zahlung für dasselbe Design erstattet wird, und ein gekauftes bleibt, wenn die Vergabe entfernt wird.
'use strict';

const express = require('express');

const LOGIN_RE = /^[a-z0-9][a-z0-9_]{2,24}$/;

/**
 * @param {object} deps
 * @param {Function} deps.requireAuth
 * @param {(req: object) => boolean} deps.istBetreiber
 * @param {(login: string) => Promise<{ id: string, login: string, name: string } | null>} deps.twitchNutzer
 * @param {(twitchId: string) => string|null} deps.kontoVonTwitch   Konto der Website zu einer Twitch-ID
 * @param {object} deps.dienst   ladenDienst (schenke, nimmGeschenk, geschenkListe, artikel)
 */
function createLadenAdminRouter({ requireAuth, istBetreiber, twitchNutzer, kontoVonTwitch, dienst, log = console }) {
  const router = express.Router();
  router.use(requireAuth, (req, res, next) => (istBetreiber(req) ? next() : res.status(403).json({ error: 'Access Denied' })));

  const liste = () => ({
    geschenke: dienst.geschenkListe(),
    artikel: dienst.artikel().map(({ id, spiel, name, preisCent }) => ({ id, spiel, name, preisCent })),
  });

  router.get('/geschenke', (req, res) => res.json(liste()));

  router.post('/geschenke', async (req, res, next) => {
    try {
      const login = String(req.body?.login || '').trim().toLowerCase().replace(/^@/, '');
      if (!LOGIN_RE.test(login)) return res.status(400).json({ error: 'Das ist kein gültiger Twitch-Name.' });
      const ids = Array.isArray(req.body?.artikelIds) ? [...new Set(req.body.artikelIds.map(String))] : [];
      if (!ids.length) return res.status(400).json({ error: 'Bitte mindestens ein Design wählen.' });
      // Obergrenze = ganzer Katalog („alles vergeben“ muss gehen); doppelte IDs sind oben schon entfernt
      if (ids.length > dienst.artikel().length) return res.status(400).json({ error: 'Das sind mehr Designs, als es im Laden gibt.' });
      const notiz = String(req.body?.notiz || '').trim().slice(0, 120);

      let nutzer;
      try {
        nutzer = await twitchNutzer(login);
      } catch (e) {
        log.error?.('[laden-admin] Twitch-Suche:', e?.message || e);
        return res.status(503).json({ error: 'Twitch ist gerade nicht erreichbar. Bitte gleich noch einmal.' });
      }
      if (!nutzer) return res.status(404).json({ error: `Den Twitch-Kanal „${login}“ gibt es nicht.` });
      const kontoId = kontoVonTwitch(nutzer.id);
      if (!kontoId) {
        return res.status(404).json({ error: `${nutzer.name} hat noch kein Konto auf der Website. Designs hängen am Konto — die Person muss sich einmal mit Twitch anmelden.` });
      }

      const r = dienst.schenke({ kontoId, artikelIds: ids, notiz, login: nutzer.login });
      if (r.fehler) return res.status(400).json({ error: 'Eines der Designs gibt es nicht (mehr).' });
      return res.json({ ...liste(), neu: { name: nutzer.name, vergeben: r.neu.length, schon: r.schon.length } });
    } catch (e) {
      return next(e);
    }
  });

  // Kaufverlauf (21.11.2026): wer was wann bezahlt hat — Twitch-Name, Design oder Beitrag, Betrag, ggf. Erstattung
  router.get('/kaeufe', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ kaeufe: dienst.kaufListe(Number(req.query.limit) || 500), summen: dienst.summen() });
  });

  router.delete('/geschenke/:kontoId/:artikelId', (req, res) => {
    dienst.nimmGeschenk(String(req.params.kontoId || ''), String(req.params.artikelId || ''));
    res.json(liste());
  });

  return router;
}

module.exports = { createLadenAdminRouter };
