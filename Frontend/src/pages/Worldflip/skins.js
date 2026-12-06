import { TEAMS } from './engine/index.js';

// skins.js — das Aussehen der Blobs: Farbe, Hut, Gesicht, Muster. Der eigene Blob wird im Menü gestaltet (prefs.skin),
// online sehen ihn die anderen am Tisch; Bots bekommen ein zufälliges Aussehen.
//
// Ein Skin ist { c, h, f, m, o, a } — sechs Zahlen (Index in die Listen hier; m = Muster, o = Outfit, a = Accessoire, 0 = ohne).
// Derselbe Blob spielt in Worldflip, am Spieleabend und in Blobby 3D. Der Server reicht sie nur durch; welche Zahl was
// bedeutet, steht allein hier (und gebaut wird die Figur in scene/avatars.js).

export const SKIN_COLORS = [
  { name: 'Gelb', hex: '#ffd23f' },
  { name: 'Pink', hex: '#ff5d8f' },
  { name: 'Türkis', hex: '#3ddbd9' },
  { name: 'Weiß', hex: '#f1ede4' },
  { name: 'Orange', hex: '#ff8a3d' },
  { name: 'Lila', hex: '#a77bff' },
  { name: 'Grün', hex: '#6bd968' },
  { name: 'Blau', hex: '#4d9dff' },
  { name: 'Rot', hex: '#ef4b4b' },
  { name: 'Grau', hex: '#8d93a6' },
  // ab hier aus dem Laden (LADEN_FARBEN). hex = Farbe in Anzeigen und Namensschildern; css = Farbfeld in der Auswahl;
  // effekt = was die Figur daraus macht (scene/avatars.js): regenbogen wandert durch alle Farben, metall glänzt
  { name: 'Regenbogen', hex: '#ff6fb1', css: 'conic-gradient(#ef4b4b, #ffd23f, #6bd968, #3ddbd9, #4d9dff, #a77bff, #ff5d8f, #ef4b4b)', effekt: 'regenbogen' },
  { name: 'Gold', hex: '#f0bb2c', css: 'linear-gradient(135deg, #fff1a8, #f0bb2c 45%, #a8760f)', effekt: 'metall' },
  { name: 'Nachtschwarz', hex: '#33313d' },
  { name: 'Chrom', hex: '#c3ccd8', css: 'linear-gradient(135deg, #ffffff, #c3ccd8 45%, #7b8594)', effekt: 'metall' },
];
/** Farben 0 … FREIE_FARBEN-1 hat jeder; Bots (hier und auf dem Server) würfeln nur aus diesen. */
export const FREIE_FARBEN = 10;
/** Farb-Index → Artikel im Laden (Backend/laden/katalog.js, Spiel „worldflip“) */
export const LADEN_FARBEN = Object.freeze({ 10: 'wf-farbe-regenbogen', 11: 'wf-farbe-gold', 12: 'wf-farbe-schwarz', 13: 'wf-farbe-chrom' });
export const farbeErlaubt = (c, besitz) => c < FREIE_FARBEN || !!(LADEN_FARBEN[c] && besitz?.has?.(LADEN_FARBEN[c]));
/** Farben, die man selbst wählen kann, in Listen-Reihenfolge */
export const waehlbareFarben = (besitz) => SKIN_COLORS.map((_, i) => i).filter((i) => farbeErlaubt(i, besitz));
// Neue Einträge immer hinten anhängen — gespeicherte Skins und der Server zählen nach Index.
// Der Server würfelt Bots mit diesen Anzahlen (Backend/worldflip/roomManager.js, botSkin) — dort mitziehen.
export const SKIN_HATS = [
  'Ohne', 'Spitzhut', 'Zylinder', 'Antenne', 'Hörner', 'Kappe', 'Propeller', 'Blume', 'Heiligenschein', 'Pilz',
  'Katzenohren', 'Partyhut', 'Pudelmütze', 'Cowboyhut', 'Kochmütze', 'Piratenhut', 'Hasenohren', 'Wikingerhelm',
  'Sombrero', 'Doktorhut', 'Kopfhörer', 'Einhorn', 'Frosch', 'Weihnachtsmütze', 'Schleife', 'Quietscheente',
  // ab hier aus dem Laden (LADEN_HUETE) — gilt in Worldflip und am Spieleabend
  'Königskrone', 'Krake',
  // 18.11.2026 (scene/tracht.js)
  'UFO', 'Hai', 'Kaktus', 'Vulkan', 'Goldfischglas', 'Burger', 'Geburtstagstorte', 'Diskokugel', 'Palmeninsel', 'Regenbogen',
  // 4.12.2026: die beiden Accessoires aus Blobby Volley (2D); die Sonnenbrille sitzt statt eines Huts vor den Augen
  'Strohhut', 'Sonnenbrille',
];
/** Hüte 0 … FREIE_HUETE-1 hat jeder; die Bots auf dem Server würfeln nur aus diesen. */
export const FREIE_HUETE = 26;
/** Hut-Index → Artikel im Laden (Backend/laden/katalog.js, Spiel „worldflip“) */
export const LADEN_HUETE = Object.freeze({
  26: 'wf-hut-krone', 27: 'wf-hut-krake', 28: 'wf-hut-ufo', 29: 'wf-hut-hai', 30: 'wf-hut-kaktus', 31: 'wf-hut-vulkan',
  32: 'wf-hut-fischglas', 33: 'wf-hut-burger', 34: 'wf-hut-torte', 35: 'wf-hut-disko', 36: 'wf-hut-insel', 37: 'wf-hut-regenbogen',
  38: 'wf-hut-strohhut', 39: 'wf-hut-sonnenbrille',
});

/** Darf man diesen Hut selbst tragen? besitz: Set gekaufter Laden-Artikel (utils/ladenBesitz.js) */
export const hutErlaubt = (h, besitz) => h < FREIE_HUETE || !!(LADEN_HUETE[h] && besitz?.has?.(LADEN_HUETE[h]));

/** Hüte, die man selbst wählen kann (für die Auswahl im Menü), in Listen-Reihenfolge */
export const waehlbareHuete = (besitz) => SKIN_HATS.map((_, i) => i).filter((i) => hutErlaubt(i, besitz));

/** Eigenes Aussehen prüfen: ein nicht (mehr) gekaufter Laden-Hut fällt auf den Spitzhut zurück, Muster, Outfit und Accessoire auf „Ohne“ */
export function eigenerSkin(raw, besitz, seat = 0) {
  const s = normalizeSkin(raw, seat);
  return {
    ...s,
    c: farbeErlaubt(s.c, besitz) ? s.c : seat % 4,
    h: hutErlaubt(s.h, besitz) ? s.h : 1,
    m: musterErlaubt(s.m, besitz) ? s.m : 0,
    o: outfitErlaubt(s.o, besitz) ? s.o : 0,
    a: accessoireErlaubt(s.a, besitz) ? s.a : 0,
  };
}
export const SKIN_FACES = [
  'Normal', 'Brille', 'Schläfrig', 'Grimmig', 'Einauge', 'Schnurrbart',
  'Katze', ':3', 'UwU', 'Fröhlich', 'Herzaugen', 'Zunge raus', 'Vampir', 'Sternaugen', 'Staunend',
];

// Muster des Blobs (18.11.2026): alle außer „Ohne“ kommen aus dem Laden und gelten in Worldflip und am Spieleabend.
// Gemalt werden sie von den Stoffen aus Blobby Volley (Blobby/malen.js, gleiche Nummern) in der Farbe des Blobs.
// Neue Einträge immer hinten anhängen; der Server lässt Nummern bis 63 durch.
export const SKIN_MUSTER = ['Ohne', 'Wackelpudding', 'Tiger', 'Donut', 'Ringel', 'Strick', 'Kuhflecken'];
/** Muster-Index → Artikel im Laden (Backend/laden/katalog.js, Spiel „worldflip“) */
export const LADEN_MUSTER = Object.freeze({ 1: 'wf-muster-pudding', 2: 'wf-muster-tiger', 3: 'wf-muster-donut', 4: 'wf-muster-ringel', 5: 'wf-muster-strick', 6: 'wf-muster-flecken' });
export const musterErlaubt = (m, besitz) => m === 0 || !!(LADEN_MUSTER[m] && besitz?.has?.(LADEN_MUSTER[m]));
/** Muster, die man selbst wählen kann, in Listen-Reihenfolge */
export const waehlbareMuster = (besitz) => SKIN_MUSTER.map((_, i) => i).filter((i) => musterErlaubt(i, besitz));

// Outfits und Accessoires (18.11.2026, gebaut in scene/tracht.js): die ersten FREIE_… hat jeder, der Rest kommt aus dem
// Laden und gilt in Worldflip, am Spieleabend und in Blobby 3D. Neue Einträge immer hinten anhängen; der Server lässt
// Nummern bis 63 durch.
export const SKIN_OUTFITS = ['Ohne', 'Smoking', 'Hawaii', 'Ritter', 'Raumanzug', 'Superheld', 'Dino', 'Tutu', 'Roboter', 'Ninja', 'Enten-Schwimmring', 'Zauberer-Robe', 'Hotdog', 'Geschenk'];
export const FREIE_OUTFITS = 3;
export const LADEN_OUTFITS = Object.freeze({
  3: 'wf-outfit-ritter', 4: 'wf-outfit-raumanzug', 5: 'wf-outfit-superheld', 6: 'wf-outfit-dino', 7: 'wf-outfit-tutu', 8: 'wf-outfit-roboter',
  9: 'wf-outfit-ninja', 10: 'wf-outfit-ente', 11: 'wf-outfit-robe', 12: 'wf-outfit-hotdog', 13: 'wf-outfit-geschenk',
});
export const outfitErlaubt = (o, besitz) => o < FREIE_OUTFITS || !!(LADEN_OUTFITS[o] && besitz?.has?.(LADEN_OUTFITS[o]));
export const waehlbareOutfits = (besitz) => SKIN_OUTFITS.map((_, i) => i).filter((i) => outfitErlaubt(i, besitz));

export const SKIN_ACCESSOIRES = ['Ohne', 'Luftballon', 'Boxhandschuhe', 'Engelsflügel', 'Fledermausflügel', 'Schmetterlingsflügel', 'Jetpack', 'Mini-Geist', 'Planetenring', 'Zauberstab', 'Gitarre', 'Schildkrötenpanzer', 'Regenwolke', 'Bienenschwarm', 'Surfbrett'];
export const FREIE_ACCESSOIRES = 3;
export const LADEN_ACCESSOIRES = Object.freeze({
  3: 'wf-acc-engel', 4: 'wf-acc-fledermaus', 5: 'wf-acc-schmetterling', 6: 'wf-acc-jetpack', 7: 'wf-acc-geist', 8: 'wf-acc-planet',
  9: 'wf-acc-zauberstab', 10: 'wf-acc-gitarre', 11: 'wf-acc-panzer', 12: 'wf-acc-wolke', 13: 'wf-acc-bienen', 14: 'wf-acc-surfbrett',
});
export const accessoireErlaubt = (a, besitz) => a < FREIE_ACCESSOIRES || !!(LADEN_ACCESSOIRES[a] && besitz?.has?.(LADEN_ACCESSOIRES[a]));
export const waehlbareAccessoires = (besitz) => SKIN_ACCESSOIRES.map((_, i) => i).filter((i) => accessoireErlaubt(i, besitz));

/** Alle Laden-Artikel, die ein Blob tragen kann (für „im Laden gibt es mehr“) */
export const LADEN_BLOB = Object.freeze([LADEN_FARBEN, LADEN_HUETE, LADEN_MUSTER, LADEN_OUTFITS, LADEN_ACCESSOIRES].flatMap((l) => Object.values(l)));

const idx = (v, n, fallback) => (Number.isInteger(v) && v >= 0 && v < n ? v : fallback);

/** Skin prüfen; fehlt etwas, kommt das Aussehen des Platzes (seat) zum Zug. */
export function normalizeSkin(raw, seat = 0) {
  const r = raw && typeof raw === 'object' ? raw : {};
  return {
    c: idx(r.c, SKIN_COLORS.length, seat % 4),
    h: idx(r.h, SKIN_HATS.length, 1 + (seat % 4)),
    f: idx(r.f, SKIN_FACES.length, 0),
    m: idx(r.m, SKIN_MUSTER.length, 0),
    o: idx(r.o, SKIN_OUTFITS.length, 0),
    a: idx(r.a, SKIN_ACCESSOIRES.length, 0),
  };
}

/** Zufälliges Aussehen (Bots). avoid: Farben, die schon am Tisch sitzen. */
export function randomSkin(avoid = [], random = Math.random) {
  const alle = SKIN_COLORS.map((_, i) => i).filter((i) => i < FREIE_FARBEN); // Laden-Farben würfelt niemand
  const free = alle.filter((i) => !avoid.includes(i));
  const pool = free.length ? free : alle;
  return {
    c: pool[Math.floor(random() * pool.length)],
    h: Math.floor(random() * FREIE_HUETE),
    f: Math.floor(random() * SKIN_FACES.length),
    m: 0, // Muster gibt es nur aus dem Laden
  };
}

export const skinColor = (skin) => SKIN_COLORS[skin?.c]?.hex || SKIN_COLORS[0].hex;
/** Farbe eines Platzes in den Anzeigen: im 2 gegen 2 die Teamfarbe, sonst die Farbe des Blobs. */
export const playerColor = (players, teams, seat) => (teams ? TEAMS[teams[seat]].color : skinColor(normalizeSkin(players[seat]?.skin, seat)));
