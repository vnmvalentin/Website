# Titelbilder für Spiele und Werkzeuge

Je Spiel und Werkzeug liegt hier ein Ordner mit Einzelbildern (Figuren, Gegenstände, Aufnahmen aus dem Spiel).
Gib einer Bild-KI die Bilder eines Ordners zusammen mit dem Auftrag darunter, und sie baut daraus ein Titelbild.
Das fertige Titelbild steht auf den Karten der Übersichtsseiten; beim Überfahren folgt die Diashow mit echten Aufnahmen.

## Format für alle Titelbilder

- 16:9 (z. B. 1024 × 572 wie die ersten zehn Bilder), als WebP, PNG oder JPG.
- Alles Wichtige in der Bildmitte halten: Die Karten schneiden links und rechts etwas ab.
- Kein Text und kein Logo im Bild. Der Name steht unter dem Bild auf der Karte.
- Hintergrund in der Kartenfarbe des Spiels (steht unten je Eintrag), damit die Wand aus Karten zusammenpasst.
- Fertige Datei ablegen als `Frontend/src/assets/titelbilder/<ordner>.webp` (Name wie der Ordner hier, z. B. `garden.webp` oder
  `cr-minigames.webp`; Ausnahme: die Twitch-Overlays heißen `twitch-tools.webp`). Sie erscheint dann von selbst als erstes Bild der Karte (`config/titelbilder.js`).
  Quadratische Symbole (wie beim Discord-Bot) dort in `GANZ` eintragen, damit sie ganz gezeigt werden.

## Auftrag, der für alle gilt

Diesen Absatz jedem Auftrag voranstellen, damit alle Bilder aus einer Hand wirken:

> Create a game cover illustration, 4:3, 1600×1200. Use the attached images as the exact reference for characters,
> objects and style of this game; keep their look recognisable, do not invent a different art style.
> Compose them into one dynamic scene with a clear main subject in the centre, large shapes, strong silhouette,
> readable at thumbnail size. Flat background in the given colour with a subtle darker shade towards the edges.
> No text, no letters, no logo, no UI, no border, no watermark.

## Spiele

| Ordner | Kartenfarbe | Auftrag (hinten anhängen) | Material im Ordner |
| --- | --- | --- | --- |
| adventures | #ffb454 | One hero (the knight) in the centre, weapons firing outward on their own, surrounded by a huge horde of slimes, goblins, skeletons and bats closing in; a giant boss looming behind. Feeling: one against a thousand. | Spielaufnahme, 4 Helden, 5 Gegner, 4 Bosse |
| garden | #a6e36a | A cosy farm seen slightly from above: chicken, cow, pig, cat and sheep between oversized strawberries, carrots and apples; the merchant's stall and the shed in the background. Feeling: friendly, abundant harvest. | 2 Spielaufnahmen, 5 Tiere, 5 Pflanzen, Händler, Läden, Schuppen, Ladebild |
| spieleabend | #ffd84d | A small living room with a round table; four colourful blob characters gather around a Connect Four board and a pile of game pieces. Feeling: friends' game night. | nur 1 Spielaufnahme (Einzelbilder fehlen) |
| blobby | #7fd6ff | Two round blob characters jumping at a volleyball net on a beach, one smashing the ball; different balls (water ball, melon, disco ball) flying around as power-ups. Feeling: fast summer duel. | 2 Spielaufnahmen, 5 Bälle, 3 Plätze, 3 Blob-Muster |
| blobby-3d | #8fb8ff | View from behind one blob character at a pool volleyball court, the ball coming straight at the viewer over the net, the opponent blob small on the far side. Feeling: you are the blob. | 2 Spielaufnahmen, Ball, Platz, 2 Blob-Muster |
| seed-runners | #7de3c3 | Several small runners racing through a blocky side-scrolling level with platforms, spikes and crystals, a finish flag far right. Feeling: speedrun race. | nur 1 Spielaufnahme (Einzelbilder fehlen) |
| sacrifice-and-sigils | #d9c4a3 | A dark wooden table lit by candles; a hand lays a creature card onto the table next to a brass scale tipping to one side, other creature cards fanned out. Feeling: eerie, quiet tension. | Spielaufnahme, 12 Kartenbilder aus 6 Familien |
| flick-soccer | #b6f09c | Bottle caps as football players on a green pitch seen from above, one cap pulled back and released, the ball rolling towards the goal. Feeling: tabletop football. | Spielaufnahme, 6 Scheiben-Designs |
| worldflip | #c9b3ff | A card table floating in space; four small worlds tilt around the table, one breaking away, cards sliding; dressed-up player figures holding their hands of cards. Feeling: the world tips over mid-game. | Spielaufnahme, 4 Outfits, 3 Hüte, 2 Zubehör |
| lights-out | #ff9d8a | A single flashlight beam cutting through a pitch-dark forest by a lake jetty and a tent; something tall barely visible at the edge of the light. Feeling: dread, almost nothing visible. Keep the background nearly black, card colour only as a faint rim light. | 2 Spielaufnahmen, 2 Fotos (Steg, Zelt) |

## Werkzeuge und Community

Für Werkzeuge gibt es nur die Aufnahme des Overlays. Das Titelbild zeigt hier besser eine Szene als das Overlay selbst;
das echte Overlay kommt in der Diashow.

| Ordner | Kartenfarbe | Auftrag (hinten anhängen) | Material im Ordner |
| --- | --- | --- | --- |
| win-tracker | #9ad0ff | A streamer's desk seen from behind; on the screen a trophy counter climbing, a shield-shaped league badge and a row of eight cards. Feeling: tracking a winning streak. | 1 Overlay-Aufnahme |
| win-challenge | #ffb3a1 | A big tally counter and a stopwatch, a checklist with several challenges ticked off, one still open. Feeling: challenge run against the clock. | 1 Overlay-Aufnahme |
| bingo | #b9f0a8 | A five-by-five bingo card with several fields stamped, one row almost complete, chat bubbles flying towards it. Feeling: the chat plays along. | 1 Overlay-Aufnahme |
| twitch-overlays | #d3bcff | Three floating stream widgets: a poll with two bars, a prediction with two sides, a goal bar filling up. Feeling: live interaction. | 4 Overlay-Aufnahmen |
| discord-bot | #aab6ff | A friendly small robot handing out coins and badges to a group of chat avatars. Feeling: helpful community bot. | 1 Aufnahme |
| giveaways | #ffe08a | A gift box bursting open, tickets with numbers flying out, one ticket highlighted. Feeling: someone wins. | 1 Aufnahme |
| abstimmungen | #ffe08a | A ballot box with coloured voting cards dropping in, a bar chart growing behind it. Feeling: your vote counts. | 1 Aufnahme |
| tanzfigur | #ffc2e0 | A customisable mannequin figure dancing on a lit dance floor, clothing pieces floating around it. Feeling: build your own dancer. | 2 Aufnahmen |
| cr-minigames | #ffd166 | Eight blank playing cards being drafted around a table by several players, a spinning wheel in the middle. Do not use Clash Royale characters, logos or card art. Feeling: card draft party. | 1 Aufnahme |

## Was noch fehlt

- Spieleabend und Seed Runners haben keine Einzelbilder, weil dort alles im Spiel gezeichnet wird. Dafür müssen
  Nahaufnahmen (Figur, Tisch, Level-Teile) aus dem laufenden Spiel fotografiert werden.
- Für die Diashow braucht jedes Spiel drei bis vier Aufnahmen. Heute haben nur Farm, Blobby, Blobby 3D und
  Lights Out zwei; alle anderen eine.
