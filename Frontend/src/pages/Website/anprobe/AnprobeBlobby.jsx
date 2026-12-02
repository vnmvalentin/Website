// anprobe/AnprobeBlobby.jsx — Anprobe im Laden für Blobby Volley: der Strand aus dem Spielmenü (ui/MenuBeach.jsx, die
// echten Zeichner) mit diesem Design. Der linke Blob trägt dazu, was man im Spiel sonst gewählt hat.
import { useMemo } from "react";
import MenuBeach from "../../Blobby/ui/MenuBeach.jsx";
import { ZIER, eigeneZier } from "../../Blobby/zier.js";
import { ARTEN, ART_IDS, eigenerLook } from "../../Blobby/designs.js";

export default function AnprobeBlobby({ artikel }) {
  const wahl = useMemo(() => {
    const w = { zier: eigeneZier(), ...eigenerLook() };
    const z = ZIER.findIndex((e) => e.laden === artikel.id);
    if (z > 0) w.zier = z;
    for (const art of ART_IDS) {
      const i = ARTEN[art].liste.findIndex((e) => e.laden === artikel.id);
      if (i > 0) w[art] = i;
    }
    return w;
  }, [artikel.id]);
  return <MenuBeach className="h-full w-full" wahl={wahl} />;
}
