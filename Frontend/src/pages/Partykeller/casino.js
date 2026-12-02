// casino.js — das Casino auf der VIP-Empore (Runde 59, 30.11.2026, Wünsche des Nutzers C1–C8). Maße, Regeln und
// Abläufe, die Seite und Server teilen (Backend/partykeller/casino.js — gleich halten, der Test casino.test.js
// vergleicht). Rein, ohne three.js. Gebaut in scene/casino3d.js, bedient in ui/CasinoPanel.jsx.
//
// Lage: Das vordere Zimmer des VIP-Anbaus (bis Runde 58 der Whirlpool; der ist jetzt in der Mitte) ist das Foyer mit dem
// Preisschalter; dahinter liegt die Halle auf dem Flachdach der Spielhalle (x −38 … −26,3) — nichts davon ragt über den
// Hof, die Rutsche bleibt, wie sie ist. Nur VIP (über die zweite VIP-Fläche, wie die anderen Zimmer).
// Jetons gelten nur für den Abend und lassen sich nie gegen Kronkorken oder Geld kaufen oder eintauschen.

/** Innenmaße von Halle und Foyer; boden = Höhe des Bodens (Empore), decke = Höhe der Hallendecke. */
export const CASINO = {
  halle: { x0: -37.8, x1: -26.5, z0: -13.8, z1: 2.85 },
  foyer: { x0: -26.3, x1: -20.3, z0: -1.2, z1: 2.85 },
  boden: 3.8,
};
/** Höhe der Hallendecke über dem Saalboden (das Foyer hat die Decke der VIP-Zimmer). */
export const HALLE_DECKE = 8.2;
/** Steht man im Casino (Foyer oder Halle)? e = Ebene (2 = Empore). */
export function imCasino(x, z, e) {
  if (e !== 2 || !Number.isFinite(x) || !Number.isFinite(z)) return false;
  const H = CASINO.halle;
  const F = CASINO.foyer;
  if (x >= H.x0 - 0.1 && x <= H.x1 + 0.2 && z >= H.z0 - 0.1 && z <= H.z1 + 0.1) return true;
  return x >= F.x0 - 0.2 && x <= F.x1 + 0.1 && z >= F.z0 - 0.1 && z <= F.z1 + 0.1;
}
/** In der Halle (nicht im Foyer)? */
export const inHalle = (x, z, e) => e === 2 && x < CASINO.foyer.x0 - 0.05 && x >= CASINO.halle.x0 - 0.1 && z >= CASINO.halle.z0 - 0.1 && z <= CASINO.halle.z1 + 0.1;

// ── C1 Jetons ──
export const JETONS = { start: 100, pleiteMs: 3 * 60 * 1000, pleiteNeu: 20, max: 1_000_000 };
export const STUFEN = [1, 5, 10, 25, 100];
export const EINSAETZE_MAX = 24;
/** Farbe eines Jetons je Stufe (wie im echten Casino: weiß, rot, blau, grün, schwarz). */
export const JETON_FARBEN = { 1: "#f2efe6", 5: "#d8262f", 10: "#2a5bd7", 25: "#1f9a4a", 100: "#1c1a20" };

// ── C2 Automaten: Reihe an der Wand zum Hof, Front nach −z ──
export const AUTOMATEN = {
  zeichen: 6,
  einsatz: 5,
  paar: 5,
  drei: 40,
  jackpotStart: 500,
  ms: 2800,
  nah: 2.6,
  orte: [-36.85, -35.8, -34.75, -33.7, -32.65, -31.6, -30.55, -29.5].map((x) => ({ x, z: 2.4 })),
};

// ── C4 Roulette ──
export const ROTE = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const ROULETTE_FELDER = ["rot", "schwarz", "gerade", "ungerade", "1-18", "19-36", "d1", "d2", "d3", ...Array.from({ length: 37 }, (_, i) => `z${i}`)];
/** Reihenfolge der Fächer im Kessel (europäisch, im Uhrzeigersinn von oben gesehen). */
export const KESSEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const zahlFarbe = (n) => (n === 0 ? "gruen" : ROTE.has(n) ? "rot" : "schwarz");
export function rouletteFaktor(feld, zahl) {
  if (zahl === 0) return feld === "z0" ? 36 : 0;
  if (feld === "rot") return ROTE.has(zahl) ? 2 : 0;
  if (feld === "schwarz") return ROTE.has(zahl) ? 0 : 2;
  if (feld === "gerade") return zahl % 2 === 0 ? 2 : 0;
  if (feld === "ungerade") return zahl % 2 === 1 ? 2 : 0;
  if (feld === "1-18") return zahl <= 18 ? 2 : 0;
  if (feld === "19-36") return zahl >= 19 ? 2 : 0;
  if (feld === "d1" || feld === "d2" || feld === "d3") return Math.ceil(zahl / 12) === Number(feld[1]) ? 3 : 0;
  return feld === `z${zahl}` ? 36 : 0;
}
/** Name eines Felds für Anzeige und Hinweise. */
export function feldName(spiel, feld) {
  if (spiel === "rennen") return `Pferd ${Number(feld) + 1} (${PFERDE_NAMEN[Number(feld)] || "?"})`;
  if (spiel === "rad") return feld === "★" ? "Stern" : `Feld ${feld}`;
  const n = { rot: "Rot", schwarz: "Schwarz", gerade: "Gerade", ungerade: "Ungerade", "1-18": "1–18", "19-36": "19–36", d1: "1. Dutzend", d2: "2. Dutzend", d3: "3. Dutzend" };
  return n[feld] || `Zahl ${String(feld).slice(1)}`;
}

// ── C5 Glücksrad ──
export const RAD_FELDER = ["1", "2", "1", "5", "1", "2", "1", "10", "1", "2", "1", "5", "1", "★", "1", "2", "1", "5", "1", "2", "10", "5", "1", "20"];
// (Runde 60: die 2 zahlt 4-fach statt 3-fach — vorher brachte sie auf Dauer am wenigsten zurück, 63 % statt gut 80 %)
export const RAD_AUSZAHLUNG = { 1: 2, 2: 4, 5: 5, 10: 10, 20: 20, "★": 20 };
/** Wie viele der 24 Felder je Wert auf dem Rad stehen (für die Anzeige „11 von 24“). */
export const RAD_ANZAHL = RAD_FELDER.reduce((z, f) => ({ ...z, [f]: (z[f] || 0) + 1 }), {});
/** Farbe der Felder auf dem Rad (je Wert). */
export const RAD_FARBEN = { 1: "#e8d9a8", 2: "#2a8ed6", 5: "#d6332a", 10: "#1f9a4a", 20: "#7c3fd6", "★": "#ffc83d" };

// ── C3 Pferderennen ──
export const PFERDE = 6;
export const CHANCEN = [0.3, 0.22, 0.17, 0.13, 0.1, 0.08];
export const PFERDE_NAMEN = ["Blitz", "Kronkorken", "Discokugel", "Nebelmaschine", "Bassdrop", "Schluckauf"];
/** Farbe der Reiter (Trikot) je Pferd; die Pferde selbst sind braun, schwarz, weiß gemischt. */
export const TRIKOTS = ["#d6332a", "#2a5bd7", "#ffc83d", "#1f9a4a", "#ff5fb4", "#f2efe6"];
export const FELL = ["#6b3a1e", "#1e1a1a", "#e9e2d4", "#8a5a2b", "#3a2416", "#b3824e"];

// ── Runden (Roulette, Glücksrad, Pferderennen): setzen, laufen, auszahlen ──
export const RUNDEN = {
  roulette: { zyklus: 45000, setzen: 30000, laufen: 10000, versatz: 0 },
  rad: { zyklus: 40000, setzen: 26000, laufen: 8000, versatz: 9000 },
  rennen: { zyklus: 60000, setzen: 30000, laufen: 18000, versatz: 17000 },
};
export function rundeBei(spiel, epoch, t) {
  const R = RUNDEN[spiel];
  const nr = Math.max(0, Math.floor((t - epoch - R.versatz) / R.zyklus));
  return { nr, ab: epoch + R.versatz + nr * R.zyklus };
}
/**
 * Wo steht die Runde (ab = Start, t = Serverzeit)? → { phase: "setzen" | "laufen" | "fertig", sek (seit Beginn der
 * Phase), rest (Sekunden bis zu ihrem Ende) }
 */
export function rundenPhase(spiel, ab, t) {
  const R = RUNDEN[spiel];
  const s = (t - ab) / 1000;
  if (s < R.setzen / 1000) return { phase: "setzen", sek: s, rest: R.setzen / 1000 - s };
  if (s < (R.setzen + R.laufen) / 1000) return { phase: "laufen", sek: s - R.setzen / 1000, rest: (R.setzen + R.laufen) / 1000 - s };
  return { phase: "fertig", sek: s - (R.setzen + R.laufen) / 1000, rest: R.zyklus / 1000 - s };
}

// ── C7 Blackjack ──
export const BJ = { plaetze: 4, setzenMs: 8000, zugMs: 20000, dealerMs: 900, endeMs: 5000, nah: 3.2, weg: 4.5, decks: 4, min: 1, max: 200 };
export function handWert(karten) {
  let summe = 0;
  let asse = 0;
  for (const k of karten) {
    if (!Number.isInteger(k)) continue;
    const w = k % 13;
    if (w === 0) {
      asse += 1;
      summe += 11;
    } else summe += Math.min(10, w + 1);
  }
  while (summe > 21 && asse > 0) {
    summe -= 10;
    asse -= 1;
  }
  return summe;
}
export const istBlackjack = (karten) => karten.length === 2 && handWert(karten) === 21;
export const RANG = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "B", "D", "K"];
export const FARBE = ["♠", "♥", "♦", "♣"];
/** Kartenname „A♠“, „10♥“ … */
export const karteName = (k) => (Number.isInteger(k) ? `${RANG[k % 13]}${FARBE[Math.floor(k / 13) % 4]}` : "?");
export const BJ_TEXTE = { gewonnen: "Gewonnen", blackjack: "Blackjack!", unentschieden: "Unentschieden", verloren: "Verloren", drueber: "Über 21" };

// ── C6 Preisschalter: Tiere für die Schulter (teile.js TEILE.schulter, gleiche Reihenfolge) ──
// (Runde 60, Nutzer 1.12.2026: „Alles sollte teurer sein als 100 Jetons, da man schon gamblen sollte … um die Sachen
// zu gewinnen und nicht direkt etwas zu kaufen“ — mit den 100 vom Eingang bekommt man nichts mehr, das billigste Tier
// kostet das Zweieinhalbfache.)
export const TIERE = [
  { name: "Hamster", preis: 250 },
  { name: "Frosch", preis: 400 },
  { name: "Katze", preis: 600 },
  { name: "Papagei", preis: 900 },
  { name: "Mini-Drache", preis: 1500 },
];

// ── C8 Tresor (GEHEIMNIS — nie ins Update-Log) ──
export const TRESOR = { nah: 2.6, regen: 100, pauseMs: 30 * 60 * 1000, falschMs: 2500, offenMs: 12000 };
export function tresorCode(saalCode) {
  let h = 2166136261;
  for (const c of `tresor:${String(saalCode || "")}`) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return String(h % 10000).padStart(4, "0");
}
/**
 * Wo die vier Ziffern versteckt sind (Reihenfolge = Farbe der Spielkarte über dem Zahlenfeld: ♠ ♥ ♦ ♣) — kleine
 * Messingschilder, die jeder erreicht: am Ende der Bar (zur Bühne), an der Seite der Dönerbude, im Boden vor dem
 * Teleskop auf der Dachterrasse, im Hof unten an der Mauer (ganz links). x/y/z: Mitte (y über dem Boden der Ebene
 * `boden`), ry: wohin das Schild zeigt, liegt: flach im Boden.
 */
export const TRESOR_HINWEISE = [
  { farbe: "♠", x: 16.4, y: 0.42, z: -7.515, ry: Math.PI, boden: 0 },
  { farbe: "♥", x: 19.725, y: 0.95, z: 19.35, ry: Math.PI / 2, boden: 0 },
  { farbe: "♦", x: 15.85, y: 0.012, z: 5.42, ry: 0, boden: 9.82, liegt: true },
  { farbe: "♣", x: -37.2, y: 0.45, z: 3.415, ry: 0, boden: 0 },
];

/** Lage der Tische und Stellen, die Server und Seite teilen (nah: so nah muss man stehen). */
// (Runde 60, Nutzer 1.12.2026: „Casino allgemein besser spacen, damit man alles besser sehen, benutzen und interagieren
// kann“ — bis dahin standen Blackjack, Tresor und Rennbahn in einer Ecke, und der Setztisch stand unter dem Glücksrad.
// Jetzt: Roulette vorn in der Mitte, das Glücksrad groß an der linken Wand mit einem freistehenden Setzpult davor,
// Blackjack an der rechten Wand (der Dealer mit dem Rücken zu ihr), der Tresor rechts gleich neben dem Durchgang zum
// Foyer, die Rennbahn hinten. Zwischen allen bleiben Gänge von mindestens 1,4 m.)
export const ORTE = {
  roulette: { x: -32.0, z: -2.0, nah: 4.2 },
  rad: { x: -37.75, z: -7.0, nah: 7 },
  rennen: { x: -32.2, z: -12.5, nah: 7 },
  bj: { x: -28.05, z: -7.2 },
  schalter: { x: -23.75, z: 1.6, nah: 2.8 },
  tresor: { x: -27.05, z: -3.0 },
};
/** Setzpult des Glücksrads: freistehend vor dem Rad (man steht dahinter und schaut über das Pult aufs Rad). */
export const RAD_PULT = { x0: -35.2, x1: -34.5, z0: ORTE.rad.z - 1.55, z1: ORTE.rad.z + 1.55, hoch: 1.0 };
/** Bahn des Pferderennens: Start (x0) und Ziel (x1), sechs Bahnen in z, Höhe der Tischplatte über dem Boden. */
export const BAHN = { x0: -36.7, x1: -27.9, z0: -13.45, breit: 0.34, hoch: 1.0 };
/**
 * Blackjack-Tisch: gebaut mit dem Bogen nach +z und dann um BJ_DREH um die Hochachse gedreht — seit Runde 60 steht der
 * Dealer mit dem Rücken zur rechten Wand, die Gäste sitzen zur Halle hin (−x). bjOrt rechnet eine Stelle „am ungedrehten
 * Tisch“ (dx quer, dz zu den Gästen) in die Halle um.
 */
export const BJ_DREH = -Math.PI / 2;
export const bjOrt = (dx, dz) => ({ x: ORTE.bj.x + dx * Math.cos(BJ_DREH) + dz * Math.sin(BJ_DREH), z: ORTE.bj.z - dx * Math.sin(BJ_DREH) + dz * Math.cos(BJ_DREH) });
/** Winkel der vier Hocker auf dem Bogen (Grad, 90 = dem Dealer genau gegenüber) und ihr Abstand von der Tischmitte. */
export const BJ_WINKEL = [30, 70, 110, 150];
export const BJ_ABSTAND = 1.85;
/** Sitzhöhe der Hocker über dem Boden (Runde 60: man sitzt wirklich — scene/saalSzene.js setzt die Figur darauf). */
export const BJ_HOCKER = 0.62;
/** Plätze am Blackjack-Tisch: Mitte der Hocker; r = Blick der Sitzenden (zur Tischmitte). Server casino.js gleich. */
export const BJ_PLAETZE = BJ_WINKEL.map((g) => {
  const w = (g * Math.PI) / 180;
  const o = bjOrt(Math.cos(w) * BJ_ABSTAND, Math.sin(w) * BJ_ABSTAND);
  return { x: Math.round(o.x * 100) / 100, z: Math.round(o.z * 100) / 100, r: Math.round(Math.atan2(ORTE.bj.x - o.x, ORTE.bj.z - o.z) * 100) / 100 };
});

/**
 * Was im Casino im Weg steht (schon um den Blob-Radius größer; zur Wand hin bis hinter die Wand — sonst würde man an der
 * Wand „hinausgeschoben“): Automatenreihe, Roulette mit Croupier, Blackjack mit Dealer, Rennbahn, Tresor,
 * Preisschalter mit Dealer. Wirkt nur auf der Empore (ebenen.js begrenzeOben). Gebaut in scene/casino3d.js.
 */
export const CASINO_HINDERNISSE = [
  { x0: -Infinity, x1: -28.5, z0: 1.55, z1: Infinity }, // Automaten (Front bei z 2,0)
  { x0: ORTE.roulette.x - 2.15, x1: ORTE.roulette.x + 2.15, z0: ORTE.roulette.z - 1.95, z1: ORTE.roulette.z + 1.25 }, // Roulette-Tisch (3,4 × 1,6) und der Croupier dahinter
  { x0: RAD_PULT.x0 - 0.45, x1: RAD_PULT.x1 + 0.4, z0: RAD_PULT.z0 - 0.4, z1: RAD_PULT.z1 + 0.4 }, // Setzpult des Glücksrads
  { x0: ORTE.bj.x - 1.8, x1: -26.5, z0: ORTE.bj.z - 1.75, z1: ORTE.bj.z + 1.75 }, // Blackjack: halbrunder Tisch, Dealer zwischen Tisch und Wand
  { x0: -Infinity, x1: -26.5, z0: -Infinity, z1: -10.95 }, // Rennbahn über die ganze Rückwand (nur in der Halle)
  { x0: -27.95, x1: -26.5, z0: ORTE.tresor.z - 1.05, z1: ORTE.tresor.z + 1.1 }, // Tresor an der Wand zu den VIP-Zimmern
  { x0: -25.95, x1: -21.55, z0: 1.0, z1: Infinity }, // Preisschalter im Foyer, Dealerin dahinter (die Platte beginnt bei z 1,33 — in der Ich-Sicht sitzt die Kamera 30 cm vor der Figur)
];

/** Kleiner, gleichförmiger Zufall aus einer Zahl (für Abläufe, die jeder Browser gleich rechnet). */
export function zufallAus(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Das Rennen, wie es jeder Browser gleich zeigt: seed + sieger (vom Server), s = Sekunden seit dem Start. → Fortschritt
 * je Pferd (0 = Start, 1 = Ziel; danach laufen sie ein Stück aus). Der Sieger kommt als Erster an, die anderen danach in
 * einer Reihenfolge aus dem seed; unterwegs wechselt die Führung (jedes Pferd hat sein eigenes Auf und Ab).
 */
export function rennStand(seed, sieger, s, dauer = RUNDEN.rennen.laufen / 1000) {
  const z = zufallAus(seed);
  const andere = Array.from({ length: PFERDE }, (_, i) => i).filter((i) => i !== sieger);
  for (let i = andere.length - 1; i > 0; i -= 1) {
    const j = Math.floor(z() * (i + 1));
    [andere[i], andere[j]] = [andere[j], andere[i]];
  }
  const ziel = Array(PFERDE).fill(0);
  let tz = dauer - 3.2 - z() * 0.6; // Zielzeit des Siegers
  ziel[sieger] = tz;
  for (const i of andere) {
    tz += 0.2 + z() * 0.55;
    ziel[i] = tz;
  }
  // je Pferd ein eigenes Auf und Ab: p(u) = u + a·sin(πu)·sin(kπu + φ)/(kπ) steigt immer (a < k/(k+1)), ist am Start 0
  // und erreicht 1 erst im Ziel — so kann unterwegs jeder führen, ankommen tun sie in der Reihenfolge der Zielzeiten
  const welle = ziel.map(() => ({ a: 0.25 + z() * 0.3, k: 1.2 + z() * 1.6, ph: z() * Math.PI * 2 }));
  return ziel.map((T, i) => {
    const u = Math.max(0, s) / T;
    if (u >= 1) return 1 + Math.min(0.08, (s - T) * 0.03); // (nach dem Ziel laufen sie aus)
    const { a, k, ph } = welle[i];
    const p = u + (a * Math.sin(Math.PI * u) * Math.sin(k * Math.PI * u + ph)) / (k * Math.PI);
    return Math.max(0, Math.min(0.999, p));
  });
}
