# Titelbilder für Spiele und Werkzeuge

Das Titelbild ist das erste Bild auf jeder Karte (Startseite, Übersichten); beim Überfahren folgt die Diashow mit
echten Aufnahmen. Seit 4.12.2026 ist jedes Titelbild **ein echtes Bild mit dem Namen groß darauf** — keine Bild-KI
mehr.

- **Hintergrund**: bei Spielen eine Aufnahme aus dem laufenden Spiel ohne Bedienleisten, bei Clash Royale ein
  offizielles Saisonbild. Werkzeuge und Community nehmen keine Fotos aus dem Netz (Nutzer 4.12.2026), sondern die Szene
  eines eigenen Spiels und legen darauf ihre echten Overlays oder Seitenteile, wie sie im Stream über dem Spiel stehen.
  Herkunft jedes Bilds: `QUELLEN.md`.
- **Schrift**: der Schriftzug, den das Spiel selbst im Menü benutzt (Partykeller Neonröhren, Farm Creme mit Holzrand,
  adVentures Silkscreen, Lights Out Schreibmaschine …). Website-Seiten nehmen Gabarito, Clash Royale Lilita One.
- **Aufbau**: immer gleich — Titel groß in der Mitte (fast die ganze Breite, lange Namen zweizeilig), der Hintergrund
  weichgezeichnet (Spiele leicht, Werkzeuge kräftig, die Overlays darauf nur wenig), hinter dem Titel ein dunkler
  Schleier, damit er vorn steht.

## Ein Titelbild bauen oder ändern

Alles im Ordner `Frontend`:

1. Hintergrund ablegen als `docs/titelbilder/<id>/hintergrund.webp` (`<id>` wie in `src/config/navigation.js`).
   - Spiel: `VORSCHAU_BASE=http://localhost:5191 node scripts/vorschaubilder.cjs <id> --hintergrund`
     (vorher `node scripts/vorschauServer.cjs` starten). Nimmt dieselbe Szene wie das Vorschaubild auf, aber nur die
     Spielgrafik.
   - Partykeller-Szenen: `node scripts/partykellerVideos/dreh.cjs bilder <drehbuch> --quer --aus=<ordner>` und das
     beste Standbild nehmen.
   - Werkzeug oder Community: kein eigener Hintergrund, sondern `szene: '<id eines Spiels>'`. Dazu das Overlay
     freigestellt als `docs/titelbilder/<id>/ebene-<name>.webp` ablegen (Aufnahme wie in `QUELLEN.md` beschrieben).
2. In `scripts/titelbilder.cjs` unter `TITEL` den Eintrag anlegen: Text (`\n` = zweite Zeile), Stil (Schriftzug), bei
   Bedarf `fokus`, `zoom`, `unschaerfe`, `hell`, `schleier`, `en` (englischer Titel, nur wenn er anders lautet),
   `banner` (Bild ohne Schrift für eine Übersicht). Werkzeuge beginnen mit `...WERKZEUG` und bekommen `ebenen`
   (Datei, Mitte `x`/`y` in %, `breite` in px, `dreh` in Grad, `ohneOben` schneidet oben ab).
3. `node scripts/titelbilder.cjs <id> --aus=<probeordner> --bogen` zum Ansehen, dann ohne `--aus` für echt.
   Das Bild landet in `src/assets/titelbilder/<id>.webp` und erscheint von selbst auf der Karte.

Format: 1440 × 900 (16:10 wie die Karten). Die Karten schneiden ringsum etwas ab — deshalb steht die Schrift mit
Abstand zum Rand.

## Material in den Ordnern

Neben `hintergrund.webp` liegen in manchen Ordnern noch Figuren, Gegenstände und alte Aufnahmen aus der Zeit der
KI-Aufträge (bis 4.12.2026). Sie werden nicht mehr gebraucht, schaden aber nicht.
