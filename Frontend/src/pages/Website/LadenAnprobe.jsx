// pages/Website/LadenAnprobe.jsx — „Anprobieren“ im Laden: ein Fenster, das ein Design so zeigt, wie es im Spiel
// aussieht — mit den echten Zeichnern des Spiels und, wo es geht, an der eigenen Figur. Die Teile je Spiel
// (anprobe/Anprobe<Spiel>.jsx) werden erst beim Öffnen nachgeladen, damit der Laden selbst leicht bleibt.
// Solange ein Teil lädt oder wenn ein Spiel keinen hat, steht das Bild aus dem Katalog da.
import { Suspense, lazy } from "react";
import { Dialog } from "../../components/ui";

const TEILE = {
  blobby: lazy(() => import("./anprobe/AnprobeBlobby.jsx")),
  "flick-soccer": lazy(() => import("./anprobe/AnprobeFlick.jsx")),
  worldflip: lazy(() => import("./anprobe/AnprobeWorldflip.jsx")),
  garden: lazy(() => import("./anprobe/AnprobeGarden.jsx")),
};

/**
 * @param {object} props
 * @param {object|null} props.artikel   das Design aus dem Katalog; null = Fenster zu
 * @param {React.ReactNode} [props.footer]  Knöpfe unten (Kaufen, Wunschliste)
 */
export default function LadenAnprobe({ artikel, onClose, t, lang, footer }) {
  const Teil = artikel ? TEILE[artikel.spiel] : null;
  const bild = artikel?.bild ? <img src={artikel.bild} alt="" className="h-full w-full object-cover" /> : null;
  return (
    <Dialog open={Boolean(artikel)} onClose={onClose} kicker={t.anprobeKicker} title={artikel ? artikel.name[lang] || artikel.name.de : ""} width="lg" footer={footer}>
      {artikel && (
        <>
          <div className="aspect-[4/3] overflow-hidden rounded-md border border-line bg-black">
            {Teil ? <Suspense fallback={bild}><Teil key={artikel.id} artikel={artikel} /></Suspense> : bild}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-white/60">{t.anprobeHinweis[artikel.spiel] || t.anprobeHinweis.sonst}</p>
        </>
      )}
    </Dialog>
  );
}
