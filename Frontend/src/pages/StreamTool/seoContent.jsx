// Sichtbarer Teil der Seite /twitch-tools ohne Anmeldung — siehe seoData.js für die Texte und die
// Begründung, warum es diesen öffentlichen Bereich überhaupt gibt. Aufbau (breit, mit laufender Vorschau):
// pages/StreamerTools/WerkzeugEinstieg.jsx, gemeinsam mit der Win Challenge.
import React from 'react';
import WerkzeugEinstieg from '../StreamerTools/WerkzeugEinstieg';
import { stSeo } from './seoData';

/**
 * Beschreibungsteil der Seite. Steht über der Login-Schranke und ist damit das,
 * was Suchmaschinen und Erstbesucher zu sehen bekommen. `children`: der Anmelde-Knopf.
 * @param {string} [props.lang]  'de' | 'en'
 */
export default function StreamToolSeoContent({ lang = 'de', children }) {
  const seo = stSeo(lang);
  return (
    <WerkzeugEinstieg
      produkt="twitch-overlays" lang={lang}
      titel={seo.heading} text={seo.lead} zusatz={seo.platforms}
      funktionenTitel={seo.modulesHeading} funktionen={seo.modules}
      schritteTitel={seo.stepsHeading} schritte={seo.steps}
      fragenTitel={seo.faqHeading} fragen={seo.faq}
      schrittAnker={seo.ld?.stepAnchor || 'schritt'}
    >
      {children}
    </WerkzeugEinstieg>
  );
}
