// garden/core/haus.js
// Einrichtung des Hauses (22.11.2026, Wunsch des Betreibers: „neue Möbel und bestehende Sachen
// umräumen können"): wo jedes Möbel steht und welche gekauften Möbel weggeräumt sind.
//
// `state.hausLayout` = { <möbel-id>: { x, y } | { weg: true } }. Fehlt ein Möbel darin, steht es an
// seinem Standardplatz (Frontend ui/HausInnen.jsx) bzw. — bei neu gekauften — am ersten freien Platz,
// den der Browser für alle gleich ausrechnet. Der Server prüft nur, dass die Angabe zu einem Möbel
// gehört, das dieser Spieler hat, und dass sie im Raum liegt. Ob zwei Möbel ineinanderstehen, prüft
// der Browser beim Abstellen; es ist reine Optik und gibt niemandem einen Vorteil.
//
// Möbel aus dem Gold-Shop sind die Kategorie `moebel` in core/reskins.js (dieselben IDs wie im
// Browser, ui/hausMoebel.js). Besucher bekommen Layout und Möbelliste über die Momentaufnahme
// (world/lobby.js → ansicht).

const { bringeReskinsAufStand, katalogFuer } = require("./reskins");

/** Möbel, die in jedem Haus stehen (Spiegel: Frontend ui/HausInnen.jsx MOEBEL_FORM). */
const FEST = ["schrank", "kiste", "muell", "brut", "bett", "nachttisch", "aquarium", "pflanze"];
/** Raumgröße mit Anbau (Frontend ui/hausRaum.js W + ANBAU_W, H). */
const BREITE = 340;
/** Fischzimmer links vom Wohnraum: dort sind die x-Werte negativ (Frontend ui/hausRaum.js LINKS_W). */
const LINKS = 130;
const HOEHE = 124;
const ALTAR = /^altar[0-9]$/;

function gekaufteMoebel(state) {
    const r = bringeReskinsAufStand(state);
    const katalog = new Set((katalogFuer("moebel") || []).map((e) => e.id));
    return (r.gekauft.moebel || []).filter((id) => katalog.has(id));
}

function layoutVon(state) {
    return state?.hausLayout && typeof state.hausLayout === "object" && !Array.isArray(state.hausLayout) ? state.hausLayout : {};
}

/** Ein Möbel an einen Platz stellen oder (nur gekaufte Möbel) wegräumen. */
function stellen(state, id, { x, y, weg = false, standard = false } = {}) {
    const kennung = String(id || "");
    const gekauft = gekaufteMoebel(state).includes(kennung);
    if (!FEST.includes(kennung) && !ALTAR.test(kennung) && !gekauft) {
        return { ok: false, status: 400, error: "Dieses Möbel steht nicht in deinem Haus." };
    }
    const layout = { ...layoutVon(state) };
    if (standard) {
        // Eintrag löschen: das Möbel steht wieder dort, wo es ohne Angabe steht (weggeräumte kommen so zurück)
        delete layout[kennung];
    } else if (weg) {
        if (!gekauft) return { ok: false, status: 400, error: "Das lässt sich nicht wegräumen." };
        layout[kennung] = { weg: true };
    } else {
        const px = Number(x); const py = Number(y);
        if (!Number.isFinite(px) || !Number.isFinite(py) || px < -LINKS || px > BREITE || py < 0 || py > HOEHE) {
            return { ok: false, status: 400, error: "Dort ist kein Platz." };
        }
        layout[kennung] = { x: Math.round(px), y: Math.round(py) };
    }
    state.hausLayout = layout;
    return { ok: true, hausLayout: layout };
}

/** Alles zurück an die Standardplätze; weggeräumte Möbel stehen wieder da. */
function zuruecksetzen(state) {
    state.hausLayout = {};
    return { ok: true, hausLayout: {} };
}

/** Was Besucher brauchen, um das Haus so zu sehen, wie es eingerichtet ist. */
function ansicht(state) {
    const sauber = {};
    for (const [id, p] of Object.entries(layoutVon(state))) {
        if (p?.weg === true) sauber[id] = { weg: true };
        else if (Number.isFinite(Number(p?.x)) && Number.isFinite(Number(p?.y))) sauber[id] = { x: Number(p.x), y: Number(p.y) };
    }
    // `bilder`: gekaufte Wandbilder — was nicht im Wohnraum hängt, hängt in der Galerie des Fischzimmers
    const r = bringeReskinsAufStand(state);
    return { layout: sauber, moebel: gekaufteMoebel(state), bilder: [...(r.gekauft.wandbild || [])] };
}

module.exports = { FEST, BREITE, LINKS, HOEHE, stellen, zuruecksetzen, ansicht, gekaufteMoebel };
