// ui/KniffelZettel.jsx — der Punktezettel beim Kniffel: je Spieler eine Spalte, 13 Felder, Summen und Bonus.
//
// Wer dran ist und gewürfelt hat, sieht in seinen freien Feldern (blass), was die liegenden Würfel dort brächten, und
// trägt mit einem Klick ein. Regeln und Punkte rechnet der Server (Backend/spieleabend/spiele/kniffel.js).

const KNIFFEL_FELDER = [
  "Einser", "Zweier", "Dreier", "Vierer", "Fünfer", "Sechser",
  "Dreierpasch", "Viererpasch", "Full House", "Kleine Straße", "Große Straße", "Kniffel", "Chance",
];

/**
 * @param {object} p
 * @param {object} p.sicht           Stand vom Server (zettel, summen, moeglich, aktiv, amZug)
 * @param {number} p.meinPlatz       eigener Platz oder -1 (Zuschauer)
 * @param {string[]} p.namen         Name je Platz
 * @param {string[]} p.farben        Farbe je Platz (hex)
 * @param {boolean} p.kannEintragen  man ist dran, hat gewürfelt und die Würfel liegen
 * @param {(feld: number) => void} p.onEintragen
 */
export default function KniffelZettel({ sicht, meinPlatz, namen, farben, kannEintragen, onEintragen }) {
  const plaetze = sicht.aktiv.map((a, i) => (a ? i : -1)).filter((i) => i >= 0);
  const zelle = (p, f) => {
    const wert = sicht.zettel[p][f];
    if (wert !== null) return <td key={p} className={sicht.letzter?.art === "eintragen" && sicht.letzter.platz === p && sicht.letzter.feld === f ? "sa-zettel-neu" : undefined}>{wert}</td>;
    if (p === meinPlatz && kannEintragen && sicht.moeglich) {
      return (
        <td key={p} className="sa-zettel-wahl">
          <button type="button" onClick={() => onEintragen(f)} title={`${sicht.moeglich[f]} Punkte bei ${KNIFFEL_FELDER[f]} eintragen`}>
            {sicht.moeglich[f]}
          </button>
        </td>
      );
    }
    return <td key={p} className="sa-zettel-leer" />;
  };
  const zeile = (f) => (
    <tr key={f}>
      <th scope="row">{KNIFFEL_FELDER[f]}</th>
      {plaetze.map((p) => zelle(p, f))}
    </tr>
  );
  return (
    <div className="sa-panel sa-zettel" aria-label="Punktezettel">
      <table>
        <thead>
          <tr>
            <th />
            {plaetze.map((p) => (
              <th key={p} scope="col" className={p === sicht.amZug && !sicht.fertig ? "sa-zettel-dran" : undefined} style={{ "--farbe": farben[p] }} title={namen[p]}>
                {p === meinPlatz ? "Du" : namen[p]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[0, 1, 2, 3, 4, 5].map(zeile)}
          <tr className="sa-zettel-summe">
            <th scope="row">Bonus ab 63</th>
            {plaetze.map((p) => (
              <td key={p}>{sicht.summen[p].bonus ? `+${sicht.summen[p].bonus}` : `${sicht.summen[p].oben}/63`}</td>
            ))}
          </tr>
          {[6, 7, 8, 9, 10, 11, 12].map(zeile)}
          <tr className="sa-zettel-summe sa-zettel-gesamt">
            <th scope="row">Gesamt</th>
            {plaetze.map((p) => (
              <td key={p}>{sicht.summen[p].gesamt}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
