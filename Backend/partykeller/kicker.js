// partykeller/kicker.js — der Kicker im Spaßraum (Runde 38): Regeln und Physik, rein (ohne Netz und Zeitgeber).
//
// Zwei Leute stehen an den kurzen Seiten. Jeder führt alle vier Stangen seiner Mannschaft auf einmal: Die Maus schiebt
// sie quer über den Tisch (der Browser schickt, wohin — c von −1 bis 1; jede Stange reicht dabei so weit, wie ihre
// Figuren Platz haben), Klick oder Leertaste schießt (die Figuren schwingen durch; liegt der Ball dabei vor einer
// eigenen Figur, fliegt er Richtung gegnerisches Tor). Steht nur einer am Tisch, spielt der Automat die andere Seite.
// Der Server rechnet Ball, Banden, Figuren und Tore — keller.js ruft schritt() dreißigmal je Sekunde.
//
// Maße in Metern, Tischmitte = (0, 0), x längs (Seite 0 verteidigt das Tor bei −x), y quer.
// (Frontend: pages/Partykeller/spassSpiele.js KICKER_TISCH und KICKER_STANGEN gleich halten.)

const TISCH = { l: 2.4, b: 1.36, tor: 0.44, ball: 0.05, fuss: 0.032 };
/** Stangen von Tor 0 nach Tor 1: Torwart, Abwehr, gegnerischer Sturm, Mitte, gegnerische Mitte, Sturm, … */
const STANGEN = [
  { x: -1.05, seite: 0, n: 1, abstand: 0 },
  { x: -0.75, seite: 0, n: 2, abstand: 0.36 },
  { x: -0.45, seite: 1, n: 3, abstand: 0.36 },
  { x: -0.15, seite: 0, n: 5, abstand: 0.24 },
  { x: 0.15, seite: 1, n: 5, abstand: 0.24 },
  { x: 0.45, seite: 0, n: 3, abstand: 0.36 },
  { x: 0.75, seite: 1, n: 2, abstand: 0.36 },
  { x: 1.05, seite: 1, n: 1, abstand: 0 },
];
/** So weit lässt sich jede Stange zur Seite schieben (Torwart nur vor dem Tor). */
const WEG = STANGEN.map((s) => Math.min(s.n === 1 ? 0.3 : 9, TISCH.b / 2 - ((s.n - 1) / 2) * s.abstand - TISCH.fuss - 0.012));
const ZIEL = 5;
const STANGE_MAX = 4; // c je Sekunde (einmal ganz hinüber in einer halben Sekunde)
const BOT_STANGE_MAX = 2.6; // der Automat ist etwas langsamer als eine Hand an der Maus
const SCHUSS = 4.6; // m/s
const SCHUSS_MS = 220; // so lange schwingen die Figuren
const TREFF_MS = 150; // in dieser Zeit nach dem Klick trifft ein Fuß den Ball
const REICHWEITE = { x: 0.12, y: TISCH.fuss + TISCH.ball - 0.004 };
const PRALL_BANDE = 0.78;
const PRALL_FIGUR = 0.45;
const ROLLEN = 0.42; // je Sekunde verliert der Ball diesen Anteil
const TEILSCHRITTE = 8;
const TOR_PAUSE_MS = 1400;
const ENDE_PAUSE_MS = 6000;
const TOT_MS = 2200; // so lange darf der Ball unerreichbar liegen, dann wird er angestoßen

/** Querlage der Figuren einer Stange bei Stellung c. */
function figurenY(i, c) {
  const s = STANGEN[i];
  const aus = [];
  for (let k = 0; k < s.n; k += 1) aus.push((k - (s.n - 1) / 2) * s.abstand + c * WEG[i]);
  return aus;
}

function neu() {
  return { spieler: [null, null], namen: ["", ""], bot: null, tore: [0, 0], ball: { x: 0, y: 0, vx: 0, vy: 0 }, c: [0, 0], ziel: [0, 0], schussAb: [-1e9, -1e9], getroffen: [new Set(), new Set()], phase: "leer", sieger: null, pauseBis: 0, totSeit: 0, nr: 0, botNaechster: 0, botZiel: 0, botSchussAb: 0 };
}

/** Ball einwerfen: an der Seitenbande auf Höhe der Mitte, rollt hinein (Seite wechselt). */
function einwurf(k, jetzt, random) {
  const v = k.nr % 2 ? 1 : -1;
  k.ball = { x: (random() - 0.5) * 0.1, y: v * (TISCH.b / 2 - TISCH.ball - 0.02), vx: (random() - 0.5) * 0.5, vy: -v * (1.1 + random() * 0.5) };
  k.totSeit = jetzt;
}
function neuesSpiel(k, jetzt, random) {
  k.tore = [0, 0];
  k.sieger = null;
  k.c = [0, 0];
  k.ziel = [0, 0];
  const menschen = (k.spieler[0] !== null) + (k.spieler[1] !== null);
  k.bot = menschen === 1 ? (k.spieler[0] === null ? 0 : 1) : null;
  k.phase = menschen ? "spiel" : "leer";
  k.nr += 1;
  einwurf(k, jetzt, random);
}

/** Jemand stellt sich an eine Seite (0 oder 1). → false, wenn sie besetzt ist. */
function setze(k, seite, id, name, jetzt, random) {
  if (seite !== 0 && seite !== 1) return false;
  if (k.spieler[seite] !== null && k.spieler[seite] !== id) return false;
  if (k.spieler[1 - seite] === id) k.spieler[1 - seite] = null;
  if (k.spieler[seite] === id) return true;
  k.spieler[seite] = id;
  k.namen[seite] = name;
  neuesSpiel(k, jetzt, random);
  return true;
}
/** Jemand geht vom Tisch. → true, wenn er dran war. */
function verlasse(k, id, jetzt, random) {
  const seite = k.spieler.indexOf(id);
  if (seite < 0) return false;
  k.spieler[seite] = null;
  k.namen[seite] = "";
  neuesSpiel(k, jetzt, random);
  return true;
}
/** Wohin die Stangen einer Seite sollen (−1 … 1). */
function zug(k, seite, c) {
  if (!Number.isFinite(c) || (seite !== 0 && seite !== 1)) return;
  k.ziel[seite] = Math.max(-1, Math.min(1, c));
}
/** Schießen (die Figuren schwingen durch). Höchstens alle SCHUSS_MS. */
function schuss(k, seite, jetzt) {
  if ((seite !== 0 && seite !== 1) || jetzt - k.schussAb[seite] < SCHUSS_MS) return false;
  k.schussAb[seite] = jetzt;
  k.getroffen[seite] = new Set();
  return true;
}

/** Der Automat: stellt die Stange vor dem Ball auf seine Bahn und schießt, wenn er davor liegt. */
function botDenkt(k, jetzt, random) {
  const s = k.bot;
  if (s === null) return;
  const b = k.ball;
  if (jetzt >= k.botNaechster) {
    k.botNaechster = jetzt + 150; // reagiert etwa siebenmal je Sekunde
    // die eigene Stange, die der Ball als Nächstes erreicht (oder auf der er gerade liegt)
    const richtung = Math.sign(b.vx) || (s === 0 ? -1 : 1);
    let best = -1;
    let bestD = Infinity;
    STANGEN.forEach((st, i) => {
      if (st.seite !== s) return;
      const d = (st.x - b.x) * richtung;
      const dd = d >= -0.06 ? d : 5 - d; // vor dem Ball zuerst
      if (dd < bestD) {
        bestD = dd;
        best = i;
      }
    });
    const st = STANGEN[best];
    const zeit = Math.abs(b.vx) > 0.15 ? Math.max(0, (st.x - b.x) / b.vx) : 0;
    let y = b.y + b.vy * Math.min(0.6, zeit);
    y = Math.max(-TISCH.b / 2, Math.min(TISCH.b / 2, y)) + (random() - 0.5) * 0.1;
    // die Figur dieser Stange, die am nächsten liegt, auf y stellen
    let c = k.c[s];
    let nah = Infinity;
    figurenY(best, 0).forEach((fy) => {
      const cc = (y - fy) / WEG[best];
      if (Math.abs(cc) <= 1.05 && Math.abs(cc - k.c[s]) < nah) {
        nah = Math.abs(cc - k.c[s]);
        c = cc;
      }
    });
    k.botZiel = Math.max(-1, Math.min(1, c));
  }
  k.ziel[s] = k.botZiel;
  // schießen, wenn der Ball vor einer eigenen Figur liegt (mit kurzer Reaktionszeit)
  if (jetzt - k.botSchussAb > 420 && vorFuss(k, s)) {
    k.botSchussAb = jetzt;
    schuss(k, s, jetzt);
  }
}
/** Liegt der Ball vor einem Fuß dieser Seite? → { i, fy } oder null */
function vorFuss(k, seite) {
  const b = k.ball;
  for (let i = 0; i < STANGEN.length; i += 1) {
    if (STANGEN[i].seite !== seite || Math.abs(b.x - STANGEN[i].x) > REICHWEITE.x) continue;
    for (const fy of figurenY(i, k.c[seite])) if (Math.abs(b.y - fy) < REICHWEITE.y) return { i, fy };
  }
  return null;
}

/**
 * Einen Zeitschritt rechnen (dt in Sekunden, jetzt in ms). → Liste dessen, was geschah (für Klang und Anzeige):
 * "bande", "figur", "schuss0"/"schuss1" (wer getroffen hat), "tor0"/"tor1" (Seite, die das Tor geschossen hat), "sieg".
 */
function schritt(k, dt, jetzt, random) {
  const was = [];
  if (k.phase === "leer") return was;
  if (k.phase === "ende") {
    if (jetzt >= k.pauseBis) neuesSpiel(k, jetzt, random);
    return was;
  }
  if (k.phase === "tor") {
    if (jetzt < k.pauseBis) return was;
    k.phase = "spiel";
    einwurf(k, jetzt, random);
  }
  if (!(dt > 0)) return was;
  botDenkt(k, jetzt, random);
  const h = dt / TEILSCHRITTE;
  const b = k.ball;
  const R = TISCH.ball;
  for (let n = 0; n < TEILSCHRITTE; n += 1) {
    // Stangen fahren zu ihrem Ziel (begrenztes Tempo); ihre Geschwindigkeit schiebt den Ball mit
    const vc = [0, 1].map((s) => {
      const max = (s === k.bot ? BOT_STANGE_MAX : STANGE_MAX) * h;
      const d = Math.max(-max, Math.min(max, k.ziel[s] - k.c[s]));
      k.c[s] += d;
      return d / h;
    });
    b.x += b.vx * h;
    b.y += b.vy * h;
    // Füße
    for (let i = 0; i < STANGEN.length; i += 1) {
      const st = STANGEN[i];
      if (Math.abs(b.x - st.x) > REICHWEITE.x + 0.02) continue;
      const s = st.seite;
      const schwingt = jetzt - k.schussAb[s] < TREFF_MS;
      figurenY(i, k.c[s]).forEach((fy, f) => {
        const key = i * 8 + f;
        if (schwingt && !k.getroffen[s].has(key) && Math.abs(b.x - st.x) < REICHWEITE.x && Math.abs(b.y - fy) < REICHWEITE.y) {
          // Schuss: Richtung gegnerisches Tor, schräg je nachdem, wo der Ball am Fuß liegt
          k.getroffen[s].add(key);
          const dir = s === 0 ? 1 : -1;
          b.vx = dir * SCHUSS;
          b.vy = ((b.y - fy) / REICHWEITE.y) * 1.5 + vc[s] * WEG[i] * 0.25;
          b.x = st.x + dir * (TISCH.fuss + R + 0.002);
          was.push(`schuss${s}`);
          k.totSeit = jetzt;
          return;
        }
        // sonst ist der Fuß ein Hindernis (rund)
        const dx = b.x - st.x;
        const dy = b.y - fy;
        const d = Math.hypot(dx, dy);
        const min = TISCH.fuss + R;
        if (d < min && d > 1e-9) {
          const nx = dx / d;
          const ny = dy / d;
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) {
            b.vx -= (1 + PRALL_FIGUR) * vn * nx;
            b.vy -= (1 + PRALL_FIGUR) * vn * ny;
            if (Math.abs(vn) > 0.4) was.push("figur");
          }
          // eine Stange, die quer fährt, nimmt den Ball mit
          b.vy += vc[s] * WEG[i] * 0.5 * Math.abs(ny);
          b.x = st.x + nx * min;
          b.y = fy + ny * min;
        }
      });
    }
    // Banden längs
    if (Math.abs(b.y) > TISCH.b / 2 - R) {
      b.y = Math.sign(b.y) * (TISCH.b / 2 - R);
      if (b.vy * Math.sign(b.y) > 0) {
        b.vy = -b.vy * PRALL_BANDE;
        if (Math.abs(b.vy) > 0.5) was.push("bande");
      }
    }
    // Stirnseiten: Tor oder Bande
    if (Math.abs(b.x) > TISCH.l / 2 - R) {
      if (Math.abs(b.y) < TISCH.tor / 2 - R * 0.3) {
        const torVon = b.x < 0 ? 1 : 0; // der Ball liegt im Tor bei −x: Seite 1 hat getroffen
        k.tore[torVon] += 1;
        was.push(`tor${torVon}`);
        if (k.tore[torVon] >= ZIEL) {
          k.sieger = torVon;
          k.phase = "ende";
          k.pauseBis = jetzt + ENDE_PAUSE_MS;
          was.push("sieg");
        } else {
          k.phase = "tor";
          k.pauseBis = jetzt + TOR_PAUSE_MS;
        }
        k.ball = { x: Math.sign(b.x) * (TISCH.l / 2 + 0.06), y: b.y, vx: 0, vy: 0 };
        return was;
      }
      b.x = Math.sign(b.x) * (TISCH.l / 2 - R);
      if (b.vx * Math.sign(b.x) > 0) {
        b.vx = -b.vx * PRALL_BANDE;
        if (Math.abs(b.vx) > 0.5) was.push("bande");
      }
    }
  }
  // rollen
  const f = Math.exp(-ROLLEN * dt);
  b.vx *= f;
  b.vy *= f;
  // liegt er still und erreicht ihn niemand, stößt ihn der Tisch an (wie ein Rütteln)
  const still = Math.hypot(b.vx, b.vy) < 0.05;
  if (!still || vorFuss(k, 0) || vorFuss(k, 1)) k.totSeit = jetzt;
  else if (jetzt - k.totSeit > TOT_MS) {
    b.vx = (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.3);
    b.vy = (random() - 0.5) * 0.6;
    k.totSeit = jetzt;
  }
  return was;
}

/** Was alle vom Tisch sehen (gerundet). */
const r3 = (v) => Math.round(v * 1000) / 1000;
function sicht(k, jetzt) {
  return {
    b: [r3(k.ball.x), r3(k.ball.y), r3(k.ball.vx), r3(k.ball.vy)],
    c: [r3(k.c[0]), r3(k.c[1])],
    k: [Math.min(9999, jetzt - k.schussAb[0]), Math.min(9999, jetzt - k.schussAb[1])],
    t: [...k.tore],
    ph: k.phase,
    sg: k.sieger,
    bot: k.bot,
    sp: [...k.spieler],
    n: [...k.namen],
  };
}

module.exports = { TISCH, STANGEN, WEG, ZIEL, SCHUSS_MS, REICHWEITE, figurenY, neu, setze, verlasse, zug, schuss, schritt, sicht, vorFuss };
