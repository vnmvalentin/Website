// Royallion — Tagesspiel /clash/royallion (Frontend: pages/ClashRoyale/clash/Royallion.jsx), unter /api/clash/royallion.
//
//   GET  /heute?id=…            Stand des Tages: beantwortete Fragen samt Wertung und die nächste Frage (erst die, nicht
//                               alle fünf auf einmal); nach der fünften Antwort dazu die Auflösung (aufloesung)
//   POST /antwort { id, tag, nr, karte }
//                               Antwort auf Frage nr (0–4, der Reihe nach); karte = ID der Antwort (Karte, Arena, Profi
//                               … je nach art der Frage), null = Zeit abgelaufen. Gewertet wird
//                               gegen den Stand VOR dieser Antwort, danach zählt sie mit (speicher.js). Nochmal geschickt
//                               → dieselbe Wertung zurück, nichts zählt doppelt.
//                               Passt die Antwort nicht zur Frage: { ok, nr, falsch: true, karte } — nichts gespeichert,
//                               die Frage bleibt offen, solange die Zeit im Browser läuft (Nutzerwunsch Dez. 2026: „nicht
//                               die komplette Frage sperren, nur anzeigen, dass es falsch war — wie bei Krillion“).
//                               Was die anderen genannt haben, steht NICHT in der Antwort (Nutzer-Rückmeldung Dez. 2026):
//                               Die seltensten Karten nach jeder Frage verrieten die beste Antwort für die nächste —
//                               dieselben Karten sind bei verwandten Fragen wieder selten. Erst mit der fünften Antwort
//                               kommt die Auflösung aller fünf Fragen.
//   GET  /board?tag=…           Bestenliste des Tages (nur fertige Runden mit Twitch-Login) und der eigene Platz
//   POST /neu                   nur der Betreiber (STREAMER_TWITCH_ID): eigene Runde von heute zurücknehmen, samt
//                               Stimmen — zum Testen neuer Fragen (Nutzerwunsch Dez. 2026: „ein neues Game machen“).
//                               Der Stand sagt dem Browser mit admin: true, ob er den Knopf zeigen darf.
//
// Fragen, deren Antwort keine Karte ist (art in fragen.js): Der Stand bringt die ganze Liste ihrer Art mit (auswahl, je
// Art einmal) — Name und Schreibweisen, nichts darüber, was passt. Karten kennt der Browser selbst.
//
// Wer spielt: mit Twitch-Login das Konto, sonst die Zufalls-ID aus dem Browser (id). „Heute“ ist der Kalendertag in Berlin.

const express = require('express');
const { FRAGE_BY_ID, artVon, gueltigeIds, moeglicheIds, FACTS } = require('./fragen');
const { auswahlVon } = require('./arten');
const { rangliste, werte } = require('./seltenheit');
const { fragenFuerTag, FRAGEN_JE_TAG } = require('./tagesfragen');
const { metaNutzung } = require('./meta');
const defaultSpeicher = require('./speicher');
const { berlinDay } = require('../daily/dailyRoutes');
const { zaehlePartie } = require('../../lib/spielStatistik');

const SEKUNDEN = 25;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const ID_RE = /^[a-z0-9-]{8,40}$/i;
// Falsche Versuche zählen mit; zehn je Frage in 25 Sekunden sind schon sehr schnelles Tippen
const POSTS_PER_MINUTE = 60;

const durch = (req, res, next) => next();
const frageOut = (f, nr) => ({ nr, id: f.id, art: artVon(f), text: { de: f.text.de, en: f.text.en } });
const kurz = (e) => ({ id: e.id, anteil: e.anteil, stufe: e.stufe });

/**
 * Auflösung des Tages (erst nach der fünften Antwort): je Frage die drei häufigsten Antworten und die drei seltensten,
 * die wirklich jemand genannt hat. Karten, die nie jemand nannte, bleiben ungenannt — sonst stünde da jeden Tag dieselbe
 * geschätzte Liste (neue Karten mit wenig Meta-Nutzung) und verriete sie für alle kommenden Tage. Eine Karte steht nie in
 * beiden Listen (bei wenigen Antworten wären die häufigsten sonst zugleich die „seltensten genannten“).
 */
function aufloesung(speicher, ids) {
  const meta = metaNutzung();
  return ids.map((frageId, nr) => {
    const frage = FRAGE_BY_ID.get(frageId);
    const stimmen = speicher.stimmenFuer(frageId);
    const rang = rangliste(frage, gueltigeIds(frage), FACTS, stimmen, artVon(frage) === 'karte' ? meta : null);
    const haeufig = rang.liste.slice(0, 3);
    const genannt = rang.liste.filter((e) => (stimmen.get(e.id) || 0) > 0 && !haeufig.includes(e));
    return {
      nr,
      id: frageId,
      haeufig: haeufig.map(kurz),
      selten: genannt.slice(-3).reverse().map(kurz),
      gueltig: rang.liste.length,
      echt: rang.echt,
      schaetzung: rang.schaetzung,
    };
  });
}

/**
 * @param {object} [deps]
 * @param {Function} [deps.optionalAuth]  setzt req.twitchId/req.twitchLogin, wenn angemeldet
 * @param {object} [deps.speicher]        Ersatz für speicher.js (Tests)
 * @param {() => Date} [deps.now]         Uhr (Tests)
 * @param {string} [deps.STREAMER_TWITCH_ID]  Betreiber: darf die eigene Runde zurücknehmen (/neu)
 */
function createRoyallionRouter({ optionalAuth = durch, speicher = defaultSpeicher, now = () => new Date(), STREAMER_TWITCH_ID = '' } = {}) {
  const istBetreiber = (req) => !!STREAMER_TWITCH_ID && !!req.twitchId && String(req.twitchId) === String(STREAMER_TWITCH_ID);
  const router = express.Router();
  router.use(express.json({ limit: '2kb' }));

  const spielerVon = (req, id) => {
    if (req.twitchId) return `tw:${req.twitchId}`;
    return ID_RE.test(String(id || '')) ? `gast:${String(id).toLowerCase()}` : null;
  };

  // Grobe Bremse je Spieler und Adresse gegen Dauerfeuer (Stimmen sollen von echten Runden kommen)
  const posts = new Map();
  const allowPost = (key) => {
    const t = Date.now();
    const b = posts.get(key);
    if (!b || t - b.start > 60000) { posts.set(key, { start: t, n: 1 }); if (posts.size > 5000) posts.clear(); return true; }
    b.n += 1;
    return b.n <= POSTS_PER_MINUTE;
  };

  let prunedDay = null;
  const pruneOnce = (heute) => {
    if (prunedDay === heute) return;
    prunedDay = heute;
    const cut = new Date(`${heute}T00:00:00Z`);
    cut.setUTCDate(cut.getUTCDate() - speicher.KEEP_DAYS);
    try { speicher.prune(cut.toISOString().slice(0, 10)); } catch { /* Aufräumen ist Beiwerk */ }
  };

  /** Stand eines Spielers: beantwortete Fragen mit Wertung, die nächste Frage (oder null), Summe */
  const stand = (tag, spieler) => {
    const ids = fragenFuerTag(tag);
    const gegeben = spieler ? speicher.antworten(tag, spieler) : [];
    const fragen = ids.slice(0, Math.min(FRAGEN_JE_TAG, gegeben.length + 1)).map((id, nr) => frageOut(FRAGE_BY_ID.get(id), nr));
    const arten = [...new Set(fragen.map((f) => f.art))].filter((a) => a !== 'karte');
    return {
      tag,
      sekunden: SEKUNDEN,
      anzahl: FRAGEN_JE_TAG,
      fragen,
      auswahl: Object.fromEntries(arten.map((a) => [a, auswahlVon(a)])),
      antworten: gegeben.map((a) => ({ nr: a.nr, karte: a.karte, stufe: a.stufe, punkte: a.punkte, anteil: a.anteil })),
      gesamt: gegeben.reduce((s, a) => s + a.punkte, 0),
      fertig: gegeben.length >= FRAGEN_JE_TAG,
      ...(gegeben.length >= FRAGEN_JE_TAG ? { aufloesung: aufloesung(speicher, ids) } : {}),
    };
  };

  router.get('/heute', optionalAuth, (req, res) => {
    const tag = berlinDay(now());
    try {
      res.json({ ok: true, ...stand(tag, spielerVon(req, req.query.id)), angemeldet: !!req.twitchId, ...(istBetreiber(req) ? { admin: true } : {}) });
    } catch (err) {
      console.error('[royallion] Stand:', err?.message || err);
      res.status(500).json({ ok: false, key: 'apiDown' });
    }
  });

  router.post('/antwort', optionalAuth, (req, res) => {
    const heute = berlinDay(now());
    const { tag, nr, karte = null } = req.body || {};
    if (tag !== heute) return res.status(409).json({ ok: false, key: 'neuerTag', tag: heute });
    const spieler = spielerVon(req, req.body?.id);
    if (!spieler) return res.status(400).json({ ok: false, key: 'keineId' });
    if (!Number.isInteger(nr) || nr < 0 || nr >= FRAGEN_JE_TAG) return res.status(400).json({ ok: false, key: 'nr' });
    if (karte !== null && typeof karte !== 'string') return res.status(400).json({ ok: false, key: 'karte' });
    if (!allowPost(`${spieler}|${req.ip}`)) return res.status(429).json({ ok: false, key: 'rateLimited' });

    try {
      pruneOnce(heute);
      const gegeben = speicher.antworten(heute, spieler);
      const schon = gegeben.find((a) => a.nr === nr);
      if (!schon && nr !== gegeben.length) return res.status(409).json({ ok: false, key: 'reihenfolge', naechste: gegeben.length });
      const frageId = fragenFuerTag(heute)[nr];
      const frage = FRAGE_BY_ID.get(frageId);
      // Nur, was man bei dieser Frage nennen kann (Karte bei Kartenfragen, Arena bei Arenafragen …)
      if (karte !== null && !moeglicheIds(frage).has(karte)) return res.status(400).json({ ok: false, key: 'karte' });
      const istKarte = artVon(frage) === 'karte';
      const rang = rangliste(frage, gueltigeIds(frage), FACTS, speicher.stimmenFuer(frageId), istKarte ? metaNutzung() : null);

      let ergebnis;
      if (schon) {
        ergebnis = { stufe: schon.stufe, punkte: schon.punkte, anteil: schon.anteil, karte: schon.karte };
      } else {
        const w = werte(rang, karte);
        // Passt nicht: nichts speichern, die Frage bleibt offen — der Browser zeigt es an, die Zeit läuft weiter
        if (w.stufe === 'invalid') return res.json({ ok: true, nr, falsch: true, karte });
        ergebnis = { ...w, karte };
        speicher.speichere({
          tag: heute, spieler, nr, frage: frageId, karte, stufe: w.stufe, punkte: w.punkte, anteil: w.anteil,
          name: req.twitchId ? String(req.twitchLogin || req.twitchId) : null,
          zaehlen: w.stufe !== 'invalid' && w.stufe !== 'none',
        });
        if (nr === FRAGEN_JE_TAG - 1) zaehlePartie('royallion');
      }
      const s = stand(heute, spieler);
      res.json({
        ok: true,
        nr,
        frage: frageOut(frage, nr),
        ergebnis,
        // Nur, wie die Wertung zustande kam — keine Karten der anderen (siehe Kopf)
        gueltig: rang.liste.length,
        echt: rang.echt,
        schaetzung: rang.schaetzung,
        ...s,
      });
    } catch (err) {
      console.error('[royallion] Antwort:', err?.message || err);
      res.status(500).json({ ok: false, key: 'apiDown' });
    }
  });

  router.post('/neu', optionalAuth, (req, res) => {
    if (!istBetreiber(req)) return res.status(403).json({ ok: false, key: 'nurAdmin' });
    const heute = berlinDay(now());
    try {
      const geloescht = speicher.vergiss(heute, spielerVon(req));
      res.json({ ok: true, geloescht });
    } catch (err) {
      console.error('[royallion] Neue Runde:', err?.message || err);
      res.status(500).json({ ok: false, key: 'apiDown' });
    }
  });

  router.get('/board', optionalAuth, (req, res) => {
    const heute = berlinDay(now());
    const tag = DAY_RE.test(String(req.query.tag || '')) ? String(req.query.tag) : heute;
    try {
      const b = speicher.bestenliste(tag, 50);
      const me = req.twitchId ? b.eintrag(`tw:${req.twitchId}`) : null;
      res.json({ ok: true, tag, heute, spieler: b.spieler, top: b.top, me, angemeldet: !!req.twitchId });
    } catch (err) {
      console.error('[royallion] Bestenliste:', err?.message || err);
      res.status(500).json({ ok: false, key: 'apiDown' });
    }
  });

  return router;
}

module.exports = { createRoyallionRouter, SEKUNDEN };
