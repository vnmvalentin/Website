// core/groesse.js — die sichtbare Fruchtgröße 1,0 bis 100,0 (eine Nachkommastelle).
//
// Zwei Felder am Erntestück, bewusst getrennt:
//   size     ganze Zahl 1–50 wie bisher. Daran hängen Verkaufswert (verkaufswert),
//            Logbuch-Ausprägungen und die Zeichengröße in der Hand.
//            Unverändert, damit keine Balance und kein alter Spielstand kippt.
//   groesse  die angezeigte Größe 1,0–100,0. Daran hängen der Wochenwettbewerb,
//            die Saisonziele und die Händler-Aufträge „ab Größe …“.
//
// Beide kommen aus demselben `norm`, die Reihenfolge ist also immer gleich: ein
// größeres `groesse` ist nie weniger wert.
//
// KURVE (seit 04.12.2026, Skala 2). Vorher hing `groesse` linear an `norm`: jede
// ~900. Ernte zeigte 99,8 oder mehr. Wer in einer Woche ein paar tausend Mal die
// Sorte des Wochenwettbewerbs erntete, landete fast sicher bei 99,8/99,9, und den
// Platz entschied nur noch, wer zuerst geerntet hatte (vom Nutzer gemeldet).
// Jetzt:
//   q = Anteil aller Ernten, die mindestens so groß sind (q = 1 − norm^(1/1,35),
//       weil norm = U^1,35), X = −ln q
//   groesse = 99,9 − 98,9 · exp(−A · X^B)
// Die Mitte bleibt, wo sie war (Median ~39,6, vorher 39,8). Die Spitze wird
// dünn: ab 90 etwa 1 von 660 Ernten, ab 95 1 von 14.000, ab 99 1 von 94 Mio.
// Das typische Wochenmaximum wächst nur noch langsam mit der Zahl der Ernten
// (1.000 → ~92, 10.000 → ~95, 100.000 → ~97), also liegen die Besten nicht mehr
// alle auf derselben Zahl.
//
// A und B sind nicht frei gewählt, sondern durch zwei Ankerpunkte festgelegt, an
// denen die alte ganze Größe `size` umspringt — so passen die Logbuch-Stufen
// genau zur angezeigten Zahl:
//   size 1  (norm < 0,5/49)   ⇔ groesse unter WINZLING_UNTER  („Winzling“)
//   size 50 (norm ≥ 48,5/49)  ⇔ groesse ab RIESE_AB            („Riese“)
// Damit das an der Grenze exakt stimmt, wird ABGESCHNITTEN statt gerundet
// (84,96 zeigt 84,9, nicht 85,0).
//
// Spiegel im Browser: Frontend/src/pages/GardenGame/ui/groesse.js (groesseAusNorm,
// Vorschau an der wachsenden Pflanze). Änderungen an der Kurve dort mitziehen.

const SKALA_MAX = 99.9;
// Kennzeichen der Kurve. Der Wochenwettbewerb wertet Rekorde der alten Kurve nicht
// mehr, sobald es in derselben Woche Rekorde der neuen gibt (world/wettbewerb.js).
const SKALA = 2;
const WINZLING_UNTER = 7;
const RIESE_AB = 85;
const PERFEKT_AB = 99;          // eine glatte 100,0 nur, wo die Kurve schon ≥ 99 läge …
const PERFEKT_CHANCE = 0.1;     // … und dann nur jedes zehnte Mal (~1 von 1 Mrd. Ernten)

const NORM_EXP = 1 / 1.35;
const clamp01 = (x) => Math.max(0, Math.min(1, Number(x) || 0));
const abschneiden1 = (x) => Math.floor(x * 10 + 1e-9) / 10;
const xVonNorm = (n) => -Math.log(1 - Math.pow(clamp01(n), NORM_EXP));
const lVon = (g) => Math.log((SKALA_MAX - 1) / (SKALA_MAX - g));

const X_WINZLING = xVonNorm(0.5 / 49);
const X_RIESE = xVonNorm(48.5 / 49);
const KURVE_B = Math.log(lVon(RIESE_AB) / lVon(WINZLING_UNTER)) / Math.log(X_RIESE / X_WINZLING);
const KURVE_A = lVon(RIESE_AB) / Math.pow(X_RIESE, KURVE_B);

/** Ungerundete Größe aus norm (1 bis knapp 99,9). */
function rohGroesse(norm) {
    const x = xVonNorm(norm);
    if (!(x > 0)) return 1;
    return SKALA_MAX - (SKALA_MAX - 1) * Math.exp(-KURVE_A * Math.pow(x, KURVE_B));
}

/** Größe 1,0–99,9 aus norm, ohne Extra-Glück (auch für die Vorschau an der Pflanze). */
function groesseAusNorm(norm) {
    return Math.max(1, Math.min(SKALA_MAX, abschneiden1(rohGroesse(norm))));
}

/** Größe 1,0–99,9 aus norm, mit winziger Extra-Chance auf genau 100,0. */
function wuerfleGroesse(norm, zufall = Math.random) {
    const g = groesseAusNorm(norm);
    if (g >= PERFEKT_AB && zufall() < PERFEKT_CHANCE) return 100;
    return g;
}

/**
 * Angezeigte Größe eines Stücks. Stücke tragen ihre Zahl fest (auch die aus der
 * alten Kurve). Ganz alte Stücke (nur `size` 1–50) werden wie damals linear umgerechnet.
 */
function groesseVon(item) {
    const g = Number(item?.groesse);
    if (Number.isFinite(g) && g > 0) return Math.min(100, g);
    const s = Math.max(1, Math.min(50, Number(item?.size) || 1));
    return Math.round((1 + (SKALA_MAX - 1) * ((s - 1) / 49)) * 10) / 10;
}

module.exports = {
    wuerfleGroesse, groesseAusNorm, groesseVon,
    SKALA, SKALA_MAX, WINZLING_UNTER, RIESE_AB, PERFEKT_AB, PERFEKT_CHANCE,
};
