// wuerfel.js — Event „Illusionswürfel“ (Runde 61, 2.12.2026; Wunsch des Nutzers: „Box um Tanzfläche und DJ-Pult mit
// Screen → projizieren eine eigene Welt, sodass man quasi schwerelos in verschiedene Welten (Unterwasser, Weltraum
// usw.) geworfen wird“). Rund um Tanzfläche und DJ-Bühne fahren vier Wände aus Bildschirmen aus dem Boden, eine Decke
// schließt sich darüber. Innen zeigen Wände, Decke UND Boden dieselbe Welt — nicht als sechs Tapeten, sondern als Blick
// aus dem Auge des Betrachters (scene/wuerfel3d.js): Die Wände verschwinden, man steht mitten im Meer oder im All.
// Dazu ziehen echte Dinge durch den Raum (Fische, Felsen, Funken), und wer springt, schwebt.
//
// Server: Backend/partykeller/keller.js, Aktion pk:event { art: "wuerfel" | "wuerfelAuf" | "wuerfelWelt" } →
// party.wuerfel = { ab, bis, welt, weltAb, vor, start }. Jeder Browser rechnet den Stand aus der Serverzeit
// (wuerfelJetzt), so sehen alle dasselbe. Rein, ohne three.js — die Zahlen hier und im Server gleich halten
// (__tests__/wuerfel.test.js vergleicht).

/** Die Welten (Reihenfolge = Nummer im Server; nie umsortieren, nur anhängen). */
export const WELTEN = [
  { id: "tiefsee", name: "Tiefsee", farbe: "#19b8d8" },
  { id: "weltraum", name: "Weltraum", farbe: "#8a7dff" },
  { id: "wolken", name: "Wolkenmeer", farbe: "#ffb36b" },
  { id: "hyperraum", name: "Hyperraum", farbe: "#ff3f9e" },
  { id: "lava", name: "Lava", farbe: "#ff6a2a" },
];

/**
 * Der Kasten im Saal (Meter): umschließt Tanzfläche (x ±6,5, z −7,6…2,8) und DJ-Bühne (z ab −13,0). Hinten steht er
 * knapp vor der LED-Wand, vorn 70 cm vor der Tanzfläche — die gläserne VIP-Fläche (ab z 4,3) bleibt draußen.
 * hoch: Unterkante der Decke — unter der Lichttechnik, damit im Würfel nur die Welt leuchtet.
 */
export const WUERFEL = { x0: -7.6, x1: 7.6, z0: -13.3, z1: 3.5, hoch: 6.4, dick: 0.24 };

/** Zeiten in Sekunden. */
export const WUERFEL_ZEIT = {
  zaehler: 5, // so lange zählt die Wand herunter (Zeit, um hineinzukommen) — die Wände fahren schon
  zu: 7, // dann ist er dicht (Wände oben, Decke zu); ab hier läuft die Welt, der Rand ist gesperrt
  auf: 5, // so lange dauert das Öffnen
  frueh: 12, // frühestens dann kann der DJ ihn wieder öffnen
  max: 180, // sonst öffnet er sich von selbst
  wechsel: 36, // in der Automatik alle so viele Sekunden eine neue Welt
  blende: 2.4, // so lange dauert der Sprung von einer Welt in die nächste
};

const klemm = (x) => Math.max(0, Math.min(1, x));
const weich = (x) => {
  const t = klemm(x);
  return t * t * (3 - 2 * t);
};

/** Welche Welt läuft `sek` Sekunden nach dem Schließen in der Automatik? (start: Zufall des Servers, 0…4) */
export const autoWelt = (sek, start = 0) => (start + Math.max(0, Math.floor(sek / WUERFEL_ZEIT.wechsel))) % WELTEN.length;

/**
 * Stand des Würfels zur Serverzeit `ms`. → null (läuft nicht) oder
 * { sek, zaehler (s bis dicht | null), wand (0…1: wie weit die Wände oben sind), decke (0…1), dicht (ganz zu: Welt an,
 *   Rand gesperrt), welt, weltVor, mix (0…1 Überblenden von weltVor nach welt), hell (0…1: die Welt blendet beim
 *   Schließen ein und vor dem Öffnen aus), rest (s bis zum Öffnen), oeffnet (bool) }
 */
export function wuerfelJetzt(w, ms) {
  if (!w || !Number.isFinite(w.ab)) return null;
  const Z = WUERFEL_ZEIT;
  const sek = (ms - w.ab) / 1000;
  const bis = Number.isFinite(w.bis) ? w.bis : w.ab + Z.max * 1000;
  const nach = (ms - bis) / 1000; // Sekunden seit dem Öffnen (negativ: noch zu)
  if (sek < 0 || nach >= Z.auf) return null;
  // Schließen: Wände in den ersten 5 s, Decke von 3,5 bis 7 s. Öffnen: erst die Decke (0…2,5 s), dann die Wände (1,5…5 s)
  const zuWand = weich(sek / 5);
  const zuDecke = weich((sek - 3.5) / (Z.zu - 3.5));
  const aufWand = nach > 0 ? 1 - weich((nach - 1.5) / (Z.auf - 1.5)) : 1;
  const aufDecke = nach > 0 ? 1 - weich(nach / 2.5) : 1;
  const dicht = sek >= Z.zu && nach < 0;
  // die Welt: ab „dicht“ blendet sie ein (1,5 s), in der letzten Sekunde vor dem Öffnen wieder aus
  const hell = Math.min(weich((sek - Z.zu) / 1.5), weich(-nach / 1.2));
  // welche Welt: fest gewählt (welt ≥ 0) oder Automatik — beim Umstellen blendet es von `vor` aus über
  const drin = Math.max(0, sek - Z.zu);
  const start = Number.isInteger(w.start) ? w.start : 0;
  const auto = autoWelt(drin, start);
  let welt = Number.isInteger(w.welt) && w.welt >= 0 ? w.welt % WELTEN.length : auto;
  let weltVor = welt;
  let mix = 1;
  const seitWahl = Number.isFinite(w.weltAb) ? (ms - w.weltAb) / 1000 : Infinity;
  if (seitWahl < Z.blende && Number.isInteger(w.vor)) {
    weltVor = w.vor % WELTEN.length;
    mix = klemm(seitWahl / Z.blende);
  } else if (!(Number.isInteger(w.welt) && w.welt >= 0)) {
    const imAbschnitt = drin % Z.wechsel;
    if (drin >= Z.wechsel && imAbschnitt < Z.blende) {
      weltVor = autoWelt(drin - Z.wechsel, start);
      mix = klemm(imAbschnitt / Z.blende);
    }
  }
  if (weltVor === welt) mix = 1;
  return {
    sek,
    zaehler: sek < Z.zu ? Z.zu - sek : null,
    wand: Math.min(zuWand, aufWand),
    decke: Math.min(zuDecke, aufDecke),
    dicht,
    welt,
    weltVor,
    mix,
    hell,
    rest: Math.max(0, -nach),
    oeffnet: nach >= 0,
  };
}

/** Steht (x, z) im Kasten? rand: so viel Luft zur Wand. */
export const imWuerfel = (x, z, rand = 0) => x > WUERFEL.x0 + rand && x < WUERFEL.x1 - rand && z > WUERFEL.z0 + rand && z < WUERFEL.z1 - rand;

/**
 * Die Wand als Grenze, solange der Würfel dicht ist: Wer drin war, bleibt drin, wer draußen war, bleibt draußen.
 * drin: stand man beim Schließen im Kasten? → [x, z]
 */
export function wuerfelGrenze(x, z, drin, rand = 0.5) {
  const W = WUERFEL;
  if (drin) return [Math.max(W.x0 + rand, Math.min(W.x1 - rand, x)), Math.max(W.z0 + rand, Math.min(W.z1 - rand, z))];
  if (x <= W.x0 - rand || x >= W.x1 + rand || z <= W.z0 - rand || z >= W.z1 + rand) return [x, z];
  // (nach hinten geht es nicht hinaus: dort steht die LED-Wand)
  const raus = [[x - (W.x0 - rand), "x0"], [W.x1 + rand - x, "x1"], [W.z1 + rand - z, "z1"]].sort((a, b) => a[0] - b[0])[0][1];
  if (raus === "x0") return [W.x0 - rand, z];
  if (raus === "x1") return [W.x1 + rand, z];
  return [x, W.z1 + rand];
}

/**
 * Kamera von draußen: Auf dem Weg von der Figur (fx, fz — draußen) zur Kamera (cx, cz) — wie weit kommt sie, bevor sie
 * in den Kasten (samt `rand` Luft) geriete? → Anteil 0…1 des Wegs (1: der Weg bleibt draußen).
 */
export function wuerfelSchnitt(fx, fz, cx, cz, rand = 0.35) {
  const W = WUERFEL;
  const grenzen = [
    [fx, cx - fx, W.x0 - W.dick - rand, W.x1 + W.dick + rand],
    [fz, cz - fz, W.z0 - W.dick - rand, W.z1 + W.dick + rand],
  ];
  let rein = 0;
  let raus = 1;
  for (const [o, d, lo, hi] of grenzen) {
    if (Math.abs(d) < 1e-9) {
      if (o <= lo || o >= hi) return 1;
      continue;
    }
    const a = (lo - o) / d;
    const b = (hi - o) / d;
    rein = Math.max(rein, Math.min(a, b));
    raus = Math.min(raus, Math.max(a, b));
  }
  return rein < raus && rein < 1 ? Math.max(0, rein) : 1;
}

/** Fester Zufall aus einer Zahl (0…1). */
export const zufall = (n) => {
  const w = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return w - Math.floor(w);
};
