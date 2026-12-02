// ui/BlobWahl.jsx — der eigene Blob im Menü von Blobby 3D: derselbe wie in Worldflip und am Spieleabend (gespeichert in
// den Worldflip-Einstellungen, Worldflip/prefs.js). Farbe, Hut, Gesicht, Outfit, Accessoire, Muster — Laden-Teile nur,
// solange gekauft. Die Wahl trägt sofort die linke Figur am Strand hinter dem Menü (onChange → MenuStrand3D).
import React from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Shuffle } from "lucide-react";
import {
  LADEN_BLOB, SKIN_ACCESSOIRES, SKIN_COLORS, SKIN_FACES, SKIN_HATS, SKIN_MUSTER, SKIN_OUTFITS,
  randomSkin, farbeErlaubt, waehlbareAccessoires, waehlbareHuete, waehlbareMuster, waehlbareOutfits,
} from "../../Worldflip/skins.js";
import { loadPrefs, savePrefs } from "../../Worldflip/prefs.js";
import { ladenSichtbar, useLadenBesitz } from "../../../utils/ladenBesitz.js";

/** Blob speichern (für alle drei Spiele) und geprüft zurückgeben */
function merkeBlob(skin) {
  savePrefs({ ...loadPrefs(), skin });
  return loadPrefs().skin;
}

// Eine Zeile: Titel, ‹ Name ›. erlaubt: wählbare Nummern in Listen-Reihenfolge
function Zeile({ titel, namen, wert, erlaubt, onWert }) {
  const liste = erlaubt || namen.map((_, i) => i);
  const schritt = (d) => {
    const pos = Math.max(0, liste.indexOf(wert));
    onWert(liste[(pos + d + liste.length) % liste.length]);
  };
  return (
    <div className="flex items-center justify-between gap-2 py-1">
      <span className="bv-label shrink-0">{titel}</span>
      <div className="flex items-center gap-1.5 min-w-0">
        <button type="button" className="bv-icon-btn" onClick={() => schritt(-1)} aria-label={`${titel}: vorheriger`}><ChevronLeft size={16} /></button>
        <span className="w-[150px] text-center text-[13px] font-semibold truncate" aria-live="polite">{namen[wert]}</span>
        <button type="button" className="bv-icon-btn" onClick={() => schritt(1)} aria-label={`${titel}: nächster`}><ChevronRight size={16} /></button>
      </div>
    </div>
  );
}

/** @param {{ skin: object, onChange: (skin: object) => void }} props  skin = { c, h, f, m, o, a } */
export default function BlobWahl({ skin, onChange }) {
  const besitz = useLadenBesitz("worldflip");
  const setze = (teil) => onChange(merkeBlob({ ...skin, ...teil }));
  const muster = waehlbareMuster(besitz);
  const fehlt = LADEN_BLOB.some((id) => !besitz.has(id));
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="bv-label">Dein Blob</span>
        <button type="button" className="bv-btn bv-btn-sm bv-btn-ghost" onClick={() => setze(randomSkin())}><Shuffle size={13} />Zufall</button>
      </div>
      <div className="flex flex-wrap gap-1.5 mb-1.5" role="group" aria-label="Farbe">
        {SKIN_COLORS.map((c, i) => [c, i]).filter(([, i]) => farbeErlaubt(i, besitz)).map(([c, i]) => (
          <button
            key={c.name} type="button" title={c.name} aria-label={c.name} aria-pressed={skin.c === i} onClick={() => setze({ c: i })}
            className={`h-7 w-7 rounded-full border-2 border-[var(--bv-ink)] ${skin.c === i ? "ring-2 ring-offset-2 ring-[var(--bv-ink)]" : ""}`}
            style={{ background: c.css || c.hex }}
          />
        ))}
      </div>
      <Zeile titel="Hut" namen={SKIN_HATS} wert={skin.h} erlaubt={waehlbareHuete(besitz)} onWert={(h) => setze({ h })} />
      <Zeile titel="Gesicht" namen={SKIN_FACES} wert={skin.f} onWert={(f) => setze({ f })} />
      <Zeile titel="Outfit" namen={SKIN_OUTFITS} wert={skin.o || 0} erlaubt={waehlbareOutfits(besitz)} onWert={(o) => setze({ o })} />
      <Zeile titel="Accessoire" namen={SKIN_ACCESSOIRES} wert={skin.a || 0} erlaubt={waehlbareAccessoires(besitz)} onWert={(a) => setze({ a })} />
      {muster.length > 1 && <Zeile titel="Muster" namen={SKIN_MUSTER} wert={skin.m || 0} erlaubt={muster} onWert={(m) => setze({ m })} />}
      <p className="text-xs bv-dim mt-1.5">
        Derselbe Blob wie in Worldflip und am Spieleabend.
        {fehlt && ladenSichtbar() && (
          <> Mehr Outfits, Accessoires, Hüte und Muster gibt es im <Link to="/laden#designs-worldflip" className="underline underline-offset-2">Laden</Link>.</>
        )}
      </p>
    </div>
  );
}
