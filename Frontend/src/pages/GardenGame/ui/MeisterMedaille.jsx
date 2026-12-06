// ui/MeisterMedaille.jsx
// Medaillen der Meisterschaft (core/meisterschaft.js), im Code als Pixelbild gezeichnet.
//
// Jede Zeile einer Karte ist eine Bildzeile, jedes Zeichen ein Punkt, "." bleibt leer.
// Gleiche Farben nebeneinander werden zu einem Rechteck zusammengefasst, damit ein
// Logbuch mit 65 Kacheln nicht ein paar tausend SVG-Elemente zeichnet.
//
// Das Band ist ein V aus zwei Streifen über einer breiten Scheibe. Ein gerades Band
// sah in klein wie ein Fläschchen aus (Probebilder vom 4.12.2026). Diamant ist ein
// geschliffener Stein statt einer Scheibe, damit die höchste Stufe auch im
// Schattenriss anders aussieht.
import React from "react";
import { STUFE_LOOK } from "./meisterLook";

const HOLZ = "#3b2516";

const BAND = [
    "oaao....obbo",
    ".oaao..obbo.",
    "..oaaoobbo..",
    "...oaabbo...",
];
const SCHEIBE = [
    "...oooooo...",
    "..ohhhhhmo..",
    ".ohhmmmmmso.",
    ".ohmmmmeeso.",
    ".ohmmmeeeso.",
    ".ohmmemmmso.",
    ".ohmmmmmmso.",
    ".ohmmmmmsso.",
    "..osssssso..",
    "...oooooo...",
];
const STEIN = [
    "..oooooooo..",
    ".ohhwmmhmmo.",
    "ohhmmhmmmsso",
    "oooooooooooo",
    ".ohhmmmmsso.",
    "..ohmmmmso..",
    "...ohmmso...",
    "....ohso....",
    ".....oo.....",
    "............",
];
const STERN = [
    "...o...",
    "..oyo..",
    "ooyyyoo",
    "oyyyyyo",
    ".oyyyo.",
    "oyyoyyo",
    "oo...oo",
];

/** Pixelbild aus einer Zeichenkarte. `farben` ordnet jedem Zeichen eine Farbe zu. */
export function PixelBild({ karte, farben, px = 2, title, className = "" }) {
    const breite = Math.max(...karte.map((z) => z.length));
    const rechtecke = [];
    karte.forEach((zeile, y) => {
        let x = 0;
        while (x < zeile.length) {
            const c = zeile[x];
            if (c === "." || !farben[c]) { x++; continue; }
            let bis = x + 1;
            while (bis < zeile.length && zeile[bis] === c) bis++;
            rechtecke.push(<rect key={`${x}-${y}`} x={x} y={y} width={bis - x} height={1} fill={farben[c]} />);
            x = bis;
        }
    });
    return (
        <svg width={breite * px} height={karte.length * px} viewBox={`0 0 ${breite} ${karte.length}`}
            shapeRendering="crispEdges" className={className} style={{ display: "block", flexShrink: 0 }}
            role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
            {title && <title>{title}</title>}
            {rechtecke}
        </svg>
    );
}

const GESPERRT = { o: "#a8967e", m: "#e3d3ae", h: "#efe3c6", s: "#cdbb94", e: "#d6c49e", a: "#d8c9a6", b: "#c9b48a", w: "#efe3c6" };

/**
 * Medaille einer Stufe (1–5).
 * `scheibe` = ohne Band, für kleine Kacheln. `aus` = noch nicht erreicht (blass).
 */
export function Medaille({ stufe, px = 2, scheibe = false, aus = false, title }) {
    const s = Math.max(1, Math.min(5, Number(stufe) || 1));
    const l = STUFE_LOOK[s];
    const farben = aus ? GESPERRT : { o: HOLZ, m: l.m, h: l.h, s: l.s, e: l.e, a: l.a, b: l.b, w: l.w || l.h };
    const koerper = s >= 5 ? STEIN : SCHEIBE;
    return <PixelBild karte={scheibe ? koerper : [...BAND, ...koerper]} farben={farben} px={px} title={title} />;
}

export function Stern({ px = 2, aus = false }) {
    return <PixelBild karte={STERN} farben={{ o: aus ? "#a8967e" : HOLZ, y: aus ? "#e3d3ae" : "#ffd84a" }} px={px} />;
}

// Erbgut (core/genetik.js): Doppelhelix, zwei Stränge in Grün und Blaugrün mit hellen Sprossen
const HELIX = [
    ".aa..bb.",
    "..aabb..",
    "...aa...",
    "..bbaa..",
    ".bb..aa.",
    ".brrrra.",
    ".bb..aa.",
    "..bbaa..",
    "...bb...",
    "..aabb..",
    ".aa..bb.",
    ".arrrrb.",
];
const HELIX_FARBEN = { a: "#3f8a30", b: "#2f7a8a", r: "#c9a46a" };

/** Erbgut-Zeichen. `size` = Höhe in Bildschirmpunkten, wie bei den übrigen Symbolen. */
export function ErbgutIcon({ size = 16, title }) {
    return <PixelBild karte={HELIX} farben={HELIX_FARBEN} px={size / HELIX.length} title={title} />;
}

/** Sterne ab Diamant: bis drei als Bild, darüber ein Stern mit Zahl. */
export function Sterne({ anzahl, px = 2 }) {
    const n = Math.max(0, Math.floor(Number(anzahl) || 0));
    if (!n) return null;
    if (n > 3) {
        return (
            <span className="inline-flex items-center gap-0.5" title={`${n} Sterne`}>
                <Stern px={px} />
                <span className="text-[11px] font-bold tabular-nums text-[#3b2516]">×{n}</span>
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-0.5" title={`${n} Stern${n > 1 ? "e" : ""}`}>
            {Array.from({ length: n }, (_, i) => <Stern key={i} px={px} />)}
        </span>
    );
}
