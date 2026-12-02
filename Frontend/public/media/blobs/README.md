# Bewegungen der Blobs

`kern.glb` enthält das Skelett und die Bewegungen, die jedes Spiel mit Blobs sofort braucht (stehen, gehen, laufen,
sitzen, springen, Siegertanz). Erzeugt aus `../stream3d/people/clips.glb` (Quaternius, CC0) mit
`node scripts/dancerBake/blobKern.mjs` im Ordner Frontend. Nicht von Hand ändern: neue Bewegung dort in `KERN`
eintragen und neu erzeugen. Alle übrigen Bewegungen lädt der Blob bei Bedarf aus der großen Datei nach
(`src/pages/Worldflip/scene/blobRig.js`).
