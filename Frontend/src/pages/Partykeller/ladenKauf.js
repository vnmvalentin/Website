// ladenKauf.js — im Partykeller kaufen, ohne den Saal zu verlassen (Runde 53, 29.11.2026; Umkleide und Ladenhaus vor dem
// Club). Mit Kronkorken sofort. Für Geld gibt es seit 02.12.2026 (Runde 61, „Warenkorb only“) nur noch den Warenkorb:
// ui/KaufLeiste.jsx legt das Stück hinein, bezahlt wird im Laden der Website (/laden?korb=1 öffnet dort die Kasse) —
// die eigene Bezahlseite je Stück (bezahleStueck) gibt es nicht mehr, der Server lehnt den Einzelkauf ab.
import { kaufeMitKronkorken, kaufeSet } from "../../utils/laden.js";
import { aktualisiereBesitz } from "../../utils/ladenBesitz.js";
import { setzeKronkorken } from "../../utils/konto.js";
import { kkText } from "../../config/kronkorken.js";

const SPIEL = "partykeller";

/** Fehler des Ladens in einen Satz für die Leiste. */
function fehlerText(e) {
  if (e?.status === 401) return "Melde dich an — Kronkorken sammelst und gibst du mit deinem Konto aus.";
  if (e?.code === "zu-wenig") return Number.isFinite(e.data?.fehlt) ? `Dir fehlen noch ${kkText(e.data.fehlt)}.` : "Dafür reichen deine Kronkorken noch nicht.";
  if (e?.code === "saison") return "Das gibt es nur zu seiner Jahreszeit.";
  if (e?.code === "besitzt") return "Das hast du schon.";
  return e?.message || "Das hat nicht geklappt.";
}

/** Ein Stück mit Kronkorken kaufen → { ok, fehler? }. Danach ist es im Besitz (useLadenBesitz meldet es). */
export async function kaufeStueck(artikelId) {
  try {
    const r = await kaufeMitKronkorken(artikelId);
    if (Number.isFinite(r?.kronkorken)) setzeKronkorken(r.kronkorken);
    await aktualisiereBesitz(SPIEL);
    return { ok: true };
  } catch (e) {
    return { ok: false, fehler: fehlerText(e) };
  }
}

/**
 * Ein Set mit Kronkorken kaufen (Runde 53: mehrere Stücke zusammen mit Rabatt; bezahlt wird nur, was fehlt — der
 * Server rechnet: Backend/laden/katalog.js setPreis). → { ok, fehler? }
 */
export async function kaufeSetJetzt(setId) {
  try {
    const r = await kaufeSet(setId);
    if (Number.isFinite(r?.kronkorken)) setzeKronkorken(r.kronkorken);
    await aktualisiereBesitz(SPIEL);
    return { ok: true };
  } catch (e) {
    if (e?.code === "schon") return { ok: false, fehler: "Das Set hast du schon komplett." };
    return { ok: false, fehler: fehlerText(e) };
  }
}
