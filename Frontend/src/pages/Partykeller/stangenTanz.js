// stangenTanz.js — Tanz an der Stange (Runde 79, 4.12.2026): eine Kür aus echten Stangen-Figuren.
//
// Bis zum 4.12. liefen Gäste und Stripperinnen an der Stange nur im Kreis um sie herum (Bewegung „jog“, schief
// gelegt) und rutschten dabei hoch und wieder herunter (Nutzer: „nicht nur das im Kreis rum bewegen, sondern
// wirklich bessere Stangentänze“). Jetzt tanzen sie eine Folge aus sieben Figuren zu je 8 Zählzeiten:
//   lauf      Stangenlauf: eine Hand oben an der Stange, mit großen Schritten und gestreckten Füßen um sie herum
//   feuer     Feuerwehrmann-Drehung: hochspringen, Knie zusammen, mit beiden Händen in Drehungen hinuntergleiten
//   ruecken   Rücken an die Stange, Hände über dem Kopf, in die Hocke hinabgleiten, mit einer Körperwelle wieder hoch
//   klettern  Hand über Hand hinauf, die Füße klemmen die Stange; oben ein Bein eingehakt, ein Arm frei
//   kopf      kopfüber: nur die Beine halten, die Arme hängen frei hinunter
//   gleiten   in einer Spirale hinunter, das äußere Bein gestreckt
//   boden     auf den Knien an der Stange: Körperwellen, Haare werfen, wieder aufstehen
//
// Rein, ohne three.js. Hier steht der Ablauf: welche Figur dran ist, wo die Stange von der Figur aus steht, wie hoch
// die Figur hängt, wie weit sie um die Stange herum ist und welche Hand wo greift. Die Posen baut
// scene/stangenMoves.js aus derselben Zählung (so liegen Füße und Beine dort, wo die Stange ist), die Lage im Saal und
// die Griffe scene/stangenTanz3d.js.
//
// Maße im Blob-Maß (Schultern in Ruhe auf 1,28 über dem Boden der Figur; der Halter vergrößert das um GROESSE).
// Raum der Figur: +x links, +z vorn. Gebaut für die rechte Stange (sie steht links der Figur, gedreht wird gegen den
// Uhrzeigersinn); an der linken läuft alles gespiegelt.
//
// Jede Figur beginnt und endet gleich: am Boden mit der Stange links neben sich (SEITE, linke Hand oben an der Stange)
// — oder, beim Klettern, Kopfüber und Gleiten, oben in der Klammer (OBEN). So gehen die Figuren ohne Überblenden
// ineinander über.

const PI = Math.PI;
const klemm = (x) => Math.min(1, Math.max(0, x));
const glatt = (x) => {
  const t = klemm(x);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

/** Zählzeiten je Figur. */
export const ZAEHLER = 8;
/** So hoch hängt die Figur nach dem Klettern (Boden der Figur über dem Podest, Blob-Maß — im Saal ×GROESSE). */
export const OBEN = 1.08;
/** Lage der Stange von der Figur aus (Blob-Maß, [x, z]): links daneben, im Rücken, vor dem Bauch. */
export const SEITE = [0.55, 0.06];
export const HINTEN = [0, -0.58];
export const VORN = [0.04, 0.58];
/** Bei der Feuerwehrmann-Drehung schräg vorn links: so erreicht auch die rechte Hand die Stange. */
export const SCHRAEG = [0.3, 0.47];
/** Die Figuren der Kür, in ihrer Reihenfolge. */
export const STANGEN_FIGUREN = ["lauf", "feuer", "ruecken", "klettern", "kopf", "gleiten", "boden"];
/** Zählzeiten einer ganzen Kür. */
export const KUER = STANGEN_FIGUREN.length * ZAEHLER;
/** Name der Bewegung (Clip) einer Figur — an der linken Stange gespiegelt. */
export const stangenClip = (figur, spiegel = false) => `stange_${figur}${spiegel ? "_m" : ""}`;

// Griffhöhen über dem Boden der Figur: oben an der Stange im Stehen, beim Klettern
const GRIFF = 1.72;
const KLETTERN = 1.56;
const ZUG = OBEN / 4; // vier Züge bis oben
// Die Figuren, die stillstehen oder langsam drehen, zeigen sich dem Publikum: Von der rechten Stange aus liegt die
// Tanzfläche bei −x, ein wenig zum Eingang hin (+z) gedreht. Winkel um die Stange: von +z nach +x.
const PUBLIKUM = -1.2;
const GANZ = 2 * PI;
const rund = (w) => ((w % GANZ) + GANZ) % GANZ;
// Mit dem Rücken an der Stange schaut man von ihr weg — die Figur steht also auf der Seite des Publikums. Kopfüber
// (Stange vorn) hängt der Kopf nach hinten zum Publikum: in der Mitte des Kopfüber steht die Figur ebenfalls dort
// (Klettern 1½ Drehungen, Kopfüber eine halbe bis zur Mitte). Auf den Knien steht die Stange links: dafür eine gute
// Drehung beim Hinuntergleiten. Der Rest der vollen Drehungen geht an den Feuerwehrmann.
const D_KLETTERN = 1.5 * PI;
const D_KOPF = PI;
const D_GLEITEN = rund(Math.atan2(SEITE[0], SEITE[1]) + PI - D_KLETTERN - D_KOPF) + GANZ;
const D_FEUER = rund(-(GANZ + D_KLETTERN + D_KOPF + D_GLEITEN)) + GANZ;
// wo die Figur zu Beginn der Kür steht: so, dass sie beim Rücken an der Stange auf das Publikum schaut
const DREH_AB = rund(PUBLIKUM - GANZ - D_FEUER);

/**
 * Um die Stange herum: [Winkel in der Figur, Tempo am Anfang, Tempo am Ende] (Bogenmaß, je Zählzeit). Die Summe ist
 * ein Vielfaches einer ganzen Drehung — so beginnt jede Kür wieder an derselben Stelle.
 */
const DREH = {
  lauf: [GANZ, 0.15, 0.6],
  feuer: [D_FEUER, 0.6, 0],
  ruecken: [0, 0, 0],
  klettern: [D_KLETTERN, 0, 0.35],
  kopf: [D_KOPF, 0.35, 0.3],
  gleiten: [D_GLEITEN, 0.3, 0],
  boden: [0, 0, 0],
};
const DREH_KUER = STANGEN_FIGUREN.reduce((s, f) => s + DREH[f][0], 0);
const DREH_VOR = STANGEN_FIGUREN.map((_, i) => STANGEN_FIGUREN.slice(0, i).reduce((s, f) => s + DREH[f][0], 0));

/** Weg um die Stange in einer Figur bis zur Zählzeit b: kubisch, mit dem Tempo am Anfang und am Ende (Hermite). */
export function drehung(figur, b) {
  const [d, v0, v1] = DREH[figur];
  const n = ZAEHLER;
  const a2 = (3 * d - 2 * v0 * n - v1 * n) / (n * n);
  const a3 = (v0 * n + v1 * n - 2 * d) / (n * n * n);
  return v0 * b + a2 * b * b + a3 * b * b * b;
}

/** Stange zwischen zwei Lagen: über den Winkel, nicht quer durch die Figur. */
function mischStange(a, b, k) {
  const w = lerp(Math.atan2(a[0], a[1]), Math.atan2(b[0], b[1]), k);
  const r = lerp(Math.hypot(a[0], a[1]), Math.hypot(b[0], b[1]), k);
  return [Math.sin(w) * r, Math.cos(w) * r];
}
/** Hin (in den ersten `ein` Zählzeiten) und zurück (ab `zurueck`): 0 … 1 … 0. */
const hinUndZurueck = (b, ein, zurueck, aus = ZAEHLER - zurueck) => glatt(b / ein) * (1 - glatt((b - zurueck) / aus));

/** Feuerwehrmann: wie weit die Knie oben sind (0 … 1) — hochspringen, halten, landen. */
export const feuerZug = (b) => glatt((b - 0.45) / 0.5) * (1 - glatt((b - 6.5) / 0.8));
/** Rücken an der Stange: so tief sinkt die Hüfte (Blob-Maß). Hinab, kurz unten wippen, mit der Körperwelle hoch. */
export const rueckenTief = (b) => 0.4 * glatt((b - 1.2) / 2.3) * (1 - glatt((b - 4.6) / 2.4));
/** Auf den Knien: so tief sinkt die Hüfte (Blob-Maß). */
export const bodenTief = (b) => 0.36 * glatt(b / 1.5) * (1 - glatt((b - 6.5) / 1.4));
/** Kopfüber: wie weit die Figur gekippt ist (0 aufrecht … 1 kopfüber). */
export const kopfKipp = (b) => hinUndZurueck(b, 1.6, 6.4, 1.6);

/** Klettern: Zählzeit b → { k: Zug (0 … 3, −1 davor, 4 danach), f: Anteil im Zug }. */
export function kletterZug(b) {
  if (b < 1) return { k: -1, f: b };
  if (b >= 5) return { k: 4, f: b - 5 };
  const k = Math.floor(b - 1);
  return { k, f: b - 1 - k };
}
/** Höhe beim Klettern: in jedem Zug greift erst eine Hand nach (40 %), dann zieht sich die Figur hoch. */
function kletterHoch(b) {
  const { k, f } = kletterZug(b);
  if (k < 0) return 0;
  if (k > 3) return OBEN;
  return (k + glatt((f - 0.4) / 0.6)) * ZUG;
}

/** Höhe der Figur (ihr Boden über dem Podest, Blob-Maß) in einer Figur zur Zählzeit b. */
function hochIn(figur, b) {
  if (figur === "feuer") {
    // aufspringen, dann in den Drehungen langsam hinunter
    if (b < 0.6) return 0;
    if (b < 1.2) return 0.4 * glatt((b - 0.6) / 0.6);
    if (b < 6.6) return lerp(0.4, 0.05, (b - 1.2) / 5.4);
    return 0.05 * (1 - glatt((b - 6.6) / 0.7));
  }
  if (figur === "klettern") return kletterHoch(b);
  if (figur === "kopf") return OBEN;
  if (figur === "gleiten") return OBEN * (1 - glatt((b - 0.6) / 6.6));
  return 0;
}

/** Wo die Stange von der Figur aus steht. */
function stangeIn(figur, b) {
  if (figur === "ruecken") return mischStange(SEITE, HINTEN, hinUndZurueck(b, 1.2, 6.8, 1.2));
  if (figur === "kopf") return mischStange(SEITE, VORN, kopfKipp(b));
  if (figur === "feuer") return mischStange(SEITE, SCHRAEG, hinUndZurueck(b, 1, 6.6, 1));
  return SEITE;
}

/**
 * Griffe [rechte, linke Hand]: Höhe auf der Stange über dem Boden der Figur (Blob-Maß) oder null (die Hand ist frei,
 * der Arm folgt der Bewegung).
 */
function griffeIn(figur, b) {
  if (figur === "lauf") return [null, GRIFF];
  if (figur === "feuer") {
    // springt die Figur hoch, rutschen die Hände nicht mit nach oben: sie hängt tiefer unter ihnen
    const h = hochIn("feuer", b);
    const oben = lerp(GRIFF, 1.95, hinUndZurueck(b, 0.6, 7, 1)) - h * 0.6;
    return [b >= 0.5 && b < 6.9 ? 1.45 - h * 0.6 : null, oben];
  }
  if (figur === "ruecken") {
    // beide Hände über dem Kopf hinter sich; sinkt die Hüfte, gleiten sie mit hinunter
    const k = hinUndZurueck(b, 1.2, 6.8, 1.2);
    const y = lerp(GRIFF, 1.48, k) - rueckenTief(b);
    return [b >= 0.9 && b < 7.1 ? y : null, y];
  }
  if (figur === "klettern") return kletterGriffe(b);
  if (figur === "kopf") return [null, b < 0.9 || b >= 6.6 ? KLETTERN : null];
  if (figur === "gleiten") return [null, lerp(KLETTERN, GRIFF, glatt(b - 7))];
  if (figur === "boden") return [null, GRIFF - bodenTief(b)];
  return [null, null];
}

/**
 * Klettern Hand über Hand: In jedem Zug greift eine Hand über die andere (erst die rechte), dann zieht sich die Figur
 * hoch — die Hände bleiben dabei an ihrer Stelle der Stange (über dem Boden der Figur gerechnet: sie sinken um den Zug).
 */
function kletterGriffe(b) {
  const h = kletterHoch(b);
  const { k, f } = kletterZug(b);
  // vor dem ersten Zug: die linke Hand rutscht vom Stand-Griff auf Kletterhöhe, die rechte kommt dazu
  if (k < 0) return [b >= 0.4 ? KLETTERN - ZUG : null, lerp(GRIFF, KLETTERN, glatt(b))];
  if (k > 3) {
    // oben: die rechte Hand lässt los (der Arm geht zur Seite), die linke hält
    return [b < 5.4 ? KLETTERN - ZUG : null, KLETTERN];
  }
  const vorher = k * ZUG; // Höhe zu Beginn des Zugs
  const halt = vorher + KLETTERN; // die Hand, die schon oben ist (Stelle auf der Stange über dem Podest)
  const greift = lerp(vorher - ZUG + KLETTERN, vorher + ZUG + KLETTERN, glatt(f / 0.4)); // die nachgreifende
  const rechtsGreift = k % 2 === 0;
  return rechtsGreift ? [greift - h, halt - h] : [halt - h, greift - h];
}

/**
 * Takt der Kür: Zählzeiten je Sekunde. Mit Musik im Tempo der Musik (ab 100 BPM auf halbe Schläge — sonst wäre eine
 * Figur in drei Sekunden vorbei), ohne Musik eine je Sekunde.
 */
export function stangenTempo(bpm, musik) {
  if (!musik || !(bpm > 0)) return 1;
  return Math.min(1.4, Math.max(0.6, bpm >= 100 ? bpm / 120 : bpm / 60));
}

/**
 * Stand der Kür nach `zaehl` Zählzeiten (≥ 0, beginnt mit dem Stangenlauf) →
 * { figur, b (Zählzeit in der Figur), stange [x, z], hoch, dreh (Winkel der Figur um die Stange, von +z nach +x),
 *   griffe [rechts, links] }.
 */
export function stangenStand(zaehl) {
  const z = Math.max(0, Number(zaehl) || 0);
  const runde = Math.floor(z / KUER);
  const inKuer = z - runde * KUER;
  const i = Math.min(STANGEN_FIGUREN.length - 1, Math.floor(inKuer / ZAEHLER));
  const figur = STANGEN_FIGUREN[i];
  const b = Math.min(ZAEHLER - 1e-6, inKuer - i * ZAEHLER);
  return {
    figur,
    b,
    stange: stangeIn(figur, b),
    hoch: hochIn(figur, b),
    dreh: DREH_AB + runde * DREH_KUER + DREH_VOR[i] + drehung(figur, b),
    griffe: griffeIn(figur, b),
  };
}
