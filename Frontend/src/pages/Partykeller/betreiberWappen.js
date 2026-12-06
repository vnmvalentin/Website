// betreiberWappen.js — das Zeichen des Betreibers: Wappen mit Krone (Runde 74 am Namensschild, ui/BetreiberAbzeichen.jsx;
// Runde 75 brennend auf der Brust und im Bannkreis des Höllenfürsten, scene/hoellenfuerst.js). Ein Ort für die Form,
// damit Abzeichen und Skin dasselbe Zeichen tragen. Maße im Feld 24 × 24 (wie ein SVG-Symbol). Rein, ohne React.

/** Umriss des Wappens (SVG-Pfad im Feld 24 × 24) */
export const SCHILD = "M12 2.4 L20.2 5.5 V11.4 C20.2 16.3 16.7 19.9 12 21.7 C7.3 19.9 3.8 16.3 3.8 11.4 V5.5 Z";
/** Krone im Wappen: Ecken als „x,y x,y …“ (SVG-polygon) */
export const KRONE = "7.4,15.6 7.4,9.8 9.7,12.3 12,8.2 14.3,12.3 16.6,9.8 16.6,15.6";
/** Stein in der Krone: Mitte und Radius */
export const STEIN = { x: 12, y: 13.6, r: 1.15 };
/** Die Krone als Liste von Punkten [[x, y], …] (für eine Leinwand) */
export const kronePunkte = () => KRONE.split(" ").map((p) => p.split(",").map(Number));
