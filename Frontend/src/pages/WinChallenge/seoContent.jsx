// Sichtbarer Teil der Seite /WinChallenge-Overlay ohne Anmeldung — siehe seoData.js für die Texte
// und die Begründung, warum es diesen öffentlichen Bereich überhaupt gibt. Aufbau (breit, mit laufender Vorschau):
// pages/StreamerTools/WerkzeugEinstieg.jsx, gemeinsam mit den Twitch-Overlays.
import React from 'react';
import WerkzeugEinstieg from '../StreamerTools/WerkzeugEinstieg';
import { wcSeo } from './seoData';

/**
 * Beschreibungsteil der Seite. Ohne Anmeldung ist er der ganze Inhalt und damit das, was Suchmaschinen und
 * Erstbesucher zu sehen bekommen. `children`: der Anmelde-Knopf.
 */
export default function WinChallengeSeoContent({ lang = 'de', children }) {
  const s = wcSeo(lang);
  return (
    <WerkzeugEinstieg
      produkt="win-challenge" lang={lang}
      titel={s.h1} text={s.lead} zusatz={s.sub}
      funktionenTitel={s.featuresHeading} funktionen={s.features}
      schritteTitel={s.stepsHeading} schritte={s.steps}
      fragenTitel={s.faqHeading} fragen={s.faq}
    >
      {children}
    </WerkzeugEinstieg>
  );
}
