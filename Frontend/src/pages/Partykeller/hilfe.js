// hilfe.js — Tasten, Hinweise, Erwähnungen (Runde 85, Nutzer 4.12.2026: „alle Tasten auf einer Seite“, „lange Hinweise
// länger zeigen“, „wenn jemand deinen Namen schreibt“). Rein, ohne React.
//
// Die Tasten stehen hier, wie die Szene (scene/saalSzene.js tasteRunter) und die Seite (Keller.jsx: X, +/−, O,
// Push-to-talk) sie belegen. Kommt eine Taste dazu: hier eintragen und in sprach.js PTT_BELEGT.

/** Alle Tasten, nach Abschnitten. taste: was auf der Kappe steht; was: wozu. */
export const TASTEN = [
  {
    titel: "Laufen und Ansicht",
    tasten: [
      { taste: "W A S D", was: "laufen (Pfeiltasten: laufen und drehen)" },
      { taste: "Umschalt", was: "gehalten: rennen" },
      { taste: "Maus", was: "umsehen" },
      { taste: "Leertaste", was: "springen" },
      { taste: "V / Mausrad", was: "Ich-Sicht oder von hinten" },
      { taste: "C", was: "gehalten: dich von vorne ansehen" },
      { taste: "O", was: "Foto-Modus: Leiste, Chat und Hinweise aus und wieder an" },
    ],
  },
  {
    titel: "Sachen tun",
    tasten: [
      { taste: "E", was: "benutzen, bestellen, einsteigen, mitmachen" },
      { taste: "Q", was: "aus dem Glas trinken" },
      { taste: "B", was: "abbeißen (Döner, Zuckerwatte, Crêpe)" },
      { taste: "F", was: "die Sache in der Hand benutzen (Tröte, Konfetti-Kanone, Marshmallow rösten)" },
      { taste: "R", was: "Trichter wegstecken; an der Mixstation das Glas wegkippen" },
      { taste: "H", was: "hinsetzen, hinlegen, aufstehen" },
      { taste: "L", was: "Leuchtstäbe in die Hand nehmen oder wegstecken" },
      { taste: "K", was: "dich übergeben, wenn dir schlecht ist" },
    ],
  },
  {
    titel: "Feiern",
    tasten: [
      { taste: "G", was: "Tänze" },
      { taste: "+ / −", was: "Tanztempo" },
      { taste: "J", was: "Stimm-Effekt für den Sprachchat wählen" },
      { taste: "1 – 4", was: "mit der Person im Fadenkreuz: umarmen, High five, Küsschen, Klaps" },
      { taste: "Enter", was: "etwas sagen" },
      { taste: "X", was: "gehalten: Durchsage, wenn du am DJ-Pult stehst" },
    ],
  },
  {
    titel: "An Spielen und Geräten",
    tasten: [
      { taste: "Leertaste", was: "werfen, schießen, Kraft laden, vom Bullen absteigen" },
      { taste: "P", was: "pfeifen, wenn du dich beim Verstecken versteckst" },
      { taste: "1 – 9", was: "hinter der Bar: eine Bestellung auf dem Bon wählen" },
    ],
  },
  {
    titel: "Menü und Fenster",
    tasten: [
      { taste: "M", was: "Menü (das Tablet)" },
      { taste: "Esc", was: "ein Fenster schließen" },
    ],
  },
];

/**
 * So lange steht ein Hinweis (ms): kurze wie bisher 3,6 s, lange länger — etwa eine Sekunde je 20 Zeichen mehr, höchstens
 * 9 s. (Bis Runde 84 standen alle 3,6 s, auch die zweizeiligen am Bullen oder beim Kippboden.)
 */
export function hinweisDauer(text) {
  const n = typeof text === "string" ? text.length : 0;
  return Math.round(Math.max(3600, Math.min(9000, 2000 + n * 50)));
}

/** So viele Hinweise merkt sich die Hilfe-App (die neuesten). */
export const HINWEISE_MAX = 20;

/** Einen Hinweis an den Verlauf hängen — derselbe Satz gleich noch einmal wird nicht doppelt gemerkt. */
export function merkeHinweis(liste, text, t = Date.now()) {
  if (typeof text !== "string" || !text) return liste;
  const letzter = liste[liste.length - 1];
  if (letzter && letzter.text === text) return [...liste.slice(0, -1), { ...letzter, t, mal: (letzter.mal || 1) + 1 }];
  return [...liste.slice(-(HINWEISE_MAX - 1)), { text, t, mal: 1 }];
}

const zeichen = /[\p{L}\p{N}]/u;
/**
 * Kommt der Name im Satz vor — als ganzes Wort, groß oder klein, auch mit @ davor? Namen unter zwei Zeichen zählen nicht
 * (ein „A“ stünde in jedem Satz).
 */
export function erwaehnt(text, name) {
  if (typeof text !== "string" || typeof name !== "string") return false;
  const n = name.trim().toLocaleLowerCase("de");
  if (n.length < 2) return false;
  const t = text.toLocaleLowerCase("de");
  for (let i = t.indexOf(n); i >= 0; i = t.indexOf(n, i + 1)) {
    const vor = i > 0 ? t[i - 1] : "";
    const nach = t[i + n.length] || "";
    if (!(vor && zeichen.test(vor)) && !(nach && zeichen.test(nach))) return true;
  }
  return false;
}

/**
 * Wer kam, wer ging? alt/neu: Map id → Name (vom letzten und vom neuen Saalstand); ich: die eigene ID (zählt nicht).
 * → { da: [Namen], weg: [Namen] }
 */
export function kommenGehen(alt, neu, ich) {
  const da = [];
  const weg = [];
  for (const [id, name] of neu) if (id !== ich && !alt.has(id)) da.push(name);
  for (const [id, name] of alt) if (id !== ich && !neu.has(id)) weg.push(name);
  return { da, weg };
}
