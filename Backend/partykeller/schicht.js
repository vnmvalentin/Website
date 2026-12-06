// partykeller/schicht.js — Barkeeper-Schicht an der großen Bar im Saal (Runde 78, 4.12.2026; Nutzer wählte am 3.12.
// „Barkeeper-Schicht“ aus den Vorschlägen und ließ sie zuerst weg, weil sie groß ist; am 4.12.: „kannst du die
// barkeeper schichten umsetzen“).
//
// Wer an der Bar steht, kann hinter den Tresen gehen und eine Schicht übernehmen (höchstens SCHICHT.max Leute). Der
// Barkeeper macht dann Pause und setzt sich auf den letzten Hocker. Solange jemand Schicht hat:
//   - bestellen die Gäste im Saal an der großen Bar nicht mehr beim Barkeeper, sondern bei der Schicht: Ihre
//     Bestellung landet als Zettel bei ihr (bestellen). Kommt nach GEDULD_ECHT_MS nichts, springt der Barkeeper ein.
//   - kommen Stammgäste (vom Server erfundene Figuren) an die Hocker und bestellen von der Karte KARTE_GAST.
//   - mixt die Schicht im Fenster am Tresen (Seite: ui/SchichtTresen.jsx): Glas, Eis, Flaschen (gedrückt halten =
//     einschenken), Zapfhahn, Stücke, Shaker, Deko — und serviert. Der Server bewertet das Getränk gegen das Rezept
//     (bewerte) und zahlt Trinkgeld (trinkgeldFuer) in Kronkorken, mit eigener Tagesgrenze am Konto
//     (konto/kronkorken.js REGELN.tagTrinkgeld). Ohne Konto zählt es nur als Punkte für die Abrechnung.
//   - wer zu viel Schnaps hineingießt, macht das Getränk stärker (mal → keller.js schluck): eine Folge, kein Fehler.
//
// Rezepte und Zutaten stehen auch auf der Seite (Frontend pages/Partykeller/schicht.js) — gleich halten, der Test
// vergleicht. Zahlen und Rezepte von mir (Rückmeldung des Nutzers offen).
"use strict";

/**
 * Orte an der großen Bar (Frontend scene/saal.js BAR: Tresen bei x 16,4 von z −7,5 bis 3,5; Regal und Kühlschränke
 * ab x 18,6). hinter: wo man hinter dem Tresen stehen darf; plaetze: wo die Schicht anfängt (je Platz); vor: so weit
 * vor dem Tresen steht, wer Feierabend macht; hocker: die sieben Barhocker (x 15,15); pause: Hocker des Barkeepers.
 */
const SCHICHT = Object.freeze({
  hinter: Object.freeze({ x0: 17.2, x1: 18.25, z0: -7.1, z1: 3.1 }),
  plaetze: Object.freeze([Object.freeze({ x: 17.6, z: -2.0 }), Object.freeze({ x: 17.6, z: 1.0 })]),
  vor: 14.3,
  hocker: Object.freeze([-6.6, -5.07, -3.54, -2.01, -0.48, 1.05, 2.58].map((z) => Object.freeze({ x: 15.15, z }))),
  pause: 6, // der letzte Hocker gehört in der Pause dem Barkeeper
  max: 2,
  rauschMax: 4, // wer betrunkener ist, darf nicht hinter die Bar
  weit: 3, // wer weiter als so viele Meter neben dem Bereich hinter dem Tresen gemeldet wird, wurde weggesetzt → Feierabend
});

/** Gläser: cl = was hineinpasst (für die Anzeige des Füllstands). */
const GLAESER = Object.freeze({
  pint: { name: "Bierglas", cl: 50 },
  shot: { name: "Schnapsglas", cl: 4 },
  longdrink: { name: "Longdrinkglas", cl: 30 },
  schale: { name: "Cocktailschale", cl: 16 },
  hurricane: { name: "Hurricane-Glas", cl: 40 },
  trichter: { name: "Trichter", cl: 50 },
});

/** Eis: keins (null), Würfel oder gestoßen. */
const EIS = Object.freeze(["wuerfel", "crushed"]);

/**
 * Zutaten. art: "sprit" (Flasche, gedrückt halten, zählt für die Stärke), "saft" (Flasche, schneller), "stueck"
 * (Klick, ganze Stücke). Mengen in cl bzw. Stück.
 */
const ZUTATEN = Object.freeze({
  wodka: { name: "Wodka", art: "sprit" },
  rum: { name: "Weißer Rum", art: "sprit" },
  tequila: { name: "Tequila", art: "sprit" },
  pfeffi: { name: "Pfeffi", art: "sprit" },
  kaffeelikoer: { name: "Kaffeelikör", art: "sprit" },
  curacao: { name: "Blue Curaçao", art: "sprit" },
  osaft: { name: "Orangensaft", art: "saft" },
  ananas: { name: "Ananassaft", art: "saft" },
  kokos: { name: "Kokoscreme", art: "saft" },
  cola: { name: "Cola", art: "saft" },
  soda: { name: "Soda", art: "saft" },
  limo: { name: "Zitronenlimo", art: "saft" },
  espresso: { name: "Espresso", art: "saft" },
  grenadine: { name: "Grenadine", art: "saft" },
  limette: { name: "Limettenviertel", art: "stueck" },
  minze: { name: "Minze", art: "stueck" },
  zucker: { name: "Rohrzucker", art: "stueck" },
});

/** Deko obendrauf. */
const DEKO = Object.freeze({
  schirmchen: { name: "Schirmchen" },
  orange: { name: "Orangenscheibe" },
  kirsche: { name: "Cocktailkirsche" },
  minzzweig: { name: "Minzzweig" },
  bohnen: { name: "Kaffeebohnen" },
  ananasstueck: { name: "Ananasstück" },
});

/** Shaken oder rühren (null: im Glas gebaut, nichts davon). */
const TECHNIK = Object.freeze(["shaken", "ruehren"]);

/**
 * Rezepte. art: welches Getränk der Gast bekommt (keller.js GETRAENKE — Schlucke und Stärke kommen von dort); zapfen:
 * Füllstand des Zapfhahns (0…1, Schaum inklusive); zutaten in cl bzw. Stück.
 */
const REZEPTE = Object.freeze({
  bier: { name: "Bier", art: "bier", glas: "pint", eis: null, zapfen: 0.9, zutaten: {}, technik: null, deko: [] },
  kurzer: { name: "Kurzer", art: "kurzer", glas: "shot", eis: null, zapfen: null, zutaten: { pfeffi: 2 }, technik: null, deko: [] },
  trichter: { name: "Trichter", art: "trichter", glas: "trichter", eis: null, zapfen: 0.9, zutaten: {}, technik: null, deko: [] },
  mojito: { name: "Mojito", art: "cocktail", glas: "longdrink", eis: "crushed", zapfen: null, zutaten: { rum: 4, soda: 10, limette: 1, minze: 1, zucker: 1 }, technik: "ruehren", deko: ["minzzweig"] },
  sunrise: { name: "Tequila Sunrise", art: "cocktail", glas: "longdrink", eis: "wuerfel", zapfen: null, zutaten: { tequila: 4, osaft: 12, grenadine: 2 }, technik: null, deko: ["orange"] },
  cubalibre: { name: "Cuba Libre", art: "cocktail", glas: "longdrink", eis: "wuerfel", zapfen: null, zutaten: { rum: 4, cola: 14, limette: 1 }, technik: null, deko: [] },
  bluelagoon: { name: "Blue Lagoon", art: "cocktail", glas: "longdrink", eis: "wuerfel", zapfen: null, zutaten: { wodka: 4, curacao: 2, limo: 12 }, technik: null, deko: ["kirsche"] },
  espresso: { name: "Espresso Martini", art: "cocktail", glas: "schale", eis: null, zapfen: null, zutaten: { wodka: 4, kaffeelikoer: 2, espresso: 3 }, technik: "shaken", deko: ["bohnen"] },
  pinacolada: { name: "Piña Colada", art: "cocktail", glas: "hurricane", eis: "crushed", zapfen: null, zutaten: { rum: 4, kokos: 4, ananas: 10 }, technik: "shaken", deko: ["ananasstueck", "schirmchen"] },
});
/** Cocktails, die ein Gast an der Karte wählen kann, wenn jemand Schicht hat (Reihenfolge = Karte). */
const COCKTAILS = Object.freeze(["mojito", "sunrise", "cubalibre", "bluelagoon", "espresso", "pinacolada"]);
/** Name mit Artikel (für „Anna hat dir … gemacht“). */
const MIT_ARTIKEL = Object.freeze({ bier: "ein Bier", kurzer: "einen Kurzen", trichter: "einen Trichter", mojito: "einen Mojito", sunrise: "einen Tequila Sunrise", cubalibre: "einen Cuba Libre", bluelagoon: "eine Blue Lagoon", espresso: "einen Espresso Martini", pinacolada: "eine Piña Colada" });
/** Was Stammgäste bestellen, mit Gewicht (der Trichter geht nur zu zweit — den bestellen sie nicht). */
const KARTE_GAST = Object.freeze([["bier", 3], ["kurzer", 2], ["mojito", 1], ["sunrise", 1], ["cubalibre", 1], ["bluelagoon", 1], ["espresso", 1], ["pinacolada", 1]]);

/** Namen der Stammgäste (erfunden). */
const NAMEN = Object.freeze(["Jürgen", "Sabine", "Kevin", "Chantal", "Uwe", "Melli", "Dieter", "Lea", "Tobi", "Sandra", "Ali", "Ivana", "Rüdiger", "Jenny", "Marco", "Hanne", "Bernd", "Svenja", "Olli", "Gabi", "Deniz", "Klaus", "Nadine", "Paule", "Heike", "Murat", "Biggi", "Jonas", "Elif", "Horst", "Steffi", "Ronny"]);

/** Zeiten (ms). */
const ZEIT = Object.freeze({
  takt: 1000, // so oft schaut der Server nach Stammgästen und abgelaufenen Zetteln
  kommt: 2600, // so lange läuft ein Stammgast zu seinem Hocker; erst dann gilt die Bestellung
  geduld: 65000, // so lange wartet ein Stammgast am Anfang der Schicht …
  geduldMin: 45000, // … und höchstens so kurz, wenn es voll wird
  geduldEcht: 90000, // ein Gast aus dem Saal: danach springt der Barkeeper ein
  erster: 3500, // der erste Stammgast nach Schichtbeginn
  abstand: [12000, 21000], // Abstand zum nächsten Stammgast (zufällig dazwischen, wird mit der Zeit kürzer)
  trinkt: [20000, 32000], // so lange bleibt ein bedienter Stammgast sitzen
  geht: 3000, // so lange läuft er weg
  servieren: 1500, // frühestens so lange nach dem letzten Servieren derselben Person
  tut: 250, // Meldungen „was mache ich gerade“ höchstens so oft
  // so lange nach „an“ zählen Ortsmeldungen von vor dem Tresen nicht als Weglaufen: Sie können noch unterwegs gewesen
  // sein, bevor der Browser vom neuen Platz wusste (man bleibt dann einfach auf seinem Platz)
  anlauf: 2500,
});
/** So viele Stammgäste sitzen höchstens zugleich da: mit einer Person Schicht / mit zweien. */
const GAESTE_MAX = Object.freeze([0, 3, 5]);

// ── Bewertung ─────────────────────────────────────────────────────────────────────────────────────────────────

const zahlIn = (v, lo, hi) => (typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null);

/**
 * Beliebige Eingabe → sauberes Getränk oder null. { glas, eis, zapfen, zutaten: { id: Menge }, technik, deko: [id] }
 */
function sauberDrink(roh) {
  if (!roh || typeof roh !== "object") return null;
  if (!Object.hasOwn(GLAESER, roh.glas)) return null;
  const zutaten = {};
  if (roh.zutaten && typeof roh.zutaten === "object") {
    for (const [id, m] of Object.entries(roh.zutaten)) {
      if (!Object.hasOwn(ZUTATEN, id)) continue;
      const menge = zahlIn(m, 0, ZUTATEN[id].art === "stueck" ? 9 : 60);
      if (menge) zutaten[id] = Math.round(menge * 10) / 10;
    }
  }
  const deko = Array.isArray(roh.deko) ? [...new Set(roh.deko.filter((d) => Object.hasOwn(DEKO, d)))].slice(0, 6) : [];
  return {
    glas: roh.glas,
    eis: EIS.includes(roh.eis) ? roh.eis : null,
    zapfen: zahlIn(roh.zapfen, 0, 1.2) || 0,
    zutaten,
    technik: TECHNIK.includes(roh.technik) ? roh.technik : null,
    deko,
  };
}

const genau = (ist, soll, toleranz) => Math.max(0, 1 - Math.abs(ist - soll) / (soll * toleranz));
const zahlText = (n) => String(Math.round(n * 10) / 10).replace(".", ",");

/** Note 0…100 → Sterne 1…5. */
const sterneVon = (note) => (note >= 90 ? 5 : note >= 75 ? 4 : note >= 55 ? 3 : note >= 35 ? 2 : 1);

/**
 * Getränk gegen Rezept: → { note 0…100, sterne 1…5, fehler: [Text], mal }. Punkte: Glas 15, Eis 10, Zutaten 50 (bei
 * Bier und Trichter: Zapfen), Technik 10, Deko 15. mal: wie viel stärker als vorgesehen (Schnaps ist / soll, 0,5…1,6;
 * ohne Schnaps im Rezept 1) — keller.js schluck nimmt die Stärke damit mal.
 */
function bewerte(rezeptId, roh) {
  const r = REZEPTE[rezeptId];
  const d = sauberDrink(roh);
  if (!r || !d) return { note: 0, sterne: 1, fehler: ["Da ist nichts im Glas."], mal: 1 };
  const fehler = [];
  let note = 0;
  // Glas
  if (d.glas === r.glas) note += 15;
  else fehler.push(`Falsches Glas — gehört ${r.glas === "schale" ? "in die" : r.glas === "trichter" ? "in den" : "ins"} ${GLAESER[r.glas].name}.`);
  // Eis
  if (d.eis === r.eis) note += 10;
  else fehler.push(r.eis === null ? "Da gehört kein Eis hinein." : d.eis === null ? `Eis fehlt (${r.eis === "crushed" ? "gestoßen" : "Würfel"}).` : `Anderes Eis — ${r.eis === "crushed" ? "gestoßen" : "Würfel"}.`);
  // Zutaten bzw. Zapfen
  if (r.zapfen !== null) {
    const stand = d.zapfen || 0;
    let a;
    if (stand > 1.02) {
      a = 0.2;
      fehler.push("Übergelaufen.");
    } else {
      a = Math.abs(stand - r.zapfen) <= 0.05 ? 1 : Math.max(0, 1 - (Math.abs(stand - r.zapfen) - 0.05) / 0.3);
      if (a < 0.8) fehler.push(stand < r.zapfen ? "Zu wenig gezapft." : "Zu viel Schaum.");
    }
    note += 50 * a;
    const fremd = Object.keys(d.zutaten);
    if (fremd.length) {
      note -= 10 * fremd.length;
      fehler.push(`Das gehört nicht ins Bier: ${fremd.map((z) => ZUTATEN[z].name).join(", ")}.`);
    }
  } else {
    const soll = Object.entries(r.zutaten);
    const jeZutat = 50 / soll.length;
    for (const [z, m] of soll) {
      const ist = d.zutaten[z] || 0;
      if (!ist) {
        fehler.push(`${ZUTATEN[z].name} fehlt.`);
        continue;
      }
      const stueck = ZUTATEN[z].art === "stueck";
      const a = stueck ? (ist === m ? 1 : 0.4) : genau(ist, m, ZUTATEN[z].art === "sprit" ? 0.5 : 0.6);
      note += jeZutat * a;
      if (a < 0.75) fehler.push(stueck ? `${ZUTATEN[z].name}: ${zahlText(ist)} statt ${m}.` : `${ZUTATEN[z].name}: ${zahlText(ist)} statt ${m} cl.`);
    }
    if (d.zapfen > 0.05) {
      note -= 10;
      fehler.push("Bier hat in dem Glas nichts verloren.");
    }
    for (const z of Object.keys(d.zutaten)) {
      if (Object.hasOwn(r.zutaten, z)) continue;
      note -= 8;
      fehler.push(`${ZUTATEN[z].name} gehört nicht hinein.`);
    }
  }
  // Technik
  if (d.technik === r.technik) note += 10;
  else fehler.push(r.technik === null ? (d.technik === "shaken" ? "Nicht shaken — einfach im Glas bauen." : "Nicht rühren — einfach im Glas bauen.") : r.technik === "shaken" ? "Gehört geshakt." : "Gehört gerührt.");
  // Deko
  if (!r.deko.length) {
    if (d.deko.length) {
      note += 10;
      fehler.push("Ohne Deko.");
    } else note += 15;
  } else {
    for (const k of r.deko) {
      if (d.deko.includes(k)) note += 15 / r.deko.length;
      else fehler.push(`Deko fehlt: ${DEKO[k].name}.`);
    }
    const zuviel = d.deko.filter((k) => !r.deko.includes(k)).length;
    note -= 4 * zuviel;
  }
  note = Math.round(Math.max(0, Math.min(100, note)));
  // Stärke: wie viel Schnaps im Verhältnis zum Rezept (nur, wo es Schnaps gibt)
  let mal = 1;
  const sollSprit = Object.entries(r.zutaten).filter(([z]) => ZUTATEN[z].art === "sprit").reduce((s, [, m]) => s + m, 0);
  if (sollSprit > 0) {
    const istSprit = Object.entries(d.zutaten).filter(([z]) => ZUTATEN[z].art === "sprit").reduce((s, [, m]) => s + m, 0);
    mal = Math.round(Math.max(0.5, Math.min(1.6, istSprit / sollSprit)) * 10) / 10;
  }
  return { note, sterne: sterneVon(note), fehler, mal };
}

/**
 * Trinkgeld in Kronkorken für ein serviertes Getränk. schnell: in der ersten Hälfte der Wartezeit serviert; serie: so
 * viele Getränke mit mindestens vier Sternen hintereinander (dieses mitgezählt) — jedes fünfte gibt zwei extra.
 */
function trinkgeldFuer(sterne, schnell = false, serie = 0) {
  let kk = sterne >= 5 ? 3 : sterne === 4 ? 2 : sterne === 3 ? 1 : 0;
  if (kk && schnell) kk += 1;
  if (sterne >= 4 && serie > 0 && serie % 5 === 0) kk += 2;
  return kk;
}

/** Zufällige Bestellung eines Stammgasts (random: 0 ≤ x < 1). */
function gastBestellt(random) {
  const summe = KARTE_GAST.reduce((s, [, w]) => s + w, 0);
  let x = random() * summe;
  for (const [id, w] of KARTE_GAST) {
    x -= w;
    if (x < 0) return id;
  }
  return KARTE_GAST[0][0];
}

/** Rezept zur Bestellung an der Karte (art aus GETRAENKE; beim Cocktail die Sorte, ohne Sorte eine zufällige). */
function rezeptFuer(art, sorte, random = Math.random) {
  if (art === "cocktail") return COCKTAILS.includes(sorte) ? sorte : COCKTAILS[Math.floor(random() * COCKTAILS.length)];
  return Object.hasOwn(REZEPTE, art) && !COCKTAILS.includes(art) ? art : null;
}

/** Liegt ein Punkt hinter dem Tresen (mit Rand)? */
const hinterBar = (x, z, rand = 0) => x >= SCHICHT.hinter.x0 - rand && x <= SCHICHT.hinter.x1 + rand && z >= SCHICHT.hinter.z0 - rand && z <= SCHICHT.hinter.z1 + rand;

// ── Ablauf im Saal ──────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Die Schicht im Saal. Wird von keller.js angelegt; alles, was Personen und Gläser angeht, geht über die
 * mitgegebenen Funktionen (gleiche Regeln wie beim Barkeeper).
 *   send(socketId, ereignis, daten), now(), random(), verbunden(room), hinweis(room, text), lebt(room),
 *   ortMelden(room, p), sendenAlle(room) (ganzer Saalstand), kontoVon(room, p) (Konto-ID oder null),
 *   trinkgeld(kontoId, menge) → { gutgeschrieben, stand } | null,
 *   gibGlas(room, p, glas, vonId) (Glas in die Hand und an alle), rauschVon(p) (Stufe jetzt), kannGlas(p)
 */
function createSchicht({ send, now, random, verbunden, hinweis, lebt, ortMelden, sendenAlle, kontoVon, trinkgeld, gibGlas, rauschVon, kannGlas }) {
  const stand = (room) => room.schicht || null;
  const leuteIn = (room) => room.leute.filter((q) => q.schicht && q.connected);
  const aktiv = (room) => !!room.schicht && room.leute.some((q) => q.schicht);

  function sicht(room) {
    const st = stand(room);
    if (!st) return null;
    return {
      rev: st.rev,
      angelegt: st.angelegt, // (zusammen mit rev: welcher Stand neuer ist — rev beginnt bei jeder neuen Schicht von vorn)
      leute: room.leute.filter((q) => q.schicht).map((q) => ({ id: q.id, slot: q.schicht.slot, seit: q.schicht.seit, gedient: q.schicht.gedient, serie: q.schicht.serie })),
      // (haus: Geheimnis Hausdrink — steht nie im Zettel; die Schicht mixt, was bestellt wurde)
      bestellungen: st.bestellungen.map(({ nr, von, gast, rezept, ab, bis }) => ({ nr, von, gast, rezept, ab, bis })),
      gaeste: st.gaeste.map(({ nr, hocker, name, look, ab, zustand, bis, sterne }) => ({ nr, hocker, name, look, ab, zustand, bis, sterne: sterne ?? null })),
      pause: aktiv(room),
    };
  }
  function melden(room) {
    const st = stand(room);
    if (!st) return;
    st.rev += 1;
    const s = sicht(room);
    for (const q of verbunden(room)) send(q.socketId, "pk:schicht", { ...s, serverNow: now() });
  }
  const fx = (room, daten) => {
    for (const q of verbunden(room)) send(q.socketId, "pk:schichtfx", { ...daten, serverNow: now() });
  };

  function uhrAn(room) {
    const st = stand(room);
    if (!st || st.uhr) return;
    st.uhr = setInterval(() => {
      if (!lebt(room)) {
        clearInterval(st.uhr);
        st.uhr = null;
        return;
      }
      takt(room);
    }, ZEIT.takt);
    st.uhr.unref?.();
  }
  function uhrAus(room) {
    const st = stand(room);
    if (st?.uhr) clearInterval(st.uhr);
    if (st) st.uhr = null;
  }

  /** Abstand zum nächsten Stammgast: wird mit der Dauer der Schicht kürzer (nach 7 Minuten gut halb so lang). */
  function naechsterAbstand(room) {
    const st = stand(room);
    const minuten = (now() - st.seit) / 60000;
    const tempo = Math.max(0.55, 1 - minuten * 0.065);
    return (ZEIT.abstand[0] + random() * (ZEIT.abstand[1] - ZEIT.abstand[0])) * tempo;
  }
  const geduldJetzt = (room) => Math.max(ZEIT.geduldMin, ZEIT.geduld - ((now() - stand(room).seit) / 60000) * 3000);

  /** Hinter die Bar: eine Schicht übernehmen. */
  function an(room, p) {
    if (p.schicht) return { ok: true, schon: true };
    const t = now();
    if (rauschVon(p) >= SCHICHT.rauschMax) return { ok: false, error: "Der Barkeeper lacht: So lässt er dich nicht an die Flaschen." };
    if (p.glas) return { ok: false, error: "Trink erst aus — mit vollem Glas geht keiner hinter die Bar." };
    room.schicht ||= { rev: 0, angelegt: t, seit: t, bestellungen: [], gaeste: [], naechsteNr: 0, naechsterGastAb: 0, uhr: null };
    const st = stand(room);
    const belegt = new Set(room.leute.filter((q) => q.schicht).map((q) => q.schicht.slot));
    if (belegt.size >= SCHICHT.max) return { ok: false, error: "Hinter der Bar ist schon voll — zwei reichen." };
    const slot = belegt.has(0) ? 1 : 0;
    if (!belegt.size) {
      st.seit = t;
      st.naechsterGastAb = t + ZEIT.erster;
    }
    p.schicht = { slot, seit: t, gedient: 0, sterneSumme: 0, trinkgeld: 0, punkte: 0, serie: 0, beste: 0, servAb: 0, tutAb: 0 };
    const pl = SCHICHT.plaetze[slot];
    p.ort = { x: pl.x, z: pl.z, r: Math.PI * 1.5 }; // Blick über den Tresen in den Saal (−x)
    ortMelden(room, p);
    uhrAn(room);
    sendenAlle(room);
    melden(room);
    hinweis(room, `${p.name} steht jetzt hinter der Bar.`);
    return { ok: true, slot, ort: p.ort };
  }

  /** Feierabend: zurück vor den Tresen, Abrechnung. grund: "selbst" | "weg" (weggesetzt) | "geht" (verlässt den Saal) */
  function aus(room, p, grund = "selbst") {
    if (!p.schicht) return { ok: true, schon: true };
    const s = p.schicht;
    p.schicht = null;
    const abrechnung = {
      gedient: s.gedient,
      schnitt: s.gedient ? Math.round((s.sterneSumme / s.gedient) * 10) / 10 : 0,
      trinkgeld: s.trinkgeld,
      punkte: s.punkte,
      beste: s.beste,
      minuten: Math.max(0, Math.round((now() - s.seit) / 60000)),
    };
    if (grund === "selbst" && p.ort) {
      p.ort = { x: SCHICHT.vor, z: Math.max(-7.0, Math.min(3.0, p.ort.z)), r: Math.PI * 1.5 };
      ortMelden(room, p);
    }
    const st = stand(room);
    if (st && !room.leute.some((q) => q.schicht)) {
      // die letzte Person geht: Stammgäste gehen auch (ohne Ärger), Gäste aus dem Saal bedient der Barkeeper
      const t = now();
      for (const g of st.gaeste) if (g.zustand !== "geht") Object.assign(g, { zustand: "geht", bis: t + ZEIT.geht, feierabend: true });
      for (const b of st.bestellungen.filter((x) => x.von !== null)) chefBedient(room, b, false);
      st.bestellungen = [];
    }
    if (grund !== "geht") sendenAlle(room);
    melden(room);
    if (p.connected && p.socketId) send(p.socketId, "pk:feierabend", abrechnung);
    if (grund !== "geht") hinweis(room, `${p.name} hat Feierabend.`);
    return { ok: true, abrechnung };
  }

  /** Der Barkeeper springt ein: ein Gast aus dem Saal bekommt sein Getränk von ihm (ohne Bewertung). */
  function chefBedient(room, b, zuLangsam = true) {
    const st = stand(room);
    st.bestellungen = st.bestellungen.filter((x) => x !== b);
    const gast = room.leute.find((q) => q.id === b.von && q.connected);
    if (!gast) return;
    gast.bestellung = null;
    if (!kannGlas(gast)) return;
    const r = REZEPTE[b.rezept];
    gibGlas(room, gast, { art: b.haus ? "haus" : r.art, ...(r.art === "cocktail" && !b.haus ? { sorte: b.rezept } : {}) }, null);
    if (gast.socketId) send(gast.socketId, "pk:hinweis", { text: zuLangsam ? "Das hat gedauert — der Barkeeper hat dir selbst eingeschenkt." : "Feierabend hinter der Bar — der Barkeeper hat dir eingeschenkt." });
    if (zuLangsam) {
      for (const q of leuteIn(room)) {
        q.schicht.serie = 0;
        send(q.socketId, "pk:hinweis", { text: `Zu langsam — der Barkeeper hat ${gast.name} bedient.` });
      }
    }
  }

  /**
   * Ein Gast aus dem Saal bestellt an der großen Bar, während jemand Schicht hat (keller.js trinken). → Antwort für
   * den Gast. haus: die Bestellfolge des Hausdrinks stimmt (Geheimnis — die Schicht sieht es nicht).
   */
  function bestellen(room, p, art, sorte, haus) {
    const st = stand(room);
    if (p.bestellung && st.bestellungen.some((b) => b.nr === p.bestellung)) return { ok: false, error: "Deine Bestellung kommt gleich." };
    const rezept = rezeptFuer(art, sorte, random);
    if (!rezept) return { ok: false, error: "Das hat die Bar nicht." };
    const t = now();
    st.naechsteNr += 1;
    const b = { nr: st.naechsteNr, von: p.id, gast: null, rezept, ab: t, bis: t + ZEIT.geduldEcht, haus: !!haus };
    st.bestellungen.push(b);
    p.bestellung = b.nr;
    melden(room);
    const wer = leuteIn(room).map((q) => q.name);
    return { ok: true, bestellt: true, nr: b.nr, rezept, schicht: wer };
  }

  /** Was die Schicht gerade tut (für die Figur: shaken, zapfen, gießen, rühren) — nur weiterreichen. */
  const TUT = new Set(["shaken", "zapfen", "giessen", "ruehren", "stueck", null]);
  function tut(room, p, was) {
    if (!p.schicht) return { ok: false };
    const w = was === undefined ? null : was;
    if (!TUT.has(w)) return { ok: false };
    const t = now();
    if (t < p.schicht.tutAb && w !== null) return { ok: true, still: true };
    p.schicht.tutAb = t + ZEIT.tut;
    p.schicht.tut = w;
    for (const q of verbunden(room)) if (q !== p) send(q.socketId, "pk:schichtfx", { art: "tut", wer: p.id, was: w, serverNow: t });
    return { ok: true };
  }

  /** Servieren: Getränk zu Zettel nr. Bewertet, zahlt Trinkgeld, gibt dem Gast das Glas. */
  function servieren(room, p, daten) {
    if (!p.schicht) return { ok: false, error: "Du hast gerade keine Schicht." };
    const st = stand(room);
    const t = now();
    if (t < p.schicht.servAb) return { ok: false, error: "Langsam — eins nach dem anderen." };
    const b = st.bestellungen.find((x) => x.nr === daten.nr);
    if (!b) return { ok: false, error: "Den Zettel gibt es nicht mehr." };
    const drink = sauberDrink(daten.drink);
    if (!drink) return { ok: false, error: "Erst ein Glas nehmen." };
    const gastEcht = b.von !== null ? room.leute.find((q) => q.id === b.von && q.connected) : null;
    const stamm = b.gast !== null ? st.gaeste.find((g) => g.nr === b.gast) : null;
    if (!gastEcht && !stamm) {
      st.bestellungen = st.bestellungen.filter((x) => x !== b);
      melden(room);
      return { ok: false, error: "Der Gast ist schon weg." };
    }
    if (stamm && t < b.ab) return { ok: false, error: `${stamm.name} sitzt noch nicht.` };
    p.schicht.servAb = t + ZEIT.servieren;
    const urteil = bewerte(b.rezept, drink);
    const s = p.schicht;
    s.gedient += 1;
    s.sterneSumme += urteil.sterne;
    s.serie = urteil.sterne >= 4 ? s.serie + 1 : 0;
    s.beste = Math.max(s.beste, s.serie);
    const schnell = t - Math.max(b.ab, 0) <= (b.bis - b.ab) / 2;
    const kk = trinkgeldFuer(urteil.sterne, schnell, s.serie);
    s.punkte += kk;
    let gutgeschrieben = 0;
    let kkStand = null;
    const konto = kk > 0 ? kontoVon(room, p) : null;
    if (konto) {
      try {
        const r = trinkgeld(konto, kk);
        gutgeschrieben = r?.gutgeschrieben || 0;
        kkStand = r?.stand ?? null;
      } catch (e) {
        console.error("[partykeller] Trinkgeld:", e?.message || e);
      }
    }
    s.trinkgeld += gutgeschrieben;
    st.bestellungen = st.bestellungen.filter((x) => x !== b);
    const r = REZEPTE[b.rezept];
    let einen = false;
    if (stamm) {
      Object.assign(stamm, { zustand: "trinkt", bis: t + ZEIT.trinkt[0] + random() * (ZEIT.trinkt[1] - ZEIT.trinkt[0]), sterne: urteil.sterne });
      // „Und einen für dich!“ — nach einem perfekten Getränk gibt ab und zu ein Stammgast der Schicht einen aus
      if (urteil.sterne === 5 && random() < 0.12 && kannGlas(p) && !p.glas && rauschVon(p) < SCHICHT.rauschMax) {
        gibGlas(room, p, { art: "kurzer" }, null);
        einen = true;
      }
    } else if (gastEcht) {
      gastEcht.bestellung = null;
      if (kannGlas(gastEcht)) {
        const glas = { art: b.haus ? "haus" : r.art };
        if (r.art === "cocktail" && !b.haus) glas.sorte = b.rezept;
        if (urteil.mal !== 1) glas.mal = urteil.mal;
        gibGlas(room, gastEcht, glas, p.id);
        const staerke = urteil.mal >= 1.3 ? " Ziemlich stark!" : urteil.mal <= 0.7 ? " Recht dünn." : "";
        send(gastEcht.socketId, "pk:hinweis", { text: `${p.name} hat dir ${b.haus ? "etwas anderes als bestellt" : MIT_ARTIKEL[b.rezept] || r.name} gemacht — ${"★".repeat(urteil.sterne)}${"☆".repeat(5 - urteil.sterne)}.${staerke}` });
      }
    }
    fx(room, { art: "serviert", wer: p.id, nr: b.nr, gast: stamm ? stamm.nr : null, an: gastEcht ? gastEcht.id : null, hocker: stamm ? stamm.hocker : null, sterne: urteil.sterne, kk, einen });
    if (kkStand !== null && gutgeschrieben > 0) send(p.socketId, "pk:kronkorken", { stand: kkStand, plus: gutgeschrieben });
    melden(room);
    return { ok: true, ...urteil, kk, gutgeschrieben, konto: !!konto, serie: s.serie, einen, gast: stamm ? stamm.name : gastEcht ? gastEcht.name : null };
  }

  /** Jede Sekunde, solange es eine Schicht gibt: Stammgäste kommen und gehen, Zettel laufen ab. */
  function takt(room) {
    const st = stand(room);
    if (!st) return;
    const t = now();
    let neu = false;
    const leute = leuteIn(room);
    // abgelaufene Zettel: Stammgast geht sauer, Gast aus dem Saal bekommt es vom Barkeeper
    for (const b of [...st.bestellungen]) {
      if (t < b.bis) continue;
      neu = true;
      if (b.von !== null) {
        chefBedient(room, b, true);
        continue;
      }
      st.bestellungen = st.bestellungen.filter((x) => x !== b);
      const g = st.gaeste.find((x) => x.nr === b.gast);
      if (g) {
        Object.assign(g, { zustand: "geht", bis: t + ZEIT.geht, sterne: 0 });
        fx(room, { art: "sauer", gast: g.nr, hocker: g.hocker });
        for (const q of leute) {
          q.schicht.serie = 0;
          send(q.socketId, "pk:hinweis", { text: `${g.name} ist sauer gegangen.` });
        }
      }
    }
    // bediente Stammgäste trinken aus und gehen; wer weg ist, ist weg
    for (const g of st.gaeste) {
      if (g.zustand === "trinkt" && t >= g.bis) {
        Object.assign(g, { zustand: "geht", bis: t + ZEIT.geht });
        neu = true;
      }
    }
    const vorher = st.gaeste.length;
    st.gaeste = st.gaeste.filter((g) => !(g.zustand === "geht" && t >= g.bis));
    if (st.gaeste.length !== vorher) neu = true;
    // neue Stammgäste: nur mit Schicht, nur an freie Hocker (der letzte gehört dem Barkeeper in der Pause)
    if (leute.length && t >= st.naechsterGastAb) {
      const da = st.gaeste.filter((g) => g.zustand !== "geht").length;
      const frei = SCHICHT.hocker.map((_, i) => i).filter((i) => i !== SCHICHT.pause && !st.gaeste.some((g) => g.hocker === i));
      if (da < GAESTE_MAX[Math.min(2, leute.length)] && frei.length) {
        st.naechsteNr += 1;
        const nr = st.naechsteNr;
        const hocker = frei[Math.floor(random() * frei.length)];
        const name = NAMEN[Math.floor(random() * NAMEN.length)];
        const look = Math.floor(random() * 1e6);
        const rezept = gastBestellt(random);
        const ab = t + ZEIT.kommt;
        st.gaeste.push({ nr, hocker, name, look, ab: t, zustand: "wartet", bis: null, sterne: null });
        st.bestellungen.push({ nr, von: null, gast: nr, rezept, ab, bis: ab + geduldJetzt(room) });
        neu = true;
      }
      st.naechsterGastAb = t + naechsterAbstand(room);
    }
    // niemand mehr da und alle gegangen: Uhr aus, Stand weg
    if (!leute.length && !st.gaeste.length && !st.bestellungen.length) {
      uhrAus(room);
      room.schicht = null;
      for (const q of verbunden(room)) send(q.socketId, "pk:schicht", null);
      return;
    }
    if (neu) melden(room);
  }

  /** keller.js ort: Wer Schicht hat, bleibt hinter dem Tresen. → der erlaubte Ort, oder null = wurde weggesetzt (Feierabend). */
  function grenze(p, x, z, e = 0) {
    if (!p.schicht) return { x, z };
    if (e || !hinterBar(x, z, SCHICHT.weit)) {
      if (now() - p.schicht.seit >= ZEIT.anlauf) return null;
      const pl = SCHICHT.plaetze[p.schicht.slot];
      return { x: pl.x, z: pl.z };
    }
    return { x: Math.max(SCHICHT.hinter.x0, Math.min(SCHICHT.hinter.x1, x)), z: Math.max(SCHICHT.hinter.z0, Math.min(SCHICHT.hinter.z1, z)) };
  }

  /** Jemand verlässt den Saal (oder die Verbindung ist weg): Schicht zu Ende, eigene Bestellung weg. */
  function verlassen(room, p) {
    if (p.schicht) aus(room, p, "geht");
    const st = stand(room);
    if (st && p.bestellung) {
      st.bestellungen = st.bestellungen.filter((b) => b.von !== p.id);
      p.bestellung = null;
      melden(room);
    }
  }

  /** pk:schicht { art: "an" | "aus" | "servieren" { nr, drink } | "tut" { was } } */
  function aktion(room, p, daten = {}) {
    if (daten.art === "an") return an(room, p);
    if (daten.art === "aus") return aus(room, p, "selbst");
    if (daten.art === "servieren") return servieren(room, p, daten);
    if (daten.art === "tut") return tut(room, p, daten.was);
    return { ok: false, error: "Unbekannt." };
  }

  return { aktiv, sicht, aktion, bestellen, grenze, verlassen, aus, takt, uhrAus };
}

module.exports = { SCHICHT, GLAESER, EIS, ZUTATEN, DEKO, TECHNIK, REZEPTE, COCKTAILS, KARTE_GAST, NAMEN, ZEIT, GAESTE_MAX, sauberDrink, bewerte, sterneVon, trinkgeldFuer, gastBestellt, rezeptFuer, hinterBar, createSchicht };
