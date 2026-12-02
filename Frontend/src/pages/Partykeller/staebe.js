// staebe.js — Leuchtstäbe, die man im Partykeller in die Hände nimmt (Menü → Blob oder Taste L).
//
// Der Server (Backend/partykeller/keller.js STAB_MAX) kennt nur eine Zahl je Person: 0 = keine, sonst die Nummer der
// Farbe aus dieser Liste (ab 1). Die Reihenfolge hier nicht ändern — sonst halten Leute, die schon im Saal stehen,
// plötzlich eine andere Farbe. Neue Farben hinten anhängen und STAB_MAX im Backend mitziehen.
export const STAEBE = [
  { name: "Grün", farbe: "#3dff6e" },
  { name: "Pink", farbe: "#ff3fa4" },
  { name: "Blau", farbe: "#3fa9ff" },
  { name: "Gelb", farbe: "#ffe53b" },
  { name: "Orange", farbe: "#ff8a1e" },
  { name: "Rot", farbe: "#ff3b3b" },
  { name: "Weiß", farbe: "#f2f6ff" },
  // läuft langsam durch alle Farben, die beiden Stäbe gegeneinander versetzt
  { name: "Regenbogen", farbe: null },
  { name: "Lila", farbe: "#b44dff" },
];

/** Geprüfte Nummer eines Stabs: 0 (keine) bis STAEBE.length; alles andere wird 0. */
export const stabNr = (v) => (Number.isInteger(v) && v >= 0 && v <= STAEBE.length ? v : 0);
