// ui/Shell.jsx — Hülle des Partykellers: schmale Leiste mit Namen, Ton an/aus und dem Weg zurück zur Website.
// Darunter füllt der Saal (3D) den ganzen Rest des Fensters. Look und Klassen (sa-…) teilt er mit dem Spieleabend,
// aus dem der Partykeller hervorgegangen ist (Spieleabend/ui/theme.css).
import React, { useCallback, useEffect, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { Disc3, Maximize, Minimize, Volume2, VolumeX } from "lucide-react";
import { abonniere, isMuted, setMuted } from "../../Spieleabend/sound.js";
import "../../Spieleabend/ui/theme.css";
import { useFontLink } from "../../../components/shell/useFontLink";
import BackToSite from "../../../components/shell/BackToSite";

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Rubik:wght@400..900&display=swap";

// Vollbild (seit 27.11.2026, Nutzer: „Fullscreen-Option neben F11“): die ganze Seite, nicht nur der Saal — Musikvideo,
// Rückfragen und Fenster des Kellers liegen teils außerhalb seines Elements und wären sonst im Vollbild unsichtbar.
// iPhones können Vollbild nur für Videos: dort fehlt der Knopf.
const vollbildGeht = () => typeof document !== "undefined" && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const imVollbild = () => typeof document !== "undefined" && !!(document.fullscreenElement || document.webkitFullscreenElement);

function vollbildUmschalten() {
  const d = document;
  const fertig = imVollbild()
    ? (d.exitFullscreen || d.webkitExitFullscreen)?.call(d)
    : (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen)?.call(d.documentElement, { navigationUI: "hide" });
  // (lehnt der Browser ab — etwa ohne Klick —, bleibt alles, wie es ist; der Knopf zeigt den echten Stand)
  if (fertig && typeof fertig.catch === "function") fertig.catch(() => {});
}

export default function PkShell() {
  const [muted, setMutedState] = useState(isMuted);
  const [vollbild, setVollbild] = useState(imVollbild);
  useFontLink(FONT_HREF);
  useEffect(() => abonniere(() => setMutedState(isMuted())), []);
  useEffect(() => {
    const neu = () => setVollbild(imVollbild());
    document.addEventListener("fullscreenchange", neu);
    document.addEventListener("webkitfullscreenchange", neu);
    return () => {
      document.removeEventListener("fullscreenchange", neu);
      document.removeEventListener("webkitfullscreenchange", neu);
    };
  }, []);
  const toggleMute = useCallback(() => setMuted(!isMuted()), []);

  return (
    <div className="sa-game">
      <header className="sa-topbar">
        <div className="px-4 h-12 flex items-center gap-3">
          <Link to="/partykeller" className="sa-logo shrink-0" title="Neuen Partykeller öffnen">
            <Disc3 size={20} aria-hidden="true" /><span>Partykeller</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={toggleMute} className="sa-icon-btn" title={muted ? "Ton an" : "Ton aus"} aria-label={muted ? "Ton an" : "Ton aus"}>
              {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>
            {vollbildGeht() && (
              <button type="button" onClick={vollbildUmschalten} className="sa-icon-btn" title={vollbild ? "Vollbild beenden" : "Vollbild"} aria-label={vollbild ? "Vollbild beenden" : "Vollbild"} aria-pressed={vollbild}>
                {vollbild ? <Minimize size={17} /> : <Maximize size={17} />}
              </button>
            )}
            <BackToSite mitHerz className="sa-btn sa-btn-sm sa-btn-ghost" iconSize={15} />
          </div>
        </div>
      </header>
      <main className="flex-1 min-h-0 relative flex flex-col">
        <Outlet />
      </main>
    </div>
  );
}
