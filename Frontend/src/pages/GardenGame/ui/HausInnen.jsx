// ui/HausInnen.jsx
// Das eigene Haus von innen (06.11.): Wer das Haus auf seinem Grundstück betritt, steht in
// einem kleinen Raum. Kiste, Mülleimer, Inkubator und (seit 21.11.) das Aquarium
// mit den eigenen Fischen stehen dort als Möbel und
// öffnen dieselben Fenster wie vorher die Schuppen-Auswahl. Hinaus geht es durch die Tür
// unten, mit Esc oder über den Knopf.
//
// Der Raum ist eine eigene kleine Szene über der Welt, keine Stelle auf der Weltkarte;
// die Spielschleife der Welt pausiert so lange (engine.imHaus, siehe useSpielschleife).
// Seit 11.11. meldet der Raum den eigenen Standort an die Lobby (sendeRaum → garden:raum)
// und zeichnet alle Mitspieler, die im selben Raum stehen (andereRef, Feld `raum`). Draußen
// sind sie so lange nicht zu sehen. `gast` = Haus eines Nachbarn: nur Schauplätze und Aquarium öffnen sich.
//
// 22.11. ANBAU: Mit dem Haus-Anbau (Werkzeugladen) wird der Raum nach rechts um ANBAU_W breiter. Durch einen
// Durchgang in der Trennwand läuft man in den Schauraum; die Ansicht fährt mit der Figur mit (ein Raum, eine
// Koordinatenfläche — Mitspieler und Standortmeldung bleiben, wie sie waren). Dort stehen die ALTÄRE (bis zu
// ALTAR_PLAETZE, einzeln gekauft): auf jedem liegt ein Erntestück in seiner Größe und Farbe (fruchtFlaeche).
// Sie ersetzen die Vitrine; gelagert wird weiter in vitrineItems, ein Stück je Altar.
//
// 22.11. FISCHZIMMER: Wer das Aquarium hat, hat links einen zweiten Anbau (x von −LINKS_W bis 0, Durchgang in der
// linken Wand). Dort füllt das Becken die ganze Rückwand; darüber hängen als Galerie die gekauften Wandbilder, die
// nicht im Wohnraum hängen (`galerie`). Ohne Aquarium gibt es das Zimmer nicht.
//
// 22.11. UMRÄUMEN: Jedes Möbel lässt sich umstellen (Knopf „Umräumen“: anklicken, verschieben, erneut klicken).
// Wo es steht, speichert der Server in hausLayout (Backend core/haus.js); platzFrei() unten entscheidet, ob ein Platz
// taugt. Möbel aus dem Gold-Shop (ui/hausMoebel.js) stehen zuerst am ersten freien Platz (ersterFreierPlatz — für
// Besitzer und Besucher dieselbe Rechnung) und lassen sich wegräumen.
//
// Gezeichnet wird alles per Code auf einer kleinen Fläche (W×H Bildpunkte) und dann mit
// harten Kanten hochskaliert — so passt der Raum zum Pixel-Boden der Welt (pixelBoden.js).
// Hier läuft man frei in alle Richtungen, nicht von Kachel zu Kachel.
//
// 11.11.: Derselbe Raum dient auch als Gold-Shop von innen (art="goldshop", siehe RAEUME):
// andere Möbel, anderer Look, sonst gleich.
import { zeichneHut, hutBild, HUT_IDS } from "../engine/huete";
import { zeichneFigur } from "../engine/figurAnim";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { versionedAsset } from "../engine/assetVersion";
import { itemImageSrc } from "./itemTints";
import { NebenKnopf } from "./gardenUi";
import { fischSprite } from "./fische";

import { W, H, WAND_UNTEN, TUER, ANBAU_W, DURCHGANG, LINKS_W, DURCHGANG_L, leinwand, malerFuer, zeichneRaum } from "./hausRaum";
import { groesseVon } from "./groesse";
import { itemSpecialName } from "./itemTints";
import { NEUE_MOEBEL, NEUE_MOEBEL_IDS, moebelFlaeche } from "./hausMoebel";
const TEMPO = 64; // Bildpunkte je Sekunde
const FIGUR_HOEHE = 26;
const REICHWEITE = 26;
const STANDARD_SKIN = "/garden-assets/wardrobe/farmer/normal.png";
// Aquarium (21.11.): Wasserfläche im Möbelbild (relativ zur linken oberen Ecke) und wie
// groß die Fische darin gemalt werden (Anteil ihres 38 × 22-Bilds aus ui/fische.js)
// Altäre im Anbau: fünf an der Rückwand, fünf vorn. Spiegel der Anzahl: Backend core/werkzeug.js ALTAR_MAX.
const ALTAR = { w: 18, h: 22, tiefe: 8 };
const ALTAR_PLAETZE = Array.from({ length: 10 }, (_, i) => ({ x: W + 13 + (i % 5) * 24, y: i < 5 ? 30 : 84 }));
// Farbe der Veredelung auf der Frucht — dieselben Werte wie im Rucksack (ui/itemTints.js)
const FRUCHT_TON = {
    Golden: "rgba(250, 204, 21, 0.65)",
    frozen: "rgba(186, 230, 253, 0.42)", wet: "rgba(56, 189, 248, 0.32)",
    charged: "rgba(196, 181, 253, 0.38)", moonlit: "rgba(129, 140, 248, 0.32)",
};
const REGENBOGEN = [[0, "rgba(255,64,64,0.65)"], [0.2, "rgba(255,165,0,0.65)"], [0.4, "rgba(255,235,59,0.65)"], [0.6, "rgba(76,175,80,0.65)"], [0.8, "rgba(33,150,243,0.65)"], [1, "rgba(156,39,176,0.65)"]];
/**
 * Bild eines ausgestellten Stücks samt Einfärbung (Golden, Rainbow oder Wetter) als Zeichenfläche. Die Fläche füllt
 * sich, sobald das Bild geladen ist; `gross` = Größe 1–100 des Stücks, daraus wird die Höhe auf dem Altar.
 */
function fruchtFlaeche(item) {
    const src = itemImageSrc(item);
    const eintrag = { flaeche: null, gross: groesseVon(item) };
    if (!src) return eintrag;
    const img = new Image();
    img.onload = () => {
        const c = leinwand(img.naturalWidth, img.naturalHeight);
        const g = c.getContext("2d");
        g.drawImage(img, 0, 0);
        const special = itemSpecialName(item);
        const ton = special === "Rainbow" ? "regenbogen" : FRUCHT_TON[special] || FRUCHT_TON[item?.statusEffect] || null;
        if (ton) {
            g.globalCompositeOperation = "source-atop";
            if (ton === "regenbogen") {
                const verlauf = g.createLinearGradient(0, 0, 0, c.height);
                for (const [stelle, farbe] of REGENBOGEN) verlauf.addColorStop(stelle, farbe);
                g.fillStyle = verlauf;
            } else g.fillStyle = ton;
            g.fillRect(0, 0, c.width, c.height);
        }
        eintrag.flaeche = c;
    };
    img.src = versionedAsset(src);
    return eintrag;
}
// Wandbreites Becken im Fischzimmer (22.11.): 114 Punkte breit statt 52, die Fische halb so groß wie ihr Bild
const AQUARIUM_W = LINKS_W - 16;
const BECKEN = { x: 2, y: 3, w: AQUARIUM_W - 4, h: 17 };
const FISCH_MASS = 0.5;

// ── Möbel: je eine eigene kleine Fläche, damit die Figur davor UND dahinter laufen kann ──
function sprite(w, h, malen) {
    const c = leinwand(w, h);
    malen(malerFuer(c.getContext("2d")), c.getContext("2d"));
    return c;
}

const MOEBEL_FORM = {
    // Kleiderschrank (06.11.): öffnet die Umkleide (ui/Umkleide.jsx)
    schrank: { x: 50, y: 8, w: 24, h: 42, tiefe: 8, sprite: () => sprite(24, 42, (p) => {
        p("#3b2516", 0, 0, 24, 40);
        p("#8a5a32", 1, 0, 22, 4);
        p("#b07a45", 1, 0, 22, 1);
        p("#6e4426", 1, 4, 22, 1);
        // zwei Türen mit Rahmen
        for (const x0 of [2, 12]) {
            p("#9c6a3c", x0, 5, 10, 33);
            p("#b07a45", x0, 5, 10, 1);
            p("#7a4d2a", x0 + 1, 8, 8, 12);
            p("#7a4d2a", x0 + 1, 23, 8, 12);
            p("#a8743f", x0 + 2, 9, 6, 10);
            p("#a8743f", x0 + 2, 24, 6, 10);
        }
        // Spiegel in der linken Tür
        p("#bfdfe6", 4, 10, 4, 8);
        p("#e8f6f9", 5, 11, 1, 3);
        p("#3b2516", 11, 5, 2, 33);
        p("#e0b24a", 10, 21, 1, 3);
        p("#e0b24a", 13, 21, 1, 3);
        p("#4a2f1c", 1, 38, 22, 2);
        p("#3b2516", 2, 40, 3, 2);
        p("#3b2516", 19, 40, 3, 2);
    }) },
    kiste: { x: 142, y: 34, w: 28, h: 20, tiefe: 8, sprite: () => sprite(28, 20, (p) => {
        p("#3b2516", 0, 0, 28, 20);
        p("#b07a45", 1, 1, 26, 6);
        p("#c9915a", 1, 1, 26, 1);
        p("#6e4426", 1, 7, 26, 1);
        p("#9c6a3c", 1, 8, 26, 11);
        p("#7a4d2a", 1, 12, 26, 1);
        p("#7a4d2a", 1, 16, 26, 1);
        for (const x of [5, 21]) { p("#5d5d66", x, 1, 2, 18); p("#8a8a94", x, 1, 1, 18); }
        p("#8a6a20", 12, 5, 4, 6);
        p("#e0b24a", 12, 5, 4, 5);
        p("#3b2516", 13, 7, 2, 2);
    }) },
    muell: { x: 178, y: 36, w: 14, h: 19, tiefe: 6, sprite: () => sprite(14, 19, (p) => {
        p("#2e3338", 5, 0, 4, 2);
        p("#4b5259", 6, 0, 2, 1);
        p("#2e3338", 0, 2, 14, 3);
        p("#6b737c", 1, 2, 12, 2);
        p("#8a939c", 1, 2, 12, 1);
        for (let y = 5; y < 19; y++) {
            const einzug = y > 12 ? 2 : 1;
            p("#2e3338", einzug, y, 14 - 2 * einzug, 1);
            p("#8a939c", einzug + 1, y, 12 - 2 * einzug, 1);
        }
        for (let x = 4; x < 11; x += 3) p("#737b84", x, 6, 1, 11);
        p("#aab2ba", 2, 6, 1, 7);
        p("#2e3338", 2, 18, 10, 1);
    }) },
    // Seit 22.11. hinten links, wo die Vitrine stand — vorn links steht jetzt das Aquarium
    brut: { x: 16, y: 26, w: 22, h: 26, tiefe: 10, sprite: () => sprite(22, 26, (p) => {
        // Glaskuppel mit Ei
        for (let y = 2; y < 17; y++) for (let x = 2; x < 20; x++) {
            const d = ((x - 10.5) / 8.5) ** 2 + ((y - 16) / 14) ** 2;
            if (d <= 1) p(d > 0.82 ? "#5d5d66" : "#cfe9ef", x, y, 1, 1);
        }
        for (let y = 6; y < 16; y++) for (let x = 6; x < 16; x++) {
            const d = ((x - 10.5) / 4) ** 2 + ((y - 11) / 5) ** 2;
            if (d <= 1) p(d > 0.7 ? "#d9c7a0" : "#f2e6c8", x, y, 1, 1);
        }
        p("#c9a874", 9, 9, 1, 1);
        p("#c9a874", 12, 12, 1, 1);
        p("#c9a874", 10, 14, 1, 1);
        p("#e8f6f9", 5, 8, 1, 3);
        p("#f2c14e", 4, 15, 14, 1);
        // Holzsockel mit Wärmelampe
        p("#4a2f1c", 0, 16, 22, 10);
        p("#8a5a32", 1, 17, 20, 8);
        p("#a8743f", 1, 17, 20, 1);
        p("#6e4426", 3, 19, 10, 4);
        p("#e8b04a", 16, 19, 3, 3);
        p("#f6d68a", 16, 19, 1, 1);
    }) },
    // Bett (22.11. neu gezeichnet): Kopfteil mit Pfosten, zwei Kissen, umgeschlagenes Laken, Steppdecke
    bett: { x: 156, y: 78, w: 38, h: 30, tiefe: 20, sprite: () => sprite(38, 30, (p) => {
        // Kopfteil
        p("#3b2516", 0, 1, 38, 10);
        p("#8a5a32", 1, 2, 36, 8);
        p("#a8743f", 1, 2, 36, 1);
        p("#6e4426", 6, 4, 26, 1);
        p("#6e4426", 9, 6, 20, 1);
        p("#c9915a", 18, 4, 2, 3);
        for (const x of [0, 35]) { p("#3b2516", x, 0, 3, 12); p("#b07a45", x + 1, 0, 1, 11); p("#e0b24a", x + 1, 0, 1, 1); }
        // Matratze mit Kissen
        p("#3b2516", 0, 10, 38, 18);
        p("#f6f1e2", 2, 11, 34, 6);
        for (const x of [4, 20]) { p("#ffffff", x, 11, 14, 5); p("#e3dcc8", x, 15, 14, 1); p("#e3dcc8", x + 13, 12, 1, 3); p("#f6f1e2", x + 1, 12, 3, 1); }
        // umgeschlagenes Laken
        p("#f0ead8", 2, 17, 34, 2);
        p("#d8d0b8", 2, 18, 34, 1);
        // Steppdecke: Karos in zwei Blautönen, an den Nähten kleine Sterne
        p("#3f6aa8", 2, 19, 34, 8);
        for (let y = 19, r = 0; y < 27; y += 4, r++) for (let x = 2, s = 0; x < 36; x += 6, s++) {
            if ((r + s) % 2 === 0) p("#4f7cc0", x, y, Math.min(6, 36 - x), 4);
            p("#f2d36b", x, y, 1, 1);
        }
        p("#2e4b75", 2, 26, 34, 1);
        p("#5a88c4", 2, 19, 34, 1);
        // Fußteil und Füße
        p("#3b2516", 0, 26, 38, 3);
        p("#8a5a32", 1, 26, 36, 2);
        p("#a8743f", 1, 26, 36, 1);
        p("#3b2516", 0, 28, 3, 2);
        p("#3b2516", 35, 28, 3, 2);
    }) },
    // Nachttisch mit Lampe neben dem Bett
    nachttisch: { x: 143, y: 90, w: 11, h: 17, tiefe: 6, sprite: () => sprite(11, 17, (p) => {
        p("#f6d68a", 3, 0, 5, 4);
        p("#fff3c4", 4, 1, 3, 2);
        p("#8a6a20", 2, 4, 7, 1);
        p("#6e4426", 5, 5, 1, 3);
        p("#3b2516", 0, 8, 11, 8);
        p("#9c6a3c", 1, 9, 9, 6);
        p("#b07a45", 1, 9, 9, 1);
        p("#6e4426", 1, 12, 9, 1);
        p("#e0b24a", 5, 10, 1, 1);
        p("#e0b24a", 5, 13, 1, 1);
        p("#3b2516", 1, 16, 2, 1);
        p("#3b2516", 8, 16, 2, 1);
    }) },
    // Aquarium (21.11.; seit 22.11. im Fischzimmer): füllt die ganze Rückwand des linken Anbaus, damit alle acht Fische
    // gut zu sehen sind. Steht fest (`fest`) — es lässt sich nicht umstellen. Die Fische malt die Bildschleife
    // jedes Bild neu hinein (siehe „aquarium“ dort) — hier nur Becken, Wasser, Sand und Steine.
    aquarium: { x: -LINKS_W + 8, y: 29, w: AQUARIUM_W, h: 28, tiefe: 8, fest: true, sprite: () => sprite(AQUARIUM_W, 28, (p) => {
        const w = AQUARIUM_W;
        // Unterschrank
        p("#3b2516", 0, 21, w, 7);
        p("#8a5a32", 1, 22, w - 2, 5);
        p("#a8743f", 1, 22, w - 2, 1);
        for (let x = 19; x < w - 6; x += 19) p("#6e4426", x, 23, 1, 4);
        p("#3b2516", 2, 27, 3, 1);
        p("#3b2516", w - 5, 27, 3, 1);
        // Becken mit Deckel
        p("#2e3338", 1, 0, w - 2, 22);
        p("#4b5259", 1, 0, w - 2, 1);
        p("#2f7fa8", 2, 2, w - 4, 19);
        p("#3f93bc", 2, 2, w - 4, 8);
        p("#8fd0e4", 2, 2, w - 4, 1);
        // Sand und Kiesel
        p("#d8c48a", 2, 19, w - 4, 2);
        p("#c4ae72", 2, 20, w - 4, 1);
        for (let x = 6; x < w - 6; x += 9) p("#9a8a5a", x, 19, 2, 1);
        // Steine
        for (const x of [22, 78]) { p("#6b737c", x, 16, 7, 4); p("#8a939c", x + 1, 15, 5, 1); p("#8a939c", x, 16, 6, 1); }
        p("#6b737c", 84, 17, 5, 3); p("#8a939c", 84, 17, 4, 1);
    }) },
    pflanze: { x: 124, y: 30, w: 12, h: 20, tiefe: 4, sprite: () => sprite(12, 20, (p) => {
        const blaetter = [[5, 0], [3, 2], [7, 2], [1, 4], [5, 4], [9, 4], [2, 7], [6, 7], [8, 9], [3, 10]];
        for (const [x, y] of blaetter) { p("#3f7a35", x, y, 3, 3); p("#5f9a43", x, y, 2, 1); }
        p("#3f7a35", 5, 8, 2, 5);
        p("#7a3a24", 2, 13, 8, 7);
        p("#a8543a", 2, 13, 8, 2);
        p("#5a2a1a", 3, 19, 6, 1);
    }) },
};

/** Was sich öffnen lässt — die übrigen Möbel stehen nur da. */
const ZIELE = [
    { id: "kiste", label: "Kiste" },
    { id: "muell", label: "Mülleimer" },
    { id: "brut", label: "Inkubator" },
    { id: "schrank", label: "Umkleide" },
    { id: "aquarium", label: "Aquarium" },
];

// ── Gold-Shop von innen (11.11.): je Abteilung ein Regal, das den Gold-Shop auf dem
// passenden Reiter öffnet (id = Kategorie in ui/GoldShopModal.jsx). Die Theke steht nur da.
const GOLD_MOEBEL = {
    shed: { x: 12, y: 22, w: 34, h: 30, tiefe: 8, sprite: () => sprite(34, 30, (p) => {
        // Drei Modellhäuser auf einem Tisch
        const haus = (x, dach, wand) => {
            p("#3b2516", x, 3, 10, 13);
            p(wand, x + 1, 8, 8, 8);
            p(dach, x, 4, 10, 4);
            p(dach, x + 2, 2, 6, 2);
            p("#3b2516", x + 4, 12, 2, 4);
            p("#bfdfe6", x + 2, 10, 2, 2);
        };
        haus(1, "#c8402e", "#b07a45");
        haus(12, "#7a6ab8", "#cdbde8");
        haus(23, "#e0b24a", "#8d8a82");
        p("#3b2516", 0, 16, 34, 14);
        p("#b07a45", 1, 16, 32, 4);
        p("#c9915a", 1, 16, 32, 1);
        p("#8a5a32", 1, 20, 32, 9);
        p("#6e4426", 1, 24, 32, 1);
        p("#3b2516", 5, 20, 1, 9);
        p("#3b2516", 28, 20, 1, 9);
    }) },
    tapete: { x: 52, y: 14, w: 24, h: 38, tiefe: 8, sprite: () => sprite(24, 38, (p) => {
        // Regal voller Tapetenrollen
        const farben = [["#a8443a", "#c75a4e"], ["#5a7a3a", "#7a9a52"], ["#4a78b5", "#6a98d5"], ["#e0b24a", "#f6d68a"],
            ["#7a6ab8", "#9a8ad8"], ["#2a6a6a", "#3a8a84"], ["#d8762a", "#f29a4a"], ["#c8407a", "#e86a9a"]];
        p("#3b2516", 0, 0, 24, 38);
        p("#8a5a32", 1, 1, 22, 36);
        p("#b07a45", 1, 1, 22, 1);
        for (let r = 0; r < 3; r++) {
            const y = 3 + r * 11;
            p("#4a2f1c", 2, y, 20, 9);
            for (let s = 0; s < 4; s++) {
                const [farbe, hell] = farben[(r * 3 + s) % farben.length];
                const x = 3 + s * 5;
                p(farbe, x, y + 2, 4, 7);
                p(hell, x, y + 2, 4, 1);
                p("#3b2516", x + 1, y + 4, 2, 2);
            }
            p("#b07a45", 1, y + 9, 22, 2);
            p("#c9915a", 1, y + 9, 22, 1);
        }
        p("#3b2516", 1, 36, 3, 2);
        p("#3b2516", 20, 36, 3, 2);
    }) },
    nameplate: { x: 126, y: 16, w: 30, h: 36, tiefe: 6, sprite: () => sprite(30, 36, (p) => {
        // Tafel mit bunten Namensschildern
        p("#3b2516", 0, 0, 30, 28);
        p("#9c6a3c", 1, 1, 28, 26);
        p("#b07a45", 1, 1, 28, 1);
        const schilder = [["#1e293b", "#94a3b8", "#e2e8f0"], ["#7d2a24", "#e0b24a", "#f6d68a"], ["#1e4a2a", "#5f9a43", "#dcebc8"], ["#3a2a5a", "#a87ae8", "#e8dcff"]];
        schilder.forEach(([flaeche, rand, schrift], i) => {
            const y = 3 + i * 6;
            p(rand, 4, y, 22, 5);
            p(flaeche, 5, y + 1, 20, 3);
            p(schrift, 8, y + 2, 9 + (i % 2) * 4, 1);
        });
        for (const x of [4, 23]) { p("#3b2516", x, 28, 3, 8); p("#6e4426", x + 1, 28, 1, 7); }
    }) },
    mailbox: { x: 162, y: 22, w: 28, h: 30, tiefe: 6, sprite: () => sprite(28, 30, (p) => {
        // Zwei Briefkästen auf Pfosten
        const kasten = (x, farbe, hell) => {
            p("#3b2516", x + 4, 13, 4, 17);
            p("#8a5a32", x + 5, 13, 2, 16);
            p("#3b2516", x, 2, 12, 11);
            p(farbe, x + 1, 3, 10, 9);
            p(hell, x + 1, 3, 10, 2);
            p("#3b2516", x + 3, 7, 6, 1);
            p("#3b2516", x + 9, 0, 3, 5);
            p("#e8403a", x + 10, 1, 1, 3);
        };
        kasten(1, "#4a78b5", "#6a98d5");
        kasten(15, "#e0b24a", "#f6d68a");
    }) },
    hut: { x: 14, y: 78, w: 22, h: 32, tiefe: 6, sprite: () => sprite(22, 32, (p, g) => {
        // Hutständer mit drei Hüten aus dem Sortiment
        p("#3b2516", 9, 6, 4, 24);
        p("#8a5a32", 10, 6, 2, 23);
        p("#3b2516", 2, 12, 18, 2);
        p("#3b2516", 4, 21, 14, 2);
        p("#3b2516", 3, 29, 16, 3);
        p("#6e4426", 4, 29, 14, 2);
        g.imageSmoothingEnabled = false;
        [[4, 0], [-1, 4], [9, 13]].forEach(([x, y], i) => {
            const bild = hutBild(HUT_IDS[i % Math.max(1, HUT_IDS.length)]);
            if (bild) g.drawImage(bild, x, y, 13, 10);
        });
    }) },
    tierhut: { x: 158, y: 86, w: 30, h: 24, tiefe: 8, sprite: () => sprite(30, 24, (p, g) => {
        // Niedriges Regal mit kleinen Hüten für die Tiere, vorn ein Pfotenabdruck
        p("#3b2516", 0, 8, 30, 16);
        p("#9c6a3c", 1, 9, 28, 14);
        p("#b07a45", 1, 9, 28, 2);
        p("#7a4d2a", 1, 16, 28, 1);
        p("#3b2516", 13, 18, 4, 3);
        for (const [x, y] of [[12, 15], [14, 14], [16, 14], [18, 15]]) p("#3b2516", x, y, 1, 2);
        g.imageSmoothingEnabled = false;
        [[2, 0], [17, 0]].forEach(([x, y], i) => {
            const bild = hutBild(HUT_IDS[(i + 3) % Math.max(1, HUT_IDS.length)]);
            if (bild) g.drawImage(bild, x, y, 11, 9);
        });
    }) },
    theke: { x: 82, y: 50, w: 36, h: 20, tiefe: 10, sprite: () => sprite(36, 20, (p) => {
        p("#3b2516", 0, 4, 36, 16);
        p("#b07a45", 1, 4, 34, 4);
        p("#c9915a", 1, 4, 34, 1);
        p("#8a5a32", 1, 8, 34, 11);
        p("#6e4426", 1, 13, 34, 1);
        // Münzstapel und Kasse
        p("#8a6a20", 4, 0, 6, 4);
        p("#e0b24a", 4, 0, 6, 3);
        p("#f6d68a", 5, 0, 4, 1);
        p("#8a6a20", 11, 2, 5, 2);
        p("#e0b24a", 11, 2, 5, 1);
        p("#2e3338", 22, 0, 10, 4);
        p("#8a939c", 23, 1, 8, 1);
        p("#5fd0a8", 24, 2, 3, 1);
        // Münze vorn an der Theke
        p("#8a6a20", 15, 10, 6, 7);
        p("#8a6a20", 14, 11, 8, 5);
        p("#e0b24a", 15, 11, 6, 5);
        p("#f6d68a", 16, 11, 3, 1);
        p("#8a6a20", 17, 13, 2, 2);
    }) },
};

/** Altar: Steinsockel mit rotem Tuch — die Frucht legt die Bildschleife darauf. */
const altarSprite = () => sprite(ALTAR.w, ALTAR.h, (p) => {
    // Säule
    p("#3b3f46", 3, 4, 12, 15);
    p("#aab2ba", 4, 4, 10, 15);
    p("#c3cad0", 4, 4, 3, 15);
    p("#8a939c", 12, 4, 2, 15);
    // Deckplatte
    p("#3b3f46", 1, 0, 16, 5);
    p("#d0d6dc", 2, 1, 14, 3);
    p("#eef1f4", 2, 1, 14, 1);
    // Tuch, vorn spitz zulaufend, mit Goldborte
    p("#a8302a", 5, 1, 8, 8);
    p("#c8403a", 5, 1, 8, 1);
    p("#a8302a", 6, 9, 6, 1);
    p("#a8302a", 7, 10, 4, 1);
    p("#e0b24a", 5, 8, 1, 1); p("#e0b24a", 12, 8, 1, 1); p("#e0b24a", 6, 9, 1, 1); p("#e0b24a", 11, 9, 1, 1);
    p("#e0b24a", 7, 10, 1, 1); p("#e0b24a", 10, 10, 1, 1); p("#e0b24a", 8, 11, 2, 1);
    // Fuß
    p("#3b3f46", 0, 18, 18, 4);
    p("#aab2ba", 1, 18, 16, 3);
    p("#d0d6dc", 1, 18, 16, 1);
});

const GOLD_ZIELE = [
    { id: "shed", label: "Haus-Looks" },
    { id: "tapete", label: "Tapeten und Wandbilder" },
    { id: "hut", label: "Hüte" },
    { id: "tierhut", label: "Tierhüte" },
    { id: "mailbox", label: "Briefkästen" },
    { id: "nameplate", label: "Namensschilder" },
];

/** Die begehbaren Räume: Möbel, was sich öffnen lässt, Beschriftung. */
const RAEUME = {
    haus: {
        moebel: MOEBEL_FORM, ziele: ZIELE, titel: "Dein Haus",
        hinweis: "Laufen mit WASD oder per Klick · Möbel mit E oder Klick öffnen · durch die Tür hinaus",
    },
    goldshop: {
        moebel: GOLD_MOEBEL, ziele: GOLD_ZIELE, titel: "Gold-Shop", thema: "goldladen",
        hinweis: "Laufen mit WASD oder per Klick · Regale mit E oder Klick ansehen · durch die Tür hinaus",
    },
};

// ── Umräumen: wo darf ein Möbel stehen? ────────────────────────────────────
const fuss = (m, x = m.x, y = m.y) => ({ x0: x, x1: x + m.w, y0: y + m.h - m.tiefe, y1: y + m.h });
const schneidet = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
/**
 * Taugt der Platz (x, y) für das Möbel m? Es muss mit seiner Standfläche auf dem Boden stehen, darf Tür und
 * Durchgang nicht verstellen und in kein anderes Möbel ragen. Möbel, die man öffnet (`ziel`), brauchen vor sich
 * einen freien Punkt zum Hinstellen.
 */
function platzFrei(m, x, y, andere, breite, mitAnbau, streng = false, links = 0) {
    const f = fuss(m, x, y);
    if (f.x0 < links + 6 || f.x1 > breite - 6) return false;
    if (links < 0) {
        // Trennwand zum Fischzimmer und der Weg durch ihren Durchgang
        if (schneidet(f, { x0: -2, x1: 6, y0: 0, y1: H })) return false;
        if (schneidet(f, { x0: -12, x1: 14, y0: DURCHGANG_L.y0, y1: DURCHGANG_L.y1 })) return false;
    }
    if (f.y1 < WAND_UNTEN + 4 || f.y1 > H - 8) return false;
    if (schneidet(f, { x0: TUER.x0 - 2, x1: TUER.x1 + 2, y0: H - 22, y1: H })) return false;
    if (mitAnbau) {
        if (schneidet(f, { x0: W - 6, x1: W + 2, y0: 0, y1: H })) return false;
        if (schneidet(f, { x0: W - 14, x1: W + 12, y0: DURCHGANG.y0, y1: DURCHGANG.y1 })) return false;
    }
    // `streng` (nur für den ersten Platz neuer Möbel): auch im Bild nichts verdecken — kein anderes Möbel und nicht das
    // Fenster. Von Hand darf man Möbel voreinander stellen; von selbst soll ein neues Sofa nicht die Kiste zustellen.
    const bild = { x0: x - 1, x1: x + m.w + 1, y0: y - 1, y1: y + m.h + 1 };
    if (streng && schneidet(bild, { x0: 78, x1: 122, y0: 6, y1: 33 })) return false;
    for (const o of andere) {
        if (o === m || o.id === m.id) continue;
        const of = fuss(o);
        if (schneidet(f, { x0: of.x0 - 1, x1: of.x1 + 1, y0: of.y0 - 1, y1: of.y1 + 1 })) return false;
        if (streng && schneidet(bild, { x0: o.x, x1: o.x + o.w, y0: o.y, y1: o.y + o.h })) return false;
        // Der Platz vor einem Möbel, das man öffnet, bleibt frei — sonst käme man nicht mehr an Kiste oder Altar
        if (o.ziel) {
            const ox = o.x + o.w / 2; const oy = o.y + o.h + 4;
            if (ox > f.x0 - 3 && ox < f.x1 + 3 && oy > f.y0 - 2 && oy < f.y1 + 2) return false;
        }
    }
    if (m.ziel) {
        const px = x + m.w / 2; const py = y + m.h + 4;
        if (py > H - 8) return false;
        for (const o of andere) {
            if (o === m || o.id === m.id) continue;
            const of = fuss(o);
            if (px > of.x0 - 3 && px < of.x1 + 3 && py > of.y0 - 2 && py < of.y1 + 2) return false;
        }
    }
    return true;
}
/** Erster freier Platz für ein neues Möbel: erst an der Rückwand entlang, dann Reihe für Reihe nach vorn. */
function ersterFreierPlatz(m, andere, breite, mitAnbau, links = 0) {
    // Erst ein Platz, an dem nichts verdeckt wird; ist das Haus dafür zu voll, einer, an dem es wenigstens stehen kann
    for (const streng of [true, false]) {
        for (let unten = WAND_UNTEN + 6; unten <= H - 8; unten += 8) {
            // Wohnraum und rechter Anbau zuerst, das Fischzimmer zuletzt — dort soll das Becken frei zu sehen bleiben
            for (const [von, bis] of [[8, breite - 6], [links + 8, -6]]) {
                for (let x = von; x + m.w <= bis; x += 4) {
                    if (platzFrei(m, x, unten - m.h, andere, breite, mitAnbau, streng, links)) return { x, y: unten - m.h };
                }
            }
        }
    }
    return null; // (auch im Fischzimmer nichts frei)
}

function mitUmriss(c, farbe) {
    const u = leinwand(c.width + 2, c.height + 2);
    const g = u.getContext("2d");
    for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(c, dx, dy);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = farbe;
    g.fillRect(0, 0, u.width, u.height);
    return u;
}

function zielPunkt(f) {
    return { x: f.x + f.w / 2, y: f.y + f.h + 5 };
}

/** Pfad der Figur: alte Standardpfade gibt es nicht mehr (siehe Renderer.drawPlayer). */
function skinPfad(skin) {
    const alt = !skin || skin === "/garden-assets/wardrobe/farmer.png" || skin === "/garden-assets/wardrobe/farmer/farmer.png";
    return alt ? STANDARD_SKIN : skin;
}

export default function HausInnen({
    art = "haus", skin, thema, hut = null, nacht = false, hatKiste, vitrineItems, eierFertig, pausiert, onOeffnen, onVerlassen, onUmstellen,
    hatAquarium = false, aquariumFische = null, hatAnbau = false, altare = 0, wandbild = null, galerie = null,
    // Einrichtung: hausLayout vom Server, gekaufte Möbel als [{ id, name }], Speichern über onStellen(id, { x, y } |
    // { weg: true } | { standard: true }) und onLayoutZurueck() — beides nur im eigenen Haus
    layout = null, gekaufteMoebel = null, onStellen = null, onLayoutZurueck = null,
    gast = false, besitzer = "", wirt = null, andereRef = null, sendeRaum = null,
}) {
    const istHaus = !RAEUME[art] || art === "haus";
    const mitAnbau = istHaus && Boolean(hatAnbau);
    // Fischzimmer links: gehört zum Aquarium
    const mitLinks = istHaus && Boolean(hatAquarium);
    const altarZahl = mitAnbau ? Math.max(0, Math.min(ALTAR_PLAETZE.length, Math.floor(Number(altare) || 0))) : 0;
    const satz = useMemo(() => {
        const basis = RAEUME[art] || RAEUME.haus;
        if (!istHaus) return basis;
        // Altäre: die gekauften, im eigenen Haus dazu blass der nächste käufliche („im Werkzeugladen“)
        const zeigen = gast ? altarZahl : Math.min(ALTAR_PLAETZE.length, altarZahl + (mitAnbau ? 1 : 0));
        const altaere = {};
        for (let i = 0; i < zeigen; i++) altaere[`altar${i}`] = { ...ALTAR_PLAETZE[i], ...ALTAR, sprite: altarSprite };
        const altarZiele = Object.keys(altaere).map((id) => ({ id, label: gast ? "Schauplatz ansehen" : "Schauplatz" }));
        // Zu Besuch steht das Aquarium nur da, wenn der Gastgeber eins hat — ein blasses
        // Geister-Becken wie im eigenen Haus („noch nicht gekauft“) wäre dort nur verwirrend.
        const { aquarium: becken, ...ohneBecken } = basis.moebel;
        const ziele = gast
            ? [...altarZiele, ...(hatAquarium && becken ? [{ id: "aquarium", label: "Aquarium ansehen" }] : [])]
            : [...basis.ziele.filter((t) => t.id !== "aquarium" || hatAquarium), ...altarZiele];
        const links = mitLinks ? -LINKS_W : 0;
        // Einrichtung anwenden: gespeicherte Plätze, dazu die Möbel aus dem Gold-Shop (weggeräumte fehlen)
        const plaetze = layout && typeof layout === "object" ? layout : {};
        const breite = mitAnbau ? W + ANBAU_W : W;
        const moebel = {};
        // Ohne Aquarium kein Becken (und kein Fischzimmer) — auch kein blasses „noch nicht gekauft“ mehr
        for (const [id, f] of Object.entries({ ...(hatAquarium ? basis.moebel : ohneBecken), ...altaere })) {
            const p = plaetze[id];
            const anPlatz = !f.fest && Number.isFinite(p?.x) && Number.isFinite(p?.y) && (mitAnbau || p.x + f.w <= W) && (mitLinks || p.x >= 0) ? { x: p.x, y: p.y } : null;
            moebel[id] = { ...f, ...(anPlatz || {}), ziel: ziele.some((t) => t.id === id) };
        }
        const gekauft = (Array.isArray(gekaufteMoebel) ? gekaufteMoebel : []).map((g) => (typeof g === "string" ? g : g?.id));
        for (const id of NEUE_MOEBEL_IDS) {
            if (!gekauft.includes(id) || plaetze[id]?.weg === true) continue;
            const form = { ...NEUE_MOEBEL[id], id, sprite: () => moebelFlaeche(id), ziel: false, neu: true };
            const p = plaetze[id];
            const platz = Number.isFinite(p?.x) && Number.isFinite(p?.y) && (mitAnbau || p.x + form.w <= W) && (mitLinks || p.x >= 0)
                ? { x: p.x, y: p.y }
                : ersterFreierPlatz(form, Object.entries(moebel).map(([mid, m]) => ({ id: mid, ...m })), breite, mitAnbau, links);
            // Kein Platz mehr frei: das Möbel bleibt draußen, bis umgeräumt ist (erscheint unter „Im Lager“)
            if (platz) moebel[id] = { ...form, ...platz };
        }
        if (!gast) return { ...basis, moebel, ziele };
        const ansehen = [altarZahl > 0 ? "Schauplätze" : null, hatAquarium ? "Aquarium" : null].filter(Boolean).join(" und ");
        return {
            ...basis,
            moebel,
            ziele,
            titel: `Haus von ${besitzer}`,
            hinweis: `Laufen mit WASD oder per Klick${ansehen ? ` · ${ansehen} mit E oder Klick ansehen` : ""} · durch die Tür hinaus`,
        };
    }, [art, istHaus, gast, besitzer, hatAquarium, mitAnbau, mitLinks, altarZahl, layout, gekaufteMoebel]);
    // Umräumen: an/aus, und welches Möbel gerade getragen wird (für Knöpfe und Hinweis)
    const [umraeumen, setUmraeumen] = useState(false);
    const [traegtId, setTraegtId] = useState(null);
    const [zurueckFrage, setZurueckFrage] = useState(false);
    useEffect(() => {
        if (!zurueckFrage) return undefined;
        const zu = setTimeout(() => setZurueckFrage(false), 4000);
        return () => clearTimeout(zu);
    }, [zurueckFrage]);
    const umraeumRef = useRef({ aktiv: false, abbrechen: null });
    umraeumRef.current.aktiv = umraeumen && !gast && istHaus;
    const kannUmraeumen = istHaus && !gast && typeof onStellen === "function";
    // Gekaufte Möbel, die nicht im Raum stehen: weggeräumt oder ohne freien Platz
    const imLager = (Array.isArray(gekaufteMoebel) ? gekaufteMoebel : [])
        .map((g) => (typeof g === "string" ? { id: g, name: g } : g))
        .filter((g) => g?.id && NEUE_MOEBEL[g.id] && !satz.moebel[g.id]);
    const raumArt = RAEUME[art] ? art : "haus";
    const canvasRef = useRef(null);
    const zustand = useRef({
        x: (TUER.x0 + TUER.x1) / 2, y: H - 14, rechts: true, laeuft: false, schritt: 0,
        tasten: new Set(), klickZiel: null, oeffneBeiAnkunft: null,
    });
    const [ziel, setZiel] = useState(null);
    // Hinweisschild über dem Möbel in Reichweite: die Bildschleife setzt seinen Ort (die Ansicht fährt im Anbau mit)
    const schildRef = useRef(null);
    const zielRef = useRef(null);
    const pausiertRef = useRef(pausiert);
    const hutRef = useRef(hut);
    hutRef.current = hut;
    const propsRef = useRef({});
    propsRef.current = { hatKiste, altarZahl, hatAquarium, onOeffnen, onVerlassen, raumArt, wirt, andereRef, sendeRaum, onStellen };
    // Fische im Aquarium: Bild und Schwimmzustand je Fisch (bleibt über Neuzeichnen hinweg)
    const beckenRef = useRef([]);
    useEffect(() => {
        const alt = new Map(beckenRef.current.map((f) => [f.key, f]));
        beckenRef.current = (Array.isArray(aquariumFische) ? aquariumFische : []).map((f, i) => {
            const key = f.instanceId || `${f.fischId}-${f.variante || ""}-${i}`;
            const bild = fischSprite(f.fischId, f.variante);
            // Jeder Fisch bekommt eigene Werte aus seinem Platz in der Liste — so schwimmen
            // nie alle im Gleichschritt, und nach dem Umsetzen behält jeder seine Bahn.
            // (Goldener Schnitt statt Zufall: verteilt auch zwei oder drei Fische gleichmäßig.)
            const z = (i * 0.618034 + 0.11) % 1;
            const z2 = (i * 0.381966 + 0.37) % 1;
            return alt.get(key) || {
                key, bild,
                x: 5 + z * (BECKEN.w - 10), y: 3 + z2 * (BECKEN.h - 7), rechts: i % 2 === 0,
                tempo: 3 + z * 4, hoehe: 3 + z2 * (BECKEN.h - 7), takt: z * 6.28, pause: 0,
                gross: Number(f.cm) > 0 ? Math.min(1.15, 0.85 + Math.log10(Math.max(4, Number(f.cm))) * 0.1) : 1,
            };
        });
    }, [aquariumFische]);
    // Figuren der Mitspieler im Raum: ein Bild je Skin, geladen beim ersten Auftritt
    const fremdBilder = useRef(new Map());

    const offen = useCallback((id) => {
        if (id === "kiste" && !propsRef.current.hatKiste) return false;
        if (String(id).startsWith("altar") && Number(String(id).slice(5)) >= propsRef.current.altarZahl) return false;
        if (id === "aquarium" && !propsRef.current.hatAquarium) return false;
        return true;
    }, []);

    const oeffne = useCallback((id) => {
        if (!id || !offen(id)) return;
        zustand.current.tasten.clear();
        // Jeder Altar öffnet dasselbe Fenster: die Schauplätze (Ablage „vitrine“)
        propsRef.current.onOeffnen?.(String(id).startsWith("altar") ? "vitrine" : id);
    }, [offen]);

    useEffect(() => {
        pausiertRef.current = pausiert;
        if (pausiert) {
            zustand.current.tasten.clear();
            zustand.current.klickZiel = null;
            zustand.current.oeffneBeiAnkunft = null;
        }
    }, [pausiert]);

    // Die ausgestellten Stücke, eins je Altar, mit Einfärbung und Größe
    const altarFruechte = useRef([]);
    useEffect(() => {
        altarFruechte.current = (Array.isArray(vitrineItems) ? vitrineItems : []).slice(0, ALTAR_PLAETZE.length).map(fruchtFlaeche);
    }, [vitrineItems]);

    const skinBild = useRef(null);
    useEffect(() => {
        const img = new Image();
        img.src = versionedAsset(skinPfad(skin));
        // Pfad ohne Versionsanhang: Schlüssel der Augen-Tabelle (engine/figurAugen.js)
        img.dataset.pfad = skinPfad(skin);
        skinBild.current = img;
    }, [skin]);

    // Tastatur: WASD/Pfeile laufen, E/Leertaste öffnet, Esc geht hinaus
    useEffect(() => {
        const schreibt = (e) => {
            const tag = (e.target?.tagName || "").toLowerCase();
            return tag === "input" || tag === "textarea" || tag === "select" || e.target?.isContentEditable;
        };
        const runter = (e) => {
            if (schreibt(e) || pausiertRef.current) return;
            const k = e.key.toLowerCase();
            if (k === "escape") {
                e.preventDefault();
                // Beim Umräumen: erst das getragene Möbel zurückstellen, dann den Modus verlassen — nicht das Haus
                if (umraeumRef.current.aktiv) {
                    if (!umraeumRef.current.abbrechen?.()) setUmraeumen(false);
                    return;
                }
                propsRef.current.onVerlassen?.();
                return;
            }
            if ((k === "e" || k === " ") && !e.repeat) {
                e.preventDefault();
                if (zielRef.current && !umraeumRef.current.aktiv) oeffne(zielRef.current);
                return;
            }
            if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
                e.preventDefault();
                zustand.current.tasten.add(k);
                zustand.current.klickZiel = null;
                zustand.current.oeffneBeiAnkunft = null;
            }
        };
        const hoch = (e) => zustand.current.tasten.delete(e.key.toLowerCase());
        const weg = () => zustand.current.tasten.clear();
        window.addEventListener("keydown", runter);
        window.addEventListener("keyup", hoch);
        window.addEventListener("blur", weg);
        // Rechtsklick lässt alle Tasten los (sonst läuft die Figur endlos weiter)
        window.addEventListener("contextmenu", weg);
        return () => {
            window.removeEventListener("keydown", runter);
            window.removeEventListener("keyup", hoch);
            window.removeEventListener("blur", weg);
            window.removeEventListener("contextmenu", weg);
        };
    }, [oeffne]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const ctx = canvas.getContext("2d");
        // Prüfstand: Startplatz der Figur vorgeben (z. B. im Anbau), nur im Entwicklungsserver
        if (import.meta.env.DEV && window.__hausStart) Object.assign(zustand.current, window.__hausStart);
        const breite = mitAnbau ? W + ANBAU_W : W;
        // linker Rand des Raums: mit Fischzimmer negativ
        const links = mitLinks ? -LINKS_W : 0;
        const raum = zeichneRaum(satz.thema || thema, nacht, { anbau: mitAnbau, bild: istHaus ? wandbild : null, links: mitLinks, galerie: galerie || [] });
        const moebel = Object.entries(satz.moebel).map(([id, f]) => {
            const bild = f.sprite();
            return { id, ...f, bild, umriss: mitUmriss(bild, "#fff3c4") };
        });
        // Umräumen: das getragene Möbel folgt dem Zeiger; `gueltig` sagt, ob es dort stehen darf
        let traegt = null; // { m, dx, dy, startX, startY, gueltig }
        const zeiger = { x: 0, y: 0 };
        const absetzenAbbrechen = () => {
            if (!traegt) return false;
            traegt.m.x = traegt.startX; traegt.m.y = traegt.startY;
            traegt = null;
            setTraegtId(null);
            return true;
        };
        const umraeum = umraeumRef.current;
        umraeum.abbrechen = absetzenAbbrechen;
        const blockiert = (x, y) => {
            const inTuer = x > TUER.x0 + 3 && x < TUER.x1 - 3;
            if (x < links + 9 || x > breite - 9 || y < WAND_UNTEN + 6) return true;
            // Trennwand zum Fischzimmer: nur durch den Durchgang
            if (mitLinks && x > -5 && x < 9 && (y < DURCHGANG_L.y0 + 5 || y > DURCHGANG_L.y1 - 2)) return true;
            if (y > H - 7 && !inTuer) return true;
            // Trennwand zum Anbau: nur durch den Durchgang
            if (mitAnbau && x > W - 9 && x < W + 5 && (y < DURCHGANG.y0 + 5 || y > DURCHGANG.y1 - 2)) return true;
            // Standflächen der Möbel, jedes Mal frisch gelesen — beim Umräumen ändern sie sich
            return moebel.some((m) => m !== traegt?.m && x > m.x - 3 && x < m.x + m.w + 3 && y > m.y + m.h - m.tiefe - 2 && y < m.y + m.h + 2);
        };

        let ansichtJetzt = { s: 4, ox: 0, oy: 0, sichtW: W };
        let kamera = 0; // linker Rand des sichtbaren Ausschnitts in Raumpunkten
        const passeAn = () => {
            const rect = canvas.getBoundingClientRect();
            const dpr = window.devicePixelRatio || 1;
            canvas.width = Math.max(1, Math.round(rect.width * dpr));
            canvas.height = Math.max(1, Math.round(rect.height * dpr));
            let s = Math.min(rect.width / W, (rect.height - 40) / H);
            if (s >= 2) s = Math.floor(s);
            // Auf breiten Bildschirmen passt mehr als der Wohnraum ins Bild — dann sieht man schon in den Anbau hinein
            const sichtW = Math.min(breite - links, Math.max(W, rect.width / s));
            ansichtJetzt = { s, sichtW, ox: Math.round((rect.width - sichtW * s) / 2), oy: Math.round((rect.height - H * s) / 2 + 12), dpr };
        };
        passeAn();
        window.addEventListener("resize", passeAn);

        const klick = (e) => {
            if (pausiertRef.current) return;
            const rect = canvas.getBoundingClientRect();
            const { s, ox, oy } = ansichtJetzt;
            const lx = (e.clientX - rect.left - ox) / s + kamera;
            const ly = (e.clientY - rect.top - oy) / s;
            const z = zustand.current;
            z.tasten.clear();
            if (umraeumRef.current.aktiv) {
                zeiger.x = lx; zeiger.y = ly;
                if (traegt) {
                    // Abstellen — nur wo es passt; sonst bleibt das Möbel in der Hand
                    if (!traegt.gueltig) return;
                    const { m } = traegt;
                    traegt = null;
                    setTraegtId(null);
                    propsRef.current.onStellen?.(m.id, { x: m.x, y: m.y });
                    return;
                }
                // Aufnehmen: das vorderste Möbel unter dem Zeiger (blasse, noch nicht gekaufte bleiben stehen)
                const unter = moebel.filter((m) => !m.fest && offen(m.id) && lx >= m.x && lx <= m.x + m.w && ly >= m.y && ly <= m.y + m.h)
                    .sort((a, b) => (b.y + b.h) - (a.y + a.h))[0];
                if (unter) {
                    traegt = { m: unter, dx: lx - unter.x, dy: ly - unter.y, startX: unter.x, startY: unter.y, gueltig: true };
                    setTraegtId(unter.id);
                }
                return;
            }
            const getroffen = moebel.find((m) => satz.ziele.some((t) => t.id === m.id) && lx >= m.x && lx <= m.x + m.w && ly >= m.y && ly <= m.y + m.h);
            if (getroffen) {
                const pkt = zielPunkt(getroffen);
                if (Math.hypot(pkt.x - z.x, pkt.y - z.y) <= REICHWEITE) { oeffne(getroffen.id); return; }
                z.klickZiel = pkt;
                z.oeffneBeiAnkunft = getroffen.id;
                return;
            }
            z.klickZiel = { x: lx, y: Math.min(ly, H + 4) };
            z.oeffneBeiAnkunft = null;
        };
        canvas.addEventListener("pointerdown", klick);
        const zeigerBewegt = (e) => {
            const rect = canvas.getBoundingClientRect();
            const { s, ox, oy } = ansichtJetzt;
            zeiger.x = (e.clientX - rect.left - ox) / s + kamera;
            zeiger.y = (e.clientY - rect.top - oy) / s;
        };
        canvas.addEventListener("pointermove", zeigerBewegt);

        const mitbewohner = []; // wiederverwendet: Mitspieler in diesem Raum
        let rahmen;
        let zuletzt = performance.now();
        const schleife = (jetzt) => {
            const dt = Math.min(0.05, (jetzt - zuletzt) / 1000);
            zuletzt = jetzt;
            const z = zustand.current;

            // Bewegung: Tasten oder Klickziel, frei in alle Richtungen
            let dx = 0;
            let dy = 0;
            if (!pausiertRef.current) {
                const t = z.tasten;
                dx = (t.has("d") || t.has("arrowright") ? 1 : 0) - (t.has("a") || t.has("arrowleft") ? 1 : 0);
                dy = (t.has("s") || t.has("arrowdown") ? 1 : 0) - (t.has("w") || t.has("arrowup") ? 1 : 0);
                if (!dx && !dy && z.klickZiel) {
                    const ex = z.klickZiel.x - z.x;
                    const ey = z.klickZiel.y - z.y;
                    const d = Math.hypot(ex, ey);
                    if (d < 1.5) {
                        z.klickZiel = null;
                        if (z.oeffneBeiAnkunft) { const id = z.oeffneBeiAnkunft; z.oeffneBeiAnkunft = null; oeffne(id); }
                    } else { dx = ex / d; dy = ey / d; }
                }
            }
            const laenge = Math.hypot(dx, dy);
            z.laeuft = laenge > 0;
            if (z.laeuft) {
                const schritt = (TEMPO * dt) / laenge;
                const nx = z.x + dx * schritt;
                const ny = z.y + dy * schritt;
                let bewegt = false;
                if (!blockiert(nx, z.y)) { z.x = nx; bewegt = true; }
                if (!blockiert(z.x, ny)) { z.y = ny; bewegt = true; }
                // Hängt das Klickziel an einem Möbel fest, aufgeben statt ewig dagegenzulaufen
                if (!bewegt && z.klickZiel) {
                    const id = z.oeffneBeiAnkunft;
                    z.klickZiel = null;
                    z.oeffneBeiAnkunft = null;
                    if (id) {
                        const m = moebel.find((mm) => mm.id === id);
                        const pkt = zielPunkt(m);
                        if (Math.hypot(pkt.x - z.x, pkt.y - z.y) <= REICHWEITE + 10) oeffne(id);
                    }
                }
                if (dx > 0.1) z.rechts = true;
                else if (dx < -0.1) z.rechts = false;
                z.schritt += dt * 10;
                if (z.y > H - 3) { propsRef.current.onVerlassen?.(); return; }
            }

            // Nächstes Möbel in Reichweite
            let naechstes = null;
            let best = REICHWEITE;
            for (const t of satz.ziele) {
                const m = moebel.find((mm) => mm.id === t.id);
                const pkt = zielPunkt(m);
                const d = Math.hypot(pkt.x - z.x, pkt.y - z.y);
                if (d <= best) { best = d; naechstes = t.id; }
            }
            if (naechstes !== zielRef.current) { zielRef.current = naechstes; setZiel(naechstes); }

            // Eigenen Standort melden und einsammeln, wer sonst noch in diesem Raum steht
            const pr = propsRef.current;
            pr.sendeRaum?.(pr.raumArt, pr.wirt, z.x, z.y, z.rechts, z.laeuft);
            mitbewohner.length = 0;
            const alle = pr.andereRef?.current;
            if (alle) {
                const wirtId = pr.raumArt === "haus" ? String(pr.wirt || "") : "";
                for (const r of alle.values()) {
                    const ra = r.raum;
                    if (!ra || ra.art !== pr.raumArt || String(ra.wirt || "") !== wirtId) continue;
                    // Nachziehen wie draußen: der Server tickt mit 15 Hz
                    if (!Number.isFinite(r.rx) || !Number.isFinite(r.ry)) { r.rx = ra.x; r.ry = ra.y; }
                    const zug = Math.min(1, dt * 13);
                    r.rx += (ra.x - r.rx) * zug;
                    r.ry += (ra.y - r.ry) * zug;
                    mitbewohner.push(r);
                }
            }

            // Zeichnen
            // Die Ansicht fährt mit der Figur mit, sobald der Raum breiter ist als das Bild. Auf ganze Bildschirmpunkte
            // gerundet, sonst flimmern die Kanten der Möbel beim Laufen.
            const { s, sichtW, ox: fensterX, oy, dpr = 1 } = ansichtJetzt;
            kamera = Math.round(Math.max(links, Math.min(breite - sichtW, z.x - sichtW / 2)) * s) / s;
            const ox = fensterX - kamera * s;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.imageSmoothingEnabled = false;
            ctx.fillStyle = "#140d08";
            ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);
            ctx.save();
            ctx.beginPath();
            ctx.rect(fensterX, 0, sichtW * s, canvas.height / dpr);
            ctx.clip();
            ctx.drawImage(raum, ox + links * s, oy, (breite - links) * s, H * s);

            ctx.fillStyle = "rgba(0,0,0,0.25)";
            for (const f of [z, ...mitbewohner]) {
                const fx = f === z ? z.x : f.rx;
                const fy = f === z ? z.y : f.ry;
                ctx.beginPath();
                ctx.ellipse(ox + fx * s, oy + fy * s, 6 * s, 2 * s, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            const hh = FIGUR_HOEHE * s;
            const maleFigur = (img, x, y, rechts, laeuft, schritt, hutId, saat) => {
                if (!img?.complete || !img.naturalWidth) return;
                const ww = (img.naturalWidth / img.naturalHeight) * hh;
                ctx.save();
                ctx.translate(ox + x * s, oy + y * s);
                if (!rechts) ctx.scale(-1, 1);
                if (laeuft) ctx.rotate(0.07 + Math.sin(schritt) * 0.03);
                // Schritte, Atmen und Blinzeln wie draußen (engine/figurAnim.js)
                const wipp = zeichneFigur(ctx, img, {
                    mitteY: -hh / 2, box: Math.max(ww, hh), src: img.dataset.pfad, zeit: jetzt / 1000, saat,
                    schritt: laeuft ? schritt : null, hub: hh * 0.06,
                });
                // Hut aus dem Gold-Shop, gleiche Lage wie draußen (Renderer.drawPlayer)
                if (hutId) zeichneHut(ctx, hutId, 0, -hh * 0.8 + wipp, hh * 0.55);
                ctx.restore();
            };

            // Getragenes Möbel an den Zeiger rücken und prüfen, ob es dort stehen darf (nicht auf der eigenen Figur)
            if (traegt) {
                if (!umraeumRef.current.aktiv) absetzenAbbrechen();
                else {
                    const { m } = traegt;
                    m.x = Math.round(Math.max(links, Math.min(breite - m.w, zeiger.x - traegt.dx)));
                    m.y = Math.round(Math.max(0, Math.min(H - m.h, zeiger.y - traegt.dy)));
                    const f = fuss(m);
                    traegt.gueltig = platzFrei(m, m.x, m.y, moebel, breite, mitAnbau, false, links)
                        && !(z.x > f.x0 - 4 && z.x < f.x1 + 4 && z.y > f.y0 - 3 && z.y < f.y1 + 3);
                }
            }
            const reihe = moebel.map((m) => ({ fuss: m.y + m.h, m }));
            reihe.push({ fuss: z.y, figur: true });
            for (const r of mitbewohner) reihe.push({ fuss: r.ry, fremd: r });
            reihe.sort((a, b) => a.fuss - b.fuss);
            for (const r of reihe) {
                if (r.figur) {
                    maleFigur(skinBild.current, z.x, z.y, z.rechts, z.laeuft, z.schritt, hutRef.current, 0.3);
                    continue;
                }
                if (r.fremd) {
                    const f = r.fremd;
                    const pfad = skinPfad(f.appearance?.skin);
                    let img = fremdBilder.current.get(pfad);
                    if (!img) {
                        img = new Image();
                        img.src = versionedAsset(pfad);
                        img.dataset.pfad = pfad;
                        fremdBilder.current.set(pfad, img);
                    }
                    maleFigur(img, f.rx, f.ry, f.raum.rechts !== false, Boolean(f.raum.laeuft), jetzt / 100, f.hut || null, 0.7);
                    continue;
                }
                const { m } = r;
                const gesperrt = !offen(m.id);
                if (traegt?.m === m) {
                    // Standfläche des getragenen Möbels: grün = passt, rot = hier nicht
                    ctx.fillStyle = traegt.gueltig ? "rgba(95, 170, 69, 0.45)" : "rgba(200, 64, 58, 0.5)";
                    ctx.fillRect(ox + m.x * s, oy + (m.y + m.h - m.tiefe) * s, m.w * s, m.tiefe * s);
                }
                if (m.id === zielRef.current && !gesperrt && !umraeumRef.current.aktiv) ctx.drawImage(m.umriss, ox + (m.x - 1) * s, oy + (m.y - 1) * s, m.umriss.width * s, m.umriss.height * s);
                ctx.globalAlpha = gesperrt ? 0.45 : traegt?.m === m ? 0.85 : 1;
                ctx.drawImage(m.bild, ox + m.x * s, oy + m.y * s, m.w * s, m.h * s);
                if (traegt?.m === m) {
                    // Rahmen um das getragene Möbel — die Standfläche allein liegt hinter dem Bild und ist kaum zu sehen
                    ctx.globalAlpha = 1;
                    ctx.strokeStyle = traegt.gueltig ? "#5faa45" : "#c8403a";
                    ctx.lineWidth = Math.max(2, s / 2);
                    ctx.strokeRect(ox + (m.x - 1) * s, oy + (m.y - 1) * s, (m.w + 2) * s, (m.h + 2) * s);
                }
                if (m.id.startsWith("altar") && !gesperrt) {
                    // Die Frucht liegt auf der Deckplatte: Höhe nach ihrer Größe (1–100), Farbe nach ihrer Veredelung
                    const f = altarFruechte.current[Number(m.id.slice(5))];
                    if (f?.flaeche) {
                        const hoch = 8 + 12 * (f.gross / 100);
                        const breit = Math.min(22, hoch * (f.flaeche.width / f.flaeche.height));
                        ctx.fillStyle = "rgba(0,0,0,0.22)";
                        ctx.fillRect(ox + (m.x + m.w / 2 - breit * 0.35) * s, oy + (m.y + 2) * s, breit * 0.7 * s, s);
                        ctx.imageSmoothingEnabled = true;
                        ctx.drawImage(f.flaeche, ox + (m.x + m.w / 2 - breit / 2) * s, oy + (m.y + 3 - hoch) * s, breit * s, hoch * s);
                        ctx.imageSmoothingEnabled = false;
                    }
                }
                if (m.id === "aquarium" && !gesperrt) {
                    // Fische schwimmen wirklich: jeder zieht in seiner Höhe hin und her, wendet
                    // am Glas, hält ab und zu inne und wechselt gemächlich die Tiefe.
                    const bx = ox + (m.x + BECKEN.x) * s;
                    const by = oy + (m.y + BECKEN.y) * s;
                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(bx, by, BECKEN.w * s, BECKEN.h * s);
                    ctx.clip();
                    // Wasserpflanzen wiegen sich hinter den Fischen
                    for (const [px, hoch, farbe] of [[5, 10, "#3f8a4a"], [8, 7, "#5faa52"], [34, 8, "#3f8a4a"], [52, 12, "#5faa52"], [70, 7, "#3f8a4a"], [98, 11, "#5faa52"], [105, 8, "#3f8a4a"]]) {
                        for (let k = 0; k < hoch; k++) {
                            const schwung = Math.round(Math.sin(jetzt / 900 + px + k * 0.5) * (k / hoch) * 1.2);
                            ctx.fillStyle = farbe;
                            ctx.fillRect(bx + (px + schwung) * s, by + (BECKEN.h - 2 - k) * s, s, s);
                        }
                    }
                    for (const f of beckenRef.current) {
                        if (!f.bild) continue;
                        const fw = f.bild.width * FISCH_MASS * f.gross;
                        const fh = f.bild.height * FISCH_MASS * f.gross;
                        if (f.pause > 0) f.pause -= dt;
                        else {
                            f.x += (f.rechts ? 1 : -1) * f.tempo * dt;
                            // ab und zu kurz stehen bleiben (im Mittel alle 15 Sekunden)
                            if (Math.random() < dt / 15) f.pause = 0.6 + f.tempo * 0.2;
                        }
                        if (f.x > BECKEN.w - fw / 2) { f.x = BECKEN.w - fw / 2; f.rechts = false; f.hoehe = 3 + ((jetzt / 977 + f.takt) % 1) * (BECKEN.h - 7); }
                        if (f.x < fw / 2) { f.x = fw / 2; f.rechts = true; f.hoehe = 3 + ((jetzt / 1291 + f.takt * 3) % 1) * (BECKEN.h - 7); }
                        f.y += (f.hoehe - f.y) * Math.min(1, dt * 0.8);
                        const wipp = Math.sin(jetzt / 420 + f.takt) * 0.4;
                        const cx = bx + f.x * s;
                        const cy = by + Math.max(fh / 2, Math.min(BECKEN.h - fh / 2, f.y + wipp)) * s;
                        ctx.save();
                        ctx.translate(Math.round(cx), Math.round(cy));
                        if (!f.rechts) ctx.scale(-1, 1);
                        ctx.drawImage(f.bild, -fw * s / 2, -fh * s / 2, fw * s, fh * s);
                        ctx.restore();
                    }
                    // Luftblasen steigen neben dem Stein auf
                    ctx.fillStyle = "rgba(232, 246, 249, 0.85)";
                    for (let k = 0; k < 3; k++) {
                        const lauf = ((jetzt / 1600 + k * 0.37) % 1);
                        const blx = [20, 76, 88][k] + Math.sin(jetzt / 500 + k * 2) * 0.8;
                        ctx.fillRect(bx + blx * s, by + (BECKEN.h - 3 - lauf * (BECKEN.h - 3)) * s, s, s);
                    }
                    // Glanz auf der Scheibe
                    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
                    for (let k = 0; k < 4; k++) ctx.fillRect(bx + (2 + k) * s, by + (4 - k) * s, s, s);
                    ctx.restore();
                }
                ctx.globalAlpha = 1;
            }

            // Namen der Mitspieler über ihren Köpfen — über allen Möbeln, damit man sie immer liest
            if (mitbewohner.length) {
                const schrift = Math.max(11, Math.round(3.2 * s));
                ctx.font = `bold ${schrift}px 'Pixelify Sans', Nunito, sans-serif`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                for (const f of mitbewohner) {
                    const name = String(f.name || "Farmer");
                    const breite = Math.ceil(ctx.measureText(name).width) + 10;
                    const nx = Math.round(ox + f.rx * s);
                    const ny = Math.round(oy + (f.ry - FIGUR_HOEHE - (f.hut ? 9 : 4)) * s);
                    ctx.fillStyle = "rgba(42, 26, 16, 0.85)";
                    ctx.fillRect(nx - breite / 2, ny - schrift / 2 - 3, breite, schrift + 6);
                    ctx.fillStyle = "#f3e3c3";
                    ctx.fillText(name, nx, ny + 1);
                }
                ctx.textAlign = "left";
                ctx.textBaseline = "alphabetic";
            }

            // Kleiner Pfeil über dem Möbel, das sich gerade öffnen lässt
            if (zielRef.current && offen(zielRef.current) && !umraeumRef.current.aktiv) {
                const m = moebel.find((mm) => mm.id === zielRef.current);
                const wipp = Math.round(Math.sin(jetzt / 220) * 1);
                const ax = Math.round(m.x + m.w / 2);
                const ay = m.y - 6 + wipp;
                ctx.fillStyle = "#3b2516";
                ctx.fillRect(ox + (ax - 4) * s, oy + (ay - 1) * s, 8 * s, 1 * s);
                for (let i = 0; i < 4; i++) {
                    ctx.fillStyle = "#3b2516";
                    ctx.fillRect(ox + (ax - 4 + i) * s, oy + (ay + i) * s, (8 - 2 * i) * s, s);
                    ctx.fillStyle = "#fff3c4";
                    if (8 - 2 * i - 2 > 0) ctx.fillRect(ox + (ax - 3 + i) * s, oy + (ay + i) * s, (6 - 2 * i) * s, s);
                }
            }
            ctx.restore();
            // Hinweisschild über dem Möbel in Reichweite an seinen Platz im Bild rücken
            const schild = schildRef.current;
            const zm = schild && zielRef.current ? moebel.find((mm) => mm.id === zielRef.current) : null;
            if (zm) {
                schild.style.left = `${Math.round(ox + (zm.x + zm.w / 2) * s)}px`;
                schild.style.top = `${Math.round(oy + (zm.y - 9 - (zm.id.startsWith("altar") ? 12 : 0)) * s)}px`;
            }
            rahmen = requestAnimationFrame(schleife);
        };
        rahmen = requestAnimationFrame(schleife);
        return () => {
            cancelAnimationFrame(rahmen);
            window.removeEventListener("resize", passeAn);
            canvas.removeEventListener("pointerdown", klick);
            canvas.removeEventListener("pointermove", zeigerBewegt);
            umraeum.abbrechen = null;
        };
    }, [offen, oeffne, thema, nacht, satz, mitAnbau, mitLinks, istHaus, wandbild, galerie]);

    const zielInfo = ziel ? satz.ziele.find((t) => t.id === ziel) : null;
    const zielForm = ziel ? satz.moebel[ziel] : null;
    const gesperrt = ziel ? !offen(ziel) : false;

    return (
        <div className="absolute inset-0 z-[45] bg-[#140d08]" data-haus-innen="">
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" style={{ imageRendering: "pixelated" }} />
            <div className="absolute left-1/2 top-4 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2">
                <span className="rounded-md border border-[#6e4426] bg-[#2a1a10]/90 px-3 py-2 text-sm font-bold text-[#f3e3c3]">{satz.titel}</span>
                <NebenKnopf onClick={() => onVerlassen?.()}>Hinaus (Esc)</NebenKnopf>
                {onUmstellen && !umraeumen && <NebenKnopf onClick={() => onUmstellen()} title="Das ganze Haus auf dem Grundstück woanders hinstellen">Haus versetzen</NebenKnopf>}
                {kannUmraeumen && (
                    <NebenKnopf onClick={() => { umraeumRef.current.abbrechen?.(); setUmraeumen((v) => !v); }}>
                        {umraeumen ? "Fertig" : "Umräumen"}
                    </NebenKnopf>
                )}
                {umraeumen && traegtId && satz.moebel[traegtId]?.neu && (
                    <NebenKnopf onClick={() => { const id = traegtId; umraeumRef.current.abbrechen?.(); onStellen?.(id, { weg: true }); }}>Wegräumen</NebenKnopf>
                )}
                {umraeumen && !traegtId && onLayoutZurueck && (
                    // Zweitklick statt Rückfrage-Fenster: der erste Klick fragt nach, der zweite stellt zurück
                    <NebenKnopf
                        onClick={() => { if (zurueckFrage) { setZurueckFrage(false); onLayoutZurueck(); } else setZurueckFrage(true); }}
                        title="Alle Möbel zurück an ihre ursprünglichen Plätze"
                    >
                        {zurueckFrage ? "Wirklich alles zurückstellen?" : "Alles zurückstellen"}
                    </NebenKnopf>
                )}
            </div>
            {umraeumen && imLager.length > 0 && (
                <div className="absolute left-1/2 top-16 flex max-w-[90%] -translate-x-1/2 flex-wrap items-center justify-center gap-2">
                    <span className="rounded-md border border-[#6e4426] bg-[#2a1a10]/90 px-2 py-1 text-xs font-bold text-[#f3e3c3]">Im Lager</span>
                    {imLager.map((g) => (
                        <NebenKnopf key={g.id} onClick={() => onStellen?.(g.id, { standard: true })} title="Wieder ins Haus stellen">{g.name} aufstellen</NebenKnopf>
                    ))}
                </div>
            )}
            {zielInfo && zielForm && !pausiert && !umraeumen && (
                <div
                    ref={schildRef}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border border-[#3b2516] bg-[#fff3c4] px-2 py-1 text-xs font-bold text-[#3b2516]"
                    style={{ left: -999, top: -999 }}
                >
                    {gesperrt
                        ? (zielInfo.id.startsWith("altar") ? "Nächster Altar: gibt es im Werkzeugladen" : zielInfo.id === "aquarium" ? "Aquarium: gibt es im Werkzeugladen" : `${zielInfo.label}: noch nicht gekauft`)
                        : `E · ${zielInfo.label}`}
                    {zielInfo.id === "brut" && eierFertig > 0 && !gesperrt && (
                        <span className="ml-1 text-violet-700">{eierFertig === 1 ? "· 1 Ei fertig" : `· ${eierFertig} Eier fertig`}</span>
                    )}
                </div>
            )}
            <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 text-xs text-[#c9b48a]">
                {umraeumen
                    ? (traegtId ? "Mit der Maus an den neuen Platz schieben · Klick stellt ab (grün = passt) · Esc stellt zurück" : "Möbel anklicken und verschieben · laufen mit WASD, auch mit Möbel in der Hand · Esc beendet")
                    : satz.hinweis}
            </div>
        </div>
    );
}
