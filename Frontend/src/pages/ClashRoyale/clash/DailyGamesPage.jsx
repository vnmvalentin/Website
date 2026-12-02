// DailyGamesPage.jsx — /clash/daily: alle Kartenrätsel auf einer Seite. Oben die Tagesrunde der fünf Ratespiele
// (HeutePage.jsx), darunter jedes Rätsel als Kachel mit „Heute gelöst“. Bis 20.11.2026 standen diese Kacheln als Reiter
// „Kartenspiele“ unter „Mehr Clash Royale“ auf der Stats-Seite (HubSections.jsx); dort führt jetzt ein Knopf hierher.
import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CrCheck } from '../ui/CrIcons';
import GameFrame from './GameFrame';
import { berlinDay, readStore } from './quizData';
import { useClashLang } from './clashI18n';
import { DAILY_GAMES, doneCount, syncDaily } from './dailyRound';
import crownImg from '../../../assets/clashRoyale/ui/crown.webp';
import questionImg from '../../../assets/clashRoyale/ui/question.webp';
import kingImg from '../../../assets/clashRoyale/ui/king_blue.webp';
import swordImg from '../../../assets/clashRoyale/ui/sword.webp';
import searchImg from '../../../assets/clashRoyale/ui/search.webp';
import eyeImg from '../../../assets/clashRoyale/ui/eye.webp';
import potionImg from '../../../assets/clashRoyale/ui/card_boost_potion.webp';
import scrollImg from '../../../assets/clashRoyale/ui/icon_daily_task_scroll_opened.webp';

function Tile({ to, img, tone, title, text, done, tag, cta, doneLabel, big = false, className = '' }) {
  return (
    <Link to={to} className={`crz-tile crz-tile--${tone}${big ? ' crz-tile--big' : ''} ${className}`}>
      <span className="crz-tile-head">
        <img src={img} alt="" draggable={false} />
        {tag && !done && <span className="crz-tile-done">{tag}</span>}
        {done && <span className="crz-tile-done"><CrCheck size={18} /> {doneLabel}</span>}
      </span>
      <span className="crz-tile-body">
        <span className="crz-tile-title">{title}</span>
        <span className="crz-tile-text">{text}</span>
        <span className="cr-arcade-btn cr-arcade-btn--sm cr-arcade-btn--green self-start mt-auto">{cta}</span>
      </span>
    </Link>
  );
}

export default function DailyGamesPage() {
  const { lang, t } = useClashLang();
  const today = berlinDay();
  const q = lang === 'en' ? '?lang=en' : '';

  const games = [
    { id: 'wordle', to: '/clash/wordle', img: scrollImg, tone: 'gold', title: t.wordleTitle, text: t.wordleText, tag: t.wordleTag, store: 'crq_wordle_v1' },
    { id: 'farbe', to: '/clash/farbe', img: potionImg, tone: 'purple', title: t.colorTitle, text: t.colorText, tag: t.colorTag, store: 'crq_color_v1' },
    { id: 'kartenraten', to: '/clash/kartenraten', img: questionImg, tone: 'blue', title: t.guessTitle, text: t.guessText, tag: t.guessTag, store: 'crq_guess_v3' },
    { id: 'wer-bin-ich', to: '/clash/wer-bin-ich', img: kingImg, tone: 'gold', title: t.whoTitle, text: t.whoText, tag: t.whoTag },
    { id: 'stats-duell', to: '/clash/stats-duell', img: swordImg, tone: 'purple', title: t.statsTitle, text: t.statsText, tag: t.statsTag },
    { id: 'zoom', to: '/clash/zoom', img: searchImg, tone: 'green', title: t.zoomTitle, text: t.zoomText, tag: t.zoomTag, store: 'crq_zoom_v1' },
    { id: 'pixel', to: '/clash/pixel', img: eyeImg, tone: 'red', title: t.pixelTitle, text: t.pixelText, tag: t.pixelTag, store: 'crq_pixel_v1' },
  ];
  const doneToday = useMemo(() => Object.fromEntries(games.map((g) => {
    const d = g.store ? readStore(g.store, {})?.daily : null;
    return [g.id, !!d && d.day === today && (d.over || d.won)];
  })), [today]); // eslint-disable-line react-hooks/exhaustive-deps
  // Tagesrunde aller fünf Ratespiele (HeutePage.jsx): wie viele heute schon gespielt sind
  const dailyDone = useMemo(() => doneCount(syncDaily().scores), [today]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <GameFrame wide more="daily" title={t.dailyGames} icon={scrollImg}
      seo={{ title: 'Clash Royale Daily Games', description: t.dailyGamesSeo, path: '/clash/daily' }}>
      <p className="text-center text-sm text-white/70 -mt-2 mb-5">{t.dailyGamesSub}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Tile to={`/clash/heute${q}`} img={crownImg} tone="gold" big className="sm:col-span-2 lg:col-span-4"
          title={t.heuteTitle} text={t.heuteTileText} tag={t.heuteTileTag(dailyDone)} cta={dailyDone ? t.heuteResult : t.play}
          done={dailyDone === DAILY_GAMES.length} doneLabel={t.solvedToday} />
        {games.map((g) => <Tile key={g.id} {...g} to={`${g.to}${q}`} cta={t.play} done={doneToday[g.id]} doneLabel={t.solvedToday} />)}
      </div>
    </GameFrame>
  );
}
