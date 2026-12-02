// ui/fenster/AquariumFenster.jsx
// Aquarium im Haus (21.11.2026): Fische aus dem Rucksack ins Becken setzen und wieder
// herausnehmen. Im Becken schwimmen sie wirklich (ui/HausInnen.jsx malt sie in den Raum),
// kosten keinen Rucksackplatz und sind für Besucher zu sehen. Umgesetzt wird auf dem Server
// (Backend core/angeln.js aquariumRein / aquariumRaus) — hier wird nur gezeigt und gemeldet.
import React from "react";
import { StandFenster, Regal, WarenKachel, NebenKnopfHolz } from "../laden/Marktstand";
import { FISCH_INFO, AQUARIUM_MAX, fischBild, fischTitel, fischMerkmale } from "../fische";

const cm = (f) => `${String(f.cm).replace(".", ",")} cm`;

function FischKachel({ fisch, knopf, onKlick, gesperrt, titel }) {
    return (
        <WarenKachel
            raritaet={fisch.rarity}
            bild={<img src={fischBild(fisch.fischId, fisch.variante)} alt="" className="h-14 w-auto" style={{ imageRendering: "pixelated" }} />}
            name={fischTitel(fisch)}
            zeile={[cm(fisch), fischMerkmale(fisch)].filter(Boolean).join(" · ")}
            preis={fisch.wert}
            aktionen={onKlick ? <NebenKnopfHolz onClick={onKlick} disabled={gesperrt} title={titel}>{knopf}</NebenKnopfHolz> : undefined}
        />
    );
}

export default function AquariumFenster({ fische = [], aquarium = [], rucksackFrei = 0, busy = false, onRein, onRaus, onClose }) {
    const becken = Array.isArray(aquarium) ? aquarium : [];
    // Der Stiefel schwimmt nicht — er steht gar nicht erst zur Wahl
    const imRucksack = (Array.isArray(fische) ? fische : []).filter((f) => !FISCH_INFO[f.fischId]?.kram);
    const voll = becken.length >= AQUARIUM_MAX;
    return (
        <StandFenster
            titel="Aquarium"
            untertitel={`${becken.length} von ${AQUARIUM_MAX} Fischen schwimmen im Becken — Besucher sehen sie in deinem Haus`}
            farbe="blau"
            bild="/garden-assets/icons/laden/aquarium.png"
            onClose={onClose}
        >
            {becken.length === 0 ? (
                <div className="mt-2 border-[3px] bg-[#f3e3c3] px-6 py-6 text-center text-sm font-bold text-[#3b2516]" style={{ borderColor: "#3b2516", boxShadow: "0 4px 0 0 #3b2516" }}>
                    Das Becken ist leer. Setz unten einen Fisch aus dem Rucksack hinein.
                </div>
            ) : (
                <Regal titel={`Im Aquarium · ${becken.length}/${AQUARIUM_MAX}`}>
                    {becken.map((f) => (
                        <FischKachel key={f.instanceId} fisch={f} knopf="Herausnehmen" gesperrt={busy || rucksackFrei <= 0}
                            titel={rucksackFrei <= 0 ? "Rucksack voll" : "Zurück in den Rucksack"}
                            onKlick={() => onRaus?.(f.instanceId)} />
                    ))}
                </Regal>
            )}
            {imRucksack.length === 0 ? (
                <div className="py-6 text-center text-sm font-bold text-[#f3e3c3]">Du hast keine Fische im Rucksack. Geangelt wird am Steg im Dorfteich.</div>
            ) : (
                <Regal titel={`Fische im Rucksack · ${imRucksack.length}`}>
                    {imRucksack.map((f) => (
                        <FischKachel key={f.instanceId} fisch={f} knopf="Ins Aquarium" gesperrt={busy || voll}
                            titel={voll ? `Das Aquarium ist voll (${AQUARIUM_MAX})` : "Ins Becken setzen"}
                            onKlick={() => onRein?.(f.instanceId)} />
                    ))}
                </Regal>
            )}
        </StandFenster>
    );
}

/** Aquarium eines Nachbarn: nur ansehen. */
export function FremdesAquariumFenster({ owner, fische = [], onClose }) {
    return (
        <StandFenster
            titel={`Aquarium von ${owner || "unbekannt"}`}
            untertitel={fische.length ? `${fische.length} ${fische.length === 1 ? "Fisch" : "Fische"} im Becken` : "Noch schwimmt hier nichts"}
            farbe="blau"
            bild="/garden-assets/icons/laden/aquarium.png"
            onClose={onClose}
        >
            {fische.length === 0 ? (
                <div className="py-10 text-center text-sm font-bold text-[#f3e3c3]">Dieses Aquarium ist noch leer.</div>
            ) : (
                <Regal titel="Im Aquarium">
                    {fische.map((f, i) => (
                        <WarenKachel
                            key={i}
                            raritaet={f.rarity}
                            bild={<img src={fischBild(f.fischId, f.variante)} alt="" className="h-14 w-auto" style={{ imageRendering: "pixelated" }} />}
                            name={fischTitel(f)}
                            zeile={[cm(f), f.pracht ? "Prachtexemplar" : null].filter(Boolean).join(" · ")}
                        />
                    ))}
                </Regal>
            )}
        </StandFenster>
    );
}
