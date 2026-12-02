// Agb.jsx — /agb: Allgemeine Geschäftsbedingungen für das Premium-Abo und (seit 26.11.2026) den VIP-Pass des Partykellers. Die kostenlosen Werkzeuge
// und Spiele sind hier nur am Rand erwähnt; geregelt wird der bezahlte Teil.
// Die englische Fassung steht in AgbEn.jsx (seit 21.11.2026) — jede Änderung hier dort nachziehen.
import React from "react";
import { Link } from "react-router-dom";
import LegalPage, { Section, List, Operator, Mail } from "./LegalPage";
import { useLegalLang } from "./useLegalLang.js";
import AgbEn from "./AgbEn";
import { LEGAL } from "../../config/legal";
import { PREMIUM_INCLUDES, PREMIUM_PRICE, VIP_INCLUDES, VIP_PRICE } from "../../utils/billingApi";

const A = ({ to, children }) => <Link to={to} className="text-accent-soft hover:text-white underline-offset-2 hover:underline">{children}</Link>;

export default function Agb() {
  const lang = useLegalLang();
  if (lang === "en") return <AgbEn />;
  return (
    <LegalPage title="Allgemeine Geschäftsbedingungen" description="AGB für das Premium-Abo, den VIP-Pass und Käufe im Laden auf vnmvalentin.de" path="/agb">
      <Section title="1. Geltungsbereich und Anbieter">
        <p>
          Diese Bedingungen gelten für das kostenpflichtige Premium-Abo, für den kostenpflichtigen VIP-Pass des Partykellers
          und für Einmalkäufe im Laden auf vnmvalentin.de (Abschnitt 6). Die übrigen Werkzeuge und Spiele der Website sind kostenlos und können ohne Abo oder Kauf genutzt
          werden.
        </p>
        <p>Vertragspartner ist:</p>
        <Operator />
        <p>E-Mail: <Mail /></p>
      </Section>

      <Section title="2. Leistung">
        <p>Das Premium-Abo schaltet für die Dauer der Laufzeit folgende Funktionen der Twitch-Overlay-Tools frei:</p>
        <List items={PREMIUM_INCLUDES} />
        <p>
          Es handelt sich um eine digitale Dienstleistung, die über die Website bereitgestellt wird. Das Abo ist an das
          Twitch-Konto gebunden, mit dem es abgeschlossen wurde, und nicht übertragbar.
        </p>
        <p>
          Der VIP-Pass ist ein eigenes Abo für das Spiel „Partykeller“ und vom Premium-Abo unabhängig: Keines der beiden
          schließt das andere ein. Er schaltet für die Dauer der Laufzeit Folgendes frei:
        </p>
        <List items={VIP_INCLUDES} />
        <p>
          Der VIP-Pass verändert nur Aussehen, Zugang und Komfort im Partykeller. Er ist ebenfalls eine digitale
          Dienstleistung, an das Twitch-Konto gebunden, mit dem er abgeschlossen wurde, und nicht übertragbar. Für ihn
          gelten die Abschnitte 3 bis 5 und 7 wie für das Premium-Abo; „Abo“ meint dort auch den VIP-Pass.
        </p>
        <p>
          Die Funktionen bauen auf Schnittstellen von Twitch auf. Ändert oder beendet Twitch eine Schnittstelle, kann sich eine
          Funktion ändern oder entfallen. Fällt dadurch ein wesentlicher Teil der Leistung dauerhaft weg, können Sie das Abo
          sofort kündigen; bereits gezahlte Beträge für die Zeit nach dem Wegfall erstatten wir anteilig.
        </p>
      </Section>

      <Section title="3. Vertragsschluss">
        <p>
          Die Darstellung des Abos auf der Website ist kein bindendes Angebot. Mit dem Klick auf „Zahlungspflichtig abonnieren“
          gelangen Sie zur Bezahlseite unseres Zahlungsdienstleisters Stripe. Der Vertrag kommt zustande, sobald Sie die
          Bestellung dort abschließen und die Zahlung bestätigt wird.
        </p>
        <p>
          Zum Abschluss ist ein Twitch-Konto nötig. Das Abo richtet sich an Personen mit Rechnungsadresse in Deutschland oder
          einem anderen Mitgliedstaat der Europäischen Union. Bestellungen mit einer Rechnungsadresse außerhalb der EU nehmen
          wir nicht an; in diesem Fall wird das Abo beendet und die Zahlung vollständig erstattet.
        </p>
        <p>Vertragssprache ist Deutsch. Den Vertragstext speichern wir nicht gesondert; diese Bedingungen sind jederzeit hier abrufbar.</p>
      </Section>

      <Section title="4. Preis und Zahlung">
        <p>
          Das Premium-Abo kostet {PREMIUM_PRICE} pro Monat, der VIP-Pass {VIP_PRICE} pro Monat.{" "}
          {LEGAL.kleinunternehmer
            ? "Als Kleinunternehmer im Sinne von § 19 Abs. 1 UStG berechnen wir keine Umsatzsteuer; der genannte Preis ist der Endpreis."
            : "Der genannte Preis ist der Endpreis und enthält die gesetzliche Umsatzsteuer."}
        </p>
        <p>
          Der Betrag wird monatlich im Voraus über Stripe eingezogen, erstmals bei Vertragsschluss. Welche Zahlungsarten zur
          Verfügung stehen, zeigt die Bezahlseite. Schlägt eine Abbuchung fehl, versucht Stripe sie erneut; bleibt sie aus, endet
          der Zugang zu den Funktionen des jeweiligen Abos.
        </p>
      </Section>

      <Section title="5. Laufzeit und Kündigung">
        <p>
          Das Abo läuft auf unbestimmte Zeit und verlängert sich jeweils um einen Monat. Sie können es jederzeit zum Ende des
          bezahlten Monats kündigen. Bis dahin bleiben die Funktionen nutzbar.
        </p>
        <p>
          Kündigen können Sie unter <A to="/abo">Abo kündigen</A>, in Ihrem <A to="/profile">Profil</A> oder per E-Mail an{" "}
          <Mail />. Das Recht zur Kündigung aus wichtigem Grund bleibt unberührt.
        </p>
        <p>
          Wir können das Abo mit einer Frist von einem Monat zum Ende eines Abrechnungsmonats kündigen, insbesondere wenn wir
          das Angebot einstellen.
        </p>
      </Section>

      <Section title="6. Einmalkäufe im Laden">
        <p>
          Unter <A to="/unterstuetzen">Unterstützen</A> können Sie die Website mit einem einmaligen Beitrag in selbst
          gewählter Höhe unterstützen („Unterstützung“), im <A to="/laden">Laden</A> Designs für die Spiele kaufen
          („Designs“). Beides ist kein Abo; es wird nur einmal bezahlt.
        </p>
        <List
          items={[
            "Unterstützung: Sie erhalten das Abzeichen „Unterstützer“ in Ihrem Konto und, wenn Sie das wählen, einen Eintrag mit Ihrem Kontonamen auf der Dankesliste. Den Eintrag können Sie jederzeit wieder entfernen. Weitere Leistungen sind damit nicht verbunden.",
            "Designs verändern nur das Aussehen im jeweiligen Spiel und bringen keinen Vorteil. Sie werden nach der Zahlung sofort in Ihrem Konto freigeschaltet und stehen zur Verfügung, solange das Spiel auf der Website angeboten wird.",
          ]}
        />
        <p>
          Käufe hängen an dem Konto der Website, mit dem Sie beim Kauf angemeldet sind (Twitch, Discord oder Gast), und sind
          nicht übertragbar. Löschen Sie das Konto, entfallen Abzeichen und Designs.
        </p>
        <p>
          Mehrere Designs können Sie im Warenkorb sammeln und zusammen in einer Zahlung kaufen. Der Vertrag umfasst dann
          alle Designs, die beim Klick auf „Zahlungspflichtig kaufen“ im Warenkorb liegen.
        </p>
        <p>
          Designs und – für eine feste Laufzeit von 30, 90, 180 oder 360 Tagen – das Premium-Abo oder den VIP-Pass können
          Sie auch für ein anderes Konto kaufen, das mit Twitch verknüpft ist („Geschenk“). Vertragspartner bleiben Sie.
          Freigeschaltet wird nach der Zahlung beim beschenkten Konto; es erhält eine Nachricht, in der Ihr Kontoname als
          Absender steht. Ein verschenkter Pass ist kein Abo: Er wird einmal bezahlt, endet mit Ablauf der Laufzeit von
          selbst und verlängert sich nicht; der Preis je 30 Tage entspricht dem Monatspreis des jeweiligen Abos. Hat das
          beschenkte Konto den Pass bereits für eine begrenzte Zeit, beginnt die geschenkte Laufzeit im Anschluss daran.
          Besitzt das beschenkte Konto ein Design bereits oder hat es den Pass als laufendes Abo oder dauerhaft, ist das
          Geschenk nicht möglich; das prüfen wir vor dem Kauf. Geschenke hängen am beschenkten Konto und lassen sich nicht
          zurückholen oder auf ein anderes Konto übertragen. Wird die Zahlung vollständig erstattet oder zurückgebucht,
          entfällt das Geschenk.
        </p>
        <p>
          Mit dem Klick auf „Zahlungspflichtig kaufen“ gelangen Sie zur Bezahlseite von Stripe. Der Vertrag kommt zustande,
          sobald Sie die Bestellung dort abschließen und die Zahlung bestätigt wird. Die Einschränkung auf Rechnungsadressen
          in Deutschland und der EU aus Abschnitt 3 gilt auch hier; bei einer Adresse außerhalb erstatten wir die Zahlung
          vollständig.
        </p>
        <p>
          Die Preise stehen im Laden und auf der Bezahlseite.{" "}
          {LEGAL.kleinunternehmer
            ? "Als Kleinunternehmer im Sinne von § 19 Abs. 1 UStG berechnen wir keine Umsatzsteuer; die genannten Preise sind Endpreise."
            : "Die genannten Preise sind Endpreise und enthalten die gesetzliche Umsatzsteuer."}
        </p>
      </Section>

      <Section title="7. Kronkorken">
        <p>
          Kronkorken sind die Punkte der Website. Sie werden Ihrem Konto kostenlos gutgeschrieben, wenn Sie die Spiele der
          Website spielen, und lassen sich im <A to="/laden">Laden</A> gegen Artikel eintauschen, die nur das Aussehen in
          einem Spiel verändern. Wie viele es wofür gibt, steht im Laden.
        </p>
        <List
          items={[
            "Kronkorken lassen sich nicht kaufen, nicht in Geld umtauschen oder auszahlen und nicht auf ein anderes Konto übertragen. Sie haben keinen Geldwert.",
            "Für Kronkorken eingetauschte Artikel bringen keinen Vorteil im Spiel und stehen zur Verfügung, solange das Spiel auf der Website angeboten wird. Ein Tausch lässt sich nicht rückgängig machen.",
            "Wir können festlegen und ändern, wofür es wie viele Kronkorken gibt und was Artikel kosten. Bereits gutgeschriebene Kronkorken und eingetauschte Artikel bleiben davon unberührt. Kronkorken, die durch einen technischen Fehler oder unter Umgehung der Regeln gutgeschrieben wurden, dürfen wir zurücknehmen.",
            "Löschen Sie Ihr Konto, entfallen die Kronkorken und die damit eingetauschten Artikel.",
          ]}
        />
      </Section>

      <Section title="8. Widerrufsrecht">
        <p>
          Verbraucherinnen und Verbrauchern steht ein Widerrufsrecht zu. Die Belehrung und ein Muster-Formular finden Sie unter{" "}
          <A to="/widerruf">Widerrufsrecht</A>.
        </p>
      </Section>

      <Section title="9. Verfügbarkeit">
        <p>
          Wir bemühen uns um einen störungsfreien Betrieb, können eine ununterbrochene Verfügbarkeit aber nicht zusagen.
          Wartungsarbeiten, Störungen bei Twitch oder beim Hosting können die Nutzung vorübergehend einschränken.
        </p>
      </Section>

      <Section title="10. Haftung">
        <p>
          Wir haften unbeschränkt bei Vorsatz und grober Fahrlässigkeit sowie bei Schäden aus der Verletzung des Lebens, des
          Körpers oder der Gesundheit. Bei leichter Fahrlässigkeit haften wir nur bei Verletzung einer wesentlichen
          Vertragspflicht und begrenzt auf den vorhersehbaren, vertragstypischen Schaden. Die Haftung nach dem
          Produkthaftungsgesetz bleibt unberührt.
        </p>
      </Section>

      <Section title="11. Schlussbestimmungen">
        <p>
          Es gilt deutsches Recht. Gegenüber Verbraucherinnen und Verbrauchern gilt diese Rechtswahl nur, soweit ihnen dadurch
          nicht der Schutz zwingender Bestimmungen des Staates entzogen wird, in dem sie ihren gewöhnlichen Aufenthalt haben.
        </p>
        <p>Sollte eine Bestimmung unwirksam sein, bleiben die übrigen Bestimmungen wirksam.</p>
      </Section>
    </LegalPage>
  );
}
