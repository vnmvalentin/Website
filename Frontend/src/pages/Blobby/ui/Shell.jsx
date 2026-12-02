// ui/Shell.jsx — Hülle aller Seiten von Blobby Volley und Blobby 3D (Prop `drei`): eigenes Spiel statt Website-Seite. Statt Kopf- und Fußzeile der Website
// eine schmale Strandleiste (Logo = Hauptmenü, Steuerung & Regeln, zurück zur Website). Der Look steht in theme.css.
import React, { useCallback, useMemo, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import SiteKopf from "../../../components/SiteKopf.jsx";
import { HUELLE_TEXTE } from "../../../components/huelleTexte.js";
import { useLanguage } from "../../../i18n/language.js";
import { Keyboard } from "lucide-react";
import HelpDialog from "./HelpDialog.jsx";
import { ShellContext, SPIEL } from "./shellContext.js";
import "./theme.css";
import { useFontLink } from "../../../components/shell/useFontLink";
import BackToSite from "../../../components/shell/BackToSite";
import { blobbyKonto } from "../konto.js";

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Lilita+One&family=Rubik:wght@400;500;600;700&display=swap";

export default function BlobbyShell({ drei = false }) {
  const [helpOpen, setHelpOpen] = useState(false);
  // Welches Spiel: von der Adresse. Ein Raum kann es umstellen (alter Link auf eine Partie des anderen Spiels).
  const [spiel, setzeSpiel] = useState(drei ? SPIEL.drei : SPIEL.klassisch);

  // Schriften einmal laden (siehe theme.css, warum nicht per @import)
  useFontLink(FONT_HREF);

  // Partien und Siege am Konto (kontoStand.js)
  blobbyKonto.useAnbindung();

  // Im Hauptmenü (/blobby, /blobby-3d) steht die Kopfzeile der Website, im Raum die Strandleiste
  const { pathname } = useLocation();
  const imMenue = pathname.replace(/\/+$/, "") === spiel.basis;
  const { lang: siteLang } = useLanguage({ supported: HUELLE_TEXTE.langs });

  const openHelp = useCallback(() => setHelpOpen(true), []);
  const ctx = useMemo(() => ({ openHelp, setzeSpiel, ...spiel }), [openHelp, spiel]);

  return (
    <ShellContext.Provider value={ctx}>
      <div className="bv-game flex flex-col">
        {/* Hauptmenü: die Kopfzeile der Website (seit 20.11.2026, Probe für alle Spiele) — immer 56 px hoch, weil der Strand
            dahinter bei top-14 beginnt (BlobbyPage.jsx). Im Raum und im Spiel bleibt die schmale Strandleiste. */}
        {imMenue ? (
          <SiteKopf lang={siteLang} anmeldung="konto" navAb="lg" kompakt className="sticky top-0" />
        ) : (
        <header className="bv-topbar">
          <div className="max-w-[1400px] mx-auto px-4 h-14 flex items-center gap-3">
            <Link to={spiel.basis} className="bv-logo shrink-0" title="Hauptmenü">Blobby <b>{spiel.drei ? "3D" : "Volley"}</b></Link>
            <div className="ml-auto flex items-center gap-2">
              <button type="button" onClick={openHelp} className="bv-btn bv-btn-sm bv-btn-ghost" title="Steuerung und Regeln">
                <Keyboard size={15} /><span className="hidden sm:inline">Steuerung &amp; Regeln</span>
              </button>
              <BackToSite mitHerz className="bv-btn bv-btn-sm bv-btn-ghost" iconSize={15} />
            </div>
          </div>
        </header>
        )}
        <main className="flex-1 relative flex flex-col">
          <Outlet />
        </main>
        <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} drei={spiel.drei} />
      </div>
    </ShellContext.Provider>
  );
}
