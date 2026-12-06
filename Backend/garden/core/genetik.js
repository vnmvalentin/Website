// garden/core/genetik.js
// Genetik je Sorte (Fahrplan „Langzeit“, 4.12.2026): jede Sorte hat auf dem Hof eine
// Linie mit vier Anlagen. Sie gilt für JEDE Pflanze dieser Sorte, auch für Samen aus
// dem Laden.
//
// WIE MAN SIE VERBESSERT
// Jede Frucht bringt beim normalen Einsammeln Erbgut ihrer Sorte mit. Es gibt keinen
// eigenen Knopf und keine Samen obendrauf (Betreiber 4.12.: „man soll nicht extra
// Frucht und Samen bekommen, da man ja sonst unendlich hat“). Mit dem Erbgut hebt der
// Spieler im Logbuch auf der Seite der Sorte eine Anlage um eine Stufe, welche, wählt
// er selbst.
//
// WOHER DAS ERBGUT KOMMT
// Genau so viel, wie die Ernte zur Meisterschaft beiträgt (core/meisterschaft.js
// meisterPunkteJeErnte: Wurzel der Reifezeit mal Seltenheit). Gespeichert wird nur,
// was ausgegeben ist; vorhanden = Meister-Ernten × Punkte je Ernte − ausgegeben.
// So zählt es wie die Meisterschaft erst ab ihrem Start, kann nicht auseinanderlaufen
// und braucht beim Ernten keinen eigenen Schreibschritt.
//
// WIE WEIT ES GEHT
// Jede Anlage hat 20 Stufen. Die Medaille der Sorte setzt die Obergrenze: Bronze 4,
// Silber 8, Gold 12, Platin 16, Diamant 20. Die Preise steigen je Stufe um 35 %; alle
// vier Anlagen ganz oben kosten zusammen etwa so viel Erbgut, wie bis Diamant
// zusammenkommt. Man muss also wählen, was zuerst kommt.
//
// Der Abschnitt zwischen den SPIEGEL-Marken wird nach
// Frontend/src/pages/GardenGame/ui/genetik.js gespiegelt
// (npm run spiegel -- garden). Darin also kein require und kein export; die
// Meisterschaft (meisterStand, meisterPunkteJeErnte, meisterRund, meisterNormExp)
// steht auf beiden Seiten daneben.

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

const { SEED_CATALOGUE } = require("./catalogue");
const { meisterRund, meisterPunkteJeErnte, meisterNormExp, meisterZaehler, standVon } = require("./meisterschaft");

const KATALOG = new Map(SEED_CATALOGUE.map((s) => [s.id, s]));
const ANLAGE_IDS = new Set(GENETIK_ANLAGEN.map((a) => a.id));

/** Gespeicherter Eintrag einer Sorte (oder null). */
function eintragVon(state, seedId) {
    const e = state?.genetik?.[seedId];
    return e && typeof e === "object" ? e : null;
}

/** Erbgut einer Sorte in diesem Spielstand. */
function erbgutVon(state, seedId) {
    return genetikErbgut(KATALOG.get(seedId), meisterZaehler(state?.logbuch?.[seedId]), eintragVon(state, seedId));
}

function wuchs(state, seedId) {
    return genetikWuchs(eintragVon(state, seedId));
}

function ertrag(state, seedId) {
    return genetikErtrag(eintragVon(state, seedId));
}

/** Exponent des Größenwurfs für eine neu gesetzte oder nachwachsende Pflanze. */
function normExp(state, seedId) {
    return genetikNormExp(standVon(state, seedId).stufe, eintragVon(state, seedId));
}

/**
 * Was eine Pflanze beim Setzen mitnimmt: Bei Einmalernten stehen Wuchs und Größe ab
 * dann fest (Wachstumszeit und Größe sind gewürfelt), Ertrag und Wetterliebe wirken
 * immer mit dem aktuellen Stand der Sorte. Die Pflanze trägt die beiden Stufen als
 * `anlagen`, damit die Infokarte (ui/PlantHoverCard.jsx) zeigen kann, womit sie wirklich
 * wächst. Stauden nehmen bei jeder neuen Frucht den Stand von jetzt
 * (core/economy.js fruchtZyklusFuer); für sie liest die Karte das Feld nicht.
 * null = beide 0, dann bleibt das Feld weg.
 */
function beimPflanzen(state, seedId) {
    const e = eintragVon(state, seedId);
    const wuchsStufe = genetikStufe(e, "wuchs");
    const groesseStufe = genetikStufe(e, "groesse");
    return wuchsStufe || groesseStufe ? { wuchs: wuchsStufe, groesse: groesseStufe } : null;
}

/**
 * Eine Anlage einer Sorte um eine Stufe heben. Prüft alles selbst (Sorte, Anlage,
 * Deckel der Medaille, Erbgut) und bucht das Erbgut ab.
 */
function verbessern(state, seedId, anlage) {
    const profil = KATALOG.get(String(seedId || ""));
    if (!profil) return { ok: false, status: 400, error: "Diese Sorte gibt es nicht." };
    if (!ANLAGE_IDS.has(anlage)) return { ok: false, status: 400, error: "Diese Anlage gibt es nicht." };
    const eintrag = eintragVon(state, profil.id) || {};
    const medaille = standVon(state, profil.id).stufe;
    const erbgut = erbgutVon(state, profil.id);
    const n = genetikNaechste(eintrag, anlage, medaille, erbgut);
    if (n.grund === "max") return { ok: false, status: 400, error: "Diese Anlage ist schon ganz oben." };
    if (n.grund === "medaille") {
        return { ok: false, status: 400, error: medaille === 0 ? "Erst ab der Bronze-Medaille dieser Sorte." : "Für mehr braucht die Sorte erst die nächste Medaille." };
    }
    if (n.grund === "erbgut") return { ok: false, status: 400, error: "Dafür reicht das Erbgut noch nicht." };

    if (!state.genetik || typeof state.genetik !== "object") state.genetik = {};
    state.genetik[profil.id] = {
        ...eintrag,
        [anlage]: n.stufe + 1,
        ausgegeben: Math.max(0, Number(eintrag.ausgegeben) || 0) + n.preis,
    };
    return { ok: true, seedId: profil.id, anlage, stufe: n.stufe + 1, preis: n.preis };
}

module.exports = {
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
    eintragVon,
    erbgutVon,
    wuchs,
    ertrag,
    normExp,
    beimPflanzen,
    verbessern,
};
