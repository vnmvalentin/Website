// Widerruf.jsx — /widerruf: Widerrufsbelehrung und Muster-Widerrufsformular für das Premium-Abo.
// Der Wortlaut folgt dem gesetzlichen Muster für Dienstleistungen (Anlage 1 und 2 zu Art. 246a § 1
// Abs. 2 EGBGB); eingesetzt werden nur die Angaben des Betreibers aus config/legal.js.
// Die englische Fassung steht in WiderrufEn.jsx (seit 21.11.2026) — jede Änderung hier dort nachziehen.
import React from "react";
import LegalPage, { Section, Operator, Mail } from "./LegalPage";
import { useLegalLang } from "./useLegalLang.js";
import WiderrufEn from "./WiderrufEn";
import { LEGAL } from "../../config/legal";

export default function Widerruf() {
  const lang = useLegalLang();
  if (lang === "en") return <WiderrufEn />;
  return (
    <LegalPage title="Widerrufsrecht" description="Widerrufsbelehrung und Muster-Widerrufsformular für das Premium-Abo, den VIP-Pass und Käufe im Laden." path="/widerruf">
      <Section title="Widerrufsbelehrung">
        <p>
          Verbraucherinnen und Verbrauchern steht beim Abschluss des Premium-Abos oder des VIP-Passes und bei Käufen im Laden ein Widerrufsrecht
          nach Maßgabe der folgenden Belehrung zu. Für Käufe im Laden gilt zusätzlich der Abschnitt „Vorzeitiges Erlöschen des
          Widerrufsrechts“.
        </p>
      </Section>

      <Section title="Widerrufsrecht">
        <p>Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen.</p>
        <p>Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des Vertragsabschlusses.</p>
        <p>
          Um Ihr Widerrufsrecht auszuüben, müssen Sie uns mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter
          Brief oder eine E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das
          beigefügte Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist.
        </p>
        <Operator />
        <p>E-Mail: <Mail />{LEGAL.phone && <><br />Telefon: {LEGAL.phone}</>}</p>
        <p>
          Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf
          der Widerrufsfrist absenden.
        </p>
      </Section>

      <Section title="Folgen des Widerrufs">
        <p>
          Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, unverzüglich und
          spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags
          bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen
          Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall
          werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.
        </p>
        <p>
          Haben Sie verlangt, dass die Dienstleistungen während der Widerrufsfrist beginnen sollen, so haben Sie uns einen
          angemessenen Betrag zu zahlen, der dem Anteil der bis zu dem Zeitpunkt, zu dem Sie uns von der Ausübung des
          Widerrufsrechts hinsichtlich dieses Vertrags unterrichten, bereits erbrachten Dienstleistungen im Vergleich zum
          Gesamtumfang der im Vertrag vorgesehenen Dienstleistungen entspricht.
        </p>
      </Section>

      {/* Wortlaut passt zum Haken im Kauf-Fenster des Ladens (pages/Website/ladenTexte.js) — nur gemeinsam ändern */}
      <Section title="Vorzeitiges Erlöschen des Widerrufsrechts (Käufe im Laden)">
        <p>
          Unterstützungen und Designs aus dem Laden sind digitale Inhalte, die nicht auf einem körperlichen Datenträger
          geliefert werden. Das Widerrufsrecht erlischt, wenn wir mit der Vertragserfüllung begonnen haben, nachdem Sie
          ausdrücklich zugestimmt haben, dass wir vor Ablauf der Widerrufsfrist mit der Vertragserfüllung beginnen, und Sie Ihre
          Kenntnis davon bestätigt haben, dass Sie durch Ihre Zustimmung mit Beginn der Vertragserfüllung Ihr Widerrufsrecht
          verlieren (§ 356 Abs. 5 BGB).
        </p>
        <p>
          Diese Zustimmung geben Sie vor jedem Kauf mit einem Haken im Kauf-Fenster. Freigeschaltet wird direkt nach der
          Zahlung; die Zustimmung steht auch auf dem Beleg, den Sie per E-Mail erhalten.
        </p>
        <p>
          Das gilt auch, wenn Sie Designs für ein anderes Konto kaufen (Geschenk). Vertragspartner und Inhaber des
          Widerrufsrechts sind dann Sie, nicht die beschenkte Person. Der Haken lautet in diesem Fall: „Ich stimme
          ausdrücklich zu, dass die Bereitstellung an die beschenkte Person sofort beginnt. Mir ist bekannt, dass ich
          dadurch mein Widerrufsrecht verliere.“ Bereitgestellt wird direkt nach der Zahlung beim beschenkten Konto.
        </p>
      </Section>

      {/* Wortlaut passt zum Haken im Geschenk-Fenster (pages/Website/ladenTexte.js geschenk.zustimmungPass) — nur gemeinsam ändern */}
      <Section title="Verschenkte Pässe (Premium-Abo oder VIP-Pass für eine feste Laufzeit)">
        <p>
          Ein verschenkter Pass ist eine Dienstleistung über eine feste Laufzeit. Ihr Widerrufsrecht als Käuferin oder
          Käufer erlischt hier nicht vorzeitig. Vor dem Kauf verlangen Sie mit einem Haken ausdrücklich, dass die geschenkte
          Laufzeit sofort beginnt („Ich verlange ausdrücklich, dass die geschenkte Laufzeit sofort beginnt. Mir ist bekannt,
          dass ich bei einem Widerruf innerhalb von 14 Tagen den Anteil für die bereits vergangene Zeit zahlen muss.“).
          Widerrufen Sie, endet der Pass beim beschenkten Konto; für die bis dahin vergangene Zeit ist der anteilige
          Betrag zu zahlen (siehe „Folgen des Widerrufs“).
        </p>
      </Section>

      <Section title="Muster-Widerrufsformular">
        <p>(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)</p>
        <div className="rounded-md border border-white/10 bg-white/[0.03] p-4 space-y-3 text-white/80">
          <p>An</p>
          <Operator />
          <p>E-Mail: <Mail /></p>
          <p>
            Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über die Erbringung der folgenden
            Dienstleistung (*) / den Kauf der folgenden digitalen Inhalte (*): Premium-Abo (*) / VIP-Pass (*) / Kauf im Laden (*) auf vnmvalentin.de
          </p>
          <p>Bestellt am (*):</p>
          <p>Name des/der Verbraucher(s):</p>
          <p>Name des Kontos, an dem das Abo oder der Kauf hängt:</p>
          <p>Anschrift des/der Verbraucher(s):</p>
          <p>Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier):</p>
          <p>Datum:</p>
          <p className="text-xs text-white/55">(*) Unzutreffendes streichen.</p>
        </div>
      </Section>
    </LegalPage>
  );
}
