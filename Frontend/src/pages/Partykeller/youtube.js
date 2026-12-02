// youtube.js — die Player-Schnittstelle von YouTube laden und eine Playlist auslesen.
//
// Beides spricht YouTube an: nur aufrufen, wenn die Musik von YouTube erlaubt ist (prefs.js `musik`).

import { leseFehlerText } from "./listeText.js";

let apiPromise = null;
/** Die YouTube-Player-Schnittstelle laden (einmal je Seite). */
export function ladeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      const vorher = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        vorher?.();
        resolve(window.YT);
      };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.async = true;
      s.onerror = () => {
        apiPromise = null;
        reject(new Error("YouTube ist nicht erreichbar."));
      };
      document.head.appendChild(s);
    });
  }
  return apiPromise;
}

const LISTEN_ID = /^[A-Za-z0-9_-]{10,64}$/;
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const WARTE_MS = 12000;

// Fehler des Players, die für jeden gleich gelten: 100 = gelöscht oder privat, 101/150 = darf nicht eingebettet laufen —
// dazu gehören alle altersbeschränkten Videos (ab 18): YouTube zeigt sie in keinem eingebetteten Player, auch nicht
// nach Anmeldung („Dieses Video hat eine Altersbeschränkung und ist nur auf YouTube verfügbar“, gemessen 26.11.2026).
export const SPERR_FEHLER = new Set([100, 101, 150]);

const PRUEF_MS = 10000; // so lange darf eine Prüfung dauern, sonst gilt sie als „weiß nicht“
const PRUEF_RUHE_MS = 20000; // so lange bleibt der Prüf-Player nach der letzten Prüfung stehen
const geprueft = new Map(); // Video-ID → Promise<{ ok: true } | { ok: false, code } | null>
const pruefSchlange = [];
let pruefer = null; // { p, huelle, bereit: Promise, aktiv: { id, fertig } | null }
let pruefLaeuft = false; // immer nur eine Prüfung zugleich (sonst gehörten Meldungen des Players zum falschen Lied)
let pruefRuhe = 0;

function prueferWeg() {
  if (!pruefer) return;
  try {
    pruefer.p?.destroy?.();
  } catch {
    /* schon weg */
  }
  pruefer.huelle.remove();
  pruefer = null;
}

/** Den unsichtbaren Prüf-Player anlegen (einmal; er prüft ein Lied nach dem anderen). */
function baueTester(YT) {
  const huelle = document.createElement("div");
  huelle.setAttribute("aria-hidden", "true");
  huelle.style.cssText = "position:fixed;left:-400px;top:0;width:200px;height:200px;opacity:0;pointer-events:none";
  const el = document.createElement("div");
  huelle.appendChild(el);
  document.body.appendChild(huelle);
  const t = { p: null, huelle, aktiv: null, bereit: null };
  t.bereit = new Promise((resolve) => {
    t.p = new YT.Player(el, {
      host: "https://www.youtube-nocookie.com",
      width: "200",
      height: "200",
      playerVars: { autoplay: 0, controls: 0, playsinline: 1, origin: window.location.origin },
      events: {
        onReady: () => resolve(),
        // 5 = vorgeladen: Das Video ließe sich abspielen
        onStateChange: (e) => {
          if (e.data !== YT.PlayerState.CUED || !t.aktiv) return;
          const vid = t.p.getVideoData?.()?.video_id;
          if (!vid || vid === t.aktiv.id) t.aktiv.fertig({ ok: true });
        },
        onError: (e) => t.aktiv?.fertig(SPERR_FEHLER.has(e.data) ? { ok: false, code: e.data } : null),
      },
    });
  });
  return t;
}

async function pruefeNaechstes() {
  if (pruefLaeuft || !pruefSchlange.length) return;
  pruefLaeuft = true;
  clearTimeout(pruefRuhe);
  const { id, resolve } = pruefSchlange.shift();
  let ergebnis = null;
  try {
    const YT = await ladeApi();
    if (!pruefer) pruefer = baueTester(YT);
    const t = pruefer;
    await t.bereit;
    ergebnis = await new Promise((fertig) => {
      const frist = setTimeout(() => fertig("frist"), PRUEF_MS);
      t.aktiv = {
        id,
        fertig: (r) => {
          clearTimeout(frist);
          fertig(r);
        },
      };
      // nur vorladen, nicht abspielen: Ein gesperrtes Video meldet seinen Fehler schon dabei
      t.p.cueVideoById({ videoId: id });
    });
    t.aktiv = null;
    // keine Antwort: Der Player kann in einem unklaren Zustand sein (eine späte Meldung gehörte sonst zum nächsten Lied)
    if (ergebnis === "frist") {
      ergebnis = null;
      prueferWeg();
    }
  } catch {
    ergebnis = null;
    prueferWeg();
  }
  // „weiß nicht“ nicht merken: beim nächsten Mal noch einmal versuchen
  if (!ergebnis) geprueft.delete(id);
  resolve(ergebnis);
  pruefLaeuft = false;
  if (pruefSchlange.length) pruefeNaechstes();
  else pruefRuhe = setTimeout(prueferWeg, PRUEF_RUHE_MS);
}

/**
 * Läuft dieses Video im eingebetteten Player? → { ok: true }, { ok: false, code } (gesperrt, siehe SPERR_FEHLER) oder
 * null (ließ sich nicht klären). Ein unsichtbarer Player lädt das Video nur vor, abgespielt wird nichts; das Ergebnis
 * gilt für die ganze Seite. Nur aufrufen, wenn die Musik von YouTube erlaubt ist.
 */
export function pruefeVideo(id) {
  if (!VIDEO_ID.test(String(id))) return Promise.resolve(null);
  if (!geprueft.has(id)) {
    geprueft.set(
      id,
      new Promise((resolve) => {
        pruefSchlange.push({ id, resolve });
        pruefeNaechstes();
      }),
    );
  }
  return geprueft.get(id);
}

/** Steckt in dem Text ein Link auf eine YouTube-Playlist (…list=…)? → deren Kennung oder null. */
export function playlistId(text) {
  const m = String(text || "").match(/[?&]list=([A-Za-z0-9_-]+)/);
  return m && LISTEN_ID.test(m[1]) ? m[1] : null;
}

/**
 * Die Lieder einer YouTube-Playlist: → Liste der Video-IDs in der Reihenfolge der Playlist (YouTube nennt höchstens
 * die ersten 200). Dafür gibt es ohne Schlüssel keinen Abruf — ein unsichtbarer Player lädt die Playlist (ohne etwas
 * abzuspielen) und wird gefragt, was darin steht. Private und leere Playlists schlagen fehl.
 */
export async function holePlaylist(id) {
  if (!LISTEN_ID.test(String(id))) throw new Error("Das ist kein Link auf eine Playlist.");
  const YT = await ladeApi();
  return new Promise((resolve, reject) => {
    // YouTube ersetzt das Element durch seinen Rahmen; die Hülle liegt außerhalb des Bilds und wird am Ende entfernt
    const huelle = document.createElement("div");
    huelle.setAttribute("aria-hidden", "true");
    huelle.style.cssText = "position:fixed;left:-400px;top:0;width:200px;height:200px;opacity:0;pointer-events:none";
    const el = document.createElement("div");
    huelle.appendChild(el);
    document.body.appendChild(huelle);
    let player = null;
    let takt = 0;
    let frist = 0;
    let fertig = false;
    const ende = (fehler, ids) => {
      if (fertig) return;
      fertig = true;
      clearInterval(takt);
      clearTimeout(frist);
      try {
        player?.destroy?.();
      } catch {
        /* schon weg */
      }
      huelle.remove();
      if (fehler) reject(fehler);
      else resolve(ids);
    };
    const schauen = () => {
      const liste = player?.getPlaylist?.();
      if (!Array.isArray(liste) || !liste.length) return;
      const ids = [...new Set(liste.filter((v) => VIDEO_ID.test(String(v))))];
      if (ids.length) ende(null, ids);
    };
    frist = setTimeout(() => ende(new Error(leseFehlerText(id))), WARTE_MS);
    try {
      player = new YT.Player(el, {
        host: "https://www.youtube-nocookie.com",
        width: "200",
        height: "200",
        playerVars: { listType: "playlist", list: id, autoplay: 0, controls: 0, playsinline: 1, origin: window.location.origin },
        events: {
          // die Liste steht kurz nach „bereit“ da, manchmal erst nach dem ersten Zustandswechsel: nachfragen, bis sie da ist
          onReady: () => {
            schauen();
            takt = setInterval(schauen, 250);
          },
          onStateChange: schauen,
          onError: () => {
            // ein einzelnes gesperrtes Video am Anfang der Playlist meldet auch einen Fehler — die Liste kann trotzdem da sein
            schauen();
          },
        },
      });
    } catch (e) {
      ende(e instanceof Error ? e : new Error("YouTube ist nicht erreichbar."));
    }
  });
}
