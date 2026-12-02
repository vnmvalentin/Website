// zuzweit.js — Gesten zu zweit, Geld zuwerfen und Armdrücken: Zahlen, die Seite und Server teilen
// (Backend/partykeller/keller.js ZWEI…, GELD…, ARM und armdruecken.js — Werte gleich halten). Rein, ohne three.js.

/** Gesten zu zweit: Kennung, Name am Knopf, Zifferntaste, und was der Gefragte liest („Anna …“). */
export const ZWEI = [
  { id: "umarmen", name: "Umarmen", taste: "1", frage: "möchte dich umarmen" },
  { id: "five", name: "High five", taste: "2", frage: "will ein High five" },
  { id: "kuss", name: "Küsschen", taste: "3", frage: "möchte dir ein Küsschen geben" },
  // nur, wenn der andere den „Riesen-Hintern“ trägt (nurPo) — seit 27.11.2026, Wunsch des Nutzers; seit Runde 47 (28.11.)
  // ohne Frage: eine Soloaktion (solo), der Server schickt sie gleich an alle
  { id: "klaps", name: "Klaps", taste: "4", frage: "will dir auf den Hintern klatschen", nurPo: true, solo: true },
];
/** Die Gesten, die bei dieser Person gehen (p: Eintrag aus dem Saalstand mit ihren Party-Sachen). */
export const zweiFuer = (p) => ZWEI.filter((z) => !z.nurPo || !!p?.teile?.po);
/** So nah muss man beieinanderstehen; so lange dauert die Geste im Bild (Sekunden). */
export const ZWEI_NAH = 3.2;
export const ZWEI_S = 1.7;
/** So nah stehen die beiden auf dem Höhepunkt der Geste beieinander (Meter). */
export const ZWEI_ABSTAND = { umarmen: 0.95, five: 1.5, kuss: 1.0, klaps: 0.9 };
export const KUSS_MAX = 5;

/** Geld zuwerfen: so nah am Podest muss man stehen, so viele Scheine liegen höchstens an einer Stange. */
export const GELD = { nah: 6.5, max: 40 };

/** Armdrücken: Stehtisch am Ende der Bar. x/z = Tischmitte, ab = halber Abstand der beiden (Seite 0 bei −z). */
export const ARM = { x: 15.3, z: 5.0, ab: 0.9, nah: 4.5, hoch: 1.5 };
/** So viele Drücke Vorsprung gewinnen; so lange wird heruntergezählt (ms). */
export const ARM_ZIEL = 14;
export const ARM_ZAEHL_MS = 3000;

/** Ist die Person in diesem Zustand frei für eine Geste, einen Wurf, den Tisch? (p: Eintrag aus dem Saalstand) */
export const stehtFrei = (p) => !!p && !Number.isInteger(p.sitz) && !p.stange && p.hockey !== 0 && p.hockey !== 1 && p.arm !== 0 && p.arm !== 1;

/** Namen für die Kater-Brille: jeder trägt den Namen des Nächsten in der Liste (ab zwei Leuten). */
export function vertauscht(leute) {
  const namen = new Map();
  leute.forEach((p, i) => namen.set(p.id, leute.length > 1 ? leute[(i + 1) % leute.length].name : p.name));
  return namen;
}
