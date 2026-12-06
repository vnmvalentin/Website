// partykeller/keller.js — der Partykeller als eigenes Spiel: ein großer Saal, in den man per Link Leute holt.
//
// Anders als im Spieleabend gibt es kein Haus mit Räumen und keine Brettspiele: Wer kommt, steht als Blob im Saal,
// läuft herum (die Position meldet der eigene Browser, der Server prüft nur die Grenzen und reicht sie weiter), macht
// Gesten und tanzt. Am Pult meldet sich eine Person als DJ an, startet YouTube-Videos und stellt Licht und Nebel ein —
// diese Regeln sind dieselben wie im Partykeller des Spieleabends und stehen in party.js.
//
// Server-autoritativ und ohne Netz testbar: createKeller({ send, now, random }) — send(socketId, ereignis, daten).
// Der Token (Wiedererkennen nach Neuladen) verlässt den Server nie; Personen tragen eine kleine öffentliche ID.

const partyRaum = require("./party");
const airhockey = require("./airhockey");
const bierpong = require("./bierpong");
const armdruecken = require("./armdruecken");
const darts = require("./darts");
const greiferRegeln = require("./greifer");
const kickerRegeln = require("./kicker");
const billardRegeln = require("./billard"); // (Runde 59: Billardtisch im Anbau rechts neben der Bar)
const eishockeyRegeln = require("./eishockey"); // (Runde 60: Eishockey auf der Eisfläche der Eisbar)
const aussen = require("./aussen");
const festwiese = require("./festwiese"); // (Runde 59: Festwiese per Taxi — Riesenrad, Schießbude)
const geisterbahn = require("./geisterbahn"); // (Runde 71: Geisterbahn auf der Festwiese)
const aufzugRegeln = require("./aufzug"); // (Runde 59: der Aufzug fährt wirklich)
const dach = require("./dachSpiele"); // Dachterrasse (Runde 55): Flaschendreh-Runde, Feuerschale, Raketen
const verstecken = require("./verstecken"); // Verstecken im Dunkeln (Runde 59): Tafel, Sucher, Taschenlampe, Pfeifen
const { sauberText, lallen } = require("./lallen");
const casinoRegeln = require("./casino");
const treue = require("./treue"); // VIP-Stufen nach Monaten und ihre Stücke (Runde 60)
const geschenkRegeln = require("./geschenke"); // Geschenke vom Betreiber (Runde 69): Stücke, die es nur von ihm gibt
const schichtRegeln = require("./schicht"); // Barkeeper-Schicht an der großen Bar (Runde 78): Zettel, Stammgäste, Trinkgeld

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // ohne I/O/0/1
const LISTE_ZEIGT = 40; // so viele Säle nennt die Startseite höchstens
const MAX_LEUTE = 16; // so viele Figuren stehen im Saal; wer danach kommt, bekommt eine Absage
const GNADE_MS = 2 * 60 * 1000; // Verbindung weg: so lange bleibt die Figur stehen
const LEER_NACH_MS = 10 * 60 * 1000; // niemand verbunden: der Saal wird danach aufgeräumt
// halbe Größe des Saals, in der Blobs laufen dürfen (Frontend: pages/Partykeller/scene/saal.js SAAL)
const SAAL = { x: 19.4, z: 13.4 };
// Gesten aus dem Rad (wie im Spieleabend, Frontend: Spieleabend/ui/GestenRad.jsx)
// Tänze aus dem Rad (Frontend: pages/Partykeller/ui/TanzRad.jsx TAENZE; Bewegungen der Blobs) — „stopp“ hört auf
const TAENZE = [
  "groove", "salsa", "charleston", "groove2", "lambada", "hop", "modern", "footwork", "bhangra", "jacks", "chicken", "moonwalk", "russian", "whirl", "sideflip",
  // Rave-Tänze (laufen genau im Takt der Lichter)
  "hakken", "jumpstyle", "shuffle", "fistpump", "handsup", "stomp", "headbang", "gunfingers", "clapjump", "kazotsky", "sidekick", "spin", "laser", "floss", "twist", "robot",
  "twerk",
  // Partytänze (seit 26.11.2026) und drei errechnete, die es schon gab, aber nicht im Rad
  "dab", "sprinkler", "ymca", "fisch", "schlange", "abtauchen", "lasso", "pointer", "wavearms", "twostep",
  // aufgenommene Tänze mit längerer Abfolge (CMU, seit 24.11.2026) und vorher ungenutzte Fassungen
  "macarena", "toprock", "breakdance", "russian2", "bhangra2", "bhangra3", "bhangra4", "charleston3", "twistTanz", "salsa3", "salsa2", "charleston2", "mickey",
  "stopp",
];
const GESTE_MS = 500;
// Tempo des eigenen Tanzes (Frontend: pages/Partykeller/tanzen.js TANZ_TEMPI — gleich halten): Faktor auf den Takt
// der Musik bzw. auf das Abspieltempo. Halb und doppelt bleiben genau auf dem Schlag, ¾ und 1½ laufen dagegen.
const TANZ_TEMPI = [0.5, 0.75, 1, 1.5, 2];
// Die DJ-Fläche hinter dem Pult (Frontend: scene/technik.js DJ_ZONE): steht jemand am Pult, kommt sonst niemand
// hinein. Das Pult steht auf der Bühne (seit dem 25.11.2026 ein Stück weiter vorn: seine Plattform hebt bei „Dach
// auf“ getrennt von der Tanzfläche ab); zur Seite hin ist die Fläche offen.
// (z0 seit Runde 13 weiter hinten: die Plattform des DJs reicht jetzt fast bis zur LED-Wand)
const DJ_ZONE = { x0: -2.4, x1: 2.4, z0: -13.0, z1: -10.95 };
// Wo der DJ steht (Frontend: scene/technik.js DJ_PLATZ): dorthin wird versetzt, wer ans Pult kommt (djAnsPult)
const DJ_PLATZ = { x: 0, z: -11.5 };
// wo man ankommt: am Eingang vorn in der Mitte, Blick in den Saal
const EINGANG = { x: 0, z: 11.6 };
// Vor der Bar (Frontend: scene/saal.js BAR): nur wer hier steht, bekommt vom Barkeeper etwas
const BAR_ZONE = { x0: 13.2, z0: -8.6, z1: 4.6 };
// Rausch: jedes Getränk hebt ihn um eine Stufe (höchstens RAUSCH_MAX), alle RAUSCH_MS klingt eine Stufe ab. Der
// Server merkt sich nur „Stufe seit wann“ — abgeklungen wird beim Nachrechnen, ohne Zeitgeber (Frontend: rausch.js).
const RAUSCH_MAX = 6;
const RAUSCH_MS = 45 * 1000;
const TRINK_MS = 2500; // so lange dauert es mindestens bis zur nächsten Bestellung
// Getränke: Man bekommt ein Glas in die Hand und trinkt es in Schlucken (pk:schluck); jeder Schluck hebt den Rausch.
// Ein ganzes Glas macht bei Bier 1,2 Stufen, beim Cocktail 1,35, der Kurze 1 auf einen Zug.
// (Frontend: pages/Partykeller/bar.js GETRAENKE — Werte gleich halten)
// Trichter: ein ganzes Bier auf einen Zug — so viel wie anderthalb Gläser.
const GETRAENKE = { bier: { schlucke: 4, staerke: 0.3 }, cocktail: { schlucke: 3, staerke: 0.45 }, kurzer: { schlucke: 1, staerke: 1 }, trichter: { schlucke: 1, staerke: 1.8 },
  // Hausdrink: steht auf keiner Karte — den gibt es nur für die richtige Bestellfolge (GEHEIM.hausdrink)
  haus: { schlucke: 3, staerke: 0.4 },
  // nur am Bierstand auf der Festwiese (Runde 60): die Maß (ein Liter, sechs Schlucke) und Glühwein
  mass: { schlucke: 6, staerke: 0.3, nur: "wiese" }, gluehwein: { schlucke: 3, staerke: 0.35, nur: "wiese" },
  // nur am Eistresen der Eisbar (Runde 62) — und dort gibt es nichts anderes
  eiswodka: { schlucke: 1, staerke: 1, nur: "eis" }, eisbock: { schlucke: 4, staerke: 0.35, nur: "eis" },
  gletscher: { schlucke: 3, staerke: 0.45, nur: "eis" }, jagertee: { schlucke: 3, staerke: 0.35, nur: "eis" } };
const SCHLUCK_MS = 1700; // so lange dauert ein Schluck
// Kotzen: nur noch auf eigenen Wunsch (pk:uebergeben), ab KOTZ_AB. Vorher geschah es von selbst — wer ganz oben
// bleiben wollte, konnte das nicht (Nutzer, 24.11.2026). Danach ist man KOTZ_NUECHTERN Stufen nüchterner, und am
// Boden liegt eine Pfütze, in der andere ausrutschen.
const KOTZ_AB = 3;
const KOTZ_NUECHTERN = 1.5;
const KOTZ_PAUSE_MS = 25 * 1000; // frühestens so lange nach dem letzten Mal
// Anstoßen: zwei mit Glas, so nah beieinander; Flaschendrehen: so lange dreht die Flasche, so lange ruht sie danach
const ANSTOSS_NAH = 3.2;
const ANSTOSS_MS = 1500;
const FLASCHE_MS = 3600;
const FLASCHE_PAUSE_MS = 2500;
// Klo vorn rechts im Saal (Frontend: pages/Partykeller/klo.js KLO — gleich halten): Wer sich dort übergibt, trifft
// die Schüssel (keine Pfütze); am Waschbecken geht die Bemalung aus dem Gesicht; eine Wand lässt sich bekritzeln —
// das Gekritzel bleibt, solange der Saal offen ist (höchstens KRITZEL_MAX Striche, die ältesten fallen weg).
const KLO = { x0: 20.03, x1: 26.4, z0: 5.6, z1: 13.85 }; // seit 25.11.2026 außen an der rechten Wand angebaut, seit 26.11. größer
const KRITZEL_MAX = 160;
const KRITZEL_PUNKTE = 80; // so viele Punkte hat ein Strich höchstens
const KRITZEL_FARBEN = 10; // (seit 26.11.2026 zehn statt sechs — Frontend: klo.js STIFTE)
const KRITZEL_DICKEN = 4; // Strichstärken 0 (fein) … 3 (Frontend: klo.js DICKEN)
const RADIERER = KRITZEL_FARBEN; // „Stift“ Nummer 6 wischt weg, was darunter steht (Frontend: klo.js RADIERER)
const KRITZEL_MS = 150;
const imKlo = (o) => !!o && o.x > KLO.x0 && o.x < KLO.x1 && o.z > KLO.z0 && o.z < KLO.z1;
const PFUETZE_MS = 60 * 1000;
const PFUETZEN_MAX = 8;
// Sitzplätze auf den Sofas der drei Sitzecken (Frontend: pages/Partykeller/bar.js SITZE — gleiche Rechnung): je Ecke
// drei auf dem Sofa an der Wand (Blick in den Saal) und zwei auf dem Sofa über Eck (Blick zum Tisch).
const SITZE = [-6.6, -0.4, 5.8].flatMap((z) => [
  { x: -19.2, z: z - 1.1, r: Math.PI / 2, ab: { x: -18.0, z: z - 1.1 } },
  { x: -19.2, z, r: Math.PI / 2, ab: { x: -18.0, z } },
  { x: -19.2, z: z + 1.1, r: Math.PI / 2, ab: { x: -18.0, z: z + 1.1 } },
  { x: -17.6, z: z - 2.15, r: 0, ab: { x: -17.9, z: z - 1.05 } },
  { x: -16.4, z: z - 2.15, r: 0, ab: { x: -15.9, z: z - 1.05 } },
]).concat(aussen.TIER_SITZE) // dahinter: die Schwimmtiere im Pool (Runde 24)
  .concat(dach.DACH_SITZE); // dahinter (Runde 55): Kissen der Flaschendreh-Runde und Bänke an der Feuerschale, auf dem Dach (e: 3)
const SOFA_SITZE = 15; // Plätze 0 … 14 sind Sofas (drei Ecken zu fünf); nur dort gibt es Chips und Flaschendrehen
const SITZ_NAH = 4.5; // so nah muss man an einem Platz stehen, um sich zu setzen
// Hinsetzen/Hinlegen überall (Runde 49): die Haltungen, und so weit darf sich die gemeldete Stelle verschieben, ohne
// dass man aufsteht (kleine Korrekturen des Browsers)
const HALTUNGEN = ["sitzt", "liegt"];
const HALTUNG_WEG = 0.3;
// Chips-Schalen auf den Tischen der Sitzecken (Frontend: bar.js CHIPS_ORTE): wer sitzt oder nah an einer steht, greift zu
const CHIPS_ORTE = [-6.6, -0.4, 5.8].map((z) => ({ x: -16.55, z: z + 0.25 }));
const CHIPS_NAH = 3.4;
// Polonaise: sich hinten an jemanden hängen (so nah muss man dafür stehen); der eigene Browser läuft dann hinterher
const FOLGE_NAH = 5;
// Tanzkreis auf der Tanzfläche (Frontend: pages/Partykeller/tanzen.js KREIS — gleich halten): alle im Kreis stehen auf
// einem Ring um die Mitte, einer tanzt darin; wer, folgt allein aus der Zeit seit Beginn (alle wechselMs der Nächste
// in der Reihenfolge des Dazukommens) — dafür braucht es keinen Zeitgeber.
// (seit 27.11.2026 größer: Radius 3,6 m statt 2,7 m, bis zu 14 Leute statt 10 — Nutzer: „größer und besser“)
const KREIS = { r: 3.6, nah: 8, max: 14, wechselMs: 12000, x0: -2.8, x1: 2.8, z0: -3.9, z1: -0.9 };
// Stangen auf Podesten neben der Tanzfläche (Frontend: tanzen.js STANGE): Nr. 1 rechts bei +x, Nr. 2 gespiegelt links
// bei −x (seit 25.11.2026); an jeder immer nur eine Person. person.stange: false | 1 | 2
const STANGE = { x: 9.9, z: -2.6, nah: 4.5 };
// (Nr. 3 und 4 sind seit Runde 25 die Gogo-Käfige links und rechts der Bühne — gleiche Regeln, anderer Ort)
const stangeOrt = (nr) => (nr >= 3 ? aussen.KAEFIGE[nr - 3] : { x: nr === 2 ? -STANGE.x : STANGE.x, z: STANGE.z });
// Airhockey-Tisch vorn rechts im Saal (Frontend: pages/Partykeller/hockey.js HOCKEY): die Längsseite liegt entlang x;
// gespielt wird von den kurzen Seiten aus (steh: Abstand des Stehplatzes von der Tischmitte). Regeln: airhockey.js
// (bis 27.11.2026 bei x 12,6 an der rechten Wand — seitdem wie der Bierpong-Tisch nahe beim Eingang, gespiegelt)
const HOCKEY = { x: 6.0, z: 9.8, steh: 2.3, nah: 4.5 };
const HOCKEY_MS = 33; // so oft rechnet der Tisch, solange jemand daran steht
// Bierpong-Tisch vorn links im Saal (Frontend: pages/Partykeller/bierpong.js PONG): die Längsseite liegt entlang x.
// Geworfen wird von den Enden aus — wer näher als `nah` am Tisch und hinter einem Ende steht. Regeln: bierpong.js
const PONG = { x: -5.6, z: 9.6, nah: 3.8 };
const PONG_MS = 1600; // so lange dauert es bis zum nächsten Wurf derselben Person
const PONG_SCHLUCK = 0.3; // so viel Rausch bekommt, wer an dem Ende steht, dessen Becher getroffen wurde
// Geld zuwerfen: wer vor einem Podest steht, wirft der Person an der Stange Scheine zu. Sie bleiben liegen, bis sie
// herunterkommt. Reine Optik — kein Konto, kein Wert (PLAN.md „Nicht vorschlagen“: Währungen).
const GELD_NAH = 6.5;
const GELD_MS = 450;
const GELD_MAX = 40; // so viele Scheine liegen höchstens an einer Stange
// Sprechblasen: höchstens ein Satz in dieser Zeit; so lange steht er über dem Kopf (Regeln: lallen.js)
const SAG_MS = 2000;
const SAG_ZEIGT_MS = 3500;
const SAG_ZEIGT_MAX_MS = 9000;
// Gesten zu zweit (Frontend: pages/Partykeller/zuzweit.js): fragen, der andere macht mit. Knutschflecken bleiben.
const KABINE_MS = 2000; // Karaoke: höchstens ein neues Lied je Person in dieser Zeit
const KABINE_VORLAUF_MS = 1500; // so viel Zeit haben die Browser, das Video zu laden, bevor es losgeht
const KABINE_ENDE_AB_MS = 20000; // „Lied zu Ende“ glaubt der Server erst danach
const SIGNAL_MAX = 20000; // so lang darf eine Nachricht zum Verbinden des Sprachchats höchstens sein (Zeichen)
const ZWEI = ["umarmen", "five", "kuss", "klaps"];
// Trichter (seit 27.11.2026): den trinkt man nur zu zweit — einer hält, einer trinkt. So nah muss jemand stehen.
const TRICHTER_NAH = 3;
const ZWEI_NAH = 3.2;
const ZWEI_MS = 2500;
const ZWEI_FRAGE_MS = 8000;
const KUSS_MAX = 5;
// Armdrücken am Stehtisch am Ende der Bar (Frontend: pages/Partykeller/arm.js ARM — am Tresen selbst stehen die
// Hocker im Weg): x/z = Tischmitte, ab = halber Abstand der
// beiden, die sich gegenüberstehen (Seite 0 bei −z schaut nach +z). Regeln: armdruecken.js
const ARM = { x: 15.3, z: 5.0, ab: 0.9, nah: 4.5 };
// Chips (im Sitzen): jeder Griff macht dicker, es klingt ab wie der Rausch — beim Tanzen dreimal so schnell
const BAUCH_MAX = 6;
const BAUCH_MS = 120 * 1000; // so lange dauert eine Stufe (ohne Tanzen)
const BAUCH_TANZ = 3;
const CHIP = 0.5;
const ESS_MS = 1100;
// Einschlafen: wer so betrunken auf einem Sofa sitzt, schläft — und kommt nicht hoch, bis der Rausch darunter fällt.
// Den Schlafenden kann man das Gesicht anmalen (höchstens MAL_MAX Motive, jedes nur einmal; Frontend: bar.js MOTIVE).
const SCHLAF_AB = 5;
const MAL_MAX = 3;
const MOTIVE = 6;
const MAL_MS = 1500;
const MAL_NAH = 4;

/** Bauch zur Zeit t (Kommazahl, 0 = normal). b: { stufe, seit, schnell } — schnell: es wird gerade getanzt. */
function bauchJetzt(b, t) {
  return b ? Math.max(0, b.stufe - (Math.max(0, t - b.seit) / BAUCH_MS) * (b.schnell ? BAUCH_TANZ : 1)) : 0;
}
// Leuchtstäbe in den Händen: 0 = keine, 1 … STAB_MAX = Farbe (Frontend: pages/Partykeller/staebe.js STAEBE)
const STAB_MAX = 9;
// Party-Sachen, die es nur im Partykeller gibt (Frontend: pages/Partykeller/teile.js TEILE — Zahl der Stücke je Platz
// gleich halten): 0 = nichts, sonst die Nummer des Stücks. ding = Sache in der linken Hand (Wunderkerze, Tröte …),
// dann Kleidung (Brille, Kopf, Hals, Arm) und die Spaßteile (Brust, Wäsche, unten, Po, Kostüm, Flitzer).
// chef: Kleidung, die nur der Betreiber der Seite trägt (TEILE_NUR_ADMIN) — bei allen anderen wird der Platz zu 0.
// (seit 29.11.2026 dazu: zwei Brillen, vier Kopfstücke, Fliege und Krawatte, Armreifen, der Platz „ruecken“ —
// alles aus dem Laden für Kronkorken, TEILE_LADEN)
// (seit dem Abend des 29.11.2026 dazu: haare — lange Haare in fünf Farben, für alle)
// (Runde 53: Augenklappe, Bandana, Kopfhörer, drei Andenken, zwei Saison-Mützen, zwei Schwänze, fünf Frisuren)
// (Runde 59: schulter — Tiere vom Preisschalter im Casino, nur wer es dort gekauft hat: casino.js teilePruefen)
// (Runde 70: ding 17 = Pistole des Türstehers — nur über das Geheimnis „Polizei“, PISTOLE unten)
// (Runde 72: haare 11 = „Lange Haare“ ohne eigene Farbe — die alten 1–5 wählt die Seite nicht mehr, durchgelassen werden sie
// weiter: Browser mit altem Stand schicken sie noch)
const TEILE = { ding: 17, brille: 6, kopf: 18, hals: 7, arm: 2, brust: 2, waesche: 2, unten: 1, po: 1, kostuem: 1, flitzer: 1, chef: 3, abzeichen: 1, ganz: 2, ruecken: 5, haare: 11, schulter: 5 };
// Kleidung (Runde 53; Frontend: teile.js — Plätze und Zahl gleich halten). haarfarbe und bart für alle, der Rest aus dem
// Laden (TEILE_LADEN).
const TEILE_KLEIDUNG = { haarfarbe: 9, bart: 3, gesicht: 5, ohr: 5, oberteil: 12, jacke: 3, handschuhe: 3, schmuck: 3, tattoo: 2, guertel: 3, fluegel: 5, beine: 6, struempfe: 2, schuhe: 11 };
Object.assign(TEILE, TEILE_KLEIDUNG);
// Geschenke vom Betreiber (Runde 69, geschenke.js; Frontend: teile.js GESCHENKE — gleich halten): den Platz „geschenk“
// trägt nur, wer das Stück vom Betreiber bekommen hat (p.geschenke) — und der Betreiber selbst. Zu kaufen gibt es sie nie.
const TEILE_GESCHENK = geschenkRegeln.GESCHENKE;
// (Runde 75) Grund, den der Betreiber beim Schenken dazuschreiben kann (Zeichen), und wie lange „Danke sagen“ danach geht
const GRUND_MAX = 140;
const DANK_MS = 10 * 60_000;
Object.assign(TEILE, { geschenk: Object.keys(TEILE_GESCHENK).length });
// Andenken (Runde 53, GEHEIMNIS): Kopfstücke, die man nicht kaufen kann — wer einen Einsatz dieser Art im Saal erlebt,
// bekommt das Stück (p.andenken; mit Konto für immer: andenken.js). Frontend: teile.js ANDENKEN — gleich halten.
const TEILE_ANDENKEN = { kopf: { 12: "feuerwehr", 13: "sanitaeter", 14: "polizei" } };
// (Runde 74: abzeichen — das Abzeichen am Namensschild des Betreibers, 0 = rot, 1 = Schatten)
// (Runde 75: ganz — Ganzkörper-Skin des Betreibers, 1 = Höllenfürst, seit Runde 76 2 = Bass-Titan; ersetzt an der Figur alle Kleidung)
const TEILE_NUR_ADMIN = new Set(["chef", "abzeichen", "ganz"]);
// Stücke nur mit VIP-Pass (seit 26.11.2026): ab dieser Nummer je Platz (Frontend: teile.js AB_VIP — gleich halten).
// ding: Sektflasche, goldenes Mikrofon, Geldfächer, Peitsche, Handschellen; brille: goldene Sonnenbrille; kopf: Krone; hals: Goldkette.
// Seit Runde 67 (Nutzer 2.12.2026) auch die Spaßteile ganz: brust (Brüste, mit Nippel-Quasten), unten (Pimmel zum
// Ankleben), kostuem (aufblasbares Pimmel-Kostüm) — der ganze Platz ab Nummer 1.
const TEILE_AB_VIP = { ding: 9, brille: 3, kopf: 4, hals: 4, brust: 1, unten: 1, kostuem: 1 };
// Gewinne aus dem Greifautomaten (Runde 38; Frontend: teile.js GEWINN): Kuscheltiere für die Hand — für jeden, nicht nur
// mit Pass, aber nur, wer eins gezogen hat (p.genommen wie bei DING_ORT).
const TEILE_GEWINN = new Set([14, 15, 16]);
// Stücke aus dem Laden (Kronkorken, laden/katalogPartykeller.js; Frontend: teile.js LADEN — gleich halten): tragen darf
// sie, wer den Artikel besitzt (p.besitz, beim Betreten und bei jeder Änderung der Sachen frisch vom Laden geholt) — oder
// der Betreiber. VIP-Stücke sind sie nicht, auch wenn ihre Nummer über TEILE_AB_VIP liegt.
const TEILE_LADEN = {
  brille: { 4: "pk-brille-herz", 5: "pk-brille-stern", 6: "pk-brille-augenklappe" },
  kopf: { 6: "pk-kopf-cowboyhut", 7: "pk-kopf-teufelshoerner", 8: "pk-kopf-heiligenschein", 9: "pk-kopf-sombrero", 10: "pk-kopf-bandana", 11: "pk-kopf-kopfhoerer", 15: "pk-kopf-weihnachtsmuetze", 16: "pk-kopf-kuerbis" },
  hals: { 5: "pk-hals-fliege", 6: "pk-hals-krawatte" },
  arm: { 2: "pk-arm-armreifen" },
  ruecken: { 1: "pk-ruecken-umhang", 2: "pk-ruecken-teufelsschwanz", 3: "pk-ruecken-katzenschwanz", 4: "pk-ruecken-fuchsschwanz" },
  // Kleidung (Runde 53) — Hoodie mit Kapuze auf und ab: EIN Artikel
  gesicht: { 1: "pk-gesicht-glitzer", 2: "pk-gesicht-neon", 3: "pk-gesicht-sterne", 4: "pk-gesicht-herz", 5: "pk-gesicht-tiger" },
  ohr: { 1: "pk-ohr-creolen", 2: "pk-ohr-diamant", 3: "pk-ohr-nasenring", 4: "pk-ohr-augenbraue", 5: "pk-ohr-lippe" },
  oberteil: { 1: "pk-oberteil-hawaii", 2: "pk-oberteil-pailletten", 3: "pk-oberteil-hoodie", 4: "pk-oberteil-hoodie", 5: "pk-oberteil-tanktop", 6: "pk-oberteil-netzshirt", 7: "pk-oberteil-weste", 8: "pk-oberteil-ringelshirt", 9: "pk-oberteil-herz-links", 10: "pk-oberteil-herz-rechts", 11: "pk-oberteil-pfeil-rechts", 12: "pk-oberteil-pfeil-links" },
  jacke: { 1: "pk-jacke-leder", 2: "pk-jacke-bomber", 3: "pk-jacke-smoking" },
  handschuhe: { 1: "pk-handschuhe-leder", 2: "pk-handschuhe-neon", 3: "pk-handschuhe-gala" },
  schmuck: { 1: "pk-schmuck-ringe", 2: "pk-schmuck-uhr", 3: "pk-schmuck-handkette" },
  tattoo: { 1: "pk-tattoo-rosen", 2: "pk-tattoo-tribal" },
  guertel: { 1: "pk-guertel-cowboy", 2: "pk-guertel-nieten", 3: "pk-guertel-bauchtasche" },
  fluegel: { 1: "pk-fluegel-engel", 2: "pk-fluegel-fledermaus", 3: "pk-fluegel-fee", 4: "pk-fluegel-rucksack" },
  beine: { 1: "pk-beine-jeans", 2: "pk-beine-jogginghose", 3: "pk-beine-lederhose", 4: "pk-beine-hotpants", 5: "pk-beine-badeshorts", 6: "pk-beine-anzughose" },
  struempfe: { 1: "pk-struempfe-netz", 2: "pk-struempfe-streifen" },
  schuhe: { 1: "pk-schuhe-sneaker-weiss", 2: "pk-schuhe-sneaker-schwarz", 3: "pk-schuhe-sneaker-neon", 4: "pk-schuhe-plateau", 5: "pk-schuhe-gogo", 6: "pk-schuhe-heels-rot", 7: "pk-schuhe-heels-schwarz", 8: "pk-schuhe-cowboy", 9: "pk-schuhe-stulpen", 10: "pk-schuhe-lack", 11: "pk-schuhe-flipflops" },
};
// Effekte (Runde 53, Frontend: teile.js — Plätze und Zahl gleich halten): Lichtspuren, Glitzer beim Sprung, Herzen beim
// Küsschen, Farbe des Namensschilds, Aura. Je Platz EIN Laden-Artikel für alle Farben; er ist im VIP-Pass enthalten
// (TEILE_LADEN_VIP: wer den Pass hat, trägt ihn ohne Kauf), sonst für Kronkorken oder Geld zu haben.
const TEILE_EFFEKTE = { spur: 5, glitzer: 4, herzen: 5, namensfarbe: 6, aura: 5 };
Object.assign(TEILE, TEILE_EFFEKTE);
const EFFEKT_ARTIKEL = { spur: "pk-effekt-spuren", glitzer: "pk-effekt-glitzer", herzen: "pk-effekt-herzen", namensfarbe: "pk-effekt-name", aura: "pk-effekt-aura" };
for (const [platz, id] of Object.entries(EFFEKT_ARTIKEL)) TEILE_LADEN[platz] = Object.fromEntries(Array.from({ length: TEILE_EFFEKTE[platz] }, (_, i) => [i + 1, id]));
// Laden-Stücke, die der VIP-Pass einschließt (laden/katalogPartykeller.js vip: true — der Test vergleicht)
// (Runde 53 dazu: die Saison-Mützen und die Partner-Shirts — Nutzer: „VIP oder kaufbar per Echtgeld oder mit den Kronkorken“)
const TEILE_LADEN_VIP = new Set([...Object.values(EFFEKT_ARTIKEL), "pk-kopf-weihnachtsmuetze", "pk-kopf-kuerbis", "pk-oberteil-herz-links", "pk-oberteil-herz-rechts", "pk-oberteil-pfeil-rechts", "pk-oberteil-pfeil-links"]);
const DING_MS = 2500; // die Sache in der Hand benutzen (Tröte, Konfetti-Kanone): nicht im Dauerfeuer
// Sachen für die Hand, die es in keiner Auswahl gibt — nur an ihrem Ort (seit 27.11.2026, Wunsch des Nutzers: „special
// Sachen, die man nur hat, wenn man den Ort dafür betritt“): die Kippe am Aschenbecher im Hof, Peitsche und
// Handschellen am Gestell im roten Zimmer (Frontend: teile.js DING_ORT, Lage wie scene/aussen3d.js und vipRaeume.js).
// Wer sie dort genommen hat, darf sie tragen (p.genommen) — ein Browser kann sie sich sonst nicht selbst geben.
const DING_ORT = {
  8: { name: "Kippe", x: -22.4, z: 11.6, nah: 3.5, e: 0 },
  12: { name: "Peitsche", x: -22.4, z: -6.0, nah: 2.6, e: 2 },
  13: { name: "Handschellen", x: -22.4, z: -6.0, nah: 2.6, e: 2 },
};
// Kopf-Stücke vom Ort (seit 27.11.2026, Nutzer: „Ledermaske für den BDSM-Raum“): die Ledermaske hängt neben dem
// Gestell im roten Zimmer (Frontend: teile.js KOPF_ORT, Haken in scene/vipRaeume.js). Wie bei DING_ORT: tragen darf sie
// nur, wer sie dort aufgesetzt hat (p.maske), gemerkt wird sie nie. Am Haken setzt man sie auch wieder ab.
const KOPF_ORT = {
  5: { name: "Ledermaske", x: -21.3, z: -6.0, nah: 2.6, e: 2 },
};
// Andreaskreuz im roten Zimmer (seit 27.11.2026, Nutzer: „sich am Andreaskreuz festmachen können“; Frontend: ebenen.js
// KREUZ — gleich halten): eine Person steht mit dem Rücken daran, Arme und Beine in den Manschetten. E macht fest,
// eine Lauftaste los. Wer davor steht, blickt sie an (r = 0: zur Tür des Zimmers hin, +z).
const KREUZ = { x: -22.4, z: -12.98, nah: 2.6, ab: { x: -22.4, z: -11.8 } };
// Rotes Zimmer (seit 27.11.2026): eine Person liegt auf dem Bett (Frontend: ebenen.js VIP_RAEUME.bett — Mitte gleich
// halten). Mit Handschellen kann man sie fragen, ob sie sich ans Bett fesseln lässt; gefesselt kommt sie erst wieder
// hoch, wenn sie sich losrüttelt (RUETTELN-mal Leertaste), wer sie gefesselt hat, sie losmacht oder FESSEL_MS vorbei sind.
// (seit 27.11.2026 ein 3 × 3 m großes Bett: Mitte −24,74 | −9,7)
const BETT = { x: -24.74, z: -9.7, nah: 3.0, ab: { x: -22.6, z: -9.7 } };
const FESSEL_MS = 60 * 1000;
const RUETTELN = 8;
const RUETTEL_MS = 120; // schneller zählt ein Ruck nicht
// Peitsche (F): trifft, wer vor einem steht — er zuckt zusammen. Öfter als die anderen Sachen (ein Hieb ist kurz).
const PEITSCHE = { nah: 2.4, ms: 1200 };
// Einsätze (seit 27.11.2026; Abläufe im Browser: Frontend einsatz.js — die Dauern gleich halten):
//   Razzia: nur der Betreiber, so lange läuft sie (RAZZIA_T.ende);
//   Security: wer den VIP-Pass oder einen Pass vom Betreiber hat (und der Betreiber) ruft sie auf jemanden im Saal, der
//   wird hinausgetragen und auf die Straße geworfen. Nicht auf den Betreiber, nicht im Dauerfeuer (je Rufer und je Ziel).
// (seit Runde 36: Zwischensequenz mit Teleport, 2 Minuten Tanzen — Frontend RAZZIA_T.ende; die Musik läuft beim
// Enthüllen weiter: RAZZIA_T.enthuellen[0])
const RAZZIA_MS = 147600;
const RAZZIA_MUSIK_MS = 18000;
// Derselbe Einsatz in zwei weiteren Arten (seit 29.11.2026, Geheimnisse — Idee des Nutzers: „mit Zigarette etwas
// anzünden → Feuerwehr kommt, und es sind auch Stripper; dasselbe mit Krankenwagen und Krankenschwester“). Ablauf wie
// die Razzia (Frontend einsatz.js), nur Wagen und Uniformen anders (scene/einsatz3d.js, scene/uniform.js).
//   feuerwehr:  mit der Kippe in der Hand an einem Sofa der Sitzecken im Saal F drücken → es brennt (pk:partyfx feuer),
//               FEUER_VOR_MS später rückt die Feuerwehr an
//   sanitaeter: wer sich oben auf der VIP-Empore gegen das lose Stück Geländer lehnt (LOSE), stürzt in den Saal und
//               bleibt liegen → SANI_VOR_MS nach dem Aufprall kommt der Krankenwagen. Seit 30.11.2026 (Nutzer: „betrinken
//               schafft man zu einfach … irgendwo von der VIP-Brücke runterfallen, ganz besonderer Ort → dadurch ist es
//               ein VIP-only-Event“); bis dahin kippte um, wer sich bis 5,5 betrank. Seit dem Abend desselben Tags liegt
//               die Stelle nicht mehr an der Brücke, sondern hinten an der Empore über der Bar (Nutzer: „nach dem
//               Hochgehen der Treppe direkt ganz hinten links neben der Bühne“). Hinauf kommt nur, wer den VIP-Pass
//               oder einen Pass vom Betreiber hat (und der Betreiber).
// Zwischen zwei Einsätzen dieser Art liegt EINSATZ_PAUSE_MS (die Razzia des Betreibers zählt mit).
const EINSATZ_ARTEN = ["polizei", "feuerwehr", "sanitaeter"];
const FEUER_VOR_MS = 9000;
const SANI_VOR_MS = 5000;
// Das lose Stück im hinteren Geländer der Empore über der Bar, an der Ecke zum Saal (Frontend absturz.js LOSE — gleich
// halten, der Test vergleicht): zwischen zwei Pfosten von x0 bis x1; davor steht man mit der Mitte des Blobs bei
// z = kante (hinterer Rand der Empore, aussen.js OBEN[2]). nah: so viel Spielraum, weil der Ort des Browsers ein paar
// Zehntelsekunden alt sein kann.
// Der Sturz dauert ABSTURZ_MS; man landet bei z = landung im Saal (Ebene 0), gerade unter der Stelle — zwischen dem
// Ende der Bar und dem rechten Gogo-Käfig. (Bis zum Abend des 30.11.2026 lag die Stelle an der Brücke über dem Eingang:
// x 9,77–11,01, kante 11,5, landung 10,1.) blick: wohin man unten schaut (zur Tanzfläche — nicht unter die Empore).
const LOSE = { x0: 13.48, x1: 14.74, kante: -6.9, nah: 0.45, landung: -8.3, blick: -0.78 };
const ABSTURZ_MS = 1150;
const EINSATZ_PAUSE_MS = 30 * 60 * 1000; // (Nutzer 29.11.2026, abends: „zwischen diesen Events 30 min Pause“)
//   polizei auch als Geheimnis (Runde 70, 3.12.2026 — Nutzer: „den Security Guard mit den Handschellen aus dem roten
//               Raum fesseln und dann seine Waffe entnehmen und ein mal schießen -> Polizei kommt“): mit den
//               Handschellen in der Hand am Türsteher E → er steht mit den Händen auf dem Rücken da (room.tuerFessel,
//               die Handschellen bleiben an ihm); noch einmal E → man zieht ihm die Pistole aus dem Holster (PISTOLE, nur
//               so zu bekommen, nie gemerkt); F → EIN Schuss in die Luft, SCHUSS_VOR_MS später kommt die Polizei (derselbe
//               Einsatz wie die Razzia des Betreibers, samt Andenken). Wenn sie hereinstürmt, ist der Türsteher frei und
//               die Pistole weg. Schießt niemand, befreit er sich nach TUER_FESSEL_MS selbst und nimmt sie zurück.
const PISTOLE = 17;
const TUER_FESSEL_MS = 2 * 60 * 1000;
const SCHUSS_VOR_MS = 6000;
// so lange nach dem Start des Einsatzes stürmen die Polizisten herein (Frontend einsatz.js RAZZIA_T.sturm[0] — der Test
// vergleicht): dann ist der Türsteher wieder frei und die Pistole weg
const TUER_FREI_NACH_MS = 8000;
// Ohne Polizei (Pause zwischen Einsätzen, Verstecken läuft): nach dem Schuss so lange, dann befreit er sich
const TUER_FREI_OHNE_MS = 15000;
const SCHUSS_ZUCK = 12; // wer so nah (Meter, gleiche Ebene) beim Schuss steht, zuckt zusammen
// Brennbar: die beiden Sofas jeder Sitzecke an der linken Saalwand (Frontend moebel.js SAAL_ECKEN, scene/saal.js)
const BRENNBAR = [-6.6, -0.4, 5.8].flatMap((z) => [{ x: -19.3, z }, { x: -17.0, z: z - 2.2 }]);
const BRENNBAR_NAH = 2.4;
// Achterbahn (seit 27.11.2026, Ablauf vom Nutzer): Tanzfläche und DJ-Bühne fahren als Zug durch ein Tor hinter dem DJ
// hinaus, über eine Schiene durch die Stadt (seit Runde 38: Kettenlift, Absturz, Lava-Höhle, Unterwasser, Weltraum;
// seit 27.11.2026 schneller und länger: Schrauben-Serie, Trichter, Airtime-Hügel — zweieinhalb Minuten auf der
// Schiene) und kommen durch die Dachluke zurück. party.flug mit
// bahn: true; so lange nach dem Start beginnt das Sinken durch die Luke (Frontend: achterbahn.js bahnDauer().runter —
// gleich halten, prüft dort __tests__/achterbahn.test.js), danach dauert es noch FLUG_ENDE_MS wie bei „Dach auf“.
const BAHN_RUNTER_MS = 165090; // (Runde 49: 165,1 s — Weltraum und Unterwasser ohne Bremsen, Weltraum eine Runde um die Erde)
// Kippboden (26.11.2026, Wunsch des Nutzers): die Tanzfläche fährt 0,8 m aus dem Boden und kippt eine halbe Minute in
// alle Richtungen. party.flug mit kipp: Zufallszahl 1…999 für das Muster; das Ganze dauert KIPP_MS (Frontend:
// kippen.js KIPP.sek — gleich halten, prüft dort __tests__/kippen.test.js). Für alles, was „läuft gerade ein Flug?“
// fragt, steht runter so, dass es genau mit KIPP_MS endet.
const KIPP_MS = 41000;
// Illusionswürfel (Runde 61, 2.12.2026, Wunsch des Nutzers): um Tanzfläche und DJ-Bühne schließt sich ein Kasten aus
// Bildschirmen, innen läuft eine Welt (Tiefsee, Weltraum …). party.wuerfel = { ab, bis (null: noch zu), welt (−1:
// Automatik, sonst Nummer), weltAb (wann umgestellt), vor (Welt davor, zum Überblenden), start (erste Welt der
// Automatik) }. Den Ablauf rechnet jeder Browser aus der Zeit (Frontend: wuerfel.js WUERFEL_ZEIT, WELTEN, WUERFEL —
// gleich halten, prüft dort __tests__/wuerfel.test.js).
const WUERFEL_ZU_MS = 7000; // so lange nach dem Start ist er dicht
const WUERFEL_AUF_MS = partyRaum.WUERFEL_AUF_MS; // so lange dauert das Öffnen
const WUERFEL_FRUEH_MS = 12000; // frühestens dann lässt er sich wieder öffnen
const WUERFEL_MAX_MS = partyRaum.WUERFEL_MAX_MS; // sonst öffnet er sich von selbst
const WUERFEL_WECHSEL_MS = 36000; // Automatik: alle so viele ms eine neue Welt
const WUERFEL_PAUSE_MS = 20000; // nach dem Öffnen: Pause bis zum nächsten
const WUERFEL_WELTEN = 5;
const WUERFEL = { x0: -7.6, x1: 7.6, z0: -13.3, z1: 3.5 };
// Rutsche von der Dachterrasse in den Pool (Runde 37): wo man oben steht (und wie nah), wo man landet, wie lange die
// Fahrt dauert (Frontend: rutsche.js RUTSCHE und rutscheDauer() — gleich halten, prüft __tests__/rutsche.test.js)
// Mechanischer Bulle im Spaßraum (Runde 37; Frontend bulle.js BULLE — x, z, matte, nah gleich halten): so lange zählt
// ein Ritt höchstens, so viele Bestzeiten stehen an der Tafel
const BULLE = { x: -29.5, z: -7.5, matte: 2.6, nah: 3.4, maxS: 600, best: 5 };
// Hau den Lukas (seit 27.11.2026, Frontend lukas.js LUKAS/lukasKraft — gleich halten): Schlagfläche, Stehplatz, Reichweite,
// Plätze auf der Tafel, Ruhe des Kraftmessers nach einem Schlag, ab welcher Kraft die Glocke klingelt; spaet: so weit
// zurück glaubt der Server einen Schlag (der Browser sagt, wann er zugeschlagen hat — Verzögerung im Netz)
// (seit Runde 73 an der linken Wand vor der zweiten Dartscheibe, der Turm zur Wand; blick: Blickrichtung r mit dem Hammer,
// −π/2 = zur Wand — vorher frei vorn rechts vor den Flippern mit r = π)
const LUKAS = { x: -37.03, z: -3.1, blick: -Math.PI / 2, steh: { x: -35.09, z: -3.04 }, nah: 2.4, best: 8, pauseMs: 1800, glocke: 99, spaet: 450 };
/** Kraftmesser (Frontend lukas.js lukasKraft — gleich halten): pendelt dreieckig 0…100, 0,9–1,3 s je Schwingung. */
function lukasKraft(ms, seed) {
  if (!(ms >= 0)) return 0;
  const p = 900 + (Math.abs(Math.round(seed)) % 5) * 100;
  const ph = (ms % p) / p;
  const tri = 1 - Math.abs(2 * ph - 1);
  return Math.round(100 * Math.pow(tri, 1.6));
}
// Spiele im Spaßraum (Runde 38; Frontend spassSpiele.js DARTS, GREIFER, KICKER gleich halten — prüft dort
// __tests__/spassSpiele.test.js). Darts: Stehplatz an der Wurflinie je Scheibe; man darf werfen, wenn man dort steht
// (wie beim Bierpong ohne Anmelden), eine Runde sind drei Pfeile, wer gerade wirft, hat die Scheibe DARTS_FREI_MS lang.
// Greifautomat und Kicker: man tritt davor bzw. an eine Seite und steht dann fest (p.geraet), bis man geht.
const DARTS = [{ x: -34.2, z: -9.6 }, { x: -34.2, z: -5.6 }];
const DARTS_NAH = 1.3;
const DART_MS = 650; // so oft darf man werfen
const DARTS_FREI_MS = 25 * 1000; // so lange gehört eine angefangene Runde dem, der wirft
const DARTS_BEST = 5;
const GREIFER = { x: -36.95, z: -11.25, nah: 2.2 }; // Stehplatz vor dem Automaten (Blick nach hinten, −z)
// Kicker: Tischmitte; gespielt wird wie an einem echten Tisch von den Längsseiten (Seite 0 steht bei −z, Seite 1 bei +z)
const KICKER = { x: -24.6, z: -10.0, steh: 2.1, nah: 3.8 };
const KICKER_MS = 33;
// Flipper (Runde 39): drei Automaten an der rechten Wand; gespielt wird im Browser (Frontend flipper.js), der Server
// weiß, wer an welchem Gerät steht, reicht Kugel und Klappen an die anderen weiter und führt die Bestenliste. Eine
// gemeldete Punktzahl muss zur Spielzeit passen (höchstens FLIPPER.jeSek Punkte je Sekunde, dazu ein Sockel).
// Stehplatz vor jedem Gerät (Blick nach +x zur Wand) — Frontend spassSpiele.js FLIPPER gleich halten.
const FLIPPER = { orte: [{ x: -22.6, z: -6.4 }, { x: -22.6, z: -4.6 }, { x: -22.6, z: -2.8 }], nah: 1.8, best: 5, jeSek: 2500, sockel: 3000 };
const SPASS_NEIN = "Der Spaßraum ist nur mit VIP-Pass — den gibt es im Menü (M) unter „VIP“.";
const RUTSCHE = { start: { x: -7.2, z: 5.85 }, nah: 2.4, landung: { x: -37.1, z: 6.3 }, ms: 11860 };
// (wurfMs: ab da fliegt die Person — der Server stellt sie dann ans Ende der Straße, raus; Frontend einsatz.js
// SECURITY_T.wurf und RAUSWURF_ZIEL)
const SECURITY = { ms: 8100, rufMs: 90 * 1000, zielMs: 60 * 1000, wurfMs: 7000, raus: { x: -17.5, z: 17.6 } };
// Hinfallen (Ausrutschen in einer Pfütze — der eigene Browser merkt es): an alle weiterreichen, nicht öfter als so
const FALL_MS = 1500;
// Springen (Leertaste): frühestens so lange nach dem letzten Absprung. Schwebt die Tanzfläche über dem Dach, ist der
// Sprung „leicht“ (wenig Schwerkraft) — die Bahn rechnet jeder Browser selbst (Frontend: scene/saalSzene.js SPRUNG).
const SPRUNG_MS = 300;
// Hüpfburg im Hof (Runde 71, Nutzer: „Hüpfburg … wirklich bouncy“): Mit Schwung (Leertaste) hüpft man von Mal zu Mal
// höher; die Höhe jedes Hüpfers über der Grundhöhe meldet der eigene Browser (pk:huepf), der Server reicht sie weiter.
// Polster wie HUEPFBURG in Frontend/src/pages/Partykeller/huepfburg.js (Test vergleicht), mit etwas Rand für Verzug;
// max wie HUEPFEN.max dort. Nicht öfter als alle ms (ein Hüpfer dauert mindestens 0,8 s).
const HUEPFBURG = { x0: -42.2, x1: -36.2, z0: 14.6, z1: 19.0, rand: 0.6, max: 4.5, ms: 250 };
// Fotobox (Runde 69, pk:foto): Kabine wie FOTOBOX in Frontend/src/pages/Partykeller/fotobox.js (x ± breit/2, z0…z1);
// ein Ablauf dauert dort FOTO_S ≈ 9,1 s — so lange löst dieselbe Person nicht noch einmal für die Fotowand aus
const FOTO_KABINE = { x0: -15.2, x1: -11.2, z0: 11.4, z1: 13.85 };
const FOTO_PAUSE_MS = 9000;
// Gogo-Käfige bei „Dach auf“: ab so lange nach dem Auslösen gelten sie als abgehoben (dann ist das Dach offen und die
// Tanzfläche hebt ab — Frontend: flug.js FLUG.steigen[0])
const KAEFIG_AB_MS = 8000;
// Events, die nur der Betreiber der Seite auslöst — oder wer von ihm einen Pass bekommen hat (pk:event): die Abfahrt
// in die Halle unter dem Keller (dieselbe Zeitleiste wie „Dach auf“, nur nach unten), Lichtgewitter und Überladung.
const GEWITTER_MS = 12 * 1000; // frühestens so lange nach dem letzten Lichtgewitter
const UEBERLADUNG_MS = 30 * 1000;
// Flieger (seit 27.11.2026): drei Jets ziehen knapp über das Dach — frühestens so lange nach dem letzten Überflug
const FLIEGER_MS = 20 * 1000;
// Events der Runde 45 (seit 27.11.2026): Dauer (Frontend tornado.js TORNADO.dauer, flut.js FLUT_DAUER, ufo.js UFO.ende —
// gleich halten) und Pause danach. Die Tanzfläche (Frontend technik.js TANZFLAECHE) für den Gast, den das Ufo holt.
const TORNADO_MS = 13 * 1000;
const FLUT_MS = 64 * 1000;
const UFO_MS = 31 * 1000;
const EVENT_PAUSE_MS = 20 * 1000;
const TANZ_FLAECHE = { x0: -6.5, x1: 6.5, z0: -7.6, z1: 2.8 };
// Druckwelle (seit 27.11.2026): Event für die Halle unten — der Kern bricht aus. Nur, solange die Tanzfläche unten ist.
const DRUCKWELLE_MS = 15 * 1000;
// Geheimnisse (seit 27.11.2026): Wer in der Nähe einer der drei Figuren das Richtige SAGT, bekommt eine Reaktion,
// die alle sehen. Nirgends im Spiel erklärt — das sollen die Leute selbst finden.
//   bar     an der Bar etwas mit „tanz“ sagen           → der Barkeeper tanzt ein paar Sekunden
//   tuer    den Türsteher beleidigen                    → er wirft einen raus (ans Ende der Straße)
//   doener  am Döner „mit alles“ / „mit scharf“ sagen    → der Dönermann antwortet
// (Orte wie im Frontend: aussen.js STEHER, DOENER; die Bar ist BAR_ZONE.)
const GEHEIM = {
  ms: 20 * 1000, // frühestens so lange nach dem letzten Mal (je Figur)
  tuer: { x: 2.4, z: 15.15, nah: 4.5, wort: /glatze|h(ä|ae)sslich|opa|schwach|lass mich|du (bist|siehst)|arsch|idiot|lappen/i },
  bar: { wort: /tanz|dance/i },
  doener: { nah: 4, wort: /mit alle[sm]|mit scharf|ohne zwiebel/i },
  // Weitere (seit dem zweiten Durchgang am 27.11.2026):
  //   hausdrink  fünf Bestellungen hintereinander: Kurzer, Kurzer, Cocktail OBEN an der Dachbar, Kurzer, Bier — statt
  //              des Biers kommt der Hausdrink; wer ihn trinkt, leuchtet eine Weile. (Bis 27.11.2026 waren es nur
  //              Bier, Cocktail, Kurzer — dem Nutzer „zu easy“. Der Abstecher aufs Dach macht es ohne Wissen unfindbar.)
  //   kippe      dem Türsteher eine Kippe bringen (in der Hand, E) → er geht eine halbe Minute tanzen
  //   kugel      mit der Konfetti-Kanone nach oben auf die Discokugel schießen → Spiegelregen
  //   kaugummi   am Automaten auf der Straße ziehen → Kaugummiblase
  //   prost      „Prost“ sagen → alle in der Nähe mit Glas heben es
  // („dach:“ = an der kleinen Bar auf der Dachterrasse bestellt; ohne = an der Bar im Saal)
  hausdrink: ["kurzer", "kurzer", "dach:cocktail", "kurzer", "bier"],
  glanzMs: 20 * 1000,
  tanzMs: 30 * 1000,
  kippeMs: 60 * 1000,
  kugel: { x: 0, z: -2.4, nah: 9, hoch: 0.3, ms: 20 * 1000 }, // Discokugel über der Mitte der Tanzfläche; so steil muss man zielen
  kaugummi: { x: -9.6, z: 14.9, nah: 3.5, ms: 5000 },
  prost: { wort: /prost|cheers|stößchen|stoesschen/i, nah: 6 },
  // (seit 27.11.2026, Idee des Nutzers) wer sich mit Chips voll gefressen hat, den tragen die Security nicht hinaus —
  // sie rollen ihn: ab so viel Bauch (von BAUCH_MAX) beim Rufen
  rollen: { bauch: 4.5 },
};
// Automaten im VIP-Raum auf der linken Empore (seit 27.11.2026; Frontend: ebenen.js VIP_RAEUME.automaten — Orte gleich
// halten): drei Walzen mit je `zeichen` Bildern. Gezogen wird aus der Nähe, höchstens alle `ms` je Person.
// (seit dem 27.11.2026 im eigenen Automatenraum des Anbaus an der linken Hauswand, an dessen Rückwand)
// (nah 5: aus dem ganzen Raum, auch von der Tür aus)
// (seit Runde 59, 30.11.2026: acht Automaten in einer Reihe im Casino an der Wand zum Hof — casino.js AUTOMATEN; ein
// Zug kostet Jetons, der Jackpot gilt für drei Siebener)
const AUTOMAT = { zeichen: casinoRegeln.AUTOMATEN.zeichen, ms: casinoRegeln.AUTOMATEN.ms, nah: casinoRegeln.AUTOMATEN.nah, orte: casinoRegeln.AUTOMATEN.orte };
const UEBERLADUNG_VORLAUF_MS = 700; // so viel später geht bei allen zugleich das Licht aus
/**
 * Beliebige Eingabe → sauberer Satz Party-Sachen (alle Plätze, unbekannte Nummern werden 0). admin: darf auch die
 * Betreiber-Kleidung tragen; vip: darf die VIP-Stücke tragen (der Betreiber auch).
 */
// andenken: Set der Andenken, die die Person hat (TEILE_ANDENKEN — nur die darf sie tragen; der Betreiber alle)
// monate: Monate mit VIP-Pass (treue.js TEILE_TREUE — Treue-Stücke gibt es erst ab ihrem Monat und nur mit laufendem Pass)
// geschenke: Set der Geschenke vom Betreiber, die die Person hat (TEILE_GESCHENK — Runde 69; der Betreiber alle)
function sauberTeile(roh, admin = false, vip = false, besitz = null, andenken = null, monate = 0, geschenke = null) {
  const r = roh && typeof roh === "object" ? roh : {};
  const aus = {};
  for (const [platz, max] of Object.entries(TEILE)) {
    const nr = Number.isInteger(r[platz]) && r[platz] >= 0 && r[platz] <= max && (admin || !TEILE_NUR_ADMIN.has(platz)) ? r[platz] : 0;
    if (platz === "geschenk") {
      aus[platz] = nr && (admin || geschenke?.has?.(TEILE_GESCHENK[nr])) ? nr : 0;
      continue;
    }
    const treueAb = treue.treueAb(platz, nr);
    if (treueAb) {
      aus[platz] = admin || (vip && monate >= treueAb) ? nr : 0;
      continue;
    }
    const andenkenNr = TEILE_ANDENKEN[platz]?.[nr];
    if (andenkenNr) {
      aus[platz] = admin || andenken?.has?.(andenkenNr) ? nr : 0;
      continue;
    }
    const laden = TEILE_LADEN[platz]?.[nr];
    if (laden) {
      // (im VIP-Pass enthaltene Stücke — die Effekte — trägt auch, wer den Pass hat, ohne sie gekauft zu haben)
      aus[platz] = admin || besitz?.has?.(laden) || (vip && TEILE_LADEN_VIP.has(laden)) ? nr : 0;
      continue;
    }
    aus[platz] = nr && TEILE_AB_VIP[platz] && nr >= TEILE_AB_VIP[platz] && !(platz === "ding" && TEILE_GEWINN.has(nr)) && !vip && !admin ? 0 : nr;
  }
  return aus;
}

/** Rausch zur Zeit t (Kommazahl, 0 = nüchtern). */
function rauschJetzt(r, t) {
  return r ? Math.max(0, r.stufe - Math.max(0, t - r.seit) / RAUSCH_MS) : 0;
}

// sprachZugang(kennung, jetzt): Zugangsdaten für den Vermittler des Sprachchats oder null (sprachZugang.js)
// wertungen: Speicher der DJ-Wertungen je Konto (wertungen.js) oder null — dann wird nichts über den Abend hinaus gemerkt
/**
 * ortBuendelMs (Leistung 26.11.2026): Positionen sammeln und je Empfänger höchstens alle so viele ms als EINE Nachricht
 * schicken (pk:orte, bzw. pk:ort bei nur einer). Vorher ging jeder Schritt jeder Person einzeln an alle — bei 16 Leuten
 * gut 150 Nachrichten je Sekunde und Gast. 0 = sofort einzeln (so rechnen die Tests); socket.js nimmt 50.
 */
// Spielzeit → Kronkorken (seit 29.11.2026, Website-Währung, konto/kronkorken.js): je aktiver Minute im Saal einer —
// nur angemeldet (Konto hinter dem Socket) und nur, wer in den letzten KK_AKTIV_MS gelaufen ist, sich umgesehen oder
// etwas getan hat (wer den Tab offen lässt und weggeht, sammelt nichts). Die Tagesgrenze steht beim Konto.
// Flut: Zahl der Schwimmtiere (Frontend flut.js SCHWIMMTIERE) und wie lange vor dem Ende man noch einsteigen kann
const FLUT_TIERE = 6;
// Eigene Aufnahme für die Peitsche (VIP, Frontend stimme.js STIMME.maxZeichen gleich halten): höchstens so lang als
// data:-Adresse, frühestens alle STIMME_MS neu
const STIMME_MAX = 60000;
const STIMME_MS = 4000;
const STIMME_FORM = /^data:audio\/[a-z0-9.+-]+(;[a-z0-9=.+-]+)*;base64,[A-Za-z0-9+/]+=*$/i;
const FLUT_TIER_RAUS_MS = 6000;
const KK_MINUTE_MS = 60_000;
const KK_AKTIV_MS = 3 * 60_000;

// andenkenSpeicher: Andenken je Konto über den Abend hinaus (andenken.js) oder null — dann nur für den Abend
// geschenkeSpeicher: Geschenke vom Betreiber je Konto (geschenke.js, Runde 69) oder null — dann nur für den Abend
// trinkgeld: (kontoId, menge) → { gutgeschrieben, stand } — Trinkgeld der Barkeeper-Schicht als Kronkorken (Runde 78);
//   ohne zählt es nur als Punkte für die Abrechnung
function createKeller({ send, now = Date.now, random = Math.random, sprachZugang = () => null, wertungen = null, ortBuendelMs = 0, spielzeit = null, andenkenSpeicher = null, geschenkeSpeicher = null, trinkgeld = null }) {
  const rooms = new Map(); // code -> room
  const sockets = new Map(); // socketId -> { code, token }

  const cleanName = (n) => String(n || "").replace(/\s+/g, " ").trim().slice(0, 20) || "Gast";
  const cleanToken = (t) => (typeof t === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(t) ? t : null);
  const part = (v) => (Number.isInteger(v) && v >= 0 && v < 64 ? v : 0);
  const cleanSkin = (k) => (k && typeof k === "object" ? { c: part(k.c), h: part(k.h), f: part(k.f), m: part(k.m), o: part(k.o), a: part(k.a) } : null);
  const zahl = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const runde = (v) => Math.round(v * 100) / 100;

  function newCode() {
    let code;
    do {
      code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(random() * CODE_CHARS.length)]).join("");
    } while (rooms.has(code));
    return code;
  }

  const personVon = (room, token) => room.leute.find((p) => p.token === token) || null;
  const hostVon = (room) => room.leute[0] || null;
  function eintrag(socketId) {
    const e = sockets.get(socketId);
    const room = e && rooms.get(e.code);
    return room ? { room, person: personVon(room, e.token) } : null;
  }

  const oeffentlich = (x) => ({ id: x.id, name: x.name, skin: x.skin, connected: x.connected, admin: !!x.admin, pass: !!x.pass, vip: !!x.vip, vipStufe: x.vip ? treue.stufeVon(x.vipMonate) || 1 : 0, ort: x.ort, tablet: x.tablet, stab: x.stab, rausch: x.rausch, tanz: x.tanz, tanzTempo: x.tanzTempo, glas: x.glas, sitz: x.sitz, bauch: x.bauch, gemalt: x.gemalt, teile: x.teile, folgt: x.folgt, stange: x.stange, hockey: x.hockey, geraet: x.geraet, arm: x.arm, kuss: x.kuss, doener: x.doener, speise: x.doener && x.speise ? { ...x.speise } : null, marsh: x.marsh ? { roest: x.marsh.roest, halt: x.marsh.halt } : null, sprach: !!x.sprach && !x.hoert, hoert: !!x.hoert, bett: !!x.bett, kreuz: !!x.kreuz, haltung: x.haltung || null, tier: Number.isInteger(x.tier) ? x.tier : null, fessel: x.fessel && x.fessel.bis > now() ? { von: x.fessel.von, bis: x.fessel.bis } : null, bulle: x.bulle ? { ab: x.bulle.ab, seed: x.bulle.seed } : null, rad: x.rad && x.rad.bis > now() ? { ...x.rad } : null, geister: x.geister && x.geister.bis > now() ? { ...x.geister } : null });
  const verbunden = (room) => room.leute.filter((p) => p.connected && p.socketId);

  function sichtFuer(room, person) {
    const host = hostVon(room);
    return {
      code: room.code,
      du: person.id,
      host: person === host,
      hostId: host ? host.id : null,
      admin: !!person.admin, // Betreiber der Seite: darf hinauswerfen, das Pult räumen und die Kritzelwand leeren
      pass: !!person.pass, // vom Betreiber bekommen: darf die großen Events auslösen
      vip: !!person.vip, // VIP-Pass am Konto: Lounge, vorn in die DJ-Schlange, Abfahrt als DJ, VIP-Stücke
      vipMonate: person.vip ? person.vipMonate || 1 : 0, // nur für einen selbst: Monate mit Pass (die anderen sehen nur die Stufe)
      andenken: [...(person.andenken || [])], // Andenken an Einsätze (GEHEIMNIS): erst dann stehen sie in der Auswahl
      geschenke: [...(person.geschenke || [])], // Geschenke vom Betreiber (Runde 69): nur dann stehen sie in der Umkleide
      // (nur für den Betreiber: wer welches Geschenk hat und ob es am Konto bleibt — für die Auswahl in „Leute“)
      geschenkeVon: person.admin ? Object.fromEntries(room.leute.map((q) => [q.id, { stuecke: [...(q.geschenke || [])], konto: room.kontoVon.has(q.id) }])) : null,
      max: MAX_LEUTE,
      oeffentlich: room.oeffentlich,
      // (Verstecken im Dunkeln: der Sucher bekommt Orte von Versteckten nur aus der Nähe — verstecken.js ortFuer)
      leute: room.leute.map((q) => (verstecken.ortFuer(room.versteck, person.id, q.id, person.ort, q.ort) ? oeffentlich(q) : { ...oeffentlich(q), ort: null })),
      party: partySicht(room),
      pfuetzen: room.pfuetzen.filter((f) => f.bis > now()),
      kritzel: room.kritzel,
      aufzug: room.aufzug ? aufzugSicht(aufzugJetzt(room)) : null, // (Runde 60: wo die Kabine steht, Tür, Fahrt)
      durchsage: durchsageVon(room), // ID des DJs, solange er eine Durchsage macht (alle hören ihn überall)
      kabinen: room.kabinen, // Karaoke: je Kabine das laufende Lied ({ id, nr, titel, von, startAt, pauseBei }) oder null
      hockey: airhockey.sicht(room.hockey, now()),
      pong: bierpong.sicht(room.pong),
      billard: billardRegeln.sicht(room.billard),
      eishockey: eishockeyRegeln.sicht(room.eishockey), // (Runde 60)
      arm: armdruecken.sicht(room.arm),
      geld: geldStand(room),
      kreis: room.kreis ? { x: room.kreis.x, z: room.kreis.z, leute: [...room.kreis.leute], seit: room.kreis.seit } : null,
      bulleBest: room.bulleBest || [], // Bestzeiten am mechanischen Bullen ({ name, sek }, die längste zuerst)
      lukasBest: room.lukasBest || [], // Hau den Lukas: die stärksten Schläge ({ name, kraft }, der stärkste zuerst)
      // Spaßraum (Runde 38): Pfeile in den Scheiben, beste Runden, Greifautomat (wer, wo, Tiere), Kicker
      darts: darts.sicht(room.darts),
      dartsBest: room.dartsBest,
      greifer: greiferRegeln.sicht(room.greifer),
      kicker: kickerRegeln.sicht(room.kicker, now()),
      flipper: [...room.flipper], // wer an welchem Flipper steht (ID oder null)
      flipperBest: room.flipperBest,
      schiessBest: room.schiessBest || [], // Schießbude auf der Festwiese (Runde 59): die besten Runden ({ name, punkte })
      casino: casino.sicht(room, person), // Casino (Runde 59): eigene Jetons, Tiere, laufende Runden, Blackjack-Tisch
      versteck: verstecken.sicht(room.versteck), // Verstecken im Dunkeln (Runde 59): Tafel, Phase, Rollen, Ergebnis
      // Geheimnis „Polizei“ (Runde 70): steht der Türsteher gefesselt da, ist sein Holster noch voll? (auch für später Kommende)
      tuer: tuerFessel(room) ? { gefesselt: true, waffe: room.tuerFessel.waffe === null, bis: room.tuerFessel.bis } : null,
      schicht: schichtDienst.sicht(room), // Barkeeper-Schicht (Runde 78): wer hinter der Bar steht, Zettel, Stammgäste
      serverNow: now(),
    };
  }
  function senden(room) {
    djAnsPult(room);
    room.updatedAt = now();
    for (const p of verbunden(room)) send(p.socketId, "pk:keller", sichtFuer(room, p));
  }
  function hinweis(room, text) {
    for (const p of verbunden(room)) send(p.socketId, "pk:hinweis", { text });
  }
  // Casino (Runde 59): Jetons, Tischspiele, Blackjack, Preisschalter, Tresor — eigene Datei casino.js
  const casino = casinoRegeln.createCasino({ send, now, random, verbunden: (room) => verbunden(room), hinweis: (room, text) => hinweis(room, text), lebt: (room) => rooms.has(room.code), ortMelden: (room, p) => ortMelden(room, p) });
  /**
   * Ein Glas in die Hand (Barkeeper-Schicht, Runde 78): wie beim Bestellen an alle (pk:glas); von = wer es über den
   * Tresen reicht (ID der Schicht, null = der Barkeeper). Der Hausdrink zeigt sich wie beim Bestellen allen.
   */
  function gibGlas(room, p, glas, von = null) {
    p.glas = { ...glas, rest: GETRAENKE[glas.art].schlucke };
    for (const q of verbunden(room)) send(q.socketId, "pk:glas", { id: p.id, glas: p.glas, neu: true, von });
    if (glas.art === "haus") for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "geheim", wer: "hausdrink", id: p.id });
  }
  // Barkeeper-Schicht (Runde 78): eigene Datei schicht.js
  const schichtDienst = schichtRegeln.createSchicht({
    send,
    now,
    random,
    verbunden: (room) => verbunden(room),
    hinweis: (room, text) => hinweis(room, text),
    lebt: (room) => rooms.get(room.code) === room,
    ortMelden: (room, p) => ortMelden(room, p),
    sendenAlle: (room) => senden(room),
    kontoVon: (room, p) => room.kontoVon.get(p.id) || null,
    trinkgeld: (konto, menge) => (trinkgeld ? trinkgeld(konto, menge) : null),
    gibGlas,
    rauschVon: (p) => rauschJetzt(p.rausch, now()),
    kannGlas: (p) => p.connected && !p.glas,
  });
  /**
   * Abgeschlossene DJ-Wertungen am Konto merken (party.js legt sie in party.fertig ab). Das Konto steht in
   * room.kontoVon — die Person selbst kann den Saal schon verlassen haben.
   */
  function wertungenMerken(room) {
    const fertig = room.party.fertig;
    if (!fertig || !fertig.length) return;
    room.party.fertig = [];
    if (!wertungen) return;
    for (const w of fertig) {
      const konto = room.kontoVon.get(w.dj);
      if (!konto) continue;
      try {
        wertungen.merke(konto, w.summe, w.stimmen, now());
      } catch (e) {
        console.error("[partykeller] DJ-Wertung merken:", e?.message || e);
      }
    }
  }
  /** Stand des Pults für alle — dazu, was der DJ über alle Abende bekommen hat (djGesamt, nur mit Konto). */
  function partySicht(room) {
    wertungenMerken(room);
    const s = partyRaum.sicht(room.party, room.leute, now());
    let gesamt = null;
    if (wertungen && s.dj !== null) {
      try {
        gesamt = wertungen.lies(room.kontoVon.get(s.dj));
      } catch {
        gesamt = null;
      }
    }
    return { ...s, djGesamt: gesamt };
  }
  /**
   * Wer neu ans Pult kommt (aus der DJ-Schlange, per Tablet von irgendwo), wird hinter das Pult versetzt (seit
   * 27.11.2026, Nutzer: „wenn ein DJ dran ist, sollte er automatisch zum DJ-Pult teleportiert werden“). Vorher löst
   * der Server alles, was ihn festhält (Sofa, Stange, Käfig, Airhockey, Spielgeräte, Bett, Kreuz, Polonaise …) — sonst
   * nähme er die neue Stelle nicht an. Der eigene Browser bekommt `pk:zumPult` und stellt die Figur dorthin.
   * Läuft beim Wechsel, egal woher er kommt: geprüft wird bei jedem Senden des Pult- oder Saalstands.
   */
  function djAnsPult(room) {
    const dj = room.party.dj;
    if (dj === room.djVorher) return;
    room.djVorher = dj;
    const p = dj === null ? null : room.leute.find((x) => x.id === dj);
    if (!p || !p.connected) return;
    loese(room, p);
    if (airhockey.verlasse(room.hockey, p.id)) hockeySchritt(room, 0);
    geraetAb(room, p);
    p.sitz = null;
    p.stange = false;
    p.bett = false;
    p.kreuz = false;
    p.bulle = null;
    p.ort = { x: DJ_PLATZ.x, z: DJ_PLATZ.z, r: 0, e: 0 };
    send(p.socketId, "pk:zumPult", { ort: { ...p.ort } });
    senden(room); // (alle sehen ihn gleich frei: nicht mehr auf dem Sofa, an der Stange …)
  }

  function partySenden(room) {
    djAnsPult(room);
    const stand = { ...partySicht(room), serverNow: now() };
    for (const p of verbunden(room)) send(p.socketId, "pk:party", stand);
  }

  /** Stehplatz Nr. i am Eingang: fünf nebeneinander, dann die nächste Reihe. */
  function eingang(i) {
    // seit Runde 23 kommt man draußen auf dem Gehweg an und geht am Türsteher vorbei hinein
    return aussen.ankunft(i);
  }

  function neuePerson(room, daten, token, socketId) {
    room.naechsteId += 1;
    return {
      id: room.naechsteId, token, socketId, connected: true, timer: null, gesteAb: 0, wunschAb: 0, trinkAb: 0,
      schluckAb: 0, kotzAb: 0, essAb: 0, malAb: 0, dingAb: 0, sprungAb: 0, huepfAb: 0,
      admin: false, // Betreiber der Seite (sagt die Anmeldung hinter dem Socket, nie der Browser)
      pass: false, // Pass vom Betreiber: darf die großen Events auslösen (bleibt, solange man im Saal ist)
      vip: false, // VIP-Pass (sagt die Anmeldung hinter dem Socket, nie der Browser)
      teile: sauberTeile(null), // Party-Sachen am Blob (bleiben auch nach einem Verbindungsabbruch)
      folgt: null, // Polonaise: ID der Person, an die man sich gehängt hat
      stange: false, // tanzt gerade an einer Stange: false | 1 (rechts) | 2 (links)
      hockey: null, // Seite am Airhockey-Tisch (0 oder 1)
      geraet: null, // an einem Gerät im Spaßraum: { art: "greifer" } | { art: "kicker", seite } | { art: "flipper", nr }
      flipperAb: 0,
      dartAb: 0,
      doener: 0, // Bisse, die vom Essen in der Hand noch übrig sind (0 = keins) — Döner oder, was speise sagt
      speise: null, // was man isst, wenn es kein Döner ist (Runde 84, Buden der Festwiese): { art: "zuckerwatte" | "crepe", sorte }
      marsh: null, // Marshmallow am Spieß (Dach, Runde 55): { roest: Sekunden über dem Feuer, halt: seit wann gerade (Serverzeit) | null }
      raketeAb: 0, // ab wann diese Person wieder eine Rakete zünden darf
      sprach: false, // Sprachchat: Mikrofon an (die anderen verbinden sich dann mit einem)
      kabAb: 0, // Karaoke: frühestens dann das nächste Lied starten
      arm: null, // Seite beim Armdrücken am Tresen (0 oder 1)
      kuss: 0, // Knutschflecken von Küsschen (bis zum Waschbecken)
      frage: null, // offene Frage an jemanden: { an, art, bis } (Gesten zu zweit, Fesseln)
      genommen: [], // Sachen für die Hand, die man an ihrem Ort genommen hat (DING_ORT) — nur die darf man tragen
      maske: false, // hat die Ledermaske am Haken im roten Zimmer aufgesetzt (KOPF_ORT) — nur dann darf man sie tragen
      kreuz: false, // steht festgemacht am Andreaskreuz
      bett: false, // liegt auf dem Bett im roten Zimmer
      haltung: null, // sitzt oder liegt einfach da, wo man ist: "sitzt" | "liegt" (Runde 49)
      fessel: null, // { von, bis, ruettel }: ans Bett gefesselt (von = wer die Handschellen hat)
      ruettelAb: 0,
      zweiAb: 0, geldAb: 0, sagAb: 0,
      glas: null, // { art, rest, sorte?, mal? }: Glas in der Hand mit so vielen Schlucken darin (sorte: Cocktail der Schicht, mal: stärker/schwächer gemixt)
      schicht: null, // Barkeeper-Schicht (Runde 78): { slot, seit, gedient, … } — steht hinter der Bar
      bestellung: null, // Nummer des eigenen Zettels bei der Schicht (wartet auf sein Getränk)
      sitz: null, // Nummer des Sitzplatzes (SITZE)
      bauch: null, // { stufe, seit, schnell }: dick von Chips
      gemalt: [], // Motive, die einem im Schlaf ins Gesicht gemalt wurden
      tablet: false, // schaut gerade ins Menü oder aufs Pult-Tablet (die Figur hält dann ein Tablet)
      stab: 0, // Leuchtstäbe in den Händen (0 = keine, sonst die Farbe); bleibt auch nach einem Verbindungsabbruch
      rausch: null, // { stufe, seit }: betrunken seit wann (null = nüchtern)
      tanz: null, // gewählter Tanz aus dem Rad (bleibt, auch beim Laufen, bis „stopp“) — für alle, die später kommen
      tanzTempo: 1, // wie schnell man tanzt (TANZ_TEMPI)
      // party.js fragt, ob jemand im Partykeller steht — hier ist der ganze Saal der Partykeller
      raum: partyRaum.PARTY,
      ort: eingang(room.naechsteId - 1), name: cleanName(daten.name), skin: cleanSkin(daten.skin),
    };
  }

  /**
   * Jemand macht etwas anderes (setzt sich, geht an die Stange, verschwindet): aus Polonaise und Tanzkreis lösen. Wer
   * an ihm hing, hängt an niemandem mehr.
   */
  function loese(room, p) {
    p.folgt = null;
    p.haltung = null;
    armAb(room, p);
    for (const q of room.leute) if (q.folgt === p.id) q.folgt = null;
    if (room.kreis) {
      room.kreis.leute = room.kreis.leute.filter((id) => id !== p.id);
      if (!room.kreis.leute.length) room.kreis = null;
    }
  }

  function entfernen(room, person) {
    if (person.timer) clearTimeout(person.timer);
    const warHost = person === hostVon(room);
    room.leute = room.leute.filter((p) => p !== person);
    loese(room, person);
    if (airhockey.verlasse(room.hockey, person.id)) hockeySchritt(room, 0);
    geraetAb(room, person);
    if (room.versteck) versteckAussteigen(room, person); // (Verstecken im Dunkeln: wer geht, steigt aus)
    casino.verlassen(room, person); // (Casino, Runde 59: vom Blackjack-Tisch; die Jetons gehen mit)
    schichtDienst.verlassen(room, person); // (Runde 78: Feierabend hinter der Bar, eigener Zettel weg)
    partyRaum.verlaesst(room.party, person.id, room.leute);
    if (warHost && hostVon(room)) hinweis(room, `${hostVon(room).name} ist jetzt Gastgeber.`);
  }
  const aufraeumen = (room) => (room.leute.length ? false : rooms.delete(room.code));

  function verlasseAltes(socketId) {
    const e = eintrag(socketId);
    sockets.delete(socketId);
    if (!e) return;
    if (e.person && e.person.socketId === socketId) entfernen(e.room, e.person);
    if (!aufraeumen(e.room)) senden(e.room);
  }

  // ── Aktionen (alle geben { ok, error? } zurück) ───────────────────────────────────────────

  // ctx (bei jeder Aktion das dritte Argument): { admin } — ob hinter dem Socket die Anmeldung des Betreibers steckt
  function erstellen(socketId, daten = {}, ctx = {}) {
    const token = cleanToken(daten.token);
    if (!token) return { ok: false, error: "Ungültige Sitzung — bitte neu laden." };
    verlasseAltes(socketId);
    const code = newCode();
    // öffentlich (Standard): der Saal steht in der Liste auf der Startseite und jeder kann dazukommen; sonst nur per Link
    const room = { code, naechsteId: 0, leute: [], pfuetzen: [], pfuetzeNr: 0, kritzel: [], hockey: airhockey.neu(), hockeyTimer: null, eishockey: eishockeyRegeln.neu(now()), eisTimer: null, darts: [null, null], dartsBest: [], flipper: [null, null, null], flipperBest: [], greifer: greiferRegeln.neu(random), greiferTimer: null, kicker: kickerRegeln.neu(), kickerTimer: null, arm: armdruecken.neu(), geld: [0, 0], pong: bierpong.neu(now()), pongTimer: null, billard: billardRegeln.neu(now()), billardTimer: null, kreis: null, kabinen: aussen.KABINEN.map(() => null), kabNr: 0, kontoVon: new Map(), party: partyRaum.neueParty(), rausgeworfen: new Set(), updatedAt: now(), oeffentlich: daten.oeffentlich !== false };
    room.leute.push(neuePerson(room, daten, token, socketId));
    room.leute[0].admin = ctx.admin === true;
    room.leute[0].vip = ctx.vip === true;
    treueLaden(room.leute[0], ctx);
    room.leute[0].besitz = besitzAus(ctx);
    andenkenLaden(room.leute[0], ctx);
    geschenkeLaden(room.leute[0], ctx);
    if (ctx.kontoId) room.kontoVon.set(room.leute[0].id, String(ctx.kontoId));
    rooms.set(code, room);
    sockets.set(socketId, { code, token });
    senden(room);
    return { ok: true, code };
  }

  /** Monate mit VIP-Pass an die Person (ctx.vipMonate aus billing/vipTreue.js; ohne Pass 0, mit Pass mindestens 1). */
  function treueLaden(person, ctx) {
    const m = Math.floor(Number(ctx?.vipMonate) || 0);
    person.vipMonate = person.vip ? Math.max(1, Math.min(600, m)) : 0;
  }

  function beitreten(socketId, daten = {}, ctx = {}) {
    const token = cleanToken(daten.token);
    if (!token) return { ok: false, error: "Ungültige Sitzung — bitte neu laden." };
    const code = String(daten.code || "").trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return { ok: false, error: "Diesen Partykeller gibt es nicht mehr.", fehlt: true };
    if (room.rausgeworfen.has(token) && ctx.admin !== true) return { ok: false, error: "Du wurdest hinausgeworfen.", raus: true };
    const alt = sockets.get(socketId);
    if (alt && alt.code !== code) verlasseAltes(socketId);
    const bekannt = personVon(room, token);
    if (bekannt) {
      // Wiedererkannt (Neuladen, Verbindungsabbruch): eigene Figur, eigener Platz, bleibt DJ
      if (bekannt.timer) clearTimeout(bekannt.timer);
      bekannt.timer = null;
      bekannt.connected = true;
      bekannt.wegSeit = null;
      bekannt.socketId = socketId;
      if (daten.name) bekannt.name = cleanName(daten.name);
      if (daten.skin) bekannt.skin = cleanSkin(daten.skin);
      // die Anmeldung kann sich seit dem letzten Mal geändert haben (abgemeldet): dann ist auch die Betreiber-Kleidung weg
      bekannt.admin = ctx.admin === true;
      bekannt.vip = ctx.vip === true; // der Pass kann inzwischen gekauft oder abgelaufen sein
      treueLaden(bekannt, ctx);
      if (ctx.kontoId) room.kontoVon.set(bekannt.id, String(ctx.kontoId));
      bekannt.besitz = besitzAus(ctx);
      andenkenLaden(bekannt, ctx);
      geschenkeLaden(bekannt, ctx);
      bekannt.teile = casino.teilePruefen(bekannt, sauberTeile(bekannt.teile, bekannt.admin, bekannt.vip, bekannt.besitz, bekannt.andenken, bekannt.vipMonate, bekannt.geschenke));
    } else {
      // der Betreiber kommt auch in einen vollen Saal
      if (room.leute.length >= MAX_LEUTE && ctx.admin !== true) return { ok: false, error: `Der Partykeller ist voll (${MAX_LEUTE} Leute).`, voll: true };
      const p = neuePerson(room, daten, token, socketId);
      p.admin = ctx.admin === true;
      p.vip = ctx.vip === true;
      treueLaden(p, ctx);
      p.besitz = besitzAus(ctx);
      andenkenLaden(p, ctx);
      geschenkeLaden(p, ctx);
      if (ctx.kontoId) room.kontoVon.set(p.id, String(ctx.kontoId));
      room.leute.push(p);
      hinweis(room, `${p.name} ist da.`);
    }
    sockets.set(socketId, { code, token });
    senden(room);
    stimmenAn(room, socketId);
    return { ok: true, code };
  }

  /** Laden-Besitz im Partykeller (Artikel-IDs) aus der Anmeldung hinter dem Socket; ohne Konto oder Laden: leer. */
  const besitzAus = (ctx) => {
    try {
      return new Set(typeof ctx?.ladenBesitz === "function" ? ctx.ladenBesitz() || [] : []);
    } catch (e) {
      console.error("[partykeller] Laden-Besitz:", e?.message || e);
      return new Set();
    }
  };

  /**
   * Andenken (GEHEIMNIS, Runde 53) der Person: was sie an diesem Abend schon bekommen hat, dazu mit Konto alles, was am
   * Konto steht (andenken.js). Fällt der Speicher aus, bleibt es beim Abend.
   */
  function andenkenLaden(p, ctx) {
    const s = p.andenken instanceof Set ? p.andenken : new Set();
    try {
      if (andenkenSpeicher && ctx?.kontoId) for (const a of andenkenSpeicher.lies(ctx.kontoId)) s.add(a);
    } catch (e) {
      console.error("[partykeller] Andenken:", e?.message || e);
    }
    p.andenken = s;
  }
  /**
   * Geschenke vom Betreiber (Runde 69) der Person: was sie an diesem Abend bekommen hat, dazu mit Konto alles, was am
   * Konto steht (geschenke.js). Fällt der Speicher aus, bleibt es beim Abend.
   */
  function geschenkeLaden(p, ctx) {
    const s = p.geschenke instanceof Set ? p.geschenke : new Set();
    try {
      if (geschenkeSpeicher && ctx?.kontoId) for (const a of geschenkeSpeicher.lies(ctx.kontoId)) s.add(a);
    } catch (e) {
      console.error("[partykeller] Geschenke:", e?.message || e);
    }
    p.geschenke = s;
  }
  /** Ein Einsatz beginnt: alle im Saal bekommen das Andenken seiner Art (einmal; mit Konto für immer). */
  function andenkenVerteilen(room, art) {
    if (!Object.values(TEILE_ANDENKEN.kopf).includes(art)) return;
    const name = { feuerwehr: "Feuerwehrhelm", sanitaeter: "Schwesternhaube", polizei: "Polizeimütze" }[art];
    const neu = [];
    for (const q of verbunden(room)) {
      if (!(q.andenken instanceof Set)) q.andenken = new Set();
      if (q.andenken.has(art)) continue;
      q.andenken.add(art);
      neu.push(q);
      const konto = room.kontoVon.get(q.id);
      try {
        if (andenkenSpeicher && konto) andenkenSpeicher.gib(konto, art, now());
      } catch (e) {
        console.error("[partykeller] Andenken merken:", e?.message || e);
      }
    }
    if (!neu.length) return;
    // gesagt wird es erst, wenn der Einsatz vorbei ist (mitten im Ablauf verdürbe es die Überraschung)
    const tm = setTimeout(() => {
      if (!rooms.has(room.code)) return;
      for (const q of neu) if (q.connected && q.socketId) send(q.socketId, "pk:hinweis", { text: `Andenken an diesen Abend: ${name} — liegt ab jetzt in der Umkleide unter „Kopf“.` });
      senden(room);
    }, RAZZIA_MS);
    tm.unref?.();
    senden(room);
  }

  /** Darf in den Spaßraum (seit Runde 39 nur mit VIP-Pass, Pass vom Betreiber oder als Betreiber)? */
  const darfSpass = (p) => !!(p.vip || p.pass || p.admin);

  function mitPerson(socketId, fn) {
    const e = eintrag(socketId);
    if (!e?.person) return { ok: false, error: "Du bist in keinem Partykeller." };
    return fn(e.room, e.person);
  }

  function profil(socketId, daten = {}) {
    return mitPerson(socketId, (room, person) => {
      if (daten.name !== undefined) person.name = cleanName(daten.name);
      if (daten.skin !== undefined) person.skin = cleanSkin(daten.skin);
      senden(room);
      return { ok: true };
    });
  }

  /** Eigene Position (der Browser läuft selbst; hier nur Grenzen prüfen und an die anderen weiterreichen). */
  function ort(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const x = zahl(daten.x);
      const z = zahl(daten.z);
      const r = zahl(daten.r);
      if (x === null || z === null || r === null) return { ok: false, error: "Ungültige Position." };
      if (p.sitz !== null || p.stange || p.hockey !== null || p.geraet || p.arm !== null || p.bett || p.kreuz) return { ok: true }; // wer sitzt, an der Stange tanzt, Airhockey, Kicker oder am Greifautomaten spielt, am Tresen drückt, auf dem Bett liegt oder am Kreuz steht, bleibt am Platz
      if (p.rutscheBis && now() < p.rutscheBis) return { ok: true }; // (und wer gerade rutscht: der Server setzt ihn danach in den Pool)
      // Aufzug (Runde 60): im Kabinenraum und auf seiner Schwelle gelten eigene Grenzen (aufzugOrt)
      {
        const ak = aufzugOrt(room, p, x, z, r, daten);
        if (ak) return ak;
      }
      if (p.rad && now() < p.rad.bis) return { ok: true }; // (im Riesenrad: danach steht man am Tor)
      if (p.geister && now() < p.geister.bis) return { ok: true }; // (in der Geisterbahn, Runde 71: danach am Ausstieg)
      if (p.bulle) return { ok: true }; // (wer auf dem Bullen sitzt, bleibt oben, bis er abfliegt)
      // Verstecken im Dunkeln: der Sucher steht fest an der Tafel, solange sich die anderen verstecken
      if (room.versteck?.phase === "verstecken" && room.versteck.sucher === p.id) return { ok: true };
      // wer am Boden sitzt oder liegt und losläuft, steht auf (der eigene Browser meldet es auch selbst — hier, falls
      // die Meldung fehlt; umsehen darf man sich im Sitzen)
      if (p.haltung && p.ort && Math.hypot(x - p.ort.x, z - p.ort.z) > HALTUNG_WEG) {
        p.haltung = null;
        senden(room);
      }
      // begehbar sind Saal, Straße vor dem Eingang, Hof und die Türdurchgänge (aussen.js) — der Spaßraum nur mit Pass
      // (Runde 39); wer ohne drin steht (Pass abgelaufen), steht danach im Hof vor der Tür
      // (ein Schritt in den Spaßraum ohne Pass wird verworfen — in die nächste erlaubte Fläche geschoben, landete man
      // von der Mitte des Raums aus im Saal)
      // aktiv (Kronkorken für Spielzeit): gelaufen oder umgesehen — die Meldung alle zwei Sekunden im Stand zählt nicht
      if (!p.ort || Math.hypot(x - p.ort.x, z - p.ort.z) > 0.05 || Math.abs(r - p.ort.r) > 0.05) p.aktivAm = now();
      // (wer beim Verstecken mitspielt — sucht oder versteckt ist —, darf solange nicht in die VIP-Bereiche: Spaßraum,
      // Treppe, Empore samt VIP-Räumen; Nutzer 30.11.2026)
      const spieltMit = verstecken.spielt(room.versteck, p.id);
      const darf = darfSpass(p) && !spieltMit;
      const vorOrt = p.ort; // (für die Wand des Illusionswürfels weiter unten)
      const t0 = now();
      let b;
      if (darf || aussen.zoneBei(x, z) !== "spass") b = aussen.begehbar(x, z, darf);
      else if (p.ort && (p.ort.e || 0) === 0 && aussen.zoneBei(p.ort.x, p.ort.z) !== "spass") b = { x: p.ort.x, z: p.ort.z };
      else b = aussen.SPASS_RAUS;
      p.ort = {
        x: runde(b.x),
        z: runde(b.z),
        r: runde(((r % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)),
      };
      // DJ-Fläche gesperrt: wer nicht am Pult steht, bleibt davor
      const dj = room.leute.find((q) => q.id === room.party.dj && q.connected);
      if (dj && dj !== p && p.ort.x > DJ_ZONE.x0 && p.ort.x < DJ_ZONE.x1 && p.ort.z > DJ_ZONE.z0 && p.ort.z < DJ_ZONE.z1) p.ort.x = p.ort.x < 0 ? DJ_ZONE.x0 : DJ_ZONE.x1;
      // Ebenen (Runde 25): Treppe und Empore nur mit VIP-Pass, mit Pass vom Betreiber oder als Betreiber; die Dachterrasse für alle
      const e = aussen.ebeneErlaubt(daten.e, (p.pass || p.admin || p.vip) && !spieltMit);
      if (e) {
        const oben = aussen.aufEbene(e, x, z);
        p.ort.x = runde(oben.x);
        p.ort.z = runde(oben.z);
        p.ort.e = e;
      }
      // Illusionswürfel: solange er dicht ist, geht niemand durch die Wand (wie Frontend wuerfel.js wuerfelGrenze). Auf
      // welcher Seite jemand steht, sagt seine erste Meldung nach dem Schließen (der Browser hat ihn da schon auf seine
      // Seite gestellt); ein Sprung von mehr als 2,5 m ist ein Versetzen (neuer DJ, Security …) und wechselt die Seite.
      {
        const w = room.party.wuerfel;
        const dicht = !!w && t0 >= w.ab + WUERFEL_ZU_MS && t0 < (w.bis ?? w.ab + WUERFEL_MAX_MS);
        if (dicht && !e) {
          const drin = p.ort.x > WUERFEL.x0 && p.ort.x < WUERFEL.x1 && p.ort.z > WUERFEL.z0 && p.ort.z < WUERFEL.z1;
          const weit = !vorOrt || (vorOrt.e || 0) !== 0 || Math.hypot(p.ort.x - vorOrt.x, p.ort.z - vorOrt.z) > 2.5;
          if (p.wuerfelAb !== w.ab || weit) {
            p.wuerfelAb = w.ab;
            p.wuerfelDrin = drin;
          } else {
            const [gx, gz] = wuerfelGrenze(p.ort.x, p.ort.z, p.wuerfelDrin);
            p.ort.x = runde(gx);
            p.ort.z = runde(gz);
          }
        } else if (!dicht) p.wuerfelAb = null;
      }
      // Barkeeper-Schicht (Runde 78): wer Schicht hat, bleibt hinter dem Tresen; wurde man weggesetzt (Security, Sturz,
      // eine andere Ebene …), ist Feierabend
      if (p.schicht) {
        const g = schichtDienst.grenze(p, p.ort.x, p.ort.z, p.ort.e || 0);
        if (!g) schichtDienst.aus(room, p, "weg");
        else {
          p.ort.x = runde(g.x);
          p.ort.z = runde(g.z);
          p.ort.e = 0;
        }
      }
      const n = zahl(daten.n);
      if (n !== null) p.ort.n = runde(Math.max(-1.2, Math.min(0.8, n)));
      ortMelden(room, p);
      // Casino (Runde 59): beim ersten Betreten Jetons, wer pleite ist nach drei Minuten neue, vom Blackjack-Tisch weg
      casino.ort(room, p);
      if (room.versteck?.phase === "suchen" && room.versteck.sucher === p.id) versteckeNahSenden(room, p);
      return { ok: true };
    });
  }

  /**
   * Verstecken im Dunkeln: Der Sucher bekommt Orte von Versteckten nur aus der Nähe (verstecken.js ortFuer). Wer still
   * in seinem Versteck steht, meldet sich nur alle zwei Sekunden — läuft der Sucher heran, schickt ihm der Server die
   * Versteckten in seiner Nähe gleich mit (höchstens alle 400 ms), sonst tauchten sie erst Sekunden später auf.
   */
  function versteckeNahSenden(room, sucher) {
    const t = now();
    if (!sucher.socketId) return;
    // (zu früh: nicht verwerfen, sondern am Ende des Fensters nachholen — sonst fehlte der letzte Schritt des Suchers)
    if (t < (room.versteckNahAb || 0)) {
      if (!room.versteckNahTimer) {
        room.versteckNahTimer = setTimeout(() => {
          room.versteckNahTimer = null;
          if (rooms.has(room.code) && room.versteck?.phase === "suchen" && room.versteck.sucher === sucher.id) versteckeNahSenden(room, sucher);
        }, room.versteckNahAb - t + 5);
        room.versteckNahTimer.unref?.();
      }
      return;
    }
    room.versteckNahAb = t + 400;
    const nah = room.leute.filter((q) => q !== sucher && q.ort && verstecken.versteckt(room.versteck, q.id) && verstecken.ortFuer(room.versteck, sucher.id, q.id, sucher.ort, q.ort)).map((q) => ({ id: q.id, ...q.ort }));
    if (nah.length) send(sucher.socketId, "pk:orte", nah);
  }

  /** Neue Position an alle anderen: sofort oder gesammelt (ortBuendelMs) — je Person zählt nur die letzte. */
  function ortMelden(room, p) {
    if (!ortBuendelMs) {
      for (const q of verbunden(room)) if (q !== p && verstecken.ortFuer(room.versteck, q.id, p.id, q.ort, p.ort)) send(q.socketId, "pk:ort", { id: p.id, ...p.ort });
      return;
    }
    (room.ortPuffer ||= new Map()).set(p.id, { id: p.id, ...p.ort });
    if (room.ortTimer) return;
    room.ortTimer = setTimeout(() => {
      room.ortTimer = null;
      const liste = [...room.ortPuffer.values()];
      room.ortPuffer.clear();
      if (!rooms.has(room.code)) return;
      for (const q of verbunden(room)) {
        const fuer = liste.filter((o) => o.id !== q.id && verstecken.ortFuer(room.versteck, q.id, o.id, q.ort, o));
        if (fuer.length === 1) send(q.socketId, "pk:ort", fuer[0]);
        else if (fuer.length) send(q.socketId, "pk:orte", fuer);
      }
    }, ortBuendelMs);
    room.ortTimer.unref?.();
  }

  /**
   * Tanz aus dem Rad: alle sehen, was man tanzt — auch beim Laufen, bis man „stopp“ wählt. tempo (seit 27.11.2026):
   * wie schnell man tanzt (TANZ_TEMPI); ohne tanz ändert die Meldung nur das Tempo — auch mitten im Tanz.
   */
  function geste(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      p.aktivAm = now(); // (Kronkorken für Spielzeit: ein neuer Tanz zählt als aktiv)
      const tempo = daten.tempo === undefined ? null : Number(daten.tempo);
      if (tempo !== null && !TANZ_TEMPI.includes(tempo)) return { ok: false, error: "Dieses Tempo gibt es nicht." };
      if (daten.tanz === undefined && tempo !== null) {
        if (tempo === p.tanzTempo) return { ok: true };
        p.tanzTempo = tempo;
        for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:geste", { id: p.id, tempo });
        return { ok: true };
      }
      if (!TAENZE.includes(daten.tanz)) return { ok: false, error: "Diesen Tanz gibt es nicht." };
      if (p.sitz !== null && daten.tanz !== "stopp") return { ok: false, error: "Zum Tanzen musst du aufstehen." };
      if (p.stange && daten.tanz !== "stopp") return { ok: false, error: "An der Stange tanzt du schon." };
      const t = now();
      if (t < p.gesteAb) return { ok: true };
      p.gesteAb = t + GESTE_MS;
      p.tanz = daten.tanz === "stopp" ? null : daten.tanz;
      if (p.tanz && p.haltung) {
        // zum Tanzen steht man auf (Runde 49)
        p.haltung = null;
        senden(room);
      }
      if (tempo !== null) p.tanzTempo = tempo;
      // Tanzen macht schneller wieder dünn: den Bauch auf den Stand von jetzt setzen und das Tempo umstellen
      if (p.bauch && p.bauch.schnell !== !!p.tanz) {
        p.bauch = { stufe: Math.round(bauchJetzt(p.bauch, t) * 100) / 100, seit: t, schnell: !!p.tanz };
        for (const q of verbunden(room)) send(q.socketId, "pk:bauch", { id: p.id, bauch: p.bauch, serverNow: t });
      }
      for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:geste", { id: p.id, tanz: daten.tanz, tempo: p.tanzTempo });
      return { ok: true };
    });
  }

  /** An der Bar bestellen (art: bier | cocktail | kurzer): Man bekommt das Glas in die Hand. Getrunken wird mit schluck. */
  function trinken(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const o = p.ort;
      // (auch an der kleinen Bar auf der Dachterrasse)
      const anBar2 = !!o && o.e === 3 && Math.hypot(o.x - aussen.BAR2.x, o.z - aussen.BAR2.z) <= aussen.BAR2.nah;
      // (seit 29.11.2026 auch an der Bar in der Karaoke-Lobby, Ebene 4)
      const anBar3 = !!o && o.e === 4 && Math.hypot(o.x - aussen.BAR3.x, o.z - aussen.BAR3.z) <= aussen.BAR3.nah;
      // (seit Runde 59 auch an der Eisbar im Anbau rechts neben der Bar, Saalebene)
      const anEisbar = !!o && !(o.e || 0) && Math.hypot(o.x - aussen.EISBAR.x, o.z - aussen.EISBAR.z) <= aussen.EISBAR.nah;
      // (die Zone der großen Bar reicht nach x unbegrenzt — hinter der Saalwand im Anbau zählt aber nur die Eisbar)
      const imAnbau = !!o && !(o.e || 0) && o.x > 20.15;
      // (seit Runde 60 auch am Bierstand auf der Festwiese — nur dort gibt es Maß und Glühwein)
      const anWiese = !!o && !(o.e || 0) && Math.hypot(o.x - festwiese.WIESE_BAR.x, o.z - festwiese.WIESE_BAR.z) <= festwiese.WIESE_BAR.nah;
      if (GETRAENKE[daten.art]?.nur === "wiese" && !anWiese) return { ok: false, error: "Das gibt es nur am Bierstand auf der Festwiese." };
      // (Runde 62: die Eisbar hat eine eigene Karte — ihre Getränke gibt es nur dort, und dort nichts anderes)
      if (GETRAENKE[daten.art]?.nur === "eis" && !anEisbar) return { ok: false, error: "Das gibt es nur am Eistresen in der Eisbar." };
      if (anEisbar && GETRAENKE[daten.art]?.nur !== "eis") return { ok: false, error: "Am Eistresen gibt es nur die Karte der Eisbar." };
      if (!anBar2 && !anBar3 && !anEisbar && !anWiese && (!o || imAnbau || o.x < BAR_ZONE.x0 || o.z < BAR_ZONE.z0 || o.z > BAR_ZONE.z1)) return { ok: false, error: "Dafür musst du an die Bar." };
      const art = daten.art === undefined ? "bier" : daten.art;
      if (!Object.hasOwn(GETRAENKE, art) || art === "haus") return { ok: false, error: "Das hat der Barkeeper nicht." };
      const t = now();
      if (p.schicht) return { ok: false, error: "Du stehst hinter der Bar — erst Feierabend machen." };
      if (p.glas) return { ok: false, error: "Erst austrinken." };
      if (t < p.trinkAb) return { ok: false, error: "Einen Moment — der Barkeeper schenkt noch ein." };
      if (rauschJetzt(p.rausch, t) > RAUSCH_MAX - 1) return { ok: false, error: "Der Barkeeper schüttelt den Kopf: Du hast genug." };
      p.trinkAb = t + TRINK_MS;
      // Geheimnis: die letzten Bestellungen merken — stimmt die Folge, kommt der Hausdrink statt des Bestellten
      // (wo bestellt wurde, zählt mit: eine Bestellung der Folge muss oben an der Dachbar sein)
      p.bestellt = [...(p.bestellt || []), anBar2 ? `dach:${art}` : anBar3 ? `keller:${art}` : art].slice(-GEHEIM.hausdrink.length);
      const haus = p.bestellt.length === GEHEIM.hausdrink.length && p.bestellt.every((a, i) => a === GEHEIM.hausdrink[i]);
      if (haus) p.bestellt = [];
      // Barkeeper-Schicht (Runde 78): an der großen Bar im Saal mixt, wer Schicht hat — die Bestellung wird ein Zettel
      // (der Hausdrink kommt trotzdem: die Schicht mixt das Bestellte, der Gast bekommt den Hausdrink)
      if (!anBar2 && !anBar3 && !anEisbar && !anWiese && schichtDienst.aktiv(room)) {
        const b = schichtDienst.bestellen(room, p, art, daten.sorte, haus);
        if (b.ok) p.trinkAb = t + TRINK_MS;
        return b;
      }
      const bekommt = haus ? "haus" : art;
      // (Runde 84, Nutzer 4.12.2026: „die erweiterte auswahl an getränken … bei der mainbar bestellen“) — die Cocktails der
      // Mixstation mixt auch der Barkeeper: Sorte wie bei der Schicht (Glas und Farbe im Bild), stark wie jeder Cocktail
      const sorte = bekommt === "cocktail" && schichtRegeln.COCKTAILS.includes(daten.sorte) ? daten.sorte : null;
      p.glas = { art: bekommt, rest: GETRAENKE[bekommt].schlucke, ...(sorte ? { sorte } : {}) };
      for (const q of verbunden(room)) send(q.socketId, "pk:glas", { id: p.id, glas: p.glas, neu: true });
      if (haus) for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "geheim", wer: "hausdrink", id: p.id });
      return { ok: true, glas: p.glas };
    });
  }

  /** Einen Schluck aus dem Glas in der Hand: betrunkener (höchstens RAUSCH_MAX), das Glas wird leerer (leer = weg). */
  // (daten.weg, Runde 60: den Trichter wieder wegstecken — Nutzer: „falls keine 2. Person da ist“. Er geht nur zu zweit;
  // wer ihn allein in der Hand hatte, wurde ihn sonst nicht mehr los und konnte nichts anderes bestellen.)
  function schluck(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      if (daten.weg === true) {
        if (!p.glas || p.glas.art !== "trichter") return { ok: false };
        p.glas = null;
        for (const q of verbunden(room)) send(q.socketId, "pk:glas", { id: p.id, glas: null });
        return { ok: true, weg: true };
      }
      if (!p.glas) return { ok: false, error: "Du hast kein Glas — hol dir eins an der Bar." };
      const t = now();
      if (t < p.schluckAb) return { ok: true, still: true };
      if (p.sitz !== null && rauschJetzt(p.rausch, t) >= SCHLAF_AB) return { ok: false, error: "Du schläfst." };
      // der Trichter geht nur zu zweit: jemand anderes muss danebenstehen und ihn halten (der Nächste wird der Halter
      // — alle sehen, wie er den Trichter hochhält)
      let halter = null;
      if (p.glas.art === "trichter") {
        let nah = TRICHTER_NAH;
        for (const q of room.leute) {
          if (q === p || !q.connected || !steht(q) || !p.ort || !q.ort || (q.ort.e || 0) !== (p.ort.e || 0)) continue;
          const d = Math.hypot(p.ort.x - q.ort.x, p.ort.z - q.ort.z);
          if (d <= nah) {
            nah = d;
            halter = q;
          }
        }
        if (!halter) return { ok: false, error: "Den Trichter muss dir jemand halten — stell dich zu jemandem. Mit R steckst du ihn wieder weg." };
      }
      p.schluckAb = t + SCHLUCK_MS;
      const trinktHaus = p.glas.art === "haus";
      // (mal: von der Schicht stärker oder schwächer gemixt — Runde 78)
      const mal = typeof p.glas.mal === "number" && p.glas.mal >= 0.5 && p.glas.mal <= 1.6 ? p.glas.mal : 1;
      const voll = rauschJetzt(p.rausch, t) + GETRAENKE[p.glas.art].staerke * mal;
      p.rausch = { stufe: Math.round(Math.min(RAUSCH_MAX, voll) * 100) / 100, seit: t };
      p.glas = p.glas.rest > 1 ? { ...p.glas, rest: p.glas.rest - 1 } : null;
      for (const q of verbunden(room)) send(q.socketId, "pk:rausch", { id: p.id, ...p.rausch, glas: p.glas, serverNow: t, ...(halter ? { halter: halter.id } : {}) });
      // Hausdrink: wer davon trinkt, leuchtet eine Weile (alle sehen es)
      if (trinktHaus) for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "hausGlanz", id: p.id, ms: GEHEIM.glanzMs });
      // (bis 30.11.2026 kam hier ab Stufe 5,5 der Krankenwagen — jetzt holt ihn der Sturz von der VIP-Empore: absturz)
      return { ok: true, stufe: p.rausch.stufe };
    });
  }

  /**
   * Barkeeper-Schicht (Runde 78, schicht.js): an | aus | servieren { nr, drink } | tut { was }. Hinter die Bar geht nur,
   * wer im Saal vor der großen Bar steht (nicht im Anbau, nicht oben) und frei ist (nicht sitzend, nicht an einem Gerät,
   * nicht beim Verstecken).
   */
  function schicht(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      if (daten.art === "an" && !p.schicht) {
        const o = p.ort;
        const vorBar = !!o && !(o.e || 0) && o.x <= 20.15 && o.x >= BAR_ZONE.x0 && o.z >= BAR_ZONE.z0 && o.z <= BAR_ZONE.z1;
        if (!vorBar) return { ok: false, error: "Dafür musst du an die große Bar im Saal." };
        if (!steht(p) || p.haltung) return { ok: false, error: "Steh erst auf." };
        if (verstecken.spielt(room.versteck, p.id)) return { ok: false, error: "Nicht mitten im Versteckspiel." };
        if (p.bestellung) return { ok: false, error: "Warte erst auf dein Getränk." };
        loese(room, p);
      }
      return schichtDienst.aktion(room, p, daten);
    });
  }

  /** Sich übergeben, auf eigenen Wunsch: nur betrunken genug, nicht im Dauerfeuer, nicht im Schlaf. */
  function uebergeben(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const stufe = rauschJetzt(p.rausch, t);
      if (stufe < KOTZ_AB) return { ok: false, error: "Dir ist nicht schlecht genug." };
      if (p.sitz !== null && stufe >= SCHLAF_AB) return { ok: false, error: "Du schläfst." };
      if (p.stange || p.hockey !== null) return { ok: false, error: "Nicht hier." };
      if (t < p.kotzAb) return { ok: false, error: "Da kommt gerade nichts mehr." };
      // über der Kloschüssel: es bleibt keine Pfütze im Saal
      kotze(room, p, t + 300, daten.klo === true && imKlo(p.ort));
      return { ok: true };
    });
  }

  /** Mit jemandem anstoßen: beide halten ein Glas und stehen nah beieinander. Alle sehen (und hören) es. */
  function anstossen(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const q = room.leute.find((x) => x.id === daten.person && x.connected);
      if (!q || q === p) return { ok: false, error: "Mit wem?" };
      if (!p.glas) return { ok: false, error: "Du hast kein Glas — hol dir eins an der Bar." };
      if (!q.glas) return { ok: false, error: `${q.name} hat kein Glas.` };
      if (!p.ort || !q.ort || Math.hypot(p.ort.x - q.ort.x, p.ort.z - q.ort.z) > ANSTOSS_NAH) return { ok: false, error: "Geh näher heran." };
      const t = now();
      if (t < (p.anstossAb || 0) || t < (q.anstossAb || 0)) return { ok: true, still: true };
      p.anstossAb = t + ANSTOSS_MS;
      q.anstossAb = t + ANSTOSS_MS;
      for (const x of verbunden(room)) send(x.socketId, "pk:anstossen", { a: p.id, b: q.id, serverNow: t });
      return { ok: true };
    });
  }

  /**
   * Flaschendrehen in der Sitzecke: wer dort sitzt, dreht die Flasche auf dem Tisch. Sie bleibt bei jemandem stehen,
   * der in dieser Ecke sitzt (auch beim Dreher selbst); wann und wo, sagt der Server allen gleich.
   */
  // (seit Runde 55: Die Flasche zeigt auf jemand ANDEREN aus der Runde — allein zeigt sie auf einen selbst —, und dazu
  // würfelt der Server eine Aufgabe (Frontend dachSpiele.js AUFGABEN). Dieselbe Regel für die Sofa-Ecken im Saal und
  // die Kissen-Runde auf dem Dach, Ecke 3. Vorher galt Math.floor(sitz / 5) für jeden Platz — die Schwimmtiere 15/16
  // wären damit „Ecke 3“ gewesen.)
  const eckeVon = (sitz) => (sitz === null || sitz === undefined ? null : sitz < SOFA_SITZE ? Math.floor(sitz / 5) : SITZE[sitz]?.ecke ?? null);
  function flasche(socketId) {
    return mitPerson(socketId, (room, p) => {
      const ecke = eckeVon(p.sitz);
      if (ecke === null) return { ok: false, error: "Setz dich dafür an einen Tisch der Sitzecken oder in die Runde auf dem Dach." };
      const t = now();
      if (rauschJetzt(p.rausch, t) >= SCHLAF_AB) return { ok: false, error: "Du schläfst." };
      room.flaschen ||= {};
      if (t < (room.flaschen[ecke]?.ab || 0) + FLASCHE_MS + FLASCHE_PAUSE_MS) return { ok: true, still: true };
      const andere = room.leute.filter((q) => q !== p && q.connected && eckeVon(q.sitz) === ecke);
      const ziel = andere.length ? andere[Math.floor(random() * andere.length)] : p;
      const dreh = { ecke, ab: t, sitz: ziel.sitz, wer: ziel.id, von: p.id, runden: 3 + Math.floor(random() * 3), aufgabe: ziel === p ? null : Math.floor(random() * dach.AUFGABEN_ZAHL) };
      room.flaschen[ecke] = dreh;
      for (const x of verbunden(room)) send(x.socketId, "pk:flasche", { ...dreh, serverNow: t });
      return { ok: true };
    });
  }

  /**
   * Jemand übergibt sich (ab: Serverzeit, zu der es losgeht — nach dem Schluck): danach nüchterner, vor ihm liegt eine
   * Pfütze. Alle sehen es zur selben Zeit.
   */
  function kotze(room, p, ab, insKlo = false) {
    const t = now();
    p.kotzAb = ab + KOTZ_PAUSE_MS;
    p.rausch = { stufe: Math.round(Math.max(0, rauschJetzt(p.rausch, t) - KOTZ_NUECHTERN) * 100) / 100, seit: t };
    if (insKlo) {
      for (const q of verbunden(room)) send(q.socketId, "pk:kotzen", { id: p.id, ab, rausch: p.rausch, pfuetze: null, serverNow: t });
      return;
    }
    const o = p.ort || { x: 0, z: 0, r: 0 };
    room.pfuetzeNr += 1;
    const pfuetze = {
      nr: room.pfuetzeNr,
      x: runde(Math.max(-SAAL.x, Math.min(SAAL.x, o.x + Math.sin(o.r) * 1.15))),
      z: runde(Math.max(-SAAL.z, Math.min(SAAL.z, o.z + Math.cos(o.r) * 1.15))),
      ab: ab + 900, // sie entsteht, während es läuft
      bis: ab + PFUETZE_MS,
    };
    room.pfuetzen = [...room.pfuetzen.filter((f) => f.bis > t), pfuetze].slice(-PFUETZEN_MAX);
    for (const q of verbunden(room)) send(q.socketId, "pk:kotzen", { id: p.id, ab, rausch: p.rausch, pfuetze, serverNow: t });
  }

  /** Sich auf ein Sofa setzen (platz: Nummer aus SITZE): der Platz muss frei und in der Nähe sein. */
  function sitzen(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const s = Number.isInteger(daten.platz) ? SITZE[daten.platz] : null;
      if (!s) return { ok: false, error: "Diesen Platz gibt es nicht." };
      if (p.sitz === daten.platz) return { ok: true };
      if (room.leute.some((q) => q !== p && q.sitz === daten.platz)) return { ok: false, error: "Da sitzt schon jemand." };
      const o = p.ort;
      // (Plätze auf dem Dach — Runde 55 — nur von dort: vom Saal darunter liegt dieselbe Stelle nah, aber neun Meter tiefer)
      if (p.sitz === null && (!o || Math.hypot(o.x - s.x, o.z - s.z) > SITZ_NAH || (o.e || 0) !== (s.e || 0))) return { ok: false, error: s.dach ? "Geh näher heran." : "Geh näher ans Sofa." };
      if (p.sitz !== null && rauschJetzt(p.rausch, now()) >= SCHLAF_AB) return { ok: false, error: "Du schläfst tief und fest." };
      if (p.stange) return { ok: false, error: "Komm erst von der Stange herunter." };
      if (p.hockey !== null) return { ok: false, error: "Du spielst gerade Airhockey." };
      loese(room, p);
      p.sitz = daten.platz;
      p.ort = { x: s.x, z: s.z, r: runde(s.r), ...(s.e ? { e: s.e } : {}) };
      p.tanz = null;
      if (room.party.dj === p.id) partyRaum.verlaesst(room.party, p.id, room.leute); // der DJ, der sich aufs Sofa setzt, gibt das Pult frei
      senden(room);
      return { ok: true };
    });
  }

  /** Vom Sofa aufstehen — außer man schläft seinen Rausch aus. */
  function aufstehen(socketId) {
    return mitPerson(socketId, (room, p) => {
      if (p.sitz === null) return { ok: true };
      if (rauschJetzt(p.rausch, now()) >= SCHLAF_AB) return { ok: false, error: "Du schläfst tief und fest.", schlaeft: true };
      const s = SITZE[p.sitz];
      p.sitz = null;
      p.ort = { x: s.ab.x, z: s.ab.z, r: runde(s.r), ...(s.e ? { e: s.e } : {}) };
      senden(room);
      return { ok: true, ort: p.ort };
    });
  }

  /**
   * Hinsetzen oder hinlegen, wo man gerade ist (Runde 49, Nutzer: „hinsetzen / hinlegen können“): art "sitzt" |
   * "liegt" | null (aufstehen). Nur wer frei steht — nicht auf dem Sofa, an der Stange, an einem Gerät, auf dem Bett,
   * am Kreuz, auf dem Bullen oder in der Rutsche. Wer tanzt, hört dabei auf; wer losläuft, steht wieder auf (ort).
   */
  function haltung(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const art = daten.art ?? null;
      if (art !== null && !HALTUNGEN.includes(art)) return { ok: false, error: "So kannst du dich nicht hinlegen." };
      if (art === p.haltung) return { ok: true };
      if (art !== null) {
        if (!steht(p) || (p.rutscheBis && now() < p.rutscheBis)) return { ok: false, error: "Dafür musst du frei stehen." };
        if (!p.ort) return { ok: false, error: "Du bist noch nicht im Keller." };
        loese(room, p);
        p.tanz = null;
      }
      p.haltung = art;
      senden(room);
      return { ok: true };
    });
  }

  /**
   * Polonaise: sich hinten an jemanden hängen (person: ID) oder wieder loslassen (ohne person). Der eigene Browser
   * läuft dann hinter der Person her. Nicht im Kreis herum: Wer schon hinter mir hängt, den kann ich nicht anführen.
   */
  function folgen(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      if (daten.person === undefined || daten.person === null) {
        if (p.folgt === null) return { ok: true };
        p.folgt = null;
        senden(room);
        return { ok: true };
      }
      const ziel = room.leute.find((q) => q.id === daten.person);
      if (!ziel || ziel === p || !ziel.connected) return { ok: false, error: "Diese Person ist nicht da." };
      if (p.sitz !== null || p.stange || p.bett || p.kreuz) return { ok: false, error: "Dafür musst du stehen." };
      if (ziel.sitz !== null || ziel.stange || ziel.bett || ziel.kreuz) return { ok: false, error: `${ziel.name} läuft gerade nicht.` };
      if (!p.ort || !ziel.ort || Math.hypot(p.ort.x - ziel.ort.x, p.ort.z - ziel.ort.z) > FOLGE_NAH) return { ok: false, error: "Geh näher heran." };
      for (let x = ziel, n = 0; x && n < MAX_LEUTE; n += 1) {
        if (x.folgt === p.id) return { ok: false, error: `${ziel.name} hängt schon hinter dir.` };
        x = x.folgt === null ? null : room.leute.find((q) => q.id === x.folgt);
      }
      if (p.folgt === ziel.id) return { ok: true };
      if (room.kreis) {
        room.kreis.leute = room.kreis.leute.filter((id) => id !== p.id);
        if (!room.kreis.leute.length) room.kreis = null;
      }
      p.folgt = ziel.id;
      hinweis(room, `${p.name} hängt sich an ${ziel.name}.`);
      senden(room);
      return { ok: true };
    });
  }

  /** Tanzkreis: eröffnen (art „auf“ — gibt es schon einen, kommt man dazu), dazukommen („dazu“) oder gehen („raus“). */
  function kreis(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      if (daten.art === "raus") {
        if (!room.kreis || !room.kreis.leute.includes(p.id)) return { ok: true };
        room.kreis.leute = room.kreis.leute.filter((id) => id !== p.id);
        if (!room.kreis.leute.length) room.kreis = null;
        senden(room);
        return { ok: true };
      }
      if (daten.art !== "auf" && daten.art !== "dazu") return { ok: false, error: "Unbekannte Aktion." };
      if (p.sitz !== null || p.stange || p.bett || p.kreuz) return { ok: false, error: "Dafür musst du stehen." };
      if (!p.ort) return { ok: false, error: "Ungültige Position." };
      if (!room.kreis) {
        if (daten.art === "dazu") return { ok: false, error: "Gerade gibt es keinen Tanzkreis." };
        // die Mitte liegt, wo man steht — aber so, dass der ganze Ring auf die Tanzfläche passt
        room.kreis = { x: runde(Math.max(KREIS.x0, Math.min(KREIS.x1, p.ort.x))), z: runde(Math.max(KREIS.z0, Math.min(KREIS.z1, p.ort.z))), leute: [p.id], seit: now() };
        p.folgt = null;
        hinweis(room, `${p.name} eröffnet einen Tanzkreis.`);
        senden(room);
        return { ok: true };
      }
      if (room.kreis.leute.includes(p.id)) return { ok: true };
      if (Math.hypot(p.ort.x - room.kreis.x, p.ort.z - room.kreis.z) > KREIS.nah) return { ok: false, error: "Geh näher an den Tanzkreis." };
      if (room.kreis.leute.length >= KREIS.max) return { ok: false, error: "Der Tanzkreis ist voll." };
      room.kreis.leute.push(p.id);
      p.folgt = null;
      senden(room);
      return { ok: true };
    });
  }

  /** Sind die Gogo-Käfige gerade unterwegs? („Dach auf“ oder die Abfahrt läuft und die Tanzfläche hat sich gelöst — sie fahren in beide Richtungen mit.) */
  /** Ist die Achterbahn gerade unterwegs (vom Start bis die Luke wieder zu ist)? */
  function bahnLaeuft(room, t = now()) {
    const fl = room.party.flug;
    return !!fl && !!fl.bahn && t < fl.runter + partyRaum.FLUG_ENDE_MS;
  }

  function kaefigFliegt(room) {
    const fl = room.party.flug;
    const t = now();
    // (bei der Achterbahn und beim Kippboden bleiben die Käfige, wo sie sind)
    return !!fl && !fl.bahn && !fl.kipp && t > fl.ab + KAEFIG_AB_MS && t < (fl.runter ?? fl.ab + partyRaum.FLUG_MAX_MS) + partyRaum.FLUG_ENDE_MS;
  }

  /** An die Stange gehen (an: true — sie muss frei und nah sein) oder wieder herunterkommen (an: false). */
  function stange(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      if (daten.an === false) {
        if (!p.stange) return { ok: true };
        // Die Gogo-Käfige fliegen bei „Dach auf“ mit: Solange sie in der Luft sind, steigt niemand aus
        if (p.stange >= 3 && kaefigFliegt(room)) return { ok: false, error: "Der Käfig ist gerade unterwegs — aussteigen geht erst, wenn er wieder steht." };
        // (aus dem Käfig: unten vor seiner Treppe, die seit 27.11.2026 bis 2,3 m vor ihn reicht)
        p.ort = { x: stangeOrt(p.stange).x, z: runde(stangeOrt(p.stange).z + (p.stange >= 3 ? 2.9 : 2)), r: 0 };
        p.stange = false;
        senden(room);
        return { ok: true, ort: p.ort };
      }
      if (p.stange) return { ok: true };
      if (p.sitz !== null) return { ok: false, error: "Dafür musst du aufstehen." };
      // welche Stange: die genannte (nr 1 | 2), sonst die auf der eigenen Seite des Saals
      const nr = [1, 2, 3, 4].includes(daten.nr) ? daten.nr : p.ort && p.ort.x < 0 ? 2 : 1;
      const o = stangeOrt(nr);
      if (nr >= 3 && kaefigFliegt(room)) return { ok: false, error: "Der Käfig ist gerade unterwegs." };
      const dran = room.leute.find((q) => q.stange === nr);
      if (dran) return { ok: false, error: nr >= 3 ? `${dran.name} tanzt gerade im Käfig.` : `${dran.name} ist gerade an der Stange.` };
      if (!p.ort || Math.hypot(p.ort.x - o.x, p.ort.z - o.z) > STANGE.nah) return { ok: false, error: "Geh näher an die Stange." };
      loese(room, p);
      p.stange = nr;
      p.haltung = null;
      p.tanz = null;
      p.ort = { x: o.x, z: o.z, r: 0 };
      if (room.party.dj === p.id) partyRaum.verlaesst(room.party, p.id, room.leute);
      hinweis(room, nr >= 3 ? `${p.name} steigt in den Käfig.` : `${p.name} geht an die Stange.`);
      senden(room);
      return { ok: true };
    });
  }

  // ── Runde 22: Geld zuwerfen, Sprechblasen, Gesten zu zweit, Armdrücken ─────────────────────

  const steht = (p) => p.sitz === null && !p.stange && p.hockey === null && !p.geraet && p.arm === null && !p.bett && !p.kreuz && !p.bulle;

  /** Scheine je Stange: nur solange dort jemand tanzt — sonst sind sie weg. */
  function geldStand(room) {
    room.geld = room.geld.map((n, i) => (room.leute.some((q) => q.stange === i + 1) ? n : 0));
    return [...room.geld];
  }

  /** Wer vor einem Podest steht, wirft der Person an der Stange einen Schein zu. Reine Optik: kein Konto, kein Wert. */
  function geld(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const nr = daten.nr === 1 || daten.nr === 2 ? daten.nr : null;
      const dran = nr && room.leute.find((q) => q.stange === nr);
      if (!dran) return { ok: false, error: "An dieser Stange tanzt gerade niemand." };
      if (dran === p || !steht(p)) return { ok: false, error: "Dafür musst du vor dem Podest stehen." };
      const o = stangeOrt(nr);
      if (!p.ort || Math.hypot(p.ort.x - o.x, p.ort.z - o.z) > GELD_NAH) return { ok: false, error: "Geh näher an die Stange." };
      const t = now();
      if (t < p.geldAb) return { ok: true, still: true };
      p.geldAb = t + GELD_MS;
      geldStand(room);
      room.geld[nr - 1] = Math.min(GELD_MAX, room.geld[nr - 1] + 1);
      for (const q of verbunden(room)) send(q.socketId, "pk:geld", { von: p.id, nr, zahl: room.geld[nr - 1] });
      return { ok: true };
    });
  }

  /** Sprechblase über dem eigenen Kopf: ein kurzer Satz, den alle lesen. Betrunken kommt er verwaschen heraus. */
  function sagen(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const text = sauberText(daten.text);
      if (!text) return { ok: false, error: "Was willst du sagen?" };
      const t = now();
      const stufe = rauschJetzt(p.rausch, t);
      if (p.sitz !== null && stufe >= SCHLAF_AB) return { ok: false, error: "Du schläfst." };
      if (t < p.sagAb) return { ok: false, error: "Einen Moment — ein Satz nach dem anderen." };
      p.sagAb = t + SAG_MS;
      // Geheimnisse: das Richtige in der Nähe von Barkeeper, Türsteher oder Dönermann gesagt?
      if (p.ort && !p.ort.e) {
        const o = p.ort;
        const wer = o.x >= BAR_ZONE.x0 && o.z >= BAR_ZONE.z0 && o.z <= BAR_ZONE.z1 && GEHEIM.bar.wort.test(text) ? "bar"
          // (gefesselt — Geheimnis „Polizei“, Runde 70 — kann er niemanden hinauswerfen)
          : Math.hypot(o.x - GEHEIM.tuer.x, o.z - GEHEIM.tuer.z) <= GEHEIM.tuer.nah && GEHEIM.tuer.wort.test(text) && !tuerFessel(room, t) ? "tuer"
          : Math.hypot(o.x - aussen.DOENER.x, o.z - aussen.DOENER.z) <= GEHEIM.doener.nah && GEHEIM.doener.wort.test(text) ? "doener"
          : null;
        // „Prost“: alle in der Nähe, die ein Glas halten, heben es (der Rufer auch)
        if (GEHEIM.prost.wort.test(text)) {
          const ids = room.leute.filter((q) => q.connected && q.glas && q.ort && (q.ort.e || 0) === 0 && Math.hypot(q.ort.x - o.x, q.ort.z - o.z) <= GEHEIM.prost.nah).map((q) => q.id);
          if (ids.length) for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "prost", ids });
        }
        room.geheimAb ||= {};
        if (wer && t >= (room.geheimAb[wer] || 0)) {
          room.geheimAb[wer] = t + GEHEIM.ms;
          for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "geheim", wer, id: p.id });
        }
      }
      const raus = lallen(text, stufe, random);
      // so lange steht die Blase: lange Sätze länger
      const ms = Math.min(SAG_ZEIGT_MAX_MS, SAG_ZEIGT_MS + raus.length * 55);
      for (const q of verbunden(room)) send(q.socketId, "pk:sagt", { id: p.id, text: raus, ms });
      return { ok: true };
    });
  }

  /**
   * Gesten zu zweit (art: umarmen | five | kuss). Erst fragen (person = wen), der andere bekommt die Frage und macht
   * mit „ja“ mit (person = wer gefragt hat) — niemand wird ungefragt umarmt oder geküsst. Vom Küsschen bleibt beim
   * Gefragten ein Knutschfleck (bis zum Waschbecken).
   * Klaps (seit Runde 47, 28.11.2026 — Nutzer: „keine gemeinsame Aktion, sondern einfach eine Soloaktion, die man bei
   * Leuten mit dickem Arsch machen kann“): ohne Frage, nur bei jemandem mit Riesen-Hintern; geht sofort an alle (solo).
   */
  function zuzweit(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const q = room.leute.find((x) => x.id === daten.person && x.connected);
      if (!q || q === p) return { ok: false, error: "Mit wem?" };
      const t = now();
      const wach = (x) => !(x.sitz !== null && rauschJetzt(x.rausch, t) >= SCHLAF_AB);
      if (!steht(p)) return { ok: false, error: "Dafür musst du stehen." };
      if (!steht(q) || !wach(q)) return { ok: false, error: daten.art === "klaps" ? `An den Hintern von ${q.name} kommst du gerade nicht heran.` : `${q.name} hat gerade keine Hand frei.` };
      if (!p.ort || !q.ort || Math.hypot(p.ort.x - q.ort.x, p.ort.z - q.ort.z) > ZWEI_NAH) return { ok: false, error: "Geh näher heran." };
      if (daten.ja === true) {
        const f = q.frage;
        if (!f || f.an !== p.id || t > f.bis || f.art === "fesseln") return { ok: false, error: "Die Frage ist vorbei." };
        q.frage = null;
        if (f.art === "kuss") p.kuss = Math.min(KUSS_MAX, p.kuss + 1);
        for (const x of verbunden(room)) send(x.socketId, "pk:zuzweit", { a: q.id, b: p.id, art: f.art, kuss: p.kuss, serverNow: t });
        return { ok: true };
      }
      if (!ZWEI.includes(daten.art)) return { ok: false, error: "Das kenne ich nicht." };
      // Klaps auf den Hintern: nur, wenn der andere den Riesen-Hintern trägt — und ohne Frage
      if (daten.art === "klaps" && !q.teile.po) return { ok: false, error: `${q.name} hat dafür keinen Hintern an.` };
      if (t < p.zweiAb) return { ok: true, still: true };
      if (daten.art === "klaps") {
        p.zweiAb = t + ZWEI_MS;
        for (const x of verbunden(room)) send(x.socketId, "pk:zuzweit", { a: p.id, b: q.id, art: "klaps", solo: true, serverNow: t });
        return { ok: true };
      }
      p.zweiAb = t + ZWEI_MS;
      p.frage = { an: q.id, art: daten.art, bis: t + ZWEI_FRAGE_MS };
      if (q.socketId) send(q.socketId, "pk:frage", { von: p.id, art: daten.art, ms: ZWEI_FRAGE_MS });
      return { ok: true, fragt: true };
    });
  }

  /**
   * Essen in der Hand: holen (art „holen“ — an der Theke, ohne etwas in der Hand) und abbeißen (art „biss“). Jeder
   * Biss macht ein Stück nüchterner; nach dem letzten ist die Hand wieder leer.
   * was (Runde 84): "doener" (Bude vor der Tür, Standard) | "zuckerwatte" | "crepe" (Buden in der Gasse der Festwiese,
   * festwiese.js BUDEN_ESSEN; sorte aus deren Liste, sonst die erste). Kostet nichts — wie Döner und Getränke.
   * pk:doener { id, rest, neu?, biss?, speise? } — speise beim Holen (null = Döner), damit alle das Richtige sehen.
   */
  function doener(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const D = aussen.DOENER;
      if (p.sitz !== null && rauschJetzt(p.rausch, t) >= SCHLAF_AB) return { ok: false, error: "Du schläfst." };
      if (daten.art === "biss") {
        if (!p.doener) return { ok: false, error: "Du hast nichts zu essen — hol dir einen Döner an der Bude vor der Tür." };
        if (t < p.essAb) return { ok: true, still: true };
        p.essAb = t + D.bissMs;
        p.doener -= 1;
        const nuechtern = p.speise ? festwiese.BUDEN_ESSEN[p.speise.art].nuechtern : D.nuechtern;
        const stufe = rauschJetzt(p.rausch, t);
        if (stufe > 0 && nuechtern > 0) p.rausch = { stufe: Math.round(Math.max(0, stufe - nuechtern) * 100) / 100, seit: t };
        if (!p.doener) p.speise = null;
        for (const q of verbunden(room)) send(q.socketId, "pk:doener", { id: p.id, rest: p.doener, biss: true, rausch: p.rausch, serverNow: t });
        return { ok: true, rest: p.doener };
      }
      const was = daten.was === undefined || daten.was === "doener" ? "doener" : daten.was;
      const B = was === "doener" ? null : Object.hasOwn(festwiese.BUDEN_ESSEN, was) ? festwiese.BUDEN_ESSEN[was] : undefined;
      if (B === undefined) return { ok: false, error: "Das gibt es hier nicht." };
      if (!steht(p)) return { ok: false, error: "Dafür musst du stehen." };
      if (!B && (!p.ort || Math.hypot(p.ort.x - D.x, p.ort.z - D.z) > D.nah)) return { ok: false, error: "Geh an die Dönerbude vor der Tür." };
      if (B && (!p.ort || (p.ort.e || 0) || Math.hypot(p.ort.x - B.x, p.ort.z - B.z) > B.nah)) return { ok: false, error: `Geh an die ${was === "crepe" ? "Crêpe-Bude" : "Zuckerwatte-Bude"} auf der Festwiese.` };
      if (p.doener) return { ok: false, error: "Iss erst auf." };
      p.doener = B ? B.bisse : D.bisse;
      p.speise = B ? { art: was, sorte: B.sorten.includes(daten.sorte) ? daten.sorte : B.sorten[0] } : null;
      for (const q of verbunden(room)) send(q.socketId, "pk:doener", { id: p.id, rest: p.doener, neu: true, ...(p.speise ? { speise: { ...p.speise } } : {}) });
      return { ok: true, rest: p.doener, speise: p.speise };
    });
  }

  /**
   * Marshmallow an der Feuerschale auf dem Dach (Runde 55). art: "nehmen" (an der Dose), "halten" (über die Flammen —
   * die Röstzeit läuft, solange man hält), "los" (wieder weg vom Feuer), "essen". Alle sehen den Spieß und wie er bräunt:
   * pk:marsh { id, marsh: { roest, halt } | null }; beim Essen dazu pk:partyfx { art: "marsh", id, stufe }.
   */
  function marsh(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const o = p.ort;
      const aufDach = !!o && o.e === 3;
      const zeige = () => {
        for (const q of verbunden(room)) send(q.socketId, "pk:marsh", { id: p.id, marsh: p.marsh ? { roest: p.marsh.roest, halt: p.marsh.halt } : null, serverNow: t });
      };
      const amFeuer = aufDach && Math.hypot(o.x - dach.FEUERSCHALE.x, o.z - dach.FEUERSCHALE.z) <= dach.FEUERSCHALE.nah;
      // Röstzeit bis jetzt festschreiben (über dem Feuer höchstens MARSH.maxHalt am Stück — dann ist er ohnehin schwarz)
      const festschreiben = () => {
        if (!p.marsh?.halt) return;
        p.marsh.roest = Math.round(dach.marshRoest(p.marsh, t) * 100) / 100;
        p.marsh.halt = null;
      };
      if (daten.art === "nehmen") {
        if (p.marsh) return { ok: false, error: "Du hast schon einen am Spieß." };
        if (!aufDach || Math.hypot(o.x - dach.MARSH_DOSE.x, o.z - dach.MARSH_DOSE.z) > dach.MARSH_DOSE.nah) return { ok: false, error: "Die Marshmallows stehen auf dem Dach neben der Feuerschale." };
        if (p.sitz !== null && rauschJetzt(p.rausch, t) >= SCHLAF_AB) return { ok: false, error: "Du schläfst." };
        p.marsh = { roest: 0, halt: null };
        zeige();
        return { ok: true };
      }
      if (!p.marsh) return { ok: false, error: "Hol dir erst einen Marshmallow aus der Dose an der Feuerschale." };
      if (daten.art === "halten") {
        if (!amFeuer) return { ok: false, error: "Geh näher an die Feuerschale." };
        if (!p.marsh.halt) {
          p.marsh.halt = t;
          zeige();
        }
        return { ok: true };
      }
      if (daten.art === "los") {
        if (p.marsh.halt) {
          festschreiben();
          zeige();
        }
        return { ok: true };
      }
      if (daten.art === "essen") {
        if (t < (p.essAb || 0)) return { ok: true, still: true };
        festschreiben();
        const stufe = dach.marshStufe(p.marsh.roest);
        p.marsh = null;
        p.essAb = t + dach.MARSH.ms;
        zeige();
        for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "marsh", id: p.id, stufe });
        return { ok: true, stufe };
      }
      return { ok: false, error: "Das geht mit einem Marshmallow nicht." };
    });
  }

  /**
   * Rakete von der Rampe auf dem Dach (Runde 55): je Person alle 60 s, auf dem ganzen Dach höchstens alle 10 s. Alle
   * sehen sie zur selben Zeit steigen und platzen (Farbe: die des Blobs, im Browser aus dem Aussehen).
   */
  function rakete(socketId) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const o = p.ort;
      if (!o || o.e !== 3 || Math.hypot(o.x - dach.RAMPE.x, o.z - dach.RAMPE.z) > dach.RAMPE.nah) return { ok: false, error: "Die Raketen stehen auf dem Dach an der Rampe." };
      if (t < (p.raketeAb || 0)) return { ok: false, error: `Deine nächste Rakete ist in ${Math.ceil((p.raketeAb - t) / 1000)} Sekunden bereit.` };
      if (t < (room.raketeAb || 0)) return { ok: false, error: "Die Rampe wird gerade neu bestückt — gleich wieder." };
      p.raketeAb = t + dach.RAKETE.proPerson;
      room.raketeAb = t + dach.RAKETE.gesamt;
      room.raketeNr = (room.raketeNr || 0) + 1;
      for (const q of verbunden(room)) send(q.socketId, "pk:rakete", { id: p.id, nr: room.raketeNr, ab: t + dach.RAKETE.vor, serverNow: t });
      return { ok: true };
    });
  }

  /** Von der VIP-Empore Konfetti auf die Leute darunter werfen: nur wer oben steht, nicht im Dauerfeuer. */
  function konfetti(socketId) {
    return mitPerson(socketId, (room, p) => {
      if (p.ort?.e !== 2) return { ok: false, error: "Dafür musst du auf der Empore stehen." };
      const t = now();
      if (t < p.dingAb) return { ok: true, still: true };
      p.dingAb = t + DING_MS;
      for (const q of verbunden(room)) send(q.socketId, "pk:konfetti", { id: p.id });
      return { ok: true };
    });
  }

  // ── Karaoke-Kabinen (Runde 26) ─────────────────────────────────────────────────────────────
  // Jede Kabine hat ihr eigenes Lied: ein YouTube-Link, den jemand IN der Kabine einlegt. Der Server merkt sich nur,
  // welches Video seit wann läuft — abgespielt wird es in den Browsern der Leute, die in der Kabine stehen.
  /** daten.art: "lied" (link) | "stopp" | "titel" (nr, titel) | "ende" (nr) */
  function kabine(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const k = p.ort ? aussen.kabineBei(p.ort.x, p.ort.z, p.ort.e) : -1;
      if (k < 0) return { ok: false, error: "Dafür musst du in einer Karaoke-Kabine stehen." };
      const laeuft = room.kabinen[k];
      const t = now();
      if (daten.art === "lied") {
        const id = partyRaum.videoId(daten.link);
        if (!id) return { ok: false, error: "Das ist kein YouTube-Link." };
        if (t < p.kabAb) return { ok: false, error: "Nicht so schnell." };
        p.kabAb = t + KABINE_MS;
        room.kabNr += 1;
        room.kabinen[k] = { id, nr: room.kabNr, titel: "", von: p.name, startAt: t + KABINE_VORLAUF_MS, pauseBei: null };
      } else if (daten.art === "stopp") {
        if (!laeuft) return { ok: true };
        room.kabinen[k] = null;
      } else if (daten.art === "titel") {
        // den Titel kennt nur der Player im Browser: der Erste, der ihn meldet, trägt ihn ein
        if (!laeuft || laeuft.nr !== daten.nr || laeuft.titel || typeof daten.titel !== "string") return { ok: true };
        const titel = daten.titel.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ").trim().slice(0, 80);
        if (!titel) return { ok: true };
        laeuft.titel = titel;
      } else if (daten.art === "ende") {
        // das Lied ist zu Ende (meldet ein Browser in der Kabine) — nur, wenn es wirklich schon eine Weile läuft
        if (!laeuft || laeuft.nr !== daten.nr || t - laeuft.startAt < KABINE_ENDE_AB_MS) return { ok: true };
        room.kabinen[k] = null;
      } else return { ok: false };
      for (const q of verbunden(room)) send(q.socketId, "pk:kabine", { k, video: room.kabinen[k], serverNow: t });
      return { ok: true };
    });
  }

  // ── Sprachchat ─────────────────────────────────────────────────────────────────────────────
  // Der Server hört nichts mit: Er merkt sich nur, wer sein Mikrofon an hat, gibt die Zugangsdaten für den Vermittler
  // heraus und reicht weiter, was zwei Browser zum Verbinden austauschen. Der Ton selbst läuft über den Vermittler.

  /** Mikrofon an (dazu die Zugangsdaten für den Vermittler) oder aus. Alle erfahren es. */
  function sprach(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const an = daten.an === true;
      // hoeren: nur zuhören, ohne Mikrofon — so kommen die Durchsagen des DJs auch bei Leuten an, die den Sprachchat
      // nicht eingeschaltet haben. Für die anderen zählt so jemand nicht als „hat das Mikrofon an“.
      const hoert = an && daten.hoeren === true;
      const zugang = an ? sprachZugang(`${room.code}-${p.id}`, now()) : null;
      if (an && !zugang) return { ok: false, error: "Der Sprachchat ist auf diesem Server nicht eingerichtet." };
      if (p.sprach !== an || !!p.hoert !== hoert) {
        p.sprach = an;
        p.hoert = hoert;
        if (!an || hoert) durchsageAus(room, p);
        for (const q of verbunden(room)) send(q.socketId, "pk:sprachAn", { id: p.id, an: an && !hoert, hoert });
      }
      return an ? { ok: true, zugang } : { ok: true };
    });
  }

  /** Wer gerade eine Durchsage macht: nur der DJ, solange er auflegt und sein Mikrofon an hat (sonst null). */
  function durchsageVon(room) {
    const p = room.durchsage ? room.leute.find((x) => x.id === room.durchsage) : null;
    return p && p.connected && p.sprach && !p.hoert && room.party.dj === p.id ? p.id : null;
  }
  /** Die Durchsage dieser Person ist vorbei (losgelassen, Mikrofon aus, weg). */
  function durchsageAus(room, p) {
    if (room.durchsage !== p.id) return;
    room.durchsage = null;
    for (const q of verbunden(room)) send(q.socketId, "pk:durchsage", { id: null });
  }
  /**
   * Durchsage des DJs (seit 26.11.2026): Solange sie läuft, hören ihn alle im ganzen Partykeller in voller Lautstärke —
   * die Browser verbinden sich dafür mit ihm, egal wie weit sie weg stehen. an: false beendet sie.
   */
  function durchsage(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      if (daten.an !== true) {
        durchsageAus(room, p);
        return { ok: true };
      }
      if (room.party.dj !== p.id) return { ok: false, error: "Durchsagen macht der DJ am Pult." };
      if (!p.sprach || p.hoert) return { ok: false, error: "Für Durchsagen schalte den Sprachchat ein (Menü, Reiter „Sprachchat“)." };
      if (room.durchsage === p.id) return { ok: true };
      room.durchsage = p.id;
      for (const q of verbunden(room)) send(q.socketId, "pk:durchsage", { id: p.id });
      return { ok: true };
    });
  }

  /**
   * Zwei Browser verabreden ihre Verbindung: Angebot, Antwort und Wege (daten: { sdp } oder { ice }) werden nur an die
   * genannte Person weitergereicht — und nur, wenn beide ihr Mikrofon an haben.
   */
  /** Lied-Verlauf des Saals fürs Tablet (Runde 85): das neueste zuerst — das laufende Lied steht mit drin. */
  function verlauf(socketId) {
    return mitPerson(socketId, (room) => ({ ok: true, liste: partyRaum.verlaufFuer(room.party), nr: room.party.video ? room.party.video.nr : null }));
  }

  function signal(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const q = room.leute.find((x) => x.id === daten.an && x.connected && x.socketId);
      if (!q || q === p || !p.sprach || !q.sprach) return { ok: false };
      const d = daten.daten;
      if (!d || typeof d !== "object" || Array.isArray(d)) return { ok: false };
      const sauber = {};
      if (d.sdp && typeof d.sdp === "object" && typeof d.sdp.sdp === "string" && (d.sdp.type === "offer" || d.sdp.type === "answer")) sauber.sdp = { type: d.sdp.type, sdp: d.sdp.sdp };
      if (d.ice && typeof d.ice === "object") sauber.ice = d.ice;
      if (d.ende === true) sauber.ende = true;
      const text = JSON.stringify(sauber);
      if (text === "{}" || text.length > SIGNAL_MAX) return { ok: false };
      send(q.socketId, "pk:signal", { von: p.id, daten: sauber });
      return { ok: true };
    });
  }

  const armOrt = (seite) => ({ x: ARM.x, z: runde(ARM.z + (seite ? 1 : -1) * ARM.ab), r: runde(seite ? Math.PI : 0) });
  function armSenden(room, mehr = {}) {
    const stand = { ...armdruecken.sicht(room.arm), serverNow: now(), ...mehr };
    for (const q of verbunden(room)) send(q.socketId, "pk:arm", stand);
  }
  /** Jemand hört mit dem Armdrücken auf (geht weg, setzt sich, verschwindet). */
  function armAb(room, p) {
    if (p.arm === null) return;
    p.arm = null;
    armdruecken.verlasse(room.arm, p.id, now());
    armSenden(room);
  }

  /**
   * Armdrücken am Tresen: herantreten (art „an“, seite 0 oder 1 — aus der Nähe, die Seite muss frei sein), drücken
   * (art „druck“, taste 0 oder 1 im Wechsel) oder gehen (art „ab“). Regeln: armdruecken.js. Wer verliert, trinkt einen
   * Kurzen.
   */
  function arm(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      if (daten.art === "druck") {
        if (p.arm === null) return { ok: false, error: "Du stehst nicht am Tresen." };
        const r = armdruecken.druck(room.arm, p.id, daten.taste, t);
        if (!r) return { ok: true, still: true };
        if (r.sieg !== null) {
          const v = room.leute.find((q) => q.id === room.arm.spieler[1 - r.sieg]);
          if (v) {
            v.rausch = { stufe: Math.round(Math.min(RAUSCH_MAX, rauschJetzt(v.rausch, t) + GETRAENKE.kurzer.staerke) * 100) / 100, seit: t };
            for (const q of verbunden(room)) send(q.socketId, "pk:rausch", { id: v.id, ...v.rausch, glas: v.glas, serverNow: t });
          }
          // nach der Pause beginnt die Revanche von selbst
          const z = setTimeout(() => {
            if (rooms.get(room.code) === room && armdruecken.frisch(room.arm, now())) armSenden(room);
          }, armdruecken.ENDE_MS + 30);
          z.unref?.();
        }
        armSenden(room, r.sieg !== null ? { sieg: r.sieg } : {});
        return { ok: true };
      }
      if (daten.art === "ab") {
        if (p.arm === null) return { ok: true };
        const o = armOrt(p.arm);
        p.ort = { x: runde(o.x - 1.2), z: o.z, r: runde(Math.PI / 2) };
        armAb(room, p);
        senden(room);
        return { ok: true, ort: p.ort };
      }
      const seite = daten.seite === 1 ? 1 : daten.seite === 0 ? 0 : null;
      if (seite === null) return { ok: false, error: "Welche Seite?" };
      if (p.arm === seite) return { ok: true };
      if (p.sitz !== null || p.stange || p.hockey !== null) return { ok: false, error: "Dafür musst du stehen." };
      if (p.arm === null && (!p.ort || Math.hypot(p.ort.x - ARM.x, p.ort.z - ARM.z) > ARM.nah)) return { ok: false, error: "Geh näher an den Tresen." };
      if (room.arm.spieler[seite] !== null) return { ok: false, error: "Da steht schon jemand." };
      loese(room, p);
      armdruecken.setze(room.arm, seite, p.id, t);
      p.arm = seite;
      p.haltung = null;
      p.tanz = null;
      p.ort = armOrt(seite);
      if (room.party.dj === p.id) partyRaum.verlaesst(room.party, p.id, room.leute);
      senden(room);
      armSenden(room);
      return { ok: true, seite };
    });
  }

  /** Der Tisch rechnet einen Schritt und alle im Saal bekommen den Stand (dazu, was geschah: Schlag, Bande, Tor). */
  function hockeySchritt(room, dt) {
    const t = now();
    const was = airhockey.schritt(room.hockey, dt, t);
    // ts: Serverzeit des Stands — die Seiten rechnen den Puck von dort bis „jetzt“ weiter (Runde 46)
    const stand = { ...airhockey.sicht(room.hockey, t), ts: t, ...(was.length ? { was } : {}) };
    for (const q of verbunden(room)) send(q.socketId, "pk:hockey", stand);
  }
  /** Solange jemand am Tisch steht, läuft sein Zeitgeber; ist der Tisch leer (oder der Saal weg), hört er auf. */
  function hockeyTakt(room) {
    if (room.hockeyTimer) return;
    room.hockeyTimer = setInterval(() => {
      const leer = room.hockey.spieler[0] === null && room.hockey.spieler[1] === null;
      if (rooms.get(room.code) !== room || leer) {
        clearInterval(room.hockeyTimer);
        room.hockeyTimer = null;
        return;
      }
      try {
        hockeySchritt(room, HOCKEY_MS / 1000);
      } catch (e) {
        console.error("[partykeller] Airhockey:", e);
      }
    }, HOCKEY_MS);
    room.hockeyTimer.unref?.();
  }

  /**
   * Airhockey: an den Tisch treten (art „an“, seite 0 oder 1 — aus der Nähe, die Seite muss frei sein), den Schläger
   * führen („zug“ mit x, y im Tischmaß), einen selbst erkannten Schlag melden („schlag“, Runde 46) oder gehen („ab“).
   */
  function hockey(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      if (daten.art === "zug") {
        if (p.hockey === null) return { ok: false, error: "Du stehst nicht am Tisch." };
        airhockey.ziel(room.hockey, p.hockey, Number(daten.x), Number(daten.y));
        return { ok: true };
      }
      if (daten.art === "schlag") {
        // Runde 46: der Browser hat den Puck mit dem eigenen Schläger getroffen (airhockey.js schlag prüft das)
        if (p.hockey === null) return { ok: false };
        const t = now();
        if (!airhockey.schlag(room.hockey, p.hockey, daten, t)) return { ok: true, still: true };
        const stand = { ...airhockey.sicht(room.hockey, t), ts: t, was: ["schlag"], von: p.hockey }; // (von: wer schlug — der hat den Ton schon)
        for (const q of verbunden(room)) send(q.socketId, "pk:hockey", stand);
        return { ok: true };
      }
      if (daten.art === "ab") {
        if (p.hockey === null) return { ok: true };
        const seite = p.hockey;
        p.hockey = null;
        airhockey.verlasse(room.hockey, p.id);
        hockeySchritt(room, 0); // der Zeitgeber hört auf, wenn der Tisch leer ist: den letzten Stand noch hinausgeben
        p.ort = { x: runde(HOCKEY.x + (seite ? 1 : -1) * (HOCKEY.steh + 0.9)), z: HOCKEY.z, r: runde(seite ? -Math.PI / 2 : Math.PI / 2) };
        senden(room);
        return { ok: true, ort: p.ort };
      }
      if (daten.art !== "an") return { ok: false, error: "Unbekannte Aktion." };
      const seite = daten.seite;
      if (seite !== 0 && seite !== 1) return { ok: false, error: "Diese Seite gibt es nicht." };
      if (p.sitz !== null || p.stange) return { ok: false, error: "Dafür musst du stehen." };
      if (p.hockey === null && (!p.ort || Math.hypot(p.ort.x - HOCKEY.x, p.ort.z - HOCKEY.z) > HOCKEY.nah)) return { ok: false, error: "Geh näher an den Tisch." };
      if (!airhockey.setze(room.hockey, seite, p.id, daten.selbst === true)) return { ok: false, error: "Da spielt schon jemand." };
      loese(room, p);
      p.hockey = seite;
      p.haltung = null;
      p.tanz = null;
      // Stehplatz an der kurzen Seite, Blick über den Tisch
      p.ort = { x: runde(HOCKEY.x + (seite ? 1 : -1) * HOCKEY.steh), z: HOCKEY.z, r: runde(seite ? -Math.PI / 2 : Math.PI / 2) };
      if (room.party.dj === p.id) partyRaum.verlaesst(room.party, p.id, room.leute);
      hockeyTakt(room);
      senden(room);
      return { ok: true, seite };
    });
  }

  // ── Spaßraum: Darts, Greifautomat, Kicker (Runde 38) ──────────────────────────────────────────

  const imSpass = (p) => !!p.ort && (p.ort.e || 0) === 0 && aussen.zoneBei(p.ort.x, p.ort.z) === "spass";
  // (darfSpass steht weiter oben bei steht: ort() braucht es schon)

  /**
   * Darts: ein Pfeil auf die Stelle (u, v) der Scheibe nr — nur von der Wurflinie. Drei Pfeile sind eine Runde; die
   * beste Runde kommt an die Tafel. Alle sehen den Pfeil fliegen (pk:partyfx „dart“).
   */
  function dart(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const nr = daten.nr;
      const o = DARTS[nr];
      if (!o) return { ok: false, error: "Diese Scheibe gibt es nicht." };
      if (!darfSpass(p)) return { ok: false, error: SPASS_NEIN };
      if (!steht(p) || !imSpass(p) || Math.hypot(p.ort.x - o.x, p.ort.z - o.z) > DARTS_NAH) return { ok: false, error: "Stell dich an die Wurflinie." };
      if (t - p.dartAb < DART_MS) return { ok: false, error: "Langsam." };
      let runde = room.darts[nr];
      if (runde && runde.id !== p.id && !darts.fertig(runde) && t - runde.zuletzt < DARTS_FREI_MS) return { ok: false, error: `${runde.name} wirft gerade.` };
      if (!runde || runde.id !== p.id || darts.fertig(runde)) runde = room.darts[nr] = darts.neueRunde(p.id, p.name, t);
      p.dartAb = t;
      const w = darts.wurf(Number(daten.u), Number(daten.v), rauschJetzt(p.rausch, t), random);
      runde.pfeile.push(w);
      runde.summe += w.p;
      runde.zuletzt = t;
      let rekord = false;
      if (darts.fertig(runde)) {
        const liste = room.dartsBest.concat({ name: p.name, punkte: runde.summe });
        room.dartsBest = liste.sort((a, b) => b.punkte - a.punkte).slice(0, DARTS_BEST);
        rekord = room.dartsBest[0].punkte === runde.summe && room.dartsBest[0].name === p.name && runde.summe > 0;
      }
      const fx = { art: "dart", id: p.id, nr, u: w.u, v: w.v, p: w.p, feld: w.feld, n: runde.pfeile.length, summe: runde.summe, rekord };
      for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", fx);
      if (darts.fertig(runde)) {
        // (alle anderen bekommen es als Hinweis — wer wirft, sieht seine Runde ohnehin oben im Bild)
        const text = `${p.name} wirft ${runde.summe} Punkte${runde.summe === 180 ? " — 180!" : rekord ? " — beste Runde heute!" : "."}`;
        for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:hinweis", { text });
        senden(room);
      }
      return { ok: true, ...fx };
    });
  }

  /** Vom Greifautomaten oder Kicker gehen (auch beim Verlassen des Saals und beim Trennen). */
  function geraetAb(room, p) {
    const g = p.geraet;
    if (!g) return false;
    p.geraet = null;
    if (g.art === "flipper") {
      if (room.flipper[g.nr] === p.id) room.flipper[g.nr] = null;
      for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:flipper", { nr: g.nr, aus: true });
    } else if (g.art === "kicker") {
      kickerRegeln.verlasse(room.kicker, p.id, now(), random);
      kickerSchritt(room, 0);
    } else if (g.art === "billard") {
      billardRegeln.weg(room.billard, p.id, now());
      billardSenden(room);
    } else if (g.art === "greifer" && greiferRegeln.verlasse(room.greifer, p.id) && room.greiferTimer) {
      clearTimeout(room.greiferTimer);
      room.greiferTimer = null;
    }
    return true;
  }

  /** Greifautomat: Stand an alle (pk:greifer). */
  function greiferSenden(room) {
    const stand = greiferRegeln.sicht(room.greifer);
    for (const q of verbunden(room)) send(q.socketId, "pk:greifer", stand);
  }
  /** Fällt der Greifer, endet die Runde nach seiner Zeitleiste (greiferEnde): Gewinn in die Hand, Automat frei. */
  function greiferFallen(room) {
    greiferRegeln.fallen(room.greifer, now(), random);
    if (room.greiferTimer) clearTimeout(room.greiferTimer);
    room.greiferTimer = setTimeout(() => greiferEnde(room), greiferRegeln.ABLAUF.ende + 30);
    room.greiferTimer.unref?.();
    greiferSenden(room);
  }
  function greiferEnde(room) {
    room.greiferTimer = null;
    if (rooms.get(room.code) !== room) return;
    const g = room.greifer;
    const wer = room.leute.find((q) => q.id === g.id) || null;
    const gewinn = greiferRegeln.fertig(g, now(), random);
    if (gewinn === null) return;
    if (wer) {
      if (wer.geraet?.art === "greifer") wer.geraet = null;
      if (gewinn) {
        // das Tier landet in der rechten Hand (statt dem, was man dort hielt) — wie eine Sache vom Ort
        if (!wer.genommen.includes(gewinn)) wer.genommen.push(gewinn);
        wer.teile = sauberTeile({ ...wer.teile, ding: gewinn }, wer.admin, wer.vip, wer.besitz, wer.andenken, wer.vipMonate, wer.geschenke);
        for (const q of verbunden(room)) send(q.socketId, "pk:status", { id: wer.id, tablet: wer.tablet, stab: wer.stab, teile: wer.teile });
        if (wer.socketId) send(wer.socketId, "pk:gewinn", { ding: gewinn });
        for (const q of verbunden(room)) if (q !== wer) send(q.socketId, "pk:hinweis", { text: `${wer.name} hat ein Kuscheltier aus dem Greifautomaten gezogen!` });
      }
    }
    greiferSenden(room);
    senden(room);
  }

  /**
   * Greifautomat: davortreten (art „an“), den Greifer fahren („zug“ mit x, z im Automaten), fallen lassen („los“;
   * spätestens nach greifer.ZEIT_MS fällt er selbst) oder gehen („ab“, nur bevor er fällt).
   */
  function greifer(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const g = room.greifer;
      const t = now();
      const istDran = p.geraet?.art === "greifer" && g.id === p.id;
      if (daten.art === "zug") {
        if (!istDran) return { ok: false, error: "Du stehst nicht am Automaten." };
        if (t > g.ab + greiferRegeln.ZEIT_MS) {
          greiferFallen(room);
          return { ok: true, faellt: true };
        }
        if (greiferRegeln.ziel(g, Number(daten.x), Number(daten.z))) for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:greifer", { zug: true, x: g.x, z: g.z });
        return { ok: true };
      }
      if (daten.art === "los") {
        if (!istDran) return { ok: false, error: "Du stehst nicht am Automaten." };
        if (!g.faellt) greiferFallen(room);
        return { ok: true, faellt: { ...g.faellt } };
      }
      if (daten.art === "ab") {
        if (!istDran) {
          if (p.geraet?.art === "greifer") p.geraet = null;
          return { ok: true };
        }
        if (g.faellt) return { ok: false, error: "Warte, bis der Greifer zurück ist." };
        geraetAb(room, p);
        greiferSenden(room);
        senden(room);
        return { ok: true };
      }
      if (daten.art !== "an") return { ok: false, error: "Unbekannte Aktion." };
      if (istDran) return { ok: true };
      if (!darfSpass(p)) return { ok: false, error: SPASS_NEIN };
      if (!steht(p) || !imSpass(p) || Math.hypot(p.ort.x - GREIFER.x, p.ort.z - GREIFER.z) > GREIFER.nah) return { ok: false, error: "Stell dich vor den Greifautomaten." };
      if (g.id !== null) {
        const dran = room.leute.find((q) => q.id === g.id);
        // wer davor stand und gegangen ist (Verbindung weg), gibt den Automaten frei — sonst wartet man
        if (dran && dran.connected) return { ok: false, error: `${dran.name} spielt gerade.` };
        if (g.faellt) return { ok: false, error: "Gleich frei." };
        greiferRegeln.verlasse(g, g.id);
      }
      loese(room, p);
      greiferRegeln.start(g, p.id, p.name, t);
      // spätestens nach der Zeit fällt er von selbst (auch wenn der Browser nichts mehr schickt)
      if (room.greiferTimer) clearTimeout(room.greiferTimer);
      const nr = g.nr;
      room.greiferTimer = setTimeout(() => {
        room.greiferTimer = null;
        if (rooms.get(room.code) === room && g.nr === nr && g.id !== null && !g.faellt) greiferFallen(room);
      }, greiferRegeln.ZEIT_MS);
      room.greiferTimer.unref?.();
      p.geraet = { art: "greifer" };
      p.haltung = null;
      p.tanz = null;
      p.ort = { x: GREIFER.x, z: GREIFER.z, r: runde(Math.PI), e: 0 };
      if (room.party.dj === p.id) partyRaum.verlaesst(room.party, p.id, room.leute);
      greiferSenden(room);
      senden(room);
      return { ok: true, ab: t, zeit: greiferRegeln.ZEIT_MS };
    });
  }

  /** Der Kicker rechnet einen Schritt und alle im Saal bekommen den Stand (dazu, was geschah: Schuss, Bande, Tor). */
  function kickerSchritt(room, dt) {
    const was = kickerRegeln.schritt(room.kicker, dt, now(), random);
    const stand = { ...kickerRegeln.sicht(room.kicker, now()), ...(was.length ? { was } : {}) };
    for (const q of verbunden(room)) send(q.socketId, "pk:kicker", stand);
  }
  function kickerTakt(room) {
    if (room.kickerTimer) return;
    room.kickerTimer = setInterval(() => {
      const leer = room.kicker.spieler[0] === null && room.kicker.spieler[1] === null;
      if (rooms.get(room.code) !== room || leer) {
        clearInterval(room.kickerTimer);
        room.kickerTimer = null;
        return;
      }
      try {
        kickerSchritt(room, KICKER_MS / 1000);
      } catch (e) {
        console.error("[partykeller] Kicker:", e);
      }
    }, KICKER_MS);
    room.kickerTimer.unref?.();
  }

  /**
   * Kicker: an eine Seite treten (art „an“, seite 0 oder 1), die Stangen schieben („zug“ mit c von −1 bis 1),
   * schießen („schuss“) oder gehen („ab“). Steht nur einer am Tisch, spielt der Automat die andere Seite.
   */
  function kicker(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const k = room.kicker;
      const seite = p.geraet?.art === "kicker" ? p.geraet.seite : null;
      if (daten.art === "zug") {
        if (seite === null) return { ok: false, error: "Du stehst nicht am Kicker." };
        kickerRegeln.zug(k, seite, Number(daten.c));
        return { ok: true };
      }
      if (daten.art === "schuss") {
        if (seite === null) return { ok: false, error: "Du stehst nicht am Kicker." };
        kickerRegeln.schuss(k, seite, now());
        return { ok: true };
      }
      if (daten.art === "ab") {
        if (seite === null) return { ok: true };
        geraetAb(room, p);
        p.ort = { x: KICKER.x, z: runde(KICKER.z + (seite ? 1 : -1) * (KICKER.steh + 0.9)), r: runde(seite ? Math.PI : 0), e: 0 };
        senden(room);
        return { ok: true, ort: p.ort };
      }
      if (daten.art !== "an") return { ok: false, error: "Unbekannte Aktion." };
      const s = daten.seite;
      if (s !== 0 && s !== 1) return { ok: false, error: "Diese Seite gibt es nicht." };
      if (seite === s) return { ok: true, seite };
      if (!darfSpass(p)) return { ok: false, error: SPASS_NEIN };
      if (seite === null && (!steht(p) || !imSpass(p) || Math.hypot(p.ort.x - KICKER.x, p.ort.z - KICKER.z) > KICKER.nah)) return { ok: false, error: "Geh näher an den Kicker." };
      if (!kickerRegeln.setze(k, s, p.id, p.name, now(), random)) return { ok: false, error: "Da spielt schon jemand." };
      loese(room, p);
      p.geraet = { art: "kicker", seite: s };
      p.haltung = null;
      p.tanz = null;
      p.ort = { x: KICKER.x, z: runde(KICKER.z + (s ? 1 : -1) * KICKER.steh), r: runde(s ? Math.PI : 0), e: 0 };
      if (room.party.dj === p.id) partyRaum.verlaesst(room.party, p.id, room.leute);
      kickerTakt(room);
      kickerSchritt(room, 0);
      senden(room);
      return { ok: true, seite: s };
    });
  }

  /**
   * Flipper (Runde 39): an ein Gerät treten (art „an“, nr 0 … 2), die Kugel und die Klappen an die anderen weiterreichen
   * („zug“ mit b [u, v], f [links, rechts], p Punkte, k Kugel — höchstens zehnmal je Sekunde vom Browser), ein Spiel
   * melden („ende“ mit punkte → Bestenliste) oder gehen („ab“). Gespielt wird im Browser (Frontend flipper.js).
   */
  function flipper(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const g = p.geraet?.art === "flipper" ? p.geraet : null;
      if (daten.art === "zug") {
        if (!g) return { ok: false, error: "Du stehst an keinem Flipper." };
        const b = Array.isArray(daten.b) ? daten.b.slice(0, 2).map((v) => runde(Math.max(-1, Math.min(2, Number(v) || 0)))) : null;
        const f = Array.isArray(daten.f) ? daten.f.slice(0, 2).map((v) => (v ? 1 : 0)) : [0, 0];
        const fx = { nr: g.nr, b, f, p: Math.max(0, Math.floor(Number(daten.p) || 0)), k: Math.max(0, Math.min(9, Math.floor(Number(daten.k) || 0))) };
        for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:flipper", fx);
        return { ok: true };
      }
      if (daten.art === "ende") {
        if (!g) return { ok: false, error: "Du stehst an keinem Flipper." };
        const punkte = Math.max(0, Math.floor(Number(daten.punkte) || 0));
        const sek = Math.max(0, (t - p.flipperAb) / 1000);
        p.flipperAb = t;
        if (punkte > FLIPPER.sockel + sek * FLIPPER.jeSek) return { ok: false, error: "Das passt nicht zur Spielzeit." };
        if (!punkte) return { ok: true, rekord: false };
        const liste = room.flipperBest.concat({ name: p.name, punkte });
        room.flipperBest = liste.sort((a, b) => b.punkte - a.punkte).slice(0, FLIPPER.best);
        const rekord = room.flipperBest[0].punkte === punkte && room.flipperBest[0].name === p.name;
        for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:hinweis", { text: `${p.name} schafft ${punkte.toLocaleString("de-DE")} Punkte am Flipper${rekord ? " — neuer Rekord!" : "."}` });
        senden(room);
        return { ok: true, rekord };
      }
      if (daten.art === "ab") {
        if (!g) return { ok: true };
        geraetAb(room, p);
        p.ort = { x: runde(FLIPPER.orte[g.nr].x - 1.0), z: FLIPPER.orte[g.nr].z, r: runde(Math.PI / 2), e: 0 };
        senden(room);
        return { ok: true, ort: p.ort };
      }
      if (daten.art !== "an") return { ok: false, error: "Unbekannte Aktion." };
      const nr = daten.nr;
      const o = FLIPPER.orte[nr];
      if (!o) return { ok: false, error: "Diesen Flipper gibt es nicht." };
      if (g && g.nr === nr) return { ok: true, nr };
      if (!darfSpass(p)) return { ok: false, error: SPASS_NEIN };
      if (!steht(p) || !imSpass(p) || Math.hypot(p.ort.x - o.x, p.ort.z - o.z) > FLIPPER.nah) return { ok: false, error: "Stell dich vor den Flipper." };
      const dran = room.leute.find((q) => q.id === room.flipper[nr]);
      if (dran && dran !== p && dran.connected) return { ok: false, error: `${dran.name} spielt gerade.` };
      loese(room, p);
      room.flipper[nr] = p.id;
      p.geraet = { art: "flipper", nr };
      p.haltung = null;
      p.flipperAb = t;
      p.tanz = null;
      p.ort = { x: o.x, z: o.z, r: runde(Math.PI / 2), e: 0 };
      if (room.party.dj === p.id) partyRaum.verlaesst(room.party, p.id, room.leute);
      senden(room);
      return { ok: true, nr };
    });
  }

  /** In die Chips greifen — im Sitzen oder im Stehen an einer Schale: dicker (klingt ab, beim Tanzen schneller). */
  function essen(socketId) {
    return mitPerson(socketId, (room, p) => {
      const nah = p.ort && CHIPS_ORTE.some((c) => Math.hypot(c.x - p.ort.x, c.z - p.ort.z) <= CHIPS_NAH);
      if ((p.sitz === null || p.sitz >= SOFA_SITZE) && !nah) return { ok: false, error: "Die Chips stehen auf den Tischen der Sitzecken." };
      const t = now();
      if (rauschJetzt(p.rausch, t) >= SCHLAF_AB) return { ok: false, error: "Du schläfst." };
      if (t < p.essAb) return { ok: true, still: true };
      p.essAb = t + ESS_MS;
      p.bauch = { stufe: Math.round(Math.min(BAUCH_MAX, bauchJetzt(p.bauch, t) + CHIP) * 100) / 100, seit: t, schnell: false };
      for (const q of verbunden(room)) send(q.socketId, "pk:bauch", { id: p.id, bauch: p.bauch, biss: true, serverNow: t });
      return { ok: true, stufe: p.bauch.stufe };
    });
  }

  /** Jemandem, der auf dem Sofa seinen Rausch ausschläft, etwas ins Gesicht malen (das Motiv wählt der Zufall). */
  function malen(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const ziel = room.leute.find((q) => q.id === daten.person);
      const t = now();
      if (!ziel || ziel === p) return { ok: false, error: "Diese Person ist nicht da." };
      if (ziel.sitz === null || rauschJetzt(ziel.rausch, t) < SCHLAF_AB) return { ok: false, error: `${ziel.name} ist wach.` };
      if (p.sitz !== null && rauschJetzt(p.rausch, t) >= SCHLAF_AB) return { ok: false, error: "Du schläfst." };
      if (!p.ort || Math.hypot(p.ort.x - ziel.ort.x, p.ort.z - ziel.ort.z) > MAL_NAH) return { ok: false, error: "Geh näher heran." };
      if (ziel.gemalt.length >= MAL_MAX) return { ok: false, error: "In dem Gesicht ist kein Platz mehr." };
      if (t < p.malAb) return { ok: true, still: true };
      p.malAb = t + MAL_MS;
      const frei = Array.from({ length: MOTIVE }, (_, i) => i).filter((i) => !ziel.gemalt.includes(i));
      ziel.gemalt = [...ziel.gemalt, frei[Math.floor(random() * frei.length)]];
      for (const q of verbunden(room)) send(q.socketId, "pk:gemalt", { id: ziel.id, gemalt: ziel.gemalt, von: p.id });
      hinweis(room, `${p.name} malt ${ziel.name} etwas ins Gesicht.`);
      return { ok: true };
    });
  }

  /** Am Waschbecken im Klo: was einem ins Gesicht gemalt wurde, geht wieder ab. */
  function waschen(socketId) {
    return mitPerson(socketId, (room, p) => {
      if (!imKlo(p.ort)) return { ok: false, error: "Dafür musst du am Waschbecken stehen." };
      if (!p.gemalt.length && !p.kuss) return { ok: true, sauber: true };
      p.gemalt = [];
      p.kuss = 0; // Knutschflecken gehen mit ab
      for (const q of verbunden(room)) send(q.socketId, "pk:gemalt", { id: p.id, gemalt: [], kuss: 0, von: p.id });
      return { ok: true };
    });
  }

  /**
   * Ein Strich an die Kritzelwand im Klo: punkte = [[x, y], …] (0…1 über Breite und Höhe der Wand), farbe = Nummer
   * des Stifts. Alle im Saal bekommen ihn; wer später kommt, sieht die Wand im Saalstand.
   */
  function kritzeln(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      if (!imKlo(p.ort)) return { ok: false, error: "Dafür musst du im Klo an der Wand stehen." };
      const t = now();
      if (t < (p.kritzelAb || 0)) return { ok: true, still: true };
      const roh = Array.isArray(daten.punkte) ? daten.punkte.slice(0, KRITZEL_PUNKTE) : [];
      const punkte = [];
      for (const q of roh) {
        const x = Array.isArray(q) ? zahl(q[0]) : null;
        const y = Array.isArray(q) ? zahl(q[1]) : null;
        if (x === null || y === null) return { ok: false, error: "Ungültiger Strich." };
        punkte.push([Math.round(Math.max(0, Math.min(1, x)) * 1000) / 1000, Math.round(Math.max(0, Math.min(1, y)) * 1000) / 1000]);
      }
      if (!punkte.length) return { ok: false, error: "Ungültiger Strich." };
      const farbe = Number.isInteger(daten.farbe) && daten.farbe >= 0 && daten.farbe <= RADIERER ? daten.farbe : 0;
      p.kritzelAb = t + KRITZEL_MS;
      const dick = Number.isInteger(daten.dick) && daten.dick > 0 && daten.dick < KRITZEL_DICKEN ? daten.dick : 0;
      const strich = { p: punkte, f: farbe, ...(dick ? { d: dick } : {}) };
      room.kritzel = [...room.kritzel, strich].slice(-KRITZEL_MAX);
      room.updatedAt = t;
      for (const q of verbunden(room)) send(q.socketId, "pk:kritzel", { strich });
      return { ok: true };
    });
  }

  /**
   * Bierpong: ein Wurf auf die Stelle (x | y) des Tischs (Tischmaß, bierpong.js). Man steht dafür hinter einem Ende
   * und wirft auf die Becher des anderen. Alle sehen den Ball fliegen; wer am getroffenen Ende steht, trinkt.
   * pongEnde: an welchem Ende des Tischs q steht → 0 | 1 oder null (nicht dort, sitzt, an einem anderen Gerät).
   */
  function pongEnde(q) {
    if (!q.connected || !q.ort || q.sitz !== null || q.stange || q.hockey !== null) return null;
    const dx = q.ort.x - PONG.x;
    if (Math.hypot(dx, q.ort.z - PONG.z) > PONG.nah || Math.abs(dx) < bierpong.TISCH.l - 0.15) return null;
    return dx > 0 ? 1 : 0;
  }

  function pong(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const seite = p.ort ? pongEnde({ ...p, connected: true }) : null;
      if (seite === null) return { ok: false, error: "Stell dich an ein Ende des Bierpong-Tischs." };
      const x = zahl(daten.x);
      const y = zahl(daten.y);
      if (x === null || y === null) return { ok: false, error: "Ungültiger Wurf." };
      const t = now();
      if (t < (p.pongAb || 0)) return { ok: true, still: true };
      if (rauschJetzt(p.rausch, t) >= SCHLAF_AB && p.sitz !== null) return { ok: false, error: "Du schläfst." };
      // Züge (Runde 46): nach jedem Wurf das andere Ende — außer dort steht niemand; nie zwei Bälle in der Luft
      const besetzt = [false, false];
      for (const q of room.leute) {
        const e = pongEnde(q);
        if (e !== null) besetzt[e] = true;
      }
      besetzt[seite] = true;
      const nein = bierpong.darf(room.pong, seite, besetzt, t);
      if (nein === "zug") return { ok: false, error: "Das andere Ende ist dran." };
      if (nein) return { ok: true, still: true }; // ein Ball fliegt noch / das Spiel ist entschieden, gleich wird neu aufgebaut
      const w = bierpong.wurf(room.pong, seite, x, y, rauschJetzt(p.rausch, t), random, t, besetzt);
      if (!w) return { ok: true, still: true };
      p.pongAb = t + PONG_MS;
      room.updatedAt = t;
      for (const q of verbunden(room)) send(q.socketId, "pk:pong", { stand: bierpong.sicht(room.pong), wurf: { von: p.id, seite, x: w.x, y: w.y, treffer: w.treffer, tisch: w.tisch, sieg: w.sieg }, serverNow: t });
      if (w.treffer >= 0) {
        // wer am getroffenen Ende steht, trinkt (nach dem Flug des Balls sieht man es)
        for (const q of room.leute) {
          if (pongEnde(q) !== w.ziel) continue;
          q.rausch = { stufe: Math.round(Math.min(RAUSCH_MAX, rauschJetzt(q.rausch, t) + PONG_SCHLUCK) * 100) / 100, seit: t };
          for (const z of verbunden(room)) send(z.socketId, "pk:rausch", { id: q.id, ...q.rausch, glas: q.glas, serverNow: t, pong: true });
        }
      }
      if (w.sieg) {
        hinweis(room, `Bierpong: ${p.name} räumt den letzten Becher ab!`);
        if (room.pongTimer) clearTimeout(room.pongTimer);
        const verlierer = seite ? 0 : 1;
        room.pongTimer = setTimeout(() => {
          room.pongTimer = null;
          if (rooms.get(room.code) !== room) return;
          room.pong = bierpong.neu(now(), verlierer); // wer verloren hat, fängt das nächste Spiel an
          for (const q of verbunden(room)) send(q.socketId, "pk:pong", { stand: bierpong.sicht(room.pong), serverNow: now() });
        }, bierpong.NEU_MS);
        room.pongTimer.unref?.();
      }
      return { ok: true, treffer: w.treffer >= 0 };
    });
  }

  /** Billard (Runde 59): Stand an alle (pk:billard { stand }, dazu bei einem Stoß { stoss }). */
  function billardSenden(room, extra = {}) {
    const stand = billardRegeln.sicht(room.billard);
    for (const q of verbunden(room)) send(q.socketId, "pk:billard", { stand, serverNow: now(), ...extra });
  }
  /** Tischmaß (x längs, y quer) → Ort im Saal; Richtung im Tischmaß → Blickrichtung r (wie ort: 0 … 2π). */
  const billardImSaal = (x, y) => ({ x: runde(aussen.BILLARD_ORT.x + x), z: runde(aussen.BILLARD_ORT.z + y) });
  const billardBlick = (dx, dy) => runde((((Math.atan2(dx, dy) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)));
  /**
   * Billard im Anbau rechts neben der Bar (Runde 59): einsteigen (art „an“ — nah am Tisch, einer der zwei Plätze frei),
   * zielen („ziel“ mit dx/dy im Tischmaß: man steht dann hinter der Weißen am Tisch — die anderen sehen es; der Browser
   * schickt es ein paar Mal je Sekunde), stoßen („stoss“ mit dx, dy, kraft 0 … 1) oder gehen („ab“). Der Server rechnet
   * den ganzen Stoß (billard.js) und schickt allen den Stand davor, den Stoß und den Stand danach — jeder Browser spielt
   * ihn mit derselben Rechnung ab. Wer an den Tisch tritt, steht dort fest (p.geraet wie am Kicker).
   */
  function billard(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const st = room.billard;
      const platz = p.geraet?.art === "billard" ? p.geraet.platz : null;
      if (daten.art === "ab") {
        if (platz === null) return { ok: true };
        geraetAb(room, p);
        const w = billardRegeln.wartOrt(platz);
        // (neben dem eigenen Platz, Blick zur Tür in den Saal — vom Tisch weg stand man in der Ich-Sicht vor der Wand)
        p.ort = { ...billardImSaal(w.x, w.y + (platz ? 0.9 : -0.9)), r: runde(Math.PI * 1.5), e: 0 };
        senden(room);
        ortMelden(room, p); // (der Saalstand allein kam bei den anderen gegen die letzte Laufmeldung nicht an)
        return { ok: true, ort: p.ort };
      }
      if (daten.art === "ziel") {
        if (platz === null) return { ok: false, error: "Du spielst nicht Billard." };
        const ri = billardRegeln.richtung(daten.dx, daten.dy);
        if (!ri || st.k[0].drin) return { ok: true };
        const s = billardRegeln.stehOrt(st.k[0].x, st.k[0].y, ri[0], ri[1]);
        p.ort = { ...billardImSaal(s.x, s.y), r: billardBlick(ri[0], ri[1]), e: 0 };
        ortMelden(room, p);
        return { ok: true };
      }
      if (daten.art === "stoss") {
        if (platz === null) return { ok: false, error: "Du spielst nicht Billard." };
        const nein = billardRegeln.darf(st, platz, t);
        if (nein === "zug") return { ok: false, error: `${st.namen[st.dran] || "Der andere"} ist dran.` };
        if (nein) return { ok: true, still: true }; // (die Kugeln laufen noch / das Spiel ist entschieden)
        const s = billardRegeln.stoss(st, platz, daten.dx, daten.dy, daten.kraft, t);
        if (!s) return { ok: false, error: "Ungültiger Stoß." };
        room.updatedAt = t;
        const so = billardRegeln.stehOrt(s.vorher[0].x, s.vorher[0].y, s.dx, s.dy);
        p.ort = { ...billardImSaal(so.x, so.y), r: billardBlick(s.dx, s.dy), e: 0 };
        ortMelden(room, p);
        billardSenden(room, { stoss: { von: p.id, platz, ab: t, nr: st.nr, vorher: s.vorher, dx: s.dx, dy: s.dy, kraft: s.kraft, ms: s.ms, versenkt: s.versenkt, weisse: s.weisse } });
        if (st.sieger !== null) {
          // das Ergebnis erst, wenn die letzte Kugel gefallen ist (so lange läuft der Stoß in den Browsern); danach steht
          // es NEU_MS da, dann wird neu aufgebaut — wer verloren hat, fängt an
          if (room.billardTimer) clearTimeout(room.billardTimer);
          const spiel = st.spiel;
          room.billardTimer = setTimeout(() => {
            room.billardTimer = null;
            if (rooms.get(room.code) !== room || room.billard.spiel !== spiel) return;
            const b = room.billard;
            const text = b.sieger === -1 ? `Billard: unentschieden, ${b.punkte[0]}:${b.punkte[1]}.` : `Billard: ${b.namen[b.sieger] || "jemand"} gewinnt ${b.punkte[b.sieger]}:${b.punkte[1 - b.sieger]}!`;
            hinweis(room, text);
            room.billardTimer = setTimeout(() => {
              room.billardTimer = null;
              if (rooms.get(room.code) !== room || room.billard.spiel !== spiel) return;
              const alt = room.billard;
              room.billard = billardRegeln.neu(now(), alt, alt.sieger === 1 ? 0 : alt.sieger === 0 ? 1 : 0);
              billardSenden(room);
            }, billardRegeln.NEU_MS);
            room.billardTimer.unref?.();
          }, s.ms + 300);
          room.billardTimer.unref?.();
        }
        return { ok: true };
      }
      if (daten.art !== "an") return { ok: false, error: "Unbekannte Aktion." };
      if (platz !== null) return { ok: true, platz };
      if (!steht(p) || !p.ort || (p.ort.e || 0) !== 0 || Math.hypot(p.ort.x - aussen.BILLARD_ORT.x, p.ort.z - aussen.BILLARD_ORT.z) > aussen.BILLARD_ORT.nah) return { ok: false, error: "Geh näher an den Billardtisch." };
      const pl = billardRegeln.setze(st, p.id, p.name);
      if (pl === null) return { ok: false, error: `Am Tisch spielen schon ${st.namen.filter(Boolean).join(" und ")}.` };
      loese(room, p);
      p.geraet = { art: "billard", platz: pl };
      p.haltung = null;
      p.tanz = null;
      const w = billardRegeln.wartOrt(pl);
      p.ort = { ...billardImSaal(w.x, w.y), r: runde(pl ? Math.PI : 0), e: 0 };
      ortMelden(room, p); // (der Saalstand allein kam bei den anderen gegen die letzte Laufmeldung nicht an)
      if (room.party.dj === p.id) partyRaum.verlaesst(room.party, p.id, room.leute);
      // steht am anderen Platz niemand (oder ist der Platz, der dran ist, leer), ist man selbst dran
      if (st.plaetze[st.dran] === null || st.plaetze[st.dran] === p.id) {
        st.dran = pl;
        st.seit = t;
      }
      senden(room);
      billardSenden(room);
      return { ok: true, platz: pl };
    });
  }

  /** Eishockey (Runde 60): Stand an alle (pk:eishockey { stand, serverNow }). */
  function eishockeySenden(room) {
    const stand = eishockeyRegeln.sicht(room.eishockey);
    for (const q of verbunden(room)) send(q.socketId, "pk:eishockey", { stand, serverNow: now() });
  }
  /**
   * Eishockey auf der Eisfläche der Eisbar (Runde 60, eishockey.js): Wer den Puck anläuft oder schießt, meldet den Schlag
   * ({ x, z, vx, vz }); der Server prüft, setzt den Stand und rechnet einmal voraus, ob ein Tor fällt — dafür stellt er
   * einen Wecker (ein neuer Schlag hebt ihn auf). Fünf Tore gewinnen; danach geht es nach kurzer Pause bei 0:0 weiter.
   * Kein Anmelden: Rot verteidigt das Tor zur Bar hin, Blau das hintere — wer wohin spielt, machen die Leute aus.
   */
  function eishockey(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const st = room.eishockey;
      const t = now();
      const r = eishockeyRegeln.schlag(st, p, daten, t);
      if (!r.ok) return { ok: false, stand: eishockeyRegeln.sicht(st), serverNow: t };
      if (room.eisTimer) clearTimeout(room.eisTimer);
      room.eisTimer = null;
      const lauf = eishockeyRegeln.verlauf(st);
      if (lauf.tor) {
        const nr = st.nr;
        room.eisTimer = setTimeout(() => {
          room.eisTimer = null;
          if (rooms.get(room.code) !== room || room.eishockey.nr !== nr) return;
          const sieg = eishockeyRegeln.tor(room.eishockey, lauf.tor.seite, now());
          eishockeySenden(room);
          if (!sieg) return;
          const e = room.eishockey;
          hinweis(room, `Eishockey: ${eishockeyRegeln.TEAMS[e.sieger]} gewinnt ${e.tore[e.sieger]}:${e.tore[1 - e.sieger]}!`);
          room.eisTimer = setTimeout(() => {
            room.eisTimer = null;
            if (rooms.get(room.code) !== room) return;
            eishockeyRegeln.zurueck(room.eishockey, now());
            eishockeySenden(room);
          }, eishockeyRegeln.NEU_MS);
          room.eisTimer.unref?.();
        }, lauf.tor.ms);
        room.eisTimer.unref?.();
      }
      eishockeySenden(room);
      return { ok: true };
    });
  }

  /**
   * Was die Figur in den Händen hat: ein Tablet (schaut ins Menü oder aufs Pult-Tablet) und Leuchtstäbe (stab: 0 =
   * keine, sonst die Farbe). Jedes Feld ist für sich — was fehlt, bleibt, wie es war. Die anderen sehen beides.
   */
  function status(socketId, daten = {}, ctx = {}) {
    return mitPerson(socketId, (room, p) => {
      let neu = false;
      if (daten.tablet !== undefined && (daten.tablet === true) !== p.tablet) {
        p.tablet = daten.tablet === true;
        neu = true;
      }
      if (daten.stab !== undefined) {
        const stab = Number.isInteger(daten.stab) && daten.stab >= 0 && daten.stab <= STAB_MAX ? daten.stab : 0;
        if (stab !== p.stab) {
          p.stab = stab;
          neu = true;
        }
      }
      if (daten.teile !== undefined) {
        // (der Besitz frisch vom Laden: wer gerade für Kronkorken gekauft hat, trägt es sofort)
        if (typeof ctx.ladenBesitz === "function") p.besitz = besitzAus(ctx);
        const teile = sauberTeile(daten.teile, p.admin, p.vip, p.besitz, p.andenken, p.vipMonate, p.geschenke);
        // Kippe, Peitsche, Handschellen: nur, wer sie an ihrem Ort genommen hat (sonst bleibt die Hand leer)
        // (die Pistole des Türstehers ebenso: nur, wer sie ihm abgenommen hat — Runde 70)
        if ((DING_ORT[teile.ding] || TEILE_GEWINN.has(teile.ding) || teile.ding === PISTOLE) && !p.genommen.includes(teile.ding)) teile.ding = 0;
        // die Ledermaske: nur, wer sie am Haken im roten Zimmer aufgesetzt hat
        if (KOPF_ORT[teile.kopf] && !p.maske) teile.kopf = 0;
        // das Tier auf der Schulter: nur, wer es am Preisschalter im Casino gekauft hat (Runde 59)
        casino.teilePruefen(p, teile);
        if (JSON.stringify(teile) !== JSON.stringify(p.teile)) {
          p.teile = teile;
          neu = true;
        }
      }
      if (neu) for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:status", { id: p.id, tablet: p.tablet, stab: p.stab, teile: p.teile });
      return { ok: true };
    });
  }

  /** Die Sache in der Hand benutzen (in die Tröte blasen, die Konfetti-Kanone abfeuern): alle sehen es, auch man selbst. */
  /**
   * Am Automaten ziehen (nr 0 … 2): Der Server würfelt die drei Walzen; alle im Saal sehen sie drehen.
   * gewinn: 2 = drei Gleiche, 1 = zwei Gleiche, 0 = nichts. Es geht um nichts als die Ehre.
   */
  function automat(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const ort = AUTOMAT.orte[daten.nr];
      if (!ort) return { ok: false, error: "Diesen Automaten gibt es nicht." };
      if (p.ort?.e !== 2 || Math.hypot(p.ort.x - ort.x, p.ort.z - ort.z) > AUTOMAT.nah) return { ok: false, error: "Geh näher an den Automaten." };
      const t = now();
      // Pause je Automat (seit 27.11.2026): Man kann an allen dreien zugleich ziehen — vorher galt die Pause für alle
      // drei, und während einer lief, tat sich an den anderen nichts (Nutzer: „man kann nur einen gleichzeitig betätigen“)
      if (!p.automatAb || typeof p.automatAb !== "object") p.automatAb = {};
      if (t < (p.automatAb[daten.nr] || 0)) return { ok: true, still: true };
      // (seit Runde 59 im Casino: ein Zug kostet Jetons, Gewinne und Jackpot zahlt casino.js aus)
      const r = casino.automat(room, p, daten.nr);
      if (r.ok) p.automatAb[daten.nr] = t + AUTOMAT.ms;
      return r;
    });
  }

  /** Casino (Runde 59): setzen (Roulette, Glücksrad, Pferd), Blackjack, Preisschalter, Tresor — casino.js aktion. */
  function casinoAktion(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => casino.aktion(room, p, daten && typeof daten === "object" ? daten : {}));
  }

  /** Geheimnis: am Kaugummiautomaten auf der Straße ziehen — alle sehen die Blase. */
  function kaugummi(socketId) {
    return mitPerson(socketId, (room, p) => {
      const G = GEHEIM.kaugummi;
      if (!p.ort || p.ort.e || Math.hypot(p.ort.x - G.x, p.ort.z - G.z) > G.nah) return { ok: false, error: "Geh näher an den Automaten." };
      const t = now();
      if (t < (p.kaugummiAb || 0)) return { ok: true, still: true };
      p.kaugummiAb = t + G.ms;
      for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "kaugummi", id: p.id });
      return { ok: true };
    });
  }

  /** Geheimnis: dem Türsteher die Kippe aus der eigenen Hand geben — er geht dafür eine halbe Minute tanzen. */
  function kippe(socketId) {
    return mitPerson(socketId, (room, p) => {
      if (p.teile.ding !== 8) return { ok: false, error: "Du hast keine Kippe in der Hand." };
      if (!p.ort || p.ort.e || Math.hypot(p.ort.x - GEHEIM.tuer.x, p.ort.z - GEHEIM.tuer.z) > GEHEIM.tuer.nah) return { ok: false, error: "Geh näher zum Türsteher." };
      const t = now();
      if (tuerFessel(room, t)) return { ok: false, error: "Der Türsteher hat gerade keine Hand frei." };
      if (t < (room.kippeAb || 0)) return { ok: false, error: "Der Türsteher raucht noch." };
      room.kippeAb = t + GEHEIM.kippeMs;
      // (so lange ist er weg: tanzen und die zwei Wege durch die Tür — so lange lässt er sich auch nicht fesseln)
      room.steherWegBis = t + GEHEIM.tanzMs + 6000;
      p.teile = { ...p.teile, ding: 0 };
      p.genommen = p.genommen.filter((nr) => nr !== 8); // weggegeben: für die nächste wieder zum Aschenbecher
      for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "geheim", wer: "tuerTanz", id: p.id, ms: GEHEIM.tanzMs });
      senden(room);
      return { ok: true };
    });
  }

  /** Steht der Türsteher gerade gefesselt da? → room.tuerFessel oder null */
  function tuerFessel(room, t = now()) {
    const f = room.tuerFessel;
    return f && t < f.bis ? f : null;
  }
  /** Geheimnis „Polizei“ vorbei: Der Türsteher ist frei, die Pistole kommt aus der Hand, die sie hält (Runde 70). */
  function tuerFesselEnde(room) {
    const f = room.tuerFessel;
    if (room.tuerTimer) clearTimeout(room.tuerTimer);
    room.tuerTimer = null;
    if (!f) return;
    room.tuerFessel = null;
    const text = f.polizei ? "Die Polizei hat dir die Pistole abgenommen." : "Der Türsteher hat sich befreit und seine Pistole zurückgeholt.";
    for (const q of room.leute) {
      if (q.teile?.ding !== PISTOLE) continue;
      q.teile = { ...q.teile, ding: 0 };
      q.genommen = q.genommen.filter((nr) => nr !== PISTOLE);
      for (const x of verbunden(room)) if (x !== q) send(x.socketId, "pk:status", { id: q.id, tablet: q.tablet, stab: q.stab, teile: q.teile });
      // (der eigene Browser trägt seine Sachen selbst — er erfährt so, dass die Hand jetzt leer ist)
      if (q.connected && q.socketId) send(q.socketId, "pk:dingWeg", { ding: PISTOLE, text });
    }
    senden(room);
  }
  /** Das Ende der Fesselung planen (room.tuerFessel.bis). */
  function tuerFesselPlanen(room) {
    if (room.tuerTimer) clearTimeout(room.tuerTimer);
    const f = room.tuerFessel;
    if (!f) return;
    room.tuerTimer = setTimeout(() => {
      room.tuerTimer = null;
      if (rooms.get(room.code) !== room || room.tuerFessel !== f) return;
      tuerFesselEnde(room);
    }, Math.max(0, f.bis - now()) + 20);
    room.tuerTimer.unref?.();
  }

  /**
   * Geheimnis „Polizei“ (Runde 70) am Türsteher, art: „fesseln“ (mit den Handschellen in der Hand) oder „waffe“ (ist er
   * gefesselt, ihm die Pistole aus dem Holster ziehen). Den Schuss gibt es mit F (ding → schuss).
   */
  function steher(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const G = GEHEIM.tuer;
      if (!p.ort || p.ort.e || Math.hypot(p.ort.x - G.x, p.ort.z - G.z) > G.nah) return { ok: false, error: "Geh näher zum Türsteher." };
      if (!steht(p)) return { ok: false, error: "Dafür musst du stehen." };
      const f = tuerFessel(room, t);
      const allen = (q) => {
        for (const x of verbunden(room)) if (x !== q) send(x.socketId, "pk:status", { id: q.id, tablet: q.tablet, stab: q.stab, teile: q.teile });
      };
      if (daten.art === "fesseln") {
        if (p.teile.ding !== 13) return { ok: false, error: "Dafür brauchst du Handschellen." };
        if (f) return { ok: false, error: "Der Türsteher ist schon gefesselt." };
        if (t < (room.steherWegBis || 0)) return { ok: false, error: "Der Türsteher ist gerade nicht an der Tür." };
        // (während eines Einsatzes stehen Wagen und Truppe vor der Tür — dann nicht)
        if ((room.razzia && t < room.razzia.ab + RAZZIA_MS) || room.einsatzKommt) return { ok: false, error: "Nicht jetzt — die Polizei ist schon da." };
        room.tuerFessel = { von: p.id, ab: t, bis: t + TUER_FESSEL_MS, waffe: null, schuss: false };
        // die Handschellen bleiben am Türsteher: für die nächsten wieder ans Gestell im roten Zimmer
        p.teile = { ...p.teile, ding: 0 };
        p.genommen = p.genommen.filter((nr) => nr !== 13);
        allen(p);
        tuerFesselPlanen(room);
        // (erst der Stand, dann der Moment: so sieht jeder Browser ihn gefesselt, wenn das Klicken kommt)
        senden(room);
        for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "geheim", wer: "tuerFessel", id: p.id });
        return { ok: true, ding: 0 };
      }
      if (daten.art === "waffe") {
        if (!f) return { ok: false, error: "Die Pistole gibt er nicht freiwillig her." };
        if (f.waffe !== null) return { ok: false, error: "Das Holster ist leer." };
        const teile = sauberTeile({ ...p.teile, ding: PISTOLE }, p.admin, p.vip, p.besitz, p.andenken, p.vipMonate, p.geschenke);
        if (teile.ding !== PISTOLE) return { ok: false, error: "Das gibt es nur mit VIP-Pass." };
        f.waffe = p.id;
        if (!p.genommen.includes(PISTOLE)) p.genommen.push(PISTOLE);
        p.teile = teile;
        allen(p);
        senden(room);
        for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "geheim", wer: "tuerWaffe", id: p.id });
        return { ok: true, ding: PISTOLE };
      }
      return { ok: false, error: "Das kenne ich nicht." };
    });
  }

  /**
   * Der Schuss in die Luft (F mit der Pistole, Runde 70): alle hören und sehen ihn, wer in der Nähe steht, zuckt. Ist
   * Platz für einen Einsatz, kommt die Polizei; sonst befreit sich der Türsteher bald und nimmt die Pistole zurück.
   */
  function schuss(room, p, t) {
    const f = tuerFessel(room, t);
    if (!f || f.waffe !== p.id || f.schuss) return { ok: false, error: "Klick. Das Magazin ist leer." };
    f.schuss = true;
    p.dingAb = t + DING_MS;
    const nah = room.leute.filter((q) => q !== p && q.connected && q.ort && (q.ort.e || 0) === (p.ort?.e || 0) && p.ort && Math.hypot(q.ort.x - p.ort.x, q.ort.z - p.ort.z) <= SCHUSS_ZUCK).map((q) => q.id);
    for (const q of verbunden(room)) send(q.socketId, "pk:ding", { id: p.id, ding: PISTOLE, zucken: nah });
    if (einsatzFrei(room, t)) {
      hinweis(room, "Ein Schuss vor dem Club! Die Polizei ist unterwegs.");
      einsatzGleich(room, "polizei", SCHUSS_VOR_MS);
      // (einsatzStarten setzt das Ende genau auf das Hereinstürmen; bis dahin bleibt er sicher gefesselt)
      f.bis = t + SCHUSS_VOR_MS + TUER_FREI_NACH_MS + 1000;
    } else {
      const min = Math.ceil(Math.max(0, (room.einsatzAb || 0) - t) / 60000);
      if (p.socketId) send(p.socketId, "pk:hinweis", { text: min > 0 ? `Der Schuss hallt durch die Straße — aber die Polizei hat gerade woanders zu tun (noch ${min} min).` : "Der Schuss hallt durch die Straße — aber gerade kommt keine Polizei." });
      f.bis = t + TUER_FREI_OHNE_MS;
    }
    tuerFesselPlanen(room);
    return { ok: true };
  }

  /**
   * Kippe, Peitsche oder Handschellen an ihrem Ort in die Hand nehmen (DING_ORT) — statt dem, was man dort hielt.
   * kopf (seit 27.11.2026): die Ledermaske am Haken aufsetzen bzw., wenn man sie schon trägt, wieder absetzen (KOPF_ORT).
   */
  function nehmen(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      if (daten.kopf !== undefined) {
        const k = KOPF_ORT[daten.kopf];
        if (!k) return { ok: false, error: "Das gibt es hier nicht." };
        if (!steht(p)) return { ok: false, error: "Dafür musst du stehen." };
        if (!p.ort || (p.ort.e || 0) !== k.e || Math.hypot(p.ort.x - k.x, p.ort.z - k.z) > k.nah) return { ok: false, error: `Geh näher heran, um die ${k.name} zu nehmen.` };
        const ab = p.teile.kopf === daten.kopf;
        const teile = sauberTeile({ ...p.teile, kopf: ab ? 0 : daten.kopf }, p.admin, p.vip, p.besitz, p.andenken, p.vipMonate, p.geschenke);
        if (!ab && teile.kopf !== daten.kopf) return { ok: false, error: "Das gibt es nur mit VIP-Pass." };
        p.maske = !ab;
        p.teile = teile;
        for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:status", { id: p.id, tablet: p.tablet, stab: p.stab, teile: p.teile });
        return { ok: true, kopf: teile.kopf };
      }
      const o = DING_ORT[daten.ding];
      if (!o) return { ok: false, error: "Das gibt es hier nicht." };
      if (!steht(p)) return { ok: false, error: "Dafür musst du stehen." };
      if (!p.ort || (p.ort.e || 0) !== o.e || Math.hypot(p.ort.x - o.x, p.ort.z - o.z) > o.nah) return { ok: false, error: `Geh näher heran, um die ${o.name} zu nehmen.` };
      const teile = sauberTeile({ ...p.teile, ding: daten.ding }, p.admin, p.vip, p.besitz, p.andenken, p.vipMonate, p.geschenke);
      if (teile.ding !== daten.ding) return { ok: false, error: "Das gibt es nur mit VIP-Pass." };
      if (!p.genommen.includes(daten.ding)) p.genommen.push(daten.ding);
      p.teile = teile;
      for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:status", { id: p.id, tablet: p.tablet, stab: p.stab, teile: p.teile });
      return { ok: true, ding: daten.ding };
    });
  }

  /** Ans Andreaskreuz im roten Zimmer: festmachen (an: true) oder los (an: false). Immer nur eine Person. */
  function kreuz(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      if (daten.an === false) {
        if (!p.kreuz) return { ok: true };
        p.kreuz = false;
        p.ort = { x: KREUZ.ab.x, z: KREUZ.ab.z, r: 0, e: 2 };
        senden(room);
        return { ok: true, ort: p.ort };
      }
      if (p.kreuz) return { ok: true };
      if (!steht(p) || !p.ort || p.ort.e !== 2 || Math.hypot(p.ort.x - KREUZ.x, p.ort.z - KREUZ.z) > KREUZ.nah) return { ok: false, error: "Stell dich vor das Andreaskreuz im roten Zimmer." };
      if (room.leute.some((q) => q !== p && q.connected && q.kreuz)) return { ok: false, error: "Am Kreuz steht schon jemand." };
      loese(room, p);
      p.kreuz = true;
      p.haltung = null;
      p.tanz = null;
      p.ort = { x: KREUZ.x, z: KREUZ.z, r: 0, e: 2 };
      senden(room);
      return { ok: true, ort: p.ort };
    });
  }

  /** Aufs Bett im roten Zimmer legen (an: true) oder aufstehen (an: false) — gefesselt geht das nicht. */
  function bett(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      if (daten.an === false) {
        if (!p.bett) return { ok: true };
        if (p.fessel && t < p.fessel.bis) return { ok: false, error: "Du bist ans Bett gefesselt — rüttel dich los (Leertaste).", gefesselt: true };
        p.bett = false;
        p.fessel = null;
        p.ort = { x: BETT.ab.x, z: BETT.ab.z, r: Math.PI / 2, e: 2 };
        senden(room);
        return { ok: true, ort: p.ort };
      }
      if (p.bett) return { ok: true };
      if (!steht(p) || !p.ort || p.ort.e !== 2 || Math.hypot(p.ort.x - BETT.x, p.ort.z - BETT.z) > BETT.nah) return { ok: false, error: "Leg dich aufs Bett im roten Zimmer." };
      if (room.leute.some((q) => q !== p && q.connected && q.bett)) return { ok: false, error: "Auf dem Bett liegt schon jemand." };
      loese(room, p);
      p.bett = true;
      p.fessel = null;
      p.ort = { x: BETT.x, z: BETT.z, r: Math.PI / 2, e: 2 };
      senden(room);
      return { ok: true, ort: p.ort };
    });
  }

  /**
   * Rutsche (Runde 37): von der Dachterrasse in den Pool. Wer nah am Start steht, rutscht los; die Bahn rechnet jeder
   * Browser (Frontend rutsche.js), hier zählt nur die Zeit — währenddessen bleibt der Ort fest, danach steht man im
   * Pool (Ebene 0). Der Server setzt den Ort selbst (Zeitgeber), falls der Tab der Person gerade schläft.
   */
  /**
   * Geheimnis (seit 30.11.2026, Idee des Nutzers): Wer auf der VIP-Empore eine Weile gegen das lose Stück Geländer drückt,
   * meldet es (der Browser misst das Drücken) — das Geländer gibt nach, man stürzt in den Saal, bleibt liegen, und der
   * Krankenwagen kommt (Ablauf wie die Razzia). Hält ein Einsatz noch Pause, hält auch das Geländer (haelt: true).
   * Nirgends im Spiel erklärt.
   */
  function absturz(socketId) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      if (!darfSpass(p) || !steht(p) || !p.ort || (p.ort.e || 0) !== 2) return { ok: false };
      const { x, z } = p.ort;
      if (x < LOSE.x0 - LOSE.nah || x > LOSE.x1 + LOSE.nah || z > LOSE.kante + LOSE.nah) return { ok: false };
      if (!einsatzFrei(room, t)) return { ok: true, haelt: true };
      loese(room, p);
      p.rutscheBis = 0;
      // unten im Saal, gerade unter der Stelle (nicht neben die Pfosten); man schaut zur Tanzfläche
      const lx = Math.round(Math.max(LOSE.x0 + 0.3, Math.min(LOSE.x1 - 0.3, x)) * 100) / 100;
      const ziel = { x: lx, z: LOSE.landung };
      p.ort = { x: lx, z: LOSE.landung, r: LOSE.blick, e: 0 };
      const landet = t + ABSTURZ_MS;
      hinweis(room, `${p.name} ist von der VIP-Empore gestürzt — der Krankenwagen ist unterwegs!`);
      for (const q of verbunden(room)) {
        send(q.socketId, "pk:partyfx", { art: "absturz", id: p.id, ab: t, x: lx, serverNow: t });
        // (ab dem Aufprall liegt die Person für alle — bis die Schwestern sie wieder auf die Beine bringen)
        send(q.socketId, "pk:partyfx", { art: "umgekippt", id: p.id, ab: landet, serverNow: t, ziel });
      }
      einsatzGleich(room, "sanitaeter", ABSTURZ_MS + SANI_VOR_MS, { patient: p.id, ziel });
      senden(room);
      return { ok: true };
    });
  }

  // ── Aufzug (Runde 59: er fährt wirklich; Runde 60: man läuft selbst hinein und hinaus — Regeln in aufzug.js) ──
  // Nutzer 1.12.2026: „sollte er sich nicht öffnen, wodurch man rein kann, und dann schließen und öffnen statt wieder
  // teleportieren in den Fahrstuhl“. Eine Kabine je Saal (room.aufzug: wo, offen, fahrt). Hinter jeder Tür liegt
  // derselbe Kabinenraum; bei der Abfahrt setzt der Server alle, die drin stehen, an dieselbe Stelle der Kabine der
  // Ziel-Etage (die Tür ist zu — niemand sieht es). Der Stand geht bei jeder Änderung an alle (pk:partyfx aufzug { z })
  // und steht im Saalstand; Tür und Fahrt rechnet jeder Browser aus der Zeit.
  const aufzugVon = (room) => (room.aufzug ||= { wo: 0, offen: null, fahrt: null, rev: 0 });
  /** Den Stand auf jetzt bringen: eine angekommene Fahrt ist „Tür offen an der neuen Etage“. */
  function aufzugJetzt(room) {
    const z = aufzugVon(room);
    const s = aufzugRegeln.standBei(z, now());
    if (s !== z) {
      z.wo = s.wo;
      z.offen = s.offen;
      z.fahrt = null;
    }
    return z;
  }
  const aufzugSicht = (z) => ({
    wo: z.wo,
    offen: z.offen,
    fahrt: z.fahrt ? { ab: z.fahrt.ab, zu: z.fahrt.zu, los: z.fahrt.los, an: z.fahrt.an, von: z.fahrt.von, nach: z.fahrt.nach, leute: z.fahrt.leute, stecken: z.fahrt.stecken, ...(Number.isFinite(z.fahrt.offenAb) ? { offenAb: z.fahrt.offenAb } : {}) } : null,
    rev: z.rev,
  });
  function aufzugSenden(room) {
    const z = aufzugVon(room);
    z.rev += 1;
    const t = now();
    for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "aufzug", z: aufzugSicht(z), serverNow: t });
  }
  const aufzugSpaeter = (room, ms, fn) => {
    const timer = setTimeout(() => {
      if (rooms.has(room.code)) fn();
    }, Math.max(0, ms));
    timer.unref?.();
  };
  /** Wer steht im Kabinenraum der Etage e? */
  const aufzugDrin = (room, e) => room.leute.filter((q) => q.connected && q.ort && (q.ort.e || 0) === e && aufzugRegeln.inKabine(e, q.ort.x, q.ort.z));
  /** Die Tür geht von selbst zu, wenn die Zeit um ist — steht dann noch jemand drin, bleibt sie offen. */
  function aufzugZuPruefen(room) {
    const z = aufzugJetzt(room);
    if (z.fahrt || !z.offen) return;
    const t = now();
    if (t < z.offen.bis - 20) return void aufzugSpaeter(room, z.offen.bis - t, () => aufzugZuPruefen(room)); // (inzwischen verlängert)
    if (t > z.offen.bis + 200 || !aufzugDrin(room, z.wo).length) return;
    z.offen = { ab: z.offen.ab, bis: t + 3000 };
    aufzugSenden(room);
    aufzugSpaeter(room, 3000, () => aufzugZuPruefen(room));
  }
  /** Die Tür an der Etage öffnen, an der die Kabine steht (oder offen halten). */
  function aufzugOeffnen(room) {
    const z = aufzugJetzt(room);
    const t = now();
    z.offen = aufzugRegeln.oeffne(z, t);
    aufzugSenden(room);
    aufzugSpaeter(room, z.offen.bis - t, () => aufzugZuPruefen(room));
  }
  /** Abfahrt (die Tür ist zu): wer jetzt drin steht, fährt mit und steht ab sofort in der Kabine der Ziel-Etage. */
  function aufzugAbfahrt(room, geplant) {
    const z = aufzugVon(room);
    if (z.fahrt !== geplant) return;
    const t = now();
    const drin = aufzugDrin(room, geplant.von).slice(0, aufzugRegeln.AUFZUG_FAHRT.max);
    const fahrt = aufzugRegeln.abfahrt(geplant, drin.map((q) => q.id), room.aufzugGesteckt ?? null);
    z.fahrt = fahrt;
    if (fahrt.stecken) room.aufzugGesteckt = t;
    for (const q of drin) {
      const o = aufzugRegeln.umsetzen(fahrt.von, fahrt.nach, q.ort);
      q.ort = { ...q.ort, x: runde(o.x), z: runde(o.z), r: runde(((o.r % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)), e: fahrt.nach };
      ortMelden(room, q);
    }
    aufzugSenden(room);
    aufzugSpaeter(room, fahrt.an - t, () => {
      if (aufzugVon(room).fahrt !== fahrt) return;
      aufzugJetzt(room);
      aufzugSenden(room);
      aufzugSpaeter(room, aufzugRegeln.AUFZUG_FAHRT.offenMs, () => aufzugZuPruefen(room));
    });
  }
  /** Die Kabine losschicken (Tür schließt erst, wenn sie offen ist). */
  function aufzugStarte(room, nach) {
    const z = aufzugJetzt(room);
    const t = now();
    const fahrt = aufzugRegeln.planeFahrt(z, t, nach);
    z.fahrt = fahrt;
    z.offen = null;
    if (fahrt.los <= t) aufzugAbfahrt(room, fahrt);
    else {
      aufzugSenden(room);
      aufzugSpaeter(room, fahrt.los - t, () => aufzugAbfahrt(room, fahrt));
    }
    return { ok: true, los: fahrt.los };
  }
  /**
   * Eine gemeldete Stelle im Kabinenraum oder auf seiner Schwelle (aus ort()): Dort gelten nicht die Flächen der Etage
   * (im Untergeschoss liegt die Kabine im Schacht, außerhalb der Lobby). → Antwort oder null (nicht am Aufzug).
   */
  function aufzugOrt(room, p, x, z, r, daten) {
    const e = Number(daten.e) | 0;
    if (!aufzugRegeln.AUFZUG_ETAGEN.includes(e)) return null;
    const f = room.aufzug?.fahrt;
    const t = now();
    // wer mitfährt, steht schon in der Kabine der Ziel-Etage: eine verspätete Meldung von der alten Etage zählt nicht
    if (f && Array.isArray(f.leute) && f.leute.includes(p.id) && t < f.an && e !== f.nach) return { ok: true };
    if (!aufzugRegeln.inKabine(e, x, z, 0.449)) return null;
    if (p.sitz !== null || p.stange || p.hockey !== null || p.geraet || p.arm !== null || p.bett || p.kreuz || p.bulle) return null;
    if (!p.ort || Math.hypot(x - p.ort.x, z - p.ort.z) > 0.05 || Math.abs(r - p.ort.r) > 0.05) p.aktivAm = t;
    if (p.haltung && p.ort && Math.hypot(x - p.ort.x, z - p.ort.z) > HALTUNG_WEG) {
      p.haltung = null;
      senden(room);
    }
    p.ort = { x: runde(x), z: runde(z), r: runde(((r % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)), ...(e ? { e } : {}) };
    const n = zahl(daten.n);
    if (n !== null) p.ort.n = runde(Math.max(-1.2, Math.min(0.8, n)));
    ortMelden(room, p);
    // steht jemand in der Kabine und die Tür ist zu (sie ging gerade zu, als er hineinlief): wieder auf
    if (room.aufzug && aufzugRegeln.inKabine(e, x, z)) {
      const st = aufzugJetzt(room);
      if (!st.fahrt && st.wo === e && aufzugRegeln.tuerBei(st, e, t) === 0) aufzugOeffnen(room);
    }
    return { ok: true };
  }
  /**
   * pk:aufzug — art "ruf": an der Tür der eigenen Etage die Kabine rufen (steht sie schon da, geht die Tür auf);
   * { nach }: in der Kabine die Etage wählen (0 Saal, 3 Dach, 4 Untergeschoss; die eigene = Tür auf).
   * art "notruf" — GEHEIMNIS: nur wer feststeckt; die Antwort geht an alle in der Kabine.
   */
  function aufzug(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const z = aufzugJetzt(room);
      const f = z.fahrt;
      if (daten.art === "notruf") {
        if (!f || !f.stecken || !Array.isArray(f.leute) || !f.leute.includes(p.id)) return { ok: false };
        const s = aufzugRegeln.steckZeit(f);
        if (t < s.ab || t >= s.bis) return { ok: false };
        if (t < (f.notrufAb || 0)) return { ok: true };
        f.notrufAb = t + 3000;
        const text = aufzugRegeln.NOTRUF[(f.notrufe || 0) % aufzugRegeln.NOTRUF.length];
        f.notrufe = (f.notrufe || 0) + 1;
        for (const q of verbunden(room)) if (f.leute.includes(q.id)) send(q.socketId, "pk:partyfx", { art: "aufzugNotruf", text, serverNow: t });
        return { ok: true };
      }
      if (!p.ort) return { ok: false, error: "Dafür musst du stehen." };
      const hier = p.ort.e || 0;
      if (!aufzugRegeln.AUFZUG_ETAGEN.includes(hier)) return { ok: false, error: "Hier hält der Aufzug nicht." };
      const drin = aufzugRegeln.inKabine(hier, p.ort.x, p.ort.z, 0.449);
      if (daten.art === "ruf") {
        const l = aufzugRegeln.zuLokal(hier, p.ort.x, p.ort.z);
        if (!drin && Math.hypot(l.la, l.ld) > aufzugRegeln.AUFZUG_RUF_NAH) return { ok: false, error: "Stell dich vor die Aufzugtür." };
        if (f) return { ok: false, unterwegs: true, error: f.nach === hier ? "Der Aufzug ist gleich da." : "Der Aufzug ist gerade unterwegs — gleich noch mal." };
        if (z.wo === hier) {
          aufzugOeffnen(room);
          return { ok: true, offen: true };
        }
        return aufzugStarte(room, hier);
      }
      const nach = Number(daten.nach);
      if (!aufzugRegeln.AUFZUG_ETAGEN.includes(nach)) return { ok: false, error: "Diese Etage gibt es nicht." };
      if (!drin || hier !== z.wo) return { ok: false, error: "Steig erst in die Kabine." };
      if (f) return { ok: false, error: "Der Aufzug fährt schon." };
      if (nach === hier) {
        aufzugOeffnen(room);
        return { ok: true, offen: true };
      }
      return aufzugStarte(room, nach);
    });
  }

  /**
   * Riesenrad auf der Festwiese (Runde 59, Backend festwiese.js): am Tor E — man steigt in die nächste Gondel, die unten
   * vorbeikommt; wer kurz danach kommt, setzt sich dazu (zwei je Gondel). Eine Runde, dann steht man am Tor. Das Rad
   * dreht sich nach der Serverzeit; jeder Browser rechnet daraus, wo die Gondel ist.
   */
  function rad(socketId) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const R = festwiese.RAD_FAHRT;
      if (p.rad && t < p.rad.bis) return { ok: true, schon: true };
      if (!steht(p) || !p.ort || (p.ort.e || 0) !== 0 || Math.hypot(p.ort.x - R.tor.x, p.ort.z - R.tor.z) > R.nah + 0.4) return { ok: false, error: "Ins Riesenrad steigt man am Tor bei der Kasse." };
      room.radFahrten = (room.radFahrten || []).filter((f) => f.ab + festwiese.RAD_RUNDE_MS > t);
      const pl = festwiese.radPlatz(room.radFahrten, t);
      if (!pl) return { ok: false, error: "Alle Gondeln sind besetzt — gleich noch mal." };
      let f = room.radFahrten.find((x) => x.gondel === pl.gondel && x.ab === pl.ab);
      if (!f) {
        f = { gondel: pl.gondel, ab: pl.ab, leute: [] };
        room.radFahrten.push(f);
      }
      f.leute.push(p.id);
      loese(room, p);
      p.rad = { gondel: pl.gondel, platz: pl.platz, ab: pl.ab, bis: pl.bis };
      for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "rad", id: p.id, ...p.rad, serverNow: t });
      const aus = setTimeout(() => {
        if (!rooms.has(room.code) || !p.rad || p.rad.bis !== pl.bis) return;
        p.rad = null;
        p.ort = { x: runde(R.aus.x + pl.platz * 0.9), z: R.aus.z, r: 0, e: 0 }; // (Runde 60: Blick zum Club, das Rad im Rücken)
        senden(room);
      }, pl.bis - t);
      aus.unref?.();
      return { ok: true, ...p.rad };
    });
  }

  /**
   * Geisterbahn auf der Festwiese (Runde 71, Backend geisterbahn.js): an der Kasse E — man kommt in den nächsten Wagen,
   * der noch einen Platz hat (zwei je Wagen; wer kurz danach kommt, setzt sich dazu). Die Wagen fahren im festen Takt;
   * ab `ein` sitzt man im Wagen am Einstieg, um `ab` fährt er los, um `bis` steht man am Ausstieg.
   */
  function geister(socketId) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const K = geisterbahn.KASSE;
      if (p.geister && t < p.geister.bis) return { ok: true, schon: true, ...p.geister };
      if (p.rad && t < p.rad.bis) return { ok: false, error: "Erst aus dem Riesenrad aussteigen." };
      if (!steht(p) || !p.ort || (p.ort.e || 0) !== 0 || Math.hypot(p.ort.x - K.x, p.ort.z - K.z) > K.nah + 0.4) return { ok: false, error: "In die Geisterbahn steigt man an der Kasse ein." };
      room.geisterFahrten = (room.geisterFahrten || []).filter((f) => f.ab + geisterbahn.TAKT.fahrt * 1000 > t);
      const pl = geisterbahn.platz(room.geisterFahrten, t);
      if (!pl) return { ok: false, error: "Alle Wagen sind besetzt — gleich noch mal." };
      let f = room.geisterFahrten.find((x) => x.ab === pl.ab);
      if (!f) {
        f = { ab: pl.ab, leute: [] };
        room.geisterFahrten.push(f);
      }
      f.leute.push(p.id);
      loese(room, p);
      p.geister = { ab: pl.ab, bis: pl.bis, ein: pl.ein, platz: pl.platz, wagen: pl.wagen };
      for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "geister", id: p.id, ...p.geister, serverNow: t });
      const aus = setTimeout(() => {
        if (!rooms.has(room.code) || !p.geister || p.geister.bis !== pl.bis) return;
        p.geister = null;
        p.ort = { x: runde(geisterbahn.AUS.x + pl.platz * 0.9), z: geisterbahn.AUS.z, r: 0, e: 0 }; // (Blick zum Platz)
        senden(room);
      }, pl.bis - t);
      aus.unref?.();
      return { ok: true, ...p.geister };
    });
  }

  /**
   * Schießbude auf der Festwiese (Runde 59): art "start" an der Theke (einer zur Zeit), "ende" mit { treffer, punkte }.
   * Getroffen wird im Browser; der Server prüft Zahlen und Zeit (festwiese.js schiessErgebnis) und führt die Bestenliste.
   */
  function schiess(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const S = festwiese.SCHIESSBUDE;
      if (daten.art === "start") {
        if (!steht(p) || !p.ort || (p.ort.e || 0) !== 0 || Math.hypot(p.ort.x - S.stand.x, p.ort.z - S.stand.z) > S.nah + 0.5) return { ok: false, error: "Stell dich an die Theke der Schießbude." };
        const b = room.schiessbude;
        if (b && b.id !== p.id && t < b.ab + (S.sek + 8) * 1000) return { ok: false, error: "Da schießt gerade jemand." };
        room.schiessbude = { id: p.id, ab: t };
        for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:partyfx", { art: "schiessen", id: p.id, an: true });
        return { ok: true, ab: t };
      }
      if (daten.art !== "ende") return { ok: false };
      const b = room.schiessbude;
      if (!b || b.id !== p.id) return { ok: false };
      room.schiessbude = null;
      for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:partyfx", { art: "schiessen", id: p.id, an: false });
      const e = festwiese.schiessErgebnis(daten, (t - b.ab) / 1000);
      if (!e) return { ok: false, error: "Diese Runde zählt nicht." };
      const liste = (room.schiessBest || []).concat({ name: p.name, punkte: e.punkte });
      room.schiessBest = liste.sort((a, c) => c.punkte - a.punkte).slice(0, S.best);
      const rekord = e.punkte > 0 && room.schiessBest[0].punkte === e.punkte && room.schiessBest[0].name === p.name;
      for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "schiessBest", liste: room.schiessBest, von: p.id, punkte: e.punkte, rekord });
      // Preis (Runde 60): ab einer guten Runde ein Kuscheltier in die rechte Hand — wie am Greifautomaten
      const preis = festwiese.schiessPreis(e.punkte);
      if (preis) {
        if (!p.genommen.includes(preis)) p.genommen.push(preis);
        p.teile = sauberTeile({ ...p.teile, ding: preis }, p.admin, p.vip, p.besitz, p.andenken, p.vipMonate, p.geschenke);
        for (const q of verbunden(room)) send(q.socketId, "pk:status", { id: p.id, tablet: p.tablet, stab: p.stab, teile: p.teile });
        for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:hinweis", { text: `${p.name} hat an der Schießbude ein Kuscheltier gewonnen!` });
      }
      return { ok: true, ...e, rekord, preis };
    });
  }

  function rutsche(socketId) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      if (p.rutscheBis && t < p.rutscheBis) return { ok: true, still: true };
      if (!steht(p) || !p.ort || (p.ort.e || 0) !== 3 || Math.hypot(p.ort.x - RUTSCHE.start.x, p.ort.z - RUTSCHE.start.z) > RUTSCHE.nah) return { ok: false, error: "Die Rutsche startet hinten auf der Dachterrasse." };
      loese(room, p);
      p.rutscheBis = t + RUTSCHE.ms;
      p.haltung = null;
      p.ort = { x: RUTSCHE.start.x, z: RUTSCHE.start.z, r: -Math.PI / 2, e: 3 };
      for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "rutsche", id: p.id, ab: t, serverNow: t });
      const ankunft = setTimeout(() => {
        if (!rooms.has(room.code) || p.rutscheBis !== t + RUTSCHE.ms) return;
        p.ort = { x: RUTSCHE.landung.x, z: RUTSCHE.landung.z, r: 0, e: 0 };
        senden(room);
      }, RUTSCHE.ms);
      ankunft.unref?.();
      return { ok: true, ab: t };
    });
  }

  /**
   * Mechanischer Bulle im Spaßraum (Runde 37). an: true — aufsitzen (nah am Bullen, nur einer); der Server würfelt eine
   * Zahl, aus der jeder Browser dieselbe Bewegung rechnet (Frontend bulle.js). an: false — abgeworfen oder abgestiegen
   * (r: wohin man fliegt): die Zeit misst der Server selbst; die besten fünf kommen an die Tafel. Man landet auf der Matte.
   */
  function bulle(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      if (daten.an === false) {
        if (!p.bulle) return { ok: true };
        const sek = Math.round(Math.min(BULLE.maxS, Math.max(0, (t - p.bulle.ab) / 1000)) * 10) / 10;
        const r = Number.isFinite(Number(daten.r)) ? Number(daten.r) : 0;
        p.bulle = null;
        p.ort = { ...aussen.begehbar(runde(BULLE.x + Math.sin(r) * (BULLE.matte - 0.4)), runde(BULLE.z + Math.cos(r) * (BULLE.matte - 0.4))), r: runde(r), e: 0 };
        const liste = (room.bulleBest || []).concat({ name: p.name, sek });
        room.bulleBest = liste.sort((a, b) => b.sek - a.sek).slice(0, BULLE.best);
        const rekord = room.bulleBest[0].sek === sek && room.bulleBest[0].name === p.name;
        for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "bulleAb", id: p.id, sek, r: runde(r), rekord });
        hinweis(room, `${p.name} hält sich ${sek.toFixed(1).replace(".", ",")} s auf dem Bullen${rekord ? " — neuer Rekord!" : "."}`);
        senden(room);
        return { ok: true, sek, ort: p.ort };
      }
      if (p.bulle) return { ok: true };
      if (!darfSpass(p)) return { ok: false, error: SPASS_NEIN };
      if (!steht(p) || !p.ort || (p.ort.e || 0) !== 0 || Math.hypot(p.ort.x - BULLE.x, p.ort.z - BULLE.z) > BULLE.nah) return { ok: false, error: "Stell dich auf die Matte am Bullen." };
      const dran = room.leute.find((q) => q !== p && q.connected && q.bulle);
      if (dran) return { ok: false, error: `${dran.name} sitzt gerade auf dem Bullen.` };
      loese(room, p);
      p.bulle = { ab: t, seed: Math.floor(random() * 1000) };
      p.haltung = null;
      p.tanz = null;
      p.ort = { x: BULLE.x, z: BULLE.z, r: 0, e: 0 };
      for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "bulle", id: p.id, ab: t, seed: p.bulle.seed, serverNow: t });
      senden(room);
      return { ok: true, ab: t, seed: p.bulle.seed };
    });
  }

  /**
   * Hau den Lukas (seit 27.11.2026): art "an" nimmt den Hammer (vor dem Gerät, Spaßraum: nur mit Pass), "schlag"
   * schlägt zu (bei: Serverzeit, zu der der Browser geschlagen hat — höchstens LUKAS.spaet zurück), "ab" legt ihn
   * weg. Wer schlägt, steht fest (p.geraet wie am Greifautomaten). Alle sehen den Schlag (pk:partyfx lukas).
   */
  function lukas(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const g = p.geraet && p.geraet.art === "lukas" ? p.geraet : null;
      if (daten.art === "ab") {
        if (!g) return { ok: true };
        p.geraet = null;
        // (einen halben Schritt zurück, weg vom Turm)
        p.ort = { x: runde(LUKAS.steh.x - 0.5 * Math.sin(LUKAS.blick)), z: runde(LUKAS.steh.z - 0.5 * Math.cos(LUKAS.blick)), r: runde(LUKAS.blick), e: 0 };
        senden(room);
        return { ok: true, ort: p.ort };
      }
      if (daten.art === "schlag") {
        if (!g) return { ok: false, error: "Nimm erst den Hammer." };
        if (t < g.ab) return { ok: true, still: true }; // (der Klotz fliegt noch)
        const bei = Number.isFinite(Number(daten.bei)) ? Math.max(t - LUKAS.spaet, Math.min(t, Number(daten.bei))) : t;
        const kraft = lukasKraft(bei - g.ab, g.seed);
        const liste = (room.lukasBest || []).concat({ name: p.name, kraft });
        room.lukasBest = liste.sort((a, b) => b.kraft - a.kraft).slice(0, LUKAS.best);
        const rekord = kraft > 0 && room.lukasBest[0].kraft === kraft && room.lukasBest[0].name === p.name && room.lukasBest.filter((x) => x.kraft === kraft).length === 1;
        g.ab = t + LUKAS.pauseMs;
        g.seed = Math.floor(random() * 1000);
        for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "lukas", id: p.id, kraft, rekord, glocke: kraft >= LUKAS.glocke });
        if (kraft >= LUKAS.glocke || rekord) hinweis(room, kraft >= LUKAS.glocke ? `${p.name} haut den Lukas — die Glocke klingelt!` : `${p.name} schafft ${kraft} — neuer Rekord!`);
        senden(room);
        return { ok: true, kraft, ab: g.ab, seed: g.seed };
      }
      if (daten.art !== "an") return { ok: false, error: "Unbekannte Aktion." };
      if (g) return { ok: true, ab: g.ab, seed: g.seed };
      if (!darfSpass(p)) return { ok: false, error: SPASS_NEIN };
      if (!steht(p) || !imSpass(p) || Math.hypot(p.ort.x - LUKAS.steh.x, p.ort.z - LUKAS.steh.z) > LUKAS.nah) return { ok: false, error: "Stell dich vor den Lukas." };
      const dran = room.leute.find((q) => q !== p && q.connected && q.geraet && q.geraet.art === "lukas");
      if (dran) return { ok: false, error: `${dran.name} hat gerade den Hammer.` };
      loese(room, p);
      p.geraet = { art: "lukas", ab: t + 400, seed: Math.floor(random() * 1000) };
      p.haltung = null;
      p.tanz = null;
      p.ort = { x: LUKAS.steh.x, z: LUKAS.steh.z, r: runde(LUKAS.blick), e: 0 };
      if (room.party.dj === p.id) partyRaum.verlaesst(room.party, p.id, room.leute);
      senden(room);
      return { ok: true, ab: p.geraet.ab, seed: p.geraet.seed };
    });
  }

  /**
   * Security auf jemanden rufen (person): Zwei Security-Leute tragen die Person hinaus und werfen sie auf die Straße
   * (der Ablauf läuft in jedem Browser, die Person selbst stellt sich danach ans Ende der Straße). Nur mit VIP-Pass,
   * mit Pass vom Betreiber oder als Betreiber; nur auf jemanden, der im Saal steht; nie auf den Betreiber.
   */
  function security(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      if (!p.vip && !p.pass && !p.admin) return { ok: false, error: "Security rufen geht mit dem VIP-Pass." };
      const q = room.leute.find((x) => x.id === daten.person && x.connected);
      if (!q || q === p) return { ok: false, error: "Auf wen?" };
      if (q.admin) return { ok: false, error: "Den Betreiber trägt keiner hinaus." };
      const t = now();
      if (t < (p.securityAb || 0)) return { ok: false, error: "Die Security hat gerade zu tun." };
      if (t < (q.securityZielAb || 0)) return { ok: false, error: `${q.name} war eben erst dran.` };
      if (!q.ort || (q.ort.e || 0) !== 0 || aussen.zoneBei(q.ort.x, q.ort.z) !== "saal") return { ok: false, error: `Die Security kommt nur in den Saal — ${q.name} ist gerade woanders.` };
      if (!steht(q)) return { ok: false, error: `${q.name} sitzt oder spielt gerade.` };
      if (bahnLaeuft(room, t)) return { ok: false, error: "Die Security wartet, bis die Achterbahn zurück ist." };
      p.securityAb = t + SECURITY.rufMs;
      q.securityZielAb = t + SECURITY.ms + SECURITY.zielMs;
      loese(room, q);
      // Beim Wurf steht die Person für alle auf der Straße — auch wenn ihr eigener Browser gerade schläft (Tab im
      // Hintergrund: dann rechnet er nicht mit und meldete nie den neuen Ort)
      const wurf = setTimeout(() => {
        if (!rooms.has(room.code) || !room.leute.includes(q)) return;
        q.ort = { x: SECURITY.raus.x, z: SECURITY.raus.z, r: runde(Math.PI / 2) };
        for (const x of verbunden(room)) if (x !== q) send(x.socketId, "pk:ort", { id: q.id, ...q.ort });
      }, SECURITY.wurfMs);
      wurf.unref?.();
      const rollen = bauchJetzt(q.bauch, t) >= GEHEIM.rollen.bauch;
      for (const x of verbunden(room)) send(x.socketId, "pk:partyfx", { art: "security", an: q.id, von: p.id, ab: t, ort: { x: q.ort.x, z: q.ort.z }, serverNow: t, ...(rollen ? { rollen: true } : {}) });
      hinweis(room, `${p.name} ruft die Security für ${q.name}.`);
      return { ok: true };
    });
  }

  /** Hingefallen (art „rutsch“: in einer Pfütze ausgerutscht — der eigene Browser merkt es): alle anderen sehen es. */
  function faellt(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      if (daten.art !== "rutsch") return { ok: false };
      const t = now();
      if (t < (p.faelltAb || 0)) return { ok: true, still: true };
      p.faelltAb = t + FALL_MS;
      const r = zahl(daten.r);
      for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:partyfx", { art: "faellt", id: p.id, wie: "rutsch", r: r === null ? 0 : runde(r) });
      return { ok: true };
    });
  }

  /**
   * Handschellen am Bett (art): „fragen“ (person = wer auf dem Bett liegt; man braucht die Handschellen in der Hand),
   * „ja“ (person = wer gefragt hat — niemand wird ungefragt gefesselt), „los“ (wer gefesselt hat, macht die Person los)
   * und „ruetteln“ (wer gefesselt ist, rüttelt an den Handschellen; nach RUETTELN Rucken ist man frei).
   */
  function fesseln(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const frei = (x, von) => {
        x.fessel = null;
        for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "fessel", id: x.id, los: true, von });
        senden(room);
      };
      if (daten.art === "ruetteln") {
        if (!p.fessel || t >= p.fessel.bis) return { ok: true, los: true };
        if (t < p.ruettelAb) return { ok: true, still: true };
        p.ruettelAb = t + RUETTEL_MS;
        p.fessel.ruettel += 1;
        if (p.fessel.ruettel >= RUETTELN) {
          frei(p, p.id);
          return { ok: true, los: true };
        }
        for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "ruetteln", id: p.id });
        return { ok: true, rest: RUETTELN - p.fessel.ruettel };
      }
      const q = room.leute.find((x) => x.id === daten.person && x.connected);
      if (!q || q === p) return { ok: false, error: "Wen?" };
      if (daten.art === "los") {
        if (!q.fessel || t >= q.fessel.bis) return { ok: true };
        if (q.fessel.von !== p.id) return { ok: false, error: "Den Schlüssel hat jemand anderes." };
        frei(q, p.id);
        return { ok: true };
      }
      if (daten.art === "ja") {
        const f = q.frage;
        if (!f || f.an !== p.id || f.art !== "fesseln" || t > f.bis) return { ok: false, error: "Die Frage ist vorbei." };
        q.frage = null;
        if (!p.bett) return { ok: false, error: "Dafür musst du auf dem Bett liegen." };
        p.fessel = { von: q.id, bis: t + FESSEL_MS, ruettel: 0 };
        for (const x of verbunden(room)) send(x.socketId, "pk:partyfx", { art: "fessel", id: p.id, von: q.id, ms: FESSEL_MS });
        senden(room);
        return { ok: true };
      }
      if (daten.art !== "fragen") return { ok: false, error: "Das kenne ich nicht." };
      if (p.teile.ding !== 13) return { ok: false, error: "Dafür brauchst du Handschellen — sie hängen am Gestell im roten Zimmer." };
      if (!q.bett) return { ok: false, error: `${q.name} liegt nicht auf dem Bett.` };
      if (q.fessel && t < q.fessel.bis) return { ok: false, error: `${q.name} ist schon gefesselt.` };
      if (!p.ort || (p.ort.e || 0) !== 2 || Math.hypot(p.ort.x - BETT.x, p.ort.z - BETT.z) > BETT.nah + 0.6) return { ok: false, error: "Geh ans Bett." };
      if (t < p.zweiAb) return { ok: true, still: true };
      p.zweiAb = t + ZWEI_MS;
      p.frage = { an: q.id, art: "fesseln", bis: t + ZWEI_FRAGE_MS };
      if (q.socketId) send(q.socketId, "pk:frage", { von: p.id, art: "fesseln", ms: ZWEI_FRAGE_MS });
      return { ok: true, fragt: true };
    });
  }

  function ding(socketId) {
    return mitPerson(socketId, (room, p) => {
      if (!p.teile.ding) return { ok: false, error: "Du hast nichts in der Hand." };
      const t = now();
      if (t < p.dingAb) return { ok: true, still: true };
      // Geheimnis „Polizei“ (Runde 70): die Pistole des Türstehers — ein Schuss in die Luft
      if (p.teile.ding === PISTOLE) return schuss(room, p, t);
      const peitsche = p.teile.ding === 12;
      p.dingAb = t + (peitsche ? PEITSCHE.ms : DING_MS);
      // Peitsche: trifft den Nächsten, der vor einem steht oder liegt (gleiche Ebene, höchstens 60° neben der Blickrichtung)
      let an = null;
      if (peitsche && p.ort) {
        let nah = PEITSCHE.nah;
        for (const q of room.leute) {
          if (q === p || !q.connected || !q.ort || (q.ort.e || 0) !== (p.ort.e || 0)) continue;
          const dx = q.ort.x - p.ort.x;
          const dz = q.ort.z - p.ort.z;
          const d = Math.hypot(dx, dz);
          if (d > nah || d < 0.01 || (dx * Math.sin(p.ort.r) + dz * Math.cos(p.ort.r)) / d < 0.5) continue;
          nah = d;
          an = q.id;
        }
      }
      for (const q of verbunden(room)) send(q.socketId, "pk:ding", { id: p.id, ding: p.teile.ding, ...(an !== null ? { an } : {}) });
      // Geheimnis: mit der Kippe (Nr. 8) an einem Sofa der Sitzecken F → es brennt, die Feuerwehr rückt an
      if (p.teile.ding === 8 && p.ort && !p.ort.e && einsatzFrei(room, t)) {
        const sofa = BRENNBAR.find((b) => Math.hypot(p.ort.x - b.x, p.ort.z - b.z) <= BRENNBAR_NAH);
        if (sofa) {
          room.feuer = { ab: t, x: sofa.x, z: sofa.z };
          for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "feuer", ab: t, serverNow: t, x: sofa.x, z: sofa.z, von: p.id });
          hinweis(room, "Es brennt! Die Feuerwehr ist unterwegs.");
          einsatzGleich(room, "feuerwehr", FEUER_VOR_MS, { ziel: { x: sofa.x, z: sofa.z } });
        }
      }
      // Geheimnis: mit der Konfetti-Kanone (Nr. 7) steil nach oben auf die Discokugel → Spiegelregen für alle
      const G = GEHEIM.kugel;
      if (p.teile.ding === 7 && p.ort && !p.ort.e && (p.ort.n || 0) >= G.hoch && Math.hypot(p.ort.x - G.x, p.ort.z - G.z) <= G.nah && t >= (room.kugelAb || 0)) {
        room.kugelAb = t + G.ms;
        for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "kugelRegen", id: p.id });
      }
      return { ok: true };
    });
  }

  /** DJ werden, Video starten, Regler, Musikwünsche, Effekte (Regeln: party.js). */
  function party(socketId, daten = {}) {
    return mitPerson(socketId, (room, person) => {
      // während der Flut bleibt die Tanzfläche unten (das Wasser stünde sonst über dem Loch im Boden)
      if (daten.art === "flug" && room.flut && now() < room.flut.ab + FLUT_MS) return { ok: false, error: "Erst wenn das Wasser abgelaufen ist." };
      // (Verstecken im Dunkeln sperrt seit Runde 61 nichts mehr am Pult: Dunkel ist es nur im Bild der Mitspielenden)
      const r = partyRaum.aktion(room.party, person, room.leute, daten, now(), random);
      if (!r.ok) return r;
      if (r.hinweis) hinweis(room, r.hinweis);
      if (r.effekt) for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: r.effekt, von: person.id });
      // jemand hat den DJ bewertet: alle sehen kurz die Sterne über ihm (von wem, erfährt niemand)
      if (r.sterneFx) for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "sterne", wert: r.sterneFx, dj: room.party.dj });
      if (!r.still) {
        room.updatedAt = now();
        partySenden(room);
      }
      wechselPlanen(room);
      dropPlanen(room);
      showPlanen(room);
      // meine: die eigene Wertung für den DJ, wie der Server sie jetzt kennt; platz: wo der eigene Wunsch gelandet ist
      return { ok: true, ...(r.meine !== undefined ? { meine: r.meine } : {}), ...(r.platz ? { platz: r.platz } : {}), ...(r.viele ? { viele: r.viele } : {}) };
    });
  }

  /** Läuft ein Übergang, zur angekündigten Zeit das nächste Lied starten (party.js wechselFaellig). */
  function wechselPlanen(room) {
    if (room.wechselTimer) clearTimeout(room.wechselTimer);
    room.wechselTimer = null;
    const w = room.party.wechsel;
    if (!w) return;
    room.wechselTimer = setTimeout(() => {
      room.wechselTimer = null;
      if (rooms.get(room.code) === room && partyRaum.wechselFaellig(room.party, Math.max(now(), w.um))) partySenden(room);
    }, Math.max(0, w.um - now()) + 15);
    room.wechselTimer.unref?.();
  }

  /** Hat das laufende Lied eine Dropzeit, zur rechten Zeit von selbst anzählen (party.js dropFaellig). */
  /**
   * Lichtshow des DJs (party.js showFaellig, Runde 48): zur Zeit des nächsten Schritts Einstellungen setzen und Effekte
   * an alle schicken, dann den folgenden planen. Nach jeder Aktion am Pult neu geplant (Pause, Spulen, neues Lied).
   */
  function showPlanen(room) {
    if (room.showTimer) clearTimeout(room.showTimer);
    room.showTimer = null;
    const um = partyRaum.showNaechster(room.party, now());
    if (um === null) return;
    room.showTimer = setTimeout(() => {
      room.showTimer = null;
      if (rooms.get(room.code) !== room) return;
      const r = partyRaum.showFaellig(room.party, Math.max(now(), um));
      if (r) {
        for (const art of r.effekte) for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art, von: room.party.dj });
        if (r.geaendert) partySenden(room);
      }
      showPlanen(room);
    }, Math.max(0, Math.min(2 ** 31 - 1, um - now())));
    room.showTimer.unref?.();
  }

  function dropPlanen(room) {
    if (room.dropTimer) clearTimeout(room.dropTimer);
    room.dropTimer = null;
    const um = partyRaum.dropUm(room.party);
    if (um === null) return;
    room.dropTimer = setTimeout(() => {
      room.dropTimer = null;
      if (rooms.get(room.code) === room && partyRaum.dropFaellig(room.party, now())) partySenden(room);
    }, Math.max(0, um - partyRaum.DROP_VORLAUF_MS - now()));
    room.dropTimer.unref?.();
  }

  /**
   * Hüpfburg (Runde 71): h = Höhe des Hüpfers, der gerade beginnt (m über dem Polster). Nur auf dem Polster; die Bahn
   * rechnet jeder Browser selbst (Frontend huepfburg.js huepfStand) — ohne Meldung hüpft man dort mit der Grundhöhe.
   */
  function huepf(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const h = typeof daten?.h === "number" ? daten.h : NaN;
      if (!Number.isFinite(h) || h <= 0) return { ok: false };
      if (p.sitz !== null || p.stange || p.hockey !== null || p.bett || p.kreuz) return { ok: false };
      const H = HUEPFBURG;
      const o = p.ort;
      if (!o || (o.e || 0) !== 0 || o.x < H.x0 - H.rand || o.x > H.x1 + H.rand || o.z < H.z0 - H.rand || o.z > H.z1 + H.rand) return { ok: false };
      const t = now();
      if (t < p.huepfAb) return { ok: true, still: true };
      p.huepfAb = t + H.ms;
      const hoch = Math.round(Math.min(H.max, h) * 100) / 100;
      for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:huepf", { id: p.id, h: hoch });
      return { ok: true };
    });
  }

  /** Springen: die anderen sehen den Sprung (die Bahn rechnet jeder Browser selbst). leicht: wenig Schwerkraft — nur, solange die Tanzfläche schwebt. */
  function sprung(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      if (p.sitz !== null || p.stange || p.hockey !== null || p.bett || p.kreuz) return { ok: false };
      const t = now();
      if (t < p.sprungAb) return { ok: true, still: true };
      p.sprungAb = t + SPRUNG_MS;
      const fl = room.party.flug;
      // (im dichten Illusionswürfel schwebt, wer drin steht — Runde 61)
      const w = room.party.wuerfel;
      const imWuerfel = !!w && t > w.ab + WUERFEL_ZU_MS && t < (w.bis ?? w.ab + WUERFEL_MAX_MS) && !!p.ort && (p.ort.e || 0) === 0 && p.ort.x > WUERFEL.x0 && p.ort.x < WUERFEL.x1 && p.ort.z > WUERFEL.z0 && p.ort.z < WUERFEL.z1;
      const schwebt = imWuerfel || (!!fl && !fl.kipp && t > fl.ab + 8000 && t < (fl.runter ?? fl.ab + partyRaum.FLUG_MAX_MS) + 8000);
      for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:sprung", { id: p.id, leicht: daten.leicht === true && schwebt });
      return { ok: true };
    });
  }

  /**
   * Fotobox ausgelöst (Runde 69, Fotowand im Eingang): Die anderen machen dieselben vier Bilder mit ihrer eigenen Szene
   * und hängen den Streifen an ihre Fotowand. Über den Server geht dabei kein Bild — ein geschicktes Bild ließe sich
   * nicht prüfen, die eigene Szene zeigt nur, was im Saal wirklich steht. Nur aus der Kabine, je Person einmal je Ablauf.
   */
  function foto(socketId) {
    return mitPerson(socketId, (room, p) => {
      const o = p.ort;
      // (etwas großzügiger als die Kabine: Der Ort kommt bis zu 100 ms nach dem Auslösen an — man läuft von vorn hinein)
      const k = FOTO_KABINE;
      if (!o || (o.e || 0) !== 0 || o.x < k.x0 - 0.3 || o.x > k.x1 + 0.3 || o.z < k.z0 - 0.6 || o.z > k.z1 + 0.3) return { ok: false };
      const t = now();
      if (t < (p.fotoAb || 0)) return { ok: true, still: true };
      p.fotoAb = t + FOTO_PAUSE_MS;
      for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:foto", { id: p.id, name: p.name });
      return { ok: true };
    });
  }

  /**
   * Rechte des Betreibers der Seite, in jedem Saal (art): „pult“ nimmt den DJ vom Pult, „kritzel“ wischt die
   * Kritzelwand im Klo leer, „pass“ gibt oder nimmt den Pass für die großen Events, „geschenk“ schenkt ein Stück, das
   * es sonst nirgends gibt ({ person, stueck, weg?, grund? } — Runde 69; grund seit Runde 75). Hinauswerfen läuft über
   * kicken.
   */
  function admin(socketId, daten = {}) {
    return mitPerson(socketId, (room, person) => {
      if (!person.admin) return { ok: false, error: "Das darf nur der Betreiber." };
      if (daten.art === "pult") {
        const dj = room.leute.find((p) => p.id === room.party.dj);
        if (!dj) return { ok: false, error: "Am Pult steht niemand." };
        partyRaum.verlaesst(room.party, dj.id, room.leute);
        hinweis(room, dj === person ? `${dj.name} gibt das Pult frei.` : `${dj.name} wurde vom Pult genommen.`);
        room.updatedAt = now();
        partySenden(room);
        return { ok: true };
      }
      if (daten.art === "kritzel") {
        room.kritzel = [];
        senden(room);
        return { ok: true };
      }
      if (daten.art === "pass") {
        const ziel = room.leute.find((p) => p.id === daten.person);
        if (!ziel || ziel.admin) return { ok: false, error: "Diese Person ist nicht da." };
        ziel.pass = !ziel.pass;
        hinweis(room, ziel.pass ? `${ziel.name} hat jetzt einen Pass für die großen Events.` : `${ziel.name} hat keinen Pass mehr.`);
        senden(room);
        return { ok: true, pass: ziel.pass };
      }
      // Geschenk vom Betreiber (Runde 69, geschenke.js): stueck = Nummer am Platz „geschenk“, weg: zurücknehmen. Mit Konto
      // bleibt es für immer (geschenkeSpeicher), sonst nur für den Abend — das bekommen beide gesagt. Beim Schenken
      // gibt es einen Moment für alle (pk:partyfx „geschenk“: Lichtkegel, Konfetti, Jubel) und eine Meldung im Saal;
      // das Zurücknehmen erfährt nur die Person selbst.
      // (Runde 75, Nutzer 3.12.2026: „ein richtiges Aufploppfenster … mit dem Bild, was man bekommen hat, und warum“ —
      // grund: was der Betreiber dazuschreibt, höchstens GRUND_MAX Zeichen; nur die beschenkte Person bekommt ihn, mit
      // dauerhaft und dem Namen des Betreibers. Ihr Fenster sagt auch, ob es bleibt — der Hinweis an sie entfällt.)
      if (daten.art === "geschenk") {
        const ziel = room.leute.find((p) => p.id === daten.person);
        if (!ziel || ziel.admin) return { ok: false, error: "Diese Person ist nicht da." };
        const art = TEILE_GESCHENK[daten.stueck];
        if (!art) return { ok: false, error: "Dieses Geschenk gibt es nicht." };
        if (!(ziel.geschenke instanceof Set)) ziel.geschenke = new Set();
        const konto = room.kontoVon.get(ziel.id) || null;
        const akk = geschenkRegeln.GESCHENK_AKK[art];
        // dasselbe Konto kann mehrfach da sein (zweites Gerät, alte Figur nach Neuladen in einem anderen Browser, anderer
        // Saal): Geben und Nehmen gilt für alle — sonst behielte die zweite Figur ein zurückgenommenes Stück
        const alle = [[room, ziel]];
        if (konto) {
          for (const r of rooms.values()) {
            for (const q of r.leute) if (q !== ziel && !q.admin && r.kontoVon.get(q.id) === konto) alle.push([r, q]);
          }
        }
        if (daten.weg === true) {
          if (!ziel.geschenke.has(art)) return { ok: false, error: `${ziel.name} hat ${akk} gar nicht.` };
          try {
            if (geschenkeSpeicher && konto) geschenkeSpeicher.nimm(konto, art);
          } catch (e) {
            console.error("[partykeller] Geschenk zurücknehmen:", e?.message || e);
          }
          const raeume = new Set();
          for (const [r, q] of alle) {
            if (!(q.geschenke instanceof Set) || !q.geschenke.has(art)) continue;
            q.geschenke.delete(art);
            // was die Person gerade trägt, gleich neu prüfen (sonst trüge sie es bis zum nächsten Umziehen weiter)
            q.teile = casino.teilePruefen(q, sauberTeile(q.teile, q.admin, q.vip, q.besitz, q.andenken, q.vipMonate, q.geschenke));
            if (q.connected && q.socketId) send(q.socketId, "pk:hinweis", { text: `Der Betreiber hat dir ${akk} wieder abgenommen.` });
            raeume.add(r);
          }
          for (const r of raeume) senden(r);
          return { ok: true, weg: true };
        }
        if (ziel.geschenke.has(art)) return { ok: false, error: `${ziel.name} hat ${akk} schon.` };
        for (const [r, q] of alle.slice(1)) {
          if (!(q.geschenke instanceof Set)) q.geschenke = new Set();
          q.geschenke.add(art);
          if (r !== room) senden(r);
        }
        ziel.geschenke.add(art);
        let dauerhaft = false;
        try {
          if (geschenkeSpeicher && konto) {
            geschenkeSpeicher.gib(konto, art, room.kontoVon.get(person.id) || null, now());
            dauerhaft = true;
          }
        } catch (e) {
          console.error("[partykeller] Geschenk merken:", e?.message || e);
        }
        // erst der Stand (mit dem Geschenk in view.geschenke), dann der Moment: Der Browser der beschenkten Person zieht es
        // beim Moment an — kam der Stand danach, filterte er es zuerst weg, und alle sahen das Stück erst mit dem
        // zweiten Umziehen (Hauptstrang, Runde 69: im Prüfstand ein paar Sekunden ohne Stück)
        senden(room);
        const grund = typeof daten.grund === "string" ? daten.grund.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, GRUND_MAX) : "";
        for (const q of verbunden(room)) {
          send(q.socketId, "pk:partyfx", q === ziel ? { art: "geschenk", id: ziel.id, stueck: daten.stueck, grund, dauerhaft, von: person.name } : { art: "geschenk", id: ziel.id, stueck: daten.stueck });
        }
        // (das Fenster der beschenkten Person hat „Danke sagen“ — danke() unten: einmal, eine Weile lang)
        ziel.dankFuer = { art, bis: now() + DANK_MS };
        hinweis(room, `${ziel.name} hat vom Betreiber ein Geschenk bekommen: ${geschenkRegeln.GESCHENK_NAMEN[art]}.`);
        if (!dauerhaft && person.socketId) send(person.socketId, "pk:hinweis", { text: `${ziel.name} ist ohne Konto da — das Geschenk gilt nur für heute Abend.` });
        return { ok: true, dauerhaft };
      }
      return { ok: false, error: "Unbekannte Aktion." };
    });
  }

  /**
   * „Danke sagen“ im Fenster nach einem Geschenk (Runde 75): Jede Betreiber-Figur im Saal bekommt einen Hinweis. Nur
   * einmal je Geschenk und nur bis DANK_MS danach — sonst ließe sich der Betreiber damit zuschütten.
   */
  function danke(socketId) {
    return mitPerson(socketId, (room, person) => {
      const d = person.dankFuer;
      if (!d || d.bis < now()) return { ok: false, error: "Gerade gibt es nichts, wofür du danken kannst." };
      person.dankFuer = null;
      const text = `${person.name} sagt Danke für ${geschenkRegeln.GESCHENK_AKK[d.art]}!`;
      let an = 0;
      for (const q of verbunden(room)) {
        if (!q.admin) continue;
        send(q.socketId, "pk:hinweis", { text });
        an += 1;
      }
      return { ok: true, an };
    });
  }

  /**
   * Die großen Events (art) — nur für den Betreiber der Seite und für Leute mit Pass:
   *   abfahrt      Tanzfläche und DJ-Bühne fahren nach unten in die Halle unter dem Keller (party.flug mit unten: true;
   *                Zeitleiste wie „Dach auf“, braucht keine Musik und zählt nicht als „einmal je Lied“)
   *   auftauchen   von dort wieder hinauf (frühestens, wenn die Fläche unten angekommen ist)
   *   achterbahn   Tanzfläche und DJ-Bühne fahren als Zug durch das Tor hinter dem DJ hinaus und kommen durch die
   *                Dachluke zurück (party.flug mit bahn: true; feste Dauer, braucht keine Musik)
   *   gewitter     Lichtgewitter im Saal → an alle: pk:partyfx { art: "gewitter" }
   *   ueberladung  Strom weg, vier Schläge dunkel, dann alles auf einmal → pk:partyfx { art: "ueberladung", um, schlagMs }
   */
  function event(socketId, daten = {}) {
    return mitPerson(socketId, (room, person) => {
      // Alle vier Events darf auch, wer den VIP-Pass hat und gerade auflegt (Knöpfe im Tablet am Pult)
      const vipDj = person.vip && room.party.dj === person.id;
      // Illusionswürfel: eigene Regeln, siehe wuerfel() (schließen seit Runde 67 nur mit VIP-Pass als DJ, Betreiber, Pass)
      if (["wuerfel", "wuerfelAuf", "wuerfelWelt"].includes(daten.art)) return wuerfel(room, person, daten);
      if (daten.art === "razzia" && !person.admin) return { ok: false, error: "Die Razzia löst nur der Betreiber aus." };
      if (!person.admin && !person.pass && !vipDj) return { ok: false, error: person.vip ? "Das löst du als DJ am Pult aus." : "Dafür brauchst du den VIP-Pass (als DJ) oder einen Pass vom Betreiber." };
      const t = now();
      // (Verstecken im Dunkeln sperrt seit Runde 61 nur noch die Razzia: Sie stellt ALLE vor die Tanzfläche und nähme
      // den Versteckten ihr Versteck. Alles andere läuft für die übrigen Gäste weiter.)
      if (daten.art === "razzia" && verstecken.laeuft(room.versteck)) return { ok: false, error: "Gerade läuft eine Runde Verstecken — danach." };
      const p = room.party;
      const laeuft = !!p.flug && t < (p.flug.runter ?? p.flug.ab + partyRaum.FLUG_MAX_MS) + partyRaum.FLUG_ENDE_MS;
      const razziaLaeuft = !!room.razzia && t < room.razzia.ab + RAZZIA_MS;
      const flutLaeuft = !!room.flut && t < room.flut.ab + FLUT_MS;
      const tornadoLaeuft = !!room.tornado && t < room.tornado.ab + TORNADO_MS;
      if (wuerfelLaeuft(p, t) && ["achterbahn", "kippen", "abfahrt", "tornado", "flut", "razzia"].includes(daten.art)) return { ok: false, error: "Erst wenn der Würfel wieder offen ist." };
      if (flutLaeuft && ["achterbahn", "kippen", "abfahrt", "tornado"].includes(daten.art)) return { ok: false, error: "Erst wenn das Wasser abgelaufen ist." };
      if (tornadoLaeuft && ["achterbahn", "kippen", "abfahrt", "flut"].includes(daten.art)) return { ok: false, error: "Erst wenn der Tornado vorbei ist." };
      // Tornado (Frontend tornado.js): wirbelt alle auf der Tanzfläche hoch — nur wenn sie im Saal steht
      if (daten.art === "tornado") {
        if (laeuft) return { ok: false, error: "Erst wenn die Tanzfläche wieder an ihrem Platz ist." };
        if (razziaLaeuft) return { ok: false, error: "Nicht während der Razzia." };
        if (room.tornado && t < room.tornado.ab + TORNADO_MS + EVENT_PAUSE_MS) return { ok: false, error: "Der Wirbel legt sich noch." };
        room.tornado = { ab: t };
        for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "tornado", ab: t, serverNow: t, von: person.id });
        hinweis(room, `${person.name} ruft einen Tornado über die Tanzfläche!`);
        return { ok: true };
      }
      // Flut (Frontend flut.js): der Saal läuft voll Wasser und wieder leer
      if (daten.art === "flut") {
        if (laeuft) return { ok: false, error: "Erst wenn die Tanzfläche wieder an ihrem Platz ist." };
        if (razziaLaeuft) return { ok: false, error: "Nicht während der Razzia." };
        if (room.flut && t < room.flut.ab + FLUT_MS + EVENT_PAUSE_MS) return { ok: false, error: "Der Boden ist noch nass." };
        room.flut = { ab: t };
        // (Schwimmtiere: neue Flut, alle steigen aus — siehe schwimmtier)
        for (const q of room.leute) q.tier = null;
        for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "flut", ab: t, serverNow: t, von: person.id });
        hinweis(room, `${person.name} öffnet die Schleusen — der Saal läuft voll!`);
        return { ok: true };
      }
      // Ufo (Frontend ufo.js): nur solange die Tanzfläche über dem Dach schwebt, einmal je Flug. Es holt einen Gast von
      // der Tanzfläche (nicht den DJ) und setzt ihn später auf der Straße ab.
      if (daten.art === "ufo") {
        const oben = laeuft && !p.flug.unten && !p.flug.bahn && !p.flug.kipp && p.flug.runter === null && t >= p.flug.ab + partyRaum.FLUG_AUF_MS;
        if (!oben) return { ok: false, error: "Das Ufo kommt nur, wenn die Tanzfläche über dem Dach schwebt." };
        if (room.ufo && room.ufo.flug === p.flug.ab) return { ok: false, error: "Das Ufo war bei diesem Flug schon da." };
        const F = TANZ_FLAECHE;
        const auswahl = verbunden(room).filter((q) => q.id !== p.dj && q.ort && (q.ort.e || 0) === 0 && q.ort.x > F.x0 && q.ort.x < F.x1 && q.ort.z > F.z0 && q.ort.z < F.z1);
        if (!auswahl.length) return { ok: false, error: "Auf der Tanzfläche ist niemand, den das Ufo mitnehmen kann." };
        const opfer = auswahl[Math.floor(random() * auswahl.length)];
        room.ufo = { ab: t, flug: p.flug.ab, opfer: opfer.id };
        for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "ufo", ab: t, serverNow: t, opfer: opfer.id, gast: { x: opfer.ort.x, z: opfer.ort.z }, von: person.id });
        hinweis(room, `Ein Ufo über der Tanzfläche — es nimmt ${opfer.name} mit!`);
        return { ok: true };
      }
      // Achterbahn: der ganze Ablauf steht im Browser (Frontend achterbahn.js), der Server merkt sich Start und Sinken
      if (daten.art === "achterbahn") {
        if (laeuft) return { ok: false, error: p.flug.bahn ? "Die Achterbahn ist schon unterwegs." : "Erst wenn die Tanzfläche wieder an ihrem Platz ist." };
        if (razziaLaeuft) return { ok: false, error: "Nicht während der Razzia." };
        p.flug = { ab: t, runter: t + BAHN_RUNTER_MS, unten: false, bahn: true };
        p.rev += 1;
        hinweis(room, `${person.name} startet die Achterbahn — alle auf die Tanzfläche!`);
        room.updatedAt = t;
        partySenden(room);
        return { ok: true };
      }
      if (daten.art === "kippen") {
        if (laeuft) return { ok: false, error: p.flug.kipp ? "Die Tanzfläche kippt schon." : "Erst wenn die Tanzfläche wieder an ihrem Platz ist." };
        if (razziaLaeuft) return { ok: false, error: "Nicht während der Razzia." };
        p.flug = { ab: t, runter: t + KIPP_MS - partyRaum.FLUG_ENDE_MS, unten: false, kipp: 1 + Math.floor(random() * 999) };
        p.rev += 1;
        hinweis(room, `${person.name} lässt die Tanzfläche kippen — alle drauf und festhalten!`);
        room.updatedAt = t;
        partySenden(room);
        return { ok: true };
      }
      if (daten.art === "abfahrt") {
        if (laeuft) return { ok: false, error: p.flug.unten ? "Die Abfahrt läuft schon." : p.flug.bahn ? "Erst wenn die Achterbahn zurück ist." : p.flug.kipp ? "Erst wenn die Tanzfläche wieder unten ist." : "Erst wenn das Dach wieder zu ist." };
        p.flug = { ab: t, runter: null, unten: true };
        p.rev += 1;
        hinweis(room, `${person.name} startet die Abfahrt — alle auf die Tanzfläche!`);
        room.updatedAt = t;
        partySenden(room);
        return { ok: true };
      }
      if (daten.art === "auftauchen") {
        if (!laeuft || !p.flug.unten || p.flug.runter !== null) return { ok: false, error: "Die Tanzfläche ist nicht unten." };
        if (t < p.flug.ab + partyRaum.FLUG_AUF_MS) return { ok: false, error: "Erst wenn die Tanzfläche unten ist." };
        p.flug.runter = t;
        p.rev += 1;
        hinweis(room, `${person.name} holt die Tanzfläche wieder hinauf.`);
        room.updatedAt = t;
        partySenden(room);
        return { ok: true };
      }
      if (daten.art === "gewitter" || daten.art === "ueberladung") {
        const feld = daten.art === "gewitter" ? "gewitterAb" : "ueberladungAb";
        if (t < (room[feld] || 0)) return { ok: false, error: "Das geht gleich wieder." };
        room[feld] = t + (daten.art === "gewitter" ? GEWITTER_MS : UEBERLADUNG_MS);
        const fx = daten.art === "gewitter" ? { art: "gewitter", von: person.id } : { art: "ueberladung", von: person.id, um: t + UEBERLADUNG_VORLAUF_MS, schlagMs: Math.round(60000 / p.tempo), serverNow: t };
        for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", fx);
        return { ok: true };
      }
      if (daten.art === "druckwelle") {
        if (!laeuft || !p.flug.unten || p.flug.runter !== null || t < p.flug.ab + partyRaum.FLUG_AUF_MS) return { ok: false, error: "Die Druckwelle geht nur unten im Keller — erst die Abfahrt." };
        if (t < (room.druckwelleAb || 0)) return { ok: false, error: "Der Kern lädt noch." };
        room.druckwelleAb = t + DRUCKWELLE_MS;
        for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "druckwelle", von: person.id });
        return { ok: true };
      }
      // Razzia (seit 27.11.2026, Idee des Nutzers): nur der Betreiber der Seite. Der Ablauf steht im Browser
      // (Frontend: einsatz.js RAZZIA — RAZZIA_MS gleich halten); der Server sagt nur, wann sie beginnt.
      if (daten.art === "razzia") {
        if (!person.admin) return { ok: false, error: "Die Razzia löst nur der Betreiber aus." };
        if (razziaLaeuft) return { ok: false, error: "Die Razzia läuft noch." };
        // (alle müssen dafür vor die Tanzfläche — die ist gerade unterwegs)
        if (laeuft && p.flug.bahn) return { ok: false, error: "Erst wenn die Achterbahn zurück ist." };
        einsatzStarten(room, "polizei");
        return { ok: true };
      }
      if (daten.art === "flieger") {
        if (t < (room.fliegerAb || 0)) return { ok: false, error: "Die Flieger drehen noch ihre Runde." };
        room.fliegerAb = t + FLIEGER_MS;
        // von welcher Seite sie kommen, würfelt der Server: alle sehen denselben Überflug
        const fx = { art: "flieger", von: person.id, seite: random() < 0.5 ? 1 : -1 };
        for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", fx);
        hinweis(room, `${person.name} schickt die Flieger über das Dach.`);
        return { ok: true };
      }
      return { ok: false, error: "Unbekanntes Event." };
    });
  }

  /** Illusionswürfel: die Wand als Grenze (wie Frontend wuerfel.js wuerfelGrenze, Rand 0,5 m; hinten geht es nicht hinaus). */
  function wuerfelGrenze(x, z, drin, rand = 0.5) {
    const W = WUERFEL;
    if (drin) return [Math.max(W.x0 + rand, Math.min(W.x1 - rand, x)), Math.max(W.z0 + rand, Math.min(W.z1 - rand, z))];
    if (x <= W.x0 - rand || x >= W.x1 + rand || z <= W.z0 - rand || z >= W.z1 + rand) return [x, z];
    const raus = [[x - (W.x0 - rand), "x0"], [W.x1 + rand - x, "x1"], [W.z1 + rand - z, "z1"]].sort((a, b) => a[0] - b[0])[0][1];
    if (raus === "x0") return [W.x0 - rand, z];
    if (raus === "x1") return [W.x1 + rand, z];
    return [x, W.z1 + rand];
  }
  /** Läuft der Illusionswürfel (vom Start bis er wieder ganz offen ist)? */
  const wuerfelLaeuft = (p, t) => !!p.wuerfel && t < (p.wuerfel.bis ?? p.wuerfel.ab + WUERFEL_MAX_MS) + WUERFEL_AUF_MS;
  /** Welche Welt zeigt der Würfel gerade (Nummer)? Wie Frontend wuerfel.js wuerfelJetzt().welt. */
  function wuerfelWelt(w, t) {
    if (w.welt >= 0) return w.welt;
    return (w.start + Math.max(0, Math.floor((t - w.ab - WUERFEL_ZU_MS) / WUERFEL_WECHSEL_MS))) % WUERFEL_WELTEN;
  }
  /**
   * Illusionswürfel (pk:event):
   *   wuerfel      schließen — der DJ am Pult mit VIP-Pass (seit Runde 67, Nutzer 2.12.2026; vorher jeder DJ), der
   *                Betreiber oder wer einen Pass hat; nicht, solange Tanzfläche oder
   *                Saal anderweitig unterwegs sind (Flug, Flut, Tornado, Einsatz, Verstecken). welt: Nummer oder −1
   *   wuerfelAuf   wieder öffnen (frühestens nach WUERFEL_FRUEH_MS; sonst von selbst nach WUERFEL_MAX_MS)
   *   wuerfelWelt  { welt } andere Welt (−1 = Automatik: wechselt alle WUERFEL_WECHSEL_MS)
   */
  function wuerfel(room, person, daten) {
    const t = now();
    const p = room.party;
    if (!person.admin && !person.pass && p.dj !== person.id) return { ok: false, error: "Den Würfel bedient der DJ am Pult." };
    // Schließen nur mit VIP-Pass (Runde 67). Welt wählen und öffnen darf weiter, wer gerade auflegt — auch wenn ein
    // VIP den Würfel geschlossen und das Pult danach abgegeben hat.
    if (daten.art === "wuerfel" && !person.admin && !person.pass && !person.vip) return { ok: false, error: "Den Illusionswürfel gibt es mit dem VIP-Pass." };
    const welt = Number.isInteger(daten.welt) && daten.welt >= 0 && daten.welt < WUERFEL_WELTEN ? daten.welt : -1;
    const laeuft = wuerfelLaeuft(p, t);
    const fertig = (text) => {
      p.rev += 1;
      if (text) hinweis(room, text);
      room.updatedAt = t;
      partySenden(room);
      return { ok: true };
    };
    if (daten.art === "wuerfel") {
      if (laeuft) return { ok: false, error: "Der Würfel ist schon zu." };
      if (p.wuerfel && t < (p.wuerfel.bis ?? p.wuerfel.ab + WUERFEL_MAX_MS) + WUERFEL_AUF_MS + WUERFEL_PAUSE_MS) return { ok: false, error: "Die Wände fahren noch ein — gleich wieder." };
      if (p.flug && t < (p.flug.runter ?? p.flug.ab + partyRaum.FLUG_MAX_MS) + partyRaum.FLUG_ENDE_MS) return { ok: false, error: "Erst wenn die Tanzfläche wieder an ihrem Platz ist." };
      if (room.flut && t < room.flut.ab + FLUT_MS) return { ok: false, error: "Erst wenn das Wasser abgelaufen ist." };
      if (room.tornado && t < room.tornado.ab + TORNADO_MS) return { ok: false, error: "Erst wenn der Tornado vorbei ist." };
      if ((room.razzia && t < room.razzia.ab + RAZZIA_MS) || room.einsatzKommt) return { ok: false, error: "Nicht während eines Einsatzes." };
      // (Verstecken im Dunkeln sperrt den Würfel nicht — Runde 61: die Runde betrifft nur, wer mitspielt)
      p.wuerfel = { ab: t, bis: null, welt, weltAb: null, vor: null, start: Math.floor(random() * WUERFEL_WELTEN) % WUERFEL_WELTEN };
      return fertig(`${person.name} schließt den Würfel — alle auf die Tanzfläche!`);
    }
    if (!laeuft || p.wuerfel.bis !== null || t >= p.wuerfel.ab + WUERFEL_MAX_MS) return { ok: false, error: "Der Würfel ist nicht zu." };
    if (daten.art === "wuerfelAuf") {
      if (t < p.wuerfel.ab + WUERFEL_FRUEH_MS) return { ok: false, error: "Erst wenn der Würfel ganz zu ist." };
      p.wuerfel.bis = t;
      return fertig(`${person.name} öffnet den Würfel.`);
    }
    // andere Welt: die jetzige merken (zum Überblenden); dieselbe noch einmal ändert nichts
    const jetzt = wuerfelWelt(p.wuerfel, t);
    if (welt === p.wuerfel.welt) return { ok: true, still: true };
    if (t < (p.wuerfel.weltAb || 0) + 2500) return { ok: false, error: "Die Welt wechselt gerade." };
    // (zurück in die Automatik: sie läuft von der gezeigten Welt aus weiter, ohne Sprung)
    if (welt === -1) p.wuerfel.start = (((jetzt - Math.max(0, Math.floor((t - p.wuerfel.ab - WUERFEL_ZU_MS) / WUERFEL_WECHSEL_MS))) % WUERFEL_WELTEN) + WUERFEL_WELTEN) % WUERFEL_WELTEN;
    p.wuerfel.vor = jetzt;
    p.wuerfel.welt = welt;
    p.wuerfel.weltAb = t;
    return fertig();
  }

  /**
   * Einsatz beginnen (Razzia des Betreibers oder eines der beiden Geheimnisse): die Musik hält an und läuft weiter,
   * wenn sich die Truppe auszieht (Nutzer), alle bekommen pk:partyfx { art: "razzia", ab, einsatz }.
   */
  function einsatzStarten(room, art, extra = {}) {
    const t = now();
    const p = room.party;
    // extra: { ziel: { x, z } } (Feuerwehr: das Feuer) bzw. { patient: id, ziel } (Sanitäter: wer umgekippt ist)
    room.razzia = { ab: t, art: EINSATZ_ARTEN.includes(art) ? art : "polizei", ...extra };
    room.einsatzAb = t + EINSATZ_PAUSE_MS;
    // Steht der Türsteher gefesselt da (Geheimnis „Polizei“, Runde 70), macht ihn die Polizei beim Hereinstürmen los
    // und nimmt die Pistole mit
    const tf = room.razzia.art === "polizei" ? tuerFessel(room, t) : null;
    if (tf) {
      tf.polizei = true;
      tf.bis = t + TUER_FREI_NACH_MS;
      tuerFesselPlanen(room);
    }
    // (ein Einsatz stürmt durch den Saal: der Illusionswürfel geht dafür auf)
    if (wuerfelLaeuft(p, t) && p.wuerfel.bis === null && t < p.wuerfel.ab + WUERFEL_MAX_MS) {
      p.wuerfel.bis = t;
      p.rev += 1;
      partySenden(room);
    }
    const nr = partyRaum.anhalten(p, t);
    if (nr !== null) {
      p.rev += 1;
      room.updatedAt = t;
      partySenden(room);
      const weiter = setTimeout(() => {
        if (!rooms.has(room.code) || room.razzia?.ab !== t) return;
        if (partyRaum.fortsetzen(room.party, now(), nr)) {
          room.party.rev += 1;
          partySenden(room);
        }
      }, RAZZIA_MUSIK_MS);
      weiter.unref?.();
    }
    for (const q of verbunden(room)) send(q.socketId, "pk:partyfx", { art: "razzia", ab: t, serverNow: t, einsatz: room.razzia.art, ...extra });
    andenkenVerteilen(room, room.razzia.art);
  }
  /** Darf jetzt ein Geheimnis-Einsatz kommen? (keine Razzia, keine Achterbahn unterwegs, Pause vorbei, kein Feuer offen) */
  function einsatzFrei(room, t) {
    if (verstecken.laeuft(room.versteck)) return false; // (Verstecken im Dunkeln: kein Einsatz mitten in der Runde)
    const p = room.party;
    if (room.razzia && t < room.razzia.ab + RAZZIA_MS) return false;
    if (p.flug && p.flug.bahn && t < (p.flug.runter ?? p.flug.ab + partyRaum.FLUG_MAX_MS) + partyRaum.FLUG_ENDE_MS) return false;
    if (room.einsatzKommt) return false;
    return t >= (room.einsatzAb || 0);
  }
  /** Ein Geheimnis-Einsatz kommt nach vor ms (die Wartezeit hält einen zweiten Auslöser ab). */
  function einsatzGleich(room, art, vor, extra = {}) {
    room.einsatzKommt = true;
    const tm = setTimeout(() => {
      room.einsatzKommt = false;
      if (!rooms.has(room.code)) return;
      einsatzStarten(room, art, extra);
    }, vor);
    tm.unref?.();
  }

  // ── Verstecken im Dunkeln (Runde 59, Regeln in verstecken.js) ─────────────────────────────────────────────────

  /**
   * Meldung nur an die, die an der Tafel stehen bzw. mitspielen (leute: Nummern). Seit Runde 61 (Nutzer 2.12.2026: „es
   * könnte alle beeinflussen, die nicht dran teilnehmen“) bekommt niemand sonst etwas von der Runde mit: kein Licht aus,
   * keine Meldungen, keine Pfiffe, keine Sperren am Pult. Nur das Eröffnen der Tafel wird allen gesagt (Einladung).
   */
  function versteckHinweis(room, leute, text) {
    const dabei = new Set(leute || []);
    for (const q of verbunden(room)) if (dabei.has(q.id)) send(q.socketId, "pk:hinweis", { text });
  }

  /** Den nächsten fälligen Phasenwechsel planen (verstecken → suchen → ende → Tafel zu). */
  function versteckPlanen(room) {
    if (room.versteckTimer) clearTimeout(room.versteckTimer);
    room.versteckTimer = null;
    const v = room.versteck;
    if (!v) return;
    room.versteckTimer = setTimeout(() => {
      room.versteckTimer = null;
      if (!rooms.has(room.code) || room.versteck !== v) return;
      const r = verstecken.takt(v, now());
      room.versteck = r.v;
      if (r.wechsel === "suchen") {
        const s = room.leute.find((q) => q.id === v.sucher);
        versteckHinweis(room, v.leute, `${s ? s.name : "Der Sucher"} sucht jetzt — mit der Taschenlampe.`);
      } else if (r.wechsel === "ende") versteckErgebnis(room);
      senden(room);
      versteckPlanen(room);
    }, Math.max(0, v.bis - now()) + 5);
    room.versteckTimer.unref?.();
  }

  /** Ergebnis einer Runde an alle (Hinweis); das Bild an Tafel und LED-Wand malt jeder Browser aus dem Saalstand. */
  function versteckErgebnis(room) {
    const e = room.versteck?.ergebnis;
    if (!e) return;
    const name = (id) => room.leute.find((q) => q.id === id)?.name || "jemand";
    const was = e.gewinner === "sucher" ? `${name(e.sucher)} hat alle gefunden!` : e.gewinner === "versteckte" ? `Zeit um — ${e.von - e.gefunden} von ${e.von} sind unentdeckt geblieben.` : "Die Runde ist vorbei.";
    const mut = e.mutigster !== null ? ` Am mutigsten: ${name(e.mutigster)} (${e.pfiffe}× gepfiffen).` : "";
    versteckHinweis(room, room.versteck.leute, `Licht an! ${was}${mut}`);
  }

  /** Jemand steigt aus (Knopf an der Tafel oder verlässt den Saal). */
  function versteckAussteigen(room, p) {
    const vorher = room.versteck;
    const r = verstecken.aussteigen(vorher, p.id, now());
    room.versteck = r.v;
    if (r.ende) versteckErgebnis(room);
    if (vorher && !r.v) versteckHinweis(room, [...vorher.leute, p.id], "Die Tafel fürs Verstecken ist wieder zu.");
    versteckPlanen(room);
  }

  /**
   * Tafel an der Vorderwand (E): art eroeffnen | mitmachen | aussteigen | starten | schliessen | gefunden { person } |
   * pfeifen. Eröffnen und mitmachen nur vor der Tafel; starten nur, wer eröffnet hat.
   */
  function versteck(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const art = String(daten.art || "");
      const V = verstecken.VERSTECK;
      const vorDerTafel = !!p.ort && (p.ort.e || 0) === 0 && Math.hypot(p.ort.x - V.tafel.x, p.ort.z - V.tafel.z) <= V.nah + 0.6;
      const v = room.versteck || null;
      if (art === "eroeffnen" || art === "mitmachen") {
        if (!vorDerTafel) return { ok: false, error: "Dafür an die Tafel links neben dem Eingang gehen." };
        // (Eröffnen, solange schon eine Tafel offen ist, heißt mitmachen)
        if (art === "eroeffnen" && (!v || v.phase === "ende")) {
          const r = verstecken.eroeffnen(v, p.id, t);
          if (!r.ok) return r;
          room.versteck = r.v;
          hinweis(room, `${p.name} hat an der Tafel „Verstecken im Dunkeln“ eröffnet — wer mitmacht: E an der Tafel neben dem Eingang.`);
        } else {
          const r = verstecken.mitmachen(v, p.id);
          if (!r.ok) return r;
        }
        senden(room);
        versteckPlanen(room);
        return { ok: true };
      }
      if (art === "aussteigen") {
        if (!v || !v.leute.includes(p.id)) return { ok: true };
        versteckAussteigen(room, p);
        senden(room);
        return { ok: true };
      }
      if (art === "schliessen") {
        if (!v || v.phase !== "offen") return { ok: true };
        if (v.eroeffner !== p.id && !p.admin) return { ok: false, error: "Schließen kann nur, wer die Tafel eröffnet hat." };
        room.versteck = null;
        versteckPlanen(room);
        versteckHinweis(room, [...v.leute, p.id], "Die Tafel fürs Verstecken ist wieder zu.");
        senden(room);
        return { ok: true };
      }
      if (art === "starten") {
        const fl = room.party.flug;
        if (fl && t < (fl.runter ?? fl.ab + partyRaum.FLUG_MAX_MS) + partyRaum.FLUG_ENDE_MS) return { ok: false, error: "Erst wenn die Tanzfläche wieder an ihrem Platz ist." };
        if ((room.razzia && t < room.razzia.ab + RAZZIA_MS) || room.einsatzKommt) return { ok: false, error: "Nicht während eines Einsatzes." };
        const r = verstecken.starten(v, p.id, t, random);
        if (!r.ok) return r;
        room.versteckNr = (room.versteckNr || 0) + 1;
        r.v.nr = room.versteckNr;
        // alle an die Tafel: der Sucher direkt davor (Blick zur Wand), die anderen in zwei Reihen dahinter — die Browser
        // stellen sich selbst dorthin (Saalstand mit neuer Nummer), hier steht nur der Ort für die anderen
        for (const q of room.leute) {
          if (!r.v.leute.includes(q.id)) continue;
          // (alles beenden, was einen am Platz hält — sitzen, Stange, Airhockey, Geräte, Bett, Kreuz, Bulle —, sonst
          // nähme der Server die neuen Orte nicht an)
          loese(room, q);
          q.sitz = null;
          q.stange = false;
          if (q.hockey !== null) {
            if (airhockey.verlasse(room.hockey, q.id)) hockeySchritt(room, 0);
            q.hockey = null;
          }
          geraetAb(room, q);
          q.bett = false;
          q.kreuz = false;
          q.fessel = null;
          q.bulle = null;
          const pl = verstecken.startPlatz(r.v, q.id);
          q.ort = { x: pl.x, z: pl.z, r: pl.r };
        }
        const s = room.leute.find((q) => q.id === r.v.sucher);
        versteckHinweis(room, r.v.leute, `Licht aus! ${s ? s.name : "Jemand"} sucht — alle anderen haben ${Math.round(V.verstecktMs / 1000)} Sekunden, um sich zu verstecken.`);
        senden(room);
        versteckPlanen(room);
        return { ok: true };
      }
      if (art === "gefunden") {
        const ziel = room.leute.find((q) => q.id === daten.person);
        if (!ziel) return { ok: false };
        const r = verstecken.finden(v, p.id, ziel.id, p.ort, ziel.ort, t);
        if (!r.ok) return { ok: false };
        const st = verstecken.stand(room.versteck);
        for (const q of verbunden(room)) if (room.versteck.leute.includes(q.id)) send(q.socketId, "pk:partyfx", { art: "versteckGefunden", id: ziel.id, von: p.id });
        if (r.alle) versteckErgebnis(room);
        else versteckHinweis(room, room.versteck.leute, `${ziel.name} ist gefunden! Noch ${st.noch} von ${st.von} versteckt.`);
        senden(room);
        versteckPlanen(room);
        return { ok: true };
      }
      if (art === "pfeifen") {
        const r = verstecken.pfeifen(v, p.id, t);
        if (!r.ok) return r;
        // für alle, die mitspielen — auch den Sucher: Wer pfeift, verrät die Richtung (der Ort steht dabei, damit der Ton
        // von dort kommt). Wer nicht mitspielt, hört und sieht davon nichts.
        for (const q of verbunden(room)) if (room.versteck.leute.includes(q.id)) send(q.socketId, "pk:partyfx", { art: "pfiff", id: p.id, x: p.ort?.x ?? 0, z: p.ort?.z ?? 0, e: p.ort?.e || 0, zahl: room.versteck.pfiffe[p.id] });
        senden(room);
        return { ok: true };
      }
      return { ok: false, error: "Unbekannt." };
    });
  }

  /** Gastgeber (oder der Betreiber der Seite) wirft jemanden hinaus (kommt mit demselben Browser nicht wieder herein). */
  function kicken(socketId, daten = {}) {
    return mitPerson(socketId, (room, person) => {
      if (person !== hostVon(room) && !person.admin) return { ok: false, error: "Das macht der Gastgeber." };
      const ziel = room.leute.find((p) => p.id === daten.person);
      if (!ziel || ziel === person) return { ok: false, error: "Diese Person ist nicht da." };
      if (ziel.admin) return { ok: false, error: "Den Betreiber wirft niemand hinaus." };
      room.rausgeworfen.add(ziel.token);
      if (ziel.socketId) {
        send(ziel.socketId, "pk:rausgeworfen", { von: person.name });
        sockets.delete(ziel.socketId);
      }
      entfernen(room, ziel);
      hinweis(room, `${ziel.name} wurde hinausgeworfen.`);
      senden(room);
      return { ok: true };
    });
  }

  /** Startseite: die öffentlichen Säle, in denen gerade jemand ist — die vollsten zuerst. */
  function liste() {
    const aus = [];
    for (const room of rooms.values()) {
      const da = room.leute.filter((p) => p.connected);
      if (!room.oeffentlich || !da.length) continue;
      const dj = room.leute.find((p) => p.id === room.party.dj && p.connected);
      aus.push({ code: room.code, host: hostVon(room).name, leute: room.leute.length, max: MAX_LEUTE, dj: dj ? dj.name : null, titel: room.party.video?.titel || "" });
    }
    aus.sort((a, b) => b.leute - a.leute);
    return { ok: true, liste: aus.slice(0, LISTE_ZEIGT) };
  }

  /**
   * Flut (seit 29.11.2026, Nutzer: „reinsetzen mit rumtreiben“): sich in eines der sechs Schwimmtiere setzen (nr 0…5,
   * Frontend flut.js SCHWIMMTIERE) oder aussteigen (nr null). Jedes Tier trägt nur eine Person, und nur solange das
   * Wasser steht. Wo es danach treibt, rechnet jeder Browser aus der Stelle beim Aussteigen (los) — der Server merkt sie
   * nur, damit alle dieselbe haben. An alle: pk:tier { id, nr, tier?, los? }.
   */
  function schwimmtier(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      const nr = daten.nr === null || daten.nr === undefined ? null : Number(daten.nr);
      if (nr === null) {
        if (!Number.isInteger(p.tier)) return { ok: true };
        const tier = p.tier;
        const los = p.ort ? { x: p.ort.x, z: p.ort.z } : null;
        p.tier = null;
        for (const q of verbunden(room)) send(q.socketId, "pk:tier", { id: p.id, nr: null, tier, los });
        return { ok: true };
      }
      if (!room.flut || t > room.flut.ab + FLUT_MS - FLUT_TIER_RAUS_MS) return { ok: false, error: "Ohne Wasser treibt hier nichts." };
      if (!Number.isInteger(nr) || nr < 0 || nr >= FLUT_TIERE) return { ok: false, error: "Dieses Schwimmtier gibt es nicht." };
      if (p.sitz !== null || p.stange || p.hockey !== null || p.geraet || p.bett || p.kreuz || (p.ort?.e || 0) !== 0) return { ok: false, error: "Von hier aus kommst du nicht hinein." };
      if (room.leute.some((q) => q !== p && q.connected && q.tier === nr)) return { ok: false, error: "Da sitzt schon jemand drin." };
      p.tier = nr;
      p.haltung = null;
      for (const q of verbunden(room)) send(q.socketId, "pk:tier", { id: p.id, nr });
      return { ok: true };
    });
  }

  /**
   * Flut: ein freies Schwimmtier wegschubsen (seit dem Abend des 29.11.2026, Nutzer: „man sollte sie wegstoßen beim
   * Gegenlaufen“). Der Browser dessen, der schubst, rechnet die neue Stelle; der Server prüft nur Flut, Tier, Nähe und
   * Takt und gibt sie an die anderen weiter (pk:tier ohne id, mit tier + los — wie beim Aussteigen).
   */
  function tierSchubs(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      const t = now();
      if (!room.flut || t > room.flut.ab + FLUT_MS) return { ok: false };
      const nr = Number(daten.nr);
      const x = zahl(daten.x);
      const z = zahl(daten.z);
      if (!Number.isInteger(nr) || nr < 0 || nr >= FLUT_TIERE || x === null || z === null) return { ok: false };
      if (Math.abs(x) > 20 || Math.abs(z) > 14 || !p.ort || Math.hypot(p.ort.x - x, p.ort.z - z) > 3.5) return { ok: false };
      if (room.leute.some((q) => q.connected && q.tier === nr)) return { ok: false };
      if (t - (p.schubsAm || 0) < 100) return { ok: true };
      p.schubsAm = t;
      for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:tier", { id: null, nr: null, tier: nr, los: { x: runde(x), z: runde(z) } });
      return { ok: true };
    });
  }

  /**
   * Eigene Aufnahme für die Peitsche (VIP, Pass vom Betreiber oder Betreiber): Der Browser schickt sie beim Betreten
   * und nach jeder neuen Aufnahme; der Server hält sie nur im Arbeitsspeicher, solange die Person im Saal ist, und gibt
   * sie an alle anderen weiter (pk:stimme { id, daten }). daten: null = gelöscht.
   */
  function stimme(socketId, daten = {}) {
    return mitPerson(socketId, (room, p) => {
      if (!p.vip && !p.pass && !p.admin) return { ok: false, error: "Eine eigene Aufnahme gibt es mit dem VIP-Pass." };
      const d = daten.daten === null || daten.daten === undefined ? null : daten.daten;
      if (d !== null && (typeof d !== "string" || d.length > STIMME_MAX || !STIMME_FORM.test(d))) return { ok: false, error: "Diese Aufnahme geht so nicht." };
      if (d === (p.stimme || null)) return { ok: true };
      const t = now();
      if (d !== null && t - (p.stimmeAm || 0) < STIMME_MS) return { ok: false, error: "Bitte kurz warten." };
      p.stimmeAm = t;
      p.stimme = d;
      for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:stimme", { id: p.id, daten: d });
      return { ok: true };
    });
  }
  /** Wer (wieder) hereinkommt, bekommt die Aufnahmen der anderen einzeln (nicht im Saalstand — sie sind zu groß). */
  function stimmenAn(room, socketId) {
    for (const q of room.leute) if (q.stimme && q.connected && q.socketId !== socketId) send(socketId, "pk:stimme", { id: q.id, daten: q.stimme });
  }

  function verlassen(socketId) {
    verlasseAltes(socketId);
    return { ok: true };
  }

  function trennen(socketId) {
    const e = eintrag(socketId);
    sockets.delete(socketId);
    const person = e?.person;
    if (!person || person.socketId !== socketId) return;
    person.connected = false;
    person.wegSeit = now(); // (party.js: das Pult wartet DJ_WEG_MS auf den DJ)
    person.socketId = null;
    person.sprach = false; // die Verbindung ist weg: das Mikrofon auch
    // war es der DJ: wenn das Pult nicht mehr auf ihn wartet, allen sagen, dass es frei ist
    if (e.room.party.dj === person.id) {
      const raum = e.room;
      partySenden(raum); // (gleich: das Pult wartet — djWartet)
      setTimeout(() => {
        if (rooms.get(raum.code) === raum && !person.connected && raum.party.dj === person.id) partySenden(raum);
      }, partyRaum.DJ_WEG_MS + 50).unref?.();
    }
    person.hoert = false;
    person.bulle = null; // (wer weg ist, sitzt nicht mehr auf dem Bullen — ohne Wertung)
    // … und steht nicht mehr am Kicker (der Automat übernimmt) oder am Greifautomaten (fällt er schon, läuft er zu Ende)
    // (Runde 59: und gibt den Platz am Billardtisch frei)
    if (person.geraet?.art === "kicker" || person.geraet?.art === "flipper" || person.geraet?.art === "billard" || (person.geraet?.art === "greifer" && !e.room.greifer.faellt)) {
      geraetAb(e.room, person);
      greiferSenden(e.room);
    }
    durchsageAus(e.room, person);
    person.tablet = false;
    schichtDienst.verlassen(e.room, person); // (Runde 78: ohne Verbindung kein Feierabend-Fenster, die Gäste warten nicht)
    if (person.timer) clearTimeout(person.timer);
    person.timer = setTimeout(() => {
      const room = rooms.get(e.room.code);
      if (!room || person.connected || !room.leute.includes(person)) return;
      entfernen(room, person);
      if (!aufraeumen(room)) senden(room);
    }, GNADE_MS);
    person.timer.unref?.();
    senden(e.room);
  }

  /** Regelmäßig aufrufen: leere Säle verschwinden. */
  function tick() {
    const t = now();
    // Spielzeit: jede Person mit Konto sammelt aktive Zeit; je volle Minute ein Kronkorken (spielzeit gibt es nur mit
    // Konto-Speicher — in Tests und im Prüfstand ohne bleibt alles, wie es war)
    if (spielzeit) {
      for (const room of rooms.values()) {
        for (const p of room.leute) {
          const konto = room.kontoVon.get(p.id);
          const vorher = p.kkTick || t;
          p.kkTick = t;
          if (!konto || !p.connected || !(t - (p.aktivAm || 0) <= KK_AKTIV_MS)) continue;
          p.kkMs = (p.kkMs || 0) + Math.min(t - vorher, 30_000);
          if (p.kkMs < KK_MINUTE_MS) continue;
          p.kkMs -= KK_MINUTE_MS;
          try {
            const r = spielzeit(konto);
            if (r && r.gutgeschrieben > 0) send(p.socketId, "pk:kronkorken", { stand: r.stand, plus: r.gutgeschrieben });
          } catch (e) {
            console.error("[partykeller] Kronkorken:", e?.message || e);
          }
        }
      }
    }
    for (const room of [...rooms.values()]) {
      if (room.leute.some((p) => p.connected) || t - room.updatedAt <= LEER_NACH_MS) continue;
      for (const p of room.leute) if (p.timer) clearTimeout(p.timer);
      rooms.delete(room.code);
    }
  }

  function stats() {
    let spieler = 0;
    for (const room of rooms.values()) spieler += room.leute.filter((p) => p.connected).length;
    return { raeume: rooms.size, spieler };
  }

  return { erstellen, beitreten, profil, ort, geste, sprung, huepf, foto, marsh, rakete, schwimmtier, tierSchubs, stimme, admin, danke, event, versteck, lukas, trinken, schluck, uebergeben, anstossen, flasche, waschen, kritzeln, sitzen, aufstehen, haltung, essen, malen, ding, automat, casino: casinoAktion, kaugummi, kippe, steher, nehmen, bett, kreuz, fesseln, absturz, rutsche, aufzug, rad, geister, schiess, bulle, dart, greifer, kicker, flipper, security, faellt, folgen, kreis, stange, hockey, pong, billard, eishockey, status, geld, sagen, zuzweit, arm, doener, konfetti, sprach, signal, verlauf, kabine,
    /** Prüfstand und Tests: einen Schritt des Airhockey-Tischs von Hand rechnen. */
    _hockeySchritt: (code, dt) => rooms.get(code) && hockeySchritt(rooms.get(code), dt),
    /** Tests: einen Schritt des Kickers von Hand rechnen; das Ende einer Runde am Greifautomaten (sonst ein Zeitgeber). */
    _kickerSchritt: (code, dt) => rooms.get(code) && kickerSchritt(rooms.get(code), dt),
    _greiferEnde: (code) => rooms.get(code) && greiferEnde(rooms.get(code)),
    /** Tests: einen Takt der Barkeeper-Schicht von Hand rechnen (sonst eine Uhr je Saal, jede Sekunde). */
    _schichtTakt: (code) => rooms.get(code) && schichtDienst.takt(rooms.get(code)),
    _schichtUhrAus: (code) => rooms.get(code) && schichtDienst.uhrAus(rooms.get(code)),
    schicht, party, durchsage, kicken, liste, verlassen, trennen, tick, stats, _rooms: rooms };
}

module.exports = { HUEPFBURG, PISTOLE, TUER_FESSEL_MS, SCHUSS_VOR_MS, TUER_FREI_NACH_MS, TUER_FREI_OHNE_MS, SCHUSS_ZUCK, WUERFEL, WUERFEL_ZU_MS, WUERFEL_AUF_MS, WUERFEL_FRUEH_MS, WUERFEL_MAX_MS, WUERFEL_WECHSEL_MS, WUERFEL_PAUSE_MS, WUERFEL_WELTEN, createKeller, TEILE_KLEIDUNG, TEILE_ANDENKEN, TEILE_GESCHENK, EINSATZ_ARTEN, BRENNBAR, FEUER_VOR_MS, SANI_VOR_MS, EINSATZ_PAUSE_MS, LOSE, ABSTURZ_MS, HALTUNGEN, HALTUNG_WEG, LUKAS, lukasKraft, sauberTeile, TEILE_AB_VIP, TEILE_GEWINN, TEILE_LADEN, TEILE_LADEN_VIP, TEILE_EFFEKTE, GEHEIM, DING_ORT, KOPF_ORT, KREUZ, DARTS, GREIFER, KICKER, FLIPPER, SPASS_NEIN, BETT, FESSEL_MS, RUETTELN, RUETTEL_MS, PEITSCHE, RAZZIA_MS, RAZZIA_MUSIK_MS, BAHN_RUNTER_MS, KIPP_MS, RUTSCHE, BULLE, SECURITY, FALL_MS, DRUCKWELLE_MS, FLIEGER_MS, TORNADO_MS, FLUT_MS, UFO_MS, EVENT_PAUSE_MS, AUTOMAT, TRICHTER_NAH, ARM, GELD_NAH, GELD_MS, GELD_MAX, SAG_MS, ZWEI_NAH, ZWEI_MS, ZWEI_FRAGE_MS, KUSS_MAX, rauschJetzt, bauchJetzt, SPRUNG_MS, FOTO_KABINE, FOTO_PAUSE_MS, GEWITTER_MS, UEBERLADUNG_MS, PONG, PONG_MS, PONG_SCHLUCK, RADIERER, TEILE, DING_MS, CHIPS_ORTE, CHIPS_NAH, FOLGE_NAH, KREIS, STANGE, HOCKEY, GETRAENKE, SITZE, SITZ_NAH, KLO, KRITZEL_MAX, KRITZEL_PUNKTE, KRITZEL_FARBEN, KRITZEL_DICKEN, KRITZEL_MS, ANSTOSS_NAH, ANSTOSS_MS, FLASCHE_MS, FLASCHE_PAUSE_MS, KOTZ_AB, KOTZ_NUECHTERN, KOTZ_PAUSE_MS, PFUETZE_MS, PFUETZEN_MAX, SCHLUCK_MS, BAUCH_MAX, BAUCH_MS, BAUCH_TANZ, CHIP, ESS_MS, SCHLAF_AB, MAL_MAX, MOTIVE, MAL_MS, MAX_LEUTE, SAAL, TAENZE, TANZ_TEMPI, DJ_ZONE, DJ_PLATZ, BAR_ZONE, STAB_MAX, RAUSCH_MAX, RAUSCH_MS, TRINK_MS, GNADE_MS, LEER_NACH_MS };
