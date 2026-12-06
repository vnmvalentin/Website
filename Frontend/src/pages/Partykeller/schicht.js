// schicht.js — Barkeeper-Schicht an der großen Bar (Runde 78, 4.12.2026): Rezepte, Zutaten, Gläser, Bewertung und
// Orte, die Seite und Server teilen. Der Server entscheidet (Backend/partykeller/schicht.js, gleiche Namen und Werte —
// der Server-Test vergleicht REZEPTE, Zutaten, Orte und die Bewertung). Dazu nur hier: Farben, wie schnell eine
// Flasche läuft, und was die Stammgäste sagen. Rein, ohne React und three.js.

/** Orte an der großen Bar (wie Backend schicht.js SCHICHT; Tresen scene/saal.js BAR bei x 16,4, z −7,5 … 3,5). */
export const SCHICHT = {
  hinter: { x0: 17.2, x1: 18.25, z0: -7.1, z1: 3.1 },
  plaetze: [{ x: 17.6, z: -2.0 }, { x: 17.6, z: 1.0 }],
  vor: 14.3,
  hocker: [-6.6, -5.07, -3.54, -2.01, -0.48, 1.05, 2.58].map((z) => ({ x: 15.15, z })),
  pause: 6,
  max: 2,
  rauschMax: 4,
  weit: 3,
};
/** Sitzhöhe der Barhocker (Oberkante Polster, scene/saal.js: Polster 0,1 dick bei y 1,02). */
export const HOCKER_HOCH = 1.07;

/** Zeiten, die die Seite für Bewegungen braucht (ms; wie Backend schicht.js ZEIT). */
export const ZEIT = { kommt: 2600, geht: 3000, geduldEcht: 90000 };

/** Gläser: cl = was hineinpasst (für den Füllstand im Bild). form: wie es im Mixfenster gezeichnet wird. */
export const GLAESER = {
  pint: { name: "Bierglas", cl: 50, form: { oben: 0.84, unten: 0.66, hoch: 1, stiel: 0 } },
  shot: { name: "Schnapsglas", cl: 4, form: { oben: 0.42, unten: 0.34, hoch: 0.36, stiel: 0 } },
  longdrink: { name: "Longdrinkglas", cl: 30, form: { oben: 0.56, unten: 0.54, hoch: 1, stiel: 0 } },
  schale: { name: "Cocktailschale", cl: 16, form: { oben: 1, unten: 0.12, hoch: 0.4, stiel: 0.42 } },
  hurricane: { name: "Hurricane-Glas", cl: 40, form: { oben: 0.7, unten: 0.5, hoch: 0.86, stiel: 0.14, bauch: true } },
  trichter: { name: "Trichter", cl: 50, form: { oben: 1, unten: 0.14, hoch: 0.7, stiel: 0, trichter: true } },
};

export const EIS = ["wuerfel", "crushed"];
export const EIS_NAMEN = { wuerfel: "Eiswürfel", crushed: "Crushed Ice" };

/**
 * Zutaten (wie Backend). art: "sprit" (Flasche, gedrückt halten), "saft" (Flasche, läuft schneller), "stueck"
 * (antippen). fluss: cl je Sekunde beim Gedrückthalten. farbe: im Glas und am Etikett.
 */
export const ZUTATEN = {
  wodka: { name: "Wodka", art: "sprit", fluss: 2.5, farbe: "#e8f2f6" },
  rum: { name: "Weißer Rum", art: "sprit", fluss: 2.5, farbe: "#f4ecd6" },
  tequila: { name: "Tequila", art: "sprit", fluss: 2.5, farbe: "#f2df9a" },
  pfeffi: { name: "Pfeffi", art: "sprit", fluss: 1.6, farbe: "#56d97a" },
  kaffeelikoer: { name: "Kaffeelikör", art: "sprit", fluss: 1.6, farbe: "#3b2216" },
  curacao: { name: "Blue Curaçao", art: "sprit", fluss: 1.6, farbe: "#1f8fff" },
  osaft: { name: "Orangensaft", art: "saft", fluss: 7, farbe: "#ffa62b" },
  ananas: { name: "Ananassaft", art: "saft", fluss: 7, farbe: "#f7d54a" },
  kokos: { name: "Kokoscreme", art: "saft", fluss: 3, farbe: "#f6f1e7" },
  cola: { name: "Cola", art: "saft", fluss: 8, farbe: "#3a1a0e" },
  soda: { name: "Soda", art: "saft", fluss: 8, farbe: "#dff2fb" },
  limo: { name: "Zitronenlimo", art: "saft", fluss: 8, farbe: "#eef6b8" },
  espresso: { name: "Espresso", art: "saft", fluss: 2.5, farbe: "#2a160c" },
  grenadine: { name: "Grenadine", art: "saft", fluss: 1.5, farbe: "#c4122f" },
  limette: { name: "Limettenviertel", art: "stueck", farbe: "#7fd34a" },
  minze: { name: "Minze", art: "stueck", farbe: "#2fa04f" },
  zucker: { name: "Rohrzucker", art: "stueck", farbe: "#c9934a" },
};

export const DEKO = {
  schirmchen: { name: "Schirmchen", farbe: "#ffd23f" },
  orange: { name: "Orangenscheibe", farbe: "#ff8a1f" },
  kirsche: { name: "Cocktailkirsche", farbe: "#d0102e" },
  minzzweig: { name: "Minzzweig", farbe: "#2fa04f" },
  bohnen: { name: "Kaffeebohnen", farbe: "#4a2a17" },
  ananasstueck: { name: "Ananasstück", farbe: "#f7d54a" },
};

export const TECHNIK = ["shaken", "ruehren"];
export const TECHNIK_NAMEN = { shaken: "Shaken", ruehren: "Rühren" };
/** So lange muss man shaken bzw. rühren (gedrückt halten, ms). */
export const TECHNIK_MS = { shaken: 1400, ruehren: 900 };
/** Zapfhahn: so viel Füllstand je Sekunde (Bier mit Schaum), Strich bei REZEPTE.bier.zapfen. */
export const ZAPF_TEMPO = 0.34;

/** Rezepte — wie Backend schicht.js REZEPTE (der Test vergleicht). */
export const REZEPTE = {
  bier: { name: "Bier", art: "bier", glas: "pint", eis: null, zapfen: 0.9, zutaten: {}, technik: null, deko: [] },
  kurzer: { name: "Kurzer", art: "kurzer", glas: "shot", eis: null, zapfen: null, zutaten: { pfeffi: 2 }, technik: null, deko: [] },
  trichter: { name: "Trichter", art: "trichter", glas: "trichter", eis: null, zapfen: 0.9, zutaten: {}, technik: null, deko: [] },
  mojito: { name: "Mojito", art: "cocktail", glas: "longdrink", eis: "crushed", zapfen: null, zutaten: { rum: 4, soda: 10, limette: 1, minze: 1, zucker: 1 }, technik: "ruehren", deko: ["minzzweig"] },
  sunrise: { name: "Tequila Sunrise", art: "cocktail", glas: "longdrink", eis: "wuerfel", zapfen: null, zutaten: { tequila: 4, osaft: 12, grenadine: 2 }, technik: null, deko: ["orange"] },
  cubalibre: { name: "Cuba Libre", art: "cocktail", glas: "longdrink", eis: "wuerfel", zapfen: null, zutaten: { rum: 4, cola: 14, limette: 1 }, technik: null, deko: [] },
  bluelagoon: { name: "Blue Lagoon", art: "cocktail", glas: "longdrink", eis: "wuerfel", zapfen: null, zutaten: { wodka: 4, curacao: 2, limo: 12 }, technik: null, deko: ["kirsche"] },
  espresso: { name: "Espresso Martini", art: "cocktail", glas: "schale", eis: null, zapfen: null, zutaten: { wodka: 4, kaffeelikoer: 2, espresso: 3 }, technik: "shaken", deko: ["bohnen"] },
  pinacolada: { name: "Piña Colada", art: "cocktail", glas: "hurricane", eis: "crushed", zapfen: null, zutaten: { rum: 4, kokos: 4, ananas: 10 }, technik: "shaken", deko: ["ananasstueck", "schirmchen"] },
};
export const COCKTAILS = ["mojito", "sunrise", "cubalibre", "bluelagoon", "espresso", "pinacolada"];
/** Farbe des fertigen Getränks (Glas in der Hand, Zettel): gemischt aus den Zutaten nach Menge. */
export function rezeptFarbe(id) {
  const r = REZEPTE[id];
  if (!r) return "#e8a92a";
  if (r.zapfen !== null) return "#e8a92a";
  return mischFarbe(r.zutaten) || "#e8a92a";
}
/** So viel stärker als ihre Menge färben diese Zutaten das Getränk (alle anderen: 1). */
const FAERBT = { grenadine: 3, curacao: 6, kaffeelikoer: 3, espresso: 3 };
/** Mischfarbe aus { zutat: Menge } (Stücke zählen nicht). → "#rrggbb" oder null */
export function mischFarbe(zutaten) {
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (const [z, m] of Object.entries(zutaten || {})) {
    const info = ZUTATEN[z];
    if (!info || info.art === "stueck" || !(m > 0)) continue;
    // (Grenadine färbt kräftig, auch in kleiner Menge — seit Runde 84 auch Curaçao, Kaffeelikör und Espresso: an der
    // großen Bar steht jeder Cocktail mit seiner Farbe auf der Karte, und Blue Lagoon war dort fast weiß, Espresso
    // Martini grau)
    const w = m * (FAERBT[z] || 1);
    const c = parseInt(info.farbe.slice(1), 16);
    r += ((c >> 16) & 255) * w;
    g += ((c >> 8) & 255) * w;
    b += (c & 255) * w;
    n += w;
  }
  if (!n) return null;
  const h = (v) => Math.round(v / n).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** Ein leeres Getränk (nach dem Glas-Wählen). */
export const leererDrink = (glas = null) => ({ glas, eis: null, zapfen: 0, zutaten: {}, technik: null, deko: [] });

// ── Bewertung (wie Backend schicht.js — der Server zählt, die Seite zeigt nur dasselbe an) ──────────────────────

const zahlIn = (v, lo, hi) => (typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null);

export function sauberDrink(roh) {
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
export const sterneVon = (note) => (note >= 90 ? 5 : note >= 75 ? 4 : note >= 55 ? 3 : note >= 35 ? 2 : 1);

export function bewerte(rezeptId, roh) {
  const r = REZEPTE[rezeptId];
  const d = sauberDrink(roh);
  if (!r || !d) return { note: 0, sterne: 1, fehler: ["Da ist nichts im Glas."], mal: 1 };
  const fehler = [];
  let note = 0;
  if (d.glas === r.glas) note += 15;
  else fehler.push(`Falsches Glas — gehört ${r.glas === "schale" ? "in die" : r.glas === "trichter" ? "in den" : "ins"} ${GLAESER[r.glas].name}.`);
  if (d.eis === r.eis) note += 10;
  else fehler.push(r.eis === null ? "Da gehört kein Eis hinein." : d.eis === null ? `Eis fehlt (${r.eis === "crushed" ? "gestoßen" : "Würfel"}).` : `Anderes Eis — ${r.eis === "crushed" ? "gestoßen" : "Würfel"}.`);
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
  if (d.technik === r.technik) note += 10;
  else fehler.push(r.technik === null ? (d.technik === "shaken" ? "Nicht shaken — einfach im Glas bauen." : "Nicht rühren — einfach im Glas bauen.") : r.technik === "shaken" ? "Gehört geshakt." : "Gehört gerührt.");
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
  let mal = 1;
  const sollSprit = Object.entries(r.zutaten).filter(([z]) => ZUTATEN[z].art === "sprit").reduce((s, [, m]) => s + m, 0);
  if (sollSprit > 0) {
    const istSprit = Object.entries(d.zutaten).filter(([z]) => ZUTATEN[z].art === "sprit").reduce((s, [, m]) => s + m, 0);
    mal = Math.round(Math.max(0.5, Math.min(1.6, istSprit / sollSprit)) * 10) / 10;
  }
  return { note, sterne: sterneVon(note), fehler, mal };
}

/** Liegt ein Punkt hinter dem Tresen (mit Rand)? */
export const hinterBar = (x, z, rand = 0) => x >= SCHICHT.hinter.x0 - rand && x <= SCHICHT.hinter.x1 + rand && z >= SCHICHT.hinter.z0 - rand && z <= SCHICHT.hinter.z1 + rand;
/** Einen Punkt in den Bereich hinter dem Tresen schieben (für das eigene Laufen während der Schicht). */
export const inHinterBar = (x, z) => [Math.max(SCHICHT.hinter.x0, Math.min(SCHICHT.hinter.x1, x)), Math.max(SCHICHT.hinter.z0, Math.min(SCHICHT.hinter.z1, z))];

/** Sterne als Text (★★★☆☆). */
export const sterneText = (n) => "★".repeat(Math.max(0, Math.min(5, n))) + "☆".repeat(5 - Math.max(0, Math.min(5, n)));

// ── Was die Stammgäste sagen (Sprechblase über dem Hocker) ─────────────────────────────────────────────────────
// Je Anlass mehrere Sätze; welcher kommt, hängt an der Nummer des Gasts (alle sehen denselben).
export const SPRUECHE = {
  bestellt: {
    bier: ["Ein Bier, bitte!", "Machste mir ein Helles?", "Bier. Kalt. Danke."],
    kurzer: ["Einen Pfeffi, bitte!", "Einen Kurzen auf ex!", "Gib mir einen Pfeffi."],
    mojito: ["Einmal Mojito, bitte!", "Mojito, mit viel Minze!"],
    sunrise: ["Einen Tequila Sunrise!", "Tequila Sunrise, bitte."],
    cubalibre: ["Cuba Libre, bitte!", "Einmal Cuba Libre."],
    bluelagoon: ["Blue Lagoon, bitte!", "Was Blaues — Blue Lagoon!"],
    espresso: ["Espresso Martini, ich muss wach bleiben!", "Einmal Espresso Martini."],
    pinacolada: ["Piña Colada, mit Schirmchen!", "Einmal Urlaub: Piña Colada!"],
  },
  gut: ["Perfekt!", "Wow, der ist gut!", "Du bist ja ein Profi!", "Genau so!", "Stimmt so!"],
  mittel: ["Passt schon.", "Geht klar.", "Hm, okay."],
  schlecht: ["Was ist das denn?", "Naja…", "Das war nicht bestellt."],
  sauer: ["Dann eben nicht!", "Ich geh woanders hin.", "Unglaublich hier!"],
  einen: ["Und einen für dich!", "Der Nächste geht auf mich — für dich!"],
};
/** Ein Satz aus der Liste, fest je Gast. */
export const spruch = (liste, nr) => (Array.isArray(liste) && liste.length ? liste[Math.abs(nr) % liste.length] : "");
