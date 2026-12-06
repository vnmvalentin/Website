// mixen.js — das Glas, an dem man hinter der Bar gerade mixt (Runde 82, 4.12.2026 — Nutzer: „statt nur mit einem
// fenster … wirklich alle zutaten so am tresen oder hinter einem hat und die zusammenmischen muss? und ein fass für das
// bier und die verschiedenen gläser?“). Bis Runde 81 rechnete das Mixfenster (ui/SchichtTresen.jsx) das Glas selbst;
// jetzt mixt man an der Station hinter sich (scene/mixstation3d.js), und dieselben Regeln stehen hier: Glas nehmen,
// Eis, Flaschen und Zapfhahn (gedrückt halten), Stücke, Deko, Shaken/Rühren (gedrückt halten), wegkippen.
// Bewertet wird weiter auf dem Server (schicht.js bewerte) — hier nur, was ins Glas kommt und wie es aussieht.
// Rein, ohne React und three.js (Prüfung: __tests__/runde82.test.js).
import { DEKO, EIS, EIS_NAMEN, GLAESER, REZEPTE, TECHNIK, TECHNIK_MS, TECHNIK_NAMEN, ZAPF_TEMPO, ZUTATEN, leererDrink, mischFarbe } from "./schicht.js";

/** Höchstmengen (wie Backend schicht.js sauberDrink): Flüssiges in cl, Stücke als Zahl, Zapfstand als Anteil. */
const MAX_CL = 60;
const MAX_STUECK = 9;
const MAX_ZAPF = 1.2;

/**
 * Ein neuer Stand an der Station. drink: was der Server bekommt; folge: in welcher Reihenfolge Flüssiges hineinlief
 * (für die Schichten im Glas); gemischt: nach Shaken/Rühren eine Farbe; rev: zählt jede Änderung (die Szene zeichnet
 * das Glas nur neu, wenn sie sich ändert).
 */
export const neuerMix = () => ({ drink: leererDrink(null), folge: [], gemischt: false, rev: 0 });

/** Ist das Glas leer (oder gar keins da)? */
export const mixLeer = (m) => !m.drink.zapfen && !Object.keys(m.drink.zutaten).length && !m.drink.eis && !m.drink.deko.length && !m.drink.technik;

const geaendert = (m) => {
  m.rev += 1;
  return null;
};

/** Ein Glas nehmen. → null oder ein Satz, warum nicht. */
export function mixGlas(m, id) {
  if (!Object.hasOwn(GLAESER, id)) return "Dieses Glas gibt es nicht.";
  if (m.drink.glas === id && mixLeer(m)) return null;
  if (m.drink.glas && !mixLeer(m)) return "Erst wegkippen — dann ein anderes Glas.";
  m.drink = leererDrink(id);
  m.folge = [];
  m.gemischt = false;
  return geaendert(m);
}

const ohneGlas = (m) => (m.drink.glas ? null : "Erst ein Glas nehmen — die Gläser stehen auf dem Brett über der Station.");

/** Eis hinein (dieselbe Sorte noch einmal: wieder heraus). */
export function mixEis(m, e) {
  if (!EIS.includes(e)) return "Dieses Eis gibt es nicht.";
  const f = ohneGlas(m);
  if (f) return f;
  m.drink.eis = m.drink.eis === e ? null : e;
  return geaendert(m);
}

/** Ein Stück hinein (Limette, Minze, Zucker). */
export function mixStueck(m, id) {
  if (ZUTATEN[id]?.art !== "stueck") return "Das ist kein Stück.";
  const f = ohneGlas(m);
  if (f) return f;
  if ((m.drink.zutaten[id] || 0) >= MAX_STUECK) return "Mehr passt nicht hinein.";
  m.drink.zutaten[id] = (m.drink.zutaten[id] || 0) + 1;
  m.gemischt = false;
  return geaendert(m);
}

/** Deko an den Rand (noch einmal: wieder ab). */
export function mixDeko(m, id) {
  if (!Object.hasOwn(DEKO, id)) return "Diese Deko gibt es nicht.";
  const f = ohneGlas(m);
  if (f) return f;
  m.drink.deko = m.drink.deko.includes(id) ? m.drink.deko.filter((d) => d !== id) : [...m.drink.deko, id];
  return geaendert(m);
}

/** Aus der Flasche gießen, solange man hält: dt Sekunden. → null oder ein Satz */
export function mixGiessen(m, id, dt) {
  const z = ZUTATEN[id];
  if (!z || z.art === "stueck") return "Das ist keine Flasche.";
  const f = ohneGlas(m);
  if (f) return f;
  if (!(dt > 0)) return null;
  const vorher = m.drink.zutaten[id] || 0;
  const cl = Math.min(MAX_CL, vorher + z.fluss * dt) - vorher;
  if (cl <= 0) return null;
  m.drink.zutaten[id] = vorher + cl;
  const letzte = m.folge[m.folge.length - 1];
  if (letzte && letzte.z === id) letzte.cl += cl;
  else m.folge.push({ z: id, cl });
  m.gemischt = false;
  return geaendert(m);
}

/** Am Fass zapfen, solange man hält. */
export function mixZapfen(m, dt) {
  const f = ohneGlas(m);
  if (f) return f;
  if (!(dt > 0)) return null;
  m.drink.zapfen = Math.min(MAX_ZAPF, (m.drink.zapfen || 0) + ZAPF_TEMPO * dt);
  m.gemischt = false;
  return geaendert(m);
}

/** Shaken oder Rühren ist fertig (die Szene misst, wie lange man hält: TECHNIK_MS). */
export function mixTechnik(m, id) {
  if (!TECHNIK.includes(id)) return "Unbekannt.";
  const f = ohneGlas(m);
  if (f) return f;
  m.drink.technik = id;
  m.gemischt = true;
  return geaendert(m);
}

/** Wegkippen: das Glas kommt in die Spüle, man fängt neu an. */
export function mixWeg(m) {
  m.drink = leererDrink(null);
  m.folge = [];
  m.gemischt = false;
  return geaendert(m);
}

/** So schickt die Seite das Getränk an den Server (pk:schicht servieren). */
export const drinkFuerServer = (m) => ({
  glas: m.drink.glas,
  eis: m.drink.eis,
  zapfen: Math.round((m.drink.zapfen || 0) * 1000) / 1000,
  zutaten: Object.fromEntries(Object.entries(m.drink.zutaten).map(([z, v]) => [z, Math.round(v * 10) / 10])),
  technik: m.drink.technik,
  deko: [...m.drink.deko],
});

/** Wie lange Shaken bzw. Rühren gedrückt werden muss (s). */
export const technikDauer = (id) => (TECHNIK_MS[id] || 1000) / 1000;

/**
 * Was im Glas zu sehen ist, von unten nach oben: [{ farbe, bis }] — bis = Anteil der Glashöhe (0…1), an dem die
 * Schicht endet. Grenadine sinkt nach unten (so entsteht der Sunrise), nach dem Shaken/Rühren ist alles eine Farbe,
 * Bier hat oben Schaum. Läuft es über, steht es am Rand (1).
 */
export function schichtenVon(m) {
  const g = GLAESER[m.drink.glas];
  if (!g) return [];
  const zapf = Math.min(1, m.drink.zapfen || 0);
  if (zapf > 0) {
    const schaum = Math.min(zapf, 0.06 + zapf * 0.08);
    const raus = [];
    if (zapf - schaum > 0.001) raus.push({ farbe: "#e3a224", bis: zapf - schaum });
    raus.push({ farbe: "#fff6e0", bis: zapf, schaum: true });
    return raus;
  }
  const fluessig = m.folge.filter((s) => ZUTATEN[s.z] && ZUTATEN[s.z].art !== "stueck" && s.cl > 0);
  let lagen = [...fluessig.filter((s) => s.z === "grenadine"), ...fluessig.filter((s) => s.z !== "grenadine")].map((s) => ({ farbe: ZUTATEN[s.z].farbe, cl: s.cl }));
  if (m.gemischt && lagen.length) lagen = [{ farbe: mischFarbe(m.drink.zutaten) || "#e8a92a", cl: lagen.reduce((s, x) => s + x.cl, 0) }];
  const raus = [];
  let summe = 0;
  for (const l of lagen) {
    summe += l.cl;
    raus.push({ farbe: l.farbe, bis: Math.min(1, summe / g.cl) });
  }
  return raus;
}

/** Füllstand des Glases (0…1, über 1 = übergelaufen). */
export function fuellstand(m) {
  const g = GLAESER[m.drink.glas];
  if (!g) return 0;
  if ((m.drink.zapfen || 0) > 0) return m.drink.zapfen;
  let cl = 0;
  for (const [z, v] of Object.entries(m.drink.zutaten)) if (ZUTATEN[z]?.art !== "stueck") cl += v;
  return cl / g.cl;
}

const zahl = (n) => String(Math.round(n * 10) / 10).replace(".", ",");
const genau = (ist, soll, toleranz) => Math.max(0, 1 - Math.abs(ist - soll) / (soll * toleranz));

/**
 * Das Rezept zu einer Bestellung mit Haken nach dem, was gerade im Glas ist (wie bis Runde 81 im Mixfenster).
 * → [{ key, text, wert, stand: "ok" | "offen" | "falsch" }]
 */
export function rezeptZeilen(rezeptId, drink, gemischt) {
  const r = REZEPTE[rezeptId];
  if (!r) return [];
  const zeilen = [];
  const zeile = (key, text, stand, wert = null) => zeilen.push({ key, text, wert, stand });
  zeile("glas", GLAESER[r.glas].name, drink.glas === r.glas ? "ok" : drink.glas ? "falsch" : "offen");
  if (r.eis) zeile("eis", EIS_NAMEN[r.eis], drink.eis === r.eis ? "ok" : drink.eis ? "falsch" : "offen");
  else if (drink.eis) zeile("eis", "Kein Eis", "falsch");
  if (r.zapfen !== null) {
    const stand = drink.zapfen || 0;
    const z = stand > 1.02 ? "falsch" : Math.abs(stand - r.zapfen) <= 0.05 ? "ok" : stand > r.zapfen ? "falsch" : "offen";
    zeile("zapfen", "Zapfen bis zum Strich", z, `${Math.round(stand * 100)} / ${Math.round(r.zapfen * 100)} %`);
  } else if ((drink.zapfen || 0) > 0.05) zeile("zapfen", "Kein Bier hinein", "falsch");
  for (const [id, soll] of Object.entries(r.zutaten)) {
    const ist = drink.zutaten[id] || 0;
    const info = ZUTATEN[id];
    if (info.art === "stueck") zeile(id, `${soll} × ${info.name}`, ist === soll ? "ok" : ist > soll ? "falsch" : "offen", ist ? `${ist}` : null);
    else {
      const a = genau(ist, soll, info.art === "sprit" ? 0.5 : 0.6);
      zeile(id, `${zahl(soll)} cl ${info.name}`, a >= 0.75 ? "ok" : ist > soll ? "falsch" : "offen", `${zahl(ist)} cl`);
    }
  }
  for (const id of Object.keys(drink.zutaten)) {
    if (Object.hasOwn(r.zutaten, id) || !(drink.zutaten[id] > 0)) continue;
    zeile(`x${id}`, `${ZUTATEN[id].name} gehört nicht hinein`, "falsch");
  }
  if (r.technik) zeile("technik", TECHNIK_NAMEN[r.technik], drink.technik === r.technik ? (gemischt ? "ok" : "offen") : drink.technik ? "falsch" : "offen");
  else if (drink.technik) zeile("technik", drink.technik === "shaken" ? "Nicht shaken" : "Nicht rühren", "falsch");
  for (const d of r.deko) zeile(`d${d}`, DEKO[d].name, drink.deko.includes(d) ? "ok" : "offen");
  for (const d of drink.deko) if (!r.deko.includes(d)) zeile(`dx${d}`, `${DEKO[d].name}: gehört nicht dran`, "falsch");
  return zeilen;
}

/** Wer eine Bestellung aufgegeben hat (Stammgast auf dem Hocker oder jemand aus dem Saal) — für Bon und Fadenkreuz. */
export const gastVon = (schicht, leute, b) => (b.gast !== null && b.gast !== undefined ? schicht?.gaeste?.find((g) => g.nr === b.gast)?.name || "Gast" : leute.find((p) => p.id === b.von)?.name || "Gast");
