# Herkunft der Titelbild-Hintergründe

Gebaut werden die Titelbilder mit `Frontend/scripts/titelbilder.cjs` (Anleitung: `ANLEITUNG.md`). Hier steht, woher
jeder Hintergrund (`<id>/hintergrund.webp`) kommt.

## Aus den eigenen Spielen

| Karte | Aufnahme |
| --- | --- |
| partykeller | Partykeller, Drehbuch `ueberblick`, Passage 1 — `node scripts/partykellerVideos/dreh.cjs bilder ueberblick --quer` |
| tanzfigur | Partykeller, Drehbuch `outfits`, Passage 2 — `node scripts/partykellerVideos/dreh.cjs bilder outfits --quer` |
| garden, adventures, flick-soccer, worldflip, lights-out | `VORSCHAU_BASE=http://localhost:5191 node scripts/vorschaubilder.cjs <id> --hintergrund` (Prüfstand: `node scripts/vorschauServer.cjs`) |
| spieleabend, blobby-3d | die Vorschaubilder `public/media/previews/<id>.webp` (schon ohne Bedienleisten) |
| royallion | Royallion (`/royallion`) nach einer Champion-Antwort auf Frage 1, Bedienleisten ausgeblendet, 1440 × 900 — Puppeteer gegen einen Prüfstand mit dem Royallion-Router (Speicher im Arbeitsspeicher); Arenen und Karten sind Clash-Royale-Grafiken aus dem Projekt |

## Werkzeuge und Community: eigene Overlays auf einer Spielszene

Seit 4.12.2026 keine Fotos aus dem Netz mehr. Hintergrund ist die Szene eines eigenen Spiels (Eintrag `szene` in
`titelbilder.cjs`, kräftig weichgezeichnet), darauf liegen die echten Overlays und Ansichten der Seite als Ebenen
(`<id>/ebene-*.webp`), freigestellt aus der laufenden Seite mit Beispieldaten aufgenommen:

| Karte | Szene | Ebenen |
| --- | --- | --- |
| twitch-tools | blobby-3d | Abstimmung und Follower-Ziel aus `/tools/twitch-overlays?vorschau=poll` bzw. `=goal` |
| win-challenge | worldflip | Overlay aus `/tools/win-challenge` (Kopf abgeschnitten) |
| bingo | spieleabend | Bingo-Overlay `/bingo/overlay/<key>` mit den Feldern aus `pages/StreamerTools/demoData.js` |
| ytm-bot | partykeller | Fenster der App (`Frontend/public/media/vorschau_ytmbot.png`) |
| discord-bot | adventures | Beispiel-Chat von `/tools/discord-bot` |
| giveaways | garden | Giveaway-Overlay `/overlay/giveaway`: Gewinner-Moment und Karte zum laufenden Giveaway |
| abstimmungen | flick-soccer | Ergebnis einer Frage auf `/Abstimmungen/<id>` |

Aufgenommen mit Puppeteer: Seite mit Beispieldaten öffnen (Anfragen an `/api` im Browser beantworten, wie
`beispielApi` in `scripts/vorschaubilder.cjs`), alles außer dem Element unsichtbar machen und mit durchsichtigem
Hintergrund aufnehmen (`omitBackground`), Rand mit sharp `trim()` kappen.

## Clash Royale

Die sechs Clash-Royale-Karten nehmen die offiziellen Saisonbilder aus `Frontend/src/assets/clashRoyale/bg/` (Supercell,
schon für die Clash-Royale-Seiten im Projekt). Nur für Clash-Royale-Seiten verwenden.
