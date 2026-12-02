// drehbuecher.cjs — die Drehbücher der Partykeller-Clips, als Daten. Gedreht wird mit dreh.cjs (siehe LIESMICH.md).
//
// Ein Drehbuch:
//   id, titel, dauer (15–40 s), zeigt (ein Satz: welche Funktion), haengtAn (Teile der Welt — für „nach Umbau neu prüfen“)
//   besetzung  { gaeste: Zahl, dj: true, regie: true, ich: "gast" | "vip" | "admin" }
//              dj = Gast mit VIP-Pass am Pult (darf alle Events als DJ), regie = Betreiber, parkt unsichtbar im WC
//   aufbau     Schritte vor der Aufnahme, der Reihe nach
//   ablauf     Schritte während der Aufnahme, mit t = Sekunde im Clip
//   passagen   [{ von, bis, text, bild }] — text spricht Valentin ein; die erste Passage ist der Aufhänger (≤ 2,6 s)
//   hud: true  die Leisten des Spiels bleiben im Bild (sonst ausgeblendet), vorlauf: Sekunden Wartezeit vor der Aufnahme
//
// Schritte (wer fehlt = die Kamera-Figur im Browser):
//   stell { ort, ebene? }   blick { auf | r, n }   schwenk { auf | um, n, dauer }   gehe { ort }   abstand { a }
//   vorn { an }   tanz { tanz }   sende { ev, daten }   taste { taste }   benutze   knopf { id }   klick { text }   warte { sek }
//   wer: "gaeste" | "gast:3" | "dj" | "regie" →  verteile { ort, r, auf, ebene, bogen: [von, bis] Grad } · stell · laufe { ort, dauer } · tanz · teile
//        · sprung · sende { ev, daten } · auflegen { tempo, farbe, rauch, strobo } · pult { daten } · event { art }
//
// Orte sind Namen aus den Dateien des Spiels ("datei.js#NAME", Rechtecke = Mitte), mit dx/dz verschoben — keine
// abgeschriebenen Koordinaten: Wird ein Raum verlegt, zieht der Clip mit; gibt es den Namen nicht mehr, bricht der Lauf
// mit einer klaren Meldung ab. Ebenen: 0 Saal und draußen, 2 Empore, 3 Dach, 4 Untergeschoss.
//
// Regeln für die Texte: Ich-Form, nur was im Bild wirklich passiert, keine Geheimnisse des Clubs (TABU unten — die
// soll man selbst finden), höchstens 3,2 Wörter je Sekunde. `node dreh.cjs pruefen` wacht darüber.

const TABU = /razzia|polizei|feuerwehr|krankenwagen|sanit|hausdrink|tresor|gel[aä]nder|steck(t|en) fest|kaugummi|spiegelregen|mondgesicht|andenken|stripp/i;

// Orte
const TF = "scene/technik.js#TANZFLAECHE";
const DJ = "scene/technik.js#DJ_PLATZ";
const STANGE = "tanzen.js#STANGE";
const EINGANG = "aussen.js#TUER_EINGANG";
const DACH = "ebenen.js#DACH";
const POOL = "aussen.js#POOL";
const WIESE = "festwiese.js#FESTWIESE";

// Tänze und Sachen für die Gäste (nur Stücke, die im Streamer-Modus bleiben)
const RAVE = ["shuffle", "hakken", "jumpstyle", "fistpump", "handsup", "stomp", "floss", "twist"];
const BUNT = ["salsa", "charleston", "moonwalk", "robot", "chicken", "bhangra", "russian", "spin"];
const SACHEN = [{ brille: 1, haare: 1 }, { kopf: 2, hals: 1 }, { haare: 3, hals: 2 }, { brille: 2, kopf: 1 }, { haare: 5 }, { kopf: 3, brille: 1 }, { haare: 2, hals: 3 }, {}];
const STAEBE = [1, 0, 3, 0, 5, 2, 0, 7];

/** Menge auf der Tanzfläche: zwei Ringe um die Mitte, Blick zum DJ, alle tanzen, bunt angezogen. */
const menge = (taenze = RAVE, r = 3.4) => [
  { wer: "gaeste", tu: "verteile", ort: TF, r, zweiRinge: true, auf: DJ, bogen: [55, 305] },
  { wer: "gaeste", tu: "teile", teile: SACHEN, stab: STAEBE },
  { wer: "gaeste", tu: "tanz", tanz: taenze },
];
const musik = (mehr = {}) => ({ wer: "dj", tu: "auflegen", tempo: 140, farbe: 0, rauch: 35, ...mehr });
const effekt = (t, name) => ({ t, wer: "dj", tu: "pult", daten: { art: "effekt", effekt: name } });

const DREHBUECHER = [
  {
    id: "ueberblick",
    titel: "Der ganze Club in 30 Sekunden",
    zeigt: "Rundgang im Schnelldurchlauf: Tanzfläche, Bar, Dachterrasse, Pool, Festwiese, Eisbar",
    haengtAn: ["saal", "dach", "hof", "festwiese", "eisbar"],
    dauer: 30,
    besetzung: { gaeste: 10, dj: true },
    aufbau: [musik(), ...menge(), { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: TF, dz: 7.5 } }, { tu: "blick", auf: DJ, n: 0.02 }],
    ablauf: [
      { t: 0.2, tu: "schwenk", um: 0.5, dauer: 4.5 },
      effekt(1.5, "konfetti"),
      { t: 5, tu: "stell", ort: { ort: STANGE, dx: 2.2 } }, { t: 5.05, tu: "blick", auf: { ort: STANGE, dx: 9 }, n: 0 }, { t: 5.2, tu: "schwenk", um: -0.7, dauer: 4.5 },
      { t: 10, tu: "stell", ort: "dachSpiele.js#FEUERSCHALE", ebene: 3 }, { t: 10.05, tu: "blick", auf: "dachSpiele.js#RAMPE", n: 0.05 }, { t: 10.2, tu: "schwenk", um: 1.6, dauer: 4.5 },
      { t: 15, tu: "stell", ort: { ort: POOL, dz: 6 }, ebene: 0 }, { t: 15.05, tu: "blick", auf: POOL, n: -0.12 }, { t: 15.2, tu: "schwenk", um: 0.8, dauer: 4.5 },
      { t: 20, tu: "stell", ort: { ort: "festwiese.js#BUEHNE", dz: -9 } }, { t: 20.05, tu: "blick", auf: "festwiese.js#RAD_FAHRT.tor", n: 0.22 }, { t: 20.2, tu: "schwenk", um: 0.9, dauer: 4.5 },
      // (am Tresen der Eisbar, Blick in die Eishalle — seit Runde 61 liegt das Feld quer, die Halle neben dem Billard)
      { t: 25, tu: "stell", ort: { ort: "anbau.js#EISBAR", dx: 3.4, dz: 1.2 } }, { t: 25.05, tu: "blick", auf: "eishockey.js#MITTE", n: 0.02 }, { t: 25.2, tu: "schwenk", um: -0.35, dauer: 4.5 },
    ],
    passagen: [
      { von: 0, bis: 2.4, text: "Ich hab einen Club gebaut. Im Browser.", bild: "Tanzfläche voller Blobs, Konfetti" },
      { von: 2.6, bis: 5, text: "Mit Tanzfläche und DJ-Pult.", bild: "Schwenk über die Menge" },
      { von: 5.2, bis: 9.8, text: "Mit einer Bar, an der man wirklich betrunken wird.", bild: "Bar an der Seitenwand" },
      { von: 10.2, bis: 14.8, text: "Mit Dachterrasse, Feuerschale und Raketen.", bild: "Dachterrasse bei Nacht" },
      { von: 15.2, bis: 19.8, text: "Mit Pool im Hof. Die Rutsche kommt vom Dach.", bild: "Pool und Rutschenturm" },
      { von: 20.2, bis: 24.8, text: "Hinterm Haus steht ein Riesenrad.", bild: "Festwiese mit Riesenrad" },
      { von: 25.2, bis: 29.8, text: "Und eine Eisbar gibt es auch. Kostenlos, Link in der Bio.", bild: "Eisbar mit Eisfläche" },
    ],
  },
  {
    id: "illusionswuerfel",
    titel: "Der Illusionswürfel",
    zeigt: "Illusionswürfel: Bildschirm-Wände schließen sich um Tanzfläche und Pult, drinnen Tiefsee, Weltraum und Lava, man schwebt",
    haengtAn: ["saal", "wuerfel"],
    dauer: 35,
    besetzung: { gaeste: 10, dj: true },
    aufbau: [musik({ farbe: 5, rauch: 20 }), ...menge(RAVE, 3.0), { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: TF, dz: 3.6 } }, { tu: "blick", auf: DJ, n: 0.05 }],
    ablauf: [
      // der DJ schließt den Würfel (Welt 0 = Tiefsee fest gewählt, sonst würfelt der Server); dicht nach 7 s
      { t: 0.3, wer: "dj", tu: "sende", ev: "pk:event", daten: { art: "wuerfel", welt: 0 } },
      { t: 1, tu: "schwenk", um: 0.6, n: 0.22, dauer: 3.5 },
      { t: 5, tu: "schwenk", um: -0.6, n: 0.5, dauer: 2.5 },
      { t: 8, tu: "schwenk", um: 0.5, n: 0.05, dauer: 3 },
      // Schweben: kurz von hinten, damit man den eigenen Blob steigen sieht
      { t: 11.2, tu: "abstand", a: 5.2 },
      { t: 12, tu: "taste", taste: "Space" }, { t: 12.4, wer: "gaeste", tu: "sprung" },
      { t: 15, tu: "abstand", a: 0 },
      { t: 15.3, wer: "dj", tu: "sende", ev: "pk:event", daten: { art: "wuerfelWelt", welt: 1 } },
      { t: 15.6, tu: "schwenk", um: -1.3, n: 0.3, dauer: 5 },
      { t: 19, wer: "gaeste", tu: "sprung" },
      { t: 21.6, wer: "dj", tu: "sende", ev: "pk:event", daten: { art: "wuerfelWelt", welt: 4 } },
      { t: 22, tu: "schwenk", um: 0.8, n: -0.4, dauer: 4 },
      // nach draußen (ein weiter Satz gilt als Versetzen, die Wand hält ihn nicht auf): der Würfel von außen, dann auf
      // (Öffnen dauert 5 s, erst die Decke, dann die Wände: früh genug auslösen, damit der Club am Ende wieder da ist)
      { t: 26.6, tu: "stell", ort: { ort: TF, dz: 12 } }, { t: 26.65, tu: "blick", auf: TF, n: 0.14 },
      { t: 27, tu: "schwenk", um: 0.25, n: 0.2, dauer: 2 },
      { t: 28.8, wer: "dj", tu: "sende", ev: "pk:event", daten: { art: "wuerfelAuf" } },
      { t: 29.5, tu: "schwenk", um: -0.25, n: 0.08, dauer: 4 },
    ],
    passagen: [
      { von: 0, bis: 2.4, text: "Gleich ist dieser Club verschwunden.", bild: "Menge tanzt, an der Wand läuft ein Countdown" },
      { von: 3, bis: 7.5, text: "Um Tanzfläche und Pult fahren Wände aus Bildschirmen hoch.", bild: "Wände wachsen, die Decke schließt sich" },
      { von: 8.5, bis: 11, text: "Zu. Und wir stehen mitten in der Tiefsee.", bild: "Tiefsee rundherum, Fischschwärme" },
      { von: 11.5, bis: 14.8, text: "Hier drin schwebt jeder. Leertaste, und ich treibe nach oben.", bild: "Mein Blob von hinten, steigt langsam" },
      { von: 15.6, bis: 21, text: "Der DJ wechselt die Welt. Weltraum, über einem Planeten.", bild: "Überblenden in den Weltraum, Felsbrocken" },
      { von: 22, bis: 26.5, text: "Oder ein See aus Lava, direkt unter den Füßen.", bild: "Blick nach unten auf den Lavasee" },
      { von: 26.8, bis: 29.2, text: "Von draußen sieht das so aus.", bild: "Der Würfel von außen, Leuchtpunkte" },
      { von: 30.5, bis: 34.8, text: "Fünf Welten, jeder DJ darf. Probier es aus.", bild: "Wände fahren ein, der Club ist wieder da" },
    ],
  },
  {
    id: "dach-auf",
    titel: "Dach auf",
    zeigt: "„Dach auf“: Dach fährt auseinander, die Tanzfläche hebt ab, Feuerwerk über der Stadt",
    haengtAn: ["saal", "dach", "flug"],
    dauer: 34,
    besetzung: { gaeste: 10, dj: true },
    aufbau: [musik(), ...menge(RAVE, 3.0), { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: TF, dz: 3.6 } }, { tu: "blick", auf: DJ, n: 0.05 }],
    ablauf: [
      { t: 0.3, wer: "dj", tu: "pult", daten: { art: "flug" } },
      { t: 3, tu: "schwenk", um: 0, n: 0.75, dauer: 4 },
      { t: 10, tu: "schwenk", um: 0, n: 0.1, dauer: 3 },
      { t: 15, tu: "schwenk", um: 2.4, n: -0.2, dauer: 7 },
      { t: 23, tu: "schwenk", um: 2.2, n: 0.35, dauer: 8 },
      { t: 26, wer: "gaeste", tu: "sprung" },
    ],
    passagen: [
      { von: 0, bis: 2.2, text: "Dieser Club hat gleich kein Dach mehr.", bild: "Menge tanzt, Countdown läuft" },
      { von: 3, bis: 8, text: "Der DJ drückt einen Knopf, und über uns fährt das Dach auseinander.", bild: "Blick nach oben, Dach öffnet sich" },
      { von: 9, bis: 14.5, text: "Dann hebt die komplette Tanzfläche ab. Mit allen, die draufstehen.", bild: "Fläche steigt durch die Luke" },
      { von: 15.5, bis: 22, text: "Fünfzehn Meter über der Stadt. Unter uns die Straße, um uns Feuerwerk.", bild: "Rundblick über die Stadt" },
      { von: 23, bis: 29, text: "Oben springt man höher. Runter geht es erst, wenn der DJ landet.", bild: "Gäste springen, Drohnen am Himmel" },
      { von: 30, bis: 33.5, text: "Das geht einmal pro Lied. Probier es aus.", bild: "Feuerwerk" },
    ],
  },
  {
    id: "abfahrt",
    titel: "Fahrt in den Keller",
    zeigt: "Abfahrt: Tanzfläche und DJ-Bühne fahren in die Halle unter dem Keller, mit Reaktorkern",
    haengtAn: ["saal", "unterwelt", "flug"],
    dauer: 34,
    besetzung: { gaeste: 10, dj: true },
    aufbau: [musik({ farbe: 2 }), ...menge(RAVE, 3.0), { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: TF, dz: 3.6 } }, { tu: "blick", auf: DJ, n: 0 }],
    ablauf: [
      { t: 0.3, wer: "dj", tu: "event", art: "abfahrt" },
      { t: 4, tu: "schwenk", um: 0, n: -0.45, dauer: 4 },
      // (der Kern liegt hinter der Bühne, 85 m weit: von der Mitte der Fläche verdeckt ihn die Leinwand hinter dem DJ —
      // deshalb an den rechten Rand, von dort geht der Blick an der Leinwand vorbei)
      { t: 10, tu: "stell", ort: { ort: TF, dx: 5.8, dz: -3.6 } }, { t: 10.05, tu: "blick", auf: { ort: DJ, dx: 2.5, dz: -70 }, n: -0.04 },
      { t: 12, tu: "schwenk", um: 0.25, n: 0.02, dauer: 5 },
      { t: 19, tu: "schwenk", um: -0.5, n: -0.08, dauer: 6 },
      { t: 25.3, tu: "schwenk", auf: { ort: DJ, dx: 2.5, dz: -70 }, n: -0.04, dauer: 1.5 },
      { t: 26, wer: "dj", tu: "pult", daten: { art: "drop" } },
    ],
    passagen: [
      { von: 0, bis: 2.4, text: "Unter meinem Keller ist noch ein Keller.", bild: "Menge tanzt, Warnlichter" },
      { von: 3.5, bis: 9, text: "Der Boden geht auf, und die Tanzfläche fährt nach unten. Neunzig Meter.", bild: "Schacht, Fläche sinkt" },
      { von: 10, bis: 17, text: "Unten wartet eine Halle mit einem Reaktorkern in der Mitte.", bild: "Halle, Kern, Ringe" },
      { von: 18, bis: 25, text: "Die Bühne kreist um den Kern, Rochen aus Licht ziehen vorbei.", bild: "Umlauf, Rochen" },
      { von: 26, bis: 33.5, text: "Und beim Drop kollabiert das Ding. Dafür braucht der DJ den VIP-Pass.", bild: "Countdown, Kollaps" },
    ],
  },
  {
    id: "achterbahn",
    titel: "Die Tanzfläche ist eine Achterbahn",
    zeigt: "Achterbahn-Event: die Tanzfläche fährt als Zug durch Stadt, Tunnel und Weltraum",
    haengtAn: ["saal", "achterbahn", "flug"],
    dauer: 36,
    vorlauf: 30,
    besetzung: { gaeste: 8, dj: true },
    aufbau: [musik({ farbe: 4 }), ...menge(RAVE, 2.8), { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: TF, dz: 3.2 } }, { tu: "blick", auf: DJ, n: 0 }, { wer: "dj", tu: "event", art: "achterbahn" }],
    ablauf: [
      { t: 6, tu: "schwenk", um: 0.9, n: -0.15, dauer: 5 },
      { t: 14, tu: "schwenk", um: -1.8, n: 0, dauer: 6 },
      { t: 24, tu: "schwenk", um: 0.9, n: 0.1, dauer: 5 },
    ],
    passagen: [
      { von: 0, bis: 2.4, text: "Meine Tanzfläche ist eine Achterbahn.", bild: "Fahrt, Blick nach vorn" },
      { von: 3.5, bis: 10, text: "Hinter dem DJ geht ein Tor auf, und der ganze Laden fährt los.", bild: "Strecke über der Stadt" },
      { von: 11, bis: 19, text: "Durch die Stadt, durch einen Tunnel unter Wasser, einmal ins All.", bild: "Schwenk zur Seite" },
      { von: 20, bis: 28, text: "Niemand ist angeschnallt. Alle stehen einfach drauf und tanzen weiter.", bild: "Gäste auf der Fläche" },
      { von: 29, bis: 35.5, text: "Fast drei Minuten dauert die Runde. Zurück geht es durchs Dach.", bild: "Fahrt" },
    ],
  },
  {
    id: "flut",
    titel: "Der Club läuft voll",
    zeigt: "Event Flut: Wasser steigt im Saal, Schwimmtiere treiben, man watet",
    haengtAn: ["saal", "flut"],
    dauer: 28,
    besetzung: { gaeste: 9, dj: true, regie: true },
    aufbau: [musik({ farbe: 5 }), ...menge(BUNT, 3.6), { tu: "abstand", a: 5.2 }, { tu: "stell", ort: { ort: TF, dz: 6.5 } }, { tu: "blick", auf: DJ, n: -0.1 }],
    ablauf: [
      { t: 0.3, wer: "regie", tu: "event", art: "flut" },
      { t: 6, tu: "schwenk", um: 0.8, n: -0.2, dauer: 6 },
      { t: 14, tu: "gehe", ort: { ort: TF, dz: 1 } },
      { t: 15, wer: "gast:0", tu: "sende", ev: "pk:schwimmtier", daten: { nr: 0 }, still: true },
      { t: 15.5, wer: "gast:1", tu: "sende", ev: "pk:schwimmtier", daten: { nr: 1 }, still: true },
      { t: 20, tu: "schwenk", um: -1.4, n: -0.15, dauer: 6 },
    ],
    passagen: [
      { von: 0, bis: 2.2, text: "Der Club läuft gerade voll.", bild: "Wasser kommt durch die Tür" },
      { von: 3.5, bis: 9, text: "Ein Knopf, und das Wasser steigt. Über einen Meter hoch.", bild: "Pegel steigt" },
      { von: 10, bis: 16, text: "Dann treiben Schwimmtiere durch den Saal. Flamingo, Ente, alles da.", bild: "Schwimmtiere" },
      { von: 17, bis: 22.5, text: "Reinsetzen, paddeln, andere wegschubsen.", bild: "Gäste im Schwimmtier" },
      { von: 23.5, bis: 27.5, text: "Nach einer Minute läuft es wieder ab.", bild: "Schwenk über den Saal" },
    ],
  },
  {
    id: "tornado",
    titel: "Tornado auf der Tanzfläche",
    zeigt: "Event Tornado: wirbelt alle auf der Tanzfläche hoch und wirft sie in den Saal",
    haengtAn: ["saal", "tornado"],
    dauer: 22,
    besetzung: { gaeste: 10, dj: true, regie: true },
    aufbau: [musik({ farbe: 1 }), ...menge(RAVE, 2.6), { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: TF, dz: 9 } }, { tu: "blick", auf: TF, n: 0.08 }],
    ablauf: [
      { t: 2.5, wer: "regie", tu: "event", art: "tornado" },
      { t: 6, tu: "schwenk", um: 0, n: 0.4, dauer: 3 },
      { t: 12, tu: "schwenk", um: 0, n: 0, dauer: 3 },
    ],
    passagen: [
      { von: 0, bis: 2.2, text: "Schau auf die Tanzfläche.", bild: "Menge tanzt" },
      { von: 3, bis: 8, text: "Das ist ein Tornado. Mitten im Club.", bild: "Wirbel bildet sich" },
      { von: 9, bis: 14.5, text: "Wer zu nah dran steht, fliegt einmal quer durch den Saal.", bild: "Blobs wirbeln hoch" },
      { von: 15.5, bis: 21.5, text: "Passiert ist niemandem was. Es sind Blobs.", bild: "Blobs landen und stehen auf" },
    ],
  },
  {
    id: "kippboden",
    titel: "Der Boden kippt",
    zeigt: "Event Kippboden: die Tanzfläche hebt ab und kippt, man rutscht und fällt herunter (aus der eigenen Sicht)",
    haengtAn: ["saal", "kippen", "flug"],
    dauer: 30,
    // ohne Gäste: Rutschen rechnet jeder Browser für die eigene Figur — Gäste aus Node blieben wie angeklebt stehen
    besetzung: { dj: true },
    aufbau: [musik({ farbe: 3 }), { tu: "abstand", a: 5.2 }, { tu: "stell", ort: { ort: TF, dz: 1.5 } }, { tu: "blick", auf: DJ, n: -0.12 }, { tu: "tanz", tanz: "shuffle" }],
    ablauf: [
      { t: 0.5, wer: "dj", tu: "event", art: "kippen" },
      { t: 12, tu: "schwenk", um: 0.5, n: -0.2, dauer: 5 },
      { t: 22, tu: "schwenk", um: -0.5, n: -0.05, dauer: 5 },
    ],
    passagen: [
      { von: 0, bis: 2.3, text: "Halt dich fest. Gleich kippt der Boden.", bild: "Ich allein auf der Tanzfläche" },
      { von: 3.5, bis: 9, text: "Die Tanzfläche hebt ab, und dann fängt sie an zu kippen.", bild: "Fläche steigt und neigt sich" },
      { von: 10, bis: 16.5, text: "Erst ein bisschen. Dann rutsche ich los.", bild: "Blob rutscht" },
      { von: 17.5, bis: 23.5, text: "Wer gegenläuft, bleibt länger oben.", bild: "Blob an der Kante" },
      { von: 24.5, bis: 29.5, text: "Wer runterfällt, steht unten wieder auf.", bild: "Fläche senkt sich" },
    ],
  },
  {
    id: "dj-effekte",
    titel: "Was der DJ alles zünden kann",
    zeigt: "Effekte des DJ-Pults: Konfetti, Flammen, CO₂, Funken, Laserkäfig, Schaum, Farbwechsel",
    haengtAn: ["saal", "technik"],
    dauer: 30,
    besetzung: { gaeste: 10, dj: true },
    aufbau: [musik({ rauch: 55 }), ...menge(), { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: TF, dz: 6.8 } }, { tu: "blick", auf: DJ, n: 0.08 }],
    ablauf: [
      effekt(2.6, "konfetti"),
      effekt(7, "feuer"),
      { t: 9, wer: "dj", tu: "pult", daten: { art: "regler", farbe: 3 } },
      effekt(11.5, "co2"),
      effekt(15, "funken"),
      { t: 17, wer: "dj", tu: "pult", daten: { art: "regler", farbe: 6 } },
      effekt(19.5, "laserkaefig"),
      effekt(24, "schaum"),
      { t: 3, tu: "schwenk", um: 0.35, dauer: 8 },
      { t: 13, tu: "schwenk", um: -0.7, dauer: 9 },
      { t: 23, tu: "schwenk", um: 0.35, n: 0, dauer: 6 },
    ],
    passagen: [
      { von: 0, bis: 2.4, text: "Bei mir darf jeder mal DJ sein.", bild: "DJ am Pult, Menge" },
      { von: 3, bis: 6.5, text: "Und der DJ hat Knöpfe. Konfetti.", bild: "Konfetti" },
      { von: 7, bis: 11, text: "Flammenwerfer an der Bühne.", bild: "Flammen" },
      { von: 11.5, bis: 14.5, text: "CO₂ von oben.", bild: "CO₂-Stöße" },
      { von: 15, bis: 19, text: "Funken, und die Farbe vom ganzen Licht.", bild: "Funken, Farbwechsel" },
      { von: 19.5, bis: 23.5, text: "Ein Laserkäfig im Takt.", bild: "Laserkäfig" },
      { von: 24, bis: 29.5, text: "Und zum Schluss Schaum. Die Musik kommt per YouTube-Link.", bild: "Schaumkanonen" },
    ],
  },
  {
    id: "drop",
    titel: "Der Drop",
    zeigt: "Drop-Knopf: vier Sekunden Countdown in Zeitlupe, dann geht alles auf einmal los",
    haengtAn: ["saal", "technik"],
    dauer: 20,
    besetzung: { gaeste: 12, dj: true },
    aufbau: [musik({ rauch: 60, tempo: 150 }), ...menge(RAVE, 3.6), { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: TF, dz: 7.2 } }, { tu: "blick", auf: DJ, n: 0.06 }],
    ablauf: [
      { t: 4, wer: "dj", tu: "pult", daten: { art: "drop" } },
      { t: 8.2, wer: "gaeste", tu: "sprung" },
      { t: 8.3, wer: "gaeste", tu: "tanz", tanz: ["jumpstyle", "hakken", "fistpump"] },
      { t: 9, tu: "schwenk", um: 0.5, dauer: 5 },
      effekt(12, "konfetti"),
    ],
    passagen: [
      { von: 0, bis: 2.2, text: "Warte auf den Drop.", bild: "Menge tanzt" },
      { von: 4, bis: 8, text: "Vier. Drei. Zwei. Eins.", bild: "Countdown, Zeitlupe, Licht geht aus" },
      { von: 8.5, bis: 13, text: "Jeder DJ legt den Drop selbst auf die Sekunde.", bild: "Alles geht los" },
      { von: 14, bis: 19.5, text: "Der Club merkt sich die Stelle fürs nächste Mal.", bild: "Schwenk über die Menge" },
    ],
  },
  {
    id: "lichtgewitter",
    titel: "Lichtgewitter und Überladung",
    zeigt: "Events Lichtgewitter und Überladung (Strom weg, dann alles auf einmal)",
    haengtAn: ["saal", "technik"],
    dauer: 24,
    besetzung: { gaeste: 10, dj: true },
    aufbau: [musik({ farbe: 7, rauch: 50 }), ...menge(), { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: TF, dz: 7 } }, { tu: "blick", auf: DJ, n: 0.15 }],
    ablauf: [
      { t: 1, wer: "dj", tu: "event", art: "gewitter" },
      { t: 3, tu: "schwenk", um: 0.6, n: 0.3, dauer: 6 },
      { t: 12, wer: "dj", tu: "event", art: "ueberladung" },
      { t: 13, tu: "schwenk", um: -0.6, n: 0.1, dauer: 6 },
    ],
    passagen: [
      { von: 0, bis: 2.2, text: "Das hier ist ein Gewitter. Drinnen.", bild: "Blitze unter der Decke" },
      { von: 3, bis: 10, text: "Blitze quer durch den Saal, im Takt der Musik.", bild: "Lichtgewitter" },
      { von: 12, bis: 17, text: "Und das ist die Überladung: Strom weg.", bild: "Saal wird dunkel" },
      { von: 18, bis: 23.5, text: "Vier Schläge Dunkelheit. Dann alles auf einmal.", bild: "Alle Lichter gleichzeitig" },
    ],
  },
  {
    id: "taenze",
    titel: "56 Tänze",
    zeigt: "Tänze-Rad: viele verschiedene Tänze, alle paar Sekunden ein neuer",
    haengtAn: ["saal"],
    dauer: 26,
    besetzung: { gaeste: 9, dj: true },
    aufbau: [musik({ tempo: 128, farbe: 4 }), { wer: "gaeste", tu: "verteile", ort: { ort: TF, dz: -1 }, reihe: 1.45, auf: { ort: TF, dz: 12 } }, { wer: "gaeste", tu: "teile", teile: SACHEN }, { wer: "gaeste", tu: "tanz", tanz: "shuffle" }, { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: TF, dz: 6.4 } }, { tu: "blick", auf: { ort: TF, dx: -2, dz: -1 }, n: -0.02 }],
    ablauf: [
      { t: 4, wer: "gaeste", tu: "tanz", tanz: "floss" },
      { t: 8, wer: "gaeste", tu: "tanz", tanz: "moonwalk" },
      { t: 12, wer: "gaeste", tu: "tanz", tanz: "hakken" },
      { t: 16, wer: "gaeste", tu: "tanz", tanz: "robot" },
      { t: 20, wer: "gaeste", tu: "tanz", tanz: BUNT },
      { t: 1, tu: "schwenk", um: 0.6, dauer: 10 },
      { t: 13, tu: "schwenk", um: -0.6, dauer: 11 },
    ],
    passagen: [
      { von: 0, bis: 2.3, text: "Mein Club kann 56 Tänze.", bild: "Reihe tanzt Shuffle" },
      { von: 4, bis: 7.5, text: "Floss. Natürlich.", bild: "Floss" },
      { von: 8, bis: 11.5, text: "Moonwalk.", bild: "Moonwalk" },
      { von: 12, bis: 15.5, text: "Hakken, für die Harten.", bild: "Hakken" },
      { von: 16, bis: 19.5, text: "Roboter.", bild: "Robot" },
      { von: 20, bis: 25.5, text: "Taste G, Tanz aussuchen, fertig. Das Tempo stellst du auch ein.", bild: "Alle tanzen durcheinander" },
    ],
  },
  {
    id: "stangen-kaefige",
    titel: "Stangen und Gogo-Käfige",
    zeigt: "Tanzstangen im Saal und Gogo-Käfige neben der Bühne",
    haengtAn: ["saal"],
    dauer: 22,
    besetzung: { gaeste: 8, dj: true },
    aufbau: [
      musik({ farbe: 6 }),
      { wer: "gaeste", tu: "verteile", ort: TF, r: 3.2, auf: DJ, bogen: [300, 420] }, { wer: "gaeste", tu: "tanz", tanz: RAVE },
      { wer: "gast:0", tu: "stell", ort: { ort: STANGE, dz: 1.2 } }, { wer: "gast:0", tu: "sende", ev: "pk:stange", daten: { an: true, nr: 1 } },
      { wer: "gast:1", tu: "sende", ev: "pk:stange", daten: { an: true, nr: 3 }, still: true },
      { wer: "gast:2", tu: "sende", ev: "pk:stange", daten: { an: true, nr: 4 }, still: true },
      { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: STANGE, dx: -4.2, dz: 2.6 } }, { tu: "blick", auf: STANGE, n: 0.05 },
    ],
    ablauf: [
      { t: 9, tu: "stell", ort: { ort: DJ, dz: 6.5 } }, { t: 9.05, tu: "blick", auf: { ort: DJ, dx: 7 }, n: 0.12 },
      { t: 10, tu: "schwenk", auf: { ort: DJ, dx: -7 }, n: 0.12, dauer: 9 },
    ],
    passagen: [
      { von: 0, bis: 2.2, text: "Ja, es gibt eine Stange.", bild: "Blob tanzt an der Stange" },
      { von: 3, bis: 8.5, text: "Zwei sogar. Wer dran will, drückt E und tanzt, so lange er mag.", bild: "Stange auf dem Podest" },
      { von: 9.5, bis: 15, text: "Neben der Bühne hängen die Gogo-Käfige.", bild: "Käfige links und rechts der Bühne" },
      { von: 16, bis: 21.5, text: "Geht das Dach auf, fliegen die mit.", bild: "Schwenk über die Bühne" },
    ],
  },
  {
    id: "tanzkreis",
    titel: "Tanzkreis",
    zeigt: "Tanzkreis: alle im Ring, reihum kommt einer in die Mitte",
    haengtAn: ["saal"],
    dauer: 24,
    besetzung: { gaeste: 9, dj: true },
    aufbau: [
      musik({ tempo: 124, farbe: 2 }),
      { wer: "gaeste", tu: "verteile", ort: TF, r: 2.2, auf: TF }, { wer: "gaeste", tu: "teile", teile: SACHEN },
      { wer: "gast:0", tu: "sende", ev: "pk:kreis", daten: { art: "auf" } },
      { wer: "gaeste", tu: "sende", ev: "pk:kreis", daten: { art: "dazu" }, still: true },
      { wer: "gaeste", tu: "tanz", tanz: BUNT },
      { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: TF, dz: 10.5 } }, { tu: "blick", auf: TF, n: 0 },
    ],
    ablauf: [{ t: 2, tu: "schwenk", um: 0.15, dauer: 9 }, { t: 12, tu: "schwenk", um: -0.3, dauer: 10 }],
    passagen: [
      { von: 0, bis: 2.2, text: "Wer traut sich in die Mitte?", bild: "Ring aus Blobs" },
      { von: 3, bis: 9, text: "Einer macht einen Tanzkreis auf, die anderen kommen mit E dazu.", bild: "Kreis, einer in der Mitte" },
      { von: 10, bis: 16, text: "Alle zwölf Sekunden ist der Nächste dran. Ob er will oder nicht.", bild: "Wechsel in der Mitte" },
      { von: 17, bis: 23.5, text: "Bis zu vierzehn Leute passen in den Kreis.", bild: "Schwenk" },
    ],
  },
  {
    id: "bar",
    titel: "Die Bar",
    zeigt: "Bar: Getränke nehmen, trinken, der Rausch ist am Blob zu sehen",
    haengtAn: ["saal", "bar"],
    dauer: 26,
    besetzung: { gaeste: 4, dj: true },
    aufbau: [
      musik({ farbe: 8, rauch: 20 }),
      { wer: "gaeste", tu: "verteile", ort: { ort: STANGE, dx: 3.6, dz: 3 }, r: 1.6, auf: { ort: STANGE, dx: 3.6, dz: 3 } },
      { tu: "stell", ort: { ort: STANGE, dx: 4.2 } }, { tu: "blick", auf: { ort: STANGE, dx: 10 }, n: -0.02 }, { tu: "abstand", a: 0 },
    ],
    ablauf: [
      { t: 3, tu: "sende", ev: "pk:trinken", daten: { art: "bier" } },
      { t: 5, tu: "vorn", an: true },
      { t: 6, tu: "sende", ev: "pk:schluck" }, { t: 8, tu: "sende", ev: "pk:schluck" }, { t: 10, tu: "sende", ev: "pk:schluck" }, { t: 12, tu: "sende", ev: "pk:schluck" },
      { t: 13.5, tu: "sende", ev: "pk:trinken", daten: { art: "kurzer" } }, { t: 15, tu: "sende", ev: "pk:schluck" },
      { t: 16.5, tu: "sende", ev: "pk:trinken", daten: { art: "kurzer" } }, { t: 18, tu: "sende", ev: "pk:schluck" },
      { t: 19.5, tu: "sende", ev: "pk:trinken", daten: { art: "kurzer" } }, { t: 21, tu: "sende", ev: "pk:schluck" },
      { t: 22, tu: "tanz", tanz: "chicken" },
    ],
    passagen: [
      { von: 0, bis: 2.3, text: "An dieser Bar wird man wirklich betrunken.", bild: "Tresen mit Barkeeper" },
      { von: 3, bis: 7.5, text: "Bier, Cocktail oder Kurzer. Das Glas hab ich dann in der Hand.", bild: "Glas in der Hand" },
      { von: 8.5, bis: 13, text: "Getrunken wird mit Q. Schluck für Schluck.", bild: "Blob von vorn, trinkt" },
      { von: 14, bis: 20, text: "Und man sieht es mir an: rote Wangen, Schluckauf, Bläschen.", bild: "Rausch im Gesicht" },
      { von: 21, bis: 25.5, text: "Das geht nach ein paar Minuten wieder weg. Meistens.", bild: "Blob tanzt angetrunken" },
    ],
  },
  {
    id: "rutsche",
    titel: "Vom Dach in den Pool",
    zeigt: "Lange Rutsche von der Dachterrasse in den Pool im Hof, aus der Ich-Sicht",
    haengtAn: ["dach", "hof", "rutsche"],
    dauer: 22,
    besetzung: { gaeste: 5 },
    aufbau: [
      { wer: "gaeste", tu: "verteile", ort: { ort: POOL, dz: 5 }, r: 2.2, auf: POOL }, { wer: "gaeste", tu: "tanz", tanz: BUNT },
      { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: "rutsche.js#RUTSCHE.start", dx: 1.2, dz: 1 }, ebene: 3 }, { tu: "blick", auf: "rutsche.js#RUTSCHE.start", n: -0.15 },
    ],
    ablauf: [
      { t: 1.5, tu: "schwenk", um: 0, n: -0.3, dauer: 2 },
      { t: 4, tu: "sende", ev: "pk:rutsche" },
      { t: 16.6, tu: "schwenk", auf: { ort: POOL, dz: 5 }, n: 0.05, dauer: 2.5 },
    ],
    passagen: [
      { von: 0, bis: 2.3, text: "Auf meinem Dach steht eine Rutsche.", bild: "Einstieg auf der Dachterrasse" },
      { von: 3, bis: 8, text: "Einsteigen, und dann geht es abwärts. Am Haus entlang.", bild: "Fahrt in der Röhre" },
      { von: 9, bis: 15, text: "Zwölf Sekunden, unten eine Schraube, und dann der Pool.", bild: "Rutschenturm, Wasser" },
      { von: 16, bis: 21.5, text: "Danach ist man nass. Sieht jeder.", bild: "Im Pool, Gäste am Rand" },
    ],
  },
  {
    id: "dachterrasse",
    titel: "Die Dachterrasse",
    zeigt: "Dachterrasse: Feuerschale, Raketen von der Rampe, Blick über die Stadt",
    haengtAn: ["dach"],
    dauer: 24,
    besetzung: { gaeste: 6 },
    aufbau: [
      { wer: "gaeste", tu: "verteile", ort: "dachSpiele.js#FEUERSCHALE", r: 2.3, ebene: 3, bogen: [-50, 230] },
      { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: "dachSpiele.js#FEUERSCHALE", dx: -5.2 }, ebene: 3 }, { tu: "blick", auf: "dachSpiele.js#FEUERSCHALE", n: -0.08 },
    ],
    ablauf: [
      { t: 3, tu: "schwenk", um: 0.5, dauer: 5 },
      { t: 9, tu: "stell", ort: { ort: "dachSpiele.js#RAMPE", dx: -1.6 }, ebene: 3 }, { t: 9.05, tu: "blick", auf: "dachSpiele.js#RAMPE", n: 0.1 },
      { t: 10.5, tu: "sende", ev: "pk:rakete" },
      { t: 11, tu: "schwenk", um: 0, n: 0.7, dauer: 2.5 },
      { t: 16, tu: "schwenk", um: 2.2, n: 0.05, dauer: 7 },
    ],
    passagen: [
      { von: 0, bis: 2.4, text: "Mit dem Aufzug geht es aufs Dach.", bild: "Feuerschale, Gäste drumherum" },
      { von: 3, bis: 8.5, text: "Hier oben brennt eine Feuerschale. Marshmallows gibt es auch.", bild: "Feuer, Bänke" },
      { von: 9.5, bis: 15, text: "Und an der Rampe schießt jeder seine eigene Rakete ab.", bild: "Rakete steigt und platzt" },
      { von: 16, bis: 23.5, text: "Und der Blick geht einmal über die ganze Stadt.", bild: "Rundblick über die Stadt" },
    ],
  },
  {
    id: "riesenrad",
    titel: "Riesenrad hinterm Club",
    zeigt: "Festwiese: eine Runde im Riesenrad mit Blick über Club und Stadt",
    haengtAn: ["festwiese"],
    dauer: 30,
    besetzung: { gaeste: 4 },
    aufbau: [
      { wer: "gaeste", tu: "verteile", ort: { ort: "festwiese.js#RAD_FAHRT.tor", dz: 5 }, r: 2, auf: "festwiese.js#RAD_FAHRT.tor" },
      { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: "festwiese.js#RAD_FAHRT.tor", dz: 1.2 } }, { tu: "blick", auf: { ort: "festwiese.js#RAD_FAHRT.tor", dz: -8 }, n: 0.5 },
    ],
    ablauf: [
      { t: 3, tu: "sende", ev: "pk:rad" },
      { t: 9, tu: "schwenk", um: 1.4, n: -0.1, dauer: 8 },
      { t: 19, tu: "schwenk", um: -2.6, n: -0.25, dauer: 10 },
    ],
    passagen: [
      { von: 0, bis: 2.4, text: "Hinter meinem Club steht ein Riesenrad.", bild: "Blick am Rad hinauf" },
      { von: 3, bis: 8.5, text: "Am Tor einsteigen. In eine Gondel passen zwei.", bild: "Gondel fährt los" },
      { von: 9.5, bis: 17, text: "Von oben sieht man die Festwiese, die Buden und die Bühne.", bild: "Blick über die Festwiese" },
      { von: 18, bis: 25, text: "Und das Dach vom Club. Da drüben steigt die Achterbahn aus dem Haus.", bild: "Club von oben" },
      { von: 26, bis: 29.5, text: "Eine Runde, dann steht man wieder am Tor.", bild: "Abwärts" },
    ],
  },
  {
    id: "festwiese",
    titel: "Die Festwiese",
    zeigt: "Festwiese hinter dem Club: Bühne mit Bildschirm, Buden, Schießbude, Bierstand",
    haengtAn: ["festwiese"],
    dauer: 26,
    besetzung: { gaeste: 8, dj: true },
    aufbau: [
      musik(),
      { wer: "gaeste", tu: "verteile", ort: { ort: "festwiese.js#BUEHNE", dz: -7 }, r: 3, auf: "festwiese.js#BUEHNE", bogen: [-125, 125] }, { wer: "gaeste", tu: "tanz", tanz: BUNT }, { wer: "gaeste", tu: "teile", teile: SACHEN },
      { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: "festwiese.js#BUEHNE", dz: -13 } }, { tu: "blick", auf: "festwiese.js#BUEHNE", n: 0.12 },
    ],
    ablauf: [
      { t: 3, tu: "schwenk", um: 0.4, dauer: 4 },
      { t: 8, tu: "stell", ort: { ort: "festwiese.js#BIERSTAND.bar", dx: -5 } }, { t: 8.05, tu: "blick", auf: "festwiese.js#BIERSTAND", n: 0.05 },
      { t: 9, tu: "schwenk", um: -1.2, dauer: 7 },
      { t: 17, tu: "stell", ort: WIESE }, { t: 17.05, tu: "blick", auf: "festwiese.js#RAD_FAHRT.tor", n: 0.3 },
      { t: 18, tu: "schwenk", um: 2.4, n: 0.1, dauer: 7 },
    ],
    passagen: [
      { von: 0, bis: 2.4, text: "Durchs Tor neben dem Club: die Festwiese.", bild: "Bühne mit Bildschirm, Gäste davor" },
      { von: 3, bis: 7.5, text: "Auf der Bühne läuft, was der DJ drinnen auflegt.", bild: "Bühne, Boxen" },
      { von: 8.5, bis: 16, text: "Am Bierstand gibt es Maß und Glühwein. Gezapft wird selbst.", bild: "Bierstand, Biertische" },
      { von: 17.5, bis: 25.5, text: "Dazu Lichterketten, Buden, eine Schießbude mit Bestenliste und das Riesenrad.", bild: "Rundblick über den Platz" },
    ],
  },
  {
    id: "eisbar",
    titel: "Die Eisbar",
    zeigt: "Eisbar: Halle aus Eis mit Eisfläche, Pelzmantel und Schlittschuhe, Eishockey",
    haengtAn: ["eisbar"],
    dauer: 24,
    besetzung: { gaeste: 6 },
    aufbau: [
      // (seit Runde 61: Eishalle quer zur Bar, Feld 19 × 11 m längs z — rotes Tor hinten/links, blaues vorn/rechts;
      // aufs Eis geht es durch die Lücken in der Bande auf der Bar-Seite)
      { wer: "gaeste", tu: "verteile", ort: "eishockey.js#MITTE", r: 3.2, flach: 1.5, auf: "eishockey.js#MITTE" },
      { tu: "abstand", a: 5.2 }, { tu: "stell", ort: { ort: "anbau.js#EISBAR", dx: 2.6, dz: 1.2 } }, { tu: "blick", auf: "eishockey.js#MITTE", n: -0.02 },
    ],
    ablauf: [
      { t: 3, tu: "gehe", ort: { ort: "eishockey.js#MITTE", dx: -3.4, dz: 2.7 } },
      { t: 4, wer: "gast:0", tu: "laufe", ort: { ort: "eishockey.js#MITTE", dx: 2, dz: -7 }, dauer: 5 },
      { t: 4, wer: "gast:1", tu: "laufe", ort: { ort: "eishockey.js#MITTE", dx: -1.5, dz: 6.5 }, dauer: 5 },
      { t: 9.5, tu: "schwenk", auf: { ort: "eishockey.js#MITTE", dz: -9 }, n: -0.02, dauer: 3 },
      { t: 10, wer: "gast:2", tu: "laufe", ort: { ort: "eishockey.js#MITTE", dx: 1, dz: -6 }, dauer: 4 },
      { t: 10, wer: "gast:3", tu: "laufe", ort: { ort: "eishockey.js#MITTE", dx: -2, dz: -3 }, dauer: 4 },
      { t: 16.5, tu: "schwenk", auf: { ort: "eishockey.js#MITTE", dx: 6 }, n: 0.12, dauer: 2.5 },
      { t: 19.5, tu: "schwenk", auf: { ort: "eishockey.js#MITTE", dx: 2, dz: 9 }, n: 0, dauer: 3.5 },
    ],
    passagen: [
      { von: 0, bis: 2.4, text: "Hinter der Bar liegt die Eisbar.", bild: "Tresen aus Eis, dahinter die Eishalle" },
      { von: 3, bis: 9, text: "Wer reingeht, bekommt Pelzmantel, Fellmütze und Schlittschuhe.", bild: "Blob im Pelz läuft aufs Eis" },
      { von: 10, bis: 16, text: "Die Eisfläche ist neunzehn mal elf Meter. Man rutscht lange aus.", bild: "Blick übers Feld zum roten Tor, Blobs gleiten" },
      { von: 17, bis: 23.5, text: "Rotes Tor links, blaues rechts, ein Puck. Wer zuerst fünf Tore hat, gewinnt.", bild: "Anzeigetafel, dann das blaue Tor" },
    ],
  },
  {
    id: "ankunft",
    titel: "So kommt man an",
    zeigt: "Ankunft: Gehweg vor dem Club, Türsteher, Dönerbude, hinein in den Saal",
    haengtAn: ["strasse", "saal"],
    dauer: 26,
    besetzung: { gaeste: 9, dj: true },
    aufbau: [musik(), ...menge(), { tu: "abstand", a: 5.2 }, { tu: "stell", ort: { ort: EINGANG, dx: -9, dz: 4 } }, { tu: "blick", auf: { ort: EINGANG, dz: 3 }, n: 0.05 }],
    ablauf: [
      { t: 2.5, tu: "gehe", ort: { ort: EINGANG, dz: 2.4 } },
      { t: 8, tu: "schwenk", auf: "aussen.js#DOENER", n: 0.02, dauer: 2.5 },
      { t: 12, tu: "schwenk", auf: { ort: EINGANG, dz: -4 }, n: 0, dauer: 2 },
      { t: 14.5, tu: "gehe", ort: { ort: TF, dz: 6.5 } },
      { t: 21, tu: "schwenk", auf: DJ, n: 0.1, dauer: 3 },
      effekt(22, "konfetti"),
    ],
    passagen: [
      { von: 0, bis: 2.3, text: "So kommst du in meinen Club.", bild: "Gehweg bei Nacht, Fassade" },
      { von: 3, bis: 8, text: "Link anklicken, und du stehst auf dem Gehweg vor der Tür.", bild: "Blob läuft zum Eingang" },
      { von: 8.5, bis: 12, text: "Da drüben gibt es Döner. Der macht wieder nüchtern.", bild: "Dönerbude" },
      { von: 12.5, bis: 20, text: "Am Türsteher vorbei, durch die Tür, und dann wird es laut.", bild: "Türsteher, Eingang, Saal" },
      { von: 21, bis: 25.5, text: "Kein Download, kein Konto. Einfach rein.", bild: "Tanzfläche, Konfetti" },
    ],
  },
  {
    id: "hof-pool",
    titel: "Hof, Pool und Hüpfburg",
    zeigt: "Hof hinter dem Club: Pool mit Schwimmtieren, Liegen, Hüpfburg",
    haengtAn: ["hof"],
    dauer: 22,
    besetzung: { gaeste: 7 },
    aufbau: [
      { wer: "gaeste", tu: "verteile", ort: POOL, r: 2.4, flach: 0.6 },
      { wer: "gast:5", tu: "stell", ort: "huepfburg.js#HUEPFBURG" }, { wer: "gast:6", tu: "stell", ort: { ort: "huepfburg.js#HUEPFBURG", dx: 1.4 } },
      { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: POOL, dx: 6, dz: 6 } }, { tu: "blick", auf: POOL, n: -0.12 },
    ],
    ablauf: [
      { t: 2, tu: "schwenk", um: 0.5, dauer: 6 },
      { t: 10, tu: "stell", ort: { ort: "huepfburg.js#HUEPFBURG", dx: 6, dz: -3 } }, { t: 10.05, tu: "blick", auf: "huepfburg.js#HUEPFBURG", n: 0 },
      { t: 11, wer: "gast:5", tu: "sprung" }, { t: 12, wer: "gast:6", tu: "sprung" }, { t: 13.2, wer: "gast:5", tu: "sprung" }, { t: 14.2, wer: "gast:6", tu: "sprung" }, { t: 15.5, wer: "gast:5", tu: "sprung" },
      { t: 16.5, tu: "schwenk", auf: POOL, n: -0.05, dauer: 4 },
    ],
    passagen: [
      { von: 0, bis: 2.3, text: "Hinterm Club ist ein Pool.", bild: "Pool im Hof, Blobs im Wasser" },
      { von: 3, bis: 9, text: "Neunzehn Meter lang. Reinlaufen, schwimmen, auf dem Flamingo sitzen.", bild: "Schwimmen, Schwimmtiere" },
      { von: 10, bis: 16, text: "Daneben steht eine Hüpfburg. Braucht man die? Ja.", bild: "Blobs hüpfen" },
      { von: 17, bis: 21.5, text: "Der Hof ist für alle offen.", bild: "Schwenk zurück zum Pool" },
    ],
  },
  {
    id: "karaoke-keller",
    titel: "Karaoke im Untergeschoss",
    zeigt: "Untergeschoss: Lobby mit Bar und vier Karaoke-Kabinen",
    haengtAn: ["untergeschoss"],
    dauer: 20,
    besetzung: { gaeste: 6, dj: true },
    aufbau: [
      musik(),
      { wer: "gaeste", tu: "verteile", ort: { ort: "ebenen.js#BAR3", dx: 3.2, dz: -1.6 }, r: 1.3, ebene: 4, auf: "ebenen.js#BAR3" },
      // (die Lobby ist schmal: weiter weg von der Bar stünde die Kamera schon in einer Kabine)
      { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: "ebenen.js#BAR3", dx: -4.2, dz: -4.6 }, ebene: 4 }, { tu: "blick", auf: "ebenen.js#BAR3", n: 0 },
    ],
    ablauf: [
      { t: 3, tu: "schwenk", auf: { ort: "ebenen.js#BAR3", dx: 7, dz: -3.4 }, n: 0, dauer: 6 },
      { t: 10, tu: "schwenk", auf: { ort: "ebenen.js#BAR3", dx: 1, dz: -7.5 }, n: 0, dauer: 8 },
    ],
    passagen: [
      { von: 0, bis: 2.4, text: "Der Aufzug fährt auch nach unten.", bild: "Lobby im Untergeschoss, Bar" },
      { von: 3, bis: 9, text: "Hier unten ist es ruhiger: eine Bar, Sitzecken, ein Bildschirm mit dem Lied von oben.", bild: "Lobby" },
      { von: 10, bis: 19.5, text: "Und vier Karaoke-Kabinen. Tür zu, eigenes Lied, eigene Runde. Singen musst du selbst.", bild: "Türen der Kabinen" },
    ],
  },
  {
    id: "spielhalle",
    titel: "Die Spielhalle (VIP)",
    zeigt: "VIP-Spielhalle: mechanischer Bulle, Flipper, Kicker, Greifautomat",
    haengtAn: ["spassraum"],
    dauer: 24,
    besetzung: { gaeste: 5, gaesteRolle: "vip", ich: "vip", dj: true },
    aufbau: [
      musik(),
      { wer: "gaeste", tu: "verteile", ort: "bulle.js#BULLE", r: 3.4, auf: "bulle.js#BULLE", bogen: [60, 300] },
      { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: "bulle.js#BULLE", dz: 5.5 } }, { tu: "blick", auf: "bulle.js#BULLE", n: 0 },
    ],
    ablauf: [
      { t: 3, tu: "schwenk", um: 0.5, dauer: 5 },
      { t: 9, tu: "stell", ort: { ort: "spassSpiele.js#KICKER", dz: 4 } }, { t: 9.05, tu: "blick", auf: "spassSpiele.js#KICKER", n: -0.1 },
      { t: 10, tu: "schwenk", um: -0.9, n: -0.05, dauer: 5 },
      // (nah heran und fast ohne Schwenk: aus 4 m Abstand war der Automat im Hochkant-Bild nur ein Strich)
      { t: 16, tu: "stell", ort: { ort: "spassSpiele.js#GREIFER.steh", dx: 0.5, dz: 0.9 } }, { t: 16.05, tu: "blick", auf: "spassSpiele.js#GREIFER", n: 0.02 },
      { t: 17, tu: "schwenk", um: 0.18, n: -0.06, dauer: 6 },
    ],
    passagen: [
      { von: 0, bis: 2.4, text: "Unter den VIP-Räumen ist eine Spielhalle.", bild: "Bulle auf der Matte" },
      { von: 3, bis: 8.5, text: "Mit einem mechanischen Bullen. Wer am längsten oben bleibt, steht auf der Liste.", bild: "Bulle, Zuschauer" },
      { von: 9.5, bis: 15.5, text: "Kicker zu zweit, drei Flipper, Darts.", bild: "Kicker, Flipper" },
      { von: 16.5, bis: 23.5, text: "Und am Greifautomaten gewinnt man Kuscheltiere für die Hand.", bild: "Greifautomat" },
    ],
  },
  {
    id: "casino",
    titel: "Das Casino (VIP)",
    zeigt: "VIP-Casino: Roulette, Glücksrad, Pferderennen, Blackjack — mit Jetons nur für den Abend",
    haengtAn: ["casino"],
    dauer: 24,
    besetzung: { gaeste: 5, gaesteRolle: "vip", ich: "vip" },
    aufbau: [
      { wer: "gaeste", tu: "verteile", ort: "casino.js#ORTE.roulette", r: 2.6, ebene: 2, auf: "casino.js#ORTE.roulette", bogen: [120, 360] },
      { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: "casino.js#ORTE.roulette", dx: 3.6, dz: 2 }, ebene: 2 }, { tu: "blick", auf: "casino.js#ORTE.roulette", n: -0.12 },
    ],
    ablauf: [
      { t: 3, tu: "schwenk", auf: "casino.js#ORTE.rad", n: 0.1, dauer: 4 },
      { t: 9, tu: "schwenk", auf: "casino.js#ORTE.rennen", n: 0, dauer: 4 },
      // (eigener Standort für den Blackjack-Tisch: vom Roulette aus läge in derselben Blickrichtung etwas, das man
      // selbst finden soll)
      { t: 14.8, tu: "stell", ort: { ort: "casino.js#ORTE.bj", dx: -4.2, dz: 2.2 }, ebene: 2 }, { t: 14.85, tu: "blick", auf: { ort: "casino.js#ORTE.bj", dz: -1.5 }, n: -0.06 },
      { t: 15.5, tu: "schwenk", um: -0.2, dauer: 3.5 },
      // (der Preisschalter steht im Foyer, von der Halle aus hinter einer Wand: hingehen statt hinschwenken)
      { t: 19.8, tu: "stell", ort: { ort: "casino.js#ORTE.schalter", dx: -1.2, dz: -2.3 }, ebene: 2 }, { t: 19.85, tu: "blick", auf: "casino.js#ORTE.schalter", n: 0 },
      { t: 20.5, tu: "schwenk", um: 0.2, dauer: 3 },
    ],
    passagen: [
      { von: 0, bis: 2.4, text: "Im VIP-Bereich ist ein Casino.", bild: "Roulettetisch mit Croupier" },
      { von: 3, bis: 8.5, text: "Roulette, und an der Wand ein Glücksrad mit Glühbirnen.", bild: "Glücksrad" },
      { von: 9.5, bis: 14.5, text: "Pferderennen: ein Pferd aussuchen, setzen, mitfiebern.", bild: "Rennbahn" },
      { von: 15.5, bis: 19.5, text: "Blackjack gegen die Dealerin.", bild: "Blackjack-Tisch" },
      { von: 20, bis: 23.8, text: "Gespielt wird um Jetons. Die gibt es geschenkt, nie für Geld.", bild: "Preisschalter" },
    ],
  },
  {
    id: "outfits",
    titel: "Dein Blob, dein Outfit",
    zeigt: "Umkleide: Frisuren, Brillen, Hüte, Leuchtstäbe — jeder Blob sieht anders aus",
    haengtAn: ["saal"],
    dauer: 22,
    besetzung: { gaeste: 8, dj: true },
    aufbau: [
      musik({ tempo: 120, farbe: 4, rauch: 10 }),
      { wer: "gaeste", tu: "verteile", ort: { ort: TF, dz: -1 }, reihe: 1.45, auf: { ort: TF, dz: 12 } }, { wer: "gaeste", tu: "teile", teile: SACHEN, stab: STAEBE },
      { tu: "abstand", a: 0 }, { tu: "stell", ort: { ort: TF, dz: 5.6 } }, { tu: "blick", auf: { ort: TF, dx: -4.5, dz: -1 }, n: -0.03 },
    ],
    ablauf: [
      { t: 1, tu: "schwenk", auf: { ort: TF, dx: 4.5, dz: -1 }, n: -0.03, dauer: 7 },
      { t: 8, wer: "gaeste", tu: "teile", teile: [...SACHEN].reverse(), stab: [...STAEBE].reverse() },
      { t: 9, wer: "gaeste", tu: "tanz", tanz: BUNT },
      { t: 14, tu: "vorn", an: true },
      { t: 15, tu: "tanz", tanz: "floss" },
    ],
    passagen: [
      { von: 0, bis: 2.3, text: "Bei mir ist jeder ein Blob.", bild: "Reihe verschiedener Blobs" },
      { von: 3, bis: 8, text: "Aber kein Blob sieht aus wie der andere. Frisur, Brille, Hut, Kette.", bild: "Kamera läuft die Reihe ab" },
      { von: 9, bis: 13.5, text: "Umziehen geht in der Umkleide neben der Fotobox.", bild: "Blobs wechseln die Sachen" },
      { von: 14.5, bis: 21.5, text: "Das hier bin ich. Mit Taste C siehst du dich von vorn.", bild: "Eigener Blob von vorn, tanzt" },
    ],
  },
];

module.exports = { DREHBUECHER, TABU };
