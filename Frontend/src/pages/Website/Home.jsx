// Home.jsx — die Startseite. Bewusst aufgeräumt (20.11.2026): Kopf mit einem Satz in Ich-Form und zwei Knöpfen, rechts
// ein großes Spielbild, das alle paar Sekunden wechselt (HeldBilder); darunter „Am meisten besucht“ mit vier Karten
// (dieselbe TileCard wie auf den Übersichten) und eine ruhige Zeile zu Social Media und Setup. Mehr nicht: Stream,
// Tagesaufgaben, „Neu seit deinem letzten Besuch“, „Zuletzt besucht“ und das Text-Verzeichnis standen hier bis
// 20.11.2026 und sind auf Wunsch entfallen (der Stream ist über „Live“ in der Kopfzeile erreichbar, Updates über die
// Glocke). Texte DE/EN in startseiteTexte.js.
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import SEO from "../../components/SEO";
import { Share2, MonitorSmartphone, ArrowRight, Gamepad2 } from "lucide-react";
import { Button, Dialog, Input, Page, SectionHeading } from "../../components/ui";
import TileCard from "../../components/TileCard";
import { showcaseLinksFuer } from "../../config/navigationEn";
import { beliebteIds, useBeliebt } from "../../utils/startseiteBeliebt.js";
import { kartenFarbe } from "../../config/uebersichtLook.js";
import { kartenBilder } from "../../config/titelbilder.js";
import { useLanguage } from "../../i18n/language.js";
import { STARTSEITE_TEXTE } from "./startseiteTexte.js";
import { useMitspielen } from "../../utils/mitspielen.js";
import { MITSPIELEN_TEXTE } from "../../components/mitspielenTexte.js";

// --- DATEN ---

const SOCIAL_LINKS = [
  {
    label: "Twitch",
    href: "https://twitch.tv/vnmvalentin",
    color: "hover:bg-[#9146FF] hover:text-white",
    icon: "https://cdn.simpleicons.org/twitch/white"
  },
  {
    label: "Discord",
    href: "https://discord.gg/ecRJSx2R6x",
    color: "hover:bg-[#5865F2] hover:text-white",
    icon: "https://cdn.simpleicons.org/discord/white"
  },
  {
    label: "Instagram",
    href: "https://instagram.com/vnmvalentin",
    color: "hover:bg-[#E1306C] hover:text-white",
    icon: "https://cdn.simpleicons.org/instagram/white"
  },
  {
    label: "YouTube",
    href: "https://youtube.com/@vnmvalentin",
    color: "hover:bg-[#FF0000] hover:text-white",
    icon: "https://cdn.simpleicons.org/youtube/white"
  },
  {
    label: "Twitter / X",
    href: "https://x.com/vnmvalentin",
    color: "hover:bg-black hover:text-white",
    icon: "https://cdn.simpleicons.org/x/white"
  },
  {
    label: "TikTok",
    href: "https://tiktok.com/@vnmvalentin",
    color: "hover:bg-[#00f2ea] hover:text-black",
    icon: "https://cdn.simpleicons.org/tiktok/white"
  },
];

const SETUP_HARDWARE = [
  { label: "CPU: Ryzen 9 7950x", href: "https://www.amd.com/de/products/processors/desktops/ryzen/7000-series/amd-ryzen-9-7950x.html" },
  { label: "GPU: Nvidia RTX 4070 Ti SUPER", href: "https://rog.asus.com/de/graphics-cards/graphics-cards/rog-strix/rog-strix-rtx4070tis-o16g-gaming/" },
  { label: "RAM: 32GB DDR5 5200Mhz", href: "https://www.corsair.com/de/de/p/memory/cmh32gx5m2b5200c40/vengeance-rgb-32gb-2x16gb-ddr5-dram-5200mhz-c40-memory-kit-black-cmh32gx5m2b5200c40" },
  { label: "MB: Asus Prime X670-P", href: "https://www.asus.com/de/motherboards-components/motherboards/prime/prime-x670-p/" },
  { label: "SSD 1: Samsung 980 Pro 2TB", href: "https://semiconductor.samsung.com/consumer-storage/internal-ssd/980pro/" },
  { label: "SSD 2: Kingston SA2000M8 1TB", href: "https://www.kingston.com/datasheets/SA2000_de.pdf" },
  { label: "PSU: 850W be quiet!", href: "https://www.bequiet.com/de/powersupply/4043" },
  { label: "AiO: Golden Field SF240", href: "https://www.amazon.de/dp/B07QPZMNQ2?th=1" },
  { label: "Case: NZXT H7 Elite", href: "https://nzxt.com/de-intl/products/h7-elite" },
  { label: "Mic: RODE NT-USB", href: "https://rode.com/de-de/products/nt-usb" },
  { label: "Cam: Razer Kiyo Pro", href: "https://www.razer.com/de-de/streaming-cameras/razer-kiyo-pro" },
  { label: "Key: Roccat Magma", href: "https://de.turtlebeach.com/products/magma-keyboard?Layout=DE" },
  { label: "Mouse: Razer Viper V2 Pro", href: "https://www.razer.com/gaming-mice/razer-viper-v2-pro" },
  { label: "Headset: Beyerdynamic DT770", href: "https://www.beyerdynamic.de/p/dt-770-pro" },
  { label: "Monitore: 2x LG Ultragear 27\"", href: "https://www.lg.com/de/monitore/gaming/27gq50f-b/" },
  { label: "Stream Deck XL", href: "https://www.elgato.com/de/de/p/stream-deck-xl" },
  { label: "Puls: Polar H10", href: "https://www.polar.com/de/sensors/h10-heart-rate-sensor" },
  { label: "Cap-Card: AVerMedia Mini", href: "https://www.avermedia.com/de/product-detail/GC311" },
];

// „Am meisten besucht": welche vier Karten dort stehen, legt der Betreiber im Admin-Reiter „Startseite“ fest
// (utils/startseiteBeliebt.js, ohne Auswahl die Vorgabe dort). Bild und Ziel kommen aus navigation.js (id); Titel und
// Text stehen für die Vorgabe kürzer in startseiteTexte.js (featured), sonst gelten Name und Beschreibung der Seite.
const HELD_WECHSEL_MS = 3500; // so lange steht ein Spielbild im Kopf

const ABOUT = [
  { view: "social", icon: Share2, title: "social", text: "socialText" },
  { view: "setup", icon: MonitorSmartphone, title: "setup", text: "setupText" },
];

// --- HELPER COMPONENTS ---

function SmartLink({ href, className, children, ...props }) {
  if (!href) {
    return <div className={`${className} opacity-50 cursor-not-allowed`}>{children}</div>;
  }
  const isExternal = /^https?:\/\//i.test(href);
  if (!isExternal && href.startsWith("/")) {
    return <Link to={href} className={className} {...props}>{children}</Link>;
  }
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className} {...props}>{children}</a>;
}

// Modal Component für die Overlays
// Der gemeinsame Dialog (components/ui) übernimmt Escape, Klick daneben und den Fokus
function InfoModal({ title, onClose, children }) {
  return (
    <Dialog open onClose={onClose} title={title} width="xl">
      {children}
    </Dialog>
  );
}

function SocialContent() {
  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {SOCIAL_LINKS.map((item) => (
          <SmartLink
            key={item.label}
            href={item.href}
            className={`group relative overflow-hidden rounded-lg bg-white/5 border border-white/10 px-4 py-4 transition-colors ${item.color}`}
          >
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                  {item.icon && (
                      <img
                        src={item.icon}
                        alt={item.label}
                        className="w-5 h-5 object-contain opacity-80 group-hover:opacity-100 transition-opacity"
                      />
                  )}
                  <span className="text-sm font-medium">{item.label}</span>
              </div>
              <span className="text-xs opacity-50 group-hover:opacity-100 transition-opacity">↗</span>
            </div>
          </SmartLink>
        ))}
      </div>
    </div>
  );
}

function HardwareContent({ t }) {
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return SETUP_HARDWARE;
    return SETUP_HARDWARE.filter((x) =>
      String(x.label || "").toLowerCase().includes(query)
    );
  }, [q]);

  return (
    <div className="flex flex-col">
      <div className="pb-3 border-b border-line">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label={t.hardwareSuchen}
          placeholder={t.hardwarePlatzhalter}
        />
      </div>
      <div className="pt-2 space-y-1">
        {filtered.map((item, idx) => (
          <SmartLink
            key={idx}
            href={item.href}
            className="flex items-center justify-between group px-3 py-3 rounded-lg hover:bg-white/5 transition-colors border border-transparent hover:border-white/10"
          >
            <span className="text-sm text-white/80 group-hover:text-white truncate pr-4">
              {item.label}
            </span>
            <span className="text-xs uppercase tracking-wider text-white/20 group-hover:text-accent-soft opacity-0 group-hover:opacity-100 transition-all shrink-0">
              {t.hardwareAnsehen}
            </span>
          </SmartLink>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-8 text-sm text-white/55">{t.keineHardware}</div>
        )}
      </div>
    </div>
  );
}

const bildQuelle = (p) => (typeof p === "string" ? p : p.src);

/**
 * Wechselnde Spielbilder im Kopf der Startseite: alle paar Sekunden das nächste Spiel, der Zettel nennt es, ein Klick
 * öffnet es. Hält an, solange der Zeiger darauf steht oder „Bewegung reduzieren“ in den Einstellungen der Website
 * gewählt ist (nicht die Vorgabe des Betriebssystems — der Wechsel ist Inhalt, kein Effekt).
 */
function HeldBilder({ lang, t, className = "" }) {
  const spiele = useMemo(() => showcaseLinksFuer(lang).filter((l) => l.category === "fun" && l.previews?.length), [lang]);
  const [i, setI] = useState(0);
  const [halt, setHalt] = useState(false);
  const n = spiele.length;
  useEffect(() => {
    if (halt || n < 2) return undefined;
    const uhr = setInterval(() => {
      if (document.documentElement.dataset.bewegung === "reduziert") return;
      setI((x) => (x + 1) % n);
    }, HELD_WECHSEL_MS);
    return () => clearInterval(uhr);
  }, [halt, n]);
  if (!n) return null;
  const jetzt = spiele[i % n];
  // Davor und danach bleiben im Baum: das alte blendet aus, das nächste ist schon geladen
  const sichtbar = [...new Map([spiele[(i - 1 + n) % n], jetzt, spiele[(i + 1) % n]].map((s) => [s.id, s])).values()];
  return (
    <Link to={jetzt.to} aria-label={t.heldBild(jetzt.label)} className={`group relative block ${className}`}
      onMouseEnter={() => setHalt(true)} onMouseLeave={() => setHalt(false)} onFocus={() => setHalt(true)} onBlur={() => setHalt(false)}>
      <span className="heldbild relative block aspect-[16/10] overflow-hidden rounded-lg bg-surface shadow-2xl shadow-black/50">
        {sichtbar.map((s) => (
          <img key={s.id} src={bildQuelle(s.previews[0])} alt="" draggable={false} className={s.id === jetzt.id ? "is-on" : ""} />
        ))}
      </span>
      <span className="absolute -bottom-4 left-5 -rotate-3 rounded-md bg-accent-2 px-3.5 py-2 text-base font-bold text-on-accent-2" aria-hidden="true">{jetzt.label}</span>
    </Link>
  );
}

function Featured({ t, lang }) {
  const gewaehlt = useBeliebt();
  const cards = useMemo(() => {
    const byId = Object.fromEntries(showcaseLinksFuer(lang).map((l) => [l.id, l]));
    return beliebteIds(gewaehlt, (id) => Boolean(byId[id])).map((id) => ({
      link: byId[id], title: t.featured[id]?.titel || byId[id].label, text: t.featured[id]?.text || byId[id].description,
    }));
  }, [t, lang, gewaehlt]);

  return (
    <section aria-labelledby="home-featured">
      <SectionHeading id="home-featured" title={t.beliebt} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {cards.map((c, i) => (
          <TileCard key={c.link.id} index={i} to={c.link.to} title={c.title} text={c.text} images={kartenBilder(c.link)} icon={c.link.icon}
            color={kartenFarbe(c.link.id)} hoverShow={Boolean(kartenFarbe(c.link.id))} />
        ))}
      </div>
    </section>
  );
}

// --- JETZT MITSPIELEN (Backend/mitspielen) ---

/** Hinweis ganz oben, solange ein Stream-Raum offen ist: offen → direkt in den Raum, Warteschlange → /mitspielen */
function MitspielenHinweis({ lang }) {
  const t = MITSPIELEN_TEXTE.dict(lang);
  const m = useMitspielen();
  if (!m.aktiv) return null;
  const ziel = m.modus === "offen" && m.url ? m.url : "/mitspielen";
  return (
    <Link to={ziel} className="group flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-accent/30 bg-accent/10 hover:bg-accent/15 px-4 py-3 transition-colors">
      {m.live && (
        <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white">
          <span className="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" /> {t.live}
        </span>
      )}
      <span className="flex items-center gap-2 flex-1 min-w-[12rem] text-sm text-white/85">
        <Gamepad2 size={16} className="text-accent-soft shrink-0" aria-hidden="true" />
        <span>{m.spielName ? t.hinweisSpielt(m.spielName) : t.hinweisRaum}{m.notiz ? ` ${m.notiz}` : ""}</span>
      </span>
      <span className="flex items-center gap-1.5 text-sm font-semibold text-accent-soft group-hover:text-white shrink-0">
        {m.modus === "offen" ? t.jetztMitspielen : t.hinweisAnstellen}
        <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
      </span>
    </Link>
  );
}

/** Ohne offenen Raum gar nichts (auch kein Abstand im Raster) */
function MitspielenHinweisRahmen({ lang }) {
  const m = useMitspielen();
  if (!m.aktiv) return null;
  return <div className="-mb-8 md:-mb-14"><MitspielenHinweis lang={lang} /></div>;
}

export default function Home() {
  const { lang } = useLanguage({ supported: STARTSEITE_TEXTE.langs });
  const t = STARTSEITE_TEXTE.dict(lang);
  const [searchParams, setSearchParams] = useSearchParams();
  const activeModal = searchParams.get("view"); // 'social', 'setup', oder null

  const openModal = (viewName) => {
    setSearchParams(prev => {
        const newParams = new URLSearchParams(prev);
        newParams.set("view", viewName);
        return newParams;
    });
  };

  const closeModal = () => {
    setSearchParams(prev => {
        const newParams = new URLSearchParams(prev);
        newParams.delete("view");
        return newParams;
    });
  };

  return (
    <Page width="wide" className="py-6 md:py-12">
      <SEO
        title={t.metaTitel}
        description={t.metaBeschreibung}
        path="/"
        lang={lang}
      />
      <div className="flex flex-col gap-14 md:gap-20">
        {/* „Jetzt mitspielen“ nur, solange ein Stream-Raum offen ist — sonst fehlt der Block samt Abstand */}
        <MitspielenHinweisRahmen lang={lang} />

        {/* Kopf: ein Satz in Ich-Form und zwei Wege, rechts ein großes Spielbild, das wechselt */}
        <header className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-12 lg:gap-14 items-center">
          <div className="min-w-0">
            <p className="mb-3 text-base font-semibold text-accent-2">{t.heroGruss}</p>
            <h1 className="font-display text-4xl md:text-5xl xl:text-[3.5rem] font-extrabold text-white tracking-tight leading-[1.04] text-balance">
              {t.heroTitel}
            </h1>
            <p className="mt-4 md:mt-5 text-base md:text-lg text-white/70 max-w-xl leading-relaxed">
              {t.heroText}
            </p>
            <div className="mt-7 md:mt-8 flex flex-wrap gap-3">
              <Button to="/fun" size="lg">{t.spieleEntdecken}</Button>
              <Button to="/tools" size="lg" variant="secondary">{t.toolsFuerStreamer}</Button>
            </div>
          </div>
          <HeldBilder lang={lang} t={t} className="w-full lg:rotate-[1.5deg] mb-4" />
        </header>

        <Featured t={t} lang={lang} />

        {/* Über mich: Social Media und Setup (öffnen die Fenster unten, ?view=social|setup) */}
        <section aria-labelledby="home-about">
          <SectionHeading id="home-about" title={t.mehrVon} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ABOUT.map((x) => (
              <button
                key={x.view}
                type="button"
                onClick={() => openModal(x.view)}
                className="group flex items-center gap-4 px-4 py-4 text-left rounded-lg border border-line hover:border-white/20 hover:bg-white/[0.03] transition-colors"
              >
                <x.icon size={19} className="shrink-0 text-white/55 group-hover:text-white/70 transition-colors" aria-hidden="true" />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold text-white">{t[x.title]}</span>
                  <span className="block text-xs text-white/55 mt-0.5">{t[x.text]}</span>
                </span>
                <ArrowRight size={16} className="text-white/20 group-hover:text-white/70 group-hover:translate-x-0.5 transition-all shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>

        {/* Modals prüfen auf den URL Parameter 'view' */}
        {activeModal === 'social' && (
            <InfoModal title={t.social} onClose={closeModal}>
                <SocialContent />
            </InfoModal>
        )}

        {activeModal === 'setup' && (
            <InfoModal title={t.setupDialog} onClose={closeModal}>
                <HardwareContent t={t} />
            </InfoModal>
        )}

      </div>
    </Page>
  );
}
