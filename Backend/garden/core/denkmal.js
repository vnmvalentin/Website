// garden/core/denkmal.js
// Hof-Denkmal (Fahrplan „Langzeit“, Betreiber 4.12.2026: „ja die ideen sind alle gut
// (hof denkmal …)“): eine Statue der Lieblingsfrucht auf einem Sockel, die man mit Gold
// immer weiter ausbaut. Sie bringt nichts außer Ansehen. Wer sehr viel Gold hat, soll
// dafür noch lange etwas zu tun haben.
//
// PREIS
// Stufe 1 kostet 100 Mio Gold, jede weitere das 1,6-Fache (gerundet auf drei Stellen).
// Stufe 10 liegt bei rund 6,9 Mrd, Stufe 20 bei 756 Mrd, Stufe 30 bei 83 Bio. Ein Ende
// gibt es nicht (ab Stufe 40, rund 9 Billiarden, rechnet Gold nicht mehr aufs Stück
// genau; so weit kommt niemand).
//
// MATERIAL
// Alle fünf Stufen wechselt das Material: Holz, Stein, Bronze, Gold, Kristall, ab
// Stufe 26 Sternenstaub. Innerhalb eines Materials wächst die Statue mit jeder Stufe.
//
// WAS DER SPIELER SELBST BESTIMMT
// Welche Frucht oben steht (jede Sorte, die er schon geerntet hat, jederzeit kostenlos
// umzustellen) und wo das Denkmal steht (gebaeudeVersatz.denkmal, wie der Schuppen,
// Browser: engine/gameConstants.jsx berechneGebaeudePositionen).
//
// Besucher sehen es (world/lobby.js Momentaufnahme), die Rangliste „Denkmal“ zeigt die
// größten (world/ranglisten.js). Neue Saat setzt es nicht zurück (core/prestige.js
// fasst das Feld nicht an).
//
// Der Abschnitt zwischen den SPIEGEL-Marken wird nach
// Frontend/src/pages/GardenGame/ui/denkmal.js gespiegelt (npm run spiegel -- garden).

// ─── SPIEGEL-ANFANG ─────────────────────────────────────────────────────────
/** Preis der ersten Stufe in Gold; jede weitere kostet das 1,6-Fache. */
const DENKMAL_PREIS_START = 100_000_000;
const DENKMAL_PREIS_WACHSTUM = 1.6;
/** So viele Stufen hat jedes Material. */
const DENKMAL_JE_MATERIAL = 5;

/** Materialien in der Reihenfolge, in der sie kommen. Das letzte bleibt für immer. */
const DENKMAL_MATERIALIEN = [
    { id: "holz", name: "Holz" },
    { id: "stein", name: "Stein" },
    { id: "bronze", name: "Bronze" },
    { id: "gold", name: "Gold" },
    { id: "kristall", name: "Kristall" },
    { id: "sternenstaub", name: "Sternenstaub" },
];

/** Gold für die Stufe `stufe` (ab 1), auf drei Stellen gerundet. */
function denkmalPreis(stufe) {
    const n = Math.floor(Number(stufe));
    if (!(n >= 1)) return Infinity;
    const roh = DENKMAL_PREIS_START * Math.pow(DENKMAL_PREIS_WACHSTUM, n - 1);
    if (!Number.isFinite(roh)) return Infinity;
    const schritt = Math.pow(10, Math.max(0, Math.floor(Math.log10(roh)) - 2));
    return Math.round(roh / schritt) * schritt;
}

/** Material einer Stufe (Index in DENKMAL_MATERIALIEN), -1 = noch nicht gebaut. */
function denkmalMaterialIndex(stufe) {
    const n = Math.floor(Number(stufe) || 0);
    if (n < 1) return -1;
    return Math.min(DENKMAL_MATERIALIEN.length - 1, Math.floor((n - 1) / DENKMAL_JE_MATERIAL));
}

/**
 * Wie weit die Statue innerhalb ihres Materials gewachsen ist: 1–5. Beim letzten
 * Material zählt es nach Stufe 30 nicht weiter, die Statue ist dann ausgewachsen.
 */
function denkmalWuchs(stufe) {
    const n = Math.floor(Number(stufe) || 0);
    if (n < 1) return 0;
    const letztesAb = (DENKMAL_MATERIALIEN.length - 1) * DENKMAL_JE_MATERIAL + 1;
    if (n >= letztesAb + DENKMAL_JE_MATERIAL - 1) return DENKMAL_JE_MATERIAL;
    return ((n - 1) % DENKMAL_JE_MATERIAL) + 1;
}

/** Ab welcher Stufe das nächste Material kommt (null = es kommt keins mehr). */
function denkmalNaechstesMaterialAb(stufe) {
    const i = denkmalMaterialIndex(stufe);
    if (i >= DENKMAL_MATERIALIEN.length - 1) return null;
    return (i + 1) * DENKMAL_JE_MATERIAL + 1;
}
// ─── SPIEGEL-ENDE ───────────────────────────────────────────────────────────

const { SEED_CATALOGUE } = require("./catalogue");

const KATALOG = new Map(SEED_CATALOGUE.map((s) => [s.id, s]));

/** Stufe des Denkmals (0 = noch nicht gebaut). */
function stufeVon(state) {
    return Math.max(0, Math.floor(Number(state?.denkmal?.stufe) || 0));
}

/** Sorten, die auf das Denkmal dürfen: alles, was schon einmal geerntet wurde. */
function erlaubteFruechte(state) {
    const logbuch = state?.logbuch && typeof state.logbuch === "object" ? state.logbuch : {};
    return Object.keys(logbuch).filter((id) => KATALOG.has(id));
}

/** Vorschlag, solange der Spieler nichts gewählt hat: die meistgeerntete Sorte. */
function lieblingsFrucht(state) {
    let beste = null;
    let besteZahl = -1;
    for (const id of erlaubteFruechte(state)) {
        // `anzahl` zählt jede Ernte seit Beginn (core/economy.js logbuchAktualisieren),
        // der Meister-Zähler erst seit der Meisterschaft.
        const n = Math.max(0, Number(state.logbuch[id]?.anzahl) || 0);
        if (n > besteZahl) { beste = id; besteZahl = n; }
    }
    return beste;
}

/** Das Denkmal eine Stufe höher bauen. Bucht das Gold selbst ab. */
function bauen(state, now = Date.now()) {
    const stufe = stufeVon(state);
    const preis = denkmalPreis(stufe + 1);
    if (!Number.isFinite(preis)) return { ok: false, status: 400, error: "Höher geht es nicht." };
    const frucht = state.denkmal?.frucht && KATALOG.has(state.denkmal.frucht) ? state.denkmal.frucht : lieblingsFrucht(state);
    if (!frucht) return { ok: false, status: 400, error: "Ernte erst eine Frucht, damit sie auf dein Denkmal kommt." };
    const kontostand = Number(state.gold) || 0;
    if (kontostand < preis) return { ok: false, status: 400, error: "Dafür reicht dein Gold noch nicht." };

    state.gold = kontostand - preis;
    state.denkmal = {
        ...(state.denkmal && typeof state.denkmal === "object" ? state.denkmal : {}),
        stufe: stufe + 1,
        frucht,
        ausgegeben: Math.max(0, Number(state.denkmal?.ausgegeben) || 0) + preis,
        // Bei Gleichstand in der Rangliste steht vorn, wer die Stufe zuerst hatte.
        erreichtAm: now,
    };
    const materialNeu = denkmalMaterialIndex(stufe + 1) !== denkmalMaterialIndex(stufe);
    return { ok: true, denkmal: ansicht(state), preis, materialNeu };
}

/** Frucht auf dem Denkmal wechseln: jede schon geerntete Sorte, kostenlos. */
function fruchtWaehlen(state, seedId) {
    const id = String(seedId || "");
    if (!KATALOG.has(id)) return { ok: false, status: 400, error: "Diese Sorte gibt es nicht." };
    if (!erlaubteFruechte(state).includes(id)) return { ok: false, status: 400, error: "Diese Sorte hast du noch nie geerntet." };
    state.denkmal = { ...(state.denkmal && typeof state.denkmal === "object" ? state.denkmal : {}), frucht: id };
    return { ok: true, denkmal: ansicht(state) };
}

/**
 * Was Besitzer und Besucher vom Denkmal wissen müssen. Vor dem ersten Bau steht nur die
 * vorgeschlagene Frucht drin (stufe 0), damit das Fenster sie zeigen kann.
 */
function ansicht(state) {
    const stufe = stufeVon(state);
    const gewaehlt = state?.denkmal?.frucht && KATALOG.has(state.denkmal.frucht) ? state.denkmal.frucht : null;
    return {
        stufe,
        frucht: gewaehlt || lieblingsFrucht(state),
        ausgegeben: Math.max(0, Number(state?.denkmal?.ausgegeben) || 0),
    };
}

/** Für die Momentaufnahme der Nachbarn: nur, wenn schon gebaut. */
function fuerBesucher(state) {
    const stufe = stufeVon(state);
    if (stufe < 1) return null;
    const a = ansicht(state);
    return { stufe, frucht: a.frucht };
}

module.exports = {
    DENKMAL_PREIS_START,
    DENKMAL_PREIS_WACHSTUM,
    DENKMAL_JE_MATERIAL,
    DENKMAL_MATERIALIEN,
    denkmalPreis,
    denkmalMaterialIndex,
    denkmalWuchs,
    denkmalNaechstesMaterialAb,
    stufeVon,
    erlaubteFruechte,
    lieblingsFrucht,
    bauen,
    fruchtWaehlen,
    ansicht,
    fuerBesucher,
};
