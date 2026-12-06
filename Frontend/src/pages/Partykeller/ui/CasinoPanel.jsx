// ui/CasinoPanel.jsx — das Fenster an einem Spiel im Casino (Runde 59; Regeln: ../casino.js). Es steht rechts am Rand,
// damit man Kessel, Rad, Rennbahn oder Karten daneben weiter sieht. E (oder Esc) schließt es wieder — und jede
// Lauftaste auch (Runde 60, Nutzer: „das Prompt geht nicht weg, wenn ich woanders hingucken will“): wer loslaufen oder
// sich umsehen will, muss das Fenster nicht erst suchen und schließen. Am Blackjack-Tisch steht man damit auch auf.
//   roulette  Jeton wählen, auf Farbe, Hälften, Dutzende oder Zahlen setzen; Stand der Runde, letzte Zahlen
//   rad       auf eines der sechs Felder setzen (was es bringt, steht daneben)
//   rennen    auf EIN Pferd setzen (Quote je Runde; ein neuer Tipp ersetzt den alten)
//   bj        hinsetzen, setzen, Karte oder Stehen; die Hände mit ihren Werten
//   schalter  Tiere gegen Jetons; was man hat, aufsetzen oder absetzen
//   tresor    Zahlenfeld (nichts erklärt — Geheimnis)
import React, { useEffect, useMemo, useRef, useState } from "react";
import { BJ, BJ_TEXTE, JETON_FARBEN, PFERDE, PFERDE_NAMEN, RAD_ANZAHL, RAD_AUSZAHLUNG, RAD_FELDER, STUFEN, TIERE, TRIKOTS, feldName, handWert, karteName, rundenPhase, zahlFarbe } from "../casino.js";
import "./casino.css";

const TITEL = { roulette: "Roulette", rad: "Glücksrad", rennen: "Pferderennen", bj: "Blackjack", schalter: "Preisschalter", tresor: "Tresor" };
const FARBE_SYMBOL = ["♠", "♥", "♦", "♣"];
const LAUFTASTEN = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"]);

/**
 * @param {{ spiel: string, casino: object | null, du: number | null, leute: { id: number, name: string }[], jetzt: () => number,
 *   schulter: number, onAktion: (daten: object) => Promise<object | null>, onSchulter: (nr: number) => void, onZu: () => void,
 *   touch?: boolean }} props
 *   casino: Stand vom Server (view.casino und pk:casino); jetzt(): Serverzeit; schulter: Tier, das man gerade trägt;
 *   touch: Bedienung mit dem Finger (der Schließen-Knopf nennt dann keine Tasten)
 */
export default function CasinoPanel({ spiel, casino, du, leute, jetzt, schulter, onAktion, onSchulter, onZu, touch = false }) {
  const [stufe, setStufe] = useState(5);
  const [, setTick] = useState(0);
  const [eingabe, setEingabe] = useState("");
  const [tresorText, setTresorText] = useState("");
  const [arbeitet, setArbeitet] = useState(false);
  // (für den Tastengriff unten: immer das aktuelle Spiel und die aktuelle Sende-Funktion, ohne ihn neu einzuhängen)
  const spielRef = useRef(spiel);
  const aktionRef = useRef(onAktion);
  useEffect(() => {
    spielRef.current = spiel;
    aktionRef.current = onAktion;
  });
  useEffect(() => {
    const z = setInterval(() => setTick((n) => n + 1), 250);
    const onKey = (e) => {
      if (e.target?.tagName === "INPUT" || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (LAUFTASTEN.has(k)) {
        // loslaufen: Fenster zu (die Taste selbst geht weiter an die Szene); am Blackjack-Tisch steht man dabei auf
        if (spielRef.current === "bj") aktionRef.current?.({ art: "bj", was: "aufstehen" });
        onZu();
        return;
      }
      if (e.key !== "Escape" && k !== "e") return;
      e.stopPropagation();
      onZu();
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      clearInterval(z);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [onZu]);
  const jetons = casino?.jetons ?? null;
  const t = jetzt();
  const name = (id) => leute.find((p) => p.id === id)?.name || "Jemand";
  const tu = async (daten) => {
    if (arbeitet) return null;
    setArbeitet(true);
    try {
      return await onAktion(daten);
    } finally {
      setArbeitet(false);
    }
  };

  const kopf = (
    <div className="pk-c-kopf">
      <b>{TITEL[spiel] || "Casino"}</b>
      <span className="pk-c-stand" title="Deine Jetons — gelten nur für diesen Abend">
        <i className="pk-c-jeton" style={{ background: JETON_FARBEN[25] }} aria-hidden="true" />
        <span>{jetons === null ? "–" : jetons.toLocaleString("de-DE")} Jetons</span>
      </span>
    </div>
  );
  const pleite = jetons === 0 && casino?.pleiteAb ? Math.max(0, Math.ceil((casino.pleiteAb + 3 * 60 * 1000 - t) / 1000)) : null;
  const pleiteZeile = pleite !== null ? <p className="pk-c-hinweis">Keine Jetons mehr — in {Math.floor(pleite / 60)}:{String(pleite % 60).padStart(2, "0")} gibt es 20 neue.</p> : null;
  const stufen = (
    <div className="pk-c-stufen" role="radiogroup" aria-label="Einsatz">
      {STUFEN.map((s) => (
        <button key={s} type="button" role="radio" aria-checked={stufe === s} className={`pk-c-stufe${stufe === s ? " an" : ""}`} style={{ "--c": JETON_FARBEN[s] }} disabled={jetons !== null && jetons < s} onClick={() => setStufe(s)}>
          <span>{s}</span>
        </button>
      ))}
    </div>
  );

  // ── Runden-Spiele: Roulette, Glücksrad, Pferderennen ──
  const runde = ["roulette", "rad", "rennen"].includes(spiel) ? casino?.runden?.[spiel] || null : null;
  const phase = runde ? rundenPhase(spiel, runde.ab, t) : null;
  const meine = useMemo(() => (runde ? runde.einsaetze.filter((e) => e.id === du) : []), [runde, du]);
  const meinGewinn = runde?.gewinne?.find((g) => g.id === du)?.plus || 0;
  const setzen = (feld) => tu({ art: "setzen", spiel, feld: String(feld), jetons: stufe });
  let rundenZeile = "Die erste Runde beginnt gleich.";
  if (phase) {
    if (phase.phase === "setzen") rundenZeile = `Setzen: noch ${Math.ceil(phase.rest)} s`;
    else if (phase.phase === "laufen") rundenZeile = spiel === "rennen" ? "Das Rennen läuft!" : spiel === "rad" ? "Das Rad dreht sich …" : "Nichts geht mehr — die Kugel läuft";
    else if (runde.ergebnis) {
      if (spiel === "roulette") rundenZeile = `Die Kugel liegt auf ${runde.ergebnis.zahl} (${{ rot: "rot", schwarz: "schwarz", gruen: "grün" }[zahlFarbe(runde.ergebnis.zahl)]})`;
      else if (spiel === "rad") rundenZeile = "Das Rad steht.";
      else rundenZeile = `Sieger: ${runde.ergebnis.sieger + 1} ${PFERDE_NAMEN[runde.ergebnis.sieger]}`;
    }
  }
  const offen = phase?.phase === "setzen";
  const ergebnis = phase?.phase === "fertig" && runde?.gewinne ? (meinGewinn ? <p className="pk-c-gewinn">Du bekommst {meinGewinn} Jetons!</p> : meine.length ? <p className="pk-c-hinweis">Diesmal nichts.</p> : null) : null;
  const meineListe = meine.length ? (
    <p className="pk-c-meine">
      Gesetzt: {meine.map((e) => `${feldName(spiel, e.feld)} (${e.jetons})`).join(" · ")}
    </p>
  ) : null;

  let inhalt = null;
  if (spiel === "roulette") {
    const zahlen = [];
    for (let row = 0; row < 3; row += 1) for (let col = 0; col < 12; col += 1) zahlen.push(col * 3 + (3 - row));
    inhalt = (
      <>
        <p className="pk-c-zeile">{rundenZeile}</p>
        {stufen}
        <div className="pk-c-roulette">
          <button type="button" className="pk-c-z0" disabled={!offen} onClick={() => setzen("z0")}>0</button>
          <div className="pk-c-zahlen">
            {zahlen.map((n) => (
              <button key={n} type="button" className={`pk-c-zahl ${zahlFarbe(n)}`} disabled={!offen} onClick={() => setzen(`z${n}`)}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div className="pk-c-felder">
          {[["d1", "1. Dutzend"], ["d2", "2. Dutzend"], ["d3", "3. Dutzend"], ["1-18", "1–18"], ["gerade", "Gerade"], ["rot", "Rot"], ["schwarz", "Schwarz"], ["ungerade", "Ungerade"], ["19-36", "19–36"]].map(([f, n]) => (
            <button key={f} type="button" className={`pk-c-feld${f === "rot" ? " rot" : f === "schwarz" ? " schwarz" : ""}`} disabled={!offen} onClick={() => setzen(f)}>
              {n}
            </button>
          ))}
        </div>
        <p className="pk-c-klein">Zahl zahlt 36-fach, Dutzend 3-fach, Farbe, Gerade/Ungerade und Hälften 2-fach. Bei 0 verlieren alle außer der 0.</p>
        {meineListe}
        {ergebnis}
      </>
    );
  } else if (spiel === "rad") {
    inhalt = (
      <>
        <p className="pk-c-zeile">{rundenZeile}</p>
        {stufen}
        <div className="pk-c-felder pk-c-rad">
          {["1", "2", "5", "10", "20", "★"].map((f) => (
            <button key={f} type="button" className="pk-c-feld" disabled={!offen} onClick={() => setzen(f)}>
              <b>{f}</b>
              <small>{RAD_AUSZAHLUNG[f]}-fach</small>
              <small className="pk-c-anteil">{RAD_ANZAHL[f]} von {RAD_FELDER.length}</small>
            </button>
          ))}
        </div>
        <p className="pk-c-klein">Unter jedem Feld steht, wie oft es auf dem Rad vorkommt. Was zuletzt kam, zeigt die Tafel neben dem Rad.</p>
        {meineListe}
        {ergebnis}
      </>
    );
  } else if (spiel === "rennen") {
    const meinPferd = meine.length ? Number(meine[0].feld) : null;
    inhalt = (
      <>
        <p className="pk-c-zeile">{rundenZeile}</p>
        {stufen}
        <div className="pk-c-pferde">
          {Array.from({ length: PFERDE }, (_, i) => (
            <button key={i} type="button" className={`pk-c-pferd${meinPferd === i ? " an" : ""}`} aria-pressed={meinPferd === i} disabled={!offen} onClick={() => setzen(i)}>
              <i style={{ background: TRIKOTS[i] }} aria-hidden="true">{i + 1}</i>
              <span>{PFERDE_NAMEN[i]}</span>
              <b>{runde?.quoten ? `${String(runde.quoten[i]).replace(".", ",")}×` : "–"}</b>
            </button>
          ))}
        </div>
        <p className="pk-c-klein">Du wettest je Rennen auf ein Pferd: Tippst du ein anderes an, kommt der alte Einsatz zurück. Gewinnt dein Pferd, bekommst du Einsatz × Quote. Jede Runde werden die Chancen neu verteilt.</p>
        {meineListe}
        {ergebnis}
      </>
    );
  } else if (spiel === "bj") {
    const b = casino?.bj;
    const meinPlatz = b ? b.plaetze.findIndex((s) => s && s.id === du) : -1;
    const ich = meinPlatz >= 0 ? b.plaetze[meinPlatz] : null;
    const rest = b?.bis ? Math.max(0, Math.ceil((b.bis - t) / 1000)) : 0;
    const zeile = !b || b.phase === "frei" ? (ich ? "Mach deinen Einsatz." : "Am Tisch ist gerade kein Hocker frei.") : b.phase === "setzen" ? `Einsätze noch ${rest} s` : b.phase === "spielen" ? (b.dran === meinPlatz ? `Du bist dran (${rest} s)` : `${name(b.plaetze[b.dran]?.id)} ist dran`) : b.phase === "dealer" ? "Der Dealer zieht …" : "Runde vorbei";
    const dealerWert = b ? handWert(b.dealer.filter((k) => Number.isInteger(k))) : 0;
    inhalt = (
      <>
        <p className="pk-c-zeile">{zeile}</p>
        {b && b.dealer.length > 0 && (
          <div className="pk-c-hand">
            <span>Dealer</span>
            <b>{b.dealer.map((k) => (Number.isInteger(k) ? karteName(k) : "▒")).join(" ")}</b>
            <small>{dealerWert}</small>
          </div>
        )}
        {b?.plaetze.map((s, i) =>
          s && (s.karten.length || s.einsatz) ? (
            <div key={i} className={`pk-c-hand${s.id === du ? " ich" : ""}${b.dran === i ? " dran" : ""}`}>
              <span>{s.id === du ? "Du" : name(s.id)}{s.einsatz ? ` · ${s.einsatz}` : ""}</span>
              <b>{s.karten.map(karteName).join(" ") || "—"}</b>
              <small>{s.karten.length ? handWert(s.karten) : ""}{s.ergebnis ? ` · ${BJ_TEXTE[s.ergebnis]}${s.plus ? ` +${s.plus}` : ""}` : ""}</small>
            </div>
          ) : null,
        )}
        {!ich ? (
          <button type="button" className="sa-btn pk-c-gross" disabled={arbeitet} onClick={() => tu({ art: "bj", was: "sitzen" })}>
            <span>Hinsetzen</span>
          </button>
        ) : (
          <>
            {(b.phase === "frei" || b.phase === "setzen") && (
              <>
                {stufen}
                <button type="button" className="sa-btn pk-c-gross" disabled={arbeitet || (jetons !== null && jetons < stufe) || ich.einsatz + stufe > BJ.max} onClick={() => tu({ art: "bj", was: "setzen", jetons: stufe })}>
                  <span>{ich.einsatz ? `${stufe} dazulegen (jetzt ${ich.einsatz})` : `${stufe} setzen`}</span>
                </button>
              </>
            )}
            {b.phase === "spielen" && b.dran === meinPlatz && (
              <div className="pk-c-zwei">
                <button type="button" className="sa-btn pk-c-gross" disabled={arbeitet} onClick={() => tu({ art: "bj", was: "karte" })}>
                  <span>Karte</span>
                </button>
                <button type="button" className="sa-btn sa-btn-ghost pk-c-gross" disabled={arbeitet} onClick={() => tu({ art: "bj", was: "stehen" })}>
                  <span>Stehen</span>
                </button>
              </div>
            )}
            <button
              type="button"
              className="sa-btn sa-btn-sm sa-btn-ghost"
              onClick={async () => {
                await tu({ art: "bj", was: "aufstehen" });
                onZu();
              }}
            >
              <span>Aufstehen</span>
            </button>
          </>
        )}
        <p className="pk-c-klein">Blackjack zahlt 3 : 2. Der Dealer zieht bis 16 und steht ab 17.</p>
      </>
    );
  } else if (spiel === "schalter") {
    const tiere = new Set(casino?.tiere || []);
    inhalt = (
      <>
        <p className="pk-c-zeile">Tiere für die Schulter — sie bleiben, bis du den Partykeller verlässt.</p>
        <div className="pk-c-tiere">
          {TIERE.map((tier, i) => {
            const nr = i + 1;
            const hat = tiere.has(nr);
            return (
              <div key={nr} className={`pk-c-tier${schulter === nr ? " an" : ""}`}>
                <span>{tier.name}</span>
                {hat ? (
                  <button type="button" className="sa-btn sa-btn-sm" onClick={() => onSchulter(schulter === nr ? 0 : nr)}>
                    <span>{schulter === nr ? "Absetzen" : "Aufsetzen"}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="sa-btn sa-btn-sm"
                    disabled={arbeitet || jetons === null || jetons < tier.preis}
                    onClick={async () => {
                      const r = await tu({ art: "tier", nr });
                      if (r?.ok) onSchulter(nr);
                    }}
                  >
                    <span>{tier.preis} Jetons</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <p className="pk-c-klein">Jetons gibt es nur hier im Casino und nur für diesen Abend — gegen Kronkorken oder Geld tauschen lassen sie sich nicht.</p>
      </>
    );
  } else if (spiel === "tresor") {
    const taste = (z) => {
      setTresorText("");
      setEingabe((alt) => (alt.length >= 4 ? z : alt + z));
    };
    inhalt = (
      <>
        <div className="pk-c-code" aria-label="Code">
          {FARBE_SYMBOL.map((f, i) => (
            <span key={f} className={i === 1 || i === 2 ? "rot" : ""}>
              <small>{f}</small>
              <b>{eingabe[i] || "·"}</b>
            </span>
          ))}
        </div>
        <div className="pk-c-tasten">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "↵"].map((k) => (
            <button
              key={k}
              type="button"
              className="pk-c-taste"
              disabled={arbeitet || (k === "↵" && eingabe.length !== 4)}
              onClick={async () => {
                if (k === "⌫") setEingabe((alt) => alt.slice(0, -1));
                else if (k === "↵") {
                  const r = await tu({ art: "tresor", code: eingabe });
                  setEingabe("");
                  setTresorText(r?.auf ? "Klack." : r?.leer ? "Leer." : "Falsch.");
                } else taste(k);
              }}
            >
              {k}
            </button>
          ))}
        </div>
        {tresorText && <p className="pk-c-zeile">{tresorText}</p>}
      </>
    );
  }

  return (
    <div className="pk-c-panel" role="dialog" aria-label={TITEL[spiel] || "Casino"}>
      {kopf}
      {pleiteZeile}
      {inhalt}
      <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost pk-c-zu" onClick={onZu}>
        <span>{touch ? "Schließen" : spiel === "bj" ? "Schließen (E) · Lauftaste steht auf" : "Schließen (E oder loslaufen)"}</span>
      </button>
    </div>
  );
}

/** Kleine Anzeige der Jetons, solange man im Casino steht (oben rechts). */
export function CasinoJetons({ jetons, pleiteAb, jetzt }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (jetons !== 0) return undefined;
    const z = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(z);
  }, [jetons]);
  const rest = jetons === 0 && pleiteAb ? Math.max(0, Math.ceil((pleiteAb + 3 * 60 * 1000 - jetzt()) / 1000)) : null;
  return (
    <div className="pk-c-hud" aria-live="polite">
      <i className="pk-c-jeton" style={{ background: JETON_FARBEN[25] }} aria-hidden="true" />
      <span>{(jetons ?? 0).toLocaleString("de-DE")} Jetons</span>
      {rest !== null && <small>neue in {Math.floor(rest / 60)}:{String(rest % 60).padStart(2, "0")}</small>}
    </div>
  );
}
