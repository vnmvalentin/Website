// ui/KarteApp.jsx — App „Karte“ im Menü (Runde 85, Nutzer 4.12.2026: „eine Karte als App im Tablet … Klick auf einen
// Ort, und die Figur läuft hin“).
//
// Eine Karte je Stockwerk (orte.js KARTEN): begehbare Flächen hell, Möbel dunkler, die Orte als farbige Punkte
// (orte.js MARKEN, Farben MARKEN_FARBEN), man selbst als Pfeil, die anderen als Punkte in ihrer Blob-Farbe. Ein Klick
// (oder Tippen) auf einen Ort oder irgendwo auf den Boden schickt die eigene Figur hin — die Wegsuche macht die Szene
// (scene/saalSzene.js geheZu); das Menü geht dabei zu. Ziehen verschiebt die Karte, Mausrad und +/− zoomen.
//
// Wer sich beim Verstecken versteckt, steht nicht auf der Karte (saalSzene leuteOrte lässt ihn weg).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Expand, Gem, LocateFixed, Minus, Plus } from "lucide-react";
import { KARTEN, MARKEN, MARKEN_FARBEN, karteFuer } from "../orte.js";

const ARTEN = [
  { id: "raum", name: "Räume" },
  { id: "trinken", name: "Trinken" },
  { id: "essen", name: "Essen" },
  { id: "spiel", name: "Spiele" },
  { id: "weg", name: "Wege" },
];
const NAH = 12; // Pixel je Meter beim Öffnen (der Club passt dann gut hinein)
const MAX_ZOOM = 40;
const NAMEN_AB = 9; // ab so vielen Pixeln je Meter stehen die Namen an den Punkten
const TREFFER_PX = 16; // so nah muss ein Klick an einem Ort liegen, damit er zählt
const TREFFER_FINGER = 26; // … und ein Tipp mit dem Finger

/**
 * @param {{ karte: { meinOrt: () => object | null, leute: () => Array<object>, moebel: (e: number) => object },
 *   leute: Array<{ id: number, name: string, farbe: string }>, vip: boolean, onGehe: (ziel: object, name?: string) => object,
 *   onVip: () => void, handy?: boolean }} props
 *   onGehe: läuft hin → { ok, hinweis? } (bei ok schließt Keller.jsx das Menü); handy: Bedienung mit dem Finger
 */
export default function KarteApp({ karte, leute, vip, onGehe, onVip, handy = false }) {
  const start = karte.meinOrt?.() || { x: 0, z: 12, r: Math.PI, e: 0 };
  const [ebene, setEbene] = useState(() => karteFuer(start.e).ebene);
  const blatt = KARTEN.find((k) => k.ebene === ebene) || KARTEN[0];
  const svgRef = useRef(null);
  const [mass, setMass] = useState({ w: 560, h: 380 });
  const [sicht, setSicht] = useState(() => ({ cx: start.x, cz: start.z, m: NAH }));
  const [, setTakt] = useState(0);
  const [hell, setHell] = useState(null); // Ort unter der Maus (Name)
  const [meldung, setMeldung] = useState("");
  const zug = useRef(null);

  // Größe des Bildes messen (für die Umrechnung Pixel ↔ Meter) — die Größe im Layout, nicht auf dem Bildschirm: Das
  // Tablet fährt beim Öffnen mit einer Vergrößerung auf (transform), und was in diesem Moment gemessen wurde, blieb
  // stehen (Prüfstand Runde 85: jeder Klick lag danach um ein Fünftel daneben). Mausstellen rechnet lokal() um.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth > 10 && el.clientHeight > 10) setMass({ w: el.clientWidth, h: el.clientHeight });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // die Leute bewegen sich: viermal je Sekunde neu zeichnen, solange die App offen ist
  useEffect(() => {
    const t = setInterval(() => setTakt((n) => n + 1), 250);
    return () => clearInterval(t);
  }, []);

  const rahmen = blatt.rahmen;
  const ganz = Math.min(mass.w / (rahmen.x1 - rahmen.x0), mass.h / (rahmen.z1 - rahmen.z0));
  const begrenze = (s) => {
    const m = Math.max(ganz, Math.min(MAX_ZOOM, s.m));
    const halbW = mass.w / (2 * m);
    const halbH = mass.h / (2 * m);
    const mitteX = (rahmen.x0 + rahmen.x1) / 2;
    const mitteZ = (rahmen.z0 + rahmen.z1) / 2;
    const cx = halbW * 2 >= rahmen.x1 - rahmen.x0 ? mitteX : Math.max(rahmen.x0 + halbW, Math.min(rahmen.x1 - halbW, s.cx));
    const cz = halbH * 2 >= rahmen.z1 - rahmen.z0 ? mitteZ : Math.max(rahmen.z0 + halbH, Math.min(rahmen.z1 - halbH, s.cz));
    return { cx, cz, m };
  };
  const v = begrenze(sicht);
  const zuWelt = (px, py) => ({ x: v.cx + (px - mass.w / 2) / v.m, z: v.cz + (py - mass.h / 2) / v.m });
  /** Bildschirmstelle → Stelle im Bild in Layout-Pixeln (wie mass), auch während das Tablet noch skaliert ist. */
  const lokal = (clientX, clientY) => {
    const el = svgRef.current;
    const r = el.getBoundingClientRect();
    // (ein <svg> hat kein offsetWidth: Breite mit Rand = clientWidth + 2 × Rand, wie das Rechteck auf dem Bildschirm)
    const k = r.width > 0 ? (el.clientWidth + 2 * (el.clientLeft || 0)) / r.width : 1;
    return { px: (clientX - r.left) * k - (el.clientLeft || 0), py: (clientY - r.top) * k - (el.clientTop || 0), k };
  };

  const ich = karte.meinOrt?.() || start;
  const ichHier = karteFuer(ich.e).ebene === ebene;
  const namen = useMemo(() => new Map(leute.map((p) => [p.id, p])), [leute]);
  const andere = (karte.leute?.() || []).filter((p) => karteFuer(p.e).ebene === ebene);
  const moebel = useMemo(() => karte.moebel?.(ebene) || { rechtecke: [], kreise: [] }, [karte, ebene]);
  const orte = MARKEN.filter((o) => karteFuer(o.e).ebene === ebene);

  const zeigeEbene = (e) => {
    setEbene(e);
    setMeldung("");
    const k = KARTEN.find((x) => x.ebene === e) || KARTEN[0];
    const da = karteFuer(ich.e).ebene === e;
    setSicht(da ? { cx: ich.x, cz: ich.z, m: NAH } : { cx: (k.rahmen.x0 + k.rahmen.x1) / 2, cz: (k.rahmen.z0 + k.rahmen.z1) / 2, m: 0 });
  };
  const zoome = (faktor, px = mass.w / 2, py = mass.h / 2) => {
    const w = zuWelt(px, py);
    const m = Math.max(ganz, Math.min(MAX_ZOOM, v.m * faktor));
    setSicht({ cx: w.x - (px - mass.w / 2) / m, cz: w.z - (py - mass.h / 2) / m, m });
  };
  const zoomeRef = useRef(zoome);
  zoomeRef.current = zoome;
  // Mausrad zoomt um die Stelle unter der Maus (eigener Hörer: React meldet das Rad nur passiv, die Seite rollte mit)
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return undefined;
    const rad = (e) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const k = r.width > 0 ? (el.clientWidth + 2 * (el.clientLeft || 0)) / r.width : 1;
      zoomeRef.current(e.deltaY < 0 ? 1.25 : 0.8, (e.clientX - r.left) * k - (el.clientLeft || 0), (e.clientY - r.top) * k - (el.clientTop || 0));
    };
    el.addEventListener("wheel", rad, { passive: false });
    return () => el.removeEventListener("wheel", rad);
  }, []);

  const gehe = (ziel, name) => {
    const r = onGehe(ziel, name) || { ok: false };
    if (!r.ok) setMeldung(r.hinweis || "Dorthin finde ich keinen Weg.");
  };
  const ortBei = (px, py) => {
    let best = null;
    let bestD = handy ? TREFFER_FINGER : TREFFER_PX;
    for (const o of orte) {
      const d = Math.hypot((o.x - v.cx) * v.m + mass.w / 2 - px, (o.z - v.cz) * v.m + mass.h / 2 - py);
      if (d < bestD) {
        best = o;
        bestD = d;
      }
    }
    return best;
  };
  const runter = (e) => {
    zug.current = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: v.cx, cz: v.cz, k: lokal(e.clientX, e.clientY).k, bewegt: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const bewegt = (e) => {
    const z = zug.current;
    if (!z || z.id !== e.pointerId) {
      const { px, py } = lokal(e.clientX, e.clientY);
      const o = ortBei(px, py);
      setHell(o ? o.name + o.e : null);
      return;
    }
    const dx = e.clientX - z.x;
    const dy = e.clientY - z.y;
    if (!z.bewegt && Math.hypot(dx, dy) < 6) return;
    z.bewegt = true;
    setSicht({ cx: z.cx - (dx * z.k) / v.m, cz: z.cz - (dy * z.k) / v.m, m: v.m });
  };
  const hoch = (e) => {
    const z = zug.current;
    zug.current = null;
    if (!z || z.id !== e.pointerId || z.bewegt) return;
    const { px, py } = lokal(e.clientX, e.clientY);
    const o = ortBei(px, py);
    if (o) gehe({ x: o.x, z: o.z, e: o.e }, o.name);
    else {
      const w = zuWelt(px, py);
      gehe({ x: w.x, z: w.z, e: ebene }, null);
    }
  };

  const px = 1 / v.m; // ein Pixel in Metern (Strichstärken, Schrift)
  const mitNamen = v.m >= NAMEN_AB;
  const vipZu = blatt.nurVip && !vip;
  const pfeil = ichHier ? (Math.atan2(Math.sin(ich.r), -Math.cos(ich.r)) * 180) / Math.PI : 0;

  return (
    <>
      <section className="pk-karte">
        <div className="pk-karte-kopf">
          <div className="pk-t-seg" role="group" aria-label="Stockwerk">
            {KARTEN.map((k) => (
              <button key={k.id} type="button" aria-pressed={k.ebene === ebene} onClick={() => zeigeEbene(k.ebene)}>
                {k.name}
              </button>
            ))}
          </div>
          <span className="pk-karte-zoom">
            <button type="button" className="pk-t-rund pk-t-klein" onClick={() => zoome(1.4)} aria-label="Näher heran" title="Näher heran"><Plus size={16} /></button>
            <button type="button" className="pk-t-rund pk-t-klein" onClick={() => zoome(1 / 1.4)} aria-label="Weiter weg" title="Weiter weg"><Minus size={16} /></button>
            <button type="button" className="pk-t-rund pk-t-klein" onClick={() => setSicht({ cx: 0, cz: 0, m: 0 })} aria-label="Ganze Karte" title="Ganze Karte"><Expand size={15} /></button>
            <button type="button" className="pk-t-rund pk-t-klein" disabled={!ichHier} onClick={() => setSicht({ cx: ich.x, cz: ich.z, m: Math.max(v.m, NAH) })} aria-label="Zu mir" title={ichHier ? "Zu mir" : "Du bist gerade auf einem anderen Stockwerk"}><LocateFixed size={15} /></button>
          </span>
        </div>
        <div className="pk-karte-feld">
          <svg
            ref={svgRef}
            className={`pk-karte-bild${vipZu ? " zu" : ""}`}
            viewBox={`${v.cx - mass.w / (2 * v.m)} ${v.cz - mass.h / (2 * v.m)} ${mass.w / v.m} ${mass.h / v.m}`}
            role="img"
            aria-label={`Karte: ${blatt.name}. ${handy ? "Tipp" : "Klick"} auf einen Ort, um hinzugehen.`}
            onPointerDown={runter}
            onPointerMove={bewegt}
            onPointerUp={hoch}
            onPointerCancel={() => (zug.current = null)}
            onPointerLeave={() => !zug.current && setHell(null)}
          >
            {blatt.flaechen.map((f, i) => (
              <rect key={`f${i}`} className="pk-karte-boden" x={f.x0} y={f.z0} width={f.x1 - f.x0} height={f.z1 - f.z0} />
            ))}
            {moebel.rechtecke.map((r, i) => (
              <rect key={`m${i}`} className="pk-karte-moebel" x={r.x0} y={r.z0} width={r.x1 - r.x0} height={r.z1 - r.z0} />
            ))}
            {moebel.kreise.map((k, i) => (
              <circle key={`k${i}`} className="pk-karte-moebel" cx={k.x} cy={k.z} r={k.r} />
            ))}
            {orte.map((o) => {
              const zu = o.vip && !vip;
              const an = hell === o.name + o.e;
              return (
                <g key={o.name + o.e + o.x} className={`pk-karte-ort${zu ? " zu" : ""}${an ? " an" : ""}`} transform={`translate(${o.x} ${o.z})`}>
                  <circle r={(an ? 7 : 5.5) * px} fill={MARKEN_FARBEN[o.art] || "#fff"} strokeWidth={1.5 * px} />
                  {(mitNamen || an) && (
                    <text y={-9 * px} fontSize={12 * px} strokeWidth={3 * px}>{o.name}</text>
                  )}
                </g>
              );
            })}
            {andere.map((p) => {
              const wer = namen.get(p.id);
              return (
                <g key={p.id} className="pk-karte-person" transform={`translate(${p.x} ${p.z})`}>
                  <circle r={4 * px} fill={wer?.farbe || "#ccc"} strokeWidth={1.5 * px} />
                  {mitNamen && wer && <text y={13 * px} fontSize={11.5 * px} strokeWidth={3 * px}>{wer.name}</text>}
                </g>
              );
            })}
            {ichHier && (
              <g className="pk-karte-ich" transform={`translate(${ich.x} ${ich.z}) rotate(${pfeil}) scale(${px})`}>
                <circle r="11" />
                <path d="M0 -9 L6.5 6 L0 2.5 L-6.5 6 Z" />
              </g>
            )}
          </svg>
          {vipZu && (
            <div className="pk-karte-vip">
              <b>Die Empore gehört zum VIP-Pass</b>
              <button type="button" className="pk-t-btn pk-t-haupt pk-t-schmal" onClick={onVip}><Gem size={14} /><span>Was der Pass bringt</span></button>
            </div>
          )}
        </div>
        <p className={`pk-karte-zeile${meldung ? " warn" : ""}`} role={meldung ? "alert" : undefined}>
          {meldung || (handy ? "Tipp auf einen Ort oder auf den Boden: Du läufst hin. Mit dem Finger verschiebst du die Karte, + und − zoomen." : "Klick auf einen Ort oder auf den Boden: Du läufst hin. Ziehen verschiebt die Karte, das Mausrad zoomt.")}
        </p>
        <div className="pk-karte-legende" aria-hidden="true">
          {ARTEN.map((a) => (
            <span key={a.id}><i style={{ background: MARKEN_FARBEN[a.id] }} />{a.name}</span>
          ))}
          <span><i className="pk-karte-legende-ich" />Du</span>
        </div>
      </section>
      <section className="pk-karte-orte">
        <span className="pk-t-label">Orte auf diesem Stockwerk</span>
        <ul>
          {orte.map((o) => {
            const zu = o.vip && !vip;
            return (
              <li key={o.name + o.e + o.x}>
                <button
                  type="button"
                  className={hell === o.name + o.e ? "an" : undefined}
                  onMouseEnter={() => setHell(o.name + o.e)}
                  onMouseLeave={() => setHell(null)}
                  onFocus={() => setHell(o.name + o.e)}
                  onBlur={() => setHell(null)}
                  onClick={() => gehe({ x: o.x, z: o.z, e: o.e }, o.name)}
                  title={zu ? "Nur mit VIP-Pass" : `Hingehen: ${o.name}`}
                >
                  <i style={{ background: MARKEN_FARBEN[o.art] }} aria-hidden="true" />
                  <span>{o.name}</span>
                  {zu && <Gem size={13} aria-label="nur mit VIP-Pass" />}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
