# Arbeitsweise bei Spielen (3D, Mehrspieler)

Für das Modell, das die nächste Sitzung übernimmt – gleich welches. Die Datei ist nicht an ein Modell gebunden: Sie
hält fest, wie Claude Fable 5.2 hier gearbeitet hat, damit jedes andere Modell (der Nutzer nannte Opus 5.5) dieselben
Fragen stellt und dieselben Schritte geht. Aufgeschrieben am 18.11.2026 nach dem großen Umbau des
Spieleabends (Klänge, Steuerung, Räume, drei neue Spiele, offenes Haus). Es beschreibt, wie dabei vorgegangen wurde,
was funktioniert hat und welche Fehler passiert sind. Es gilt sinngemäß für alle Spiele der Seite; die Beispiele
stammen vom Spieleabend. Der Stand der einzelnen Spiele steht nicht hier, sondern in den Notizen (Memory) und in
`docs/<spiel>/`.

## 1. Was der Nutzer will, zuerst und wörtlich

- Der Nutzer schreibt kurz und meint es konkret. „Einzelne Räume statt einem Hauptraum“ hieß: ein echtes, offenes
  Gebäude, durch das man läuft. Nicht: derselbe Raum in anderen Farben, nicht: Türen an der Wand, nicht: Neuladen.
- **Nie den kleineren Schritt nehmen, ohne es zu sagen.** In dieser Sitzung wurde zweimal eine billigere Lösung
  gebaut als gewünscht (erst Türenwand, dann gemalte Durchgänge). Beides musste weg. Wenn der Wunsch einen großen
  Umbau bedeutet: genau das in zwei Sätzen sagen, die Schritte nennen und mit dem Fundament anfangen. Der Nutzer
  sagt dann „ja bitte weitermachen“.
- Bei einem vagen Wunsch („Steuerung ist clunky“) einen konkreten Vorschlag machen, was geändert wird, und nur
  fragen, was sich aus dem Code nicht klären lässt. Der Nutzer bestätigt Listen meist pauschal.
- Vorschläge, die der Nutzer schon abgelehnt hat, stehen in den Notizen. Nicht wieder anbieten.

## 1b. Der Anspruch: woran man von selbst denkt

Dieser Abschnitt ist der wichtigste. Die Abläufe weiter unten kann jedes Modell abarbeiten; der Unterschied, den der
Nutzer gelobt hat, liegt darin, **welche Lösung überhaupt in Betracht gezogen wird**. Sein Beispiel: Auf „die Sounds
klingen billig“ kam nicht „Parameter der erzeugten Töne nachstellen“, sondern „echte, gemeinfreie Aufnahmen suchen
und einbauen“. Daran hatte das Modell davor nie gedacht. Deshalb vor jeder Lösung diese Fragen stellen:

- **Gibt es das in echt?** Wenn etwas billig, künstlich oder nach Platzhalter aussieht oder klingt, zuerst prüfen,
  ob es eine echte Vorlage gibt, die man verwenden darf: Tonaufnahmen (CC0), freie 3D-Modelle, Schriften, Texturen.
  Selbst Erzeugtes ist die Rückfallebene, nicht der erste Griff. Lizenz und Quelle immer festhalten.
- **Was würde ein Mensch tun, der das Spiel liebt?** Mehrere Varianten je Klang, leichte Streuung, ein Raum mit
  eigenem Charakter statt umgefärbter Kopie, ein Bot, der Würfel einzeln festhält, damit man zusieht. Solche
  Kleinigkeiten machen den Unterschied zwischen „funktioniert“ und „cool“.
- **Ist das die Ursache oder nur die naheliegende Vermutung?** Messen, bevor repariert wird. Wenn die Messung der
  Vermutung widerspricht, gilt die Messung.
- **Was sieht der Nutzer in dem Moment wirklich?** Bild für Bild denken: Was ist in der Öffnung zu sehen, während
  man hindurchgeht? Was passiert im ersten Bild nach einem Wechsel? Übergänge sind die Stellen, an denen es hakt
  und blitzt.
- **Was ist mir beim Ansehen sonst noch aufgefallen?** Nebenbei gefundene Fehler mit beheben, wenn sie klein sind
  und zur Sache gehören (schwebende Bilderrückseite, blasses Wasser), und im Bericht nennen.
- **Was kann ich nicht beurteilen?** Hören, Spielgefühl, ein schwacher PC, das Handy. Das ausdrücklich sagen und
  den Nutzer gezielt darum bitten, statt es stillschweigend als erledigt zu melden.
- **Womit rechnet der Nutzer als Nächstes?** Wenn nach einem Schritt offensichtlich etwas fehlt (man sieht die
  Leute im Nachbarraum nicht), das als nächsten Schritt nennen, bevor er fragen muss.
- **Was verrät eine Anzeige über die nächste Runde?** Bei Royallion (4.12.2026) standen nach jeder Frage die
  seltensten Antworten — bei „genau 2 Elixier“ und danach „höchstens 3 Elixier“ war damit die beste Antwort schon
  bekannt. Lösung: Auflösung erst am Ende, verwandte Fragen nie am selben Tag. Bei jedem Spiel mit mehreren Runden
  fragen, ob ein Ergebnis die folgende Runde vorwegnimmt.
- **Sieht das Seltenste auch am prächtigsten aus?** Stufen müssen in der Darstellung genauso steigen wie im Wert. Der
  Regenbogen von Legendär wirkte edler als das schlichte Gold von Champion — die höchste Stufe braucht sichtbar mehr
  (Rahmen, Strahlen, Krone, größerer Auftritt).
- **Passt die Zahl in ihren Kasten, und bleibt die Figur über der Tafel?** Bei Royallion lief die Trophäenzahl aus ihrer
  Blase (ein schmaler Elternkasten begrenzte sie: `width: max-content` hilft), und am Handy verdeckte die Wertungstafel
  die Zahl, sobald ihr Text länger wurde. Tafeln mit wechselndem Text messen und die Szene danach rücken, statt eine
  feste Verschiebung zu wählen; im Prüfstand auch ein kleines Handy (375 × 667) und eine Runde ohne vorgegebene
  Antworten ansehen — da ist der Text am längsten.
- **Wissensfragen über echte Menschen und Zahlen:** Bei Royallion (Profis, Streamer, Turnierorte) kam alles aus einer
  Recherche mit Quelle je Eintrag, zwei getrennte Recherchen gegeneinander geprüft und drei Werte stichprobenartig an
  der Quelle nachgesehen. Zahlen, die wachsen (Follower), nur als runde Schwelle abfragen und knapp darunter mitzählen;
  was nicht öffentlich ist (Twitch-Abos), nicht abfragen, sondern dem Nutzer den Ersatz nennen. Und: Die Liste zum
  Suchen muss auch falsche Antworten enthalten, sonst verrät sie die Lösung.
- **Wissensspiele: keine Vorschläge beim Tippen.** Bei Royallion wollte der Nutzer erst Vorschläge nach zwei
  Buchstaben, eine Runde später gar keine mehr: „sonst zu einfach, man soll es aus dem Gedächtnis wissen, wie bei
  Krillion“. Eine Liste beim Tippen lässt Namen nach den ersten Buchstaben durchblättern und verrät, was es gibt. Bei
  Rate- und Wissensspielen deshalb von Anfang an: freie Eingabe, Enter oder Knopf, und das Spiel erkennt den gemeinten
  Namen (ganzer Name, Schreibweisen, Kürzel, eindeutiges ganzes Wort, kleine Tippfehler — aber kein Anfang). Nicht
  Erkanntes und Mehrdeutiges kostet keinen Versuch und nennt keine Kandidaten. Auch das ist eine Lesart, die man vor dem
  Bauen ansprechen kann: Vorschläge machen ein Spiel leichter, nicht nur bequemer.
- **Tagesspiele, die man nur einmal am Tag spielt:** gleich einen Knopf zum Neu-Spielen nur für den Betreiber
  einbauen, sonst muss jede Testrunde von Hand aus der Datenbank.
- **Falsche Versuche bei Ratespielen:** Der Nutzer erwartet „wie bei Krillion“: Eine falsche Antwort kostet nur Zeit,
  sie beendet die Frage nicht. Dabei drei Fallen: Die Frist der Frage muss beim Start festgelegt werden, sonst startet
  die Uhr nach jedem Fehlversuch neu. Das Suchfeld beim Prüfen nur `readOnly` setzen, nicht `disabled`, sonst verliert
  es den Fokus und auf dem Handy klappt die Tastatur zu. Und alles, was beim Prüfen kurz verschwindet (Zeitleiste,
  Hinweiszeilen), lässt das Feld springen; im Prüfstand nach einem Fehlversuch Fokus, Uhr und Bild prüfen.

Wenn der Nutzer etwas ausdrücklich lobt oder bemängelt, gehört das hierher: Es zeigt, welche Art Lösung er will.

## 2. Reihenfolge der Arbeit

1. **Notizen und Code lesen**, bevor irgendetwas geplant wird: die Notiz zum Spiel, dann die Dateien, die sie
   nennt. Große Dateien gezielt lesen (erst `grep` nach Funktionsnamen, dann die Abschnitte).
2. **Ursache finden, dann ändern.** Beispiel „Licht aus laggt“: Die Vermutung war zu viele Lichter. Die Messung
   zeigte ein Standbild von 2,2 Sekunden beim ersten Umschalten, weil alle Materialien neu übersetzt wurden. Ohne
   Messung wäre das Falsche repariert worden.
3. **Server zuerst, mit Tests.** Regeln, Sicht (was geheim bleibt), Bots. Erst wenn die Tests grün sind, kommt
   die Seite.
4. **Seite danach, in kleinen überprüfbaren Schritten.** Nach jedem Schritt: Lint, dann Prüfstand.
5. **Im Prüfstand ansehen**: Zahlen (Fehler, Bildlücken, Zeichenaufrufe) und Bilder. Bilder wirklich öffnen und
   anschauen. Mehrere Fehler dieser Sitzung waren nur auf dem Bild zu sehen (Balken vor der Kamera, schwebende
   Bilderrückseite, blasses Wasser, flimmernder Türrahmen).
6. **Update-Log** (`UPDATES_OFFEN.md`) in derselben Antwort ergänzen, in Nutzersprache. Einträge, die durch eine
   spätere Änderung überholt sind, umschreiben statt stehen zu lassen. Andere Sitzungen schreiben parallel in die
   Datei: vor dem Ändern neu lesen, Einträge unter die richtige Überschrift setzen.
7. **Notiz zum Spiel aktualisieren**: was jetzt gilt, welche Fallen es gab, was offen ist.
8. **Bericht**: was geht, was geprüft ist, was nicht geprüft ist, was fehlt. Siehe Abschnitt 9.

## 3. Der Prüfstand (so wird im echten Spiel getestet)

Alles liegt im Scratch-Ordner der Sitzung, nie im Projekt. Nie gegen `Backend/data/*.db` und nie auf Port 3001.

- **Attrappe**: ein kleiner Node-Server (z. B. Port 3341), der nur die Sockets des Spiels einhängt
  (`registerSpieleabendSocket(socket, io)`), ohne Datenbank. **Nach jeder Server-Änderung neu starten**, sonst
  testet man alten Code.
- **Vite**: eigene Config im Scratch-Ordner, die die Projekt-Config übernimmt und `/socket.io` und `/api` auf die
  Attrappe zeigt (z. B. Port 5340). Aus PowerShell starten, nicht aus Git Bash.
- **Puppeteer, immer headless**, mit echter Grafikkarte:
  `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`. Für Zeitmessungen zusätzlich
  `--disable-frame-rate-limit --disable-gpu-vsync`.
- **Zeigersperre** gibt es in Puppeteer nicht: per `evaluateOnNewDocument` nachstellen (`pointerLockElement` als
  Getter, `requestPointerLock`/`exitPointerLock` ersetzen, `pointerlockchange` auslösen).
- **Steuern über die Dev-Haken** der Szene (`window.__saSzene._gehe`, `_blick`, `_ort`, `_info`) und über das,
  was auf der Seite steht (Hinweis am Fadenkreuz, Knöpfe nach Text suchen). Zweite und dritte Person als
  `socket.io-client` aus Node, jede mit eigenem Token.
- **Messen, was der Nutzer spürt**: die längste Lücke zwischen zwei Bildern (`requestAnimationFrame`-Schleife, die
  das Maximum merkt) je Abschnitt. Ein Mittelwert der Bildzeit versteckt Hänger.
- **Vorher/Nachher**, wenn eine Ursache belegt werden soll: die geänderten Dateien in den Scratch-Ordner kopieren,
  die Fassung aus `git show HEAD:…` einsetzen, messen, die neue Fassung zurückkopieren. Kein `stash`, kein `reset`.
- **Während ein Prüfskript läuft, keine Projektdatei ändern**: Vite lädt die Seite sonst mitten im Test neu.
- **Am Ende aufräumen**: die eigenen Prozesse über ihre Ports beenden. Die Meldungen „failed“ der
  Hintergrundaufgaben danach sind das eigene Beenden.

## 4. Dateien ändern, ohne etwas kaputtzumachen

- Einzelne Stellen: mit dem Edit-Werkzeug.
- Viele Stellen in einer großen Datei: ein kleines Node-Skript **mit dem Write-Werkzeug in den Scratch-Ordner
  schreiben** und ausführen. Es ersetzt exakte Textstücke und bricht ab, wenn ein Stück nicht genau einmal
  vorkommt. So fällt sofort auf, wenn der Code anders aussieht als gedacht.
- **Nie Code mit Backticks oder Hochkommas per Heredoc oder `node -e` schreiben** – die Shell zerlegt ihn.
- Vor einem großen Umbau eine Kopie der Datei in den Scratch-Ordner legen.
- Nach jedem Skript: `npx eslint` auf den Ordner. Lint findet doppelte Namen und fehlende Variablen sofort.
- Kommentare im Stil der Datei: deutsch, sie erklären das Warum, besonders bei Fallen.
- **Text neben einem Symbol, das wechselt, in ein eigenes `<span>`** (`{laedt ? <Loader2/> : <Ball/>}<span>{text}</span>`).
  Lässt ein Besucher die Seite vom Browser übersetzen, ersetzt der Browser den losen Textknoten durch `<font>`, und React stürzt beim
  Austausch des Symbols ab (Blobby, 20.11.2026). `utils/uebersetzungSchutz.js` fängt den Absturz seitenweit ab, mit
  `<span>` stimmen zusätzlich Reihenfolge und Text.

## 4a. Kopfzeile der Website im Spielmenü (seit 20.11.2026)

- Im **Hauptmenü** jedes Spiels steht `components/SiteKopf.jsx` (`anmeldung="konto" navAb="lg" kompakt`),
  die Knöpfe des Spiels (Ton, Regeln, Einstellungen …) kommen als `extra` mit `KopfKnopf` hinein. **Im Spiel selbst**
  bleibt die eigene Leiste. Ein neues Spiel macht es genauso; „Website“-Knöpfe im Menü braucht es dann nicht mehr.
- Falle: Sammelregeln im CSS eines Spiels (`.gf-pixel *`, `.sr-game .font-display`, `.sr-game .rounded-md`)
  treffen auch die Kopfzeile, die im Spiel-Element steht — Pixelschrift und eckige Knöpfe im Website-Kopf.
  Solche Regeln mit `:not(.site *)` ausnehmen. Bei neuen Sammelregeln gleich mitdenken.
- Liegt das Menü `position: fixed` über der ganzen Höhe, rückt es um 57 px (Kopfzeile + Linie) nach unten.

## 5. Ein neues Spiel (Baukasten Spieleabend)

1. `Backend/spieleabend/spiele/<id>.js`: `neu`, `amZug`, `zug`, `botZug`, `ende`, `sicht(z, platz)`, `animMs`;
   bei Bedarf `tick` (Fristen) und `verlassen`. `sicht` gibt Geheimes nur dem Platz, dem es gehört; mit
   `platz = null` ist es die Zuschauersicht, die auch andere Räume bekommen.
2. In `zimmer.js` bei `SPIELE` eintragen.
3. Tests: Regeln, Sicht, alle drei Bot-Stufen (der starke muss messbar besser sein als der leichte), eine ganze
   Partie im Zimmer. Ausführen mit `node --test spieleabend/__tests__/*.test.js` (nicht jest).
4. `Frontend/.../spiele.js`: Name, Raum, `wohin`, Stühle, Farben, Kamera.
5. `scene/<id>3d.js` mit der Schnittstelle aus `vierGewinnt3d.js` (`setze`, `treffer`, `hover`, `klick`, `update`,
   `anker`, `restZeit`, `dispose`); in `SPIEL_OBJEKTE` eintragen. Am Handy gilt: erstes Tippen zeigt, zweites zieht.
6. `scene/themen.js`: das Thema des Raums (Boden, Teppich, Tapete, Farben, Deko mit Hindernissen).
7. `scene/gebaeude.js`: Der Grundriss hat sechs Plätze, alle belegt. Ein siebter Raum braucht einen neuen Platz.
8. `Zimmer.jsx`: Text der Statuszeile; `ergebnis.js`: Zeile fürs Ergebnisbild; `regal.js`: Titelbild (`COVER`).
9. Im Prüfstand: hingehen, hinsetzen, gegen Bots starten, Züge machen, Bilder ansehen.

## 6. 3D: was hier immer wieder zählt

- **Die Zahl der Lichter bestimmt den Shader.** Ändert sie sich, übersetzt three.js alle Materialien neu, und das
  Bild steht. Deshalb: in allen Räumen dieselben Lichter; Fassungen, die man später braucht (dunkel, Spiegel),
  mit `renderer.compileAsync(gruppe, camera, scene)` vorbereiten – je Gruppe, nie die ganze Szene auf einmal.
- **Der Spiegel (Reflector) zeichnet in ein Zwischenbild** und braucht dafür eine zweite Fassung jedes Materials.
  Ohne Vorbereitung: 0,6 Sekunden Standbild beim ersten Blick hinein.
- **Farben auf dem Tisch werden von der Hängelampe stark aufgehellt.** Grundfarben viel dunkler wählen, als sie
  wirken sollen, und am Bild prüfen.
- **Was unter der Decke hängt**, gehört in die Gruppe `hoch`: Sie wird ausgeblendet, wenn die Tischkamera von oben
  schaut.
- **Was an einer Wand hängt**, gehört an die Gruppe der Wand: Sie wird ausgeblendet, wenn die Kamera dahinter steht.
- **Flächen, die genau aufeinanderliegen, flimmern.** Kanten bewusst versetzen (Beispiel: Holzverkleidung endet am
  äußeren Rand des Türrahmens).
- **Nichts bündig an eine Wand bauen, hinter der ein anderer Raum liegt.** Die Stirnflächen der Dachbalken lagen
  genau in der Wand und schauten im Flur durch. Immer ein paar Zentimeter kürzer.
- **Nur zeichnen, was man sehen kann**: Nachbarräume nur, wenn ihre Öffnung im Blick liegt.
- **In der Ich-Sicht sitzt die Kamera vor dem Blob.** Regeln wie „Kamera hinter der Wand → Wand und Nachbarraum
  ausblenden“ greifen deshalb schon vor der Schwelle; ohne Vorlauf blitzt beim Durchgehen der leere Hintergrund
  auf. Solche Übergänge Bild für Bild prüfen: per `requestAnimationFrame` mitschreiben, was gezeichnet wird
  (Dev-Haken `_sicht`), und die Bilder zählen, in denen etwas fehlt.
- **Keine Kugelketten**, keine schwebende Deko, kein Glow, kein „KI-Look“ (siehe Notizen zum Design).
- **Kulisse aus vielen Teilen: verschmelzen statt einzeln zeichnen.** Alles Feste zu einer Form mit Farben an den
  Eckpunkten (ein Material, ein Zeichenaufruf), Wiederholtes wie Publikum als `InstancedMesh`. Blobby 3D bekam so
  Tribünen, rund 100 Zuschauer und Stände für drei bis vier Zeichenaufrufe mehr (`Blobby/beach/kulisse3d.js`).
- **Eine Kamera hinter der Figur reicht weiter, als man denkt.** Vor dem Aufstellen ausrechnen, wie weit sie mit
  größtem Abstand (Mausrad) hinter einen Spieler am Feldrand kommt, und dort nichts Hohes hinstellen. Die Tribüne
  stand zuerst zu nah: herausgefahren füllten ihre Stufen das halbe Bild. Den Fall als eigenes Bild prüfen.
- Nach jeder sichtbaren Änderung: Bild machen und ansehen, auch von oben.

## 6a. Innenräume in der Ich-Sicht (gelernt beim Anfang von Lights Out, 18.11.2026)

- **Ein neuer Abschnitt mit eigenen Regeln bekommt eine eigene kleine Welt** mit derselben Schnittstelle wie das
  Spiel (`play`, `whenReady`, `dispose`), statt als Sonderfall in die große Spieldatei zu wandern. So bleiben die
  vorhandenen Ebenen unberührt und der Abschnitt lässt sich allein im Prüfstand laden.
- **Foto-Materialien haben einen Charakter.** Abblätternder Putz macht aus jeder Wohnung eine Ruine. Für Bewohntes
  nur die Struktur des Fotos nehmen (`noMap`) und die Farbe selbst setzen.
- **Helle Wand und Taschenlampe vertragen sich nicht:** aus einem Meter wird das Bild weiß. Wand im mittleren Ton,
  Lampe in engen Räumen schwächer, und immer ein Bild aus nächster Nähe machen.
- **Figuren, die als Puppe erkennbar sind, nur im Gegenlicht zeigen** (reines Schwarz vor einer beleuchteten Wand)
  und die eigene Lampe in dem Moment ausfallen lassen.
- **Hände lesen sich über Proportion und Bewegung:** kurze, dicke, eng liegende Finger, die sich einzeln heben.
  Lange dünne sehen wie Stäbe aus.
- **Jeden Schreck einzeln fotografieren**, aus dem Blick, den der Spieler in dem Moment hat. Dreimal sah die Sache
  im Kopf richtig aus und auf dem Bild falsch.

- **Stockwerke nebeneinander legen, nicht übereinander.** Solange die Hindernisse flache Kästen sind, darf im
  Grundriss nichts unter etwas anderem liegen. Der Keller liegt deshalb östlich neben der Wohnung, die Treppe führt
  seitlich hinunter, und eine Funktion liefert die Bodenhöhe je Stelle. Der Spieler merkt davon nichts.
- **Was man aus einem Meter mit der Lampe ansieht, matt und sehr dunkel bauen** (Schloss, Sicherungskasten,
  Schilder). Mit normalen Farben war es im Lichtkegel weiß und nichts zu lesen. Immer ein Bild aus der Entfernung
  machen, aus der man es benutzt.
- **Hinter jeder Tür, die aufgeht, muss etwas sein.** Die Haustür im Wald hing vor einer geschlossenen Wand; das
  fiel erst auf dem Bild der offenen Tür auf. Den Ebenenwechsel an den Schritt über die Schwelle hängen, nicht an
  den Tastendruck.
- **Ruhige Abschnitte brauchen Wartezeit, in der man etwas anderes tun kann** (das Wasser wird heiß → inzwischen
  das Paket öffnen). Die Reihenfolge über das erzwingen, was als Nächstes benutzbar ist, nicht über Sperrtexte.

- **Ein Schreck, den man kommen sieht, ist keiner** (Rückmeldung des Nutzers nach dem Probespielen, sein wichtigster
  Punkt). Was dagegen hilft: kein fester Zeitpunkt; mehrere mögliche Schrecks, von denen je Durchgang einer kommt;
  nie eine Kette „sieh hierhin, dreh dich um“; eine Gestalt nur hinstellen, während sie außerhalb des Blickfelds
  liegt (Winkel zum Blick prüfen), sonst sieht man sie erscheinen; dem Spieler den Weg nicht versperren, den er
  natürlicherweise nimmt. Im Prüfstand jede Variante einzeln erzwingen und fotografieren.
- **Nicht am Schnürchen führen.** Der Hinweis auf den nächsten Schritt erscheint erst nach einer Weile ohne
  Fortschritt; dazwischen braucht es Dinge, die man ansehen kann und nicht muss, und Türen, die man selbst bedient.
- **Signaltöne für Erfolg und Musik beim Schreck mochte der Nutzer nicht.** Aufheben und Abstellen als leiser Griff
  (Aufnahme), der Schreck als Geräusch aus der Welt (Schlag gegen Holz). Ereignisse, die man in der ganzen Wohnung
  hören soll (Klopfen), brauchen einen großen Bezugsabstand, sonst sind sie zwei Zimmer weiter weg.

- **Zeigersperre kann abgelehnt werden** (kurz nach Esc, nach einem Fensterwechsel). Nie blind entpausieren: auf
  `pointerlockerror` bzw. das Ausbleiben von `pointerlockchange` reagieren und zurück in die Pause gehen, sonst steht
  der Spieler mit sichtbarem Zeiger in einem laufenden Spiel und kommt nicht mehr heraus (`lockPointer` in
  Lights Out). Einzelne riesige Mausbewegungen bei gesperrtem Zeiger verwerfen.
- **Wartezeiten mit einer zweiten Tätigkeit füllen, nicht nur verkürzen.** „Man wartet aufs Wasser und macht
  nichts“ wurde erst gut, als neben dem Topf eine zweite Reihe von Handgriffen lief (Soße). Zwei getrennte
  Zustandsreihen, die sich nur beim Anrichten treffen.
- **Fenster als echte Öffnung** mit einer kleinen unbeleuchteten Welt dahinter (Boden tiefer, Kulisse weit weg, ein
  paar Körper davor, Regen als laufende Fläche) statt eines Bilds auf der Wand. Prüfen, dass der Regen eines
  Fensters nicht durch ein Nachbarzimmer läuft.
- **Fotos im Spiel: echte gemeinfreie Aufnahme, Menschen nur klein im Gegenlicht darübermalen.** Wikimedia Commons
  lässt sich über die API durchsuchen (`generator=search`, Lizenz aus `extmetadata.LicenseShortName` filtern).

- **„Wie normaler Alltag“ heißt: nichts geschieht von allein, was man selbst täte.** Die Nachrichten liefen
  zuerst automatisch an — gewünscht war: aufs Sofa setzen, einschalten, durch die Sender blättern, bis man bei den
  Nachrichten landet. Hinsetzen zum Essen, Bissen für Bissen. Solche Handgriffe sind kein Füllstoff, sie tragen
  die Stimmung.
- **Figuren erklären einander nichts, was beide wissen.** Jonas erzählte Lena auf dem Band, was am See geschah —
  sie war dabei. Hintergrund für den Spieler gehört in das, was man findet, sieht und nebenbei hört.
- **Eine Gestalt, die man nur kurz sehen soll: unbeleuchtet schwarz mit einem einzigen farbigen Merkmal** (das
  Mädchen mit den orangen Schwimmflügeln), unter einer Lampe, und weg in dem Moment, in dem das Licht ausgeht.

## 6b. Designs aus dem Laden (gelernt bei Blobby, 18.11.2026)

- **Verkaufen, woraus die Figur besteht, nicht was man ihr aufsetzt.** Hüte und Brillen auf einer Figur ohne eigenen
  Charakter wirkten angeklebt. Stoffe (der Blob selbst), Bälle und Plätze passen, weil sie das Spiel selbst umfärben.
- **Ein Muster einmal malen, überall benutzen.** Eine Abwicklung (rundum × Höhe) dient in 3D als Textur und im
  2D-Feld als Ausschnitt im Umriss. So sieht ein Design in jeder Ansicht gleich aus (Blobby: `malen.js`).
- **Die Teamfarbe bleibt die Hauptfarbe** jedes Stoffs, sonst erkennt man die Teams nicht mehr.
- **Zufall klumpt.** Flecken und Ähnliches über ein versetztes Raster mit Streuung verteilen, nicht rein per Hash.
- **Schatten und Linien gehören zum Platz.** Brauner Schatten sieht auf Schnee schmutzig und bei Nacht heller als der
  Boden aus; weiße Feldlinien verschwinden im Schnee. Beides je Platz setzen und am Bild prüfen.
- **Bei reduzierter Bewegung steht ein Bild still.** Was sonst jede Bildschleife neu malt (Menü-Hintergrund), muss
  bei einer Änderung ausdrücklich neu gemalt werden. Der Nutzer hat reduzierte Bewegung eingeschaltet.
- **Laden-Bilder** entstehen aus den echten Zeichnern: Probe-Seite über die Vite-API aus dem Scratch-Ordner
  (Middleware liefert die Seite, `/@fs/` das Probe-Skript), Puppeteer nimmt das Canvas auf, sharp macht WebP.
- **Anfragen abfangen:** nur Pfade, die mit `/api/` oder dem Socket-Pfad beginnen. Ein Filter auf „socket“ im Pfad
  trifft auch das Modul `socket.io-client` und die Seite bleibt weiß.
- **Ein Design aus dem Laden nehmen** (4.12.2026, Blobby Volley in 2D ausgeblendet): den Artikel nie löschen, sondern
  in `Backend/laden/katalog.js` von `ARTIKEL` nach `AUSGELAUFEN` verschieben, mit `ersatz` (ein Artikel, der weiter
  verkauft wird). Wer das alte hat, besitzt den Ersatz mit (`ladenDienst.js mitErsatz`), das alte Spiel erkennt den
  Kauf weiter. Laden-Bilder neu aus dem Spiel, in dem verkauft wird: Probe-Seite mit `createBeach3D` bzw.
  `createAvatar`, Ball und Figuren per Stand setzen (Bodenhöhe 44,5), Kamera innerhalb der Glasbande.

## 6b2. Figuren-Teile und geteilte Figuren (gelernt bei den Blobs, 18.11.2026)

- **Eine Figur, mehrere Spiele.** Der Blob aus Worldflip spielt auch am Spieleabend und in Blobby 3D. Neue Teile
  (Outfit, Accessoire, Hut) gehören deshalb nach `Worldflip/scene/tracht.js` und in die Listen von
  `Worldflip/skins.js` — dann haben sie alle drei Spiele, die Anprobe im Laden und alle Auswahlen auf einmal.
  Der Server reicht nur Zahlen durch (Grenze 63 in worldflip, spieleabend und blobby gleich halten).
- **Jedes Teil von vorn UND von hinten fotografieren**, als Raster aller Teile. Fehler wie falsch gekippte Halme
  (Drehreihenfolge: erst um die Figur, dann kippen → `rotation.order = 'YXZ'`) sieht man nur von hinten.
- **Dunkle Teile vor dunklem Hintergrund prüfen** (Laden-Bild, Skin-Vorschau): dunkellila Flügel waren unsichtbar.
- **Was am Kopf sitzt, getrennt halten** (Glashelm, Stirnband): der Spieleabend macht den Körper dicker, und alles,
  was mit dem Körper mitwächst, verzerrt sonst.
- **Kamera mit Nachziehen nie mit einem Platzhalter starten.** Im Menü kam das erste Bild mit Breite 1, die Kamera
  stand hunderttausende Einheiten daneben und man sah nur Himmel. Feste Blicke ohne Dämpfung setzen und die Größe
  vor dem ersten Bild messen.
- **Ein Spiel in zwei aufteilen, ohne den Raum neu aufzubauen:** gleiche Seiten unter zwei Adressen, die Hülle sagt,
  welches Spiel läuft. Passt ein alter Link nicht zum Spiel der Partie, Adresse per `history.replaceState` umstellen —
  ein Seitenwechsel würde den Raum neu aufbauen und die Verbindung trennen.
- **Effekte, die im Ball entstehen, ohne Tiefenprüfung zeichnen**, sonst verdeckt sie der Ball in den ersten Bildern.

## 6b3. Blobs mit Skelett (gelernt beim Umbau, 20.11.2026)

- **Der Blob trägt das Skelett der Tanzfiguren** (`Worldflip/scene/blobRig.js`, Bewegungen aus
  `public/media/stream3d/people/clips.glb`). Nichts ist geskinnt: Das Skelett läuft unsichtbar mit, Körper und Kopf
  hängen an Gelenken, Arme und Beine sind je ein Schlauch durch drei Gelenke. Neue Körperteile genauso anhängen.
- **Bewegung wählt das Spiel mit `av.bewegung(name)`** (idle, walk, jog, sit, jumpStart, groove …), jedes Bild erlaubt.
  Das Schritttempo im Spieleabend (3,4 Einheiten/s) passt zum Clip `jog`, nicht zu `walk`.
- **Hände setzt das Spiel weiter direkt** (`av.hands[i].position`), der Arm zieht sich als Gummi-Arm hinterher. Die
  Ruhelage (±0,5 / 0,98 / 0,5) heißt „Arm frei“ — sie muss exakt gesetzt werden, sonst bleibt der Arm gestreckt. Die
  Hände VOR `av.update` setzen (Blobby 3D: erst `bewegeArme`, dann `figur.update`).
- **Erst als Probe, dann einbauen.** Der Umbau begann als Hülle um `createAvatar` im Prüfstand (Import per
  Vite-Plugin umgelenkt), ohne eine Projektdatei anzufassen. So ließen sich drei Fassungen in den echten Szenen
  nebeneinander zeigen, bevor etwas geändert wurde.
- **Was eine Szene jedes Bild zurücksetzt, findet man nur im Bild.** Der Spieleabend ruft `setBauch` ständig auf; das
  setzte Kopf und Hut auf ihre alten Höhen zurück, und sie hingen an der Decke.
- **Alle Outfits und Accessoires als Raster von vorn und hinten ansehen**, wenn sich der Körper ändert (Bühne mit
  `window.__neu(skin, drehung)` im Scratch-Prüfstand).
- **Kleidung an Armen und Beinen steht beim Outfit** (`tracht.js OUTFIT_GLIEDER`: Ärmel, Hose, Handschuh, Schuh mit
  Farbe, Abschnitt und Dicke). Ein neues Outfit bekommt dort einen Eintrag, sonst bleiben Arme und Beine nackt.
- **Bewegungen in zwei Dateien:** `public/media/blobs/kern.glb` (168 KB, neun Bewegungen für alle Spiele) lädt sofort,
  alles andere erst, wenn ein Spiel es mit `av.bewegung(name)` verlangt. Eine Bewegung, die jedes Spiel gleich braucht,
  in `scripts/dancerBake/blobKern.mjs` bei `KERN` eintragen und die Datei neu erzeugen.
- **Laden-Bilder der Blob-Artikel** zeigen Hüte als Nahaufnahme einer Figur, Outfits und Accessoires als Paar von vorn
  und hinten, Muster als Paar in zwei Farben, alle auf `#2c2238` in 800×600.

## 6b4. Blobby 3D: Spielseite und Abstimmung (gelernt am 20.11.2026)

- **Spielgefühl stellt der Nutzer selbst ein.** Statt Schlagwerte zu raten, bekam die Übung gegen den Bot eine
  Sandbox (`sim.js TUNE`, `setTune`, Worker-Nachricht `tune`, Regler im Pausenmenü). Die echte Partie nimmt immer die
  Vorgaben. Nennt der Nutzer Werte, kommen sie in die Konstanten oben in `sim.js`.
- **Kamera-Sprünge bei gefangener Maus** sind einzelne Riesen-Mausereignisse des Browsers. In `onMove` das erste
  Ereignis nach dem Fangen und Ausreißer weit über dem Schnitt verwerfen; rohe Mausdaten anfordern
  (`requestPointerLock({ unadjustedMovement: true })`, mit Rückfall).
- **Was im Vollbild zu sehen sein soll, gehört in das Element, das ins Vollbild geht.** Die Siegermeldung stand im
  Raum außerhalb des Spielfelds und fehlte deshalb. Das Schlussbild liegt jetzt in `BeachGame.jsx`.
- **Schlussbild auch ohne Spielstand zeichnen** (Seite nach dem Ende neu geladen): sonst bleibt das Bild leer.
- **Die Spielseite allein im Prüfstand:** Scratch `spielProbe.jsx` hängt `BeachGame` mit einer Socket-Attrappe ein
  (Übung oder fertige Partie); der Prüf-Vite muss die Seite durch `server.transformIndexHtml` schicken, sonst lehnt
  das React-Plugin die JSX-Datei ab. Das Hauptmenü lässt sich direkt über den Prüf-Vite fotografieren.
- **Titelbilder der Übersichten sind seit 4.12.2026 Aufnahmen aus dem Spiel mit dem Schriftzug des Spiels** (vorher
  Bilder aus der Bild-KI — der Nutzer wollte genau diesen Look nicht). Hintergrund ohne Bedienleisten:
  `vorschaubilder.cjs <id> --hintergrund` (nur die `<canvas>`-Grafik bleibt sichtbar; was im Spielbild selbst steckt,
  wie die Minikarte von adVentures, nimmt die Aufnahme dort heraus), Partykeller über `dreh.cjs bilder <id> --quer`.
  Danach `node scripts/titelbilder.cjs <id>`. Schriftzug = der aus dem Spielmenü (Tabelle STILE im Skript).

## 6b5. Auswahl und Ausbau in einem Lauf (gelernt bei adVentures, 20.11.2026)

- **„Alles ist sofort ausgebaut“ misst man am Ausbau, nicht an Siegen.** Ein unverwundbarer Bot läuft drei Zyklen und
  schreibt an jedem Finale auf, wie viel noch auszubauen wäre (Scratch-Skript, importiert die Engine per Datei-Adresse).
  Vorher/Nachher über eine Kopie von `engine/` und `data/` im Scratch-Ordner, in der die Neuerung abgeschaltet ist.
- **Entscheidungen entstehen aus „mehr Vorrat als Plätze“ und aus Karten mit Preis**, nicht aus mehr Stufen derselben
  Sache. Karten sagen, wozu sie führen (welches Talent welche Waffe entwickelt).
- **Neue Waffen zuerst als einzige Waffe prüfen.** Drei von vier frühen Bot-Toden hatten eine neue Waffe als erste
  Wahl; die ersten Stufen waren zu schwach, obwohl die Höchststufe passte.
- **Optik eines Bosses über den eigenen Zufall (`g.fxRng`) erzeugen**, nie über `g.rng` — sonst verschiebt sich der
  Lauf je Seed und jede Messung davor ist wertlos.
- **Ein Boss, der einfliegt, hängt in der stehenden Aufstellung im Himmel** (nur der Schatten ist da). Im Prüfstand
  die Flughöhe nullen, bevor man fotografiert.

## 6c. Gelieferte Bilder einbauen (gelernt bei der Farm, 18.11.2026)

- **Erst ansehen, was wirklich geliefert wurde.** „Transparent“ kann ein eingebranntes Schachbrett sein, ein Bild kann
  vier Figuren tragen, um manche Figuren liegt ein heller Leuchthof. Das Werkzeug
  `Frontend/src/pages/GardenGame/tools/lieferung.cjs` kann alle drei Fälle.
- **Das Grau des Schachbretts am Bildrand messen**, nicht annehmen: jeder Bogen hatte ein anderes.
- **Quellen gehören nicht nach `public/`** (dort werden sie ausgeliefert). Verschieben nach
  `Frontend/garden-art-vorschau/lieferung/`, nie löschen, und dem Nutzer sagen, wo sie jetzt liegen.
- **Auf das Raster des Spiels rechnen** (Zielhöhe in Rasterpunkten, Durchsicht hart, Palette), sonst sieht das Neue
  schärfer oder weicher aus als das Vorhandene. Immer einen Bogen neben vorhandenen Figuren ansehen.
- **Code mit Hochkommas nie per Heredoc schreiben** — auch nicht mit `'EOF'`: die Hülle des Werkzeugs bricht daran.
  Dateien mit dem Write-Werkzeug anlegen.

## 6d. Bögen mit vielen frei verteilten Stücken (gelernt bei den Deko-Paketen, 18.11.2026)

- Werkzeug: `Frontend/src/pages/GardenGame/tools/dekoPakete.cjs` (`teile` zeigt, was übrig bleibt; `pruefen` legt die
  Stücke je Thema auf Wiese; `schreiben` schreibt Spiel- und Laden-Bilder). Die Stückliste steht in
  `tools/dekoPaketeListe.cjs`.
- **Erst automatisch zerlegen, dann nur noch benennen.** Große zusammenhängende Teile sind die Stücke, lose kleine
  Teile (Funken, Blätter) gehören zum nächsten. Von Hand bleibt: Namen, Größe, was zusammengehört (Pilzgruppe) und
  was ein Nachbar ist, der in den Rahmen ragt (`ohne`).
- **Schein um leuchtende Stücke abtragen** (hell und wenig farbig, vom Rand her) — auf der Wiese sähe er wie ein
  Schmutzrand aus. Kleine graue Krümel (Rauchfetzen) fallen weg.
- **Helle Innenflächen sind kein Hintergrund** (21.11.2026). Laternenglas, Kristallspitzen, Perlen und Sterne im Laub
  wurden als „eingeschlossenes Weiß“ herausgeschnitten und fehlten als Loch. `dekoPakete.cjs loecher <ordner>` zeigt
  alle Verdachtsfälle im Vorher/Nachher samt Punkt; was zum Stück gehört, kommt als `fuelle: [[x, y]]` in die Liste.
  Jede Stelle einzeln ansehen: Spinnweben und Lücken zwischen Ranken werden gefüllt zu weißen Klecksen.
- **Bessert der Nutzer ein Stück von Hand nach** (freigestellte Datei im Spielordner), nicht seine Datei einbauen: Sie
  ist weichgezeichnet und beim nächsten `schreiben` wieder überschrieben. Mit dem Zuschnitt vergleichen, was er entfernt
  oder gefüllt hat, das als `weg` (Krümel entfernen, Rahmen bleibt — sonst steht das Stück im Spiel größer da) oder
  `fuelle` in die Liste eintragen, neu schneiden, seine Datei nach `lieferung/deko/korrektur-<datum>/` verschieben.
- **Schuppen und Briefkästen zu einem Paket** (21.11.2026): `tools/paketGebaeude.cjs` schneidet sie aus Bögen in
  `lieferung/gebaeude/`. Anschlussstellen eines neuen Looks: `core/reskins.js` (mit `laden: <Artikel>`, dann schaltet
  der Besitz des Pakets ihn frei, auch rückwirkend), `ui/reskins.js` bzw. `Renderer.js MAILBOX_RESKIN_BILD`, die
  Türmaße in `engine/hausTuer.js` (am Bild ausmessen und als Umriss über das Bild legen), der Text im Laden-Katalog.
  Das automatische Füllen von Löchern nur sehr streng einsetzen: Fischernetz, Seegras und Spinnweben wurden sonst weiß.
  Blasse Figuren neben dem Stück (Geister) überstehen das Freistellen nur als Krümel — ganz weglassen.
- **Neue Katalogbilder nicht für alle vorab laden.** Die Farm lädt beim Start jedes Bild des Deko-Katalogs; 145 neue
  Stücke wären knapp 3 MB für jeden Spieler. Paket-Stücke sind davon ausgenommen und laden erst bei Bedarf.
- Quellen gehören nach `Frontend/garden-art-vorschau/lieferung/` (nicht ausgeliefert), nicht nach `public/`.

## 6e. Einzelne Fenster und Räume ohne Server ansehen (gelernt bei der Farm, 21.11.2026)

- **Probe-Seite statt ganzem Spiel:** Ein Prüf-Vite aus dem Scratch-Ordner (Projekt-Config per `mergeConfig`, dazu eine
  Middleware für `/__probe.html`) lädt ein Probe-Skript über `/@fs/…`. Das Skript hängt je nach `?ansicht=` ein einzelnes
  Bauteil mit erfundenen Daten ein (Haus von innen, Aquarium-Fenster, Rucksack, Briefkasten, Erntefest). Ohne JSX
  schreiben (`React.createElement`), dann braucht die Datei keine Sonderbehandlung. So entstanden zwölf Bilder in
  Minuten, ohne Backend und ohne Spielstand.
- **Das erste Bild entscheidet über Maße.** Das Aquarium war zuerst 46 × 22 Punkte: acht Fische wurden zu einem Knäuel.
  Erst das Bild zeigte es; danach größeres Becken, kleinere Fische, gleichmäßige Startplätze (Goldener Schnitt statt
  Zufall — verteilt auch zwei Fische ordentlich).
- **Varianten durch Umfärben des fertigen Pixelbilds**, nicht durch neue Farbsätze je Art (`ui/fische.js
  faerbeVariante`): Helligkeit bleibt, Farbe wechselt. Einen Verlauf über die Länge DIESES Bilds legen, nicht über die
  ganze Fläche — sonst sieht ein kurzer Fisch nur zwei Farben.
- **Neue Zahlen für ein laufendes Ereignis an dessen Kennung hängen** (Erntefest: `ERSTES_NEUES_FEST`). Wer mitten im
  Fest die Schwellen hebt, nimmt Spielern ihre erreichte Stufe und macht noch nicht abgeholte Belohnungen kleiner.
- **Was Plätze belegt, an EINER Stelle zählen** (`core/rucksack.js`). Vorher stand dieselbe Rechnung an fünf Stellen;
  beim Dazuzählen der Fische wäre eine davon vergessen worden.
- **Änder-Skripte in zwei Phasen:** erst alle Ersetzungen im Speicher rechnen, dann schreiben. Bricht eine Ersetzung ab,
  ist sonst die Hälfte der Dateien schon geändert und der zweite Lauf findet seine Stellen nicht mehr.
- **Entwürfe mit eigenen Bauteilen im Scratch-Ordner brauchen ein eigenes CSS** (gelernt bei den Meisterschafts-Entwürfen,
  4.12.2026). Tailwind 4 sucht Klassen nur im Projekt; Klassen, die nur in Scratch-Dateien stehen, fehlen sonst im Bild.
  Lösung: eine `probe.css` im Scratch mit `@import "C:/…/Frontend/src/index.css";` (absoluter Pfad, `/src/…` kann
  Tailwinds `@import` nicht auflösen), dazu `@import` von `ui/menu/theme.css` und `@source "./";`. Die Probe-Seite
  lädt nur diese Datei. JSX in Scratch-Dateien geht dann auch, solange `resolve.dedupe: ["react", "react-dom"]` gesetzt ist.
- **Git Bash verbiegt Argumente, die mit `/` beginnen** (`/datenschutz` → `C:/Program Files/Git/datenschutz`). Für
  Prüfskripte mit Pfaden `MSYS_NO_PATHCONV=1` davorsetzen.

- **Ein Raum, der breiter wird als das Bild: Ansicht mitfahren lassen, Koordinaten nicht teilen** (Haus-Anbau, 22.11.2026).
  Der Anbau ist dieselbe Fläche mit größerem x; so blieben Mitspieler, Standortmeldung und Klickziele unverändert. Die
  Kamera auf ganze Bildschirmpunkte runden, Schilder über Möbeln aus der Bildschleife setzen (nicht aus React-Zustand).
  Dev-Haken `window.__hausStart = { x, y }` stellt die Figur im Prüfstand an eine Stelle.
- **Was durch eine Öffnung führt, gegen die Möbel daneben prüfen.** Der Durchgang lag zuerst auf Höhe des Betts, das
  ihn halb verdeckte — erst das Bild aus der Tür heraus zeigte es.
- **Ersetzt etwas Neues etwas Gekauftes, bekommt der Besitzer das Neue geschenkt** (Vitrine → Anbau + Altäre,
  `migrations/schauplaetze.js`), und der alte Kaufweg wird auch an der Schnittstelle gesperrt, nicht nur im Regal.

- **Listen, die als Eigenschaft in einen Raum gehen, mit useMemo festhalten.** Eine bei jedem Rendern neu gebaute
  Möbelliste baute das Haus bei jedem Rendern neu auf und ließ ein getragenes Möbel fallen (22.11.2026).
- **Von selbst gesetzte Dinge strenger prüfen als von Hand gesetzte.** Neue Möbel standen zuerst vor Kiste und Inkubator
  (die Standflächen überschnitten sich nicht, die Bilder schon). Der erste Platz darf nichts verdecken; von Hand darf man.
- **Abläufe mit mehreren Klicks als Skript durchspielen** (aufnehmen, schieben, abstellen, Esc) und mitschreiben, was
  gespeichert würde — ein Standbild zeigt nicht, ob der zweite Klick ankommt.

## 6f. Ein Raum mit eigener Technik: der Partykeller (gelernt am 22.11.2026)

Der Partykeller war einen halben Tag lang ein Anbau im Spieleabend-Haus und ist seitdem ein eigenes Spiel
(`pages/Partykeller`, `Backend/partykeller`). Die Punkte zum Anbau gelten weiter für den Fall, dass das Haus wieder
wächst; `ANBAUTEN` gibt es dort nicht mehr.

- **„Größer und mehr Möbel“ hieß: eigenes Spiel statt größerer Raum im Haus.** Die Räume des Hauses sind fest 16 × 16
  und auf sechs Leute begrenzt. Eine eigene, schlanke Szene (Saal, Technik, Laufen, Kamera in vier Dateien) war
  schneller gebaut und geprüft als ein Umbau der großen Zimmer-Szene, und Pult-Regeln, Fenster und Musik ließen sich
  unverändert mitnehmen, weil sie als eigene Dateien mit reinen Funktionen bzw. Bauteilen vorlagen.
- **Änderungen als Listen von Ersetzungen aufbewahren** (Plan-Dateien im Scratch): Damit ließ sich der Anbau
  Stelle für Stelle wieder herausnehmen (Ersetzungen rückwärts anwenden), ohne `git checkout` auf Dateien, in denen
  andere Arbeit steckt.
- **Ein neues Spiel einhängen:** App.jsx, navigation.js + navigationEnTexte.js, uebersichtLook.js (Farbe und Liste),
  schnellsuche.js, beide SPIELE-Listen, ogMeta.js, Vorschaubild, Titelbild (`scripts/titelbilder.cjs`, s. o.).

- **Kein Platz mehr am Flur → Anbau an einem Raum.** `scene/gebaeude.js ANBAUTEN` hängt einen Ort an die Seitenwand
  eines Raums (Partykeller an der Kneipe); Lage und Drehung rechnet die Datei selbst aus. Prüfen, dass er keinen
  anderen Raum überlappt (der Test `gebaeude.test.js` tut es — die erste Lage tat es um 2,5 Einheiten).
- **Zwei Öffnungen hintereinander zeigen den leeren Hintergrund**, wenn der Raum dahinter nicht gezeichnet wird. Die
  Sicht-Regel (`schnitt`) zeichnet deshalb den Anbau mit, sobald sein Eltern-Raum zu sehen ist, und umgekehrt den Flur.
- **Räume ohne Tisch** tragen `ohneTisch` (Flur, Partykeller) — danach fragen, nicht nach `flur`. Im Server steht ihr
  Zustand neben den Tischen (`room.party`), die Regeln in einer eigenen Datei mit reinen Funktionen (`party.js`).
- **Was sich oft ändert, als eigenes kleines Ereignis schicken** (`sa:party`) und mit einer Zählnummer (`rev`)
  versehen; im Zimmerstand steht es zusätzlich für alle, die später kommen. Der Browser nimmt den Stand mit der
  höheren Nummer. So setzt ein Regler nicht bei jedem Zug alle Figuren auf ältere Positionen zurück.
- **Gemeinsame Musik: der Server merkt sich nur „welches Video seit wann“** (Serverzeit, bei Pause die Stelle). Jeder
  Browser rechnet seine Stelle aus und spult nach, wenn er mehr als 1,5 s abweicht. Titel und Ende meldet der Browser.
  Im Prüfstand über `YT.get(iframe.id).getCurrentTime()` gegen die Sollstelle messen (lag bei 0,1–0,2 s).
- **Fremde Inhalte (YouTube) erst nach einem Klick laden** und die Erlaubnis merken; Player von
  `youtube-nocookie.com`, das Video bleibt sichtbar. Der Ton lässt sich nicht auswerten — der Takt der Lichter kommt
  deshalb aus einem Tempo-Regler mit „Takt tippen“ und hängt an der Serverzeit, damit alle dasselbe sehen.
- **Nebel additiv und in der Farbe des Lichts malen.** Als graue, normal gemischte Schwaden lag er wie Milchglas über
  dem ganzen Bild, im dunklen Raum sogar heller als alles andere. Additiv mit geringer Helligkeit zeigt er nur das
  Licht, das auf ihn fällt. Dichte am Bild bei 30 %, 55 % und 85 % ansehen.
- **Keine neuen Lichter für einen besonderen Raum.** Die Party färbt und dimmt die Lampen, die jeder Raum hat
  (`party.licht` wird aus `raum.update` gerufen); Kegel, Laser, Tanzboden, LED-Wand und Kugelpunkte leuchten selbst.
- **`lookAt` will Weltkoordinaten.** Der Raum steht verschoben und gedreht im Haus: Ziele erst mit
  `gruppe.localToWorld` umrechnen. Für Instanzen ohne Eltern-Objekt bleiben es Raumkoordinaten.
- **Der Wegfinder kennt nur den Spieltisch.** Möbel quer im Weg (Pult) brauchen `umgehen: true` am Rechteck, sonst
  bleibt man beim Klick-Laufen davor hängen — und kommt von dahinter nicht mehr weg. Immer Hin- UND Rückweg prüfen.
- **Blitzlicht: höchstens 5 Blitze je Sekunde, Standard aus**, dazu eine eigene Einstellung „dämpfen“ (bei
  „Bewegung reduzieren“ von Anfang an) und ein Hinweis beim ersten Betreten.
- **Ein Fenster, das per E oder Klick aufgeht, muss die gefangene Maus freigeben** (`setPause` ruft `mausFrei`). Beim
  Pult fehlte das: kein Zeiger, die Maus drehte weiter die Kamera. Der Prüfstand zeigt so etwas nicht, weil Puppeteer
  keine Zeigersperre kennt — bei jedem neuen Fenster die Sperre nachstellen (Abschnitt 3) oder es dem Nutzer sagen.
- **Esc mit offenem Fenster:** Die Szene öffnet bei Esc das Menü. Jedes weitere Fenster (Pult) muss das abfangen
  (`cb.current.menue`), sonst liegen zwei Fenster übereinander. Im Prüfstand Esc drücken, wenn der Fokus NICHT im
  Fenster liegt.

### Partykeller, Runde „Hardtech“ (gelernt am 22.11.2026)

- **„Hoppeln“ anderer Figuren = hinrennen und warten.** Positionen kommen zehnmal je Sekunde. Wer schneller zum
  gemeldeten Punkt läuft, als die Figur wirklich geht, steht die halbe Zeit — und die Bewegung wechselt zehnmal je
  Sekunde zwischen Laufen und Stehen. Richtig: aus dem Abstand zweier Meldungen das Tempo schätzen, in diesem Tempo
  hinterherlaufen und „geht“ über die Lücke zwischen zwei Meldungen hinweg halten. Blickrichtung wie gemeldet, nicht
  in Laufrichtung. Messen: im Prüfstand je Bild `geht` und x mitschreiben (`_figuren()`), Wechsel und Tempo zählen.
- **Ein Stand, der über React kommt, ist älter als Nachrichten, die direkt in die Szene gehen.** Der Saalstand
  überschrieb frischere Positionen (Figuren standen wieder am Eingang). Positionen aus dem Saalstand nur nehmen, wenn
  es keine frischere gibt; Positionen für Figuren, die es noch nicht gibt, aufheben.
- **Zwei YouTube-Player für echte Übergänge.** Der Server kündigt den Wechsel an (`wechsel { ab, um, ziel }`, das Ziel
  hat schon Nummer und Startzeit, 1,5 s Vorlauf zum Laden); jeder Browser hält das neue Lied am Anfang bereit, startet
  es zur Zeit und blendet mit Kosinus/Sinus über. Nach dem Wechsel läuft dasselbe Deck weiter — kein Neuladen.
  „Gleich zu Ende“ meldet der Browser (er kennt die Länge), der Server glaubt es erst nach 20 s Spielzeit.
- **Mehrere Player: beim Verteilen ALLE fragen, nicht nur die fertigen.** Der erste Player wird schon mit dem
  laufenden Lied angelegt; wurde der zweite zufällig früher fertig, bekam er dasselbe Lied noch einmal, und beide
  liefen leicht versetzt (vom Nutzer als „manchmal doppelt“ gemeldet, etwa jeder vierte Start). Solche
  Reihenfolge-Fehler stellt man nach, indem man `onReady` des ersten Players im Prüf-Browser künstlich verzögert.
- **Zum Prüfen einbettbare Lieder nehmen** (NCS, z. B. `K4DyBUG242c`, `TW9d8vYrVFQ`). Viele bekannte Videos darf man
  nicht einbetten: Der Player bleibt im Zustand −1, der DJ-Browser meldet nach 6 s „Ende“ — sieht aus wie ein Fehler
  im eigenen Code. Browser mit `--mute-audio` starten; `YT.get(iframe.id)` liefert Zustand, Lautstärke, Stelle.
- **Der Takt muss zu dem passen, was man hört.** Jeder Browser liegt ein paar Zehntel neben der Sollstelle. Den
  Abstand am Player messen (größter der letzten Werte — der Player meldet seine Stelle verspätet) und in den Takt
  einrechnen; getippt wird nach Gehör, also zählt beim Tippen dieselbe Korrektur. Der Anker (`taktAb`) wandert beim
  Spulen und Pausieren mit dem Lied mit.
- **Additiver Nebel mit hellen Farben wird eine weiße Wand.** Farbe vor dem Abdunkeln auf die Helligkeit einer satten
  Farbe bringen (Summe der Kanäle begrenzen), dann erst mit Dichte und Schlag malnehmen. Bei 100 % mit Weiß prüfen.
- **Viele Teilchen in einem Zeichenaufruf:** `THREE.Points` mit eigener Größe und Farbe je Punkt (`baueWolke` in
  `technik.js`); die Größe in Bildpunkten braucht Bildhöhe und Blickwinkel als Uniform. Flammen und CO₂ zusammen
  kosten zwei Zeichenaufrufe.
- **Auf Schläge geeichte Tänze** (`StreamScenes/raveMoves.js`) laufen auch auf dem Blob-Skelett: `ladeBlobRave()` in
  `blobRig.js` errechnet sie einmal, `av.bewegung(name, { bpm, takt })` setzt sie genau auf den Schlag. Den Versatz
  je Figur in ganzen Schlägen wählen, sonst tanzt sie neben dem Takt.
- **Ein Kasten mit Breite 0 als Elternteil** (das Rad) macht aus `max-width: 100%` eine Breite von 0 — der Grund des
  Umschalters verschwand. `width: max-content; max-width: none`.
- **Änder-Skripte nie per Heredoc**, auch wenn nur ein einzelnes Hochkomma im Kommentar steht — wieder passiert.

### Partykeller, Runde „Bar und Menü“ (gelernt am 22.11.2026)

- **Zustand, der abklingt, ohne Zeitgeber:** Der Server merkt sich „Stufe seit wann“ (Rausch), Browser und Server
  rechnen mit derselben Formel nach (`rausch.js` / `keller.js rauschJetzt`). Kein Tick, kein Nachsenden, wer später
  kommt, sieht den Stand im Saalstand.
- **Zustände je Person nicht an die Figur hängen**, wenn die Figur neu gebaut werden kann (Umziehen): eigene Listen
  nach ID (`rauschVon`, `tabletVon`, `trinkt`).
- **Requisiten in der Hand** (Glas, Tablet): Hände vor `av.update` setzen, danach exakt in die Ruhelage zurück
  (`HAND_RUHE` aus blobRig.js). Das Glas hängt an der Hand, das Tablet am Blob selbst (`hand.parent`).
- **Jede Haltung von vorn fotografieren.** Von hinten sah alles richtig aus; von vorn zeigte der Schirm des Tablets
  vom Halter weg und das Glas saß am Auge statt am Mund. Dafür die Kamera drei Meter vor eine Bot-Figur stellen.
- **Ein Menü, das auf eine Taste auf- und zugeht:** Die Szene hört die Taste nur, solange sie nicht pausiert ist; das
  Menü schließt sich mit derselben Taste selbst (außer in Eingabefeldern). Hören beide gleichzeitig, geht es sofort
  wieder auf.
- **Mausrad-Zoom:** ein Abstand statt zweier Ansichten — 0 ist die Ich-Sicht, darunter liegt eine Schwelle, ab der
  hineingezoomt wird. Beim Herausfahren aus der Ich-Sicht die Kamera nah an der Figur starten, sonst springt sie.
- **Listen am Konto brauchen Zeitstempel und gemerkte Löschungen.** „Beide Listen vereinigen“ holt alles zurück, was
  man auf einem Gerät gelöscht hat. Je Eintrag „zuletzt gesetzt“ (`t`), dazu „gelöscht um“ (`weg`); beim
  Zusammenführen gewinnt je Eintrag das Neuere (`Partykeller/kontoStand.js`). Ein leerer Browser meldet `null`, dann
  wird der Konto-Stand einfach übernommen.
- **Konto im Prüfstand ohne Datenbank:** Für ein Spiel, das nur seinen Stand ablegt, reicht eine Attrappe mit
  `/api/konto/ich` und `/api/konto/stand/:spiel` (Versionszähler, 409 bei Konflikt). Zwei „Geräte“ sind zwei
  `browser.createBrowserContext()`.
- **Der Nutzer will die Kamera von hinten fest an der Figur**, ohne weiches Nachziehen („schwenkt so delayed mit“).
  Weich bleibt nur der Abstand beim Zoomen. Und: Selbstverständliches (WASD, Rennen, E) gehört nicht in die Hinweiszeile.
- **Rechtstexte:** neuer Dienst → beide Sprachfassungen im selben Zug, gleiche Zahl an Artikel-Verweisen (der Test
  `Legal` vergleicht sie), Stand-Datum in `config/legal.js` in beiden Sprachen.

### Partykeller, Leuchtstäbe (gelernt am 22.11.2026)

- **Was man in der Hand hält, sieht man in der Ich-Sicht selbst nicht** — die eigene Figur ist dort ausgeblendet. Dafür
  eigene Teile an die Kamera hängen (`scene.add(camera)`, ohne Tiefenprüfung). So nah vor der Kamera wirkt alles
  riesig: Die Stäbe füllten in voller Größe das halbe Bild; auf knapp die Hälfte verkleinert und an den Rand gerückt.
- **Ein Teil an der Hand hat keine Richtung**, die Hand ist eine Kugel ohne Drehung. Die Richtung aus „Schulter → Hand“
  nehmen und kräftig nach oben ziehen; ohne das zeigt es bei hängenden Armen nach vorn und verschwindet hinter der Hand.
  Nach `av.update` setzen (erst dann steht die Hand dort, wo der Tanz sie hinführt) und weich nachführen.
- **Mehrere Felder in einer Statusmeldung einzeln behandeln**: Was fehlt, bleibt, wie es war (`pk:status { tablet?, stab? }`).
  Sonst nimmt die Meldung „Stäbe an“ das Tablet aus der Hand.

### Partykeller, Ausbauplan Runde 1 (gelernt am 23.11.2026)

Der Plan für alle weiteren Runden steht in `docs/partykeller/PLAN.md` (Kästchen abhaken, Entscheidungen des Nutzers).

- **Auch der Tanz gehört in eine Liste je Person, nicht an die Figur** (`tanzVon`). Die Meldung „X tanzt“ kam an,
  bevor React die Figur von X gebaut hatte, und ging verloren; beim Umziehen (Figur neu) ebenso. Was über die Zeit
  gilt, zusätzlich im Saalstand führen (`person.tanz`), damit Spätere es sehen.
- **Eine YouTube-Playlist ohne Schlüssel lesen:** einen Player außerhalb des Bilds mit
  `playerVars: { listType: "playlist", list }` anlegen und `getPlaylist()` fragen, bis die Liste da ist
  (`Partykeller/youtube.js holePlaylist`; gemessen 0,3–0,6 s, höchstens 200 Lieder). Geht auch mit „Mix“-Listen (RD…).
  Zum Prüfen: `PLRBp0Fe2GpgnIh0AiYKh7o7HnYAej-5ph` (NCS, 200 Lieder).
- **Viele Einträge ohne Titel: nacheinander nachschlagen**, nicht alle auf einmal — sonst gehen hundert Abrufe und
  hundert Meldungen an den Saal im selben Augenblick hinaus.
- **Ordner als Feld am Eintrag statt als eigene Liste**, wenn die Sammlung zwischen Geräten zusammengeführt wird: Der
  Ordner reist mit dem Eintrag, „das Neuere gewinnt“ gilt unverändert, und es braucht keine zweite Abgleich-Regel.
  Preis: Es gibt keine leeren Ordner.
- **Kamera vor der Figur braucht einen Ausweg an der Wand.** Nur begrenzen heißt: Sie klebt im Gesicht. Erst näher
  heran, dann schräg von der Seite (`VORN_WINKEL`, `VORN_NAEHER`). Und was in der Bildmitte liegt (Fadenkreuz, E),
  in dieser Ansicht abschalten.
- **Änder-Skripte mit dem Write-Werkzeug schreiben, auch die Listen.** Per Heredoc ging wieder ein Rückstrich
  verloren (`\s` wurde zu `s`) — gemerkt hat es erst der Test.

### Partykeller, Ausbauplan Runde 2: Bar und Sofa (gelernt am 23.11.2026)

- **Was am Kopf hängen soll, braucht den Kopf.** Die Figur gibt ihn jetzt heraus (`av.kopf`, `av.augen` in
  `Worldflip/scene/avatars.js`): Wangen, Nase und Bemalung hängen als Kinder am Kopf-Mesh und gehen mit jeder
  Bewegung mit. Die Augen setzt `update()` jedes Bild neu — müde oder geschlossene Augen danach setzen.
- **Bemalung als Kugelkappe mit gemaltem Bild** (`scene/barDinge.js baueBemalung`): eine Kappe knapp über der Kopfhaut,
  darauf ein Canvas. Wo die Augen im Bild liegen, steht im Kommentar dort — neue Motive daran ausrichten.
- **Wer schläft, legt den Kopf in den Nacken.** Mit hängendem Kopf zeigte das Gesicht zum Boden, und wer davor stand,
  sah von der Bemalung nichts. Jede Haltung aus dem Blick dessen prüfen, der etwas mit ihr tun soll.
- **Was am Boden liegt, braucht die Höhe des Bodens dort.** Die Kacheln der Tanzfläche liegen 5 cm über dem Estrich;
  die Pfütze lag darunter und war unsichtbar. Erst das Bild zeigte es (die Zahlen stimmten alle).
- **Je Hand merken, ob sie gesetzt war** (`f.reAn`, `f.liAn`), nicht ein Merker für beide: Glas rechts und Chips
  links wechseln unabhängig, und jede Hand muss einzeln exakt in die Ruhelage zurück.
- **Ein Ereignis mit Vorlauf trägt seine Startzeit** (`pk:kotzen { ab }`): Der Server schickt es gleich beim Schluck,
  alle fangen zur selben Serverzeit an; die Bahn der Tropfen folgt nur aus der Zeit seit `ab` — nichts wird mitgeschrieben.
- **Zufall, der erst nach dem Aufbau fest sein soll:** Ein fester Zufallswert im Test baute wieder zwei Säle mit
  demselben Code. Den festen Wert erst einschalten, wenn die Säle stehen.
- **Kamera von vorn gegen die Möbel prüfen, nicht nur gegen die Wände** (`sichtFrei`): An der Bar stand sie hinter
  dem Tresen im Barkeeper. Und im Sitzen zählt die Richtung der Figur, nicht die Blickrichtung.
- **Prüfbilder ohne Statisten im Weg:** Zwei Bilder zeigten nur den Hinterkopf eines Bots. Bots vor dem Bild wegstellen.

### Partykeller, Ausbauplan Runde 3: Party-Sachen (gelernt am 24.11.2026)

- **Teile nur für ein Spiel: eigene Liste, eigene Datei, an die Figur gehängt** (`Partykeller/teile.js`,
  `scene/partyTeile.js`). Die Figur gibt dafür Körper, Hut und Outfit heraus (`av.rumpf`, `av.hut`,
  `av.outfitTeile`); die Listen in `Worldflip/skins.js` bleiben unberührt, die anderen Spiele merken nichts.
  Der Server reicht je Platz nur eine Nummer durch und prüft die Höchstzahl (`TEILE` an beiden Stellen gleich).
- **Ein Satz Teile = ein Bauauftrag.** Ändert sich der Satz (oder die Figur nach dem Umziehen), wird alles abgeräumt
  und neu gebaut; was dabei ausgeblendet wurde (Hut, Outfit), stellt `dispose` wieder her. Im Prüfstand zählen, ob
  die Zahl der Geometrien nach An- und Ausziehen wieder dieselbe ist (war sie: 779 → 779).
- **Rosa im bunten Saallicht ist grau.** Das Kostüm bekam etwas Eigenleuchten in seiner Farbe; Brillen und
  Knicklichter leuchten ganz selbst. Jede Farbe im Saal ansehen, nicht nur im Kopf.
- **Was den ganzen Blob umhüllt, endet am Hals.** Der erste Schaft des Kostüms schloss den Kopf mit ein — das
  Gesicht war weg und die Brille schwebte auf der Hülle. Der Kopf schaut jetzt heraus und trägt die Spitze als Haube.
- **Ein neuer errechneter Tanz** ist eine Pose-Funktion in `StreamScenes/raveMoves.js` (Schlag → Hüfte, Rumpf,
  Kopf, Hände, Füße). Soll ihn nur ein Spiel auf Wunsch bekommen, in `NUR_AUF_WUNSCH` eintragen — sonst wählen
  ihn die Tanzlisten der Stream-Szenen von selbst.
- **Bots brauchen Zeit bis an ihren Platz.** Das erste Bild zeigte nur eine Brille bildfüllend: Die Bots standen
  noch am Eingang, wo auch die Kamera stand. Vor dem ersten Bild einer Aufstellung ein paar Sekunden warten.
- **Balken, der immer zur Kamera zeigt:** `lookAt(camera.position)` jedes Bild, ohne Tiefenprüfung, mit hoher
  Zeichenreihenfolge — so liegt er auch vor Körperteilen, die weiter vorn sind.

### Partykeller, Ausbauplan Runde 4: DJ-Pult (gelernt am 24.11.2026)

- **Neue Effekte als eigenes Bauteil** (`scene/effekte.js`): ein Zeichenaufruf je Effekt (Instanzen oder Punkte),
  unsichtbar, solange er ruht. `technik.effekt()` reicht alles durch, was es selbst nicht kennt — so blieb die
  große Technik-Datei bis auf wenige Zeilen unberührt.
- **Gebündelt gesendete Änderungen beim Schließen abschicken, nicht verwerfen.** Das Tablet sammelt Regler 120 ms;
  wer einen Schalter umlegte und sofort Esc drückte, hatte nichts umgelegt (alter Fehler, erst im Prüfskript
  aufgefallen: der Stand nach „an, dann am Pult aus“ war „an“). Aufräumen heißt hier: Rest senden.
- **Was alle gleichzeitig tun sollen, hängt an einer Serverzeit im Stand** (`party.drop.um`): Leinwand, Hocke,
  Sprung und das Zünden der Effekte rechnen alle aus „Sekunden bis um“. Gezündet wird einmal je Drop (merken, für
  welches `um` schon).
- **Hocke und Sprung ohne neue Bewegung:** den Halter der Figur stauchen und anheben (breiter und flacher beim
  Ducken) — das trägt jeder Tanz und jede Haltung mit, ohne dass ein Clip gewechselt wird.
- **Schwarzlicht ist kein neues Licht:** die vorhandenen Lampen werden violett und dunkel, der Tanzboden glimmt nur
  noch; was aus selbstleuchtendem Material ist, bleibt hell. Die Zahl der Lichter ändert sich nicht.
- **Der Seitenstand hinkt hinter der Antwort des Servers her.** Im Prüfskript nach „Pult freigeben“ kurz warten,
  bevor die Seite etwas tut, das vom neuen Stand abhängt — sonst handelt sie noch nach dem alten.
- **Wertungen bleiben beim Server:** hinaus geht nur Schnitt und Zahl. Wer geht, nimmt seine Stimme mit; wechselt
  der, um den es geht, beginnt alles neu.

### Partykeller, Ausbauplan Runde 5: neue Tänze, Tanzkreis, Polonaise, Stange (gelernt am 24.11.2026)

- **Neue Bewegungsaufnahmen lassen sich nachrüsten, ohne die Ausgangsdateien neu zu besorgen.** Quelle: CMU-Datenbank
  als BVH (github.com/Shriinivas/cmubvh, je Aufnahme eine ZIP-Datei, Verzeichnis in `cmu-mocap-index-text.txt` —
  nach „dance“ durchsuchen). Ablauf und Anpassungen stehen in `Frontend/scripts/dancerBake/nachruesten.mjs`.
- **Eine Umrechnung erst an Bekanntem eichen.** Der gepackten Zieldatei fehlten Hilfsknochen; der erste Ersatz
  (Richtung zum Fußknochen) ergab in JEDER Bewegung genau 28,7° Fehler am Unterschenkel. Gefunden hat das der
  Vergleich „vorhandene Tänze noch einmal umrechnen und Spur für Spur gegen die Datei halten“ — erst als das auf
  0,2° stimmte, kamen die neuen Tänze dran. Ein fester Fehler in allen Clips heißt: falsche Ruhelage, nicht Rauschen.
- **Schleifen prüft der Posenabstand** (Ausgabe „cost“ von bake.mjs): bis etwa 6 nahtlos; 30 und mehr heißt, die
  Aufnahme endet anders, als sie beginnt (Macarena: Vierteldrehung, Breakdance 90_28: verworfen).
- **Führen statt Regeln:** Tanzkreis, Polonaise und Stange bewegen die Figur im eigenen Browser (wie das Sitzen);
  der Server kennt nur, wer dazugehört. Wer in der Mitte des Kreises tanzt, folgt aus der Zeit seit Beginn
  (`tanzen.js kreisMitte`) — kein Zeitgeber, kein Nachsenden. Eine Lauftaste löst sich aus allem.
- **Aufforderungen schließen einander aus.** Im Tanzkreis stand „An Bot 1 hängen“ am Fadenkreuz, weil man dort
  zwangsläufig auf Rücken schaut. Bei jeder neuen Aufforderung fragen: In welchem Zustand darf sie NICHT erscheinen?
- **Was man ansehen kann, soll man auch so bedienen können.** Chips gingen nur im Sitzen; der Nutzer sah die
  Schale an, bekam nichts angezeigt und hielt es für kaputt. Die Schale ist jetzt selbst ein Ziel.
- **Der Prüf-Server kennt neue Regeln erst nach einem Neustart** — sonst antwortet er auf neue Meldungen gar nicht.
  Dasselbe gilt für den lokalen Server des Nutzers: bei „geht nicht“ zuerst daran denken.

### Partykeller, Ausbauplan Runde 6: Musikvideo an den Leinwänden (gelernt am 24.11.2026)

- **Ein fremdes Fenster (YouTube) in die 3D-Welt bringen:** Es liegt HINTER dem Spielbild; das Spielbild wird mit
  `alpha: true` angelegt und bekommt an der Leinwand ein Loch — eine Fläche mit `opacity: 0`, `NoBlending` und
  früher Zeichenreihenfolge (sie schreibt Durchsicht ins Bild UND in den Tiefenpuffer, also zeichnet alles davor
  normal darüber). Der Rahmen des Players bekommt jedes Bild eine `matrix3d`, die seine vier Ecken auf die vier
  Bildpunkte der Leinwand legt (`Partykeller/videoWand.js`, mit Test). Nebel, Laser und Figuren davor stimmen so.
- **Die Glieder dieser Verzerrung sind winzig** (1 / Bildbreite): mit sieben Nachkommastellen gerundet lagen die
  Ecken daneben, erst zehn stimmen. Gefunden hat es der Test „Ecke rein, Ecke raus“.
- **Liegt die Leinwand nicht im Bild, den Player außerhalb parken**, nicht ausblenden — YouTube hält ausgeblendete
  Player an. Eine Ecke hinter der Kamera heißt: keine gültige Verzerrung → parken.
- **Neue Zeilen in einer großen Komponente können über ihrer Voraussetzung landen** („Cannot access … before
  initialization“). Lint und Tests merken das nicht, die Seite lädt einfach nicht. Nach jedem Patch an einer Seite
  einmal wirklich laden, bevor ein langes Prüfskript läuft — und dessen Abbruch nicht für ein Zeitproblem halten.
- **Additive Schwaden mit dem Bild bei viel Nebel prüfen:** Der verlängerte Nebelstoß aus Runde 1 war bei 85 % Nebel
  eine weiße Wand (damals nur bei 45 % angesehen — stand als ungeprüft im Bericht und war es auch).

### Partykeller, Ausbauplan Runde 7: Töne und Airhockey (gelernt am 24.11.2026)

- **Vor dem Suchen nach Aufnahmen die robots.txt lesen — und vorher im Projekt nachsehen.** Am 24.11.2026 sperrten
  freesound.org (Suche), OpenGameArt (nennt Claude-Code ausdrücklich), BigSoundBank (Audiodateien) automatische
  Abrufe; Wikimedia Commons drosselte nach zwei Dateien (Retry-After 600). Nichts davon umgehen. Die meisten
  gesuchten Töne lagen aber schon im Klang-Ordner des Spieleabends und ließen sich neu zusammensetzen (tiefer,
  höher, hintereinander). Der Abschnitt „Quellen, die ohne Anmeldung gehen“ unten gilt so nicht mehr.
- **Töne im Raum:** `szene.klangVon(id)` gibt Lautstärke und Seite aus Abstand und Blickrichtung; die Seite stellt
  damit `sound.richtung(pan)` und reicht die Lautstärke weiter. Dauernd Wiederkehrendes (Schluckauf) nur in der Nähe.
- **Töne im Prüfstand zählen:** `AudioBufferSourceNode.prototype.start` mitschreiben — so sieht man, ob ein Ereignis
  eine Aufnahme auslöst, ohne zu hören. Ob es gut klingt, kann nur der Nutzer sagen.
- **Ein schnelles Spiel im Saal:** eigene Datei mit reinen Regeln (`airhockey.js`: Ziel setzen, Schritt rechnen,
  Sicht), ein Zeitgeber je Saal nur, solange jemand am Tisch steht, kleiner Stand dreißigmal je Sekunde an alle.
  Der eigene Schläger folgt in der Anzeige sofort der Maus, ohne den Umweg über den Server.
- **Hört der Zeitgeber auf, den letzten Stand noch hinausgeben** — sonst zeigt der Tisch für immer den vorletzten.
- **Schritt mit dt = 0 abfangen:** Tempo = Weg / dt ergab sonst „keine Zahl“ im Stand.
- **Tests mit Physik:** Ein „ruhender Puck wird weggeschlagen“ lag nach 0,3 s schon im Tor und war zurückgesetzt.
  Kurz nach dem Ereignis prüfen, nicht am Ende.
- **Die eigene Figur am Tisch ausblenden**, wenn die Kamera hinter ihr steht — sonst füllt der Hinterkopf das Bild.

### Partykeller, Ausbauplan Runde 8: Dach auf (gelernt am 24.11.2026)

- **Ein langer Ablauf für alle = eine Startzeit am Server, eine Zeitleiste als reine Funktion** (`Partykeller/flug.js
  flugStand(sek)`): Dach, Höhe, Sperre, Geländer und der Plan des Feuerwerks folgen nur aus der Zeit seit `ab`. Die
  Tests prüfen die Übergänge (hebt erst ab, wenn das Dach offen ist; die Höhe springt nie). Wer später kommt, steigt
  mitten im Ablauf ein.
- **Höhe nachrüsten, wo es nie eine gab:** eine einzige Stelle fragen (`hochBei(x, z)`, `ichHoch()` in
  `saalSzene.js`) und dann jede Stelle suchen, an der fest „Boden = 0“ steht: Figuren, Kamera in allen Ansichten,
  Namensschilder, Pfützen, Ring des Tanzkreises, Konfetti, Schaum, Tippen auf den Boden am Handy.
- **Wer mitfährt, entscheidet sich in einem Augenblick; danach ist der Rand eine Grenze** — in der Kollision UND im
  geführten Laufen (Tanzkreis). Erst entscheiden, wenn die eigene Figur da ist (nach dem Neuladen kommt der eigene
  Ort erst mit dem Saalstand).
- **Was durch die Decke soll, hängt an dem, was wegfährt.** Traversen und Scheinwerfer hängen an den Klappen der
  Luke; die Teilung der Klappen ergab sich daraus, wie weit die hintere Traverse fahren kann, bevor sie Leinwand und
  Laser trifft. Vor dem Bauen ausrechnen, was im Weg hängt.
- **Was kein Licht bekommt, ist ein schwarzes Loch.** Das Dach von oben und die Unterseite der Fläche waren
  beleuchtet gebaut reine schwarze Flächen (alle Lampen hängen im Saal). Solche Flächen matt selbst leuchten lassen
  und eine Textur oder Linien geben — die Zahl der Lichter bleibt gleich.
- **Namensschilder liegen über dem Bild und kennen keine Verdeckung.** Liegt etwas Großes dazwischen (die
  Plattform), das Schild ausblenden.
- **Feuerwerk aus weicher Punkt-Textur braucht Größe und langes Leuchten.** Erster Versuch: Kugeln von 6 m, linear
  ausgeblendet — auf dem Bild blasse Tupfer. Jetzt 11–12 m, Funken 1,6 m groß, hell bis ins letzte Drittel.
- **Was erst später sichtbar wird, vorab übersetzen** (`renderer.compileAsync(gruppe, camera, scene)` beim Aufbau):
  Das erste Öffnen des Dachs kostete sonst 127 ms Standbild, danach 12 ms.
- **Kamera durch eine Öffnung führen:** Solange sie auf Höhe der Platte ist, ihre Lage auf die Öffnung begrenzen und
  die Grenze danach weich wieder weiten (sonst springt sie).
- **Dev-Haken wie `_stell` erst rufen, wenn der erste Saalstand da ist** — er setzt den eigenen Ort noch einmal.
  Zwei Prüfläufe „flogen“ deshalb gar nicht; gemerkt an der Spalte „oben: false“ in der Tabelle des Skripts.
### Partykeller, Runden 9 und 10: Liste nach dem Anspielen, Fotobox, Klo (gelernt am 24.11.2026)

- **Erst messen, wo die Zeichenaufrufe herkommen.** Vermutung: die vielen Möbel. Das Verschmelzen aller festen
  Teile je Material (`scene/verschmelzen.js`) brachte aber nur 938 → 913. Der große Posten sind die Figuren (rund 60
  Aufrufe je Blob, mit Schatten mehr). Schatten nur von großen Figurenteilen: 913 → 858 (Ich-Sicht), 1172 → 1039 (von
  hinten, neun Figuren). Mehr ginge nur über die gemeinsame Figur aller Spiele.
- **Standbilder kommen vom ersten Mal, nicht von der Dauerlast.** Jeder Effekt kostete beim ersten Auslösen rund
  120 ms (seine Materialien wurden erst dann übersetzt). `renderer.compileAsync(scene, camera)` einmal nach dem
  Aufbau: danach 12 ms. Das gilt auch für Unsichtbares — übersetzt wird nach Material, nicht nach Sichtbarkeit.
- **Ein fremdes Fenster (YouTube), das jedes Bild neu verzerrt hinter einem durchsichtigen Spielbild liegt, ist
  teuer** und fühlte sich für den Nutzer nicht gut an: Die Video-Leinwände aus Runde 6 sind wieder weg.
- **Bauteile aus einem anderen Spiel haben eine Blickrichtung.** Das DJ-Pult aus den Stream-Szenen ist für die
  Kamera von vorn gebaut; für jemanden, der dahinter steht, lagen Laptop und Anzeigen verkehrt. Ohne das geteilte
  Bauteil anzufassen: alles oberhalb der Tischplatte in eine Gruppe und die um eine halbe Drehung wenden.
- **Ein Podest, das mitfliegen soll, gehört in dieselbe Gruppe wie die Plattform** — samt Pult, Knöpfen und
  Fadenkreuz-Zielen. Seine Höhe ist eine reine Funktion (`podestHoch(x, z)`, mit Rampen), die Figur folgt ihr weich.
  Ob es durch die Dachluke passt, vorher ausrechnen: Die Luke ließ sich nicht nach hinten vergrößern (die Traverse
  stößt sonst an die LED-Wand), also steht das Podest am hinteren Rand der Tanzfläche.
- **„Macht gar nichts dunkler“:** Schwarzlicht dimmte nur zwei von sieben Lampen und nichts von dem, was selbst
  leuchtet. Was wirkt: alle Lampen dimmen UND die Belichtung herunternehmen (trifft alles Beleuchtete, nicht das
  Selbstleuchtende). Vorher/Nachher als zwei Bilder vom selben Platz ansehen.
- **Anhängsel als Pendel rechnen statt als Kreisbewegung:** Spitze mit Trägheit und Gewicht im Raum, feste
  Schnurlänge zum Anker, die Richtung zurück in das Gelenk der Figur gedreht. So folgt es jeder Bewegung von selbst.
- **Punkte ohne Textur sind Quadrate.** Aus der Nähe waren die Schaumflocken weiße Kacheln — runde, weiche Textur.
- **Was in einer dunklen Ecke liegt und kein eigenes Licht bekommt, matt selbst leuchten lassen** (Flasche auf dem
  Tisch, Kamera der Fotobox, das ganze Klo wie unter Neonröhren). Die Zahl der Lichter bleibt gleich.
- **Ein Foto aus dem Spielbild geht nur im selben Augenblick, in dem es gezeichnet wurde:** direkt nach
  `renderer.render` mit `drawImage(renderer.domElement, …)` in ein eigenes Canvas kopieren. Später ist das Bild leer.
- **Die Hülle legt jedes Canvas über die ganze Bühne** (`.sa-stage canvas`). Ein Canvas in einem Fenster braucht
  deshalb `position: static` mit eigener Regel — sonst liegt es oben links über dem Spiel.
- **Neue Ziele fürs Fadenkreuz gegen die alten prüfen:** Steht jemand vor der Kritzelwand, gewann „anhängen“. Bei
  jedem neuen Ziel fragen, welches ältere davor liegen kann, und einen Bot genau dorthin stellen.
- **Tests, die altes Verhalten beschreiben, umschreiben statt löschen:** Aus „übergibt sich von selbst“ wurde „nichts
  geschieht von selbst“ — der neue Test prüft ausdrücklich, dass auch der Zeitgeber nichts mehr auslöst.

### Partykeller, Runde 11: Rückmeldung zu Podest, Händen, Menüs, Klo (gelernt am 25.11.2026)

- **Einen Wunsch nicht größer lesen, als er ist.** „DJ-Pult erhöht und auch mit rausfliegen lassen (feste Fläche vom
  DJ)“ hieß: dem DJ eine eigene Fläche geben, die mitfliegt — nicht das Pult auf die Tanzfläche stellen. Der Umbau
  des Saals war nicht gewünscht und musste zurück. Ändert eine Lösung die Aufteilung des Raums, vorher mit einem Satz
  sagen, wo das Teil danach steht.
- **Was hängt, muss nicht so weit fahren wie das, woran es hängt.** Die Luke ließ sich doch nach hinten vergrößern:
  Die Platte der Klappe fährt die ganze Strecke (über die Rückwand hinaus), die Traverse darunter sitzt in einer
  eigenen Gruppe und bleibt nach 5,8 m am Rand der Öffnung stehen. Die Grenze von gestern galt nur für die Traverse.
- **Mehrere Plattformen: jede Figur gehört zu genau einer** (`plattformBei(x, z)` → Name oder null). Höhe, Grenze am
  Rand und „wer fliegt mit“ fragen alle dieselbe Funktion.
- **Hände tauschen heißt: alles tauschen, was an ihnen hängt** — Haltung, Glas, Ich-Sicht-Glas an der Kamera, welche
  Hand den Leuchtstab weglegt, Polonaise. Danach von vorn fotografieren (links und rechts sind im Bild vertauscht).
- **Menüs kürzt man an den Erklärtexten.** Was ein Bedienteil tut, gehört in zwei, drei Worte an ihm selbst oder als
  Tooltip; Absätze unter jedem Bereich liest niemand. Viele Plätze mit wenigen Möglichkeiten: Auswahlfelder im Raster
  statt Knopfreihen. Das Wichtigste nach oben und in eigener Form und Farbe.
- **Ein Raum im Raum wirkt erst mit Decke und Tür getrennt** — und außen in den Farben des Saals: Der selbstleuchtende
  graue Kasten las sich als Fremdkörper mit Loch. Innen Futter-Flächen, die nur von innen zu sehen sind. Die Kamera
  von hinten braucht dort eigene Grenzen (Wände und Decke des Raums), sonst schaut sie durch die Decke.

- **Zwei Flüge hintereinander prüfen, um Lecks zu finden:** Die Zahl der Geometrien steigt beim ersten Mal (sie
  zählt erst, was einmal gezeichnet wurde) und muss beim zweiten gleich bleiben (1011 → 1016).

### Partykeller, Runde 12: Wäsche, Tänze-Rad, Umkleide, Landen (gelernt am 24.11.2026)

- **„Sitzt nicht am Körper“ heißt: Maße nachmessen, nicht Form nachbessern.** Die Wäsche war zweimal umgebaut worden
  und sah weiter falsch aus, weil sie nach geschätzten Körpermaßen gebaut war (Radius 0,46, gerades Stück ±0,31). Die
  echten stehen in `blobRig.js` (0,42 und ±0,095). Kleidung immer aus den Konstanten des Körpers ableiten.
- **`THREE.Points` ohne Textur sind Quadrate** — aus der Nähe „große Pixel“. Jede Punktwolke bekommt eine runde
  Textur (`rundTextur()` / `punktTextur`) und eine Größe, die man aus einem Meter Abstand geprüft hat.
- **Vorschau schlägt Beschriftung.** Im Tänze-Rad macht die eigene Figur den Tanz unter dem Zeiger vor; das bleibt
  im eigenen Browser (kein Socket), erst der Klick geht an alle. Gleiches Muster in der Umkleide: Kamera von vorn,
  Auswahl am Rand statt Fenster über dem Bild.
- **Dunkle Ecke ohne eigene Lampe: Belichtung anheben statt Licht dazustellen** (`toneMappingExposure`, wie in der
  Fotobox). Die Zahl der Lichter bleibt fest; beim Verlassen ist alles wie zuvor.
- **„War stumm“ kann Absicht des eigenen Codes sein.** Die Musik lädt erst nach Zustimmung (Datenschutzerklärung).
  Die Lösung ist eine deutliche Frage beim Betreten, nicht das Abschalten der Zustimmung — das wären Rechtstexte.
- **Dauer in die Hand des Spielers: Zeitleiste mit offenem Ende.** `flugStand(sek, runter)` rechnet bis `runter`
  den Schwebezustand und ab da das Ende; der Server setzt `runter` einmal (oder die Höchstdauer greift). Alle
  Browser rechnen weiter selbst.
- **Gelieferte Aufnahmen mit zwei Geräuschen** an der Pause schneiden (ffmpeg im Scratch: Lautstärke über die Zeit
  messen), nicht als Ganzes abspielen — sonst kommt das Knistern bei nahen Raketen zu spät.

### Partykeller, Runde 13: Bühne, Passform, Bierpong, Dropzeit (gelernt am 24.11.2026)

- **Nach der Richtung fragen, nicht raten.** „Man muss im Pult drin stehen“ hatte ich als „zu schmal“ gelesen und die
  Plattform verbreitert; gemeint war die Tiefe hinter dem DJ. Bei „zu eng“ erst nachmessen, in welcher Richtung der
  Spieler steht, wenn es schiefgeht (hier: DJ-Platz 0,5 m vor der Hinterkante).
- **Grenzen, an denen etwas ohne einen losfährt, brauchen einen Fangbereich.** Beim Abheben zählt nicht die exakte
  Kante: Wer knapp daneben steht, wird auf die Fläche gestellt (`plattformNah`). Die Hauptperson (DJ) bekommt den
  größten Fangbereich.
- **Was um einen runden Körper liegt, als Schnitt durch die Kugel bauen.** Ein ebener Schnitt durch eine Kugel ist
  ein Kreis — ein gekippter Ring mit dem richtigen Mittelpunkt liegt rundum auf (`reifAuf(yVorn, yHinten, dick)`).
  Verdrehen darf man ihn nur um den Mittelpunkt der Kugel. Vorher prüfen, wo Kopf und Körper sich schneiden (Naht bei
  y ≈ 0,42): alles „um den Hals“ muss darunter liegen.
- **Passform prüft man mit einer Reihe Bots**, je einer pro Stück, von vorn, von der Seite und von hinten — nicht mit
  einem Bild der eigenen Figur. So fielen auch die Brillen-Bügel auf (falsches Vorzeichen der Drehung: vorn nach
  außen, hinten in den Kopf).
- **Hände haben keine Drehung:** Was am Handgelenk sitzen soll, richtet sich jedes Bild zur Schulter aus.
- **Ein Minispiel braucht nicht immer einen Platz mit Anmelden.** Bierpong kommt ohne „am Tisch stehen“-Zustand aus:
  Wer an der richtigen Stelle steht, darf werfen; der Server prüft nur Ort und Abklingzeit. Das spart die ganze
  Kette aus Sperren (Sitzen, Stange, Kamera, Verlassen), die das Airhockey brauchte. Gezielt wird mit dem
  Fadenkreuz, das es schon gibt; der Ton kommt erst, wenn der Ball ankommt (die Szene meldet die Ankunft).
- **Radieren auf gemustertem Grund: Striche auf eine eigene Ebene** (zweites Canvas, `destination-out`), dann über
  den Grund legen — sonst radiert man die Kacheln mit weg.
- **Der Server sagt einem nicht alles über einen selbst.** Meldungen „an alle anderen“ (hier der Tanz) fehlen im
  eigenen Stand, bis der nächste volle Stand kommt. Was die eigene Oberfläche davon braucht, beim Senden selbst
  merken und mit jedem vollen Stand abgleichen.
- **Töne leiser stellen an einer Stelle:** ein Faktor je Raum in `sound.js` (`setzeRaumLaut`), beim Verlassen zurück
  auf 1 — die Datei teilen sich mehrere Spiele.
- **Zeitpunkt je Lied: als Stelle im Lied speichern, nicht als Uhrzeit.** Der Server rechnet daraus mit `startAt`
  die Uhrzeit und plant einen Zeitgeber; Spulen und Pause setzen ihn neu (`dropUm`, `dropFaellig`, `dropPlanen`).
- **Blickwinkel im Prüfstand abtasten statt schätzen:** Für „zielt das Fadenkreuz auf den Tisch?“ die Neigung in
  Schritten durchlaufen und das Ziel ausgeben — der geschätzte Winkel lag daneben und sah wie ein Fehler im Code aus.

### Partykeller, Runde 14: Tablet aufräumen, Dropzeit am Konto (gelernt am 24.11.2026)

- **Bedienteile nach dem ordnen, worauf sie wirken** — nicht danach, wo beim Einbau Platz war. Takt, Lautstärke, Bass
  und Dropzeit gehören zum Lied; sie lagen unter „Licht“ und „Effekte“, weil sie dort nacheinander dazugekommen waren.
- **Neues Feld am Konto-Stand: eigene Liste statt Feld an einem vorhandenen Eintrag**, wenn es ohne den anderen
  Wert vorkommen kann (Dropzeit ohne Tempo). Dazu gehören immer drei Stellen: `normalisiere`, `fuehreZusammen`
  (mit eigener Lösch-Liste) und `istLeer` — und ein Test, dass ein alter Stand ohne das Feld weiter geht.
- **Eine Fassung, die schon im Browser liegt, beim Lesen mitnehmen** (hier: nackte Zahl statt { s, t }) — auch wenn
  sie nie ausgeliefert war, liegt sie beim Betreiber vom Anspielen.
- **Wird ein Fenster breiter oder ein Name länger: die schmale Leiste mitprüfen.** Symbole in einer Flex-Zeile
  schrumpfen auf null, wenn der Text nicht passt (`flex: none` am Symbol) — das war bei „Favoriten 2“ schon vorher so.

### Partykeller, Runde 15: Himmel, Springen, Betreiber (gelernt am 25.11.2026)

- **Eine Bewegung, die alle sehen sollen, als Ereignis mit bekannter Bahn schicken, nicht als Höhe im Ortsstrom.**
  Der Sprung ist „X springt (leicht)“; jeder Browser rechnet den Bogen aus der Zeit seit dem Absprung (`SPRUNG` in
  saalSzene.js). Zehn Höhen je Sekunde hätten geruckelt. Der Server prüft nur Abstand und ob „leicht“ gerade gilt.
- **Kamera und Sprung:** in der Ich-Sicht ganz mit, von hinten erst ab 1,2 m Höhe — so hüpft die Figur im Bild, und
  bei den hohen Sprüngen über dem Dach bleibt sie trotzdem im Bild.
- **Rechte kommen aus der Anmeldung hinter dem Socket, nie aus den Daten** (`registerPartykellerSocket(socket, io,
  { isAdmin })`, drittes Argument jeder Aktion). Ein Test schickt `admin: true` in den Daten und muss scheitern. Im
  Prüfstand macht die Attrappe den Browser zum Betreiber; Bots bekommen die Kennung über eine eigene Kopfzeile.
- **Teile nur für eine Rolle: eigener Platz in der Liste, den der Server bei allen anderen auf 0 setzt** — der
  Browser muss sie trotzdem für jeden zeichnen können (die Prüfung im Browser lässt sie durch).
- **Metall ohne Spiegelbild ist grau.** Die Discokugel war als beleuchtetes Metall ein grauer Helm. Selbstleuchtende
  Kacheln mit eigener Farbe je Kachel, über die helle Streifen wandern, lesen sich als Spiegelkugel.
- **Was den Kopf umschließt, gegen die Augen prüfen:** Sie ragen 4 cm über die Kopfkugel hinaus und schauten durch
  den Helm. Die Figur gibt sie heraus (`av.augen`) — ausblenden und beim Abräumen wieder zeigen.
- **Schwarzes im dunklen Saal braucht eine leuchtende Kante**, sonst ist es von hinten ein Loch (Lichtkamm am Helm).
- **Viele Strahlen einzeln blenden: additiv mischen und über die Farbe je Instanz dimmen** — Schwarz ist unsichtbar.
  So teilen sich Drohnen-Laser und Dach-Laser einen Zeichenaufruf und blenden trotzdem getrennt.
- **Wechsel im Takt als reine Funktion des Schlagzählers** (`himmel.js`), mit Test; ohne Musik zählt die Uhr.
- **Die Tests der Seite laufen mit `node:test`** (`npm test -- Partykeller`), nicht mit vitest.

### Partykeller, Runde 16: Video an der LED-Wand, Streamer-Modus (gelernt am 25.11.2026)

- **Das Loch für ein fremdes Fenster braucht `transparent: true`** (mit `NoBlending`, `opacity: 0`, früher
  Zeichenreihenfolge). Ohne `transparent` setzt three.js die Deckkraft im Shader fest auf 1 — das Loch wäre schwarz.
- **Das Fenster hinter dem Loch aus der Bildschleife der Szene verlegen** (`onFrame`), nicht aus einer eigenen:
  sonst hängt es beim Umschauen ein Bild hinterher.
- **Ecken im Bild sind Koordinaten der Bühne, `getBoundingClientRect` die des Fensters** — im Prüfstand liegen sie um
  die Höhe der Kopfzeile auseinander; das ist kein Fehler.
- **Im Prüfstand zuerst klären, wohin Winkel 0 schaut** (`_blick(0)` = +z, zum Eingang; die Bühne liegt bei π). Ein
  ganzer Lauf fotografierte die falsche Wand — und die Zahlen sahen dabei wie ein Fehler im Code aus.
- **„Bei mir ausblenden“ ist eine Sache des Zeichnens, nicht der Daten:** Der Streamer-Modus ändert nur, welcher Satz
  Teile im eigenen Browser gebaut wird (`zahm`); der Server und die anderen merken nichts.

### Partykeller, Runde 17: Abfahrt in die Halle, Events (gelernt am 25.11.2026)

- **„Gigantisch“ ist eine Frage des Blickwinkels, nicht der Meter.** Der erste Kern (Radius 14 in 90 m) war auf dem
  Bild ein Ball in der Ferne. Vor dem Bauen ausrechnen, wie viel Grad des Bilds ein Teil füllt; groß wirkt, was über
  einen hinausragt (Ringe, die 60 m über der Tanzfläche durchs Bild ziehen). Und: Was unter dem Boden hängt, auf
  dem man steht, sieht man nicht — die zweite Fassung lag 35 m tiefer als die Tanzfläche und war von ihr aus weg.
- **Eine zweite Welt unter der ersten: echte Löcher statt Tricks** (Boden als Form mit Löchern, UV von Hand wie
  vorher; das Bühnenpodest in vier Stücken). Die Plattformen decken die Löcher zu, solange sie oben sind.
- **Denselben Ablauf mit Vorzeichen wiederverwenden:** Die Abfahrt ist „Dach auf“ mit negativer Höhe
  (`flugJetzt` → `unten`, `hoehe < 0`). Danach jede Stelle suchen, die `> 0` fragt (Kamera, Sprung, Flammen,
  Konfetti, Scheinwerfer-Kegel, `buehneHoch`) — es waren neun.
- **Der Wasserspiegel (Reflector) zeichnet alles ein zweites Mal:** für das Spiegelbild den Saal ausblenden (Liste
  der Teile, Sichtbarkeit merken und zurückgeben; Lichter nie anfassen — ihre Zahl bestimmt den Shader). Dieselbe
  Liste blendet den Saal aus, solange die Kamera tief unten ist: 546 → 143 Zeichenaufrufe.
- **Das erste Spiegelbild kostet 0,3 s, auch wenn alle Materialien vorbereitet sind.** Gefunden durch Ausschalten
  (ohne Spiegel: keine Lücke; Spiegel später aus und an: keine Lücke) und ein CPU-Profil (nichts im eigenen Code —
  die Zeit liegt in der Grafikkarte). Lösung: Die Halle läuft beim Laden sechs Bilder lang unsichtbar mit; die Lücke
  fällt in die Ladezeit. Solche Ruckler mit einem Skript ohne Bildschirmfotos messen (Fotos halten selbst an) und
  je Lücke Zeit und Zustand mitschreiben.
- **Vorab übersetzen geht nur für Sichtbares** — eine unsichtbare Gruppe dafür einen Augenblick einschalten.
- **Blitze quer durch eine Halle: fern dick, vor der Kamera dünn** (Dicke läuft über die Länge). Mit einer Dicke war
  der Blitz aus der Nähe ein weißer Balken.
- **Zeitlupe ohne die Musik anzufassen:** eigene Uhr des Bilds (dt × Faktor) für alles, was aus dt und time rechnet;
  was am Takt hängt (Tänze), bekommt einen Rückstand in Schlägen, der zum Drop auf null springt.
- **Abdunkeln des ganzen Bilds über den CSS-Filter des Canvas** (zusammen mit der Unschärfe in einem Ausdruck): trifft
  auch Selbstleuchtendes, anders als die Belichtung.
- **Lautstärke je Aufnahme an der einen Stelle, an der alle Aufnahmen abgespielt werden** (`probe` in sound.js mit
  einer Karte Name → Faktor) statt an zwei Dutzend Aufrufstellen.

### Partykeller, Runde 18: Umlauf, Trümmer, Rochen (gelernt am 25.11.2026)

- **Soll sich die Plattform bewegen, an der alles hängt: die Welt bewegen.** „Um die Kugel kreisen“ ist als Drehung
  der Halle um die Achse des Kerns gebaut — Laufen, Kamera, Sprünge und Positionen im Netz bleiben, wie sie sind.
  Was der Rückweg braucht (Decke, Schächte), dreht sich nicht mit; dann muss am Ende nichts ausgerichtet werden.
- **Einfarbige Körper ohne Licht sind flache Flecken.** Die Trümmer waren im Bild Konfetti-Rauten, die Rochen
  Papierflieger. Wo kein Licht hinkommt: Helligkeit je Fläche in die Form backen (Farben an den Ecken, wie von einer
  Seite angestrahlt) oder eine dunkle Haut mit gemalter leuchtender Zeichnung.
- **Jedes neue Teil, das später erscheint, in die Vorbereitung aufnehmen** (`vorbereiten` und die Anlauf-Bilder in
  unterwelt.js): Rochen und Schockwellen brachten sonst wieder zwei Ruckler von 0,1–0,2 s.
- **Bildlücken als Liste aller Lücken über 40 ms ausgeben**, nicht nur die größte — „[]“ ist die Zahl, die man will.

### Partykeller, Runde 19: Nebel, Kollaps, Wal (gelernt am 25.11.2026)

- **Der Prüf-Browser darf die Maus nicht fangen.** Er bekam die echten Mausbewegungen am Rechner mit, der Blick
  wanderte, und eine ganze Reihe Bilder zeigte die falsche Richtung. In jedem Prüfskript `requestPointerLock` per
  `evaluateOnNewDocument` durch eine leere Funktion ersetzen (statt es nachzustellen).
- **Nebel wirkt über das, was er sichtbar macht, nicht über Schwaden.** Dichte Schwaden im Raum werden vor der
  Kamera zur weißen Wand; was liest: Lichtkegel und Laser an die Dichte hängen und Nebel dort dicht machen, wo er
  nie die Sicht nimmt (am Boden, als ziehende Lagen mit auslaufendem Rand).
- **Additive Flächen übereinander: mit einem Fünftel der Helligkeit anfangen**, die man für richtig hält — die erste
  Fassung machte bei 100 % den ganzen Boden weiß.
- **„Krass, aber nicht blendend“:** Helligkeit in das Ding legen (Kern, Schein mit Deckel), nicht ins ganze Bild.
  Dunkelheit davor macht den Ausbruch stark, ohne dass er hell sein muss.
- **Dunkle Haut vor dunklem Raum ist unsichtbar** (Wal: nur die Punkte blieben, ein Netz). Mittlerer Ton mit
  Verlauf, die Zeichnung darauf hell.
- **Anbauteile aus derselben Rechnung ableiten wie den Körper:** Der Rochen-Schwanz saß auf Höhe 0, der Rücken des
  Leibs wölbt sich aber 0,9 hoch.

- **„Liegt hinter dem Spielbild“ prüft man, indem etwas davorsteht** (Runde 20). Das Musikvideo lag über dem Canvas:
  Ein Kind mit `z-index` in einer Ebene ohne eigene Stapelebene stapelt sich gegen die ganze Bühne (`isolation:
  isolate` an die Ebene). Auf Bildern ohne Figur vor dem Video sah beides gleich aus. Zusätzlich messbar:
  `document.elementFromPoint` an der Stelle des Videos muss das Canvas liefern.

- **Ein Raum bekommt ein Draußen (Runde 23, 25.11.2026).** Was dabei trug:
  (1) *Begehbar als Vereinigung von Rechtecken* (`aussen.js begehbar`): Saal, Gehweg, Hof und je ein schmaler
  Durchgang, der beide Seiten überlappt. Ein Punkt außerhalb wird in das nächste Rechteck geschoben — so gleitet man
  an Wänden entlang, ohne dass der Code die alte Stelle kennen muss. Dieselbe Datei auf Server und Seite.
  (2) *Wände sind einseitige Flächen:* Von außen sind sie unsichtbar, man sähe in den Saal. Draußen braucht es eine
  eigene Schale, 3 cm vor der Innenwand (sonst flimmert es). Türöffnungen: die Wand in drei Stücken bauen und die
  Textur-Koordinaten nach der Lage des Stücks setzen, sonst springt das Ziegelmuster.
  (3) *Vorhandenes Draußen wiederverwenden:* Himmel und Stadt gab es für „Dach auf“ schon; ein Schalter reicht.
  Vorher nachlesen, wo dessen Häuser stehen — vor dem Eingang waren nur 5 m frei.
  (4) *Nachts ohne neue Lichter:* alles leuchtet leicht in der eigenen Farbe (`matt`), Lampen bekommen einen
  Lichtfleck als additive Scheibe auf dem Boden, Leuchtschrift einen Schein auf der Wand. Die erste Fassade war eine
  schwarze Fläche — erst das Bild zeigte es.
  (5) *Ein Schild vor einer Tafel braucht Abstand nach vorn:* Die Tafel dahinter (6 cm dick) verdeckte die Schrift.
  (6) *Namensschilder scheinen durch Wände:* Wer in einer anderen Zone steht und weiter als 6 m weg ist, bekommt
  keins. (7) *Türen, die bei Nähe aufgehen:* den Ankunftsplatz außerhalb des Auslösebereichs legen, sonst hält die
  wartende Menge die Tür für immer offen. (8) Im Prüfstand: `_aussen()` (Zone, Türen, Lautstärke, Döner),
  Skript `k28.cjs`; den Lauf gegen die Wand neben der Tür mitprüfen.
- **Alles, was man in die Hand bekommt, in BEIDEN Ansichten ansehen** (25.11.2026). In der Ich-Sicht ist die eigene
  Figur ausgeblendet; Glas und Leuchtstäbe haben dafür ein eigenes Teil an der Kamera (`glasInSicht`,
  `staebeInSicht`). Der Döner hatte keins und war in der Ich-Sicht unsichtbar — geprüft hatte ich nur von hinten.
  Die Kippe hat bis heute keins.
- **Den Saalstand nie in React nachbessern.** `setze(view)` läuft bei JEDER Änderung von `view`. Vieles kommt aber
  an `view` vorbei direkt in die Szene (Döner, Glas, Bauch, Bemalung) und steht dann im alten `view` noch falsch;
  der Schutz `istFrisch` hält nur 1,5 s. Ein `setView(v => ({ ...v, … }))` schickt den alten Stand erneut in die
  Szene und löscht dort, was inzwischen direkt kam. Eigene Angaben (wer das Mikrofon an hat) gehören in einen
  eigenen Zustand.
- **Ein Stockwerk ohne Treppe ist nur eine Ebene mehr.** Das Untergeschoss kam mit: Nummer in `EBENE`, Höhe in
  `ebeneHoch`, Flächen in `OBEN` (Server gleich), Ziele in `zielOben`, Grenzen der Kamera, Musik-Lautstärke,
  Namensschilder, Stimmen (`raumFaktor`). Ziele fürs Fadenkreuz FLACH bauen: Die Kamera sitzt 30 cm vor der Figur —
  steckt sie im Kasten, trifft der Strahl nichts (Rückseiten zählen nicht).
- **Ein Video an eine neue Stelle im Raum: das Loch wiederverwenden** (Runde 26, 25.11.2026). Der Bildschirm der
  Karaoke-Kabine ist dieselbe Technik wie das Musikvideo an der LED-Wand: eine Fläche mit `NoBlending`, `opacity 0`,
  `renderOrder −10`; der YouTube-Player liegt in `.pk-videowand` hinter dem Spielbild und wird jedes Bild auf die
  vier Ecken verzerrt (`videoEcken(loch, halbeBreite, halbeHöhe)`, `videoWand.js verzerrung`). Zum Prüfen ein Video
  nehmen, das sich einbetten lässt (`jNQXAC9IVRw` geht, `dQw4w9WgXcQ` nicht) und die Erlaubnis für YouTube vorab in
  `localStorage` setzen (`partykeller.prefs` mit `musik: true`).
- **Neuer Raum an einer bestehenden Mauer:** die Mauer in Stücken bauen (links, Sturz über der Tür, rechts), den
  Raum dahinter mit EINER Rückwand und EINER Decke über alle Kabinen und nur einer Trennwand dazwischen — zwei
  Kabinen mit je eigenen Wänden hätten an der Trennwand zwei Flächen in derselben Ebene. Die Stadt dahinter
  freihalten (`dach.js`, Ausschluss der Häuser).
- **Sprachchat prüfen: zwei eigene Browser mit künstlichem Mikrofon** (25.11.2026). Start mit
  `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream` (piept etwa einmal je Sekunde), je Person ein
  eigener Browser, die Attrappe mit `PK_SPRACH_DIREKT=1` (ohne Vermittler). Der Pegel ist nur im Moment des Pieptons
  über null — mehrmals messen und das Größte nehmen. Stand je Verbindung: `window.__pkSprach()`.
- **`_stell` im Prüfstand hieß nicht, dass die anderen es sehen.** Die Standort-Meldung ist „volatile“ und ging als
  einzelne Meldung öfter verloren; zwei Browser sahen einander 18 m entfernt, obwohl sie nebeneinander standen.
  Das war zugleich ein echter Fehler (letzte Meldung nach dem Stehenbleiben). Bei allem, was vom Abstand zweier
  Leute abhängt, zuerst prüfen, was BEIDE Seiten voneinander wissen (`__pkSprach().orte`).
- **Jeden neuen Weg einmal zu Fuß gehen** (25.11.2026). Die Treppe zur Empore war unerreichbar: Ihr Fuß lag an einer
  Wand, und im Prüfstand hatte ich die Figur mit `_stell` davorgesetzt. Erst der Nutzer merkte es. Seitdem: aus der
  Saalmitte mit `_gehe` hinlaufen und mit gehaltener Taste hinauf und wieder hinunter (`k33.cjs`, `k34.cjs`).
- **Ein Raum zieht um, wenn er ganz aus EINER Zahlengruppe gebaut ist.** Das WC hing vollständig an `KLO`; nach
  draußen ging es mit vier geänderten Zahlen, einer Türöffnung in der Saalwand, zwei begehbaren Flächen und zwei
  Außenwänden (vorher waren das die Wände des Saals). Die Höhe der Decke genauso: `SAAL.hoehe` ändern, dann nach
  festen Zahlen suchen, die die alte Höhe meinten (Fassade, Stäbe einer hängenden Tafel, Höhe der Dachterrasse).
- **Stockwerke übereinander: die Ebene gehört zur Figur, nicht zur Stelle** (Runde 25, 25.11.2026). Bisher galt
  „nebeneinander legen“, weil die Höhe nur aus (x, z) kam. Für eine Empore über der Bar trägt jede Figur eine Ebene
  (`ebenen.js`), die mit jeder gemeldeten Stelle mitgeht; gewechselt wird nur an festen Übergängen (Enden der Treppe,
  Aufzug), mit etwas Abstand zwischen Hin- und Rückweg, damit es nicht flattert. Was dann überall mit muss: die
  Begrenzung beim Laufen (oben eigene Flächen), die Höhe (`ichHoch` und `f.flug` — sonst gelten zwei auf der Empore
  nicht als „auf gleicher Höhe“), die Ziele fürs Fadenkreuz (oben nur, was oben steht — sonst läuft man von der
  Empore zur Bar darunter), die Kamera (Deckengrenze, Rand der Fläche) und der Server (wer darf, bleibt die Stelle
  in der Fläche). Ein unsichtbares Ziel darf nie dort stehen, wo die Kamera steckt (sie sitzt 30 cm vor der Figur):
  von innen trifft der Strahl es nicht.
- **Eingefügte Zeile zwischen `if` und `else`** (25.11.2026): Ein Skript setzte eine Zeile hinter ein `if` — das
  `else` darunter gehörte danach zur neuen Zeile, und der Döner verschwand beim ersten Biss. Nach Einfügungen in
  Verzweigungen ohne Klammern die Stelle noch einmal lesen.
- **Etwas zum Mund führen: den Mund ausrechnen, nicht schätzen** (`mundOrt`): Lage des Kopfes in den Raum der Hände
  umrechnen und die Hand so setzen, dass das ENDE des Gegenstands dort landet. Von vorn ansehen — von der Seite
  verdeckt die Hand den Gegenstand.
- **Keine zwei Flächen in derselben Ebene** (Dönerbude, 25.11.2026 — vom Nutzer gemeldet: „das haben wir schon oft
  gehabt“). Kästen gleicher Breite nebeneinander (Theke, rotes Band, Seitenwände) teilen sich Seitenflächen und
  flimmern; gekippte Kästen als Streifen stecken ineinander. Regeln beim Bauen: Innenteile sitzen ZWISCHEN den
  Außenteilen und ein paar Zentimeter zurück; Zierbänder sind dünne Platten davor und schmaler als ihr Träger;
  Deckel haben einen Zentimeter Luft; Gestreiftes ist EINE Fläche mit gemalter Textur. Vor dem Abschluss jedes
  neue Bauteil von beiden Seiten und von schräg unten ansehen.
- **Eine Figur als Person erkennbar machen** (Dönermann): Farbe an KOPIEN der Materialien ändern (sonst färbt man
  jeden Gast in derselben Farbe um), und wo kein Licht des Saals hinkommt, in der eigenen Farbe leicht leuchten lassen
  — im ersten Bild waren Haut und weiße Kochmütze fast schwarz. Bart als eine Schale knapp über der Kopfhaut.
- **Wasser ohne Loch im Boden** (Pool, Runde 24): durchscheinende Wasserfläche knapp über einem hellen, selbst
  leuchtenden Kachelboden; Figuren sinken in der Szene ein (`f.tauch`), der Boden verdeckt den Rest. Kamera,
  Namensschild und Klick-Laufen müssen dieselbe Tiefe mitnehmen (`meinBoden`). Zustände wie „im Wasser“ und „nass“
  rechnet jeder Browser aus der Stelle der Figur — kein Serverzustand nötig. Sitzplätze an neuen Orten hängt man
  hinten an `SITZE` (beide Seiten) und gibt ihnen eine eigene Höhe; alles, was „sitzt“ voraussetzt (Chips,
  Flaschendrehen, Tests mit der Zahl der Plätze), dabei durchgehen.
- **Zu zweit im Saal (Runde 22, 25.11.2026): von der Seite ansehen und nachmessen.** Ist der Prüf-Browser selbst
  einer der beiden, steht die Kamera hinter ihm und verdeckt alles. Zwei Bots machen die Geste, der Browser schaut
  von der Seite zu (Prüfskript `k26.cjs`). Hände, die sich treffen sollen, nicht am Bild schätzen: Weltposition
  ausgeben (`_zwei().haende`). Dabei gefunden: (1) Hände hängen 0,48 tiefer als der Halter der Figur
  (`HAND_TIEF`) — wer eine Hand an eine Stelle im Saal legt, rechnet `(y − FUSS) / GROESSE + HAND_TIEF`.
  (2) Ein fester Platz für andere Figuren (Tisch, Sofa) muss in der Bildschleife gesetzt werden: Der Saalstand mit
  dem Platz gilt als älter als die letzte gemeldete Stelle, die Figur blieb daneben stehen. (3) Die Richtung dabei
  fest setzen, nicht weich drehen — die alte gemeldete Richtung zieht sonst jedes Bild dagegen und beide Blenden
  treffen sich in der Mitte (die Figur schaute 90° daneben).
- **Unsichtbare Zeichen nie als Zeichen in den Quelltext** (`​`, ` ` …): Das Schreibwerkzeug setzt die
  echten Zeichen ein, ein Zeilentrenner bricht dann den regulären Ausdruck und KEIN Test lädt mehr. Zeichenklassen
  nehmen (`\p{Cf}`, `\p{Zl}`).
- **Ein Fenster über dem Bild, das nur Tasten braucht, ist kein Fenster:** Gesten zu zweit laufen über 1/2/3 am
  Fadenkreuz und E zum Mitmachen — die Maus bleibt gefangen. Nur was Text braucht (Sprechblase), öffnet ein Feld,
  pausiert die Szene und fängt die Maus danach wieder (`weiter`).
- **„Geht durch“ bei schneller Physik: alles, was sich bewegt, in Teilschritten rechnen** (Airhockey, 25.11.2026).
  Der Puck lief in Teilschritten, der Schläger sprang je Schritt am Stück (bis 23 cm) — kamen sich beide entgegen,
  lagen sie nach einem Schritt aneinander vorbei. Nachstellen als Test: beide mit vollem Tempo aufeinander zu, viele
  Abstände durchprobieren (`airhockey.test.js`). Dazu zwei Dinge, die genauso aussehen: Die Anzeige des eigenen
  Schlägers muss dasselbe Höchsttempo haben wie der Server, und eine gedrosselte Meldung (höchstens 30 je Sekunde)
  muss die letzte Stelle nachreichen, sonst steht der Schläger am Server woanders als im Bild.
- **Ein Möbel größer machen heißt: alles drumherum neu ausmessen.** Der größere Airhockey-Tisch schob Stehplatz und
  Kamera in die Klo-Wand dahinter (Bild: oben ein Streifen Saal, unten grau). Gefunden mit dem Dev-Haken
  `_kamera(nx, ny)` (Kamera-Ort und was an einer Bildstelle zuerst getroffen wird). Vom eigenen Platz aus ansehen,
  nicht nur von der Seite; Stellen wie „Start bei 0,8“ aus dem Tischmaß ableiten statt als Zahl stehen lassen.
- **Winkel, die ohne Ende wachsen, brechen das Überblenden** (25.11.2026). `%` liefert in JS für negative Zahlen
  einen negativen Rest; `winkelLerp` fand deshalb nicht den kürzesten Weg, sobald der Ausgangswinkel viele
  Umdrehungen über dem Ziel lag (rechte Stange: `f.r = time * 0.85`). Wer herunterkam, drehte sich bei den anderen
  weiter, bis der Winkel abgebaut war. Rest immer doppelt nehmen (`((x % m) + m) % m`). Eine Meldung wie „dreht sich
  dauernd“ erst als Fehler prüfen, bevor man sie als Wunsch liest — hier wurde zuerst ein Kreisel gebaut, den niemand
  wollte.

### Partykeller, Runde 27: Raum, DJ-Schlange, Sprachchat (gelernt am 26.11.2026)

- **Sperrflächen für Möbel nie überlappen lassen.** Je Sofa und Tisch ein Rechteck: Wo zwei sich überschnitten (Sofas
  über Eck, Tisch neben Sofa), schob das eine in das andere und wieder zurück — gefunden hat es der Test, der jede
  Sperrfläche von ihrer Mitte aus verlässt. Je Sitzgruppe EINE Fläche; zur Wand hin unendlich, sonst ist „hinter das
  Sofa“ der kürzeste Weg hinaus.
- **Ein Schriftzug aus `schrift()` ist so breit wie sein Bild, nicht wie sein Text.** „VIP“ füllt ein Viertel der
  768 Punkte — mit Breite 1,4 m waren die Buchstaben 35 cm groß. Die Breite nach dem Text wählen (5 m für „VIP“).
- **Was an der Wand hängen soll, an die Wand rechnen** (Wandmaß minus ein paar Zentimeter), nicht an die Kante des
  Bodens davor: Die Empore endete 25 cm vor der Wand, das Schild hing an ihrer Kante in der Luft.
- **Bekommt ein Raum ein Obergeschoss, alles ansehen, was an der Wand darüber hing.** „BAR“ stand seit der Empore auf
  Kniehöhe zwischen den VIP-Sofas und war von unten verdeckt — niemand hatte es bemerkt.
- **Eine Reihenfolge von Leuten braucht einen Grund, warum der Wechsel nicht wehtut.** Die DJ-Schlange allein hätte
  nach jeder Übergabe Stille gebracht (der Neue muss erst zum Pult und Lieder suchen). Deshalb merkt man beim Warten
  Lieder vor; sie werden bei der Übergabe die Playlist, und im Ausklang läuft das erste schon im Übergang an.
- **Stumm über einen Regler, nicht über die Spur des Mikrofons.** Mit `track.enabled = false` misst auch der eigene
  Pegelmesser nichts mehr — Push-to-talk, Selbsttest und Pegelanzeige brauchen ein offenes Mikrofon und einen
  Regler (0/1) erst vor dem Ausgang. Den Selbsttest am selben Punkt abgreifen, dann hört man sich MIT Filter.
- **Tasten für eigene Belegung über `e.code`** (Lage der Taste), Namen fürs Menü aus `e.key`; die Tasten des Spiels
  als Liste ablehnen. Der Hörer zum Festlegen sitzt am Fenster in der Einfangphase und stoppt das Ereignis — sonst
  schließt Esc oder M dabei das Menü.
- **Ein Hook, der eine später definierte Funktion braucht, gehört hinter sie** („Cannot access before
  initialization“ merkt weder Lint noch Test). Wieder beim Einfügen per Skript passiert, diesmal vor dem Laden bemerkt.
- **Zeitgeber des Servers laufen im Test nicht mit der Test-Uhr.** Ein Übergang zwischen zwei Liedern schließt im
  Betrieb per `setTimeout`; im Test mit eigener Uhr `party.wechselFaellig(…)` von Hand rufen, sonst hängt alles
  Folgende im offenen Übergang.

### Partykeller, Runde 27c: Aussehen am Konto (gelernt am 26.11.2026)

- **Was automatisch entsteht, darf nie gegen Gewähltes gewinnen.** Jeder frische Browser würfelt einen Blob. Hinge
  daran die Zeit von jetzt, überschriebe der zweite Browser das Konto mit Zufall. Deshalb: Zeit 1 für alles nie selbst
  Geänderte, die echte Zeit erst bei einer eigenen Änderung; bei Gleichstand gewinnt das Konto.
- **Zusammengehöriges als EIN Block mit einer Zeit** (Name, Blob, Stäbe, Sachen), nicht Feld für Feld: Sonst mischt
  sich der Hut vom einen Gerät mit dem Outfit vom anderen.
- **„Leer“ neu prüfen, wenn der Stand ein neues Stück bekommt.** Ein Browser ohne Favoriten galt als leer und meldete
  gar nichts — das selbst gewählte Aussehen wäre nie am Konto angekommen.
- **Nach der Übernahme vom Konto alle drei Stellen nachziehen:** Speicher, Anzeige (React-Zustand neu laden) und
  Server (`pk:profil`). Prüfen mit zwei getrennten Browsern, nicht mit zwei Tabs (die teilen sich den Speicher).

### Partykeller, Runde 28: VIP-Pass (gelernt am 26.11.2026)

- **Ein zweites Abo bekommt eigene Tabellen, nicht eine Spalte im ersten.** Die Abo-Tabelle hat die Twitch-ID als
  Schlüssel — ein zweiter Plan hätte das erste Abo überschrieben. Der Plan steht an Stripes Abo (`metadata.plan`);
  danach entscheidet der Webhook, wohin er schreibt. Test: beide Abos nebeneinander, eins endet, das andere bleibt.
- **Rechte im Spiel kommen aus der Anmeldung hinter dem Socket** — als Funktion, die bei jedem Betreten neu gefragt
  wird, nicht als Wert vom Verbindungsaufbau: Wer gerade gekauft hat, soll den Pass ohne Neustart haben.
- **Jede Stelle suchen, die das alte Recht kennt.** Der Server ließ VIPs auf die Empore, die Szene nicht: Dort stand
  noch „nur mit Pass vom Betreiber“ (`darfVip` in Keller.jsx). Gefunden erst beim Hinaufgehen zu Fuß im Prüfstand.
- **Was nur mit Pass geht, gesperrt zeigen statt verstecken** (Stücke mit „· VIP“, Effekte ausgegraut, Abfahrt-Knopf):
  So sieht man, was es gibt — und der Server lässt es trotzdem nicht durch, wenn jemand die Sperre umgeht.
- **Grenzen senken, ohne etwas wegzunehmen:** Der Speicher fasst die große Zahl; die kleine gilt nur beim Anlegen.
  Wer mehr hat (oder dessen Pass ausläuft), behält alles und kann nur nichts Neues dazulegen.
- **Prüfstand mit Rollen:** Die Attrappe liest die Rolle des Browsers aus einem Cookie (admin, vip, gast) und
  beantwortet `/api/billing/status` passend — so lässt sich derselbe Ablauf als Gast und mit Pass durchspielen.
- **Neues Bezahlprodukt = Rechtstexte im selben Zug** (AGB und Widerruf, beide Sprachen, Liste der Leistungen aus
  derselben Quelle wie der Kauf-Dialog).

### Partykeller, Runde 27f: Käfige fliegen, Partytänze (gelernt am 26.11.2026)

- **Was sich als Ganzes bewegen soll, bekommt vor dem Verschmelzen eine eigene Gruppe.** `verschmelze` fasst nur die
  direkten Meshes einer Gruppe zusammen; Teile in einer Untergruppe bleiben beweglich und werden für sich verschmolzen
  (Käfige in `oben3d.js`). Das Ziel zum Anklicken bleibt außerhalb der Gruppe am Boden.
- **Eine Unterseite, die man sehen soll, liegt unter dem Boden des Teils, nicht darin.** Die Leuchtscheibe unter dem
  Käfig lag 4 mm über dem unteren Deckel des Podests und war von unten unsichtbar.
- **Errechnete Tänze am Blob mit ganzer Figur ansehen, vier bis sechs Bilder je Schleife nebeneinander.** Der Kopf
  des Blobs ist groß und die Arme kurz: Hände „über dem Kopf“ landen neben dem Kopf, eine Hand tief vor dem Bauch
  verschwindet vor dem Körper. Handziele deshalb seitlich und nach vorn legen (z ≥ 0,3).
- **Bot-Namen im Prüfstand ohne Leerzeichen** — der Name steckt im Token, und der Server lehnt es sonst als
  ungültige Sitzung ab.
- **Jede Änderung am Kopf eines Menüs auch bei 420 px Breite ansehen.** Das Namensfeld (15 Zeichen breit) machte den
  Kopf breiter als das Tablet; weil die Spalte des Rasters `auto` war, ragte das ganze Menü am Handy rechts hinaus.
  Raster-Spalten am Handy als `minmax(0, 1fr)`, Felder im Kopf dürfen schrumpfen.
- **Ein Reiter zeigt oben, was man jedes Mal braucht; Einmal-Einstellungen gehören zugeklappt darunter** (`<details>`),
  Hinweise höchstens ein Satz. Der Sprachchat-Reiter hatte sieben Abschnitte mit Absätzen — dem Nutzer zu kompliziert.
- **Nie einen Proxy direkt um ein Modul legen (`import * as x` → `new Proxy(x, …)`).** Im gebauten Paket ist das Modul
  eingefroren; gibt der Proxy für eine Funktion etwas anderes zurück als das Original, wirft der Browser einen
  TypeError („'get' on proxy … read-only and non-configurable“). Im Entwicklungsmodus und in den Tests fällt das nicht
  auf. Ziel des Proxys ist ein leeres Objekt (`new Proxy({}, …)`), gelesen wird aus dem Modul (Spieleabend,
  `zimmerSzene.js`, Fehlerprotokoll 26.11.2026).
- **Fertige Bauteile aus anderen Spielen vor dem Einbau zählen.** Ein Boxenturm aus den Stream-Szenen hat 107 Meshes in
  Untergruppen; `verschmelze` fasst nur direkte Kinder an, also blieb er unberührt: vier Türme = 430 Zeichenaufrufe
  von 980. `verschmelzeTief(wurzel, { ausser })` legt den ganzen Baum je Material zusammen (was sich bewegt, ausnehmen).
- **Ein Helfer, der bei jedem Aufruf ein neues Material baut, macht das Verschmelzen wirkungslos.** `matt("#2a2d38")`
  dreimal gerufen = drei Materialien = drei Zeichenaufrufe. Gleiche Angaben → dasselbe Material (Speicher im Helfer;
  ausgenommen Durchscheinendes und Texturen, die später einzeln verändert werden).
- **Erst je Gruppe ausblenden und nachzählen, dann je Material zählen** (`l1`–`l3` im Scratch): Die Vermutung „die neuen
  Räume und die Straße“ war falsch — sie kosteten zusammen unter 100 Aufrufe.
- **Ein echter Spiegel (`Reflector`) zeigt nur, was sichtbar ist — die eigene Figur in der Ich-Sicht also nicht.** Sein
  `onBeforeRender` umhüllen und die Figur für das Spiegelbild kurz einblenden. Und ihn nur einschalten, solange man
  im Raum steht: Er zeichnet die Szene ein zweites Mal (WC: +140 Zeichenaufrufe).
- **Skripte nie mit `node -e` nachbessern** — auch nicht „nur eine Stelle“: Die Anführungszeichen gingen beim
  Durchreichen durch die Shell kaputt (Runde 30). Datei mit dem Edit-Werkzeug ändern, dann `node --check`.
- **„Raum“ heißt für den Nutzer: Wände, Decke, Tür.** Mit Trennwänden abgeteilte Ecken auf einer offenen Fläche zählen
  nicht (VIP-Räume, Runde 31). Neue Räume als Anbau wie das WC: eigener Block, Türloch in Saalwand UND Außenschale,
  begehbare Fläche je Zimmer plus Durchgang, Kamera in den Wänden halten.
- **Schriftzüge immer an etwas befestigen** (Tafel, Wand, Kabine) und prüfen, ob dahinter etwas ist. Eine Schrift vor
  freiem Himmel wirkt schwebend, auch wenn sie nur 30 cm über einer Kante hängt.
- **Was an einer Fassade steht, gegen ihre Vorderkante samt Schildtafel rechnen**, nicht gegen die Wandmitte — und
  lange Dinge (Fahrräder) mit ihrer ganzen Länge.
- **Nie eine Zeile per Zeilennummer ersetzen, nachdem ein Skript die Datei verändert hat.** Die Nummer aus dem `grep`
  davor stimmt dann nicht mehr: So wurde in `Keller.jsx` die Zeile mit dem Maustempo überschrieben (27.11.2026; der
  Lint zeigte es als „not defined“). Immer über den Text der Zeile ersetzen.
- **Nach jeder Änderung am Server den Prüf-Server neu starten.** Die Attrappe lädt `keller.js` beim Start; läuft sie
  noch vom vorigen Lauf, prüft man den alten Stand und hält den neuen für kaputt (Geheimnisse, 27.11.2026).
- **Was auf einer oberen Ebene anklickbar sein soll, gehört in `zielOben`.** `zielIm` kehrt für jede Ebene außer dem
  Saal sofort dorthin zurück; ein Ziel weiter unten in `zielIm` wird oben nie erreicht (Automaten, 27.11.2026).
- **Was unten in der Halle sichtbar bleiben soll, darf nicht in einer Gruppe des Saals hängen.** Tief unten blendet
  `unterwelt` alle Kinder von `root` aus außer der Technik — die Käfige brauchten eine eigene, ausgenommene Gruppe.
- **Sperren doppelt: im Browser, damit nichts ruckelt, und im Server, damit sie gilt.** „Aus dem fliegenden Käfig
  steigt niemand aus“ steht als reine Zeitregel im Server (`kaefigFliegt`) mit Test; der Browser fragt gar nicht erst.
- **Türrahmen vor die Wandfläche setzen, nie in die Laibung.** Pfosten und Sturz genau im Türloch teilen ihre Flächen
  mit den Kanten des Lochs — das flackert beim Drehen (VIP-Türen, Runde 32). Wie im WC: Rahmen ein paar Zentimeter
  vor der Wand, Schwelle 1 cm über beiden Böden, Türblatt als eigenes Teil davor.
- **`ichHoch()` enthält die Höhe der Ebene.** Wer wissen will, ob jemand fliegt oder springt, zieht `ebeneHoch` (und
  im Whirlpool `poolTief`) ab. Sonst gilt jeder auf der Empore als fliegend: Die Kamera wurde seit Runde 25 auf den
  Bereich der Luke geklemmt und hing bis zu 9 m weg über dem Saal. Kamera-Fehler auf oberen Ebenen deshalb immer mit
  `_kamera().ort` gegen die eigene Stelle nachmessen, nicht nur im Bild ansehen.
- **Figuren mit Skelett nicht per Hülle (Box3) ausmessen**: Die Hüllen der Teile stimmen nicht mit dem Bild überein
  (gemessen 3,3 m für einen gut 2 m großen Blob). Maße einstellbar bauen (`ROLL`, `BETT.lage`) und nach Bildern stimmen.
- **Liegen und Rollen**: Der Halter der Figur dreht sich um einen Punkt 0,55 m über den Füßen. Für eine Drehung um die
  eigene Achse `rotation.set(x, y, z, "YXZ")` (erst Richtung, dann Kippen) und danach die Reihenfolge auf "XYZ"
  zurückstellen; zum Rollen die Figur im Halter um ihre Mitte verschieben, sonst taucht der Kopf in den Boden.
- **Prüfstand: der eigene Eintrag im Saalstand ist oft alt.** `pk:status` (Sachen, Stäbe) geht nur an die anderen —
  wer seine eigene Hand prüfen will, liest Hinweis oder Menü, nicht `__pkView().leute`.
- **Instanzen im Prüfstand an der Form erkennen, nicht an der Zahl**: Nach „54 Instanzen“ gesucht, fand das Skript ein
  festes Bauteil und meldete „kein Ballon bewegt sich“ (Runde 33). `geometry.parameters` mitprüfen.
- **Was der eigene Browser an seinem Ort ändert, muss der Server absichern, wenn es für alle zählt.** Ein Tab im
  Hintergrund rechnet nicht mit (kein Bild, kein `bewege`): Der von der Security Hinausgeworfene meldete nie den neuen
  Ort. Jetzt setzt der Server ihn selbst (Zeitgeber mit `unref`, damit Tests nicht warten) und der Browser per Zeitgeber.
- **Prüfstand: Kamera nicht direkt hinter jemanden am Eingang stellen** — dort liegt die Brücke der Empore dazwischen,
  das Bild zeigt nur Geländer. Bei Einsätzen am Eingang von der Tanzfläche aus Richtung Tür schauen.
- **Echte Lampen gegen das Schwarzlicht**: Das Schwarzlicht senkt die Belichtung der ganzen Szene. Eine Lampe, die dabei
  hell bleiben soll, muss stärker werden (`uvBleibt`), nicht nur ungedimmt — sonst wirkt sie trotzdem dunkel.
- **Jedes unsichtbare Ziel braucht sein eigenes Material**, wenn seine Gruppe verschmolzen wird: Zwei Ziele mit
  demselben Material werden zu EINER Form zusammengelegt und aus der Szene genommen — das Fadenkreuz trifft dann
  keines mehr (Taxi und Kaugummiautomat, Runde 35; im Prüfstand sofort gesehen, weil E nichts tat).
- **Prüfstand: Das Menü braucht beim ersten Öffnen länger.** Nach M eine Sekunde warten, bevor auf Reiter und Knöpfe
  geklickt wird — sonst landet der Klick ins Leere, ohne Fehler, und das Event startet nie (Razzia, Runde 35).
- **„Höher stellen“ bei etwas, das sich bewegt, erst auf den Stand beziehen.** Bei den Käfigen meinte der Nutzer das
  Podest, nicht die Flughöhe bei „Dach auf“ (Runde 29 falsch gelesen). Bei zwei Lesarten kurz beide nennen.

### Partykeller, Runde 36: Achterbahn (gelernt am 27.11.2026)

- **Leute auf einer fahrenden Plattform: rechnen wie im Stand, zeichnen mit der Matrix.** Lauf, Grenzen, Sprünge und
  Kamera bleiben in Saal-Koordinaten (man läuft auf der Fläche herum, als stünde sie); erst ganz am Ende des Bilds
  kommen Halter, Namensschild und Kamera mit `position.applyMatrix4(M)` und `quaternion.premultiply(Q)` an ihren Ort.
  Danach `rotation.z = 0` setzen, bevor im nächsten Bild nur y und x neu gesetzt werden — sonst wandert die Drehung mit.
- **Die Matrix muss aus demselben Stand kommen wie die der Plattform.** Die Technik setzt die Plattform erst in
  `saal.update` am Ende des Bilds; wer ihre Matrix früher im Bild liest, bekommt die vom vorigen Bild — bei 30 m/s
  stehen die Figuren dann einen halben Meter neben dem Zug. Die Szene rechnet die Matrix selbst aus `fl.bahn`.
- **Ein Kasten „als Hintergrund“ (ohne Tiefe, zuerst gezeichnet) verdeckt nichts.** Die Unterwasser-Halle sollte die
  Röhre durch ihre Wände lassen — dafür schwebten LED-Wand und Schiene über der Erde im Wasser. Richtig: undurchsichtige
  Wände mit Löchern genau dort, wo die Röhre sie schneidet (aus der Oberfläche der Röhre gerechnet).
- **Der Boden der Stadt ist nur von oben eine Fläche.** Von unten (Tunnel, Wasser) sieht man durch ihn alles darüber —
  Häuser, Saal, Leute. Unter der Erde den Saal ausblenden (`unterwelt.update ausblenden`) und Figuren/NPCs verstecken.
- **Loch im Boden für eine Röhre etwas größer als sie**, nicht kleiner: Ein Streifen Boden in der Röhre zeigt sich als
  zwei dunkle Linien quer durch den Tunnel.
- **Strecke erst als Zahlen prüfen, dann bauen**: kleinster Abstand zweier Streckenteile, Abstand zu Haus und
  Hochhäusern, größte Drehung je halben Meter (ein Ruck am Looping-Ausgang fiel so vor dem ersten Bild auf).

### Partykeller, Runde 37: Rutsche, Spaßraum, Bulle (gelernt am 27.11.2026)

- **Oben gibt es eine eigene Zielsuche.** `zielIm` springt für jede Ebene außer dem Saal sofort in `zielOben` — ein
  neues Ziel auf Dach oder Empore muss dort hinein, sonst trifft das Fadenkreuz es nie (Rutsche, erst übersehen).
- **Reichweite zählt ab der Kamera**, die 4 m hinter einem steht: Große Dinge, vor die man sich stellt (Bulle), brauchen
  mehr als `GREIFWEITE + 1,5`.
- **Prüfstand: E über `_benutze()`**, nicht über die Taste — ohne gefangene Maus rechnet das Fadenkreuz nicht mit.
  Vorher mit `_ziel()` nachsehen, was getroffen wird.
- **Tiefer Boden draußen braucht ein Loch im Boden der Stadt** (er liegt bei −0,12 m und ginge quer durch die Halle) und
  eine Höhenrechnung, die alle schon benutzen: Der Spaßraum hängt an `poolTief` (Ebene 0), damit stimmen Figuren,
  Kamera und Schilder ohne weitere Stellen.
- **Spielbarkeit als Zahlen**: Für den Bullen erst Spieler simulieren (nichts tun, zappeln, mittel, gut — mit 0,15 s
  Reaktionszeit). Ohne Reaktionszeit hält ein Rechenspieler ewig; deshalb braucht es eine Endphase (ab 40 s rasend).
- **Was über einem Weg hängt, mindestens 3 m hoch** (Figuren sind 2,6 m groß): Die Wendel ragte erst über den
  Beckenrand — der Test prüft das jetzt für die ganze Rutsche.

### Partykeller, Runde 38: Spielgeräte, Bulle, längere Achterbahn (gelernt am 27.11.2026)

- **Drei neue Spielgeräte über EINEN Zustand anbinden, nicht je Spiel neue Sonderfälle.** Das Airhockey hängt an rund 30
  Stellen (`hockeyVon`, Kamera, Maus, Hände, Sperren …). Greifautomat und Kicker teilen sich `p.geraet = { art, seite }`
  am Server und `geraetVon` in der Szene; Darts braucht gar keinen Server-Zustand (zielen ist Sache des eigenen
  Browsers, geworfen wird nur von der Wurflinie). Bei einem neuen Gerät: Eintrag in `geraetAktion` (Klick/E/Leertaste),
  Maus in `onMaus`, Kamera, Hände, fertig.
- **Ein Prüfskript liest den Saalstand (`__pkView()`) — der ist für Geräte alt.** Kran, Kicker und Pfeile gehen als
  eigene Ereignisse direkt in die Szene; im Saalstand steht das erst nach dem nächsten vollen Stand. Viermal „nichts
  gefangen“ war deshalb nicht zu deuten. Was der Server wirklich sagt, mit einem mithörenden Bot prüfen.
- **Eine Grenze, die nur für den Anfang gedacht war, wirkt auf der ganzen Strecke.** Das sanfte Anfahren war als
  √(2·a·s) über die ganze Länge gerechnet: Mit dem langen Kettenlift kam der Absturz nur noch auf 66 km/h. Wird eine
  Strecke länger, jede Begrenzung mit `s` darin nachsehen (Prüfskript `bahnpruef.mjs`: Tempo und Zeit je Abschnitt).
- **Strecke erst als Zahlen, dann bauen — auch nach jeder Änderung.** Gefunden vor dem ersten Bild: Zufahrt und untere
  Windung der Helix auf gleicher Höhe an derselben Stelle; Röhre hinter dem Looping 14 m neben seinem Einstieg (zwei
  Röhren brauchen 2 × 8 m + 1); Kurven über 3,4 rad/s.
- **Eine Röhre muss eine Wand quer durchstoßen.** Kommt sie fast parallel zur Wand oder durch eine Ecke herein, wird das
  Loch ein langer Schlitz, der über Decke und Nachbarwand hinausragt. Der Test prüft jetzt jeden Punkt jedes Lochs
  gegen die Fläche seiner Wand.
- **Unbeleuchtete Körper aus `MeshBasicMaterial` sind Umrisse**: Die treibenden Brocken im Weltraum waren flache
  Sechsecke. Helligkeit je Fläche in Eckfarben backen (`vertexColors`, mit `instanceColor` zusammen).
- **Gleichmäßig gezeichnete Formen wirken gemalt** (Kruste der Lava als Fünfecke, Lavafälle als Streifen mit Lücken).
  Unregelmäßige gefüllte Flecken mit weichem Rand, nahtlos über den Rand gemalt; Vorhänge, die zur Seite auslaufen.
- **Am echten Gerät nachsehen, wie es gespielt wird**: Am Kicker steht man an der Längsseite, die Stangen schieben
  quer. Dann ausrechnen, wie weit der Griff fährt — mit kurzen Stangen wäre er in die Bande und in den Spieler gefahren
  (Stangen 2,6 m, Stehplatz 2,1 m von der Mitte).
- **Steuerung so, dass die Taste den Punkt in ihre Richtung schiebt.** Beim Bullen musste man vorher die Taste der Seite
  drücken, zu der man fiel — mit zwei Richtungen wäre das nicht mehr zu begreifen. Spielbarkeit wieder simulieren (mit
  0,15 s Reaktionszeit); „gar nichts tun“ darf nicht fast so lange halten wie „gut gegenhalten“ (Lösung: wer schief
  sitzt, kippt weiter).
- **Patch-Pläne mit leerem Ersatz**: Mein Skript erwartete nach „====“ eine Zeile; ohne Ersatz verschluckte ein Stück
  das nächste, und Server-Code landete in einer JSX-Datei. Das Skript zählt jetzt die Kopfzeilen gegen die gelesenen
  Stücke und bricht ab.

### Partykeller, Runde 39: Flipper, Spaßraum nur VIP, Plakate (gelernt am 26.11.2026)

- **Ein gesperrter Bereich braucht am Server Ablehnung, nicht Begrenzung.** Mit `begehbar(x, z, vip)` allein landete
  ein Schritt ohne Pass in den Raum beim nächsten erlaubten Punkt — im Saal hinter der Wand. Richtig: Schritt in die
  Sperrzone → Position bleibt, wer schon drin ist (Pass abgelaufen) → fester Punkt davor (`SPASS_RAUS`).
- **Ein Hinweis an einer Grenze muss vor der Grenze auslösen.** Der Bereich „Hinweis an der Tür“ lag hinter der
  Hofkante (z < 3,7) — die Begrenzung hielt die Figur vorher an, der Hinweis kam nie. Im Prüfstand mit echten Tasten
  laufen (`keyboard.down("KeyW")`), nicht mit `_gehe`: das Hinlaufen plant den Weg nur bis zur Grenze und probiert nie
  den Schritt darüber.
- **Ein gekipptes Spielfeld braucht ein mitgekipptes Gehäuse.** Brett 0,12 rad geneigt auf einem waagerechten Kasten:
  das vordere Drittel samt Klappen lag im Kasten. Wanne, Leisten und Kante in die Gruppe des Bretts, Beine vorn kürzer.
  Ansichten eines Geräts immer im Prüfstand mit Bild abnehmen, bevor die Spielbarkeit geprüft wird.
- **Leertaste an einem Gerät ist nicht Springen.** Der Abzug am Flipper setzte dieselbe Merker-Variable wie das
  Springen — die eigene Figur sprang mit, ihr Kopf schob sich groß ins Bild. Beim Springen `!geraetVon.has(ich)` prüfen.
- **Plakate mit Bildern aus dem Spiel**: im Prüfstand alles außer der Zeichenfläche ausblenden (`visibility: hidden`
  für alle Elemente, die die Zeichenfläche nicht enthalten), mit Bots Leben ins Bild bringen (Reiter auf dem Bullen),
  Ausschnitte mit sharp auf die doppelte Größe der Bildfläche des Plakats.

### Partykeller, Runde 41: Leistung, Kippboden (gelernt am 26.11.2026)

- **Kosten je Gruppe messen: ausblenden und Zeichenaufrufe vergleichen** (`k-leistung2.cjs`) — aber nie Lichter: Ein
  Licht ein- oder auszuschalten lässt den Browser die Materialien neu übersetzen, und in diesem Bild fehlen Teile
  (jedes Licht „kostete“ scheinbar 24 Aufrufe). Teure Gruppe gefunden: die Spaßraum-Geräte, auch vom Saal aus hinter
  der Wand gezeichnet — die Kamera-Lage entscheidet jetzt, ob sie sichtbar sind.
- **Was sich nur als Ganzes bewegt, zusammenlegen**: Kuscheltiere (16 Kugeln je Tier) und Kicker-Figuren (fest auf der
  Stange) je Material verschmelzen — sieht gleich aus, kostet ein Bruchteil.
- **Nach einer Änderung am Server die Attrappe neu starten** (`attrappe.cjs` lädt keller.js beim Start): „Unbekanntes
  Event“ hieß nur, dass sie noch den alten Stand hatte.
- **Spielgefühl per Simulation über viele Muster abstimmen** (`kippsim.mjs`, 50 Zufallszahlen): „wer nichts tut“
  gegen „wer gegenhält“. Erste Zahlen: niemand fiel je herunter (Gefälle wechselte zu schnell, Reibung zu hoch).
  Danach zeigte der Test, dass man auf der wieder flachen Fläche zehn Sekunden weiterrutschte — Reibung abhängig von
  der Neigung (haften, wenn fast eben).
- **Ein neues Bewegungs-Event als Spielart eines vorhandenen bauen** (Kippboden = party.flug mit `kipp`): Zähler, Rand,
  Mitnehmen der Leute gibt es dann schon — aber jede Stelle durchgehen, die an „läuft ein Flug“ hängt (Käfige fliegen
  mit, Düsen, leichte Sprünge, Bühne hebt sich, Landen, Feuerwerk-Knopf) und dort ausnehmen.

### Partykeller, Runde 42: Fenster, Glasfläche, Trichter, Laserkäfig (gelernt am 27.11.2026)

- **Was sich bei einem Event bewegt, in den Bauraum einrechnen.** Die gläserne VIP-Fläche sollte zuerst an Stahlseilen
  von der Decke hängen — bei „Dach auf“ fährt aber die vordere Klappe samt Traverse und Scheinwerfern 7 m nach vorn
  (bis z 9,3) und hätte die Seile durchschnitten. Vor dem Bauen jede Klappe, Plattform und Bahn durchgehen, die durch
  den neuen Raum fährt (`dach.js` Klappen, `technik.js haenge`, Achterbahn, Kippboden).
- **Schräge Streben am Trichter nachgerechnet statt angesehen:** Auffahrt und Rückweg kamen ihnen bis auf 3,5 m nahe
  (Zug 6,6 m breit). Bei Bauten an einer Bahn den Abstand jedes Teils zur Strecke ausrechnen — die Bilder hätten es erst
  bei der Fahrt gezeigt.
- **Eine Tafel, die von zwei Seiten gelesen wird, braucht zwei Bilder.** Dasselbe Canvas auf Vorder- und Rückseite
  zeigt die Seiten auf der Rückseite vertauscht (Airhockey-Tafel, vom Nutzer gemeldet).
- **`lookAt` für Teile an der Figur geht nicht** (es rechnet in Weltkoordinaten): Augenringe der Maske mit
  `quaternion.setFromUnitVectors(Z, richtung)` im Raum des Kopfs drehen.
- **Eigene Augen statt fremder ausrichten:** Die Blob-Augen sind je Gesicht verschieden groß (bis 0,115 Halbmesser,
  eins zentral) — Ringe um sie herum lagen halb dahinter. Unter einer Haube `ohneAugen` und eigene Augen malen.
- **Ein Gerät, das größer ist als gedacht, an seiner Figur messen:** Am Andreaskreuz (Balken 2,3 m) lagen die oberen
  Manschetten auf Kopfhöhe der 2,6 m großen Figuren — die Hände verschwanden hinter dem Kopf. Die Hände aus der Lage
  der Manschetten rechnen (`(y − FUSS) / GROESSE + HAND_TIEF`) und das Gerät der Figur anpassen, nicht umgekehrt.
- **Fenster zwischen zwei Räumen = drei Wandschichten:** Saalwand (Fläche), Außenschale (Kästen) und die Wand des
  Nachbarraums. Alle drei bekommen das Loch, dazu eine Laibung durch den Hohlraum (5 mm vor jeder Wandfläche) und Rahmen
  auf beiden Seiten. Rahmenteile ineinander stecken lassen, nie Stirnfläche an Stirnfläche.
- **Was nur bei Sicht gezeichnet wird, braucht eine neue Sichtregel, wenn ein Fenster dazukommt** (`fensterImBild`:
  Frustum der Kamera gegen eine Box ums Fenster). Und alles, was bisher an der Wand hing, wo jetzt das Fenster ist,
  umhängen — die Flipper-Bestenliste stand mitten in der Öffnung.
- **Ich-Sicht beim Fliegen:** Kamera an den Kopf der eigenen (unsichtbaren) Figur, Drehung = Halter · halbe Drehung um y,
  weich hinein und heraus. Auf dem Bauch liegend war das Bild drei Sekunden schwarz (Pflaster) — dort den Blick heben.
- **Eine neue Begehfläche verschiebt „die nächste Fläche“:** Tests, die einen Punkt in der Luft auf die Empore schieben
  ließen, landeten auf der neuen Glasfläche. Solche Tests beschreiben den alten Grundriss — Punkt anpassen und die neue
  Fläche mitprüfen.
- **Drehung des Zugs ohne die Schiene:** Für den Trichter dreht sich nur die Lage des Zugs (`dreh`, um seine Hochachse),
  Schiene und Röhren rechnen weiter mit `oben`/`rechts`. Jede Zusatzdrehung muss auf ganzen Umdrehungen enden, sonst
  springt der Zug am Ende des Abschnitts.
- **Schneller heißt: die Grenzen des Tests werden knapp.** Höhere Energie in Kurven (Lava) und eng gewundene Teile
  (Trichtergrund) trieben die schnellste Drehung über 3,4 rad/s; abgefangen mit weiterem Trichtergrund, Bremsen in der
  Wand und Rollen, die erst 28 m nach einer Kehre beginnen. Tempo in Hallen gegen deren Mindestzeit im Test abwägen.

### Partykeller, Runde 43: Leinwand auf der Bühne, Spaßraum-Bildschirme, Vollbild (gelernt am 27.11.2026)

- **Ein Video-Loch, das mitfliegt, braucht keinen neuen Player** — nur ein zweites Loch und eine Weiche in
  `videoEcken` (saalSzene.js): Steht die Leinwand oben (`technik.schirmOben`), liefert sie die Ecken, und zwar auch über
  dem Dach (`ueberall`). Immer nur eins der beiden Löcher offen lassen, sonst schneidet das andere ein Loch ins Bild.
- **Text auf einer großen Leinwand nach der Entfernung bemessen:** Eine Kopfzeile von 55 cm über dem Video war aus
  15 m Abstand nicht zu lesen; erst 78 cm Kopf mit 56-px-Titel (auf 1024 × 576) reichten. Mit einem echten Titel prüfen
  (`pk:party { art: "titel", nr }`, die Nummer aus den Ereignissen des Bots) — „…“ sagt nichts über die Lesbarkeit.
- **Ein Bild für mehrere Bildschirme:** Die drei Spaßraum-Bildschirme teilen eine Textur aus `technik.js` (`infoTex`),
  gemalt nur, wenn sich Titel/DJ ändern. Das Material darf mit dem Rest verschmolzen werden — die Textur ändert sich in
  der Form, nicht die Form selbst.
- **Vollbild auf `document.documentElement`, nicht auf die Spielhülle:** Dialoge, Rückfragen und der YouTube-Player
  hängen teils per Portal an `document.body` und wären im Vollbild einer Unter-Fläche unsichtbar. Auf iPhones gibt es
  kein Vollbild für Seiten — Knopf nur, wenn `fullscreenEnabled`.
- **Im Prüfstand nicht während „Dach auf“ umstellen:** `_ebene` in den Spaßraum blieb ohne Wirkung, solange die
  Fläche flog (die Aufnahmen zeigten weiter die Stadt von oben) — Aufnahmen anderer Räume vor dem Event oder in einem
  neuen Saal machen.

### Partykeller, Runde 44: Kamera-Leinwand, Seile statt Säulen, Funkenvorhang (gelernt am 27.11.2026)

- **Eine zweite Kamera kostet Zeichenaufrufe, nicht Pixel.** Das Kamerabild (512 × 288) kostete 3–6 ms im Browser —
  fast so viel wie das Hauptbild, weil es dieselben 200–360 Aufrufe macht (gemessen mit `performance.now()` um das
  Zeichnen; die Bildrate ungebremst mit `--disable-frame-rate-limit`). Kleiner rechnen hilft dann nichts. Was half:
  feste 24 Kamerabilder je Sekunde statt jedes Bild, weniger auf langsamen Rechnern (geglättete Bilddauer), nur wenn
  eine Leinwand im Bild ist (Frustum gegen die Fläche, Eltern sichtbar), kurze Sichtweite im Saal. Nach dem Hauptbild
  zeichnen und `scene.matrixWorldAutoUpdate = false` spart die zweite Matrix-Runde (brachte hier wenig, schadet nicht).
- **Was in ein eigenes Bild zeichnet, braucht dieselben Programm-Varianten wie der Spiegel** (ohne Tonemapping,
  Arbeitsfarbraum — für jedes Render-Target gleich): Die Kamera wartet auf `spiegelBereit`, dann gibt es keinen Ruckler.
  Beim Zeichnen aus: die Flächen mit dem Kamerabild selbst (sonst liest und schreibt die Grafikkarte dasselbe Bild),
  die Spielkamera mit allem, was an ihr hängt (`camera.visible = false` blendet ihre Kinder aus), andere Spiegel. An:
  die eigene Figur (in der Ich-Sicht sonst unsichtbar).
- **Kamerafahrten als reine Rechnung aus der Serverzeit** (`kamera.js`): Alle sehen denselben Schnitt, und der Test
  prüft Fahrten gegen alles, was im Weg sein kann — Luke, Loch im Boden, Leinwand (Blick durch ihre Fläche: Gegenprobe
  ohne die Korrektur fand 47 von 400 Stellen). Eine Umlaufdauer, die sich unterwegs ändert, lässt den Winkel springen,
  weil die Serverzeit riesig ist — feste Dauer nehmen.
- **Etwas an die Decke hängen, wo beim Event Klappen fahren:** Alles durchgehen, was unter der Decke fährt (Klappe knapp
  unter der festen Decke, Traverse, Scheinwerfer, Kugel) und Schrägseile zu Ankern außerhalb der Luke rechnen; den
  Abstand zu jedem Teil als Zahl. Dabei aufgefallen: Die alten Seile am Pfad standen im Weg der offenen Klappe.
- **Eine größere Leinwand braucht neue Pfosten:** Neben der Leinwand war kein Platz mehr auf der Bühne; hinter ihr nur
  dort, wo die Scheinwerfer der hinteren Traverse beim Schwenken nicht hinkommen (je ~0,45 m um ihren Drehpunkt).
- **Teilchen-Effekte aus der Ferne prüfen:** Der Funkenvorhang sah aus 4 m dicht aus, aus 12 m wie eine dünne
  Punktlinie — Größe und Menge nach dem Bild von der Mitte der Tanzfläche wählen.

### Partykeller, Leistung schärfen ohne Unterschied im Bild (gelernt am 29.11.2026)

- **`renderer.info` zählt nur den letzten `render()`-Aufruf** — Kamera-Leinwand und Spiegel zeichnen danach. Zum Messen
  `renderer.render` umwickeln und je Bild aufsummieren (Prüfstand `zaehler.js`), sonst springen die Zahlen um Hunderte.
- **Zwischen zwei Läufen schwankt die Bildzeit um ±1,5 ms.** Kleine Wirkungen nur im selben Browser im Wechsel messen
  (Schalter-Haken an/aus, je 5 s, vier Runden — `ab.cjs`); große (Untergeschoss 15 → 2 ms) sieht man auch so.
- **„Gleich aussehen“ beweisen, nicht schätzen:** dasselbe Bild im selben Moment zweimal in ein Ziel zeichnen — mit und
  ohne Änderung — und Pixel zählen (`_sichtVergleich`, `_schattenVergleich`). Bildschirmfotos nacheinander taugen nicht
  (Lichter bewegen sich). So fiel auf, dass Teile der Bühnentechnik über das Dach ragen.
- **Verdecktes nicht zeichnen:** je Ort (Untergeschoss, Dach mit Luke zu, Saal) die Gruppen ausblenden, die man von dort
  nie sieht — nur für das eine Bild, danach zurück; nie Lichter oder Gruppen mit Licht (Shader). Versteckte Gruppen
  brauchen auch keine Matrizen: `updateMatrixWorld` als eigene leere Funktion, danach `delete`.
- **three.js 0.186 rechnet den Shader-Zustand neu, sobald ein Material abwechselnd ins Hauptbild und in ein eigenes
  Ziel gezeichnet wird** (Farbraum, Tonemapping, Lichtstand des verschachtelten Aufrufs) — je Material, je Wechsel. Das
  kostet bei Spiegel und Kamera-Leinwand einen guten Teil der Rechenzeit; vermeiden ließe es sich nur mit anderem Bild.
- **Ein Spiegel (Reflector) zeichnet mitten im Hauptbild:** dabei `scene.matrixWorldAutoUpdate = false` — die Matrizen
  stimmen schon (wie bei der Kamera-Leinwand).
- **Neue Material-Varianten übersetzt die Grafikkarte im Bild ihres ersten Auftritts** (je zwei: Hauptbild und eigenes
  Ziel). Vorab mit Probe-Figuren und `compileAsync` (auch mit gesetztem Ziel), `debug.checkShaderErrors` nur beim
  Entwickeln. Welche Programme neu sind: `renderer.info.programs` vorher/nachher vergleichen (`programme.cjs`).
- **Kleine Schattenwerfer** (Knöpfe, Ringe) liegen im Schatten des Körpers oder unter einem Punkt der Schattenkarte —
  unter 10 cm abschalten (gemessen 0 Pixel), aber nicht bei Formen mit `frustumCulled = false` (Hüllkugel stimmt nicht).

### Partykeller, Runde 61: Hänger ohne Bildlücke, Vorab-Laden, Bildschirm-Illusion, Absagen (gelernt am 2.12.2026)

- **„Hänger“ heißt nicht immer Bildlücke.** Am Aufzug stand die Kamera 176 ms still, während die Figur weiterlief (eine
  Kamera-Regel), und sprang dann. Neben den Lücken auch Figur und Kamera je Bild mitschreiben und dafür echt laufen
  (Taste W) — `_stell` umgeht den Fehler.
- **`compileAsync` übersetzt nur Programme.** Formen und Texturen schickt three.js erst beim ersten Zeichnen an die
  Grafikkarte (sichtbar über `renderer.info.memory` je Bild). Vorab-Zeichnen in einen Bildpunkt des Schirms, nie in ein
  eigenes Ziel; Portionen über `layers` (Lichter mit auf die Ebene, keine Gruppe mit Licht einblenden) und nur langsam
  wachsen lassen — 300 Teile auf einmal brauchten 123 ms (`saalSzene.js vorabLaden`).
- **Sichtregeln für draußen hängen an offenen Türen** (Blick durch Saal und Fensterfront): mit offenen und geschlossenen
  Türen per Pixelvergleich prüfen.
- **Bildschirm-Illusion (Würfel):** den Sehstrahl je Bildpunkt aus `cameraPosition` rechnen
  (`rd = normalize(vWelt − cameraPosition)`), nahe Ebenen analytisch schneiden — so passen alle Flächen an den Kanten, und
  Spiegel/Kamera-Leinwand stimmen von selbst. Himmelskörper brauchen die Sonne im Rücken des Betrachters, sonst sind sie
  schwarze Scheiben. Wachsende Wände per `scale` mit Shadern in Weltkoordinaten brauchen keinen Schacht.
- **Eine neue undurchsichtige Wand hält Durchsichtiges nicht ab** (Laser, Kegel, Nebel, Namensschilder): Liste aus der
  Technik herausgeben und für die drinnen ausblenden — an die Wandhöhe gehängt, nicht erst an „dicht“.
- **„Nimmt er nicht“ war eine Absage, die nach 3,6 s verschwand.** Erst den Weg der Fehlermeldung ansehen, dann die
  Technik. Antworten auf Sammel-Aktionen brauchen Zahlen (neu, schon da, gesperrt, passte nicht) und gehören dauerhaft in
  das Fenster, in dem geklickt wurde.
- **„Betrifft nur, wer mitspielt“** ließ sich an einer Stelle lösen (`dabei(v, ich)` fürs Bild) plus Empfängerlisten im
  Server. Bei jedem neuen Spiel im Club gleich so bauen: nichts für den ganzen Saal, das nur eine Gruppe will.
- **L-förmiger Raum und Kamera:** ein Grenz-Rechteck um alles plus „gesperrtes Viertel“, aus dem die Kamera auf der Linie
  zur Figur herausrückt; je ein Rechteck je Raumteil lässt sie an der Naht springen. Dach in L-Form als EIN ausgezogenes
  Stück. „Steht etwas im Baufeld?“ per Strahlenraster, nicht über Hüllkästen (verschmolzene Formen haben riesige).
- **Flächen-Prüfer gegenprüfen** mit einer absichtlich deckungsgleichen Probe-Fläche; Durchsichtiges zählt er nicht.
- **Der Flächen-Prüfer über die ganze Welt gehört an den ANFANG jeder Runde** (statt 16 gemeldeter Funde waren es 54
  Paare), und jeder Zustand einzeln (das Geländer gibt es nur bei „Dach auf“). Funde am Welt-Ursprung oder weit unter
  der Welt zuerst als geparkte oder nie gesetzte Instanzen prüfen (Schießbuden-Enten lagen in der Tanzfläche).
- **Prüf-Bibliotheken dürfen keine Einstellung bei jedem Seitenaufbau festschreiben** (die Ansicht „ich“ überschrieb so
  jede Wahl). Auf einen Dialog warten, bevor man ihn wegklickt — `__pkSzene` gibt es schon vor der Musik-Frage.
- **Prüf-Vite aus dem Scratch-Ordner:** `createServer` aus `Frontend/node_modules/vite` mit `configFile` starten bzw. vite
  mit vollem `file:///`-Pfad importieren; `watch: null` schirmt Zwischenstände anderer Stränge ab (nach eigenem Edit neu
  starten). Prozesse auf Windows über `Get-NetTCPConnection` finden. three im Prüf-Browser: Pfad aus dem übersetzten
  Quelltext einer Szenen-Datei lesen (`* as THREE from "…"`).
- **Videos (Frontend/scripts/partykellerVideos):** Aufnahme per Screencast geht im Partykeller ohne Fenster (55 Bilder/s).
  Gäste aus Node rutschen/fallen nicht (diese Physik rechnet jeder Browser nur für die eigene Figur). `socket.once("connect")`
  hängt, wenn die Verbindung schon steht. Im Hochkant-Bild brauchen Gästeringe eine Lücke zur Kamera.
- **Sechs Stränge parallel** gingen diesmal ohne gebrochene Seiten: eigene Ports/Ordner, kurze Edits, Sicherung vorher,
  Log/Plan/Notizen nur vom Hauptstrang, Hinweis per Nachricht, wenn ein Strang die Zeile eines anderen ändert. Leistung
  parallel zu anderen messen verfälscht Millisekunden — belastbar sind dann nur Aufrufe, Dreiecke und Vorher/Nachher im
  selben Lauf.

### Partykeller, Runden 63–64: VIP-Band, Tablet als Gerät, Lagen aus Nachbarn rechnen (gelernt am 2.12.2026)

- **Was an einer Wand neben einem anderen Bauteil hängt, die Lage aus dessen Maßen rechnen** (Plakat zwischen
  `KLO.tuer.z1` und `schachtRechteck(0).z0`), nicht als Zahl: Das VIP-Plakat steckte im Aufzugschacht, weil der Schacht
  zwei Runden später an dieselbe Wand kam. Beim Umsetzen prüfen, was davorsteht (eine Pflanze verdeckte es genau mittig).
- **In JSX nie `a || zahl()` als Bedingung**: Gibt die Funktion 0 zurück, zeigt React eine „0“ (stand unter jedem Stück
  der Umkleide). Immer `> 0` oder `!!`.
- **Gesperrt heißt nicht `disabled`, wenn man verkaufen will:** VIP-Felder bleiben anklickbar (`aria-disabled`) und
  sagen, wo es den Pass gibt; ein einheitliches Bauteil (`ui/VipBand.jsx`) statt verstreuter „· VIP“-Texte.
- **Ein neues Gerät um vorhandene Bauteile legen:** den inneren Bildschirm weiter `.pk-tablet` nennen, dann gelten alle
  `pk-t-…`-Styles; Größen in einer eigenen CSS-Datei mit höherer Spezifität überschreiben statt `theme.css` umzubauen.
- **`height: 100%` unter `display: grid; place-items: center` ohne feste Zeile wächst mit dem Inhalt** — am Desktop
  fällt es wegen `min()` nicht auf, am Handy rutscht das Dock unter den Rand. Dem Elternteil `grid-template-rows:
  minmax(0, 1fr)` geben.
- **Ladebildschirm, der wirklich wartet (Runde 66):** Die Szene meldet ihren Aufbau (`onAufbau`), die Seite öffnet erst
  bei „im Saal UND fertig“. Prüfen mit einem Wächter je Bild (`evaluateOnNewDocument` + rAF: Deckblatt weg, aber
  `_vorabLaden()` noch null → Verstoß) — beim ersten Betreten und beim Neuladen mit Code. Immer eine Zeit-Sicherung, damit
  niemand vor einer ewig geschlossenen Tür steht. Ändert sich ein Knopf, den ein Skript anklickt (dreh.cjs), mitziehen.
- **Eine vorgerenderte Unterseite macht die Elternadresse zum Ordner** (`/partykeller/info` → `dist/partykeller/`). Ohne
  eigene index.html antwortet nginx auf `/partykeller` mit 301 + 403. Spiele mit vorgerenderter Unterseite brauchen
  deshalb eine vorgerenderte Fassung ihrer Startadresse (`window.__vorrendern` → nur der Startbildschirm, ohne 3D);
  prerender.js bricht inzwischen selbst ab, wenn das fehlt. `vite preview` zeigt das Problem nicht (liefert die
  Haupt-index.html aus) — die Datei direkt öffnen oder gegen nginx prüfen.
- **Prop-Namen vor dem Einhängen suchen:** `onLaden` gab es an der Szene schon (Laden-Häuschen) — eslint `no-dupe-keys`
  fand es; ohne Lint hätte die zweite Zeile die erste still überschrieben.
- **Ein Muster, zwei Ausgaben:** Was als SVG im Fenster und als Canvas-Bild in 3D gleich aussehen soll (Neon der
  Tablets), als reine Linienliste in einer eigenen Datei rechnen (`tabletLook.js`) und zweimal zeichnen.
- **Geteiltes Material an einer Figur vor dem Entsorgen ablösen:** `entsorge(f)` räumt alles unter der Figur ab — ein
  Teil, das sich alle teilen (Tablet in der Hand), vorher `removeFromParent()`, sonst übersetzt three.js es für alle
  anderen neu.
- **Was zur Figur gekippt ist, sieht man von hinten nicht** (der Körper ist davor). Für ein Prüfbild eine eigene Kamera
  aus `T = await import("/node_modules/three/build/three.module.js")` an Lage und Normale des Teils ausrichten, mit
  `_renderer().render(_scene(), cam)` zeichnen und gleich danach `toDataURL` nehmen.
- **Build nur aus PowerShell** (`npx vite build --outDir <scratch>`): aus Git Bash bricht er mit „No matching HTML proxy
  module“ ab (Laufwerksbuchstabe), und ohne `--outDir` überschreibt er `dist`.

### Partykeller, Runde 62: fertiger Prüfstand, „falschrum“ erst ansehen, Technik versenken (gelernt am 2.12.2026)

- **Der Prüfstand liegt im Projekt:** `Frontend/scripts/partykellerVideos/attrappe.cjs` + `vite.video.mjs`, Ports über
  `PK_VIDEO_PORT` / `PK_VIDEO_VITE` (je Strang eigene). Rollen per Cookie `pkrolle`, `window.__pkSocket` sendet als die
  eigene Figur (`pk:party { art: "video" }` lässt Musik „laufen“ ohne YouTube). Nicht mehr je Sitzung neu bauen.
- **Ein Wort wie „falschrum“ erst im Bild klären, aus der Richtung, aus der man kommt.** Im Code standen die Raketen
  richtig herum; verkehrt war die ganze Rampe (Schild zur Wand, Raketen hintereinander, Deckel darüber). Vier Ansichten
  aus 3 m Abstand zeigten es sofort, die erste Nahaufnahme gar nichts.
- **Steht etwas in einer Wand, die nur zeitweise da ist, fährt es weg statt zu verschwinden** (`technik.js versenke`):
  Tiefe aus der eigenen Hüllbox, Hindernis mit `weg` abschalten, und alles, was aus dem Teil herauskommt (Flammen,
  Flocken), in der Zeit sperren — sonst entsteht es aus dem Nichts.
- **Der Aufzug-Halt ist je Etage frei wählbar** (`AUFZUG_HALTE` mit eigenem `w`, an Seite und Server): „steht
  ungünstig“ ist eine Zeile an zwei Stellen plus Wandlücke. Wandstücke 1 cm in die Schachtwand enden lassen.
- **Dinge in der Hand brauchen in selbstleuchtenden Räumen (Eisbar) einen Eigenanteil**, sonst sind sie fast schwarz;
  durchsichtige Hüllen nur schwach leuchten lassen (sonst Milchglas vor dem Inhalt). Im Raum fotografieren.
- **Was am Gesicht anliegt**, gegen Bemalung (Kopf + 6 mm) und Ledermaske (Kopf + 16 mm) prüfen; Probe-Raster nur mit
  Köpfen, untere Reihen näher zur Kamera.
- **Gesperrte Knöpfe im Tablet** brauchen `.pk-tablet .klasse:disabled`, sonst macht die allgemeine Regel sie blass —
  auch das laufende, nur anzeigende Feld.
- **Ports prüfen mit `Get-NetTCPConnection`**, nicht mit netstat aus Git Bash: Eine zweite Attrappe starb unbemerkt an
  EADDRINUSE, und der Test lief gegen den alten Server. `_benutze()` wählt in der Aufzugkabine keine Etage (echte Taste E).

### Partykeller, Runde 60: Flächen-Prüfer, Zonen-Ketten, Räume zum „Fahren“, sieben Stränge (gelernt am 2.12.2026)

- **Flächen in derselben Ebene findet jetzt ein Werkzeug, nicht mehr nur das Auge.** Nach jedem neuen Bauteil im
  Prüfstand `await page.evaluate(() => __pkSzene._flaechen({ x, z, r }))`; fertig ist es bei 0 Funden. Ohne Angaben
  läuft es über die ganze Welt, mit `abstand: 0.02` für Kulisse, die man nur von weit sieht. Ausgeblendetes prüfen,
  während es zu sehen ist. Gebrauchsanweisung oben in `Partykeller/scene/flaechenPruefung.js`.
- **Woher die Funde kamen** (Buden, Billardtisch, Lukas, Bierpong, Casino-Tücher): ein Teil reicht genau bis zur
  Oberkante des Teils, das auf ihm sitzt; Kästen gleicher Breite stecken ineinander; kreuzende Linien gleicher Höhe;
  ein schwarzer Zylinder als „Loch“, dessen Deckel in der Plattenebene liegt; ein Belag nur 2 mm über dem Träger
  (reicht nah, nicht aus einigen Metern → 8 mm + `polygonOffset`). Unterseiten zählen mit (Leiste 1 cm tiefer).
- **Rezept Bude/Kasten:** Rückwand über die ganze Breite, Seitenwände stumpf an ihre Innenseite, Innenteile mit 2 cm
  Luft, Deckel mit Überstand, Schild als eigene Tafel AUF dem Dach (unter dem Vordach sieht man es nur halb),
  Gestreiftes als EINE gemalte Fläche. **Loch in einer Platte:** die Platte mit Loch als ein Stück ausziehen, kein
  Deckel darüber; Deckel und Seiten über `geometry.groups` zweifarbig.
- **Neue Zone:** jede Kette durchgehen, die nach der Zone fragt — Kamera-Grenzen (`AUS`), Kamerahöhe, `raumBei`,
  Sichtregeln, Lautstärke, Ziel-Suche. Fehlt ein Fall, greift stumm der Saal (Zoom auf der Festwiese landete im Club;
  aus der Eisbar wurde der ganze Club mitgezeichnet).
- **Ziele in der Ansicht von hinten:** Der Strahl aus der Bildmitte trifft auch Dinge zwischen Kamera und Figur. Ein
  Treffer gilt nur vor der Figur und nah genug an ihr; Zielkästen in beiden Ansichten, vier Richtungen und mehreren
  Neigungen prüfen.
- **Was eine andere Datei per Index abfragt, am Index aus den Daten ablegen** (`indexOf`), nie per `push` in
  Baureihenfolge (vertauschte Türen).
- **Ein Raum, in den man „fährt“ (Aufzug):** an jedem Halt derselbe begehbare Raum; bei geschlossener Tür die Figur
  relativ zur Tür umsetzen (Lage und Blick), Mitfahrende im selben Bild, die Ziel-Etage kurz vor dem Öffnen schon
  zeichnen. Die Sonderregel an der Tür muss genau an der Kante beginnen, an der die normale Kollision endet.
- **Schnelles Spiel übers Netz ohne Dauerfunk (Eishockey):** Stand = „Puck lag um `ab` bei x/z mit Tempo“, jeder
  rechnet weiter; der Server rechnet das Tor voraus und stellt einen Wecker.
- **Abzeichen in echter Größe ansehen** (15 px): Stufen, die sich nur in kleinen Farbtupfern unterscheiden, sind
  dort gleich. Ein Band um den Körper als Kegelstumpf-Streifen, nicht als Ring (sonst ein Draht).
- **Sieben Stränge parallel:** ging, aber die Zwischenstände brachen die Seite der anderen zeitweise (halber
  Aufzug-Umbau). Jeder Strang braucht eine eigene Prüf-Welt (Sicherung + eigene Dateien + dieselben Ersetzungen,
  per `load`-Hook im Prüf-Vite; Vite danach neu starten, der Hook bleibt im Cache). Der Flächen-Prüfer hätte VOR den
  anderen Strängen fertig sein müssen. Das Nutzungslimit brach fünf Stränge mitten im Edit ab — beim Fortsetzen
  zuerst Lint/Tests und halbe Edits prüfen. Schlusstest im gemeinsamen Stand ist Pflicht (fand die Casino-Tücher).
- **Nie Module, die beim Laden eine Datenbank öffnen, mit `node -e require` „kurz prüfen“** (ein Strang öffnete so
  `Backend/data/stream_scenes.db`); in Tests die DB-Variable auf `:memory:` setzen.
- **Der erste `_stell`/`_ebene` nach dem Laden wird von der Ankunft überschrieben:** einmal setzen, warten, noch
  einmal setzen. Screenshots erzeugen selbst Bildlücken — Lücken in einem Lauf ohne Bilder messen.

### Partykeller, Runde 59: vier Stränge parallel, Dunkelheit, ferne Räume, Himmel (gelernt am 30.11.2026)

- **Vier Forks gleichzeitig ging gut** (Casino, Verstecken, Eisbar/Billard, Festwiese/Aufzug), mit diesen Regeln: eigene
  neue Dateien je Strang; gemeinsame Dateien nur per Edit an KURZEN eindeutigen Zeilen (längere Blöcke änderte
  zwischendurch ein anderer); eigener Prüfstand je Strang (Ports 33x1/53x1, `hmr: false`, eigener Unterordner); Plan,
  Update-Log und Notizen schreibt nur der Hauptstrang aus den Berichten; vorher den ungetrackten Ordner sichern (der
  Partykeller liegt nicht in git). Kaputte Zwischenstände anderer nur im eigenen Prüf-Vite flicken (transform-Plugin),
  nie in der Projektdatei. Am Ende einmal alles zusammen testen und im Spiel ansehen.
- **Dunkel ohne neue Lichter:** Belichtung senken und die eine Lampe um denselben Faktor verstärken. Was `toneMapped:
  false` hat oder einen eigenen Shader, rechnet die Belichtung nicht ein — nur fürs Zeichnen dimmen und zurücksetzen
  (Objekte merken, nicht Materialien: die Technik tauscht Materialien im Takt). 3 % linear sind auf dem Bildschirm noch
  ~20 % Helligkeit; „aus“ ≈ 0,5 %. `compileAsync` übersetzt nur Sichtbares — was erst später erscheint, kurz sichtbar
  machen, vorab übersetzen, wieder verstecken.
- **Himmel mitbewegen:** Horizont-Schein, Sterne, Mond, Wolkendecke wandern mit der Kamera, sobald man weiter als ihr
  Halbmesser hinauskommt (Achterbahn bis 407 m, Horizont-Zylinder 395 m = „Nebelwand, sieht aus wie die Map Border“).
- **Ein Raum jenseits der Sichtweite der Kamera** (Aufzugkabine 700 m entfernt, Sichtweite 460 m) kostet ohne eigene
  Sichtregel nichts. Namensschilder ferner Figuren brauchen dort eine eigene Ausnahme, sonst scheinen sie durch.
- **Geheimes aus dem Netz halten:** Orte der Versteckten bekommt der Sucher vom Server nur aus der Nähe (Saalstand und
  jede Positionsmeldung filtern); eine gedrosselte Meldung nachholen statt verwerfen. Die verdeckte Dealerkarte wird
  nicht übertragen.
- **Wer den Ort einer Figur am Server setzt** (Gerät, Platz am Tisch), schickt ihn auch mit `ortMelden` — der Saalstand
  allein verliert bei den anderen gegen die letzte Laufmeldung.
- **Namensschilder prüfen nur `zoneBei`:** Räume, die dort zum Saal zählen (WC, Anbau), brauchen `erreichbar` aus
  raeume.js. Ein neuer Raum in `FLAECHEN` verändert, wohin `begehbar` ferne Punkte schiebt (Tests mit „absurden“
  Punkten anpassen). Flächen, die Seite und Server genau vergleichen, auf Zentimeter runden.
- **Unsichtbare Zielkästen** nicht vor eine Theke ragen lassen (Ich-Sicht steht sonst darin, der Strahl trifft
  nichts) und bis auf Augenhöhe bauen; mit `_ziel()` an mehreren Stellen und Neigungen prüfen.
- **InstancedMesh:** `instanceColor` vor dem ersten Bild anlegen (sonst grau); bei bewegten Zielen vor dem Raycast
  `boundingSphere = null`. Kleine farbige Teile im dunklen Raum mit `MeshBasicMaterial`.
- **Blob-Maße für Räume und Fahrgeschäfte:** Augenhöhe 2,25 m, Figuren 2,6 m — Gondel, Kabine, Billardkugeln
  (1,7-fach) danach bemessen.
- **Rundenzeiten im Prüfstand** über die geteilten Zeit-Objekte in der Attrappe verkürzen (die Seite rechnet mit der
  Serverzeit); Prüf-Vite lädt beim ersten Aufruf manchmal neu — vor dem zweiten Browser auf `__pkSzene` warten.

### Partykeller, Runde 58: Ausnahmen über den ganzen Ablauf, Kamera im Kreis, Prüf-Vite (gelernt am 30.11.2026)

- **Wer bei einem Ablauf eine Sonderrolle hat, braucht sie für den ganzen Ablauf — nicht nur, solange ein Zustand
  dauert.** Die gestürzte Person war vom „alle vor die Tanzfläche stellen“ nur ausgenommen, solange sie lag; die Spritze
  kam mitten im Abschnitt des Stellens, und sie wurde danach mitgestellt („teleportiert“). Rolle am Ablauf merken
  (`einsatz3d.js patientId`), nicht aus einem kurzlebigen Zustand ableiten. Prüfen: Ort je Sekunde über den ganzen
  Ablauf mitschreiben (zwei Browser), nicht nur am Anfang.
- **Ein Kreis von Figuren um eine Person verdeckt ihre Kamera, wenn eine genau hinter ihr steht.** Die Plätze müssen
  sich mit dem Blick der Person drehen (schräg vor und hinter ihr, gerade hinter ihr frei). Wer den Blick nach einem
  Ereignis ändert (hier: Blick zur Tanzfläche nach dem Sturz), prüft mit, wer dann hinter ihr steht — im Prüfbild aus
  IHRER Sicht, nicht nur von außen.
- **Wird ein Weg doppelt so lang, die Laufzeit mitziehen** (hier Schwestern zur neuen Stelle: sonst 12 m/s). Gerade Linien
  von der Tür zum Ziel auf Hindernisse nachrechnen (Stange, Kanone, Stützen) und Wegpunkte setzen.
- **Prüf-Vite aus dem Scratch-Ordner:** `import { mergeConfig } from "vite"` findet das Paket dort nicht
  (ERR_MODULE_NOT_FOUND) — mit vollem Pfad importieren
  (`file:///c:/…/Frontend/node_modules/vite/dist/node/index.js`), die Projekt-Config ebenso über `file:///`.
- **Lage einer Stelle aus der Sicht des Nutzers übersetzen:** „nach der Treppe ganz hinten links“ = oben an der Treppe
  schaut man Richtung −z (Bühne); dort ist +x rechts, −x links. Erst die Blickrichtung am Ort klären, dann links/rechts.

### Partykeller, Runde 57: „funktioniert nicht mehr“, Kamerastoß, Geheimnis an einem Ort (gelernt am 30.11.2026)

- **„Funktioniert nicht mehr“ kann heißen: zu schwach, um es zu sehen.** Beim Basswackeln stimmten Schalter, Regler, Takt
  und Kamera — gemessen sackte sie 3 cm ab. Nachweis in drei Schritten: (1) die Werte der Rechnung je Bild auslesen,
  (2) `renderer.render` umhüllen und die Lage der Kamera nehmen, die wirklich gezeichnet wird (es gibt mehrere: Spiegel,
  Kamera-Leinwand — nach `uuid` trennen), (3) einen festen Punkt (`Vector3.project`) in Pixel umrechnen. Erst Schritt 3
  zeigte das Problem: 1,8 Pixel je Schlag.
- **Ein Kamerastoß muss drehen, nicht nur schieben.** Eine Verschiebung von Zentimetern sieht man aus 5 m Abstand kaum;
  ein kurzes Nicken (`rotateX`) bewegt das ganze Bild, gleich wie weit die Kamera hinter der Figur steht.
- **Der Partykeller-Ordner liegt nicht in git.** Für Vorher/Nachher: das alte Bündel in `Frontend/dist/assets`
  (`Keller-<hash>.js`, nach Konstanten wie `senk:.05` suchen) oder die Werte kurz zurücksetzen, messen, die Kopie aus dem
  Scratch-Ordner zurückspielen.
- **Geheimnis-Einsätze brauchen einen Ort im Saal.** Die Truppe stürmt in 3 s von der Eingangstür zum Ziel
  (`einsatz3d.js standVon`, `RAZZIA.sturm`); ein Ziel am Pool oder auf dem Dach ginge durch Wände. Vor dem Vorschlagen
  eines Auslösers prüfen, wohin die Schwestern laufen müssten — und es dem Nutzer bei der Frage dazusagen.
- **„Ganz besonderer Ort“ sichtbar machen, ohne ihn zu erklären:** ein schiefes Stück Geländer mit Absperrband über
  Kreuz. Der Browser misst, wie lange man dagegen drückt (Laufrichtung gegen die Kante, Stelle auf der Kante), der
  Server prüft Ebene, Stelle, Pass und Pause. Hält die Pause, hält das Geländer — ohne Meldung (geheim).
- **Sturz aus der Ich-Sicht:** Hängt die Kamera am Kopf, der sich beim Wurf überschlägt, sieht man nur die Decke. Für
  einen Sturz die Kamera an den Kopf setzen, aber auf den Boden blicken lassen, der näher kommt.
- **Zwei Rollen im Prüfstand = zwei Browser.** Das Cookie `pkrolle` gilt je Browser-Kontext; zwei Seiten im selben
  Kontext hätten beide dieselbe Rolle. Und wieder: nach jeder Server-Änderung die Attrappe neu starten — sonst kennt sie
  das neue Ereignis nicht, und es passiert einfach nichts.
- **Namen von Ereignissen nie doppelt belegen.** Das Geheimnis „Feuer am Sofa“ bekam als `pk:partyfx` die Art „feuer“
  — dieselbe wie der Feuer-Effekt des DJs. Der neue Zweig in Keller.jsx stand vor dem allgemeinen und fing den Effekt
  ab; die Flammenwerfer blieben aus. Vor einem neuen `art`-Namen nach ihm suchen (Server UND Seite).
- **Der Prüf-Browser hat hier „Bewegung reduzieren“** (Windows-Einstellung, der Nutzer hat sie auch). Alles, was davon
  abhängt (Blitzlicht dämpfen), sieht im Prüfstand aus wie kaputt — beide Fälle messen
  (`page.emulateMediaFeatures`), und ein Zustand „gedämpft“ darf nie wie „geht nicht“ aussehen. Achtung: Die
  Einstellungen liegen im localStorage — zweite Seite im selben Kontext erbt sie; dafür `createBrowserContext()`.
- **Kurze Blitze gegen die Bildrate absichern:** 45 ms fallen bei 20–30 Bildern je Sekunde zwischen zwei Bilder. Die
  Zeit seit dem letzten Bild abtasten (Schritte ≤ 30 ms), nicht nur den Augenblick des Bilds. Prüfen mit CDP
  `Emulation.setCPUThrottlingRate`.
- **Was am Takt hängt, muss Sprünge aushalten:** Neues Lied, anderes Tempo, Spulen setzen den Takt zurück. Ein Effekt,
  der „ab Schlag N“ läuft, wartet dann Minuten. Beim Sprung am neuen Takt dort weitermachen, wo er war.
- **Das gebaute Bündel prüfen** (dort gibt es keine Prüf-Haken): aus `Frontend` mit der Projekt-Config
  `vite build --outDir <scratch>` (eine eigene Config mit `root: "c:/…"` scheitert am Laufwerksbuchstaben:
  „No matching HTML proxy module“), dann `vite preview` mit Proxy auf die Attrappe. Messen über WebGL selbst:
  `getUniformLocation` und `uniformMatrix4fv` umhüllen und `projectionMatrix[5]` (= 1/tan(fov/2)) mitschreiben.

### Partykeller, Runde 56: Flackern, Ziele auf anderen Ebenen, Anprobieren (gelernt am 29.11.2026)

- **Nie `Zeit × veränderliches Tempo` im Shader** (oder sonstwo): Ändert sich das Tempo mit dem Bass, springt die Stelle
  um Zeit × Änderung — nach zehn Minuten Hunderte Meter je Bild, bei schneller Musik ein Stroboskop. Phase auf der CPU
  mitführen (`phase += dt * tempo`), Tempo nach einem geglätteten Wert. Ruhig ohne Musik heißt nichts: Der Fehler zeigt
  sich nur, wenn sich das Tempo bewegt. Messen statt schauen: Material allein ins kleine Ziel zeichnen, Bild für Bild
  `readPixels`, mittlere Änderung je Bildpunkt (`wandflacker.cjs`) — alt gegen neu im selben Lauf.
- **Ziele auf den oberen Ebenen laufen über `zielOben`**, nicht über den Saal-Zweig von `zielImRoh`. Was man im Sitzen
  tun kann, muss dort eigens stehen (Dach-Flasche ging deshalb nie). Prüfen: hinsetzen, `_ziel` bei mehreren Neigungen.
- **Prüfskript „isst“ nicht, obwohl es E drückt:** Im Sitzen zeigt der Blick auf den Tisch die Flasche — jedes E dreht
  sie. Für Chips vom Tisch weg schauen; `view` kennt den Bauch nicht, `pk:bauch` am Bot mithören.
- **Anprobieren nur im eigenen Bild:** der Szene den Satz mit dem Probestück geben, dem Server weiter nur, was man hat
  (eigene Figur bekommt ihre Sachen nie aus dem Saalstand zurück). Vor einer Theke ist für die Kamera „von vorn“ kein
  Platz — dafür umdrehen und beim Schließen zurückdrehen.
- **Der Takt (`technik.takt`) kann negativ sein** — am Liedanfang liegt der Taktstart kurz in der Zukunft. Wer ihn als
  Index nimmt, braucht `((x % n) + n) % n`: In JavaScript ist `-1 % 6` gleich `-1`, `liste[-1]` ist `undefined`, und
  `Color.copy(undefined)` bricht das ganze Bild ab (stehendes Bild, jede Sekunde 60 Fehlermeldungen).
- **Fehler von der Live-Seite zuordnen:** den Stapel von der Admin-Fehlerseite nehmen, das genannte Bündel
  (`/assets/Keller-<hash>.js`) in einen eigenen Scratch-Ordner laden und an Zeile:Spalte nachsehen (`stapel56.cjs`) —
  die Namen um die Stelle herum (Konstanten, Texte) führen zur Quelldatei. Vorher nicht raten: Hier lag die Ursache
  ganz woanders als beim vermuteten Auslöser (Security-Rauswurf).
- **Plakate mit Bildern aus dem Spiel:** im Prüfstand mit ausgeblendeten Bedienelementen aufnehmen
  (`page.screenshot({ type: "webp", clip })`), im Browser auf 640 px verkleinern; Texte aus den Wörtern des Spiels
  (Aufzugtafel, Pult) — nichts über den Betreiber erfinden.

### Partykeller, Runde 55: Halle, Haare, Dachterrasse, Lobby-Bar (gelernt am 29.11.2026)

- **„Catched mich nicht“ heißt: die Wand selbst muss sich bewegen.** Deko vor einer dunklen Wand (Banden, Lichtorgel)
  reicht nicht; ein Shader auf dem ganzen Zylinder (ein Zeichenaufruf, Motivwechsel im Takt, Sprung beim Drop) packt.
  Altes Motiv nur rechnen, solange überblendet wird. Ein dunkler Grundwert 0,01 wirkt nach der Farbumrechnung grau.
- **Die Fahrt durch einen Schacht dauert nur ~1,5 s** — den größten Teil der Abfahrt sieht man die Halle. Muster an
  Schachtwänden, die man aus einer Armlänge sieht, unter 0,3 m Breite halten, sonst sind es Balken.
- **Große Wesen in der Halle (Quallen) außerhalb der Bahn der Kamera** stellen (125–155 m vom Kern); eine Halbkugel mit
  Leuchtrand wirkt wie eine Glaskuppel — der Schirm braucht flache Form, Kanäle, Ring, satte Farbe.
- **Hängendes (lange Haare, Zopf) nicht an die Kopfgruppe kleben** (sticht beim Nicken in den Körper): jedes Bild im
  Raum `av.innen` neu legen, Schwerkraft aus `innen.matrixWorld`, Feder in Weltkoordinaten, dann aus der Kapsel schieben.
  Haaransatz bis an die Naht Kopf/Körper messen (Kopf und Körper haben dieselbe Farbe). Ein Material mit Bild auf einer
  Form ohne UV zeigt ein Pixel — mit alphaTest verschwindet sie.
- **Sitzen auf einer anderen Ebene:** Sitzende bekamen immer Höhe 0, und der Server prüfte nur x/z — ein Platz auf dem
  Dach war vom Saal aus „nah“. Ebene an Sitzplatz und Prüfung hängen. Alte Tests halten Zahlen fest (Sitze, Abstände).
- **Funkenwolken, die nur während eines Flugs laufen,** brauchen einen eigenen Merker, wenn man sie außerhalb startet.
- **Eine zweite oder dritte Bar:** Server `trinken` je Bar mit Ebene + Abstand, im Browser derselbe Barkeeper-Code für
  alle Nebenbars in einer Schleife; der Barkeeper im Untergeschoss wird nur gezeichnet, wenn man unten ist.
- **Raum vergrößern:** alle Stellen, die eine Kante fest eingetragen haben, über die Konstante rechnen (OBEN[4] Seite und
  Server, KELLER_HINDERNISSE, moebel.js, Tests mit der alten Zahl).

### Partykeller, Runde 54: Aufräumen beim Ausziehen messen (gelernt am 29.11.2026)

- **`geometry.dispose()` nimmt ein Mesh nicht aus der Szene** — three.js lädt die Form beim nächsten Bild einfach neu.
  Der Hoodie-Kragen hing nach dem Ausziehen weiter am Körper, weil der Bau-Helfer `teil()` nur Gruppen zum Abräumen
  merkte, die neue Kleidung aber direkt an `R` hing. Jetzt merkt `teil` jedes Mesh. Prüfen: Meshes an der eigenen
  Figur zählen (`_meshZahl()`) vor dem Anziehen, angezogen, wieder ausgezogen — muss wieder dieselbe Zahl sein.
  `renderer.info.memory` reicht dafür nicht (es zählt nur, was gerade hochgeladen ist).
- **„Dreht sich automatisch“ war nicht gewünscht:** Ansichten, die der Spieler sich anschauen will, gehören in seine
  Hand (gedrückt halten und ziehen), nicht auf einen Zeitgeber — wie beim Tänze-Rad (Vorschau unter dem Zeiger).

### Partykeller, Runde 53: Zonen nachprüfen, Namen nicht überdecken, parallel arbeiten (gelernt am 29.11.2026)

- **Eine Bedingung auf einen Wert, den es nie gibt, ist stumm:** Runde 52 fragte `zoneBei(...) === "klo"` — zoneBei kennt
  das WC gar nicht (es zählt zum Saal). Lint und Tests merken das nicht, der Nutzer schon („Musik nicht leiser“). Vor
  jedem Vergleich mit einem Namen nachsehen, ob die Funktion ihn je liefert, und das Ergebnis im Prüfstand messen
  (`_musikLaut()`: Saal 1,00 · WC zu 0,18 · an der offenen Tür 0,75).
- **Eine lokale `const` mit dem Namen eines Imports bricht zur Laufzeit,** nicht beim Lint („Cannot access 'imKlo'
  before initialization“ — dieselbe Funktion nutzte den Import weiter oben). Vor einem neuen Namen in saalSzene.js
  `grep` nach ihm.
- **Mehrere Agenten im selben Projekt:** Vite lädt die Prüfseite neu, sobald ein anderer eine Datei ändert — mitten im
  Skript stand man plötzlich wieder auf der Straße. Im Prüfstand `server.hmr: false` setzen; jede neu geöffnete Seite
  bekommt trotzdem den aktuellen Stand. Arbeitsteilung nach Dateien (Kleidung / Effekte und Laden-Backend / Oberfläche),
  geteilte Listen (teile.js, keller.js) nur per Edit mit kleinen eindeutigen Stücken.
- **Viel Auswahl übersichtlich halten:** Reiter je Körperstelle + Kacheln mit Schloss und Preis statt Auswahlfelder;
  der Weg zu einem gesperrten Stück (Kronkorken, Geld, VIP) steht in EINER Leiste (`ui/KaufLeiste.jsx`), die Umkleide
  und Laden teilen. Reine Rechnungen (Stand eines Stücks, Zufalls-Outfit) in eine eigene Datei (`umkleide.js`) — sonst
  meldet Lint `react-refresh/only-export-components`, und testen lässt es sich auch.
- **Kauf mit Geld aus dem Spiel heraus:** Die Bezahlseite in einem neuen Tab, das Fenster im Klick selbst öffnen
  (`window.open("", "_blank")`, nach dem await die Adresse setzen) — sonst blockt der Browser; Zustimmungstext wörtlich
  aus `ladenTexte.js` (passt zur Widerrufsbelehrung).
- **Eine riesige Halle wirkt durch Licht, das sich bewegt, nicht durch mehr Wand:** Banden mit Laufschrift (Textur-
  Versatz), eine Lichtorgel, deren Segmente nur ihre Farbe ändern (keine Matrizen je Bild), Leuchtstäbe als Punkte —
  zusammen zehn Zeichenaufrufe. Punkte unter 3 m sind aus 150 m Krümel; Schrift auf der Innenseite eines Zylinders
  läuft spiegelverkehrt (Textur mit negativer Wiederholung).
- **Kleidung an Gliedern als Schlauch auf den Skelett-Punkten** (blobRig gibt `armPunkte`, `beinPunkte`, `fuesse`
  heraus), nie starr anhängen — so gucken Hosen und Schuhe bei keinem Tanz heraus. `teile.update` muss NACH `av.update`
  laufen. Eine Figur anheben (Sohlen), deren Gruppe `update` jedes Bild neu setzt: nur abziehen, wenn der Wert seitdem
  unverändert ist, sonst sammelt sich der Hub.
- **Am Glied ist v = 0 am Ansatz und die Leinwand steht auf dem Kopf;** negative Wiederholung + Clamp ergibt eine
  einfarbige Fläche. Augenklappe vor riesigen Augen: das Auge ausblenden, die Klappe flach auf den Kopf.
- **Bodeneffekte:** Ein Einblend-Faktor `min(1, alter·12)` ist im ersten Bild 0 — „bei Alpha 0 wegräumen“ löschte jeden
  neuen Abdruck sofort; erst nach der Lebensdauer wegräumen. Die Kacheln der Tanzfläche liegen 5 cm hoch. Rein
  additiv verschwindet Türkis auf türkisen Kacheln (eigene Deckkraft je Abdruck). Effekte nie an den Halter der Figur
  hängen — `entsorge()` räumt alles darunter ab, auch geteilte Stoffe.
- **Ein Leck prüft man mit `renderer.info.memory`** nach mehrmaligem An- und Ausziehen (die Avatare der Probe selbst
  werden nicht entsorgt — nicht als Leck der Kleidung lesen).

### Partykeller, Runde 52: Drehfolge, Startzeit in der Zukunft, Prüfbilder von Abläufen (gelernt am 29.11.2026)

- **Drehfolge einer Euler-Drehung wird gern später im Bild zurückgesetzt:** „Liegen auf dem Rücken“ war mit „YXZ“ richtig
  gesetzt, ein Sammel-Zurücksetzen weiter unten (`rotation.order = "XYZ"`, wenn man nicht im Bett liegt, rollt oder
  fällt) kippte die Figur je nach Blickrichtung auf die Seite. Bei Blickrichtung 0 sieht beides gleich aus — im Prüfstand
  die Figur IMMER mit schräger Blickrichtung (z. B. π/2) hinlegen und von der Fußseite fotografieren.
- **Ein Ablauf mit Startzeit vom Server kann im ersten Bild „noch nicht begonnen“ haben:** Der Krankenwagen brach sofort
  ab, weil die Phase bei `sek < 0` als „vorbei“ galt. Abbruch nur bei `sek > 0` ohne Phase.
- **Prüfskript-Zeit erst nach der Vorbereitung messen:** t0 vor fünf Runden Trinken gesetzt → alle Fotos lagen nach dem
  Einsatz, und es sah aus, als käme er nie.
- **Zuschauer beim Einsatz fotografieren:** Die Szene stellt beim Einsatz alle nach vorn (auch den Prüfer). Dafür gibt es
  `_zuschauer(true)` — dann bleibt man am Platz und kann Feuerwehr und Schwestern aus 2–3 m ablichten.
- **Ein Teil, das an einer Figur hängt und sich mit ihr dreht (Schwimmtier), immer mit Blickrichtung ≠ 0 ansehen:** Die
  Ente war um 180° verdreht, der Flamingo-Hals stand im Gesicht — fiel erst von vorn mit Abstand 0 auf.

### Partykeller, Runde 51: Möbel als Sprungflächen, Laden-Stücke, Einsatz-Arten (gelernt am 29.11.2026)

- **Auf Möbel springen ohne Physik:** je Möbel eine Fläche, auf der die Mitte der Figur oben stehen kann
  (`moebel.js`), und am Hindernis eine Höhe `sprung`, ab der man darüber ist. Eine Sitzgruppe, die als EIN Rechteck
  Hindernis ist, zählt ab ihrer NIEDRIGSTEN Fläche — sonst wirft sie hinaus, wer auf dem niedrigeren Sofa steht (im
  Prüfstand: beim Loslassen der Taste stand man plötzlich 1,7 m daneben).
- **Ein Hindernis, das nur 10 cm breit ist, braucht eine feste Schieberichtung** (`raus`): Mit einem großen Schritt
  landete man hinter seiner Mitte und wurde zur Wand hin durchgeschoben.
- **Ränder, die genau aufeinanderfallen, mit einem Hauch Spiel prüfen:** 13,3 + 0,4 ist 13,700000000000001 — die Bank
  begann „knapp neben“ dem Rand der begehbaren Fläche, und niemand stand je auf ihr.
- **Herunterlaufen erst nach der normalen Begrenzung prüfen:** Wer auf der Bank gegen die Wand lief, galt als „über die
  Kante gelaufen“, weil der Punkt hinter der Wand lag. Erst Wände und Ränder rechnen, dann fragen, ob man noch oben steht.
- **Wer in der Luft die Taste loslässt, muss trotzdem landen:** Kollision lief nur beim Laufen; im Stand blieb man neben
  dem Tisch in der Sitzgruppe stehen. Jetzt läuft sie auch im Stand, solange man springt oder auf einem Möbel steht.
- **Prüfskript: `keyboard.press("Space")` springt oft nicht** — Taste runter und hoch im selben Bild. Den Haken der Szene
  nehmen (`springe()`).
- **Ein Zustand im Spiel, der über einen Wert hinaus muss, den man nie erreicht:** Volltrunken = Rausch 6 kam nie vor
  (Abklingen zwischen den Kurzen, Bar schenkt ab 5 nichts mehr aus). Schwellen im Prüfstand mit echtem Ablauf prüfen.
- **Laden-Bilder von Partykeller-Stücken:** Scratch-Probe ohne Saal (`probe.js` über die Vite-Middleware, ein oder zwei
  Blobs auf #2c2238, `window.__zeige(art, teile, skin, blick, weitMal, tiefer)`), Puppeteer nimmt das Canvas, sharp macht
  WebP. Viele Prüfbilder als **Kontaktbogen** (sharp-Raster) ansehen statt einzeln — so fielen die zu kleine Krawatte
  und das abgeschnittene Armreifen-Bild in einem Blick auf.
- **Ein vorhandener Ablauf in mehreren Arten** (Razzia → Feuerwehr, Krankenwagen): nur Art am Stand (`room.razzia.art`)
  und Aussehen je Art (Truppe je Art gebaut und gemerkt, Wagen per Materialfarbe umgefärbt, Leiter/Kreuz ein- und
  ausgeblendet); Zwischensequenz, Aufstellung und Stangen bleiben unberührt.
- **Wieder ein verschluckter Rückstrich** (regulärer Ausdruck per Heredoc-Skript) — Code mit `\` nur per Edit-Werkzeug.

### Partykeller, Runde 49: „durch Balken fahren“ nachrechnen, Tempo ohne Bremsen, leere Gegenden (gelernt am 28.11.2026)

- **„Man fährt durch Balken“ erst nachrechnen, dann bauen:** Ein Skript im Scratch (Hülle des Zugs aus `zugMatrix`,
  jede Stütze als Strecke, Slab-Test) fand drei Ursachen auf einmal — Stützen der oberen Windung im Weg der unteren, die
  eigene Schiene, die in Senken durch den 16 m langen starren Zug kommt (22 s der Fahrt!), und die Trichterwand an der
  Einfahrt. Mit bloßem Ansehen wäre nur eine davon aufgefallen. Die Prüfung gehört danach in die Bahn selbst
  (`stuetzen()` lässt weg, was der Zug kreuzt) und als unabhängige Probe (Stand alle 0,05 s) in den Test.
- **Ein langer starrer Körper auf einer Bahn:** Die Schiene hebt sich in einer Senke mit Halbmesser R vorn und hinten
  um L²/2R (L = halbe Länge). Abstand Fläche–Schiene muss darüber liegen, sonst Bögen weiter machen; auf einer engen,
  steil geneigten Kreisbahn (Trichter) wird aus der waagrechten Krümmung eine Senke „nach oben“.
- **„Nicht abbremsen“ heißt: Energiehöhe = Höhe + fester Wert.** Dann bleibt das Tempo überall gleich. Die Zeit in einer
  Halle ergibt sich dann aus der Länge — wer sie halten will, braucht mehr Weg (Runde um die Erde) statt Bremsen.
- **Wo eine Fahrt durch eine Wand von außen hinein muss:** Den Rand nicht flach lassen, sondern absenken, wo die Fahrt
  hereinkommt (hier als Schraube mit Stufe); die Stufe so weit hinter die Einfahrt, dass auch die vorderen Ecken des noch
  geraden Zugs vorbei sind (im Skript ausprobiert: 0,9 rad).
- **Lichtkegel nie in einer Farbe ohne Verlauf:** Ein gleichmäßig durchscheinender Kegel sieht im Bild aus wie eine
  graue Stange; mit einem Verlauf hell → durchsichtig (Textur, additiv) wird er Licht. Dasselbe gilt für Lichtsäulen.
- **„Man fährt ins Void“:** Was hinter dem Rand der Stadt liegt, ist schwarz — Strecken dorthin brauchen eigene Kulisse.
  Was wo steht, rein (ohne three.js) aufschreiben, damit der Test nachrechnen kann, dass der Zug durch nichts davon fährt.

### Partykeller, Runde 48: Wünsche wörtlich nehmen, Übergänge, Verbindungsabrisse (gelernt am 28.11.2026)

- **„Lichtshow einfügen für Lieder“ hieß: der DJ gestaltet sie, je Lied gespeichert** — nicht eine Show, die ich mir
  ausdenke. Bei einem Wunsch, der zwei Lesarten hat (automatisch vs. selbst gemacht), die mit dem Nutzer als Urheber
  nehmen oder kurz nachfragen; Runde 47 musste wieder heraus.
- **Alles, was an „dem laufenden Lied“ hängt, auch für das Lied im Übergang denken:** Mit Übergang (Standard 8 s) läuft
  das neue Lied schon, ist aber noch nicht `video`. Die Show kam erst danach an — die ersten Sekunden fehlten. Im Stand
  für die Seiten heißt das kommende Lied `wechsel.video` (nicht `ziel` wie am Server) — der Prüfstand fand es.
- **Ein Abriss der Verbindung ist kein Gehen.** Rechte, die an `connected` hängen (DJ am Pult), brauchen eine Wartezeit,
  sonst nimmt sie einem der Erste, der gerade danebensteht. Prüfstand: Browser schließen (die Offline-Simulation von
  Puppeteer trennt einen offenen WebSocket nicht).
- **Effekte, die bei Fahrten mitfahren sollen, an die Gruppe der Plattform hängen** (lokal rechnen, kein Ausgleich mit
  der Flughöhe); kurzlebige Teilchen (Flammen, Funken) dagegen in der Welt lassen und nur ihren Startpunkt an der
  Plattform ausrichten — auf der Achterbahn ziehen sie dann hinter dem Zug her.
- **Auf etwas springen ohne Physik:** eine Zone, die nur im Sprung (oder von oben) betreten werden darf, lückenlos an die
  Flächen ringsum anschließen; die Höhe als max(Sprung, Oberfläche) — so geht nichts durch die Decke.

### Partykeller, Runde 47: Lichtshow, Teile, die mitfahren, Abstimmen (gelernt am 28.11.2026)

- **Was auf einem fahrenden Teil hochfährt, gegen die ganze Strecke rechnen.** Die Leinwand auf der Bühne ist 6,7 m hoch,
  das Tor 5,6 m — sie darf erst draußen hoch. Statt zu raten: die Ecken mit `zugMatrix` über die ganze Fahrt in die Welt
  rechnen und gegen Röhre (Abstand zur Achse), Hochhäuser und Boden prüfen; dasselbe als Test, der die Maße aus dem Code
  liest (dann fällt er auf, wenn jemand die Leinwand größer macht).
- (Runde 48: die automatische Show war nicht gewünscht — siehe dort.) **Eine „Show“ ist ein reiner Fahrplan aus Liedstelle und Takt**, die Szene setzt ihn nur um. So ist er
  ohne Grafik testbar, alle Browser sehen dasselbe, und die vorhandenen Schalter des DJs bleiben Grenzen (Show nimmt nie
  mehr, als erlaubt ist; Blitz-Obergrenze und „dämpfen“ gelten weiter).
- **Phrasen am Liedanfang ausrichten, nicht am Takt-Anker:** Der Anker kann von einem früheren Lied stammen (Takt fest) —
  sonst beginnt jede Phrase irgendwo. `liedSchlag` zählt ab dem ersten ganzen Schlag nach dem Liedanfang.
- **Im Prüfskript Zustand aus der Seite lesen, die ihn zeigt:** `__pkView().party` war veraltet (die Party kommt als eigene
  Meldung) — die Zählung stand im Menü richtig. Erst im Bild nachsehen, bevor man einen Fehler sucht.
- **Gesten eines Einzelnen:** Bei Soloaktionen nur den Handelnden bewegen (`zweiVon` mit `solo`), den anderen nur reagieren
  lassen (`zuckt`, `ctx.klaps`) — sonst dreht sich der Getroffene zur Hand hin, als hätte er zugestimmt.
- **Alte Räume nach einem Update:** Neue Felder im Zustand des Servers (`stimmen`, `abgewaehlt`) können fehlen — beim
  ersten Gebrauch anlegen und einen Test „Raum von vor dem Update“ schreiben.

### Partykeller, Runde 46: Schnelle Spiele übers Netz, Züge, Räume (gelernt am 28.11.2026)

- **Ein Ding, das in der Luft ist, braucht je Wurf ein eigenes Teil.** Bierpong hatte einen Ball und einen Flug: Kam ein
  zweiter Wurf, bevor der erste landete, war der erste weg — und sein Becher blieb in der Warteliste stehen. Fehler wie
  „setzt sich zu früh zurück“ kommen oft von so einer Anzeige, nicht von den Regeln. Erst Server-Stand und Bild
  vergleichen (Prüfskript: nach jedem Wurf `_pong()` gegen den letzten Stand).
- **Vollständige Stände können älter sein als Einzelmeldungen.** Ein Stand trägt deshalb eine Ordnung (Bierpong: `seit` des
  Spiels + Wurfnummer), und die Seite nimmt nur Neueres. Ohne Ordnung stellte ein spätes Vollbild Becher wieder hin.
- **Schnelle Spiele mit dem eigenen Schläger: der Browser schlägt, der Server prüft.** Der Schläger wird sofort gezeigt,
  beim Server kommt er erst nach der halben Laufzeit an — der Puck war dann schon woanders. Dieselbe Rechnung auf beiden
  Seiten (`hockey.js` ↔ `airhockey.js`, ein Test vergleicht sie Zahl für Zahl), der Browser meldet den Schlag mit Zeit,
  der Server rechnet bis jetzt nach und wartet bei einem Tor gegen diese Seite kurz (250 ms).
- **Drei Fallen dabei, alle erst mit künstlicher Verzögerung sichtbar** (`r46b.cjs`: WebSocket mit 60/120 ms je Richtung
  im Browser): (1) Beim Vorausrechnen bis „jetzt“ sprang der Puck über den eigenen Schläger — auch dort den Schläger
  mitrechnen. (2) Mehrere Stände im selben Takt überschrieben einen gerade erkannten, noch nicht gesendeten Schlag — bis
  er hinaus ist, keinen Stand übernehmen. (3) Die gegnerischen Schläger fehlten in der Rechnung des Browsers: Der Puck
  flog dort durch, am Server prallte er ab, beim Abgleich lag er hinter dem eigenen Schläger. Ohne Verzögerung im
  Prüfstand sieht alles richtig aus.
- **Ein Prüfskript kann selbst Tore schießen.** Wer in der Pause durch den liegenden Puck fährt, hat ihn danach hinter
  sich — das war erst „der Fehler“, dann ein Fall für die Regeln (Schläger weicht in der Pause). Verläufe je Bild loggen
  (Puck, Schläger, letzter Stand), bevor man etwas ändert.
- **„Durch Wände bedienen“ ist eine Raumfrage, kein Abstand.** Statt jede Wand als Hindernis in den Strahl zu legen: Raum
  der eigenen Stelle und Raum des Treffers vergleichen (`raeume.js`), Türen zählen zu beiden Räumen. Den Treffer merkt
  sich der Strahl selbst (`intersectObject(s)` umhüllt) — so braucht keiner der vielen Zweige eine Änderung.
- **Extras eines Ereignisses nur zeigen, solange es läuft** — und dafür die Art des Ereignisses durchreichen
  (`flugArt`: oben, unten, bahn, kipp), nicht nur „läuft etwas“. Der Kippboden lief als Flug mit Zeit: Alles, was an
  `fl.sek` hängt (Feuerwerk, Drohnen), muss Kippboden und Achterbahn ausdrücklich ausschließen.
- **Shell-Falle:** In `node -e "…"` mit doppelten Anführungszeichen führt Bash Backticks aus (`seite` verschwand aus
  einem Kommentar). Längere Ersetzungen als Datei schreiben (`ersetzeAb.mjs` im Scratch: Text zwischen zwei Marken).

### Partykeller, Runde 45: Events, Wetter, Spaßraum-Geräte, Untergeschoss (gelernt am 27.11.2026)

- **Erst den Boden ansehen, dann aufstellen.** Hau den Lukas und die Hüpfburg standen zuerst vorn im Spaßraum — dort laufen
  aber Stufen über die ganze Breite hinauf (`SPASS.stufen`), und in der Hofmauer ist ein Fenster. Im Code stand es in
  einer Zahl, im Bild war es sofort zu sehen. Vor dem Aufstellen ein Übersichtsbild des Raums machen und die Höhenrechnung
  (`poolTief`) lesen; der Test prüft jetzt „vor den Stufen“.
- **Möbel als Hindernisse brauchen den Rand der Figur und müssen in die Wand reichen.** Ohne Rand stand eine Figur halb im
  Sofa, und `ausMoebeln` schob sie über die nächste Kante — an der Wand also in die Wand. Rechteck bis hinter die Wand
  ziehen, dann bleibt nur die Kante zum Raum. Der Test schiebt die Mitte jedes Möbels und prüft, wo die Figur landet.
- **Teile, die sich bewegen, nie als direkte Kinder einer Gruppe, die verschmolzen wird.** Der Spaßraum verschmilzt seine
  direkten Teile je Material — Klotz und Kissen des Lukas hätten dasselbe Rot und wären zu einer festen Form geworden.
  Eigene Gruppe je Gerät; dort nur das Feste verschmelzen.
- **Wer in einem Lichtkegel steckt, sieht ihn von innen.** Der Strahl des Ufos war beidseitig gezeichnet: Der Gast im
  Strahl sah alles milchig. Nur die Außenseite zeichnen (von außen sieht er genauso aus).
- **Abläufe, die mehrere Figuren bewegen, als Bahn aus Zeit und Startpunkt** (`tornado.js tornadoBahn`): Jeder Browser
  zeichnet alle Gepackten selbst (flüssig, ohne auf Positionen zu warten), der eigene Browser schiebt nur `meinOrt` mit.
  Winkel als Integral der Drehgeschwindigkeit schreiben, sonst springt die Figur beim Wechsel der Phase (Test: höchstens
  0,4 m je Bild).
- **Wetter ohne Server:** Alles aus der Serverzeit (Abschnitte mit festem Zufall) — Achtung, die Wolken ziehen vor dem
  Schauer auf: auch den nächsten Abschnitt prüfen, sonst springt der Himmel an der Grenze. Zum Prüfen ein Dev-Haken, der
  die Zeit des Wetters verstellt (`_wetterZeit`).
- **Blitze aus 200–340 m Entfernung brauchen Dicke (2,4 m) und Dauer (0,35–0,5 s)** — und ein Nachflackern des Himmels,
  sonst verpasst man sie. Grenze für Blitzlicht beachten (hier 2 in 0,2 s; gedämpft nur schwach).
- **Ein Prüfskript sucht den Knopf über seinen Text:** „Anstellen“ hieß „Ich will auflegen“ — der Teleport-Test lief ins
  Leere und sah wie ein Fehler aus. Erst im Bild/DOM nachsehen, wie der Knopf heißt.

### Partykeller: Ruckler beim ersten Spiegelbild (gelernt am 26.11.2026)

- **Ein Reflector (oder alles, was in ein eigenes Bild zeichnet) braucht für jedes Material eine zweite
  Programm-Variante**: three.js setzt für Render-Targets kein Tonemapping und einen anderen Farbraum — anderer
  Programm-Schlüssel. Beim ersten Spiegelbild wurden die alle zugleich übersetzt: 1,3 s Standbild beim ersten
  Betreten des WCs (Nutzer: „lagged komplett“). Messen mit `_info().programme` (renderer.info.programs) vor und nach
  dem Einschalten und den Bildzeiten (`k-spiegel2.cjs`).
- **Abhilfe in drei Stufen, jede gemessen** (`saalSzene.js spiegelVorbereiten`, 4 s nach dem Start): (1)
  `compileAsync` mit dem Render-Target des Spiegels als Ziel → 1310 auf 121 ms; (2) einmal unsichtbar aus dem WC in
  das Spiegelbild zeichnen (erste Benutzung der Programme) → 55 ms; (3) dabei auch die eigene Figur zeichnen (in der
  Ich-Sicht nie gezeichnet, im Spiegel schon) → 12 ms wie beim zweiten Mal. Bis alles fertig ist, bleibt die einfache
  Platte. Kosten: drei Bilder von je ~60 ms kurz nach dem Start.
- **Messfalle**: Lange Bilder beim Start gibt es ohnehin — zum Trennen das Vorbereiten testweise später legen.

### Partykeller: Lieder ab 18 überspringen (gelernt am 26.11.2026)

- **Altersbeschränkte YouTube-Videos laufen in keinem eingebetteten Player**, auch nicht nach Anmeldung (YouTube-Hilfe:
  „nicht auf den meisten Websites Dritter“). Der Player meldet `onError` 150 nach rund einer Sekunde und zeigt
  „Dieses Video hat eine Altersbeschränkung und ist nur auf YouTube verfügbar“. Abspielen lässt es sich nicht, nur
  überspringen. Zum Prüfen taugen die Testvideos von yt-dlp (`6kLq3WMV1nU`, `Tq92D6wQ1mg`); bekannte „anstößige“
  Musikvideos (Rammstein, Childish Gambino, Nicki Minaj) liefen hier alle ganz normal — nicht raten, messen.
- **Schon `cueVideoById` meldet den Fehler**, ohne abzuspielen; ein freies Video geht in Zustand 5. Damit prüft ein
  unsichtbarer Player die nächsten drei Lieder vorab (`youtube.js pruefeVideo`, 0,1–0,7 s je Lied, Ergebnis je Seite
  gemerkt, Player nach 20 s Ruhe wieder weg). Eine Prüfung nach der anderen, sonst gehören Meldungen zum falschen Lied.
- **Warum es vorher hängen blieb:** Nur der Browser des DJs schaltete nach einem Fehler weiter (ohne DJ: nie), und ein
  Fehler am Lied, das im Übergang kam, wurde gar nicht beachtet — nach dem Übergang war Stille. Fehler 100/101/150
  gelten für jeden gleich; jeder Browser meldet sie (`gesperrt`), der Server überspringt sofort, auch das kommende Lied
  im Übergang (dann blendet das laufende ins übernächste). Andere Fehler (5 u. a.) können am eigenen Browser liegen und
  bleiben beim alten Weg über den DJ.
- **Ein Deck mit Fehler nicht weiter anstoßen**: Es bleibt im Zustand −1, und die Logik „startet nicht von selbst“
  bot sonst „Musik starten“ an. Die Meldung alle 3 s wiederholen, bis der Server reagiert hat.
- **Prüfstand mit echtem YouTube:** Attrappe mit `registerPartykellerSocket` und `PK_DB` im Scratch-Ordner, Prüf-Vite
  (`mergeConfig` per vollem Pfad auf `node_modules/vite/dist/node/index.js` importieren — aus dem Scratch-Ordner findet
  Node das Paket sonst nicht), DJ als `socket.io-client` aus Node, Gast als Puppeteer mit
  `--autoplay-policy=no-user-gesture-required`. Decks über `YT.get(iframe.id)` abfragen.

### Partykeller, Runde 68: Streamer-Modus und Festwiese (gelernt am 3.12.2026)

- **Den Saal-Code nie aus der Adresse lesen.** Im Streamer-Modus steht dort `/partykeller/stream`, der echte Code
  nur im Tab (`sessionStorage`). Prüfskripte (auch `dreh.cjs`) nehmen `__pkView().code`.
- **Eine zweite Kamera kostet draußen mehr als drinnen.** Vor dem Wiesen-Bildschirm ist schon das Hauptbild schwer
  (Stadt, Club, Wiese). Das Kamerabild bei 24/s hob die Bildzeit von 15,7 auf 20,6 ms, im Club fast nichts. Kosten
  immer mit `_kamLeinwand(true/false)` an der Stelle messen, wo man steht, und mit dem Rücken zur Fläche gegenprüfen
  (dann muss es 0 sein).
- **Schwarzes Prüfbild = die Kamera der dritten Person steht in einem Gebäude** (z. B. mit `_abstand(6)` und dem
  Rücken zur Bühne). Erst Blickrichtung und Abstand prüfen, dann den Fehler in der Szene suchen.

### Partykeller, Runde 69: Fotowand, Pult-Looks, Casino-Tiere (gelernt am 3.12.2026)

- **Ein Bild aus einer zweiten Kamera als Pixel holen, ohne eigenes Bildziel:** vor dem Hauptbild mit Schere und
  Ausschnitt (`setScissor`/`setViewport`) in eine Ecke des Spielbilds zeichnen, sofort per `drawImage` aus
  `renderer.domElement` kopieren, dann Schere aus — das Hauptbild malt die Ecke wieder über. Tonemapping und Belichtung
  gelten wie auf dem Schirm, und es braucht keine neuen Programm-Varianten (ein `WebGLRenderTarget` bräuchte sie,
  siehe kamera3d.js). So macht `saalSzene.js fremdSchritt` die Fotobox-Bilder für die Fotowand.
- **Keine fremden Bilder über den Server.** Soll etwas, das ein Browser zeichnet, bei allen erscheinen, lieber nur das
  Ereignis schicken (wer, wann) und jeden Browser selbst zeichnen lassen. Ein geschicktes Bild lässt sich nicht prüfen.
- **`lies()` in prefs.js gibt nur Objekte zurück.** Ein einzelner gemerkter Text (z. B. `"gold"`) kommt dort immer als
  Ersatzwert zurück. Für Text selbst parsen (`ladePultLook`), und eine Prüfung schreiben, die Merken und Laden zusammen
  testet.
- **Vor dem Aufhängen an eine Wand nachsehen, was dort schon hängt.** Die Fotowand lag zuerst genau auf der Tafel fürs
  Verstecken (gleiche Ebene). Erst `grep` nach der Stelle (`x: -5.6`) und `_flaechen` dort, dann bauen.
- **Material eines geteilten Bauteils nur fürs Pult ändern:** `buildDjBooth({ ...m, tolex: eigenes }, …)` statt `m.tolex`
  umzufärben — `m.tolex` und `m.darkMetal` tragen auch Boxentürme und Rahmen. Teile, die nach `verschmelzeTief` ein Material
  teilen, lassen sich danach nur noch über das Material selbst ändern (Farbe, Textur + `needsUpdate`), nicht je Teil.
- **Schultertiere im Prüfstand ohne Casino-Kauf:** eine eigene Attrappe im Scratch, die `casino.createCasino` vor dem
  ersten `require` von socket.js umhüllt und `teilePruefen` durchwinkt; dann `pk:status { teile: { schulter: n } }`.
- **Erst der Stand, dann der Moment.** Schaltet der Server etwas frei und schickt dazu einen Effekt, auf den der Browser
  reagiert (z. B. Geschenk anziehen), muss der neue Stand (`senden(room)`) vor dem Effekt (`pk:partyfx`) hinausgehen.
  Sonst prüft der Browser gegen den alten Stand, filtert das Freigeschaltete weg, und alle sehen es erst Sekunden
  später. Nachrichten an einen Socket kommen in Reihenfolge an — darauf kann man bauen.
- **Ganze Augen fehlen? Erst nachsehen, woran sie hängen.** Beim Papagei hingen sie an der äußeren Gruppe (auf Fußhöhe,
  im Körper versteckt), nicht am Kopf. Teile auf eine gestauchte Kugel setzen: `aufHaut` (casinoTiere.js).
- **Deko draußen: erst die Laufwege, dann der hübsche Platz.** Auf der Straße führt der Weg zur Festwiese rechts am
  Laden vorbei (x 4,7 … 9,7, Vorderkante z 16,35) — alles zwischen Laden und Bordstein wird zur Engstelle, und die
  Kamera fährt beim Vorbeigehen durch Zweige. Ruhige Ecken: das linke Ende neben der Haltestelle (Sackgasse), die
  Fassade. Im Prüfstand den Weg Tür → Festwiese einmal mit Blick nach vorn abbilden.

- **Neues Ziel fürs Fadenkreuz: eigener Schlüssel.** Die Szene meldet ein Ziel nur, wenn sich sein Schlüssel ändert
  (`saalSzene.js zielKey`); was in der Kette fehlt, heißt „pult“. Kippe, Fesseln und Pistole am Türsteher hießen alle so —
  nach dem Fesseln blieb „Handschellen anlegen“ stehen, bis man die Maus bewegte (Runde 70).
- **Wenn Licht „nicht ankommt“: erst messen, ob die Fläche Licht annimmt.** Selbstleuchtende Flächen (Kacheln, LED-Wand,
  Neon) und Metall ohne Umgebungsbild bleiben unter einer Lampe dunkel, egal wie hell sie ist. Helligkeit der Bildmitte
  vorher/nachher je Ort messen (Taschenlampe, Runde 70).
- **Kurze Effekte im Film prüfen.** Ein Mündungsblitz von 0,09 s fällt zwischen zwei Bildschirmfotos. `Page.startScreencast`
  (CDP) liefert jedes gezeichnete Bild mit Zeit — danach die Bilder um den Moment ansehen.
- **In der Ich-Sicht ist die eigene Figur ausgeblendet** — Sachen in der eigenen Hand im Prüfstand mit `_vorn(true)` oder
  `_abstand(3)` ansehen (unter 2,4 springt die Kamera zurück in die Ich-Sicht).
- **Klänge erst im eigenen Haus suchen.** Die Farm spielte längst einen Schuss; `find public -iregex '.*schuss.*'` (und
  englische Wörter) vor jeder Suche draußen.

- **Haare und Schläuche aus dem Körper: nie Punkt für Punkt auf kürzestem Weg.** Fällt eine Strähne schräg durch den
  Körper, kommt ein Punkt jenseits der Mitte auf der Gegenseite heraus, und die Fläche zum Nachbarn geht quer hindurch.
  Hinausschieben auf der Seite des vorigen Punkts (`partyHaare.js ausKapsel`), dazu Arme, Beine, Brust und im Liegen
  der Boden. Messen: Haarpunkte im Körper je Bild über mehrere Sekunden, getrennt nach Körper/Brust/Arme/Beine (Runde 70).
- **Erst die Figur bewegen, dann ihre Teile.** Wo `teile.update` vor `av.update` läuft, hängen Haare und Schwänze ein
  Bild hinterher und stechen beim Tanzen durch (Stripperinnen nach einem Einsatz, `einsatz3d.js`, Runde 70).
- **„Fühlt sich nicht echt an“ heißt meist: es fehlt der Kontakt.** Die Hüpfburg war ein gleichförmiger Bogen — was sie
  „bouncy“ macht, sind Einsinken (Füße und Polster gehen zusammen nach unten), Stauchen und Strecken der Figur, eine
  Antwort der Umgebung (Delle, Welle, wackelnde Wände) und Schwung, den man selbst aufbaut (Runde 71). Erst diese Liste
  durchgehen, dann an Zahlen drehen.
- **Was man selbst steuert, nur melden, wenn es abweicht.** Höhe jedes Hüpfers: Die eigene Seite meldet nur Hüpfer über
  der Grundhöhe (`pk:huepf`), alle rechnen dasselbe Abklingen nach; trifft eine Meldung mitten in einem Hüpfer ein, geht
  es von der aktuellen Höhe aus weiter statt zu springen (Runde 71).
- **Selbstleuchtende Flächen verstecken Verformung.** Mit hohem `emissive` zeigt das Licht keine Wölbung — die Dellen im
  Polster waren erst mit weniger Eigenleuchten (0,25) zu sehen, die Rauten im Bild verraten zusätzlich die Welle.
- **Bots im Prüfstand: Nummern erst nachschlagen, wenn ihre Figur steht.** Direkt nach dem Beitreten fehlt die Figur
  noch in `_figuren()` — jede Messung lief ins Leere. Bei jeder Messung neu suchen (Runde 71).
- **Ein Stück durch ein besseres ersetzen: neue Nummer hinten an, alte umschreiben, nie umdeuten.** Lange Haare in fünf
  festen Farben plus eigener Platz „Haarfarbe“ waren zwei Wege zur selben Sache (Runde 72). „1 = jetzt ohne Farbe“ hätte
  gespeicherte Stände mehrdeutig gemacht; deshalb kam „Lange Haare“ als 11 dazu, `sauberTeile` schreibt 1–5 um (Farbe in
  den Farbplatz), die Auswahl blendet sie aus, gezeichnet werden sie weiter — und der Server muss die neue Zahl kennen.
- **Ein Regler pro Sache, nicht pro Datei.** Klänge, die fremde Aufnahmen leihen (Hüpfburg = Kissen, Bällebad = Würfel),
  hingen am Regler des Spenders. `probe(…, { als })` legt sie unter ihren eigenen Namen; erzeugte Klänge und Schleifen
  (Regen) brauchen den Faktor eigens — und bei 0 gar nicht starten (exponentialRamp verlangt ein Ziel > 0).
- **Leise Werte nicht auf 0 runden.** 1 % × Regler des DJs ergab in `Math.round(…)` eine stumme 0. Wo ein Regler bis 1 %
  geht, das Ergebnis über einer kleinen Schwelle auf mindestens 1 halten.
- **Schreck vor das Auge, nicht vor die Gleismitte.** Was einem in einer Fahrt vor die Augen springt oder fällt, richtet
  sich nach der Kamera des Betrachters, nicht nach der Mitte des Wagens. Die Sitze liegen seitlich: Die Falltür-Gestalt
  der Geisterbahn hing 0,48 m neben dem Auge und damit fast 30° seitlich am Bildrand (Runde 71). Jeder Browser zeigt
  seinen Schreck vor seiner eigenen Kamera.
- **Formen aus der Sicht des Betrachters prüfen.** Eine Hand aus flachem Kasten und geraden Röhren sah von der Kante aus
  wie ein Gewehrlauf. Flache Teile so drehen, dass die Fläche zum Auge zeigt, und Glieder als gekrümmte, zulaufende
  Röhren bauen, nicht als gerade Zylinder (Runde 71, `armForm`).
- **Materialfarbe hellt keine Eckfarben auf.** Bei `vertexColors` wird die Materialfarbe mit der Farbe jeder Ecke
  malgenommen. Ein dunkel bemaltes Modell bleibt dunkel, auch wenn man die Farbe Richtung Weiß tönt. Dann die Farbe über
  1 heben (×4 bei der Falltür-Gestalt) oder ein helleres Glanzbild nehmen (Runde 71).
- **Der Saalstand kommt nicht bei jedem Ereignis neu.** `view.leute[…]` ist ein Stand vom Betreten oder vom letzten
  vollen Saalstand. Was die Oberfläche während einer Fahrt wissen muss (z. B. Knopfleiste ausblenden), kommt aus dem
  Ereignis selbst (`pk:partyfx`). Dazu eine Uhr fürs Neuzeichnen beim Ein- und Aussteigen (Runde 71).
  Dasselbe gilt für alles, was die Oberfläche aus `view.leute[…]` liest: Wer sich umzieht, schickt `pk:status` — an
  die anderen, nicht an sich selbst, ohne neuen Saalstand. Das Namensschild blieb deshalb nach dem Betreten ohne
  Regenbogen, bis zufällig ein voller Saalstand kam (Runde 74). Eigene Sachen aus dem eigenen, zuletzt geschickten
  Satz, fremde aus den Ereignissen seit dem letzten Saalstand (`teile.js teileFuerSchild`). Prüfstand dafür: zwei
  Browser in getrennten Kontexten (`browser.createBrowserContext()`, eigene Cookies) — einer zieht sich um, der andere
  liest das Schild aus dem DOM.

### Partykeller, Runde 73: Geisterbahn neu (gelernt am 3.12.2026, zweiter Strang)

- **Raum-Materialien und feste Farben.** Setzt ein Update jedes Bild `material.color.setScalar(licht)` auf eine
  Materialgruppe, geht jede feste Farbe in dieser Gruppe verloren (Wirbel-Endring: dunkles Lila → weißes Viereck vor
  dem Tunnel). Dunkle Teile in solchen Gruppen über Eckfarben färben, nie über `color`.
- **`_flaechen` summiert je Mesh-Paar** und meldet den Schwerpunkt aller Stellen: drei Fenster × zwei 1-cm-Streifen
  ergaben „0,0036 m² mitten im mittleren Fenster“, obwohl dort nichts lag — das Fensterkreuz steckte 1 cm in der Wand,
  die Vorderseite genau in der Wandebene. Was in eine Wand greift, ein paar Millimeter hinter die Wandfläche setzen.
- **Sterne im Shader nicht als ganze Zellen:** `step(hash(floor(p)))` färbt die ganze Zelle — nah am Fenster wurden
  daraus 15-px-Vierecke wie Zettel. Punkt in der Zelle: `smoothstep` auf `length(fract(p) - 0.5)`.
- **Schilder als Kasten:** `BoxGeometry` mit `map` druckt das Bild auf alle sechs Seiten (auf der 6-cm-Oberkante stand
  die Schrift gestaucht). Material-Liste: Bild nur auf +z, Rest Brettfarbe. Rückseiten von Wagen-Teilen: UVs auf eine
  ruhige Stelle des Bilds legen, nicht auf den Rand.
- **Schächte:** 10–15 s Blick auf dieselbe Wand ist langweilig. Etwas, das beim Sinken vorbeizieht (Wurzeln aus der
  Wand), zeigt die Bewegung — mit Abstand zu Wagen und Seilen.
- **Pegel, nicht nur Schrecks:** Der „leiseste“ Teil hatte eine Spitze von 0,76 (Donner + Heulen) — fast so laut wie
  die Schrecks (0,73–0,83). Ferne Geräusche deutlich darunter legen, sonst verliert der Schreck den Abstand.
- **Wer eine Bude verschiebt, prüft `festtage.js` mit:** Nach dem Umzug lag ein Schneefleck im Haus über einem Schacht,
  im Oktober der ganze Friedhof auf Steg und Gleis, und der Bodennebel (`festtage3d.js NB`) über der alten Stelle.
  Bilder mit `_festtag("weihnachten")` und `_festtag("halloween")` von oben, dazu `_flaechen` im Umkreis. Arbeiten
  zwei Stränge getrennt: Liste der Kollisionen mit Koordinaten an den Besitzer der Datei geben.
- **Blocktausch-Werkzeug:** Die Endmarke ist exklusiv — der neue Text darf die Endzeile nicht noch einmal enthalten.

### Partykeller, Runde 75: Geschenk-Fenster, Ganzkörper-Skin (gelernt am 3.12.2026)

- **Live-Bild einer Figur in einem HTML-Fenster** ohne eigenes Bildziel (das bräuchte neue Programm-Varianten): wie die
  Fotowand in eine Ecke des Spielbilds rendern (Schere, vor dem Hauptbild) und sofort mit `drawImage` in die Leinwand
  des Fensters kopieren (`saalSzene.js portraet`). Die nahe Ebene kurz vor die Figur legen — eine Wand dazwischen fällt
  weg. Belichtung nicht wie vor dem Spiegel (2,2): Im Lichtkegel eines Ereignisses brennt die Figur weiß aus; 1,4.
- **Ganzkörper-Skin:** Erst den Satz ausdünnen (`teile.js nurGanz`: alles außer Hand, Effekten, Abzeichen auf 0), dann
  bauen — im Vorab-Durchlauf (`vorab`) aber NICHT, sonst fehlen die Programme der anderen Teile. Blob-eigene Teile
  (Hut, Gesicht-Extras, Zubehör) über `ohneHut`/`ohneOutfit`/`ohneAugen` und `nachher` aus- und wieder einblenden.
- **Rauschen auf Armen und Beinen** über einen Zylinder in uv (Umfang, Länge), nicht über die Weltlage: sonst
  schwimmen die Risse, wenn sich das Glied bewegt.
- **Gesichter, die „krass“ wirken sollen:** Ein dünner Bogen als Mund liest sich als freundliches Lächeln, auch mit
  bösen Augen. Breite Sichel mit hochgezogenen Mundwinkeln und Zähnen wirkt. Den Mund als Körper bauen (Vorderseite
  1 cm über der Kopfhülle, Wände in den Kopf hinein), nicht als Folie auf der Kugel — sonst Flächen aufeinander.
- **Namensschild über hohen Aufbauten:** Das Schild hängt auf fester Höhe (`KOPF` 2,9 m). Was höher ragt (Hörner, Krone),
  braucht einen Zuschlag je Figur (`f.schildPlus`), sonst sitzt das Schild mittendrin.
- **Grid-Fenster mit Bild und begrenzter Höhe:** Ein Element mit `aspect-ratio` und `overflow: hidden` darf in einer
  Grid-Zeile schrumpfen (Mindestgröße 0) — das Bild lag dann über dem Text danach. `grid-auto-rows: max-content` und
  die Bildgröße an die Höhe binden (`clamp(…, calc(100dvh - …), …)`); was dann nicht passt, scrollt.

### Partykeller, Runde 76: Bodenzeichen, zweiter Skin, Leistungs-Check (gelernt am 3.12.2026)

- **Zeichen am Boden unter einer Figur** (Bannkreis, Spektrumkreis) nie auf Fußhöhe legen: Die Füße sinken in jeden
  höheren Boden (Tanzfläche, Dielen, Wiese mit Wellen bis 11 cm) — dort steckt das Zeichen im Boden und ist „mal da,
  mal nicht“. Ein paar Zentimeter höher und beim Zeichnen zur Kamera ziehen (`hoellenfuerst.js vorDenBoden`; in einem
  eigenen Programm direkt im Vertex-Shader). Wände und Figuren davor verdecken es weiter.
- **Fugen, Raster, Streifen in Metern** (eigenes Programm im eigenen Raum der Form): An einer skalierten
  Einheitskugel (`scale.set(0,14 …)`) werden sie winzig und flimmern wie Glitzer — die Maße in die Form legen
  (`geo.scale(…)`), nicht ans Netz. Rüstungsplatten: wenige große Platten lesen sich als Chrom, viele kleine versetzte
  als Mauer oder Discokugel.
- **Additives Licht auf Kästen** (Balken, Säulen): Vorder-, Rück- und Seitenflächen addieren sich, die Farbe brennt
  weiß aus. Je Fläche dämpfen; was ganz leuchten soll, als schwaches „Glas“ immer mitzeichnen (Umriss bleibt zu sehen).
- **Viele gleiche Stücke an einem Teil** (Paar Kopfhörer, Reihe Schlitze): mit `mergeGeometries` zu einer Form — ein
  Zeichenaufruf. Eigenes Wippen je Stück fällt dann weg; vorher abwägen.
- **Prüfstand:** `__pkPult()` öffnet das DJ-Tablet, `__pkSzene.tanz("shuffle")` lässt die eigene Figur tanzen, Musik
  mit Schlag gibt es mit `pk:party` dj → regler (blende 0) → video. Knöpfe nach Text immer im Gerät suchen
  (`.pk-tg-apps`): „Musik“ trifft sonst den YouTube-Hinweis links unten. Ausgedachte Video-Kennungen werden nach
  einer Weile übersprungen — Lieder für einen Test direkt vorher einreihen.
- **Leistung:** Zwischen zwei Läufen schwankt die Bildzeit am selben Ort um bis zu 4 ms; auch drei Runden A/B im selben
  Browser trennen ±1–2 ms nicht. Verlässlich sind die Zeichenaufrufe (render() umwickeln, je Bild summieren) und das
  Zählen am Bauteil (Netze, Schattenwerfer). Was man von einem Ort nie sieht: je Gruppe `_sichtVergleich(gruppe)` über
  mehrere Stellen und Blickrichtungen (auch nach oben, über das Dach) — nur Gruppen mit 0 Bildpunkten in eine
  Sicht-Liste. `aufrufeOhne − aufrufeMit` aus `_sichtVergleich` kam dabei 0 zurück; die Netze der Gruppe zählen.
- **Prüfungen per Skript erzeugen:** Reguläre Ausdrücke verlieren in einem Template-String ihre Backslashes
  (`/vorDenBoden\(…/` wurde zu `/vorDenBoden(…/`). In Tests lieber `includes()` oder die Datei mit dem Write-Werkzeug
  schreiben.

### Partykeller, Runde 77: Knirschender Ton, Ruckler beim Einfahren, Nebel als Volumen (gelernt am 3.12.2026)

- **„Der Ton knirscht“ messen, nicht raten:** `AudioContext.playbackStats` (Chrome) zählt Aussetzer der Wiedergabe —
  im Prüfstand alle 250 ms je Kontext abfragen, über eine ganze Fahrt. Getrennt davon offline: dieselben Klänge in einen
  `OfflineAudioContext` schreiben, Rechenzeit messen, Knackser als Sprünge zwischen zwei Abtastwerten zählen, Spitzen
  und Begrenzer-Reduktion ansehen. So trennt man „Rechner kommt nicht hinterher“ von „der Klang selbst kratzt“.
- **Knackser-Quellen im Web-Audio:** ungefilterte Sägezahn- und Rechteckwellen (harte Kanten — ein 38-Hz-Sägezahn
  machte über 500 Knackser), Sprünge mit `setValueAtTime` in Lautstärken (kurze Rampe oder `setTargetAtTime`), ein
  Begrenzer, der hart zupackt. Teuer: Faltungshall (größter fester Posten), eine Kette (Quelle, Filter, Panner) je
  Knackser. Klänge, die im Bild-Takt angestoßen werden, hängen an der Bildrate — nach Uhrzeit planen.
- **Größerer Puffer:** `latencyHint: "playback"` verträgt Lastspitzen viel besser; geplante Klänge dann um
  `outputLatency` früher ansetzen, sonst hinken sie dem Bild nach.
- **Ruckler beim ersten Betreten eines Bereichs:** `renderer.compile` (r186) übersetzt für jedes Netz, auch für
  unsichtbare, und alle Fassungen — wer Neues baut, sollte es gleich danach im Hintergrund vorbereiten
  (`compileAsync` + `vorabDurchgang`). Achtung: Jedes Bild in ein Render-Target (Kamera-Leinwand, Spiegel) braucht
  eine eigene Programm-Fassung ohne Tonemapping und mit anderem Farbraum — die rechnet `compile` für den Bildschirm
  nicht mit. Was das Render-Target nie zeigen soll, für dieses Bild ausblenden.
- **CPU-Profil im Prüfstand:** `Profiler.start` über CDP macht selbst eine Lücke von 250–400 ms (fast ohne
  JS-Proben). Eine lange Lücke kurz nach dem Start des Profils ist kein Fund — die Proben in der Lücke ansehen.
- **Nebel mit Volumen:** Scheiben zur Kamera (im Vertex-Shader aufgespannt, Nah/Fern je Bild in `onBeforeRender`),
  normal gemischt, Dichte aus einer kleinen 3D-Rauschtextur. Dieselbe GLSL-Dichte in allen Strahl-Materialien
  (Laser, Kegel, Käfig), damit sie dort heller werden, wo Nebel steht. Abstimmen nur mit Bildern aus mehreren
  Blickwinkeln und mehreren Varianten nebeneinander (`nebelLook` + Prüf-Haken `_nebelLook`), die Stimmungsfarbe wechselt
  zwischen den Bildern — gleiche Zeit nach dem Stoß vergleichen. Erster Versuch: Fächer ausgebrannt, Nebel selbst zu
  dunkel. Lichtfächer additiv nur schwach (0,05–0,07).

### Partykeller, Runde 78: Barkeeper-Schicht (gelernt am 4.12.2026)

- **Der Server versetzt jemanden (hinter den Tresen, auf einen Platz) und prüft danach Ortsmeldungen gegen eine
  Grenze:** Eine Meldung, die schon unterwegs war, bevor der Browser vom neuen Platz wusste, liegt noch am alten Ort.
  Ohne Anlaufzeit (`schicht.js ZEIT.anlauf`, 2,5 s: alte Meldungen setzen auf den Platz zurück) beendet sie sofort,
  was gerade begonnen hat. Gilt für jedes „Server setzt dich hin, Grenze wacht“.
- **Zustand in zwei Wegen (ganzer Saalstand und eigenes kleines Ereignis):** Nummer `rev` plus Kennung `angelegt`
  mitschicken; der Browser nimmt nur Neueres an. Der Saalstand läuft über React und kommt später an als das kleine
  Ereignis — ohne Vergleich dreht er den Stand zurück.
- **Gedrückt-halten-Knöpfe:** Pointer-Capture, Ende bei `pointerup`/`pointercancel`/`lostpointercapture`/`blur`,
  `touch-action: none`, Kontextmenü unterdrücken; die Menge pro Bild aus `performance.now()` (nie feste Schritte je
  Bild — die Bildrate schwankt). Tempo so wählen, dass 0,15 s Reaktionszeit noch „richtig“ ist (Test `runde78`).
- **Mixfenster neben dem Spiel:** Hinweise (`.sa-toasts`) liegen sonst hinter einem festen Fenster rechts — beim
  offenen Fenster nach links schieben. Ergebnis-Meldungen über den Inhalt legen statt einfügen, sonst verrutschen die
  Knöpfe darunter genau dann, wenn man klicken will. Lange deutsche Wörter in schmalen Knöpfen: `hyphens: auto`
  (Seite hat `lang="de"`), nicht nur `overflow-wrap: anywhere`.
- **Erfundene Figuren nur in der Szene (Stammgäste):** Schilder als Bilder im Raum (gleich groß auf dem Bildschirm),
  nur neu malen, wenn sich der Inhalt ändert; wo sie gerade sind, allein aus Serverzeiten (kommt/sitzt/geht), dann
  sehen alle dasselbe und Neuankömmlinge steigen mitten ein.

### Partykeller, Runde 79: Stangentanz aus Posen (gelernt am 4.12.2026)

- **Bewegung an einem Gegenstand (Stange, Geländer, Tresen):** Ablauf rein rechnen (welche Figur, wo der Gegenstand
  von der Figur aus steht, Höhe, Winkel) und die Pose aus **derselben Zählung** bauen — dann greifen Füße dort, wo der
  Gegenstand ist. Die Hände setzt das Spiel jedes Bild auf den echten Gegenstand (Gummi-Arme), gedeckelt auf die
  Armlänge; freie Hände genau auf `HAND_RUHE` zurücksetzen, sonst bleibt der Arm ausgestreckt (blobRig merkt sich die
  letzte fremde Lage).
- **Clips, die an einen Takt gekoppelt sind, wechseln:** Beim Überblenden springt der ausblendende Clip auf seinen
  Anfang (Takt modulo Länge). Lieber jede Figur so bauen, dass sie in der Pose endet, in der die nächste beginnt, und
  mit `fade: 0` wechseln — eine Prüfung vergleicht pose(Ende) mit pose(0) der nächsten. Für Figuren, die anders enden
  als beginnen: `move.offen` in `buildPoseClips`.
- **Lage zwischen zwei Stellungen mischen** (Stange links → im Rücken): über Winkel und Abstand, nie quer — sonst
  läuft die Stange durch den Körper. Die Lage der Figur ergibt sich dann aus „Winkel um den Gegenstand“ und „wo er in
  der Figur steht“: Drehung = Winkel − atan2(x, z) − π.
- **Der Blob ist dick und hat kurze Arme und Beine:** Rumpf 0,42 und Kopf 0,43 (Blob-Maß) um die Mitte, Arm 0,67, Bein
  ~0,69. Quer unter dem Körper hindurch reichen die Beine nicht, und lehnt sich der Oberkörper zum Gegenstand, stößt
  der Kopf an. Messen statt schätzen: `_stange(id)` gibt die waagrechten Abstände von Rumpf, Kopf und Händen.
- **Aussehen prüfen:** Kamera aus Sicht des Publikums (5–6 m, leicht von oben), Bilder an festen Zählzeiten (der
  Prüfstand liest Figur und Zählzeit), Kontaktbogen per Puppeteer (`r79/blatt.cjs`) statt 20 Einzelbilder.

### Partykeller, Runde 80: Menü-Tablet im Prüfstand (gelernt am 4.12.2026)

- **Texte im Menü prüfen mit `textContent`, nicht `innerText`:** `innerText` liefert die Schrift so, wie CSS sie zeigt —
  Überschriften mit `text-transform: uppercase` kommen als „STIMM-EFFEKT“ zurück, und die Prüfung schlägt grundlos an.
- **Sprachchat im Prüfstand:** Die Attrappe kennt ohne `PK_TURN_HOST` und `PK_TURN_SECRET` keinen Vermittler und lehnt
  „Mikrofon an“ ab („nicht eingerichtet“). Mit zwei ausgedachten Werten in der Umgebung der Attrappe dürfen Gäste und
  Seite den Sprachchat anmachen (der Ton selbst fließt nicht, für die Anzeige reicht das). Der Browser bekommt ein
  Testmikrofon mit `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream` — damit laufen auch die
  Aufnahme fürs Stöhnen und die Pegelanzeige.
- **Leiste unten (Hotbar) im Bild:** erscheint nur bei gefangener Maus. Ein Klick ins Bild reicht im Prüfstand nicht
  immer; `__pkSzene.mausFangen()` danach, dann auf `.pk-hotbar` warten.
- **Startbildschirm des Tablets:** bei 1600×900 messen, ob `.pk-tg-home` scrollt (`scrollHeight − clientHeight`).
  Alles, was dort zum schnellen Umstellen steht, muss ohne Scrollen sichtbar sein, sonst steckt es unter dem Dock.

### Partykeller, Runde 81: Neue Tür in eine Außenwand (gelernt am 4.12.2026)

- **Was alles dazugehört** (Muster Notausgang, `scene/notausgang3d.js`): Loch in der Saalwand (`tueren` in `saal.js`,
  Sockel dort teilen), Loch in der Außenschale (`aussen3d.js`, Stücke links/rechts + Sturz), Fläche durch die Tür, die in
  **beide** Nachbarflächen hineinreicht (Seite und Server gleich), Raum-Tür in `raeume.js` (sonst Fadenkreuz und Stimme
  nicht durch die Tür), „draußen sichtbar“ an die Tür koppeln (Bedingung für `dach.update`), Kamera-Gang wie
  `anbauKamera`, und was draußen im Weg steht (Zaun) aufschneiden.
- **`begehbar` zieht zur nächsten Fläche:** Ein Punkt hinter der Wand neben der neuen Tür landet jetzt im Durchgang
  statt an der Wand. Beim Gehen merkt man das nicht (Schritte sind klein), aber alte Tests, die „hinter der Wand bleibt
  man an der Wand“ nahe der neuen Tür prüfen, schlagen an — die Prüfstelle weg von der Tür verschieben, nicht die Tür.
- **Bilder im Durchgang:** Die Ich-Sicht sitzt 0,3 m vor der Figur — beim Durchgehen ist die Kamera schon hinter dem
  Zaun, wenn die Figur noch davor steht. Für Bilder in der Tür feste Stellen mit `_stell` statt Momentaufnahmen beim
  Laufen; „Von vorne“ mit `_vorn(true)` prüfen (dort wirkt der Kamera-Gang).

### Partykeller, Runde 82: Mixstation in der Welt statt Fenster (gelernt am 4.12.2026)

- **Viele kleine Dinge an einer Station, wenige Zeichenaufrufe** (`scene/mixstation3d.js`, 12 Aufrufe für zwei Plätze):
  Festes je Material verschmelzen (Holz, Chrom, Glas, Eis), Gleiches als `InstancedMesh` (Flaschen, Kartons, Shaker,
  Löffel, Hebel). Etiketten aus einem Atlas: ein Bild für alle, je Instanz ein Feld (`InstancedBufferAttribute` +
  `onBeforeCompile`, das die UV verschiebt). Was sich bewegt (gehobene Flasche), ist eine Instanz mit eigener Matrix —
  kein eigenes Netz. Ab 21 m Kameraabstand bleiben die kleinen Teile weg.
- **Flüssigkeit im Glas ohne neue Form je Bild:** einen festen Puffer (Ringe × Streifen) einmal anlegen und je Schicht
  nur Eckpunkte und Farben überschreiben; `drawRange` begrenzt, was gezeichnet wird.
- **Zielen auf kleine Dinge: unsichtbare Kästen statt Netze.** Ein Strahl gegen Kästen je Ding (nächster Treffer
  gewinnt) ist billig und lässt sich prüfen — aber ein Kasten vor einem anderen fängt den Blick ab: Die Spüle (22 cm
  hoch) lag vor den Deko-Fächern, und die Mitte zweier Fächer war nicht zu treffen. Kästen so flach wie das Ding, und im
  Prüfstand jedes Ziel einzeln anvisieren (`_mix.ziele()` → `schau(key)` mehrmals, weil die Kamera nachzieht).
- **Reichweite an der äußersten Stelle messen,** nicht schätzen: die hinterste Flasche stand 2,6 m vom Auge — genau
  auf der Grenze, also nie treffbar.
- **Bar-Karte im Prüfstand nur aus der Ich-Sicht öffnen:** Mit 5,2 m Kameraabstand liegt der Tresen außerhalb der
  Greifweite, E tut nichts. Vorher `_abstand(0)`, danach zurück.
- **Halten mit mehreren Quellen** (Maus, E, Finger je Kennung): Loslassen nur durch die Quelle, die das Halten begonnen
  hat; Fenster verlieren (blur) lässt alles los. Kurzes Antippen am Handy hält nie.

**Leistung (Runde 82, Nutzer: „alles gründlich nach performance überprüfen … mit hohen fps spielbar“):**

- **Ein zweites Bild in ein eigenes Bildziel kostet mehr als seine Zeichenaufrufe.** Jedes Material braucht dort eine
  andere Programm-Variante (kein Tonemapping, anderer Farbraum), und three.js wählt das Programm bei jedem Wechsel
  Hauptbild ↔ Bildziel neu (`getParameters` + Schlüssel je Material). Kamera-Leinwand mit zwölf tanzenden Gästen: 160–240
  Neuwahlen je Bild statt 10–20. Abhilfe wie Fotowand und Geschenk-Bild: vor dem Hauptbild mit Schere in eine Ecke des
  Spielbilds zeichnen, `renderer.copyFramebufferToTexture` in eine `FramebufferTexture`, das Hauptbild malt die Ecke
  wieder über. Das kopierte Bild ist fertig (Tonemapping, sRGB) — die zeigende Fläche ohne Tonemapping und mit
  `sRGBTransferEOTF` im Shader (`kamera3d.js kamerabildAuf`). Die Textur selbst ohne `colorSpace`: Vom Spielbild in ein
  sRGB-Bild zu kopieren ist der Grafikkarte verboten. Nach dem ersten Kopieren einmal `gl.getError()` fragen und sonst
  aufs Bildziel zurückfallen.
- **Zeichnet das Zusatzbild vor dem Hauptbild, rechnet es die Matrizen** — danach das Hauptbild mit
  `scene.matrixWorldAutoUpdate = false`, sonst zweimal. Dann darf es aber nichts mit `updateMatrixWorld = KEINE_MATRIX`
  verstecken (wie `sichtAus`): das Versteckte stünde im Hauptbild ein Bild zurück. Fürs Zusatzbild nur `visible`.
- **Verformte Netze nicht mit `frustumCulled = false` abtun:** Ärmel, Hosenbeine und Mähnen wurden so auch hinter einem
  und in jedem Schattenbild gezeichnet. Die Kugel lässt sich beim Verformen billig mitrechnen (Kasten um die Mittelpunkte
  + größte Dicke); prüfen geometrisch (jeder Eckpunkt jedes Bild in der Kugel) statt mit Pixelvergleich — zwei gleiche
  Zeichnungen hintereinander unterscheiden sich im Saal schon um einzelne Bildpunkte.
- **Messfallen:** `_sichtVergleich(nur)` misst die Ersparnis gegen ein Bild OHNE `sichtAus` — was dort schon verborgen
  ist, sieht aus wie neue Ersparnis. Die Kamera-Leinwand schwankt die Werte um ±4 ms (`_kamLeinwand(true)` hält sie an).
  Gruppen-IDs ändern sich von Lauf zu Lauf — Namen im selben Lauf vergeben. Ein Raum mit Fenstern (Spaßraum → Hof)
  braucht das Draußen: erst ein Bild ansehen, dann ausblenden.

### Partykeller, Runde 84: Cocktails an der Bar, Essen an den Buden (gelernt am 4.12.2026)

- **Neues Essen über den bestehenden Weg:** Zuckerwatte und Crêpes laufen über `pk:doener` (Bissen in `p.doener`, dazu
  `p.speise`). Ein neues Feld im Ereignis nur mitschicken, wenn es gesetzt ist — sonst brechen alte Tests, die das
  Döner-Ereignis mit `deepEqual` prüfen.
- **Jede Figur kostet Zeichenaufrufe:** zwei Verkäufer = 45 Aufrufe und 0,5 ms je Bild (gemessen im selben Lauf, an/aus
  im Wechsel, je 3 s). Figuren an einem Ort, den man nur aus einer Gasse sieht, nur zeichnen, wenn die Kamera dort
  steht (Kasten um die Gasse + Abstand), und im Prüfstand von allen Nachbarorten nachsehen, dass sie weg sind.
- **Netze zählen mit `traverse` + `o.visible` zählt zu viel:** Eine unsichtbare Gruppe verbirgt ihre Kinder, deren
  eigenes `visible` bleibt `true` (Worldflip-Effekte an den Figuren). Zählen über die Aufrufe des Renderers
  (`renderer.info.render.calls`) mit und ohne das Ding.
- **„Von vorn“ vor einer Theke oder Bar:** Steht die Figur mit dem Gesicht zur Theke, landet die Kamera im Tresen und
  weicht zur Seite aus. Im Prüfstand die Figur erst umdrehen (`_blick`), dann `_vorn(true)`.
- **Abläufe mit Sperrzeit im Prüfstand:** Ein Schluck dauert 1,7 s (`SCHLUCK_MS`); wer schneller drückt, bekommt ein
  stilles „noch nicht“. Wartezeiten im Prüfstand aus den Konstanten des Servers nehmen, nicht schätzen. Den eigenen
  Stand (Glas) aus den Ereignissen mitlesen (`pk:glas`, `pk:rausch`), nicht aus einem Saalstand, der nicht bei jeder
  Änderung kommt.

### Partykeller, Runde 85: Karte, Wegsuche, Handy-Durchgang (gelernt am 4.12.2026)

- **Im Tablet messen, nicht auf dem Schirm:** Das Tablet fährt beim Öffnen mit einer Vergrößerung auf (`transform:
  scale`). Wer dabei `getBoundingClientRect` als Größe speichert, rechnet danach jeden Klick um ein Fünftel daneben.
  Größe über `clientWidth/clientHeight`, Mausstellen mit dem Verhältnis Layout ÷ Schirm umrechnen. Ein `<svg>` hat
  kein `offsetWidth` (undefined → NaN): `clientWidth + 2 * clientLeft`.
- **Chat im Prüfstand:** Der Server nimmt von einer Person nur alle 2 s einen Satz (`SAG_MS`). Mehrere Sätze im
  Prüfstand mit ≥ 2,3 s Abstand schicken, sonst „kommt einer nicht an“.
- **Lied im Übergang:** Während der Überblendung ist das *hereinkommende* Lied (`party.wechsel.video`) das laufende;
  der Server merkt es sich schon beim Ankündigen (1,5 s vorher). Wer „was lief eben?“ zeigt, filtert beides.
  `pk:party` mit einem Video braucht im Prüfstand `url`, nicht `id`.
- **Handy-Durchgang als eigener Prüfstand** (`r85/handy.cjs`): Puppeteer mit `isMobile`, `hasTouch` (dann gilt
  `pointer: coarse`), Hochformat 390×844 und Querformat 844×390, tippen mit `page.touchscreen.tap`. Gesucht wird: Knöpfe
  außerhalb des Bildes oder von einem Vorfahren abgeschnitten — außer sie liegen in einem Rollbereich *derselben
  Achse* (Dock rollt quer, Inhalt hoch); Ziele unter 24 px (WCAG 2.2); Schrift unter 12 px, mit Skalierung der
  Vorfahren. Kopfzeile und Leiste nur einmal prüfen, nicht bei jedem Fenster. Und dazu Bilder ansehen: Die Zahl allein
  fand den verschwundenen Namen in „Leute“ nicht, das Bild schon.
- **Was am Handy kaputtging (und wie man es vermeidet):** Zeilen mit Name + vielen Knöpfen → `flex-wrap` und dem Namen
  eine Mindestbreite (`flex: 1 1 150px`), sonst schrumpft er auf null. Reiter mit `width: max-content; flex-wrap:
  nowrap` ragen hinaus. Ein Kasten in einem Vollbild-Fenster braucht `max-height` + `overflow-y: auto`, sonst ist quer
  das Ende nicht erreichbar. Eine Seitenliste ohne `overflow` macht ihre Grid-Zeile so hoch wie alle Einträge — dann
  rollt auch der Inhalt daneben nicht mehr (Laden quer).
- **Handy quer ist ein eigener Fall:** 390 px hoch minus Kopfzeile minus Gehäuse, Statusleiste, Dock und Home-Leiste
  ließ dem Tablet-Inhalt ~110 px. Bei `max-height: 500px` das Gehäuse weglassen wie im Hochformat.
- **Hinweise mit Tasten:** Jeder neue Satz, der eine Taste nennt (E, Leertaste, Enter), braucht eine Handy-Fassung.
  In der Szene: `matchMedia("(pointer: coarse)")`, in React: `istTouch()` als Eigenschaft weitergeben.

### Partykeller, Runde 86: Stimm-Rad, VIP-Karte, Bilder aus dem Spiel (gelernt am 4.12.2026)

- **VIP-Band verschiebt absolute Felder:** `theme.css` macht jedes Element mit `> .pk-vipband` per `:has()` zu
  `position: relative` (damit das Band an der Ecke sitzt). Ein Rad-Feld (`.sa-rad-feld`, sonst `absolute`) fiel
  dadurch aus dem Kreis in den Fluss — nur die Felder MIT Band. Wer ein Band in ein absolut gesetztes Element steckt,
  setzt `position: absolute` dort mit höherer Spezifität (zwei Klassen) noch einmal.
- **Neue Bilder aus dem Spiel aufnehmen** (`r86/aufnahme.cjs`): Ich-Sicht (`partykeller.ansicht` = `ich`), alles
  außer der Leinwand per `body * { visibility: hidden } canvas { visibility: visible }` ausblenden und auf das Rechteck
  der Leinwand zuschneiden (sonst bleibt oben ein weißer Streifen, wo die Kopfzeile war). Blick: `_blick(r, neigung)`,
  vorwärts ist `(sin r, cos r)` — r = π schaut nach −z, r = −π/2 nach −x. Gäste per Socket mit `pk:ort` (e = 2 für die
  Empore) und `pk:geste` (tanzen) hinstellen; Gesichter zur Kamera: r = atan2(dx, dz) zur Kamera. Erst eine Probe mit
  vier Blickrichtungen, Bilder ansehen, dann die gewählten als WEBP (im Browser auf 800 × 450 verkleinert).
- **Das Menü öffnet in der zuletzt offenen App** (sessionStorage `partykeller.menue`): Ein Prüfstand, der etwas auf dem
  Startbildschirm sucht, geht nach M erst mit dem Zurück-Pfeil heim.

## 6g. Fertige Pixel-Effekte einbauen (pixelfx, gelernt bei Farm und adVentures, 3.12.2026)

- **Quelle und Abspieler:** `Frontend/src/utils/pixelfx/` (README dort: was kopiert ist, was geändert, wie man einen Effekt
  dazunimmt). Gespielt wird über `abspielen.js` (Filmstreifen: jedes Bild einmal gerechnet und zugeschnitten) oder in
  Menüs über `PixelFxBild.jsx`. Effekte vorher im Original-Repo als Kontaktbogen ansehen (`node tools/render.mjs
  <art>/<name> --bg ground --max 12`), nicht nach Namen auswählen — der Frosch klang passend und sah auf Gras aus wie Dreck.
- **Licht auf durchsichtigen Ebenen** (2,5D-Farm, Anzeige über der adVentures-3D-Ansicht): pixelfx-Licht wird beim
  Zuschneiden in Deckkraft = hellster Kanal umgerechnet und mit „lighter“ gemalt — sonst entstehen auf leeren Stellen
  dunkle Kästen.
- **Pixelgenau malen:** Effektpunkte auf ganze Gerätepixel runden und an ganzen Gerätepixeln ausrichten
  (`render/pixelFx.js` in adVentures: Umrechnung von `ctx.getTransform()` übernehmen, dann ohne Umrechnung malen). Bei
  krummen Maßstäben werden sonst einzelne Punkte doppelt so breit.
- **Maßstab an der Figur abnehmen:** pixelfx zeichnet für eine Figur von 38 Punkten. Farm-Figur 80 Weltpixel → 2 je
  Punkt, adVentures-Held 60 → 1,6. Fußpunkt im flachen Bild steht unter dem Mittelpunkt (Farm +20, adVentures +22,
  Boss + r · 0,85) — in 3D steht alles auf dem Boden.
- **Effekte im Spielzustand mit Spieluhr** (adVentures `engine/fx.js → pixel`): Art, Ort, `t`, `life` als Daten, `t`
  wächst in `updateFx`. So halten sie bei Pause, Treffer-Stopp und Stufenwahl mit an, und die Simulation bleibt ohne DOM.
  Die Lichtsäule beim Stufenaufstieg spielt dadurch erst nach der Wahl — genau dann, wenn man sie sieht.
- **Prüf-Vite aus dem Scratch:** Der Scratch-Ordner hat kein `node_modules`. In der Prüf-Config `vite` und die
  Projekt-Config mit absolutem Pfad importieren (`…/Frontend/node_modules/vite/dist/node/index.js`), dazu
  `resolve.dedupe: ["react", "react-dom", "three"]`, damit das Probe-Skript `react` aus dem Projekt bekommt. Proxys auf
  einen toten Port (3091) umbiegen.
- **Pixel-Effekte IN der 3D-Welt** (adVentures `render3d/pixelSprites.js`, 4.12.2026 — Geschosse und kreisende Waffen):
  Die Anzeige-Ebene über dem 3D-Bild taugt nur für kurze Momente; was dauernd im Bild ist, gehört mit Tiefe in die
  Szene. Bauweise: jeder Effekt einmal als Bildatlas (oben Farbe, unten Licht), zwei Instanzen-Töpfe je Sorte (Farbe
  normal, Licht dazugezählt, Textur vorgerechnet mit Deckkraft), Fläche zur Kamera, in Flugrichtung gedreht, nach links
  gespiegelt statt auf den Kopf gestellt. Fallen: Die Fläche steht schräg zum Boden — ohne die Tiefe um 1 m
  vorzuziehen, schneidet der Boden den Schein ab. Das Licht auf 16 statt 8 Punkten zum Rand auslaufen lassen, sonst
  zeichnet sich sein Rechteck ab. Bei krummen Maßstäben scharfe Pixel per Überblenden nur an den Punktkanten im Shader
  (`fwidth`), nicht NearestFilter. Kreisende Waffen: Richtung = Sehne von einer halben Schweiflänge zurück auf der
  Kreisbahn zum Kopf, sonst ragt der gerade Schweif tangential hinaus. Gerechnet wird in 4-ms-Häppchen (setTimeout),
  bis dahin zeichnet die alte Form. Gemessen (RTX 4070 Ti SUPER, 900 Geschosse): 1600×900 gleich, 4K +0,8 ms.
- **Prüf-Vite mit Wurzel im Scratch für 3D:** `dedupe` reicht dort nicht, `three` per `resolve.alias` auf
  `…/Frontend/node_modules/three/build/three.module.js` zeigen. Gegnerfiguren laden erst nach dem ersten Bild — viele
  Bilder synchron zu zeichnen reicht nicht, vor den Vergleichsbildern echte Zeit warten (sonst fehlen die Gegner im
  ersten Bild, und man vergleicht Ungleiches).
- **Abläufe (Kiste öffnen, Beute fliegt) als Zeit-Kontaktbogen prüfen** (adVentures, 4.12.2026): Im Prüfstand die Uhr
  selbst weiterdrehen (`g.time`, `updatePickups`, `updateFx`, zeichnen) und alle 1/30 s einen Ausschnitt aufnehmen,
  36 Stück auf ein Blatt. Ein Einzelbild zeigt Rütteln nicht. Falle: Die Kiste ist im Spiel nur gut 50 Pixel breit — 4°
  Drehung waren auf dem Blatt unsichtbar, erst rund 0,15 rad und ein Hüpfer von 0,16 Kistenhöhen lesen sich als Rütteln.
  Den Ablauf für 2D und 3D aus einer Datei rechnen (`render/kisteAuf.js`), sonst laufen die Ansichten auseinander.

## 7. Klänge

- Im Browser erzeugte Töne empfand der Nutzer als billig. Echte, gemeinfreie Aufnahmen (CC0) nehmen, je Klang
  mehrere Varianten, leicht in der Tonhöhe gestreut.
- Ablauf: Suche mit Lizenzfilter, Kandidaten laden, mit `ffmpeg-static` (im Scratch-Ordner installiert) Lautstärke
  und Pausen ausmessen, zuschneiden, auf gleiche Spitze bringen, als Ogg mono ablegen, Quelle in die README.
- Der erzeugte Klang bleibt als Rückfall, falls eine Datei fehlt.
- **Das Modell kann nicht hören.** Das im Bericht sagen und die unsichersten Klänge nennen. Rückmeldung des
  Nutzers: „gut, aber bisschen laut“ – Aufnahmen spielen deshalb auf 62 %.
- **Hören geht nicht, messen schon.** Im Prüfstand `AudioNode.prototype.connect` abfangen und alles, was zum
  Lautsprecher geht, zusätzlich in einen Analysator leiten; je Klang die Spitze ablesen. Bei Lights Out lagen
  Lichtschalter und Kassettentaste zuerst bei 0,7 (so laut wie ein Schreck) – gesenkt auf unter 0,4. Kleinkram
  gehört unter 0,4, Schrecks um 0,85.
- **Quellen, die ohne Anmeldung gehen:** Kenney-Pakete (Adresse `/download-link/<hex von "assets/<Name>">` liefert
  die Download-Adresse) und OpenGameArt (Suche mit Art „Sound“ und Lizenz CC0 in der Adresse). Lizenz auf der
  Seite jeder Aufnahme nachlesen und in die README schreiben.
- **Seit 20.11.2026 antwortet der Kenney-Download-Link Skripten mit 403** — nicht umgehen. Viele Kenney-Pakete liegen
  auch auf OpenGameArt unter dem Nutzer `kenney` (z. B. „50 RPG sound effects“: Türen, Münzen, Buchseiten, Stoff,
  Schritte) und lassen sich dort direkt laden. Wetter (Regen, Donner): „Rain + Long Thunder“ (wuxiascrub, CC0).
- **Varianten ohne WebAudio:** Spielt ein Spiel über `new Audio()`, eine Liste von Audio-Objekten je Klang anlegen,
  zufällig wählen und `preservesPitch = false` + `playbackRate` 0,94–1,06 setzen (Farm, `useFarmSound.js`).
  Ohne `preservesPitch = false` ändert der Browser nur das Tempo, nicht die Tonhöhe.
- **Gesprochenes als Anschluss bauen, nicht fest einbacken:** je Zeile eine Kennung, dazu eine Datei, wenn es sie
  gibt; sonst Gemurmel und Untertitel. Die Zeilen laufen nacheinander, die Dauer kommt aus der Aufnahme. So kann
  der Nutzer Stimmen nachliefern, ohne dass am Ablauf etwas geändert wird.

## 8. Mehrspieler

- Der Server entscheidet alles, was zählt (Regeln, Treffer, Würfel). Der Browser zeigt an und meldet Wünsche.
- Was alle gleich sehen sollen (Dart, Furzkissen), schickt der Server auch an den Auslöser zurück.
- Koordinaten sind raumlokal. Wer durch eine Öffnung geht, meldet den neuen Raum samt Ort in dessen Koordinaten.
- Jede Nachricht daraufhin prüfen, wer sie bekommen soll: der Raum (Gesten), das Haus (Laufen, Katze) oder eine
  Person (geheime Sicht).
- Bestehende Tests sind das Sicherheitsnetz beim Umbau. Schlägt einer fehl, zuerst verstehen, ob der Test das alte
  Verhalten beschreibt (dann anpassen) oder einen echten Fehler zeigt.

## 9. Bericht an den Nutzer

- Deutsch, zuerst das Ergebnis in einem Satz, dann was geprüft ist und was nicht.
- Abweichungen vom Wunsch und eigene Entscheidungen offen nennen, auch Fehler („das war die falsche Abkürzung“).
- Zahlen nennen, die gemessen wurden. Nichts als geprüft ausgeben, was nur vermutet ist. „Im Prüfstand ohne
  Fehler“ ist etwas anderes als „fühlt sich gut an“ – Letzteres kann nur der Nutzer sagen.
- Grenzen der Lösung als Liste: Was geht noch nicht, was ist ungetestet (oft: Handy, schwacher PC).
- Keine Dateinamen und Fachwörter im Update-Log; im Bericht nur, wo sie helfen.
- Committet und deployt wird nur auf Ansage. Beim Deploy darauf hinweisen, wenn das Backend mit muss.

## 10. Prüfliste vor dem Abschluss einer Antwort

- [ ] Lint sauber, Tests grün (Zahl nennen)
- [ ] Im Prüfstand gelaufen, Fehlerzahl 0, Bilder angesehen
- [ ] Prüf-Server beendet
- [ ] `UPDATES_OFFEN.md` ergänzt, Überholtes umgeschrieben
- [ ] Notiz zum Spiel aktualisiert
- [ ] Im Bericht steht, was nicht geprüft und was noch offen ist
