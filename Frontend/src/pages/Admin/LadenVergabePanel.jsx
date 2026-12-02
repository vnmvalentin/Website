// LadenVergabePanel.jsx — Admin-Reiter „Designs“: Designs aus dem Laden von Hand vergeben (Twitch-Name, Designs, Notiz)
// und wieder nehmen. Server: /api/laden/admin/geschenke (Backend/laden/adminGeschenke.js). Eine Vergabe kostet nichts
// und hat mit Stripe nichts zu tun. Gegenstück zum Reiter „Abos“ (AboVergabePanel.jsx).
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Gift, Trash2, RefreshCw } from "lucide-react";
import { bestaetige } from "../../utils/rueckfrage.js";

async function senden(method, pfad = "", body) {
  const r = await fetch(`/api/laden/admin/geschenke${pfad}`, {
    method, credentials: "include", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || `Fehler ${r.status}`);
  return d;
}

const datum = (ms) => new Date(ms).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
const feld = "w-full h-10 rounded-lg bg-black/30 border border-line px-3 text-sm text-white placeholder:text-white/30 focus:border-accent focus:outline-none";
// Wie die Spiele im Laden heißen (Kennungen wie `spiel` im Katalog)
const SPIEL_NAME = { "flick-soccer": "Flick Soccer", worldflip: "Worldflip & Spieleabend", blobby: "Blobby Volley", garden: "Virtual Farm" };

export default function LadenVergabePanel() {
  const [d, setD] = useState(null);
  const [login, setLogin] = useState("");
  const [notiz, setNotiz] = useState("");
  const [gewaehlt, setGewaehlt] = useState(() => new Set());
  const [busy, setBusy] = useState(false);
  const [meldung, setMeldung] = useState(null); // { text, gut }

  const laden = useCallback(() => senden("GET").then(setD).catch((e) => setMeldung({ text: e.message, gut: false })), []);
  useEffect(() => { laden(); }, [laden]);

  const tu = async (fn, text) => {
    setBusy(true);
    setMeldung(null);
    try {
      const x = await fn();
      setD(x);
      setMeldung({ text: typeof text === "function" ? text(x) : text, gut: true });
      return true;
    } catch (e) {
      setMeldung({ text: e.message, gut: false });
      return false;
    } finally {
      setBusy(false);
    }
  };

  // Designs nach Spiel, in der Reihenfolge des Katalogs
  const gruppen = useMemo(() => {
    const m = new Map();
    for (const a of d?.artikel || []) {
      if (!m.has(a.spiel)) m.set(a.spiel, []);
      m.get(a.spiel).push(a);
    }
    return [...m.entries()];
  }, [d]);
  const nameVon = useMemo(() => new Map((d?.artikel || []).map((a) => [a.id, a.name?.de || a.id])), [d]);

  const schalte = (ids, an) => setGewaehlt((alt) => {
    const neu = new Set(alt);
    for (const id of ids) { if (an) neu.add(id); else neu.delete(id); }
    return neu;
  });

  const vergeben = async (e) => {
    e.preventDefault();
    const ok = await tu(
      () => senden("POST", "", { login, artikelIds: [...gewaehlt], notiz }),
      (x) => `${x.neu.name}: ${x.neu.vergeben} Design${x.neu.vergeben === 1 ? "" : "s"} vergeben${x.neu.schon ? `, ${x.neu.schon} hatte die Person schon` : ""}.`,
    );
    if (ok) { setLogin(""); setNotiz(""); setGewaehlt(new Set()); }
  };

  const geschenke = d?.geschenke || [];

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-line bg-surface/80 p-5 space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-white/40">Designs vergeben</h3>
        <p className="text-sm text-white/60 max-w-2xl">
          Gib einen Twitch-Namen ein und wähle die Designs. Die Person hat sie sofort, ohne zu bezahlen, und bekommt einen Hinweis in die Glocke.
          Designs hängen am Konto der Website: die Person muss sich schon einmal mit Twitch angemeldet haben.
        </p>
        <form className="space-y-4" onSubmit={vergeben}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-semibold text-white/70 mb-1.5">Twitch-Name</span>
              <input className={feld} value={login} maxLength={26} autoComplete="off" spellCheck={false} placeholder="z. B. maxmustermann"
                onChange={(e) => setLogin(e.target.value.trim())} />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-white/70 mb-1.5">Notiz (nur für dich, optional)</span>
              <input className={feld} value={notiz} maxLength={120} placeholder="z. B. Gewinn vom Giveaway" onChange={(e) => setNotiz(e.target.value)} />
            </label>
          </div>

          {!d ? <p className="text-sm text-white/40">Lädt …</p> : gruppen.map(([spiel, artikel]) => {
            const ids = artikel.map((a) => a.id);
            const alle = ids.every((id) => gewaehlt.has(id));
            return (
              <fieldset key={spiel} className="rounded-lg border border-line p-3">
                <legend className="px-1.5 text-xs font-bold text-white/70">{SPIEL_NAME[spiel] || spiel}</legend>
                <button type="button" onClick={() => schalte(ids, !alle)} className="mb-2 text-xs font-semibold text-accent-soft hover:text-white">
                  {alle ? "Alle abwählen" : `Alle ${ids.length} wählen`}
                </button>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1.5">
                  {artikel.map((a) => (
                    <label key={a.id} className="flex items-center gap-2 text-sm text-white/80 cursor-pointer">
                      <input type="checkbox" className="w-4 h-4 accent-violet-500 shrink-0" checked={gewaehlt.has(a.id)} onChange={(e) => schalte([a.id], e.target.checked)} />
                      <span className="truncate">{a.name?.de || a.id}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          })}

          <button type="submit" disabled={busy || login.length < 3 || gewaehlt.size === 0}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-accent hover:bg-accent-hover text-sm font-semibold text-on-accent disabled:bg-white/5 disabled:text-white/30">
            <Gift size={15} /> {gewaehlt.size ? `${gewaehlt.size} Design${gewaehlt.size === 1 ? "" : "s"} vergeben` : "Designs vergeben"}
          </button>
        </form>
        {meldung && <p role="status" className={`text-sm ${meldung.gut ? "text-emerald-300" : "text-red-300"}`}>{meldung.text}</p>}
      </div>

      <div className="rounded-lg border border-line bg-surface/80 p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white/40">Vergebene Designs ({geschenke.length})</h3>
          <button type="button" onClick={laden} className="inline-flex items-center gap-1 text-xs text-white/50 hover:text-white"><RefreshCw size={13} /> Neu laden</button>
        </div>
        {!d ? <p className="text-sm text-white/40">Lädt …</p> : geschenke.length === 0 ? (
          <p className="text-sm text-white/40">Noch nichts vergeben.</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {geschenke.map((g) => (
              <li key={`${g.kontoId}:${g.artikelId}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-white truncate">{g.login || g.name || g.kontoId}</span>
                  <span className="block text-xs text-white/50 truncate">{nameVon.get(g.artikelId) || g.artikelId} · seit {datum(g.seit)}{g.notiz ? ` · ${g.notiz}` : ""}</span>
                </span>
                <button type="button" disabled={busy} title="Vergabe entfernen" aria-label={`${nameVon.get(g.artikelId) || g.artikelId} von ${g.login || g.name || g.kontoId} entfernen`}
                  onClick={async () => (await bestaetige({ text: `${nameVon.get(g.artikelId) || g.artikelId} von ${g.login || g.name || g.kontoId} wirklich entfernen?`, gefaehrlich: true })) && tu(() => senden("DELETE", `/${encodeURIComponent(g.kontoId)}/${encodeURIComponent(g.artikelId)}`), "Entfernt.")}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-white/40 hover:text-red-300 hover:bg-red-500/10 disabled:opacity-40">
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-white/40 mt-3">Hat die Person dasselbe Design auch gekauft, bleibt es ihr nach dem Entfernen erhalten.</p>
      </div>
    </div>
  );
}
