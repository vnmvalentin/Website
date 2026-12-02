// rausch.js — betrunken an der Bar: jede Stufe klingt mit der Zeit ab. Der Server (Backend/partykeller/keller.js) merkt
// sich nur „Stufe seit wann“; nachgerechnet wird hier wie dort mit derselben Formel (Werte gleich halten).
export const RAUSCH_MAX = 6;
export const RAUSCH_MS = 45 * 1000; // so lange dauert es, bis eine Stufe abgeklungen ist

/** Rausch zur Serverzeit t (Kommazahl, 0 = nüchtern). r: { stufe, seit } oder null. */
export const rauschJetzt = (r, t) => (r ? Math.max(0, r.stufe - Math.max(0, t - r.seit) / RAUSCH_MS) : 0);

const NAMEN = ["nüchtern", "angeheitert", "beschwipst", "betrunken", "ziemlich blau", "voll", "sternhagelvoll"];
/** Wort für eine Stufe (aufgerundet: schon ein halbes Getränk zählt als „angeheitert“). */
export const rauschName = (stufe) => NAMEN[Math.max(0, Math.min(NAMEN.length - 1, Math.ceil(stufe - 0.05)))];
