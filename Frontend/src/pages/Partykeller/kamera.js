// kamera.js — die Kamera-Leinwand des Partykellers (seit 27.11.2026, Nutzer: „lieber dann so eine DJ-Cam hinzufügen,
// die man umstellen kann: DJ-Kamera, Kamera auf die Menge und beim Flug ein Blick wie von einer Drohne“). Rechts unten
// an der LED-Wand und — beim Fliegen — rechts neben dem Video auf der Leinwand der Bühne läuft das Bild einer Kamera
// im Saal.
//
// Hier steht nur, WAS die Kamera zeigt und WO sie steht, als reine Rechnung ohne three.js: Die Zeit kommt vom Server
// (Serverzeit in Sekunden), deshalb sehen alle im Saal dieselbe Fahrt und denselben Schnitt. Das Bild selbst zeichnet
// scene/kamera3d.js, die Leinwände baut scene/technik.js.
//
// Bezug der Punkte: "buehne" = Koordinaten der Plattform des DJs, "flaeche" = der Tanzfläche, "welt" = des Saals. In
// Ruhe sind alle drei gleich; beim Fliegen, bei der Abfahrt und in der Achterbahn rechnet scene/kamera3d.js sie mit der
// Lage der Plattform um — so fliegt die Kamera mit.

/** Einstellungen am Tablet des DJs (wie KAMERAS in Backend/partykeller/party.js — gleich halten). */
export const KAMERAS = [
  ["auto", "Automatisch"],
  ["dj", "DJ"],
  ["menge", "Publikum"],
  ["drohne", "Drohne"],
];
/** Schild oben links im Bild. */
export const KAMERA_SCHILD = { dj: "DJ-KAMERA", menge: "PUBLIKUM", drohne: "DROHNE" };
/** „Automatisch“ im Saal: so viele Sekunden DJ, dann so viele Publikum. */
export const WECHSEL_S = 12;
/** So lange dauert eine Runde der Drohne um die Tanzfläche. */
export const DROHNE_RUNDE_S = 40;

/**
 * Welche Kamera gerade läuft. wahl: Einstellung des DJs (KAMERAS). „Automatisch“ zeigt beim Fliegen (Dach auf, Abfahrt,
 * Achterbahn, Kippboden) die Drohne, beim Anzählen des Drops das Publikum (alle gehen in die Hocke und springen) und
 * sonst abwechselnd DJ und Publikum.
 * @param {string} wahl
 * @param {{ sek: number, fliegt?: boolean, dropIn?: number|null }} o sek: Serverzeit in Sekunden; dropIn: Sekunden bis
 *   zum Sprung (null: kein Drop)
 * @returns {"dj"|"menge"|"drohne"}
 */
export function kameraArt(wahl, { sek, fliegt = false, dropIn = null }) {
  if (wahl === "dj" || wahl === "menge" || wahl === "drohne") return wahl;
  if (fliegt) return "drohne";
  if (dropIn !== null && dropIn > -2 && dropIn <= 4.2) return "menge";
  return Math.floor(sek / WECHSEL_S) % 2 === 0 ? "dj" : "menge";
}

const weich = (x) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

/**
 * Wo die Kamera steht und wohin sie schaut.
 * @param {"dj"|"menge"|"drohne"} art
 * @param {number} sek Serverzeit in Sekunden (für Schwenks und die Runde der Drohne)
 * @param {{ dj: {x:number,z:number}, mitte: {x:number,z:number}, deck: number, hoch?: number, unten?: boolean,
 *   bahn?: boolean, kipp?: boolean }} o dj: Platz des DJs; mitte: Mitte der Tanzfläche; deck: Oberkante der Bühne;
 *   hoch: so hoch schwebt die Tanzfläche gerade (Dach auf: steigt, Abfahrt: negativ)
 * @returns {{ pos: number[], posBezug: string, ziel: number[], zielBezug: string, fov: number, weit: number }}
 *   weit: Sichtweite in Metern
 */
export function kameraLage(art, sek, o) {
  const l = lageOhneWeite(art, sek, o);
  // Sichtweite: im Saal reichen 48 m (Diagonale gut 33 m) — Straße und Stadt hinter den Wänden fallen dann gleich weg
  // (das Bild kostet vor allem Zeichenaufrufe); über den Dächern, in der Halle und in der Achterbahn bis zum Horizont
  l.weit = o.bahn || Math.abs(o.hoch || 0) > 2 ? 600 : 48;
  return l;
}

function lageOhneWeite(art, sek, { dj, mitte, deck, hoch = 0, unten = false, bahn = false, kipp = false }) {
  if (art === "dj") {
    // vor dem Pult, leicht seitlich und etwas über dem Pult: der DJ von vorn, dahinter die LED-Wand. Fährt langsam hin
    // und her (eine Runde in 24 s) und wackelt ein wenig wie aus der Hand.
    const s = Math.sin((sek * Math.PI * 2) / 24);
    return {
      pos: [dj.x + 1.2 + 0.9 * s, deck + 1.95 + 0.05 * Math.sin(sek * 1.3), dj.z + 2.75 + 0.04 * Math.sin(sek * 0.9)],
      posBezug: "buehne",
      ziel: [dj.x + 0.15 * s, deck + 2.1, dj.z],
      zielBezug: "buehne",
      fov: 44, // (mit 40 schnitt das Bild den Hut des DJs ab)
    };
  }
  if (art === "menge") {
    // hinter dem DJ (zwischen ihm und der Leinwand der Bühne) über seinem Kopf, Blick über die Tanzfläche; schwenkt
    // langsam von einer Seite zur anderen (eine Runde in 30 s)
    const s = Math.sin((sek * Math.PI * 2) / 30);
    return {
      pos: [dj.x - 2.6, deck + 3.4, dj.z - 0.5],
      posBezug: "buehne",
      ziel: [mitte.x + 3.5 * s, 1.2, mitte.z + 1.0],
      zielBezug: "flaeche",
      fov: 52,
    };
  }
  // Drohne
  if (bahn) {
    // Achterbahn: fliegt hinter dem Zug her (die Bühne fährt vorn, die Drohne hinter der Tanzfläche), schaukelt leicht
    return {
      pos: [3 * Math.sin(sek * 0.4), 7.5 + 0.6 * Math.sin(sek * 0.7), mitte.z + 17],
      posBezug: "flaeche",
      ziel: [mitte.x, 1.0, mitte.z - 2.7],
      zielBezug: "flaeche",
      fov: 60,
    };
  }
  if (kipp) {
    // Kippboden: die Fläche neigt sich — die Drohne kreist fest im Saal darüber und sieht alle rutschen
    const w = (sek * Math.PI * 2) / DROHNE_RUNDE_S;
    const h = Math.max(0, hoch);
    return {
      pos: [mitte.x + 7.6 * Math.cos(w), 6.0 + h + 0.3 * Math.sin(sek * 0.5), mitte.z + 6.2 * Math.sin(w)],
      posBezug: "welt",
      ziel: [mitte.x, 0.8 + h, mitte.z],
      zielBezug: "welt",
      fov: 58,
    };
  }
  // Im Saal eine Ellipse über der Tanzfläche: unter Traversen und Discokugel (sie hängen ab 7,2 m), vor der gläsernen
  // VIP-Fläche (ab z 4,3) — rx 7,6 / rz 6,2 um z −2,4 reicht bis z 3,8 und bleibt innerhalb der Dachluke (x ±9,3,
  // z −13,2…4,0). So steigt die Drohne bei „Dach auf“ mit der Fläche durch die offene Luke, ohne an Decke, Kugel oder
  // weggefahrene Traversen zu stoßen; erst wenn die Fläche über dem Dach ist (frei), kreist sie weiter draußen.
  // Bei der Abfahrt passt sie durch das Loch im Boden (Tanzfläche ±6,6 × z −7,6…2,8) und geht erst in der Halle weit.
  const frei = unten ? weich((-hoch - 14) / 8) : weich((hoch - 7) / 6);
  const rx0 = unten ? 5.5 : 7.6;
  const rz0 = unten ? 4.5 : 6.2;
  const rx = rx0 + ((unten ? 11 : 14) - rx0) * frei;
  const rz = rz0 + ((unten ? 10 : 12.6) - rz0) * frei;
  // (feste Dauer einer Runde: sek ist die Serverzeit — eine Dauer, die sich unterwegs ändert, ließe den Winkel springen)
  const w = (sek * Math.PI * 2) / DROHNE_RUNDE_S;
  // Hinter der Bühne steht beim Fliegen die große Leinwand (8,4 × 3,6 m, Oberkante gut 8 m über der Tanzfläche) — von
  // dort sah die Drohne nur ihre Rückseite. Draußen steigt sie deshalb auf dem Weg hinter die Bühne an und schaut
  // über die Leinwand hinweg.
  const hinten = Math.max(0, -Math.sin(w));
  return {
    pos: [mitte.x + rx * Math.cos(w), 6.0 + 1.5 * frei + 6.0 * frei * weich(hinten * 1.4) + 0.3 * Math.sin(sek * 0.5), mitte.z + rz * Math.sin(w)],
    posBezug: "flaeche",
    ziel: [mitte.x, 0.8, mitte.z],
    zielBezug: "flaeche",
    fov: 58 + 2 * frei,
  };
}
