// Impressum.jsx — /impressum. Die Angaben kommen aus config/legal.js.
// Zwei Fassungen (Deutsch verbindlich, Englisch als Übersetzung) — siehe LegalPage.jsx. Änderungen in beiden nachziehen.
import React from "react";
import LegalPage, { Section, Operator, Mail } from "./LegalPage";
import { useLegalLang } from "./useLegalLang.js";
import { LEGAL } from "../../config/legal";

function ImpressumEn() {
  return (
    <LegalPage lang="en" title="Legal notice" description="Provider identification for vnmvalentin.de" path="/impressum">
      <Section title="Information pursuant to Section 5 DDG (German Digital Services Act)">
        <Operator lang="en" />
      </Section>

      <Section title="Contact">
        <p>
          Email: <Mail />
          {LEGAL.phone && <><br />Phone: {LEGAL.phone}</>}
        </p>
      </Section>

      {(LEGAL.vatId || LEGAL.kleinunternehmer) && (
        <Section title="VAT">
          {LEGAL.vatId && <p>VAT identification number pursuant to Section 27a of the German VAT Act (UStG): {LEGAL.vatId}</p>}
          {LEGAL.kleinunternehmer && <p>As a small business within the meaning of Section 19 (1) UStG, no VAT is charged.</p>}
        </Section>
      )}

      <Section title="Responsible for the content pursuant to Section 18 (2) MStV (German Interstate Media Treaty)">
        <Operator lang="en" />
      </Section>

      <Section title="Consumer dispute resolution">
        <p>
          We are neither willing nor obliged to take part in dispute resolution proceedings before a consumer arbitration
          board.
        </p>
      </Section>

      <Section title="Trademarks and third-party content">
        <p>
          This website is an independent service and is not affiliated with Twitch Interactive, Inc. or Discord Inc. The
          names and logos mentioned are trademarks of their respective owners.
        </p>
        <p>
          Content about Clash Royale is fan content: This content is not affiliated with, endorsed, sponsored, or specifically
          approved by Supercell and Supercell is not responsible for it. For more information see Supercell’s Fan Content Policy:
          www.supercell.com/fan-content-policy.
        </p>
      </Section>
    </LegalPage>
  );
}

export default function Impressum() {
  const lang = useLegalLang();
  if (lang === "en") return <ImpressumEn />;
  return (
    <LegalPage title="Impressum" description="Anbieterkennzeichnung von vnmvalentin.de" path="/impressum">
      <Section title="Angaben gemäß § 5 DDG">
        <Operator />
      </Section>

      <Section title="Kontakt">
        <p>
          E-Mail: <Mail />
          {LEGAL.phone && <><br />Telefon: {LEGAL.phone}</>}
        </p>
      </Section>

      {(LEGAL.vatId || LEGAL.kleinunternehmer) && (
        <Section title="Umsatzsteuer">
          {LEGAL.vatId && <p>Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: {LEGAL.vatId}</p>}
          {LEGAL.kleinunternehmer && <p>Als Kleinunternehmer im Sinne von § 19 Abs. 1 UStG wird keine Umsatzsteuer berechnet.</p>}
        </Section>
      )}

      <Section title="Verantwortlich für den Inhalt gemäß § 18 Abs. 2 MStV">
        <Operator />
      </Section>

      <Section title="Verbraucherstreitbeilegung">
        <p>
          Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle
          teilzunehmen.
        </p>
      </Section>

      <Section title="Marken und Inhalte Dritter">
        <p>
          Diese Website ist ein unabhängiges Angebot und steht in keiner Verbindung zu Twitch Interactive, Inc. oder Discord Inc.
          Die genannten Namen und Logos sind Marken ihrer jeweiligen Inhaber.
        </p>
        <p>
          Inhalte zu Clash Royale sind Fan-Inhalte: This content is not affiliated with, endorsed, sponsored, or specifically
          approved by Supercell and Supercell is not responsible for it. For more information see Supercell’s Fan Content Policy:
          www.supercell.com/fan-content-policy.
        </p>
      </Section>
    </LegalPage>
  );
}
