// ui/KaraokeWahl.jsx — am Bildschirm einer Karaoke-Kabine (ansehen und E): ein Lied einlegen oder das laufende
// beenden. Ein Lied ist ein YouTube-Link — am besten ein Karaoke-Video mit Text. Der Server prüft den Link und
// dass man in der Kabine steht (Backend/partykeller/keller.js `kabine`).
import React, { useEffect, useRef, useState } from "react";
import { Mic, Play, Square, X } from "lucide-react";

/**
 * @param {{ name: string, video: { titel: string, von: string } | null, sprachAn: boolean,
 *   onLied: (link: string) => void, onStopp: () => void, onZu: () => void }} props
 */
export default function KaraokeWahl({ name, video, sprachAn, onLied, onStopp, onZu }) {
  const [link, setLink] = useState("");
  const feld = useRef(null);
  useEffect(() => {
    feld.current?.focus();
  }, []);
  return (
    <div
      className="sa-menue-hintergrund"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onZu();
      }}
    >
      <form
        className="sa-panel pk-karaoke-wahl"
        role="dialog"
        aria-modal="true"
        aria-label={`Karaoke, ${name}`}
        onSubmit={(e) => {
          e.preventDefault();
          if (!link.trim()) return;
          onLied(link.trim());
          onZu();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onZu();
          }
        }}
      >
        <header>
          <b>Karaoke · {name}</b>
          <button type="button" className="sa-btn sa-btn-ghost sa-btn-sm" onClick={onZu} aria-label="Schließen">
            <X size={15} />
          </button>
        </header>
        {video ? (
          <p className="pk-karaoke-laeuft">
            <span>Läuft: <b>{video.titel || "Lied wird geladen …"}</b></span>
            <small>eingelegt von {video.von}</small>
          </p>
        ) : (
          <p className="pk-karaoke-laeuft"><span>Gerade läuft nichts.</span></p>
        )}
        <label htmlFor="pk-karaoke-link">YouTube-Link</label>
        <div className="pk-karaoke-reihe">
          <input id="pk-karaoke-link" ref={feld} type="text" value={link} maxLength={300} autoComplete="off" placeholder="https://www.youtube.com/watch?v=…" onChange={(e) => setLink(e.target.value)} />
          <button type="submit" className="sa-btn" disabled={!link.trim()}>
            <Play size={15} /><span>{video ? "Stattdessen spielen" : "Spielen"}</span>
          </button>
        </div>
        <small>Such auf YouTube nach dem Lied und dem Wort „Karaoke“ und füg den Link hier ein. Das Lied hören nur die Leute in dieser Kabine.</small>
        {!sprachAn && (
          <small className="pk-karaoke-tipp"><Mic size={13} /> Damit die anderen dich singen hören: Sprachchat im Menü unter „Ton“ einschalten.</small>
        )}
        {video && (
          <button type="button" className="sa-btn sa-btn-ghost" onClick={() => { onStopp(); onZu(); }}>
            <Square size={14} /><span>Lied beenden</span>
          </button>
        )}
      </form>
    </div>
  );
}
