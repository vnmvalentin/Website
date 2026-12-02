// StartseitePanel.jsx — Admin-Reiter „Startseite“: die vier Karten unter „Am meisten besucht“ selbst festlegen.
// Zur Wahl steht jede Seite aus der Seitenliste (config/navigation.js); die Reihenfolge der Plätze ist die auf der
// Startseite. Server: /api/startseite (Backend/startseite/startseiteRoutes.js), Lesen und Schreiben über
// utils/startseiteBeliebt.js.
import React, { useEffect, useMemo, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { NAV_CATEGORIES, showcaseLinks } from "../../config/navigation.js";
import { ANZAHL, VORGABE, beliebteIds, ladeBeliebt, speichereBeliebt } from "../../utils/startseiteBeliebt.js";

const feld = "w-full h-10 rounded-lg bg-black/30 border border-line px-3 text-sm text-white focus:border-accent focus:outline-none";

export default function StartseitePanel() {
  const links = useMemo(() => showcaseLinks(), []);
  const byId = useMemo(() => Object.fromEntries(links.map((l) => [l.id, l])), [links]);
  const gruppen = useMemo(
    () => NAV_CATEGORIES.map((c) => ({ label: c.label, links: links.filter((l) => l.category === c.key) })).filter((g) => g.links.length),
    [links],
  );
  const auffuellen = (ids) => beliebteIds(ids, (id) => Boolean(byId[id]));
  const [plaetze, setPlaetze] = useState(null); // vier Kennungen, null = lädt
  const [eigene, setEigene] = useState(false); // steht auf dem Server eine eigene Auswahl?
  const [busy, setBusy] = useState(false);
  const [meldung, setMeldung] = useState(null); // { text, gut }

  useEffect(() => {
    ladeBeliebt()
      .then((ids) => { setPlaetze(auffuellen(ids)); setEigene(Boolean(ids)); })
      .catch((e) => { setPlaetze(auffuellen(null)); setMeldung({ text: `Auswahl nicht lesbar (${e.message}). Gezeigt wird die Vorgabe.`, gut: false }); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const setze = (i, id) => { setMeldung(null); setPlaetze((alt) => alt.map((x, k) => (k === i ? id : x))); };
  const sichern = async (ids, text) => {
    setBusy(true);
    setMeldung(null);
    try {
      const neu = await speichereBeliebt(ids);
      setPlaetze(auffuellen(neu));
      setEigene(Boolean(neu));
      setMeldung({ text, gut: true });
    } catch (e) {
      setMeldung({ text: e.message, gut: false });
    }
    setBusy(false);
  };

  if (!plaetze) return <p className="text-sm text-white/40">Lädt …</p>;

  return (
    <div className="rounded-lg border border-line bg-surface/80 p-5">
      <h3 className="text-xs font-bold uppercase tracking-wider text-white/40">Karten unter „Am meisten besucht“</h3>
      <p className="mt-2 max-w-2xl text-sm text-white/60">
        Diese vier Seiten stehen auf der Startseite, in dieser Reihenfolge. Die Überschrift bleibt „Am meisten besucht“.
        {eigene ? "" : " Gerade gilt die Vorgabe."}
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {plaetze.map((id, i) => (
          <label key={i} className="block">
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/40">Platz {i + 1}</span>
            <select className={feld} value={id} onChange={(e) => setze(i, e.target.value)}>
              {gruppen.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.links.map((l) => (
                    // Eine Seite steht nur einmal auf der Startseite: auf den anderen Plätzen Gewähltes ist gesperrt
                    <option key={l.id} value={l.id} disabled={l.id !== id && plaetze.includes(l.id)}>{l.label}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <span className="mt-1.5 block text-xs text-white/40">{byId[id]?.to}</span>
          </label>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy || plaetze.length !== ANZAHL} onClick={() => sichern(plaetze, "Gespeichert. Die Startseite zeigt die neue Auswahl beim nächsten Laden.")}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover disabled:bg-white/5 disabled:text-white/30">
          <Save size={15} /> <span>{busy ? "Speichert …" : "Speichern"}</span>
        </button>
        <button type="button" disabled={busy || !eigene} onClick={() => sichern([], "Zurückgesetzt. Es gilt wieder die Vorgabe.")}
          className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-semibold text-white/70 transition-colors hover:bg-white/5 hover:text-white disabled:text-white/25 disabled:hover:bg-transparent">
          <RotateCcw size={15} /> <span>Vorgabe wiederherstellen</span>
        </button>
        {meldung && <span role="status" className={`text-sm ${meldung.gut ? "text-emerald-300" : "text-red-300"}`}>{meldung.text}</span>}
      </div>
      <p className="mt-4 text-xs text-white/40">Vorgabe: {VORGABE.map((id) => byId[id]?.label || id).join(", ")}.</p>
    </div>
  );
}
