// utils/laden.js — Laden (/laden, Server Backend/laden/): Katalog, eigener Stand, Bezahlseite öffnen, Dankesliste.
// Gekauft wird immer über die Bezahlseite von Stripe; verbucht wird erst, wenn Stripe die Zahlung meldet (Webhook) —
// nach der Rückkehr (?kauf=ok) also kurz nachfragen.
//
// ANDOCKSTELLE für Spiele: holeBesitz(spiel) → IDs der gekauften Designs dieses Kontos (ohne Anmeldung leer).
// Die Artikel selbst stehen in Backend/laden/katalog.js.

async function api(pfad, { method = "GET", body } = {}) {
  const r = await fetch(`/api/laden${pfad}`, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(d.error || `Fehler ${r.status}`);
    e.code = d.fehler || null;
    e.status = r.status;
    e.data = d;
    throw e;
  }
  return d;
}

/**
 * { verfuegbar, unterstuetzer: { betraege: [cent] }, artikel: [{ id, spiel, name, text, preisCent, preisKk, bild, vip,
 *   saison: { von, bis, offen } | null }], sets: [{ id, name, teile, rabatt }],
 *   spiele: { [spielId]: { name: { de, en }, pfad, wo: { de, en } | null } } }
 * (vip: im VIP-Pass des Partykellers enthalten; saison: nur in diesem Zeitraum kaufbar, offen = gerade jetzt)
 */
export const holeKatalog = () => api("/katalog");

/**
 * Designs nach Spiel, in der Reihenfolge des Katalogs — für Laden und Profil.
 * @returns {{ spiel: string, info: { name: object, pfad: string, wo: object|null }, artikel: object[] }[]}
 */
export function nachSpiel(artikel = [], spiele = {}) {
  const gruppen = new Map();
  for (const a of artikel) {
    if (!gruppen.has(a.spiel)) {
      const info = spiele?.[a.spiel] || {};
      gruppen.set(a.spiel, {
        spiel: a.spiel,
        info: { name: info.name || { de: a.spiel, en: a.spiel }, pfad: info.pfad || "/", wo: info.wo || null },
        artikel: [],
      });
    }
    gruppen.get(a.spiel).artikel.push(a);
  }
  return [...gruppen.values()];
}

/** Designs eines Spiels nach Gruppe geordnet (Reihenfolge des ersten Auftretens), dazu die Sprungmarken */
export function ordneNachGruppe(artikel = []) {
  const reihenfolge = [];
  for (const a of artikel) {
    const k = a.gruppe?.de || "";
    if (!reihenfolge.includes(k)) reihenfolge.push(k);
  }
  // Der Server gibt jeder Gruppe einen Rang (katalog.js GRUPPEN): das Größte zuerst, nicht die Reihenfolge im Katalog
  const rang = new Map();
  for (const a of artikel) if (Number.isInteger(a.gruppe?.rang) && !rang.has(a.gruppe.de)) rang.set(a.gruppe.de, a.gruppe.rang);
  reihenfolge.sort((x, y) => (rang.get(x) ?? 999) - (rang.get(y) ?? 999));
  const sortiert = [...artikel].sort((a, b) => reihenfolge.indexOf(a.gruppe?.de || "") - reihenfolge.indexOf(b.gruppe?.de || ""));
  const marken = reihenfolge.filter(Boolean).map((k) => {
    const start = sortiert.findIndex((a) => (a.gruppe?.de || "") === k);
    return { schluessel: k, gruppe: sortiert[start].gruppe, start };
  });
  return { sortiert, marken };
}

/** { besitz: [ids], wunsch: [ids], unterstuetzer: { summeCent, anzahl, seit, aufListe } | null } — nur angemeldet */
export const holeMeinStand = () => api("/mein");

/**
 * „Neu im Inventar“ (components/LadenNeu.jsx): { kaeufe, nachtraege } — je Eintrag { artikelId, name, spielName, pfad,
 * zeilen: [{ de, en, bild }] }, Nachträge zusätzlich nachtragId. Nur angemeldet.
 */
export const holeNeu = () => api("/neu");
/** Das Gezeigte als gesehen melden → der neue Stand wie holeNeu */
export const meldeNeuGesehen = ({ artikel = [], nachtraege = [] }) => api("/neu/gesehen", { method: "POST", body: { artikel, nachtraege } });
/** Ereignis am window: „es könnte etwas Neues im Inventar sein“ — LadenNeu.jsx fragt dann nach */
export const LADEN_NEU_EREIGNIS = "laden-neu";

/** { namen: [{ name, seit }] } */
export const holeDankesliste = () => api("/dankesliste");

/** Design auf die Wunschliste setzen (an = true) oder herunternehmen → der neue eigene Stand wie holeMeinStand */
export const setzeWunsch = (artikelId, an) => api("/wunsch", { method: "PUT", body: { artikelId, an: Boolean(an) } });

export const setzeDankesliste = (an) => api("/dankesliste", { method: "PUT", body: { an: Boolean(an) } });

/** Gekaufte Designs eines Spiels (IDs) — leer ohne Anmeldung oder bei Fehler */
export const holeBesitz = (spiel) => api(`/besitz/${encodeURIComponent(spiel)}`).then((d) => d.artikel || []).catch(() => []);

/**
 * Bezahlseite für einen Beitrag (/unterstuetzen) öffnen und hinwechseln. `zustimmung` = Haken zum sofortigen Beginn
 * (das Backend prüft mit). Designs gehen seit 02.12.2026 nur über den Warenkorb: starteKorbKauf.
 * @param {{ betragCent: number, aufListe?: boolean, zustimmung: boolean, lang?: string, returnPath?: string }} kauf
 */
export async function starteKauf({ betragCent, aufListe = false, zustimmung, lang = "de", returnPath = "/unterstuetzen" }) {
  const d = await api("/checkout", { method: "POST", body: { typ: "unterstuetzer", betragCent, aufListe, zustimmung: zustimmung === true, lang, returnPath } });
  window.location.assign(d.url);
}

/**
 * Warenkorb bezahlen (Runde 60): mehrere Designs in EINER Zahlung — für sich selbst oder, mit `fuer` (Twitch-Name), als
 * Geschenk. Fehler tragen code (schon | saison | empfaenger-hat | empfaenger | selbst | twitch | geschenk-grenze …)
 * und in e.data.ids die betroffenen Designs.
 */
export async function starteKorbKauf({ artikelIds, fuer = null, zustimmung, lang = "de", returnPath = "/laden" }) {
  const d = await api("/checkout", { method: "POST", body: { typ: "korb", artikelIds, fuer: fuer || undefined, zustimmung: zustimmung === true, lang, returnPath } });
  window.location.assign(d.url);
}

/**
 * Einen Pass verschenken (Runde 60): Einmalzahlung, feste Laufzeit, kein Abo. plan: "premium" | "vip", monate aus
 * katalog.paesse. Fehler: code pass-nicht (e.data.grund: betreiber | dauerhaft | abo-laeuft), empfaenger, selbst …
 */
export async function starteGeschenkPass({ plan, monate, fuer, zustimmung, lang = "de", returnPath = "/laden" }) {
  const d = await api("/checkout", { method: "POST", body: { typ: "pass", plan, monate, fuer, zustimmung: zustimmung === true, lang, returnPath } });
  window.location.assign(d.url);
}

/**
 * Empfänger eines Geschenks prüfen (Twitch-Name): → { name, login, hat: [IDs, die er schon besitzt],
 * pass: { moeglich, grund, ab } | null }. Wirft mit code empfaenger (gibt es nicht / kein Konto hier) | selbst | name | twitch.
 */
export const pruefeEmpfaenger = ({ name, artikelIds = [], plan = null }) => api("/empfaenger", { method: "POST", body: { name, artikelIds, plan: plan || undefined } });

/**
 * Mit Kronkorken kaufen (ohne Bezahlseite): → { kronkorken: neuer Stand, mein: eigener Stand wie holeMeinStand }.
 * Reicht der Stand nicht, wirft es mit code "zu-wenig" (dazu e.data.stand, e.data.fehlt).
 */
export async function kaufeMitKronkorken(artikelId) {
  return api("/kronkorken/kauf", { method: "POST", body: { artikelId } });
}

/**
 * Set mit Kronkorken kaufen (Runde 53, katalog.sets): bezahlt wird nur, was noch fehlt, mit dem Rabatt des Sets.
 * → { kronkorken, preis, neu: [Artikel-IDs], mein }. Fehler mit code "zu-wenig" | "schon" | "saison" | "set".
 */
export async function kaufeSet(setId) {
  return api("/kronkorken/set", { method: "POST", body: { setId } });
}

/**
 * Preis eines Sets für jemanden mit diesem Besitz — wie der Server (Backend/laden/katalog.js setPreis): fehlende
 * Stücke × (1 − rabatt), abgerundet. → { fehlen: [ids], summe, preis }
 * @param {{ teile: string[], rabatt: number }} set
 * @param {Map<string, object>} artikelVon  Artikel-ID → Artikel (mit preisKk)
 * @param {Iterable<string>} besitz
 */
export function setPreis(set, artikelVon, besitz = []) {
  const hat = new Set(besitz);
  const fehlen = set.teile.filter((id) => !hat.has(id));
  const summe = fehlen.reduce((n, id) => n + (artikelVon.get(id)?.preisKk || 0), 0);
  return { fehlen, summe, preis: Math.floor(summe * (1 - set.rabatt)) };
}

/** Saison eines Artikels als Text: „1.12. bis 6.1.“ (en: „1 Dec to 6 Jan“) */
export function saisonText(saison, lang = "de") {
  const tag = (mmtt) => {
    const [m, d] = mmtt.split("-").map(Number);
    return lang === "en" ? new Date(Date.UTC(2026, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }) : `${d}.${m}.`;
  };
  return lang === "en" ? `${tag(saison.von)} to ${tag(saison.bis)}` : `${tag(saison.von)} bis ${tag(saison.bis)}`;
}

/**
 * Kronkorken des eigenen Kontos (Backend/konto/kronkorken.js): { stand, verdient, ausgegeben, heute: { xp, zeit },
 * regeln, verlauf: [{ menge, grund, ref, at }] } — nur angemeldet.
 */
export async function holeKronkorken() {
  const r = await fetch("/api/konto/kronkorken", { credentials: "include" });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || `Fehler ${r.status}`), { status: r.status });
  return d;
}

/**
 * Welcher Reiter des Ladens zu einer Adresse gehört (pages/Website/Laden.jsx) und wohin gescrollt wird.
 *   #abo, #vip → abo · #designs, #designs-<spiel> → designs · alles andere (auch ohne Sprungziel) → kronkorken
 * Ein Spiel, das es nur für Kronkorken gibt, öffnet unter #designs-<spiel> den Reiter Kronkorken an seinem Balken
 * (#kronkorken-<spiel>) — so bleibt die Form der Sprungziele im Reiter „Shop“ für alle Spiele gleich.
 * @param {string} ziel          Sprungziel ohne „#“
 * @param {string[]} geldSpiele  Spiele mit Designs für Geld
 * @param {string[]} kkSpiele    Spiele mit Artikeln für Kronkorken
 * @returns {{ reiter: "kronkorken"|"designs"|"abo", scrollZiel: string }}
 */
export function ladenReiter(ziel = "", geldSpiele = [], kkSpiele = []) {
  if (ziel === "abo" || ziel === "vip") return { reiter: "abo", scrollZiel: ziel };
  if (ziel === "designs") return { reiter: "designs", scrollZiel: ziel };
  if (ziel.startsWith("designs-")) {
    const spiel = ziel.slice("designs-".length);
    if (!geldSpiele.includes(spiel) && kkSpiele.includes(spiel)) return { reiter: "kronkorken", scrollZiel: `kronkorken-${spiel}` };
    return { reiter: "designs", scrollZiel: ziel };
  }
  if (ziel === "kronkorken" || ziel.startsWith("kronkorken-")) return { reiter: "kronkorken", scrollZiel: ziel };
  // ohne Sprungziel: Abo & VIP-Pass (seit 29.11.2026 die Startseite des Ladens, beide zugeklappt — Nutzerwunsch)
  return { reiter: "abo", scrollZiel: ziel };
}

/** Designs, die es für Geld gibt (preisCent) bzw. für Kronkorken (preisKk) */
export const fuerGeld = (artikel = []) => artikel.filter((a) => Number.isInteger(a.preisCent) && a.preisCent > 0);
export const fuerKronkorken = (artikel = []) => artikel.filter((a) => Number.isInteger(a.preisKk) && a.preisKk > 0);

/** 500 → „5 €“, 199 → „1,99 €“ (en: „€5“, „€1.99“) */
export function euro(cent, lang = "de") {
  const n = Number(cent || 0) / 100;
  return n.toLocaleString(lang === "en" ? "en-IE" : "de-DE", {
    style: "currency", currency: "EUR", minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
  });
}

/**
 * Feld „Eigener Betrag“ (Euro als Text) → Cent, oder null, wenn es kein ganzer Euro-Betrag zwischen den Grenzen ist.
 * Die Grenzen kommen vom Server (GET /katalog → unterstuetzer.minCent/maxCent), der beim Bezahlen mitprüft.
 */
export function eigenerBetragCent(text, minCent, maxCent) {
  const t = String(text ?? "").trim();
  if (!/^\d{1,6}$/.test(t)) return null;
  const cent = Number(t) * 100;
  return cent >= minCent && cent <= maxCent ? cent : null;
}
