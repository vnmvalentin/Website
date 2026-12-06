// aussen.js — draußen: die Straße vor dem Eingang und der Raucherhof neben dem Saal. Maße und Rechnungen, die Seite
// und Server teilen (Backend/partykeller/aussen.js — alle Werte gleich halten). Rein, ohne three.js.
//
// Der Saal ist 40 × 28 m (Wände bei x ±20, z ±14). Vorn (z +14) liegt die Eingangstür, dahinter der Gehweg mit
// Türsteher, Absperrband und Dönerbude; links (x −20) führt eine Tür in den Hinterhof.
import { ANBAU_FLAECHEN } from "./anbau.js";
import { WIESE_FLAECHEN, aufWiese, wieseLaut } from "./festwiese.js";

/** Die Straße vor dem Club: Gehweg von der Fassade bis zum Bordstein. */
// (seit 27.11.2026 größer: 42 × 7 m statt 26 × 4,6 m — Nutzer: „Straße größer und breiter und mehr Sachen“;
// was dort steht: scene/aussen3d.js und scene/strasse3d.js)
export const STRASSE = { x0: -19, x1: 23, z0: 14, z1: 21 };
/** Der Raucherhof an der linken Wand. */
// (seit Runde 24 größer: darin liegt der Pool; seit Runde 37 bis x −48 — Nutzer: „den Hof ruhig nach hinten
// verlängern und den Pool größer machen“. Weiter links beginnt das Portal der Achterbahn, achterbahn.js.)
// (seit Runde 46, 28.11.2026, bis vor an die Fahrbahn: z1 13,4 → 20,4 — Nutzer: „Hof größer und Hüpfburg dahin“; nach
// links geht es nicht, dort beginnt das Portal der Achterbahn)
export const HOF = { x0: -48, x1: -20, z0: 3.4, z1: 20.4 };
/** Der Pool im Hof: Becken und wie tief man darin einsinkt (bis zur Brust). Seit Runde 37 19 × 6 m statt 5,6 × 6 m. */
export const POOL = { x0: -45, x1: -26.0, z0: 5.4, z1: 11.4, tief: 1.2 };
/**
 * Spaßraum (Runde 37): Halle unter den VIP-Räumen, wo vorher ein fester Block stand (x bis an die Außenschale des
 * Saals). Ihr Boden liegt `tief` Meter unter dem Hof — Figuren auf dem mechanischen Bullen hätten sonst an die Decke
 * gestoßen; vorn führen breite Stufen über die ganze Breite hinunter (z von stufen bis z1). Tür in der Hofmauer.
 * decke: Unterkante der Decke (darüber liegen die Böden der VIP-Räume).
 */
export const SPASS = { x0: -38, x1: -20.5, z0: -13.8, z1: 2.9, tief: 1.1, stufen: 0.2, decke: 3.5, tuer: { x0: -31.4, x1: -29.6 } };
/**
 * Fensterfront zwischen Saal und Spaßraum (seit 27.11.2026, Nutzer: „von drinnen auch den Spaßbereich sehen — die Wand
 * bei den Sitzecken auch mit einer großen Fensterfront“): in der linken Saalwand bei x = −20 über den Lehnen der Sofas
 * (die enden bei 1,1 m) bis unter die Decke der Halle (3,5 m). z0…z1 entlang der Wand, y0…y1 über dem Saalboden,
 * felder: so viele Scheiben nebeneinander. Gebaut in scene/spassraum3d.js; die Löcher in scene/saal.js (Saalwand) und
 * scene/aussen3d.js (Außenschale).
 */
export const SPASS_FENSTER = { z0: -12.6, z1: 1.8, y0: 1.35, y1: 3.3, felder: 6 };
/** Wie tief liegt der Boden an (x, z) unter dem Hof? (0 draußen, −tief in der Halle, dazwischen die Stufen) */
export function spassTief(x, z) {
  const S = SPASS;
  if (x < S.x0 || x > S.x1 || z < S.z0 || z > S.z1 + 0.3) return 0;
  if (z >= S.z1) return 0;
  return z <= S.stufen ? -S.tief : -S.tief * (1 - (z - S.stufen) / (S.z1 - S.stufen));
}
/**
 * Schwimmtiere im Pool: Sitzplätze wie auf den Sofas (bar.js hängt sie hinten an SITZE an: Nummern 15 und 16).
 * ab = wo man steht, wenn man absteigt (am Beckenrand).
 */
export const TIER_SITZE = [
  { x: -30.2, z: 7.2, r: 1.57, ab: { x: -30.2, z: 4.9 } }, // Flamingo (absteigen seit Runde 37 am hinteren Rand: links ist jetzt Becken)
  { x: -27.6, z: 9.8, r: 4.71, ab: { x: -25.2, z: 9.8 } }, // Ente
];
/** Türöffnungen in den Wänden: Eingang in der Vorderwand (z = 14), Hoftür in der linken Wand (x = −20). */
export const TUER_EINGANG = { x0: -1.3, x1: 1.3, z: 14, hoch: 3.0 };
export const TUER_HOF = { z0: 8.1, z1: 10.0, x: -20, hoch: 2.7 };
/**
 * Notausgang (Runde 81, Nutzer 4.12.2026: „eine kleine Hintertür links von der Billard-Eisbar-Tür … wie eine Art
 * Notausgang, die zum Festivalplatz führt — maybe dafür die zwei Kisten neben dem Käfig entfernen“): in der Rückwand
 * (z = −14) hinten rechts, wo die beiden Technik-Kisten neben dem rechten Gogo-Käfig standen. Dahinter ein Plattenweg
 * über den Streifen zwischen Haus und Zaun (ZAUN.z1 −15,9), eine Lücke im Zaun, dann steht man auf der Festwiese.
 * x0…x1 entlang der Wand, hoch = Oberkante der Öffnung. 1,5 m breit: Ein Blob ist 0,9 m dick. Die Tür schwingt nach
 * außen auf, solange jemand davor oder dahinter steht (scene/notausgang3d.js).
 */
export const NOTAUSGANG = { x0: 15.25, x1: 16.75, z: -14, hoch: 2.4 };
/** Steht (x, z) am Notausgang (davor im Saal, im Durchgang oder draußen davor)? Dann schwingt die Tür auf. */
export const amNotausgang = (x, z) => Math.abs(x - (NOTAUSGANG.x0 + NOTAUSGANG.x1) / 2) < 1.5 && z < NOTAUSGANG.z + 1.7 && z > NOTAUSGANG.z - 2.6;
/**
 * Kamera am Notausgang (wie anbau.js anbauKamera an seiner Tür): vor, in und kurz hinter der Tür ein schmaler Gang durch
 * die Öffnung — so geht die Kamera mit hindurch, statt in der Rückwand oder im Zaun zu stecken.
 * → { x0, x1, z0, z1, eng, hoch } oder null
 */
export function notausgangKamera(x, z) {
  const N = NOTAUSGANG;
  if (Math.abs(x - (N.x0 + N.x1) / 2) > 0.9 || z > N.z + 1.1 || z < N.z - 3.5) return null;
  return { x0: N.x0 + 0.05, x1: N.x1 - 0.05, z0: N.z - 5.5, z1: N.z + 3.5, eng: true, hoch: N.hoch };
}

/** Flächen, in denen die Mitte eines Blobs stehen darf (schon um den Blob-Radius verkleinert). */
export const FLAECHEN = [
  { name: "saal", x0: -19.4, x1: 19.4, z0: -13.4, z1: 13.4 },
  { name: "strasse", x0: -18.5, x1: 22.5, z0: 14.9, z1: 20.5 },
  { name: "hof", x0: -47.5, x1: -20.9, z0: 3.9, z1: 12.9 },
  // der vordere Teil des Hofs (Runde 46): rechts steht hier die Hofmauer zur Straße (x −20,6), nicht die Hauswand
  { name: "hofVorn", x0: -47.5, x1: -21.15, z0: 12.9, z1: 19.9 },
  // Spaßraum unter den VIP-Räumen und die Tür dorthin in der hinteren Hofmauer (Runde 37)
  { name: "spass", x0: -37.55, x1: -20.95, z0: -13.35, z1: 2.45 },
  { name: "tuerSpass", x0: -31.0, x1: -30.0, z0: 2.4, z1: 3.95 },
  { name: "tuerEingang", x0: -0.8, x1: 0.8, z0: 13.0, z1: 15.0 },
  { name: "tuerHof", x0: -21.0, x1: -19.0, z0: 8.4, z1: 9.65 },
  { name: "klo", x0: 20.55, x1: 25.9, z0: 6.1, z1: 13.35 }, // das WC hinter der rechten Wand (seit 26.11.2026 größer)
  { name: "tuerKlo", x0: 19.0, x1: 20.7, z0: 8.15, z1: 9.0 },
  // Anbau rechts neben der Bar (Runde 59): Billardzimmer, Eisbar und ihre Durchgänge (Maße: ./anbau.js)
  ...ANBAU_FLAECHEN,
  // Notausgang hinten rechts (Runde 81): von der Saalfläche durch die Rückwand und die Lücke im Zaun auf die Festwiese
  // (überlappt beide; Mitte NOTAUSGANG ± 0,25 — so bleibt der Blob in der Öffnung)
  { name: "notausgang", x0: 15.75, x1: 16.25, z0: -16.5, z1: -13.3 },
  // die Festwiese (= festwiese.js WIESE_FLAECHEN — der Test festwiese.test.js im Backend vergleicht)
  // (seit Runde 60 direkt hinter dem Club und zu Fuß erreichbar: Weg am Ende des Gehwegs, Gasse, Platz)
  ...WIESE_FLAECHEN,
];

/** Punkt in die begehbare Fläche schieben: liegt er in keiner, in die, die am nächsten ist. → { x, z } */
export function begehbar(x, z, flaechen = FLAECHEN) {
  let bestX = 0;
  let bestZ = 0;
  let bestD = Infinity;
  for (const f of flaechen) {
    const cx = Math.max(f.x0, Math.min(f.x1, x));
    const cz = Math.max(f.z0, Math.min(f.z1, z));
    const d = Math.hypot(cx - x, cz - z);
    if (d === 0) return { x, z };
    if (d < bestD) {
      bestD = d;
      bestX = cx;
      bestZ = cz;
    }
  }
  return { x: bestX, z: bestZ };
}

/** Wo ist das? → "saal" | "strasse" | "hof" | "spass" (die Türdurchgänge zählen bis zur Wand zum Saal bzw. Hof). */
// (seit Runde 46 links der Hauswand zuerst: der Hof reicht jetzt neben der Straße bis z 20,4)
// (seit Runde 59 zuerst die Festwiese: alles weit hinter der Bühne)
export const zoneBei = (x, z) => (aufWiese(x, z) ? "festwiese" : x < -20.15 ? (z < 3.25 ? "spass" : "hof") : z > 14.15 ? "strasse" : "saal");

/** Dönerbude am Gehweg: x/z = Stelle vor der Theke, bude = Mitte des Häuschens; Bisse je Döner. */
// (seit 27.11.2026 am rechten Ende der Straße statt neun Meter neben der Tür — Nutzer: „weiter weg oder besser platziert“)
export const DOENER = { x: 18.0, z: 18.2, nah: 3.2, bisse: 4, bude: { x: 18.0, z: 19.95, breit: 3.4, tief: 1.9 }, mann: { x: 17.5, z: 20.2 } };
/** Der Türsteher steht rechts neben der Tür; ab dieser Nähe mustert er einen. */
export const STEHER = { x: 2.4, z: 15.15, nah: 4.2, fern: 8 };
/** Was der Türsteher sagt, wenn jemand auf die Tür zukommt (er lässt jeden durch). */
export const SPRUECHE = [
  "Na gut. Rein mit dir.",
  "Du schon wieder. Geh durch.",
  "Schuhe gehen klar. Viel Spaß.",
  "Heute ist dein Glückstag. Rein da.",
  "Benimm dich. Die Bar ist rechts.",
  "Gästeliste? Egal. Geh rein.",
];
/** … und gefesselt (GEHEIMNIS „Polizei“, Runde 70: wer mit den Handschellen aus dem roten Zimmer kommt). */
export const SPRUECHE_GEFESSELT = [
  "Mach mich sofort los!",
  "Das gibt Ärger. Richtig Ärger.",
  "Ich hab dein Gesicht gesehen.",
  "Wehe, du fasst meine Pistole an.",
];

/**
 * So laut ist die Musik an einer Stelle (0 … 1 als Faktor): im Saal voll, draußen leise — und lauter, je näher man an
 * einer offenen Tür steht. offen: [Eingang, Hoftür], je 0 … 1. (Den Klang selbst kann die Seite nicht verändern.)
 */
export function musikFaktor(x, z, offen = [0, 0]) {
  const zone = zoneBei(x, z);
  if (zone === "saal") return 1;
  if (zone === "spass") return 0.3; // (durch zwei Wände: gedämpft, aber zu hören)
  if (zone === "festwiese") return wieseLaut(x, z); // (Runde 60: an den Boxen hinter dem Club laut, am Weg wie auf der Straße)
  const tuer = zone === "strasse" ? { x: 0, z: TUER_EINGANG.z, auf: offen[0] || 0 } : { x: TUER_HOF.x, z: (TUER_HOF.z0 + TUER_HOF.z1) / 2, auf: offen[1] || 0 };
  const nah = Math.max(0, 1 - Math.hypot(x - tuer.x, z - tuer.z) / 9);
  return Math.min(1, 0.2 + 0.55 * tuer.auf * nah);
}
