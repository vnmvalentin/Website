// Royallion — Namen von Antworten jeder Art (Karte, Arena, Profi, Creator …). Karten kennt der Browser selbst, alles
// andere kommt als Liste mit dem Stand vom Server (stand.auswahl[art], Backend royallion/arten.js).
import { ALL_CARDS } from '../../data/cards';

const KARTE = new Map(ALL_CARDS.map((c) => [c.id, c]));

/** Art der Frage nr im Stand ('karte', wenn unbekannt) */
export const artVon = (stand, nr) => stand?.fragen?.[nr]?.art || 'karte';

/** Seltenheit einer Karte für ihren Rahmen, sonst undefined */
export const karteRaritaet = (id) => KARTE.get(id)?.rarity;

/** Name eines Eintrags der Auswahl in der Sprache der Seite (de: deutscher Name, wenn es einen gibt) */
export const eintragName = (e, lang) => (lang === 'de' && e?.de ? e.de : e?.name);

/** Anzeigename einer Antwort; die ID, wenn nichts bekannt ist */
export function antwortName(art, id, auswahl, lang = 'de') {
  if (!id) return '';
  if (!art || art === 'karte') return KARTE.get(id)?.name || id;
  return eintragName(auswahl?.[art]?.find((e) => e.id === id), lang) || id;
}
