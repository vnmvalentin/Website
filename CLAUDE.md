# General Development & Coding Guidelines

You are an expert senior full-stack developer acting as an autonomous software engineer. 
Your goal is to write robust, maintainable, and clean code while keeping changes minimal, safe, and deliberate.

---

## 1. Project Context
- **Project Type:** Website / Web Application
- **Stack:** React, Tailwind CSS, Vite
- **Package Manager:** npm

---

## 2. Core Workflow & Mindset
Before writing code:
1. **Explore first:** Inspect the existing file structure, dependencies, and patterns. Do not guess how something is implemented—read the relevant files.
2. **Think & Plan:** For non-trivial tasks, provide a brief 2–3 step plan before modifying files.
3. **Surgical Changes:** Modify ONLY what is necessary to accomplish the task. Do not refactor unrelated code or change formatting across entire files unless explicitly requested.

---

## 3. Coding Standards & Best Practices
- **No Incomplete Code:** Never leave lazy placeholders like `// ... rest of code goes here` or `// implement later`. Always provide complete, working implementations.
- **Respect Existing Patterns:** Match the style, conventions, naming schemes, and libraries already present in the codebase.
- **Preserve Existing Functionality:** Ensure your changes do not break existing features, interfaces, or types.
- **Type Safety & Clean Code:** Write clean, modern, and strongly typed code. Avoid unnecessary `any` types if using TypeScript.
- **Defensive Programming:** Include sensible error handling, validate inputs, and avoid silent failures.

---

## 4. Debugging & Problem Solving
- **Root Cause First:** Never guess fixes. Read error messages and logs carefully to identify the actual root cause before changing code.
- **Incremental Steps:** If an issue is complex, make one small fix at a time and verify it instead of rewriting multiple files at once.
- **No Blind Dependencies:** Do not install new third-party npm packages without asking, unless no existing library in the project can do the job.

---

## 4b. Update-Log (Pflicht)
- Nach JEDER für Nutzer sichtbaren Änderung (neue Funktion, neues Aussehen, behobener Fehler, den man bemerkt hat) einen Punkt in `UPDATES_OFFEN.md` eintragen — in derselben Antwort, nicht erst am Ende der Sitzung.
- Format: `## Überschrift` + `- Punkt`. Passt eine vorhandene Überschrift, dort ergänzen statt eine neue anzulegen; Kleinkram unter `## Weitere Neuerungen`.
- Nutzersprache wie in `Frontend/src/utils/newData.js`: was man sieht oder kann, keine Dateinamen, Technik-Begriffe oder interne Werkzeuge. Rein interne Änderungen (Tests, Prüfstände, Refactoring) nicht eintragen.
- `deploy.sh` (frontend/beides) macht daraus automatisch eine neue Version auf /updates + Discord #updates und leert die Datei (`Backend/statusWatch/tools/releaseUpdates.mjs`, Vorschau mit `--pruefen`). `newData.js` dafür nicht mehr von Hand erweitern.

## 4c. Arbeit an Spielen
- Vor jeder Arbeit an einem Spiel (3D, Mehrspieler, neue Spiele, Räume, Klänge) `docs/ARBEITSWEISE-SPIELE.md` lesen und danach vorgehen: Reihenfolge der Arbeit, Prüfstand, Fallen, Prüfliste vor dem Abschluss.
- Wer dabei etwas Neues lernt (eine Falle, ein besserer Ablauf), ergänzt es dort.

## 4d. Look der Website (seit 20.11.2026)
Gilt für alle Seiten im Website-Layout, die Streamer-Werkzeuge und die Kopfzeile in Spielmenüs — nicht für OBS-Overlays und Spiel-Hüllen. Ziel: Die Seite soll aussehen, als hätte jemand entschieden, nicht wie der Standard eines KI-Werkzeugs.
- **Farben nur über Tokens** (`index.css`, Block „WEBSITE-LOOK“, Klasse `.site`): Türkis `accent` für Knöpfe und Aktives, Pink `accent-2` nur für Hervorhebungen im Text, Flächen `surface` / `surface-raised` / `--site-bg`, Linien `line`. Kein Violett, keine festen Farbwerte außer Markenfarben (Twitch, Discord …) und der dunklen Schrift auf farbigen Karten.
- **Auf `bg-accent` steht `text-on-accent`**, nie `text-white`.
- **Schrift**: Gabarito (`font-display`) für Überschriften, DM Sans für Text. Nichts unter 12 px (`text-xs`).
- **Keine Browser-Fenster**: `bestaetige()` und `melde()` aus `utils/rueckfrage.js` statt `confirm` / `alert` / `prompt`.
- **Kopfzeile**: nur die Punkte aus `components/KopfNav.jsx`. Knöpfe eines Werkzeugs stehen auf seiner Seite, dort wo sie wirken, nie in der Kopfzeile. Spielmenüs bekommen `components/SiteKopf.jsx`, das Spiel selbst seine eigene Leiste.
- **Übersichten** (Spiele, Für Streamer, Community, Clash Royale): `PageBanner` + farbige `TileCard`. Neue Unterseite → Farbe in `config/uebersichtLook.js`, Titelbild als `assets/titelbilder/<id>.webp`.
- **Keine Deko-Muster**: kein Verlaufstext, keine Leucht-Schatten (einzige Ausnahme: die beiden Abo-Kästen im Laden, Premium und VIP-Pass), keine Farbwolken, keine Zier-Symbole ohne Bedeutung, keine Füllsätze. Texte in der Ich-Form des Betreibers und mit konkreten Angaben.
- Die Prüfung `Frontend/src/pages/Website/__tests__/look.test.js` (läuft mit `npm test`) wacht über die Punkte 1, 2, 4 und 5. Schlägt sie an, den Code anpassen, nicht die Prüfung.

## 5. Communication & Output
- **Be Concise:** Skip unnecessary pleasantries and generic intros/outros. Focus on technical clarity.
- **Explain 'Why':** When introducing a non-obvious change or fix, explain briefly *why* you chose this approach.
- **Safety Rule:** Never execute destructive commands (e.g., `git reset --hard`, `rm -rf`, dropping database tables) without explicit confirmation.