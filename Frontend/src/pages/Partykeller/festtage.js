// festtage.js — Festtagsdeko (Runde 69, seit 3.12.2026, Nutzer: „kompletten Dezember Weihnachtsdeko, Schnee; kompletten
// Oktober Halloween Deko“). Rein, ohne three.js: welches Fest gerade ist, wie das Wetter dann aussieht und wo die Deko
// steht. Gebaut wird sie in scene/festtage3d.js.
//
// Welches Fest gilt, entscheidet der Kalender in deutscher Zeit (Europe/Berlin) — gerechnet aus der Serverzeit
// (Date.now() + partyVersatz), damit alle im selben Moment dasselbe sehen, auch wer eine falsche Uhr hat. Den ganzen
// Dezember Weihnachten mit Schnee, den ganzen Oktober Halloween; sonst wird nichts gebaut und nichts geladen.
//
// Lage der Deko: Modelle [m] aus zwei freien Bausätzen (beide CC0):
//   Weihnachten: Kenney „Holiday Kit 2.0“ → public/media/partykeller/festtage/weihnachten.glb (Knoten „WX_<name>“)
//   Halloween:   KayKit „Halloween Bits“ → public/media/stream3d/halloween/halloween.glb (Knoten „HW_<name>“)
// Je Stück: x/z = Mitte des Modells am Boden, h = Höhe in Metern (oder s = Maßstab), rot = Drehung um y (0: das Modell
// schaut nach +z), y = worauf es steht (sonst der Boden des Orts), r = wie breit es im Weg steht (Radius ohne Blob, 0 =
// gar nicht — es steht auf etwas oder hängt an der Wand). Orte: saal, strasse, hof, dach (Dachterrasse, Ebene 3), wiese,
// keller (die vier Karaoke-Kabinen im Untergeschoss, seit Runde 73).
// Nichts steht auf Bühne, Tanzfläche, Käfigen oder Traversentürmen (die fahren, sinken oder steigen durchs Dach).

import { BIERSTAND, BUDE, BUDEN, DIXI, DIXIS, GASSE_MASTEN, LICHTERKETTE_MASTEN, RAD_FAHRT, SCHIESSBUDE, WEG_MASTEN } from "./festwiese.js";
import { DACH, KABINE, KABINEN, UG } from "./ebenen.js";

/** Welcher Monat (1–12) ist zur Zeit ms in Deutschland? */
let monatFormat = null;
export function monatInBerlin(ms) {
  try {
    if (!monatFormat) monatFormat = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Berlin", month: "numeric" });
    const m = Number(monatFormat.format(new Date(ms)));
    if (m >= 1 && m <= 12) return m;
  } catch {
    // (ohne Zeitzonen-Daten: Winterzeit reicht für den Monatswechsel bis auf eine Stunde)
  }
  return new Date(ms + 3600000).getUTCMonth() + 1;
}

/** Feste und ihr Monat. */
export const FESTE = { halloween: 10, weihnachten: 12 };

/** Welches Fest ist zur Serverzeit ms? → "weihnachten" | "halloween" | null */
export function festtagBei(ms) {
  if (!Number.isFinite(ms)) return null;
  const m = monatInBerlin(ms);
  if (m === FESTE.weihnachten) return "weihnachten";
  if (m === FESTE.halloween) return "halloween";
  return null;
}

/**
 * Wetter im Fest: Im Dezember schneit es statt zu regnen — immer ein wenig (grund), in einem Schauer von ../wetter.js
 * dichter (bis grund + schauer); kein Gewitter, kein Regen (also kein Donner und kein Regengeräusch). Die Wolken bleiben
 * (Schneewolken). Sonst wie ../wetter.js, mit schnee 0. → { regen, wolken, gewitter, schauer, schnee }
 */
export const SCHNEE = { grund: 0.32, schauer: 0.68 };
export function festWetter(w, fest) {
  if (fest !== "weihnachten") return { ...w, schnee: 0 };
  return { ...w, regen: 0, gewitter: false, schnee: Math.min(1, SCHNEE.grund + SCHNEE.schauer * (w.regen || 0)) };
}

// ── Weihnachten ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Geschenke rund um einen Baum bei (x, z): [Modell, Abstand, Winkel, Höhe] → Stücke */
const geschenke = (x, z, liste, y) => liste.map(([m, ab, w, h], i) => ({ m, x: x + Math.cos(w) * ab, z: z + Math.sin(w) * ab, h, rot: w * 1.7 + i, y, r: 0 }));
const GESCHENKE_KLEIN = [["present-a-cube", 0.95, 0.5, 0.5], ["present-b-round", 1.0, 2.0, 0.42], ["present-a-rectangle", 1.05, 3.3, 0.38], ["present-b-cube", 0.9, 4.6, 0.36], ["present-b-rectangle", 1.0, 5.6, 0.33]];
const GESCHENKE_GROSS = [["present-a-cube", 1.55, 0.3, 0.8], ["present-b-round", 1.6, 1.4, 0.7], ["present-a-round", 1.5, 2.5, 0.75], ["present-a-rectangle", 1.65, 3.6, 0.62], ["present-b-cube", 1.55, 4.6, 0.66], ["present-b-rectangle", 1.6, 5.5, 0.55]];

/**
 * Baum links im Saal: in der Ecke zwischen Hoftür und Vorderwand, links neben der Fotobox (dort steht sonst nur eine
 * Pflanze, und niemand muss hindurch). Bis 3.12.2026 stand er bei x −9,6 / z 7,8 mitten im Gang zwischen Säule und
 * Fotobox/Umkleide — auf dem Weg von der Hoftür zur Tanzfläche (Nutzer: „Weihnachtsbaum links im Saal bisschen
 * umpositionieren, da er ein bisschen im Weg steht“). Der Halloween-Baum steht am selben Platz.
 */
const BAUM_LINKS = { x: -17.2, z: 12.0 };

/**
 * Karaoke-Kabinen (Runde 73, Nutzer: „Karaoke Kabinen sollten auch mit Festtagsschmuck sein“): in jeder Kabine dieselbe
 * Ecke hinten links — rechts steht der Mikrofonständer, an der Rückwand der Bildschirm (Rahmen bis 0,75 m an die
 * Seitenwand in Kabine 1 und 2, bis 1,2 m in den breiteren 3 und 4; Unterkante 0,46 m), an den Seitenwänden ab 1,55 m
 * vor der Rückwand die Sofas. Was höher ist als die Unterkante des Rahmens, bleibt neben dem Bildschirm (frei = so viel
 * Platz ist dort) — sonst verdeckte es den Rand des Videos. stuecke(frei) → [m, dx, dz, h, rot, r] ab der Ecke (x0, z0);
 * r: halbe Breite (alles steht im Weg, siehe kellerRechtecke). Girlanden und Birnen: scene/festtage3d.js.
 */
const kabinenEcke = (stuecke) =>
  KABINEN.flatMap((k) => {
    const frei = (k.x0 + k.x1) / 2 - KABINE.schirm.b / 2 - 0.08 - k.x0;
    return stuecke(frei).map(([m, dx, dz, h, rot, r]) => ({ m, x: k.x0 + dx, z: k.z0 + dz, h, rot, r }));
  });
/**
 * Hindernisse der Deko in den Kabinen: je Kabine ein Rechteck um ihre Ecke (wie ../ebenen.js KELLER_HINDERNISSE: mit
 * 0,35 m Rand für die Figur, MOEBEL_RAND), zur Wand hin bis hinter die Wände — so schiebt es niemanden in die Wand.
 */
export function kellerRechtecke(fest) {
  const liste = fest === "weihnachten" ? WEIHNACHTEN.keller : fest === "halloween" ? HALLOWEEN.keller : null;
  if (!liste) return [];
  return KABINEN.map((k) => {
    const drin = liste.filter((d) => d.x > k.x0 && d.x < k.x1 && d.z > k.z0 && d.z < k.z1);
    return { x0: k.x0 - 1, x1: Math.max(...drin.map((d) => d.x + d.r)) + 0.35, z0: k.z0 - 1, z1: Math.max(...drin.map((d) => d.z + d.r)) + 0.35, fest: true };
  });
}

/** Stühle der Bar (scene/saal.js BAR): dazwischen hängen Socken vorn am Tresen. */
const BAR_X = 16.4;
const HOCKER_Z = Array.from({ length: 7 }, (_, i) => -7.5 + 0.9 + i * 1.53);

export const WEIHNACHTEN = {
  // in jeder Karaoke-Kabine hinten links ein geschmückter Baum neben dem Bildschirm (Radius 0,26 × Höhe: in Kabine 1
  // und 2 gut 1,3 m hoch, in 3 und 4 1,7 m — die Decke ist bei 2,9 m) mit zwei Geschenken: eins unter dem Bildschirm
  // (niedriger als sein Rahmen), eins zum Sofa hin
  keller: kabinenEcke((frei) => {
    const R = Math.min(0.44, (frei - 0.06) / 2);
    return [
      ["tree-decorated", 0.04 + R, 0.1 + R, R / 0.26, 0.6, R + 0.01],
      ["present-a-cube", 2 * R + 0.3, 0.32, 0.28, 0.3, 0.26],
      ["present-b-round", 0.3, 2 * R + 0.3, 0.22, -0.4, 0.23],
    ];
  }),
  saal: [
    // zwei große Bäume: links in der Ecke neben der Hoftür (BAUM_LINKS), rechts zwischen Eingang und Tanzfläche (frei
    // von Tischen und Käfigen). Der linke steht unter der zweiten VIP-Fläche (Unterkante 3,64 m): 3,4 m statt 4,4 —
    // mit 4,4 schaute der Stern oben durch den Boden der VIP-Etage (Nutzer, Runde 73)
    { m: "tree-decorated", x: BAUM_LINKS.x, z: BAUM_LINKS.z, h: 3.4, rot: 0.4, r: 1.1 },
    ...geschenke(BAUM_LINKS.x, BAUM_LINKS.z, GESCHENKE_KLEIN),
    { m: "tree-decorated", x: 10.5, z: 6.0, h: 4.4, rot: -0.7, r: 1.2 },
    ...geschenke(10.5, 6.0, GESCHENKE_KLEIN.slice().reverse()),
    // Socken vorn am Tresen, je eine zwischen zwei Hockern (hängen unter der Platte, 3 cm vor dem Zierband)
    ...HOCKER_Z.slice(1).map((zh, i) => ({ m: ["sock-red", "sock-green", "sock-red-cane"][i % 3], x: BAR_X - 0.54, z: zh - 0.765, h: 0.5, rot: -Math.PI / 2, y: 0.7, r: 0 })),
  ],
  strasse: [
    // Baum am linken Ende der Straße neben der Haltestelle (dort geht es nicht weiter, niemand muss vorbei). Erst stand
    // er rechts der Tür bei x 6,5 — vor dem Laden blieben nur 0,8 m Durchgang, und das ist der Weg zur Festwiese.
    { m: "tree-decorated-snow", x: -17.3, z: 19.3, h: 4.6, rot: 0.2, r: 1.15 },
    { m: "present-a-round", x: -16.1, z: 18.5, h: 0.5, rot: 0.4, r: 0 },
    { m: "present-b-cube", x: -18.2, z: 18.3, h: 0.42, rot: -0.3, r: 0 },
    // Kranz über der Tür (vor der Fassade, unter der Tafel der Leuchtschrift)
    { m: "wreath-decorated", x: 0, z: 14.42, h: 0.82, rot: 0, y: 3.02, r: 0 },
    // Schneehaufen am Bordstein (frei von Haltestelle, Litfaßsäule, Mülleimer, Laternen, Baum und Dönerbude)
    ...[-11.3, -5.3, 0.6, 3.3, 9.1, 13.8].map((x, i) => ({ m: "snow-pile", x, z: 20.5, s: 0.85 + (i % 3) * 0.08, rot: i * 1.3, y: -0.02, r: 0.4 })),
  ],
  // Hof: nicht im Bällebad vorn rechts (../baellebad.js, samt Rand x −27,6 … −21,2, z 13,5 … 19,3), nicht vor der Hoftür
  // (z 8,1 … 10) — an der Hauswand neben dem Spaßraum und vor der Raucherecke, links neben der Hüpfburg
  hof: [
    { m: "tree-snow-b", x: -21.6, z: 5.4, h: 3.0, rot: 0.3, r: 0.6 },
    { m: "snowman-hat", x: -21.3, z: 12.4, h: 1.9, rot: -Math.PI / 2, r: 0.55 },
    { m: "snowman", x: -46.2, z: 14.0, h: 1.6, rot: Math.PI / 2, r: 0.5 },
    { m: "sled", x: -46.0, z: 17.3, s: 1.3, rot: 0.3, r: 0.55 },
    { m: "tree-snow-a", x: -47.0, z: 19.5, h: 3.2, rot: 0.9, r: 0.65 },
    { m: "snow-pile", x: -45.0, z: 19.6, s: 1.0, rot: 0.5, y: -0.02, r: 0.45 },
  ],
  // Dach: der Baum in der hinteren Ecke rechts neben der Bar (nicht vor dem Bildschirm an der Schmalseite, nicht vor dem
  // Tresen), der Schneemann neben der Raketenrampe
  dach: [
    { m: "tree-decorated", x: -3.2, z: 12.2, h: 2.4, rot: 0.9, r: 0.72 },
    { m: "present-a-cube", x: -3.9, z: 11.55, h: 0.36, rot: 0.3, r: 0.22 },
    { m: "present-b-round", x: -2.45, z: 11.6, h: 0.3, rot: 0, r: 0.2 },
    { m: "snowman-hat", x: 18.75, z: 7.4, h: 1.6, rot: -Math.PI / 2, r: 0.5 },
  ],
  wiese: [
    // der große Baum mitten auf dem Platz (zwischen den Masten der Lichterketten, Feuerkorb und Tischen)
    { m: "tree-decorated-snow", x: 40, z: -31.5, h: 7.0, rot: 0.3, r: 1.5 },
    ...geschenke(40, -31.5, GESCHENKE_GROSS).map((g) => ({ ...g, r: 0 })),
    // verschneite Tannen am hinteren Zaun (zwischen den Lichterbäumen), links und rechts am Zaun
    { m: "tree-snow-a", x: 21.5, z: -60.2, h: 4.0, rot: 0.2, r: 0.85 },
    { m: "tree-snow-c", x: 32.5, z: -60.2, h: 4.6, rot: 1.1, r: 0.95 },
    { m: "tree-snow-b", x: 43.5, z: -60.3, h: 4.2, rot: 2.0, r: 0.9 },
    { m: "tree-snow-a", x: 54.0, z: -60.2, h: 4.4, rot: 2.7, r: 0.9 },
    { m: "tree-snow-b", x: 10.5, z: -52.0, h: 3.6, rot: 0.5, r: 0.8 },
    { m: "tree-snow-c", x: 10.5, z: -46.5, h: 4.0, rot: 1.6, r: 0.85 },
    { m: "tree-snow-a", x: 11.0, z: -19.5, h: 3.8, rot: 0.8, r: 0.85 },
    { m: "tree-snow-c", x: 60.8, z: -50.5, h: 4.2, rot: 2.2, r: 0.9 },
    { m: "tree-snow-b", x: 60.8, z: -45.0, h: 3.7, rot: 0.1, r: 0.8 },
    // Schlitten mit zwei Rentieren links neben dem Riesenrad (zum Platz hin), daneben Geschenke
    { m: "sled", x: 25.4, z: -47.6, s: 2.2, rot: Math.PI / 2, r: 1.1 },
    { m: "reindeer", x: 28.2, z: -46.95, h: 1.75, rot: Math.PI / 2, r: 0.6 },
    { m: "reindeer", x: 28.2, z: -48.25, h: 1.75, rot: Math.PI / 2, r: 0.6 },
    { m: "present-a-cube", x: 24.6, z: -45.9, h: 0.6, rot: 0.4, r: 0.35 },
    { m: "present-b-rectangle", x: 25.6, z: -45.7, h: 0.5, rot: -0.2, r: 0.35 },
    // Schneemänner
    { m: "snowman-hat", x: 11.2, z: -49.3, h: 2.0, rot: 0.7, r: 0.6 }, // (Runde 73: neben der Kasse der Geisterbahn, nicht vor dem Steg)
    { m: "snowman", x: 55.5, z: -52.0, h: 1.8, rot: -0.8, r: 0.6 },
    // Zuckerstangen links und rechts jeder Bude in der Gasse (an der Linie des Zauns, nicht vor der Theke)
    ...BUDEN.flatMap((b, i) => [-1, 1].map((s) => ({ m: s < 0 ? "candy-cane-red" : "candy-cane-green", x: b.x - BUDE.tief / 2 - 0.3, z: b.z + s * (BUDE.breit / 2 + 0.25), h: 1.3, rot: Math.PI / 2 + s * 0.3 + i, r: 0.2 }))),
    // liegender Schnee am Rand des Platzes und an den Zäunen von Gasse und Weg
    ...[[10.8, -58.6, 1.3, 0.2], [30.8, -55.0, 1.2, 1.1], [44.0, -54.6, 1.3, 2.9], [58.3, -55.8, 1.2, 0.6], [60.0, -32.8, 1.1, 1.6], [12.2, -24.0, 1.2, 2.2], [21.0, -44.0, 1.1, 0.9]].map(([x, z, s, rot]) => ({ m: "snow-flat-large", x, z, s, rot, y: -0.03, r: 0 })),
    ...[[45.5, -8.5], [45.5, 0.0], [45.5, 8.5], [24.6, 20.55], [30.6, 14.9], [37.8, 20.55], [43.6, 14.9]].map(([x, z], i) => ({ m: "snow-pile", x, z, s: 0.9 + (i % 2) * 0.1, rot: i * 0.9, y: -0.02, r: 0.4 })),
  ],
};

/**
 * Liegender Schnee auf Dächern und Deckeln (Weihnachten): je Fläche ein flacher, weich gerundeter Block, 4 cm breiter
 * und tiefer als der Deckel darunter und 3 cm in ihn gesteckt — so liegt keine Fläche in derselben Ebene wie eine andere.
 * x/z: Mitte, b (längs x) × t (längs z): Maße des Deckels, oben: Oberkante des Deckels.
 */
const S = SCHIESSBUDE;
const T = RAD_FAHRT.tor;
export const SCHNEEDECKEN = [
  // Buden in der Gasse, Bierstand, Schießbude: Deckel (tief + 0,3) × (breit + 0,3), Oberkante hoch + 0,1 (scene/festwiese3d.js bude)
  ...BUDEN.map((b) => ({ ort: "wiese", x: b.x, z: b.z, b: BUDE.tief + 0.3, t: BUDE.breit + 0.3, oben: BUDE.hoch + 0.1 })),
  { ort: "wiese", x: BIERSTAND.x, z: BIERSTAND.z, b: BIERSTAND.tief + 0.3, t: BIERSTAND.breit + 0.3, oben: BIERSTAND.hoch + 0.1 },
  { ort: "wiese", x: S.x, z: S.z, b: S.tief + 0.3, t: S.breit + 0.3, oben: 3.1 + 0.1 },
  // Kasse am Riesenrad (Dach 2,3 × 1,9, Oberkante 2,52) und die drei Klohäuschen (1,32 × 1,32, Oberkante 2,31)
  { ort: "wiese", x: T.x - 3.6, z: T.z + 0.4, b: 2.3, t: 1.9, oben: 2.52 },
  ...DIXIS.map((d) => ({ ort: "wiese", x: d.x, z: d.z, b: DIXI.breit + 0.12, t: DIXI.tief + 0.12, oben: DIXI.hoch + 0.06 })),
  // Haltestelle (Dach 3,8 × 1,5 bei y 2,55, scene/strasse3d.js) und Dönerbude (Dach 4,0 × 2,5, Oberkante 3,75, scene/aussen3d.js)
  { ort: "strasse", x: -19 + 5.2, z: 21 - 0.75, b: 3.8, t: 1.5, oben: 2.6 },
  { ort: "strasse", x: 18.0, z: 19.95, b: 4.0, t: 2.5, oben: 3.75 },
  // Laden rechts der Tür (Dach 5,5 × 2,6, Oberkante 3,27, scene/aussen3d.js LADEN_H)
  { ort: "strasse", x: 7.2, z: 15.58, b: 5.5, t: 2.6, oben: 3.27 },
];

/** Masten der Lichterketten auf der Wiese (4,3 m hoch): im Oktober sitzt auf jedem ein Kürbis. */
export const WIESE_MASTEN = [...LICHTERKETTE_MASTEN, ...GASSE_MASTEN, ...WEG_MASTEN];
export const MAST_HOCH = 4.3;

// ── Halloween ────────────────────────────────────────────────────────────────────────────────────────────────────

const kuerbisse = (x, z, liste, y) => liste.map(([m, dx, dz, h, rot]) => ({ m, x: x + dx, z: z + dz, h, rot, y, r: 0 }));

export const HALLOWEEN = {
  // in jeder Karaoke-Kabine hinten links (wo im Dezember der Baum steht): Kürbis neben dem Bildschirm (Breite 1,15 ×
  // Höhe), ein kleiner darunter, davor Kerzen und ein Schädel
  keller: kabinenEcke((frei) => {
    const R = Math.min(0.36, (frei - 0.06) / 2);
    return [
      ["pumpkin_orange_jackolantern", 0.04 + R, 0.1 + R, R / 0.58, 0.5, R],
      ["pumpkin_yellow_small", 2 * R + 0.25, 0.3, 0.3, 0, 0.17],
      ["candle_triple", 0.3, 2 * R + 0.35, 0.45, 0, 0.14],
      ["skull", 2 * R + 0.2, 2 * R + 0.25, 0.24, 0.7, 0.13],
    ];
  }),
  saal: [
    // tote Bäume mit Kürbissen dort, wo im Dezember die Tannen stehen
    { m: "tree_dead_medium", x: BAUM_LINKS.x, z: BAUM_LINKS.z, h: 3.4, rot: 0.5, r: 1.0 },
    ...kuerbisse(BAUM_LINKS.x, BAUM_LINKS.z, [["pumpkin_orange_jackolantern", 0.9, 0.55, 0.7, 0.3], ["pumpkin_yellow_small", 1.05, -0.5, 0.35, 0], ["candle_triple", -0.85, 0.6, 0.5, 0], ["skull", -0.9, -0.55, 0.32, 0.6]]),
    { m: "tree_dead_large_decorated", x: 10.5, z: 6.0, h: 4.0, rot: -0.4, r: 1.0 },
    ...kuerbisse(10.5, 6.0, [["pumpkin_yellow_jackolantern", -0.95, 0.6, 0.7, -0.3], ["pumpkin_orange", 0.95, 0.65, 0.45, 0.4], ["pumpkin_orange_small", -1.0, -0.5, 0.3, 0], ["lantern_standing", 0.9, -0.7, 0.7, 0]]),
    // auf den Enden des Tresens (Platte 1,33 m hoch) und in der Mitte eine Totenkopf-Kerze
    { m: "pumpkin_orange_jackolantern", x: BAR_X - 0.05, z: -7.15, h: 0.42, rot: -Math.PI / 2, y: 1.33, r: 0 },
    { m: "pumpkin_yellow_jackolantern", x: BAR_X - 0.05, z: 3.15, h: 0.42, rot: -Math.PI / 2, y: 1.33, r: 0 },
    { m: "skull_candle", x: BAR_X - 0.05, z: -1.95, h: 0.34, rot: -Math.PI / 2, y: 1.33, r: 0 },
  ],
  strasse: [
    // (am selben Platz wie der Weihnachtsbaum, links neben der Haltestelle — nicht im Weg zur Festwiese)
    { m: "tree_dead_large_decorated", x: -17.3, z: 19.3, h: 4.4, rot: 0.6, r: 1.0 },
    ...kuerbisse(-17.3, 19.3, [["pumpkin_orange_jackolantern", -1.1, -0.7, 0.6, 0], ["pumpkin_orange_small", 1.0, -0.8, 0.3, 0]]),
    // Kürbisse neben der Tür
    { m: "pumpkin_orange_jackolantern", x: 3.7, z: 14.8, h: 0.72, rot: -0.2, r: 0.42 },
    { m: "pumpkin_yellow_small", x: 4.35, z: 14.75, h: 0.36, rot: 0, r: 0.2 },
    { m: "pumpkin_yellow_jackolantern", x: -6.1, z: 14.8, h: 0.66, rot: 0.25, r: 0.4 },
    { m: "pumpkin_orange", x: -5.4, z: 14.75, h: 0.45, rot: 0, r: 0.3 },
    { m: "candle_melted", x: -5.85, z: 15.35, h: 0.3, rot: 0, r: 0 },
  ],
  hof: [
    { m: "post_skull", x: -21.6, z: 5.4, h: 3.0, rot: -Math.PI / 2, r: 0.4 },
    { m: "pumpkin_orange_jackolantern", x: -21.3, z: 12.4, h: 0.85, rot: -Math.PI / 2, r: 0.5 },
    { m: "pumpkin_yellow", x: -21.4, z: 11.4, h: 0.5, rot: 0, r: 0.35 },
    { m: "gravemarker_B", x: -46.2, z: 14.0, h: 0.95, rot: Math.PI / 2, r: 0.4 },
    { m: "gravestone", x: -46.0, z: 16.8, h: 1.2, rot: Math.PI / 2, r: 0.5 },
    { m: "tree_dead_medium", x: -47.0, z: 19.3, h: 3.2, rot: 0.4, r: 0.6 },
    { m: "pumpkin_orange_jackolantern", x: -45.2, z: 19.5, h: 0.6, rot: Math.PI / 2, r: 0.38 },
  ],
  dach: [
    { m: "shrine_candles", x: -3.2, z: 12.3, h: 1.3, rot: Math.PI, r: 0.62 },
    { m: "pumpkin_orange_small", x: -4.0, z: 11.7, h: 0.32, rot: 0, r: 0.22 },
    { m: "pumpkin_yellow_jackolantern", x: 18.75, z: 7.4, h: 0.72, rot: -Math.PI / 2, r: 0.45 },
    { m: "candle_melted", x: 18.8, z: 6.65, h: 0.3, rot: 0, r: 0.15 },
  ],
  wiese: [
    // Friedhof rechts neben der Geisterbahn (zwischen ihrem Haus und dem Gitter ums Riesenrad), mit Nebel am Boden.
    // (Runde 73: vorher lag er vor und in dem alten Haus — nach dem Umzug der Bahn standen Gräber auf Steg und Gleis.)
    { m: "tree_dead_large_decorated", x: 31.3, z: -54.0, h: 6.0, rot: 0.3, r: 1.1 },
    { m: "gravestone", x: 27.1, z: -56.6, h: 1.4, rot: 0.05, r: 0.55 },
    { m: "gravemarker_A", x: 28.5, z: -56.4, h: 1.1, rot: 0.15, r: 0.4 },
    { m: "grave_A", x: 29.9, z: -55.8, h: 1.6, rot: -0.04, r: 0.85 },
    { m: "gravemarker_B", x: 27.0, z: -54.4, h: 1.1, rot: -0.2, r: 0.4 },
    { m: "gravestone", x: 29.3, z: -53.5, h: 1.3, rot: -0.1, r: 0.55 },
    { m: "grave_A", x: 27.6, z: -52.4, h: 1.4, rot: 0.06, r: 0.75 },
    { m: "gravemarker_A", x: 29.6, z: -51.8, h: 1.0, rot: -0.2, r: 0.4 },
    { m: "gravestone", x: 30.9, z: -51.4, h: 1.2, rot: 0.1, r: 0.5 },
    { m: "post_skull", x: 26.4, z: -51.4, h: 3.2, rot: Math.PI / 2, r: 0.35 },
    { m: "post_lantern", x: 30.9, z: -47.6, h: 3.2, rot: -Math.PI / 2, r: 0.35 },
    { m: "pumpkin_orange_jackolantern", x: 28.4, z: -50.9, h: 0.75, rot: 0.2, r: 0.45 },
    { m: "pumpkin_yellow_small", x: 29.1, z: -50.6, h: 0.35, rot: 0, r: 0.2 },
    { m: "skull", x: 26.6, z: -48.1, h: 0.34, rot: -0.6, r: 0.22 },
    { m: "ribcage", x: 28.2, z: -55.0, h: 0.5, rot: 0.8, r: 0.35 },
    { m: "bone_A", x: 28.9, z: -54.7, h: 0.12, rot: 1.9, r: 0 },
    { m: "candle_triple", x: 27.0, z: -50.9, h: 0.5, rot: 0, r: 0.2 },
    // Riesenkürbis mitten auf dem Platz (wo im Dezember die Tanne steht), drum herum kleine
    { m: "pumpkin_orange_jackolantern", x: 40, z: -31.5, h: 2.3, rot: 0.15, r: 1.35 },
    ...kuerbisse(40, -31.5, [["pumpkin_yellow_jackolantern", 1.75, 0.6, 0.8, -0.6], ["pumpkin_orange_small", 1.55, -0.95, 0.4, 0], ["pumpkin_yellow", -1.7, 0.4, 0.6, 0.3], ["pumpkin_orange_small", -1.5, -1.0, 0.35, 0], ["candle_triple", 0.3, 1.75, 0.5, 0], ["skull_candle", -0.4, -1.75, 0.45, Math.PI]]),
    // Kürbisse links und rechts jeder Bude in der Gasse
    ...BUDEN.flatMap((b, i) => [-1, 1].map((s) => ({ m: s < 0 ? "pumpkin_orange_jackolantern" : "pumpkin_yellow_jackolantern", x: b.x - BUDE.tief / 2 - 0.35, z: b.z + s * (BUDE.breit / 2 + 0.3), h: 0.62, rot: -Math.PI / 2 + s * 0.3 + i * 0.2, r: 0.38 }))),
    // an den Feuerkörben
    { m: "pumpkin_orange_jackolantern", x: 15.2, z: -40.0, h: 0.6, rot: Math.PI / 2, r: 0.38 },
    { m: "pumpkin_yellow_small", x: 37.8, z: -31.5, h: 0.4, rot: 0, r: 0.25 },
    { m: "pumpkin_orange_jackolantern", x: 58.8, z: -41.0, h: 0.6, rot: -Math.PI / 2, r: 0.38 },
  ],
};

/**
 * Was im Weg steht, für einen Ort: Kreise { x, z, r } (ohne Blob-Radius) — nur Stücke mit r > 0. Auf dem Dach als
 * Rechtecke, denn dort schiebt ../ebenen.js DACH_HINDERNISSE aus Rechtecken (dort mit 0,3 m Luft für den Blob).
 */
export function festHindernisse(fest, ort) {
  const liste = (fest === "weihnachten" ? WEIHNACHTEN : fest === "halloween" ? HALLOWEEN : null)?.[ort] || [];
  return liste.filter((d) => d.r > 0).map((d) => ({ x: d.x, z: d.z, r: d.r }));
}
export function dachRechtecke(fest) {
  return festHindernisse(fest, "dach").map((k) => ({ x0: k.x - k.r - 0.3, x1: k.x + k.r + 0.3, z0: k.z - k.r - 0.3, z1: k.z + k.r + 0.3, fest: true }));
}

/** Boden eines Orts (y): Dachterrasse auf DACH.hoch, Karaoke-Kabinen auf UG.hoch, sonst 0. */
export const ortBoden = (ort) => (ort === "dach" ? DACH.hoch : ort === "keller" ? UG.hoch : 0);
export const ORTE = ["saal", "strasse", "hof", "dach", "wiese", "keller"];
