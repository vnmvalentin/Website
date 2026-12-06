// API-Client für das Abo (/api/billing, Backend/billing). Bezahlt wird bei Stripe: checkout und
// portal liefern eine Adresse, auf die der Browser wechselt.
async function apiFetch(path, opts = {}) {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json?.error || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return json;
}

// Nur die Anzeige — abgerechnet wird der Preis, der in Stripe hinterlegt ist (STRIPE_PRICE_PREMIUM).
// Ändert sich der Preis dort, muss diese Zeile mit.
export const PREMIUM_PRICE = "4 €";

// Was das Abo freischaltet — dieselbe Liste zeigen die Seite /abo und der Dialog im Twitch-Dashboard
export const PREMIUM_INCLUDES = [
  "Hype Train: der Zug fährt durchs Bild und wächst mit jedem Level",
  "Raid-Ansturm: die Raider laufen durch den Stream",
  "Flugzeug mit Banner",
  "Murmelbahn: Rennen für den Chat, auch per Kanalpunkte",
  "Eigene Töne und Bilder für jede Alert-Art",
  "Eigene Schrift für alle Overlay-Karten, 10 zur Auswahl",
  "Happy Hour im Subathon: Abos, Bits und Spenden zählen doppelt oder dreifach",
  "Win Challenge: eigene Schrift für das Overlay, 10 zur Auswahl",
  "Win Challenge: Zielfeier — sind alle Challenges geschafft, erscheint eine Karte mit Konfetti und der Zeit",
  "Win Challenge: Vorlagen — Challenge-Listen sichern und mit einem Klick laden",
  "Win Challenge: bleibt gespeichert — dein Overlay wird nicht mehr wegen Inaktivität gelöscht",
  "Bingo: bis zu fünf eigene Bingos statt einem",
];

// Dieselbe Liste auf Englisch, Punkt für Punkt in derselben Reihenfolge — für die englische Fassung der AGB
// (pages/Legal/AgbEn.jsx). Ein Test hält beide Listen gleich lang (pages/Legal/__tests__/legal.test.js).
export const PREMIUM_INCLUDES_EN = [
  "Hype Train: the train rides through the picture and grows with every level",
  "Raid rush: the raiders run through the stream",
  "Plane with banner",
  "Marble race: races for the chat, also via channel points",
  "Your own sounds and images for every alert type",
  "Your own font for all overlay cards, 10 to choose from",
  "Happy hour in the subathon: subs, bits and donations count double or triple",
  "Win Challenge: your own font for the overlay, 10 to choose from",
  "Win Challenge: finish celebration — once all challenges are done, a card with confetti and the time appears",
  "Win Challenge: templates — save challenge lists and load them with one click",
  "Win Challenge: stays saved — your overlay is no longer deleted for inactivity",
  "Bingo: up to five bingos of your own instead of one",
];

// ── VIP-Pass des Partykellers (seit 26.11.2026): ein eigenes Abo neben dem Premium-Abo ──────────────────────────
// Abgerechnet wird der Preis, der in Stripe hinterlegt ist (STRIPE_PRICE_VIP) — ändert er sich dort, muss diese Zeile mit.
export const VIP_PRICE = "4 €";
// Was der VIP-Pass freischaltet — dieselbe Liste zeigen das Menü im Partykeller, der Kauf-Dialog und die AGB
export const VIP_INCLUDES = [
  "„VIP“ an deinem Namen, für alle im Saal sichtbar",
  // (Runde 60, 01.12.2026: Stufen nach Monaten — pages/Partykeller/treue.js; die Monate zählen zusammen)
  "Stufen nach Monaten: Dein Abzeichen am Namen steigt mit 1, 2, 3, 6, 9, 12, 18 und 24 Monaten auf (die Monate zählen zusammen, auch nach einer Pause) — dazu fünf Treue-Stücke, die es nur so gibt: Orden ab Monat 2, Lorbeerkranz ab 3, Königsumhang ab 6, Diamantkrone ab 12, goldene Flügel ab 24",
  "VIP-Lounge: die Empore über der Bar und die Fläche über den Sofas — mit Whirlpool, Automatenraum, rotem Zimmer und einer eigenen gläsernen Tanzfläche",
  "Spaßraum im Hof: mechanischer Bulle, Darts, Kicker, Greifautomat und Flipper",
  "DJ-Schlange: du stellst dich vorn an",
  // (Runde 67, 2.12.2026: Illusionswürfel dazu; Achterbahn, Kippboden, Tornado und Flut waren schon VIP, fehlten hier aber)
  "Als DJ: Illusionswürfel, Fahrt in den Keller, Achterbahn, Kippboden, Tornado, Flut, Lichtgewitter und Überladung auslösen",
  "13 VIP-Stücke: Sektflasche, goldenes Mikrofon, Geldfächer, goldene Sonnenbrille, Krone, Goldkette, Peitsche, Handschellen, Ledermaske, Brüste (auch mit Nippel-Quasten), Pimmel zum Ankleben und das aufblasbare Pimmel-Kostüm",
  "Musiksammlung: 100 Favoriten statt 20 und 10 Ordner statt 3",
  "Sprachchat: fünf Stimm-Effekte (Telefon, Megafon, Roboter, Hall, Unter Wasser)",
  // (Runde 53: die Effekte gibt es sonst einzeln für Kronkorken oder Geld — Backend/laden/katalogPartykeller.js vip: true)
  "Fünf Effekte in allen Farben: Lichtspuren, Glitzer beim Sprung, Kuss-Herzen, farbiges Namensschild und Aura",
];
// Dieselbe Liste auf Englisch, Punkt für Punkt in derselben Reihenfolge — für die englische Fassung der AGB
export const VIP_INCLUDES_EN = [
  "“VIP” next to your name, visible to everyone in the hall",
  "Tiers by months: the badge next to your name moves up at 1, 2, 3, 6, 9, 12, 18 and 24 months (months add up, even after a break) — plus five loyalty items you cannot get any other way: medal from month 2, laurel wreath from 3, royal cape from 6, diamond crown from 12, golden wings from 24",
  "VIP lounge: the gallery above the bar and the area above the sofas — with whirlpool, slot machine room, red room and a glass dance floor of its own",
  "Fun room in the yard: mechanical bull, darts, table football, claw machine and pinball",
  "DJ queue: you join at the front",
  "As DJ: trigger the illusion cube, the ride down into the cellar, the roller coaster, the tilting floor, the tornado, the flood, the light storm and the overload",
  "13 VIP items: champagne bottle, golden microphone, money fan, golden sunglasses, crown, gold chain, whip, handcuffs, leather mask, breasts (also with nipple tassels), stick-on penis and the inflatable penis costume",
  "Music collection: 100 favourites instead of 20 and 10 folders instead of 3",
  "Voice chat: five voice effects (phone, megaphone, robot, reverb, underwater)",
  "Five effects in every colour: light footprints, glitter when jumping, kiss hearts, coloured name tag and aura",
];

/** { configured, premium: { active, source, until, cancelAtPeriodEnd, status }, vip: { … wie premium }, vipConfigured, hasCustomer } */
export const getBillingStatus = () => apiFetch("/api/billing/status");

/** Öffnet die Bezahlseite. `consent`: der Hinweis zum Widerrufsrecht wurde angehakt. `plan: "vip"`: der VIP-Pass statt des Premium-Abos. */
export async function startCheckout({ consent, returnPath, plan }) {
  const { url } = await apiFetch("/api/billing/checkout", { method: "POST", body: JSON.stringify({ consent, returnPath, ...(plan ? { plan } : {}) }) });
  window.location.assign(url);
}

/** Öffnet das Stripe-Kundenportal (kündigen, Zahlungsart, Rechnungen). */
export async function openPortal(returnPath) {
  const { url } = await apiFetch("/api/billing/portal", { method: "POST", body: JSON.stringify({ returnPath }) });
  window.location.assign(url);
}

/** „bis 14.11.2026“ aus dem Ende des bezahlten Zeitraums (ms), leer wenn unbefristet */
export const untilText = (ms) => (ms ? new Date(ms).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }) : "");
