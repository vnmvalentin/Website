// engine/wettermaschineBild.js
// Die Wettermaschine im Dorf (04.12.): Hier bestellt man Wetter für alle (Backend
// world/goenner.js, Fenster ui/fenster/GoennerFenster.jsx). Vorher steckte die Bestellung
// als Knopf in der Info-Tafel oben rechts — der Nutzer wollte ein Gerät in der Welt.
//
// Ganz im Code gezeichnet wie die Dorfgebäude (engine/dorfBild.js, dieselben Farben und
// Bausteine): ein Kupferkessel mit Messingtrichter, links ein Schaltpult mit einer Lampe je
// Wetter und einem Hebel, rechts ein Glastank, dessen Flüssigkeit die Farbe des Wetters
// annimmt. Läuft ein bestelltes Wetter, pustet der Trichter passende Wolken aus (Regen,
// Schnee, Blitze, Sterne); sonst steigt ab und zu ein Dampfwölkchen auf.
//
// Der ruhende Teil liegt je Wetter und Tag/Nacht in einem Canvas; jedes Bild kommen nur
// Zeiger, Feuerschein, Blasen, Lampe und Wolken dazu.

import { DORF_TEILE } from "./dorfBild";

const { UMRISS, LOOK, block, zaunSeite } = DORF_TEILE;
const AUFLOESUNG = 2;
const UNTEN = 8;

/** Bildgröße in Weltpixeln. Fußabdruck 3 × 2 Kacheln (MapConfig DORF_GERAETE). */
export const WETTERMASCHINE_BILD = { w: 240, h: 250 };
const FUSS = { w: 192, d: 128 };

const KUPFER = { dunkel: "#5e2c10", mittel: "#b0612c", hell: "#d98a4e", glanz: "#f6c08a" };
const MESSING = LOOK.gold;
const EISEN = { dunkel: "#23262b", mittel: "#40454d", hell: "#646b75", glanz: "#9aa3ad" };

/** Bestellbare Wetter (Spiegel von GOENNER_WETTER im Backend) mit Lampen- und Wolkenfarbe. */
const WETTER = {
    rain: { lampe: "#4aa8f0", fluessig: "#3f86d0", wolke: ["#5d6f86", "#8396ad", "#b3c2d3"] },
    snow: { lampe: "#f4f8ff", fluessig: "#dceaf8", wolke: ["#9fb2c8", "#d3dfeb", "#f7fbff"] },
    thunder: { lampe: "#ffd84a", fluessig: "#e8c23a", wolke: ["#3b4152", "#5c6479", "#8a93a8"] },
    moonlight: { lampe: "#b48aff", fluessig: "#8a6ad8", wolke: ["#3d3570", "#5b4f9e", "#8a7fd0"] },
};
const LAMPEN = ["rain", "snow", "thunder", "moonlight"];

// Lage der Teile, relativ zu Mitte (mitte) und Boden (boden) des Bildes
const KESSEL = { l: -36, r: 36, unten: -34, hoehe: 104 };
const TRICHTER = { hals: 22, breiteUnten: 22, breiteOben: 100, hoehe: 44 };
const PULT = { l: -88, r: -44, unten: -26, hoehe: 30 };
const TANK = { l: 50, r: 82, unten: -30, hoehe: 78 };
const ANZEIGE = { dy: -98, r: 14 };

function trichterOben(boden) {
    return boden + KESSEL.unten - KESSEL.hoehe - 12 - TRICHTER.hals - TRICHTER.hoehe;
}

/** Kreis aus Pixelreihen — bleibt beim Zoomen eckig wie der Rest. */
function pixelKreis(ctx, cx, cy, r, schritt = 2) {
    for (let y = -r; y < r; y += schritt) {
        const mitteY = y + schritt / 2;
        const halb = Math.sqrt(Math.max(0, r * r - mitteY * mitteY));
        if (halb < 0.5) continue;
        const x0 = Math.round((cx - halb) / schritt) * schritt;
        const x1 = Math.round((cx + halb) / schritt) * schritt;
        ctx.fillRect(x0, Math.round(cy + y), Math.max(schritt, x1 - x0), schritt);
    }
}

// ── Ruhender Teil ───────────────────────────────────────────────────────────

function sockel(ctx, mitte, boden) {
    const l = Math.round(mitte - FUSS.w / 2 + 6);
    const r = Math.round(mitte + FUSS.w / 2 - 6);
    const o = Math.round(boden - FUSS.d + 14);
    const u = boden - 6;
    // Schatten, Steinplatte mit Fugen, vordere Kante
    ctx.fillStyle = "rgba(20, 30, 10, 0.22)";
    ctx.fillRect(l - 3, o - 1, r - l + 6, u - o + 6);
    ctx.fillStyle = UMRISS;
    ctx.fillRect(l - 2, o - 2, r - l + 4, u - o + 4);
    ctx.fillStyle = "#a7a194";
    ctx.fillRect(l, o, r - l, u - o);
    for (let y = o; y < u - 2; y += 12) {
        const versatz = ((y - o) / 12) % 2 ? 9 : 0;
        for (let x = l + versatz; x < r - 4; x += 18) {
            ctx.fillStyle = (x * 7 + y * 3) % 5 === 0 ? "#bcb6a8" : "#b1ab9e";
            ctx.fillRect(x + 1, y + 1, 16, 10);
        }
    }
    ctx.fillStyle = LOOK.stein.dunkel;
    ctx.fillRect(l - 2, u - 2, r - l + 4, 6);
    ctx.fillStyle = LOOK.stein.hell;
    for (let x = l; x < r; x += 14) ctx.fillRect(x, u - 2, 9, 1);
}

/** Kupferkessel mit Nietenbändern, Kuppel, Ofenklappe und Druckanzeige (ohne Zeiger). */
function kessel(ctx, mitte, boden, nachts) {
    const l = mitte + KESSEL.l, r = mitte + KESSEL.r;
    const u = boden + KESSEL.unten, o = u - KESSEL.hoehe;
    const w = r - l;
    // Füße
    for (const fx of [l + 6, r - 14]) {
        ctx.fillStyle = UMRISS;
        ctx.fillRect(fx - 1, u - 2, 10, 12);
        ctx.fillStyle = EISEN.mittel;
        ctx.fillRect(fx, u - 1, 8, 10);
    }
    // Kessel: Umriss, Grundfarbe, Licht links, Schatten rechts
    ctx.fillStyle = UMRISS;
    ctx.fillRect(l - 2, o - 2, w + 4, KESSEL.hoehe + 4);
    ctx.fillStyle = KUPFER.mittel;
    ctx.fillRect(l, o, w, KESSEL.hoehe);
    ctx.fillStyle = KUPFER.hell;
    ctx.fillRect(l + 4, o, 12, KESSEL.hoehe);
    ctx.fillStyle = KUPFER.glanz;
    ctx.fillRect(l + 8, o + 4, 3, KESSEL.hoehe - 8);
    ctx.fillStyle = KUPFER.dunkel;
    ctx.fillRect(r - 12, o, 12, KESSEL.hoehe);
    // Kuppel
    ctx.fillStyle = UMRISS;
    ctx.beginPath();
    ctx.ellipse(mitte, o, w / 2 + 2, 16, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = KUPFER.mittel;
    ctx.beginPath();
    ctx.ellipse(mitte, o, w / 2, 14, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = KUPFER.hell;
    ctx.fillRect(l + 8, o - 10, 14, 8);
    // Messingbänder mit Nieten
    for (const by of [o + 2, o + Math.round(KESSEL.hoehe * 0.45), u - 10]) {
        ctx.fillStyle = UMRISS;
        ctx.fillRect(l - 3, by - 1, w + 6, 9);
        ctx.fillStyle = MESSING.mittel;
        ctx.fillRect(l - 2, by, w + 4, 7);
        ctx.fillStyle = MESSING.glanz;
        ctx.fillRect(l - 2, by, w + 4, 1);
        ctx.fillStyle = MESSING.dunkel;
        for (let x = l + 2; x < r; x += 8) ctx.fillRect(x, by + 3, 2, 2);
    }
    // Ofenklappe mit Glutschlitz
    const kx = mitte - 13, ky = u - 40;
    ctx.fillStyle = UMRISS;
    ctx.fillRect(kx - 2, ky - 2, 30, 26);
    ctx.fillStyle = EISEN.mittel;
    ctx.fillRect(kx, ky, 26, 22);
    ctx.fillStyle = EISEN.hell;
    ctx.fillRect(kx, ky, 26, 2);
    ctx.fillStyle = nachts ? "#ffb347" : "#d8682a";
    ctx.fillRect(kx + 4, ky + 9, 18, 4);
    ctx.fillStyle = MESSING.hell;
    ctx.fillRect(kx + 21, ky + 4, 3, 3);
    // Druckanzeige: Messingring, helles Zifferblatt, Striche
    const ax = mitte, ay = boden + ANZEIGE.dy;
    ctx.fillStyle = UMRISS;
    pixelKreis(ctx, ax, ay, ANZEIGE.r + 2, 1);
    ctx.fillStyle = MESSING.mittel;
    pixelKreis(ctx, ax, ay, ANZEIGE.r, 1);
    ctx.fillStyle = "#fbf4e2";
    pixelKreis(ctx, ax, ay, ANZEIGE.r - 3, 1);
    ctx.fillStyle = UMRISS;
    for (let i = 0; i <= 6; i++) {
        const a = Math.PI * (0.8 + (i / 6) * 1.4);
        ctx.fillRect(Math.round(ax + Math.cos(a) * (ANZEIGE.r - 6)), Math.round(ay + Math.sin(a) * (ANZEIGE.r - 6)), 2, 2);
    }
    // roter Bereich oben rechts
    ctx.fillStyle = "#c8382a";
    for (let i = 0; i < 4; i++) {
        const a = Math.PI * (1.85 + i * 0.08);
        ctx.fillRect(Math.round(ax + Math.cos(a) * (ANZEIGE.r - 5)), Math.round(ay + Math.sin(a) * (ANZEIGE.r - 5)), 2, 2);
    }
}

/** Hals und Trichter aus Messing auf der Kuppel. */
function trichter(ctx, mitte, boden) {
    const kuppel = boden + KESSEL.unten - KESSEL.hoehe - 12;
    const halsO = kuppel - TRICHTER.hals;
    // Hals
    ctx.fillStyle = UMRISS;
    ctx.fillRect(mitte - 10, halsO - 2, 20, TRICHTER.hals + 6);
    ctx.fillStyle = MESSING.mittel;
    ctx.fillRect(mitte - 8, halsO, 16, TRICHTER.hals + 4);
    ctx.fillStyle = MESSING.glanz;
    ctx.fillRect(mitte - 6, halsO, 3, TRICHTER.hals + 4);
    ctx.fillStyle = MESSING.dunkel;
    ctx.fillRect(mitte + 4, halsO, 4, TRICHTER.hals + 4);
    // Trichter als Trapez, oben die Öffnung
    const o = halsO - TRICHTER.hoehe;
    const bu = TRICHTER.breiteUnten / 2, bo = TRICHTER.breiteOben / 2;
    ctx.fillStyle = UMRISS;
    ctx.beginPath();
    ctx.moveTo(mitte - bu - 2, halsO + 2);
    ctx.lineTo(mitte - bo - 3, o);
    ctx.lineTo(mitte + bo + 3, o);
    ctx.lineTo(mitte + bu + 2, halsO + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = MESSING.mittel;
    ctx.beginPath();
    ctx.moveTo(mitte - bu, halsO);
    ctx.lineTo(mitte - bo, o + 2);
    ctx.lineTo(mitte + bo, o + 2);
    ctx.lineTo(mitte + bu, halsO);
    ctx.closePath();
    ctx.fill();
    // Licht links, Schatten rechts
    ctx.fillStyle = MESSING.hell;
    ctx.beginPath();
    ctx.moveTo(mitte - bu + 2, halsO);
    ctx.lineTo(mitte - bo + 4, o + 2);
    ctx.lineTo(mitte - bo + 22, o + 2);
    ctx.lineTo(mitte - bu + 7, halsO);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = MESSING.dunkel;
    ctx.beginPath();
    ctx.moveTo(mitte + bu - 5, halsO);
    ctx.lineTo(mitte + bo - 14, o + 2);
    ctx.lineTo(mitte + bo, o + 2);
    ctx.lineTo(mitte + bu, halsO);
    ctx.closePath();
    ctx.fill();
    // Rand und dunkle Öffnung
    ctx.fillStyle = UMRISS;
    ctx.beginPath();
    ctx.ellipse(mitte, o + 1, bo + 4, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = MESSING.glanz;
    ctx.beginPath();
    ctx.ellipse(mitte, o + 1, bo + 2, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2a1c10";
    ctx.beginPath();
    ctx.ellipse(mitte, o + 1, bo - 3, 4, 0, 0, Math.PI * 2);
    ctx.fill();
}

/** Schaltpult mit einer Lampe je Wetter (die laufende leuchtet) und einem Hebel. */
function pult(ctx, mitte, boden, wetter) {
    const l = mitte + PULT.l, r = mitte + PULT.r;
    const u = boden + PULT.unten, o = u - PULT.hoehe;
    block(ctx, l, o, r - l, PULT.hoehe, LOOK.holz, 4);
    // schräge Schalttafel oben
    ctx.fillStyle = UMRISS;
    ctx.fillRect(l - 2, o - 16, r - l + 4, 14);
    ctx.fillStyle = EISEN.mittel;
    ctx.fillRect(l, o - 14, r - l, 10);
    ctx.fillStyle = EISEN.hell;
    ctx.fillRect(l, o - 14, r - l, 2);
    LAMPEN.forEach((typ, i) => {
        const x = l + 5 + i * 10;
        ctx.fillStyle = UMRISS;
        ctx.fillRect(x - 1, o - 12, 8, 8);
        ctx.fillStyle = typ === wetter ? WETTER[typ].lampe : "#2b2f36";
        ctx.fillRect(x, o - 11, 6, 6);
        ctx.fillStyle = typ === wetter ? "#ffffff" : WETTER[typ].lampe;
        ctx.fillRect(x + 1, o - 10, 2, 2);
    });
    // Hebel: oben, wenn Ruhe — umgelegt, wenn bestellt
    const fuss = { x: r - 8, y: o - 4 };
    const kopf = wetter ? { x: r + 10, y: o - 30 } : { x: r - 22, y: o - 34 };
    ctx.strokeStyle = UMRISS;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(fuss.x, fuss.y);
    ctx.lineTo(kopf.x, kopf.y);
    ctx.stroke();
    ctx.strokeStyle = EISEN.hell;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fuss.x, fuss.y);
    ctx.lineTo(kopf.x, kopf.y);
    ctx.stroke();
    ctx.fillStyle = UMRISS;
    pixelKreis(ctx, kopf.x, kopf.y, 7, 1);
    ctx.fillStyle = LOOK.rot.mittel;
    pixelKreis(ctx, kopf.x, kopf.y, 5, 1);
    ctx.fillStyle = LOOK.rot.glanz;
    ctx.fillRect(Math.round(kopf.x - 3), Math.round(kopf.y - 3), 2, 2);
    // Kabel zum Kessel
    ctx.fillStyle = UMRISS;
    ctx.fillRect(r, u - 12, mitte + KESSEL.l - r, 5);
    ctx.fillStyle = EISEN.hell;
    ctx.fillRect(r, u - 11, mitte + KESSEL.l - r, 2);
}

/** Glastank rechts; die Flüssigkeit nimmt die Farbe des laufenden Wetters an. */
function tank(ctx, mitte, boden, wetter) {
    const l = mitte + TANK.l, r = mitte + TANK.r;
    const u = boden + TANK.unten, o = u - TANK.hoehe;
    const w = r - l;
    // Rohr vom Tank oben hinüber zum Kessel
    const rohrY = o - 12;
    ctx.fillStyle = UMRISS;
    ctx.fillRect(mitte + KESSEL.r - 2, rohrY - 2, l + w / 2 - (mitte + KESSEL.r) + 6, 10);
    ctx.fillRect(l + w / 2 - 5, rohrY - 2, 10, 16);
    ctx.fillStyle = KUPFER.mittel;
    ctx.fillRect(mitte + KESSEL.r, rohrY, l + w / 2 - (mitte + KESSEL.r) + 2, 6);
    ctx.fillRect(l + w / 2 - 3, rohrY, 6, 14);
    ctx.fillStyle = KUPFER.glanz;
    ctx.fillRect(mitte + KESSEL.r, rohrY, l + w / 2 - (mitte + KESSEL.r) + 2, 1);
    // Glas mit Flüssigkeit
    ctx.fillStyle = UMRISS;
    ctx.fillRect(l - 2, o - 2, w + 4, TANK.hoehe + 4);
    ctx.fillStyle = "#cfe4ea";
    ctx.fillRect(l, o, w, TANK.hoehe);
    const stand = wetter ? 0.86 : 0.42;
    const fl = WETTER[wetter]?.fluessig || "#7fb4d8";
    const fo = Math.round(u - TANK.hoehe * stand);
    ctx.fillStyle = fl;
    ctx.fillRect(l, fo, w, u - fo);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(l, fo, w, 2);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(l + 4, o + 4, 4, TANK.hoehe - 8);
    // Messingkappen oben und unten
    for (const [y, h] of [[o - 6, 8], [u - 4, 8]]) {
        ctx.fillStyle = UMRISS;
        ctx.fillRect(l - 4, y - 1, w + 8, h + 2);
        ctx.fillStyle = MESSING.mittel;
        ctx.fillRect(l - 3, y, w + 6, h);
        ctx.fillStyle = MESSING.glanz;
        ctx.fillRect(l - 3, y, w + 6, 1);
    }
    // Ständer
    ctx.fillStyle = UMRISS;
    ctx.fillRect(l + 2, u + 4, 6, 8);
    ctx.fillRect(r - 8, u + 4, 6, 8);
}

/** Ruhender Teil als Canvas. Fußpunkt bei (w / 2, h - UNTEN). */
export function baueWettermaschineBild(wetter, nachts) {
    const { w, h } = WETTERMASCHINE_BILD;
    const c = document.createElement("canvas");
    c.width = w * AUFLOESUNG;
    c.height = h * AUFLOESUNG;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.scale(AUFLOESUNG, AUFLOESUNG);
    const mitte = w / 2;
    const boden = h - UNTEN;
    sockel(ctx, mitte, boden);
    // Geländer hinten links und rechts, damit der Platz wie eine Anlage wirkt
    zaunSeite(ctx, mitte - FUSS.w / 2 + 8, boden - FUSS.d + 20, boden - 30);
    zaunSeite(ctx, mitte + FUSS.w / 2 - 10, boden - FUSS.d + 20, boden - 30);
    tank(ctx, mitte, boden, wetter);
    kessel(ctx, mitte, boden, nachts);
    trichter(ctx, mitte, boden);
    pult(ctx, mitte, boden, wetter);
    return c;
}

// ── Bewegte Teile ───────────────────────────────────────────────────────────

/** Zeiger der Druckanzeige: in Ruhe unten, bei laufendem Wetter im roten Bereich. */
function zeiger(ctx, x, fussY, wetter, zeit) {
    const ax = x, ay = fussY + ANZEIGE.dy;
    const grund = wetter ? Math.PI * 1.9 : Math.PI * 1.2;
    const a = grund + Math.sin(zeit * (wetter ? 9 : 1.3)) * (wetter ? 0.06 : 0.12);
    ctx.strokeStyle = "#a82a1e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + Math.cos(a) * (ANZEIGE.r - 5), ay + Math.sin(a) * (ANZEIGE.r - 5));
    ctx.stroke();
    ctx.fillStyle = UMRISS;
    ctx.fillRect(Math.round(ax - 1), Math.round(ay - 1), 3, 3);
}

/** Blasen im Tank, die aufsteigen. */
function blasen(ctx, x, fussY, wetter, zeit) {
    const l = x + TANK.l, r = x + TANK.r;
    const u = fussY + TANK.unten;
    const stand = wetter ? 0.86 : 0.42;
    const hoehe = TANK.hoehe * stand - 6;
    const anzahl = wetter ? 5 : 2;
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (let i = 0; i < anzahl; i++) {
        const t = ((zeit * (wetter ? 0.9 : 0.35) + i / anzahl) % 1);
        const bx = Math.round(l + 8 + ((i * 11) % (r - l - 14)) + Math.sin(zeit * 3 + i) * 1.5);
        const by = Math.round(u - 4 - t * hoehe);
        ctx.fillRect(bx, by, 3, 3);
    }
}

/** Eine Wolke aus drei Pixelkreisen, Farbreihe dunkel → hell. */
function wolke(ctx, cx, cy, gross, farben, alpha) {
    const basis = ctx.globalAlpha;
    ctx.globalAlpha = basis * alpha;
    const teile = [[-0.55, 0.15, 0.55], [0.5, 0.2, 0.5], [0, -0.1, 0.72]];
    ctx.fillStyle = farben[0];
    for (const [dx, dy, r] of teile) pixelKreis(ctx, cx + dx * gross, cy + dy * gross + 2, r * gross + 2);
    ctx.fillStyle = farben[1];
    for (const [dx, dy, r] of teile) pixelKreis(ctx, cx + dx * gross, cy + dy * gross, r * gross);
    ctx.fillStyle = farben[2];
    pixelKreis(ctx, cx - gross * 0.15, cy - gross * 0.3, gross * 0.34);
    ctx.globalAlpha = basis;
}

/** Was unter einer Wolke fällt oder funkelt, je Wetter. */
function wolkenWetter(ctx, cx, cy, gross, wetter, zeit, nr, alpha) {
    const basis = ctx.globalAlpha;
    ctx.globalAlpha = basis * alpha;
    if (wetter === "rain") {
        ctx.fillStyle = "#6fb6f2";
        for (let i = 0; i < 4; i++) {
            const t = (zeit * 1.6 + i * 0.27 + nr * 0.13) % 1;
            ctx.fillRect(Math.round(cx - gross * 0.6 + i * gross * 0.4), Math.round(cy + gross * 0.5 + t * 26), 2, 6);
        }
    } else if (wetter === "snow") {
        ctx.fillStyle = "#ffffff";
        for (let i = 0; i < 4; i++) {
            const t = (zeit * 0.6 + i * 0.25 + nr * 0.17) % 1;
            const sx = Math.round(cx - gross * 0.6 + i * gross * 0.4 + Math.sin(zeit * 2 + i) * 3);
            const sy = Math.round(cy + gross * 0.5 + t * 24);
            ctx.fillRect(sx - 1, sy, 3, 1);
            ctx.fillRect(sx, sy - 1, 1, 3);
        }
    } else if (wetter === "thunder") {
        // kurzer Blitz alle paar Sekunden, je Wolke versetzt
        const takt = (zeit * 0.7 + nr * 0.37) % 1;
        if (takt < 0.08) {
            ctx.fillStyle = "#ffe066";
            const bx = Math.round(cx + (nr % 2 ? 6 : -6));
            const by = Math.round(cy + gross * 0.45);
            ctx.fillRect(bx, by, 3, 8);
            ctx.fillRect(bx - 4, by + 7, 7, 3);
            ctx.fillRect(bx - 4, by + 9, 3, 9);
        }
    } else if (wetter === "moonlight") {
        for (let i = 0; i < 3; i++) {
            const funkel = Math.sin(zeit * 3 + i * 2.1 + nr) * 0.5 + 0.5;
            if (funkel < 0.35) continue;
            const sx = Math.round(cx - gross + i * gross * 0.9);
            const sy = Math.round(cy - gross * 0.6 + ((i * 7 + nr * 5) % 12));
            ctx.fillStyle = funkel > 0.8 ? "#ffffff" : "#e6dcff";
            ctx.fillRect(sx, sy - 2, 1, 5);
            ctx.fillRect(sx - 2, sy, 5, 1);
        }
    }
    ctx.globalAlpha = basis;
}

/** So hoch ballen sich die Wolken über dem Trichter (Weltpixel) — Pfeil und Name stehen darüber. */
const WOLKEN_HOEHE = 78;

/** Wolken aus dem Trichter: bei laufendem Wetter ein steter Strom, sonst ab und zu Dampf. */
function trichterWolken(ctx, x, fussY, wetter, zeit) {
    const o = trichterOben(fussY);
    if (wetter && WETTER[wetter]) {
        const farben = WETTER[wetter].wolke;
        // Die Wolken quellen aus dem Trichter und ballen sich knapp darüber, statt aus dem Bild zu steigen
        const anzahl = 5;
        for (let i = 0; i < anzahl; i++) {
            const t = (zeit * 0.2 + i / anzahl) % 1;
            const gross = 11 + t * 13;
            const cx = x + Math.sin(zeit * 0.6 + i * 1.9) * (4 + t * 30);
            const cy = o - 6 - t * (WOLKEN_HOEHE - 30);
            // ein- und ausblenden
            const alpha = Math.min(1, t * 6) * Math.min(1, (1 - t) * 2.5);
            wolke(ctx, cx, cy, gross, farben, alpha);
            wolkenWetter(ctx, cx, cy, gross, wetter, zeit, i, alpha);
        }
        return;
    }
    // Dampf: ein Wölkchen etwa alle 4 Sekunden
    const takt = 4;
    const t = (zeit % takt) / takt;
    if (t > 0.6) return;
    const s = t / 0.6;
    const alpha = Math.min(1, s * 5) * (1 - s) * 0.7;
    wolke(ctx, x + Math.sin(zeit) * 4, o - 6 - s * 60, 6 + s * 8, ["#d9dde0", "#eef1f3", "#ffffff"], alpha);
}

/** Lampe der laufenden Bestellung blinkt hell auf. */
function lampeBlinkt(ctx, x, fussY, wetter, zeit) {
    if (!wetter || !WETTER[wetter]) return;
    if (Math.sin(zeit * 6) < 0.2) return;
    const i = LAMPEN.indexOf(wetter);
    const l = x + PULT.l + 5 + i * 10;
    const o = fussY + PULT.unten - PULT.hoehe - 12;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(l + 1, o + 2, 4, 4);
}

/**
 * Die Wettermaschine zeichnen. (x, fussY) = Mitte der Unterkante des Fußabdrucks.
 * `wetter` = laufende Bestellung ("rain" | "snow" | "thunder" | "moonlight") oder null.
 * `nacht` 0..1. `cache` = Map, die der Aufrufer behält. Gibt die Bildfläche zurück
 * ({ x, y, w, h } in Weltpixeln) für Pfeil und Durchsicht.
 */
export function zeichneWettermaschine(ctx, x, fussY, wetter, zeit, nacht, cache) {
    const { w, h } = WETTERMASCHINE_BILD;
    const typ = WETTER[wetter] ? wetter : null;
    const nachts = (Number(nacht) || 0) > 0.35;
    const schluessel = `wm|${typ || "-"}|${nachts ? 1 : 0}`;
    let bild = cache?.get(schluessel);
    if (!bild) {
        bild = baueWettermaschineBild(typ, nachts);
        if (cache) {
            for (const k of cache.keys()) if (k.startsWith("wm|")) cache.delete(k);
            cache.set(schluessel, bild);
        }
    }
    const links = x - w / 2;
    ctx.drawImage(bild, links, fussY - (h - UNTEN), w, h);
    zeiger(ctx, x, fussY, typ, zeit);
    blasen(ctx, x, fussY, typ, zeit);
    lampeBlinkt(ctx, x, fussY, typ, zeit);
    trichterWolken(ctx, x, fussY, typ, zeit);
    // Läuft ein Wetter, gehören die Wolken mit zur Bildfläche: der Pfeil mit Namen steht dann darüber
    // `koerperY` = Oberkante der Maschine selbst (Trichterrand), für die Durchsicht in der Draufsicht.
    const oben = trichterOben(fussY) - (typ ? WOLKEN_HOEHE : 10);
    return { x: links, y: oben, w, h: fussY - oben, koerperY: trichterOben(fussY) - 10 };
}

/** Lichtpunkte bei Nacht (relativ zum Fußpunkt): Ofenglut, Schaltpult, Trichter bei Betrieb. */
export function wettermaschineLichter(wetter) {
    const liste = [
        { dx: 0, dy: KESSEL.unten - 30, radius: 80 },
        { dx: (PULT.l + PULT.r) / 2, dy: PULT.unten - PULT.hoehe - 8, radius: 50 },
    ];
    if (WETTER[wetter]) liste.push({ dx: 0, dy: trichterOben(0) - 20, radius: 110 });
    return liste;
}
