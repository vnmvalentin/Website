// musik.js — Rechnen rund um die gemeinsame Musik (ohne Browser prüfbar): Sollstelle eines Lieds, Lautstärke-Anteile
// im Übergang. Benutzt von ui/PartyMusik.jsx.

/** Sollstelle einer Spur in Sekunden; negativ = sie beginnt erst (Übergang mit Vorlauf). */
export const sollVon = (spur, jetzt) => (spur.pauseBei !== null ? spur.pauseBei : (jetzt - spur.startAt) / 1000);

/**
 * Lautstärke-Anteil (0…1) der Spur mit der Nummer nr: im Übergang wird das laufende Lied leiser und das kommende
 * lauter (Kosinus/Sinus — in der Mitte sind beide zusammen so laut wie eines allein, mit einer geraden Linie gäbe es
 * dort ein Loch); sonst spielt nur das laufende.
 * @param {number} nr
 * @param {{ nr: number }} video           das laufende Lied
 * @param {{ ab: number, um: number, video: { nr: number, startAt: number } | null } | null} wechsel
 * @param {number} jetzt                   Serverzeit in ms
 */
export function anteil(nr, video, wechsel, jetzt) {
  if (wechsel) {
    const von = wechsel.video ? wechsel.video.startAt : wechsel.ab;
    const t = Math.max(0, Math.min(1, (jetzt - von) / Math.max(1, wechsel.um - von)));
    if (nr === video.nr) return Math.cos((t * Math.PI) / 2);
    if (wechsel.video && nr === wechsel.video.nr) return Math.sin((t * Math.PI) / 2);
    return 0;
  }
  return nr === video.nr ? 1 : 0;
}
