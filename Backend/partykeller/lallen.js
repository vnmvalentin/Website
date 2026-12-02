// partykeller/lallen.js — Sprechblasen: den Text säubern und, je betrunkener jemand ist, verwaschen. Rein (ohne Netz).
//
// Der Server verwäscht den Text einmal und schickt allen dasselbe — sonst läse jeder etwas anderes.

const TEXT_MAX = 80; // so viele Zeichen darf man tippen
const AUS_MAX = 140; // so lang darf der verwaschene Text höchstens werden
const LALL_AB = 1.5; // ab dieser Rausch-Stufe hört man es
const VOKALE = "aeiouäöüAEIOUÄÖÜ";
// Steuerzeichen, unsichtbare Formatzeichen (Breite null, Richtungswechsel) und Zeilentrenner: werden zu Leerzeichen.
// Als Zeichenklassen geschrieben, nicht als einzelne Zeichen — die wären im Quelltext unsichtbar.
const UNSICHTBAR = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

/** Beliebige Eingabe → eine Zeile Text ohne Steuerzeichen, höchstens TEXT_MAX Zeichen ("" = nichts Brauchbares). */
function sauberText(roh) {
  if (typeof roh !== "string") return "";
  return [...roh.replace(UNSICHTBAR, " ").replace(/\s+/g, " ").trim()].slice(0, TEXT_MAX).join("").trim();
}

/**
 * Text so, wie ihn jemand mit dieser Rausch-Stufe (0 … 6) herausbringt: erst gedehnte Vokale, dann „sch“ statt „s“
 * und vertauschte Buchstaben, ganz oben ein Schluckauf am Ende. Nüchtern bleibt er, wie er ist.
 */
function lallen(text, stufe, random = Math.random) {
  const s = Math.max(0, Math.min(6, Number(stufe) || 0));
  if (s < LALL_AB) return text;
  const z = [...text];
  let aus = "";
  for (let i = 0; i < z.length; i += 1) {
    let c = z[i];
    const buchstabe = /\p{L}/u.test(c);
    // vertauschen: zwei Buchstaben mitten im Wort
    if (s >= 3 && buchstabe && i + 1 < z.length && /\p{L}/u.test(z[i + 1]) && random() < 0.025 * s) {
      aus += z[i + 1];
      z[i + 1] = c;
      continue;
    }
    if (s >= 2.5 && (c === "s" || c === "S") && z[i + 1] !== "c" && z[i + 1] !== "s" && random() < 0.07 * s) c += "ch";
    aus += c;
    if (VOKALE.includes(c) && random() < 0.06 * s) aus += c.toLowerCase().repeat(1 + Math.floor(random() * Math.min(3, s - 0.5)));
  }
  if (s >= 4 && random() < 0.5) aus += " *hicks*";
  return [...aus].slice(0, AUS_MAX).join("");
}

module.exports = { TEXT_MAX, AUS_MAX, LALL_AB, sauberText, lallen };
