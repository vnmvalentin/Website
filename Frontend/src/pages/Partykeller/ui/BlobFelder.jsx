// ui/BlobFelder.jsx — der Blob selbst in der Umkleide des Partykellers: Farbe, Gesicht, Muster, Hut, Outfit, Accessoire
// (Listen aus Worldflip/skins.js, derselbe Blob wie dort). Seit dem 29.11.2026 (Nutzer: „nicht zwei Umkleiden mit
// verschiedenen Sachen“) steht das hier zusammen mit den Party-Sachen, und jede Wahl sitzt sofort an der Figur — die
// Musik läuft dabei weiter. Den Namen ändert man oben im Menü.
import React from "react";
import { Link } from "react-router-dom";
import { LADEN_BLOB, SKIN_ACCESSOIRES, SKIN_COLORS, SKIN_FACES, SKIN_HATS, SKIN_MUSTER, SKIN_OUTFITS, farbeErlaubt, waehlbareAccessoires, waehlbareHuete, waehlbareMuster, waehlbareOutfits } from "../../Worldflip/skins.js";
import { ladenSichtbar, useLadenBesitz } from "../../../utils/ladenBesitz.js";
import { Wahl } from "../../Spieleabend/ui/Umkleide.jsx";

/** @param {{ skin: object, onBlob: (teil: object) => void }} props — onBlob: Teil des Blobs ändern ({ c } | { h } …) */
export default function BlobFelder({ skin, onBlob }) {
  const besitz = useLadenBesitz("worldflip");
  const fehlt = LADEN_BLOB.some((id) => !besitz.has(id));
  const muster = waehlbareMuster(besitz);
  return (
    <section className="pk-blobfelder">
      <span className="pk-t-label">Dein Blob</span>
      <div className="sa-farben" role="radiogroup" aria-label="Farbe">
        {SKIN_COLORS.map((c, i) => [c, i]).filter(([, i]) => farbeErlaubt(i, besitz)).map(([c, i]) => (
          <button key={c.name} type="button" title={c.name} aria-label={c.name} aria-pressed={skin.c === i} style={{ background: c.css || c.hex }} onClick={() => onBlob({ c: i })} />
        ))}
      </div>
      <Wahl titel="Gesicht" namen={SKIN_FACES} wert={skin.f} onWert={(f) => onBlob({ f })} />
      {muster.length > 1 && <Wahl titel="Muster" namen={SKIN_MUSTER} wert={skin.m || 0} erlaubt={muster} onWert={(m) => onBlob({ m })} />}
      <Wahl titel="Hut" namen={SKIN_HATS} wert={skin.h || 0} erlaubt={waehlbareHuete(besitz)} onWert={(h) => onBlob({ h })} />
      <Wahl titel="Outfit" namen={SKIN_OUTFITS} wert={skin.o || 0} erlaubt={waehlbareOutfits(besitz)} onWert={(o) => onBlob({ o })} />
      <Wahl titel="Accessoire" namen={SKIN_ACCESSOIRES} wert={skin.a || 0} erlaubt={waehlbareAccessoires(besitz)} onWert={(a) => onBlob({ a })} />
      {fehlt && ladenSichtbar() && (
        <p className="pk-m-hinweis">
          Muster, weitere Hüte, Outfits und Accessoires gibt es im <Link to="/laden#designs-worldflip" target="_blank" rel="noopener" className="underline underline-offset-2">Laden</Link>.
        </p>
      )}
    </section>
  );
}
