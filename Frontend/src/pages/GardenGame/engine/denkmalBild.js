// engine/denkmalBild.js
// Zeichnung des Hof-Denkmals (Backend core/denkmal.js): ein Sockel und darauf die
// Lieblingsfrucht als Statue, beides im Material der Stufe. Ganz im Code gezeichnet
// (keine Bild-KI, kein fremdes Bild), nur die Frucht ist das Erntebild der Sorte, in
// der Farbe des Materials eingefärbt.
//
// Der ruhende Teil (Sockel + Statue) liegt je Frucht und Stufe in einem eigenen
// Canvas. Jedes Bild kommt nur das Funkeln darüber dazu (Bronze bis Sternenstaub).
//
// Genutzt von engine/Renderer.js (Hof, eigene und fremde Denkmäler) und von
// ui/fenster/DenkmalFenster.jsx (Vorschau im Fenster).
import { DENKMAL_MATERIALIEN, denkmalMaterialIndex, denkmalWuchs } from "../ui/denkmal";
import { getPlantVisuals, SEED_CATALOGUE } from "./PlantSystem";

const SORTE = new Map(SEED_CATALOGUE.map((s) => [s.id, s]));
const UMRISS = "#2b1d12";
/** Zeichnung in doppelter Auflösung, damit sie beim Heranzoomen nicht verschwimmt. */
const AUFLOESUNG = 2;
/** Breite der Zeichnung in Weltpixeln (Fußabdruck 2 × 64, etwas Rand fürs Funkeln). */
export const DENKMAL_BILD_W = 160;
export const DENKMAL_BILD_H = 240;

/**
 * Farben je Material. `statue` färbt die Frucht ein, `licht`/`schatten` legen Glanz
 * und Tiefe darüber, `funkeln` = ob über der Statue Lichtpunkte blitzen.
 */
export const DENKMAL_LOOK = {
    holz: { dunkel: "#4a2c14", mittel: "#8a5a32", hell: "#b8854f", glanz: "#e0b07a", statue: "#8e5f36", licht: 0.2, schatten: 0.35, funkeln: 0, maserung: true },
    stein: { dunkel: "#4e555b", mittel: "#868d93", hell: "#b4babf", glanz: "#e4e8ea", statue: "#9aa1a6", licht: 0.3, schatten: 0.35, funkeln: 0 },
    bronze: { dunkel: "#5e2e0e", mittel: "#9a5424", hell: "#c47a3a", glanz: "#eab27a", statue: "#a8602a", licht: 0.5, schatten: 0.4, funkeln: 1, patina: "#4f9a80" },
    gold: { dunkel: "#8a5c08", mittel: "#d8a218", hell: "#f2c230", glanz: "#fff3a6", statue: "#f0b820", licht: 0.55, schatten: 0.35, funkeln: 2 },
    kristall: { dunkel: "#2f6e9a", mittel: "#6cb4e0", hell: "#b8e6fb", glanz: "#ffffff", statue: "#b4ecff", licht: 0.8, schatten: 0.12, funkeln: 3, facetten: true, aufhellen: 0.45 },
    sternenstaub: { dunkel: "#0a0e2a", mittel: "#1c2658", hell: "#34448a", glanz: "#ffe9a8", statue: "#26306a", licht: 0.3, schatten: 0.3, funkeln: 4, abdunkeln: 0.45, sterne: true },
};

/** Pfad des Fruchtbilds einer Sorte (dasselbe Bild wie ein geerntetes Stück). */
export function denkmalFruchtPfad(frucht) {
    const sorte = SORTE.get(frucht);
    if (!sorte) return null;
    return getPlantVisuals(frucht, sorte.singleUse !== false).harvestImage;
}

/** Maße des Aufbaus für eine Stufe (Weltpixel). */
function masse(stufe) {
    const stufeMat = Math.max(0, denkmalMaterialIndex(stufe));
    const wuchs = Math.max(1, denkmalWuchs(stufe));
    const breite = 100 + stufeMat * 4;
    const treppen = [1, 2, 2, 3, 3, 3][stufeMat];
    const schaftH = 24 + stufeMat * 4;
    const statue = Math.round(54 * (1 + 0.1 * (wuchs - 1)) * (1 + 0.07 * stufeMat));
    return { stufeMat, wuchs, breite, treppen, schaftH, statue };
}

/** Ein Block in Dreiviertelansicht: Vorderseite, schmale Oberseite, Kanten, Umriss. */
function block(ctx, x, y, w, h, look, oben = 5) {
    ctx.fillStyle = UMRISS;
    ctx.fillRect(x - 2, y - oben - 2, w + 4, h + oben + 4);
    ctx.fillStyle = look.hell;
    ctx.fillRect(x, y - oben, w, oben);
    ctx.fillStyle = look.mittel;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = look.glanz;
    ctx.fillRect(x, y - oben, w, 1);
    ctx.fillRect(x, y, 2, h);
    ctx.fillStyle = look.dunkel;
    ctx.fillRect(x + w - 3, y, 3, h);
    ctx.fillRect(x, y + h - 2, w, 2);
}

/** Holzmaserung bzw. Steinfugen auf einer Fläche. */
function oberflaeche(ctx, x, y, w, h, look, art) {
    ctx.fillStyle = look.dunkel;
    if (art === "holz") {
        for (let i = 6; i < h - 3; i += 7) ctx.fillRect(x + 4 + ((i * 7) % 9), y + i, w - 14 - ((i * 5) % 11), 1);
    } else if (art === "stein") {
        for (let i = 9; i < h - 3; i += 10) ctx.fillRect(x + 2, y + i, w - 5, 1);
        for (let i = 0; i * 10 < h - 3; i++) ctx.fillRect(x + 12 + (i % 2) * 18 + ((i * 13) % 20), y + i * 10 + 1, 1, 8);
    } else if (art === "bronze" && look.patina) {
        ctx.fillStyle = hexMitAlpha(look.patina, 0.7);
        for (let i = 0; i < Math.floor(w / 9); i++) ctx.fillRect(x + 3 + ((i * 29) % Math.max(1, w - 8)), y + h - 3 - ((i * 7) % 4), 3, 1);
    } else if (art === "sternenstaub") {
        ctx.fillStyle = look.glanz;
        for (let i = 0; i < Math.floor((w * h) / 140); i++) {
            const px = x + 3 + ((i * 37) % Math.max(1, w - 8));
            const py = y + 2 + ((i * 53) % Math.max(1, h - 5));
            ctx.globalAlpha = 0.35 + ((i * 29) % 5) / 10;
            ctx.fillRect(px, py, 1, 1);
        }
        ctx.globalAlpha = 1;
    }
}

/** Frucht in die Farbe des Materials tauchen, Form und Schattierung bleiben. */
function statueEinfaerben(img, groesse, look) {
    const s = Math.max(1, Math.round(groesse * AUFLOESUNG));
    const c = document.createElement("canvas");
    c.width = s;
    c.height = s;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    const nw = img.naturalWidth || img.width || s;
    const nh = img.naturalHeight || img.height || s;
    const k = Math.min(s / nw, s / nh);
    const dw = nw * k;
    const dh = nh * k;
    const dx = (s - dw) / 2;
    const dy = s - dh;
    g.drawImage(img, dx, dy, dw, dh);
    // Helle und dunkle Früchte auf dieselbe mittlere Helligkeit bringen, sonst wäre eine
    // goldene Aubergine fast schwarz und eine bronzene Banane blass wie Pfirsich.
    g.globalCompositeOperation = "source-atop";
    const hell = mittlereHelligkeit(g, s);
    const ZIEL = 0.42;
    if (hell > ZIEL) {
        g.fillStyle = `rgba(0, 0, 0, ${(hell - ZIEL) / hell})`;
        g.fillRect(0, 0, s, s);
    } else if (hell < ZIEL) {
        g.fillStyle = `rgba(255, 255, 255, ${(ZIEL - hell) / (1 - hell)})`;
        g.fillRect(0, 0, s, s);
    }
    // Kontrast etwas zusammenziehen, die Form bleibt lesbar
    g.fillStyle = "rgba(110, 110, 110, 0.25)";
    g.fillRect(0, 0, s, s);
    if (look.aufhellen) {
        // Kristall: heller Grund, sonst wird er stahlgrau
        g.fillStyle = `rgba(255, 255, 255, ${look.aufhellen})`;
        g.fillRect(0, 0, s, s);
    }
    // Farbton und Sättigung vom Material, Helligkeit von der Frucht
    g.globalCompositeOperation = "color";
    g.fillStyle = look.statue;
    g.fillRect(0, 0, s, s);
    // Licht von links oben, Schatten nach rechts unten
    g.globalCompositeOperation = "source-atop";
    const licht = g.createLinearGradient(0, 0, s, s);
    licht.addColorStop(0, hexMitAlpha(look.glanz, look.licht));
    licht.addColorStop(0.45, hexMitAlpha(look.glanz, 0));
    licht.addColorStop(0.6, hexMitAlpha(look.dunkel, 0));
    licht.addColorStop(1, hexMitAlpha(look.dunkel, look.schatten));
    g.fillStyle = licht;
    g.fillRect(0, 0, s, s);
    if (look.abdunkeln) {
        g.fillStyle = hexMitAlpha(look.dunkel, look.abdunkeln);
        g.fillRect(0, 0, s, s);
    }
    if (look.maserung) {
        // Holzmaserung quer über die Frucht
        g.fillStyle = hexMitAlpha(look.dunkel, 0.35);
        for (let y = 3; y < s; y += 5 * AUFLOESUNG) g.fillRect(0, y + Math.round(Math.sin(y) * 2), s, AUFLOESUNG);
    }
    if (look.patina) {
        // Grünspan in den Vertiefungen unten
        g.fillStyle = hexMitAlpha(look.patina, 0.55);
        for (let i = 0; i < 18; i++) {
            const px = (i * 37) % s;
            const py = s * 0.55 + ((i * 53) % Math.round(s * 0.45));
            g.fillRect(px, py, 2 * AUFLOESUNG, AUFLOESUNG);
        }
    }
    if (look.facetten) {
        // Schliff: schräge helle Kanten
        g.fillStyle = "rgba(255, 255, 255, 0.55)";
        for (let i = -s; i < s; i += Math.round(s / 3)) {
            for (let k = 0; k < s; k += AUFLOESUNG) g.fillRect(i + k, k, AUFLOESUNG, AUFLOESUNG);
        }
    }
    if (look.sterne) {
        // Sternenstaub in der Statue
        for (let i = 0; i < Math.round(s / 3); i++) {
            const px = (i * 41 + 7) % s;
            const py = (i * 67 + 3) % s;
            g.fillStyle = i % 4 === 0 ? "#ffffff" : hexMitAlpha(look.glanz, 0.8);
            g.fillRect(px, py, AUFLOESUNG, AUFLOESUNG);
        }
    }
    // „color“ hat auch die durchsichtigen Ränder gefärbt: zurück auf die Form der Frucht
    g.globalCompositeOperation = "destination-in";
    g.drawImage(img, dx, dy, dw, dh);
    g.globalCompositeOperation = "source-over";
    return c;
}

/** Mittlere Helligkeit (0–1) der deckenden Pixel. */
function mittlereHelligkeit(g, s) {
    let daten;
    try {
        daten = g.getImageData(0, 0, s, s).data;
    } catch {
        return 0.42; // fremde Quelle ohne Freigabe: lieber nicht angleichen
    }
    let summe = 0;
    let n = 0;
    for (let i = 0; i < daten.length; i += 4) {
        if (daten[i + 3] < 128) continue;
        summe += (0.2126 * daten[i] + 0.7152 * daten[i + 1] + 0.0722 * daten[i + 2]) / 255;
        n++;
    }
    return n ? summe / n : 0.42;
}

function hexMitAlpha(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/**
 * Ruhender Teil des Denkmals als Canvas (DENKMAL_BILD_W × DENKMAL_BILD_H Weltpixel,
 * doppelt aufgelöst). Der Fußpunkt (Mitte der Unterkante des Fußabdrucks) liegt bei
 * (DENKMAL_BILD_W / 2, DENKMAL_BILD_H - 8). `img` = Fruchtbild, darf fehlen (dann nur
 * der Sockel, nicht zwischenspeichern).
 */
export function baueDenkmalBild(stufe, img) {
    const material = DENKMAL_MATERIALIEN[Math.max(0, denkmalMaterialIndex(stufe))].id;
    const look = DENKMAL_LOOK[material];
    const m = masse(stufe);
    const c = document.createElement("canvas");
    c.width = DENKMAL_BILD_W * AUFLOESUNG;
    c.height = DENKMAL_BILD_H * AUFLOESUNG;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.scale(AUFLOESUNG, AUFLOESUNG);

    const mitte = DENKMAL_BILD_W / 2;
    let boden = DENKMAL_BILD_H - 8;

    // Schatten auf dem Gras
    ctx.fillStyle = "rgba(20, 30, 10, 0.28)";
    ctx.beginPath();
    ctx.ellipse(mitte, boden - 2, m.breite / 2 + 8, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stufen, von unten nach oben schmaler
    for (let i = 0; i < m.treppen; i++) {
        const w = m.breite - i * 12;
        block(ctx, Math.round(mitte - w / 2), boden - 10, w, 10, look);
        oberflaeche(ctx, Math.round(mitte - w / 2), boden - 10, w, 10, look, material);
        boden -= 15;
    }

    // Schaft mit Tafel
    const schaftW = m.breite - m.treppen * 12 - 8;
    const sx = Math.round(mitte - schaftW / 2);
    const sy = boden - m.schaftH;
    block(ctx, sx, sy, schaftW, m.schaftH, look);
    oberflaeche(ctx, sx, sy, schaftW, m.schaftH, look, material);
    const tafelW = 30;
    const tafelH = 15;
    const tx = Math.round(mitte - tafelW / 2);
    const ty = Math.round(sy + (m.schaftH - tafelH) / 2);
    ctx.fillStyle = UMRISS;
    ctx.fillRect(tx - 1, ty - 1, tafelW + 2, tafelH + 2);
    ctx.fillStyle = material === "holz" || material === "stein" ? "#3b2516" : look.dunkel;
    ctx.fillRect(tx, ty, tafelW, tafelH);
    ctx.fillStyle = material === "holz" || material === "stein" ? "#f3e3c3" : look.glanz;
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(stufe), mitte, ty + tafelH / 2 + 1);
    if (material === "bronze" || material === "gold") {
        // Nieten an der Tafel
        ctx.fillStyle = look.glanz;
        for (const nx of [tx + 2, tx + tafelW - 4]) for (const ny of [ty + 2, ty + tafelH - 4]) ctx.fillRect(nx, ny, 2, 2);
    }

    // Deckplatte
    const platteW = schaftW + 12;
    const px = Math.round(mitte - platteW / 2);
    const py = sy - 9;
    block(ctx, px, py, platteW, 6, look, 4);
    if (m.stufeMat >= 3) {
        // Kugeln auf den Ecken ab Gold
        for (const kx of [px - 2, px + platteW - 6]) {
            ctx.fillStyle = UMRISS;
            ctx.fillRect(kx - 1, py - 11, 10, 9);
            ctx.fillStyle = look.hell;
            ctx.fillRect(kx, py - 10, 8, 7);
            ctx.fillStyle = look.glanz;
            ctx.fillRect(kx + 1, py - 9, 3, 2);
        }
    }
    if (material === "kristall") {
        // Kristallspitzen an den Treppenecken
        ctx.fillStyle = look.hell;
        for (const [kx, richtung] of [[mitte - m.breite / 2 + 4, -1], [mitte + m.breite / 2 - 4, 1]]) {
            ctx.strokeStyle = UMRISS;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(kx, DENKMAL_BILD_H - 18);
            ctx.lineTo(kx + richtung * 5, DENKMAL_BILD_H - 38);
            ctx.lineTo(kx + richtung * 9, DENKMAL_BILD_H - 18);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
    }

    // Statue
    if (img) {
        const statue = statueEinfaerben(img, m.statue, look);
        const oben = py - 4 - m.statue + 3;
        // Umriss: die Form viermal um einen Pixel versetzt dunkel, dann die Statue darüber
        const umriss = document.createElement("canvas");
        umriss.width = statue.width;
        umriss.height = statue.height;
        const u = umriss.getContext("2d");
        u.drawImage(statue, 0, 0);
        u.globalCompositeOperation = "source-in";
        u.fillStyle = UMRISS;
        u.fillRect(0, 0, umriss.width, umriss.height);
        for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
            ctx.drawImage(umriss, mitte - m.statue / 2 + ox, oben + oy, m.statue, m.statue);
        }
        ctx.save();
        if (material === "kristall") ctx.globalAlpha = 0.88;
        ctx.drawImage(statue, mitte - m.statue / 2, oben, m.statue, m.statue);
        ctx.restore();
    }
    return c;
}

/** Stellen, an denen es über der Statue funkelt (relativ zur Statuenmitte, in Statuengrößen). */
const FUNKEL_STELLEN = [[-0.3, -0.25], [0.28, -0.05], [-0.1, 0.2], [0.35, -0.38], [-0.4, 0.05], [0.05, -0.45], [0.2, 0.3], [-0.25, -0.5]];

/**
 * Das Denkmal zeichnen. (x, fussY) = Mitte der Unterkante des Fußabdrucks in
 * Weltpixeln. `cache` = Map, die der Aufrufer behält (je Frucht und Stufe ein Bild).
 * `zeit` in Sekunden für das Funkeln.
 */
export function zeichneDenkmal(ctx, x, fussY, stufe, frucht, img, zeit, cache) {
    if (!(stufe > 0)) return;
    const schluessel = `${frucht}|${stufe}`;
    let bild = cache?.get(schluessel);
    if (!bild) {
        bild = baueDenkmalBild(stufe, img);
        if (img && cache) {
            if (cache.size > 40) cache.clear();
            cache.set(schluessel, bild);
        }
    }
    const links = x - DENKMAL_BILD_W / 2;
    const oben = fussY - (DENKMAL_BILD_H - 8);
    ctx.drawImage(bild, links, oben, DENKMAL_BILD_W, DENKMAL_BILD_H);

    const material = DENKMAL_MATERIALIEN[Math.max(0, denkmalMaterialIndex(stufe))].id;
    const look = DENKMAL_LOOK[material];
    if (!look.funkeln) return;
    const m = masse(stufe);
    // Mitte der Statue: über Treppen, Schaft und Platte
    const statueMitteY = fussY - m.treppen * 15 - m.schaftH - 13 - m.statue / 2 + 3;
    const anzahl = Math.min(FUNKEL_STELLEN.length, 1 + look.funkeln * 2);
    ctx.save();
    for (let i = 0; i < anzahl; i++) {
        // Jeder Punkt blitzt für sich auf und verlischt wieder
        const phase = (zeit * (0.5 + (i % 3) * 0.17) + i * 0.37) % 1;
        const a = phase < 0.5 ? Math.sin(phase * 2 * Math.PI) : 0;
        if (a <= 0.05) continue;
        const [fx, fy] = FUNKEL_STELLEN[i];
        const sx = Math.round(x + fx * m.statue);
        const sy = Math.round(statueMitteY + fy * m.statue);
        const r = 2 + Math.round(a * 3);
        ctx.globalAlpha = a;
        ctx.fillStyle = look.glanz;
        ctx.fillRect(sx - r, sy, r * 2 + 1, 1);
        ctx.fillRect(sx, sy - r, 1, r * 2 + 1);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(sx - 1, sy - 1, 3, 3);
    }
    ctx.restore();
}
