// utils/startseiteBeliebt.js — welche Karten unter „Am meisten besucht“ auf der Startseite stehen.
// Der Betreiber legt sie im Admin-Reiter „Startseite“ fest (Server: Backend/startseite/startseiteRoutes.js); ohne Auswahl
// gilt VORGABE. Die letzte Antwort liegt im Browser, damit die Karten beim nächsten Besuch sofort richtig stehen und
// nicht erst nach dem Abruf umspringen.
import { useEffect, useState } from "react";

export const VORGABE = ["cr-minigames", "win-tracker", "garden", "blobby-3d"];
export const ANZAHL = 4;
const MERKER = "vnm_startseite_beliebt_v1";

/**
 * Die Karten, die wirklich gezeigt werden: die gewählten, soweit es die Seite (noch) gibt, aufgefüllt mit der Vorgabe.
 * @param {string[] | null} gewaehlt  Kennungen vom Server
 * @param {(id: string) => boolean} gibtEs  ob eine Kennung in der Seitenliste steht
 */
export function beliebteIds(gewaehlt, gibtEs) {
  const ids = [];
  for (const id of [...(Array.isArray(gewaehlt) ? gewaehlt : []), ...VORGABE]) {
    if (ids.length >= ANZAHL) break;
    if (typeof id === "string" && gibtEs(id) && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

function gemerkt() {
  try {
    const d = JSON.parse(localStorage.getItem(MERKER) || "null");
    return Array.isArray(d) ? d.filter((x) => typeof x === "string").slice(0, ANZAHL) : null;
  } catch {
    return null;
  }
}

/** Auswahl vom Server holen. Wirft bei einem Fehler. @returns {Promise<string[] | null>} */
export async function ladeBeliebt() {
  const r = await fetch("/api/startseite");
  if (!r.ok) throw new Error(`Fehler ${r.status}`);
  const d = await r.json();
  return Array.isArray(d.beliebt) ? d.beliebt : null;
}

/** Auswahl speichern (nur der Betreiber). Leere Liste = Vorgabe. @returns {Promise<string[] | null>} der neue Stand */
export async function speichereBeliebt(ids) {
  const r = await fetch("/api/startseite/beliebt", {
    method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || `Fehler ${r.status}`);
  try { localStorage.setItem(MERKER, JSON.stringify(d.beliebt)); } catch { /* Speicher gesperrt */ }
  return Array.isArray(d.beliebt) ? d.beliebt : null;
}

/** Für die Startseite: zuerst der gemerkte Stand, nach dem Abruf der aktuelle. Fällt der Abruf aus, bleibt der gemerkte. */
export function useBeliebt() {
  const [ids, setIds] = useState(gemerkt);
  useEffect(() => {
    let aktiv = true;
    ladeBeliebt().then((neu) => {
      if (!aktiv) return;
      setIds(neu);
      try { localStorage.setItem(MERKER, JSON.stringify(neu)); } catch { /* Speicher gesperrt */ }
    }).catch(() => { /* Server nicht erreichbar: gemerkter Stand oder Vorgabe */ });
    return () => { aktiv = false; };
  }, []);
  return ids;
}
