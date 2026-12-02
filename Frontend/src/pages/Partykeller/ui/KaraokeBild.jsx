// ui/KaraokeBild.jsx — das Lied der Karaoke-Kabine, in der man steht: ein eigener YouTube-Player (neben denen der
// Saalmusik). Der Server sagt nur, welches Video seit wann läuft (Backend/partykeller/keller.js `kabine`); dieser
// Player spult an die Stelle, an der alle in der Kabine sind, und hält sie.
//
// Wo das Video zu sehen ist:
//   · am Rechner (wandEl gesetzt): auf dem Bildschirm an der Rückwand der Kabine. Der Player liegt HINTER dem
//     Spielbild, das Spielbild hat dort ein Loch — wie beim Musikvideo an der LED-Wand (../videoWand.js).
//   · am Handy und im Sparmodus: in einem kleinen Fenster oben im Bild.
// Geladen wird YouTube erst, wenn man es erlaubt hat (dieselbe Erlaubnis wie für die Saalmusik).
import React, { useEffect, useRef, useState } from "react";
import { Play, Volume2 } from "lucide-react";
import { sollVon } from "../musik.js";
import { ladeApi } from "../youtube.js";
import { PLAYER, verzerrung } from "../videoWand.js";

const TICK_MS = 250;
const NACHSPULEN_S = 0.6;
const PLAYER_VARS = { autoplay: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3 };

/**
 * @param {{ video: { id: string, nr: number, titel: string, von: string, startAt: number, pauseBei: number | null },
 *   laut: number, erlaubt: boolean, serverJetzt: () => number, onErlauben: () => void,
 *   onTitel: (nr: number, titel: string) => void, onEnde: (nr: number) => void,
 *   wandEl?: HTMLElement | null, ecken?: () => ({ x: number, y: number }[] | null), laufRef?: { current: Function | null },
 *   onLoch?: (an: boolean) => void }} props
 *   laut: 0…1; ecken: die vier Ecken des Kabinen-Bildschirms im Bild; laufRef: die Szene ruft es nach jedem Bild;
 *   onLoch: der Szene sagen, ob hinter dem Bildschirm gerade ein Video liegt
 */
export default function KaraokeBild({ video, laut, erlaubt, serverJetzt, onErlauben, onTitel, onEnde, wandEl = null, ecken = null, laufRef = null, onLoch = null }) {
  const huelle = useRef(null);
  const deck = useRef(null); // { p, el, bereit, nr, laut, wartet, lage }
  const stand = useRef({ video, laut });
  const gemeldet = useRef({ titel: 0, ende: 0 });
  const [bereit, setBereit] = useState(false);
  const [blockiert, setBlockiert] = useState(false);
  const [fehler, setFehler] = useState("");
  stand.current = { video, laut };
  // (wie in PartyMusik.jsx: Solange der Browser den Ton zurückhält, startet ihn jeder Klick oder Tastendruck)
  useEffect(() => {
    if (!blockiert) return undefined;
    const los = () => deck.current?.p?.playVideo?.();
    window.addEventListener("pointerdown", los, true);
    window.addEventListener("keydown", los, true);
    return () => {
      window.removeEventListener("pointerdown", los, true);
      window.removeEventListener("keydown", los, true);
    };
  }, [blockiert]);
  const cb = useRef({});
  cb.current = { onTitel, onEnde, serverJetzt, ecken, onLoch };

  useEffect(() => {
    if (!erlaubt) return undefined;
    let weg = false;
    let d = null;
    ladeApi()
      .then((YT) => {
        const eltern = wandEl || huelle.current;
        if (weg || !eltern) return;
        const rahmen = document.createElement("div");
        rahmen.className = "sa-musik-deck";
        const el = document.createElement("div");
        rahmen.appendChild(el);
        if (wandEl) rahmen.style.cssText = `position:absolute;left:0;top:0;width:${PLAYER.b}px;height:${PLAYER.h}px;transform-origin:0 0;transform:translate(-4000px,0);background:#000`;
        eltern.appendChild(rahmen);
        const v = stand.current.video;
        d = { p: null, el: rahmen, bereit: false, nr: v.nr, laut: -1, wartet: 0, lage: "" };
        d.p = new YT.Player(el, {
          host: "https://www.youtube-nocookie.com",
          width: "100%",
          height: "100%",
          videoId: v.id,
          playerVars: { ...PLAYER_VARS, origin: window.location.origin, start: Math.max(0, Math.floor(sollVon(v, cb.current.serverJetzt()))) },
          events: {
            onReady: () => {
              if (weg) return;
              d.bereit = true;
              d.p.setVolume(0);
              deck.current = d;
              setBereit(true);
            },
            onStateChange: (e) => {
              const s = stand.current.video;
              if (d.nr !== s.nr) return;
              if (e.data === YT.PlayerState.PLAYING) {
                setBlockiert(false);
                setFehler("");
                const titel = d.p.getVideoData?.()?.title;
                if (titel && !s.titel && gemeldet.current.titel !== s.nr) {
                  gemeldet.current.titel = s.nr;
                  cb.current.onTitel(s.nr, titel);
                }
              } else if (e.data === YT.PlayerState.ENDED && gemeldet.current.ende !== s.nr) {
                gemeldet.current.ende = s.nr;
                cb.current.onEnde(s.nr);
              }
            },
            onError: (e) => {
              if (d.nr !== stand.current.video.nr) return;
              // 101/150: darf nicht eingebettet laufen — dazu gehören alle altersbeschränkten Videos (ab 18)
              setFehler(e.data === 101 || e.data === 150 ? "Dieses Lied läuft nur direkt auf YouTube (ab 18 oder vom Kanal nicht freigegeben) — such dir ein anderes aus." : "Dieses Video lässt sich nicht abspielen.");
            },
          },
        });
      })
      .catch((e) => !weg && setFehler(e.message));
    return () => {
      weg = true;
      deck.current = null;
      setBereit(false);
      cb.current.onLoch?.(false);
      if (d) {
        try {
          d.p?.destroy();
        } catch {
          /* schon weg */
        }
        d.el.remove();
      }
    };
  }, [erlaubt, wandEl]);

  // am Bildschirm der Kabine: jedes Bild den Player auf dessen vier Ecken legen
  useEffect(() => {
    if (!wandEl || !bereit) return undefined;
    let raf = 0;
    const lauf = () => {
      if (!laufRef) raf = requestAnimationFrame(lauf);
      const d = deck.current;
      if (!d) return;
      const t = verzerrung(cb.current.ecken?.() || null) || "translate(-4000px,0)";
      if (t !== d.lage) {
        d.lage = t;
        d.el.style.transform = t;
      }
    };
    cb.current.onLoch?.(true);
    if (laufRef) laufRef.current = lauf;
    else raf = requestAnimationFrame(lauf);
    return () => {
      cancelAnimationFrame(raf);
      if (laufRef) laufRef.current = null;
      cb.current.onLoch?.(false);
    };
  }, [wandEl, bereit, laufRef]);

  // Takt: das richtige Lied laden, im Gleichlauf halten, Lautstärke stellen
  useEffect(() => {
    if (!bereit) return undefined;
    const takt = () => {
      const d = deck.current;
      if (!d || !d.p.getPlayerState) return;
      const s = stand.current;
      const jetzt = cb.current.serverJetzt();
      const soll = sollVon(s.video, jetzt);
      if (d.nr !== s.video.nr) {
        d.nr = s.video.nr;
        d.wartet = 0;
        setFehler("");
        d.p.loadVideoById({ videoId: s.video.id, startSeconds: Math.max(0, soll) });
        return;
      }
      const zustand = d.p.getPlayerState();
      const ist = d.p.getCurrentTime?.() || 0;
      if (soll < 0) {
        if (zustand === 1) {
          d.p.pauseVideo();
          d.p.seekTo(0, true);
        }
      } else {
        if (zustand === 2 || zustand === 5) d.p.playVideo();
        if (zustand === 1 && Math.abs(ist - soll) > NACHSPULEN_S) d.p.seekTo(soll, true);
        if (zustand === -1 || zustand === 5) {
          d.wartet += 1;
          // (wie in PartyMusik.jsx: „nicht gestartet“ einmal je Sekunde neu anstoßen)
          if (zustand === -1 && d.wartet % 5 === 0) d.p.playVideo();
          if (d.wartet >= 8) setBlockiert(true);
        } else d.wartet = 0;
        // wer erst nach dem Ende dazukommt: das Lied ist vorbei
        const dauer = d.p.getDuration?.() || 0;
        if (dauer > 0 && soll > dauer + 1 && gemeldet.current.ende !== d.nr) {
          gemeldet.current.ende = d.nr;
          cb.current.onEnde(d.nr);
        }
      }
      const v = soll < 0 ? 0 : Math.round(Math.max(0, Math.min(1, s.laut)) * 100);
      if (v !== d.laut) {
        d.laut = v;
        d.p.setVolume(v);
      }
    };
    takt();
    const i = setInterval(takt, TICK_MS);
    return () => clearInterval(i);
  }, [bereit]);

  if (!erlaubt) {
    return (
      <div className="sa-panel pk-karaoke-bild">
        <div className="sa-musik-frage">
          <span>Das Karaoke-Video kommt von YouTube.</span>
          <button type="button" className="sa-btn sa-btn-sm" onClick={onErlauben}>
            <Volume2 size={14} /><span>Musik einschalten</span>
          </button>
          <small>Lädt den Player von YouTube; dabei gehen Daten an Google.</small>
        </div>
      </div>
    );
  }
  const start = blockiert && !fehler && (
    <button type="button" className="sa-btn sa-btn-sm" onClick={() => deck.current?.p.playVideo()}>
      <Play size={14} /><span>Lied starten</span>
    </button>
  );
  if (wandEl) {
    if (!blockiert && !fehler) return null;
    return (
      <div className="sa-panel sa-musik pk-musik-klein">
        {start}
        {fehler && <div className="sa-musik-titel" title={fehler}>{fehler}</div>}
      </div>
    );
  }
  return (
    <div className="sa-panel pk-karaoke-bild">
      <div className="pk-karaoke-player" ref={huelle} />
      {start}
      <div className="sa-musik-titel" title={fehler || video.titel}>{fehler || video.titel || "Karaoke"}</div>
    </div>
  );
}
