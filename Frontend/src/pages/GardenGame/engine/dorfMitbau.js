// engine/dorfMitbau.js
// Dorf-Ausbau, persönliche Wirkung im Browser — Spiegel von persoenlich() in
// Backend garden/core/dorfWirkung.js (Entscheidung des Betreibers 04.12.2026):
// Mühle (Verkauf), Gewächshaus (Wuchs) und Leuchtturm (Angelglück) wirken voll nur für
// Mitbauer des Gebäudes, sonst mit `anteilOhne` (kommt vom Server, dorfStand.mitbau).
// Der Browser braucht davon nur den Wuchs (hooks/useErnte.js); Verkauf und Angeln
// rechnet allein der Server.

/**
 * @param {object|null} wirkung   dorfStand.wirkung (für alle gleich)
 * @param {object|null} mitbauer  { muehle: bool, … } aus der Laden-Abfrage / Spende
 * @param {object|null} mitbau    dorfStand.mitbau { ab, anteilOhne }
 */
export function persoenlicheDorfWirkung(wirkung, mitbauer, mitbau) {
    if (!wirkung || typeof wirkung !== "object") return null;
    const ohne = Number(mitbau?.anteilOhne);
    const anteilOhne = Number.isFinite(ohne) && ohne >= 0 && ohne <= 1 ? ohne : 0.5;
    const anteil = (id) => (mitbauer?.[id] === true ? 1 : anteilOhne);
    const verkauf = Number(wirkung.verkauf);
    return {
        ...wirkung,
        verkauf: 1 + ((Number.isFinite(verkauf) ? verkauf : 1) - 1) * anteil("muehle"),
        wuchs: Math.max(0, Number(wirkung.wuchs) || 0) * anteil("gewaechshaus"),
        fischGlueckNachts: Math.max(0, Number(wirkung.fischGlueckNachts) || 0) * anteil("leuchtturm"),
    };
}
