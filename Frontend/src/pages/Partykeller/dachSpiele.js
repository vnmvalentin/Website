// dachSpiele.js — was auf der Dachterrasse los ist (Runde 55, 29.11.2026; Nutzer: „mehr Sachen für die Dachterrasse,
// irgendwelche sozialen Sachen oder Events — ist ziemlich langweilig momentan oben“): die Flaschendreh-Runde auf
// Sitzkissen, die Feuerschale mit Bänken und Marshmallows, das Teleskop an der Brüstung und die Raketenrampe.
// Maße und Regeln, die Seite und Server teilen (Backend/partykeller/dachSpiele.js — alle Werte gleich halten, der
// Test vergleicht). Rein, ohne React und three.js. Gebaut wird in scene/dachDinge.js.
//
// Die Terrasse: ../ebenen.js DACH (x −9,2 … 19,4, z 5,2 … 13,2). Höhen zählen ab ihrem Boden.

/** Flaschendreh-Runde: Teppich mit acht Kissen im Kreis, in der Mitte die Flasche (../bar.js FLASCHEN, Ecke 3). */
export const DACH_RUNDE = { x: 7.8, z: 8.9, r: 1.45, kissen: 8, teppich: 2.15, ecke: 3 };
/** Feuerschale mit drei Bänken (je zwei Plätze) rundherum; nah: so nah hält man einen Marshmallow in die Flammen. */
export const FEUERSCHALE = { x: 2.8, z: 9.6, r: 0.72, bank: 1.95, nah: 2.7 };
/** Dose mit Marshmallows auf einer Kiste neben der hinteren Bank. */
export const MARSH_DOSE = { x: 4.55, z: 11.55, nah: 3.4 };
/** Teleskop an der vorderen Brüstung: schaut über die Luke hinaus (blick: Richtung beim Hineinsehen). */
export const TELESKOP = { x: 16.6, z: 5.75, nah: 2.4, blick: Math.PI, neigung: 0.32 };
/** Raketenrampe rechts auf der Terrasse. */
export const RAMPE = { x: 17.7, z: 9.3, nah: 2.8 };
/** Pflanzkübel in den Ecken und an den Rändern (nur Stimmung; stehen im Weg). */
export const DACH_KUEBEL = [{ x: -5.0, z: 12.65 }, { x: 10.25, z: 12.55 }, { x: 13.7, z: 12.7 }, { x: 14.85, z: 5.8 }];

/** Bänke an der Feuerschale: Winkel um die Schale (0 = hinten, Richtung +z), je zwei Plätze nebeneinander. */
export const BAENKE = [0, (Math.PI * 2) / 3, -(Math.PI * 2) / 3];
const runde = (v) => Math.round(v * 1000) / 1000;
/**
 * Sitzplätze auf dem Dach (hängen in ../bar.js hinter SITZE): erst die acht Kissen der Runde (Blick zur Flasche, ecke 3),
 * dann die sechs Plätze auf den Bänken (Blick ins Feuer, feuer: true). e: Ebene (3 = Dach); ab: wo man aufsteht;
 * hoch: so viel höher als im Stehen steht der Halter (wie SITZ_HOCH 0,22 auf dem Sofa mit Sitzfläche 0,55: Bank 0,45 → 0,12;
 * Kissen 0,14 → −0,19); boden: sitzt wie am Boden, die Beine nach vorn gestreckt.
 */
export const DACH_SITZE = [
  ...Array.from({ length: DACH_RUNDE.kissen }, (_, i) => {
    const w = (i / DACH_RUNDE.kissen) * Math.PI * 2;
    const x = DACH_RUNDE.x + Math.sin(w) * DACH_RUNDE.r;
    const z = DACH_RUNDE.z + Math.cos(w) * DACH_RUNDE.r;
    return { x: runde(x), z: runde(z), r: runde(w + Math.PI), ab: { x: runde(DACH_RUNDE.x + Math.sin(w) * (DACH_RUNDE.r + 1.0)), z: runde(DACH_RUNDE.z + Math.cos(w) * (DACH_RUNDE.r + 1.0)) }, e: 3, ecke: DACH_RUNDE.ecke, hoch: -0.19, boden: true, dach: true };
  }),
  ...BAENKE.flatMap((w) => [-0.52, 0.52].map((quer) => {
    // Mitte der Bank auf dem Kreis, die Plätze quer dazu verschoben; man schaut zur Schale
    const mx = FEUERSCHALE.x + Math.sin(w) * FEUERSCHALE.bank;
    const mz = FEUERSCHALE.z + Math.cos(w) * FEUERSCHALE.bank;
    const x = mx + Math.cos(w) * quer;
    const z = mz - Math.sin(w) * quer;
    const raus = FEUERSCHALE.bank + 0.95;
    return { x: runde(x), z: runde(z), r: runde(Math.atan2(FEUERSCHALE.x - x, FEUERSCHALE.z - z)), ab: { x: runde(FEUERSCHALE.x + Math.sin(w) * raus + Math.cos(w) * quer), z: runde(FEUERSCHALE.z + Math.cos(w) * raus - Math.sin(w) * quer) }, e: 3, hoch: 0.12, dach: true, feuer: true };
  })),
];

/**
 * Aufgaben beim Flaschendrehen (Nummer = Stelle in der Liste, der Server würfelt sie; Reihenfolge nie ändern, nur
 * hinten anhängen). {wer}: auf wen die Flasche zeigt, {von}: wer gedreht hat. Harmlos, alles im Keller machbar.
 */
export const AUFGABEN = [
  "{wer}, mach {von} ein Kompliment.",
  "{wer}, tanz uns zehn Sekunden lang was vor.",
  "{wer} und {von}: Küsschen auf die Wange!",
  "{wer}, wünsch dir ein Lied am Pult.",
  "{wer}, Wahrheit: Wer hier hat den besten Tanzstil?",
  "{wer}, erzähl deinen peinlichsten Party-Moment.",
  "{wer}, mach den Türsteher nach.",
  "{wer}, stoß mit {von} an — oder hol euch was von der Bar.",
  "{wer}, gib {von} einen Spitznamen für heute Abend.",
  "{wer}, drei Sekunden Roboter-Tanz. Los!",
  "{wer}, Wahrheit: Was war dein erster Song, den du laut mitgesungen hast?",
  "{wer}, gib {von} eine Umarmung.",
  "{wer}, sag uns deinen Lieblingsdrink.",
  "{wer}, du bist dran: Dreh als Nächstes!",
];
/** Text einer Aufgabe mit Namen. */
export function aufgabeText(nr, wer, von) {
  const a = AUFGABEN[nr];
  return a ? a.replaceAll("{wer}", wer).replaceAll("{von}", von) : "";
}

/**
 * Marshmallow am Spieß: wie lange er schon über dem Feuer war (Sekunden) → Stufe 0 roh, 1 goldbraun, 2 verbrannt.
 * Wer ihn hält, bräunt ihn in ein paar Sekunden; zu lange, und er ist schwarz.
 */
export const MARSH = { golden: 3.5, verbrannt: 8.5, maxHalt: 12, ms: 900 };
export const marshStufe = (sek) => (sek >= MARSH.verbrannt ? 2 : sek >= MARSH.golden ? 1 : 0);
/** Röstzeit zur Serverzeit t: m = { roest (s), halt (Serverzeit, seit der er über dem Feuer ist) | null }. */
export const marshRoest = (m, t) => (!m ? 0 : Math.min(30, m.roest + (m.halt ? Math.min(MARSH.maxHalt, Math.max(0, t - m.halt) / 1000) : 0)));
/** Was man beim Essen sagt (je Stufe). */
export const MARSH_SPRUCH = ["Noch kalt — aber süß.", "Goldbraun. Perfekt.", "Verbrannt … knusprig, sagen wir."];

/** Raketen: je Person alle 60 s eine, auf dem ganzen Dach höchstens alle 10 s; sie startet kurz nach dem Zünden. */
export const RAKETE = { proPerson: 60_000, gesamt: 10_000, vor: 400, steigt: 2.2, hoch: 46 };
