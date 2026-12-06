// anprobe/AnprobeGarden.jsx — Anprobe im Laden für die Virtual Farm, je nach Art des Designs:
//   Kostüm / Fellmuster  die Katze groß auf der Wiese, wippend wie in der Umkleide
//   Tier-Thema           acht Tierarten im Thema, die auf der Stelle laufen (beide Laufbilder im Wechsel)
//   Hut                  die eigene Katze (zuletzt in der Farm getragen) mit dem Hut, gezeichnet wie im Spiel
//   Deko-Paket           drei Bilder zum Durchblättern: alle Stücke, der Schuppen, der Briefkasten
import { useEffect, useRef, useState } from "react";
import { versionedAsset } from "../../GardenGame/engine/assetVersion";
import { zeichneHut } from "../../GardenGame/engine/huete.js";
import { STANDARD_SKIN, normalisiereSkin } from "../../GardenGame/ui/wardrobe.js";

const TIERE = ["kuh", "huhn", "schaf", "drache", "einhorn", "hund", "katze", "schwein"];
const HUT = { "gf-hut-erdbeere": "erdbeermuetze", "gf-hut-imker": "imkerhut" };
const WIESE = "#6fae5c";

function eigenerSkin() {
  try {
    return normalisiereSkin(JSON.parse(localStorage.getItem("garden_appearance") || "null")?.skin);
  } catch {
    return STANDARD_SKIN;
  }
}

function Katze({ src }) {
  return (
    <div className="flex h-full w-full items-end justify-center pb-[9%]" style={{ background: WIESE }}>
      <style>{"@keyframes ladenAnprobeWippen { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-2.5%) } }"}</style>
      <img src={versionedAsset(src)} alt="" draggable={false} className="h-[74%] w-auto motion-reduce:!animate-none"
        style={{ imageRendering: "pixelated", animation: "ladenAnprobeWippen 1.1s steps(2) infinite" }} />
    </div>
  );
}

function Tiere({ thema }) {
  const [schritt, setSchritt] = useState(1);
  useEffect(() => {
    // Die Farm-Tiere laufen wie im Spiel immer (04.12.); nur die eigene Wahl „Bewegung reduzieren: Immer" hält sie an
    if (document.documentElement?.dataset?.bewegung === "reduziert") return undefined;
    const t = setInterval(() => setSchritt((s) => (s === 1 ? 2 : 1)), 320);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="grid h-full w-full grid-cols-4 grid-rows-2 place-items-center gap-2 p-4" style={{ background: WIESE }}>
      {TIERE.map((tier) => (
        <img key={tier} src={versionedAsset(`/garden-assets/animals/${tier}/${thema}-${schritt}.png`)} alt="" draggable={false}
          className="max-h-full max-w-full object-contain" style={{ imageRendering: "pixelated" }} />
      ))}
    </div>
  );
}

function Hut({ hut }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const bild = new Image();
    bild.onload = () => {
      const g = canvas.getContext("2d");
      g.imageSmoothingEnabled = false;
      g.fillStyle = WIESE;
      g.fillRect(0, 0, 800, 600);
      const h = 430, w = (bild.naturalWidth / bild.naturalHeight) * h;
      g.drawImage(bild, 400 - w / 2, 120, w, h);
      zeichneHut(g, hut, 400, 150, w * 0.62);
    };
    bild.src = versionedAsset(eigenerSkin());
  }, [hut]);
  return <canvas ref={ref} width={800} height={600} className="block h-full w-full" />;
}

const DEKO_BILDER = (artikel, thema) => [
  { src: artikel.bild, ganz: true },
  { src: `/garden-assets/world/shed_variants/paket_${thema}.png` },
  { src: `/garden-assets/world/mailbox_variants/paket_${thema}.png` },
];

/** Deko-Paket: großes Bild, darunter drei kleine zum Umschalten (kein automatischer Wechsel). */
function Deko({ artikel, thema }) {
  const bilder = DEKO_BILDER(artikel, thema);
  const [nr, setNr] = useState(0);
  const b = bilder[nr];
  return (
    <div className="relative h-full w-full" style={{ background: "#5f9e4f" }}>
      {b.ganz
        ? <img src={b.src} alt="" className="h-full w-full object-cover" />
        : <img src={versionedAsset(b.src)} alt="" draggable={false} className="absolute inset-0 m-auto max-h-[78%] max-w-[70%] object-contain" style={{ imageRendering: "pixelated" }} />}
      <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-2 rounded-md bg-black/60 p-1.5">
        {bilder.map((x, i) => (
          <button key={x.src} type="button" onClick={() => setNr(i)} aria-label={`Bild ${i + 1} von ${bilder.length}`} aria-pressed={i === nr}
            className={`h-12 w-16 overflow-hidden rounded border-2 ${i === nr ? "border-accent" : "border-white/30 hover:border-white/70"}`} style={{ background: "#5f9e4f" }}>
            <img src={x.ganz ? x.src : versionedAsset(x.src)} alt="" draggable={false} className={`h-full w-full ${x.ganz ? "object-cover" : "object-contain"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function AnprobeGarden({ artikel }) {
  const [, art, ...rest] = artikel.id.split("-");
  const id = rest.join("-");
  if (art === "kostuem") return <Katze src={`/garden-assets/wardrobe/${id}.png`} />;
  if (art === "fell") return <Katze src={`/garden-assets/wardrobe/farmer/${id}.png`} />;
  if (art === "tiere") return <Tiere thema={id} />;
  if (art === "deko") return <Deko artikel={artikel} thema={id} />;
  if (HUT[artikel.id]) return <Hut hut={HUT[artikel.id]} />;
  return <img src={artikel.bild} alt="" className="h-full w-full object-cover" />;
}
