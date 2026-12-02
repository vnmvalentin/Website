// ui/Shell.jsx — Hülle aller Worldflip-Seiten: eigenes Spiel statt Website-Seite. Schmale Leiste mit Logo
// (= Hauptmenü), Regeln, Ton an/aus mit Lautstärkeregler und dem Weg zurück zur Website. Der Look steht in theme.css.
// Die Hülle besitzt die gemerkten Einstellungen (prefs.js), damit Menü, Spiel und Online-Raum denselben Stand sehen.
import React, { useCallback, useMemo, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { BookOpen, Volume2, VolumeX } from "lucide-react";
import RulesDialog from "./RulesDialog.jsx";
import { ShellContext } from "./shellContext.js";
import { getVolume, isMuted, setMuted, setVolume } from "../sound.js";
import { loadPrefs, savePrefs } from "../prefs.js";
import "./theme.css";
import { useFontLink } from "../../../components/shell/useFontLink";
import BackToSite from "../../../components/shell/BackToSite";
import SiteKopf, { KopfKnopf } from "../../../components/SiteKopf.jsx";
import { HUELLE_TEXTE } from "../../../components/huelleTexte.js";
import { useLanguage } from "../../../i18n/language.js";
import { worldflipKonto } from "../konto.js";

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Rubik:wght@400..900&display=swap";

export default function WfShell() {
  const [rulesOpen, setRulesOpen] = useState(false);
  const [muted, setMutedState] = useState(isMuted);
  const [volume, setVolumeState] = useState(() => Math.round(getVolume() * 100));
  const [prefs, setPrefs] = useState(loadPrefs);

  // Schrift einmal laden (ein @import landet im Build mitten in der CSS-Datei, wo Browser ihn ignorieren)
  useFontLink(FONT_HREF);

  // Runden und Siege am Konto (kontoStand.js)
  worldflipKonto.useAnbindung();

  const updatePrefs = useCallback((patch) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      savePrefs(next);
      return next;
    });
  }, []);
  const openRules = useCallback(() => setRulesOpen(true), []);
  const closeRules = useCallback(() => setRulesOpen(false), []);
  const toggleMute = useCallback(() => {
    const next = !isMuted();
    setMuted(next);
    setMutedState(next);
    // Ton an bei Regler auf 0: wieder hörbar machen
    if (!next && getVolume() === 0) {
      setVolume(0.5);
      setVolumeState(50);
    }
  }, []);
  // Regler bewegen hebt die Stummschaltung auf
  const changeVolume = useCallback((e) => {
    const v = Number(e.target.value);
    setVolume(v / 100);
    setVolumeState(v);
    if (v > 0 && isMuted()) {
      setMuted(false);
      setMutedState(false);
    }
  }, []);
  const silent = muted || volume === 0;
  const ctx = useMemo(() => ({ openRules, prefs, updatePrefs }), [openRules, prefs, updatePrefs]);
  // Im Hauptmenü die Kopfzeile der Website (mit Regeln und Ton), im Spiel die eigene Leiste
  const imMenue = useLocation().pathname.replace(/\/+$/, "") === "/worldflip";
  // Sprache der Website-Kopfzeile im Hauptmenü
  const { lang: siteLang } = useLanguage({ supported: HUELLE_TEXTE.langs });


  return (
    <ShellContext.Provider value={ctx}>
      <div className="wf-game flex flex-col">
        {imMenue ? (
          <SiteKopf lang={siteLang} anmeldung="konto" navAb="lg" kompakt className="sticky top-0" extra={(
            <>
              <KopfKnopf onClick={openRules} icon={BookOpen} label="Regeln" />
              <KopfKnopf onClick={toggleMute} icon={silent ? VolumeX : Volume2} label={muted ? "Ton an" : "Ton aus"} />
            </>
          )} />
        ) : (
        <header className="wf-topbar">
          <div className="max-w-[1400px] mx-auto px-4 h-14 flex items-center gap-3">
            <Link to="/worldflip" className="wf-logo shrink-0" title="Hauptmenü">
              <span className="wf-logo-mark" aria-hidden="true"><i /><i /><i /><i /></span>Worldflip
            </Link>
            <div className="ml-auto flex items-center gap-2">
              <button type="button" onClick={openRules} className="wf-btn wf-btn-sm wf-btn-ghost" title="Regeln">
                <BookOpen size={15} /><span className="hidden sm:inline">Regeln</span>
              </button>
              <button type="button" onClick={toggleMute} className="wf-icon-btn" title={muted ? "Ton an" : "Ton aus"} aria-label={muted ? "Ton an" : "Ton aus"}>
                {silent ? <VolumeX size={17} /> : <Volume2 size={17} />}
              </button>
              <input
                type="range" min="0" max="100" step="5" value={muted ? 0 : volume} onChange={changeVolume}
                className="wf-volume hidden sm:block" aria-label="Lautstärke" title={`Lautstärke ${muted ? 0 : volume} %`}
              />
              <BackToSite mitHerz className="wf-btn wf-btn-sm wf-btn-ghost" iconSize={15} />
            </div>
          </div>
        </header>
        )}
        <main className="flex-1 relative flex flex-col">
          <Outlet />
        </main>
        <RulesDialog open={rulesOpen} onClose={closeRules} />
      </div>
    </ShellContext.Provider>
  );
}
