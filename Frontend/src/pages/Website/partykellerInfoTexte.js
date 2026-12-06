// partykellerInfoTexte.js — Texte und strukturierte Daten der Seite /partykeller/info (Runde 61, „SEO komplett“).
// Die Seite ist das, was Suchmaschinen und Leute ohne Vorwissen über den Partykeller lesen können: Das Spiel selbst
// (/partykeller) ist ein 3D-Bild ohne lesbaren Text. Hier steht nur, was es im Spiel wirklich gibt — keine Geheimnisse
// (Dinge, die man im Club selbst finden soll, kommen hier nie vor), keine Zahlen, die niemand gezählt hat.
//
// MAX_LEUTE und TAENZE_ZAHL vergleicht der Test (__tests__/partykellerInfo.test.js) mit Backend/partykeller/keller.js —
// ändert sich dort die Saalgröße oder das Tänze-Rad, schlägt er an, statt dass die Seite still etwas Falsches behauptet.

export const INFO_PFAD = "/partykeller/info";
export const SPIEL_PFAD = "/partykeller";
export const MAX_LEUTE = 16;
export const TAENZE_ZAHL = 56;
const DOMAIN = "https://vnmvalentin.de";
export const INFO_BILD = "/media/previews/partykeller.webp";

export const SEO_TEXTE = {
  title: "Partykeller: Online-Club im Browser mit DJ-Pult und Tanzfläche",
  description: `Kostenloser Club im Browser für bis zu ${MAX_LEUTE} Leute: Saal öffnen, Link verschicken, als Blob tanzen. Am DJ-Pult laufen YouTube-Lieder für alle, dazu Bar, Bierpong, Karaoke und Pool. Ohne Download, ohne Anmeldung.`,
  keywords: "Partykeller, Online Party, virtueller Club, Watch Party, YouTube zusammen hören, Browser Multiplayer, DJ Pult online, Party Spiel Browser, Karaoke online, Bierpong online",
};

export const KOPF = {
  kicker: "Browserspiel für Gruppen",
  h1: "Partykeller: ein Club im Browser, in dem ihr zusammen feiert",
  lead: `Du öffnest einen Saal, schickst den Link herum, und bis zu ${MAX_LEUTE} Leute stehen als Blobs auf der Tanzfläche. Einer legt am DJ-Pult YouTube-Lieder für alle auf, der Rest tanzt, trinkt an der Bar oder spielt Bierpong.`,
  start: "Partykeller öffnen",
  fakten: "Kostenlos · läuft im Browser · kein Download · kein Konto nötig",
  bildText: "Blick in den Saal: Tanzfläche, LED-Wand und DJ-Pult",
};

/** Bereiche des Clubs — je ein Absatz mit dem, was man dort tut. */
export const BEREICHE = [
  {
    id: "musik",
    titel: "Musik und DJ-Pult",
    text: "Wer sich ans Pult stellt, ist DJ: YouTube-Link oder ganze Playlist einfügen, und das Lied läuft bei allen an derselben Stelle. Lieblingslieder merkst du dir als Favoriten in Ordnern. Gäste schicken Musikwünsche; der DJ legt fest, wie viele jeder schicken darf und wo sie in der Playlist landen. Wollen mehrere auflegen, stellen sie sich in die DJ-Schlange, und das Publikum vergibt ein bis fünf Sterne.",
  },
  {
    id: "licht",
    titel: "Licht, Nebel und Effekte",
    text: "Am Tablet des DJs stellst du Farbstimmung, Nebel, Blitzlicht und Bass ein und zündest Effekte: Konfetti, Flammenwerfer, CO₂, Funken, Seifenblasen, Ballons, Schaumkanonen, Laserkäfig. Den Drop legst du je Lied auf die Sekunde fest, und eine Lichtshow kannst du zu einem Lied aufnehmen, die beim nächsten Mal von selbst mitläuft. Blitzlicht ist am Anfang aus und lässt sich für dich allein dämpfen.",
  },
  {
    id: "tanzen",
    titel: "Tanzfläche",
    text: `Im Tänze-Rad stehen ${TAENZE_ZAHL} Tänze, von Shuffle und Hakken bis Moonwalk und Floss, im halben bis doppelten Tempo. Ihr bildet einen Tanzkreis, in dem reihum einer in die Mitte kommt, hängt euch zur Polonaise aneinander oder tanzt an den Stangen und in den Gogo-Käfigen neben der Bühne. Dazu Leuchtstäbe für beide Hände.`,
  },
  {
    id: "momente",
    titel: "Die großen Momente",
    text: "Bei „Dach auf“ fährt das Dach auseinander, die Tanzfläche hebt ab und schwebt über der Stadt, mit Feuerwerk, Drohnen-Bildern und Lasern. Die Abfahrt geht in die andere Richtung: in eine Halle tief unter dem Keller, in der ein Reaktorkern beim Drop kollabiert. Dazu gibt es die Achterbahn, bei der die ganze Tanzfläche als Zug durch Stadt, Unterwassertunnel und Weltraum fährt, den Kippboden, einen Tornado und eine Flut mit Schwimmtieren. „Dach auf“ löst jeder DJ aus, die übrigen der DJ mit VIP-Pass.",
  },
  {
    id: "bar",
    titel: "Bar und Unsinn",
    text: "An der Bar gibt es Bier, Cocktails, Kurze und den Trichter. Den Rausch sieht man: rote Wangen, Schluckauf, Bläschen über dem Kopf. Wer zu viel hatte, schläft auf dem Sofa ein, und die anderen malen ihm etwas ins Gesicht. Chips machen den Blob dick. In den Sitzecken wird Flaschendrehen gespielt, in der Fotobox entsteht ein Streifen mit vier Bildern zum Herunterladen, und im WC gibt es eine Wand zum Bekritzeln.",
  },
  {
    id: "spiele",
    titel: "Spiele im Haus",
    text: "Bierpong mit Zügen und Streuung, die mit dem Rausch wächst. Airhockey, Armdrücken am Stehtisch, Billard zu zweit, Eishockey auf der Eisfläche der Eisbar und eine Hüpfburg im Hof. Im Untergeschoss liegen vier Karaoke-Kabinen mit eigenem Lied je Kabine. Der VIP-Bereich hat zusätzlich eine Spielhalle mit Flipper, Kicker, Darts, Greifautomat, Hau den Lukas und mechanischem Bullen und ein Casino mit Jetons, die nur für den Abend gelten.",
  },
  {
    id: "draussen",
    titel: "Rund um den Club",
    text: "Man kommt auf dem Gehweg an, vorbei am Türsteher und an der Dönerbude. Hinter dem Haus liegen der Raucherhof und ein Pool mit Schwimmtieren, in den vom Dach eine lange Rutsche führt. Auf der Dachterrasse stehen Feuerschale mit Marshmallows, Teleskop und eine Rampe für Raketen. Die Festwiese hinter dem Club hat ein Riesenrad für zwei, eine Schießbude mit Bestenliste und einen Bierstand.",
  },
  {
    id: "leute",
    titel: "Miteinander",
    text: "Es gibt Sprachchat, auf Wunsch mit Push-to-talk, und Sprechblasen für alle ohne Mikrofon. Mit Leuten in der Nähe geht Umarmen, High five, Küsschen und Anstoßen. In der Umkleide ziehst du deinen Blob um: Frisuren, Brillen, Kleidung und Kostüme nur für den Partykeller. Für Streams gibt es einen Streamer-Modus, der freizügige Spaßteile im eigenen Bild ausblendet und Saal-Code und Einladungslink verdeckt.",
  },
];

/** So fängt man an — drei Schritte (auch als HowTo-Liste lesbar). */
export const SCHRITTE = [
  { name: "Saal öffnen", text: "Auf „Partykeller öffnen“ klicken. Du wählst, ob dein Saal öffentlich in der Liste steht oder nur per Link erreichbar ist." },
  { name: "Link verschicken", text: "Im Menü (Taste M) steht unter „Leute“ der Einladungslink. Wer ihn öffnet, steht ein paar Sekunden später vor dem Club." },
  { name: "Ans Pult", text: "Mit E am DJ-Pult anmelden, einen YouTube-Link einfügen, und die Musik läuft bei allen. Laufen mit WASD, umsehen mit der Maus, Tänze mit G." },
];

export const FRAGEN = [
  { q: "Kostet der Partykeller etwas?", a: "Nein. Saal, Musik, Bar, Tänze, die Spiele im Saal und alles draußen sind kostenlos. Extra kosten nur der VIP-Pass (Lounge, Spielhalle, Casino, einige Events als DJ) und einzelne Party-Sachen im Laden." },
  { q: "Brauche ich ein Konto?", a: "Nein, du kannst ohne Anmeldung einen Saal öffnen oder beitreten. Mit Konto merkt sich die Seite deine Favoriten und dein Aussehen auch auf anderen Geräten." },
  { q: "Wie viele Leute passen in einen Saal?", a: `${MAX_LEUTE}. Ist ein Saal voll, öffnest du einen eigenen; mit dem Taxi vor dem Club wechselst du zwischen offenen Sälen.` },
  { q: "Woher kommt die Musik?", a: "Von YouTube. Der Server merkt sich nur, welches Video seit wann läuft; jeder Browser spielt es selbst ab, sobald du der Musik zugestimmt hast. Lieder mit Altersbeschränkung lassen sich nicht einbetten und werden übersprungen." },
  { q: "Läuft das auf dem Handy?", a: "Gebaut ist der Partykeller für Rechner mit Maus und Tastatur. Am Handy gibt es Touch-Knöpfe, dort habe ich aber deutlich weniger getestet." },
  { q: "Mein Rechner ist schwach, geht das trotzdem?", a: "Der Partykeller braucht 3D mit Hardwarebeschleunigung im Browser. Ohne sie zeigt die Seite einen Hinweis statt des Saals." },
  { q: "Kann ich das im Stream zeigen?", a: "Ja. Im Menü unten links steht der Streamer-Modus: Er blendet die freizügigen Spaßteile in deinem Bild bei allen aus und verdeckt Saal-Code und Einladungslink, auch in der Adresszeile. Die Musik kommt von YouTube, für die Rechte daran in deinem Stream bist du selbst verantwortlich." },
];

export const WEITERE = { titel: "Mehr zum Spielen mit Freunden", link: "Alle Spiele", ziel: "/fun" };

/** Strukturierte Daten: das Spiel selbst (kostenlos, im Browser), die Fragen, der Weg zur Seite. */
export function baueJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": ["VideoGame", "WebApplication"],
      name: "Partykeller",
      url: DOMAIN + SPIEL_PFAD,
      image: DOMAIN + INFO_BILD,
      description: SEO_TEXTE.description,
      inLanguage: "de",
      applicationCategory: "GameApplication",
      operatingSystem: "Web-Browser",
      gamePlatform: "Web-Browser",
      genre: ["Party", "Social"],
      playMode: "MultiPlayer",
      numberOfPlayers: { "@type": "QuantitativeValue", minValue: 1, maxValue: MAX_LEUTE },
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR", availability: "https://schema.org/InStock" },
      publisher: { "@type": "Organization", name: "vnmvalentin", url: DOMAIN },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FRAGEN.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "vnmvalentin", item: DOMAIN },
        { "@type": "ListItem", position: 2, name: "Spiele", item: `${DOMAIN}/fun` },
        { "@type": "ListItem", position: 3, name: "Partykeller", item: DOMAIN + INFO_PFAD },
      ],
    },
  ];
}

/** Dieselben Spiel-Daten für die Spielseite /partykeller selbst (ohne Fragen: die stehen dort nicht auf der Seite). */
export const spielJsonLd = () => baueJsonLd()[0];
