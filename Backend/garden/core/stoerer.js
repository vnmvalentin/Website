// garden/core/stoerer.js
// Schädlinge und Unkraut (Fahrplan Phase 5, 04.11.2026): kleine Störenfriede, die man
// wegklickt. Spiegel im Browser: Frontend engine/Renderer.js (Zeichnen) und
// hooks/useSpielflaecheMaus.js (Treffer) — gerechnet wird nur hier.
//
// Regeln (Grundsatz Phase 5: wer mitspielt, hat mehr davon — Abwesenheit wird NICHT
// bestraft):
//   * Sie erscheinen nur beim ERNTEN, also nur, wenn jemand da ist und spielt —
//     mit STOERER_CHANCE je Ernte-Aktion, höchstens STOERER_MAX gleichzeitig.
//   * Käfer sitzen auf einer eigenen Pflanze, Unkraut wächst auf einem freien
//     Ackerfeld. Nach LEBEN_MS sind sie wieder weg — ohne Schaden.
//   * Wegklicken bringt Erfahrung und schiebt den Ernte-Rausch an (core/rausch.js):
//     ein Käfer XP_ANTEIL.kaefer, Unkraut XP_ANTEIL.unkraut der Erfahrung, die das
//     aktuelle Level bis zum nächsten braucht, dazu RAUSCH_SCHUB_MS aktive Zeit.
//
// WARUM ERFAHRUNG STATT GOLD (21.11.2026, Wunsch des Betreibers): der Lohn war ein
// Bruchteil einer mittleren Ernte zum Katalogwert, ohne jeden Aufschlag — im späten
// Spiel, wo der echte Erlös das Zehn- bis Dreißigfache davon ist, praktisch nichts.
// Der Anteil am Level wächst von selbst mit: 100 Käfer sind auf jedem Level knapp ein
// Drittel eines Aufstiegs. Bewusst NICHT an der befallenen Pflanze bemessen — sonst
// lohnte ein Feld aus langsamen Mondblumen mit ein paar schnellen Stauden zum Auslösen.
//
// state.stoerer gehört allein dem Server (der Speicher-PUT übernimmt es aus dem alten
// Stand), der Browser nennt beim Fangen nur die id.

const rausch = require("./rausch");
const { MAX_LEVEL, xpFuerLevel, levelZuXp, gibFesteXp } = require("./skills");

const LEBEN_MS = 25 * 1000;
const STOERER_MAX = 3;
const STOERER_CHANCE = 0.18;
const ANTEIL_KAEFER = 0.6;          // sonst Unkraut
// Anteil der Erfahrung, die das aktuelle Level bis zum nächsten braucht.
const XP_ANTEIL = { kaefer: 0.003, unkraut: 0.002 };
// Aktive Zeit, die ein Fang dem Ernte-Rausch schenkt (5 % des Balkens).
const RAUSCH_SCHUB_MS = 30 * 1000;
// Grundacker: Spalten 0–14 ohne den Holzweg in Spalte 7, Reihen 0–6
// (Frontend engine/MapConfig.js: baseDirtWidth/Height, WEG_SPALTE).
const ACKER_SPALTEN = 15;
const ACKER_REIHEN = 7;
const WEG_SPALTE = 7;

/** Erfahrung für einen Fang dieser Art — mindestens 1. */
function xpFuerFang(state, art) {
    // Auf dem höchsten Level gibt es kein nächstes: dort gilt die Spanne des letzten Aufstiegs.
    const level = Math.min(MAX_LEVEL - 1, levelZuXp(state?.xp));
    const spanne = xpFuerLevel(level + 1) - xpFuerLevel(level);
    return Math.max(1, Math.round(spanne * (XP_ANTEIL[art] || 0)));
}

/** Noch lebende Störenfriede (abgelaufene fallen beim Lesen weg). */
function aktive(state, now = Date.now()) {
    const liste = Array.isArray(state?.stoerer) ? state.stoerer : [];
    return liste.filter((s) => s && typeof s.id === "string" && Number(s.bis) > now);
}

function freieAckerfelder(state, belegt) {
    const pflanzen = state.plotPlants || {};
    const frei = [];
    for (let x = 0; x < ACKER_SPALTEN; x++) {
        if (x === WEG_SPALTE) continue;
        for (let y = 0; y < ACKER_REIHEN; y++) {
            const key = `${x}_${y}`;
            if (!pflanzen[key] && !belegt.has(key)) frei.push(key);
        }
    }
    return frei;
}

/**
 * Nach einer gelungenen Ernte aufrufen: setzt mit etwas Glück einen neuen Störenfried.
 * @returns {object|null} der neue Eintrag
 */
function vielleichtErscheinen(state, now = Date.now(), zufall = Math.random) {
    const liste = aktive(state, now);
    state.stoerer = liste;
    if (liste.length >= STOERER_MAX || zufall() >= STOERER_CHANCE) return null;
    const belegt = new Set(liste.map((s) => s.key));
    const pflanzenKeys = Object.keys(state.plotPlants || {}).filter((k) => !belegt.has(k));
    let art = zufall() < ANTEIL_KAEFER ? "kaefer" : "unkraut";
    let kandidaten = art === "kaefer" ? pflanzenKeys : freieAckerfelder(state, belegt);
    if (kandidaten.length === 0) {
        art = art === "kaefer" ? "unkraut" : "kaefer";
        kandidaten = art === "kaefer" ? pflanzenKeys : freieAckerfelder(state, belegt);
    }
    if (kandidaten.length === 0) return null;
    const eintrag = {
        id: `st_${now.toString(36)}_${Math.floor(zufall() * 1e9).toString(36)}`,
        art,
        key: kandidaten[Math.floor(zufall() * kandidaten.length)],
        bis: now + LEBEN_MS,
    };
    state.stoerer = [...liste, eintrag];
    return eintrag;
}

/**
 * Einen Störenfried wegklicken. Gibt { ok, fangXp, aufgestiegen, art, key } oder
 * { ok:false, error }. Das Feld heißt bewusst fangXp und nicht xp/gold: die Antwort der
 * Aktions-Route mischt das Ergebnis in ein Objekt, das schon einen Kontostand `gold`
 * führt — das alte Feld `gold` hat ihn dort mit dem Lohn überschrieben.
 */
function fangen(state, id, now = Date.now()) {
    const liste = aktive(state, now);
    const treffer = liste.find((s) => s.id === String(id || ""));
    state.stoerer = liste.filter((s) => s !== treffer);
    if (!treffer) return { ok: false, status: 409, error: "Schon weg." };
    const erfahrung = gibFesteXp(state, xpFuerFang(state, treffer.art));
    rausch.schub(state, RAUSCH_SCHUB_MS, now);
    return { ok: true, fangXp: erfahrung.xp, aufgestiegen: erfahrung.aufgestiegen, art: treffer.art, key: treffer.key };
}

module.exports = {
    aktive, vielleichtErscheinen, fangen, xpFuerFang,
    LEBEN_MS, STOERER_MAX, STOERER_CHANCE, XP_ANTEIL, RAUSCH_SCHUB_MS,
};
