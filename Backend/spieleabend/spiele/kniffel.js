// spieleabend/spiele/kniffel.js — Kniffel für zwei bis vier: fünf Würfel, bis zu drei Würfe je Zug, 13 Felder.
//
// Schnittstelle wie in vierGewinnt.js beschrieben. Ein Zug besteht aus mehreren Aktionen:
//   { art: "wuerfeln" }             würfelt alle nicht gehaltenen Würfel (höchstens dreimal je Zug)
//   { art: "halten", wuerfel: i }   Würfel i festhalten oder wieder freigeben (erst nach dem ersten Wurf)
//   { art: "eintragen", feld: f }   das Ergebnis in ein freies Feld schreiben — danach ist der Nächste dran
//
// Felder: 0–5 Einser … Sechser (Summe der passenden Augen; ab 63 Punkten oben gibt es 35 Bonus), 6 Dreierpasch und
// 7 Viererpasch (alle Augen), 8 Full House (25), 9 kleine Straße (30), 10 große Straße (40), 11 Kniffel (50),
// 12 Chance (alle Augen). Wer am Ende die meisten Punkte hat, gewinnt (Gleichstand: unentschieden).

const FELDER = 13;
const BONUS_AB = 63;
const BONUS = 35;
const STUFEN = ["leicht", "mittel", "schwer"];
// Was ein Feld im Schnitt bringt: der Bot trägt lieber dort ein, wo er über dem Schnitt liegt
const SCHNITT = [2.1, 4.2, 6.3, 8.4, 10.5, 12.6, 15, 6, 9, 15, 10, 2.3, 22];

function ersterAktiver(aktiv, ab) {
  for (let i = 0; i < aktiv.length; i += 1) {
    const p = (ab + i) % aktiv.length;
    if (aktiv[p]) return p;
  }
  return 0;
}

/** Punkte, die diese fünf Würfel in Feld f bringen. */
function punkte(w, f) {
  const zahl = [0, 0, 0, 0, 0, 0, 0];
  let summe = 0;
  for (const x of w) {
    zahl[x] += 1;
    summe += x;
  }
  if (f < 6) return zahl[f + 1] * (f + 1);
  const max = Math.max(...zahl);
  if (f === 6) return max >= 3 ? summe : 0;
  if (f === 7) return max >= 4 ? summe : 0;
  if (f === 8) return zahl.includes(3) && zahl.includes(2) ? 25 : 0;
  if (f === 9 || f === 10) {
    let lauf = 0;
    let best = 0;
    for (let a = 1; a <= 6; a += 1) {
      lauf = zahl[a] ? lauf + 1 : 0;
      best = Math.max(best, lauf);
    }
    if (f === 9) return best >= 4 ? 30 : 0;
    return best >= 5 ? 40 : 0;
  }
  if (f === 11) return max === 5 ? 50 : 0;
  return summe;
}

/** Summen eines Zettels: oben, Bonus, unten, gesamt. */
function summen(zettel) {
  const oben = zettel.slice(0, 6).reduce((a, b) => a + (b || 0), 0);
  const unten = zettel.slice(6).reduce((a, b) => a + (b || 0), 0);
  const bonus = oben >= BONUS_AB ? BONUS : 0;
  return { oben, bonus, unten, gesamt: oben + bonus + unten };
}

function neu({ beginner = 0, aktiv = [true, true, true, true] } = {}) {
  const a = [0, 1, 2, 3].map((i) => aktiv[i] !== false);
  return {
    aktiv: a,
    amZug: ersterAktiver(a, beginner % 4),
    wuerfel: [1, 2, 3, 4, 5],
    gehalten: [false, false, false, false, false],
    wuerfe: 0, // Würfe in diesem Zug (0 = noch nicht gewürfelt)
    zettel: [0, 1, 2, 3].map(() => Array(FELDER).fill(null)),
    zuege: 0,
    wurfSeq: 0, // zählt jeden Wurf (der Browser lässt die Würfel dann rollen)
    letzter: null, // { platz, art, feld?, punkte?, nr }
    fertig: false,
    sieger: null,
  };
}

const amZug = (z) => (z.fertig ? null : z.amZug);

function zug(z, platz, aktion, { random = Math.random } = {}) {
  if (z.fertig) return { ok: false, error: "Die Partie ist vorbei." };
  if (platz !== z.amZug) return { ok: false, error: "Du bist nicht dran." };
  const art = aktion?.art;
  if (art === "wuerfeln") {
    if (z.wuerfe >= 3) return { ok: false, error: "Drei Würfe sind um — trag das Ergebnis ein." };
    if (z.wuerfe > 0 && z.gehalten.every(Boolean)) return { ok: false, error: "Du hältst alle Würfel fest." };
    for (let i = 0; i < 5; i += 1) if (z.wuerfe === 0 || !z.gehalten[i]) z.wuerfel[i] = 1 + Math.floor(random() * 6);
    z.wuerfe += 1;
    z.wurfSeq += 1;
    z.zuege += 1;
    z.letzter = { platz, art, nr: z.zuege };
    return { ok: true };
  }
  if (art === "halten") {
    const i = aktion.wuerfel;
    if (!Number.isInteger(i) || i < 0 || i > 4) return { ok: false, error: "Diesen Würfel gibt es nicht." };
    if (z.wuerfe === 0) return { ok: false, error: "Erst würfeln." };
    if (z.wuerfe >= 3) return { ok: false, error: "Drei Würfe sind um — trag das Ergebnis ein." };
    z.gehalten[i] = !z.gehalten[i];
    z.zuege += 1;
    z.letzter = { platz, art, nr: z.zuege };
    return { ok: true };
  }
  if (art === "eintragen") {
    const f = aktion.feld;
    if (!Number.isInteger(f) || f < 0 || f >= FELDER) return { ok: false, error: "Dieses Feld gibt es nicht." };
    if (z.wuerfe === 0) return { ok: false, error: "Erst würfeln." };
    if (z.zettel[platz][f] !== null) return { ok: false, error: "Das Feld ist schon ausgefüllt." };
    const p = punkte(z.wuerfel, f);
    z.zettel[platz][f] = p;
    z.zuege += 1;
    z.letzter = { platz, art, feld: f, punkte: p, nr: z.zuege };
    z.wuerfe = 0;
    z.gehalten = [false, false, false, false, false];
    if (z.aktiv.every((a, k) => !a || z.zettel[k].every((x) => x !== null))) {
      z.fertig = true;
      const gesamt = z.zettel.map((zt, k) => (z.aktiv[k] ? summen(zt).gesamt : -1));
      const max = Math.max(...gesamt);
      const beste = gesamt.map((g, k) => (g === max ? k : -1)).filter((k) => k >= 0);
      z.sieger = beste.length === 1 ? beste[0] : null;
    } else z.amZug = ersterAktiver(z.aktiv, (platz + 1) % 4);
    return { ok: true };
  }
  return { ok: false, error: "Unbekannte Aktion." };
}

/** Wie gut ein Eintrag ist: Punkte gemessen am Schnitt des Felds (oben zählt der Weg zum Bonus mit). */
function wert(w, f, zettel) {
  const p = punkte(w, f);
  let v = p - SCHNITT[f] * 0.6;
  if (f < 6) {
    // drei gleiche oben halten den Bonus im Rennen
    v += (p - 3 * (f + 1)) * 0.35;
  }
  if (f === 12) v -= 4; // die Chance hebt man sich auf
  if (f === 11 && p === 0 && zettel.filter((x) => x === null).length > 4) v -= 6; // den Kniffel nicht früh streichen
  return v;
}

/** Bestes freies Feld für diese Würfel. */
function bestesFeld(w, zettel, roh = false) {
  let best = -1;
  let bestV = -Infinity;
  for (let f = 0; f < FELDER; f += 1) {
    if (zettel[f] !== null) continue;
    const v = roh ? punkte(w, f) : wert(w, f, zettel);
    if (v > bestV) {
      bestV = v;
      best = f;
    }
  }
  return { feld: best, wert: bestV };
}

/** Erwarteter Wert, wenn man die Würfel mit halten[i] behält und den Rest einmal neu würfelt. */
function erwartung(w, halten, zettel) {
  const frei = [];
  for (let i = 0; i < 5; i += 1) if (!halten[i]) frei.push(i);
  if (!frei.length) return bestesFeld(w, zettel).wert;
  const wurf = w.slice();
  let summe = 0;
  let n = 0;
  const geh = (k) => {
    if (k === frei.length) {
      summe += bestesFeld(wurf, zettel).wert;
      n += 1;
      return;
    }
    for (let a = 1; a <= 6; a += 1) {
      wurf[frei[k]] = a;
      geh(k + 1);
    }
  };
  geh(0);
  return summe / n;
}

/** Welche Würfel ein einfacher Spieler behält: die häufigste Augenzahl, oder eine angefangene Straße. */
function einfachHalten(w, zettel) {
  const zahl = [0, 0, 0, 0, 0, 0, 0];
  for (const x of w) zahl[x] += 1;
  const strasseFrei = zettel[9] === null || zettel[10] === null;
  const sorten = [1, 2, 3, 4, 5, 6].filter((a) => zahl[a] > 0);
  let lauf = [];
  let bestLauf = [];
  for (const a of sorten) {
    lauf = lauf.length && lauf[lauf.length - 1] === a - 1 ? [...lauf, a] : [a];
    if (lauf.length > bestLauf.length) bestLauf = lauf;
  }
  const max = Math.max(...zahl);
  if (strasseFrei && bestLauf.length >= 4 && max < 3) {
    const noch = new Set(bestLauf);
    return w.map((x) => noch.delete(x));
  }
  // häufigste Augenzahl (bei Gleichstand die höhere)
  let auge = 1;
  for (let a = 1; a <= 6; a += 1) if (zahl[a] >= zahl[auge]) auge = a;
  return w.map((x) => x === auge);
}

function botZug(z, platz, stufe, random = Math.random) {
  if (z.fertig || platz !== z.amZug) return null;
  const s = STUFEN.includes(stufe) ? stufe : "mittel";
  const zettel = z.zettel[platz];
  if (z.wuerfe === 0) return { art: "wuerfeln" };
  // was er behalten will
  let ziel = null;
  if (z.wuerfe < 3) {
    if (s === "schwer") {
      let bestV = -Infinity;
      for (let m = 0; m < 32; m += 1) {
        const halten = [0, 1, 2, 3, 4].map((i) => !!(m & (1 << i)));
        const v = erwartung(z.wuerfel, halten, zettel);
        if (v > bestV + 1e-9) {
          bestV = v;
          ziel = halten;
        }
      }
    } else {
      ziel = einfachHalten(z.wuerfel, zettel);
      // der leichte Bot gibt sich öfter früh zufrieden
      if (s === "leicht" && random() < 0.35) ziel = [true, true, true, true, true];
    }
    // alles behalten = zufrieden: eintragen
    if (!ziel.every(Boolean)) {
      for (let i = 0; i < 5; i += 1) if (z.gehalten[i] !== ziel[i]) return { art: "halten", wuerfel: i };
      return { art: "wuerfeln" };
    }
  }
  return { art: "eintragen", feld: bestesFeld(z.wuerfel, zettel, s === "leicht").feld };
}

const ende = (z) => (z.fertig ? { sieger: z.sieger } : null);

// Würfeln dauert im Browser am längsten; Halten geht schnell (der Bot hält sonst jeden Würfel im Sekundentakt fest)
const animMs = (z) => (z.letzter?.art === "wuerfeln" ? 1150 : z.letzter?.art === "halten" ? 80 : 700);

function sicht(z) {
  return {
    aktiv: z.aktiv.slice(),
    amZug: z.amZug,
    wuerfel: z.wuerfel.slice(),
    gehalten: z.gehalten.slice(),
    wuerfe: z.wuerfe,
    wurfSeq: z.wurfSeq,
    zettel: z.zettel.map((zt) => zt.slice()),
    summen: z.zettel.map(summen),
    // was die liegenden Würfel in jedem Feld brächten (nur nach einem Wurf)
    moeglich: z.wuerfe > 0 ? Array.from({ length: FELDER }, (_, f) => punkte(z.wuerfel, f)) : null,
    zuege: z.zuege,
    letzter: z.letzter,
    fertig: z.fertig,
    sieger: z.sieger,
  };
}

module.exports = { id: "kniffel", name: "Kniffel", plaetze: 4, minSpieler: 2, FELDER, BONUS, BONUS_AB, neu, amZug, zug, botZug, ende, sicht, animMs, punkte, summen };
