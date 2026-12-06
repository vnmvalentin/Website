// Royallion — Bild einer Antwort in Kartengröße (4:5): eine Karte wie im Spiel, alles andere (Arena, Profi, Creator, Ort,
// Team) als eigene Marke mit dem Symbol ihrer Art und auf Wunsch dem Namen darunter (auf der Straße: mitName).
import React from 'react';
import CardFace from '../../ui/CardFace';
import { trophyArenaIconByName } from '../../data/trophyArenas';
import { karteRaritaet } from './antworten';
import userImg from '../../../../assets/clashRoyale/ui/user.webp';
import tvImg from '../../../../assets/clashRoyale/ui/tv.webp';
import regionImg from '../../../../assets/clashRoyale/ui/region.webp';
import shieldImg from '../../../../assets/clashRoyale/ui/shield.webp';
import trophyImg from '../../../../assets/clashRoyale/ui/trophy.webp';

const SYMBOL = { spieler: userImg, creator: tvImg, ort: regionImg, team: shieldImg };

/**
 * @param {string} art        'karte' | 'arena' | 'spieler' | 'creator' | 'ort' | 'team'
 * @param {string} id
 * @param {string} [name]     Anzeigename
 * @param {boolean} [eager]   Bild sofort laden (Straße, Wertung)
 * @param {boolean} [mitName] Name in der Marke (nur Nicht-Karten)
 */
export default function AntwortBild({ art = 'karte', id, name = '', eager = false, mitName = false }) {
  if (art === 'karte') return <CardFace id={id} rarity={karteRaritaet(id)} loading={eager ? 'eager' : 'lazy'} />;
  // Arena-Bild über die ID (goblin-stadium → Goblin Stadium; der Abgleich ignoriert Zeichen außer Buchstaben/Ziffern)
  const bild = art === 'arena' ? trophyArenaIconByName(id) : SYMBOL[art];
  // Schrift nach dem längsten Wort, gemessen an der Breite der Marke (cqw): „Mohamed“ passt am Handy (64 px) sonst nicht
  // in eine Zeile und bräche mitten im Wort um. Zwischen 8 und 12 px; erst darunter darf ein Wort umbrechen.
  const laengstes = Math.max(6, ...String(name).split(/\s+/).map((w) => w.length));
  const schrift = { fontSize: `clamp(8px, ${(140 / laengstes).toFixed(1)}cqw, 12px)` };
  return (
    <span className={`ry-marke ry-marke--${art} ${mitName ? 'has-name' : ''}`}>
      <img src={bild || trophyImg} alt="" draggable={false} loading={eager ? 'eager' : 'lazy'} />
      {mitName && name && <span className="ry-marke-name" style={schrift}>{name}</span>}
    </span>
  );
}
