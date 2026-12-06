// Abgeleiteter Zustand der Elixier-Auktion — geteilt von allen Design-Varianten.
//
// Damit sich die Entwürfe NUR im Aussehen unterscheiden und nicht im Verhalten: Wer
// bietet, wie viel Elixier da ist, wann die Runde aufgelöst wird, ob die Mutterhexe im
// Spiel war — all das steht hier einmal. Eine Variante bekommt es fertig geliefert und
// entscheidet ausschließlich, wie es aussieht.

import { useEffect, useRef, useState } from 'react';

// Höchstens so oft geht ein neuer Gebotsbetrag an den Server, solange man den Regler zieht
const AMOUNT_SEND_MS = 150;

export function useAuctionView({ auctionState, revealState, myPlayerId, myBid, onBid, showElixirProp }) {
  const state = revealState || auctionState;

  // Alle Hooks vor jedem frühen Ausstieg — sonst ändert sich ihre Reihenfolge,
  // sobald der erste Spielstand eintrifft.
  const [bidAmount, setBidAmountRaw] = useState(0);
  const [revealCountdown, setRevealCountdown] = useState(7);
  // Gedrosseltes Nachsenden des Betrags: zuletzt gesendet um, und ein Zeitgeber für den letzten Stand
  const sendRef = useRef({ at: 0, timer: null });

  const isReveal = state?.phase === 'reveal';

  // Neue Runde: Gebot auf einen sinnvollen Startwert setzen — oder auf die eigene Auswahl,
  // wenn der Server sie nach einem Neuladen mitschickt
  useEffect(() => {
    if (state && !isReveal) {
      const me = state.players?.find(p => p.id === myPlayerId);
      setBidAmountRaw(myBid ? myBid.amount : Math.min(10, me?.elixir ?? 100));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.round, isReveal]);

  useEffect(() => () => clearTimeout(sendRef.current.timer), []);

  useEffect(() => {
    if (!isReveal) { setRevealCountdown(7); return; }
    setRevealCountdown(Math.ceil((state?.revealMs ?? 7000) / 1000));
    const iv = setInterval(() => setRevealCountdown(v => Math.max(0, v - 1)), 1000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReveal]);

  if (!state) return { ready: false };

  const {
    round, maxRounds, currentCards = [], pendingBidCount = 0,
    activePlayerCount, timerRemaining, timerSeconds, players = [],
    showElixir, winners, cardBids, playerResults, finalRound = false,
  } = state;

  const me = players.find(p => p.id === myPlayerId);
  const activePlayers = players.filter(p => !p.isSpectator);
  const spectators = players.filter(p => p.isSpectator);
  const myElixir = me?.elixir ?? 100;
  const effectiveActiveCount = activePlayerCount ?? activePlayers.length;
  // Gebot immer auf das tatsächlich vorhandene Elixier begrenzen — der Regler kann stehen
  // bleiben, während ein Mutterhexen-Handel das Guthaben senkt.
  const clampAmount = (x) => (finalRound ? myElixir : Math.max(0, Math.min(myElixir, Math.round(x))));

  // Betrag geändert: Ist schon eine Karte gewählt, wandert der neue Betrag mit — gedrosselt,
  // aber der letzte Stand kommt immer an (sonst zählte beim Ablauf ein älterer Wert).
  const sendAmount = (amount) => {
    if (!myBid || isReveal) return;
    const s = sendRef.current;
    clearTimeout(s.timer);
    const wait = s.at + AMOUNT_SEND_MS - Date.now();
    const send = () => { s.at = Date.now(); onBid(myBid.cardIndex, amount); };
    if (wait <= 0) send();
    else s.timer = setTimeout(send, wait);
  };

  /**
   * Auflösung einer Karte, vollständig aufbereitet.
   *
   * Bewusst hier und nicht in den Varianten: So bekommt jede Variante Gewinner,
   * Trostpreis UND die sortierte Gebotsliste fertig geliefert. Eine Variante kann
   * dadurch nicht mehr versehentlich eine dieser Angaben verlieren — genau das war
   * beim ersten Entwurf passiert.
   */
  const revealFor = (card, idx) => {
    const winnerId = isReveal && winners ? winners[idx] : null;
    return {
      winner: winnerId ? players.find(p => p.id === winnerId) || null : null,
      // Hat niemand geboten, bekommt jemand einen Trostpreis zugelost
      consolation: isReveal && !winnerId && playerResults
        ? players.find(p => playerResults[p.id]?.got?.id === card.id) || null
        : null,
      // Höchstes Gebot zuerst; `value` ist das ggf. halbierte Gebot der Mutterhexe
      bids: isReveal && cardBids
        ? [...(cardBids[idx] || [])].sort((a, b) => (b.value ?? b.amount) - (a.value ?? a.amount))
        : [],
    };
  };

  return {
    ready: true,
    state, isReveal, round, maxRounds, currentCards, players, activePlayers, spectators,
    me, myElixir, revealFor,
    // Startguthaben dieser Runde — Bezugsgröße für die Elixierbalken, damit ein voller
    // Vorrat auch als voller Balken erscheint (statt an einer festen 200er-Skala zu hängen)
    startElixir: state.startElixir ?? 100,
    amSpectator: me?.isSpectator ?? false,
    myChampCount: (me?.deck || []).filter(c => c.isChampion).length,
    showOthersElixir: showElixirProp ?? showElixir ?? false,
    timerRemaining, timerSeconds,
    timerUrgent: timerRemaining <= 10,
    timerPct: timerSeconds > 0 ? (timerRemaining / timerSeconds) * 100 : 100,
    pendingBidCount, effectiveActiveCount,
    allBid: pendingBidCount >= effectiveActiveCount,
    revealCountdown,
    winners, cardBids, playerResults,
    // Letzte Runde: Restelixier ist danach wertlos, deshalb bietet der Server ohnehin
    // automatisch alles. Die Ansicht blendet den Regler aus und zeigt stattdessen, dass
    // es um das gesamte Guthaben geht.
    finalRound,
    // In der letzten Runde ist das Gebot fix — sonst der Reglerwert.
    bidAmount: finalRound ? myElixir : Math.min(myElixir, bidAmount),
    // Regler, ±-Knöpfe: nimmt einen Wert oder eine Funktion (wie ein useState-Setzer)
    setBidAmount: (next) => {
      const value = clampAmount(typeof next === 'function' ? next(bidAmount) : next);
      setBidAmountRaw(value);
      sendAmount(value);
    },
    /**
     * Karte antippen: wählen, auf eine andere wechseln oder — dieselbe noch einmal — abwählen.
     * Nichts davon legt fest; gewertet wird, was beim Ablauf der Uhr gewählt ist.
     * Gibt zurück, was passiert ist ('select' | 'switch' | 'clear'), damit die Ansicht passend animiert.
     */
    chooseCard: (cardIndex) => {
      if (isReveal) return null;
      clearTimeout(sendRef.current.timer);
      if (myBid?.cardIndex === cardIndex) { onBid(-1, 0); return 'clear'; }
      sendRef.current.at = Date.now();
      onBid(cardIndex, clampAmount(bidAmount));
      return myBid ? 'switch' : 'select';
    },
  };
}
