// ui/MeisterAufstieg.jsx
// Banner, wenn eine Sorte eine neue Medaille oder einen Stern bekommt (Meisterschaft,
// core/meisterschaft.js aufstiegeSeit). Sagt in einem Satz, was die Medaille ab jetzt
// bringt — dieselben Vorteile wie auf dem Meisterpfad im Logbuch. Ein Klick öffnet die
// Sorte im Logbuch.
import React from "react";
import { SpecialItemIcon } from "./ItemIcon";
import { HudIcon, SkillIcon, SpecialIcon } from "./gameIcons";
import { SEED_CATALOGUE, hydrateHarvestedItem } from "../engine/PlantSystem";
import { MEISTER_VORTEIL } from "./meisterschaft";
import { genetikDeckel } from "./genetik";
import { Medaille, Sterne, ErbgutIcon } from "./MeisterMedaille";
import { STUFE_LOOK } from "./meisterLook";

const HOLZ = "#3b2516";
const KATALOG = new Map(SEED_CATALOGUE.map((s) => [s.id, s]));
const prozent = (anteil) => `${Math.round(anteil * 100)} %`;

/** Was die neue Stufe bringt, als Satz mit Bild. */
function aufstiegVorteil(stufe, sterne, name) {
    if (stufe >= 5 && sterne > 0) return { Icon: HudIcon.star, text: "Noch ein Stern für deinen Meister-Rang." };
    // Jede Medaille gibt außerdem 4 Stufen je Anlage frei (core/genetik.js)
    const anlagen = `Anlagen jetzt bis Stufe ${genetikDeckel(stufe)}.`;
    switch (stufe) {
        case 1: return { Icon: ErbgutIcon, text: "Erste Medaille: Ab jetzt verbesserst du mit Erbgut ihre Anlagen, bis Stufe 4." };
        case 2: return { Icon: HudIcon.ruler, text: `Frisch gepflanzt trägt ${name} etwas größere Früchte. ${anlagen}` };
        case 3: return { Icon: SkillIcon.gruener_daumen, text: `${name} reift ${prozent(MEISTER_VORTEIL.wuchsGold)} schneller. ${anlagen}` };
        case 4: return { Icon: SpecialIcon.golden, text: `${prozent(MEISTER_VORTEIL.veredelnPlatin)} Chance auf Golden oder Rainbow. ${anlagen}` };
        default: return { Icon: HudIcon.star, text: `Höchste Medaille: ${anlagen} Ab jetzt sammelst du Sterne.` };
    }
}

/**
 * @param {{ seedId, stufe, stufeName, sterne }} aufstieg der wichtigste Aufstieg dieser Ernte
 * @param {number} weitere wie viele Sorten mit derselben Ernte außerdem aufgestiegen sind
 * @param {number} rang Meister-Rang nach der Ernte
 */
export default function MeisterAufstieg({ aufstieg, weitere = 0, rang, onOeffnen }) {
    const art = KATALOG.get(aufstieg?.seedId);
    if (!art) return null;
    const stufe = Math.max(1, Math.min(5, Number(aufstieg.stufe) || 1));
    const sterne = Number(aufstieg.sterne) || 0;
    const look = STUFE_LOOK[stufe];
    const { Icon, text } = aufstiegVorteil(stufe, sterne, art.name);
    const frucht = hydrateHarvestedItem({ seedId: art.id, name: art.name, singleUse: art.singleUse, emoji: art.emoji });
    const titel = stufe >= 5 && sterne > 0 ? `Stern ${sterne}` : look.name;
    return (
        <button
            type="button"
            onClick={onOeffnen}
            title="Im Logbuch ansehen"
            className="flex max-w-[min(92vw,520px)] items-center gap-3 border-[4px] px-4 py-3 text-left"
            style={{ borderColor: HOLZ, background: "#fffaf0", boxShadow: `0 6px 0 0 ${HOLZ}, inset 0 0 0 4px ${look.m}` }}
        >
            <Medaille stufe={stufe} px={4} />
            <span className="min-w-0">
                <span className="flex items-center gap-2">
                    <SpecialItemIcon item={frucht} className="h-7 w-7" emojiClassName="text-xl" />
                    <span className="text-lg font-bold leading-tight text-[#3b2516]">
                        {art.name}: <span style={{ color: look.text }}>{titel}!</span>
                    </span>
                    {sterne > 0 && <Sterne anzahl={sterne} px={2} />}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-sm text-[#3b2516]"><Icon size={16} /> {text}</span>
                <span className="mt-0.5 block text-xs text-[#6e4426]">
                    Meister-Rang <b className="tabular-nums">{rang}</b>
                    {weitere > 0 && <> · und {weitere} weitere Sorte{weitere > 1 ? "n" : ""} aufgestiegen</>}
                </span>
            </span>
        </button>
    );
}
