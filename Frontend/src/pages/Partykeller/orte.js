// orte.js — wo ist wer, und was steht auf der Karte (Runde 85, Nutzer 4.12.2026: Karte als App im Tablet, „Hingehen“
// und der Ort jeder Person in der Leute-Liste). Rein, ohne three.js; die Maße kommen aus den Dateien der einzelnen
// Bereiche, damit Karte und Spiel nicht auseinanderlaufen.
//
//   KARTEN   eine Karte je Ebene: Name, Rahmen (Weltkoordinaten), begehbare Flächen
//   MARKEN   die Orte, die auf der Karte stehen und angeklickt werden können (Stelle zum Hinlaufen, Ebene)
//   ortVon   „auf der Tanzfläche“, „in Kabine 2“, „im Riesenrad“ … für die Leute-Liste
import { DOENER, FLAECHEN, NOTAUSGANG, POOL, SPASS } from "./aussen.js";
import { AUFZUG, BAR2, BAR3, DACH, EBENE, KABINEN, OBEN, TREPPE, VIP_RAEUME, VIP_TANZ } from "./ebenen.js";
import { BILLARD_ORT, BILLARD_RAUM, EISBAR, EIS_HALLE, EIS_RAUM, FLUR } from "./anbau.js";
import { KLO } from "./klo.js";
import { HUEPFBURG } from "./huepfburg.js";
import { BAELLEBAD } from "./baellebad.js";
import { BULLE } from "./bulle.js";
import { BIERSTAND, BUDEN, BUDEN_ESSEN, SCHIESSBUDE, WIESE_TANZ, aufWiese } from "./festwiese.js";
import { RIESENRAD } from "./feld.js";
import { GEISTER } from "./geisterbahn.js";
import { CASINO, imCasino } from "./casino.js";
import { FOTOBOX } from "./fotobox.js";

// Aus der Szene (scene/technik.js TANZFLAECHE und DJ_PLATZ, scene/saal.js BAR_ZONE) — die Dateien laden three.js, deshalb
// hier als Zahlen; der Test runde85.test.js vergleicht sie.
export const TANZ_SAAL = { x0: -6.5, x1: 6.5, z0: -7.6, z1: 2.8 };
export const DJ_STELLE = { x: 0, z: -11.5 };
export const BAR_SAAL = { x0: 13.2, z0: -8.6, z1: 4.6 };

const rechteck = (r, pad = 0) => ({ x0: r.x0 - pad, x1: r.x1 + pad, z0: r.z0 - pad, z1: r.z1 + pad });
const drin = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
const mitte = (r) => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 });

/** Karten je Ebene (die Treppe gehört zur Empore). flaechen: Rechtecke, in denen man stehen kann. */
export const KARTEN = [
  {
    id: "erdgeschoss",
    ebene: EBENE.saal,
    name: "Club & draußen",
    rahmen: { x0: -48.5, x1: 62.5, z0: -62.5, z1: 23 },
    flaechen: FLAECHEN.map((f) => rechteck(f)),
  },
  {
    id: "empore",
    ebene: EBENE.empore,
    name: "VIP-Empore",
    nurVip: true,
    rahmen: { x0: -38.5, x1: 20.5, z0: -14.5, z1: 14 },
    flaechen: [...OBEN[2].map((f) => rechteck(f)), rechteck(OBEN[1])],
  },
  {
    id: "dach",
    ebene: EBENE.dach,
    name: "Dachterrasse",
    rahmen: { x0: DACH.x0 - 1, x1: DACH.x1 + 1, z0: DACH.z0 - 1, z1: DACH.z1 + 1 },
    flaechen: [rechteck(OBEN[3])],
  },
  {
    id: "keller",
    ebene: EBENE.keller,
    name: "Untergeschoss",
    rahmen: { x0: -7, x1: 20, z0: 2.5, z1: 20 },
    flaechen: OBEN[4].map((f) => rechteck(f)),
  },
];
/** Welche Karte zeigt diese Ebene? (Treppe → Empore) */
export const karteFuer = (ebene) => KARTEN.find((k) => k.ebene === (ebene === EBENE.treppe ? EBENE.empore : ebene)) || KARTEN[0];

const BUDE_LOSE = BUDEN.find((b) => b.name === "LOSE");

/**
 * Orte auf der Karte. x/z: wo man hinläuft (eine freie Stelle davor, nicht die Mitte des Möbels); e: Ebene;
 * art: Farbe auf der Karte (essen, trinken, spiel, weg, raum); vip: nur mit VIP-Pass erreichbar.
 */
export const MARKEN = [
  // Saal
  { name: "Tanzfläche", x: 0, z: -2.4, e: 0, art: "raum" },
  { name: "DJ-Pult", x: DJ_STELLE.x, z: -8.4, e: 0, art: "raum" },
  { name: "Bar", x: 14.4, z: -2.0, e: 0, art: "trinken" },
  { name: "Eingang", x: 0, z: 12.6, e: 0, art: "weg" },
  { name: "Fotobox", x: FOTOBOX.steh.x, z: FOTOBOX.steh.z - 1.4, e: 0, art: "spiel" },
  { name: "Treppe zur Empore", x: (TREPPE.x0 + TREPPE.x1) / 2, z: TREPPE.unten + 0.6, e: 0, art: "weg", vip: true },
  { name: "Aufzug", x: AUFZUG.unten.x, z: AUFZUG.unten.z, e: 0, art: "weg" },
  { name: "WC", x: 22.0, z: 9.7, e: 0, art: "raum" },
  { name: "Notausgang", x: (NOTAUSGANG.x0 + NOTAUSGANG.x1) / 2, z: NOTAUSGANG.z + 1.2, e: 0, art: "weg" },
  // Anbau
  { name: "Billard", x: BILLARD_ORT.x, z: BILLARD_ORT.z + 2.3, e: 0, art: "spiel" },
  { name: "Eisbar", x: EISBAR.x, z: EISBAR.z + 1.6, e: 0, art: "trinken" },
  { name: "Eishalle", x: mitte(EIS_HALLE).x, z: -6.5, e: 0, art: "spiel" },
  // Hof und Spaßraum
  { name: "Pool", x: mitte(POOL).x, z: POOL.z1 + 1.0, e: 0, art: "spiel" },
  { name: "Hüpfburg", x: HUEPFBURG.x1 + 1.2, z: mitte(HUEPFBURG).z, e: 0, art: "spiel" },
  { name: "Bällebad", x: mitte(BAELLEBAD).x, z: BAELLEBAD.z0 - 0.9, e: 0, art: "spiel" }, // (Runde 85: vor der Seite zum Hof — rechts daneben läge der Punkt schon außerhalb der Hof-Fläche)
  { name: "Spaßraum", x: mitte(SPASS).x, z: -3.0, e: 0, art: "spiel", vip: true },
  { name: "Bulle", x: BULLE.x + 3.2, z: BULLE.z, e: 0, art: "spiel", vip: true },
  // Straße
  { name: "Döner", x: DOENER.x, z: DOENER.z, e: 0, art: "essen" },
  { name: "Laden", x: 7.2, z: 16.0, e: 0, art: "raum" },
  { name: "Taxi", x: 5.2, z: 20.2, e: 0, art: "weg" },
  // Festwiese
  { name: "Festwiese-Bühne", x: mitte(WIESE_TANZ).x, z: mitte(WIESE_TANZ).z, e: 0, art: "raum" },
  { name: "Riesenrad", x: RIESENRAD.x, z: RIESENRAD.z + 8.5 + 1.5, e: 0, art: "spiel" },
  { name: "Geisterbahn", x: GEISTER.kasse.stand.x, z: GEISTER.kasse.stand.z + 0.6, e: 0, art: "spiel" },
  { name: "Schießbude", x: SCHIESSBUDE.x + 4.6, z: SCHIESSBUDE.z, e: 0, art: "spiel" },
  { name: "Bierstand", x: BIERSTAND.bar.x - 0.6, z: BIERSTAND.bar.z, e: 0, art: "trinken" },
  { name: "Zuckerwatte", x: BUDEN_ESSEN.zuckerwatte.x - 0.4, z: BUDEN_ESSEN.zuckerwatte.z, e: 0, art: "essen" },
  { name: "Lose", x: BUDE_LOSE ? BUDE_LOSE.x - 2.6 : 49.0, z: BUDE_LOSE ? BUDE_LOSE.z : 0, e: 0, art: "spiel" },
  { name: "Crêpes", x: BUDEN_ESSEN.crepe.x - 0.4, z: BUDEN_ESSEN.crepe.z, e: 0, art: "essen" },
  // VIP-Empore
  { name: "VIP-Tanzfläche", x: mitte(VIP_TANZ).x, z: mitte(VIP_TANZ).z, e: 2, art: "raum", vip: true },
  { name: "VIP-Räume", x: -21.6, z: -9.7, e: 2, art: "raum", vip: true },
  { name: "Whirlpool", x: -21.6, z: -3.4, e: 2, art: "spiel", vip: true },
  { name: "Casino", x: -24.0, z: 0.0, e: 2, art: "spiel", vip: true },
  { name: "Treppe hinunter", x: (TREPPE.x0 + TREPPE.x1) / 2, z: 2.6, e: 2, art: "weg", vip: true },
  // Dach
  { name: "Dachbar", x: BAR2.x + 1.4, z: BAR2.z - 1.0, e: 3, art: "trinken" },
  { name: "Aufzug", x: AUFZUG.oben.x, z: AUFZUG.oben.z, e: 3, art: "weg" },
  // Untergeschoss
  ...KABINEN.map((k, i) => ({ name: k.name || `Kabine ${i + 1}`, x: k.tuer ?? mitte(k).x, z: 6.6, e: 4, art: "raum" })),
  { name: "Lobby-Bar", x: BAR3.x, z: BAR3.z - 1.4, e: 4, art: "trinken" },
  { name: "Aufzug", x: AUFZUG.keller.x, z: AUFZUG.keller.z, e: 4, art: "weg" },
];

/** Farben der Orte auf der Karte (wie die Tokens des Spiels: Türkis, Pink, Gelb, Orange, Grau). */
export const MARKEN_FARBEN = { raum: "#19d3c5", trinken: "#ffd23f", essen: "#ff8a3d", spiel: "#ff3f9e", weg: "#b9b3c9" };

/** Wo steht man? → Name der Fläche aus FLAECHEN (Türdurchgänge zählen zum Raum dahinter nicht) oder null. */
function flaecheBei(x, z) {
  for (const f of FLAECHEN) {
    if (f.name.startsWith("tuer") || f.name === "notausgang") continue;
    if (drin(f, x, z)) return f.name;
  }
  return null;
}

/**
 * Wo ist jemand? p: Person aus dem Saalstand (ort { x, z, e }, rad, geister, bulle, stange …); djId: wer am Pult steht.
 * → kurzer Text („auf der Tanzfläche“) oder null, wenn der Ort nicht bekannt ist (beim Verstecken verborgen).
 */
export function ortVon(p, djId = null) {
  if (!p) return null;
  if (p.rad) return "im Riesenrad";
  if (p.geister) return "in der Geisterbahn";
  if (p.bulle) return "auf dem Bullen";
  if (p.id !== undefined && p.id === djId) return "am DJ-Pult";
  const o = p.ort;
  if (!o || !Number.isFinite(o.x) || !Number.isFinite(o.z)) return null;
  const e = o.e || 0;
  const { x, z } = o;
  if (e === EBENE.treppe) return "auf der Treppe zur Empore";
  if (e === EBENE.empore) {
    if (imCasino(x, z, e)) return "im Casino";
    if (x < VIP_RAEUME.x1 && x > CASINO.halle.x1) {
      const raum = VIP_RAEUME.raeume.find((r) => z >= r.z0 && z <= r.z1);
      if (raum?.id === "pool") return "im Whirlpool";
      return "in den VIP-Räumen";
    }
    if (drin(rechteck(VIP_TANZ), x, z)) return "auf der VIP-Tanzfläche";
    return "auf der VIP-Empore";
  }
  if (e === EBENE.dach) return "auf der Dachterrasse";
  if (e === EBENE.keller) {
    const i = KABINEN.findIndex((k) => z < k.z1 + 0.15 && x > k.x0 - 0.2 && x < k.x1 + 0.2);
    return i >= 0 ? `in ${KABINEN[i].name || `Kabine ${i + 1}`}` : "im Untergeschoss";
  }
  if (p.stange) return "an der Stange";
  if (aufWiese(x, z)) {
    if (Math.hypot(x - RIESENRAD.x, z - RIESENRAD.z) < RIESENRAD.r + 6) return "am Riesenrad";
    if (drin(rechteck(GEISTER.haus, 6), x, z)) return "an der Geisterbahn";
    if (drin(rechteck(WIESE_TANZ, 1), x, z)) return "vor der Bühne auf der Festwiese";
    if (x > 44.85 && z > -16.4) return "in der Budengasse";
    if (z > 14.15) return "auf dem Weg zur Festwiese";
    return "auf der Festwiese";
  }
  const f = flaecheBei(x, z);
  if (f === "strasse") return Math.hypot(x - DOENER.x, z - DOENER.z) < 4 ? "am Döner" : "auf der Straße";
  if (f === "hof" || f === "hofVorn") {
    if (drin(POOL, x, z)) return "im Pool";
    if (drin(HUEPFBURG, x, z)) return "auf der Hüpfburg";
    if (drin(BAELLEBAD, x, z)) return "im Bällebad";
    return "im Hof";
  }
  if (f === "spass") return "im Spaßraum";
  if (f === "klo" || drin(KLO, x, z)) return "auf dem WC";
  if (f === "billard" || drin(BILLARD_RAUM, x, z)) return "im Billardzimmer";
  if (f === "flur" || drin(FLUR, x, z)) return "im Flur zum Anbau";
  if (drin(EIS_RAUM, x, z) && !drin(EIS_HALLE, x, z)) return "in der Eisbar";
  if (drin(EIS_HALLE, x, z)) return "in der Eishalle";
  if (drin(TANZ_SAAL, x, z)) return "auf der Tanzfläche";
  if (x >= BAR_SAAL.x0 && z >= BAR_SAAL.z0 && z <= BAR_SAAL.z1) return "an der Bar";
  if (drin({ x0: FOTOBOX.x - FOTOBOX.breit / 2, x1: FOTOBOX.x + FOTOBOX.breit / 2, z0: FOTOBOX.z0, z1: FOTOBOX.z1 }, x, z)) return "in der Fotobox";
  return "im Saal";
}

/**
 * Wohin „Hingehen“ (Leute-Liste) führt: Sitzt jemand im Riesenrad, in der Geisterbahn, auf dem Bullen oder legt auf,
 * zu diesem Ort (die Figur selbst steht dann in der Luft, im Wagen oder hinter dem Pult); sonst neben die Person.
 * live: wo die Figur gerade ist ({ x, z, e }, aus der Szene) oder null. → { x, z, e, abstand } oder null
 */
export function zielBei(p, live, djId = null) {
  if (!p) return null;
  const marke = (name) => MARKEN.find((m) => m.name === name);
  const m = p.rad ? marke("Riesenrad") : p.geister ? marke("Geisterbahn") : p.bulle ? marke("Bulle") : p.id !== undefined && p.id === djId ? marke("DJ-Pult") : null;
  if (m) return { x: m.x, z: m.z, e: m.e, abstand: 0.3 };
  if (!live || !Number.isFinite(live.x) || !Number.isFinite(live.z)) return null;
  return { x: live.x, z: live.z, e: live.e || 0, abstand: 1.3 };
}

/** Ist die Ebene nur mit VIP-Pass erreichbar? (Treppe, Empore samt VIP-Räumen und Casino) */
export const ebeneNurVip = (e) => e === EBENE.treppe || e === EBENE.empore;
