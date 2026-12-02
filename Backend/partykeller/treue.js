// treue.js — VIP-Stufen nach Monaten (Runde 60, 01.12.2026 — Nutzer: „Steigerungswerte bei VIP im Keller: krasseres
// Abzeichen oder Cosmetics für die Anzahl der Monate, wie bei Twitch“). Rein, ohne Zustand.
//
// Wer den VIP-Pass länger hat, steigt auf: Das Abzeichen am Namensschild wechselt mit der Stufe, und zu manchen Stufen
// gehört ein Stück, das es nur über die Monate gibt (nicht für Kronkorken, nicht für Geld). Die Monate zählt
// billing/vipTreue.js; hinaus an die anderen geht nur die Stufe.
// Frontend: pages/Partykeller/treue.js — STUFEN und TEILE_TREUE gleich halten (der Test vergleicht).

/** Ab so vielen Monaten beginnt Stufe 1, 2, 3 … (wie die Sub-Abzeichen bei Twitch) */
const STUFEN = [1, 2, 3, 6, 9, 12, 18, 24];

/** Stufe (0 = kein Pass, sonst 1 … STUFEN.length) zu einer Zahl von Monaten */
function stufeVon(monate) {
  const m = Math.floor(Number(monate) || 0);
  let stufe = 0;
  for (const ab of STUFEN) if (m >= ab) stufe += 1;
  return stufe;
}

/** Treue-Stücke: Platz → Nummer → ab so vielen Monaten (hinten an den Listen in keller.js TEILE) */
const TEILE_TREUE = {
  hals: { 7: 2 }, // VIP-Orden am Band
  kopf: { 17: 3, 18: 12 }, // goldener Lorbeerkranz, Diamantkrone
  ruecken: { 5: 6 }, // Königsumhang
  fluegel: { 5: 24 }, // goldene Flügel
};

/** Ab wie vielen Monaten gibt es dieses Stück (0 = kein Treue-Stück)? */
const treueAb = (platz, nr) => TEILE_TREUE[platz]?.[nr] || 0;

module.exports = { STUFEN, stufeVon, TEILE_TREUE, treueAb };
