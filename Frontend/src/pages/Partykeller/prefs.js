// prefs.js — gemerkte Einstellungen des Partykellers (nur dieser Browser). Name, Blob und Token kommen aus dem
// Spieleabend (Spieleabend/prefs.js): wer dort einen Blob hat, tanzt hier mit demselben.
import { meldeAenderung } from "../../utils/spielstand.js";
import { loadPrefs, savePrefs } from "../Spieleabend/prefs.js";
import { DROPS_MAX, FAVORITEN_MAX, TAKTE_MAX, istLeer, normalisiere, ordnerName, sauberOutfits } from "./kontoStand.js";
import { stabNr } from "./staebe.js";
import { ohneOrtsDing, sauberTeile } from "./teile.js";
import { filterId, mikroLaut, pttTaste, stimmenLaut, torWert } from "./sprach.js";

const PARTY_KEY = "partykeller.prefs";

/**
 * Streamer-Modus (Nutzer 3.12.2026: „Im Streamer-Modus sollte der Code der Lobby hidden sein, auch der Invite-Link“):
 * Die Adresse /partykeller/CODE ist der Einladungslink — sie stünde im Stream in der Adresszeile. Im Streamer-Modus
 * steht dort deshalb /partykeller/stream; der echte Code liegt nur in diesem Tab (sessionStorage), damit Neuladen
 * im selben Saal landet. Saal-Codes haben fünf Zeichen (Backend keller.js CODE_CHARS) — „stream“ ist nie einer.
 */
export const STREAM_PFAD = "stream";
const VERDECKT_KEY = "partykeller.verdeckt";
/** Der Code hinter /partykeller/stream in diesem Tab, oder null (fremder Tab, abgelaufen, Unsinn). */
export function verdeckterCode() {
  try {
    const c = String(sessionStorage.getItem(VERDECKT_KEY) || "");
    return /^[A-Z0-9]{5}$/.test(c) ? c : null;
  } catch {
    return null;
  }
}
/** Diesen Code hinter /partykeller/stream merken (nur dieser Tab). */
export function merkeVerdeckt(code) {
  try {
    sessionStorage.setItem(VERDECKT_KEY, String(code || "").toUpperCase());
  } catch {
    // (ohne sessionStorage landet Neuladen im Startbildschirm — der Code bleibt trotzdem verdeckt)
  }
}
/**
 * Eigene Einstellungen für den Partykeller: musik = YouTube darf geladen werden (erst nach dem Knopf „Musik
 * einschalten“), laut = eigene Musik-Lautstärke (0–100, zusätzlich zum Regler des DJs), blitz = Blitzlicht dämpfen
 * (keine harten Blitze), wackeln = das Bild wackelt im Bass mit, stab = Leuchtstäbe in den Händen. Blitzlicht und
 * Bildwackeln sind für alle an, bis man sie im Menü ändert. Die Systemeinstellung „Bewegung reduzieren“ (Windows:
 * Animationseffekte) fragt der Partykeller seit 3.12.2026 nicht mehr ab (Nutzer: Bei ihm fehlten deshalb Animationen,
 * die andere sahen) — wer weniger will, hat die eigenen Schalter im Spiel.
 */
export function ladePartyPrefs() {
  let p = null;
  try {
    p = JSON.parse(localStorage.getItem(PARTY_KEY) || "null");
  } catch {
    p = null;
  }
  const laut = Number(p?.laut);
  return {
    musik: p?.musik === true,
    laut: Number.isFinite(laut) && laut >= 0 && laut <= 100 ? laut : 80,
    blitz: p?.blitz === true,
    wackeln: typeof p?.wackeln === "boolean" ? p.wackeln : true,
    videoWand: typeof p?.videoWand === "boolean" ? p.videoWand : true, // Musikvideo unten links an der LED-Wand hinter dem DJ (sonst gar kein Bild)
    streamer: p?.streamer === true, // Streamer-Modus: Pimmel und Brüste werden im eigenen Bild bei niemandem gezeichnet
    hinweis: p?.hinweis === true, // der Hinweis aufs Blitzlicht wurde schon gezeigt
    gefragt: p?.gefragt === true || p?.musik === true, // die Frage „Mit Musik?“ beim Betreten ist beantwortet
    stab: stabNr(p?.stab), // Leuchtstäbe in den Händen (0 = keine, sonst die Farbe aus staebe.js)
    stabFarbe: stabNr(p?.stabFarbe) || 1, // zuletzt gewählte Farbe: die nimmt Taste L wieder in die Hand
    // Party-Sachen am Blob (teile.js): Sache in der Hand, Kleidung, Spaßteile — ohne die Sachen, die es nur an ihrem Ort
    // gibt (Kippe, Peitsche, Handschellen: vor dem 27.11.2026 konnten sie noch gemerkt sein)
    teile: ohneOrtsDing(sauberTeile(p?.teile)),
    stimmen: stimmenLaut(p?.stimmen), // Sprachchat: Lautstärke aller Stimmen (0–100). Ob er AN ist, wird nie gemerkt.
    stimmFilter: filterId(p?.stimmFilter), // Sprachchat: Filter auf der eigenen Stimme (sprach.js)
    mikro: mikroLaut(p?.mikro), // Sprachchat: Lautstärke des eigenen Mikrofons (0–200 %)
    mikroGeraet: typeof p?.mikroGeraet === "string" ? p.mikroGeraet.slice(0, 200) : "", // gewähltes Mikrofon (leer = das des Systems)
    ptt: p?.ptt === true, // Sprachchat: Push-to-talk — man ist nur zu hören, solange man die Taste hält
    pttTaste: pttTaste(p?.pttTaste), // { code, name } der Taste dafür
    durchsagen: p?.durchsagen !== false, // Durchsagen des DJs hören, auch wenn der Sprachchat aus ist (nur zuhören, ohne Mikrofon)
    tor: torWert(p?.tor), // Rauschsperre: Schwelle als Stelle auf der Pegelanzeige (0 = aus)
    // was der Browser am Mikrofon aufbereitet. Vorgabe seit 26.11.2026 (Nutzer, nach dem Ausprobieren): Echo-Unterdrückung
    // und automatische Lautstärke AUS — beide machten die Stimme beim Reden immer wieder leise —, Rauschunterdrückung an.
    // Folge: Wer ohne Kopfhörer spricht, schickt den Ton seiner Lautsprecher mit; der Schalter steht im Menü.
    mikroEcho: p?.mikroEcho === true,
    mikroRausch: p?.mikroRausch !== false,
    mikroAgc: p?.mikroAgc === true,
    // Runde 85: Sichtfeld der Kamera in Grad (60–100, Regler unter „Bild“) und ob der Foto-Modus (Taste O) die Namen zeigt
    sichtfeld: sichtfeldWert(p?.sichtfeld),
    fotoNamen: p?.fotoNamen === true,
  };
}
/** Sichtfeld in Grad: ganze Zahl von 60 bis 100, sonst die Vorgabe 70. */
export function sichtfeldWert(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 60 && n <= 100 ? Math.round(n) : 70;
}
export function speicherePartyPrefs(p) {
  try {
    localStorage.setItem(PARTY_KEY, JSON.stringify({ musik: !!p.musik, laut: p.laut, blitz: !!p.blitz, wackeln: p.wackeln !== false, videoWand: p.videoWand !== false, streamer: !!p.streamer, hinweis: !!p.hinweis, gefragt: !!p.gefragt, stab: stabNr(p.stab), stabFarbe: stabNr(p.stabFarbe) || 1, teile: ohneOrtsDing(sauberTeile(p.teile)), stimmen: stimmenLaut(p.stimmen), stimmFilter: filterId(p.stimmFilter), mikro: mikroLaut(p.mikro), mikroGeraet: typeof p.mikroGeraet === "string" ? p.mikroGeraet : "", ptt: !!p.ptt, pttTaste: pttTaste(p.pttTaste), durchsagen: p.durchsagen !== false, tor: torWert(p.tor), mikroEcho: p.mikroEcho === true, mikroRausch: p.mikroRausch !== false, mikroAgc: p.mikroAgc === true, sichtfeld: sichtfeldWert(p.sichtfeld), fotoNamen: p.fotoNamen === true }));
  } catch {
    /* nicht gemerkt */
  }
}

// ── Musiksammlung: Favoriten, Tempo und Dropzeit je Lied ──────────────────────────────────────────────────────────────────
// Liegt im Browser und — wenn man angemeldet ist — zusätzlich am Konto (konto.js, Regeln in kontoStand.js). Jeder
// Eintrag trägt, wann er zuletzt gesetzt wurde (t), und Löschungen werden gemerkt (weg): Nur so lassen sich zwei
// Geräte zusammenführen, ohne dass Gelöschtes vom anderen Gerät zurückkommt. Nach jeder Änderung meldeAenderung —
// die Konto-Anbindung schickt den Stand dann gebündelt mit.
const FAVORITEN_KEY = "partykeller.favoriten";
const TAKTE_KEY = "partykeller.takte";
const WEG_KEY = "partykeller.weg";
const DROP_KEY = "partykeller.dropzeiten"; // { [YouTube-ID]: { s, t } }
const SPIEL = "partykeller";

const lies = (schluessel, ersatz) => {
  try {
    const v = JSON.parse(localStorage.getItem(schluessel) || "null");
    return v && typeof v === "object" ? v : ersatz;
  } catch {
    return ersatz;
  }
};
// ── Aussehen am Konto ───────────────────────────────────────────────────────────────────────────────────────────
// Name und Blob (Spieleabend/prefs.js), Leuchtstäbe und Party-Sachen (oben) reisen als ein Block mit der Sammlung zum
// Konto. Gemerkt wird dazu nur, WANN man sein Aussehen zuletzt selbst geändert hat: Ohne Eintrag gilt 1 („nie“) —
// der zufällige Blob eines frischen Browsers verliert so gegen das, was am Konto liegt.
const AUSSEHEN_ZEIT_KEY = "partykeller.aussehenZeit";
function aussehenZeit() {
  try {
    const n = Math.floor(Number(localStorage.getItem(AUSSEHEN_ZEIT_KEY)));
    return n > 0 ? n : 1;
  } catch {
    return 1;
  }
}
function aussehenJetzt() {
  const p = loadPrefs();
  const pp = ladePartyPrefs();
  const outfits = ladeOutfits();
  return { name: p.name, skin: p.skin, stab: pp.stab, stabFarbe: pp.stabFarbe, teile: pp.teile, t: aussehenZeit(), ...(outfits.some(Boolean) ? { outfits } : {}) };
}

// ── Outfits (seit 29.11.2026): bis zu drei gespeicherte Sätze aus Blob und Party-Sachen. Reisen mit dem Aussehen zum
// Konto (sauberOutfits in kontoStand.js). Ohne VIP-Pass ist nur der erste Platz nutzbar (geprüft in der Umkleide). ──
const OUTFITS_KEY = "partykeller.outfits";
/** Die gespeicherten Outfits: immer OUTFIT_PLAETZE Einträge, je null oder { name, skin, stab, stabFarbe, teile }. */
export function ladeOutfits() {
  try {
    return sauberOutfits(JSON.parse(localStorage.getItem(OUTFITS_KEY) || "null"));
  } catch {
    return sauberOutfits(null);
  }
}
/** Outfits speichern (gilt danach als eigene Änderung des Aussehens: gewinnt auf jedem Gerät). */
export function speichereOutfits(liste) {
  try {
    localStorage.setItem(OUTFITS_KEY, JSON.stringify(sauberOutfits(liste)));
  } catch {
    return; // nicht gemerkt
  }
  merkeAussehen();
}
/** Aussehen vom Konto in den Browser schreiben — nur, wenn es nicht älter ist als das eigene. */
function uebernimmAussehen(a) {
  const hier = aussehenJetzt();
  if (a.t < hier.t) return;
  if (JSON.stringify({ ...hier, t: a.t }) !== JSON.stringify({ ...a, name: a.name || hier.name })) {
    savePrefs({ name: a.name || hier.name, skin: a.skin });
    speicherePartyPrefs({ ...ladePartyPrefs(), stab: a.stab, stabFarbe: a.stabFarbe, teile: a.teile });
    // (Outfits nur übernehmen, wenn das Konto welche hat — ein älterer Stand ohne Outfits löscht keine)
    if (a.outfits) {
      try {
        localStorage.setItem(OUTFITS_KEY, JSON.stringify(sauberOutfits(a.outfits)));
      } catch {
        /* nicht gemerkt */
      }
    }
  }
  try {
    localStorage.setItem(AUSSEHEN_ZEIT_KEY, String(a.t));
  } catch {
    /* nicht gemerkt */
  }
}
/** Das Aussehen wurde gerade selbst geändert (Umkleide, Leuchtstäbe, Party-Sachen): Es gewinnt ab jetzt auf jedem Gerät. */
export function merkeAussehen(jetzt = Date.now()) {
  try {
    localStorage.setItem(AUSSEHEN_ZEIT_KEY, String(Math.floor(jetzt)));
  } catch {
    return; // nicht gemerkt
  }
  meldeAenderung(SPIEL);
}

/** Die ganze Sammlung aus dem Browser, geprüft (nie null) — samt Aussehen. */
const sammlung = () => normalisiere({ favoriten: lies(FAVORITEN_KEY, []), takte: lies(TAKTE_KEY, {}), drops: lies(DROP_KEY, {}), weg: lies(WEG_KEY, {}), aussehen: aussehenJetzt() });
function schreibe(s) {
  if (s.aussehen) uebernimmAussehen(s.aussehen);
  try {
    localStorage.setItem(FAVORITEN_KEY, JSON.stringify(s.favoriten.slice(0, FAVORITEN_MAX)));
    localStorage.setItem(TAKTE_KEY, JSON.stringify(s.takte));
    localStorage.setItem(DROP_KEY, JSON.stringify(s.drops));
    localStorage.setItem(WEG_KEY, JSON.stringify(s.weg));
    return true;
  } catch {
    return false; // nicht gemerkt
  }
}
function speichere(s) {
  if (schreibe(s)) meldeAenderung(SPIEL);
}

/** Für das Konto: die Sammlung dieses Browsers, null wenn sie leer ist (dann wird der Konto-Stand einfach übernommen). */
export function liesSammlung() {
  const s = sammlung();
  // (wer nur sein Aussehen selbst geändert hat, hat auch etwas zu melden)
  return istLeer(s) && aussehenZeit() <= 1 ? null : s;
}
/** Vom Konto übernommen: in den Browser schreiben (ohne es gleich wieder zurückzumelden). */
export function schreibSammlung(stand) {
  schreibe(normalisiere(stand));
}

/** Gemerkte Lieder: [{ id, titel, t, o? }] — id ist die YouTube-ID, o der Ordner; die neuesten zuerst. */
export function ladeFavoriten() {
  return sammlung().favoriten;
}
/** Die ganze Liste speichern. Was gegenüber vorher fehlt, gilt als gelöscht; was neu ist, bekommt die Zeit von jetzt. */
export function speichereFavoriten(liste, jetzt = Date.now()) {
  const s = sammlung();
  const vorher = new Map(s.favoriten.map((f) => [f.id, f]));
  const neu = normalisiere({ favoriten: liste }).favoriten.map((f) => ({ ...f, t: f.t || vorher.get(f.id)?.t || (vorher.has(f.id) ? 0 : jetzt) }));
  const da = new Set(neu.map((f) => f.id));
  for (const id of vorher.keys()) if (!da.has(id)) s.weg.f[id] = jetzt;
  for (const f of neu) if (!vorher.has(f.id)) delete s.weg.f[f.id];
  speichere({ ...s, favoriten: neu });
}

/**
 * Favoriten in einen Ordner legen (name leer = aus dem Ordner nehmen). Ein Ordner ist nur der Name an seinen Liedern:
 * Umbenennen heißt, alle seine Lieder in den neuen Namen zu legen. Jedes verschobene Lied bekommt die Zeit von jetzt,
 * damit die Änderung beim Abgleich mit dem Konto gewinnt.
 */
export function setzeOrdner(ids, name, jetzt = Date.now()) {
  const s = sammlung();
  const o = ordnerName(name);
  const welche = new Set(ids);
  let neu = false;
  const favoriten = s.favoriten.map((f) => {
    if (!welche.has(f.id) || (f.o || "") === o) return f;
    neu = true;
    const { o: _alt, ...rest } = f;
    return { ...rest, t: jetzt, ...(o ? { o } : {}) };
  });
  if (neu) speichere({ ...s, favoriten });
}

// Die zwei Farben der Bühnen-Stimmung „Eigene“: gemerkt je Browser, damit der DJ sie beim nächsten Mal wieder hat.
const EIGEN_KEY = "partykeller.eigenfarben";
const FARBWERT = /^#[0-9a-f]{6}$/;
/** → [farbeA, farbeB] oder null (noch nie gewählt). */
export function ladeEigenFarben() {
  const v = lies(EIGEN_KEY, null);
  return Array.isArray(v) && v.length === 2 && v.every((f) => FARBWERT.test(String(f))) ? v : null;
}
export function speichereEigenFarben(paar) {
  try {
    localStorage.setItem(EIGEN_KEY, JSON.stringify(paar));
  } catch {
    /* nicht gemerkt */
  }
}

// Pult-Look (seit 3.12.2026, VIP): Gold, Holz oder Neon — gilt, solange man auflegt. Der Server setzt bei jedem neuen DJ
// auf „standard“ zurück; die eigene Wahl merkt sich der Browser und schickt sie beim Antreten von selbst (Keller.jsx).
// Server: Backend/partykeller/party.js PULT_LOOKS — gleich halten (der Test vergleicht).
export const PULT_LOOKS = ["standard", "gold", "holz", "neon"];
const PULT_KEY = "partykeller.pultlook";
export function ladePultLook() {
  // (nicht über lies(): das gibt nur Objekte zurück — ein gemerkter Text fiel dort immer auf „standard“ zurück)
  try {
    const v = JSON.parse(localStorage.getItem(PULT_KEY) || "null");
    return PULT_LOOKS.includes(v) ? v : "standard";
  } catch {
    return "standard";
  }
}
export function merkePultLook(look) {
  try {
    localStorage.setItem(PULT_KEY, JSON.stringify(PULT_LOOKS.includes(look) ? look : "standard"));
  } catch {
    /* nicht gemerkt */
  }
}

// Dropzeit je Lied: die Stelle (Sekunden), an der der Drop kommt. Teil der Musiksammlung — liegt im Browser und, wer
// angemeldet ist, am Konto. Legt der DJ das Lied wieder auf, zählt der Partykeller den Drop von selbst an (Keller.jsx
// stellt die Zeit beim Start des Lieds wieder ein).
/** Alle gemerkten Dropzeiten: { [YouTube-ID]: { s, t } }. */
export function ladeDrops() {
  return sammlung().drops;
}
/** → Sekunden oder null. */
export function ladeDropzeit(id) {
  return sammlung().drops[id]?.s ?? null;
}
/** sek: Stelle im Lied; null oder 0 löscht den Eintrag. */
export function merkeDropzeit(id, sek, jetzt = Date.now()) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(String(id))) return;
  const s = sammlung();
  if (Number.isFinite(sek) && sek > 0) {
    const neu = Math.round(sek * 10) / 10;
    if (s.drops[id]?.s === neu) return;
    s.drops[id] = { s: neu, t: jetzt };
    delete s.weg.d[id];
    // zu viele: die ältesten fallen heraus
    const ids = Object.keys(s.drops).sort((a, b) => s.drops[a].t - s.drops[b].t);
    for (const weg of ids.slice(0, Math.max(0, ids.length - DROPS_MAX))) delete s.drops[weg];
  } else if (s.drops[id]) {
    delete s.drops[id];
    s.weg.d[id] = jetzt;
  } else return;
  speichere(s);
}

/**
 * Takt je Lied: { [YouTube-ID]: { tempo, rel, t } } — tempo in Schlägen je Minute, rel = Millisekunden vom Liedanfang
 * bis zu einem Schlag. Legt der DJ das Lied wieder auf, stimmen die Lichter sofort.
 */
export function ladeTakte() {
  return sammlung().takte;
}
/**
 * Tempo eines Lieds von Hand festlegen (Feld bei den Favoriten). Ein schon mitgetippter Schlag bleibt erhalten — er
 * liegt an einer Stelle im Lied und hängt nicht am Tempo. tempo leer oder 0: der Eintrag wird gelöscht.
 */
export function setzeTempo(id, tempo, jetzt = Date.now()) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(String(id))) return;
  if (!tempo) {
    const s = sammlung();
    if (!s.takte[id]) return;
    delete s.takte[id];
    s.weg.t[id] = jetzt;
    speichere(s);
    return;
  }
  merkeTakt(id, tempo, ladeTakte()[id]?.rel || 0, jetzt);
}
export function merkeTakt(id, tempo, rel, jetzt = Date.now()) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(String(id)) || !Number.isFinite(tempo) || !Number.isFinite(rel)) return;
  const s = sammlung();
  const alt = s.takte[id];
  if (alt && alt.tempo === tempo && alt.rel === Math.round(rel)) return;
  s.takte[id] = { tempo, rel: Math.round(rel), t: jetzt };
  delete s.weg.t[id];
  // zu viele: die ältesten fallen heraus
  const ids = Object.keys(s.takte).sort((a, b) => s.takte[a].t - s.takte[b].t);
  for (const weg of ids.slice(0, Math.max(0, ids.length - TAKTE_MAX))) delete s.takte[weg];
  speichere(s);
}

// Lichtshow je Lied (seit Runde 48, 28.11.2026 — Nutzer: „Lichtshow für den DJ speichern pro Lied“): Was der DJ während
// eines Lieds an Licht und Effekten gemacht hat, mit der Stelle im Lied (Backend/partykeller/party.js sauberShow prüft
// dasselbe). Gemerkt in diesem Browser — nicht am Konto: Die Musiksammlung dort hat höchstens 64 KB, und eine Show kann
// mehrere hundert Schritte haben.
const SHOWS_KEY = "partykeller.shows"; // { [YouTube-ID]: { s: [Schritte], t } }
export const SHOWS_MAX = 60;
export const SHOW_SCHRITTE_MAX = 400; // (wie SHOW_MAX im Server)
const ID_RE = /^[A-Za-z0-9_-]{11}$/;
/** Alle gemerkten Shows: { [YouTube-ID]: { s, t } }. */
export function ladeShows() {
  const v = lies(SHOWS_KEY, {});
  return v && typeof v === "object" && !Array.isArray(v) ? v : {};
}
/** Die Show eines Lieds: [{ t, e } | { t, r }] oder null. */
export function ladeShow(id) {
  const e = ladeShows()[id];
  return e && Array.isArray(e.s) && e.s.length ? e.s : null;
}
/** Show eines Lieds merken (schritte null oder leer: löschen). Bei zu vielen fallen die ältesten heraus. */
export function merkeShow(id, schritte, jetzt = Date.now()) {
  if (!ID_RE.test(String(id))) return false;
  const alle = ladeShows();
  if (Array.isArray(schritte) && schritte.length) {
    alle[id] = { s: schritte.slice(0, SHOW_SCHRITTE_MAX), t: jetzt };
    const ids = Object.keys(alle).sort((a, b) => (alle[a].t || 0) - (alle[b].t || 0));
    for (const weg of ids.slice(0, Math.max(0, ids.length - SHOWS_MAX))) delete alle[weg];
  } else if (alle[id]) delete alle[id];
  else return true;
  try {
    localStorage.setItem(SHOWS_KEY, JSON.stringify(alle));
    return true;
  } catch {
    return false; // (voll — nicht gemerkt)
  }
}
