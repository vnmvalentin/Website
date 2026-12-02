// winchallenge/premiumExtras.js — was am Win-Challenge-Overlay zum Abo gehört (18.11.2026) und wie es ohne Abo aussieht.
// Bewusst ohne Abhängigkeiten (kein Speicher, kein Express): Tests und das Frontend lesen die Listen hier.
//
// Abo-Extras (alles andere am Overlay bleibt kostenlos, nichts Bestehendes wurde gesperrt):
//   style.font    eigene Schrift — IDs wie OVERLAY_FONTS in Frontend/src/pages/StreamTool/streamToolConfig.js
//   style.finish  „card“ = Zielfeier: sind alle Challenges erledigt, erscheint eine Karte mit Konfetti und der Zeit
//   doc.templates Challenge-Vorlagen: bis zu 10 gesicherte Listen (Titel + Challenges ohne Stand). Neue speichert der
//                 Server nur mit Abo; vorhandene laden und löschen geht immer (mergeTemplates)
//   Speicherung   Konten mit Abo werden nie wegen Inaktivität gelöscht (winchallengeRoutes.js runInactivityCleanup)
//
// Im Editor darf jeder beides einstellen und in der Vorschau ansehen. Die OBS-Quelle (GET /overlay/:key) bekommt sie
// nur mit Abo — ohne Abo streicht stripPremium sie beim Ausliefern; gespeichert bleiben sie, damit nach dem
// Abschluss nichts neu eingestellt werden muss.
'use strict';

const WC_FONTS = ['inter', 'montserrat', 'poppins', 'rubik', 'nunito', 'fredoka', 'space-grotesk', 'oswald', 'lilita', 'jetbrains'];
const WC_FINISH = ['off', 'card'];
const OHNE_ABO = Object.freeze({ font: 'inter', finish: 'off' });

/** Die beiden Felder prüfen (Teil von normalizeStyle): Unbekanntes fällt auf den kostenlosen Stand */
function normalizeExtras(style) {
  return {
    font: WC_FONTS.includes(style?.font) ? style.font : OHNE_ABO.font,
    finish: WC_FINISH.includes(style?.finish) ? style.finish : OHNE_ABO.finish,
  };
}

/** Stil ohne die Abo-Extras (für die OBS-Quelle eines Kontos ohne Abo) */
const stripPremium = (style) => ({ ...style, ...OHNE_ABO });

const TEMPLATES_MAX = 10;

/**
 * Vorlagen prüfen: höchstens TEMPLATES_MAX, eindeutige IDs, gekürzte Namen, Challenges über sanitizeItems (prüft das
 * Spielcover) und immer ohne Spielstand.
 */
function normalizeTemplates(list, sanitizeItems = (items) => items) {
  if (!Array.isArray(list)) return [];
  const ids = new Set();
  const out = [];
  for (const v of list) {
    if (!v || typeof v !== 'object') continue;
    const id = String(v.id || '');
    if (!/^[A-Za-z0-9_-]{4,24}$/.test(id) || ids.has(id)) continue;
    ids.add(id);
    const items = (sanitizeItems(Array.isArray(v.items) ? v.items.slice(0, 60) : []) || []).map((i) => ({ ...i, progress: 0, done: false }));
    out.push({ id, name: String(v.name || '').trim().slice(0, 40) || 'Vorlage', title: String(v.title || '').slice(0, 80), items, savedAt: Number(v.savedAt) || 0 });
    if (out.length >= TEMPLATES_MAX) break;
  }
  return out;
}

/** Was nach dem Speichern gilt: mit Abo die neue Liste; ohne Abo lässt sich nur löschen (nichts Neues, nichts Geändertes) */
function mergeTemplates(existing, incoming, abo) {
  const alt = Array.isArray(existing) ? existing : [];
  if (!Array.isArray(incoming)) return alt;
  if (abo) return incoming;
  const bleiben = new Set(incoming.map((v) => String(v?.id || '')));
  return alt.filter((v) => bleiben.has(String(v?.id || '')));
}

/** Hat dieses Twitch-Konto das Abo? Spät geladen: die Abo-Datenbank soll nicht an jedem Test hängen. */
function hatAbo(twitchId) {
  try {
    return require('../billing/entitlements').isPremium(String(twitchId));
  } catch {
    return false;
  }
}

module.exports = { WC_FONTS, WC_FINISH, TEMPLATES_MAX, normalizeExtras, stripPremium, normalizeTemplates, mergeTemplates, hatAbo };
