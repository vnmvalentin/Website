// Royallion — Clash-Royale-Creator (Antwortart „creator“, arten.js): Streamer und YouTuber, die für Clash Royale bekannt
// sind oder waren.
//
// Quellen, abgerufen am 4.12.2026:
//   Twitch-Follower      twitchmetrics.net (Rangliste „Most Followed Clash Royale“, alle Sprachen, und die Kanalseiten
//                        /c/<id>-<name>), für Kanäle außerhalb der Rangliste twitchtracker.com/<name>/statistics
//   YouTube-Abonnenten   vidiq.com/youtube-stats (gerundet wie bei YouTube selbst, z. B. „4.91M“)
//   Wer ist wer          Liquipedia Clash Royale (Spielerseiten, King's Cup 1 + 2), Supercells „Creator Spotlight“-Beiträge
// Die Zahlen sind ein Stand, keine Live-Werte. Die Fragen fragen deshalb nur grobe Schwellen ab und nehmen Kanäle knapp
// darunter mit an (SCHWELLE_GROSSZUEGIG): Follower wachsen, und ein falsches „zählt nicht“ ärgert mehr als ein
// großzügiges Ja (Nutzer-Rückmeldung Dez. 2026).
//
// Twitch-Abos (bezahlte Abonnements) sind NICHT öffentlich: Die Twitch-API gibt die Zahl nur dem Streamer selbst heraus,
// Tracker-Seiten schätzen mit Fehlern. Die Wunsch-Frage „mehr als 5000 Abos auf Twitch“ geht deshalb nicht; stattdessen
// Follower und YouTube-Abonnenten.
//
// sprache: Sprache des Kanals (twitchmetrics) bzw. der Videos. fokus: haupt = überwiegend Clash Royale; teilweise =
// gemischt; frueher = für Clash Royale bekannt (King's Cup, Caster, Spotlight), heute vor allem anderes. Alle zählen bei
// „Nenne einen Clash-Royale-Creator“.
// Weggelassen: der offizielle Kanal ClashRoyale (kein Creator), Kanäle ohne sicheren Clash-Royale-Beleg oder ohne
// zuordenbare Person.

const SCHWELLE_GROSSZUEGIG = 0.9;

// [name, alias, sprache, twitchFollower, youtubeAbonnenten, fokus]
const ROH = [
  ['BENIJU', ['BENIJU03', 'Beniju'], 'es', 1971975, 4910000, 'haupt'],
  ['BigSpin', ['BigSpinCR', 'Big Spin'], 'de', 586726, 449000, 'haupt'],
  ['Narek_Cr', ['Narek', 'Narek CR'], 'ru', 519685, null, 'teilweise'],
  ['YoSoyRick', ['Rick', 'yosoyricklive'], 'es', 430797, 885000, 'haupt'],
  ['Morten', ['mortenroyale', 'Morten Royale'], 'de', 425020, 185000, 'haupt'],
  ['Pompeyo4', ['Pompeyo'], 'es', 337222, 157000, 'haupt'],
  ['Revol Aimar', ['RevolAimar', 'Revol'], 'es', 317994, 208000, 'haupt'],
  ['Juicy', ['JuicyJ'], 'en', 314002, null, 'haupt'],
  ['RockstarCR', ['Rockstar'], 'es', 298360, null, 'haupt'],
  ['Anaban', ['AnabanCR'], 'es', 294195, 236000, 'haupt'],
  ['Surgical Goblin', ['SurgicalGoblin', 'Surgical'], 'en', 266107, 1200000, 'haupt'],
  ['Phonecats', [], 'en', 261011, null, 'haupt'],
  ['Bale', ['BaleGG', 'bale_gg'], 'es', 236676, 344000, 'haupt'],
  ['DoFla_89', ['DoFla'], 'it', 232052, null, 'teilweise'],
  ['Kodigo', ['KodigoGG'], 'es', 206026, null, 'haupt'],
  ['DrekzeNN', ['Drekzenn'], 'es', 203779, 328000, 'haupt'],
  ['Mohamed Light', ['MohamedLightCR', 'MohamedLight'], 'en', 175053, 480000, 'haupt'],
  ['Nefastone', [], 'it', 140760, null, 'haupt'],
  ['MOLT', ['Molt'], 'en', 138815, 2440000, 'haupt'],
  ['ItsMundaneMike', ['Mundane Mike'], 'en', 129845, null, 'teilweise'],
  ['mrclashbroyale', ['ClashBroyale', 'Mr Clash Broyale'], 'en', 114452, null, 'haupt'],
  ['SirTag', ['SirTagCR'], 'en', 107861, 758000, 'haupt'],
  ['Ashtax', ['AshtaxLive'], 'fr', 96738, 763000, 'haupt'],
  ['xopxsam', ['Sam'], 'de', 96568, 12900, 'haupt'],
  ['ErBacce', ['ErBacceCR'], 'it', 92028, 107000, 'haupt'],
  ['OneXxgg', ['OneXx'], 'es', 86243, null, 'teilweise'],
  ['Oxalate', [], 'en', 82933, 66400, 'haupt'],
  ['Adrian Piedra', ['AdrianPiedra'], 'es', 82658, null, 'haupt'],
  ['MonyWTF', ['Mony'], 'es', 71335, 866000, 'teilweise'],
  ['DOoOM', ['DOoOMcr', 'Doom'], 'de', 63682, null, 'haupt'],
  ['WoToP', [], 'fr', 61253, 29100, 'haupt'],
  ['Boss', ['Boss_CR', 'BossCR'], 'en', 59487, null, 'haupt'],
  ['KashmanTV', ['Kashman'], 'en', 48710, 509000, 'haupt'],
  ['Davide Rooney', ['DavideRooney'], 'it', 45597, null, 'haupt'],
  ['Sweep', [], 'en', 40624, null, 'haupt'],
  ['Lemon Tea', ['Lemontea'], 'fr', 38474, 130000, 'haupt'],
  ['Soking', ['SokingRCQ'], 'es', 36157, null, 'haupt'],
  ['Tryaz', ['Tryaz Gaming'], 'de', 33507, 59100, 'haupt'],
  ['Zodiac', ['Zodiac_CR'], 'de', 31829, null, 'haupt'],
  ['Nate', ['babynateee'], 'en', 31233, 79600, 'haupt'],
  ['Viiper', ['Viiper CR'], 'fr', 29052, 49300, 'haupt'],
  ['Hunter', ['Hunter_CR'], 'en', 28810, null, 'haupt'],
  ['Ruusskov', [], 'fr', 27857, null, 'haupt'],
  ['Emy Royale', ['emy_royale'], 'es', 25267, null, 'haupt'],
  ['SHELBI', ['SHELBIZ'], 'es', 24213, 263000, 'haupt'],
  ['Mautic', ['MauticLive'], 'en', 23531, 227000, 'haupt'],
  ['Ian77', ['Ian77 Clash Royale'], 'en', 9500, 603000, 'haupt'],
  ['Jynxzi', [], 'en', 11868225, 7250000, 'teilweise'],
  ['Orange Juice Gaming', ['OJ', 'Orange Juice'], 'en', null, 3630000, 'haupt'],
  ['Chief Pat', ['ChiefPat'], 'en', null, 2440000, 'frueher'],
  ['Clash With Ash', ['ClashWithAsh', 'Ash'], 'en', null, 827000, 'haupt'],
  ['Ryley', ['RyleyCR'], 'en', null, 930000, 'haupt'],
  ['B-rad', ['Brad', 'BradCR'], 'en', null, 749000, 'haupt'],
  ['CLASHwithSHANE', ['ClashWithShane', 'Shane', 'InShane'], 'en', 1350, 680000, 'haupt'],
  ['OOfro', [], 'en', null, 395000, 'haupt'],
  ['Eragon', [], 'en', null, 135000, 'haupt'],
  ['MORTEIRO', ['Morteiro'], 'en', null, 940000, 'haupt'],
  ['RAD Clash Royale', ['RAD'], 'ja', null, 206000, 'haupt'],
  ['Grax', [], 'it', null, 2060000, 'haupt'],
  ['JoJonas', ['JoJonasCR'], 'de', null, 354000, 'haupt'],
  ['Jonah1331', ['Jonah'], 'de', null, null, 'haupt'],
  ['SrTumbao', ['Sr. Tumbao'], 'es', null, 1450000, 'haupt'],
  ['Alvaro845', ['TheAlvaro845'], 'es', null, 4980000, 'frueher'],
  ['Clash com Nery', ['Nery', 'ClashcomNery'], 'pt', null, 1830000, 'haupt'],
  ['Bruno Clash', ['BrunoClash'], 'pt', null, 1150000, 'frueher'],
  ['Artube Clash', ['Artube'], 'pt', null, 873000, 'haupt'],
  ['Canal Sobrenaturais', ['Smoke', 'Sobrenaturais'], 'pt', null, 512000, 'haupt'],
  ['Allan Franzotti', [], 'pt', null, 326000, 'haupt'],
  ['Atchiin', ['AtchiinWu'], 'pt', null, null, 'frueher'],
  ['Azilys', ['AzilysGames'], 'fr', 3158, null, 'frueher'],
  ['Nickatnyte', ['NickAtNyte', 'Nick at Nyte'], 'en', null, null, 'frueher'],
  ['Coltonw83', ['Colton'], 'en', 25727, null, 'frueher'],
  // Große Streamer, die mit Clash Royale bekannt wurden oder es bis heute regelmäßig spielen (Nutzer-Rückmeldung Dez. 2026:
  // „jemand wie Trymacs sollte auch als Clash-Royale-Streamer zählen“). Belege, abgerufen am 4.12.2026:
  //   Trymacs   kam über Clash Royale zum Streamen, Durchbruch mit Clash-Royale-Videos (mein-mmo.de „Die Karriere von
  //             Trymacs“, earlygame.com), „widmet sich immer noch Clash Royale“ (mein-mmo.de, 12.11.2025); Jynxzis
  //             Clash-Royale-Turniere am 21.8.2025 (1 gegen 1, mein-mmo.de) und 21.12.2025 (2 gegen 2 mit Morten,
  //             shanethegamer.com). Twitch: twitchmetrics, YouTube: vidIQ (Stand April 2025 — weit über jeder Schwelle).
  //   TheGrefg  eigene Liquipedia-Seite (Clash Royale), Veranstalter der Grecox Cup (millenium.gg), Clash-Royale-Videos auf
  //             seinem Kanal; heute vor allem anderes. Twitch: twitchmetrics, YouTube: vidIQ.
  //   Tobi SpiritHawk  Profi (CRL Spring 2019 laut esportsearnings.com; steht auch in spieler.json), streamt laut mein-mmo.de
  //             (12.11.2025) heute hauptsächlich Clash Royale auf TikTok. Twitch/YouTube ohne belastbare Zahl.
  // Nicht aufgenommen: Streamer, die Clash Royale nur kurz anspielten (z. B. Paul Frege, seit Sept. 2025) oder ohne
  // Beleg (MontanaBlack, Papaplatte).
  ['Trymacs', [], 'de', 3933779, 2410000, 'teilweise'],
  ['TheGrefg', ['Grefg'], 'es', 12287450, 19800000, 'frueher'],
  ['Tobi SpiritHawk', ['SpiritHawk', 'Tobi'], 'de', null, null, 'haupt'],
];

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Vorwissen: Reichweite (größere Zahl von Twitch und YouTube) auf einer Log-Skala; deutschsprachige Creator kennt das
// Publikum dieser Seite besser
const bekanntVon = (twitch, youtube, sprache) => {
  const reichweite = Math.max(twitch || 0, youtube || 0, 20000);
  const b = Math.min(1, Math.max(0.08, (Math.log10(reichweite) - 4.3) / 2.6));
  return Math.min(1, sprache === 'de' ? b * 1.4 + 0.1 : b);
};

const CREATOR = ROH.map(([name, alias, sprache, twitch, youtube, fokus]) => ({
  id: slug(name), name, alias, sprache, twitch, youtube, fokus, bekannt: bekanntVon(twitch, youtube, sprache),
}));

/** Mindestens so viele Follower/Abonnenten — knapp darunter zählt mit (siehe Kopf) */
const mindestens = (wert, schwelle) => Number.isFinite(wert) && wert >= schwelle * SCHWELLE_GROSSZUEGIG;

module.exports = { CREATOR, SCHWELLE_GROSSZUEGIG, mindestens };
