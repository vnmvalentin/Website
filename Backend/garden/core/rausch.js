// garden/core/rausch.js
// Ernte-Rausch (Fahrplan Phase 5 „Erntekette", Nutzerentscheidung 04.11.2026): wer
// dranbleibt und regelmäßig erntet, bekommt einen wachsenden Aufschlag auf den Erlös.
// Spiegel im Browser: Frontend ui/rausch.js (nur Anzeige).
//
// WARUM über Minuten statt „schnell hintereinander"
// Eine Kette aus Ernten kurz hintereinander wäre beim Shift-Ziehen über ein volles
// Feld sofort voll — ein fester Bonus für jeden, der so erntet, kein Lohn für aktives
// Spielen. Gezählt wird deshalb die AKTIVE ZEIT:
//
//   Liegen zwischen zwei Ernten höchstens SCHONZEIT_MS, wächst der Rausch um genau
//   diese Lücke. Nach VOLL_MS (10 Minuten) aktiver Zeit ist er voll: +15 %.
//   Ist die Lücke länger, sinkt er um die Zeit, die über die Schonzeit hinausging —
//   eine Minute Pause kostet eine Minute Rausch. Abwesenheit wird so nicht bestraft
//   (der Bonus ist nur obendrauf), aber auch nicht dauerhaft belohnt.
//
// Gewertet wird beim ERNTEN, das Stück trägt den Faktor dauerhaft (Feld `rausch`),
// genau wie Saison- und Vielfalt-Aufschlag — der Rucksack zeigt also schon beim
// Ernten den Wert, den die Kasse später zahlt.
//
// Der Stand liegt in state.ernteRausch und gehört allein dem Server: compactFarmState
// kennt das Feld nicht, der Speicher-PUT übernimmt es aus dem alten Stand.
//
// RAUSCHTRANK (21.11.2026, Wunsch des Betreibers: „dauert sehr lang und ist schwer zu
// halten, selbst wenn man aktiv ist"): ein Verbrauchsgut aus dem Werkzeugladen
// (core/werkzeug.js, Feld rauschTraenke). Solange er wirkt (state.ernteRausch.trankBis),
// zählt aktive Zeit TRANK_TEMPO-fach und der Rausch sinkt nicht. Voll ist er damit nach
// 3:20 statt 10 Minuten. Käfer und Unkraut wegklicken gibt zusätzlich einen festen Schub
// (schub(), aufgerufen aus core/stoerer.js).

const SCHONZEIT_MS = 60 * 1000;
const VOLL_MS = 10 * 60 * 1000;
const MAX_BONUS = 0.15;
const TRANK_TEMPO = 3;
const TRANK_DAUER_MS = 10 * 60 * 1000;
// Nachtrinken verlängert, aber nicht beliebig: mehr als so viel Wirkzeit lässt sich nicht ansparen.
const TRANK_MAX_VORRAT_MS = 30 * 60 * 1000;

function zahl(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }

/** Aktive Zeit, wie sie zum Zeitpunkt `now` stünde (ohne den Stand zu ändern). */
function aktivBis(roh, now) {
    const aktiv = Math.max(0, Math.min(VOLL_MS, zahl(roh?.aktivMs)));
    const zuletzt = zahl(roh?.zuletzt);
    if (!zuletzt) return 0;
    const trankBis = zahl(roh?.trankBis);
    const luecke = Math.max(0, now - zuletzt);
    if (luecke <= SCHONZEIT_MS) {
        // Der Teil der Lücke, in dem der Trank noch wirkte, zählt mehrfach. trinken()
        // setzt `zuletzt` auf den Zeitpunkt des Trinkens — vor dem Trank liegt also nie etwas.
        const mitTrank = Math.max(0, Math.min(luecke, trankBis - zuletzt));
        return Math.min(VOLL_MS, aktiv + luecke + mitTrank * (TRANK_TEMPO - 1));
    }
    // Abbau beginnt nach der Schonzeit — und frühestens, wenn der Trank ausgelaufen ist.
    return Math.max(0, aktiv - Math.max(0, now - Math.max(zuletzt + SCHONZEIT_MS, trankBis)));
}

/** Stand fortschreiben, ohne die Trank-Wirkung zu verlieren. */
function schreibe(state, aktivMs, now) {
    const trankBis = zahl(state.ernteRausch?.trankBis);
    state.ernteRausch = { aktivMs, zuletzt: now, ...(trankBis > now ? { trankBis } : {}) };
}

/** Faktor auf den Erlös zu einer aktiven Zeit. */
function faktorAus(aktivMs) {
    const f = 1 + MAX_BONUS * Math.min(1, Math.max(0, aktivMs) / VOLL_MS);
    return Math.round(f * 1000) / 1000;
}

/**
 * Bei einer Ernte aufrufen: schreibt den Stand fort und gibt den Faktor zurück.
 * Mehrfach mit demselben `now` aufgerufen (mehrere Zellen eines Zugs) ändert nichts.
 */
function ernten(state, now = Date.now()) {
    const aktivMs = aktivBis(state.ernteRausch, now);
    schreibe(state, aktivMs, now);
    return faktorAus(aktivMs);
}

/**
 * Fester Zuschlag an aktiver Zeit (Käfer/Unkraut weggeklickt, core/stoerer.js). Zählt
 * zugleich als Aktivität wie eine Ernte.
 */
function schub(state, ms, now = Date.now()) {
    const aktivMs = Math.min(VOLL_MS, aktivBis(state.ernteRausch, now) + Math.max(0, zahl(ms)));
    schreibe(state, aktivMs, now);
    return faktorAus(aktivMs);
}

/**
 * Einen Rauschtrank trinken: nimmt einen aus dem Werkzeugkasten und verlängert die
 * Wirkung um TRANK_DAUER_MS. Trinken zählt als Aktivität (`zuletzt` = jetzt) — so liegt
 * vor dem Trank nie eine offene Lücke, die rückwirkend mehrfach zählen würde.
 */
function trinken(state, now = Date.now()) {
    // lazy: werkzeug.js lädt skills.js, rausch.js soll ohne beides testbar bleiben
    const { werkzeugVon } = require("./werkzeug");
    const w = werkzeugVon(state);
    if (w.rauschTraenke < 1) return { ok: false, status: 400, error: "Du hast keinen Rauschtrank." };
    const laeuftBis = Math.max(now, zahl(state.ernteRausch?.trankBis));
    if (laeuftBis - now + TRANK_DAUER_MS > TRANK_MAX_VORRAT_MS) {
        return { ok: false, status: 400, error: "Der Trank wirkt noch lange genug." };
    }
    w.rauschTraenke -= 1;
    state.toolInventory = w;
    const aktivMs = aktivBis(state.ernteRausch, now);
    state.ernteRausch = { aktivMs, zuletzt: now, trankBis: laeuftBis + TRANK_DAUER_MS };
    return { ok: true, toolInventory: w, trankBis: state.ernteRausch.trankBis };
}

/** Für die Anzeige: Füllstand 0..1, Bonus in Prozent und wie lange er noch hält. */
function anzeige(state, now = Date.now()) {
    const roh = state?.ernteRausch;
    const aktivMs = aktivBis(roh, now);
    const zuletzt = zahl(roh?.zuletzt);
    const trankBis = zahl(roh?.trankBis) > now ? zahl(roh.trankBis) : 0;
    return {
        fuellung: Math.round((aktivMs / VOLL_MS) * 1000) / 1000,
        prozent: Math.round((faktorAus(aktivMs) - 1) * 100),
        // Ab wann der Rausch sinkt, wenn bis dahin nichts geerntet wird. Solange der
        // Trank wirkt, sinkt nichts — der Browser (ui/rausch.js) rechnet nur mit dieser Zahl.
        haeltBis: zuletzt ? Math.max(zuletzt + SCHONZEIT_MS, trankBis) : 0,
        aktivMs,
        // Rauschtrank: bis wann er wirkt (0 = wirkt nicht) und wie stark.
        trankBis,
        tempo: trankBis ? TRANK_TEMPO : 1,
    };
}

/** Gespeicherten Faktor eines Erntestücks lesen — gedeckelt, fehlt er: 1. */
function vonStueck(item) {
    const f = Number(item?.rausch);
    return Number.isFinite(f) && f > 0 ? Math.max(1, Math.min(1 + MAX_BONUS, f)) : 1;
}

module.exports = {
    ernten, schub, trinken, anzeige, vonStueck, faktorAus,
    SCHONZEIT_MS, VOLL_MS, MAX_BONUS, TRANK_TEMPO, TRANK_DAUER_MS, TRANK_MAX_VORRAT_MS,
};
