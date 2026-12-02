// ui/Shell.jsx — Hülle von adVentures: eigenes Spiel statt Website-Seite. Oben die Kopfzeile der Website mit Ton an/aus;
// sobald ein Lauf läuft, verschwindet sie (setImmersive), damit das Spielfeld die ganze Höhe bekommt.
import React, { useMemo, useState } from "react";
import { Outlet } from "react-router-dom";
import { ShellContext } from "./shellContext.js";
import { Volume2, VolumeX } from "lucide-react";
import { useTonSchalter } from "./useTonSchalter.js";
import "./theme.css";
import { useFontLink } from "../../../components/shell/useFontLink";
import SiteKopf, { KopfKnopf } from "../../../components/SiteKopf.jsx";
import { HUELLE_TEXTE } from "../../../components/huelleTexte.js";
import { useLanguage } from "../../../i18n/language.js";
import { adventureKonto } from "../konto.js";

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Silkscreen:wght@400;700&family=Tiny5&display=swap";

export default function AdventureShell() {
  const [immersive, setImmersive] = useState(false);
  // Sprache der Website-Kopfzeile im Hauptmenü
  const { lang: siteLang } = useLanguage({ supported: HUELLE_TEXTE.langs });
  // Ton an/aus in der Kopfzeile; die Lautstärke selbst stellt man im Spiel ein (Leiste oben rechts, Pausenmenü)
  const ton = useTonSchalter();

  // Schrift einmal laden (per <link>, ein @import landet im Build mitten in der CSS)
  useFontLink(FONT_HREF);

  // Läufe, Erfolge und Bestwerte am Konto der Website (kontoStand.js)
  adventureKonto.useAnbindung();

  const ctx = useMemo(() => ({ setImmersive }), []);

  return (
    <ShellContext.Provider value={ctx}>
      <div className="av-game h-[100dvh] flex flex-col overflow-hidden">
        {/* Außerhalb eines Laufs (Menü, Vorbereitung): die Kopfzeile der Website, Ton an/aus rechts darin. Im Lauf
            gar keine Leiste (setImmersive). Bis 20.11.2026 stand hier eine eigene Pixel-Leiste mit „Website“. */}
        {!immersive && (
          <SiteKopf lang={siteLang} anmeldung="konto" navAb="lg" kompakt extra={(
            <KopfKnopf onClick={ton.toggle} icon={ton.silent ? VolumeX : Volume2} label={ton.silent ? "Ton an" : "Ton aus"} />
          )} />
        )}
        <main className="flex-1 min-h-0 flex flex-col">
          <Outlet />
        </main>
      </div>
    </ShellContext.Provider>
  );
}
