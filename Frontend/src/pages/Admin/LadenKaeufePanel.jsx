// LadenKaeufePanel.jsx — Admin-Reiter „Käufe“: der Zahlverlauf. Zwei Ansichten: „Nach Person“ (je Konto, was es
// bezahlt hat, wie viel und wann zuletzt) und „Alle Zahlungen“ (jede Zahlung mit Zeitpunkt, Twitch-Name bzw. Name des
// Kontos, was und Betrag). Erstattete Zahlungen sind markiert und zählen nicht in die Summen.
// Quellen: der Laden (Designs, Unterstützer-Beiträge; GET /api/laden/admin/kaeufe, Backend/laden/adminGeschenke.js) und
// seit 26.11.2026 die Monatszahlungen der Abos — VIP-Pass des Partykellers und Streamer-Abo (GET
// /api/billing/admin/zahlungen, Backend/billing/adminGrants.js; der Server gleicht dafür mit Stripe ab).
// Nur lesen — erstattet wird im Stripe-Dashboard.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";

const zeit = (ms) => new Date(ms).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const tag = (ms) => new Date(ms).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
const uhrzeit = (ms) => new Date(ms).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const euro = (cent) => (Number(cent || 0) / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
const feld = "w-full h-10 rounded-lg bg-black/30 border border-line px-3 text-sm text-white placeholder:text-white/30 focus:border-accent focus:outline-none";
const anzahl = (n, eins, viele) => `${n || 0} ${n === 1 ? eins : viele}`;
const ARTEN = [["alle", "Alles"], ["laden", "Laden"], ["vip", "VIP-Pass"], ["premium", "Streamer-Abo"]];
const ABO_NAME = { vip: "VIP-Pass (Partykeller)", premium: "Streamer-Abo" };

/** Kauf aus dem Laden → Zeile des Zahlverlaufs */
const ausLaden = (k) => ({
  key: `l-${k.sessionId}`,
  art: "laden",
  person: k.kontoId,
  anzeige: k.twitch || k.name || (k.kontoId === "geloescht" ? "Konto gelöscht" : k.kontoId),
  zweit: k.twitch && k.name && k.name !== k.twitch ? k.name : "",
  // (fuerName: Geschenk an ein anderes Konto — Runde 60)
  was: `${k.typ === "unterstuetzer" ? "Unterstützer-Beitrag" : k.artikelName || k.artikelId}${k.fuerName ? ` (Geschenk für ${k.fuerName})` : ""}`,
  cent: Number(k.betragCent) || 0,
  bezahlt: k.bezahlt,
  zurueck: k.zurueck || 0,
  grund: "erstattet",
  suche: [k.twitch, k.name, k.artikelName, k.artikelId, k.kontoId, k.fuerName],
});
/** Monatszahlung eines Abos → Zeile des Zahlverlaufs (gleiche Person wie im Laden, wenn das Konto bekannt ist) */
const ausAbo = (z) => ({
  key: `a-${z.rechnung}`,
  art: z.plan,
  person: z.kontoId || `twitch:${z.twitchId || z.rechnung}`,
  anzeige: z.twitch || z.name || (z.twitchId ? `Twitch-ID ${z.twitchId}` : "Unbekannt"),
  zweit: z.twitch && z.name && z.name !== z.twitch ? z.name : "",
  was: ABO_NAME[z.plan] || z.plan,
  cent: Number(z.betragCent) || 0,
  bezahlt: z.bezahlt,
  zurueck: z.zurueck || 0,
  grund: z.grund || "erstattet",
  suche: [z.twitch, z.name, z.twitchId, ABO_NAME[z.plan], "abo"],
});
const zurueckText = (z) => `${z.grund === "rueckbuchung" ? "zurückgebucht" : "erstattet"} ${zeit(z.zurueck)}`;

/** Zahlungen je Person bündeln: neueste Person zuerst; Summe und Anzahl ohne Erstattetes */
function nachPerson(zeilen) {
  const map = new Map();
  for (const z of zeilen) {
    let p = map.get(z.person);
    if (!p) { p = { person: z.person, anzeige: z.anzeige, zweit: z.zweit, zeilen: [], cent: 0, anzahl: 0, zuletzt: 0 }; map.set(z.person, p); }
    p.zeilen.push(z);
    p.zuletzt = Math.max(p.zuletzt, z.bezahlt);
    if (!z.zurueck) { p.cent += z.cent; p.anzahl += 1; }
  }
  return [...map.values()].sort((a, b) => b.zuletzt - a.zuletzt);
}

export default function LadenKaeufePanel() {
  const [d, setD] = useState(null);
  const [abo, setAbo] = useState(null); // { zahlungen, summen, abgleich } oder { fehler }
  const [fehler, setFehler] = useState(null);
  const [suche, setSuche] = useState("");
  const [art, setArt] = useState("alle");
  const [ansicht, setAnsicht] = useState("person"); // 'person' | 'alle'
  const [sortierung, setSortierung] = useState("zuletzt"); // 'zuletzt' | 'summe'
  const [gleicheAb, setGleicheAb] = useState(false);

  const holen = async (pfad) => {
    const r = await fetch(pfad, { credentials: "include" });
    const x = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(x.error || `Fehler ${r.status}`);
    return x;
  };
  const laden = useCallback(async (abgleich = false) => {
    setFehler(null);
    setGleicheAb(abgleich);
    const [l, a] = await Promise.allSettled([holen("/api/laden/admin/kaeufe"), holen(`/api/billing/admin/zahlungen${abgleich ? "?abgleich=1" : ""}`)]);
    if (l.status === "fulfilled") setD(l.value);
    else setFehler(l.reason?.message || "Der Laden ließ sich nicht laden.");
    setAbo(a.status === "fulfilled" ? a.value : { fehler: a.reason?.message || "Die Abo-Zahlungen ließen sich nicht laden." });
    setGleicheAb(false);
  }, []);
  useEffect(() => { laden(); }, [laden]);

  const alleZeilen = useMemo(() => {
    const z = [...(d?.kaeufe || []).map(ausLaden), ...(abo?.zahlungen || []).map(ausAbo)];
    return z.sort((a, b) => b.bezahlt - a.bezahlt);
  }, [d, abo]);
  const zeilen = useMemo(() => {
    const s = suche.trim().toLowerCase();
    return alleZeilen.filter((z) => (art === "alle" || z.art === art) && (!s || z.suche.some((x) => String(x || "").toLowerCase().includes(s))));
  }, [alleZeilen, suche, art]);
  const personen = useMemo(() => {
    const liste = nachPerson(zeilen);
    return sortierung === "summe" ? liste.sort((a, b) => b.cent - a.cent || b.zuletzt - a.zuletzt) : liste;
  }, [zeilen, sortierung]);
  const summen = d?.summen || {};
  const aboSummen = abo?.summen || {};
  const umschalter = (aktiv) => `px-3 py-1.5 rounded-md text-sm font-semibold transition-colors ${aktiv ? "bg-accent text-on-accent" : "text-white/50 hover:text-white"}`;
  const bereit = !!d || !!abo?.zahlungen;

  return (
    <div className="rounded-lg border border-line bg-surface/80 p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-white/40">Zahlverlauf ({bereit ? alleZeilen.length : "…"} Zahlungen)</h3>
        <button type="button" onClick={() => laden(false)} className="inline-flex items-center gap-1 text-xs text-white/50 hover:text-white"><RefreshCw size={13} /> <span>Neu laden</span></button>
      </div>
      {bereit && (
        <p className="mb-1 text-xs text-white/50">
          Gültige Zahlungen: {anzahl(summen.artikel?.anzahl, "Design", "Designs")} für {euro(summen.artikel?.cent)} · {anzahl(summen.unterstuetzer?.anzahl, "Beitrag", "Beiträge")} für {euro(summen.unterstuetzer?.cent)} · {anzahl(aboSummen.vip?.anzahl, "Monat", "Monate")} VIP-Pass für {euro(aboSummen.vip?.cent)} · {anzahl(aboSummen.premium?.anzahl, "Monat", "Monate")} Streamer-Abo für {euro(aboSummen.premium?.cent)}
        </p>
      )}
      <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/40">
        {abo?.fehler ? (
          <span className="text-red-300">{abo.fehler}</span>
        ) : abo?.abgleich?.aktiv === false ? (
          <span>Abo-Zahlungen: Stripe ist hier nicht eingerichtet — gezeigt wird nur, was gespeichert ist.</span>
        ) : abo?.abgleich ? (
          <span className={abo.abgleich.fehler ? "text-red-300" : ""}>{abo.abgleich.fehler || (abo.abgleich.um ? `Abo-Zahlungen zuletzt mit Stripe abgeglichen um ${uhrzeit(abo.abgleich.um)}.` : "")}</span>
        ) : null}
        {abo?.abgleich?.aktiv && (
          <button type="button" disabled={gleicheAb} onClick={() => laden(true)} className="font-semibold text-accent hover:underline disabled:text-white/30">
            {gleicheAb ? "Gleiche ab …" : "Jetzt mit Stripe abgleichen"}
          </button>
        )}
      </p>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg border border-line bg-black/30 p-1" role="group" aria-label="Ansicht">
          <button type="button" aria-pressed={ansicht === "person"} onClick={() => setAnsicht("person")} className={umschalter(ansicht === "person")}>Nach Person</button>
          <button type="button" aria-pressed={ansicht === "alle"} onClick={() => setAnsicht("alle")} className={umschalter(ansicht === "alle")}>Alle Zahlungen</button>
        </div>
        <div className="inline-flex rounded-lg border border-line bg-black/30 p-1" role="group" aria-label="Art der Zahlung">
          {ARTEN.map(([id, name]) => (
            <button key={id} type="button" aria-pressed={art === id} onClick={() => setArt(id)} className={umschalter(art === id)}>{name}</button>
          ))}
        </div>
        <input type="search" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Suchen: Twitch-Name oder Design" aria-label="Zahlverlauf durchsuchen" className={`${feld} max-w-xs flex-1 min-w-[12rem]`} />
        {ansicht === "person" && (
          <select value={sortierung} onChange={(e) => setSortierung(e.target.value)} aria-label="Sortierung" className={`${feld.replace("w-full ", "")} w-auto`}>
            <option value="zuletzt">Letzte Zahlung zuerst</option>
            <option value="summe">Höchste Summe zuerst</option>
          </select>
        )}
      </div>

      {fehler && <p role="alert" className="mb-3 text-sm text-red-300">{fehler}</p>}
      {!bereit ? (fehler ? null : <p className="text-sm text-white/40">Lädt …</p>) : zeilen.length === 0 ? (
        <p className="text-sm text-white/40">{suche || art !== "alle" ? "Nichts gefunden." : "Noch keine Zahlungen."}</p>
      ) : ansicht === "person" ? (
        <ul className="divide-y divide-white/5">
          {personen.map((p) => (
            <li key={p.person} className="py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span>
                  <span className="font-semibold text-white">{p.anzeige}</span>
                  {p.zweit ? <span className="text-sm text-white/40"> · {p.zweit}</span> : null}
                </span>
                <span className="text-sm tabular-nums text-white/60">
                  {p.anzahl} {p.anzahl === 1 ? "Zahlung" : "Zahlungen"} · <span className="font-semibold text-white">{euro(p.cent)}</span> · zuletzt {tag(p.zuletzt)}
                </span>
              </div>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {p.zeilen.map((z) => (
                  <li key={z.key} title={`${zeit(z.bezahlt)}${z.zurueck ? ` · ${zurueckText(z)}` : ""}`}
                    className={`rounded-md border px-2 py-1 text-xs ${z.zurueck ? "border-red-500/25 text-white/40 line-through" : "border-line bg-black/20 text-white/80"}`}>
                    {z.was} <span className="tabular-nums text-white/40">{euro(z.cent)} · {tag(z.bezahlt)}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-white/40">
              <tr><th className="py-2 pr-4 font-bold">Wann</th><th className="py-2 pr-4 font-bold">Wer</th><th className="py-2 pr-4 font-bold">Was</th><th className="py-2 text-right font-bold">Betrag</th></tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {zeilen.map((z) => (
                <tr key={z.key} className={z.zurueck ? "text-white/40" : "text-white/80"}>
                  <td className="whitespace-nowrap py-2 pr-4 tabular-nums">{zeit(z.bezahlt)}</td>
                  <td className="py-2 pr-4">
                    <span className="font-semibold text-white">{z.anzeige}</span>
                    {z.zweit ? <span className="text-white/40"> · {z.zweit}</span> : null}
                  </td>
                  <td className="py-2 pr-4">
                    {z.was}
                    {z.zurueck ? <span className="ml-2 rounded bg-red-500/15 px-1.5 py-0.5 text-xs font-semibold text-red-300">{zurueckText(z)}</span> : null}
                  </td>
                  <td className={`whitespace-nowrap py-2 text-right tabular-nums ${z.zurueck ? "line-through" : ""}`}>{euro(z.cent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-white/40">
        Von Hand vergebene Designs und Abos stehen in den Reitern „Designs“ und „Abos“, nicht hier: Sie sind keine Zahlung. Abos erscheinen mit jeder bezahlten Monatsrechnung. Gezeigt werden je die letzten 500 Zahlungen.
      </p>
    </div>
  );
}
