// garden/core/dorfWirkung.js
// Was der Dorf-Ausbau (world/dorf.js) für ALLE bewirkt — und der aktuelle Stand der
// vier Gebäude im Arbeitsspeicher.
//
// Liegt in core/ und hängt an nichts, weil economy.js, laden.js, nachfrage.js,
// angeln.js und wetterVerlauf.js davon lesen. world/dorf.js (Spenden, Speichern)
// braucht dagegen economy.js; läge der Stand dort, entstünde ein Kreis.
//
// ── ENTSCHEIDUNG DES BETREIBERS (04.12.2026) ─────────────────────────────────
// Je Stufe ein kleiner Vorteil für alle, dazu bei Stufe 5, 10, 15 und 20 eine
// Freischaltung. Die Stufen bleiben für immer. Die Zahlen sind von mir:
//
//   Mühle         je Stufe +1 % Verkaufserlös (Ernte am Markt)
//                 Freischaltung: +1 gefragte Sorte am Markt
//   Gewächshaus   je Stufe −1 % Wachstumszeit (Heranwachsen und Staudenfrüchte,
//                 unter den bestehenden Deckeln)
//                 Freischaltung: Saisonsorten einer weiteren Jahreszeit kommen
//                 doppelt so oft in den Laden (5: letzte, 10: nächste, 15: alle)
//   Markthalle    je Stufe +5 % Samen-Vorrat je Laden-Wechsel
//                 Freischaltung: 5 ein Rare-Platz mehr, 10 ein Epic-Platz mehr,
//                 15/20 kommt Legendary spätestens jede 3./2. Runde statt jede 4.
//   Leuchtturm    je Stufe nachts +5 % Glück beim Angeln (seltene Fische öfter)
//                 Freischaltung: Mondschein kommt öfter (7,5 % → +2,5 Punkte je
//                 Freischaltung, auf Kosten der Sonne)
//
// Die Kosten wachsen je Stufe um 30 % (world/dorf.js, seit 04.12.; vorher ×2). Keiner
// der Vorteile hat einen eigenen Deckel: Stufe 30 kostet allein 81 T Gold, Stufe 40
// über eine Billiarde. Sollte das Dorf je über Stufe 25 kommen, hier noch einmal
// hinsehen (Mühle wäre dann +25 % Verkaufserlös, Markthalle +125 % Vorrat).

//
// ── MITBAUER (Entscheidung des Betreibers 04.12.) ────────────────────────────
// Die drei PERSÖNLICHEN Vorteile — Mühle Verkaufserlös, Gewächshaus Wuchszeit,
// Leuchtturm Angelglück — gelten voll nur für Mitbauer des Gebäudes, alle anderen
// bekommen die Hälfte. Mitbauer ist, wer dem Gebäude insgesamt Gold und Früchte im
// Wert von MITBAUER_AB gegeben hat (state.dorfGegeben, geschrieben von world/dorf.js
// spenden, bleibt für immer, auch über „Neue Saat“). Jede Spende zählt, egal für welche
// Stufe: die Gebäude haben keine letzte Stufe, auch Neue können also jederzeit
// Mitbauer werden. Die Welt-Vorteile (Laden, Markt, Mondschein) gehen nicht je Spieler
// und gelten weiter für alle gleich. Zahlen von mir: 1 Mrd hat ein fleißiger Neuer
// laut Simulator nach rund einer Woche.

const GEBAEUDE_IDS = ["muehle", "gewaechshaus", "markthalle", "leuchtturm"];
const FREISCHALTEN_JE = 5;
const MITBAUER_AB = 1_000_000_000;
const ANTEIL_OHNE_MITBAU = 0.5;

const MUEHLE_VERKAUF_JE_STUFE = 0.01;
const GEWAECHSHAUS_WUCHS_JE_STUFE = 0.01;
const MARKTHALLE_VORRAT_JE_STUFE = 0.05;
const LEUCHTTURM_GLUECK_JE_STUFE = 0.05;
const LEUCHTTURM_MONDSCHEIN_JE = 0.025;

/** Wie viele Freischaltungen hat ein Gebäude mit dieser Stufe (höchstens `max`)? */
function freischaltungen(stufe, max = 4) {
    return Math.max(0, Math.min(max, Math.floor((Number(stufe) || 0) / FREISCHALTEN_JE)));
}

function leer() {
    return Object.fromEntries(GEBAEUDE_IDS.map((id) => [id, 0]));
}

let stufen = leer();

/** Stand setzen (world/dorf.js nach dem Laden und nach jeder fertigen Stufe). */
function setzeStufen(neu) {
    const sauber = leer();
    for (const id of GEBAEUDE_IDS) sauber[id] = Math.max(0, Math.floor(Number(neu?.[id]) || 0));
    stufen = sauber;
}

function stufenJetzt() {
    return { ...stufen };
}

/** Alle Vorteile zu einem Stand (Standard: der aktuelle). */
function wirkung(s = stufen) {
    const m = Number(s?.muehle) || 0;
    const g = Number(s?.gewaechshaus) || 0;
    const h = Number(s?.markthalle) || 0;
    const l = Number(s?.leuchtturm) || 0;
    const halle = freischaltungen(h);
    return {
        verkauf: 1 + MUEHLE_VERKAUF_JE_STUFE * m,
        nachfrageExtra: freischaltungen(m),
        wuchs: GEWAECHSHAUS_WUCHS_JE_STUFE * g,
        /** 0–3: wie viele andere Jahreszeiten im Laden wie Saisonsorten zählen */
        saisonImLaden: freischaltungen(g, 3),
        vorrat: 1 + MARKTHALLE_VORRAT_JE_STUFE * h,
        mindestens: { RARE: halle >= 1 ? 1 : 0, EPIC: halle >= 2 ? 1 : 0 },
        legendarySpaetestens: halle >= 4 ? 2 : halle >= 3 ? 3 : 4,
        fischGlueckNachts: LEUCHTTURM_GLUECK_JE_STUFE * l,
        mondschein: LEUCHTTURM_MONDSCHEIN_JE * freischaltungen(l),
    };
}

/** Wie viel Wert (Gold + Marktwert der Früchte) der Spieler diesem Gebäude gegeben hat. */
function gegeben(state, gebaeudeId) {
    const n = Number(state?.dorfGegeben?.[gebaeudeId]);
    return Number.isFinite(n) && n > 0 ? n : 0;
}

function istMitbauer(state, gebaeudeId) {
    return gegeben(state, gebaeudeId) >= MITBAUER_AB;
}

/** { muehle: true, … } — für die Laden-Abfrage, damit der Browser die Wuchszeit gleich rechnet. */
function mitbauerVon(state) {
    return Object.fromEntries(GEBAEUDE_IDS.map((id) => [id, istMitbauer(state, id)]));
}

/** Spende verbuchen (world/dorf.js spenden). */
function bucheGegeben(state, gebaeudeId, wert) {
    if (!state || !GEBAEUDE_IDS.includes(gebaeudeId)) return;
    const w = Math.max(0, Number(wert) || 0);
    if (!state.dorfGegeben || typeof state.dorfGegeben !== "object") state.dorfGegeben = {};
    state.dorfGegeben[gebaeudeId] = gegeben(state, gebaeudeId) + w;
}

/**
 * Die Vorteile für EINEN Spieler: wie wirkung(), aber Verkauf, Wuchs und Angelglück
 * voll nur als Mitbauer des Gebäudes, sonst ANTEIL_OHNE_MITBAU davon.
 */
function persoenlich(state, w = wirkung()) {
    const anteil = (id) => (istMitbauer(state, id) ? 1 : ANTEIL_OHNE_MITBAU);
    return {
        ...w,
        verkauf: 1 + (w.verkauf - 1) * anteil("muehle"),
        wuchs: w.wuchs * anteil("gewaechshaus"),
        fischGlueckNachts: w.fischGlueckNachts * anteil("leuchtturm"),
    };
}

/**
 * Glück beim Angeln in der Nacht als Gewichte je Seltenheit (wie TEICHLING_GLUECK in
 * core/angeln.js): seltene Fische öfter, Kram seltener, Common bleibt.
 */
function fischGlueck(anteil) {
    const a = Math.max(0, Number(anteil) || 0);
    if (a === 0) return null;
    return {
        COMMON: 1, UNCOMMON: 1 + a * 0.5, RARE: 1 + a, EPIC: 1 + a * 1.5,
        LEGENDARY: 1 + a * 2, MYTHIC: 1 + a * 2.5, kram: 1 / (1 + a),
    };
}

module.exports = {
    GEBAEUDE_IDS, FREISCHALTEN_JE,
    MUEHLE_VERKAUF_JE_STUFE, GEWAECHSHAUS_WUCHS_JE_STUFE, MARKTHALLE_VORRAT_JE_STUFE,
    LEUCHTTURM_GLUECK_JE_STUFE, LEUCHTTURM_MONDSCHEIN_JE, MITBAUER_AB, ANTEIL_OHNE_MITBAU,
    freischaltungen, setzeStufen, stufenJetzt, wirkung, fischGlueck,
    gegeben, istMitbauer, mitbauerVon, bucheGegeben, persoenlich,
};
