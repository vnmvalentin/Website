// WiderrufEn.jsx — englische Fassung von /widerruf (Übersetzung von Widerruf.jsx).
// Belehrung und Muster-Formular folgen dem englischen Wortlaut der Muster in Anhang I der Verbraucherrechte-Richtlinie
// 2011/83/EU (Teil A und B) — das ist die amtliche englische Fassung desselben Musters, das die deutsche Seite verwendet.
// Verbindlich ist die deutsche Fassung. Wer dort etwas ändert, ändert es hier ebenfalls.
import React from "react";
import LegalPage, { Section, Operator, Mail } from "./LegalPage";
import { LEGAL } from "../../config/legal";

export default function WiderrufEn() {
  return (
    <LegalPage lang="en" title="Right of withdrawal" description="Instructions on withdrawal and model withdrawal form for the premium subscription, the VIP pass and purchases in the shop." path="/widerruf">
      <Section title="Instructions on withdrawal">
        <p>
          Consumers have a right of withdrawal when taking out the premium subscription or the VIP pass and when making purchases in the
          shop, in accordance with the following instructions. For purchases in the shop, the section “Early expiry of the
          right of withdrawal” applies in addition.
        </p>
      </Section>

      <Section title="Right of withdrawal">
        <p>You have the right to withdraw from this contract within 14 days without giving any reason.</p>
        <p>The withdrawal period will expire after 14 days from the day of the conclusion of the contract.</p>
        <p>
          To exercise the right of withdrawal, you must inform us of your decision to withdraw from this contract by an
          unequivocal statement (e.g. a letter sent by post or an email). You may use the attached model withdrawal form,
          but it is not obligatory.
        </p>
        <Operator lang="en" />
        <p>Email: <Mail />{LEGAL.phone && <><br />Phone: {LEGAL.phone}</>}</p>
        <p>
          To meet the withdrawal deadline, it is sufficient for you to send your communication concerning your exercise of
          the right of withdrawal before the withdrawal period has expired.
        </p>
      </Section>

      <Section title="Effects of withdrawal">
        <p>
          If you withdraw from this contract, we shall reimburse to you all payments received from you without undue delay
          and in any event not later than 14 days from the day on which we are informed about your decision to withdraw
          from this contract. We will carry out such reimbursement using the same means of payment as you used for the
          initial transaction, unless you have expressly agreed otherwise; in any event, you will not incur any fees as a
          result of such reimbursement.
        </p>
        <p>
          If you requested to begin the performance of services during the withdrawal period, you shall pay us an amount
          which is in proportion to what has been provided until you have communicated us your withdrawal from this
          contract, in comparison with the full coverage of the contract.
        </p>
      </Section>

      {/* Wortlaut passt zum Haken im Kauf-Fenster des Ladens (pages/Website/ladenTexte.js) — nur gemeinsam ändern */}
      <Section title="Early expiry of the right of withdrawal (purchases in the shop)">
        <p>
          Support contributions and designs from the shop are digital content which is not supplied on a tangible medium.
          The right of withdrawal expires once we have begun performing the contract after you have expressly consented
          to us beginning performance before the withdrawal period has expired, and you have confirmed your knowledge
          that by giving your consent you lose your right of withdrawal when performance begins (Section 356 (5) of the
          German Civil Code, BGB).
        </p>
        <p>
          You give this consent before each purchase by ticking a box in the purchase window. Unlocking takes place
          directly after payment; the consent is also stated on the receipt you receive by email.
        </p>
        <p>
          This also applies when you buy designs for another account (gift). In that case you, not the gifted person, are
          the contracting party and hold the right of withdrawal. The box then reads: “I expressly agree that delivery to
          the gifted person starts immediately. I am aware that I thereby lose my right of withdrawal.” The designs are
          made available to the gifted account directly after payment.
        </p>
      </Section>

      {/* Wortlaut passt zum Haken im Geschenk-Fenster (pages/Website/ladenTexte.js geschenk.zustimmungPass) — nur gemeinsam ändern */}
      <Section title="Gifted passes (Premium subscription or VIP Pass for a fixed period)">
        <p>
          A gifted pass is a service for a fixed period. Your right of withdrawal as the buyer does not expire early here.
          Before the purchase you expressly request, by ticking a box, that the gifted period starts immediately (“I
          expressly request that the gifted period starts immediately. I am aware that if I withdraw within 14 days I have
          to pay the share for the time that has already passed.”). If you withdraw, the pass ends for the gifted account;
          the proportionate amount for the time that has passed until then is payable (see “Effects of withdrawal”).
        </p>
      </Section>

      <Section title="Model withdrawal form">
        <p>(Complete and return this form only if you wish to withdraw from the contract.)</p>
        <div className="rounded-md border border-white/10 bg-white/[0.03] p-4 space-y-3 text-white/80">
          <p>To</p>
          <Operator lang="en" />
          <p>Email: <Mail /></p>
          <p>
            I/We (*) hereby give notice that I/We (*) withdraw from my/our (*) contract for the provision of the following
            service (*) / for the purchase of the following digital content (*): premium subscription (*) / VIP pass (*) / purchase in the
            shop (*) on vnmvalentin.de
          </p>
          <p>Ordered on (*):</p>
          <p>Name of consumer(s):</p>
          <p>Name of the account to which the subscription or purchase is tied:</p>
          <p>Address of consumer(s):</p>
          <p>Signature of consumer(s) (only if this form is notified on paper):</p>
          <p>Date:</p>
          <p className="text-xs text-white/55">(*) Delete as appropriate.</p>
        </div>
      </Section>
    </LegalPage>
  );
}
