// garden/migrations/schauplaetze.js
// Die Vitrine ist seit 22.11.2026 durch Schauplätze ersetzt: bis zu ALTAR_MAX Altäre im Anbau
// des Hauses, auf denen je ein Erntestück liegt (core/werkzeug.js „anbau" und „altar").
//
// Wer die Vitrine gekauft hatte, verliert nichts: Er bekommt den Anbau und so viele Altäre,
// wie Stücke in seiner Vitrine lagen — mindestens zwei, höchstens ALTAR_MAX. Die Stücke
// bleiben in `vitrineItems` (derselbe Speicher, jetzt ein Stück je Altar). Die Vitrine fasste
// zwölf; was über ALTAR_MAX hinausgeht, kommt zurück in den Rucksack, auch wenn der voll ist.
//
// Werkzeugkasten, Vitrine und Ernte gehören dem Server. Der Browser erfährt es über
// `serverAenderungAb`: sein nächster Speicherversuch läuft in den 409 und lädt nach.

const { ALTAR_MAX } = require("../core/werkzeug");

const MARKE = "schauplaetzeUmzug";
const ALTAR_MIN_GESCHENKT = 2;

function runSchauplatzMigration(farmStates, { scheduleFarmsSave } = {}) {
    const entries = typeof farmStates.entries === "function"
        ? Array.from(farmStates.entries())
        : Object.entries(farmStates);

    let staende = 0;
    let altaere = 0;
    let zurueck = 0;
    let markiert = 0;

    for (const [, state] of entries) {
        if (!state || typeof state !== "object" || state[MARKE]) continue;
        const kasten = state.toolInventory && typeof state.toolInventory === "object" ? state.toolInventory : null;
        if (kasten && kasten.hasVitrine === true) {
            const stuecke = Array.isArray(state.vitrineItems) ? state.vitrineItems : [];
            const anzahl = Math.max(ALTAR_MIN_GESCHENKT, Math.min(ALTAR_MAX, stuecke.length));
            kasten.hasAnbau = true;
            kasten.altare = Math.max(Math.floor(Number(kasten.altare) || 0), anzahl);
            const ueber = stuecke.slice(ALTAR_MAX);
            if (ueber.length > 0) {
                state.vitrineItems = stuecke.slice(0, ALTAR_MAX);
                // `kategorie` ist eine Buchhaltungsangabe der Ablage (core/economy.js schiebeHeraus)
                const frei = ueber.map(({ kategorie: _weg, ...item }) => item);
                state.harvestedItems = [...frei, ...(Array.isArray(state.harvestedItems) ? state.harvestedItems : [])];
                zurueck += ueber.length;
            }
            state.stateVersion = (Number(state.stateVersion) || 0) + 1;
            state.serverAenderungAb = state.stateVersion;
            staende++;
            altaere += anzahl;
        }
        state[MARKE] = true;
        markiert++;
    }

    if (markiert > 0 && typeof scheduleFarmsSave === "function") scheduleFarmsSave(farmStates);
    return { staende, altaere, zurueck, markiert };
}

module.exports = { runSchauplatzMigration, MARKE, ALTAR_MIN_GESCHENKT };
