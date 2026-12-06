// Royallion — Antworten, die keine Karten sind (Nutzer-Rückmeldung Dez. 2026: nicht nur Kartenfragen, „einfach komplett
// um CR das ganze bauen“): Arenen, Profis, Teams, Austragungsorte, Creator. Je Art eine feste Liste möglicher Antworten.
//
// Eintrag: { id, name, alias?, bekannt, ...Merkmale, die die Fragen in fragen.js abfragen }
//   id       klein, nur a–z, 0–9 und „-“, eindeutig in seiner Art (gespeichert wird die ID je Frage, speicher.js)
//   name     so, wie man ihn kennt (Arena-Namen englisch wie die Kartennamen, Spieler mit ihrem Spielernamen)
//   de       Anzeigename auf Deutsch, wenn er anders lautet (Städte: Köln statt Cologne); zählt auch bei der Suche
//   alias    weitere Schreibweisen für die Suche
//   bekannt  Vorwissen für die Seltenheit, solange es kaum echte Antworten gibt (0..1, seltenheit.js). Grob gesetzt: Nach
//            ein paar Dutzend echten Antworten bestimmen die das Bild.
//
// Die Suche im Browser bekommt immer die GANZE Liste einer Art (auswahl), auch was nicht passt — sonst verriete sie die
// Lösung. Wer etwas Fehlendes nennen will, findet es nicht: deshalb lieber großzügig auflisten, auch Namen, die zu keiner
// Frage passen (dienen als falsche Antworten).
//
// Jede Liste trägt ihre Quelle. Fakten über echte Menschen (Titel, Teams, Kanäle) nur mit Beleg (Liquipedia, offizielle
// Seiten) und mit Stand-Datum, Zahlen wie Follower nie als genaue Werte, nur als Schwelle mit Abstand.

// Arenen der Trophäenstraße — dieselben Daten wie im Frontend (pages/ClashRoyale/data/trophyArenas.js): Namen und
// Trophäengrenzen aus der Wiki-Tabelle (clashroyale.fandom.com/wiki/Arenas), dort gegen ein echtes Konto geprüft (14.000
// Trophäen = Spirit Square). Ändert Supercell die Straße, beide Stellen anpassen.
const ARENA_LISTE = [
  [0, 'Goblin Stadium'], [300, 'Bone Pit'], [600, 'Barbarian Bowl'], [1000, 'Spell Valley'], [1300, "Builder's Workshop"],
  [1600, "P.E.K.K.A.'s Playhouse"], [2000, 'Royal Arena'], [2300, 'Frozen Peak'], [2600, 'Jungle Arena'],
  [3000, 'Hog Mountain'], [3400, 'Electro Valley'], [3800, 'Spooky Town'], [4200, "Rascal's Hideout"],
  [4600, 'Serenity Peak'], [5000, "Miner's Mine"], [5500, "Executioner's Kitchen"], [6000, 'Royal Crypt'],
  [6500, 'Silent Sanctuary'], [7000, 'Dragon Spa'], [7500, 'Boot Camp'], [8000, 'Clash Fest'], [8500, 'PANCAKES!'],
  [9000, 'Valkalla'], [9500, 'Legendary Arena'], [10000, 'Lumberlove Cabin'], [10500, 'Royal Road'],
  [11000, 'Musketeer Street'], [11500, 'Summit of Heroes'], [12000, 'Magic Academy'], [12500, 'Ultimate Clash Pit'],
  [13000, 'Little Prince’s Tavern'], [13500, 'Spirit Square'],
];

const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'.!]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Vorwissen: Die ersten Arenen hat jeder gesehen, die hohen nur, wer weit kam
const ARENEN = ARENA_LISTE.map(([min, name], i) => ({
  id: slug(name), name, alias: [`Arena ${i + 1}`], nr: i + 1, min, bekannt: 1 / (1 + 0.09 * i),
}));

/** Alle Listen nach Art. „karte“ fehlt mit Absicht: Karten kommen aus den Kartendaten (fragen.js). */
const ARTEN = {
  arena: ARENEN,
  ort: require('./daten/orte').ORTE,
  creator: require('./daten/creator').CREATOR,
  spieler: require('./daten/esport').SPIELER,
  team: require('./daten/esport').TEAMS,
};

const BY_ART = new Map(Object.entries(ARTEN).map(([art, liste]) => [art, new Map(liste.map((e) => [e.id, e]))]));

/** Eintrag einer Antwort oder undefined */
const eintragVon = (art, id) => BY_ART.get(art)?.get(id);

/**
 * Was der Browser bekommt, um eine getippte Antwort zu erkennen (keine Vorschlagsliste, Antworten aus dem Gedächtnis):
 * nur Name und Schreibweisen, keine Merkmale (die verrieten, was passt).
 */
const auswahlVon = (art) => (ARTEN[art] || []).map((e) => ({
  id: e.id, name: e.name, ...(e.de ? { de: e.de } : {}), ...(e.alias?.length ? { alias: e.alias } : {}),
}));

module.exports = { ARTEN, eintragVon, auswahlVon, slug };
