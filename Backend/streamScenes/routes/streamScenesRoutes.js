// streamScenesRoutes.js — /api/stream-scenes
//
// Steuerpult (nur der Kanalbetreiber, STREAMER_TWITCH_ID — die 3D-Szenen sind kein öffentliches Tool):
//   GET  /control            Einstellungen + OBS-Key
//   PUT  /control            Einstellungen speichern ({ settings })
//   POST /control/command    einmaliger Befehl ({ type: 'drop' | 'fire' | 'clearFloor' | 'polonaise' | 'intro' | 'brbRace' | 'brbRaceStop' })
//   POST /control/rotate-key neuer OBS-Link (alter Link hört auf zu wirken)
// OBS-Quelle (ohne Login):
//   GET  /live               Einstellungen + letzter Befehl des Kanalbetreibers, wird alle ~1,5 s abgefragt
//   GET  /live/:key          dasselbe über einen alten Link mit Key (bleibt gültig)
// Szenen (ohne Login):
//   GET  /blobs?ids=1,2&logins=a,b   Blobs mehrerer Zuschauer aus ihrem Konto (Aussehen aus dem Partykeller: Blob +
//                                    Party-Sachen) und der des Kanalbetreibers — für „Stream Starting“ (seit 1.12.2026)
const express = require('express');
const store = require('../lib/sceneStore');

const MAX_IDS = 100;

/**
 * Aussehen aus dem Partykeller-Stand eines Kontos, auf Zahlen gestutzt: { skin: { c, h, f, m, o, a }, teile: { platz: nr } }
 * oder null. Der Stand kommt vom Browser des Nutzers — hier wird nur durchgelassen, was eine kleine ganze Zahl ist; was
 * die Zahlen bedeuten (und was es davon gibt), prüft die Szene mit denselben Listen wie der Partykeller.
 */
function blobAus(stand) {
  const a = stand?.daten?.aussehen;
  if (!a || typeof a !== 'object' || !a.skin || typeof a.skin !== 'object') return null;
  const zahl = (v) => Number.isInteger(v) && v >= 0 && v <= 255;
  const skin = {};
  for (const k of ['c', 'h', 'f', 'm', 'o', 'a']) if (zahl(a.skin[k])) skin[k] = a.skin[k];
  const teile = {};
  if (a.teile && typeof a.teile === 'object') {
    for (const [k, v] of Object.entries(a.teile).slice(0, 48)) if (/^[a-z]{2,16}$/.test(k) && zahl(v) && v > 0) teile[k] = v;
  }
  return { skin, teile };
}

// teilePruefer({ twitchId, kontoId, teile }) → teile: lässt nur Party-Sachen durch, die das Konto tragen darf (VIP-Pass,
// Laden, Treue-Monate — dieselbe Prüfung wie beim Betreten des Partykellers, eingehängt in index.js). Der Stand am Konto
// kommt ungeprüft aus dem Browser; ohne Prüfer ginge im Stream alles durch, was jemand von Hand hineinschreibt.
/** Nur Plätze mit einer Nummer > 0 (der Prüfer gibt alle Plätze zurück, auch die leeren). */
function nurGesetzt(teile) {
  return Object.fromEntries(Object.entries(teile || {}).filter(([, v]) => Number.isInteger(v) && v > 0));
}

module.exports = function createStreamScenesRouter({ requireAuth, STREAMER_TWITCH_ID, kontoStore = null, teilePruefer = null }) {
  const router = express.Router();
  const streamerOnly = (req, res, next) => {
    if (!STREAMER_TWITCH_ID || String(req.twitchId) !== String(STREAMER_TWITCH_ID)) {
      return res.status(403).json({ error: 'Nur für den Kanalbetreiber' });
    }
    next();
  };

  // ── Steuerpult ──
  router.get('/control', requireAuth, streamerOnly, (req, res) => {
    res.json(store.getControl(req.twitchId, req.twitchLogin));
  });

  router.put('/control', requireAuth, streamerOnly, (req, res) => {
    if (!req.body || typeof req.body.settings !== 'object') return res.status(400).json({ error: 'settings fehlt' });
    res.json(store.saveSettings(req.twitchId, req.twitchLogin, req.body.settings));
  });

  router.post('/control/command', requireAuth, streamerOnly, (req, res) => {
    const out = store.sendCommand(req.twitchId, req.twitchLogin, req.body?.type);
    if (!out) return res.status(400).json({ error: 'Unbekannter Befehl' });
    res.json(out);
  });

  router.post('/control/rotate-key', requireAuth, streamerOnly, (req, res) => {
    res.json(store.rotateKey(req.twitchId, req.twitchLogin));
  });

  router.get('/live', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const { overlayKey, ...rest } = store.getLiveForUser(STREAMER_TWITCH_ID);
    res.json(rest);
  });

  router.get('/live/:key', (req, res) => {
    const live = store.getLiveByKey(req.params.key);
    if (!live) return res.status(404).json({ error: 'Unbekannter Link' });
    res.set('Cache-Control', 'no-store');
    const { overlayKey, ...rest } = live;      // der Key steht schon in der URL
    res.json(rest);
  });

  // Blobs für „Stream Starting“: wer im Partykeller sein Aussehen am Konto hat, tanzt damit. Nur Zahlen, kein Name.
  const blobVon = (twitchId, bekanntesKonto = null) => {
    if (!kontoStore || !twitchId) return null;
    try {
      const kontoId = bekanntesKonto || kontoStore.kontoVonLink('twitch', twitchId);
      const b = kontoId ? blobAus(kontoStore.stand(kontoId, 'partykeller')) : null;
      if (b && teilePruefer) b.teile = nurGesetzt(teilePruefer({ twitchId: String(twitchId), kontoId, teile: b.teile }));
      return b;
    } catch {
      return null;
    }
  };
  router.get('/blobs', (req, res) => {
    const ids = [...new Set(String(req.query.ids || '').split(',').filter((x) => /^\d{1,20}$/.test(x)))].slice(0, MAX_IDS);
    res.set('Cache-Control', 'public, max-age=60');
    const blobs = {};
    for (const id of ids) {
      const b = blobVon(id);
      if (b) blobs[id] = b;
    }
    // Der Abspann (Kino) kennt nur Namen: Suche über den Twitch-Namen am Konto (nur eindeutige Treffer)
    const namen = [...new Set(String(req.query.logins || '').toLowerCase().split(',').filter((x) => /^[a-z0-9_]{2,25}$/.test(x)))].slice(0, MAX_IDS);
    const logins = {};
    for (const name of namen) {
      let b = null;
      try {
        const k = kontoStore?.kontoVonLinkName?.('twitch', name);
        b = k ? blobVon(k.externId, k.kontoId) : null;
      } catch { /* ohne Treffer: Zufalls-Blob */ }
      if (b) logins[name] = b;
    }
    res.json({ blobs, logins, streamer: blobVon(STREAMER_TWITCH_ID) });
  });

  return router;
};

module.exports.blobAus = blobAus;
