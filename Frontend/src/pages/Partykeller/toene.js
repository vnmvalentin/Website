// toene.js — einzelne Geräusche des Partykellers lauter und leiser stellen (Menü → Ton → „Einzelne Töne“).
// Je Gruppe ein Wert von 0 bis 100 (Prozent ihrer vollen Lautstärke), gemerkt in diesem Browser. Die Gruppen nennen
// die Aufnahmen beim Namen (Dateien in public/media/spieleabend/klang); Spieleabend/sound.js rechnet den Wert beim
// Abspielen ein (setzeEinzelLaut). Rein, ohne React.
//
// Vorgaben: Feuerwerk und Dachmotor waren zu laut (Nutzer 25.11.2026) und stehen deshalb von Haus aus tiefer.

const reihe = (name, n) => Array.from({ length: n }, (_, i) => `${name}-${i + 1}`);

export const TON_GRUPPEN = [
  { id: "feuerwerk", name: "Feuerwerk", vorgabe: 40, aufnahmen: ["feuerwerk-knall", "feuerwerk-knistern", "feuerwerk-pfeifen", "feuerwerk-whiz"] },
  { id: "dach", name: "Dachmotor", vorgabe: 35, aufnahmen: ["dach-motor"] },
  { id: "duese", name: "Düsen der Tanzfläche", vorgabe: 70, aufnahmen: ["duese"] },
  { id: "trinken", name: "Trinken und Anstoßen", vorgabe: 100, aufnahmen: [...reihe("schluck", 2), "aah", "zisch", "glaeser"] },
  { id: "kotzen", name: "Kotzen und Klo", vorgabe: 100, aufnahmen: [...reihe("kotzen", 3), ...reihe("ruelpser", 3), "klospuelung", "wasserhahn"] },
  { id: "hicks", name: "Schluckauf", vorgabe: 100, aufnahmen: reihe("hicks", 2) },
  { id: "sachen", name: "Tröte und Konfetti-Kanone", vorgabe: 100, aufnahmen: ["troete", ...reihe("plopp", 2), ...reihe("klatsch", 4)] },
  { id: "spiele", name: "Airhockey und Bierpong", vorgabe: 100, aufnahmen: [...reihe("wuerfel-wurf", 3), ...reihe("juhu", 3)] },
  // (geliefert am 26.11.2026)
  { id: "peitsche", name: "Peitsche, Schläge, Küsschen", vorgabe: 100, aufnahmen: ["peitsche", "schlag", "kuss"] },
  // (geliefert am 28.11.2026: eigener Regler, damit man es allein leiser stellen oder ausschalten kann)
  { id: "stoehnen", name: "Stöhnen beim Peitschenhieb", vorgabe: 100, aufnahmen: reihe("stoehnen", 3) },
  { id: "sirene", name: "Sirene", vorgabe: 70, aufnahmen: ["sirene"] },
  // (seit 30.11.2026: Pfeifen beim Verstecken im Dunkeln)
  { id: "pfeife", name: "Trillerpfeife beim Verstecken", vorgabe: 80, aufnahmen: ["trillerpfeife"] },
  { id: "rest", name: "Sofa, Chips, Stange, Fotobox", vorgabe: 100, aufnahmen: [...reihe("kissen", 2), ...reihe("knusper", 7), ...reihe("knarzen", 2), ...reihe("schalter", 2), ...reihe("wusch", 3), ...reihe("staunen", 2)] },
];
const KEY = "partykeller.toene";
const sauber = (v, vorgabe) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Math.max(0, Math.min(100, Math.round(Number(v)))) : vorgabe);

/** Beliebige Eingabe → { id: Prozent } für alle Gruppen (Fehlendes und Unsinn = Vorgabe). */
export function sauberToene(roh) {
  const r = roh && typeof roh === "object" ? roh : {};
  return Object.fromEntries(TON_GRUPPEN.map((g) => [g.id, sauber(r[g.id], g.vorgabe)]));
}
export function ladeToene() {
  try {
    return sauberToene(JSON.parse(localStorage.getItem(KEY) || "null"));
  } catch {
    return sauberToene(null);
  }
}
export function speichereToene(werte) {
  try {
    localStorage.setItem(KEY, JSON.stringify(sauberToene(werte)));
  } catch {
    /* nicht gemerkt */
  }
}
/** { id: Prozent } → { Name der Aufnahme: Faktor 0…1 } für sound.setzeEinzelLaut. */
export function tonKarte(werte) {
  const w = sauberToene(werte);
  const karte = {};
  for (const g of TON_GRUPPEN) for (const a of g.aufnahmen) karte[a] = w[g.id] / 100;
  return karte;
}
