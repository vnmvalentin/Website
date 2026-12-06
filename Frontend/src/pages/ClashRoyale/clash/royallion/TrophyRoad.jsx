// Royallion — die Szene über den ganzen Bildschirm (Seite: clash/Royallion.jsx). Eine gewundene Trophäenstraße von 0 bis
// 500 Trophäen, an der die ersten 24 Arenen der Trophäenstraße abwechselnd links und rechts stehen (Stufen und Form der
// Straße: pfad.js). Die Antwort (Karte, oder eine Marke bei Arenen, Profis …) steht auf der Straße und klettert nach jeder Antwort um so viele Trophäen, wie die
// Antwort Punkte hat — eine gewöhnliche kaum, eine Champion-Antwort über mehrere Arenen. Den Himmel dahinter malt die
// Arena, in der die Karte gerade steht (ihr Bild groß und weichgezeichnet); er wechselt mit jeder neuen Arena.
// Nutzer-Rückmeldung Dez. 2026: „über den ganzen Screen und schöner“ wie Krillion/Minellion, statt eines Kastens.
//
// Die Karte bleibt auf fester Höhe im Fenster (--ry-anker), die Welt läuft unter ihr nach unten weg; seitlich folgt
// sie der Straße. Das Klettern schreibt je Bild nur transform/clip-path/Text direkt ins DOM; React rendert nur neu, wenn
// eine Arena dazukommt. Mit ausgeschalteten Animationen (CR-Einstellungen) springt die Karte sofort ans Ziel.
//
// Champion steht über Legendär (Rückmeldung: „legendär sieht besser aus, weil Regenbogen“): Legendär trägt den
// Regenbogenrahmen, Champion einen laufenden Goldrahmen, Lichtstrahlen dahinter, die Krone darüber und Glitzer.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import AntwortBild from './AntwortBild';
import { ARENAS } from '../../data/trophyArenas';
import { playSound } from '../../ui/sound';
import { floatText, shake, sparkBurst } from '../../ui/juice';
import { ARENA_STUFEN, MAX_TROPHAEEN, arenaIndex, arenaSeite, kletterMs, strassenX } from './pfad';
import { STUFEN } from './stufen';
import trophyImg from '../../../../assets/clashRoyale/ui/trophy.webp';
import kingImg from '../../../../assets/clashRoyale/ui/king_blue.webp';
import crownImg from '../../../../assets/clashRoyale/ui/crown.webp';
import towerImg from '../../../../assets/clashRoyale/ui/tower.webp';

const PX = 8; // Pixel je Trophäe
const UNTER = 340; // Straße unter 0 Trophäen (Start mit Turm)
const OBEN = 560; // Straße über 500 (Ziel mit Pokal)
const HOEHE = UNTER + MAX_TROPHAEEN * PX + OBEN;
const WELT_MAX = 760;
const SEITENTAFEL = 460; // Platz der Ergebnistafel rechts ab 1024 px Breite (.ry-ende in index.css: 440 px + Rand)
const BREIT = 1024;
const ARENEN = ARENA_STUFEN.map((min, i) => ({ min, name: ARENAS[i].name, icon: ARENAS[i].icon, seite: arenaSeite(i) }));
// Schwebender Staub im Himmel: feste Werte statt Zufall (gleich bei jedem Rendern, auch beim Vorrendern)
const STAUB = Array.from({ length: 18 }, (_, i) => ({
  x: (i * 37 + 11) % 100, dauer: 10 + ((i * 7) % 9), start: -((i * 1.9) % 14), groesse: 3 + (i % 3) * 1.5,
}));

const animAus = () => typeof document !== 'undefined' && document.documentElement.dataset.crAnim === 'off';
const sparsam = () => typeof document !== 'undefined' && document.documentElement.dataset.crAnim === 'lite';
const sanft = (k) => (k < 0.5 ? 4 * k * k * k : 1 - ((-2 * k + 2) ** 3) / 2);

/** Maße der Welt aus der Fensterbreite: Breite, Ausschlag der Straße, Größe von Straße, Arenen und Karte. */
function masse(breite) {
  const w = Math.max(300, Math.min(WELT_MAX, breite >= BREIT ? breite - SEITENTAFEL : breite));
  const klein = w < 560;
  const a = Math.round(Math.min(100, Math.max(42, w * 0.13)));
  const strasse = klein ? 50 : 64;
  const arena = klein ? 96 : w < 700 ? 132 : 152;
  const karte = klein ? 64 : 80;
  return { w, klein, a, strasse, arena, karte, versatz: a + strasse / 2 + (klein ? 6 : 14) + arena / 2 };
}

const yVon = (p) => HOEHE - UNTER - p * PX;

function strassenPfad(m) {
  const punkte = [];
  for (let p = -UNTER / PX; p <= MAX_TROPHAEEN + OBEN / PX; p += 2.5) {
    punkte.push(`${(m.w / 2 + strassenX(p, m.a)).toFixed(1)},${yVon(p).toFixed(1)}`);
  }
  return `M${punkte.join('L')}`;
}

/**
 * @param {number} stand          Trophäen jetzt (nach der letzten Antwort)
 * @param {string|number|null} zug  ändert sich mit jeder neuen Antwort → Klettern von der alten zur neuen Höhe
 * @param {{ art: string, id: string, name: string }|null} antwort  letzte Antwort (sonst der König)
 * @param {string|null} stufe     Stufe der letzten Antwort (Rahmen, Champion-Schmuck — erst nach der Landung sichtbar)
 * @param {boolean} ende          Ergebnistafel offen: Welt rückt beiseite (breit: nach links, schmal: nach oben)
 * @param {boolean} hoch          hohe Tafel unten (Start): am schmalen Bildschirm rückt die Welt nach oben
 * @param {number} unten          so viele Pixel deckt die Tafel unten ab (Klettern, Wertung): Die Welt rückt so weit
 *                                hoch, dass Karte und Trophäenzahl darüber frei bleiben (die Tafel ist mit langem Text
 *                                am Handy höher und verdeckte sonst die Zahl)
 * @param {(figur: HTMLElement) => void} [onAngekommen]  nach der Landung, mit der Karte als Ziel für Effekte
 */
export default function TrophyRoad({ stand, zug, antwort, stufe, lang, ende = false, hoch = false, unten = 0, onAngekommen }) {
  const wurzelRef = useRef(null);
  const weltRef = useRef(null);
  const goldRef = useRef(null);
  const markerRef = useRef(null);
  const figurRef = useRef(null);
  const zahlRef = useRef(null);
  const arenaRefs = useRef([]);
  const gezeigt = useRef(stand);
  const ersterZug = useRef(zug);
  const fertigRef = useRef(onAngekommen);
  const [groesse, setGroesse] = useState(() => (typeof window !== 'undefined'
    ? { b: window.innerWidth, h: window.innerHeight } : { b: 1280, h: 800 }));
  const [erreicht, setErreicht] = useState(() => arenaIndex(stand));
  const [himmel, setHimmel] = useState(() => ({ jetzt: arenaIndex(stand), vorher: null }));
  const [gezeigteStufe, setGezeigteStufe] = useState(stufe);
  useEffect(() => { fertigRef.current = onAngekommen; });

  const m = useMemo(() => masse(groesse.b), [groesse.b]);
  const mRef = useRef(m);
  mRef.current = m;
  const pfad = useMemo(() => strassenPfad(m), [m]);

  // Fenstergröße mitlesen (Straße, Arenen und Karte hängen an der Breite)
  useEffect(() => {
    const el = wurzelRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setGroesse((g) => (Math.abs(g.b - width) < 1 && Math.abs(g.h - height) < 1 ? g : { b: width, h: height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Neue Arena erreicht → der Himmel blendet zu ihrem Bild über
  useEffect(() => {
    setHimmel((h) => (h.jetzt === erreicht ? h : { jetzt: erreicht, vorher: h.jetzt }));
  }, [erreicht]);

  const setze = useCallback((p) => {
    const mm = mRef.current;
    if (weltRef.current) weltRef.current.style.transform = `translate3d(0, ${(p * PX).toFixed(1)}px, 0)`;
    // Gold nur zwischen 0 und p — das Stück unter 0 (Start am Turm) bleibt Stein
    if (goldRef.current) goldRef.current.style.clipPath = `inset(${yVon(Math.max(0, p)).toFixed(1)}px 0 ${UNTER}px 0)`;
    if (markerRef.current) markerRef.current.style.transform = `translate3d(${strassenX(p, mm.a).toFixed(1)}px, 0, 0)`;
    if (zahlRef.current) zahlRef.current.textContent = String(Math.round(Math.max(0, p)));
  }, []);

  // Erste Anzeige (auch nach Neuladen mitten im Tag) und nach jeder Größenänderung: ohne Klettern an den Stand
  useLayoutEffect(() => { setze(gezeigt.current); }, [setze, m]);

  useEffect(() => {
    if (zug === ersterZug.current) return undefined;
    const von = gezeigt.current;
    const bis = stand;
    let raf = 0;
    let warte = 0;
    setGezeigteStufe(null); // Rahmen und Schmuck erst nach der Landung — sonst verriete die Karte ihre Stufe vorher
    const ende = () => {
      gezeigt.current = bis;
      setze(bis);
      setErreicht(arenaIndex(bis));
      setGezeigteStufe(stufe);
      if (stufe === 'champion' && !animAus() && wurzelRef.current?.animate) {
        // Champion: die ganze Welt bebt einmal kurz
        wurzelRef.current.animate([{ scale: '1' }, { scale: '1.035' }, { scale: '1' }], { duration: 650, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' });
      }
      fertigRef.current?.(figurRef.current);
    };

    if (bis <= von) {
      // nichts gewonnen: die Karte rüttelt sich, bleibt aber stehen
      setze(von);
      shake(figurRef.current, { intensity: 7 });
      playSound('error');
      warte = setTimeout(ende, animAus() ? 0 : 520);
      return () => clearTimeout(warte);
    }
    if (animAus()) { ende(); return undefined; }

    const dauer = kletterMs(bis - von);
    const t0 = performance.now();
    let letzte = arenaIndex(von);
    let spur = 0;
    const bild = (jetzt) => {
      const k = Math.min(1, (jetzt - t0) / dauer);
      const p = von + (bis - von) * sanft(k);
      setze(p);
      // Funkenspur hinter der kletternden Karte (die sparsame Fassung lässt sie weg: jedes Teilchen ist ein Element)
      if (!sparsam() && jetzt - spur > 110 && k < 0.92) {
        spur = jetzt;
        sparkBurst(figurRef.current, { count: 3, spread: 36, size: 5, colors: ['#ffe27a', '#ffffff'] });
      }
      const a = arenaIndex(p);
      if (a > letzte) {
        for (let i = letzte + 1; i <= a; i++) {
          sparkBurst(arenaRefs.current[i], { count: 16, spread: 110 });
          floatText(arenaRefs.current[i], ARENEN[i].name, { size: 20, rise: 50, duration: 1200 });
        }
        playSound('count');
        letzte = a;
        setErreicht(a);
      }
      if (k < 1) { raf = requestAnimationFrame(bild); return; }
      playSound('land');
      warte = setTimeout(ende, 260);
    };
    raf = requestAnimationFrame(bild);
    // Abgebrochen (Seite verlassen; im Entwicklungsmodus läuft jeder Effekt zweimal): gezeigt bleibt beim alten Stand,
    // ein neuer Lauf klettert also wieder von dort
    return () => { cancelAnimationFrame(raf); clearTimeout(warte); };
  }, [zug]); // eslint-disable-line react-hooks/exhaustive-deps

  const st = STUFEN[gezeigteStufe];
  const champion = gezeigteStufe === 'champion';
  const breit = groesse.b >= BREIT;
  // Ergebnistafel offen: am breiten Bildschirm rückt die Welt nach links neben die Tafel, am schmalen nach oben über sie
  // (dort auch beim Start, dessen Tafel sonst den König verdeckte)
  // Die Starttafel ist auch am breiten Bildschirm hoch: dort ein Stück nach oben, damit der König darüber steht
  // Sonst: Tafel unten (unten px) — so weit hoch, dass die Karte samt Trophäenzahl darunter (+40 px) mit 10 px Luft
  // über der Tafel steht, höchstens 30 % (sonst ginge sie unter die Frage oben)
  const anker = groesse.h * (groesse.b >= 768 ? 0.44 : 0.42); // wie --ry-anker in index.css
  const fuerTafel = unten > 0 ? Math.min(groesse.h * 0.3, Math.max(0, unten + 10 + m.karte * 0.625 + 40 - anker)) : 0;
  const buehne = ende && breit
    ? `translate3d(${-SEITENTAFEL / 2}px, 0, 0)`
    : (ende || hoch) && !breit ? `translate3d(0, ${-Math.round(groesse.h * 0.3)}px, 0)`
      : hoch ? `translate3d(0, ${-Math.round(Math.min(170, groesse.h * 0.17))}px, 0)`
        : fuerTafel > 0 ? `translate3d(0, ${-Math.round(fuerTafel)}px, 0)` : 'none';
  const arenaJetzt = ARENEN[arenaIndex(stand)];

  return (
    <div ref={wurzelRef} className="ryw" role="img" aria-label={lang === 'en'
      ? `Trophy road: ${stand} of ${MAX_TROPHAEEN} trophies, ${arenaJetzt.name}`
      : `Trophäenstraße: ${stand} von ${MAX_TROPHAEEN} Trophäen, ${arenaJetzt.name}`}>
      {/* Himmel: das Bild der aktuellen Arena, groß und weich; die neue blendet über die alte */}
      <div className="ryw-himmel" aria-hidden="true">
        {himmel.vorher != null && (
          <div key={`v${himmel.vorher}`} className="ryw-hg" style={{ backgroundImage: `url(${ARENEN[himmel.vorher].icon})` }} />
        )}
        <div key={`j${himmel.jetzt}`} className="ryw-hg is-neu" style={{ backgroundImage: `url(${ARENEN[himmel.jetzt].icon})` }} />
        <div className="ryw-schleier" />
        <div className="ryw-staub">
          {STAUB.map((s, i) => (
            <span key={i} style={{ left: `${s.x}%`, width: s.groesse, height: s.groesse, animationDuration: `${s.dauer}s`, animationDelay: `${s.start}s` }} />
          ))}
        </div>
      </div>

      <div className="ryw-buehne" style={{ transform: buehne }}>
        <div ref={weltRef} className="ryw-welt" style={{ width: m.w, marginLeft: -m.w / 2, height: HOEHE, bottom: `calc(var(--ry-anker) - ${UNTER}px)` }}>
          <svg className="ryw-strasse" width={m.w} height={HOEHE} viewBox={`0 0 ${m.w} ${HOEHE}`} aria-hidden="true">
            <path d={pfad} className="s-schatten" strokeWidth={m.strasse + 18} />
            <path d={pfad} className="s-rand" strokeWidth={m.strasse + 10} />
            <path d={pfad} className="s-stein" strokeWidth={m.strasse} />
            <path d={pfad} className="s-licht" strokeWidth={m.strasse - 18} />
            <path d={pfad} className="s-noppen" strokeWidth={5} />
          </svg>
          {/* Der gegangene Weg in Gold — dieselbe Straße, oben abgeschnitten (clip-path schreibt setze()) */}
          <div ref={goldRef} className="ryw-gold" aria-hidden="true">
            <svg width={m.w} height={HOEHE} viewBox={`0 0 ${m.w} ${HOEHE}`}>
              <path d={pfad} className="g-schein" strokeWidth={m.strasse + 8} />
              <path d={pfad} className="g-gold" strokeWidth={m.strasse - 10} />
              <path d={pfad} className="g-licht" strokeWidth={m.strasse - 30} />
            </svg>
          </div>
          {ARENEN.map((a, i) => (
            <span key={`k${a.name}`} className={`ryw-kerbe ${i <= erreicht ? 'is-erreicht' : ''}`} aria-hidden="true"
              style={{ left: m.w / 2 + strassenX(a.min, m.a), bottom: UNTER + a.min * PX }} />
          ))}

          {/* Start: der Kronenturm unten an der Straße; Ziel: der Pokal über der letzten Arena */}
          <img src={towerImg} alt="" draggable={false} className="ryw-turm"
            style={{ left: m.w / 2 + strassenX(-1, m.a), bottom: UNTER - 26 * PX, width: m.klein ? 64 : 84 }} />
          <div className="ryw-ziel" style={{ left: m.w / 2 + strassenX(MAX_TROPHAEEN, m.a), bottom: UNTER + (MAX_TROPHAEEN + 34) * PX }}>
            <img src={trophyImg} alt="" draggable={false} />
            <span>{MAX_TROPHAEEN}</span>
          </div>

          {ARENEN.map((a, i) => (
            <div key={a.name}
              className={`ryw-arena ${i <= erreicht ? 'is-erreicht' : ''} ${i === erreicht + 1 ? 'is-naechste' : ''}`}
              style={{ left: m.w / 2 + a.seite * m.versatz - m.arena / 2, bottom: UNTER + a.min * PX - m.arena * 0.42, width: m.arena }}>
              <img ref={(el) => { arenaRefs.current[i] = el; }} src={a.icon} alt="" draggable={false} className="ryw-arena-bild" />
              <span className="ryw-schild">
                <span className="ryw-schild-name">{a.name}</span>
                <span className="ryw-schild-min"><img src={trophyImg} alt="" draggable={false} />{a.min}</span>
              </span>
            </div>
          ))}
        </div>

        <div ref={markerRef} className="ryw-marker">
          <div ref={figurRef} className={`ryw-figur ${champion ? 'is-champion' : ''}`} style={{ width: m.karte, '--ry': st?.farbe || '#ffd34d' }}>
            {champion && (
              <>
                <span className="ryw-strahlen" aria-hidden="true" />
                <img src={crownImg} alt="" draggable={false} className="ryw-krone" />
                <span className="ryw-glitzer g1" aria-hidden="true" />
                <span className="ryw-glitzer g2" aria-hidden="true" />
                <span className="ryw-glitzer g3" aria-hidden="true" />
              </>
            )}
            <span className="ryw-schatten" aria-hidden="true" />
            <span className={`ryw-karte ${st ? 'has-ring' : ''} ${st?.regenbogen ? 'is-regenbogen' : ''} ${champion ? 'is-gold' : ''}`}>
              {antwort?.id
                ? <AntwortBild art={antwort.art} id={antwort.id} name={antwort.name} eager mitName={antwort.art !== 'karte'} />
                : <img src={kingImg} alt="" draggable={false} className="ryw-koenig" />}
            </span>
            <span className="ryw-zahl">
              <img src={trophyImg} alt="" draggable={false} />
              {/* Zahl schreibt nur setze() (je Bild beim Klettern) — kein React-Text, sonst überschriebe der Neu-Render sie */}
              <span ref={zahlRef} className="tabular-nums" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
