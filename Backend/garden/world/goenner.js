// garden/world/goenner.js
// Gönner-Bestellungen (Nutzerentscheidung 04.12.2026): ein Spieler bestellt mit Gold
// 15 Minuten Wetter für ALLE auf dem Server: Regen, Schnee, Donner oder Mondschein.
// Das Wetter bringt allen die üblichen Wetter-Effekte auf die Früchte, der Besteller
// bekommt nichts außer seinem Namen im Chat und in der Wetteranzeige.
//
// ── WOZU ─────────────────────────────────────────────────────────────────────
// Langzeit-Goldsenke wie das Hof-Denkmal (core/denkmal.js), aber eine, von der alle
// etwas haben. Darum steigt der Preis für den GANZEN Server: jede Bestellung der Woche
// verdoppelt den Preis aller Wetter, egal wer bestellt und welches Wetter. Montag
// 0 Uhr UTC (dieselbe Woche wie der Wochenwettbewerb) fängt es wieder beim Grundpreis an.
//
// ── PREIS JE WETTER (04.12.) ─────────────────────────────────────────────────
// Zuerst kostete jedes Wetter 1 Mrd. Nutzerfrage: „wenn alles gleich viel kostet,
// machen doch alle nur Mondschein?“ — ja: alle vier zeichnen gleich oft (WETTER_ZIEL),
// aber der Zusatzerlös beim Verkauf ist Nass +25 %, Gefroren +50 %, Geladen +100 %,
// Mondlicht +200 % (core/weather.js). Die Grundpreise stehen deshalb im selben
// Verhältnis 1 : 2 : 4 : 8; Donner behält die ursprüngliche 1 Mrd. Je Gold bringt
// damit jedes Wetter beim Verkauf gleich viel, und Regen und Schnee haben eigene
// Gründe (Logbuch braucht alle vier, eigene Wetterfische).
// Der Wochenzähler bleibt EINER für alle Wetter: getrennte Zähler hießen bis zu
// viermal so viel Sonderwetter je Woche (Rückmeldung 29.08.: „viel zu viel Special
// Wetter“).
//
// ── SPEICHER ─────────────────────────────────────────────────────────────────
// Jede Bestellung steht im Spielstand des Bestellers (`state.goenner.bestellungen`),
// wie die Rekorde beim Wochenwettbewerb. Der Wochenzähler ergibt sich aus allen
// Spielständen im Speicher. So übersteht er einen Neustart ohne eigene Datei, und
// die laufende Bestellung lässt sich danach wiederherstellen (wiederherstellen()):
// sie ist bezahlt, ein Neustart darf sie nicht schlucken.
//
// ── EINE ZUR ZEIT ────────────────────────────────────────────────────────────
// Solange irgendein Sonderwetter läuft (eine Bestellung oder eins vom Admin), nimmt
// der Server keine neue an. Eine Warteschlange hieße, dass jemand 4 Mrd bezahlt und
// sein Wetter erst in einer Stunde kommt, wenn er längst offline ist.

const ereignisse = require("./ereignisse");
const { wocheVon } = require("./wettbewerb");

/** Grundpreis der ersten Bestellung der Woche je Wetter (siehe PREIS JE WETTER oben). */
const GOENNER_GRUNDPREIS = { rain: 250_000_000, snow: 500_000_000, thunder: 1_000_000_000, moonlight: 2_000_000_000 };
const GOENNER_FAKTOR = 2;
const GOENNER_MINUTEN = 15;
/** Bestellbare Wetterlagen. Sonne hat keinen Effekt, die gibt es nicht zu kaufen. */
const GOENNER_WETTER = Object.keys(GOENNER_GRUNDPREIS);
/** Namen wie in der Wetteranzeige im Spiel (WEATHER_BY_ROLL im Browser). */
const GOENNER_NAMEN = { rain: "Regen", snow: "Schnee", thunder: "Donner", moonlight: "Mondschein" };
/** So viele eigene Bestellungen bleiben im Spielstand (für Zähler und Liste reichen die). */
const AUFBEWAHREN = 30;

/** Die Ansage im Weltchat aller Welten. */
function chatText(login, typ) {
    return `${login || "Jemand"} hat ${GOENNER_MINUTEN} Minuten ${GOENNER_NAMEN[typ] || "Wetter"} für alle bestellt.`;
}

function bestellungenVon(state) {
    const liste = state?.goenner?.bestellungen;
    return Array.isArray(liste) ? liste : [];
}

/**
 * Preis eines Wetters, wenn diese Woche schon `anzahl` Bestellungen (egal welches Wetter)
 * liefen. null für ein Wetter, das man nicht bestellen kann.
 */
function preisFuer(anzahl, typ) {
    const grund = GOENNER_GRUNDPREIS[typ];
    if (!grund) return null;
    const n = Math.max(0, Math.floor(Number(anzahl) || 0));
    return grund * GOENNER_FAKTOR ** n;
}

/** Alle Preise auf einmal, für das Bestellfenster: { rain, snow, thunder, moonlight }. */
function preiseFuer(anzahl) {
    return Object.fromEntries(GOENNER_WETTER.map((t) => [t, preisFuer(anzahl, t)]));
}

/** Alle Bestellungen dieser Woche, älteste zuerst, mit Namen. */
function dieseWoche(farmStates, now = Date.now()) {
    const { index } = wocheVon(now);
    const liste = [];
    for (const state of farmStates.values()) {
        for (const b of bestellungenVon(state)) {
            if (b?.woche !== index) continue;
            liste.push({ von: state?.twitchLogin || "Unbekannt", typ: b.typ, at: Number(b.at) || 0, bis: Number(b.bis) || 0 });
        }
    }
    return liste.sort((a, b) => a.at - b.at);
}

/** Die Bestellung, die gerade läuft, oder null. */
function laufende(farmStates, now = Date.now()) {
    let beste = null;
    for (const b of dieseWoche(farmStates, now)) {
        if (b.bis > now && (!beste || b.at > beste.at)) beste = b;
    }
    return beste;
}

/** Was das Bestellfenster braucht. */
function stand(farmStates, state, now = Date.now()) {
    const woche = dieseWoche(farmStates, now);
    const welt = ereignisse.stand(now);
    return {
        preise: preiseFuer(woche.length),
        anzahlWoche: woche.length,
        wocheEnde: wocheVon(now).ende,
        minuten: GOENNER_MINUTEN,
        // Läuft schon Sonderwetter, egal ob bestellt oder vom Admin: dann ist zu.
        laeuft: welt.wetterTyp ? { typ: welt.wetterTyp, bis: welt.wetterBis, von: welt.wetterVon } : null,
        // Die letzten fünf der Woche, neueste zuerst: wer hat zuletzt spendiert?
        zuletzt: woche.slice(-5).reverse().map(({ von, typ, at }) => ({ von, typ, at })),
        meine: {
            anzahl: Number(state?.goenner?.anzahl) || 0,
            ausgegeben: Number(state?.goenner?.ausgegeben) || 0,
        },
    };
}

/**
 * Bestellen: Gold abziehen, Wetter für alle setzen. Melden (Socket, Chat) macht der
 * Aufrufer, damit dieses Modul ohne laufenden Server testbar bleibt.
 */
function bestellen(farmStates, state, typ, now = Date.now()) {
    const t = String(typ || "");
    if (!GOENNER_WETTER.includes(t)) return { ok: false, error: "Dieses Wetter kann man nicht bestellen." };
    const welt = ereignisse.stand(now);
    // Auch die gespeicherte laufende Bestellung zählt: direkt nach einem Neustart,
    // bevor wiederherstellen() lief, wüsste ereignisse sonst nichts von ihr.
    const offen = welt.wetterTyp ? { bis: welt.wetterBis } : laufende(farmStates, now);
    if (offen) {
        const rest = Math.max(1, Math.ceil(((Number(offen.bis) || now) - now) / 60000));
        return { ok: false, status: 409, error: `Gerade läuft schon besonderes Wetter, noch ${rest} Min. Danach kannst du bestellen.` };
    }
    const preis = preisFuer(dieseWoche(farmStates, now).length, t);
    if ((Number(state.gold) || 0) < preis) return { ok: false, error: "Dafür reicht dein Gold nicht." };

    const { index } = wocheVon(now);
    const bis = now + GOENNER_MINUTEN * 60000;
    state.gold -= preis;
    const vorher = state.goenner && typeof state.goenner === "object" ? state.goenner : {};
    state.goenner = {
        anzahl: (Number(vorher.anzahl) || 0) + 1,
        ausgegeben: (Number(vorher.ausgegeben) || 0) + preis,
        bestellungen: [...bestellungenVon(state), { woche: index, typ: t, at: now, bis, preis }].slice(-AUFBEWAHREN),
    };
    ereignisse.setzeWetter(t, GOENNER_MINUTEN, now, state.twitchLogin || null);
    return { ok: true, preis, typ: t, goenner: stand(farmStates, state, now), welt: ereignisse.stand(now) };
}

/**
 * Nach einem Neustart: die laufende Bestellung wieder setzen. Nur wenn nicht schon
 * anderes Sonderwetter gilt. Gibt den neuen Weltstand zurück oder null.
 */
function wiederherstellen(farmStates, now = Date.now()) {
    if (ereignisse.stand(now).wetterTyp) return null;
    const l = laufende(farmStates, now);
    if (!l) return null;
    ereignisse.setzeWetter(l.typ, (l.bis - now) / 60000, now, l.von);
    return ereignisse.stand(now);
}

module.exports = {
    GOENNER_GRUNDPREIS, GOENNER_FAKTOR, GOENNER_MINUTEN, GOENNER_WETTER, GOENNER_NAMEN,
    chatText, preisFuer, preiseFuer, dieseWoche, laufende, stand, bestellen, wiederherstellen,
};
