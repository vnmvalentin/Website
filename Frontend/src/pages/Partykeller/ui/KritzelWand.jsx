// ui/KritzelWand.jsx — die Kritzelwand im Klo aus der Nähe: mit Maus oder Finger darauf malen. Jeder Strich geht an
// den Server und von dort an alle (../klo.js, Backend/partykeller/keller.js kritzeln); die Wand im Saal zeigt dasselbe.
import React, { useEffect, useRef, useState } from "react";
import { Eraser, X } from "lucide-react";
import { DICKEN, DICKEN_NAMEN, RADIERER, STIFTE, STIFT_NAMEN as NAMEN, WAND, kuerze, maleAlle } from "../klo.js";

/**
 * @param {{ striche: { p: number[][], f: number, d?: number }[], onStrich: (punkte: number[][], farbe: number, dick: number) => void, onZu: () => void }} props
 *   striche: alles, was an der Wand steht (vom Server)
 */
export default function KritzelWand({ striche, onStrich, onZu }) {
  const canvasRef = useRef(null);
  const [farbe, setFarbe] = useState(0);
  const [dick, setDick] = useState(0); // Strichstärke (Stelle in DICKEN), gilt auch für den Radierer
  const laufend = useRef(null); // Punkte des Strichs, der gerade gezogen wird
  const eigene = useRef([]); // eben gezogene Striche, bis sie vom Server zurückkommen
  const ebene = useRef(null); // die Striche auf eigener Ebene (der Radierer nimmt nur sie weg, nicht die Kacheln)

  const malen = () => {
    const c = canvasRef.current?.getContext("2d");
    if (!c) return;
    if (!ebene.current) {
      ebene.current = document.createElement("canvas");
      ebene.current.width = WAND.pxB;
      ebene.current.height = WAND.pxH;
    }
    const alle = [...striche, ...eigene.current, ...(laufend.current ? [{ p: laufend.current, f: farbe, d: dick }] : [])];
    maleAlle(c, ebene.current, alle, WAND.pxB, WAND.pxH);
  };
  // kommt Neues vom Server, sind die eigenen Striche darin enthalten
  useEffect(() => {
    eigene.current = [];
    malen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [striche]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onZu();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onZu]);

  const punkt = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  const runter = (e) => {
    e.preventDefault();
    canvasRef.current.setPointerCapture?.(e.pointerId);
    laufend.current = [punkt(e)];
    malen();
  };
  const bewegt = (e) => {
    if (!laufend.current) return;
    laufend.current.push(punkt(e));
    malen();
  };
  const hoch = () => {
    if (!laufend.current) return;
    const p = kuerze(laufend.current);
    laufend.current = null;
    eigene.current.push({ p, f: farbe, d: dick });
    onStrich(p, farbe, dick);
    malen();
  };

  return (
    <div
      className="sa-rad"
      role="dialog"
      aria-label="Kritzelwand"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onZu();
      }}
    >
      <div className="pk-tanz-kasten pk-kritzel">
        <b>Kritzelwand</b>
        <canvas ref={canvasRef} width={WAND.pxB} height={WAND.pxH} onPointerDown={runter} onPointerMove={bewegt} onPointerUp={hoch} onPointerCancel={hoch} aria-label="Wand zum Bemalen" />
        <div className="pk-kritzel-stifte pk-kritzel-dicken" role="radiogroup" aria-label="Strichstärke">
          {DICKEN.map((mal, i) => (
            <button key={mal} type="button" role="radio" aria-checked={dick === i} aria-label={DICKEN_NAMEN[i]} title={DICKEN_NAMEN[i]} className={dick === i ? "an" : ""} onClick={() => setDick(i)}>
              <i style={{ width: 4 + i * 5, height: 4 + i * 5, background: farbe === RADIERER ? "#d6d9df" : STIFTE[farbe] === "#16131a" ? "#f1f1f5" : STIFTE[farbe] }} />
            </button>
          ))}
        </div>
        <div className="pk-kritzel-stifte" role="radiogroup" aria-label="Stift">
          {STIFTE.map((f, i) => (
            <button key={f} type="button" role="radio" aria-checked={farbe === i} aria-label={NAMEN[i]} title={NAMEN[i]} className={farbe === i ? "an" : ""} style={{ background: f }} onClick={() => setFarbe(i)} />
          ))}
          <button type="button" role="radio" aria-checked={farbe === RADIERER} aria-label="Radierer" title="Radierer" className={`pk-kritzel-radierer${farbe === RADIERER ? " an" : ""}`} onClick={() => setFarbe(RADIERER)}>
            <Eraser size={17} />
          </button>
          <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost" onClick={onZu}>
            <X size={15} /><span>Fertig</span>
          </button>
        </div>
        <small>Was hier steht, sehen alle im Saal — und es bleibt, solange der Saal offen ist.</small>
      </div>
    </div>
  );
}
