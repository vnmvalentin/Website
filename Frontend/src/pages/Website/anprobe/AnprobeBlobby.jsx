// anprobe/AnprobeBlobby.jsx — Anprobe im Laden für Blobby 3D (seit 4.12.2026, vorher der gemalte Strand von Blobby
// Volley): das 3D-Feld aus dem Spielmenü (ui/MenuStrand3D.jsx, die echten Zeichner) mit diesem Ball oder Platz, zwei
// Übungsgegner spielen, vorn schwebt der eigene Blob mit dem Ball daneben. Ohne 3D (kein WebGL) steht das Katalogbild da.
import { useMemo, useState } from "react";
import MenuStrand3D from "../../Blobby/ui/MenuStrand3D.jsx";
import { ARTEN, eigenerLook } from "../../Blobby/designs.js";
import { eigenerBlob } from "../../Blobby/beach/eigenerBlob.js";

export default function AnprobeBlobby({ artikel }) {
  const [ohne3D, setOhne3D] = useState(false);
  const wahl = useMemo(() => {
    const w = eigenerLook();
    for (const art of ["ball", "platz"]) {
      const i = ARTEN[art].liste.findIndex((e) => e.laden === artikel.id);
      if (i > 0) w[art] = i;
    }
    return w;
  }, [artikel.id]);
  const skin = useMemo(() => eigenerBlob(), []);
  if (ohne3D) return artikel.bild ? <img src={artikel.bild} alt="" className="h-full w-full object-cover" /> : null;
  return <MenuStrand3D className="h-full w-full" skin={skin} wahl={wahl} schauX={100} onOhne3D={() => setOhne3D(true)} />;
}
