// ui/TanzRad.jsx — das Tänze-Rad: Tänze im Oval um die eigene Figur. Taste G oder der Knopf „Tänze“ öffnet es.
// Solange es offen ist, sieht man sich von vorn in der Mitte des Rads, und der Tanz unter dem Mauszeiger läuft an der
// eigenen Figur als Vorschau (nur bei einem selbst — Keller.jsx reicht das an die Szene weiter). Ein Klick wählt:
// Der Tanz läuft — auch beim Laufen —, bis man aufhört; alle im Saal sehen ihn (pk:geste). Namen der Bewegungen wie
// TAENZE in Backend/partykeller/keller.js.
//
// Drei Sätze: „Rave“ (errechnete Tänze, die genau auf den Schlag laufen — Standard), „Choreo“ (aufgenommene Tänze mit
// längerer Abfolge: Schrittfolgen, Drehungen, Armfiguren) und „Spaß“ (Einzelstücke). Der gewählte Satz bleibt gemerkt.
// Die einfachen Schleifen (Groove, Hüpfen, Hampelmann) stehen auf Wunsch des Nutzers nicht mehr im Rad.
import React, { useEffect, useState } from "react";
import { Armchair, Bed, Square } from "lucide-react";
import { TANZ_TEMPI, TANZ_TEMPO_NAMEN } from "../tanzen.js";

const SAETZE = {
  rave: [
    { id: "hakken", name: "Hakken" },
    { id: "jumpstyle", name: "Jumpstyle" },
    { id: "shuffle", name: "Shuffle" },
    { id: "fistpump", name: "Faust hoch" },
    { id: "handsup", name: "Hände hoch" },
    { id: "stomp", name: "Stampfen" },
    { id: "headbang", name: "Headbangen" },
    { id: "gunfingers", name: "Fingerpistolen" },
    { id: "clapjump", name: "Klatschsprung" },
    { id: "kazotsky", name: "Hocktanz" },
    { id: "sidekick", name: "Seitentritt" },
    { id: "spin", name: "Drehung" },
    { id: "laser", name: "Laserhände" },
    { id: "floss", name: "Floss" },
    { id: "twist", name: "Twist" },
    { id: "robot", name: "Roboter" },
  ],
  choreo: [
    { id: "macarena", name: "Macarena" },
    { id: "bhangra", name: "Bhangra" },
    { id: "bhangra2", name: "Bhangra 2" },
    { id: "bhangra3", name: "Bhangra 3" },
    { id: "bhangra4", name: "Bhangra 4" },
    { id: "footwork", name: "Fußarbeit" },
    { id: "toprock", name: "Toprock" },
    { id: "breakdance", name: "Breakdance" },
    { id: "salsa", name: "Salsa" },
    { id: "salsa2", name: "Salsa 2" },
    { id: "salsa3", name: "Salsa 3" },
    { id: "lambada", name: "Lambada" },
    { id: "charleston", name: "Charleston" },
    { id: "charleston2", name: "Charleston 2" },
    { id: "russian", name: "Kasatschok" },
    { id: "russian2", name: "Kasatschok 2" },
  ],
  // Partytänze (seit 26.11.2026): errechnet wie die Rave-Tänze, also genau auf den Schlag
  party: [
    { id: "dab", name: "Dab" },
    { id: "sprinkler", name: "Rasensprenger" },
    { id: "ymca", name: "YMCA" },
    { id: "fisch", name: "Fisch" },
    { id: "schlange", name: "Schlange" },
    { id: "abtauchen", name: "Abtauchen" },
    { id: "lasso", name: "Lasso" },
    { id: "pointer", name: "Disco" },
    { id: "wavearms", name: "Arme schwenken" },
    { id: "twostep", name: "Seitschritt" },
  ],
  spass: [
    { id: "twerk", name: "Twerk" },
    { id: "chicken", name: "Ententanz" },
    { id: "moonwalk", name: "Moonwalk" },
    { id: "twistTanz", name: "Twist" },
    { id: "charleston3", name: "Charleston flott" },
    { id: "mickey", name: "Mickey" },
    { id: "modern", name: "Modern" },
    { id: "whirl", name: "Wirbel" },
    { id: "sideflip", name: "Seitensalto" },
  ],
};
const SATZ_NAMEN = [["rave", "Rave"], ["party", "Party"], ["choreo", "Choreo"], ["spass", "Spaß"]];
const MERK = "partykeller.tanzsatz";
const ALLE = Object.values(SAETZE).flat();

const KREIS_TEXT = { keiner: "Tanzkreis eröffnen", offen: "In den Tanzkreis", drin: "Tanzkreis verlassen" };

/**
 * @param {{ klein: boolean, aktuell?: string | null, tempo?: number, onTempo?: (t: number) => void, onWahl: (id: string) => void,
 *   onVorschau?: (id: string | undefined) => void, kreis?: "keiner" | "offen" | "drin", onKreis?: () => void, onZu: () => void,
 *   haltung?: "sitzt" | "liegt" | null, onHaltung?: (art: "sitzt" | "liegt" | null) => void }} props
 *   aktuell: der Tanz, den man gerade tanzt (im Rad markiert); tempo/onTempo: wie schnell man tanzt (TANZ_TEMPI) —
 *   auch die Vorschau läuft in diesem Tempo; onVorschau: der Tanz unter dem Zeiger (undefined = keiner);
 *   kreis: gibt es gerade einen Tanzkreis und ist man drin; onKreis: eröffnen, dazukommen oder verlassen;
 *   haltung/onHaltung (Runde 49): am Boden sitzen oder liegen — ein zweiter Klick steht wieder auf
 */
export default function TanzRad({ klein, aktuell = null, tempo = 1, onTempo, onWahl, onVorschau, kreis = "keiner", onKreis, onZu, haltung = null, onHaltung }) {
  const [satz, setSatz] = useState(() => {
    try {
      const s = localStorage.getItem(MERK);
      return SAETZE[s] ? s : "rave"; // „klassisch“ aus älteren Fassungen gibt es nicht mehr
    } catch {
      return "rave";
    }
  });
  const [zeiger, setZeiger] = useState(null); // Tanz unter dem Mauszeiger
  const zeige = (id) => {
    setZeiger(id);
    onVorschau?.(id || undefined);
  };
  const wechsle = (s) => {
    setSatz(s);
    try {
      localStorage.setItem(MERK, s);
    } catch {
      /* nicht gemerkt */
    }
  };
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape" && e.key.toLowerCase() !== "g") return;
      e.stopPropagation();
      onZu();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onZu]);
  const taenze = SAETZE[satz];
  // Hinsetzen und Hinlegen (Runde 49): neben „Aufhören“; ein zweiter Klick steht auf (Taste H geht auch ohne Rad)
  const boden = onHaltung && (
    <>
      <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost" aria-pressed={haltung === "sitzt"} onClick={() => onHaltung(haltung === "sitzt" ? null : "sitzt")}>
        <Armchair size={13} /><span>{haltung === "sitzt" ? "Aufstehen" : "Hinsetzen"}</span>
      </button>
      <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost" aria-pressed={haltung === "liegt"} onClick={() => onHaltung(haltung === "liegt" ? null : "liegt")}>
        <Bed size={13} /><span>{haltung === "liegt" ? "Aufstehen" : "Hinlegen"}</span>
      </button>
    </>
  );
  // Tempo: fünf Stufen; halb und doppelt bleiben genau auf dem Schlag (Taste + und − geht auch ohne Rad)
  const tempoLeiste = onTempo && (
    <div className="pk-tanz-tempo sa-seg" role="group" aria-label="Tanztempo" title="Tanztempo — auch mit + und −">
      {TANZ_TEMPI.map((t) => (
        <button key={t} type="button" aria-pressed={tempo === t} onClick={() => onTempo(t)}>{TANZ_TEMPO_NAMEN[t]}</button>
      ))}
    </div>
  );
  // Oval statt Kreis: die Felder sind breiter als hoch, so überlappen sie oben und unten nicht. In der Mitte bleibt
  // Platz für die eigene Figur (die Szene zeigt sie dort von vorn).
  const rx = 300;
  const ry = 232;
  const umschalter = (
    <div className="pk-tanz-satz sa-seg" role="group" aria-label="Art der Tänze">
      {SATZ_NAMEN.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={satz === id} onClick={() => wechsle(id)}>{name}</button>
      ))}
      {onKreis && (
        <button type="button" className="pk-tanz-kreis" onClick={onKreis} title="Alle im Kreis stehen um die Mitte und klatschen; alle 12 Sekunden tanzt der Nächste in der Mitte">{KREIS_TEXT[kreis]}</button>
      )}
    </div>
  );
  // am Handy: kein Rad (16 Felder überlappen sich dort), sondern zwei Spalten
  if (klein) {
    return (
      <div
        className="sa-rad"
        role="dialog"
        aria-label="Tänze"
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) onZu();
        }}
      >
        <div className="pk-tanz-kasten">
          {umschalter}
          {tempoLeiste}
          <div className="pk-tanz-gitter">
            {taenze.map((t) => (
              <button key={t.id} type="button" className={`sa-rad-feld pk-tanz pk-tanz-fest${aktuell === t.id ? " pk-tanz-an" : ""}`} onClick={() => onWahl(t.id)}>
                <span>{t.name}</span>
              </button>
            ))}
          </div>
          <div className="pk-tanz-zeile">
            <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost" onClick={() => onWahl("stopp")}>
              <span>Aufhören</span>
            </button>
            {boden}
          </div>
        </div>
      </div>
    );
  }
  const name = (id) => ALLE.find((t) => t.id === id)?.name || null;
  return (
    <div
      className="sa-rad pk-tanzrad"
      role="dialog"
      aria-label="Tänze"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onZu();
      }}
    >
      <div className="sa-rad-kreis">
        {umschalter}
        {/* dünner Ring, auf dem die Felder sitzen */}
        <i className="pk-tanz-ring" style={{ width: rx * 2, height: ry * 2 }} aria-hidden="true" />
        {taenze.map((t, i) => {
          const w = (i / taenze.length) * Math.PI * 2;
          return (
            <button
              key={t.id}
              type="button"
              className={`sa-rad-feld pk-tanz${aktuell === t.id ? " pk-tanz-an" : ""}`}
              style={{ transform: `translate(${Math.round(Math.sin(w) * rx)}px, ${Math.round(-Math.cos(w) * ry)}px) translate(-50%, -50%)` }}
              onPointerEnter={() => zeige(t.id)}
              onPointerLeave={() => zeige(null)}
              onFocus={() => zeige(t.id)}
              onBlur={() => zeige(null)}
              onClick={() => onWahl(t.id)}
            >
              <span>{t.name}</span>
            </button>
          );
        })}
        {/* unter der Figur: was sie gerade zeigt, und der Knopf zum Aufhören */}
        <div className="pk-tanz-fuss">
          <b>{zeiger ? name(zeiger) : aktuell ? name(aktuell) || "Du tanzt" : "Fahr über einen Tanz"}</b>
          <small>{zeiger ? "Vorschau · Klick wählt" : aktuell ? "tanzt du gerade" : "dein Blob macht ihn vor"}</small>
          {/* (Tempo neben „Aufhören“ in einer Zeile: darunter reichte der Platz bei 900 px Höhe nicht) */}
          <div className="pk-tanz-zeile">
            <button type="button" className="sa-btn sa-btn-sm" onClick={() => onWahl("stopp")} disabled={!aktuell}>
              <Square size={13} /><span>Aufhören</span>
            </button>
            {tempoLeiste}
          </div>
          {boden && <div className="pk-tanz-zeile">{boden}</div>}
        </div>
      </div>
    </div>
  );
}
