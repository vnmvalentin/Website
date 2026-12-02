// kontoStand.js — die Musiksammlung des Partykellers am Konto (utils/spielKonto.js): Favoriten, Tempo und Dropzeit je Lied.
// Rein, ohne React und Netz (node --test).
//
// Der Stand: { favoriten: [{ id, titel, t, o? }], takte: { [id]: { tempo, rel, t } }, drops: { [id]: { s, t } },
//             weg: { f: { [id]: t }, t: { [id]: t }, d: { [id]: t } } }
//   drops  Dropzeit je Lied: s = Stelle im Lied in Sekunden (auf Zehntel), an der der Drop kommt. Eigene Liste neben
//          den Takten, weil ein Lied eine Dropzeit haben kann, ohne dass sein Tempo gemerkt ist (und umgekehrt).
//   t    wann der Eintrag zuletzt gesetzt wurde (ms) — beim Zusammenführen zweier Geräte gewinnt der neuere
//   weg  wann etwas gelöscht wurde. Ohne das käme ein Favorit, den man am Handy entfernt, vom Rechner immer wieder
//        zurück (dort steht er ja noch). Eine Löschung gilt, solange kein neuerer Eintrag desselben Lieds da ist.
//   o    Ordner des Favoriten (Name, fehlt = ohne Ordner). Ein Ordner ist nur dieser Name an seinen Liedern — es gibt
//        keine eigene Ordnerliste, die man abgleichen müsste. Wer ein Lied verschiebt, setzt t neu; so gewinnt beim
//        Zusammenführen der Ordner vom Gerät, auf dem zuletzt sortiert wurde.
// Ältere Einträge ohne t (aus der Zeit vor dem Konto-Abgleich) zählen als t = 0.
// aussehen (seit 26.11.2026, optional): { name, skin, stab, stabFarbe, teile, t } — Name, Blob, Leuchtstäbe und Party-Sachen
//   als ein Block; der mit der neueren Zeit gewinnt als Ganzes (siehe sauberAussehen).

import { stabNr } from "./staebe.js";
import { sauberTeile } from "./teile.js";

// So viele Favoriten hält der Speicher höchstens (das ist die Grenze MIT VIP-Pass). Ohne Pass lassen sich nur
// FAVORITEN_FREI anlegen und ORDNER_FREI Ordner — was jemand darüber hinaus schon hat, bleibt ihm (nichts wird gelöscht,
// auch nicht, wenn der Pass ausläuft); er kann dann nur nichts Neues dazulegen. Geprüft wird das im Tablet (PartyPult).
// (Zahlen vom Nutzer, 26.11.2026: „mit 100 Favoriten kauft sich keiner den Pass“ — bis dahin hatte niemand über 30;
// am selben Tag ohne Pass von 35 auf 20 gesenkt)
export const FAVORITEN_MAX = 100; // (Nutzer 26.11.2026: 100 statt 200)
export const FAVORITEN_FREI = 20;
export const ORDNER_FREI = 3;
export const ORDNER_VIP = 10;
/** Darf noch ein Favorit dazu? anzahl: so viele gibt es schon. */
export const favoritFrei = (anzahl, vip) => anzahl < (vip ? FAVORITEN_MAX : FAVORITEN_FREI);
/** Darf noch ein NEUER Ordner dazu? anzahl: so viele gibt es schon. */
export const ordnerFrei = (anzahl, vip) => anzahl < (vip ? ORDNER_VIP : ORDNER_FREI);
export const TAKTE_MAX = 300;
export const DROPS_MAX = 300;
/** Früheste und späteste Dropzeit in Sekunden (wie Backend/partykeller/party.js: 4 s Vorlauf, höchstens 12 Stunden). */
export const DROP_MIN = 4;
export const DROP_MAX = 12 * 3600;
const WEG_MAX = 300;
export const ORDNER_NAME_MAX = 24;
/** Ordnername säubern (leer = ohne Ordner). */
export const ordnerName = (v) => String(v || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, ORDNER_NAME_MAX);
const ID = /^[A-Za-z0-9_-]{11}$/;
const zeit = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);

/**
 * Aussehen am Konto (seit 26.11.2026 — vorher lag es nur im Browser, und derselbe Twitch-Login sah in einem zweiten
 * Browser anders aus): Name, Blob, Leuchtstäbe und Party-Sachen als EIN Block mit einer Zeit. Beim Zusammenführen
 * gewinnt der Block mit der neueren Zeit als Ganzes. t = 1 heißt „nie selbst geändert“ (der zufällige Blob eines
 * frischen Browsers): Das verliert gegen alles, was am Konto liegt.
 * Der Blob (skin) wird hier nur durchgereicht — geprüft wird er beim Laden (Spieleabend/prefs.js eigenerSkin).
 */
export function sauberAussehen(a) {
  if (!a || typeof a !== "object" || !zeit(a.t) || !a.skin || typeof a.skin !== "object") return null;
  let skin;
  try {
    const text = JSON.stringify(a.skin);
    if (text.length > 2000) return null;
    skin = JSON.parse(text);
  } catch {
    return null;
  }
  const outfits = sauberOutfits(a.outfits);
  return {
    name: String(a.name || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 20),
    skin,
    stab: stabNr(a.stab),
    stabFarbe: stabNr(a.stabFarbe) || 1,
    teile: sauberTeile(a.teile),
    t: zeit(a.t),
    ...(outfits.some(Boolean) ? { outfits } : {}),
  };
}

/**
 * Gespeicherte Outfits (seit 29.11.2026, Nutzer: „Outfits speichern — mit VIP 3 Plätze, sonst 1“): immer
 * OUTFIT_PLAETZE Einträge, je null (leer) oder { name, skin, stab, stabFarbe, teile }. Was ohne Pass nicht nutzbar ist
 * (Platz 2 und 3), bleibt gespeichert — wie bei den Favoriten wird nichts gelöscht, wenn der Pass ausläuft.
 */
export const OUTFIT_PLAETZE = 3;
export const OUTFIT_FREI = 1;
export function sauberOutfits(liste) {
  const roh = Array.isArray(liste) ? liste : [];
  return Array.from({ length: OUTFIT_PLAETZE }, (_, i) => {
    const o = roh[i];
    if (!o || typeof o !== "object" || !o.skin || typeof o.skin !== "object") return null;
    let skin;
    try {
      const text = JSON.stringify(o.skin);
      if (text.length > 2000) return null;
      skin = JSON.parse(text);
    } catch {
      return null;
    }
    return {
      name: String(o.name || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 24) || `Outfit ${i + 1}`,
      skin,
      stab: stabNr(o.stab),
      stabFarbe: stabNr(o.stabFarbe) || 1,
      teile: sauberTeile(o.teile),
    };
  });
}

/** Beliebige Eingabe → sauberer Stand (nie null). */
export function normalisiere(roh) {
  const r = roh && typeof roh === "object" ? roh : {};
  const favoriten = [];
  const gesehen = new Set();
  for (const f of Array.isArray(r.favoriten) ? r.favoriten : []) {
    if (!f || !ID.test(String(f.id)) || gesehen.has(f.id)) continue;
    gesehen.add(f.id);
    const o = ordnerName(f.o);
    favoriten.push({ id: f.id, titel: String(f.titel || "").slice(0, 80), t: zeit(f.t), ...(o ? { o } : {}) });
  }
  const takte = {};
  for (const [id, e] of Object.entries(r.takte && typeof r.takte === "object" ? r.takte : {})) {
    const tempo = Math.round(Number(e?.tempo));
    if (!ID.test(id) || !Number.isFinite(tempo) || tempo < 60 || tempo > 220) continue;
    takte[id] = { tempo, rel: Number.isFinite(Number(e.rel)) ? Math.max(0, Math.round(Number(e.rel))) : 0, t: zeit(e.t) };
  }
  const drops = {};
  for (const [id, e] of Object.entries(r.drops && typeof r.drops === "object" ? r.drops : {})) {
    // (eine nackte Zahl stammt aus der ersten Fassung, die nur im Browser lag: zählt als t = 0)
    const s = Math.round(Number(typeof e === "number" ? e : e?.s) * 10) / 10;
    if (!ID.test(id) || !Number.isFinite(s) || s < DROP_MIN || s > DROP_MAX) continue;
    drops[id] = { s, t: zeit(typeof e === "number" ? 0 : e.t) };
  }
  const weg = { f: {}, t: {}, d: {} };
  for (const art of ["f", "t", "d"]) {
    for (const [id, t] of Object.entries(r.weg?.[art] && typeof r.weg[art] === "object" ? r.weg[art] : {})) if (ID.test(id) && zeit(t)) weg[art][id] = zeit(t);
  }
  const aussehen = sauberAussehen(r.aussehen);
  return { favoriten, takte, drops, weg, ...(aussehen ? { aussehen } : {}) };
}

/** Nur die neuesten n Einträge einer Zuordnung { id: zeit } behalten. */
function juengste(zuordnung, n) {
  const e = Object.entries(zuordnung);
  return e.length <= n ? zuordnung : Object.fromEntries(e.sort((a, b) => b[1] - a[1]).slice(0, n));
}

/**
 * Zwei Stände (Konto und Browser) zu einem: je Lied gewinnt, was zuletzt geschah — setzen oder löschen. Bei gleicher
 * Zeit gewinnt der erste (das Konto), eine Löschung nur, wenn sie neuer ist als der Eintrag.
 */
export function fuehreZusammen(a, b) {
  const [x, y] = [normalisiere(a), normalisiere(b)];
  const weg = { f: {}, t: {}, d: {} };
  for (const art of ["f", "t", "d"]) for (const s of [x, y]) for (const [id, t] of Object.entries(s.weg[art])) weg[art][id] = Math.max(weg[art][id] || 0, t);

  const fav = new Map();
  for (const f of [...x.favoriten, ...y.favoriten]) {
    const alt = fav.get(f.id);
    if (!alt) fav.set(f.id, f);
    // derselbe Favorit auf beiden Geräten: der neuere Eintrag, den Titel von dem, der einen hat
    else fav.set(f.id, f.t > alt.t ? { ...f, titel: f.titel || alt.titel } : { ...alt, titel: alt.titel || f.titel });
  }
  const favoriten = [...fav.values()].filter((f) => !(weg.f[f.id] > f.t));
  // neueste zuerst; Einträge ohne Zeit behalten ihre Reihenfolge (sort ist stabil)
  favoriten.sort((p, q) => q.t - p.t);

  const takte = {};
  for (const s of [x, y]) {
    for (const [id, e] of Object.entries(s.takte)) if (!takte[id] || e.t > takte[id].t) takte[id] = e;
  }
  for (const id of Object.keys(takte)) if (weg.t[id] > takte[id].t) delete takte[id];
  const behalten = Object.entries(takte).sort((p, q) => q[1].t - p[1].t).slice(0, TAKTE_MAX);

  // Dropzeiten: wie die Takte — der neuere Eintrag gewinnt, eine neuere Löschung nimmt ihn weg
  const drops = {};
  for (const s of [x, y]) {
    for (const [id, e] of Object.entries(s.drops)) if (!drops[id] || e.t > drops[id].t) drops[id] = e;
  }
  for (const id of Object.keys(drops)) if (weg.d[id] > drops[id].t) delete drops[id];
  const dropsBehalten = Object.entries(drops).sort((p, q) => q[1].t - p[1].t).slice(0, DROPS_MAX);

  // Löschungen, die ein neuerer Eintrag überholt hat, braucht niemand mehr
  for (const f of favoriten) if (weg.f[f.id] <= f.t) delete weg.f[f.id];
  for (const [id, e] of behalten) if (weg.t[id] <= e.t) delete weg.t[id];
  for (const [id, e] of dropsBehalten) if (weg.d[id] <= e.t) delete weg.d[id];
  // Aussehen: der neuere Block gewinnt als Ganzes; bei gleicher Zeit der erste (das Konto)
  const aussehen = !y.aussehen || (x.aussehen && x.aussehen.t >= y.aussehen.t) ? x.aussehen : y.aussehen;
  return {
    favoriten: favoriten.slice(0, FAVORITEN_MAX),
    takte: Object.fromEntries(behalten),
    drops: Object.fromEntries(dropsBehalten),
    weg: { f: juengste(weg.f, WEG_MAX), t: juengste(weg.t, WEG_MAX), d: juengste(weg.d, WEG_MAX) },
    ...(aussehen ? { aussehen } : {}),
  };
}

/** Gibt es in diesem Stand überhaupt etwas? (Ein leerer Browser übernimmt den Konto-Stand, statt zusammenzuführen.) */
export const istLeer = (s) =>
  !s.favoriten.length && !Object.keys(s.takte).length && !Object.keys(s.drops || {}).length && !Object.keys(s.weg.f).length && !Object.keys(s.weg.t).length && !Object.keys(s.weg.d || {}).length;

/**
 * Dropzeit lesen, wie man sie eintippt: „83“, „1:23“ oder „1:23,5“ → Sekunden (auf Zehntel); leer → 0 (keine);
 * Unsinn oder außerhalb von DROP_MIN … DROP_MAX → null.
 */
export function leseDropzeit(text) {
  const t = String(text ?? "").trim().replace(",", ".");
  if (!t) return 0;
  const m = t.match(/^(?:(\d{1,3}):)?(\d{1,5}(?:\.\d)?)$/);
  if (!m) return null;
  if (m[1] !== undefined && Number(m[2]) >= 60) return null;
  const s = Math.round((Number(m[1] || 0) * 60 + Number(m[2])) * 10) / 10;
  return s >= DROP_MIN && s <= DROP_MAX ? s : null;
}
/** Dropzeit zeigen: 83,5 → „1:23,5“, 83 → „1:23“. */
export function zeigeDropzeit(s) {
  const zehntel = Math.round((s % 1) * 10);
  const ganz = Math.floor(s + 1e-6);
  return `${Math.floor(ganz / 60)}:${String(ganz % 60).padStart(2, "0")}${zehntel ? `,${zehntel}` : ""}`;
}
