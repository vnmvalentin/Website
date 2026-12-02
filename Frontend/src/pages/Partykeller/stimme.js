// stimme.js — eigene Aufnahme für die Peitsche (seit 29.11.2026, Nutzer: „eigenen Moan-Sound aufnehmen für Peitsche,
// VIP only“). Wer den VIP-Pass hat, nimmt im Menü (Reiter „Ton“) bis zu STIMME.ms auf; die Aufnahme bleibt im eigenen
// Browser (localStorage) und geht beim Betreten an den Saal (pk:stimme). Trifft die Peitsche einen, hören alle seine
// Aufnahme statt des Stöhnens aus dem Spiel. Der Server hält sie nur im Arbeitsspeicher (Backend keller.js stimme).
// Rechtstext: Datenschutz „Eigene Aufnahme für die Peitsche“.

/** Längste Aufnahme, größte Datei (als data:-Adresse, Backend keller.js STIMME_MAX gleich halten) */
export const STIMME = { ms: 3000, maxZeichen: 60000 };
const SCHLUESSEL = "partykeller.stimme";

/** Die eigene Aufnahme aus diesem Browser (data:-Adresse) oder null */
export function eigeneStimme() {
  try {
    const s = localStorage.getItem(SCHLUESSEL);
    return typeof s === "string" && s.startsWith("data:audio/") && s.length <= STIMME.maxZeichen ? s : null;
  } catch {
    return null;
  }
}
export function merkeStimme(daten) {
  try {
    if (daten) localStorage.setItem(SCHLUESSEL, daten);
    else localStorage.removeItem(SCHLUESSEL);
  } catch { /* privates Fenster: gilt nur für diese Sitzung */ }
}

/** Kann dieser Browser aufnehmen? */
export const kannAufnehmen = () => typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof window.MediaRecorder === "function";

/**
 * Eine Aufnahme machen: Mikrofon an, ms lang aufnehmen, Mikrofon aus. → data:-Adresse (Opus in WebM, sonst was der
 * Browser kann). Wirft, wenn das Mikrofon abgelehnt wird oder die Datei zu groß ist.
 */
export async function nimmAuf(ms = STIMME.ms, onStart = null) {
  const strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  try {
    const typ = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"].find((t) => window.MediaRecorder.isTypeSupported?.(t));
    const rec = new window.MediaRecorder(strom, { ...(typ ? { mimeType: typ } : {}), audioBitsPerSecond: 32000 });
    const stuecke = [];
    rec.ondataavailable = (e) => e.data?.size && stuecke.push(e.data);
    const fertig = new Promise((r) => { rec.onstop = r; });
    rec.start();
    onStart?.(performance.now()); // ab hier läuft die Zeit (der Balken im Menü zählt mit)
    await new Promise((r) => setTimeout(r, ms));
    rec.stop();
    await fertig;
    const blob = new Blob(stuecke, { type: rec.mimeType || typ || "audio/webm" });
    const daten = await new Promise((r, f) => {
      const leser = new FileReader();
      leser.onload = () => r(String(leser.result));
      leser.onerror = f;
      leser.readAsDataURL(blob);
    });
    if (daten.length > STIMME.maxZeichen) throw new Error("zu groß");
    return daten;
  } finally {
    for (const spur of strom.getTracks()) spur.stop();
  }
}

/**
 * Für das Abspielen: wo die Aufnahme laut wird (Stille am Anfang überspringen) und wie viel lauter sie sein darf
 * (Spitze auf 0,9). Rein — bekommt die Abtastwerte. → { ab (s), mal }
 */
export function vermesse(werte, rate) {
  let spitze = 0;
  for (const w of werte) spitze = Math.max(spitze, Math.abs(w));
  if (spitze < 1e-4) return { ab: 0, mal: 1 };
  const schwelle = spitze * 0.12;
  let i = 0;
  while (i < werte.length && Math.abs(werte[i]) < schwelle) i += 1;
  return { ab: Math.max(0, i / rate - 0.03), mal: Math.min(4, 0.9 / spitze) };
}
