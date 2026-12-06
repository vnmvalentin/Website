// ui/MenuStrand3D.jsx — hinter dem Hauptmenü von Blobby 3D läuft ein echter Ballwechsel: zwei Übungsgegner (beach/bot.js)
// spielen auf dem 3D-Feld (beach/sim.js + beach/renderBeach.js) gegeneinander. Rechts vorn steht groß der eigene Blob
// (Nutzer 18.11.2026: „im Menü schon seinen eigenen Blob sehen, rechts“), die linke Figur im Spiel trägt ihn auch,
// Ball und Platz die eigene Wahl aus dem Laden — so sieht man im Menü sofort, was man gewählt hat.
// Ohne 3D (kein WebGL) bleibt der Kasten leer; die Seite legt dann den gemalten Strand darunter (onOhne3D).
import React, { useEffect, useRef } from "react";
import { createBeach3D } from "../beach/renderBeach.js";
import { createWorld, stepWorld, netTop, slotsFor, COURTS, TICK_MS } from "../beach/sim.js";
import { createBot, botInput } from "../beach/bot.js";
import { randomSkin } from "../../Worldflip/skins.js";

const SLOTS = slotsFor("1v1");
const { W } = COURTS["1v1"];

// Stand der Welt so, wie ihn renderBeach erwartet (im Spiel kommt er aus dem Schnappschuss, hier direkt aus der Welt)
function standVon(w) {
  const blobs = {};
  for (const s of SLOTS) {
    const b = w.blobs[s];
    blobs[s] = { x: b.x, y: b.y, z: b.z, s: b.s, yaw: b.yaw, pitch: b.pitch, sw: b.swingLeft > 0 ? b.swing : 0 };
  }
  return { blobs, ball: w.ball, netTop: netTop(w), powerup: null, rally: w.phase === "rally" };
}

/**
 * @param {string} className
 * @param {number|((breite: number) => number)} focus  wo die Feldmitte im Bild steht (Anteil der Breite) — rechts neben dem Menü
 * @param {object} skin   eigener Blob ({ c, h, f, m, o, a })
 * @param {object} wahl   { ball, platz } aus dem Laden
 * @param {() => void} onOhne3D  3D ließ sich nicht starten
 * @param {number} [schauX]  wie weit rechts der Bildmitte der eigene Blob schwebt (Ball noch 140 weiter) — schmale Kästen
 *                           wie die Anprobe im Laden brauchen weniger, sonst liegt der Ball außerhalb
 */
export default function MenuStrand3D({ className = "", focus = 0.5, skin = null, wahl = null, onOhne3D, drehbar = false, schauX = 270 }) {
  // Mit der Maus gedreht (Ziehen rechts neben dem Menü); solange niemand zieht, schaut der Blob leicht zur Seite
  const drehRef = useRef(0.35);
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const lage = useRef({ skin, wahl });
  lage.current = { skin, wahl };
  const zeichneRef = useRef(null);
  // Bei reduzierter Bewegung steht das Bild still — eine neue Wahl muss es trotzdem zeigen
  useEffect(() => { zeichneRef.current?.(); }, [skin, wahl]);
  const ohneRef = useRef(onOhne3D);
  ohneRef.current = onOhne3D;

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const drei = createBeach3D(canvas, { mode: "1v1" });
    if (!drei) { ohneRef.current?.(); return undefined; }
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const gegner = randomSkin();
    let welt = createWorld("1v1", 1, 0);
    const bots = SLOTS.map((s) => createBot(s));
    const eingaben = {};
    let breite = Math.max(1, wrap.getBoundingClientRect().width);

    const schritt = () => {
      for (const bot of bots) eingaben[bot.slot] = botInput(welt, bot);
      stepWorld(welt, eingaben);
      // Niemand soll im Menü gewinnen: nach dem Satz von vorn
      if (welt.winner) welt = createWorld("1v1", 1, 0);
    };
    const zeichne = (dt = 16) => {
      const { skin: s, wahl: w } = lage.current;
      // Die Kamera schaut links an der Feldmitte vorbei, dann steht das Feld rechts neben dem Menü
      const f = typeof focus === "function" ? focus(breite) : focus;
      const seit = (0.5 - f) * 1500;
      drei.render(standVon(welt), {
        slots: SLOTS, names: {}, skins: { 1: s, 2: gegner }, ev: welt.ev, ball: w?.ball || 0, platz: w?.platz || 0, dt,
        kamera: { pos: [seit, 290, W + 600], at: [seit, 140, 0] },
        schau: { skin: s, x: seit + schauX, z: W + 120, mass: 2.0, schwebt: true, ball: true, dreh: drehbar ? drehRef.current : undefined },
      });
    };
    zeichneRef.current = () => { zeichne(); zeichne(); };

    const groesse = () => {
      const r = wrap.getBoundingClientRect();
      breite = Math.max(1, r.width);
      drei.setSize(breite, Math.max(1, r.height), window.devicePixelRatio || 1);
      zeichne();
    };
    const ro = new ResizeObserver(groesse);
    ro.observe(wrap);

    // Drehen: in der rechten Bildhälfte ziehen, wo der Blob schwebt — nicht auf Knöpfen, Feldern oder Karten des Menüs
    let zieht = null;
    const runter = (e) => {
      if (!drehbar || e.button > 0 || e.clientX < window.innerWidth * 0.52) return;
      if (e.target.closest?.("button, a, input, select, textarea, summary, label, details, .bv-card, header, nav")) return;
      zieht = { x: e.clientX };
      e.preventDefault();
    };
    const bewegt = (e) => {
      if (!zieht) return;
      drehRef.current += (e.clientX - zieht.x) * 0.011;
      zieht.x = e.clientX;
      if (reduced) zeichne();
    };
    const hoch = () => { zieht = null; };
    window.addEventListener("pointerdown", runter);
    window.addEventListener("pointermove", bewegt);
    window.addEventListener("pointerup", hoch);
    window.addEventListener("pointercancel", hoch);

    let raf = 0;
    let zuletzt = 0;
    let rest = 0;
    const lauf = (jetzt) => {
      raf = requestAnimationFrame(lauf);
      const dt = Math.min(100, zuletzt ? jetzt - zuletzt : 16);
      zuletzt = jetzt;
      rest += dt;
      let n = 0;
      while (rest >= TICK_MS && n < 12) { schritt(); rest -= TICK_MS; n += 1; }
      if (n === 12) rest = 0;
      zeichne(dt);
    };
    if (reduced) {
      // Standbild mitten im Ballwechsel
      for (let i = 0; i < 260; i += 1) { schritt(); if (i % 5 === 0) zeichne(TICK_MS * 5); }
      groesse();
    } else {
      groesse();
      raf = requestAnimationFrame(lauf);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointerdown", runter);
      window.removeEventListener("pointermove", bewegt);
      window.removeEventListener("pointerup", hoch);
      window.removeEventListener("pointercancel", hoch);
      zeichneRef.current = null;
      drei.dispose();
    };
  }, [focus, drehbar, schauX]);

  return (
    <div ref={wrapRef} className={className} aria-hidden="true">
      <canvas ref={canvasRef} className="block w-full h-full" />
      {drehbar && <span className="absolute right-4 bottom-4 px-2 py-1 rounded bg-black/45 text-white/85 text-xs pointer-events-none">Ziehen dreht deinen Blob</span>}
    </div>
  );
}
