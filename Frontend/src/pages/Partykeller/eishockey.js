// eishockey.js — Eishockey auf der Eisfläche der Eisbar (Runde 60, Nutzer 1.12.2026: „Was genau war der Sinn der
// Eisbar … irgendwie das ganze verbessern (Eishockey, Schlittschuh?)“). Rein, ohne three.js.
// (Server: Backend/partykeller/eishockey.js — Maße und Rechnung gleich halten; der Test dort vergleicht.)
//
// Der Stand ist „der Puck lag um `ab` (Serverzeit) bei x/z mit Tempo vx/vz“; jeder rechnet daraus mit derselben Rechnung,
// wo er jetzt ist. Wer den Puck mit der eigenen Figur anläuft oder schießt, meldet den Schlag; der Server prüft, setzt
// den neuen Stand und zählt die Tore.
//
// Maße in Metern, Saalkoordinaten. Seit Runde 61 (Nutzer 2.12.2026: „breiter machen und das Spielfeld dann von links
// nach rechts verlaufen lassen“) liegt die Fläche längs z: Wer aus der Bar aufs Eis schaut, hat ein Tor links (z0) und
// eins rechts (z1). Vorher lief sie längs x (12,8 × 8 m), jetzt 19,2 × 11,2 m. Der Puck ist viel größer als ein echter — die Figuren
// sind 2,6 m groß.

/** Spielfläche innen (zwischen den Banden); die Tore stehen an den Enden auf dem Eis, die Öffnung zur Mitte. */
export const EIS = { x0: 32.28, x1: 43.44, z0: -14.02, z1: 5.2 };
/** r: Radius; reibung: Verzögerung auf dem Eis (m/s²); bande: so viel Tempo bleibt beim Abprall; max: Höchsttempo; ruhe: darunter liegt er. */
export const PUCK = { r: 0.16, reibung: 1.1, bande: 0.78, max: 13, ruhe: 0.05 };
/** Tor: lichte Breite, Tiefe (so weit steht der Kasten vor der Bande), Höhe (nur fürs Bild). */
export const TOR = { breit: 2.4, tief: 0.9, hoch: 1.5 };
export const TOR_X = (EIS.x0 + EIS.x1) / 2;
export const MITTE = { x: TOR_X, z: (EIS.z0 + EIS.z1) / 2 };
/** Teilschritt der Rechnung (s) und Obergrenze (30 s — danach liegt der Puck längst). */
export const DT = 1 / 120;
export const MAX_SCHRITTE = 120 * 30;
/** So viele Tore gewinnen; danach steht das Ergebnis so lange, dann geht es bei 0:0 weiter. */
export const SIEG = 5;
export const NEU_MS = 8000;
/** Zwischen zwei Schlägen derselben Person. */
export const SCHLAG_PAUSE_MS = 140;
/** Schuss per Klick: so nah muss der Puck sein, so schnell fliegt er. Anlaufen: Mindest- und Höchsttempo. */
export const SCHUSS = { nah: 1.75, tempo: 11.5 };
export const STOSS = { min: 1.4, max: 9.5, nah: 0.45 + PUCK.r };
/** Mannschaften: Tor 0 (bei z0) gehört Rot, Tor 1 (bei z1) Blau. */
export const TEAMS = ["Rot", "Blau"];
export const TEAM_FARBEN = ["#e0453a", "#3a7be0"];

/**
 * Schlittschuhlaufen (nur die eigene Figur, scene/saalSzene.js eisLauf): tempo = Höchsttempo beim Anschieben (rennen:
 * mal so viel), griff = so schnell nähert sich das Tempo dem gewünschten (je Sekunde — klein: man kommt langsam in Fahrt
 * und lenkt träge), gleiten = so schnell verliert man ohne Taste Tempo (je Sekunde), bande = so viel Tempo bleibt, wenn
 * man gegen die Bande fährt.
 */
export const SCHLITTSCHUH = { tempo: 6.2, rennen: 1.3, griff: 1.5, gleiten: 0.42, bande: 0.25 };

/** Liegt (x, z) auf der Eisfläche? */
export const aufEis = (x, z) => x > EIS.x0 && x < EIS.x1 && z > EIS.z0 && z < EIS.z1;

/**
 * Ein Teilschritt. Ändert p ({ x, z, vx, vz }). → null, { art: "bande", v } oder { art: "tor", seite } (seite = Nummer
 * des Tors, in das der Puck ging; er bleibt dann liegen).
 */
export function schritt(p) {
  if (p.vx === 0 && p.vz === 0) return null;
  const ax = p.x;
  const az = p.z;
  p.x += p.vx * DT;
  p.z += p.vz * DT;
  let ev = null;
  const halb = TOR.breit / 2;
  // Tore: von vorn durch die Öffnung = Tor; von der Seite prallt er am Netz ab, vorn am Pfosten zurück
  for (let seite = 0; seite < 2; seite += 1) {
    const vorn = seite === 0 ? EIS.z0 + TOR.tief : EIS.z1 - TOR.tief; // Linie der Öffnung
    const imKasten = seite === 0 ? p.z < vorn : p.z > vorn;
    if (!imKasten || Math.abs(p.x - TOR_X) >= halb + PUCK.r) continue;
    const warVorn = seite === 0 ? az >= vorn : az <= vorn;
    if (warVorn && Math.abs(ax - TOR_X) < halb) {
      p.vx = 0;
      p.vz = 0;
      return { art: "tor", seite };
    }
    if (warVorn) {
      p.z = vorn;
      p.vz = -p.vz * PUCK.bande;
      ev = { art: "bande", v: Math.abs(p.vz) };
    } else {
      p.x = TOR_X + (ax >= TOR_X ? 1 : -1) * (halb + PUCK.r);
      p.vx = -p.vx * PUCK.bande;
      ev = { art: "bande", v: Math.abs(p.vx) };
    }
  }
  // Banden
  if (p.x < EIS.x0 + PUCK.r) {
    p.x = EIS.x0 + PUCK.r;
    p.vx = -p.vx * PUCK.bande;
    ev = { art: "bande", v: Math.abs(p.vx) };
  } else if (p.x > EIS.x1 - PUCK.r) {
    p.x = EIS.x1 - PUCK.r;
    p.vx = -p.vx * PUCK.bande;
    ev = { art: "bande", v: Math.abs(p.vx) };
  }
  if (p.z < EIS.z0 + PUCK.r) {
    p.z = EIS.z0 + PUCK.r;
    p.vz = -p.vz * PUCK.bande;
    ev = { art: "bande", v: Math.abs(p.vz) };
  } else if (p.z > EIS.z1 - PUCK.r) {
    p.z = EIS.z1 - PUCK.r;
    p.vz = -p.vz * PUCK.bande;
    ev = { art: "bande", v: Math.abs(p.vz) };
  }
  // Eis bremst
  const v = Math.sqrt(p.vx * p.vx + p.vz * p.vz);
  const nv = v - PUCK.reibung * DT;
  if (nv <= PUCK.ruhe) {
    p.vx = 0;
    p.vz = 0;
  } else {
    p.vx *= nv / v;
    p.vz *= nv / v;
  }
  return ev;
}

/** Den ganzen Lauf ab einem Stand vorausrechnen. → { tor: { seite, ms } | null, ms (bis er liegt oder im Tor ist), x, z } */
export function verlauf(stand) {
  const p = { x: stand.x, z: stand.z, vx: stand.vx, vz: stand.vz };
  let n = 0;
  while (n < MAX_SCHRITTE && (p.vx !== 0 || p.vz !== 0)) {
    n += 1;
    const ev = schritt(p);
    if (ev && ev.art === "tor") return { tor: { seite: ev.seite, ms: Math.round(n * DT * 1000) }, ms: Math.round(n * DT * 1000), x: p.x, z: p.z };
  }
  return { tor: null, ms: Math.round(n * DT * 1000), x: p.x, z: p.z };
}

/** Wo der Puck zur Serverzeit `jetzt` ist (ohne den Stand zu ändern). → { x, z, vx, vz, tor: seite | null } */
export function bei(stand, jetzt) {
  const p = { x: stand.x, z: stand.z, vx: stand.vx, vz: stand.vz };
  let tor = null;
  const schritte = Math.min(MAX_SCHRITTE, Math.max(0, Math.floor(((Number(jetzt) || 0) - stand.ab) / 1000 / DT)));
  for (let n = 0; n < schritte && (p.vx !== 0 || p.vz !== 0); n += 1) {
    const ev = schritt(p);
    if (ev && ev.art === "tor") {
      tor = ev.seite;
      break;
    }
  }
  return { x: p.x, z: p.z, vx: p.vx, vz: p.vz, tor };
}

/**
 * Der Puck wird von einer Figur getroffen, die ihn anläuft. ich: { x, z, vx, vz } (Ort und Tempo der Figur), p: Puck
 * jetzt. → { vx, vz } (neues Tempo des Pucks) oder null (berührt ihn nicht oder läuft von ihm weg).
 */
export function anlaufen(ich, p) {
  const dx = p.x - ich.x;
  const dz = p.z - ich.z;
  const d = Math.sqrt(dx * dx + dz * dz);
  if (d > STOSS.nah || d < 1e-4) return null;
  const nx = dx / d;
  const nz = dz / d;
  // so schnell nähern sich Figur und Puck entlang der Verbindung
  const naeher = (ich.vx - p.vx) * nx + (ich.vz - p.vz) * nz;
  if (naeher <= 0.05) return null;
  const tempo = Math.min(STOSS.max, Math.max(STOSS.min, naeher * 1.35 + 0.6));
  // ein wenig vom seitlichen Schwung der Figur nimmt er mit
  const tx = -nz;
  const tz = nx;
  const seit = (ich.vx * tx + ich.vz * tz) * 0.3;
  return { vx: nx * tempo + tx * seit, vz: nz * tempo + tz * seit };
}

/**
 * Schuss per Klick: ich { x, z, r (Blickrichtung) }, p: Puck jetzt. Der Puck muss nah und vor einem liegen (nicht hinter
 * dem Rücken); er fliegt in Blickrichtung. → { vx, vz } oder null.
 */
export function schuss(ich, p) {
  const dx = p.x - ich.x;
  const dz = p.z - ich.z;
  const d = Math.sqrt(dx * dx + dz * dz);
  if (d > SCHUSS.nah) return null;
  const bx = Math.sin(ich.r);
  const bz = Math.cos(ich.r);
  if (d > 0.5 && (dx * bx + dz * bz) / d < 0.2) return null;
  return { vx: bx * SCHUSS.tempo, vz: bz * SCHUSS.tempo };
}

/**
 * Schlittschuhlaufen: neues Tempo der eigenen Figur. v: { x, z } (wird geändert), (rx, rz): gewünschte Richtung (Länge 1
 * oder 0 = keine Taste), schnell: Rennen-Taste. Unterhalb von 3 cm/s ohne Taste steht man.
 */
export function gleite(v, rx, rz, schnell, dt) {
  const S = SCHLITTSCHUH;
  if (rx !== 0 || rz !== 0) {
    const ziel = S.tempo * (schnell ? S.rennen : 1);
    const a = 1 - Math.exp(-dt * S.griff);
    v.x += (rx * ziel - v.x) * a;
    v.z += (rz * ziel - v.z) * a;
  } else {
    const a = Math.exp(-dt * S.gleiten);
    v.x *= a;
    v.z *= a;
    if (Math.hypot(v.x, v.z) < 0.03) {
      v.x = 0;
      v.z = 0;
    }
  }
  return v;
}
