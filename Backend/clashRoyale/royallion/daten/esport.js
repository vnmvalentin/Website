// Royallion — Clash-Royale-Profis und Teams (Antwortarten „spieler“ und „team“, arten.js).
//
// Quelle: Liquipedia Clash Royale (liquipedia.net/clashroyale), gelesen am 4.12.2026 über die MediaWiki-API, nichts aus
// dem Gedächtnis. q = Liquipedia-Seite des Eintrags (Spielerseite, ohne eigene Seite die Turnier- oder Kaderseite).
//   spieler.json  369 Profis: alle Spieler der Weltfinals 2017–2026 (Kader mit Einsatz), der CRL-Ligen 2018–2020 und der
//                 CRL Monthly Finals 2021/2023/2024/2026. name = Spielername aus der Infobox, alias = frühere Namen und
//                 Schreibweisen, land = Flagge (zwei Länder mit „ / “), wf = Jahre mit Weltfinal-Einsatz,
//                 wm = Weltmeister-Jahre (2018–2020 als Teil des Siegerteams: Nova Esports, Team Liquid, Team Queso).
//                 Die Weltmeister stimmen mit einer zweiten, getrennten Recherche überein (S-Tier-Liste und Supercell-
//                 Beiträge zu 2018/2019).
//   teams.json    51 Teams der CRL-Ligen 2018–2020 (Weiterleitungen zusammengeführt), jahre = Ligajahre.
// Erzeugt aus der Recherche, nicht von Hand gepflegt. Neue Weltfinals: Recherche wiederholen und beide Dateien neu
// erzeugen.

const SPIELER_ROH = require('./spieler.json');
const TEAMS_ROH = require('./teams.json');
const { CREATOR } = require('./creator');

const einfach = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
// Profis, die zugleich große Creator sind (Morten, Mohamed Light, Surgical Goblin …), kennt man auch daher
const CREATOR_BEKANNT = new Map();
for (const c of CREATOR) for (const n of [c.name, ...(c.alias || [])]) CREATOR_BEKANNT.set(einfach(n), c.bekannt);

// Vorwissen: Weltfinal-Teilnahmen und Titel, dazu die Reichweite als Creator
const SPIELER = SPIELER_ROH.map((s) => {
  const creator = Math.max(0, ...[s.name, ...(s.alias || [])].map((n) => CREATOR_BEKANNT.get(einfach(n)) || 0));
  const titel = s.wm?.length || 0;
  const roh = 0.04 + 0.08 * s.wf.length + (titel ? 0.25 + 0.08 * titel : 0) + 0.5 * creator;
  return { ...s, wm: s.wm || [], bekannt: Math.min(1, roh) };
});

// Bekannte Organisationen spielten mehrere Jahre; die drei Weltmeister-Teams noch einmal vorn
const WELTMEISTER_TEAMS = new Set(['nova-esports', 'team-liquid', 'team-queso']);
const TEAMS = TEAMS_ROH.map((t) => ({
  ...t, bekannt: Math.min(1, 0.1 + 0.15 * t.jahre.length + (WELTMEISTER_TEAMS.has(t.id) ? 0.4 : 0)),
}));

/** Kommt der Spieler aus diesem Land (auch bei zwei Flaggen)? */
const ausLand = (s, land) => String(s.land || '').split(' / ').includes(land);

module.exports = { SPIELER, TEAMS, ausLand };
