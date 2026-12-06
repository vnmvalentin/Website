// Royallion — Städte, in denen Clash-Royale-Turniere vor Ort stattfanden (Antwortart „ort“, arten.js).
//
// Quelle: Liquipedia Clash Royale (liquipedia.net/clashroyale), Turnierseiten und die Listen der S-, A- und B-Turniere,
// gelesen am 4.12.2026 über die MediaWiki-API von Liquipedia; Weltfinals zusätzlich gegen Supercell-Beiträge geprüft.
//   offiziell  Supercell hat dort ein Clash-Royale-Turnier vor Ort ausgetragen: Live-Turniere 2016, Crown Championship
//              (2017), Clash Royale League (2018–2020 Ligen, Weltfinals 2017–2026), Champions Cup in China (CRCC)
//   weltfinale Austragungsort eines Weltfinales
//
// Belege der offiziellen Städte (Liquipedia, Infobox der Turnierseite):
//   Helsinki     Helsinki Live Tournament 2016; Weltfinals 2022, 2023, 2024 (Messukeskus)
//   Shanghai     Shanghai Tournament 2016; CRL China 2018 Fall, 2019 Spring + Fall; CRL East 2020; Weltfinale 2020
//                (hybrid: die zwei chinesischen Teams vor Ort) und 2026; CRCC 2022, 2024, 2025
//   Los Angeles  Arena Battles + The Crown Duel 2016; Crown Championship 2017 (Spring Top 8, Fall Nordamerika);
//                CRL 2018 Nordamerika + Europa Fall, CRL West 2019; Weltfinale 2019 (Shrine Expo Hall)
//   Seoul        Clash Asia Crown Cup 2017; CRL Asia 2018 + 2019 (OGN e-STADIUM)
//   Taipei       Crown Championship Fall 2017 (Region Südost-Asien)
//   Köln         Crown Championship Fall 2017 Europa
//   São Paulo    Crown Championship Fall 2017 Lateinamerika
//   London       Weltfinale 2017 (Copper Box Arena)
//   Mexiko-Stadt CRL 2018 Lateinamerika Fall
//   Tokio        Weltfinale 2018 (Makuhari Messe — liegt in Chiba, Supercell schreibt Tokio; Chiba zählt mit)
//   Atlanta      Weltfinale 2025 (Georgia World Congress Center)
//
// Nicht offiziell, aber mit Turnieren anderer Veranstalter (Liquipedia, je ein Beispiel): Paris (ESWC), Madrid (Gamergy),
// Barcelona (Mobile Challenge), Valencia (DreamHack), Málaga (Gamepolis), Bilbao, Toronto (Northern Arena), Austin (SXSW),
// Dallas (DreamHack), Jakarta (Asian Games 2018), Budapest (V4 Future Sports), Dortmund (Red Bull M.E.O.), Jönköping
// (DreamHack), Busan (WCG 2023), Lima (Movistar Liga), Lissabon, Bukarest, Athen, Belgrad, Kuala Lumpur, Poitiers.
// Dazu Städte ohne bekanntes großes Turnier. Alle diese zählen als falsche Antwort bei „offiziell“.
//
// Bewusst NICHT in der Liste: Xi'an (WCG 2019 mit CRL-Teams, aber nicht von Supercell — strittig), Hongkong, und weitere
// chinesische Städte: Einige offizielle China-Turniere (CRL China Spring 2018, CRCC 2023) nennen keine Stadt.
//
// bekannt: grob, Helsinki als Supercell-Heimat und dreimaliger Weltfinal-Ort vorne.

const O = (id, name, bekannt, merkmale = {}, extra = {}) => ({ id, name, bekannt, offiziell: false, weltfinale: false, ...merkmale, ...extra });
const OFF = { offiziell: true };
const WF = { offiziell: true, weltfinale: true };

const ORTE = [
  O('helsinki', 'Helsinki', 1, WF, { alias: ['Helsingfors'] }),
  O('los-angeles', 'Los Angeles', 0.8, WF, { alias: ['LA', 'L.A.'] }),
  O('shanghai', 'Shanghai', 0.6, WF, { alias: ['Schanghai'] }),
  O('london', 'London', 0.5, WF, { alias: ['Londres'] }),
  O('tokyo', 'Tokyo', 0.45, WF, { de: 'Tokio', alias: ['Chiba', 'Makuhari'] }),
  O('atlanta', 'Atlanta', 0.45, WF),
  O('seoul', 'Seoul', 0.3, OFF, { alias: ['Seúl'] }),
  O('mexico-city', 'Mexico City', 0.2, OFF, { de: 'Mexiko-Stadt', alias: ['Ciudad de México', 'CDMX'] }),
  O('cologne', 'Cologne', 0.2, OFF, { de: 'Köln', alias: ['Koeln', 'Koln'] }),
  O('sao-paulo', 'São Paulo', 0.15, OFF),
  O('taipei', 'Taipei', 0.12, OFF, { de: 'Taipeh' }),
  // andere Veranstalter
  O('paris', 'Paris', 0.3),
  O('madrid', 'Madrid', 0.3),
  O('barcelona', 'Barcelona', 0.3),
  O('valencia', 'Valencia', 0.2),
  O('malaga', 'Málaga', 0.15),
  O('bilbao', 'Bilbao', 0.1),
  O('toronto', 'Toronto', 0.2),
  O('austin', 'Austin', 0.15),
  O('dallas', 'Dallas', 0.15),
  O('jakarta', 'Jakarta', 0.15, {}, { alias: ['Djakarta'] }),
  O('budapest', 'Budapest', 0.1),
  O('dortmund', 'Dortmund', 0.15),
  O('jonkoping', 'Jönköping', 0.1),
  O('busan', 'Busan', 0.1),
  O('lima', 'Lima', 0.1),
  O('lisbon', 'Lisbon', 0.1, {}, { de: 'Lissabon', alias: ['Lisboa'] }),
  O('bucharest', 'Bucharest', 0.1, {}, { de: 'Bukarest' }),
  O('athens', 'Athens', 0.1, {}, { de: 'Athen' }),
  O('belgrade', 'Belgrade', 0.1, {}, { de: 'Belgrad' }),
  O('kuala-lumpur', 'Kuala Lumpur', 0.1),
  O('poitiers', 'Poitiers', 0.05),
  // ohne bekanntes großes Turnier
  O('berlin', 'Berlin', 0.4),
  O('munich', 'Munich', 0.3, {}, { de: 'München', alias: ['Muenchen'] }),
  O('hamburg', 'Hamburg', 0.2),
  O('vienna', 'Vienna', 0.2, {}, { de: 'Wien' }),
  O('zurich', 'Zurich', 0.15, {}, { de: 'Zürich' }),
  O('amsterdam', 'Amsterdam', 0.2),
  O('stockholm', 'Stockholm', 0.2),
  O('copenhagen', 'Copenhagen', 0.15, {}, { de: 'Kopenhagen', alias: ['København'] }),
  O('katowice', 'Katowice', 0.2, {}, { alias: ['Kattowitz'] }),
  O('rome', 'Rome', 0.15, {}, { de: 'Rom', alias: ['Roma'] }),
  O('milan', 'Milan', 0.15, {}, { de: 'Mailand', alias: ['Milano'] }),
  O('new-york', 'New York', 0.4, {}, { alias: ['NYC'] }),
  O('chicago', 'Chicago', 0.15),
  O('sydney', 'Sydney', 0.15),
  O('singapore', 'Singapore', 0.15, {}, { de: 'Singapur' }),
];

module.exports = { ORTE };
