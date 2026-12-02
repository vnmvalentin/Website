# Härtung des Servers (25.11.2026)

Was am 25.11.2026 auf dem VPS eingestellt wurde, wo es steht und wie man es zurücknimmt. Anlass: eine Prüfung des
Servers (SSH nahm Passwörter an, rund 21.000 Fehlversuche am Tag; keine automatischen Updates; Dienste ohne
Abschottung; keine Schutz-Kopfzeilen). Der Schutz vor Bots und Fluten steht in `nginx-schutz.md`, der Vermittler
für den Sprachchat in `sprachchat-turn.md`.

## 1. SSH: nur noch mit Schlüssel, dazu fail2ban

- `/etc/ssh/sshd_config.d/00-haertung.conf`: `PasswordAuthentication no`, `KbdInteractiveAuthentication no`,
  `PermitRootLogin prohibit-password`, `X11Forwarding no`, `MaxAuthTries 3`, `LoginGraceTime 30`.
  Die Datei wird vor `/etc/ssh/sshd_config` gelesen und gewinnt.
- **Neuer Rechner, neuer Schlüssel:** von einem Rechner, der schon hineinkommt, den öffentlichen Schlüssel an
  `/root/.ssh/authorized_keys` anhängen. **Kein Schlüssel mehr da:** Konsole (VNC) im Kundenbereich von Contabo,
  dort die Datei oben löschen und `systemctl reload ssh`.
- fail2ban (`/etc/fail2ban/jail.local`): fünf Fehlversuche in zehn Minuten sperren die Adresse für eine Stunde,
  Wiederholungstäter immer länger (bis eine Woche). Ansehen: `fail2ban-client status sshd`, entsperren:
  `fail2ban-client unban <IP>`.

## 2. Automatische Sicherheitsupdates

- Paket `unattended-upgrades`, `/etc/apt/apt.conf.d/20auto-upgrades` (täglich) und `52haertung` (kein Neustart von
  selbst). Es kommen nur Sicherheitsupdates von Ubuntu.
- Ob ein Neustart nötig ist, steht in `/var/run/reboot-required` — dann zu einer ruhigen Zeit `reboot`.
- Protokoll: `/var/log/unattended-upgrades/`.

## 3. Rechte der Geheimnisse und Daten

- `/etc/admin-api.env` und `/var/www/admin-api/.env`: 600 (nur der Besitzer liest).
- `/var/www/admin-api/data`: 750 (andere Konten kommen nicht hinein).
- Neue Dateien der Dienste sind durch `UMask=0027` (Punkt 4) nicht mehr für alle lesbar.

## 4. Dienste abgeschottet (systemd)

Für `admin-api`, `blobby` und `admin-status` liegt je eine Datei `/etc/systemd/system/<dienst>.service.d/haertung.conf`:
Schreiben nur in `/var/www/admin-api/data`, `/root` und `/home` unsichtbar, eigenes `/tmp`, keine Geräte, keine neuen
Rechte, nur Netz und die üblichen Systemaufrufe. `systemd-analyze security admin-api` zeigt 1,7 (vorher 9,2).

- **Wenn der Dienst nach einem Deploy an eine NEUE Stelle schreiben will** (außerhalb von `data/`), scheitert das mit
  `EROFS` (read-only file system) im Protokoll (`journalctl -u admin-api`). Dann die Stelle in der Datei bei
  `ReadWritePaths=` ergänzen, `systemctl daemon-reload`, Dienst neu starten.
- **Wenn das Backend ein fremdes Programm starten soll** (z. B. einen Browser für Bilder): `RestrictNamespaces` und
  `SystemCallFilter` können das verhindern — dann gezielt lockern, nicht die ganze Datei löschen.
- Zurück: die Datei löschen, `systemctl daemon-reload`, Dienst neu starten.
- `deploy.sh` lässt diese Dateien in Ruhe (es schreibt nur die Dienst-Datei von `admin-status` selbst).

## 5. Schutz-Kopfzeilen in nginx

- `/etc/nginx/conf.d/00-haertung.conf`: `server_tokens off` (keine Versionsnummer) und die Zuordnung
  `$rahmen_kopf` (Adressen mit „overlay“ dürfen überall eingebettet werden, alles andere nur von der Website selbst).
- `/etc/nginx/snippets/schutz-kopf.conf`: `Strict-Transport-Security` (ein Jahr, ohne Unteradressen),
  `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options`.
  Eingebunden im `server { }` für vnmvalentin.de und noch einmal in den zwei `location`-Blöcken mit eigenem
  `add_header` (`.html`, `/assets/`) — **eine `location` mit eigenem `add_header` erbt die Zeilen des Servers nicht.**
  Wer eine neue `location` mit `add_header` anlegt, bindet die Datei dort mit ein.
- `/etc/nginx/snippets/schutz-proxy.conf`: blendet dieselben Kopfzeilen des Backends aus (sie stünden sonst doppelt);
  eingebunden hinter jedem `proxy_pass` auf Port 3001.
- Sicherung des Stands davor: `/root/nginx-backups/mywebsite.2026-11-25-vor-kopfzeilen`.
- **Soll eine fremde Seite etwas anderes als ein Overlay einbetten dürfen:** die Adresse in der Zuordnung
  `$rahmen_kopf` ergänzen (`nginx -t && systemctl reload nginx`).

## Geprüft am 25.11.2026

- Anmeldung mit Schlüssel geht, mit Passwort wird sie abgewiesen; fail2ban sperrte in den ersten Sekunden drei Adressen.
- Alle drei Dienste starten mit den Regeln ohne Fehler im Protokoll, antworten wie vorher und schreiben in `data/`.
- Kopfzeilen von außen an Startseite, Unterseite, Skript, Stil, API, Socket und Overlay geprüft (Overlay ohne
  `X-Frame-Options`); fünf Seiten im Browser geladen, keine Lade- oder Rahmenfehler.
- **Nicht geprüft:** die nächtliche Sicherung (03:30) unter den neuen Regeln — am nächsten Morgen nachsehen, ob unter
  `data/sicherungen/` ein Ordner mit dem Datum liegt. Ebenso: ein kompletter Deploy unter den neuen Regeln, Stripe-
  Zahlungen, Twitch-/Discord-Anmeldung (sie laufen über dieselben Wege wie vorher, wurden aber nicht durchgespielt).

## 6. Sicherungen verschlüsselt ins Google Drive (rclone)

- Jede Nacht um 04:30 (eine Stunde nach der Datensicherung) gleicht `drive-sicherung.timer` den Ordner
  `/var/www/admin-api/data/sicherungen` mit dem Drive-Ordner `vnmvalentin-sicherung` ab: Neues kommt dazu, Geändertes
  wird überschrieben, Weggefallenes entfernt (bei Google liegt es dann noch 30 Tage im Papierkorb).
- **Verschlüsselt:** Inhalt und Dateinamen. Google sieht nur unlesbare Namen. Die zwei Kennwörter liegen in
  `/root/drive-kennwort.txt` — **außerhalb des Servers aufbewahren**; ohne sie sind die Dateien im Drive wertlos.
  In derselben Datei steht, wie man auf einem anderen Rechner wiederherstellt.
- Zugänge in `/root/.config/rclone/rclone.conf` (600): `gdrive` (Google, nur Dateien, die rclone selbst angelegt hat —
  Freigabe `drive.file`) und `drive-sicher` (die Verschlüsselung darüber).
- Ansehen: `systemctl status drive-sicherung`, `journalctl -u drive-sicherung`, Inhalt `rclone ls drive-sicher:`,
  Vergleich `rclone cryptcheck /var/www/admin-api/data/sicherungen drive-sicher:`. Von Hand: `systemctl start drive-sicherung`.
- Zugriff entziehen: im Google-Konto unter „Sicherheit → Drittanbieter-Apps“ rclone entfernen.
- Der Abgleich meldet einen Fehlschlag bisher nirgends — nur im Protokoll.

## Noch offen (aus der Prüfung)

- Das Backend lauscht auf allen Adressen (`0.0.0.0:3001`); die Firewall hält den Port zu. Sauberer: an `127.0.0.1` binden.
- Alte Ordner in `/root`: `bot`, `twitch-api` (mit eigener `.env`), `vnmvalentin-site`.
