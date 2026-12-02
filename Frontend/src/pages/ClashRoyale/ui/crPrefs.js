// Persönliche Einstellungen der Clash-Royale-Minigames: Hintergrund und Lautstärke.
//
// Gilt nur für den eigenen Browser (localStorage) — das ist reine Geschmackssache, die
// Mitspieler nichts angeht und kein Konto braucht. Jeder Zugriff steckt in try/catch: im
// privaten Modus oder bei gesperrtem Speicher gelten einfach die Standardwerte.
//
// Bewusst eine .js-Datei ohne Komponenten (Fast Refresh, siehe components/avatars.js);
// der Provider sitzt in CrShell.jsx, das Fenster in CrSettingsModal.jsx.

import { createContext, useContext } from 'react';
import { isLowGfx } from '../../../utils/lowGfx';

// Hintergründe: aus src/assets/clashRoyale/backgrounds/ (4K-Originale) auf 1920×1080 zugeschnitten,
// leicht weichgezeichnet und als WebP nach bg/ gelegt, dazu 320×180-Vorschaubilder in bg/thumbs/.
// eager + ?url liefert nur die URL-Zeichenketten — geladen wird ein Bild erst, wenn es gewählt ist.
const FULL = import.meta.glob('/src/assets/clashRoyale/bg/*.webp', { eager: true, query: '?url', import: 'default' });
const THUMBS = import.meta.glob('/src/assets/clashRoyale/bg/thumbs/*.webp', { eager: true, query: '?url', import: 'default' });

const idOf = (path) => path.split('/').pop().replace(/\.webp$/, '');

/** Anzeigenamen der Hintergründe (Dateiname → Name); unbekannte Dateien bekommen den Dateinamen. */
const BG_NAMES = {
  evergreen: 'Clash Royale', battle_healer: 'Battle Healer', card_evolution: 'Card Evolution',
  ice_wizard: 'Ice Wizard', dagger_duchess: 'Dagger Duchess', goblin_queen: 'Goblin Queen',
  goblinstein: 'Goblinstein', lava_hound: 'Lava Hound', prince_victory: 'Prince',
  skeleton_king: 'Skeleton King', the_heist: 'The Heist',
  berserker_teaser: 'Berserker', chaos_draft_modes: 'Chaos Draft', crown_series: 'Crown Series',
  infinite_elixier: 'Infinite Elixir', royalehogsevo: 'Royal Hogs Evo', spiritempress: 'Spirit Empress',
};

export const BACKGROUNDS = Object.entries(FULL)
  .map(([path, url]) => {
    const id = idOf(path);
    const thumb = Object.entries(THUMBS).find(([p]) => idOf(p) === id)?.[1] || url;
    return { id, url, thumb, name: BG_NAMES[id] || id.replace(/_/g, ' ') };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

/** 'default' = das blaue Karo */
export const DEFAULT_BACKGROUND = 'default';
/** Stats-Seiten (/clash): Hintergrund, solange niemand selbst einen gewählt hat (bgChoice) — Minigames bleiben beim Karo */
export const STATS_DEFAULT_BACKGROUND = 'the_heist';

export const backgroundUrl = (id) => BACKGROUNDS.find(b => b.id === id)?.url || null;

/** Fester Hintergrund der Stats-Seiten: eigene Wahl (null = Karo) oder, ohne Wahl, STATS_DEFAULT_BACKGROUND */
export const statsBackgroundUrl = (prefs) => (prefs.bgChoice
  ? (prefs.background !== DEFAULT_BACKGROUND ? backgroundUrl(prefs.background) : null)
  : backgroundUrl(STATS_DEFAULT_BACKGROUND));

const STORAGE_KEY = 'crMinigamesPrefs';
// animations: eigene Einstellung (Standard an) — bewusst NICHT an die System-Einstellung
// "Bewegung reduzieren" gekoppelt, siehe index.css (html[data-cr-anim="off"]).
// scene3d: 3D-Ansicht in Elixir Auction, Pyramidendraft, Angel Royale, Blindes Karussell und Dunkles Labyrinth.
// Seit 22.11.2026 ist 2D der Standard, auch mit Grafikkarte (Nutzerwunsch: Spieler wollen einfach picken). 3D zählt
// nur, wenn der Schalter im Einstellungsfenster selbst umgelegt wurde (scene3dChoice) — ein früher mitgespeichertes
// scene3d: true war nur der alte Standard und gilt nicht mehr.
//
// Animationen sind überall an, auch ohne Hardwarebeschleunigung. Dort (und auf schwachen Handys) laufen sie in
// der sparsamen Fassung: sparAnimationen() → CrShell setzt html[data-cr-anim="lite"]; index.css (Block
// „Animationen SPARSAM“) und ui/juice.js lassen dann Dauerschleifen, Massen-Einflüge und Filter weg.
// statsBgRotate: auf den Stats-Seiten (/clash, scout/ScoutFrame.jsx) wechseln die Hintergründe von selbst — beim
// Aufruf ein zufälliger, danach in festem Takt der nächste (scout/StatsBackdrop.jsx). Standard aus (Nutzerwunsch
// 15.11.2026: fester Hintergrund The Heist). Ein gespeichertes Ja zählt nur mit statsBgChoice (Schalter selbst
// umgelegt) — kurz war „an“ der Standard und steht deshalb in manchen Browsern ungewollt im Speicher.
// bgChoice: Hintergrund selbst gewählt (auch das Karo) → gilt überall; sonst Stats = STATS_DEFAULT_BACKGROUND.
export const DEFAULT_PREFS = { background: DEFAULT_BACKGROUND, volume: 0.5, animations: true, scene3d: false, statsBgRotate: false, bgChoice: false };

/**
 * true, wenn Animationen in der sparsamen Fassung laufen sollen: Grafik nur per Prozessor (utils/lowGfx.js) oder
 * ein Handy mit wenig Arbeitsspeicher (deviceMemory kennt nur Chrome/Android — iPhones melden nichts und gelten
 * als stark genug).
 */
export function sparAnimationen() {
  if (isLowGfx()) return true;
  try {
    const mem = navigator.deviceMemory;
    return typeof mem === 'number' && mem <= 4 && window.matchMedia('(pointer: coarse)').matches;
  } catch {
    return false;
  }
}

function readRaw() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

export function loadPrefs() {
  try {
    const raw = readRaw();
    const background = raw.background === DEFAULT_BACKGROUND || backgroundUrl(raw.background)
      ? raw.background : DEFAULT_BACKGROUND;
    const volume = typeof raw.volume === 'number' && raw.volume >= 0 && raw.volume <= 1
      ? raw.volume : DEFAULT_PREFS.volume;
    // Ein gespeichertes Aus ist immer eine eigene Wahl (der Standard war nie aus)
    const animations = typeof raw.animations === 'boolean' ? raw.animations : DEFAULT_PREFS.animations;
    const scene3dChoice = raw.scene3dChoice === true;
    const scene3d = scene3dChoice && raw.scene3d === true;
    const statsBgChoice = raw.statsBgChoice === true;
    const statsBgRotate = statsBgChoice && typeof raw.statsBgRotate === 'boolean' ? raw.statsBgRotate : DEFAULT_PREFS.statsBgRotate;
    // Früher ohne Merker gespeichert: ein Bild statt des Karos war sicher selbst gewählt
    const bgChoice = raw.bgChoice === true || background !== DEFAULT_BACKGROUND;
    return {
      background, volume, animations, scene3d, statsBgRotate, bgChoice,
      ...(statsBgChoice ? { statsBgChoice } : {}), ...(scene3dChoice ? { scene3dChoice } : {}),
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch { /* Komfort, kein Muss */ }
}

/** { prefs, setPref(key, value), openSettings() } — bereitgestellt von CrShell. */
export const CrPrefsContext = createContext({
  prefs: DEFAULT_PREFS,
  setPref: () => {},
  openSettings: () => {},
});

export const useCrPrefs = () => useContext(CrPrefsContext);
