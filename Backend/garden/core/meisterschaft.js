// garden/core/meisterschaft.js
// Meisterschaft je Sorte (Fahrplan „Langzeit“, 4.12.2026): jede Sorte hat ihre eigene
// Stufe von Bronze bis Diamant, danach Sterne ohne Ende. Alle Stufen zusammen ergeben
// den Meister-Rang.
//
// WOHER DIE ERNTEN KOMMEN
// Aus einem eigenen Zähler im Logbuch-Eintrag der Sorte (`meister`, core/economy.js
// logbuchAktualisieren). Er läuft neben `anzahl` mit, fängt aber bei null an: ältere
// Ernten zählen NICHT mit (Betreiber 4.12.: „soll was Neues sein, Spieler sollen nicht
// direkt schon wieder fertig sein“). Das Logbuch gehört dem Server, der Browser bekommt
// den Zähler mit dem Logbuch zusammen und kann ihn nicht verändern. Bei „Neue Saat“
// bleibt er wie das ganze Logbuch stehen.
//
// WIE VIELE ERNTEN EINE STUFE BRAUCHT
// Eine Ernte bringt Punkte: Wurzel der Feldstunden mal Seltenheits-Faktor.
//   Wurzel: Die reine Erntezahl taugt nicht, Löwenzahn reift in 8 Sekunden, die
//     Mondblume in 20 Tagen. Die Feldzeit allein auch nicht, dann bräuchte Löwenzahn
//     Millionen Klicks. Die Wurzel liegt dazwischen.
//   Faktor: Seltenere Sorten zählen je Ernte mehr (Betreiber 4.12.: Legendary soll
//     weniger Ernten brauchen als Rare). Banane und Blaubeere reifen gleich schnell,
//     die Banane braucht jetzt 40 % weniger Ernten.
// Die Punkte-Schwellen werden je Sorte in Ernten umgerechnet und auf zwei Stellen
// gerundet, damit im Logbuch glatte Zahlen stehen („Gold ab 7.100 Ernten“).
//
// Eingestellt mit dem Simulator (tools/simulator.js, Ernten pro Tag zwischen Tag 30
// und 70, also eines eingespielten Spielers, weil alle bei null anfangen): die erste
// Sorte auf Gold nach 1–2 Wochen, auf Platin nach 6–10 Wochen, auf Diamant nach
// 6 Monaten (Vielspieler, 10 h am Tag) bis gut 9 Monaten (eine Stunde am Abend).
// Bronze gibt es auf den Hauptsorten am ersten Tag.
//
// Der Abschnitt zwischen den SPIEGEL-Marken wird nach
// Frontend/src/pages/GardenGame/ui/meisterschaft.js gespiegelt
// (npm run spiegel -- garden). Darin also kein require und kein export.

// ─── SPIEGEL-ANFANG ─────────────────────────────────────────────────────────
/** Schwellen in Punkten; je Sorte in Ernten umgerechnet von meisterSchwellen. */
const MEISTER_STUFEN = [
    { id: "bronze", name: "Bronze", ab: 400 },
    { id: "silber", name: "Silber", ab: 3000 },
    { id: "gold", name: "Gold", ab: 20000 },
    { id: "platin", name: "Platin", ab: 100000 },
    { id: "diamant", name: "Diamant", ab: 400000 },
];
/** Jeder weitere Stern nach Diamant, in Punkten. */
const MEISTER_STERN_JE = 160000;
/** Punkte je Ernte werden mit diesem Faktor malgenommen. */
const MEISTER_SELTENHEIT = { COMMON: 1, UNCOMMON: 1.2, RARE: 1.5, EPIC: 2, LEGENDARY: 2.5, MYTHIC: 3 };
/**
 * Vorteile für die gemeisterte Sorte (Zahlen vom 4.12., vom Betreiber pauschal
 * bestätigt). Bewusst klein und kaum am Gold: das Spätspiel leidet an zu viel Gold.
 *   silber  `normExp` 1,25 statt 1,35 → Früchte fallen etwas größer aus
 *   gold    5 % kürzere Wachstumszeit (wie „Grüner Daumen“, gleicher Deckel)
 *   platin  3 % Chance, eine gewöhnliche Frucht beim Ernten zu veredeln (wie
 *           „Glückspilz“); das sind gut die Hälfte mehr goldene und Regenbogen-Früchte
 */
const MEISTER_VORTEIL = {
    normExpSilber: 1.25,
    normExpStandard: 1.35,
    wuchsGold: 0.05,
    veredelnPlatin: 0.03,
};

/** Wie lange eine Ernte das Feld belegt, in Stunden (Staude: je Frucht). */
function meisterFeldstunden(profil) {
    if (!profil) return 0;
    if (profil.singleUse !== false) {
        return ((Number(profil.growMinSec) || 0) + (Number(profil.growMaxSec) || 0)) / 2 / 3600;
    }
    return (Number(profil.fruitCycleSec) || 0) / 3600 / Math.max(1, Number(profil.maxFruits) || 1);
}

/** Punkte, die eine einzelne Ernte dieser Sorte bringt. */
function meisterPunkteJeErnte(profil) {
    const faktor = MEISTER_SELTENHEIT[String(profil?.rarity || "").toUpperCase()] || 1;
    return Math.sqrt(Math.max(0, meisterFeldstunden(profil))) * faktor;
}

/** Auf zwei Stellen gerundet (7.130 → 7.100), unter 100 auf ganze Ernten, mindestens 1. */
function meisterRund(n) {
    if (!Number.isFinite(n)) return Infinity;
    if (n < 100) return Math.max(1, Math.round(n));
    const stelle = Math.pow(10, Math.floor(Math.log10(n)) - 1);
    return Math.round(n / stelle) * stelle;
}

/**
 * Erntezahlen einer Sorte: `stufen[i]` = ab so vielen Ernten gilt Stufe i + 1,
 * `sternJe` = so viele Ernten je Stern nach Diamant.
 */
function meisterSchwellen(profil) {
    const jeErnte = meisterPunkteJeErnte(profil);
    if (!(jeErnte > 0)) return { stufen: MEISTER_STUFEN.map(() => Infinity), sternJe: Infinity };
    return {
        stufen: MEISTER_STUFEN.map((s) => meisterRund(s.ab / jeErnte)),
        sternJe: meisterRund(MEISTER_STERN_JE / jeErnte),
    };
}

/** Ernten, die für die Meisterschaft zählen, aus einem Logbuch-Eintrag. */
function meisterZaehler(eintrag) {
    return Math.max(0, Math.floor(Number(eintrag?.meister) || 0));
}

/**
 * Stand einer Sorte aus ihren Meister-Ernten.
 * `stufe` 0 = noch keine, 1 = Bronze … 5 = Diamant; `sterne` zählen erst ab Diamant.
 * `rang` = Beitrag zum Meister-Rang (Stufe + Sterne).
 * `naechsteAb`/`naechsteName` = nächstes Ziel in Ernten, `anteil` = Fortschritt dorthin
 * (0–1), `erntenBis` = wie viele Ernten noch fehlen. `schwellen`/`sternJe` wie
 * meisterSchwellen, für die Anzeige.
 */
function meisterStand(profil, anzahl) {
    const { stufen, sternJe } = meisterSchwellen(profil);
    const ernten = Math.max(0, Math.floor(Number(anzahl) || 0));
    let stufe = 0;
    for (const ab of stufen) if (ernten >= ab) stufe++;
    const voll = stufen.length;
    const diamant = stufen[voll - 1];
    const sterne = stufe >= voll ? Math.floor((ernten - diamant) / sternJe) : 0;
    const vonAb = stufe === 0 ? 0 : stufe < voll ? stufen[stufe - 1] : diamant + sterne * sternJe;
    const naechsteAb = stufe < voll ? stufen[stufe] : diamant + (sterne + 1) * sternJe;
    const naechsteName = stufe < voll ? MEISTER_STUFEN[stufe].name : `Stern ${sterne + 1}`;
    const anteil = Number.isFinite(naechsteAb) ? Math.max(0, Math.min(1, (ernten - vonAb) / Math.max(1, naechsteAb - vonAb))) : 0;
    return {
        ernten,
        stufe,
        stufeId: stufe > 0 ? MEISTER_STUFEN[stufe - 1].id : null,
        stufeName: stufe > 0 ? MEISTER_STUFEN[stufe - 1].name : null,
        sterne,
        rang: stufe + sterne,
        naechsteAb,
        naechsteName,
        anteil,
        erntenBis: Number.isFinite(naechsteAb) ? Math.max(1, naechsteAb - ernten) : Infinity,
        schwellen: stufen,
        sternJe,
    };
}

/** Meister-Rang eines Logbuchs: Summe über alle Sorten. `katalog` = Map seedId → Profil. */
function meisterRang(logbuch, katalog) {
    if (!logbuch || typeof logbuch !== "object") return 0;
    let rang = 0;
    for (const [seedId, eintrag] of Object.entries(logbuch)) {
        const profil = katalog.get(seedId);
        if (!profil) continue;
        rang += meisterStand(profil, meisterZaehler(eintrag)).rang;
    }
    return rang;
}

/** Exponent für den Größenwurf neuer Pflanzen und Fruchtstände dieser Stufe. */
function meisterNormExp(stufe) {
    return stufe >= 2 ? MEISTER_VORTEIL.normExpSilber : MEISTER_VORTEIL.normExpStandard;
}

/** Abzug auf die Wachstumszeit (0–1), der zu den übrigen Boni dazukommt. */
function meisterWuchs(stufe) {
    return stufe >= 3 ? MEISTER_VORTEIL.wuchsGold : 0;
}

/** Zusätzliche Chance, eine gewöhnliche Frucht beim Ernten zu veredeln. */
function meisterVeredeln(stufe) {
    return stufe >= 4 ? MEISTER_VORTEIL.veredelnPlatin : 0;
}
// ─── SPIEGEL-ENDE ───────────────────────────────────────────────────────────

const { SEED_CATALOGUE } = require("./catalogue");

const KATALOG = new Map(SEED_CATALOGUE.map((s) => [s.id, s]));

/** Stand einer Sorte für diesen Spielstand. */
function standVon(state, seedId) {
    return meisterStand(KATALOG.get(seedId), meisterZaehler(state?.logbuch?.[seedId]));
}

/** Meister-Rang dieses Spielstands. */
function rangVon(state) {
    return meisterRang(state?.logbuch, KATALOG);
}

/** Exponent für den Größenwurf einer neu gesetzten oder nachwachsenden Pflanze. */
function normExp(state, seedId) {
    return meisterNormExp(standVon(state, seedId).stufe);
}

/** Zufallswert `norm` mit dem Exponenten dieser Pflanze (Feld `normExp`, sonst Standard). */
function wuerfleNorm(exp, zufall = Math.random) {
    const e = Number(exp);
    return Math.pow(zufall(), Number.isFinite(e) && e > 0 ? e : MEISTER_VORTEIL.normExpStandard);
}

function wuchs(state, seedId) {
    return meisterWuchs(standVon(state, seedId).stufe);
}

function veredeln(state, seedId) {
    return meisterVeredeln(standVon(state, seedId).stufe);
}

/**
 * Stufen aller Sorten mit Eintrag — Vorher-Bild für `aufstiegeSeit`. Klein genug
 * (höchstens eine Zahl je Sorte), um es vor jeder Ernte-Aktion zu nehmen.
 */
function rangKopie(state) {
    const kopie = {};
    for (const seedId of Object.keys(state?.logbuch || {})) kopie[seedId] = standVon(state, seedId).rang;
    return kopie;
}

/**
 * Welche Sorten seit `vorher` eine Stufe oder einen Stern gewonnen haben — für die
 * Säule über der Figur. Gerechnet in der Route um die ganze Aktion herum, damit
 * Einzel-, Sammel- und Flächenernte nicht je eine eigene Meldung bauen müssen.
 */
function aufstiegeSeit(vorher, state) {
    const liste = [];
    for (const seedId of Object.keys(state?.logbuch || {})) {
        const jetzt = standVon(state, seedId);
        if (jetzt.rang > (vorher?.[seedId] || 0)) {
            liste.push({ seedId, stufe: jetzt.stufe, stufeName: jetzt.stufeName, sterne: jetzt.sterne });
        }
    }
    return liste;
}

module.exports = {
    MEISTER_STUFEN,
    MEISTER_STERN_JE,
    MEISTER_SELTENHEIT,
    MEISTER_VORTEIL,
    meisterFeldstunden,
    meisterPunkteJeErnte,
    meisterRund,
    meisterSchwellen,
    meisterZaehler,
    meisterStand,
    meisterRang,
    meisterNormExp,
    meisterWuchs,
    meisterVeredeln,
    standVon,
    rangVon,
    normExp,
    wuerfleNorm,
    wuchs,
    veredeln,
    rangKopie,
    aufstiegeSeit,
};
