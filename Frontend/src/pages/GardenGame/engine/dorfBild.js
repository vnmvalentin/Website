// engine/dorfBild.js
// Zeichnung der vier Dorfgebäude (Backend world/dorf.js): Mühle, Gewächshaus, Markthalle,
// Leuchtturm. Ganz im Code gezeichnet wie das Hof-Denkmal (engine/denkmalBild.js), keine
// Bild-KI, kein fremdes Bild.
//
// Jedes Gebäude wächst sichtbar mit: Stufe 0 ist eine Baustelle, dann ein neuer Ausbau
// alle 5 Stufen (dieselben Stufen, an denen etwas Neues freigeschaltet wird). Solange
// für die nächste Stufe gesammelt wird, steht seitlich ein Gerüst, das mit dem schon
// Gegebenen in Vierteln höher wird. Auf dem Schild am Tor steht die Stufe.
//
// Der ruhende Teil liegt je Gebäude, Ausbau, Gerüst und Stufe in einem eigenen Canvas.
// Jedes Bild kommen nur die Mühlenflügel, der Lichtstrahl des Leuchtturms und die Fahnen
// dazu.
//
// Genutzt von engine/Renderer.js (Welt) und ui/fenster/DorfFenster.jsx (Vorschau).

const UMRISS = "#2b1d12";
/** Zeichnung in doppelter Auflösung, damit sie beim Heranzoomen nicht verschwimmt. */
const AUFLOESUNG = 2;
/** Abstand des Fußpunkts von der Unterkante des Bildes. */
const UNTEN = 8;

/** Bildgröße je Gebäude in Weltpixeln (für den größten Ausbau bemessen). */
export const DORF_BILD = {
    muehle: { w: 300, h: 390 },
    gewaechshaus: { w: 420, h: 300 },
    markthalle: { w: 420, h: 330 },
    leuchtturm: { w: 240, h: 440 },
};

/** Fußabdruck in Weltpixeln — muss zu DORF_BAUPLAETZE in engine/MapConfig.js passen. */
const FUSS = {
    muehle: { w: 192, d: 128 },
    gewaechshaus: { w: 384, d: 128 },
    markthalle: { w: 384, d: 128 },
    leuchtturm: { w: 192, d: 128 },
};

/** Ausbau zu einer Stufe: 0 = Baustelle, 1 ab Stufe 1, 2 ab 5, 3 ab 10, 4 ab 15. */
export function dorfAusbau(stufe) {
    const s = Math.max(0, Math.floor(Number(stufe) || 0));
    if (s === 0) return 0;
    return Math.min(4, 1 + Math.floor(s / 5));
}

const LOOK = {
    holz: { dunkel: "#4a2c14", mittel: "#8a5a32", hell: "#b8854f", glanz: "#e0b07a" },
    holzHell: { dunkel: "#6e4426", mittel: "#c08a52", hell: "#dcae74", glanz: "#f0cf9a" },
    stein: { dunkel: "#4e555b", mittel: "#868d93", hell: "#b4babf", glanz: "#e4e8ea" },
    putz: { dunkel: "#9c8566", mittel: "#e6d8b8", hell: "#f4ead2", glanz: "#fffaf0" },
    ziegel: { dunkel: "#6e1f14", mittel: "#a8402a", hell: "#cc6448", glanz: "#e88a6a" },
    schiefer: { dunkel: "#2c3440", mittel: "#4a5666", hell: "#6c7a8c", glanz: "#9aa8b8" },
    weiss: { dunkel: "#9a948a", mittel: "#eee8dc", hell: "#faf6ee", glanz: "#ffffff" },
    rot: { dunkel: "#6a1a14", mittel: "#b8352a", hell: "#d85a44", glanz: "#f08a70" },
    gruen: { dunkel: "#1f4a2a", mittel: "#2f7a40", hell: "#4fa45a", glanz: "#8ad08a" },
    gold: { dunkel: "#8a5c08", mittel: "#d8a218", hell: "#f2c230", glanz: "#fff3a6" },
};
const GLAS = "rgba(186, 228, 240, 0.55)";
const GLAS_GLANZ = "rgba(255, 255, 255, 0.55)";
const FENSTER_NACHT = "#ffd97a";

/** Ein Block in Dreiviertelansicht: Vorderseite, schmale Oberseite, Kanten, Umriss. */
function block(ctx, x, y, w, h, look, oben = 5) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    ctx.fillStyle = UMRISS;
    ctx.fillRect(x - 2, y - oben - 2, w + 4, h + oben + 4);
    if (oben > 0) {
        ctx.fillStyle = look.hell;
        ctx.fillRect(x, y - oben, w, oben);
        ctx.fillStyle = look.glanz;
        ctx.fillRect(x, y - oben, w, 1);
    }
    ctx.fillStyle = look.mittel;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = look.glanz;
    ctx.fillRect(x, y, 2, h);
    ctx.fillStyle = look.dunkel;
    ctx.fillRect(x + w - 3, y, 3, h);
    ctx.fillRect(x, y + h - 2, w, 2);
}

/** Satteldach von vorn: Giebeldreieck in der Mitte, Dachflächen links und rechts. */
function giebelDach(ctx, x, y, w, h, look, ueberstand = 8) {
    // Dachfläche als Trapez (Traufe unten breiter), darauf Ziegelreihen
    const l = Math.round(x - ueberstand);
    const r = Math.round(x + w + ueberstand);
    const o = Math.round(y - h);
    ctx.fillStyle = UMRISS;
    ctx.beginPath();
    ctx.moveTo(l - 2, y + 2);
    ctx.lineTo(x + w / 2, o - 3);
    ctx.lineTo(r + 2, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = look.mittel;
    ctx.beginPath();
    ctx.moveTo(l, y);
    ctx.lineTo(x + w / 2, o);
    ctx.lineTo(r, y);
    ctx.closePath();
    ctx.fill();
    // Licht auf der linken Hälfte, Schatten rechts
    ctx.fillStyle = look.hell;
    ctx.beginPath();
    ctx.moveTo(l + 3, y - 1);
    ctx.lineTo(x + w / 2, o + 3);
    ctx.lineTo(x + w / 2, y - 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = look.dunkel;
    for (let i = 7; i < h - 4; i += 7) {
        const t = i / h;
        const halb = (r - l) / 2 * t;
        ctx.fillRect(Math.round(x + w / 2 - halb), Math.round(o + i), Math.round(halb * 2), 1);
    }
    ctx.fillRect(l, y - 2, r - l, 2);
}

/** Fenster mit Rahmen und Kreuz; nachts warm erleuchtet. */
function fenster(ctx, x, y, w, h, nachts = false) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = UMRISS;
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = nachts ? FENSTER_NACHT : "#5f8fa8";
    ctx.fillRect(x, y, w, h);
    if (!nachts) {
        ctx.fillStyle = "#9cc8dc";
        ctx.fillRect(x, y, Math.max(1, Math.round(w / 2) - 1), Math.max(1, Math.round(h / 2) - 1));
    }
    ctx.fillStyle = "#f4ead2";
    ctx.fillRect(x + Math.round(w / 2) - 1, y, 2, h);
    ctx.fillRect(x, y + Math.round(h / 2) - 1, w, 2);
}

/** Tür mit Rundbogen oben. */
function tuer(ctx, x, y, w, h, look = LOOK.holz) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = UMRISS;
    ctx.fillRect(x - 2, y - 2, w + 4, h + 2);
    ctx.fillStyle = look.dunkel;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = look.mittel;
    for (let i = 2; i < w - 1; i += 5) ctx.fillRect(x + i, y + 2, 3, h - 2);
    ctx.fillStyle = LOOK.gold.hell;
    ctx.fillRect(x + w - 5, y + Math.round(h / 2), 2, 2);
}

/** Steinfugen auf einer Wand. */
function fugen(ctx, x, y, w, h, look) {
    ctx.fillStyle = look.dunkel;
    for (let i = 8; i < h - 2; i += 8) ctx.fillRect(Math.round(x + 2), Math.round(y + i), Math.round(w - 5), 1);
    for (let i = 0; i * 8 < h - 2; i++) {
        for (let k = 6 + (i % 2) * 9; k < w - 4; k += 18) ctx.fillRect(Math.round(x + k), Math.round(y + i * 8 + 1), 1, 7);
    }
}

/** Fachwerk: dunkle Balken auf hellem Putz. */
function fachwerk(ctx, x, y, w, h) {
    ctx.fillStyle = LOOK.holz.dunkel;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), 3);
    ctx.fillRect(Math.round(x), Math.round(y + h - 3), Math.round(w), 3);
    const felder = Math.max(2, Math.round(w / 36));
    const fw = w / felder;
    for (let i = 0; i <= felder; i++) ctx.fillRect(Math.round(x + i * fw - (i === felder ? 3 : 0)), Math.round(y), 3, Math.round(h));
    ctx.strokeStyle = LOOK.holz.dunkel;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < felder; i++) {
        if (i % 2) continue;
        ctx.beginPath();
        ctx.moveTo(x + i * fw + 2, y + h - 2);
        ctx.lineTo(x + (i + 1) * fw - 2, y + 2);
        ctx.stroke();
    }
}

/** Schild mit der Stufe vorn am Bauplatz (Pfosten + Tafel). */
function stufenSchild(ctx, x, boden, stufe) {
    const w = 26, h = 16;
    ctx.fillStyle = UMRISS;
    ctx.fillRect(x - 3, boden - 26, 6, 26);
    ctx.fillStyle = LOOK.holz.mittel;
    ctx.fillRect(x - 2, boden - 25, 4, 24);
    ctx.fillStyle = UMRISS;
    ctx.fillRect(x - w / 2 - 1, boden - 26 - h - 1, w + 2, h + 2);
    ctx.fillStyle = "#3b2516";
    ctx.fillRect(x - w / 2, boden - 26 - h, w, h);
    ctx.fillStyle = "#f3e3c3";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(stufe), x, boden - 26 - h / 2 + 1);
}

/** Bauplatz: festgestampfte Fläche mit Steinkante über den ganzen Fußabdruck. */
function bauplatz(ctx, mitte, boden, fuss) {
    const l = Math.round(mitte - fuss.w / 2 + 4);
    const o = Math.round(boden - fuss.d + 6);
    const w = fuss.w - 8;
    const d = fuss.d - 8;
    ctx.fillStyle = "rgba(20, 30, 10, 0.22)";
    ctx.fillRect(l - 3, o - 1, w + 6, d + 4);
    ctx.fillStyle = "#b9a47c";
    ctx.fillRect(l, o, w, d);
    ctx.fillStyle = "#a8936a";
    for (let i = 0; i < Math.floor((w * d) / 260); i++) {
        ctx.fillRect(l + 3 + ((i * 37) % (w - 8)), o + 3 + ((i * 53) % (d - 6)), 4, 2);
    }
    // Steinkante
    ctx.fillStyle = LOOK.stein.dunkel;
    ctx.fillRect(l - 2, o - 2, w + 4, 3);
    ctx.fillRect(l - 2, o + d - 1, w + 4, 3);
    ctx.fillRect(l - 2, o - 2, 3, d + 4);
    ctx.fillRect(l + w - 1, o - 2, 3, d + 4);
    ctx.fillStyle = LOOK.stein.hell;
    for (let i = 0; i < w; i += 12) ctx.fillRect(l + i, o + d - 1, 8, 1);
}

/** Breite der Lücke im Zaun vorn (Tor zur Tür). */
const TOR = 52;

/** Lattenzaun von (x0, y) bis (x1, y), Lücke `luecke` = [von, bis] oder null. */
function zaunWaagerecht(ctx, x0, x1, y, luecke = null) {
    const drin = (x) => luecke && x > luecke[0] - 4 && x < luecke[1] + 2;
    for (let x = x0; x <= x1; x += 12) {
        if (drin(x)) continue;
        ctx.fillStyle = UMRISS;
        ctx.fillRect(x - 1, y - 17, 6, 18);
        ctx.fillStyle = LOOK.holzHell.hell;
        ctx.fillRect(x, y - 16, 4, 16);
        ctx.fillStyle = LOOK.holzHell.glanz;
        ctx.fillRect(x, y - 16, 4, 2);
    }
    for (const ry of [y - 12, y - 5]) {
        const teile = luecke ? [[x0, luecke[0] - 4], [luecke[1] + 2, x1 + 4]] : [[x0, x1 + 4]];
        for (const [a, b] of teile) {
            if (b <= a) continue;
            ctx.fillStyle = UMRISS;
            ctx.fillRect(a - 1, ry - 1, b - a + 2, 4);
            ctx.fillStyle = LOOK.holzHell.mittel;
            ctx.fillRect(a, ry, b - a, 2);
        }
    }
}

/** Zaun an der Seite (in der Dreiviertelansicht eine schräg nach hinten laufende Reihe). */
function zaunSeite(ctx, x, y0, y1) {
    for (let y = y0; y <= y1; y += 10) {
        ctx.fillStyle = UMRISS;
        ctx.fillRect(x - 2, y - 15, 6, 16);
        ctx.fillStyle = LOOK.holzHell.mittel;
        ctx.fillRect(x - 1, y - 14, 4, 14);
    }
    ctx.fillStyle = UMRISS;
    ctx.fillRect(x - 2, y0 - 12, 6, y1 - y0 + 2);
    ctx.fillStyle = LOOK.holzHell.hell;
    ctx.fillRect(x - 1, y0 - 11, 4, y1 - y0);
}

/** Pflasterfläche (Markthalle). */
function pflaster(ctx, l, o, w, d) {
    ctx.fillStyle = "#9c968a";
    ctx.fillRect(l, o, w, d);
    for (let y = o; y < o + d; y += 8) {
        const versatz = ((y - o) / 8) % 2 ? 6 : 0;
        for (let x = l + versatz; x < l + w - 2; x += 12) {
            ctx.fillStyle = (x * 7 + y * 3) % 5 === 0 ? "#b4ada0" : "#a8a194";
            ctx.fillRect(x + 1, y + 1, 10, 6);
        }
    }
    ctx.fillStyle = LOOK.stein.dunkel;
    ctx.fillRect(l - 2, o + d - 1, w + 4, 3);
}

/** Felsiger Grund mit ein paar Brocken (Leuchtturm). */
function felsGrund(ctx, l, o, w, d, vorn) {
    if (!vorn) {
        ctx.fillStyle = "#8d8a7e";
        ctx.beginPath();
        ctx.ellipse(l + w / 2, o + d * 0.6, w / 2, d * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#a6a294";
        for (let i = 0; i < 18; i++) ctx.fillRect(l + 20 + ((i * 41) % (w - 40)), o + d * 0.3 + ((i * 23) % Math.round(d * 0.55)), 7, 3);
        return;
    }
    for (const [dx, dy, s] of [[0.08, 0.86, 16], [0.2, 0.95, 11], [0.86, 0.9, 14]]) {
        block(ctx, l + w * dx - s / 2, o + d * dy - s * 0.6, s, s * 0.6, LOOK.stein, Math.round(s * 0.3));
    }
}

/**
 * Grund des Bauplatzes. `vorn` = der Teil, der vor dem Gebäude liegt (Zaun vorn,
 * Felsbrocken), sonst Boden, Zaun hinten und an den Seiten.
 */
function grund(ctx, id, mitte, boden, ausbau, vorn) {
    const fuss = FUSS[id];
    const l = Math.round(mitte - fuss.w / 2 + 6);
    const r = Math.round(mitte + fuss.w / 2 - 10);
    const o = Math.round(boden - fuss.d + 10);
    const u = boden - 4;
    if (ausbau === 0) {
        if (!vorn) bauplatz(ctx, mitte, boden, fuss);
        return;
    }
    if (id === "markthalle") {
        if (!vorn) pflaster(ctx, l, o, r - l, u - o);
        return;
    }
    if (id === "leuchtturm") {
        felsGrund(ctx, l, o, r - l, u - o, vorn);
        return;
    }
    // Mühle und Gewächshaus: eingezäunter Hof, Kiesweg vom Tor zur Tür
    if (!vorn) {
        ctx.fillStyle = "#c8b48a";
        ctx.fillRect(Math.round(mitte - 14), o + 20, 28, u - o - 20);
        ctx.fillStyle = "#b39e74";
        for (let y = o + 24; y < u; y += 7) ctx.fillRect(Math.round(mitte - 10 + ((y * 5) % 14)), y, 4, 2);
        zaunWaagerecht(ctx, l, r, o);
        zaunSeite(ctx, l, o, u);
        zaunSeite(ctx, r + 4, o, u);
        if (id === "gewaechshaus") {
            // Beete neben dem Haus, so weit Platz ist
            const g = GEWAECHSHAUS[ausbau];
            const frei = (fuss.w - g.breite) / 2 - 24;
            if (frei >= 36) {
                for (const s of [-1, 1]) {
                    const bx = s < 0 ? l + 12 : r - 12 - Math.min(frei, 90);
                    const bw = Math.min(frei, 90);
                    block(ctx, bx, u - 44, bw, 26, LOOK.holz, 3);
                    ctx.fillStyle = "#5a3a1e";
                    ctx.fillRect(bx + 2, u - 42, bw - 4, 22);
                    for (let i = 6; i < bw - 6; i += 10) {
                        ctx.fillStyle = LOOK.gruen.mittel;
                        ctx.fillRect(bx + i, u - 40, 6, 6);
                        ctx.fillRect(bx + i + 2, u - 30, 6, 6);
                        ctx.fillStyle = LOOK.gruen.hell;
                        ctx.fillRect(bx + i + 1, u - 40, 3, 2);
                    }
                }
            }
        }
        return;
    }
    zaunWaagerecht(ctx, l, r, u, [mitte - TOR / 2, mitte + TOR / 2]);
}

// ── Mühle ────────────────────────────────────────────────────────────────────

/** Maße der Mühle je Ausbau: Turmbreite unten/oben, Höhe, Flügelradius. */
const MUEHLE = [
    null,
    { unten: 74, oben: 66, hoehe: 96, fluegel: 78, holz: true },
    { unten: 112, oben: 78, hoehe: 140, fluegel: 96 },
    { unten: 124, oben: 84, hoehe: 176, fluegel: 112, galerie: true },
    { unten: 134, oben: 88, hoehe: 200, fluegel: 124, galerie: true, saecke: true },
];

/** Wo die Flügelnabe der Mühle sitzt (relativ zum Fußpunkt). */
function muehleNabe(ausbau) {
    const m = MUEHLE[ausbau];
    if (!m) return null;
    return { dx: 0, dy: -(24 + m.hoehe + (m.holz ? 24 : 16)), r: m.fluegel };
}

function zeichneMuehle(ctx, mitte, boden, ausbau, nachts) {
    const m = MUEHLE[ausbau];
    const fussY = boden - 24;
    if (m.holz) {
        // Bockmühle: Steinsockel, Holzkasten, Satteldach
        block(ctx, mitte - 46, fussY - 18, 92, 18, LOOK.stein, 5);
        fugen(ctx, mitte - 46, fussY - 18, 92, 18, LOOK.stein);
        const kx = mitte - m.unten / 2;
        const ky = fussY - 18 - m.hoehe;
        block(ctx, kx, ky, m.unten, m.hoehe, LOOK.holz, 0);
        ctx.fillStyle = LOOK.holz.dunkel;
        for (let i = 8; i < m.hoehe - 2; i += 8) ctx.fillRect(Math.round(kx + 2), Math.round(ky + i), m.unten - 5, 1);
        tuer(ctx, mitte - 10, fussY - 18 - 30, 20, 30, LOOK.holzHell);
        fenster(ctx, mitte - 8, ky + 18, 16, 14, nachts);
        giebelDach(ctx, kx, ky, m.unten, 34, LOOK.holz, 6);
        return;
    }
    // Turmmühle: verjüngter Turm aus Stein (Ausbau 2) bzw. verputzt mit Steinsockel
    const o = fussY - m.hoehe;
    const turm = ausbau >= 3 ? LOOK.putz : LOOK.stein;
    ctx.fillStyle = UMRISS;
    ctx.beginPath();
    ctx.moveTo(mitte - m.unten / 2 - 2, fussY + 2);
    ctx.lineTo(mitte - m.oben / 2 - 2, o - 2);
    ctx.lineTo(mitte + m.oben / 2 + 2, o - 2);
    ctx.lineTo(mitte + m.unten / 2 + 2, fussY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = turm.mittel;
    ctx.beginPath();
    ctx.moveTo(mitte - m.unten / 2, fussY);
    ctx.lineTo(mitte - m.oben / 2, o);
    ctx.lineTo(mitte + m.oben / 2, o);
    ctx.lineTo(mitte + m.unten / 2, fussY);
    ctx.closePath();
    ctx.fill();
    // Rundung: helle linke, dunkle rechte Seite
    ctx.fillStyle = turm.hell;
    ctx.beginPath();
    ctx.moveTo(mitte - m.unten / 2 + 3, fussY);
    ctx.lineTo(mitte - m.oben / 2 + 3, o);
    ctx.lineTo(mitte - m.oben / 2 + 14, o);
    ctx.lineTo(mitte - m.unten / 2 + 18, fussY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = turm.dunkel;
    ctx.beginPath();
    ctx.moveTo(mitte + m.unten / 2 - 16, fussY);
    ctx.lineTo(mitte + m.oben / 2 - 12, o);
    ctx.lineTo(mitte + m.oben / 2, o);
    ctx.lineTo(mitte + m.unten / 2, fussY);
    ctx.closePath();
    ctx.fill();
    if (turm === LOOK.stein) {
        ctx.fillStyle = LOOK.stein.dunkel;
        for (let y = fussY - 9; y > o + 3; y -= 9) {
            const t = (fussY - y) / m.hoehe;
            const halb = (m.unten / 2) * (1 - t) + (m.oben / 2) * t;
            ctx.fillRect(Math.round(mitte - halb + 2), y, Math.round(halb * 2 - 4), 1);
        }
    } else {
        // Steinsockel unter dem Putz
        block(ctx, mitte - m.unten / 2 - 4, fussY - 22, m.unten + 8, 22, LOOK.stein, 4);
        fugen(ctx, mitte - m.unten / 2 - 4, fussY - 22, m.unten + 8, 22, LOOK.stein);
    }
    tuer(ctx, mitte - 12, fussY - 34, 24, 34);
    if (m.saecke) {
        // Mehlsäcke links neben der Tür
        for (const [dx, dy] of [[-58, 0], [-44, 0], [-51, -12], [36, 0]]) {
            const sx = Math.round(mitte + dx);
            const sy = fussY + dy;
            ctx.fillStyle = UMRISS;
            ctx.fillRect(sx - 1, sy - 15, 16, 16);
            ctx.fillStyle = "#f1ead8";
            ctx.fillRect(sx, sy - 14, 14, 14);
            ctx.fillStyle = "#cfc5ac";
            ctx.fillRect(sx + 10, sy - 14, 4, 14);
            ctx.fillStyle = LOOK.holz.dunkel;
            ctx.fillRect(sx + 3, sy - 13, 8, 2);
        }
    }
    fenster(ctx, mitte - 8, o + m.hoehe * 0.45, 16, 16, nachts);
    if (ausbau >= 3) fenster(ctx, mitte - 26, o + m.hoehe * 0.7, 12, 12, nachts);
    if (ausbau >= 3) fenster(ctx, mitte + 14, o + m.hoehe * 0.7, 12, 12, nachts);
    if (m.galerie) {
        // Umlaufender Balkon (Galerie) auf einem Drittel der Höhe
        const gy = Math.round(fussY - m.hoehe * 0.42);
        const t = 0.42;
        const halb = (m.unten / 2) * (1 - t) + (m.oben / 2) * t + 14;
        block(ctx, mitte - halb, gy, halb * 2, 5, LOOK.holz, 4);
        ctx.fillStyle = UMRISS;
        for (let x = mitte - halb + 2; x < mitte + halb - 2; x += 8) ctx.fillRect(Math.round(x), gy - 16, 2, 16);
        ctx.fillRect(Math.round(mitte - halb), gy - 17, Math.round(halb * 2), 2);
    }
    // Kappe: halbe Kuppel mit Holzschindeln
    const kw = m.oben + 18;
    ctx.fillStyle = UMRISS;
    ctx.beginPath();
    ctx.ellipse(mitte, o + 2, kw / 2 + 2, 30, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = LOOK.schiefer.mittel;
    ctx.beginPath();
    ctx.ellipse(mitte, o, kw / 2, 28, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = LOOK.schiefer.hell;
    ctx.beginPath();
    ctx.ellipse(mitte - 8, o - 4, kw / 2 - 14, 20, 0, Math.PI, Math.PI * 1.5);
    ctx.lineTo(mitte - 8, o - 4);
    ctx.fill();
    ctx.fillStyle = LOOK.schiefer.dunkel;
    for (let i = 7; i < 26; i += 7) {
        const halb = Math.sqrt(Math.max(0, 1 - (i / 28) ** 2)) * kw / 2;
        ctx.fillRect(Math.round(mitte - halb), Math.round(o - i), Math.round(halb * 2), 1);
    }
    ctx.fillRect(Math.round(mitte - kw / 2), o - 2, kw, 2);
    if (ausbau >= 4) {
        // Wetterfahne obenauf
        ctx.fillStyle = UMRISS;
        ctx.fillRect(mitte - 1, o - 52, 3, 24);
        ctx.fillStyle = LOOK.gold.mittel;
        ctx.fillRect(mitte + 2, o - 52, 16, 8);
        ctx.fillStyle = LOOK.gold.glanz;
        ctx.fillRect(mitte + 2, o - 52, 16, 2);
    }
}

/** Vier Flügel mit Gitter, um `winkel` gedreht. */
function muehlenFluegel(ctx, x, y, r, winkel) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(winkel);
    for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        // Rute
        ctx.fillStyle = UMRISS;
        ctx.fillRect(-3, -r - 1, 6, r + 1);
        ctx.fillStyle = LOOK.holz.mittel;
        ctx.fillRect(-2, -r, 4, r);
        // Gitter mit Segeltuch
        const b = Math.round(r * 0.26);
        ctx.fillStyle = UMRISS;
        ctx.fillRect(2, -r - 1, b + 2, Math.round(r * 0.78) + 2);
        ctx.fillStyle = "#efe4cc";
        ctx.fillRect(3, -r, b, Math.round(r * 0.78));
        ctx.fillStyle = LOOK.holz.dunkel;
        for (let k = -r + 8; k < -r * 0.22; k += 9) ctx.fillRect(3, Math.round(k), b, 1);
        ctx.fillRect(3 + Math.round(b / 2), -r, 1, Math.round(r * 0.78));
    }
    ctx.fillStyle = UMRISS;
    ctx.fillRect(-6, -6, 12, 12);
    ctx.fillStyle = LOOK.holz.hell;
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
}

// ── Gewächshaus ──────────────────────────────────────────────────────────────

const GEWAECHSHAUS = [
    null,
    { breite: 170, wand: 62, dach: 40 },
    { breite: 260, wand: 74, dach: 48, sockel: true },
    { breite: 330, wand: 80, dach: 50, sockel: true, kuppel: 70 },
    { breite: 372, wand: 88, dach: 54, sockel: true, kuppel: 104, palme: true },
];

/** Pflanzen hinter dem Glas: grüne Büschel, ein paar Blüten. */
function pflanzenInnen(ctx, x, y, w, h) {
    for (let i = 0; i < Math.floor(w / 16); i++) {
        const px = x + 6 + ((i * 47) % Math.max(1, w - 16));
        const ph = 10 + ((i * 13) % Math.max(1, Math.round(h * 0.55)));
        ctx.fillStyle = i % 3 === 0 ? LOOK.gruen.dunkel : LOOK.gruen.mittel;
        ctx.fillRect(Math.round(px), Math.round(y + h - ph), 10, ph);
        ctx.fillStyle = LOOK.gruen.hell;
        ctx.fillRect(Math.round(px + 2), Math.round(y + h - ph), 5, 4);
        if (i % 4 === 1) {
            ctx.fillStyle = i % 8 === 1 ? "#e8506a" : "#f2c230";
            ctx.fillRect(Math.round(px + 3), Math.round(y + h - ph - 3), 4, 4);
        }
    }
}

/** Glasfläche mit Sprossen und Spiegelung. */
function glasFlaeche(ctx, x, y, w, h, sprosse = 18) {
    ctx.fillStyle = GLAS;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = GLAS_GLANZ;
    for (let i = -h; i < w; i += 46) {
        for (let k = 0; k < h; k += 2) {
            const px = x + i + k * 0.6;
            if (px >= x && px < x + w - 6) ctx.fillRect(Math.round(px), y + h - k - 2, 5, 2);
        }
    }
    ctx.fillStyle = "#f2f5ea";
    for (let i = 0; i <= w; i += sprosse) ctx.fillRect(Math.round(x + Math.min(i, w - 2)), y, 2, h);
    ctx.fillRect(x, y, w, 2);
    ctx.fillRect(x, Math.round(y + h / 2), w, 1);
}

function zeichneGewaechshaus(ctx, mitte, boden, ausbau, nachts) {
    const g = GEWAECHSHAUS[ausbau];
    const fussY = boden - 22;
    const x = Math.round(mitte - g.breite / 2);
    const sockelH = g.sockel ? 16 : 6;
    const o = fussY - g.wand;
    // Innen zuerst (hinter dem Glas)
    ctx.fillStyle = UMRISS;
    ctx.fillRect(x - 2, o - 2, g.breite + 4, g.wand + 4);
    ctx.fillStyle = nachts ? "#6a6a3a" : "#3f6a4a";
    ctx.fillRect(x, o, g.breite, g.wand);
    pflanzenInnen(ctx, x, o + 4, g.breite, g.wand - sockelH - 2);
    if (nachts) {
        ctx.fillStyle = "rgba(255, 217, 122, 0.35)";
        ctx.fillRect(x, o, g.breite, g.wand - sockelH);
    }
    glasFlaeche(ctx, x, o, g.breite, g.wand - sockelH, ausbau >= 3 ? 16 : 20);
    // Sockel
    block(ctx, x, fussY - sockelH, g.breite, sockelH, g.sockel ? LOOK.ziegel : LOOK.holz, 0);
    if (g.sockel) fugen(ctx, x, fussY - sockelH, g.breite, sockelH, LOOK.ziegel);
    // Tür in der Mitte
    ctx.fillStyle = UMRISS;
    ctx.fillRect(mitte - 14, fussY - 40, 28, 40);
    ctx.fillStyle = "#e8eee0";
    ctx.fillRect(mitte - 12, fussY - 38, 24, 38);
    ctx.fillStyle = GLAS;
    ctx.fillRect(mitte - 10, fussY - 36, 9, 34);
    ctx.fillRect(mitte + 1, fussY - 36, 9, 34);
    // Glasdach
    const dl = x - 4;
    const dr = x + g.breite + 4;
    const dachO = o - g.dach;
    ctx.fillStyle = UMRISS;
    ctx.beginPath();
    ctx.moveTo(dl - 2, o + 2);
    ctx.lineTo(dl + 18, dachO - 2);
    ctx.lineTo(dr - 18, dachO - 2);
    ctx.lineTo(dr + 2, o + 2);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(dl, o);
    ctx.lineTo(dl + 18, dachO);
    ctx.lineTo(dr - 18, dachO);
    ctx.lineTo(dr, o);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = nachts ? "#7a7a4a" : "#5d8a68";
    ctx.fillRect(dl, dachO, dr - dl, g.dach);
    glasFlaeche(ctx, dl, dachO, dr - dl, g.dach, 14);
    ctx.restore();
    ctx.fillStyle = "#f2f5ea";
    ctx.fillRect(dl + 18, dachO, dr - dl - 36, 2);
    if (g.kuppel) {
        // Mittlere Kuppel (Palmenhaus)
        const kw = Math.round(g.breite * 0.36);
        const ky = o - 4;
        ctx.fillStyle = UMRISS;
        ctx.beginPath();
        ctx.ellipse(mitte, ky + 2, kw / 2 + 2, g.kuppel + 2, 0, Math.PI, 0);
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(mitte, ky, kw / 2, g.kuppel, 0, Math.PI, 0);
        ctx.clip();
        ctx.fillStyle = nachts ? "#7a7a4a" : "#4f7f5c";
        ctx.fillRect(mitte - kw / 2, ky - g.kuppel, kw, g.kuppel);
        if (g.palme) {
            // Palme unter der Kuppel
            ctx.fillStyle = LOOK.holz.mittel;
            ctx.fillRect(mitte - 3, ky - g.kuppel * 0.7, 6, g.kuppel * 0.7);
            ctx.fillStyle = LOOK.gruen.mittel;
            for (const [dx, dy, w] of [[-34, -0.72, 34], [2, -0.76, 34], [-22, -0.86, 46], [-12, -0.66, 26]]) {
                ctx.fillRect(Math.round(mitte + dx), Math.round(ky + g.kuppel * dy), w, 6);
            }
            ctx.fillStyle = LOOK.gruen.hell;
            ctx.fillRect(Math.round(mitte - 20), Math.round(ky - g.kuppel * 0.86), 40, 2);
        }
        if (nachts) {
            ctx.fillStyle = "rgba(255, 217, 122, 0.3)";
            ctx.fillRect(mitte - kw / 2, ky - g.kuppel, kw, g.kuppel);
        }
        glasFlaeche(ctx, Math.round(mitte - kw / 2), Math.round(ky - g.kuppel), kw, g.kuppel, 14);
        ctx.restore();
        // Rippen der Kuppel
        ctx.strokeStyle = "#f2f5ea";
        ctx.lineWidth = 2;
        for (const f of [-0.6, -0.2, 0.2, 0.6]) {
            ctx.beginPath();
            ctx.ellipse(mitte, ky, Math.abs(f) * kw / 2, g.kuppel, 0, f < 0 ? Math.PI : Math.PI * 1.5, f < 0 ? Math.PI * 1.5 : Math.PI * 2);
            ctx.stroke();
        }
        if (g.palme) {
            // Zierspitze
            ctx.fillStyle = UMRISS;
            ctx.fillRect(mitte - 2, ky - g.kuppel - 16, 5, 16);
            ctx.fillStyle = LOOK.gold.mittel;
            ctx.fillRect(mitte - 1, ky - g.kuppel - 15, 3, 14);
            ctx.fillRect(mitte - 4, ky - g.kuppel - 20, 9, 6);
        }
    }
}

// ── Markthalle ───────────────────────────────────────────────────────────────

const MARKTHALLE = [
    null,
    { breite: 190, hoehe: 50, dach: 40, offen: true },
    { breite: 280, hoehe: 96, dach: 56 },
    { breite: 336, hoehe: 104, dach: 60, turm: 46 },
    { breite: 372, hoehe: 140, dach: 64, turm: 70, fahnen: true },
];

/** Kisten mit Obst und Gemüse vor dem Stand. */
function obstKisten(ctx, x, y, anzahl) {
    const farben = ["#e0452c", "#f2a030", "#7cc04a", "#a04ad0", "#f2d030"];
    for (let i = 0; i < anzahl; i++) {
        const kx = x + i * 30;
        block(ctx, kx, y - 14, 26, 14, LOOK.holzHell, 3);
        ctx.fillStyle = farben[i % farben.length];
        for (let k = 0; k < 4; k++) ctx.fillRect(kx + 2 + k * 6, y - 20 - (k % 2) * 2, 5, 5);
    }
}

function zeichneMarkthalle(ctx, mitte, boden, ausbau, nachts) {
    const m = MARKTHALLE[ausbau];
    const fussY = boden - 22;
    const x = Math.round(mitte - m.breite / 2);
    const o = fussY - m.hoehe;
    if (m.offen) {
        // Offener Marktstand: vier Pfosten, Ziegeldach, Tische mit Kisten
        ctx.fillStyle = "rgba(40, 30, 20, 0.35)";
        ctx.fillRect(x + 6, o, m.breite - 12, m.hoehe);
        for (const px of [x + 4, x + m.breite / 3, x + (m.breite * 2) / 3, x + m.breite - 12]) block(ctx, px, o, 8, m.hoehe, LOOK.holz, 0);
        block(ctx, x + 14, fussY - 22, m.breite - 28, 10, LOOK.holzHell, 4);
        obstKisten(ctx, x + 22, fussY - 22, Math.floor((m.breite - 44) / 30));
        giebelDach(ctx, x, o, m.breite, m.dach, LOOK.ziegel, 12);
        return;
    }
    // Erdgeschoss mit Bögen (offen zum Markt), darüber Fachwerk
    const eg = Math.round(m.hoehe * (ausbau >= 4 ? 0.45 : 0.55));
    block(ctx, x, fussY - eg, m.breite, eg, LOOK.stein, 0);
    fugen(ctx, x, fussY - eg, m.breite, eg, LOOK.stein);
    const boegen = Math.max(3, Math.round(m.breite / 56));
    const bw = m.breite / boegen;
    for (let i = 0; i < boegen; i++) {
        const bx = Math.round(x + i * bw + 8);
        const bww = Math.round(bw - 16);
        const bh = eg - 10;
        ctx.fillStyle = UMRISS;
        ctx.beginPath();
        ctx.moveTo(bx - 2, fussY);
        ctx.lineTo(bx - 2, fussY - bh + bww / 2);
        ctx.arc(bx + bww / 2, fussY - bh + bww / 2, bww / 2 + 2, Math.PI, 0);
        ctx.lineTo(bx + bww + 2, fussY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = nachts ? "#7a5a2a" : "#3a2a1c";
        ctx.beginPath();
        ctx.moveTo(bx, fussY);
        ctx.lineTo(bx, fussY - bh + bww / 2);
        ctx.arc(bx + bww / 2, fussY - bh + bww / 2, bww / 2, Math.PI, 0);
        ctx.lineTo(bx + bww, fussY);
        ctx.closePath();
        ctx.fill();
        // Stand im Bogen: Kisten
        if (i % 2 === 0) obstKisten(ctx, bx + Math.round((bww - 26) / 2), fussY, 1);
    }
    // Obergeschoss
    const og = m.hoehe - eg;
    block(ctx, x - 4, o, m.breite + 8, og, LOOK.putz, 0);
    fachwerk(ctx, x - 4, o, m.breite + 8, og);
    const fenAnz = Math.max(2, Math.round(m.breite / 48));
    for (let i = 0; i < fenAnz; i++) {
        const fx = x + (m.breite / fenAnz) * (i + 0.5) - 8;
        fenster(ctx, fx, o + og * 0.3, 16, Math.min(20, og * 0.45), nachts);
    }
    giebelDach(ctx, x - 4, o, m.breite + 8, m.dach, LOOK.ziegel, 12);
    if (m.turm) {
        // Dachreiter mit Uhr
        const tw = 34;
        const ty = o - m.dach * 0.55;
        const tx = mitte - tw / 2;
        block(ctx, tx, ty - m.turm, tw, m.turm, LOOK.putz, 0);
        fachwerk(ctx, tx, ty - m.turm, tw, m.turm);
        // Uhr
        const uy = ty - m.turm * 0.55;
        ctx.fillStyle = UMRISS;
        ctx.beginPath(); ctx.arc(mitte, uy, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fffaf0";
        ctx.beginPath(); ctx.arc(mitte, uy, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = UMRISS;
        ctx.fillRect(mitte - 1, uy - 7, 2, 7);
        ctx.fillRect(mitte, uy - 1, 6, 2);
        // Spitzdach
        ctx.fillStyle = UMRISS;
        ctx.beginPath();
        ctx.moveTo(tx - 8, ty - m.turm + 2);
        ctx.lineTo(mitte, ty - m.turm - 40);
        ctx.lineTo(tx + tw + 8, ty - m.turm + 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = LOOK.schiefer.mittel;
        ctx.beginPath();
        ctx.moveTo(tx - 6, ty - m.turm);
        ctx.lineTo(mitte, ty - m.turm - 37);
        ctx.lineTo(tx + tw + 6, ty - m.turm);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = LOOK.schiefer.hell;
        ctx.beginPath();
        ctx.moveTo(tx - 3, ty - m.turm - 1);
        ctx.lineTo(mitte, ty - m.turm - 33);
        ctx.lineTo(mitte, ty - m.turm - 1);
        ctx.closePath();
        ctx.fill();
        if (ausbau >= 4) {
            ctx.fillStyle = LOOK.gold.mittel;
            ctx.fillRect(mitte - 1, ty - m.turm - 54, 3, 18);
            ctx.fillRect(mitte - 6, ty - m.turm - 50, 13, 3);
        }
    }
}

/** Wo die Fahnen der Markthalle wehen (Ausbau 4): Mast oben an beiden Giebelenden. */
function markthalleFahnen(ausbau) {
    const m = MARKTHALLE[ausbau];
    if (!m?.fahnen) return [];
    const fussY = -22;
    const o = fussY - m.hoehe;
    return [-1, 1].map((s) => ({ dx: s * (m.breite / 2 + 4), dy: o - 6, farbe: s < 0 ? LOOK.rot.mittel : LOOK.gold.mittel }));
}

// ── Leuchtturm ───────────────────────────────────────────────────────────────

const LEUCHTTURM = [
    null,
    { unten: 52, oben: 42, hoehe: 120, baender: 1 },
    { unten: 60, oben: 46, hoehe: 184, baender: 3, galerie: true },
    { unten: 66, oben: 48, hoehe: 240, baender: 4, galerie: true, haus: true },
    { unten: 72, oben: 50, hoehe: 300, baender: 5, galerie: true, haus: true, goldKuppel: true },
];

/** Wo die Lampe des Leuchtturms sitzt (relativ zum Fußpunkt). */
function leuchtturmLampe(ausbau) {
    const t = LEUCHTTURM[ausbau];
    if (!t) return null;
    return { dx: 0, dy: -(22 + 14 + t.hoehe + 16) };
}

function zeichneLeuchtturm(ctx, mitte, boden, ausbau, nachts) {
    const t = LEUCHTTURM[ausbau];
    const fussY = boden - 22;
    if (t.haus) {
        // Wärterhaus rechts am Fuß
        const hx = mitte + t.unten / 2 - 6;
        block(ctx, hx, fussY - 48, 62, 48, LOOK.weiss, 0);
        tuer(ctx, hx + 8, fussY - 28, 16, 28, LOOK.rot);
        fenster(ctx, hx + 36, fussY - 36, 14, 14, nachts);
        giebelDach(ctx, hx, fussY - 48, 62, 26, LOOK.rot, 6);
    }
    // Felssockel
    ctx.fillStyle = UMRISS;
    ctx.beginPath();
    ctx.ellipse(mitte, fussY - 6, t.unten / 2 + 22, 16, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = LOOK.stein.mittel;
    ctx.beginPath();
    ctx.ellipse(mitte, fussY - 6, t.unten / 2 + 20, 14, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = LOOK.stein.hell;
    ctx.fillRect(mitte - t.unten / 2 - 10, fussY - 16, 18, 4);
    ctx.fillRect(mitte + 4, fussY - 18, 14, 3);
    const fuss = fussY - 14;
    const o = fuss - t.hoehe;
    // Turm: verjüngt, weiß mit roten Bändern
    const halbBei = (y) => {
        const k = (fuss - y) / t.hoehe;
        return (t.unten / 2) * (1 - k) + (t.oben / 2) * k;
    };
    ctx.fillStyle = UMRISS;
    ctx.beginPath();
    ctx.moveTo(mitte - t.unten / 2 - 2, fuss + 2);
    ctx.lineTo(mitte - t.oben / 2 - 2, o - 2);
    ctx.lineTo(mitte + t.oben / 2 + 2, o - 2);
    ctx.lineTo(mitte + t.unten / 2 + 2, fuss + 2);
    ctx.closePath();
    ctx.fill();
    const bandH = t.hoehe / (t.baender * 2 + 1);
    for (let i = 0; i < t.baender * 2 + 1; i++) {
        const y1 = fuss - i * bandH;
        const y0 = y1 - bandH;
        const look = i % 2 === 1 ? LOOK.rot : LOOK.weiss;
        const a = halbBei(y1);
        const b = halbBei(y0);
        ctx.fillStyle = look.mittel;
        ctx.beginPath();
        ctx.moveTo(mitte - a, y1);
        ctx.lineTo(mitte - b, y0);
        ctx.lineTo(mitte + b, y0);
        ctx.lineTo(mitte + a, y1);
        ctx.closePath();
        ctx.fill();
        // Rundung
        ctx.fillStyle = look.hell;
        ctx.fillRect(Math.round(mitte - b + 3), Math.round(y0), 6, Math.ceil(bandH));
        ctx.fillStyle = look.dunkel;
        ctx.fillRect(Math.round(mitte + b - 9), Math.round(y0), 7, Math.ceil(bandH));
    }
    tuer(ctx, mitte - 9, fuss - 26, 18, 26, LOOK.holz);
    for (let i = 1; i <= Math.min(3, t.baender); i++) {
        fenster(ctx, mitte - 5, fuss - t.hoehe * (i / (Math.min(3, t.baender) + 1)) - 6, 10, 12, nachts);
    }
    // Galerie mit Geländer
    const gw = t.oben + (t.galerie ? 22 : 10);
    block(ctx, mitte - gw / 2, o - 4, gw, 6, LOOK.stein, 4);
    if (t.galerie) {
        ctx.fillStyle = UMRISS;
        for (let x = mitte - gw / 2 + 1; x < mitte + gw / 2 - 1; x += 6) ctx.fillRect(Math.round(x), o - 18, 2, 14);
        ctx.fillRect(Math.round(mitte - gw / 2), o - 19, Math.round(gw), 2);
    }
    // Laterne (Lampenhaus): Glas, nachts hell
    const lw = t.oben - 10;
    const ly = o - 34;
    ctx.fillStyle = UMRISS;
    ctx.fillRect(Math.round(mitte - lw / 2 - 2), ly - 2, lw + 4, 32);
    ctx.fillStyle = nachts ? "#fff2b0" : "#bfe0ea";
    ctx.fillRect(Math.round(mitte - lw / 2), ly, lw, 28);
    ctx.fillStyle = nachts ? "#ffd84a" : "#f6d860";
    ctx.fillRect(Math.round(mitte - 5), ly + 9, 10, 10);
    ctx.fillStyle = UMRISS;
    for (let x = mitte - lw / 2 + lw / 3; x < mitte + lw / 2 - 2; x += lw / 3) ctx.fillRect(Math.round(x), ly, 2, 28);
    // Kuppel
    const kuppel = t.goldKuppel ? LOOK.gold : LOOK.rot;
    ctx.fillStyle = UMRISS;
    ctx.beginPath();
    ctx.ellipse(mitte, ly, lw / 2 + 6, 16, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = kuppel.mittel;
    ctx.beginPath();
    ctx.ellipse(mitte, ly - 1, lw / 2 + 4, 14, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = kuppel.hell;
    ctx.fillRect(Math.round(mitte - lw / 2), ly - 8, 8, 4);
    ctx.fillStyle = UMRISS;
    ctx.fillRect(mitte - 1, ly - 24, 3, 10);
    ctx.fillStyle = kuppel.glanz;
    ctx.fillRect(mitte - 2, ly - 27, 5, 4);
}

// ── Baustelle und Gerüst ─────────────────────────────────────────────────────

/** Mini-Bild des fertigen Gebäudes (Ausbau 1) auf dem Bauschild. */
function bauschild(ctx, id, mitte, boden) {
    const w = 64, h = 46;
    const x = Math.round(mitte - w / 2);
    const y = Math.round(boden - 30 - h - 30);
    for (const px of [x + 8, x + w - 12]) {
        ctx.fillStyle = UMRISS;
        ctx.fillRect(px - 1, y + h - 2, 6, boden - 30 - (y + h) + 34);
        ctx.fillStyle = LOOK.holz.mittel;
        ctx.fillRect(px, y + h - 2, 4, boden - 30 - (y + h) + 32);
    }
    ctx.fillStyle = UMRISS;
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = "#f3e3c3";
    ctx.fillRect(x, y, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const bild = DORF_BILD[id];
    const k = Math.min((w - 8) / bild.w, (h - 4) / (bild.h * 0.62));
    ctx.translate(mitte, y + h - 2);
    ctx.scale(k, k);
    zeichneGebaeude(ctx, id, 0, 0, 1, false);
    ctx.restore();
}

/** Erste Steinlagen der Grundmauer auf dem Bauplatz. */
function grundmauer(ctx, mitte, boden, fuss) {
    const w = Math.round(fuss.w * 0.6);
    const x = Math.round(mitte - w / 2);
    block(ctx, x, boden - 36, w, 14, LOOK.stein, 5);
    fugen(ctx, x, boden - 36, w, 14, LOOK.stein);
}

/** Holzgerüst von x0 bis x1: Stangen, Bretter, Kreuzstreben, davor etwas Baumaterial. */
function geruest(ctx, x0, x1, boden, hoehe) {
    x0 = Math.round(x0);
    x1 = Math.round(x1);
    const unten = boden - 18;
    const oben = Math.round(unten - hoehe);
    const felder = Math.max(2, Math.round((x1 - x0) / 48));
    const fw = (x1 - x0) / felder;
    const lagen = Math.max(1, Math.round(hoehe / 46));
    const lh = hoehe / lagen;
    ctx.strokeStyle = LOOK.holz.dunkel;
    ctx.lineWidth = 2;
    for (let i = 0; i < felder; i++) {
        for (let k = 0; k < lagen; k++) {
            if ((i + k) % 2) continue;
            ctx.beginPath();
            ctx.moveTo(x0 + i * fw + 3, unten - k * lh - 2);
            ctx.lineTo(x0 + (i + 1) * fw - 3, unten - (k + 1) * lh + 4);
            ctx.stroke();
        }
    }
    for (let i = 0; i <= felder; i++) {
        const px = Math.round(x0 + i * fw - 2);
        ctx.fillStyle = UMRISS;
        ctx.fillRect(px - 1, oben - 6, 6, hoehe + 6);
        ctx.fillStyle = LOOK.holzHell.mittel;
        ctx.fillRect(px, oben - 5, 4, hoehe + 5);
    }
    for (let k = 1; k <= lagen; k++) {
        const py = Math.round(unten - k * lh);
        block(ctx, x0 - 4, py, x1 - x0 + 8, 5, LOOK.holzHell, 3);
    }
    // Material am Fuß des Gerüsts: Bretter und Steine
    block(ctx, x0 + 4, boden - 12, 30, 6, LOOK.holzHell, 3);
    block(ctx, x0 + 6, boden - 19, 26, 6, LOOK.holzHell, 3);
    block(ctx, x1 - 30, boden - 14, 12, 10, LOOK.stein, 4);
    block(ctx, x1 - 16, boden - 14, 12, 10, LOOK.stein, 4);
    block(ctx, x1 - 24, boden - 25, 12, 10, LOOK.stein, 4);
}

/**
 * Wo das Gerüst steht (relativ zur Mitte) und wie hoch es ganz aufgebaut ist: seitlich
 * am Gebäude, damit man das Gebäude selbst weiter sieht. Auf der Baustelle über die
 * Grundmauer.
 */
function geruestLage(id, ausbau) {
    if (ausbau === 0) return { x0: -FUSS[id].w * 0.32, x1: FUSS[id].w * 0.32, hoehe: 70 };
    if (id === "muehle") { const m = MUEHLE[ausbau]; return { x0: 4, x1: m.unten / 2 + 16, hoehe: m.hoehe * 0.9 }; }
    if (id === "gewaechshaus") { const g = GEWAECHSHAUS[ausbau]; return { x0: g.breite * 0.18, x1: g.breite / 2 + 8, hoehe: g.wand + 10 }; }
    if (id === "markthalle") { const m = MARKTHALLE[ausbau]; return { x0: m.breite * 0.18, x1: m.breite / 2 + 8, hoehe: m.hoehe + 4 }; }
    const t = LEUCHTTURM[ausbau];
    return { x0: -(t.unten / 2 + 18), x1: -4, hoehe: t.hoehe * 0.9 };
}

/** Fortschritt in Vierteln (1–4), damit nicht jede Spende ein neues Bild baut. 0 = kein Gerüst. */
function geruestViertel(fortschritt) {
    const f = Number(fortschritt) || 0;
    if (f <= 0) return 0;
    return Math.min(4, Math.max(1, Math.ceil(f * 4)));
}

/** Gebäude ohne Bauplatz und Schild (auch fürs Bauschild verwendet). */
function zeichneGebaeude(ctx, id, mitte, boden, ausbau, nachts) {
    if (id === "muehle") zeichneMuehle(ctx, mitte, boden, ausbau, nachts);
    else if (id === "gewaechshaus") zeichneGewaechshaus(ctx, mitte, boden, ausbau, nachts);
    else if (id === "markthalle") zeichneMarkthalle(ctx, mitte, boden, ausbau, nachts);
    else if (id === "leuchtturm") zeichneLeuchtturm(ctx, mitte, boden, ausbau, nachts);
}

/**
 * Ruhender Teil als Canvas (DORF_BILD[id] Weltpixel, doppelt aufgelöst). Fußpunkt bei
 * (w / 2, h - UNTEN).
 */
export function baueDorfBild(id, stufe, viertel, nachts) {
    const masse = DORF_BILD[id];
    if (!masse) return null;
    const c = document.createElement("canvas");
    c.width = masse.w * AUFLOESUNG;
    c.height = masse.h * AUFLOESUNG;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.scale(AUFLOESUNG, AUFLOESUNG);
    const mitte = masse.w / 2;
    const boden = masse.h - UNTEN;
    const ausbau = dorfAusbau(stufe);
    grund(ctx, id, mitte, boden, ausbau, false);
    if (ausbau === 0) {
        grundmauer(ctx, mitte, boden, FUSS[id]);
        bauschild(ctx, id, mitte, boden);
    } else {
        zeichneGebaeude(ctx, id, mitte, boden, ausbau, nachts);
    }
    grund(ctx, id, mitte, boden, ausbau, true);
    if (viertel > 0) {
        // Das Gerüst wächst mit dem, was für die nächste Stufe schon gegeben wurde
        const g = geruestLage(id, ausbau);
        geruest(ctx, mitte + g.x0, mitte + g.x1, boden, g.hoehe * (0.3 + 0.7 * (viertel / 4)));
    }
    if (ausbau > 0) stufenSchild(ctx, Math.round(mitte - TOR / 2 - 8), boden - 2, stufe);
    return c;
}

/**
 * Ein Dorfgebäude zeichnen. (x, fussY) = Mitte der Unterkante des Fußabdrucks in
 * Weltpixeln. `fortschritt` 0..1 (gesammelt für die nächste Stufe) → Gerüst, wenn > 0.
 * `nacht` 0..1 (ab 0,35 brennt Licht in den Fenstern). `cache` = Map, die der Aufrufer
 * behält. Gibt die Bildfläche zurück ({ x, y, w, h } in Weltpixeln) für Pfeil und Durchsicht.
 */
export function zeichneDorf(ctx, id, x, fussY, stufe, fortschritt, zeit, nacht, cache) {
    const masse = DORF_BILD[id];
    if (!masse) return null;
    const s = Math.max(0, Math.floor(Number(stufe) || 0));
    const viertel = geruestViertel(fortschritt);
    const nachts = (Number(nacht) || 0) > 0.35;
    const schluessel = `${id}|${s}|${viertel}|${nachts ? 1 : 0}`;
    let bild = cache?.get(schluessel);
    if (!bild) {
        bild = baueDorfBild(id, s, viertel, nachts);
        if (cache) {
            // Je Gebäude nur das aktuelle Bild behalten
            for (const k of cache.keys()) if (k.startsWith(`${id}|`)) cache.delete(k);
            cache.set(schluessel, bild);
        }
    }
    const links = x - masse.w / 2;
    const oben = fussY - (masse.h - UNTEN);
    ctx.drawImage(bild, links, oben, masse.w, masse.h);

    const ausbau = dorfAusbau(s);
    if (id === "muehle" && ausbau > 0) {
        const n = muehleNabe(ausbau);
        muehlenFluegel(ctx, x + n.dx, fussY + n.dy, n.r, zeit * 0.9);
    } else if (id === "markthalle" && ausbau >= 4) {
        for (const f of markthalleFahnen(ausbau)) {
            const fx = Math.round(x + f.dx);
            const fy = Math.round(fussY + f.dy);
            ctx.fillStyle = UMRISS;
            ctx.fillRect(fx - 1, fy - 40, 3, 40);
            for (let i = 0; i < 18; i += 2) {
                const welle = Math.round(Math.sin(zeit * 4 + i * 0.4 + f.dx) * 2);
                ctx.fillStyle = f.farbe;
                ctx.fillRect(fx + 2 + i, fy - 38 + welle, 2, 12);
            }
        }
    }
    const hoch = hoeheSichtbar(id, ausbau);
    return { x: links, y: fussY - hoch, w: masse.w, h: hoch };
}

/**
 * Lichtstrahl des Leuchtturms, der langsam um den Turm wandert. Selbst Licht: gehört
 * NACH den Nachtschleier, sonst würde er mit abgedunkelt. `staerke` 0..1 (Nacht).
 */
export function zeichneLeuchtturmStrahl(ctx, x, fussY, stufe, zeit, staerke = 1) {
    const ausbau = dorfAusbau(stufe);
    if (ausbau === 0 || staerke <= 0.01) return;
    const l = leuchtturmLampe(ausbau);
    const lx = x + l.dx;
    const ly = fussY + l.dy;
    const w = zeit * 0.8;
    const laenge = 260 + ausbau * 60;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const richtung of [0, Math.PI]) {
        const a = w + richtung;
        const ex = Math.cos(a) * laenge;
        const ey = Math.sin(a) * laenge * 0.35;
        const g = ctx.createLinearGradient(lx, ly, lx + ex, ly + ey);
        g.addColorStop(0, `rgba(255, 236, 160, ${(0.45 * staerke).toFixed(3)})`);
        g.addColorStop(1, "rgba(255, 236, 160, 0)");
        ctx.fillStyle = g;
        const nx = -Math.sin(a) * 26;
        const ny = Math.cos(a) * 26 * 0.35;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + ex + nx, ly + ey + ny);
        ctx.lineTo(lx + ex - nx, ly + ey - ny);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();
}

/** Wie hoch das Gebäude über dem Fußpunkt wirklich gezeichnet ist (für den Pfeil). */
export function hoeheSichtbar(id, ausbau) {
    if (ausbau === 0) return 130;
    if (id === "muehle") { const n = muehleNabe(ausbau); return -n.dy + n.r; }
    if (id === "gewaechshaus") { const g = GEWAECHSHAUS[ausbau]; return 22 + g.wand + Math.max(g.dach, g.kuppel || 0) + (g.palme ? 20 : 0); }
    if (id === "markthalle") { const m = MARKTHALLE[ausbau]; return 22 + m.hoehe + m.dach * 0.55 + (m.turm ? m.turm + 40 : 0) + (ausbau >= 4 ? 14 : 0); }
    const l = leuchtturmLampe(ausbau);
    return -l.dy + 30;
}

/** Lichtpunkte bei Nacht (Weltpixel relativ zum Fußpunkt), für den Schein über der Dunkelheit. */
export function dorfLichter(id, stufe) {
    const ausbau = dorfAusbau(stufe);
    if (ausbau === 0) return [];
    if (id === "leuchtturm") {
        const l = leuchtturmLampe(ausbau);
        return [{ dx: 0, dy: l.dy, radius: 220 + ausbau * 30 }];
    }
    if (id === "gewaechshaus") {
        const g = GEWAECHSHAUS[ausbau];
        return [{ dx: 0, dy: -22 - g.wand / 2, radius: 120 + g.breite * 0.3 }];
    }
    if (id === "markthalle") {
        const m = MARKTHALLE[ausbau];
        return [{ dx: 0, dy: -22 - m.hoehe * 0.3, radius: 140 + m.breite * 0.2 }];
    }
    const m = MUEHLE[ausbau];
    return [{ dx: 0, dy: -24 - m.hoehe * 0.5, radius: 120 }];
}

/** Bausteine für andere Dorf-Zeichnungen (engine/wettermaschineBild.js), damit Farben und Kanten gleich bleiben. */
export const DORF_TEILE = { UMRISS, LOOK, block, zaunSeite };
