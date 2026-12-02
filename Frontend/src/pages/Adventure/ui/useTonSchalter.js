// ui/useTonSchalter.js — Ton an/aus samt gemerkter Lautstärke. Benutzt von VolumeControl.jsx (Spiel) und vom Ton-Knopf in der
// Kopfzeile der Website über dem Menü (Shell.jsx). „Ton aus“ merkt sich die Lautstärke davor in volumeBefore, „Ton an“ holt sie
// zurück (ui/settings.js).
import { useEffect, useState } from "react";
import { getSettings, updateSettings, subscribeSettings } from "./settings.js";

// Lautstärke für „Ton an“, wenn vorher nichts gemerkt wurde
const FALLBACK_VOLUME = 0.35;

export function useTonSchalter() {
  const [s, setS] = useState(getSettings);
  useEffect(() => subscribeSettings(setS), []);
  const pct = Math.round((s.volume || 0) * 100);
  const silent = pct === 0;
  const toggle = () => {
    if (silent) updateSettings({ volume: s.volumeBefore > 0 ? s.volumeBefore : FALLBACK_VOLUME });
    else updateSettings({ volume: 0, volumeBefore: s.volume });
  };
  return { pct, silent, toggle };
}
