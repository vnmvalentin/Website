// ui/SchichtBon.jsx — der Bon der Barkeeper-Schicht (Runde 82, 4.12.2026). Seit es die Mixstation hinter der Bar gibt
// (scene/mixstation3d.js), mixt man nicht mehr in einem Fenster (bis Runde 81: SchichtTresen.jsx), sondern mit dem
// Fadenkreuz an Fass, Flaschen und Gläsern. Am Rand steht nur noch, was man dabei braucht: die Bestellungen (Tasten
// 1–9 wählen eine), das Rezept mit Haken nach dem, was gerade im Glas ist (../mixen.js rezeptZeilen), wie weit Shaken
// oder Rühren ist, und nach dem Servieren die Bewertung des Servers.
// Dazu SchichtKarte (E am vorderen Tresen: weiter mixen oder Feierabend) und SchichtAbrechnung (nach Feierabend).
import React, { useEffect, useRef, useState } from "react";
import { GLAESER, REZEPTE, SPRUECHE, TECHNIK_NAMEN, ZUTATEN, leererDrink, rezeptFarbe, spruch, sterneText } from "../schicht.js";
import { gastVon, rezeptZeilen } from "../mixen.js";
import "./schicht.css";

const zahl = (n) => String(Math.round(n * 10) / 10).replace(".", ",");
const LEER = { drink: leererDrink(null), gemischt: false, halt: null };

/**
 * Der Bon.
 * @param {{
 *   schicht: { leute: { id: number, gedient: number, serie: number }[], bestellungen: { nr: number, von: number|null, gast: number|null, rezept: string, ab: number, bis: number }[], gaeste: { nr: number, name: string }[] },
 *   ich: number, leute: { id: number, name: string }[], jetzt: () => number,
 *   mix: { drink: object, gemischt: boolean, halt: { art: string, id: string, anteil: number|null } | null } | null,
 *   ergebnis: object | null, touch: boolean, tastenAn: boolean, onErgebnisZu: () => void,
 * }} props  jetzt: Serverzeit (für die Wartebalken); ergebnis: Antwort des Servers aufs Servieren (+ rezept, gastNr);
 *   tastenAn: ob 1–9 gerade dem Bon gehören (nicht, solange ein Fenster offen ist)
 */
export default function SchichtBon({ schicht, ich, leute, jetzt, mix, ergebnis, touch, tastenAn, onErgebnisZu }) {
  const [gewaehlt, setGewaehlt] = useState(null);
  const [, setUhr] = useState(0);
  // Wartebalken laufen mit der Uhr
  useEffect(() => {
    const id = setInterval(() => setUhr((u) => u + 1), 250);
    return () => clearInterval(id);
  }, []);

  const zettel = [...(schicht?.bestellungen || [])].sort((a, b) => a.nr - b.nr);
  const aktiv = zettel.find((b) => b.nr === gewaehlt) || zettel[0] || null;
  const ichDa = schicht?.leute.find((l) => l.id === ich) || null;
  const kollegen = (schicht?.leute || []).filter((l) => l.id !== ich).map((l) => leute.find((p) => p.id === l.id)?.name).filter(Boolean);
  const t = jetzt();
  const m = mix || LEER;
  const r = aktiv ? REZEPTE[aktiv.rezept] : null;
  const zeilen = r ? rezeptZeilen(aktiv.rezept, m.drink, m.gemischt) : [];
  const technik = m.halt?.art === "technik" && m.halt.anteil !== null ? m.halt : null;

  // Tasten 1–9: einen Zettel wählen (vor der Szene — dort wären 1–4 Gesten)
  const zettelRef = useRef(zettel);
  zettelRef.current = zettel;
  useEffect(() => {
    if (!tastenAn) return undefined;
    const onKey = (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!/^[1-9]$/.test(e.key)) return;
      e.stopPropagation();
      e.preventDefault();
      const b = zettelRef.current[Number(e.key) - 1];
      if (b) setGewaehlt(b.nr);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [tastenAn]);

  const spruchArt = ergebnis ? (ergebnis.sterne >= 4 ? "gut" : ergebnis.sterne === 3 ? "mittel" : "schlecht") : null;

  return (
    <aside className="pk-bon" aria-label="Bestellungen hinter der Bar">
      <div className="pk-bon-kopf">
        <b>Hinter der Bar</b>
        <small>
          {ichDa ? `${ichDa.gedient} ausgegeben` : ""}
          {ichDa?.serie >= 2 ? ` · Serie ${ichDa.serie}` : ""}
          {kollegen.length ? ` · mit ${kollegen.join(", ")}` : ""}
        </small>
      </div>

      {zettel.length === 0 ? (
        <p className="pk-bon-leer">Gerade bestellt niemand. Die nächsten Gäste setzen sich gleich an den Tresen.</p>
      ) : (
        <ol className="pk-bon-zettel">
          {zettel.slice(0, 9).map((b, i) => {
            const kommt = b.gast !== null && b.gast !== undefined && t < b.ab;
            const rest = Math.max(0, Math.min(1, (b.bis - t) / Math.max(1, b.bis - b.ab)));
            return (
              <li key={b.nr} className={`${aktiv?.nr === b.nr ? "an" : ""}${b.von !== null && b.von !== undefined ? " echt" : ""}`} onClick={() => setGewaehlt(b.nr)}>
                {!touch && <kbd>{i + 1}</kbd>}
                <i className="pk-s-punkt" style={{ background: rezeptFarbe(b.rezept) }} aria-hidden="true" />
                <b>{REZEPTE[b.rezept]?.name || b.rezept}</b>
                <span>{kommt ? "setzt sich …" : gastVon(schicht, leute, b)}</span>
                <span className="pk-s-geduld" aria-label={kommt ? "setzt sich gerade" : `wartet noch ${Math.ceil((b.bis - t) / 1000)} Sekunden`}>
                  <span className={rest < 0.25 ? "knapp" : ""} style={{ width: `${kommt ? 100 : rest * 100}%` }} />
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {ergebnis ? (
        <div className={`pk-s-ergebnis pk-s-${spruchArt}`} role="status" key={ergebnis.id} onClick={onErgebnisZu}>
          <b>
            <span className="pk-s-sterne">{sterneText(ergebnis.sterne)}</span> {REZEPTE[ergebnis.rezept]?.name} für {ergebnis.gast || "den Gast"}
          </b>
          {ergebnis.gastNr !== null && ergebnis.gastNr !== undefined && <span>„{spruch(SPRUECHE[spruchArt], ergebnis.gastNr)}“</span>}
          <span>
            {ergebnis.kk > 0
              ? ergebnis.konto
                ? ergebnis.gutgeschrieben > 0
                  ? `+${ergebnis.gutgeschrieben} Kronkorken Trinkgeld${ergebnis.gutgeschrieben < ergebnis.kk ? " (Tagesgrenze erreicht)" : ""}`
                  : `${ergebnis.kk} Trinkgeld — für heute ist die Grenze an Kronkorken erreicht.`
                : `${ergebnis.kk} Trinkgeld — angemeldet gäbe es dafür Kronkorken.`
              : "Kein Trinkgeld."}
            {ergebnis.serie >= 2 ? ` · Serie ${ergebnis.serie}` : ""}
          </span>
          {ergebnis.einen && <span>Der Gast gibt dir einen aus — der Kurze steht in deiner Hand.</span>}
          {ergebnis.fehler?.length > 0 && <small>{ergebnis.fehler.slice(0, 3).join(" ")}</small>}
        </div>
      ) : aktiv && r ? (
        <div className="pk-bon-rezept">
          <b>{r.name}</b>
          <small>für {gastVon(schicht, leute, aktiv)}</small>
          <ul className="pk-s-rezept">
            {zeilen.map((z) => (
              <li key={z.key} className={`pk-s-zeile pk-s-${z.stand}`}>
                <i aria-hidden="true">{z.stand === "ok" ? "✓" : z.stand === "falsch" ? "!" : "·"}</i>
                <span>{z.text}</span>
                {z.wert !== null && <small>{z.wert}</small>}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        m.drink.glas && (
          <p className="pk-bon-leer">
            {GLAESER[m.drink.glas]?.name}:{" "}
            {[
              m.drink.zapfen > 0 ? `Bier ${Math.round(Math.min(1.2, m.drink.zapfen) * 100)} %` : null,
              ...Object.entries(m.drink.zutaten).map(([id, v]) => (ZUTATEN[id]?.art === "stueck" ? `${v} × ${ZUTATEN[id].name}` : `${zahl(v)} cl ${ZUTATEN[id]?.name || id}`)),
            ].filter(Boolean).join(", ") || "noch leer"}
          </p>
        )
      )}

      {technik && (
        <div className="pk-bon-halt" aria-label={`${TECHNIK_NAMEN[technik.id]}: ${Math.round(technik.anteil * 100)} %`}>
          <span>{TECHNIK_NAMEN[technik.id]}</span>
          <span className="pk-s-fortschritt">
            <span style={{ width: `${technik.anteil * 100}%` }} />
          </span>
        </div>
      )}

      <p className="pk-bon-hilfe">
        {touch
          ? "Flasche, Hahn, Shaker: Finger draufhalten. Gast antippen: servieren. Spüle: wegkippen. Tresen: Feierabend."
          : "Flasche, Hahn, Shaker: Maus oder E halten. Gast anschauen und klicken: servieren. R: wegkippen. E am Tresen: Feierabend."}
      </p>
    </aside>
  );
}

/**
 * Karte am vorderen Tresen (E), solange man Schicht hat: weiter mixen oder Feierabend.
 * @param {{ gedient: number, onWeiter: () => void, onFeierabend: () => void }} props
 */
export function SchichtKarte({ gedient, onWeiter, onFeierabend }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || !["Escape", "e", "E"].includes(e.key)) return;
      e.stopPropagation();
      e.preventDefault();
      onWeiter();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onWeiter]);
  return (
    <div className="sa-rad" role="dialog" aria-label="Hinter der Bar" onPointerDown={(e) => e.target === e.currentTarget && onWeiter()}>
      <div className="pk-tanz-kasten pk-s-karte">
        <b>Hinter der Bar</b>
        <p>{gedient > 0 ? `${gedient} ${gedient === 1 ? "Getränk" : "Getränke"} ausgegeben.` : "Noch nichts ausgegeben."} Die Gäste warten am Tresen, die Zutaten stehen hinter dir.</p>
        <div className="pk-s-karte-knoepfe">
          <button type="button" className="sa-btn sa-btn-ghost" onClick={onWeiter}>
            <span>Weiter mixen (E)</span>
          </button>
          <button type="button" className="sa-btn" onClick={onFeierabend}>
            <span>Feierabend</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Abrechnung nach Feierabend (pk:feierabend).
 * @param {{ a: { gedient: number, schnitt: number, trinkgeld: number, punkte: number, beste: number, minuten: number }, onZu: () => void }} props
 */
export function SchichtAbrechnung({ a, onZu }) {
  useEffect(() => {
    const onKey = (e) => {
      if (!["Escape", "Enter", "e", "E"].includes(e.key)) return;
      e.stopPropagation();
      e.preventDefault();
      onZu();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onZu]);
  const sterne = Math.round(a.schnitt);
  return (
    <div className="sa-rad" role="dialog" aria-label="Feierabend" onPointerDown={(e) => e.target === e.currentTarget && onZu()}>
      <div className="pk-tanz-kasten pk-s-abrechnung">
        <b>Feierabend</b>
        <dl>
          <dt>Getränke ausgegeben</dt>
          <dd>{a.gedient}</dd>
          <dt>Im Schnitt</dt>
          <dd>
            <span className="pk-s-sterne">{sterneText(sterne)}</span> {zahl(a.schnitt)}
          </dd>
          <dt>Beste Serie (ab vier Sternen)</dt>
          <dd>{a.beste}</dd>
          <dt>Trinkgeld</dt>
          <dd>{a.punkte}</dd>
          {a.punkte > 0 && (
            <>
              <dt>Davon als Kronkorken</dt>
              <dd>{a.trinkgeld}</dd>
            </>
          )}
          <dt>Hinter der Bar</dt>
          <dd>{a.minuten < 1 ? "unter einer Minute" : `${a.minuten} ${a.minuten === 1 ? "Minute" : "Minuten"}`}</dd>
        </dl>
        {a.punkte > a.trinkgeld && <small>Kronkorken gibt es nur angemeldet und bis 60 am Tag.</small>}
        <button type="button" className="sa-btn" onClick={onZu}>
          <span>Schließen</span>
        </button>
      </div>
    </div>
  );
}
