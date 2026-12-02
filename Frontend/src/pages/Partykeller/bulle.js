// bulle.js — der mechanische Bulle im Spaßraum (Runde 37; seit Runde 38 in alle Richtungen). Rein, ohne three.js.
//
// Wie er bockt, rechnet jeder Browser aus der Zeit seit dem Aufsitzen und einer Zufallszahl vom Server (seed) — so
// sehen alle dieselbe Bewegung. Er macht Figuren, je Stoß eine (Zufall aus seed und Nummer des Stoßes): zur Seite
// kippen, bocken (Hinterteil hoch, Kopf runter — wirft nach vorn), steigen (Kopf hoch — man rutscht nach hinten), eine
// halbe Drehung (die Fliehkraft wirft nach außen), einmal rundherum taumeln, absacken und hochschnellen. Je länger man
// oben ist, desto wilder, schneller und häufiger die harten Figuren; nach 40 s wird er rasend.
//
// Das Gleichgewicht rechnet nur der Browser des Reiters, in zwei Richtungen ({ x: zur Seite, y: nach vorn }, im Kreis
// mit Halbmesser 1): Mit A/D und W/S verlagert man sein Gewicht (der Punkt der Anzeige geht in die Richtung der Taste).
// Liegt der Schwerpunkt außerhalb des Kreises, fliegt man in diese Richtung ab; der Server misst die Zeit selbst
// (Backend/partykeller/keller.js `bulle`) und führt die Bestenliste.
//
// Richtungen am Bullen (er schaut bei dreh = 0 nach +z): kipp > 0 neigt ihn zu seiner rechten Seite (−x), nick > 0
// hebt den Kopf, dreh > 0 dreht ihn nach links (von oben gegen den Uhrzeiger). g.x > 0 heißt: man kippt nach rechts,
// g.y > 0: nach vorn über den Kopf.

/** Mitte des Bullen, Halbmesser der Matte, so nah muss man stehen; Höhe des Sattels über dem Hallenboden. */
export const BULLE = { x: -29.5, z: -7.5, matte: 2.6, nah: 3.4, sattel: 1.05 };

const zufall = (n) => {
  const w = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return w - Math.floor(w);
};
/** Glocke von a bis b im Abschnitt (0 außerhalb, 1 in der Mitte) — schnell hin, zurück. */
const glocke = (im, a, b) => (im <= a || im >= b ? 0 : Math.sin(((im - a) / (b - a)) * Math.PI));
const sanft = (x) => x * x * (3 - 2 * x);

/** Die Figuren und ab welcher Wildheit sie wie oft kommen ([anfangs, zuletzt] — Gewichte). */
const FIGUREN = [
  ["seite", 4, 2],
  ["bock", 3, 3],
  ["steig", 2, 2],
  ["dreh", 0.6, 2.2],
  ["taumel", 0.4, 2],
  ["sack", 0.5, 1.6],
];
const wildBei = (t) => Math.min(1, 0.18 + Math.max(0, t) / 32);
const taktBei = (wild) => 1.15 - 0.45 * wild; // Sekunden je Stoß
/** Wildheit zur Zeit des k-ten Stoßes (ungefähr — wichtig ist nur, dass alle dasselbe rechnen). */
const wildVon = (k) => Math.min(1, 0.18 + k / 40);

/** Welche Figur der k-te Stoß ist, zu welcher Seite und wie stark (deterministisch aus seed und k). */
function figur(k, seed) {
  const w = wildVon(k);
  let summe = 0;
  for (const [, a, b] of FIGUREN) summe += a + (b - a) * w;
  let z = zufall(seed * 7.1 + k * 3.3) * summe;
  let art = FIGUREN[0][0];
  for (const [name, a, b] of FIGUREN) {
    z -= a + (b - a) * w;
    if (z <= 0) {
      art = name;
      break;
    }
  }
  return { art, seite: zufall(seed * 1.7 + k * 5.9) < 0.5 ? -1 : 1, staerke: 0.75 + 0.25 * zufall(seed * 2.3 + k * 1.1), w };
}
/** Wie weit sich der Bulle durch die halben Drehungen bis vor den n-ten Stoß schon gedreht hat. */
function drehVor(n, seed) {
  let d = 0;
  for (let k = 0; k < n; k += 1) {
    const f = figur(k, seed);
    if (f.art === "dreh") d += f.seite * Math.PI * (0.4 + 0.45 * f.w);
  }
  return d;
}

function lageRoh(sek, seed) {
  const t = Math.max(0, sek);
  const wild = wildBei(t);
  const phase = t / taktBei(wild); // wächst stetig (der Takt wird nur kürzer)
  const n = Math.floor(phase);
  const im = phase - n; // 0…1 im laufenden Stoß
  const f = figur(n, seed);
  const A = f.staerke;
  // im Grunde wiegt er ständig ein wenig (das Gerät steht nie still)
  let kipp = 0.05 * Math.sin(t * 2.3 + seed) * (0.6 + wild);
  let nick = (0.05 + 0.1 * wild) * Math.sin(t * (3.2 + 2.6 * wild) + seed * 0.7);
  let dreh = drehVor(n, seed) + 0.3 * wild * Math.sin(t * (0.9 + wild) + seed * 1.3);
  let hub = 0.06 + 0.08 * wild * Math.max(0, Math.sin(t * (3.2 + 2.6 * wild) + seed * 0.7));
  const kippA = (0.16 + 0.4 * wild) * A;
  const nickA = (0.18 + 0.42 * wild) * A;
  if (f.art === "seite") {
    kipp += kippA * f.seite * glocke(im, 0, 0.55);
    nick += nickA * 0.25 * glocke(im, 0.1, 0.5);
  } else if (f.art === "bock") {
    // Hinterteil hoch (Kopf runter), danach federt er kurz zurück
    nick += -nickA * glocke(im, 0, 0.45) + nickA * 0.45 * glocke(im, 0.45, 0.85);
    hub += 0.16 * wild * glocke(im, 0, 0.4);
    kipp += kippA * 0.2 * f.seite * glocke(im, 0.1, 0.6);
  } else if (f.art === "steig") {
    nick += nickA * glocke(im, 0, 0.5) - nickA * 0.4 * glocke(im, 0.5, 0.85);
    hub += 0.12 * wild * glocke(im, 0, 0.5);
  } else if (f.art === "dreh") {
    // halbe Drehung (später mehr), dabei neigt er sich in die Kurve
    const um = f.seite * Math.PI * (0.4 + 0.45 * f.w);
    dreh += um * sanft(im);
    kipp += -kippA * 0.45 * f.seite * glocke(im, 0, 0.85);
  } else if (f.art === "taumel") {
    // einmal rundherum: kippt nacheinander nach vorn, zur Seite, nach hinten, zur anderen Seite
    const w = f.seite * im * Math.PI * 2;
    const h = glocke(im, 0, 1);
    kipp += kippA * 0.85 * h * Math.sin(w);
    nick += nickA * 0.85 * h * Math.cos(w);
  } else if (f.art === "sack") {
    // sackt ab und schnellt hoch, mit einem Ruck nach vorn
    hub += -0.24 * glocke(im, 0, 0.3) + (0.2 + 0.15 * wild) * glocke(im, 0.3, 0.6);
    nick += -nickA * 0.6 * glocke(im, 0.28, 0.62);
  }
  // nach 40 s wird er rasend: dann hält sich auch der Beste nicht mehr lange (sonst gäbe es kein Ende)
  const rasend = Math.max(0, (t - 40) / 15);
  return { kipp, nick, dreh, hub, wild, rasend, art: f.art };
}

/**
 * Lage des Bullen `sek` Sekunden nach dem Aufsitzen: { kipp (zur Seite, rad), nick (Kopf hoch/runter), dreh (um die
 * Senkrechte, wächst mit jeder halben Drehung), hub (Meter), wild (0…1), rasend, art (laufende Figur), kippV, nickV,
 * drehV (wie schnell sich das gerade ändert, rad/s) }.
 */
export function bulleLage(sek, seed = 0) {
  const a = lageRoh(sek, seed);
  const DT = 0.03;
  const b = lageRoh(Math.max(0, sek - DT), seed);
  return { ...a, kippV: (a.kipp - b.kipp) / DT, nickV: (a.nick - b.nick) / DT, drehV: (a.dreh - b.dreh) / DT };
}

/** Wie der Bulle im Leerlauf (ohne Reiter) ganz leicht wiegt. */
export const bulleRuhe = (zeit) => ({ kipp: 0.02 * Math.sin(zeit * 0.7), nick: 0.03 * Math.sin(zeit * 0.9), dreh: 0.06 * Math.sin(zeit * 0.25), hub: 0, wild: 0, rasend: 0, art: "ruhe", kippV: 0, nickV: 0, drehV: 0 });

/**
 * Wohin der Bulle den Reiter gerade drückt ({ x, y } je Sekunde): Neigung und Ruck kippen ihn mit, die Drehung wirft
 * ihn nach außen (dreht er nach links, fliegt man nach rechts).
 */
export function bulleSchub(lage) {
  const m = 1 + (lage.rasend || 0);
  const x = (lage.kipp * (2.3 + 3.0 * lage.wild) + lage.kippV * 0.3 + lage.drehV * 0.16) * m;
  const y = (-lage.nick * (2.0 + 2.8 * lage.wild) - lage.nickV * 0.26) * m;
  return { x, y };
}

/**
 * Wer schief sitzt, kippt weiter (wie ein Stab auf der Hand): so viel je Sekunde und Einheit Schieflage. Ohne das fing
 * man sich von selbst, und wer gar nichts tat, hielt sich manchmal fast so lange wie jemand, der gegenhält.
 */
const KIPPELN = 0.38;

/**
 * Ein Schritt des Gleichgewichts: g ({ x, y }, im Kreis mit Halbmesser 1; darüber hinaus = abgeworfen), Lage des
 * Bullen, Eingabe ({ x: −1 links … 1 rechts, y: −1 zurück … 1 vor }), dt. Der Bulle drückt, man verlagert sein Gewicht
 * in Richtung der Tasten, und wer schief sitzt, kippt weiter (KIPPELN). → neues g
 */
export function gleichgewicht(g, lage, eingabe, dt) {
  const s = bulleSchub(lage);
  const k = 2.2 + 0.8 * lage.wild;
  return {
    x: g.x + (s.x + eingabe.x * k + g.x * KIPPELN) * dt,
    y: g.y + (s.y + eingabe.y * k + g.y * KIPPELN) * dt,
  };
}

/** Ist man über den Rand? */
export const abgeworfen = (g) => Math.hypot(g.x, g.y) > 1;

/**
 * Wohin man fliegt (Winkel in der Welt wie `r` beim Server: Ort = Mitte + (sin r, cos r) · Abstand): in die Richtung, in
 * die man kippt, vom Bullen aus gesehen (seine rechte Seite ist −x, vorn +z), mit seiner Drehung.
 */
export function abwurfRichtung(g, lage) {
  return lage.dreh + Math.atan2(-g.x, g.y || 1e-6);
}
