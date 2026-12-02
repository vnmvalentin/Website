// kippen.js — Event „Kippboden“ (26.11.2026, Wunsch des Nutzers: „die Tanzfläche fährt sich ein bisschen aus dem
// Boden und kippt in alle Richtungen“). Die Tanzfläche hebt sich auf Hydraulik 0,8 m aus dem Boden und kippt dann gut
// eine halbe Minute lang wild in alle Richtungen — mit Stößen und immer stärker. Wer oben steht, rutscht bergab und
// muss dagegen anlaufen; wer über den Rand rutscht, fällt hinunter. Die DJ-Bühne bleibt stehen.
//
// Läuft wie „Dach auf“ über party.flug (Server: Backend/partykeller/keller.js, Event „kippen“ — flug.kipp = Zufallszahl
// für das Muster). Jeder Browser rechnet die Lage aus der Zeit seit dem Start (flug.js flugJetzt); so sehen alle
// dasselbe. Rein, ohne three.js.

/** Abschnitte in Sekunden seit dem Start; hub in Metern, max: größte Neigung in rad (≈ 15°). */
export const KIPP = {
  sek: 41, // so lange läuft es (Backend: keller.js KIPP_MS = 41000 — gleich halten)
  zaehler: 5, // bis dahin zählt die LED-Wand herunter (Zeit, um auf die Fläche zu kommen); danach ist der Rand zu
  hoch: [5, 7], // die Fläche fährt aus dem Boden
  kippen: [7.5, 10.5], // das Kippen setzt ein (weich)
  wilder: [14, 30], // so lange wird es immer stärker
  ruhig: [34, 36.5], // die Fläche richtet sich wieder auf
  senken: [37, 39.5], // und fährt zurück in den Boden
  hub: 0.8,
  max: 0.26,
  ruckAlle: 2.4, // alle so viele Sekunden ein Stoß in eine zufällige Richtung
  ruckDauer: 0.45,
};

/**
 * Rutschen: Schwerkraft entlang der Fläche (etwas weniger als echt), Reibung je Sekunde — auf der schrägen Fläche wenig
 * (sonst rutscht niemand herunter), auf fast ebener viel (haften bis haftBis rad: dort bleibt man stehen).
 * Abgestimmt per Simulation über 50 Muster (26.11.2026): ohne Gegenhalten fällt fast jeder (49 von 50), im Mittel nach 24 s; wer mit
 * 2 m/s gegen das Gefälle läuft, hält sich fast immer. abAb: ab so viel Tempo am Rand fällt man hinunter.
 */
export const RUTSCH = { g: 7.0, reibung: 0.3, haften: 2.5, haftBis: 0.035, max: 4.5, abAb: 0.8 };

const weich = (t, a, b) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * x * (x * (x * 6 - 15) + 10);
};
/** Fester Zufall aus einer Zahl (0…1). */
const zufall = (n) => {
  const w = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return w - Math.floor(w);
};

/**
 * Lage der Tanzfläche zur Zeit `sek` seit dem Start (null vorher und nachher). seed: Zufallszahl des Servers.
 * → { sek, hub (m), kx (rad, Drehung um die x-Achse: bei kx > 0 liegt die Seite +z tiefer), kz (rad, Drehung um die
 *     z-Achse: bei kz > 0 liegt die Seite +x höher), gesperrt (Rand zu), zaehler (s bis zum Hochfahren oder null),
 *     ruck (0…1: gerade ein Stoß) }
 */
export function kippStand(sek, seed = 0) {
  if (!Number.isFinite(sek) || sek < 0 || sek >= KIPP.sek) return null;
  const hub = KIPP.hub * Math.min(weich(sek, ...KIPP.hoch), 1 - weich(sek, ...KIPP.senken));
  const an = weich(sek, ...KIPP.kippen) * (1 - weich(sek, ...KIPP.ruhig));
  const staerke = 0.45 + 0.55 * weich(sek, ...KIPP.wilder);
  const p = (k) => zufall(seed * 7.31 + k) * Math.PI * 2;
  // ein ruhiges Wogen aus drei Wellen je Achse …
  // (das langsame Wogen ist das stärkste: es hält die Fläche sekundenlang schräg — dann kommt man ins Rutschen)
  let kx = Math.sin(sek * 1.05 + p(1)) * 0.4 + Math.sin(sek * 2.2 + p(2)) * 0.2 + Math.sin(sek * 0.41 + p(3)) * 0.6;
  let kz = Math.sin(sek * 0.93 + p(4)) * 0.4 + Math.sin(sek * 2.6 + p(5)) * 0.2 + Math.sin(sek * 0.37 + p(6)) * 0.6;
  // … und alle paar Sekunden ein Stoß in eine zufällige Richtung (wie beim Bullen)
  const n = Math.floor(sek / KIPP.ruckAlle);
  const u = sek - n * KIPP.ruckAlle;
  const ruck = u < KIPP.ruckDauer ? Math.sin((u / KIPP.ruckDauer) * Math.PI) : 0;
  const w = p(20 + n);
  kx += ruck * 0.75 * Math.cos(w);
  kz += ruck * 0.75 * Math.sin(w);
  const s = (KIPP.max * an * staerke) / 1.05;
  kx *= s;
  kz *= s;
  // nie steiler als max (die Summe der Wellen kann sich aufschaukeln)
  const betrag = Math.hypot(kx, kz);
  if (betrag > KIPP.max) {
    kx *= KIPP.max / betrag;
    kz *= KIPP.max / betrag;
  }
  return { sek, hub, kx, kz, gesperrt: sek >= KIPP.zaehler && sek < KIPP.senken[1], zaehler: sek < KIPP.zaehler ? KIPP.zaehler - sek : null, ruck: ruck * an };
}

/**
 * Rutschen auf der gekippten Fläche: neue Geschwindigkeit { x, z } (m/s, in Saal-Richtungen) nach dt Sekunden.
 * Die Fläche ist um kx (x-Achse) und kz (z-Achse) gedreht — bergab ist dann −x bei kz > 0 und +z bei kx > 0.
 */
export function rutschen(v, kx, kz, dt) {
  const ax = -RUTSCH.g * Math.sin(kz);
  const az = RUTSCH.g * Math.sin(kx);
  const reibung = RUTSCH.reibung + RUTSCH.haften * Math.max(0, 1 - Math.hypot(kx, kz) / RUTSCH.haftBis);
  const bremse = Math.max(0, 1 - reibung * dt);
  let x = (v.x + ax * dt) * bremse;
  let z = (v.z + az * dt) * bremse;
  const b = Math.hypot(x, z);
  if (b > RUTSCH.max) {
    x *= RUTSCH.max / b;
    z *= RUTSCH.max / b;
  }
  return { x, z };
}
