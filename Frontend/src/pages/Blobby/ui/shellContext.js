// shellContext.js — was Seiten von der Blobby-Hülle (Shell.jsx) brauchen: das Fenster „Steuerung & Regeln" und welches
// der beiden Spiele gerade läuft. Blobby Volley (klassisch, von der Seite) und Blobby 3D (Blick von hinter dem eigenen Blob) sind seit dem
// 18.11.2026 zwei Spiele mit eigener Adresse; Raum, Server und Hülle teilen sie sich.
import { createContext, useContext } from "react";

/** Adresse und Name je Spiel */
export const SPIEL = Object.freeze({
  klassisch: { drei: false, basis: "/blobby", titel: "Blobby Volley" },
  drei: { drei: true, basis: "/blobby-3d", titel: "Blobby 3D" },
});
export const spielVonFeld = (field) => (field === "beach" ? SPIEL.drei : SPIEL.klassisch);

export const ShellContext = createContext({ openHelp: () => {}, setzeSpiel: () => {}, ...SPIEL.klassisch });
export const useBlobbyShell = () => useContext(ShellContext);
