// ui/DjApp.jsx — App „DJ“ im Menü (Runde 65, Nutzer 2.12.2026: „einen weiteren Knopf, womit man sich direkt in die
// DJ-Queue anmelden kann und auch den Song voteskippen, DJ voteskippen und DJ ranken kann → dadurch kann man das z. B.
// auch draußen auf der Festwiese“). Dasselbe, was Gäste bisher nur am Pult-Tablet konnten, von überall im Partykeller:
//
//   Am Pult     wer auflegt, was läuft, Schnitt der Sterne — oder „Das Pult ist frei“ mit „Als DJ anmelden“
//               (der Server stellt einen dann ans Pult: keller.js djAnsPult)
//   Schlange    anstellen und wieder gehen, die eigene Stelle, wer wartet (Lieder vormerken geht weiter am Pult, dort
//               liegen die Favoriten)
//   Abstimmen   Lied überspringen, DJ abwählen (ui/DjAbstimmung.jsx)
//   Bewerten    1–5 Sterne; die eigene Wertung liegt in Keller.jsx und gilt auch im Pult-Tablet
//
//   Verlauf     die letzten Lieder des Saals mit „Zu meinen Favoriten“ (Runde 85, Nutzer 4.12.2026: „was lief eben?“) —
//               der Server merkt sich 20 (party.js merkeLied), geholt mit pk:verlauf, sobald die App offen ist und bei
//               jedem neuen Lied
//
// Der Server bindet keine dieser Aktionen an einen Ort (Backend/partykeller/party.js „schlange“, „sterne“,
// „abstimmen“, „dj“).
import React, { useEffect, useRef, useState } from "react";
import { Disc3, Heart, History, Music2, Star } from "lucide-react";
import DjAbstimmung from "./DjAbstimmung.jsx";
import { ladeFavoriten, speichereFavoriten } from "../prefs.js";

/** „vor 3 Min.“ — ms: wie lange her. */
function vorWann(ms) {
  const min = Math.floor(Math.max(0, ms) / 60000);
  if (min < 1) return "gerade eben";
  if (min < 60) return `vor ${min} Min.`;
  const std = Math.floor(min / 60);
  return std === 1 ? "vor einer Stunde" : `vor ${std} Stunden`;
}

/**
 * Was zuletzt lief (ohne das laufende Lied), die neuesten zuerst. holen: () => Promise<{ ok, liste, jetzt } | null>;
 * nr: Nummer des laufenden Lieds — im Übergang das, das hereinkommt — wechselt sie, wird neu geholt. Ein Lied, das
 * noch nicht angefangen hat (der Server merkt es sich schon beim Ankündigen, 1,5 s vorher), steht nicht da.
 */
function LiedVerlauf({ holen, nr }) {
  const [stand, setStand] = useState(null); // null = lädt; sonst { liste, jetzt }
  const [favs, setFavs] = useState(() => new Set(ladeFavoriten().map((f) => f.id)));
  const holenRef = useRef(holen);
  holenRef.current = holen;
  useEffect(() => {
    let da = true;
    Promise.resolve(holenRef.current?.())
      .then((r) => da && setStand({ liste: r?.ok && Array.isArray(r.liste) ? r.liste : [], jetzt: r?.jetzt || Date.now(), fehler: !r?.ok }))
      .catch(() => da && setStand({ liste: [], jetzt: Date.now(), fehler: true }));
    return () => {
      da = false;
    };
  }, [nr]);
  const merke = (l) => {
    const alle = ladeFavoriten();
    if (alle.some((f) => f.id === l.id)) speichereFavoriten(alle.filter((f) => f.id !== l.id));
    else speichereFavoriten([{ id: l.id, titel: l.titel || "" }, ...alle]);
    setFavs(new Set(ladeFavoriten().map((f) => f.id)));
  };
  const liste = (stand?.liste || []).filter((l) => l.nr !== nr && !(l.um > stand.jetzt + 250));
  return (
    <section className="pk-dj-verlauf" aria-label="Zuletzt gelaufen">
      <span className="pk-t-label"><History size={14} aria-hidden="true" /> Zuletzt gelaufen</span>
      {!stand && <p className="pk-t-leer">Einen Moment …</p>}
      {stand && liste.length === 0 && <p className="pk-t-leer">{stand.fehler ? "Der Verlauf kam gerade nicht an. Schließ die App und öffne sie noch einmal." : "Heute ist noch kein Lied zu Ende gelaufen. Hier stehen danach die letzten 20."}</p>}
      {liste.length > 0 && (
        <ul className="pk-t-liste">
          {liste.map((l) => {
            const drin = favs.has(l.id);
            return (
              <li key={`${l.nr}-${l.um}`}>
                <span className="pk-t-titel">
                  <b>{l.titel || "Lied ohne Titel"}</b>
                  <small>{[l.von && `von ${l.von}`, vorWann(stand.jetzt - l.um)].filter(Boolean).join(" · ")}</small>
                </span>
                <button
                  type="button"
                  className={`pk-t-btn pk-t-schmal${drin ? " an" : ""}`}
                  aria-pressed={drin}
                  onClick={() => merke(l)}
                  title={drin ? "Steht in deinen Favoriten am Pult — Klick nimmt es wieder heraus" : "Merkt das Lied in deinen Favoriten am Pult"}
                >
                  <Heart size={14} fill={drin ? "currentColor" : "none"} aria-hidden="true" />
                  <span>{drin ? "In Favoriten" : "Zu meinen Favoriten"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/**
 * @param {{ party: object | null, ich: number, djAdmin?: boolean, meineStimmen: object, onAbstimmen: (was: string) => void,
 *   meineSterne: { dj: number | null, wert: number }, onSterne: (wert: number) => void, onParty: (daten: object) => void,
 *   onPult?: () => void, holeVerlauf?: () => Promise<object | null> }} props
 *   onParty: pk:party an den Server (schlange, dj); onPult: das Pult-Tablet öffnen (nur wer gerade auflegt);
 *   holeVerlauf: pk:verlauf beim Server (Runde 85)
 */
export default function DjApp({ party, ich, djAdmin = false, meineStimmen, onAbstimmen, meineSterne, onSterne, onParty, onPult, holeVerlauf = null }) {
  if (!party) return <p className="pk-t-leer">Einen Moment …</p>;
  const djDa = party.dj !== null && party.dj !== undefined;
  const binDj = djDa && party.dj === ich;
  const schlange = party.schlange || [];
  const meinPlatz = schlange.findIndex((x) => x.id === ich);
  const djMax = party.djMax || 5;
  const djRest = Math.max(0, djMax - (party.djLieder || 0));
  const sterne = meineSterne?.dj === party.dj ? meineSterne.wert : 0;
  const bewerte = (n) => onSterne(sterne === n ? 0 : n); // derselbe Stern noch einmal nimmt die Wertung zurück

  return (
    <>
      <section className="pk-dj-kopf">
        <span className="pk-t-label">Am Pult</span>
        {djDa ? (
          <div className="pk-dj-wer">
            <Disc3 size={30} aria-hidden="true" />
            <span>
              <b>{binDj ? "Du legst auf" : party.djName}</b>
              <small>
                <Music2 size={13} aria-hidden="true" />
                <span>{party.video ? party.video.titel || "Ein Lied läuft" : "Gerade läuft nichts"}</span>
              </small>
            </span>
            {party.sterne?.zahl > 0 && (
              <span className="pk-dj-schnitt" title={party.sterne.zahl === 1 ? "1 Stimme" : `${party.sterne.zahl} Stimmen`}>
                <Star size={14} fill="currentColor" aria-hidden="true" />
                <b>{party.sterne.schnitt.toFixed(1).replace(".", ",")}</b>
              </span>
            )}
          </div>
        ) : (
          <div className="pk-dj-wer">
            <Disc3 size={30} aria-hidden="true" />
            <span>
              <b>Das Pult ist frei</b>
              <small><span>Wer sich anmeldet, steht sofort hinter dem Pult — auch von draußen.</span></small>
            </span>
          </div>
        )}
        {!djDa && (
          <button type="button" className="pk-t-btn pk-t-haupt pk-t-gross" onClick={() => onParty({ art: "dj" })}>
            <Disc3 size={17} /><span>Als DJ anmelden</span>
          </button>
        )}
        {binDj && onPult && (
          <button type="button" className="pk-t-btn pk-t-haupt" onClick={onPult}>
            <Disc3 size={16} /><span>Pult-Tablet öffnen</span>
          </button>
        )}
      </section>

      {djDa && !binDj && (
        <section className="pk-t-schlange" aria-label="DJ-Schlange">
          <div className="pk-t-schlange-kopf">
            <span>
              <b>DJ-Schlange</b>
              <small>
                {meinPlatz === 0
                  ? djRest > 0 ? `Du bist als Nächstes dran — ${party.djName} startet noch ${djRest === 1 ? "ein Lied" : `${djRest} Lieder`}.` : "Du bist dran, sobald dieses Lied zu Ende ist."
                  : meinPlatz > 0 ? `Du stehst an Stelle ${meinPlatz + 1}.`
                  : `Jeder DJ spielt ${djMax} Lieder, dann ist der Nächste dran. Bist du dran, stehst du sofort am Pult.`}
              </small>
            </span>
            <button type="button" className={`pk-t-btn${meinPlatz < 0 ? " pk-t-haupt" : ""}`} onClick={() => onParty({ art: "schlange", an: meinPlatz < 0 })}>
              <Disc3 size={15} /><span>{meinPlatz < 0 ? "Anstellen" : "Doch nicht"}</span>
            </button>
          </div>
          {schlange.length > 0 && (
            <ol className="pk-t-schlange-leute">
              {schlange.map((x, i) => (
                <li key={x.id} className={x.id === ich ? "ich" : undefined}>
                  <em>{i + 1}</em>
                  <span>{x.id === ich ? "Du" : x.name}</span>
                  {x.vip && <small className="pk-vip" title="VIP-Pass: stellt sich vorn an">VIP</small>}
                </li>
              ))}
            </ol>
          )}
          {meinPlatz >= 0 && <p className="pk-t-leer">Lieder für deinen Auftritt merkst du am Pult-Tablet vor — sonst läuft die Playlist weiter.</p>}
        </section>
      )}

      {djDa && !binDj && <DjAbstimmung party={party} ich={ich} djAdmin={djAdmin} meine={meineStimmen} onAbstimmen={onAbstimmen} knapp />}

      {djDa && !binDj && (
        <section className="pk-t-sterne" aria-label={`${party.djName} bewerten`}>
          <span>Wie legt {party.djName} auf?</span>
          <div role="radiogroup" aria-label="Sterne">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={sterne === n} className={n <= sterne ? "an" : ""} onClick={() => bewerte(n)} aria-label={n === 1 ? "1 Stern" : `${n} Sterne`} title={n === 1 ? "1 Stern" : `${n} Sterne`}>
                <Star size={22} fill={n <= sterne ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
          <small>{sterne ? "Derselbe Stern noch einmal nimmt deine Wertung zurück." : "Der Schnitt steht vorn am Pult."}</small>
          {party.djGesamt && <small className="pk-t-gesamt">Über alle Abende: {party.djGesamt.schnitt.toFixed(1).replace(".", ",")} ★ aus {party.djGesamt.stimmen === 1 ? "einer Stimme" : `${party.djGesamt.stimmen} Stimmen`}</small>}
        </section>
      )}

      {holeVerlauf && <LiedVerlauf holen={holeVerlauf} nr={party.wechsel?.video?.nr ?? party.video?.nr ?? null} />}
    </>
  );
}
