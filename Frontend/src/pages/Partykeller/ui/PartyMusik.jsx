// ui/PartyMusik.jsx — die Musik aus dem Partykeller. Seit 25.11.2026 läuft das YouTube-Video wieder im Saal: in einem
// Feld unten links an der LED-Wand hinter dem DJ (wandEl gesetzt; beide Decks liegen am selben Fleck, das hörbare
// vorn). Im Sparmodus, am Handy und wenn man es im Menü abschaltet, liegen die Player außerhalb des Bilds.
// (Die Beschreibung unten spricht noch von „Leinwänden“: Bis Runde 9 waren es zwei neben der LED-Wand.)
//
// An den Leinwänden (wandEl gesetzt): Die Player liegen HINTER dem Spielbild in einer eigenen Ebene; die Szene macht
// das Bild an der Leinwand durchsichtig (onWand sagt ihr, welche gerade ein Video zeigt), und jeder Player wird jedes
// Bild so verzerrt, dass er genau im Loch sitzt (../videoWand.js, wandEcken liefert die Ecken). Links läuft das
// aktuelle Lied, rechts während eines Übergangs das kommende. Das kleine Fenster erscheint dann nur noch, wenn es
// etwas zu tun gibt: Musik erlauben, Musik starten (der Browser verlangt einen Klick) oder ein Fehler.
//
// Der Server sagt nur, welches Video seit wann läuft (Backend/partykeller/party.js). Dieses Bauteil lädt den Player von
// YouTube, spult an die Stelle, an der alle anderen auch sind, und hält sie (Abweichung über 0,6 s → nachspulen).
// Lautstärke = Regler des DJs × eigene Lautstärke (das rechnet Keller.jsx).
//
// Zwei Player („Decks“) für echte Übergänge: Kündigt der Server einen Wechsel an (party.wechsel), lädt das freie Deck
// das nächste Lied, hält es am Anfang bereit und startet es zur vereinbarten Zeit leise. Über die Dauer des Übergangs
// wird das alte leiser und das neue lauter (gleiche Lautheit in der Mitte: Sinus/Kosinus statt gerader Linie). Ist der
// Wechsel vollzogen, läuft das neue Lied ohne Unterbrechung weiter — es ist dasselbe Deck.
//
// Der Takt der Lichter soll zu dem passen, was man HÖRT: Jeder Browser liegt ein paar Zehntel neben der Sollstelle.
// Das Bauteil misst diesen Abstand am laufenden Lied und meldet ihn (onVersatz) — die Szene rechnet ihn ein.
//
// Geladen wird YouTube erst, wenn man es erlaubt hat (Knopf „Musik einschalten“, gemerkt in ../prefs.js): vorher geht
// nichts an Google. Der Player kommt von youtube-nocookie.com. Das Video bleibt sichtbar — YouTube erlaubt kein
// verstecktes Abspielen, und so sieht man auch, was läuft. Werbung, die YouTube vor ein Video setzt, lässt sich nicht
// abschalten; wer sie bekommt, hört solange nichts und wird danach an die gemeinsame Stelle gespult.
//
// Gesperrte Lieder (seit 26.11.2026): Altersbeschränkte Videos (ab 18) und solche, die der Kanal nicht zum Einbetten
// freigibt, spielt YouTube hier nie ab (Fehler 150, siehe ../youtube.js SPERR_FEHLER). Jeder Browser meldet das sofort
// (onGesperrt), der Server überspringt das Lied — auch, wenn es im Übergang kommt. Damit es gar nicht erst dazu kommt,
// prüft ein unsichtbarer Player die nächsten Lieder der Playlist vorab (pruefeVideo), und der Server nimmt gesperrte
// heraus. Bis zur Antwort liegt der Player mit YouTubes Sperrbild nicht an der Wand.
import React, { useEffect, useRef, useState } from "react";
import { Play, Volume2 } from "lucide-react";
import { anteil, sollVon } from "../musik.js";
import { ladeApi, pruefeVideo, SPERR_FEHLER } from "../youtube.js";
import { PLAYER, verzerrung } from "../videoWand.js";

const TICK_MS = 200;
const SPERRE_NOCHMAL_MS = 3000; // ein gesperrtes Lied so oft erneut melden, bis der Server es übersprungen hat
const VORAB = 3; // so viele der nächsten Lieder werden vorab geprüft
/** Was man sieht, solange ein gesperrtes Lied übersprungen wird. */
const sperrText = (code) => (code === 100 ? "Dieses Video gibt es bei YouTube nicht mehr — es wird übersprungen." : "Dieses Lied läuft nur direkt auf YouTube (ab 18 oder vom Kanal nicht freigegeben) — es wird übersprungen.");
const NACHSPULEN_S = 0.6; // weicht ein Deck weiter von der Sollstelle ab, wird gespult
const AUSKLANG_VORLAUF_S = 2.2; // so viel früher als der Übergang lang ist, meldet der Browser „gleich zu Ende“
const PLAYER_VARS = { autoplay: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, iv_load_policy: 3 };

/**
 * @param {{ video: { id: string, nr: number, titel: string, von: string, startAt: number, pauseBei: number | null },
 *   wechsel: { ab: number, um: number, video: object | null } | null, blende: number, naechstesDa: boolean,
 *   laut: number, erlaubt: boolean, istDj: boolean, serverJetzt: () => number, onErlauben: () => void,
 *   onTitel: (nr: number, titel: string) => void, onEnde: (nr: number) => void, onAusklang: (nr: number) => void,
 *   onDauer: (nr: number, sek: number) => void, onVersatz: (ms: number) => void,
 *   kommende: { id: string, wartet?: boolean }[], onGesperrt: (m: { id: string, code: number, nr?: number }) => void }} props
 *   laut: 0…1 (schon mit allem verrechnet); erlaubt: YouTube darf geladen werden; wechsel: laufender Übergang;
 *   blende: Dauer des Übergangs in Sekunden (0 = harter Wechsel); naechstesDa: in der Playlist wartet ein Lied;
 *   kommende: die Playlist (die nächsten werden vorab geprüft); onGesperrt: ein Lied läuft hier nie (nr: laufend/kommend)
 */
export default function PartyMusik({ video, wechsel = null, blende = 0, naechstesDa = false, laut, erlaubt, istDj, serverJetzt, onErlauben, onTitel, onEnde, onAusklang, onDauer, onVersatz, kommende = [], onGesperrt = null, wandEl = null, wandEcken = null, onWand = null, laufRef = null }) {
  const huelle = useRef(null);
  const decks = useRef([]); // [{ p, el, bereit, nr, laut, wartet, fehler: { nr, id, code, um } | null }]
  const stand = useRef({ video, wechsel, blende, naechstesDa, laut, istDj });
  const gemeldet = useRef({ titel: new Set(), ende: 0, ausklang: 0, dauer: 0 });
  const proben = useRef([]); // letzte Messungen „Ist minus Soll“ des laufenden Lieds
  const [bereit, setBereit] = useState(false);
  const [blockiert, setBlockiert] = useState(false); // der Browser lässt den Ton erst nach einem Klick zu
  const [fehler, setFehler] = useState("");
  stand.current = { video, wechsel, blende, naechstesDa, laut, istDj };
  // „Musik starten“: Der Browser lässt Ton erst nach einem Klick oder Tastendruck zu. Den Knopf selbst erreicht man
  // im Spiel aber kaum (die Maus ist gefangen; nach Esc liegt das Menü darüber — Nutzer 26.11.2026: „kann den nicht
  // mal anklicken“). Deshalb zählt jeder Klick und jeder Tastendruck irgendwo auf der Seite: Er startet die Musik.
  useEffect(() => {
    if (!blockiert) return undefined;
    const los = () => decks.current.forEach((d) => d.nr !== null && d.p?.playVideo?.());
    window.addEventListener("pointerdown", los, true);
    window.addEventListener("keydown", los, true);
    return () => {
      window.removeEventListener("pointerdown", los, true);
      window.removeEventListener("keydown", los, true);
    };
  }, [blockiert]);
  const cb = useRef({});
  cb.current = { onTitel, onEnde, onAusklang, onDauer, onVersatz, onGesperrt, serverJetzt, wandEcken, onWand };
  const wandBelegt = useRef("");

  // Die nächsten Lieder der Playlist vorab prüfen: Ist eins gesperrt, nimmt der Server es heraus, bevor es dran ist —
  // so reißt kein Übergang ab. (Das Ergebnis gilt für die ganze Seite; jedes Lied wird nur einmal geprüft.)
  const vorab = kommende
    .filter((w) => !w.wartet)
    .slice(0, VORAB)
    .map((w) => w.id)
    .join(" ");
  useEffect(() => {
    if (!erlaubt || !vorab) return undefined;
    let weg = false;
    for (const id of vorab.split(" ")) {
      pruefeVideo(id).then((r) => {
        if (!weg && r && !r.ok) cb.current.onGesperrt?.({ id, code: r.code });
      });
    }
    return () => {
      weg = true;
    };
  }, [erlaubt, vorab]);

  // Beide Decks anlegen, sobald YouTube erlaubt ist
  useEffect(() => {
    if (!erlaubt) return undefined;
    let weg = false;
    const meine = [];
    ladeApi()
      .then((YT) => {
        const eltern = wandEl || huelle.current;
        if (weg || !eltern) return;
        const baue = (erstes) => {
          // YouTube ersetzt das Element durch seinen Rahmen: eigene Elemente, die React nicht verwaltet
          const rahmen = document.createElement("div");
          rahmen.className = "sa-musik-deck";
          const el = document.createElement("div");
          rahmen.appendChild(el);
          if (wandEl) {
            // an der Leinwand: fester Rahmen, der jedes Bild auf die Leinwand verzerrt wird; bis dahin außerhalb
            rahmen.style.cssText = `position:absolute;left:0;top:0;width:${PLAYER.b}px;height:${PLAYER.h}px;transform-origin:0 0;transform:translate(-4000px,0);background:#000`;
          }
          eltern.appendChild(rahmen);
          const v = stand.current.video;
          const deck = { p: null, el: rahmen, bereit: false, nr: erstes ? v.nr : null, laut: -1, wartet: 0, fehler: null };
          deck.p = new YT.Player(el, {
            host: "https://www.youtube-nocookie.com",
            width: "100%",
            height: "100%",
            ...(erstes ? { videoId: v.id } : {}),
            playerVars: { ...PLAYER_VARS, autoplay: erstes ? 1 : 0, origin: window.location.origin, ...(erstes ? { start: Math.max(0, Math.floor(sollVon(v, cb.current.serverJetzt()))) } : {}) },
            events: {
              onReady: () => {
                if (weg) return;
                deck.bereit = true;
                deck.p.setVolume(0);
                setBereit(true);
              },
              onStateChange: (e) => {
                const s = stand.current;
                if (e.data === YT.PlayerState.PLAYING) {
                  deck.fehler = null;
                  if (deck.nr === s.video.nr) {
                    setBlockiert(false);
                    setFehler("");
                  }
                  // Titel melden, wenn der Server ihn für diese Spur noch nicht kennt
                  const spur = [s.video, s.wechsel?.video].find((x) => x && x.nr === deck.nr);
                  const titel = deck.p.getVideoData?.()?.title;
                  if (spur && titel && !spur.titel && !gemeldet.current.titel.has(spur.nr)) {
                    gemeldet.current.titel.add(spur.nr);
                    cb.current.onTitel(spur.nr, titel);
                  }
                } else if (e.data === YT.PlayerState.ENDED && deck.nr === s.video.nr && gemeldet.current.ende !== deck.nr) {
                  gemeldet.current.ende = deck.nr;
                  cb.current.onEnde(deck.nr);
                }
              },
              onError: (e) => {
                const s = stand.current;
                const spur = [s.video, s.wechsel?.video].find((x) => x && x.nr === deck.nr);
                if (!spur) return;
                // 100: gelöscht oder privat; 101/150: darf nicht eingebettet laufen (auch: ab 18). Das gilt für alle
                // gleich — sofort melden, der Server überspringt es (das laufende Lied wie das im Übergang kommende)
                const gesperrt = SPERR_FEHLER.has(e.data);
                if (gesperrt) {
                  deck.fehler = { nr: deck.nr, id: spur.id, code: e.data, um: Date.now() };
                  cb.current.onGesperrt?.({ nr: deck.nr, id: spur.id, code: e.data });
                }
                if (deck.nr !== s.video.nr) return;
                setFehler(gesperrt ? sperrText(e.data) : "Dieses Video lässt sich nicht abspielen.");
                if (gesperrt) return;
                // andere Fehler können am eigenen Browser oder Netz liegen: dann beendet nur der DJ das Lied für alle
                const nr = deck.nr;
                if (s.istDj && gemeldet.current.ende !== nr) {
                  gemeldet.current.ende = nr;
                  setTimeout(() => cb.current.onEnde(nr), 6000);
                }
              },
            },
          });
          meine.push(deck);
        };
        baue(true);
        baue(false);
        decks.current = meine;
      })
      .catch((e) => !weg && setFehler(e.message));
    return () => {
      weg = true;
      decks.current = [];
      setBereit(false);
      for (const d of meine) {
        try {
          d.p?.destroy();
        } catch {
          /* schon weg */
        }
        d.el.remove();
      }
    };
  }, [erlaubt, wandEl]);

  // An den Leinwänden: jedes Bild die Player auf ihre Leinwand legen (0 = links: laufendes Lied, 1 = rechts: das
  // kommende im Übergang). Liegt die Leinwand nicht im Bild, parkt der Player außerhalb — ausgeblendet würde
  // YouTube ihn anhalten.
  useEffect(() => {
    if (!wandEl || !bereit) return undefined;
    let raf = 0;
    // laufRef gesetzt: die Szene ruft das Verlegen selbst, gleich nachdem sie ihr Bild gezeichnet hat — mit einer
    // eigenen Bildschleife hinge das Video beim Umschauen ein Bild hinter dem Loch her
    const lauf = () => {
      if (!laufRef) raf = requestAnimationFrame(lauf);
      const ecken = cb.current.wandEcken?.() || [null, null];
      for (const d of decks.current) {
        const m = d.seite >= 0 ? verzerrung(ecken[d.seite]) : null;
        const t = m || "translate(-4000px,0)";
        if (t !== d.lage) {
          d.lage = t;
          d.el.style.transform = t;
        }
      }
    };
    if (laufRef) laufRef.current = lauf;
    else raf = requestAnimationFrame(lauf);
    return () => {
      cancelAnimationFrame(raf);
      if (laufRef) laufRef.current = null;
      wandBelegt.current = "";
      cb.current.onWand?.([false, false]);
    };
  }, [wandEl, bereit, laufRef]);

  // Der Takt: Spuren auf die Decks verteilen, im Gleichlauf halten, Lautstärken stellen, melden
  useEffect(() => {
    if (!bereit) return undefined;
    const takt = () => {
      const s = stand.current;
      const jetzt = cb.current.serverJetzt();
      const spuren = [s.video, s.wechsel?.video].filter(Boolean);
      const alle = decks.current.filter((d) => d.bereit);
      // Decks, deren Lied nicht mehr gebraucht wird, anhalten und freigeben
      for (const d of alle) {
        if (d.nr === null || spuren.some((x) => x.nr === d.nr)) continue;
        d.p.stopVideo();
        d.nr = null;
      }
      // Zwei Decks mit demselben Lied darf es nie geben (man hörte es doppelt, leicht versetzt): das zweite freigeben
      const belegt = new Set();
      for (const d of decks.current) {
        if (d.nr === null) continue;
        if (!belegt.has(d.nr)) {
          belegt.add(d.nr);
          continue;
        }
        if (d.bereit) d.p.stopVideo();
        d.nr = null;
      }
      // Lieder ohne Deck auf ein freies legen. Gefragt wird bei ALLEN Decks, auch den noch nicht fertigen: Das erste
      // Deck wird schon mit dem laufenden Lied angelegt. War das zweite zufällig früher fertig, bekam es dasselbe
      // Lied noch einmal — und sobald das erste fertig war, liefen beide.
      for (const spur of spuren) {
        if (decks.current.some((d) => d.nr === spur.nr)) continue;
        const frei = alle.find((d) => d.nr === null);
        if (!frei) continue;
        frei.nr = spur.nr;
        frei.wartet = 0;
        frei.fehler = null;
        frei.p.setVolume(0);
        frei.laut = 0;
        frei.p.loadVideoById({ videoId: spur.id, startSeconds: Math.max(0, sollVon(spur, jetzt)) });
        if (spur.nr === s.video.nr) setFehler("");
      }
      for (const d of alle) {
        const spur = spuren.find((x) => x.nr === d.nr);
        // gesperrt (onError): Der Player zeigt nur YouTubes Sperrbild — nicht an die Wand damit
        const gesperrt = !!spur && d.fehler?.nr === d.nr;
        const vorn = !!spur && !gesperrt && anteil(d.nr, s.video, s.wechsel, jetzt) >= 0.5;
        d.el.style.zIndex = vorn ? "1" : "0";
        d.el.style.visibility = spur ? "" : "hidden";
        // an den Leinwänden: das laufende Lied links, das kommende (im Übergang) rechts
        d.seite = !spur || gesperrt ? -1 : d.nr === s.video.nr ? 0 : 1;
        if (gesperrt) {
          // nichts anstoßen (der Player bliebe im Zustand „nicht gestartet“ und es hieße „Musik starten“); erneut
          // melden, bis der Server das Lied übersprungen hat — eine Meldung kann im Wechsel untergehen
          if (Date.now() - d.fehler.um >= SPERRE_NOCHMAL_MS) {
            d.fehler.um = Date.now();
            cb.current.onGesperrt?.({ nr: d.nr, id: d.fehler.id, code: d.fehler.code });
          }
          continue;
        }
        if (!spur || !d.p.getPlayerState) continue;
        const zustand = d.p.getPlayerState();
        const soll = sollVon(spur, jetzt);
        const ist = d.p.getCurrentTime?.() || 0;
        const haupt = d.nr === s.video.nr;
        if (spur.pauseBei !== null) {
          if (zustand === 1 || zustand === 3) d.p.pauseVideo();
          if (Math.abs(ist - soll) > NACHSPULEN_S) d.p.seekTo(soll, true);
        } else if (soll < 0) {
          // das kommende Lied ist geladen, aber noch nicht dran: am Anfang bereithalten
          if (zustand === 1) {
            d.p.pauseVideo();
            d.p.seekTo(0, true);
          }
        } else {
          if (zustand === 2 || zustand === 5) d.p.playVideo();
          if (zustand === 1 && Math.abs(ist - soll) > NACHSPULEN_S) d.p.seekTo(soll, true);
          // startet es nicht von selbst (Browser verlangt einen Klick), den Knopf zeigen
          if (zustand === -1 || zustand === 5) {
            d.wartet += 1;
            // „nicht gestartet“ (−1) wurde bisher nie wieder angestoßen: einmal je Sekunde neu versuchen — hat man
            // inzwischen irgendwo geklickt, läuft es dann von selbst an
            if (zustand === -1 && d.wartet % 5 === 0) d.p.playVideo();
            if (haupt && d.wartet >= 8) setBlockiert(true);
          } else d.wartet = 0;
          if (haupt && zustand === 1) {
            // Abstand zur Sollstelle: der Player meldet seine Stelle nur alle paar Zehntel, also zu früh — die
            // größte der letzten Messungen ist die frischeste
            proben.current.push(ist - soll);
            if (proben.current.length > 12) proben.current.shift();
            cb.current.onVersatz?.(Math.round(Math.max(...proben.current) * 1000));
            const dauer = d.p.getDuration?.() || 0;
            if (dauer > 0 && gemeldet.current.dauer !== d.nr) {
              gemeldet.current.dauer = d.nr;
              proben.current = [];
              cb.current.onDauer?.(d.nr, dauer);
            }
            // gleich zu Ende: mit eingestelltem Übergang das nächste Lied schon jetzt hereinholen
            if (dauer > 30 && s.blende > 0 && s.naechstesDa && !s.wechsel && dauer - ist <= s.blende + AUSKLANG_VORLAUF_S && gemeldet.current.ausklang !== d.nr) {
              gemeldet.current.ausklang = d.nr;
              cb.current.onAusklang?.(d.nr);
            }
          }
        }
        // (Runde 72: ganz leise — 1 % beim Hörer mal Regler des DJs — wurde auf 0 gerundet und war still; was über einem
        // Zwanzigstel liegt, bleibt bei mindestens 1, das Leiseste, was YouTube kann)
        const roh = spur.pauseBei !== null || soll < 0 ? 0 : Math.max(0, Math.min(1, s.laut)) * anteil(d.nr, s.video, s.wechsel, jetzt) * 100;
        const v = roh > 0.05 ? Math.max(1, Math.round(roh)) : 0;
        if (v !== d.laut) {
          d.laut = v;
          d.p.setVolume(v);
        }
      }
    };
    const mitWand = () => {
      takt();
      // der Szene sagen, welche Leinwand gerade ein Video zeigt (nur bei Änderung)
      const belegt = [0, 1].map((seite) => decks.current.some((d) => d.seite === seite));
      if (cb.current.onWand && belegt.join() !== wandBelegt.current) {
        wandBelegt.current = belegt.join();
        cb.current.onWand(belegt);
      }
    };
    mitWand();
    const i = setInterval(mitWand, TICK_MS);
    return () => clearInterval(i);
  }, [bereit]);

  // Kein Video mehr im Bild (Nutzer 24.11.2026: „wir brauchen kein Video“): Die Player liegen außerhalb des Bilds
  // (ausgeblendet hielte YouTube sie an). Zu sehen ist nur noch ein kleines Fenster, wenn es etwas zu tun gibt —
  // Musik erlauben, Musik starten (der Browser verlangt einen Klick) oder ein Fehler.
  if (!wandEl && erlaubt) {
    return (
      <>
        <div className="pk-musik-weg" ref={huelle} aria-hidden="true" />
        {(blockiert || fehler) && (
          <div className="sa-panel sa-musik pk-musik-klein">
            {blockiert && (
              <button type="button" className="sa-btn sa-btn-sm" onClick={() => decks.current.forEach((d) => d.nr !== null && d.p.playVideo())}>
                <Play size={14} /><span>Musik starten</span>
              </button>
            )}
            {fehler && <div className="sa-musik-titel" title={fehler}>{fehler}</div>}
          </div>
        )}
      </>
    );
  }
  const kommt = wechsel?.video || null;
  const titel = kommt ? `Übergang zu: ${kommt.titel || "nächstes Lied"}` : video.titel || "Musik aus dem Partykeller";
  // an den Leinwänden: das kleine Fenster nur, wenn es etwas zu tun gibt
  if (wandEl && erlaubt && !blockiert && !fehler) return null;
  if (wandEl && erlaubt) {
    return (
      <div className="sa-panel sa-musik pk-musik-klein">
        {blockiert && (
          <button type="button" className="sa-btn sa-btn-sm" onClick={() => decks.current.forEach((d) => d.nr !== null && d.p.playVideo())}>
            <Play size={14} /><span>Musik starten</span>
          </button>
        )}
        {fehler && <div className="sa-musik-titel" title={fehler}>{fehler}</div>}
      </div>
    );
  }
  return (
    <div className="sa-panel sa-musik">
      {erlaubt ? (
        <div className="sa-musik-bild" ref={huelle}>
          {blockiert && (
            <button type="button" className="sa-btn sa-btn-sm sa-musik-start" onClick={() => decks.current.forEach((d) => d.nr !== null && d.p.playVideo())}>
              <Play size={14} /><span>Musik starten</span>
            </button>
          )}
        </div>
      ) : (
        <div className="sa-musik-frage">
          <span>Im Partykeller läuft Musik von YouTube.</span>
          <button type="button" className="sa-btn sa-btn-sm" onClick={onErlauben}>
            <Volume2 size={14} /><span>Musik einschalten</span>
          </button>
          <small>Lädt den Player von YouTube; dabei gehen Daten an Google.</small>
        </div>
      )}
      <div className="sa-musik-titel" title={titel}>{fehler || titel}</div>
    </div>
  );
}
