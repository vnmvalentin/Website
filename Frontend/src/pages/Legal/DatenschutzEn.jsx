// DatenschutzEn.jsx — englische Fassung von /datenschutz (Übersetzung von Datenschutz.jsx, Abschnitt für Abschnitt).
// Verbindlich ist die deutsche Fassung. Wer dort etwas ändert, ändert es hier ebenfalls.
import React from "react";
import { Link } from "react-router-dom";
import LegalPage, { Section, List, Operator, Mail } from "./LegalPage";
import { LEGAL } from "../../config/legal";

const A = ({ to, children }) => <Link to={to} className="text-accent-soft hover:text-white underline-offset-2 hover:underline">{children}</Link>;

export default function DatenschutzEn() {
  return (
    <LegalPage lang="en" title="Privacy policy" description="Which data vnmvalentin.de processes and what for." path="/datenschutz">
      <Section title="1. Controller">
        <Operator lang="en" />
        <p>Email: <Mail /></p>
        <p>
          The Discord bot is additionally covered by the <A to="/discord-bot/privacy">privacy policy of the Discord bot</A>.
        </p>
      </Section>

      <Section title="2. Visiting the website">
        <p>
          When you open the website, your browser sends technically necessary data to our server: IP address, time, the
          address requested, browser identification and the page visited before. The website cannot be delivered without
          this data (Art. 6 (1) (f) GDPR).
        </p>
        <p>
          The server is hosted by {LEGAL.hosterEn || LEGAL.hoster || "[hosting provider missing]"}, which processes the data on our behalf.
          {LEGAL.logRetentionDays !== null && (
            LEGAL.logRetentionDays > 0
              ? ` Access logs are deleted after ${LEGAL.logRetentionDays} days.`
              : " Access logs containing IP addresses are not kept."
          )}
        </p>
      </Section>

      <Section title="3. Visitor statistics without cookies">
        <p>
          We count ourselves which pages are opened how often — without cookies and without third-party services. Only
          daily totals are stored (page views, visitors, time spent, referrer, browser language, device type).
        </p>
        <p>
          So that a visit on the same day is not counted twice, we form a checksum from the IP address and browser
          identification together with a random value that is newly generated every day. It is deleted when the day
          changes; after that no visit can be attributed any more, and nobody is recognisable across several days
          (Art. 6 (1) (f) GDPR). For signed-in accounts the paragraph “Days of use” in section 4 applies in addition.
        </p>
      </Section>

      <Section title="4. Sign-in and account">
        <p>
          You can sign in with Twitch, with Discord, or without either as a guest. Every sign-in belongs to an account on
          this website; if you later link another sign-in method, the data of both accounts is merged. For signing in we
          set a technically necessary session cookie (Art. 6 (1) (b) GDPR, Section 25 (2) TDDDG).
        </p>
        <List items={[
          "Twitch: We receive your Twitch ID, your login and display name and your profile picture from Twitch. Twitch is required for the Win Tracker, overlays and the streamer tools.",
          "Discord: We receive your Discord ID, your name and your profile picture from Discord — for signing in only, without access to your servers or messages.",
          "Guest: We create an account without a name and without contact details and show you a recovery code once. Only a checksum of it is stored.",
        ]} />
        <p>
          In the account we store your display name, the language you chose and the saved games, experience points and
          badges of the games you play with your account, as well as your bottle caps (balance and history of credits and
          spendings). In your profile you can unlink sign-in methods and delete the account together with all of this data
          yourself.
        </p>
        <p>
          <strong className="text-white/80">Days of use:</strong> For signed-in accounts we record on which days the account
          used the website — the date only, without time of day and without the pages opened. From this we count how many
          new accounts come back after 1, 7 and 30 days. The days are deleted after 120 days (Art. 6 (1) (f) GDPR; our
          interest: seeing whether the website keeps new visitors).
        </p>
        <p>
          When signed in with Twitch, we also store under your Twitch ID what you create in the tools and the Twitch
          areas: for example overlays and their settings, saved games of Farm and adVentures, leaderboard entries and
          published levels.
        </p>
        <p>
          If you connect the Twitch overlay tools to your channel, we store an access token from Twitch in encrypted form
          for this purpose. It is only used to supply the modules you switched on with data (such as goals, polls,
          predictions) and is deleted when you disconnect.
        </p>
      </Section>

      <Section title="5. Discord bot dashboard">
        <p>
          For the dashboard of the Discord bot you voluntarily connect your Discord account to your Twitch account. In
          doing so we receive your Discord ID, your name and the list of your servers from Discord and store the access
          keys in encrypted form in order to show you your servers. The connection can be removed at any time
          (Art. 6 (1) (a) GDPR). It is independent of signing in with Discord as described in section 4.
        </p>
      </Section>

      <Section title="6. Storage in the browser">
        <p>
          Some settings stay in your browser only (local storage), for example language, volume, designs and game
          settings. This data does not leave your device and can be deleted in your browser settings.
        </p>
      </Section>

      <Section title="7. Premium subscription, shop and payment via Stripe">
        <p>
          Payments are handled by Stripe Payments Europe, Ltd., 1 Grand Canal Street Lower, Grand Canal Dock, Dublin,
          Ireland. On the payment page you enter your payment details, email address and billing address directly at
          Stripe; we do not receive any card or account numbers (Art. 6 (1) (b) GDPR).
        </p>
        <p>We store:</p>
        <List items={[
          "for the subscription: your Twitch ID together with the customer number at Stripe and the state of the subscription (active, cancelled, end of the paid period)",
          "for purchases in the shop: the identifier of your account, type and amount of the purchase, the designs bought and the identifier of the payment session at Stripe",
          "the time at which you agreed, before the purchase, to performance beginning immediately",
          "for gifts additionally: the identifier of the gifted account; for the gifted account, which account a design came from, and for a pass its end date",
        ]} />
        <p>
          Anyone gifting something enters the Twitch name of the gifted person. For this we ask Twitch for the public
          identifier of that channel and check whether there is an account on the website for it and whether it already
          owns the gift; the person gifting sees this result before the purchase. The gifted person receives a message
          with the account name of the person gifting (Art. 6 (1) (b) and (f) GDPR: performance of the purchase contract
          and our interest in recipients recognising the sender). The cart itself is stored only in your browser.
        </p>
        <p>
          Your account name appears on the thank-you list in the shop only if you expressly choose this when supporting or
          later (Art. 6 (1) (a) GDPR). You can remove the entry there again at any time. If you delete your account,
          badges, designs and the entry are removed; we keep the booking itself without reference to the account for as
          long as tax and commercial law retention periods require.
        </p>
        <p>
          Stripe also processes data as a controller in its own right, among other things for fraud prevention, and may
          transfer it to the USA for this purpose. Details can be found in Stripe’s privacy policy (stripe.com/privacy).
          We keep billing data for as long as tax and commercial law retention periods require.
        </p>
      </Section>

      <Section title="8. Third-party content">
        <p>When certain pages load, your browser fetches content directly from other providers. They learn your IP address in the process.</p>
        <List items={[
          "Fonts: The website loads fonts from Google Fonts (Google Ireland Limited, Dublin; transfer to the USA possible).",
          "Twitch: Streams or clips from Twitch are embedded on some pages (Twitch Interactive, Inc., USA); profile pictures come from Twitch servers.",
          "Clash Royale: Card images are loaded from Supercell (api-assets.clashroyale.com); all other icons are on our server.",
          "YouTube: In the Partykeller, music plays through the embedded YouTube player (Google Ireland Limited, Dublin; transfer to the USA possible) — only after you have chosen “Musik einschalten” (turn on music) there.",
        ]} />
        <p>The legal basis is our interest in a consistent appearance and in including this content (Art. 6 (1) (f) GDPR).</p>
        <p>
          For YouTube the following applies instead: as long as you have not chosen “Musik einschalten” in the Partykeller,
          your browser fetches nothing from YouTube. After that it loads the player (youtube-nocookie.com, youtube.com) as
          well as titles and preview images of the songs (youtube.com, i.ytimg.com) directly from Google. In the process
          Google learns your IP address and which videos are played, may use cookies or other storage in your browser, and
          may link the playback to your Google account if you are signed in there. Which songs play in the Partykeller is
          decided by the person at the DJ desk; in a karaoke booth, by the people in that booth. We remember your choice only in your browser; you can turn the music off
          again at any time in the Partykeller menu. The legal basis is your consent (Art. 6 (1) (a) GDPR). Details can be
          found in Google’s privacy policy (policies.google.com/privacy).
        </p>
        <p>
          Voice chat in the Partykeller: it is off until you turn it on in the Partykeller menu and allow your browser to
          use the microphone. After that your browser transmits your voice to the people in the same Partykeller who have
          also turned on voice chat and are near you. The transmission is encrypted and runs through a relay server that
          we operate ourselves; the other people therefore do not learn your IP address. We do not record or store the
          conversations; our server only processes who has turned on voice chat and the technical details needed to set
          up the connection, including your IP address for the duration of the connection. No third-party providers are
          involved. When the DJ makes an announcement, your browser connects to them in the same way for its duration so
          that you can hear it — even if your voice chat is turned off. Your microphone stays off; listening can be
          switched off in the menu under “Sprachchat”. You can turn voice chat or your microphone off again at any time in the menu; it ends automatically
          when you leave the Partykeller. If you last turned it on in the menu, your browser remembers this (stored only
          there) and turns it on again the next time you enter; if you turn it off in the menu, it stays off on later
          visits too. The legal basis is your consent (Art. 6 (1) (a) GDPR).
        </p>
        <p>
          Your own recording for the whip in the Partykeller (with the VIP pass): if you make a short recording yourself in
          the Partykeller menu (three seconds at most), it stays stored in your browser. While you are in a Partykeller,
          your browser sends it to our server, which passes it on to the other people in the same Partykeller — they hear
          the recording when the whip hits you. Our server only keeps it in memory while you are in the Partykeller and
          does not store it permanently. You can delete the recording at any time in the menu under “VIP”. The legal basis
          is your consent (Art. 6 (1) (a) GDPR).
        </p>
        <p>
          VIP badge and VIP tier in the Partykeller: if you have a VIP pass, the other people in the same Partykeller see
          a VIP badge next to your name. Its tier depends on how many months you have had the pass in total (tiers from 1,
          2, 3, 6, 9, 12, 18 and 24 months) — so others can roughly tell how long you have been a VIP. Only you see the
          exact number of months; payment details are not shown. For this we count the months of your pass against your
          Twitch ID. The legal basis is the performance of the contract for the VIP pass (Art. 6 (1) (b) GDPR).
        </p>
      </Section>

      <Section title="9. Twitch extension “Win Tracker”">
        <p>
          The extension shows the Win Tracker of the respective channel below the stream on Twitch. Its files are
          delivered by Twitch (Twitch Interactive, Inc., USA); Twitch’s privacy policy applies to the use of Twitch itself.
        </p>
        <p>
          When you open a channel with the extension, it requests from our server the figures that the streamer has
          released in their Win Tracker (league, record of the session, recent matches, deck). In doing so we receive:
        </p>
        <List items={[
          "the technical data of every request from section 2 (including your IP address)",
          "a token issued by Twitch with the identifier of the channel, your role (viewer, moderator or broadcaster) and a random identifier assigned by Twitch from which we cannot tell who you are",
        ]} />
        <p>
          We only verify that the token is genuine. We store nothing about viewers, create no profile and set neither
          cookies nor other browser storage in the extension. The extension does not request your Twitch name or your
          Twitch ID. Card images are loaded by your browser directly from Supercell as described in section 8.
        </p>
        <p>
          For streamers: The extension reads the Win Tracker that you set up on this website with the same Twitch account
          (section 4) and does not store anything about it itself. The legal basis is our interest in delivering the
          display requested by the streamer (Art. 6 (1) (f) GDPR).
        </p>
      </Section>

      <Section title="10. Storage period">
        <p>
          Data about your account stays stored for as long as you use the website. You can delete your account with saved
          games and badges yourself in your profile; data stored under your Twitch ID (section 4) is deleted on request —
          an email to <Mail /> is enough. Days of use are deleted after 120 days. Data that we have to keep for legal
          reasons is excepted.
        </p>
      </Section>

      <Section title="11. Your rights">
        <List items={[
          "Access to the data stored about you (Art. 15 GDPR)",
          "Rectification of inaccurate data (Art. 16 GDPR)",
          "Erasure (Art. 17 GDPR) and restriction of processing (Art. 18 GDPR)",
          "Data portability (Art. 20 GDPR)",
          "Objection to processing based on legitimate interest (Art. 21 GDPR)",
          "Withdrawal of consent given, with effect for the future (Art. 7 (3) GDPR)",
        ]} />
        <p>
          You can also lodge a complaint with a data protection supervisory authority, for example the authority at your
          place of residence.
        </p>
      </Section>
    </LegalPage>
  );
}
