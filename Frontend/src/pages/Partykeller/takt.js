// takt.js — Takt mittippen: aus den Zeitpunkten der Tipper werden Tempo und Schlag.
//
// Der Ton von YouTube lässt sich im Browser nicht auswerten (er läuft in einem fremden Rahmen). Der DJ tippt deshalb
// im Takt mit — am Pult-Knopf „Takt“ oder im Tablet. Ein einzelner Tipp setzt nur den Schlag („hier ist die Eins“),
// ab vier Tipps kommt das Tempo dazu. Rein und ohne Browser prüfbar.

export const TEMPO_MIN = 60;
export const TEMPO_MAX = 220;
const PAUSE_MS = 2000; // längere Lücke: die Reihe beginnt neu
const MERKEN = 16; // so viele Tipps zählen höchstens
const AB_TIPPS = 4; // ab so vielen gilt das Tempo

/** @returns {{ tipp: (t: number) => { tempo: number | null, ab: number, anzahl: number }, leeren: () => void }} */
export function createTipper() {
  let tipps = [];
  return {
    /**
     * Ein Tipp zur Zeit t (ms). → ab: Zeitpunkt eines Schlags (ms, bei genug Tipps geglättet), tempo: Schläge je
     * Minute (ganzzahlig — Tanzmusik hat fast immer ein glattes Tempo) oder null, solange es zu wenige Tipps sind.
     */
    tipp(t) {
      if (tipps.length && t - tipps[tipps.length - 1] > PAUSE_MS) tipps = [];
      tipps.push(t);
      if (tipps.length > MERKEN) tipps = tipps.slice(-MERKEN);
      const n = tipps.length;
      if (n < AB_TIPPS) return { tempo: null, ab: Math.round(t), anzahl: n };
      // Ausgleichsgerade durch die Tipps: ihre Steigung ist der Abstand zweier Schläge. Einzelne ungenaue Tipper
      // fallen so kaum ins Gewicht, und der letzte Schlag liegt auf der Geraden statt auf dem (verwackelten) Finger.
      const mx = (n - 1) / 2;
      const mt = tipps.reduce((s, x) => s + x, 0) / n;
      let oben = 0;
      let unten = 0;
      tipps.forEach((x, i) => {
        oben += (i - mx) * (x - mt);
        unten += (i - mx) * (i - mx);
      });
      const abstand = oben / unten;
      const tempo = Math.round(Math.max(TEMPO_MIN, Math.min(TEMPO_MAX, 60000 / abstand)));
      return { tempo, ab: Math.round(mt + abstand * (n - 1 - mx)), anzahl: n };
    },
    leeren() {
      tipps = [];
    },
  };
}

/** Laufender Schlag (Kommazahl) zur Zeit jetzt: ab dem Takt-Anker, sonst ab Liedanfang. null, wenn nichts läuft. */
export function taktBei(party, jetzt) {
  const v = party?.video;
  if (!v || v.pauseBei !== null) return null;
  return ((jetzt - (party.taktAb ?? v.startAt)) / 60000) * party.tempo;
}
