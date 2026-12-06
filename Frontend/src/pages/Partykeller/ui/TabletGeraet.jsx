// ui/TabletGeraet.jsx — das Tablet als Gerät (Runde 64, Nutzer 2.12.2026: „Kann man das Tablet irgendwie cooler machen
// vom Aussehen, sodass es wirklich wie ein Tablet aussieht? maybe mit Apps“). Ein Gehäuse für beide Tablets — das am
// DJ-Pult (ui/PartyPult.jsx) und das Menü auf M (ui/KellerMenue.jsx):
//
//   Gehäuse     dunkle Blende mit feiner heller Kante, Kamera oben in der Mitte, eine Taste an der rechten Kante
//               (legt das Tablet weg wie Esc). Unter 640 px Breite: keine Blende, der Bildschirm füllt alles.
//   Statusleiste  Uhrzeit, in der Mitte, was das Tablet gerade wichtig findet (DJ: wer auflegt und das Tempo; Menü: der
//               eigene Name zum Ändern und der Saal), rechts Mobilfunk (Balken je nach Ort, balken), WLAN = Verbindung zum
//               Saal, ein ausgedachter Akku und der Ausschalter (seit Runde 65).
//   Startbildschirm  schlichtes Dunkel mit Neon in einer Ecke (../tabletLook.js; bis Runde 64 ein Bild aus dem Club),
//               oben ein Widget mit echtem Inhalt, darunter die Apps. Seit Runde 86 rechts neben dem Widget Platz für
//               eine größere Karte (ecke — Menü: der VIP-Pass, ui/VipKarte.jsx); am Handy steht sie unter den Apps.
//               Apps mit nurDock stehen nicht auf dem Startbildschirm, nur im Dock (Menü: VIP — dafür gibt es die Karte).
//   App         Kopf mit „‹“ zurück, Symbol und Name; der Inhalt kommt wie bisher von den beiden Tablets (children).
//   Dock        alle Apps klein zum Wechseln mit einem Klick, links und rechts Platz für Schalter (Streamer-Modus,
//               „Pult freigeben“), darunter die Home-Leiste.
//
// Der Bildschirm trägt weiter die Klasse pk-tablet: Farben und alle pk-t-… Bauteile im Inneren gelten unverändert.
// Welche App offen ist, entscheidet das Tablet selbst (aktiv, onApp); null = Startbildschirm.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { BatteryCharging, BatteryFull, BatteryLow, BatteryMedium, ChevronLeft, Power, Wifi, WifiOff } from "lucide-react";
import { svgPfad, tabletHintergrund } from "../tabletLook.js";
import "./tabletGeraet.css";

const zweistellig = (n) => String(n).padStart(2, "0");

/** Uhrzeit HH:MM, springt zur vollen Minute weiter. */
function useUhr() {
  const [jetzt, setJetzt] = useState(() => new Date());
  useEffect(() => {
    let t = 0;
    const weiter = () => {
      const d = new Date();
      setJetzt(d);
      t = setTimeout(weiter, 60_000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 30);
    };
    weiter();
    return () => clearTimeout(t);
  }, []);
  return `${zweistellig(jetzt.getHours())}:${zweistellig(jetzt.getMinutes())}`;
}

/**
 * Akku des Tablets — ausgedacht (Runde 65, Nutzer 2.12.2026: „ein Akku-Zeichen mit einer ausgedachten Zahl und
 * Mobilfunkbalken, damit es realistischer wirkt“). Je Tablet und Sitzung ein eigener Stand (sessionStorage):
 *   menue  das Tablet in der Hand: startet irgendwo zwischen 58 und 96 % und verliert alle drei Minuten ein Prozent
 *          (nie unter 9 %)
 *   pult   das Tablet am Pult hängt am Kabel: lädt, alle 40 Sekunden ein Prozent, bis 100 %
 * → { stand 0…100, laedt }
 */
const AKKU = { menue: { von: 58, bis: 96, schritt: -1, ms: 180_000, min: 9 }, pult: { von: 31, bis: 74, schritt: 1, ms: 40_000, min: 0 } };
function useAkku(art) {
  const a = AKKU[art] || AKKU.menue;
  const merk = `partykeller.akku.${art}`;
  const rechne = () => {
    let alt = null;
    try {
      alt = JSON.parse(sessionStorage.getItem(merk) || "null");
    } catch {
      alt = null;
    }
    if (!alt || !Number.isFinite(alt.stand) || !Number.isFinite(alt.t)) {
      alt = { stand: a.von + Math.floor(Math.random() * (a.bis - a.von + 1)), t: Date.now() };
      try {
        sessionStorage.setItem(merk, JSON.stringify(alt));
      } catch {
        /* nicht gemerkt — dann eben je Öffnen neu */
      }
    }
    const schritte = Math.floor((Date.now() - alt.t) / a.ms);
    return Math.max(a.min, Math.min(100, alt.stand + schritte * a.schritt));
  };
  const [stand, setStand] = useState(rechne);
  useEffect(() => {
    const t = setInterval(() => setStand(rechne()), 15_000);
    return () => clearInterval(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- rechne liest nur art (bleibt je Tablet gleich)
  return { stand, laedt: a.schritt > 0 && stand < 100, amKabel: a.schritt > 0 };
}

/** Mobilfunk: 0–4 Balken (balken), die drei oder vier großen davon gefüllt; darunter ein Netzname. */
function Balken({ zahl }) {
  return (
    <span className="pk-tg-balken" role="img" aria-label={zahl ? `Empfang: ${zahl} von 4 Balken` : "Kein Empfang"}>
      {[1, 2, 3, 4].map((i) => <i key={i} className={i <= zahl ? "an" : ""} style={{ height: `${3 + i * 2.5}px` }} />)}
      <small>{zahl === 0 ? "SOS" : zahl === 1 ? "E" : zahl === 2 ? "4G" : "5G"}</small>
    </span>
  );
}

/**
 * Ein App-Symbol: abgerundetes Quadrat in der Farbe der App. app: { id, name, Icon, farbe, auf, zahl?, marke? }
 *   zahl: Abzeichen mit Zahl (rot, wenn app.dringend; sonst grau); marke: { text, farbe, auf } statt einer Zahl
 */
export function AppSymbol({ app, gross = false }) {
  const { Icon } = app;
  return (
    <span className={`pk-tg-symbol${gross ? " gross" : ""}`} style={{ "--app": app.farbe, "--app-auf": app.auf || "#fff" }} aria-hidden="true">
      <Icon size={gross ? 30 : 20} strokeWidth={2.1} />
      {app.marke ? (
        <em className="pk-tg-marke" style={{ background: app.marke.farbe, color: app.marke.auf || "#fff" }}>{app.marke.text}</em>
      ) : app.zahl > 0 ? (
        <em className={app.dringend ? "pk-tg-marke dringend" : "pk-tg-marke"}>{app.zahl > 99 ? "99+" : app.zahl}</em>
      ) : null}
    </span>
  );
}

/**
 * @param {{ art: "pult" | "menue", label: string, onZu: () => void, verbunden?: boolean, mitte?: React.ReactNode,
 *   apps: Array<{ id: string, name: string, Icon: any, farbe: string, auf?: string, zahl?: number, marke?: object, dringend?: boolean, nurDock?: boolean }>,
 *   aktiv: string | null, onApp: (id: string | null) => void, widget?: React.ReactNode, dockLinks?: React.ReactNode,
 *   dockRechts?: React.ReactNode, unten?: React.ReactNode, ecke?: React.ReactNode, children?: React.ReactNode }} props
 *   unten: steht auf dem Startbildschirm unter den Apps (Runde 76: der Pult-Look am DJ-Pult);
 *   ecke: oben rechts neben dem Widget (Runde 86); nurDock: die App fehlt auf dem Startbildschirm
 */
export default function TabletGeraet({ art, label, onZu, verbunden = true, balken = 3, mitte = null, apps, aktiv, onApp, widget = null, dockLinks = null, dockRechts = null, unten = null, ecke = null, children }) {
  const uhr = useUhr();
  const akku = useAkku(art);
  const schirm = useRef(null);
  // Ausschalten (Runde 65): Der Bildschirm geht aus (kurz schwarz, zieht sich zusammen), dann ist das Tablet weg
  const [aus, setAus] = useState(false);
  const ausschalten = () => {
    if (aus) return;
    setAus(true);
    setTimeout(onZu, 260);
  };
  // Hintergrund des Startbildschirms (../tabletLook.js): Menü Wellen unten links, Pult Kreise oben rechts
  const neon = useMemo(() => {
    const b = art === "pult" ? 1100 : 880;
    const h = art === "pult" ? 740 : 690;
    return { b, h, ...tabletHintergrund(art, b, h) };
  }, [art]);
  // wo die App „herkommt“ (Mitte des angeklickten Symbols, in % des Bildschirms): von dort zoomt sie auf
  const [ursprung, setUrsprung] = useState({ x: 50, y: 50 });
  const app = aktiv ? apps.find((a) => a.id === aktiv) : null;

  const oeffne = (id, e) => {
    const s = schirm.current?.getBoundingClientRect();
    const r = e?.currentTarget?.getBoundingClientRect?.();
    if (s && r && s.width > 0) setUrsprung({ x: ((r.left + r.width / 2 - s.left) / s.width) * 100, y: ((r.top + r.height / 2 - s.top) / s.height) * 100 });
    onApp(id);
  };

  // Fokus in den Bildschirm (Esc und Tasten gehen dann ans Tablet). Läuft vor den Effekten der beiden Tablets — wer
  // ein Eingabefeld fokussieren will (Link-Feld am Pult), tut das danach.
  useEffect(() => {
    schirm.current?.focus({ preventScroll: true });
  }, []);
  // nach einem Wechsel (das angeklickte Symbol des Startbildschirms ist weg): Fokus nicht ins Leere fallen lassen
  useEffect(() => {
    const el = schirm.current;
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true });
  }, [aktiv]);

  const AkkuIcon = akku.laedt ? BatteryCharging : akku.stand > 60 ? BatteryFull : akku.stand > 20 ? BatteryMedium : BatteryLow;

  return (
    <div
      className="sa-menue-hintergrund pk-tg-hinten"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onZu();
      }}
    >
      <div
        className={`pk-tg pk-tg-${art}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key === "Escape" && !e.defaultPrevented) {
            e.stopPropagation();
            onZu();
          }
        }}
      >
        <i className="pk-tg-kamera" aria-hidden="true" />
        <button type="button" className="pk-tg-taste" onClick={ausschalten} aria-label="Tablet ausschalten" title="Ausschalten (Esc)" />

        <div ref={schirm} tabIndex={-1} className={`pk-tablet pk-tablet-${art} pk-tg-schirm${app ? "" : " zuhause"}${aus ? " geht-aus" : ""}`}>
          {/* Startbildschirm: schlichtes Dunkel mit Neon in einer Ecke (Runde 65) — liegt auch hinter Statusleiste und Dock */}
          {!app && (
            <svg className="pk-tg-neon" viewBox={`0 0 ${neon.b} ${neon.h}`} preserveAspectRatio={art === "pult" ? "xMaxYMin slice" : "xMinYMax slice"} aria-hidden="true">
              {[0, 1].map((durchgang) =>
                neon.linien.map((l, i) => (
                  <path
                    key={`${durchgang}-${i}`}
                    d={svgPfad(l)}
                    fill="none"
                    stroke={l.farbe}
                    strokeLinecap="round"
                    strokeWidth={durchgang ? l.breite : l.breite * 4.5}
                    strokeOpacity={durchgang ? l.deckung : l.deckung * 0.18}
                    strokeDasharray={durchgang && l.strich ? l.strich.join(" ") : undefined}
                  />
                )),
              )}
            </svg>
          )}
          <div className="pk-tg-status">
            <span className="pk-tg-uhr">{uhr}</span>
            <div className="pk-tg-mitte">{mitte}</div>
            <span className="pk-tg-netz">
              <Balken zahl={balken} />
              {verbunden ? <Wifi size={15} aria-label="mit dem Saal verbunden" /> : <WifiOff size={15} className="weg" aria-label="Verbindung zum Saal getrennt" />}
              <span className={`pk-tg-akku${akku.stand <= 20 && !akku.laedt ? " leer" : ""}`} title={akku.amKabel ? (akku.laedt ? "hängt am Kabel und lädt" : "voll — hängt am Kabel") : "Akku"}>
                <span>{akku.stand} %</span>
                <AkkuIcon size={18} aria-hidden="true" />
              </span>
              {/* Ausschalter (Runde 65, Nutzer: „einen Knopf mit einem Ausschalter … auffällig“): legt das Tablet weg —
                  am Handy (ohne Blende und Seitentaste) ist er der einzige Weg per Fingertipp */}
              <button type="button" className="pk-tg-aus" onClick={ausschalten} aria-label="Tablet ausschalten" title="Ausschalten (Esc)">
                <Power size={15} strokeWidth={2.6} />
              </button>
            </span>
          </div>

          {app ? (
            <div key={app.id} className="pk-tg-app" style={{ "--ox": `${ursprung.x}%`, "--oy": `${ursprung.y}%` }}>
              <header className="pk-tg-appkopf">
                <button type="button" className="pk-tg-zurueck" onClick={() => onApp(null)} aria-label="Zum Startbildschirm" title="Startbildschirm">
                  <ChevronLeft size={20} />
                </button>
                <AppSymbol app={{ ...app, zahl: 0, marke: null }} />
                <h2>{app.name}</h2>
              </header>
              {children}
            </div>
          ) : (
            <div className={`pk-tg-home${unten ? " mit-unten" : ""}${ecke ? " mit-ecke" : ""}`}>
              {ecke ? (
                <div className="pk-tg-oben">
                  {widget && <div className="pk-tg-widget">{widget}</div>}
                  <div className="pk-tg-ecke">{ecke}</div>
                </div>
              ) : (
                widget && <div className="pk-tg-widget">{widget}</div>
              )}
              <div className="pk-tg-apps" role="list">
                {apps.filter((a) => !a.nurDock).map((a) => (
                  <button key={a.id} type="button" role="listitem" data-app={a.id} aria-label={a.name} className="pk-tg-appknopf" onClick={(e) => oeffne(a.id, e)}>
                    <AppSymbol app={a} gross />
                    <span>{a.name}</span>
                  </button>
                ))}
              </div>
              {unten && <div className="pk-tg-unten">{unten}</div>}
            </div>
          )}

          {(app || dockLinks || dockRechts) && (
            <nav className="pk-tg-dock" aria-label="Apps">
              {dockLinks && <span className="pk-tg-dock-seite">{dockLinks}</span>}
              {app && (
                <span className="pk-tg-dock-apps">
                  {apps.map((a) => (
                    <button key={a.id} type="button" data-app={a.id} aria-label={a.name} title={a.name} aria-current={a.id === aktiv ? "page" : undefined} className={a.id === aktiv ? "an" : ""} onClick={(e) => oeffne(a.id, e)}>
                      <AppSymbol app={a} />
                    </button>
                  ))}
                </span>
              )}
              {dockRechts && <span className="pk-tg-dock-seite rechts">{dockRechts}</span>}
            </nav>
          )}
          <button type="button" className="pk-tg-heim" onClick={() => onApp(null)} aria-label="Startbildschirm" title="Startbildschirm" disabled={!app}>
            <i />
          </button>
        </div>
      </div>
    </div>
  );
}
