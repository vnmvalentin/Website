// LadenNeu.jsx — „Neu im Inventar“: ein Fenster auf jeder Seite im Website-Layout, das einmal zeigt, was ein Konto aus
// dem Laden bekommen hat. Zwei Anlässe (Server: Backend/laden/ladenDienst.js neu / neuGesehen):
//   1. ein Kauf ist angekommen oder der Betreiber hat ein Design vergeben — mit allem, was im Design steckt
//   2. zu einem Design, das man schon länger hat, ist etwas dazugekommen (katalog.js `nachtrag`) — beim nächsten Besuch
// Mit „Alles klar“ (oder Schließen) gilt genau das Gezeigte als gesehen; was währenddessen dazukommt, bleibt offen.
// Nach der Rückkehr von der Bezahlseite fragt useLaden.js nach, bis der Kauf verbucht ist, und stößt das Fenster dann an.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Gift } from "lucide-react";
import { Dialog, Button } from "./ui";
import { useKonto } from "../utils/konto.js";
import { useLanguage } from "../i18n/language.js";
import { holeNeu, meldeNeuGesehen, LADEN_NEU_EREIGNIS } from "../utils/laden.js";

const TEXTE = {
  de: {
    kicker: "Laden",
    titel: "Folgendes wurde deinem Inventar hinzugefügt:",
    nachtrag: "Neu dazugekommen bei Designs, die du schon hast",
    zum: (spiel) => `Zu ${spiel}`,
    von: (name) => `Geschenk von ${name}`,
    ok: "Alles klar",
  },
  en: {
    kicker: "Shop",
    titel: "The following was added to your inventory:",
    nachtrag: "New for designs you already own",
    zum: (spiel) => `Go to ${spiel}`,
    von: (name) => `Gift from ${name}`,
    ok: "Got it",
  },
};

function Gruppe({ eintrag, lang, t, onGeh }) {
  return (
    <li className="rounded-lg border border-line bg-surface-raised p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="font-display text-base font-bold text-white">
          {eintrag.name[lang] || eintrag.name.de}
          {/* von: jemand hat es einem geschenkt (Runde 60) */}
          {eintrag.von && <span className="ml-2 inline-flex items-center gap-1 align-middle font-sans text-xs font-semibold text-accent-2"><Gift size={13} aria-hidden="true" /><span>{t.von(eintrag.von)}</span></span>}
        </h3>
        <Link to={eintrag.pfad} onClick={onGeh} className="inline-flex items-center gap-1 text-xs font-semibold text-accent-soft hover:text-white">
          <span>{t.zum(eintrag.spielName[lang] || eintrag.spielName.de)}</span><ArrowRight size={13} />
        </Link>
      </div>
      <ul className="mt-2 space-y-2">
        {eintrag.zeilen.map((z) => (
          <li key={z.de} className="flex items-center gap-3">
            {z.bild
              ? <img src={z.bild} alt="" className="h-14 w-14 shrink-0 rounded-md border border-line bg-black/30 object-contain" />
              : <span className="h-14 w-14 shrink-0 rounded-md border border-line bg-black/30" />}
            <span className="text-sm leading-snug text-white/80">{z[lang] || z.de}</span>
          </li>
        ))}
      </ul>
    </li>
  );
}

export default function LadenNeu() {
  const { konto } = useKonto();
  const kontoId = konto?.id || null;
  const { lang } = useLanguage({ supported: ["de", "en"] });
  const t = TEXTE[lang] || TEXTE.de;
  const [neu, setNeu] = useState(null);

  useEffect(() => {
    if (!kontoId) { setNeu(null); return undefined; }
    let alive = true;
    // Fehler still: ohne Antwort gibt es kein Fenster, der Stand bleibt beim Server offen
    const lade = () => holeNeu().then((d) => { if (alive) setNeu(d); }).catch(() => {});
    lade();
    window.addEventListener(LADEN_NEU_EREIGNIS, lade);
    return () => { alive = false; window.removeEventListener(LADEN_NEU_EREIGNIS, lade); };
  }, [kontoId]);

  const kaeufe = neu?.kaeufe || [];
  const nachtraege = neu?.nachtraege || [];
  if (!kaeufe.length && !nachtraege.length) return null;

  const schliesse = () => {
    setNeu(null);
    meldeNeuGesehen({
      artikel: kaeufe.map((k) => k.artikelId),
      nachtraege: nachtraege.map((n) => ({ artikelId: n.artikelId, nachtragId: n.nachtragId })),
    }).catch(() => {});
  };

  return (
    <Dialog open onClose={schliesse} kicker={t.kicker} title={t.titel} width="lg" footer={<Button onClick={schliesse}>{t.ok}</Button>}>
      {kaeufe.length > 0 && (
        <ul className="space-y-3">
          {kaeufe.map((k) => <Gruppe key={k.artikelId} eintrag={k} lang={lang} t={t} onGeh={schliesse} />)}
        </ul>
      )}
      {nachtraege.length > 0 && (
        <>
          <p className={`text-xs font-bold uppercase tracking-wider text-white/50 ${kaeufe.length ? "mt-5" : ""} mb-2`}>{t.nachtrag}</p>
          <ul className="space-y-3">
            {nachtraege.map((n) => <Gruppe key={`${n.artikelId}:${n.nachtragId}`} eintrag={n} lang={lang} t={t} onGeh={schliesse} />)}
          </ul>
        </>
      )}
    </Dialog>
  );
}
