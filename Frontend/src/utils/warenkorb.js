// utils/warenkorb.js — Warenkorb des Ladens (Runde 60, 01.12.2026): Designs sammeln und in EINER Zahlung kaufen
// (Server: POST /api/laden/checkout { typ: "korb" }, Backend/laden/ladenDienst.js checkoutKorb). Der Korb liegt nur in
// diesem Browser (localStorage) — er ist eine Merkliste bis zur Kasse, kein Kauf; was man länger behalten will, gehört
// auf die Wunschliste (die hängt am Konto). Andere Tabs und der Partykeller (Kaufleiste der Umkleide) schreiben in
// denselben Korb; wer zusieht, bekommt Änderungen über useWarenkorb.
import { useSyncExternalStore } from "react";

const SCHLUESSEL = "laden-korb";
const EREIGNIS = "laden-korb";
/** höchstens so viele Designs in einer Zahlung (wie Backend/laden/ladenDienst.js KORB_MAX; der Katalog nennt es als korbMax) */
export const KORB_MAX = 20;

let stand = null; // zuletzt gelesene Liste — dieselbe Referenz, solange sich nichts ändert (useSyncExternalStore)
let roh = null;

function lies() {
  let text = "[]";
  try { text = localStorage.getItem(SCHLUESSEL) || "[]"; } catch { /* ohne Speicher: Korb nur in diesem Tab */ if (stand) return stand; }
  if (text === roh && stand) return stand;
  roh = text;
  try {
    const liste = JSON.parse(text);
    stand = Array.isArray(liste) ? [...new Set(liste.filter((id) => typeof id === "string" && id.length <= 80))].slice(0, KORB_MAX) : [];
  } catch { stand = []; }
  return stand;
}

function schreibe(liste) {
  stand = liste;
  roh = JSON.stringify(liste);
  try { localStorage.setItem(SCHLUESSEL, roh); } catch { /* bleibt im Speicher dieses Tabs */ }
  window.dispatchEvent(new Event(EREIGNIS));
}

/** IDs im Korb, in der Reihenfolge des Hineinlegens */
export const korbInhalt = () => lies();

/** Design in den Korb. @returns {"ok"|"schon"|"voll"} */
export function legeInKorb(artikelId) {
  const liste = lies();
  if (liste.includes(artikelId)) return "schon";
  if (liste.length >= KORB_MAX) return "voll";
  schreibe([...liste, artikelId]);
  return "ok";
}

export function nimmAusKorb(artikelId) {
  const liste = lies();
  if (liste.includes(artikelId)) schreibe(liste.filter((id) => id !== artikelId));
}

/** Korb leeren — ganz, oder nur diese IDs (nach einem Kauf: was bezahlt ist) */
export function leereKorb(nur = null) {
  const liste = lies();
  const neu = nur ? liste.filter((id) => !nur.includes(id)) : [];
  if (neu.length !== liste.length) schreibe(neu);
}

function beobachte(fn) {
  window.addEventListener(EREIGNIS, fn);
  window.addEventListener("storage", fn); // anderer Tab
  return () => { window.removeEventListener(EREIGNIS, fn); window.removeEventListener("storage", fn); };
}
const LEER = [];

/** Der Korb als Liste von IDs; rendert neu, wenn er sich ändert (auch aus einem anderen Tab) */
export function useWarenkorb() {
  return useSyncExternalStore(beobachte, lies, () => LEER);
}
