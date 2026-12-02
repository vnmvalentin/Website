// Speeddraft — alle Karten liegen gleichzeitig in einem Raster, jeder klickt sich so
// schnell wie möglich acht zusammen. Regeln und Sicherungen: Backend/clashRoyale/modes/speedDraft.js.
//
// Zwei Dinge sind hier anders als im Snake-Raster, aus dem die Kacheln stammen:
//   • Gegriffen wird schon beim HERUNTERDRÜCKEN (pointerdown), nicht erst beim Loslassen.
//     In einem Modus, in dem der erste Klick gewinnt, sind die ~80 ms eines Mausklicks spürbar.
//   • Die Spaltenzahl steht nicht fest. Die Kartenzahl ist frei (16 bis zum ganzen Pool),
//     also wird aus dem gemessenen Platz die Aufteilung gesucht, bei der die Karten am
//     größten werden.

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CrTv, CrCheck } from '../ui/CrIcons';
import crownIcon from '../../../assets/clashRoyale/ui/crown.webp';
import ModeShell from './ModeShell';
import { CARD_RATIO } from './cardCrop';
import CardFace from '../ui/CardFace';
import { ALL_CARDS, cardImageUrl } from '../data/cards';
import { GameHeader, ProgressHairline, GameSurface, PlayerPanel, DeckGrid } from './GameChrome';
import { avatarUrl } from '../components/avatars';
import { sparkBurst, ringPulse, shake } from '../ui/juice';
import { playSound } from '../ui/sound';
import { useServerClock } from '../ui/serverClock';

/** Akzentfarbe des Modus — Fortschritt, Rahmen der greifbaren Karten. */
const ACCENT = '#f0b429';
const GAP = 4; // Abstand zwischen den Kacheln in px (geht in die Größenrechnung ein)

const SPEED_I18N = {
  de: {
    cardsLabel: 'Karten',
    freeLabel: 'Frei',
    getReady: 'Mach dich bereit',
    revealForAll: 'Alle Karten werden gleichzeitig aufgedeckt',
    go: 'Schnapp dir acht Karten!',
    done: 'Dein Deck ist voll — warte auf die anderen',
    watching: 'Du schaust zu',
    gameOver: 'Spiel beendet',
    doneTag: 'Fertig',
    champions: (n) => `${n}/2 Champions`,
    championLimitSuffix: ' (Champion-Limit)',
    takenBy: (name) => ` — ${name}`,
  },
  en: {
    cardsLabel: 'Cards',
    freeLabel: 'Free',
    getReady: 'Get ready',
    revealForAll: 'All cards are revealed at the same time',
    go: 'Grab eight cards!',
    done: 'Your deck is full — waiting for the others',
    watching: 'You are spectating',
    gameOver: 'Game over',
    doneTag: 'Done',
    champions: (n) => `${n}/2 champions`,
    championLimitSuffix: ' (champion limit)',
    takenBy: (name) => ` — ${name}`,
  },
  es: {
    cardsLabel: 'Cartas',
    freeLabel: 'Libres',
    getReady: 'Prepárate',
    revealForAll: 'Todas las cartas se revelan a la vez',
    go: '¡Consigue ocho cartas!',
    done: 'Tu mazo está completo — esperando a los demás',
    watching: 'Estás de espectador',
    gameOver: 'Partida terminada',
    doneTag: 'Listo',
    champions: (n) => `${n}/2 campeones`,
    championLimitSuffix: ' (límite de campeones)',
    takenBy: (name) => ` — ${name}`,
  },
};

function AvatarCircle({ id, color, size = 28 }) {
  const url = avatarUrl(id);
  return (
    <div className="rounded-full overflow-hidden shrink-0 border-2"
      style={{ width: size, height: size, borderColor: (color || '#888') + '99' }}>
      {url && <img src={url} alt="" width={size} height={size} loading="lazy" decoding="async" className="w-full h-full object-cover object-center" />}
    </div>
  );
}

// Neutrales Dunkelgrau unter dem Artwork — gleiche Begründung wie in SnakeRoyale.jsx
function CardImg({ id, name }) {
  return (
    <div className="relative w-full h-full bg-[#0d0d14]">
      <CardFace id={id} alt={name} loading="eager" />
    </div>
  );
}

/**
 * Spaltenzahl, bei der die Kacheln im gegebenen Platz am größten werden.
 * Probiert jede Spaltenzahl durch — bei höchstens ~120 Karten ist das billiger als jede Formel.
 */
function bestLayout(count, width, height) {
  let best = { cols: Math.max(1, Math.ceil(Math.sqrt(count))), cellW: 0 };
  if (!count || width <= 0 || height <= 0) return best;
  for (let cols = 1; cols <= count; cols++) {
    const rows = Math.ceil(count / cols);
    const byWidth = (width - GAP * (cols - 1)) / cols;
    const byHeight = ((height - GAP * (rows - 1)) / rows) * CARD_RATIO;
    const cellW = Math.min(byWidth, byHeight);
    if (cellW > best.cellW) best = { cols, cellW };
  }
  return best;
}

export default function SpeedDraft({ speedState, myPlayerId, onPick, denied, lang = 'de' }) {
  const t = SPEED_I18N[lang] || SPEED_I18N.de;
  const clock = useServerClock(speedState);

  // Anzeige-Takt für Countdown und Restzeit. 100 ms: der Countdown soll nicht sichtbar
  // nach dem Aufdecken noch auf "1" stehen.
  const [, setBeat] = useState(0);
  const finished = !!speedState?.finished;
  useEffect(() => {
    if (!speedState || finished) return undefined;
    const iv = setInterval(() => setBeat(b => b + 1), 100);
    return () => clearInterval(iv);
  }, [!!speedState, finished]); // eslint-disable-line react-hooks/exhaustive-deps

  // Kartenbilder schon während des Countdowns laden. Welche Karten im Raster liegen, weiß
  // der Browser bis zum Aufdecken absichtlich nicht — also alle. Ohne das erschienen die
  // Bilder nach dem Start erst nach und nach (im Prüfstand am Handy: jede fünfte Kachel
  // noch schwarz nach einer Sekunde), und wessen Leitung schneller ist, hätte gewonnen.
  const preloaded = useRef(null);
  useEffect(() => {
    if (preloaded.current) return;
    preloaded.current = ALL_CARDS.map(card => {
      const img = new Image();
      img.decoding = 'async';
      img.src = cardImageUrl(card.id);
      return img;
    });
  }, []);

  // ── Verfügbaren Platz messen ────────────────────────────────────────────────
  const boxRef = useRef(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [!!speedState]); // eslint-disable-line react-hooks/exhaustive-deps

  const grid = speedState?.grid || [];
  const players = speedState?.players || [];
  const deckSize = speedState?.deckSize || 8;
  const layout = useMemo(() => bestLayout(grid.length, box.w, box.h), [grid.length, box.w, box.h]);

  const gridRef = useRef(null);
  const cellEl = (idx) => gridRef.current?.querySelector(`[data-idx="${idx}"]`);

  // ── Effekte: Zugriff blitzt in der Spielerfarbe, Fehlgriff schüttelt ────────
  const lastPick = speedState?.lastPick;
  useEffect(() => {
    if (!lastPick) return;
    const el = cellEl(lastPick.cellIndex);
    const picker = players.find(p => p.id === lastPick.playerId);
    if (!el || !picker) return;
    const mine = picker.id === myPlayerId;
    sparkBurst(el, { color: picker.color || ACCENT, count: mine ? 18 : 10, spread: mine ? 110 : 70 });
    if (mine) ringPulse(el, { color: picker.color || ACCENT });
    playSound('pick');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastPick]);

  useEffect(() => {
    if (!denied) return;
    const el = cellEl(denied.cellIndex);
    if (el) shake(el, { intensity: 5, duration: 260 });
    playSound('error');
  }, [denied]);

  // Startsignal genau einmal, wenn das Raster aufgedeckt ankommt
  const revealed = !!speedState?.revealed;
  const wasRevealed = useRef(revealed);
  useEffect(() => {
    if (revealed && !wasRevealed.current && !finished) playSound('start');
    wasRevealed.current = revealed;
  }, [revealed, finished]);

  if (!speedState) return null;

  const serverNow = clock.serverTime();
  const inCountdown = !finished && (!revealed || serverNow < speedState.countdownUntil);
  const countdownRemaining = Math.max(1, Math.ceil((speedState.countdownUntil - serverNow) / 1000));
  const timeSeconds = speedState.timeSeconds || 60;
  const remaining = Math.max(0, Math.min(timeSeconds, Math.ceil((speedState.endsAt - serverNow) / 1000)));
  const timerUrgent = remaining <= 10;

  const me = players.find(p => p.id === myPlayerId);
  const amPlaying = !!me && !me.isSpectator;
  const myDeck = me?.deck || [];
  const myChampions = myDeck.filter(c => c.isChampion).length;
  const deckFull = myDeck.length >= deckSize;
  const canGrab = amPlaying && !finished && !inCountdown && !deckFull;
  const freeCount = grid.filter(c => c.pickedBy === null).length;
  const activePlayers = players.filter(p => !p.isSpectator);

  const grab = (e, idx, allowed) => {
    // Nur Haupttaste bzw. Finger — Rechtsklick und Mausrad sollen nichts greifen
    if (e.button !== 0) return;
    if (allowed) { onPick(idx); return; }
    // Vergeben oder gesperrt: sofort am Feld zeigen, ohne den Server zu fragen
    if (canGrab) { shake(e.currentTarget, { intensity: 4, duration: 220 }); playSound('error'); }
  };

  const sidebar = (
    <>
      {activePlayers.map(player => {
        const champCount = (player.deck || []).filter(c => c.isChampion).length;
        const full = (player.deck || []).length >= deckSize;
        return (
          <PlayerPanel key={player.id} isMe={player.id === myPlayerId}
            header={
              <div className="flex items-center gap-2.5 min-w-0">
                <AvatarCircle id={player.avatar} color={player.color} size={28} />
                <span className="text-white text-[13px] font-semibold truncate flex-1">{player.name}</span>
                {full && <CrCheck size={16} className="shrink-0" aria-label={t.doneTag} />}
                <span className="text-white/45 text-xs tabular-nums shrink-0">{player.deck?.length || 0}/{deckSize}</span>
              </div>
            }>
            <DeckGrid deck={player.deck || []} size={deckSize}
              renderCard={(card) => <CardImg id={card.id} name={card.name} />} />
            <div className="flex items-center gap-1.5">
              <img src={crownIcon} alt="" width={14} height={12} className={champCount > 0 ? '' : 'opacity-15 grayscale'} />
              <span className="text-white/40 text-xs">{t.champions(champCount)}</span>
            </div>
          </PlayerPanel>
        );
      })}

      {players.some(p => p.isSpectator) && (
        <>
          <div className="h-px bg-white/[0.06]" />
          {players.filter(p => p.isSpectator).map(player => (
            <div key={player.id} className="flex items-center gap-2 px-1 py-1 opacity-45">
              <AvatarCircle id={player.avatar} color={player.color} size={20} />
              <span className="text-white/60 text-xs truncate flex-1">{player.name}</span>
              <CrTv size={16} className="text-white/40 shrink-0" />
            </div>
          ))}
        </>
      )}
    </>
  );

  const badge = finished
    ? <span className="text-green-400 text-sm font-semibold">{t.gameOver}</span>
    : inCountdown
      ? <span className="text-amber-300 text-sm font-semibold">{t.getReady}</span>
      : !amPlaying
        ? <span className="text-white/50 text-sm font-semibold">{t.watching}</span>
        : deckFull
          ? <span className="text-green-400 text-sm font-semibold">{t.done}</span>
          : <span className="text-amber-300 text-sm font-semibold">{t.go}</span>;

  return (
    <ModeShell
      sidebar={sidebar}
      playerCount={activePlayers.length}
      width="lg:w-56"
      lang={lang}
      strip={
        <span className="text-white/50 text-xs truncate tabular-nums">
          {amPlaying ? `${myDeck.length}/${deckSize}` : `${t.freeLabel} ${freeCount}`}
        </span>
      }>

      <GameSurface>
        <GameHeader
          label={amPlaying ? t.cardsLabel : t.freeLabel}
          value={amPlaying ? myDeck.length : freeCount}
          total={amPlaying ? deckSize : grid.length}
          badge={badge}
          meta={amPlaying ? `${t.freeLabel} ${freeCount}` : undefined}
          timerRemaining={finished || inCountdown ? undefined : remaining}
          timerUrgent={timerUrgent}
        />
        {!finished && (
          <ProgressHairline pct={inCountdown ? 100 : (remaining / timeSeconds) * 100} accent={ACCENT} urgent={!inCountdown && timerUrgent} />
        )}

        <div className="relative flex-1 min-h-0 p-3 sm:p-5">
          {/* Messkasten: füllt den Platz, das Raster darin bekommt feste Pixelmaße */}
          <div ref={boxRef} className="w-full h-full flex items-center justify-center overflow-hidden">
            {layout.cellW > 0 && (
              <div
                ref={gridRef}
                className="grid touch-manipulation"
                style={{
                  gap: GAP,
                  gridTemplateColumns: `repeat(${layout.cols}, ${Math.floor(layout.cellW)}px)`,
                }}>
                {grid.map((cell, idx) => {
                  const taken = cell.pickedBy !== null;
                  const picker = taken ? players.find(p => p.id === cell.pickedBy) : null;
                  const champBlocked = !!cell.card?.isChampion && myChampions >= 2;
                  const allowed = canGrab && !taken && !!cell.card && !champBlocked;
                  const title = cell.card
                    ? `${cell.card.name}${picker ? t.takenBy(picker.name) : champBlocked && amPlaying ? t.championLimitSuffix : ''}`
                    : undefined;
                  return (
                    <div
                      key={idx}
                      data-idx={idx}
                      // role=button: so erkennt der Karten-Flug (ui/flyToDeck.js) das Feld als Karte
                      role={allowed ? 'button' : undefined}
                      onPointerDown={(e) => grab(e, idx, allowed)}
                      title={title}
                      className={`group relative rounded-md overflow-hidden ${allowed ? 'cursor-pointer cr-card-hover' : 'cursor-default'}`}
                      style={{
                        aspectRatio: String(CARD_RATIO),
                        // Ring im Bild statt Rahmen — ein Rahmen verschöbe das Raster (siehe Snake)
                        boxShadow: taken
                          ? `inset 0 0 0 2px ${picker?.color || '#444'}`
                          : allowed ? `inset 0 0 0 1px ${ACCENT}55` : 'none',
                      }}>
                      {cell.card ? (
                        <div className={`w-full h-full ${taken ? 'opacity-40 grayscale' : ''} ${!taken && champBlocked && amPlaying ? 'opacity-25 grayscale' : ''}`}>
                          <CardImg id={cell.card.id} name={cell.card.name} />
                        </div>
                      ) : (
                        // Verdeckt: bis zum Ende des Countdowns kennt auch der Browser die Karte nicht
                        <div className="w-full h-full bg-[#15294a] shadow-[inset_0_0_0_2px_rgba(255,255,255,0.08)]" />
                      )}

                      {/* Vergeben: Farbe und Kopf des Spielers, damit man sieht, wer zugegriffen hat */}
                      {taken && picker && (
                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center"
                          style={{ backgroundColor: picker.color + '33' }}>
                          {layout.cellW >= 44 && <AvatarCircle id={picker.avatar} color={picker.color} size={Math.min(34, Math.floor(layout.cellW * 0.5))} />}
                        </div>
                      )}

                      {allowed && (
                        <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity"
                          style={{ boxShadow: `inset 0 0 0 2px ${ACCENT}` }} />
                      )}

                      {cell.card?.isChampion && !taken && layout.cellW >= 36 && (
                        <div className="absolute top-0.5 right-0.5 bg-black/55 rounded p-0.5 pointer-events-none">
                          <img src={crownIcon} alt="" width={11} height={10} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Countdown liegt über dem (noch verdeckten) Raster */}
          {inCountdown && (
            <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
              <div className="text-center rounded-2xl bg-[#0b1a30]/90 px-10 py-7" style={{ border: '3px solid var(--cr-panel-edge)' }}>
                <p className="text-amber-300 text-sm font-semibold uppercase tracking-widest mb-3">{t.getReady}</p>
                <p className="text-white font-display font-bold text-7xl tabular-nums leading-none">{countdownRemaining}</p>
                <p className="text-white/50 text-xs mt-3">{t.revealForAll}</p>
              </div>
            </div>
          )}
        </div>
      </GameSurface>
    </ModeShell>
  );
}
