// ui/fenster/GoennerFenster.jsx
// Gönner-Bestellung (Backend world/goenner.js): 15 Minuten Wetter für alle auf dem
// Server bestellen. Jedes Wetter hat seinen Grundpreis (seit 04.12. im Verhältnis seines
// Zusatzerlöses: Regen 250 Mio … Mondschein 2 Mrd, GOENNER_GRUNDPREIS im Backend); jede
// Bestellung der Woche verdoppelt alle Preise, montags fangen sie von vorn an. Wer bestellt,
// steht im Weltchat aller Welten und auf dem Schild oben rechts.
//
// Geöffnet mit E an der Wettermaschine im Dorf (GameContainer, type "wettermaschine",
// Zeichnung engine/wettermaschineBild.js) oder über das Schild oben rechts, solange
// ein bestelltes Wetter läuft.
import React, { useCallback, useEffect, useState } from "react";
import { StandFenster, KaufKnopf, NebenKnopfHolz } from "../laden/Marktstand";
import { formatGold, weatherIcon } from "../gardenTokens";
import { HudIcon } from "../gameIcons";
import { STATUS_EFFECT_LABELS, WEATHER_SELL_BOOST } from "../../engine/PlantSystem";

const HOLZ = "#3b2516";

/** Bestellbar, in dieser Reihenfolge — Spiegel von GOENNER_WETTER im Backend. */
const WETTER = [
    { typ: "rain", name: "Regen", effekt: "wet" },
    { typ: "snow", name: "Schnee", effekt: "frozen" },
    { typ: "thunder", name: "Donner", effekt: "charged" },
    { typ: "moonlight", name: "Mondschein", effekt: "moonlit" },
];
const NAME = Object.fromEntries(WETTER.map((w) => [w.typ, w.name]));

function restText(bis) {
    const min = Math.max(1, Math.ceil(((Number(bis) || 0) - Date.now()) / 60000));
    return `noch ${min} Min.`;
}

function faktorText(f) {
    return `×${String(f).replace(".", ",")}`;
}

/**
 * @param {object} p
 * @param {(pfad: string) => Promise<any>} p.apiCall
 * @param {number} p.gold
 * @param {(typ: string) => Promise<any>} p.onBestellen  gibt die Serverantwort zurück oder null
 */
export default function GoennerFenster({ apiCall, gold = 0, onBestellen, onClose }) {
    const [stand, setStand] = useState(null);
    const [fehler, setFehler] = useState("");
    const [wahl, setWahl] = useState("rain");
    const [nachfragen, setNachfragen] = useState(false);
    const [laeuft, setLaeuft] = useState(false);

    const laden = useCallback(() => {
        apiCall("/goenner")
            .then((d) => { setStand(d); setFehler(""); })
            .catch((e) => setFehler(e?.message || "Konnte die Bestellungen nicht laden."));
    }, [apiCall]);
    useEffect(() => { laden(); }, [laden]);
    // Läuft gerade eins, nach Ablauf neu laden, damit der Knopf wieder frei wird.
    useEffect(() => {
        const bis = Number(stand?.laeuft?.bis) || 0;
        if (!bis) return undefined;
        const t = setTimeout(laden, Math.max(1000, bis - Date.now() + 1500));
        return () => clearTimeout(t);
    }, [stand?.laeuft?.bis, laden]);

    // Preise je Wetter vom Server; fehlt einer (alter Server), lieber gesperrt als falsch
    const preise = stand?.preise || {};
    const preis = Number(preise[wahl]) || 0;
    const reicht = preis > 0 && gold >= preis;
    const gesperrt = Boolean(stand?.laeuft);
    useEffect(() => { setNachfragen(false); }, [wahl, preis, gesperrt]);

    const bestellen = async () => {
        if (!nachfragen) { setNachfragen(true); return; }
        setLaeuft(true);
        try {
            const data = await onBestellen?.(wahl);
            if (data?.goenner) setStand(data.goenner);
            else laden();
        } finally {
            setLaeuft(false);
            setNachfragen(false);
        }
    };

    return (
        <StandFenster markise={false} inhaltHintergrund="#f3e3c3"
            titel="Wetter für alle bestellen"
            untertitel="15 Minuten Wetter für jeden auf dem Server. Alle sehen, wer es spendiert hat."
            onClose={onClose}
            breite="max-w-xl"
        >
            {!stand ? (
                <p className="px-1 py-6 text-center text-sm text-[#6e4426]">{fehler || "Lädt…"}</p>
            ) : (
                <div className="space-y-3">
                    {gesperrt && (
                        <div className="flex items-center gap-2 border-[3px] bg-[#dcecf5] px-3 py-2 text-sm text-[#3b2516]" style={{ borderColor: HOLZ }}>
                            {React.createElement(weatherIcon(stand.laeuft.typ), { size: 16, className: "shrink-0 text-sky-700" })}
                            <span>
                                Gerade läuft <b>{NAME[stand.laeuft.typ] || "Sonderwetter"}</b>
                                {stand.laeuft.von ? <> von <b>{stand.laeuft.von}</b></> : null}, {restText(stand.laeuft.bis)} Danach kannst du bestellen.
                            </span>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                        {WETTER.map((w) => {
                            const aktiv = w.typ === wahl;
                            const wPreis = Number(preise[w.typ]) || 0;
                            return (
                                <button key={w.typ} type="button" onClick={() => setWahl(w.typ)}
                                    aria-pressed={aktiv}
                                    className={`flex items-center gap-3 border-[3px] px-3 py-2 text-left ${aktiv ? "bg-[#ffe066]" : "bg-[#fffaf0] hover:bg-[#fff3c4]"}`}
                                    style={{ borderColor: HOLZ, boxShadow: aktiv ? `0 3px 0 0 ${HOLZ}` : undefined }}>
                                    {React.createElement(weatherIcon(w.typ), { size: 26, className: "shrink-0 text-sky-700" })}
                                    <span className="min-w-0">
                                        <span className="block text-sm font-bold text-[#3b2516]">{w.name}</span>
                                        <span className="block text-xs text-[#6e4426]">
                                            Früchte können „{STATUS_EFFECT_LABELS[w.effekt]}“ werden: {faktorText(WEATHER_SELL_BOOST[w.effekt])} beim Verkauf
                                        </span>
                                        <span className={`mt-0.5 flex items-center gap-1 text-xs font-bold tabular-nums ${wPreis && gold < wPreis ? "text-[#a33a2a]" : "text-[#3b2516]"}`}>
                                            <HudIcon.gold size={12} /> {wPreis ? formatGold(wPreis) : "–"}
                                        </span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                        <div className="text-xs text-[#3b2516]">
                            {stand.anzahlWoche > 0
                                ? <>Diese Woche schon <b>{stand.anzahlWoche}×</b> bestellt.</>
                                : <>Die erste Bestellung der Woche.</>}
                            {" "}Nach jeder Bestellung kostet jedes Wetter das Doppelte.
                            <div className="text-[#6e4426]">Jeden Montag fangen die Preise wieder von vorn an.</div>
                        </div>
                        <div className="flex items-center gap-2">
                            {nachfragen && !laeuft && (
                                <NebenKnopfHolz onClick={() => setNachfragen(false)}>Abbrechen</NebenKnopfHolz>
                            )}
                            <KaufKnopf disabled={!reicht || gesperrt || laeuft} onClick={bestellen}
                                title={gesperrt ? "Erst wenn das laufende Wetter vorbei ist."
                                    : reicht ? undefined : preis ? `Dir fehlen noch ${formatGold(preis - gold)} Gold.` : "Preis nicht geladen."}>
                                <span className="inline-flex items-center gap-1">
                                    {nachfragen ? "Wirklich bestellen für" : `${NAME[wahl]} bestellen:`}
                                    <HudIcon.gold size={13} /> {formatGold(preis)}
                                </span>
                            </KaufKnopf>
                        </div>
                    </div>

                    <div className="border-t-[3px] px-1 pt-2 text-xs text-[#3b2516]" style={{ borderColor: HOLZ }}>
                        <div className="mb-1 text-sm font-bold">Zuletzt spendiert</div>
                        {stand.zuletzt?.length ? (
                            <ul className="space-y-0.5">
                                {stand.zuletzt.map((z) => (
                                    <li key={`${z.von}-${z.at}`} className="flex items-center gap-2">
                                        {React.createElement(weatherIcon(z.typ), { size: 14, className: "shrink-0 text-sky-700" })}
                                        <b>{z.von}</b>
                                        <span>{NAME[z.typ] || "Wetter"}</span>
                                        <span className="ml-auto tabular-nums text-[#6e4426]">
                                            {new Date(z.at).toLocaleString("de-DE", { weekday: "short", hour: "2-digit", minute: "2-digit" })}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-[#6e4426]">Diese Woche noch niemand.</p>
                        )}
                        {stand.meine?.anzahl > 0 && (
                            <p className="mt-2 text-[#6e4426]">
                                Du hast bisher {stand.meine.anzahl}× bestellt, zusammen {formatGold(stand.meine.ausgegeben)} Gold.
                            </p>
                        )}
                        <p className="mt-2 text-[#6e4426]">Die Effekte gibt es nur, solange man spielt.</p>
                    </div>
                </div>
            )}
        </StandFenster>
    );
}
