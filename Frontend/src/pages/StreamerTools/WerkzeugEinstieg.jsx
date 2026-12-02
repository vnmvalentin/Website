// WerkzeugEinstieg.jsx — die Seite, die ein Streamer-Werkzeug ohne Anmeldung zeigt (/WinChallenge-Overlay, /twitch-tools):
// links Überschrift, Text und der Anmelde-Knopf, rechts das laufende Overlay mit Beispieldaten (dieselbe Vorschau wie auf
// den Produktseiten, ProductPreviews.jsx), darunter die Funktionen in drei Spalten und Einrichtung neben den Fragen.
// Nutzt die ganze Breite (bis 20.11.2026 stand alles in einer schmalen Spalte in der Mitte).
//
// Zugleich die Fassung, die Suchmaschinen sehen — die strukturierten Daten zu Fragen und Einrichtung hängen an genau
// diesen sichtbaren Texten (jsonLd.js der Werkzeuge). Die Schritte tragen deshalb die ids „schritt-1“, „schritt-2“ …
// (bei den Twitch-Overlays auf Englisch „step-1“ …, siehe schrittAnker).
import React, { Suspense, lazy, useState } from "react";
import FaqAccordion from "../../components/FaqAccordion";
import { isLowGfx } from "../../utils/lowGfx";
import { PRODUCT_META } from "./productTexts";

// Das laufende Overlay — eigener Chunk; bis dahin (und im Sparmodus ohne GPU) steht das Vorschaubild
const ProductPreview = lazy(() => import("./ProductPreviews"));

const UEBERSCHRIFT = "font-display text-xl md:text-2xl font-bold text-white tracking-tight mb-6";

/**
 * @param {object} props
 * @param {"win-challenge"|"twitch-overlays"} props.produkt   welche Vorschau rechts läuft (PRODUCT_META)
 * @param {string} props.lang
 * @param {string} props.titel            die h1
 * @param {string} props.text             Einleitung unter der h1
 * @param {string} [props.zusatz]         kleine Zeile unter dem Knopf (Plattformen, Kosten)
 * @param {React.ReactNode} props.children  Anmelde-Knopf
 * @param {string} props.funktionenTitel
 * @param {{ icon: React.ComponentType<{size?: number}>, title: string, text: string }[]} props.funktionen
 * @param {string} props.schritteTitel
 * @param {{ name: string, text: string }[]} props.schritte
 * @param {string} props.fragenTitel
 * @param {{ q: string, a: string }[]} props.fragen
 * @param {string} [props.schrittAnker]  Anfang der ids der Schritte (wie in den strukturierten Daten), sonst „schritt“
 */
export default function WerkzeugEinstieg({ produkt, lang, titel, text, zusatz, children, funktionenTitel, funktionen, schritteTitel, schritte, fragenTitel, fragen, schrittAnker = "schritt" }) {
  const [live] = useState(() => !isLowGfx());
  const bild = PRODUCT_META[produkt]?.image;
  const standbild = bild ? <img src={bild} alt="" className="absolute inset-0 w-full h-full object-contain p-[6%]" /> : null;

  return (
    <div className="page-fade max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-10 pb-16 text-white">

      {/* ── Kopf: Text links, laufendes Overlay rechts ───────────────────────── */}
      <header className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-10 lg:gap-14 items-center pt-10 md:pt-14 pb-14 md:pb-20">
        <div className="min-w-0">
          <h1 className="font-display text-3xl md:text-5xl font-extrabold tracking-tight text-balance">{titel}</h1>
          <p className="text-white/65 text-base md:text-lg mt-4 max-w-xl leading-relaxed">{text}</p>
          <div className="mt-7">{children}</div>
          {zusatz && <p className="text-white/40 text-xs mt-4">{zusatz}</p>}
        </div>
        {standbild && (
          <figure className="min-w-0">
            <div className="relative aspect-[16/10] rounded-lg border border-line bg-black overflow-hidden">
              {live ? <Suspense fallback={standbild}><ProductPreview id={produkt} lang={lang} /></Suspense> : standbild}
            </div>
          </figure>
        )}
      </header>

      {/* ── Funktionen ───────────────────────────────────────────────────────── */}
      <section className="border-t border-line py-12 md:py-16">
        <h2 className={UEBERSCHRIFT}>{funktionenTitel}</h2>
        <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {funktionen.map(({ icon: Icon, title, text: t }) => (
            <div key={title} className="flex items-start gap-3.5">
              {Icon && <Icon size={18} className="text-accent-soft shrink-0 mt-0.5" aria-hidden="true" />}
              <div className="min-w-0">
                <h3 className="text-white font-semibold text-[15px] mb-1.5">{title}</h3>
                <p className="text-white/55 text-sm leading-relaxed">{t}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Einrichtung neben den Fragen ─────────────────────────────────────── */}
      <div className="border-t border-line pt-12 md:pt-16 grid grid-cols-1 lg:grid-cols-2 gap-x-14 gap-y-12">
        <section className="min-w-0">
          <h2 className={UEBERSCHRIFT}>{schritteTitel}</h2>
          <ol className="divide-y divide-white/10 border-y border-line">
            {schritte.map((step, i) => (
              // Die id ist das Sprungziel aus den strukturierten Daten (HowToStep.url)
              <li key={step.name} id={`${schrittAnker}-${i + 1}`} className="flex items-start gap-4 py-4">
                <span className="w-6 text-right font-display text-lg font-bold text-accent tabular-nums shrink-0 leading-6">{i + 1}</span>
                <div className="min-w-0">
                  <h3 className="text-white font-semibold text-sm">{step.name}</h3>
                  <p className="text-white/55 text-sm leading-relaxed mt-1">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="min-w-0">
          <FaqAccordion
            items={fragen}
            heading={fragenTitel}
            headingClassName={UEBERSCHRIFT}
            listClassName="divide-y divide-white/10 border-y border-line"
          />
        </section>
      </div>
    </div>
  );
}
