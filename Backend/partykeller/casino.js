// partykeller/casino.js — das Casino auf der VIP-Empore (Runde 59, 30.11.2026, Wünsche des Nutzers C1–C8): Jetons,
// Automatenreihe mit Jackpot, Pferderennen, Roulette, Glücksrad, Blackjack, Preisschalter mit Schulter-Tieren und der
// Tresor (GEHEIMNIS — nie ins Update-Log, nirgends erklärt).
//
// Jetons gibt es nur hier und nur für den Abend: 100 beim ersten Betreten (am Token der Person, nur im Arbeitsspeicher),
// weg, sobald man den Partykeller verlässt; wer bei 0 ist, bekommt nach drei Minuten 20 neue. Sie lassen sich nie
// gegen Kronkorken oder Geld kaufen oder eintauschen — so bleibt es ein Spiel und kein Glücksspiel um Geldwerte.
//
// Der Server entscheidet alles (Walzen, Zahl, Feld, Sieger, Karten) und schickt es an alle im Saal (pk:casino); die
// Browser spielen dieselben Abläufe aus Startzeit + Ergebnis ab. Maße und Regeln: Frontend pages/Partykeller/casino.js
// (gleich halten — __tests__/casino.test.js vergleicht).

// ── Lage (Frontend casino.js CASINO) ─────────────────────────────────────────────────────────
// Halle auf dem Flachdach der Spielhalle hinter den VIP-Räumen, Foyer im vorderen Zimmer des Anbaus (bis Runde 58 der
// Whirlpool). Innenmaße; boden = Höhe des Bodens (wie die Empore).
const CASINO = {
  halle: { x0: -37.8, x1: -26.5, z0: -13.8, z1: 2.85 },
  foyer: { x0: -26.3, x1: -20.3, z0: -1.2, z1: 2.85 },
  boden: 3.8,
};
/** Steht man im Casino (Foyer oder Halle)? e = Ebene (2 = Empore). */
function imCasino(x, z, e) {
  if (e !== 2 || !Number.isFinite(x) || !Number.isFinite(z)) return false;
  const H = CASINO.halle;
  const F = CASINO.foyer;
  if (x >= H.x0 - 0.1 && x <= H.x1 + 0.2 && z >= H.z0 - 0.1 && z <= H.z1 + 0.1) return true;
  return x >= F.x0 - 0.2 && x <= F.x1 + 0.1 && z >= F.z0 - 0.1 && z <= F.z1 + 0.1;
}

// ── C1 Jetons ──────────────────────────────────────────────────────────────────────────────────
const JETONS = { start: 100, pleiteMs: 3 * 60 * 1000, pleiteNeu: 20, max: 1_000_000 };
/** Einsätze, die man setzen kann (Knöpfe in der Oberfläche). */
const STUFEN = [1, 5, 10, 25, 100];
/** Höchstens so viele Einsätze je Person und Runde (Roulette, Glücksrad, Pferd). */
const EINSAETZE_MAX = 24;

// ── C2 Automaten (die drei aus dem alten Automatenraum und fünf neue; Frontend casino.js AUTOMATEN) ──────────────
// Reihe an der Wand zum Hof, Front nach −z; man spielt aus der Nähe (nah, gemessen von der Mitte des Gehäuses).
// Gewinne: zwei Gleiche = Einsatz zurück, drei Gleiche = 40, drei Siebener = JACKPOT (wächst mit jedem Zug um 1, steht
// über der Reihe). Im Schnitt gehen gut 80 % der Einsätze zurück.
const AUTOMATEN = {
  zeichen: 6,
  einsatz: 5,
  paar: 5,
  drei: 40,
  jackpotStart: 500,
  ms: 2800,
  nah: 2.6,
  orte: [-36.85, -35.8, -34.75, -33.7, -32.65, -31.6, -30.55, -29.5].map((x) => ({ x, z: 2.4 })),
};
/** Ergebnis eines Zugs: walzen [a, b, c] → { gewinn 0 | 1 | 2, jackpot } (Zeichen 0 = die Sieben). */
function automatErgebnis(walzen) {
  const gleiche = new Set(walzen).size;
  const gewinn = gleiche === 1 ? 2 : gleiche === 2 ? 1 : 0;
  return { gewinn, jackpot: gewinn === 2 && walzen[0] === 0 };
}

// ── C4 Roulette (europäisch) ─────────────────────────────────────────────────────────────────────
const ROTE = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
/** Felder zum Setzen: Farbe, gerade/ungerade, Hälften, Dutzende, jede Zahl ("z0" … "z36"). */
const ROULETTE_FELDER = ["rot", "schwarz", "gerade", "ungerade", "1-18", "19-36", "d1", "d2", "d3", ...Array.from({ length: 37 }, (_, i) => `z${i}`)];
/** Was ein Einsatz auf `feld` bei der Zahl `zahl` zurückbringt (Vielfaches des Einsatzes, Einsatz eingerechnet). */
function rouletteFaktor(feld, zahl) {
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

// ── C5 Glücksrad: 24 Felder, Reihenfolge rund ums Rad (Frontend casino.js RAD_FELDER) ──────────────────────────────
const RAD_FELDER = ["1", "2", "1", "5", "1", "2", "1", "10", "1", "2", "1", "5", "1", "★", "1", "2", "1", "5", "1", "2", "10", "5", "1", "20"];
/** Vielfaches des Einsatzes, das ein Feld bringt (Einsatz eingerechnet). */
// (Runde 60: die 2 zahlt 4-fach statt 3-fach — vorher brachte sie auf Dauer am wenigsten zurück)
const RAD_AUSZAHLUNG = { 1: 2, 2: 4, 5: 5, 10: 10, 20: 20, "★": 20 };

// ── C3 Pferderennen: sechs Pferde; je Runde werden die Chancen neu verteilt, Quote = 0,88 / Chance ───────────────
// (Runde 60, Nutzer 1.12.2026: „nur auf ein Pferd wetten“ — je Rennen EIN Pferd; ein neuer Tipp ersetzt den alten,
// dessen Jetons kommen zurück. Auf dasselbe Pferd darf man nachlegen.)
const PFERDE = 6;
const CHANCEN = [0.3, 0.22, 0.17, 0.13, 0.1, 0.08];
const quoteVon = (chance) => Math.round((0.88 / chance) * 10) / 10;

// ── Runden der Tischspiele (Frontend casino.js RUNDEN): setzen, dann läuft es, dann wird ausgezahlt ──────────────
// versatz: so viel später als das Casino beginnt die erste Runde (damit nicht alle drei zugleich enden)
const RUNDEN = {
  roulette: { zyklus: 45000, setzen: 30000, laufen: 10000, versatz: 0 },
  rad: { zyklus: 40000, setzen: 26000, laufen: 8000, versatz: 9000 },
  rennen: { zyklus: 60000, setzen: 30000, laufen: 18000, versatz: 17000 },
};
/** Nummer und Start der Runde, die zur Zeit t läuft (epoch = Start des Casinos im Saal). */
function rundeBei(spiel, epoch, t) {
  const R = RUNDEN[spiel];
  const nr = Math.max(0, Math.floor((t - epoch - R.versatz) / R.zyklus));
  return { nr, ab: epoch + R.versatz + nr * R.zyklus };
}

// ── C7 Blackjack (Frontend casino.js BJ) ──────────────────────────────────────────────────────────
// Tisch mit vier Plätzen; Dealer zieht bis 17 (steht auf jeder 17), Blackjack zahlt 3:2. Karten: 0 … 51 (Wert = n % 13:
// 0 = Ass, 1 … 9 = Zwei … Zehn, 10 Bube, 11 Dame, 12 König; Farbe = floor(n / 13)). Vier Kartenspiele im Schlitten.
const BJ = { plaetze: 4, setzenMs: 8000, zugMs: 20000, dealerMs: 900, endeMs: 5000, nah: 3.2, weg: 4.5, decks: 4, min: 1, max: 200 };
function handWert(karten) {
  let summe = 0;
  let asse = 0;
  for (const k of karten) {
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
const istBlackjack = (karten) => karten.length === 2 && handWert(karten) === 21;
/** So weit vom Hocker entfernt gilt man als aufgestanden. */
const BJ_AUFSTEHEN = 0.9;

// ── C6 Preisschalter: Tiere für die Schulter (Frontend teile.js TEILE.schulter + casino.js TIERE) ────────────────
// (Runde 60, Nutzer 1.12.2026: alles deutlich teurer als die 100 Jetons vom Eingang — man soll sie erspielen)
const TIERE = [
  { name: "Hamster", preis: 250 },
  { name: "Frosch", preis: 400 },
  { name: "Katze", preis: 600 },
  { name: "Papagei", preis: 900 },
  { name: "Mini-Drache", preis: 1500 },
];

// ── C8 Tresor (GEHEIMNIS) ──────────────────────────────────────────────────────────────────────────
// Der Code hängt am Saal (aus seinem Code errechnet, Frontend casino.js tresorCode — gleich halten); seine vier Ziffern
// stehen versteckt im Club. Richtiger Code: Der Tresor geht auf, alle im Casino bekommen `regen` Jetons; danach ist er
// `pauseMs` lang leer. Falsch: kurz gesperrt.
const TRESOR = { nah: 2.6, regen: 100, pauseMs: 30 * 60 * 1000, falschMs: 2500, offenMs: 12000 };
function tresorCode(saalCode) {
  let h = 2166136261;
  for (const c of `tresor:${String(saalCode || "")}`) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return String(h % 10000).padStart(4, "0");
}

/** So lange laufen die Runden weiter, wenn niemand mehr im Casino ist. */
const RUHE_MS = 5 * 60 * 1000;

/** Platz für Lage und Zahlen, die Server und Seite teilen (für den Test). */
// (Runde 60: Halle neu eingeteilt — Frontend casino.js ORTE erklärt die Lage)
const ORTE = {
  roulette: { x: -32.0, z: -2.0, nah: 4.2 },
  rad: { x: -37.75, z: -7.0, nah: 7 },
  rennen: { x: -32.2, z: -12.5, nah: 7 },
  bj: { x: -28.05, z: -7.2 },
  schalter: { x: -23.75, z: 1.6, nah: 2.8 },
  tresor: { x: -27.05, z: -3.0 },
};
// Hocker am Blackjack-Tisch (Frontend casino.js BJ_PLAETZE — gleich halten, der Test vergleicht): Der Tisch ist um
// BJ_DREH gedreht (Dealer mit dem Rücken zur rechten Wand), die Hocker stehen auf dem Bogen davor. Wer sich setzt,
// wird vom Server auf seinen Hocker gestellt (Runde 60, Nutzer: „bei Blackjack wirklich hinsetzen“).
const BJ_DREH = -Math.PI / 2;
const BJ_WINKEL = [30, 70, 110, 150];
const BJ_ABSTAND = 1.85;
const BJ_PLAETZE = BJ_WINKEL.map((g) => {
  const w = (g * Math.PI) / 180;
  const dx = Math.cos(w) * BJ_ABSTAND;
  const dz = Math.sin(w) * BJ_ABSTAND;
  const x = ORTE.bj.x + dx * Math.cos(BJ_DREH) + dz * Math.sin(BJ_DREH);
  const z = ORTE.bj.z - dx * Math.sin(BJ_DREH) + dz * Math.cos(BJ_DREH);
  return { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: Math.round(Math.atan2(ORTE.bj.x - x, ORTE.bj.z - z) * 100) / 100 };
});

/**
 * Das Casino eines Saals. o: { send(socketId, ev, daten), now(), random(), verbunden(room), hinweis(room, text),
 * lebt(room) → steht der Saal noch?, ortMelden(room, p) → die neue Stelle einer Person an alle anderen (keller.js) }
 */
function createCasino({ send, now, random, verbunden, hinweis, lebt, ortMelden = null }) {
  const an = (room, daten) => {
    for (const q of verbunden(room)) send(q.socketId, "pk:casino", daten);
  };
  const istIn = (p) => !!p.ort && imCasino(p.ort.x, p.ort.z, p.ort.e || 0);

  function zustand(room) {
    if (!room.casino) {
      room.casino = {
        epoch: null, // Start der Tischrunden (beim ersten Betreten des Casinos)
        jackpot: AUTOMATEN.jackpotStart,
        runden: { roulette: null, rad: null, rennen: null }, // je Spiel die laufende Runde
        timer: null,
        bj: { phase: "frei", bis: 0, dran: -1, plaetze: Array(BJ.plaetze).fill(null), dealer: [], verdeckt: true, schlitten: [], schritt: 0, timer: null },
        tresor: { leerBis: 0, offenAb: 0 },
      };
    }
    return room.casino;
  }

  // ── Jetons ──
  const jetonsAn = (p, plus = 0, grund = "") => send(p.socketId, "pk:casino", { art: "jetons", jetons: p.jetons, pleiteAb: p.pleiteAb || 0, plus, grund });
  function abziehen(p, n) {
    p.jetons -= n;
    if (p.jetons <= 0) {
      p.jetons = 0;
      p.pleiteAb = now();
    }
  }
  function gutschreiben(p, n) {
    if (!(n > 0)) return;
    p.jetons = Math.min(JETONS.max, (p.jetons || 0) + n);
    p.pleiteAb = 0;
  }

  /** Bei jeder neuen Stelle: wer das Casino zum ersten Mal betritt, bekommt Jetons; wer pleite ist, nach 3 min neue. */
  function ort(room, p) {
    if (!istIn(p)) {
      if (p.bjPlatz !== undefined && p.bjPlatz !== null) bjVerlassen(room, p);
      return;
    }
    const c = zustand(room);
    c.zuletzt = now();
    if (c.epoch === null) c.epoch = now();
    if (!c.timer) planen(room); // (ruhte er, weil lange niemand da war, läuft er wieder an)
    if (p.jetons === undefined) {
      p.jetons = JETONS.start;
      p.pleiteAb = 0;
      p.tiere = p.tiere || new Set();
      jetonsAn(p, JETONS.start, "willkommen");
      return;
    }
    if (p.jetons === 0 && p.pleiteAb && now() - p.pleiteAb >= JETONS.pleiteMs) {
      gutschreiben(p, JETONS.pleiteNeu);
      jetonsAn(p, JETONS.pleiteNeu, "pleite");
    }
    // (wer sitzt und sich mehr als einen Schritt vom Hocker entfernt, ist aufgestanden — der Browser meldet es auch
    // selbst; hier, falls die Meldung fehlt)
    // (in der ersten Sekunde nach dem Hinsetzen nicht: eine Laufmeldung von davor ist vielleicht noch unterwegs)
    if (Number.isInteger(p.bjPlatz) && now() - (p.bjSeit || 0) > 1000 && Math.hypot(p.ort.x - BJ_PLAETZE[p.bjPlatz].x, p.ort.z - BJ_PLAETZE[p.bjPlatz].z) > BJ_AUFSTEHEN) bjVerlassen(room, p);
  }

  // ── C2 Automaten ──
  /** Ein Zug (keller.js automat ruft hierher, nachdem Ort und Pause geprüft sind). → Antwort */
  function automat(room, p, nr) {
    const c = zustand(room);
    if (p.jetons === undefined) return { ok: false, error: "Hol dir erst Jetons — sie gibt es beim Betreten des Casinos." };
    if (p.jetons < AUTOMATEN.einsatz) return { ok: false, error: `Ein Zug kostet ${AUTOMATEN.einsatz} Jetons.` };
    abziehen(p, AUTOMATEN.einsatz);
    c.jackpot += 1;
    const walzen = [0, 1, 2].map(() => Math.floor(random() * AUTOMATEN.zeichen));
    const { gewinn, jackpot } = automatErgebnis(walzen);
    const plus = jackpot ? c.jackpot : gewinn === 2 ? AUTOMATEN.drei : gewinn === 1 ? AUTOMATEN.paar : 0;
    if (jackpot) c.jackpot = AUTOMATEN.jackpotStart;
    gutschreiben(p, plus);
    for (const q of verbunden(room)) send(q.socketId, "pk:automat", { id: p.id, nr, walzen, gewinn, jackpot, plus, topf: c.jackpot, ab: now() });
    jetonsAn(p, 0);
    // (die Jetons zeigt der Browser erst, wenn die Walzen stehen — plus steht im pk:automat)
    // (die Meldung an den ganzen Club zeigt jeder Browser, wenn die Walzen stehen — Keller.jsx pk:automat)
    return { ok: true, plus, jetons: p.jetons };
  }

  // ── Runden: Roulette, Glücksrad, Pferderennen ──
  function neueRunde(spiel, nr, ab) {
    const r = { nr, ab, einsaetze: [], ergebnis: null, ausgezahlt: false, gewinne: null };
    if (spiel === "rennen") {
      // Chancen neu verteilen: wer heute Favorit ist, entscheidet der Zufall
      const ch = [...CHANCEN];
      for (let i = ch.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [ch[i], ch[j]] = [ch[j], ch[i]];
      }
      r.chancen = ch;
      r.quoten = ch.map(quoteVon);
    }
    return r;
  }
  function runde(room, spiel, t = now()) {
    const c = zustand(room);
    if (c.epoch === null) return null;
    const { nr, ab } = rundeBei(spiel, c.epoch, t);
    if (t < c.epoch + RUNDEN[spiel].versatz) return null;
    if (!c.runden[spiel] || c.runden[spiel].nr !== nr) {
      const alt = c.runden[spiel];
      if (alt && !alt.ausgezahlt) auszahlen(room, spiel, alt); // (falls ein Zeitgeber verschluckt wurde)
      c.runden[spiel] = neueRunde(spiel, nr, ab);
      an(room, { art: "runde", spiel, runde: rundeSicht(c.runden[spiel]) });
    }
    return c.runden[spiel];
  }
  const rundeSicht = (r) => (r ? { nr: r.nr, ab: r.ab, einsaetze: r.einsaetze.map((e) => ({ id: e.id, feld: e.feld, jetons: e.jetons })), ergebnis: r.ergebnis, gewinne: r.gewinne, quoten: r.quoten || null } : null);

  function ziehen(room, spiel, r) {
    if (r.ergebnis !== null) return;
    if (spiel === "roulette") r.ergebnis = { zahl: Math.floor(random() * 37) };
    else if (spiel === "rad") r.ergebnis = { feld: Math.floor(random() * RAD_FELDER.length) };
    else {
      let w = random();
      let sieger = PFERDE - 1;
      for (let i = 0; i < PFERDE; i += 1) {
        w -= r.chancen[i];
        if (w < 0) {
          sieger = i;
          break;
        }
      }
      r.ergebnis = { sieger, seed: Math.floor(random() * 1e9) };
    }
    an(room, { art: "runde", spiel, runde: rundeSicht(r) });
  }
  function faktor(spiel, r, feld) {
    if (spiel === "roulette") return rouletteFaktor(feld, r.ergebnis.zahl);
    if (spiel === "rad") return RAD_FELDER[r.ergebnis.feld] === feld ? RAD_AUSZAHLUNG[feld] : 0;
    return Number(feld) === r.ergebnis.sieger ? r.quoten[r.ergebnis.sieger] : 0;
  }
  function auszahlen(room, spiel, r) {
    if (r.ausgezahlt) return;
    if (r.ergebnis === null) ziehen(room, spiel, r);
    r.ausgezahlt = true;
    const je = new Map();
    for (const e of r.einsaetze) {
      const plus = Math.floor(e.jetons * faktor(spiel, r, e.feld));
      if (plus > 0) je.set(e.id, (je.get(e.id) || 0) + plus);
    }
    r.gewinne = [...je.entries()].map(([id, plus]) => ({ id, plus }));
    for (const [id, plus] of je) {
      const p = room.leute.find((q) => q.id === id);
      if (!p) continue;
      gutschreiben(p, plus);
      if (p.connected) jetonsAn(p, plus, spiel);
    }
    an(room, { art: "runde", spiel, runde: rundeSicht(r) });
  }

  /** Einsatz auf ein Feld (Roulette: ROULETTE_FELDER; Glücksrad: "1" … "★"; Pferd: "0" … "5"). */
  function setzen(room, p, daten) {
    const spiel = daten.spiel;
    if (!RUNDEN[spiel]) return { ok: false, error: "Dieses Spiel gibt es nicht." };
    if (!istIn(p) || p.jetons === undefined) return { ok: false, error: "Das geht nur im Casino." };
    const o = ORTE[spiel];
    if (Math.hypot(p.ort.x - o.x, p.ort.z - o.z) > o.nah + 0.6) return { ok: false, error: "Geh näher heran." };
    const feld = String(daten.feld ?? "");
    const gueltig = spiel === "roulette" ? ROULETTE_FELDER.includes(feld) : spiel === "rad" ? Object.hasOwn(RAD_AUSZAHLUNG, feld) : /^[0-5]$/.test(feld);
    if (!gueltig) return { ok: false, error: "Auf dieses Feld kann man nicht setzen." };
    const jetons = Number(daten.jetons);
    if (!STUFEN.includes(jetons)) return { ok: false, error: "Ungültiger Einsatz." };
    const t = now();
    const r = runde(room, spiel, t);
    if (!r || t >= r.ab + RUNDEN[spiel].setzen) return { ok: false, error: "Nichts geht mehr — warte auf die nächste Runde." };
    let meine = r.einsaetze.filter((e) => e.id === p.id);
    // Pferderennen: je Rennen ein Pferd — ein neuer Tipp ersetzt den alten (dessen Jetons kommen zurück, bevor
    // geprüft wird, ob es für den neuen reicht)
    const alte = spiel === "rennen" ? meine.filter((e) => e.feld !== feld) : [];
    const zurueck = alte.reduce((n, e) => n + e.jetons, 0);
    if (p.jetons + zurueck < jetons) return { ok: false, error: "Dafür reichen deine Jetons nicht." };
    if (alte.length) {
      r.einsaetze = r.einsaetze.filter((e) => !alte.includes(e));
      gutschreiben(p, zurueck);
      meine = meine.filter((e) => !alte.includes(e));
    }
    if (meine.length >= EINSAETZE_MAX) return { ok: false, error: "Mehr Einsätze gehen in dieser Runde nicht." };
    abziehen(p, jetons);
    const gleich = meine.find((e) => e.feld === feld);
    if (gleich) gleich.jetons += jetons;
    else r.einsaetze.push({ id: p.id, feld, jetons });
    // (wurde ein Tipp ersetzt, geht die ganze Runde hinaus — ein einzelner Einsatz könnte den alten nicht wegnehmen)
    if (alte.length) an(room, { art: "runde", spiel, runde: rundeSicht(r) });
    else an(room, { art: "einsatz", spiel, nr: r.nr, id: p.id, feld, jetons: gleich ? gleich.jetons : jetons });
    jetonsAn(p, 0);
    return { ok: true, jetons: p.jetons, ersetzt: alte.length > 0 };
  }

  /** Den nächsten Zeitpunkt (Ergebnis oder Auszahlung) eines Spiels planen; alle drei teilen einen Zeitgeber. */
  function planen(room) {
    const c = zustand(room);
    if (c.timer) clearTimeout(c.timer);
    c.timer = null;
    if (!lebt(room) || c.epoch === null) return;
    const t = now();
    // fünf Minuten niemand im Casino: Zeitgeber ruht (die nächste Runde rechnet runde() nach, sobald wieder jemand kommt)
    if (t - (c.zuletzt || 0) > RUHE_MS) return;
    let naechst = Infinity;
    for (const spiel of Object.keys(RUNDEN)) {
      const R = RUNDEN[spiel];
      const start = c.epoch + R.versatz;
      if (t < start) {
        naechst = Math.min(naechst, start);
        continue;
      }
      const r = runde(room, spiel, t);
      const zieh = r.ab + R.setzen;
      const zahl = zieh + R.laufen;
      if (r.ergebnis === null && t >= zieh) ziehen(room, spiel, r);
      if (!r.ausgezahlt && t >= zahl) auszahlen(room, spiel, r);
      for (const k of [zieh, zahl, r.ab + R.zyklus]) if (k > t) naechst = Math.min(naechst, k);
    }
    if (naechst === Infinity) return;
    c.timer = setTimeout(() => planen(room), Math.max(20, naechst - t + 5));
    c.timer.unref?.();
  }

  // ── C7 Blackjack ──
  const bjSicht = (b) => ({
    phase: b.phase,
    bis: b.bis,
    dran: b.dran,
    schritt: b.schritt,
    plaetze: b.plaetze.map((s) => (s ? { id: s.id, einsatz: s.einsatz, karten: [...s.karten], fertig: s.fertig, ergebnis: s.ergebnis, plus: s.plus } : null)),
    // (die verdeckte Karte des Dealers geht erst hinaus, wenn er sie umdreht)
    dealer: b.dealer.map((k, i) => (i === 1 && b.verdeckt ? null : k)),
  });
  function bjSenden(room) {
    const b = zustand(room).bj;
    b.schritt += 1;
    an(room, { art: "bj", bj: bjSicht(b) });
  }
  function karte(b) {
    if (b.schlitten.length < 30) {
      b.schlitten = [];
      for (let d = 0; d < BJ.decks; d += 1) for (let k = 0; k < 52; k += 1) b.schlitten.push(k);
      for (let i = b.schlitten.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [b.schlitten[i], b.schlitten[j]] = [b.schlitten[j], b.schlitten[i]];
      }
    }
    return b.schlitten.pop();
  }
  function bjTimer(room, ms, fn) {
    const b = zustand(room).bj;
    if (b.timer) clearTimeout(b.timer);
    b.timer = setTimeout(() => {
      b.timer = null;
      if (lebt(room)) fn();
    }, ms);
    b.timer.unref?.();
  }
  /** Der Nächste ist dran — oder der Dealer, wenn alle fertig sind. */
  function bjWeiter(room) {
    const b = zustand(room).bj;
    const i = b.plaetze.findIndex((s) => s && s.einsatz > 0 && !s.fertig);
    if (i < 0) return bjDealer(room);
    b.phase = "spielen";
    b.dran = i;
    b.bis = now() + BJ.zugMs;
    bjSenden(room);
    const schritt = b.schritt;
    bjTimer(room, BJ.zugMs, () => {
      if (b.schritt !== schritt || b.dran !== i || !b.plaetze[i]) return;
      b.plaetze[i].fertig = true; // (Zeit um: steht)
      bjWeiter(room);
    });
  }
  function bjAusgeben(room) {
    const b = zustand(room).bj;
    b.dealer = [];
    b.verdeckt = true;
    for (const s of b.plaetze) if (s) Object.assign(s, { karten: [], fertig: !(s.einsatz > 0), ergebnis: null, plus: 0 });
    const mit = b.plaetze.filter((s) => s && s.einsatz > 0);
    if (!mit.length) {
      b.phase = "frei";
      bjSenden(room);
      return;
    }
    for (let runde = 0; runde < 2; runde += 1) {
      for (const s of mit) s.karten.push(karte(b));
      b.dealer.push(karte(b));
    }
    for (const s of mit) if (istBlackjack(s.karten)) s.fertig = true;
    // Hat der Dealer selbst Blackjack, ist die Runde sofort vorbei (er schaut nach, wenn er Ass oder Zehn zeigt)
    if (istBlackjack(b.dealer)) return bjEnde(room);
    bjWeiter(room);
  }
  function bjDealer(room) {
    const b = zustand(room).bj;
    b.phase = "dealer";
    b.dran = -1;
    b.verdeckt = false;
    const offen = b.plaetze.some((s) => s && s.einsatz > 0 && handWert(s.karten) <= 21 && !istBlackjack(s.karten));
    bjSenden(room);
    const zieh = () => {
      if (offen && handWert(b.dealer) < 17) {
        b.dealer.push(karte(b));
        bjSenden(room);
        bjTimer(room, BJ.dealerMs, zieh);
      } else bjTimer(room, BJ.dealerMs, () => bjEnde(room));
    };
    bjTimer(room, BJ.dealerMs, zieh);
  }
  function bjEnde(room) {
    const b = zustand(room).bj;
    b.verdeckt = false;
    b.phase = "ende";
    b.dran = -1;
    const d = handWert(b.dealer);
    const dBj = istBlackjack(b.dealer);
    for (const s of b.plaetze) {
      if (!s || !(s.einsatz > 0)) continue;
      const w = handWert(s.karten);
      const bj = istBlackjack(s.karten);
      let plus = 0;
      if (w > 21) s.ergebnis = "drueber";
      else if (bj && !dBj) {
        s.ergebnis = "blackjack";
        plus = Math.floor(s.einsatz * 2.5);
      } else if (dBj && !bj) s.ergebnis = "verloren";
      else if (d > 21 || w > d) {
        s.ergebnis = "gewonnen";
        plus = s.einsatz * 2;
      } else if (w === d) {
        s.ergebnis = "unentschieden";
        plus = s.einsatz;
      } else s.ergebnis = "verloren";
      s.plus = plus;
      const p = room.leute.find((q) => q.id === s.id);
      if (p && plus) {
        gutschreiben(p, plus);
        if (p.connected) jetonsAn(p, plus, "bj");
      }
    }
    b.bis = now() + BJ.endeMs;
    bjSenden(room);
    bjTimer(room, BJ.endeMs, () => {
      for (let i = 0; i < b.plaetze.length; i += 1) {
        const s = b.plaetze[i];
        if (!s) continue;
        const p = room.leute.find((q) => q.id === s.id);
        b.plaetze[i] = p && p.connected && p.bjPlatz === i ? { id: s.id, einsatz: 0, karten: [], fertig: true, ergebnis: null, plus: 0 } : null;
      }
      b.dealer = [];
      b.verdeckt = true;
      b.phase = "frei";
      b.dran = -1;
      bjSenden(room);
    });
  }
  function bjVerlassen(room, p) {
    const b = zustand(room).bj;
    const i = p.bjPlatz;
    p.bjPlatz = null;
    if (!Number.isInteger(i) || !b.plaetze[i] || b.plaetze[i].id !== p.id) return;
    const s = b.plaetze[i];
    if ((b.phase === "frei" || b.phase === "setzen") && s.einsatz > 0) {
      // (noch nicht ausgeteilt: Einsatz zurück)
      gutschreiben(p, s.einsatz);
      if (p.connected) jetonsAn(p, s.einsatz, "zurueck");
    }
    if (b.phase === "spielen" || b.phase === "dealer") {
      // mitten im Spiel: die Hand bleibt liegen und steht (sie wird ausgewertet, die Jetons kommen trotzdem an)
      s.fertig = true;
      if (b.dran === i) bjWeiter(room);
      else bjSenden(room);
      return;
    }
    b.plaetze[i] = null;
    if (b.phase === "setzen" && !b.plaetze.some((q) => q && q.einsatz > 0)) {
      b.phase = "frei";
      if (b.timer) clearTimeout(b.timer);
      b.timer = null;
    }
    bjSenden(room);
  }
  function blackjack(room, p, daten) {
    const b = zustand(room).bj;
    const was = daten.was;
    if (was === "aufstehen") {
      bjVerlassen(room, p);
      return { ok: true };
    }
    if (!istIn(p) || p.jetons === undefined) return { ok: false, error: "Das geht nur im Casino." };
    if (was === "sitzen") {
      if (Math.hypot(p.ort.x - ORTE.bj.x, p.ort.z - ORTE.bj.z) > BJ.nah) return { ok: false, error: "Geh an den Blackjack-Tisch." };
      if (Number.isInteger(p.bjPlatz) && b.plaetze[p.bjPlatz]?.id === p.id) return { ok: true, platz: p.bjPlatz };
      const wunsch = Number(daten.platz);
      // ohne Wunsch: der nächste freie Hocker (von dort, wo man steht)
      let i = Number.isInteger(wunsch) && wunsch >= 0 && wunsch < BJ.plaetze && !b.plaetze[wunsch] ? wunsch : -1;
      if (i < 0) {
        let nah = Infinity;
        BJ_PLAETZE.forEach((h, k) => {
          const d = Math.hypot(p.ort.x - h.x, p.ort.z - h.z);
          if (!b.plaetze[k] && d < nah) {
            nah = d;
            i = k;
          }
        });
      }
      if (i < 0) return { ok: false, error: "Am Tisch ist kein Platz frei." };
      b.plaetze[i] = { id: p.id, einsatz: 0, karten: [], fertig: true, ergebnis: null, plus: 0 };
      p.bjPlatz = i;
      p.bjSeit = now();
      // wirklich hinsetzen (Runde 60): auf den Hocker, Blick zum Tisch — und allen sagen, wo man jetzt ist (der
      // Saalstand allein verliert bei den anderen gegen die letzte Laufmeldung)
      p.ort = { ...p.ort, x: BJ_PLAETZE[i].x, z: BJ_PLAETZE[i].z, r: BJ_PLAETZE[i].r };
      p.haltung = null;
      p.tanz = null;
      ortMelden?.(room, p);
      bjSenden(room);
      return { ok: true, platz: i, ort: BJ_PLAETZE[i] };
    }
    const i = p.bjPlatz;
    const s = Number.isInteger(i) ? b.plaetze[i] : null;
    if (!s || s.id !== p.id) return { ok: false, error: "Setz dich erst an den Tisch." };
    if (was === "setzen") {
      if (b.phase !== "frei" && b.phase !== "setzen") return { ok: false, error: "Warte auf die nächste Runde." };
      const n = Number(daten.jetons);
      if (!STUFEN.includes(n)) return { ok: false, error: "Ungültiger Einsatz." };
      if (s.einsatz + n > BJ.max) return { ok: false, error: `Höchstens ${BJ.max} Jetons je Hand.` };
      if (p.jetons < n) return { ok: false, error: "Dafür reichen deine Jetons nicht." };
      abziehen(p, n);
      s.einsatz += n;
      jetonsAn(p, 0);
      if (b.phase === "frei") {
        b.phase = "setzen";
        b.bis = now() + BJ.setzenMs;
        bjTimer(room, BJ.setzenMs, () => bjAusgeben(room));
      }
      bjSenden(room);
      return { ok: true, jetons: p.jetons };
    }
    if (was === "karte" || was === "stehen") {
      if (b.phase !== "spielen" || b.dran !== i) return { ok: false, error: "Du bist nicht dran." };
      if (was === "karte") {
        s.karten.push(karte(b));
        if (handWert(s.karten) >= 21) s.fertig = true;
      } else s.fertig = true;
      if (s.fertig) bjWeiter(room);
      else {
        b.bis = now() + BJ.zugMs;
        bjSenden(room);
        const schritt = b.schritt;
        bjTimer(room, BJ.zugMs, () => {
          if (b.schritt !== schritt || b.dran !== i || !b.plaetze[i]) return;
          b.plaetze[i].fertig = true;
          bjWeiter(room);
        });
      }
      return { ok: true };
    }
    return { ok: false, error: "Unbekannte Aktion." };
  }

  // ── C6 Preisschalter ──
  function tier(room, p, daten) {
    if (!istIn(p) || p.jetons === undefined) return { ok: false, error: "Das geht nur im Casino." };
    if (Math.hypot(p.ort.x - ORTE.schalter.x, p.ort.z - ORTE.schalter.z) > ORTE.schalter.nah + 0.6) return { ok: false, error: "Geh an den Preisschalter." };
    const nr = Number(daten.nr);
    const t = TIERE[nr - 1];
    if (!t) return { ok: false, error: "Dieses Tier gibt es nicht." };
    p.tiere = p.tiere || new Set();
    if (p.tiere.has(nr)) return { ok: true, hat: true, tiere: [...p.tiere] };
    if (p.jetons < t.preis) return { ok: false, error: `${t.name}: ${t.preis} Jetons — dafür reichen deine nicht.` };
    abziehen(p, t.preis);
    p.tiere.add(nr);
    jetonsAn(p, 0);
    return { ok: true, tiere: [...p.tiere], jetons: p.jetons };
  }

  // ── C8 Tresor (GEHEIMNIS) ──
  function tresor(room, p, daten) {
    const c = zustand(room);
    if (!istIn(p) || p.jetons === undefined) return { ok: false };
    if (Math.hypot(p.ort.x - ORTE.tresor.x, p.ort.z - ORTE.tresor.z) > TRESOR.nah + 0.6) return { ok: false };
    const t = now();
    if (t < (p.tresorAb || 0)) return { ok: true, falsch: true };
    if (String(daten.code || "") !== tresorCode(room.code)) {
      p.tresorAb = t + TRESOR.falschMs;
      return { ok: true, falsch: true };
    }
    if (t < c.tresor.leerBis) {
      an(room, { art: "tresor", ab: t, leer: true });
      return { ok: true, leer: true };
    }
    c.tresor.leerBis = t + TRESOR.pauseMs;
    c.tresor.offenAb = t;
    for (const q of room.leute) {
      if (!istIn(q) || q.jetons === undefined) continue;
      gutschreiben(q, TRESOR.regen);
      if (q.connected) jetonsAn(q, TRESOR.regen, "tresor");
    }
    an(room, { art: "tresor", ab: t, von: p.id });
    return { ok: true, auf: true };
  }

  /** pk:casino vom Browser: { art: setzen | bj | tier | tresor, … } */
  function aktion(room, p, daten = {}) {
    if (daten.art === "setzen") return setzen(room, p, daten);
    if (daten.art === "bj") return blackjack(room, p, daten);
    if (daten.art === "tier") return tier(room, p, daten);
    if (daten.art === "tresor") return tresor(room, p, daten);
    return { ok: false, error: "Unbekannte Aktion." };
  }

  /** Was eine Person beim Betreten oder mit dem Saalstand erfährt. */
  function sicht(room, p) {
    const c = room.casino;
    return {
      jetons: p.jetons === undefined ? null : p.jetons,
      pleiteAb: p.pleiteAb || 0,
      tiere: [...(p.tiere || [])],
      jackpot: c ? c.jackpot : AUTOMATEN.jackpotStart,
      epoch: c ? c.epoch : null,
      runden: c ? { roulette: rundeSicht(c.runden.roulette), rad: rundeSicht(c.runden.rad), rennen: rundeSicht(c.runden.rennen) } : null,
      bj: c ? bjSicht(c.bj) : null,
      tresorAb: c ? c.tresor.offenAb : 0,
    };
  }

  /** Jemand verlässt den Saal: vom Blackjack-Tisch (die Jetons sind mit ihm weg). */
  function verlassen(room, p) {
    if (Number.isInteger(p.bjPlatz)) bjVerlassen(room, p);
  }
  /** Der Saal schließt: Zeitgeber anhalten. */
  function stoppe(room) {
    const c = room.casino;
    if (!c) return;
    if (c.timer) clearTimeout(c.timer);
    if (c.bj.timer) clearTimeout(c.bj.timer);
    c.timer = null;
    c.bj.timer = null;
  }
  /** Teile, die nur trägt, wer das Tier gekauft hat (am Preisschalter, nur für den Abend). */
  function teilePruefen(p, teile) {
    if (teile.schulter && !p.tiere?.has(teile.schulter)) teile.schulter = 0;
    return teile;
  }

  return { ort, automat, aktion, sicht, verlassen, stoppe, teilePruefen, _planen: planen, _runde: runde };
}

module.exports = { createCasino, CASINO, imCasino, JETONS, STUFEN, EINSAETZE_MAX, AUTOMATEN, automatErgebnis, ROTE, ROULETTE_FELDER, rouletteFaktor, RAD_FELDER, RAD_AUSZAHLUNG, PFERDE, CHANCEN, quoteVon, RUNDEN, rundeBei, BJ, BJ_PLAETZE, BJ_AUFSTEHEN, handWert, istBlackjack, TIERE, TRESOR, tresorCode, ORTE };
