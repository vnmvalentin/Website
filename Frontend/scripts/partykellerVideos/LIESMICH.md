# Partykeller-Videos

Dreht kurze Hochkant-Clips (1080 × 1920, 20–36 s, ohne Ton) aus dem echten Partykeller und schreibt zu jedem Clip den
Sprechtext mit Zeitmarken und eine Untertitel-Datei. Du sprichst nur noch ein.

## Befehle (aus `Frontend/`, in PowerShell)

```powershell
node scripts\partykellerVideos\dreh.cjs liste            # alle Drehbücher
node scripts\partykellerVideos\dreh.cjs pruefen          # Texte und Zeiten prüfen, ohne Browser
node scripts\partykellerVideos\dreh.cjs texte            # nur Sprechtexte + Untertitel für alle schreiben
node scripts\partykellerVideos\dreh.cjs bilder dach-auf  # Probelauf: ein Standbild je Passage + Bogen
node scripts\partykellerVideos\dreh.cjs dreh dach-auf    # einen Clip aufnehmen
node scripts\partykellerVideos\dreh.cjs dreh alle        # alle Clips nacheinander
```

Ziel: `Videos\vnmvalentin\partykeller\` in deinem Benutzerordner (anders mit `--aus=<ordner>`). Je Clip entstehen

- `<id>.mp4` — das Bild, ohne Ton
- `<id>.txt` — der Sprechtext: jede Zeile mit ihrem Zeitfenster, darunter, was in dem Moment zu sehen ist
- `<id>.srt` — dieselben Zeilen als Untertitel (lässt sich in CapCut, DaVinci und TikTok laden)
- bei `bilder`: `<id>_bogen.jpg` — alle Passagen nebeneinander, zum schnellen Durchsehen

Das Werkzeug startet seinen eigenen kleinen Server (Port 3366) und einen eigenen Vite (Port 5366) und beendet beide
wieder. Dein laufendes Backend (3001) und dein Vite (5173) bleiben unberührt, Datenbanken werden nicht angefasst.

## Was du wissen musst

- **Kein Ton, keine YouTube-Musik.** In der Aufnahme wird YouTube nie geladen: Die Rechte an den Liedern hast du für
  Videos nicht. Der DJ „legt auf“ (Licht und Takt laufen), aber es spielt nichts. Musik unter dem Video nur aus einer
  Quelle, deren Lizenz das erlaubt — die Sound-Bibliothek von TikTok oder YouTube Shorts ist dafür da.
- **Streamer-Modus ist an**, die Gäste tragen nur Sachen, die auf TikTok und YouTube durchgehen.
- **Geheimnisse kommen nicht vor.** `pruefen` bricht ab, wenn ein Text eines verrät.
- **Aufgenommen wird unsichtbar** (kein Fenster, nichts nimmt dir den Fokus). Meldet ein Lauf weniger als 20 Bilder je
  Sekunde, hilft `--sichtbar`: dann öffnet sich ein Chrome-Fenster, das während der Aufnahme offen bleiben muss.
- Während einer Aufnahme möglichst nichts Schweres nebenher laufen lassen (kein Spiel, kein zweiter Build).
- ffmpeg wird unter `C:\Program Files\ShareX\ffmpeg.exe` gesucht, sonst über die Variable `FFMPEG` oder im PATH.

## Ein Drehbuch ändern oder ein neues schreiben

Alle Drehbücher stehen in `drehbuecher.cjs`, die Erklärung der Felder oben in der Datei. Kurz:

- `passagen` ist dein Text. Erste Passage = Aufhänger, höchstens 2,6 s. Mehr als 3,2 Wörter je Sekunde lässt
  `pruefen` nicht durch.
- `aufbau` stellt alle hin, `ablauf` ist das, was während der Aufnahme passiert (`t` = Sekunde).
- Orte sind Namen aus dem Spiel (`"tanzen.js#STANGE"`), keine Zahlen. Zieht ein Raum um, zieht der Clip mit.
- Nach jeder Änderung an einem Drehbuch und nach jedem Umbau im Club: erst `bilder <id>`, Bogen ansehen, dann `dreh`.

`haengtAn` an jedem Drehbuch sagt, von welchem Teil des Clubs der Clip lebt. Wurde dort umgebaut, den Clip neu prüfen.

## Dateien

| Datei | Zweck |
| --- | --- |
| `dreh.cjs` | Ablauf: Server starten, Saal öffnen, Gäste hineinschicken, aufnehmen, schneiden, Texte schreiben |
| `drehbuecher.cjs` | die Drehbücher als Daten |
| `attrappe.cjs` | Server nur mit den Sockets des Partykellers, alles im Arbeitsspeicher |
| `vite.video.mjs` | Vite für die Aufnahme (ohne Neuladen, mit einem Haken für die eigene Figur) |
