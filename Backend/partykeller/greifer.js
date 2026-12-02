// partykeller/greifer.js — der Greifautomat im Spaßraum (Runde 38). Rein, ohne Netz und Zeitgeber.
//
// Eine Person steht davor und fährt den Greifer mit der Maus oder WASD über die Kuscheltiere (die Stelle schickt ihr
// Browser, der Server reicht sie an die anderen weiter). Mit Klick oder Leertaste fällt er — spätestens nach ZEIT_MS.
// Ob er etwas fängt, entscheidet der Server sofort beim Fallen: je näher an einem Tier, desto eher; manchmal rutscht
// es beim Hochziehen wieder heraus (wie bei echten Automaten). Der Ablauf danach ist eine feste Zeitleiste ab dem
// Fallen (ABLAUF), die jeder Browser gleich abspielt: hinunter, zugreifen, hoch, zur Klappe, loslassen. Am Ende
// bekommt der Gewinner das Tier in die Hand.
// (Frontend: pages/Partykeller/spassSpiele.js GREIFER_FELD, PLUESCH_ORTE, GREIF_ABLAUF gleich halten.)

/** Fahrbereich des Greifers im Automaten (Meter ab der Mitte; x nach rechts, z nach vorn zum Spieler). */
const FELD = { x0: -0.5, x1: 0.5, z0: -0.45, z1: 0.45 };
/** Wo er losfährt und am Ende loslässt: über der Klappe vorn rechts. */
const KLAPPE = { x: 0.38, z: 0.33 };
/** Plätze der Tiere im Haufen (3 × 3, links und hinten — die Klappe liegt vorn rechts). */
const ORTE = [];
for (let i = 0; i < 3; i += 1) for (let k = 0; k < 3; k += 1) ORTE.push({ x: -0.38 + k * 0.27 + (i % 2) * 0.06, z: -0.32 + i * 0.25 });
/** Tiere (Nummern der Sache für die Hand, Frontend teile.js: 14 Bär, 15 Hase, 16 Ente). */
const TIERE = [14, 15, 16];
/** Zeitleiste ab dem Fallen in ms: hinunter, zu, hoch, (rutscht bei), zur Klappe, auf, fertig. */
const ABLAUF = { runter: 1400, zu: 2000, hoch: 3400, rutscht: 2900, fahrt: 5000, auf: 5500, ende: 6200 };
const ZEIT_MS = 25000; // so lange darf man fahren, dann fällt er von selbst
const NACHFUELLEN_AB = 3; // sind weniger Tiere da, kommt ein neuer Schwung

function fuelle(random) {
  return ORTE.map(() => TIERE[Math.floor(random() * TIERE.length)]);
}
function neu(random) {
  return { id: null, name: "", ab: 0, x: KLAPPE.x, z: KLAPPE.z, faellt: null, tiere: fuelle(random), nr: 0 };
}

/** Jemand stellt sich davor. → false, wenn schon jemand spielt. */
function start(g, id, name, jetzt) {
  if (g.id !== null && g.id !== id) return false;
  g.id = id;
  g.name = name;
  g.ab = jetzt;
  g.x = KLAPPE.x;
  g.z = KLAPPE.z;
  g.faellt = null;
  g.nr += 1;
  return true;
}

/** Wohin der Greifer soll (nur solange er noch nicht fällt). */
function ziel(g, x, z) {
  if (g.faellt || !Number.isFinite(x) || !Number.isFinite(z)) return false;
  g.x = Math.round(Math.max(FELD.x0, Math.min(FELD.x1, x)) * 1000) / 1000;
  g.z = Math.round(Math.max(FELD.z0, Math.min(FELD.z1, z)) * 1000) / 1000;
  return true;
}

/**
 * Er fällt an der jetzigen Stelle. Fängt er etwas? Das nächste Tier zählt: ganz nah meist ja, ein Stück daneben
 * manchmal, sonst nie; ein Teil der Fänge rutscht beim Hochziehen wieder heraus. → g.faellt { ab, x, z, platz (−1 =
 * keiner), tier, rutscht }
 */
function fallen(g, jetzt, random) {
  if (g.faellt) return g.faellt;
  let platz = -1;
  let nah = Infinity;
  ORTE.forEach((o, i) => {
    const d = Math.hypot(o.x - g.x, o.z - g.z);
    if (g.tiere[i] && d < nah) {
      nah = d;
      platz = i;
    }
  });
  let fang = false;
  let rutscht = false;
  if (platz >= 0) {
    const w = random();
    if (nah < 0.07) {
      fang = w < 0.62;
      rutscht = !fang && w < 0.86;
    } else if (nah < 0.13) {
      fang = w < 0.25;
      rutscht = !fang && w < 0.6;
    }
  }
  g.faellt = { ab: jetzt, x: g.x, z: g.z, platz: fang || rutscht ? platz : -1, tier: platz >= 0 ? g.tiere[platz] : 0, fang, rutscht };
  // ein gefangenes Tier ist ab jetzt nicht mehr im Haufen (es hängt im Greifer)
  if (fang) g.tiere[platz] = 0;
  return g.faellt;
}

/** Ist die Runde vorbei? → das gewonnene Tier (Nummer) oder 0; danach ist der Automat wieder frei. */
function fertig(g, jetzt, random) {
  if (!g.faellt || jetzt < g.faellt.ab + ABLAUF.ende) return null;
  const gewinn = g.faellt.fang ? g.faellt.tier : 0;
  g.id = null;
  g.name = "";
  g.faellt = null;
  g.x = KLAPPE.x;
  g.z = KLAPPE.z;
  if (g.tiere.filter(Boolean).length < NACHFUELLEN_AB) g.tiere = fuelle(random);
  return gewinn;
}

/** Jemand geht weg, bevor der Greifer fällt: frei für den Nächsten. */
function verlasse(g, id) {
  if (g.id !== id || g.faellt) return false;
  g.id = null;
  g.name = "";
  g.x = KLAPPE.x;
  g.z = KLAPPE.z;
  return true;
}

/** Was alle sehen. */
const sicht = (g) => ({ id: g.id, name: g.name, ab: g.ab, x: g.x, z: g.z, faellt: g.faellt ? { ...g.faellt } : null, tiere: [...g.tiere], nr: g.nr });

module.exports = { FELD, KLAPPE, ORTE, TIERE, ABLAUF, ZEIT_MS, neu, start, ziel, fallen, fertig, verlasse, sicht };
