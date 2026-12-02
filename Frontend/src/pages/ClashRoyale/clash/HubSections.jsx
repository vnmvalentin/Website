// HubSections.jsx — die Leiste „Mehr Clash Royale": kleine Knöpfe zu Stats, Minigames, Daily Games, Nuzlocke,
// Win Tracker und Viewer Games. Sie steht auf allen Clash-Royale-Seiten und verbindet sie miteinander: unter den Stats
// (scout/ScoutHomePage.jsx und am Fuß jeder Stats-Seite, scout/ScoutFrame.jsx), im Menü der Minigames (hub/HubScreen.jsx),
// in der Account-Ansicht von Win Tracker und Nuzlocke und unter Daily Games und Viewer Games (GameFrame.jsx).
// Die Seite, auf der man gerade ist, fehlt in der Leiste (current).
// Bis 20.11.2026 standen hier drei Reiter mit großen Kacheln; die Kartenrätsel haben seitdem ihre eigene Seite
// (/clash/daily, DailyGamesPage.jsx).
import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { berlinDay } from './quizData';
import { DAILY_GAMES, doneCount, syncDaily } from './dailyRound';
import kingImg from '../../../assets/clashRoyale/ui/king_blue.webp';
import crownImg from '../../../assets/clashRoyale/ui/crown.webp';
import skullImg from '../../../assets/clashRoyale/modes/sudden_death.webp';
import trophyImg from '../../../assets/clashRoyale/ui/trophy.webp';
import tvImg from '../../../assets/clashRoyale/ui/tv.webp';
import scrollImg from '../../../assets/clashRoyale/ui/icon_daily_task_scroll_opened.webp';

// Die Namen der Bereiche sind Eigennamen und in jeder Sprache gleich — nur die Überschrift wird übersetzt. Eigene
// kleine Tabelle statt clashI18n: die Leiste steht auch auf Seiten mit anderer Sprachverwaltung (Minigames mit
// Spanisch, Win Tracker mit der Sprache aus den Einstellungen).
const TITLE = { de: 'Mehr Clash Royale', en: 'More Clash Royale', es: 'Más Clash Royale' };

const LINKS = [
  { id: 'stats', to: '/clash', img: kingImg, label: 'Stats' },
  { id: 'minigames', to: '/clash-royale', img: crownImg, label: 'Minigames' },
  { id: 'daily', to: '/clash/daily', img: scrollImg, label: 'Daily Games' },
  { id: 'nuzlocke', to: '/nuzlocke', img: skullImg, label: 'Nuzlocke' },
  { id: 'win-tracker', to: '/clash-royale/win-tracker', img: trophyImg, label: 'Win Tracker' },
  { id: 'viewer-games', to: '/clash/viewer-games', img: tvImg, label: 'Viewer Games' },
];

/**
 * @param {'stats'|'minigames'|'daily'|'nuzlocke'|'win-tracker'|'viewer-games'} current  Bereich der Seite, auf der die Leiste steht
 * @param {string} lang       'de' | 'en' | 'es' — Sprache der Seite (Überschrift; Englisch wird an die Links gehängt)
 * @param {string} className  zusätzliche Klassen für den Kasten (Abstände)
 */
export default function HubSections({ current, lang = 'de', className = '' }) {
  const today = berlinDay();
  const title = TITLE[lang] || TITLE.de;
  const q = lang === 'en' ? '?lang=en' : '';
  // Tagesrunde der fünf Ratespiele: wie viele heute schon gespielt sind (steht klein am Knopf „Daily Games“)
  const dailyDone = useMemo(() => doneCount(syncDaily().scores), [today]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className={`cr-arcade-panel p-4 md:p-5 ${className}`} aria-label={title}>
      <h2 className="font-cr text-xl leading-tight text-white mb-3" style={{ textShadow: 'var(--cr-text-outline)' }}>{title}</h2>
      <nav className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5" aria-label={title}>
        {LINKS.filter((l) => l.id !== current).map(({ id, to, img, label }) => (
          <Link key={id} to={`${to}${q}`} className="cr-chip flex items-center gap-2 sm:gap-2.5 h-14 px-2 sm:px-3 rounded-xl font-cr text-[15px] sm:text-base text-white transition-colors min-w-0">
            <img src={img} alt="" draggable={false} className="h-7 w-7 sm:h-8 sm:w-8 object-contain shrink-0" />
            {/* Am Handy darf der Name in zwei Zeilen stehen statt abgeschnitten zu werden */}
            <span className="min-w-0 leading-tight sm:truncate">{label}</span>
            {id === 'daily' && dailyDone > 0 && (
              <span className="ml-auto text-xs text-white/70 tabular-nums shrink-0">{dailyDone}/{DAILY_GAMES.length}</span>
            )}
          </Link>
        ))}
      </nav>
    </section>
  );
}
