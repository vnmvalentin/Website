# Geräusche für Lights Out

Geladen von `src/pages/LightsOut/audio.js` (Ordner `sfx/`). Fehlt eine Datei oder kann der Browser sie nicht
abspielen, springt der im Code erzeugte Ersatzton ein — nichts hier ist Pflicht. Alle Aufnahmen sind **CC0**
(gemeinfrei), mono, auf gleiche Spitze gebracht (Einzeltöne −1 dB, Schleifen −6 dB) und als Ogg abgelegt.

## Kenney „Impact Sounds“ 1.0 (kenney.nl/assets/impact-sounds)
- **Schritte** (`step_tile_*`, `step_grass_*`, `step_wood_*`, `step_gravel_*`, `step_carpet_*`). Umbenannt:
  concrete → tile, snow → gravel (klingt als Knirschen auf Kies).
- **Glas** (`glass_*` = impactGlass_heavy, `glass_light_*` = impactGlass_light): Glühbirne platzt, Splitter.
- **Klopfen** (`knock_*` = impactWood_heavy).

## Kenney „RPG Audio“ (kenney.nl/assets/rpg-audio)
- **Türen** (`door_creak_*` = creak1–3, `door_open_*` = doorOpen_1–2, `door_close_*` = doorClose_1–4).
  Knarren und Zuschlagen werden beim Abspielen tiefer und langsamer gemacht.
- **Papier** (`paper_*` = bookFlip1–3), **Schlüssel** (`keys_*` = handleCoins), **Riegel** (`latch` = metalLatch),
  **Klick** (`click` = metalClick, der Schalter der Taschenlampe).

## OpenGameArt
- **Kreaturenlaute** (`monster_*`, `roar_*`, `scream_*`, `grunt_*`, `breath`, `nose` …): „80 CC0 creature SFX“ von
  rubberduck (opengameart.org/content/80-cc0-creature-sfx). Unverändert; tiefer und langsamer erst beim Abspielen.
- **Ratte** (`rat_*`): „Squeaky Rat“ von qubodup (opengameart.org/content/squeaky-rat).
- **Regen am Fenster** (`rain_window`, Schleife): „Rain on Window Loop“ (opengameart.org/content/rain-on-window-loop).
- **Laufendes Wasser, Platschen** (`water_run`, `water_run_b`, `splash_*`): „40 CC0 water / splash / slime SFX“ von
  rockseller (opengameart.org/content/40-cc0-water-splash-slime-sfx).
- **Tropfen** (`drip_loop`, Schleife, erste 24 s): „Dripping water loop“ (opengameart.org/content/dripping-water-loop).
- **Lichtschalter** (`switch_on`, `switch_off`): „Light Switch Turn On And Off SFX“
  (opengameart.org/content/light-switch-turn-on-and-off-sfx-0).
- **Kassettengerät** (`tape_open`, `tape_close`): „Tape Recorder Opening and Closing Sound Effects“
  (opengameart.org/content/tape-recorder-opening-and-closing-sound-effects).

## Noch im Code erzeugt (keine passende freie Aufnahme gefunden)
Das Summen der Nachtschwester, Jonas' Gemurmel, Herzschlag, Bandrauschen, die Schreck-Akzente.

# Gesprochene Zeilen (`voice/`)

Zu jeder gesprochenen Zeile kann eine Aufnahme liegen: `voice/<Kennung>.ogg`. Gibt es sie, wird sie durch den Klang
des Geräts geschickt (Band, Telefon, Anrufbeantworter) und bestimmt, wie lange der Untertitel steht. Fehlt sie, hört
man Gemurmel. Kennungen und Texte des Anfangs stehen in `src/pages/LightsOut/prolog.js` (`AB`, `BAND`) und in
`voice/ZEILEN.md`.

# Fotos (`foto/`)

Echte, gemeinfreie Aufnahmen als Grundlage der beiden Fotos in der Wohnung. Die Kinder werden im Spiel als
Gestalten im Gegenlicht darübergemalt (`homeWorld.js`: `fotoTextur`, `familieTextur`), der Abzug wird gealtert.

- `steg.jpg` — „Jetty-landing-stage-lake-ladder (23958677019).jpg“, Wikimedia Commons, CC0
  (commons.wikimedia.org/wiki/File:Jetty-landing-stage-lake-ladder_(23958677019).jpg), verkleinert auf 960 px.
- `zelt.jpg` — „Tent camping Lake crescent campground orange nps photo (22350549763).jpg“, Wikimedia Commons,
  gemeinfrei (Aufnahme des US National Park Service)
  (commons.wikimedia.org/wiki/File:Tent_camping_Lake_crescent_campground_orange_nps_photo_(22350549763).jpg),
  verkleinert auf 960 px.
