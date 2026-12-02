// ui/LadenSets.jsx — Sets im Laden vor dem Club (Runde 53): mehrere Stücke zusammen für weniger Kronkorken. Die Liste
// kommt aus dem Katalog des Ladens (/api/laden/katalog → sets), der Preis wie auf dem Server: nur was fehlt, mit Rabatt
// (utils/laden.js setPreis). Gekauft wird mit zwei Klicks (Holen → Preis bestätigen), wie die einzelnen Stücke.
import React, { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { holeKatalog, setPreis } from "../../../utils/laden.js";
import { formatKk } from "../../../config/kronkorken.js";
import { KronkorkenIcon } from "../../../components/kronkorkenZeichen.js";
import { LADEN, TEILE } from "../teile.js";
import { kaufeSetJetzt } from "../ladenKauf.js";

/** Artikel-ID → Name des Stücks im Keller (das erste Stück, das der Artikel freischaltet). */
function namenVonArtikeln() {
  const namen = new Map();
  for (const [platz, stuecke] of Object.entries(LADEN)) {
    for (const [nr, s] of Object.entries(stuecke)) if (!namen.has(s.id)) namen.set(s.id, TEILE[platz]?.[Number(nr) - 1] || s.id);
  }
  return namen;
}

/** @param {{ besitz: Set<string> }} props */
export default function LadenSets({ besitz }) {
  const [katalog, setKatalog] = useState(null); // { sets, artikelVon } oder { fehler }
  const [bestaetigen, setBestaetigen] = useState(null); // Set, dessen Preis gerade bestätigt wird
  const [laeuft, setLaeuft] = useState(false);
  const [text, setText] = useState({});
  const namen = useMemo(namenVonArtikeln, []);
  useEffect(() => {
    let da = true;
    holeKatalog()
      .then((k) => {
        if (!da) return;
        const sets = (k.sets || []).filter((s) => s.teile.every((id) => id.startsWith("pk-")));
        setKatalog({ sets, artikelVon: new Map((k.artikel || []).map((a) => [a.id, a])) });
      })
      .catch(() => da && setKatalog({ fehler: "Die Sets ließen sich gerade nicht laden." }));
    return () => {
      da = false;
    };
  }, []);

  if (!katalog) return <p className="pk-t-leer">Sets werden geladen …</p>;
  if (katalog.fehler) return <p className="pk-t-leer">{katalog.fehler}</p>;
  if (!katalog.sets.length) return <p className="pk-t-leer">Gerade gibt es keine Sets.</p>;

  const holen = async (set) => {
    setLaeuft(true);
    const r = await kaufeSetJetzt(set.id);
    setLaeuft(false);
    setBestaetigen(null);
    setText((t) => ({ ...t, [set.id]: r.ok ? "Gekauft — alles liegt jetzt in deiner Umkleide." : r.fehler }));
  };

  return (
    <>
      <p className="pk-t-leer">Mehrere Stücke zusammen für weniger Kronkorken. Was du schon hast, zahlst du nicht noch einmal.</p>
      <div className="pk-lh-karten pk-lh-sets">
        {katalog.sets.map((set) => {
          const { fehlen, summe, preis } = setPreis(set, katalog.artikelVon, besitz);
          const komplett = !fehlen.length;
          return (
            <article key={set.id} className={`pk-lh-karte${komplett ? " hat" : ""}`}>
              <span className="pk-lh-was">
                <small>Set · {Math.round(set.rabatt * 100)} % günstiger</small>
                <b>{set.name?.de || set.name}</b>
              </span>
              {/* die Stücke als Bilder (Runde 56) — was man schon hat, mit türkisem Rand */}
              <span className="pk-lh-setbilder" aria-hidden="true">
                {set.teile.map((id) => (
                  <img key={id} src={`/media/laden/${id}.webp`} alt="" loading="lazy" className={besitz.has(id) ? "hat" : ""} />
                ))}
              </span>
              <ul className="pk-lh-setliste">
                {set.teile.map((id) => (
                  <li key={id} className={besitz.has(id) ? "hat" : ""}>
                    {besitz.has(id) && <Check size={12} aria-hidden="true" />}
                    <span>{katalog.artikelVon.get(id)?.name?.de || namen.get(id) || id}</span>
                  </li>
                ))}
              </ul>
              {komplett ? (
                <span className="pk-lh-preis pk-lh-hat">
                  <Check size={13} aria-hidden="true" />Hast du komplett
                </span>
              ) : (
                <span className="pk-lh-preis">
                  <KronkorkenIcon size={13} className="pk-lh-kk" />
                  {formatKk(preis)}
                  {summe > preis && <s>{formatKk(summe)}</s>}
                </span>
              )}
              {!komplett && (bestaetigen === set.id ? (
                <button type="button" className="pk-t-btn pk-t-haupt pk-t-schmal" disabled={laeuft} onClick={() => holen(set)}>
                  <KronkorkenIcon size={13} /><span>{formatKk(preis)} — kaufen</span>
                </button>
              ) : (
                <button type="button" className="pk-t-btn pk-t-schmal" onClick={() => setBestaetigen(set.id)}>
                  <span>Holen</span>
                </button>
              ))}
              {text[set.id] && <small className="pk-lh-saison">{text[set.id]}</small>}
            </article>
          );
        })}
      </div>
    </>
  );
}
