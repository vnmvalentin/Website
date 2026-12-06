// Royallion (Tagesspiel /royallion) — die Fragen („Nenne eine Win-Condition“) und welche Antworten jeweils zählen.
//
// Gewertet wird nach Seltenheit: je weniger Spieler eine gültige Antwort geben, desto mehr Punkte (seltenheit.js).
// Welche Karten gelten, kommt aus den Kartendaten, die es im Backend ohnehin gibt — nichts davon ist von Hand gepflegt:
//   cardFacts.json      Art, Elixier, Erscheinungsjahr, Rang als Win-Condition (win), Tank (tank), Anzahl Einheiten (n, Wiki),
//                       Evolution (evo, offizielle API) — Spiegel aus dem Frontend (tools/kartenSpiegel.js)
//   bingoAttributes.js  Merkmale wie fliegt, Flächenschaden, greift nur Gebäude an
// Geprüft am 4.12.2026 gegen die offizielle Kartenliste (Seltenheit, Elixier, Evolution) und die Wiki-Kampfwerte (Tempo,
// Reichweite, Anzahl). Grenzfälle (Goblin Machine: Nahkampf mit Raketen) gelten bei beiden Fragen.
//
// themen: Worum es in der Frage geht. Zwei Fragen mit gleichem Thema kommen nie am selben Tag (tagesfragen.js) —
// „genau 2 Elixier“ und „höchstens 3 Elixier“ an einem Tag hieße zweimal dieselbe seltene Karte.
//   cards.js            Seltenheit, Champion
// Kommt eine neue Karte dazu, gilt sie automatisch überall dort, wo ihre Merkmale passen.
//
// Eine Frage braucht mindestens MIN_ANTWORTEN gültige Karten, sonst gibt es keine echte Seltenheit (siehe Test).
// Texte in drei Sprachen wie der Rest der Minigames; Kartennamen bleiben englisch wie überall in den Minigames.
//
// art: Was als Antwort kommt. Ohne Angabe eine Karte; sonst eine Liste aus arten.js (Arenen, Profis, Creator …), gilt()
// bekommt dann deren Eintrag statt einer Karte (Nutzer-Rückmeldung Dez. 2026: „einfach komplett um CR das ganze bauen“).

const { ALL_CARDS } = require('../core/cards');
const { BINGO_CARD_ATTRS } = require('../core/bingoAttributes');
const { ARTEN } = require('./arten');
const { mindestens } = require('./daten/creator');
const { ausLand } = require('./daten/esport');
const FACTS = require('../core/cardFacts.json').karten;

const MIN_ANTWORTEN = 8;

// Zauber, die in einer Fläche Schaden machen, im Bingo-Merkmal „splash“ aber fehlen (dort zählt eher der Splash einer
// Einheit). Wer bei „Flächenschaden“ Poison nennt, hat recht — Nutzer-Rückmeldung Dez. 2026: falsche „zählt nicht“
// ärgern mehr als eine großzügig angenommene Antwort.
const FLAECHEN_ZAUBER = new Set(['poison', 'earthquake', 'lightning', 'void', 'goblin-curse', 'goblin-drill']);

const facts = (c) => FACTS[c.id] || {};
const hat = (c, attr) => (BINGO_CARD_ATTRS[c.id] || []).includes(attr);
const truppe = (c) => facts(c).type === 'troop';

const FRAGEN = [
  { id: 'win', themen: ['rolle'], text: { de: 'Nenne eine Win-Condition', en: 'Name a win condition', es: 'Nombra una condición de victoria' }, gilt: (c) => facts(c).win != null },
  { id: 'spell', themen: ['kartenart'], text: { de: 'Nenne einen Zauber', en: 'Name a spell', es: 'Nombra un hechizo' }, gilt: (c) => facts(c).type === 'spell' },
  { id: 'building', themen: ['kartenart'], text: { de: 'Nenne ein Gebäude', en: 'Name a building', es: 'Nombra un edificio' }, gilt: (c) => facts(c).type === 'building' },
  { id: 'air', themen: ['bewegung'], text: { de: 'Nenne eine fliegende Truppe', en: 'Name a flying troop', es: 'Nombra una tropa voladora' }, gilt: (c) => truppe(c) && hat(c, 'move_air') },
  { id: 'legendary', themen: ['seltenheit'], text: { de: 'Nenne eine legendäre Karte', en: 'Name a legendary card', es: 'Nombra una carta legendaria' }, gilt: (c) => c.rarity === 'Legendary' },
  { id: 'epic', themen: ['seltenheit'], text: { de: 'Nenne eine epische Karte', en: 'Name an epic card', es: 'Nombra una carta épica' }, gilt: (c) => c.rarity === 'Epic' },
  { id: 'champion', themen: ['seltenheit'], text: { de: 'Nenne einen Champion', en: 'Name a champion', es: 'Nombra un campeón' }, gilt: (c) => c.isChampion },
  { id: 'evo', themen: ['evo'], text: { de: 'Nenne eine Karte mit Evolution', en: 'Name a card with an evolution', es: 'Nombra una carta con evolución' }, gilt: (c) => !!facts(c).evo },
  { id: 'cheap', themen: ['elixier'], text: { de: 'Nenne eine Karte für 1 oder 2 Elixier', en: 'Name a card that costs 1 or 2 elixir', es: 'Nombra una carta de 1 o 2 de elixir' }, gilt: (c) => facts(c).elixir >= 1 && facts(c).elixir <= 2 },
  { id: 'five', themen: ['elixier'], text: { de: 'Nenne eine Karte für genau 5 Elixier', en: 'Name a card that costs exactly 5 elixir', es: 'Nombra una carta de exactamente 5 de elixir' }, gilt: (c) => facts(c).elixir === 5 },
  { id: 'heavy', themen: ['elixier'], text: { de: 'Nenne eine Karte für 6 Elixier oder mehr', en: 'Name a card that costs 6 elixir or more', es: 'Nombra una carta de 6 de elixir o más' }, gilt: (c) => facts(c).elixir >= 6 },
  { id: 'tank', themen: ['rolle'], text: { de: 'Nenne einen Tank', en: 'Name a tank', es: 'Nombra un tanque' }, gilt: (c) => !!facts(c).tank,
    // Beim Wort Tank denkt man an Golem und P.E.K.K.A, nicht an den Knight: teure Karten zuerst
    gewicht: (c, f) => 0.5 + 0.08 * (f.elixir || 4) },
  { id: 'female', themen: ['geschlecht'], text: { de: 'Nenne eine weibliche Karte', en: 'Name a female card', es: 'Nombra una carta femenina' }, gilt: (c) => hat(c, 'gender_female') },
  { id: 'swarm', themen: ['anzahl'], text: { de: 'Nenne eine Karte mit mehreren Einheiten', en: 'Name a card with several units', es: 'Nombra una carta con varias unidades' }, gilt: (c) => hat(c, 'swarm') || facts(c).n >= 2 },
  { id: 'buildings', themen: ['ziel','rolle'], text: { de: 'Nenne eine Truppe, die nur Gebäude angreift', en: 'Name a troop that only targets buildings', es: 'Nombra una tropa que solo ataca edificios' }, gilt: (c) => truppe(c) && hat(c, 'target_buildings') },
  { id: 'splash', themen: ['schaden'], text: { de: 'Nenne eine Karte mit Flächenschaden', en: 'Name a card with splash damage', es: 'Nombra una carta con daño de área' }, gilt: (c) => hat(c, 'splash') || FLAECHEN_ZAUBER.has(c.id) },
  { id: 'groundonly', themen: ['ziel'], text: { de: 'Nenne eine Truppe, die keine Lufteinheiten trifft', en: 'Name a troop that can’t hit air units', es: 'Nombra una tropa que no puede atacar unidades aéreas' }, gilt: (c) => truppe(c) && hat(c, 'target_ground') },
  { id: 'veryfast', themen: ['tempo'], text: { de: 'Nenne eine sehr schnelle Truppe', en: 'Name a very fast troop', es: 'Nombra una tropa muy rápida' }, gilt: (c) => truppe(c) && hat(c, 'speed_very_fast') },
  { id: 'ranged', themen: ['reichweite'], text: { de: 'Nenne eine Fernkampf-Truppe', en: 'Name a ranged troop', es: 'Nombra una tropa a distancia' }, gilt: (c) => truppe(c) && hat(c, 'range_ranged') },
  { id: 'og', themen: ['jahr'], text: { de: 'Nenne eine Karte, die es seit 2016 gibt', en: 'Name a card that has been around since 2016', es: 'Nombra una carta que existe desde 2016' }, gilt: (c) => facts(c).released === 2016 },
  { id: 'new', themen: ['jahr'], text: { de: 'Nenne eine Karte, die 2022 oder später kam', en: 'Name a card released in 2022 or later', es: 'Nombra una carta lanzada en 2022 o después' }, gilt: (c) => facts(c).released >= 2022 },
  { id: 'goblin', themen: ['name'], text: { de: 'Nenne eine Karte mit „Goblin“ im Namen', en: 'Name a card with “Goblin” in its name', es: 'Nombra una carta con «Goblin» en el nombre' }, gilt: (c) => /goblin/i.test(c.name) },
  // Seit Royallion ein Tagesspiel ist (4.12.2026): mehr Fragen, damit sich ein Tag nicht nach knapp einer Woche wiederholt
  { id: 'three', themen: ['elixier'], text: { de: 'Nenne eine Karte für genau 3 Elixier', en: 'Name a card that costs exactly 3 elixir', es: 'Nombra una carta de exactamente 3 de elixir' }, gilt: (c) => facts(c).elixir === 3 },
  { id: 'four', themen: ['elixier'], text: { de: 'Nenne eine Karte für genau 4 Elixier', en: 'Name a card that costs exactly 4 elixir', es: 'Nombra una carta de exactamente 4 de elixir' }, gilt: (c) => facts(c).elixir === 4 },
  { id: 'melee', themen: ['reichweite'], text: { de: 'Nenne eine Nahkampf-Truppe', en: 'Name a melee troop', es: 'Nombra una tropa cuerpo a cuerpo' }, gilt: (c) => truppe(c) && hat(c, 'range_melee') },
  { id: 'slow', themen: ['tempo'], text: { de: 'Nenne eine langsame Truppe', en: 'Name a slow troop', es: 'Nombra una tropa lenta' }, gilt: (c) => truppe(c) && hat(c, 'speed_slow') },
  { id: 'airground', themen: ['ziel'], text: { de: 'Nenne eine Truppe, die Luft und Boden angreift', en: 'Name a troop that hits air and ground', es: 'Nombra una tropa que ataca aire y tierra' }, gilt: (c) => truppe(c) && hat(c, 'target_ground_air') },
  { id: 'male', themen: ['geschlecht'], text: { de: 'Nenne eine männliche Karte', en: 'Name a male card', es: 'Nombra una carta masculina' }, gilt: (c) => hat(c, 'gender_male') },
  { id: 'rare', themen: ['seltenheit'], text: { de: 'Nenne eine Karte der Seltenheit „Selten“', en: 'Name a card of the rarity “Rare”', es: 'Nombra una carta de rareza «Especial»' }, gilt: (c) => c.rarity === 'Rare' },
  { id: 'cheapspell', themen: ['elixier','kartenart'], text: { de: 'Nenne einen Zauber für höchstens 3 Elixier', en: 'Name a spell that costs 3 elixir or less', es: 'Nombra un hechizo de 3 de elixir o menos' }, gilt: (c) => facts(c).type === 'spell' && facts(c).elixir <= 3 },
  { id: 'cheaptroop', themen: ['elixier'], text: { de: 'Nenne eine Truppe für höchstens 3 Elixier', en: 'Name a troop that costs 3 elixir or less', es: 'Nombra una tropa de 3 de elixir o menos' }, gilt: (c) => truppe(c) && facts(c).elixir <= 3 },
  { id: 'y2017', themen: ['jahr'], text: { de: 'Nenne eine Karte, die 2017 kam', en: 'Name a card released in 2017', es: 'Nombra una carta lanzada en 2017' }, gilt: (c) => facts(c).released === 2017 },
  { id: 'y2018', themen: ['jahr'], text: { de: 'Nenne eine Karte, die 2018 kam', en: 'Name a card released in 2018', es: 'Nombra una carta lanzada en 2018' }, gilt: (c) => facts(c).released === 2018 },
  { id: 'y2019', themen: ['jahr'], text: { de: 'Nenne eine Karte, die 2019 oder 2020 kam', en: 'Name a card released in 2019 or 2020', es: 'Nombra una carta lanzada en 2019 o 2020' }, gilt: (c) => [2019, 2020].includes(facts(c).released) },
  { id: 'legendarytroop', themen: ['seltenheit'], text: { de: 'Nenne eine legendäre Truppe', en: 'Name a legendary troop', es: 'Nombra una tropa legendaria' }, gilt: (c) => truppe(c) && c.rarity === 'Legendary' },
  { id: 'epicspell', themen: ['seltenheit','kartenart'], text: { de: 'Nenne einen epischen Zauber', en: 'Name an epic spell', es: 'Nombra un hechizo épico' }, gilt: (c) => facts(c).type === 'spell' && c.rarity === 'Epic' },
  { id: 'giant', themen: ['name'], text: { de: 'Nenne eine Karte mit „Giant“ im Namen', en: 'Name a card with “Giant” in its name', es: 'Nombra una carta con «Giant» en el nombre' }, gilt: (c) => /giant/i.test(c.name) },
  { id: 'common', themen: ['seltenheit'], text: { de: 'Nenne eine gewöhnliche Karte', en: 'Name a common card', es: 'Nombra una carta común' }, gilt: (c) => c.rarity === 'Common' },

  // ── Rund um Clash Royale, keine Karten (arten.js) ──
  // Arenen der Trophäenstraße (Trophäengrenzen wie auf der ganzen Seite, data/trophyArenas.js im Frontend)
  { id: 'arena', art: 'arena', themen: ['arena'], text: { de: 'Nenne eine Arena der Trophäenstraße', en: 'Name an arena on the trophy road', es: 'Nombra una arena del camino de trofeos' }, gilt: () => true },
  { id: 'arena5000', art: 'arena', themen: ['arena'], text: { de: 'Nenne eine Arena ab 5000 Trophäen', en: 'Name an arena from 5000 trophies up', es: 'Nombra una arena desde 5000 trofeos' }, gilt: (a) => a.min >= 5000 },
  // Turnierorte (daten/orte.js, Liquipedia): offiziell = Supercell hat dort vor Ort gespielt (Live-Turniere, Crown
  // Championship, Clash Royale League, Weltfinals, Champions Cup) — die Wunsch-Frage „Austragungsort der CRL“, um die
  // Vorläufer erweitert (nur CRL wären 7 Städte, zu wenig für echte Seltenheit)
  { id: 'ort', art: 'ort', themen: ['ort'], text: { de: 'Nenne eine Stadt, in der ein offizielles Clash-Royale-Turnier stattfand', en: 'Name a city that hosted an official Clash Royale event', es: 'Nombra una ciudad que acogió un torneo oficial de Clash Royale' }, gilt: (o) => o.offiziell },
  // Creator (daten/creator.js, Stand 4.12.2026): Schwellen grob, knapp darunter zählt mit. Twitch-Abos sind nicht öffentlich,
  // daher Follower statt der gewünschten Abozahl.
  { id: 'creator', art: 'creator', themen: ['creator'], text: { de: 'Nenne einen Clash-Royale-Creator', en: 'Name a Clash Royale content creator', es: 'Nombra un creador de contenido de Clash Royale' }, gilt: () => true },
  { id: 'creatortwitch', art: 'creator', themen: ['creator'], text: { de: 'Nenne einen Clash-Royale-Streamer mit über 250.000 Followern auf Twitch', en: 'Name a Clash Royale streamer with over 250,000 Twitch followers', es: 'Nombra un streamer de Clash Royale con más de 250.000 seguidores en Twitch' }, gilt: (c) => mindestens(c.twitch, 250000) },
  { id: 'creatoryoutube', art: 'creator', themen: ['creator'], text: { de: 'Nenne einen Clash-Royale-YouTuber mit über 1 Million Abonnenten', en: 'Name a Clash Royale YouTuber with over 1 million subscribers', es: 'Nombra un youtuber de Clash Royale con más de 1 millón de suscriptores' }, gilt: (c) => mindestens(c.youtube, 1000000) },
  { id: 'creatorde', art: 'creator', themen: ['creator'], text: { de: 'Nenne einen deutschsprachigen Clash-Royale-Creator', en: 'Name a German-speaking Clash Royale creator', es: 'Nombra un creador de Clash Royale de habla alemana' }, gilt: (c) => c.sprache === 'de' },
  // Profis und Teams (daten/esport.js, Liquipedia). Alle Profi-Fragen teilen ein Thema: höchstens eine am Tag.
  { id: 'weltmeister', art: 'spieler', themen: ['spieler'], text: { de: 'Nenne einen Clash-Royale-Weltmeister (auch im Siegerteam)', en: 'Name a Clash Royale world champion (team winners count)', es: 'Nombra a un campeón del mundo de Clash Royale (también por equipos)' }, gilt: (s) => s.wm.length > 0 },
  { id: 'weltfinale3', art: 'spieler', themen: ['spieler'], text: { de: 'Nenne einen Profi, der bei mindestens drei Weltfinals spielte', en: 'Name a pro who played at three or more World Finals', es: 'Nombra a un profesional que jugó al menos tres finales mundiales' }, gilt: (s) => s.wf.length >= 3 },
  { id: 'weltfinale', art: 'spieler', themen: ['spieler'], text: { de: 'Nenne einen Profi, der bei einem Clash-Royale-Weltfinale spielte', en: 'Name a pro who played at a Clash Royale World Finals', es: 'Nombra a un profesional que jugó una final mundial de Clash Royale' }, gilt: (s) => s.wf.length > 0 },
  { id: 'profide', art: 'spieler', themen: ['spieler'], text: { de: 'Nenne einen deutschen Clash-Royale-Profi', en: 'Name a German Clash Royale pro', es: 'Nombra a un profesional alemán de Clash Royale' }, gilt: (s) => ausLand(s, 'Germany') },
  { id: 'profies', art: 'spieler', themen: ['spieler'], text: { de: 'Nenne einen spanischen Clash-Royale-Profi', en: 'Name a Spanish Clash Royale pro', es: 'Nombra a un profesional español de Clash Royale' }, gilt: (s) => ausLand(s, 'Spain') },
  { id: 'team', art: 'team', themen: ['team'], text: { de: 'Nenne ein Team aus der Clash Royale League (2018–2020)', en: 'Name a team from the Clash Royale League (2018–2020)', es: 'Nombra un equipo de la Clash Royale League (2018–2020)' }, gilt: () => true },
  { id: 'creatores', art: 'creator', themen: ['creator'], text: { de: 'Nenne einen spanischsprachigen Clash-Royale-Creator', en: 'Name a Spanish-speaking Clash Royale creator', es: 'Nombra un creador de Clash Royale de habla hispana' }, gilt: (c) => c.sprache === 'es' },
];

const FRAGE_BY_ID = new Map(FRAGEN.map((f) => [f.id, f]));
const artVon = (frage) => frage.art || 'karte';
const KARTEN_IDS = new Set(ALL_CARDS.map((c) => c.id));
const ART_IDS = new Map(Object.entries(ARTEN).map(([art, liste]) => [art, new Set(liste.map((e) => e.id))]));

/**
 * Gültige Antworten einer Frage als IDs — bei Karten immer aus allen Karten (nicht aus dem Kartenpool der Lobby), sonst
 * aus der Liste ihrer Art.
 */
function gueltigeIds(frage) {
  const art = artVon(frage);
  if (art === 'karte') return ALL_CARDS.filter((c) => frage.gilt(c)).map((c) => c.id);
  return (ARTEN[art] || []).filter((e) => frage.gilt(e)).map((e) => e.id);
}

/** Alles, was man bei einer Frage nennen KANN (auch Unpassendes) — was der Server als Antwort annimmt. */
const moeglicheIds = (frage) => (artVon(frage) === 'karte' ? KARTEN_IDS : ART_IDS.get(artVon(frage)) || new Set());

/** Fragen, die genug gültige Antworten haben — nur aus diesen wird gelost. */
const spielbareFragen = () => FRAGEN.filter((f) => gueltigeIds(f).length >= MIN_ANTWORTEN);

module.exports = { FRAGEN, FRAGE_BY_ID, MIN_ANTWORTEN, artVon, gueltigeIds, moeglicheIds, spielbareFragen, FACTS };
