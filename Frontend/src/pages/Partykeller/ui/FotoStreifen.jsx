// ui/FotoStreifen.jsx — der fertige Streifen aus der Fotobox: ansehen und herunterladen. Das Bild ist im eigenen
// Browser entstanden (scene/saalSzene.js, ../fotobox.js) und geht nirgends hin, solange man es nicht selbst speichert.
import React, { useEffect } from "react";
import { Download, X } from "lucide-react";

/** @param {{ bild: string, onZu: () => void }} props bild: der Streifen als Daten-Adresse (JPEG) */
export default function FotoStreifen({ bild, onZu }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onZu();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onZu]);
  const datum = new Date().toISOString().slice(0, 10);
  return (
    <div
      className="sa-rad"
      role="dialog"
      aria-label="Dein Streifen aus der Fotobox"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onZu();
      }}
    >
      <div className="pk-tanz-kasten pk-foto">
        <b>Dein Streifen aus der Fotobox</b>
        <img src={bild} alt="Vier Bilder aus der Fotobox untereinander" />
        <div className="pk-foto-knoepfe">
          <a className="sa-btn" href={bild} download={`partykeller-fotobox-${datum}.jpg`}>
            <Download size={16} /><span>Herunterladen</span>
          </a>
          <button type="button" className="sa-btn sa-btn-ghost" onClick={onZu}>
            <X size={16} /><span>Schließen</span>
          </button>
        </div>
      </div>
    </div>
  );
}
