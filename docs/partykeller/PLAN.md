# Partykeller — Ausbauplan

Angelegt am 23.11.2026 aus der Wunschliste des Nutzers (20 Punkte). Wird Runde für Runde abgearbeitet; erledigte
Punkte abhaken und das Datum dahinter schreiben. Vor jeder Runde `docs/ARBEITSWEISE-SPIELE.md` (Abschnitt 6f und
die Partykeller-Runden) und die Notiz zum Spiel lesen.

Stand beim Anlegen: Runden 4 „Hardtech“, 5 „Bar und Menü“ und die Leuchtstäbe sind gebaut und warten auf Deploy
(Backend muss mit).

Größen: **K** = klein (mehrere davon in einer Sitzung), **M** = mittel (eine halbe bis ganze Sitzung),
**G** = groß (eigene Sitzung, erst Probe, dann Einbau).

---

## Entscheidungen (alle am 23.11.2026 vom Nutzer beantwortet)

- **E1** Spaßteile: für jeden im Partykeller sichtbar, ohne Saal-Einstellung „freizügig“. Nur im Partykeller.
- **E2** YouTube-Suche nach Namen: ohne Schlüssel, also nur die Suche in den eigenen Favoriten (1.4). Punkt 4.4 entfällt.
- **E3** Bass: nur das Sichtbare (Bildwackeln, zitternde Gläser, Boxen), einstellbar vom DJ. Den Ton von YouTube kann
  die Seite nicht verändern — dem Nutzer gesagt.
- **E4** DJ bewerten: ja, den DJ insgesamt mit 1–5 Sternen (nicht je Lied Daumen hoch/runter).
- **E5** Video: links das laufende Lied, rechts beim Übergang das kommende; das kleine Videofenster unten links
  kommt dann weg.
- **E6** Tänze: freie Aufnahmen suchen; die einfachen Tänze dürfen dafür aus dem Rad verschwinden.
- **E7** Dach auf: Dach fährt auseinander, die Tanzfläche hebt mit allen darauf ab, rundherum Feuerwerk.

Die ursprünglichen Fragen zum Nachlesen:

- **E1 — Spaßteile (Brüste, Unterwäsche, Pimmel) für wen sichtbar?** Säle sind öffentlich, Gäste brauchen kein
  Konto, und Streamer zeigen den Saal auf Twitch. Vorschlag: Die Teile gibt es nur im Partykeller (nicht in
  Worldflip, Blobby, Spieleabend, nicht im Laden-Schaufenster). Der Gastgeber schaltet seinen Saal auf
  „freizügig“ (steht in der Saal-Liste), und jeder hat im Menü einen Schalter „Spaßteile ausblenden“ für den
  eigenen Bildschirm (für Streamer). Blockiert: 3.3, 5.3.
- **E2 — YouTube-Suche nach Namen braucht einen Google-Schlüssel.** Ohne Schlüssel gibt YouTube keine Suche her.
  Der kostenlose Schlüssel reicht für rund 100 Suchen am Tag für alle zusammen; der Server merkt sich Ergebnisse
  und begrenzt je Person. Der Nutzer müsste den Schlüssel in der Google Cloud Console anlegen und in die
  Server-`.env` legen. Ohne Schlüssel bleibt nur die Suche in den eigenen Favoriten (1.4). Blockiert: 4.4.
- **E3 — Was heißt „Bass“?** Den Ton von YouTube kann die Seite nicht verändern (fremdes Fenster). Möglich ist:
  ein Bass-Regler, der die Wucht steuert, die man *sieht* (Boxen-Membranen, Bildwackeln, Boden, Getränke auf den
  Tischen zittern), und wahlweise ein echter aufgenommener Kick-Schlag, der im Takt leise untergemischt wird.
  Frage: nur sichtbar, oder auch der untergemischte Schlag? Blockiert: 4.1 (nur der hörbare Teil).
- **E4 — „DJ raten“ lese ich als „den DJ bewerten“** (englisch „rate“), nicht als Ratespiel. Stimmt das?
  Blockiert: 4.3.
- **E5 — Video neben der Leinwand: „beides“ heißt zweimal dasselbe Video laden** (doppelte Daten, zwei Player
  müssen gleich laufen). Vorschlag: links das laufende Lied, rechts beim Übergang das kommende — die beiden
  Decks gibt es schon. Sonst nur eine Seite. Blockiert: 6.1 (nur die Aufteilung).
- **E6 — Neue Tänze brauchen Aufnahmen.** Bhangra und Fußarbeit lassen sich nicht glaubhaft von Hand bauen.
  Ich suche zuerst frei verwendbare Bewegungsaufnahmen. Finde ich keine guten, bräuchte es Aufnahmen von Mixamo
  (kostenlos, aber nur mit Adobe-Konto herunterladbar — die müsste der Nutzer laden). Blockiert: 5.1 erst, wenn
  die freie Suche nichts bringt.
- **E7 — Dach auf: Was fliegt?** Früher hieß es „die Fläche fliegt“, jetzt „Feuerwerk und Fliegen“. Vorschlag:
  Das Dach fährt auseinander, die Tanzfläche hebt mit allen darauf ab und steigt über die Dächer, rundherum
  Feuerwerk; wer nicht auf der Fläche steht, sieht von unten zu. Dazu können die Leute auf der Fläche selbst
  springen und kurz schweben. Blockiert: 8.1.

---

## Runde 1 — Kleinkram am Tablet und an der Steuerung

- [x] **1.1 Nebel hält länger (K)** — 23.11.: ein Nebelstoß hängt 20 s im Raum statt 6 (quillt auf, steht, löst sich
  die letzten 9 s auf). Geprüft bei Dichte 45 %; 30/85 % nicht eigens angesehen.
- [x] **1.2 Keine Tänze von selbst, Tanz bleibt beim Laufen (K–M)** — 23.11.: kein Tanzen von selbst mehr (auch
  nicht der DJ). Der gewählte Tanz läuft beim Gehen weiter, man zieht dabei mit 60 % Tempo durch den Saal; Ende
  nur über „Aufhören“. Der Server merkt sich den Tanz jetzt für alle, die später kommen. **Nicht gebaut:**
  „Oberkörper tanzt, Beine laufen“ — die Figur spielt eine Bewegung zur Zeit, die Füße gleiten also etwas. Wenn
  das stört: eigener Schritt am Skelett aller Blobs (trifft auch die anderen Spiele).
- [x] **1.3 Sich von vorne sehen (K)** — 23.11.: Taste C halten oder Schalter im Menü unter „Bild“. Steht vor
  einem eine Wand, rückt die Kamera näher oder schaut schräg von der Seite.
- [x] **1.4 Favoriten nach Namen durchsuchen (K)** — 23.11.: Suchfeld über der Liste (Titel und Ordner).
- [x] **1.5 Playlist direkt einfügen (M)** — 23.11.: Knopf „Ganze Playlist“ erscheint, sobald der Link eine
  Playlist enthält; die Playlist des Saals fasst jetzt 100 statt 40 Lieder (YouTube nennt höchstens 200).
  Ursprünglicher Plan: — ein YouTube-Playlist-Link im Eingabefeld legt alle Lieder auf einmal
  in die Playlist (bis 200). Geht ohne Schlüssel: Ein unsichtbarer Player lädt die Liste und nennt die Lieder,
  die Titel kommen wie bisher nach. Server: neue Aktion für viele Lieder auf einmal, mit Obergrenze.
- [x] **1.6 Ordner bei Favoriten (M)** — 23.11.: ein Ordner ist der Name an seinen Liedern (kein leerer Ordner
  möglich); anlegen über die Auswahl am Lied, umbenennen, auflösen, „Alle in die Playlist“.
  Ursprünglicher Plan: — Ordner anlegen, umbenennen, löschen; Lied in Ordner schieben; „ganzen
  Ordner in die Playlist“. Vorsicht: Die Sammlung liegt am Konto und wird zwischen Geräten zusammengeführt
  (`kontoStand.js`) — Ordner brauchen dieselben Zeitstempel und gemerkten Löschungen, mit Tests.
- [x] **1.7 Eigene Farben für die Bühne (K–M)** — 23.11.: neunte Stimmung „Eigene“ mit **zwei** Farben (die
  Lichter rechnen überall mit einem Farbpaar; eine dritte wäre ein Umbau der Lichtfiguren). Server reicht die Farben geprüft durch; gemerkt je DJ-Browser.

## Runde 2 — Bar, Rausch, Sofa

- [x] **2.1 Glas wirklich in der Hand (M)** — 23.11.: Karte an der Bar (Bier 4 Schlucke, Cocktail 3, Kurzer 1),
  Glas in der Hand und am Bildrand der Ich-Sicht, Taste Q trinkt, das leere Glas verschwindet (kein Abstellen).
  **Offen: Anstoßen und alle Klänge** (Gläser, Schluck) — dafür fehlen noch echte Aufnahmen. Ursprünglicher Plan: Der Barkeeper stellt das Glas hin, man nimmt es mit. Es bleibt in
  der Hand (auch beim Tanzen, auch in der Ich-Sicht am Bildrand), man trinkt selbst per Taste in Schlucken, der
  Pegel im Glas sinkt, leeres Glas stellt man ab. Drei Getränke mit eigener Form und Stärke (Bier, Cocktail mit
  Schirmchen, Kurzer). Anstoßen: zwei mit Glas voreinander → Gläser klirren (echte Aufnahme).
- [x] **2.2 Betrunken von außen sichtbar (K–M)** — 23.11.: Wangen ab Stufe 1, Nase und müde Augen ab 3, Schluckauf
  ab 2, Bläschen ab 4. Ursprünglicher Plan: rote Wangen und Nase ab Stufe 2, Schluckauf mit kleinem Hüpfer,
  ab Stufe 4 Bläschen über dem Kopf und stärkeres Torkeln, halb geschlossene Augen. Alles aus der Stufe
  errechnet, die der Saalstand schon trägt — kein neuer Zeitgeber.
- [x] **2.3 Kotzen (M)** — 23.11.: ein Schluck über 5,85 sofort, sonst ab Stufe 5 im Schnitt nach 40 s (nicht im
  Schlaf); danach 1,5 Stufen nüchterner, Pfütze 60 s, Ausrutschen nur für den, der hineintritt (andere sehen ihn
  nur schlittern, nicht kippen). **Offen: der Klang.** Ursprünglicher Plan: ab Stufe 5 nach einer Weile (und sicher beim Weitertrinken auf Stufe 6): Figur beugt
  sich vor, Schwall, Pfütze am Boden, die nach einer Minute verschwindet; andere rutschen kurz darin aus.
  Danach eine Stufe nüchterner. Der Server löst aus, damit es alle gleich sehen. Klang: Aufnahme suchen (CC0),
  kein erzeugter Ton.
- [x] **2.4 Aufs Sofa setzen (M)** — 23.11.: 15 Plätze (je Ecke 3 + 2), E setzt, eine Lauftaste steht auf; wer
  sich als DJ setzt, gibt das Pult frei. Ursprünglicher Plan: an allen Sofas der drei Sitzecken mit E hinsetzen, aufstehen mit Laufen.
  Server kennt die Plätze (einer je Platz). Vorlage: Sitzen im Spieleabend.
- [x] **2.5 Chips essen, dicker werden (K–M)** — 23.11.: 0,5 Stufen je Griff bis 6 (gut doppelt so breit), eine
  Stufe klingt in 2 min ab, beim Tanzen dreimal so schnell. Ursprünglicher Plan: Schüssel auf den Tischen der Sitzecken; im Sitzen essen, der
  Blob wird Stück für Stück dicker (wie im Spieleabend), Tanzen macht langsam wieder dünner. Server merkt sich
  den Bauch wie den Rausch („Stufe seit wann“).

## Runde 3 — Sachen und Kleidung

- [x] **3.1 Neue Sachen für die Hand (M)** — 24.11.: sieben Sachen für die linke Hand (Wunderkerze, Tröte,
  Schaumstoff-Finger, Luftballon, Seifenblasen-Pistole, Fächer, Konfetti-Kanone), Auswahl im Menü unter „Party“
  (kein Rad auf L — L bleibt bei den Leuchtstäben, die beide Hände brauchen). Taste F benutzt Tröte und Kanone.
  In der Ich-Sicht sieht man die eigene Sache nicht (nur von hinten und von vorn). Ursprünglicher Plan: wie die Leuchtstäbe, über dieselbe Auswahl (Taste L wird zum
  kleinen Rad): Wunderkerze, Tröte (mit Ton), Schaumstoff-Finger, Luftballon an der Schnur, Seifenblasen-Pistole,
  Fächer, Konfetti-Kanone (ein Schuss, lädt nach). Jede Sache von vorn fotografieren.
- [x] **3.2 Party-Kleidung (M)** — 24.11.: neun Stücke (zwei Brillen, Partyhut, Bierhelm, Hasenohren, Blumenkette,
  Federboa, Knicklicht-Ketten, Neon-Schweißbänder). **Nicht gebaut: Glitzer-Jacke und Netzhemd** — die bräuchten
  einen eigenen Stoff auf dem Körper statt angehängter Teile. Ursprünglicher Plan: nur im Partykeller wählbar (eigene Liste, damit die anderen Spiele mit
  derselben Figur unberührt bleiben): Regenbogen-Brille, Lamellen-Brille, Partyhut, Bierhelm mit Schläuchen,
  Blumenkette, Glitzer-Jacke, Netzhemd, Federboa, Neon-Schweißbänder, Knicklicht-Ketten, Hasenohren.
- [x] **3.3 Spaßteile (K–M)** — 24.11.: Brüste (auch mit Nippel-Quasten, die beim Tanzen kreisen), Unterwäsche,
  Tanga, Pimmel zum Ankleben (federt nach), Riesen-Hintern, aufblasbares Pimmel-Kostüm, Flitzer (ohne Outfit, mit
  schwarzem Balken), dazu der Tanz „Twerk“ im Rad. Für alle sichtbar, ohne Schalter (E1). Ursprünglicher Plan: anklebbarer Pimmel (wackelt beim Tanzen und Laufen nach),
  Brüste, Unterwäsche-Sets, Nippel-Quasten, Tanga. Bewusst als Knete-Witz gebaut, in Blob-Farbe oder knallbunt.
  Samt Schaltern aus E1.

## Runde 4 — DJ-Pult

- [x] **4.1 Bass-Regler (M)** — 24.11.: Regler „Bass“ im Tablet unter „Licht“ (0–100 %, Vorgabe 60): steuert
  Bildwackeln, Boxen-Membranen und das Zittern der Gläser am Tresen und der Chips-Schalen. **Nicht gebaut:**
  Drehknopf am Pult, Druckwelle im Nebel, Zittern der Gläser in der Hand. Ursprünglicher Plan: Regler am Tablet und Drehknopf am Pult. Steuert:
  Membranen der Boxen, Stärke des Bildwackelns je Schlag, Zittern von Gläsern und Chips-Schüsseln, Druckwelle
  im Nebel vor den Boxen. Der eigene Schalter „Bildwackeln dämpfen“ gilt weiter.
- [x] **4.2 Mehr Effekte (M)** — 24.11.: Funken, Blender, Seifenblasen, Luftballons, Schaum als Felder im Tablet,
  Schwarzlicht als Schalter (Tablet und Knopf „UV“ am Pult). **Nicht gebaut:** Laser-Gitter; Luftballons lassen
  sich nicht wegschubsen (sie fallen, liegen 26 s und verschwinden); im Schwarzlicht leuchten keine Zähne.
  Ursprünglicher Plan: Funkenfontänen am Bühnenrand, Seifenblasen, Luftballons fallen von der Decke
  (man kann sie wegschubsen), Schaumkanone (Schaum liegt eine Weile auf der Tanzfläche), Schwarzlicht (alles
  dunkel, Leuchtstäbe, Neon-Kleidung und Zähne leuchten), Blender (alle Lichter weiß auf die Menge, ein Schlag),
  Laser-Gitter. Neue Knöpfe in die Leiste am Pult einsortieren.
- [x] **4.3 DJ bewerten, steht an der Leinwand (M)** — 24.11.: Sterne im Tablet der Gäste, Schnitt und Zahl der
  Stimmen an der Leinwand und im Kopf des Tablets; wechselt der DJ oder geht ein Gast, zählt seine Stimme nicht
  mehr. Ursprünglicher Plan: jeder Gast gibt dem DJ 1–5 Sterne (eine Stimme je DJ,
  änderbar; wechselt der DJ, beginnt die Wertung neu). Auf der LED-Wand: Name des DJs, Sterne im Schnitt und Zahl
  der Stimmen. Kein Punktekonto, nichts wird gespeichert — nur der Abend im Saal.
- **4.4 YouTube-Suche nach Namen** — entfällt (E2: kein Schlüssel). Die Suche in den Favoriten gibt es (1.4).

## Runde 5 — Tanzen

- [x] **5.1 Tänze mit Choreografie (G)** — 24.11.: zehn weitere Aufnahmen aus der CMU-Datenbank gefunden und
  umgerechnet (Macarena, Toprock, Breakdance, Kasatschok 2, drei weitere Bhangra, Charleston flott, Twist, Salsa 3;
  6–13 s lange Abfolgen), dazu die schon vorhandenen, bisher ungenutzten Salsa 2, Charleston 2 und Mickey. Das Rad
  hat jetzt drei Sätze (Rave, Choreo, Spaß); Groove, Hüpfen und Hampelmann sind heraus. Ablauf zum Nachrüsten:
  `Frontend/scripts/dancerBake/nachruesten.mjs`. Die Bewegungs-Datei wuchs von 814 KB auf 1,4 MB — sie lädt auch
  in den Stream-Szenen. Die Macarena hat an der Nahtstelle eine Vierteldrehung (im Original springt man dort um).
  Ursprünglicher Plan: längere Abfolgen statt kurzer Schleifen: Bhangra, Shuffle
  und Fußarbeit, Charleston, Macarena-artiger Reihentanz. Über die vorhandene Backstrecke für Bewegungen, auf
  Schläge geeicht wie die Rave-Tänze. Die einfachen Tänze im Satz „Klassisch“ fliegen dafür raus (Nutzer, E6).
- [x] **5.2 Tanzkreis (M–G)** — 24.11.: Knopf im Tänze-Rad (eröffnen / dazukommen / verlassen); alle stehen auf
  einem Ring, klatschen im selben Takt, alle 12 s tanzt der Nächste in der Mitte (sein gewählter Tanz, sonst
  Toprock); eine Lauftaste verlässt den Kreis; höchstens zehn. Kein Wechsel per Taste. Ursprünglicher Plan: jemand eröffnet einen Kreis auf der Tanzfläche (Rad → „Kreis“), wer dazukommt,
  wird auf den Kreis gestellt und klatscht im Takt einen gemeinsamen Anfeuertanz. Einer tanzt in der Mitte frei;
  nach 16 Schlägen oder per Taste kommt der Nächste dran. Server führt Kreis, Reihenfolge und Mitte.
- [x] **5.3 Stange (M)** — 24.11.: Podest mit Stange rechts neben der Tanzfläche, E geht hinauf; man kreist um
  die Stange, hält sich fest, steigt hoch und rutscht herunter und trägt dabei Brüste und Unterwäsche. Eine
  Lauftaste kommt herunter. **Nicht gebaut:** eigene Figuren (kopfüber), Scheine werfen. Ursprünglicher Plan: Podest mit Stange neben der Tanzfläche, mit E ran: eigene Bewegungen
  (drehen, hochklettern, kopfüber). Solange man dran ist, trägt der Blob Brüste und Unterwäsche. Andere können
  Scheine werfen (nur Bild, kein Geld, kein Konto). Ein Platz, wer dran ist, weiß der Server.

## Runde 6 — Musikvideo im Saal

- [x] **6.1 Video neben der Leinwand (G)** — **am 24.11. auf Wunsch des Nutzers wieder entfernt (9.10).** Gebaut war am 24.11.: zwei Leinwände links und rechts der LED-Wand; links das
  laufende Lied, rechts im Übergang das kommende (nach dem Übergang wandert es nach links). Der Player liegt hinter
  dem Spielbild und wird jedes Bild auf die Leinwand verzerrt (`videoWand.js`). Das kleine Fenster ist weg und
  erscheint nur noch für „Musik einschalten“, „Musik starten“ oder einen Fehler. **Sparmodus und Handy:** dort
  bleibt das kleine Fenster (das Loch braucht ein durchsichtiges Spielbild); abschaltbar im Menü unter „Bild“.
  Bekannt: Im Rausch wird das Spielbild unscharf, das Video bleibt scharf. Ursprünglicher Plan: Das Video ist ein fremdes Fenster und lässt sich
  nicht als Bild in die 3D-Welt legen. Weg: Das Videofenster liegt hinter dem Spielbild, das Spielbild bekommt
  an der Stelle der Seiten-Leinwand ein „Loch“; so stehen Figuren und Boxen richtig davor. **Erst als Probe**
  (ein Bild aus drei Blickwinkeln, mit Nebel und Blitzlicht), weil unklar ist, wie Nebel, Unschärfe im Rausch
  und der Sparmodus damit umgehen. Das kleine Videofenster unten links kommt dann weg (Nutzer, E5). Offen: was Sparmodus und Handy
  zeigen, wenn das Loch dort nicht geht — der Player muss sichtbar bleiben, sonst spielt YouTube nicht.

## Runde 7 — Minispiele im Saal

- [x] **7.1 Airhockey (G)** — 24.11.: Tisch vorn rechts im Saal, E an einer kurzen Seite tritt heran, die Maus
  (am Handy der Finger) führt den Schläger in der eigenen Hälfte, der Server rechnet dreißigmal je Sekunde; bis
  7 Tore, danach Revanche; allein kann man üben. Anzeigetafel über dem Tisch, Spielstand oben im Bild. Kein Bot
  als Gegner. Ursprünglicher Plan: Tisch in einer Ecke, zwei Leute, Server rechnet Puck und Schläger (wie bei den
  anderen Mehrspieler-Spielen), Zuschauer sehen mit. Bis 7 Tore.
- [ ] **7.2 Weitere, je eine eigene Sitzung** — Bierpong und Trichter sind gebaut (Runde 13). Offen, nach Wahl des
  Nutzers: Tischkicker (2 gegen 2), Dart (gibt es im Spieleabend, ließe sich herübernehmen), Stopptanz (der
  DJ löst aus: Musik hält an, wer sich bewegt, fliegt raus), Limbo unter dem Laserstrahl.

## Runde 8 — Dach auf

- [x] **8.1 „Die Welt geht ab“ (G, Ablauf E7)** — 24.11.: Knopf „Dach“ am Pult und „Dach auf“ im Tablet (Effekte).
  Ablauf über 60 s, für alle aus der Serverzeit: Die Luke über der Tanzfläche fährt in zwei Klappen auseinander
  (Traversen, Scheinwerfer und Discokugel fahren mit), die Leinwand zählt 8 s herunter, dann hebt die Tanzfläche mit
  allen ab, die darauf stehen (Geländer fährt aus, der Rand ist gesperrt), schwebt 30 s auf 15 m über Dach und Stadt
  im Feuerwerk (rund 100 Raketen, am Ende sieben je Sekunde), sinkt und das Dach schließt. Wer unten bleibt, sieht
  durch die Luke zu (man kann jetzt weiter nach oben schauen). Einmal je Lied, nur bei laufender Musik.
  **Nicht gebaut:** die Bedingung „erst bei guter Wertung“ (ein DJ ohne bewertende Gäste könnte das Dach sonst nie
  öffnen — auf Wunsch nachrüstbar); selbst springen und schweben auf der Fläche; der DJ fliegt nicht mit (das Pult
  steht auf der Bühne); Seifenblasen bleiben im Saal. Der Server kennt die Höhe nicht — nichts am Server hängt daran.
  **Offen: echter Knall** (siehe Klänge). Ursprünglicher Plan: vom DJ ausgelöst, für alle gleichzeitig über die Serverzeit.
  Schritte: (1) Probe ohne Projektänderung: Dach fährt auseinander, Nachthimmel mit Stadt-Kulisse darum.
  (2) Feuerwerk als Teilchen (zwei Zeichenaufrufe wie bei den Flammen). (3) Tanzfläche hebt ab, Figuren darauf
  fahren mit; Wegfinder und Server kennen die Höhe. (4) Rückweg: Fläche senkt sich, Dach schließt. Der DJ kann
  es nicht dauernd auslösen (Vorschlag: einmal je Lied, erst wenn die Stimmung aus 4.3 hoch genug ist).

---

## Runde 9 — Liste nach dem ersten Anspielen (Nutzer, 24.11.2026)

- [x] **9.1 Stange** — eigenes Outfit, Hut und alles Gewählte sind an der Stange weg; dafür lange Haare, Brüste und
  Unterwäsche. Nichts in den Händen (kein Glas, keine Leuchtstäbe). Drehung und Auf-und-Ab laufen knapp dreimal
  langsamer.
- [x] **9.2 Quasten** — echtes Pendel (Trägheit, Gewicht, feste Schnurlänge); beim Tanzen gibt die Brust einen
  kreisenden Schwung mit.
- [x] **9.3 Unterwäsche** — Slip mit hohem Beinausschnitt (vorn Dreieck, hinten schmaler Lappen, schmaler Bund,
  Schleife) statt der geschlossenen Halbkugel („Windel“); BH mit Trägern.
- [x] **9.4 Pimmel zum Ankleben** — sitzt 22 cm höher.
- [x] **9.5 Schaum von den Seiten** — zwei Schaumkanonen links und rechts der Tanzfläche sprühen 6,5 s Flocken im
  Bogen; der Schaum wächst von den Seiten zur Mitte.
- [x] **9.6 Schwarzlicht** — alle Lampen dimmen (auch Bar, Sitzecken, Eingang, Bühne), dazu geht die Belichtung
  herunter; Lichtleisten, Kegel, LED-Wand, Bänder und Tanzboden glimmen nur noch. Was selbst leuchtet, bleibt hell.
- [x] **9.7 Kotzen selbst steuern** — nur noch auf Taste K, ab Stufe 3 („betrunken“), weiter 25 s Pause. Nichts
  geschieht mehr von selbst (auch nicht beim Trinken ganz oben).
- [x] **9.8 Beim Kotzen stehen bleiben** — man kann 2 s nicht laufen; der Schwall landet auf dem Boden, auf dem man
  steht (auch auf Podest und schwebender Fläche).
- [x] **9.9 DJ-Geräte richtig herum, DJ spielt an den Knöpfen** — Laptop, Anzeigen und Regler zeigen zum DJ; mit
  offenem Tablet hält der DJ hinter dem Pult kein Tablet mehr, seine Hände arbeiten an Knopfleiste und Playern.
- [x] **9.10 Video-Leinwände wieder weg** — es gibt wieder nur das kleine Videofenster; der Schalter im Menü ist
  entfernt. (Der Code für die Leinwände in `ui/PartyMusik.jsx` und `videoWand.js` liegt noch ungenutzt da.)
- [x] **9.11 Leistung** — siehe Messwerte in ARBEITSWEISE-SPIELE.md: Effekte beim ersten Auslösen 12 ms statt rund
  120 ms Standbild (alles wird beim Laden vorab übersetzt), Zeichenaufrufe −9 bis −11 % (feste Möbel und Traversen
  je Material verschmolzen, Schatten nur von großen Figurenteilen), kein Video mehr hinter dem Spielbild.
  **Offen:** Die Figuren sind der größte Posten (rund 60 Zeichenaufrufe je Blob) — das wäre ein Umbau an der
  gemeinsamen Figur aller Spiele. Auf einem schwachen Rechner nicht gemessen.
- [x] **9.12 Spiel für die Sitzecke** — Flaschendrehen: auf jedem Tisch liegt eine Flasche; wer in der Ecke sitzt,
  schaut sie an und dreht (E). Sie bleibt bei jemandem aus der Ecke stehen. **Nicht gebaut:** Kartenspiel.
- [x] **9.13 DJ-Pult erhöht, fliegt mit** — **am 25.11. vom Nutzer verworfen und ersetzt, siehe 11.1.** Gebaut war: Podest (0,7 m) am hinteren Rand der Tanzfläche mit Rampen links und
  rechts; es ist Teil der Plattform und hebt bei „Dach auf“ mit ab. Die Bühne dahinter trägt nur noch LED-Wand,
  Boxen und Flammen. Der Tanzkreis bleibt vor dem Podest.
- [x] **9.14 Lichter in der Stadt** — Laternen als Ketten entlang aller Straßen (statt nur an Kreuzungen), rote
  Warnlichter auf hohen Häusern, 22 Scheinwerfer in den Himmel (18 von Dächern der Stadt, 4 von den Ecken des
  eigenen Dachs).
- [x] **9.15 Lila Leuchtstab** — neunte Farbe.
- [x] **Anstoßen** (aus Runde 2 offen) — beide mit Glas, nah beieinander: den anderen ansehen und E. **Offen:** das
  Klirren ist ein Behelf (zwei hohe Klacks), eine echte Aufnahme fehlt.

## Runde 10 — Fotobox und Klo (Nutzer, 24.11.2026)

- [x] **10.1 Fotobox** — Kabine vorn links an der Eingangswand, davor die Kamera auf einer Säule. Kamera oder
  Rückwand ansehen und E: Man geht hinein, sieht sich durch die Kamera, nach 3 s Countdown entstehen vier Bilder im
  Abstand von 1,8 s; am Ende zeigt ein Fenster den Streifen mit Knopf zum Herunterladen (JPEG, 520 × 1594). Wer mit
  in der Kabine steht, ist auf den Bildern. Der Server weiß davon nichts — das Bild entsteht im eigenen Browser
  und geht nirgends hin. **Nicht gebaut:** dass alle in der Kabine denselben Streifen bekommen (jeder löst selbst
  aus); Begrenzung auf vier Leute. **Offen:** ein echtes Auslöser-Geräusch (jetzt: Lichtschalter-Klick).
- [x] **10.2 Klo** — Raum vorn rechts neben dem Airhockey (Tür zum Saal, Schild „WC“): zwei Kabinen, Waschbecken,
  Kritzelwand. In der Kabine die Schüssel ansehen und E: übergeben ohne Pfütze im Saal (ab Stufe 3). Waschbecken:
  die Bemalung aus dem Schlaf geht ab. Kritzelwand: E öffnet die Wand groß, gemalt wird mit Maus oder Finger in
  sechs Farben; jeder Strich geht an alle, die Wand bleibt, solange der Saal offen ist (höchstens 160 Striche, die
  ältesten fallen weg). Im Klo kann man sich nicht aneinanderhängen (Polonaise). **Nicht gebaut:** Türen an den
  Kabinen, Radieren, Text tippen; niemand moderiert, was an der Wand steht — der Gastgeber kann nur hinauswerfen.

## Runde 11 — Rückmeldung zu Runde 9 und 10 (Nutzer, 25.11.2026)

- [x] **11.1 Pult nicht auf der Tanzfläche** — das Podest aus 9.13 ist wieder weg, der Saal ist wie davor. Das Pult
  steht auf der Bühne, 35 cm weiter vorn als früher, auf einer eigenen Plattform (5 × 2,5 m). Bei „Dach auf“ hebt sie
  getrennt von der Tanzfläche ab und schwebt 1,5 m höher. Die Dachluke reicht dafür weiter nach hinten; die hintere
  Klappe fährt über die Rückwand hinaus, die Traverse darunter bleibt am Rand der Öffnung stehen.
- [x] **11.2 Sachen in die rechte Hand** — Tröte, Ballon und die übrigen Sachen hält man rechts; das Glas ist dafür
  in die linke Hand gewandert (trinken und anstoßen mit links), Chips greift die rechte.
- [x] **11.3 Menüs übersichtlicher** — Tablet am Pult, „Effekte“: oben zwei große farbige Felder „Drop anzählen“
  (rot) und „Dach auf“ (orange) mit je einer kurzen Zeile, darunter die zehn Effekte; alle langen Erklärtexte sind
  weg (auch unter Takt, Bass, Favoriten — was eine Erklärung braucht, steht als Tooltip am Bedienteil). Menü: vier
  Reiter statt fünf („Blob“ und „Party“ sind „Aussehen“), Leuchtstäbe als Farbtupfer, die elf Plätze für
  Party-Sachen je als Auswahlfeld statt als Knopfreihen.
- [x] **11.4 Klo getrennter** — ein geschlossener Raum: außen dunkle Wände wie der Saal, eigene Decke, eine Tür mit
  gelbem Rahmen, die aufgeht, wenn jemand davor oder dahinter steht. Die Kamera bleibt drinnen in seinen Wänden.

## Runde 12 — Rückmeldung zu Runde 11 (Nutzer, 24.11.2026)

- [x] **12.1 Unterwäsche** — Ursache des „zu groß, sitzt nicht am Blob“: Die Teile waren nach falschen Körpermaßen
  gebaut (0,46 statt 0,42 Radius). Jetzt nach den echten Maßen aus `blobRig.js`: kleiner, tief sitzender Slip direkt
  auf dem Körper, BH ohne Träger und ohne Ring — zwei kleine Körbchen an einem dünnen Band, nichts schwingt mehr
  hinten. **Offen:** Die Hals-Teile (Kette, Boa) sitzen noch nach den alten Maßen; nicht verlangt, nicht angefasst.
- [x] **12.2 Tänze-Rad** — Oval um die eigene Figur, die man dabei von vorn sieht. Fährt man über einen Tanz, macht
  der eigene Blob ihn vor (nur bei einem selbst; die anderen sehen erst den gewählten Tanz). Unten steht, was läuft,
  mit „Aufhören“; der laufende Tanz ist im Rad markiert. Am Handy bleibt die Liste in zwei Spalten ohne Vorschau.
- [x] **12.3 Umkleide** — Kabine links neben der Fotobox (Spiegel, Vorhang, Schild). Spiegel ansehen und E: Man steht
  drin, sieht sich von vorn, und am rechten Rand liegt eine Leiste mit Leuchtstäben und allen Party-Sachen, je Stück
  ein Knopf — jede Wahl sitzt sofort. Das Bild ist dort heller (auch bei Schwarzlicht). Kein echtes Spiegelbild.
- [x] **12.4 Töne des Nutzers eingebaut** — Anstoßen, Kotzen (drei Varianten), Wasserhahn, Klospülung, Dach-Motor,
  Düsen, Feuerwerk (Pfeifen beim Aufstieg, Knall, Knistern, Vorbeizischen). Die Feuerwerks-Datei mit Knall und
  Knistern wurde in zwei Dateien geschnitten. Siehe „Klänge“.
- [x] **12.5 Funkenfontänen** — die Funken waren Quadrate (Punkte ohne Textur) und zu groß; jetzt runde, kleine Punkte.
- [x] **12.6 Beim DJ mitfahren** — die Bühnenplattform ist breiter (8,8 m statt 5 m); Gäste stehen links und rechts
  neben dem Pult. Hinter dem Pult ist nur der Platz des DJs; wer sonst dorthin läuft, wird zur Seite geschoben.
- [x] **12.7 Der DJ landet selbst** — die Fläche bleibt oben, bis der DJ „Landen“ drückt (derselbe Knopf am Pult und
  das große Feld im Tablet; frühestens 16 s nach dem Start), sonst nach 3 Minuten von selbst. Beim Landen läuft das
  Finale des Feuerwerks, das Sinken und Schließen dauert 14,5 s.
- [x] **12.8 Mehr los da oben** — Drohnen-Schau hinter der Bühne (150 Lichter, vier Bilder im Wechsel: Herz, Stern,
  Smiley, Note); Knopf „Feuerwerk-Salve“ im Tablet, solange man fliegt; das Feuerwerk läuft in einer Schleife von
  32 s statt einmal durch. Weitere Ideen: siehe unten „Ideen für oben“.
- [x] **12.9 Musik war stumm** — Ursache: Der YouTube-Player lädt laut Datenschutzerklärung erst nach Zustimmung, und
  die Frage stand klein in der Ecke. Jetzt fragt der Partykeller einmal groß beim ersten Betreten („Mit Musik“ /
  „Ohne Musik“); die Antwort bleibt gemerkt. Ganz ohne Frage ginge es nur mit geänderten Rechtstexten (beide Sprachen).
- [x] **12.10 Trinken deutlicher** — mit Glas in der Hand steht ein Hinweis „Q · trinken“ am Bildrand.

**Ideen für oben (nicht gebaut, zur Auswahl):** Zeppelin, der mit dem Liedtitel vorbeifährt · Rundflug: die Fläche
zieht langsam eine Runde über die Stadt · in der Schwerelosigkeit springen (hoch und langsam, nur oben) · Wunderkerzen
für alle auf Knopfdruck · Sternschnuppen, bei denen alle „Oh“ machen · Leuchtschrift des DJs am Himmel (Drohnen
schreiben ein Wort) · Nachbarn auf den Dächern, die mittanzen · Hubschrauber mit Suchscheinwerfer.

## Runde 13 — Rückmeldung zu Runde 12 (Nutzer, 24.11.2026)

- [x] **13.1 Bühne tiefer** — nicht die Breite war das Problem, sondern die Tiefe: Hinter dem DJ war ein halber
  Meter Plattform, wer einen Schritt zurück stand, blieb unten. Jetzt reicht sie 1,5 m hinter den DJ-Platz (bis
  kurz vor die LED-Wand; Luke und Rig fahren entsprechend weiter). Dazu großzügiges Abheben: Wer bis 70 cm neben
  einer Plattform steht, fliegt mit und wird daraufgestellt; der DJ auch aus 2 m.
- [x] **13.2 Kein Video mehr** — das Fenster unten links ist weg. Der Player läuft außerhalb des Bilds weiter (nur so
  kommt der Ton); ein kleines Fenster erscheint nur, wenn man etwas tun muss (Musik erlauben, Musik starten, Fehler).
  **Hinweis:** YouTube verlangt in seinen Bedingungen einen sichtbaren Player — dem Nutzer gesagt.
- [x] **13.3 Alles liegt am Blob an** — Blumenkette, Federboa und Knicklicht-Ketten lagen als Ring auf Höhe des
  Kopfs (alte Körpermaße) und schnitten durch ihn. Jetzt liegt jedes Stück als Reif genau auf der oberen Rundung des
  Körpers (`reifAuf` in partyTeile.js). Schweißbänder sitzen als Band am Handgelenk und drehen sich mit dem Arm.
  Brillen-Bügel laufen nach hinten zum Kopf (standen vorher wie Flügel ab). Alle elf Plätze von vorn fotografiert,
  die Hals-Teile auch von der Seite und von hinten.
- [x] **13.4 „Aufhören“ ging nicht** — der Server meldet den eigenen Tanz nur den anderen; das Rad hielt einen für
  „tanzt nicht“ und sperrte den Knopf. Die Seite merkt sich den eigenen Tanz jetzt selbst.
- [x] **13.5 Umkleide** — der Vorhang ist schmal an die Seitenwand geschoben; solange man vor dem Spiegel steht, sind
  alle anderen Blobs und ihre Namensschilder ausgeblendet (nur bei einem selbst).
- [x] **13.6 Trichter und Bierpong** — Trichter: viertes Getränk an der Bar, ein ganzes Bier auf einen Zug (1,8 Stufen,
  3,2 s, Trichter über dem Kopf). Bierpong: Tisch vorn links zwischen Eingang und Fotobox, je sechs Becher. Ohne
  Anmelden: hinter ein Ende stellen, mit dem Fadenkreuz auf einen Becher zielen, E wirft. Der Ball landet in der
  Nähe des Ziels — je betrunkener, desto weiter daneben. Treffer: Becher weg, wer an dem Ende steht, trinkt (0,3
  Stufen). Alle sechs weg: gewonnen, nach 6 s wird neu aufgebaut. **Nicht gebaut:** Abpraller, Mannschaften,
  Nachwurf, „ein Zweiter hält den Trichter“.
- [x] **13.7 Dropzeit je Lied** — im Tablet unter „Effekte“: im Moment des Drops „Der Drop ist genau jetzt“ drücken;
  danach zählt der Saal an dieser Stelle 4 s vorher von selbst an (±1 s zum Nachstellen, Löschen). Die Zeit bleibt
  im Browser des DJs je Lied gemerkt und stellt sich beim nächsten Auflegen von selbst ein; im Reiter „Musik“ sitzt
  eine rote Marke am Balken. (Seit Runde 14 im Reiter „Einstellungen“ und am Konto gespeichert.)
- [x] **13.8 Laser-Drohnen** — zehn Drohnen kreisen über den schwebenden Plattformen; jede schießt einen Strahl zu
  einer anderen (ein Netz über den Köpfen, das Muster wechselt alle 7 s) und einen hinunter auf die Tanzfläche. Die
  Strahlen pulsen im Takt.
- [x] **13.9 Töne leiser** — alle Aufnahmen spielen im Partykeller auf 60 % der bisherigen Lautstärke, Raketen
  zusätzlich halbiert (Knall) bzw. auf weniger als die Hälfte (Zischen und Pfeifen).
- [x] **13.10 Radierer** — siebter „Stift“ an der Kritzelwand: wischt breit weg, was darunter steht; die Kacheln
  bleiben.

## Runde 14 — Tablet des DJs aufräumen (Nutzer, 24.11.2026)

- [x] **14.1 Reiter „Einstellungen“** — eigener Reiter für alles, was zum laufenden Lied gehört: Takt (TAP, Tempo,
  Schlag verschieben, „für alle Lieder“), Lautstärke für alle, Bass, Dropzeit. Unter „Licht“ stehen nur noch Nebel,
  Farbe, Blitzlicht und die Schalter; unter „Effekte“ die zwei großen Felder und die zehn Effekte. Der Übergang
  zwischen zwei Liedern bleibt bei den Abspielknöpfen unter „Musik“.
- [x] **14.2 Dropzeit in der Favoritenliste** — je Lied ein Feld „Drop“ neben dem Tempo: „1:23“, „1:23,5“ oder
  Sekunden eintippen, leer löscht. Läuft das Lied gerade, gilt die Änderung sofort.
- [x] **14.3 Dropzeit am Konto** — sie gehört jetzt zur Musiksammlung (`drops` in kontoStand.js, eigene Liste neben
  den Takten, Löschungen unter `weg.d`): angemeldet auf jedem Gerät, sonst im Browser. Zeiten aus der ersten Fassung
  (Runde 13, nur Browser) werden übernommen.
- [x] **14.4 Tablet breiter** — 1080 statt 900 Punkte, die Leiste links 168 statt 132 (die Symbole wurden bei
  längeren Namen weggequetscht — auch schon bei „Favoriten“ mit Zahl).

## Runde 15 — Liste vom 25.11.2026 (Nutzer): Himmel, Springen, Töne, Betreiber

- [x] **15.1 Mehr Action im Himmel, Laser geändert** — Die Laser-Drohnen schießen je drei Strahlen und wechseln alle
  16 Schläge die Figur (`Partykeller/himmel.js laserFigur`): Netz, Zelt (Spitze hoch über der Fläche, Wände bis zum
  Boden), Fächer (lange Strahlen hinaus in den Himmel, als Welle), Wirbel (Sanduhr aus Licht über der Tanzfläche).
  Dazu neu: acht Werfer am Rand der Luke mit Scheren aus Licht (schon beim Aufsteigen, auch von unten durch die Luke
  zu sehen), drei Lichtringe, die um die Fläche kreisen, Fontänen am Rand der Luke alle acht Schläge, Sternschnuppen,
  zwei neue Bilder der Drohnen-Schau (Blitz, Krone). Kein neuer Zeichenaufruf außer den Ringen (einer).
- [x] **15.2 Springen** — Leertaste (gehalten: gleich wieder), am Handy Knopf „Springen“. Im Saal gut 1 m hoch;
  schwebt die Fläche über dem Dach, mit wenig Schwerkraft: 6,6 m hoch, 4 s in der Luft, man kann dabei laufen. Die
  anderen sehen es (`pk:sprung`, die Bahn rechnet jeder Browser aus der Zeit seit dem Absprung).
- [x] **15.3 Töne bei Drop und Dach** — Tröte, Jubel, „Ohhh“ der Menge und der zusammengesetzte Knall sind weg. Beim
  Dach bleiben nur die echten Aufnahmen (Düsen, Dachmotor), der Drop hat keinen eigenen Ton mehr.
- [x] **15.4 Hohes Hicksen weg** — im Partykeller nur noch die tiefe Aufnahme (hicks-1), ohne Streuung nach oben.
  Der Spieleabend behält beide.
- [x] **15.5 Betreiber** — Wer als Betreiber der Seite angemeldet ist (Twitch-Sitzung, wie bei den Flick-Soccer-
  Turnieren), trägt das Schild „Betreiber“ und kann in jedem Saal: jeden hinauswerfen (ihn selbst niemand), den DJ vom
  Pult nehmen, die Kritzelwand leeren, auch in einen vollen Saal. Drei Outfits nur für ihn (Platz `chef`): Lichtanzug
  mit Helm (Lauflicht, Pegel im Visier), Discokugel-Kopf (funkelnde Kacheln), Goldkönig (Krone, Umhang, Kette).
- Meine Entscheidungen (Rückmeldung offen): Sprunghöhen und Leertaste; welche Rechte und welche drei Outfits; das
  Wort „Betreiber“ am Namensschild; beim Abheben auch das „Wusch“ entfernt; Figurwechsel alle 16 Schläge.
- Ideen, die ich dazu vorgeschlagen habe (nicht gewählt — nur auf Nachfrage): Betreiber löst Drop und Dach von
  überall aus (ohne „einmal je Lied“) · Durchsage an der LED-Wand · Saal schließen oder für Neue sperren · VIP-Bändchen
  vergeben (darf ans Pult, bekommt für den Abend ein Betreiber-Outfit) · Riesen-Modus · Salto und Doppelsprung in der
  Schwerelosigkeit · Stopptanz und Limbo als Spiele des DJs · Glücksrad an der Bar · Gruppenfoto über dem Dach ·
  DJ-Battle mit Abstimmung · Lichtshow je Lied speichern.

## Runde 16 — Video an der LED-Wand, Streamer-Modus (Nutzer, 25.11.2026)

- [x] **16.1 Musikvideo wieder im Saal — an der LED-Wand hinter dem DJ, unten links.** Ein Feld von 3,73 × 2,1 m
  (`technik.js VIDEO_WAND`); dort ist das Spielbild durchsichtig, der YouTube-Player liegt dahinter und wird jedes
  Bild auf das Feld verzerrt (`videoWand.js`, gerufen aus der Bildschleife der Szene). Was davor steht, verdeckt es;
  schaut man weg oder ist über dem Dach, parkt der Player außerhalb des Bilds. Beide Decks liegen am selben Fleck.
  Schalter „Musikvideo an der LED-Wand“ im Menü unter „Bild“ (`prefs.videoWand`); nicht am Handy, nicht im Sparmodus.
  Ersetzt 9.10 und die Aussage „kein Video-Fenster mehr“ aus Runde 13 — der Wunsch kam vom Nutzer selbst.
- [x] **16.2 Wertung des DJs rechts neben dem Video** — eigenes Feld an der Wand: „Am Pult“, Name, fünf Sterne,
  Schnitt und Zahl der Stimmen (stand vorher klein in der Titelzeile). Ohne Video rückt es an den linken Rand.
- [x] **16.3 Streamer-Modus** — Schalter im Menü unter „Bild“ (`prefs.streamer`, `saalSzene.js zahm`): Brüste, Pimmel
  zum Ankleben und das Pimmel-Kostüm werden im eigenen Bild bei niemandem gezeichnet, auch nicht an der Stange und
  an einem selbst. Die anderen sehen weiter alles. Riesen-Hintern, Wäsche, Flitzer-Balken und die Kritzelwand im Klo
  bleiben (nicht genannt — dem Nutzer gesagt).
- Ideen für „es geht komplett ab“ (vorgeschlagen 25.11.2026, nichts gewählt): **Abfahrt nach unten** (Tanzfläche und
  Bühne fahren durch den Boden in eine Halle unter dem Keller: Lavasee/Reaktor/Unterwasser-Tunnel, Lichtwände im
  Schacht) · **Überladung** (Strom fällt aus, 4 Schläge schwarz, dann alles auf einmal) · **Schwerkraft aus im Saal**
  · **Lichtgewitter** (Tesla-Blitze zwischen den Traversen) · **Laser-Käfig, der sich im Takt schließt** ·
  **Bass-Welle über den Boden**, die alle hochwirft · **Riesen-Discokugel fällt und zerspringt** · **Zeitlupe vor dem
  Drop** · **Konfetti-Sturm mit Windmaschine** · **Boden als Lichtteppich, der auf Schritte reagiert** ·
  **Finale-Knopf** (alles 30 s lang zugleich). Auslöser: Betreiber immer; Gäste mit „Pass“ (vom Betreiber vergeben).

## Runde 17 — Abfahrt, Events, einzelne Töne (Nutzer, 25.11.2026)

- [x] **17.1 Einzelne Töne einstellen** — Menü → Ton → Knopf „Einzelne Töne“: neun Regler (Feuerwerk, Dachmotor,
  Düsen, Trinken, Kotzen und Klo, Schluckauf, Tröte und Kanone, Spiele, Sofa/Chips/Stange/Fotobox), gemerkt im
  Browser (`Partykeller/toene.js`, `sound.setzeEinzelLaut`). Feuerwerk steht von Haus aus auf 40 %, Dachmotor auf
  35 %, Düsen auf 70 % („Feuerwerk ist zu laut und der Dachmotor auch“).
- [x] **17.2 Abfahrt nach unten** — beide Ideen des Nutzers in einer Halle (`scene/unterwelt.js`): Tanzfläche und
  DJ-Bühne fahren durch zwei Schächte im Boden 90 m tief in eine runde Halle (370 m Durchmesser). Hinter dem DJ
  hängt der Reaktor-Kern (Kugel 40 m) mit drei Ringen (bis 124 m), die mit dem Bass schneller kreisen; Blitze zucken
  zwischen Ringen, Kern und Tanzfläche (`scene/blitze.js`). Der Boden ist schwarzes Spiegelwasser (Reflector; im
  Sparmodus dunkle Fläche). Dieselbe Zeitleiste wie „Dach auf“ (`party.flug.unten`, `flug.js UNTEN.tief`), unten
  springt man schwerelos. Zurück: „Wieder hinauf“ oder der Dach-Knopf des DJs.
- [x] **17.3 Lichtgewitter** — sieben Sekunden schlagen Blitze von oben in die Tanzfläche (im Saal, über dem Dach
  und in der Halle); kurzer kalter Lichtschein, schwächer bei „Blitzlicht dämpfen“.
- [x] **17.4 Überladung** — vier Schläge fast schwarz, dann zünden Flammen, CO₂, Funken, Blender, Konfetti und ein
  Lichtgewitter zugleich; unten drehen Ringe und Blitze durch.
- [x] **17.5 Zeitlupe vor dem Drop** — die letzte Sekunde des Countdowns läuft alles im Bild mit einem Drittel des
  Tempos (Figuren, Tänze, Teilchen, eigene Schritte), der Blick wird enger; auf den Drop schnappt es zurück. Die
  Musik läuft normal weiter (YouTube lässt sich nicht bremsen, ohne aus dem Gleichlauf zu fallen).
- [x] **17.6 Pass** — Abfahrt, Lichtgewitter und Überladung löst nur der Betreiber aus oder wer von ihm einen Pass
  bekommt (Menü → Leute → „Pass“; `pk:admin { art: "pass" }`, `pk:event`). Neuer Reiter „Events“ im Menü.
- Meine Entscheidungen (Rückmeldung offen): beide Ideen zusammen statt eine; Lage und Größe von Kern und Halle;
  Vorgaben der Regler; Zeitlupe 0,32-fach und immer an (kein Schalter); Pausen (Gewitter 12 s, Überladung 30 s);
  die Abfahrt braucht keine Musik und zählt nicht als „einmal je Lied“; keine Töne für Blitze und Abfahrt.
- Offen: echte Aufnahmen für Abfahrt und Blitze; wer oben im Saal bleibt, sieht nur in den Schacht (kein eigenes
  Bild davon geprüft); Handy und Sparmodus ungeprüft.

## Runde 18 — Rückmeldung zu Runde 17 (Nutzer, 25.11.2026)

- [x] **18.1 Zeitlupe ab Beginn des Countdowns** — über die ganzen vier Sekunden, erst leicht (0,6-fach), zum Drop
  hin immer langsamer (0,22-fach); der Blick wird dabei stetig enger (`ZEITLUPE` in saalSzene.js).
- [x] **18.2 Streamer-Modus unten links im Menü** — Schalter am Fuß der Leiste, in jedem Reiter erreichbar; unter
  „Bild“ steht er nicht mehr.
- [x] **18.3 Umlauf um die Kugel** — sobald die Plattformen unten sind, kreisen sie um den Kern (eine Runde in 48 s).
  Gezeichnet umgekehrt: Wand, Pfeiler, Wasser und Funken drehen sich um die Achse des Kerns (`flug.js umlaufWinkel`,
  Gruppe `welt` in unterwelt.js); Decke und Schächte stehen still, deshalb braucht die Rückfahrt kein Ausrichten.
- [x] **18.4 Mehr los in der Halle** — Trümmer-Gürtel (150 Kristalle um den Kern, innen schnell, außen langsam um die
  Tanzfläche herum), Schockwellen aus dem Kern (alle acht Schläge; eine große beim Drop und bei der Überladung, die
  unter der Tanzfläche durchläuft und alles aufleuchten lässt), zwei Rochen mit 26 m Spannweite, die um die
  Tanzfläche kreisen. Der Drop lässt unten Ringe und Blitze durchdrehen.
- Meine Entscheidungen (Rückmeldung offen): Tempo des Umlaufs, die Auswahl Trümmer/Wellen/Rochen, Rochen als Motiv.
- Dazu vorgeschlagen, nicht gewählt (nur auf Nachfrage): Kern zieht sich im Countdown zusammen und explodiert beim
  Drop (alles weiß, dann neue Farbe) · Ringe fahren beim Drop waagerecht zusammen und schießen einen Strahl durch die
  Halle · Wasser bäumt sich im Takt zu Fontänen auf · ein Wal aus Licht taucht aus dem Wasser und springt über die
  Tanzfläche · Laser-Drohnen kommen mit hinunter · zweite, fremde Tanzfläche mit Schatten-Figuren auf der Gegenseite
  des Umlaufs · Schwerkraft kippt: die Halle dreht sich einmal über Kopf · Kometen, die knapp an der Tanzfläche
  vorbeiziehen · der Kern wechselt je Lied sein Wesen (Sonne, Schwarzes Loch mit Lichtkranz, Kristall).

## Runde 19 — Kern-Kollaps, Wal, Nebel, Rochen-Schwanz (Nutzer, 25.11.2026)

- [x] **19.1 Kern-Kollaps beim Drop** — im Countdown zieht sich der Kern zusammen und wird dunkel, die Ringe rasen,
  die Kristalle stürzen nach innen; auf den Drop bricht er aus (größer, Schockwellen, Kristalle fliegen nach außen)
  und die Halle trägt danach einen anderen Farbton. **Ohne weißes Bild** („nicht zu hell, wir wollen niemanden
  flashbangen“): hell wird nur der Kern selbst, sein Schein ist gedeckelt.
- [x] **19.2 Wal aus Licht** — 44 m lang, taucht alle 50 s aus dem Wasser, springt in einem Bogen dicht über die
  Tanzfläche und taucht wieder ein (`flug.js walStand`, für alle zur selben Zeit); Lichtringe auf dem Wasser.
- [x] **19.3 Nebel** — neu: Bodennebel in drei ziehenden Lagen unter Kniehöhe (nimmt nie die Sicht); Lichtkegel und
  Laser stehen umso kräftiger im Raum, je mehr Nebel (ohne Nebel nur zu ahnen); der Nebelstoß hebt Bodennebel und
  Kegel 20 s lang. Die Schwaden im Raum sind etwas kräftiger.
- [x] **19.4 Rochen-Schwanz** — setzt jetzt an der Hinterkante des Leibs an (hing vorher 0,9 m darunter frei) und
  läuft spitz aus.
- Meine Entscheidungen (Rückmeldung offen): Stärke des Bodennebels; Wal alle 50 s und so dicht über den Köpfen;
  Farbwechsel der Halle nach jedem Drop.

- [x] **19.5 Adresse auf dem Fotobox-Streifen** — unter „PARTYKELLER“ steht `vnmvalentin.de/partykeller`
  (`fotobox.js FOTO_ADRESSE`), darunter klein das Datum. Der Streifen ist das einzige Bild, das der Partykeller zum
  Herunterladen erzeugt.

## Runde 20 — nach dem Deploy gemeldet (Nutzer, 25.11.2026)

- [x] **20.1 Musikvideo lag vor allem** — Ursache: Die Player tragen `z-index` (welches Deck vorn liegt), ihre Ebene
  `.pk-videowand` bildete aber keine eigene Stapelebene; die Werte galten für die ganze Bühne und hoben das Video über
  das Spielbild. Behoben mit `isolation: isolate`. Im Prüfstand war es nicht aufgefallen, weil dort nie eine Figur
  wirklich zwischen Kamera und Video stand — jetzt mit einem Bot direkt davor geprüft.
- [x] **20.2 Zweite Stange** — gespiegelt links der Tanzfläche (x −9,9). `person.stange` ist jetzt false | 1 | 2,
  `pk:stange { an, nr? }` (ohne nr: die Stange auf der eigenen Saalseite); links läuft die Drehung gespiegelt.

- [x] **20.3 Musikwünsche sperren oder begrenzen** — Reiter „Wünsche“ im Tablet des DJs: Schalter „Wünsche annehmen“
  (`party.wunschAn`) und „Höchstens je Gast“ Unbegrenzt/1/2/3/5 (`party.wunschJe`, gezählt wird, was von einem Gast
  noch in der Liste steht — `vonId` am Wunsch); darunter die offenen Wünsche zum Spielen, Vorziehen, Ablehnen. Die
  Einstellung bleibt beim Wechsel des DJs stehen. Meine Entscheidungen (Rückmeldung offen): der Reiter heißt
  „Wünsche“ statt „Requests“ (die Seite ist deutsch, überall sonst steht „Musikwünsche“); Stufen 1/2/3/5.

## Runde 21 — Liste, Stange, Tische (Nutzer, 25.11.2026)

- [x] **21.1 Lieder in der Playlist überall hin schieben** — Griff links neben jedem Lied (ziehen mit Maus oder
  Finger, Pfeiltasten auf dem Griff), `pk:party { art: "wunschNach", id, nach }` (nach Kennung, nicht nach Platz).
  „Als Nächstes“ bleibt. **Offen:** das Ziehen selbst ist nur am Server getestet, nicht im Browser angesehen.
- [x] **21.2 Dauerdrehen nach der Stange** — war ein Fehler, kein Wunsch: `winkelLerp` fand bei sehr großen Winkeln
  (rechte Stange) nicht den kürzesten Weg. Ein dazu gebauter „Kreisel nach 45 s“ war ein Missverständnis und ist
  wieder entfernt — **an der Stange tanzt man unbegrenzt, nichts einbauen, das einen herunterholt.**
- [x] **21.3 Airhockey: Puck ging durch die Schläger** — Schläger laufen jetzt wie der Puck in acht Teilschritten;
  die letzte Mausstelle wird nachgereicht; der eigene Schläger fährt im Bild so schnell wie am Server.
- [x] **21.4 Tische größer** — Airhockey 3,3 × 1,8 m (vorher 2,4 × 1,3), 80 cm nach links gerückt (sonst stand die
  Kamera in der Klo-Wand); Bierpong 3,2 × 1,1 m (vorher 2,4 × 0,76), Becher, Ball und Streuung im selben Verhältnis.
  Größen und Tempo von mir, Rückmeldung zum Spielgefühl offen.

## Vom Nutzer am 25.11.2026 gewählt — Runden 22 bis 26

Aus einer Liste von 46 Ideen hat der Nutzer 13 genommen. Reihenfolge von mir (Kleines zuerst, dann das Fundament
„draußen“, darauf alles, was draußen steht); der Nutzer kann sie umstellen. Nicht Gewähltes aus der Liste nicht von
selbst bauen.

### Runde 22 — Zu zweit und am Bestehenden (K–M, eine Sitzung)

- [x] **22.1 Geld zuwerfen (K)** — wer vor einem Stangen-Podest steht und jemand tanzt daran: E wirft Scheine, sie
  flattern hin und bleiben auf dem Podest liegen (bis die Person herunterkommt oder eine Höchstzahl erreicht ist).
  Reine Optik: kein Konto, kein Zähler, keine Währung (siehe „Nicht vorschlagen“).
- [x] **22.2 Kater-Brille (K–M)** — ab Stufe 5 sieht man doppelt (zweites, versetztes Bild, das langsam wandert),
  Namen über den Köpfen verschwimmen oder sind vertauscht. Nur am eigenen Bildschirm. Verträgt sich mit der
  Unschärfe ab Stufe 3; im Sparmodus nur die Namen.
- [x] **22.3 Sprechblasen (K–M)** — kurzer Text über dem Kopf (Taste Enter, begrenzte Länge, ein paar Sekunden
  sichtbar, Abklingzeit). Betrunken verwäscht der Server den Text je Stufe (gedehnte Vokale, vertauschte Buchstaben,
  „hicks“). **Zu klären beim Bau:** Im Streamer-Modus ausblendbar; Wortfilter und Melden wie an der Kritzelwand?
- [x] **22.4 Umarmen, High five, Küsschen (K–M)** — drei Gesten zu zweit: den anderen ansehen, Geste wählen, der
  andere sieht eine Aufforderung und macht mit einem Tastendruck mit (niemand wird ungefragt geküsst). Vom Küsschen
  bleibt ein Knutschfleck am Blob, solange man im Saal ist (abwaschbar am Waschbecken wie die Bemalung).
- [x] **22.5 Armdrücken an der Bar (K–M)** — zwei stellen sich am Tresen gegenüber, Start auf drei, abwechselnd
  zwei Tasten schnell drücken; der Arm kippt sichtbar, der Verlierer trinkt einen Kurzen. Regeln als reine Datei
  wie `bierpong.js`.

**Gebaut am 25.11.2026 (wartet auf Deploy, Backend muss mit).** Wie es jetzt ist — und was davon meine Entscheidung
war (Rückmeldung offen):
- **Geld:** besetzte Stange ansehen, E (`pk:geld { nr }`, höchstens 40 Scheine je Stange, alle 0,45 s einer). Kein Ton.
- **Kater-Brille:** zweite Leinwand über dem Spielbild (`saalSzene.js doppelt`, halbe Auflösung, kostet im Prüfstand
  keine Bildzeit); Namen unscharf und um einen Platz weitergerückt (`zuzweit.js vertauscht`). Im Sparmodus nur Namen.
- **Sprechblasen:** Enter öffnet das Feld (80 Zeichen), `pk:sagen`; die Blase hängt am Namensschild. Verwaschen ab
  Stufe 1,5 (`lallen.js`). Im Streamer-Modus sieht man keine Blasen. **Kein Wortfilter und kein Melden** — nicht
  gebaut, weil es an der Kritzelwand auch keins gibt; wenn gewünscht, eigener Punkt.
- **Gesten:** Tasten 1/2/3 bei jemandem im Fadenkreuz (bis 3,2 m), der andere hat 8 s für E; am Handy antippen,
  dann drei Knöpfe. Der Fleck sitzt beim Gefragten (höchstens 5), das Waschbecken nimmt ihn mit ab.
- **Armdrücken:** nicht am Tresen (dort stehen die Hocker), sondern an einem **Stehtisch am Ende der Bar**
  (`zuzweit.js ARM`). Linke und rechte Maustaste im Wechsel (am Handy zwei Knöpfe), 14 Drücke Vorsprung gewinnen,
  nach 5 s Revanche (`armdruecken.js`). Gedrückt wird um die Wette, nicht gegen einen Balken.
- **Nicht geprüft:** alles am Handy (Knöpfe für Gesten, Armdrücken, „Sagen“), die drei Töne (Klatschen, Plopp,
  Kissen), das Armdrücken aus der eigenen Sicht mit echter Maus, der neue Abstand der beiden am Tisch (0,9 statt 0,75).

### Runde 23 — Draußen: das Fundament und die Straße (G, eigene Sitzung, erst Probe)

Der Saal bekommt zum ersten Mal ein Außen. Das ist der große Umbau, auf dem 23.2–24.1 stehen: eine eigene kleine
Welt neben dem Saal (wie die Halle der Abfahrt eine ist), echte Türöffnungen, Lichter in gleicher Zahl wie im Saal,
drinnen wird nur gezeichnet, was man durch die Tür sieht.

- [x] **23.1 Raucherhof (M)** — Tür in der Seitenwand in einen Hinterhof: Mauern, Mülltonnen, Lichterkette,
  Aschenbecher, Kippe als Sache für die Hand. Die Musik ist draußen leise, bei offener Tür kurz lauter.
  **Grenze (wie E3): YouTube-Ton lässt sich nicht dumpf filtern, nur leiser stellen.** „Dumpf“ ginge nur mit einem
  eigenen, leise untergemischten Bass-Schlag im Takt — beim Bau fragen, ob gewünscht (bei E3 hieß es „nur das
  Sichtbare“).
- [x] **23.2 Schlange vor dem Club (M–G)** — man kommt draußen auf der Straße an (statt im Saal), hört den Bass durch
  die Tür, geht an Absperrband und Türsteher vorbei hinein. Der Türsteher mustert jeden und lässt mit einem Spruch
  durch (er weist niemanden ab). Wer per Link direkt zu Freunden will, soll nicht aufgehalten werden: der Weg ist
  kurz, kein Warten.
- [x] **23.3 Dönerbude vor der Tür (M)** — Imbiss mit Theke und Stehtisch an der Straße. Döner oder Pommes hält man
  in der Hand und beißt ab (wie die Chips), jeder Bissen senkt den Rausch schneller als Warten.

**Gebaut am 25.11.2026 (wartet auf Deploy, Backend muss mit).** Wie es jetzt ist:
- **Fundament:** begehbar ist die Vereinigung aus Saal, Gehweg (z 14–18,6, x ±13), Hof (x −24,8…−20, z 4,4–12,4) und
  zwei Türdurchgängen (`aussen.js` auf beiden Seiten, `begehbar`, `zoneBei`). Vorderwand und linke Wand haben echte
  Öffnungen; die Türen fahren auf, solange jemand davorsteht. Draußen stehen Fassade, Gehweg, Hof (`scene/aussen3d.js`);
  Himmel und Stadt sind die von „Dach auf“ (`dach.js update(…, aussen)`). Keine neuen Lichter.
- **Musik draußen:** nur leiser (Entscheidung des Nutzers 25.11.: „nur leiser reicht“). Grundpegel 20 %, an einer
  offenen Tür bis 75 %, mit dem Abstand abfallend (`musikFaktor`). Den Klang kann die Seite nicht verändern.
- **Ankunft:** alle kommen am linken Ende des Gehwegs beim Gitterzaun an (`aussen.ankunft`; Nutzer 25.11.: „am Ende
  spawnen lassen, da wo der Gitterzaun ist“ — nicht wieder vor die Tür legen), der Türsteher (Figur 9002, etwas größer)
  dreht sich zu einem und sagt einen von sechs Sprüchen; er lässt jeden durch.
- **Dönerbude:** rechts auf dem Gehweg; Theke ansehen und E → Döner in der rechten Hand (4 Bisse), Taste B beißt ab
  (je Biss 0,5 Stufen nüchterner), man kann ihn mit hineinnehmen. **Pommes gibt es nicht** (nur Döner gebaut).
- **Hof:** Tür links zwischen der dritten Sitzecke und der Umkleide (die Pflanze dort steht jetzt 95 cm weiter vorn),
  drei Ziegelmauern, zwei Mülltonnen, Standaschenbecher, zwei Getränkekisten, Lichterkette.
  **Kippe (nachgereicht 25.11.):** achte Sache für die Hand (`teile.js DING.kippe`); am Aschenbecher im Hof nimmt
  man sie mit E, F zieht daran (Hand zum Mund, Glut hell, drei Rauchwolken aus dem Mund), von der Spitze steigt ein Faden.
- **Nachbesserungen des Nutzers am 25.11.:** Dönermann in der Bude (gebräunt, Schnurrbart und Vollbart, Kochmütze,
  hält einen Döner und reicht ihn heraus; Figur 9003, leuchtet leicht selbst — in der Bude kommt kein Saallicht an).
  Die Bude ist neu gebaut, weil rote Flächen an den Seiten aufeinanderlagen und flimmerten: Theke und Rückwand sitzen
  zwischen den Seitenwänden und zurück, das rote Band ist eine Platte davor, das Dach hat Luft zu den Wänden, die
  Markise ist eine einzige Fläche mit gemalten Streifen. **Das hatten wir laut Nutzer schon oft — bei jedem neuen
  Bauteil vorher prüfen, dass keine zwei Flächen in derselben Ebene liegen.**
- **Von mir entschieden (Rückmeldung offen):** Hof links statt hinten; Gehweg nur 4,6 m tief, weil dahinter gleich
  die Häuser der Stadt stehen (eine Gasse, keine breite Straße); der Türsteher weist niemanden ab.
- **Aufgefallen, nicht behoben:** Die Laternen der Stadt sind für den Blick von oben gebaut — von der Straße aus
  hängen die nahen als große, weiche Lichtkugeln in der Luft.
- **Nicht geprüft:** Handy (Tippen zum Laufen draußen, Knopf „Abbeißen“), die Lautstärke mit echter Musik (im
  Prüfstand nur die Zahl), Dach auf und Abfahrt von draußen gesehen, der Sparmodus.

### Runde 24 — Pool im Hof (G, eigene Sitzung)

- [x] **24.1 Pool** — Becken im Hof zum Reinspringen (der Sprung aus Runde 15), man
  danach ist die Figur nass und tropft eine Weile im Saal (Tropfen und kleine Pfützen). Aufblasbare Tiere zum
  Draufsetzen (ein Stück je Tier, keine Kugelketten).

**Gebaut am 25.11.2026 (wartet auf Deploy, Backend muss mit).** Wie es jetzt ist:
- **Hof größer:** 13 × 10 m (`aussen.js HOF`), vorn an der Tür die Raucherecke, dahinter das Becken (5,6 × 6 m,
  `POOL`), zwei Liegen, Leiter. Die Häuser der Stadt hinter dem Hof sind weg (`dach.js`).
- **Im Wasser:** wer im Becken steht, sinkt bis zur Brust ein, treibt leicht auf und ab, ist gut halb so schnell und
  paddelt beim Schwimmen; beim Hineinkommen ein Ring auf dem Wasser und ein Platsch. Rechnet jeder Browser aus der
  Stelle der Figur — der Server kennt nur die größere begehbare Fläche.
- **Das Becken ist nicht wirklich tief:** Wasserfläche knapp über einem gekachelten Boden; der eingesunkene Teil der
  Figur ist verdeckt. Ein echtes Loch ginge nicht, weil der Stadtboden als eine Fläche 12 cm unter dem Saal liegt.
- **Nass:** 40 s nach dem Becken tropft die Figur und hinterlässt nasse Tritte, auch im Saal (`aussen3d.js
  baueNass`, zwei Zeichenaufrufe für alle). Wer später dazukommt, sieht nicht, dass jemand vorher nass wurde.
- **Schwimmtiere:** Flamingo und Ente sind Sitzplätze 15 und 16 (hinten an `SITZE`, auf beiden Seiten); ansehen und E.
  Chips und Flaschendrehen gibt es dort nicht (`SOFA_SITZE`). Sie liegen an festen Stellen und schaukeln nur.
- **Von mir entschieden (Rückmeldung offen):** zwei Tiere, feste Plätze; kein eigener Sprung vom Rand (der normale
  Sprung mit der Leertaste landet im Wasser); die Kleidung sieht nass nicht anders aus — nass sieht man an Tropfen
  und Tritten.
- **Nicht geprüft:** Handy, der Platsch-Ton, der Sprung ins Becken mit der Leertaste, Sparmodus, „Dach auf“ vom Hof
  aus. Im Hof sind es rund 1270 Zeichenaufrufe (vorher im kleinen Hof 1120), längste Bildlücke im Prüfstand 12 ms.

### Runde 25 — Oben: Käfige, Empore, Dachterrasse (M + M + G)

- [x] **25.1 Gogo-Käfige (M)** — links und rechts der Bühne, angestrahlt, mit Gitter zum Festhalten; E geht hinein,
  eine Lauftaste heraus (wie die Stange, immer nur eine Person je Käfig).
- [x] **25.2 VIP-Empore (M)** — Balkon über der Tanzfläche mit Geländer und Sofas. Hinauf kommt, wer den Pass hat
  (den gibt der Betreiber, Runde 17) oder der Betreiber selbst; von oben kann man Konfetti auf die Fläche werfen.
- [x] **25.3 Dachterrasse (G)** — Treppe oder Aufzug nach oben: ruhiger, Blick auf die Stadt aus „Dach auf“,
  Liegestühle, Feuertonne, kleine zweite Bar. **Zu klären beim Bau:** Sie muss auf dem Teil des Dachs liegen, der
  nicht auffährt (über Eingang oder Bar), und zu Abheben und Abfahrt passen — wer oben steht, sieht die Fläche
  an sich vorbeisteigen.

**Gebaut am 25.11.2026 (wartet auf Deploy, Backend muss mit).** Wie es jetzt ist:
- **Fundament „Ebenen“** (`ebenen.js`, Server `aussen.js OBEN`): 0 Saal, 1 Treppe, 2 Empore, 3 Dach. Jede Figur trägt
  ihre Ebene mit der gemeldeten Stelle (`ort.e`); gewechselt wird nur an den Enden der Treppe und im Aufzug. Erst
  damit kann die Empore ÜBER begehbarem Boden liegen. Der Server prüft: Treppe und Empore nur mit Pass oder als
  Betreiber, das Dach für alle; die Stelle bleibt in der Fläche der Ebene.
- **Gogo-Käfige:** zwei neben der Bühne (x ±11,6, z −10,6), am Server Stange Nr. 3 und 4 (gleiche Regeln); im Käfig
  bleibt das eigene Outfit, getanzt wird der gewählte Tanz (ohne Wahl: Shuffle), der Lichtkegel wird heller, wenn
  jemand drin ist. Scheine zuwerfen gibt es dort nicht.
- **Empore:** nicht über der Tanzfläche, sondern **über der Bar** an der rechten Wand (x 13,4…19,75) mit Blick auf
  die Tanzfläche — direkt über der Tanzfläche ginge nicht, dort fährt bei „Dach auf“ die Fläche durch die Luke.
  Treppe an der rechten Wand, wo die Getränkekisten standen. Ohne Pass kommt ein Hinweis. E am Geländer wirft
  Konfetti hinunter (`pk:konfetti`). **Die Sofas oben sind nur Kulisse** (man kann sich nicht setzen).
- **Dachterrasse:** Aufzug rechts neben dem Eingang (Tür in der Vorderwand, oben eine Kabine); die Fahrt ist ein
  Wechsel der Ebene ohne Fahrbild. Deck vor der Luke (x −9,2…14,4, z 5,2…13,2), Geländer, drei Liegen, Feuertonne,
  kleine Bar mit Selbstbedienung (Getränkekarte wie unten). Musik oben auf 45 %. **Die Liegen sind Kulisse.**
- **Aufgefallen, nicht behoben:** Auf der Empore steht die Kamera von hinten knapp unter der Decke und zeigt viel
  Dunkel — in der Ich-Sicht ist der Blick gut.
- **Nicht geprüft:** der Weg ohne Pass im Browser (nur am Server getestet), Handy, „Dach auf“ vom Dach aus gesehen
  (die Klappe fährt unter dem Deck nach vorn), Sparmodus, andere Leute auf der Treppe von unten gesehen.

**Umbau nach der Rückmeldung des Nutzers (25.11.2026, wartet auf Deploy, Backend muss mit):**
- **Die Treppe war nicht zu erreichen** — ihr Fuß lag an der Klo-Wand, es blieb ein Spalt von 45 cm. Im Prüfstand war
  ich dorthin gesprungen statt gelaufen. Seitdem gilt: jeden neuen Weg einmal ZU FUSS aus der Saalmitte gehen.
- **WC außen:** hinter der rechten Wand angebaut (`klo.js KLO` um 3,73 m nach rechts; eigene Außenwände, Tür in der
  Saalwand bei z 7,75–9,4; Flächen `klo` und `tuerKlo` in `aussen.js`). Die Ecke vorn rechts ist frei.
- **Aufzug** steht jetzt in dieser Ecke (x 17,4 statt 12,9 neben dem Hockeytisch); das Deck auf dem Dach reicht bis dorthin.
- **Käfig:** vorn fällt eine Tür aus drei Stäben und einem Riegel zu, solange jemand drin tanzt.
- **Dach-Bar:** Rückwand hinter dem Tresen — Brett und Flaschen schwebten vorher frei.
- **Decke 9,5 m statt 7,5 m** (`saal.js SAAL.hoehe`; Dach, Rig, Fassade, Tafel am Hockeytisch und Dachterrasse gehen mit).
- **Steg, Brücke, zweite VIP-Fläche:** von der Empore über der Bar ein Steg an der rechten Seite nach vorn, eine
  Brücke an der Vorderwand über den Eingang, drüben die zweite VIP-Fläche über den Sofas (`ebenen.js STEG, BRUECKE,
  EMPORE2`; Ebene 2 ist jetzt eine Liste von Flächen). Konfetti auch von dort. Sofas oben weiter Kulisse.
- **Von mir entschieden:** Die Brücke läuft an der Vorderwand über den Eingang; „über dem WC“ gibt es nicht mehr,
  weil das WC nach draußen gezogen ist. Der einzige Aufgang bleibt die Treppe vorn rechts.
- **Nicht geprüft:** das Leuchtschild „PARTYKELLER“ an der linken Wand nach dem Hochsetzen (stand hinter der neuen
  Fläche), „Dach auf“ und Abfahrt mit der höheren Decke, Handy, Sparmodus.
- **Offen aus der Liste des Nutzers („Türen besser verteilen“):** weitere Stellen hat er nicht genannt — fragen,
  wenn er welche meint (Hoftür, Fotobox, Umkleide stehen, wo sie waren).

### Sprachchat im ganzen Keller (25.11.2026, gebaut; wartet auf Deploy UND auf den Vermittler)

Wunsch des Nutzers: Sprachchat nicht nur in den Karaoke-Kabinen, sondern „gerne im ganzen Keller“, mit Nähe,
Lautstärke je Person und Stimmfiltern; die IP der Leute soll verborgen bleiben → „eigener Vermittler“.

- **Aufbau:** WebRTC des Browsers, kein neues npm-Paket, kein fremder Dienst (VDO.Ninja, Element Call und
  meet.ffmuc.net sind damit vom Tisch). Verabredet wird über den Partykeller-Socket (`pk:sprach`, `pk:signal`,
  `pk:sprachAn`), der Ton läuft NUR über den eigenen Vermittler (coturn; `iceTransportPolicy: relay`).
  Server: `partykeller/sprachZugang.js` (Zugangsdaten für sechs Stunden, HMAC mit `PK_TURN_SECRET`), Aktionen
  `sprach` und `signal` in `keller.js`. Browser: `sprach.js` (Regeln), `sprachchat.js` (Mikrofon, Verbindungen,
  Filter), Szene `stimmeVon`, Menü Reiter „Ton“ und „Leute“.
- **Ohne `PK_TURN_HOST` + `PK_TURN_SECRET` gibt es keinen Sprachchat** (Meldung im Menü). Einrichtung:
  `Backend/deploy/sprachchat-turn.md` — die Anleitung ist noch NICHT auf dem Server ausprobiert.
- **Zahlen von mir** (`sprach.js SPRACH`): voll bis 2,5 m, still ab 14 m, verbinden unter 17 m, trennen ab 21 m,
  höchstens 10 Verbindungen. Dach ↔ Saal: nichts. Saal ↔ Straße/Hof: halb so laut und nur bis 6 m (an der Tür).
  Saal, Treppe und Empore sind ein Raum.
- **Filter** sitzen am eigenen Mikrofon (die anderen hören einen gefiltert): Normal, Telefon, Megafon, Roboter,
  Hall, Unter Wasser. Höher/tiefer (Helium, Monster) fehlt — dafür bräuchte es einen eigenen Tonbaustein.
- **Nie gemerkt:** ob der Sprachchat an ist. Jeder Besuch beginnt ohne Mikrofon. Gemerkt werden Filter und
  Gesamtlautstärke; die Lautstärke je Person gilt bis zum Neuladen.
- **Geprüft** (zwei unsichtbare Browser mit künstlichem Mikrofon, `k35.cjs`, ohne Vermittler): verbinden, Abstand,
  Seite, Wand zur Straße, trennen bei Entfernung und neu verbinden, Regler je Person, stumm, aus, Menü.
- **Nicht geprüft:** mit echtem Vermittler, mit echten Stimmen (wie die Filter klingen, Echo ohne Kopfhörer),
  Handy, Safari/Firefox, mehr als zwei Leute, Zusammenspiel mit der Musik-Lautstärke.
- **Fehlt bewusst:** Taste zum Stummschalten, Sprechen per Tastendruck, Melden/Sperren einzelner Leute über das
  Hinauswerfen hinaus — fragen, wenn der Nutzer den Sprachchat ausprobiert hat.
- **Nebenbei behoben:** Die Standort-Meldung darf verloren gehen; ging die letzte verloren, stand man bei den
  anderen dauerhaft falsch. Jetzt wird der Standort auch im Stehen alle zwei Sekunden gemeldet.

### Runde 26 — Karaoke-Kabinen (M–G, eigene Sitzung)

- [x] **26.1 Karaoke** (gebaut 25.11.2026, Notizen unter diesem Punkt) — (Nutzer 25.11.2026: MIT Sprachchat; genannt hat er VDO.Ninja, Element Call und meet.ffmuc.net) — kleine Räume mit Mikro und Bildschirm, **mehrere** (Wunsch des Nutzers: „können auch mehrere
  sein“). Wer drin ist, hört das Lied der Kabine statt der Saalmusik; ein Link wie am Pult, je Kabine ein eigener
  Player. **Seit 25.11.2026 gibt es den Sprachchat (Abschnitt darüber): In der Kabine hört man nur die Leute der Kabine — dafür in `sprach.js raumFaktor` eine Zone je Kabine ergänzen.** Der alte Stand war: Die Seite hat keinen Sprachchat. Ohne ihn heißt Karaoke: Karaoke-Video von YouTube
  am Bildschirm, die Figur singt mit Mikro in der Hand, gesungen wird über Discord oder am eigenen Rechner. Echtes
  Mithören der Stimme wäre ein eigenes großes Thema (Sprachübertragung, Mikrofon-Erlaubnis).

**Runde 26 gebaut (25.11.2026, wartet auf Deploy, Backend muss mit):**
- **Ort (von mir gewählt):** zwei Kabinen hinter der vorderen Hofmauer (z < 3,4), Türen bei x −25,8 und −30,6;
  an den Saalwänden war kein Platz mehr frei. Maße `aussen.js KABINEN` / `KABINE` (Backend gleich), begehbar als
  Flächen `kabine0/1` + `tuerKab0/1`, `kabineBei(x, z)`. Für Himmel, Stadt und Kamera zählen sie zur Zone „hof“.
- **Lied:** `pk:kabine` (`lied` mit Link, `stopp`, `titel`, `ende`) — nur wer in der Kabine steht. Der Server merkt
  sich je Kabine `{ id, nr, titel, von, startAt }`; `room.kabinen` steht im Saalstand.
- **Video auf dem Bildschirm:** dieselbe Technik wie an der LED-Wand — Loch im Spielbild, Player dahinter
  (`ui/KaraokeBild.jsx`, Szene `karaokeEcken(k)` / `karaokeLoch(k)`, `videoEcken` nimmt jetzt ein beliebiges Loch).
  Am Handy und im Sparmodus: kleines Fenster oben. Die Saalmusik ist in der Kabine still (`musikFaktor` → 0).
- **Stimmen:** Kabinen sind schalldicht (`sprach.js raumFaktor`, Zonen `kabine0/1`).
- **Zahlen von mir:** 1,5 s Vorlauf, höchstens ein Lied alle 2 s je Person, „zu Ende“ erst nach 20 s geglaubt.
- **Geprüft im Prüfstand (`k37.cjs`, `k38.cjs`):** zu Fuß vom Hof in beide Kabinen und wieder hinaus, Wände,
  Fadenkreuz, Lied einlegen (Titel kommt an, Video sitzt auf dem Bildschirm), falscher Link, beenden.
- **Nicht geprüft:** zwei Leute in einer Kabine (Gleichlauf), Handy/Sparmodus (das kleine Fenster), ein echtes
  Karaoke-Video mit Gesang über den Sprachchat, Ende eines Lieds von selbst.
- **Fehlt:** Mikrofon in der Hand der Figur, Warteliste für Lieder, Suche nach Liedern (nur Link), Sitzen auf dem
  Sofa. Lässt ein Video das Einbetten nicht zu, steht die Meldung im Bild und das Lied bleibt eingelegt, bis
  jemand ein anderes wählt.

**Umbau nach der Rückmeldung des Nutzers (25.11.2026, noch am selben Tag): Kabinen ins Untergeschoss.**
- Wunsch: „karaoke kabinen in ein untergeschoss … über den fahrstuhl erreichbar mit auswahlmenü wie bei der bar“.
- **Untergeschoss = Ebene 4** (`ebenen.js EBENE.keller`, `UG`): unter der Ecke vorn rechts, Boden bei −4,2 m (zwischen
  Saalboden und der Decke der Halle bei −14 m). Vorn ein Flur mit der Aufzugtür, dahinter die zwei Kabinen.
  Bau: `scene/keller3d.js`. Begehbar über `OBEN[4]` (Liste, Server gleich), für alle erlaubt.
  `KABINEN`, `KABINE`, `kabineBei(x, z, ebene)` stehen jetzt in `ebenen.js` — dieselbe Stelle im Saal darüber ist
  keine Kabine. Die Hofmauer ist wieder geschlossen; der Abschnitt „Ort“ oben gilt nicht mehr.
- **Aufzug:** E an der Tür (Saal, Dach, Untergeschoss) öffnet `ui/AufzugWahl.jsx` (Aussehen der Bar-Karte) mit den
  zwei anderen Etagen (`ebenen.js ETAGEN`); gefahren wird mit `szene.aufzugFahren(ebene)`. Die Schilder über den
  Türen heißen jetzt „AUFZUG“ statt „DACH“ / „SAAL“.
- **Ton:** im Flur die Saalmusik gedämpft (0,3, Zahl von mir), in der Kabine still. Stimmen: Untergeschoss und
  Rest hören einander nicht. Namensschilder gehen nicht durch den Boden.
- **Geprüft (`k40.cjs`):** Aufzug von allen drei Etagen mit Auswahl, zu Fuß durch den Flur in beide Kabinen und
  zurück, Wände, Lied auf dem Bildschirm, Hofmauer.
- **Nicht geprüft:** Handy, Sparmodus, zwei Leute zugleich im Untergeschoss, „Abfahrt“ in die Halle, während
  jemand unten ist. Klänge anderer (Rülpser, Tröte) hört man noch durch den Boden.

**Döner-Fehler (Nutzer 25.11.2026: „kann den manchmal nicht essen / geht aus der Hand weg, einmal an die Stange
hat ihn zurückgeholt“):**
- **Gefunden:** In der Ich-Sicht ist die eigene Figur ausgeblendet; für das Glas hängt ein eigenes an der Kamera,
  für den Döner fehlte das. Er war in der Ich-Sicht nie zu sehen — an der Stange schaut die Kamera von außen.
  Jetzt `doenerInSicht()` in `saalSzene.js`.
- **Zweite Gefahr, von mir am selben Tag eingebaut und wieder entfernt:** `pk:sprachAn` flickte den Saalstand in
  React; der geflickte ALTE Stand ging erneut in die Szene und hätte dort Döner und Glas gelöscht (im Saalstand
  steht `doener: 0`, bis der Server das nächste Mal alles schickt). Der Mikrofon-Stand liegt jetzt getrennt.
- **Offen:** „manchmal nicht essen“ konnte ich nicht nachstellen (im Prüfstand gingen alle vier Bisse, auch mit
  Leuchtstäben, nach dem Menü und nach einem neuen Saalstand). Zwischen zwei Bissen liegen 0,9 s Sperre. Kommt es
  wieder: fragen, ob Ich-Sicht oder von hinten, und was in der anderen Hand war.

## Runde 27 — Liste vom 26.11.2026 (Nutzer): Raum, DJ-Schlange, Sprachchat, Menü

Gebaut am 26.11.2026, wartet auf Deploy (Backend muss mit). Rückmeldung des Nutzers offen.

- [x] **Stehtische weg** (die neun rund um die Tanzfläche). Geblieben ist der Tisch fürs Armdrücken am Ende der Bar —
      er ist ein Spiel, kein Möbel (meine Lesart).
- [x] **VIP oben:** Sitzgruppen statt zweier Sofas (`ebenen.js VIP_SOFAS`, `VIP_TISCHE`), Wandverkleidung mit Leisten
      und Wandlampen, Schriftzug groß an der Wand, Boden bis an die Wand (`EMPORE.x1` 19,97). Kollision: je Sitzgruppe
      EINE Sperrfläche (`EMPORE_HINDERNISSE`, in `begrenzeOben`). Der Aufsteller am Fuß der Treppe hat eine Tafel.
      „BAR“ hängt jetzt unter der Vorderkante der Empore (stand vorher auf Kniehöhe zwischen den VIP-Sofas).
      Nicht gebaut: Sitzen auf den VIP-Sofas (bräuchte Sitzplätze mit Ebene an Server und Seite).
- [x] **Umkleide** an die Stelle der Garderobe (`fotobox.js UMKLEIDE.x` −8,6); die Garderobe ist weg, die Pflanze
      steht wieder in der Ecke.
- [x] **WC größer** (`klo.js KLO` 6,4 × 8,25 m; Backend `keller.js KLO` und die Fläche „klo“ in beiden `aussen.js`
      gleich halten): drei Kabinen, drei Waschbecken, zwei Pissoirs (zählen als Schüssel), Kacheln als Bild, größere
      Kritzelwand (`WAND` 4,2 × 2,49 — Seitenverhältnis wie das Bild, sonst verzerren alte Striche).
- [x] **Titelbild:** die gelieferte Datei heißt jetzt `assets/titelbilder/partykeller.webp`.
- [x] **DJ-Schlange** (`party.js`: `schlange`, `vor`, `djLieder`, `DJ_LIEDER` 5; Aktionen `schlange`, `vormerken`,
      `vorWeg`). Übergabe vor dem nächsten Lied, sobald der DJ fünf gestartet hat UND jemand wartet; im Ausklang mit
      Übergang schon dort. Tests: `__tests__/schlange.test.js`. Tablet: Abschnitt „DJ-Schlange“ in `PartyPult.jsx`.
      Von mir dazu: Vormerken von bis zu fünf Liedern (sonst wäre nach jeder Übergabe Stille); gezählt werden
      gestartete Lieder (auch übersprungene); die Playlist des alten DJs geht mit ihm, Wünsche bleiben.
- [x] **Push-to-talk** (`sprach.js sendet`, `pttTaste`, `PTT_BELEGT`; Vorgabe T), Taste im Menü wählbar; am Handy
      den Mikro-Knopf halten.
- [x] **Mikro-Symbol** unten links (`ui/MikroKnopf.jsx`): Pegel als Füllung, Rand = ob man zu hören ist.
- [x] **Menü:** Reiter „Ton“ als Mischpult (alle Regler untereinander, „Einzelne Töne“ nicht mehr eingeklappt),
      eigener Reiter „Sprachchat“.
- [x] **Mikrofon-Test** (Selbsthören mit Filter und Lautstärke, niemand sonst hört einen; geht auch vor dem
      Einschalten des Sprachchats), dazu Mikrofon-Lautstärke 0–200 %, Pegelanzeige, Wahl des Geräts.

## Runde 27b — Mikrofon „cuttet weg“ (Nutzer, 26.11.2026)

Gemeldet beim Selbsttest: Tastatur und Maus zu hören, die eigene Stimme wird beim Reden immer wieder kurz leise.
Vermutete Ursache (nicht messbar ohne sein Mikrofon): die Echo-Unterdrückung des Browsers — im Selbsttest kommt die
eigene Stimme aus dem Lautsprecher und wird als Echo gedämpft — und die automatische Lautstärke.

- [x] Rauschsperre (`sprachchat.js tor`, `torTakt`; Schwelle im Maßstab der Pegelanzeige, `prefs.tor`, Standard aus):
      Messung vor dem Tor alle 20 ms, Ton 30 ms verzögert, 350 ms Nachhalten. Gemessen mit dem künstlichen Mikrofon:
      auf nach 0–13 ms, zu 350 ms nach dem letzten Ton.
- [x] Echo-Unterdrückung, automatische Lautstärke, Rauschunterdrückung einzeln abschaltbar (`setVerarbeitung`,
      `prefs.mikroEcho/mikroAgc/mikroRausch`, Standard an) — das Mikrofon wird dabei neu geöffnet.
- Rückmeldung (26.11.): „definitiv besser“. Von ihm verlangte Vorgaben: Echo-Unterdrückung aus, automatische
      Lautstärke aus, Rauschsperre 50 % (`sprach.js TOR_VORGABE`, `prefs.js`). Ihm gesagt: Ohne Echo-Unterdrückung
      hören die anderen sich selbst, wenn jemand über Lautsprecher spricht.

## Runde 27c — Aussehen am Konto (Nutzer, 26.11.2026)

Gemeldet: derselbe Twitch-Login hatte in einem anderen Browser einen ganz anderen Skin. Ursache: Name, Blob,
Leuchtstäbe und Party-Sachen lagen nur im Browser; am Konto hing nur die Musiksammlung.

- [x] Aussehen als ein Block im Konto-Stand des Partykellers (`kontoStand.js sauberAussehen`, `aussehen` in
      `normalisiere`/`fuehreZusammen`): der neuere Block gewinnt als Ganzes. Zeit 1 = „nie selbst geändert“ — der
      zufällige Blob eines frischen Browsers verliert gegen das Konto. `prefs.js merkeAussehen()` setzt die Zeit
      bei jeder eigenen Änderung (Umkleide, Leuchtstäbe, Party-Sachen); `Keller.jsx` lädt nach der Übernahme neu und
      meldet es dem Saal (`pk:profil`).
- Geprüft mit zwei getrennten Browsern und einem nachgestellten Konto (Prüfskript konto.cjs): hin und zurück.
- Gilt für den Partykeller. Der Blob selbst liegt im Speicher des Spieleabends — der Spieleabend im selben Browser
  sieht ihn also auch; in Spieleabend, Worldflip und Blobby selbst geänderte Blobs wandern weiter nicht ans Konto.

## Runde 27d — Wünsche nach Okay, Durchsagen (Nutzer, 26.11.2026)

Gebaut am 26.11.2026, wartet auf Deploy (Backend muss mit).

- [x] **Wünsche:** liefen schon immer von selbst (sie stehen in der Playlist). Neu ist die Wahl: Schalter `wunschAuto`
      (Vorgabe an). Aus: Wünsche bekommen `wartet`, werden beim Weiterschalten übersprungen (`party.js nimm`), der DJ
      nimmt sie mit `wunschOk` an. Tablet: Reiter „Wünsche“.
- [x] **Durchsage des DJs:** X halten (`pk:durchsage`, `room.durchsage`, gültig nur für den DJ mit Mikrofon). Alle
      verbinden sich für die Dauer mit ihm und hören ihn voll (`sprachchat.js setDurchsage/setIchSage`); wer den
      Sprachchat aus hat, hört über einen Sprachchat ohne Mikrofon zu (`mikroHolen(true)`, `pk:sprach { hoeren }`,
      `person.hoert`). Musik solange auf 30 %. Abstellbar im Menü (`prefs.durchsagen`). Datenschutz DE/EN ergänzt.
      Tests: `__tests__/durchsage.test.js`. Geprüft mit zwei Browsern (Zuhörer draußen, Sprachchat aus: verbunden,
      Pegel 0,41).
- Offen: wie lange der Aufbau der Verbindung über den echten Vermittler dauert (die ersten Worte können fehlen);
  Zuhören ohne Zustimmung steht in der Datenschutzerklärung im Absatz mit „Einwilligung“ — dem Nutzer gesagt.

## Runde 27e — fünf Punkte vom 26.11.2026 (Nutzer)

Gebaut am 26.11.2026, wartet auf Deploy (Backend muss mit).

- [x] Einzelne Leute stumm schalten: Knopf in der Leute-Liste (setzt die Lautstärke dieser Stimme auf 0; gilt auch
      für einen später eingeschalteten Sprachchat und für Durchsagen — `Keller.jsx stimmLautRef`).
- [x] DJ bewerten: Sterne steigen über dem DJ auf (`pk:partyfx { art: "sterne" }`, ohne Namen; kein Ton — der Nutzer
      will Töne „sehr nebenbei“). Wertung je Konto über alle Abende: `Backend/partykeller/wertungen.js`
      (`Backend/data/partykeller.db`, `PK_DB` für Tests), abgeschlossen am Ende jedes Auftritts (`party.fertig`),
      angezeigt im Tablet (`party.djGesamt`). Nicht gebaut: Anzeige auf der Visitenkarte /u/.
- [x] Bildschirme auf der Dachterrasse: zwei, zeigen das Bild der LED-Wand (`technik.wandTex` → `oben3d.js`).
      Meine Lesart von „Bildschirme für das Dach“.
- [x] Töne weg bei Konfetti, Luftballons, Funken, Blendern und der Konfetti-Kanone (die Tröte bleibt).
- [x] Kritzelwand: vier Strichstärken (`klo.js DICKEN`, Strich-Feld `d`), zehn Farben (`STIFTE`; Backend
      `KRITZEL_FARBEN`, `KRITZEL_DICKEN` gleich halten).

## Runde 27f — Käfige fliegen mit, Karaoke größer, Partytänze (Nutzer, 26.11.2026)

Gebaut und im Prüfstand angesehen; wartet auf Deploy (Backend muss mit).

- [x] **Käfige fliegen bei „Dach auf“ mit.** Jeder Käfig ist eine eigene Gruppe (`scene/oben3d.js`, `update(…, hub)`),
  die so hoch steigt wie die Tanzfläche (`technik.flugHoch`, bei der Abfahrt nach unten bleibt sie stehen). Über jedem
  Käfig hat das Dach eine eigene Luke mit Deckel (`scene/dach.js KAEFIG_LUKE`), der mit der großen Luke auffährt. Wer
  drin tanzt, fliegt mit (`saalSzene.js kaefigHub`); solange der Käfig in der Luft ist, kommt niemand heraus oder
  hinein — im Browser (`kaefigZu`) und im Server (`keller.js kaefigFliegt`, ab 8 s nach dem Auslösen bis das Dach
  wieder zu ist). Eigener Hinweis statt „hebt ohne dich ab“.
- [x] **Karaoke-Kabinen größer, mit Schiebetür.** 5,5 × 7,3 m statt 4,4 × 3,7 m (`ebenen.js UG`/`KABINEN`,
  `Backend/partykeller/aussen.js` gleich), zwei Sofas an den Seitenwänden, Leinwand 3,84 × 2,16 m. Die Tür ist ein
  Blatt, das zur Seite fährt, sobald jemand davor oder darin an der Tür steht (`anKabinenTuer`, nur Anzeige: jeder
  Browser rechnet sie aus den Stellen der Leute, der Server kennt keine Tür).
- [x] **Mehr Tänze.** Neuer Satz „Party“ im Tänze-Rad: sechs neu errechnete (`StreamScenes/raveMoves.js`: dab,
  sprinkler, ymca, fisch, abtauchen, lasso — alle in `NUR_AUF_WUNSCH`, die Stream-Szenen wählen sie nie von selbst)
  und drei, die es schon gab, aber nicht im Rad standen (pointer „Disco“, wavearms, twostep). Aufgenommene Tänze
  gibt es keine ungenutzten mehr: Alle Clips aus `clips.glb` stehen schon im Rad (bis auf die vom Nutzer
  gestrichenen Schleifen).
- [x] **„Fisch“ geklärt (Nutzer 26.11.2026: „auf dem Boden zappeln“).** `fisch` liegt jetzt bäuchlings am Boden, wippt
  um die Mitte, schnellt auf den Schlag hoch und rollt von Seite zu Seite (`FISCH_TIEF`); meine erste Lesart (Hände
  aneinander, schlängeln) bleibt als „Schlange“ im Rad. Satz „Party“ hat damit zehn Tänze.
- [x] **Favoriten ohne Pass: 20 statt 35** (Nutzer 26.11.2026; `kontoStand.js FAVORITEN_FREI`). Vorhandenes bleibt.
- [x] **Sprachchat-Reiter aufgeräumt** (Nutzer 26.11.2026: „sieht ziemlich kompliziert aus“). Oben nur noch: an/aus,
  Lautstärke mit Pegel und „Selbst anhören“, „Immer“ / „Nur mit Taste“, die anderen (mit Durchsagen-Schalter),
  Stimm-Effekt. Gerät, Rauschsperre und die drei Browser-Schalter stehen zugeklappt unter „Feineinstellungen“
  (`<details class="pk-m-mehr">`); die Hinweistexte sind auf je einen Satz gekürzt. Nichts ist entfallen.
  Dabei gefunden: Am Handy ragte das ganze Menü rechts hinaus, seit der Name ein Eingabefeld ist — behoben
  (Spalte ohne Mindestbreite, Reiter so breit wie ihr Wort).
- [x] **Hotbar statt Textzeile** (Nutzer 26.11.2026: „einzelne Kästen mit z. B. Döner-Symbol und einem B“).
  `ui/Hotbar.jsx`, unten in der Mitte, nur am Rechner bei gefangener Maus. Links, was man gerade hat (Glas Q mit
  Schlucken, Döner B mit Bissen, Sache in der Hand F, Übergeben K, als DJ Durchsage X) — hell umrandet; rechts, was
  immer geht (Stäbe L, Tänze G, Sagen Enter, Von vorne C). Die Stäbe tragen ihre Farbe als Rand, solange man sie hält.
  Die lange Zeile „Q: trinken · B: abbeißen · …“ und der große Hinweis „Q Trinken“ sind dafür weg; die Statuszeile
  gibt es nur noch für besondere Lagen (Stange, Tanzkreis, Sitzen, Airhockey). Nur Anzeige, nicht anklickbar.
- [x] **Mikrofon-Auswahl immer da** (Feineinstellungen): Liste unabhängig vom offenen Mikrofon (`mikroGeraete`).
- [x] **Pult-Knöpfe nur noch Effekte** (Nutzer 26.11.2026: „kein Dach, Drop oder Takt“). `technik.js KNOEPFE` links:
  Feuer, CO₂, Nebel, Blitz, Konfetti, Funken, Blasen, Ballons; rechts unverändert die vier Schalter. Takt, Drop und
  „Dach auf“/Landen gibt es nur noch im Tablet.
- [x] **VIP-Plakate** (`scene/vipPlakat.js`): Tabelle „Frei – VIP“ rechts neben der WC-Tür und links neben der Hoftür,
  „Werde VIP“ mit Liste als erstes der vier Plakate am Eingang. Zahlen aus `kontoStand.js` und `billingApi.js`;
  der Inhalt muss zu `VIP_INCLUDES` passen.
- [x] **Favoriten mit Pass: 100 statt 200** (Nutzer 26.11.2026; `FAVORITEN_MAX`, Vorteilsliste DE/EN).
- [x] **Raustabben öffnet das Menü nicht mehr** (Nutzer 26.11.2026). `saalSzene.js onSperre`: Nach dem Lösen der
  Maus 120 ms warten und nur dann das Menü öffnen, wenn das Fenster noch den Fokus hat (Esc) — nicht bei Alt+Tab.
- [x] **Laser nicht mehr auf die Tür** (Nutzer 26.11.2026). `technik.js`: Die Figuren „Lichtdecke“ und „Tunnel“
  treffen die Eingangswand jetzt zwischen 5,4 und 8,4 m (über der Brücke der Empore) statt ab 1,6 m bzw. bis unter
  den Boden. Fächer und Scanner (auf die Tanzfläche) sind unverändert.
- [x] **„Musik starten“ nicht mehr nötig** (Nutzer 26.11.2026: Knopf unten links nicht anklickbar). Der Knopf
  erscheint, wenn der Browser den Ton zurückhält (Player bleibt „nicht gestartet“). `PartyMusik.jsx` und
  `KaraokeBild.jsx` stoßen den Player in diesem Zustand jetzt einmal je Sekunde neu an, und jeder Klick oder
  Tastendruck auf der Seite startet ihn. Nicht mit echtem YouTube geprüft (der Prüfstand lädt es nicht).

## Runde 29 — Liste vom 27.11.2026 (Nutzer, 16 Punkte)

Erster Schwung gebaut und im Prüfstand angesehen (wartet auf Deploy, nur Frontend). Der Rest ist offen — der Reihe
nach abarbeiten, Erledigtes hier abhaken.

- [x] **2 · Laser tiefer, nicht auf die Brücke der VIPs.** `technik.js`: Lichtdecke und Tunnel treffen die Eingangswand
  jetzt bei 2,3–3,5 m (unter dem Boden der Brücke auf 3,8 m, über den Köpfen). Zwei Fassungen davor waren falsch:
  1,6–5,4 m („zeigen zur Tür“) und 5,4–8,4 m („auf die Brücke“).
- [x] **1a · Käfige höher.** `ebenen.js kaefigHoch`: 4 m über der Tanzfläche (19 statt 15 m).
- [x] **1b · Käfige fahren mit in den Keller** (gebaut 27.11., im Prüfstand mitgefahren). Einfacher als gedacht: Den Umlauf
  macht die Halle (sie dreht sich), die Plattformen fahren nur senkrecht. Je Käfig ein Schacht (`ebenen.js
  kaefigSchacht`, in `saal.js SCHAECHTE` → Loch im Saalboden, Schachtwände, Loch in der Hallendecke), eine Bodenplatte
  am Käfig füllt das Loch; die Käfige hängen in einer eigenen Gruppe (`kaefigRoot`), weil unten der ganze Saal
  ausgeblendet wird; Sperre in beide Richtungen (`keller.js kaefigFliegt`, `saalSzene.js kaefigZu`).
- [ ] ~~1b · Käfige mit in den Keller fahren.~~ (ursprünglicher Text:) Noch nicht gebaut — größer als es klingt: Die Plattformen fahren durch
  14 m Schacht in die Halle und KREISEN dort um den Kern (`flug.js` Umlauf). Für die Käfige braucht es Löcher im
  Saalboden und in der Hallendecke, eigene Schachtwände, die Umlaufbahn und die Sperre im Server
  (`keller.js kaefigFliegt` gilt bisher nur für „Dach auf“).
- [x] **6 · VIP-Text: „Fahrt in den Keller“ statt „Halle“.** Vorteilsliste DE/EN, Plakate, Menü und Tablet.
- [x] **4 · Kussgeräusch.** `Spieleabend/sound.js kuss` (errechnet, kurzer Schmatzer) statt des „Plopp“. Eine echte
  Aufnahme wäre besser — der Nutzer kann eine nach `docs/partykeller/klang-lieferung/` legen.
- [x] **12 · Chat.** Ursache: Es gab nur die Blase über dem Kopf — wer nicht hinschaut, sieht nichts. Jetzt ein Verlauf
  unten links (`Keller.jsx chat`, `.pk-chat`): neue Sätze 14 s lang, beim Tippen die letzten acht. Im Streamer-Modus
  aus (wie die Blasen). Nachfragen, falls der Nutzer etwas anderes meinte.
- [x] **16 · Sprachchat-Reiter deutlicher.** Jeder Abschnitt ein Kasten mit farbiger Kante und heller Überschrift
  (`.pk-m-sprach`).
- [x] **3 · Drei VIP-Räume gebaut (Wahl des Nutzers 27.11.: Whirlpool, Automatenraum, BDSM-Raum „schön rot, mit Bett“).**
  Auf der linken VIP-Fläche (`ebenen.js VIP_RAEUME`, `scene/vipRaeume.js`): hinten das rote Zimmer (Samtwand, Bett,
  Andreaskreuz, Kerzen, Gestell — E nimmt Peitsche bzw. Handschellen in die Hand: neue VIP-Stücke `ding` 12 und 13),
  Mitte drei Automaten (E zieht; `pk:automat`, der Server würfelt drei Walzen, drei Gleiche = Jackpot mit Konfetti),
  vorn der Whirlpool (hineinlaufen, man steht 0,5 m tiefer: `poolTief`). Dafür sind zwei der drei Sofas dort weg.
  Offen: Im Streamer-Modus ist das rote Zimmer NICHT verborgen (vorgeschlagen, Nutzer hat nichts dazu gesagt).
  Fallen: Ziele auf Ebene 2 gehören in `zielOben`, nicht in `zielIm`; Walzen gegen das Server-Ergebnis abgleichen.
- [ ] ~~3 · Mehr VIP-Sachen~~ (ursprünglicher Text): neue Räume oben in der Lounge, mehr Spiele; Idee des Nutzers: kleiner BDSM-Raum mit
  Peitsche und Handschellen. Am 27.11. vorgeschlagen (Antwort offen): Automatenraum (einarmiger Bandit, Greifer),
  Whirlpool, Shisha-Ecke, Pokertisch, Séparée mit Stange, Spiegelsaal.
- [x] **5 · Klaps gebaut** (`zuzweit.js` vierte Geste „klaps“, Taste 4, nur wenn der andere den Riesen-Hintern trägt:
  `zweiFuer`; Server prüft dasselbe; mit Nachfrage wie Küsschen; Klatschen als Ton). Nur per Test geprüft, nicht im Bild.
- [ ] ~~5 · Auf den Hintern klatschen~~ (ursprünglicher Text), wenn der andere einen dicken Hintern trägt (Spaßteil `po`): vierte Geste zu
  zweit (`zuzweit.js`, Server `zuzweit`), mit Nachfrage wie Küsschen.
- [x] **7 · Trichter nur zu zweit** (`keller.js schluck`: jemand anderes muss stehend im Umkreis von 3 m auf derselben Ebene
  sein, sonst Hinweis). Seit dem zweiten Durchgang (27.11.) hält der Nächststehende sichtbar: Der Server nennt ihn
  (`pk:rausch.halter`), die Szene dreht ihn hin, lässt ihn bis auf 1,55 m herantreten und beide Hände zum Trichter
  heben (`saalSzene.js halterVon`). Im Prüfstand angesehen.
- [ ] ~~7 · Trichter nur zu zweit trinkbar~~ (ursprünglicher Text) (einer hält, einer trinkt).
- [x] **8 · Geheimnisse gebaut** (`keller.js GEHEIM`, ausgelöst im Server beim Sagen in der Nähe, `pk:partyfx geheim`):
  an der Bar etwas mit „tanz“ → der Barkeeper tanzt 8 s und sagt „Na gut. Aber nur kurz.“; den Türsteher beleidigen
  (Glatze, hässlich, Opa …) → „Das war's. Raus mit dir.“ und man steht am Ende der Straße; am Döner „mit alles“ /
  „mit scharf“ → der Dönermann antwortet. Je Figur 20 s Pause. Nirgends im Spiel erklärt (auch nicht im Update-Log
  verraten, was man sagen muss).
- [ ] ~~8 · Geheimnisse mit Barkeeper und Türsteher~~ (ursprünglicher Text:) (z. B. Türsteher wirft einen raus, Barkeeper tanzt).
- [ ] **9 · Mehr Easter Eggs.** Am 27.11. vorgeschlagen, Wahl des Nutzers offen: Discokugel anschießen (Konfetti-Kanone)
  → Spiegelregen; Kaugummiautomat (E) → Kaugummiblase; im Taxi hupen; alle Automaten gleichzeitig; „Prost“ sagen →
  alle in der Nähe heben das Glas; Konami-Folge → Blob dreht sich; Ente im Pool füttern; um 3:33 Uhr nachts Geist
  auf dem WC; Türsteher 10× ansprechen → Stempel auf die Hand; „mit alles“ dreimal → goldener Döner.
- [x] **10 · Straße größer** (gebaut 27.11., im Prüfstand angesehen). 42 × 7 m statt 26 × 4,6 m (`aussen.js STRASSE`,
  Flächen in Seite und Server gleich). Der Döner steht jetzt am rechten Ende (x 18) mit zwei Stehtischen (Nutzer: „weiter
  weg oder besser platziert“), die Ankunft am linken Ende (x −18). Neu, Auswahl von mir (`scene/strasse3d.js`):
  Fahrbahn mit Mittelstrichen und Zebrastreifen, wartendes Taxi, Haltestelle „Nachtbus N7“ mit Bank, Litfaßsäule
  mit den VIP-Plakaten, Fahrradständer mit zwei Rädern, Kaugummiautomat, Mülleimer, zweite Laterne. Die Häuser
  halten Abstand zur Fahrbahn (`dach.js`).
- [x] **Streamer-Modus und rotes Zimmer** (Nutzer 27.11.: „nicht verbergen, nur einen Hinweis geben“): beim Betreten
  einmal ein Hinweis (`Keller.jsx cb.current.ortGemeldet`).
- [ ] ~~10 · Straße vorn größer und breiter, mehr Sachen.~~ (ursprünglicher Text:) (Flächen in `aussen.js` vorn und im Backend gleich halten.)
- [x] **11 · Tanzkreis größer, leichter beitreten** (Nutzer 27.11.: „besser beitreten statt über G und dann oben
  klicken“). Radius 3,6 m statt 2,7 m, bis zu 14 statt 10 Leute (`tanzen.js` und `keller.js KREIS` gleich). Wer neben
  einem Kreis steht und sonst nichts im Blick hat, sieht „E In den Tanzkreis“ (`saalSzene.js zielIm`, Ziel `kreis`).
  Eröffnen geht weiter über das Tänze-Rad.
- [x] **13a · Dach-Event „Flieger“** (Idee des Nutzers: Flugzeuge knapp drüber mit Nebelschweif). `pk:event flieger`
  (Betreiber, Pass, VIP als DJ; 20 s Pause), `pk:partyfx { art: "flieger", seite }`, `scene/flieger.js`: drei Jets in
  Formation auf 21 m quer über die Terrasse, Rauchfahnen weiß/pink/türkis, die 5 s stehen. Knöpfe im Menü „Events“
  und im Tablet. Ohne Ton (keine Aufnahme da).
- [x] **13c · Keller-Event „Druckwelle“** (`pk:event druckwelle`, nur solange die Tanzfläche unten ist, 15 s Pause):
  der Kern bricht aus wie beim Drop (`unterwelt.ausbruch`), Schockwellen, neue Hallenfarbe. Knöpfe im Menü und Tablet.
- [ ] **13b · Weitere Events fürs Dach und für den Keller** — der Nutzer überlässt mir die Ideen: vorschlagen, wählen lassen.
- [x] **14 · Leistungs-Durchgang (27.11.2026).** Gemessen im Prüfstand mit fünf Figuren, Zeichenaufrufe je Blickpunkt
  vorher → nachher: Saal zur Bühne 982 → 550, VIP-Fläche links 926 → 487, Straße von links 963 → 751, Dachterrasse
  703 → 511, Saal zum Eingang 658 → 648, Saal zu den VIP-Räumen 326 → 311. Der große Posten waren die vier Boxentürme
  aus den Stream-Szenen (je 107 Einzelteile, zusammen rund 430 Aufrufe): `verschmelzen.js verschmelzeTief` legt alles
  Feste je Material zusammen, die Membranen wippen weiter. Dazu das DJ-Pult und die Nebelmaschinen; in `oben3d.js`
  und `aussen3d.js` teilen sich Teile mit gleicher Farbe jetzt ein Material (vorher eins je Aufruf — nichts verschmolz).
  Was bleibt: die Figuren (rund 60 Aufrufe je Blob, gemeinsame Figur aller Spiele), bewegliche Scheinwerfer,
  Bierpong-Becher. Die Bildzeit ließ sich im Prüfstand nicht beurteilen (ohne Bildschirm immer 6 ms).
  Messskripte im Scratch: `l1.cjs` (Blickpunkte + Gruppen), `l2.cjs` (Kinder einer Gruppe), `l3.cjs` (Netze je Material);
  Haken `__pkSzene._scene()`.
- [x] **15 · DJ-Schlange an der LED-Wand** (`technik.js wandMalen`): rechts neben „Am Pult“ ein Feld „Danach am Pult“
  mit den ersten drei Namen (VIP golden) und „Wechsel in N Liedern“. Nur, wenn jemand wartet.
- [ ] ~~15 · DJ-Schlange rechts neben dem spielenden DJ zeigen~~ (ursprünglicher Text:), dazu die Lieder bis zum Wechsel („maybe“).

## Runde 53 — Rückmeldung zu Runde 52 + Auswahl aus der Ideenliste (Nutzer, 29.11.2026)

Gebaut in drei Strängen (Kleidung / Effekte + Kaufwege / Oberfläche + Fixes), alles wartet auf Deploy (Backend mit).
- [x] **„Kellerwände“ = die Halle der Abfahrt** (Fehllesart Runde 52: es waren nicht die Karaoke-Wände): Arena in
  `scene/unterwelt.js` — zwei Ränge mit Laufschrift-Banden, Leuchtstab-Meer (Punkte), Lichtorgel aus LED-Segmenten
  (Farbe je Segment, keine Matrizen je Bild), dritte Bande über dem Wasser, Suchscheinwerfer-Kegel, neue Wandtextur.
- [x] **Playlist-Favoriten als „Lied <id>“:** Titel kommen jetzt nach und nach (erst aus dem Saal, sonst oEmbed).
- [x] **WC-Musik leiser bei zu:** Runde 52 fragte eine Zone „klo“ ab, die es nie gab → `imKlo()`; gemessen 1,00 / 0,18 / 0,75.
- [x] **Bildschirm in der Karaoke-Lobby** (Titel + DJ wie im Spaßraum, `technik.infoTex`) über der Theke.
- [x] **Leiste oben links weg** (nur noch am Handy); Menü: „Leute“ zuerst und Standard, jeder Reiter in farbigen Karten
  (`.pk-m-karten`), Reiter „Aussehen“ schlank (Umkleide-Knopf, Leuchtstäbe, Sache in der Hand).
- [x] **Kleidung 1–35 (Auswahl):** `scene/partyKleidung.js` (Glieder als Schläuche auf den Skelett-Punkten, Schuhe am
  Fuß), `partyKopfTeile.js`, `partyRueckenTeile.js`; neue Plätze haarfarbe, bart, gesicht, ohr, oberteil, jacke,
  handschuhe, schmuck, tattoo, guertel, fluegel, beine, struempfe, schuhe. Frisuren, Haarfarbe, Bärte frei.
- [x] **27 Andenken (GEHEIMNIS):** Feuerwehrhelm, Schwesternhaube, Polizeimütze — wer den Einsatz erlebt, bekommt sie
  (`Backend/partykeller/andenken.js`, mit Konto dauerhaft). Nie ins Update-Log; in der Umkleide versteckt, bis man sie hat.
- [x] **36–40 Effekte** (`scene/partyEffekte.js`): Lichtspuren, Sprung-Glitzer, Kuss-Herzen, Namensschild-Farbe, Aura.
- [x] **Kaufwege 36–43:** im VIP-Pass enthalten oder einzeln für Kronkorken bzw. 1,99 € (Effekte, Saison-Stücke,
  Partner-Shirts); Sets (41) mit Rabatt nur für Kronkorken (`POST /api/laden/kronkorken/set`); Saison-Fenster im Katalog.
- [x] **44 Spiegel:** „Drehen“ in der Umkleide (`spiegelDrehen`), **45 Outfits:** 1 Platz, mit VIP 3 (am Konto im
  Aussehen-Block, `sauberOutfits`), **48 Zufall** (`umkleide.js zufallsOutfit`).
- [x] **Umkleide neu:** Reiter je Körperstelle, Kacheln mit Schloss/Preis, Kaufleiste (`ui/KaufLeiste.jsx`) unten.
- [x] **Laden vor dem Club:** Häuschen rechts der Tür (`aussen3d.js`), E an der Theke → `ui/LadenHaus.jsx` (+ Sets
  `ui/LadenSets.jsx`); Kauf über `ladenKauf.js` (Kronkorken sofort, Geld in neuem Tab mit Zustimmung wie im Laden).
- [x] „Karaoke auch eine Leinwand unten“ (seit Runde 51 offen) = der Bildschirm mit Lied und DJ in der Lobby (Nutzer 29.11.).
- [ ] Offen: Sets für Geld nicht gebaut (Kleidung hat keinen Geldpreis); Preise von mir.

## Runde 86 — Tablet aufgeräumt: Stimm-Rad auf J, VIP-Karte oben rechts (Nutzer, 4.12.2026; gebaut 4.12.)

Nutzer: „Tablet mit M aufräumen (maybe den stimmfilter dort rausnehmen und auf eine taste packen wie die tänze zur
auswahl / VIP größer und oben rechts showcasen bzw bewerben“.

Meine Lesarten (Rückmeldung offen): Taste J (frei, auf QWERTZ und QWERTY gleich; Y/Z gemieden); VIP-Karte mit echten
Bildern aus dem Spiel statt Text — Glas-Tanzfläche und Casino neu im Prüfstand aufgenommen, dazu der Bulle der
Spaßraum-Plakate; Whirlpool weggelassen (Gäste stehen im Bild auf dem Wasser); VIP raus aus dem App-Raster, bleibt im
Dock; aus „Du“ Saal-Code (doppelt mit der Statusleiste) und VIP-Stufe (steht auf der Karte) heraus; mit Pass zeigt die
Karte Stufe, „Dabei seit …“ und „Hingehen“ zum Ort auf dem Bild statt Werbung; „Stimme“-Knopf am Handy nur bei
eingeschaltetem Sprachchat (die Leiste oben ist schmal), sonst über die App „Sprachchat“.

- [x] **Stimm-Rad** (`ui/StimmRad.jsx`, `ui/stimmRad.css`, `stimmEffekt.js`): sechs Felder im Oval, Mitte = gewählter
  oder Zeiger-Effekt mit einem Satz zum Klang (nach `sprachchat.js`), 1–6 wählen, J/Esc schließen; ohne Pass VIP-Band
  mit Schloss, Klick → Menü bei „VIP“ (`stimmRadVip`); „Selbst anhören“ (endet mit dem Rad, Rad bleibt beim Wählen
  offen), „Sprachchat an“. Handy: Kasten 3 × 2. Wahl → Hinweis „Stimm-Effekt: …“.
- [x] **Taste J** (`scene/saalSzene.js` → `onStimmRad`), in `fensterOffen` und im Esc-Schließen; `PTT_BELEGT` + KeyJ
  (gewählte J fällt auf T), `hilfe.js TASTEN`; Leiste: Kasten „J“ mit dem laufenden Effekt; App „Sprachchat“: Zeile
  „Stimm-Effekt … ändern mit J“ öffnet das Rad.
- [x] **VIP-Karte** (`ui/VipKarte.jsx`, `ui/vipKarte.css`, Bilder `public/media/partykeller/vip/`): Bildwechsel 5 s
  (steht unter dem Zeiger), Klick aufs Bild/Punkte; ohne Pass Preis nur bei `salesVisible()`, „Ansehen“; mit Pass
  Stufe, „Hingehen“ (`onGehe` wie die Karte), „Dein Pass“; Betreiber „VIP · alles frei“.
- [x] **Tablet** (`ui/TabletGeraet.jsx`): Platz `ecke` rechts neben dem Widget (1 : 1,4, gleich hoch; der Peitschen-Knopf
  steht dann unter dem Namen), Apps mit `nurDock` nur im Dock; Handy (hoch und quer): „Du“, Apps, Karte untereinander.
- [x] Prüfungen: Frontend `runde86.test.js` (6); Prüfstand `r86/pruef.cjs` PC (Gast/VIP 1280×720, Betreiber/Gast
  1600×900) 86/86 — Startbildschirm ohne Scrollen —, Handy hoch (VIP) und quer (Gast) 18/18; Bilder `r86/aufnahme.cjs`.
- [ ] Offen: Rückmeldung zu den Lesarten (Taste, Bilder, Texte der Karte); echtes Handy.
- [ ] Deploy: nur Frontend.

## Runde 85 — Komfort: Karte, Hingehen, Hilfe, Foto-Modus, Handy-Durchgang (Nutzer, 4.12.2026; gebaut 4.12.)

Nutzer fragte nach Ideen für Komfort an Bestehendem; von meinen 14 Vorschlägen: „Alles bis auf 8“ (8 war ein
Abwesend-Zeichen am Namensschild — nicht bauen, nicht wieder vorschlagen).

Meine Lesarten (Rückmeldung offen): Karte hell wie Papier, Orte farbig nach Art; Dach und Untergeschoss nur bis vor
den Aufzug (fahren muss man selbst); Foto-Modus auf Taste O; Push-to-talk auf O/H/R/P/4–9 fällt auf T zurück (die
Tasten tun im Spiel schon etwas); „Nochmal“ hat den Fokus, Enter bestellt; Namen für jedes Glas in der Leiste, zu
dunkle Farben aufgehellt; wer sich beim Verstecken versteckt, fehlt auf Karte und in „Leute“ für alle.

- [x] **Wegsuche** (`wegweiser.js`: Raster 0,35 m, A*, `sichtFrei`/`kuerze`; `scene/saalSzene.js geheZu`): durch Türen,
  Empore über die Treppe, Dach/Untergeschoss bis vor den Aufzug + Hinweis; Lauftaste hält an; festgelaufen → zweimal
  neu suchen. `gebunden()` sagt, warum es nicht geht (Fahrt, Bulle, Aufzug, Fesseln, Schicht …), `loesen()` steht
  vorher auf/lässt los.
- [x] **Karte** (`ui/KarteApp.jsx`, `orte.js KARTEN/MARKEN/zielBei`): vier Blätter, Zoom (Rad, +/−, Ganze Karte, Zu mir),
  Ziehen, Klick auf Ort oder Boden → `onGehe`; Ortsliste als Knöpfe; VIP-Empore ohne Pass verdeckt mit Knopf „VIP“.
- [x] **Leute**: Ort in Worten (`ortVon`), „Hingehen“ (Abstand 1,3 m, Rad/Geisterbahn/Bulle/DJ zu ihrer Marke).
- [x] **Hilfe** (`ui/HilfeApp.jsx`, `hilfe.js TASTEN`): „Zurück zum Eingang“ (`rausHelfen`), alle Tasten (am Handy die
  Finger-Gesten), letzte 20 Hinweise; Hinweise 3,6–9 s je nach Länge.
- [x] **Chat**: Kommen/Gehen grau (`kommenGehen`, nicht nach Saalwechsel), Erwähnung als ganzes Wort hervorgehoben,
  Tab-Titel bei verborgenem Tab (Erwähnung, DJ dran) über `<SEO title>`.
- [x] **Bar/Leiste** (`inDerHand.js`): „Nochmal“ (nur wenn diese Bar es hat), Glasname/-farbe, Zuckerwatte/Crêpe-Zeichen,
  `lesbar()` hellt zu dunkle Farben auf.
- [x] **Lied-Verlauf**: Server merkt 20 (`party.js merkeLied`, `pk:verlauf`), App DJ „Zuletzt gelaufen“ ohne das laufende
  (im Übergang zählt das hereinkommende), „Zu meinen Favoriten“.
- [x] **Foto-Modus** (O / Schalter unter „Bild“, Namen wahlweise), **Sichtfeld** 60–100° (Vorgabe 70).
- [x] **Handy-Durchgang** (Prüfstand `r85/handy.cjs`, 390×844 und 844×390 mit Touch): Leute-Zeilen brechen um (Name
  verschwand im Hochformat), Tänze-Reiter brechen um, Tänze/Bar-Karte rollen, Liste links im Tablet rollt (Laden quer),
  Tablet quer ohne Gehäuse/Home-Leiste (`@media (max-height: 500px)`, vorher ~110 px Inhalt), Home-Leiste 24 px,
  Hinweise ohne Tasten (Aufzug, Casino „Schließen“, `gebunden()`), Karte mit Tipp-Text und 26 px Fangbereich, „Enter“ am
  Handy weg. Nicht geändert: Roulette-Zahlen 24×31 px, Regler 16 px hoch, Startseite (Namensfeld 23 px) — alles ≥ 24 px
  bzw. vorher schon so.
- [x] Prüfungen: Backend `runde85.test.js` (4), Frontend `runde85.test.js` (15); Prüfstand PC `r85/pruef.cjs` (41/41
  Orte erreicht, Menü/Chat/Bar/Foto 44/44), Handy `r85/handy.cjs` hoch 15/15, quer 15/15, 0 Seitenfehler.
- [ ] Offen: Rückmeldung zu allen Lesarten; echtes Handy (nur emuliert); Zwei-Finger-Zoom auf der Karte gibt es nicht
  (+/−).
- [ ] Deploy: Backend UND Frontend zusammen (`pk:verlauf`).

## Runde 84 — Cocktails an der großen Bar, Zuckerwatte und Crêpes auf der Festwiese (Nutzer, 4.12.2026; gebaut 4.12.)

Nutzer: „1 können wir dann auch die erweiterte auswahl an getränken für spieler anbieten zum trinken? also dass sie das
bei der mainbar bestellen können / 2 die stände von der festwiese sollten auch sachen verkaufen (zuckerwatte und crepe)“.

Meine Lesarten (Rückmeldung offen): Die sechs Cocktails stehen an der großen Bar immer auf der Karte, auch ohne Schicht —
der Barkeeper reicht genau diese Sorte (mit Schicht wird es wie bisher ein Zettel für den, der mixt). Dachbar,
Lobby-Bar, Bierstand, Eisbar unverändert. Essen kostenlos wie Döner und Getränke. Sorten, Bissen und Wirkung von mir.

- [x] **Bar** (`ui/BarKarte.jsx`): an der großen Bar statt „Cocktail“ die sechs Rezepte mit Farbpunkt und Zutaten-Zeile.
  Server `keller.js trinken()`: `daten.sorte` aus `schicht.COCKTAILS` → `p.glas.sorte` (Form und Farbe des Glases über
  `glasSorte`); unbekannte Sorte oder Sorte an Bier → altes Glas. Hinweis nennt den Cocktail.
- [x] **Farben** (`schicht.js mischFarbe`, `FAERBT`): Curaçao ×6, Kaffeelikör und Espresso ×3 wie Grenadine — Blue
  Lagoon war fast weiß, Espresso Martini grau. Gilt auch für Bon und Glas an der Mixstation.
- [x] **Buden** (`festwiese.js BUDEN_ESSEN` + `SPEISEN`, Backend gleich, der Server-Test vergleicht): Zuckerwatte Rosa,
  Blau, Einhorn (5 Bissen, nüchtert nicht), Crêpes Schoko-Banane, Zimt & Zucker, Apfelmus (4 Bissen, je −0,25 Rausch).
  Läuft über den Döner-Weg: `pk:doener {art:"holen", was, sorte}`, `p.doener` zählt die Bissen, dazu `p.speise`;
  das Ereignis trägt `speise` nur, wenn es eine gibt (Döner-Ereignis unverändert). Fadenkreuz auf der Theke
  (`festwiese3d.js` Ziel je Bude) → `ui/BudenKarte.jsx` → Hand und Ich-Sicht (`scene/budenEssen3d.js`, ≤ 3 Netze,
  schrumpft beim Abbeißen).
- [x] **Verkäufer** je Bude (pink mit Schleife, türkis mit Kochmütze), reichen über die Theke wie der Dönermann;
  Zuckerwatte-Maschine mit drehendem Faden in der Bude. Kosten: 45 Zeichenaufrufe und 0,5 ms je Bild, wenn man vor
  ihnen steht → gezeichnet nur, wenn die Kamera in der Budengasse oder an ihren Enden steht (Platz, Weg, Riesenrad-Tor,
  Saal: nicht gezeichnet; geprüft).
- [x] Prüfungen: `Backend/.../__tests__/runde84.test.js` (5), `Frontend/.../__tests__/runde84.test.js` (5); Prüfstand
  `r84/pruef.cjs` 34/34 (Bar, beide Buden, zweiter Gast, Leistung; die Bar im zweiten Lauf, nachdem die Wartezeit
  zwischen zwei Schlucken im Prüfstand auf über 1,7 s stand), 0 Seitenfehler.
- [ ] Offen: Rückmeldung; Handy (Knopf „Abbeißen“) und schwacher Rechner nicht eigens geprüft.
- [ ] Deploy: Backend UND Frontend zusammen (`keller.js`, `festwiese.js`).

## Runde 83 — Playlist fasst 200 Lieder (Nutzer, 4.12.2026; gebaut 4.12.)

Nutzer: „können wir 200 lieder in die dj queue erlauben?“ Gelesen als: die Playlist am Pult (Wünsche und Lieder des DJs
zusammen, `LISTE_MAX`), nicht die DJ-Schlange (Leute, die ans Pult wollen, `SCHLANGE_MAX` 16).

- [x] `Backend/partykeller/party.js`: `LISTE_MAX` 100 → 200 — so groß wie `VIELE_MAX` (eine ganze YouTube-Playlist
  passt jetzt in die leere Playlist). Das Tablet liest die Grenze aus der Antwort (`viele.max`), Texte im Frontend
  unverändert. Wünsche der Gäste bleiben bei `WUNSCH_MAX` 12.
- [x] Prüfung `__tests__/listeViele.test.js` auf 200 umgestellt (alle 200 kommen an; „übrig“ an einer fast vollen Liste).
- Leistung: Der Pult-Stand (`pk:party`) geht bei jeder Pult-Aktion mit der ganzen Playlist an alle — bei 200 Liedern
  rund 25 KB statt 13 KB. Regler schickt das Tablet höchstens alle 120 ms; Vorschaubilder laden `lazy`, Titel werden
  einzeln nachgefragt, vorab geprüft werden nur die nächsten `VORAB`. Erst wenn es irgendwo hakt: Playlist nur bei
  Änderung mitschicken.
- [ ] Deploy: nur Backend (das Frontend braucht nichts Neues).

## Runde 82 — Mixstation hinter der Bar statt Fenster, danach Leistung überall (Nutzer, 4.12.2026; gebaut 4.12.)

Nutzer: „können wir irgendwie das barkeeper schicht ding noch cooler machen statt nur mit einem fenster? also dass man
vielleicht wirklich alle zutaten so am tresen oder hinter einem hat und die zusammenmischen muss? und ein fass für das
bier und die verschiedenen gläser? bitte auch noch mal alles gründlich nach performance danach überprüfen, ich will dass
alles überall gut läuft und mit hohen fps spielbar bleibt“.

- [x] **Station** (`scene/mixstation3d.js`, Logik `mixen.js`): an der Rückbar Gläser im Regal, Eiswanne, zwei
  Flaschenreihen, Schalen (Limette, Minze, Zucker), Deko-Fach, Shaker, Barlöffel, Spüle, Holzfass mit Messinghahn —
  die Zapfanlagen auf dem vorderen Tresen sind weg. Fadenkreuz: Glas anklicken, Flaschen/Hahn/Shaker/Löffel halten;
  Flasche hebt sich übers Glas, Schichten im Glas (Grenadine sinkt), Schaumkrone, R kippt in die Spüle. Bon oben links
  (`ui/SchichtBon`), Servieren per Blick auf den Gast, Feierabend mit E am Tresen. 12 Zeichenaufrufe für zwei Plätze
  (verschmolzen, `InstancedMesh`, Etiketten-Atlas). Prüfstand `r82/station.cjs`: alle Ziele treffbar (Reichweite 3,0 m,
  Spüle flach), alle Rezepte 100 Punkte.
- [x] **Leistung: Spaßraum** — neue Sichtregel `spass` (Tür zu, Kamera im Raum): Keller-Ebenen und Geisterbahn, NPCs
  von Dach und Keller und das Casino aus; das Draußen bleibt (Fenster zum Hof). 2118 → 1582 Aufrufe, 84 Blicke mit
  Türen zu und offen: 0 Bildpunkte anders.
- [x] **Leistung: VIP-Tanzfläche** — Stahl, Geländer, Kabel, Platten verschmolzen (61 Netze → 3), gut 58 Aufrufe weniger,
  wo sie im Blick ist.
- [x] **Leistung: Kamera-Leinwand** (`scene/kamera3d.js`) — zeichnet vor dem Hauptbild in eine Ecke des Spielbilds und
  kopiert (`copyFramebufferToTexture`) statt in ein eigenes Bildziel: three.js wählte vorher bei jedem Wechsel das
  Programm jedes Materials neu (160–240 Neuwahlen je Bild mit zwölf tanzenden Gästen, jetzt 12–30 wie ohne Leinwand).
  Die Leinwände zeigen das fertige Bild ohne zweites Tonemapping (`kamerabildAuf`), Rückfall aufs Bildziel bei
  GL-Fehler. Matrizen rechnet das Kamerabild, das Hauptbild danach nicht noch einmal. Dazu verbirgt sie wie das Hauptbild
  die Barkeeper von Dach und Keller und das Casino (41 Aufrufe je Kamerabild, 204 Proben 0 Bildpunkte anders) und bekommt
  höchstens 125 ms je Sekunde (wird ein Kamerabild teuer, kommen weniger, mindestens 8). Mehrkosten der Leinwand im Saal
  mit zwölf Tanzenden: 3,8–4,4 → 1,6–1,8 ms je Bild. Bilder alt gegen neu im selben Lauf: gleich hell, gleiche Farben.
- [x] **Leistung: Ärmel, Hosenbeine, Mähnen** (`partyKleidung.js gliedStueck`, `partyHaare.js` Mähne) — statt
  `frustumCulled = false` eine Kugel, die jedes Bild mitgerechnet wird; three.js lässt sie hinter einem und in
  Schattenbildern weg (Ø 26 Aufrufe je Bild über 224 Blicke). Geprüft: 39 000 Proben in 700 Bildern, kein Eckpunkt
  außerhalb seiner Kugel.
- [x] **Ergebnis** (Prüfstand, zwölf tanzende Gäste im Saal, CPU-Profil): 22,1 → 12,7 ms je Bild, 95 % 44 → 28 ms,
  Programmwahl 116 → 27 ms je Sekunde. Aufrufe an allen 21 Messorten gleich oder weniger (Spaßraum 2118 → 1572, hinter
  der Bar 1623 → 1455). Zeiten an unveränderten Orten schwankten zwischen Läufen um 15–25 % (Rechner unterschiedlich
  belastet) — gegengeprüft im selben Lauf: Raucherhof, Untergeschoss, Festwiese auf oder unter dem Ausgangswert.
- [x] Prüfung `Frontend/.../__tests__/runde82.test.js` (Rezepte, Halten, Schichten, Haken, Verdrahtung; Kamerabild-Material,
  Kugel der Ärmel, Leistungs-Verdrahtung); `runde77.test.js` auf die neue Schreibweise der Kamera-Liste nachgezogen.
- [ ] Nicht geändert (zu riskant für die Ersparnis): Spiele im Spaßraum verschmelzen (Teile bewegen sich beim Spielen),
  Bühnentechnik (läuft zur Musik), Haare nur im Blick neu rechnen. Offen: Rückmeldung; Handy und schwacher Rechner
  nicht eigens geprüft.
- [x] Aufgeräumt (Nutzer: „ja nicht gebrauchtes bitte löschen“): altes Mixfenster `ui/SchichtTresen.jsx` und
  `ui/SchichtGlas.jsx` gelöscht, dazu `REGAL_SPRIT/SAFT/STUECK` aus `schicht.js` (nur das Fenster brauchte sie;
  `runde78.test.js` prüft jetzt die Art jeder Zutat). `schicht.css` bleibt ganz — der Bon nutzt alle Regeln.

## Runde 81 — Notausgang vom Saal zur Festwiese (Nutzer, 4.12.2026; gebaut 4.12.)

Nutzer: „Können wir eine kleine Hintertür links von der Billard Eisbar Tür bauen der wie eine art notausgang ist und
zum festival platz führt? maybe dafür die 2 kisten neben dem käfig entfernen“. **Lesart von mir:** Tür in der Rückwand
(z −14) hinten rechts, x 15,25–16,75 — vom Saal aus links der Anbau-Tür (x 20); nur die zwei rechten Kisten neben dem
rechten Gogo-Käfig weg (die linken bleiben); Stahltür, die beim Herangehen nach außen aufschwingt (kein Knopf).

- [x] **Wege** (`aussen.js` Seite + Server): `NOTAUSGANG`, Fläche „notausgang“ x 15,75–16,25, z −16,5 … −13,3 (überlappt
  Saal und Wiese); `amNotausgang` (Tür auf) und `notausgangKamera` (enger Gang wie `anbauKamera`). Raum-Tür in
  `raeume.js` (Saal ↔ Festwiese, Mitte 0,6 m vor der Wand). Zonen unverändert: der Streifen zwischen Haus und Zaun zählt
  zum Saal, ab z −15 die Wiese.
- [x] **Bau** (`scene/notausgang3d.js`): Zarge, Stahlblatt mit Panikstange innen und Schild „NOTAUSGANG · Bitte
  freihalten“ außen, grünes Fluchtweg-Schild über der Tür (selbstleuchtend), Lampe außen mit Lichtfleck, Plattenweg bis
  durch den Zaun. Loch in der Saalwand (`tueren`), Sockel geteilt, Außenschale in drei Stücke (`aussen3d.js`), Zaun der
  Festwiese mit Lücke und zwei Pfosten (`festwiese3d.js`). Bei offener Tür ist draußen sichtbar (wie bei den Türen vorn).
- [x] Prüfung `Backend/partykeller/__tests__/runde81.test.js` (Fläche gleich, Weg Schritt für Schritt, Wand daneben zu,
  Räume, Tür/Kamera); `festwiese.test.js` prüft die Rückwand jetzt bei x 13 statt 15 (dort ist die Tür).
- [x] Prüfstand `r81/notaus.cjs` + `vorn.cjs` (Ports 3381/5381): hin und zurück mit `_gehe`, Tür geht bei z −12,6 auf
  und draußen wieder zu, Kamera ohne Sprung (größter Schritt = Laufweg), ein zweiter Gast öffnet sie auch, „Von vorne“
  im Durchgang sauber. Keine Seitenfehler.
- [ ] Offen: Rückmeldung zur Lage und zum Aussehen; Handy nicht eigens geprüft.

## Runde 80 — Menü-Tablet umgeräumt (Nutzer, 4.12.2026; gebaut 4.12.)

Nutzer, acht Punkte: Einzelne Geräusche zugeklappt · Stimmen aus dem Sprachchat nach Ton · Stimm-Effekte direkt aufs
Tablet „wie bei dem DJ-Pult-Design, damit man es schneller umändern kann“ · „Durchsagen des DJs hören auch unter Ton als
Schalter“ · Gerät aus den Feineinstellungen nach oben zu „Dein Mikrofon“ · bei Bild „Mich von vorne“ und „Ich-Sicht /
von hinten“ komplett entfernen · Peitschen-Sound aus VIP „im Profil oben als Button (neben das Profil rechts)“ · in der
Leiste unten fehlt M fürs Menü.

- [x] **Ton** (`ui/KellerMenue.jsx`): „Einzelne Geräusche“ als Klappe in der Karte (`details.pk-m-klapp`, bei jedem
  Öffnen des Menüs zu); neue Karte „Stimmen im Sprachchat“ mit den Reglern je Person (nur bei eigenem Sprachchat an,
  sonst ein Satz) und dem Schalter „Durchsagen des DJs hören“. „Alle Stimmen“ fiel weg — ist derselbe Wert wie
  „Stimmen“ im Mischpult. **Lesart:** „auch unter Ton“ = mit umgezogen (steht nicht mehr doppelt im Sprachchat).
- [x] **Sprachchat:** Gerät + Satz „Dein Browser nennt die Mikrofone erst …“ direkt unter „Dein Mikrofon“; „Die
  anderen“ und „Stimm-Effekt“ raus; Feineinstellungen jetzt „Rauschsperre, Echo, Rauschen“.
- [x] **Stimm-Effekt auf dem Startbildschirm:** `unten` des Tablets wie der Pult-Look (Runde 76), sechs Kacheln in einer
  Reihe mit Zeichen (`EFFEKT_ICON`), VIP-Band; ohne Pass öffnet ein Klick auf einen gesperrten Effekt oder „mit
  VIP-Pass“ die App VIP. Karte 760 px breit, damit sie bei 1600×900 ohne Scrollen unter die Apps passt.
- [x] **Peitschen-Stöhnen** (`ui/StimmeAufnahme.jsx`, jetzt nur noch kompakt): Knopf rechts in der Karte „Du“
  (`pk-tg-wzeile.mit-knopf`), Vorlauf und Zeitbalken im Knopf selbst (Karte wächst nicht), daneben Anhören/Löschen;
  ohne Pass VIP-Band + Klick öffnet die App VIP. Unter 640 px eine Zeile tiefer. Aus der App VIP entfernt.
- [x] **Bild:** Ansicht-Wahl und „Mich von vorne ansehen“ weg, dafür Überschrift „Steuerung“ über der
  Mausgeschwindigkeit. In `Keller.jsx` fielen `vorn`/`setVorn` (nur das Menü setzte es) und `ansichtSetzen` weg; Mausrad,
  V und C unverändert. **Folge:** am Handy gibt es keinen Weg mehr, sich von vorn zu sehen oder die Ansicht zu wechseln
  (der Schalter war dafür da) — im Bericht genannt.
- [x] **Leiste unten** (`ui/Hotbar.jsx`): Kasten „M Menü“ ganz rechts (Zeichen Tablet). Vorher stand M nur in der
  Zeile, die bei freier Maus erscheint.
- [x] Prüfstand `r80/tablet.cjs` (Ports 3380/5380, Argument `vip`): Attrappe mit `PK_TURN_HOST`/`PK_TURN_SECRET`,
  damit Gäste das Mikrofon anmachen können; Browser mit Testmikrofon (`--use-fake-device-for-media-stream`); echte
  Aufnahme fürs Stöhnen läuft durch. Alle Prüfungen grün, keine Seitenfehler.
- [ ] Offen: Rückmeldung zur Anordnung (Effekte unter den Apps, Knopf in der Karte „Du“).

## Runde 79 — Echte Stangentänze statt im Kreis laufen (Nutzer, 4.12.2026; gebaut 4.12.)

Nutzer: „kann man die stripper besser an der stange tanzen lassen? also nicht nur das im kreis rum bewegen sondern
auch wirklich bessere stangentänze“. **Lesart von mir:** gilt für die Stripperinnen der geheimen Einsätze (Razzia,
Feuerwehr, Schwestern — die an den Stangen; die im Käfig tanzen weiter Twerk/Shuffle) **und** für Gäste an der Stange,
die denselben Kreis liefen. Eine feste Kür (automatisch), keine Wahl der Figuren — Rückmeldung offen.

- [x] **Quelle:** freie Aufnahmen von Stangentanz gibt es nicht (gesucht: CMU, Bandai Namco, UCY, Mixamo-Ersatz; nur
  Kaufpakete, z. B. Truebones „Pole Dancer“ 195 $, ein Paket auf ArtStation). Deshalb aus Posen errechnet wie die
  Rave-Tänze: `raveMoves.js buildPoseClips` (neu herausgelöst, Rave-Clips unverändert; `move.offen`: letztes Bild =
  pose(beats) statt Schleife).
- [x] **Kür** (`Partykeller/stangenTanz.js`, rein): sieben Figuren à 8 Zählzeiten — Stangenlauf, Feuerwehrmann
  (Sprung, Knie zusammen, hinuntergleiten), Rücken an der Stange (Hocke mit offenen Knien, Körperwelle), Klettern
  (Hand über Hand, Füße klemmen), kopfüber (nur Beine halten, Arme hängen), Spirale hinunter (Bein gestreckt), auf den
  Knien (Körperwellen, Haare werfen). Liefert je Zählzeit Figur, Lage der Stange in der Figur, Höhe, Winkel um die
  Stange, Griffhöhen. Tempo: mit Musik bpm/120 (ab 100 BPM) bzw. bpm/60, sonst 1 Zählzeit/s; gezählt je Figur ab dem
  Moment an der Stange (Gäste beginnen immer mit dem Stangenlauf).
- [x] **Ausrichtung:** Rücken an der Stange, Mitte kopfüber und Knien schauen zum Publikum (von der rechten Stange
  Winkel −1,2: Tanzfläche, etwas zum Eingang); die Drehungen der anderen Figuren sind so bemessen (Summe 10 ganze
  Drehungen je Kür). Linke Stange gespiegelt (`_m`-Clips, Winkel negativ). Die Stripperinnen an beiden Stangen tanzen
  gleichzeitig, also spiegelbildlich.
- [x] **Posen** (`scene/stangenMoves.js`, lädt beim ersten Tanz über `blobRig.js ladeBlobPosen`): jede Figur beginnt
  und endet im Stand an der Stange bzw. oben in der Klammer — die Clips wechseln ohne Überblenden (`fade: 0`), Test
  prüft die Gleichheit. Füße greifen dort um die Stange, wo die Kür sie hinstellt (`stangenStand` in der Pose).
- [x] **Hände** (`scene/stangenTanz3d.js greifeStange`): jedes Bild auf die echte Stange in der Höhe aus der Kür, nie
  weiter als der Arm reicht (sonst rutscht die Hand an der Stange zur Schulter); freie Hand in die Ruhelage → der Arm
  folgt der Pose. Halter ohne Schräglage (vorher 0,32 nach außen).
- [x] Prüfstand `r79/stange.cjs` (Mia rechts, Lea links, alle 100 ms gemessen; `razzia` als Argument: Stripperinnen):
  Abstand zur Stange überall Rumpf ≥ 0,60 m, Kopf ≥ 0,63 m (Kopf 0,54 m Radius); Hände 0,09 m von der Mitte; erstes
  Bauen der Bewegungen ein Bild von 60–85 ms. Prüfhaken `__pkSzene._stange(id)`.
- Tests: `Frontend/…/__tests__/runde79.test.js` (7).
- [ ] Offen: Gefühl (Tempo, ob die Figuren gefallen, ob man sie selbst wählen möchte), schwacher PC (Bau der Clips),
  Handy. Knien liest sich beim dicken Blob-Körper eher als „tief sitzen“.

## Runde 78 — Barkeeper-Schicht an der großen Bar (Nutzer, 4.12.2026; gebaut 4.12.)

Nutzer: „kannst du die barkeeper schichten umsetzen die wir in den partykeller notizen hatten?“ — in den Notizen stand
nur das Stichwort (Runde 69 gewählt und als „eigenes Spiel“ weggelassen; Vorschläge 3.12.: „2 Barkeeper-Schicht (G,
frei)“). **Ganzer Entwurf von mir** (Ablauf, Rezepte, Zahlen, Trinkgeld als Kronkorken) — Rückmeldung offen.

- [x] **Ablauf** (Server `Backend/partykeller/schicht.js`, Seite `schicht.js` mit gleichen Werten, Test vergleicht):
  An der großen Bar im Saal (nicht Bar 2/3, Eisbar, Festwiese) „Schicht übernehmen“ in der Bar-Karte, höchstens zwei.
  Nicht mit Glas in der Hand, nicht ab Rausch 4, nicht beim Verstecken. Man steht hinter dem Tresen (x 17,2…18,25,
  z −7,1…3,1); wer weiter als 3 m wegläuft oder den Saal verlässt, hat Feierabend. Der Barkeeper sitzt in der Pause
  auf dem letzten Hocker (Nr. 6).
- [x] **Gäste:** erfundene Stammgäste (Namen in `NAMEN`) setzen sich auf freie Hocker (1 Person: bis 3, 2 Personen:
  bis 5), bestellen Bier/Kurzer (öfter) und sechs Cocktails, warten 45–65 s, trinken aus und gehen; zu lange →
  „sauer“, Serie aller weg. Echte Gäste aus dem Saal: die Bar-Karte zeigt dann Cocktail-Sorten, die Bestellung wird
  ein Zettel (90 s, danach schenkt der Barkeeper selbst ein). Der Hausdrink bleibt geheim (Zettel zeigt das Bestellte,
  der Gast bekommt den Hausdrink beim Servieren).
- [x] **Mixfenster** (`ui/SchichtTresen.jsx`, `ui/SchichtGlas.jsx`, `ui/schicht.css`): Zettel mit Wartebalken
  (Tasten 1–9), Rezept mit Haken und Mengen, gezeichnetes Glas (Schichten, Grenadine sinkt, nach Shaken/Rühren eine
  Farbe, Eis, Stücke, Deko, Schaum, Strich beim Zapfen), Stationen: 6 Gläser, 2 Eis, Zapfhahn (halten), 6 Schnäpse
  und 8 Säfte (halten, cl/s in `ZUTATEN.fluss`), 3 Stücke (antippen, −), Shaken 1,4 s / Rühren 0,9 s (halten), 6 Deko.
  E/Esc schließt, Schicht läuft weiter; E am Tresen öffnet wieder. Neue Zettel bei zugeklapptem Fenster als Hinweis.
- [x] **Bewertung** (`bewerte`, gleich auf beiden Seiten): Glas 15, Eis 10, Zutaten 50 (Schnaps ±50 %, Saft ±60 %,
  Stücke genau) bzw. Zapfen 50 (±0,05 voll), Technik 10, Deko 15; Sterne ab 90/75/55/35. Mehr Schnaps = stärker
  (`mal` 0,5…1,6, Rausch × mal beim Gast). Fließtempo so, dass 0,15 s zu spät noch den Haken gibt (Test).
- [x] **Trinkgeld** in Kronkorken, neue Quelle „trinkgeld“ (`Backend/konto/kronkorken.js`, eigene Tagesgrenze 60):
  5★ 3, 4★ 2, 3★ 1, +1 schnell (in der ersten Hälfte der Wartezeit), +2 bei jeder fünften Serie ab 4★. Ohne Konto
  nur Punkte. Laden-Reiter „Kronkorken“: neuer Weg + Tageszeile. Nach 5★ bei einem Stammgast gibt es mit 12 % „einen
  für dich“ (Kurzer in die Hand). Abrechnung nach Feierabend.
- [x] **3D** (`scene/schicht3d.js` neu, `scene/barDinge.js`, Schicht-Stellen in `saalSzene.js`; zweiter Strang):
  Stammgäste kommen schräg aus dem Saal, steigen auf den Hocker, gestikulieren, trinken nach Rezept, gehen — alles aus
  Serverzeiten. Schilder als Bilder im Raum (Name + „STAMMGAST“, Bestellsatz 6 s, Getränk mit Farbpunkt, Geduldsbalken,
  danach Spruch/Sterne, „+N“ Kronkorken). Handgriffe der Schicht (shaken, gießen, zapfen mit Glas unter dem Hahn,
  rühren, Stück greifen, über den Tresen reichen; läuft 3 s bzw. Zapfen 4 s nach der letzten Meldung). Zwei
  Zapfanlagen (z −2,55 und 0,45, je Platz rechts; Lesart des Strangs), 2 Zeichenaufrufe. Barkeeper geht in der Pause
  auf Hocker 6, trinkt Bier, schaut zu. Cocktails im eigenen Glas (Longdrink, Schale, Kelch) mit Farbe aus den Zutaten.
  API: `schicht`, `schichtFx`, `schichtTut`, `anSchichtBar()`, `_schicht`.
  - Gemessen: Blick auf die Bar 241 → 379 Zeichenaufrufe mit 5 Stammgästen + Barkeeper (~27 je Gast), +1 Programm;
    neuer Gast: längste Bildpause 6–12 ms; Flächen-Prüfer an Bar/Hocker/Zapfanlagen 0.
- [x] **Anlaufzeit** (`ZEIT.anlauf` 2,5 s): Ortsmeldungen von vor dem Tresen kurz nach „an“ setzen auf den Platz
  zurück statt Feierabend (Meldung kann unterwegs gewesen sein; vom 3D-Strang gefunden).
- Prüfstände im Scratch: `r78/tresen.cjs` (ganzer Ablauf in einem Saal: Karte, Mixfenster, Sunrise für einen Gast aus
  dem Saal, Stammgast, E zu/auf, Handy-Breite, Abrechnung; 1080p ohne Scrollen), `r78/drei/` (3D).
- Tests: `Backend/partykeller/__tests__/schicht.test.js` (19), `Frontend/…/__tests__/runde78.test.js` (9).
- [ ] Offen: Gefühl beim Mixen (Tempo, Schwierigkeit), Handy mit Finger, schwacher PC; Zahlen von mir. Bekannt: Dreht
  man die eigene Figur hinter dem Tresen, liegen die Hände nicht mehr an der Zapfanlage; fängt jemand eine Schicht an,
  während der Barkeeper gerade zurückgeht, springt er wieder hinter den Tresen.

## Runde 77 — Geisterbahn-Ton, Ruckler beim Einfahren, Nebelbank auf der Tanzfläche (Nutzer, 3.12.2026; gebaut 3.12.)

Nutzer: „1. Der Sound in der Geisterbahn knirscht manchmal 2. Können wir den Nebel bei den Effekten viel höher und
dichter auf der Tanzfläche machen? also wirklich wie in echt dass dann die laser mit dem nebel so cool wirken 3. Beim
ersten einfahren hat es kurz gelagged (im ersten fahrstuhl der geisterbahn)“

- [x] **1 Knirschen** (`geisterKlang.js`). Lesart von mir: Aussetzer der Wiedergabe plus kratzige Stellen im Klang.
  Gemessen mit einer ganzen Fahrt (`playbackStats`: Aussetzer bei 141 s und 146 s im Falsch-Gang, auch auf diesem PC)
  und offline Stück für Stück (OfflineAudioContext: Rechenzeit, Knackser als Sprünge, Spitzen, Begrenzer).
  - Hall 1,5 s statt länger (Faltung war der größte feste Posten), Kontext mit `latencyHint: "playback"` (größerer
    Puffer), Vorlauf 0,3 s, Planung um `outputLatency` früher.
  - Klicken (Spinne, Staub, Fackeln) über zwei feste Rauschketten statt einer Kette je Knackser (Panner 320 → 88).
  - Fackeln knistern nach Uhrzeit statt je Bild (vorher bei 144 Bildern/s mehr als doppelt so viel).
  - Mahlstein: der ungefilterte 38-Hz-Sägezahn machte die meisten Knackser im Quetschgang (527 → 0, Tiefpass 150 Hz).
    Sprünge in Lautstärken (`setValueAtTime`) als kurze Rampen, Flattern mit Dreieck statt Rechteck.
  - Begrenzer weicher (−9 dB, Knie 8, 10:1), dafür Pegel davor 0,46 (Spitze 0,98).
  - Ergebnis: Rechenzeit offline −39 %, Knackser 623 → 73, Begrenzer greift höchstens −5,3 dB (vorher −8,4);
    ganze Fahrt in Echtzeit: 0 Aussetzer in beiden Ton-Kontexten, Latenz bis 67 ms.
- [x] **3 Ruckler** (`saalSzene.js geisterVorbereiten`, `geisterbahn3d.js innenNeu`): Das Innere entsteht beim
  Einsteigen; jetzt wird jedes neu gebaute Stück im Hintergrund übersetzt (`compileAsync` + `vorabDurchgang` mit
  Licht-Ebene, auch Unsichtbares). Einfahren ins Haus 382 → 12 ms. Zweiter Ruckler im zweiten Aufzug (285 ms) war die
  Kamera-Leinwand: Sie zeichnete das Innere in ihr Bild (eigene Programm-Fassung ohne Tonemapping) — in der Bahn
  rechnet sie nicht mehr mit, das Innere ist für sie ausgeblendet. Jetzt 6 ms.
  - [ ] Rest: einmal 73 ms in der Spinnenhöhle (95 s, keine neuen Programme, Formen, Texturen — Grafikkarte).
- [x] **2 Nebelbank** (`scene/nebelBank.js` neu, `technik.js`, `laserKaefig.js`): Der Nebelstoß legt eine Bank über
  die ganze Tanzfläche (wächst in ~9 s bis 4,6 m, hält 24 s, löst sich in 18 s auf; fliegt und kippt mit der Fläche).
  Gezeichnet als 20 Scheiben zur Kamera (ein Zeichenaufruf), Dichte aus einer 3D-Rauschtextur, Licht: schwach grau
  plus Stimmungsfarbe, von unten aus der Tanzfläche, und die Lichtkegel rechnet die Bank selbst ein. Dieselbe Dichte
  hebt Laser, Kegel und Laserkäfig dort, wo Nebel ist. Dazu Lichtfächer zwischen benachbarten Laserstrahlen
  (meine Zugabe, schwach). Aussehen in `nebelLook` (grau 0,12, stimmung 0,11, boden 0,32, sigma 0,11, faecher 0,06,
  laser 0,7, kegel 0,9) aus vier Varianten im Bild gewählt. Sparmodus: keine Bank, alter Nebel.
  - Kosten: von unten nichts messbar (6,1 ms wie ohne), auf der Empore 8,9 → 10,5 ms (die Bank deckt dort das halbe
    Bild). Flächen-Prüfer: 7 alte Reste, keiner neu.
- Prüfstände im Scratch (`r77/fahrt.cjs`, `klang_offline.cjs`, `nebel.cjs` mit `VARIANTEN`, `KAEFIG`, `LOW`);
  Test `__tests__/runde77.test.js`.

## Runde 76 — Hintern im Streamer-Modus, Pult-Look aufs Tablet, Playlist beim DJ-Wechsel, Bannkreis, Bass-Titan, Leistungs-Check (Nutzer, 3.12.2026; gebaut 3.12.)

Nutzer: „1. den dicken arsch in den streamer mode mit verstecken, 2. die farben vom dj pult als extra app oder direkt
als buttons im dj tablet hinpacken (da ist eh viel platz) 3. Das Pentagramm unter meinem Betreiber Skin ist irgendwie
mal da und mal nicht 4. Beim wechsel vom dj die übrigen lieder immer übernehmen und als aktiver dj die komplette queue
leeren können 5. Ich mag den Höllenfürst, kriegen wir noch ein genauso episch geiles ganzkörperoutfit für meinen
betreiber blob? du hast wirklich krank gekocht bei dem — Gerne auch noch mal einen kompletten performance check
durchführen“

- [x] **1 Riesen-Hintern im Streamer-Modus** (`teile.js STREAMER_OHNE` + „po“): die Szene zeichnet ihn bei niemandem,
  die Umkleide nennt ihn unter „verborgen“. Der Klaps bleibt (trägt ja die andere Person).
- [x] **2 Pult-Look** (`ui/PartyPult.jsx`, `ui/TabletGeraet.jsx` neue Eigenschaft `unten`): von den zwei Lesarten
  „direkt als Buttons“ — die vier Kacheln stehen auf dem Startbildschirm unter den Apps, nur für den, der auflegt; aus der
  App „Licht“ weg. Der VIP-Hinweis steht dort direkt darunter (in einer App sonst oben).
- [x] **3 Bannkreis „mal da, mal nicht“** — gemessen: Er lag auf Fußhöhe, und die Füße sinken in jeden höheren Boden
  (Tanzfläche, Dielen des Dachs, Wellen der Wiese bis 11 cm). Jetzt 3 cm höher und `vorDenBoden` (hoellenfuerst.js):
  beim Zeichnen 0,4 m zur Kamera gezogen. Auf Saalboden, Tanzfläche, Dach und Wiese im Bild geprüft.
- [x] **4 Playlist** (`Backend/partykeller/party.js`): beim Wechsel bleibt die ganze Playlist (vorher nur die
  Wünsche); neue Handlung `leeren` (nur der DJ, alles inklusive Wünsche und solcher, die noch aufs Okay warten; das
  laufende Lied bleibt; Hinweis „X leert die Playlist (n Lieder)“). Knopf neben „Mischen“ fragt einmal nach
  („Wirklich alle n?“, rot, 4 s).
- [x] **5 Bass-Titan** (`scene/bassTitan.js`, Platz `ganz` 2): Chrom-Mech in Türkis und Pink, der selbst die Anlage
  ist — Fugen leuchten und laufen hinauf, Visier mit LED-Augen (blinzeln, schauen umher; tanzt er zur Musik: Equalizer),
  Lautsprecher-Mund, DJ-Kopfhörer mit Mikro, Projektor mit Wappen-Hologramm, Subwoofer in der Brust (pumpt,
  Schallringe), Schulterboxen (Lichtpixel auf den Schlag), Rückengerät mit Düsen (Schub beim Gehen), Flügel aus 2 × 9
  Equalizer-Balken aus Licht (Bässe innen, Spitzenwert), Handschuhe und Stiefel mit Lichtringen, Spektrumkreis mit
  Druckwelle am Boden. Ohne Musik ruhiger Puls statt Schlag. Name und Entwurf von mir. Prüfstand: Flächen 0,
  56 Zeichenaufrufe und 17 Schattenwerfer je Figur (Höllenfürst 84 und 51).
- [x] **Leistungs-Check** (Prüfstand `leistung.cjs`: ohne Bildbremse, render() umwickelt, elf Orte, zwölf Gäste,
  Skins im Wechsel). Ergebnis siehe unten; geändert nur, was Pixel für Pixel gleich bleibt: im Raucherhof bei
  geschlossener Tür die Geisterbahn aus (`sichtOrt` → "hof", 40 Blicke 0 Bildpunkte anders).
  - Aufrufe je Bild allein (mit Kamera-Leinwand): Saal → Bühne 908–988, Saal → Eingang 618, Tanzfläche 515–645,
    Bar 403, Umkleide 1129–1300, Dach 603, Untergeschoss 151, Straße 821, Raucherhof 1912 → 1853, Festwiese 402,
    Geisterbahn 383. Zwölf gekleidete Gäste: +390 (rund 33 je Figur).
  - Bildzeit schwankt zwischen zwei Läufen um bis zu 4 ms an denselben Orten (Saal → Eingang 9,1 / 6,8 ms) — kleine
    Wirkungen sieht man nur an den Aufrufen.
  - [ ] Nicht gemacht (größerer Umbau, Aussehen müsste gleich bleiben): Raucherhof und Umkleide bleiben die teuersten
    Orte (Casino, Spaßraum und Bühnentechnik sieht man von dort teils über das Dach; feste Teile darin je Material
    zusammenlegen wie die Boxentürme am 27.11.).

## Runde 75 — Geschenk-Fenster, Streamer-Marken in der Umkleide, Ganzkörper-Skin des Betreibers (Nutzer, 3.12.2026; gebaut 3.12.)

Nutzer: „1. Bitte ein richtiges aufplopfenster den spielern geben wenn ich ihnen was von den betreiber items schenke (am
besten mit dem bild was man bekommen hat und warum in einem fenster schön mittig) 2. bitte besser markieren was in der
umkleide beim streamer mode verborgen ist und was nicht 3. Bitte erstelle einen EPISCHEN betreiber skin der komplett für
den ganzen körper ist... er sollte wirklich so krass sein dass leute direkt sehen dass man der boss ist im partykeller...
kann ruhig mythisch oder unmenschlich sein oder was du gut findest... am besten dann unter "betreiber" in der umkleide
als ganzkörperteil anziehbar“

- [x] **Geschenk-Fenster** (`ui/GeschenkKarte.jsx`, `ui/geschenke.css`): mittig, Hintergrund abgedunkelt, Szene läuft
  weiter. Meine Lesarten:
  - „das Bild“ = die eigene Figur MIT dem Stück, live: eine Kamera kreist langsam um sie (`saalSzene.js portraet`,
    Schere in einer Ecke des Spielbilds wie die Fotowand, jedes 2. Bild, im Sparmodus jedes 4.; nahe Ebene kurz vor
    der Figur; Belichtung mindestens 1,4). Beim Sternenmantel beginnt sie hinten.
  - „warum“ = ein freiwilliger Satz des Betreibers beim Schenken (Leute-App, Feld „Warum?“, höchstens 140 Zeichen,
    Server `keller.js GRUND_MAX`, Steuerzeichen raus); ohne Satz ein fester Text.
  - Dazu: was das Stück tut, ob es bleibt (Konto) oder nur heute gilt, wo man es ablegt. Selbst ergänzt: Knopf
    „Danke sagen“ (`pk:danke`, einmal je Geschenk, 10 Minuten lang, Hinweis an die Betreiber im Saal).
  - Esc, Klick daneben und „Schließen“ schließen; solange es offen ist, ist die Maus frei (`fensterOffen`).
- [x] **Streamer-Marken in der Umkleide** (`ui/PartyUmkleide.jsx`, `ui/umkleideHinweise.css`, `teile.js STREAMER_OHNE`
  — eine Liste für Szene und Umkleide): im Reiter Spaß ein Kasten mit Ein/Aus, an jedem Platz „Im Stream verborgen“
  oder „Im Stream sichtbar“ (bei laufendem Modus gefüllt), verborgene Kacheln gedämpft mit durchgestrichenem Auge,
  getragen „Trägst du, nicht zu sehen“; am Reiter ein Auge, solange der Modus läuft.
- [x] **Höllenfürst** (`scene/hoellenfuerst.js`, neuer Platz `ganz`, nur Betreiber, Reiter „Nur für dich als
  Betreiber“ als „Ganzkörper“): Dämon aus glühendem Gestein (Risse fließen aufwärts, pulsieren mit dem Schlag),
  Augenschlitze, Schlund mit Knochenzähnen und Reißzähnen, Hörner mit glühenden Spitzen, schwebende Flammenkrone,
  Wappen auf der Brust, Schulterdornen, Krallen an Händen und Füßen, große Flügel mit pumpenden Adern (öffnen sich auf
  den Schlag, im Sitzen angelegt), Schwanz mit Spitze (ein Schlauch), Bannkreis am Boden, Glutfunken. Deckt alles zu
  (`teile.js nurGanz`, `GANZ_BLEIBT`): sichtbar bleiben nur Sache in der Hand, Effekte und Abzeichen. Zufall in der
  Umkleide legt ihn ab. Das Namensschild hängt darüber 0,68 m höher (`SCHILD_GANZ`).
  Name „Höllenfürst“ von mir.
- [x] Prüfungen: `__tests__/runde75.test.js` (Seite: Platz, `nurGanz`, Skin an einer Attrappe 240 Bilder mit Sitzen,
  keine Lichter, Flächen 0, sauberes Entsorgen), `Backend/partykeller/__tests__/runde75.test.js` (Grund nur an die
  beschenkte Person, Danke-Regeln, Platz nur Betreiber). Prüfstand `r75_pruef.cjs` (3371/5371, zwei Browser):
  Skin von vorn, hinten, rundum, auf dem Dach; Flächen um die Figur 0; Bildzeit mit 9,1 ms, ohne 9,3 ms, keine neuen
  Programme; Fenster bei Mia mittig mit Bild, Grund, Dank kommt beim Betreiber an, zweites Danke abgelehnt, Esc und
  Klick daneben schließen, auf 800 × 560 scrollt es; Umkleide: Marken, Kasten, Kacheln, Ganzkörper-Hinweis, Ablegen;
  die Abzeichen-Kacheln aus Runde 74 jetzt auch im Bild geprüft.
  Im Prüfstand behoben: Name des Stücks lag hinter dem Bild (Zeilen schrumpften), Bild im Lichtkegel weiß
  (Belichtung 2,2 → 1,4), Mund sah freundlich aus (dünner Bogen → Schlund mit Zähnen), Schild zwischen den Hörnern.

## Runde 74 — Abzeichen des Betreibers, Namensschild nach dem Umziehen (Nutzer, 3.12.2026; gebaut 3.12.)

Nutzer: „1. Für mich als Betreiber ein wesentlich cooleres Abzeichen als nur "Betreiber" wie bei VIP aber in so rot oder
schatten 2. Gerade hatte ich folgenden Bug: Ich hab mein Namensschild auf Regenbogen bei Effekten aber er war normal und
nach neu ausrüsten mit normal und back to regenbogen kam er wieder“

- [x] **Abzeichen** (`ui/BetreiberAbzeichen.jsx`, `ui/betreiber.css`): Pille wie das VIP-Feld, darin ein Wappen mit Krone
  (Umriss anders als alle VIP-Stufen). Beide Lesarten von „rot oder Schatten“ gebaut, der Betreiber wählt selbst: neuer
  Platz `abzeichen` (nur Betreiber, `NUR_ADMIN` / Server `TEILE_NUR_ADMIN`) im Reiter „Nur für dich als Betreiber“ —
  ohne Wahl **Rot** (Verlauf, Glanz wandert alle 3,4 s darüber; erste Kachel heißt dort „Rot“ statt „Nichts“,
  `LEER_NAME`), 1 = **Schatten** (fast schwarz, ziehender Rauch, dunkler Hof, rot schimmernde Schrift). Am Namensschild,
  in der Liste „Leute“ und auf dem Tablet. Läuft über die Sachen, also sehen es alle sofort.
- [x] **Fehler Namensschild:** `view.leute[].teile` kommt nur mit einem vollen Saalstand. Wer sich umzieht, schickt
  `pk:status` — der Server reicht es an die anderen weiter (nicht an einen selbst) und baut keinen Saalstand. Das Schild
  las die Farbe aber aus dem Saalstand: Beim Betreten (Figur noch ohne Sachen, der Satz kommt danach) blieb es normal,
  bis zufällig ein voller Saalstand kam — beim Umziehen des Nutzers war das wohl so ein Zufall. Jetzt
  `teile.js teileFuerSchild`: eigene Sachen aus dem zuletzt geschickten Satz, fremde aus `pk:status` seit dem letzten
  Saalstand (Keller.jsx `teileNeu`, bei jedem vollen Saalstand geleert), sonst der Saalstand.
- [x] Prüfungen: `__tests__/runde74.test.js` (Seite), `Backend/partykeller/__tests__/runde74.test.js`; `plan3.test.js`
  nimmt `abzeichen` aus wie `chef`. Prüfstand (zwei Browser, getrennte Kontexte): eigenes Schild gleich nach dem
  Betreten mit Regenbogen und rotem Abzeichen; Mia sieht Rot, nach dem Wechsel sofort Schatten; keine Seitenfehler.
  Nicht im Bild geprüft: die Kacheln in der Umkleide (der Prüfstand fand den Knopf „Umziehen“ nicht).

## Runde 73 — Lukas an die Wand, Baum unter der VIP-Etage, Bällebad beim Verstecken, Kabinen geschmückt, Geisterbahn neu (Nutzer, 3.12.2026; gebaut 3.12.)

Nutzer: „1. hau den lukas links neben dart machen da dort noch platz ist damit es nicht so im raum steht 2. Der
weihnachtsbaum in der ecke neben fotobox hat jetzt einen stern der oben durch die vip etage guckt 3. Bällebad müssen wir
aufpassen für verstecken da man dort komplett untergeht 4. Karaoke Kabinen sollten auch mit festtagsschmuck sein
5. Geisterbahn: Besseres Design was auch gut reinpasst (Schriftzug sieht komisch aus, bisschen abstand zum riesenrad
(könnten es weiter nach hinten machen da es so klein), nicht die sounds und direkten designs von lights out nehmen da es
nicht passt zu unserem game -> lights out komplett raus lassen 6. Geisterbahn keine überlappenden texturen, sachen auf
dem fahrweg die nicht hingehören, bessere atmosphäe (maybe nebel), schienen besser, nicht immer anhalten da es sonst zu
einfach ist die jumpscares zu expecten und mehr mit der umgebung arbeiten (können auch screens sein mit friedhof wie beim
illusionswürfel... einfach kreativer als lights out zu kopieren und alle designs und aussehen der fahrt fixen“

- [x] **Lukas** (`lukas.js LUKAS`, Server `keller.js LUKAS` — gleich halten): an der linken Wand des Spaßraums vor der
  zweiten Dartscheibe (x −37,03 / z −3,1), Turm zur Wand, Blick mit dem Hammer zur Wand (`blick` −π/2). Gebaut wie
  vorher und als Ganzes gedreht (`lukasWelt`; Kamera, Hindernisse, Stehplatz). Sockel 4,5 cm vor der Wand, vor der
  Leuchtleiste, außerhalb der Wurfbahn der Darts und vor der Treppe. Test `runde45.test.js` rechnet Stehplatz, Wand,
  Wurfbahn nach.
- [x] **Baum** (`festtage.js`): unter der zweiten VIP-Fläche (Unterkante 3,64 m) 3,4 statt 4,4 m. Neuer Test: was im
  Saal unter Empore, Steg, Brücke oder VIP-Fläche steht, endet 10 cm unter deren Boden.
- [x] **Bällebad beim Verstecken** — meine Lesart: Versteckte können dort nicht abtauchen, sie treiben obenauf (Kopf
  sichtbar). H zeigt dann einen Hinweis und legt einen hin (`liegt` = treiben); jeder Browser zeichnet Versteckte mit
  `sitzt` im Bad als treibend (`saalSzene.js badHaltung`, `verstecken3d.js versteckt`). Außerhalb der Runde wie vorher.
- [x] **Karaoke-Kabinen** (`festtage.js` Ort `keller`, `kabinenEcke`, `kellerRechtecke`; `scene/festtage3d.js`): je
  Kabine hinten links neben dem Bildschirm ein Baum mit zwei Geschenken (Höhe nach dem Platz neben dem Bildschirm: 1,3 m
  in Kabine 1/2, 1,7 m in 3/4), Tannengirlanden über den Sofas und innen über der Tür, Birnen davor; im Oktober Kürbis,
  Kerzen, Schädel, Spinnennetze in den oberen Ecken, orange-violette Ketten. Die Ecke ist ein Hindernis (bis vor die
  Bank des Sofas). Nur aus dem Untergeschoss sichtbar (`VERBORGEN.keller`). Bildzeit in der Kabine mit und ohne Deko
  gleich (6,06 ms).
- [x] **Geisterbahn neu (5 + 6)** (zweiter Strang, im Hauptstrang übernommen). Lesarten:
  - „Lights Out komplett raus“ = kein Import, keine Datei, keine Kopie; die Mitbenutzung aus Runde 71 in
    `LightsOut/audio.js` und `media/lightsout/README.md` zurückgebaut (Lights Out wieder wie vor Runde 71, git ohne
    Änderung dort).
  - „Weiter nach hinten“ = Haus nach −z (z −58,4 … −53,0) und links vom Rad (x 12,2 … 25,8); die Felge beginnt bei
    x ≈ 30, das Gitter ums Rad bei x 32,4. Lichterbäume (`festwiese.js LICHTBAEUME`) entsprechend versetzt.
  - „Design, das reinpasst“ = Comic-Kirmes wie der Rest der Festwiese: bemalte Holzfassade mit Giebel und Türmen,
    Lauflicht, Buchstaben einzeln auf einem Bogen, ein Geist auf dem Dach, der winkt; innen eigene Figuren (Geist,
    Spinne, Gerippe, Fledermäuse), KayKit-Halloween nur als Deko.
  - „Nicht immer anhalten“ = 7 von 8 Schrecks im Rollen; drei stille Halte ohne Schreck; eine Falle (falsche
    Ausgangstür) im Stand; das Tempo wechselt zwischen Schleichen (0,3 m/s) und Rollen (1,05 m/s).
  - „Mit der Umgebung arbeiten“ = Fenstergang mit Blick auf einen Friedhof bei Gewitter (Tiefe per Parallax-Shader),
    Spiegelsaal mit Spiegelwelt, Wirbeltunnel, Spinnenhöhle, Quetschgang (Wände und Decke kommen), Gruft mit Aufzügen.
  - Dateien: `geisterbahn.js` (Ort, Strecke, `RAEUME`, `KULISSE`; Kasse/Ausstieg mit dem Server gleich),
    `scene/geisterbahn3d.js` (außen und innen, Schienen mit Profil, Schwellen und Schotter, Bodennebel),
    `scene/geisterSchreck3d.js` (Schrecks), `scene/geisterKlang.js` (CC0 aus den Partykeller-Klängen und Synthese).
- [x] **Festtags-Schmuck nach dem Umzug** (`festtage.js`, `scene/festtage3d.js`): im Oktober lag der ganze Friedhof
  auf Steg, Gleis und im Haus, im Dezember ein Schneefleck im Haus über Schacht A und ein Schneemann vor dem Steg.
  Friedhof jetzt rechts neben dem Haus (x 26,4 … 31,6, z −56,6 … −50,6), Bodennebel nur dort; Schneemann neben der
  Kasse, Schneefleck in die Ecke hinten links. Flächen außen mit beiden Festen 0.
- [x] Prüfstand (3371/5371): Lukas mit Hammer und Schlag, Hineinlaufen gesperrt; Baum von unten und von der VIP-Etage
  (kein Stern im Boden); Kabinen Dezember und Oktober, Ecke hält einen fern; Bällebad: ohne Runde Kopf 0,75 m unter der
  Oberfläche, in der Runde 1,5 m darüber, H beim Verstecken mit Hinweis; Flächen 0; keine Seitenfehler.

## Runde 72 — Musik auf 1 %, mehr Ton-Regler, lange Haare ohne feste Farbe (Nutzer, 3.12.2026; gebaut 3.12.)

Nutzer: „1. Sound der Music auch auf 1% machen lassen 2. Weitere Soundeinstellung wie das wetter z.b. 3. bei manchen
bestehenden frisuren gibts die farbe schon voreingestellt und trotzdem kann man die farbe extra einstellen (das am besten
besser machen)“

- [x] **1 %:** Die Regler des Mischpults (`ui/KellerMenue.jsx Kanal`) gingen in Schritten von 5 — jetzt alle in Schritten
  von 1 (Geräusche, Musik, Stimmen, Einzelne Geräusche, Mikrofon). Dazu `ui/PartyMusik.jsx`: Die YouTube-Lautstärke war
  `Math.round(laut × Anteil × 100)` — 1 % beim Hörer mal Regler des DJs (< 50 %) wurde 0, also still. Jetzt bleibt alles
  über 0,05 bei mindestens 1 (das Leiseste, was YouTube kann). Gehört nicht geprüft (Prüfstand ohne YouTube).
- [x] **Mehr Regler** (`toene.js TON_GRUPPEN`, sechs neue): Regen und Donner (`regen`, `donner`), Tornado und Ufo
  (`sturm`, `ufo` — im Browser erzeugt), Platschen im Pool und bei der Flut (`platsch-1/2`), Bällebad, Hüpfburg, Glocke am
  Hau den Lukas (`glocke` — erzeugt, solange glocke.ogg fehlt). `Spieleabend/sound.js`: `einzel(name)`; `probe(…, { als })`
  spielt eine Aufnahme unter einem anderen Regler (Hüpfburg und Bällebad nutzen Kissen- und Würfel-Aufnahmen, die vorher
  am Regler „Sofa …“ bzw. „Spiele“ hingen); die Regen-Schleife rechnet den Regler bei jedem Aufruf ein (wirkt sofort),
  Sturm/Ufo/Glocke beim nächsten Start; bei 0 starten sie gar nicht (exponentialRamp braucht ein Ziel > 0). „Airhockey und
  Bierpong“ heißt jetzt „Spiele: Airhockey, Kicker, Billard …“ — dasselbe Klacken spielt an allen Tischen. Der Schuss
  (Geheimnis Runde 70) bekommt bewusst keinen eigenen Regler. Test `__tests__/runde72.test.js`.
- [x] **Lange Haare:** `haare` 1–5 hießen „Lange Haare blond … pink“ (feste Farbe), daneben der Platz `haarfarbe`, der die
  Farbe überschrieb — zwei Wege zur selben Sache. Jetzt `haare` 11 „Lange Haare“ ohne Farbe (`LANGE_HAARE`, Farbe aus
  `haarFarbe`, ohne Wahl braun wie die anderen Frisuren); 1–5 stehen nicht mehr in der Auswahl (`ersetzt` in
  `ui/PartyUmkleide.jsx` und `StreamScenes/BlobTanzPage.jsx`, der Zufall nimmt sie nicht). `sauberTeile` schreibt alte
  Stände um: `haare` 1–5 → 11 mit `haarfarbe` = alte Farbe, eine schon gewählte Haarfarbe gewinnt (so sah es vorher auch
  aus). Das gilt für Browser, Konto, Outfits, andere Figuren im Saal und die Stream-Figuren (alle laufen durch
  `sauberTeile`). Server `keller.js TEILE.haare` 10 → 11; die alten Nummern lässt er durch (Browser mit altem Stand);
  gezeichnet werden sie weiter (`partyHaare.js`, auch die festen Figuren im Casino und beim Einsatz). Warum eine neue
  Nummer statt „1 = Lange Haare“: Ein gespeichertes `haare 1, haarfarbe 0` wäre sonst nicht zu unterscheiden (alt blond
  oder neu ohne Farbe).
- [x] Prüfstand: alter Stand „Lange Haare rot“ → Umkleide zeigt „Lange Haare“ + „Rot“, Figur rot; Grün färbt um, „Nichts“
  = braun; Mia mit altem Stand (`haare 3`) erscheint schwarz; 30× Zufall nie 1–5; 22 Regler, alle Schritt 1; keine
  Seitenfehler.
- [ ] Offen: Frontend und Server zusammen ausliefern (sonst setzt der alte Server „Lange Haare“ 11 auf 0). Ein noch offener
  Tab mit altem Stand zeichnet 11 nicht, bis er neu lädt.

## Runde 71 — Hüpfburg, die wirklich federt, Geisterbahn, Weihnachtsbaum aus dem Weg (Nutzer, 3.12.2026; gebaut 3.12.)

Nutzer: „1. Können wir die hüpftburg noch verbessern sodass sie wirklich bouncy ist 2. Geisterbahn mit richtig guten
jumpscares... sollte lang sein und relativ langsam (wirklich scary) 3. weihnachtsbaum links im saal bisschen
umpositionieren da er ein bisschen im weg steht“

- [x] **Hüpfburg „wirklich bouncy“ (Hauptstrang):** Vorher ein gleichförmiger Bogen von 0,85 m (`huepfHoehe` aus Zeit
  und Nummer), kein Einsinken, die Leertaste setzte einen normalen Sprung ×1,8 obendrauf, das Polster federte als
  ganzer Kasten im Mittel. Jetzt `huepfburg.js` als Federrechnung (`HUEPFEN`, `huepfStand`, `naechsteHoehe`, `katapult`,
  `einsinken`, `huepfFlug`): Schwerkraft 13 (Sprung 20 — man hängt oben länger), Grundhöhe 0,75 m, bei jeder Landung
  sinkt man ein (0,07–0,2 m, 0,14–0,24 s, je höher, desto tiefer), dann wirft es einen wieder hoch. **Leertaste =
  Schwung** statt Sprung: gehalten zählt sie nur beim Herunterkommen und im Polster (wie auf dem Trampolin; loslassen
  → klingt sofort ab), ein frischer Druck und der Handy-Knopf werden gemerkt. Nächste Höhe h·1,35+0,45 (0,75 → 1,46 →
  2,42 → 3,72 → 4,5 m, Obergrenze 4,5), ohne Taste h·0,55 bis zur Grundhöhe. **Katapult:** landet jemand aus ≥ 1,8 m
  im Umkreis von 1,8 m, fliegt man beim nächsten Absprung bis 1,8 m höher. **Salto** ab 2,6 m (abwechselnd vor und
  zurück, um die Hüfte, `holder` in „YXZ“ mitversetzt; die eigene Figur nicht in der Ich-Sicht), Stauchen beim
  Einsinken, Strecken nach Tempo, im Salto zusammengekauert. Übertragung: die eigene Seite meldet jede Höhe über der
  Grundhöhe (`pk:huepf { h }`, Server `keller.js huepf`: nur auf dem Polster samt 0,6 m Rand, alle 250 ms, höchstens
  4,5, nur echte Zahlen), die anderen rechnen dasselbe Abklingen; kommt die Meldung beim Einsinken oder kurz nach dem
  Absprung an, geht es von dort aus weiter, sonst beim nächsten Absprung. **Polster** (`scene/huepfburg3d.js`): Seiten
  als Kasten ohne Deckel/Boden, oben ein Netz (17 cm) mit Bild (Luftschläuche mit Nähten, Rauten wie vorher), das unter
  jedem Einsinkenden so tief nachgibt wie seine Füße (Gauß 0,55 m) und bei jeder Landung eine Ringwelle schlägt (bis 10
  zugleich); Eigenleuchten der Fläche 0,25 statt 0,35, sonst zeigte das Licht die Wölbung nicht. Wände kippen nach
  harten Landungen in der Nähe nach außen und zurück, Türme schwanken mit. Klang: Kissenschlag (CC0, README) tiefer und
  lauter je Höhe (`sound.huepfburg`) — eine freie Aufnahme einer echten Hüpfburg gab es nicht (Freesound unter CC0: nur
  ein Synthie-Klang; eine zweite Abfrage antwortete 429, nicht wiederholt). Tests `huepfburg.test.js` Seite (4) und
  Server (3), `runde45.test.js` angepasst. Gemessen im Prüfstand: eigene Figur mit gehaltener Taste 1,07 → 4,82 (Polster
  + 4,5) in 5 Hüpfern, 5 Meldungen, kein `pk:sprung`; losgelassen 4,79 → 2,79 → 1,64; Mia (Gast-Bot mit Meldungen) bei
  mir 1,07 → 4,82; Katapult 1,07 → 2,55; Bildzeit +0,3 ms (5,76 → 6,02 ms); `_flaechen` an der Burg 0. Lesarten von
  mir: Schwung auf der Leertaste, Höhen, Salto, Katapult, Klang.
- [x] **Weihnachtsbaum links im Saal** (`festtage.js BAUM_LINKS`): stand bei x −9,6 / z 7,8 mitten im Gang zwischen
  Säule (−12,4 / 5,4) und Fotobox/Umkleide, auf dem Weg von der Hoftür zur Tanzfläche (gut 2 m Platz). Jetzt in der
  toten Ecke links neben der Fotobox, zwischen Hoftür und Vorderwand (−17,2 / 12,0): 0,9 m zur Fotobox, gut 1 m zum
  oberen Rand der Hoftür, neben der Pflanze in der Ecke (1,9 m). Der Halloween-Baum mit Kürbissen steht am selben Platz.
  Nebenbei: Die Stangen des Gitters am linken Ende des Gehwegs stießen genau an den Sockel der Fassade (zwei Flächen in
  derselben Ebene, `_flaechen` fand sie neben dem Baum) — beginnen jetzt 2 cm davor (`aussen3d.js`). Lesart von mir:
  „bisschen umpositionieren“ = an eine Stelle, an der niemand vorbei muss, auch wenn das 8 m weiter ist.
- [x] **Geisterbahn „mit richtig guten Jumpscares … lang und relativ langsam (wirklich scary)“ (Strang G):** Auf der
  Festwiese hinter dem Club ein Spukhaus (x 18–31,6, z −45…−39,6; Fassade mit Türmen, Giebel, Mond, „EINGANG“ mit
  Geisterbild, zwei Schwingtüren), davor Gleis und Bahnsteig, rechts die Kasse. Darunter Katakomben 6 m unter der Wiese
  (bis x 54,6 / z −61,4, Decken mindestens 1,4 m unter der Wiese; nur die beiden Aufzugschächte reichen im Haus hinauf).
  Nächster Punkt der Achterbahn (Gleis samt Stützen darunter) 18 m entfernt, die unterirdischen Hallen weit weg
  (nachgerechnet, kein eigener Test). **Einstieg:** an der Kasse mit E („Geisterbahn: einsteigen“), kostenlos, für alle.
  Der Server teilt Wagen und Platz zu (`Backend/partykeller/geisterbahn.js`, `keller.js geister`, `pk:geister`): zwei pro
  Wagen, wer in den nächsten Sekunden dazukommt, sitzt daneben, der Dritte im nächsten; alle 35 s ein Wagen (sechs
  Wagen), am Ende steht man am Ausstieg (26, −36,2) neben dem Haus. Die Lage jedes Wagens folgt allein aus der Zeit
  (`geisterbahn.js fahrplan/wagenOrt`), daher gleich bei allen und auch nach Neuladen mitten in der Fahrt. **Länge
  106 m in 185 s** (Takt 188 s mit Aussteigen), 0,4–1,3 m/s, 13 Halte, die meisten im Dunkeln vor einem Schreck.
  **Ablauf:** Schwingtür A → Aufzug A hinunter (ruckt, Seile knarren, Strom flackert) → ① **Absacken** 20,8 s (der
  Aufzug fällt ein Stück, Licht aus) → Galerie: Flüstern links und rechts, die Kerzen gehen von hinten nach vorn aus,
  Halt vor einem leeren Bilderrahmen, Atem im Nacken → ② **Gestalt** 45,9 s (ein Schatten mit weißen Augen springt aus dem
  Rahmen bis 0,85 m vor einen) → Gruft: Tropfen, Klopfen im Sarg, Halt an der Bahre → ③ **Leiche** 65,2 s (setzt sich
  auf, kreischt; bleibt aufrecht sitzen, während man im Dunkeln weiterfährt) → Enge: Ratten, die Birne platzt → ④
  **Falltür** 77,2 s (etwas Fahles fällt kopfüber an der Kette bis vor die Augen, pendelt, wird hochgerissen) → Gang der
  Hände: 12 Arme greifen aus Schlitzen beider Wände → ⑤ **Packt zu** 92,5 s → Folterkammer: Schrei in der Ferne, zweimal
  Klopfen hinter der Zellentür, Licht aus → ⑥ **Tür bricht auf** 112,9 s → Puppenzimmer: 12 Puppen drehen die Köpfe
  mit, eine Spieluhr läuft ab, im Dunkeln summt jemand hinter einem → ⑦ **Gesicht** 132,2 s (Puppengesicht direkt vor
  einem) → Tunnel: Rumpeln, Hupe fern, Hupe nah, Scheinwerfer, Bremsen → ⑧ **Zug** 149,1 s (Lok rast heran, Knall,
  Blitz, dunkel) → Aufzug B bleibt auf halber Höhe stehen, Strom weg, Kratzen über einem → ⑨ **Finale** 171,4 s (die
  Gestalt springt von der Kante herab, Gesicht auf Augenhöhe) → oben, Schwingtür B, draußen. Ich-Sicht aus dem Wagen,
  die Maus schaut sich um, bei Schrecks wackelt die Kamera. Das Innere wird nur gebaut und gezeichnet, solange man selbst
  fährt (ein Teil je Bild, am Einstieg); keine neuen Lichter (Farben in den Ecken gebacken, Helligkeit je Raum).
  **Gestalten:** die Modelle aus Lights Out (watcher, hunter ×2, listener ×2), unbeleuchtet mit Glanzbild; der an der
  Kette am echten Kopf ausgerichtet (fahl erst seit der Nachbesserung unten). **Klang** (`geisterKlang.js`, eigener Ton-Kontext, räumlich über HRTF): Aufnahmen aus Lights Out
  (alle CC0: Kenney Impact Sounds/RPG Audio — Klopfen, Türen, Glas, Ketten; OpenGameArt „80 CC0 creature SFX“ von
  rubberduck — Schreie, Brüllen, Atem; „Squeaky Rat“ von qubodup; „Dripping water loop“) und dort erzeugte Akzente;
  selbst erzeugt im Browser: Spieluhr (eigene Tonfolge), Zughupe, Rumpeln, Kratzen, Kerzen-Auspusten (freie Aufnahmen
  dafür waren für automatische Abrufe gesperrt; README `public/media/lightsout` ergänzt). Jedes Geräusch hat seinen Pegel
  vor dem Begrenzer (`createAudio(…).mitPegel(k, fn)`, neu in `LightsOut/audio.js`, abwärtsverträglich), dahinter
  `PEGEL.nach` = 1,05 × Lautstärke × eigener Regler. **Regler „Geisterbahn“** in Menü → Ton → Einzelne Töne
  (`toene.js` Gruppe `geister`, Name `geisterbahn`, `einzel("geisterbahn")`). **Lesarten von mir:** „lang“ = gut drei
  Minuten; „relativ langsam“ = Schritttempo mit Halten im Dunkeln vor jedem Schreck; neun Schreckmomente (acht große +
  das Absacken als Auftakt); kostenlos für alle, zu zweit im Wagen; man hört die Bahn nur, wenn man selbst fährt; wer
  draußen steht, sieht nur Haus und Wagen. **Prüfstand** (3374/5374, kopflos, PK_DB :memory:, 5 Fahrten):
  `_flaechen` außen 0 und innen 0 (auch Ausgeblendetes, nach der Fahrt geprüft); Bildzeit Festwiese mit Blick aufs Haus
  ohne/mit Geisterbahn 6,14/6,12 ms (95 % 6,2/6,2), in der Galerie 6,05 ms (95 % 6,1); Spitzen je Schreck 0,78–0,91
  (Ziel 0,85), alles Leise höchstens 0,39, Klopfen 0,34, Hupe nah 0,37, Spieluhr 0,20 (Lauf 5); keine Seitenfehler; Ausstieg genau am Plan. Im Prüfstand gefunden und
  behoben: Klappe der Falltür verdeckte die Gestalt (jetzt an der fernen Kante), Gestalten im Sprung nur schwarze
  Flächen (weiter weg, Gesicht auf Augenhöhe, im Sprung hell), die an der Kette hing unter der Decke (Hülle zählte die
  Laterne mit; jetzt am Kopf ausgerichtet, statt des Verfolgers der listener — der zeigte kopfüber nur die Hutkrempe), Kopf des Nachbarn füllte ein Drittel des Bildes (Figuren
  sitzen 0,4 m weiter hinten, das eigene Auge 14 cm nach außen), aus Schacht A sah man von unten die Schneehaufen unter
  dem Haus (Festtagsdeko in der Geisterbahn ausgeblendet, über saalSzene, festtage3d.js unverändert), Schienen der
  Aufzugbühne lagen unten genau auf dem festen Gleis (4 cm statt 5 cm breit, 4 cm hoch), Türen/Klopfen waren so laut
  wie die Schrecks. Tests: Seite Partykeller 269/269, Server 1276/1276
  (Partykeller 348), die übrigen Seiten-Ordner einzeln grün (Website 113 samt look.test) — der Gesamtlauf der Seite hängt
  wie bekannt an `SeedRunners/gen/world/__tests__/pfad.test.js` (nicht von mir, Prozess beendet). Lint: in Partykeller,
  LightsOut, Spieleabend 0 Fehler; die 66 Fehler in `src` liegen in GardenGame, ClashRoyale, StreamTool, StreamerTools. **Offen / ungeprüft:** von einem Menschen gehört (nur Spitzen
  gemessen); Mitfahrende von außen gesehen (Sitzhaltung nach dem Versatz nur aus der Ich-Sicht geprüft); Handy und
  Sparmodus; Neuladen mitten in der Fahrt im Browser. **Server muss mit** (Frontend + Backend zusammen ausliefern).
- [x] **Geisterbahn nachgebessert (Hauptstrang, nach Sicht der Bilder aus Strang G):** (1) **Die Hand, die zupackt**, war
  ein flacher Kasten mit vier geraden, parallelen Röhren — aus dem Wagen sah man sie von der Kante, wie einen
  Gewehrlauf. `geisterSchreck3d.js armForm` neu: hagerer Unterarm als eine Röhre entlang einer Kurve (zulaufend, hinten
  mit Kugel, 25 cm in der Wand), Handteller als flaches Ei, vier gespreizte, am Knöchel überstreckte und dann gekrümmte
  Finger und ein Daumen, je ein Stück mit dunkler Kralle (Farbe je Ecke, Material mit `vertexColors`). Um den Arm
  gerollt, damit die Handfläche zum Betrachter zeigt (zupackende Hand `seite·π/2`, Hände im Gang `−s·π/2`, zum kommenden
  Wagen); die zupackende flackert mit dem Stroboskop (Faktor 0,45–1,33). (2) **Falltür:** Die Gestalt fiel 0,9 m voraus
  über der Gleismitte, die Augen sitzen aber 0,48 m daneben (Sitz 0,34 m + 14 cm) — sie hing fast 30° seitlich am
  Bildrand. Jetzt fällt sie vor dem eigenen Auge (z des Auges, auf das Loch begrenzt; jeder sieht sie vor sich), das
  Loch ist 1,2 m breit und liegt 0,75 m vor den Augen (`geisterbahn3d.js schreckLoch` x 37,4–38,1, z −60…−58,8). „Fahl“
  wirkte nicht: Der Körper ist je Ecke grau bemalt, die Materialfarbe wird damit malgenommen — die Tönung zu FAHL
  änderte nichts. Jetzt Glanzbild von oben und Farbe FAHL × 4: hell, Binde, Zähne und Krallen erkennbar. Die Klappe ist
  aus dunklen Brettern und dunkelt mit dem Licht (vorher eine helle braune Fläche wie Pappe); Kette und Knarren klingen
  aus der neuen Mitte. (3) **Knopfleiste** (Stäbe, Tänze, Hinsetzen …) im Wagen ausgeblendet, vom Einsteigen bis zum
  Ausstieg (`Keller.jsx inGeisterbahn`: aus `pk:partyfx geister`, weil der Saalstand während der Fahrt nicht neu kommt;
  nach Neuladen aus dem Saalstand; je eine Uhr bei Einstieg und Ausstieg). (4) **Tür bricht auf:** Pegelfaktor 1,4 —
  mit 1 lag sie je nach gewählter Aufnahme bei 0,64–0,78, leiser als jeder andere Schreck. Gemessen (3371/5371, zwei
  Teilfahrten, eine volle): Knopfleiste im Wagen weg und nach dem Ausstieg wieder da; `_flaechen` außen 0, innen 0,
  Enge und Hände 0; Bildzeit Festwiese ohne/mit Geisterbahn 6,09/6,14 ms (95 % 6,2), Galerie 6,05 ms; Spitzen
  0,80–0,91 (Tür 0,83), Leises höchstens 0,40; Ausstieg am Plan; keine Seitenfehler; Tests Seite 269, Server 348,
  Website 113; Lint 0. Lesart von mir: die Knopfleiste gehört in der Geisterbahn nicht ins Bild.
- [ ] Offen: von einem Menschen gehört und gefühlt (nur Spitzen gemessen), am Handy und im Sparmodus, Mitfahrende von
  außen, Neuladen mitten in der Fahrt im Browser. Frontend und Server zusammen ausliefern (`pk:huepf`, `pk:geister`,
  `Backend/partykeller/geisterbahn.js`).

## Runde 70 — Geheimnis „Polizei“, Taschenlampe beim Verstecken, Haare/Schwänze/Hüte fester (Nutzer, 3.12.2026; gebaut 3.12.)

Nutzer: „Polizei Einsatz auch als Eater Egg einbauen (man kann den Security Guard mit den Handschellen aus dem roten Raum
fesseln und dann seine Waffe entnehmen und ein mal schießen -> Polizei kommt)“ · „Beim verstecken ist die Taschenlampe
extrem beschissen und leuchtet nur wenn man vor der wand steht (in den raum rein leuchtet man nicht rein)“ · „die
schwänze, kopfbedeckungen und haare besser fixieren (die langen haare gehen oft durch den körper beim strippen“

- [x] **GEHEIMNIS „Polizei“ (nicht ins Update-Log):** Handschellen vom Gestell im roten Zimmer (VIP) → am Türsteher E
  (Fadenkreuz „Dem Türsteher Handschellen anlegen“) oder F → gefesselt: Hände hinter dem Rücken, ein Ring um jedes
  Handgelenk, Kette dazwischen; die Handschellen bleiben an ihm (zurück ans Gestell). Dann E „Pistole aus dem Holster
  nehmen“ → Pistole in der Hand (Stück 17, VIP, nie in der Auswahl, nie gemerkt: `teile.js GEHEIM_DING`/`nichtWaehlbar`).
  F = ein Schuss in die Luft: Arm hoch, Lauf nach oben, Mündungsblitz (Leuchtfarbe, kein Licht), Rauchwölkchen, Knall
  (`sound.schuss`); wer bis 12 m nah steht, zuckt (`pk:ding zucken`). Ist Platz für einen Einsatz (30 min Pause wie die
  Razzia): Hinweis an alle „Ein Schuss vor dem Club! Die Polizei ist unterwegs.“, nach 6 s derselbe Einsatz wie die
  Razzia (`einsatzGleich(room, "polizei", SCHUSS_VOR_MS)`); beim Hereinstürmen (8 s = `RAZZIA_T.sturm[0]`, im Test
  gleich gehalten) ist er frei und die Pistole weg (`pk:dingWeg`: „Die Polizei hat dir die Pistole abgenommen.“). Ohne
  Platz: Schuss ja, Polizei nein („… hat gerade woanders zu tun (noch N min)“), nach 15 s befreit er sich selbst. Ohne
  Schuss nach 2 min frei. Gefesselt: keine Kippe, kein Rauswurf, eigene Sprüche (`aussen.js SPRUECHE_GEFESSELT`),
  „Ey! Mach die sofort wieder ab!“ / „Finger weg, die gehört mir!“ mit Klick. Ein Schuss je Fesselung („Klick. Das
  Magazin ist leer.“). Holster mit Griff immer an seiner rechten Hüfte, außen am Smoking (`scene/steherGeheim.js`).
  Server `keller.js steher/schuss/tuerFessel*`, Stand für alle in `sichtFuer tuer` (erst der Stand, dann der Moment),
  Test `polizeiGeheimnis.test.js` (5). Pistole in der Hand = `uniform.js baueWaffe` (dieselbe wie bei der Polizei).
  Klang: `schuss.ogg` = die Aufnahme, die die Farm schon für die Shotgun spielt (zugeschnitten, mono, −1 dB, 1,18-fach
  schneller gespielt; Quelle dort nicht vermerkt — README). Neue Quellen waren gesperrt (OpenGameArt 403, Commons 429).
  Nebenbei behoben: Türsteher-Ziele und Kaugummi fielen im Schlüssel des Fadenkreuzes auf „pult“ — ein Wechsel zwischen
  ihnen setzte die Beschriftung nicht neu (nach dem Fesseln blieb „Handschellen anlegen“ stehen).
  Lesarten offen: „Security Guard“ = der Türsteher, nur mit Pass (die Handschellen sind VIP), Schuss in die Luft, eine
  Kugel, Zeiten 2 min / 6 s / 15 s. Wie bei jedem Polizei-Einsatz bekommen alle im Saal die Polizeimütze als Andenken
  (wer sie noch nicht hat).
- [x] **Taschenlampe (Strang T):** zwei Ursachen, gemessen (Helligkeit der Bildmitte): die Lampe reichte nicht weit
  (Stärke 46, 15 m, Abklingen 1,5 — quer über die Tanzfläche kam 1,0 von 255 an), und die Mitte des Saals nimmt kein
  Licht an (Kacheln, LED-Wand, Leuchtschriften, Neon leuchten selbst; Bühne und Pult sind Metall ohne Umgebungsbild).
  Jetzt `verstecken.js LAMPE` 36 / 28 m / Öffnung 0,42 / Rand 0,6 / Abklingen 0,6, weiter eine Lampe; ab Dunkelheit 0,8
  bekommen selbstleuchtende Flächen nur fürs Zeichnen einen matten Ersatz in gleicher Farbe (Shader schon in
  `vorbereiten()` übersetzt), Metall auf 30 % (`verstecken3d.js`). Finden 16 m (vorher 10), Server prüft 19, Orte für
  den Sucher 23, Lichtstrahl 11 m — Frontend und Server gleich (Test). Tanzfläche 1 → 21–24, Sitzecken 3 → 53, Flur
  0,3 → 31, Straße 4 → 50. **Frontend und Backend zusammen deployen** (sonst lehnt der alte Server Funde ab 13 m ab).
  Lesarten offen: Fundabstand 16 m, Leuchtschriften im Dunkeln ganz aus (vorher glommen sie schwach).
- [x] **Haare, Zopf, Schwänze, Hüte (Strang H):** Ursachen gemessen (Haarpunkte im Körper je Bild, 8 s): jeder Punkt
  wurde für sich auf kürzestem Weg aus dem Körper geschoben — fällt eine Strähne schräg hindurch (Stange, Twerk), kam ein
  Punkt auf der Gegenseite heraus, die Fläche ging quer durch den Körper (bis 0,41 tief); Brust, Arme, Beine waren kein
  Hindernis; nach einem Einsatz hingen die Haare der Stripperinnen ein Bild hinterher (Reihenfolge in `einsatz3d.js`);
  der Zopf (52°) stach durch Krempen; im Liegen hingen Haare und Schwänze bis 0,62 im Boden. Jetzt `partyHaare.js`:
  Schritt je Strähne vom vorigen Punkt aus, Hinausschieben auf dessen Seite (höchstens 35° gedreht, `ausKapsel`), Durchgang
  quer zwischen Nachbarsträhnen, Brust (nur mit Brust-Teil), Arme, Beine mit grobem Rahmen vorab, Boden im Liegen, Zopf
  unter jeder deckenden Kopfbedeckung tief im Nacken (100°); `partyRueckenTeile.js`: Katzen-/Fuchsschwanz im Liegen
  über dem Boden, zur oberen Seite. Test `haare.test.js` (4). Körper 12–44 → 0 Punkte (Stange, Twerk, Strip-Twerk, Salto,
  Whirl), Beine → 0, Brust 61 → 5–7, Arme nur weniger (Twerk 80 → 20, Spin 69 → 40–49), Liegen 0,62 → 0,10. Kosten je
  langhaariger Figur +12–17 µs (16 Figuren ≈ +0,3 ms je Bild). Gilt auch in den Stream-Szenen (`baueTeile`), dort nicht
  angesehen. Offen: Haare um die Arme (Spin, Headbang), Teufelsschwanz im Liegen (`partyTeileLaden.js`), Betten/Sofas,
  Käfig-Stripperinnen. Lesarten offen: „fixieren“ = nicht durch Körper/Hut/Boden, weiter schwingend; tiefer Zopf auch
  unter Krone und Lorbeer (nicht unter Hasenohren, Hörnern, Heiligenschein, Kopfhörern).
- [x] **Nachtrag „Bewegung reduzieren“ (Nutzer, 3.12.2026: „bei mir ist die animation von tablet nicht da und bei
  jemand anderem schon … sodass die animation immer an sind“; Windows: Barrierefreiheit → Visuelle Effekte →
  Animationseffekte):** Der Partykeller fragt `prefers-reduced-motion` nicht mehr ab — vorher bei „reduce“: App öffnete
  nur mit Blende statt Zoom, Ausschalten ohne Animation, Blitzlicht startete gedämpft, Geschenk-Karte nur eingeblendet,
  Regenbogen-Name stand still. Das Basswackeln hing nie daran (nur eigener Schalter + Schalter des DJs). Wer weniger
  will: Schalter im Menü (Blitzlicht dämpfen, Bildwackeln), der Hinweis beim ersten Betreten nennt sie. Wer früher
  automatisch gedämpft startete, behält das gespeicherte „gedämpft“, bis er „Bei mir voll zeigen“ drückt. Geprüft mit
  emulierter Einstellung: Zoom (`pk-tg-auf`) und Ausschalten laufen, keine Seitenfehler.
- Prüfstand (Scratch, eigene Ports: Hauptstrang 3371/5371, H 3372/5372, T 3373/5373): Geheimnis einmal ganz
  durchgespielt (VIP-Seite + Gast-Bot: Handschellen, Fadenkreuz-Beschriftungen, fesseln, Pistole, Schuss mit Zucken,
  Polizei nach 6 s, frei + Hand leer auf Server und im Browser nach dem Stürmen), Mündungsblitz per Bildfolge
  (`Page.startScreencast`) gesehen, `_flaechen` am gefesselten Türsteher und an der Pistole 0, keine Seitenfehler; zum
  Schluss noch einmal mit allen drei Strängen zusammen. Tests: Seite Partykeller 254, Server 339 grün, Lint ohne Befund.
- [ ] Rückmeldung offen: Lesarten des Geheimnisses (s. o.), Klang des Schusses (nicht angehört; Aufnahme der Farm, Quelle
  unbekannt — eine eigene Aufnahme als `schuss.ogg` ersetzt sie), Taschenlampe (Fundabstand 16 m, Leuchtschriften im
  Dunkeln aus), Haare (Reste an den Armen).

## Runde 69 — Wahl aus den Vorschlägen: Casino-Tiere, Pult-Looks, Fotowand, Festtagsdeko, Bällebad, Geschenke vom Betreiber (Nutzer, 3.12.2026; gebaut 3.12.)

Gewählt: Partyschiff, Barkeeper-Schicht, Geisterbahn, Bällebad, Pult-Looks (VIP), Fotowand im Eingang, „Modelle der Tiere
verbessern im Casino (Drache sieht komisch aus, Papagei hat keine Augen)“, Festtagsdeko („kompletten Dezember
Weihnachtsdeko, Schnee; kompletten Oktober Halloween-Deko“), „als Admin bestimmten Leuten ein ganz spezielles Item geben,
das es sonst gar nicht zu kriegen gibt … extrem cool und einzigartig + auffallen“. Dazu: „Du kannst auch erst mal nur
die kleinen machen und sowas wie Partyschiff und Geisterbahn weglassen.“

- [ ] **Weggelassen (groß, später):** Partyschiff, Geisterbahn, Barkeeper-Schicht (meine Wahl: auch die Schicht ist ein
  eigenes Spiel mit Rezepten, Bestellungen und Trinkgeld — nicht klein). Geisterbahn: Runde 71/73; Schicht: Runde 78.
- [x] Casino-Tiere: Papagei neu (die Augen hingen an der äußeren Gruppe auf Fußhöhe — darum „keine Augen“): roter Körper,
  Flügel mit Farbverlauf gelb→grün→blau, weiße Gesichtsflecken, Augen mit Glanzpunkt, Ober- und kleiner Unterschnabel,
  Schwanzfedern, Krallen. Drache neu: Bauch mit Streifen in einer Form, Schenkel, Krallen, Rückenzacken, großer Kopf mit
  Schnauze, Nasenlöchern, Lächeln, goldene Augen mit Schlitzpupille, Hörner, Ohrflossen, waagrechte Flügel mit
  gezacktem Rand und Knochen, Schwanz als ein Stück (`createSchlauch`) mit Spitze. Beide blinzeln (`blinzeln`).
  Hilfen `bunt` (Kugel mit Farbverlauf) und `aufHaut` (Teil auf der Haut einer gestauchten Kugel). Geprüft auf einer
  Probeseite und im Spiel auf der Schulter (vorn, Seite, hinten).
- [x] Pult-Looks (VIP): Gold, Holz, Neon im Tablet (App „Licht“, Kacheln mit VIP-Band; in der schmalen Knopfleiste
  deckten die Bänder die Namen zu). Server `party.js pultlook`: nur der DJ, ohne Pass nur „standard“; jeder neue DJ
  beginnt beim normalen Pult, ohne DJ steht das normale da. Die Wahl merkt sich der Browser (`prefs.js`) und schickt sie
  beim nächsten Auflegen selbst (Keller.jsx). 3D (`technik.js PULT_STOFF`): eigene Materialien für Korpus und Platte
  (die alten trugen auch Boxentürme), Gold halb metallisch mit Eigenleuchten (ohne Umgebungsbild wäre Metall schwarz),
  Holz mit Poly-Haven-Maserung `wood_table_001` (erst beim Wählen geladen, leuchtet leicht mit der eigenen Maserung —
  sonst fast schwarz vor der Bühne), Neon schwarz mit Leuchtröhren an Ecken und Kanten in wechselnden Farben. Leiste je
  Look. Gefunden im Prüfstand: `lies()` in prefs.js gibt nur Objekte zurück — der gemerkte Text fiel auf „standard“.
- [x] Fotowand im Eingang (frei): rechts neben der Tür zwischen VIP-Plakat und Konzertplakat (die zwei mittleren
  Konzertplakate sind dafür weg; links der Tür hängt die Tafel fürs Verstecken — dort lag sie zuerst, im Prüfstand
  gefunden). Kork mit sieben Plätzen, neuester links, Nadel und „von Name“, freie Plätze gestrichelt. **Über den Server
  geht kein Bild** (ein geschicktes Bild ließe sich nicht prüfen): Wer in der Kabine auslöst, meldet `pk:foto`; der
  Server prüft die Kabine (`FOTO_KABINE` wie `fotobox.js`) und einmal je Ablauf, alle anderen machen dieselben vier
  Bilder aus der Kamera der Box mit der eigenen Szene (`saalSzene.js fremdSchritt`: in eine Ecke des Spielbilds, vor
  dem Hauptbild, sofort in den Streifen kopiert — keine neuen Programm-Varianten). Folge: Wer später kommt, sieht die
  Streifen erst ab da.
- [x] Bällebad (Strang B, frei): im Hof vorn rechts (x −27,1…−21,7, z 14,0…18,8, Kissenrand 0,5 m; der Spaßraum ist
  nur mit Pass offen). Einsinken rechnet jeder Browser aus Ort + Haltung (`baellebad.js badSoll`), Server unverändert;
  H = abtauchen („sitzt“), noch einmal H = obenauf treiben („liegt“), Leertaste = heraus mit Spritzern, Kopfbälle nach
  dem Auftauchen, halbes Tempo. Bälle: ein InstancedMesh (620, Sparmodus 300, + 54 fliegende), weichen aus, Welle vor
  jedem; ruht, wenn keiner drin ist. Kamera bleibt über den Bällen. Gemessen +3 Zeichenaufrufe, +59 Tsd. Dreiecke, am
  Bad ~0,5 ms. Klang: zuerst erzeugt — im Hauptstrang auf die CC0-Aufnahmen Würfelwurf/-schütteln + Kissen umgestellt.
  Entscheidungen des Strangs (Rückmeldung offen): Rand begehbar, keine Rutsche ins Bad, Bälle 9 cm (größer als echt).
  Ungeprüft: Kopfbälle unter einem Hut, Sparmodus/Handy, Hinweis beim ersten Mal im Bild.
- [x] Geschenke vom Betreiber (Strang C): Sternenmantel (Umhang mit Nebel, Sternen, Goldsaum, Sternenstaub beim Gehen;
  ersetzt Rücken- und Flügelstücke), Planetenring (schräger Ring mit Lücke und drei Monden mit Schweif), Goldene
  Schallplatte (dreht hinter dem Kopf, Strahlenkranz, aufsteigende Noten); Platz „geschenk“, alle leuchten selbst.
  Nur der Betreiber schenkt über „Leute“ → „Geschenk“ (Server prüft, nie der Browser). Mit Konto in partykeller.db
  (`geschenke.js`), ohne Konto nur für den Abend (Hinweis an beide). Beim Schenken Lichtkegel, Konfetti, Jubel, Meldung
  für alle; die beschenkte Person sieht eine Karte und trägt es sofort. Zurücknehmen mit zweitem Klick, ohne Meldung im
  Saal, für alle Figuren des Kontos. Nicht im Laden, nicht im Pass. Nummern an drei Stellen gleich: geschenke.js,
  keller.js TEILE_GESCHENK, teile.js GESCHENKE (Test). Im Hauptstrang nachgebessert: der Server schickt erst den Stand,
  dann den Moment (sonst filterte der Browser der Person das Stück zuerst weg — beim Betreiber ein paar Sekunden ohne).
  Lesarten offen: Auswahl und Aussehen der Stücke, Auto-Anziehen, Kartentext in Ich-Form („Ich verschenke es nur an
  Leute, die mir im Partykeller positiv auffallen.“), Mantel ersetzt Rücken/Flügel. Ungeprüft: Karte am Handy,
  Sparmodus, viele Träger gleichzeitig.
- [x] Festtagsdeko (Strang A): Fest nach dem Kalender in deutscher Zeit aus der Serverzeit (`festtage.js festtagBei`:
  ganzer Dezember Weihnachten, ganzer Oktober Halloween), sonst wird nichts geladen. Weihnachten: Kenney Holiday Kit 2.0
  (CC0, `public/media/partykeller/festtage/weihnachten.glb` + Lizenz), Halloween: das KayKit-Modell der Stream-Szenen
  (nur gelesen). Bau `scene/festtage3d.js`: je Ort ein Mesh, keine Lichter, Hindernisse aus `r`. Orte Saal, Straße,
  Hof (nicht im Bällebad), Dachterrasse, Festwiese (Dezember: 7-m-Tanne auf dem Platz, Rentierschlitten; Oktober:
  Riesenkürbis, Friedhof mit Nebel hinten links). Im Dezember Schnee statt Regen, kein Gewitter (`festWetter`, Schnee in
  `wetter3d.js`), Schneedecken auf Buden, Haltestelle, Laden. Gemessen +8…18 Zeichenaufrufe je Ansicht, Bildzeit gleich.
  Im Hauptstrang nachgebessert: der Straßenbaum stand am Bordstein rechts der Tür (x 6,5) — vor dem Laden blieben 0,8 m
  Durchgang auf dem Weg zur Festwiese, die Kamera fuhr durch die Zweige. Jetzt links neben der Haltestelle (x −17,3,
  Sackgasse), im Oktober der tote Baum mit Kürbissen ebenso; ein Schneehaufen dort ist weg.
  Lesarten offen: Auswahl und Lage der Deko, Dauerschnee (Boden bleibt grün, Schnee nur als Haufen und auf Dächern),
  kein Regen im Dezember. Ungeprüft: Monatswechsel um Mitternacht nur im Test, Sparmodus/Handy, „Dach auf“ und Abfahrt,
  keine Winter-/Grusel-Klänge.
- Prüfstand (Scratch, 3371/5371, eigene Attrappe lässt Schultertiere ohne Casino-Kauf zu): Tablet als VIP-DJ, alle
  vier Looks am Server und im Bild, Gast ohne Pass abgelehnt, gemerkter Look kommt beim Wiederantreten; fremder,
  eigener und weiterer Streifen an der Wand, außerhalb der Kabine abgelehnt; `_flaechen` am Pult (Neon) und an der Wand
  0; keine Seitenfehler. Zum Schluss alle Stränge zusammen: Dezember und Oktober erzwungen und zurück zum Kalender
  (Dezember), Straßenbaum links, Weg vor dem Laden frei, Bällebad mit Hofdeko, Geschenk eines Admin-Bots an einen Gast
  und an die Seite (Karte erscheint) — `_flaechen` an Straßenbaum (Dez./Okt.), Fotowand mit Deko, Bad 0; keine
  Seitenfehler. Tests: Seite Partykeller 249, Website 113, Server 333 grün.
- [ ] Rückmeldung offen: Lesart Fotowand (nur ab dem eigenen Dazukommen, automatisch ohne Nachfrage), Platz rechts der
  Tür statt zweier Plakate, Farben der Looks, Drache im dunklen Club recht dunkel, Festtagsdeko (Auswahl, Lage,
  Dauerschnee), Bällebad (Rand, Ballgröße), Geschenke (Stücke, Kartentext).

## Vorschläge 3.12.2026 (Nutzer: „ganz viele langzeit kreative Ideen, die wir noch gar nicht hatten … auch kurze, mit VIP oder nicht“ — Wahl offen, nicht von selbst bauen)

Abgeglichen mit allen früheren Listen (23./26./27./30.11., Ideen für oben in Runde 12) und dem Gebauten. Nummern wie
dem Nutzer gegeben, K/M/G wie oben, frei/VIP. **Große Vorhaben:** 1 Partyschiff (G, frei; Oberdeck VIP) · 2
Barkeeper-Schicht (G, frei) · 3 Plattenladen mit veröffentlichten DJ-Sets (G, frei; eigene Kiste VIP) · 4
Tanz-Baukasten (G, frei 2 Plätze, VIP 10) · 5 Live-Band-Ecke (G, frei; goldene Instrumente VIP) · 6
Fortsetzungsgeschichte in Wochen-Kapiteln (G, frei) · 7 gemeinsamer Umbau mit Kronkorken-Spendenbox (G, frei) · 8
Nachbarclub an derselben Straße (G, frei). **Orte:** 9 Geisterbahn · 10 Kettenkarussell · 11 Spiegelkabinett · 12
Autokino · 13 Bungee-Kran (alle frei) · 14 Sauna mit Aufguss im Takt (VIP) · 15 Bällebad · 16 Kletterwand zum Dach ·
17 Backstage mit Bändchen vom DJ (frei mit Bändchen, VIP immer) · 18 Skybar im Hochhaus gegenüber (VIP) · 19
WG-Afterparty (frei). **Spiele:** 20 Flunkyball · 21 Shot-Ski · 22 Musikquiz mit Buzzer · 23 Tanzmatte · 24 Wer bin
ich? · 25 Fangen · 26 Schnick-Schnack-Schnuck · 27 Laser-Tag · 28 Wasserpistolen · 29 Tauziehen · 30 Dosenwerfen +
Losbude (Gratis-Lose, keine Kronkorken) · 31 Einkaufswagen-Rennen · 32 Wasserbomben vom Dach (alle frei). **DJ:** 33
Back-to-back · 34 Licht- und Bildtechniker als zweite Rolle · 35 Kameramann für die Leinwand · 36 Telefonzelle für
Wünsche (Sprachnachricht VIP) · 37 Scratchen · 38 Pult-Looks (VIP). **Zusammen:** 39 Tischtelefone + Rohrpost · 40 auf
die Schultern nehmen · 41 Crews am Konto (Fahne VIP) · 42 Geburtstag · 43 Junggesellenabschied · 44 Mottonacht mit
Dresscode (Gala VIP) · 45 Fotowand im Eingang · 46 Abend-Zettel als Ergebnisbild. **Bar:** 47 Pizzabote · 48 Späti ·
49 eigene Cocktails (dauerhaft VIP) · 50 Flaschenservice mit Sektpyramide (VIP). **Figur:** 51 Haustier am Konto · 52
Einlaufmusik (VIP) · 53 roter Teppich + Paparazzi (VIP) · 54 Lebkuchenherz mit eigenem Text. **Events/Unterwegs:** 55
Polarlicht · 56 erfundener Star mit Bodyguards (Betreiber/VIP) · 57 Flashmob · 58 Straßenmusiker · 59 E-Roller · 60
Limousine zur Festwiese (VIP). **Stream:** 61 Zuschauer tanzen als Blobs auf einer Tribüne mit (`!party`).
**Geheimnisse:** 62 Speakeasy hinter der Kühlschranktür im Döner · 63 Streunende Katze auf dem Dach · 64 Morse-Licht im
Hochhaus öffnet eine Tür. Dazu erinnert: Feiertags-Modi (Weihnachten/Silvester) standen schon am 27.11. auf der Liste.

## Runde 68 — Streamer-Modus verdeckt den Saal, Festwiese: Kamerabild, Tanzfläche, Absperrung, Deko (Nutzer, 3.12.2026; gebaut 3.12.)

- [x] „Im Streamer-Modus sollte der Code der Lobby hidden sein (auch der Invite-Link)“: Kopf des Tablets, Widget und
  Handy-Leiste zeigen `•••••`, das Einladungsfeld „Verdeckt (Streamer-Modus)“ (Kopieren geht weiter). Die Adresszeile
  zeigt `/partykeller/stream` statt des Codes (`prefs.js STREAM_PFAD`); der echte Code steht nur im Tab
  (`sessionStorage`, `verdeckterCode`), damit Neuladen in denselben Saal führt. Aus → Code wieder in der Adresse.
  Geht Kopieren nicht, steht der Link im Streamer-Modus **nicht** im Hinweis. Info-Seite beide Sprachen.
- [x] „Beim Screen auf der Festwiese die Kamera vom DJ abbilden“ — meine Lesart: der Bildschirm zwischen den Boxen
  zeigt das Bild der Kamera-Leinwand (dieselbe, die der DJ am Pult steuert: Auto/DJ/Menge/Drohne), darunter ein Band
  mit Lied und DJ (`technik.js bandTex`). Ohne Kamera (Sparmodus, vor dem ersten Bild) wie bisher die Infotafel.
  `kameraSchritt` läuft jetzt auch draußen, aber nur, wenn man den Bildschirm sieht (`wiese.kameraImBild`), und draußen
  höchstens 12 Bilder/s (gemessen: 24/s kosteten vor dem Bildschirm ~5 ms je Bild, 12/s ~2,3 ms).
- [x] „Die Tanzfläche vor den Boxen sollte besser sein (Musik wird schnell leiser und ist nicht so laut wie drin)“:
  LED-Kacheln im Takt (`WIESE_TANZ`, 10 × 8, vier Muster), auf der Fläche und bis zur Bühne Lautstärke wie im Saal,
  bis gut 30 m langsam weicher Abfall (`WIESE_LAUT`; vorher 0,8 an den Boxen, nach 28 m Straße). Den Klang selbst
  (dumpfer draußen) kann die Seite bei YouTube nicht ändern — nur die Lautstärke.
- [x] „Den einen Tisch vor dem Dönerladen entfernen, der im Weg ist zur Festwiese“ — meine Lesart: der Stehtisch
  mitten auf dem Gehweg (x 13,8); der direkt an der Bude bleibt.
- [x] „Das Riesenrad besser absperren“: Absperrgitter rundum (`RAD_ZAUN`), offen nur am Tor; vom Tor ein Gang bis zur
  Treppe. Laufproben: man kommt seitlich und hinten nicht mehr hinein.
- [x] „Die Festwiese ein bisschen mehr dekorieren“ (Auswahl von mir): Strohballen an der Tanzfläche und den
  Feuerkörben, drei Feuerkörbe mit Flammen, fünf Lichterbäume am hinteren Zaun, drei Dixi-Klos, Ballonwagen, vier
  Wimpelketten (Bühne, Riesenrad), Trampelpfade. Alles hat Hindernisse; `_flaechen` an allen neuen Stellen 0.
- Prüfstand (Scratch, 3371/5371): Bilder von Bühne, Tanzfläche, Riesenrad, Deko, Döner; Streamer-Modus mit Neuladen und
  Ausschalten; keine Seitenfehler. `dreh.cjs` liest den Code jetzt aus `__pkView()` (Adresse ist im Streamer-Modus
  verdeckt). Tests: Seite Partykeller 226, Website 113, Server 319 grün.
- [ ] Rückmeldung offen: Lesart Kamerabild (statt eigener Kamera nur auf den DJ), welcher Tisch, Auswahl der Deko,
  Lautstärke nach Gehör (nur gerechnet, nicht angehört).

## Runde 67 — Würfel und Spaßteile nur mit VIP-Pass (Nutzer, 2.12.2026; gebaut 2.12.)

- [x] „Folgende Sachen noch VIP machen: Illusionswürfel, anklebbarer Pimmel, Brüste (beide) und das Pimmelkostüm“.
  Server `keller.js`: `TEILE_AB_VIP` + `brust: 1, unten: 1, kostuem: 1` (ganzer Platz; `sauberTeile` nimmt sie jedem ohne
  Pass ab, auch Gespeichertes); `wuerfel()`: Schließen nur VIP-DJ, Betreiber, Pass — Welt wählen und öffnen weiter der
  DJ am Pult (meine Wahl: wer das Pult von einem VIP übernimmt, steckt nicht im Würfel fest). Seite: `teile.js AB_VIP`
  gleich, `vipStueckZahl()`; Tablet-Feld Würfel `vip: true` (Band, Schloss, Hinweis).
- [x] Listen des Passes (`billingApi.js VIP_INCLUDES` DE/EN → Kauf-Dialog, Menü, AGB) und Plakate im Saal: DJ-Zeile jetzt
  vollständig (Würfel, Keller, Achterbahn, Kippboden, Tornado, Flut, Gewitter, Überladung — die vier mittleren waren
  schon VIP, fehlten aber in der Liste); „13 VIP-Stücke“ inkl. Ledermaske (fehlte bisher ebenfalls). Rechtsstand auf
  2.12.2026 (`config/legal.js`, beide Sprachen).
- Stange, Razzia-Stripper und Schwestern tragen ihre Brüste weiter als festes Kostüm (nicht gewählt, nicht gesperrt).
- Tests: Frontend `vip67.test.js` (Seite = Server, Server nimmt ab, Listen/Plakat nennen Zahl und Würfel, Tablet-Band),
  Backend wuerfel/plan3/vip angepasst. Server 319, Seite 345 grün; Prüfstand als Gast und VIP angesehen.

## Runde 66b — 403 beim Neuladen von /partykeller (Nutzer, 2.12.2026; behoben 2.12.)

- [x] „Wenn ich die Seite reloade (/partykeller), geht er auf /partykeller/ und dann kommt 403 Forbidden nginx“. Ursache:
  Seit Runde 61 ist `/partykeller/info` vorgerendert → `dist/partykeller/` ist ein Ordner ohne index.html; die
  nginx-Regel für vorgerenderte Ordner (`if (-f $request_filename/index.html)`, Backend/deploy/nginx-og.md) greift nicht,
  `try_files … $uri/ …` hängt den Schrägstrich an und verweigert das Verzeichnis. Live seit dem Deploy von Runde 61.
- [x] Fix im Build, ohne nginx anzufassen: `/partykeller` wird selbst vorgerendert — prerender.js setzt
  `window.__vorrendern`, routes.jsx zeigt dann `ui/StartVorschau.jsx` (Startbildschirm ohne 3D/Server, SEO aus
  `seo.js KELLER_SEO`). Der echte Startbildschirm zeigt ohne Saal-Code von Anfang an die Gästeliste (kein kurzes
  „Einlass“) — die vorgerenderte Datei und das geladene Spiel sehen gleich aus. Link-Vorschauen bekommen für /partykeller
  jetzt die Angaben aus dieser Datei.
- [x] Wächter in prerender.js: Ist eine Unterseite vorgerendert, die Elternadresse aber nicht (außer `OHNE_SEITE`:
  /tutorial), scheitert der Build. Test `partykellerInfo.test.js` prüft Link und Vorrendern von /partykeller.
- Geprüft: Build + Vorrendern in den Scratch (ohne Live-Daten) → `partykeller/index.html` mit Titel/Canonical
  „/partykeller“, Startbildschirm ohne JS lesbar; mit JS kein „Einlass“-Bild, 0 Seitenfehler; 355 Tests grün. Gegen das
  echte nginx erst nach dem Deploy prüfbar. Wer den alten 301 im Browser zwischengespeichert hat, landet auf
  /partykeller/ — das liefert nginx jetzt ebenfalls aus (Ordner mit index.html).

## Runde 66 — Eingang: Gästeliste statt Standbild, Club lädt verdeckt (Nutzer, 2.12.2026; gebaut 2.12.)

- [x] „Beim ersten Laden und der Server-Auswahl ein anderes Bild als das Standbild vom Spawn, aber trotzdem die Map laden
  — beim Reloaden sieht man kurz eine Fehltextur … eigener Screen mit Auswahl der Server, bitte etwas Cooles“:
  `ui/StartSchirm.jsx` + `ui/startSchirm.css` deckt das Spielbild ganz ab. Idee „Clubeingang“: Neon-Schriftzug (SVG-Text
  in drei Strichen: Schein, Röhre, Kern), Gästeliste mit Eintrittskarten (Gastgeber „Bei X“, Lied/DJ, 16 Plätze als
  Punkte, Pegel nur bei Musik, Abriss mit Kerben, „Rein“), rechts „Eigener Keller“ (Name für die Liste — speichert nur
  lokal, der Saal bekommt ihn beim Betreten; Offen | Nur mit Link; „Aufschließen“), unten der echte Ladestand. Einlass:
  „Bei X · n Leute drin“ + Ladebalken; Fehler (fehlt/voll/raus/fehler) im selben Bild. Neon der Ecken aus tabletLook.js.
- [x] Szene meldet den Aufbau: `opts.onAufbau({ anteil, schritt: licht|bilder|teile, fertig })` aus saalSzene.js
  (compileAsync → Texturen → Teile, `vorabLaden`); ohne compileAsync oder bei Fehler geht es trotzdem weiter. Keller.jsx:
  `tuer` zu|geht|offen — offen erst bei status „da“ UND fertig (450 ms Ausblenden), Sicherung nach 25 s; solange zu, nimmt
  der Saal keine Tasten an, und die Musik-Frage kommt erst danach. Kurze Trennung lässt die Tür offen.
- Gemessen (Prüfstand, Wächter je Bild): 0 Bilder, in denen das Spielbild vor „fertig“ frei lag — beim ersten Betreten
  und beim Neuladen mit Code. Vorab-Laden ~1 s auf dem Prüf-PC.
- Mitgezogen: `Frontend/scripts/partykellerVideos/dreh.cjs` klickt jetzt „Nur mit Link“ UND „Aufschließen“. Die alten
  Styles `.pk-start`, `.pk-lobbys` in theme.css sind unbenutzt. Meine Wahl (Rückmeldung offen): Konzept, Texte, „Bei X“,
  Pegel-Bewegung auch bei „Bewegung reduzieren“ (ruhig, kein Blinken). Ungeprüft: echter langsamer Rechner/Handy.

## Runde 65 — Tablet: Neon-Startbildschirme, Statusleiste, Ausschalter, App „DJ“, Tablet in der Hand (Nutzer, 2.12.2026; gebaut 2.12.)

- [x] Startbildschirm „schlichter dunkler Hintergrund mit Neonwellen oder Neonkreisen in der Ecke, DJ-Tablet und Menü
  unterscheiden“: `tabletLook.js` (rein: `tabletHintergrund`, `svgPfad`, `maleHintergrund`) — Menü Blauschwarz mit vier
  Wellen unten links (Pink/Türkis), Pult Schwarz mit Plattenrillen oben rechts (Orange/Pink); Neon = breite blasse +
  schmale satte Linie, kein Weichzeichner. SVG in `ui/TabletGeraet.jsx` (`preserveAspectRatio` an der Ecke verankert).
  Das Clubbild aus Runde 64 ist weg.
- [x] Statusleiste: Mobilfunk 0–4 Balken + Netzname (`szene.netzBalken()`: draußen/Dach 4, Saal 3, Empore/VIP/Eisbar 2,
  Untergeschoss 1; Keller.jsx reicht `balken` an beide Tablets), ausgedachter Akku (`useAkku(art)`: Menü 58–96 % und
  −1 % je 3 min bis 9 %, Pult „am Kabel“ +1 % je 40 s; je Sitzung in sessionStorage `partykeller.akku.*`) — der echte
  Akku aus Runde 64 ist raus (Nutzer wollte eine ausgedachte Zahl). Ausschalter rot umrandet rechts (auch die Taste am
  Rand): Bild geht in 260 ms aus, dann zu; bei „Bewegung reduzieren“ sofort. Das Kreuz am Handy ist dadurch ersetzt; am
  Handy fallen „5G“ und das Wort „Saal“ weg (der Name hatte nur noch einen Buchstaben).
- [x] App „DJ“ im Menü (`ui/DjApp.jsx`, Farbe #e8ff5a): wer auflegt, Lied, Schnitt; Pult frei → „Als DJ anmelden“
  (Server stellt einen ans Pult, auch von der Festwiese — geprüft); Schlange anstellen/gehen + Liste; Abstimmen
  (`DjAbstimmung`, aus „Leute“ hierher umgezogen); Sterne. Wer auflegt: „Pult-Tablet öffnen“. Marke an der App: „du“
  bzw. „#Stelle“. Eigene Sterne liegen jetzt in Keller.jsx (`meineSterne`, `bewerte`) und gelten in Pult und Menü.
  Lieder vormerken bleibt am Pult (Favoriten). Server unverändert (bindet die Aktionen an keinen Ort).
- [x] Tablet in der Hand: Schirm zeigt den Menü-Startbildschirm (`maleHandTablet`, ein Canvas für alle Figuren, jede
  Minute mit Uhrzeit neu; Form/Material geteilt, `entsorge` löst das Tablet vorher ab). `MENUE_APP_FARBEN` in
  tabletLook.js mit `REITER` in KellerMenue.jsx gleich halten. Von schräg oben geprüft (eigene Kamera über
  `_renderer`/`_scene`); im Spiel sieht man den Schirm nur von schräg oben — er ist zur Figur gekippt.
- Schluss: eslint sauber, Frontend 223 Tests, Build ohne Fehler, Prüfläufe 0 Seitenfehler. Meine Wahl (Rückmeldung
  offen): Farben/Formen des Neons, Balken je Ort, Akku-Verlauf, Farbe der DJ-App, Abstimmen nicht mehr in „Leute“.

## Runde 64 — Plakat am Aufzug, Tablet als Gerät mit Apps (Nutzer, 2.12.2026; gebaut 2.12.)

- [x] „Neben dem Fahrstuhl geht das VIP-Plakat in den Fahrstuhl rein (im Saal)“: rechtes VIP-Plakat hing bei z 10,0…11,5,
  der Schacht (seit Runde 60) beginnt bei z 11,28 → jetzt mittig zwischen Klo-Tür und Schacht, aus `KLO.tuer.z1` und
  `schachtRechteck(0).z0` gerechnet (`scene/saal.js`). Die Pflanze bei x 17,6 / z 10,7 stand genau davor und ist weg (kein
  Platz daneben: Treppe, Schacht, Weg zum Aufzug) — meine Wahl, Rückmeldung offen. Flächen-Prüfer 0.
- [x] „Tablet cooler, wirklich wie ein Tablet, maybe mit Apps“ (Fork): `ui/TabletGeraet.jsx` + `ui/tabletGeraet.css` für
  DJ-Tablet und M-Menü — Gehäuse mit Blende, Kamera-Punkt, Taste rechts (schließt); Statusleiste mit Uhr, WLAN =
  Verbindung zum Saal (`verbunden` aus Keller.jsx), Akku nur mit echten Werten; Startbildschirm mit Clubbild
  (`/media/previews/partykeller.webp`, 70 % dunkler), Widget („Läuft gerade“ bzw. „Du“) und App-Symbolen mit Abzeichen;
  offene App mit „‹“, Dock aller Apps, Home-Leiste. Streamer-Modus links im Menü-Dock, „Pult freigeben“ rechts im DJ-Dock,
  Feedback als App. Erstes Öffnen je Sitzung = Startbildschirm, danach letzte App (`partykeller.tablet.pult`,
  `partykeller.menue` mit „home“). Kein „Weiter“-Knopf mehr am Desktop (Taste am Rand, Esc, M, Klick daneben); am Handy
  Vollbild mit Kreuz. Tablets etwas höher (DJ 770, Menü 700 px). Entscheidungen des Strangs (Rückmeldung offen):
  App-Farben, dunkle Zeichen auf hellen App-Farben, Dock auf dem Startbildschirm nur mit den Schaltern. Ungeprüft: echte
  Zeigersperre, Akku, WLAN bei echtem Abriss, Events-App mit Pass, echtes Handy. Idee, nicht gebaut: Startbildschirm als
  Bild auf dem Tablet in der Hand der Figur. Sicherung der alten Dateien im Scratch (`strang-tablet/*.vorher.jsx`, geht
  mit der Sitzung verloren).
- Schluss: eslint sauber, Frontend 223 Tests, Build (aus PowerShell) ohne Fehler.

## Runde 63 — VIP-Band (Nutzer, 2.12.2026; gebaut 2.12.)

- [x] „Bei Sachen, die nur für VIP sind, ein kleines VIP-Abzeichen oder Band dran — Nicht-VIPs sehen die Effekte trotzdem“:
  `ui/VipBand.jsx` (goldenes Band schräg über der Ecke, `zu` = Schloss darin, `klein` für Knöpfe unter ~60 px), Styles
  „VIP-Band“ in `Spieleabend/ui/theme.css` (Bezug per `:has(> .pk-vipband)`). Eingesetzt: Tablet (große Felder mit
  `vip: true`, Ufo/Flieger/Druckwelle, Event-PADS) und Umkleide-Kacheln (nur-VIP und Treue-Stücke). Ohne Pass: Feld
  gedämpft, aber anklickbar (`aria-disabled`) → Zeile „… gibt es mit dem VIP-Pass — im Menü (M) unter „VIP““ für 6 s.
  Das Schloss für „gesperrt“ (anderer großer Effekt läuft) sitzt jetzt links oben. Meine Wahl (Rückmeldung offen): auch
  VIPs sehen das Band (ohne Schloss); Laden-Stücke, die im Pass enthalten, aber auch kaufbar sind, bekommen kein Band.
  Nicht angefasst: Stimm-Effekte im Menü (Knöpfe zu klein, daneben steht „mit VIP-Pass“), Security-Knopf (ohne Pass
  ausgeblendet), Schilder im Saal. Offen (älter): Wer nur einen Pass vom Betreiber hat, sieht im Tablet die Events
  gesperrt, obwohl der Server sie erlaubt (Tablet fragt nur `binVip`) — Events gehen für ihn über Menü „Events“.

## Runde 62 — Würfel-Technik, Raketen, Karaoke-Aufzug, Eisbar-Karte, Tablet, Feedback, Bärte (Nutzer, 2.12.2026; gebaut 2.12.)

Liste des Nutzers mit sieben Punkten, gebaut mit vier Strängen (A–D) plus Hauptstrang. Wartet auf Deploy, Backend muss mit.
Prüfstand dieser Runde: `Frontend/scripts/partykellerVideos/attrappe.cjs` + `vite.video.mjs` mit eigenen Ports über
`PK_VIDEO_PORT` / `PK_VIDEO_VITE` (je Strang 337x/537x) — liegt im Projekt, muss nicht je Sitzung neu gebaut werden.

- [x] **Illusionswürfel: Boxen, Nebelwerfer, Schaumkanonen** (Hauptstrang): Die inneren Boxentürme (x ±8,2) und die äußeren
  Flammenwerfer (x ±7,6) standen in der Seitenwand (x ±7,6…7,84). `technik.js versenke(k)`: beide inneren Türme, beide
  Nebelmaschinen, alle sechs Flammenwerfer, beide Schaumkanonen fahren in den Boden (`saalSzene.js wuerfelSchritt`:
  `wand × 1,8`), für alle sichtbar; unten sind sie kein Hindernis (`weg` an Kreis/Rechteck), Flammen und Schaumflocken
  bleiben aus (Schaumteppich wächst trotzdem), „Feuer“ ist im Tablet beim Würfel ausgeblendet. Prüf-Haken
  `_technik()._versenkt()`. Meine Wahl (Rückmeldung offen): versenken statt ausblenden; äußere Türme (x ±11,2) bleiben.
  Die Lichtleiste des Bühnenpodests (bis x ±8,5) schaut außen unter der Wand hervor — gelassen.
- [x] **Raketen auf dem Dach „falschrum“** (Hauptstrang): Die Rampe stand zur Hauswand gedreht (Schild von hinten, Raketen
  von der Terrasse aus hintereinander unter einem Deckel, Kasten-Finnen wie eine Pfeilspitze nach unten).
  `scene/dachDinge.js`: Reihe längs z, offen, lange Spitze, gepfeilte Finnen, Düse, zwei Pfosten mit Schild nach −x,
  Haltearme; Startpunkt der fliegenden Rakete in saalSzene.js mitgezogen. Lage `RAMPE` unverändert (Server unberührt).
- [x] **Karaoke-Keller** (Strang B): nicht breiter, sondern Aufzug verlegt — `AUFZUG_HALTE[4] = { x 18,75, z 15,0, w π/2 }`
  (beide `aufzug.js`), Kabine hinter der rechten Stirnwand; `UG.lift` weg, Lobby volles Rechteck x −5,7…18,3 / z 10,5…19,1
  (`ebenen.js OBEN[4]` ↔ Backend `aussen.js`). Ursache gemessen: Ausstieg lag 0,45 m vor dem Auslösebereich von Tür 1.
  Offen: frühere Schacht-Ecke ist leer (eine Pflanze); Kamera weit hinten, Handy, mehrere Mitfahrende ungeprüft.
- [x] **Eisbar-Karte** (Strang D): `eiswodka` (1 Schluck, 1,0), `eisbock` (4 × 0,35), `gletscher` (3 × 0,45), `jagertee`
  (3 × 0,35, wärmt 90 s: `EIS_WARM_S`), alle `nur: "eis"`; `bar.js GETRAENKE`/`karteFuer` ↔ `keller.js GETRAENKE` (Test
  vergleicht), Gläser in `scene/barDinge.js` (leuchten leicht selbst — in der Eisbar war sonst alles schwarz). Am Eistresen
  gibt es Bier/Cocktail/Kurzen/Trichter nicht mehr. Glühwein dampft jetzt auch. Namen und Zahlen vom Strang, Rückmeldung
  offen; Aufwärmen nur als Logik geprüft.
- [x] **Tablet am Pult** (Strang A): Reiter „Effekte“ = acht große Felder (Drop, Dach auf, Abfahrt, Achterbahn,
  Illusionswürfel, Kippboden, Tornado, Flut), laufender umrandet mit Restzeit, andere mit Schloss; Kasten „Zu …“ nur mit
  den zugehörigen Unter-Effekten; 15 kleine Effekte im 5×3-Raster (`PADS`, `nichtBei`). Keller.jsx reicht `saalEvent`
  (Tornado/Flut) ans Tablet. Erklärtexte gekürzt, Farben 3×3, Handy-Leiste scrollt. Entscheidungen des Strangs
  (Rückmeldung offen): Kippboden/Tornado/Flut zählen als groß, Farben der Felder, „Drop anzählen“ heißt „Drop“.
  Offen: wer mitten in Flut/Tornado neu lädt, sieht die Sperre nicht (Server lehnt trotzdem ab).
- [x] **Feedback im Menü** (Hauptstrang): Knopf unter dem Streamer-Modus, `ui/FeedbackReiter.jsx` → `POST
  /api/feedback/main` (geht ohne Konto, dann mit dem Namen der Figur). Gegen das echte Backend nicht gesendet (im
  Prüfstand abgefangen).
- [x] **Bärte** (Strang C): neue Datei `scene/partyBart.js` (`bartGeo`, `bartMaterial`, `baueBart`), je Bart EIN Mesh mit
  Strähnen-Bild und `alphaTest`; Vollbart mit Koteletten, Wangenlinie, Mundloch; Dönermann und Eisbar-Keeper tragen ihn mit.
  Unter der Ledermaske kein Bart, kein eigener Schatten. Ungeprüft: Dönermann in der Bude, Rausch-Gesicht, Dinge am Mund.
- Schlusstest im gemeinsamen Stand: eslint sauber, Frontend 223, Backend 319 Tests, Rundgang (Dach, Untergeschoss, Eisbar,
  Würfel zu/offen) mit 0 Seitenfehlern; Flächen-Prüfer an Rampe und Bühne 0 Funde.

## Runde 61 — Illusionswürfel, Leistung, Eishalle, Playlist, Verstecken, Videos (Nutzer, 2.12.2026; gebaut 2.12.)

Liste des Nutzers mit neun Punkten, gebaut mit sechs Strängen (A–F) plus Schluss-Strang. Wartet auf Deploy, Backend muss mit.

- [x] **Illusionswürfel** (Strang A): Event des DJs im Tablet „Effekte“. Vier Bildschirm-Wände + zwei Deckenhälften um Tanzfläche und
  Bühne, nach 7 s dicht; innen eine Welt aus dem Sehstrahl des Betrachters (`scene/wuerfelWelten.js`), fünf Welten (Tiefsee,
  Weltraum, Wolkenmeer, Hyperraum, Lava), echte Dinge im Raum, Schweben 40 cm + langsamer Sprung (3,14 m / 3,48 s gemessen).
  Dateien `wuerfel.js`, `scene/wuerfel3d.js`; Server `party.wuerfel`, `keller.js wuerfel()`, Events `wuerfel | wuerfelAuf |
  wuerfelWelt`. Gleich halten (Test vergleicht): `WUERFEL_ZEIT` (zu 7, auf 5, frueh 12, max 180, wechsel 36) ↔ `WUERFEL_*_MS`,
  Kasten `WUERFEL` x ±7,6 / z −13,3…3,5, Zahl der Welten 5. Schließt sich mit Dach auf, Abfahrt, Achterbahn, Kippboden, Flut,
  Tornado, Razzia gegenseitig aus (Tablet graut aus); Einsätze der Geheimnisse öffnen ihn sofort. Prüf-Haken `_wuerfel(w, ms)`.
  Entscheidungen des Strangs (Rückmeldung offen): jeder DJ darf (ohne VIP, ohne Musik), 20 s Pause, wer draußen ist bleibt
  draußen, VIP-Glasfläche/Käfige/Sofas draußen, keine Töne, Decke 6,4 m, kein Knopf im Reiter „Events“.
  Offen: Handy, Spielgefühl; Schilder hängen bei 2,2 s kurz an der Wandkante; wer von Hand > 2,5 m meldet, kommt durch die Wand.
- [x] **Aufzug-Hänger** (Strang B): kein Bildstopp, sondern die Regel „Kamera nicht im Schacht“ hielt die Ich-Kamera (30 cm vor der
  Figur) an der Schachtkante fest: 176 ms Stillstand, dann 0,69 m Sprung → `inTuer` im Aufzug-Block, jetzt 0 ms / ≤ 0,08 m.
- [x] **Erstes Betreten ruckelt** (Strang B): Formen und Texturen gingen erst beim ersten Hinsehen an die Grafikkarte (281 Formen
  + 19 Texturen im ersten Blick auf den Club) → `vorabLaden` nach `compileAsync` (0,6–1 s nach dem Laden, Portionen 10–26 ms);
  Rundgang über 14 Orte lädt nichts mehr nach. Welcher „Keller“ gemeint war (Club oder Untergeschoss), ließ sich nicht klären.
- [x] **Welt-Durchgang** (Strang B): Tabelle je Ort im Bericht; neue Sichtregeln `draussen`/`strasseZu` (Straße im Mittel −205
  Zeichenaufrufe, 0 Bildpunkte Unterschied über 600 Ansichten). Größte Posten bleiben: Figuren (~95 Aufrufe, 30.000 Dreiecke
  je angezogener Figur), Club-Inneres von draußen, Spaßraum mit Blick in den Saal (1855 Aufrufe).
- [x] **Frage 20–25 Leute** (Strang B, nur gemessen, `MAX_LEUTE` bleibt 16): Server/Netz kein Problem (25 Leute: 229 Nachr./s,
  59 KB/s, 2,7 % CPU), das Bild schon (16 → 25: +15–30 % Aufrufe, ~1 Mio Dreiecke). Für 25 nötig: (1) Figuren ab ~15 m
  vereinfachen, (2) Saalstand `pk:keller` (25 KB, 61 Sendestellen) nur als Änderung schicken, (3) Schilder/Schatten ferner
  Figuren sparen, (4) Grenzen anheben (DJ-Schlange 16, Tanzkreis 14, Aufzug 8, 17 Sitzplätze, 16 Probe-Figuren; Info-Seite,
  SEO-Zeile in Keller.jsx und og/ogMeta.js nennen 16). Ohne (1)+(2) höchstens 20. Wahl des Nutzers offen.
- [x] **Eishockey breiter** (Strang C): Feld 19,2 × 11,2 m längs z (vorher 12,8 × 8,0 längs x), Eisbar als L mit 4,6 m hoher
  Eishalle x 32,12…43,6 / z −14,18…5,36 (nach −z neben das Billardzimmer; freies Grundstück bleibt). `EIS`, `TOR_X`, `MITTE`,
  `schritt()` in beiden `eishockey.js`; Fläche „eishalle“ in `anbau.js` ↔ Backend `aussen.js`. Kamera von hinten: ein Rechteck
  ums L + gesperrtes Viertel (`eckeFrei`), in der Eisbar 4,6 m Abstand. Maße/Eingänge/Tafel-Lage vom Strang, Rückmeldung offen.
- [x] **Playlist „nimmt er nicht“** (Strang D): Lesen ging (bis 200 Lieder, mehr nennt YouTube ohne Schlüssel nicht); die
  Playlist fasst 100 und die Absage stand nur 3,6 s im Bild → Server zählt neu/schon da/gesperrt/passte nicht, Tablet zeigt
  die Antwort dauerhaft (`listeText.js`). Grenze 100 bleibt (Entscheidung des Strangs, Rückmeldung offen).
- [x] **Verstecken** (Strang D): nicht entfernt (meine Entscheidung auf die Frage des Nutzers, Rückmeldung offen) — Dunkelheit,
  Lampe, Pfiffe, Meldungen, Anzeige nur noch für Mitspielende (`dabei(v, ich)`), DJ nicht mehr gesperrt; Razzia/Einsätze
  bleiben während einer Runde gesperrt. Liste der Stellen für ein vollständiges Entfernen im Bericht von Strang D (Dateien
  `verstecken.js` ×2, `scene/verstecken3d.js`, `ui/VersteckHud.jsx`, `ui/VersteckTafel.jsx`, Blöcke in keller.js, socket.js
  `pk:versteck`, ~15 Stellen saalSzene.js, Keller.jsx, toene.js, Styles `pk-vs-*`).
- [x] **Laden nur Warenkorb** (Strang E): siehe Notiz project_laden_unterstuetzer; im Partykeller legt der Preis-Knopf in den
  Warenkorb (`ladenKauf.js bezahleStueck` entfernt, `ui/KaufLeiste.jsx`).
- [x] **Video-Generator, Domain, SEO, Englisch-Aufwand** (Strang F): `Frontend/scripts/partykellerVideos/` (LIESMICH dort),
  Info-Seite `/partykeller/info`, Vorlage `Backend/deploy/nginx-partykeller-domain.md` (nicht auf dem Server). Domain kauft der
  Nutzer; partykeller.de ist vergeben. Englisch: ~1.980 Texte Frontend, ~420 Server, 148 gemalte — nicht begonnen.
- [x] **Flächen + Schlusstest** (Schluss-Strang): Prüfer über die ganze Welt fand 54 Paare statt der 16 gemeldeten; behoben
  (Podest-Ecken, Boxentürme und Laptop in `StreamScenes/partyProps.js` — geteilt mit den Stream-Szenen, dort nicht angesehen —,
  Kabinen im Untergeschoss, Treppe, Spaßraum-Dach, Casino, Gondel, Laden-Häuschen, Geländer der fliegenden Fläche). Rest: 8
  kleine Kontaktflächen (Liste im Bericht: Casino-Goldleiste, VIP-Dach, Laden-Häuschen-Sockel ×2, Fensterlaibung ×2,
  Dachterrasse, Zaun) — nach Maßen verdeckt, im Bild nicht nachgesehen. Prüfer misst jetzt den Eckenabstand nach (152
  falsche Achterbahn-Funde). Schießbuden-Enten lagen bis zur Annäherung am Welt-Ursprung → beim ersten Bild gesetzt.
  Schlusstest a–g mit 0 Seitenfehlern. **Offen:** Achterbahn-Ruckler 79–115 ms etwa 16–20 s nach dem Start (2 von 3 Läufen),
  Ursache nicht gesucht; Kamera von hinten wartet am Aufzug 0,6–0,7 s an der Wand und fährt dann nach.
- [x] Fehler `opts is not defined`: Browser-Erweiterung wirft im Getter von `navigator.userAgent`; `istIos` fängt ab,
  `starteApp()` in main.jsx kann das Rendern nicht mehr verhindern.

## Runde 60 — Liste nach dem Anspielen von Runde 59 (Nutzer, 1.12.2026; gebaut 1./2.12.)

Wartet auf Deploy, **Backend muss mit** (partykeller, billing, laden, streamScenes, index.js). Gebaut in sieben
parallelen Strängen (Forks A–G, Prüfstand-Ports 3361–3367/5361–5367), danach gemeinsam geprüft: Server Partykeller
306, Laden/Billing/Push/Konto 113, Seite Partykeller 207, Website/Legal/Admin 126 Tests grün, Lint sauber; Seite lädt
ohne Fehler, 19 Orte abgegangen (Bildlücken 8–17 ms; einmalig 216 ms beim ersten Blick im Saal nach links — tritt beim
zweiten Mal nicht mehr auf, Ursache nicht gesucht). Alle Zahlen stammen von den Strängen (Rückmeldung offen).
- [x] **Türen Whirlpool/Casino vertauscht:** `vipRaeume.js` legte die Türblätter in Baureihenfolge ab, `saalSzene.js`
  fragt in der Reihenfolge von `VIP_RAEUME.raeume` → Ablage per `indexOf`.
- [x] **Casino:** Preise Hamster 250, Frosch 400, Katze 600, Papagei 900, Drache 1500; Jackpot ab 500; Tiere vorn auf
  der Theke mit Preisschild. Hinweise blieben stehen, weil der Strahl der Folge-Kamera Dinge ZWISCHEN Kamera und Figur
  traf → Treffer nur vor der Figur und bis `userData.weit`; Lauftaste schließt das Fenster. Neue Einteilung (`ORTE`):
  Roulette Mitte vorn, Blackjack rechte Wand (`BJ_DREH`), Glücksrad r 1,7 m an der linken Wand mit Setzpult
  (`RAD_PULT`), Birnenkranz, Tafel „ZULETZT“, die 2 zahlt 4-fach; ein Pferd je Rennen (neuer Tipp ersetzt den alten);
  Blackjack: E setzt auf den Hocker (`BJ_HOCKER`, Server setzt `p.ort`). **GEHEIMNIS:** Tresor jetzt rechts neben dem
  Durchgang zum Foyer (z −3,0). Schlusstest: Tücher von Roulette/Setzpult/Rennbahn lagen 2 mm über dem Holz → 8 mm +
  Tiefen-Versatz.
- [x] **Billardtisch-Ecken:** Taschen waren Zylinder mit Deckel in der Rahmenebene → Rahmen und Tuch je ein Stück mit
  Löchern (`anbau3d.js umriss/ausziehen`), sechs Banden-Keile, Röhren darunter.
- [x] **Flur hinter der Bar:** `anbau.js` Flur x 20,31…22,71, Billard x 22,83…32 / z −14,18…−8, Eisbar x 22,83…43,6 /
  z −3…5,36 (4,6 m hoch); drei Schiebetüren, Vorhang weg; freies Grundstück 9,2 × 4,8 m zwischen den Räumen für später.
  Sichtregel „anbau“ (Eisbar 1626 → 168 Aufrufe).
- [x] **Eisbar mit Sinn:** Eisfläche 12,8 × 8 m, Schlittschuhe automatisch (`saalSzene.js eisLauf`), Eishockey
  (`eishockey.js` beide Seiten, `scene/eishockey3d.js`, `pk:eishockey`; Puck-Stand „lag um ab bei x/z mit Tempo“, fünf
  Tore, keine Mannschaften). Offen: zwei echte Spieler übers Netz, Handy-Schuss, Töne (Kufen, Tor).
- [x] **Festwiese direkt hinter dem Club:** Tor am rechten Gehweg-Ende, Budengasse x 44,9…52,3 außen am Anbau, Platz
  x 9…62 / z −62…−15,9 (`festwiese.js ZAUN`, `aufWiese`, `wieseKamera`, `wieseLaut` 0,8 → 0,22 über 28 m). Bühne mit
  Boxen + Bildschirm (27 | −16,9), Riesenrad (43 | −46) mit Blick zum Club, Schießbude (11,1 | −30), Bierstand
  (60,2 | −24; Maß, Glühwein `nur: "wiese"`). Taxi-Ziel Festwiese entfernt; zweites Riesenrad am Trichter weg.
  Buden nach Rezept neu (`bude()`). Zoom-Fehler: Kamera-Grenzen (`AUS`) kannten die Zone nicht. Schießbude: Gewehr,
  vier Reihen, goldene Enten 5 P., Klick, 30 s, Preise ab 12/20/28 Punkten. Verstecken gilt auch dort (ungeprüft).
  Offen: „Dach auf“ vom Platz aus ungesehen, Bildschirm mit Lied ungesehen, Blick Platz → Club 1914 Aufrufe, Töne.
- [x] **Flächen-Prüfer:** `scene/flaechenPruefung.js` (+ 10 Tests), im Prüfstand `__pkSzene._flaechen()` bzw.
  `_flaechen({ x, z, r })`. Ganze Welt nach dem Schlusstest: 46 Funde, keiner in Anbau/Festwiese/Aufzug/Lukas. Offen
  (alt, nicht aus dieser Runde): Spielhalle Wand/Decke (6,7 + 4,3 m²), Casino-Wandverkleidung gegen Decke (y 8,2),
  Karaoke-Kabinen-Rückwände (4 × 0,2 m²), Boxentürme an der Bühne, Kleinteile — Liste in der Ausgabe von
  `_flaechen()`.
- [x] **Hau den Lukas:** Ständer reichte bis zur Oberkante des Kissens → Ständer 0,55, Teller 0,59, Kissen darauf.
- [x] **Aufzug begehbar:** Schacht mit Kabine an jedem Halt (`AUFZUG_HALTE`, Saal jetzt Ecke vorn rechts 16,5 / 12,6),
  E ruft, selbst hineinlaufen, E in der Kabine → Tafel; bei geschlossener Tür werden die Mitfahrenden relativ zur Tür
  auf die Ziel-Etage gesetzt (gemessen: Kamera identisch, Lücke 3–19 ms). `pk:aufzug { art: "ruf" } | { nach }`.
  **GEHEIMNIS** Stecken ab 5 geht weiter. Offen: mehrere echte Browser, Verstecken/Flut/Einsatz mit Leuten in der Kabine.
- [x] **Trichter wegstecken:** Taste R (`pk:schluck { weg: true }`), Hotbar zeigt es. Im Browser ungesehen.
- [x] **Esc gibt nur die Maus frei:** kein Menü mehr; Statuszeile mit Knopf „Menü“, Taste M. Echte Zeigersperre
  ungeprüft (Puppeteer) — Nutzer bitten.
- [x] **VIP-Stufen:** `treue.js` (beide Seiten), `billing/vipTreue.js`, Tabellen `plan_perioden`/`plan_bonus`; Stufen
  ab Monat 1/2/3/6/9/12/18/24, Abzeichen `ui/VipAbzeichen.jsx`, fünf Stücke nur über Monate (`scene/partyTreue.js`:
  Orden 2, Lorbeer 3, Umhang 6, Diamantkrone 12, Flügel 24). Geschenkte Monate zählen (und gehen bei Erstattung ab),
  Betreiber-Pass = Monat 1. Zählung beginnt mit dem Deploy. Offen: Satz in der Datenschutzerklärung (Nutzer gefragt),
  Abzeichen im echten Saal ansehen.
- [x] **Laden (außerhalb des Kellers):** Warenkorb und Schenken (Designs, Pässe 1/3/6/12 Monate als Einmalzahlung) —
  Einzelheiten in der Notiz zum Laden; in der Umkleide/Laden-Häuschen „In den Warenkorb“ (im Bild ungeprüft).
- [x] **Stream „Starting“ auf Blobs** (privat, nie ins Update-Log): `StreamScenes/blobFigure.js`, Aussehen aus dem
  Partykeller-Stand am Konto, `?figuren=menschen` holt die alte Figur zurück.

## Runde 59 — Auswahl aus der Liste von Runde 58 (Nutzer, Abend des 30.11.2026)

Vom Nutzer gewählt: **C1–C8 alle** (C3 anders als vorgeschlagen: „man setzt auf ein Pferd, und dann rennen alle los, und
eins gewinnt“ — ein Wettrennen, kein Kugelrollen), **V1 + V2**, **O1 + O2** („beide mit einer Tür neben der Bar unten
erreichen“), **O3** (dazu zwei Fehler: „die Wiese ist noch schwarz“, „bei der Achterbahn fährt man im Trichter neben der
Kirmes immer durch eine Nebelwand — sieht aus wie die Map Border“), **O4** (Frage: „wie, da man sich direkt
teleportiert?“ → Antwort: der Aufzug fährt künftig wirklich, wer in der Kabine steht, fährt mit). Nicht gewählt: V3,
V4, M1–M3. Casino: **nur VIP**. Verstecken: **überall außer VIP-Bereichen, auch Hof, Straße, Dach; eine Tafel zum
Anmelden, wer eröffnet, startet**.
- [x] **Fehler „Nippel bei den Stripperinnen (Krankenschwestern) trotz Streamer-Modus“:** Die Schwestern-Truppe wurde
  fest mit Brust gebaut und kannte den Streamer-Modus nicht. Jetzt bekommt `baueEinsatz` den Schalter, die Teile der
  Stripperinnen werden ohne Brust gebaut und beim Umschalten neu (`einsatz3d.js setStreamer`, aus `saalSzene.js
  setStreamer`). Andere Figuren mit Brust gibt es nicht (gesucht).
  Im Prüfstand verglichen (zwei Browser, Bilder s1/t1 in streamer.cjs): an → glatter Oberkörper, aus → Brust; Umschalten
  mitten im Tanz wirkt in beide Richtungen.
- Gebaut in vier parallelen Strängen (Forks, je eigene Dateien + Prüfstand-Ports 3371/3381/3391/3401). Danach
  gemeinsam geprüft: Server 292, Seite Partykeller 191 Tests grün, Lint über den Ordner sauber, Seite lädt ohne
  Fehlermeldung, Sturz/Einsatz läuft weiter. Saal-Mitte (Gast) je Blickrichtung: Bühne 632, links 759, rechts 457,
  Eingang 385 Zeichenaufrufe, längste Bildlücke 12 ms. Wartet auf Deploy, **Backend muss mit**.
- [x] **Casino (C1–C8, nur VIP):** Whirlpool ins mittlere Zimmer, vorn Foyer, offen zur Halle auf dem
  Spielhallen-Dach (x −37,8…−26,6, z −13,8…2,85, Decke 8,2 m; Brüstung weg, nichts über dem Hof). Dateien
  `Partykeller/casino.js`, `scene/casino3d.js`, `scene/casinoTiere.js`, `ui/CasinoPanel.jsx`, `ui/casino.css`, Backend
  `partykeller/casino.js` (+ Test, vergleicht Maße/Regeln mit der Seite). C1 100 Jetons, bei 0 nach 3 min 20, nur RAM
  am Saal-Eintrag. C2 8 Automaten, Zug 5, 2 gleich 5, 3 gleich 40, 777 = Jackpot (Start 250, +1 je Zug), Meldung an
  alle. C3 Rennen wie gewünscht: 30 s Wetten, 18 s Rennen, Chancen 30/22/17/13/10/8 %, Quote 0,88 ÷ Chance. C4 Roulette
  alle 45 s. C5 Glücksrad 24 Felder alle 40 s. C6 Schulter-Tiere Hamster 40, Frosch 60, Katze 100, Papagei 150,
  Mini-Drache 300 (Platz `schulter` hinten an TEILE, nie gespeichert). C7 Blackjack 4 Plätze, kein Teilen/Verdoppeln,
  verdeckte Karte nicht übertragen. **C8 GEHEIMNIS Tresor:** Code aus dem Saal-Code, Ziffern auf Messingschildchen
  (Bar-Ende zur Bühne, Dönerbude, Dach vor dem Teleskop, Hofmauer unter dem Greifer-Plakat), +100 für alle im Casino,
  30 min Pause. Casino bei geschlossener Tür ausgeblendet (Saal zur VIP-Wand 905 → 586), Runden ruhen nach 5 min ohne
  Gäste. Alle Zahlen vom Fork (Rückmeldung offen). Offen: Töne (Kugel, Walzen, Jetons, Galopp — keine Aufnahme da),
  Handy, mehrere echte Spieler am Blackjack.
- [x] **Verstecken (V1 + V2):** Server `partykeller/verstecken.js` (+ Test), Seite `verstecken.js`,
  `scene/verstecken3d.js`, `ui/VersteckTafel.jsx`, `ui/VersteckHud.jsx`. Tafel an der Vorderwand links neben dem
  Eingang (x −5,6), E: eröffnen/mitmachen/aussteigen, Eröffner startet (ab 2). 45 s verstecken (Sucher blind, steht),
  4 min suchen, 20 s Ergebnis. Dunkel ohne neue Lichter (Belichtung ÷10, Lampe ×10, Selbstleuchtendes nur fürs
  Zeichnen gedimmt), Notausgang-Schilder. Fund im Browser des Suchers (10 m, 17°, 0,6 s, Sichtlinie), Server prüft
  (13 m, 46°). Sucher bekommt Orte erst ab der Suche und nur bis 14 m. Mitspieler: keine VIP-Bereiche, Namen und
  Leuchtsachen aus; Events, Dach, Drop, Einsätze ruhen. Pfeifen Taste P, 20 s Pause, Mut-Punkte; Ton = vorhandene
  CC0-Trillerpfeife (freesound 538422, wie in Blobby 3D) als `trillerpfeife.ogg`, eigener Regler unter „Ton“.
  Gemessen: Licht aus 36–73 ms Bildlücke (vorher 133), Lampe an 12–24 ms, kein neues Shader-Programm. Entscheidungen
  des Forks (Rückmeldung offen): Lage der Tafel, Taste P, Zeiten, Ergebnis im Bild/an der Tafel statt LED-Wand, wer
  nicht mitspielt behält seinen Namen. Offen: volle Zeiten, mehr als drei Spieler, Dach/Untergeschoss/Aufzug in der
  Runde, Handy.
- [x] **Eisbar + Billard (O1 + O2, für alle):** Tür in der rechten Saalwand bei z −12…−10,4 (die einzige freie Stelle:
  hinter dem Tresen Regale, Treppe massiv, dann WC), Schild „BILLARD · EISBAR“. Anbau 10 × 19,5 m, 3,2 m hoch
  (`anbau.js`, `scene/anbau3d.js`, `billard.js` Seite + Server, Tests vergleichen bitgenau). Billard: 10 Kugeln, „wer
  mehr versenkt“, Weiße versenkt = Punkt für die andere Seite, 1 min ohne Stoß = Zug weg; E einsteigen, Maus/A/D zielen,
  Klick/Leertaste halten = Kraft, W/S weg. Eisbar hinter einem Lamellenvorhang: Eistresen (Bar-Karte), Barkeeper im
  Pelz, Pelz + Fellmütze automatisch in der Eisbar, Atem, Zittern nach 30–60 s. Musik Billard 0,30 (Tür offen 0,75),
  Eisbar 0,22. Saal mit Blick zur Tür 113 → 119 Aufrufe (Räume nur bei offener Tür). Hinweis des Forks: Der Weg zur Tür
  führt am Sturzort (14,3 / −8,3) vorbei — während des Einsatzes läuft man an den knienden Schwestern vorbei (dem
  Nutzer gesagt; ggf. Landestelle Richtung Tanzfläche rücken). Offen: Handy (keine Touch-Steuerung fürs Billard),
  Töne (Kugelklacken = Airhockey-Behelf, Taschenfall fehlt), Zittern nicht im Bild geprüft.
- [x] **Festwiese, Nebelwand, Aufzug (O3 + O4):** Nebelwand = der Horizont-Schein war ein fester Zylinder (395 m), die
  Bahn fährt bis 407 m hinaus → Himmel/Horizont/Sterne/Mond/Wolken wandern mit der Kamera (`dach.js` Gruppe `himmel`).
  Schwarze Wiese = kein eigener Boden → Gras (Poly Haven leafy_grass, CC0, lag im Projekt) mit eingerechnetem
  Budenlicht, Loch im Stadtboden (`WIESE_BODEN`). Festwiese per Taxi (`festwiese.js`, `scene/festwiese3d.js`, Server
  `partykeller/festwiese.js`): Gasse mit Lichterketten, Buden als Kulisse, Schießbude (10 Schuss / 25 s, Bestenliste,
  Leertaste), Riesenrad zu zweit (63 s, Ich-Sicht), Musik 12 %. Aufzug (`aufzug.js`, `scene/aufzug3d.js`, Server
  `partykeller/aufzug.js`): `pk:aufzug` mit Startzeit + Mitfahrern (bis 2,2 m vor der Tür), Kabine als eigener Raum
  700 m entfernt (jenseits der Sichtweite), 4–9 s Fahrt, Anzeige. **GEHEIMNIS:** ab 5 Mitfahrenden 20 s stecken,
  Flackern über Materialfarbe, Notruf-Knopf (E), 10 min Pause. Leistung: Saal vor dem Aufzug und Lobby unverändert,
  in der Kabine ~1 ms; Bildlücken Ein-/Aussteigen ≤ 35 ms. Offen: Zuckerwatte für die Hand (Bude nur Kulisse), Töne
  (Motor, Ankunft, Schuss = Konfetti-Behelf), Heißluftballons wirken aus der Nähe flach, Handy.

## Runde 58 — Krankenwagen-Stelle versteckter, Casino-Frage, Ideen (Nutzer, Abend des 30.11.2026)

Wartet auf Deploy (Backend muss mit: keller.js). **GEHEIMNIS — nie ins Update-Log.**
- [x] **„Krankenschwester-Ereignis besser auslösen: Geländer ohne das Band, nicht so offensichtlich (z. B. nach dem
  Hochgehen der Treppe direkt ganz hinten links neben der Bühne)“:** Die lose Stelle liegt jetzt im hinteren Geländer
  der Empore über der Bar, im ersten Feld an der Ecke zum Saal (`absturz.js LOSE { x0 13,48, x1 14,74, kante −6,9,
  landung −8,3, blick −0,78 }` = Backend `keller.js LOSE`, Test vergleicht). Oben an der Treppe schaut man zur Bühne:
  das ist die Ecke hinten links. Kein Absperrband mehr; die Stäbe enden 3 cm vor der Pfostenmitte (noch im Pfosten),
  3 cm Neigung — von unten wie das übrige Geländer, von nah höchstens eine Stoßstelle. Drücken wie vorher Richtung −z,
  1,4 s. Die Brücke hat wieder ein durchgehendes Geländer. Man landet zwischen Bar-Ende und rechtem Käfig.
- [x] **„Die Person, die hochgeholt wird, nicht zum Eingang teleportieren, sondern dort aufstehen lassen, wo sie
  gefallen ist“:** Ursache: Die Szene stellte jeden einmal je Einsatz vor die Tanzfläche, solange der Abschnitt
  „haende“ lief — die Person lag aber nur bis zur Spritze (haende + 3 s) und wurde danach mitgestellt. Jetzt merkt sich
  der Einsatz die Person (`einsatz3d.js patientId`) und `saalSzene.js bewege` lässt sie aus. Gemessen (zwei Browser):
  Sie bleibt von Sturz bis Tanzen bei (14,3 / −8,3), der Gast wird vor die Tanzfläche gestellt.
- [x] Nebenbei, aus den Prüfbildern: (a) Die Schwestern laufen am rechten Rand der Tanzfläche entlang (`einsatz.js
  SANI_WEG`; gerade ging es durch die rechte Stange) und 1,4 s länger (`SANI_LAUF` — der Weg ist doppelt so lang,
  sonst 12 m/s). (b) Man liegt und steht mit Blick zur Tanzfläche (`LOSE.blick`; mit Blick 0 sah man unter die dunkle
  Empore). (c) Der Kreis der Schwestern dreht mit diesem Blick (`standVon`) — sonst kniete eine genau in der Kamera.
  (d) Das heruntergefallene Stück liegt 1,3 m weiter Richtung Bühne, außerhalb des Kreises.
- Meine Wahl (Rückmeldung offen): welches Feld der Ecke (das hintere, zur Bühne), 3 cm Neigung, Blick nach dem Sturz.
  Prüfskript `absturz.cjs` (Scratch, Ports 3361/5361).

**Frage „Whirlpool und Automatenraum tauschen und den Automatenraum viel größer — läge er dann über dem Hof / an der
Rutsche?“ — nachgemessen, dem Nutzer so beantwortet, Wahl offen:** Nach vorn (+z) ginge es über den Hof (er beginnt bei
z 3,4; die Rutsche läuft bei z 4,8–5,1 in 8–10 m Höhe). Nach hinten (−x) liegt neben den VIP-Räumen das Flachdach der
Spielhalle (Spaßraum): x −38 … −26,3 × z −13,8 … 2,9, also 11,7 × 16,7 m, genau auf Höhe der Empore (Decke der Halle
3,5 + Platte), darüber nichts — keine Rutsche, keine Achterbahn (Strecke nachgerechnet: kein Punkt dort). Vorschlag:
Whirlpool in die Mitte, vorn (Tür bei z 0,8) der Casino-Eingang, dahinter die Halle über das ganze Dach — rund 220 m²
statt 24. Hof bleibt offen, Rutsche unberührt; vom Pool aus sieht man die Casino-Fassade. Inhalt nach seinem Wunsch:
Automaten, Pferderennen, Roulette, Preisschalter mit Tieren gegen Jetons (Tier auf der Schulter bis zum Verlassen).
Jetons nur im Saal und nur für den Abend, nie gegen Kronkorken oder Geld zu kaufen oder einzutauschen (sonst wäre es
rechtlich Glücksspiel; „keine weitere Währung“ bleibt gewahrt). Rechts neben der Bar hinter der Wand (vor dem
WC-Anbau) ist ebenfalls Platz, die Achterbahn fährt dort nicht (Stadt-Kulisse dort nicht geprüft).

**Vorschläge 30.11.2026 abends (Nutzer: „noch mehr Ideen … oder andere Plätze für mehr Räume oder Tätigkeiten“; eigene
Idee: Verstecken im Dunkeln mit Taschenlampe) — Wahl offen, nicht von selbst bauen.** Nummern wie dem Nutzer gegeben:
Casino C1 Jetons (100 beim ersten Betreten, pleite → nach 3 min 20 neue) · C2 Automatenreihe + Jackpot für den ganzen
Club · C3 Pferderennen wie auf der Kirmes (Kugeln rollen, Pferd läuft) + Wetten der Zuschauer · C4 Roulette mit
Croupier · C5 Glücksrad an der Wand · C6 Preisschalter mit Schulter-Tieren · C7 Blackjack · C8 Tresor (Geheimnis).
Verstecken V1 wie gewünscht: Anmelden an einer Tafel, ein Sucher (blind 45 s), Licht überall aus außer
Notausgang-Schildern, Taschenlampe (EIN Spotlicht, das immer da ist — Lichtzahl bleibt gleich), gefunden = 0,6 s im
Lichtkegel, 4 min; Namen, Leuchtstäbe, Aura und Lichtspuren während der Runde aus; der Server schickt dem Sucher die Orte
der Versteckten nur aus der Nähe; nicht in VIP-Bereichen. V2 Pfeifen (wer sich traut, pfeift — Bonus, verrät die
Richtung) · V3 Sardinen · V4 Mörder im Dunkeln. Musikspiele M1 Stopptanz · M2 Reise nach Jerusalem (Sofas, Hocker,
Liegen) · M3 Heiße Kartoffel. Orte O1 Eisbar rechts hinter der Bar-Wand · O2 Billardzimmer · O3 Festwiese begehbar
(per Taxi; Riesenrad zu zweit, Schießbude) · O4 Aufzug bleibt stecken (Geheimnis, ab fünf Leuten).

## Runde 57 — Playlist zufällig, Basswackeln, Krankenwagen nur noch von der VIP-Brücke (Nutzer, 30.11.2026)

Wartet auf Deploy (Backend muss mit: party.js, keller.js, socket.js).
- [x] **„Eine Playlist random abspielen können oder einen Ordner, den man hat“:** `listeViele { zufall: true }` mischt
  vor dem Abschneiden (passt nicht alles hinein, ist es eine zufällige Auswahl). Knopf „Zufällig“ im Tablet neben
  „Alle in die Playlist“ (Ordner) und neben „Ganze Playlist“ (eingefügter YouTube-Link). Dazu Aktion `mischen`: die
  Lieder des DJs tauschen ihre Plätze, Wünsche der Gäste bleiben, wo sie stehen (Knopf „Mischen“ über der Playlist,
  ab zwei eigenen Liedern). Meine Lesart: einmal mischen statt eines dauerhaften Zufallsmodus — die Playlist zeigt
  dann ehrlich, was als Nächstes kommt, und der Übergang kennt das nächste Lied. Test `zufall.test.js`.
- [x] **„Das Basswackeln funktioniert nicht mehr“:** gemessen lief es (Schalter, Regler, Takt und Kamera richtig, auch im
  Bündel vom 29.11. dieselbe Rechnung), aber zu schwach: Die Kamera sackte 3,2 cm ab, ohne zu kippen. Jetzt
  `BEBEN { senk 0,11, nicken 0,016, rollen 0,014, weit 2,6 }` mit Nicken nach unten. Gemessen (beben3.cjs: das Pult je
  Zeichenaufruf auf den Bildschirm gerechnet, 1600 × 900): auf der Tanzfläche 1,8 → 10,3 Pixel je Schlag, vorn am
  Eingang 0,5 → 3,0; am Bildrand kommen durch das Zoomen gerechnet etwa 25 Pixel dazu. Stärke von mir, Rückmeldung offen.
- [x] **GEHEIMNIS — „Anderer Auslöser für den Krankenschwester-Einsatz, betrinken schafft man zu einfach“:** Vom
  Nutzer gewählt (Frage mit drei Vorschlägen, seine eigene Antwort): „irgendwo von der VIP-Brücke runterfallen (ganz
  besonderer Ort) → dadurch ist es ein VIP-only-Event“. Gebaut: ein loses Stück Geländer an der Saalseite der Brücke
  zwischen den Pfosten bei x 9,77 und 11,01 (`absturz.js LOSE` = Backend `keller.js LOSE`, Test vergleicht), schief
  nach außen und mit rot-weißem Absperrband über Kreuz (`scene/oben3d.js`, eigene Gruppe). Wer oben 1,4 s dagegen
  läuft, sieht es wackeln, dann fragt der Browser `pk:absturz`; der Server prüft Ebene 2, Stelle, Pass (`darfSpass`)
  und Einsatz-Pause (hält die noch, hält das Geländer: `haelt`), setzt die Person unten bei z 10,1 ab, schickt
  `absturz` + `umgekippt` (ab dem Aufprall, 1,15 s) und holt den Krankenwagen 5 s nach dem Aufprall. Fall über
  `werfen(…, { fall: true })` mit Schwerkraft, das Stück fällt mit und liegt bis nach dem Einsatz neben der Person
  (160 s). In der Ich-Sicht schaut man beim Sturz auf den Boden (am Kopf hängend sah man nur die schwarze Decke).
  Das Trinken holt keinen Krankenwagen mehr. Meine Wahl (Rückmeldung offen): Lage der Stelle, Absperrband als
  einziger Hinweis, 1,4 s Drücken, das Stück fällt mit. Prüfskript absturz.cjs (zwei Browser, VIP oben + Gast unten).
  **Nie ins Update-Log.**

### Runde 57b — Rückmeldung am selben Tag: Feuer, Blitzlicht, Ring am Boden (Nutzer, 30.11.2026)

Der Nutzer vermutete die Leistungs-Änderungen vom 29.11. dahinter — gemessen lag es woanders:
- [x] **„Feuer geht random nicht mehr“:** Seit Runde 51 heißt das Geheimnis „Kippe am Sofa“ als `pk:partyfx` ebenfalls
  „feuer“. Keller.jsx gab deshalb auch den Feuer-Effekt des DJs (Tablet, Pult-Knopf, Lichtshow — kommt ohne x/z) an
  `szene.feuer(NaN, NaN)` statt an die Flammenwerfer. Jetzt nur mit Ort zum Sofa-Brand. Gemessen: Feuerschein nach dem
  Knopf 0 → 1 (Flammen von selbst dabei aus).
- [x] **„Das blitzende Licht ist nicht vorhanden“:** Mit Musik und ohne Dämpfen blitzte es im Prüfstand richtig. Beim
  Nutzer ist in Windows „Animationseffekte“ aus → „Bewegung reduzieren“ → „Blitzlicht dämpfen“ von Anfang an an, und
  gedämpft hieß: gar kein Blitz. Jetzt gedämpft ein farbiger Puls (kein Weiß, `blitzSanft`), im Tablet unter
  „Blitzlicht“ ein Hinweis mit Knopf „Bei mir voll zeigen“. Dazu: Ein Blitz dauert 45 ms und fiel bei wenigen Bildern
  je Sekunde oft zwischen zwei Bilder → die Zeit seit dem letzten Bild wird in Schritten ≤ 30 ms abgetastet (bei 9
  Bildern/s alle 9 Schläge mit Blitz). „Lichtblitz“ ist eine Salve aus vier Blitzen (5/s) statt eines einzelnen.
  Meine Lesart von „nur ein kurzer“; die Vorgabe „dämpfen bei Bewegung reduzieren“ bleibt (Schutz).
- [x] **Großer Ring am Boden (Laserkäfig, bei einem Gast):** Der Käfig rechnet mit dem Takt des Lieds. Neues Lied oder
  anderes Tempo mitten im Käfig → Takt springt zurück → Startschlag weit in der Zukunft → die Bodenschiene glühte
  minutenlang (gedimmt), der Käfig kam viel später. Jetzt macht er dort weiter, wo er war (`laserKaefig.js`, Test
  `laserKaefig.test.js`: mit der alten Fassung 3 von 4 rot).
- Basswackeln: mit Musik, Bass 100 gemessen 2,15–2,25 m Kamerahöhe (neue Werte aus Runde 57); auch im gebauten Bündel
  schwankt der Blickwinkel im Takt. Die alte Stärke (1,8 Pixel) erklärt „gar nicht da“.

## Runde 56 — Dach-Flasche, Laden, Hallenwand, Fassade, Fehler (Nutzer, 29.11.2026)

Wartet auf Deploy (nur Frontend).
- [x] **Flasche auf dem Dach ließ sich nicht drehen:** Auf jeder Ebene außer dem Saal geht das Ziel sofort an
  `zielOben` — der Sitz-Zweig (Flasche, Chips, Dose an der Feuerbank) lag nur im Saal-Zweig. Jetzt eigener Sitz-Zweig
  in `zielOben`: auf einem Kissen der Runde dreht E die Flasche ohne genaues Hinsehen, auf der Feuerbank die Dose.
  Statuszeile je Platz (Runde: „E: Flasche drehen“, Feuer: Marshmallow-Tasten) — keine Chips mehr auf dem Dach.
- [x] **Laden zeigt, was man kauft:** Bild je Stück (dieselben wie im Laden der Website, /media/laden/<id>.webp), großes
  Bild in der Kaufleiste, kleine Bilder je Stück eines Sets; „Anprobieren“ → Umkleide mit dem Stück gewählt und zur
  Probe an der eigenen Figur (Keller.jsx `anprobieren`, nur lokal — der Server bekommt nur, was man hat; die Figur dreht
  sich dafür mit dem Rücken zur Theke und beim Schließen zurück). Auch in der Umkleide trägt man gesperrte Stücke zur Probe.
- [x] **Hallenwand flackerte bei schneller Musik** (Hyperraum-Stäbe, Sog/Kaleidoskop): Die Stelle war Zeit × Tempo, das
  Tempo ging mit dem Bass → Sprung um Zeit × Änderung auf jeden Schlag. Phasen laufen jetzt in update mit (dt × Tempo),
  Tempo nach geglättetem Bass, Hyperraum mit gut halb so vielen Stäben, Kaleidoskop halb so schnell. Gemessen bei
  170 BPM nach 10 min (`wandflacker.cjs`, Änderung je Bild 0–255): Sog 28,2 → 3,8, Hyperraum 13,3 → 1,1,
  Kaleidoskop 2,6 → 1,4; Waben unverändert (Nutzer: „die Vierecke sind okay“).
- [x] **Plakate an der Fassade** (scene/fassadenPlakate.js): Karaoke, Dachterrasse, Abfahrt, Achterbahn, Flut — je eine
  Aufnahme aus dem Prüfstand (public/media/partykeller/plakate/), Texte aus Aufzugtafel und Pult; fünf links beim
  Ankommen, fünf rechts über dem Fahrradständer.
- [x] **Fehler „party is null (flug)“:** nach einem Saalwechsel kam der Saal vor der Musik an, bei offenem Menü → `party?.`.
- [x] **Fehler „can't access property r“ (Firefox):** Stapel vom Nutzer (Fehler-Seite) → `Color.copy` in
  scene/vipTanz3d.js update: Kachelfarbe `pastell[(i + j*2 + takt) % n]` — `takt` ist kurz negativ, solange der
  Taktstart in der Zukunft liegt (Liedanfang), der Rest einer negativen Zahl ist negativ → `pastell[-1]`. Jetzt
  `((x % n) + n) % n` und `Number.isFinite(takt)`. Folge war ein stehendes Bild (das Bild bricht vor dem Zeichnen ab).
  Mit dem Security-Rauswurf hatte es nichts zu tun. Die übrigen Takt-Rechnungen (technik.js) vergleichen nur mit `===`.

## Leistung — kompletter Check nach Runde 51–55 (Nutzer, 29.11.2026: „Performance schärfen, alles soll gleich aussehen“)

Gemessen mit Prüfstand-Skripten (perf.cjs: acht Szenen ohne Bildbremse; gruppen.cjs, sicht.cjs, schatten2.cjs, ab.cjs).
- [x] **Verdecktes nicht zeichnen** (saalSzene.js sichtOrt/sichtAus): Untergeschoss zeigt nur sich selbst (Zeichenaufrufe
  1000–1250 → 100–210), Dach ohne Spaßraum/Untergeschoss/Leute im Haus, Saal ohne Untergeschoss; Kamera-Leinwand ebenso;
  dort kein Schatten-Neurechnen; Figuren auf verdeckter Ebene ruhen. 624 Blicke Pixel für Pixel gleich (_sichtVergleich).
  Die Bühnentechnik bleibt auf dem Dach sichtbar (ragt über das Dach — im Vergleich gefunden).
- [x] **Party-Sachen vorab übersetzen** (teileVorbereiten: 16 Probe-Figuren, compileAsync fürs Hauptbild und fürs eigene
  Bild) + Shader-Diagnose nur beim Entwickeln: Standbild beim Kommen von 12 gekleideten Gästen 815 → 166 ms.
- [x] **Kleine Teile ohne Schatten** (unter 10 cm, nicht bei wechselnder Form): ~300 Schattenwerfer weniger, 0 Pixel anders.
- [x] **Matrizen**: Spiegel im Hauptbild ohne zweiten Durchgang; versteckte Gruppen (Saal unten in der Halle, ausgeblendete
  Bereiche) rechnen keine Matrizen — Anteil in der Halle 20 % → 12 %.
- Ergebnis (Mittel je Bild): Untergeschoss 15,2 → 1,8 ms, Dach 13,9 → 8,8 ms, Saal allein −7 % (A/B im selben Browser).
- [ ] Nicht gemacht (würde das Aussehen ändern oder ist zu riskant): Spiegel/Kamera-Leinwand seltener zeichnen, Figuren
  zusammenfassen, Nachbearbeitung statt Tonemapping im Material.

## Runde 55 — VIP-Schrift, Plakat, Halle, Haare, Dachterrasse, Lobby-Bar (Nutzer, 29.11.2026)

Gebaut in vier Strängen (Halle / Haare / Dachterrasse als Forks, der Rest im Hauptstrang); wartet auf Deploy (Backend mit).
- [x] **„VIP“ an der Glaswand** der VIP-Tanzfläche, vom DJ-Pult aus zu lesen (scene/vipTanz3d.js, 2,6 m, pulsiert im Takt).
- [x] **Plakat neben Kabine 4:** Titel und Zeile schrumpfen, bis sie in den Rahmen passen (kellerWaende.js plakatTextur).
- [x] **Halle der Abfahrt „krasser“:** Wand = Shader-Bildschirm mit fünf Motiven (scene/hallenWand.js; Wechsel alle 16
  Schläge, Sprung beim Drop, dunkel im Countdown), Lichtwirbel an der Decke, Warp im Schacht; **Quallen beim Drop**
  (scene/quallen.js, 12 Stück, 125–155 m vom Kern, 36 s). Lichtorgel aus Runde 53 entfernt (verdeckte die Wand).
- [x] **Haare:** scene/partyHaare.js — lange Haare als eine Masse mit Schwerkraft und Feder, Haaransatz mit Strähnen statt
  Topfschnitt-Rand, Zopf/Dutt/Irokese/Afro/Pony neu.
- [x] **Dachterrasse:** Feuerschale mit Bänken + Marshmallows (pk:marsh), Flaschendrehen auf Kissen (erweitert den Saal-
  Mechanismus, Aufgaben jetzt überall), Teleskop, Raketen-Rampe (pk:rakete), Lichterketten, Pflanzen. GEHEIMNISSE im
  Teleskop (Mondgesicht, Tänzer im Fenster) — nie ins Update-Log.
- [x] **Lobby 3 m tiefer (UG.z1 19,6) + Bar** an der Vorderwand (BAR3, Barkeeper keeperKeller, Bestellen wie oben; Server
  trinken prüft Ebene 4); mittlere Sitzecke und kleine Theke dafür weg.
- [ ] Offen: Aufgaben beim Flaschendrehen auch an den Saal-Ecken (meine/Fork-Wahl) — Rückmeldung; alle Zahlen von uns.

## Runde 54 — Rückmeldung zu Runde 53 (Nutzer, 29.11.2026)

- [x] **Hoodie-Kragen blieb nach dem Ausziehen hängen:** `teil()` in scene/partyTeile.js merkte sich nur Gruppen zum
  Aufräumen — Stücke direkt am Körper (Kragen, Kordeln, Nieten, Schnallen, Bauchtasche, Rucksack) blieben. Jetzt
  merkt sich `teil` jedes Mesh; gemessen 51 → 82 → 51 Meshes an der Figur.
- [x] **Umkleide: Drehen mit gedrückter Maus** (oder Finger) statt automatisch; die Kamera bleibt beim Öffnen stehen
  (`spiegelBlick`), beim Schließen steht man wieder wie vorher.
- [x] Karaoke-Leinwand: ist der Lobby-Bildschirm aus Runde 53 (bestätigt).

## Runde 52 — Liste vom Abend des 29.11.2026 (15 Punkte)

- [x] **Sprachchat automatisch an** (über Sitzungen): Wahl im Browser gemerkt (`Keller.jsx` SPRACH_AUTO), beim Betreten
  wieder an; Datenschutz angepasst.
- [x] **Feuerwehr / Krankenschwestern mit eigenen Abläufen** (Geheimnis, nie ins Update-Log): Feuerwehr löscht mit
  Wasserstrahlen am brennenden Sofa, die anderen stehen im Halbkreis vor der Tanzfläche (keine erhobenen Hände);
  Schwestern knien bei der umgekippten Person (liegt auf dem Rücken, `pk:partyfx umgekippt`), eine setzt die Spritze.
  Schwestern weiblich (Brust an der Uniform, lange Haare). Pause zwischen diesen Einsätzen 30 min (`EINSATZ_PAUSE_MS`).
- [x] **Lange Haare** als Platz „haare“ (5 Farben, frei für alle); Barkeeperin auf dem Dach und Schwestern tragen sie.
- [x] **Flut:** kein Klospülen mehr; freie Tiere wegschubsen (`pk:tierSchubs`), besetzte weich; Tier dreht mit dem
  Sitzenden (vorher 180° verdreht), Ente: man sitzt hinten auf dem Rücken, Flamingo-Hals vorn.
- [x] **Liegen auf dem Rücken:** Ursache war die Drehfolge — „YXZ“ wurde im selben Bild auf „XYZ“ zurückgesetzt.
- [x] **Playlists:** beim Hinzufügen alle als Favoriten + Ordner (Häkchen und Feld im Pult).
- [x] **Kellerwände:** Schaumstoff (Kabinen), Tapete (Flur/Lobby), Lichtleisten, vier Plakate (`scene/kellerWaende.js`).
- [x] **WC-Musik leiser bei geschlossener Tür.**
- [x] **Leinwand-Video im Untergeschoss** nicht mehr durch die Wände (Video-Ecken im Keller aus).
- [x] **Stöhnen aufnehmen:** Reiter „VIP“ oben, Countdown 3-2-1, Zeitbalken, Musik während der Aufnahme aus.
- [x] **Eine Umkleide:** Blob-Felder (`ui/BlobFelder.jsx`) in der Party-Umkleide, Musik läuft weiter; man betritt den
  Keller ohne Hut/Outfit/Accessoire des Blobs (`kellerSkin`), die erste Wahl dort zählt.
- [x] **Armreifen/Schweißbänder** am Unterarm (`av.armPunkte` aus `blobRig.js`).
- [x] **Teufelsschwanz** schwingt nach eigener Uhr, nicht mehr im Takt.
- [x] **Laden:** Reiter Abo & VIP-Pass zuerst (Startseite, beide Kästen zu — auch beim Klick auf den Reiter), dann
  Kronkorken, dann Designs.
- [ ] **Ideenliste** (Schuhe, Hosen, …) dem Nutzer am Ende der Runde geschickt — nichts davon gewählt.
- [ ] Aus Runde 51 weiter offen: Lesart „Karaoke auch eine Leinwand unten“.

## Runde 51 — Liste vom 29.11.2026 (9 Punkte) + Kronkorken (Website-Währung)

- [x] **Flut:** Schwimmtiere sind Hindernisse; E setzt einen hinein (je Tier eine Person), Strömung + Paddeln, beim
  Aussteigen treibt das Tier von dort weiter. Server `schwimmtier` / `pk:tier`, Browser `tierVon`, `tierOrt`.
- [x] **VIP-Glasfläche bei Events:** wer beim Abheben auf ihr steht, wird vorn auf die Tanzfläche gesetzt und fährt mit
  (meine Wahl statt „mitnehmen“: die Fläche hängt vor der Luke). Rückmeldung offen.
- [x] **Lücke zwischen Schaumkanone und Stange:** Kanonen 0,55 m neben der Tanzfläche → 1,3 m frei.
- [x] **Auf Tische und Sofas springen:** Saal, VIP, Lobby, Karaoke-Bänke (`moebel.js`); unten duckt man sich.
- [x] **„Karaoke auch eine Leinwand unten“:** = Bildschirm mit Lied und DJ in der Karaoke-Lobby (gebaut Runde 53,
  vom Nutzer am 29.11. bestätigt).
- [x] **Feuer mit der Kippe → Feuerwehr (Stripper), Krankenwagen (Krankenschwestern):** Geheimnisse, Ablauf der Razzia
  mit `room.razzia.art` (polizei | feuerwehr | sanitaeter); Feuer = Kippe am Sofa einer Sitzecke + F; Krankenwagen ab
  Rausch 5,5; gemeinsame Pause 8 min. Nie im Update-Log erklären.
- [x] **Barkeeperin auf dem Dach** (Tresen 0,5 m nach vorn).
- [x] **Tanzen = volles Lauftempo.**
- [x] **Mehr Accessoires und Kleidung:** elf Stücke für Kronkorken (`teile.js LADEN`, neuer Platz `ruecken`).
- [x] **Eigenes Stöhnen für die Peitsche (VIP):** Aufnahme im Menü „Ton“, bleibt im Browser, Server nur im Arbeitsspeicher
  (`pk:stimme`); Datenschutz ergänzt.
- [x] **Spielzeit → Kronkorken:** 1 je aktiver Minute (Tagesgrenze beim Konto).

## Runde 50 — Namen nur vorn am Pult, Kamera-Knopf, Funkenwasserfall (Nutzer, 28.11.2026)

Drei Punkte des Nutzers. Gebaut und im Prüfstand angesehen (`r50a`–`r50c.cjs` im Scratch); nur Frontend (der Server kennt
`kamera` seit Runde 44). Tests: Frontend Partykeller 154 + Look-Prüfung (neu `runde50.test.js`).

- [x] **„Namen von der Leinwand oben entfernen, wenn wir unten schon haben“**: Wer auflegt, steht vorn am Pult
  (`pultMalen`). Leinwand (`schirmMalen`: `obenTitel`/`obenZeile`) und LED-Wand nennen den DJ nicht mehr — nur noch
  „Wunsch von …“, wenn das Lied nicht vom DJ selbst kommt; ohne Lied „Gleich geht’s los“ statt „X legt gleich auf“.
  Die Bildschirme im Spaßraum (`infoMalen`) zeigen den DJ weiter (dort gibt es kein Pult).
- [x] **„Die Kamera selber auch umschalten können als DJ“** (ging bisher nur im Tablet unter „Licht“): Knopf „Kamera“ auf
  der Knopfleiste am Pult (bei den Schaltern), jeder Druck die nächste Einstellung (Automatisch → DJ → Publikum →
  Drohne), die Kappe leuchtet in der Farbe der Einstellung (`KAMERA_FARBEN`), Hinweis „Kamera: …“. Schnell
  hintereinander gedrückt zählt die eigene letzte Wahl 1,5 s lang (der Stand vom Server kam sonst erst danach). Die
  Leiste ist enger geworden (0,235 m statt 0,285): Schon die 13 Knöpfe standen an beiden Enden über die 3,5 m hinaus.
- [x] **„Beim Funkenvorhang maybe auch von oben die Funken?“**: Funkenwasserfall aus einer Leiste unter der Decke genau
  über der Linie des Vorhangs (`vorhang.oben`, 28 Düsen, fährt bei „Dach auf“ mit der Decke weg), 0,35 s nach den
  Fontänen, als Welle von der Mitte nach außen; Glut sinkt mit höchstens 5,5 m/s, flattert, wird orange. Fliegt die
  Bühne, regnet es von der Oberkante der Leinwand (`fxFahrt.schirm`).
- Meine Entscheidungen (Rückmeldung offen): Knopf am Pult statt eigener Taste; auch die LED-Wand ohne DJ-Namen
  (nicht nur die Leinwand); Wasserfall auch unterwegs aus der Leinwand.

## Runde 49 — Achterbahn ohne Bremsen, keine Balken im Zug, Trichter-Einfahrt, Festwiese, hinsetzen/hinlegen (Nutzer, 28.11.2026)

Drei Punkte des Nutzers. Gebaut und im Prüfstand angesehen (`r49a.cjs` Fahrt, `r49b.cjs` Sitzen/Liegen im Scratch);
wartet auf Deploy (Backend muss mit: `BAHN_RUNTER_MS` 165090, Aktion `pk:haltung`). Tests: Backend partykeller 232 (neu
`runde49.test.js`), Frontend Partykeller 151 + Look-Prüfung (neu `runde49.test.js`, angepasst `achterbahn.test.js`).

- [x] **„Die erste Spirale schneller, nicht stoppen, nicht abbremsen (Weltall), genauso beim Wasser“**: In beiden
  Hallen bleibt die Energiehöhe = Höhe + fester Wert (Wasser 29,4 → gut 24 m/s, Weltraum 31 → knapp 25 m/s; vorher fiel
  es auf 10 bzw. 8,5 m/s). Damit der Weltraum trotzdem gut 12 s dauert, fährt man dort eine Runde wie ein Stadion um die
  Erde (`achterbahn.js WELTRAUM`, `weltraumPunkte`): Rolle auf der Einfahrts-Geraden, Bögen im Süden und Norden, unter
  der Einfahrt 12 m tiefer hindurch und durch die Südwand hinaus, neuer Tunnel aufs Feld bei z −240. Erde, Ringplanet und
  Station sind umgezogen (`achterbahnHallen.js`, nachgerechnet 5,7–12 m Luft). Unterwasser dauert dadurch nur noch gut
  4 s (Test von 8 auf 3,5 s), die ganze Schiene 144,6 s.
- [x] **„Man fährt oft durch die Balken der Achterbahn“** — nachgerechnet zwei Ursachen: (1) der 16 m lange starre Zug
  in Senken: Die Schiene kam vorn/hinten bis 2,6 m durch die Tanzfläche (22 s der Fahrt) → `SCHIENE_TIEF` 2,2 statt
  1,25 (Fahrwerk mit Mast unter dem Drehpunkt), Lift unten als Bogen mit 22 m, Trichter unten 19,5 statt 17 m; jetzt
  höchstens 5 cm. (2) Stützen standen im Weg (Helix-Zufahrt über der unteren Windung, Trichter-Einfahrt, Beine des
  Trichters) → `achterbahn.js stuetzen()` rechnet alle Stützen und lässt jede weg, durch die die Hülle des Zugs
  (`ZUG_HUELLE`, mit Leinwand) irgendwann fährt (`zugKreuzt`); im Trichter trägt die Wand (Konsolen).
- [x] **„Beim Trichter fährt man durch eine Nebelwand, die lila ist“**: Der Zug kam von außen durch die dunkle
  Kegelwand (bis 41 m hoch, ringsum). Jetzt läuft der obere Rand wie eine Schraube eine Runde hinunter
  (`trichterRand`, Stufe gut 50° hinter der Einfahrt): Die Auffahrt kreuzt die Wand dort, wo der Rand eine Windung tiefer
  liegt. Wand 4 statt 2,3 m hinter der Schiene (die Ecken der sich drehenden Fläche ragten unten hindurch). Ringe nur so
  weit, wie die Wand reicht, Rand als Rohr entlang der Schraube.
- [x] **„Bei der 2. Spirale und beim Trichter mehr Sachen — man fährt ins Void“**: `feld.js` (was wo steht, rein) +
  `scene/feld3d.js`: 12 Leuchtringe um die Schrauben (Lauflicht, Halbmesser 11,5 — der Zug rollt hindurch), 8 Masten mit
  farbigen, auslaufenden Suchscheinwerfern (ohne Verlauf sahen sie aus wie graue Stangen), Riesenrad und vier Festzelte am
  Trichter, Discokugel mit Lichtflecken im Trichter (die Lichtsäule darunter wirkte wie ein Rohr — wieder heraus),
  sieben Heißluftballons, 900 Lichter auf der Wiese. Test: nichts davon im Weg des Zugs.
- [x] **„Hinsetzen / hinlegen können“**: Server `keller.js haltung` (Aktion `pk:haltung`, `p.haltung` "sitzt" | "liegt"
  | null; nur wer frei steht; loese/Stange/Geräte/Bulle/Rutsche/… setzen es zurück; Tanzen und Loslaufen > 0,3 m stehen
  auf). Seite: Taste H wechselt stehen → sitzen → liegen → stehen, Lauftaste steht auf, zwei Knöpfe im Tänze-Rad, Kasten
  H in der Leiste, „Aufstehen“ am Handy. Sitzen am Boden: Clip „sit“ mit gestreckten Beinen (`blobRig.js streckeBeine`,
  neu), Halter 0,33 m tiefer; Liegen: auf dem Rücken wie nach dem Hinfallen. Fährt auf der Tanzfläche mit.
- [x] **Nachtrag (Nutzer: „hab einen moan sound (growling) hinzugefügt als Geräusch, wenn man von der Peitsche
  geschlagen wird“)**: `klang-lieferung/182014__safadancer__sex-groaning-3.wav` in drei Stöhner geschnitten (0,25 / 1,62 /
  5,12 s, je ~1 s, Spitze −1 dB, Ogg mono → `public/media/spieleabend/klang/stoehnen-1..3.ogg`, Quelle in der README,
  Lizenz noch zu bestätigen), `sound.js stoehnen()`, in `Keller.jsx` 0,42 s nach dem Hieb dort, wo der Getroffene steht —
  nur bei Treffern. Eigener Regler „Stöhnen beim Peitschenhieb“ (`toene.js`). Prüfstand `r49c.cjs`: Treffer → Knall + Schlag
  bei 0,28 s, Stöhnen bei 0,44 s; ins Leere nur der Knall.
- Meine Entscheidungen (Rückmeldung offen): eine Taste H für beides (statt zwei), Unterwasser jetzt kurz (gut 4 s),
  Weltraum als Runde um die Erde, Festwiese mit Riesenrad/Zelten/Ballons/Discokugel (die Auswahl ist von mir).

## Runde 48 — Bett, Effekte unterwegs, DJ-Wechsel mitten im Lied, Lichtshow des DJs je Lied (Nutzer, 28.11.2026)

Vier Punkte des Nutzers. Gebaut und im Prüfstand angesehen (`r48a`–`r48d.cjs` im Scratch); wartet auf Deploy (Backend
muss mit). Tests: Backend partykeller 227 (neu `runde48.test.js`), Frontend Partykeller 150 (neu `runde48.test.js`).

- [x] **Lichtshow des DJs je Lied** (Nutzer: „Lichtshow meinte ich eigentlich für den DJ speichern pro Lied statt einer
  selbstentschiedenen“ — die automatische Show aus Runde 47 ist wieder ganz heraus): `lichtshow.js` (schrittAus,
  grundstellung, fuegeAn, liedStelle), Aufnahme in `Keller.jsx` (alles, was über `partySenden` und die Pult-Knöpfe an
  Licht und Effekten geht, mit der Stelle im Lied; vorneweg die Grundstellung bei t 0; endet das Lied, wird gemerkt),
  Speicher `prefs.js merkeShow` (im Browser, 60 Lieder × 400 Schritte — nicht am Konto: die Sammlung dort hat 64 KB),
  Tablet „Licht“: Aufnehmen / Fertig / Verwerfen / Neu aufnehmen / Löschen. Abspielen am Server: Aktion „show“ (nur
  der DJ, für das laufende Lied ODER das, das im Übergang hereinkommt — sonst fehlten mit 8 s Übergang die ersten
  Sekunden), `party.js sauberShow/showFaellig/showNaechster`, `keller.js showPlanen` (Timer je Schritt; Einstellungen
  gelten auch nach Vorspulen, Effekte nur, wenn sie höchstens 1,5 s vorbei sind). Prüfstand: aufgenommen bei 5,8 / 7,3 s,
  beim nächsten Auflegen vom Server bei 5,8 / 7,3 s des Lieds abgespielt.
- [x] **Effekte unterwegs** (`scene/technik.js`, `scene/effekte.js`): Konfetti, Seifenblasen, Luftballons, Schaum (samt
  Flocken) hängen an der Tanzfläche (`flaeche`) und fahren bei „Dach auf“, Abfahrt und Achterbahn mit; Flammen, CO₂
  (unterwegs als Säulen nach oben), Funken, Funkenvorhang und Nebelstoß kommen unterwegs aus der Vorderkante der
  fliegenden Plattform des DJs (`fxFahrt`, ihre Teilchen bleiben in der Welt). Die alten Ausgleiche mit `flugHoch`
  sind dafür weg (Ballons lagen bei der Abfahrt vorher unten im Saal).
- [x] **DJ wechselt mitten im Lied** (`party.js DJ_WEG_MS`/`amPult`, `keller.js trennen`): Ursache — riss die Verbindung
  des DJs ab, galt das Pult sofort als frei; wer am Pult das Tablet öffnete, wurde automatisch DJ. Jetzt wartet das
  Pult 60 s (Stand `djWartet`, der Browser zählt ihn als da). Prüfstand: „Pruefer ist kurz weg — das Pult wartet noch
  eine Minute.“ (Andere, gewollte Wechsel bleiben: der DJ setzt sich, spielt ein Gerät, nach 5 Liedern die Schlange.)
- [x] **Aufs Bett springen** (`ebenen.js BETT_OBEN/BETT_ZONE/aufBett/inBettZone`, `begrenzeOben(…, mitBett)`, Server
  `aussen.js OBEN[2]`, `saalSzene kollision` und Höhe): Ohne Sprung bleibt man an der Bettkante, im Sprung kommt man
  über die Kante auf die Matratze (0,5 m); dort zeigt ein Sprung nur, was über die Matratze hinausgeht (kein Kopf in der
  Decke), am Rand steigt man herunter.
- Meine Entscheidungen (Rückmeldung offen): Shows nur im Browser (nicht am Konto), eine Minute Wartezeit am Pult,
  Grundstellung der Show gilt ab Liedanfang, Effekte unterwegs aus der Vorderkante der Bühne.

## Runde 47 — Leinwand auf der Achterbahn, Lichtshow zum Lied, Klaps als Soloaktion, Abstimmen über den DJ (Nutzer, 28.11.2026)

Vier Punkte des Nutzers. Gebaut und im Prüfstand angesehen (`r47a`–`r47c.cjs` im Scratch); wartet auf Deploy (Backend
muss mit). Tests: Backend partykeller 221 (neu `runde47.test.js`, `runde29` Klaps angepasst), Frontend Partykeller 150
(neu `runde47.test.js`).

- [x] **Leinwand auch auf der Achterbahn** (`achterbahn.js bahnStand.schirm`, `scene/technik.js schirmSoll`): Sie ragt
  6,7 m über den Boden, das Tor in der Rückwand ist 5,6 m hoch — also erst hoch, wenn der Zug ganz draußen ist
  (`torZu − TOR.zuNach`, gut 17 s nach dem Start), dann die ganze Fahrt oben (Video darauf), nach der Landung versinkt
  sie. Nachgerechnet (Test): in den Röhren höchstens 7,6 m von der Mitte (Halbmesser 8), zu den Hochhäusern mindestens
  4,3 m. Prüfstand: im Haus 0, ab 17 s oben, Bilder in der Tunnelröhre und in der Glasröhre.
- [x] ~~**Lichtshow zum Lied**~~ (in Runde 48 wieder heraus: gemeint war die Show des DJs je Lied) (`lichtshow.js showAbschnitt/showLicht/liedSchlag`, in `scene/technik.js` angewandt, Server-
  Schalter `show`, von Anfang an an, Tablet „Licht“): Abschnitte intro (16 Schläge), haupt (Phrasen zu 32, zwei Bilder im
  Wechsel, Blitz-Wirbel in den letzten 4), pause, aufbau (16 Schläge: heller, Kegel zur Mitte, Blitz schneller, letzter
  Schlag dunkel), drop (32: weißer Schlag, alles an, Farben springen, Flammen alle 8 Schläge). Mit Dropzeit (oder
  angezähltem Drop) liegen Pause und Aufbau genau davor; ohne: Kreislauf haupt, haupt, pause+aufbau, drop. Die Schalter
  des DJs (Laser, Kegel, Kugel, Flammen) gelten weiter, Blitz nimmt die höhere Stufe; „Blitzlicht dämpfen“ dämpft auch
  den weißen Schlag. Prüfstand (Dropzeit 30 s, 128 BPM): intro → pause → aufbau → dunkel → drop → haupt.
- [x] **Klaps als Soloaktion** (`keller.js zuzweit` ohne Frage, `solo: true`; Szene `zwei(…, solo)`): nur bei
  Riesen-Hintern, nicht an jemanden, der sitzt; der Klatschende geht im Bogen hinter die Person (1,05 m), holt über die
  Schulter aus und trifft bei 0,8 s (dann der Ton), dort wackelt der Hintern (`ctx.klaps` in `partyTeile.js`) und die
  Person hüpft (`zuckt`). Das Namensschild bleibt wie bei allen Gesten am eigentlichen Platz.
- [x] **Abstimmen über den DJ** (`party.js abstimmen`, `ui/DjAbstimmung.jsx` im Tablet und im Menü „Leute“, LED-Wand oben
  rechts): skip ab 50 %, kick ab 60 % der Gäste im Saal (ohne DJ), je mindestens 2; Stimmen gelten für das Lied bzw. den
  DJ, wer geht, nimmt seine mit; abgewählt = 5 min nicht auflegen (weder Pult noch Schlange); den Betreiber nicht. Der DJ
  sieht im Tablet, wie es steht.
- Meine Entscheidungen (Rückmeldung offen): Schwellen 50/60 % mit mindestens zwei Stimmen, 5 min Sperre, Betreiber
  geschützt, Lichtshow von Anfang an an und ihre Abschnitte/Längen, Klaps nur von hinten.

## Runde 46 — Hof größer mit Hüpfburg, Bierpong mit Zügen, Airhockey, Tablet-Knöpfe, Kippboden, Wände (Nutzer, 28.11.2026)

Sechs Punkte des Nutzers. Gebaut und im Prüfstand angesehen (`r46a`–`r46d.cjs` im Scratch, Airhockey mit künstlicher
Verzögerung im Netz); wartet auf Deploy (Backend muss mit). Tests: Backend partykeller 214 (neu `runde46.test.js`),
Frontend Partykeller 140 (neu `runde46.test.js`).

- [x] **Hof größer, Hüpfburg dorthin** (`aussen.js HOF/FLAECHEN hofVorn/zoneBei` — Frontend und Server gleich,
  `huepfburg.js`, `scene/aussen3d.js`): Nach links geht es nicht (Portal der Achterbahn), also nach vorn bis kurz vor die
  Fahrbahn: z 13,4 → 20,4. Neue Mauer zum Gehweg (x −20,62…−20,32, 2 cm neben der Schale des Saals), die Raucherecke
  bleibt an der Hoftür (Lichterkette endet an einem Mast), Liegen und Getränkekisten an der neuen Vordermauer, zweite
  Lichterkette daran. Hüpfburg 6 × 4,4 m (vorher 4,8 × 3,85) vorn zwischen Pool und Mauer, Öffnung zur Hoftür; gebaut
  jetzt in `aussen3d.js` (Hindernisse über `huepfWaende`), sichtbar wie der Spaßraum (`spassSicht`). `zoneBei` prüft
  seitdem zuerst „links der Hauswand“ — sonst wäre der vordere Hof „Straße“.
- [x] **Bierpong: Züge** (`bierpong.js darf/wurf/sicht`, `keller.js pongEnde/pong`): Nach jedem Wurf ist das andere Ende
  dran; steht dort niemand, darf man allein weiter. Ein Ball zur Zeit (`FLUG_MS` 800). Wer außer der Reihe wirft, bekommt
  „Das andere Ende ist dran.“; wer verloren hat, fängt das nächste Spiel an. Jedes Spiel trägt seinen Aufbau-Zeitpunkt
  (`seit`) — die Seiten verwerfen ältere Stände (`standNeuer`). Ursache der Fehler: Ein zweiter Wurf überschrieb den
  ersten in der Luft (ein Ball für alles); dessen Becher blieb in der Warteliste und stand für immer da. Jetzt drei Bälle
  (`scene/bierpong3d.js`), Streifen am Ende leuchtet für die Seite, die dran ist, Fadenkreuz sagt es (`zugVon`).
- [x] **Airhockey: Schläge aus dem Browser** (`airhockey.js puckLauf/schlage/schlag/weiche/torWart`, `hockey.js`
  gleiche Rechnung, `scene/hockey3d.js`): Der Browser rechnet den Puck vom letzten Stand (mit `ts`, `v`) bis jetzt weiter,
  stößt ihn am eigenen Schläger und an den anderen (Stelle und Tempo laut Server) und meldet eigene Schläge
  (`{ art: "schlag", n, t, p, v }`). Der Server prüft (≤ 350 ms alt, eigene Hälfte, nahe seinem Puck), übernimmt und rechnet
  bis jetzt nach; mit dem Schläger einer solchen Seite (`selbst`, beim Antreten gemeldet) stößt er selbst nicht mehr. Tore
  gegen sie warten 250 ms (`TOR_GNADE_MS`) auf einen Schlag von davor. Dazu: an der Bande eingeklemmt weicht der Schläger,
  in der Pause bleibt er vor dem liegenden Puck. Prüfstand: 240 ms Hin und Rück → 13 Schüsse aufs Tor, 0 Gegentore;
  120 ms → ein Tor, schräg neben dem Schläger vorbei.
- [x] **Tablet: vier große Knöpfe, Extras nur zum Ereignis** (`ui/PartyPult.jsx`, `ui/KellerMenue.jsx` mit `flugArt`):
  Drop, Dach auf/Landen, Abfahrt/Wieder hinauf, Achterbahn groß; Salve + Ufo nur bei „Dach auf“ oben, Druckwelle nur
  unten bei der Abfahrt — vorher stand die Salve während der Abfahrt da. Im Menü „Events“ genauso.
- [x] **Kippboden ohne Feuerwerk** (`scene/saal.js dachFl`): Der Kippboden lief als Flug mit Zeit und „runter“ — das Dach
  startete damit die Raketen von „Dach auf“. Prüfstand: Dach auf 12 Raketen, Kippboden 0 (`__pkSzene._raketen`).
- [x] **Knöpfe durch Wände** (`raeume.js raumBei/raeumeBei/erreichbar`, `saalSzene zielIm → imRaum`): Jedes Ziel unter dem
  Fadenkreuz muss im eigenen Raum liegen (Saal, Klo, Straße, Hof, Spaßraum, Empore, die VIP-Zimmer); in einer Tür zählen
  beide Räume. Gemerkt wird dafür der letzte Treffer des Strahls (`zielTreffer`), bei Personen ihre Stelle.
- Meine Entscheidungen (Rückmeldung offen): Hof nach vorn statt zur Seite, Größe und Lage der Hüpfburg, Lichterkette;
  ein Wurf je Zug beim Bierpong (keine zwei Bälle je Seite, keine Extraregeln); Verlierer fängt an.

## Runde 45 — Tornado, Flut, Ufo, Hüpfburg, Hau den Lukas, Gewitter, größeres Untergeschoss, DJ ans Pult (Nutzer, 27.11.2026)

Liste des Nutzers (Vorschläge 5, 6, 7, 10, 12, 20 plus zwei Wünsche). Gebaut und im Prüfstand angesehen (`r45a`–`r45e.cjs`
im Scratch); wartet auf Deploy (Backend muss mit). Tests: Backend partykeller 205 (neu `runde45.test.js`), Frontend
Partykeller 134 (neu `runde45.test.js`, `wetter.test.js`), Website 97.

- [x] **DJ ans Pult** (`keller.js djAnsPult`, bei jedem Senden geprüft): Wer neu DJ wird (Schlange, Tablet), wird vom
  Server gelöst (Sofa, Stange, Geräte, Bett, Kreuz, Bulle …) und bekommt `pk:zumPult`; die Szene stellt ihn hinter das
  Pult (`zumPult`), fliegt die Bühne, steht er auf ihr. Geprüft: aus Kabine 4 im Untergeschoss direkt hinter das Pult.
- [x] **Untergeschoss größer** (`ebenen.js UG/KABINEN/LOBBY_ECKEN/KELLER_HINDERNISSE`, Server `aussen.js`, `keller3d.js`):
  x −6,2…18,8, z 3,4…16,6 (unter den Gehweg); vier Kabinen (zwei neu links, alle 6,3 m tief — die Rückwand 10 cm vor dem
  Schacht der Tanzfläche), Lobby 25 × 6,6 m mit drei Sitzecken, Theke, Leuchtschrift und Tafel „Jetzt in den Kabinen“;
  der Aufzug als Schacht in der Ecke (Tür unverändert). Ein Test vergleicht Flächen und Kabinen mit dem Server.
- [x] **Gewitter / Regen** (`wetter.js` rein, `scene/wetter3d.js`, `dach.js wetter`): je Viertelstunde 40 % Wetter, davon 40 %
  Gewitter (3–6 min), alles aus der Serverzeit. Regen als Striche um die Kamera (Shader, ein Aufruf) nur im Freien
  (Straße, Hof, Dach, über den Dächern), Wolkendecke statt Sternen, Blitze 180–340 m weit mit Nachflackern (2 in 0,2 s;
  gedämpft nur schwach), Donner mit Schalllaufzeit; Regen- und Donnerton = CC0-Aufnahme „Rain + Long Thunder“ der Farm.
- [x] **Hau den Lukas** (`lukas.js`, Server `lukas`/`LUKAS`/`lukasKraft`, `scene/lukas3d.js`, `ui/LukasMesser.jsx`): frei
  vorn rechts im Spaßraum (zuerst an der Hofmauer — dort sind Stufen und das Fenster), Gerät wie Greifautomat
  (`p.geraet.art "lukas"`), Kraftmesser aus der Serverzeit, Schlag zählt höchstens 0,45 s zurück, Hammer an den Händen,
  Klotz, Lämpchen, Glocke ab 99 (Ton erzeugt), Tafel mit 8 Plätzen.
- [x] **Hüpfburg** (`huepfburg.js`, `scene/huepfburg3d.js`): vorn links im Spaßraum, vor den Stufen (seit Runde 46 im Hof); auf dem Polster hüpft
  man von selbst, Leertaste ×1,8; Öffnung zur Raummitte, Wände als Hindernisse.
- [x] **Tornado** (`tornado.js`, `scene/tornado3d.js`, Server event `tornado`): 13 s; wer beim Sog auf der Tanzfläche steht,
  kreist bis 5,8 m hoch und landet woanders auf ihr; Sturm-Ton erzeugt.
- [x] **Flut** (`flut.js`, `scene/flut3d.js`, Server event `flut`): 64 s, Pegel 1,1 m, Schwall durch die Tür, sechs
  Schwimmtiere, Ringe um Watende, Waten 55 % Tempo; während der Flut kein Dach auf/Achterbahn/Kippen/Abfahrt/Tornado.
- [x] **Ufo** (`ufo.js`, `scene/ufo3d.js`, Server event `ufo`): nur wenn die Tanzfläche über dem Dach schwebt, einmal je Flug;
  der Server wählt einen Gast auf der Tanzfläche (nie den DJ); Strahl hinauf, Runde über der Stadt mit Blick aus dem Ufo,
  Absetzen auf der Straße vor dem Eingang. Ton erzeugt.
- Meine Entscheidungen (Rückmeldung offen): Lage von Hüpfburg und Lukas im Spaßraum (damit nur mit Pass — der Hof ist neben
  dem Pool voll), Häufigkeit und Dauer des Wetters, Lobby-Möbel, Event-Dauern, Ufo als Knopf (nicht von selbst).
  **Fehlende Aufnahmen:** Glocke, Sturm, Ufo sind erzeugt (glocke.ogg/sturm.ogg im Klang-Ordner würden sie ersetzen).

## Runde 44 — Ein Bildschirm im Spaßraum, VIP-Fläche an Seilen, VIP-Pass hervorgehoben, Kamera-Leinwand, Funkenvorhang (Nutzer, 27.11.2026)

Liste des Nutzers (fünf Punkte, davon Vorschläge 1 und 2 vom 27.11.). Gebaut und im Prüfstand angesehen (`r44a`–`r44e.cjs`
im Scratch); wartet auf Deploy (Backend muss mit). Tests: Backend partykeller 199 (neu `runde44.test.js`), Frontend
Partykeller 125 (neu `kamera.test.js`), Website 97.

- [x] **1 · Ein Bildschirm im Spaßraum** statt drei: über der Jukebox an der Rückwand, dafür 3,2 × 1,8 m (`spassraum3d.js`).
- [x] **2 · VIP-Fläche ohne Stelzen, an Seilen von der Decke** (`vipTanz3d.js`): Senkrecht ging nicht — bei „Dach auf“
  fahren die vordere Klappe (bis z 11,1, knapp unter der Decke) und ihre Traverse (bis z 9,3) über die Fläche. Deshalb
  sechs Schrägseile von Haltern unter dem Glasrand zu Ankern an der festen Decke neben der Luke (x ±10,4). Nachgerechnet:
  unter den Traversen ≥ 0,7 m, unter den Scheinwerfern 1,3 m, unter den Laufschienen der Klappen 0,35 m Luft. Die zwei
  Seile am Pfad laufen jetzt schräg nach vorn zu z 11,45 (vorher senkrecht bei z 10,3 — die offene Klappe fuhr durch sie).
  Keine Hindernisse mehr unter der Fläche.
- [x] **3 · VIP-Pass im Laden** umrandet und farbig wie das Abo: Rand, getönte Fläche, Schein und gefüllter Knopf in der
  Farbe des Partykellers (`Laden.jsx VipAbschnitt`; CLAUDE.md 4d: „die beiden Abo-Kästen im Laden“).
- [x] **4 · Kamera-Leinwand** (Vorschlag 1; `kamera.js` rein + Test, `scene/kamera3d.js`, Server `party.kamera`):
  - Unten rechts an der LED-Wand (`technik.js KAMERA_WAND`, spiegelbildlich zum Video), beim Fliegen rechts neben dem
    Video auf der Leinwand der Bühne (`SCHIRM` 8,4 statt 6,4 m breit, Pfosten hinter der Leinwand bei x ±1,6 — dort
    schwenkt keiner der Scheinwerfer der hinteren Traverse). Schild „● DJ-KAMERA / PUBLIKUM / DROHNE“ oben links im Bild.
  - Einstellung des DJs im Tablet unter „Licht“: Automatisch · DJ · Publikum · Drohne (`regler kamera`, bleibt beim
    DJ-Wechsel). Automatisch: im Saal alle 12 s DJ ↔ Publikum, beim Drop das Publikum, bei jedem Flug (Dach auf,
    Abfahrt, Achterbahn, Kippboden) die Drohne. Fahrten aus der Serverzeit: alle sehen dasselbe Bild.
  - Drohne: im Saal eine Ellipse unter Traversen/Kugel und vor der VIP-Fläche, innerhalb der Luke (steigt bei „Dach auf“
    durch die Öffnung mit), über dem Dach weiter draußen; hinter der Bühne steigt sie und schaut über die Leinwand
    (sonst sah sie deren Rückseite). Abfahrt: durch das Loch im Boden. Achterbahn: fliegt hinter dem Zug her.
  - **Wertung** nicht mehr an der LED-Wand, sondern vorn am Pult (Anzeige mitten auf der LED-Front: Name, Sterne,
    Schnitt, Stimmen; nur mit DJ). Meine Lesart von „im Mischpult“: das Pult im Saal, nicht der Reiter „Ton“ im Menü.
    Die DJ-Schlange steht weiter neben dem Video.
  - Kosten gemessen: ein Kamerabild 3–6 ms im Browser (200–360 Zeichenaufrufe, kaum Pixel). Deshalb 24 Bilder/s statt
    jedes Bild, unter 45 Bildern/s 12, unter 28 nur 6; nur wenn eine Leinwand im Blick ist; im Saal Sichtweite 48 m;
    erst nach der Vorbereitung des WC-Spiegels (gleiche Programm-Varianten); im Sparmodus aus. Ungebremst gemessen:
    217–228 Bilder/s ohne, 167–179 mit Kamera.
- [x] **5 · Funkenvorhang** (Vorschlag 2; Effekt `vorhang`, `effekte.js`): 28 Fontänen an der Bühnenkante über die ganze
  Breite des Podests (±8,1 m), Welle von der Mitte nach außen, im Takt höher, 5,5 s. Vor dem Pult stehen sie auf der
  Plattform des DJs und fliegen mit. Knopf nur im Tablet (Effekte) — auf der Knopfleiste am Pult ist kein Platz mehr
  (wie Blender und Schaum).
- Meine Entscheidungen (Rückmeldung offen): Lage und Größe der Kamera-Felder, Kamerafahrten und Wechsel alle 12 s,
  Seilführung (sechs Schrägseile), Dauer und Dichte des Vorhangs, welcher der drei Spaßraum-Bildschirme bleibt.

## Runde 43 — Leinwand fliegt mit, Bildschirme im Spaßraum, VIP-Pass im Laden, Vollbild (Nutzer, 27.11.2026)

Gebaut und im Prüfstand angesehen (`r43a`–`r43d.cjs` im Scratch); wartet auf Deploy (nur Frontend).

- [x] **Leinwand auf der Bühne** (`technik.js SCHIRM`, 6,4 × 3,6 m, Unterkante 2,9 m über der Bühne, 40 cm vor ihrer
  Hinterkante): fährt bei „Dach auf“ und der Abfahrt mit dem Geländer aus der Bühne hoch (nicht bei Achterbahn und
  Kippboden), oben Titel und DJ, darunter das Video-Feld 4,8 × 2,7 m. Steht sie ganz oben, schließt das Loch der
  LED-Wand und `flugLoch` öffnet; `videoEcken` liefert dann ihre Ecken, auch über dem Dach.
- [x] **Drei Bildschirme im Spaßraum** (über der Jukebox, linke Wand vorn, Hofmauer links neben der Tür): Titel und
  wer am Pult steht bzw. wer es gewünscht hat; ein gemeinsames Bild (`technik.infoTex`).
- [x] **VIP-Pass im Laden** unter dem Premium-Abo (`Laden.jsx VipAbschnitt`, Texte `ladenTexte.js vip`, `AboPanel
  plan="vip"`): ruhig ohne Schein, Marke in der Farbe des Partykellers, Hinweis „eigenes Abo, hat mit dem Premium-Abo
  nichts zu tun“. Rückkehr von Stripe `/laden?vip=ok` klappt ihn auf. In der Liste (auch AGB) steht jetzt die
  gläserne Tanzfläche bei der Lounge; Stand der Rechtstexte 27.11.2026.
- [x] **Vollbild-Knopf** in der Leiste neben dem Ton (ganze Seite, damit Dialoge und Video sichtbar bleiben).

## Vorschläge 27.11.2026 (Nutzer: „noch mehr Sachen, die man adden könnte“ — Wahl offen, nicht von selbst bauen)

Nummern wie dem Nutzer gegeben. **Gewählt und gebaut: 1 und 2 (Runde 44), 5, 6, 7, 10, 12, 20 (Runde 45).** **Show:** 1 Kamera-Leinwand (DJ-Cam, Crowd-Cam, Drohnensicht beim Flug) · 2
Funkenvorhang über die Bühnenbreite · 3 Riesen-Aufblasfigur hinter der Bühne beim Drop · 4 Pult-Lift beim Drop.
**Events:** 5 Tornado über der Tanzfläche · 6 Saal läuft voll Wasser · 7 Ufo bei „Dach auf“ beamt einen Gast weg · 8
Base-Jump von der fliegenden Fläche in den Pool · 9 Sonnenaufgang-Finale. **Hof und Spaßraum:** 10 Hüpfburg · 11
Kistenklettern · 12 Hau den Lukas · 13 Limbo mit der Security · 14 mechanischer Hai im Pool. **Bar:** 15
Shot-Roulette (Chili → Feuer spucken). **Clips:** 16 Kino-Taste (alles ausblenden) · 17 Clip-Knopf (letzte 15 s als
Video, ohne YouTube-Ton) · 18 Laufschrift mit Grüßen an der LED-Wand. **Welt:** 19 Geheimgang durch die Kanalisation ·
20 Gewitter über der Stadt.

## Runde 42 — Fensterfront, Tanztempo, Rollen, Ich-Sicht beim Fliegen, Airhockey-Tafel, rotes Zimmer, VIP-Glasfläche, Hall, Achterbahn, Laserkäfig (Nutzer, 27.11.2026)

Liste des Nutzers (elf Punkte). Alles gebaut und im Prüfstand angesehen (`r42a`–`r42g.cjs`, `bahnpruef.mjs` im Scratch);
wartet auf Deploy (Backend muss mit). Tests: Backend partykeller 194 (neu `runde42.test.js`), Frontend Partykeller 115.

- [x] **1 · Fensterfront Sitzecken → Spaßraum** (`aussen.js SPASS_FENSTER` z −12,6…1,8, y 1,35…3,3): Loch in Saalwand
  (`saal.js`), Außenschale (`aussen3d.js`, linke Schale jetzt aus einer Loch-Rechnung) und Spaßraumwand
  (`spassraum3d.js`), Laibung, Rahmen beidseitig wie am Hof-Fenster, sechs Felder, Fensterbank über den Sofalehnen.
  Geräte des Spaßraums werden auch gezeichnet, wenn das Fenster im Bild liegt (`saal.js fensterImBild`, Frustum).
  Die Flipper-Bestenliste hing mitten im Fenster → an die Rückwand unter „SPASSRAUM“. Bulle durchs Fenster ist kein Ziel.
- [x] **2 · Tanztempo** ½ · ¾ · 1 · 1½ · 2 (`tanzen.js TANZ_TEMPI` = Backend `keller.js TANZ_TEMPI`): `pk:geste { tanz?, tempo? }`,
  `person.tanzTempo`; Szene multipliziert Takt (Rave) bzw. Abspieltempo (Aufnahmen). Rad: Leiste neben „Aufhören“;
  Tasten + und −. Gemerkt im Browser (`partykeller.tanztempo`).
- [x] **3 · Easter Egg** (nie im Update-Log erklären): Security rollt Vollgefressene hinaus (`keller.js GEHEIM.rollen.bauch` 4,5,
  `pk:partyfx security { rollen }`, `einsatz3d.js rollenSchritt`: zwei schieben die Kugel zur Tür, Tritt die Straße hinunter).
- [x] **4 · Ich-Sicht beim Fliegen/Fallen/Getragenwerden**: Kamera am Kopf der eigenen Figur (`saalSzene.js koerperBlend`),
  auf dem Bauch hebt sich der Blick (vorher drei Sekunden schwarzes Pflaster).
- [x] **5 · Airhockey-Tafel** von der Tanzfläche seitenverkehrt: Rückseite hat jetzt ein eigenes Bild.
- [x] **6 · Ledermaske** (Kopf-Stück 5, `teile.js KOPF_ORT` = Backend `KOPF_ORT`): Haken rechts vom Gestell, E auf/ab,
  eigene Augenlöcher (die Blob-Augen sind je Gesicht verschieden).
- [x] **7 · Andreaskreuz festmachen** (`ebenen.js KREUZ` = Backend `KREUZ`, `pk:kreuz`): Kreuz größer (3-m-Balken; mit
  2,3 m lagen die Hände hinter dem Kopf), Hände aus der Lage der Manschetten gerechnet.
- [x] **8 · Gläserner Pfad + VIP-Tanzfläche** (`ebenen.js VIP_PFAD`, `VIP_TANZ` z 4,3…8,8, Backend `aussen.js OBEN[2]`;
  `scene/vipTanz3d.js`): Glas, pastellfarbene Kacheln im Takt, Glasgeländer, vier Leuchtsäulen unten, zwei Seile am
  Pfad. **Keine Seile über der Fläche**: Bei „Dach auf“ fährt die vordere Traverse bis z 9,3 vor. Kamera unter dem Glas
  bleibt darunter. Meine Maße (Rückmeldung offen): 7,2 × 4,5 m, Pfad 2,4 m breit.
- [x] **9 · Hall bei Durchsagen** für alle (`sprachchat.js setDurchsageHall`): beim Sprecher gerechnet, ab dem Druck auf X.
- [x] **10 · Achterbahn** schneller und länger: 2,66 km, 150 s auf der Schiene (vorher 1,56 km, 109 s), im Mittel 64 km/h;
  Lift 7 m/s, Lava ~95 km/h, Unterwasser ~40 km/h, Weltraum 8,5 m/s; neu Kehre nach Süden, Schrauben-Serie (3 Rollen),
  Trichter (`TRICHTER` bei x 315 / z −208, 2½ Runden, Fläche dreht sich 2× — Feld `dreh`, nur der Zug, nicht die Schiene;
  Feld `steil` bis 66° Schräglage), Airtime-Hügel zurück. `BAHN_RUNTER_MS` 170580 (Server = Test). Grenzen im Test:
  schnellste Drehung 3,36 von 3,4 rad/s (Lava), Unterwasser 8,3 s.
- [x] **11 · Laserkäfig** (`scene/laserKaefig.js`, Effekt `laserkaefig`, Knopf am Pult + Tablet): 36 Schläge — Aufbau,
  Gitter, Wirbel (Sanduhr), Scanner + Zusammenziehen, buntes Zelt, Ausbruch. Hängt an der Tanzfläche (fährt mit).
- Meine Entscheidungen (Rückmeldung offen): Tempo-Stufen und Tasten, Bauch-Schwelle fürs Rollen, Masken-Look, Lage und
  Größe der VIP-Fläche, Säulen statt Seile, Ablauf und Dauer des Laserkäfigs, Streckenführung und Tempi der Bahn,
  Fenster über die ganze Länge der Halle. VIP-Plakat und AGB-Liste nicht erweitert (Glasfläche gehört zur Lounge).

## Runde 41 — Leistung 1/2/4 und Kippboden (Nutzer, 26.11.2026: „20 … und Performance nach dir“)

Aus der Liste unten gewählt: 20 (Kippboden; Nutzer: „fährt sich ein bisschen aus dem Boden und kippt in alle
Richtungen“) und die Leistung nach meiner Empfehlung (1, 2, 4). Gebaut und im Prüfstand angesehen (`k-leistung.cjs`,
`k-merge.cjs`, `k-kippen*.cjs`, `kippsim.mjs` im Scratch); wartet auf Deploy (Backend muss mit).

- [x] **1 · Unsichtbares abschalten** (`scene/saal.js`): Geräte und Bulle des Spaßraums nur, wenn die Kamera westlich
  der Saalwand ist, an der offenen Hoftür (12 m) oder über 6 m hoch; ihr `update` ruht dann auch. Wände, Decke und
  Dach des Spaßraums bleiben (von außen und vom Dach zu sehen).
- [x] **2 · Zusammenlegen**: Kicker-Figuren je Stange und Material (`spassSpiele3d.js`), Kuscheltiere je Tier und
  Material (`pluesch.js` → `verschmelzeTief`, auch in der Hand). Messung vorher → nachher: Saal nach links 1101 → 760,
  Hof zur Spaßraum-Mauer 826 → 701, Spaßraum 554 → 429, Saal zur Bühne 611 → 594; Bildzeit überall 6 ms (vorher an
  drei Stellen 14).
- [x] **3 · Lichter** — war ein Messfehler: Ein Licht auszublenden lässt den Browser die Materialien neu übersetzen,
  in diesem Bild fehlen Teile. Schatten wirft nur spotA.
- [x] **4 · Positionen gebündelt** (`keller.js ortMelden`, `createKeller({ ortBuendelMs })`, socket.js 50 ms):
  `pk:orte` [Liste] bzw. `pk:ort` bei nur einer; Tests rechnen weiter mit 0 (sofort). Gemessen: 37 → 9 Nachrichten
  je Sekunde und Gast bei vier Laufenden (bei 16 Leuten höchstens 20 statt ~150).
- [x] **20 · Kippboden** (`kippen.js`, Test `kippen.test.js`; Server `keller.js` Event „kippen“, `KIPP_MS` 41000):
  party.flug mit `kipp` (Zufall 1…999) — läuft über flugJetzt wie „Dach auf“ (Zähler an der LED-Wand „KIPPBODEN“,
  Rand zu), aber 0,8 m Hub auf einem Chrom-Stempel aus dem Schacht, nur die Tanzfläche (Bühne, Käfige, Düsen bleiben),
  kein Geländer, Dach zu. Kippen: Wogen aus drei Wellen je Achse + Stoß alle 2,4 s, bis 0,26 rad, wird ab 14 s
  wilder. Figuren stehen auf der gekippten Fläche (halb mitgeneigt), Kamera kippt mit (35 %). Rutschen
  (`rutschen`): g 7, Reibung 0,3 (haftet unter 0,035 rad), Simulation über 50 Muster: ohne Gegenhalten fallen 49 im
  Mittel nach 24 s, mit 2 m/s Gegenhalten hält sich fast jeder. Über den Rand mit > 0,8 m/s: daneben landen,
  hinfallen (alle sehen es, `pk:faellt`), Hinweis „Runtergerutscht!“. Knöpfe: Pult (VIP) und Menü „Events“.
- Meine Entscheidungen (Rückmeldung offen): alle Zahlen des Kippbodens, Name „Kippboden“, Stempel statt Düsen.

## Vorschläge 26.11.2026 (Nutzer fragte nach Ideen und Leistung — Wahl offen, nicht von selbst bauen)

**Messung** (Prüfstand, 5 Figuren, `k-leistung*.cjs` im Scratch), Zeichenaufrufe je Blickpunkt: Saal zur Bühne 611
(nach Durchgang 14: 550), Saal zum Eingang 682 (648), **Saal nach links 1101**, Straße von links 804 (751), Hof mit Pool
236, Hof zur Spaßraum-Mauer 826, Spaßraum 554. Bildzeit an den drei teuersten Stellen 14 ms statt 7 ms (hier: 72 statt
144 Bilder/s). Hauptposten: die Spielgeräte des Spaßraums (eine Gruppe, ~400 Netze, **~340 Aufrufe**) werden auch vom
Saal aus hinter der Wand gezeichnet. Jedes der fünf Lichter hängt an ~24 Aufrufen (Schatten? ungeprüft). Speicher
114–134 MB, Geometrien steigen beim Herumgehen 911 → 1464. Netz: ein Gast bekommt je laufender Person ~9,4
Nachrichten/s (`pk:ort` einzeln), bei 16 Leuten ~150/s.

Liste (Nummern wie dem Nutzer gegeben): **A Leistung** 1 unsichtbare Bereiche abschalten · 2 Spaßraum-Geräte
zusammenfassen (Instancing) · 3 Lichter/Schatten prüfen · 4 Positionen gebündelt senden · 5 automatische
Qualitätsstufe · 6 Leistungsanzeige für den Betreiber · 7 Langzeit-Test auf Speicherlecks · 8 Ladezeit (Teile
nachladen). **B Spiele** 9 Kicker 2 gegen 2 · 10 Boxautomat · 11 Basketball-Automat · 12 Darts-Duell 501 · 13
Laser-Labyrinth · 14 Bowlingbahn · 15 Autoscooter. **C Events** 16 Der Boden ist Lava · 17 rollende Riesen-Discokugel ·
18 Stromausfall · 19 Schaumparty XXL · 20 Tanzfläche kippt · 21 Indoor-Regen beim Drop · 22 Schwerelos im Saal. **D
Musik** 23 Auto-DJ · 24 Abstimmen über Wünsche · 25 Lichtshow je Lied · 26 Gäste setzen Drop-Marken. **E Welt** 27
Taxi → Saalwahl · 28 zweiter Floor im Bunker · 29 Zipline · 30 Hubschrauber-Landeplatz mit Rundflug · 31 Club-Themen ·
32 Silent Disco. **F** 33 Ragdoll · 34 Töne für Kran/Kicker/Flipper/Lava. **G** 35 Handy-Steuerung der Geräte · 36
Twitch-Kanalpunkte.

## Runde 40 — Wohin neue Musikwünsche kommen (Nutzer, 26.11.2026)

Nutzer: „Optionen bei Wünschen: wo sie rein sollen beim Requesten → ans Ende, direkt als Nächstes oder zwischendrin
random“. **Meine Lesart:** eine Einstellung des DJs (sonst wählte jeder Gast „als Nächstes“). Gebaut und im Prüfstand
angesehen (`k-wunschort.cjs` im Scratch); wartet auf Deploy (Backend muss mit).

- [x] `party.js`: `wunschOrt` „ende“ (Vorgabe) | „naechstes“ | „zufall“ (`WUNSCH_ORTE`, `wunschStelle`), über
  `regler`, nur der DJ, bleibt beim DJ-Wechsel stehen. „Als Nächstes“ = vor das erste Lied, das kein Gästewunsch ist
  (zwei schnelle Wünsche behalten ihre Reihenfolge). „Zufall“: jede Stelle 0…n gleich wahrscheinlich, Würfel von
  `createKeller({ random })`. Was schon in der Liste steht, bleibt. Antwort an den Wünschenden: `platz` (1 = vorn).
- [x] Pult, Reiter „Wünsche“: Umschalter „Neue Wünsche: Ans Ende · Als Nächstes · Zufällig dazwischen“; Gäste sehen
  unter dem Eingabefeld, wenn nicht „ans Ende“ eingestellt ist, und bekommen nach dem Wünschen „Platz N“ als Hinweis.
- Test `Backend/partykeller/__tests__/wunschort.test.js` (5).

## Runde 39 — Flipper spielbar, Kicker von oben, Spaßraum nur VIP, Plakate + Fenster (Nutzer, 26.11.2026)

Nutzer: „gerne den Kicker auch noch mit Spielfunktion und bei dem Tischkicker auch eher von bisschen weiter oben zeigen
statt so seitlich und auch bitte den kompletten Spielbereich als VIP-Bereich machen → außerdem schöne Plakate, was es
alles im Spielbereich gibt, neben der Tür davon, damit man die Leute heiß macht (oder ein großes breites Fenster rein)“.
**Meine Lesart:** „Kicker mit Spielfunktion“ = der **Flipper** (der Kicker war seit Runde 38 spielbar). Rückmeldung offen.
Gebaut und im Prüfstand angesehen (k-vip*, k-plakatfotos, k-plakatflipper, k-plakate2 im Scratch); wartet auf Deploy
(Backend muss mit).

- [x] **Flipper** (`flipper.js`, rein; Test `flipper.test.js`): Physik im Browser (Teilschritte 1/480 s, Strecken und
  Kreise, Klappen schieben mit ω×r), Abschussbahn mit Einweg-Klappe, drei Pilze, zwei Schleudern, drei Fallziele (alle
  um = 2000), drei Rollbahnen (alle = Faktor +1 bis ×5, je Kugel), Ausläufe links/rechts, drei Kugeln. Leertaste halten
  = Abzug spannen, A/D oder Maustasten = Klappen, am Handy Tippen links/rechts + Knopf „Abschuss“. Der Server reicht den
  Stand nur weiter (`pk:flipper`, 10×/s, `zug` ohne Rückfrage) und führt die Bestenliste (5) mit Plausibilität
  (≤ 3000 + 2500 je Sekunde). Drei Geräte an der rechten Wand, `p.geraet = { art: "flipper", nr }`.
- [x] **Gehäuse** (`spassSpiele3d.js`): Wanne, Seitenleisten und Vorderkante kippen mit dem Brett (0,12 rad) — erst lag
  das Gehäuse waagerecht und verschluckte das untere Drittel samt Klappen. Ansicht: Kamera knapp über dem Kopf, 44°,
  ganzes Feld im Bild; Punkte-Kasten links (`.pk-spiel-seite`, am Handy oben).
- [x] **Kicker-Ansicht** von oben: `mh + 4.2` über der eigenen Längsseite, steil auf den Tisch.
- [x] **Spaßraum nur VIP** (VIP-Pass, Pass vom Betreiber, Betreiber): Server `darfSpass`, `aussen.begehbar(x, z, vip)`
  (`NUR_VIP`: spass, tuerSpass), ein Schritt hinein wird **abgelehnt** (Position bleibt, sonst `SPASS_RAUS`), nicht nur
  begrenzt; jedes Gerät antwortet ohne Pass mit `SPASS_NEIN`. Browser: `flaechenOhneSpass`, Hinweis an der Tür, Hinweis
  auch beim Zielen durchs Fenster auf ein Gerät. Schiebetür mit „VIP“ gleitet nur für Berechtigte auf.
- [x] **Fenster + Plakate** (`aussen3d.js`, `scene/spassPlakate.js`): Fenster rechts der Tür (gut 6 m, drei Felder,
  Rahmen auf beiden Seiten), links drei Plakate (Bulle · Darts & Kicker · Greifer & Flipper) mit Fotos aus dem Prüfstand
  (`public/media/partykeller/spassraum/*.webp`, Ausschnitte per `plakatbilder.cjs` im Scratch).
- [x] VIP-Listen (`billingApi.js` DE/EN → AGB, `vipPlakat.js`, Stripe-Beschreibung in `setupStripe.js`) um den Spaßraum
  ergänzt, Stand der Rechtstexte auf 26.11.2026 (DE + EN).
- [ ] Offen: Flipper ohne eigene Töne außer Klacken; Handy ungeprüft; Spielgefühl (Tempo, Klappenkraft) nur simuliert.

## Runde 38 — Kicker, Darts, Greifarm spielbar; Achterbahn länger; Bulle in alle Richtungen (Nutzer, 27.11.2026)

Nutzer: „Kicker, Darts und Greifarm sollten spielbar sein · Achterbahn sollte länger sein und schnellere Phasen haben
→ wie eine echte Achterbahn am Anfang einen Aufzug nach oben und dann schnell nach unten mit schnellen Kurven, Looping,
Tunneln, mehreren Abteilen (nicht nur Unterwasser, auch andere coole Räume oder Tunnel wie Schwerelosigkeit im All) ·
mechanischen Bullen krasser machen mit Kippbewegungen in allen Richtungen und nicht nur links rechts“.
Gebaut und im Prüfstand angesehen (k-bulle, k-spass, k-kicker, k-greifer*, k-bahn* im Scratch); wartet auf Deploy
(Backend muss mit).

- [x] **Bulle** (`bulle.js`): Figuren je Stoß aus dem Zufall des Servers — zur Seite, bocken (Kopf runter), steigen,
  halbe Drehung (dreht sich weiter, Fliehkraft nach außen), einmal rundherum taumeln, absacken. Gleichgewicht in zwei
  Richtungen (`{ x, y }`, Kreis), WASD verlagert das Gewicht (der Punkt geht in Richtung der Taste — vorher drückte man
  die Taste der Seite, zu der man fiel), wer schief sitzt, kippt weiter (`KIPPELN`). Abwurf in Kipprichtung
  (`abwurfRichtung`). Szene: Ich-Sicht macht jede Bewegung mit, Rodeo-Hand über dem Kopf, fremde Reiter lehnen sich mit
  dem Schub. Anzeige: Kreis mit Punkt. Simuliert (Reaktion 0,15 s): nichts tun 4–7 s, mittel 18–30 s, gut 37–46 s.
- [x] **Darts** (`Backend/partykeller/darts.js`, Frontend `spassSpiele.js`): Punkte wie auf einer echten Scheibe,
  Streuung 2,4 cm + 1,1 cm je Rausch-Stufe, im Browser wackelt das Ziel (`dartsWackeln`). E an der Scheibe → zur
  Wurflinie, Kamera zielt (Blickwinkel 30°), Klick/Leertaste/E wirft, Lauftaste geht. Drei Pfeile je Runde, die Scheibe
  gehört dem Werfer 25 s, beste Runden (5) an der Tafel zwischen den Scheiben. `pk:dart` → partyfx „dart“.
- [x] **Greifautomat** (`greifer.js`): einer spielt (`p.geraet`), Maus/WASD fährt den Kran (0,45 m/s, für alle
  gleich gezeichnet), Klick/Leertaste/E lässt fallen, nach 25 s fällt er selbst. Der Server entscheidet beim Fallen
  (ganz nah 62 % Fang, 24 % rutscht heraus; 7–13 cm daneben 25 %), feste Zeitleiste 6,2 s (`GREIF_ABLAUF`), danach das
  Tier in der Hand (`pk:gewinn`). Drei Kuscheltiere als Sachen 14–16 (Bär, Hase, Ente; `scene/pluesch.js`), für jeden,
  nie gemerkt (`TEILE_GEWINN`, `nichtWaehlbar`). Neun Plätze, Nachschub unter drei.
- [x] **Kicker** (`kicker.js`): 2,4 × 1,36 m, echte Aufstellung 1-2-5-3, man steht an der **Längsseite** (meine
  Entscheidung, wie am echten Tisch), Maus vor/zurück schiebt alle eigenen Stangen, Klick/Leertaste schießt. Allein
  spielt der Automat die andere Seite (`botDenkt`), bis 5 Tore, Stand 30×/s (`pk:kicker`). Simuliert: Spiele enden nach
  40–120 s, kein Ball verlässt den Tisch.
- [x] **Achterbahn neu verlegt** (`achterbahn.js`, `scene/achterbahnHallen.js`): Kettenlift 45° auf 57 m (4,5 m/s),
  Absturz fast senkrecht in ein Portal (bis 143 km/h), Tunnel, **Lava-Höhle** (offene Schiene über dem Lavasee,
  Pfeiler, Zapfen, Lavafälle, Feuerstöße, Glut; drinnen ~70 km/h), Airtime-Hügel, Helix um das Hochhaus (90 | 6),
  Unterwasser wie bisher, Looping, **Weltraum** (Sterne, Nebel, Erde, Ringplanet, Mond, Raumstation, Brocken; 6–7 m/s,
  ganze Rolle, 11 s schwerelos — Fahrgäste schweben und purzeln, Arme ausgebreitet, die Kamera schwebt mit), Tunnel
  hinauf, Bremse. 1,56 km, 109 s auf der Schiene, Event 144 s. `BAHN_RUNTER_MS` 129510 (Server gleich halten). Hallen
  als `HALLEN` mit Löchern in allen vier Wänden (`hallenLoecher`, `baueWaende`), in jeder Halle sind Stadt und Saal aus.
- Meine Entscheidungen (Rückmeldung offen): alle Zahlen der Spiele (Streuung, Fangquoten, Stärke des Automaten),
  Kicker an der Längsseite, Kuscheltiere als Gewinn, Abteile Lava und Weltraum, Höhe und Tempo der Bahn, Schwerelosigkeit
  als Schweben auf der Fläche.
- [ ] Offen: Flipper weiter nur zum Ansehen; keine eigenen Töne für Kran, Kicker-Ball und Lava; Handy ungeprüft
  (Tippen wirft/schießt/greift, Wischen zielt — nicht ausprobiert).

## Runde 37 — Töne, Hof mit großem Pool, lange Rutsche, Spaßraum (Nutzer, 27.11.2026)

Nutzer: „Ich habe Sounds für Peitsche, Schlagen und Sirenen hinzugefügt … ansonsten weitermachen mit der nächsten
Phase für den Hof, Pool, Spaßraum und Rutsche“.

- [x] **Töne** (`klang-lieferung/`, zugeschnitten mit ffmpeg aus ShareX, Ogg mono, `Spieleabend/sound.js` PARTY):
  `peitsche` (jeder Hieb), `schlag` (wenn die Peitsche trifft; Aufprall nach Rauswurf — `opts.onAufprall`), `sirene`
  (Razzia, erste 14 s, wer später kommt hört den Rest), `kuss` (der Schmatzer lag mit in der Lieferung). Gruppen in
  `toene.js`. Lizenzen in der README des Klang-Ordners „noch zu bestätigen“.
Gebaut und im Prüfstand angesehen (q16 im Scratch); wartet auf Deploy (Backend muss mit).

- [x] **Hof bis x −48**, Pool bis x −45 (19 × 6 m; `aussen.js` HOF/POOL in Browser und Server, Flamingo steigt hinten
  ab), Liegen rechts vom Turm, drei Wasserscheine; Häuser der Stadt bis x −52,5 frei; ein Hochhaus der Achterbahn
  nach −57/−12 verlegt (stand im Hof).
- [x] **Rutsche** (`rutsche.js`, `scene/rutsche3d.js`): Startturm hinter der Terrasse (Treppe über das Geländer,
  Hindernis in `DACH_HINDERNISSE`), quer über das Dach, über den Hof, 1¾ Windungen um einen Turm im Becken (r 2,9 —
  ganz über dem Wasser, sonst 2,7 m über dem Weg), 67,6 m, 11,9 s, bis 31 km/h. Server `pk:rutsche` (nur Ebene 3, nah
  am Start; Ort fest, nach `RUTSCHE.ms` im Pool — auch per Zeitgeber). Szene: Figur sitzt senkrecht zur Rinne
  (Gefälle, Schräglage), Kamera fährt mit, Platsch über `imPool`. Stützen im Hof und der Turm sind Hindernisse.
- [x] **Spaßraum** (`aussen.js SPASS/spassTief`, `scene/spassraum3d.js`): Halle x −38 … −20,5, z −13,8 … 2,9 unter den
  VIP-Räumen (der feste Block in `vipRaeume.js` ist weg, die Decke trägt die Böden), Boden 1,1 m tiefer
  (`ebenen.js poolTief` rechnet ihn für Ebene 0 mit), sechs Stufen über die ganze Breite, Tür in der Hofmauer mit
  Leuchtschrift, Loch im Boden der Stadt darunter (`dach.js`), Zone „spass“ (Kamera bleibt in der Halle, Musik 30 %).
  Teppich mit Neonformen, Neonleisten, Schriftzug.
- [x] **Mechanischer Bulle** (`bulle.js`): Bewegung aus Startzeit + Zufallszahl vom Server (alle sehen dasselbe), ab
  40 s rasend; Gleichgewicht nur im Browser des Reiters (A/D, Leertaste absteigen), Anzeige oben. Server `pk:bulle`
  misst die Zeit selbst, Bestenliste (5) in der Raumansicht (`bulleBest`), Tafel an der Rückwand; Abwurf im flachen
  Bogen auf die Matte (`werfen` mit Boden/Höhe/Dauer), dumpfer Schlag beim Aufprall. Wer die Verbindung verliert,
  sitzt nicht mehr oben.
- [x] **Nächste Runde: Darts, Kicker, Flipper spielbar machen** (stehen bisher nur da) — Darts und Kicker in Runde 38,
  dazu der Greifautomat (Wunsch des Nutzers); Flipper noch offen. Darts: E an der Wurflinie →
  zielen (wackelt mit dem Rausch), drei Pfeile, Punkte, Bestenliste. Kicker: zwei Spieler wie beim Airhockey
  (Server-Rechnung). Flipper: eigenes kleines Spiel am Gerät mit Bestenliste.

## Runde 36 — Razzia nachgebessert, dann Achterbahn (Nutzer, 27.11.2026)

- [x] **Razzia**: alle werden am Ende der Zwischensequenz direkt an ihren Platz gestellt (beim Hinlaufen blieb man am
  roten Band hängen); Musik hält beim Auslösen an und läuft beim Enthüllen weiter (`party.js anhalten/fortsetzen`,
  `keller.js RAZZIA_MUSIK_MS` 18 s); Tanzen 120 s (`RAZZIA_MS` 147,6 s); Pistolen 1,7-mal so groß und tiefer in der
  Faust (Hand = Kugel 0,14 — vorher war die Waffe ganz darin verschwunden). Geprüft (q14).
- [x] **Achterbahn** (Ablauf vom Nutzer bestätigt) — gebaut und abgefahren (q15 im Scratch, 13 Stellen); wartet auf
  Deploy (Backend muss mit):
  - Server: `pk:event achterbahn` (Betreiber, Pass, VIP am Pult) → `party.flug = { ab, runter: ab + BAHN_RUNTER_MS,
    bahn: true }` (feste Dauer 104,7 s; `sicht` schickt `bahn` nur mit, wenn sie fährt). Sperrt „Dach auf“, Landen,
    Abfahrt, Razzia und Security; Käfige fahren nicht mit und bleiben offen. Test `Backend/…/achterbahn.test.js`.
  - Rein (`achterbahn.js`): Stützpunkte des Drehpunkts ZUG (0, −5,1) als zentripetale Catmull-Rom-Kurve, alle 0,5 m
    abgetastet; Tempo aus „Energiehöhe“ e (√2g(e−y), Mindesttempo für Lift/Bremse, sanftes Anfahren/Bremsen); „oben“
    mitgeführt und zur Senkrechten gezogen, im Looping zur Looping-Achse, in Kurven Schräglage (geglättet). Ablauf:
    8 s Countdown (Tor fährt 1–7,5 s hoch), Hub 1,6 m, durch das Tor, Schiene 69,7 s (Kettenlift 4,5 m/s, bis 106 km/h
    vor dem Looping, unter Wasser ~7 m/s), Rückflug 10 s (Hermite-Bogen, dreht sich um), Sinken 8 s durch die Luke.
    `zugMatrix`, `roehrenStuecke`, `portalLoecher`, `wasserLoecher`, `HOCHHAEUSER`, `bahnFrei`. Test
    `__tests__/achterbahn.test.js` (Dauer = Server, Ruhelage am Anfang/Ende, keine Sprünge, Tor/Luke offen, nichts
    durchs Haus, Löcher, Hochhäuser).
  - Szene (`scene/achterbahn3d.js`): Schiene (zwei Schienen, Kastenholm mit Leuchtband, Schwellen, Stützen), Betonröhre
    mit Lichtbändern und zwei Portalringen, Glasröhre mit Spanten auf Pfeilern, Unterwasser-Halle (undurchsichtig, mit
    Löchern für die Röhre; Sand mit Dünen und Lichtnetz, Felsen, Tang, drei Fischschwärme, zwei Rochen, Lichtstrahlen,
    Blasen), Tor (zwei Platten, innen Ziegel wie die Wand, fahren in einen Kasten), Fahrgestell mit Scheinwerfern.
    `saal.js` Loch in der Rückwand, `aussen3d.js` Außenschale hinten und rechts, `dach.js` Löcher im Boden an den
    Portalen, feste Hochhäuser und eine Gasse ohne Häuser entlang der Schiene, `technik.js` LED-Wand als Gruppe, Lage
    des Zugs auf Tanzfläche + Bühne, Düsen mitgedreht, Countdown „ACHTERBAHN“.
  - Mitfahren (`saalSzene.js`): gerechnet wird wie im Saal (man läuft auf der Fläche herum), gezeichnet mit der Matrix
    des Zugs — Halter, Namensschilder und Kamera; die Matrix kommt aus demselben Stand wie die der Technik (sonst ein
    Bild Verzug). Strahler über der Tanzfläche und die Pultlampe fahren mit (`saal.js`). Unter Wasser wird der Saal
    ausgeblendet (`unterwelt.update ausblenden`), Leute im Saal und die drei vom Haus ebenfalls.
  - Knöpfe: Menü → Events „Achterbahn“, Tablet (VIP-Zeile) „Achterbahn“, „Dach auf“-Feld zeigt „Achterbahn unterwegs“.
- [ ] Danach (vom Nutzer bestätigt): Hof nach hinten (−x) verlängern, Pool groß, lange Rutsche vom Dach in den Pool;
  Arcade-Halle unter den VIP-Räumen (Flipper, Kicker, Darts, mechanischer Bulle).

## Runde 35 — Kaugummi, großes Bett, Razzia mit Zwischensequenz und Uniformen, Taxi (Nutzer, 27.11.2026)

Gebaut und im Prüfstand angesehen (q9, q13 im Scratch); wartet auf Deploy (Backend muss mit).

- [x] **Kaugummiblase** am Mund statt auf Augenhöhe (`ostereier.js update(…, mundBei)`, Mund aus `av.kopf` wie beim Trinken).
- [x] **Bett 3 × 3 m** (`ebenen.js VIP_RAEUME.bett`, `BETT`; Backend `keller.js BETT` und `aussen.js OBEN[2]` mitgezogen;
  Kissen 1 cm über der Matratze).
- [x] **Razzia, Uniform** (`scene/uniform.js`): Jacke, hellblaue Hemdbrust mit Krawatte, Stern an der Brust, Hose,
  Gürtel mit Schnalle, Holster (Griff sichtbar, solange die Waffe steckt), Handschellen links, Schirmmütze mit goldenem
  Band und Stern; Ärmel/Hosenbeine/Schuhe dunkel über das Outfit „Ninja“ (dessen Kopfteil ausgeblendet). Pistole mit
  Schlitten, Rahmen, schrägem Griff, Abzugsbügel, Kimme, Korn, Mündung. Nach dem Ausziehen bleibt die Mütze.
- [x] **Razzia, Ablauf** (`einsatz.js RAZZIA`, 81,1 s): Zwischensequenz für alle (Wagen fahren vor, Polizisten steigen aus
  und stellen sich vor der Tür auf — `RAZZIA_KAMERA`, `einsatz3d.js kamera`, die Stadt wird dabei gezeichnet), dann
  zurück: alle laufen vor die Tanzfläche (z 6,6 / 5,4 / 4,2), Blick zum Eingang; wer auf Straße oder Hof ist, läuft durch
  die Tür herein; dann stürmen die Polizisten herein und stellen sich zwischen Gäste und Tür.
- [x] **Taxi → anderer Partykeller** (`ui/TaxiWahl.jsx`, Ziel `strasse3d.js taxiZiel`, Liste `pk:liste`).
- [ ] **Achterbahn (Großziel, Ablauf vom Nutzer bestätigt)**: Event wie Dach/Halle — die LED-Wand hinter dem DJ fährt
  hoch, die ganze Tanzfläche fährt als Wagen mit (alle stehen, wo sie wollen), der DJ fährt rückwärts vorn mit dem Pult;
  Strecke durch die Stadt, unter die Erde in einen Unterwassertunnel, wieder hinauf um die Gebäude, Looping usw.
- [ ] **Hof nach hinten verlängern, Pool groß, lange Rutsche vom Dach in den Pool; Arcade-Halle unter den VIP-Räumen**
  (Flipper, Kicker, Darts, mechanischer Bulle) — Aufteilung vom Nutzer bestätigt („passt so“).

## Runde 34 — Lampen, Whirlpool, Automaten, Druckwelle, Hinfallen, Security, Razzia (+ gewählte Langzeit-Ziele) (Nutzer, 27.11.2026)

Erster Schwung gebaut und im Prüfstand angesehen (q7, q8 im Scratch); wartet auf Deploy (Backend muss mit).

- [x] **1 · Hängelampen über den Sitzecken** statt Tischlampen (`tischLicht.js baueHaengeLampen`): Kabel, Messingschirm,
  Birne, Lichtkegel und je Ecke ein echtes PointLight (9, 6,5 m) mit `uvBleibt` — `technik.js licht` dimmt es beim
  Schwarzlicht nicht, sondern hebt es (× 1 + 1,3·UV), weil die Belichtung sinkt. Im Sparmodus ohne echte Lampen. Die
  VIP-Tische behalten ihre Tischlampen.
- [x] **2 · Whirlpool tiefer**: 0,8 m (`ebenen.js VIP_RAEUME.pool.tief`; 0,95 war zu tief — nur noch Augen über Wasser),
  `poolTief` mit 60 cm Stufe am Rand.
- [x] **3 · Automaten gleichzeitig**: Pause je Automat (`keller.js automat`, `p.automatAb[nr]`).
- [x] **4 · Druckwelle eigenes Bild** (`unterwelt.js druckwelle/umwerfen`; der große Ausbruch bleibt beim Drop): Kern lädt
  1,4 s (zieht sich zusammen, glüht, Ringe bremsen), dann Wand aus Licht (Zylinderband, unten hell) mit 900 Gischtpunkten,
  62 m/s; an der Tanzfläche `wucht` (Hüpfer, Bildruck) + alle umgeworfen (vom Kern weg); Pfeiler blitzen. Kurz bevor sie
  durch einen läuft, wird sie durchsichtiger.
- [x] **Langzeit: Richtiges Hinfallen** (`saalSzene.js umfallen/fallStand`): Kippen mit Erdbeschleunigung, Aufschlag mit
  Federn, liegen, aufstehen; Arme fliegen hoch / liegen ausgebreitet; eigene Figur ist so lange gesperrt. Ausrutschen geht
  an alle (`pk:faellt` → partyfx `faellt`), Türsteher-Rauswurf mit Flugbahn (`werfen`), Druckwelle, Security-Wurf.
- [x] **Langzeit: Security** (`keller.js security`, `einsatz.js SECURITY`, `scene/einsatz3d.js`): VIP/Pass/Betreiber ruft
  sie im Menü (Leute) auf jemanden im Saal (nicht auf den Betreiber; 90 s je Rufer, 60 s Schutz je Ziel). Zwei
  Security-Leute (Nachtschwarz, Anzug, Brille) holen die Person, tragen sie waagerecht hinaus, werfen sie ans Ende der
  Straße. Der Server setzt den Ort nach 7 s selbst (falls der Tab des Ziels schläft), der Browser ebenfalls (Zeitgeber).
- [x] **Langzeit: Razzia** (nur Betreiber, `pk:event razzia`, `einsatz.js RAZZIA`): 3 Streifenwagen mit Blaulicht fahren
  vor (Eingangslicht blinkt blau/rot), 4 Polizisten (blau, Kappe, Anzug, Waffe) stürmen herein, alle Gäste laufen nach
  vorn zum Eingang (wer nicht im Saal ist, wird hingestellt; Sitzen/Stange/Käfig/Tisch/Bett werden beendet) und halten
  die Hände hoch; nach 17 s Konfetti, Uniform weg: Stripper (Tanga, Lamellenbrille, Kappe bleibt) — zwei an den Stangen,
  zwei in den Käfigen, 50 s; dann zurück zu den Wagen. Geheim: im Update-Log nicht verraten.
- [ ] **Langzeit: Rutsche vom Dach in den Pool** (lang) — Hof nach hinten verlängern, Pool größer (evtl. bis unter die
  VIP-Räume). Mein Vorschlag (Rückmeldung offen): Hof nach hinten (−x) verlängern, Pool dort groß; die Fläche unter den
  VIP-Räumen bekommt die Arcade-Halle (beides wollte der Nutzer dort).
- [ ] **Langzeit: Arcade-Halle** (Flipper, Kicker, Darts, mechanischer Bulle) — Nutzer nannte drei Orte: Raum hinter dem
  DJ, drittes Ereignis (Wand hinter dem DJ fährt hoch → Achterbahn/Zug) oder neben dem Hof unter den VIP-Räumen als
  großer begehbarer Raum. Empfehlung: neben dem Hof (begehbar, immer offen); die Wand hinter dem DJ für die Achterbahn.
- [ ] **Langzeit: Taxi → Saalwahl** (statt zweitem Floor): am Taxi die Liste der anderen Säle (`keller.js liste`).
- [ ] **Großziel Achterbahn**: Ideen dem Nutzer gegeben (Antwort 27.11.2026), nichts gewählt.

## Runde 33 — Hausdrink rollt, Glas, Ausbruch, Ballons treten, rotes Zimmer zum Spielen, Tischlampen, Airhockey (Nutzer, 27.11.2026)

Gebaut und im Prüfstand angesehen (q3–q6 im Scratch); wartet auf Deploy (Backend muss mit).

- [x] **1 · Hausdrink**: eigenes hohes Glas mit Halm (`barDinge.js baueGlas("haus")`), Inhalt leuchtet ohne Licht und
  springt je Schlag eine Farbe weiter, kurz heller auf dem Schlag, dazu ein Schein; ohne Musik wandert die Farbe langsam.
  Wer davon trinkt, **rollt** 20 s (so lange wie das Leuchten, `pk:partyfx hausGlanz`): Figur zur Kugel geduckt
  (`saalSzene.js ROLL`), dreht sich um ihre Mitte in Laufrichtung — bei allen, aus der Bewegung gerechnet; eigenes Tempo
  `ROLL_TEMPO` 2,8 × Gehen (gemessen 10,1–10,3 m/s statt 3,6). Beobachtung: Wer vor der Folge schon getrunken hat,
  bekommt beim letzten Schritt „Du hast genug“ (3 Kurze + Cocktail = 4,35 von 5) — dem Nutzer gesagt, nicht geändert.
- [x] **2 · Cocktailglas**: Der Inhalt wurde beim Leeren nur gestaucht und blieb oben breit — im spitzen Kelch stand er
  unten seitlich heraus. `fuellung()` setzt die Ecken neu: flacher und oben so weit wie das Glas an der Stelle (alle
  Gläser, Schaumkrone mit).
- [x] **3 · Ausbruch unten** (Drop und „Druckwelle“, `unterwelt.js`): Lichthülle bis an die Hallenwand (leuchtet nur
  am Rand — kein weißes Bild), 900 Funken, Plasmasäulen aus dem Strahl (×17 dicker), Blitzgewitter 1,5 s, Kern doppelt
  so groß, Ringe weiten sich und rasen, Trümmer fliegen bis aufs 2,6-Fache hinaus, drei Wellen nacheinander. Trifft die
  Hülle die Tanzfläche: alle darauf hüpfen, das Bild ruckt (`wucht`, eigener Schalter „Bildwackeln“). Längste Bildlücke
  im Prüfstand 12–15 ms.
- [x] **4 · Luftballons treten** (`effekte.js`): Wer auf dem Saalboden hineinläuft, schiebt sie weg und kickt sie hoch
  (je schneller, desto weiter, gemessen bis 8,7 m), sie rollen aus, prallen an den Wänden ab und stoßen einander an;
  liegen 55 statt 26 s. Gerechnet in jedem Browser (die Ballons liegen ohnehin nicht bei allen gleich).
- [x] **5 · Rotes Zimmer zum Spielen** (Server `keller.js nehmen/bett/fesseln`, `DING_ORT`, `BETT`): Kippe, Peitsche,
  Handschellen nicht mehr in der Auswahl (`teile.js DING_ORT`, nie gemerkt); man nimmt sie an ihrem Ort (Aschenbecher,
  Gestell mit E), der Server prüft den Ort. Bett: E legt einen hin (eine Person), Lauftaste steht auf. Handschellen + F:
  wer liegt, wird gefragt; nach Ja gefesselt (Arme über dem Kopf, Ketten zu den Pfosten), losrütteln mit 8 × Leertaste,
  wer gefesselt hat, macht mit F los, sonst nach 60 s. Peitsche + F: trifft den Nächsten vor einem (2,4 m, ±60°), er
  zuckt; ohne Nachfrage (wie die Tröte) — meine Entscheidung, Rückmeldung offen.
- [x] **6 · Tischlampen** (`scene/tischLicht.js`): Kugellampe, Lichtfleck auf der Platte, Schein am Boden — selbstleuchtend
  ohne Tonwert, daher unter Schwarzlicht hell. Sitzecken (3) und VIP-Tische (2). Nicht: Armdrück-Tisch (Hände in der Mitte).
- [x] **7 · Airhockey** näher zum Eingang: x 6,0 / z 9,8 (gespiegelt zum Bierpong), Server und Seite gleich.
- [ ] **Langzeit-Ideen** (dem Nutzer am 27.11.2026 vorgeschlagen, nichts gewählt — nicht von selbst bauen):
  - Orte: zweiter Floor im Bunker darunter (eigener DJ), Silent Disco (Kopfhörer, 2–3 Kanäle, leuchten in Kanalfarbe),
    Separee zum Abschließen (VIP), U-Bahn-Ankunft unter der Straße, Arcade-Ecke (Flipper/Kicker/Darts), Tattoo- und
    Stempelstand am Eingang (Stempel leuchtet unter UV), Club-Themen je Saal (Techno, 80er, Schlager), Zipline vom Dach
    über die Straße, Rutsche vom Dach in den Pool, mechanischer Bulle.
  - Musik/DJ: Lichtabläufe je Lied speichern (Cue-Liste), Gäste stimmen über das nächste Lied ab, DJ-Battle mit
    Publikumswahl, Bühnenmikro für Live-Auftritte, Engtanz zu zweit bei langsamen Liedern.
  - Spiele: Dance-Off (zwei treten an, alle wählen), Bierpong-Turnier, Karaoke-Wettbewerb mit Applaus-Messung,
    Schnitzeljagd über alle Geheimnisse mit Hinweiszetteln, Limbo als Event, Blackjack gegen den Barkeeper.
  - Figuren: echtes Hinfallen (Ragdoll) bei Ausrutschen und Rauswurf, Mimik-Tasten, UV-Bodypaint-Station, verschwitzt
    nach langem Tanzen.
  - Events/Welt: „Licht an“ zum Partyende (grelles Licht, Putzkolonne, alle raus), Razzia (Blaulicht, verstecken),
    Stromausfall (nur Leuchtstäbe), Sprinkler, Wetter draußen (Regen, Schnee), Feiertags-Modi (Halloween, Weihnachten,
    Silvester mit Countdown), Tanz-Bots füllen einen leeren Club.
  - Gemeinschaft/Stream: Zuschauer lösen per Kanalpunkte Effekte aus (Twitch-Erweiterung), Liste offener Säle mit
    Live-Vorschau, geplante Partys mit Glocke/Push, 30-Sekunden-Rückblick als Clip, Club-Editor (Möbel und Farben selbst
    stellen).
  - Technik: eigene Oberfläche fürs Handy, VR-Ansicht (WebXR).

## Runde 32 — Käfige höher, Türen wie im WC, Lounge bis zur Bühne, rotes Zimmer groß (Nutzer, 27.11.2026)

Gebaut und im Prüfstand angesehen; wartet auf Deploy (Backend muss mit).

- [x] **Käfige höher** (Nutzer: „höher gestellt … geht das nicht, weil sie jetzt auch in den Keller fahren?“ — es geht,
  gemeint war der Stand, nicht der Flug; die +4 m bei „Dach auf“ bleiben): Podest 1,4 m (`ebenen.js KAEFIG.hoch`) mit
  zwei Leuchtringen und fester Treppe aus fünf Stufen (`oben3d.js`). Die Fahrt in den Keller rechnet mit `kaefigHoch`
  weiter; der Ausstieg landet 2,9 m vor dem Käfig (`keller.js`), damit man nicht auf der Treppe steht.
- [x] **Türen der VIP-Räume** (Nutzer: „buggen, Rahmen flackern — warum nicht wie die anderen?“): Ursache waren Pfosten
  und Sturz in der Laibung — ihre Flächen lagen genau auf den Flächen des Wandlochs. Jetzt wie im WC: Leuchtrahmen
  vor der Wandfläche (x −19,95), Schiebeblatt mit Streifen in der Raumfarbe, gleitet auf, wenn jemand davorsteht
  (`saalSzene.js vipTueren` → `vipRaeume.js update`); Schwelle 1 cm über beiden Böden. Vor der Tür rückt die Kamera
  auf 1,6 m heran und bleibt unter dem Sturz.
- [x] **Lounge bis an die Bühnenwand**: `EMPORE2.z0` −13,97, begehbar bis z −13,45 (Server `aussen.js` gleich),
  Teppich, Verkleidung und zwei weitere Stützen mitgezogen.
- [x] **Rotes Zimmer wesentlich größer**: z −13,8 … −5,6 (8,2 m statt 4 m), Bett gegenüber der Tür, Sessel mit
  Beistelltisch in der hinteren Ecke, Andreaskreuz an der Stirnwand, Gestell mit Peitsche und Handschellen an der
  anderen, zweite Lichtleiste. Automaten und Whirlpool rücken nach vorn (Automaten jetzt z −4,6 / −3,4 / −2,2).
- [x] **Kamera auf der Empore (Fehler seit Runde 25)**: `saalSzene.js` hielt jeden auf der Empore für fliegend, weil
  die eigene Höhe die Höhe der Ebene enthält — die Kamera wurde auf den Bereich der Luke geklemmt und stand bis zu 9 m
  weg über dem Saal. Jetzt `fh = ichHoch() − ebeneHoch − poolTief`.

## Runde 31 — VIP-Räume als Anbau, schwebende Schilder, Straße (Nutzer, 27.11.2026)

Gebaut und im Prüfstand angesehen; wartet auf Deploy (Backend muss mit).

- [x] **VIP-Räume als eigene Räume** (Nutzer: „eigene Räume … wie die WC-Räume am Haus, die man begehen kann“, nicht
  abgetrennte Ecken auf dem Balkon). Anbau außen an der linken Hauswand auf Höhe der Empore (`ebenen.js VIP_RAEUME`,
  x −26,3 … −20,3, z −9,6 … 2,85): fester Block, darauf drei Zimmer mit Wänden, Decke, Lichtfeld und Schild über der
  Tür. Türen in der Saalwand (`saal.js`: Wände können jetzt mehrere Löcher haben, auch oben) und in der Außenschale
  (`aussen3d.js`). Begehbar ist der Platz vor den Möbeln (`VIP_RAUM_FLAECHEN`, Server `aussen.js OBEN[2]` gleich);
  Kamera bleibt im Zimmer (`saalSzene.js vipRaumBei`). Die Automaten stehen jetzt an der Rückwand ihres Raums
  (`keller.js AUTOMAT.orte`, Reichweite 5 m). Die türkise Verkleidung der Lounge reicht nur noch hinter das Sofa;
  „PARTYKELLER“ an der Wand hängt höher (7,55 m), darunter die Türschilder. Häuser halten Abstand zum Anbau.
- [x] **Schwebende Schilder**: „NACHTBUS N7“ steht jetzt auf einer Tafel auf dem Dach der Haltestelle, „AUFZUG“ auf dem
  Dach hängt an der Kabine statt 35 cm darüber.
- [x] **Kaugummiautomat und Fahrräder in der Wand**: Der Automat steht auf einem Ständer 2 cm vor der Fassade (die mit
  ihrer Schildtafel bis z 14,34 reicht), die Räder 1,3 m davor (sie sind 1,7 m lang).

## Runde 30 — Spiegel im WC, weitere Geheimnisse (Nutzer, 27.11.2026)

Gebaut und im Prüfstand angesehen; wartet auf Deploy (Backend muss mit).

- [x] **Echter Spiegel im WC** (`saal.js kloSpiegel`, three `Reflector`, 512 × 256). Kostet ein zweites Bild: gemessen im
  WC 875 Zeichenaufrufe ohne den Spiegel im Blick, 1017 mit. Deshalb nur sichtbar, solange man selbst im WC steht
  (`saalSzene.js`), und nicht im Sparmodus (dort bleibt die hellblaue Platte). Für sein Bild wird die eigene Figur
  kurz eingeblendet — in der Ich-Sicht ist sie sonst unsichtbar, man sähe alle außer sich.
- [x] **Hausdrink** (Idee des Nutzers: besondere Bestellfolge). Fünf Bestellungen hintereinander: Kurzer, Kurzer,
  Cocktail OBEN an der Dachbar, Kurzer, Bier → statt des Biers gibt der Barkeeper den Hausdrink heraus (erst waren es
  Bier, Cocktail, Kurzer — dem Nutzer „zu easy“) („Für Kenner. Geht aufs Haus.“); wer trinkt, hat 20 s lang bunte
  Funken um sich (`keller.js GEHEIM.hausdrink`, `bar.js GETRAENKE.haus` mit `geheim` → nicht auf der Karte).
- [x] **Kippe für den Türsteher** (Idee des Nutzers). Mit Kippe in der Hand E auf den Türsteher → er läuft durch die Tür
  auf die Tanzfläche, tanzt 30 s und geht zurück (`pk:kippe`, `saalSzene.js steherWeg`); die eigene Hand ist danach
  leer; 60 s Pause.
- [x] **Spiegelregen** (Nr. 1): mit der Konfetti-Kanone steil nach oben unter der Discokugel → Glitzer rieselt herab.
- [x] **Kaugummiautomat** (Nr. 2): E am Automaten auf der Straße → Kaugummiblase vor dem Gesicht, platzt nach 2,6 s.
- [x] **„Prost“** (Nr. 5): im Chat sagen → alle im Umkreis von 6 m mit Glas heben es.
- Effekte in `scene/ostereier.js`. Regel wie bisher: Was man tun oder sagen muss, steht NICHT im Update-Log.
- Nicht gebaut aus der Vorschlagsliste: 3 Taxi hupt, 4 drei Automaten, 6 Tastenfolge, 7 Ente, 8 Geist, 9 Stempel,
  10 goldener Döner (nur auf Wunsch).

## Runde 28 — VIP-Pass (Nutzer, 26.11.2026)

Gebaut am 26.11.2026, wartet auf Deploy (Backend muss mit) UND auf den Preis bei Stripe. Vom Nutzer entschieden:
eigener Pass neben dem Premium-Abo, auch 4 € im Monat; die Abfahrt als DJ im Tablet neben „Dach auf“; die
Stimm-Effekte für alle ohne Pass heraus (waren erst einen Tag öffentlich).

- [x] **Bezahlen** (`Backend/billing`): eigenes Abo „vip“ in eigenen Tabellen (`plan_subs`, `plan_grants`),
      `entitlements.js vipStatus/isVip`, Checkout mit `{ plan: "vip" }`, Preis aus `STRIPE_PRICE_VIP`
      (`node billing/tools/setupStripe.js --vip`), Rückweg `/partykeller?vip=ok`. Premium und VIP schalten einander
      nicht frei. Tests: `npm test -- billing`.
- [x] **Wer VIP ist, sagt die Anmeldung hinter dem Socket** (`index.js` → `registerPartykellerSocket(…, { istVip })`,
      `person.vip`) — nie der Browser. Test: `partykeller/__tests__/vip.test.js`.
- [x] VIP am Namen (Schild im Saal, Liste „Leute“, DJ-Schlange).
- [x] Lounge: Treppe und Empore mit VIP-Pass (der Pass vom Betreiber gilt weiter).
- [x] DJ-Schlange: VIPs stellen sich vorn an, hinter die VIPs, die schon warten.
- [x] Abfahrt als DJ: dritter großer Knopf im Tablet unter „Effekte“; zurück mit „Landen“. Lichtgewitter und
      Überladung gehören auch dazu (Nutzer, 26.11.: „gerne auch rein“) — zwei Knöpfe darunter, ebenfalls nur als DJ.
- [x] Sechs VIP-Stücke (`teile.js AB_VIP`, Backend `TEILE_AB_VIP` — gleich halten): Sektflasche, goldenes Mikrofon,
      Geldfächer, goldene Sonnenbrille, Krone, Goldkette. Ohne Pass stehen sie gesperrt in der Auswahl.
- [x] Musiksammlung: 200 Favoriten und 10 Ordner mit Pass, sonst 35 und 3 (`kontoStand.js` — Zahlen vom Nutzer:
      „mit 100 kauft sich keiner den Pass“). Vorhandene Ordner bleiben; mehr als 200 Favoriten fasst der Speicher nicht.
- [x] Stimm-Effekte nur mit Pass (`sprach.js filterFuer`).
- [x] Menü-Reiter „VIP“ (`ui/VipReiter.jsx`) mit Kauf-Dialog und Verwaltung; AGB und Widerruf in beiden Sprachen.

~~Offen: Preis bei Stripe anlegen~~ — erledigt vom Nutzer (26.11., `setupStripe.js --vip`, `STRIPE_PRICE_VIP` steht in
der lokalen `.env`; die Server-.env wird nicht mit hochgeladen, dort von hier aus nicht prüfbar). Gegen echtes Stripe
ist der Kauf von mir nicht geprüft.
VIP-Pässe von Hand vergeben (wie beim Abo im Admin-Reiter) geht bisher nur über die Datenbank-Funktion
`setPlanGrant` — ein Knopf dafür fehlt. Auswahl und Aussehen der sechs Stücke sind von mir.

## Vom Nutzer am 23.11.2026 gewählte Ideen (einplanen, wenn die Runde dran ist)

- **Drop-Knopf** → erledigt 24.11.: Knopf „Drop“ am Pult und im Tablet; 4 s Countdown an der Leinwand, alle
  Stehenden gehen in die Hocke und springen zur selben Serverzeit, dazu Flammen, Funken, Blender, Konfetti.
  Frühestens alle 20 s, nur bei laufender Musik.
- **Polonaise** → erledigt 24.11.: jemandem von hinten auf den Rücken schauen und E; man läuft von selbst
  hinterher, Hände auf seinen Schultern; Ketten gehen, im Kreis herum nicht; eine Lauftaste lässt los.
- **Bierpong und Trichter** → Runde 7 (Minispiele) bzw. Runde 2 (Bar).
- **Klo** mit Kabinen und bekritzelbarer Wand → erledigt 24.11. (Runde 10).
- **Einschlafen auf dem Sofa**, Gesicht anmalen → erledigt 23.11.: ab Stufe 5 im Sitzen, Aufstehen gesperrt, bis
  der Rausch darunter fällt (höchstens rund 45 s); sechs Motive, höchstens drei je Gesicht, sie bleiben, solange
  man im Saal ist (abwaschen käme mit dem Klo).
- **Fotobox** → erledigt 24.11. (Runde 10).
- **Schwarzlicht** → erledigt 24.11. (siehe 4.2).
- **Spaßteile:** Riesen-Hintern mit Twerk-Tanz, aufblasbares Pimmel-Kostüm, Nippel-Quasten, Flitzer → erledigt 24.11.

## Weitere Ideen (nicht gewählt — nur auf Nachfrage)

**Für die Menge**
- **Drop-Knopf**: Der DJ zählt an der Leinwand 4-3-2-1 herunter, alle gehen in die Hocke und springen auf den
  Schlag gemeinsam hoch; dazu Flammen, Blender und Bass auf Anschlag.
- **Polonaise**: Bei jemandem einhängen (E an seinem Rücken), die Schlange läuft ihm nach.
- **Crowdsurfen**: Von der Bühnenkante springen; stehen genug Leute davor, tragen sie einen über die Köpfe,
  sonst landet man auf dem Boden.
- **Moshpit / Wall of Death**: Die Tanzfläche teilt sich, auf den Schlag rennen beide Seiten zusammen.
- **Feuerzeuge hoch**: Bei langsamen Liedern (unter 90 BPM) hält jeder ein Licht hoch und schunkelt.
- **Abstimmen übers nächste Lied**: Gäste stimmen in der Playlist Lieder nach oben.
- **Der Nächste am Pult**: Warteliste für DJs, Wechsel nach einer festen Zahl Lieder.

**Bar und Drumherum**
- **Runde ausgeben**: Einer bestellt für alle an der Bar, die Gläser stehen aufgereiht da.
- **Trichter und Bierbong**: Ein anderer muss halten — zwei Leute, viel Rausch auf einmal.
- **Wasser und Döner**: Wasser an der Bar, Dönerbude vor der Tür — beides macht schneller nüchtern.
- **Klo**: Kabinen, in die man zum Kotzen rennen kann (dann keine Pfütze im Saal), und eine Wand, die jeder
  bekritzeln kann; das Gekritzel bleibt, solange der Saal offen ist.
- **Türsteher** am Eingang, der jeden Neuen mustert und mit einem Spruch durchlässt.
- **Raucherhof**: kleine Tür nach draußen, dort ist die Musik gedämpft — zum Reden.
- **Einschlafen**: Wer auf Stufe 6 auf dem Sofa sitzt, pennt ein; andere können ihm das Gesicht anmalen.

**Zum Zeigen**
- **Fotobox**: Bis zu vier quetschen sich rein, heraus kommt ein Streifen mit vier Bildern zum Herunterladen
  (wie die Ergebnisbilder der anderen Spiele).
- **Selfie-Taste**: Bild aus der Vorne-Ansicht (1.3) mit dem Saal im Hintergrund speichern.
- **Spiegelwand** an der Garderobe (den Spiegel gibt es im Spieleabend schon).

**Mehr Spaßteile (hängt an E1)**
- Riesen-Hintern zum Twerken (eigener Tanz), aufblasbares Pimmel-Kostüm für den ganzen Blob, Flitzer (läuft
  nackt mit schwarzem Balken quer über die Tanzfläche), Arschgeweih, Schnapsgläser im Dekolleté, Lederharness,
  Knutschfleck nach „Küsschen“ auf einen anderen Blob.

**Technik des Saals**
- **Podeste und Käfige** zum Tanzen links und rechts der Bühne (dort tanzt man erhöht und angestrahlt).
- **Schaumparty** als Dauerzustand: Schaum steigt bis zur Hüfte, alle waten.
- **Lichtshow speichern**: Der DJ legt je Lied Stimmung, Farben und Effekte ab; beim nächsten Mal laufen sie
  von selbst (liegt wie das Tempo am Konto).
- **Bühnenbilder für die LED-Wand**: wählbare Muster (Tunnel, Balken, Text des DJs) statt nur Farben.

---

## Klänge

**Stand 24.11.2026:** Verdrahtet sind die Aufnahmen, die schon im Projekt lagen (alle CC0, `public/media/spieleabend/klang`):
Einschenken (Zischen), Schluck, „Aah“ nach dem Kurzen, Schluckauf (nur in der Nähe), Kotzen (tiefer Rülpser +
Platschen — zusammengesetzt, keine eigene Aufnahme), Ausrutschen, Hinsetzen, Chips, Tröte, Knall der Konfetti-Kanone
(tief abgespieltes Ploppen + Klatscher — Behelf), Jubel und Staunen beim Drop und bei Funken, Quietschen an der
Stange, Airhockey (Aufprall eines Würfels, höher abgespielt; Tröte beim Tor). Neu dazu kam nur „Staunen“ (Wikimedia
Commons, gemeinfrei).

**Warum nicht mehr:** freesound.org sperrt seine Suche für automatische Abrufe, OpenGameArt sperrt dieses Werkzeug
ausdrücklich, BigSoundBank sperrt seine Audiodateien, und Wikimedia Commons drosselte nach zwei Dateien auf zehn
Minuten je Abruf. Diese Sperren wurden nicht umgangen. **Der Nutzer kann die fehlenden Aufnahmen von Hand laden**
(freesound.org, Filter „Creative Commons 0“) und in den Ordner legen; das Einbauen ist dann eine Kleinigkeit.

**Feuerwerk (Runde 8, 24.11.):** Die Raketen knallen mit dem Behelf der Konfetti-Kanone (leiser und später, je
weiter weg). „Fireworks piece.ogg“ (Commons, gemeinfrei, 73 s) ließ sich wieder nicht laden (Antwort 429, nicht
umgangen). Gesucht: einzelner Böller, Pfeifen der aufsteigenden Rakete, Knistern, dazu ein Motor/Rumpeln für das
Dach und ein Zischen für die Düsen der Fläche.

**Wohin mit Aufnahmen, die der Nutzer selbst lädt:** in den Ordner `docs/partykeller/klang-lieferung/` (wird nicht
ausgeliefert), Dateiname = was es ist (`glaeser-1.wav`, `feuerwerk-knall-2.mp3` …), dazu je Datei die Adresse der
Quelle in `quellen.txt`. Zuschneiden, Angleichen und Einbauen macht dann die nächste Sitzung.

**Runden 9 und 10 (24.11.):** Behelf sind das Klirren beim Anstoßen (zwei hohe Klacks) und das Auslösen der Fotobox
(Lichtschalter). Gesucht dazu: Flasche dreht auf dem Tisch, Wasserhahn, Klospülung, Filzstift an der Wand.

**Runde 12 (24.11.) — vom Nutzer geliefert und eingebaut:** Gläser beim Anstoßen, Kotzen (3), Wasserhahn,
Klospülung, Dach-Motor, Düsen, Feuerwerk (Knall, Knistern, Pfeifen, Vorbeizischen). Zugeschnitten und angeglichen mit
ffmpeg im Scratch-Ordner; Liste mit Herkunft in der README des Klang-Ordners. **Die Lizenz dieser Dateien ist nicht
nachgeprüft** (dort „noch zu bestätigen“), bei Knistern, Pfeifen und Vorbeizischen fehlt die Quelle ganz.

**Fehlt noch (echte Aufnahme gesucht):** Flasche dreht auf dem Tisch, Auslösen der Fotobox, Schnarchen, Filzstift beim Bemalen, Knall für Konfetti-Kanone und Luftballons, Zischen der Funken, tiefer
Schlag zum Drop, Schaumkanone, Seifenblasen, Klatschen im Tanzkreis im Takt, Puck auf dem Airhockey-Tisch,
Stimmengewirr im Saal. In Commons gefunden, aber nicht ladbar gewesen: „Snoring of old man.ogg“ (CC0),
„Restaurant ambience.ogg“ (gemeinfrei), „377124 tubbsmedia marker-lines.wav“ (CC0), „Zzrrrp sizzle.ogg“,
„Clapping hurray (cropped).oga“, „Fireworks piece.ogg“ (gemeinfrei) — ein späterer Versuch lohnt.

Ursprüngliche Liste: Ablauf und Quellen: ARBEITSWEISE-SPIELE.md
Abschnitt 7 (mehrere Varianten je Klang, Lautstärke messen, Quelle in die README).

- **Bar:** Glas wird hingestellt/eingeschenkt, Schluck, Gläser stoßen an (das Anstoßen selbst ist auch noch nicht
  gebaut), „Aah“ nach dem Kurzen.
- **Rausch:** Schluckauf, Kotzen, Platschen der Pfütze, Ausrutschen.
- **Sofa:** Hinsetzen ins Polster, Chips knuspern und Rascheln der Schale, Schnarchen, Filzstift beim Bemalen.
- **Sachen in der Hand:** Tröte, Knall der Konfetti-Kanone, Knistern der Wunderkerze, Fächer, Ploppen der Seifenblasen.
- **Tanzen (Runde 5):** Klatschen im Tanzkreis, Quietschen der Stange, Trampeln der Polonaise.
- **Pult (Runde 4):** Zischen der Funken, Jubel und ein tiefer Schlag beim Drop, Platzen der Luftballons,
  Blubbern der Schaumkanone.
- **Später (mit ihren Runden):** Stange, Airhockey (Puck, Tor), Bierpong, Feuerwerk beim Dach, Jubel beim Drop.
- **Hintergrund im Saal:** Stimmengewirr und Gläserklirren an der Bar, leise, wenn keine Musik läuft.

## Nicht vorschlagen

Spotify (abgelehnt: braucht Premium und Anmeldung je Hörer), Punktekonten, Erfolge, weitere Währungen (seit 29.11.2026 gibt es
auf Wunsch des Nutzers die Website-Währung „Kronkorken“ — keine zweite vorschlagen).
