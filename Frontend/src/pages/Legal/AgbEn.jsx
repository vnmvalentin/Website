// AgbEn.jsx — englische Fassung von /agb (Übersetzung von Agb.jsx, Abschnitt für Abschnitt).
// Verbindlich ist die deutsche Fassung; Vertragssprache bleibt Deutsch (Abschnitt 3). Wer dort etwas ändert, ändert es
// hier ebenfalls.
import React from "react";
import { Link } from "react-router-dom";
import LegalPage, { Section, List, Operator, Mail } from "./LegalPage";
import { LEGAL } from "../../config/legal";
import { PREMIUM_INCLUDES_EN, PREMIUM_PRICE, VIP_INCLUDES_EN, VIP_PRICE } from "../../utils/billingApi";

const A = ({ to, children }) => <Link to={to} className="text-accent-soft hover:text-white underline-offset-2 hover:underline">{children}</Link>;

export default function AgbEn() {
  return (
    <LegalPage lang="en" title="Terms and conditions" description="Terms for the premium subscription, the VIP pass and purchases in the shop on vnmvalentin.de" path="/agb">
      <Section title="1. Scope and provider">
        <p>
          These terms apply to the paid premium subscription, to the paid VIP pass of the Partykeller and to one-off
          purchases in the shop on vnmvalentin.de (section 6). The other tools and games of the website are free and can be used without a subscription or
          purchase.
        </p>
        <p>Your contracting party is:</p>
        <Operator lang="en" />
        <p>Email: <Mail /></p>
      </Section>

      <Section title="2. Service">
        <p>For the duration of its term, the premium subscription unlocks the following features of the Twitch overlay tools:</p>
        <List items={PREMIUM_INCLUDES_EN} />
        <p>
          This is a digital service provided through the website. The subscription is tied to the Twitch account with
          which it was taken out and is not transferable.
        </p>
        <p>
          The VIP pass is a separate subscription for the game “Partykeller” and independent of the premium subscription:
          neither includes the other. For the duration of its term it unlocks the following:
        </p>
        <List items={VIP_INCLUDES_EN} />
        <p>
          The VIP pass only changes appearance, access and convenience in the Partykeller. It is likewise a digital
          service, tied to the Twitch account with which it was taken out, and not transferable. Sections 3 to 5 and 7
          apply to it as they do to the premium subscription; “subscription” there also means the VIP pass.
        </p>
        <p>
          The features build on interfaces provided by Twitch. If Twitch changes or discontinues an interface, a feature
          may change or cease to exist. If a substantial part of the service is permanently lost as a result, you can
          cancel the subscription immediately; amounts already paid for the time after the loss are refunded pro rata.
        </p>
      </Section>

      <Section title="3. Conclusion of the contract">
        <p>
          The presentation of the subscription on the website is not a binding offer. By clicking “Zahlungspflichtig
          abonnieren” (subscribe with obligation to pay) you reach the payment page of our payment provider Stripe. The
          contract is concluded as soon as you complete the order there and the payment is confirmed.
        </p>
        <p>
          A Twitch account is required to subscribe. The subscription is intended for persons with a billing address in
          Germany or another member state of the European Union. We do not accept orders with a billing address outside
          the EU; in that case the subscription is ended and the payment refunded in full.
        </p>
        <p>The language of the contract is German. We do not store the text of the contract separately; these terms can be accessed here at any time.</p>
      </Section>

      <Section title="4. Price and payment">
        <p>
          The premium subscription costs {PREMIUM_PRICE} per month, the VIP pass {VIP_PRICE} per month.{" "}
          {LEGAL.kleinunternehmer
            ? "As a small business within the meaning of Section 19 (1) of the German VAT Act (UStG) we do not charge VAT; the price stated is the final price."
            : "The price stated is the final price and includes statutory VAT."}
        </p>
        <p>
          The amount is collected monthly in advance via Stripe, for the first time when the contract is concluded. The
          payment page shows which payment methods are available. If a collection fails, Stripe tries again; if it
          remains unpaid, access to the premium features ends.
        </p>
      </Section>

      <Section title="5. Term and cancellation">
        <p>
          The subscription runs for an indefinite period and renews by one month at a time. You can cancel it at any time
          with effect from the end of the paid month. The features remain usable until then.
        </p>
        <p>
          You can cancel under <A to="/abo">Cancel subscription</A>, in your <A to="/profile">profile</A> or by email to{" "}
          <Mail />. The right to terminate for good cause remains unaffected.
        </p>
        <p>
          We can cancel the subscription with one month’s notice to the end of a billing month, in particular if we
          discontinue the service.
        </p>
      </Section>

      <Section title="6. One-off purchases in the shop">
        <p>
          Under <A to="/unterstuetzen">Support</A> you can support the website with a one-off contribution of an amount you
          choose yourself (“support”); in the <A to="/laden">shop</A> you can buy designs for the games (“designs”). Neither
          is a subscription; payment is made once only.
        </p>
        <List
          items={[
            "Support: You receive the “Supporter” badge in your account and, if you choose this, an entry with your account name on the thank-you list. You can remove the entry again at any time. No further services are attached to it.",
            "Designs only change the appearance in the respective game and give no advantage. They are unlocked in your account immediately after payment and are available for as long as the game is offered on the website.",
          ]}
        />
        <p>
          Purchases are tied to the account of the website with which you are signed in at the time of purchase (Twitch,
          Discord or guest) and are not transferable. If you delete the account, badges and designs are lost.
        </p>
        <p>
          You can collect several designs in the cart and buy them together in one payment. The contract then covers all
          designs that are in the cart when you click “Buy now (payment required)”.
        </p>
        <p>
          Designs and – for a fixed period of 30, 90, 180 or 360 days – the Premium subscription or the VIP Pass can also
          be bought for another account that is linked to Twitch (“gift”). You remain the contracting party. After
          payment, the gift is unlocked for the gifted account; it receives a message that names your account name as the
          sender. A gifted pass is not a subscription: it is paid once, ends by itself when the period is over and does
          not renew; the price per 30 days equals the monthly price of the respective subscription. If the gifted account
          already has the pass for a limited time, the gifted period starts right after it. If the gifted account already
          owns a design, or has the pass as a running subscription or permanently, the gift is not possible; we check this
          before the purchase. Gifts are tied to the gifted account and cannot be taken back or transferred to another
          account. If the payment is refunded in full or charged back, the gift is removed.
        </p>
        <p>
          By clicking “Buy now (payment required)” you reach Stripe’s payment page. The
          contract is concluded as soon as you complete the order there and the payment is confirmed. The restriction to
          billing addresses in Germany and the EU from section 3 applies here as well; for an address outside, we refund
          the payment in full.
        </p>
        <p>
          The prices are shown in the shop and on the payment page.{" "}
          {LEGAL.kleinunternehmer
            ? "As a small business within the meaning of Section 19 (1) of the German VAT Act (UStG) we do not charge VAT; the prices stated are final prices."
            : "The prices stated are final prices and include statutory VAT."}
        </p>
      </Section>

      <Section title="7. Bottle caps">
        <p>
          Bottle caps (“Kronkorken”) are the points of the website. They are credited to your account free of charge when
          you play the games on the website, and can be exchanged in the <A to="/laden">shop</A> for items that only change
          the appearance in a game. How many you get for what is shown in the shop.
        </p>
        <List
          items={[
            "Bottle caps cannot be bought, cannot be exchanged for money or paid out, and cannot be transferred to another account. They have no monetary value.",
            "Items exchanged for bottle caps give no advantage in the game and are available for as long as the game is offered on the website. An exchange cannot be undone.",
            "We may set and change how many bottle caps are given for what and what items cost. Bottle caps already credited and items already exchanged are not affected. We may take back bottle caps that were credited because of a technical error or by circumventing the rules.",
            "If you delete your account, the bottle caps and the items exchanged for them are lost.",
          ]}
        />
      </Section>

      <Section title="8. Right of withdrawal">
        <p>
          Consumers have a right of withdrawal. The instructions and a model form can be found under{" "}
          <A to="/widerruf">Right of withdrawal</A>.
        </p>
      </Section>

      <Section title="9. Availability">
        <p>
          We endeavour to keep the service running without disruption but cannot promise uninterrupted availability.
          Maintenance work and disruptions at Twitch or at the hosting provider may temporarily restrict use.
        </p>
      </Section>

      <Section title="10. Liability">
        <p>
          We are liable without limitation for intent and gross negligence and for damage arising from injury to life,
          body or health. In the case of slight negligence we are liable only for the breach of an essential contractual
          obligation, limited to the foreseeable damage typical for the contract. Liability under the German Product
          Liability Act (Produkthaftungsgesetz) remains unaffected.
        </p>
      </Section>

      <Section title="11. Final provisions">
        <p>
          German law applies. Towards consumers this choice of law applies only to the extent that it does not deprive
          them of the protection of mandatory provisions of the state in which they have their habitual residence.
        </p>
        <p>Should a provision be invalid, the remaining provisions remain valid.</p>
      </Section>
    </LegalPage>
  );
}
