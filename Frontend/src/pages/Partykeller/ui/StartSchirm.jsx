// ui/StartSchirm.jsx — der Eingang zum Partykeller (Runde 66, Nutzer 2.12.2026: „beim ersten Laden … ein anderes Bild
// als das Standbild vom Spawn, aber trotzdem die Map laden — momentan sieht man so eine Fehltextur beim Reloaden …
// einen eigenen Screen mit Auswahl der Server, bitte etwas Cooles ausdenken“).
//
// Idee: der Clubeingang. Oben ein Schriftzug aus Neonröhren, darunter die Gästeliste — jeder offene Partykeller ist
// eine Eintrittskarte (Gastgeber, was läuft, 16 Plätze als Punkte, ein Pegel, der nur ausschlägt, wenn dort Musik läuft).
// Daneben schließt man seinen eigenen Keller auf und trägt sich mit Namen ein. Unten steht ehrlich, wie weit der Club im
// Hintergrund schon aufgebaut ist (scene/saalSzene.js onLaden): Die Szene lädt hinter diesem Bildschirm, ist aber nicht
// zu sehen, bis alles fertig ist — dann geht man durch die Tür (der Bildschirm blendet aus).
//
// Der Bildschirm deckt das Spielbild ganz ab. Zustände (Keller.jsx status): start = Gästeliste; verbinde / da (noch nicht
// fertig geladen) = Einlass; fehlt / voll / raus / fehler = eine Karte mit dem Grund.
import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, DoorOpen, Info, KeyRound, Link2, Loader2, Music2, Pencil, Users } from "lucide-react";
import { svgPfad, tabletHintergrund } from "../tabletLook.js";
import "./startSchirm.css";

const SCHRITT_TEXT = {
  licht: "Lichter und Farben werden vorbereitet",
  bilder: "Bilder und Plakate werden geladen",
  teile: "Möbel und Technik werden aufgestellt",
};

/** Neon in einer Ecke (dieselben Linien wie auf den Tablets: ../tabletLook.js). */
function Neon({ art, ecke }) {
  const { linien } = useMemo(() => tabletHintergrund(art, 900, 620), [art]);
  return (
    <svg className={`pk-ss-neon ${ecke}`} viewBox="0 0 900 620" preserveAspectRatio={ecke === "oben" ? "xMaxYMin slice" : "xMinYMax slice"} aria-hidden="true">
      {[0, 1].map((d) => linien.map((l, i) => (
        <path key={`${d}-${i}`} d={svgPfad(l)} fill="none" stroke={l.farbe} strokeLinecap="round" strokeWidth={d ? l.breite : l.breite * 4.5} strokeOpacity={d ? l.deckung : l.deckung * 0.18} strokeDasharray={d && l.strich ? l.strich.join(" ") : undefined} />
      )))}
    </svg>
  );
}

/** Der Schriftzug: Buchstaben als Röhren — ein breiter blasser Schein, die farbige Röhre, ein heller Kern. */
function Schriftzug({ klein = false }) {
  return (
    <svg className={`pk-ss-schrift${klein ? " klein" : ""}`} viewBox="0 0 960 150" role="img" aria-label="Partykeller">
      {[["schein", 16, 0.16], ["roehre", 4.2, 1], ["kern", 1.2, 0.85]].map(([art, breite, deckung]) => (
        <text key={art} className={art} x="480" y="112" textAnchor="middle" strokeWidth={breite} strokeOpacity={deckung}>PARTYKELLER</text>
      ))}
    </svg>
  );
}

/** Pegel aus fünf Balken: schlägt aus, wenn dort Musik läuft; sonst liegt er flach. */
function Pegel({ an }) {
  return (
    <span className={`pk-ss-pegel${an ? " an" : ""}`} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ animationDelay: `${-i * 0.23}s`, animationDuration: `${0.9 + (i % 3) * 0.17}s` }} />)}
    </span>
  );
}

/** Ladestand des Clubs (die Szene im Hintergrund). */
function Laden({ laden, gross = false }) {
  const prozent = Math.round((laden?.anteil || 0) * 100);
  const fertig = !!laden?.fertig;
  return (
    <div className={`pk-ss-laden${gross ? " gross" : ""}${fertig ? " fertig" : ""}`} role="status" aria-live="polite">
      <div className="pk-ss-laden-zeile">
        <span>{fertig ? "Der Club steht." : SCHRITT_TEXT[laden?.schritt] || "Der Club wird aufgebaut"}</span>
        <b>{fertig ? "bereit" : `${prozent} %`}</b>
      </div>
      <div className="pk-ss-balken"><i style={{ transform: `scaleX(${fertig ? 1 : Math.max(0.02, prozent / 100)})` }} /></div>
    </div>
  );
}

/** „Bei Valentin“ — der Keller heißt nach dem, der ihn aufgeschlossen hat. */
const beiWem = (host) => `Bei ${host || "jemandem"}`;

/**
 * @param {{ status: string, lobbys: Array<object> | null, laden: { anteil: number, schritt?: string, fertig?: boolean },
 *   code: string | null, saal?: { host: string, leute: number } | null, fehler?: string, vipOk?: boolean, name: string,
 *   weg?: boolean, infoPfad: string, onRein: (code: string) => void, onOeffnen: (oeffentlich: boolean) => void,
 *   onName: (name: string) => void, onNochmal: () => void, onListe: () => void }} props
 *   weg: blendet gerade aus (man geht hinein)
 */
export default function StartSchirm({ status, lobbys, laden, code, saal = null, fehler = "", vipOk = false, name, weg = false, infoPfad, onRein, onOeffnen, onName, onNochmal, onListe }) {
  const [oeffentlich, setOeffentlich] = useState(true);
  const [nameFeld, setNameFeld] = useState(name);
  const [gewaehlt, setGewaehlt] = useState(null); // Code, auf den man gerade geklickt hat (bis der Server antwortet)
  useEffect(() => setNameFeld(name), [name]);
  // zurück auf der Gästeliste (nach einem Fehler): wieder wählbar
  useEffect(() => {
    if (status === "start") setGewaehlt(null);
  }, [status]);
  const nameFertig = () => {
    const n = nameFeld.trim();
    if (n && n !== name) onName(n);
    else setNameFeld(name);
  };

  // Ohne Saal-Code ist „verbinde“ nur der Weg zur Gästeliste (Seite frisch geladen, Socket noch nicht da): gleich die
  // Liste zeigen — so sieht man nach der vorgerenderten Fassung (ui/StartVorschau.jsx) kein kurzes „Einlass“ (Runde 66b)
  const liste = status === "start" || (status === "verbinde" && !code);
  const einlass = (status === "verbinde" && !!code) || status === "da";
  const problem = ["fehlt", "voll", "raus", "fehler"].includes(status);
  const offen = lobbys?.length || 0;

  return (
    <div className={`pk-ss${weg ? " weg" : ""}`} aria-hidden={weg || undefined}>
      <Neon art="pult" ecke="oben" />
      <Neon art="menue" ecke="unten" />

      {liste && (
        <div className="pk-ss-start">
          <header className="pk-ss-kopf">
            <Schriftzug />
            <p>Mein Club im Browser: bis zu 16 Leute, einer legt auf, und alle hören dasselbe Lied im selben Moment.</p>
            {vipOk && <p className="pk-ss-vipok">Danke! Dein VIP-Pass wird gerade freigeschaltet — er gilt, sobald du einen Partykeller betrittst.</p>}
          </header>

          <section className="pk-ss-liste" aria-label="Offene Partykeller">
            <div className="pk-ss-titel">
              <h2>Gästeliste</h2>
              <span className={`pk-ss-offen${offen ? " an" : ""}`}>{lobbys === null ? "wird geholt …" : offen === 1 ? "1 Keller offen" : `${offen} Keller offen`}</span>
            </div>
            {lobbys === null ? (
              <div className="pk-ss-leer"><Loader2 size={18} className="animate-spin" /><span>Ich schaue, wo gerade gefeiert wird …</span></div>
            ) : offen === 0 ? (
              <div className="pk-ss-leer">
                <DoorOpen size={22} aria-hidden="true" />
                <span>Gerade hat niemand offen. Schließ rechts deinen eigenen Keller auf und schick den Link herum.</span>
              </div>
            ) : (
              <ul className="pk-ss-karten">
                {lobbys.map((l) => {
                  const voll = l.leute >= l.max;
                  const musik = !!(l.titel || l.dj);
                  return (
                    <li key={l.code} className={`pk-ss-karte${voll ? " voll" : ""}`}>
                      <div className="pk-ss-karte-inhalt">
                        <div className="pk-ss-karte-kopf">
                          <b>{beiWem(l.host)}</b>
                          <Pegel an={musik} />
                        </div>
                        <small className="pk-ss-laeuft">
                          <Music2 size={13} aria-hidden="true" />
                          <span>{l.titel ? l.titel : l.dj ? `${l.dj} legt auf` : "noch keine Musik"}</span>
                        </small>
                        <div className="pk-ss-plaetze" role="img" aria-label={`${l.leute} von ${l.max} Plätzen belegt`}>
                          {Array.from({ length: l.max }, (_, i) => <i key={i} className={i < l.leute ? "an" : ""} />)}
                          <small><Users size={12} aria-hidden="true" />{l.leute}/{l.max}</small>
                        </div>
                      </div>
                      <button type="button" className="pk-ss-rein" disabled={voll || !!gewaehlt} onClick={() => { setGewaehlt(l.code); onRein(l.code); }}>
                        {voll ? <span>Voll</span> : gewaehlt === l.code ? <Loader2 size={18} className="animate-spin" /> : <><span>Rein</span><ArrowRight size={17} /></>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="pk-ss-eigen" aria-label="Eigenen Partykeller öffnen">
            <h2><KeyRound size={18} aria-hidden="true" />Eigener Keller</h2>
            <label className="pk-ss-name">
              <span>Auf der Liste stehst du als</span>
              <span className="pk-ss-namefeld">
                <input value={nameFeld} maxLength={20} spellCheck={false} aria-label="Dein Name" onChange={(e) => setNameFeld(e.target.value)} onBlur={nameFertig} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
                <Pencil size={14} aria-hidden="true" />
              </span>
            </label>
            <div className="pk-ss-wahl" role="radiogroup" aria-label="Wer kommt hinein">
              <button type="button" role="radio" aria-checked={oeffentlich} className={oeffentlich ? "an" : ""} onClick={() => setOeffentlich(true)}>
                <Users size={15} /><span><b>Offen</b><small>steht auf der Gästeliste</small></span>
              </button>
              <button type="button" role="radio" aria-checked={!oeffentlich} className={!oeffentlich ? "an" : ""} onClick={() => setOeffentlich(false)}>
                <Link2 size={15} /><span><b>Nur mit Link</b><small>wen du einlädst</small></span>
              </button>
            </div>
            <button type="button" className="pk-ss-auf" disabled={!!gewaehlt} onClick={() => { setGewaehlt("eigen"); onOeffnen(oeffentlich); }}>
              {gewaehlt === "eigen" ? <Loader2 size={18} className="animate-spin" /> : <KeyRound size={18} />}
              <span>Aufschließen</span>
            </button>
            <a href={infoPfad} className="pk-ss-info"><Info size={14} aria-hidden="true" /><span>Was kann man im Partykeller alles machen?</span></a>
          </section>

          <footer className="pk-ss-fuss">
            <Laden laden={laden} />
          </footer>
        </div>
      )}

      {(einlass || problem) && (
        <div className="pk-ss-einlass">
          <Schriftzug klein />
          {einlass ? (
            <>
              <h2>Einlass</h2>
              <p>{saal ? `${beiWem(saal.host)} · ${saal.leute === 1 ? "1 Person" : `${saal.leute} Leute`} drin` : code ? "Der Türsteher schaut auf die Liste …" : "Dein Keller wird aufgeschlossen …"}</p>
              <Laden laden={laden} gross />
            </>
          ) : (
            <>
              <h2>{status === "fehlt" ? "Diesen Keller gibt es nicht mehr" : status === "voll" ? "Der Keller ist voll" : status === "raus" ? "Du wurdest hinausgeworfen" : "Das hat nicht geklappt"}</h2>
              <p>
                {status === "fehlt" ? "Vielleicht sind alle gegangen. Schließ einen neuen auf und schick den Link herum."
                  : status === "voll" ? "Hier tanzen schon 16 Leute. Schließ deinen eigenen auf und lade deine Leute ein."
                  : status === "raus" ? "In diesen Keller kommst du nicht mehr hinein. Schließ deinen eigenen auf und lade deine Leute ein."
                  : fehler}
              </p>
              <div className="pk-ss-knoepfe">
                {status === "fehler" && <button type="button" className="pk-ss-auf" onClick={onNochmal}><span>Nochmal versuchen</span></button>}
                <button type="button" className={status === "fehler" ? "pk-ss-zweit" : "pk-ss-auf"} onClick={onListe}><span>Zur Gästeliste</span></button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
