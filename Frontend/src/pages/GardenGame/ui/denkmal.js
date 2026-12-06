// ui/denkmal.js
// Hof-Denkmal — SPIEGEL von Backend/garden/core/denkmal.js.
//
// NICHT VON HAND ÄNDERN. Der Abschnitt zwischen den SPIEGEL-Marken wird erzeugt:
//
//     cd Backend && npm run spiegel -- garden
//
// Geändert wird in Backend/garden/core/denkmal.js. Dort steht auch, warum es das
// Denkmal gibt und wie die Preise steigen.
//
// Der Browser braucht dieselben Zahlen für das Denkmal-Fenster (Preis der nächsten
// Stufe, Material) und zum Zeichnen (Material und Größe der Statue).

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

/**
 * Frucht, die vor der ersten Wahl auf dem Denkmal steht: die meistgeerntete Sorte
 * (wie lieblingsFrucht im Backend, ebenfalls nach `anzahl` im Logbuch).
 */
function denkmalVorschlag(logbuch) {
    let beste = null;
    let besteZahl = -1;
    for (const [id, eintrag] of Object.entries(logbuch || {})) {
        const n = Math.max(0, Number(eintrag?.anzahl) || 0);
        if (n > besteZahl) { beste = id; besteZahl = n; }
    }
    return beste;
}

export {
    DENKMAL_PREIS_START,
    DENKMAL_PREIS_WACHSTUM,
    DENKMAL_JE_MATERIAL,
    DENKMAL_MATERIALIEN,
    denkmalPreis,
    denkmalMaterialIndex,
    denkmalWuchs,
    denkmalNaechstesMaterialAb,
    denkmalVorschlag,
};
