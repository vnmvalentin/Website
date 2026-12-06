// Royallion — Seltenheitsstufen der Antworten (Punkte und Grenzen: Backend/clashRoyale/royallion/seltenheit.js).
// Die Stufen tragen die Seltenheiten von Clash Royale samt ihrer Farben, damit man eine Antwort auf einen Blick
// einordnet wie eine Karte aus der Truhe. „Antwort“ steht dabei, weil die Karte selbst eine andere Seltenheit haben
// kann (Hog Rider ist eine seltene Karte, als Win-Condition aber eine gewöhnliche Antwort).
// Rein und ohne Bilder (in Node testbar). Die Minigame-Seiten unter /clash gibt es auf Deutsch und Englisch.

export const STUFEN = {
  common: { farbe: '#9cc0e4', dunkel: '#24405f', punkte: 10 },
  rare: { farbe: '#ff9d2e', dunkel: '#5a2e05', punkte: 25 },
  epic: { farbe: '#c45cff', dunkel: '#3d0f5c', punkte: 50 },
  legendary: { farbe: '#4fe3ff', dunkel: '#0f3a4a', punkte: 75, regenbogen: true },
  // Champion steht über Legendär: laufender Goldrahmen, Strahlen, Krone (index.css .ry-chip.is-champion, .ryw-figur.is-champion)
  champion: { farbe: '#ffcc3d', dunkel: '#5a4106', punkte: 100, gold: true },
  invalid: { farbe: '#f87171', dunkel: '#4a1111', punkte: 0 },
  none: { farbe: '#64748b', dunkel: '#1e2633', punkte: 0 },
};

export const STUFEN_TEXT = {
  de: {
    common: 'Gewöhnliche Antwort', rare: 'Seltene Antwort', epic: 'Epische Antwort',
    legendary: 'Legendäre Antwort', champion: 'Champion-Antwort', invalid: 'Zählt nicht', none: 'Keine Antwort',
  },
  en: {
    common: 'Common answer', rare: 'Rare answer', epic: 'Epic answer',
    legendary: 'Legendary answer', champion: 'Champion answer', invalid: 'Doesn’t count', none: 'No answer',
  },
};

// Kurzform für Stempel, Startliste und die kleinen Chips der Auflösung
export const STUFEN_KURZ = {
  de: { common: 'Gewöhnlich', rare: 'Selten', epic: 'Episch', legendary: 'Legendär', champion: 'Champion' },
  en: { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', champion: 'Champion' },
};

// Zum Teilen: ein Zeichen je Antwort (Emojis sehen je Gerät anders aus — auf der Seite selbst sind es gezeichnete Kästchen)
export const STUFEN_EMOJI = {
  common: '🟦', rare: '🟧', epic: '🟪', legendary: '🌈', champion: '👑', invalid: '⬛', none: '⬛',
};

/** Anteil an allen Antworten lesbar: unter einem Prozent als „< 1 %“. */
export function prozent(anteil) {
  if (anteil == null) return '';
  const p = anteil * 100;
  return p < 1 ? '< 1 %' : `${Math.round(p)} %`;
}
