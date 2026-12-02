// laden/katalogPartykeller.js — Sachen für den Partykeller, die man im Laden für Kronkorken bekommt (katalog.js bindet
// sie ein). Gepflegt vom Partykeller (Frontend/src/pages/Partykeller/teile.js): IDs `pk-<platz>-<name>`,
// `spiel: 'partykeller'`, `preisKk` (Kronkorken, konto/kronkorken.js REGELN.preisMin…preisMax), Bild
// `/media/laden/<id>.webp`. IDs nie umbenennen (Käufe hängen daran).
// Seit Runde 53 außerdem möglich: `preisCent` (zusätzlich für Geld, wie die Designs), `vip: true` (im VIP-Pass
// enthalten), `saison: { von: 'MM-TT', bis: 'MM-TT' }` (nur in diesem Zeitraum kaufbar, deutsche Zeit, darf über den
// Jahreswechsel gehen — getragen werden darf Gekauftes immer). Sets: PK_SETS unten.
'use strict';

// Erste Reihe vom 29.11.2026 (Nutzer: „mehr Accessoires und Kleidung“ + „neue Partykeller-Cosmetics“ für die Währung).
// Preise von mir — Rückmeldung offen. Gebaut in Frontend/src/pages/Partykeller/scene/partyTeileLaden.js.
const pk = (id, preisKk, de, en, textDe, textEn) => ({ id, spiel: 'partykeller', preisKk, bild: `/media/laden/${id}.webp`, name: { de, en }, text: { de: textDe, en: textEn } });
// im VIP-Pass enthalten, sonst für Kronkorken oder Geld (Cent)
const fx = (id, preisKk, preisCent, de, en, textDe, textEn) => ({ ...pk(id, preisKk, de, en, textDe, textEn), preisCent, vip: true });
const PARTYKELLER_ARTIKEL = [
  pk('pk-brille-herz', 250, 'Herzbrille', 'Heart glasses', 'Partykeller: rosa Herzgläser in weißem Rahmen. Alle im Saal sehen sie.', 'Party cellar: pink heart lenses in a white frame. Everyone in the hall sees them.'),
  pk('pk-brille-stern', 250, 'Sternbrille', 'Star glasses', 'Partykeller: zwei goldene Sterne mit türkisen Gläsern. Alle im Saal sehen sie.', 'Party cellar: two golden stars with turquoise lenses. Everyone in the hall sees them.'),
  pk('pk-kopf-cowboyhut', 400, 'Cowboyhut', 'Cowboy hat', 'Partykeller: brauner Lederhut mit hochgebogener Krempe und Hutband.', 'Party cellar: brown leather hat with a curled brim and a hat band.'),
  pk('pk-kopf-teufelshoerner', 300, 'Teufelshörner', 'Devil horns', 'Partykeller: zwei leuchtend rote, gebogene Hörner auf einem schwarzen Reif.', 'Party cellar: two glowing red, curved horns on a black headband.'),
  pk('pk-kopf-heiligenschein', 350, 'Heiligenschein', 'Halo', 'Partykeller: ein leuchtender goldener Ring über dem Kopf, an zwei Federn am Haarreif — er wippt beim Tanzen.', 'Party cellar: a glowing golden ring above your head on two springs — it bobs while you dance.'),
  pk('pk-kopf-sombrero', 450, 'Sombrero', 'Sombrero', 'Partykeller: riesiger Strohhut mit bunten Bändern und Bommeln am Rand.', 'Party cellar: a huge straw hat with colourful bands and pompoms around the brim.'),
  pk('pk-hals-fliege', 200, 'Fliege', 'Bow tie', 'Partykeller: rote Fliege mit weißen Punkten am Hals.', 'Party cellar: a red bow tie with white dots.'),
  pk('pk-hals-krawatte', 200, 'Krawatte', 'Tie', 'Partykeller: gestreifte Krawatte, locker gebunden und etwas schief — wie um drei Uhr nachts.', 'Party cellar: a striped tie, loosely knotted and slightly askew — like at three in the morning.'),
  pk('pk-arm-armreifen', 300, 'Goldene Armreifen', 'Gold bangles', 'Partykeller: je drei goldene Armreifen an beiden Handgelenken.', 'Party cellar: three gold bangles on each wrist.'),
  pk('pk-ruecken-umhang', 600, 'Umhang', 'Cape', 'Partykeller: roter Samtumhang mit goldenem Kragen; er weht beim Laufen nach hinten.', 'Party cellar: a red velvet cape with a golden collar; it flows back when you walk.'),
  pk('pk-ruecken-teufelsschwanz', 400, 'Teufelsschwanz', 'Devil tail', 'Partykeller: ein roter Schwanz mit Spitze, der hinter dir hin und her wedelt.', 'Party cellar: a red tail with a spade tip that wags behind you.'),
  // Kleidung (Runde 53, Nutzer 29.11.2026: Schuhe und Hosen, „die perfekt an den Füßen/Beinen sitzen“). Gebaut in
  // Frontend/src/pages/Partykeller/scene/partyKleidung.js, partyKopfTeile.js, partyRueckenTeile.js. Preise von mir.
  pk('pk-brille-augenklappe', 200, 'Augenklappe', 'Eye patch', 'Partykeller: schwarze Augenklappe mit Band, wie bei Piraten.', 'Party cellar: a black eye patch on a band, pirate style.'),
  pk('pk-kopf-bandana', 250, 'Bandana', 'Bandana', 'Partykeller: rotes Tuch mit weißen Tupfen, hinten geknotet; die Enden wehen beim Tanzen.', 'Party cellar: a red polka-dot scarf knotted at the back; the ends flutter while you dance.'),
  pk('pk-kopf-kopfhoerer', 350, 'Kopfhörer', 'Headphones', 'Partykeller: große Kopfhörer mit leuchtenden Ringen, die im Takt der Musik pulsieren.', 'Party cellar: big headphones with glowing rings that pulse to the beat.'),
  { preisCent: 199, vip: true, ...pk('pk-kopf-weihnachtsmuetze', 300, 'Weihnachtsmütze', 'Santa hat', 'Partykeller: rote Mütze mit weißem Fellrand und Bommel, der beim Tanzen wippt. Nur im Dezember zu haben — tragen darfst du sie danach immer.', 'Party cellar: a red hat with white fur trim and a bobble that bounces while you dance. Only available in December — you can wear it all year after that.'), saison: { von: '12-01', bis: '12-31' } },
  { preisCent: 199, vip: true, ...pk('pk-kopf-kuerbis', 500, 'Kürbiskopf', 'Pumpkin head', 'Partykeller: ein ausgehöhlter Kürbis über dem Kopf, Augen und Mund leuchten von innen. Nur im Oktober zu haben — tragen darfst du ihn danach immer.', 'Party cellar: a carved pumpkin over your head, eyes and mouth glowing from inside. Only available in October — you can wear it all year after that.'), saison: { von: '10-01', bis: '10-31' } },
  pk('pk-ruecken-katzenschwanz', 350, 'Katzenschwanz', 'Cat tail', 'Partykeller: ein langer schwarzer Katzenschwanz, der sich hinter dir ringelt und hin und her schwingt.', 'Party cellar: a long black cat tail that curls behind you and swings from side to side.'),
  pk('pk-ruecken-fuchsschwanz', 450, 'Fuchsschwanz', 'Fox tail', 'Partykeller: buschiger roter Fuchsschwanz mit weißer Spitze; er schwingt beim Gehen.', 'Party cellar: a bushy red fox tail with a white tip; it swings as you walk.'),
  pk('pk-gesicht-glitzer', 200, 'Glitzer', 'Glitter', 'Partykeller: Glitzer auf Wangen und Stirn, der im Licht funkelt.', 'Party cellar: glitter on your cheeks and forehead that sparkles in the light.'),
  pk('pk-gesicht-neon', 200, 'Neon-Streifen', 'Neon stripes', 'Partykeller: zwei leuchtende Streifen unter jedem Auge, wie Kriegsbemalung zum Rave.', 'Party cellar: two glowing stripes under each eye, war paint for the rave.'),
  pk('pk-gesicht-sterne', 150, 'Sternchen am Auge', 'Stars by the eye', 'Partykeller: kleine goldene Sterne am Augenwinkel.', 'Party cellar: little golden stars at the corner of your eye.'),
  pk('pk-gesicht-herz', 150, 'Herz auf der Wange', 'Heart on the cheek', 'Partykeller: ein rotes Herz auf der Wange.', 'Party cellar: a red heart on your cheek.'),
  pk('pk-gesicht-tiger', 200, 'Tiger-Streifen', 'Tiger stripes', 'Partykeller: orange-schwarze Tigerstreifen über Wangen und Stirn.', 'Party cellar: orange and black tiger stripes across your cheeks and forehead.'),
  pk('pk-ohr-creolen', 200, 'Gold-Creolen', 'Gold hoops', 'Partykeller: große goldene Ringe an beiden Seiten des Kopfes; sie schaukeln beim Tanzen.', 'Party cellar: big golden hoops on both sides of your head; they swing while you dance.'),
  pk('pk-ohr-diamant', 250, 'Diamant-Stecker', 'Diamond studs', 'Partykeller: zwei funkelnde Steine an den Seiten des Kopfes.', 'Party cellar: two sparkling stones on the sides of your head.'),
  pk('pk-ohr-nasenring', 150, 'Nasenring', 'Nose ring', 'Partykeller: ein kleiner silberner Ring vorn im Gesicht.', 'Party cellar: a small silver ring at the front of your face.'),
  pk('pk-ohr-augenbraue', 150, 'Augenbrauen-Piercing', 'Eyebrow piercing', 'Partykeller: zwei silberne Kugeln über dem rechten Auge.', 'Party cellar: two silver balls above your right eye.'),
  pk('pk-ohr-lippe', 150, 'Lippen-Piercing', 'Lip piercing', 'Partykeller: ein silberner Ring unter dem Mund.', 'Party cellar: a silver ring below your mouth.'),
  pk('pk-oberteil-hawaii', 350, 'Hawaiihemd', 'Hawaiian shirt', 'Partykeller: offenes Hemd mit Hibiskusblüten und Palmblättern.', 'Party cellar: an open shirt with hibiscus flowers and palm leaves.'),
  pk('pk-oberteil-pailletten', 500, 'Pailletten-Top', 'Sequin top', 'Partykeller: ein Top aus Pailletten, das im Discolicht funkelt — auf jeden Schlag ein bisschen mehr.', 'Party cellar: a sequin top that sparkles in the disco lights — a little more on every beat.'),
  pk('pk-oberteil-hoodie', 400, 'Hoodie', 'Hoodie', 'Partykeller: Kapuzenpulli mit Bauchtasche und Kordeln, Ärmel bis zu den Handgelenken. Die Kapuze trägst du auf oder ab (zwei Stücke in der Umkleide).', 'Party cellar: a hooded sweatshirt with a front pocket and drawstrings, sleeves down to the wrists. Wear the hood up or down (two pieces in the changing room).'),
  pk('pk-oberteil-tanktop', 250, 'Tanktop', 'Tank top', 'Partykeller: weißes Tanktop mit tiefem Ausschnitt.', 'Party cellar: a white tank top with a deep neckline.'),
  pk('pk-oberteil-netzshirt', 300, 'Netzshirt', 'Mesh shirt', 'Partykeller: schwarzes Netzshirt, durch das deine Farbe scheint.', 'Party cellar: a black mesh shirt your colour shows through.'),
  pk('pk-oberteil-weste', 400, 'Weste mit Fliege', 'Waistcoat with bow tie', 'Partykeller: schwarze Weste mit Knöpfen über weißem Hemd, dazu eine rote Fliege.', 'Party cellar: a black buttoned waistcoat over a white shirt, with a red bow tie.'),
  pk('pk-oberteil-ringelshirt', 300, 'Ringelshirt', 'Striped shirt', 'Partykeller: rot-weiß geringeltes Shirt, wie auf einem Piratenschiff.', 'Party cellar: a red and white striped shirt, straight off a pirate ship.'),
  fx('pk-oberteil-herz-links', 250, 199, 'Partner-Shirt Herz links', 'Partner shirt heart left', 'Partykeller: die linke Hälfte eines Herzens. Steht jemand mit der rechten Hälfte neben dir, leuchtet das Herz auf.', 'Party cellar: the left half of a heart. When someone with the right half stands next to you, the heart lights up.'),
  fx('pk-oberteil-herz-rechts', 250, 199, 'Partner-Shirt Herz rechts', 'Partner shirt heart right', 'Partykeller: die rechte Hälfte eines Herzens. Steht jemand mit der linken Hälfte neben dir, leuchtet das Herz auf.', 'Party cellar: the right half of a heart. When someone with the left half stands next to you, the heart lights up.'),
  fx('pk-oberteil-pfeil-rechts', 250, 199, 'Partner-Shirt „Ich gehör zu dem da“ →', 'Partner shirt “I’m with them” →', 'Partykeller: Pfeil nach rechts. Steht jemand mit dem Pfeil nach links neben dir, leuchten beide Pfeile.', 'Party cellar: an arrow pointing right. When someone with the left arrow stands next to you, both arrows light up.'),
  fx('pk-oberteil-pfeil-links', 250, 199, 'Partner-Shirt „Ich gehör zu dem da“ ←', 'Partner shirt “I’m with them” ←', 'Partykeller: Pfeil nach links. Steht jemand mit dem Pfeil nach rechts neben dir, leuchten beide Pfeile.', 'Party cellar: an arrow pointing left. When someone with the right arrow stands next to you, both arrows light up.'),
  pk('pk-jacke-leder', 600, 'Lederjacke', 'Leather jacket', 'Partykeller: schwarze Lederjacke mit Reißverschluss und Nieten am Kragen; die Ärmel gehen jede Bewegung mit.', 'Party cellar: a black leather jacket with a zip and studs on the collar; the sleeves follow every move.'),
  pk('pk-jacke-bomber', 550, 'Bomberjacke', 'Bomber jacket', 'Partykeller: olivgrüne Bomberjacke mit orangem Futter und Strickbündchen.', 'Party cellar: an olive bomber jacket with orange lining and ribbed cuffs.'),
  pk('pk-jacke-smoking', 650, 'Smoking', 'Tuxedo', 'Partykeller: schwarzes Sakko mit glänzendem Revers über weißem Hemd. Mit Fliege und Anzughose wird es ganz edel.', 'Party cellar: a black jacket with satin lapels over a white shirt. Add a bow tie and suit trousers for the full look.'),
  pk('pk-handschuhe-leder', 250, 'Lederhandschuhe', 'Leather gloves', 'Partykeller: schwarze Lederhandschuhe.', 'Party cellar: black leather gloves.'),
  pk('pk-handschuhe-neon', 250, 'Neon-Handschuhe', 'Neon gloves', 'Partykeller: leuchtende Handschuhe in Grün und Pink — im dunklen Saal sieht man jede Geste.', 'Party cellar: glowing gloves in green and pink — every gesture shows in the dark hall.'),
  pk('pk-handschuhe-gala', 300, 'Weiße Gala-Handschuhe', 'White evening gloves', 'Partykeller: lange weiße Handschuhe bis über das Handgelenk.', 'Party cellar: long white gloves reaching past the wrist.'),
  pk('pk-schmuck-ringe', 250, 'Goldringe', 'Gold rings', 'Partykeller: dicke Goldringe an beiden Händen.', 'Party cellar: chunky gold rings on both hands.'),
  pk('pk-schmuck-uhr', 300, 'Goldene Uhr', 'Gold watch', 'Partykeller: eine goldene Uhr am linken Handgelenk.', 'Party cellar: a gold watch on your left wrist.'),
  pk('pk-schmuck-handkette', 250, 'Handkette', 'Hand chain', 'Partykeller: feine Goldketten mit Steinen über beiden Handrücken.', 'Party cellar: fine gold chains with stones across the backs of both hands.'),
  pk('pk-tattoo-rosen', 350, 'Tattoo-Ärmel Rosen', 'Rose sleeve tattoo', 'Partykeller: Rosen, Ranken und Sterne auf beiden Armen, von der Schulter bis zum Handgelenk.', 'Party cellar: roses, vines and stars on both arms, from shoulder to wrist.'),
  pk('pk-tattoo-tribal', 350, 'Tattoo-Ärmel Tribal', 'Tribal sleeve tattoo', 'Partykeller: schwarze Tribal-Muster auf beiden Armen.', 'Party cellar: black tribal patterns on both arms.'),
  pk('pk-guertel-cowboy', 250, 'Cowboy-Gürtel', 'Cowboy belt', 'Partykeller: brauner Ledergürtel mit großer goldener Schnalle.', 'Party cellar: a brown leather belt with a big golden buckle.'),
  pk('pk-guertel-nieten', 250, 'Nietengürtel', 'Studded belt', 'Partykeller: schwarzer Gürtel mit silbernen Nieten rundherum.', 'Party cellar: a black belt with silver studs all the way round.'),
  pk('pk-guertel-bauchtasche', 300, 'Bauchtasche', 'Bum bag', 'Partykeller: bunte Bauchtasche am Gurt, vorn am Bauch.', 'Party cellar: a colourful bum bag on a strap at the front.'),
  pk('pk-fluegel-engel', 700, 'Engelsflügel', 'Angel wings', 'Partykeller: weiße Federflügel auf dem Rücken, die im Takt der Musik schlagen.', 'Party cellar: white feathered wings on your back that beat in time with the music.'),
  pk('pk-fluegel-fledermaus', 700, 'Fledermausflügel', 'Bat wings', 'Partykeller: schwarze Fledermausflügel mit Krallen an den Spitzen; sie schlagen im Takt.', 'Party cellar: black bat wings with claws at the tips; they beat in time.'),
  pk('pk-fluegel-fee', 700, 'Feenflügel', 'Fairy wings', 'Partykeller: durchscheinende, schillernde Feenflügel, die im Takt flattern.', 'Party cellar: translucent, shimmering fairy wings that flutter to the beat.'),
  pk('pk-fluegel-rucksack', 350, 'Rucksack', 'Backpack', 'Partykeller: kleiner Rucksack mit Riemen über beiden Schultern.', 'Party cellar: a small backpack with straps over both shoulders.'),
  pk('pk-beine-jeans', 350, 'Jeans', 'Jeans', 'Partykeller: blaue Jeans mit Nähten. Die Hosenbeine gehen jede Bewegung mit, auch beim Tanzen.', 'Party cellar: blue jeans with seams. The legs follow every move, even while dancing.'),
  pk('pk-beine-jogginghose', 300, 'Jogginghose', 'Sweatpants', 'Partykeller: graue Jogginghose mit Bündchen an den Knöcheln.', 'Party cellar: grey sweatpants with cuffs at the ankles.'),
  pk('pk-beine-lederhose', 450, 'Lederhose', 'Leather trousers', 'Partykeller: glänzende schwarze Lederhose.', 'Party cellar: shiny black leather trousers.'),
  pk('pk-beine-hotpants', 300, 'Hotpants', 'Hot pants', 'Partykeller: kurze Jeans-Hotpants mit ausgefranstem Rand.', 'Party cellar: short denim hot pants with a frayed edge.'),
  pk('pk-beine-badeshorts', 250, 'Badeshorts', 'Swim shorts', 'Partykeller: bunte Badeshorts bis zum Knie, mit Palmen.', 'Party cellar: colourful knee-length swim shorts with palm trees.'),
  pk('pk-beine-anzughose', 350, 'Anzughose', 'Suit trousers', 'Partykeller: schwarze Anzughose mit Bügelfalte.', 'Party cellar: black suit trousers with a crease.'),
  pk('pk-struempfe-netz', 300, 'Netzstrumpfhose', 'Fishnet tights', 'Partykeller: schwarze Netzstrumpfhose bis zu den Knöcheln.', 'Party cellar: black fishnet tights down to the ankles.'),
  pk('pk-struempfe-streifen', 200, 'Kniestrümpfe mit Streifen', 'Striped knee socks', 'Partykeller: weiße Kniestrümpfe mit pinken und türkisen Streifen.', 'Party cellar: white knee socks with pink and turquoise stripes.'),
  pk('pk-schuhe-sneaker-weiss', 300, 'Sneaker weiß', 'White sneakers', 'Partykeller: weiße Sneaker mit Schnürsenkeln und dicker Sohle. Sie sitzen an den Füßen, auch beim Tanzen.', 'Party cellar: white sneakers with laces and a thick sole. They stay on your feet, even while dancing.'),
  pk('pk-schuhe-sneaker-schwarz', 300, 'Sneaker schwarz', 'Black sneakers', 'Partykeller: schwarze Sneaker mit weißer Sohle.', 'Party cellar: black sneakers with a white sole.'),
  pk('pk-schuhe-sneaker-neon', 350, 'Neon-Sneaker', 'Neon sneakers', 'Partykeller: Sneaker in Neongelb und Pink, die Sohle leuchtet.', 'Party cellar: neon yellow and pink sneakers with a glowing sole.'),
  pk('pk-schuhe-plateau', 500, 'Plateau-Stiefel', 'Platform boots', 'Partykeller: schwarze Lackstiefel mit dicker Plateausohle — du stehst ein gutes Stück höher.', 'Party cellar: black patent boots with a thick platform sole — you stand a good bit taller.'),
  pk('pk-schuhe-gogo', 450, 'Gogo-Boots', 'Go-go boots', 'Partykeller: weiße Stiefel bis unters Knie, wie in den Sechzigern.', 'Party cellar: white boots up to just below the knee, sixties style.'),
  pk('pk-schuhe-heels-rot', 400, 'High Heels rot', 'Red high heels', 'Partykeller: rote Pumps mit hohem Absatz — du gehst damit etwas wackelig.', 'Party cellar: red pumps with a high heel — you walk a little wobbly in them.'),
  pk('pk-schuhe-heels-schwarz', 400, 'High Heels schwarz', 'Black high heels', 'Partykeller: schwarze Pumps mit hohem Absatz — du gehst damit etwas wackelig.', 'Party cellar: black pumps with a high heel — you walk a little wobbly in them.'),
  pk('pk-schuhe-cowboy', 400, 'Cowboystiefel', 'Cowboy boots', 'Partykeller: braune Cowboystiefel mit Absatz und Ziernähten.', 'Party cellar: brown cowboy boots with a heel and decorative stitching.'),
  pk('pk-schuhe-stulpen', 400, 'Stulpenstiefel', 'Cuffed boots', 'Partykeller: hohe braune Stiefel mit umgeschlagenem Rand, wie bei Piraten.', 'Party cellar: tall brown boots with a turned-down cuff, pirate style.'),
  pk('pk-schuhe-lack', 350, 'Lackschuhe', 'Patent shoes', 'Partykeller: glänzende schwarze Lackschuhe.', 'Party cellar: shiny black patent shoes.'),
  pk('pk-schuhe-flipflops', 150, 'Flip-Flops', 'Flip-flops', 'Partykeller: bunte Flip-Flops für den Strand-Look.', 'Party cellar: colourful flip-flops for the beach look.'),
  // Effekte (Runde 53, Nutzer 29.11.2026: „VIP oder kaufbar per Echtgeld oder mit den Kronkorken“): im VIP-Pass
  // enthalten (vip: true — der Keller lässt sie Pass-Inhabern ohne Kauf), sonst für Kronkorken ODER Geld. Ein Artikel
  // schaltet alle Farben seines Platzes frei (teile.js: mehrere Nummern → dieselbe ID). Geld: 1,99 € wie jedes einzelne
  // Design (Wahl des Nutzers, ladenDesigns.test.js), Kronkorken-Preise von mir.
  fx('pk-effekt-spuren', 900, 199, 'Lichtspuren', 'Light footprints', 'Partykeller: Wo du gehst und tanzt, leuchten deine Fußspuren kurz auf dem Boden auf und verblassen. Fünf Farben, eine davon deine Blob-Farbe.', 'Party cellar: wherever you walk and dance, your footprints light up on the floor for a moment and fade. Five colours, one of them your blob colour.'),
  fx('pk-effekt-glitzer', 600, 199, 'Glitzersprung', 'Glitter jump', 'Partykeller: Beim Absprung und bei der Landung stiebt eine kleine Glitzerwolke um deine Füße. In Gold, Silber, Regenbogen oder deiner Blob-Farbe.', 'Party cellar: a little cloud of glitter bursts around your feet when you jump and land. In gold, silver, rainbow or your blob colour.'),
  fx('pk-effekt-herzen', 500, 199, 'Kuss-Herzen', 'Kiss hearts', 'Partykeller: Beim Küsschen steigen Herzen in deiner Farbe auf — Rot, Pink, Lila, Gold oder Regenbogen.', 'Party cellar: hearts in your colour rise up when you share a kiss — red, pink, purple, gold or rainbow.'),
  fx('pk-effekt-name', 700, 199, 'Farbiges Namensschild', 'Coloured name tag', 'Partykeller: Dein Name über der Figur in Gold, Türkis, Pink, Lila, Grün oder Regenbogen — alle im Saal sehen es.', 'Party cellar: your name above your figure in gold, turquoise, pink, purple, green or rainbow — everyone in the hall sees it.'),
  fx('pk-effekt-aura', 1200, 199, 'Aura', 'Aura', 'Partykeller: ein Schimmer um deine Figur, der im Takt der Musik pulsiert — als Schatten, Feuer, Eis, Gift oder Gold.', 'Party cellar: a shimmer around your figure that pulses to the beat — as shadow, fire, ice, poison or gold.'),
];

/**
 * Sets (Runde 53): mehrere Stücke zusammen für Kronkorken mit Rabatt. Bezahlt wird nur, was man noch nicht hat:
 * Summe der fehlenden Stücke × (1 − rabatt), abgerundet; ganz oder gar nicht (ladenDienst.kaufeSetMitKronkorken).
 * { id: 'pk-set-<name>', name: { de, en }, teile: [Artikel-IDs], rabatt: 0…0,5 }. IDs nie umbenennen.
 */
const PK_SETS = [
  { id: 'pk-set-effekte', name: { de: 'Alle Effekte', en: 'All effects' }, teile: ['pk-effekt-spuren', 'pk-effekt-glitzer', 'pk-effekt-herzen', 'pk-effekt-name', 'pk-effekt-aura'], rabatt: 0.25 },
  // Kleidungs-Sets (Runde 53, Fork Kleidung): je ein Look aus vorhandenen und neuen Stücken, 20 % Rabatt
  { id: 'pk-set-cowboy', name: { de: 'Cowboy', en: 'Cowboy' }, teile: ['pk-kopf-cowboyhut', 'pk-guertel-cowboy', 'pk-beine-jeans', 'pk-schuhe-cowboy'], rabatt: 0.2 },
  { id: 'pk-set-pirat', name: { de: 'Pirat', en: 'Pirate' }, teile: ['pk-kopf-bandana', 'pk-brille-augenklappe', 'pk-oberteil-ringelshirt', 'pk-ohr-creolen', 'pk-schuhe-stulpen'], rabatt: 0.2 },
  { id: 'pk-set-80er', name: { de: '80er', en: '80s' }, teile: ['pk-kopf-kopfhoerer', 'pk-jacke-bomber', 'pk-beine-jogginghose', 'pk-schuhe-sneaker-neon', 'pk-schmuck-uhr'], rabatt: 0.2 },
  { id: 'pk-set-gala', name: { de: 'Gala', en: 'Gala' }, teile: ['pk-jacke-smoking', 'pk-hals-fliege', 'pk-beine-anzughose', 'pk-schuhe-lack', 'pk-handschuhe-gala'], rabatt: 0.2 },
  { id: 'pk-set-strand', name: { de: 'Strand', en: 'Beach' }, teile: ['pk-oberteil-hawaii', 'pk-beine-badeshorts', 'pk-schuhe-flipflops', 'pk-guertel-bauchtasche'], rabatt: 0.2 },
];

// Überschriften im Balken des Partykellers (wie katalog.js GRUPPEN, Schlüssel = ID bis zum zweiten Bindestrich)
const PARTYKELLER_GRUPPEN = {
  'pk-kopf': { de: 'Kopf', en: 'Head' },
  'pk-brille': { de: 'Brillen', en: 'Glasses' },
  'pk-hals': { de: 'Hals', en: 'Neck' },
  'pk-arm': { de: 'Arme', en: 'Arms' },
  'pk-ruecken': { de: 'Rücken', en: 'Back' },
  'pk-gesicht': { de: 'Gesicht', en: 'Face' },
  'pk-ohr': { de: 'Ohren & Piercing', en: 'Ears & piercings' },
  'pk-oberteil': { de: 'Oberteile', en: 'Tops' },
  'pk-jacke': { de: 'Jacken', en: 'Jackets' },
  'pk-handschuhe': { de: 'Handschuhe', en: 'Gloves' },
  'pk-schmuck': { de: 'Schmuck', en: 'Jewellery' },
  'pk-tattoo': { de: 'Tattoos', en: 'Tattoos' },
  'pk-guertel': { de: 'Gürtel & Taschen', en: 'Belts & bags' },
  'pk-fluegel': { de: 'Flügel & Rucksack', en: 'Wings & backpack' },
  'pk-beine': { de: 'Hosen', en: 'Trousers' },
  'pk-struempfe': { de: 'Strümpfe', en: 'Tights & socks' },
  'pk-schuhe': { de: 'Schuhe', en: 'Shoes' },
  'pk-effekt': { de: 'Effekte', en: 'Effects' },
};

const PARTYKELLER_INFO = {
  pfad: '/partykeller',
  wo: { de: 'Anziehen im Partykeller: Umkleide neben der Fotobox oder Menü → Party.', en: 'Wear it in the party cellar: changing room next to the photo booth or menu → Party.' },
};

/** IDs der Stücke, die der VIP-Pass einschließt (Keller: tragen ohne Kauf; keller.js TEILE_LADEN_VIP gleich halten) */
const PK_IM_VIP = PARTYKELLER_ARTIKEL.filter((a) => a.vip === true).map((a) => a.id);

module.exports = { PARTYKELLER_ARTIKEL, PARTYKELLER_GRUPPEN, PARTYKELLER_INFO, PK_SETS, PK_IM_VIP };
