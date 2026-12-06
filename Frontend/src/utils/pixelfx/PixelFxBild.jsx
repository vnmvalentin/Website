// utils/pixelfx/PixelFxBild.jsx — ein pixelfx-Effekt als eigenes kleines Bild in einem Fenster (Brutmaschine,
// Auftragsbrett, Karten). Spielt einmal ab (oder als Schleife) und meldet das Ende über onFertig.
//
// Die Leinwand ist so groß wie der Effekt mal `massstab` (CSS-Pixel je Effektpunkt) und wird hart vergrößert.
// Liegt sie über etwas, nimmt sie keine Klicks an (pointer-events: none), damit Knöpfe darunter bedienbar bleiben.

import { useEffect, useRef } from "react";
import { Filmstreifen } from "./abspielen.js";

export default function PixelFxBild({
    effekt, optionen, massstab = 3, fps, onFertig, className = "", style, beschreibung,
}) {
    const ref = useRef(null);
    const fertigRef = useRef(onFertig);
    useEffect(() => { fertigRef.current = onFertig; }, [onFertig]);
    // Optionen kommen oft als neues Objekt je Render — verglichen wird der Inhalt
    const optionenText = JSON.stringify(optionen || {});
    const [w, h] = effekt?.meta?.size || [1, 1];
    const [ox, oy] = effekt?.meta?.origin || [0, 0];

    useEffect(() => {
        const leinwand = ref.current;
        if (!leinwand || !effekt?.meta) return undefined;
        const ctx = leinwand.getContext("2d");
        if (!ctx) return undefined;
        // Schärfe auf hochauflösenden Schirmen: Rückfläche in echten Bildpunkten
        const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
        const k = massstab * dpr;
        leinwand.width = Math.round(w * k);
        leinwand.height = Math.round(h * k);
        const streifen = new Filmstreifen(effekt, JSON.parse(optionenText), { fps });
        let t = 0;
        let vorher = performance.now();
        let raf = 0;
        let aus = false;
        const bild = (jetzt) => {
            if (aus) return;
            // Nach einem Tab-Wechsel nicht alles auf einmal nachholen
            t += Math.min(0.1, Math.max(0, (jetzt - vorher) / 1000));
            vorher = jetzt;
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, leinwand.width, leinwand.height);
            streifen.male(ctx, t, ox * k, oy * k, k);
            if (streifen.vorbei(t)) {
                fertigRef.current?.();
                return;
            }
            raf = requestAnimationFrame(bild);
        };
        raf = requestAnimationFrame(bild);
        return () => { aus = true; cancelAnimationFrame(raf); };
    }, [effekt, optionenText, massstab, fps, w, h, ox, oy]);

    return (
        <canvas
            ref={ref}
            className={className}
            role={beschreibung ? "img" : undefined}
            aria-label={beschreibung || undefined}
            aria-hidden={beschreibung ? undefined : true}
            style={{ width: w * massstab, height: h * massstab, imageRendering: "pixelated", pointerEvents: "none", ...style }}
        />
    );
}
