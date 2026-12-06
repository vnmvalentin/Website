// Royallion — was mit einer getippten Antwort gemeint ist (Seite: clash/Royallion.jsx). Es gibt KEINE Vorschlagsliste:
// Antworten kommen aus dem Gedächtnis wie bei Krillion (Nutzer-Rückmeldung Dez. 2026: „bitte nichts vorschlagen beim
// schreiben, das ist sonst zu einfach, gerade bei Streamern“). Eine Liste beim Tippen ließe einen Namen nach den ersten
// Buchstaben durchblättern.
//
// Erkannt wird, wer den Namen kennt: der ganze Name, eine andere Schreibweise (de, alias), ein Kürzel aus dem Spiel, ein
// eindeutiges ganzes Wort des Namens ab vier Buchstaben („Surgical“ → Surgical Goblin) — oder all das mit einem kleinen
// Tippfehler. Ein Anfang („mo“) reicht nicht. Groß/klein, Leerzeichen, Satzzeichen und Akzente sind egal.
// Gesucht wird in allen möglichen Antworten, nicht nur den passenden: ob eine Antwort zählt, entscheidet der Server.
// Rein (in Node testbar).

/** Kürzel → Karten-ID. Schlüssel schon vereinfacht (klein, nur Buchstaben und Ziffern). */
export const KUERZEL = {
  hog: 'hog-rider', hogs: 'royal-hogs', log: 'the-log', mk: 'mega-knight', eg: 'electro-giant', egiant: 'electro-giant',
  ebarbs: 'elite-barbarians', barbs: 'barbarians', rg: 'royal-giant', gy: 'graveyard', lj: 'lumberjack',
  ewiz: 'electro-wizard', iwiz: 'ice-wizard', edrag: 'electro-dragon', edragon: 'electro-dragon', bd: 'baby-dragon',
  gk: 'golden-knight', sk: 'skeleton-king', aq: 'archer-queen', lp: 'little-prince', mw: 'mother-witch',
  nw: 'night-witch', ma: 'magic-archer', ig: 'ice-golem', egolem: 'elixir-golem', lh: 'lava-hound', lava: 'lava-hound',
  loon: 'balloon', musk: 'musketeer', '3m': 'three-musketeers', '3musketeers': 'three-musketeers', skarmy: 'skeleton-army',
  gobgang: 'goblin-gang', gb: 'goblin-barrel', gobbarrel: 'goblin-barrel', dp: 'dark-prince', it: 'inferno-tower',
  id: 'inferno-dragon', pump: 'elixir-collector', collector: 'elixir-collector', rd: 'royal-delivery',
  rr: 'royal-recruits', bbarrel: 'barbarian-barrel', snowball: 'giant-snowball', mp: 'mini-pekka',
  gs: 'giant-skeleton', ebarb: 'elite-barbarians', wb: 'wall-breakers', fm: 'flying-machine',
};

export const einfach = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]/g, '');

/** Wörter eines Namens; auch an Binnen-Großbuchstaben getrennt (BigSpin → big, spin), Apostrophe zählen nicht */
function woerter(name) {
  return String(name).replace(/['’]/g, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
    .split(/[\s.\-_:()/]+/).map(einfach).filter(Boolean);
}

/** Abstand nach Damerau-Levenshtein (Vertauschen zweier Nachbarn zählt 1) — für Tippfehler */
export function abstand(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const kosten = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + kosten);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

const formen = (e) => [e.name, e.de, ...(e.alias || [])].filter(Boolean);

/** Genau eine ID → Treffer, mehrere → mehrdeutig, keine → null */
function eindeutig(ids) {
  const u = [...new Set(ids)];
  if (u.length === 1) return { id: u[0] };
  return u.length > 1 ? { mehrdeutig: true } : null;
}

/**
 * Welche Antwort ist mit der Eingabe gemeint?
 * @param {string} eingabe  was getippt wurde
 * @param {{id: string, name: string, de?: string, alias?: string[]}[]} liste  Karten oder eine andere Antwortliste
 * @returns {null | {id: string} | {mehrdeutig: true} | {unbekannt: true}}  null = nichts getippt
 */
export function erkenneAntwort(eingabe, liste) {
  const q = einfach(eingabe);
  if (!q) return null;

  // 1. Name oder Schreibweise genau
  const genau = eindeutig(liste.filter((e) => formen(e).some((f) => einfach(f) === q)).map((e) => e.id));
  if (genau) return genau;

  // 2. Kürzel aus dem Spiel (Karten)
  const kurz = KUERZEL[q];
  if (kurz && liste.some((e) => e.id === kurz)) return { id: kurz };

  // 3. ein ganzes Wort des Namens, ab vier Buchstaben, wenn es nur bei einer Antwort vorkommt
  if (q.length >= 4) {
    const wort = eindeutig(liste.filter((e) => formen(e).some((f) => woerter(f).includes(q))).map((e) => e.id));
    if (wort) return wort;
  }

  // 4. kleine Tippfehler: ab 5 Buchstaben einer, ab 9 zwei — erst am ganzen Namen („Knigth“ → Knight, nicht mehrdeutig
  //    mit Mega Knight), dann an einem ganzen Wort ab 5 Buchstaben. Von mehreren gleich nahen Antworten gewinnt keine.
  const grenze = q.length >= 9 ? 2 : q.length >= 5 ? 1 : 0;
  if (grenze) {
    const ganz = naechste(liste, (e) => formen(e).map(einfach), q, grenze);
    if (ganz) return ganz;
    const wort = naechste(liste, (e) => formen(e).flatMap(woerter).filter((w) => w.length >= 5), q, grenze);
    if (wort) return wort;
  }
  return { unbekannt: true };
}

/** Die Antworten mit dem kleinsten Abstand (höchstens grenze) zwischen q und einer ihrer Formen — eindeutig oder null */
function naechste(liste, formenVon, q, grenze) {
  let beste = Infinity;
  let ids = [];
  for (const e of liste) {
    const d = Math.min(Infinity, ...formenVon(e).map((f) => abstand(q, f)));
    if (d > grenze) continue;
    if (d < beste) { beste = d; ids = [e.id]; } else if (d === beste) ids.push(e.id);
  }
  return ids.length ? eindeutig(ids) : null;
}
