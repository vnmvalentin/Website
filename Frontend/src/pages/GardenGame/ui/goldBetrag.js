// ui/goldBetrag.js
// Einen eingetippten Gold-Betrag lesen — in denselben Einheiten, in denen das Spiel Gold zeigt
// (formatGold in gardenTokens.js: k, Mio, Mrd, T). Für das Dorf-Fenster (04.12.: „auch weniger
// Gold investieren können“), wo bisher nur feste Anteile des fehlenden Betrags gingen.
//
//   "50 Mrd" → 50.000.000.000      "2,5T" → 2.500.000.000.000      "1.000.000" → 1.000.000
//   "300mio" → 300.000.000         "2.5 mrd" → 2.500.000.000       "12k" → 12.000

const EINHEITEN = [
    [/^(k|tsd|tausend)$/, 1e3],
    [/^(mio|million(en)?)$/, 1e6],
    [/^(mrd|milliarden?)$/, 1e9],
    [/^(t|bio|billion(en)?)$/, 1e12],
];

/** Zahl in deutscher (1.000,5) oder schlichter (2.5) Schreibweise; null, wenn es keine ist. */
function leseZahl(text) {
    if (!/^[0-9][0-9.,]*$/.test(text)) return null;
    let s = text;
    if (s.includes(",")) {
        // Komma ist das Dezimalzeichen, Punkte trennen Tausender
        if ((s.match(/,/g) || []).length > 1) return null;
        s = s.replace(/\./g, "").replace(",", ".");
    } else if (s.includes(".")) {
        const teile = s.split(".");
        // 1.000 oder 1.000.000: Tausenderpunkte; sonst (2.5) ein Dezimalpunkt
        const tausender = teile.length > 1 && teile.slice(1).every((t) => t.length === 3);
        if (tausender) s = teile.join("");
        else if (teile.length !== 2) return null;
    }
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
}

/**
 * Den Betrag aus einer Eingabe lesen. Gibt eine ganze Zahl ≥ 1 zurück oder null, wenn
 * die Eingabe kein Betrag ist.
 */
export function leseGoldBetrag(eingabe) {
    const roh = String(eingabe ?? "").trim().toLowerCase().replace(/\s+/g, "");
    const m = roh.match(/^([0-9][0-9.,]*)([a-z]*)$/);
    if (!m) return null;
    const zahl = leseZahl(m[1]);
    if (zahl === null) return null;
    let faktor = 1;
    if (m[2]) {
        const treffer = EINHEITEN.find(([re]) => re.test(m[2]));
        if (!treffer) return null;
        faktor = treffer[1];
    }
    const betrag = Math.floor(zahl * faktor);
    return betrag >= 1 && Number.isSafeInteger(betrag) ? betrag : null;
}
