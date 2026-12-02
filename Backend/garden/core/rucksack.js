// garden/core/rucksack.js
// Wie voll der Rucksack ist — EINE Rechnung für Ernte, Samenkauf, Post, Ablagen und Angeln.
//
// Samen und Ernte teilten sich die Plätze schon immer. Seit 21.11.2026 zählen auch die
// Fische dazu (Wunsch des Betreibers: „Fische in den Rucksack lagern, damit man nicht
// hortet"): vorher lagen sie in einem eigenen Eimer mit 60 Plätzen neben dem Rucksack.
// Wer jetzt Fische sammelt, hat weniger Platz für die Ernte — ausstellen lassen sie sich
// im Aquarium (core/angeln.js), das keine Rucksackplätze kostet.
//
// Eigene Datei ohne weitere Abhängigkeiten, weil economy.js, angeln.js und world/mail.js
// sie brauchen und sich sonst gegenseitig laden müssten.

function rucksackPlaetze(state) {
    return Math.max(1, Number(state?.inventoryMaxSlots) || 50);
}

function rucksackBelegt(state) {
    const n = (liste) => (Array.isArray(liste) ? liste.length : 0);
    return n(state?.inventory) + n(state?.harvestedItems) + n(state?.fische);
}

/** Freie Plätze; kann negativ sein (z. B. Fische aus der Zeit des Eimers). */
function rucksackFrei(state) {
    return rucksackPlaetze(state) - rucksackBelegt(state);
}

module.exports = { rucksackPlaetze, rucksackBelegt, rucksackFrei };
