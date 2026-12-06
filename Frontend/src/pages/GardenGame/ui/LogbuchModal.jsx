// ui/LogbuchModal.jsx
// Nachschlagewerk über alles, was man je geerntet hat.
//
// ── v2 (Neuzeichnung, Feedback 29.08.) ──────────────────────────────────────
// VORHER: eine Liste mit einer Zeile je Art — Name, Seltenheit, Zähler, alles
// als Text. Das Bild stand nur klein am Rand, kaum größer als ein Icon in
// einer Werkzeugleiste. Für ein SAMMEL-Logbuch (der ganze Witz ist "was habe
// ich schon, was fehlt noch") ist Text die falsche erste Ebene — man will das
// SEHEN, nicht lesen.
//
// JETZT: eine Galerie. Die Hauptansicht zeigt NUR das Bild jeder Art als
// Kachel (eingefärbt, wenn schon geerntet — grau/blass, wenn nicht), keine
// Zeile Text daneben. Ein Klick auf eine Kachel wechselt in die Detailansicht
// GENAU dieser Art: dort erst stehen Name, Seltenheit und die Sammelliste
// aller Ausprägungen (Größe 1/50, Golden, Rainbow, jeder Wetter-Effekt) —
// unverändert aus der letzten Fassung übernommen, das Konzept "jede
// Ausprägung als eigenes eingefärbtes Bild, grau wenn noch nicht erreicht"
// war schon richtig, es stand nur hinter zu viel Text auf der ersten Ebene.
//
// ── v3 (Meisterschaft, 4.12.2026, Fassung B „Meisterpfad“ vom Betreiber gewählt) ──
// Jede Sorte hat eine Medaille (core/meisterschaft.js, gespiegelt nach
// ui/meisterschaft.js). Die Übersicht färbt jede Kachel in der Farbe ihrer Medaille
// und zeigt unten einen Balken bis zur nächsten; darüber stehen Meister-Rang,
// Medaillen je Stufe und die Sorten, die als Nächstes aufsteigen. Die Seite einer
// Sorte zeigt den Meisterpfad: fünf Medaillen auf einem Weg, die Marke „du“, und
// unter jeder Medaille, was sie bringt. Darunter die Sammlung wie bisher.
// Unter dem Pfad stehen NUR Vorteile, die es schon gibt. Saatgut (ab Silber) und
// das Eintragen einer Linie (ab Diamant) kommen mit der Genetik dazu.
//
// Gefüllt wird das Logbuch beim Ernten (logbuchUebernehmen in
// GameContainer.jsx) aus den Stücken, die der SERVER zurückmeldet — nicht aus
// dem, was der Client sich denkt. Die Medaillen rechnet der Browser mit
// derselben Formel aus demselben Zähler nach: `meister` im Logbuch-Eintrag, der
// erst ab dem Start der Meisterschaft zählt (`anzahl` zählt alle Ernten).
import React, { useEffect, useMemo, useState } from 'react';
import { HudIcon, SkillIcon, SpecialIcon } from './gameIcons';
import { StandFenster } from './laden/Marktstand';
import { SpecialItemIcon } from './ItemIcon';
import { SEED_CATALOGUE, STATUS_EFFECT_LABELS, WEATHER_SELL_BOOST, hydrateHarvestedItem } from '../engine/PlantSystem';
import { RARITY_TEXT } from './gardenTokens';
import { RAR_FARBE } from './pergamentFarben';
import { istEntdeckt, elternStand, ELTERN_AUFDECKEN_AB } from './zuchtbuch';
import { groesseVon, formatGroesse, WINZLING_UNTER, RIESE_AB } from './groesse';
import { MEISTER_VORTEIL, meisterStand, meisterZaehler } from './meisterschaft';
import { GENETIK_ANLAGEN, GENETIK_MAX, GENETIK_JE_MEDAILLE, genetikDeckel, genetikErbgut, genetikNaechste } from './genetik';
import { Medaille, Stern, Sterne, ErbgutIcon } from './MeisterMedaille';
import { STUFE_LOOK, ANLAGE_LOOK, anlageWirkung } from './meisterLook';

const HOLZ = "#3b2516";
const NAME_NACH_ID = new Map(SEED_CATALOGUE.map((s) => [s.id, s.name]));
// Kreuzungen sind Extra-Seiten: sie zählen nicht zum Gesamtbonus (core/economy.js,
// logbuchAktualisieren) — die Zahl im Hinweistext muss dasselbe sagen.
const LADENSORTEN = SEED_CATALOGUE.filter((s) => !s.kreuzung).length;

const RARITY_REIHENFOLGE = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "MYTHIC"];

const zahl = (n) => Number(n).toLocaleString("de-DE");
const prozent = (anteil) => `${Math.round(anteil * 100)} %`;

/**
 * Alle Ausprägungen, die eine Art annehmen kann — die Liste ist für jede Frucht
 * dieselbe, deshalb steht sie hier einmal und nicht je Art im Logbuch.
 *
 * `treffer(eintrag)` beantwortet „schon gehabt?" aus dem Logbucheintrag:
 * Größen stehen dort als min/max, Sonderformen und Wetter in `effekte`.
 */
const GROESSEN_STUFEN = [
    {
        key: "size_min", label: "Winzling", zusatz: `unter Größe ${WINZLING_UNTER}`,
        treffer: (e) => e?.min === 1,
    },
    {
        key: "size_max", label: "Riese", zusatz: `ab Größe ${RIESE_AB}`,
        treffer: (e) => e?.max === 50,
    },
];

const SONDERFORMEN = [
    { key: "Golden", label: "Golden", zusatz: "2× Wert", special: "Golden" },
    { key: "Rainbow", label: "Rainbow", zusatz: "5× Wert", special: "Rainbow" },
];

const WETTER = ["wet", "frozen", "charged", "moonlit"].map((key) => ({
    key,
    label: STATUS_EFFECT_LABELS[key] || key,
    zusatz: `+${Math.round(((WEATHER_SELL_BOOST[key] || 1) - 1) * 100)} % Verkauf`,
    statusEffect: key,
}));

/** Wie viele der möglichen Ausprägungen dieser Art man schon hatte. */
const VARIANTEN_GESAMT = GROESSEN_STUFEN.length + SONDERFORMEN.length + WETTER.length;

function zaehleGefunden(eintrag) {
    if (!eintrag) return 0;
    const effekte = new Set(eintrag.effekte || []);
    return GROESSEN_STUFEN.filter((v) => v.treffer(eintrag)).length
        + SONDERFORMEN.filter((v) => effekte.has(v.key)).length
        + WETTER.filter((v) => effekte.has(v.key)).length;
}

/**
 * Was jede Medaille bringt (Index = Stufe). Nur, was es schon gibt — die Zahlen aus
 * MEISTER_VORTEIL, damit die Anzeige nicht von der Rechnung abweicht.
 */
const LOHN = [
    null,
    [{ Icon: HudIcon.star, text: "+1 Meister-Rang" }],
    [{ Icon: HudIcon.ruler, text: "größere Früchte" }],
    [{ Icon: SkillIcon.gruener_daumen, text: `${prozent(MEISTER_VORTEIL.wuchsGold)} schneller reif` }],
    [{ Icon: SpecialIcon.golden, text: `${prozent(MEISTER_VORTEIL.veredelnPlatin)} Golden oder Rainbow` }],
    [{ Icon: HudIcon.star, text: "danach Sterne" }],
].map((liste, stufe) => liste && [...liste, { Icon: ErbgutIcon, text: `Anlagen bis ${genetikDeckel(stufe)}` }]);

/** Eine Ausprägung als Kachel: eingefärbtes Bild der Frucht + Beschriftung. */
function VariantenKachel({ frucht, variante, gefunden }) {
    return (
        <div
            className={`relative flex flex-col items-center gap-1 px-1.5 py-2 border-[3px] text-center ${
                gefunden ? "border-[#3b2516] bg-[#fffaf0]" : "border-[#c9b48a] bg-[#e8d7a8]"
            }`}
        >
            <div className={gefunden ? "" : "opacity-25 grayscale"}>
                <SpecialItemIcon
                    item={frucht}
                    special={variante.special ?? null}
                    statusEffect={variante.statusEffect ?? null}
                    className="w-9 h-9"
                    emojiClassName="text-2xl"
                />
            </div>
            <span className={`text-[11px] font-medium leading-tight ${gefunden ? "text-[#3b2516]" : "text-[#8a7a5a]"}`}>
                {variante.label}
            </span>
            <span className={`text-[10px] leading-tight ${gefunden ? "text-[#6e4426]" : "text-[#a8967e]"}`}>
                {variante.zusatz}
            </span>
            {gefunden && (
                <HudIcon.check size={11} className="absolute top-1.5 right-1.5" />
            )}
        </div>
    );
}

function KleinesSchild({ children, ton = "#c99258" }) {
    return (
        <div className="mb-2 inline-block border-[3px] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#3b2516]" style={{ borderColor: HOLZ, background: ton }}>
            {children}
        </div>
    );
}

// ── Übersicht ────────────────────────────────────────────────────────────────

function RangSiegel({ rang }) {
    return (
        <div className="flex h-[68px] w-[68px] shrink-0 flex-col items-center justify-center border-[3px]"
            style={{ borderColor: HOLZ, background: "#ffe066", boxShadow: `0 4px 0 0 ${HOLZ}, inset 0 -5px 0 0 #e0a82a, inset 0 4px 0 0 #fff3a6` }}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7a5208]">Rang</span>
            <span className="text-[26px] leading-none tabular-nums text-[#3b2516]">{rang}</span>
        </div>
    );
}

/** Kopf der Übersicht: Meister-Rang, Medaillen je Stufe, Sorten kurz vor dem Aufstieg. */
function MeisterLeiste({ staende, fruechte, onOeffnen, erbgutBereit = [] }) {
    const rang = staende.reduce((s, x) => s + x.stand.rang, 0);
    const zaehler = [0, 0, 0, 0, 0, 0];
    for (const { stand } of staende) zaehler[stand.stufe]++;
    // „Bald fällig“: die drei Sorten, denen am wenigsten bis zur nächsten Medaille fehlt
    // (als Anteil, sonst stünden immer die schnellen Sorten vorn). Diamant zählt nicht —
    // Sterne kommen von selbst und sind kein Ziel, auf das man hinarbeitet.
    const bald = staende
        .filter(({ stand }) => stand.stufe < 5)
        .sort((a, b) => b.stand.anteil - a.stand.anteil)
        .slice(0, 3);
    return (
        <div className="mb-3 border-[3px]" style={{ borderColor: HOLZ, background: "#fffaf0", boxShadow: `0 4px 0 0 ${HOLZ}` }}>
            <div className="flex items-center gap-3 p-3">
                <RangSiegel rang={rang} />
                <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-[#3b2516]">Meister-Rang</div>
                    <div className="text-[11px] leading-snug text-[#6e4426]">
                        Jede Sorte sammelt beim Ernten Medaillen: Bronze, Silber, Gold, Platin, Diamant, danach Sterne.
                        Jede Medaille und jeder Stern zählt einen Punkt. Es zählen die Ernten ab dem Start der Meisterschaft.
                    </div>
                </div>
                <div className="hidden shrink-0 items-end gap-2.5 border-l-[3px] border-dashed border-[#d9c39a] pl-3 sm:flex">
                    {[1, 2, 3, 4, 5].map((s) => (
                        <div key={s} className="flex flex-col items-center gap-0.5" title={`${zaehler[s]}× ${STUFE_LOOK[s].name}`}>
                            <Medaille stufe={s} px={2} aus={!zaehler[s]} />
                            <span className="text-xs tabular-nums text-[#3b2516]">{zaehler[s]}</span>
                        </div>
                    ))}
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t-[3px] border-dashed border-[#d9c39a] px-3 py-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#6e4426]">Bald fällig</span>
                {bald.length === 0 ? (
                    <span className="text-[11px] text-[#6e4426]">Ernte eine Sorte, dann steht hier, wie weit sie bis Bronze hat.</span>
                ) : bald.map(({ art, stand }) => (
                    <button key={art.id} type="button" onClick={() => onOeffnen(art.id)}
                        title={`${art.name}: noch ${zahl(stand.erntenBis)} Ernten bis ${stand.naechsteName}`}
                        className="flex items-center gap-1.5 border-2 bg-[#f3e3c3] py-0.5 pl-1 pr-2 hover:bg-[#fff3c4]" style={{ borderColor: HOLZ }}>
                        <SpecialItemIcon item={fruechte[art.id]} className="h-6 w-6" emojiClassName="text-base" />
                        <Medaille stufe={stand.stufe + 1} px={1} scheibe />
                        <span className="text-[11px] text-[#3b2516]">noch <b className="tabular-nums">{zahl(stand.erntenBis)}</b></span>
                    </button>
                ))}
            </div>
            {/* Sorten, bei denen das Erbgut schon für eine Anlage reicht — sonst merkt man es erst auf ihrer Seite */}
            {erbgutBereit.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-t-[3px] border-dashed border-[#d9c39a] px-3 py-2">
                    <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#2f6b2c]">
                        <ErbgutIcon size={14} /> Erbgut reicht
                    </span>
                    {erbgutBereit.slice(0, 4).map(({ art, erbgut }) => (
                        <button key={art.id} type="button" onClick={() => onOeffnen(art.id)}
                            title={`${art.name}: ${zahl(erbgut)} Erbgut, genug für eine Anlage`}
                            className="flex items-center gap-1.5 border-2 bg-[#e4f2d6] py-0.5 pl-1 pr-2 hover:bg-[#f2fbe8]" style={{ borderColor: HOLZ }}>
                            <SpecialItemIcon item={fruechte[art.id]} className="h-6 w-6" emojiClassName="text-base" />
                            <span className="text-[11px] tabular-nums text-[#3b2516]">{zahl(erbgut)}</span>
                        </button>
                    ))}
                    {erbgutBereit.length > 4 && <span className="text-[11px] text-[#6e4426]">und {erbgutBereit.length - 4} weitere</span>}
                </div>
            )}
        </div>
    );
}

/**
 * Bild-Kachel der Hauptansicht: Bild, Medaille oben links, Balken bis zur nächsten
 * Medaille unten. Name und Seltenheit stehen erst in der Detailansicht (Feedback:
 * "Hauptliste soll nur das Fruchtbild zeigen").
 */
function ArtKachel({ art, frucht, eintrag, stand, onOeffnen, verborgen = false, erbgutBereit = false }) {
    const gefunden = zaehleGefunden(eintrag);
    const komplett = gefunden === VARIANTEN_GESAMT;
    const look = STUFE_LOOK[stand.stufe];
    const naechste = STUFE_LOOK[Math.min(5, stand.stufe + 1)];
    const titel = verborgen
        ? "Unentdeckte Kreuzung"
        : eintrag
            ? `${art.name} — ${stand.stufeName || "noch keine Medaille"}, noch ${zahl(stand.erntenBis)} Ernten bis ${stand.naechsteName}`
            : `${art.name} — noch nie geerntet`;
    return (
        <button
            type="button"
            onClick={onOeffnen}
            title={titel}
            className="relative aspect-square flex items-center justify-center border-[3px] transition-transform hover:-translate-y-0.5"
            style={{
                borderColor: eintrag ? HOLZ : "#c9b48a",
                background: eintrag ? look.flaeche : "#e8d7a8",
                boxShadow: stand.stufe ? `inset 0 0 0 3px ${look.rand}` : "none",
            }}
        >
            {/* Unentdeckte Kreuzung (ui/zuchtbuch.js): nur der schwarze Umriss. */}
            <span className={verborgen ? "brightness-0 opacity-50" : eintrag ? "" : "opacity-25 grayscale"}>
                <SpecialItemIcon item={frucht} className="w-11 h-11" emojiClassName="text-2xl" />
            </span>
            {verborgen && <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-[#3b2516]">?</span>}
            {stand.stufe > 0 && <span className="absolute left-1 top-1"><Medaille stufe={stand.stufe} px={2} scheibe /></span>}
            {stand.sterne > 0 && <span className="absolute right-1 top-1"><Sterne anzahl={stand.sterne} px={1} /></span>}
            {komplett && stand.sterne === 0 && <HudIcon.gold size={12} className="absolute top-1 right-1" />}
            {erbgutBereit && <span className="absolute bottom-[11px] right-1" title="Erbgut reicht für eine Anlage"><ErbgutIcon size={14} /></span>}
            <span className="absolute left-1.5 h-1.5 w-1.5" style={{ bottom: eintrag ? 9 : 4, background: RAR_FARBE[art.rarity] || RAR_FARBE.COMMON }} />
            {art.kreuzung && (
                <span className="absolute left-3.5 text-[11px] font-bold leading-none text-[#2f6b2c]" style={{ bottom: eintrag ? 7 : 2 }} title="Kreuzung">×</span>
            )}
            {eintrag && (
                <span className="absolute inset-x-0 bottom-0 h-[7px] border-t-2" style={{ borderColor: HOLZ, background: "#e3cfa8" }}>
                    <span className="block h-full" style={{ width: `${stand.anteil * 100}%`, background: stand.stufe >= 5 ? "#ffd84a" : naechste.m }} />
                </span>
            )}
        </button>
    );
}

// ── Seite einer Sorte ────────────────────────────────────────────────────────

/** Kopf: großes Bild, Name, Seltenheit, Medaille und Balken bis zur nächsten. */
function SortenKopf({ art, frucht, eintrag, stand, verborgen, logbuch }) {
    const look = STUFE_LOOK[stand.stufe];
    const naechste = STUFE_LOOK[Math.min(5, stand.stufe + 1)];
    const gefunden = zaehleGefunden(eintrag);
    return (
        <div className="mb-3 flex items-center gap-3 border-[3px] p-3" style={{ borderColor: HOLZ, background: "#fffaf0", boxShadow: `0 4px 0 0 ${HOLZ}` }}>
            <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center border-[3px]"
                style={{ borderColor: HOLZ, background: eintrag ? look.flaeche : "#e8d7a8", boxShadow: stand.stufe ? `inset 0 0 0 3px ${look.rand}` : "none" }}>
                <span className={verborgen ? "brightness-0 opacity-50" : eintrag ? "" : "opacity-25 grayscale"}>
                    <SpecialItemIcon item={frucht} className="h-14 w-14" emojiClassName="text-4xl" />
                </span>
            </span>
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2">
                    <span className="truncate text-lg font-bold leading-tight text-[#3b2516]">{verborgen ? "???" : art.name}</span>
                    <span className={`text-[10px] font-bold ${RARITY_TEXT[art.rarity] || RARITY_TEXT.COMMON}`}>{art.rarity}</span>
                    {gefunden === VARIANTEN_GESAMT && (
                        <span className="flex items-center gap-1 text-[11px] font-medium text-[#a87414]"><HudIcon.gold size={13} /> komplett</span>
                    )}
                </div>
                {!verborgen && (
                    <>
                        <div className="mb-1.5 text-xs text-[#6e4426]">
                            <b style={{ color: look.text }}>{stand.stufeName || "Noch keine Medaille"}</b>
                            {stand.sterne > 0 && <> · {stand.sterne} Stern{stand.sterne > 1 ? "e" : ""}</>}
                            {" · "}
                            {eintrag ? (
                                <>
                                    <span className="tabular-nums">{zahl(stand.ernten)}</span> Meister-Ernten
                                    {(eintrag.anzahl || 0) > stand.ernten && <> · insgesamt <span className="tabular-nums">{zahl(eintrag.anzahl)}</span>× geerntet</>}
                                </>
                            ) : "noch nie geerntet"}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <div className="h-3.5 min-w-[120px] flex-1 border-2" style={{ borderColor: HOLZ, background: "#e3cfa8" }}>
                                <div className="h-full" style={{ width: `${stand.anteil * 100}%`, background: stand.stufe >= 5 ? "#ffd84a" : naechste.m, boxShadow: "inset 0 2px 0 0 rgba(255,255,255,0.45)" }} />
                            </div>
                            <span className="shrink-0 text-[11px] text-[#6e4426]">
                                noch <b className="tabular-nums text-[#3b2516]">{zahl(stand.erntenBis)}</b> Ernten bis{" "}
                                <b style={{ color: stand.stufe >= 5 ? HOLZ : naechste.text }}>{stand.naechsteName}</b>
                            </span>
                        </div>
                    </>
                )}
                {/* Kreuzung (core/kreuzung.js): entdeckt → volles Rezept. Unentdeckt →
                    je Elternteil Name (wenn oft genug geerntet) oder ein Hinweis — siehe
                    ui/zuchtbuch.js (Zuchtbuch, 04.11.). */}
                {art.kreuzung && Array.isArray(art.eltern) && !verborgen && (
                    <div className="mt-1 text-[11px] text-[#2f6b2c]">
                        Kreuzung aus {art.eltern.map((id) => NAME_NACH_ID.get(id) || id).join(" × ")} — pflanze beide direkt nebeneinander und ernte.
                    </div>
                )}
                {art.kreuzung && verborgen && (
                    <div className="mt-1.5 space-y-0.5 text-[11px]">
                        <div className="text-[#2f6b2c]">Unentdeckte Kreuzung aus zwei Sorten:</div>
                        {elternStand(art, logbuch).map((e, i) => (
                            <div key={i} className="text-[#3b2516]">
                                {e.aufgedeckt ? <span className="font-semibold text-[#3b2516]">{e.name}</span> : <span className="text-[#6e4426]">{e.hinweis}</span>}
                            </div>
                        ))}
                        <div className="text-[#6e4426]">
                            Eine Elternsorte zeigt sich, wenn du sie {ELTERN_AUFDECKEN_AB}× geerntet hast. Pflanze beide nebeneinander und ernte — mit etwas Glück entsteht die Kreuzung.
                        </div>
                    </div>
                )}
            </div>
            {stand.stufe > 0 && <div className="hidden shrink-0 pl-1 sm:block"><Medaille stufe={stand.stufe} px={4} title={stand.stufeName} /></div>}
        </div>
    );
}

/**
 * Meisterpfad: fünf Medaillen auf einem Weg, die Marke „du“, darunter je Stufe die
 * Erntezahl und was sie bringt. Die Stationen sitzen in der Mitte von fünf gleichen
 * Spalten (10 %, 30 % … 90 %), damit Weg und Beschriftung ohne Messen übereinstimmen.
 */
function Meisterpfad({ frucht, stand }) {
    const mitte = (s) => 10 + (s - 1) * 20;
    const pos = stand.stufe >= 5 ? 90 : stand.stufe === 0 ? 10 * stand.anteil : mitte(stand.stufe) + 20 * stand.anteil;
    return (
        // pt-16: Platz für die Überschrift UND die „du“-Marke darunter — sonst deckt die Marke am Anfang des Wegs die Überschrift zu
        <div className="relative mb-4 border-[3px] px-2 pb-3 pt-16" style={{ borderColor: HOLZ, background: "#dcebc8", boxShadow: `0 4px 0 0 ${HOLZ}` }}>
            <div className="absolute left-3 top-2 text-[11px] font-bold uppercase tracking-wider text-[#2f6b2c]">Meisterpfad</div>
            <div className="relative h-14">
                {/* Weg aus Erde, darauf der schon gelaufene Teil als Wiese */}
                <div className="absolute top-1/2 h-4 -translate-y-1/2 border-[3px]" style={{ left: 0, right: "10%", borderColor: HOLZ, background: "repeating-linear-gradient(90deg, #c9a46a 0 10px, #b8925a 10px 12px)" }} />
                {pos > 0 && (
                    <div className="absolute top-1/2 h-4 -translate-y-1/2 border-y-[3px] border-l-[3px]" style={{ left: 0, width: `${pos}%`, borderColor: HOLZ, background: "repeating-linear-gradient(90deg, #5faa45 0 10px, #4f9a3c 10px 12px)" }} />
                )}
                {[1, 2, 3, 4, 5].map((s) => (
                    <div key={s} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${mitte(s)}%` }}>
                        <div className="border-[3px] p-1" style={{ borderColor: HOLZ, background: stand.stufe >= s ? STUFE_LOOK[s].flaeche : "#efe3c6", boxShadow: `0 3px 0 0 ${HOLZ}` }}>
                            <Medaille stufe={s} px={2} aus={stand.stufe < s} title={STUFE_LOOK[s].name} />
                        </div>
                    </div>
                ))}
                {/* Am Wegrand nicht über den Rahmen hinaus */}
                <div className="absolute -top-8 -translate-x-1/2" style={{ left: `clamp(1.75rem, ${pos}%, calc(100% - 1.75rem))` }}>
                    <div className="flex items-center gap-1 border-2 bg-[#fffaf0] px-1.5 py-0.5 text-[11px] font-bold text-[#3b2516]" style={{ borderColor: HOLZ }}>
                        <SpecialItemIcon item={frucht} className="h-5 w-5" emojiClassName="text-sm" /> du
                    </div>
                    <div className="mx-auto h-0 w-0 border-x-[6px] border-t-[7px] border-x-transparent" style={{ borderTopColor: HOLZ }} />
                </div>
            </div>
            <div className="mt-3 grid grid-cols-5 gap-1.5 sm:gap-2">
                {[1, 2, 3, 4, 5].map((s) => {
                    const an = stand.stufe >= s;
                    return (
                        <div key={s} className="min-w-0 text-center">
                            <div className="text-xs font-bold" style={{ color: an ? STUFE_LOOK[s].text : "#6e4426" }}>{STUFE_LOOK[s].name}</div>
                            <div className="mb-1 text-[11px] tabular-nums text-[#6e4426]">ab {zahl(stand.schwellen[s - 1])}</div>
                            <div className="flex flex-col items-center gap-1">
                                {LOHN[s].map(({ Icon, text }) => (
                                    <span key={text} className={`flex max-w-full items-center gap-1 border-2 px-1.5 py-0.5 text-[11px] leading-tight ${an ? "bg-[#fffaf0] text-[#3b2516]" : "bg-[#efe3c6] text-[#8a7a5a]"}`} style={{ borderColor: an ? HOLZ : "#c9b48a" }}>
                                        <span className={`shrink-0 ${an ? "" : "opacity-40 grayscale"}`}><Icon size={14} /></span>{text}
                                    </span>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
            <div className="mt-3 flex items-center gap-2 border-t-2 border-dashed border-[#a8c890] pt-2 text-[11px] text-[#2f4a24]">
                <Stern px={2} aus={stand.stufe < 5} />
                Nach Diamant gibt es alle {zahl(stand.sternJe)} Ernten einen Stern, ohne Ende. Jede Medaille und jeder Stern zählt zum Meister-Rang.
            </div>
        </div>
    );
}

/** Detailansicht EINER Art — Kopf, Meisterpfad, dann die Sammelliste. */
// ── Anlagen (Genetik, core/genetik.js); Bild und Wirkungstext in meisterLook.js ──

/**
 * 20 Kästchen: erreicht (Farbe der Anlage), frei bis zum Deckel der Medaille (hell),
 * gesperrt (schraffiert). Nach je 4 eine Lücke, weil jede Medaille 4 Stufen freigibt.
 */
function StufenKaestchen({ stufe, deckel, farbe }) {
    return (
        <div className="flex min-w-0 flex-1 items-center gap-[3px]" aria-hidden>
            {Array.from({ length: GENETIK_MAX }, (_, i) => {
                const erreicht = i < stufe;
                const frei = i < deckel;
                return (
                    <span
                        key={i}
                        className={`h-3.5 min-w-0 flex-1 border-2 ${i % GENETIK_JE_MEDAILLE === 0 && i > 0 ? "ml-1" : ""}`}
                        style={{
                            borderColor: frei ? HOLZ : "#c9b48a",
                            background: erreicht ? farbe
                                : frei ? "#fffaf0"
                                    : "repeating-linear-gradient(135deg, #e3d3ae 0 2px, #d6c49e 2px 4px)",
                            boxShadow: erreicht ? "inset 0 2px 0 0 rgba(255,255,255,0.4)" : "none",
                        }}
                    />
                );
            })}
        </div>
    );
}

/**
 * Anlagen einer Sorte: Erbgut oben rechts, je Anlage Kästchen, Wirkung und Knopf.
 * Gekauft wird über den Server (onVerbessern → Aktion „anlageVerbessern“); bis die
 * Antwort da ist, sind die Knöpfe gesperrt, damit ein Doppelklick nicht zweimal zahlt.
 */
function AnlagenFeld({ art, stand, genetikEintrag, onVerbessern }) {
    const [laeuft, setLaeuft] = useState(null);
    const erbgut = genetikErbgut(art, stand.ernten, genetikEintrag);
    const deckel = genetikDeckel(stand.stufe);
    const naechsteMedaille = STUFE_LOOK[Math.min(5, stand.stufe + 1)];
    const verbessern = async (anlage) => {
        if (laeuft || !onVerbessern) return;
        setLaeuft(anlage);
        try { await onVerbessern(art.id, anlage); } finally { setLaeuft(null); }
    };
    return (
        <div className="relative mb-4 border-[3px] px-3 pb-2 pt-2" style={{ borderColor: HOLZ, background: "#eef5e4", boxShadow: `0 4px 0 0 ${HOLZ}` }}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#2f6b2c]">Anlagen</span>
                <span className="min-w-0 flex-1 text-[11px] leading-snug text-[#2f4a24]">
                    Jede Frucht bringt beim Einsammeln Erbgut mit. Damit verbesserst du alle Pflanzen dieser Sorte auf deinem Hof, auch neue aus dem Laden.{" "}
                    {art.singleUse === false
                        ? "Jede Stufe wirkt ab der nächsten Frucht, auch an Stauden, die schon stehen."
                        : "Ertrag und Wetterliebe wirken sofort, Wuchs und Größe ab der nächsten Pflanzung."}
                </span>
                <span className="flex shrink-0 items-center gap-1.5 border-2 bg-[#fffaf0] px-2 py-0.5" style={{ borderColor: HOLZ }} title="Erbgut dieser Sorte">
                    <ErbgutIcon size={18} />
                    <b className="tabular-nums text-sm text-[#3b2516]">{zahl(erbgut)}</b>
                    <span className="text-[11px] text-[#6e4426]">Erbgut</span>
                </span>
            </div>
            <div className="mt-1.5">
                {GENETIK_ANLAGEN.map((a) => {
                    const look = ANLAGE_LOOK[a.id];
                    const n = genetikNaechste(genetikEintrag, a.id, stand.stufe, erbgut);
                    return (
                        <div key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t-2 border-dashed border-[#c8ddb4] py-2 first:border-t-0">
                            <div className="flex w-full items-center gap-2 sm:w-[210px]">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center border-2" style={{ borderColor: HOLZ, background: "#fffaf0" }}>
                                    <look.Icon size={20} />
                                </span>
                                <span className="min-w-0">
                                    <span className="block text-sm font-bold leading-tight text-[#3b2516]">
                                        {a.name} <span className="text-xs font-normal tabular-nums text-[#6e4426]">{n.stufe}/{GENETIK_MAX}</span>
                                    </span>
                                    <span className="block text-[11px] leading-tight text-[#4a5a3a]">{anlageWirkung(a.id, n.stufe, { medaille: stand.stufe, eintrag: genetikEintrag, staude: art.singleUse === false })}</span>
                                </span>
                            </div>
                            <StufenKaestchen stufe={n.stufe} deckel={deckel} farbe={look.farbe} />
                            <div className="flex w-[118px] shrink-0 justify-end">
                                {n.grund === "max" ? (
                                    <span className="border-2 bg-[#fff3c4] px-2 py-1 text-xs font-bold text-[#7a5208]" style={{ borderColor: HOLZ }}>ganz oben</span>
                                ) : n.grund === "medaille" ? (
                                    <span className="flex items-center gap-1 border-2 bg-[#efe3c6] px-2 py-1 text-xs text-[#6e4426]" style={{ borderColor: "#c9b48a" }}
                                        title={`Mit der Medaille ${naechsteMedaille.name} geht es bis Stufe ${genetikDeckel(stand.stufe + 1)}.`}>
                                        <Medaille stufe={stand.stufe + 1} px={1} scheibe /> ab {naechsteMedaille.name}
                                    </span>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={n.grund === "erbgut" || laeuft !== null}
                                        onClick={() => verbessern(a.id)}
                                        title={n.grund === "erbgut" ? `Noch ${zahl(n.preis - erbgut)} Erbgut` : `Stufe ${n.stufe + 1} für ${zahl(n.preis)} Erbgut`}
                                        className="flex items-center gap-1.5 border-2 px-2 py-1 text-xs font-bold text-[#3b2516] enabled:hover:-translate-y-0.5 enabled:active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
                                        style={{ borderColor: HOLZ, background: n.grund === "erbgut" ? "#efe3c6" : "#ffd84a", boxShadow: n.grund === "erbgut" ? "none" : `0 3px 0 0 ${HOLZ}` }}
                                    >
                                        +1 <ErbgutIcon size={14} /> <span className="tabular-nums">{zahl(n.preis)}</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
            <div className="border-t-2 border-dashed border-[#c8ddb4] pt-1.5 text-[11px] text-[#2f4a24]">
                {stand.stufe === 0
                    ? `Ab Bronze kannst du Erbgut einsetzen, jede Anlage bis Stufe ${genetikDeckel(1)}.`
                    : stand.stufe < 5
                        ? `Mit ${deckel} Stufen je Anlage ist bei ${STUFE_LOOK[stand.stufe].name} Schluss. ${naechsteMedaille.name} gibt bis Stufe ${genetikDeckel(stand.stufe + 1)} frei.`
                        : "Diamant: Jede Anlage geht bis ganz oben."}
            </div>
        </div>
    );
}

function ArtDetail({ art, frucht, eintrag, stand, onZurueck, verborgen = false, logbuch, genetikEintrag, onAnlageVerbessern }) {
    const effekte = new Set(eintrag?.effekte || []);
    const gefunden = zaehleGefunden(eintrag);

    return (
        <div>
            <button
                type="button"
                onClick={onZurueck}
                className="flex items-center gap-1 text-xs text-[#6e4426] hover:text-black transition-colors mb-3"
            >
                <HudIcon.back size={14} /> Zur Übersicht
            </button>

            <SortenKopf art={art} frucht={frucht} eintrag={eintrag} stand={stand} verborgen={verborgen} logbuch={logbuch} />

            {/* Unentdeckt: kein Pfad und keine Ausprägungs-Kacheln — die zeigten das echte Bild. */}
            {!verborgen && (
                <>
                    <Meisterpfad frucht={frucht} stand={stand} />

                    <AnlagenFeld art={art} stand={stand} genetikEintrag={genetikEintrag} onVerbessern={onAnlageVerbessern} />

                    <KleinesSchild>Sammlung · {gefunden} von {VARIANTEN_GESAMT}</KleinesSchild>
                    <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                        {GROESSEN_STUFEN.map((variante) => (
                            <VariantenKachel key={variante.key} frucht={frucht} variante={variante} gefunden={variante.treffer(eintrag)} />
                        ))}
                        {SONDERFORMEN.map((variante) => (
                            <VariantenKachel key={variante.key} frucht={frucht} variante={variante} gefunden={effekte.has(variante.key)} />
                        ))}
                        {WETTER.map((variante) => (
                            <VariantenKachel key={variante.key} frucht={frucht} variante={variante} gefunden={effekte.has(variante.key)} />
                        ))}
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 px-1 text-[11px] text-[#6e4426] tabular-nums">
                        <HudIcon.ruler size={11} />
                        {eintrag
                            ? `Deine Spanne: ${formatGroesse(Number.isFinite(eintrag.gMin) ? eintrag.gMin : groesseVon({ size: eintrag.min }))} – ${formatGroesse(Number.isFinite(eintrag.gMax) ? eintrag.gMax : groesseVon({ size: eintrag.max }))}`
                            : "Noch keine Größe erfasst"}
                    </div>
                </>
            )}
        </div>
    );
}

const SORTIERUNGEN = [
    { key: "seltenheit", label: "Seltenheit" },
    { key: "fortschritt", label: "Medaillen" },
];

export default function LogbuchModal({ logbuch, zuchtbuch, inventory, onClose, onBack, startSorte = null, genetik = {}, onAnlageVerbessern }) {
    const verborgen = (art) => !istEntdeckt(art, { zuchtbuch, logbuch, inventory });
    const [nurGefunden, setNurGefunden] = useState(false);
    const [suche, setSuche] = useState("");
    const [sortierung, setSortierung] = useState("seltenheit");
    const [offen, setOffen] = useState(startSorte); // seedId der Art in der Detailansicht
    // Banner einer neuen Medaille angeklickt, während das Logbuch schon offen ist
    useEffect(() => { if (startSorte) setOffen(startSorte); }, [startSorte]);

    // Das Bild der Frucht ist dasselbe, das auch im Rucksack steht — einmal je Art
    // abgeleitet und nicht bei jedem Tastendruck im Suchfeld neu.
    const fruechte = useMemo(() => {
        const map = {};
        for (const art of SEED_CATALOGUE) {
            map[art.id] = hydrateHarvestedItem({
                seedId: art.id, name: art.name, singleUse: art.singleUse, emoji: art.emoji,
            });
        }
        return map;
    }, []);

    // Medaille jeder Art aus ihren Meister-Ernten — dieselbe Rechnung wie auf dem Server.
    const staende = useMemo(() => SEED_CATALOGUE.map((art) => ({
        art,
        eintrag: logbuch?.[art.id] || null,
        stand: meisterStand(art, meisterZaehler(logbuch?.[art.id])),
    })), [logbuch]);

    // Sorten, deren Erbgut gerade für irgendeine Anlage reicht (meistes Erbgut zuerst)
    const erbgutBereit = useMemo(() => staende
        .filter(({ art, eintrag, stand }) => eintrag && !verborgen(art) && stand.stufe > 0)
        .map((x) => ({ ...x, erbgut: genetikErbgut(x.art, x.stand.ernten, genetik?.[x.art.id]) }))
        .filter(({ art, stand, erbgut }) => GENETIK_ANLAGEN.some((a) => genetikNaechste(genetik?.[art.id], a.id, stand.stufe, erbgut).grund === null))
        .sort((a, b) => b.erbgut - a.erbgut),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- verborgen hängt an zuchtbuch/logbuch/inventory
    [staende, genetik, zuchtbuch, inventory]);
    const bereitIds = useMemo(() => new Set(erbgutBereit.map((x) => x.art.id)), [erbgutBereit]);

    const arten = useMemo(() => {
        const suchbegriff = suche.trim().toLowerCase();
        const rar = (a) => RARITY_REIHENFOLGE.indexOf(a.art.rarity);
        return staende
            .filter(({ art, eintrag }) => {
                if (nurGefunden && !eintrag) return false;
                if (!suchbegriff) return true;
                // Unentdeckte Kreuzungen heißen auch für die Suche „???" — sonst
                // verriete das Suchfeld den Namen.
                const name = verborgen(art) ? "???" : String(art.name || art.id);
                return name.toLowerCase().includes(suchbegriff);
            })
            .sort((a, b) => {
                if (sortierung === "fortschritt") {
                    const r = b.stand.rang - a.stand.rang || b.stand.anteil - a.stand.anteil;
                    if (r !== 0) return r;
                }
                const ra = rar(a) - rar(b);
                if (ra !== 0) return ra;
                return String(a.art.name).localeCompare(String(b.art.name), "de");
            });
    }, [staende, nurGefunden, suche, sortierung, zuchtbuch, inventory]);

    const gesamtBekannt = staende.filter((x) => x.eintrag).length;
    const offeneArt = offen ? staende.find((x) => x.art.id === offen) : null;

    return (
        <StandFenster
            titel="Logbuch"
            untertitel={offeneArt ? (verborgen(offeneArt.art) ? "Unentdeckte Kreuzung" : offeneArt.art.name) : `${gesamtBekannt} von ${SEED_CATALOGUE.length} Arten geerntet`}
            markise={false}
            breite="max-w-3xl"
            bild="/garden-assets/icons/hud/logbuch_pixel.png"
            onClose={onClose}
            onBack={onBack}
            inhaltHintergrund="repeating-linear-gradient(0deg, #f3e3c3 0 23px, #e3cfa8 23px 24px)"
        >
            {offeneArt ? (
                <ArtDetail
                    art={offeneArt.art}
                    frucht={fruechte[offeneArt.art.id]}
                    eintrag={offeneArt.eintrag}
                    stand={offeneArt.stand}
                    onZurueck={() => setOffen(null)}
                    verborgen={verborgen(offeneArt.art)}
                    logbuch={logbuch}
                    genetikEintrag={genetik?.[offeneArt.art.id]}
                    onAnlageVerbessern={onAnlageVerbessern}
                />
            ) : (
                <>
                    <MeisterLeiste
                        staende={staende.filter((x) => x.eintrag)}
                        fruechte={fruechte}
                        onOeffnen={setOffen}
                        erbgutBereit={erbgutBereit}
                    />
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                        <div className="relative min-w-[160px] flex-1">
                            <HudIcon.search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                                value={suche}
                                onChange={(e) => setSuche(e.target.value)}
                                placeholder="Art suchen"
                                className="w-full border-[3px] border-[#3b2516] bg-[#fffaf0] py-2 pl-8 pr-3 text-sm text-[#3b2516] placeholder:text-[#a8967e] focus:bg-white focus:outline-none"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => setNurGefunden((v) => !v)}
                            className={`shrink-0 px-3 py-2 border-[3px] text-xs font-medium transition-colors ${
                                nurGefunden
                                    ? "border-[#3b2516] bg-[#ffe066] text-[#3b2516]"
                                    : "border-[#3b2516] bg-[#fffaf0] text-[#6e4426] hover:bg-[#fff3c4]"
                            }`}
                        >
                            Nur geerntete
                        </button>
                        <div className="flex shrink-0" role="group" aria-label="Sortieren">
                            {SORTIERUNGEN.map((s, i) => (
                                <button
                                    key={s.key}
                                    type="button"
                                    aria-pressed={sortierung === s.key}
                                    onClick={() => setSortierung(s.key)}
                                    className={`px-3 py-2 border-[3px] text-xs font-medium transition-colors ${i ? "-ml-[3px]" : ""} ${
                                        sortierung === s.key
                                            ? "border-[#3b2516] bg-[#ffe066] text-[#3b2516]"
                                            : "border-[#3b2516] bg-[#fffaf0] text-[#6e4426] hover:bg-[#fff3c4]"
                                    }`}
                                >
                                    {s.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {arten.length === 0 ? (
                        <p className="py-8 text-center text-sm font-bold text-[#6e4426]">Nichts gefunden.</p>
                    ) : (
                        <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5">
                            {arten.map(({ art, eintrag, stand }) => (
                                <ArtKachel
                                    key={art.id}
                                    art={art}
                                    frucht={fruechte[art.id]}
                                    eintrag={eintrag}
                                    stand={stand}
                                    onOeffnen={() => setOffen(art.id)}
                                    verborgen={verborgen(art)}
                                    erbgutBereit={bereitIds.has(art.id)}
                                />
                            ))}
                        </div>
                    )}
                    <p className="text-[10px] text-[#8a7a5a] leading-relaxed mt-3">
                        Eingetragen wird beim Ernten, und jede Ernte bringt die Sorte ihrer nächsten Medaille näher.
                        Schnelle Sorten brauchen dafür mehr Ernten, langsame und seltene weniger. Klick auf eine Frucht zeigt ihren
                        Meisterpfad und ihre Ausprägungen — einen Winzling und einen Riesen, die Sonderformen Golden und
                        Rainbow, und jeden Wetter-Effekt. Eine Art mit allen {VARIANTEN_GESAMT}{" "}
                        Ausprägungen zahlt einmalig Gold aus — sind alle {LADENSORTEN} Ladensorten
                        komplett, kommt obendrauf ein großer Gesamtbonus. Kreuzungen sind Extra-Seiten:
                        sie entstehen, wenn zwei passende Sorten direkt nebeneinander stehen.
                    </p>
                </>
            )}
        </StandFenster>
    );
}
