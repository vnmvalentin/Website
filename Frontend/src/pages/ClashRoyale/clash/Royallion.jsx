// Royallion.jsx — /royallion: Tagesspiel „Nenne die seltenste Antwort“, ein eigenes Spiel über den ganzen Bildschirm
// (Nutzer-Rückmeldung Dez. 2026: eigene Seite statt Kachel unter „Daily Games“, volles Bild wie Krillion/Minellion).
// Fünf Fragen am Tag, für alle dieselben („Nenne eine Win-Condition“ …). Gewertet wird, wie selten die eigene Antwort
// unter allen Antworten ist: je seltener, desto mehr Trophäen, und desto höher klettert die Antwort die Trophäenstraße
// hinauf (royallion/TrophyRoad.jsx, die Szene hinter allem).
// Antworten sind meist Karten, aber nicht nur (Rückmeldung Dez. 2026: „komplett um CR“): Arenen, Profis, Creator …
// Die Art steht an der Frage (frage.art), die Liste zum Suchen kommt dann vom Server (stand.auswahl).
//
// Aufbau über der Szene: oben die eigene Leiste des Spiels, darunter mittig die Frage mit 25 Sekunden und dem Suchfeld
// (oben, damit die Handy-Tastatur es nicht verdeckt); unten die Tafel für Start und Wertung; am Ende die Ergebnistafel
// (breit rechts, schmal unten), die Welt rückt dafür beiseite.
// Was die anderen genannt haben, steht erst in der Auflösung nach der fünften Frage — nach jeder Frage verrieten die
// seltensten Karten sonst die beste Antwort für die nächste (Rückmeldung Dez. 2026, Server: aufloesung).
//
// Stand, Wertung und Bestenliste: Server (/api/clash/royallion, Backend clashRoyale/royallion/). Gäste spielen mit einer
// Zufalls-ID aus dem Browser, in die Bestenliste kommt nur, wer mit Twitch angemeldet ist. Serie und Teilen: pfad.js.
// Läuft in der Clash-Royale-Hülle (ui/CrShell.jsx: Schrift, Klänge, Einstellungen), aber unter eigener Adresse.
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Copy, CornerDownLeft } from 'lucide-react';
import SEO from '../../../components/SEO';
import { TwitchAuthContext } from '../../../components/TwitchAuthContext';
import LanguageSelect from '../components/LanguageSelect';
import { useCrPrefs } from '../ui/crPrefs';
import { CHIP } from './GameFrame';
import { useClashLang } from './clashI18n';
import { CrCheck, CrClose, CrReplay, CrSearch, CrSettings } from '../ui/CrIcons';
import { ALL_CARDS } from '../data/cards';
import { ARENAS } from '../data/trophyArenas';
import { playSound } from '../ui/sound';
import { bigBanner, confetti, flash, sparkBurst, stamp } from '../ui/juice';
import TrophyRoad from './royallion/TrophyRoad';
import { STUFEN, STUFEN_KURZ, STUFEN_TEXT, prozent } from './royallion/stufen';
import { MAX_TROPHAEEN, arenaIndex, merkeTag, serieVon, spielerId, tage, teilText } from './royallion/pfad';
import { erkenneAntwort } from './royallion/suche';
import AntwortBild from './royallion/AntwortBild';
import { antwortName, artVon } from './royallion/antworten';
import { TEXTE } from './royallion/texte';
import { todayBerlin } from './dailyRound';
import { bestaetige, melde } from '../../../utils/rueckfrage';
import trophyImg from '../../../assets/clashRoyale/ui/trophy.webp';

const API = '/api/clash/royallion';
const GEWERTET = ['common', 'rare', 'epic', 'legendary', 'champion'];
const REGENBOGEN = ['#4fe3ff', '#ff6ad5', '#ffd84a', '#7cff8a'];
const GOLD = ['#ffcc3d', '#ffe27a', '#fff1b0', '#ffffff', '#f2b423'];
const imVorrendern = () => typeof window !== 'undefined' && window.__vorrendern === true;
const datumText = (tag, lang) => {
  const [y, m, d] = String(tag).split('-');
  return lang === 'en' ? `${y}-${m}-${d}` : `${d}.${m}.${y}`;
};
const umriss = { textShadow: 'var(--cr-text-outline)' };

/**
 * Eingabefeld kurz wackeln lassen: is-falsch (passt nicht, rot) oder is-unbekannt (nicht erkannt, ohne Farbe). Die Klasse
 * geht nach fester Zeit wieder weg, nicht erst am Ende der Bewegung: Mit abgeschalteten Animationen gäbe es kein Ende,
 * und der rote Rand bliebe stehen.
 */
const wackelUhren = new WeakMap();
function wackeln(el, klasse = 'is-falsch') {
  if (!el) return;
  el.classList.remove('is-falsch', 'is-unbekannt');
  void el.offsetWidth; // Bewegung neu starten, auch beim zweiten Fehler direkt hintereinander
  el.classList.add(klasse);
  clearTimeout(wackelUhren.get(el));
  wackelUhren.set(el, setTimeout(() => el.classList.remove(klasse), 700));
}

/** Zeit bis Mitternacht in Berlin als „h:mm:ss“ (dann kommen neue Fragen). */
function bisMitternacht(jetzt = new Date()) {
  const teile = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(jetzt).map((p) => [p.type, Number(p.value)]));
  const rest = Math.max(0, 86400 - (teile.hour * 3600 + teile.minute * 60 + teile.second));
  const h = Math.floor(rest / 3600);
  const m = Math.floor((rest % 3600) / 60);
  const s = rest % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Ein Kästchen je Antwort in der Farbe ihrer Stufe (gezeichnet statt Emoji); Legendär im Regenbogen, Champion in Gold. */
function Stufenreihe({ stufen, klein = false, anzahl = 5 }) {
  return (
    <span className="inline-flex gap-1.5 align-middle" aria-hidden="true">
      {Array.from({ length: anzahl }, (_, i) => {
        const s = stufen?.[i];
        const st = s && GEWERTET.includes(s) ? STUFEN[s] : null;
        const klasse = st?.regenbogen ? 'is-regenbogen' : st?.gold ? 'is-gold' : '';
        const farbe = st ? st.farbe : s ? '#3a4458' : 'rgba(255, 255, 255, 0.14)';
        return <span key={i} className={`ry-kaestchen ${klasse} ${klein ? 'h-3 w-3 rounded-[3px]' : 'h-5 w-5 rounded-md'}`} style={{ background: farbe }} />;
      })}
    </span>
  );
}

function StufenChip({ stufe, lang, kurz = false }) {
  const st = STUFEN[stufe] || STUFEN.none;
  const text = kurz ? (STUFEN_KURZ[lang][stufe] || STUFEN_TEXT[lang][stufe]) : STUFEN_TEXT[lang][stufe];
  const klasse = st.regenbogen ? 'is-regenbogen' : st.gold ? 'is-champion' : '';
  return <span className={`ry-chip ${klasse}`} style={{ '--ry': st.farbe, '--ry-dunkel': st.dunkel }}>{text}</span>;
}

/** Kleine Karte (oder Marke) mit Anteil, für die Auflösung */
function MiniKarte({ e, art, auswahl, lang }) {
  const name = antwortName(art, e.id, auswahl, lang);
  return (
    <li className="flex flex-col items-center gap-1 min-w-0">
      <span className="w-11 aspect-[4/5]"><AntwortBild art={art} id={e.id} name={name} /></span>
      <span className="text-xs text-white/80 text-center leading-tight truncate max-w-full">{name}</span>
      <span className="text-xs font-semibold tabular-nums" style={{ color: STUFEN[e.stufe]?.farbe }}>{prozent(e.anteil)}</span>
      <span className="sr-only">{STUFEN_KURZ[lang][e.stufe]}</span>
    </li>
  );
}

export default function Royallion() {
  const { lang, t: tc, changeLang } = useClashLang();
  const t = TEXTE[lang] || TEXTE.de;
  const { openSettings } = useCrPrefs();
  const { user, login } = useContext(TwitchAuthContext);
  const id = useMemo(() => spielerId(), []);
  const q = lang === 'en' ? '?lang=en' : '';

  const [phase, setPhase] = useState('laden');
  const [stand, setStand] = useState(null);
  const [wertung, setWertung] = useState(null);
  const [zug, setZug] = useState(null);
  const [ladung, setLadung] = useState(0);
  const [hinweis, setHinweis] = useState('');
  const [offen, setOffen] = useState(undefined); // Antwort, deren Senden fehlschlug (null = Zeit abgelaufen)
  const [verlauf, setVerlauf] = useState(() => tage());
  const [query, setQuery] = useState('');
  const [rest, setRest] = useState(25);
  const [board, setBoard] = useState(null);
  const [boardDown, setBoardDown] = useState(false);
  const [copied, setCopied] = useState(false);
  const [uhr, setUhr] = useState(() => bisMitternacht());
  const [unten, setUnten] = useState(0);
  // Falsche Versuche bei der offenen Frage: Sie sperren die Frage nicht, die Zeit läuft weiter (wie bei Krillion)
  const [falsch, setFalsch] = useState([]);
  // Ende der Zeit für die offene Frage — fest ab dem Start der Frage, damit ein falscher Versuch die Uhr nicht neu startet
  const fristRef = useRef(0);
  const seiteRef = useRef(null);
  const tafelBeobachter = useRef(null);
  // Wie viel die Tafel beim Klettern und Werten unten abdeckt (Szene rückt darüber, TrophyRoad: unten). offsetTop statt
  // getBoundingClientRect: die Tafel fährt mit einer Verschiebung herein, die nicht mitzählen soll.
  const tafelRef = useCallback((el) => {
    tafelBeobachter.current?.disconnect();
    tafelBeobachter.current = null;
    if (!el) { setUnten(0); return; }
    const miss = () => { const p = el.offsetParent; if (p) setUnten(Math.max(0, p.clientHeight - el.offsetTop)); };
    miss();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(miss);
    ro.observe(el);
    tafelBeobachter.current = ro;
  }, []);
  const inputRef = useRef(null);
  const barRef = useRef(null);
  const weiterRef = useRef(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const laden = useCallback(async () => {
    if (imVorrendern()) return; // Vorrendern ohne Server: nur Erklärung und Szene
    setPhase('laden');
    try {
      const res = await fetch(`${API}/heute?id=${encodeURIComponent(id)}`, { credentials: 'include' });
      const json = await res.json().catch(() => null);
      if (!json?.ok) throw new Error(json?.key || 'apiDown');
      setStand(json);
      setVerlauf(merkeTag(json));
      setZug(null);
      setWertung(null);
      setOffen(undefined);
      setLadung((n) => n + 1);
      setPhase(json.fertig ? 'fertig' : 'bereit');
    } catch {
      setPhase('fehler');
    }
  }, [id]);
  useEffect(() => { laden(); }, [laden]);

  // Nur der Betreiber (stand.admin): die eigene Runde von heute zurücknehmen und neu spielen — zum Testen der Fragen
  const neueRunde = useCallback(async () => {
    const ok = await bestaetige({ text: t.neueRundeFrage, ja: t.neueRundeJa, gefaehrlich: true });
    if (!ok) return;
    try {
      const res = await fetch(`${API}/neu`, {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}',
      });
      const json = await res.json().catch(() => null);
      if (!json?.ok) throw new Error(json?.key || 'apiDown');
      setBoard(null);
      setHinweis('');
      await laden();
    } catch {
      melde(t.neueRundeFehler, 'fehler');
    }
  }, [t, laden]);

  const nr = stand ? Math.min(stand.antworten.length, stand.anzahl - 1) : 0;
  const aktNr = (phase === 'klettern' || phase === 'wertung') && wertung ? wertung.nr : nr;
  const frage = stand?.fragen?.[aktNr];
  const aktArt = frage?.art || 'karte';
  // Alle möglichen Antworten der Frage (Karten kennt der Browser, den Rest schickt der Server) — nur zum Erkennen der
  // Eingabe, nie als Liste gezeigt
  const moeglich = aktArt === 'karte' ? ALL_CARDS : stand?.auswahl?.[aktArt] || [];

  const senden = useCallback(async (karte) => {
    if (!stand) return;
    const welche = stand.antworten.length;
    setPhase('senden');
    setHinweis('');
    try {
      const res = await fetch(`${API}/antwort`, {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, tag: stand.tag, nr: welche, karte }),
      });
      const json = await res.json().catch(() => null);
      if (json?.ok && json.falsch) {
        // Passt nicht: anzeigen und weiter raten lassen, nichts wurde gespeichert
        setFalsch((f) => (f.includes(karte) ? f : [...f, karte]));
        setOffen(undefined);
        playSound('error');
        wackeln(inputRef.current);
        setPhase('frage');
        return;
      }
      if (json?.ok) {
        setStand((s) => ({ ...s, ...json, angemeldet: s?.angemeldet }));
        setVerlauf(merkeTag(json));
        setWertung(json);
        setOffen(undefined);
        setZug(`${json.tag}:${json.nr}`);
        setPhase('klettern');
        return;
      }
      if (json?.key === 'neuerTag' || json?.key === 'reihenfolge') {
        if (json.key === 'neuerTag') setHinweis(t.neuerTag);
        laden();
        return;
      }
      setHinweis(res.status === 429 ? t.zuSchnell : t.fehler);
    } catch {
      setHinweis(t.fehler);
    }
    setOffen(karte);
    setPhase('sendefehler');
  }, [stand, id, laden, t]);
  const sendenRef = useRef(senden);
  sendenRef.current = senden;

  const starten = () => {
    setQuery('');
    setHinweis('');
    setFalsch([]);
    fristRef.current = performance.now() + (stand?.sekunden || 25) * 1000;
    setPhase('frage');
    playSound('start');
  };

  // 25 Sekunden je Frage: die Leiste läuft per Bild-Schleife ab, die Sekunden daneben zählen mit, die letzten fünf
  // ticken. Läuft die Zeit ab, geht „keine Antwort“ an den Server. Nach einem falschen Versuch läuft dieselbe Frist
  // weiter (fristRef, gesetzt beim Start der Frage).
  useEffect(() => {
    if (phase !== 'frage' || !stand) return undefined;
    const dauer = (stand.sekunden || 25) * 1000;
    if (!fristRef.current) fristRef.current = performance.now() + dauer;
    const frist = fristRef.current;
    let letzte = Math.ceil(Math.max(0, frist - performance.now()) / 1000);
    setRest(letzte);
    let raf = 0;
    const bild = (jetzt) => {
      const ms = Math.max(0, frist - jetzt);
      if (barRef.current) barRef.current.style.transform = `scaleX(${(ms / dauer).toFixed(4)})`;
      const s = Math.ceil(ms / 1000);
      if (s !== letzte) {
        letzte = s;
        setRest(s);
        if (s > 0 && s <= 5) playSound('tick');
      }
      if (ms <= 0) {
        if (phaseRef.current === 'frage') sendenRef.current(null);
        return;
      }
      raf = requestAnimationFrame(bild);
    };
    raf = requestAnimationFrame(bild);
    const fokus = setTimeout(() => inputRef.current?.focus(), 60);
    return () => { cancelAnimationFrame(raf); clearTimeout(fokus); };
  }, [phase, stand?.tag, nr]); // eslint-disable-line react-hooks/exhaustive-deps

  // Enter oder Knopf: die getippte Antwort erkennen (royallion/suche.js) und schicken. Nicht erkannt oder mehrdeutig
  // kostet nichts: Der Text bleibt stehen, damit man die Schreibweise verbessern kann.
  const abschicken = (e) => {
    e?.preventDefault();
    if (phaseRef.current !== 'frage') return;
    const r = erkenneAntwort(query, moeglich);
    if (!r) return;
    if (!r.id) {
      setHinweis(r.mehrdeutig ? t.mehrdeutig : t.unbekannt(query.trim()));
      playSound('tap');
      wackeln(inputRef.current, 'is-unbekannt');
      return;
    }
    setQuery('');
    if (falsch.includes(r.id)) {
      // Schon als falsch erkannt: nicht nochmal schicken
      setHinweis(t.schonVersucht(antwortName(aktArt, r.id, stand?.auswahl, lang)));
      playSound('error');
      wackeln(inputRef.current);
      return;
    }
    playSound('pick');
    senden(r.id);
  };

  // Gelandet: je seltener, desto größer der Auftritt. Gewöhnlich bis Episch ein Stempel, Legendär dazu Regenbogen-Funken
  // und etwas Konfetti, Champion klar darüber: Goldblitz übers Bild, großes Banner, Goldregen (Rückmeldung Dez. 2026:
  // Champion wirkte schlichter als Legendär).
  const angekommen = useCallback((figur) => {
    setPhase('wertung');
    const erg = wertung?.ergebnis;
    const st = erg?.stufe;
    if (st && GEWERTET.includes(st)) {
      if (st === 'champion') {
        flash(seiteRef.current, { color: '#ffd34d', duration: 700 });
        bigBanner('CHAMPION!', { color: '#ffd34d', sub: `+${erg.punkte}`, duration: 2100 });
        sparkBurst(figur, { colors: GOLD, count: 42, spread: 220, size: 9 });
        confetti({ colors: GOLD, count: 130 });
        playSound('win');
        setTimeout(() => playSound('magic'), 260);
      } else if (st === 'legendary') {
        stamp(figur, STUFEN_KURZ[lang][st], { color: '#4fe3ff' });
        sparkBurst(figur, { colors: REGENBOGEN, count: 26, spread: 150 });
        confetti({ colors: REGENBOGEN, count: 36 });
        playSound('win');
      } else {
        stamp(figur, STUFEN_KURZ[lang][st] || '', { color: STUFEN[st].farbe });
        playSound('stamp');
      }
    }
    setTimeout(() => weiterRef.current?.focus(), 80);
  }, [wertung, lang]);

  const weiter = () => {
    if (stand?.fertig) { setPhase('fertig'); playSound('open'); return; }
    starten();
  };

  // Ergebnis: Uhr bis zu den neuen Fragen, Bestenliste
  useEffect(() => {
    if (phase !== 'fertig') return undefined;
    const iv = setInterval(() => setUhr(bisMitternacht()), 1000);
    return () => clearInterval(iv);
  }, [phase]);
  const ladeBoard = useCallback(async () => {
    if (!stand?.tag) return;
    try {
      const res = await fetch(`${API}/board?tag=${stand.tag}`, { credentials: 'include' });
      const json = await res.json().catch(() => null);
      if (json?.ok) { setBoard(json); setBoardDown(false); } else if (json) setBoardDown(true);
    } catch { /* keine Antwort: still */ }
  }, [stand?.tag]);
  useEffect(() => { if (phase === 'fertig') ladeBoard(); }, [phase, ladeBoard]);

  const gesamt = stand?.gesamt || 0;
  const arena = ARENAS[arenaIndex(gesamt)];
  const serie = stand ? serieVon(verlauf, stand.tag) : { aktuell: 0, beste: 0 };
  const stufen = stand?.antworten?.map((a) => a.stufe) || [];
  const letzte = stand?.antworten?.[stand.antworten.length - 1];

  const teilen = async () => {
    const text = teilText({
      tag: stand.tag, stufen, gesamt, arena: arena?.name, serie: serie.aktuell, lang, url: `vnmvalentin.de/royallion${q}`,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* Zwischenablage gesperrt */ }
  };

  const erg = wertung?.ergebnis;
  const ergArt = wertung ? artVon(stand, wertung.nr) : 'karte';
  const ergName = erg?.karte ? antwortName(ergArt, erg.karte, stand?.auswahl, lang) : '';
  const imSpiel = phase === 'frage' || phase === 'senden' || phase === 'sendefehler' || phase === 'klettern' || phase === 'wertung';
  const fertig = phase === 'fertig' && stand;

  return (
    <div ref={seiteRef} className={`ry-seite ${fertig ? 'is-fertig' : ''}`}>
      <SEO title={lang === 'en' ? 'Royallion — name the rarest Clash Royale answer' : 'Royallion — nenne die seltenste Antwort rund um Clash Royale'}
        description={tc.royallionSeo} path="/royallion" lang={lang} search={q}
        alternates={[{ hrefLang: 'de', search: '' }, { hrefLang: 'en', search: '?lang=en' }, { hrefLang: 'x-default', search: '' }]} />

      <TrophyRoad key={ladung} stand={gesamt} zug={zug} stufe={letzte?.stufe || null}
        antwort={letzte?.karte ? { art: artVon(stand, letzte.nr), id: letzte.karte, name: antwortName(artVon(stand, letzte.nr), letzte.karte, stand?.auswahl, lang) } : null}
        lang={lang} ende={!!fertig} hoch={phase === 'laden' || phase === 'bereit' || phase === 'fehler'} unten={unten} onAngekommen={angekommen} />

      {/* Eigene Leiste des Spiels: zurück zur Clash-Royale-Übersicht, Name, Trophäen des Tages, Sprache, Einstellungen */}
      <header className="ry-leiste">
        <Link to={`/clash-menue${q}`} className={`${CHIP} px-3.5`}>
          <ArrowLeft size={16} />
          <span className="hidden sm:inline">{t.zurueck}</span>
        </Link>
        <h1 className="ry-logo">
          <img src={trophyImg} alt="" draggable={false} />
          <span>{tc.royallionTitle}</span>
        </h1>
        <div className="flex-1" />
        <span className={`${CHIP} px-3 hidden sm:flex tabular-nums`} title={t.trophaeenTitel}>
          <img src={trophyImg} alt="" draggable={false} className="h-5 w-5" />
          <span>{gesamt}<span className="text-white/55">/{MAX_TROPHAEEN}</span></span>
        </span>
        <LanguageSelect lang={lang} onChange={changeLang} languages={['de', 'en']} />
        <button type="button" onClick={openSettings} className={`${CHIP} w-11 justify-center`} title={tc.settings} aria-label={tc.settings}>
          <CrSettings size={24} />
        </button>
      </header>

      {/* Oben mittig: die Frage, die Zeit und das Suchfeld */}
      {!fertig && (
        <div className="ry-oben">
          <section className="ry-frage" aria-live="polite">
            {imSpiel && frage ? (
              <div key={`${stand.tag}-${aktNr}`} className="ry-prompt-in">
                <p className="cr-eyebrow text-center">{t.frageVon(aktNr + 1, stand.anzahl)}</p>
                <h2 className="ry-frage-text">{frage.text[lang] || frage.text.de}</h2>
              </div>
            ) : (
              <div>
                <p className="cr-eyebrow text-center">{t.tagesspiel(datumText(stand?.tag || todayBerlin(), lang))}</p>
                <h2 className="ry-frage-text">{t.startTitel}</h2>
              </div>
            )}
            {/* Auch beim Prüfen eines Versuchs stehen lassen (steht dann kurz still), sonst springt das Suchfeld */}
            {(phase === 'frage' || phase === 'senden') && (
              <div className="mt-3 flex items-center gap-3">
                <span className="ry-zeit"><span ref={barRef} className={`ry-zeit-bar ${rest <= 5 ? 'is-knapp' : ''}`} /></span>
                <span className={`font-cr text-lg tabular-nums w-12 text-right ${rest <= 5 ? 'text-[#ff6b6d]' : 'text-white'}`}>{t.sekunden(rest)}</span>
              </div>
            )}
          </section>

          {(phase === 'frage' || phase === 'senden' || phase === 'sendefehler') && (
            <section className="ry-suche">
              {/* Keine Vorschlagsliste: Antworten aus dem Gedächtnis (Nutzer-Rückmeldung Dez. 2026), Enter oder Knopf schickt ab */}
              <form className="relative" onSubmit={abschicken}>
                {/* z-10: beim Wackeln liegt das Feld sonst über der Lupe */}
                <CrSearch size={20} className="absolute left-3 top-1/2 -translate-y-1/2 z-10 pointer-events-none" />
                {/* Beim Prüfen nur schreibgeschützt statt gesperrt: Das Feld behält den Fokus, auf dem Handy bleibt die
                    Tastatur offen, falls die Antwort nicht passt und weitergeraten wird. Ohne Autokorrektur — die Handy-
                    Tastatur soll Namen nicht „verbessern“. */}
                <input ref={inputRef} value={query} readOnly={phase !== 'frage'} disabled={phase === 'sendefehler'}
                  onChange={(e) => { setQuery(e.target.value); if (hinweis) setHinweis(''); }}
                  placeholder={t.suche(aktArt)} aria-label={t.suche(aktArt)} className="crq-input ry-eingabe"
                  autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send" />
                {/* onMouseDown verhindert, dass der Knopf den Fokus nimmt (Handy-Tastatur bliebe sonst nicht offen) */}
                <button type="submit" disabled={phase !== 'frage' || !query.trim()} aria-label={t.abschicken} title={t.abschicken}
                  className="ry-abschicken" onMouseDown={(e) => e.preventDefault()}>
                  <CornerDownLeft size={20} aria-hidden="true" />
                </button>
              </form>
              {/* Falsche Versuche bei dieser Frage: sperren nichts, nur zur Übersicht (wie bei Krillion) */}
              {(phase === 'frage' || phase === 'senden') && falsch.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5" role="status">
                  <span className="text-xs text-white/75" style={umriss}>{t.passtNichtListe}</span>
                  {falsch.map((k) => (
                    <span key={k} className="crq-wrong ry-falsch-neu"><CrClose size={12} />{antwortName(aktArt, k, stand?.auswahl, lang)}</span>
                  ))}
                </div>
              )}
              {phase === 'frage' && !query && !falsch.length && <p className="text-xs text-white/65 mt-2 text-center" style={umriss}>{t.suchHilfe(aktArt)}</p>}
              {phase === 'senden' && !falsch.length && <p className="text-sm text-white/85 mt-2 text-center" style={umriss}>{t.sende}</p>}
              {phase === 'sendefehler' && (
                <div className="mt-2 flex justify-center">
                  <button type="button" onClick={() => senden(offen ?? null)} className="cr-arcade-btn cr-arcade-btn--sm cr-arcade-btn--blue">
                    <CrReplay size={16} /> {t.nochmal}
                  </button>
                </div>
              )}
            </section>
          )}
          {hinweis && <p className="text-center text-sm text-[#ffd65c] mt-2" role="status" style={umriss}>{hinweis}</p>}
        </div>
      )}

      {/* Unten: Start, „Wie selten?“ beim Klettern, Wertung */}
      {(phase === 'laden' || phase === 'bereit' || phase === 'fehler') && (
        <section className="ry-dock cr-arcade-panel">
          <p className="text-sm text-white/85">{t.intro}</p>
          <p className="cr-eyebrow mt-3 mb-2">{t.introStufen}</p>
          <ul className="flex flex-wrap gap-2">
            {GEWERTET.map((s) => (
              <li key={s} className="flex items-center gap-1.5">
                <StufenChip stufe={s} lang={lang} kurz />
                <span className="font-cr text-base text-white tabular-nums flex items-center gap-0.5">
                  <img src={trophyImg} alt="" className="h-4 w-4" draggable={false} />{STUFEN[s].punkte}
                </span>
              </li>
            ))}
          </ul>
          {!user && <p className="text-xs text-white/60 mt-3">{t.introLogin}</p>}
          {phase === 'fehler' ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <p className="text-sm text-[#ff9b9b]">{t.fehler}</p>
              <button type="button" onClick={laden} className="cr-arcade-btn cr-arcade-btn--sm cr-arcade-btn--blue">
                <CrReplay size={16} /> {t.nochmal}
              </button>
            </div>
          ) : (
            <button type="button" onClick={starten} disabled={phase !== 'bereit'}
              className="cr-arcade-btn cr-arcade-btn--green w-full justify-center mt-4 disabled:opacity-50">
              {stand?.antworten?.length ? t.weiterMit(stand.antworten.length + 1) : t.los}
            </button>
          )}
          {stand?.admin && phase === 'bereit' && stand.antworten.length > 0 && (
            <button type="button" onClick={neueRunde} className="cr-arcade-btn cr-arcade-btn--sm cr-arcade-btn--blue w-full justify-center mt-2">
              <CrReplay size={16} /> {t.neueRunde}
            </button>
          )}
        </section>
      )}

      {phase === 'klettern' && erg && (
        <section ref={tafelRef} className="ry-dock ry-dock--knapp cr-arcade-panel flex items-center gap-4">
          {erg.karte && <span className="w-14 aspect-[4/5] shrink-0"><AntwortBild art={ergArt} id={erg.karte} name={ergName} eager /></span>}
          <div className="min-w-0">
            {erg.karte && <p className="font-cr text-xl text-white" style={umriss}>{ergName}</p>}
            <p className="text-sm text-white/75">{erg.stufe === 'none' ? t.zeitUm : t.klettert}</p>
          </div>
        </section>
      )}

      {phase === 'wertung' && erg && wertung && (
        <section ref={tafelRef} className={`ry-dock cr-arcade-panel ry-wertung-in ${erg.stufe === 'champion' ? 'is-champion' : ''}`}>
          <div className="flex items-center gap-4">
            {erg.karte && <span className="w-14 aspect-[4/5] shrink-0"><AntwortBild art={ergArt} id={erg.karte} name={ergName} eager /></span>}
            <div className="min-w-0 flex-1">
              {erg.karte && <p className="font-cr text-xl text-white leading-tight" style={umriss}>{ergName}</p>}
              <div className="mt-1.5"><StufenChip stufe={erg.stufe} lang={lang} /></div>
            </div>
            <div className="text-right shrink-0">
              <p className="font-cr text-3xl text-white tabular-nums leading-none" style={{ textShadow: 'var(--cr-text-outline-thick)' }}>+{erg.punkte}</p>
              <p className="text-xs text-white/60 mt-1 flex items-center justify-end gap-1"><img src={trophyImg} alt="" className="h-3.5 w-3.5" draggable={false} />{gesamt}/{MAX_TROPHAEEN}</p>
            </div>
          </div>
          {erg.stufe === 'invalid' && <p className="text-sm text-white/80 mt-3">{t.passtNicht}</p>}
          {erg.stufe === 'none' && <p className="text-sm text-white/80 mt-3">{t.keine}</p>}
          {erg.anteil != null && <p className="text-sm text-white/85 mt-3">{t.anteil(prozent(erg.anteil))}</p>}
          <p className="text-xs text-white/55 mt-2">{wertung.schaetzung ? t.schaetzung(ergArt) : t.echt(wertung.echt)} {!stand?.fertig && t.spaeter}</p>
          <button ref={weiterRef} type="button" onClick={weiter} className="cr-arcade-btn cr-arcade-btn--green w-full justify-center mt-4">
            {stand?.fertig ? t.zumErgebnis : t.naechsteFrage}
          </button>
        </section>
      )}

      {/* Ergebnistafel: Summe, Arena, Serie, Teilen — die Auflösung aller fünf Fragen — Bestenliste */}
      {fertig && (
        <aside className="ry-ende custom-scrollbar" aria-label={t.fertigTitel}>
          <section className="ry-ende-kopf">
            <p className="cr-eyebrow">{t.tagesspiel(datumText(stand.tag, lang))}</p>
            <h2 className="font-cr text-3xl text-white leading-tight" style={{ textShadow: 'var(--cr-text-outline-thick)' }}>{t.fertigTitel}</h2>
            <div className="flex items-end justify-between gap-4 mt-3">
              <div>
                <p className="cr-eyebrow">{t.gesamt}</p>
                <p className="font-cr text-5xl leading-none text-white tabular-nums mt-1" style={{ textShadow: 'var(--cr-text-outline-thick)' }}>
                  {gesamt}<span className="text-2xl text-white/60"> / {MAX_TROPHAEEN}</span>
                </p>
              </div>
              {arena && (
                <div className="flex flex-col items-center text-center shrink-0 max-w-[8.5rem]">
                  <img src={arena.icon} alt="" className="h-16 w-16 object-contain" draggable={false} />
                  <span className="text-xs text-white/60">{t.arena}</span>
                  <span className="font-cr text-sm text-white leading-tight" style={umriss}>{arena.name}</span>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-white/10">
              <Stufenreihe stufen={stufen} anzahl={stand.anzahl} />
              <button type="button" onClick={teilen} className="cr-arcade-btn cr-arcade-btn--sm cr-arcade-btn--blue">
                {copied ? <CrCheck size={16} /> : <Copy size={16} />} {copied ? t.kopiert : t.teilen}
              </button>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mt-3">
              <p className="font-cr text-lg text-white" style={umriss}>{t.serie(serie.aktuell)}</p>
              <p className="text-xs text-white/55">{t.serieBeste(serie.beste)}</p>
            </div>
            <p className="text-sm text-white/70 mt-2 tabular-nums">{t.neueFragen(uhr)}</p>
            {stand.admin && (
              <button type="button" onClick={neueRunde} className="cr-arcade-btn cr-arcade-btn--sm cr-arcade-btn--blue mt-3">
                <CrReplay size={16} /> {t.neueRunde}
              </button>
            )}
          </section>

          <section className="ry-ende-teil">
            <h2 className="font-cr text-xl text-white mb-1" style={umriss}>{t.aufloesung}</h2>
            <ol className="flex flex-col divide-y divide-white/10">
              {stand.antworten.map((a) => {
                const f = stand.fragen[a.nr];
                const art = artVon(stand, a.nr);
                const l = stand.aufloesung?.find((x) => x.nr === a.nr);
                return (
                  <li key={a.nr} className="py-3">
                    <p className="text-xs text-white/55">{t.frageNr(a.nr + 1)}</p>
                    <p className="text-sm font-semibold text-white leading-snug">{f?.text[lang] || f?.text.de}</p>
                    <div className="flex items-center gap-3 mt-2 rounded-xl bg-black/25 px-2.5 py-2">
                      <span className="w-9 aspect-[4/5] shrink-0">{a.karte ? <AntwortBild art={art} id={a.karte} name={antwortName(art, a.karte, stand.auswahl, lang)} /> : null}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs text-white/55">{t.deineAntwort}</span>
                        <span className="block text-sm font-semibold text-white truncate">{a.karte ? antwortName(art, a.karte, stand.auswahl, lang) : '—'}</span>
                      </span>
                      <span className="flex flex-col items-end gap-1 shrink-0">
                        <StufenChip stufe={a.stufe} lang={lang} kurz />
                        <span className="font-cr text-base text-white tabular-nums">+{a.punkte}{a.anteil != null ? <span className="text-xs text-white/55 font-sans"> · {prozent(a.anteil)}</span> : null}</span>
                      </span>
                    </div>
                    {l && (
                      <div className="grid grid-cols-2 gap-3 mt-3">
                        <div className="min-w-0">
                          <p className="cr-eyebrow mb-1.5">{t.amHaeufigsten}</p>
                          <ul className="grid grid-cols-3 gap-1.5">{l.haeufig.map((e) => <MiniKarte key={e.id} e={e} art={art} auswahl={stand.auswahl} lang={lang} />)}</ul>
                        </div>
                        <div className="min-w-0">
                          <p className="cr-eyebrow mb-1.5">{t.amSeltensten}</p>
                          {l.selten.length
                            ? <ul className="grid grid-cols-3 gap-1.5">{l.selten.map((e) => <MiniKarte key={e.id} e={e} art={art} auswahl={stand.auswahl} lang={lang} />)}</ul>
                            : <p className="text-xs text-white/55">{t.keineAntworten}</p>}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
            {stand.aufloesung?.length > 0 && <p className="text-xs text-white/50 mt-1">{t.nurGenannt}</p>}
          </section>

          <section className="ry-ende-teil">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h2 className="font-cr text-xl text-white" style={umriss}>{t.bestenliste}</h2>
              {board && <span className="text-xs text-white/55">{t.spieler(board.spieler)}</span>}
            </div>
            {!user && (
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3 rounded-xl bg-black/25 px-3 py-2.5">
                <span className="text-sm text-white/75">{t.login}</span>
                <button type="button" onClick={login} className="cr-arcade-btn cr-arcade-btn--sm cr-arcade-btn--blue">{t.loginKnopf}</button>
              </div>
            )}
            {boardDown ? <p className="text-sm text-white/55">{t.nichtErreichbar}</p>
              : !board ? null
                : !board.top.length ? <p className="text-sm text-white/55">{t.leer}</p>
                  : (
                    <ol className="flex flex-col divide-y divide-white/10">
                      {board.top.map((e) => {
                        const meins = board.me && e.rang === board.me.rang && e.name === board.me.name;
                        return (
                          <li key={`${e.rang}-${e.name}`} className={`grid grid-cols-[2rem_minmax(0,1fr)_auto_3rem] items-center gap-2 py-2 ${meins ? 'text-[#ffd65c]' : 'text-white'}`}>
                            <span className="font-cr text-base tabular-nums text-white/70">{e.rang}</span>
                            <span className="truncate font-semibold text-sm">{e.name}{meins ? ` · ${t.du}` : ''}</span>
                            <Stufenreihe stufen={e.stufen} klein />
                            <span className="font-cr text-lg text-right tabular-nums">{e.punkte}</span>
                          </li>
                        );
                      })}
                    </ol>
                  )}
            {board?.me && !board.top.some((e) => e.rang === board.me.rang && e.name === board.me.name) && (
              <p className="text-sm text-[#ffd65c] mt-3">{t.platz(board.me.rang)} · {board.me.punkte}</p>
            )}
            <p className="text-xs text-white/45 mt-3">{t.nurLogin}</p>
          </section>
          <p className="text-[12px] leading-snug text-white/45 px-1 pb-1">{tc.notAffiliated} <a href="https://supercell.com/en/fan-content-policy/" target="_blank" rel="noopener noreferrer" className="underline">{tc.fanPolicy}</a>.</p>
        </aside>
      )}
    </div>
  );
}
