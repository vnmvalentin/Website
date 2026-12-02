// lichtshow.js — die Lichtshow des DJs je Lied (seit Runde 48, 28.11.2026 — Nutzer: „Lichtshow meinte ich eigentlich für
// den DJ speichern pro Lied statt einer selbstentschiedenen“; die automatische Show von Runde 47 ist dafür weg).
//
// Aufnehmen: Der DJ drückt im Tablet unter „Licht“ auf „Aufnehmen“. Ab da merkt sich sein Browser alles, was er an
// Licht und Effekten macht (Tablet und Knöpfe am Pult), mit der Stelle im Lied — vorneweg die Grundstellung (Farbe,
// Blitz, Nebel, Schalter), wie sie beim Start der Aufnahme war. „Fertig“ (oder das Ende des Lieds) merkt sie je Lied
// (prefs.js merkeShow, im Browser). Legt er das Lied wieder auf, schickt sein Browser sie zum Server (Aktion „show“),
// der sie zur rechten Stelle für alle abspielt (Backend/partykeller/party.js showFaellig — prüft dieselben Namen).
// Rein, ohne React und Netz.

/** Effekte, die zur Show gehören (alle Felder des Tablets und die Effekt-Knöpfe am Pult; Backend party.js EFFEKTE). */
export const SHOW_EFFEKTE = ["konfetti", "nebel", "blitz", "feuer", "co2", "funken", "blasen", "ballons", "schaum", "blender", "salve", "laserkaefig", "vorhang"];
/** Einstellungen, die zur Show gehören (Zahlen und Schalter; Backend party.js SHOW_REGLER / SHOW_SCHALTER). */
export const SHOW_REGLER = ["farbe", "strobo", "rauch"];
export const SHOW_SCHALTER = ["laser", "kugel", "kegel", "boden", "uv", "pyro"];

const zehntel = (t) => Math.max(0, Math.round(t * 10) / 10);

/**
 * Was eine Aktion am Pult für die Show bedeutet: { t, e } (Effekt), { t, r } (Einstellungen) oder null (gehört nicht
 * dazu — Musik, Wünsche, „Dach auf“ …). t: Stelle im Lied in Sekunden.
 */
export function schrittAus(daten, t) {
  if (!daten || !Number.isFinite(t)) return null;
  if (daten.art === "effekt") return SHOW_EFFEKTE.includes(daten.effekt) ? { t: zehntel(t), e: daten.effekt } : null;
  if (daten.art !== "regler") return null;
  const r = {};
  for (const n of SHOW_REGLER) if (Number.isFinite(Number(daten[n])) && daten[n] !== null && daten[n] !== undefined) r[n] = Number(daten[n]);
  for (const n of SHOW_SCHALTER) if (typeof daten[n] === "boolean") r[n] = daten[n];
  if (Array.isArray(daten.eigen) && daten.eigen.length === 2) r.eigen = daten.eigen.map(String);
  return Object.keys(r).length ? { t: zehntel(t), r } : null;
}

/** Grundstellung aus dem Stand des Pults (party): womit die Show beginnt. t: Stelle (am Liedanfang 0). */
export function grundstellung(party, t) {
  const r = {};
  for (const n of SHOW_REGLER) if (Number.isFinite(Number(party?.[n]))) r[n] = Number(party[n]);
  for (const n of SHOW_SCHALTER) if (typeof party?.[n] === "boolean") r[n] = party[n];
  if (Array.isArray(party?.eigen) && party.eigen.length === 2) r.eigen = [...party.eigen];
  return { t: zehntel(t), r };
}

/** Stelle im laufenden Lied (Sekunden) aus dem Stand des Pults und der Serverzeit (ms). */
export const liedStelle = (video, serverJetzt) => (!video ? 0 : video.pauseBei !== null && video.pauseBei !== undefined ? video.pauseBei : Math.max(0, (serverJetzt - video.startAt) / 1000));

/** Zwei aufeinanderfolgende Einstellungs-Schritte an derselben Stelle zu einem zusammenlegen (Regler-Ziehen erzeugt viele). */
export function fuegeAn(schritte, s) {
  const letzter = schritte[schritte.length - 1];
  if (letzter && letzter.r && s.r && Math.abs(letzter.t - s.t) < 0.25) {
    letzter.r = { ...letzter.r, ...s.r };
    return schritte;
  }
  schritte.push(s);
  return schritte;
}
