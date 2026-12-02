// spieleabend/spiele/schiffe.js — Schiffe versenken für zwei: jeder hat ein 8×8-Meer mit fünf Schiffen.
//
// Schnittstelle wie in vierGewinnt.js beschrieben; dazu: sicht(z, platz) zeigt die eigenen Schiffe nur dem eigenen
// Platz (Zuschauer sehen keine; versenkte Schiffe und — nach dem Ende — alle Schiffe sehen alle).
//
// Die Flotten lost der Server aus (Schiffe berühren sich nicht, auch nicht über Eck). Ein Zug ist ein Schuss auf ein
// Feld des Gegners: Treffer = gleich noch einmal, Wasser = der andere ist dran. Wer zuerst alle Schiffe des Gegners
// versenkt hat, gewinnt.
//
// Felder zählen von 0 bis 63 (Reihe · 8 + Spalte). Schüsse je Meer: 0 = unbekannt, 1 = Wasser, 2 = Treffer.

const N = 8;
const FELDER = N * N;
const LAENGEN = [4, 3, 3, 2, 2];
const STUFEN = ["leicht", "mittel", "schwer"];

const nachbarn4 = (f) => {
  const r = Math.floor(f / N);
  const c = f % N;
  const out = [];
  if (r > 0) out.push(f - N);
  if (r < N - 1) out.push(f + N);
  if (c > 0) out.push(f - 1);
  if (c < N - 1) out.push(f + 1);
  return out;
};

/** Felder eines Schiffs der Länge l ab (r, c), waagrecht oder senkrecht; null, wenn es nicht aufs Meer passt. */
function schiffFelder(r, c, l, quer) {
  if (quer ? c + l > N : r + l > N) return null;
  return Array.from({ length: l }, (_, i) => (quer ? r * N + c + i : (r + i) * N + c));
}

/** Flotte auslosen: Schiffe berühren sich nicht (auch nicht über Eck). */
function flotte(random) {
  for (let versuch = 0; versuch < 200; versuch += 1) {
    const belegt = new Set(); // Schiffsfelder samt Rand
    const schiffe = [];
    let ok = true;
    for (const l of LAENGEN) {
      let gesetzt = false;
      for (let k = 0; k < 80 && !gesetzt; k += 1) {
        const quer = random() < 0.5;
        const felder = schiffFelder(Math.floor(random() * N), Math.floor(random() * N), l, quer);
        if (!felder || felder.some((f) => belegt.has(f))) continue;
        schiffe.push({ felder, versenkt: false });
        for (const f of felder) {
          const r = Math.floor(f / N);
          const c = f % N;
          for (let dr = -1; dr <= 1; dr += 1) {
            for (let dc = -1; dc <= 1; dc += 1) {
              const rr = r + dr;
              const cc = c + dc;
              if (rr >= 0 && rr < N && cc >= 0 && cc < N) belegt.add(rr * N + cc);
            }
          }
        }
        gesetzt = true;
      }
      if (!gesetzt) {
        ok = false;
        break;
      }
    }
    if (ok) return schiffe;
  }
  // praktisch unerreichbar: feste Aufstellung
  return [[0, 1, 2, 3], [16, 17, 18], [32, 33, 34], [48, 49], [52, 53]].map((felder) => ({ felder, versenkt: false }));
}

function neu({ beginner = 0, random = Math.random } = {}) {
  return {
    // meere[p]: das Meer von Platz p (seine Schiffe; darauf schießt der andere)
    meere: [0, 1].map(() => ({ schiffe: flotte(random), schuesse: Array(FELDER).fill(0) })),
    amZug: beginner === 1 ? 1 : 0,
    zuege: 0,
    letzter: null, // { platz, feld, treffer, versenkt: [Felder] | null, nr }
    fertig: false,
    sieger: null,
  };
}

const amZug = (z) => (z.fertig ? null : z.amZug);

function zug(z, platz, aktion) {
  if (z.fertig) return { ok: false, error: "Die Partie ist vorbei." };
  if (platz !== z.amZug) return { ok: false, error: "Du bist nicht dran." };
  const f = aktion?.feld;
  if (!Number.isInteger(f) || f < 0 || f >= FELDER) return { ok: false, error: "Dieses Feld gibt es nicht." };
  const meer = z.meere[1 - platz];
  if (meer.schuesse[f] !== 0) return { ok: false, error: "Dorthin hast du schon geschossen." };
  const schiff = meer.schiffe.find((s) => s.felder.includes(f));
  meer.schuesse[f] = schiff ? 2 : 1;
  z.zuege += 1;
  let versenkt = null;
  if (schiff && schiff.felder.every((x) => meer.schuesse[x] === 2)) {
    schiff.versenkt = true;
    versenkt = schiff.felder.slice();
  }
  z.letzter = { platz, feld: f, treffer: !!schiff, versenkt, nr: z.zuege };
  if (meer.schiffe.every((s) => s.versenkt)) {
    z.fertig = true;
    z.sieger = platz;
  } else if (!schiff) z.amZug = 1 - platz; // Wasser: der andere ist dran
  return { ok: true };
}

/** Wie viele noch mögliche Schiffslagen jedes freie Feld überdecken (für den starken Bot). */
function dichte(meer) {
  const zahl = Array(FELDER).fill(0);
  const rest = meer.schiffe.filter((s) => !s.versenkt).map((s) => s.felder.length);
  // Felder versenkter Schiffe und Wasser sind tabu; offene Treffer zählen doppelt (dort liegt sicher noch etwas)
  const versenktF = new Set(meer.schiffe.filter((s) => s.versenkt).flatMap((s) => s.felder));
  const tabu = (f) => meer.schuesse[f] === 1 || versenktF.has(f);
  for (const l of rest) {
    for (let r = 0; r < N; r += 1) {
      for (let c = 0; c < N; c += 1) {
        for (const quer of [true, false]) {
          const felder = schiffFelder(r, c, l, quer);
          if (!felder || felder.some(tabu)) continue;
          const treffer = felder.filter((f) => meer.schuesse[f] === 2).length;
          const gewicht = 1 + treffer * 12;
          for (const f of felder) if (meer.schuesse[f] === 0) zahl[f] += gewicht;
        }
      }
    }
  }
  return zahl;
}

function botZug(z, platz, stufe, random = Math.random) {
  if (z.fertig || platz !== z.amZug) return null;
  const s = STUFEN.includes(stufe) ? stufe : "mittel";
  const meer = z.meere[1 - platz];
  const frei = [];
  for (let f = 0; f < FELDER; f += 1) if (meer.schuesse[f] === 0) frei.push(f);
  if (!frei.length) return null;
  const eins = (liste) => liste[Math.floor(random() * liste.length)];
  if (s === "schwer") {
    const d = dichte(meer);
    const max = Math.max(...frei.map((f) => d[f]));
    return { feld: eins(frei.filter((f) => d[f] === max)) };
  }
  // offene Treffer (Schiff noch nicht versenkt): daneben weiterschießen
  const versenktF = new Set(meer.schiffe.filter((x) => x.versenkt).flatMap((x) => x.felder));
  const offen = [];
  for (let f = 0; f < FELDER; f += 1) if (meer.schuesse[f] === 2 && !versenktF.has(f)) offen.push(f);
  if (offen.length && (s === "mittel" || random() < 0.55)) {
    const ziele = [...new Set(offen.flatMap(nachbarn4))].filter((f) => meer.schuesse[f] === 0);
    // liegen zwei Treffer in einer Linie, zuerst in deren Verlängerung
    const linie = ziele.filter((f) => offen.some((a) => offen.some((b) => a !== b && 2 * a - b === f && nachbarn4(a).includes(b))));
    if (s === "mittel" && linie.length) return { feld: eins(linie) };
    if (ziele.length) return { feld: eins(ziele) };
  }
  // sonst irgendwohin; „mittel“ nur auf jedes zweite Feld (das kleinste Schiff ist zwei lang)
  const schach = s === "mittel" ? frei.filter((f) => (Math.floor(f / N) + (f % N)) % 2 === 0) : [];
  return { feld: eins(schach.length ? schach : frei) };
}

const ende = (z) => (z.fertig ? { sieger: z.sieger } : null);

const animMs = () => 900;

function sicht(z, platz = null) {
  return {
    n: N,
    // je Meer: Schüsse, versenkte Schiffe (für alle), eigene Schiffe (nur für den Besitzer; nach dem Ende für alle)
    meere: z.meere.map((m, p) => ({
      schuesse: m.schuesse.slice(),
      versenkt: m.schiffe.filter((s) => s.versenkt).map((s) => s.felder.slice()),
      schiffe: p === platz || z.fertig ? m.schiffe.map((s) => s.felder.slice()) : null,
      rest: m.schiffe.filter((s) => !s.versenkt).length,
    })),
    amZug: z.amZug,
    zuege: z.zuege,
    letzter: z.letzter,
    fertig: z.fertig,
    sieger: z.sieger,
  };
}

module.exports = { id: "schiffe", name: "Schiffe versenken", plaetze: 2, N, FELDER, LAENGEN, neu, amZug, zug, botZug, ende, sicht, animMs, flotte };
