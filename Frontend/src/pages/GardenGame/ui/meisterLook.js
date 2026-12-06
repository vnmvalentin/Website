// ui/meisterLook.js
// Farben und Texte der Meisterschaft-Medaillen (core/meisterschaft.js), getrennt von den
// Bauteilen in MeisterMedaille.jsx und MeisterAufstieg.jsx, damit diese nur Bauteile
// ausgeben (Schnell-Neuladen von Vite). Dazu Bild und Wirkungstext der Anlagen (Genetik).
import { HudIcon, SkillIcon } from "./gameIcons";
import { genetikRiesenPlus } from "./genetik";

const HOLZ = "#3b2516";

/**
 * Farben je Stufe (Index = Stufe, 0 = noch keine Medaille).
 * m Grundton, h Licht, s Schatten, e Prägung, a/b Band hell/dunkel,
 * rand = Innenrahmen der Kachel, flaeche = Kachelgrund, text = Schrift auf Pergament.
 */
export const STUFE_LOOK = [
    { id: null, name: "Noch keine", m: "#d8c9a6", h: "#efe3c6", s: "#b39f78", e: "#c4b08a", a: "#c9b48a", b: "#a8967e", rand: "#c9b48a", flaeche: "#fffaf0", text: "#8a7a5a" },
    { id: "bronze", name: "Bronze", m: "#c97a3a", h: "#eaa868", s: "#8a4c1e", e: "#a85f28", a: "#d84a3a", b: "#962a22", rand: "#b0652c", flaeche: "#f6dfc6", text: "#7a3e14" },
    { id: "silber", name: "Silber", m: "#c4ccd8", h: "#f6f8fb", s: "#8693a6", e: "#a3aebe", a: "#4a7ac8", b: "#2a4c8a", rand: "#8693a6", flaeche: "#e4eaf2", text: "#3e4c60" },
    { id: "gold", name: "Gold", m: "#f2c230", h: "#fff3a6", s: "#b8840e", e: "#d8a218", a: "#4f9a3c", b: "#2f6b2c", rand: "#c8920e", flaeche: "#fbefbf", text: "#7a5208" },
    { id: "platin", name: "Platin", m: "#9fdcd2", h: "#f0fffb", s: "#4f9a90", e: "#74bcb2", a: "#2f7a8a", b: "#1c4e5a", rand: "#4f9a90", flaeche: "#d8f2ec", text: "#1f5a52" },
    { id: "diamant", name: "Diamant", m: "#6cc4f6", h: "#e6f7ff", s: "#2f6eb4", e: "#4a98d8", a: "#2a3e8a", b: "#18245a", rand: "#2f6eb4", flaeche: "#d6ecfb", text: "#1c447a", w: "#ffffff" },
];

/**
 * Acht Töne von dunkel nach hell für die Lichtsäule beim Aufstieg (utils/pixelfx level-up).
 * Der Effekt leuchtet mit Ton 5 und malt die Schrift aus 3–6. Aus den Medaillenfarben
 * abgeleitet war Ton 5 bei Silber, Platin und Diamant fast weiß, und alle Säulen sahen
 * gleich aus (Probebild 4.12.2026) — darum je Stufe eine eigene Reihe mit kräftiger Mitte.
 */
const SAEULE = [
    null,
    ["#2a1005", "#5a2a0c", "#8a4c1e", "#a85f28", "#c97a3a", "#eaa868", "#ffe0c0", "#ffffff"],
    ["#141a24", "#2a3446", "#55627a", "#8693a6", "#a3b4cc", "#c8daf2", "#eef4fb", "#ffffff"],
    ["#2a1405", "#5c3008", "#9a5a0e", "#d8a218", "#f2c230", "#ffe066", "#fff4bc", "#ffffff"],
    ["#0c2420", "#1c4e5a", "#2f7a8a", "#3fa898", "#5cd0be", "#9ff0e2", "#e0fff8", "#ffffff"],
    ["#0a1030", "#18245a", "#2f6eb4", "#3f8ee0", "#5cb8f6", "#9ad8ff", "#e6f7ff", "#ffffff"],
];
export function saeulenFarben(stufe) {
    return SAEULE[Math.max(1, Math.min(5, Number(stufe) || 1))];
}

/** Text für die Lichtsäule über der Figur („GOLD!“, „STERN 2!“). */
export function aufstiegSaeulenText(stufe, sterne) {
    if (stufe >= 5 && sterne > 0) return `STERN ${sterne}!`;
    return `${STUFE_LOOK[Math.max(1, Math.min(5, stufe))].name}!`;
}

// ── Anlagen (Genetik, core/genetik.js) ──────────────────────────────────────
// Bild, Farbe und Wirkungstext je Anlage, gemeinsam für das Logbuch (Sortenseite)
// und die Infokarte einer Pflanze auf dem Acker (PlantHoverCard.jsx).

/** Bild und Farbe je Anlage. `farbe` füllt die erreichten Stufen. */
export const ANLAGE_LOOK = {
    wuchs: { Icon: SkillIcon.gruener_daumen, farbe: "#4f9a3c" },
    groesse: { Icon: HudIcon.ruler, farbe: "#d8742a" },
    ertrag: { Icon: SkillIcon.ertrag, farbe: "#d8a218" },
    wetter: { Icon: SkillIcon.wetterfuehlig, farbe: "#3f8ee0" },
};

/**
 * Was eine Anlage auf dieser Stufe bewirkt, als kurzer Satz.
 * `staude`: Bei Dauerträgern verkürzt Wuchs die Zeit bis zur nächsten Frucht
 * (Backend core/economy.js fruchtZyklusFuer). `kurz` = für die schmale Infokarte.
 */
export function anlageWirkung(anlage, stufe, { medaille = 0, eintrag = null, staude = false, kurz = false } = {}) {
    if (!stufe) return kurz ? "nicht verbessert" : "noch nicht verbessert";
    if (anlage === "wuchs") {
        if (!staude) return `${stufe} % schneller reif`;
        return kurz ? `Früchte ${stufe} % schneller` : `Früchte wachsen ${stufe} % schneller nach`;
    }
    if (anlage === "groesse") return `${Math.round(genetikRiesenPlus(medaille, eintrag) * 100)} % mehr Riesen`;
    if (anlage === "ertrag") return kurz ? `${stufe} % zweites Stück` : `${stufe} % Chance auf ein zweites Stück`;
    return kurz ? `${stufe * 5} % öfter Wetter` : `${stufe * 5} % öfter Wetter-Effekte`;
}
