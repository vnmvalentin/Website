// ui/fenster/DenkmalFenster.jsx
// Hof-Denkmal (Backend core/denkmal.js): eine Statue der Lieblingsfrucht, die man mit
// Gold immer weiter ausbaut. Das Fenster zeigt das Denkmal jetzt und nach der nächsten
// Stufe, baut die nächste Stufe (mit Nachfrage), wechselt die Frucht und schickt den
// Spieler zum Aufstellen auf den Hof. Als Gast nur ansehen.
//
// Geöffnet über das Profil (ProfilFenster) oder mit E am aufgestellten Denkmal.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { StandFenster, KaufKnopf, NebenKnopfHolz } from "../laden/Marktstand";
import { formatGold } from "../gardenTokens";
import { HudIcon } from "../gameIcons";
import { SEED_CATALOGUE } from "../../engine/PlantSystem";
import { versionedAsset } from "../../engine/assetVersion";
import { zeichneDenkmal, denkmalFruchtPfad, DENKMAL_BILD_W, DENKMAL_BILD_H } from "../../engine/denkmalBild";
import { DENKMAL_MATERIALIEN, denkmalPreis, denkmalMaterialIndex, denkmalNaechstesMaterialAb, denkmalVorschlag } from "../denkmal";

const HOLZ = "#3b2516";
const NAME = new Map(SEED_CATALOGUE.map((s) => [s.id, s.name]));

function materialName(stufe) {
    const i = denkmalMaterialIndex(stufe);
    return i < 0 ? "–" : DENKMAL_MATERIALIEN[i].name;
}

/** Das Denkmal in einer Stufe als kleines Bild, mit Funkeln. */
function DenkmalBild({ stufe, frucht, massstab = 1, beschriftung }) {
    const ref = useRef(null);
    useEffect(() => {
        const c = ref.current;
        if (!c || !frucht) return undefined;
        const ctx = c.getContext("2d");
        const cache = new Map();
        const img = new Image();
        let bild = null;
        let lauf = 0;
        img.onload = () => { bild = img; cache.clear(); };
        img.src = versionedAsset(denkmalFruchtPfad(frucht));
        const male = () => {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, c.width, c.height);
            ctx.imageSmoothingEnabled = false;
            ctx.scale(massstab, massstab);
            zeichneDenkmal(ctx, DENKMAL_BILD_W / 2, DENKMAL_BILD_H - 8, stufe, frucht, bild, performance.now() / 1000, cache);
            lauf = requestAnimationFrame(male);
        };
        male();
        return () => cancelAnimationFrame(lauf);
    }, [stufe, frucht, massstab]);
    return (
        <figure className="flex flex-col items-center">
            <canvas ref={ref} width={DENKMAL_BILD_W * massstab} height={DENKMAL_BILD_H * massstab}
                style={{ width: DENKMAL_BILD_W * massstab, height: DENKMAL_BILD_H * massstab, imageRendering: "pixelated" }} />
            {beschriftung && <figcaption className="-mt-1 text-xs font-bold text-[#6e4426]">{beschriftung}</figcaption>}
        </figure>
    );
}

/**
 * @param {object} p
 * @param {{stufe:number, frucht:string|null, ausgegeben?:number}} p.denkmal
 * @param {boolean} [p.gast]  fremdes Denkmal, nur ansehen
 */
export default function DenkmalFenster({
    denkmal, gast = false, besitzer = "", gold = 0, logbuch = {}, aufgestellt = false,
    onBauen, onFrucht, onAufstellen, onClose,
}) {
    const stufe = Math.max(0, Math.floor(Number(denkmal?.stufe) || 0));
    const frucht = denkmal?.frucht || denkmalVorschlag(logbuch);
    const preis = denkmalPreis(stufe + 1);
    const reicht = gold >= preis;
    const [nachfragen, setNachfragen] = useState(false);
    const [laeuft, setLaeuft] = useState(false);
    const [fruchtWahl, setFruchtWahl] = useState(false);

    // Nachfrage zurücknehmen, sobald sich die Stufe ändert (gebaut) oder das Gold nicht mehr reicht
    useEffect(() => { setNachfragen(false); }, [stufe, reicht]);

    const fruechte = useMemo(
        () => SEED_CATALOGUE.filter((s) => logbuch?.[s.id]).map((s) => s.id),
        [logbuch],
    );
    const naechstesMaterial = denkmalNaechstesMaterialAb(Math.max(1, stufe));

    if (gast) {
        return (
            <StandFenster markise={false} inhaltHintergrund="#f3e3c3" titel={`Denkmal von ${besitzer}`} onClose={onClose} breite="max-w-md">
                <div className="flex flex-col items-center gap-2">
                    <DenkmalBild stufe={stufe} frucht={frucht} massstab={1.5} />
                    <p className="text-center text-sm text-[#3b2516]">
                        <b>Stufe {stufe}</b> aus {materialName(stufe)}, mit {NAME.get(frucht) || "einer Frucht"} obendrauf.
                    </p>
                </div>
            </StandFenster>
        );
    }

    const bauen = async () => {
        if (!nachfragen) { setNachfragen(true); return; }
        setLaeuft(true);
        try {
            await onBauen?.();
        } finally {
            setLaeuft(false);
            setNachfragen(false);
        }
    };

    return (
        <StandFenster markise={false} inhaltHintergrund="#f3e3c3"
            titel="Hof-Denkmal"
            untertitel="Deine Lieblingsfrucht als Statue. Sie bringt nichts außer Ansehen, wird aber mit jeder Stufe größer."
            onClose={onClose}
            breite="max-w-2xl"
        >
            <div className="space-y-3">
                {!frucht ? (
                    <p className="px-1 py-6 text-center text-sm text-[#6e4426]">Ernte zuerst eine Frucht. Sie kommt dann auf dein Denkmal.</p>
                ) : (
                    <>
                        <div className="flex flex-wrap items-end justify-center gap-4 border-[3px] bg-[#e8f0d8] px-3 pt-2" style={{ borderColor: HOLZ }}>
                            {stufe > 0 && <DenkmalBild stufe={stufe} frucht={frucht} beschriftung={`Jetzt: Stufe ${stufe}, ${materialName(stufe)}`} />}
                            <DenkmalBild stufe={stufe + 1} frucht={frucht}
                                beschriftung={stufe > 0 ? `Danach: Stufe ${stufe + 1}, ${materialName(stufe + 1)}` : `Stufe 1, ${materialName(1)}`} />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                            <div className="text-xs text-[#3b2516]">
                                {stufe > 0
                                    ? <>Bisher verbaut: <b className="tabular-nums">{formatGold(denkmal?.ausgegeben || 0)}</b> Gold</>
                                    : "Noch nicht gebaut."}
                                {naechstesMaterial && (
                                    <div className="text-[#6e4426]">
                                        Ab Stufe {naechstesMaterial}: {DENKMAL_MATERIALIEN[denkmalMaterialIndex(naechstesMaterial)].name}
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                {nachfragen && !laeuft && (
                                    <NebenKnopfHolz onClick={() => setNachfragen(false)}>Abbrechen</NebenKnopfHolz>
                                )}
                                <KaufKnopf disabled={!reicht || laeuft} onClick={bauen}
                                    title={reicht ? undefined : `Dir fehlen noch ${formatGold(preis - gold)} Gold.`}>
                                    <span className="inline-flex items-center gap-1">
                                        {nachfragen ? "Wirklich bauen für" : `Stufe ${stufe + 1} bauen:`}
                                        <HudIcon.gold size={13} /> {formatGold(preis)}
                                    </span>
                                </KaufKnopf>
                            </div>
                        </div>

                        {stufe > 0 && (
                            <div className="flex items-center justify-between gap-3 border-t-[3px] px-1 pt-3" style={{ borderColor: HOLZ }}>
                                <span className="text-xs text-[#3b2516]">
                                    {aufgestellt ? "Steht auf deinem Hof. Besucher sehen es." : "Steht noch nicht auf deinem Hof."}
                                </span>
                                <KaufKnopf onClick={onAufstellen}>
                                    <span className="inline-flex items-center gap-1"><HudIcon.reposition size={13} /> {aufgestellt ? "Umstellen" : "Aufstellen"}</span>
                                </KaufKnopf>
                            </div>
                        )}

                        <div className="border-t-[3px] px-1 pt-2" style={{ borderColor: HOLZ }}>
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-[#3b2516]">Frucht: {NAME.get(frucht) || frucht}</span>
                                <NebenKnopfHolz onClick={() => setFruchtWahl((w) => !w)}>{fruchtWahl ? "Fertig" : "Ändern"}</NebenKnopfHolz>
                            </div>
                            {fruchtWahl && (
                                <div className="mt-2 grid max-h-48 grid-cols-6 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-8">
                                    {fruechte.map((id) => (
                                        <button key={id} type="button" title={NAME.get(id)}
                                            onClick={() => onFrucht?.(id)}
                                            className={`flex aspect-square items-center justify-center border-[3px] ${id === frucht ? "bg-[#ffe066]" : "bg-[#fffaf0] hover:bg-[#fff3c4]"}`}
                                            style={{ borderColor: HOLZ }}>
                                            <img src={versionedAsset(denkmalFruchtPfad(id))} alt={NAME.get(id)} className="h-9 w-9 object-contain" style={{ imageRendering: "pixelated" }} />
                                        </button>
                                    ))}
                                </div>
                            )}
                            <p className="mt-1 text-[11px] text-[#6e4426]">Jede Sorte, die du schon geerntet hast. Wechseln kostet nichts.</p>
                        </div>
                    </>
                )}
            </div>
        </StandFenster>
    );
}
