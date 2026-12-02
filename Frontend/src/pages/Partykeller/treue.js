// treue.js — VIP-Stufen nach Monaten (Runde 60, 01.12.2026 — Nutzer: „Steigerungswerte bei VIP im Keller: krasseres
// Abzeichen oder Cosmetics für die Anzahl der Monate, wie bei Twitch“). Rein, ohne React und three.js (node --test).
//
// Wer den VIP-Pass länger hat, steigt auf: Das Abzeichen am Namensschild wechselt mit der Stufe (ui/VipAbzeichen.jsx),
// und zu manchen Stufen gehört ein Stück, das es nur über die Monate gibt — nicht für Kronkorken, nicht für Geld
// (gebaut in scene/partyTreue.js). Die Monate zählt der Server (Backend/billing/vipTreue.js): zusammengezählt, eine
// Pause setzt nichts zurück. Die anderen im Saal bekommen nur die Stufe (person.vipStufe), man selbst die Monate
// (view.vipMonate). Server: Backend/partykeller/treue.js — STUFEN und TEILE_TREUE gleich halten (der Test vergleicht).

/** Ab so vielen Monaten beginnt Stufe 1, 2, 3 … (wie die Sub-Abzeichen bei Twitch) */
export const STUFEN = [1, 2, 3, 6, 9, 12, 18, 24];

/**
 * Wie das Abzeichen je Stufe aussieht (ui/VipAbzeichen.jsx malt daraus EIN Bild): Form und Farben. Von weitem
 * unterscheiden sich die Stufen an Umriss UND Farbe — Bronze, Silber, Gold als Raute; danach kommt je ein Merkmal
 * dazu (Stern, Flügel, Krone) und die Farbe wechselt.
 *   form: raute | stern | fluegel | krone;  zacken: Zahl der Kronenzacken;  steine: Edelsteine auf der Krone
 */
export const ABZEICHEN = [
  { name: "Bronze", form: "raute", grund: "#b9763f", rand: "#6b3d1a", licht: "#f0bd8c" },
  { name: "Silber", form: "raute", grund: "#c9d2dc", rand: "#5d6875", licht: "#ffffff" },
  { name: "Gold", form: "raute", grund: "#f2c230", rand: "#8a6410", licht: "#fff2b0" },
  { name: "Goldstern", form: "stern", grund: "#f2c230", rand: "#8a6410", licht: "#fff2b0" },
  { name: "Smaragd", form: "fluegel", grund: "#2fcf8a", rand: "#0f6b45", licht: "#c9ffe6" },
  { name: "Rubinkrone", form: "krone", zacken: 3, steine: 1, grund: "#f2c230", rand: "#8a6410", licht: "#fff2b0", stein: "#ff3355" },
  // (Saphir: die Krone selbst ist blau — in 15 px war sie als goldene Krone mit blauen Steinen nicht von der Rubinkrone zu unterscheiden)
  { name: "Saphirkrone", form: "krone", zacken: 5, steine: 3, grund: "#3f8bff", rand: "#143c8a", licht: "#cfe2ff", stein: "#ffd23f" },
  { name: "Diamantkrone", form: "krone", zacken: 5, steine: 5, grund: "#e9f6ff", rand: "#3a7fb0", licht: "#ffffff", stein: "#7fe3ff", fluegel: true },
];

/** Stufe (0 = kein Pass, sonst 1 … STUFEN.length) zu einer Zahl von Monaten */
export function stufeVon(monate) {
  const m = Math.floor(Number(monate) || 0);
  let stufe = 0;
  for (const ab of STUFEN) if (m >= ab) stufe += 1;
  return stufe;
}
/** Beliebige Eingabe → gültige Stufe 0 … STUFEN.length */
export const sauberStufe = (s) => (Number.isInteger(s) && s >= 0 && s <= STUFEN.length ? s : 0);
/** Name der Stufe („Gold“) oder "" */
export const stufenName = (stufe) => ABZEICHEN[sauberStufe(stufe) - 1]?.name || "";
/** „seit 6 Monaten“ / „im 1. Monat“ — für Titel und Listen */
export const monateText = (monate) => (monate <= 1 ? "im 1. Monat" : `seit ${monate} Monaten`);

/** Treue-Stücke: Platz → Nummer → ab so vielen Monaten (hinten an den Listen in teile.js TEILE) */
export const TEILE_TREUE = Object.freeze({
  hals: { 7: 2 }, // VIP-Orden am Band
  kopf: { 17: 3, 18: 12 }, // goldener Lorbeerkranz, Diamantkrone
  ruecken: { 5: 6 }, // Königsumhang
  fluegel: { 5: 24 }, // goldene Flügel
});
/** Ab wie vielen Monaten gibt es dieses Stück (0 = kein Treue-Stück)? */
export const treueAb = (platz, nr) => TEILE_TREUE[platz]?.[nr] || 0;

/**
 * Was als Nächstes kommt: → { monate, stufe, name, stueck? } oder null (höchste Stufe erreicht).
 * namen: (platz, nr) → Name des Stücks (teile.js TEILE) — hier hineingereicht, damit diese Datei nichts einbindet.
 */
export function naechste(monate, namen = () => "") {
  const stufe = stufeVon(monate);
  if (stufe >= STUFEN.length) return null;
  const ab = STUFEN[stufe];
  return { monate: ab, stufe: stufe + 1, name: ABZEICHEN[stufe].name, stueck: stueckeAb(ab, namen)[0] || "" };
}
/** Namen der Stücke, die es genau ab diesem Monat gibt */
export function stueckeAb(ab, namen = () => "") {
  const aus = [];
  for (const [platz, stuecke] of Object.entries(TEILE_TREUE)) for (const [nr, m] of Object.entries(stuecke)) if (m === ab) aus.push(namen(platz, Number(nr)));
  return aus.filter(Boolean);
}
/** Den eigenen Satz ohne Treue-Stücke, für die die Monate (noch) nicht reichen — was der Server ohnehin wegließe. */
export function nurTreue(teile, monate, admin = false) {
  if (admin) return teile;
  const aus = { ...teile };
  for (const platz of Object.keys(TEILE_TREUE)) if (treueAb(platz, aus[platz]) > monate) aus[platz] = 0;
  return aus;
}
