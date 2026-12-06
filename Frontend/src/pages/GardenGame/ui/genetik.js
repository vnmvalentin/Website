// ui/genetik.js
// Genetik je Sorte — SPIEGEL von Backend/garden/core/genetik.js.
//
// NICHT VON HAND ÄNDERN. Der Abschnitt zwischen den SPIEGEL-Marken wird erzeugt:
//
//     cd Backend && npm run spiegel -- garden
//
// Geändert wird in Backend/garden/core/genetik.js. Dort steht auch, woher das Erbgut
// kommt (aus den Meister-Ernten) und warum die Medaille die Stufen deckelt.
//
// Der Browser braucht dieselben Zahlen, weil er Erbgut, Preise und Wirkungen im
// Logbuch anzeigt, die kürzere Wachstumszeit beim Pflanzen vorhersagt und die
// Wetter-Effekte selbst würfelt (hooks/useWetterUndUhr.js).
import { meisterRund, meisterPunkteJeErnte, meisterNormExp } from "./meisterschaft";

// ─── SPIEGEL-ANFANG ─────────────────────────────────────────────────────────
/** Höchste Stufe einer Anlage. */
const GENETIK_MAX = 20;
/** Obergrenze je Medaille: Stufe der Medaille × 4. */
const GENETIK_JE_MEDAILLE = 4;
/** Preis der ersten Stufe in Erbgut; jede weitere kostet 35 % mehr. */
const GENETIK_PREIS_START = 100;
const GENETIK_PREIS_WACHSTUM = 1.35;

/**
 * Die vier Anlagen. `proStufe` je Stufe:
 *   wuchs   Abzug auf die Wachstumszeit (wie „Grüner Daumen“, gleicher Deckel von 80 %)
 *   groesse Abzug auf den Exponenten des Größenwurfs (wie die Silber-Medaille)
 *   ertrag  Chance auf ein zweites Stück (wie „Reiche Ernte“)
 *   wetter  Aufschlag auf die Chance, dass Wetter die Frucht zeichnet (wie „Wetterfühlig“)
 */
const GENETIK_ANLAGEN = [
    { id: "wuchs", name: "Wuchs", proStufe: 0.01 },
    { id: "groesse", name: "Größe", proStufe: 0.01 },
    { id: "ertrag", name: "Ertrag", proStufe: 0.01 },
    { id: "wetter", name: "Wetterliebe", proStufe: 0.05 },
];

/** Erbgut für die Stufe `stufe` (1–20), auf zwei Stellen gerundet. */
function genetikPreis(stufe) {
    if (!(stufe >= 1) || stufe > GENETIK_MAX) return Infinity;
    return meisterRund(GENETIK_PREIS_START * Math.pow(GENETIK_PREIS_WACHSTUM, stufe - 1));
}

/** Höchste erlaubte Stufe bei dieser Medaille (0 = noch keine). */
function genetikDeckel(medaille) {
    return Math.max(0, Math.min(GENETIK_MAX, Math.floor(Number(medaille) || 0) * GENETIK_JE_MEDAILLE));
}

/** Stufe einer Anlage aus dem gespeicherten Eintrag einer Sorte (0–20). */
function genetikStufe(eintrag, anlage) {
    return Math.max(0, Math.min(GENETIK_MAX, Math.floor(Number(eintrag?.[anlage]) || 0)));
}

/** Erbgut, das eine Sorte gerade zur Verfügung hat (ganze Zahl, nie unter 0). */
function genetikErbgut(profil, meisterErnten, eintrag) {
    const verdient = Math.max(0, Number(meisterErnten) || 0) * meisterPunkteJeErnte(profil);
    const ausgegeben = Math.max(0, Number(eintrag?.ausgegeben) || 0);
    return Math.max(0, Math.floor(verdient - ausgegeben + 1e-9));
}

/**
 * Ob und warum eine Anlage gerade (nicht) steigen kann.
 * `grund`: null = geht, "max" = ganz oben, "medaille" = Medaille deckelt, "erbgut" = zu wenig.
 */
function genetikNaechste(eintrag, anlage, medaille, erbgut) {
    const stufe = genetikStufe(eintrag, anlage);
    const deckel = genetikDeckel(medaille);
    const preis = genetikPreis(stufe + 1);
    let grund = null;
    if (stufe >= GENETIK_MAX) grund = "max";
    else if (stufe >= deckel) grund = "medaille";
    else if (erbgut < preis) grund = "erbgut";
    return { stufe, deckel, preis, grund };
}

/** Abzug auf die Wachstumszeit dieser Sorte (0–0,2). */
function genetikWuchs(eintrag) {
    return genetikStufe(eintrag, "wuchs") * GENETIK_ANLAGEN[0].proStufe;
}

/** Abzug auf den Exponenten des Größenwurfs (0–0,2). */
function genetikGroesse(eintrag) {
    return genetikStufe(eintrag, "groesse") * GENETIK_ANLAGEN[1].proStufe;
}

/** Zusätzliche Chance auf ein zweites Stück (0–0,2). */
function genetikErtrag(eintrag) {
    return genetikStufe(eintrag, "ertrag") * GENETIK_ANLAGEN[2].proStufe;
}

/** Faktor auf die Wetter-Chance (1–2). */
function genetikWetter(eintrag) {
    return 1 + genetikStufe(eintrag, "wetter") * GENETIK_ANLAGEN[3].proStufe;
}

/** Exponent des Größenwurfs für eine Sorte: Medaille, dann Anlage „Größe“, nie unter 1. */
function genetikNormExp(medaille, eintrag) {
    return Math.max(1, meisterNormExp(medaille) - genetikGroesse(eintrag));
}

/**
 * Wie viel öfter ein Riese fällt als ohne Anlage „Größe“ (0,17 = 17 % mehr), bei
 * gleicher Medaille. Ein Riese ist norm ≥ 48,5/49 (core/groesse.js RIESE_AB); bei
 * norm = U^e ist seine Chance 1 − (48,5/49)^(1/e).
 */
function genetikRiesenPlus(medaille, eintrag) {
    const chance = (e) => 1 - Math.pow(48.5 / 49, 1 / e);
    return chance(genetikNormExp(medaille, eintrag)) / chance(meisterNormExp(medaille)) - 1;
}
// ─── SPIEGEL-ENDE ───────────────────────────────────────────────────────────

export {
    GENETIK_MAX,
    GENETIK_JE_MEDAILLE,
    GENETIK_ANLAGEN,
    genetikPreis,
    genetikDeckel,
    genetikStufe,
    genetikErbgut,
    genetikNaechste,
    genetikWuchs,
    genetikGroesse,
    genetikErtrag,
    genetikWetter,
    genetikNormExp,
    genetikRiesenPlus,
};
