// garden/world/erntefest.js
// Das Erntefest: jedes Wochenende sammeln ALLE Spieler gemeinsam Punkte.
//
// Wann es läuft, steht in core/tageszeit.js (erntefestZeitraum, aus der Uhr).
// Hier liegt, was zählt und was es bringt.
//
// PUNKTE = die Erfahrung, die eine Ernte laut Katalog bringt (xpTabelle), bei
// Saisonware doppelt. Damit zählt Aufwand und nicht Masse: ein Löwenzahn alle acht
// Sekunden ist 1 Punkt, ein Holunder (zwei Stunden) gut 90, eine Drachenfrucht
// (vierzehn Tage) mehrere hundert. Ohne diese Gewichtung gewönne, wer am
// schnellsten Löwenzahn abräumt.
//
// GEMEINSAMES ZIEL: richtet sich nach der Zahl der Spieler, die in den zwei Wochen
// vor dem Fest gespielt haben. Es wird beim ersten Abruf eines Fests festgehalten
// (nur im Arbeitsspeicher — nach einem Neustart neu gerechnet, das weicht kaum ab).
//
// SUMME: Punkte stehen im Spielstand jedes Spielers (`state.erntefest`), und
// `farmStates` hält alle Spielstände im Speicher. Die Gesamtsumme ist also einfach
// die Summe darüber — kein zweiter Zähler, der davon abweichen könnte. Gerechnet
// wird höchstens alle paar Sekunden.
//
// ABHOLEN: nach Festende, bis das übernächste beginnt. Ein noch nicht abgeholtes
// Fest wandert beim ersten Punkt des nächsten nach `state.erntefestOffen`.

const { erntefestZeitraum } = require("../core/tageszeit");
const { xpTabelle, belohnungsLevel, gibFesteXp, wirkung } = require("../core/skills");
const { gutschreiben } = require("../core/economy");

// 21.11.2026 (Wunsch des Betreibers: „Erntefest hochschrauben, locker 500k Punkte und mehr"):
// vorher Ziel 100.000 + 4.000 je Spieler — das gemeinsame Ziel schaffte ein Einzelner.
// 22.11.2026, Klarstellung des Betreibers: Die 500.000 galten dem gemeinsamen ZIEL, nicht der
// Gold-Stufe. Zuerst hatte ich Gold auf 500.000 gesetzt (und das Ziel auf 1 Mio); das ist
// zurückgenommen: Ziel ab 500.000. Gold soll trotzdem schwer sein („so ab 100k“, Betreiber am
// selben Tag): Stufen jetzt 2.000 / 20.000 / 100.000 — Gold vom Betreiber, Bronze und Silber
// von mir im alten Verhältnis (1 : 10 : 50). Vorher 200 / 2.000 / 10.000: Gold war nach der
// ersten Stunde erledigt.
const ZIEL_MIN = 500_000;
// Fest bei 500.000, unabhängig von der Zahl der Spieler (Betreiber, 22.11.2026) — vorher stieg es um 60.000 je Aktivem
const ZIEL_JE_SPIELER = 0;
const AKTIV_FENSTER_MS = 14 * 24 * 60 * 60 * 1000;
const SAISON_FAKTOR = 2;
/** So viele Plätze zeigt die Rangliste der Beteiligten. */
const RANGLISTE_PLAETZE = 20;

/** Persönliche Stufen: ab so vielen eigenen Punkten — und was sie wert sind. */
const STUFEN = [
    { id: "gold", name: "Gold", ab: 100_000, faktor: 8, xp: 1500 },
    { id: "silber", name: "Silber", ab: 20_000, faktor: 3, xp: 600 },
    { id: "bronze", name: "Bronze", ab: 2_000, faktor: 1, xp: 200 },
];
/** Goldbelohnung der Bronze-Stufe auf Level 1; ×10 je zehn Level wie bei Missionen. */
const BELOHNUNG_BASIS = 20_000;
/** Wird das gemeinsame Ziel verfehlt, gibt es diesen Anteil. */
const TROSTPREIS = 0.3;
const SUMME_CACHE_MS = 5_000;

// Die neuen Zahlen gelten ab dem Fest vom 27.11.2026. Das Fest, das beim Umstellen lief,
// und noch nicht abgeholte Belohnungen davor rechnen weiter mit den alten — sonst hätte
// jemand mit 12.000 Punkten sein Gold mitten im Fest verloren.
const ERSTES_NEUES_FEST = erntefestZeitraum(Date.UTC(2026, 10, 23, 12)).festId;
const STUFEN_ALT = [
    { id: "gold", name: "Gold", ab: 10_000, faktor: 8, xp: 1500 },
    { id: "silber", name: "Silber", ab: 2_000, faktor: 3, xp: 600 },
    { id: "bronze", name: "Bronze", ab: 200, faktor: 1, xp: 200 },
];
const ZIEL_ALT = { min: 100_000, jeSpieler: 4_000 };
const stufenVon = (festId) => (festId >= ERSTES_NEUES_FEST ? STUFEN : STUFEN_ALT);
const zielWerte = (festId) => (festId >= ERSTES_NEUES_FEST ? { min: ZIEL_MIN, jeSpieler: ZIEL_JE_SPIELER } : ZIEL_ALT);

let xpCache = null;
function punkteFuer(item) {
    if (!xpCache) xpCache = xpTabelle();
    const basis = Number(xpCache[item?.seedId]) || 1;
    return basis * (item?.saison === true ? SAISON_FAKTOR : 1);
}

function stufeFuer(punkte, festId = ERSTES_NEUES_FEST) {
    return stufenVon(festId).find((s) => punkte >= s.ab) || null;
}

function schoeneZahl(n) {
    if (n < 100) return Math.max(1, Math.round(n));
    const stellen = Math.pow(10, Math.floor(Math.log10(n)) - 1);
    return Math.round(n / stellen) * stellen;
}

/**
 * Fabrik, weil das Modul `farmStates` braucht (Summe, aktive Spieler) — die Route
 * reicht die Map herein, wie bei ereignisse.starteVeredelung.
 */
function erstelleErntefest(farmStates) {
    const ziele = new Map();          // festId → Ziel
    let summeCache = { festId: null, zeit: 0, summe: 0, teilnehmer: 0 };

    function eintragFuer(state, festId) {
        if (state?.erntefest?.festId === festId) return state.erntefest;
        if (state?.erntefestOffen?.festId === festId) return state.erntefestOffen;
        return null;
    }

    function zielFuer(festId, beginn) {
        if (ziele.has(festId)) return ziele.get(festId);
        let aktive = 0;
        for (const s of farmStates.values()) {
            const t = Number(s?.updatedAt) || 0;
            if (t >= beginn - AKTIV_FENSTER_MS) aktive++;
        }
        const w = zielWerte(festId);
        const ziel = schoeneZahl(Math.max(w.min, aktive * w.jeSpieler));
        ziele.set(festId, ziel);
        return ziel;
    }

    function summeFuer(festId, now = Date.now()) {
        if (summeCache.festId === festId && now - summeCache.zeit < SUMME_CACHE_MS) return summeCache;
        let summe = 0; let teilnehmer = 0;
        // Rangliste der Beteiligten (21.11.) fällt beim selben Durchgang mit ab. `state`
        // bleibt im Eintrag, damit jeder seinen eigenen Platz findet — nach außen gehen
        // nur Name und Punkte (siehe uebersicht).
        const liste = [];
        for (const s of farmStates.values()) {
            const e = eintragFuer(s, festId);
            if (e && e.punkte > 0) {
                summe += e.punkte; teilnehmer++;
                liste.push({ state: s, name: s.twitchLogin || "Unbekannt", punkte: e.punkte });
            }
        }
        liste.sort((a, b) => b.punkte - a.punkte);
        summeCache = { festId, zeit: now, summe, teilnehmer, liste };
        return summeCache;
    }

    /**
     * Rangliste eines Fests für diesen Spieler: die ersten Plätze und sein eigener Platz.
     * Die Liste ist höchstens SUMME_CACHE_MS alt; die eigenen Punkte kommen deshalb frisch
     * aus dem Spielstand, sonst stünde nach einer Ernte kurz der alte Wert daneben.
     */
    function ranglisteFuer(state, festId, now = Date.now()) {
        const { liste } = summeFuer(festId, now);
        const eigene = eintragFuer(state, festId)?.punkte || 0;
        const zeilen = (liste || []).map((z) => ({ name: z.name, punkte: z.state === state ? eigene : z.punkte, ich: z.state === state }));
        zeilen.sort((a, b) => b.punkte - a.punkte);
        const platz = zeilen.findIndex((z) => z.ich) + 1;
        return {
            rangliste: zeilen.slice(0, RANGLISTE_PLAETZE).map(({ name, punkte }) => ({ name, punkte })),
            meinPlatz: platz || null,
        };
    }

    /**
     * Ernte melden. Läuft nur während des Fests. Ein noch offenes älteres Fest
     * wird vorher nach `erntefestOffen` gerettet, damit es abholbar bleibt.
     */
    function melde(state, items, now = Date.now()) {
        const z = erntefestZeitraum(now);
        if (!z.aktiv || !Array.isArray(items) || items.length === 0) return 0;
        const e = state.erntefest;
        if (!e || e.festId !== z.festId) {
            if (e && e.punkte > 0 && !e.abgeholt) state.erntefestOffen = e;
            state.erntefest = { festId: z.festId, punkte: 0, abgeholt: false };
        }
        let dazu = 0;
        for (const it of items) dazu += punkteFuer(it);
        state.erntefest.punkte = Math.round(state.erntefest.punkte + dazu);
        // Die eigene Summe ändert sich sofort — der Zwischenspeicher darf nicht
        // den alten Wert zeigen, sonst springt die Leiste nach dem Ernten zurück.
        if (summeCache.festId === z.festId) summeCache.summe += dazu;
        return dazu;
    }

    function belohnungFuer(state, eintrag, now = Date.now()) {
        const stufe = stufeFuer(eintrag.punkte, eintrag.festId);
        if (!stufe) return null;
        const z = erntefestZeitraum(now);
        const beginn = eintrag.festId === z.festId ? z.beginn
            : z.beginn - (z.festId - eintrag.festId) * 7 * 24 * 60 * 60 * 1000;
        const geschafft = summeFuer(eintrag.festId, now).summe >= zielFuer(eintrag.festId, beginn);
        const level = belohnungsLevel(state?.xp); // über 50 gedämpft (core/skills.js)
        // Fähigkeit „Festkomitee" (Tier 5) legt auf die Belohnung drauf.
        const voll = BELOHNUNG_BASIS * stufe.faktor * Math.pow(10, (level - 1) / 10) * (1 + wirkung(state, "festkomitee"));
        return {
            stufe: stufe.id, stufeName: stufe.name, geschafft,
            gold: schoeneZahl(voll * (geschafft ? 1 : TROSTPREIS)),
            xp: Math.round(stufe.xp * (geschafft ? 1 : TROSTPREIS)),
        };
    }

    /** Welches Fest gerade abholbar ist — das gerade beendete oder ein geretteter Rest. */
    function abholbar(state, now = Date.now()) {
        const z = erntefestZeitraum(now);
        const kandidaten = [state?.erntefestOffen, state?.erntefest].filter(Boolean);
        return kandidaten.find((e) => !e.abgeholt && e.punkte > 0
            && (e.festId < z.festId || (e.festId === z.festId && z.vorbei))) || null;
    }

    function uebersicht(state, now = Date.now()) {
        const z = erntefestZeitraum(now);
        const eigenes = eintragFuer(state, z.festId);
        const punkte = eigenes?.punkte || 0;
        const { summe, teilnehmer } = summeFuer(z.festId, now);
        const offen = abholbar(state, now);
        return {
            ...ranglisteFuer(state, z.festId, now),
            festId: z.festId, aktiv: z.aktiv, vorbei: z.vorbei,
            beginn: z.beginn, ende: z.ende, naechsterBeginn: z.naechsterBeginn,
            ziel: zielFuer(z.festId, z.beginn),
            summe: Math.round(summe), teilnehmer,
            punkte, stufe: stufeFuer(punkte, z.festId)?.id || null,
            stufen: stufenVon(z.festId).map(({ id, name, ab }) => ({ id, name, ab })).reverse(),
            saisonFaktor: SAISON_FAKTOR,
            trostProzent: Math.round(TROSTPREIS * 100),
            abholbar: offen ? { festId: offen.festId, punkte: offen.punkte, ...belohnungFuer(state, offen, now) } : null,
        };
    }

    function abholen(state, now = Date.now()) {
        const offen = abholbar(state, now);
        if (!offen) return { ok: false, status: 400, error: "Gerade gibt es keine Festbelohnung abzuholen." };
        const b = belohnungFuer(state, offen, now);
        if (!b) return { ok: false, status: 400, error: `Für eine Belohnung brauchst du mindestens ${stufenVon(offen.festId).at(-1).ab.toLocaleString("de-DE")} Punkte.` };
        offen.abgeholt = true;
        gutschreiben(state, b.gold);
        gibFesteXp(state, b.xp);
        if (state.erntefestOffen === offen) state.erntefestOffen = null;
        return { ok: true, belohnungGold: b.gold, belohnungXp: b.xp, stufe: b.stufeName, geschafft: b.geschafft, erntefest: uebersicht(state, now) };
    }

    return { melde, uebersicht, abholen };
}

module.exports = { erstelleErntefest, punkteFuer, STUFEN, ZIEL_MIN, ZIEL_JE_SPIELER, TROSTPREIS, ERSTES_NEUES_FEST, RANGLISTE_PLAETZE };
