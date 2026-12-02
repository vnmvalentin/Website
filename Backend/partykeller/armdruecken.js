// partykeller/armdruecken.js — Armdrücken an der Bar: die Regeln. Rein: ein Zustand, Funktionen darauf, ohne Netz
// testbar; keller.js ruft sie auf und verschickt, was geschah.
//
// Zwei Leute stehen sich am Tresen gegenüber. Sind beide da, wird heruntergezählt; danach drückt jeder abwechselnd
// seine zwei Tasten (dieselbe Taste zweimal zählt nicht). Jeder gültige Druck schiebt die Hände ein Stück zur Seite
// des anderen; wer sie ZIEL Stücke weit drüben hat, gewinnt. Kurz darauf beginnt die Revanche.
// (Frontend: pages/Partykeller/arm.js — ZIEL und ZAEHL_MS gleich halten.)

const ZIEL = 14; // so viele Drücke Vorsprung braucht man
const ZAEHL_MS = 3000; // so lange wird heruntergezählt
const ENDE_MS = 5000; // so lange steht das Ergebnis, bevor die Revanche beginnt
const DRUCK_MS = 45; // schneller als das drückt kein Mensch — alles darunter zählt nicht

function neu() {
  return { spieler: [null, null], phase: "leer", stand: 0, losAb: 0, neuAb: 0, sieger: null, taste: [null, null], druckAb: [0, 0], nr: 0 };
}

function runde(st, jetzt) {
  const beide = st.spieler[0] !== null && st.spieler[1] !== null;
  st.stand = 0;
  st.sieger = null;
  st.taste = [null, null];
  st.druckAb = [0, 0];
  st.phase = beide ? "zaehlen" : st.spieler[0] !== null || st.spieler[1] !== null ? "warten" : "leer";
  st.losAb = beide ? jetzt + ZAEHL_MS : 0;
  st.neuAb = 0;
  st.nr += 1;
}

/** Zeit weiterdrehen: nach dem Herunterzählen geht es los, nach der Pause am Ende beginnt die Revanche. → true, wenn sich etwas änderte. */
function frisch(st, jetzt) {
  if (st.phase === "zaehlen" && jetzt >= st.losAb) {
    st.phase = "los";
    return true;
  }
  if (st.phase === "ende" && jetzt >= st.neuAb) {
    runde(st, jetzt);
    return true;
  }
  return false;
}

/** Jemand stellt sich an eine Seite (0 oder 1). → false, wenn sie besetzt ist. */
function setze(st, seite, id, jetzt) {
  if (seite !== 0 && seite !== 1) return false;
  if (st.spieler[seite] !== null && st.spieler[seite] !== id) return false;
  if (st.spieler[seite] === id) return true;
  if (st.spieler[1 - seite] === id) st.spieler[1 - seite] = null;
  st.spieler[seite] = id;
  runde(st, jetzt);
  return true;
}

/** Jemand geht weg. → true, wenn er dran war. */
function verlasse(st, id, jetzt) {
  const seite = st.spieler.indexOf(id);
  if (seite < 0) return false;
  st.spieler[seite] = null;
  runde(st, jetzt);
  return true;
}

/**
 * Ein Druck von `id` auf Taste 0 oder 1. → null, wenn er nicht zählt (nicht dran, noch nicht los, dieselbe Taste noch
 * einmal, zu schnell), sonst { sieg } — sieg: die Seite, die damit gewonnen hat, oder null.
 */
function druck(st, id, taste, jetzt) {
  frisch(st, jetzt);
  const seite = st.spieler.indexOf(id);
  if (seite < 0 || st.phase !== "los" || (taste !== 0 && taste !== 1)) return null;
  if (st.taste[seite] === taste || jetzt < st.druckAb[seite]) return null;
  st.taste[seite] = taste;
  st.druckAb[seite] = jetzt + DRUCK_MS;
  st.stand += seite ? -1 : 1; // > 0: Seite 0 liegt vorn
  if (Math.abs(st.stand) < ZIEL) return { sieg: null };
  st.phase = "ende";
  st.sieger = st.stand > 0 ? 0 : 1;
  st.neuAb = jetzt + ENDE_MS;
  return { sieg: st.sieger };
}

/** Was alle sehen. los: Serverzeit, zu der das Herunterzählen endet. */
const sicht = (st) => ({ sp: [...st.spieler], ph: st.phase, st: st.stand, los: st.losAb, sg: st.sieger, nr: st.nr });

module.exports = { ZIEL, ZAEHL_MS, ENDE_MS, DRUCK_MS, neu, frisch, setze, verlasse, druck, sicht };
