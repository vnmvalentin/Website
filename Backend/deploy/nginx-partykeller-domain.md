# Eigene Domain für den Partykeller (nginx)

Stand 2.12.2026. Vorlage, **noch nicht auf dem Server** — erst einspielen, wenn eine Domain gekauft ist und ihr
DNS auf den Server zeigt. `BEISPIEL-DOMAIN.de` überall durch die echte Domain ersetzen.

## Was die Domain tun soll: nur weiterleiten

Die Zusatz-Domain liefert selbst nichts aus. Jede Adresse darunter antwortet mit **301** auf
`https://vnmvalentin.de/partykeller` (bzw. mit dem Saal-Code dahinter). Gründe:

- **Ein Ort für alles.** Anmeldung (Twitch, Discord), Cookies, Laden, Stripe-Rückwege, Mitteilungen und der
  Service Worker hängen an `vnmvalentin.de`. Unter einer zweiten Domain müsste jedes davon ein zweites Mal
  eingerichtet werden: zweite Rückadresse bei Twitch und Discord, CORS für `/api`, Cookies gelten dort nicht (man wäre
  abgemeldet), Stripe-Rückwege, eigener Service Worker, eigene Rechtstexte-Adressen.
- **Suche.** Zwei Domains mit demselben Inhalt nehmen sich gegenseitig die Wirkung. Eine 301-Weiterleitung gibt
  Links auf die neue Domain an die Hauptseite weiter.
- **Zweck erfüllt.** Die Domain ist für Videos, Bio-Links und zum Sagen da („partykeller Punkt …“) — dafür reicht die
  Weiterleitung.

## 1. DNS beim Anbieter der Domain

```
BEISPIEL-DOMAIN.de.      A     <IP des Servers, dieselbe wie vnmvalentin.de>
www.BEISPIEL-DOMAIN.de.  A     <dieselbe IP>
```

(AAAA entsprechend, falls vnmvalentin.de eine IPv6-Adresse hat.)

## 2. Zertifikat

```bash
certbot certonly --nginx -d BEISPIEL-DOMAIN.de -d www.BEISPIEL-DOMAIN.de
```

## 3. Neue Datei `/etc/nginx/sites-available/partykeller-domain` (+ Link in `sites-enabled`)

```nginx
# Zusatz-Domain des Partykellers: nur Weiterleitung auf die Hauptseite (siehe Backend/deploy/nginx-partykeller-domain.md)
server {
    listen 80;
    listen [::]:80;
    server_name BEISPIEL-DOMAIN.de www.BEISPIEL-DOMAIN.de;
    # (certbot braucht seinen Pfad für die Verlängerung)
    location /.well-known/acme-challenge/ { root /var/www/html; }
    location / { return 301 https://BEISPIEL-DOMAIN.de$request_uri; }
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name BEISPIEL-DOMAIN.de www.BEISPIEL-DOMAIN.de;

    ssl_certificate     /etc/letsencrypt/live/BEISPIEL-DOMAIN.de/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/BEISPIEL-DOMAIN.de/privkey.pem;

    # Saal-Einladung: BEISPIEL-DOMAIN.de/ABC23 → vnmvalentin.de/partykeller/ABC23 (Codes: 4–8 Zeichen, ohne I O 0 1)
    location ~ "^/([A-HJ-NP-Za-hj-np-z2-9]{4,8})/?$" { return 301 https://vnmvalentin.de/partykeller/$1; }
    # die lesbare Seite
    location = /info { return 301 https://vnmvalentin.de/partykeller/info; }
    # alles andere: der Partykeller selbst
    location / { return 301 https://vnmvalentin.de/partykeller; }
}
```

Für eine **englische Domain** dieselbe Datei noch einmal, mit `?lang=en` an den drei Zielen — aber erst, wenn der
Partykeller englisch ist (Stand heute ist er nur deutsch).

## 4. Einspielen und prüfen

```bash
cp /etc/nginx/sites-available/mywebsite /root/nginx-backups/mywebsite.$(date +%F)   # wie immer vorher sichern
nginx -t && systemctl reload nginx
curl -sI https://BEISPIEL-DOMAIN.de/        | grep -i -E "^HTTP|^location"   # 301 → https://vnmvalentin.de/partykeller
curl -sI https://BEISPIEL-DOMAIN.de/ABC23   | grep -i -E "^HTTP|^location"   # 301 → …/partykeller/ABC23
curl -sI http://www.BEISPIEL-DOMAIN.de/x    | grep -i -E "^HTTP|^location"   # 301 → https://BEISPIEL-DOMAIN.de/x
```

## Was sonst dazugehört

- In der Google Search Console die neue Domain als eigene Property anlegen (zeigt, ob jemand darüber kommt).
- Der Fotobox-Streifen trägt `vnmvalentin.de/partykeller` (`Partykeller/fotobox.js FOTO_ADRESSE`) — dort könnte dann
  die kurze Domain stehen.
- Impressum: Eine reine Weiterleitung braucht kein eigenes; die Zielseite hat ihres.

## Nicht gewählt: das Spiel unter der eigenen Domain ausliefern

Ginge, kostet aber dauerhaft Pflege: zweiter `server`-Block mit allen Regeln der Hauptseite (Schutz, Vorschau-Weiche,
`/api`, `/socket.io`, Sprachchat), `FRONTEND_URL` und alle Rückwege im Backend müssten zwei Domains kennen, Anmeldung
und Käufe wären je Domain getrennt. Erst sinnvoll, wenn der Partykeller ein eigenes Produkt mit eigenem Konto wird.
