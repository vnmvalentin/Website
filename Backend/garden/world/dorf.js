// garden/world/dorf.js
// Dorf-Ausbau (Entscheidung des Betreibers 04.12.2026): vier Gebäude auf dem Dorfplatz,
// an denen ALLE gemeinsam bauen — Mühle, Gewächshaus, Markthalle, Leuchtturm.
//
// ── SO LÄUFT EINE STUFE ──────────────────────────────────────────────────────
// Jede Stufe verlangt Gold UND eine bestimmte Sorte Früchte. Jeder spendet, so viel er
// will, auch nur einen Teil seines Golds; die Stufe ist fertig, wenn beides voll ist. Das
// Gold der nächsten Stufe ist 30 % mehr, die Früchte 25 % mehr (Zahlen siehe zielFuer).
// Welche Sorte, würfelt der Server je Gebäude und Stufe aus (fester Zufall aus Gebäude
// und Stufe: nichts zu speichern, nach einem Neustart dieselbe). Mit der Stufe kommen
// seltenere Sorten dazu. Wie viele Früchte, richtet sich danach, wie viele ein Spieler
// in zwei Stunden davon bekommen kann (ernteJeStunde): von Karotten, die selten im
// Laden sind, weniger Stück als von Bohnen.
//
// Was die Stufen bewirken, steht in core/dorfWirkung.js.
//
// ── SPENDERTAFEL ─────────────────────────────────────────────────────────────
// Je Gebäude: wer insgesamt am meisten gegeben hat und wer in der laufenden Stufe.
// Gezählt wird in Gold: Spendengold plus der Marktwert der gespendeten Früchte
// (verkaufswert, ohne Händler/Abo — derselbe Wert für alle).
//
// ── SPEICHER ─────────────────────────────────────────────────────────────────
// Der Stand gehört der ganzen Welt, nicht einem Spieler: eine Zeile in der Tabelle
// garden_welt (store/farms.js, ladeWeltwert/speichereWeltwert), geschrieben nach jeder
// Spende. Bevor der Stand geladen ist, nimmt der Server keine Spende an — sonst
// überschriebe ein leerer Stand den gespeicherten. Ohne Speicher (Tests, Prüfstand)
// lebt er nur im Arbeitsspeicher.

const dorfWirkung = require("../core/dorfWirkung");
const { SEED_CATALOGUE } = require("../core/catalogue");
const { verkaufswert } = require("../core/economy");

const GEBAEUDE = [
    { id: "muehle", name: "Mühle" },
    { id: "gewaechshaus", name: "Gewächshaus" },
    { id: "markthalle", name: "Markthalle" },
    { id: "leuchtturm", name: "Leuchtturm" },
];
const NAME = Object.fromEntries(GEBAEUDE.map((g) => [g.id, g.name]));

/** Gold für Stufe 1 und Wachstum je Stufe — Begründung bei zielFuer. */
const DORF_GOLD_START = 40_000_000_000;
const DORF_FAKTOR = 1.3;
/** Stufe 1 verlangt so viele Früchte, wie ein Spieler in zwei Stunden davon bekommt. */
const DORF_ERNTE_STUNDEN = 2;
const DORF_ERNTE_FAKTOR = 1.25;
const DORF_ERNTE_JE_STUNDE_MAX = 300;
const DORF_ERNTE_MIN = 10;
const ACKER_FELDER = 225;
const SPEICHER_SCHLUESSEL = "dorf";
const TOP_GESAMT = 5;
const TOP_STUFE = 3;

// ─── Ziele je Stufe ──────────────────────────────────────────────────────────

/** Auf zwei gültige Stellen runden (1.093 → 1.100), damit die Ziele glatt aussehen. */
function rundZwei(n) {
    if (!(n > 0)) return 0;
    const stellen = Math.pow(10, Math.floor(Math.log10(n)) - 1);
    return Math.round(n / stellen) * stellen;
}

/** Welche Seltenheiten eine Stufe verlangen kann: erst die leichten, später seltenere. */
function seltenheitenFuer(stufe) {
    if (stufe >= 13) return ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY"];
    if (stufe >= 8) return ["COMMON", "UNCOMMON", "RARE", "EPIC"];
    if (stufe >= 4) return ["COMMON", "UNCOMMON", "RARE"];
    return ["COMMON", "UNCOMMON"];
}

/** Ohne Kreuzungen (die gibt es nicht im Laden) und ohne Mythic. */
const SORTEN = SEED_CATALOGUE.filter((s) => !s.kreuzung && s.rarity !== "MYTHIC")
    .map((s) => ({ id: s.id, rarity: s.rarity, profil: s }))
    .sort((a, b) => (a.id < b.id ? -1 : 1));

function hash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

const sortenGemerkt = new Map();

/** Die Sorte, die ein Gebäude für eine Stufe verlangt. Nie zweimal hintereinander dieselbe. */
function sorteFuer(gebaeudeId, stufe) {
    const schluessel = `${gebaeudeId}:${stufe}`;
    if (sortenGemerkt.has(schluessel)) return sortenGemerkt.get(schluessel);
    const erlaubt = new Set(seltenheitenFuer(stufe));
    const pool = SORTEN.filter((s) => erlaubt.has(s.rarity));
    const vorher = stufe > 1 ? sorteFuer(gebaeudeId, stufe - 1).id : null;
    let i = hash(`dorf:${gebaeudeId}:${stufe}`) % pool.length;
    if (pool[i].id === vorher) i = (i + 1) % pool.length;
    sortenGemerkt.set(schluessel, pool[i]);
    return pool[i];
}

/**
 * Wie viele Früchte dieser Sorte EIN Spieler, der sich darauf verlegt, je Stunde
 * bekommen kann. Einmal-Sorten hängen am Samen im Laden (Chance × mittlerer Vorrat,
 * zwölf Laden-Runden je Stunde) und am Acker (225 Felder / Wachstumszeit). Stauden
 * brauchen die Samen nur einmal: so viele Pflanzen, wie man an einem Tag kaufen kann,
 * mal Früchte je Zyklus. Gedeckelt bei DORF_ERNTE_JE_STUNDE_MAX, weil alles durch den
 * Rucksack muss (höchstens 550 Plätze).
 */
function ernteJeStunde(profil) {
    const vorrat = ((Number(profil.stockMin) || 1) + (Number(profil.stockMax) || 1)) / 2;
    const samenJeStunde = Math.max(0.1, (Number(profil.shopChance) || 0.1) * vorrat * 12);
    let rate;
    if (profil.singleUse === false) {
        const pflanzen = Math.min(ACKER_FELDER, samenJeStunde * 24);
        const zyklusH = Math.max(1 / 60, (Number(profil.fruitCycleSec) || 3600) / 3600);
        rate = (pflanzen * Math.max(1, Number(profil.maxFruits) || 1)) / zyklusH;
    } else {
        const wachsH = Math.max(1 / 60, ((Number(profil.growMinSec) || 600) + (Number(profil.growMaxSec) || 600)) / 2 / 3600);
        rate = Math.min(samenJeStunde, ACKER_FELDER / wachsH);
    }
    return Math.min(DORF_ERNTE_JE_STUNDE_MAX, rate);
}

/**
 * Was Stufe `stufe` (ab 1) eines Gebäudes kostet.
 *
 * Gold: 40 Mrd × 1,3 je Stufe (Zahlen von mir, 04.12.). Maßstab war das Vermögen der
 * drei reichsten Spieler beim Umbau (23 T, 1,4 T, 1,1 T) und der Simulator (Profil viel:
 * spät rund 200 Mrd Gold am Tag, Einkommen wächst dann nur noch gerade, nicht mehr
 * exponentiell). Stufe 1 = 40 Mrd, 5 = 114 Mrd, 10 = 424 Mrd, 15 = 1,6 T, 20 = 5,8 T;
 * alle vier Gebäude bis Stufe 20 zusammen ≈ 100 T — gut das Vierfache dessen, was die
 * drei zusammen haben. Vorher (2 Mrd × 2) hätte der Reichste allein ein Gebäude bis
 * Stufe 13 bezahlt; ein steilerer Faktor als 1,3 wird bei gerade wachsendem Einkommen
 * jenseits von Stufe 15 zur Wand. Gespendet wird immer nur in die laufende Stufe, die
 * Früchte bremsen zusätzlich: Gold allein reicht nie für mehrere Stufen auf einmal.
 *
 * Früchte wachsen nur um DORF_ERNTE_FAKTOR: die Ernte wächst bei den Spielern nicht mit
 * (Acker, Samen, Rucksack bleiben gleich groß). Mit ×2 hätte Stufe 10 über eine
 * Million Bohnen verlangt.
 */
function zielFuer(gebaeudeId, stufe) {
    const n = Math.max(1, Math.floor(Number(stufe) || 1));
    const sorte = sorteFuer(gebaeudeId, n);
    const stunden = DORF_ERNTE_STUNDEN * Math.pow(DORF_ERNTE_FAKTOR, n - 1);
    return {
        // gerundet: ×1,3 gibt Kommastellen, Gold ist ganzzahlig
        gold: Math.round(DORF_GOLD_START * Math.pow(DORF_FAKTOR, n - 1)),
        sorte: sorte.id,
        ernte: Math.max(DORF_ERNTE_MIN, rundZwei(ernteJeStunde(sorte.profil) * stunden)),
    };
}

// ─── Texte (Fenster und Chat) ────────────────────────────────────────────────

function prozent(x) {
    return `${String(Math.round(x * 1000) / 10).replace(".", ",")} %`;
}

/** Was die laufenden Stufen eines Gebäudes zusammen bringen. */
function vorteilText(id, stufe) {
    const w = dorfWirkung.wirkung({ [id]: stufe });
    switch (id) {
        case "muehle": return `+${prozent(w.verkauf - 1)} Verkaufserlös für alle`;
        case "gewaechshaus": return `−${prozent(w.wuchs)} Wachstumszeit für alle`;
        case "markthalle": return `+${prozent(w.vorrat - 1)} Samen-Vorrat im Laden`;
        case "leuchtturm": return `nachts +${prozent(w.fischGlueckNachts)} Glück beim Angeln`;
        default: return "";
    }
}

/** Was jede Stufe dazu bringt — für „Nächste Stufe: …". */
function jeStufeText(id) {
    switch (id) {
        case "muehle": return "+1 % Verkaufserlös";
        case "gewaechshaus": return "−1 % Wachstumszeit";
        case "markthalle": return "+5 % Samen-Vorrat";
        case "leuchtturm": return "nachts +5 % Glück beim Angeln";
        default: return "";
    }
}

/** Die Freischaltungen eines Gebäudes, in Reihenfolge (ab Stufe 5, 10, 15, 20). */
const FREISCHALTUNGEN = {
    muehle: [
        "Eine gefragte Sorte mehr am Markt",
        "Noch eine gefragte Sorte mehr am Markt",
        "Noch eine gefragte Sorte mehr am Markt",
        "Noch eine gefragte Sorte mehr am Markt",
    ],
    gewaechshaus: [
        "Sorten der letzten Jahreszeit kommen weiter doppelt so oft in den Laden",
        "Sorten der nächsten Jahreszeit kommen schon doppelt so oft in den Laden",
        "Alle Saisonsorten kommen immer doppelt so oft in den Laden",
    ],
    markthalle: [
        "Ein Rare-Platz mehr im Samenladen",
        "Ein Epic-Platz mehr im Samenladen",
        "Legendary spätestens jede dritte Laden-Runde",
        "Legendary spätestens jede zweite Laden-Runde",
    ],
    leuchtturm: [
        "Mondschein kommt öfter (10 % statt 7,5 %)",
        "Mondschein kommt öfter (12,5 %)",
        "Mondschein kommt öfter (15 %)",
        "Mondschein kommt öfter (17,5 %)",
    ],
};

function freischaltungenVon(id, stufe) {
    return (FREISCHALTUNGEN[id] || []).map((text, i) => ({
        ab: (i + 1) * dorfWirkung.FREISCHALTEN_JE,
        text,
        aktiv: stufe >= (i + 1) * dorfWirkung.FREISCHALTEN_JE,
    }));
}

// ─── Stand ───────────────────────────────────────────────────────────────────

function leeresGebaeude() {
    return { stufe: 0, gold: 0, ernte: 0, spender: {}, stufeSpender: {}, letzte: null };
}

function leererStand() {
    return { gebaeude: Object.fromEntries(GEBAEUDE.map((g) => [g.id, leeresGebaeude()])) };
}

function spenderListe(roh) {
    const aus = {};
    if (!roh || typeof roh !== "object") return aus;
    for (const [id, e] of Object.entries(roh)) {
        if (!e || typeof e !== "object") continue;
        aus[String(id)] = {
            name: String(e.name || "Unbekannt").slice(0, 40),
            gold: Math.max(0, Number(e.gold) || 0),
            ernte: Math.max(0, Math.floor(Number(e.ernte) || 0)),
            wert: Math.max(0, Number(e.wert) || 0),
        };
    }
    return aus;
}

function normalisiere(roh) {
    const stand = leererStand();
    for (const g of GEBAEUDE) {
        const r = roh?.gebaeude?.[g.id];
        if (!r || typeof r !== "object") continue;
        stand.gebaeude[g.id] = {
            stufe: Math.max(0, Math.floor(Number(r.stufe) || 0)),
            gold: Math.max(0, Number(r.gold) || 0),
            ernte: Math.max(0, Math.floor(Number(r.ernte) || 0)),
            spender: spenderListe(r.spender),
            stufeSpender: spenderListe(r.stufeSpender),
            letzte: r.letzte && typeof r.letzte === "object" ? r.letzte : null,
        };
    }
    return stand;
}

let stand = null;
let speicher = { laden: null, speichern: null };

/** Speicher anschließen (routes, beim Start). Ohne Speicher: nur Arbeitsspeicher. */
function init({ laden = null, speichern = null } = {}) {
    speicher = { laden: typeof laden === "function" ? laden : null, speichern: typeof speichern === "function" ? speichern : null };
    stand = null;
    sicherGeladen();
}

/**
 * Den Stand einmal laden. `laden` gibt `undefined` zurück, solange die Datenbank noch
 * nicht offen ist — dann bleibt das Dorf ungeladen und nimmt nichts an.
 */
function sicherGeladen() {
    if (stand) return true;
    if (!speicher.laden) {
        stand = leererStand();
    } else {
        let roh;
        try { roh = speicher.laden(SPEICHER_SCHLUESSEL); } catch (e) {
            console.error("[Garden] Dorf laden fehlgeschlagen:", e?.message || e);
            return false;
        }
        if (roh === undefined) return false;
        stand = normalisiere(roh);
    }
    dorfWirkung.setzeStufen(stufenAus(stand));
    return true;
}

function stufenAus(s) {
    return Object.fromEntries(GEBAEUDE.map((g) => [g.id, s.gebaeude[g.id].stufe]));
}

function speichern() {
    if (!speicher.speichern) return;
    try { speicher.speichern(SPEICHER_SCHLUESSEL, stand); } catch (e) {
        console.error("[Garden] Dorf speichern fehlgeschlagen:", e?.message || e);
    }
}

function topListe(spender, n) {
    return Object.values(spender)
        .sort((a, b) => b.wert - a.wert || b.gold - a.gold)
        .slice(0, n)
        .map(({ name, gold, ernte, wert }) => ({ name, gold, ernte, wert }));
}

/** Kurzer Stand für alle (Laden-Abfrage, Socket): Stufen, Fortschritt, Wirkung. */
function kurzStand() {
    if (!sicherGeladen()) return null;
    const gebaeude = {};
    for (const g of GEBAEUDE) {
        const e = stand.gebaeude[g.id];
        const ziel = zielFuer(g.id, e.stufe + 1);
        gebaeude[g.id] = {
            stufe: e.stufe,
            // 0..1, Mittel aus Gold und Ernte — fürs Gerüst und den Balken am Gebäude
            fortschritt: Math.min(1, (e.gold / ziel.gold + e.ernte / ziel.ernte) / 2),
        };
    }
    // mitbau: Regel für die persönlichen Vorteile (core/dorfWirkung.js), damit der Browser
    // die Wuchszeit mit dem eigenen Mitbauer-Stand gleich rechnet wie der Server.
    return { gebaeude, wirkung: dorfWirkung.wirkung(), mitbau: { ab: dorfWirkung.MITBAUER_AB, anteilOhne: dorfWirkung.ANTEIL_OHNE_MITBAU } };
}

/** Alles für das Fenster eines Gebäudes. `state` = Spielstand des Fragenden (Mitbauer-Stand). */
function ansicht(gebaeudeId, twitchId = null, state = null) {
    if (!sicherGeladen()) return null;
    const id = String(gebaeudeId);
    const e = stand.gebaeude[id];
    if (!e) return null;
    const ziel = zielFuer(id, e.stufe + 1);
    const meins = twitchId ? e.spender[String(twitchId)] : null;
    return {
        id,
        name: NAME[id],
        stufe: e.stufe,
        ziel,
        gold: e.gold,
        ernte: e.ernte,
        vorteil: e.stufe > 0 ? vorteilText(id, e.stufe) : null,
        jeStufe: jeStufeText(id),
        freischaltungen: freischaltungenVon(id, e.stufe),
        topGesamt: topListe(e.spender, TOP_GESAMT),
        topStufe: topListe(e.stufeSpender, TOP_STUFE),
        letzte: e.letzte,
        meins: meins ? { gold: meins.gold, ernte: meins.ernte, wert: meins.wert } : null,
        // Mitbauer (core/dorfWirkung.js): ab MITBAUER_AB voll, sonst halbe persönliche Wirkung
        mitbau: {
            ab: dorfWirkung.MITBAUER_AB,
            gegeben: dorfWirkung.gegeben(state, id),
            ist: dorfWirkung.istMitbauer(state, id),
            anteilOhne: dorfWirkung.ANTEIL_OHNE_MITBAU,
        },
    };
}

// ─── Spenden ─────────────────────────────────────────────────────────────────

function buche(liste, twitchId, name, gold, ernte, wert) {
    const alt = liste[twitchId] || { name, gold: 0, ernte: 0, wert: 0 };
    liste[twitchId] = { name, gold: alt.gold + gold, ernte: alt.ernte + ernte, wert: alt.wert + wert };
}

/**
 * Gold und/oder Früchte der verlangten Sorte geben. Nimmt nie mehr, als die Stufe noch
 * braucht; bei den Früchten zuerst die billigsten Stücke aus dem Rucksack.
 *
 * @returns {{ok, error?, gespendet?, fertig?, dorf?}}  `fertig` = { gebaeude, name, stufe,
 *          spender: [Namen], freischaltung: Text|null }, wenn diese Spende die Stufe vollmacht.
 */
function spenden(state, twitchId, gebaeudeId, { gold = 0, anzahl = 0 } = {}, now = Date.now()) {
    if (!sicherGeladen()) return { ok: false, status: 503, error: "Das Dorf lädt noch. Versuch es gleich noch einmal." };
    const id = String(gebaeudeId || "");
    const e = stand.gebaeude[id];
    if (!e) return { ok: false, error: "Dieses Gebäude gibt es nicht." };
    const uid = String(twitchId);
    const name = String(state?.twitchLogin || "Unbekannt").slice(0, 40);
    const ziel = zielFuer(id, e.stufe + 1);

    const goldWunsch = Math.max(0, Math.floor(Number(gold) || 0));
    const goldGeben = Math.min(goldWunsch, Math.max(0, ziel.gold - e.gold), Math.max(0, Math.floor(Number(state.gold) || 0)));

    const anzahlWunsch = Math.max(0, Math.floor(Number(anzahl) || 0));
    const lager = Array.isArray(state.harvestedItems) ? state.harvestedItems : [];
    const passend = lager.filter((it) => it?.seedId === ziel.sorte)
        .map((it) => ({ it, wert: Number(verkaufswert(it)) || 0 }))
        .sort((a, b) => a.wert - b.wert);
    const stuecke = passend.slice(0, Math.min(anzahlWunsch, Math.max(0, ziel.ernte - e.ernte)));

    if (goldGeben === 0 && stuecke.length === 0) {
        if (anzahlWunsch > 0 && passend.length === 0) return { ok: false, error: "Davon hast du nichts im Rucksack." };
        if (goldWunsch > 0 && (Number(state.gold) || 0) < 1) return { ok: false, error: "Dafür reicht dein Gold nicht." };
        return { ok: false, error: "Nichts zu spenden." };
    }

    state.gold -= goldGeben;
    if (stuecke.length) {
        const weg = new Set(stuecke.map((s) => s.it));
        state.harvestedItems = lager.filter((it) => !weg.has(it));
    }
    const ernteWert = stuecke.reduce((s, x) => s + x.wert, 0);
    const wert = goldGeben + ernteWert;
    e.gold += goldGeben;
    e.ernte += stuecke.length;
    buche(e.spender, uid, name, goldGeben, stuecke.length, wert);
    buche(e.stufeSpender, uid, name, goldGeben, stuecke.length, wert);
    // Im eigenen Spielstand: macht zum Mitbauer (core/dorfWirkung.js), bleibt für immer
    dorfWirkung.bucheGegeben(state, id, wert);

    let fertig = null;
    if (e.gold >= ziel.gold && e.ernte >= ziel.ernte) {
        const spender = topListe(e.stufeSpender, TOP_STUFE).map((s) => s.name);
        e.stufe += 1;
        e.gold = 0;
        e.ernte = 0;
        e.stufeSpender = {};
        e.letzte = { stufe: e.stufe, am: now, spender };
        dorfWirkung.setzeStufen(stufenAus(stand));
        const nr = e.stufe % dorfWirkung.FREISCHALTEN_JE === 0 ? e.stufe / dorfWirkung.FREISCHALTEN_JE : 0;
        fertig = {
            gebaeude: id,
            name: NAME[id],
            stufe: e.stufe,
            spender,
            freischaltung: nr > 0 ? (FREISCHALTUNGEN[id]?.[nr - 1] || null) : null,
        };
    }
    speichern();
    return {
        ok: true,
        gespendet: { gold: goldGeben, anzahl: stuecke.length, wert },
        fertig,
        dorf: ansicht(id, uid, state),
        dorfStand: kurzStand(),
        dorfMitbauer: dorfWirkung.mitbauerVon(state),
    };
}

/** Ansage im Weltchat, wenn eine Stufe fertig ist. */
function chatText(fertig) {
    if (!fertig) return "";
    const dank = fertig.spender?.length ? ` Am meisten gegeben: ${fertig.spender.join(", ")}.` : "";
    const neu = fertig.freischaltung ? ` Neu für alle: ${fertig.freischaltung}.` : "";
    return `${fertig.name} ist jetzt Stufe ${fertig.stufe}!${dank}${neu}`;
}

/** Nur für Tests: Stand zurücksetzen. */
function _zuruecksetzen(roh = null) {
    stand = roh ? normalisiere(roh) : leererStand();
    dorfWirkung.setzeStufen(stufenAus(stand));
}

module.exports = {
    GEBAEUDE, DORF_GOLD_START, DORF_FAKTOR, DORF_ERNTE_FAKTOR,
    init, sicherGeladen, zielFuer, ernteJeStunde, sorteFuer, seltenheitenFuer, rundZwei,
    kurzStand, ansicht, spenden, chatText, vorteilText, freischaltungenVon,
    _zuruecksetzen,
};
