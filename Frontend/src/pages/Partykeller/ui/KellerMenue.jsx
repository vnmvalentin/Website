// ui/KellerMenue.jsx — das Menü des Partykellers (Taste M, Esc oder der Knopf oben): ein Tablet mit Reitern.
//
//   Ton         Mischpult: alle Lautstärken untereinander (Geräusche, Musik, Stimmen), die einzelnen Geräusche
//               zugeklappt, die Stimmen der einzelnen Leute im Sprachchat, Durchsagen des DJs, Musik von YouTube
//   Sprachchat  an/aus, Mikrofon wählen (ganz oben), Mikrofon-Lautstärke mit Pegelanzeige, Selbsttest (sich selbst
//               hören), „immer an“ oder Push-to-talk mit eigener Taste, Feineinstellungen zugeklappt
//   Bild        Mausgeschwindigkeit, Blitzlicht dämpfen, Bildwackeln, Musikvideo
//   Aussehen    Name und Aussehen (öffnet die Umkleide), Leuchtstäbe, Party-Sachen je Platz als Auswahlfeld
//   VIP         der VIP-Pass: was er bringt, ob man ihn hat, holen oder verwalten (ui/VipReiter.jsx)
//
//   Karte       alle Stockwerke, man selbst und die anderen; Klick auf einen Ort: hinlaufen (ui/KarteApp.jsx, Runde 85)
//   Hilfe       „Zurück zum Eingang“, alle Tasten, die letzten Hinweise (ui/HilfeApp.jsx, Runde 85)
//
//   Startbildschirm  Karte „Du“ mit dem Knopf fürs eigene Peitschen-Stöhnen (ui/StimmeAufnahme.jsx), rechts daneben
//               groß der VIP-Pass mit Bildern aus dem Spiel (ui/VipKarte.jsx), darunter die Apps
//
// Runde 86 (Nutzer 4.12.2026: „Tablet mit M aufräumen … den Stimmfilter dort rausnehmen und auf eine Taste packen wie
// die Tänze zur Auswahl / VIP größer und oben rechts showcasen bzw. bewerben“): Der Stimm-Effekt steht nicht mehr unter
// den Apps, sondern im Stimm-Rad auf Taste J (ui/StimmRad.jsx) — in der App „Sprachchat“ steht, welcher läuft, mit dem
// Weg dorthin. VIP ist keine App auf dem Startbildschirm mehr (im Dock bleibt sie), dafür die Karte oben rechts. Aus
// der Karte „Du“ sind Saal-Code (steht oben in der Leiste) und VIP-Stufe (steht auf der VIP-Karte) heraus.
//
// Runde 80 (Nutzer 4.12.2026): Stimmen der anderen und „Durchsagen des DJs hören“ vom Sprachchat nach „Ton“, der
// Stimm-Effekt auf den Startbildschirm, das Gerät aus den Feineinstellungen nach oben zu „Dein Mikrofon“, die Ansicht
// (Ich-Sicht / von hinten, von vorne ansehen) ganz aus „Bild“ — dafür gibt es weiter V, C und das Mausrad.
//   Leute       wer da ist (der Gastgeber kann jemanden hinauswerfen), Einladungslink; der Betreiber der Seite kann
//               zusätzlich in jedem Saal hinauswerfen, den DJ vom Pult nehmen und die Kritzelwand leeren — und
//               Geschenke machen, die es sonst nirgends gibt (Runde 69, ui/GeschenkWahl.jsx)
//
// Seit 26.11.2026 (Nutzer: „cooler … alle Regler für Sounds untereinander oder ein eigener Tab für Sprachchat“):
// Die Regler sind Kanäle eines Mischpults statt verstreuter Einzelregler, und der Sprachchat hat einen eigenen Reiter.
// („Einzelne Geräusche“ war von da an offen — seit Runde 80 auf Wunsch wieder zugeklappt.) Erklärungen stehen weiter als Tooltip am Bedienteil.
//
// Solange es offen ist, hält die eigene Figur ein Tablet in der Hand und tippt darauf — das sehen auch die anderen
// (Keller.jsx meldet es). Der Saal läuft dabei weiter. Aussehen wie das Tablet am DJ-Pult (Klassen pk-t-… in
// Spieleabend/ui/theme.css).
import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, CircleHelp, Crown, Disc3, Eraser, Footprints, Gem, Gift, Headphones, Keyboard, Link2, Map as KartenIcon, MessageSquare, Pencil, Mic, MicOff, Monitor, Music, ShieldAlert, Shirt, Ticket, UserMinus, UserX, Users, Volume2, VolumeX, X, Zap } from "lucide-react";
// (VolumeX dient auch als „diese Person stumm“ in der Leute-Liste)
import { abonniere, getLautstaerke, isMuted, setLautstaerke, setMuted } from "../../Spieleabend/sound.js";
import { normalizeSkin, skinColor } from "../../Worldflip/skins.js";
import { rauschName } from "../rausch.js";
import AussehenFelder from "./AussehenFelder.jsx";
import { TON_GRUPPEN } from "../toene.js";
import { PTT_BELEGT, SPRACH, filterFuer, pegelAnzeige, tastenName } from "../sprach.js";
import { effekt } from "../stimmEffekt.js";
import VipReiter from "./VipReiter.jsx";
import VipAbzeichen from "./VipAbzeichen.jsx";
import BetreiberAbzeichen from "./BetreiberAbzeichen.jsx";
import { betreiberArt } from "../teile.js";
import { stufenName } from "../treue.js";
import StimmeAufnahme from "./StimmeAufnahme.jsx";
import VipKarte from "./VipKarte.jsx";
import DjApp from "./DjApp.jsx";
import FeedbackReiter from "./FeedbackReiter.jsx";
import TabletGeraet from "./TabletGeraet.jsx";
import GeschenkWahl from "./GeschenkWahl.jsx";
import KarteApp from "./KarteApp.jsx";
import HilfeApp from "./HilfeApp.jsx";
import { ortVon, zielBei } from "../orte.js";
import "./orientierung.css";

// (seit Runde 53, Nutzer 29.11.2026: „Leute ganz nach oben“ — die Leiste oben links ist weg, Saal-Code und Einladen
  // stehen jetzt hier im ersten Reiter)
// (seit Runde 64 sind die Reiter Apps auf dem Tablet, ui/TabletGeraet.jsx: farbe = Symbol, auf = Farbe des Zeichens darauf)
const REITER = [
  { id: "leute", name: "Leute", Icon: Users, farbe: "#19d3c5", auf: "#062320" },
  // Runde 85 (ui/KarteApp.jsx): wie Papier — die einzige helle App
  { id: "karte", name: "Karte", Icon: KartenIcon, farbe: "#f2efe6", auf: "#16131a" },
  // DJ-Schlange, Abstimmen und Sterne von überall (Runde 65, ui/DjApp.jsx) — Farbe auch in ../tabletLook.js MENUE_APP_FARBEN
  { id: "dj", name: "DJ", Icon: Disc3, farbe: "#e8ff5a", auf: "#161a02" },
  { id: "ton", name: "Ton", Icon: Volume2, farbe: "#ff3f9e", auf: "#fff" },
  { id: "sprach", name: "Sprachchat", Icon: Mic, farbe: "#2fb873", auf: "#06140c" },
  { id: "bild", name: "Bild", Icon: Monitor, farbe: "#3d8bff", auf: "#fff" },
  { id: "aussehen", name: "Aussehen", Icon: Shirt, farbe: "#ff8a3d", auf: "#1a0d03" },
  { id: "vip", name: "VIP", Icon: Gem, farbe: "#e9b93a", auf: "#1c1403" },
  // nur für den Betreiber der Seite und für Leute, denen er einen Pass gegeben hat
  { id: "events", name: "Events", Icon: Zap, farbe: "#ff3b4e", auf: "#fff" },
  // Runde 85 (ui/HilfeApp.jsx): grau wie eine Einstellungs-App
  { id: "hilfe", name: "Hilfe", Icon: CircleHelp, farbe: "#aab4c8", auf: "#141820" },
  // Feedback an den Betreiber (Runde 62: „unten im M-Menü“ — als App auch im Dock)
  { id: "feedback", name: "Feedback", Icon: MessageSquare, farbe: "#8fd1ff", auf: "#06121c" },
];
const MERK = "partykeller.menue";

/** Schalter mit Beschriftung (an/aus). */
function Schalter({ an, onChange, children, hinweis }) {
  return (
    <button type="button" className={`pk-m-schalter${an ? " an" : ""}`} aria-pressed={!!an} onClick={() => onChange(!an)}>
      <span>
        <b>{children}</b>
        {hinweis && <small>{hinweis}</small>}
      </span>
      <i />
    </button>
  );
}

/**
 * Ein Kanal des Mischpults: Name, Regler, Wert — alle Kanäle stehen untereinander und sind gleich breit.
 * aus: der Kanal ist gerade stumm (Ton der Seite aus, Musik nicht erlaubt …).
 * (Runde 72, Nutzer: „Sound der Music auch auf 1% machen lassen“ — alle Regler in Schritten von 1 statt 5)
 */
function Kanal({ Icon = null, name, hinweis = "", wert, max = 100, schritt = 1, aus = false, onWert }) {
  return (
    <label className={`pk-m-kanal${aus ? " aus" : ""}`}>
      <span className="pk-m-kanal-name">
        {Icon && <Icon size={15} aria-hidden="true" />}
        <b>{name}</b>
        {hinweis && <small>{hinweis}</small>}
      </span>
      <input type="range" min="0" max={max} step={schritt} value={wert} disabled={aus} style={{ "--fuell": `${(wert / max) * 100}%` }} onChange={(e) => onWert(Number(e.target.value))} />
      <output>{wert} %</output>
    </label>
  );
}

/**
 * Pegelanzeige des eigenen Mikrofons: ein Balken, der mit der Stimme ausschlägt, und eine Marke, ab der man als
 * „spricht“ gilt. Der Pegel läuft an React vorbei direkt in die Breite (jedes Bild).
 */
function Pegel({ pegel, aktiv, tor = 0, torOffen = null }) {
  const balken = useRef(null);
  const rahmen = useRef(null);
  const torRef = useRef(torOffen);
  torRef.current = torOffen;
  const pegelRef = useRef(pegel);
  pegelRef.current = pegel;
  useEffect(() => {
    if (!aktiv) return undefined;
    let lauf = 0;
    let weich = 0;
    const bild = () => {
      const soll = pegelAnzeige(pegelRef.current());
      weich = soll > weich ? soll : weich + (soll - weich) * 0.15;
      if (balken.current) balken.current.style.transform = `scaleX(${weich.toFixed(3)})`;
      // die Sperre ist zu: der Balken wird grau — man sieht, dass etwas ankommt, aber nicht hinausgeht
      if (rahmen.current) rahmen.current.classList.toggle("zu", torRef.current?.() === false);
      lauf = requestAnimationFrame(bild);
    };
    lauf = requestAnimationFrame(bild);
    return () => cancelAnimationFrame(lauf);
  }, [aktiv]);
  return (
    <div ref={rahmen} className={`pk-m-pegel${aktiv ? "" : " aus"}`} role="img" aria-label="Pegel deines Mikrofons">
      <i ref={balken} />
      {tor > 0 ? <u className="pk-m-pegel-tor" style={{ left: `${tor * 100}%` }} title="Rauschsperre: erst ab hier hört man dich" /> : <u style={{ left: `${pegelAnzeige(SPRACH.spricht) * 100}%` }} title="Ab hier giltst du als „spricht“" />}
    </div>
  );
}

/**
 * @param {{ view: object, djId: number | null, link: string, kopiert: boolean, mausTempo: number, onMausTempo: (v: number) => void,
 *   partyPrefs: object, onPartyPrefs: (teil: object) => void, rausch: number, onUmziehen: () => void,
 *   onEinladen: () => void, onKicken: (personId: number) => void, onZu: () => void }} props
 *   rausch: eigener Rausch gerade (Kommazahl, 0 = nüchtern); djId: wer am Pult steht
 *   sprach: { an, stumm, laut: { id: Faktor }, ids: wer das Mikrofon an hat, spricht: wer gerade spricht, test: Selbsttest läuft,
 *     haelt: Push-to-talk-Taste gedrückt, pegel: () => Pegel des eigenen Mikrofons, torOffen: () => lässt die Rauschsperre gerade durch, geraete: () => Promise<[{ id, name }]> }
 *   Runde 85: karte: { meinOrt, leute, moebel, versteckt } (Fragen an die Szene); onGehe(ziel, name) → { ok, hinweis? }
 *     (läuft hin; Keller.jsx schließt bei ok das Menü); onFeststecken() → { ok, hinweis? }; hinweisVerlauf: [{ text, t, mal }];
 *     handy: Bedienung mit dem Finger; holeVerlauf: Lied-Verlauf vom Server; foto: Foto-Modus an; onFoto(an)
 *   Runde 86: onStimmRad() schließt das Menü und öffnet das Stimm-Rad (Taste J)
 */
export default function KellerMenue({ view, teileVon = null, djId, party = null, meineStimmen = { skip: null, kick: null }, onAbstimmen, djAdmin = false, link, kopiert, mausTempo, onMausTempo, partyPrefs, onPartyPrefs, rausch = 0, onUmziehen, onName, onEinladen, onKicken, onSecurity, onAdmin, toene = null, onToene, onEvent, abfahrt = false, flugArt = null, sprach = { an: false, stumm: false, laut: {}, ids: new Set(), spricht: new Set(), test: false, haelt: false, pegel: () => 0, geraete: () => Promise.resolve([]) }, onSprach, onSprachStumm, onStimmLaut, onMikroTest, onStimme, onAufnahme, onZu, verbunden = true, balken = 3, meineSterne = { dj: null, wert: 0 }, onSterne, onParty, onPult, karte = null, onGehe, onFeststecken, hinweisVerlauf = [], handy = false, holeVerlauf = null, foto = false, onFoto, onStimmRad }) {
  const darfEvents = !!(view.admin || view.pass);
  const vip = !!(view.vip || view.admin); // VIP-Pass (der Betreiber hat alles ohne)
  const filterAn = filterFuer(partyPrefs.stimmFilter, vip);
  const stimmeJetzt = effekt(filterAn); // (Runde 86: steht in der App „Sprachchat“, gewählt wird im Stimm-Rad)
  const StimmeIcon = stimmeJetzt.Icon;
  // Streamer-Modus (Nutzer 3.12.2026): Saal-Code und Einladungslink stehen nicht im Bild — Kopieren geht weiter
  const verdeckt = !!partyPrefs.streamer;
  // Welche App offen ist (null = Startbildschirm). Beim ersten Öffnen in der Sitzung der Startbildschirm, danach das,
  // was beim Weglegen offen war (Runde 64).
  const [reiter, setReiter] = useState(() => {
    try {
      const alt = sessionStorage.getItem(MERK);
      const r = alt === "blob" || alt === "party" ? "aussehen" : alt; // die beiden hießen bis 24.11. so
      return REITER.some((x) => x.id === r) && (r !== "events" || darfEvents) ? r : null;
    } catch {
      return null;
    }
  });
  const [, setTakt] = useState(0);
  const [geschenkFuer, setGeschenkFuer] = useState(null); // Betreiber: Person, unter der die Geschenk-Auswahl offen ist (Runde 69)
  const [sicher, setSicher] = useState(null); // Person, bei der „Hinauswerfen“ ein zweites Mal geklickt werden muss
  const [hinFehler, setHinFehler] = useState(""); // Runde 85: warum „Hingehen“ nicht ging
  const [geraete, setGeraete] = useState([]); // Mikrofone des Geräts (Namen gibt es erst, wenn das Mikrofon erlaubt ist)
  const [lernt, setLernt] = useState(false); // wartet auf die neue Taste für Push-to-talk
  const [tastenFehler, setTastenFehler] = useState("");
  const [mehrOffen, setMehrOffen] = useState(false); // Feineinstellungen im Sprachchat-Reiter aufgeklappt
  const [toeneOffen, setToeneOffen] = useState(false); // „Einzelne Geräusche“ unter Ton aufgeklappt (Runde 80: zu)
  const lerntRef = useRef(false);
  lerntRef.current = lernt;
  // Name oben im Menü: getippt wird in ein eigenes Feld, übernommen bei Enter oder wenn man das Feld verlässt
  const [nameFeld, setNameFeld] = useState(null); // null = zeigt den Namen aus dem Saal
  // Esc verwirft: Das Feld verliert danach den Fokus, und onBlur sähe sonst noch den getippten Text (alter Stand)
  const nameVerworfen = useRef(false);
  const nameFertig = () => {
    if (nameFeld !== null && !nameVerworfen.current) onName?.(nameFeld);
    nameVerworfen.current = false;
    setNameFeld(null);
  };
  // Ton auch über die Kopfleiste schaltbar: beide zeigen denselben Stand
  useEffect(() => abonniere(() => setTakt((t) => t + 1)), []);
  // Leute: wo jemand ist, ändert sich laufend — jede Sekunde neu (Runde 85)
  useEffect(() => {
    if (reiter !== "leute") return undefined;
    const t = setInterval(() => setTakt((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [reiter]);
  useEffect(() => {
    if (sicher === null) return undefined;
    const t = setTimeout(() => setSicher(null), 3000);
    return () => clearTimeout(t);
  }, [sicher]);
  // M schließt wieder (außer man tippt gerade in ein Feld oder legt eine Taste fest)
  useEffect(() => {
    const onKey = (e) => {
      if (lerntRef.current || e.key.toLowerCase() !== "m" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t instanceof HTMLElement && (t.closest("input, textarea, select") || t.isContentEditable)) return;
      e.preventDefault();
      e.stopPropagation();
      onZu();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onZu]);
  // der Selbsttest gehört zum Menü: geht es zu (oder wechselt man den Reiter), ist er vorbei
  const testAus = useRef(onMikroTest);
  testAus.current = onMikroTest;
  useEffect(() => () => testAus.current?.(false), []);
  // Mikrofone auflisten, sobald der Reiter offen ist — und noch einmal, wenn das Mikrofon geöffnet wurde (erst dann
  // nennt der Browser die Namen)
  const geraeteHolen = useRef(sprach.geraete);
  geraeteHolen.current = sprach.geraete;
  const mikroOffen = sprach.an || sprach.test;
  // (seit 26.11.2026 auch bei geschlossenem Mikrofon: Hat der Browser es schon einmal erlaubt, kennt er die Geräte —
  // die Auswahl war sonst nur da, solange „Selbst anhören“ lief. Neu angesteckte Geräte meldet `devicechange`.)
  useEffect(() => {
    if (reiter !== "sprach") return undefined;
    let da = true;
    const hole = () => geraeteHolen.current().then((liste) => da && setGeraete(liste)).catch(() => {});
    hole();
    navigator.mediaDevices?.addEventListener?.("devicechange", hole);
    return () => {
      da = false;
      navigator.mediaDevices?.removeEventListener?.("devicechange", hole);
    };
  }, [reiter, mikroOffen]);
  // neue Taste für Push-to-talk: der nächste Tastendruck zählt (Esc bricht ab; Tasten des Spiels werden abgelehnt)
  useEffect(() => {
    if (!lernt) return undefined;
    const onKey = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === "Escape") {
        setLernt(false);
        return;
      }
      if (PTT_BELEGT.has(e.code)) {
        setTastenFehler(`${tastenName(e)} braucht das Spiel schon — nimm eine andere.`);
        return;
      }
      onPartyPrefs({ pttTaste: { code: e.code, name: tastenName(e) } });
      setTastenFehler("");
      setLernt(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [lernt, onPartyPrefs]);
  const waehle = (id) => {
    if (id !== "sprach") onMikroTest?.(false);
    setLernt(false);
    setReiter(id);
    if (id === "feedback") return; // (keine App zum Wiederkommen: beim nächsten Öffnen steht wieder die letzte echte)
    try {
      sessionStorage.setItem(MERK, id || "home");
    } catch {
      /* nicht gemerkt */
    }
  };

  const stumm = isMuted();
  const laut = Math.round(getLautstaerke() * 100);
  const ich = view.leute.find((p) => p.id === view.du);
  // (Runde 74: Abzeichen des Betreibers in Rot oder Schatten — teileVon aus Keller.jsx, teile.js teileFuerSchild)
  const abzeichenVon = (p) => betreiberArt(teileVon ? teileVon(p) : p?.teile);
  const meinAbzeichen = abzeichenVon(ich);
  const mitMikro = view.leute.filter((p) => sprach.ids.has(p.id) && p.connected && p.id !== view.du);
  // Runde 85: wo die Leute gerade sind — aus der Szene (der Saalstand kennt nur den letzten gemeldeten Ort). Wer sich
  // beim Verstecken versteckt, hat keinen Ort und kein „Hingehen“.
  const liveOrte = reiter === "leute" && karte ? new Map((karte.leute?.() || []).map((o) => [o.id, o])) : null;
  if (liveOrte && karte?.meinOrt) {
    const m = karte.meinOrt();
    if (m) liveOrte.set(view.du, m);
  }
  const ortInfo = (p) => {
    if (!liveOrte || !p.connected || (p.id !== view.du && karte?.versteckt?.(p.id))) return { text: null, ziel: null };
    const live = liveOrte.get(p.id) || null;
    const mit = live ? { ...p, ort: { x: live.x, z: live.z, e: live.e } } : p;
    return { text: ortVon(mit, djId), ziel: p.id === view.du ? null : zielBei(p, live, djId) };
  };
  const leuteFarben = view.leute.map((p) => ({ id: p.id, name: p.name, farbe: skinColor(normalizeSkin(p.skin, p.id)) }));

  const meinePlatzSchlange = (party?.schlange || []).findIndex((x) => x.id === view.du);
  const apps = REITER.filter((x) => x.id !== "events" || darfEvents).map((x) => ({
    ...x,
    nurDock: x.id === "vip", // (Runde 86: auf dem Startbildschirm steht dafür die VIP-Karte)
    zahl: x.id === "leute" ? view.leute.length : 0,
    // DJ: „du“, solange man auflegt, sonst die eigene Stelle in der Schlange
    marke: x.id === "dj" && party && party.dj === view.du ? { text: "du", farbe: "#e8ff5a", auf: "#161a02" }
      : x.id === "dj" && meinePlatzSchlange >= 0 ? { text: `#${meinePlatzSchlange + 1}`, farbe: "#e8ff5a", auf: "#161a02" }
      : x.id === "sprach" && sprach.an ? { text: "an", farbe: "#2fb873", auf: "#06140c" } : x.id === "vip" && vip ? { text: "an", farbe: "#e9b93a", auf: "#1c1403" } : null,
  }));

  return (
    <TabletGeraet
      art="menue"
      label="Menü"
      onZu={onZu}
      verbunden={verbunden}
      balken={balken}
      apps={apps}
      aktiv={reiter}
      onApp={waehle}
      mitte={
        <>
          {/* der eigene Name ist ein Feld: hineinklicken, tippen, Enter (Nutzer 26.11.2026: nicht erst über „Umziehen“) */}
          <label className="pk-t-wer pk-m-name" title="Dein Name — hier ändern, mit Enter übernehmen">
            <i className="pk-m-punkt" style={{ background: skinColor(normalizeSkin(ich?.skin, view.du)) }} />
            <input
              value={nameFeld ?? ich?.name ?? ""}
              maxLength={20}
              aria-label="Dein Name"
              spellCheck={false}
              onChange={(e) => setNameFeld(e.target.value)}
              onBlur={nameFertig}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
                else if (e.key === "Escape") {
                  e.stopPropagation(); // nur das Tippen verwerfen, nicht das Menü schließen
                  nameVerworfen.current = true;
                  e.currentTarget.blur();
                }
              }}
            />
            <Pencil size={13} aria-hidden="true" />
          </label>
          <span className="pk-t-tempo" title={view.oeffentlich ? "Öffentlich: steht in der Liste, jeder kann dazukommen" : "Nur mit Link"}>
            <small>Saal</small>
            <b>{verdeckt ? "•••••" : view.code}</b>
          </span>
        </>
      }
      widget={
        <>
          <span className="pk-tg-wkopf">Du</span>
          <div className="pk-tg-wzeile mit-knopf">
            <i className="pk-tg-wpunkt" style={{ background: skinColor(normalizeSkin(ich?.skin, view.du)) }} aria-hidden="true" />
            <span className="pk-tg-wtitel">
              <b>{ich?.name || "Gast"}</b>
              <small>{rausch > 0.05 ? `gerade ${rauschName(rausch)}` : "nüchtern"}{djId === view.du ? " · legst auf" : ""}</small>
            </span>
            {/* eigenes Stöhnen für die Peitsche (Runde 80: aus der App „VIP“ hierher, rechts neben den eigenen Namen) */}
            <StimmeAufnahme vip={!!(view.vip || view.admin || ich?.pass)} onStimme={(d) => onStimme?.(d)} onLaeuft={onAufnahme} onVip={() => waehle("vip")} />
          </div>
          <div className="pk-tg-werte">
            <span className="pk-tg-wert"><b>{view.leute.length}</b> {view.leute.length === 1 ? "Person" : "Leute"} da</span>
            {view.admin && (
              <span className="pk-tg-wert farbig" style={meinAbzeichen === "schatten" ? { "--w": "#0b0b0f", "--w-auf": "#e4e6ec" } : { "--w": "#c8122a", "--w-auf": "#fff3f4" }}>
                <BetreiberAbzeichen art={meinAbzeichen} nurZeichen gross={15} />
                <b>Betreiber</b>
              </span>
            )}
            {sprach.an && <span className="pk-tg-wert farbig" style={{ "--w": "#2fb873", "--w-auf": "#06140c" }}><b>Mikrofon an</b></span>}
          </div>
        </>
      }
      ecke={
        // VIP-Pass groß oben rechts (Runde 86): Bilder aus dem Spiel; mit Pass „Hingehen“ zum Ort auf dem Bild
        <VipKarte vip={vip} admin={!!view.admin} stufe={ich?.vipStufe || 1} monate={view.vipMonate || 0} onApp={() => waehle("vip")} onGehe={(ziel, name) => onGehe?.(ziel, name) || { ok: false }} />
      }
      dockLinks={
        // in jeder App erreichbar (Nutzer 25.11.2026: „unten links“): Streamer-Modus — jetzt links im Dock
        <button
          type="button"
          className={`pk-m-streamer${partyPrefs.streamer ? " an" : ""}`}
          aria-pressed={!!partyPrefs.streamer}
          onClick={() => onPartyPrefs({ streamer: !partyPrefs.streamer })}
          title="Pimmel und Brüste siehst du bei niemandem mehr — auch nicht an der Stange. Saal-Code und Einladungslink sind verdeckt, auch in der Adresszeile. Gilt nur für dein Bild."
        >
          <span>Streamer-Modus</span>
          <i />
        </button>
      }
    >
          {/* alle Reiter in Karten mit farbiger Kante wie der Sprachchat (Nutzer 29.11.2026: „so schön sortieren, damit
              man es gut unterscheiden kann“) */}
          <main className={reiter === "sprach" ? "pk-t-inhalt pk-m-sprach" : "pk-t-inhalt pk-m-karten"}>
            {reiter === "feedback" && <FeedbackReiter name={ich?.name} />}
            {reiter === "dj" && <DjApp party={party} ich={view.du} djAdmin={djAdmin} meineStimmen={meineStimmen} onAbstimmen={onAbstimmen} meineSterne={meineSterne} onSterne={onSterne} onParty={onParty} onPult={onPult} holeVerlauf={holeVerlauf} />}
            {reiter === "karte" && karte && <KarteApp karte={karte} leute={leuteFarben} vip={vip} handy={handy} onGehe={(ziel, name) => onGehe?.(ziel, name)} onVip={() => waehle("vip")} />}
            {reiter === "hilfe" && <HilfeApp handy={handy} pttTaste={partyPrefs.ptt ? partyPrefs.pttTaste?.name : null} hinweise={hinweisVerlauf} onFeststecken={() => onFeststecken?.() || { ok: false }} />}
            {reiter === "ton" && (
              <>
                <section>
                  <div className="pk-m-zeile">
                    <span className="pk-t-label">Mischpult</span>
                    <button type="button" className={`pk-t-btn pk-t-schmal${stumm ? " an" : ""}`} aria-pressed={stumm} onClick={() => setMuted(!stumm)} title={stumm ? "Der Ton der Seite ist aus — Musik und Stimmen auch" : "Alles stumm schalten"}>
                      {stumm ? <VolumeX size={15} /> : <Volume2 size={15} />}<span>{stumm ? "Ton ist aus" : "Alles stumm"}</span>
                    </button>
                  </div>
                  <div className="pk-m-mischer">
                    <Kanal Icon={Volume2} name="Geräusche" wert={laut} aus={stumm} onWert={(v) => setLautstaerke(v / 100)} />
                    <Kanal Icon={Music} name="Musik" hinweis={partyPrefs.musik ? "nur bei dir" : "ist aus"} wert={partyPrefs.laut} aus={stumm || !partyPrefs.musik} onWert={(v) => onPartyPrefs({ laut: v })} />
                    <Kanal Icon={Mic} name="Stimmen" hinweis={sprach.an ? "" : "Sprachchat ist aus"} wert={partyPrefs.stimmen} aus={stumm} onWert={(v) => onPartyPrefs({ stimmen: v })} />
                  </div>
                </section>
                {/* zugeklappt (Runde 80, Nutzer: „Einzelne Geräusche … zugeklappt machen“) */}
                {toene && (
                  <section>
                    <details className="pk-m-mehr pk-m-klapp" open={toeneOffen} onToggle={(e) => setToeneOffen(e.currentTarget.open)}>
                      <summary><ChevronRight size={15} aria-hidden="true" /><span className="pk-t-label">Einzelne Geräusche</span><small>{TON_GRUPPEN.length} Regler</small></summary>
                      <div className="pk-m-mischer">
                        {TON_GRUPPEN.map((g) => (
                          <Kanal key={g.id} name={g.name} wert={toene[g.id]} aus={stumm} onWert={(v) => onToene?.({ [g.id]: v })} />
                        ))}
                      </div>
                    </details>
                  </section>
                )}
                {/* Stimmen der einzelnen Leute und die Durchsagen des DJs (Runde 80: aus dem Sprachchat hierher — wie laut
                    man ALLE hört, steht oben im Mischpult unter „Stimmen“) */}
                <section>
                  <span className="pk-t-label">Stimmen im Sprachchat</span>
                  {sprach.an && mitMikro.length > 0 && (
                    <div className="pk-m-mischer">
                      {mitMikro.map((p) => (
                        <label key={p.id} className={`pk-m-kanal${sprach.spricht.has(p.id) ? " spricht" : ""}`}>
                          <span className="pk-m-kanal-name">
                            <i className="pk-m-punkt" style={{ background: skinColor(normalizeSkin(p.skin, p.id)) }} />
                            <b>{p.name}</b>
                          </span>
                          <input type="range" min="0" max="2" step="0.1" value={sprach.laut[p.id] ?? 1} style={{ "--fuell": `${((sprach.laut[p.id] ?? 1) / 2) * 100}%` }} aria-label={`Lautstärke der Stimme von ${p.name}`} onChange={(e) => onStimmLaut?.(p.id, Number(e.target.value))} />
                          <output>{Math.round((sprach.laut[p.id] ?? 1) * 100)} %</output>
                        </label>
                      ))}
                    </div>
                  )}
                  {sprach.an && mitMikro.length === 0 && <p className="pk-t-leer">Außer dir hat gerade niemand das Mikrofon an. Sobald jemand spricht, stellst du hier jede Stimme einzeln ein.</p>}
                  {!sprach.an && <p className="pk-t-leer">Schalte den Sprachchat ein, dann stellst du hier jede Stimme einzeln ein.</p>}
                  <Schalter an={partyPrefs.durchsagen} onChange={(an) => onPartyPrefs({ durchsagen: an })} hinweis="Auch bei ausgeschaltetem Sprachchat. Dein Mikrofon bleibt dabei aus.">
                    Durchsagen des DJs hören
                  </Schalter>
                </section>
                <section>
                  <span className="pk-t-label">Musik</span>
                  <Schalter an={partyPrefs.musik} onChange={(an) => onPartyPrefs({ musik: an })} hinweis="Lädt den Player von YouTube; dabei gehen Daten an Google.">Musik von YouTube</Schalter>
                </section>
              </>
            )}

            {reiter === "sprach" && (
              <>
                {/* Aufgeräumt am 26.11.2026 (Nutzer: „sieht ziemlich kompliziert aus“): oben nur, was man beim Reden
                    braucht — an/aus, wie laut, wann man zu hören ist, die anderen. Feineinstellungen sind zugeklappt. */}
                <section>
                  <Schalter an={sprach.an} onChange={(an) => onSprach?.(an)} hinweis={sprach.an ? (mitMikro.length ? `${mitMikro.length === 1 ? "Eine Person" : `${mitMikro.length} Leute`} mit Mikrofon im Saal.` : "Außer dir hat gerade niemand das Mikrofon an.") : "Du hörst, wer in deiner Nähe steht. Nichts wird gespeichert."}>
                    {sprach.an ? <Mic size={15} /> : <MicOff size={15} />} Sprachchat
                  </Schalter>
                  {/* Stimm-Effekt (Runde 86): gewählt wird im Stimm-Rad auf Taste J — hier steht, welcher läuft */}
                  <div className="pk-m-zeile pk-m-stimmwahl">
                    <span className="pk-t-label" title="So klingt dein Mikrofon für die anderen im Sprachchat.">Stimm-Effekt</span>
                    <button type="button" className="pk-t-btn pk-t-schmal" onClick={() => onStimmRad?.()} title={vip ? "Effekt wählen" : "Die Effekte gehören zum VIP-Pass"}>
                      <StimmeIcon size={15} aria-hidden="true" />
                      <span>{stimmeJetzt.name}</span>
                      <small>{handy ? "ändern" : "ändern mit J"}</small>
                    </button>
                  </div>
                </section>

                <section>
                  <div className="pk-m-zeile">
                    <span className="pk-t-label">Dein Mikrofon</span>
                    <button type="button" className={`pk-t-btn pk-t-schmal${sprach.test ? " an" : ""}`} aria-pressed={sprach.test} onClick={() => onMikroTest?.(!sprach.test)} title="Du hörst dich selbst, so wie dich die anderen hören. Solange hört dich sonst niemand.">
                      <Headphones size={15} /><span>{sprach.test ? "Test beenden" : "Selbst anhören"}</span>
                    </button>
                  </div>
                  {/* Gerät (Runde 80: aus den Feineinstellungen ganz nach oben). Immer da (Nutzer 26.11.2026): ohne Liste
                      mit einem Satz, wie man an sie kommt */}
                  <label className="pk-m-wahl">
                    <span>Gerät</span>
                    <select className="pk-t-feld" disabled={geraete.length === 0} value={geraete.some((g) => g.id === partyPrefs.mikroGeraet) ? partyPrefs.mikroGeraet : ""} onChange={(e) => onPartyPrefs({ mikroGeraet: e.target.value })}>
                      <option value="">Standard des Systems</option>
                      {geraete.map((g) => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>
                  </label>
                  {geraete.length === 0 && <p className="pk-t-leer">Dein Browser nennt die Mikrofone erst, wenn du ihn einmal gefragt hast: Schalte den Sprachchat ein oder klick auf „Selbst anhören“.</p>}
                  <div className="pk-m-mischer">
                    <Kanal Icon={Mic} name="Lautstärke" wert={partyPrefs.mikro} max={200} onWert={(v) => onPartyPrefs({ mikro: v })} />
                  </div>
                  <Pegel pegel={sprach.pegel} aktiv={mikroOffen} tor={partyPrefs.tor / 100} torOffen={sprach.torOffen} />
                  {sprach.test && <p className="pk-t-leer">Du hörst dich jetzt selbst. Solange hört dich sonst niemand.</p>}
                  <div className="pk-t-reihe">
                    <span className="pk-m-unterlabel">Man hört dich</span>
                    <div className="pk-t-seg" role="group" aria-label="Wann man dich hört">
                      <button type="button" aria-pressed={!partyPrefs.ptt} onClick={() => onPartyPrefs({ ptt: false })}>Immer</button>
                      <button type="button" aria-pressed={partyPrefs.ptt} onClick={() => onPartyPrefs({ ptt: true })}>Nur mit Taste</button>
                    </div>
                  </div>
                  {partyPrefs.ptt ? (
                    <div className="pk-m-taste">
                      <span>
                        <b>Taste zum Sprechen</b>
                        <small>{lernt ? "Drück jetzt die neue Taste (Esc bricht ab)." : sprach.haelt ? "Gedrückt — man hört dich." : "Halten, solange du sprichst."}</small>
                        {tastenFehler && <small className="pk-t-warn" role="alert">{tastenFehler}</small>}
                      </span>
                      <button type="button" className={`pk-m-kappe${lernt ? " lernt" : ""}${sprach.haelt ? " haelt" : ""}`} onClick={() => { setTastenFehler(""); setLernt((l) => !l); }} title="Andere Taste festlegen">
                        <Keyboard size={15} aria-hidden="true" />
                        <kbd>{lernt ? "…" : partyPrefs.pttTaste.name}</kbd>
                        <span>{lernt ? "abbrechen" : "ändern"}</span>
                      </button>
                    </div>
                  ) : (
                    sprach.an && (
                      <Schalter an={!sprach.stumm} onChange={(an) => onSprachStumm?.(!an)}>
                        {sprach.stumm ? <MicOff size={15} /> : <Mic size={15} />} {sprach.stumm ? "Mikrofon ist stumm" : "Mikrofon ist an"}
                      </Schalter>
                    )
                  )}
                </section>

                {/* (die Stimmen der anderen und „Durchsagen des DJs hören“ stehen seit Runde 80 unter „Ton“, der
                    Stimm-Effekt auf dem Startbildschirm) */}

                {/* Feineinstellungen: zugeklappt, die Vorgaben passen für die meisten */}
                <details className="pk-m-mehr" open={mehrOffen} onToggle={(e) => setMehrOffen(e.currentTarget.open)}>
                  <summary><ChevronRight size={15} aria-hidden="true" /><span>Feineinstellungen</span><small>Rauschsperre, Echo, Rauschen</small></summary>
                  <div className="pk-m-mehr-inhalt">
                    {/* Rauschsperre: derselbe Maßstab wie der Balken oben — die Marke dort wandert mit dem Regler */}
                    <label className="pk-m-kanal pk-m-kanal-frei">
                      <span className="pk-m-kanal-name"><b>Rauschsperre</b></span>
                      <input type="range" min="0" max="90" step="1" value={partyPrefs.tor} style={{ "--fuell": `${(partyPrefs.tor / 90) * 100}%` }} onChange={(e) => onPartyPrefs({ tor: Number(e.target.value) })} />
                      <output>{partyPrefs.tor ? `${partyPrefs.tor} %` : "aus"}</output>
                    </label>
                    <p className="pk-t-leer">Was leiser ist als die Marke am Balken oben, hört niemand. Stell sie zwischen Tastatur und Stimme.</p>
                    <Schalter an={partyPrefs.mikroEcho} onChange={(an) => onPartyPrefs({ mikroEcho: an })} hinweis="Ohne Kopfhörer einschalten. Macht dich aber immer wieder kurz leise.">Echo-Unterdrückung</Schalter>
                    <Schalter an={partyPrefs.mikroAgc} onChange={(an) => onPartyPrefs({ mikroAgc: an })} hinweis="Regelt dich von selbst lauter und leiser.">Automatische Lautstärke</Schalter>
                    <Schalter an={partyPrefs.mikroRausch} onChange={(an) => onPartyPrefs({ mikroRausch: an })} hinweis="Filtert gleichmäßiges Rauschen wie Lüfter.">Rauschunterdrückung</Schalter>
                  </div>
                </details>
              </>
            )}

            {reiter === "bild" && (
              <>
                {/* (Ansicht Ich-Sicht / von hinten und „Mich von vorne ansehen“ seit Runde 80 nicht mehr hier, Nutzer:
                    „komplett entfernen“ — Mausrad, V und C gehen weiter) */}
                <section>
                  <span className="pk-t-label">Steuerung</span>
                  <label className="pk-t-regler">
                    <span>Mausgeschwindigkeit</span>
                    <output>{mausTempo.toFixed(2).replace(".", ",")}×</output>
                    <input type="range" min="0.25" max="3" step="0.05" value={mausTempo} onChange={(e) => onMausTempo(Number(e.target.value))} />
                  </label>
                  {/* Runde 85: Sichtfeld der Kamera (Vorgabe 70°) */}
                  <label className="pk-t-regler" title="Größer zeigt mehr vom Saal an den Rändern, kleiner holt näher heran.">
                    <span>Sichtfeld</span>
                    <output>{partyPrefs.sichtfeld}°{partyPrefs.sichtfeld === 70 ? " (Vorgabe)" : ""}</output>
                    <input type="range" min="60" max="100" step="1" value={partyPrefs.sichtfeld} onChange={(e) => onPartyPrefs({ sichtfeld: Number(e.target.value) })} />
                  </label>
                </section>
                {/* Runde 85: Foto-Modus — Leiste, Chat und Hinweise weg (Taste O) */}
                <section>
                  <span className="pk-t-label">Foto-Modus</span>
                  <Schalter an={foto} onChange={(an) => onFoto?.(an)} hinweis={handy ? "Blendet Knöpfe, Leiste, Chat und Hinweise aus. Tipp auf „Foto-Modus aus“, um sie zurückzuholen." : "Blendet Leiste, Chat und Hinweise aus. Mit O schaltest du ihn auch ein und aus."}>
                    Foto-Modus
                  </Schalter>
                  <Schalter an={partyPrefs.fotoNamen} onChange={(an) => onPartyPrefs({ fotoNamen: an })} hinweis="Sonst sind im Foto-Modus auch die Namensschilder weg.">
                    Namen im Foto-Modus zeigen
                  </Schalter>
                </section>
                <section>
                  <span className="pk-t-label">Licht und Bewegung</span>
                  <Schalter an={partyPrefs.blitz} onChange={(an) => onPartyPrefs({ blitz: an })} hinweis="Keine weißen Blitze bei dir.">Blitzlicht dämpfen</Schalter>
                  <Schalter an={partyPrefs.wackeln} onChange={(an) => onPartyPrefs({ wackeln: an })} >Bildwackeln im Bass</Schalter>
                  <Schalter an={partyPrefs.videoWand} onChange={(an) => onPartyPrefs({ videoWand: an })} hinweis="Unten links an der LED-Wand hinter dem DJ, bei „Dach auf“ und der Abfahrt auf der Leinwand der Bühne. Nicht am Handy und nicht im Sparmodus.">Musikvideo an der LED-Wand</Schalter>
                </section>
              </>
            )}

            {reiter === "aussehen" && (
              <>
              <section>
                <span className="pk-t-label">Umkleide</span>
                <div className="pk-m-blob">
                  <i style={{ background: skinColor(normalizeSkin(ich?.skin, view.du)) }} />
                  <span>
                    <b>{ich?.name || "Gast"}</b>
                    <small>{rausch > 0.05 ? `gerade ${rauschName(rausch)}` : "nüchtern"}</small>
                  </span>
                  <button type="button" className="pk-t-btn pk-t-haupt" onClick={onUmziehen}>
                    <Shirt size={15} /><span>Umziehen</span>
                  </button>
                </div>
                {/* (seit Runde 53 steht alles Anziehbare nur noch in der Umkleide — im Menü wären es dreißig Auswahlfelder) */}
                <p className="pk-t-leer">Blob, Kleidung, Effekte und gespeicherte Outfits findest du in der Umkleide: Du siehst dich dabei von vorn, jede Wahl sitzt sofort.</p>
              </section>
              <AussehenFelder partyPrefs={partyPrefs} onPartyPrefs={onPartyPrefs} admin={!!view.admin} vip={vip} monate={view.vip ? view.vipMonate || 0 : 0} kurz />
              </>
            )}

            {/* (die eigene Aufnahme für die Peitsche stand vom 29.11.2026 bis Runde 80 oben in dieser App — jetzt als Knopf
                in der Karte „Du“ auf dem Startbildschirm) */}
            {reiter === "vip" && <VipReiter vip={!!view.vip} admin={!!view.admin} monate={view.vip ? view.vipMonate || 0 : 0} />}

            {reiter === "events" && darfEvents && (
              <section>
                <span className="pk-t-label">Events für den ganzen Saal</span>
                {/* Runde 46: die großen Ereignisse oben; was nur zu einem laufenden gehört (Ufo bei „Dach auf“, Druckwelle
                    bei der Abfahrt), steht nur da, solange es läuft */}
                <div className="pk-m-events">
                  <button type="button" className="pk-t-btn pk-t-haupt" onClick={() => onEvent?.(abfahrt ? "auftauchen" : "abfahrt")} disabled={!!flugArt && !abfahrt}>
                    <span>{abfahrt ? "Wieder hinauf" : "Abfahrt"}</span>
                    <small>{abfahrt ? "Tanzfläche und Bühne fahren zurück in den Saal" : flugArt ? "Erst wenn die Tanzfläche wieder an ihrem Platz ist" : "Tanzfläche und Bühne fahren hinunter in den Keller"}</small>
                  </button>
                  <button type="button" className="pk-t-btn pk-t-haupt" onClick={() => onEvent?.("achterbahn")} disabled={!!flugArt}>
                    <span>{flugArt === "bahn" ? "Achterbahn unterwegs" : "Achterbahn"}</span>
                    <small>{flugArt && flugArt !== "bahn" ? "Erst wenn die Tanzfläche wieder an ihrem Platz ist" : "Tanzfläche und Bühne fahren als Zug durch die Stadt und kommen durchs Dach zurück"}</small>
                  </button>
                  {flugArt === "oben" && (
                    <div className="pk-m-eventzeile">
                      <span>Zu „Dach auf“</span>
                      <button type="button" className="pk-t-btn" onClick={() => onEvent?.("ufo")}>
                        <span>Ufo</span>
                        <small>Ein Ufo beamt jemanden von der Tanzfläche hoch und setzt ihn später auf der Straße ab</small>
                      </button>
                    </div>
                  )}
                  {abfahrt && (
                    <div className="pk-m-eventzeile">
                      <span>Zur Abfahrt</span>
                      <button type="button" className="pk-t-btn" onClick={() => onEvent?.("druckwelle")}>
                        <span>Druckwelle</span>
                        <small>Der Kern lädt sich auf — eine Wand aus Licht rollt durch die Halle und wirft alle um</small>
                      </button>
                    </div>
                  )}
                  <button type="button" className="pk-t-btn" onClick={() => onEvent?.("kippen")} disabled={!!flugArt}>
                    <span>Kippboden</span>
                    <small>Die Tanzfläche fährt aus dem Boden und kippt eine halbe Minute in alle Richtungen</small>
                  </button>
                  <button type="button" className="pk-t-btn" onClick={() => onEvent?.("gewitter")}>
                    <span>Lichtgewitter</span>
                    <small>Sieben Sekunden schlagen Blitze in die Tanzfläche</small>
                  </button>
                  <button type="button" className="pk-t-btn" onClick={() => onEvent?.("ueberladung")}>
                    <span>Überladung</span>
                    <small>Vier Schläge dunkel, dann zündet alles auf einmal</small>
                  </button>
                  <button type="button" className="pk-t-btn" onClick={() => onEvent?.("flieger")}>
                    <span>Flieger</span>
                    <small>Drei Jets ziehen knapp über das Dach und lassen Rauchfahnen stehen</small>
                  </button>
                  {/* Runde 45 (seit 27.11.2026) */}
                  <button type="button" className="pk-t-btn" onClick={() => onEvent?.("tornado")} disabled={!!flugArt}>
                    <span>Tornado</span>
                    <small>Ein Wirbel über der Tanzfläche hebt alle in einer Spirale hoch und wirft sie woanders ab</small>
                  </button>
                  <button type="button" className="pk-t-btn" onClick={() => onEvent?.("flut")} disabled={!!flugArt}>
                    <span>Flut</span>
                    <small>Durch die Tür schießt Wasser herein — eine Minute lang watet der Saal, Schwimmtiere treiben herein</small>
                  </button>
                  {view.admin && (
                    <button type="button" className="pk-t-btn" onClick={() => onEvent?.("razzia")}>
                      <span>Razzia</span>
                      <small>Blaulicht vor der Tür, Polizei stürmt herein, alle nach vorn — und dann …</small>
                    </button>
                  )}
                </div>
              </section>
            )}

            {reiter === "leute" && (
              <>
                {/* (das Abstimmen über den DJ steht seit Runde 65 in der App „DJ“, ui/DjApp.jsx) */}
                <section>
                  <span className="pk-t-label">Im Partykeller ({view.leute.length}/{view.max})</span>
                  {hinFehler && <p className="pk-t-warn" role="alert">{hinFehler}</p>}
                  <ul className="pk-t-liste pk-m-leute">
                    {view.leute.map((p) => {
                      const wo = ortInfo(p);
                      return (
                      <li key={p.id} className={view.admin && geschenkFuer === p.id ? "pk-gs-offen" : undefined}>
                        <i className="pk-m-punkt" style={{ background: skinColor(normalizeSkin(p.skin, p.id)) }} />
                        <span className="pk-t-titel">
                          <b>{p.name}</b>
                          <small>{[p.id === view.du && "du", p.admin && "Betreiber", p.vip && !p.admin && `VIP ${stufenName(p.vipStufe || 1)}`, p.pass && !p.admin && "Pass", p.id === view.hostId && "Gastgeber", p.id === djId && "DJ", !p.connected && "weg"].filter(Boolean).join(" · ")}</small>
                          {/* Runde 85: wo die Person gerade ist */}
                          {wo.text && <small className="pk-m-ort">{wo.text}</small>}
                        </span>
                        {/* VIP-Stufe nach Monaten (Runde 60) */}
                        {p.vip && !p.admin && <VipAbzeichen stufe={p.vipStufe || 1} gross={18} />}
                        {p.admin && <BetreiberAbzeichen art={abzeichenVon(p)} nurZeichen gross={18} />}
                        {p.id === view.hostId && <Crown size={14} aria-hidden="true" className="pk-m-krone" />}
                        {/* Mikrofon an (die Lautstärke je Person steht unter „Sprachchat“) */}
                        {sprach.ids.has(p.id) && p.connected && <Mic size={14} aria-label={sprach.spricht.has(p.id) ? "spricht gerade" : "Mikrofon an"} className={sprach.spricht.has(p.id) ? "pk-spricht" : "pk-m-mikro"} />}
                        {/* Runde 85: hinlaufen (die Wegsuche der Szene; das Menü geht dabei zu) */}
                        {wo.ziel && (
                          <button type="button" className="pk-t-btn pk-t-schmal pk-m-hin" onClick={() => { const r = onGehe?.(wo.ziel, p.name); setHinFehler(r && !r.ok ? r.hinweis || "Dorthin finde ich keinen Weg." : ""); }} title={`Zu ${p.name} laufen`}>
                            <Footprints size={14} /><span>Hingehen</span>
                          </button>
                        )}
                        {/* diese Person stumm schalten (nur bei einem selbst; gilt auch für ihre Durchsagen als DJ) */}
                        {p.id !== view.du && (
                          <button
                            type="button"
                            className={`pk-t-rund pk-t-klein pk-m-stumm${(sprach.laut[p.id] ?? 1) === 0 ? " an" : ""}`}
                            aria-pressed={(sprach.laut[p.id] ?? 1) === 0}
                            onClick={() => onStimmLaut?.(p.id, (sprach.laut[p.id] ?? 1) === 0 ? 1 : 0)}
                            aria-label={(sprach.laut[p.id] ?? 1) === 0 ? `${p.name} wieder hören` : `${p.name} stumm schalten`}
                            title={(sprach.laut[p.id] ?? 1) === 0 ? "Stumm — du hörst diese Person nicht. Klick: wieder hören" : "Diese Person stumm schalten (nur bei dir)"}
                          >
                            {(sprach.laut[p.id] ?? 1) === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
                          </button>
                        )}
                        {/* Betreiber der Seite: den DJ vom Pult nehmen (auch sich selbst) */}
                        {view.admin && p.id === djId && (
                          <button type="button" className="pk-t-btn pk-t-schmal" onClick={() => onAdmin?.("pult")} title="Das Pult ist danach frei">
                            <UserMinus size={14} /><span>Vom Pult</span>
                          </button>
                        )}
                        {/* Betreiber: Pass für die großen Events geben oder nehmen */}
                        {view.admin && !p.admin && (
                          <button type="button" className={`pk-t-btn pk-t-schmal${p.pass ? " an" : ""}`} aria-pressed={!!p.pass} onClick={() => onAdmin?.("pass", { person: p.id })} title="Mit Pass darf man Abfahrt, Lichtgewitter und Überladung auslösen">
                            <Ticket size={14} /><span>Pass</span>
                          </button>
                        )}
                        {/* Betreiber: ein Geschenk machen, das es sonst nirgends gibt (Runde 69, ui/GeschenkWahl.jsx) */}
                        {view.admin && !p.admin && (
                          <button type="button" className={`pk-t-btn pk-t-schmal${geschenkFuer === p.id ? " an" : ""}`} aria-expanded={geschenkFuer === p.id} onClick={() => setGeschenkFuer((alt) => (alt === p.id ? null : p.id))} title="Ein Stück schenken, das es nirgends zu kaufen gibt">
                            <Gift size={14} /><span>Geschenk</span>
                          </button>
                        )}
                        {/* VIP-Pass, Pass oder Betreiber: Security rufen — zwei Leute tragen die Person auf die Straße (nur im Saal) */}
                        {(vip || view.pass) && p.id !== view.du && !p.admin && p.connected && (
                          <button type="button" className="pk-t-btn pk-t-schmal" onClick={() => onSecurity?.(p.id)} title="Die Security trägt diese Person hinaus und setzt sie auf die Straße (sie kann gleich wieder herein)">
                            <ShieldAlert size={14} /><span>Security</span>
                          </button>
                        )}
                        {(view.host || view.admin) && p.id !== view.du && !p.admin && (
                          <button
                            type="button"
                            className={`pk-t-btn pk-t-schmal${sicher === p.id ? " an" : ""}`}
                            onClick={() => {
                              if (sicher === p.id) {
                                setSicher(null);
                                onKicken(p.id);
                              } else setSicher(p.id);
                            }}
                            title="Hinauswerfen (kommt nicht wieder herein)"
                          >
                            <UserX size={14} /><span>{sicher === p.id ? "Wirklich?" : "Hinauswerfen"}</span>
                          </button>
                        )}
                        {view.admin && !p.admin && geschenkFuer === p.id && <GeschenkWahl person={p} stand={view.geschenkeVon?.[p.id]} onAdmin={onAdmin} />}
                      </li>
                      );
                    })}
                  </ul>
                </section>
                {view.admin && (
                  <section>
                    <span className="pk-t-label">Betreiber</span>
                    <button type="button" className="pk-t-btn" onClick={() => onAdmin?.("kritzel")} title="Wischt alles weg, was an der Wand im Klo steht">
                      <Eraser size={15} /><span>Kritzelwand leeren</span>
                    </button>
                  </section>
                )}
                <section>
                  <span className="pk-t-label">Einladen</span>
                  <div className="pk-t-link">
                    {/* (im Streamer-Modus ohne Code: das Feld ließe sich sonst markieren und zeigte ihn) */}
                    <input className="pk-t-feld" readOnly value={verdeckt ? "Verdeckt (Streamer-Modus)" : link} aria-label="Einladungslink" onFocus={(e) => !verdeckt && e.target.select()} />
                    <button type="button" className="pk-t-btn pk-t-haupt" onClick={onEinladen}>
                      {kopiert ? <Check size={15} /> : <Link2 size={15} />}<span>{kopiert ? "Kopiert" : "Kopieren"}</span>
                    </button>
                  </div>
                  <p className="pk-t-leer">{view.oeffentlich ? "Dieser Partykeller ist öffentlich: Er steht in der Liste, jeder kann dazukommen." : "Dieser Partykeller steht nicht in der Liste: Nur wer den Link hat, kommt hinein."}</p>
                </section>
              </>
            )}
          </main>
    </TabletGeraet>
  );
}
