// Persönliche Einstellungen (Hintergrund, Lautstärke) — erreichbar über das Zahnrad in Hub,
// Lobby und Spiel. Gilt nur für den eigenen Browser, siehe crPrefs.js.
import React from 'react';
import Modal from './Modal';
import Slider from './Slider';
import { CrSettings, CrMegaphone, CrCheck, CrStar, CrEye } from './CrIcons';
import Toggle from './Toggle';
import { useLanguage } from '../useLanguage';
import { BACKGROUNDS, DEFAULT_BACKGROUND, sparAnimationen, useCrPrefs } from './crPrefs';
import { playSound, setSoundVolume } from './sound';

const L = {
  de: {
    title: 'Einstellungen', background: 'Hintergrund', defaultBg: 'Standard (Karo)',
    backgroundNote: 'Gilt nur für dich — Mitspieler sehen ihren eigenen Hintergrund.',
    statsBgRotate: 'Wechselnd auf den Stats-Seiten', statsBgRotateNote: 'Auf den Stats-Seiten wechselt der Hintergrund von selbst durch alle Motive. Aus = dein gewählter Hintergrund.',
    noBgChoice: 'Noch nichts gewählt: Die Stats-Seiten zeigen „The Heist“, die Minigames das Karo.',
    sound: 'Lautstärke', mute: 'Stumm', test: 'Testen',
    animations: 'Animationen', animationsNote: 'Übergänge, aufploppende Karten und die Einblendung beim Spielstart.',
    scene3d: '3D-Ansicht', scene3dNote: 'Elixier Auktion, Pyramidendraft, Angel Royale, Blindes Karussell und Dunkles Labyrinth in 3D. Standard ist die 2D-Ansicht, in der man schneller pickt.',
    lite: 'Dein Gerät rechnet die Grafik ohne Grafikkarte. Animationen laufen deshalb in einer sparsamen Fassung: ohne Dauerschleifen, mit weniger Funken.',
  },
  en: {
    title: 'Settings', background: 'Background', defaultBg: 'Default (diamonds)',
    backgroundNote: 'Only for you — other players keep their own background.',
    statsBgRotate: 'Rotate on the stats pages', statsBgRotateNote: 'On the stats pages the background cycles through all artworks by itself. Off = your chosen background.',
    noBgChoice: 'Nothing chosen yet: the stats pages show “The Heist”, the minigames the diamonds.',
    sound: 'Volume', mute: 'Muted', test: 'Test',
    animations: 'Animations', animationsNote: 'Transitions, popping cards and the game-start splash.',
    scene3d: '3D view', scene3dNote: 'Elixir Auction, Pyramid Draft, Angel Royale, Shadow Carousel and Dark Maze in 3D. The default is the 2D view, which is quicker to pick in.',
    lite: 'Your device renders graphics without a graphics card, so animations run in a lighter version: no endless loops, fewer sparks.',
  },
  es: {
    title: 'Ajustes', background: 'Fondo', defaultBg: 'Estándar (rombos)',
    backgroundNote: 'Solo para ti — los demás jugadores ven su propio fondo.',
    statsBgRotate: 'Rotar en las páginas de estadísticas', statsBgRotateNote: 'En las páginas de estadísticas el fondo cambia solo entre todas las ilustraciones. Desactivado = tu fondo elegido.',
    noBgChoice: 'Aún no has elegido: las páginas de estadísticas muestran “The Heist”, los minijuegos los rombos.',
    sound: 'Volumen', mute: 'Silencio', test: 'Probar',
    animations: 'Animaciones', animationsNote: 'Transiciones, cartas que aparecen y la pantalla de inicio de partida.',
    scene3d: 'Vista 3D', scene3dNote: 'Elixir Auction, Draft de Pirámide, Pesca Royale, Carrusel de Sombras y Laberinto Oscuro en 3D. Por defecto se usa la vista 2D, en la que se elige más rápido.',
    lite: 'Tu dispositivo dibuja los gráficos sin tarjeta gráfica, por eso las animaciones usan una versión ligera: sin bucles continuos y con menos chispas.',
  },
};

function BgTile({ active, onClick, label, children }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} title={label}
      className={`cr-card-hover group relative aspect-video rounded-xl overflow-hidden border-[3px] ${
        active ? 'border-[var(--cr-arcade-gold)]' : 'border-[var(--cr-panel-edge)] hover:border-white/50'
      }`}>
      {children}
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 pt-4 pb-1 text-left font-cr text-[13px] text-white truncate">
        {label}
      </span>
      {active && <CrCheck size={20} className="absolute top-1.5 right-1.5 drop-shadow" />}
    </button>
  );
}

export default function CrSettingsModal({ onClose }) {
  const { lang } = useLanguage();
  const t = L[lang] || L.de;
  const { prefs, setPref } = useCrPrefs();
  const percent = Math.round(prefs.volume * 100);

  return (
    <Modal onClose={onClose} title={t.title} icon={<CrSettings size={24} />} size="md">
      <div>
        <div className="cr-section">
          <p className="cr-section-title mb-1">{t.background}</p>
          <p className="text-white/50 text-xs mb-3">{t.backgroundNote}</p>
          {!prefs.bgChoice && <p className="text-white/70 text-xs mb-3">{t.noBgChoice}</p>}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <BgTile active={prefs.bgChoice && prefs.background === DEFAULT_BACKGROUND} label={t.defaultBg}
              onClick={() => setPref('background', DEFAULT_BACKGROUND)}>
              <span className="absolute inset-0 cr-arcade-bg" />
            </BgTile>
            {BACKGROUNDS.map(bg => (
              <BgTile key={bg.id} active={prefs.bgChoice && prefs.background === bg.id} label={bg.name}
                onClick={() => setPref('background', bg.id)}>
                <img src={bg.thumb} alt="" loading="lazy" decoding="async"
                  className="absolute inset-0 w-full h-full object-cover" />
              </BgTile>
            ))}
          </div>
          <div className="flex items-center justify-between gap-4 mt-4">
            <div className="min-w-0">
              <p className="font-cr text-[15px] text-white">{t.statsBgRotate}</p>
              <p className="text-white/50 text-xs mt-1">{t.statsBgRotateNote}</p>
            </div>
            <Toggle checked={prefs.statsBgRotate} onChange={(v) => setPref('statsBgRotate', v)}
              accent="bg-green-500" aria-label={t.statsBgRotate} />
          </div>
        </div>

        <div className="cr-section">
          <p className="cr-section-title mb-3"><CrMegaphone size={24} />{t.sound}</p>
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <Slider
                value={percent}
                min={0} max={100} step={5}
                format={(v) => (v === 0 ? t.mute : `${v}%`)}
                accent="#ffc93c"
                aria-label={t.sound}
                onChange={(v) => {
                  setPref('volume', v / 100);
                  // Sofort hörbar machen, wie laut das jetzt ist
                  setSoundVolume(v / 100);
                  playSound('pick');
                }}
              />
            </div>
            <button type="button" onClick={() => playSound('win')}
              className="cr-arcade-icon-btn h-9 px-3 font-cr text-sm text-white shrink-0">
              {t.test}
            </button>
          </div>
        </div>

        {prefs.animations && sparAnimationen() && (
          <p className="text-amber-200/90 text-xs leading-relaxed border-[3px] border-[var(--cr-panel-edge)] rounded-xl px-3 py-2 bg-black/30">{t.lite}</p>
        )}

        <div className="cr-section">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="cr-section-title"><CrStar size={24} />{t.animations}</p>
              <p className="text-white/50 text-xs mt-1 pl-[34px]">{t.animationsNote}</p>
            </div>
            <Toggle checked={prefs.animations} onChange={(v) => setPref('animations', v)}
              accent="bg-green-500" aria-label={t.animations} />
          </div>
        </div>

        <div className="cr-section">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="cr-section-title"><CrEye size={24} />{t.scene3d}</p>
              <p className="text-white/50 text-xs mt-1 pl-[34px]">{t.scene3dNote}</p>
            </div>
            <Toggle checked={prefs.scene3d} onChange={(v) => setPref('scene3d', v)}
              accent="bg-green-500" aria-label={t.scene3d} />
          </div>
        </div>
      </div>
    </Modal>
  );
}
