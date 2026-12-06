// partykeller/geisterbahn.js — die Geisterbahn auf der Festwiese (Runde 71, seit 3.12.2026). Rein, ohne Netz. Was der
// Server entscheidet: wer in welchem Wagen sitzt. Die Wagen selbst fahren im festen Takt (alle ABSTAND Sekunden fährt
// einer ab, ob jemand drin sitzt oder nicht) — wo sie sind, rechnet jeder Browser aus der Serverzeit.
// (Frontend: pages/Partykeller/geisterbahn.js — Werte gleich halten, der Test geisterbahn.test.js vergleicht.)

/**
 * Takt (Sekunden): abstand zwischen zwei Abfahrten, wagen, fahrt (Abfahrt bis Ausstieg), aussteigen, rollen (zum
 * Einstieg vor), vorlauf (so knapp vor der Abfahrt kommt man noch in den Wagen), plaetze je Wagen.
 */
const TAKT = { abstand: 35, wagen: 6, fahrt: 188, aussteigen: 4, rollen: 4, vorlauf: 2.5, plaetze: 2 };
const RUNDE_S = TAKT.abstand * TAKT.wagen;
/** So lange vor der Abfahrt steht der Wagen am Einstieg (ab dann sitzt man drin). */
const STEH_S = RUNDE_S - TAKT.fahrt - TAKT.aussteigen - TAKT.rollen;
/** Kartenhäuschen: dort drückt man E (so nah muss man stehen); aus: dort steht man nach der Fahrt (Platz 1 daneben). */
// (Runde 73: das Haus steht weiter hinten links, die Kasse links vom Bahnsteig)
const KASSE = { x: 13.65, z: -48.3, nah: 3.0 };
const AUS = { x: 20.2, z: -49.6 };

/** Welcher Wagen fährt zur Zeit ab (ms, Vielfaches von ABSTAND) los? */
const wagenFuer = (ab) => ((Math.round(ab / (TAKT.abstand * 1000)) % TAKT.wagen) + TAKT.wagen) % TAKT.wagen;

/**
 * Platz in einem Wagen: die nächste Abfahrt, die noch mindestens `vorlauf` Sekunden entfernt ist und einen freien
 * Platz hat. fahrten: schon vergebene [{ ab, leute }]. → { ab, bis, ein, platz, wagen } oder null
 * (Frontend geisterbahn.js geisterPlatz — gleich rechnen.)
 */
function platz(fahrten, t) {
  const A = TAKT.abstand * 1000;
  const k0 = Math.ceil((t + TAKT.vorlauf * 1000) / A);
  for (let k = k0; k < k0 + TAKT.wagen; k += 1) {
    const ab = k * A;
    const f = fahrten.find((x) => x.ab === ab);
    const n = f ? f.leute.length : 0;
    if (n < TAKT.plaetze) return { ab, bis: ab + TAKT.fahrt * 1000, ein: Math.max(t, ab - STEH_S * 1000), platz: n, wagen: wagenFuer(ab) };
  }
  return null;
}

module.exports = { TAKT, RUNDE_S, STEH_S, KASSE, AUS, wagenFuer, platz };
