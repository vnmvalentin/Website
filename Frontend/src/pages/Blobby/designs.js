// designs.js — Stoff des eigenen Blobs, Ball und Platz aus dem Laden (Backend/laden/katalog.js, Spiel „blobby“).
// Rein, ohne React und Netz; das Accessoire (Brille, Hut) steht daneben in zier.js.
//
// Jedes Design ist eine kleine Zahl (Index in seiner Liste). Der Server reicht sie nur weiter
// (Backend/blobby/socket.js: cleanLook); gezeichnet wird in malen.js (Flächen für 2D und 3D), platz2d.js und platz3d.js.
// Neue Einträge immer hinten anhängen — gespeicherte Wahl und Server zählen nach Index.
//
// Wer sieht was? Den Stoff trägt der eigene Blob, alle im Raum sehen ihn. Ball und Platz gibt es nur einmal im Bild:
// Man sieht immer die eigene Wahl; wer keine getroffen hat, sieht die des ersten Spielers, der eine hat (gezeigt()).
//
// Seit 4.12.2026 verkauft der Laden nur noch Ball und Platz (für Blobby 3D). Die Stoffe stehen dort unter AUSGELAUFEN:
// Wer einen hat, wählt ihn in Blobby Volley weiter und trägt dasselbe Muster am Blob (Worldflip/skins.js LADEN_MUSTER).
import { ladenBesitzSofort } from "../../utils/spielstand.js";

export const ARTEN = Object.freeze({
  stoff: {
    titel: "Stoff",
    schluessel: "blobby_stoff",
    liste: Object.freeze([
      { name: "Ohne" },
      { name: "Wackelpudding", laden: "bv-stoff-pudding" },
      { name: "Tiger", laden: "bv-stoff-tiger" },
      { name: "Donut", laden: "bv-stoff-donut" },
      { name: "Ringel", laden: "bv-stoff-ringel" },
      { name: "Strick", laden: "bv-stoff-strick" },
      { name: "Kuhflecken", laden: "bv-stoff-flecken" },
    ]),
  },
  ball: {
    titel: "Ball",
    schluessel: "blobby_ball",
    liste: Object.freeze([
      { name: "Volleyball" },
      { name: "Wasserball", laden: "bv-ball-wasserball" },
      { name: "Melone", laden: "bv-ball-melone" },
      { name: "Discokugel", laden: "bv-ball-disco" },
      { name: "Schneeball", laden: "bv-ball-schnee" },
      { name: "Kugelfisch", laden: "bv-ball-kugelfisch" },
    ]),
  },
  platz: {
    titel: "Platz",
    schluessel: "blobby_platz",
    liste: Object.freeze([
      { name: "Strand" },
      { name: "Nachtstrand", laden: "bv-platz-nacht" },
      { name: "Schneefeld", laden: "bv-platz-schnee" },
      { name: "Freibad", laden: "bv-platz-freibad" },
    ]),
  },
});
export const ART_IDS = Object.freeze(Object.keys(ARTEN));
/** Gleiche Grenze wie der Server (cleanLook) */
export const DESIGN_MAX = 31;

/** Alle Einträge aus dem Laden, über alle Arten (für Tests und den Hinweis im Menü) */
export const LADEN_DESIGNS = Object.freeze(ART_IDS.flatMap((art) => ARTEN[art].liste.filter((e) => e.laden)));

/** Zahl prüfen (fremde Spieler: was der Server schickt) — unbekannt = Standard */
export const sauberDesign = (art, n) => (Number.isInteger(n) && n >= 0 && n < ARTEN[art].liste.length ? n : 0);

/** Darf man dieses Design selbst wählen? besitz: Set gekaufter Laden-Artikel */
export const designErlaubt = (art, n, besitz) => {
  const e = ARTEN[art]?.liste[n];
  if (!e) return false;
  return !e.laden || !!besitz?.has?.(e.laden);
};

/** Die eigene Wahl: gemerkt im Browser, nur solange gekauft (sonst Standard) */
export function eigenesDesign(art, speicher = globalThis.localStorage, besitz = ladenBesitzSofort("blobby", speicher)) {
  let n = 0;
  try {
    n = Number(speicher.getItem(ARTEN[art].schluessel));
  } catch {
    n = 0;
  }
  const s = sauberDesign(art, n);
  return designErlaubt(art, s, besitz) ? s : 0;
}

export function merkeDesign(art, n, speicher = globalThis.localStorage) {
  try {
    speicher.setItem(ARTEN[art].schluessel, String(sauberDesign(art, n)));
  } catch { /* privates Fenster */ }
}

/** Was beim Erstellen und Beitreten an den Server geht: { stoff, ball, platz } */
export function eigenerLook(speicher = globalThis.localStorage) {
  const besitz = ladenBesitzSofort("blobby", speicher);
  return Object.fromEntries(ART_IDS.map((art) => [art, eigenesDesign(art, speicher, besitz)]));
}

/**
 * Ball oder Platz, den dieses Bild zeigt: die eigene Wahl, sonst die des ersten Spielers (nach Platznummer), der
 * eine getroffen hat, sonst der Standard. players: { platznummer: { ball, platz } | null }
 */
export function gezeigt(art, eigen, players, slots = [1, 2, 3, 4]) {
  const e = sauberDesign(art, eigen);
  if (e) return e;
  for (const s of slots) {
    const n = sauberDesign(art, players?.[s]?.[art]);
    if (n) return n;
  }
  return 0;
}
