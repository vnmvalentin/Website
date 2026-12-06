// stimmEffekt.js — Zeichen und ein Satz zum Klang je Stimm-Effekt (Ids wie sprach.js FILTER). Gebraucht vom Stimm-Rad
// (Taste J, ui/StimmRad.jsx), der Leiste unten (ui/Hotbar.jsx) und der App „Sprachchat“ im Menü (ui/KellerMenue.jsx).
// (Runde 80 bis 85 stand die Auswahl auf dem Startbildschirm des Tablets — seit Runde 86, Nutzer 4.12.2026, auf einer
// eigenen Taste wie die Tänze.)
// Die Sätze beschreiben, was sprachchat.js mit der Stimme macht: Telefon = Hoch- und Tiefpass mit etwas Verzerrung,
// Megafon = Bandpass stark verzerrt, Roboter = Ringmodulator mit 52 Hz, Hall = Nachhall eines großen Raums,
// Unter Wasser = starker Tiefpass.
import { AudioLines, Bot, Megaphone, Mic, Phone, Waves } from "lucide-react";
import { FILTER, filterId } from "./sprach.js";

export const EFFEKT_ICON = { normal: Mic, telefon: Phone, megafon: Megaphone, roboter: Bot, hall: AudioLines, dumpf: Waves };
export const EFFEKT_TEXT = {
  normal: "Deine Stimme, wie sie ist",
  telefon: "Dünn und leicht kratzig wie am Hörer",
  megafon: "Laut und verzerrt wie durchs Megafon",
  roboter: "Blechern schnarrend wie ein Roboter",
  hall: "Mit Nachhall wie in einer großen Halle",
  dumpf: "Dumpf, als wärst du unter Wasser",
};

/** Ein Effekt zum Anzeigen → { id, name, Icon, text } (Unbekanntes wird „Normal“). */
export function effekt(id) {
  const f = FILTER.find((x) => x.id === filterId(id)) || FILTER[0];
  return { ...f, Icon: EFFEKT_ICON[f.id] || Mic, text: EFFEKT_TEXT[f.id] || "" };
}
