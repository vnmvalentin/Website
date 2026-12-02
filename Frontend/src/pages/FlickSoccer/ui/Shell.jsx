// ui/Shell.jsx — Hülle aller Flick-Soccer-Seiten: eigenes Spiel statt Website-Seite. Schmale Leiste mit Logo
// (= Hauptmenü), Profil, Regeln, Ton an/aus und dem Weg zurück zur Website. Der Look steht in theme.css.
// Die Hülle besitzt die gemerkten Einstellungen (prefs.js), damit Menü, Profil-Fenster und Online-Raum denselben
// Stand sehen.
import React, { useCallback, useMemo, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { BookOpen, Trophy, UserRound, Volume2, VolumeX } from "lucide-react";
import RulesDialog from "./RulesDialog.jsx";
import ProfileDialog from "./ProfileDialog.jsx";
import { ShellContext } from "./shellContext.js";
import { isMuted, setMuted } from "../sound.js";
import { loadPrefs, savePrefs } from "../prefs.js";
import { flickKonto } from "../konto.js";
import "./theme.css";
import { useFontLink } from "../../../components/shell/useFontLink";
import BackToSite from "../../../components/shell/BackToSite";
import SiteKopf, { KopfKnopf } from "../../../components/SiteKopf.jsx";
import { HUELLE_TEXTE } from "../../../components/huelleTexte.js";
import { useLanguage } from "../../../i18n/language.js";

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,400..900;1,62..125,400..900&display=swap";

export default function FlickShell() {
  const [rulesOpen, setRulesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [muted, setMutedState] = useState(isMuted);
  const [prefs, setPrefs] = useState(loadPrefs);

  // Schriften einmal laden (ein @import landet im Build mitten in der CSS-Datei, wo Browser ihn ignorieren)
  useFontLink(FONT_HREF);

  // Fortschritt am Konto; kam ein Stand vom Konto, die Einstellungen neu prüfen (Designs können jetzt frei sein)
  flickKonto.useAnbindung(() => setPrefs(loadPrefs()));

  const updatePrefs = useCallback((patch) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      savePrefs(next);
      return next;
    });
  }, []);
  const openRules = useCallback(() => setRulesOpen(true), []);
  const openProfile = useCallback(() => setProfileOpen(true), []);
  const closeProfile = useCallback(() => setProfileOpen(false), []);
  const toggleMute = useCallback(() => {
    const next = !isMuted();
    setMuted(next);
    setMutedState(next);
  }, []);
  // Im Hauptmenü die Kopfzeile der Website (mit den Knöpfen des Spiels), im Spiel die eigene Leiste
  const imMenue = useLocation().pathname.replace(/\/+$/, "") === "/flick-soccer";
  // Sprache der Website-Kopfzeile im Hauptmenü
  const { lang: siteLang } = useLanguage({ supported: HUELLE_TEXTE.langs });
  const ctx = useMemo(
    () => ({ openRules, openProfile, prefs, updatePrefs, muted, toggleMute }),
    [openRules, openProfile, prefs, updatePrefs, muted, toggleMute],
  );

  return (
    <ShellContext.Provider value={ctx}>
      <div className="fk-game flex flex-col">
        {imMenue ? (
          <SiteKopf lang={siteLang} anmeldung="konto" navAb="lg" kompakt className="sticky top-0" extra={(
            <>
              <KopfKnopf to="/flick-soccer/turnier" icon={Trophy} label="Turniere" />
              <KopfKnopf onClick={openProfile} icon={UserRound} label="Profil" title="Profil: Name, Design, Statistik" />
              <KopfKnopf onClick={openRules} icon={BookOpen} label="Regeln" />
              <KopfKnopf onClick={toggleMute} icon={muted ? VolumeX : Volume2} label={muted ? "Ton an" : "Ton aus"} />
            </>
          )} />
        ) : (
        <header className="fk-topbar">
          <div className="max-w-[1400px] mx-auto px-4 h-14 flex items-center gap-3">
            <Link to="/flick-soccer" className="fk-logo shrink-0" title="Hauptmenü"><span className="fk-logo-mark" aria-hidden="true" />Flick Soccer</Link>
            <div className="ml-auto flex items-center gap-2">
              <Link to="/flick-soccer/turnier" className="fk-btn fk-btn-sm fk-btn-ghost" title="Turniere">
                <Trophy size={15} /><span className="hidden sm:inline">Turniere</span>
              </Link>
              <button type="button" onClick={openProfile} className="fk-btn fk-btn-sm fk-btn-ghost" title="Profil: Name, Design, Statistik">
                <UserRound size={15} /><span className="hidden sm:inline">Profil</span>
              </button>
              <button type="button" onClick={openRules} className="fk-btn fk-btn-sm fk-btn-ghost" title="Regeln">
                <BookOpen size={15} /><span className="hidden sm:inline">Regeln</span>
              </button>
              <button type="button" onClick={toggleMute} className="fk-icon-btn" title={muted ? "Ton an" : "Ton aus"} aria-label={muted ? "Ton an" : "Ton aus"}>
                {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
              </button>
              <BackToSite mitHerz className="fk-btn fk-btn-sm fk-btn-ghost" iconSize={15} />
            </div>
          </div>
        </header>
        )}
        <main className="flex-1 relative flex flex-col">
          <Outlet />
        </main>
        <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />
        {profileOpen && <ProfileDialog onClose={closeProfile} prefs={prefs} updatePrefs={updatePrefs} />}
      </div>
    </ShellContext.Provider>
  );
}
