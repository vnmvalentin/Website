// partykeller/airhockey.js — der Airhockey-Tisch im Partykeller: Regeln und Physik, rein (ohne Netz und Zeitgeber).
//
// Zwei Leute stehen an den kurzen Seiten des Tischs. Jeder schiebt seinen Schläger mit der Maus (der Browser schickt,
// WOHIN der Schläger soll; der Server bewegt ihn mit begrenztem Tempo dorthin und bleibt in der eigenen Hälfte). Der
// Server rechnet Puck, Banden, Schläger und Tore — keller.js ruft schritt() dreißigmal je Sekunde und verschickt den
// Stand an alle im Saal. Wer zuerst ZIEL Tore hat, gewinnt; nach einer kurzen Pause beginnt die Revanche.
// Steht nur einer am Tisch, kann er üben: Tore zählen dann nicht.
//
// Schläge aus dem Browser (seit Runde 46, 28.11.2026 — Nutzer: „der Schläger geht oft durch den Puck“): Den eigenen
// Schläger zeigt der Browser sofort, beim Server kommt er erst eine Weile später an — bis dahin war der Puck schon
// woanders. Darum erkennt jetzt der Browser den Zusammenstoß mit dem eigenen Schläger (dieselbe Rechnung wie hier:
// puckLauf, schlage) und meldet den Puck danach (schlag). Der Server prüft und übernimmt ihn; mit dem Schläger einer
// solchen Seite (selbst) stößt er den Puck nicht mehr selbst. Ein Tor gegen eine solche Seite zählt erst nach
// TOR_GNADE_MS — ihr Schlag kann noch unterwegs sein.
//
// Maße in Metern, Tischmitte = (0, 0), x längs (Seite 0 steht bei −x, Seite 1 bei +x), y quer.
// (Frontend: pages/Partykeller/hockey.js TISCH — Werte gleich halten.)
// (seit 25.11.2026 größer: der alte Tisch mit 2,4 × 1,3 m wirkte neben den Blobs winzig)
const TISCH = { l: 1.65, b: 0.9, puck: 0.09, schlaeger: 0.15, tor: 0.34 };
const ZIEL = 7;
const PUCK_MAX = 9; // m/s (mit dem Tisch gewachsen, damit ein Schuss so lange braucht wie vorher)
const SCHLAEGER_MAX = 9.5; // m/s
const PRALL = 0.9; // Bande: so viel Tempo bleibt
const SCHLAG = 0.85; // Schläger: Rückprall
const REIBUNG = 0.25; // je Sekunde verliert der Puck diesen Anteil (Luftkissen: wenig)
const TOR_PAUSE_MS = 1200;
const ENDE_PAUSE_MS = 6000;
const TOR_GNADE_MS = 250; // so lange wartet ein Tor gegen eine Seite, die selbst schlägt, auf ihren Schlag
const SCHLAG_ALT_MS = 350; // ein Schlag aus dem Browser darf höchstens so alt sein …
const SCHLAG_FRUEH_MS = 60; // … und so weit „aus der Zukunft“ (die Uhr des Browsers ist nur geschätzt)
const SCHLAG_NAH = 0.45; // so weit darf der gemeldete Puck von dem des Servers weg sein (plus seinen Weg seitdem)
// Puck UND Schläger laufen in Teilschritten. Vorher sprang der Schläger je Schritt am Stück (bis 23 cm) und der Puck
// kam ihm entgegen: Nach einem Schritt lagen beide schon aneinander vorbei, der Puck ging „durch den Schläger“
// (Nutzer 25.11.2026). Je Teilschritt bewegen sich beide zusammen höchstens ein Drittel ihres Berührabstands.
const TEILSCHRITTE = 8;
const START_X = TISCH.l * 0.67; // dort steht ein Schläger beim Anstoß
const ANSTOSS_X = TISCH.l * 0.29; // dort liegt der Puck beim Anstoß

const start = (seite) => ({ x: seite ? START_X : -START_X, y: 0, vx: 0, vy: 0, zx: seite ? START_X : -START_X, zy: 0 });

function neu() {
  return { spieler: [null, null], tore: [0, 0], puck: { x: 0, y: 0, vx: 0, vy: 0 }, s: [start(0), start(1)], phase: "leer", sieger: null, pauseBis: 0, nr: 0, selbst: [false, false], hn: [0, 0], torWart: null };
}

/** Puck zum Anstoß legen: vor den Schläger der Seite, die anstößt (wer das Tor kassiert hat). */
function anstoss(h, seite) {
  h.puck = { x: seite ? ANSTOSS_X : -ANSTOSS_X, y: 0, vx: 0, vy: 0 };
}
function neuesSpiel(h) {
  h.tore = [0, 0];
  h.sieger = null;
  h.s = [start(0), start(1)];
  h.phase = h.spieler[0] !== null && h.spieler[1] !== null ? "spiel" : h.spieler[0] !== null || h.spieler[1] !== null ? "ueben" : "leer";
  h.nr += 1;
  h.torWart = null;
  anstoss(h, h.nr % 2);
}

/**
 * Jemand stellt sich an eine Seite (0 oder 1). selbst: sein Browser erkennt Schläge selbst (schlag). → false, wenn die
 * Seite besetzt ist.
 */
function setze(h, seite, id, selbst = false) {
  if (seite !== 0 && seite !== 1) return false;
  if (h.spieler[seite] !== null && h.spieler[seite] !== id) return false;
  if (h.spieler[1 - seite] === id) {
    h.spieler[1 - seite] = null;
    h.selbst[1 - seite] = false;
  }
  h.selbst[seite] = !!selbst;
  if (h.spieler[seite] === id) return true;
  h.spieler[seite] = id;
  neuesSpiel(h);
  return true;
}

/** Jemand geht vom Tisch. → true, wenn er dran war. */
function verlasse(h, id) {
  const seite = h.spieler.indexOf(id);
  if (seite < 0) return false;
  h.spieler[seite] = null;
  h.selbst[seite] = false;
  neuesSpiel(h);
  return true;
}

/** Wohin der Schläger einer Seite soll (Tischmaß). Unsinn wird verworfen. */
function ziel(h, seite, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !h.s[seite]) return;
  const r = TISCH.schlaeger;
  // nur die eigene Hälfte, nicht über die Mittellinie
  h.s[seite].zx = seite ? Math.max(r, Math.min(TISCH.l - r, x)) : Math.max(-TISCH.l + r, Math.min(-r, x));
  h.s[seite].zy = Math.max(-TISCH.b + r, Math.min(TISCH.b - r, y));
}

/**
 * Puck p ({ x, y, vx, vy }) um t Sekunden weiter: Reibung, Banden, Tore. Dieselbe Rechnung läuft im Browser
 * (Frontend: pages/Partykeller/hockey.js puckLauf — gleich halten, ein Test vergleicht beide).
 * → "bande", "tor0" / "tor1" (Seite, die getroffen HAT; der Puck bleibt dann im Tor liegen) oder null.
 */
function puckLauf(p, t) {
  const brems = Math.max(0, 1 - REIBUNG * t);
  p.vx *= brems;
  p.vy *= brems;
  const v = Math.hypot(p.vx, p.vy);
  if (v > PUCK_MAX) {
    p.vx *= PUCK_MAX / v;
    p.vy *= PUCK_MAX / v;
  }
  p.x += p.vx * t;
  p.y += p.vy * t;
  let was = null;
  // Längsbanden
  const by = TISCH.b - TISCH.puck;
  if (Math.abs(p.y) > by) {
    p.y = Math.sign(p.y) * by;
    p.vy = -p.vy * PRALL;
    was = "bande";
  }
  // Stirnseiten: Tor in der Mitte, sonst Bande
  const bx = TISCH.l - TISCH.puck;
  if (Math.abs(p.x) > bx) {
    if (Math.abs(p.y) < TISCH.tor - TISCH.puck * 0.5) {
      if (Math.abs(p.x) > TISCH.l + TISCH.puck) {
        p.x = Math.sign(p.x) * (TISCH.l + TISCH.puck);
        p.vx = 0;
        p.vy = 0;
        return p.x > 0 ? "tor0" : "tor1"; // der Puck verschwindet im Tor der Gegenseite
      }
    } else {
      p.x = Math.sign(p.x) * bx;
      p.vx = -p.vx * PRALL;
      was = "bande";
    }
  }
  return was;
}

/**
 * Schläger s ({ x, y }, Tempo sv { x, y }) gegen den Puck p: liegen sie ineinander, wird der Puck hinausgeschoben und
 * prallt ab (höchstens PUCK_MAX). Wird er dabei an die Bande gedrückt, weicht der Schläger (sonst schob er den Puck
 * zwischen sich und der Bande hindurch — Nutzer 28.11.2026: „der Schläger geht oft durch den Puck“).
 * Frontend: hockey.js schlage — gleich halten. → true, wenn es ein Schlag war (der Puck kam dem Schläger entgegen).
 */
function schlage(p, s, sv) {
  const R = TISCH.puck + TISCH.schlaeger;
  const dx = p.x - s.x;
  const dy = p.y - s.y;
  const d = Math.hypot(dx, dy);
  if (d >= R) return false;
  const nx = d > 1e-6 ? dx / d : s.x < 0 ? 1 : -1;
  const ny = d > 1e-6 ? dy / d : 0;
  p.x = s.x + nx * R;
  p.y = s.y + ny * R;
  let schlag = false;
  const vn = (p.vx - sv.x) * nx + (p.vy - sv.y) * ny;
  if (vn < 0) {
    p.vx -= (1 + SCHLAG) * vn * nx;
    p.vy -= (1 + SCHLAG) * vn * ny;
    const v = Math.hypot(p.vx, p.vy);
    if (v > PUCK_MAX) {
      p.vx *= PUCK_MAX / v;
      p.vy *= PUCK_MAX / v;
    }
    schlag = true;
  }
  // an der Bande eingeklemmt: der Puck bleibt auf dem Tisch, der Schläger rückt zurück
  const by = TISCH.b - TISCH.puck;
  const bx = TISCH.l - TISCH.puck;
  const imTor = Math.abs(p.y) < TISCH.tor - TISCH.puck * 0.5;
  let gedrueckt = false;
  if (Math.abs(p.y) > by) {
    p.y = Math.sign(p.y) * by;
    gedrueckt = true;
  }
  if (Math.abs(p.x) > bx && !imTor) {
    p.x = Math.sign(p.x) * bx;
    gedrueckt = true;
  }
  if (gedrueckt) {
    const ex = s.x - p.x;
    const ey = s.y - p.y;
    const e = Math.hypot(ex, ey) || 1;
    if (e < R) {
      s.x = p.x + (ex / e) * R;
      s.y = p.y + (ey / e) * R;
    }
  }
  return schlag;
}

/**
 * In der Pause (nach einem Tor) liegt der Puck still: ein Schläger, der hineinfährt, bleibt davor stehen (Runde 46 — vorher
 * fuhr er hindurch, und wenn es weiterging, lag der Puck hinter ihm). Frontend: hockey.js weiche — gleich halten.
 */
function weiche(s, p) {
  const R = TISCH.puck + TISCH.schlaeger;
  if (Math.abs(p.x) > TISCH.l) return; // (liegt im Tor)
  const dx = s.x - p.x;
  const dy = s.y - p.y;
  const d = Math.hypot(dx, dy);
  if (d >= R) return;
  const nx = d > 1e-6 ? dx / d : s.x < 0 ? -1 : 1;
  const ny = d > 1e-6 ? dy / d : 0;
  s.x = p.x + nx * R;
  s.y = p.y + ny * R;
}

/** Was in einem Teilschritt mit dem Puck geschieht (Banden, Schläger, Tor) — für schritt und das Nachholen nach einem Schlag. */
function puckTeil(h, t, jetzt, was, mitSchlaeger) {
  const p = h.puck;
  const w = puckLauf(p, t);
  if (w === "bande" && !was.includes("bande")) was.push("bande");
  if (mitSchlaeger) {
    h.s.forEach((s, seite) => {
      // Seiten, deren Browser selbst schlägt (selbst), prallen hier nicht: das meldet der Browser (schlag)
      if (h.selbst[seite]) return;
      if (schlage(p, s, { x: s.vx, y: s.vy }) && !was.includes("schlag")) was.push("schlag");
    });
  }
  return w && w.startsWith("tor") ? Number(w[3]) : null;
}

/** Ein Tor zählen (trifft: Seite, die getroffen hat). → true, wenn damit das Spiel aus ist. */
function torZaehlen(h, trifft, jetzt, was) {
  was.push(`tor${trifft}`);
  h.torWart = null;
  if (h.phase === "spiel") {
    h.tore[trifft] += 1;
    if (h.tore[trifft] >= ZIEL) {
      h.phase = "ende";
      h.sieger = trifft;
      h.pauseBis = jetzt + ENDE_PAUSE_MS;
      h.puck = { x: 0, y: 0, vx: 0, vy: 0 };
      was.push("sieg");
      return true;
    }
  }
  h.pauseBis = jetzt + TOR_PAUSE_MS;
  anstoss(h, 1 - trifft);
  return true;
}

/**
 * Der Puck liegt im Tor der Seite `seite` (trifft = Gegenseite). Schlägt diese Seite selbst (Browser), zählt das Tor
 * erst nach TOR_GNADE_MS: Ihr Schlag kann noch unterwegs sein (er wird mit der Zeit seines Geschehens gemeldet).
 */
function imTor(h, trifft, jetzt, was) {
  const seite = 1 - trifft;
  if (h.selbst[seite]) {
    h.torWart = { trifft, ab: jetzt, bis: jetzt + TOR_GNADE_MS };
    return true;
  }
  return torZaehlen(h, trifft, jetzt, was);
}

/**
 * Einen Zeitschritt rechnen (dt in Sekunden, jetzt in ms). → Liste dessen, was dabei geschah, für Klang und Anzeige:
 * "bande", "schlag", "tor0" / "tor1" (Seite, die getroffen HAT), "sieg".
 */
function schritt(h, dt, jetzt) {
  const was = [];
  if (h.phase === "leer" || !(dt > 0)) return was; // dt 0: nur den Stand hinausgeben (keller.js), nichts rechnen
  if (h.phase === "ende") {
    if (jetzt >= h.pauseBis) neuesSpiel(h);
    return was;
  }
  const t = dt / TEILSCHRITTE;
  // Schläger folgen ihrem Ziel (auch in der Pause nach einem Tor) — ein Stück je Teilschritt
  const fahre = () => {
    for (const s of h.s) {
      const dx = s.zx - s.x;
      const dy = s.zy - s.y;
      const d = Math.hypot(dx, dy);
      const weg = Math.min(d, SCHLAEGER_MAX * t);
      const nx = d > 1e-6 ? s.x + (dx / d) * weg : s.x;
      const ny = d > 1e-6 ? s.y + (dy / d) * weg : s.y;
      s.vx = (nx - s.x) / t;
      s.vy = (ny - s.y) / t;
      s.x = nx;
      s.y = ny;
    }
  };
  // ein Tor wartet auf einen Schlag, der noch unterwegs sein kann (imTor): nach der Frist zählt es
  if (h.torWart) {
    for (let n = 0; n < TEILSCHRITTE; n += 1) fahre();
    if (jetzt >= h.torWart.bis) torZaehlen(h, h.torWart.trifft, jetzt, was);
    return was;
  }
  if (jetzt < h.pauseBis) {
    for (let n = 0; n < TEILSCHRITTE; n += 1) {
      fahre();
      for (const s of h.s) weiche(s, h.puck);
    }
    return was;
  }
  for (let n = 0; n < TEILSCHRITTE; n += 1) {
    fahre();
    const tor = puckTeil(h, t, jetzt, was, true);
    if (tor !== null) {
      imTor(h, tor, jetzt, was);
      return was;
    }
  }
  return was;
}

/**
 * Ein Schlag, den der Browser einer Seite selbst erkannt hat (seit Runde 46): wo der Puck danach war und wie schnell
 * (p, v im Tischmaß), wann es geschah (t: Serverzeit in ms, vom Browser geschätzt) und die laufende Nummer n.
 * Der Server prüft, ob das passt (Zeit nicht zu alt, Puck auf der eigenen Hälfte und nahe dem, wo er ihn selbst hat),
 * übernimmt den Puck und rechnet ihn bis jetzt weiter. → true, wenn übernommen.
 */
function schlag(h, seite, daten, jetzt) {
  if (seite !== 0 && seite !== 1 || !h.selbst[seite]) return false;
  if (h.phase !== "spiel" && h.phase !== "ueben") return false;
  const n = Number(daten?.n);
  const t = Number(daten?.t);
  const p = Array.isArray(daten?.p) ? daten.p.map(Number) : [];
  const v = Array.isArray(daten?.v) ? daten.v.map(Number) : [];
  if (![n, t, p[0], p[1], v[0], v[1]].every(Number.isFinite)) return false;
  if (n <= h.hn[seite]) return false; // schon da (oder alt)
  const alt = jetzt - t;
  if (alt < -SCHLAG_FRUEH_MS || alt > SCHLAG_ALT_MS) return false;
  // ein wartendes Tor gegen diese Seite: nur ein Schlag von vor dem Einschlag hebt es auf
  if (h.torWart) {
    if (h.torWart.trifft === seite || t > h.torWart.ab + SCHLAG_FRUEH_MS) return false;
  } else if (jetzt < h.pauseBis) return false;
  // eigene Hälfte (samt etwas Rand: der Puck darf über die Mittellinie ragen) und auf dem Tisch
  const [x, y] = p;
  if ((seite ? -x : x) > TISCH.puck + TISCH.schlaeger || Math.abs(x) > TISCH.l || Math.abs(y) > TISCH.b) return false;
  // nahe dem Puck des Servers: der lief seit dem Schlag höchstens mit PUCK_MAX weiter
  const sek = Math.max(0, alt) / 1000;
  const wo = h.torWart ? { x: Math.sign(h.puck.x) * TISCH.l, y: h.puck.y } : h.puck;
  if (Math.hypot(wo.x - x, wo.y - y) > SCHLAG_NAH + PUCK_MAX * sek) return false;
  h.torWart = null;
  h.hn[seite] = n;
  const tempo = Math.hypot(v[0], v[1]);
  const k = tempo > PUCK_MAX ? PUCK_MAX / tempo : 1;
  h.puck = { x, y, vx: v[0] * k, vy: v[1] * k };
  // bis jetzt nachrechnen (Banden; Schläger, die der Server rechnet; ein Tor zählt sofort — das ist dann echt)
  const was = [];
  const schritte = Math.min(40, Math.ceil(sek / (1 / 240)));
  for (let i = 0; i < schritte; i += 1) {
    const tor = puckTeil(h, sek / schritte, jetzt, was, true);
    if (tor !== null) {
      torZaehlen(h, tor, jetzt, was);
      break;
    }
  }
  h.letzterSchlag = seite;
  return true;
}

const r3 = (v) => Math.round(v * 1000) / 1000;
/**
 * Was alle sehen: klein gehalten, es geht dreißigmal je Sekunde hinaus. Seit Runde 46 dazu das Tempo des Pucks (v,
 * damit die Seiten ihn bis „jetzt“ weiterrechnen), die gezählten Schläge je Seite (hn) und ob der Puck ruht (ru:
 * Pause nach einem Tor, Spielende, wartendes Tor).
 */
function sicht(h, jetzt = 0) {
  const ru = h.phase === "leer" || h.phase === "ende" || !!h.torWart || jetzt < h.pauseBis;
  return { sp: h.spieler, t: h.tore, ph: h.phase, sg: h.sieger, p: [r3(h.puck.x), r3(h.puck.y)], v: [r3(h.puck.vx), r3(h.puck.vy)], hn: [...h.hn], ru: ru ? 1 : 0, s: [[r3(h.s[0].x), r3(h.s[0].y)], [r3(h.s[1].x), r3(h.s[1].y)]] };
}

module.exports = { TISCH, ZIEL, PUCK_MAX, SCHLAEGER_MAX, PRALL, SCHLAG, REIBUNG, TOR_PAUSE_MS, ENDE_PAUSE_MS, TOR_GNADE_MS, SCHLAG_ALT_MS, neu, setze, verlasse, ziel, schritt, schlag, sicht, puckLauf, schlage, weiche };
