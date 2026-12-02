// ebenen.js — oben im Partykeller: Gogo-Käfige, Treppe und VIP-Empore über der Bar, Dachterrasse. Maße und
// Rechnungen, die Seite und Server teilen (Backend/partykeller/aussen.js OBEN, BAR2, KAEFIGE — Werte gleich halten).
// Rein, ohne three.js.
//
// Ebenen: 0 = Saal und draußen, 1 = Treppe, 2 = Empore, 3 = Dachterrasse, 4 = Untergeschoss (Karaoke-Kabinen). Die Empore liegt ÜBER begehbarem Boden
// (der Bar): Deshalb reicht die Stelle (x, z) allein nicht — jede Figur trägt ihre Ebene mit, und gewechselt wird nur
// an den Enden der Treppe bzw. mit dem Aufzug.

import { begehbar, spassTief } from "./aussen.js";
import { CASINO, CASINO_HINDERNISSE } from "./casino.js";
import { schachtRechteck, vorTuer } from "./aufzug.js";
import { BAENKE, DACH_KUEBEL, DACH_RUNDE, FEUERSCHALE, MARSH_DOSE, RAMPE, TELESKOP } from "./dachSpiele.js";

export const EBENE = { saal: 0, treppe: 1, empore: 2, dach: 3, keller: 4 };
/** Wohin der Aufzug fährt (Tafel im Aufzug: ui/AufzugWahl.jsx). */
export const ETAGEN = [
  { ebene: EBENE.dach, name: "Dachterrasse", hinweis: "Feuerschale, Flaschendrehen, Raketen, Bar", farbe: "#ffd23f" },
  { ebene: EBENE.saal, name: "Saal", hinweis: "Tanzfläche, Bar, Bühne", farbe: "#ff3f9e" },
  { ebene: EBENE.keller, name: "Karaoke-Kabinen", hinweis: "Untergeschoss", farbe: "#19d3c5" },
];
/** Empore: Fläche des Bodens und seine Höhe. */
// (x1 reicht seit 26.11.2026 bis an die Wand bei x = 20 — vorher blieb dort ein Spalt von 25 cm offen)
export const EMPORE = { x0: 13.4, x1: 19.97, z0: -7.4, z1: 3.4, hoch: 3.8 };
/**
 * Was seit 25.11.2026 an der Empore hängt (alles auf ihrer Höhe, Ebene 2): ein Steg an der rechten Seite nach vorn,
 * eine Brücke an der Vorderwand über den Eingang und drüben die zweite VIP-Fläche über den Sofas.
 */
export const STEG = { x0: 13.4, x1: 15.8, z0: 3.4, z1: 11.0 };
export const BRUECKE = { x0: -15.1, x1: 15.8, z0: 11.0, z1: 13.4 };
// (z0 seit dem 27.11.2026 bis an die Bühnenwand bei z −14 statt −9 — Nutzer: „Balkon auf der Lounge-Seite bis an die
// DJ-Wand ziehen“)
export const EMPORE2 = { x0: -19.97, x1: -15.1, z0: -13.97, z1: 13.4 };
/**
 * Gläserner Pfad und VIP-Tanzfläche (seit 27.11.2026, Nutzer: „gläserner Pfad von der Mitte der VIP-Brücke Richtung
 * Tanzfläche mit einer kleinen Tanzfläche für die VIPs … Ende der Tanzfläche geht bis ca. Anfang der anderen, damit sie
 * noch hochfahren kann“). Auf Höhe der Empore (Ebene 2). Die Tanzfläche endet bei z 4,3 — die Dachluke reicht bis
 * z 4,0 (scene/dach.js LUKE), die große Tanzfläche bis 2,8: so fährt sie bei „Dach auf“ frei an ihr vorbei.
 * Gebaut in scene/vipTanz3d.js. (Backend aussen.js OBEN[2] — die begehbaren Flächen gleich halten.)
 */
export const VIP_TANZ = { x0: -3.6, x1: 3.6, z0: 4.3, z1: 8.8 };
export const VIP_PFAD = { x0: -1.2, x1: 1.2, z0: VIP_TANZ.z1, z1: BRUECKE.z0 };
/**
 * Möbel auf den beiden VIP-Flächen (gebaut in scene/oben3d.js, im Weg beim Laufen: EMPORE_HINDERNISSE).
 * Sofa: x/z = Mitte, lang = Länge, blick = wohin man darauf schaut (0 = +z, 1 = +x, 2 = −z, 3 = −x); es ist 1 m tief.
 * Tisch: x/z = Mitte, r = Radius. fl: 0 = Empore über der Bar, 1 = Fläche über den Sofas.
 */
export const VIP_SOFAS = [
  // über der Bar: eine Sitzgruppe — ein langes Sofa an der Wand, links und rechts je eins über Eck
  { x: 19.36, z: -2.6, lang: 4.4, blick: 3, fl: 0 },
  { x: 17.75, z: -5.4, lang: 2.2, blick: 0, fl: 0 },
  { x: 17.75, z: 0.2, lang: 2.2, blick: 2, fl: 0 },
  // über den Sofas: ein Sofa an der Wand (bis 26.11.2026 drei — seit 27.11. stehen dort die VIP-Räume, VIP_RAEUME)
  { x: -19.36, z: 4.2, lang: 3.2, blick: 1, fl: 1 },
];
export const VIP_TISCHE = [
  { x: 17.5, z: -2.6, r: 0.6, fl: 0 },
  { x: -19.2, z: 6.9, r: 0.48, fl: 1 },
];
/** Grundfläche eines Sofas → { x0, x1, z0, z1 }. */
export function sofaFlaeche(s) {
  const quer = s.blick % 2 === 1; // steht längs z
  const hx = quer ? 0.5 : s.lang / 2;
  const hz = quer ? s.lang / 2 : 0.5;
  return { x0: s.x - hx, x1: s.x + hx, z0: s.z - hz, z1: s.z + hz };
}
/**
 * Wo die Mitte eines Blobs auf Ebene 2 nicht stehen kann: je Sitzgruppe EIN Rechteck um alle ihre Möbel, um einen
 * knappen Blob-Radius vergrößert. Ein Rechteck je Möbel ging schief: Wo sich zwei überlappen (Sofas über Eck, Tisch
 * neben Sofa), schob das eine in das andere und wieder zurück. Zur Wand hin reicht das Rechteck bis hinter die Wand —
 * sonst würde man auf der Wandseite „hinausgeschoben“ (deshalb dort unendlich).
 */
const MOEBEL_RAND = 0.35;
/**
 * Die VIP-Räume (seit 27.11.2026, gebaut in scene/vipRaeume.js) sind ein eigener Anbau außen an der linken Hauswand,
 * auf Höhe der Empore — wie das WC rechts: drei Zimmer mit Wänden und Decke, je mit einer Tür in der Saalwand zur
 * zweiten VIP-Fläche (Nutzer 27.11.2026: „eigene Räume, nicht nur mit Trennwänden abgetrennte Bereiche auf den
 * Balkonen“; davor standen sie auf der VIP-Fläche selbst). Innenmaß je Zimmer: x0…x1 × z0…z1, Höhe `hoch`.
 *   raeume    hinten das rote Zimmer, in der Mitte der Whirlpool, vorn das Foyer des Casinos (Tür jeweils in der Mitte)
 *   bett      im roten Zimmer an der Rückwand
 *   pool      Mitte, Radius, so tief steht man im Wasser
 * (Seit Runde 59, 30.11.2026 — Nutzer: „Whirlpool und Gamblingraum tauschen und den Gamblingraum wesentlich
 * vergrößern“: Der Whirlpool ist in die Mitte gezogen, die Automaten stehen im Casino (../casino.js). Das vordere
 * Zimmer ist das Foyer; nach hinten ist es offen zur Halle auf dem Dach der Spielhalle.)
 * (Backend: aussen.js OBEN[2] — die begehbaren Flächen dort gleich halten.)
 */
export const VIP_RAEUME = {
  x0: -26.3,
  x1: -20.3, // Außenseite der Hauswand
  hoch: 3.0,
  tuerB: 1.4,
  tuerH: 2.4,
  raeume: [
    // (das rote Zimmer reicht seit dem 27.11.2026 bis an die Bühnenwand: 8,2 statt 4 m — Nutzer: „wesentlich größer“)
    { id: "rot", name: "ROTES ZIMMER", farbe: "#ff2a4d", z0: -13.8, z1: -5.6 },
    { id: "pool", name: "WHIRLPOOL", farbe: "#7ff3ff", z0: -5.4, z1: -1.4 },
    { id: "casino", name: "CASINO", farbe: "#ffd23f", z0: -1.2, z1: 2.85 },
  ],
  // Bett an der Rückwand, genau gegenüber der Tür; Sessel in der hinteren Ecke
  // (seit 27.11.2026 3 × 3 m statt 2 × 1,7 m — Nutzer: „das Bett muss noch größer“; der Blob liegt jetzt ganz darauf)
  bett: { x0: -26.24, x1: -23.24, z0: -11.2, z1: -8.2 },
  sessel: { x0: -26.25, x1: -25.15, z0: -13.4, z1: -12.4 },
  // (seit 27.11.2026 0,8 statt 0,5 m tief — Nutzer: „den Whirlpool tiefer machen“; man steht bis zu den Schultern drin —
  // mit 0,95 schauten nur noch die Augen heraus)
  // (seit Runde 59 im mittleren Zimmer: z −3,4 statt 0,82)
  pool: { x: -23.4, z: -3.4, r: 1.5, tief: 0.8 },
};
/**
 * Auf dem Bett liegen (seit 27.11.2026; Backend keller.js BETT — Mitte und `ab` gleich halten): Mitte der Liegefläche,
 * wo man nach dem Aufstehen steht, von wo aus E geht. lage: Halter der liegenden Figur (Kopf am Kopfteil — der Blob
 * ist gut 2 m lang, das Bett 3 m); oese: Höhe der Ösen an den Pfosten über der Empore.
 */
export const BETT = {
  x: (VIP_RAEUME.bett.x0 + VIP_RAEUME.bett.x1) / 2,
  z: (VIP_RAEUME.bett.z0 + VIP_RAEUME.bett.z1) / 2,
  ab: { x: -22.6, z: -9.7 },
  nah: 3.0,
  lage: { x: -24.4, y: 0.95 },
  oese: { x: VIP_RAEUME.bett.x0 + 0.3, y: 1.42, z: (VIP_RAEUME.bett.z1 - VIP_RAEUME.bett.z0) / 2 + 0.07 },
};
/**
 * Andreaskreuz im roten Zimmer an der hinteren Seitenwand (seit Runde 32; festmachen seit 27.11.2026 — Backend
 * keller.js KREUZ: x, z, nah und ab gleich halten). x/z: wo man festgemacht steht (Rücken am Kreuz, Blick +z), ab: wo
 * man danach steht. Das Kreuz selbst: Mitte kx, Höhe der Mitte über dem Boden y, Oberfläche der Wand wandZ, halbe
 * Länge eines Balkens arm, Neigung der Balken winkel; die Manschetten sitzen an den Enden, manschZ vor der Wand.
 */
// (seit 27.11.2026 größer: Mit Balken von 2,3 m lagen die oberen Manschetten auf Kopfhöhe der 2,6 m großen Figuren — die
// Hände verschwanden hinter dem Kopf. Jetzt 3 m, die Hände sitzen schräg über dem Kopf; oben bleibt Luft bis zur
// roten Lichtleiste an der Wand.)
export const KREUZ = { x: -22.4, z: -12.98, nah: 2.6, ab: { x: -22.4, z: -11.8 }, kx: -22.4, y: 1.5, wandZ: VIP_RAEUME.raeume[0].z0 + 0.04, arm: 1.4, balken: 1.5, winkel: 0.6, manschZ: 0.24 };
/** Lage einer Manschette (oben: die beiden für die Hände; s: −1 links vom Kreuz aus gesehen, +1 rechts) über dem Boden. */
export const kreuzManschette = (s, oben = true) => ({ x: KREUZ.kx + s * KREUZ.arm * Math.sin(KREUZ.winkel), y: KREUZ.y + (oben ? 1 : -1) * KREUZ.arm * Math.cos(KREUZ.winkel), z: KREUZ.wandZ + KREUZ.manschZ });
/** Mitte der Tür eines VIP-Raums (z) — in der Saalwand bei x = −20. */
export const vipTuerZ = (r) => (r.z0 + r.z1) / 2;
/** In welchem VIP-Raum steht man? → 0 (rot) | 1 (Whirlpool) | 2 (Casino: Foyer und Halle dahinter) oder −1. */
export function vipRaumBei(x, z, ebene) {
  if (ebene !== 2 || x > VIP_RAEUME.x1 + 0.15) return -1;
  // (hinter dem Anbau liegt die Halle des Casinos — Runde 59)
  if (x < VIP_RAEUME.x0 - 0.05) return x >= CASINO.halle.x0 - 0.2 && z >= CASINO.halle.z0 - 0.2 && z <= CASINO.halle.z1 + 0.2 ? VIP_RAEUME.raeume.findIndex((r) => r.id === "casino") : -1;
  return VIP_RAEUME.raeume.findIndex((r) => z >= r.z0 - 0.1 && z <= r.z1 + 0.1);
}
/**
 * Im Whirlpool steht man tiefer: Versatz der Höhe (negativ) für eine Figur auf Ebene `ebene` bei x/z, sonst 0. Am Rand
 * geht es über 60 cm hinein bergab (wie eine Stufe) — bei 95 cm Tiefe sackte man sonst schlagartig ab.
 */
export function poolTief(ebene, x, z) {
  // (seit Runde 37 auch unten: der Boden des Spaßraums liegt tiefer als der Hof, vorn führen Stufen hinunter)
  if (ebene === 0) return spassTief(x, z);
  if (ebene !== 2) return 0;
  const P = VIP_RAEUME.pool;
  const rein = (P.r - 0.15 - Math.hypot(x - P.x, z - P.z)) / 0.6;
  return rein > 0 ? -P.tief * Math.min(1, rein) : 0;
}
/**
 * Begehbar in den VIP-Räumen (schon um den Blob-Radius kleiner): vor dem Bett, vor den Automaten, der ganze
 * Whirlpool-Raum — dazu je Tür ein Durchgang, der in die zweite VIP-Fläche reicht. Statt Hindernissen ist der Platz
 * vor den Möbeln die Fläche selbst (ein Hindernis an der Rückwand schob einen sonst in die Seitenwand).
 */
const R_ = 0.45;
const ROT_ = VIP_RAEUME.raeume[0];
const VIP_RAUM_FLAECHEN = [
  // rotes Zimmer: vor dem Bett über die ganze Länge (vorn am Andreaskreuz 85 cm Abstand), dazu links und rechts neben dem Bett
  { x0: VIP_RAEUME.bett.x1 + R_, x1: VIP_RAEUME.x1 - R_, z0: ROT_.z0 + 0.85, z1: ROT_.z1 - R_ },
  { x0: VIP_RAEUME.x0 + R_, x1: VIP_RAEUME.bett.x1 + R_, z0: VIP_RAEUME.sessel.z1 + R_, z1: VIP_RAEUME.bett.z0 - R_ },
  { x0: VIP_RAEUME.x0 + R_, x1: VIP_RAEUME.bett.x1 + R_, z0: VIP_RAEUME.bett.z1 + R_, z1: ROT_.z1 - R_ },
  // Whirlpool (seit Runde 59 in der Mitte): vor den Liegen
  { x0: VIP_RAEUME.x0 + 1.25, x1: VIP_RAEUME.x1 - R_, z0: VIP_RAEUME.raeume[1].z0 + R_, z1: VIP_RAEUME.raeume[1].z1 - R_ },
  // Casino (Runde 59): das Foyer bis hinein in die Halle (nach hinten offen), die Halle bis an ihre Wände
  // (Backend aussen.js OBEN[2] gleich; was darin steht: ../casino.js CASINO_HINDERNISSE)
  { x0: -27.2, x1: VIP_RAEUME.x1 - R_, z0: VIP_RAEUME.raeume[2].z0 + R_, z1: VIP_RAEUME.raeume[2].z1 - R_ },
  { x0: CASINO.halle.x0 + R_, x1: -27.11, z0: CASINO.halle.z0 + R_, z1: CASINO.halle.z1 - R_ },
  ...VIP_RAEUME.raeume.map((r) => ({ x0: -21.0, x1: -19.0, z0: vipTuerZ(r) - 0.3, z1: vipTuerZ(r) + 0.3 })),
];
/**
 * Auf dem Bett im roten Zimmer stehen (seit Runde 48, 28.11.2026 — Nutzer: „aufs Bett springen können“): BETT_OBEN ist
 * die Matratze, auf der die Mitte einer Figur stehen kann (Abstand zu Kopfteil und Pfosten), hoch ihre Oberkante über
 * der Empore (scene/vipRaeume.js: 0,5 m). Hinauf kommt man nur im Sprung (scene/saalSzene.js); dafür reicht BETT_ZONE
 * bis an die Flächen rund ums Bett (sonst schöbe einen die Lücke dazwischen zurück). Auf der Matratze zeigt ein Sprung
 * nur, was über ihre Höhe hinausgeht — man hüpft auf ihr, ohne an die Decke zu stoßen. (Backend aussen.js OBEN[2]
 * kennt BETT_ZONE als begehbar.)
 */
export const BETT_OBEN = { x0: VIP_RAEUME.bett.x0 + 0.72, x1: VIP_RAEUME.bett.x1 - 0.2, z0: VIP_RAEUME.bett.z0 + 0.4, z1: VIP_RAEUME.bett.z1 - 0.4, hoch: 0.5 };
export const BETT_ZONE = { x0: BETT_OBEN.x0, x1: VIP_RAEUME.bett.x1 + R_, z0: VIP_RAEUME.bett.z0 - R_, z1: VIP_RAEUME.bett.z1 + R_ };
/** Steht (x, z) auf der Matratze? */
export const aufBett = (ebene, x, z) => ebene === EBENE.empore && x >= BETT_OBEN.x0 && x <= BETT_OBEN.x1 && z >= BETT_OBEN.z0 && z <= BETT_OBEN.z1;
/** Liegt (x, z) im Bereich ums Bett, in dem man nur im Sprung oder auf der Matratze sein kann? */
export const inBettZone = (ebene, x, z) => ebene === EBENE.empore && x >= BETT_ZONE.x0 && x <= BETT_ZONE.x1 && z >= BETT_ZONE.z0 && z <= BETT_ZONE.z1;

export const EMPORE_HINDERNISSE = [0, 1].map((fl) => {
  const teile = [...VIP_SOFAS.filter((s) => s.fl === fl).map(sofaFlaeche), ...VIP_TISCHE.filter((t) => t.fl === fl).map((t) => ({ x0: t.x - t.r, x1: t.x + t.r, z0: t.z - t.r, z1: t.z + t.r }))];
  const x0 = Math.min(...teile.map((r) => r.x0));
  const x1 = Math.max(...teile.map((r) => r.x1));
  return {
    x0: x0 < -19 ? -Infinity : x0 - MOEBEL_RAND,
    x1: x1 > 19 ? Infinity : x1 + MOEBEL_RAND,
    z0: Math.min(...teile.map((r) => r.z0)) - MOEBEL_RAND,
    z1: Math.max(...teile.map((r) => r.z1)) + MOEBEL_RAND,
    // ab dieser Höhe der Füße ist man darüber — die NIEDRIGSTE Fläche der Gruppe (VIP-Tisch, moebel.js MOEBEL_HOCH):
    // wer oben auf irgendeinem Möbel der Gruppe steht, darf sich in ihr bewegen (seit 29.11.2026)
    sprung: 0.495,
  };
});
const EMPORE_UND_CASINO = [...EMPORE_HINDERNISSE, ...CASINO_HINDERNISSE];
/** Treppe an der rechten Wand: unten bei z = unten (am Boden), oben bei z = oben (an der Empore). */
export const TREPPE = { x0: 17.5, x1: 19.3, oben: 3.4, unten: 6.7 };
/** Dachterrasse: Fläche des Decks auf dem festen Dach (vor der Luke) und seine Höhe. */
// (die Decke des Saals liegt seit 25.11.2026 bei 9,5 m statt 7,5 m — scene/saal.js SAAL.hoehe)
export const DACH = { x0: -9.2, x1: 19.4, z0: 5.2, z1: 13.2, hoch: 9.82 };
/** Aufzug: Tür unten in der Vorderwand, Kabine oben auf dem Dach; steh = wo man davor bzw. danach steht. */
// (seit 25.11.2026 in der Ecke vorn rechts, wo vorher das WC war — neben dem Hockeytisch war es zu eng)
// (seit 25.11.2026 hält er auch im Untergeschoss: keller = wo man dort vor der Tür steht)
// (seit Runde 60 läuft man selbst in die Kabine: Lage der Türen und der Kabinenraum stehen in ./aufzug.js AUFZUG_HALTE;
// unten/oben/keller = wo man vor der Tür steht)
export const AUFZUG = { x: 17.4, unten: vorTuer(0), oben: vorTuer(3), keller: vorTuer(4), nah: 3 };
/**
 * Untergeschoss unter der Ecke vorn rechts (zwischen Saalboden und der Halle darunter), nur per Aufzug: vorn ein
 * Flur (z ab flurZ), dahinter die Karaoke-Kabinen. Innenmaße; hoch = Höhe des Bodens; wand = Dicke der Wände.
 */
// (seit 26.11.2026 größer: die Kabinen waren 4,4 × 3,7 m, jetzt 5,5 × 7,3 m.)
// (seit 27.11.2026 noch größer, Nutzer: „eine größere Lobby und 1–2 Karaoke-Räume mehr“: nach links bis x −6,2 — vor
// dem Schacht der Tanzfläche, dessen Wand bei z 2,9 steht; die Rückwand bleibt mit z0 3,4 zehn Zentimeter davor —, und
// nach vorn bis z 16,6 unter den Gehweg. Vier Kabinen, davor die Lobby über die ganze Breite. Der Aufzug steht als
// Schacht in der Ecke vorn rechts der Lobby (lift), seine Tür bleibt, wo sie war.)
// (seit dem 29.11.2026 drei Meter tiefer, bis z 19,6 — Nutzer: „eine Bar auch noch zu den Karaoke-Kabinen in den Flur,
// dafür die Lobby noch ein bisschen breiter“. Die Bar steht in der Mitte der Vorderwand: BAR3.)
// (Runde 62, 2.12.2026: Der Aufzugschacht stand bis dahin als Block in der Ecke vorn rechts der Lobby (lift) und
// öffnete sich zur Kabinenwand — wer ausstieg, stand vor der Tür von Kabine 1. Jetzt liegt er hinter der rechten
// Stirnwand (./aufzug.js AUFZUG_HALTE[4]); die Lobby ist ein volles Rechteck und vorn rechts 2,6 × 6,6 m größer.)
export const UG = { hoch: -4.2, x0: -6.2, x1: 18.8, z0: 3.4, z1: 19.6, flurZ: 10.0, wand: 0.3 };
/**
 * Karaoke-Kabinen (Runde 26): Innenraum je Kabine, tuer = Mitte der Tür zum Flur (in x). In jeder läuft ein eigenes
 * Lied. (Backend/partykeller/aussen.js KABINEN — gleich halten.)
 */
export const KABINEN = [
  { x0: 13.3, x1: 18.8, z0: 3.4, z1: 9.7, tuer: 16.05, farbe: "#ff3f9e", name: "Kabine 1" },
  { x0: 7.4, x1: 12.9, z0: 3.4, z1: 9.7, tuer: 10.15, farbe: "#19d3c5", name: "Kabine 2" },
  { x0: 0.6, x1: 7.0, z0: 3.4, z1: 9.7, tuer: 3.8, farbe: "#ffd23f", name: "Kabine 3" },
  { x0: -6.2, x1: 0.2, z0: 3.4, z1: 9.7, tuer: -3.0, farbe: "#8fd1ff", name: "Kabine 4" },
];
/**
 * Möbel in der Lobby (Hindernisse beim Laufen, ohne Blob-Radius): zwei Sitzecken an der Vorderwand, dazwischen die Bar
 * (seit 29.11.2026; vorher drei Sitzecken und eine kleine Theke an der linken Wand). Gebaut in scene/keller3d.js.
 */
export const LOBBY_ECKEN = [-2.2, 11.4]; // Mitte jeder Sitzecke (x)
/**
 * Bar in der Lobby (Runde 55): Tresen an der Vorderwand, dahinter der Barkeeper. x/z = Stelle vor dem Tresen, nah = so
 * nah muss man stehen, um zu bestellen (Backend/partykeller/aussen.js BAR3 — gleich halten). tresen: Maße des Tresens.
 */
export const BAR3 = { x: 4.6, z: 16.5, nah: 3, tresen: { x0: 2.0, x1: 7.2, z0: UG.z1 - 2.25, z1: UG.z1 - 1.65 } };
const KELLER_RAND = MOEBEL_RAND; // so weit bleibt die Mitte einer Figur von den Möbeln weg
// (mit dem Rand, den eine Figur zu Möbeln hält, und an der Wand bis in sie hinein — sonst schöbe begrenzeOben eine
// Figur über die Wandkante statt in den Raum)
// sprung: ab dieser Höhe der Füße ist man über der Sitzecke (die niedrigste Fläche darin: die Polster, moebel.js) bzw. über der
// Bank einer Karaoke-Kabine. Die Bänke stehen als schmaler Streifen 0,4–0,5 m vor jeder Seitenwand: am Boden bleibt man
// davor, im Sprung kommt man hinauf (moebel.js KABINE_BANK; die Flächen der Kabinen in OBEN[4] reichen dafür bis 0,4 m
// an die Wand).
export const KELLER_HINDERNISSE = [
  ...LOBBY_ECKEN.map((x) => ({ x0: x - 1.95 - KELLER_RAND, x1: x + 1.95 + KELLER_RAND, z0: UG.z1 - 1.9 - KELLER_RAND, z1: UG.z1 + 1.4, sprung: 0.42 })),
  // Bar: der Tresen bis an die Vorderwand (dahinter steht der Barkeeper — dort hinein kommt niemand)
  { x0: BAR3.tresen.x0 - KELLER_RAND, x1: BAR3.tresen.x1 + KELLER_RAND, z0: BAR3.tresen.z0 - KELLER_RAND, z1: UG.z1 + 1.4 },
  ...KABINEN.flatMap((k) => [
    // (raus: immer zur Raummitte hinaus — der Streifen ist nur 10 cm breit; mit einem großen Schritt landete man sonst
    // hinter seiner Mitte und wurde zur Wand hin durchgeschoben)
    { x0: k.x0 + 0.39, x1: k.x0 + 0.5, z0: k.z0 + 0.5, z1: k.z1 - 0.35, sprung: 0.42, raus: "x1" },
    { x0: k.x1 - 0.5, x1: k.x1 - 0.39, z0: k.z0 + 0.5, z1: k.z1 - 0.35, sprung: 0.42, raus: "x0" },
  ]),
];
/** Raumhöhe, Türöffnung und der Bildschirm an der Rückwand (16:9, Mitte in y über dem Boden des Untergeschosses). */
// (der Bildschirm ist mit der Kabine gewachsen: 3,84 × 2,16 m statt 2,56 × 1,44 m)
export const KABINE = { hoch: 2.9, tuerBreit: 1.5, tuerHoch: 2.4, schirm: { b: 3.84, h: 2.16, y: 1.62 } };
/** Steht (x, z) an der Schiebetür von Kabine k (davor im Flur oder dahinter in der Kabine)? Dann fährt sie auf. */
export const anKabinenTuer = (k, x, z) => Math.abs(x - KABINEN[k].tuer) < 1.7 && Math.abs(z - UG.flurZ) < 2.0;
/** In welcher Kabine steht man? → 0 … 3 oder −1. ebene = Ebene der Figur (nur im Untergeschoss gibt es Kabinen). */
export function kabineBei(x, z, ebene) {
  return ebene === EBENE.keller ? KABINEN.findIndex((k) => z < k.z1 + 0.15 && x > k.x0 - 0.2 && x < k.x1 + 0.2) : -1;
}
/** Kleine Bar auf dem Dach: Stelle vor dem Tresen. */
export const BAR2 = { x: -7.5, z: 11.0, nah: 3 };
/** Gogo-Käfige links und rechts der Bühne (Stange Nr. 3 rechts, Nr. 4 links): Mitte, Höhe des Podests. */
export const KAEFIGE = [{ x: 11.6, z: -10.6 }, { x: -11.6, z: -10.6 }];
/**
 * So hoch schwebt ein Gogo-Käfig, wenn die Tanzfläche auf `hoehe` ist: Bei „Dach auf“ steigt er mit und zieht dabei
 * vier Meter über die Fläche hinaus (Nutzer 27.11.2026: „Käfige höher“). Bei der Abfahrt fährt er durch seinen eigenen
 * Schacht mit hinunter in den Keller und hängt dort auf Höhe der Tanzfläche („mit in den Keller fahren lassen“).
 */
export const kaefigHoch = (hoehe) => (hoehe > 0 ? hoehe + 4 * Math.min(1, hoehe / 5) : hoehe);
/** Schacht eines Käfigs im Boden (Quadrat um ihn): Loch im Saalboden, Schachtwände, Loch in der Hallendecke. */
export const kaefigSchacht = (k) => ({ x0: k.x - 1.2, x1: k.x + 1.2, z0: k.z - 1.2, z1: k.z + 1.2 });
// hoch: so hoch steht der Boden des Käfigs (das Podest). Seit dem 27.11.2026 1,4 statt 0,4 m — Nutzer: „Käfige höher
// stellen“ (das hatte ich zuerst als Flughöhe gelesen). Davor führt eine Treppe hinauf (scene/oben3d.js; sie bleibt
// stehen, wenn der Käfig fliegt oder in den Keller fährt). treppe: so weit reicht sie vor den Käfig (z).
export const KAEFIG = { hoch: 1.4, radius: 1.05, treppe: 1.1 };

/** Flächen, in denen die Mitte eines Blobs auf der jeweiligen Ebene stehen darf. */
export const OBEN = {
  1: { x0: 17.6, x1: 19.2, z0: 3.5, z1: 7.1 },
  2: [
    { x0: 13.9, x1: 19.2, z0: -6.9, z1: 3.3 }, // Empore über der Bar
    { x0: 17.6, x1: 19.2, z0: 3.3, z1: 3.85 }, // Absatz der Treppe
    { x0: 13.9, x1: 15.3, z0: 3.3, z1: 12.9 }, // Steg nach vorn
    { x0: -15.6, x1: 15.3, z0: 11.5, z1: 12.9 }, // Brücke über den Eingang
    { x0: -19.2, x1: -15.6, z0: -13.45, z1: 12.9 }, // zweite VIP-Fläche über den Sofas (bis an die Bühnenwand)
    { x0: -3.1, x1: 3.1, z0: 4.8, z1: 8.3 }, // VIP-Tanzfläche aus Glas (seit 27.11.2026, VIP_TANZ)
    { x0: -0.7, x1: 0.7, z0: 8.0, z1: 11.8 }, // gläserner Pfad von der Brücke dorthin (VIP_PFAD)
    ...VIP_RAUM_FLAECHEN, // die drei VIP-Räume im Anbau mit ihren Türen (seit 27.11.2026)
  ],
  3: { x0: -8.7, x1: 18.9, z0: 5.7, z1: 12.7 },
  // Untergeschoss: Lobby (seit Runde 62 über die ganze Breite — der Aufzug sitzt in der rechten Stirnwand), dann je
  // Kabine der Raum und sein Durchgang
  4: [
    { x0: -5.7, x1: 18.3, z0: 10.5, z1: UG.z1 - 0.5 },
    { x0: 13.7, x1: 18.4, z0: 3.9, z1: 9.35 },
    { x0: 15.65, x1: 16.45, z0: 9.2, z1: 10.6 },
    { x0: 7.8, x1: 12.5, z0: 3.9, z1: 9.35 },
    { x0: 9.75, x1: 10.55, z0: 9.2, z1: 10.6 },
    { x0: 1.0, x1: 6.6, z0: 3.9, z1: 9.35 },
    { x0: 3.4, x1: 4.2, z0: 9.2, z1: 10.6 },
    { x0: -5.8, x1: -0.2, z0: 3.9, z1: 9.35 },
    { x0: -3.4, x1: -2.6, z0: 9.2, z1: 10.6 },
  ],
};
/** Was auf dem Dach im Weg steht (Aufbau des Hauses, Aufzugkabine, Tresen der Bar, Feuertonne). */
export const DACH_HINDERNISSE = [
  { x0: -7.75, x1: -6.45, z0: 5.2, z1: 6.75 }, // Treppe zur Rutsche (Runde 37, scene/rutsche3d.js)
  { x0: 10.5, x1: 14.5, z0: 7.1, z1: 10.1 },
  schachtRechteck(3, 0.45), // Schacht des Aufzugs (seit Runde 60 mit Kabinenraum; hinein regelt ./aufzug.js kabinenSchritt)
  { x0: -9.2, x1: -5.8, z0: 11.1, z1: 13.4 }, // Tresen der Dachbar (seit 29.11.2026 0,5 m weiter vorn) + Barkeeperin
  // (Runde 55: statt der Feuertonne die Feuerschale mit drei Bänken; die Liegen 1,8 m weiter links; dazu Flasche der
  // Runde, Dose mit Marshmallows, Teleskop, Raketenrampe und Pflanzkübel — Lage in ./dachSpiele.js)
  { x0: FEUERSCHALE.x - 0.95, x1: FEUERSCHALE.x + 0.95, z0: FEUERSCHALE.z - 0.95, z1: FEUERSCHALE.z + 0.95 },
  ...BAENKE.map((w) => {
    const x = FEUERSCHALE.x + Math.sin(w) * FEUERSCHALE.bank;
    const z = FEUERSCHALE.z + Math.cos(w) * FEUERSCHALE.bank;
    const quer = Math.abs(Math.cos(w)) > 0.9; // die hintere Bank steht quer, die beiden vorderen schräg
    return quer ? { x0: x - 0.78, x1: x + 0.78, z0: z - 0.26, z1: z + 0.26 } : { x0: x - 0.5, x1: x + 0.5, z0: z - 0.5, z1: z + 0.5 };
  }),
  { x0: DACH_RUNDE.x - 0.3, x1: DACH_RUNDE.x + 0.3, z0: DACH_RUNDE.z - 0.3, z1: DACH_RUNDE.z + 0.3 }, // die Flasche
  { x0: MARSH_DOSE.x - 0.32, x1: MARSH_DOSE.x + 0.32, z0: MARSH_DOSE.z - 0.32, z1: MARSH_DOSE.z + 0.32 },
  { x0: TELESKOP.x - 0.45, x1: TELESKOP.x + 0.45, z0: 5.2, z1: TELESKOP.z + 0.45 },
  { x0: RAMPE.x - 0.6, x1: RAMPE.x + 0.6, z0: RAMPE.z - 0.6, z1: RAMPE.z + 0.6 },
  ...DACH_KUEBEL.map((k) => ({ x0: k.x - 0.45, x1: k.x + 0.45, z0: k.z - 0.45, z1: k.z + 0.45 })),
  { x0: -5.9, x1: -0.9, z0: 5.9, z1: 8.2 }, // die drei Liegen
];

/** So hoch liegt der Boden für eine Figur auf dieser Ebene an der Stelle z (die Treppe steigt von unten nach oben). */
export function ebeneHoch(ebene, z) {
  if (ebene === EBENE.empore) return EMPORE.hoch;
  if (ebene === EBENE.dach) return DACH.hoch;
  if (ebene === EBENE.keller) return UG.hoch;
  if (ebene !== EBENE.treppe) return 0;
  const lauf = TREPPE.unten - (TREPPE.oben + 0.45); // die letzten 45 cm sind der Absatz auf Höhe der Empore
  return EMPORE.hoch * Math.max(0, Math.min(1, (TREPPE.unten - z) / lauf));
}

/** Steht jemand im Saal am Fuß der Treppe (dort beginnt sie)? */
export const amTreppenfuss = (x, z) => x > OBEN[1].x0 - 0.05 && x < OBEN[1].x1 + 0.05 && z > TREPPE.unten - 0.02 && z < TREPPE.unten + 0.5;

/**
 * Eine Stelle auf einer oberen Ebene begrenzen und die Ebene wechseln, wo die Treppe endet.
 * → { x, z, ebene } — unten angekommen ist die Ebene 0 (dann gilt wieder die normale Begrenzung des Saals).
 */
// fuss: Höhe der Füße über dem Boden der Ebene (Sprung oder Möbel, auf dem man steht) — Möbel mit `sprung` darunter
// sind dann kein Hindernis (moebel.js)
export function begrenzeOben(ebene, x, z, mitBett = false, fuss = 0) {
  const f = OBEN[ebene];
  if (!f) return { x, z, ebene: EBENE.saal };
  // Untergeschoss: mehrere Flächen (Flur, Kabinen, Durchgänge), hinaus nur mit dem Aufzug
  if (ebene === EBENE.keller) return { ...ausMoebeln(begehbar(x, z, f), KELLER_HINDERNISSE, fuss), ebene };
  if (ebene === EBENE.empore) {
    // mehrere Flächen (Empore, Steg, Brücke, zweite VIP-Fläche): in die nächste schieben; hinunter geht es nur über
    // den Absatz der Treppe
    // (mitBett: im Sprung oder auf der Matratze darf man auch über das Bett — BETT_ZONE)
    // (seit Runde 59 auch die Tische und Automaten im Casino: ../casino.js CASINO_HINDERNISSE)
    const p = ausMoebeln(begehbar(x, z, mitBett ? [...f, BETT_ZONE] : f), EMPORE_UND_CASINO, fuss);
    const aufAbsatz = p.x >= OBEN[1].x0 && p.x <= OBEN[1].x1 && p.z < TREPPE.oben + 0.6;
    return { x: p.x, z: p.z, ebene: aufAbsatz && p.z > TREPPE.oben + 0.4 ? EBENE.treppe : ebene };
  }
  let nx = Math.max(f.x0, Math.min(f.x1, x));
  let nz = Math.max(f.z0, Math.min(f.z1, z));
  if (ebene === EBENE.treppe) {
    if (nz > TREPPE.unten + 0.25) return { x: nx, z: nz, ebene: EBENE.saal };
    if (nz < TREPPE.oben + 0.3) return { x: nx, z: nz, ebene: EBENE.empore };
  } else if (ebene === EBENE.dach) {
    ({ x: nx, z: nz } = ausMoebeln({ x: nx, z: nz }, DACH_HINDERNISSE));
  }
  return { x: nx, z: nz, ebene };
}

/**
 * Eine Stelle aus allen Rechtecken schieben, in denen sie liegt — jeweils über die nächste Kante. Zwei Durchgänge:
 * Stoßen zwei Möbel aneinander (Sofas über Eck), kann der erste Schub im Nachbarn landen. → { x, z }
 */
function ausMoebeln(p, rechtecke, fuss = 0) {
  let { x, z } = p;
  for (let lauf = 0; lauf < 2; lauf += 1) {
    for (const r of rechtecke) {
      if (x <= r.x0 || x >= r.x1 || z <= r.z0 || z >= r.z1) continue;
      if (typeof r.sprung === "number" && fuss >= r.sprung - 0.05) continue; // darüber (moebel.js ueberHindernis)
      const raus = r.raus || [[x - r.x0, "x0"], [r.x1 - x, "x1"], [z - r.z0, "z0"], [r.z1 - z, "z1"]].sort((a, b) => a[0] - b[0])[0][1];
      if (raus === "x0") x = r.x0;
      else if (raus === "x1") x = r.x1;
      else if (raus === "z0") z = r.z0;
      else z = r.z1;
    }
  }
  return { x, z };
}
