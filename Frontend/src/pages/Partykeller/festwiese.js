// festwiese.js — die Festwiese direkt hinter dem Club (seit Runde 60, 1.12.2026; Nutzer: „Festivalplatz nicht eher
// lieber direkt neben dem Partykeller, damit man was von der Musik hat und das Riesenrad eine bessere Sicht bietet?
// Außenrum gehen und den Festivalplatz direkt hinter dem Partykeller (Achterbahn geht da auch durch) und Boxen für die
// Musik mit Screen vom Lied“). In Runde 59 lag sie 400 m entfernt hinter der Stadt und war nur per Taxi zu erreichen.
//
// Jetzt geht man zu Fuß: am rechten Ende des Gehwegs durch das Tor „FESTWIESE“, den Weg an der Fahrbahn entlang, die
// Budengasse an der rechten Hausseite hinunter (außen am Anbau vorbei) und hinter dem Haus auf den Platz — Bühne mit
// Boxen und Bildschirm an der Rückseite des Clubs, Biergarten, Schießbude, Riesenrad. Links vom Platz steigt der
// Kettenlift der Achterbahn aus dem Tor in der Rückwand (x ±6,6 — der Platz beginnt bei x 9).
//
// Rein, ohne three.js. Gebaut wird in scene/festwiese3d.js, gespielt in scene/saalSzene.js. Was der Server prüft, steht
// gleich in Backend/partykeller/festwiese.js (der Test festwiese.test.js vergleicht die Werte).
import { RIESENRAD } from "./feld.js";

/**
 * Zäune (Mitte der Bretter): der Platz hinter dem Haus (x0…x1, z0…z1), die Gasse an der rechten Hausseite (gx0…gx1,
 * bis zum Weg) und der Weg an der Fahrbahn (ab wx0 — dort endet der Gehweg vor dem Club —, wz0…wz1).
 * Der Anbau rechts neben der Bar (anbau.js) reicht bis x 44: die Gasse beginnt dahinter.
 */
export const ZAUN = { x0: 9.0, x1: 62.0, z0: -62.0, z1: -15.9, gx0: 44.9, gx1: 52.3, wx0: 23.3, wz0: 14.4, wz1: 21.0 };
/**
 * Wo die Mitte eines Blobs stehen darf (schon um den Blob-Radius kleiner; aussen.js FLAECHEN): der Platz, die Gasse,
 * der Weg. Der Weg schließt an den Gehweg vor dem Club an (aussen.js „strasse“ endet bei x 22,5).
 */
export const FESTWIESE = { x0: 9.5, x1: 61.5, z0: -61.5, z1: -16.4 };
export const WIESE_FLAECHEN = [
  { name: "festwiese", ...FESTWIESE },
  { name: "wieseGasse", x0: 45.4, x1: 51.8, z0: -16.4, z1: 14.9 },
  { name: "wieseWeg", x0: 22.5, x1: 51.8, z0: 14.9, z1: 20.5 },
];
/**
 * Gehört die Stelle zur Festwiese (Platz, Gasse oder Weg)? Daraus macht aussen.js die Zone „festwiese“: hinter der
 * Rückwand rechts vom Tor der Achterbahn, rechts außen am Anbau vorbei und rechts vom Ende des Gehwegs.
 */
export const aufWiese = (x, z) => (z < -15 && x > 8.5) || x > 44.85 || (x > 23.05 && z > 14.15);

/**
 * Bühne an der Rückseite des Clubs: zwei Boxentürme, dazwischen ein Bildschirm mit laufendem Lied und DJ
 * (scene/technik.js infoTex). x/z: Mitte der Bühne; schirm: Breite, Höhe, Unterkante; turm: Abstand der Türme von der
 * Mitte, ihre Breite, Tiefe, Höhe.
 */
export const BUEHNE = { x: 27, z: -16.9, schirm: { breit: 6.4, hoch: 3.6, unten: 1.7 }, turm: { dx: 4.5, breit: 1.3, tief: 1.0, hoch: 3.9 } };
/**
 * So laut ist die Musik aus dem Club auf der Wiese (Faktor wie aussen.js musikFaktor): an den Boxen 0,8, mit jedem
 * Meter leiser, ab gut 32 m (Gasse, Weg) wie auf der Straße vor dem Club. (Den Klang selbst kann die Seite nicht
 * verändern — nur die Lautstärke.)
 */
export const WIESE_LAUT = { boxen: 0.8, fern: 0.22, weit: 28 };
export function wieseLaut(x, z) {
  const d = Math.hypot(x - BUEHNE.x, z - BUEHNE.z);
  return Math.max(WIESE_LAUT.fern, 0.3 + (WIESE_LAUT.boxen - 0.3) * (1 - d / WIESE_LAUT.weit));
}
/**
 * Wo die Kamera der dritten Person auf der Wiese stehen darf (in den Zäunen des Teils, in dem man steht). Bis Runde 59
 * fehlte das: die Kamera wurde auf den Saal geklemmt und stand beim Herauszoomen 400 m entfernt im Partykeller
 * (Nutzer: „wenn ich rauszoome beim Festival lande ich wieder im Partykeller“).
 */
export function wieseKamera(x, z) {
  const Z = ZAUN;
  if (z < Z.z1 + 0.6) return { x0: Z.x0, x1: Z.x1, z0: Z.z0, z1: Z.z1 };
  if (z < Z.wz0 + 0.6) return { x0: Z.gx0, x1: Z.gx1, z0: Z.z1 - 6, z1: Z.wz1 };
  return { x0: Z.wx0 - 4, x1: Z.gx1, z0: Z.wz0, z1: Z.wz1 + 0.3 };
}

/**
 * Riesenrad (Lage, Größe: ../feld.js RIESENRAD — das Rad steht quer zum Haus, Achse längs z): Es dreht sich
 * gleichmäßig nach der Serverzeit (alle sehen dieselbe Stellung) mit `tempo` rad/s — eine Runde in gut einer Minute.
 * Vor dem Rad (zum Club hin, +z) steht das Tor mit der Kasse: E dort steigt in die nächste Gondel, die unten
 * vorbeikommt (zu zweit: wer kurz danach kommt, setzt sich dazu). Eine Fahrt ist eine ganze Runde, dann steigt man am
 * Tor wieder aus.
 *   haengt: so tief hängt die Mitte der Gondel unter ihrem Punkt am Kranz (die Gondeln sind für Blobs gebaut: Sitz
 *   0,75 m unter der Mitte, Dach ab 1,3 m darüber — sonst säße die Kamera im Dach); vorlauf: mindestens so viele
 *   Sekunden bis zum Einsteigen (Zeit für die zweite Person); sitz: Sitzplätze in der Gondel — die Bank steht hinten
 *   (−z), man schaut nach +z: über Bühne und Platz auf den Club, sein Dach und die Stadt dahinter (blick = Drehung der
 *   Figur)
 */
export const RAD_FAHRT = {
  tempo: 0.1,
  haengt: 2.0,
  plaetze: 2,
  vorlauf: 2.5,
  tor: { x: RIESENRAD.x, z: RIESENRAD.z + 8.5 },
  nah: 3.6,
  aus: { x: RIESENRAD.x + 2.2, z: RIESENRAD.z + 9.1 },
  sitz: [{ dx: -0.55, dz: -0.45 }, { dx: 0.55, dz: -0.45 }],
  blick: 0,
};
/** Bühne unter der untersten Gondel: Höhe des Decks, halbe Breite (x), halbe Tiefe (z), wie weit die Treppe reicht (+z). */
export const RAD_BUEHNE = { hoch: 0.75, hx: 3.0, hz: 2.5, treppe: 5.2 };
/** Dauer einer Runde (ms). */
export const RAD_RUNDE_MS = Math.round(((Math.PI * 2) / RAD_FAHRT.tempo) * 1000);
/** Winkel der Gondel k (am Kranz, 0 = rechts, π/2 = oben) zur Serverzeit t (ms). */
export function gondelWinkel(k, t) {
  return (((t / 1000) * RAD_FAHRT.tempo + (k / RIESENRAD.gondeln) * Math.PI * 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
}
/** Mitte der Gondel k zur Serverzeit t → { x, y, z } (sie hängt immer senkrecht). */
export function gondelOrt(k, t) {
  const a = gondelWinkel(k, t);
  return { x: RIESENRAD.x + Math.cos(a) * RIESENRAD.r, y: RIESENRAD.mitte + Math.sin(a) * RIESENRAD.r - RAD_FAHRT.haengt, z: RIESENRAD.z };
}
/** Wann (ms, ≥ ab) ist Gondel k das nächste Mal ganz unten (Winkel 3π/2)? */
export function gondelUnten(k, ab) {
  const ziel = (Math.PI * 3) / 2;
  const jetzt = gondelWinkel(k, ab);
  const fehlt = (((ziel - jetzt) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return ab + Math.round((fehlt / RAD_FAHRT.tempo) * 1000);
}
/** Wo sitzt man in der Gondel (Platz 0 | 1) zur Zeit t? → { x, y (Sitzfläche), z } */
export function radSitz(gondel, platz, t) {
  const g = gondelOrt(gondel, t);
  const s = RAD_FAHRT.sitz[platz === 1 ? 1 : 0];
  return { x: g.x + s.dx, y: g.y - 0.75, z: g.z + s.dz };
}

/**
 * Schießbude (eine Bude, einer schießt zur Zeit): Rücken zum Zaun an der Achterbahn, Theke zum Platz hin (+x). Die
 * Ziele laufen an der Rückwand in vier Reihen hin und her. Wer an der Theke steht, drückt E — zehn Schuss, höchstens
 * `sek` Sekunden; Klick, Leertaste oder F schießt dorthin, wohin das Gewehr zeigt.
 * (seit Runde 60, Nutzer: „Schießbude verbessern“: Gewehr in der Hand, vier statt drei Reihen, die oberen wippen, ganz
 * oben zwei schnelle goldene Enten für 5 Punkte, Treffer klappen um und sprühen Funken, ab `preis` Punkten gibt es
 * ein Kuscheltier.)
 *   x/z: Mitte der Bude; stand: wo man an der Theke steht; wand: x der Rückwand (die Ziele 0,25 m davor)
 *   reihen: y, tempo (m/s, Vorzeichen = Richtung), zahl, punkte, form, wippe (m), gross (Maßstab)
 *   preis: ab so vielen Punkten welches Kuscheltier (teile.js GEWINN: 14 Bär, 15 Hase, 16 Ente) — das beste, das passt
 */
export const SCHIESSBUDE = {
  x: 11.1,
  z: -30,
  breit: 6.2,
  tief: 3.2,
  wand: 9.6,
  theke: 12.7,
  stand: { x: 14.0, z: -30 },
  nah: 2.4,
  schuss: 10,
  sek: 30,
  best: 5,
  reihen: [
    { y: 1.0, tempo: 0.6, zahl: 6, punkte: 1, form: "ente", wippe: 0, gross: 1 },
    { y: 1.45, tempo: -0.95, zahl: 5, punkte: 2, form: "stern", wippe: 0.07, gross: 1 },
    { y: 1.9, tempo: 1.3, zahl: 4, punkte: 3, form: "scheibe", wippe: 0, gross: 1 },
    { y: 2.35, tempo: -2.1, zahl: 2, punkte: 5, form: "gold", wippe: 0.1, gross: 0.72 },
  ],
  preis: [{ ab: 12, ding: 16 }, { ab: 20, ding: 15 }, { ab: 28, ding: 14 }],
};
/** Lauf der Ziele: Breite, auf der sie umlaufen (hinter den Seitenwänden verschwinden sie). */
const LAUF = SCHIESSBUDE.breit - 0.6;
/** Ort des Ziels k in Reihe r, s Sekunden nach Beginn der Runde → { z, y, x } */
export function zielOrt(r, k, s) {
  const R = SCHIESSBUDE.reihen[r];
  const abstand = LAUF / R.zahl;
  const z = ((((k * abstand + s * R.tempo) % LAUF) + LAUF) % LAUF) - LAUF / 2;
  return { x: SCHIESSBUDE.wand + 0.25, y: R.y + (R.wippe ? Math.sin(s * 3.1 + k * 1.9) * R.wippe : 0), z: SCHIESSBUDE.z + z };
}
/** Höchstens erreichbare Punkte einer Runde (jeder Schuss trifft die oberste Reihe). */
export const SCHIESS_MAX = SCHIESSBUDE.schuss * Math.max(...SCHIESSBUDE.reihen.map((r) => r.punkte));
/** Welches Kuscheltier gibt es für so viele Punkte? → Nummer (teile.js GEWINN) oder 0 */
export const schiessPreis = (punkte) => SCHIESSBUDE.preis.reduce((ding, p) => (punkte >= p.ab ? p.ding : ding), 0);

/**
 * Buden in der Gasse an der rechten Hausseite (Öffnung zur Gasse nach −x): Mitte, Schild, Farbe des Dachs. Maße je
 * Bude breit (längs z) × tief (längs x). Die Vorderkante steht in der Linie des Zauns (ZAUN.gx1).
 */
export const BUDE = { breit: 3.4, tief: 2.4, hoch: 2.9 };
export const BUDEN = [
  { name: "ZUCKERWATTE", x: ZAUN.gx1 + BUDE.tief / 2, z: -8.5, farbe: "#ff7cc4" },
  { name: "LOSE", x: ZAUN.gx1 + BUDE.tief / 2, z: 0, farbe: "#ffcf3a" },
  { name: "CRÊPES", x: ZAUN.gx1 + BUDE.tief / 2, z: 8.5, farbe: "#19d3c5" },
];
/**
 * Bierstand am Platz (rechts, Öffnung nach −x): Hier zapft man selbst — E an der Theke öffnet die Karte (ui/BarKarte),
 * mit Maß und Glühwein, die es nur hier gibt (bar.js GETRAENKE `nur: "wiese"`). x/z: Mitte der Bude; bar: Stelle vor
 * der Theke, so nah muss man stehen (Backend festwiese.js WIESE_BAR).
 */
export const BIERSTAND = { x: 60.2, z: -24, breit: 5.0, tief: 2.6, hoch: 3.0, farbe: "#2f7fd6", bar: { x: 57.6, z: -24, nah: 3 } };
/** Bierzelt-Garnituren neben dem Bierstand: Mitte je Tisch (längs x, 2,2 m), Bänke davor und dahinter. */
export const BIERTISCHE = [{ x: 53.6, z: -29.5 }, { x: 53.6, z: -33 }, { x: 46.5, z: -24.5 }, { x: 40.5, z: -24.5 }];

/** Masten der Lichterketten: auf dem Platz ein Raster, in der Gasse und am Weg an den Zäunen. */
export const LICHTERKETTE_MASTEN = [21, 33, 46.5, 57].flatMap((x) => [-21, -28, -35].map((z) => ({ x, z })));
export const GASSE_MASTEN = [-12.6, -4.25, 4.25, 12.6].flatMap((z) => [{ x: ZAUN.gx0 + 0.25, z }, { x: ZAUN.gx1 - 0.25, z }]);
export const WEG_MASTEN = [27, 34, 41].flatMap((x) => [{ x, z: ZAUN.wz0 + 0.25 }, { x, z: ZAUN.wz1 - 0.25 }]);

/**
 * Was auf der Wiese im Weg steht (ohne Blob-Radius, wie die übrigen Hindernisse im Saal): Bühne, Schießbude,
 * Bierstand, Garnituren, Gestell und Bühne des Riesenrads, Kasse, Masten.
 */
const R = RIESENRAD;
const T = RAD_FAHRT.tor;
export const FESTWIESE_HINDERNISSE = {
  rechtecke: [
    // Bühne mit Boxentürmen (bis an den Zaun dahinter)
    { x0: BUEHNE.x - BUEHNE.turm.dx - BUEHNE.turm.breit / 2 - 0.2, x1: BUEHNE.x + BUEHNE.turm.dx + BUEHNE.turm.breit / 2 + 0.2, z0: BUEHNE.z - BUEHNE.turm.tief / 2 - 0.15, z1: ZAUN.z1 },
    // Schießbude (vom Zaun dahinter bis zur Theke)
    { x0: ZAUN.x0, x1: SCHIESSBUDE.theke + 0.3, z0: SCHIESSBUDE.z - SCHIESSBUDE.breit / 2, z1: SCHIESSBUDE.z + SCHIESSBUDE.breit / 2 },
    // Bierstand (bis an den Zaun dahinter)
    { x0: BIERSTAND.x - BIERSTAND.tief / 2, x1: ZAUN.x1, z0: BIERSTAND.z - BIERSTAND.breit / 2, z1: BIERSTAND.z + BIERSTAND.breit / 2 },
    // Garnituren: Tisch samt Bänken
    ...BIERTISCHE.map((t) => ({ x0: t.x - 1.15, x1: t.x + 1.15, z0: t.z - 0.9, z1: t.z + 0.9 })),
    // Riesenrad: Bühne unter der untersten Gondel samt Treppe davor (+z) und die Füße des Gestells (± 9 m, ± 3 m)
    { x0: R.x - 3.2, x1: R.x + 3.2, z0: R.z - 3.4, z1: R.z + RAD_BUEHNE.treppe + 0.4 },
    { x0: R.x - 9.6, x1: R.x - 8.4, z0: R.z - 3.6, z1: R.z + 3.6 },
    { x0: R.x + 8.4, x1: R.x + 9.6, z0: R.z - 3.6, z1: R.z + 3.6 },
    // Kasse neben dem Tor
    { x0: T.x - 4.6, x1: T.x - 2.6, z0: T.z - 0.4, z1: T.z + 1.2 },
  ],
  kreise: [
    ...LICHTERKETTE_MASTEN.map((m) => ({ x: m.x, z: m.z, r: 0.18 })),
    // die beiden Pfosten des Tors am Riesenrad (scene/festwiese3d.js)
    ...[-1, 1].map((s) => ({ x: T.x + s * 1.9, z: T.z - 0.6, r: 0.2 })),
    // Pfosten der Bestenliste neben der Schießbude
    { x: SCHIESSBUDE.theke + 0.72, z: SCHIESSBUDE.z - SCHIESSBUDE.breit / 2 - 0.9, r: 0.14 },
  ],
};
