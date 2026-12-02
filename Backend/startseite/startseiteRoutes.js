// startseiteRoutes.js — /api/startseite: was der Betreiber für die Startseite festlegt.
//   GET  /api/startseite            { beliebt: string[] | null } — die Karten unter „Am meisten besucht“ (Kennungen aus
//                                   Frontend/src/config/navigation.js); null = Vorgabe der Seite. Öffentlich.
//   PUT  /api/startseite/beliebt    { ids: string[] } — nur der Betreiber; leere Liste = zurück zur Vorgabe.
// Welche Kennungen es gibt, weiß nur das Frontend (dort steht die Seitenliste): unbekannte lässt die Startseite aus und
// füllt mit der Vorgabe auf. Gespeichert in Backend/data/startseite.json. Admin-Seite: pages/Admin/StartseitePanel.jsx.
const express = require('express');
const { readJson, writeJsonAtomic } = require('../lib/jsonFile');
const { dataPath } = require('../lib/dataDir');

const MAX_KARTEN = 4;
const KENNUNG = /^[a-z0-9][a-z0-9-]{0,39}$/;

/** Liste prüfen: höchstens MAX_KARTEN gültige Kennungen ohne Doppelte. @returns {string[] | null} null = ungültig */
function pruefeIds(ids) {
  if (!Array.isArray(ids) || ids.length > MAX_KARTEN) return null;
  const out = [];
  for (const id of ids) {
    if (typeof id !== 'string' || !KENNUNG.test(id) || out.includes(id)) return null;
    out.push(id);
  }
  return out;
}

/**
 * @param {object} deps
 * @param {Function} deps.requireAuth  Twitch-Anmeldung (setzt req.twitchId)
 * @param {string} deps.STREAMER_TWITCH_ID  nur dieses Konto darf ändern
 * @param {string} [deps.datei]  Speicherort (Tests)
 */
function createStartseiteRouter({ requireAuth, STREAMER_TWITCH_ID, datei = dataPath('startseite.json') }) {
  const router = express.Router();
  const lies = () => {
    const ids = pruefeIds(readJson(datei, {})?.beliebt);
    return ids && ids.length ? ids : null;
  };

  router.get('/', (req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.json({ beliebt: lies() });
  });

  router.put('/beliebt', requireAuth, express.json({ limit: '2kb' }), (req, res) => {
    if (String(req.twitchId) !== String(STREAMER_TWITCH_ID)) return res.status(403).json({ error: 'Nur für den Betreiber' });
    const ids = pruefeIds(req.body?.ids);
    if (!ids) return res.status(400).json({ error: `Höchstens ${MAX_KARTEN} verschiedene Seiten` });
    const stand = { ...readJson(datei, {}), beliebt: ids };
    if (!writeJsonAtomic(datei, stand)) return res.status(500).json({ error: 'Speichern fehlgeschlagen' });
    return res.json({ beliebt: ids.length ? ids : null });
  });

  return router;
}

module.exports = { createStartseiteRouter, pruefeIds, MAX_KARTEN };
