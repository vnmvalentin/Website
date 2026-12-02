// LegalPage.jsx — gemeinsamer Rahmen der Rechtsseiten (Impressum, Datenschutz, AGB, Widerruf):
// Überschrift, Stand, Hinweis auf fehlende Betreiber-Angaben, und die Bausteine für Abschnitte.
//
// Seit 21.11.2026 gibt es jede Rechtsseite auch auf Englisch (Sprachwahl der Website, i18n/language.js). Jede Seite hat
// dafür zwei Fassungen (englisch in <Seite>En.jsx, beim Impressum in derselben Datei); useLegalLang.js sagt, welche gilt. Die englische Fassung ist eine Übersetzung
// — verbindlich bleibt die deutsche, das steht oben auf jeder englischen Seite. Wer einen Text ändert, ändert beide
// Fassungen und zieht `stand` und `standEn` in config/legal.js nach.
import React from "react";
import { Link } from "react-router-dom";
import SEO from "../../components/SEO";
import NotFound from "../Website/NotFound";
import { Page, PageHeader } from "../../components/ui";
import { LEGAL, LEGAL_LINKS, legalLabel, legalMissing, salesVisible } from "../../config/legal";

export function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-bold text-white">{title}</h2>
      <div className="text-white/65 text-sm leading-relaxed space-y-3">{children}</div>
    </section>
  );
}

export function List({ items }) {
  return (
    <ul className="list-disc list-outside pl-5 space-y-1.5">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}

/** Name und Anschrift des Betreibers, wie sie in allen vier Texten stehen. */
export function Operator({ lang = "de" }) {
  const en = lang === "en";
  return (
    <address className="not-italic text-white/85">
      {LEGAL.businessName && <>{LEGAL.businessName}<br /></>}
      {LEGAL.name || (en ? "[name missing]" : "[Name fehlt]")}<br />
      {LEGAL.co && <>{LEGAL.co}<br /></>}
      {LEGAL.street || (en ? "[street missing]" : "[Straße fehlt]")}<br />
      {LEGAL.zipCity || (en ? "[postcode and town missing]" : "[PLZ und Ort fehlen]")}<br />
      {en ? LEGAL.countryEn || LEGAL.country : LEGAL.country}
    </address>
  );
}

export const Mail = () => (LEGAL.email ? <a className="text-accent-soft hover:text-white underline-offset-2 hover:underline" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> : <span>[E-Mail fehlt]</span>);

const RAHMEN = {
  de: { kicker: "Rechtliches", stand: (d) => `Stand: ${d}`, unvollstaendig: "Diese Seite ist noch unvollständig.", fehlt: "Es fehlen:", weitere: "Weitere Rechtstexte" },
  en: { kicker: "Legal", stand: (d) => `Last updated: ${d}`, unvollstaendig: "This page is still incomplete.", fehlt: "Missing:", weitere: "More legal texts" },
};

export default function LegalPage({ title, description, path, lang = "de", children }) {
  // Unvollständige Rechtsseiten gibt es auf der veröffentlichten Website nicht (siehe config/legal.js)
  if (!salesVisible()) return <NotFound />;
  const missing = legalMissing();
  const en = lang === "en";
  const r = en ? RAHMEN.en : RAHMEN.de;
  return (
    <Page width="text" className="py-4 md:py-8">
      <SEO title={title} description={description} path={path} lang={en ? "en" : "de"} />
      <PageHeader kicker={r.kicker} title={title} description={r.stand(en ? LEGAL.standEn : LEGAL.stand)} />

      {en && (
        <p className="mb-8 rounded-lg border border-line bg-surface p-4 text-sm text-white/70">
          This is a translation for your convenience. The German version of this page is the legally binding one; you can
          read it by switching the language of the website to German.
        </p>
      )}

      {missing.length > 0 && (
        <div className="mb-8 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-100">
          <p className="font-bold">{r.unvollstaendig}</p>
          <p className="mt-1 text-amber-100/80">{r.fehlt} {missing.join(", ")}.</p>
        </div>
      )}

      <div className="space-y-8" lang={en ? "en" : "de"}>{children}</div>

      <nav aria-label={r.weitere} className="mt-12 pt-6 border-t border-line flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/55">
        {LEGAL_LINKS.filter((l) => l.to !== path).map((l) => (
          <Link key={l.to} to={l.to} className="hover:text-white transition-colors">{legalLabel(l, lang)}</Link>
        ))}
      </nav>
    </Page>
  );
}
