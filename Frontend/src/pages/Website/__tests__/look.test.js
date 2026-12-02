// npm test -- Website — Wächter für den Look der Website (seit 20.11.2026, Plan „Handarbeit statt Vibecode“). Prüft alle
// Seiten im Website-Layout und die Streamer-Werkzeuge auf die Fehler, die beim Umbau entfernt wurden und sonst still
// zurückkommen: Violett aus der alten Palette, weiße Schrift auf Türkis, graue Browser-Fenster, Schrift unter 12 px und
// Knöpfe der Werkzeuge in der Kopfzeile. Regeln im Klartext: CLAUDE.md, Abschnitt „Look der Website“.
//
// Ausgenommen: OBS-Overlays (sie behalten ihren eigenen Look, Dateinamen mit „Overlay“, „overlay“, BingoGrid,
// StreamCredits), die Spiele (eigene Hüllen), der Admin-Bereich und die Visitenkarte /u/ (fest gesetzte Karte).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const BEREICHE = [
  "components", "config", "pages/Website", "pages/Abstimmung", "pages/Giveaways", "pages/Bingo", "pages/StreamerTools",
  "pages/WinChallenge", "pages/Discord", "pages/StreamTool", "pages/Legal", "pages/YTM",
];
const AUSGENOMMEN = /Overlay|overlay|BingoGrid|StreamCredits/;

function dateien() {
  const liste = [];
  const lauf = (ordner) => {
    for (const e of fs.readdirSync(ordner, { withFileTypes: true })) {
      const p = path.join(ordner, e.name);
      if (e.isDirectory()) { if (e.name !== "__tests__") lauf(p); continue; }
      if (/\.(jsx?|mjs)$/.test(e.name) && !AUSGENOMMEN.test(e.name)) liste.push(p);
    }
  };
  for (const b of BEREICHE) lauf(path.join(SRC, b));
  return liste;
}

/** Jede Zeile ohne Kommentar am Zeilenende (// …), mit Datei und Nummer */
function* zeilen() {
  for (const datei of dateien()) {
    const text = fs.readFileSync(datei, "utf8").split(/\r?\n/);
    for (let i = 0; i < text.length; i++) {
      const roh = text[i];
      if (/^\s*(\/\/|\*|\/\*)/.test(roh)) continue; // reine Kommentarzeile
      const ohne = roh.replace(/(^|[^:"'`])\/\/.*$/, "$1"); // „//“ hinter Code, aber nicht in https://
      yield { ort: `${path.relative(SRC, datei)}:${i + 1}`, zeile: ohne };
    }
  }
}

const funde = (pruefe) => {
  const f = [];
  for (const z of zeilen()) if (pruefe(z.zeile)) f.push(`${z.ort}: ${z.zeile.trim().slice(0, 140)}`);
  return f;
};

test("kein Violett aus der alten Palette (Akzent über die Tokens accent / accent-2)", () => {
  assert.deepEqual(funde((z) => /\b(?:[a-z-]+:)*[a-z]+-(?:violet|purple|indigo|fuchsia)-\d{3}\b/.test(z)), []);
});

test("keine weiße Schrift auf Türkis: neben bg-accent steht text-on-accent", () => {
  const verstoss = (z) => {
    for (const m of z.matchAll(/(["'`])((?:(?!\1).)*)\1/g)) {
      const s = m[2];
      if (/(?:^|\s)bg-accent(?=\s|$)/.test(s) && /(?:^|\s)text-white(?=\s|$)/.test(s)) return true;
    }
    return false;
  };
  assert.deepEqual(funde(verstoss), []);
});

test("keine grauen Browser-Fenster: bestaetige() und melde() aus utils/rueckfrage.js", () => {
  assert.deepEqual(funde((z) => /(?<![\w.$])(?:window\.)?(?:confirm|alert|prompt)\(/.test(z)), []);
});

test("keine Schrift unter 12 px (Ausnahme: die Zahl im 18-px-Kreis der Glocke)", () => {
  assert.deepEqual(funde((z) => /text-\[(?:[0-9]|1[01])(?:\.\d+)?px\]/.test(z) && !z.includes("min-w-[18px] h-[18px]")), []);
});

test("Knöpfe der Werkzeuge stehen auf der Seite, nicht in der Kopfzeile", () => {
  assert.deepEqual(funde((z) => /\bToolHeader\b|\bheaderSlot\b/.test(z)), []);
});
