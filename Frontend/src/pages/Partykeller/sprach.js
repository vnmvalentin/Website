// sprach.js — Regeln des Sprachchats (reine Rechnung, ohne Browser): wie laut man jemanden hört, mit wem man sich
// verbindet, welche Stimmfilter es gibt. Die Technik (Mikrofon, Verbindungen, Klang) steht in sprachchat.js.
//
// Man hört nur Leute in der Nähe: bis SPRACH.voll Meter in voller Lautstärke, danach leiser, ab SPRACH.weit nichts
// mehr. Verbunden wird etwas weiter draußen (SPRACH.verbinden), getrennt noch weiter draußen (SPRACH.trennen) — der
// Abstand dazwischen verhindert, dass an der Grenze dauernd auf- und abgebaut wird.
export const SPRACH = {
  voll: 2.5,
  weit: 14,
  verbinden: 17,
  trennen: 21,
  max: 10, // so viele Verbindungen höchstens (die nächsten gewinnen)
  tuer: 6, // durch eine Wand (Saal ↔ Straße/Hof) hört man nur, wer so nah ist — also an der Tür
  spricht: 0.02, // ab diesem Pegel gilt jemand als „spricht gerade“
};

/** Lautstärke nach Abstand in Metern: 1 … 0. */
export function stimmLaut(abstand) {
  if (!(abstand > SPRACH.voll)) return 1;
  if (abstand >= SPRACH.weit) return 0;
  const t = (SPRACH.weit - abstand) / (SPRACH.weit - SPRACH.voll);
  return t * t;
}

/**
 * Dämpfung durch Wände und Decken. a, b: { zone: "saal" | "strasse" | "hof", ebene: 0 Saal | 1 Treppe | 2 Empore | 3 Dach }.
 * Saal, Treppe und Empore sind EIN Raum (die Höhe steckt schon im Abstand). Das Dach (3) liegt hinter der Decke, das
 * Untergeschoss (4) unter dem Boden: nichts.
 * Zwischen drinnen und draußen: halb so laut, und nur nah an der Tür. Karaoke-Kabinen (zone "kabine0", "kabine1")
 * sind schalldicht: Man hört nur, wer in derselben Kabine steht.
 */
export function raumFaktor(a, b, abstand) {
  const stock = (e) => (e === 3 || e === 4 ? e : 0);
  if (stock(a.ebene) !== stock(b.ebene)) return 0;
  if (a.zone !== b.zone && (a.zone.startsWith("kabine") || b.zone.startsWith("kabine"))) return 0;
  if (a.zone !== b.zone) return abstand < SPRACH.tuer ? 0.5 : 0;
  return 1;
}

/**
 * Mit wem die Verbindung stehen soll. leute: [{ id, abstand, verbunden }] → Set der ids.
 * Wer schon verbunden ist, bleibt es bis SPRACH.trennen; neu verbunden wird ab SPRACH.verbinden. Höchstens SPRACH.max.
 */
export function auswahl(leute, max = SPRACH.max) {
  return new Set(
    leute
      .filter((p) => Number.isFinite(p.abstand) && p.abstand < (p.verbunden ? SPRACH.trennen : SPRACH.verbinden))
      .sort((a, b) => a.abstand - b.abstand || a.id - b.id)
      .slice(0, max)
      .map((p) => p.id),
  );
}

/** Die Stimmfilter: so hören einen die ANDEREN (der Filter sitzt am eigenen Mikrofon). */
export const FILTER = [
  { id: "normal", name: "Normal" },
  { id: "telefon", name: "Telefon" },
  { id: "megafon", name: "Megafon" },
  { id: "roboter", name: "Roboter" },
  { id: "hall", name: "Hall" },
  { id: "dumpf", name: "Unter Wasser" },
];
export const filterId = (v) => (FILTER.some((f) => f.id === v) ? v : "normal");
/**
 * Der Filter, der wirklich läuft: Die Stimm-Effekte gehören seit 26.11.2026 zum VIP-Pass — ohne Pass ist es immer
 * „normal“, egal was gemerkt ist. (Der Filter sitzt am eigenen Mikrofon; der Server sieht den Ton nicht.)
 */
export const filterFuer = (v, vip) => (vip ? filterId(v) : "normal");

/** Eigene Lautstärke für eine einzelne Person: 0 (stumm) … 2 (doppelt), Standard 1. */
export function persLaut(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(2, n)) : 1;
}

/** Gemerkte Lautstärke aller Stimmen: 0–100, Standard 100. */
export function stimmenLaut(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 100 && v !== null && v !== "" ? n : 100;
}

// ── Mikrofon: Lautstärke, Push-to-talk, Pegelanzeige (seit 26.11.2026) ──────────────────────────────────────────

/** Gemerkte Lautstärke des eigenen Mikrofons: 0–200 (Prozent), Standard 100. */
export function mikroLaut(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 200 && v !== null && v !== "" ? Math.round(n) : 100;
}

/** Vorgabe für Push-to-talk: T (im Spiel sonst unbenutzt). code = KeyboardEvent.code, name = was auf der Taste steht. */
export const PTT_VORGABE = { code: "KeyT", name: "T" };
/** Tasten, die das Spiel selbst braucht (Laufen, Benutzen, Menü, Tänze …): Die nimmt Push-to-talk nicht an. */
export const PTT_BELEGT = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight",
  "KeyE", "KeyM", "KeyG", "KeyC", "KeyF", "KeyK", "KeyQ", "KeyL", "KeyV", "KeyB", "KeyX", "Space", "Enter", "Escape", "Tab",
  "Digit1", "Digit2", "Digit3",
  "KeyO", // (Runde 85: Foto-Modus — eine früher gewählte Push-to-talk-Taste O fällt damit auf T zurück)
  // (Runde 85, beim Aufschreiben aller Tasten in hilfe.js gefunden: H hinsetzen, R wegstecken/wegkippen, P pfeifen, 4 Klaps,
  // 1–9 Zettel hinter der Bar — die waren als Push-to-talk wählbar und taten dann beides)
  "KeyH", "KeyR", "KeyP", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8", "Digit9",
  "KeyJ", // (Runde 86: Stimm-Rad — eine früher gewählte Push-to-talk-Taste J fällt damit auf T zurück)
]);
const TASTEN_NAMEN = {
  ControlLeft: "Strg links", ControlRight: "Strg rechts", AltLeft: "Alt links", AltRight: "Alt Gr", CapsLock: "Feststell",
  Backquote: "^", IntlBackslash: "<", Backspace: "Rück", MetaLeft: "Win", MetaRight: "Win",
};
/** Wie eine Taste im Menü heißt. e: { code, key } (ein Tastendruck). */
export function tastenName(e) {
  const code = String(e?.code || "");
  if (TASTEN_NAMEN[code]) return TASTEN_NAMEN[code];
  const key = String(e?.key || "");
  if (key.length === 1 && key !== " ") return key.toUpperCase();
  if (/^F\d{1,2}$/.test(key)) return key;
  if (/^Numpad/.test(code)) return `Num ${code.slice(6)}`;
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  return key || code || "?";
}
/** Gemerkte Push-to-talk-Taste prüfen: Unsinn und belegte Tasten werden zur Vorgabe. → { code, name } */
export function pttTaste(v) {
  const code = typeof v?.code === "string" ? v.code.slice(0, 24) : "";
  if (!/^[A-Za-z0-9]+$/.test(code) || PTT_BELEGT.has(code)) return { ...PTT_VORGABE };
  const name = typeof v?.name === "string" && v.name.trim() ? v.name.trim().slice(0, 14) : tastenName({ code });
  return { code, name };
}

/**
 * Geht die eigene Stimme gerade hinaus? stumm: Mikrofon von Hand aus; ptt: Push-to-talk ist an; haelt: die Taste ist
 * gedrückt; test: man hört sich gerade selbst zur Probe (dann hört einen sonst niemand).
 */
export const sendet = ({ stumm = false, ptt = false, haelt = false, test = false }) => !stumm && !test && (!ptt || haelt);

/**
 * Pegel des Mikrofons (Effektivwert 0…1) → Ausschlag der Anzeige 0…1. In Dezibel gerechnet: Sprache liegt zwischen
 * etwa −45 und −10 dB — linear gezeigt klebte der Balken ganz links.
 */
export function pegelAnzeige(rms) {
  if (!(rms > 0)) return 0;
  return Math.max(0, Math.min(1, (20 * Math.log10(rms) + 60) / 54));
}

// ── Rauschsperre (seit 26.11.2026) ───────────────────────────────────────────────────────────────────────────────
/**
 * Gemerkte Schwelle der Rauschsperre: 0 (aus) … 100, als Stelle auf der Pegelanzeige in Prozent. Vorgabe TOR_VORGABE
 * (Nutzer 26.11.2026: „am Anfang auf so etwas wie 50 %“ — vorher stand sie auf aus).
 */
export const TOR_VORGABE = 50;
export function torWert(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 100 && v !== null && v !== "" ? Math.round(n) : TOR_VORGABE;
}
/** Stelle auf der Pegelanzeige (0 … 1) → Effektivwert: die Umkehrung von pegelAnzeige. 0 bleibt 0 (Sperre aus). */
export function pegelAusAnzeige(a) {
  if (!(a > 0)) return 0;
  return 10 ** ((Math.min(1, a) * 54 - 60) / 20);
}
