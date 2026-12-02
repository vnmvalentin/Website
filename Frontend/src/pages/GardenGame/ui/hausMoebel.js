// ui/hausMoebel.js
// Möbel aus dem Gold-Shop fürs Haus (22.11.2026) — Maße und Pixelbilder. Preise, Namen und „schon gekauft“ kommen
// vom Server (Backend core/reskins.js, Kategorie moebel, dieselben IDs); wo ein Möbel steht, steht in hausLayout
// (Backend core/haus.js). Gemalt wird wie die übrigen Möbel in ui/HausInnen.jsx: je Möbel eine kleine Fläche,
// `tiefe` = wie viel davon am Boden steht (Kollision und Reihenfolge beim Zeichnen).
import { leinwand, malerFuer } from "./hausRaum";

export const NEUE_MOEBEL = {
    zimmerpalme: { w: 16, h: 30, tiefe: 6, malen: (p) => {
        const wedel = [[7, 0, 2, 8], [3, 2, 4, 2], [9, 2, 4, 2], [1, 4, 4, 2], [11, 4, 4, 2], [0, 7, 3, 2], [13, 7, 3, 2], [4, 6, 3, 2], [9, 6, 3, 2], [2, 10, 3, 2], [11, 10, 3, 2]];
        for (const [x, y, w, h] of wedel) { p("#3f7a35", x, y, w, h); p("#5f9a43", x, y, w, 1); }
        p("#6e4426", 7, 8, 2, 13);
        p("#8a5a32", 7, 8, 1, 13);
        p("#3b2516", 3, 20, 10, 10);
        p("#c8703a", 4, 21, 8, 8);
        p("#e08a4a", 4, 21, 8, 2);
        p("#a8543a", 4, 27, 8, 2);
    } },
    sessel: { w: 18, h: 20, tiefe: 10, malen: (p) => {
        p("#3b2516", 2, 0, 14, 12);
        p("#3f7a55", 3, 1, 12, 11);
        p("#5f9a6a", 3, 1, 12, 1);
        for (const x of [5, 9, 13]) p("#2f5a40", x, 4, 1, 1);
        // Ohren und Armlehnen
        p("#3b2516", 0, 3, 3, 15); p("#3b2516", 15, 3, 3, 15);
        p("#3f7a55", 1, 4, 2, 13); p("#3f7a55", 15, 4, 2, 13);
        p("#5f9a6a", 1, 4, 2, 1); p("#5f9a6a", 15, 4, 2, 1);
        // Sitzkissen
        p("#3b2516", 2, 11, 14, 7);
        p("#e8d7a8", 3, 11, 12, 4);
        p("#fff3c4", 3, 11, 12, 1);
        p("#2f5a40", 3, 15, 12, 2);
        p("#3b2516", 2, 18, 3, 2); p("#3b2516", 13, 18, 3, 2);
    } },
    buecherregal: { w: 26, h: 40, tiefe: 8, malen: (p) => {
        p("#3b2516", 0, 0, 26, 39);
        p("#8a5a32", 1, 1, 24, 37);
        p("#b07a45", 1, 1, 24, 1);
        const farben = ["#a8443a", "#4a78b5", "#5a7a3a", "#e0b24a", "#7a6ab8", "#2a6a6a", "#d8762a", "#c8407a"];
        for (let r = 0; r < 4; r++) {
            const y = 3 + r * 9;
            p("#4a2f1c", 2, y, 22, 7);
            for (let x = 3, i = 0; x < 23; i++) {
                const breit = 1 + ((r * 3 + i * 5) % 3 === 0 ? 2 : 1);
                const hoch = 5 + ((r + i) % 3 === 0 ? 1 : 0);
                if (x + breit > 23) break;
                // ab und zu eine Lücke oder ein liegendes Buch
                if ((r * 7 + i * 3) % 11 === 5) { p("#e8d7a8", x, y + 5, 4, 1); p("#a8443a", x, y + 4, 4, 1); x += 5; continue; }
                p(farben[(r * 5 + i * 3) % farben.length], x, y + 7 - hoch, breit, hoch);
                p("#fff3c4", x, y + 8 - hoch, breit, 1);
                x += breit + 1;
            }
            p("#b07a45", 1, y + 7, 24, 2);
            p("#c9915a", 1, y + 7, 24, 1);
        }
        p("#3b2516", 1, 38, 3, 2); p("#3b2516", 22, 38, 3, 2);
    } },
    sofa: { w: 38, h: 22, tiefe: 12, malen: (p) => {
        // Rückenlehne
        p("#3b2516", 2, 0, 34, 12);
        p("#a8443a", 3, 1, 32, 11);
        p("#c75a4e", 3, 1, 32, 1);
        p("#8a332b", 14, 2, 1, 9); p("#8a332b", 24, 2, 1, 9);
        // Armlehnen
        p("#3b2516", 0, 4, 4, 16); p("#3b2516", 34, 4, 4, 16);
        p("#a8443a", 1, 5, 3, 14); p("#a8443a", 34, 5, 3, 14);
        p("#c75a4e", 1, 5, 3, 1); p("#c75a4e", 34, 5, 3, 1);
        // Sitzfläche mit drei Polstern
        p("#3b2516", 3, 11, 32, 8);
        for (const x of [4, 14, 24]) { p("#c75a4e", x, 11, 10, 5); p("#e07a6a", x, 11, 10, 1); p("#8a332b", x + 9, 12, 1, 4); }
        p("#8a332b", 4, 16, 30, 2);
        // Zierkissen
        p("#e0b24a", 5, 7, 6, 5); p("#f6d68a", 5, 7, 6, 1); p("#8a6a20", 7, 9, 2, 1);
        p("#3b2516", 2, 20, 3, 2); p("#3b2516", 33, 20, 3, 2);
    } },
    esstisch: { w: 36, h: 26, tiefe: 16, malen: (p) => {
        // Stühle hinter dem Tisch
        for (const x of [5, 23]) {
            p("#3b2516", x, 0, 8, 12);
            p("#9c6a3c", x + 1, 1, 6, 10);
            p("#b07a45", x + 1, 1, 6, 1);
            p("#6e4426", x + 2, 4, 4, 1); p("#6e4426", x + 2, 7, 4, 1);
        }
        // Tischplatte mit Decke und Geschirr
        p("#3b2516", 0, 8, 36, 9);
        p("#b07a45", 1, 9, 34, 7);
        p("#c9915a", 1, 9, 34, 1);
        p("#f0ead8", 10, 9, 16, 7); p("#d8d0b8", 10, 15, 16, 1);
        p("#ffffff", 4, 11, 4, 3); p("#d8d0b8", 5, 12, 2, 1);
        p("#ffffff", 28, 11, 4, 3); p("#d8d0b8", 29, 12, 2, 1);
        // Obstschale in der Mitte
        p("#8a6a20", 14, 12, 8, 3); p("#e0b24a", 14, 12, 8, 1);
        p("#c8403a", 15, 10, 2, 2); p("#f2c14e", 17, 9, 2, 3); p("#5f9a43", 19, 10, 2, 2);
        // Beine
        p("#3b2516", 2, 17, 3, 9); p("#3b2516", 31, 17, 3, 9);
        p("#8a5a32", 3, 17, 1, 8); p("#8a5a32", 32, 17, 1, 8);
        // Hocker vorn
        p("#3b2516", 13, 19, 10, 5); p("#9c6a3c", 14, 20, 8, 3); p("#b07a45", 14, 20, 8, 1);
        p("#3b2516", 14, 24, 2, 2); p("#3b2516", 20, 24, 2, 2);
    } },
    katzenbaum: { w: 22, h: 40, tiefe: 10, malen: (p) => {
        // Stamm mit Sisal
        p("#3b2516", 8, 6, 6, 28);
        for (let y = 7; y < 33; y++) p(y % 2 ? "#d8c08a" : "#b89a5a", 9, y, 4, 1);
        // oberste Liegefläche mit Körbchen
        p("#3b2516", 2, 2, 18, 5);
        p("#7a6ab8", 3, 3, 16, 3); p("#9a8ad8", 3, 3, 16, 1);
        p("#3b2516", 4, 0, 14, 3); p("#e8dcff", 5, 1, 12, 2);
        // mittlere Plattform seitlich
        p("#3b2516", 11, 16, 11, 4);
        p("#7a6ab8", 12, 17, 9, 2); p("#9a8ad8", 12, 17, 9, 1);
        // Höhle unten
        p("#3b2516", 0, 26, 22, 12);
        p("#7a6ab8", 1, 27, 20, 10); p("#9a8ad8", 1, 27, 20, 1);
        p("#1e1a26", 4, 30, 8, 7); p("#1e1a26", 5, 29, 6, 1);
        // Spielmaus an der Schnur
        p("#d8c08a", 17, 20, 1, 5); p("#8a8a94", 16, 25, 3, 2); p("#e85a8a", 16, 25, 1, 1);
        p("#3b2516", 0, 38, 22, 2);
    } },
    standuhr: { w: 12, h: 40, tiefe: 6, malen: (p) => {
        p("#3b2516", 1, 0, 10, 2); p("#b07a45", 2, 0, 8, 1);
        p("#3b2516", 0, 2, 12, 12);
        p("#8a5a32", 1, 3, 10, 10);
        // Zifferblatt
        p("#3b2516", 2, 4, 8, 8); p("#fff3c4", 3, 5, 6, 6);
        p("#3b2516", 6, 6, 1, 3); p("#3b2516", 6, 8, 2, 1); p("#8a6a20", 6, 5, 1, 1); p("#8a6a20", 6, 10, 1, 1); p("#8a6a20", 3, 8, 1, 1); p("#8a6a20", 8, 8, 1, 1);
        // Pendelkasten
        p("#3b2516", 1, 14, 10, 20);
        p("#6e4426", 2, 15, 8, 18);
        p("#2a1a10", 3, 16, 6, 16);
        p("#e0b24a", 6, 16, 1, 10); p("#e0b24a", 5, 26, 3, 3); p("#f6d68a", 5, 26, 1, 1);
        // Sockel
        p("#3b2516", 0, 34, 12, 6); p("#8a5a32", 1, 35, 10, 4); p("#a8743f", 1, 35, 10, 1);
    } },
    kamin: { w: 32, h: 38, tiefe: 8, malen: (p) => {
        // Schornstein und Sims
        p("#3b3b44", 8, 0, 16, 10); p("#6f6c66", 9, 0, 14, 10);
        for (let y = 1; y < 10; y += 3) for (let x = 9 + (y % 2 ? 0 : 3); x < 22; x += 6) p("#55524c", x, y, 1, 2);
        p("#3b2516", 0, 9, 32, 4); p("#b07a45", 1, 9, 30, 3); p("#c9915a", 1, 9, 30, 1);
        // Mauerwerk
        p("#3b3b44", 1, 13, 30, 25);
        p("#8d8a82", 2, 13, 28, 24);
        for (let y = 13, r = 0; y < 37; y += 4, r++) { p("#6f6c66", 2, y + 3, 28, 1); for (let x = r % 2 ? 2 : 6; x < 30; x += 8) p("#6f6c66", x, y, 1, 3); }
        // Feuerstelle
        p("#1e1e24", 7, 18, 18, 19); p("#1e1e24", 9, 16, 14, 2);
        p("#6e4426", 9, 33, 14, 3); p("#8a5a32", 10, 32, 12, 2);
        for (const [x, y, w, h, c] of [[11, 26, 10, 7, "#c8501a"], [12, 23, 8, 8, "#f2862a"], [14, 21, 4, 9, "#ffd84a"], [15, 19, 2, 4, "#ffd84a"], [13, 27, 6, 4, "#fff3a0"]]) p(c, x, y, w, h);
        // Dinge auf dem Sims
        p("#e0b24a", 4, 6, 3, 3); p("#f6d68a", 4, 6, 1, 1);
        p("#5f9a43", 25, 5, 3, 2); p("#a8543a", 25, 7, 3, 2);
    } },
};

export const NEUE_MOEBEL_IDS = Object.keys(NEUE_MOEBEL);

/** Das Möbel als kleine Zeichenfläche (für den Raum). */
export function moebelFlaeche(id) {
    const form = NEUE_MOEBEL[id];
    if (!form) return null;
    const c = leinwand(form.w, form.h);
    form.malen(malerFuer(c.getContext("2d")));
    return c;
}

const cache = new Map();
/** Vorschaubild für den Gold-Shop (vierfach, harte Kanten). */
export function moebelVorschau(id) {
    if (cache.has(id)) return cache.get(id);
    const klein = typeof document === "undefined" ? null : moebelFlaeche(id);
    if (!klein) return null;
    const c = leinwand(klein.width * 4, klein.height * 4);
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.drawImage(klein, 0, 0, c.width, c.height);
    const url = c.toDataURL("image/png");
    cache.set(id, url);
    return url;
}
