// TileCard.jsx — die Vorschau-Karte der Seite: Bild (bei mehreren: Überblendung), Titel, kurzer Text. Startseite,
// Türen und Übersichtsseiten (/fun, /clash, /community, /tools) nutzen genau diese Karte.
//
// Die Karte liegt flach: Seit 21.11.2026 neigt sie sich nicht mehr unter dem Zeiger (Wunsch des Betreibers), die
// Klassen heißen aus der Zeit davor noch tile3d. Beim Erscheinen steigt sie leicht auf (.tile3d-in, Verzögerung
// über `index`). Bewusst ohne Leuchten und ohne Vergrößern; bei "Bewegung reduzieren" entfallen Einblenden und
// Bildwechsel. Die ganze Fläche ist der Link.
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ExternalLink } from "lucide-react";
import { useBarrierefrei } from "../utils/barrierefrei.js";

const ROTATE_MS = 3200;
const SHOW_MS = 1400; // Diashow beim Überfahren (hoverShow): so lange steht ein Bild

// System-Einstellung oder „Bewegung reduzieren: Immer" auf /barrierefreiheit (utils/barrierefrei.js)
function useReducedMotion() {
  return useBarrierefrei().bewegungReduziert;
}

/** Mehrere Bilder: nacheinander überblenden (läuft nur, solange die Karte sichtbar ist) */
function useRotation(count, ref, reduced) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (count < 2 || reduced) return undefined;
    let visible = true;
    const io = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; })
      : null;
    if (io && ref.current) io.observe(ref.current);
    const id = setInterval(() => { if (visible && !document.hidden) setI((x) => (x + 1) % count); }, ROTATE_MS);
    return () => { clearInterval(id); io?.disconnect(); };
  }, [count, ref, reduced]);
  return i;
}

/**
 * Diashow beim Überfahren: in Ruhe steht das erste Bild (Titelbild), unter dem Zeiger oder im Fokus laufen die
 * übrigen durch; danach wieder das Titelbild. Bewusst unabhängig von „Bewegung reduzieren“ — sie folgt der eigenen Maus.
 */
function useHoverShow(count, aktiv) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!aktiv || count < 2) { setI(0); return undefined; }
    setI(1);
    const id = setInterval(() => setI((x) => (x + 1 >= count ? 1 : x + 1)), SHOW_MS);
    return () => clearInterval(id);
  }, [count, aktiv]);
  return i;
}

/**
 * @param to / href   Ziel (intern / extern) — die ganze Karte ist der Link
 * @param images      Vorschaubilder; mehrere werden überblendet
 * @param preview     Live-Vorschau statt Bild (z. B. ein laufendes Overlay): ein Element mit der Klasse .tile3d-live,
 *                    das sich über die Bilder legt — solange es noch lädt, bleiben die Bilder sichtbar
 * @param kicker      kleine Zeile über dem Titel
 * @param icon        Symbol, wenn kein Bild da ist
 * @param size        "sm" (Schnellzugriff), "md" (Standard), "lg" (Türen)
 * @param index       Position im Raster — staffelt das Aufklappen
 * @param color       Farbe der Karte (config/uebersichtLook.js) — dann dunkle Schrift auf farbiger Fläche
 * @param hoverShow   Bilder nicht von selbst wechseln, sondern als Diashow beim Überfahren (erstes Bild = Titelbild)
 */
export default function TileCard({ to, href, onClick, title, text, kicker, images = [], preview, icon: Icon, size = "md", index = 0, color, hoverShow = false, className = "" }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  // Bilder als "src" oder { src, fit } — fit "contain" zeigt das ganze Bild (Overlay-Ausschnitte), sonst füllt es
  const pics = images.filter(Boolean).map((x) => (typeof x === "string" ? { src: x, fit: "cover" } : x));
  const [unterZeiger, setUnterZeiger] = useState(false);
  const selbst = useRotation(hoverShow ? 0 : pics.length, ref, reduced);
  const beimZeigen = useHoverShow(hoverShow ? pics.length : 0, unterZeiger);
  const shown = hoverShow ? beimZeigen : selbst;

  const media = pics.length > 0 || preview ? (
    <div className="tile3d-media">
      {pics.map((p, i) => (
        <img key={p.src} src={p.src} alt="" loading="lazy" draggable={false}
          className={`${i === shown ? "is-on" : ""} ${p.fit === "contain" ? "fit-contain" : p.fit === "streifen" ? "fit-streifen" : ""}`} />
      ))}
      {preview}
      {hoverShow && pics.length > 1 && !preview && (
        <span className={`tile3d-punkte ${unterZeiger ? "is-on" : ""}`} aria-hidden="true">
          {pics.slice(1).map((p, i) => <i key={p.src} className={i + 1 === shown ? "is-on" : ""} />)}
        </span>
      )}
    </div>
  ) : (
    <div className="tile3d-media tile3d-media--icon">{Icon && <Icon size={size === "sm" ? 22 : 34} aria-hidden="true" />}</div>
  );

  const body = (
    <>
      {media}
      <div className="tile3d-body">
        {kicker && <p className="tile3d-kicker">{kicker}</p>}
        <div className="flex items-start justify-between gap-3">
          <h3 className="tile3d-title">{title}</h3>
          {href ? <ExternalLink size={15} className="tile3d-arrow" aria-hidden="true" /> : <ArrowRight size={16} className="tile3d-arrow" aria-hidden="true" />}
        </div>
        {text && size !== "sm" && <p className="tile3d-text">{text}</p>}
      </div>
    </>
  );

  const props = {
    ref,
    onPointerEnter: () => setUnterZeiger(true),
    onPointerLeave: () => setUnterZeiger(false),
    onFocus: () => setUnterZeiger(true),
    onBlur: () => setUnterZeiger(false),
    className: `tile3d tile3d--${size} ${color ? "tile3d--farbe" : ""} ${reduced ? "" : "tile3d-in"} ${className}`,
    style: { animationDelay: `${Math.min(index, 10) * 70}ms`, ...(color ? { "--kachel": color } : null) },
  };
  if (href) return <a href={href} target="_blank" rel="noopener noreferrer" {...props}>{body}</a>;
  if (onClick) return <button type="button" onClick={onClick} {...props}>{body}</button>;
  return <Link to={to} {...props}>{body}</Link>;
}
