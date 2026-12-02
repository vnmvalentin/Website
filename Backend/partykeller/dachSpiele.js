// partykeller/dachSpiele.js — Maße und Regeln der Dachterrasse (Runde 55, 29.11.2026): Flaschendreh-Runde, Feuerschale
// mit Marshmallows, Teleskop, Raketenrampe. Spiegel von Frontend/src/pages/Partykeller/dachSpiele.js — alle Werte
// gleich halten (der Test partykeller/__tests__/dach.test.js vergleicht beide).
'use strict';

const DACH_RUNDE = { x: 7.8, z: 8.9, r: 1.45, kissen: 8, teppich: 2.15, ecke: 3 };
const FEUERSCHALE = { x: 2.8, z: 9.6, r: 0.72, bank: 1.95, nah: 2.7 };
const MARSH_DOSE = { x: 4.55, z: 11.55, nah: 3.4 };
const TELESKOP = { x: 16.6, z: 5.75, nah: 2.4, blick: Math.PI, neigung: 0.32 };
const RAMPE = { x: 17.7, z: 9.3, nah: 2.8 };
const BAENKE = [0, (Math.PI * 2) / 3, -(Math.PI * 2) / 3];
const runde = (v) => Math.round(v * 1000) / 1000;
const DACH_SITZE = [
  ...Array.from({ length: DACH_RUNDE.kissen }, (_, i) => {
    const w = (i / DACH_RUNDE.kissen) * Math.PI * 2;
    const x = DACH_RUNDE.x + Math.sin(w) * DACH_RUNDE.r;
    const z = DACH_RUNDE.z + Math.cos(w) * DACH_RUNDE.r;
    return { x: runde(x), z: runde(z), r: runde(w + Math.PI), ab: { x: runde(DACH_RUNDE.x + Math.sin(w) * (DACH_RUNDE.r + 1.0)), z: runde(DACH_RUNDE.z + Math.cos(w) * (DACH_RUNDE.r + 1.0)) }, e: 3, ecke: DACH_RUNDE.ecke, hoch: -0.19, boden: true, dach: true };
  }),
  ...BAENKE.flatMap((w) => [-0.52, 0.52].map((quer) => {
    const mx = FEUERSCHALE.x + Math.sin(w) * FEUERSCHALE.bank;
    const mz = FEUERSCHALE.z + Math.cos(w) * FEUERSCHALE.bank;
    const x = mx + Math.cos(w) * quer;
    const z = mz - Math.sin(w) * quer;
    const raus = FEUERSCHALE.bank + 0.95;
    return { x: runde(x), z: runde(z), r: runde(Math.atan2(FEUERSCHALE.x - x, FEUERSCHALE.z - z)), ab: { x: runde(FEUERSCHALE.x + Math.sin(w) * raus + Math.cos(w) * quer), z: runde(FEUERSCHALE.z + Math.cos(w) * raus - Math.sin(w) * quer) }, e: 3, hoch: 0.12, dach: true, feuer: true };
  })),
];
// Zahl der Aufgaben beim Flaschendrehen (die Texte stehen im Frontend: dachSpiele.js AUFGABEN — gleich lang halten)
const AUFGABEN_ZAHL = 14;
const MARSH = { golden: 3.5, verbrannt: 8.5, maxHalt: 12, ms: 900 };
const marshStufe = (sek) => (sek >= MARSH.verbrannt ? 2 : sek >= MARSH.golden ? 1 : 0);
const marshRoest = (m, t) => (!m ? 0 : Math.min(30, m.roest + (m.halt ? Math.min(MARSH.maxHalt, Math.max(0, t - m.halt) / 1000) : 0)));
const RAKETE = { proPerson: 60_000, gesamt: 10_000, vor: 400, steigt: 2.2, hoch: 46 };

module.exports = { DACH_RUNDE, FEUERSCHALE, MARSH_DOSE, TELESKOP, RAMPE, BAENKE, DACH_SITZE, AUFGABEN_ZAHL, MARSH, marshStufe, marshRoest, RAKETE };
