// listeText.js — was das Tablet sagt, nachdem der DJ viele Lieder auf einmal in die Playlist gelegt hat
// (eine YouTube-Playlist, ein Ordner der Favoriten). Reine Funktionen, damit sich jeder Fall prüfen lässt.
//
// Anlass (2.12.2026, Rückmeldung eines Gastes: „kann’s sein, dass er manchmal Playlisten nicht nimmt, weil die zu groß
// sind?“): Gelesen wurden große Playlists immer (gemessen: 99, 182, 200 Lieder in unter 1 s). Aber die Playlist im
// Partykeller fasst 100 Lieder — nach einer großen war sie voll, und die nächste wurde mit „Die Playlist ist voll.“
// abgelehnt: ein Satz, der nach 3,6 s wieder verschwand, während das Eingabefeld schon leer war. Und YouTube nennt
// von einer Playlist nur die ersten 200 Lieder; der Rest fehlte, ohne dass es irgendwo stand.

/** So viele Lieder einer Playlist nennt YouTube höchstens (der eingebettete Player kennt nur die ersten 200). */
export const YOUTUBE_LISTE_MAX = 200;

const lieder = (n) => (n === 1 ? "1 Lied" : `${n} Lieder`);

/**
 * Satz zur Antwort des Servers auf „listeViele“.
 *   res: { ok, error?, viele?: { neu, von, doppelt, gesperrt, uebrig, max } } (null = keine Antwort)
 *   gelesen: so viele Lieder standen in der gelesenen YouTube-Playlist (0 = es war ein Ordner)
 * → { text, fehler } — fehler: nichts ist hineingekommen
 */
export function vieleText(res, { gelesen = 0, zufall = false } = {}) {
  if (!res) return { text: "Keine Antwort vom Partykeller — bist du noch verbunden? Versuch es noch einmal.", fehler: true };
  const v = res.viele;
  // YouTube hat abgeschnitten: Bei genau 200 gelesenen Liedern ist die Playlist sehr wahrscheinlich länger
  const kurz = gelesen >= YOUTUBE_LISTE_MAX ? ` YouTube nennt von einer Playlist nur die ersten ${YOUTUBE_LISTE_MAX} Lieder${zufall ? " — gemischt wurde aus diesen" : ""}.` : "";
  if (!v) return { text: res.ok ? `Übernommen.${kurz}` : res.error || "Das hat nicht geklappt.", fehler: !res.ok };
  const gruende = [];
  if (v.uebrig) gruende.push(`${v.uebrig} passten nicht mehr hinein (die Playlist fasst ${v.max} Lieder)`);
  if (v.doppelt) gruende.push(`${v.doppelt} ${v.doppelt === 1 ? "stand" : "standen"} schon drin`);
  if (v.gesperrt) gruende.push(`${v.gesperrt} ${v.gesperrt === 1 ? "läuft" : "laufen"} nur direkt auf YouTube`);
  const rest = gruende.length ? ` — ${gruende.join(", ")}` : "";
  if (!v.von) return { text: "In der Liste war kein Lied.", fehler: true };
  if (!v.neu) {
    const kopf = v.uebrig ? `Die Playlist ist voll (${v.max} Lieder): nichts übernommen. Nimm erst Lieder heraus oder warte, bis welche gelaufen sind` : "Nichts übernommen";
    const nur = gruende.filter((g) => !g.includes("passten nicht"));
    return { text: `${kopf}${nur.length ? ` — ${nur.join(", ")}` : ""}.${kurz}`, fehler: true };
  }
  const menge = v.neu < v.von ? `${v.neu} von ${lieder(v.von).replace("Lieder", "Liedern")}` : lieder(v.neu);
  return { text: `${menge} übernommen${zufall && v.neu > 1 ? " (zufällige Reihenfolge)" : ""}${rest}.${kurz}`, fehler: false };
}

/** Grund, warum sich eine Playlist nicht lesen ließ — nach der Art ihrer Kennung (für die Meldung im Tablet). */
export function leseFehlerText(id) {
  const k = String(id || "");
  if (/^(LL|WL|LM)/.test(k)) return "„Später ansehen“ und „Videos, die ich mag“ sind privat — die kann nur YouTube selbst abspielen. Leg dir eine öffentliche oder nicht gelistete Playlist an.";
  if (k.startsWith("RD")) return "Das ist ein Mix, den YouTube für jeden anders zusammenstellt — der ließ sich gerade nicht lesen. Speichere ihn auf YouTube als Playlist und füge deren Link ein.";
  if (k.startsWith("OLAK5uy")) return "Dieses Album ließ sich nicht lesen — Alben von YouTube Music laufen oft nicht außerhalb von YouTube. Füge die Lieder einzeln ein.";
  return "Die Playlist ließ sich nicht lesen. Ist sie öffentlich oder „nicht gelistet“? Private Playlists kann nur ihr Besitzer auf YouTube sehen.";
}
