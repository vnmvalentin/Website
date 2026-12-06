// BlobbyPage.jsx — das Hauptmenü von Blobby Volley und von Blobby 3D (welches, sagt die Hülle: ui/shellContext.js): Partie erstellen (mit Regeln), per Code beitreten, laufende Partie
// fortsetzen, Steuerung & Regeln. Hinter dem Menü spielen sich zwei Blobs am Strand den Ball zu (ui/MenuBeach.jsx).
// In Blobby 3D spielen dort zwei Übungsgegner in 3D (ui/MenuStrand3D.jsx), und man gestaltet seinen Blob (ui/BlobWahl.jsx).
// Gleicher Ablauf wie Connect4: Der Link ist die Einladung, ein Konto ist nicht nötig.
import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { Volleyball, ArrowRight, Users, Loader2, ChevronDown, Keyboard, RotateCcw, Box } from "lucide-react";
import SEO from "../../components/SEO";
import BlobbySettings from "./BlobbySettings";
import MenuBeach from "./ui/MenuBeach.jsx";
import MenuStrand3D from "./ui/MenuStrand3D.jsx";
import BlobWahl from "./ui/BlobWahl.jsx";
import { loadPrefs } from "../Worldflip/prefs.js";
import { useBlobbyShell } from "./ui/shellContext.js";
import { DEFAULT_SETTINGS } from "./settings";
import { BLOBBY_SOCKET_OPTS } from "./net";
import { ZIER, eigeneZier, merkeZier, zierErlaubt } from "./zier.js";
import { ARTEN, ART_IDS, designErlaubt, eigenerLook, merkeDesign } from "./designs.js";
import { eigenerBlob } from "./beach/eigenerBlob.js";
import { ladenSichtbar, useLadenBesitz } from "../../utils/ladenBesitz.js";

// Ab 1024 px steht der Strand hinter dem Menü, darunter als Band darüber — nie beide gleichzeitig (jede Instanz zeichnet)
const WIDE_QUERY = "(min-width: 1024px)";
const subscribeWide = (cb) => {
  const mq = window.matchMedia(WIDE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getWide = () => window.matchMedia(WIDE_QUERY).matches;

// Ab 1280 px steht das Menü in zwei Spalten (420 + 24 + 440 px), darunter in einer (470 px) — Nutzerwunsch 20.11.2026:
// vorher musste man auch auf großen Bildschirmen weit scrollen.
const ZWEI_SPALTEN_QUERY = "(min-width: 1280px)";
const subscribeZwei = (cb) => {
  const mq = window.matchMedia(ZWEI_SPALTEN_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getZwei = () => window.matchMedia(ZWEI_SPALTEN_QUERY).matches;

// Pfeiler mittig im freien Bereich rechts neben dem Menü (in einem zentrierten 1400er-Container)
const menuFocus = (cw) => {
  const menuRight = Math.max(0, (cw - 1400) / 2) + 16 + (cw >= 1280 ? 884 : 470) + 40;
  return (menuRight + cw) / 2 / cw;
};

function readSession() {
  try {
    const s = JSON.parse(localStorage.getItem("blobby_session") || "null");
    return s?.code ? s : null;
  } catch {
    return null;
  }
}

// Was man gerade gewählt hat: Accessoire (zier.js) und Stoff, Ball, Platz (designs.js) — nur, was noch gekauft ist
const eigeneWahl = () => ({ zier: eigeneZier(), ...eigenerLook() });

// Aussehen aus dem Laden: je Art eine Zeile mit den gekauften Designs zum Auswählen. Fehlen welche, ein Hinweis auf
// den Laden — aber nur, solange der Laden für Besucher sichtbar ist. Ohne Kauf und ohne sichtbaren Laden fehlt der
// Abschnitt ganz. Die Wahl zeigt sofort der linke Blob am Strand hinter dem Menü (onChange → MenuBeach).
// drei: in Blobby 3D gelten nur Ball und Platz — die Figur ist dort der Blob aus Worldflip (BlobWahl).
// Stoffe und Accessoires verkauft der Laden seit 4.12.2026 nicht mehr (Backend/laden/katalog.js AUSGELAUFEN): Wer sie hat,
// wählt sie hier weiter; der Hinweis auf den Laden zählt nur noch Ball und Platz.
function AussehenWahl({ wahl, onChange, drei = false, offen = true }) {
  const besitz = useLadenBesitz("blobby");
  useEffect(() => { onChange(eigeneWahl()); }, [besitz, onChange]);
  const zeilen = [
    ...(drei ? [] : [{ id: "zier", titel: "Accessoire", liste: ZIER, erlaubt: (i) => zierErlaubt(i, besitz), merke: merkeZier }]),
    ...ART_IDS.filter((art) => !drei || art !== "stoff").map((art) => ({
      id: art, titel: ARTEN[art].titel, liste: ARTEN[art].liste,
      erlaubt: (i) => designErlaubt(art, i, besitz), merke: (i) => merkeDesign(art, i),
    })),
  ].map((z) => ({ ...z, waehlbar: z.liste.map((_, i) => i).filter(z.erlaubt) }));
  const sichtbar = zeilen.filter((z) => z.waehlbar.length > 1);
  const fehlt = zeilen.some((z) => (z.id === "ball" || z.id === "platz") && z.liste.some((e) => e.laden && !besitz.has(e.laden)));
  const hinweis = fehlt && ladenSichtbar();
  if (!sichtbar.length && !hinweis) return null;
  return (
    <div className="mt-3">
      {sichtbar.length > 0 && (
      <details className="group" open={offen || undefined}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-1 bv-label">
          {drei ? "Ball und Platz" : "Aussehen"}
          <ChevronDown size={15} className="transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
      <div className="pt-1.5">
      {sichtbar.map((z) => (
        <div key={z.id} className="mb-2.5">
          <span className="bv-label block mb-1.5">{z.titel}</span>
          <div className="bv-wahl" role="group" aria-label={z.titel}>
            {z.waehlbar.map((i) => (
              <button key={i} type="button" aria-pressed={wahl[z.id] === i} onClick={() => { z.merke(i); onChange(eigeneWahl()); }}>
                {z.liste[i].name}
              </button>
            ))}
          </div>
        </div>
      ))}
      </div>
      </details>
      )}
      {hinweis && (
        <p className="text-xs bv-dim mt-1.5">
          Andere Bälle und Plätze gibt es im <Link to="/laden#designs-blobby" className="underline underline-offset-2">Laden</Link>.
        </p>
      )}
    </div>
  );
}

function MenuItem({ icon: Icon, title, text, onClick, to, expanded, children }) {
  const inner = (
    <>
      <span className="bv-menu-icon"><Icon size={21} /></span>
      <span className="min-w-0 flex-1">
        <span className="block bv-display text-[21px] leading-tight">{title}</span>
        <span className="block text-[13px] bv-dim leading-snug mt-0.5">{text}</span>
      </span>
      {expanded === undefined
        ? <ArrowRight size={18} className="bv-faint shrink-0" />
        : <ChevronDown size={18} className={`bv-faint shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} />}
    </>
  );
  return (
    <li>
      {to
        ? <Link to={to} className="bv-menu-item">{inner}</Link>
        : <button type="button" onClick={onClick} aria-expanded={expanded} className="bv-menu-item">{inner}</button>}
      {children}
    </li>
  );
}

export default function BlobbyPage() {
  const navigate = useNavigate();
  const { openHelp, drei, basis, titel } = useBlobbyShell();
  const speicherOrt = drei ? "blobby3d_settings" : "blobby_settings";
  const feld = drei ? "beach" : "classic";
  const wide = useSyncExternalStore(subscribeWide, getWide, () => true);
  const zweiSpalten = useSyncExternalStore(subscribeZwei, getZwei, () => true);
  const socketRef = useRef(null);

  const [name, setName] = useState(() => {
    try {
      return localStorage.getItem("blobby_last_name") || "";
    } catch {
      return "";
    }
  });
  const [settings, setSettings] = useState(() => {
    try {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(speicherOrt) || "{}"), field: feld };
    } catch {
      return { ...DEFAULT_SETTINGS, field: feld };
    }
  });
  const [session] = useState(readSession);
  const [joinCode, setJoinCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");          // Partie erstellen
  const [joinError, setJoinError] = useState("");  // Mit Code beitreten
  const [wahl, setWahl] = useState(eigeneWahl); // Aussehen aus dem Laden, auch für den Strand hinter dem Menü
  const [blob, setBlob] = useState(() => loadPrefs().skin); // Blobby 3D: der eigene Blob (wie in Worldflip)
  const [ohne3D, setOhne3D] = useState(false);              // 3D ließ sich nicht starten: gemalter Strand
  const ohne = useCallback(() => setOhne3D(true), []);

  useEffect(() => {
    return () => socketRef.current?.disconnect();
  }, []);

  const ensureSocket = useCallback(() => {
    if (socketRef.current) return socketRef.current;
    const socket = io("/", { ...BLOBBY_SOCKET_OPTS });
    socketRef.current = socket;
    return socket;
  }, []);

  const createGame = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Bitte gib zuerst deinen Namen ein.");
      return;
    }
    setError("");
    setCreating(true);
    const socket = ensureSocket();

    const doCreate = () => {
      socket.emit("bv:create", { name: trimmed, settings: { ...settings, field: feld }, zier: eigeneZier(), look: eigenerLook(), skin: eigenerBlob() }, (res) => {
        if (!res?.ok) {
          setCreating(false);
          setError("Spiel konnte nicht erstellt werden. Versuch es nochmal.");
          return;
        }
        try {
          localStorage.setItem("blobby_last_name", trimmed);
          localStorage.setItem(speicherOrt, JSON.stringify(settings));
          localStorage.setItem("blobby_session", JSON.stringify({ code: res.code, name: trimmed, drei }));
        } catch { /* ignore */ }
        socket.disconnect();
        navigate(`${basis}/${res.code}`);
      });
    };

    if (socket.connected) doCreate();
    else socket.once("connect", doCreate);
  };

  const joinExisting = (e) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!code) {
      setJoinError("Bitte gib einen Spiel-Code ein.");
      return;
    }
    try {
      if (name.trim()) localStorage.setItem("blobby_last_name", name.trim());
    } catch { /* ignore */ }
    navigate(`${basis}/${code}`);
  };

  const players = settings.mode === "2v2" ? 4 : 2;
  // Strand hinter dem Menü: in Blobby 3D ein echter Ballwechsel in 3D, sonst (oder ohne 3D) der gemalte
  const strand = (props) => (drei && !ohne3D
    ? <MenuStrand3D {...props} skin={blob} wahl={wahl} onOhne3D={ohne} />
    : <MenuBeach {...props} wahl={wahl} />);

  return (
    <div className="relative flex-1 flex flex-col lg:block">
      <SEO
        title={titel}
        description={drei
          ? "Blobby 3D: Volleyball in 3D, du stehst hinter deinem Blob — mit der Maus zielen, per Klick schlagen, mit deinem eigenen Blob. 1v1 oder 2v2, Link teilen, losspielen, kein Download."
          : "Blobby Volley online: Volleyball im Browser — 1v1 oder 2v2, Link teilen, WASD drücken, losspielen. Mit Powerups und Strandkulisse, kein Download."}
        path={basis}
      />
      {/* Breit: der Strand steht fest im Fenster (unter der Leiste), das Menü scrollt darüber — sonst würde er mit der
          Menühöhe mitwachsen. Links abgedunkelt, damit der weiße Titel auf Himmel und Meer lesbar bleibt. */}
      {wide ? (
        <>
          {strand({ className: "fixed inset-x-0 bottom-0 top-14", focus: menuFocus, drehbar: true })}
          <div className="fixed inset-x-0 bottom-0 top-14 pointer-events-none" style={{ background: "linear-gradient(90deg, rgb(10 38 66 / 0.62) 0%, rgb(10 38 66 / 0.38) 34%, transparent 58%)" }} />
        </>
      ) : (
        strand({ className: "h-[210px] sm:h-[300px] shrink-0 border-b-2 border-[var(--bv-ink)]" })
      )}

      <div className="relative max-w-[1400px] w-full mx-auto px-4 py-6 lg:py-8 xl:pt-6 xl:pb-4">
        {/* Titel und Beschreibung stehen über allem; ab 1280 px darunter zwei Spalten, die auf einer Höhe beginnen
            (links Name und Aussehen, rechts Partie erstellen, Beitreten und Links) — Nutzer 20.11.2026 */}
        <div className="max-w-[470px] xl:max-w-[884px]">
          <div className="mb-5 lg:mb-6 xl:mb-4">
            <p className="inline-block bv-label !text-[var(--bv-ink)] bg-[var(--bv-sun)] border-2 border-[var(--bv-ink)] rounded px-2 py-0.5 mb-3">1 gegen 1 oder 2 gegen 2 · live</p>
            <h1 className={`bv-display text-[44px] sm:text-[56px] ${wide ? "text-white [text-shadow:3px_3px_0_var(--bv-ink)]" : ""}`}>
              {/* zweispaltig in einer Zeile, sonst zwei */}
              Blobby<br className="xl:hidden" /> {drei ? "3D" : "Volley"}
            </h1>
            <p className={`mt-3 max-w-[420px] xl:max-w-[820px] text-[15px] leading-relaxed ${wide ? "text-white [text-shadow:0_1px_2px_rgb(10_38_66/0.8)]" : "bv-dim"}`}>
              {drei
                ? "Volleyball in 3D, du stehst hinter deinem Blob: mit der Maus zielen, per Linksklick mit einer Hand schlagen, per Rechtsklick mit beiden Armen gerade nach oben zuspielen. Du spielst mit deinem eigenen Blob."
                : "Volleyball am Strand, mit Blobs und einem Pfeiler in der Mitte — Physik wie im Original. Wer den Ball auf der anderen Seite in den Sand bringt, punktet."}
            </p>
          </div>

        <div className="xl:grid xl:grid-cols-[420px_440px] xl:gap-x-6 xl:items-start">
        <div className="min-w-0">
          <div className="bv-card-flat px-4 py-3 mb-3 shadow-[3px_3px_0_var(--bv-ink)]">
            <label className="block">
              <span className="bv-label block mb-1.5">Dein Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(""); setJoinError(""); }}
                maxLength={24}
                placeholder="Name eingeben"
                className="bv-input"
              />
            </label>
            {/* Unter 1280 px zugeklappt — sonst schiebt die Gestaltung alles Weitere weit nach unten */}
            {drei && (
              <details className="group mt-3" open={zweiSpalten || undefined}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-1 bv-label">
                  Aussehen
                  <ChevronDown size={15} className="transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <BlobWahl skin={blob} onChange={setBlob} />
              </details>
            )}
            <AussehenWahl wahl={wahl} onChange={setWahl} drei={drei} offen={zweiSpalten} />
          </div>
        </div>

        <div className="min-w-0">

          <div className="flex flex-col gap-3">
            {session && (
              <ul><MenuItem to={`${session.drei ? "/blobby-3d" : "/blobby"}/${session.code}`} icon={RotateCcw} title="Weiterspielen" text={`Zurück in die Partie ${session.code}.`} /></ul>
            )}

            {/* Partie erstellen: die Hauptsache, deshalb immer offen */}
            <section aria-labelledby="bv-erstellen" className="bv-card-flat px-4 pt-3.5 pb-4 shadow-[3px_3px_0_var(--bv-ink)]">
              <div className="flex items-center gap-3">
                <span className="bv-menu-icon"><Volleyball size={21} /></span>
                <h2 id="bv-erstellen" className="bv-display text-[21px] leading-tight">Partie erstellen</h2>
              </div>
              <BlobbySettings value={settings} onChange={setSettings} kompakt />
              <button type="button" onClick={createGame} disabled={creating} className="bv-btn bv-btn-lg w-full mt-2">
                {creating ? <Loader2 size={17} className="animate-spin" /> : <Volleyball size={17} />}
                {/* Text im eigenen span: Übersetzt der Browser die Seite, bleibt der Knopf so richtig (utils/uebersetzungSchutz.js) */}
                <span>{creating ? "Erstelle Partie …" : `Partie erstellen · ${players} Spieler`}</span>
              </button>
              {error && <p className="text-sm bv-bad mt-2" role="alert">{error}</p>}
            </section>

            {/* Mit Code beitreten: das Feld steht gleich da */}
            <form onSubmit={joinExisting} className="bv-card-flat px-4 py-3 shadow-[3px_3px_0_var(--bv-ink)]">
              <label htmlFor="bv-code" className="bv-label flex items-center gap-1.5 mb-1.5"><Users size={14} aria-hidden="true" /> Mit Code beitreten</label>
              <div className="flex gap-2">
                <input
                  id="bv-code"
                  type="text"
                  value={joinCode}
                  onChange={(e) => { setJoinCode(e.target.value.toUpperCase()); setJoinError(""); }}
                  maxLength={8}
                  placeholder="Code, z. B. AB3XZ"
                  className="bv-input min-w-0 flex-1 uppercase tracking-widest"
                />
                <button type="submit" className="bv-btn bv-btn-sea shrink-0">Beitreten</button>
              </div>
              {joinError && <p className="text-sm bv-bad mt-2" role="alert">{joinError}</p>}
            </form>

            {/* Aus Blobby 3D führt kein Knopf mehr zu Blobby Volley: das 2D-Spiel ist seit 4.12.2026 ausgeblendet (navigation.js) */}
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={openHelp} className={`bv-btn bv-btn-ghost justify-start ${drei ? "col-span-2" : ""}`} title={drei ? "Tasten, Punkte, Aus." : "Tasten, Punkte, Powerups."}>
                <Keyboard size={16} /> Steuerung &amp; Regeln
              </button>
              {!drei && <Link to="/blobby-3d" className="bv-btn bv-btn-ghost justify-start" title="Volleyball in 3D mit Blick von hinten, mit deinem Blob aus Worldflip."><Box size={16} /> Blobby 3D</Link>}
            </div>
          </div>
        </div>
        </div>
        </div>
      </div>
    </div>
  );
}
