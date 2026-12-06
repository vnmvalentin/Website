// ui/fenster/DorfFenster.jsx
// Dorf-Ausbau (Backend world/dorf.js): ein Gebäude, das alle zusammen bauen. Jeder gibt
// Gold und Früchte der verlangten Sorte; eine Stufe ist fertig, wenn beides voll ist.
// Jede Stufe hilft allen ein Stück, alle 5 Stufen kommt etwas Neues dazu. Die
// Spendertafel zeigt, wer am meisten gegeben hat.
//
// Geöffnet mit E am Gebäude im Dorf (GameContainer, type "dorf").
import React, { useCallback, useEffect, useRef, useState } from "react";
import { StandFenster, KaufKnopf, NebenKnopfHolz } from "../laden/Marktstand";
import { formatGold } from "../gardenTokens";
import { HudIcon } from "../gameIcons";
import { KATALOG_NACH_ID } from "../../engine/gameConstants";
import { getPlantVisuals } from "../../engine/PlantSystem";
import { versionedAsset } from "../../engine/assetVersion";
import { zeichneDorf, DORF_BILD } from "../../engine/dorfBild";
import { leseGoldBetrag } from "../goldBetrag";

const HOLZ = "#3b2516";

/** Das Gebäude in seiner Stufe, mit drehenden Flügeln und wehenden Fahnen. */
function DorfBild({ gebaeude, stufe, fortschritt, breite = 300, hoehe = 230 }) {
    const ref = useRef(null);
    useEffect(() => {
        const c = ref.current;
        const masse = DORF_BILD[gebaeude];
        if (!c || !masse) return undefined;
        const ctx = c.getContext("2d");
        const cache = new Map();
        const k = Math.min(breite / masse.w, hoehe / masse.h);
        let lauf = 0;
        const male = () => {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, c.width, c.height);
            ctx.imageSmoothingEnabled = false;
            // unten mittig: der Fußpunkt sitzt an der Unterkante der Fläche
            ctx.translate(breite / 2, hoehe - 6);
            ctx.scale(k, k);
            zeichneDorf(ctx, gebaeude, 0, 0, stufe, fortschritt, performance.now() / 1000, 0, cache);
            lauf = requestAnimationFrame(male);
        };
        male();
        return () => cancelAnimationFrame(lauf);
    }, [gebaeude, stufe, fortschritt, breite, hoehe]);
    return (
        <canvas ref={ref} width={breite} height={hoehe}
            style={{ width: breite, height: hoehe, imageRendering: "pixelated" }} />
    );
}

/** Balken aus Holz und Farbe (wie Fortschritt im Marktstand), Farbe je Zutat. */
function Balken({ wert, ziel, farbe, duenn = false }) {
    const anteil = ziel > 0 ? Math.max(0, Math.min(1, wert / ziel)) : 0;
    return (
        <div className={`${duenn ? "h-2.5" : "h-3.5"} w-full border-2`} style={{ borderColor: HOLZ, background: "#c9b48a" }}>
            <div className="h-full" style={{ width: `${anteil * 100}%`, background: farbe, boxShadow: "inset 0 2px 0 0 rgba(255,255,255,0.35)" }} />
        </div>
    );
}

/** Helle Karte im Holzrahmen — trägt je eine Sache (Wirkung, Gold, Frucht). */
function Karte({ children, className = "" }) {
    return (
        <div className={`border-[3px] p-3 ${className}`} style={{ borderColor: HOLZ, background: "#fffaf0", boxShadow: `0 3px 0 0 ${HOLZ}` }}>
            {children}
        </div>
    );
}

/** Kleine Überschrift in einer Karte. */
function Schild({ children }) {
    return <div className="text-[11px] font-bold uppercase tracking-wider text-[#6e4426]">{children}</div>;
}

/** Grüne Zeile „… ist voll“. */
function Voll({ children }) {
    return <div className="text-xs font-bold text-[#2f6b2f]">✓ {children}</div>;
}

/** Nachfrage vor dem Geben, in der Karte selbst statt als eigenes Fenster. */
function Nachfrage({ frage, hinweis, laeuft, onJa, onNein }) {
    return (
        <div className="space-y-1.5">
            <div className="text-sm">{frage}</div>
            {hinweis && <div className="text-xs text-[#6e4426]">{hinweis}</div>}
            <div className="flex flex-wrap gap-2">
                <NebenKnopfHolz onClick={onNein} disabled={laeuft}>Abbrechen</NebenKnopfHolz>
                <KaufKnopf disabled={laeuft} onClick={onJa}>Ja, geben</KaufKnopf>
            </div>
        </div>
    );
}

/** Betrags-Knopf: oben der Anteil, darunter wie viel Gold das ist. */
function BetragKnopf({ oben, unten, onClick, disabled }) {
    return (
        <button type="button" onClick={onClick} disabled={disabled}
            className="flex min-w-[64px] flex-1 flex-col items-center border-2 px-1.5 py-1 leading-tight text-[#3b2516] hover:bg-[#fff0a0] active:translate-y-0.5 disabled:opacity-50"
            style={{ borderColor: HOLZ, background: "#ffe066", boxShadow: `0 2px 0 0 ${HOLZ}` }}>
            <span className="text-xs font-bold">{oben}</span>
            {unten && <span className="text-[11px] tabular-nums">{unten}</span>}
        </button>
    );
}

function fruchtBild(seedId) {
    const sorte = KATALOG_NACH_ID.get(seedId);
    if (!sorte) return null;
    return getPlantVisuals(seedId, sorte.singleUse !== false)?.harvestImage || null;
}

function datumText(ms) {
    const d = new Date(Number(ms) || 0);
    return d.toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });
}

/**
 * @param {object} p
 * @param {"muehle"|"gewaechshaus"|"markthalle"|"leuchtturm"} p.gebaeude
 * @param {(pfad: string) => Promise<any>} p.apiCall
 * @param {number} p.gold  eigenes Gold
 * @param {Array} p.harvestedItems  Rucksack (Früchte)
 * @param {{stufe:number, fortschritt:number}|null} p.stand  Kurzstand aus der Welt: ändert er
 *        sich (jemand anderes hat gespendet), lädt das Fenster neu
 * @param {(menge: {gold?:number, anzahl?:number}) => Promise<any>} p.onSpenden
 */
export default function DorfFenster({ gebaeude, apiCall, gold = 0, harvestedItems = [], stand = null, onSpenden, onClose }) {
    const [ansicht, setAnsicht] = useState(null);
    const [fehler, setFehler] = useState("");
    /** Was gerade zum Bestätigen ansteht: { gold } oder { anzahl } oder null. */
    const [nachfrage, setNachfrage] = useState(null);
    const [laeuft, setLaeuft] = useState(false);

    const laden = useCallback(() => {
        apiCall(`/dorf/${gebaeude}`)
            .then((d) => { setAnsicht(d); setFehler(""); })
            .catch((e) => setFehler(e?.message || "Konnte das Gebäude nicht laden."));
    }, [apiCall, gebaeude]);
    // Neu laden, wenn sich der Stand in der Welt ändert (Spende von jemand anderem)
    useEffect(() => { laden(); }, [laden, stand?.stufe, stand?.fortschritt]);

    const ziel = ansicht?.ziel;
    const goldFehlt = ziel ? Math.max(0, ziel.gold - ansicht.gold) : 0;
    const ernteFehlt = ziel ? Math.max(0, ziel.ernte - ansicht.ernte) : 0;
    const sorte = ziel ? KATALOG_NACH_ID.get(ziel.sorte) : null;
    const imRucksack = ziel ? harvestedItems.filter((it) => it?.seedId === ziel.sorte).length : 0;
    const fruechteGeben = Math.min(imRucksack, ernteFehlt);
    const eigenGold = Math.max(0, Math.floor(Number(gold) || 0));
    // Anteile des EIGENEN Golds statt Anteile dessen, was fehlt (Wunsch 04.12.: „man will ja
    // nicht alles an Gold reinhauen“ — vorher blieb bei großen Stufen nur „Mein ganzes Gold“).
    // Was die Stufe übersteigt, deckt „Auffüllen“ ab; gleiche Beträge nur einmal.
    const goldStufen = [];
    for (const [text, anteil] of [["1 %", 0.01], ["10 %", 0.1], ["50 %", 0.5]]) {
        const menge = Math.floor(eigenGold * anteil);
        if (menge >= 1 && menge < goldFehlt && !goldStufen.some((x) => x.menge === menge)) goldStufen.push({ text, menge });
    }
    if (goldFehlt >= 1 && eigenGold >= goldFehlt) goldStufen.push({ text: "Auffüllen", menge: goldFehlt });
    // Eigener Betrag, getippt wie die Anzeige: „50 Mrd“, „2,5 T“ … — das Feld klappt erst auf
    // Wunsch auf (Wunsch 04.12.: Fenster wirkte beim ersten Mal überladen)
    const [betragOffen, setBetragOffen] = useState(false);
    const [eingabe, setEingabe] = useState("");
    const eingabeBetrag = leseGoldBetrag(eingabe);
    const eingabeHinweis = !eingabe.trim() ? null
        : !eingabeBetrag ? "So nicht lesbar, z. B. 50 Mrd oder 2,5 T."
            : eingabeBetrag > eigenGold ? "So viel Gold hast du nicht."
                : eingabeBetrag > goldFehlt ? `Es fehlen nur noch ${formatGold(goldFehlt)}, mehr wird nicht genommen.`
                    : null;
    const eingabeMenge = eingabeBetrag && eingabeBetrag <= eigenGold ? Math.min(eingabeBetrag, goldFehlt) : 0;

    // Nachfrage zurücknehmen, wenn sich das Ziel ändert
    useEffect(() => { setNachfrage(null); }, [ansicht?.stufe, goldFehlt, ernteFehlt]);

    const geben = async (menge) => {
        setLaeuft(true);
        try {
            const data = await onSpenden?.(menge);
            if (data?.dorf) setAnsicht(data.dorf);
            else laden();
            if (data && menge.gold) { setEingabe(""); setBetragOffen(false); }
        } finally {
            setLaeuft(false);
            setNachfrage(null);
        }
    };

    const stufe = Number(ansicht?.stufe) || 0;
    const bild = ziel ? fruchtBild(ziel.sorte) : null;
    const sortenName = sorte?.name || ziel?.sorte || "";

    return (
        <StandFenster markise={false} inhaltHintergrund="#f3e3c3"
            titel={ansicht ? `${ansicht.name} · Stufe ${stufe}` : "Dorf"}
            untertitel="Alle auf dem Server bauen gemeinsam daran."
            onClose={onClose}
            breite="max-w-3xl"
        >
            {!ansicht ? (
                <p className="px-1 py-6 text-center text-sm text-[#6e4426]">{fehler || "Lädt…"}</p>
            ) : (
                <div className="space-y-4 pt-1 text-[#3b2516]">
                    {/* Oben: das Gebäude und was es bringt */}
                    <div className="flex flex-col gap-3 sm:flex-row">
                        <div className="flex shrink-0 items-end justify-center border-[3px] bg-[#b9d98a]" style={{ borderColor: HOLZ, boxShadow: `0 3px 0 0 ${HOLZ}` }}>
                            <DorfBild gebaeude={gebaeude} stufe={stufe} fortschritt={stand?.fortschritt || 0} breite={250} hoehe={200} />
                        </div>
                        <Karte className="min-w-0 flex-1 space-y-3">
                            <div>
                                <Schild>Wirkt jetzt</Schild>
                                <div className="text-lg font-bold leading-snug">{ansicht.vorteil || "Noch nichts, ab Stufe 1"}</div>
                                <div className="text-xs text-[#6e4426]">Jede Stufe: {ansicht.jeStufe}</div>
                            </div>
                            <MitbauKasten gebaeude={gebaeude} mitbau={ansicht.mitbau} />
                            <Meilensteine liste={ansicht.freischaltungen} />
                        </Karte>
                    </div>

                    {/* Mitte: was für die nächste Stufe fehlt — die eigentliche Aufgabe */}
                    <section className="space-y-2">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                            <h3 className="text-base font-bold">Für Stufe {stufe + 1}</h3>
                            <span className="text-xs text-[#6e4426]">Fertig, sobald beides voll ist</span>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {/* Gold */}
                            <Karte className="flex flex-col gap-2">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-2 text-sm font-bold">
                                        <span className="flex h-8 w-8 items-center justify-center"><HudIcon.gold size={24} /></span>
                                        Gold
                                    </span>
                                    <span className="text-sm tabular-nums">{formatGold(ansicht.gold)} / {formatGold(ziel.gold)}</span>
                                </div>
                                <Balken wert={ansicht.gold} ziel={ziel.gold} farbe={goldFehlt > 0 ? "#e0a82a" : "#5faa45"} />
                                {goldFehlt <= 0 ? (
                                    <Voll>Gold ist voll</Voll>
                                ) : nachfrage?.gold ? (
                                    <Nachfrage laeuft={laeuft}
                                        frage={<span className="inline-flex flex-wrap items-center gap-1">Wirklich <b className="inline-flex items-center gap-1"><HudIcon.gold size={13} /> {formatGold(nachfrage.gold)}</b> geben?</span>}
                                        onJa={() => geben({ gold: nachfrage.gold })}
                                        onNein={() => setNachfrage(null)} />
                                ) : eigenGold < 1 ? (
                                    <div className="text-xs text-[#6e4426]">Du hast gerade kein Gold.</div>
                                ) : betragOffen ? (
                                    <div className="space-y-1">
                                        <div className="flex gap-1.5">
                                            <input type="text" inputMode="decimal" value={eingabe} autoFocus
                                                onChange={(e) => setEingabe(e.target.value)}
                                                onKeyDown={(e) => { if (e.key === "Enter" && eingabeMenge && !laeuft) setNachfrage({ gold: eingabeMenge }); }}
                                                placeholder="z. B. 50 Mrd"
                                                aria-label="Eigener Betrag in Gold"
                                                className="min-w-0 flex-1 border-2 bg-white px-2 py-1 text-sm text-[#3b2516] placeholder:text-[#8a6a4a]"
                                                style={{ borderColor: HOLZ }} />
                                            <KaufKnopf disabled={laeuft || !eingabeMenge} onClick={() => setNachfrage({ gold: eingabeMenge })}>Weiter</KaufKnopf>
                                            <NebenKnopfHolz onClick={() => { setBetragOffen(false); setEingabe(""); }}>Zurück</NebenKnopfHolz>
                                        </div>
                                        {eingabeHinweis && <div className="text-xs text-[#a33a2a]">{eingabeHinweis}</div>}
                                    </div>
                                ) : (
                                    <div className="space-y-1">
                                        <div className="text-xs text-[#6e4426]">Von deinem Gold geben:</div>
                                        <div className="flex flex-wrap gap-1.5">
                                            {goldStufen.map((s) => (
                                                <BetragKnopf key={s.text} oben={s.text} unten={formatGold(s.menge)} disabled={laeuft}
                                                    onClick={() => setNachfrage({ gold: s.menge })} />
                                            ))}
                                            <BetragKnopf oben="Eigener" unten="Betrag" disabled={laeuft} onClick={() => setBetragOffen(true)} />
                                        </div>
                                    </div>
                                )}
                            </Karte>

                            {/* Früchte */}
                            <Karte className="flex flex-col gap-2">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex min-w-0 items-center gap-2 text-sm font-bold">
                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center">
                                            {bild && <img src={versionedAsset(bild)} alt="" className="h-8 w-8 object-contain" style={{ imageRendering: "pixelated" }} />}
                                        </span>
                                        <span className="truncate">{sortenName}</span>
                                    </span>
                                    <span className="text-sm tabular-nums">{ansicht.ernte} / {ziel.ernte}</span>
                                </div>
                                <Balken wert={ansicht.ernte} ziel={ziel.ernte} farbe="#5faa45" />
                                {ernteFehlt <= 0 ? (
                                    <Voll>Früchte sind voll</Voll>
                                ) : nachfrage?.anzahl ? (
                                    <Nachfrage laeuft={laeuft}
                                        frage={<>Wirklich <b>{nachfrage.anzahl} {sortenName}</b> geben?</>}
                                        hinweis={imRucksack > nachfrage.anzahl ? "Die günstigsten gehen zuerst." : null}
                                        onJa={() => geben({ anzahl: nachfrage.anzahl })}
                                        onNein={() => setNachfrage(null)} />
                                ) : fruechteGeben > 0 ? (
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-xs">Im Rucksack: <b>{imRucksack}</b></span>
                                        <KaufKnopf disabled={laeuft} onClick={() => setNachfrage({ anzahl: fruechteGeben })}>
                                            {fruechteGeben} geben
                                        </KaufKnopf>
                                    </div>
                                ) : (
                                    <div className="text-xs text-[#6e4426]">Noch keine im Rucksack. Ernte {sortenName} und bring sie her.</div>
                                )}
                            </Karte>
                        </div>
                    </section>

                    {/* Unten: wer gegeben hat */}
                    <SpenderTafel ansicht={ansicht} />
                </div>
            )}
        </StandFenster>
    );
}

/**
 * Mitbauer (Backend core/dorfWirkung.js): der persönliche Vorteil eines Gebäudes wirkt
 * voll erst ab `mitbau.ab` gegebenem Wert, vorher zur Hälfte. Die Markthalle hat nur
 * Vorteile für alle (Samenladen) — dort zeigt das Fenster nichts dazu.
 */
const PERSOENLICH = new Set(["muehle", "gewaechshaus", "leuchtturm"]);

function MitbauKasten({ gebaeude, mitbau }) {
    if (!mitbau || !PERSOENLICH.has(gebaeude)) return null;
    if (mitbau.ist) {
        return (
            <div className="border-2 px-2 py-1 text-xs font-bold" style={{ borderColor: "#2f6b2f", background: "#e4f0cc", color: "#2f6b2f" }}>
                ✓ Du bist Mitbauer: wirkt für dich voll
            </div>
        );
    }
    const ab = Number(mitbau.ab) || 0;
    const gegeben = Math.max(0, Number(mitbau.gegeben) || 0);
    const halb = Math.round((Number(mitbau.anteilOhne) || 0.5) * 100);
    return (
        <div className="space-y-1 border-2 px-2 py-1.5 text-xs" style={{ borderColor: "#c9a96a", background: "#fff3d6" }}>
            <div className="flex items-baseline justify-between gap-2">
                <b>Für dich wirkt es zu {halb} %</b>
                <span className="shrink-0 tabular-nums text-[#6e4426]">{formatGold(gegeben)} / {formatGold(ab)}</span>
            </div>
            <Balken wert={gegeben} ziel={ab} farbe="#e0a82a" duenn />
            <div className="text-[#6e4426]">Ab {formatGold(ab)} gegeben (Gold und Früchte nach Wert) wirkt es für dich voll.</div>
        </div>
    );
}

/**
 * Freischaltungen alle 5 Stufen als Reihe kleiner Schilder; der Text steht nur für das
 * gewählte darunter (vorher vier Zeilen auf einmal). Gewählt ist anfangs das nächste offene.
 */
function Meilensteine({ liste }) {
    const naechstes = Math.max(0, liste.findIndex((f) => !f.aktiv));
    const startWahl = liste.every((f) => f.aktiv) ? liste.length - 1 : naechstes;
    const [wahl, setWahl] = useState(startWahl);
    // springt mit, wenn eine Freischaltung erreicht wird
    useEffect(() => { setWahl(startWahl); }, [startWahl]);
    const f = liste[wahl];
    if (!f) return null;
    return (
        <div className="space-y-1">
            <Schild>Alle 5 Stufen neu</Schild>
            <div className="flex gap-1.5">
                {liste.map((m, i) => (
                    <button key={m.ab} type="button" onClick={() => setWahl(i)} aria-pressed={i === wahl}
                        className="flex-1 border-2 px-1 py-0.5 text-[11px] font-bold tabular-nums"
                        style={{
                            borderColor: i === wahl ? HOLZ : "#c9a96a",
                            background: m.aktiv ? "#e4f0cc" : i === wahl ? "#fff3c4" : "#f3e3c3",
                            color: m.aktiv ? "#2f6b2f" : "#6e4426",
                        }}>
                        {m.aktiv ? "✓ " : ""}Stufe {m.ab}
                    </button>
                ))}
            </div>
            <div className="text-xs">
                <span className="text-[#6e4426]">{f.aktiv ? "Schon frei: " : `Ab Stufe ${f.ab}: `}</span>
                {f.text}
            </div>
        </div>
    );
}

/** Spendertafel: eine Liste zur Zeit (gesamt oder laufende Stufe), dazu der eigene Stand. */
function SpenderTafel({ ansicht }) {
    const [reiter, setReiter] = useState("gesamt");
    const liste = reiter === "gesamt" ? ansicht.topGesamt : ansicht.topStufe;
    const leer = reiter === "gesamt" ? "Noch hat niemand etwas gegeben." : "Für diese Stufe noch nichts.";
    const reiterKnopf = (key, text) => (
        <button type="button" onClick={() => setReiter(key)} aria-pressed={reiter === key}
            className={`border-b-2 px-1 pb-0.5 text-xs font-bold ${reiter === key ? "text-[#3b2516]" : "border-transparent text-[#8a6a4a] hover:text-[#3b2516]"}`}
            style={reiter === key ? { borderColor: HOLZ } : undefined}>
            {text}
        </button>
    );
    return (
        <section className="space-y-2 border-t-[3px] pt-3" style={{ borderColor: HOLZ }}>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <div className="flex items-baseline gap-3">
                    <h3 className="text-sm font-bold">Spendertafel</h3>
                    {reiterKnopf("gesamt", "Insgesamt")}
                    {reiterKnopf("stufe", "Diese Stufe")}
                </div>
                <span className="text-xs text-[#6e4426]">
                    Du: {ansicht.meins
                        ? <b className="text-[#3b2516]">{formatGold(ansicht.meins.gold)} Gold · {ansicht.meins.ernte} Früchte</b>
                        : "noch nichts gegeben"}
                </span>
            </div>
            {liste?.length ? (
                // spaltenweise füllen (1–3 links, 4–5 rechts), damit man von oben nach unten liest
                <ol className="grid gap-x-8 gap-y-0.5 text-xs sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-3">
                    {liste.map((s, i) => (
                        <li key={`${s.name}-${i}`} className="flex items-baseline justify-between gap-2">
                            <span className="truncate"><span className="tabular-nums text-[#6e4426]">{i + 1}.</span> <b>{s.name}</b></span>
                            <span className="shrink-0 tabular-nums text-[#6e4426]">
                                {s.gold > 0 && <>{formatGold(s.gold)} Gold</>}{s.gold > 0 && s.ernte > 0 && " · "}{s.ernte > 0 && <>{s.ernte} Früchte</>}
                            </span>
                        </li>
                    ))}
                </ol>
            ) : (
                <div className="text-xs text-[#6e4426]">{leer}</div>
            )}
            {ansicht.letzte && (
                <div className="text-xs text-[#6e4426]">
                    Stufe {ansicht.letzte.stufe} fertig am {datumText(ansicht.letzte.am)}
                    {ansicht.letzte.spender?.length ? <>, Dank an <b className="text-[#3b2516]">{ansicht.letzte.spender.join(", ")}</b></> : null}
                </div>
            )}
        </section>
    );
}
