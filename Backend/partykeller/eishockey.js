// partykeller/eishockey.js — Eishockey auf der Eisfläche der Eisbar (Runde 60, Nutzer 1.12.2026: „Was genau war der
// Sinn der Eisbar … irgendwie das ganze verbessern (Eishockey, Schlittschuh?)“). Rein, ohne Netz.
// (Frontend: pages/Partykeller/eishockey.js — Maße und Rechnung gleich halten; der Test eishockey.test.js vergleicht.)
//
// Ablauf wie beim Airhockey seit Runde 46 („der Browser schlägt, der Server prüft“), nur ohne Takt am Server: Der Stand
// ist „der Puck lag um `ab` (Serverzeit) bei x/z mit Tempo vx/vz“. Jeder rechnet daraus mit derselben Rechnung, wo der
// Puck jetzt ist. Wer den Puck mit der eigenen Figur anläuft oder schießt, meldet den Schlag; der Server prüft (steht die
// Person auf dem Eis, liegt der Puck dort ungefähr, ist das Tempo möglich), setzt den neuen Stand und rechnet einmal
// voraus, ob und wann ein Tor fällt — dafür stellt er einen Wecker. Kommt vorher ein neuer Schlag, gilt der Wecker nicht
// mehr (die Nummer `nr` hat sich geändert).
//
// Maße in Metern, Saalkoordinaten. Seit Runde 61 (Nutzer 2.12.2026: „breiter machen und das Spielfeld dann von links
// nach rechts verlaufen lassen“) liegt die Fläche längs z: Wer aus der Bar aufs Eis schaut, hat ein Tor links (z0) und
// eins rechts (z1). Vorher lief sie längs x (12,8 × 8 m), jetzt 19,2 × 11,2 m. Der Puck ist viel größer als ein echter — die Figuren
// sind 2,6 m groß.

/** Spielfläche innen (zwischen den Banden); die Tore stehen an den Enden auf dem Eis, die Öffnung zur Mitte. */
const EIS = { x0: 32.28, x1: 43.44, z0: -14.02, z1: 5.2 };
/** r: Radius; reibung: Verzögerung auf dem Eis (m/s²); bande: so viel Tempo bleibt beim Abprall; max: Höchsttempo; ruhe: darunter liegt er. */
const PUCK = { r: 0.16, reibung: 1.1, bande: 0.78, max: 13, ruhe: 0.05 };
/** Tor: lichte Breite, Tiefe (so weit steht der Kasten vor der Bande), Höhe (nur fürs Bild). */
const TOR = { breit: 2.4, tief: 0.9, hoch: 1.5 };
const TOR_X = (EIS.x0 + EIS.x1) / 2;
const MITTE = { x: TOR_X, z: (EIS.z0 + EIS.z1) / 2 };
/** Teilschritt der Rechnung (s) und Obergrenze (30 s — danach liegt der Puck längst). */
const DT = 1 / 120;
const MAX_SCHRITTE = 120 * 30;
/** So viele Tore gewinnen; danach steht das Ergebnis so lange, dann geht es bei 0:0 weiter. */
const SIEG = 5;
const NEU_MS = 8000;
/** Zwischen zwei Schlägen derselben Person. */
const SCHLAG_PAUSE_MS = 140;
/** Schuss per Klick: so nah muss der Puck sein, so schnell fliegt er. Anlaufen: Mindest- und Höchsttempo. */
const SCHUSS = { nah: 1.75, tempo: 11.5 };
const STOSS = { min: 1.4, max: 9.5, nah: 0.45 + PUCK.r };
/** Mannschaften: Tor 0 (bei z0) gehört Rot, Tor 1 (bei z1) Blau. */
const TEAMS = ["Rot", "Blau"];

/** Liegt (x, z) auf der Eisfläche? */
const aufEis = (x, z) => x > EIS.x0 && x < EIS.x1 && z > EIS.z0 && z < EIS.z1;

/**
 * Ein Teilschritt. Ändert p ({ x, z, vx, vz }). → null, { art: "bande", v } oder { art: "tor", seite } (seite = Nummer
 * des Tors, in das der Puck ging; er bleibt dann liegen).
 */
function schritt(p) {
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
function verlauf(stand) {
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
function bei(stand, jetzt) {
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
function anlaufen(ich, p) {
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

/** Neuer Stand: Puck liegt in der Mitte. */
function neu(jetzt) {
  return { nr: 1, x: MITTE.x, z: MITTE.z, vx: 0, vz: 0, ab: jetzt, tore: [0, 0], torNr: 0, schuetze: null, torFuer: null, sieger: null, letzter: null, letzterId: null, schlagAb: {} };
}

/**
 * Ein gemeldeter Schlag. person: { id, name, ort: { x, z, e } }; daten: { x, z, vx, vz } (wo der Browser den Puck sah und
 * wohin er ihn schlägt). Ändert st. → { ok: true } oder { ok: false, error? } (error nur, wenn es einen Hinweis lohnt).
 */
function schlag(st, person, daten, jetzt) {
  const o = person.ort;
  if (!o || (o.e || 0) !== 0 || !aufEis(o.x, o.z)) return { ok: false };
  if (st.sieger !== null) return { ok: false };
  const zahlen = [daten && daten.x, daten && daten.z, daten && daten.vx, daten && daten.vz].map(Number);
  if (!zahlen.every(Number.isFinite)) return { ok: false };
  if (jetzt - (st.schlagAb[person.id] || 0) < SCHLAG_PAUSE_MS) return { ok: false };
  let [x, z, vx, vz] = zahlen;
  // der Puck muss beim Server ungefähr dort sein, wo ihn der Browser sah (Laufzeit!), und die Person in Reichweite
  const p = bei(st, jetzt);
  if (Math.hypot(p.x - x, p.z - z) > 2.2) return { ok: false };
  if (Math.hypot(o.x - x, o.z - z) > SCHUSS.nah + 1.2) return { ok: false };
  x = Math.max(EIS.x0 + PUCK.r, Math.min(EIS.x1 - PUCK.r, x));
  z = Math.max(EIS.z0 + PUCK.r, Math.min(EIS.z1 - PUCK.r, z));
  // (nicht aus einem Tor heraus schlagen: dann liegt er vor der Öffnung)
  if (Math.abs(x - TOR_X) < TOR.breit / 2 + PUCK.r) z = Math.max(EIS.z0 + TOR.tief + 0.01, Math.min(EIS.z1 - TOR.tief - 0.01, z));
  const v = Math.sqrt(vx * vx + vz * vz);
  if (v < 0.2) return { ok: false };
  if (v > PUCK.max) {
    vx *= PUCK.max / v;
    vz *= PUCK.max / v;
  }
  st.nr += 1;
  st.x = x;
  st.z = z;
  st.vx = vx;
  st.vz = vz;
  st.ab = jetzt;
  st.letzter = person.name || null;
  st.letzterId = person.id;
  st.schlagAb[person.id] = jetzt;
  return { ok: true };
}

/** Ein Tor im Tor `seite`: Punkt für die andere Mannschaft, Puck in die Mitte. → true, wenn damit jemand gewonnen hat. */
function tor(st, seite, jetzt) {
  const fuer = 1 - seite;
  st.tore[fuer] += 1;
  st.torNr += 1;
  st.torFuer = fuer;
  st.schuetze = st.letzter;
  st.nr += 1;
  st.x = MITTE.x;
  st.z = MITTE.z;
  st.vx = 0;
  st.vz = 0;
  st.ab = jetzt;
  if (st.tore[fuer] >= SIEG) st.sieger = fuer;
  return st.sieger !== null;
}

/** Nach einem Sieg: wieder 0:0. */
function zurueck(st, jetzt) {
  st.tore = [0, 0];
  st.sieger = null;
  st.torFuer = null;
  st.schuetze = null;
  st.nr += 1;
  st.x = MITTE.x;
  st.z = MITTE.z;
  st.vx = 0;
  st.vz = 0;
  st.ab = jetzt;
}

/** Was alle sehen. */
const sicht = (st) => ({ nr: st.nr, x: st.x, z: st.z, vx: st.vx, vz: st.vz, ab: st.ab, tore: [...st.tore], torNr: st.torNr, torFuer: st.torFuer, schuetze: st.schuetze, sieger: st.sieger, von: st.letzterId });

module.exports = { EIS, PUCK, TOR, TOR_X, MITTE, DT, MAX_SCHRITTE, SIEG, NEU_MS, SCHLAG_PAUSE_MS, SCHUSS, STOSS, TEAMS, aufEis, schritt, verlauf, bei, anlaufen, neu, schlag, tor, zurueck, sicht };
