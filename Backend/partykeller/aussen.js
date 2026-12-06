// partykeller/aussen.js — draußen: die Straße vor dem Eingang und der Raucherhof neben dem Saal. Rein (ohne Netz).
//
// Der Saal ist 40 × 28 m (Wände bei x ±20, z ±14). Vorn (z +14) liegt die Eingangstür, dahinter der Gehweg mit
// Türsteher, Absperrband und Dönerbude; links (x −20) führt eine Tür in den Hinterhof. Begehbar ist die Vereinigung
// aus Saal, Straße, Hof und den beiden Türdurchgängen — wer woanders hin will, wird in die nächste Fläche geschoben.
// (Frontend: pages/Partykeller/aussen.js — alle Werte gleich halten.)

/** Flächen, in denen die Mitte eines Blobs stehen darf (schon um den Blob-Radius verkleinert). */
const FLAECHEN = [
  { name: "saal", x0: -19.4, x1: 19.4, z0: -13.4, z1: 13.4 },
  { name: "strasse", x0: -18.5, x1: 22.5, z0: 14.9, z1: 20.5 }, // seit 27.11.2026 größer (Frontend: aussen.js STRASSE)
  { name: "hof", x0: -47.5, x1: -20.9, z0: 3.9, z1: 12.9 }, // seit Runde 24 größer (Pool), seit Runde 37 bis x −48
  { name: "hofVorn", x0: -47.5, x1: -21.15, z0: 12.9, z1: 19.9 }, // seit Runde 46: der Hof reicht bis vor an die Fahrbahn
  // Spaßraum unter den VIP-Räumen und die Tür dorthin in der hinteren Hofmauer (Runde 37; Frontend aussen.js SPASS)
  { name: "spass", x0: -37.55, x1: -20.95, z0: -13.35, z1: 2.45 },
  { name: "tuerSpass", x0: -31.0, x1: -30.0, z0: 2.4, z1: 3.95 },
  { name: "tuerEingang", x0: -0.8, x1: 0.8, z0: 13.0, z1: 15.0 },
  { name: "tuerHof", x0: -21.0, x1: -19.0, z0: 8.4, z1: 9.65 },
  { name: "klo", x0: 20.55, x1: 25.9, z0: 6.1, z1: 13.35 }, // das WC hinter der rechten Wand (seit 26.11.2026 größer)
  { name: "tuerKlo", x0: 19.0, x1: 20.7, z0: 8.15, z1: 9.0 },
  // Anbau rechts neben der Bar (Runde 59): Billardzimmer, Eisbar, die Tür in der Saalwand und der Vorhang dazwischen
  // (Frontend: anbau.js ANBAU_FLAECHEN — gleich halten, der Test billard.test.js vergleicht)
  // (Runde 60: ein Flur an der Hauswand, von dem Billardzimmer und Eisbar mit eigener Tür abgehen; die Eisbar ist größer)
  { name: "flur", x0: 20.76, x1: 22.26, z0: -13.73, z1: 4.91 },
  { name: "billard", x0: 23.28, x1: 31.55, z0: -13.73, z1: -8.45 },
  { name: "eisbar", x0: 23.28, x1: 43.15, z0: -2.55, z1: 4.91 },
  { name: "eishalle", x0: 32.57, x1: 43.15, z0: -13.73, z1: 4.91 }, // (Runde 61: Eishalle östlich des Billardzimmers — mit „eisbar“ ein L)
  { name: "tuerAnbau", x0: 19.0, x1: 20.91, z0: -11.6, z1: -10.8 },
  { name: "tuerBillard", x0: 22.11, x1: 23.43, z0: -11.6, z1: -10.8 },
  { name: "tuerEis", x0: 22.11, x1: 23.43, z0: 0.8, z1: 1.6 },
  // Notausgang hinten rechts in der Rückwand (Runde 81): vom Saal durch die Tür und die Lücke im Zaun auf die Festwiese
  // (Frontend: aussen.js NOTAUSGANG und FLAECHEN „notausgang“ — gleich halten, der Test runde81.test.js vergleicht)
  { name: "notausgang", x0: 15.75, x1: 16.25, z0: -16.5, z1: -13.3 },
  // die Festwiese hinter dem Club (seit Runde 60 zu Fuß: Weg, Gasse, Platz — festwiese.js WIESE_FLAECHEN)
  ...require("./festwiese").WIESE_FLAECHEN,
];
/** Anbau (Runde 59): Bar in der Eisbar (Stelle vor dem Tresen, so nah muss man stehen) und Mitte des Billardtischs. */
const EISBAR = { x: 26.4, z: 0.1, nah: 2.9 };
const BILLARD_ORT = { x: 27.4, z: -11.1, nah: 3.2 };

/** Spaßraum samt Tür: seit Runde 39 nur mit VIP-Pass, Pass vom Betreiber oder als Betreiber (Frontend: aussen.js). */
const NUR_VIP = new Set(["spass", "tuerSpass"]);
/** Wohin jemand ohne Pass gestellt wird, der im Spaßraum steht: in den Hof vor die Tür. */
const SPASS_RAUS = { x: -30.5, z: 4.8 };
/**
 * Punkt in die begehbare Fläche schieben: liegt er in keiner, in die, die am nächsten ist. vip: darf in den Spaßraum
 * (sonst zählen seine Flächen nicht). → { x, z }
 */
// (Runde 60: Die Festwiese hängt jetzt am Gehweg — sie zählt wie jede andere Fläche. In Runde 59 lag sie weit weg und
// galt nur für den, der schon dort stand.)
function begehbar(x, z, vip = true) {
  let bestX = 0;
  let bestZ = 0;
  let bestD = Infinity;
  for (const f of FLAECHEN) {
    if (!vip && NUR_VIP.has(f.name)) continue;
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

/** Wo ist das? → "saal" | "strasse" | "hof" (die Türdurchgänge zählen bis zur Wand zum Saal). */
const zoneBei = (x, z) => (require("./festwiese").aufWiese(x, z) ? "festwiese" : x < -20.15 ? (z < 3.25 ? "spass" : "hof") : z > 14.15 ? "strasse" : "saal"); // (seit Runde 37 mit Spaßraum, seit Runde 46 Hof bis z 20,4)

/**
 * Ankunft: am linken Ende des Gehwegs beim Gitterzaun (Nutzer 25.11.2026 — vorher direkt vor der Tür), fünf
 * hintereinander, drei Reihen, Blick die Straße hinunter zur Tür. Von dort läuft man am Absperrband entlang hinein.
 */
function ankunft(i) {
  const n = ((i % 15) + 15) % 15;
  return { x: -18.2 + (n % 5) * 1.0, z: 15.3 + Math.floor(n / 5) * 1.2, r: Math.round((Math.PI / 2) * 100) / 100 };
}

/** Dönerbude am Gehweg: x/z = Stelle vor der Theke; so nah muss man stehen; Bisse je Döner; so viel nüchterner je Biss. */
const DOENER = { x: 18.0, z: 18.2, nah: 3.2, bisse: 4, nuechtern: 0.5, bissMs: 900 };

/**
 * Schwimmtiere im Pool: Sitzplätze wie auf den Sofas (keller.js hängt sie hinten an SITZE an: Nummern 15 und 16).
 * ab = wo man steht, wenn man absteigt (am Beckenrand).
 */
const TIER_SITZE = [
  { x: -30.2, z: 7.2, r: 1.57, ab: { x: -30.2, z: 4.9 } }, // Flamingo (absteigen seit Runde 37 am hinteren Rand: links ist jetzt Becken)
  { x: -27.6, z: 9.8, r: 4.71, ab: { x: -25.2, z: 9.8 } }, // Ente
];

// ── Runde 25: oben ──────────────────────────────────────────────────────────────────────────
// Ebenen: 0 = Saal und draußen, 1 = Treppe zur Empore, 2 = VIP-Empore über der Bar, 3 = Dachterrasse. Die Ebene
// meldet der Browser mit seiner Stelle (ort.e); hier wird nur geprüft, ob sie erlaubt ist und die Stelle dazu passt.
// (Frontend: pages/Partykeller/ebenen.js — alle Werte gleich halten.)
const OBEN = {
  1: { x0: 17.6, x1: 19.2, z0: 3.5, z1: 7.1 }, // Treppe
  // Empore, Absatz der Treppe, Steg nach vorn, Brücke über den Eingang, zweite VIP-Fläche über den Sofas
  2: [
    { x0: 13.9, x1: 19.2, z0: -6.9, z1: 3.3 },
    { x0: 17.6, x1: 19.2, z0: 3.3, z1: 3.85 },
    { x0: 13.9, x1: 15.3, z0: 3.3, z1: 12.9 },
    { x0: -15.6, x1: 15.3, z0: 11.5, z1: 12.9 },
    { x0: -19.2, x1: -15.6, z0: -13.45, z1: 12.9 }, // (seit 27.11.2026 bis an die Bühnenwand)
    // gläserne VIP-Tanzfläche und der Pfad von der Brücke dorthin (seit 27.11.2026; Frontend ebenen.js VIP_TANZ/VIP_PFAD)
    { x0: -3.1, x1: 3.1, z0: 4.8, z1: 8.3 },
    { x0: -0.7, x1: 0.7, z0: 8.0, z1: 11.8 },
    // VIP-Räume im Anbau an der linken Hauswand (seit 27.11.2026): rotes Zimmer (vor dem Bett, daneben links und
    // rechts), Automatenraum (vor den Maschinen), Whirlpool — dazu je Tür ein Durchgang zur zweiten VIP-Fläche
    // (Frontend: ebenen.js VIP_RAEUME)
    // (Bett seit 27.11.2026 3 × 3 m: x −26,24 … −23,24, z −11,2 … −8,2 — Frontend ebenen.js VIP_RAUM_FLAECHEN gleich)
    { x0: -22.79, x1: -20.75, z0: -12.95, z1: -6.05 },
    { x0: -25.85, x1: -22.79, z0: -11.95, z1: -11.65 },
    { x0: -25.85, x1: -22.79, z0: -7.75, z1: -6.05 },
    // (seit Runde 59, 30.11.2026: in der Mitte der Whirlpool — bis dahin die Automaten —, vorn das Foyer des Casinos,
    // das nach hinten in die Halle auf dem Dach der Spielhalle übergeht: casino.js CASINO; Frontend ebenen.js gleich)
    { x0: -25.05, x1: -20.75, z0: -4.95, z1: -1.85 },
    { x0: -27.2, x1: -20.75, z0: -0.75, z1: 2.4 },
    { x0: -37.35, x1: -27.11, z0: -13.35, z1: 2.4 },
    { x0: -21.0, x1: -19.0, z0: -10.0, z1: -9.4 },
    { x0: -21.0, x1: -19.0, z0: -3.7, z1: -3.1 },
    // aufs Bett (seit Runde 48: hinauf im Sprung — Frontend ebenen.js BETT_ZONE gleich halten)
    { x0: -25.52, x1: -22.79, z0: -11.65, z1: -7.75 },
    { x0: -21.0, x1: -19.0, z0: 0.525, z1: 1.125 },
  ],
  3: { x0: -8.7, x1: 18.9, z0: 5.7, z1: 12.7 }, // Dachterrasse
  // Untergeschoss (seit 25.11.2026, per Aufzug): Lobby, dahinter die Karaoke-Kabinen mit ihren Durchgängen
  4: [
    // (seit 26.11.2026 größer: Kabinen 5,5 × 7,3 m statt 4,4 × 3,7 m)
    // (seit 27.11.2026 vier Kabinen und eine Lobby über die ganze Breite bis unter den Gehweg; vor dem Aufzugschacht
    // in der Ecke vorn rechts reicht sie nur bis z 12,5)
    // (seit 29.11.2026 bis z 19,1: die Lobby ist drei Meter tiefer — Platz für die Bar, BAR3)
    // (seit Runde 62, 2.12.2026: volles Rechteck bis x 18,3 — der Aufzug sitzt in der rechten Stirnwand, kein Schacht
    // mehr in der Ecke)
    { x0: -5.7, x1: 18.3, z0: 10.5, z1: 19.1 },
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
// Karaoke-Kabinen im Untergeschoss (Runde 26): Innenraum je Kabine. In jeder läuft ein eigenes Lied (keller.js
// `kabine`). Frontend: ebenen.js KABINEN — gleich halten.
// (seit 27.11.2026 vier statt zwei, 10 cm vor dem Schacht der Tanzfläche: z0 3,4)
const KABINEN = [
  { x0: 13.3, x1: 18.8, z0: 3.4, z1: 9.7 },
  { x0: 7.4, x1: 12.9, z0: 3.4, z1: 9.7 },
  { x0: 0.6, x1: 7.0, z0: 3.4, z1: 9.7 },
  { x0: -6.2, x1: 0.2, z0: 3.4, z1: 9.7 },
];
/** In welcher Kabine steht man? → 0 … 3 oder −1. e = Ebene der Person (nur im Untergeschoss gibt es Kabinen). */
function kabineBei(x, z, e) {
  return e === 4 ? KABINEN.findIndex((k) => z < k.z1 + 0.15 && x > k.x0 - 0.2 && x < k.x1 + 0.2) : -1;
}
/** Welche Ebene gilt? Treppe und Empore nur mit Pass (oder als Betreiber), Dach und Untergeschoss für alle. */
const ebeneErlaubt = (e, vip) => (e === 3 || e === 4 ? e : (e === 1 || e === 2) && vip ? e : 0);
/** Stelle in die Fläche der Ebene (1 … 3) schieben. → { x, z } */
function aufEbene(e, x, z) {
  let best = null;
  let bestD = Infinity;
  for (const f of [].concat(OBEN[e])) {
    const p = { x: Math.max(f.x0, Math.min(f.x1, x)), z: Math.max(f.z0, Math.min(f.z1, z)) };
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}
/** Kleine Bar auf der Dachterrasse: Stelle vor dem Tresen, so nah muss man stehen. */
const BAR2 = { x: -7.5, z: 11.0, nah: 3 };
/** Bar in der Karaoke-Lobby (seit 29.11.2026): Stelle vor dem Tresen (Frontend ebenen.js BAR3 — gleich halten). */
const BAR3 = { x: 4.6, z: 16.5, nah: 3 };
/** Gogo-Käfige links und rechts der Bühne: Stange Nr. 3 (rechts) und 4 (links). */
const KAEFIGE = [{ x: 11.6, z: -10.6 }, { x: -11.6, z: -10.6 }];

module.exports = { FLAECHEN, NUR_VIP, SPASS_RAUS, KABINEN, kabineBei, DOENER, TIER_SITZE, OBEN, BAR2, BAR3, EISBAR, BILLARD_ORT, KAEFIGE, begehbar, zoneBei, ankunft, ebeneErlaubt, aufEbene };
