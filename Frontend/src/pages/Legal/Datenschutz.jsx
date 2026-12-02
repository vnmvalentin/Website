// Datenschutz.jsx — /datenschutz: Datenschutzerklärung der Website (ohne den Discord-Bot, der hat
// seine eigene unter /discord-bot/privacy).
//
// Beschrieben ist, was die Website tatsächlich tut. Kommt ein neuer Dienst dazu (Einbettung,
// Zahlungsart, Auswertung), gehört er hier hinein — ebenso, wenn einer wegfällt.
//
// Die englische Fassung steht in DatenschutzEn.jsx (seit 21.11.2026) — jede Änderung hier dort nachziehen.
import React from "react";
import { Link } from "react-router-dom";
import LegalPage, { Section, List, Operator, Mail } from "./LegalPage";
import { useLegalLang } from "./useLegalLang.js";
import DatenschutzEn from "./DatenschutzEn";
import { LEGAL } from "../../config/legal";

const A = ({ to, children }) => <Link to={to} className="text-accent-soft hover:text-white underline-offset-2 hover:underline">{children}</Link>;

export default function Datenschutz() {
  const lang = useLegalLang();
  if (lang === "en") return <DatenschutzEn />;
  return (
    <LegalPage title="Datenschutzerklärung" description="Welche Daten vnmvalentin.de verarbeitet und wofür." path="/datenschutz">
      <Section title="1. Verantwortlicher">
        <Operator />
        <p>E-Mail: <Mail /></p>
        <p>
          Für den Discord-Bot gilt zusätzlich die <A to="/discord-bot/privacy">Datenschutzerklärung des Discord-Bots</A>.
        </p>
      </Section>

      <Section title="2. Aufruf der Website">
        <p>
          Beim Aufruf überträgt Ihr Browser technisch notwendige Daten an unseren Server: IP-Adresse, Zeitpunkt, aufgerufene
          Adresse, Browserkennung und die zuvor besuchte Seite. Ohne diese Daten lässt sich die Website nicht ausliefern
          (Art. 6 Abs. 1 lit. f DSGVO).
        </p>
        <p>
          Der Server steht bei {LEGAL.hoster || "[Hosting-Anbieter fehlt]"}, der die Daten in unserem Auftrag verarbeitet.
          {LEGAL.logRetentionDays !== null && (
            LEGAL.logRetentionDays > 0
              ? ` Zugriffsprotokolle werden nach ${LEGAL.logRetentionDays} Tagen gelöscht.`
              : " Zugriffsprotokolle mit IP-Adressen werden nicht aufbewahrt."
          )}
        </p>
      </Section>

      <Section title="3. Besucherstatistik ohne Cookies">
        <p>
          Wir zählen selbst, welche Seiten wie oft aufgerufen werden — ohne Cookies und ohne Dienste Dritter. Gespeichert werden
          nur Tagessummen (Aufrufe, Besucher, Verweildauer, Herkunft, Browsersprache, Gerätetyp).
        </p>
        <p>
          Damit ein Besuch am selben Tag nicht doppelt zählt, bilden wir aus IP-Adresse und Browserkennung zusammen mit einem
          täglich neu gewürfelten Zufallswert eine Prüfsumme. Sie wird beim Tageswechsel gelöscht; danach lässt sich kein Besuch
          mehr zuordnen, und über mehrere Tage hinweg ist niemand wiedererkennbar (Art. 6 Abs. 1 lit. f DSGVO). Für angemeldete
          Konten gilt zusätzlich der Absatz „Nutzungstage“ in Abschnitt 4.
        </p>
      </Section>

      <Section title="4. Anmeldung und Konto">
        <p>
          Sie können sich mit Twitch, mit Discord oder ohne beides als Gast anmelden. Jede Anmeldung gehört zu einem Konto
          auf dieser Website; verknüpfen Sie später einen weiteren Anmeldeweg, werden die Daten beider Konten zusammengeführt.
          Zur Anmeldung setzen wir ein technisch notwendiges Sitzungs-Cookie (Art. 6 Abs. 1 lit. b DSGVO, § 25 Abs. 2 TDDDG).
        </p>
        <List items={[
          "Twitch: Wir erhalten von Twitch Ihre Twitch-ID, Ihren Anmelde- und Anzeigenamen und Ihr Profilbild. Twitch ist nötig für Win Tracker, Overlays und die Streamer-Werkzeuge.",
          "Discord: Wir erhalten von Discord Ihre Discord-ID, Ihren Namen und Ihr Profilbild — nur zum Anmelden, ohne Zugriff auf Ihre Server oder Nachrichten.",
          "Gast: Wir legen ein Konto ohne Namen und ohne Kontaktdaten an und zeigen Ihnen einmal einen Wiederherstellungscode. Gespeichert wird davon nur eine Prüfsumme.",
        ]} />
        <p>
          Am Konto speichern wir Ihren Anzeigenamen, die gewählte Sprache und die Spielstände, Erfahrungspunkte und Abzeichen
          der Spiele, die Sie mit Ihrem Konto spielen, dazu Ihre Kronkorken (Stand und Verlauf der Gutschriften und
          Ausgaben). Im Profil können Sie Anmeldewege lösen und das Konto mit allen diesen Daten selbst löschen.
        </p>
        <p>
          <strong className="text-white/80">Nutzungstage:</strong> Für angemeldete Konten halten wir fest, an welchen Tagen das
          Konto die Website genutzt hat — nur das Datum, ohne Uhrzeit und ohne aufgerufene Seiten. Daraus zählen wir, wie viele
          neue Konten nach 1, 7 und 30 Tagen wiederkommen. Die Tage werden nach 120 Tagen gelöscht (Art. 6 Abs. 1 lit. f DSGVO;
          unser Interesse: zu sehen, ob die Website neue Besucher hält).
        </p>
        <p>
          Mit Twitch angemeldet, speichern wir unter Ihrer Twitch-ID außerdem, was Sie in den Werkzeugen und den
          Twitch-Bereichen anlegen: zum Beispiel Overlays und deren Einstellungen, Spielstände von Farm und adVentures,
          Ranglisten-Einträge und veröffentlichte Level.
        </p>
        <p>
          Verbinden Sie die Twitch-Overlay-Tools mit Ihrem Kanal, speichern wir dafür ein Zugriffstoken von Twitch
          verschlüsselt. Es dient nur dazu, die von Ihnen eingeschalteten Module mit Daten zu versorgen (etwa Ziele,
          Abstimmungen, Vorhersagen), und wird gelöscht, wenn Sie die Verbindung trennen.
        </p>
      </Section>

      <Section title="5. Discord-Bot-Dashboard">
        <p>
          Für das Dashboard des Discord-Bots verbinden Sie freiwillig Ihr Discord-Konto mit Ihrem Twitch-Konto. Dabei erhalten
          wir von Discord Ihre Discord-ID, Ihren Namen und die Liste Ihrer Server und speichern die Zugriffsschlüssel
          verschlüsselt, um Ihnen Ihre Server anzeigen zu können. Die Verbindung lässt sich jederzeit lösen
          (Art. 6 Abs. 1 lit. a DSGVO). Sie ist unabhängig von der Anmeldung mit Discord aus Abschnitt 4.
        </p>
      </Section>

      <Section title="6. Speicher im Browser">
        <p>
          Einige Einstellungen bleiben nur in Ihrem Browser (lokaler Speicher), zum Beispiel Sprache, Lautstärke, Designs und
          Spieleinstellungen. Diese Daten verlassen Ihr Gerät nicht und lassen sich über die Browser-Einstellungen löschen.
        </p>
      </Section>

      <Section title="7. Premium-Abo, Laden und Zahlung über Stripe">
        <p>
          Zahlungen wickelt Stripe Payments Europe, Ltd., 1 Grand Canal Street Lower, Grand Canal Dock, Dublin, Irland, ab.
          Auf der Bezahlseite geben Sie Ihre Zahlungsdaten, E-Mail-Adresse und Rechnungsadresse direkt bei Stripe ein; wir
          erhalten keine Karten- oder Kontonummern (Art. 6 Abs. 1 lit. b DSGVO).
        </p>
        <p>Bei uns gespeichert werden:</p>
        <List items={[
          "beim Abo: Ihre Twitch-ID zusammen mit der Kundennummer bei Stripe und der Stand des Abos (aktiv, gekündigt, Ende des bezahlten Zeitraums)",
          "bei Käufen im Laden: die Kennung Ihres Kontos, Art und Betrag des Kaufs, die gekauften Designs und die Kennung der Bezahlsitzung bei Stripe",
          "der Zeitpunkt, zu dem Sie vor dem Kauf dem sofortigen Beginn zugestimmt haben",
          "bei Geschenken zusätzlich: die Kennung des beschenkten Kontos; beim beschenkten Konto, von welchem Konto ein Design kam, und bei einem Pass sein Ablauf",
        ]} />
        <p>
          Wer etwas verschenkt, gibt den Twitch-Namen der beschenkten Person ein. Wir fragen dazu bei Twitch die öffentliche
          Kennung dieses Kanals ab und prüfen, ob es dazu ein Konto auf der Website gibt und ob es das Geschenk schon besitzt;
          dieses Ergebnis sieht die schenkende Person vor dem Kauf. Die beschenkte Person erhält eine Nachricht mit dem
          Kontonamen der schenkenden Person (Art. 6 Abs. 1 lit. b und f DSGVO: Erfüllung des Kaufvertrags und unser
          Interesse, dass Beschenkte den Absender erkennen). Der Warenkorb selbst liegt nur in Ihrem Browser.
        </p>
        <p>
          Auf der Dankesliste im Laden steht Ihr Kontoname nur, wenn Sie das beim Unterstützen oder später ausdrücklich wählen
          (Art. 6 Abs. 1 lit. a DSGVO). Sie können den Eintrag dort jederzeit wieder entfernen. Löschen Sie Ihr Konto,
          entfallen Abzeichen, Designs und der Eintrag; die Buchung selbst bewahren wir ohne Bezug zum Konto auf, solange es
          steuer- und handelsrechtliche Fristen verlangen.
        </p>
        <p>
          Stripe verarbeitet Daten auch in eigener Verantwortung, unter anderem zur Betrugsvermeidung, und kann sie dafür in die
          USA übermitteln. Näheres steht in der Datenschutzerklärung von Stripe (stripe.com/de/privacy). Abrechnungsdaten
          bewahren wir so lange auf, wie es steuer- und handelsrechtliche Fristen verlangen.
        </p>
      </Section>

      <Section title="8. Inhalte von Dritten">
        <p>Beim Laden bestimmter Seiten ruft Ihr Browser Inhalte direkt bei anderen Anbietern ab. Dabei erfahren diese Ihre IP-Adresse.</p>
        <List items={[
          "Schriften: Die Website lädt Schriftarten von Google Fonts (Google Ireland Limited, Dublin; Übermittlung in die USA möglich).",
          "Twitch: Auf einzelnen Seiten sind Streams oder Clips von Twitch eingebettet (Twitch Interactive, Inc., USA); Profilbilder kommen von Twitch-Servern.",
          "Clash Royale: Kartenbilder werden von Supercell (api-assets.clashroyale.com) geladen; alle übrigen Symbole liegen auf unserem Server.",
          "YouTube: Im Partykeller läuft die Musik über den eingebetteten Player von YouTube (Google Ireland Limited, Dublin; Übermittlung in die USA möglich) — erst, nachdem Sie dort „Musik einschalten“ gewählt haben.",
        ]} />
        <p>Rechtsgrundlage ist unser Interesse an einer einheitlichen Darstellung und an der Einbindung dieser Inhalte (Art. 6 Abs. 1 lit. f DSGVO).</p>
        <p>
          Für YouTube gilt abweichend: Solange Sie im Partykeller nicht „Musik einschalten“ gewählt haben, ruft Ihr Browser
          nichts bei YouTube ab. Danach lädt er den Player (youtube-nocookie.com, youtube.com) sowie Titel und Vorschaubilder
          der Lieder (youtube.com, i.ytimg.com) direkt von Google. Google erfährt dabei Ihre IP-Adresse und welche Videos
          abgespielt werden, kann Cookies oder anderen Speicher in Ihrem Browser verwenden und das Abspielen Ihrem
          Google-Konto zuordnen, wenn Sie dort angemeldet sind. Welche Lieder im Partykeller laufen, bestimmt die Person am
          DJ-Pult, in einer Karaoke-Kabine bestimmen es die Personen in dieser Kabine. Ihre Wahl merken wir nur in Ihrem Browser; im Menü des Partykellers schalten Sie die Musik jederzeit wieder
          aus. Rechtsgrundlage ist Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Näheres steht in der Datenschutzerklärung
          von Google (policies.google.com/privacy).
        </p>
        <p>
          Sprachchat im Partykeller: Er ist ausgeschaltet, bis Sie ihn im Menü des Partykellers einschalten und Ihrem Browser
          den Zugriff auf das Mikrofon erlauben. Danach überträgt Ihr Browser Ihre Stimme an die Personen im selben
          Partykeller, die den Sprachchat ebenfalls eingeschaltet haben und sich in Ihrer Nähe aufhalten. Die Übertragung
          ist verschlüsselt und läuft über einen Vermittlungsserver, den wir selbst betreiben; die anderen Personen
          erfahren Ihre IP-Adresse dadurch nicht. Wir zeichnen die Gespräche nicht auf und speichern sie nicht; unser Server
          verarbeitet nur, wer den Sprachchat eingeschaltet hat, sowie die für den Verbindungsaufbau nötigen technischen
          Angaben einschließlich Ihrer IP-Adresse für die Dauer der Verbindung. Dritte Anbieter sind nicht beteiligt.
          Macht der DJ eine Durchsage, verbindet sich Ihr Browser für deren Dauer auf demselben Weg mit ihm, damit Sie sie
          hören — auch wenn Ihr Sprachchat ausgeschaltet ist. Ihr Mikrofon bleibt dabei aus; das Zuhören lässt sich im Menü
          unter „Sprachchat“ abstellen. Sie
          schalten den Sprachchat oder Ihr Mikrofon jederzeit im Menü wieder aus; beim Verlassen des Partykellers endet er
          von selbst. Haben Sie ihn zuletzt im Menü eingeschaltet, merkt sich Ihr Browser das (nur dort gespeichert) und
          schaltet ihn beim nächsten Betreten wieder ein; schalten Sie ihn im Menü aus, bleibt er auch bei späteren Besuchen
          aus. Rechtsgrundlage ist Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO).
        </p>
        <p>
          Eigene Aufnahme für die Peitsche im Partykeller (mit VIP-Pass): Nehmen Sie im Menü des Partykellers selbst eine
          kurze Aufnahme auf (höchstens drei Sekunden), bleibt sie in Ihrem Browser gespeichert. Solange Sie in einem
          Partykeller sind, schickt Ihr Browser sie an unseren Server, der sie an die anderen Personen im selben Partykeller
          weitergibt — sie hören die Aufnahme, wenn die Peitsche Sie trifft. Unser Server hält sie nur im Arbeitsspeicher,
          solange Sie im Partykeller sind, und speichert sie nicht dauerhaft. Sie löschen die Aufnahme jederzeit im Menü
          unter „VIP“. Rechtsgrundlage ist Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO).
        </p>
        <p>
          VIP-Kennzeichen und VIP-Stufe im Partykeller: Haben Sie einen VIP-Pass, sehen die anderen Personen im selben
          Partykeller an Ihrem Namen ein VIP-Abzeichen. Seine Stufe richtet sich danach, wie viele Monate Sie den Pass
          insgesamt hatten (Stufen ab 1, 2, 3, 6, 9, 12, 18 und 24 Monaten) — andere können daran also ungefähr ablesen,
          wie lange Sie VIP sind. Die genaue Zahl der Monate sehen nur Sie selbst; Zahlungsdaten werden nicht angezeigt.
          Dafür zählen wir an Ihrer Twitch-ID die Monate Ihres Passes mit. Rechtsgrundlage ist die Erfüllung des Vertrags
          über den VIP-Pass (Art. 6 Abs. 1 lit. b DSGVO).
        </p>
      </Section>

      <Section title="9. Twitch-Erweiterung „Win Tracker“">
        <p>
          Die Erweiterung zeigt auf Twitch unter dem Stream den Win Tracker des jeweiligen Kanals. Ihre Dateien liefert Twitch
          aus (Twitch Interactive, Inc., USA); für die Nutzung von Twitch selbst gilt die Datenschutzerklärung von Twitch.
        </p>
        <p>
          Öffnen Sie einen Kanal mit der Erweiterung, fragt sie bei unserem Server die Zahlen ab, die der Streamer in seinem
          Win Tracker freigegeben hat (Liga, Bilanz der Session, letzte Spiele, Deck). Dabei erhalten wir:
        </p>
        <List items={[
          "die technischen Daten jedes Aufrufs aus Abschnitt 2 (unter anderem Ihre IP-Adresse)",
          "ein von Twitch ausgestelltes Token mit der Kennung des Kanals, Ihrer Rolle (Zuschauer, Moderator oder Streamer) und einer von Twitch vergebenen Zufallskennung, aus der wir nicht erkennen, wer Sie sind",
        ]} />
        <p>
          Das Token prüfen wir nur auf Echtheit. Wir speichern nichts über Zuschauer, legen kein Profil an und setzen in der
          Erweiterung weder Cookies noch anderen Speicher im Browser. Ihren Twitch-Namen oder Ihre Twitch-ID fragt die
          Erweiterung nicht an. Kartenbilder lädt Ihr Browser wie in Abschnitt 8 beschrieben direkt von Supercell.
        </p>
        <p>
          Für Streamer: Die Erweiterung liest den Win Tracker, den Sie auf dieser Website mit demselben Twitch-Konto
          eingerichtet haben (Abschnitt 4), und speichert selbst nichts dazu. Rechtsgrundlage ist unser Interesse, die vom
          Streamer gewünschte Anzeige auszuliefern (Art. 6 Abs. 1 lit. f DSGVO).
        </p>
        {/* Bleibt auch in der deutschen Fassung stehen: wer von Twitch aus hier landet (Prüfung der Erweiterung, Zuschauer
            aus anderen Ländern), sieht die Seite zuerst auf Deutsch. Der Verweis führt zur ganzen englischen Fassung. */}
        <p lang="en">
          In English: The “Win Tracker” Twitch extension requests the broadcaster’s public Win Tracker figures from our
          server. We receive your IP address and a token issued by Twitch (channel ID, role, opaque user ID). The token is
          only verified; we store no viewer data, create no profiles, use no cookies or browser storage in the extension, and
          never request your Twitch identity. The full privacy policy in English:{" "}
          <a href="/datenschutz?lang=en" className="text-accent-soft hover:text-white underline-offset-2 hover:underline">vnmvalentin.de/datenschutz?lang=en</a>.
        </p>
      </Section>

      <Section title="10. Speicherdauer">
        <p>
          Daten zu Ihrem Konto bleiben gespeichert, solange Sie die Website nutzen. Ihr Konto mit Spielständen und Abzeichen
          können Sie im Profil selbst löschen; Daten, die unter Ihrer Twitch-ID liegen (Abschnitt 4), löschen wir auf Wunsch —
          eine E-Mail an <Mail /> genügt. Nutzungstage löschen wir nach 120 Tagen. Ausgenommen sind Daten, die wir aus
          gesetzlichen Gründen aufbewahren müssen.
        </p>
      </Section>

      <Section title="11. Ihre Rechte">
        <List items={[
          "Auskunft über die zu Ihnen gespeicherten Daten (Art. 15 DSGVO)",
          "Berichtigung unrichtiger Daten (Art. 16 DSGVO)",
          "Löschung (Art. 17 DSGVO) und Einschränkung der Verarbeitung (Art. 18 DSGVO)",
          "Datenübertragbarkeit (Art. 20 DSGVO)",
          "Widerspruch gegen Verarbeitungen, die auf berechtigtem Interesse beruhen (Art. 21 DSGVO)",
          "Widerruf einer erteilten Einwilligung mit Wirkung für die Zukunft (Art. 7 Abs. 3 DSGVO)",
        ]} />
        <p>
          Außerdem können Sie sich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei der Behörde Ihres
          Wohnorts.
        </p>
      </Section>
    </LegalPage>
  );
}
