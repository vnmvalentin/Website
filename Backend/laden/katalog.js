// laden/katalog.js — was es im Laden gibt (Ausbauplan unterstuetzer + kosmetik-laden).
//
// UNTERSTÜTZEN: Einmalbeitrag in einer der festen Höhen → Abzeichen „Unterstützer“ (konto/erfolge.js, Bereich
// „website“), auf Wunsch ein Platz auf der Dankesliste. Kein Spielvorteil.
//
// KOSMETIK (ANDOCKSTELLE für die Spiele-Spuren): nur Aussehen, nie Spielvorteile. Ein Spiel trägt hier seine Artikel
// ein und fragt beim Laden, ob ein Konto sie besitzt (Server: ladenDienst.besitzt(kontoId, id); Browser:
// GET /api/laden/besitz/:spiel). Eintrag:
//   { id: "ss-kartenruecken-mond", spiel: "sacrifice-and-sigils", name: { de, en }, text: { de, en },
//     preisCent: 199, bild: "/media/laden/ss-kartenruecken-mond.webp" }
//   - IDs nie umbenennen oder neu vergeben (Käufe hängen daran); Spiel-IDs aus analytics/spiele.js
//   - Preis zwischen 0,50 € und 20 €
//   - Clash-Royale-Inhalte bleiben gratis (Fan-Content-Regeln von Supercell) — Spiele mit „cr-“ sind gesperrt
//
// KRONKORKEN (seit 29.11.2026, konto/kronkorken.js): Ein Artikel kann statt `preisCent` (oder zusätzlich) `preisKk`
// tragen — dann bekommt man ihn im Laden für Kronkorken (POST /api/laden/kronkorken/kauf). Mindestens einer der beiden
// Preise muss da sein. Die Sachen für den Partykeller stehen in katalogPartykeller.js.
'use strict';

const { SPIELE } = require('../analytics/spiele');
const { preisGueltig: kkPreisGueltig } = require('../konto/kronkorken');
const { PARTYKELLER_ARTIKEL, PARTYKELLER_GRUPPEN, PARTYKELLER_INFO, PK_SETS } = require('./katalogPartykeller');

const UNTERSTUETZER_BETRAEGE = [300, 500, 1000, 2500]; // Cent — die Knöpfe zum schnellen Wählen
// Eigener Betrag (Nutzerwahl 18.11.2026): 2 bis 500 €, nur ganze Euro. Unter 2 € ginge zu viel an die Gebühren des
// Zahlungsdienstleisters, die Obergrenze fängt Tippfehler ab.
const UNTERSTUETZER_MIN_CENT = 200;
const UNTERSTUETZER_MAX_CENT = 50000;

/** Darf mit diesem Betrag (Cent) unterstützt werden? Ganze Euro zwischen Mindest- und Höchstbetrag. */
function unterstuetzerBetragGueltig(cent) {
  return Number.isInteger(cent) && cent % 100 === 0 && cent >= UNTERSTUETZER_MIN_CENT && cent <= UNTERSTUETZER_MAX_CENT;
}

const ARTIKEL = [
  // Spur D, 18.11.2026 (Anschluss kosmetik-artikel). Je Design 1,99 € (Nutzerwahl). Die Spiele prüfen den Besitz über
  // Frontend/src/utils/ladenBesitz.js; welches Design zu welchem Artikel gehört, steht im Spiel:
  //   Flick Soccer  engine/skins.js (laden)      Worldflip + Spieleabend  Worldflip/skins.js (LADEN_HUETE)
  //   Blobby        Blobby/zier.js (laden)
  {
    id: 'fs-scheibe-pizza', spiel: 'flick-soccer', preisCent: 199, bild: '/media/laden/fs-scheibe-pizza.webp',
    name: { de: 'Pizza-Scheibe', en: 'Pizza disc' },
    text: { de: 'Flick Soccer: deine Scheiben als Pizza, mit Rand in deiner Teamfarbe. Sieht online auch dein Gegner.', en: 'Flick Soccer: your discs as pizzas, rimmed in your team colour. Your opponent sees it online too.' },
  },
  {
    id: 'fs-scheibe-sushi', spiel: 'flick-soccer', preisCent: 199, bild: '/media/laden/fs-scheibe-sushi.webp',
    name: { de: 'Sushi-Scheibe', en: 'Sushi disc' },
    text: { de: 'Flick Soccer: deine Scheiben als Maki, die Füllung in deiner Teamfarbe. Sieht online auch dein Gegner.', en: 'Flick Soccer: your discs as maki rolls, filled in your team colour. Your opponent sees it online too.' },
  },
  // Flick Soccer, Sortiment vom 18.11.2026: acht weitere Motiv-Scheiben (discArt.js MOTIFS, engine/skins.js)
  {
    id: 'fs-scheibe-kiwi', spiel: 'flick-soccer', preisCent: 199, bild: '/media/laden/fs-scheibe-kiwi.webp',
    name: { de: 'Kiwi-Scheibe', en: 'Kiwi disc' },
    text: { de: 'Flick Soccer: deine Scheiben als Kiwischeibe mit Kernen, die Schale in deiner Teamfarbe. Sieht online auch dein Gegner.', en: 'Flick Soccer: your discs as kiwi slices with seeds, the skin in your team colour. Your opponent sees it online too.' },
  },
  {
    id: 'fs-scheibe-orange', spiel: 'flick-soccer', preisCent: 199, bild: '/media/laden/fs-scheibe-orange.webp',
    name: { de: 'Orange-Scheibe', en: 'Orange disc' },
    text: { de: 'Flick Soccer: deine Scheiben als Orangenscheibe mit acht Spalten, die Schale in deiner Teamfarbe. Sieht online auch dein Gegner.', en: 'Flick Soccer: your discs as orange slices with eight segments, the peel in your team colour. Your opponent sees it online too.' },
  },
  {
    id: 'fs-scheibe-spiegelei', spiel: 'flick-soccer', preisCent: 199, bild: '/media/laden/fs-scheibe-spiegelei.webp',
    name: { de: 'Spiegelei-Scheibe', en: 'Fried egg disc' },
    text: { de: 'Flick Soccer: deine Scheiben als Spiegelei auf einem Teller in deiner Teamfarbe. Sieht online auch dein Gegner.', en: 'Flick Soccer: your discs as a fried egg on a plate in your team colour. Your opponent sees it online too.' },
  },
  {
    id: 'fs-scheibe-reifen', spiel: 'flick-soccer', preisCent: 199, bild: '/media/laden/fs-scheibe-reifen.webp',
    name: { de: 'Reifen-Scheibe', en: 'Tyre disc' },
    text: { de: 'Flick Soccer: deine Scheiben als Autoreifen mit Profil, die Felge in deiner Teamfarbe. Sieht online auch dein Gegner.', en: 'Flick Soccer: your discs as car tyres with tread, the rim in your team colour. Your opponent sees it online too.' },
  },
  {
    id: 'fs-scheibe-uhr', spiel: 'flick-soccer', preisCent: 199, bild: '/media/laden/fs-scheibe-uhr.webp',
    name: { de: 'Uhr-Scheibe', en: 'Clock disc' },
    text: { de: 'Flick Soccer: deine Scheiben als Uhr mit Zifferblatt und Zeigern, das Gehäuse in deiner Teamfarbe. Sieht online auch dein Gegner.', en: 'Flick Soccer: your discs as clocks with a dial and hands, the case in your team colour. Your opponent sees it online too.' },
  },
  {
    id: 'fs-scheibe-katze', spiel: 'flick-soccer', preisCent: 199, bild: '/media/laden/fs-scheibe-katze.webp',
    name: { de: 'Katze-Scheibe', en: 'Cat disc' },
    text: { de: 'Flick Soccer: deine Scheiben als Katzengesicht in deiner Teamfarbe, die Augen schauen dem Ball nach. Sieht online auch dein Gegner.', en: 'Flick Soccer: your discs as cat faces in your team colour, with eyes that follow the ball. Your opponent sees it online too.' },
  },
  {
    id: 'fs-scheibe-panzer', spiel: 'flick-soccer', preisCent: 199, bild: '/media/laden/fs-scheibe-panzer.webp',
    name: { de: 'Schildkröte-Scheibe', en: 'Turtle disc' },
    text: { de: 'Flick Soccer: deine Scheiben als Schildkrötenpanzer von oben, der Rand in deiner Teamfarbe. Sieht online auch dein Gegner.', en: 'Flick Soccer: your discs as turtle shells seen from above, the rim in your team colour. Your opponent sees it online too.' },
  },
  {
    id: 'fs-scheibe-kaefer', spiel: 'flick-soccer', preisCent: 199, bild: '/media/laden/fs-scheibe-kaefer.webp',
    name: { de: 'Marienkäfer-Scheibe', en: 'Ladybird disc' },
    text: { de: 'Flick Soccer: deine Scheiben als Marienkäfer, die Flügel in deiner Teamfarbe mit schwarzen Punkten. Sieht online auch dein Gegner.', en: 'Flick Soccer: your discs as ladybirds, the wings in your team colour with black dots. Your opponent sees it online too.' },
  },
  {
    id: 'wf-hut-krone', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-hut-krone.webp',
    name: { de: 'Königskrone', en: 'Royal crown' },
    text: { de: 'Hut für deinen Blob in Worldflip und am Spieleabend: Samt, Hermelin, Edelsteine. Die anderen am Tisch sehen ihn.', en: 'Hat for your blob in Worldflip and at game night: velvet, ermine, gems. Everyone at the table sees it.' },
  },
  {
    id: 'wf-hut-krake', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-hut-krake.webp',
    name: { de: 'Krake', en: 'Octopus' },
    text: { de: 'Hut für deinen Blob in Worldflip und am Spieleabend: eine kleine Krake, die mit den Armen wackelt.', en: 'Hat for your blob in Worldflip and at game night: a little octopus that wiggles its arms.' },
  },
  {
    id: 'bv-zier-sonnenbrille', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-zier-sonnenbrille.webp',
    name: { de: 'Sonnenbrille', en: 'Sunglasses' },
    text: { de: 'Blobby Volley: Sportbrille für deinen Blob, im 2D-Feld und in 3D. Alle im Raum sehen sie.', en: 'Blobby Volley: sports shades for your blob, on the 2D court and in 3D. Everyone in the room sees them.' },
  },
  // Worldflip + Spieleabend, Muster vom 18.11.2026 (Worldflip/skins.js LADEN_MUSTER): der Körper des Blobs in einem
  // Stoff, immer in der gewählten Farbe. Dieselben Stoffe wie in Blobby Volley, aber eigene Artikel.
  {
    id: 'wf-muster-pudding', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-muster-pudding.webp',
    name: { de: 'Muster: Wackelpudding', en: 'Pattern: Jelly' },
    text: { de: 'Worldflip und Spieleabend: dein Blob aus Wackelpudding in seiner Farbe, durchscheinend und voller Luftblasen. Die anderen am Tisch sehen ihn.', en: 'Worldflip and game night: your blob made of jelly in its colour, see-through and full of bubbles. Everyone at the table sees it.' },
  },
  {
    id: 'wf-muster-tiger', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-muster-tiger.webp',
    name: { de: 'Muster: Tiger', en: 'Pattern: Tiger' },
    text: { de: 'Worldflip und Spieleabend: dein Blob mit dunklen Tigerstreifen auf seiner Farbe. Die anderen am Tisch sehen ihn.', en: 'Worldflip and game night: your blob with dark tiger stripes on its colour. Everyone at the table sees it.' },
  },
  {
    id: 'wf-muster-donut', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-muster-donut.webp',
    name: { de: 'Muster: Donut', en: 'Pattern: Donut' },
    text: { de: 'Worldflip und Spieleabend: dein Blob als Donut: unten Teig, oben läuft die Glasur in seiner Farbe herunter, mit bunten Streuseln. Die anderen am Tisch sehen ihn.', en: 'Worldflip and game night: your blob as a donut: dough below, icing in its colour dripping from the top, with sprinkles. Everyone at the table sees it.' },
  },
  {
    id: 'wf-muster-ringel', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-muster-ringel.webp',
    name: { de: 'Muster: Ringel', en: 'Pattern: Stripes' },
    text: { de: 'Worldflip und Spieleabend: dein Blob mit breiten Ringeln in seiner Farbe und Creme. Die anderen am Tisch sehen ihn.', en: 'Worldflip and game night: your blob with broad hoops in its colour and cream. Everyone at the table sees it.' },
  },
  {
    id: 'wf-muster-strick', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-muster-strick.webp',
    name: { de: 'Muster: Strick', en: 'Pattern: Knit' },
    text: { de: 'Worldflip und Spieleabend: dein Blob gestrickt in seiner Farbe, Masche für Masche. Die anderen am Tisch sehen ihn.', en: 'Worldflip and game night: your blob knitted in its colour, stitch by stitch. Everyone at the table sees it.' },
  },
  {
    id: 'wf-muster-flecken', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-muster-flecken.webp',
    name: { de: 'Muster: Kuhflecken', en: 'Pattern: Cow spots' },
    text: { de: 'Worldflip und Spieleabend: dein Blob cremeweiß mit Flecken in seiner Farbe. Die anderen am Tisch sehen ihn.', en: 'Worldflip and game night: your blob cream-white with spots in its colour. Everyone at the table sees it.' },
  },
  // Blob-Farben, 20.11.2026 (Worldflip/skins.js LADEN_FARBEN): besondere Farben für den ganzen Blob samt Armen und Beinen
  {
    id: 'wf-farbe-regenbogen', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-farbe-regenbogen.webp',
    name: { de: 'Farbe: Regenbogen', en: 'Colour: Rainbow' },
    text: { de: 'Dein Blob wandert langsam durch alle Farben, Kopf, Körper, Arme und Beine leicht versetzt. In Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Your blob slowly drifts through every colour, with head, body, arms and legs slightly out of step. In Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-farbe-gold', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-farbe-gold.webp',
    name: { de: 'Farbe: Gold', en: 'Colour: Gold' },
    text: { de: 'Dein Blob aus glänzendem Gold. In Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Your blob in shiny gold. In Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-farbe-schwarz', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-farbe-schwarz.webp',
    name: { de: 'Farbe: Nachtschwarz', en: 'Colour: Night black' },
    text: { de: 'Dein Blob in tiefem Schwarz mit hellgrauem Kopf. In Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Your blob in deep black with a light grey head. In Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-farbe-chrom', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-farbe-chrom.webp',
    name: { de: 'Farbe: Chrom', en: 'Colour: Chrome' },
    text: { de: 'Dein Blob aus blankem Chrom. In Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Your blob in polished chrome. In Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  // Blobs (Worldflip, Spieleabend, Blobby 3D), 18.11.2026: Outfits, Accessoires und weitere Hüte
  // (Worldflip/skins.js LADEN_OUTFITS, LADEN_ACCESSOIRES, LADEN_HUETE; gebaut in Worldflip/scene/tracht.js)
  {
    id: 'wf-outfit-ritter', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-outfit-ritter.webp',
    name: { de: 'Outfit: Ritter', en: 'Outfit: Knight' },
    text: { de: 'Brustpanzer, Schulterplatten und ein rotes Wappenkreuz. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Breastplate, shoulder plates and a red cross on the chest. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-outfit-raumanzug', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-outfit-raumanzug.webp',
    name: { de: 'Outfit: Raumanzug', en: 'Outfit: Space suit' },
    text: { de: 'Glashelm, Schalttafel mit Lämpchen und ein Tornister mit Sauerstofftanks. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Glass helmet, a control panel with lights and a backpack with oxygen tanks. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-outfit-superheld', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-outfit-superheld.webp',
    name: { de: 'Outfit: Superheld', en: 'Outfit: Superhero' },
    text: { de: 'Ein roter Umhang, der im Wind weht, dazu Gürtel und Emblem. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'A red cape that flutters in the wind, with belt and emblem. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-outfit-dino', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-outfit-dino.webp',
    name: { de: 'Outfit: Dino', en: 'Outfit: Dino' },
    text: { de: 'Zacken über Kopf und Rücken, heller Bauch und ein Schwanz, der wedelt. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Spikes over head and back, a pale belly and a tail that wags. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-outfit-tutu', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-outfit-tutu.webp',
    name: { de: 'Outfit: Tutu', en: 'Outfit: Tutu' },
    text: { de: 'Drei Lagen rosa Tüll mit Schleife. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Three layers of pink tulle with a bow. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-outfit-roboter', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-outfit-roboter.webp',
    name: { de: 'Outfit: Roboter', en: 'Outfit: Robot' },
    text: { de: 'Brustkasten mit blinkenden Lämpchen und ein Aufziehschlüssel am Rücken, der sich dreht. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'A chest box with blinking lights and a wind-up key on the back that turns. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-outfit-ninja', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-outfit-ninja.webp',
    name: { de: 'Outfit: Ninja', en: 'Outfit: Ninja' },
    text: { de: 'Stirnband mit wehenden Enden, Schärpe und zwei Schwerter über Kreuz am Rücken. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Headband with flapping ends, a sash and two crossed swords on the back. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-outfit-ente', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-outfit-ente.webp',
    name: { de: 'Outfit: Enten-Schwimmring', en: 'Outfit: Duck float' },
    text: { de: 'Ein gelber Schwimmring mit Entenkopf, der mitschaukelt. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'A yellow swim ring with a duck head that rocks along. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-outfit-robe', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-outfit-robe.webp',
    name: { de: 'Outfit: Zauberer-Robe', en: 'Outfit: Wizard robe' },
    text: { de: 'Weite lila Robe mit goldenem Saum, Sternen und hohem Kragen. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'A wide purple robe with a golden hem, stars and a high collar. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-outfit-hotdog', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-outfit-hotdog.webp',
    name: { de: 'Outfit: Hotdog', en: 'Outfit: Hot dog' },
    text: { de: 'Zwei Brötchenhälften, Senf im Zickzack — dein Blob ist die Wurst. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Two bun halves, a zigzag of mustard — your blob is the sausage. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-outfit-geschenk', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-outfit-geschenk.webp',
    name: { de: 'Outfit: Geschenk', en: 'Outfit: Gift box' },
    text: { de: 'Dein Blob schaut aus einem verpackten Karton mit Schleife. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Your blob peeks out of a wrapped box with a bow. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-acc-engel', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-acc-engel.webp',
    name: { de: 'Engelsflügel', en: 'Angel wings' },
    text: { de: 'Weiße Flügel, die langsam schlagen. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'White wings that beat slowly. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-acc-fledermaus', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-acc-fledermaus.webp',
    name: { de: 'Fledermausflügel', en: 'Bat wings' },
    text: { de: 'Dunkle, gezackte Flügel, die flattern. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Dark, jagged wings that flap. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-acc-schmetterling', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-acc-schmetterling.webp',
    name: { de: 'Schmetterlingsflügel', en: 'Butterfly wings' },
    text: { de: 'Orange Flügel mit Augenflecken, die schnell flattern. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Orange wings with eye spots that flutter fast. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-acc-jetpack', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-acc-jetpack.webp',
    name: { de: 'Jetpack', en: 'Jetpack' },
    text: { de: 'Zwei Düsen am Rücken, aus denen Flammen flackern. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Two thrusters on the back with flickering flames. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-acc-geist', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-acc-geist.webp',
    name: { de: 'Mini-Geist', en: 'Mini ghost' },
    text: { de: 'Ein kleiner Geist, der um deinen Blob kreist. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'A little ghost that circles your blob. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-acc-planet', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-acc-planet.webp',
    name: { de: 'Planetenring', en: 'Planet ring' },
    text: { de: 'Ein Ring wie beim Saturn, mit zwei Monden auf ihrer Bahn. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'A ring like Saturn\'s, with two moons in orbit. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-acc-zauberstab', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-acc-zauberstab.webp',
    name: { de: 'Zauberstab', en: 'Magic wand' },
    text: { de: 'In der Hand: ein Stab mit Stern, um den Funken tanzen. Geht jede Handbewegung mit. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'In hand: a wand with a star and dancing sparks. Follows every move of the hand. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-acc-gitarre', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-acc-gitarre.webp',
    name: { de: 'Gitarre', en: 'Guitar' },
    text: { de: 'Eine Gitarre, quer über den Rücken gehängt. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'A guitar slung across the back. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-acc-panzer', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-acc-panzer.webp',
    name: { de: 'Schildkrötenpanzer', en: 'Turtle shell' },
    text: { de: 'Ein grüner Panzer auf dem Rücken. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'A green shell on the back. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-acc-wolke', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-acc-wolke.webp',
    name: { de: 'Regenwolke', en: 'Rain cloud' },
    text: { de: 'Eine eigene kleine Wolke über dem Kopf, aus der es regnet. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Your own little cloud overhead, and it is raining. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-acc-bienen', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-acc-bienen.webp',
    name: { de: 'Bienenschwarm', en: 'Swarm of bees' },
    text: { de: 'Fünf Bienen, die um den Kopf schwirren. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Five bees buzzing around the head. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-acc-surfbrett', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-acc-surfbrett.webp',
    name: { de: 'Surfbrett', en: 'Surfboard' },
    text: { de: 'Ein Surfbrett auf dem Rücken. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'A surfboard on the back. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-hut-ufo', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-hut-ufo.webp',
    name: { de: 'UFO', en: 'UFO' },
    text: { de: 'Hut: ein UFO schwebt über dem Kopf, dreht sich, blinkt und hat den Strahl schon an. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Hat: a UFO hovers overhead, spins, blinks and already has its beam on. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-hut-hai', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-hut-hai.webp',
    name: { de: 'Hai', en: 'Shark' },
    text: { de: 'Hut: ein Hai hat sich den Kopf von oben geschnappt und wedelt mit der Schwanzflosse. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Hat: a shark has grabbed the head from above and wags its tail fin. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-hut-kaktus', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-hut-kaktus.webp',
    name: { de: 'Kaktus', en: 'Cactus' },
    text: { de: 'Hut: ein Kaktus im Topf, obendrauf eine Blüte. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Hat: a potted cactus with a flower on top. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-hut-vulkan', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-hut-vulkan.webp',
    name: { de: 'Vulkan', en: 'Volcano' },
    text: { de: 'Hut: ein Vulkan, aus dem Lavabrocken springen und Rauch aufsteigt. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Hat: a volcano that throws lava chunks and puffs smoke. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-hut-fischglas', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-hut-fischglas.webp',
    name: { de: 'Goldfischglas', en: 'Fish bowl' },
    text: { de: 'Hut: ein Glas mit Goldfisch, der seine Runden schwimmt. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Hat: a bowl with a goldfish swimming its rounds. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-hut-burger', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-hut-burger.webp',
    name: { de: 'Burger', en: 'Burger' },
    text: { de: 'Hut: Brötchen, Salat, Käse, Tomate — mit Olive am Spieß. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Hat: bun, lettuce, cheese, tomato — with an olive on a pick. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-hut-torte', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-hut-torte.webp',
    name: { de: 'Geburtstagstorte', en: 'Birthday cake' },
    text: { de: 'Hut: zweistöckige Torte mit Kirsche und fünf flackernden Kerzen. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Hat: a two-tier cake with a cherry and five flickering candles. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-hut-disko', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-hut-disko.webp',
    name: { de: 'Diskokugel', en: 'Disco ball' },
    text: { de: 'Hut: eine Diskokugel, die sich dreht, mit bunten Lichtpunkten drumherum. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Hat: a spinning disco ball with coloured lights around it. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-hut-insel', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-hut-insel.webp',
    name: { de: 'Palmeninsel', en: 'Palm island' },
    text: { de: 'Hut: eine kleine Insel mit Palme, deren Wedel sich wiegen. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Hat: a little island with a palm tree swaying its fronds. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  {
    id: 'wf-hut-regenbogen', spiel: 'worldflip', preisCent: 199, bild: '/media/laden/wf-hut-regenbogen.webp',
    name: { de: 'Regenbogen', en: 'Rainbow' },
    text: { de: 'Hut: ein Regenbogen von Wolke zu Wolke. Für deinen Blob in Worldflip, am Spieleabend und in Blobby 3D. Alle im Raum sehen es.', en: 'Hat: a rainbow from cloud to cloud. For your blob in Worldflip, at game night and in Blobby 3D. Everyone in the room sees it.' },
  },
  // Virtual Farm: Hüte für die eigene Figur (garden/core/reskins.js: laden; Freischalten am Server beim Laden der Farm)
  {
    id: 'gf-hut-erdbeere', spiel: 'garden', preisCent: 199, bild: '/media/laden/gf-hut-erdbeere.webp',
    name: { de: 'Erdbeermütze', en: 'Strawberry beanie' },
    text: { de: 'Virtual Farm: Strickmütze als Erdbeere für deine Figur. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: a knitted strawberry beanie for your character. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-hut-imker', spiel: 'garden', preisCent: 199, bild: '/media/laden/gf-hut-imker.webp',
    name: { de: 'Imkerhut', en: 'Beekeeper hat' },
    text: { de: 'Virtual Farm: Imkerhut mit Schleier für deine Figur, eine Biene fliegt mit. Die Nachbarn sehen ihn. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: a beekeeper hat with veil for your character, with a bee buzzing along. Your neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'bv-zier-strohhut', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-zier-strohhut.webp',
    name: { de: 'Strohhut', en: 'Straw hat' },
    text: { de: 'Blobby Volley: Strohhut mit rotem Band für deinen Blob, im 2D-Feld und in 3D. Alle im Raum sehen ihn.', en: 'Blobby Volley: straw hat with a red band for your blob, on the 2D court and in 3D. Everyone in the room sees it.' },
  },
  // Virtual Farm, Fellmuster vom 18.11.2026 (garden/core/wardrobe.js FELLMUSTER + reskins.js „fell“): die eigene Katze
  // mit anderem Fell, gewählt in der Umkleide. Bilder aus der gelieferten Standard-Katze umgerechnet.
  {
    id: 'gf-fell-siam', spiel: 'garden', preisCent: 199, bild: '/media/laden/gf-fell-siam.webp',
    name: { de: 'Fell: Siam', en: 'Fur: Siamese' },
    text: { de: 'Virtual Farm: deine Katze cremefarben mit dunklen Ohren, Pfoten, Schwanz und Maske, dazu blaue Augen. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat cream with dark ears, paws, tail and mask, plus blue eyes. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-fell-schneetiger', spiel: 'garden', preisCent: 199, bild: '/media/laden/gf-fell-schneetiger.webp',
    name: { de: 'Fell: Schneetiger', en: 'Fur: Snow tiger' },
    text: { de: 'Virtual Farm: deine Katze weißes Fell mit anthrazitfarbenen Tigerstreifen. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat white fur with charcoal tiger stripes. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-fell-kuh', spiel: 'garden', preisCent: 199, bild: '/media/laden/gf-fell-kuh.webp',
    name: { de: 'Fell: Kuhflecken', en: 'Fur: Cow spots' },
    text: { de: 'Virtual Farm: deine Katze weiß mit großen schwarzen Flecken. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat white with big black patches. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-fell-galaxie', spiel: 'garden', preisCent: 199, bild: '/media/laden/gf-fell-galaxie.webp',
    name: { de: 'Fell: Galaxie', en: 'Fur: Galaxy' },
    text: { de: 'Virtual Farm: deine Katze violett-blaues Fell voller kleiner Sterne. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat violet-blue fur full of little stars. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-fell-panda', spiel: 'garden', preisCent: 199, bild: '/media/laden/gf-fell-panda.webp',
    name: { de: 'Fell: Panda', en: 'Fur: Panda' },
    text: { de: 'Virtual Farm: deine Katze weiß mit schwarzen Ohren, Augenflecken, Pfoten und Schwanz. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat white with black ears, eye patches, paws and tail. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-fell-fuchs', spiel: 'garden', preisCent: 199, bild: '/media/laden/gf-fell-fuchs.webp',
    name: { de: 'Fell: Fuchs', en: 'Fur: Fox' },
    text: { de: 'Virtual Farm: deine Katze sattes Rotorange mit weißer Schnauze, schwarzen Strümpfen und weißer Schwanzspitze. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat rich red-orange with a white muzzle, black socks and a white tail tip. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-fell-rauch', spiel: 'garden', preisCent: 199, bild: '/media/laden/gf-fell-rauch.webp',
    name: { de: 'Fell: Rauch', en: 'Fur: Smoke' },
    text: { de: 'Virtual Farm: deine Katze rauchgrau mit weißen Socken und bernsteinfarbenen Augen. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat smoke grey with white socks and amber eyes. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-fell-biene', spiel: 'garden', preisCent: 199, bild: '/media/laden/gf-fell-biene.webp',
    name: { de: 'Fell: Biene', en: 'Fur: Bee' },
    text: { de: 'Virtual Farm: deine Katze honiggelb mit schwarzen Streifen und geringeltem Schwanz. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat honey yellow with black stripes and a ringed tail. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  // Virtual Farm, Tier-Themen vom 18.11.2026 (garden/core/reskins.js „tierthema“): BUNDLES — ein Kauf gilt für alle
  // 16 Tierarten. Deshalb teurer als ein einzelnes Design (Nutzerwunsch: mehr als 2 €).
  // Virtual Farm, Deko-Pakete vom 18.11.2026 (garden/core/dekoPakete.js): je Thema ein Paket, das seine Stücke im
  // Deko-Shop der Farm freischaltet (gekauft werden sie dort für Gold)
  {
    id: 'gf-deko-spuk', spiel: 'garden', preisCent: 399, bild: '/media/laden/gf-deko-spuk.webp',
    name: { de: 'Deko-Paket: Spuk', en: 'Decoration pack: Spooky' },
    text: { de: 'Virtual Farm, 23 Deko-Stücke in einem Paket: Friedhof und Kürbisse: Spukbaum, Grabsteine, Sarg, Hexenbrunnen, Kürbisscheuche, Geisterfeuer, Wasserspeier und mehr. Das Paket schaltet die Stücke im Deko-Shop auf der Farm frei — dort kaufst du sie für Gold, so oft du willst. Dazu gehören ein Schuppen und ein Briefkasten im selben Stil, die du im Gold-Shop der Farm anlegst. Besucher sehen deinen Hof damit. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm, 23 decoration pieces in one pack: Graveyard and pumpkins: haunted tree, tombstones, coffin, witch\'s well, pumpkin scarecrow, ghost fire, gargoyle and more. The pack unlocks the pieces in the decoration shop on the farm — you buy them there for gold, as often as you like. It also comes with a matching shed and mailbox look that you equip in the gold shop on the farm. Visitors see your farm with them. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-deko-feen', spiel: 'garden', preisCent: 399, bild: '/media/laden/gf-deko-feen.webp',
    name: { de: 'Deko-Paket: Feenwald', en: 'Decoration pack: Fairy forest' },
    text: { de: 'Virtual Farm, 27 Deko-Stücke in einem Paket: Sternenbaum, Feenhaus, Feenportal, Quellbrunnen, Regenbogenkristalle, Rosenranken, Lampions und mehr. Das Paket schaltet die Stücke im Deko-Shop auf der Farm frei — dort kaufst du sie für Gold, so oft du willst. Dazu gehören ein Schuppen und ein Briefkasten im selben Stil, die du im Gold-Shop der Farm anlegst. Besucher sehen deinen Hof damit. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm, 27 decoration pieces in one pack: Star tree, fairy house, fairy portal, spring well, rainbow crystals, rose vines, lanterns and more. The pack unlocks the pieces in the decoration shop on the farm — you buy them there for gold, as often as you like. It also comes with a matching shed and mailbox look that you equip in the gold shop on the farm. Visitors see your farm with them. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-deko-lava', spiel: 'garden', preisCent: 399, bild: '/media/laden/gf-deko-lava.webp',
    name: { de: 'Deko-Paket: Höllenglut', en: 'Decoration pack: Hellfire' },
    text: { de: 'Virtual Farm, 25 Deko-Stücke in einem Paket: Glutbaum, Dämonenhütte, Höllenportal, Lavabrunnen, Knochenzäune, Feuerschalen, Dämonenstatue und mehr. Das Paket schaltet die Stücke im Deko-Shop auf der Farm frei — dort kaufst du sie für Gold, so oft du willst. Dazu gehören ein Schuppen und ein Briefkasten im selben Stil, die du im Gold-Shop der Farm anlegst. Besucher sehen deinen Hof damit. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm, 25 decoration pieces in one pack: Ember tree, demon hut, hell portal, lava well, bone fences, fire bowls, demon statue and more. The pack unlocks the pieces in the decoration shop on the farm — you buy them there for gold, as often as you like. It also comes with a matching shed and mailbox look that you equip in the gold shop on the farm. Visitors see your farm with them. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-deko-schrott', spiel: 'garden', preisCent: 399, bild: '/media/laden/gf-deko-schrott.webp',
    name: { de: 'Deko-Paket: Schrottplatz', en: 'Decoration pack: Scrapyard' },
    text: { de: 'Virtual Farm, 24 Deko-Stücke in einem Paket: Kabelbaum, Schrottportal, Roboterstatue, Giftfässer, Blechwand, Maschendraht, Felgenfeuer und mehr. Das Paket schaltet die Stücke im Deko-Shop auf der Farm frei — dort kaufst du sie für Gold, so oft du willst. Dazu gehören ein Schuppen und ein Briefkasten im selben Stil, die du im Gold-Shop der Farm anlegst. Besucher sehen deinen Hof damit. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm, 24 decoration pieces in one pack: Cable tree, scrap portal, robot statue, toxic barrels, sheet-metal wall, chain-link fence, rim fire and more. The pack unlocks the pieces in the decoration shop on the farm — you buy them there for gold, as often as you like. It also comes with a matching shed and mailbox look that you equip in the gold shop on the farm. Visitors see your farm with them. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-deko-tiefsee', spiel: 'garden', preisCent: 399, bild: '/media/laden/gf-deko-tiefsee.webp',
    name: { de: 'Deko-Paket: Tiefsee', en: 'Decoration pack: Deep sea' },
    text: { de: 'Virtual Farm, 23 Deko-Stücke in einem Paket: Korallenbaum, Schneckenhaus, Tiefenportal, Riffbrunnen, Poseidon-Statue, Quallenlaterne, Schatztruhe und mehr. Das Paket schaltet die Stücke im Deko-Shop auf der Farm frei — dort kaufst du sie für Gold, so oft du willst. Dazu gehören ein Schuppen und ein Briefkasten im selben Stil, die du im Gold-Shop der Farm anlegst. Besucher sehen deinen Hof damit. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm, 23 decoration pieces in one pack: Coral tree, snail-shell house, deep portal, reef well, Poseidon statue, jellyfish lantern, treasure chest and more. The pack unlocks the pieces in the decoration shop on the farm — you buy them there for gold, as often as you like. It also comes with a matching shed and mailbox look that you equip in the gold shop on the farm. Visitors see your farm with them. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-deko-galaxie', spiel: 'garden', preisCent: 399, bild: '/media/laden/gf-deko-galaxie.webp',
    name: { de: 'Deko-Paket: Galaxie', en: 'Decoration pack: Galaxy' },
    text: { de: 'Virtual Farm, 23 Deko-Stücke in einem Paket: Galaxienbaum, Mondhaus, Sternenportal, Meteorbrunnen, Astronaut, Planetenlampe, Sternentruhen und mehr. Das Paket schaltet die Stücke im Deko-Shop auf der Farm frei — dort kaufst du sie für Gold, so oft du willst. Dazu gehören ein Schuppen und ein Briefkasten im selben Stil, die du im Gold-Shop der Farm anlegst. Besucher sehen deinen Hof damit. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm, 23 decoration pieces in one pack: Galaxy tree, moon house, star portal, meteor well, astronaut, planet lamp, star chests and more. The pack unlocks the pieces in the decoration shop on the farm — you buy them there for gold, as often as you like. It also comes with a matching shed and mailbox look that you equip in the gold shop on the farm. Visitors see your farm with them. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-tiere-lava', spiel: 'garden', preisCent: 499, bild: '/media/laden/gf-tiere-lava.webp',
    name: { de: 'Tier-Thema: Lava', en: 'Animal theme: Lava' },
    text: { de: 'Virtual Farm, Paket für alle 16 Tierarten: deine Tiere aus erkaltetem Gestein mit glühenden Rissen und Flammen. Gilt für alle deine Tiere auf einmal, die Nachbarn sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm, a bundle for all 16 kinds of animals: your animals made of cooled rock with glowing cracks and flames. Applies to all your animals at once, and your neighbours see them. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-tiere-eis', spiel: 'garden', preisCent: 499, bild: '/media/laden/gf-tiere-eis.webp',
    name: { de: 'Tier-Thema: Eis', en: 'Animal theme: Ice' },
    text: { de: 'Virtual Farm, Paket für alle 16 Tierarten: deine Tiere aus hellblauem Eis mit Zapfen und Kristallen. Gilt für alle deine Tiere auf einmal, die Nachbarn sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm, a bundle for all 16 kinds of animals: your animals made of pale blue ice with icicles and crystals. Applies to all your animals at once, and your neighbours see them. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-tiere-schatten', spiel: 'garden', preisCent: 499, bild: '/media/laden/gf-tiere-schatten.webp',
    name: { de: 'Tier-Thema: Schatten', en: 'Animal theme: Shadow' },
    text: { de: 'Virtual Farm, Paket für alle 16 Tierarten: deine Tiere als dunkle Schattenwesen mit violettem Schimmer. Gilt für alle deine Tiere auf einmal, die Nachbarn sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm, a bundle for all 16 kinds of animals: your animals as dark shadow creatures with a violet shimmer. Applies to all your animals at once, and your neighbours see them. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-tiere-roboter', spiel: 'garden', preisCent: 499, bild: '/media/laden/gf-tiere-roboter.webp',
    name: { de: 'Tier-Thema: Roboter', en: 'Animal theme: Robot' },
    text: { de: 'Virtual Farm, Paket für alle 16 Tierarten: deine Tiere als Roboter aus Stahlplatten mit Kabeln und roten Augen. Gilt für alle deine Tiere auf einmal, die Nachbarn sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm, a bundle for all 16 kinds of animals: your animals as robots made of steel plates, with cables and red eyes. Applies to all your animals at once, and your neighbours see them. The farm needs a Twitch login.' },
  },
  // Virtual Farm, besondere Katzen-Kostüme vom 18.11.2026 (garden/core/wardrobe.js LADEN_KOSTUEME): gelieferte,
  // fertig gezeichnete Katzen, gewählt in der Umkleide. 2,99 € je Kostüm (Nutzerwahl 18.11.2026).
  {
    id: 'gf-kostuem-drachenritter', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-drachenritter.webp',
    name: { de: 'Kostüm: Drachenritter', en: 'Costume: Dragon knight' },
    text: { de: 'Virtual Farm: deine Katze in Drachenrüstung mit Flügeln und Flammenschwert. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat in dragon armour with wings and a flaming sword. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-waldlaeufer', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-waldlaeufer.webp',
    name: { de: 'Kostüm: Waldläufer', en: 'Costume: Ranger' },
    text: { de: 'Virtual Farm: deine Katze im Mooskapuzenmantel mit Geweih und Bogen. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat in a mossy hooded cloak with antlers and a bow. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-frostsoldat', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-frostsoldat.webp',
    name: { de: 'Kostüm: Frostsoldat', en: 'Costume: Frost trooper' },
    text: { de: 'Virtual Farm: deine Katze in eisblauer Rüstung mit Visier. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat in ice-blue armour with a visor. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-geisterpirat', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-geisterpirat.webp',
    name: { de: 'Kostüm: Geisterpirat', en: 'Costume: Ghost pirate' },
    text: { de: 'Virtual Farm: deine Katze als türkis schimmernder Geisterpirat mit Säbel. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat as a turquoise ghost pirate with a cutlass. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-kapitaen', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-kapitaen.webp',
    name: { de: 'Kostüm: Kapitän', en: 'Costume: Captain' },
    text: { de: 'Virtual Farm: deine Katze als Piratenkapitän mit Dreispitz, Augenklappe und Säbel. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat as a pirate captain with tricorn, eye patch and sabre. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-pharao', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-pharao.webp',
    name: { de: 'Kostüm: Pharao', en: 'Costume: Pharaoh' },
    text: { de: 'Virtual Farm: deine Katze als Pharao mit Kopftuch und goldenem Ankh. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat as a pharaoh with headdress and a golden ankh. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-samurai', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-samurai.webp',
    name: { de: 'Kostüm: Neon-Samurai', en: 'Costume: Neon samurai' },
    text: { de: 'Virtual Farm: deine Katze mit Strohhut, Dämonenmaske und Neonklinge. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat with a straw hat, demon mask and neon blade. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-tiefsee', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-tiefsee.webp',
    name: { de: 'Kostüm: Tiefseewächter', en: 'Costume: Deep-sea guardian' },
    text: { de: 'Virtual Farm: deine Katze aus der Tiefsee, mit Leuchtpunkten, Muschelrüstung und Dreizack. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat from the deep sea, with glowing spots, shell armour and a trident. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-cyborg', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-cyborg.webp',
    name: { de: 'Kostüm: Cyborg', en: 'Costume: Cyborg' },
    text: { de: 'Virtual Farm: deine Katze mit Visier, rotem Kameraauge und Panzerung. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat with a visor, a red camera eye and plating. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-schattenninja', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-schattenninja.webp',
    name: { de: 'Kostüm: Schattenninja', en: 'Costume: Shadow ninja' },
    text: { de: 'Virtual Farm: deine Katze ganz in Schwarz, mit roten Augen und wehendem Tuch. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat all in black, with red eyes and a trailing scarf. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-sternenmagier', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-sternenmagier.webp',
    name: { de: 'Kostüm: Sternenmagier', en: 'Costume: Star mage' },
    text: { de: 'Virtual Farm: deine Katze in Sternenrobe mit Spitzhut und Zauberstab. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat in a starry robe with a pointed hat and wand. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-hoellenritter', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-hoellenritter.webp',
    name: { de: 'Kostüm: Höllenritter', en: 'Costume: Infernal knight' },
    text: { de: 'Virtual Farm: deine Katze in glühender Rüstung mit Flammenschwert. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat in glowing armour with a flaming sword. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-wikinger', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-wikinger.webp',
    name: { de: 'Kostüm: Wikinger', en: 'Costume: Viking' },
    text: { de: 'Virtual Farm: deine Katze mit Hörnerhelm, Bart und Axt. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat with a horned helmet, beard and axe. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-tueftler', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-tueftler.webp',
    name: { de: 'Kostüm: Tüftler', en: 'Costume: Tinkerer' },
    text: { de: 'Virtual Farm: deine Katze als Tüftler mit Schutzbrille, Zahnrädern und Schraubenschlüssel. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat as a tinkerer with goggles, cogs and a spanner. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-nekromant', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-nekromant.webp',
    name: { de: 'Kostüm: Nekromant', en: 'Costume: Necromancer' },
    text: { de: 'Virtual Farm: deine Katze in dunkler Kapuze mit Knochenrüstung und grüner Laterne. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat in a dark hood with bone armour and a green lantern. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  {
    id: 'gf-kostuem-paladin', spiel: 'garden', preisCent: 299, bild: '/media/laden/gf-kostuem-paladin.webp',
    name: { de: 'Kostüm: Paladin', en: 'Costume: Paladin' },
    text: { de: 'Virtual Farm: deine Katze in weißgoldener Rüstung mit Flügeln und Schwert. Die Nachbarn auf der Insel sehen sie. Die Farm spielst du mit Twitch-Anmeldung.', en: 'Virtual Farm: your cat in white-gold armour with wings and a sword. Your island neighbours see it. The farm needs a Twitch login.' },
  },
  // Blobby, Sortiment vom 18.11.2026: Stoffe (der Blob selbst, immer in der Teamfarbe), Bälle und Plätze —
  // Frontend/src/pages/Blobby/designs.js. Den Stoff sehen alle im Raum. Ball und Platz gibt es nur einmal im Bild:
  // man sieht die eigene Wahl, wer keine getroffen hat, sieht die eines Mitspielers.
  {
    id: 'bv-stoff-pudding', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-stoff-pudding.webp',
    name: { de: 'Stoff: Wackelpudding', en: 'Skin: jelly' },
    text: { de: 'Blobby Volley: dein Blob aus Wackelpudding in deiner Teamfarbe, durchscheinend und voller Luftblasen. Im 2D-Feld und in 3D, alle im Raum sehen ihn.', en: 'Blobby Volley: your blob made of jelly in your team colour, see-through and full of bubbles. On the 2D court and in 3D, everyone in the room sees it.' },
  },
  {
    id: 'bv-stoff-tiger', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-stoff-tiger.webp',
    name: { de: 'Stoff: Tiger', en: 'Skin: tiger' },
    text: { de: 'Blobby Volley: dunkle Tigerstreifen auf deiner Teamfarbe. Im 2D-Feld und in 3D, alle im Raum sehen sie.', en: 'Blobby Volley: dark tiger stripes on your team colour. On the 2D court and in 3D, everyone in the room sees them.' },
  },
  {
    id: 'bv-stoff-donut', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-stoff-donut.webp',
    name: { de: 'Stoff: Donut', en: 'Skin: donut' },
    text: { de: 'Blobby Volley: dein Blob als Donut — Teig unten, oben läuft die Glasur in deiner Teamfarbe herunter, mit bunten Streuseln. Im 2D-Feld und in 3D, alle im Raum sehen ihn.', en: 'Blobby Volley: your blob as a donut — dough below, icing in your team colour dripping from the top, with sprinkles. On the 2D court and in 3D, everyone in the room sees it.' },
  },
  {
    id: 'bv-stoff-ringel', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-stoff-ringel.webp',
    name: { de: 'Stoff: Ringel', en: 'Skin: stripes' },
    text: { de: 'Blobby Volley: breite Ringel in deiner Teamfarbe und Creme, wie ein Badeanzug von früher. Im 2D-Feld und in 3D, alle im Raum sehen sie.', en: 'Blobby Volley: broad hoops in your team colour and cream, like an old-time bathing suit. On the 2D court and in 3D, everyone in the room sees them.' },
  },
  {
    id: 'bv-stoff-strick', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-stoff-strick.webp',
    name: { de: 'Stoff: Strick', en: 'Skin: knit' },
    text: { de: 'Blobby Volley: dein Blob gestrickt in deiner Teamfarbe, Masche für Masche, unten mit Bündchen. Im 2D-Feld und in 3D, alle im Raum sehen ihn.', en: 'Blobby Volley: your blob knitted in your team colour, stitch by stitch, with a ribbed hem. On the 2D court and in 3D, everyone in the room sees it.' },
  },
  {
    id: 'bv-stoff-flecken', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-stoff-flecken.webp',
    name: { de: 'Stoff: Kuhflecken', en: 'Skin: cow spots' },
    text: { de: 'Blobby Volley: cremeweißer Blob mit Flecken in deiner Teamfarbe. Im 2D-Feld und in 3D, alle im Raum sehen ihn.', en: 'Blobby Volley: a cream-white blob with spots in your team colour. On the 2D court and in 3D, everyone in the room sees it.' },
  },
  {
    id: 'bv-ball-wasserball', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-ball-wasserball.webp',
    name: { de: 'Ball: Wasserball', en: 'Ball: beach ball' },
    text: { de: 'Blobby Volley: gespielt wird mit einem bunten Wasserball. Du siehst ihn in jeder Partie; Mitspieler, die keinen eigenen Ball gewählt haben, sehen ihn auch.', en: 'Blobby Volley: play with a colourful beach ball. You see it in every match; players who have not picked a ball of their own see it too.' },
  },
  {
    id: 'bv-ball-melone', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-ball-melone.webp',
    name: { de: 'Ball: Melone', en: 'Ball: watermelon' },
    text: { de: 'Blobby Volley: eine Wassermelone als Ball. Du siehst sie in jeder Partie; Mitspieler, die keinen eigenen Ball gewählt haben, sehen sie auch.', en: 'Blobby Volley: a watermelon for a ball. You see it in every match; players who have not picked a ball of their own see it too.' },
  },
  {
    id: 'bv-ball-disco', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-ball-disco.webp',
    name: { de: 'Ball: Discokugel', en: 'Ball: disco ball' },
    text: { de: 'Blobby Volley: eine Discokugel aus Spiegelkacheln als Ball. Du siehst sie in jeder Partie; Mitspieler, die keinen eigenen Ball gewählt haben, sehen sie auch.', en: 'Blobby Volley: a mirror-tiled disco ball. You see it in every match; players who have not picked a ball of their own see it too.' },
  },
  {
    id: 'bv-ball-schnee', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-ball-schnee.webp',
    name: { de: 'Ball: Schneeball', en: 'Ball: snowball' },
    text: { de: 'Blobby Volley: ein großer Schneeball als Ball. Du siehst ihn in jeder Partie; Mitspieler, die keinen eigenen Ball gewählt haben, sehen ihn auch.', en: 'Blobby Volley: a big snowball for a ball. You see it in every match; players who have not picked a ball of their own see it too.' },
  },
  {
    id: 'bv-ball-kugelfisch', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-ball-kugelfisch.webp',
    name: { de: 'Ball: Kugelfisch', en: 'Ball: pufferfish' },
    text: { de: 'Blobby Volley: ein aufgeblasener Kugelfisch mit Stacheln und großen Augen als Ball. Du siehst ihn in jeder Partie; Mitspieler, die keinen eigenen Ball gewählt haben, sehen ihn auch.', en: 'Blobby Volley: a puffed-up pufferfish with spikes and big eyes for a ball. You see it in every match; players who have not picked a ball of their own see it too.' },
  },
  {
    id: 'bv-platz-nacht', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-platz-nacht.webp',
    name: { de: 'Platz: Nachtstrand', en: 'Court: night beach' },
    text: { de: 'Blobby Volley: der Strand bei Nacht, mit Vollmond und Sternen. Du spielst in jeder Partie dort; Mitspieler, die keinen eigenen Platz gewählt haben, sehen ihn auch.', en: 'Blobby Volley: the beach at night, under a full moon and stars. You play there in every match; players who have not picked a court of their own see it too.' },
  },
  {
    id: 'bv-platz-schnee', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-platz-schnee.webp',
    name: { de: 'Platz: Schneefeld', en: 'Court: snowfield' },
    text: { de: 'Blobby Volley: ein Schneefeld am zugefrorenen See, mit Tannen, Bergen und Schneemann. Du spielst in jeder Partie dort; Mitspieler, die keinen eigenen Platz gewählt haben, sehen ihn auch.', en: 'Blobby Volley: a snowfield by a frozen lake, with firs, mountains and a snowman. You play there in every match; players who have not picked a court of their own see it too.' },
  },
  {
    id: 'bv-platz-freibad', spiel: 'blobby', preisCent: 199, bild: '/media/laden/bv-platz-freibad.webp',
    name: { de: 'Platz: Freibad', en: 'Court: outdoor pool' },
    text: { de: 'Blobby Volley: der Sandplatz im Freibad, zwischen Becken, Sonnenschirmen und Sprungturm. Du spielst in jeder Partie dort; Mitspieler, die keinen eigenen Platz gewählt haben, sehen ihn auch.', en: 'Blobby Volley: the sand court at the outdoor pool, between the pool, parasols and the diving tower. You play there in every match; players who have not picked a court of their own see it too.' },
  },
  // Partykeller: Sachen für Kronkorken (katalogPartykeller.js)
  ...PARTYKELLER_ARTIKEL,
];

// Je Spiel mit Designs: wie es im Laden heißt, wohin „Spiel öffnen“ führt und wo man ein gekauftes Design auswählt.
// Laden-Seite, Profil und die Glocke nach dem Kauf zeigen es. Spiele ohne Eintrag bekommen Name und Adresse aus
// analytics/spiele.js und keinen Hinweis. Wer im Spiel die Auswahl verlegt, passt `wo` hier mit an.
const SPIEL_INFO = {
  'flick-soccer': {
    pfad: '/flick-soccer',
    wo: { de: 'Auswählen in Flick Soccer: Profil → Designs.', en: 'Pick it in Flick Soccer: profile → designs.' },
  },
  worldflip: {
    name: { de: 'Worldflip & Spieleabend', en: 'Worldflip & game night' },
    pfad: '/worldflip',
    wo: { de: 'Auswählen bei „Dein Blob“ in Worldflip und in Blobby 3D oder vor dem Spiegel am Spieleabend (Hut, Outfit, Accessoire, Muster). Derselbe Blob spielt in allen drei Spielen.', en: 'Pick it under “Your blob” in Worldflip and in Blobby 3D or at the mirror at game night (hat, outfit, accessory, pattern). The same blob plays in all three games.' },
  },
  blobby: {
    pfad: '/blobby',
    wo: { de: 'Auswählen in Blobby Volley: Menü, unter deinem Namen.', en: 'Pick it in Blobby Volley: menu, under your name.' },
  },
  garden: {
    pfad: '/garden',
    wo: { de: 'Auswählen auf der Farm: Kostüme und Fellmuster in der Umkleide (Kleiderschrank im Haus oder dein Profil), Tier-Themen und Hüte im Gold-Shop, Deko-Pakete im Deko-Shop unter „Themen“.', en: 'Pick it on the farm: costumes and fur patterns in the wardrobe (in your house or your profile), animal themes and hats in the gold shop, decoration packs in the decoration shop under “Themen”.' },
  },
  partykeller: PARTYKELLER_INFO,
};

// Unter welcher Überschrift ein Design im Laden steht: nach dem Anfang seiner ID (bis zum zweiten Bindestrich).
// Der Balken eines Spiels im Laden ordnet danach (Reihenfolge wie hier: das Größte zuerst) und bietet die Gruppen als
// Sprungmarken an. Neue Art von Design →
// hier einen Eintrag; ohne Eintrag steht es ohne Überschrift da.
const GRUPPEN = {
  'fs-scheibe': { de: 'Scheiben', en: 'Discs' },
  'wf-farbe': { de: 'Farben', en: 'Colours' },
  'wf-outfit': { de: 'Outfits', en: 'Outfits' },
  'wf-acc': { de: 'Accessoires', en: 'Accessories' },
  'wf-hut': { de: 'Hüte', en: 'Hats' },
  'wf-muster': { de: 'Muster', en: 'Patterns' },
  'bv-stoff': { de: 'Stoffe', en: 'Skins' },
  'bv-ball': { de: 'Bälle', en: 'Balls' },
  'bv-platz': { de: 'Plätze', en: 'Courts' },
  'bv-zier': { de: 'Accessoires', en: 'Accessories' },
  'gf-deko': { de: 'Deko-Pakete', en: 'Decoration packs' },
  'gf-tiere': { de: 'Tier-Themen', en: 'Animal themes' },
  'gf-kostuem': { de: 'Kostüme', en: 'Costumes' },
  'gf-fell': { de: 'Fellmuster', en: 'Fur patterns' },
  'gf-hut': { de: 'Hüte', en: 'Hats' },
  ...PARTYKELLER_GRUPPEN,
};
const GRUPPEN_RANG = Object.keys(GRUPPEN);
/** { de, en, rang } oder null — rang = Platz in GRUPPEN */
const gruppeVon = (id) => {
  const k = String(id || '').split('-').slice(0, 2).join('-');
  return GRUPPEN[k] ? { ...GRUPPEN[k], rang: GRUPPEN_RANG.indexOf(k) } : null;
};

/** { name: { de, en }, pfad, wo: { de, en } | null } für ein Spiel mit Designs */
function spielInfo(spielId) {
  const s = SPIELE.find((x) => x.id === spielId);
  const i = SPIEL_INFO[spielId] || {};
  return {
    name: i.name || { de: s?.name || spielId, en: s?.name || spielId },
    pfad: i.pfad || s?.praefixe?.[0] || '/',
    wo: i.wo || null,
  };
}

/**
 * Was in einem Artikel steckt und was später dazugekommen ist — für den Hinweis „Neu im Inventar“ (ladenDienst.neu):
 *   inhalt:   [{ de, en, bild }]            Zeilen, die nach dem Kauf gezeigt werden (ohne: nur der Artikel selbst)
 *   nachtrag: [{ id, zeilen: [{ de, en, bild }] }]   was Besitzer nachträglich bekommen haben. Jedes Konto sieht jeden
 *             Nachtrag einmal; wer den Artikel erst danach kauft, sieht ihn als Teil von `inhalt`. IDs nie ändern.
 *
 * Deko-Pakete der Farm (21.11.2026): je Paket ein Schuppen und ein Briefkasten im selben Stil. Die Namen müssen zu
 * garden/core/reskins.js passen (Test: garden/core/ladenHuete.test.js).
 */
const DEKO_GEBAEUDE = {
  spuk: { schuppen: { de: 'Hexenhaus', en: 'Witch house' }, kasten: { de: 'Spuk-Briefkasten', en: 'Spooky mailbox' } },
  feen: { schuppen: { de: 'Pilzhütte', en: 'Mushroom hut' }, kasten: { de: 'Feen-Briefkasten', en: 'Fairy mailbox' } },
  lava: { schuppen: { de: 'Gluthütte', en: 'Ember hut' }, kasten: { de: 'Glut-Briefkasten', en: 'Ember mailbox' } },
  schrott: { schuppen: { de: 'Schrottbunker', en: 'Scrap bunker' }, kasten: { de: 'Schrott-Briefkasten', en: 'Scrap mailbox' } },
  tiefsee: { schuppen: { de: 'Riffhütte', en: 'Reef hut' }, kasten: { de: 'Riff-Briefkasten', en: 'Reef mailbox' } },
  galaxie: { schuppen: { de: 'Nebelhütte', en: 'Nebula hut' }, kasten: { de: 'Sternen-Briefkasten', en: 'Star mailbox' } },
};
for (const a of ARTIKEL) {
  const thema = /^gf-deko-(.+)$/.exec(a.id)?.[1];
  const g = DEKO_GEBAEUDE[thema];
  if (!g) continue;
  const schuppen = {
    de: `Schuppen „${g.schuppen.de}“ — anlegen im Gold-Shop der Farm unter „Haus“`,
    en: `Shed “${g.schuppen.en}” — equip it in the farm's gold shop under “Haus”`,
    bild: `/garden-assets/world/shed_variants/paket_${thema}.png`,
  };
  const kasten = {
    de: `Briefkasten „${g.kasten.de}“ — anlegen im Gold-Shop der Farm unter „Briefkasten“`,
    en: `Mailbox “${g.kasten.en}” — equip it in the farm's gold shop under “Briefkasten”`,
    bild: `/garden-assets/world/mailbox_variants/paket_${thema}.png`,
  };
  a.inhalt = [
    { de: 'Alle Deko-Stücke des Pakets — kaufen für Gold im Deko-Shop der Farm unter „Themen“', en: 'All decoration pieces of the pack — buy them for gold in the farm\'s decoration shop under “Themen”', bild: a.bild },
    schuppen,
    kasten,
  ];
  a.nachtrag = [{ id: 'gebaeude', zeilen: [schuppen, kasten] }];
}

const SPIEL_IDS = new Set(SPIELE.map((s) => s.id));
const ID_FORM = /^[a-z0-9][a-z0-9-]{2,63}$/;

/** Prüft einen Artikel; liefert eine Fehlerbeschreibung oder null */
function artikelFehler(a) {
  if (!a || !ID_FORM.test(a.id || '')) return 'id';
  if (!SPIEL_IDS.has(a.spiel)) return 'spiel';
  if (/^cr-/.test(a.spiel)) return 'clash-royale';
  if (!a.name?.de || !a.name?.en) return 'name';
  const hatCent = a.preisCent !== undefined && a.preisCent !== null;
  const hatKk = a.preisKk !== undefined && a.preisKk !== null;
  if (!hatCent && !hatKk) return 'preis';
  if (hatCent && (!Number.isInteger(a.preisCent) || a.preisCent < 50 || a.preisCent > 2000)) return 'preis';
  if (hatKk && !kkPreisGueltig(a.preisKk)) return 'preis-kk';
  if (a.vip !== undefined && a.vip !== true) return 'vip';
  if (a.saison !== undefined && !(TAG_FORM.test(a.saison?.von || '') && TAG_FORM.test(a.saison?.bis || ''))) return 'saison';
  return null;
}

// Saison-Stücke (Runde 53): „MM-TT“ von/bis, deutsche Zeit, beide Tage eingeschlossen; darf über den Jahreswechsel gehen
const TAG_FORM = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const TAG_BERLIN = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', month: '2-digit', day: '2-digit' });
/** Heute als „MM-TT“ in deutscher Zeit */
const heuteTag = (jetzt = Date.now()) => {
  const teile = Object.fromEntries(TAG_BERLIN.formatToParts(new Date(jetzt)).map((p) => [p.type, p.value]));
  return `${teile.month}-${teile.day}`;
};
/** Ist ein Artikel jetzt kaufbar? Ohne `saison` immer. */
function saisonOffen(a, jetzt = Date.now()) {
  if (!a?.saison) return true;
  const t = heuteTag(jetzt);
  const { von, bis } = a.saison;
  return von <= bis ? t >= von && t <= bis : t >= von || t <= bis;
}

/**
 * Sets (Runde 53, katalogPartykeller.js PK_SETS): nur Sets, deren Stücke alle gültig sind und Kronkorken kosten,
 * Rabatt 0 … 0,5, mindestens zwei Stücke. Fehlerhafte werden beim Start gemeldet statt verkauft.
 */
function gueltigeSets(sets = PK_SETS, artikel = gueltigeArtikel(), log = console) {
  const von = new Map(artikel.map((a) => [a.id, a]));
  const ids = new Set();
  return sets.filter((s) => {
    const f = !s || !ID_FORM.test(s.id || '') || von.has(s.id) || ids.has(s.id) ? 'id'
      : !s.name?.de || !s.name?.en ? 'name'
        : !Array.isArray(s.teile) || s.teile.length < 2 || new Set(s.teile).size !== s.teile.length ? 'teile'
          : s.teile.some((id) => !von.get(id)?.preisKk) ? 'teil-ohne-kronkorken'
            : !(typeof s.rabatt === 'number' && s.rabatt >= 0 && s.rabatt <= 0.5) ? 'rabatt' : null;
    if (f) { log.error?.(`[laden] Set ${s?.id || '?'} ungültig (${f}) — nicht im Laden`); return false; }
    ids.add(s.id);
    return true;
  });
}

/** Preis eines Sets in Kronkorken für jemanden, der `besitz` schon hat: fehlende Stücke × (1 − rabatt), abgerundet */
function setPreis(set, artikelVon, besitz = new Set()) {
  const fehlen = set.teile.filter((id) => !besitz.has(id));
  const summe = fehlen.reduce((n, id) => n + (artikelVon.get(id)?.preisKk || 0), 0);
  return { fehlen, summe, preis: Math.floor(summe * (1 - set.rabatt)) };
}

/** Nur gültige Artikel (Fehler werden beim Start gemeldet statt verkauft) */
function gueltigeArtikel(liste = ARTIKEL, log = console) {
  const ids = new Set();
  return liste.filter((a) => {
    const f = artikelFehler(a) || (ids.has(a.id) ? 'doppelt' : null);
    if (f) { log.error?.(`[laden] Artikel ${a?.id || '?'} ungültig (${f}) — nicht im Laden`); return false; }
    ids.add(a.id);
    return true;
  });
}

module.exports = { UNTERSTUETZER_BETRAEGE, UNTERSTUETZER_MIN_CENT, UNTERSTUETZER_MAX_CENT, unterstuetzerBetragGueltig, ARTIKEL, SPIEL_INFO, spielInfo, GRUPPEN, gruppeVon, artikelFehler, gueltigeArtikel, saisonOffen, heuteTag, gueltigeSets, setPreis };
