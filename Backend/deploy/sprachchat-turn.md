# Sprachchat im Partykeller: den Vermittler einrichten (coturn)

Der Sprachchat läuft nie direkt von Browser zu Browser — sonst sähen die Leute einander die IP-Adresse. Der Ton
geht immer über einen Vermittler (TURN-Server) auf dem eigenen Server. Solange `PK_TURN_HOST` und `PK_TURN_SECRET`
in der Server-`.env` fehlen, meldet das Menü „Der Sprachchat ist auf diesem Server nicht eingerichtet.“ — alles
andere im Partykeller läuft normal.

Code dazu: `Backend/partykeller/sprachZugang.js` (Zugangsdaten), `Frontend/src/pages/Partykeller/sprachchat.js`.

## Stand auf dem Server (eingerichtet am 25.11.2026)

Der Vermittler läuft auf dem VPS unter `turn.vnmvalentin.de` (der DNS-Eintrag `*.vnmvalentin.de` genügt dafür):

- coturn 4.6.1 aus dem Ubuntu-Paket, Dienst `coturn` (startet von selbst). Einstellungen: `/etc/turnserver.conf`,
  die Vorlage des Pakets liegt daneben als `/etc/turnserver.conf.paket`.
- Zertifikat von Let's Encrypt nur für `turn.vnmvalentin.de`; nach jeder Erneuerung kopiert
  `/etc/letsencrypt/renewal-hooks/deploy/coturn.sh` es nach `/etc/coturn/` und startet coturn neu.
- Firewall (ufw): 3478 TCP/UDP, 5349 TCP, 49160–49400 UDP.
- `PK_TURN_HOST` und `PK_TURN_SECRET` stehen in `/var/www/admin-api/.env`. Das Backend liest sie beim nächsten
  Start — also mit dem nächsten Deploy.
- **Abweichend von der Anleitung unten:**
  - Der Vermittler leitet NUR an sich selbst weiter (`denied-peer-ip=0.0.0.0-255.255.255.255`,
    `allowed-peer-ip=<eigene IP>`). Weil beide Seiten eines Gesprächs über ihn laufen, reicht das — und er lässt
    sich nicht als Durchreiche zu fremden Adressen missbrauchen.
  - Er hört nur auf der öffentlichen IPv4-Adresse (`listening-ip`, `relay-ip`).
  - Kein Protokoll der Gespräche (`no-stdout-log`, `log-file=/dev/null`): darin stünden die IP-Adressen der Leute.
    Zur Fehlersuche vorübergehend beide Zeilen durch `syslog` ersetzen, `systemctl restart coturn`,
    `journalctl -u coturn -f`.
- **Geprüft von außen** (zwei Verbindungen im Browser, nur über den Vermittler, mit kurzlebigen Zugangsdaten): UDP
  3478, TCP 3478 und TLS 5349 verbinden und übertragen; ein falsches Kennwort wird abgewiesen.
- **Zieht der Server um oder bekommt eine neue IP:** die drei Zeilen mit der IP in `/etc/turnserver.conf` anpassen.

## 1. Adresse

Im DNS einen Eintrag `turn.<deine-domain>` auf die IP des Servers legen (A, ggf. AAAA). **Nicht** über einen
Proxy wie Cloudflare leiten (nur „DNS only“): Der Vermittler spricht kein HTTP.

## 2. Installieren

```bash
sudo apt install coturn
sudo sed -i 's/^#TURNSERVER_ENABLED=1/TURNSERVER_ENABLED=1/' /etc/default/coturn
```

## 3. Zertifikat

```bash
sudo certbot certonly --nginx -d turn.<deine-domain>
```

coturn läuft als Benutzer `turnserver` und darf die Dateien unter `/etc/letsencrypt/live` nicht lesen. Deshalb nach
jeder Erneuerung kopieren — Datei `/etc/letsencrypt/renewal-hooks/deploy/coturn.sh` (ausführbar machen):

```bash
#!/bin/sh
install -o turnserver -g turnserver -m 600 /etc/letsencrypt/live/turn.<deine-domain>/fullchain.pem /etc/coturn/cert.pem
install -o turnserver -g turnserver -m 600 /etc/letsencrypt/live/turn.<deine-domain>/privkey.pem /etc/coturn/key.pem
systemctl restart coturn
```

Einmal von Hand ausführen (`sudo mkdir -p /etc/coturn` davor).

## 4. Geheimnis erzeugen

```bash
openssl rand -hex 32
```

Dieselbe Zeichenfolge kommt in `turnserver.conf` und in die `.env` des Backends.

## 5. /etc/turnserver.conf

```
listening-port=3478
tls-listening-port=5349
fingerprint
use-auth-secret
static-auth-secret=<das Geheimnis>
realm=turn.<deine-domain>
cert=/etc/coturn/cert.pem
pkey=/etc/coturn/key.pem

# Bereich, über den der Ton läuft (in der Firewall freigeben)
min-port=49160
max-port=49400

# nur Ton für den Partykeller, nichts anderes
no-cli
no-multicast-peers
no-tlsv1
no-tlsv1_1
stale-nonce=600
# je Person bis zu 10 Gespräche, jedes belegt bis zu drei Plätze (UDP, TCP, TLS)
user-quota=60
total-quota=1200
# Bytes je Sekunde und Verbindung (reichlich für eine Stimme)
max-bps=64000

# der Vermittler darf nicht ins eigene Netz weiterleiten
denied-peer-ip=10.0.0.0-10.255.255.255
denied-peer-ip=172.16.0.0-172.31.255.255
denied-peer-ip=192.168.0.0-192.168.255.255
denied-peer-ip=127.0.0.0-127.255.255.255
denied-peer-ip=169.254.0.0-169.254.255.255

# keine Adressen ins Protokoll
no-stdout-log
simple-log
log-file=/var/log/turnserver.log
```

Steht der Server hinter einer umgesetzten Adresse (NAT, manche Anbieter): zusätzlich
`external-ip=<öffentliche IP>/<interne IP>`. Weil hier beide Seiten eines Gesprächs über denselben Vermittler
laufen, muss er seine EIGENE öffentliche Adresse erreichen dürfen — die steht in keiner der `denied-peer-ip`-Zeilen.

## 6. Firewall

```bash
sudo ufw allow 3478/tcp
sudo ufw allow 3478/udp
sudo ufw allow 5349/tcp
sudo ufw allow 49160:49400/udp
```

Beim Anbieter des Servers dieselben Ports freigeben, falls es dort eine eigene Firewall gibt.

## 7. Backend

In die `.env` auf dem Server:

```
PK_TURN_HOST=turn.<deine-domain>
PK_TURN_SECRET=<das Geheimnis>
```

`PK_SPRACH_DIREKT` dort **nie** setzen (nur für den Prüfstand am eigenen Rechner: ohne Vermittler, direkt).
Danach `sudo systemctl restart coturn` und das Backend neu starten.

## 8. Prüfen

- `sudo systemctl status coturn` — läuft.
- Im Partykeller mit zwei Geräten (eins am besten im Mobilfunk) den Sprachchat einschalten und nebeneinander stellen.
- In Chrome `chrome://webrtc-internals` öffnen: Beim aktiven Paar muss auf beiden Seiten `relay` stehen.
- Kommt keine Verbindung zustande: Ports (Schritt 6), Zertifikat (Schritt 3) und ob die Uhr des Servers stimmt
  (die Zugangsdaten gelten sechs Stunden und hängen an der Uhrzeit).

**Stand 25.11.2026:** Nach dieser Anleitung ist der Server eingerichtet (Abweichungen stehen oben unter „Stand auf
dem Server“). Noch nicht ausprobiert: der Sprachchat im Partykeller selbst über den Vermittler, mit echten Stimmen —
das geht erst nach dem nächsten Deploy.

## Größe

Eine Stimme braucht etwa 30–40 kbit/s je Richtung. Jeder ist mit höchstens 10 Leuten in seiner Nähe verbunden;
ein voller Saal mit 16 Leuten auf einem Fleck kommt damit auf rund 5–6 Mbit/s über den Vermittler. `max-bps` und
`total-quota` oben begrenzen Missbrauch.
