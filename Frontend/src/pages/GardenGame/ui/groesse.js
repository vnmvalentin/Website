// ui/groesse.js — angezeigte Fruchtgröße 1,0–100,0. Gewürfelt wird nur auf dem
// Server (Backend/garden/core/groesse.js); hier steht nur das Lesen und Formatieren.
// Alte Stücke tragen nur `size` 1–50 und werden genauso umgerechnet wie dort.

const SKALA_MAX = 99.9;
// Logbuch-Stufen: genau dort springt die ganze Größe 1–50 um (siehe Server).
export const WINZLING_UNTER = 7;
export const RIESE_AB = 85;

export function groesseVon(item) {
    const g = Number(item?.groesse);
    if (Number.isFinite(g) && g > 0) return Math.min(100, g);
    const s = Math.max(1, Math.min(50, Number(item?.size) || 1));
    return Math.round((1 + (SKALA_MAX - 1) * ((s - 1) / 49)) * 10) / 10;
}

// Kurve seit 04.12.2026 — dieselbe Rechnung wie groesseAusNorm im Server
// (Backend/garden/core/groesse.js, dort die Begründung): die Mitte wie früher,
// die Spitze ab 90 sehr selten.
const NORM_EXP = 1 / 1.35;
const xVonNorm = (n) => -Math.log(1 - Math.pow(Math.max(0, Math.min(1, Number(n) || 0)), NORM_EXP));
const lVon = (g) => Math.log((SKALA_MAX - 1) / (SKALA_MAX - g));
const X_WINZLING = xVonNorm(0.5 / 49);
const X_RIESE = xVonNorm(48.5 / 49);
const KURVE_B = Math.log(lVon(RIESE_AB) / lVon(WINZLING_UNTER)) / Math.log(X_RIESE / X_WINZLING);
const KURVE_A = lVon(RIESE_AB) / Math.pow(X_RIESE, KURVE_B);

/** Vorschau für eine wachsende Pflanze (die glatte 100 entscheidet erst die Ernte). */
export function groesseAusNorm(norm) {
    const x = xVonNorm(norm);
    const roh = x > 0 ? SKALA_MAX - (SKALA_MAX - 1) * Math.exp(-KURVE_A * Math.pow(x, KURVE_B)) : 1;
    return Math.max(1, Math.min(SKALA_MAX, Math.floor(roh * 10 + 1e-9) / 10));
}

/** „85,8" — immer mit einer Nachkommastelle, damit 100,0 als Höchstwert erkennbar ist. */
export function formatGroesse(g) {
    return Number(g || 0).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** Kurzform für Stücke: „Größe 85,8". */
export function groesseText(item) {
    return `Größe ${formatGroesse(groesseVon(item))}`;
}
