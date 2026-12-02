// anprobe/AnprobeWorldflip.jsx — Anprobe im Laden für Worldflip und den Spieleabend: der EIGENE Blob (Farbe, Gesicht und
// alles Übrige aus den Worldflip-Einstellungen) mit diesem Hut, Muster, Outfit oder Accessoire, in der Vorschau des Skin-Editors.
import { useMemo } from "react";
import { SkinPreview } from "../../Worldflip/components/SkinEditor.jsx";
import { LADEN_ACCESSOIRES, LADEN_FARBEN, LADEN_HUETE, LADEN_MUSTER, LADEN_OUTFITS } from "../../Worldflip/skins.js";
import { loadPrefs } from "../../Worldflip/prefs.js";

const nummer = (liste, id) => Number(Object.keys(liste).find((k) => liste[k] === id));

export default function AnprobeWorldflip({ artikel }) {
  const skin = useMemo(() => {
    const eigen = loadPrefs().skin;
    const teile = { c: LADEN_FARBEN, h: LADEN_HUETE, m: LADEN_MUSTER, o: LADEN_OUTFITS, a: LADEN_ACCESSOIRES };
    const skin = { ...eigen };
    for (const [feld, liste] of Object.entries(teile)) {
      const n = nummer(liste, artikel.id);
      if (Number.isInteger(n)) skin[feld] = n;
    }
    return skin;
  }, [artikel.id]);
  return (
    <div className="h-full w-full bg-[#2a2338]">
      <SkinPreview skin={skin} className="block h-full w-full" />
    </div>
  );
}
