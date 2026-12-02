// ui/LukasMesser.jsx — der Kraftmesser am Lukas (seit 27.11.2026, ../lukas.js): ein Balken, der zwischen 0 und 100
// pendelt. Gerechnet aus der Serverzeit (ab und seed vom Server) — derselbe Stand, den der Server beim Schlag nimmt.
// Der Balken wird je Bild direkt gesetzt (kein Neuzeichnen von React bei 60 Bildern je Sekunde).
import React, { useEffect, useRef } from "react";
import { lukasKraft } from "../lukas.js";

/** ab/seed: Runde vom Server; versatz: Ref auf (Serverzeit − Date.now()). */
export default function LukasMesser({ ab, seed, versatz }) {
  const balken = useRef(null);
  const zahl = useRef(null);
  useEffect(() => {
    let raf = 0;
    const lauf = () => {
      const jetzt = Date.now() + (versatz?.current || 0);
      const ruht = jetzt < ab;
      const k = ruht ? 0 : lukasKraft(jetzt - ab, seed);
      if (balken.current) {
        balken.current.style.height = `${k}%`;
        balken.current.style.background = `hsl(${120 - 1.2 * k} 90% 55%)`;
      }
      if (zahl.current) zahl.current.textContent = ruht ? "…" : String(k);
      raf = requestAnimationFrame(lauf);
    };
    raf = requestAnimationFrame(lauf);
    return () => cancelAnimationFrame(raf);
  }, [ab, seed, versatz]);
  return (
    <div className="sa-panel pk-lukas" role="status">
      <b ref={zahl}>…</b>
      <div className="pk-lukas-rohr" aria-label="Kraft">
        <i ref={balken} />
      </div>
      <small>Leertaste: zuschlagen, wenn der Balken oben ist · W/S: Hammer weglegen</small>
    </div>
  );
}
