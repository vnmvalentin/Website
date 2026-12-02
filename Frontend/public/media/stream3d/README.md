# Figuren der 3D-Stream-Szenen

`dancer.glb` — die Chatter-Figur für Stream Starting (Party) und Stream Ending (Kino), geladen über
`src/pages/StreamScenes/mocapFigure.js`.

- **Figur + Alltagsclips:** Quaternius „Universal Animation Library“ (Standard), **CC0**.
  Behalten: idle, talk, walk, jog, sitEnter, sit, sitTalk, sitExit, danceQ, jumpStart, jumpLand.
- **Tänze:** CMU Graphics Lab Motion Capture Database (BVH-Fassung von B. Hahne / cgspeed),
  frei nutzbar, auch kommerziell — nur die Rohdaten selbst dürfen nicht weiterverkauft werden.
  Clips: salsa (60_01), salsa2 (61_03), charleston (93_03), charleston2 (93_08), lambada (55_02),
  whirl (55_01), russian (90_30), mickey (120_05), groove (111_05), groove2 (113_04),
  chicken (18_15), modern (05_02), bhangra (94_01), jacks (22_16), hop (49_02), footwork (85_04),
  sideflip (90_08, einmalig), moonwalk (90_32, Wanderung entfernt — die Szene schiebt die Figur).

Aufbereitung: `scripts/dancerBake/` — BVH → Mannequin über Weltdrehungen relativ zur T-Pose (beide
Skelette stehen im ersten Bild in T-Pose mit Blick nach +z), Schleifenpunkt per Posenabstand,
Hüfte auf 30 % der Wanderung gedämpft, Boden über das 10-%-Quantil des tiefsten Fußes.
Danach `gltf-transform resample → prune → meshopt`.

## Bewegungen der Blobs (`people/`)

Bis 2.12.2026 lagen hier 38 Comic-Figuren (Quaternius „Ultimate Animated Character Pack“, CC0) für die Stream-Szenen.
Seitdem zeigen alle Szenen Blobs; die Figuren-Dateien sind gelöscht (stehen in der git-Geschichte). Geblieben ist nur
`clips.glb` — das Skelett mit allen Bewegungen, das `src/pages/Worldflip/scene/blobRig.js` lädt.

- **`clips.glb`:** BaseCharacter + alle 29 Bewegungen aus `dancer.glb`, übertragen mit
  `scripts/dancerBake/retargetPeople.mjs` (Ziel erst rechnerisch in T-Pose, Füße sind IK-Knochen).
- **Nachgerüstet am 24.11.2026** (für den Partykeller, nur in `clips.glb`, nicht in `dancer.glb`): zehn weitere
  CMU-Tänze mit längerer Abfolge — macarena (143_35), toprock (85_03), breakdance (85_12), russian2 (90_31),
  bhangra2 (94_03), bhangra3 (94_07), bhangra4 (94_11), charleston3 (93_04), twistTanz (141_12), salsa3 (60_08).
  Quelle und Lizenz wie oben (CMU, BVH-Fassung github.com/Shriinivas/cmubvh). Ausschnitte und Schleifenlängen:
  `scripts/dancerBake/dances2.json`; Ablauf: `scripts/dancerBake/nachruesten.mjs`. Die Datei wuchs von 814 KB auf 1,4 MB.
- Umwandlung: FBX → GLB mit FBX2glTF, dann gltf-transform `dedup → weld → resample → prune → meshopt`
  (Werkzeuge nur im Scratch-Ordner installiert). Haut ist im Paket ein schwarzer Platzhalter — der Hautton
  wird zur Laufzeit gesetzt; „Face“ sind die Augen.

## Auch für Lights Out

`dancer.glb` ist seit 21.10.2026 zugleich die Grundlage der Monster in Lights Out
(`src/pages/LightsOut/monsterModel.js`). Seit 12.11.2026 kommen von hier nur noch Skelett und die Clips
idle/walk/jog — der Körper wird im Spiel neu geformt (`monsterBody.js`); die Puppe selbst sieht man nur noch
als Mitspieler im Koop. Datei also nicht als „nur Stream“ entfernen oder umbenennen.

## Halloween-Deko (`halloween/`)

`halloween.glb` — Thema „Halloween“ von Stream Starting (Steuerpult → Aussehen), geladen über
`src/pages/StreamScenes/halloweenDecor.js` (erst beim ersten Einschalten).

- **Modelle:** KayKit „Halloween Bits 1.0“ von Kay Lousberg, **CC0** (`LICENSE_KayKit.txt`; Quelle:
  github.com/KayKit-Game-Assets/KayKit-Halloween-Bits-1.0). 25 der .gltf-Dateien mit einem kleinen
  Skript zu einer GLB zusammengefügt (jedes Modell = Wurzelknoten `HW_<dateiname>`, ein gemeinsamer
  Farbatlas eingebettet). Leuchtende Felder des Atlas (Kürbisgesicht innen, Laternenglas) setzt der Code
  über eine eigene Maske.

## Hype-Train-Zug (`train/`)

Kenney „Train Kit“ 1.1, **CC0** (kenney.nl). Genutzt: `train-locomotive-b` (Lok), `train-locomotive-passenger-a`
(Personenwagen), `track-detailed` (Gleis), Farbpalette `Textures/colormap.png`. Unverändert übernommen; eingefärbt
wird zur Laufzeit über eine umgefärbte Kopie der Palette (`src/pages/StreamTool/hypeTrain3d.js`).
