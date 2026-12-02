// pages/Website/useLaden.js — Daten für Laden (/laden) und Unterstützen (/unterstuetzen): Katalog und eigener Stand vom
// Server und die Rückkehr von der Bezahlseite (?kauf=ok|abbruch). Das Kauf-Fenster dazu steht in ladenKauf.jsx.
import { useEffect, useRef, useState } from "react";
import { holeKatalog, holeMeinStand, LADEN_NEU_EREIGNIS } from "../../utils/laden.js";
import { leereKorb } from "../../utils/warenkorb.js";

// Was nach der Rückkehr von der Bezahlseite ankommen soll (nur dieser Tab, darf fehlen)
const ERWARTUNG = "laden-erwartung";
export function merkeErwartung(e) {
  try { sessionStorage.setItem(ERWARTUNG, JSON.stringify(e)); } catch { /* ohne Speicher: nur „Danke“ ohne Nachfragen */ }
}
function leseErwartung() {
  try { return JSON.parse(sessionStorage.getItem(ERWARTUNG) || "null"); } catch { return null; }
}
export function vergissErwartung() {
  try { sessionStorage.removeItem(ERWARTUNG); } catch { /* egal */ }
}
// (korb: Warenkorb für sich selbst — angekommen, wenn alle Designs im Besitz stehen; Runde 60)
const angekommen = (stand, e) => (e.typ === "artikel"
  ? stand.besitz.includes(e.artikelId)
  : e.typ === "korb"
    ? (e.artikelIds || []).every((id) => stand.besitz.includes(id))
    : (stand.unterstuetzer?.anzahl || 0) > (e.anzahl || 0));

/**
 * Katalog, eigener Stand und der Hinweis nach der Rückkehr von der Bezahlseite.
 * @param {string|null} kontoId
 * @param {() => void} [onAngekommen]  der erwartete Kauf ist verbucht (z. B. Dankesliste neu laden)
 * @returns {{ katalog: object|null, mein: object|null, setMein: Function, hinweis: string|null }}
 *   hinweis: Schlüssel in LADEN_TEXTE — danke | dankeFertig | dankeSpaet | abbruch | geschenkDanke
 */
export function useLaden(kontoId, onAngekommen) {
  const [katalog, setKatalog] = useState(null);
  const [mein, setMein] = useState(null);
  const [hinweis, setHinweis] = useState(null);
  const rueckkehr = useRef(null);
  const angekommenRef = useRef(onAngekommen);
  angekommenRef.current = onAngekommen;

  // Zurück von der Bezahlseite? (?kauf=ok|abbruch) — vor dem ersten Laden des eigenen Stands lesen
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const k = params.get("kauf");
    if (!k) return;
    params.delete("kauf");
    window.history.replaceState(null, "", window.location.pathname + (params.toString() ? `?${params}` : "") + window.location.hash);
    if (k !== "ok") { vergissErwartung(); setHinweis("abbruch"); return; }
    const e = leseErwartung() || {};
    // Bezahlt ist bezahlt: was im Warenkorb lag, kommt heraus (verbucht wird, sobald Stripe die Zahlung meldet)
    if ((e.typ === "korb" || e.typ === "geschenk") && Array.isArray(e.artikelIds)) leereKorb(e.artikelIds);
    // Ein Geschenk landet bei jemand anderem — am eigenen Stand lässt es sich nicht ablesen, also nicht nachfragen
    if (e.typ === "geschenk") { vergissErwartung(); setHinweis("geschenkDanke"); return; }
    rueckkehr.current = e;
    setHinweis("danke");
  }, []);

  useEffect(() => {
    holeKatalog().then(setKatalog).catch(() => setKatalog({ verfuegbar: false, unterstuetzer: { betraege: [] }, artikel: [] }));
  }, []);

  // Eigener Stand; nach einem Kauf kurz nachfragen, bis Stripe ihn gemeldet hat
  useEffect(() => {
    if (!kontoId) { setMein(null); return undefined; }
    let alive = true;
    let timer = 0;
    let versuche = 0;
    const lauf = () => holeMeinStand().then((d) => {
      if (!alive) return;
      setMein(d);
      const e = rueckkehr.current;
      if (!e || !e.typ) return;
      if (angekommen(d, e)) {
        rueckkehr.current = null;
        vergissErwartung();
        setHinweis("dankeFertig");
        angekommenRef.current?.();
        // Der Kauf ist verbucht: das Fenster „Neu im Inventar“ (components/LadenNeu.jsx) soll ihn jetzt zeigen
        if (e.typ === "artikel" || e.typ === "korb") window.dispatchEvent(new Event(LADEN_NEU_EREIGNIS));
      } else if (versuche < 10) {
        versuche += 1;
        timer = setTimeout(lauf, 2000);
      } else {
        rueckkehr.current = null;
        vergissErwartung();
        setHinweis("dankeSpaet");
      }
    }).catch(() => {});
    lauf();
    return () => { alive = false; clearTimeout(timer); };
  }, [kontoId]);

  return { katalog, mein, setMein, hinweis };
}

