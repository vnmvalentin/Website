// ui/PartyPult.jsx — das Tablet am DJ-Pult: Musik (Playlist), Favoriten, Licht und Takt, Effekte.
//
// Wer am Pult steht (party.dj), bedient alles. Alle anderen sehen, was läuft, und können Lieder wünschen — auch aus
// ihren eigenen Favoriten. Jede Änderung geht an den Server (pk:party, Backend/partykeller/party.js) und von dort an
// alle; die Regler zeigen sofort den eigenen Wert und schicken ihn gebremst.
//
// Aufbau wie ein Tablet im Querformat: links die Leiste mit den Bereichen, oben der Stand (wer legt auf, Tempo mit
// Schlaglicht), rechts der Inhalt. Am Handy rutscht die Leiste nach unten.
//
// Favoriten liegen in diesem Browser und am Konto (prefs.js), sortierbar in Ordner und durchsuchbar. Ein Link auf
// eine YouTube-Playlist legt alle ihre Lieder auf einmal in die Playlist (youtube.js). Titel und Vorschaubilder
// kommen von YouTube — aber nur, wenn die Musik von YouTube erlaubt ist (vorher geht nichts dorthin).
import React, { useEffect, useRef, useState } from "react";
import { Box, Check, Lock, Rotate3d, SlidersHorizontal, Blinds, Tornado, Droplets, Orbit, MessageSquarePlus, ArrowDownToLine, ArrowUpFromLine, ArrowUpToLine, Circle, Cloud, Disc3, PartyPopper, Plane, Sparkle, Sun, Waves, FastForward, Flame, Folder, GripVertical, Lightbulb, ListMusic, ListPlus, ListVideo, Loader2, Minus, Music2, Pause, Pencil, Play, Plus, Rewind, Search, Shuffle, SkipForward, Sparkles, Square, Star, TrainFront, Trash2, Wind, X, Zap } from "lucide-react";
import { STIMMUNGEN, STROBO_NAMEN } from "../scene/technik.js";
import { ladeDrops, ladeEigenFarben, ladeFavoriten, ladeTakte, merkeDropzeit, merkePultLook, setzeOrdner, setzeTempo, speichereEigenFarben, speichereFavoriten } from "../prefs.js";

import { FAVORITEN_FREI, FAVORITEN_MAX, ORDNER_FREI, ORDNER_VIP, ORDNER_NAME_MAX, favoritFrei, leseDropzeit, ordnerFrei, ordnerName, zeigeDropzeit } from "../kontoStand.js";
import { holePlaylist, playlistId } from "../youtube.js";
import { leseFehlerText, vieleText } from "../listeText.js";
import { TEMPO_MAX, TEMPO_MIN, taktBei } from "../takt.js";
import { flugJetzt } from "../flug.js";
import { WELTEN, WUERFEL_ZEIT, wuerfelJetzt } from "../wuerfel.js";
import { FLUT_DAUER } from "../flut.js";
import { TORNADO } from "../tornado.js";
import DjAbstimmung from "./DjAbstimmung.jsx";
import VipBand from "./VipBand.jsx";
import TabletGeraet from "./TabletGeraet.jsx";
import { KAMERAS } from "../kamera.js";
import { useKonto } from "../../../utils/konto.js";

/** Pult-Looks (Reihenfolge wie prefs.js PULT_LOOKS): Name im Tablet und Farbmuster der Kachel (wie scene/technik.js PULT_STOFF). */
const PULT_LOOK_NAMEN = [
  ["standard", "Standard", "linear-gradient(90deg, #17171c 55%, #3a3b44 55%)"],
  ["gold", "Gold", "linear-gradient(90deg, #a87a22, #ffe39a 50%, #c9962e)"],
  ["holz", "Holz", "repeating-linear-gradient(90deg, #7a5232 0 9px, #b27f52 9px 15px, #94653d 15px 22px)"],
  ["neon", "Neon", "linear-gradient(90deg, #0b0b10 25%, #ff3f9e 25% 50%, #19d3c5 50% 75%, #0b0b10 75%)"],
];

// welche App beim Weglegen offen war (nur diese Sitzung; fehlt der Eintrag: Startbildschirm, "home" auch)
const MERK = "partykeller.tablet.pult";
const zeit = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const BLENDEN = [[0, "Aus"], [4, "4 s"], [8, "8 s"], [12, "12 s"]];
// Musikwünsche je Gast: so viele offene Wünsche gleichzeitig (0 = unbegrenzt)
const WUNSCH_JE = [[0, "Unbegrenzt"], [1, "1"], [2, "2"], [3, "3"], [5, "5"]];
// wohin ein neuer Wunsch in die Playlist kommt (Server: party.js WUNSCH_ORTE)
const WUNSCH_ORT = [["ende", "Ans Ende"], ["naechstes", "Als Nächstes"], ["zufall", "Zufällig dazwischen"]];
const WUNSCH_ORT_GAST = { naechstes: "Der DJ setzt Wünsche gerade vor seine eigenen Lieder.", zufall: "Der DJ setzt Wünsche gerade an eine zufällige Stelle der Playlist." };
const SCHALTER = [["kegel", "Lichtkegel"], ["laser", "Laser"], ["kugel", "Discokugel"], ["boden", "Tanzboden"], ["pyro", "Flammen von selbst"], ["beben", "Bildwackeln im Bass"], ["uv", "Schwarzlicht"]];
const PADS = [
  // (im Illusionswürfel stecken die Flammenwerfer im Boden — technik.js versenke)
  { id: "feuer", name: "Feuer", farbe: "#ff7a1a", Icon: Flame, nichtBei: ["wuerfel"] },
  { id: "co2", name: "CO₂", farbe: "#bfe8ff", Icon: Wind },
  { id: "nebel", name: "Nebelstoß", farbe: "#c9cedb", Icon: Cloud },
  { id: "blitz", name: "Lichtblitz", farbe: "#ffffff", Icon: Zap },
  { id: "konfetti", name: "Konfetti", farbe: "#f2e21b", Icon: Sparkles },
  { id: "funken", name: "Funken", farbe: "#ffd98a", Icon: Sparkle },
  { id: "blender", name: "Blender", farbe: "#fff1d0", Icon: Sun },
  { id: "blasen", name: "Seifenblasen", farbe: "#9fe0ff", Icon: Circle },
  { id: "ballons", name: "Luftballons", farbe: "#ff5f8f", Icon: PartyPopper },
  { id: "schaum", name: "Schaum", farbe: "#e8f0ff", Icon: Waves },
  { id: "laserkaefig", name: "Laserkäfig", farbe: "#35ff7a", Icon: Rotate3d },
  // Funkenvorhang (seit 27.11.2026): eine Wand aus Funken über die ganze Bühnenbreite
  { id: "vorhang", name: "Funkenvorhang", farbe: "#ffe7a8", Icon: Blinds },
  // mit VIP-Pass (event: geht als pk:event hinaus, nicht als Effekt). nichtBei: bei diesen großen Effekten ausgeblendet —
  // die Flieger stehen bei „Dach auf“ oben bei dessen Unter-Effekten; im Würfel und im Keller sähe sie niemand.
  { id: "gewitter", name: "Lichtgewitter", farbe: "#a9c8ff", Icon: Zap, event: true, hilfe: "Sieben Sekunden schlagen Blitze in die Tanzfläche" },
  { id: "ueberladung", name: "Überladung", farbe: "#ff9df0", Icon: Sparkle, event: true, hilfe: "Vier Schläge dunkel, dann zündet alles auf einmal" },
  { id: "flieger", name: "Flieger", farbe: "#d7dde8", Icon: Plane, event: true, hilfe: "Drei Jets ziehen knapp über das Dach", nichtBei: ["dach", "wuerfel", "abfahrt"] },
];
// große Effekte, die von selbst enden und keine Unter-Effekte haben
const VON_SELBST = ["bahn", "kippen", "tornado", "flut"];
const bild = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const EIGEN_VORGABE = ["#ff3f9e", "#19d3c5"];
// Auswahl „Ordner“ bei einem Favoriten: Sonderwerte neben den Ordnernamen (ein Name beginnt nie mit einem Leerzeichen)
const OHNE = " ohne";
const NEU = " neu";

/** Kleines Textfeld für einen Ordnernamen: Enter übernimmt, Esc oder Verlassen bricht ab. */
function OrdnerFeld({ start = "", onFertig, onAbbruch }) {
  const [text, setText] = useState(start);
  const feld = useRef(null);
  useEffect(() => {
    feld.current?.focus();
    feld.current?.select();
  }, []);
  return (
    <input
      ref={feld}
      className="pk-t-feld pk-t-ordnerfeld"
      value={text}
      maxLength={ORDNER_NAME_MAX}
      placeholder="Name des Ordners"
      aria-label="Name des Ordners"
      onChange={(e) => setText(e.target.value)}
      onBlur={onAbbruch}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          const name = ordnerName(text);
          if (name) onFertig(name);
          else onAbbruch();
        } else if (e.key === "Escape") {
          e.stopPropagation();
          onAbbruch();
        }
      }}
    />
  );
}

/**
 * Tempo eines Lieds (Schläge je Minute) zum Eintragen: leer = keines gemerkt. Übernommen wird beim Verlassen des
 * Felds oder mit Enter, damit halb getippte Zahlen nichts überschreiben.
 */
function BpmFeld({ wert, onWert, titel }) {
  const [text, setText] = useState(wert ? String(wert) : "");
  useEffect(() => {
    setText(wert ? String(wert) : "");
  }, [wert]);
  const fertig = () => {
    const n = Math.round(Number(text));
    if (!text.trim() || !Number.isFinite(n) || n <= 0) {
      setText("");
      if (wert) onWert(0);
      return;
    }
    const neu = Math.max(TEMPO_MIN, Math.min(TEMPO_MAX, n));
    setText(String(neu));
    if (neu !== wert) onWert(neu);
  };
  return (
    <label className="pk-t-bpmfeld" title="Tempo dieses Lieds in Schlägen je Minute — wird eingestellt, sobald du es auflegst">
      <input type="text" inputMode="numeric" maxLength={3} value={text} placeholder="–" aria-label={`Tempo von ${titel}`} onChange={(e) => setText(e.target.value.replace(/[^0-9]/g, ""))} onBlur={fertig} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
      <span>BPM</span>
    </label>
  );
}

/**
 * Dropzeit eines Lieds zum Eintragen („1:23“ oder Sekunden): leer = keine. Übernommen wird beim Verlassen des Felds
 * oder mit Enter; was sich nicht lesen lässt, springt auf den alten Wert zurück.
 */
function DropFeld({ wert, onWert, titel }) {
  const [text, setText] = useState(wert ? zeigeDropzeit(wert) : "");
  useEffect(() => {
    setText(wert ? zeigeDropzeit(wert) : "");
  }, [wert]);
  const fertig = () => {
    const s = leseDropzeit(text);
    if (s === null) {
      setText(wert ? zeigeDropzeit(wert) : "");
      return;
    }
    setText(s ? zeigeDropzeit(s) : "");
    if (s !== (wert || 0)) onWert(s);
  };
  return (
    <label className="pk-t-bpmfeld pk-t-dropfeld" title="Stelle im Lied, an der der Drop kommt (Minuten:Sekunden) — der Saal zählt 4 Sekunden vorher von selbst an">
      <span>Drop</span>
      <input type="text" inputMode="numeric" maxLength={8} value={text} placeholder="–:––" aria-label={`Dropzeit von ${titel}`} onChange={(e) => setText(e.target.value.replace(/[^0-9:.,]/g, ""))} onBlur={fertig} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
    </label>
  );
}

/** Vier Punkte, die im Takt der Lichter durchlaufen — daran sieht der DJ, ob Tempo und Schlag stimmen. */
function TaktPunkte({ party, taktJetzt }) {
  const punkte = useRef([]);
  const stand = useRef(party);
  stand.current = party;
  useEffect(() => {
    let raf = 0;
    const lauf = () => {
      raf = requestAnimationFrame(lauf);
      const t = taktBei(stand.current, taktJetzt());
      const nr = t === null ? -1 : ((Math.floor(t) % 4) + 4) % 4;
      const frisch = t !== null && t - Math.floor(t) < 0.45;
      punkte.current.forEach((el, i) => el && el.classList.toggle("an", i === nr && frisch));
    };
    raf = requestAnimationFrame(lauf);
    return () => cancelAnimationFrame(raf);
  }, [taktJetzt]);
  return (
    <span className="pk-t-punkte" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <i key={i} ref={(el) => { punkte.current[i] = el; }} />
      ))}
    </span>
  );
}

/**
 * @param {{ party: object, istDj: boolean, djDa: boolean, musikErlaubt: boolean, dauer: number,
 *   serverJetzt: () => number, taktJetzt: () => number, senden: (daten: object) => void, onTipp: () => void,
 *   onZu: () => void }} props
 *   vip: man hat den VIP-Pass (mehr Favoriten und Ordner, Abfahrt als DJ); onEvent: (art) => Event für den Saal (pk:event);
 *   ich: eigene Nummer im Saal (für die DJ-Schlange); djDa: steht gerade jemand am Pult; musikErlaubt: YouTube darf angesprochen werden (Titel, Vorschaubilder);
 *   dauer: Länge des laufenden Lieds in Sekunden (0 = unbekannt); taktJetzt: Serverzeit der Stelle, die man gerade hört
 */
export default function PartyPult({ party, ich = null, vip = false, onEvent, istDj, djDa, musikErlaubt, sammlungNr = 0, dauer = 0, serverJetzt, taktJetzt, senden, onTipp, onZu, meineStimmen = { skip: null, kick: null }, onAbstimmen, djAdmin = false, lichtshow = { aufnahme: null, gespeichert: 0, laeuft: 0 }, onShow, blitzGedaempft = false, onBlitzVoll, saalEvent, verbunden = true, balken = 3, meineSterne = { dj: null, wert: 0 }, onSterne }) {
  const angemeldet = !!useKonto().konto;
  // offene App (null = Startbildschirm, Runde 64): beim ersten Öffnen in der Sitzung der Startbildschirm, danach das,
  // was beim Weglegen offen war
  const [reiter, setReiterRoh] = useState(() => {
    try {
      const alt = sessionStorage.getItem(MERK);
      return alt && alt !== "home" ? alt : null;
    } catch {
      return null;
    }
  });
  const setReiter = (id) => {
    setReiterRoh(id);
    try {
      sessionStorage.setItem(MERK, id || "home");
    } catch {
      /* nicht gemerkt */
    }
  };
  const [link, setLink] = useState("");
  const [lokal, setLokal] = useState({});
  const [favoriten, setFavoriten] = useState(ladeFavoriten);
  const [takte, setTakte] = useState(ladeTakte); // gemerktes Tempo je Lied
  const [drops, setDrops] = useState(ladeDrops); // gemerkte Dropzeit je Lied: { [id]: { s, t } }
  const [, setTakt] = useState(0);
  const [suche, setSuche] = useState(""); // Favoriten nach Namen durchsuchen
  const [ordner, setOrdner] = useState(null); // gewählter Ordner der Favoriten (null = alle, OHNE = ohne Ordner)
  const [neuFuer, setNeuFuer] = useState(null); // Favorit, für den gerade ein neuer Ordner benannt wird
  const [umbenennen, setUmbenennen] = useState(false);
  const [liste, setListe] = useState({ laedt: false, fehler: "", gemerkt: "" }); // YouTube-Playlist wird gelesen
  // Playlist übernehmen (seit 29.11.2026, Nutzer: „alle favorisieren direkt und in einen Ordner zuordnen“): alle Lieder
  // gleich als Favoriten merken, auf Wunsch in einen Ordner (leer = ohne Ordner)
  const [listeFav, setListeFav] = useState(true);
  const [listeOrdner, setListeOrdner] = useState("");
  const [titelNr, setTitelNr] = useState(0);
  const [zieh, setZieh] = useState(null); // Lied, das gerade in der Playlist verschoben wird: { id, von, nach }
  const listeRef = useRef(null);
  const holtTitel = useRef(false);
  // eigene Wertung für den DJ (1–5, 0 = keine): liegt seit Runde 65 in Keller.jsx — dieselbe hier und in der App „DJ“
  // des Menüs (ui/DjApp.jsx)
  const sterneFuerDj = meineSterne.dj === party.dj ? meineSterne.wert : 0;
  const bewerte = (wert) => onSterne?.(sterneFuerDj === wert ? 0 : wert); // derselbe Stern noch einmal nimmt sie zurück
  // DJ-Schlange: wer wartet, an welcher Stelle man selbst steht, was man für den eigenen Auftritt vorgemerkt hat
  const schlange = party.schlange || [];
  const meinPlatz = schlange.findIndex((x) => x.id === ich);
  const meinSet = meinPlatz >= 0 ? schlange[meinPlatz].vor : [];
  const djMax = party.djMax || 5;
  const djRest = Math.max(0, djMax - (party.djLieder || 0)); // so viele Lieder startet der DJ noch
  const feld = useRef(null);
  const offen = useRef({ daten: {}, timer: null });
  const lokalBis = useRef({});
  const gefragt = useRef(new Set());

  useEffect(() => {
    feld.current?.focus();
  }, []);
  useEffect(() => {
    const i = setInterval(() => setTakt((t) => t + 1), 500);
    return () => clearInterval(i);
  }, []);
  useEffect(() => {
    setLokal((l) => {
      const rest = {};
      for (const [k, v] of Object.entries(l)) if (party[k] !== v && performance.now() < (lokalBis.current[k] || 0)) rest[k] = v;
      return rest;
    });
  }, [party]);
  // Tablet zu, während noch eine Änderung auf ihren gebündelten Versand wartet: jetzt abschicken, nicht verwerfen
  // (wer einen Schalter umlegte und sofort schloss, hatte ihn sonst gar nicht umgelegt)
  const sendenRef = useRef(senden);
  sendenRef.current = senden;
  useEffect(
    () => () => {
      const o = offen.current;
      if (!o.timer) return;
      clearTimeout(o.timer);
      sendenRef.current({ art: "regler", ...o.daten });
      offen.current = { daten: {}, timer: null };
    },
    [],
  );

  // Titel der Lieder in der Playlist nachschlagen (YouTube nennt ihn zu jeder Adresse), höchstens einmal je Lied und
  // eines nach dem anderen: Eine eingefügte Playlist bringt hundert Lieder ohne Titel auf einmal — alle zugleich zu
  // fragen hieße hundert Abrufe und hundert Meldungen an den Saal im selben Augenblick.
  useEffect(() => {
    if (!musikErlaubt || holtTitel.current) return;
    // (auch für die eigenen vorgemerkten Lieder — die der anderen schlägt deren Tablet nach)
    const w = party.wuensche.find((x) => !x.titel && !gefragt.current.has(x.id)) || meinSet.find((x) => !x.titel && !gefragt.current.has(x.id));
    if (!w) return;
    gefragt.current.add(w.id);
    holtTitel.current = true;
    fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${w.id}`)}&format=json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.title && senden({ art: "titel", id: w.id, titel: d.title }))
      .catch(() => {})
      .finally(() => {
        holtTitel.current = false;
        setTitelNr((n) => n + 1); // das nächste
      });
  }, [party.wuensche, party.schlange, musikErlaubt, senden, titelNr]); // eslint-disable-line react-hooks/exhaustive-deps -- meinSet folgt aus party.schlange

  const wert = (name) => (lokal[name] !== undefined ? lokal[name] : party[name]);
  const regler = (name, v, mehr = {}) => {
    setLokal((l) => ({ ...l, [name]: v, ...mehr }));
    for (const k of [name, ...Object.keys(mehr)]) lokalBis.current[k] = performance.now() + 1500;
    Object.assign(offen.current.daten, { [name]: v }, mehr);
    if (offen.current.timer) return;
    offen.current.timer = setTimeout(() => {
      senden({ art: "regler", ...offen.current.daten });
      offen.current = { daten: {}, timer: null };
    }, 120);
  };
  // steckt im eingefügten Link eine Playlist? Dann kann der DJ alle ihre Lieder auf einmal übernehmen
  const linkListe = playlistId(link);
  // zufall: die Lieder in zufälliger Reihenfolge hineinlegen (Knopf „Zufällig“; ein Klick-Ereignis ist nicht true —
  // daher der strenge Vergleich weiter unten)
  const ganzeListe = (zufall = false) => {
    if (!linkListe || liste.laedt) return;
    if (!musikErlaubt) {
      setListe({ laedt: false, fehler: "Schalte erst die Musik von YouTube ein (Menü, Bereich Ton) — vorher darf hier nichts bei YouTube nachfragen." });
      return;
    }
    setListe({ laedt: true, fehler: "", antwort: "", gemerkt: "" });
    holePlaylist(linkListe)
      .then((ids) => {
        // die Antwort des Servers bleibt im Tablet stehen: wie viele von wie vielen hineinkamen und warum der Rest nicht
        senden({ art: "listeViele", lieder: ids.map((id) => ({ id })), ...(zufall === true ? { zufall: true } : {}) }, (res) => {
          const t = vieleText(res, { gelesen: ids.length, zufall: zufall === true });
          setListe((l) => ({ ...l, laedt: false, ...(t.fehler ? { fehler: t.text, antwort: "" } : { antwort: t.text }) }));
        });
        setLink("");
        let gemerkt = "";
        if (listeFav && ids.length) {
          // so viele, wie in die Favoriten passen (ohne Pass 20, mit 100); schon gemerkte zählen nicht doppelt
          const da = new Set(favoriten.map((f) => f.id));
          const platz = Math.max(0, (vip ? FAVORITEN_MAX : FAVORITEN_FREI) - favoriten.length);
          const neue = ids.filter((id) => !da.has(id)).slice(0, platz);
          speichereFavoriten([...neue.map((id) => ({ id, titel: "" })), ...favoriten]);
          const name = ordnerName(listeOrdner);
          const ordnerOk = !name || ordnerNamen.includes(name) || ordnerFrei(ordnerNamen.length, vip);
          if (name && ordnerOk) setzeOrdner(ids.filter((id) => da.has(id) || neue.includes(id)), name);
          setFavoriten(ladeFavoriten());
          const fehlt = ids.filter((id) => !da.has(id)).length - neue.length;
          gemerkt = `${neue.length} als Favoriten gemerkt${name && ordnerOk ? ` im Ordner „${name}“` : ""}${fehlt > 0 ? ` — ${fehlt} passten nicht mehr hinein${vip ? "" : " (mit VIP-Pass 100)"}` : ""}${name && !ordnerOk ? " — einen neuen Ordner gibt es erst mit VIP-Pass" : ""}.`;
        }
        // (die Antwort des Servers kann schon da sein: ihre Felder behalten)
        setListe((l) => ({ ...l, laedt: false, gemerkt }));
      })
      .catch((e) => setListe({ laedt: false, fehler: e?.message || "Die Playlist ließ sich nicht lesen." }));
  };
  // einen Ordner der Favoriten in die Playlist legen — die Antwort (wie viele, warum der Rest nicht) bleibt oben stehen
  const ordnerInListe = (zufall) => {
    const lieder = favoriten.filter((f) => f.o === ordnerAktiv).map((f) => ({ id: f.id, titel: f.titel }));
    senden({ art: "listeViele", lieder, ...(zufall ? { zufall: true } : {}) }, (res) => setOrdnerAntwort(vieleText(res, { zufall })));
  };
  const hinzu = (art) => {
    const url = link.trim();
    if (!url) return;
    // ein Link nur auf eine Playlist, die sich nicht übernehmen lässt (Gast, Vormerken, „Später ansehen“ …): sagen, warum
    const nurListe = /[?&]list=([A-Za-z0-9_-]+)/.exec(url);
    if (nurListe && !/[?&]v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\//.test(url) && !(istDj && linkListe && art === "liste")) {
      setListe({ laedt: false, fehler: !linkListe ? leseFehlerText(nurListe[1]) : istDj ? "Eine ganze Playlist geht nur über „In die Playlist“, „Ganze Playlist“ oder „Zufällig“ — zum Sofort-Spielen oder Vormerken füge den Link eines einzelnen Lieds ein." : "Eine ganze Playlist kann nur der DJ übernehmen — füge den Link eines einzelnen Lieds ein." });
      return;
    }
    // ein reiner Playlist-Link (ohne einzelnes Lied): für den DJ heißt „In die Playlist“ dann die ganze Playlist
    if (istDj && linkListe && !/[?&]v=|youtu\.be\//.test(url)) {
      ganzeListe();
      return;
    }
    senden({ art, url });
    setLink("");
    setListe({ laedt: false, fehler: "" });
  };
  const tempo = (v) => regler("tempo", Math.round(Math.max(TEMPO_MIN, Math.min(TEMPO_MAX, v))));
  // den Schlag ein Stück früher oder später legen (das Tempo bleibt): ohne Anker zählt er ab Liedanfang
  const schieben = (ms) => {
    const v = party.video;
    if (!v) return;
    regler("taktAb", (wert("taktAb") ?? v.startAt) + ms);
  };
  const istFavorit = (id) => favoriten.some((f) => f.id === id);
  // Grenze der Musiksammlung erreicht (ohne VIP-Pass 100 Favoriten und 5 Ordner): Hinweis oben im Tablet
  const [grenze, setGrenze] = useState("");
  const [ordnerAntwort, setOrdnerAntwort] = useState(null); // { text, fehler } nach „Alle in die Playlist“ eines Ordners
  // Klick auf etwas mit VIP-Band ohne Pass (Runde 63): sagt kurz, wo es den Pass gibt, statt stumm nichts zu tun
  const [vipText, setVipText] = useState("");
  const vipHinweis = (name) => setVipText(`„${name}“ gibt es mit dem VIP-Pass — im Menü (M) unter „VIP“.`);
  useEffect(() => {
    if (!vipText) return undefined;
    const t = setTimeout(() => setVipText(""), 6000);
    return () => clearTimeout(t);
  }, [vipText]);
  // Playlist leeren (Runde 76): erst fragt der Knopf „Wirklich alle?“, der zweite Klick leert; nach 4 s ohne Klick
  // steht wieder „Leeren“ da (ein Fehlklick löscht so nie die ganze Liste)
  const [leerSicher, setLeerSicher] = useState(false);
  useEffect(() => {
    if (!leerSicher) return undefined;
    const t = setTimeout(() => setLeerSicher(false), 4000);
    return () => clearTimeout(t);
  }, [leerSicher]);
  const favorit = (id, titel) => {
    if (!istFavorit(id) && !favoritFrei(favoriten.length, vip)) {
      setGrenze(vip ? `Deine ${FAVORITEN_MAX} Favoriten sind voll — nimm erst einen heraus.` : `Ohne VIP-Pass merkst du dir ${FAVORITEN_FREI} Favoriten — mit Pass sind es ${FAVORITEN_MAX} (Menü, Reiter „VIP“).`);
      return;
    }
    setGrenze("");
    const neu = istFavorit(id) ? favoriten.filter((f) => f.id !== id) : [{ id, titel: titel || "" }, ...favoriten];
    speichereFavoriten(neu);
    setFavoriten(ladeFavoriten());
  };
  // ein Favorit ohne Titel bekommt ihn, sobald das Lied einmal lief
  useEffect(() => {
    const v = party.video;
    if (!v?.titel) return;
    setFavoriten((alt) => {
      if (!alt.some((f) => f.id === v.id && !f.titel)) return alt;
      const neu = alt.map((f) => (f.id === v.id ? { ...f, titel: v.titel } : f));
      speichereFavoriten(neu);
      return neu;
    });
  }, [party.video]);
  // Favoriten ohne Titel (eine ganze Playlist auf einmal gemerkt) bekommen ihn nach und nach: erst aus dem, was der
  // Saal schon kennt (Wünsche, eigene Playlist), sonst einzeln bei YouTube nachgefragt — eines nach dem anderen wie
  // oben. (Nutzer 29.11.2026: „viele werden in den Favoriten als ‚Lied <id>‘ gespeichert … sobald das Lied läuft, ist
  // es richtig“ — vorher kam der Titel nur, wenn das Lied einmal lief.)
  const favGefragt = useRef(new Set());
  const favHolt = useRef(false);
  const [favTitelNr, setFavTitelNr] = useState(0);
  useEffect(() => {
    if (favHolt.current) return;
    const ohne = favoriten.filter((f) => !f.titel && !favGefragt.current.has(f.id));
    if (!ohne.length) return;
    const bekannt = new Map([...party.wuensche, ...meinSet].filter((x) => x.titel).map((x) => [x.id, x.titel]));
    const titelSetzen = (eintraege) => {
      if (!eintraege.size) return;
      setFavoriten((alt) => {
        const neu = alt.map((f) => (!f.titel && eintraege.has(f.id) ? { ...f, titel: eintraege.get(f.id) } : f));
        speichereFavoriten(neu);
        return neu;
      });
    };
    const ausSaal = new Map(ohne.filter((f) => bekannt.has(f.id)).map((f) => [f.id, bekannt.get(f.id)]));
    if (ausSaal.size) {
      titelSetzen(ausSaal);
      return;
    }
    if (!musikErlaubt) return; // ohne Zustimmung fragt nichts bei YouTube nach
    const f = ohne[0];
    favGefragt.current.add(f.id);
    favHolt.current = true;
    fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${f.id}`)}&format=json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.title && titelSetzen(new Map([[f.id, d.title]])))
      .catch(() => {})
      .finally(() => {
        favHolt.current = false;
        setFavTitelNr((n) => n + 1); // das nächste
      });
  }, [favoriten, party.wuensche, party.schlange, musikErlaubt, favTitelNr]); // eslint-disable-line react-hooks/exhaustive-deps -- meinSet folgt aus party.schlange

  // was Keller.jsx beim Tippen und Verstellen merkt, hier wieder einlesen (kurz danach: das Merken läuft nach dem Rendern)
  useEffect(() => {
    const t = setTimeout(() => setTakte(ladeTakte()), 150);
    return () => clearTimeout(t);
  }, [party.tempo, party.taktAb, party.video?.id, reiter]);
  // ebenso die Dropzeit, die Keller.jsx merkt, sobald sie am laufenden Lied steht
  useEffect(() => {
    const t = setTimeout(() => setDrops(ladeDrops()), 150);
    return () => clearTimeout(t);
  }, [party.video?.id, party.video?.dropBei, reiter]);
  // vom Konto kam ein Stand herein (sammlungNr zählt hoch): beide Listen neu lesen
  useEffect(() => {
    if (!sammlungNr) return;
    setFavoriten(ladeFavoriten());
    setTakte(ladeTakte());
    setDrops(ladeDrops());
  }, [sammlungNr]);
  // ── Ordner der Favoriten: ein Ordner ist nur der Name an seinen Liedern (kontoStand.js) ──
  const ordnerNamen = [...new Set(favoriten.map((f) => f.o).filter(Boolean))].sort((a, b) => a.localeCompare(b, "de"));
  const ordnerAktiv = ordner === OHNE || ordnerNamen.includes(ordner) ? ordner : null; // der letzte Favorit ging: zurück zu „Alle“
  const inOrdner = (ids, name) => {
    setzeOrdner(ids, name);
    setFavoriten(ladeFavoriten());
  };
  const gesucht = suche.trim().toLowerCase();
  const gezeigt = favoriten.filter((f) => {
    if (ordnerAktiv === OHNE ? f.o : ordnerAktiv && f.o !== ordnerAktiv) return false;
    return !gesucht || (f.titel || "").toLowerCase().includes(gesucht) || (f.o || "").toLowerCase().includes(gesucht);
  });
  // Stimmung „Eigene“: die zwei Farben des DJs (gemerkt in diesem Browser)
  const eigenIndex = STIMMUNGEN.findIndex((s) => s.eigen);
  const eigen = Array.isArray(wert("eigen")) && wert("eigen").length === 2 ? wert("eigen") : EIGEN_VORGABE;
  const eigenFarbe = (i, farbe) => {
    const neu = i === 0 ? [farbe, eigen[1]] : [eigen[0], farbe];
    speichereEigenFarben(neu);
    regler("eigen", neu);
  };
  // Tempo eines Favoriten von Hand festlegen; läuft das Lied gerade und man ist DJ, gilt es sofort
  const favoritTempo = (id, bpm) => {
    setzeTempo(id, bpm);
    setTakte(ladeTakte());
    if (bpm && istDj && party.video?.id === id) regler("tempo", bpm);
  };

  // Dropzeit eines Lieds von Hand festlegen (0 = löschen); läuft das Lied gerade und man ist DJ, gilt sie sofort
  const liedDrop = (id, sek) => {
    merkeDropzeit(id, sek || null);
    setDrops(ladeDrops());
    if (istDj && party.video?.id === id) senden({ art: "dropzeit", sek: sek || null, nr: party.video.nr });
  };

  const v = party.video;
  // „Dach auf“ (flug.js): Stand jetzt — das Tablet malt ohnehin laufend neu (Zeitleiste des Lieds)
  const flug = flugJetzt(party.flug, serverJetzt());
  // Illusionswürfel (Runde 61): Stand aus der Serverzeit wie beim Flug
  const wuerfel = wuerfelJetzt(party.wuerfel, serverJetzt());
  // Große Effekte (Runde 62): welcher läuft gerade? Flug-Arten und Würfel stehen im Pult-Stand; Tornado und Flut meldet
  // der Saal als Ereignis (saalEvent: () => { art, ab } | null aus Keller.jsx).
  const saal = saalEvent?.() || null;
  const saalBis = saal ? saal.ab + (saal.art === "flut" ? FLUT_DAUER : TORNADO.dauer) * 1000 : 0;
  const gross = wuerfel ? "wuerfel" : flug ? (flug.bahn ? "bahn" : flug.kipp ? "kippen" : flug.unten ? "abfahrt" : "dach") : saal && serverJetzt() < saalBis ? saal.art : null;
  const musikLaeuft = !!v && v.pauseBei === null;
  const brauchtMusik = musikLaeuft ? null : "braucht laufende Musik";
  const GROSSE = [
    { id: "drop", name: "Drop", Icon: ArrowDownToLine, farbe: "#ff3b4e", auf: "#fff", text: "4 – 3 – 2 – 1, dann springen alle", sperre: brauchtMusik, los: () => senden({ art: "drop" }) },
    { id: "dach", name: "Dach auf", Icon: ArrowUpFromLine, farbe: "#ffb347", auf: "#1a1206", text: "Tanzfläche und Pult heben ab", sperre: brauchtMusik || (party.flugNr === v.nr ? "beim nächsten Lied wieder" : null), los: () => senden({ art: "flug" }) },
    { id: "abfahrt", name: "Abfahrt", Icon: ArrowDownToLine, farbe: "#6d4bff", auf: "#fff", vip: true, text: "hinunter in den Keller", los: () => onEvent?.("abfahrt") },
    { id: "bahn", name: "Achterbahn", Icon: TrainFront, farbe: "#19d3c5", auf: "#062320", vip: true, text: "als Zug durch die Stadt", los: () => onEvent?.("achterbahn") },
    { id: "wuerfel", vip: true, name: "Illusionswürfel", Icon: Box, farbe: "#ff3f9e", auf: "#14060d", text: "Welten um Tanzfläche und Pult", los: () => onEvent?.("wuerfel") },
    { id: "kippen", name: "Kippboden", Icon: Rotate3d, farbe: "#9be564", auf: "#0f1f05", vip: true, text: "die Tanzfläche kippt", los: () => onEvent?.("kippen") },
    { id: "tornado", name: "Tornado", Icon: Tornado, farbe: "#c9cedb", auf: "#12141a", vip: true, text: "wirbelt alle hoch", los: () => onEvent?.("tornado") },
    { id: "flut", name: "Flut", Icon: Droplets, farbe: "#3d8bff", auf: "#fff", vip: true, text: "der Saal läuft voll Wasser", los: () => onEvent?.("flut") },
  ];
  const grossFeld = GROSSE.find((g) => g.id === gross) || null;
  const noch = (s) => `noch ${zeit(Math.max(0, s))}`;
  const grossStand = !gross ? ""
    : gross === "wuerfel" ? (wuerfel.dicht ? `zu · ${noch(wuerfel.rest)}` : wuerfel.oeffnet ? "öffnet sich" : "schließt sich")
    : gross === "bahn" ? `unterwegs · ${noch(flug.runter + 8 - flug.sek)}`
    : gross === "kippen" ? "kippt"
    : gross === "tornado" || gross === "flut" ? `läuft · ${noch((saalBis - serverJetzt()) / 1000)}`
    : flug.oben ? `${gross === "abfahrt" ? "unten" : "oben"} · ${noch(flug.runter - flug.sek)}` : "fährt";
  const stelle = v ? (v.pauseBei !== null ? v.pauseBei : Math.max(0, (serverJetzt() - v.startAt) / 1000)) : 0;
  const anteil = dauer > 0 ? Math.max(0, Math.min(1, stelle / dauer)) : 0;
  const w = party.wechsel;
  const wechselAnteil = w ? Math.max(0, Math.min(1, (serverJetzt() - w.ab) / Math.max(1, w.um - w.ab))) : 0;
  const stern = (id, titel) => (
    <button type="button" className={`pk-t-rund pk-t-klein${istFavorit(id) ? " pk-t-stern" : ""}`} onClick={() => favorit(id, titel)} aria-pressed={istFavorit(id)} aria-label={istFavorit(id) ? "Aus den Favoriten nehmen" : "Als Favorit merken"} title={istFavorit(id) ? "Aus den Favoriten nehmen" : "Als Favorit merken"}>
      <Star size={15} fill={istFavorit(id) ? "currentColor" : "none"} />
    </button>
  );
  // Playlist umsortieren: am Griff ziehen (Maus und Finger). Das Ziel ist die Zeile unter dem Zeiger; gesendet wird
  // erst beim Loslassen, mit der Kennung des Lieds — die Liste kann sich inzwischen geändert haben.
  const ziehStart = (e, id, i) => {
    if (e.button > 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setZieh({ id, von: i, nach: i });
  };
  const ziehWeiter = (e) => {
    if (!zieh || !listeRef.current) return;
    const zeilen = [...listeRef.current.children];
    let nach = zeilen.findIndex((li) => e.clientY < li.getBoundingClientRect().bottom);
    if (nach < 0) nach = zeilen.length - 1;
    if (nach === zieh.nach) return;
    // am Rand der sichtbaren Liste mitrollen
    zeilen[Math.max(0, Math.min(zeilen.length - 1, nach + (nach > zieh.nach ? 1 : -1)))]?.scrollIntoView({ block: "nearest" });
    setZieh({ ...zieh, nach });
  };
  const ziehEnde = () => {
    if (zieh && zieh.nach !== zieh.von) senden({ art: "wunschNach", id: zieh.id, nach: zieh.nach });
    setZieh(null);
  };
  const daumen = (id) => (musikErlaubt ? <img className="pk-t-daumen" src={bild(id)} alt="" loading="lazy" /> : <span className="pk-t-daumen pk-t-daumen-leer"><Music2 size={14} /></span>);
  // die Reiter sind seit Runde 64 Apps auf dem Tablet (ui/TabletGeraet.jsx): farbe = Symbol, auf = Zeichen darauf;
  // dringend = rotes Abzeichen (Wünsche der Gäste), sonst grau (nur eine Anzahl)
  const REITER = [
    { id: "musik", name: "Musik", Icon: ListMusic, farbe: "#ff3f9e", auf: "#fff", zahl: party.wuensche.length },
    { id: "favoriten", name: "Favoriten", Icon: Star, farbe: "#e9b93a", auf: "#1c1403", zahl: favoriten.length },
    ...(istDj
      ? [
          { id: "wuensche", name: "Wünsche", Icon: MessageSquarePlus, farbe: "#19d3c5", auf: "#062320", zahl: party.wuensche.filter((w) => w.wunsch).length, dringend: true },
          { id: "ton", name: "Einstellungen", Icon: SlidersHorizontal, farbe: "#5b6170", auf: "#fff" },
          { id: "licht", name: "Licht", Icon: Lightbulb, farbe: "#ffb347", auf: "#1a1206" },
          { id: "effekte", name: "Effekte", Icon: Flame, farbe: "#ff5a36", auf: "#fff", marke: grossFeld ? { text: "läuft", farbe: grossFeld.farbe, auf: grossFeld.auf } : null },
        ]
      : []),
  ];
  // (eine App, die es nicht mehr gibt — man hat das Pult abgegeben —, führt zur Musik zurück)
  const aktiv = reiter === null ? null : REITER.some((r) => r.id === reiter) ? reiter : "musik";
  const naechstes = party.wuensche[0] || null;
  // auf der Stelle im Lied klicken: dorthin spulen (nur der DJ, nur wenn die Länge bekannt ist)
  const spulenAuf = (e) => {
    if (!istDj || !dauer) return;
    const r = e.currentTarget.getBoundingClientRect();
    senden({ art: "spulen", sek: Math.max(0, Math.min(dauer - 1, ((e.clientX - r.left) / r.width) * dauer)) });
  };

  return (
    <TabletGeraet
      art="pult"
      label="Tablet am DJ-Pult"
      onZu={onZu}
      verbunden={verbunden}
      balken={balken}
      apps={REITER}
      aktiv={aktiv}
      onApp={setReiter}
      mitte={
        <>
          <span className={`pk-t-wer${istDj ? " pk-t-wer-ich" : ""}`}>
            <Disc3 size={15} />
            <span>{istDj ? "Du legst auf" : party.djName ? `Am Pult: ${party.djName}` : "Das Pult ist frei"}</span>
          </span>
          {/* was der DJ über alle seine Auftritte bekommen hat (nur mit Konto; kommt beim Ende jedes Auftritts dazu) */}
          {djDa && party.djGesamt && (
            <span className="pk-t-wertung" title={`Über alle Abende: ${party.djGesamt.stimmen} Stimmen in ${party.djGesamt.auftritte === 1 ? "einem Auftritt" : `${party.djGesamt.auftritte} Auftritten`}`}>
              <small>gesamt</small>
              <b>{party.djGesamt.schnitt.toFixed(1).replace(".", ",")}</b>
              <Star size={13} fill="currentColor" />
            </span>
          )}
          {djDa && schlange.length > 0 && (
            <span className="pk-t-wertung pk-t-danach" title={`Jeder DJ startet ${djMax} Lieder. Wartet danach jemand, ist er dran.`}>
              <b>{Math.min(party.djLieder || 0, djMax)}/{djMax}</b>
              <small>danach {schlange[0].id === ich ? "du" : schlange[0].name}</small>
            </span>
          )}
          {djDa && party.sterne?.zahl > 0 && (
            <span className="pk-t-wertung" title="So bewerten die Gäste den DJ">
              <Star size={14} fill="currentColor" />
              <b>{party.sterne.schnitt.toFixed(1).replace(".", ",")}</b>
              <small>{party.sterne.zahl === 1 ? "1 Stimme" : `${party.sterne.zahl} Stimmen`}</small>
            </span>
          )}
          <span className="pk-t-tempo" title="Tempo der Lichter in Schlägen je Minute">
            <TaktPunkte party={party} taktJetzt={taktJetzt} />
            <b>{wert("tempo")}</b>
            <small>BPM</small>
          </span>
        </>
      }
      widget={
        // „Läuft gerade“: was läuft, wie lange noch, was danach kommt, welcher große Effekt gerade läuft
        <>
          <span className="pk-tg-wkopf">{w ? "Übergang läuft" : v ? (v.pauseBei !== null ? "Pause" : "Läuft gerade") : "Es läuft nichts"}</span>
          <div className="pk-tg-wzeile">
            {v ? daumen(v.id) : <span className="pk-t-daumen pk-t-daumen-leer"><Music2 size={22} /></span>}
            <span className="pk-tg-wtitel">
              <b title={v?.titel || undefined}>{v ? v.titel || "Titel wird geladen …" : djDa ? (istDj ? "Noch kein Lied" : `Am Pult: ${party.djName}`) : "Das Pult ist frei"}</b>
              <small>{naechstes ? `Als Nächstes: ${naechstes.titel || "Titel wird geladen …"}` : v ? `gestartet von ${v.von}` : istDj ? "Link einfügen unter „Musik“" : "Lieder wünschen unter „Musik“"}</small>
            </span>
          </div>
          <div className="pk-tg-werte">
            {v && dauer > 0 && <span className="pk-tg-wert">noch <b>{zeit(Math.max(0, dauer - stelle))}</b></span>}
            <span className="pk-tg-wert"><b>{wert("tempo")}</b> BPM</span>
            {party.wuensche.length > 0 && <span className="pk-tg-wert"><b>{party.wuensche.length}</b> in der Playlist</span>}
            {grossFeld && <span className="pk-tg-wert farbig" style={{ "--w": grossFeld.farbe, "--w-auf": grossFeld.auf }}><b>{grossFeld.name}</b>{grossStand ? ` · ${grossStand}` : ""}</span>}
          </div>
          {!istDj && !djDa && (
            <button type="button" className="pk-t-btn pk-t-haupt" onClick={() => senden({ art: "dj" })}>
              <Disc3 size={15} /><span>Als DJ anmelden</span>
            </button>
          )}
        </>
      }
      unten={
        // Pult-Look (seit 3.12.2026, VIP): Gold, Holz oder Neon — alle sehen es, solange man auflegt; die Wahl merkt
        // sich der Browser und schickt sie beim nächsten Auflegen von selbst (Keller.jsx). Runde 76 (Nutzer: „die Farben
        // vom DJ-Pult als extra App oder direkt als Buttons im DJ-Tablet hinpacken, da ist eh viel Platz“): direkt auf
        // dem Startbildschirm unter den Apps statt versteckt in „Licht“. Nur wer auflegt, sieht sie.
        istDj && (
          <>
            <span className="pk-t-label" title="Wie dein Pult aussieht, solange du auflegst. Alle im Saal sehen es.">
              Pult-Look
            </span>
            <div className="pk-t-farben vier" role="group" aria-label="Aussehen des Pults">
              {PULT_LOOK_NAMEN.map(([look, name, muster]) => {
                const zu = look !== "standard" && !vip;
                return (
                  <button
                    key={look}
                    type="button"
                    className={zu ? "pk-vipzu" : ""}
                    aria-pressed={(party.pultLook || "standard") === look}
                    aria-disabled={zu || undefined}
                    title={zu ? "Mit VIP-Pass" : undefined}
                    onClick={() => {
                      if (zu) return vipHinweis("Pult-Looks");
                      merkePultLook(look);
                      senden({ art: "pultlook", look });
                    }}
                  >
                    <i style={{ background: muster }} />
                    <span>{name}</span>
                    {look !== "standard" && <VipBand zu={zu} klein />}
                  </button>
                );
              })}
            </div>
            {/* (der VIP-Hinweis steht sonst nur in einer offenen App — hier auf dem Startbildschirm direkt darunter) */}
            {vipText && <p className="pk-t-leer pk-t-vipzeile" role="status">{vipText}</p>}
          </>
        )
      }
      dockRechts={
        istDj && (
          <button type="button" className="pk-tg-dockknopf" onClick={() => senden({ art: "dj", an: false })}>
            <span>Pult freigeben</span>
          </button>
        )
      }
    >
          <main className="pk-t-inhalt">
            {grenze && <p className="pk-t-leer pk-t-warn" role="alert">{grenze}</p>}
            {vipText && <p className="pk-t-leer pk-t-vipzeile" role="status">{vipText}</p>}
            {ordnerAntwort && <p className={ordnerAntwort.fehler ? "pk-t-leer pk-t-warn" : "pk-t-leer"} role={ordnerAntwort.fehler ? "alert" : "status"}>{ordnerAntwort.text}</p>}
            {!istDj && !djDa && (
              <button type="button" className="pk-t-btn pk-t-haupt pk-t-gross" onClick={() => senden({ art: "dj" })}>
                <Disc3 size={17} /><span>Als DJ anmelden</span>
              </button>
            )}

            {!istDj && djDa && (
              <section className="pk-t-sterne" aria-label={`${party.djName} bewerten`}>
                <span>Wie legt {party.djName} auf?</span>
                <div role="radiogroup" aria-label="Sterne">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={sterneFuerDj === n} className={n <= sterneFuerDj ? "an" : ""} onClick={() => bewerte(n)} aria-label={n === 1 ? "1 Stern" : `${n} Sterne`} title={n === 1 ? "1 Stern" : `${n} Sterne`}>
                      <Star size={22} fill={n <= sterneFuerDj ? "currentColor" : "none"} />
                    </button>
                  ))}
                </div>
                <small>{sterneFuerDj ? "Derselbe Stern noch einmal nimmt deine Wertung zurück." : "Der Schnitt steht vorn am Pult."}</small>
                {party.djGesamt && <small className="pk-t-gesamt">Über alle Abende: {party.djGesamt.schnitt.toFixed(1).replace(".", ",")} ★ aus {party.djGesamt.stimmen === 1 ? "einer Stimme" : `${party.djGesamt.stimmen} Stimmen`}</small>}
              </section>
            )}

            {/* Abstimmen über den DJ (Runde 47): Gäste stimmen ab; der DJ sieht, wie es steht */}
            {!istDj && djDa && onAbstimmen && <DjAbstimmung party={party} ich={ich} djAdmin={djAdmin} meine={meineStimmen} onAbstimmen={onAbstimmen} />}
            {istDj && (party.stimmen?.skip > 0 || party.stimmen?.kick > 0) && (
              <p className="pk-t-leer pk-t-warn" role="status">
                {[party.stimmen.skip > 0 && `${party.stimmen.skip} von ${party.stimmen.skipNoetig} Stimmen fürs Überspringen dieses Lieds`, party.stimmen.kick > 0 && `${party.stimmen.kick} von ${party.stimmen.kickNoetig} Stimmen, dich abzuwählen`].filter(Boolean).join(" · ")}
              </p>
            )}

            {/* DJ-Schlange (seit 26.11.2026): anstellen, sehen wer wartet, Lieder für den eigenen Auftritt vormerken */}
            {djDa && (!istDj || schlange.length > 0) && (
              <section className="pk-t-schlange" aria-label="DJ-Schlange">
                <div className="pk-t-schlange-kopf">
                  <span>
                    <b>DJ-Schlange</b>
                    <small>
                      {istDj
                        ? djRest > 0 ? `Du startest noch ${djRest === 1 ? "ein Lied" : `${djRest} Lieder`}, dann übernimmt ${schlange[0].name}.` : `Nach diesem Lied übernimmt ${schlange[0].name}.`
                        : meinPlatz === 0 ? (djRest > 0 ? `Du bist als Nächstes dran — ${party.djName} startet noch ${djRest === 1 ? "ein Lied" : `${djRest} Lieder`}.` : "Du bist dran, sobald dieses Lied zu Ende ist.")
                        : meinPlatz > 0 ? `Du stehst an Stelle ${meinPlatz + 1}.`
                        : `Jeder DJ spielt ${djMax} Lieder. Wartet dann jemand, ist er dran — sonst geht es einfach weiter.`}
                    </small>
                  </span>
                  {!istDj && (
                    <button type="button" className={`pk-t-btn${meinPlatz < 0 ? " pk-t-haupt" : ""}`} onClick={() => senden({ art: "schlange", an: meinPlatz < 0 })}>
                      <Disc3 size={15} /><span>{meinPlatz < 0 ? "Ich will auflegen" : "Doch nicht"}</span>
                    </button>
                  )}
                </div>
                {schlange.length > 0 && (
                  <ol className="pk-t-schlange-leute">
                    {schlange.map((x, i) => (
                      <li key={x.id} className={x.id === ich ? "ich" : undefined}>
                        <em>{i + 1}</em>
                        <span>{x.id === ich ? "Du" : x.name}</span>
                        {x.vip && <small className="pk-vip" title="VIP-Pass: stellt sich vorn an">VIP</small>}
                        {x.vor.length > 0 && <small>{x.vor.length === 1 ? "1 Lied bereit" : `${x.vor.length} Lieder bereit`}</small>}
                      </li>
                    ))}
                  </ol>
                )}
                {meinPlatz >= 0 && (
                  <div className="pk-t-set">
                    <span className="pk-t-label">Dein Set ({meinSet.length}/{djMax})</span>
                    {meinSet.length === 0 ? (
                      <p className="pk-t-leer">Merk dir Lieder vor (Link unten oder aus den Favoriten): Das erste läuft an, sobald du dran bist.</p>
                    ) : (
                      <ol className="pk-t-liste">
                        {meinSet.map((lied, i) => (
                          <li key={lied.id}>
                            <span className="pk-t-nr">{i + 1}</span>
                            {daumen(lied.id)}
                            <span className="pk-t-titel">
                              <b title={lied.titel || undefined}>{lied.titel || "Titel wird geladen …"}</b>
                            </span>
                            <button type="button" className="pk-t-rund pk-t-klein" onClick={() => senden({ art: "vorWeg", i })} aria-label="Nicht mehr vormerken" title="Nicht mehr vormerken"><Trash2 size={15} /></button>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}
              </section>
            )}

            {aktiv === "musik" && (
              <>
                <section className="pk-t-laeuft">
                  {v ? daumen(v.id) : <span className="pk-t-daumen pk-t-daumen-leer"><Music2 size={22} /></span>}
                  <div className="pk-t-laeuft-text">
                    <span className="pk-t-label">{w ? "Übergang läuft" : v ? (v.pauseBei !== null ? "Pause" : "Jetzt läuft") : "Es läuft nichts"}</span>
                    <b title={v?.titel || undefined}>{v ? v.titel || "Titel wird geladen …" : istDj ? "Füge unten einen Link ein" : "Wünsch dir ein Lied"}</b>
                    {v && <small>gestartet von {v.von}</small>}
                    {w && <small className="pk-t-gleich">gleich: {w.titel || (w.video ? "nächstes Lied" : "Stille")}</small>}
                  </div>
                  {v && stern(v.id, v.titel)}
                  {v && (
                    <div className="pk-t-fortschritt">
                      <span>{zeit(stelle)}</span>
                      <div className={`pk-t-balken${istDj && dauer ? " pk-t-balken-klick" : ""}`} onClick={spulenAuf} role={istDj && dauer ? "slider" : undefined} aria-label={istDj && dauer ? "Stelle im Lied" : undefined} aria-valuemin={0} aria-valuemax={Math.round(dauer)} aria-valuenow={Math.round(stelle)}>
                        <i style={{ width: `${anteil * 100}%` }} />
                        {w && <u style={{ width: `${wechselAnteil * 100}%` }} />}
                        {dauer > 0 && typeof v.dropBei === "number" && v.dropBei < dauer && <b className="pk-t-dropmarke" style={{ left: `${(v.dropBei / dauer) * 100}%` }} title={`Drop bei ${zeit(v.dropBei)}`} />}
                      </div>
                      <span>{dauer ? zeit(dauer) : "–:––"}</span>
                    </div>
                  )}
                  {istDj && v && (
                    <div className="pk-t-lauf">
                      <button type="button" className="pk-t-rund" onClick={() => senden({ art: "spulen", sek: Math.max(0, stelle - 10) })} aria-label="10 Sekunden zurück" title="10 Sekunden zurück"><Rewind size={17} /></button>
                      <button type="button" className="pk-t-rund pk-t-spiel" onClick={() => senden({ art: "pause" })} aria-label={v.pauseBei !== null ? "Weiter" : "Pause"} title={v.pauseBei !== null ? "Weiter" : "Pause"}>
                        {v.pauseBei !== null ? <Play size={22} /> : <Pause size={22} />}
                      </button>
                      <button type="button" className="pk-t-rund" onClick={() => senden({ art: "spulen", sek: stelle + 10 })} aria-label="10 Sekunden vor" title="10 Sekunden vor"><FastForward size={17} /></button>
                      <button type="button" className="pk-t-rund" onClick={() => senden({ art: "weiter" })} aria-label="Nächstes Lied" title={party.wuensche.length ? "Zum nächsten Lied der Playlist" : "Beenden (die Playlist ist leer)"}><SkipForward size={17} /></button>
                      <button type="button" className="pk-t-rund" onClick={() => senden({ art: "stopp" })} aria-label="Stopp" title="Stopp"><Square size={15} /></button>
                      <span className="pk-t-luecke" />
                      <span className="pk-t-label" title="So lange laufen zwei Lieder ineinander: bei „Nächstes“, beim Spielen aus der Liste und wenn ein Lied zu Ende geht">Übergang</span>
                      <div className="pk-t-seg" role="group" aria-label="Übergang zwischen zwei Liedern">
                        {BLENDEN.map(([s, name]) => (
                          <button key={s} type="button" aria-pressed={wert("blende") === s} onClick={() => regler("blende", s)}>{name}</button>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                <form className="pk-t-link" onSubmit={(e) => { e.preventDefault(); hinzu(istDj ? "liste" : "wunsch"); }}>
                  <input ref={feld} className="pk-t-feld" value={link} onChange={(e) => { setLink(e.target.value); if (liste.fehler) setListe({ laedt: false, fehler: "" }); }} placeholder={istDj ? "YouTube-Link einfügen — Lied oder ganze Playlist" : "YouTube-Link einfügen"} aria-label="YouTube-Link" maxLength={300} />
                  <button type="submit" className="pk-t-btn pk-t-haupt" disabled={!link.trim()}>
                    {istDj ? <ListPlus size={15} /> : <ListMusic size={15} />}<span>{istDj ? "In die Playlist" : "Wünschen"}</span>
                  </button>
                  {meinPlatz >= 0 && (
                    <button type="button" className="pk-t-btn" disabled={!link.trim() || meinSet.length >= djMax} onClick={() => hinzu("vormerken")} title="Für deinen Auftritt als DJ vormerken">
                      <ListPlus size={15} /><span>Vormerken</span>
                    </button>
                  )}
                  {istDj && (
                    <button type="button" className="pk-t-btn" disabled={!link.trim()} onClick={() => hinzu("video")} title="Sofort abspielen (mit Übergang, wenn einer eingestellt ist)">
                      <Play size={15} /><span>Jetzt</span>
                    </button>
                  )}
                  {istDj && linkListe && (
                    <button type="button" className="pk-t-btn" disabled={liste.laedt} onClick={() => ganzeListe(false)} title="Alle Lieder dieser YouTube-Playlist hinten anhängen">
                      {liste.laedt ? <Loader2 size={15} className="animate-spin" /> : <ListVideo size={15} />}<span>{liste.laedt ? "Lese Playlist …" : "Ganze Playlist"}</span>
                    </button>
                  )}
                  {istDj && linkListe && !liste.laedt && (
                    <button type="button" className="pk-t-btn" onClick={() => ganzeListe(true)} title="Alle Lieder dieser YouTube-Playlist in zufälliger Reihenfolge hinten anhängen">
                      <Shuffle size={15} /><span>Zufällig</span>
                    </button>
                  )}
                </form>
                {istDj && linkListe && (
                  <div className="pk-t-listefav">
                    <label><input type="checkbox" checked={listeFav} onChange={(e) => setListeFav(e.target.checked)} /> <span>Alle als Favoriten merken</span></label>
                    {listeFav && (
                      <input className="pk-t-feld pk-t-schmalfeld" list="pk-ordner-namen" maxLength={ORDNER_NAME_MAX} value={listeOrdner} onChange={(e) => setListeOrdner(e.target.value)} placeholder="Ordner (frei lassen = ohne)" aria-label="Ordner für die Lieder der Playlist" />
                    )}
                    <datalist id="pk-ordner-namen">{ordnerNamen.map((n) => <option key={n} value={n} />)}</datalist>
                  </div>
                )}
                {liste.antwort && <p className="pk-t-leer" role="status">{liste.antwort}</p>}
                {liste.gemerkt && <p className="pk-t-leer">{liste.gemerkt}</p>}
                {liste.fehler && <p className="pk-t-leer pk-t-warn" role="alert">{liste.fehler}</p>}
                {!istDj && djDa && party.wunschAn !== false && WUNSCH_ORT_GAST[party.wunschOrt] && <p className="pk-t-leer">{WUNSCH_ORT_GAST[party.wunschOrt]}</p>}

                <section>
                  <div className="pk-t-reihe">
                    <span className="pk-t-label">Playlist ({party.wuensche.length})</span>
                    {istDj && party.wuensche.filter((x) => !x.wunsch).length > 1 && (
                      <button type="button" className="pk-t-btn pk-t-schmal" onClick={() => senden({ art: "mischen" })} title="Deine Lieder in zufällige Reihenfolge bringen — Wünsche der Gäste bleiben an ihrem Platz">
                        <Shuffle size={14} /><span>Mischen</span>
                      </button>
                    )}
                    {/* Runde 76 (Nutzer: „als aktiver DJ die komplette Queue leeren können“): alles auf einmal, auch
                        Wünsche der Gäste; das laufende Lied spielt weiter */}
                    {istDj && party.wuensche.length > 0 && (
                      <button
                        type="button"
                        className={`pk-t-btn pk-t-schmal${leerSicher ? " pk-t-warnknopf" : ""}`}
                        onClick={() => {
                          if (!leerSicher) return setLeerSicher(true);
                          setLeerSicher(false);
                          senden({ art: "leeren" });
                        }}
                        title="Die ganze Playlist leeren, auch die Wünsche der Gäste. Das laufende Lied spielt weiter."
                      >
                        <Trash2 size={14} /><span>{leerSicher ? `Wirklich alle ${party.wuensche.length}?` : "Leeren"}</span>
                      </button>
                    )}
                  </div>
                  {party.wuensche.length === 0 ? (
                    <p className="pk-t-leer">{istDj ? "Leer. Füge oben einen Link ein oder nimm Lieder aus den Favoriten." : party.wunschAn === false ? "Leer. Der DJ nimmt gerade keine Musikwünsche an." : djDa ? "Leer. Wünsch dir etwas — der DJ sieht es hier." : "Leer. Wünsche bleiben stehen, bis jemand am Pult steht."}</p>
                  ) : (
                    <ol className="pk-t-liste" ref={listeRef}>
                      {party.wuensche.map((lied, i) => (
                        <li key={lied.id} className={zieh?.id !== lied.id ? (zieh?.nach === i ? (zieh.nach < zieh.von ? "pk-t-ziel-vor" : "pk-t-ziel-nach") : undefined) : "pk-t-gezogen"}>
                          {istDj && party.wuensche.length > 1 && (
                            <button
                              type="button"
                              className="pk-t-griff"
                              aria-label={`${lied.titel || "Lied"} verschieben (Platz ${i + 1} von ${party.wuensche.length})`}
                              title="Ziehen, um das Lied zu verschieben (oder Pfeiltasten hoch/runter)"
                              onPointerDown={(e) => ziehStart(e, lied.id, i)}
                              onPointerMove={ziehWeiter}
                              onPointerUp={ziehEnde}
                              onPointerCancel={() => setZieh(null)}
                              onKeyDown={(e) => {
                                const schritt = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
                                if (!schritt || i + schritt < 0 || i + schritt >= party.wuensche.length) return;
                                e.preventDefault();
                                senden({ art: "wunschNach", id: lied.id, nach: i + schritt });
                              }}
                            >
                              <GripVertical size={16} />
                            </button>
                          )}
                          <span className="pk-t-nr">{i + 1}</span>
                          {daumen(lied.id)}
                          <span className="pk-t-titel">
                            <b title={lied.titel || undefined}>{lied.titel || "Titel wird geladen …"}</b>
                            <small>{lied.wunsch ? `Wunsch von ${lied.von}${lied.wartet ? " · wartet auf den DJ" : ""}` : lied.von}</small>
                          </span>
                          {stern(lied.id, lied.titel)}
                          {istDj && (
                            <>
                              <button type="button" className="pk-t-rund pk-t-klein" onClick={() => senden({ art: "wunschSpielen", i })} aria-label="Jetzt spielen" title="Jetzt spielen"><Play size={15} /></button>
                              <button type="button" className="pk-t-rund pk-t-klein" onClick={() => senden({ art: "wunschVor", i })} disabled={i === 0} aria-label="Als Nächstes spielen" title="Als Nächstes spielen"><ArrowUpToLine size={15} /></button>
                              <button type="button" className="pk-t-rund pk-t-klein" onClick={() => senden({ art: "wunschWeg", i })} aria-label="Aus der Playlist nehmen" title="Aus der Playlist nehmen"><Trash2 size={15} /></button>
                            </>
                          )}
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              </>
            )}

            {aktiv === "favoriten" && (
              <section>
                <span className="pk-t-label">Deine Favoriten</span>
                {favoriten.length === 0 ? (
                  <p className="pk-t-leer">Noch keine. Der Stern neben einem Lied merkt es dir {angemeldet ? "an deinem Konto" : "in diesem Browser"}.</p>
                ) : (
                  <>
                  <p className={`pk-t-leer pk-t-konto${angemeldet ? " an" : ""}`}>{angemeldet ? "Gespeichert an deinem Konto." : "Gespeichert nur in diesem Browser — angemeldet hast du sie auf jedem Gerät."}</p>
                  <label className="pk-t-suche">
                    <Search size={15} aria-hidden="true" />
                    <input className="pk-t-feld" type="search" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Favoriten durchsuchen" aria-label="Favoriten nach Namen durchsuchen" />
                  </label>
                  {(ordnerNamen.length > 0 || ordnerAktiv) && (
                    <div className="pk-t-ordner" role="group" aria-label="Ordner">
                      <button type="button" aria-pressed={ordnerAktiv === null} onClick={() => { setOrdner(null); setUmbenennen(false); }}><span>Alle</span><em>{favoriten.length}</em></button>
                      {ordnerNamen.map((n) => (
                        <button key={n} type="button" aria-pressed={ordnerAktiv === n} onClick={() => { setOrdner(n); setUmbenennen(false); }}>
                          <Folder size={13} /><span>{n}</span><em>{favoriten.filter((f) => f.o === n).length}</em>
                        </button>
                      ))}
                      {favoriten.some((f) => !f.o) && (
                        <button type="button" aria-pressed={ordnerAktiv === OHNE} onClick={() => { setOrdner(OHNE); setUmbenennen(false); }}><span>Ohne Ordner</span><em>{favoriten.filter((f) => !f.o).length}</em></button>
                      )}
                    </div>
                  )}
                  {ordnerAktiv && ordnerAktiv !== OHNE && (
                    <div className="pk-t-reihe pk-t-ordnerzeile">
                      {umbenennen ? (
                        <OrdnerFeld
                          start={ordnerAktiv}
                          onAbbruch={() => setUmbenennen(false)}
                          onFertig={(name) => {
                            inOrdner(favoriten.filter((f) => f.o === ordnerAktiv).map((f) => f.id), name);
                            setOrdner(name);
                            setUmbenennen(false);
                          }}
                        />
                      ) : (
                        <span>Ordner „{ordnerAktiv}“</span>
                      )}
                      {istDj && (
                        <button type="button" className="pk-t-btn pk-t-schmal pk-t-haupt" onClick={() => ordnerInListe(false)} title="Alle Lieder dieses Ordners hinten an die Playlist hängen">
                          <ListPlus size={14} /><span>Alle in die Playlist</span>
                        </button>
                      )}
                      {istDj && (
                        <button type="button" className="pk-t-btn pk-t-schmal" onClick={() => ordnerInListe(true)} title="Alle Lieder dieses Ordners in zufälliger Reihenfolge hinten an die Playlist hängen">
                          <Shuffle size={14} /><span>Zufällig</span>
                        </button>
                      )}
                      <button type="button" className="pk-t-btn pk-t-schmal" onMouseDown={(e) => e.preventDefault()} onClick={() => setUmbenennen(true)}><Pencil size={13} /><span>Umbenennen</span></button>
                      <button type="button" className="pk-t-btn pk-t-schmal" onClick={() => { inOrdner(favoriten.filter((f) => f.o === ordnerAktiv).map((f) => f.id), ""); setOrdner(null); }} title="Der Ordner verschwindet, seine Lieder bleiben Favoriten">Auflösen</button>
                    </div>
                  )}
                  {gezeigt.length === 0 && <p className="pk-t-leer">{gesucht ? `Kein Favorit mit „${suche.trim()}“.` : "Hier liegt nichts."}</p>}
                  <ol className="pk-t-liste">
                    {gezeigt.map((f) => (
                      <li key={f.id}>
                        {daumen(f.id)}
                        <span className="pk-t-titel"><b title={f.titel || undefined}>{f.titel || `Lied ${f.id}`}</b>{f.o && !ordnerAktiv && <small>{f.o}</small>}</span>
                        {neuFuer === f.id ? (
                          <OrdnerFeld onAbbruch={() => setNeuFuer(null)} onFertig={(name) => { inOrdner([f.id], name); setNeuFuer(null); }} />
                        ) : (
                          <select
                            className="pk-t-wahl"
                            value={f.o || OHNE}
                            aria-label={`Ordner von ${f.titel || f.id}`}
                            title="In einen Ordner legen"
                            onChange={(e) => {
                              const v = e.target.value;
                              if (v === NEU && !ordnerFrei(ordnerNamen.length, vip)) setGrenze(vip ? `Mehr als ${ORDNER_VIP} Ordner gehen nicht.` : `Ohne VIP-Pass legst du ${ORDNER_FREI} Ordner an — mit Pass sind es ${ORDNER_VIP} (Menü, Reiter „VIP“).`);
                              else if (v === NEU) setNeuFuer(f.id);
                              else inOrdner([f.id], v === OHNE ? "" : v);
                            }}
                          >
                            <option value={OHNE}>Ohne Ordner</option>
                            {ordnerNamen.map((n) => (
                              <option key={n} value={n}>{n}</option>
                            ))}
                            <option value={NEU}>Neuer Ordner …</option>
                          </select>
                        )}
                        <BpmFeld wert={takte[f.id]?.tempo || 0} titel={f.titel || `Lied ${f.id}`} onWert={(bpm) => favoritTempo(f.id, bpm)} />
                        <DropFeld wert={drops[f.id]?.s || 0} titel={f.titel || `Lied ${f.id}`} onWert={(s) => liedDrop(f.id, s)} />
                        {istDj ? (
                          <>
                            <button type="button" className="pk-t-btn pk-t-schmal" onClick={() => senden({ art: "liste", url: f.id, titel: f.titel })}><ListPlus size={14} /><span>Playlist</span></button>
                            <button type="button" className="pk-t-rund pk-t-klein" onClick={() => senden({ art: "video", url: f.id, titel: f.titel })} aria-label="Jetzt spielen" title="Jetzt spielen"><Play size={15} /></button>
                          </>
                        ) : (
                          <>
                            {meinPlatz >= 0 && (
                              <button type="button" className="pk-t-btn pk-t-schmal" disabled={meinSet.length >= djMax || meinSet.some((l) => l.id === f.id)} onClick={() => senden({ art: "vormerken", url: f.id, titel: f.titel })} title="Für deinen Auftritt als DJ vormerken"><ListPlus size={14} /><span>Vormerken</span></button>
                            )}
                            <button type="button" className="pk-t-btn pk-t-schmal" onClick={() => senden({ art: "wunsch", url: f.id, titel: f.titel })}><ListMusic size={14} /><span>Wünschen</span></button>
                          </>
                        )}
                        <button type="button" className="pk-t-rund pk-t-klein" onClick={() => favorit(f.id)} aria-label="Aus den Favoriten nehmen" title="Aus den Favoriten nehmen"><Trash2 size={15} /></button>
                      </li>
                    ))}
                  </ol>
                  </>
                )}
              </section>
            )}

            {/* Musik-Einstellungen: alles, was zum laufenden Lied gehört — Takt, Lautstärke, Bass, Dropzeit (Nutzer
                24.11.2026: nicht mehr unter Licht und Effekte verteilt) */}
            {aktiv === "wuensche" && istDj && (
              <>
                <section className="pk-t-karte">
                  <span className="pk-t-label">Musikwünsche der Gäste</span>
                  <div className="pk-t-schalter">
                    <button type="button" className={wert("wunschAn") ? "an" : ""} aria-pressed={!!wert("wunschAn")} onClick={() => regler("wunschAn", !wert("wunschAn"))}>
                      <i />
                      <span>Wünsche annehmen</span>
                    </button>
                    {/* an (Vorgabe): ein Wunsch läuft von selbst, wenn er in der Playlist dran ist. Aus: er wartet auf dein Okay */}
                    <button type="button" className={wert("wunschAuto") !== false ? "an" : ""} aria-pressed={wert("wunschAuto") !== false} disabled={!wert("wunschAn")} onClick={() => regler("wunschAuto", wert("wunschAuto") === false)} title="An: Wünsche laufen von selbst, wenn sie in der Playlist dran sind. Aus: Jeder Wunsch wartet, bis du ihn annimmst.">
                      <i />
                      <span>Wünsche von selbst spielen</span>
                    </button>
                  </div>
                  <div className="pk-t-reihe">
                    <span className="pk-t-label" title="So viele Wünsche darf ein Gast gleichzeitig in der Liste haben. Ist einer gespielt oder entfernt, ist der Platz wieder frei.">Höchstens je Gast</span>
                    <div className="pk-t-seg" role="group" aria-label="Wünsche je Gast">
                      {WUNSCH_JE.map(([n, name]) => (
                        <button key={n} type="button" aria-pressed={wert("wunschJe") === n} disabled={!wert("wunschAn")} onClick={() => regler("wunschJe", n)}>{name}</button>
                      ))}
                    </div>
                  </div>
                  <div className="pk-t-reihe">
                    <span className="pk-t-label" title="Wohin ein neuer Wunsch in die Playlist kommt. „Als Nächstes“: vor deine eigenen Lieder, hinter Wünsche, die dort schon stehen. Was schon in der Liste steht, bleibt, wo es ist.">Neue Wünsche</span>
                    <div className="pk-t-seg" role="group" aria-label="Wohin neue Wünsche kommen">
                      {WUNSCH_ORT.map(([ort, name]) => (
                        <button key={ort} type="button" aria-pressed={(wert("wunschOrt") || "ende") === ort} disabled={!wert("wunschAn")} onClick={() => regler("wunschOrt", ort)}>{name}</button>
                      ))}
                    </div>
                  </div>
                </section>
                <section className="pk-t-karte">
                  <span className="pk-t-label">Offene Wünsche</span>
                  {party.wuensche.some((w) => w.wunsch) ? (
                    <ul className="pk-t-liste">
                      {party.wuensche.map((lied, i) => (lied.wunsch ? (
                        <li key={`${lied.id}-${i}`}>
                          {daumen(lied.id)}
                          <span className="pk-t-titel">
                            <b>{lied.titel || "Lied ohne Titel"}</b>
                            <small>{lied.wartet ? `Wunsch von ${lied.von} · wartet auf dein Okay` : `Wunsch von ${lied.von}`}</small>
                          </span>
                          {lied.wartet && (
                            <button type="button" className="pk-t-btn pk-t-schmal pk-t-haupt" onClick={() => senden({ art: "wunschOk", i })} title="Annehmen: Der Wunsch läuft, wenn er in der Playlist dran ist"><Check size={14} /><span>Annehmen</span></button>
                          )}
                          <button type="button" className="pk-t-rund pk-t-klein" onClick={() => senden({ art: "wunschSpielen", i })} aria-label="Jetzt spielen" title="Jetzt spielen"><Play size={15} /></button>
                          <button type="button" className="pk-t-rund pk-t-klein" onClick={() => senden({ art: "wunschVor", i })} disabled={i === 0} aria-label="Als Nächstes spielen" title="Als Nächstes spielen"><ArrowUpToLine size={15} /></button>
                          <button type="button" className="pk-t-rund pk-t-klein" onClick={() => senden({ art: "wunschWeg", i })} aria-label="Ablehnen" title="Ablehnen (aus der Liste nehmen)"><Trash2 size={15} /></button>
                        </li>
                      ) : null))}
                    </ul>
                  ) : (
                    <p className="pk-t-leer">{wert("wunschAn") ? "Gerade wünscht sich niemand etwas." : "Wünsche sind gesperrt."}</p>
                  )}
                </section>
              </>
            )}

            {aktiv === "ton" && istDj && (
              <>
                <section className="pk-t-karte">
                  <span className="pk-t-label">Takt der Lichter</span>
                  <div className="pk-t-takt">
                    <button type="button" className="pk-t-tipp" onClick={onTipp} title="Vier Schläge mittippen: dann stimmen Lichter und Tänze. Ein einzelner Tipp setzt nur den Schlag neu. Tempo und Schlag werden je Lied gemerkt.">
                      <b>TAP</b>
                      <small>im Takt tippen</small>
                    </button>
                    <div className="pk-t-takt-rechts">
                      <div className="pk-t-bpm">
                        <button type="button" className="pk-t-rund" onClick={() => tempo(wert("tempo") - 1)} aria-label="Ein Schlag je Minute langsamer"><Minus size={16} /></button>
                        <output><b>{wert("tempo")}</b><small>Schläge/min</small></output>
                        <button type="button" className="pk-t-rund" onClick={() => tempo(wert("tempo") + 1)} aria-label="Ein Schlag je Minute schneller"><Plus size={16} /></button>
                        <button type="button" className="pk-t-btn pk-t-schmal" onClick={() => tempo(wert("tempo") / 2)} title="Halbes Tempo">½×</button>
                        <button type="button" className="pk-t-btn pk-t-schmal" onClick={() => tempo(wert("tempo") * 2)} title="Doppeltes Tempo">2×</button>
                      </div>
                      <div className="pk-t-reihe">
                        <span>Schlag verschieben</span>
                        <button type="button" className="pk-t-btn pk-t-schmal" onClick={() => schieben(-25)} disabled={!v} title="Die Lichter schlagen etwas früher">früher</button>
                        <button type="button" className="pk-t-btn pk-t-schmal" onClick={() => schieben(25)} disabled={!v} title="Die Lichter schlagen etwas später">später</button>
                        <button type="button" className={`pk-t-btn pk-t-schmal${wert("taktFest") ? " an" : ""}`} aria-pressed={!!wert("taktFest")} onClick={() => regler("taktFest", !wert("taktFest"))} title="Tempo und Schlag bleiben, wenn das nächste Lied beginnt (für ein Set in einem Tempo)">für alle Lieder</button>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="pk-t-zwei">
                  <label className="pk-t-regler">
                    <span>Lautstärke für alle</span>
                    <output>{wert("laut")} %</output>
                    <input type="range" min="0" max="100" step="5" value={wert("laut")} onChange={(e) => regler("laut", Number(e.target.value))} />
                  </label>
                  <label className="pk-t-regler" title="Die Wucht, die man sieht: Bildwackeln, Boxen, zitternde Gläser. Den Ton selbst ändert das Pult nicht.">
                    <span>Bass (sichtbar)</span>
                    <output>{wert("bass") ?? 60} %</output>
                    <input type="range" min="0" max="100" step="5" value={wert("bass") ?? 60} onChange={(e) => regler("bass", Number(e.target.value))} />
                  </label>
                </section>

                <section className="pk-t-karte">
                  <span className="pk-t-label">Dropzeit{v ? " für dieses Lied" : ""}</span>
                  {!v ? (
                    <p className="pk-t-leer">Geht, sobald ein Lied läuft — oder je Lied in den Favoriten.</p>
                  ) : typeof v.dropBei === "number" ? (
                    <div className="pk-t-dropzeit">
                      <b>{zeigeDropzeit(v.dropBei)}</b>
                      <small>der Saal zählt 4 s vorher an</small>
                      <span className="pk-t-luecke" />
                      <button type="button" className="pk-t-btn" onClick={() => senden({ art: "dropzeit", sek: v.dropBei - 1, nr: v.nr })} disabled={v.dropBei < 5} title="Eine Sekunde früher">−1 s</button>
                      <button type="button" className="pk-t-btn" onClick={() => senden({ art: "dropzeit", sek: v.dropBei + 1, nr: v.nr })} title="Eine Sekunde später">+1 s</button>
                      <button type="button" className="pk-t-btn" onClick={() => liedDrop(v.id, 0)} title="Dropzeit löschen">
                        <Trash2 size={15} /><span>Löschen</span>
                      </button>
                    </div>
                  ) : (
                    <div className="pk-t-dropzeit">
                      <button type="button" className="pk-t-btn pk-t-gross" onClick={() => senden({ art: "dropzeit", sek: Math.round(stelle * 10) / 10, nr: v.nr })} disabled={stelle < 4}>
                        <ArrowDownToLine size={17} /><span>Der Drop ist genau jetzt ({zeit(stelle)})</span>
                      </button>
                      <span>oder bei</span>
                      <DropFeld wert={0} titel={v.titel || "diesem Lied"} onWert={(s) => liedDrop(v.id, s)} />
                      <small>{angemeldet ? "Gemerkt an deinem Konto." : "Gemerkt in diesem Browser."}</small>
                    </div>
                  )}
                </section>
              </>
            )}

            {aktiv === "licht" && istDj && (
              <>
                {/* Lichtshow des DJs je Lied (Runde 48, ../lichtshow.js): aufnehmen, was man an Licht und Effekten macht */}
                <section className="pk-t-karte">
                  <span className="pk-t-label">Lichtshow für dieses Lied</span>
                  {!v ? (
                    <p className="pk-t-leer">Geht, sobald ein Lied läuft.</p>
                  ) : lichtshow.aufnahme !== null ? (
                    <div className="pk-t-show-zeile">
                      <span className="pk-t-show-rec" aria-live="polite"><i />Aufnahme läuft · {lichtshow.aufnahme} {lichtshow.aufnahme === 1 ? "Schritt" : "Schritte"}</span>
                      <button type="button" className="pk-t-btn pk-t-haupt" onClick={() => onShow?.("fertig")}><Check size={15} /><span>Fertig</span></button>
                      <button type="button" className="pk-t-btn" onClick={() => onShow?.("weg")}><X size={15} /><span>Verwerfen</span></button>
                    </div>
                  ) : (
                    <div className="pk-t-show-zeile">
                      {lichtshow.gespeichert > 0 && <span className="pk-t-show-info">Gemerkt: {lichtshow.gespeichert} Schritte{lichtshow.laeuft ? " · läuft gerade" : ""}</span>}
                      <button type="button" className="pk-t-btn pk-t-haupt" onClick={() => onShow?.("start")}><Circle size={13} fill="currentColor" /><span>{lichtshow.gespeichert > 0 ? "Neu aufnehmen" : "Aufnehmen"}</span></button>
                      {lichtshow.gespeichert > 0 && <button type="button" className="pk-t-btn" onClick={() => onShow?.("loeschen")}><Trash2 size={15} /><span>Löschen</span></button>}
                    </div>
                  )}
                  <small className="pk-t-hinweis">
                    {lichtshow.aufnahme !== null
                      ? "Licht und Effekte werden mit der Stelle im Lied gemerkt."
                      : "Nimmt auf, was du an Licht und Effekten machst. Legst du das Lied wieder auf, läuft es von selbst."}
                  </small>
                </section>
                <section>
                  <label className="pk-t-regler">
                    <span>Nebel</span>
                    <output>{wert("rauch")} %</output>
                    <input type="range" min="0" max="100" step="5" value={wert("rauch")} onChange={(e) => regler("rauch", Number(e.target.value))} />
                  </label>
                </section>

                <section>
                  <span className="pk-t-label">Farbe</span>
                  <div className="pk-t-farben" role="group" aria-label="Farbe der Lichter">
                    {STIMMUNGEN.map((s, i) => {
                      const paar = s.eigen ? eigen : s.farben;
                      return (
                        // „Eigene“ zum ersten Mal gewählt: gleich die Farben mitschicken, die dieser Browser zuletzt hatte
                        <button key={s.name} type="button" aria-pressed={wert("farbe") === i} onClick={() => (s.eigen ? regler("farbe", i, { eigen: ladeEigenFarben() || eigen }) : regler("farbe", i))}>
                          <i style={{ background: paar ? `linear-gradient(90deg, ${paar[0]} 50%, ${paar[1]} 50%)` : "linear-gradient(90deg, #ff3f3f 20%, #f2e21b 20% 40%, #35e06a 40% 60%, #2f6bff 60% 80%, #e23bd0 80%)" }} />
                          <span>{s.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  {wert("farbe") === eigenIndex && (
                    <div className="pk-t-reihe pk-t-eigen">
                      <span>Deine zwei Farben</span>
                      {[0, 1].map((i) => (
                        <label key={i}>
                          <input type="color" value={eigen[i]} onChange={(e) => eigenFarbe(i, e.target.value)} aria-label={i ? "Zweite Farbe" : "Erste Farbe"} />
                          <span>{i ? "Zweite" : "Erste"}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </section>

                <section>
                  <div className="pk-t-reihe">
                    <span className="pk-t-label">Blitzlicht</span>
                    <div className="pk-t-seg" role="group" aria-label="Blitzlicht">
                      {STROBO_NAMEN.map((n, i) => (
                        <button key={n} type="button" aria-pressed={wert("strobo") === i} onClick={() => regler("strobo", i)}>{n}</button>
                      ))}
                    </div>
                  </div>
                  {/* (wer im Menü „Blitzlicht dämpfen“ gewählt hat, sieht nur einen farbigen Puls — ohne diesen Hinweis sah
                      es am Tablet aus, als wäre das Blitzlicht kaputt; Nutzer 30.11.2026) */}
                  {blitzGedaempft && (
                    <p className="pk-t-hinweis">
                      Bei dir gedämpft: farbiger Puls statt Blitzen.{" "}
                      {onBlitzVoll && <button type="button" className="pk-t-btn pk-t-schmal" onClick={onBlitzVoll}><Zap size={13} /><span>Bei mir voll zeigen</span></button>}
                    </p>
                  )}
                  <div className="pk-t-schalter">
                    {SCHALTER.map(([name, text]) => (
                      <button key={name} type="button" className={wert(name) ? "an" : ""} aria-pressed={!!wert(name)} onClick={() => regler(name, !wert(name))}>
                        <i />
                        <span>{text}</span>
                      </button>
                    ))}
                  </div>
                </section>

                {/* Kamera-Leinwand (seit 27.11.2026): was die Kamera neben dem Musikvideo zeigt — für alle gleich */}
                <section>
                  <div className="pk-t-reihe">
                    <span className="pk-t-label" title="Unten rechts an der LED-Wand und beim Fliegen neben dem Video auf der Leinwand der Bühne. Automatisch: im Saal abwechselnd DJ und Publikum, beim Drop das Publikum, beim Fliegen die Drohne.">
                      Kamera-Leinwand
                    </span>
                    <div className="pk-t-seg" role="group" aria-label="Was die Kamera-Leinwand zeigt">
                      {KAMERAS.map(([k, name]) => (
                        <button key={k} type="button" aria-pressed={(wert("kamera") || "auto") === k} onClick={() => regler("kamera", k)}>{name}</button>
                      ))}
                    </div>
                  </div>
                </section>
                {/* (der Pult-Look steht seit Runde 76 direkt auf dem Startbildschirm des Tablets — siehe `unten` oben) */}
              </>
            )}

            {aktiv === "effekte" && istDj && (
              <>
                {/* Große Effekte (Runde 62, Nutzer 2.12.2026: „klar, was große Effekte sind … die anderen sperren, die
                    Sub-Effekte der Main-Effekte anzeigen und die anderen ausblenden“): acht gleich große Felder. Läuft
                    einer, tragen die anderen ein Schloss, und darunter steht nur, was zu dem laufenden gehört. */}
                <section>
                  <span className="pk-t-label">Große Effekte</span>
                  <div className="pk-t-grosse">
                    {GROSSE.map((g) => {
                      const laeuft = gross === g.id;
                      const vipZu = !!g.vip && !vip;
                      const grund = laeuft ? null : g.id !== "drop" && grossFeld ? "gesperrt" : vipZu ? "mit VIP-Pass" : g.sperre;
                      // ohne Pass bleibt das Feld anklickbar und sagt, wo es den Pass gibt (Runde 63)
                      const nurVipFehlt = vipZu && grund === "mit VIP-Pass";
                      return (
                        <button key={g.id} type="button" className={`pk-t-grosser${laeuft ? " laeuft" : ""}${nurVipFehlt ? " pk-vipzu" : ""}`} style={{ "--gross": g.farbe, "--auf": g.auf }} onClick={nurVipFehlt ? () => vipHinweis(g.name) : g.los} disabled={laeuft || (!!grund && !nurVipFehlt)} aria-disabled={nurVipFehlt || undefined} aria-pressed={laeuft} title={grund || g.hilfe}>
                          {grund && !nurVipFehlt && <Lock className="pk-t-schloss" size={15} aria-hidden="true" />}
                          {g.vip && <VipBand zu={vipZu} />}
                          <g.Icon size={24} aria-hidden="true" />
                          <b>{g.name}</b>
                          <small>{laeuft ? grossStand : grund || g.text}</small>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {grossFeld && (
                  <section className="pk-t-unter" style={{ "--gross": grossFeld.farbe, "--auf": grossFeld.auf }}>
                    <span className="pk-t-label">Zu „{grossFeld.name}“</span>
                    {gross === "dach" && (
                      <div className="pk-t-unterfelder">
                        <button type="button" className="pk-t-btn" onClick={() => senden({ art: "effekt", effekt: "salve" })} disabled={!flug.oben}>
                          <Sparkles size={17} /><span>Feuerwerk-Salve</span>
                        </button>
                        <button type="button" className={`pk-t-btn${vip ? "" : " pk-vipzu"}`} onClick={() => (vip ? onEvent?.("ufo") : vipHinweis("Ufo"))} disabled={!flug.oben} aria-disabled={!vip || undefined} title={vip ? "Ein Ufo holt jemanden von der Tanzfläche und setzt ihn auf der Straße ab" : "Mit VIP-Pass"}>
                          <Orbit size={17} /><span>Ufo</span><VipBand zu={!vip} klein />
                        </button>
                        <button type="button" className={`pk-t-btn${vip ? "" : " pk-vipzu"}`} onClick={() => (vip ? onEvent?.("flieger") : vipHinweis("Flieger"))} aria-disabled={!vip || undefined} title={vip ? "Drei Jets ziehen knapp über das Dach" : "Mit VIP-Pass"}>
                          <Plane size={17} /><span>Flieger</span><VipBand zu={!vip} klein />
                        </button>
                        <button type="button" className="pk-t-btn pk-t-ende" onClick={() => senden({ art: "landen" })} disabled={!flug.oben}>
                          <ArrowDownToLine size={17} /><span>{flug.oben ? "Landen" : flug.sek < flug.runter ? "Fliegt hoch …" : "Landet …"}</span>
                        </button>
                      </div>
                    )}
                    {gross === "abfahrt" && (
                      <div className="pk-t-unterfelder">
                        <button type="button" className={`pk-t-btn${vip ? "" : " pk-vipzu"}`} onClick={() => (vip ? onEvent?.("druckwelle") : vipHinweis("Druckwelle"))} disabled={!flug.oben} aria-disabled={!vip || undefined} title={vip ? "Eine Wand aus Licht rollt durch die Halle und wirft alle um" : "Mit VIP-Pass"}>
                          <Waves size={17} /><span>Druckwelle</span><VipBand zu={!vip} klein />
                        </button>
                        <button type="button" className="pk-t-btn pk-t-ende" onClick={() => senden({ art: "landen" })} disabled={!flug.oben}>
                          <ArrowUpFromLine size={17} /><span>{flug.oben ? "Wieder hinauf" : flug.sek < flug.runter ? "Fährt hinunter …" : "Fährt hinauf …"}</span>
                        </button>
                      </div>
                    )}
                    {gross === "wuerfel" && (
                      <div className="pk-t-unterfelder">
                        <button type="button" className="pk-t-btn" aria-pressed={party.wuerfel.welt < 0} onClick={() => onEvent?.("wuerfelWelt", { welt: -1 })} disabled={!wuerfel.dicht}>
                          <Shuffle size={17} /><span>Automatik</span>
                        </button>
                        {WELTEN.map((w, i) => (
                          <button key={w.id} type="button" className="pk-t-btn" aria-pressed={party.wuerfel.welt === i} onClick={() => onEvent?.("wuerfelWelt", { welt: i })} disabled={!wuerfel.dicht}>
                            <i style={{ background: w.farbe }} aria-hidden="true" /><span>{w.name}</span>{wuerfel.welt === i && party.wuerfel.welt < 0 && <em>läuft</em>}
                          </button>
                        ))}
                        <button type="button" className="pk-t-btn pk-t-ende" onClick={() => onEvent?.("wuerfelAuf")} disabled={wuerfel.oeffnet || wuerfel.sek < WUERFEL_ZEIT.frueh}>
                          <Box size={17} /><span>{wuerfel.oeffnet ? "Öffnet sich …" : wuerfel.sek < WUERFEL_ZEIT.frueh ? "Schließt sich …" : "Öffnen"}</span>
                        </button>
                      </div>
                    )}
                    {VON_SELBST.includes(gross) && <p className="pk-t-leer">Endet von selbst.</p>}
                  </section>
                )}

                <section>
                  <span className="pk-t-label">Effekte</span>
                  <div className="pk-t-pads">
                    {PADS.filter((p) => !p.nichtBei?.includes(gross)).map(({ id, name, farbe, Icon, event, hilfe }) => (
                      <button key={id} type="button" className={event && !vip ? "pk-vipzu" : undefined} style={{ "--pad": farbe }} onClick={() => (event && !vip ? vipHinweis(name) : event ? onEvent?.(id) : senden({ art: "effekt", effekt: id }))} aria-disabled={(event && !vip) || undefined} title={event && !vip ? "Mit VIP-Pass" : hilfe}>
                        {event && <VipBand zu={!vip} />}
                        <Icon size={24} aria-hidden="true" />
                        <span>{name}</span>
                      </button>
                    ))}
                  </div>
                </section>
              </>
            )}
          </main>
    </TabletGeraet>
  );
}
