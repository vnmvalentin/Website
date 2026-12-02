// ToolParts.jsx — was Seiten in der Tool-Hülle benutzen.
//
// <ToolScroll>: für Seiten, die ganz normal scrollen (Bingo, Anmelde-Fassungen). Werkzeuge mit eigener
//   Arbeitsfläche über die ganze Höhe (Twitch-Overlays, Discord, Win Challenge) nehmen stattdessen h-full.
import React from "react";
import LegalFooter from "../LegalFooter";

export function ToolScroll({ className = "", children }) {
  return (
    <div className="h-full overflow-y-auto custom-scrollbar">
      <div className={`p-4 md:p-8 ${className}`}>
        {children}
        <LegalFooter />
      </div>
    </div>
  );
}
