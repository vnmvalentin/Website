# pixelfx (übernommen)

Pixelkunst-Effekte, die per Code gezeichnet werden — aus https://github.com/patch-gg/pixelfx,
Stand Commit `5294518ce7c72e48b6100a744596e0acf57f2826` (3.12.2026). MIT-Lizenz: `LICENSE` und `NOTICE.md` hier,
ausgeliefert als `public/media/pixelfx/LICENSE_pixelfx.txt`.

Nicht als npm-Paket eingebunden, sondern kopiert: Es werden nur wenige der rund 240 Effekte gebraucht, und `core/`
hat keine Abhängigkeiten.

## Was hier liegt

- `core/` — vollständig und unverändert (alle Effekte brauchen Teile davon).
- `fx/<art>/_lib.js` — die gemeinsamen Teile je Art, unverändert.
- Benutzte Effekte:

| Effekt | Wo |
|---|---|
| `ui/level-up` | Farm: Lichtsäule beim Level-Aufstieg · adVentures: „STUFE n!“ |
| `ui/quest-complete` | Farm: Band beim Abgeben von Missionen, Händler-Aufträgen, Erntefest |
| `critters/butterfly`, `critters/bird` | Farm: Schmetterlinge über Wiesen, Vogel über den Hof |
| `spawn/poof` | Farm: Käfer gefangen |
| `spawn/egg-hatch` | Farm: Schlüpfen in der Brutmaschine |
| `spawn/spawn-portal` | adVentures: Bodenportal beim Boss-Auftritt |
| `water/splash` | Farm: Fisch gefangen |
| `pickups/collect-burst` | adVentures: Funkeln beim Item (Farbe der Seltenheit) |
| `pickups/loot-beam` | adVentures: Lichtsäulen über Beute am Boden |
| `fire/fireball` | adVentures 3D: Feuerbälle (Magier, Feuer-Gegner), kreisende Feuerkugeln, Sonnenkranz (golden) |
| `projectiles/energy-disc` | adVentures 3D: Kriegsrad und Bumerang (Bronze), Orbitalklingen (Stahl) |
| `projectiles/arrow` | adVentures 3D: Pfeile |
| `projectiles/laser-bolt` | adVentures 3D: Laser (türkis) |
| `projectiles/plasma-shot` | adVentures 3D: Gift (grün), Seelen der Nekromantin, rote Kugeln der Gegner |
| `ice/ice-lance` | adVentures 3D: Eisnadeln und Eiskugeln der Gegner |

Einzige Änderung am Fremdcode: `pickups/loot-beam.js` hat die Option `item: false` (ohne Schwert und Schatten), weil das
Spiel den Gegenstand selbst zeichnet. Für ESLint gilt der Fremdcode als „so wie im Original“ (`eslint.config.js`).

## Eigene Teile

- `abspielen.js` — `Filmstreifen` (rechnet jedes Bild einmal, schneidet es zu, malt Farbe + Licht auf jede 2D-Leinwand,
  auch auf durchsichtige über einer 3D-Ansicht), `FxSpieler` (Streifen-Vorrat + laufende Abspielungen), `farbreihe`
  (8-stufige Palette aus einer Grundfarbe).
- `PixelFxBild.jsx` — ein Effekt als React-Bild in Menüs und Fenstern.
- In 3D-Szenen: `pages/Adventure/render3d/pixelSprites.js` legt jeden Effekt als Bildatlas ab und zeichnet ihn als zur
  Kamera gedrehte Fläche mit Tiefe, in Flugrichtung gedreht (benutzt `randAusblenden` aus `abspielen.js`).

## Einen weiteren Effekt dazunehmen

1. Datei aus `src/fx/<art>/` im Original-Repo nach `fx/<art>/` kopieren, ebenso `_lib.js` der Art, falls noch nicht da.
2. Imports prüfen: Effekte holen alles aus `../../core/index.js` und `./_lib.js` — weitere Dateien mitkopieren.
3. In der Tabelle oben eintragen.
4. Optionen stehen in `meta.options` des Effekts (meist `palette`, `seed`, manchmal `text` — die Pixelschrift kennt
   keine Umlaute).
