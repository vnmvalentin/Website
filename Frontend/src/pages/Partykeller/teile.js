// teile.js — Party-Sachen, die es nur im Partykeller gibt: Sachen für die Hand, Party-Kleidung und Spaßteile.
// Je Platz höchstens ein Stück; 0 = nichts, sonst die Nummer (Stelle in der Liste + 1). Der Server reicht nur die
// Nummern durch (Backend/partykeller/keller.js TEILE: Zahl der Stücke je Platz gleich halten). Reihenfolge nie
// ändern — neue Stücke hinten anhängen. Gebaut werden sie in scene/partyTeile.js. Rein, ohne React und three.js.
//
// Die anderen Spiele mit demselben Blob (Worldflip, Blobby, Spieleabend) kennen diese Sachen nicht.
// (Runde 60: Treue-Stücke — hinten an kopf, hals, ruecken, fluegel; nur über die Monate mit VIP-Pass: treue.js TEILE_TREUE)
import { treueAb } from "./treue.js";

export const TEILE = {
  ding: ["Wunderkerze", "Tröte", "Schaumstoff-Finger", "Luftballon", "Seifenblasen-Pistole", "Fächer", "Konfetti-Kanone", "Kippe", "Sektflasche", "Goldenes Mikrofon", "Geldfächer", "Peitsche", "Handschellen", "Kuschel-Bär", "Kuschel-Hase", "Kuschel-Ente", "Pistole"],
  brille: ["Regenbogen-Brille", "Lamellen-Brille", "Goldene Sonnenbrille", "Herzbrille", "Sternbrille", "Augenklappe"],
  // (Runde 53: Bandana, Kopfhörer; 12–14 nur als Andenken — BELOHNUNG —; 15–16 Saison-Stücke)
  kopf: ["Partyhut", "Bierhelm", "Hasenohren", "Krone", "Ledermaske", "Cowboyhut", "Teufelshörner", "Heiligenschein", "Sombrero", "Bandana", "Kopfhörer", "Feuerwehrhelm", "Schwesternhaube", "Polizeimütze", "Weihnachtsmütze", "Kürbiskopf", "Goldener Lorbeerkranz", "Diamantkrone"],
  hals: ["Blumenkette", "Federboa", "Knicklicht-Ketten", "Goldkette", "Fliege", "Krawatte", "VIP-Orden"],
  arm: ["Neon-Schweißbänder", "Goldene Armreifen"],
  // seit 29.11.2026: was am Rücken hängt
  ruecken: ["Umhang", "Teufelsschwanz", "Katzenschwanz", "Fuchsschwanz", "Königsumhang"],
  // seit dem Abend des 29.11.2026 (Nutzer: lange Haare „allgemein hinzufügen“): für alle, in fünf Farben (HAAR_FARBEN)
  // (Runde 53 dazu: fünf Frisuren — ihre Farbe kommt vom Platz „haarfarbe“, ohne Wahl braun)
  // (Runde 72, Nutzer 3.12.2026: „bei manchen bestehenden frisuren gibts die farbe schon voreingestellt und trotzdem kann
  // man die farbe extra einstellen“ — 11 „Lange Haare“ ohne eigene Farbe; 1–5 stehen nicht mehr in der Auswahl, ALTE_HAARE)
  haare: ["Lange Haare blond", "Lange Haare braun", "Lange Haare schwarz", "Lange Haare rot", "Lange Haare pink", "Zopf", "Dutt", "Irokese", "Afro", "Pony", "Lange Haare"],
  brust: ["Brüste", "Brüste mit Nippel-Quasten"],
  waesche: ["Unterwäsche", "Tanga"],
  unten: ["Pimmel zum Ankleben"],
  po: ["Riesen-Hintern"],
  kostuem: ["Aufblasbares Pimmel-Kostüm"],
  flitzer: ["Flitzer (nackt mit Balken)"],
  // nur für den Betreiber der Seite (NUR_ADMIN): der Server lässt diesen Platz bei allen anderen leer
  chef: ["Lichtanzug mit Helm", "Discokugel-Kopf", "Goldkönig"],
  // (Runde 74) das Abzeichen am Namensschild des Betreibers: ohne Wahl rot (LEER_NAME), 1 = Schatten (ui/BetreiberAbzeichen.jsx)
  abzeichen: ["Schatten"],
  // (Runde 75) Ganzkörper-Skin des Betreibers (scene/hoellenfuerst.js): deckt die ganze Figur — nurGanz
  // (Runde 76) 2 = Bass-Titan (scene/bassTitan.js): Chrom-Mech, der selbst die Anlage ist
  ganz: ["Höllenfürst", "Bass-Titan"],
  // Effekte (Runde 53): je Platz ein Laden-Artikel für alle Farben, im VIP-Pass enthalten (EFFEKT_LADEN, EFFEKT_FARBEN)
  spur: ["Lichtspuren in deiner Farbe", "Lichtspuren türkis", "Lichtspuren pink", "Lichtspuren gold", "Lichtspuren Regenbogen"],
  glitzer: ["Glitzer gold", "Glitzer silber", "Glitzer Regenbogen", "Glitzer in deiner Farbe"],
  herzen: ["Herzen rot", "Herzen pink", "Herzen lila", "Herzen gold", "Herzen Regenbogen"],
  namensfarbe: ["Name gold", "Name türkis", "Name pink", "Name lila", "Name grün", "Name Regenbogen"],
  aura: ["Schatten-Aura", "Feuer-Aura", "Eis-Aura", "Gift-Aura", "Gold-Aura"],
};
/**
 * Kleidung (Runde 53, 29.11.2026 — Nutzer: Schuhe und Hosen, „die perfekt an den Füßen/Beinen sitzen und nicht random bei
 * Tänzen rausgucken“). Gebaut in scene/partyKleidung.js (Körper und Glieder), scene/partyKopfTeile.js (Haare, Bart,
 * Gesicht, Ohren, neue Kopfstücke) und scene/partyRueckenTeile.js (Flügel, Taschen, Schwänze). Haarfarbe und Bart sind
 * für alle, alles andere gibt es im Laden (LADEN). Server: keller.js TEILE_KLEIDUNG — gleich halten.
 */
Object.assign(TEILE, {
  haarfarbe: ["Blond", "Braun", "Schwarz", "Rot", "Pink", "Platinblond", "Blau", "Grün", "Lila"],
  bart: ["Schnauzer", "Vollbart", "Ziegenbart"],
  gesicht: ["Glitzer", "Neon-Streifen", "Sternchen am Auge", "Herz auf der Wange", "Tiger-Streifen"],
  ohr: ["Gold-Creolen", "Diamant-Stecker", "Nasenring", "Augenbrauen-Piercing", "Lippen-Piercing"],
  oberteil: ["Hawaiihemd", "Pailletten-Top", "Hoodie", "Hoodie mit Kapuze auf", "Tanktop", "Netzshirt", "Weste mit Fliege", "Ringelshirt", "Partner-Shirt Herz links", "Partner-Shirt Herz rechts", "Partner-Shirt „Ich gehör zu dem da“ →", "Partner-Shirt „Ich gehör zu dem da“ ←"],
  jacke: ["Lederjacke", "Bomberjacke", "Smoking"],
  handschuhe: ["Lederhandschuhe", "Neon-Handschuhe", "Weiße Gala-Handschuhe"],
  schmuck: ["Goldringe", "Goldene Uhr", "Handkette"],
  tattoo: ["Tattoo-Ärmel Rosen", "Tattoo-Ärmel Tribal"],
  guertel: ["Cowboy-Gürtel", "Nietengürtel", "Bauchtasche"],
  fluegel: ["Engelsflügel", "Fledermausflügel", "Feenflügel", "Rucksack", "Goldene Flügel"],
  beine: ["Jeans", "Jogginghose", "Lederhose", "Hotpants", "Badeshorts", "Anzughose"],
  struempfe: ["Netzstrumpfhose", "Kniestrümpfe mit Streifen"],
  schuhe: ["Sneaker weiß", "Sneaker schwarz", "Neon-Sneaker", "Plateau-Stiefel", "Gogo-Boots", "High Heels rot", "High Heels schwarz", "Cowboystiefel", "Stulpenstiefel", "Lackschuhe", "Flip-Flops"],
});
/**
 * Tiere für die Schulter (Runde 59, 30.11.2026 — Nutzer: „Gewinne eintauschen gegen Pets wie beim Greifautomat, die man
 * in der Lobby so lange behält, bis man relogged … auf die Schulter setzen“): nur am Preisschalter im Casino gegen
 * Jetons (casino.js TIERE, gleiche Reihenfolge). Tragen lässt sie der Server nur, wer sie gekauft hat (Backend
 * casino.js teilePruefen); gemerkt werden sie nie (ohneOrtsDing) — nach dem Verlassen sind sie weg. Gebaut in
 * scene/casinoTiere.js.
 */
Object.assign(TEILE, { schulter: ["Hamster", "Frosch", "Katze", "Papagei", "Mini-Drache"] });
/**
 * Geschenke vom Betreiber (Runde 69, 3.12.2026 — Nutzer: „Ich kann als Admin bestimmten Leuten ein ganz spezielles
 * Item/Cosmetic geben, was es so sonst gar nicht zu kriegen gibt … muss extrem cool und einzigartig sein + auffallen“):
 * eigener Platz „geschenk“. Nicht im Laden, nicht im VIP-Pass, kein Treue-Stück — nur, wenn der Betreiber es im Saal
 * jemandem schenkt (App „Leute“). Server: Backend/partykeller/geschenke.js GESCHENKE (gleiche Nummern — der Test
 * vergleicht) und keller.js; gemerkt am Konto, ohne Konto für den Abend. In der Umkleide steht es nur bei denen, die es
 * haben (view.geschenke). Gebaut in scene/partyGeschenke.js.
 */
Object.assign(TEILE, { geschenk: ["Sternenmantel", "Planetenring", "Goldene Schallplatte"] });
/** Nummer am Platz „geschenk“ → Schlüssel (wie im Server; Reihenfolge nie ändern) */
export const GESCHENKE = Object.freeze({ 1: "sternenmantel", 2: "planetenring", 3: "schallplatte" });
/** Fehlt einem dieses Geschenk? geschenke: Set der Schlüssel, die man hat (view.geschenke); der Betreiber hat alle. */
export const geschenkFehlt = (platz, nr, geschenke, admin = false) => platz === "geschenk" && nr > 0 && !admin && !geschenke?.has?.(GESCHENKE[nr]);
/** Den eigenen Satz ohne Geschenke, die man nicht (mehr) hat (was der Server ohnehin wegließe). */
export function nurGeschenkt(teile, geschenke, admin = false) {
  if (!teile?.geschenk || !geschenkFehlt("geschenk", teile.geschenk, geschenke, admin)) return teile;
  return { ...teile, geschenk: 0 };
}
/**
 * Andenken (Runde 53, GEHEIMNIS — nie ins Update-Log): Kopfstücke, die man nicht kaufen kann. Wer einen Einsatz der Art
 * im Saal erlebt, bekommt das Stück für immer (am Konto, Server: keller.js TEILE_ANDENKEN + partykeller/andenken.js;
 * Gäste ohne Konto für den Abend). In der Auswahl steht es erst, wenn man es hat (versteckt).
 */
export const ANDENKEN = Object.freeze({ kopf: { 12: "feuerwehr", 13: "sanitaeter", 14: "polizei" } });
/** Schlüssel des Andenkens hinter diesem Stück ("feuerwehr" …) oder null */
export const andenkenVon = (platz, nr) => ANDENKEN[platz]?.[nr] || null;
/** Steht dieses Stück (noch) nicht in der Auswahl? andenken: Set der Schlüssel, die man hat (view.andenken). */
export const versteckt = (platz, nr, andenken, admin = false) => !admin && !!andenkenVon(platz, nr) && !andenken?.has?.(andenkenVon(platz, nr));
/** Den eigenen Satz ohne Andenken, die man nicht hat (was der Server ohnehin wegließe). */
export function nurAndenken(teile, andenken, admin = false) {
  if (admin) return teile;
  const aus = { ...teile };
  for (const [platz, stuecke] of Object.entries(ANDENKEN)) if (stuecke[aus[platz]] && !andenken?.has?.(stuecke[aus[platz]])) aus[platz] = 0;
  return aus;
}
/**
 * Partner-Shirts (Runde 53): je zwei gehören zusammen (Platz „oberteil“). Stehen zwei Leute mit passenden Hälften nah
 * beieinander (saalSzene.js partnerNah), leuchtet das Motiv auf.
 */
export const PARTNER = Object.freeze({ 9: 10, 10: 9, 11: 12, 12: 11 });
/** Plätze, die nur der Betreiber der Seite tragen kann (Backend/partykeller/keller.js TEILE_NUR_ADMIN). */
export const NUR_ADMIN = new Set(["chef", "abzeichen", "ganz"]);
/** Name der ersten Kachel eines Platzes, wenn sie nicht „Nichts“ heißt (Runde 74: ohne Wahl ist das Abzeichen rot). */
export const LEER_NAME = { abzeichen: "Rot" };
/** Art des Betreiber-Abzeichens aus den Sachen (Runde 74): "rot" | "schatten". */
export const betreiberArt = (teile) => (teile?.abzeichen === 1 ? "schatten" : "rot");
/**
 * Sachen einer Person fürs Namensschild und das Menü (Runde 74). Im Saalstand (view.leute[].teile) stehen sie nur so,
 * wie sie beim letzten vollen Saalstand waren: Wer sich umzieht, schickt pk:status — der Server reicht das an die
 * anderen weiter (nicht zurück an einen selbst) und schickt keinen neuen Saalstand. So blieb ein Regenbogen-Namensschild
 * normal, bis zufällig ein voller Saalstand kam. Darum: die eigenen aus dem Satz, den man zuletzt geschickt hat (ich,
 * meine), die der anderen aus pk:status seit dem letzten Saalstand (neu: id → teile), sonst aus dem Saalstand.
 */
export const teileFuerSchild = (p, ich, meine, neu) => (p && p.id === ich && meine) || (p && neu?.[p.id]) || p?.teile || null;
/**
 * Ganzkörper-Skin (Runde 75, Platz „ganz“): Er deckt die ganze Figur. Mit ihm zeichnet baueTeile nur noch die Sache in
 * der Hand, die Effekte und das Abzeichen; alles andere bleibt gewählt und ist nach dem Ablegen wieder da.
 */
export const GANZ_BLEIBT = new Set(["ding", "spur", "glitzer", "herzen", "namensfarbe", "aura", "abzeichen", "ganz"]);
/** Der Satz, wie er mit Ganzkörper-Skin gezeichnet wird (ohne Skin unverändert derselbe Satz). */
export function nurGanz(teile) {
  if (!teile?.ganz) return teile;
  return Object.fromEntries(Object.entries(teile).map(([platz, nr]) => [platz, GANZ_BLEIBT.has(platz) ? nr : 0]));
}
/**
 * Streamer-Modus (eigene Einstellung): Diese Plätze zeichnet die Szene bei niemandem, auch nicht an einem selbst
 * (scene/saalSzene.js zahm). Die Umkleide markiert sie (Runde 75, Nutzer 3.12.2026: „besser markieren, was in der
 * Umkleide beim Streamer-Modus verborgen ist und was nicht“). Runde 76 (Nutzer: „den dicken Arsch in den Streamer-Modus
 * mit verstecken“): auch der Riesen-Hintern. (Der Klaps bleibt möglich — die andere Person trägt ihn ja.)
 */
export const STREAMER_OHNE = Object.freeze(["brust", "unten", "po", "kostuem"]);
export const streamerVerborgen = (platz) => STREAMER_OHNE.includes(platz);
/**
 * Stücke nur mit VIP-Pass (seit 26.11.2026): ab dieser Nummer je Platz (Backend/partykeller/keller.js TEILE_AB_VIP —
 * gleich halten). Zeichnen kann sie jeder Browser; tragen lässt der Server nur, wer den Pass hat (oder Betreiber ist).
 */
// (Runde 67, Nutzer 2.12.2026: auch Brüste, Pimmel zum Ankleben und Pimmel-Kostüm — der ganze Platz ab Nummer 1)
export const AB_VIP = { ding: 9, brille: 3, kopf: 4, hals: 4, brust: 1, unten: 1, kostuem: 1 };
/**
 * Wie viele Stücke es nur mit VIP-Pass gibt (Plakat im Saal; die Liste des Passes in utils/billingApi.js nennt sie alle —
 * der Test vergleicht). Mitgezählt sind auch die aus dem roten Zimmer (Peitsche, Handschellen, Ledermaske).
 */
export const vipStueckZahl = () => Object.keys(AB_VIP).reduce((n, platz) => n + (TEILE[platz] || []).filter((_, i) => nurVip(platz, i + 1)).length, 0);
/**
 * Gewinne aus dem Greifautomaten im Spaßraum (Runde 38): Kuscheltiere für die Hand — für jeden, aber nur, wer eins
 * gezogen hat (Backend keller.js TEILE_GEWINN). Gemerkt werden sie wie die Sachen vom Ort nie.
 */
export const GEWINN = new Set([14, 15, 16]);
/**
 * Stücke aus dem Laden (seit 29.11.2026, Website-Währung „Kronkorken“): tragen kann sie, wer sie im Laden gekauft hat
 * (Backend/laden/katalogPartykeller.js — IDs und Preise gleich halten, der Test prüft es; Server: keller.js
 * TEILE_LADEN). Sie hängen hinten an ihren Listen und sind deshalb oft über AB_VIP — VIP-Stücke sind sie trotzdem nicht.
 * preis = Kronkorken (nur zur Anzeige; es gilt der Katalog).
 */
/**
 * Effekte (Runde 53, Nutzer 29.11.2026: „VIP oder kaufbar per Echtgeld oder mit den Kronkorken“): je Platz EIN Artikel,
 * der alle Farben freischaltet; im VIP-Pass enthalten (vip), sonst für Kronkorken (preis) oder Geld (cent, Cent).
 * Server: keller.js TEILE_EFFEKTE / TEILE_LADEN_VIP; Katalog: laden/katalogPartykeller.js (der Test vergleicht).
 */
const EFFEKT_ARTIKEL = {
  spur: { id: "pk-effekt-spuren", preis: 900, cent: 199 },
  glitzer: { id: "pk-effekt-glitzer", preis: 600, cent: 199 },
  herzen: { id: "pk-effekt-herzen", preis: 500, cent: 199 },
  namensfarbe: { id: "pk-effekt-name", preis: 700, cent: 199 },
  aura: { id: "pk-effekt-aura", preis: 1200, cent: 199 },
};
const EFFEKT_LADEN = Object.fromEntries(Object.entries(EFFEKT_ARTIKEL).map(([platz, a]) => [platz, Object.fromEntries(TEILE[platz].map((_, i) => [i + 1, { ...a, vip: true }]))]));
/**
 * Farben der Effekte je Platz (Nummer − 1): "blob" = die Farbe des eigenen Blobs, "regenbogen" = wandert durch alle
 * Farben. aura: [Farbe, dunkel?] — die Schatten-Aura liegt dunkel um die Figur, die anderen leuchten.
 */
export const EFFEKT_FARBEN = {
  spur: ["blob", "#35e6dc", "#ff5fb4", "#ffc83d", "regenbogen"],
  glitzer: ["#ffd25a", "#e6ecf5", "regenbogen", "blob"],
  herzen: ["#ff2d55", "#ff6fb8", "#a45cff", "#ffc83d", "regenbogen"],
  namensfarbe: ["#ffcf4a", "#35e6dc", "#ff6fb8", "#b98cff", "#62e36a", "regenbogen"],
  aura: [["#2a0f3d", true], ["#ff6a1a", false], ["#7fe3ff", false], ["#7dff4a", false], ["#ffcc40", false]],
};

export const LADEN = Object.freeze({
  ...EFFEKT_LADEN,
  brille: { 4: { id: "pk-brille-herz", preis: 250 }, 5: { id: "pk-brille-stern", preis: 250 }, 6: { id: "pk-brille-augenklappe", preis: 200 } },
  kopf: { 6: { id: "pk-kopf-cowboyhut", preis: 400 }, 7: { id: "pk-kopf-teufelshoerner", preis: 300 }, 8: { id: "pk-kopf-heiligenschein", preis: 350 }, 9: { id: "pk-kopf-sombrero", preis: 450 }, 10: { id: "pk-kopf-bandana", preis: 250 }, 11: { id: "pk-kopf-kopfhoerer", preis: 350 }, 15: { id: "pk-kopf-weihnachtsmuetze", preis: 300, cent: 199, vip: true, saison: { von: "12-01", bis: "12-31" } }, 16: { id: "pk-kopf-kuerbis", preis: 500, cent: 199, vip: true, saison: { von: "10-01", bis: "10-31" } } },
  hals: { 5: { id: "pk-hals-fliege", preis: 200 }, 6: { id: "pk-hals-krawatte", preis: 200 } },
  arm: { 2: { id: "pk-arm-armreifen", preis: 300 } },
  ruecken: { 1: { id: "pk-ruecken-umhang", preis: 600 }, 2: { id: "pk-ruecken-teufelsschwanz", preis: 400 }, 3: { id: "pk-ruecken-katzenschwanz", preis: 350 }, 4: { id: "pk-ruecken-fuchsschwanz", preis: 450 } },
  // Kleidung (Runde 53; saison: Zeitraum, in dem man es kaufen kann — tragen darf man es danach weiter). Saison-Stücke
  // und Partner-Shirts sind wie die Effekte im VIP-Pass enthalten und auch für Geld zu haben (Nutzer 29.11.2026)
  gesicht: { 1: { id: "pk-gesicht-glitzer", preis: 200 }, 2: { id: "pk-gesicht-neon", preis: 200 }, 3: { id: "pk-gesicht-sterne", preis: 150 }, 4: { id: "pk-gesicht-herz", preis: 150 }, 5: { id: "pk-gesicht-tiger", preis: 200 } },
  ohr: { 1: { id: "pk-ohr-creolen", preis: 200 }, 2: { id: "pk-ohr-diamant", preis: 250 }, 3: { id: "pk-ohr-nasenring", preis: 150 }, 4: { id: "pk-ohr-augenbraue", preis: 150 }, 5: { id: "pk-ohr-lippe", preis: 150 } },
  // (Hoodie mit Kapuze auf und ab: EIN Artikel)
  oberteil: { 1: { id: "pk-oberteil-hawaii", preis: 350 }, 2: { id: "pk-oberteil-pailletten", preis: 500 }, 3: { id: "pk-oberteil-hoodie", preis: 400 }, 4: { id: "pk-oberteil-hoodie", preis: 400 }, 5: { id: "pk-oberteil-tanktop", preis: 250 }, 6: { id: "pk-oberteil-netzshirt", preis: 300 }, 7: { id: "pk-oberteil-weste", preis: 400 }, 8: { id: "pk-oberteil-ringelshirt", preis: 300 }, 9: { id: "pk-oberteil-herz-links", preis: 250, cent: 199, vip: true }, 10: { id: "pk-oberteil-herz-rechts", preis: 250, cent: 199, vip: true }, 11: { id: "pk-oberteil-pfeil-rechts", preis: 250, cent: 199, vip: true }, 12: { id: "pk-oberteil-pfeil-links", preis: 250, cent: 199, vip: true } },
  jacke: { 1: { id: "pk-jacke-leder", preis: 600 }, 2: { id: "pk-jacke-bomber", preis: 550 }, 3: { id: "pk-jacke-smoking", preis: 650 } },
  handschuhe: { 1: { id: "pk-handschuhe-leder", preis: 250 }, 2: { id: "pk-handschuhe-neon", preis: 250 }, 3: { id: "pk-handschuhe-gala", preis: 300 } },
  schmuck: { 1: { id: "pk-schmuck-ringe", preis: 250 }, 2: { id: "pk-schmuck-uhr", preis: 300 }, 3: { id: "pk-schmuck-handkette", preis: 250 } },
  tattoo: { 1: { id: "pk-tattoo-rosen", preis: 350 }, 2: { id: "pk-tattoo-tribal", preis: 350 } },
  guertel: { 1: { id: "pk-guertel-cowboy", preis: 250 }, 2: { id: "pk-guertel-nieten", preis: 250 }, 3: { id: "pk-guertel-bauchtasche", preis: 300 } },
  fluegel: { 1: { id: "pk-fluegel-engel", preis: 700 }, 2: { id: "pk-fluegel-fledermaus", preis: 700 }, 3: { id: "pk-fluegel-fee", preis: 700 }, 4: { id: "pk-fluegel-rucksack", preis: 350 } },
  beine: { 1: { id: "pk-beine-jeans", preis: 350 }, 2: { id: "pk-beine-jogginghose", preis: 300 }, 3: { id: "pk-beine-lederhose", preis: 450 }, 4: { id: "pk-beine-hotpants", preis: 300 }, 5: { id: "pk-beine-badeshorts", preis: 250 }, 6: { id: "pk-beine-anzughose", preis: 350 } },
  struempfe: { 1: { id: "pk-struempfe-netz", preis: 300 }, 2: { id: "pk-struempfe-streifen", preis: 200 } },
  schuhe: { 1: { id: "pk-schuhe-sneaker-weiss", preis: 300 }, 2: { id: "pk-schuhe-sneaker-schwarz", preis: 300 }, 3: { id: "pk-schuhe-sneaker-neon", preis: 350 }, 4: { id: "pk-schuhe-plateau", preis: 500 }, 5: { id: "pk-schuhe-gogo", preis: 450 }, 6: { id: "pk-schuhe-heels-rot", preis: 400 }, 7: { id: "pk-schuhe-heels-schwarz", preis: 400 }, 8: { id: "pk-schuhe-cowboy", preis: 400 }, 9: { id: "pk-schuhe-stulpen", preis: 400 }, 10: { id: "pk-schuhe-lack", preis: 350 }, 11: { id: "pk-schuhe-flipflops", preis: 150 } },
});
/** Laden-Artikel hinter diesem Stück ({ id, preis, cent?, vip? }) oder null */
export const ladenStueck = (platz, nr) => LADEN[platz]?.[nr] || null;
/** Ist dieses Laden-Stück im VIP-Pass enthalten (Pass-Inhaber tragen es ohne Kauf)? */
export const imVipPass = (platz, nr) => ladenStueck(platz, nr)?.vip === true;
/** Ist dieses Stück (Nummer nr am Platz) nur mit VIP-Pass zu tragen? */
// (die Pistole des Türstehers — Runde 70 — ist ein Geheimnis, kein Stück des Passes: nicht mitzählen, nicht nennen)
export const nurVip = (platz, nr) => !!AB_VIP[platz] && nr >= AB_VIP[platz] && !(platz === "ding" && (GEWINN.has(nr) || GEHEIM_DING.has(nr))) && !ladenStueck(platz, nr) && !andenkenVon(platz, nr) && !treueAb(platz, nr);
/**
 * Kann man dieses Laden-Stück jetzt kaufen? Saison-Stücke (saison: { von, bis } als "MM-TT", wie im Katalog) nur in ihrem
 * Zeitraum; der Zeitraum darf über den Jahreswechsel gehen. Getragen werden darf Gekauftes immer.
 */
export function jetztKaufbar(platz, nr, datum = new Date()) {
  const s = ladenStueck(platz, nr)?.saison;
  if (!s) return true;
  const heute = `${String(datum.getMonth() + 1).padStart(2, "0")}-${String(datum.getDate()).padStart(2, "0")}`;
  return s.von <= s.bis ? heute >= s.von && heute <= s.bis : heute >= s.von || heute <= s.bis;
}
/** Den eigenen Satz ohne die VIP-Stücke (für alle ohne Pass: was der Server ohnehin wegließe). */
/**
 * Den eigenen Satz ohne Laden-Stücke, die man nicht besitzt (besitz: Set der Artikel-IDs; der Betreiber trägt alles;
 * mit VIP-Pass bleiben die Stücke, die der Pass einschließt — die Effekte).
 */
export function nurBesessen(teile, besitz, admin = false, vip = false) {
  if (admin) return teile;
  const aus = { ...teile };
  for (const [platz, stuecke] of Object.entries(LADEN)) {
    const s = stuecke[aus[platz]];
    if (s && !besitz?.has?.(s.id) && !(vip && s.vip)) aus[platz] = 0;
  }
  return aus;
}
export function ohneVip(teile) {
  const aus = { ...teile };
  for (const platz of Object.keys(AB_VIP)) if (nurVip(platz, aus[platz])) aus[platz] = 0;
  return aus;
}

/** Aufteilung fürs Menü: Überschrift, Plätze, Name des Platzes. */
export const GRUPPEN = [
  { name: "In der Hand", plaetze: [["ding", "Sache"]] },
  // (Runde 53: die Kleidung nach Körperstellen — von oben nach unten)
  { name: "Kopf", plaetze: [["haare", "Frisur"], ["haarfarbe", "Haarfarbe"], ["kopf", "Kopfstück"], ["brille", "Brille"]] },
  { name: "Gesicht", plaetze: [["bart", "Bart"], ["gesicht", "Bemalung"], ["ohr", "Ohren & Piercing"]] },
  { name: "Oberkörper", plaetze: [["oberteil", "Oberteil"], ["jacke", "Jacke"], ["hals", "Hals"]] },
  { name: "Arme & Hände", plaetze: [["arm", "Handgelenk"], ["handschuhe", "Handschuhe"], ["schmuck", "Schmuck"], ["tattoo", "Tattoo"]] },
  { name: "Beine & Füße", plaetze: [["guertel", "Gürtel & Tasche"], ["beine", "Hose"], ["struempfe", "Strümpfe"], ["schuhe", "Schuhe"]] },
  { name: "Rücken", plaetze: [["ruecken", "Umhang & Schwanz"], ["fluegel", "Flügel & Rucksack"]] },
  { name: "Spaßteile", plaetze: [["brust", "Brust"], ["waesche", "Wäsche"], ["unten", "Unten"], ["po", "Hintern"], ["kostuem", "Kostüm"], ["flitzer", "Flitzer"]] },
  { name: "Effekte", plaetze: [["spur", "Lichtspuren"], ["glitzer", "Sprung-Glitzer"], ["herzen", "Kuss-Herzen"], ["namensfarbe", "Namensschild"], ["aura", "Aura"]] },
  // (Runde 59: das Tier vom Preisschalter im Casino — steht hier nur, solange man es trägt: vomOrt)
  { name: "Schulter", plaetze: [["schulter", "Tier"]] },
  // (Runde 69: Geschenke vom Betreiber — der Reiter steht nur bei denen, die eins haben, und beim Betreiber)
  { name: "Geschenk", nurGeschenk: true, plaetze: [["geschenk", "Vom Betreiber"]] },
  { name: "Nur für dich als Betreiber", nurAdmin: true, plaetze: [["ganz", "Ganzkörper"], ["chef", "Outfit"], ["abzeichen", "Abzeichen am Namen"]] },
];

/** Farben der langen Haare (Platz „haare“, Nummer − 1) — und der Haarfarben (Platz „haarfarbe“, Nummer − 1; Runde 53: +4) */
export const HAAR_FARBEN = ["#f0cf72", "#7a4a24", "#1d1a20", "#c2452a", "#ff6fb1", "#f3ead2", "#2f63e8", "#2aa84f", "#8a3fe0"];
/**
 * Lange Haare ohne eigene Farbe (Runde 72): Die Farbe kommt nur noch vom Platz „haarfarbe“ (ohne Wahl braun wie bei den
 * anderen Frisuren). Die alten Stücke 1–5 mit fester Farbe stehen nicht mehr in der Auswahl; sauberTeile macht aus einem
 * alten Satz „Lange Haare“ mit derselben Farbe (die Haarfarbe gewinnt, wenn eine gewählt war — so sah es auch vorher aus).
 * Zeichnen können alle Browser die alten Nummern weiter (Figuren im Saal, die sie fest tragen).
 */
export const LANGE_HAARE = 11;
export const ALTE_HAARE = new Set([1, 2, 3, 4, 5]);
/** Steht dieses Stück nicht mehr in der Auswahl, weil es ersetzt ist? */
export const ersetzt = (platz, nr) => platz === "haare" && ALTE_HAARE.has(nr);
/**
 * Farbe von Haaren und Bart: die gewählte Haarfarbe; sonst die Farbe der langen Haare (1–5); sonst braun. So passt der
 * Bart zu den Haaren, ohne dass man zweimal wählt.
 */
export function haarFarbe(teile) {
  if (teile?.haarfarbe) return HAAR_FARBEN[teile.haarfarbe - 1] || HAAR_FARBEN[1];
  if (teile?.haare >= 1 && teile.haare <= 5) return HAAR_FARBEN[teile.haare - 1];
  return HAAR_FARBEN[1];
}

/** Sachen in der Hand, die auf „Benutzen“ (Taste F) etwas tun. */
export const DING = { wunderkerze: 1, troete: 2, finger: 3, ballon: 4, blasen: 5, faecher: 6, kanone: 7, kippe: 8, sekt: 9, mikro: 10, geld: 11, peitsche: 12, handschellen: 13, baer: 14, hase: 15, ente: 16, pistole: 17 };
export const DING_BENUTZBAR = new Set([DING.troete, DING.kanone, DING.kippe, DING.peitsche, DING.handschellen, DING.pistole]);
/**
 * Sachen für die Hand, die es in keiner Auswahl gibt — nur an ihrem Ort (seit 27.11.2026, Wunsch des Nutzers): die Kippe
 * am Aschenbecher im Hof, Peitsche und Handschellen am Gestell im roten Zimmer (Backend keller.js DING_ORT prüft den
 * Ort). Gemerkt werden sie nie: Nach dem Neuladen ist die Hand leer.
 */
export const DING_ORT = new Set([DING.kippe, DING.peitsche, DING.handschellen]);
/**
 * Kopf-Stücke vom Ort (seit 27.11.2026): die Ledermaske am Haken neben dem Gestell im roten Zimmer (Backend keller.js
 * KOPF_ORT). E am Haken setzt sie auf und wieder ab; wählen lässt sie sich nicht, gemerkt wird sie nie.
 */
export const MASKE = 5;
export const KOPF_ORT = new Set([MASKE]);
/** Gibt es diese Sache nur an ihrem Ort oder als Gewinn (nie in der Auswahl, nie gemerkt)? */
/**
 * Die Pistole des Türstehers (Runde 70, GEHEIMNIS „Polizei“): nur, wer ihn mit den Handschellen gefesselt hat und sie
 * ihm abnimmt (Backend keller.js PISTOLE / steher). Wie die Sachen vom Ort nie in der Auswahl und nie gemerkt.
 */
export const GEHEIM_DING = new Set([DING.pistole]);
export const nichtWaehlbar = (nr) => DING_ORT.has(nr) || GEWINN.has(nr) || GEHEIM_DING.has(nr);
/** Dasselbe für jeden Platz: Sachen für die Hand und Kopf-Stücke vom Ort. */
// (Runde 59: die Schulter-Tiere gibt es nur am Preisschalter im Casino)
export const vomOrt = (platz, nr) => (platz === "ding" ? nichtWaehlbar(nr) : platz === "schulter" ? nr > 0 : platz === "kopf" && KOPF_ORT.has(nr));
/** Satz ohne die Sachen vom Ort und ohne Gewinne (für alles, was gemerkt wird: Browser und Konto). */
export function ohneOrtsDing(teile) {
  if (!teile) return teile;
  let aus = teile;
  if (nichtWaehlbar(teile.ding)) aus = { ...aus, ding: 0 };
  if (KOPF_ORT.has(teile.kopf)) aus = { ...aus, kopf: 0 };
  if (teile.schulter) aus = { ...aus, schulter: 0 }; // (Tier aus dem Casino: nur für den Abend)
  return aus;
}

/** Beliebige Eingabe → sauberer Satz (alle Plätze, unbekannte Nummern werden 0). */
export function sauberTeile(roh) {
  const r = roh && typeof roh === "object" ? roh : {};
  const aus = {};
  for (const [platz, liste] of Object.entries(TEILE)) aus[platz] = Number.isInteger(r[platz]) && r[platz] >= 0 && r[platz] <= liste.length ? r[platz] : 0;
  // (Runde 72: alte lange Haare mit fester Farbe → „Lange Haare“ + Haarfarbe; ALTE_HAARE)
  if (ALTE_HAARE.has(aus.haare)) {
    aus.haarfarbe = aus.haarfarbe || aus.haare;
    aus.haare = LANGE_HAARE;
  }
  return aus;
}
/** Trägt jemand überhaupt etwas? */
export const hatTeile = (t) => !!t && Object.values(t).some((v) => v > 0);
