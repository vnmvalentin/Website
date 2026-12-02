// PartykellerInfo.jsx — /partykeller/info (Runde 61): die lesbare Seite über den Partykeller, im Look der Website.
// Das Spiel unter /partykeller ist ein 3D-Bild; wer über die Suche oder einen Link kommt und nicht weiß, was das ist,
// liest hier in zwei Minuten, was man dort tun kann, und kommt mit einem Klick hinein. Vorgerendert (prerender.js),
// in der Sitemap, mit strukturierten Daten. Texte: partykellerInfoTexte.js. Nur Deutsch, wie das Spiel selbst.
import React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import SEO from "../../components/SEO";
import FaqAccordion from "../../components/FaqAccordion";
import { Page, SectionHeading, Button } from "../../components/ui";
import { BEREICHE, FRAGEN, INFO_BILD, INFO_PFAD, KOPF, SCHRITTE, SEO_TEXTE, SPIEL_PFAD, WEITERE, baueJsonLd } from "./partykellerInfoTexte";

const SECTION = "mb-14 md:mb-20 scroll-mt-6";

export default function PartykellerInfo() {
  return (
    <Page width="wide" className="py-4 md:py-8">
      <SEO title={SEO_TEXTE.title} description={SEO_TEXTE.description} keywords={SEO_TEXTE.keywords} path={INFO_PFAD} image={INFO_BILD} jsonLd={baueJsonLd()} />

      <Button to={WEITERE.ziel} variant="ghost" icon={ArrowLeft} className="-ml-3 mb-6 md:mb-8">{WEITERE.link}</Button>

      <header className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-8 lg:gap-12 items-center mb-14 md:mb-20">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-accent-soft/80 mb-3">{KOPF.kicker}</p>
          <h1 className="font-display text-3xl md:text-5xl font-bold text-white tracking-tight text-balance">{KOPF.h1}</h1>
          <p className="text-white/60 text-base md:text-lg mt-4 leading-relaxed max-w-xl">{KOPF.lead}</p>
          <div className="flex flex-wrap gap-3 mt-7">
            <Button to={SPIEL_PFAD} size="lg" data-pk-start>{KOPF.start}</Button>
          </div>
          <p className="text-white/40 text-xs mt-4">{KOPF.fakten}</p>
        </div>
        <figure className="min-w-0">
          <img src={INFO_BILD} alt={KOPF.bildText} width="1280" height="800" className="w-full aspect-[16/10] rounded-lg border border-line object-cover" />
        </figure>
      </header>

      <section aria-labelledby="pk-bereiche" className={SECTION}>
        <SectionHeading id="pk-bereiche" title="Was es im Partykeller gibt" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-9">
          {BEREICHE.map((b) => (
            <div key={b.id} id={b.id} className="min-w-0 scroll-mt-6">
              <h3 className="font-display text-lg font-bold text-white mb-2">{b.titel}</h3>
              <p className="text-white/60 text-sm leading-relaxed">{b.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="pk-schritte" className={SECTION}>
        <SectionHeading id="pk-schritte" title="So fängst du an" />
        <ol className="grid grid-cols-1 md:grid-cols-3 rounded-lg border border-line divide-y md:divide-y-0 md:divide-x divide-white/10">
          {SCHRITTE.map((s, i) => (
            <li key={s.name} className="p-5 md:p-6">
              <span className="block font-display text-2xl font-bold text-white/30 tabular-nums mb-3">{i + 1}</span>
              <h3 className="font-semibold text-white mb-1.5">{s.name}</h3>
              <p className="text-sm text-white/50 leading-relaxed">{s.text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6">
          <Button to={SPIEL_PFAD} icon={ArrowRight}>{KOPF.start}</Button>
        </div>
      </section>

      <section className={`${SECTION} max-w-3xl`}>
        <FaqAccordion items={FRAGEN} heading="Häufige Fragen"
          headingClassName="font-display text-lg md:text-xl font-bold text-white tracking-tight mb-4 md:mb-5" />
      </section>
    </Page>
  );
}
