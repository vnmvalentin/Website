// Keller.jsx — der Partykeller: ein großer Saal mit Tanzfläche, Bar, Sitzecken und DJ-Pult.
//
// Getanzt wird, was man im Tänze-Rad (G) wählt — der Tanz bleibt auch beim Laufen, bis man aufhört. C halten: sich von
// vorne ansehen.
// Bedienung: M (oder Esc) öffnet das Menü als Tablet (ui/KellerMenue.jsx) — Ton, Bild, Blob, Leute; die eigene Figur
// hält dabei ein Tablet in der Hand. Das Mausrad fährt die Kamera aus der Ich-Sicht heraus hinter die Figur. An der
// Bar schenkt ein Barkeeper aus (ui/BarKarte.jsx): Man bekommt ein Glas in die Hand und trinkt es mit Q in Schlucken
// (rausch.js, bar.js). Auf den Sofas sitzt man, isst Chips und schläft sehr betrunken ein. Leuchtstäbe (staebe.js)
// nimmt man mit L oder im Menü unter „Blob“ in die Hände.
//
// /partykeller öffnet einen neuen Saal (die Adresse wird gleich zu /partykeller/CODE — das ist der Einladungslink),
// /partykeller/CODE tritt bei. Wer kommt, steht als Blob am Eingang und läuft herum. Am Pult meldet sich eine Person
// als DJ an, startet YouTube-Videos und stellt Licht und Nebel ein (ui/PartyPult.jsx); die Musik läuft in einem kleinen
// Fenster (ui/PartyMusik.jsx). Der Server entscheidet alles (Backend/partykeller/keller.js); die Szene
// (scene/saalSzene.js) zeigt nur. Der Blob ist derselbe wie im Spieleabend.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { io } from "socket.io-client";
import { Check, Crown, Link2, Loader2, Megaphone, Menu, Mic, Music, Users } from "lucide-react";
import SEO from "../../components/SEO";
import { INFO_PFAD, spielJsonLd } from "../Website/partykellerInfoTexte.js";
import StartSchirm from "./ui/StartSchirm.jsx";
import { KELLER_SEO } from "./seo.js";
import { isLowGfx } from "../../utils/lowGfx.js";
import { meldeFehler } from "../../utils/fehlerMelder.js";
import { createSaalSzene } from "./scene/saalSzene.js";
import { cleanName, getToken, ladeMausTempo, loadPrefs, savePrefs, speichereMausTempo } from "../Spieleabend/prefs.js";
import { merkeAussehen } from "./prefs.js";
import Umkleide from "../Spieleabend/ui/Umkleide.jsx";
import TanzRad from "./ui/TanzRad.jsx";
import StimmRad from "./ui/StimmRad.jsx";
import { effekt } from "./stimmEffekt.js";
import LukasMesser from "./ui/LukasMesser.jsx";
import BarKarte from "./ui/BarKarte.jsx";
import BudenKarte from "./ui/BudenKarte.jsx";
import { SPEISEN } from "./festwiese.js";
import SchichtBon, { SchichtAbrechnung, SchichtKarte } from "./ui/SchichtBon.jsx";
import { gastVon } from "./mixen.js";
import { REZEPTE, SCHICHT } from "./schicht.js";
import { flugJetzt } from "./flug.js";
import { BAHN, bahnZeiten } from "./achterbahn.js";
import { KAMERAS } from "./kamera.js";
import FotoStreifen from "./ui/FotoStreifen.jsx";
import KritzelWand from "./ui/KritzelWand.jsx";
import PartyUmkleide from "./ui/PartyUmkleide.jsx";
import GeschenkKarte from "./ui/GeschenkKarte.jsx";
import LadenHaus from "./ui/LadenHaus.jsx";
import CasinoPanel, { CasinoJetons } from "./ui/CasinoPanel.jsx";
import { imCasino } from "./casino.js";
import { GETRAENKE, SITZE } from "./bar.js";
import { MARSH_SPRUCH, aufgabeText } from "./dachSpiele.js";
import { DING, DING_BENUTZBAR, EFFEKT_FARBEN, MASKE, NUR_ADMIN, TEILE, betreiberArt, nichtWaehlbar, nurAndenken, nurBesessen, nurGeschenkt, ohneVip, teileFuerSchild } from "./teile.js";
import { useLadenBesitz } from "../../utils/ladenBesitz.js";
import { ladeToene, sauberToene, speichereToene, tonKarte } from "./toene.js";
import { KNOEPFE } from "./scene/technik.js";
import { STREAM_PFAD, ladeDropzeit, ladePartyPrefs, ladePultLook, ladeShow, ladeTakte, merkeDropzeit, merkeShow, merkeTakt, merkeVerdeckt, speicherePartyPrefs, verdeckterCode } from "./prefs.js";
import { fuegeAn, grundstellung, liedStelle, schrittAus } from "./lichtshow.js";
import { createTipper } from "./takt.js";
import KellerMenue from "./ui/KellerMenue.jsx";
import { rauschJetzt, rauschName } from "./rausch.js";
import { STAEBE } from "./staebe.js";
import { TANZ_TEMPI, TANZ_TEMPO_NAMEN, tanzTempo } from "./tanzen.js";
import { partykellerKonto } from "./konto.js";
import { setzeKronkorken } from "../../utils/konto.js";
import { eigeneStimme } from "./stimme.js";

// Sprachchat: zuletzt von Hand eingeschaltet? Dann beim Betreten wieder an (localStorage, nur in diesem Browser)
const SPRACH_AUTO = "partykeller.sprachAuto";
// Blob-Sachen (Hut, Outfit, Accessoire aus Worldflip/Laden) trägt man im Partykeller erst, wenn man sie hier in der
// Umkleide selbst wählt — vorher kommt man ohne (Nutzer 29.11.2026: „Leute komplett ohne Sachen von den Blobsachen
// joinen“). Der Blob der anderen Spiele bleibt dabei, wie er ist.
const BLOB_SACHEN = "partykeller.blobSachen";
function kellerSkin(skin) {
  let mit = false;
  try {
    mit = localStorage.getItem(BLOB_SACHEN) === "1";
  } catch { /* ohne Speicher: ohne Sachen */ }
  return mit || !skin ? skin : { ...skin, h: 0, o: 0, a: 0 };
}
import PartyMusik from "./ui/PartyMusik.jsx";
import PartyPult from "./ui/PartyPult.jsx";
import ArmAnzeige from "./ui/ArmAnzeige.jsx";
import Sprechfeld from "./ui/Sprechfeld.jsx";
import KaraokeBild from "./ui/KaraokeBild.jsx";
import KaraokeWahl from "./ui/KaraokeWahl.jsx";
import { ZWEI, vertauscht, zweiFuer } from "./zuzweit.js";
import { SPRUECHE, SPRUECHE_GEFESSELT } from "./aussen.js";
import { ETAGEN, KABINEN, vipRaumBei } from "./ebenen.js";
import { nurTreue } from "./treue.js";
import VipAbzeichen from "./ui/VipAbzeichen.jsx";
import BetreiberAbzeichen from "./ui/BetreiberAbzeichen.jsx";
import { RAZZIA_T, SECURITY_T } from "./einsatz.js";
import AufzugWahl from "./ui/AufzugWahl.jsx";
import TaxiWahl from "./ui/TaxiWahl.jsx";
import VersteckTafel from "./ui/VersteckTafel.jsx";
import VersteckHud from "./ui/VersteckHud.jsx";
import { VERSTECK, dabei as versteckDabei, laeuft as versteckLaeuft, rolle as versteckRolle } from "./verstecken.js";
import { createSprachchat, mikroGeraete } from "./sprachchat.js";
import { filterFuer, pegelAusAnzeige, sendet } from "./sprach.js";
import MikroKnopf from "./ui/MikroKnopf.jsx";
import Hotbar from "./ui/Hotbar.jsx";
import { erwaehnt, hinweisDauer, kommenGehen, merkeHinweis } from "./hilfe.js";
import "./ui/orientierung.css";
import * as sound from "../Spieleabend/sound.js";
import * as geisterKlang from "./geisterKlang.js";
import { normalizeSkin, skinColor } from "../Worldflip/skins.js";

const istTouch = () => typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
/** Farbe des Namensschilds (Effekt, Runde 53) aus den Sachen einer Person (teileFuerSchild): Farbwert, "regenbogen" oder null */
const namensFarbe = (teile) => EFFEKT_FARBEN.namensfarbe[(teile?.namensfarbe || 0) - 1] || null;
/** Die eigenen Sachen mit dem Stück, das man gerade anprobiert ({ platz, nr } oder null; Runde 56). */
const mitProbe = (satz, probe) => (probe ? { ...satz, [probe.platz]: probe.nr } : satz);

const CHAT_MAX = 30; // so viele Sätze merkt sich der Verlauf
const CHAT_ZEIGT_MS = 14000; // so lange steht ein neuer Satz von selbst unten links

export default function Keller() {
  const { code: rawCode } = useParams();
  // (Streamer-Modus: /partykeller/stream steht für den Saal, dessen Code dieser Tab sich gemerkt hat — prefs.js)
  const code = rawCode === STREAM_PFAD ? verdeckterCode() : rawCode ? String(rawCode).toUpperCase() : null;
  const navigate = useNavigate();

  const [view, setView] = useState(null);
  const [status, setStatus] = useState("verbinde"); // verbinde | da | getrennt | fehlt | voll | raus | fehler
  // Startbildschirm (Runde 66, ui/StartSchirm.jsx): Die Szene lädt dahinter und meldet, wie weit sie ist (onAufbau). Die
  // Tür geht erst auf, wenn man im Saal ist UND alles geladen ist — vorher sah man beim Neuladen kurz halb fertige Bilder.
  // tuer: zu (Startbildschirm deckt alles) | geht (blendet aus) | offen
  const [laden, setLaden] = useState({ anteil: 0, schritt: "licht", fertig: false });
  const [tuer, setTuer] = useState("zu");
  const [startName, setStartName] = useState(() => loadPrefs().name);
  const [fehler, setFehler] = useState("");
  const [hinweise, setHinweise] = useState([]);
  const [party, setParty] = useState(null);
  const [pultOffen, setPultOffen] = useState(false);
  const [menueOffen, setMenueOffen] = useState(false);
  const [radOffen, setRadOffen] = useState(false); // Tänze-Rad
  const [stimmRadOffen, setStimmRadOffen] = useState(false); // Stimm-Rad (Taste J, Runde 86)
  // Der eigene Tanz. Der Server meldet ihn nur den anderen (pk:geste); im Saalstand steht er erst beim nächsten vollen
  // Stand. Ohne diese Merkstelle hielt das Rad einen für „tanzt nicht“ und sperrte „Aufhören“ (Nutzer 24.11.2026).
  const [meinTanz, setMeinTanz] = useState(null);
  // wie schnell man tanzt (½× … 2×) — im Browser gemerkt, gilt für jeden Tanz, bis man es ändert
  const [meinTempo, setMeinTempo] = useState(() => {
    try {
      return tanzTempo(localStorage.getItem("partykeller.tanztempo"));
    } catch {
      return 1;
    }
  });
  const [barOffen, setBarOffen] = useState(false); // Karte an der Bar
  const [budeOffen, setBudeOffen] = useState(false); // Karte an einer Bude der Festwiese (Runde 84): "zuckerwatte" | "crepe" | false
  // Barkeeper-Schicht (Runde 78, schicht.js): Stand vom Server (wer hinter der Bar steht, Zettel, Stammgäste), ob die
  // Karte am Tresen offen ist, die Abrechnung nach Feierabend und der eigene offene Zettel (wartet auf sein Getränk)
  const [schicht, setSchicht] = useState(null);
  const schichtRef = useRef(null);
  const [tresenOffen, setTresenOffen] = useState(false); // (seit Runde 82: die Karte am Tresen — weiter mixen oder Feierabend)
  const [abrechnung, setAbrechnung] = useState(null);
  const [mixStand, setMixStand] = useState(null); // was im Glas an der Mixstation ist (Runde 82, die Szene meldet es)
  const [schichtErgebnis, setSchichtErgebnis] = useState(null); // Bewertung des letzten Servierens (im Bon)
  const ergebnisUhr = useRef(null);
  const [fotoStand, setFotoStand] = useState(null); // Fotobox läuft: { zaehler, nr, blitz }
  const [fotoBild, setFotoBild] = useState(null); // der fertige Streifen (Daten-Adresse)
  const [kritzel, setKritzel] = useState([]); // Kritzelwand im Klo: alle Striche
  const [kritzelOffen, setKritzelOffen] = useState(false);
  const [ladenOffen, setLadenOffen] = useState(false); // Laden vor dem Club (Runde 53)
  // Casino (Runde 59): welches Spiel offen ist, der eigene Stand vom Server (Jetons, Tiere, Runden, Blackjack), ob man
  // gerade im Casino steht (dann zeigt oben rechts die Jeton-Anzeige)
  const [casinoOffen, setCasinoOffen] = useState(null);
  const [casino, setCasino] = useState(null);
  const [imCasinoJetzt, setImCasinoJetzt] = useState(false);
  const imCasinoRef = useRef(false);
  const [kleiderOffen, setKleiderOffen] = useState(false); // Umkleide im Saal: Leiste mit Leuchtstäben und Party-Sachen
  const [umkleideStart, setUmkleideStart] = useState(null); // { platz, nr }: aus dem Laden „Anprobieren“ — in der Umkleide gleich gewählt (Runde 56)
  const [meinGlas, setMeinGlas] = useState(null); // { art, rest }: das Glas in der eigenen Hand
  const [schlaf, setSchlaf] = useState(false);
  const [hockey, setHockey] = useState(null); // Airhockey: { tore, phase, sieger, namen } (nur bei Änderung) // man schläft auf dem Sofa seinen Rausch aus
  const [umkleide, setUmkleide] = useState(null); // Entwurf { name, skin } während des Umziehens
  const [gesperrt, setGesperrt] = useState(false);
  const [fadenZiel, setFadenZiel] = useState(null);
  // Runde 22: Gesten zu zweit, Sprechblasen, Armdrücken, Kater-Brille
  const [frage, setFrage] = useState(null); // jemand fragt einen: { von, art, bis }
  const [zweiZiel, setZweiZiel] = useState(null); // am Handy: Person, für die gerade die drei Gesten zur Wahl stehen
  const [blasen, setBlasen] = useState({}); // Sprechblasen: { [id]: { text, nr } }
  // Chat-Verlauf: die letzten Sätze aller im Saal. [{ nr, id, text, t }] — frische stehen von selbst da, alle beim Tippen
  const [chat, setChat] = useState([]);
  const [, setChatTakt] = useState(0); // stößt das Bild an, wenn ein Satz zu alt geworden ist
  const chatNr = useRef(0);
  // Runde 85: die letzten Hinweise zum Nachlesen (App „Hilfe“), was der Tab-Titel meldet, solange der Tab verborgen ist
  // (Erwähnung im Chat, DJ dran), Foto-Modus (Taste O) samt Marke oben, zuletzt bestellt („Nochmal“ an der Bar), was
  // man gerade isst (Symbol in der Leiste)
  const [hinweisVerlauf, setHinweisVerlauf] = useState([]);
  const [tabMeldung, setTabMeldung] = useState(null);
  const [foto, setFoto] = useState(false);
  const [fotoMarke, setFotoMarke] = useState(true);
  const fotoUhr = useRef(0);
  const [letztesGetraenk, setLetztesGetraenk] = useState(null);
  const [meineSpeise, setMeineSpeise] = useState(null);
  const [sterneFlug, setSterneFlug] = useState(null); // eben vergebene Sterne über dem DJ: { nr, wert, dj }
  const [geschenkKarte, setGeschenkKarte] = useState(null); // eben vom Betreiber geschenkt (Runde 69): { nr, stueck, grund, dauerhaft, von } — seit Runde 75 ein Fenster, das man schließt
  // Sachen fürs Namensschild (Runde 74, teile.js teileFuerSchild): der anderen aus pk:status seit dem letzten vollen
  // Saalstand (id → teile), die eigenen aus dem Satz, den man zuletzt geschickt hat
  const [teileNeu, setTeileNeu] = useState({});
  const [meineTeile, setMeineTeile] = useState(null);
  // Lichtshow des DJs (Runde 48, lichtshow.js): laufende Aufnahme ({ nr, id, n } — die Schritte stehen in aufnahmeRef)
  const [aufnahme, setAufnahme] = useState(null);
  const aufnahmeRef = useRef(null);
  const [, setShowRev] = useState(0); // (nach Merken/Löschen neu zeichnen: die Shows liegen im Browser-Speicher)
  const showGesendet = useRef(new Set()); // für welche Lieder (Nummer) die gemerkte Show schon zum Server ging
  // eigene Stimmen beim Abstimmen über den DJ (Runde 47): für welches Lied (Nummer) bzw. welchen DJ (ID)
  const [meineStimmen, setMeineStimmen] = useState({ skip: null, kick: null });
  const sterneNr = useRef(0);
  const [sagOffen, setSagOffen] = useState(false); // Eingabefeld für die eigene Sprechblase
  const [arm, setArm] = useState(null); // Armdrücken: Stand vom Server ({ sp, ph, st, los, sg })
  const [kater, setKater] = useState(false); // ab Stufe 5: Namen verschwimmen und sind vertauscht
  // Runde 23: draußen
  const [aussenLaut, setAussenLaut] = useState(1); // so laut ist die Musik dort, wo man steht (draußen leiser)
  const [steherSpruch, setSteherSpruch] = useState(null); // was der Türsteher gerade sagt
  const imRotenZimmer = useRef(false); // steht man gerade im roten Zimmer der VIP-Lounge (für den Hinweis im Streamer-Modus)
  const [npcSpruch, setNpcSpruch] = useState({}); // Geheimnisse: was Barkeeper und Dönermann gerade sagen { bar, doener }
  const [meinDoener, setMeinDoener] = useState(0); // Bisse, die vom Döner in der Hand übrig sind
  const [meinMarsh, setMeinMarsh] = useState(false); // Marshmallow am Spieß (Dach, Runde 55)
  const [teleskop, setTeleskop] = useState(false); // schaut gerade durchs Teleskop auf dem Dach (Runde 55)
  const [sprachAn, setSprachAn] = useState(false); // Sprachchat läuft (nie gemerkt: jedes Mal neu einschalten)
  const [sprachStumm, setSprachStumm] = useState(false); // eigenes Mikrofon stumm, man hört weiter zu
  const [pttHaelt, setPttHaelt] = useState(false); // Push-to-talk: die Taste (oder der Knopf am Handy) ist gedrückt
  const [mikroTest, setMikroTest] = useState(false); // Selbsttest: man hört sich selbst, sonst niemand
  // VIP-Pass (sagt der Server des Partykellers; der Betreiber der Seite hat alles ohne Pass)
  const binVip = !!(view?.vip || view?.admin);
  // Monate mit VIP-Pass (Runde 60: Stufe am Namensschild, Treue-Stücke — treue.js); nur man selbst bekommt die Zahl
  const vipMonate = view?.vipMonate || 0;
  const binVipRef = useRef(binVip);
  binVipRef.current = binVip;
  // Partykeller-Sachen aus dem Laden (Kronkorken): Set der Artikel-IDs, frisch nach jedem Kauf und beim Zurückkommen
  const ladenBesitz = useLadenBesitz("partykeller");
  const sprachAnRef = useRef(false);
  sprachAnRef.current = sprachAn;
  const mikroTestRef = useRef(false);
  // ob gerade ein Fenster offen ist — für die Szene, falls sie erst NACH dem Fenster entsteht (siehe unten bei setPause)
  const fensterRef = useRef(false);
  const [spricht, setSpricht] = useState(() => new Set()); // wer gerade spricht (auch man selbst)
  const [stimmLaut, setStimmLaut] = useState({}); // eigene Lautstärke je Person: { [id]: 0…2 }
  const sprachRef = useRef(null);
  // wer sein Mikrofon an hat: eigener Stand (aus dem Saalstand und aus pk:sprachAn). NICHT in den Saalstand flicken —
  // ein geflickter alter Saalstand ginge noch einmal in die Szene und nähme dort Döner, Glas und Co. wieder weg.
  const [sprachIds, setSprachIds] = useState(() => new Set());
  // Durchsage des DJs: wer sie gerade macht (ID oder null), wer nur zuhört (ohne Mikrofon), ob man selbst nur zuhört,
  // und ob man als DJ gerade die Taste hält
  const [durchsageId, setDurchsageId] = useState(null);
  const [hoerIds, setHoerIds] = useState(() => new Set());
  const [hoertNur, setHoertNur] = useState(false);
  const [sagt, setSagt] = useState(false);
  const hoertNurRef = useRef(false);
  hoertNurRef.current = hoertNur;
  const sprachIdsRef = useRef(sprachIds);
  sprachIdsRef.current = sprachIds;
  const [kabinen, setKabinen] = useState([]); // Karaoke: je Kabine das laufende Lied oder null (vom Server)
  const kabinenRef = useRef(kabinen);
  kabinenRef.current = kabinen;
  // die Tafel in der Lobby des Untergeschosses zeigt, was in welcher Kabine läuft
  useEffect(() => szeneRef.current?.kabinenTafel(kabinen), [kabinen]);
  const [meineKabine, setMeineKabine] = useState(-1); // Kabine, in der man steht (−1 = keine)
  const [karaokeOffen, setKaraokeOffen] = useState(null); // Lied-Auswahl am Bildschirm der Kabine: deren Nummer
  const karaokeLauf = useRef(null);
  const [aufzugOffen, setAufzugOffen] = useState(null); // Tafel im Aufzug: die Etage, auf der man gerade steht
  const [schiessHud, setSchiessHud] = useState(null); // Schießbude (Runde 59): { punkte, schuss, max, treffer, rest } während der eigenen Runde
  const [bulleHud, setBulleHud] = useState(null); // mechanischer Bulle: { g, sek }, solange man selbst oben sitzt
  // Spaßraum (Runde 38): Darts — an welcher Scheibe man zielt und die eigene Runde; Kicker — Spielstand (bei Änderung)
  const [darts, setDarts] = useState(null); // { nr, pfeile: [{ p, feld }], summe }
  const [kicker, setKicker] = useState(null); // { t, ph, sg, bot, sp, n }
  const [billard, setBillard] = useState(null); // Billard im Anbau (Runde 59): Stand vom Server (billard.js sicht)
  const [billardHud, setBillardHud] = useState(null); // { kraft (0 … 1 oder null), meinZug }
  const [flipperHud, setFlipperHud] = useState(null); // eigenes Flipper-Spiel: { punkte, nr, ende, kraft, mal, imLauf }
  const kickerKey = useRef("");
  const [taxiOffen, setTaxiOffen] = useState(false); // Taxi vor dem Club: Wahl eines anderen Partykellers
  const [tafelOffen, setTafelOffen] = useState(false); // Tafel fürs Verstecken im Dunkeln (Runde 59)
  const [pfiffAb, setPfiffAb] = useState(0); // ab wann man beim Verstecken wieder pfeifen darf (Serverzeit)
  const [taxiListe, setTaxiListe] = useState(null); // offene Partykeller dafür (null = wird geholt)
  // (der Schalter „Mich von vorne ansehen“ im Menü ist seit Runde 80 weg — von vorn nur noch, solange C gehalten wird)
  const [siehtVorn, setSiehtVorn] = useState(false); // die Kamera schaut gerade von vorn (Taste C)
  const [meineGeister, setMeineGeister] = useState(null); // die eigene Fahrt in der Geisterbahn { ein, bis } (Serverzeit, Runde 71)
  const [kopiert, setKopiert] = useState(false);
  const [ohne3d, setOhne3d] = useState(false);
  const [mausTempo, setMausTempo] = useState(ladeMausTempo);
  const [partyPrefs, setPartyPrefs] = useState(ladePartyPrefs);
  const streamerRef = useRef(false); // Streamer-Modus, lesbar aus Rückrufen der Szene
  streamerRef.current = !!partyPrefs.streamer;
  // Musikvideo an der LED-Wand: die Ebene hinter dem Spielbild, in der die YouTube-Player liegen, und die Funktion,
  // die sie jedes Bild auf das Feld an der Wand legt (ui/PartyMusik.jsx; gerufen aus der Bildschleife der Szene)
  const [wandEl, setWandEl] = useState(null);
  const wandLauf = useRef(null);
  const wandMoeglich = useRef(null);
  if (wandMoeglich.current === null) wandMoeglich.current = !isLowGfx() && !istTouch();
  const [tonAus, setTonAus] = useState(sound.isMuted);
  const [ansicht, setAnsicht] = useState(() => {
    try {
      return localStorage.getItem("partykeller.ansicht") === "folge" ? "folge" : "ich";
    } catch {
      return "ich";
    }
  });
  useEffect(() => sound.abonniere(() => setTonAus(sound.isMuted())), []);

  const socketRef = useRef(null);
  const szeneRef = useRef(null);
  const canvasRef = useRef(null);
  const tagRefs = useRef(new Map());
  const codeRef = useRef(code);
  const viewRef = useRef(null);
  // eigene Aufnahmen der anderen für die Peitsche (VIP): id → data:-Adresse (pk:stimme)
  const stimmenRef = useRef(new Map());
  const [nimmtAuf, setNimmtAuf] = useState(false); // eigene Aufnahme läuft (Menü → VIP): Musik stumm
  const partyRef = useRef(null);
  const tokenRef = useRef(null);
  const zeitVersatz = useRef(0);
  const tonVersatz = useRef(0); // so weit liegt das, was man hört, vor der Sollstelle (ms; misst ui/PartyMusik.jsx)
  const tipper = useRef(null);
  const glasAusStand = useRef(null); // Saal, für den das eigene Glas schon aus dem Saalstand gelesen wurde
  const taktGeholt = useRef(0); // Nummer des Lieds, für das der gemerkte Takt schon eingestellt wurde
  const tempoZuBeginn = useRef(0); // Tempo, mit dem dieses Lied begann (ändert der DJ es, wird es für das Lied gemerkt)
  const [dauer, setDauer] = useState(null); // { nr, sek }: Länge des laufenden Lieds (weiß nur der Player)
  const [meinRausch, setMeinRausch] = useState(null); // { stufe, seit }: eigener Rausch (Serverzeit)
  // Favoriten und Tempo je Lied liegen am Konto, wenn man angemeldet ist (konto.js). Kommt von dort ein Stand herein
  // (anderes Gerät, erste Anmeldung), zählt die Nummer hoch und das Tablet liest seine Listen neu.
  const [sammlungNr, setSammlungNr] = useState(0);
  // Stand vom Konto übernommen: die Musiksammlung neu lesen — und das Aussehen (Name, Blob, Leuchtstäbe, Party-Sachen),
  // das seit 26.11.2026 mit am Konto hängt: neu laden und dem Saal melden
  partykellerKonto.useAnbindung(() => {
    setSammlungNr((n) => n + 1);
    // (was man an seinem Ort genommen oder gewonnen hat — Kippe, Peitsche, Handschellen, Kuscheltier — wird nie
    // gemerkt, bleibt aber in der Hand)
    setPartyPrefs((alt) => {
      const neu = ladePartyPrefs();
      const mitDing = nichtWaehlbar(alt.teile.ding) ? { ...neu, teile: { ...neu.teile, ding: alt.teile.ding }, stab: 0 } : neu;
      // (die Ledermaske vom Haken im roten Zimmer bleibt ebenso auf dem Kopf)
      const mitMaske = alt.teile.kopf === MASKE ? { ...mitDing, teile: { ...mitDing.teile, kopf: MASKE } } : mitDing;
      // (und das Tier vom Preisschalter im Casino auf der Schulter — Runde 59, nur für den Abend)
      return alt.teile.schulter ? { ...mitMaske, teile: { ...mitMaske.teile, schulter: alt.teile.schulter } } : mitMaske;
    });
    const p = loadPrefs();
    socketRef.current?.emit("pk:profil", { name: p.name, skin: kellerSkin(p.skin) });
  });
  const ansichtRef = useRef(ansicht);
  if (!tipper.current) tipper.current = createTipper();
  if (!tokenRef.current) tokenRef.current = getToken();
  partyRef.current = party;
  ansichtRef.current = ansicht;

  /** Einen Klang dort abspielen, wo eine Person steht (leiser mit dem Abstand, von der richtigen Seite). */
  const klang = useCallback((id, fn) => {
    const o = szeneRef.current?.klangVon(id) || { laut: 1, pan: 0 };
    if (o.laut <= 0) return; // hinter dem Boden zum Untergeschoss oder der Wand einer Karaoke-Kabine: nichts
    sound.richtung(o.pan);
    fn(o.laut);
  }, []);
  const hinweis = useCallback((text) => {
    const id = Math.random().toString(36).slice(2);
    setHinweise((h) => [...h.slice(-2), { id, text }]);
    setHinweisVerlauf((l) => merkeHinweis(l, text));
    // (Runde 85: lange Hinweise stehen länger, bis 9 s — vorher alle 3,6 s; hilfe.js hinweisDauer)
    setTimeout(() => setHinweise((h) => h.filter((x) => x.id !== id)), hinweisDauer(text));
  }, []);

  // ── Verbindung ─────────────────────────────────────────────────────────────────────────
  // navigate ändert sich bei jedem Adresswechsel — über eine Ref, sonst baute der Socket-Effekt nach dem Öffnen des
  // Saals (Adresse wird /partykeller/CODE) die Verbindung neu auf und verließe dabei den eigenen Saal.
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const betreten = useCallback(() => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    const p = loadPrefs();
    const daten = { name: p.name, token: tokenRef.current, skin: kellerSkin(p.skin) };
    const c = codeRef.current;
    if (c) {
      socket.emit("pk:beitreten", { ...daten, code: c }, (res) => {
        if (res?.ok) setStatus("da");
        else if (res?.fehlt) setStatus("fehlt");
        else if (res?.voll) setStatus("voll");
        else if (res?.raus) setStatus("raus");
        else {
          setFehler(res?.error || "Beitreten hat nicht geklappt.");
          setStatus("fehler");
        }
      });
    } else setStatus("start"); // ohne Code: die Liste der offenen Partykeller zeigen (und „Eigenen öffnen“)
  }, []);
  /** Eigenen Partykeller öffnen; oeffentlich = er steht in der Liste und jeder kann dazukommen. */
  const oeffnen = useCallback((oeffentlich) => {
    const p = loadPrefs();
    socketRef.current?.emit("pk:erstellen", { name: p.name, token: tokenRef.current, skin: kellerSkin(p.skin), oeffentlich }, (res) => {
      if (!res?.ok) {
        setFehler(res?.error || "Der Partykeller konnte nicht geöffnet werden.");
        setStatus("fehler");
        return;
      }
      codeRef.current = res.code;
      setStatus("da");
      // (im Streamer-Modus erscheint der neue Code gar nicht erst in der Adresszeile)
      if (streamerRef.current) merkeVerdeckt(res.code);
      navigateRef.current(`/partykeller/${streamerRef.current ? STREAM_PFAD : res.code}`, { replace: true });
    });
  }, []);
  // Tür: auf, sobald man im Saal ist und der Club fertig geladen hat; zu bei Startliste, Fehler, Hinauswurf. Eine kurze
  // Trennung (getrennt) lässt sie offen. Sicherung: Kommt „fertig“ nie (alter Browser), gilt der Club nach 25 s als fertig.
  useEffect(() => {
    if (status === "getrennt") return undefined;
    if (status !== "da") {
      setTuer("zu");
      return undefined;
    }
    if (!laden.fertig) return undefined;
    setTuer((t) => (t === "offen" ? t : "geht"));
    const t = setTimeout(() => setTuer("offen"), 450);
    return () => clearTimeout(t);
  }, [status, laden.fertig]);
  useEffect(() => {
    const t = setTimeout(() => setLaden((l) => (l.fertig ? l : { anteil: 1, schritt: "teile", fertig: true })), 25000);
    return () => clearTimeout(t);
  }, []);
  /** Name auf der Gästeliste (Startbildschirm, noch in keinem Saal): nur merken — der Saal bekommt ihn beim Betreten. */
  const startNameAendern = (roh) => {
    const alt = loadPrefs();
    const name = cleanName(roh);
    if (!name || name === alt.name) return;
    savePrefs({ name, skin: alt.skin });
    merkeAussehen();
    setStartName(name);
  };
  // Startseite: offene Partykeller alle paar Sekunden neu holen
  const [lobbys, setLobbys] = useState(null);
  useEffect(() => {
    if (status !== "start") return undefined;
    const holen = () => socketRef.current?.emit("pk:liste", {}, (res) => res?.ok && setLobbys(res.liste));
    holen();
    const i = setInterval(holen, 4000);
    return () => clearInterval(i);
  }, [status]);

  useEffect(() => {
    const socket = io("/", { path: "/socket.io", transports: ["websocket", "polling"], reconnection: true, reconnectionDelay: 1000 });
    socketRef.current = socket;
    socket.on("connect", betreten);
    socket.on("disconnect", () => {
      sprachRef.current?.trennAlle(); // ohne Server keine Gespräche; nach dem Wiederkommen meldet sich der Sprachchat neu an
      setStatus((s) => (s === "da" ? "getrennt" : s));
    });
    // Sprachchat: jemand schaltet sein Mikrofon an oder aus; zwei Browser verabreden ihre Verbindung
    socket.on("pk:sprachAn", (d) => {
      if (!d) return;
      setSprachIds((alt) => {
        const neu = new Set(alt);
        if (d.an) neu.add(d.id);
        else neu.delete(d.id);
        return neu;
      });
      setHoerIds((alt) => {
        const neu = new Set(alt);
        if (d.hoert) neu.add(d.id);
        else neu.delete(d.id);
        return neu;
      });
    });
    socket.on("pk:durchsage", (d) => setDurchsageId(Number.isInteger(d?.id) ? d.id : null));
    socket.on("pk:signal", (d) => d && sprachRef.current?.signal(d.von, d.daten));
    socket.on("pk:keller", (v) => {
      if (typeof v?.serverNow === "number") zeitVersatz.current = v.serverNow - Date.now();
      // Runde 85: wer kam, wer ging — als graue Zeile im Chat (nicht beim ersten Saalstand, nicht nach einem Saalwechsel)
      const vorher = viewRef.current;
      if (vorher && v && vorher.code === v.code && vorher.du === v.du && Array.isArray(vorher.leute) && Array.isArray(v.leute)) {
        const { da, weg } = kommenGehen(new Map(vorher.leute.map((p) => [p.id, p.name])), new Map(v.leute.map((p) => [p.id, p.name])), v.du);
        cb.current.chatSystem?.(da, weg);
      }
      viewRef.current = v;
      setView(v);
      // (ein voller Saalstand trägt die Sachen aller — was pk:status bis hierher brachte, ist darin)
      setTeileNeu((a) => (Object.keys(a).length ? {} : a));
      // Casino (Runde 59): Stand an die Halle und ans Fenster; die Ziffern der Schilder im Club hängen am Saal
      if (v?.casino) {
        setCasino((alt) => ({ ...(alt || {}), ...v.casino, runden: { ...(alt?.runden || {}), ...Object.fromEntries(Object.entries(v.casino.runden || {}).filter(([, r]) => r)) } }));
        szeneRef.current?.casino?.setStand(v.casino);
      }
      szeneRef.current?.casino?.setCode(v?.code || null);
      if (v?.arm) setArm(v.arm);
      if (Array.isArray(v?.kabinen)) setKabinen(v.kabinen);
      if (Array.isArray(v?.leute)) setSprachIds(new Set(v.leute.filter((p) => p.sprach).map((p) => p.id)));
      if (Array.isArray(v?.leute)) setHoerIds(new Set(v.leute.filter((p) => p.hoert).map((p) => p.id)));
      setDurchsageId(Number.isInteger(v?.durchsage) ? v.durchsage : null);
      setMeinDoener(v?.leute.find((p) => p.id === v.du)?.doener || 0);
      setMeineSpeise(v?.leute.find((p) => p.id === v.du)?.speise || null);
      if (v && "schicht" in v) cb.current.schichtNeu?.(v.schicht); // (Barkeeper-Schicht: es gilt der neuere Stand)
      setStatus("da");
      // die Kritzelwand steht im Saalstand; einzelne neue Striche kommen danach direkt (pk:kritzel)
      if (Array.isArray(v?.kritzel)) setKritzel((alt) => (alt.length === v.kritzel.length && JSON.stringify(alt[alt.length - 1]) === JSON.stringify(v.kritzel[v.kritzel.length - 1]) ? alt : v.kritzel));
    });
    socket.on("pk:kritzel", (d) => d?.strich && setKritzel((alt) => [...alt, d.strich].slice(-160)));
    socket.on("pk:hinweis", (m) => m?.text && hinweis(m.text));
    socket.on("pk:tier", (d) => szeneRef.current?.tier(d));
    // eigene Aufnahmen der anderen für die Peitsche (VIP): gemerkt je Person, solange sie im Saal sind
    socket.on("pk:stimme", (d) => {
      if (!d || !Number.isInteger(d.id)) return;
      if (d.daten) stimmenRef.current.set(d.id, d.daten);
      else stimmenRef.current.delete(d.id);
    });
    // Spielzeit: je aktiver Minute ein Kronkorken (Website-Währung) — der Stand in Kopfzeile und Kontomenü zieht leise nach
    socket.on("pk:kronkorken", (m) => Number.isFinite(m?.stand) && setzeKronkorken(m.stand));
    socket.on("pk:rausgeworfen", () => {
      setStatus("raus");
      setView(null);
      viewRef.current = null;
      setMenueOffen(false);
      setPultOffen(false);
    });
    // Laufen der anderen geht an der React-Ansicht vorbei direkt in die Szene
    socket.on("pk:ort", (o) => o && szeneRef.current?.ortVon(o.id, o));
    // gesammelt (Server: alle 50 ms eine Nachricht mit den Positionen aller, die sich bewegt haben)
    socket.on("pk:orte", (liste) => {
      if (Array.isArray(liste)) for (const o of liste) if (o) szeneRef.current?.ortVon(o.id, o);
    });
    socket.on("pk:geste", (g) => {
      if (!g) return;
      if (g.tempo !== undefined) szeneRef.current?.tanzTempo(g.tempo, g.id);
      if (g.tanz) szeneRef.current?.tanz(g.tanz, g.id);
    });
    // jemand anderes springt (die Bahn rechnet die Szene selbst)
    socket.on("pk:sprung", (s) => s && szeneRef.current?.sprung(s.id, !!s.leicht));
    socket.on("pk:huepf", (s) => s && szeneRef.current?.huepf(s.id, Number(s.h))); // Hüpfburg mit Schwung (Runde 71)
    // jemand anderes hat in der Fotobox ausgelöst: die Szene macht die Bilder für die eigene Fotowand mit (Runde 69)
    socket.on("pk:foto", (f) => f && szeneRef.current?.fremdFoto(f.id, f.name));
    // jemand hat an der Bar getrunken (auch man selbst): die Figur nimmt einen Schluck und schwankt
    socket.on("pk:rausch", (r) => {
      if (!r) return;
      if (typeof r.serverNow === "number") zeitVersatz.current = r.serverNow - Date.now();
      szeneRef.current?.rausch(r.id, r);
      // der Schluck fällt in die Mitte der Trinkbewegung; das letzte Glas Kurzer endet mit „Aah“
      setTimeout(() => klang(r.id, (l) => sound.einSchluck(l, r.glas === null && r.stufe >= 1)), 450);
      if (r.id === viewRef.current?.du) {
        setMeinRausch({ stufe: r.stufe, seit: r.seit });
        if (r.glas !== undefined) setMeinGlas(r.glas);
      }
    });
    // Bar und Sofa: Glas bekommen, sich übergeben, Chips, Bemalung (alles geht direkt in die Szene)
    socket.on("pk:glas", (g) => {
      if (!g) return;
      // (von: wer es über den Tresen reicht — die Schicht, Runde 78; sonst der Barkeeper)
      szeneRef.current?.glas(g.id, g.glas, !!g.neu, Number.isInteger(g.von) ? g.von : null);
      if (g.neu) klang(g.id, (l) => sound.einschenken(l));
      if (g.id === viewRef.current?.du) setMeinGlas(g.glas || null);
    });
    // Barkeeper-Schicht (Runde 78): Stand, einmalige Ereignisse am Tresen (serviert, sauer, was die Schicht gerade tut),
    // Abrechnung nach Feierabend
    socket.on("pk:schicht", (st) => {
      if (st && typeof st.serverNow === "number") zeitVersatz.current = st.serverNow - Date.now();
      cb.current.schichtNeu?.(st);
    });
    socket.on("pk:schichtfx", (d) => {
      if (!d) return;
      if (typeof d.serverNow === "number") zeitVersatz.current = d.serverNow - Date.now();
      szeneRef.current?.schichtFx?.(d);
      cb.current.schichtFx?.(d);
    });
    socket.on("pk:feierabend", (a) => a && cb.current.feierabend?.(a));
    socket.on("pk:kotzen", (k) => {
      if (!k) return;
      if (typeof k.serverNow === "number") zeitVersatz.current = k.serverNow - Date.now();
      szeneRef.current?.kotzen(k.id, k.ab, k.rausch, k.pfuetze);
      const inMs = Math.max(0, k.ab - (Date.now() + zeitVersatz.current));
      setTimeout(() => klang(k.id, (l) => sound.kotzen(l)), inMs + 150);
      // über der Kloschüssel (keine Pfütze): danach wird gespült
      if (!k.pfuetze) setTimeout(() => klang(k.id, (l) => sound.klospuelung(l)), inMs + 2400);
      if (k.id === viewRef.current?.du && k.rausch) {
        setMeinRausch(k.rausch);
        hinweis("Jetzt geht es dir besser.");
      }
    });
    socket.on("pk:bauch", (b) => {
      if (!b) return;
      szeneRef.current?.bauch(b.id, b.bauch, !!b.biss);
      if (b.biss) klang(b.id, () => sound.knusper(0.35));
    });
    socket.on("pk:gemalt", (g) => {
      if (!g) return;
      szeneRef.current?.gemalt(g.id, g.gemalt);
      if (g.kuss !== undefined) szeneRef.current?.kuss(g.id, g.kuss); // am Waschbecken gehen auch die Knutschflecken ab
    });
    socket.on("pk:status", (s) => {
      if (!s) return;
      szeneRef.current?.tablet(!!s.tablet, s.id);
      szeneRef.current?.stab(s.stab, s.id);
      if (s.teile !== undefined) {
        szeneRef.current?.teile(s.teile, s.id);
        setTeileNeu((a) => ({ ...a, [s.id]: s.teile })); // (Namensschild: Farbe, Abzeichen — Runde 74)
      }
    });
    // zwei stoßen an: beide heben ihr Glas, dazu das Klirren
    socket.on("pk:anstossen", (d) => {
      if (!d) return;
      szeneRef.current?.anstossen(d.a, d.b);
      setTimeout(() => klang(d.a, (l) => sound.anstossen(l)), 260);
    });
    // die Flasche einer Sitzecke dreht sich
    socket.on("pk:flasche", (d) => {
      if (!d) return;
      if (typeof d.serverNow === "number") zeitVersatz.current = d.serverNow - Date.now();
      szeneRef.current?.flasche(d);
    });
    // jemand benutzt die Sache in seiner Hand (Tröte, Konfetti-Kanone) — kommt auch an einen selbst zurück
    socket.on("pk:ding", (d) => {
      if (!d) return;
      szeneRef.current?.ding(d.id, d.ding, d.an, d.zucken);
      // Geheimnis: der Schuss aus der Pistole des Türstehers — knallt, wenn die Hand oben ist (wer nah steht, zuckt)
      if (d.ding === DING.pistole) setTimeout(() => klang(d.id, (l) => sound.schuss(l)), 200);
      // Nur die Tröte macht ein Geräusch. Die Konfetti-Kanone ist seit 26.11.2026 still (Nutzer: Töne von Konfetti,
      // Luftballons und den anderen Effekten weg); an der Kippe ziehen war es schon.
      if (d.ding === DING.troete) setTimeout(() => klang(d.id, (l) => sound.troete(l)), 200);
      // Peitsche: sie knallt bei jedem Hieb; trifft sie jemanden (an), kommt der Schlag dazu (Aufnahmen vom 26.11.2026)
      // und gleich danach stöhnt, wen sie getroffen hat (Aufnahme vom Nutzer, 28.11.2026)
      if (d.ding === DING.peitsche) {
        setTimeout(() => klang(d.an ?? d.id, (l) => {
          sound.peitsche(l);
          if (d.an !== undefined) sound.schlag(l * 0.7);
        }), 260);
        // (wer eine eigene Aufnahme hat — VIP —, stöhnt mit ihr; die eigene liegt im Browser, die der anderen kam vom Server)
        if (d.an !== undefined && d.an !== null) {
          setTimeout(() => klang(d.an, (l) => {
            const eigene = d.an === viewRef.current?.du ? (binVipRef.current ? eigeneStimme() : null) : stimmenRef.current.get(d.an);
            if (!(eigene && sound.eigeneAufnahme(eigene, l))) sound.stoehnen(l);
          }), 420);
        }
        if (d.an === viewRef.current?.du) hinweis(`Autsch — ${viewRef.current?.leute.find((p) => p.id === d.id)?.name || "Jemand"} hat dich mit der Peitsche erwischt.`);
      }
    });
    // Stand des Pults (ändert sich oft — eigenes kleines Ereignis; es gilt der mit der höheren Nummer)
    socket.on("pk:party", (p) => {
      if (!p) return;
      if (typeof p.serverNow === "number") zeitVersatz.current = p.serverNow - Date.now();
      setParty((alt) => (!alt || alt.code !== codeRef.current || p.rev >= alt.rev ? { ...p, code: codeRef.current } : alt));
    });
    // Man ist jetzt DJ (aus der Schlange oder per Tablet von irgendwo): sofort hinter das Pult (Server: djAnsPult)
    socket.on("pk:zumPult", () => szeneRef.current?.zumPult());
    // Airhockey: Stand geht direkt in die Szene; dazu die Töne (nur wer nah am Tisch steht, hört sie)
    socket.on("pk:hockey", (h) => {
      if (!h) return;
      szeneRef.current?.hockey(h);
      if (!h.was) return;
      const o = szeneRef.current?.klangTisch() || { laut: 0, pan: 0 };
      if (o.laut < 0.05) return;
      // (einen eigenen Schlag hat man schon gehört: der Browser erkennt ihn selbst — Runde 46)
      const eigenerSchlag = h.von !== undefined && h.von === szeneRef.current?.hockeySeite?.();
      for (const w of h.was) {
        sound.richtung(o.pan);
        if (w === "schlag") {
          if (!eigenerSchlag) sound.klackHart(o.laut, 1);
        }
        else if (w === "bande") sound.klackHart(o.laut * 0.6, 1.5);
        else if (w === "sieg") sound.jubel(o.laut);
        else if (w.startsWith("tor")) sound.troete(o.laut * 0.8);
      }
    });
    // Spaßraum (Runde 38): Greifautomat (Stand oder nur die Stelle des Krans), Kicker (dreißigmal je Sekunde), Gewinn
    socket.on("pk:greifer", (st) => szeneRef.current?.greifer(st));
    socket.on("pk:kicker", (k) => {
      if (!k) return;
      szeneRef.current?.kicker(k);
      const key = `${k.t?.join(":")}|${k.ph}|${k.sg}|${k.bot}|${k.sp?.join(",")}`;
      if (key !== kickerKey.current) {
        kickerKey.current = key;
        setKicker({ t: k.t, ph: k.ph, sg: k.sg, bot: k.bot, sp: k.sp, n: k.n });
      }
      if (!k.was) return;
      const o = szeneRef.current?.klangKicker() || { laut: 0, pan: 0 };
      if (o.laut < 0.05) return;
      for (const w of k.was) {
        sound.richtung(o.pan);
        if (w.startsWith("schuss")) sound.klackHart(o.laut * 0.9, 1.25);
        else if (w === "figur" || w === "bande") sound.klackHart(o.laut * 0.45, 1.7);
        else if (w === "sieg") sound.jubel(o.laut * 0.7);
        else if (w.startsWith("tor")) sound.klackHart(o.laut, 0.7);
      }
    });
    // Billard im Anbau (Runde 59): Stand und Stöße gehen in die Szene (sie spielt den Stoß ab); die Anzeige unten zeigt
    // den neuen Stand erst, wenn die Kugeln liegen
    socket.on("pk:billard", (m) => {
      if (!m) return;
      szeneRef.current?.billard(m);
      if (!m.stand) return;
      if (m.stoss) setTimeout(() => setBillard((alt) => (!alt || m.stand.nr >= alt.nr ? m.stand : alt)), (Number(m.stoss.ms) || 0) + 150);
      else setBillard((alt) => (!alt || m.stand.nr >= alt.nr ? m.stand : alt));
    });
    // Eishockey in der Eisbar (Runde 60): der Stand des Pucks und der Tore geht in die Szene
    socket.on("pk:eishockey", (m) => m && szeneRef.current?.eishockey(m));
    socket.on("pk:gewinn", (d) => d && cb.current.gewinn?.(Number(d.ding) || 0));
    // der Server hat einem etwas aus der Hand genommen (die Pistole des Türstehers: Polizei oder er selbst, Runde 70)
    socket.on("pk:dingWeg", (d) => d && cb.current.dingWeg?.(d));
    socket.on("pk:flipper", (d) => szeneRef.current?.flipperFremd(d));
    // Bierpong: Stand und Würfe gehen in die Szene (der Ball fliegt dort; den Ton gibt es bei der Ankunft)
    socket.on("pk:pong", (d) => szeneRef.current?.pong(d));
    // Scheine fliegen an die Stange
    socket.on("pk:geld", (d) => d && szeneRef.current?.geld(d.von, d.nr, d.zahl));
    // Konfetti von der VIP-Empore
    socket.on("pk:konfetti", (d) => d && szeneRef.current?.konfetti(d.id));
    // Karaoke: in einer Kabine beginnt oder endet ein Lied
    socket.on("pk:kabine", (d) => {
      if (!d || !Number.isInteger(d.k)) return;
      if (typeof d.serverNow === "number") zeitVersatz.current = d.serverNow - Date.now();
      setKabinen((alt) => {
        const neu = [...alt];
        neu[d.k] = d.video || null;
        return neu;
      });
    });
    // Döner von der Bude vor der Tür: in die Hand, abbeißen (macht nüchterner)
    socket.on("pk:doener", (d) => {
      if (!d) return;
      szeneRef.current?.doener(d.id, d.rest, !!d.biss, d.speise || null);
      if (d.rausch) szeneRef.current?.nuechtern(d.id, d.rausch);
      if (d.biss) klang(d.id, () => sound.knusper(0.3));
      if (d.id === viewRef.current?.du) {
        setMeinDoener(d.rest);
        if (d.neu) setMeineSpeise(d.speise || null); // (Runde 85: Symbol in der Leiste)
        if (d.rausch) setMeinRausch({ stufe: d.rausch.stufe, seit: d.rausch.seit });
      }
    });
    // Dach (Runde 55): Marshmallow am Spieß (wer ihn hat, ob er gerade im Feuer ist) und Raketen von der Rampe
    socket.on("pk:marsh", (d) => {
      if (!d) return;
      if (typeof d.serverNow === "number") zeitVersatz.current = d.serverNow - Date.now();
      szeneRef.current?.marsh(d.id, d.marsh);
      if (d.id === viewRef.current?.du) setMeinMarsh(!!d.marsh);
    });
    socket.on("pk:rakete", (d) => {
      if (!d) return;
      if (typeof d.serverNow === "number") zeitVersatz.current = d.serverNow - Date.now();
      const p = viewRef.current?.leute.find((q) => q.id === d.id);
      szeneRef.current?.rakete(d, p ? skinColor(normalizeSkin(p.skin, p.id)) : null);
      if (d.id === viewRef.current?.du) hinweis("Rakete gezündet — schau nach oben!");
    });
    // Sprechblase über einem Kopf (in der Ich-Sicht hat man selbst kein Schild: dann als Hinweis)
    socket.on("pk:sagt", (d) => {
      if (!d || typeof d.text !== "string") return;
      // Verlauf unten links (seit 27.11.2026): Die Blase über dem Kopf sieht nur, wer gerade hinschaut
      // Runde 85: der eigene Name im Satz → hervorgehoben; ist der Tab verborgen, meldet es der Titel
      const du = viewRef.current?.du;
      const mich = d.id !== du && erwaehnt(d.text, viewRef.current?.leute.find((p) => p.id === du)?.name);
      if (mich && document.hidden) setTabMeldung(`${viewRef.current?.leute.find((p) => p.id === d.id)?.name || "Jemand"} hat dich erwähnt`);
      setChat((c) => [...c.slice(-(CHAT_MAX - 1)), { nr: (chatNr.current += 1), id: d.id, text: d.text, t: Date.now(), du: mich }]);
      setTimeout(() => setChatTakt((x) => x + 1), CHAT_ZEIGT_MS + 50);
      const nr = Math.random();
      setBlasen((b) => ({ ...b, [d.id]: { text: d.text, nr } }));
      setTimeout(() => {
        setBlasen((b) => {
          if (b[d.id]?.nr !== nr) return b;
          const rest = { ...b };
          delete rest[d.id];
          return rest;
        });
      }, Math.max(1500, Math.min(9000, d.ms || 4000)));
    });
    // jemand möchte einen umarmen, abklatschen oder küssen: die Frage steht ein paar Sekunden, E macht mit
    // (… oder einen mit Handschellen ans Bett fesseln — auch das nur mit Zustimmung)
    socket.on("pk:frage", (d) => {
      if (!d || !(ZWEI.some((z) => z.id === d.art) || d.art === "fesseln")) return;
      const bis = Date.now() + (d.ms || 8000);
      setFrage({ von: d.von, art: d.art, bis });
      setTimeout(() => setFrage((f) => (f && f.bis === bis ? null : f)), d.ms || 8000);
    });
    socket.on("pk:zuzweit", (d) => {
      if (!d) return;
      szeneRef.current?.zwei(d.a, d.b, d.art, d.kuss, !!d.solo); // (solo: der Klaps, seit Runde 47 ohne Frage)
      // der Ton zur Halbzeit, wenn sich beide treffen
      setTimeout(() => klang(d.a, (l) => (d.art === "five" || d.art === "klaps" ? sound.klatschen(l, 1, 0.3, 0) : d.art === "kuss" ? sound.kuss(l) : sound.kissen())), 800);
    });
    socket.on("pk:arm", (st) => {
      if (!st) return;
      szeneRef.current?.arm(st);
      setArm(st);
    });
    // jemand zieht an einem Automaten: Die Walzen laufen bei allen; das Ergebnis steht, wenn sie halten (gut 2 s)
    socket.on("pk:automat", (d) => {
      if (!d || !Array.isArray(d.walzen)) return;
      szeneRef.current?.automat(d.nr, d.walzen, d.gewinn, !!d.jackpot, Number.isFinite(d.topf) ? d.topf : null);
      // (seit Runde 59 im Casino: ein Zug kostet Jetons; drei Siebener sind der Jackpot — die Meldung geht an den ganzen
      // Club, wenn die Walzen stehen)
      setTimeout(() => {
        const meiner = d.id === viewRef.current?.du;
        if (d.jackpot) {
          hinweis(meiner ? `JACKPOT! ${d.plus} Jetons!` : `JACKPOT! ${viewRef.current?.leute.find((p) => p.id === d.id)?.name || "Jemand"} knackt im Casino ${d.plus} Jetons.`);
          szeneRef.current?.partyEffekt("konfetti");
        } else if (meiner) hinweis(d.gewinn === 2 ? `Drei Gleiche — ${d.plus} Jetons!` : d.gewinn === 1 ? "Zwei Gleiche — Einsatz zurück." : "Nichts. Noch einmal?");
      }, 2150);
    });
    // Casino (Runde 59): eigene Jetons, Runden der Tischspiele, Einsätze, Blackjack, Tresor (Geheimnis)
    socket.on("pk:casino", (d) => {
      if (!d?.art) return;
      const sz = szeneRef.current?.casino;
      if (d.art === "jetons") {
        setCasino((alt) => ({ ...(alt || {}), jetons: d.jetons, pleiteAb: d.pleiteAb || 0 }));
        if (d.grund === "willkommen") hinweis(`Willkommen im Casino — ${d.plus} Jetons für heute Abend.`);
        else if (d.grund === "pleite") hinweis(`${d.plus} neue Jetons — viel Glück.`);
        else if (d.plus > 0 && ["roulette", "rad", "rennen", "bj"].includes(d.grund)) hinweis(`Gewonnen: +${d.plus} Jetons`);
        return;
      }
      if (d.art === "runde") {
        sz?.runde(d.spiel, d.runde);
        setCasino((alt) => ({ ...(alt || {}), runden: { ...(alt?.runden || {}), [d.spiel]: d.runde } }));
        return;
      }
      if (d.art === "einsatz") {
        sz?.einsatz(d.spiel, d.nr, d.id, d.feld, d.jetons);
        setCasino((alt) => {
          const r = alt?.runden?.[d.spiel];
          if (!r || r.nr !== d.nr) return alt;
          const einsaetze = r.einsaetze.some((e) => e.id === d.id && e.feld === d.feld) ? r.einsaetze.map((e) => (e.id === d.id && e.feld === d.feld ? { ...e, jetons: d.jetons } : e)) : [...r.einsaetze, { id: d.id, feld: d.feld, jetons: d.jetons }];
          return { ...alt, runden: { ...alt.runden, [d.spiel]: { ...r, einsaetze } } };
        });
        return;
      }
      if (d.art === "bj") {
        sz?.bj(d.bj);
        setCasino((alt) => ({ ...(alt || {}), bj: d.bj }));
        return;
      }
      if (d.art === "tresor") {
        sz?.tresor(Number(d.ab) || Date.now() + zeitVersatz.current, !!d.leer);
        if (!d.leer) hinweis("Der Tresor springt auf — Jetonregen!");
      }
    });
    socket.on("pk:partyfx", (e) => {
      if (!e?.art) return;
      // Verstecken im Dunkeln: jemand pfeift — Welle an seiner Stelle und die Trillerpfeife von dort (verrät die Richtung);
      // ein Fund zeigt die Szene selbst (Ring über der Person, aus dem Saalstand)
      if (e.art === "pfiff") {
        const o = szeneRef.current?.pfiff(Number(e.x) || 0, Number(e.z) || 0, Number(e.e) || 0);
        if (o && o.laut > 0) {
          sound.richtung(o.pan);
          sound.trillerpfeife(o.laut);
        }
        return;
      }
      if (e.art === "versteckGefunden") return;
      // Dach (Runde 55): jemand isst seinen Marshmallow — die Hand geht zum Mund, darüber steht, wie er war
      if (e.art === "marsh") {
        szeneRef.current?.marshEssen(e.id);
        const spruch = MARSH_SPRUCH[e.stufe] || MARSH_SPRUCH[0];
        blaseZeigen(e.id, spruch, 3500);
        if (e.id === viewRef.current?.du) {
          setMeinMarsh(false);
          hinweis(spruch);
        }
        return;
      }
      // Darts: der Pfeil fliegt (für alle); wer selbst wirft, sieht seine Runde oben
      if (e.art === "dart") {
        szeneRef.current?.dart(e);
        setTimeout(() => klang(e.id, (l) => sound.klackHart(l * 0.55, 1.9)), 380);
        if (e.id === viewRef.current?.du) {
          setDarts((alt) => {
            const pfeile = e.n === 1 || !alt || alt.nr !== e.nr ? [] : alt.pfeile;
            return { nr: e.nr, pfeile: [...pfeile, { p: e.p, feld: e.feld }].slice(0, 3), summe: e.summe };
          });
        }
        return;
      }
      // Geheimnis: Barkeeper tanzt, Türsteher wirft jemanden raus, Dönermann antwortet (ausgelöst über den Chat)
      if (e.art === "geheim") {
        const ich2 = e.id === viewRef.current?.du;
        szeneRef.current?.geheim(e.wer, ich2, 0, e.id);
        const text = { bar: "Na gut. Aber nur kurz.", tuer: "Das war's. Raus mit dir.", doener: "Mit scharf? Immer, Chef.", hausdrink: "Für Kenner. Geht aufs Haus.", tuerTanz: "Danke. Fünf Minuten Pause.", tuerFessel: "Ey! Mach die sofort wieder ab!", tuerWaffe: "Finger weg, die gehört mir!" }[e.wer];
        // Geheimnis „Polizei“ (Runde 70): gefesselt bzw. die Pistole genommen — es klickt, er schimpft
        if (e.wer === "tuerFessel" || e.wer === "tuerWaffe") {
          klang(e.id, (l) => sound.klackHart(0.5 * l, e.wer === "tuerFessel" ? 1.3 : 0.9));
          setSteherSpruch(text);
          setTimeout(() => setSteherSpruch((s) => (s === text ? null : s)), 4200);
          if (ich2 && e.wer === "tuerFessel") hinweis("Der Türsteher ist gefesselt. Seine Pistole steckt noch im Holster.");
          return;
        }
        if (e.wer === "tuerTanz") szeneRef.current?.geheim("tuerTanz", false, e.ms);
        if (e.wer === "hausdrink") {
          setNpcSpruch((s) => ({ ...s, bar: text }));
          setTimeout(() => setNpcSpruch((s) => (s.bar === text ? { ...s, bar: null } : s)), 4200);
          return;
        }
        if (e.wer === "tuerTanz") {
          setSteherSpruch(text);
          setTimeout(() => setSteherSpruch((s) => (s === text ? null : s)), 4200);
          return;
        }
        if (e.wer === "tuer") {
          setSteherSpruch(text);
          setTimeout(() => setSteherSpruch((s) => (s === text ? null : s)), 4200);
          if (ich2) hinweis("Der Türsteher hat dich rausgeworfen. Stell dich wieder an.");
        } else if (text) {
          setNpcSpruch((s) => ({ ...s, [e.wer]: text }));
          setTimeout(() => setNpcSpruch((s) => (s[e.wer] === text ? { ...s, [e.wer]: null } : s)), 4200);
        }
        return;
      }
      // weitere Geheimnisse: Spiegelregen, Kaugummiblase, Leuchten vom Hausdrink, alle heben das Glas
      if (e.art === "kugelRegen") return void szeneRef.current?.glitzer();
      if (e.art === "kaugummi") return void szeneRef.current?.kaugummi(e.id);
      if (e.art === "hausGlanz") return void szeneRef.current?.glanz(e.id, (Number(e.ms) || 20000) / 1000);
      if (e.art === "prost") return void szeneRef.current?.prost(Array.isArray(e.ids) ? e.ids : []);
      // rotes Zimmer: Handschellen klicken zu bzw. auf; wer gefesselt ist, rüttelt (der Stand selbst kommt mit dem Saal)
      if (e.art === "fessel") {
        klang(e.id, (l) => sound.klackHart(l * 0.8, 1.6));
        if (e.id === viewRef.current?.du) hinweis(e.los ? "Du bist wieder frei." : istTouch() ? "Gefesselt! Tipp auf „Rütteln“, um dich loszureißen." : "Gefesselt! Mit der Leertaste rüttelst du dich los.");
        return;
      }
      if (e.art === "ruetteln") {
        szeneRef.current?.ruetteln(e.id);
        klang(e.id, (l) => sound.klackHart(l * 0.35, 1.9));
        return;
      }
      // jemand anderes ist in einer Pfütze ausgerutscht und hingefallen
      if (e.art === "faellt") return void szeneRef.current?.faellt(e.id, Number(e.r) || 0);
      // mechanischer Bulle im Spaßraum: aufsitzen, abfliegen
      if (e.art === "lukas") return void szeneRef.current?.lukasSchlag(e.id, e.kraft, e.glocke);
      // Events der Runde 45 (seit 27.11.2026): Ablauf in der Szene, hier die Töne
      if (e.art === "tornado") {
        szeneRef.current?.tornado(e.ab);
        cb.current.saalEvent = { art: "tornado", ab: e.ab }; // (fürs Tablet am Pult: große Effekte sperren)
        sound.sturm(true);
        setTimeout(() => sound.sturm(false), 11500);
        return;
      }
      if (e.art === "flut") {
        szeneRef.current?.flut(e.ab);
        cb.current.saalEvent = { art: "flut", ab: e.ab };
        // (ohne Klospülung seit 29.11.2026 — Nutzer: „Toilettengeräusch entfernen bei Flut“; das Wasser rauscht nur herein)
        if (!szeneRef.current?.imKeller()) {
          sound.platsch(0.9);
          setTimeout(() => sound.wasserhahn(0.7), 400);
        }
        return;
      }
      if (e.art === "ufo") {
        szeneRef.current?.ufo(e);
        sound.ufo(0.8);
        setTimeout(() => sound.ufo(0.7), 23500);
        return;
      }
      if (e.art === "bulle") return void szeneRef.current?.bulle(e.id, Number(e.ab) || Date.now() + zeitVersatz.current, Number(e.seed) || 0);
      if (e.art === "bulleAb") return void szeneRef.current?.bulleAb(e.id, Number(e.r) || 0);
      // Festwiese und Aufzug (Runde 59): Riesenrad, Bestenliste der Schießbude, Fahrt im Aufzug, Antwort des Notrufs
      if (e.art === "rad") return void szeneRef.current?.rad(e.id, e);
      if (e.art === "geister") {
        // (Runde 71: Geisterbahn — die eigene Fahrt merkt sich auch die Oberfläche: im Wagen keine Knopfleiste)
        if (e.id === viewRef.current?.du && Number.isFinite(e.ein) && Number.isFinite(e.bis)) setMeineGeister({ ein: e.ein, bis: e.bis });
        return void szeneRef.current?.geister(e.id, e);
      }
      if (e.art === "schiessBest") {
        szeneRef.current?.schiessBest(e.liste);
        return;
      }
      if (e.art === "schiessen") return;
      if (e.art === "aufzug") return void szeneRef.current?.aufzugStand(e.z);
      if (e.art === "aufzugNotruf") return void hinweis(e.text);
      // jemand rutscht vom Dach in den Pool
      if (e.art === "rutsche") return void szeneRef.current?.rutsche(e.id, Number(e.ab) || Date.now() + zeitVersatz.current);
      // Geheimnis: jemand ist an der losen Stelle von der VIP-Empore gestürzt (absturz.js) — liegen und Krankenwagen
      // kommen als „umgekippt“ und „razzia“ hinterher
      if (e.art === "absturz") return void szeneRef.current?.absturz(e.id, Number(e.ab) || Date.now() + zeitVersatz.current, Number(e.x));
      // Razzia (Betreiber): Ablauf in einsatz.js — die Hinweise kommen zur passenden Zeit
      // (seit 29.11.2026 derselbe Ablauf auch als Feuerwehr und als Krankenwagen — Geheimnisse, e.einsatz)
      if (e.art === "razzia") {
        const art = ["feuerwehr", "sanitaeter"].includes(e.einsatz) ? e.einsatz : "polizei";
        szeneRef.current?.razzia(Number(e.ab) || Date.now() + zeitVersatz.current, art, { ziel: e.ziel, patient: e.patient });
        const schon = Math.max(0, Date.now() + zeitVersatz.current - (Number(e.ab) || 0));
        const spaeter = (ms, text) => ms - schon > 0 && setTimeout(() => hinweis(text), ms - schon);
        // die Wagen kommen mit Sirene (Aufnahme vom 26.11.2026; wer später kommt, hört den Rest)
        sound.sirene(1, schon / 1000);
        const T = { polizei: ["Blaulicht vor der Tür …", "Polizei! Alle vor die Tanzfläche, Blick zum Eingang!", "Hände hoch!"], feuerwehr: ["Die Feuerwehr fährt vor …", "Feuerwehr! Alle weg vom Feuer, vor die Tanzfläche!", "Wasser marsch!"], sanitaeter: ["Der Krankenwagen hält vor der Tür …", "Platz da für die Schwestern — alle vor die Tanzfläche!", "Puls fühlen, Spritze rein …"] }[art];
        spaeter(0, T[0]);
        spaeter(RAZZIA_T.sammeln[0] * 1000, T[1]);
        spaeter(RAZZIA_T.sturm[0] * 1000, T[2]);
        spaeter(RAZZIA_T.enthuellen[0] * 1000 + 600, "Überraschung: Das ist die Stripper-Truppe!");
        return;
      }
      // Geheimnis: Feuer am Sofa (Kippe) — die Feuerwehr kommt kurz danach (als Einsatz „razzia“). Nur mit Ort: Der Effekt
      // „Feuer“ des DJs (Tablet, Pult-Knopf, Lichtshow) heißt genauso, kommt aber ohne x/z — er gehört zu den
      // Flammenwerfern (unten, partyEffekt). Bis 30.11.2026 landete er hier und brannte nirgends (Nutzer: „Feuer geht
      // random nicht mehr“).
      if (e.art === "feuer" && Number.isFinite(e.x) && Number.isFinite(e.z)) return void szeneRef.current?.feuer(e.x, e.z, Number(e.ab) || Date.now() + zeitVersatz.current);
      // Geheimnis: jemand ist umgekippt — liegt für alle, bis die Krankenschwestern da sind
      if (e.art === "umgekippt") return void szeneRef.current?.umgekippt(e.id, Number(e.ab) || Date.now() + zeitVersatz.current, e.ziel);
      // Security: zwei Security-Leute tragen jemanden hinaus
      if (e.art === "security") {
        szeneRef.current?.security(e.an, Number(e.ab) || Date.now() + zeitVersatz.current, e.ort || { x: 0, z: 0 }, !!e.rollen);
        if (e.an === viewRef.current?.du) {
          hinweis("Die Security holt dich ab …");
          // (falls der Tab gerade im Hintergrund liegt und die Szene nicht mitrechnet: trotzdem auf der Straße landen)
          const ab = Number(e.ab) || 0;
          setTimeout(() => szeneRef.current?.securityRaus(ab), Math.max(0, ab + SECURITY_T.wurf[0] * 1000 - (Date.now() + zeitVersatz.current)) + 200);
        }
        return;
      }
      // Geschenk vom Betreiber (Runde 69): der Moment für alle (Lichtkegel, Konfetti, Jubel); wer es bekommt, sieht die
      // große Karte und trägt es gleich (gemerkt wie jede Wahl in der Umkleide — ablegen geht dort)
      if (e.art === "geschenk") {
        const stueck = Number(e.stueck) || 0;
        szeneRef.current?.geschenk(e.id);
        klang(e.id, (l) => {
          sound.jubel(l);
          sound.klatschen(l * 0.6, 10, 0.16, 0.45);
        });
        if (e.id === viewRef.current?.du && stueck > 0) {
          setPartyPrefs((alt) => {
            const neu = { ...alt, teile: { ...alt.teile, geschenk: stueck } };
            speicherePartyPrefs(neu);
            return neu;
          });
          queueMicrotask(() => merkeAussehen());
          // (Runde 75: ein Fenster mittig mit dem Bild der eigenen Figur, dem Grund des Betreibers und „Danke sagen“ —
          // es bleibt, bis man es schließt)
          setGeschenkKarte({
            nr: Date.now(),
            stueck,
            grund: typeof e.grund === "string" ? e.grund : "",
            dauerhaft: typeof e.dauerhaft === "boolean" ? e.dauerhaft : null,
            von: typeof e.von === "string" ? e.von : "",
          });
        }
        return;
      }
      // jemand hat den DJ bewertet: kurz Sterne über seinem Kopf (von wem, erfährt niemand)
      if (e.art === "sterne") {
        const wert = Math.max(1, Math.min(5, Math.round(Number(e.wert)) || 0));
        const nr = (sterneNr.current += 1);
        setSterneFlug({ nr, wert, dj: e.dj });
        setTimeout(() => setSterneFlug((s) => (s && s.nr === nr ? null : s)), 2600);
        if (e.dj === viewRef.current?.du) hinweis(`Jemand gibt dir ${"★".repeat(wert)}`);
        return;
      }
      szeneRef.current?.partyEffekt(e.art, e);
      // (die Effekte des Pults sind seit 26.11.2026 still: kein Knall bei Konfetti und Luftballons, kein „Ohh“ bei
      // Funken und Blendern — Nutzerwunsch)
    });
    return () => {
      socket.emit("pk:verlassen");
      socket.disconnect();
      socketRef.current = null;
    };
  }, [betreten, hinweis, klang]);

  // Adresse gewechselt (Logo → neuer Saal, anderer Einladungslink): alten verlassen, neuen betreten
  useEffect(() => {
    if (code === codeRef.current) return;
    codeRef.current = code;
    const socket = socketRef.current;
    if (!socket?.connected) return;
    socket.emit("pk:verlassen", {}, () => {
      setView(null);
      viewRef.current = null;
      setParty(null);
      setStatus("verbinde");
      betreten();
    });
  }, [code, betreten]);

  const senden = useCallback(
    (ereignis, daten = {}) => {
      socketRef.current?.emit(ereignis, daten, (res) => {
        if (res && !res.ok && res.error) hinweis(res.error);
      });
    },
    [hinweis],
  );
  /** „Danke sagen“ im Geschenk-Fenster (Runde 75) → true, wenn es beim Betreiber angekommen ist */
  const dankeSagen = useCallback(
    () =>
      new Promise((fertig) => {
        const s = socketRef.current;
        if (!s) return fertig(false);
        s.emit("pk:danke", {}, (res) => {
          if (res && !res.ok && res.error) hinweis(res.error);
          fertig(!!res?.ok);
        });
      }),
    [hinweis],
  );

  // ── 3D-Szene ───────────────────────────────────────────────────────────────────────────
  const cb = useRef({});
  // am Pult: das Fenster öffnen; ist das Pult frei, wird man gleich DJ und geht dahinter
  cb.current.pult = () => {
    const p = partyRef.current;
    const v = viewRef.current;
    const dj = p && v ? v.leute.find((x) => x.id === p.dj && (x.connected || p.djWartet)) : null;
    if (!dj) {
      senden("pk:party", { art: "dj" });
      szeneRef.current?.zumDjPlatz();
    }
    setPultOffen(true);
  };
  // Takt mittippen (Knopf „Takt“ am Pult oder im Tablet): ein Tipp setzt den Schlag, ab vier auch das Tempo.
  // Getippt wird nach Gehör — deshalb zählt die Stelle, die man gerade hört, nicht die Sollstelle.
  cb.current.tipp = () => {
    const p = partyRef.current;
    if (!p || p.dj !== viewRef.current?.du) return;
    if (!p.video || p.video.pauseBei !== null) {
      hinweis("Den Takt tippst du mit, während Musik läuft.");
      return;
    }
    const r = tipper.current.tipp(Date.now() + zeitVersatz.current + tonVersatz.current);
    senden("pk:party", { art: "regler", taktAb: r.ab, ...(r.tempo ? { tempo: r.tempo } : {}) });
  };
  // Knopf auf dem Pult gedrückt (E oder Klick): Effekt auslösen bzw. Schalter umlegen — das kann nur der DJ
  // (schnell hintereinander gedrückt, kommt der neue Stand vom Server erst danach: die eigene Wahl gilt so lange)
  const kameraZuletzt = useRef(null);
  cb.current.knopf = (id) => {
    const p = partyRef.current;
    const k = KNOEPFE.find((x) => x.id === id);
    if (!p || !k) return;
    if (p.dj !== viewRef.current?.du) {
      hinweis("Die Knöpfe bedient der DJ.");
      return;
    }
    // (Takt, Drop und „Dach auf“ haben seit 26.11.2026 keinen Knopf mehr am Pult — sie stehen im Tablet)
    // Kamera (Runde 50): jeder Druck die nächste Einstellung — Automatisch, DJ, Publikum, Drohne (wie im Tablet unter „Licht“)
    if (k.kamera) {
      const jetzt = kameraZuletzt.current && Date.now() < kameraZuletzt.current.bis ? kameraZuletzt.current.wert : p.kamera || "auto";
      const i = KAMERAS.findIndex(([k2]) => k2 === jetzt);
      const [neu, name] = KAMERAS[(i + 1) % KAMERAS.length];
      kameraZuletzt.current = { wert: neu, bis: Date.now() + 1500 };
      senden("pk:party", { art: "regler", kamera: neu });
      hinweis(`Kamera: ${name}`);
      return;
    }
    const daten = k.effekt ? { art: "effekt", effekt: id } : { art: "regler", [id]: !p[id] };
    cb.current.showMerke?.(daten); // (auch die Knöpfe am Pult gehören zur Lichtshow)
    senden("pk:party", daten);
  };
  /**
   * Barkeeper-Schicht (Runde 78): neuer Stand vom Server. Es gilt der neuere — derselbe Stand (angelegt) mit höherer
   * Nummer, oder eine neue Schicht. Der Saalstand kommt über React später an als pk:schicht und darf nichts zurückdrehen.
   */
  cb.current.schichtNeu = (st) => {
    const alt = schichtRef.current;
    if (st && alt && alt.code === codeRef.current && st.angelegt === alt.angelegt && st.rev < alt.rev) return;
    const neu = st ? { ...st, code: codeRef.current } : null;
    schichtRef.current = neu;
    setSchicht(neu);
    szeneRef.current?.schicht?.(neu, zeitVersatz.current);
    // (neue Zettel: bis Runde 81 ein Hinweis, solange das Mixfenster zu war — seit Runde 82 stehen sie immer im Bon am
    // Rand, und die Gäste am Tresen zeigen es mit einer Blase)
  };
  // stehe ich gerade hinter der Bar? (dann öffnet E am Tresen die Karte der Schicht statt der Bar-Karte)
  const meineSchicht = !!view && !!schicht?.leute.some((l) => l.id === view.du);
  const tresenDa = tresenOffen && meineSchicht;
  // an der Bar: die Karte öffnen (wer noch ein Glas hat, trinkt erst aus) — auf Schicht die Karte „weiter oder Feierabend“
  cb.current.bar = () => {
    if (meineSchicht) setTresenOffen(true);
    else if (meinGlas) hinweis(istTouch() ? "Du hast noch ein Glas — trink erst aus." : "Du hast noch ein Glas — trink erst aus (Taste Q).");
    else setBarOffen(true);
  };
  // Barkeeper-Schicht (Runde 78): übernehmen, Feierabend, servieren, und was die eigene Figur gerade tut
  const schichtAn = () => {
    setBarOffen(false);
    socketRef.current?.emit("pk:schicht", { art: "an" }, (res) => {
      if (res?.ok) {
        // (Runde 82: kein Fenster mehr — man steht mit Blick auf die Mixstation hinter der Bar)
        szeneRef.current?.mausFangen();
        hinweis(
          istTouch()
            ? "Du stehst hinter der Bar, vor dir die Mixstation. Glas antippen, Finger auf die Flasche halten, dann den Gast antippen."
            : "Du stehst hinter der Bar, vor dir die Mixstation. Glas anklicken, Flaschen mit gedrückter Maus eingießen, dann den Gast anschauen und klicken.",
        );
      } else {
        if (res?.error) hinweis(res.error);
        szeneRef.current?.mausFangen();
      }
    });
  };
  const schichtAus = () => {
    setTresenOffen(false);
    socketRef.current?.emit("pk:schicht", { art: "aus" }, (res) => {
      if (res && !res.ok && res.error) hinweis(res.error);
    });
  };
  const schichtServieren = (nr, drink) =>
    new Promise((fertig) => {
      const s = socketRef.current;
      if (!s?.connected) {
        fertig({ ok: false, error: "Keine Verbindung — gleich noch mal." });
        return;
      }
      s.timeout(8000).emit("pk:schicht", { art: "servieren", nr, drink }, (err, res) => fertig(err ? { ok: false, error: "Keine Antwort — gleich noch mal." } : res || { ok: false }));
    });
  const schichtTut = (was) => {
    szeneRef.current?.schichtTut?.(was);
    socketRef.current?.emit("pk:schicht", { art: "tut", was });
  };
  cb.current.tut = schichtTut;
  // Servieren per Fadenkreuz (Runde 82 — die Szene ruft es, wenn man den Gast anschaut und klickt): die Bewertung des
  // Servers steht danach ein paar Sekunden im Bon
  cb.current.servieren = async (nr, drink) => {
    const b = schichtRef.current?.bestellungen.find((x) => x.nr === nr);
    const res = await schichtServieren(nr, drink);
    if (res?.ok) {
      setSchichtErgebnis({ ...res, rezept: b?.rezept, gastNr: b?.gast ?? null, id: Date.now() });
      clearTimeout(ergebnisUhr.current);
      ergebnisUhr.current = setTimeout(() => setSchichtErgebnis(null), 4200);
    }
    return res;
  };
  useEffect(() => () => clearTimeout(ergebnisUhr.current), []);
  // Feierabend (pk:feierabend — selbst, weggelaufen oder Saal verlassen): Abrechnung zeigen
  cb.current.feierabend = (a) => {
    setTresenOffen(false);
    setSchichtErgebnis(null);
    if (a.gedient > 0) setAbrechnung(a);
    else {
      hinweis("Feierabend.");
      if (!fensterRef.current) szeneRef.current?.mausFangen();
    }
  };
  // bestellen: der Server entscheidet (steht man an der Bar, hat man schon genug?). sorte: Cocktail-Sorte, wenn
  // jemand Schicht hat — dann kommt kein Glas sofort, sondern ein Zettel für die Schicht
  const bestellen = (art, sorte) => {
    setBarOffen(false);
    szeneRef.current?.mausFangen();
    socketRef.current?.emit("pk:trinken", sorte ? { art, sorte } : { art }, (res) => {
      if (res?.ok) setLetztesGetraenk(sorte ? { art, sorte } : { art }); // (Runde 85: „Nochmal“ an der Bar)
      if (res?.ok && res.bestellt) {
        const wer = Array.isArray(res.schicht) ? res.schicht : [];
        const name = REZEPTE[res.rezept]?.name || GETRAENKE[art].name;
        hinweis(`Bestellt: ${name}. ${wer.length > 1 ? `${wer.join(" und ")} mixen es dir gleich.` : wer.length ? `${wer[0]} mixt es dir gleich.` : "Kommt gleich."}`);
        return;
      }
      // (der Server kann etwas anderes herausgeben als bestellt: den Hausdrink für die richtige Bestellfolge; seit Runde 84
      // mixt der Barkeeper der großen Bar die Cocktails der Karte — dann steht ihr Name da)
      const name = (res?.glas?.sorte && REZEPTE[res.glas.sorte]?.name) || GETRAENKE[res?.glas?.art]?.name || GETRAENKE[art].name;
      if (res?.ok) hinweis(istTouch() ? `${name} für dich. Trink mit dem Knopf „Trinken“.` : `${name} für dich. Trink mit Q.`);
      else if (res?.error) hinweis(res.error);
    });
  };
  // ein Schluck aus dem Glas in der Hand (Taste Q oder Knopf)
  cb.current.schluck = () => {
    socketRef.current?.emit("pk:schluck", {}, (res) => {
      if (res?.ok && !res.still && typeof res.stufe === "number") hinweis(`Prost! Du bist jetzt ${rauschName(res.stufe)}.`);
      else if (res && !res.ok && res.error) hinweis(res.error);
    });
  };
  // den Trichter wieder wegstecken (Taste R, Runde 60): er geht nur zu zweit
  cb.current.trichterWeg = () => {
    socketRef.current?.emit("pk:schluck", { weg: true }, (res) => {
      if (res?.ok) hinweis("Trichter weggesteckt.");
    });
  };
  // sich übergeben (Taste K): nur wer betrunken genug ist — nüchtern bleibt die Taste still
  cb.current.kotzen = () => {
    if (rauschJetzt(meinRausch, Date.now() + zeitVersatz.current) < 3) return;
    senden("pk:uebergeben", {});
  };
  cb.current.anstossen = (person) => senden("pk:anstossen", { person });
  // Gesten zu zweit: fragen (der andere muss mitmachen) und selbst mitmachen
  cb.current.zwei = (art, person) => {
    setZweiZiel(null);
    socketRef.current?.emit("pk:zuzweit", { art, person }, (res) => {
      if (res?.ok && res.fragt) hinweis(`${viewRef.current?.leute.find((p) => p.id === person)?.name || "Die Person"} wird gefragt …`);
      else if (res && !res.ok && res.error) hinweis(res.error);
    });
  };
  cb.current.ja = () => {
    if (!frage) return;
    if (frage.art === "fesseln") senden("pk:fesseln", { art: "ja", person: frage.von });
    else senden("pk:zuzweit", { ja: true, person: frage.von });
    setFrage(null);
  };
  // am Rechner stehen die Tasten 1 bis 3 am Fadenkreuz; am Handy kommen nach dem Antippen drei Knöpfe
  cb.current.person = (id) => {
    if (istTouch()) setZweiZiel(id);
  };
  cb.current.geld = (nr) => senden("pk:geld", { nr });
  cb.current.doener = (art) => senden("pk:doener", { art });
  // Buden der Festwiese (Runde 84): an der Theke die Karte (wer noch etwas isst, isst erst auf), dann mit Sorte holen
  cb.current.bude = (was) => {
    if (meinDoener > 0) hinweis("Iss erst auf.");
    else setBudeOffen(was);
  };
  const budeHolen = (was, sorte) => {
    setBudeOffen(false);
    szeneRef.current?.mausFangen();
    socketRef.current?.emit("pk:doener", { art: "holen", was, sorte }, (res) => {
      if (!res?.ok) {
        if (res?.error) hinweis(res.error);
        return;
      }
      const S = SPEISEN[res.speise?.art];
      const name = S ? `${S.name} (${S.sorten[res.speise.sorte]?.name || ""})` : "Döner";
      hinweis(istTouch() ? `${name} für dich. Iss mit dem Knopf „Abbeißen“.` : `${name} für dich. Abbeißen mit B.`);
    });
  };
  // Dach (Runde 55): Marshmallow nehmen, ins Feuer halten, herausnehmen, essen; eine Rakete zünden
  cb.current.marsh = (art) => {
    socketRef.current?.emit("pk:marsh", { art }, (res) => {
      if (res && !res.ok && res.error) hinweis(res.error);
      else if (art === "nehmen" && res?.ok) hinweis(istTouch() ? "Marshmallow am Spieß — halt „Rösten“ gedrückt, nah an der Feuerschale." : "Marshmallow am Spieß · an der Feuerschale F halten: rösten · F kurz: essen");
    });
  };
  cb.current.zuenden = () => senden("pk:rakete", {});
  // Laden vor dem Club (Runde 53): die Leiste mit allen Stücken für Kronkorken, Geld oder den VIP-Pass
  cb.current.laden = () => {
    szeneRef.current?.mausFreigeben?.();
    setLadenOffen(true);
  };
  // Runde 25: Konfetti von der Empore, der Hinweis ohne Pass an der Treppe, die Fahrt mit dem Aufzug
  cb.current.konfetti = () => senden("pk:konfetti");
  // Runde 26: am Bildschirm der Karaoke-Kabine ein Lied wählen
  cb.current.karaoke = (k) => setKaraokeOffen(k);
  cb.current.hinweis = hinweis;
  cb.current.vipNein = (wo) => hinweis(wo === "spass" ? "Der Spaßraum ist nur mit VIP-Pass — den gibt es im Menü (M) unter „VIP“." : "Die Empore ist die VIP-Lounge — den VIP-Pass gibt es im Menü (M) unter „VIP“.");
  // Aufzug: erst wählen, wohin (Dachterrasse, Saal, Karaoke-Kabinen im Untergeschoss), dann fahren
  // (seit Runde 60: E an der Tür ruft die Kabine, die Tür geht auf, man läuft hinein; E in der Kabine öffnet die Tafel)
  cb.current.aufzug = (ebene) => setAufzugOffen(ebene);
  cb.current.aufzugRuf = () => {
    sound.schalter();
    socketRef.current?.emit("pk:aufzug", { art: "ruf" }, (res) => {
      if (!res?.ok) hinweis(res?.error || "Der Aufzug kommt gerade nicht.");
      else if (!res.offen) hinweis("Der Aufzug kommt.");
    });
  };
  // Verstecken im Dunkeln (Runde 59): E an der Tafel öffnet sie; P pfeift (Versteckte); der Lichtkegel des Suchers
  // meldet Funde (die Szene misst, der Server rechnet nach — Fehlmeldungen bleiben still)
  cb.current.tafel = () => setTafelOffen(true);
  cb.current.versteck = (art) => senden("pk:versteck", { art });
  cb.current.pfeifen = () =>
    socketRef.current?.emit("pk:versteck", { art: "pfeifen" }, (res) => {
      if (res?.ok) setPfiffAb(Date.now() + zeitVersatz.current + VERSTECK.pfiffMs);
      else if (res?.warte) hinweis(`Nochmal pfeifen in ${res.warte} s`);
      else if (res?.error) hinweis(res.error);
    });
  cb.current.gefunden = (id) => socketRef.current?.emit("pk:versteck", { art: "gefunden", person: id }, () => {});
  // (seit Runde 59 fährt er wirklich: der Server nimmt alle mit, die vor der Tür warten — pk:partyfx aufzug)
  cb.current.aufzugZiel = (ebene) => {
    setAufzugOffen(null);
    szeneRef.current?.mausFangen();
    sound.schalter();
    socketRef.current?.emit("pk:aufzug", { nach: ebene }, (res) => {
      if (!res?.ok) hinweis(res?.error || "Der Aufzug kommt gerade nicht.");
    });
  };
  cb.current.aufzugDa = (ebene) => hinweis(ETAGEN.find((x) => x.ebene === ebene)?.name || "");
  cb.current.aufzugNotruf = () => {
    sound.schalter();
    socketRef.current?.emit("pk:aufzug", { art: "notruf" }, () => {});
  };
  // Festwiese (Runde 59): Riesenrad am Tor, Schießbude an der Theke
  cb.current.rad = () => {
    socketRef.current?.emit("pk:rad", {}, (res) => {
      if (!res?.ok) return void hinweis(res?.error || "Gerade geht es nicht.");
      if (!res.schon) hinweis(res.platz ? "Du setzt dich dazu — eine Runde Riesenrad." : "Gleich kommt deine Gondel. Wer jetzt noch einsteigt, setzt sich zu dir.");
    });
  };
  // Geisterbahn (Runde 71): an der Kasse E — der Server setzt einen in den nächsten Wagen (zu zweit je Wagen)
  cb.current.geister = () => {
    geisterKlang.vorbereiten(); // (lädt die Klänge, solange man noch am Einstieg wartet)
    socketRef.current?.emit("pk:geister", {}, (res) => {
      if (!res?.ok) return void hinweis(res?.error || "Gerade geht es nicht.");
      if (res.schon) return;
      const warten = Math.max(0, Math.round((res.ein - (Date.now() + zeitVersatz.current)) / 1000));
      hinweis(res.platz ? "Du sitzt mit im Wagen. Gleich geht es hinunter." : warten > 1 ? `Der nächste Wagen kommt in ${warten} s. Wer jetzt noch einsteigt, sitzt neben dir.` : "Setz dich. Wer jetzt noch einsteigt, sitzt neben dir.");
    });
  };
  cb.current.schiess = () => {
    socketRef.current?.emit("pk:schiess", { art: "start" }, (res) => {
      if (!res?.ok) return void hinweis(res?.error || "Gerade geht es nicht.");
      szeneRef.current?.schiessStart();
    });
  };
  cb.current.schiessEnde = (erg) => {
    socketRef.current?.emit("pk:schiess", { art: "ende", treffer: erg.treffer, punkte: erg.punkte }, (res) => {
      if (!res?.ok) return void hinweis(res?.error || `${erg.punkte} Punkte`);
      hinweis(res.rekord ? `${res.punkte} Punkte — neuer Rekord an der Schießbude!` : `${res.punkte} Punkte (${res.treffer} von 10 getroffen)`);
      // (Runde 60: ab einer guten Runde gibt es ein Kuscheltier in die Hand — wie am Greifautomaten)
      if (res.preis) cb.current.gewinn?.(res.preis);
    });
  };
  // Kippe, Peitsche, Handschellen gibt es nur an ihrem Ort (seit 27.11.2026): Der Server prüft, ob man dort steht, dann
  // kommt die Sache in die rechte Hand (statt dem, was man dort hielt; Leuchtstäbe weg)
  const nimm = (ding, text) => {
    socketRef.current?.emit("pk:nehmen", { ding }, (res) => {
      if (!res?.ok) return void (res?.error && hinweis(res.error));
      partyPrefsAendern({ stab: 0, teile: { ...partyPrefs.teile, ding } });
      hinweis(text);
    });
  };
  // am Aschenbecher im Hof
  cb.current.kippe = () => nimm(DING.kippe, istTouch() ? "Kippe in der Hand — Knopf „Kippe“: ziehen" : "Kippe in der Hand · F: ziehen");
  // Streamer-Modus: Das rote Zimmer bleibt offen — wer es betritt, bekommt einmal Bescheid (Nutzer 27.11.2026: „nicht
  // verbergen, im Streamer-Modus nur einen Hinweis geben“)
  cb.current.ortGemeldet = (o) => {
    const drin = vipRaumBei(o.x, o.z, o.e) === 0;
    if (drin && !imRotenZimmer.current && streamerRef.current) hinweis("Streamer-Modus: Du betrittst das rote Zimmer (Bett, Andreaskreuz, Peitsche).");
    imRotenZimmer.current = drin;
    // im Casino: Jeton-Anzeige oben rechts
    const imC = imCasino(o.x, o.z, o.e);
    if (imC !== imCasinoRef.current) {
      imCasinoRef.current = imC;
      setImCasinoJetzt(imC);
    }
  };
  // VIP-Räume: am Automaten ziehen (der Server würfelt), im roten Zimmer Peitsche oder Handschellen vom Gestell nehmen
  cb.current.automat = (nr) => senden("pk:automat", { nr });
  // Casino (Runde 59): E an einem Spiel öffnet sein Fenster (rechts am Rand, der Tisch bleibt zu sehen)
  cb.current.casino = (spiel) => {
    szeneRef.current?.mausFreigeben?.();
    setCasinoOffen(spiel);
    // Blackjack (Runde 60, Nutzer: „wirklich hinsetzen“): E am Tisch setzt einen gleich auf den nächsten freien Hocker
    if (spiel === "bj") {
      socketRef.current?.emit("pk:casino", { art: "bj", was: "sitzen" }, (res) => {
        if (res && !res.ok && res.error) hinweis(res.error);
      });
    }
  };
  // … und eine Lauftaste steht wieder auf (aus der Szene, wenn das Fenster zu ist; mit offenem Fenster: CasinoPanel)
  cb.current.bjAuf = () => socketRef.current?.emit("pk:casino", { art: "bj", was: "aufstehen" }, () => {});
  cb.current.kaugummi = () => senden("pk:kaugummi");
  // Geheimnis: dem Türsteher die Kippe geben — nimmt der Server sie an, ist die eigene Hand leer
  cb.current.kippeGeben = () => {
    socketRef.current?.emit("pk:kippe", {}, (res) => {
      if (res?.ok) partyPrefsAendern({ teile: { ...partyPrefs.teile, ding: 0 } });
      else if (res?.error) hinweis(res.error);
    });
  };
  // GEHEIMNIS „Polizei“ (Runde 70): den Türsteher mit den Handschellen aus dem roten Zimmer fesseln, dann seine Pistole
  // aus dem Holster nehmen — ein Schuss (F) ruft die Polizei. Der Server prüft alles; die Hand ändert sich erst mit seinem Ja.
  cb.current.steherFesseln = () => {
    socketRef.current?.emit("pk:steher", { art: "fesseln" }, (res) => {
      if (!res?.ok) return void (res?.error && hinweis(res.error));
      partyPrefsAendern({ teile: { ...partyPrefs.teile, ding: 0 } });
    });
  };
  cb.current.steherWaffe = () => {
    socketRef.current?.emit("pk:steher", { art: "waffe" }, (res) => {
      if (!res?.ok || !res.ding) return void (res?.error && hinweis(res.error));
      partyPrefsAendern({ stab: 0, teile: { ...partyPrefs.teile, ding: res.ding } });
      hinweis(`Pistole in der Hand · ${istTouch() ? "Knopf" : "F"}: ein Schuss in die Luft`);
    });
  };
  // … und der Server nimmt sie wieder weg (pk:dingWeg)
  cb.current.dingWeg = (d) => {
    if (partyPrefs.teile.ding === d.ding) partyPrefsAendern({ teile: { ...partyPrefs.teile, ding: 0 } });
    if (d.text) hinweis(d.text);
  };
  cb.current.gestell = () => {
    const was = partyPrefs.teile.ding === DING.peitsche ? DING.handschellen : DING.peitsche;
    const f = istTouch() ? "Knopf" : "F";
    nimm(was, was === DING.peitsche ? `Peitsche in der Hand · ${f}: zuschlagen` : `Handschellen in der Hand · ${f}: wer auf dem Bett liegt, wird gefragt`);
  };
  // Ledermaske am Haken neben dem Gestell: aufsetzen bzw. absetzen (der Server prüft den Ort und merkt sich, dass man
  // sie dort genommen hat)
  cb.current.maske = () => {
    socketRef.current?.emit("pk:nehmen", { kopf: MASKE }, (res) => {
      if (!res?.ok) return void (res?.error && hinweis(res.error));
      partyPrefsAendern({ teile: { ...partyPrefs.teile, kopf: res.kopf } });
      hinweis(res.kopf ? "Ledermaske auf" : "Ledermaske ab");
    });
  };
  // Andreaskreuz: festmachen (E) und los (Lauftaste)
  const kreuzHinweisAb = useRef(0);
  cb.current.kreuz = (an) => {
    socketRef.current?.emit("pk:kreuz", { an }, (res) => {
      if (res?.ok && an) hinweis(istTouch() ? "Du bist am Andreaskreuz festgemacht." : "Am Andreaskreuz festgemacht · W/A/S/D: los");
      else if (res && !res.ok && res.error && Date.now() > kreuzHinweisAb.current) {
        kreuzHinweisAb.current = Date.now() + 2500;
        hinweis(res.error);
      }
    });
  };
  // Bett im roten Zimmer: hinlegen (E) und aufstehen (Lauftaste) — gefesselt sagt der Server Nein
  const bettHinweisAb = useRef(0);
  cb.current.bett = (an) => {
    socketRef.current?.emit("pk:bett", { an }, (res) => {
      if (res?.ok && an) hinweis(istTouch() ? "Du liegst auf dem Bett." : "Du liegst auf dem Bett · W/A/S/D: aufstehen");
      else if (res && !res.ok && res.error && Date.now() > bettHinweisAb.current) {
        bettHinweisAb.current = Date.now() + 2500;
        hinweis(res.error);
      }
    });
  };
  // am Boden hinsetzen oder hinlegen (Runde 49): H wechselt stehen → sitzen → liegen → stehen, eine Lauftaste steht auf
  const haltungHinweisAb = useRef(0);
  cb.current.haltung = (art) => {
    socketRef.current?.emit("pk:haltung", { art }, (res) => {
      if (res?.ok && art === "sitzt") hinweis(istTouch() ? "Du sitzt auf dem Boden." : "Du sitzt auf dem Boden · H: hinlegen · W/A/S/D: aufstehen");
      else if (res?.ok && art === "liegt") hinweis(istTouch() ? "Du liegst auf dem Boden." : "Du liegst auf dem Boden · H oder W/A/S/D: aufstehen");
      else if (res && !res.ok && res.error && Date.now() > haltungHinweisAb.current) {
        haltungHinweisAb.current = Date.now() + 2500;
        hinweis(res.error);
      }
    });
  };
  // Taxi vor dem Club: die offenen Partykeller holen (wie auf der Startseite) und die Wahl zeigen
  // Hau den Lukas (seit 27.11.2026): Hammer nehmen, zuschlagen (mit der Serverzeit des Tastendrucks), weglegen
  cb.current.lukas = (d) => {
    const daten = d.art === "schlag" ? { ...d, bei: Date.now() + zeitVersatz.current } : d;
    socketRef.current?.emit("pk:lukas", daten, (res) => {
      if (res && !res.ok && res.error) hinweis(res.error);
    });
  };
  cb.current.bulle = (d) => {
    socketRef.current?.emit("pk:bulle", d, (res) => {
      if (res && !res.ok && res.error) hinweis(res.error);
      else if (d.an && res?.ok) hinweis(istTouch() ? "Halt dich fest!" : "Halt dich fest: Mit WASD verlagerst du dein Gewicht gegen die Stöße, Leertaste: absteigen.");
    });
  };
  // Spaßraum (Runde 38): Darts (zielen ist eigene Sache, werfen fragt den Server), Greifautomat und Kicker
  cb.current.dart = (d) => {
    socketRef.current?.emit("pk:dart", d, (res) => {
      if (res && !res.ok && res.error && res.error !== "Langsam.") hinweis(res.error);
    });
  };
  cb.current.darts = (d) => {
    if (d.an) {
      setDarts({ nr: d.nr, pfeile: [], summe: 0 });
      hinweis(istTouch() ? "Darts: wischen zum Zielen, tippen zum Werfen." : "Darts: Mit der Maus zielen, Klick oder Leertaste wirft · Lauftaste: gehen");
    } else setDarts(null);
  };
  cb.current.greifer = (d) => {
    if (d.art === "zug") return void socketRef.current?.volatile.emit("pk:greifer", d);
    socketRef.current?.emit("pk:greifer", d, (res) => {
      if (res && !res.ok && res.error) hinweis(res.error);
      else if (d.art === "an" && res?.ok) hinweis(istTouch() ? "Wischen fährt den Greifer, tippen lässt ihn fallen." : "Maus oder WASD fährt den Greifer · Klick, E oder Leertaste: zugreifen");
      else if (d.art === "los" && res?.ok) sound.schalter();
    });
  };
  cb.current.kicker = (d) => {
    if (d.art === "zug") return void socketRef.current?.volatile.emit("pk:kicker", d);
    socketRef.current?.emit("pk:kicker", d, (res) => {
      if (res && !res.ok && res.error) hinweis(res.error);
      else if (d.art === "an" && res?.ok) hinweis(istTouch() ? "Wischen schiebt die Stangen, tippen schießt." : "Maus vor und zurück schiebt die Stangen · Klick oder Leertaste schießt · Lauftaste: gehen");
    });
  };
  // Billard im Anbau (Runde 59): einsteigen, zielen (oft, ohne Rückfrage), stoßen, gehen
  cb.current.billard = (d) => {
    if (d.art === "ziel") return void socketRef.current?.volatile.emit("pk:billard", d);
    socketRef.current?.emit("pk:billard", d, (res) => {
      if (res && !res.ok && res.error) hinweis(res.error);
      else if (d.art === "an" && res?.ok) hinweis("Maus oder A/D zielt · Klick oder Leertaste halten lädt die Kraft, loslassen stößt · W/S: gehen");
    });
  };
  // Flipper (Runde 39): an ein Gerät treten, die Kugel weiterreichen (oft: ohne Rückfrage), ein Spiel melden, gehen
  cb.current.flipper = (d) => {
    if (d.art === "zug") return void socketRef.current?.volatile.emit("pk:flipper", d);
    socketRef.current?.emit("pk:flipper", d, (res) => {
      if (res && !res.ok && res.error) hinweis(res.error);
      else if (d.art === "an" && res?.ok) hinweis(istTouch() ? "Tippe links oder rechts für die Klappen, halte „Abschuss“ für die Kugel." : "Leertaste halten und loslassen: Kugel abschießen · A/D oder die Maustasten: Klappen · W/S: gehen");
      else if (d.art === "ende" && res?.ok) hinweis(res.rekord ? `${d.punkte.toLocaleString("de-DE")} Punkte — neuer Rekord!` : `${d.punkte.toLocaleString("de-DE")} Punkte.`);
      if (d.art === "ab" && res?.ok) setFlipperHud(null);
    });
  };
  cb.current.flipperTon = (was) => {
    for (const w of was) {
      if (w === "bumper") sound.klackHart(0.35, 1.9);
      else if (w === "klappe") sound.klackHart(0.22, 1.4);
      else if (w === "schleuder" || w === "ziel") sound.klackHart(0.28, 1.6);
      else if (w === "ziele" || w === "bahnen") sound.schalter();
    }
  };
  // gewonnenes Kuscheltier: in die rechte Hand (die Leuchtstäbe kommen weg)
  cb.current.gewinn = (ding) => {
    if (!ding) return;
    partyPrefsAendern({ stab: 0, teile: { ...partyPrefs.teile, ding } });
    hinweis(`Gewonnen: ${TEILE.ding[ding - 1] || "ein Kuscheltier"}!`);
  };
  cb.current.rutsche = () => {
    socketRef.current?.emit("pk:rutsche", {}, (res) => {
      if (res && !res.ok && res.error) hinweis(res.error);
    });
  };
  // Geheimnis (absturz.js): man drückt auf der VIP-Empore gegen das lose Stück Geländer — gibt es nach, kommt der Sturz
  // als pk:partyfx „absturz“ an alle (auch an einen selbst); hält es, passiert nichts (keine Meldung: geheim)
  cb.current.absturz = () => {
    socketRef.current?.emit("pk:absturz", {}, () => {});
  };
  cb.current.taxi = () => {
    setTaxiListe(null);
    setTaxiOffen(true);
    socketRef.current?.emit("pk:liste", {}, (res) => setTaxiListe(res?.ok ? res.liste : []));
  };
  // Security auf jemanden rufen (Menü, Liste der Leute — mit VIP-Pass): der Server prüft, ob es geht
  cb.current.security = (person) => {
    socketRef.current?.emit("pk:security", { person }, (res) => {
      if (res && !res.ok && res.error) hinweis(res.error);
    });
  };
  // gefesselt: an den Handschellen rütteln (Leertaste)
  cb.current.ruetteln = () => {
    socketRef.current?.emit("pk:fesseln", { art: "ruetteln" }, (res) => {
      if (res?.los) hinweis("Losgerissen!");
      else if (res?.rest) hinweis(`Rütteln … noch ${res.rest}×`);
    });
  };
  // der Türsteher sagt seinen Spruch (nur bei einem selbst; er lässt jeden durch)
  cb.current.steher = (nr, gefesselt) => {
    const liste = gefesselt ? SPRUECHE_GEFESSELT : SPRUECHE;
    const text = liste[nr % liste.length] || liste[0];
    setSteherSpruch(text);
    setTimeout(() => setSteherSpruch((s) => (s === text ? null : s)), 4200);
  };
  // Armdrücken: jeder Druck geht ohne Rückfrage hinaus (bis zu zwanzig je Sekunde)
  cb.current.arm = (d) => (d.art === "druck" ? socketRef.current?.emit("pk:arm", d) : senden("pk:arm", d));
  cb.current.sagen = (text) => {
    setSagOffen(false);
    szeneRef.current?.mausFangen();
    senden("pk:sagen", { text });
  };
  // Klo: in die Schüssel (statt auf den Boden), Gesicht waschen, Kritzelwand
  cb.current.klo = (art) => {
    if (art === "wand") setKritzelOffen(true);
    else if (art === "becken") {
      socketRef.current?.emit("pk:waschen", {}, (res) => {
        if (res?.ok) {
          sound.wasserhahn();
          hinweis(res.sauber ? "Dein Gesicht ist sauber." : "Alles abgewaschen.");
        }
        else if (res?.error) hinweis(res.error);
      });
    } else if (rauschJetzt(meinRausch, Date.now() + zeitVersatz.current) < 3) hinweis("Dir ist nicht schlecht — das Klo brauchst du erst, wenn du betrunken bist.");
    else senden("pk:uebergeben", { klo: true });
  };
  cb.current.flasche = () => senden("pk:flasche", {});
  // Bierpong: Wurf auf die Stelle des Tischs, auf die das Fadenkreuz zeigt
  cb.current.pong = (d) => senden("pk:pong", d);
  // der Ball kommt an: Platschen im Becher, Klacken auf der Platte (daneben: nichts)
  cb.current.pongAnkunft = ({ was, wer }) => {
    if (was === "daneben") return;
    klang(wer, (l) => (was === "treffer" ? sound.klackHart(Math.min(1, l * 1.4) * 0.7, 0.6) : sound.klackHart(l * 0.5, 1.9)));
    if (was === "treffer" && wer === viewRef.current?.du) hinweis("Treffer! Wer dort steht, trinkt.");
  };
  // die Flasche steht: wer in der Ecke sitzt oder gemeint ist, erfährt, auf wen sie zeigt
  cb.current.flascheFertig = (d) => {
    const v = viewRef.current;
    const ich = v?.leute.find((p) => p.id === v.du);
    const name = (id) => v?.leute.find((p) => p.id === id)?.name || "Jemand";
    // die Aufgabe (seit Runde 55) steht als Blase über dem, auf den die Flasche zeigt — für alle, die hinschauen
    const aufgabe = v && Number.isInteger(d.aufgabe) ? aufgabeText(d.aufgabe, name(d.wer), name(d.von)) : "";
    if (aufgabe) blaseZeigen(d.wer, aufgabe, 9000);
    // (die Runde einer Flasche: SITZE[…].ecke — Sofa-Ecken 0–2, die Kissen auf dem Dach 3)
    if (!v || !ich || (ich.sitz === null || ich.sitz === undefined ? d.wer !== v.du : SITZE[ich.sitz]?.ecke !== d.ecke)) return;
    const wer = d.wer === v.du ? "Die Flasche zeigt auf dich!" : `Die Flasche zeigt auf ${v.leute.find((p) => p.id === d.wer)?.name || "einen leeren Platz"}.`;
    hinweis(aufgabe ? `${wer} ${aufgabe}` : wer);
  };
  /** Blase über einem Kopf für ms Millisekunden (wie ein Satz aus dem Chat, aber ohne Eintrag im Verlauf). */
  const blaseZeigen = (id, text, ms = 5000) => {
    const nr = Math.random();
    setBlasen((b) => ({ ...b, [id]: { text, nr } }));
    setTimeout(() => {
      setBlasen((b) => {
        if (b[id]?.nr !== nr) return b;
        const rest = { ...b };
        delete rest[id];
        return rest;
      });
    }, ms);
  };
  // Sofa: hinsetzen, aufstehen, Chips; Schlafenden ins Gesicht malen — der Server entscheidet, die Fehler sagt er selbst
  cb.current.sitzen = (platz) => senden("pk:sitzen", { platz });
  // wer schläft, kommt nicht hoch (der Schleier sagt es schon — nicht bei jedem Tastendruck noch eine Meldung)
  cb.current.aufstehen = () => !schlaf && senden("pk:aufstehen");
  cb.current.essen = () => senden("pk:essen");
  cb.current.malen = (person) => senden("pk:malen", { person });
  cb.current.tanzRad = () => setRadOffen((o) => !o);
  cb.current.stimmRad = () => setStimmRadOffen((o) => !o);
  cb.current.rutsch = () => {
    hinweis("Ausgerutscht!");
    sound.ausrutschen();
  };
  // die Sache in der Hand benutzen (Taste F oder Knopf)
  // (Handschellen: wer auf dem Bett im roten Zimmer liegt, wird gefragt — hat man ihn selbst gefesselt, macht F ihn los)
  cb.current.ding = () => {
    if (partyPrefs.teile.ding !== DING.handschellen) return void senden("pk:ding");
    if (szeneRef.current?.amSteher?.()) return void cb.current.steherFesseln(); // (Geheimnis „Polizei“, Runde 70)
    const v = viewRef.current;
    const liegt = v?.leute.find((p) => p.bett && p.connected && p.id !== v.du);
    if (!liegt) return void hinweis("Mit den Handschellen fesselst du jemanden ans Bett im roten Zimmer — erst muss sich jemand hinlegen.");
    if (liegt.fessel && liegt.fessel.von === v.du && liegt.fessel.bis > Date.now() + zeitVersatz.current) return void senden("pk:fesseln", { art: "los", person: liegt.id });
    socketRef.current?.emit("pk:fesseln", { art: "fragen", person: liegt.id }, (res) => {
      if (res?.ok && res.fragt) hinweis(`${liegt.name} wird gefragt …`);
      else if (res && !res.ok && res.error) hinweis(res.error);
    });
  };
  // Polonaise (an jemanden hängen / loslassen), Tanzkreis (auf, dazu, raus), Stange (hinauf, herunter)
  cb.current.folgen = (person) => senden("pk:folgen", person === null ? {} : { person });
  cb.current.kreis = (art) => senden("pk:kreis", { art });
  cb.current.stange = (an, nr) => senden("pk:stange", { an, ...(nr ? { nr } : {}) });
  // Airhockey: an den Tisch, gehen — und die Züge des Schlägers (viele je Sekunde: ohne Rückfrage und verlustfrei egal)
  cb.current.hockey = (d) => (d.art === "zug" ? socketRef.current?.volatile.emit("pk:hockey", d) : senden("pk:hockey", d));
  // Taste L: Leuchtstäbe in die Hand nehmen (die zuletzt gewählte Farbe) oder wegstecken
  cb.current.stab = () => {
    const an = !partyPrefs.stab;
    // Leuchtstäbe brauchen beide Hände: die Sache in der Hand wird dafür weggelegt
    partyPrefsAendern({ stab: an ? partyPrefs.stabFarbe : 0, ...(an && partyPrefs.teile.ding ? { teile: { ...partyPrefs.teile, ding: 0 } } : {}) });
    if (an) hinweis(`Leuchtstäbe: ${STAEBE[partyPrefs.stabFarbe - 1].name} · andere Farbe im Menü unter „Blob“`);
  };
  // Esc (auf === false): ein offenes Fenster oder das Menü schließen — öffnen tut Esc nichts mehr (Runde 60: Esc gibt nur
  // die Maus frei); M und der Menü-Knopf schalten um (auf undefined), true öffnet
  cb.current.menue = (auf) => {
    if (pultOffen || radOffen || stimmRadOffen || barOffen || budeOffen || tresenDa || sagOffen || karaokeOffen !== null || aufzugOffen !== null || taxiOffen || tafelOffen) {
      setBudeOffen(false);
      setTresenOffen(false);
      setKaraokeOffen(null);
      setAufzugOffen(null);
      setTaxiOffen(false);
      setTafelOffen(false);
      setPultOffen(false);
      setRadOffen(false);
      setStimmRadOffen(false);
      setBarOffen(false);
      setSagOffen(false);
      szeneRef.current?.mausFangen(); // gleich wieder umschauen können
      return;
    }
    if (umkleide) return; // die Umkleide schließt Esc selbst (Abbrechen)
    setMenueOffen((m) => (auf === true ? true : auf === false ? false : !m));
  };
  // Ansicht gewechselt (Mausrad, Taste V, Menü): merken — auch, wie weit die Kamera hinter der Figur stand
  cb.current.ansicht = (a, abstand) => {
    setAnsicht(a);
    try {
      localStorage.setItem("partykeller.ansicht", a);
      if (abstand) localStorage.setItem("partykeller.abstand", String(Math.round(abstand * 10) / 10));
    } catch {
      /* nicht gemerkt */
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let szene = null;
    const schilderSetzen = () => {
      const s = szeneRef.current;
      if (!s) return;
      wandLauf.current?.(); // das Musikvideo auf sein Feld an der LED-Wand legen
      karaokeLauf.current?.(); // das Karaoke-Video auf den Bildschirm der Kabine
      const breite = canvas.clientWidth;
      for (const [key, el] of tagRefs.current) {
        const p = s.bildschirm(key);
        if (!p || p.x < -60 || p.x > breite + 60) {
          el.style.visibility = "hidden";
          continue;
        }
        el.style.visibility = "";
        el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(Math.max(el.offsetHeight + 58, p.y))}px) translate(-50%, -100%)`;
      }
    };
    try {
      szene = createSaalSzene(canvas, {
        low: isLowGfx(),
        alpha: wandMoeglich.current,
        streamer: ladePartyPrefs().streamer,
        ansicht: ansichtRef.current,
        abstand: (() => {
          try {
            return Number(localStorage.getItem("partykeller.abstand")) || 0;
          } catch {
            return 0;
          }
        })(),
        mausTempo: ladeMausTempo(),
        onOrt: (o) => {
          socketRef.current?.volatile.emit("pk:ort", o);
          cb.current.ortGemeldet?.(o);
        },
        onPult: () => cb.current.pult(),
        onKnopf: (id) => cb.current.knopf(id),
        onTanzRad: () => cb.current.tanzRad(),
        onStimmRad: () => cb.current.stimmRad(),
        onBar: () => cb.current.bar(),
        // Mixstation (Runde 82): was im Glas ist, Servieren per Fadenkreuz, was die eigene Figur hinter der Bar tut
        onMix: (m) => setMixStand(m),
        onServieren: (nr, drink) => cb.current.servieren(nr, drink),
        onTut: (was) => cb.current.tut(was),
        onStab: () => cb.current.stab(),
        onSchluck: () => cb.current.schluck(),
        onTrichterWeg: () => cb.current.trichterWeg(),
        onSitzen: (platz) => cb.current.sitzen(platz),
        onAufstehen: () => cb.current.aufstehen(),
        onEssen: () => cb.current.essen(),
        onMalen: (id) => cb.current.malen(id),
        onSchlaf: (an) => setSchlaf(an),
        onRutsch: () => cb.current.rutsch(),
        onDing: () => cb.current.ding(),
        onHicks: (id) => klang(id, (l) => l > 0.45 && sound.hicks(l * 0.7, true)), // nur, wer nah genug steht; nur die tiefe Aufnahme
        onSprung: (leicht) => socketRef.current?.volatile.emit("pk:sprung", { leicht }),
        onHuepf: (h) => socketRef.current?.volatile.emit("pk:huepf", { h: Math.round(h * 100) / 100 }),
        onHuepfLandung: (id, staerke) => klang(id, (l) => sound.huepfburg(l, staerke)),
        onFlug: (was) => cb.current.flug(was),
        // Illusionswürfel (Runde 61): dicht geworden (drin | draussen) oder wieder offen
        onWuerfel: (was) => cb.current.wuerfel(was),
        // nach einem Rauswurf (Türsteher, Security) schlägt jemand auf der Straße auf
        onAufprall: (id) => klang(id, (l) => sound.schlag(l)),
        onKotzen: () => cb.current.kotzen(),
        onKlo: (art) => cb.current.klo(art),
        onUmkleide: () => {
          setBlobSkin(kellerSkin(loadPrefs().skin));
          setKleiderOffen(true);
        },
        onFotoLos: () => socketRef.current?.emit("pk:foto", {}),
        onFotoStand: (st) => setFotoStand(st),
        onFotoKlick: () => sound.schalter(),
        onFoto: (bild) => setFotoBild(bild),
        onAnstossen: (person) => cb.current.anstossen(person),
        onPerson: (id) => cb.current.person(id),
        onZwei: (art, id) => cb.current.zwei(art, id),
        onJa: () => cb.current.ja(),
        onGeld: (nr) => cb.current.geld(nr),
        onArm: (d) => cb.current.arm(d),
        onSagen: () => setSagOffen(true),
        onDoener: (art) => cb.current.doener(art),
        onBude: (was) => cb.current.bude(was),
        onMarsh: (art) => cb.current.marsh(art),
        onZuenden: () => cb.current.zuenden(),
        onTeleskop: (an) => setTeleskop(!!an),
        onLaden: () => cb.current.laden(),
        onTafel: () => cb.current.tafel(),
        onPfeifen: () => cb.current.pfeifen(),
        onGefunden: (id) => cb.current.gefunden(id),
        onKippe: () => cb.current.kippe(),
        onAutomat: (nr) => cb.current.automat(nr),
        onCasino: (spiel) => cb.current.casino(spiel),
        onGestell: () => cb.current.gestell(),
        onBett: (an) => cb.current.bett(an),
        onHaltung: (art) => cb.current.haltung(art),
        onBjAuf: () => cb.current.bjAuf(),
        onMaske: () => cb.current.maske(),
        onKreuz: (an) => cb.current.kreuz(an),
        onTaxi: () => cb.current.taxi(),
        onRad: () => cb.current.rad(),
        onGeister: () => cb.current.geister(),
        onSchiess: () => cb.current.schiess(),
        onSchuss: (punkte) => (punkte ? sound.klackHart(0.8, 1.3) : sound.knall(0.25)),
        onSchiessStand: (st) => setSchiessHud(st),
        onSchiessEnde: (erg) => cb.current.schiessEnde(erg),
        onAufzugDa: (ebene) => cb.current.aufzugDa(ebene),
        onAufzugNotruf: () => cb.current.aufzugNotruf(),
        // Rutsche hinten auf der Dachterrasse (Runde 37): der Server prüft, ob man oben am Start steht
        onRutsche: () => cb.current.rutsche(),
        onAbsturz: () => cb.current.absturz(),
        onDart: (d) => cb.current.dart(d),
        onDarts: (d) => cb.current.darts(d),
        onGreifer: (d) => cb.current.greifer(d),
        onKicker: (d) => cb.current.kicker(d),
        onBillard: (d) => cb.current.billard(d),
        onBillardHud: (kraft, meinZug) => {
          const k = kraft === null || kraft === undefined ? null : Math.round(kraft * 50) / 50;
          setBillardHud((alt) => (alt && alt.kraft === k && alt.meinZug === meinZug ? alt : { kraft: k, meinZug }));
        },
        // Kugeln, Banden, Taschen: dasselbe Klacken wie am Airhockey, höher für Kugeln, tiefer für Banden und Taschen
        onBillardTon: (liste) => {
          for (const k of liste) {
            if (!(k.laut > 0.04)) continue;
            if (k.art === "kugel") sound.klackHart(Math.min(0.9, k.laut * (0.18 + k.v * 0.14)), 1.85);
            else if (k.art === "bande") sound.klackHart(Math.min(0.6, k.laut * (0.08 + k.v * 0.06)), 0.8);
            else if (k.art === "tasche") sound.klackHart(Math.min(0.7, k.laut * 0.5), 0.55);
          }
        },
        // Eishockey (Runde 60): den eigenen Schlag melden — lehnt der Server ab, gilt wieder sein Stand
        onEishockey: (d) => socketRef.current?.emit("pk:eishockey", d, (res) => res && !res.ok && res.stand && szeneRef.current?.eishockey(res, true)),
        // Puck: dasselbe harte Klacken wie am Airhockey — tief beim Schlag, höher an der Bande, dumpf im Tor
        onEisTon: (liste) => {
          for (const k of liste) {
            if (!(k.laut > 0.04)) continue;
            if (k.art === "schlag") sound.klackHart(Math.min(0.9, k.laut * (0.25 + k.v * 0.05)), 0.7);
            else if (k.art === "bande") sound.klackHart(Math.min(0.7, k.laut * (0.1 + k.v * 0.05)), 1.1);
            else if (k.art === "tor") sound.klackHart(Math.min(0.7, k.laut * 0.6), 0.45);
          }
        },
        onFlipper: (d) => cb.current.flipper(d),
        onFlipperStand: (st) => setFlipperHud(st),
        onFlipperTon: (was) => cb.current.flipperTon(was),
        onBulle: (d) => cb.current.bulle(d),
        onLukas: (d) => cb.current.lukas(d),
        // der Hammer trifft: Schlag, ab 99 dazu die Glocke (wenn der Klotz oben ankommt)
        onLukasTreffer: ({ id, kraft, glocke }) => {
          klang(id, (l) => sound.schlag(l * (0.5 + kraft / 200)));
          if (glocke) setTimeout(() => klang(id, (l) => sound.glocke(l)), 600);
        },
        onBulleStand: (st) => setBulleHud(st),
        onFaellt: (r) => socketRef.current?.emit("pk:faellt", { art: "rutsch", r: Math.round(r * 100) / 100 }),
        onRuetteln: () => cb.current.ruetteln(),
        onKippeGeben: () => cb.current.kippeGeben(),
        onKaugummi: () => cb.current.kaugummi(),
        onKaraoke: (k) => cb.current.karaoke(k),
        onKabine: (k) => setMeineKabine(k),
        onPlatsch: (id) => klang(id, (l) => sound.platsch(l)),
        onBaelle: (id, staerke) => klang(id, (l) => sound.baellebad(l, staerke)),
        onKonfetti: () => cb.current.konfetti(),
        onVipNein: (wo) => cb.current.vipNein(wo),
        // Flut: in ein Schwimmtier setzen (nr) oder aussteigen (null) — der Server sagt allen Bescheid (pk:tier)
        onTier: (nr) => socketRef.current?.emit("pk:schwimmtier", { nr }, (res) => { if (res && !res.ok && res.error) cb.current.hinweis(res.error); }),
        onTierSchubs: (nr, x, z) => socketRef.current?.emit("pk:tierSchubs", { nr, x, z }),
        // kurzer Hinweis unten aus der Szene selbst (z. B. „von der Glasfläche runter“ beim Abheben)
        onHinweis: (text) => cb.current.hinweis(text),
        onAufzug: (ebene) => cb.current.aufzug(ebene),
        onAufzugRuf: () => cb.current.aufzugRuf(),
        onAussen: (laut) => setAussenLaut(laut),
        onSteher: (nr, gefesselt) => cb.current.steher(nr, gefesselt),
        onSteherFesseln: () => cb.current.steherFesseln(),
        onSteherWaffe: () => cb.current.steherWaffe(),
        onFlasche: () => cb.current.flasche(),
        onPong: (d) => cb.current.pong(d),
        onPongAnkunft: (d) => cb.current.pongAnkunft(d),
        onFlascheFertig: (d) => cb.current.flascheFertig(d),
        // Wetter (seit 27.11.2026): Donner kommt mit der Laufzeit des Schalls (die Szene wartet schon), Regen als Schleife
        onDonner: ({ laut, rate }) => sound.donner(laut, rate),
        onRegen: (laut) => sound.regen(laut),
        // eine Rakete ist geplatzt: der Knall kommt so viel später an, wie der Schall braucht, und leiser aus der Ferne
        // (höchstens alle 110 ms einer — im Finale platzen sieben je Sekunde; jeder dritte mit Nachknistern)
        onKnall: ({ weit, gross }) => {
          const uhr = performance.now();
          if (uhr - (cb.current.knallAb || 0) < 110) return;
          cb.current.knallAb = uhr;
          cb.current.knallNr = (cb.current.knallNr || 0) + 1;
          const mitKnistern = cb.current.knallNr % 3 === 0;
          if (szeneRef.current?.imKeller()) return;
          setTimeout(() => sound.feuerwerk(Math.max(0.12, Math.min(0.8, 1.05 - weit / 70)) * gross, mitKnistern), Math.min(400, (weit / 343) * 1000));
        },
        // eine Rakete steigt auf: Zischen oder Pfeifen (höchstens alle 300 ms)
        onRakete: ({ weit }) => {
          const uhr = performance.now();
          if (uhr - (cb.current.raketeAb || 0) < 300) return;
          cb.current.raketeAb = uhr;
          if (!szeneRef.current?.imKeller()) sound.raketenstart(Math.max(0.1, Math.min(0.7, 1.0 - weit / 80)));
        },
        onFolgen: (person) => cb.current.folgen(person),
        onKreis: (art) => cb.current.kreis(art),
        onStange: (an, nr) => cb.current.stange(an, nr),
        onHockey: (d) => cb.current.hockey(d),
        onHockeyKlack: () => {
          const o = szeneRef.current?.klangTisch() || { laut: 0, pan: 0 };
          if (o.laut < 0.05) return;
          sound.richtung(o.pan);
          sound.klackHart(o.laut, 1);
        },
        onHockeyStand: (h) => setHockey(h),
        onZiel: (z) => setFadenZiel(z),
        onSperre: (an) => setGesperrt(an),
        onMenue: (auf) => cb.current.menue(auf),
        onAnsicht: (a, abstand) => cb.current.ansicht(a, abstand),
        onVorn: (an) => setSiehtVorn(an),
        onFrame: schilderSetzen,
        // (Startbildschirm: wie weit der Club aufgebaut ist; „fertig“ öffnet die Tür)
        onAufbau: (l) => setLaden((alt) => (alt.fertig ? alt : l)),
      });
    } catch (e) {
      console.error("[partykeller] 3D-Szene:", e);
      if (!/webgl/i.test(String(e?.message))) meldeFehler("manuell", e, "Partykeller: 3D-Saal konnte nicht starten");
      setOhne3d(true);
      return undefined;
    }
    szeneRef.current = szene;
    // Ein Fenster kann schon offen sein, bevor es die Szene gibt (die Musik-Frage beim Betreten): Dann lief der
    // Effekt mit setPause ins Leere, die Szene nahm Tasten an, und Esc öffnete das Menü über der Frage.
    szene.setPause(fensterRef.current);
    if (viewRef.current) szene.setze(viewRef.current, viewRef.current.du);
    szene.schicht?.(schichtRef.current, zeitVersatz.current); // (Barkeeper-Schicht, Runde 78)
    szene.kabinenTafel(kabinenRef.current);
    // Prüfstand (nur im Dev-Server)
    if (import.meta.env.DEV) {
      window.__pkSzene = szene;
      window.__pkView = () => viewRef.current;
      window.__pkPult = () => cb.current.pult();
      window.__pkSprach = () => sprachRef.current?._stand() || null;
      window.__pkKnopf = (id) => cb.current.knopf(id);
      window.__pkCb = cb.current; // (Handlungen wie aus der Szene: gestell, steherFesseln, ding …)
    }
    return () => {
      szeneRef.current = null;
      szene.dispose();
    };
  }, [klang]);

  useEffect(() => {
    if (view) szeneRef.current?.setze(view, view.du);
  }, [view]);
  // Tänze-Rad und Umkleide: die Szene zeigt einen solange von vorn (im Rad mit Tanz-Vorschau)
  useEffect(() => {
    szeneRef.current?.radSicht(radOffen && !istTouch());
  }, [radOffen]);
  useEffect(() => {
    szeneRef.current?.spiegel(kleiderOffen);
  }, [kleiderOffen]);
  // Kritzelwand im Klo: bei jedem neuen Strich neu malen (auch gleich nach dem Betreten)
  useEffect(() => {
    if (status === "da") szeneRef.current?.kritzel(kritzel);
  }, [kritzel, status]);
  // jeder volle Saalstand sagt, was der Server für den eigenen Tanz hält (er endet z. B. beim Hinsetzen)
  useEffect(() => {
    if (view) setMeinTanz(view.leute.find((p) => p.id === view.du)?.tanz || null);
  }, [view]);
  // der Saalstand bringt den Stand des Pults mit (für alle, die später kommen) — es gilt der neuere
  useEffect(() => {
    const p = view?.party;
    if (!p) return;
    setParty((alt) => (!alt || alt.code !== view.code || p.rev > alt.rev ? { ...p, code: view.code } : alt));
  }, [view]);
  useEffect(() => {
    szeneRef.current?.party(party, zeitVersatz.current);
  }, [party]);
  useEffect(() => {
    szeneRef.current?.setBlitzDaempfen(partyPrefs.blitz);
  }, [partyPrefs.blitz]);
  useEffect(() => {
    szeneRef.current?.setWackeln(partyPrefs.wackeln);
  }, [partyPrefs.wackeln]);
  useEffect(() => {
    szeneRef.current?.setSichtfeld?.(partyPrefs.sichtfeld); // (Runde 85)
  }, [partyPrefs.sichtfeld]);
  useEffect(() => {
    szeneRef.current?.setStreamer(partyPrefs.streamer);
  }, [partyPrefs.streamer]);
  // Streamer-Modus: Code aus der Adresszeile nehmen (/partykeller/stream, prefs.js STREAM_PFAD) — auch wenn man über
  // einen Einladungslink kam oder den Modus erst im Saal einschaltet; ausgeschaltet steht der Code wieder dort. Der
  // Wechsel trennt nichts: Beide Adressen ergeben denselben Code, das Betreten-bei-Adresswechsel bleibt still.
  const echterCode = status === "da" ? view?.code || null : null;
  useEffect(() => {
    if (!echterCode) return;
    if (partyPrefs.streamer) {
      merkeVerdeckt(echterCode);
      if (rawCode !== STREAM_PFAD) navigate(`/partykeller/${STREAM_PFAD}`, { replace: true });
    } else if (rawCode === STREAM_PFAD) navigate(`/partykeller/${echterCode}`, { replace: true });
  }, [partyPrefs.streamer, echterCode, rawCode, navigate]);
  /** In einen anderen Saal (Taxi, Liste): im Streamer-Modus gleich über /partykeller/stream, ohne den Code zu zeigen. */
  const zuSaal = useCallback(
    (c) => {
      if (!streamerRef.current) return navigate(`/partykeller/${c}`);
      merkeVerdeckt(c);
      navigate(`/partykeller/${STREAM_PFAD}`);
    },
    [navigate],
  );
  // Pass oder Betreiber: nur dann lässt die Szene einen die Treppe zur Empore hinauf
  // (beim Verstecken im Dunkeln nicht, solange man sucht oder versteckt ist — Nutzer 30.11.2026: nicht in VIP-Bereichen)
  const vsMeine = view ? versteckRolle(view.versteck, view.du) : null;
  const darfVip = !!(view?.pass || view?.admin || view?.vip) && vsMeine !== "sucher" && vsMeine !== "versteckt"; // VIP-Pass, Pass vom Betreiber oder Betreiber
  useEffect(() => {
    szeneRef.current?.setVip(darfVip);
  }, [darfVip, status]);
  // ohne laufendes Lied gibt es keinen gemessenen Abstand mehr
  const laeuft = !!party?.video;
  useEffect(() => {
    if (laeuft) return;
    tonVersatz.current = 0;
    szeneRef.current?.setTonVersatz(0);
  }, [laeuft]);
  // Menü, Pult, Tänze-Rad oder Umkleide offen: der Saal nimmt keine Tasten an und gibt die Maus frei
  const musikFrage = status === "da" && tuer === "offen" && !!view && !partyPrefs.musik && !partyPrefs.gefragt;
  const fensterOffen = tuer !== "offen" || menueOffen || pultOffen || radOffen || stimmRadOffen || barOffen || !!budeOffen || tresenDa || !!abrechnung || !!umkleide || !!fotoBild || kritzelOffen || kleiderOffen || ladenOffen || !!casinoOffen || musikFrage || sagOffen || karaokeOffen !== null || aufzugOffen !== null || taxiOffen || tafelOffen || !!geschenkKarte;
  fensterRef.current = fensterOffen;
  useEffect(() => {
    szeneRef.current?.setPause(fensterOffen);
  }, [fensterOffen]);
  // eine offene Frage: in der Szene macht E dann mit, statt etwas anderes zu benutzen
  useEffect(() => {
    szeneRef.current?.frage(!!frage);
  }, [frage]);
  // Kater-Brille: einmal je Sekunde nachsehen, ob man (noch) auf Stufe 5 ist
  useEffect(() => {
    const pruefe = () => setKater(rauschJetzt(meinRausch, Date.now() + zeitVersatz.current) >= 5);
    pruefe();
    if (!meinRausch) return undefined;
    const z = setInterval(pruefe, 1000);
    return () => clearInterval(z);
  }, [meinRausch]);
  // Menü oder Pult-Tablet offen: die eigene Figur hält ein Tablet und tippt — die anderen sehen das auch
  const amTablet = (menueOffen || pultOffen) && status === "da";
  useEffect(() => {
    szeneRef.current?.tablet(amTablet);
    socketRef.current?.emit("pk:status", { tablet: amTablet });
  }, [amTablet]);
  // Leuchtstäbe: gemerkt in diesem Browser; sobald man im Saal steht (auch nach einem Verbindungsabbruch), sehen es alle
  const meineId = view?.du ?? null;
  useEffect(() => {
    if (status !== "da" || meineId === null) return;
    szeneRef.current?.stab(partyPrefs.stab);
    socketRef.current?.emit("pk:status", { stab: partyPrefs.stab });
  }, [status, meineId, partyPrefs.stab]);
  // ── Sprachchat (sprachchat.js) ─────────────────────────────────────────────────────────
  // Einschalten nur per Klick im Menü: erst fragt der Browser nach dem Mikrofon, dann gibt der Server den Zugang zum
  // Vermittler. Man hört die Leute in der Nähe; alles Weitere (Nähe, Wände, Filter) steht in sprach.js.
  // Das Mikrofon öffnen (für den Sprachchat oder nur für den Selbsttest im Menü). → der Sprachchat oder null
  const prefsRef = useRef(partyPrefs);
  prefsRef.current = partyPrefs;
  // Lautstärke je Person (auch „stumm“): gilt für jeden Sprachchat dieser Sitzung, auch einen später eingeschalteten
  const stimmLautRef = useRef({});
  const holeChat = useCallback(async (ohneMikro = false) => {
    // läuft der Sprachchat nur zum Zuhören (Durchsagen) und jetzt wird das Mikrofon gebraucht: neu aufbauen
    if (!ohneMikro && sprachRef.current?.bereit() && !sprachRef.current.hatMikro()) {
      socketRef.current?.emit("pk:sprach", { an: false });
      sprachRef.current.aus();
      sprachRef.current = null;
      setHoertNur(false);
    }
    if (sprachRef.current) return sprachRef.current.bereit() ? sprachRef.current : null; // null: wird gerade geöffnet
    const chat = createSprachchat({
      senden: (zu, daten) => socketRef.current?.emit("pk:signal", { an: zu, daten }),
      ortVon: (id) => szeneRef.current?.stimmeVon(id) || null,
      onSpricht: setSpricht,
      stummSeite: () => sound.isMuted(),
    });
    chat.setGeraet(prefsRef.current.mikroGeraet); // (vor dem Öffnen: merkt sich nur, welches)
    chat.setMikroLaut(prefsRef.current.mikro / 100);
    for (const [id, v] of Object.entries(stimmLautRef.current)) chat.setLaut(Number(id), v);
    chat.setTor(pegelAusAnzeige(prefsRef.current.tor / 100));
    chat.setVerarbeitung({ echo: prefsRef.current.mikroEcho, rausch: prefsRef.current.mikroRausch, agc: prefsRef.current.mikroAgc }); // (vor dem Öffnen: merkt sich nur)
    sprachRef.current = chat;
    try {
      await chat.mikroHolen(ohneMikro);
    } catch (e) {
      chat.aus();
      if (sprachRef.current === chat) sprachRef.current = null;
      if (ohneMikro) return null; // nur zuhören ging nicht: still bleiben
      hinweis(e?.name === "NotAllowedError" ? "Ohne Mikrofon geht das nicht: Erlaube es in der Adressleiste deines Browsers." : e?.name === "NotFoundError" ? "Ich finde kein Mikrofon an deinem Gerät." : e?.message || "Das Mikrofon lässt sich nicht öffnen.");
      return null;
    }
    return sprachRef.current === chat ? chat : null;
  }, [hinweis]);
  const sprachSchalten = useCallback(
    async (an) => {
      if (!an) {
        socketRef.current?.emit("pk:sprach", { an: false });
        // läuft gerade der Selbsttest, bleibt das Mikrofon dafür offen — nur die Gespräche enden
        if (mikroTestRef.current) sprachRef.current?.trennAlle();
        else {
          sprachRef.current?.aus();
          sprachRef.current = null;
        }
        setSprachAn(false);
        setSprachStumm(false);
        setHoertNur(false);
        return;
      }
      if (await holeChat()) setSprachAn(true);
    },
    [holeChat],
  );
  // Sprachchat von Hand an- oder ausgeschaltet: gemerkt in diesem Browser — beim nächsten Betreten (auch in einer neuen
  // Sitzung) geht er dann von selbst wieder an (Nutzer 29.11.2026). Nur die Wahl im Menü zählt, nicht das Abschalten
  // beim Verlassen.
  const sprachWahl = useCallback(
    (an) => {
      try {
        localStorage.setItem(SPRACH_AUTO, an ? "1" : "0");
      } catch { /* privates Fenster: gilt nur für diese Sitzung */ }
      return sprachSchalten(an);
    },
    [sprachSchalten],
  );
  const sprachAutoGemacht = useRef(null); // für welchen Eintritt (eigene ID) schon von selbst eingeschaltet
  useEffect(() => {
    if (status !== "da" || meineId === null || sprachAn || sprachAutoGemacht.current === meineId) return;
    sprachAutoGemacht.current = meineId;
    let auto = false;
    try {
      auto = localStorage.getItem(SPRACH_AUTO) === "1";
    } catch { /* ohne Speicher: aus */ }
    if (auto) sprachSchalten(true);
  }, [status, meineId, sprachAn, sprachSchalten]);
  // Selbsttest (Menü → Sprachchat): die eigene Stimme hören, ohne dass sie jemand anderes hört. Geht auch, bevor
  // der Sprachchat eingeschaltet ist — dann wird nur das Mikrofon geöffnet, der Server erfährt nichts.
  const mikroTestSchalten = useCallback(
    async (an) => {
      if (!an) {
        if (!mikroTestRef.current) return;
        mikroTestRef.current = false;
        setMikroTest(false);
        sprachRef.current?.setTest(false);
        if (!sprachAnRef.current) {
          sprachRef.current?.aus();
          sprachRef.current = null;
        }
        return;
      }
      const chat = await holeChat();
      if (!chat) return;
      setHoertNur(false);
      mikroTestRef.current = true;
      chat.setTest(true);
      setMikroTest(true);
    },
    [holeChat],
  );
  // beim Server anmelden — auch wieder, wenn die Verbindung weg war (der Server vergisst das Mikrofon dabei)
  useEffect(() => {
    if ((!sprachAn && !hoertNur) || status !== "da" || meineId === null) return;
    socketRef.current?.emit("pk:sprach", { an: true, hoeren: !sprachAn }, (res) => {
      const chat = sprachRef.current;
      if (!chat) return;
      if (res?.ok && res.zugang) {
        chat.start(res.zugang, meineId);
        return; // mit wem verbunden wird, stellt der Effekt darunter ein (sprachLeute)
      }
      chat.aus();
      sprachRef.current = null;
      setHoertNur(false);
      if (sprachAnRef.current) {
        setSprachAn(false);
        hinweis(res?.error || "Der Sprachchat lässt sich gerade nicht einschalten.");
      }
    });
  }, [sprachAn, hoertNur, status, meineId, hinweis]);
  // ── Durchsage des DJs ──
  // Sie gilt nur, solange der, der sie macht, auch am Pult steht (der Server prüft dasselbe).
  const durchsageAktiv = durchsageId !== null && !!party && party.dj === durchsageId;
  const ichSage = durchsageAktiv && durchsageId === meineId;
  // Sprachchat aus, aber eine Durchsage läuft: nur zum Zuhören verbinden (ohne Mikrofon, ohne Nachfrage) — außer man
  // hat das im Menü abgestellt. Danach bleibt der stille Sprachchat für die nächste Durchsage bereit.
  useEffect(() => {
    if (!durchsageAktiv || ichSage || sprachAn || hoertNur || !partyPrefs.durchsagen || status !== "da") return;
    holeChat(true).then((chat) => chat && !sprachAnRef.current && setHoertNur(true));
  }, [durchsageAktiv, ichSage, sprachAn, hoertNur, partyPrefs.durchsagen, status, holeChat]);
  useEffect(() => {
    if (hoertNur && !partyPrefs.durchsagen && !sprachAnRef.current) {
      socketRef.current?.emit("pk:sprach", { an: false });
      sprachRef.current?.aus();
      sprachRef.current = null;
      setHoertNur(false);
    }
  }, [hoertNur, partyPrefs.durchsagen]);
  // Mit wem verbunden wird: mit Sprachchat alle mit Mikrofon — als DJ in der Durchsage zusätzlich alle, die nur
  // zuhören; wer selbst nur zuhört, verbindet sich allein mit dem DJ und nur während der Durchsage.
  const sprachLeute = !view
    ? ""
    : sprachAn
      ? view.leute.filter((p) => (sprachIds.has(p.id) || (ichSage && hoerIds.has(p.id))) && p.connected && p.id !== meineId).map((p) => p.id).join(",")
      : hoertNur && durchsageAktiv && !ichSage
        ? String(durchsageId)
        : "";
  useEffect(() => {
    sprachRef.current?.setDurchsage(durchsageAktiv && !ichSage ? durchsageId : null);
    sprachRef.current?.setIchSage(ichSage);
  }, [sprachAn, hoertNur, durchsageAktiv, ichSage, durchsageId]);
  // Als DJ: X halten = Durchsage (nicht, während man in ein Feld tippt). Loslassen, Fensterwechsel oder das Pult
  // abgeben beendet sie.
  const binDj = !!party && meineId !== null && party.dj === meineId;
  useEffect(() => {
    if (!binDj || status !== "da") return undefined;
    const imFeld = (t) => t instanceof HTMLElement && (!!t.closest("input, textarea, select") || t.isContentEditable);
    const runter = (e) => {
      if (e.code !== "KeyX" || e.repeat || imFeld(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!sprachAnRef.current) hinweis("Für Durchsagen schalte den Sprachchat ein (Menü, Reiter „Sprachchat“).");
      else setSagt(true);
    };
    const hoch = (e) => {
      if (e.code === "KeyX") setSagt(false);
    };
    const weg = () => setSagt(false);
    window.addEventListener("keydown", runter);
    window.addEventListener("keyup", hoch);
    window.addEventListener("blur", weg);
    return () => {
      window.removeEventListener("keydown", runter);
      window.removeEventListener("keyup", hoch);
      window.removeEventListener("blur", weg);
      setSagt(false);
    };
  }, [binDj, status, hinweis]);
  const sagtNr = useRef(0);
  useEffect(() => {
    if (!sagt && !sagtNr.current) return; // beim ersten Lauf nichts melden
    sagtNr.current += 1;
    socketRef.current?.emit("pk:durchsage", { an: sagt }, (res) => {
      if (sagt && res && !res.ok && res.error) hinweis(res.error);
    });
  }, [sagt, hinweis]);
  // Hall der Durchsage: für jeden DJ, auch ohne Pass — schon ab dem Druck auf X, nicht erst, wenn der Server die
  // Durchsage bestätigt hat (sonst fehlt dem ersten Wort der Hall)
  useEffect(() => {
    sprachRef.current?.setDurchsageHall(sagt || ichSage);
  }, [sprachAn, sagt, ichSage]);
  useEffect(() => {
    sprachRef.current?.setLeute(sprachLeute ? sprachLeute.split(",").map(Number) : []);
  }, [sprachLeute]);
  // Hört man mich? Nicht, wenn das Mikrofon von Hand stumm ist — und mit Push-to-talk nur, solange die Taste gehalten wird
  // (während der eigenen Durchsage immer — dafür hält man ja die Taste)
  const hoertMich = sagt || sendet({ stumm: sprachStumm, ptt: partyPrefs.ptt, haelt: pttHaelt });
  useEffect(() => {
    sprachRef.current?.setStumm(!hoertMich);
  }, [sprachAn, mikroTest, hoertMich]);
  useEffect(() => {
    sprachRef.current?.setMikroLaut(partyPrefs.mikro / 100);
    sprachRef.current?.setTor(pegelAusAnzeige(partyPrefs.tor / 100));
  }, [sprachAn, mikroTest, partyPrefs.mikro, partyPrefs.tor]);
  // Aufbereitung des Browsers umgestellt: das Mikrofon wird damit neu geöffnet
  useEffect(() => {
    sprachRef.current?.setVerarbeitung({ echo: partyPrefs.mikroEcho, rausch: partyPrefs.mikroRausch, agc: partyPrefs.mikroAgc })?.catch(() => hinweis("Das Mikrofon ließ sich mit dieser Einstellung nicht neu öffnen."));
  }, [partyPrefs.mikroEcho, partyPrefs.mikroRausch, partyPrefs.mikroAgc, hinweis]);
  // Push-to-talk: die Taste halten (nicht, während man in ein Feld tippt). Verliert das Fenster den Fokus, gilt sie als losgelassen.
  const pttCode = partyPrefs.pttTaste.code;
  useEffect(() => {
    if (!sprachAn || !partyPrefs.ptt) return undefined;
    const imFeld = (t) => t instanceof HTMLElement && (!!t.closest("input, textarea, select") || t.isContentEditable);
    const runter = (e) => {
      if (e.code === pttCode && !e.repeat && !imFeld(e.target)) setPttHaelt(true);
    };
    const hoch = (e) => {
      if (e.code === pttCode) setPttHaelt(false);
    };
    const weg = () => setPttHaelt(false);
    window.addEventListener("keydown", runter);
    window.addEventListener("keyup", hoch);
    window.addEventListener("blur", weg);
    return () => {
      window.removeEventListener("keydown", runter);
      window.removeEventListener("keyup", hoch);
      window.removeEventListener("blur", weg);
      setPttHaelt(false);
    };
  }, [sprachAn, partyPrefs.ptt, pttCode]);
  useEffect(() => {
    // die Stimm-Effekte gehören zum VIP-Pass: ohne Pass läuft immer „normal“ (sprach.js filterFuer)
    sprachRef.current?.setFilter(filterFuer(partyPrefs.stimmFilter, binVip));
    sprachRef.current?.setGesamt(partyPrefs.stimmen / 100);
  }, [sprachAn, mikroTest, partyPrefs.stimmFilter, partyPrefs.stimmen, binVip]);
  const stimmLautAendern = useCallback((id, v) => {
    sprachRef.current?.setLaut(id, v);
    stimmLautRef.current = { ...stimmLautRef.current, [id]: v };
    setStimmLaut(stimmLautRef.current);
  }, []);
  // hinausgeworfen oder der Saal ist weg: Mikrofon aus
  useEffect(() => {
    if (sprachAn && status !== "da" && status !== "getrennt" && status !== "verbinde") sprachSchalten(false);
  }, [sprachAn, status, sprachSchalten]);
  // Seite verlassen: Mikrofon freigeben
  useEffect(() => () => sprachRef.current?.aus(), []);
  // Eigene Aufnahme für die Peitsche (VIP): beim Betreten an den Saal — er hält sie nur, solange man da ist
  useEffect(() => {
    if (status !== "da" || meineId === null || !binVip) return;
    const s = eigeneStimme();
    if (s) socketRef.current?.emit("pk:stimme", { daten: s });
  }, [status, meineId, binVip]);
  // Anprobieren (Runde 56; Nutzer: „besser zeigen, was man kauft“): Ein gesperrtes Stück, das man in der Umkleide
  // gewählt hat, trägt die eigene Figur zur Probe — nur im eigenen Bild. Der Saal bekommt weiter nur, was man hat.
  const meinSatz = useRef(null);
  const probeRef = useRef(null);
  const anprobieren = useCallback((st) => {
    probeRef.current = st ? { platz: st.platz, nr: st.nr } : null;
    if (meinSatz.current) szeneRef.current?.teile(mitProbe(meinSatz.current, probeRef.current));
  }, []);
  // Party-Sachen genauso: gemerkt in diesem Browser, alle im Saal sehen sie
  const teileKey = JSON.stringify(partyPrefs.teile);
  const binAdmin = !!view?.admin; // Betreiber der Seite (sagt der Server)
  const andenkenKey = (view?.andenken || []).join(",");
  const geschenkeKey = (view?.geschenke || []).join(","); // (Runde 69: Geschenke vom Betreiber)
  useEffect(() => {
    if (status !== "da" || meineId === null) return;
    const teile = JSON.parse(teileKey);
    // die Betreiber-Outfits trägt nur der Betreiber — der Server ließe sie bei allen anderen ohnehin weg
    if (!binAdmin) for (const platz of NUR_ADMIN) teile[platz] = 0;
    // VIP-Stücke trägt nur, wer den Pass hat, Laden-Stücke (Kronkorken) nur, wer sie gekauft hat — der Server ließe sie
    // sonst ohnehin weg
    // (Andenken an Einsätze — Geheimnis, Runde 53 — trägt nur, wer sie hat: view.andenken)
    // (Treue-Stücke, Runde 60: nur ab ihrem Monat mit VIP-Pass)
    // (Geschenke vom Betreiber, Runde 69: nur, wem er sie geschenkt hat — view.geschenke)
    const satz = nurGeschenkt(nurTreue(nurAndenken(nurBesessen(binVip ? teile : ohneVip(teile), ladenBesitz, binAdmin, binVip), new Set(andenkenKey.split(",")), binAdmin), view?.vip ? vipMonate : 0, binAdmin), new Set(geschenkeKey.split(",")), binAdmin); // (Effekte: im VIP-Pass enthalten)
    meinSatz.current = satz;
    setMeineTeile(satz);
    szeneRef.current?.teile(mitProbe(satz, probeRef.current));
    socketRef.current?.emit("pk:status", { teile: satz });
  }, [status, meineId, teileKey, binAdmin, binVip, ladenBesitz, andenkenKey, geschenkeKey, vipMonate, view?.vip]);
  // Töne zu dem, was man selbst gerade tut: hinsetzen (Polster), an die Stange (Quietschen)
  const meinSitz = view?.leute.find((p) => p.id === view.du)?.sitz ?? null;
  const meineStange = !!view?.leute.find((p) => p.id === view.du)?.stange;
  useEffect(() => {
    if (meinSitz !== null) sound.plumps();
  }, [meinSitz]);
  useEffect(() => {
    if (meineStange) sound.knarzen(0.6);
  }, [meineStange]);
  // Dach auf: die Tanzfläche hebt ab — wer oben steht, fliegt mit; wer unten bleibt, erfährt, warum er nicht hinaufkommt
  // Illusionswürfel (Runde 61): dicht geworden (drin | draussen) oder wieder offen
  cb.current.wuerfel = (was) => {
    if (was === "drin") hinweis(istTouch() ? "Der Würfel ist zu — du schwebst. Spring!" : "Der Würfel ist zu — du schwebst. Leertaste: abstoßen");
    else if (was === "draussen") hinweis("Der Würfel ist zu — hinein geht es erst wieder, wenn er aufgeht.");
  };
  cb.current.flug = (was) => {
    if (was === "gelandet") return;
    // Kippboden: Hydraulik statt Düsen — nur Hinweise
    if (partyRef.current?.flug?.kipp !== undefined && partyRef.current?.flug?.kipp !== null) {
      if (was === "abgerutscht") hinweis("Runtergerutscht! Hinauf kommst du erst wieder, wenn die Tanzfläche unten ist.");
      else if (was === "oben") hinweis(istTouch() ? "Festhalten! Die Tanzfläche kippt — lauf gegen das Gefälle, sonst rutschst du über den Rand." : "Festhalten! Die Tanzfläche kippt — lauf mit WASD gegen das Gefälle, sonst rutschst du über den Rand.");
      else hinweis("Die Tanzfläche kippt ohne dich — schau zu, wer zuerst herunterrutscht.");
      return;
    }
    // nur die echten Aufnahmen (Düsen, Dachmotor): Tröte, Jubel und das „Ohhh“ der Menge sind seit 25.11.2026 weg
    // (Nutzer: „nur die richtigen Sounds“)
    sound.duese(was === "oben" ? 1 : 0.6);
    // Achterbahn: die Plattformen fahren als Zug hinaus (die Käfige bleiben stehen)
    if (partyRef.current?.flug?.bahn) hinweis(was === "oben" ? "Achterbahn! Das Geländer hält dich — du kannst auf der Fläche herumlaufen." : "Die Achterbahn fährt ohne dich los. Schau durch das Tor hinter dem DJ.");
    // Abfahrt nach unten statt „Dach auf“
    else if (partyRef.current?.flug?.unten && was === "kaefig") hinweis("Dein Käfig fährt mit hinunter in den Keller — heraus kommst du erst, wenn er wieder oben steht.");
    else if (partyRef.current?.flug?.unten) hinweis(was === "oben" ? (istTouch() ? "Es geht abwärts — das Geländer hält dich." : "Es geht abwärts — unten springst du mit der Leertaste fast schwerelos.") : "Die Tanzfläche fährt ohne dich hinunter. Schau in den Schacht.");
    else if (was === "kaefig") hinweis("Dein Käfig fliegt mit aufs Dach — heraus kommst du erst, wenn er wieder steht.");
    else if (was === "oben") hinweis(istTouch() ? "Die Tanzfläche hebt ab — das Geländer hält dich oben." : "Die Tanzfläche hebt ab — oben springst du mit der Leertaste fast schwerelos.");
    else hinweis("Die Tanzfläche hebt ohne dich ab. Schau durchs Dach nach oben.");
  };
  // das Dach geht auf
  const flugAb = party?.flug?.ab || 0;
  const flugUnten = !!party?.flug?.unten;
  useEffect(() => {
    const seit = Date.now() + zeitVersatz.current - flugAb;
    if (!flugAb || flugUnten || seit < -500 || seit > 3000) return undefined; // bei der Abfahrt bleibt das Dach zu
    // das Dach fährt eine Sekunde nach dem Start los
    const t = setTimeout(() => sound.dachMotor(), Math.max(0, 1000 - seit));
    return () => clearTimeout(t);
  }, [flugAb, flugUnten]);
  // … und nach dem Landen wieder zu (7,5 s nachdem es hinuntergeht)
  const flugRunter = party?.flug?.runter || 0;
  useEffect(() => {
    const bis = flugRunter + 7500 - (Date.now() + zeitVersatz.current);
    if (!flugRunter || flugUnten || bis < -1000 || bis > 20000) return undefined;
    const t = setTimeout(() => sound.dachMotor(), Math.max(0, bis));
    return () => clearTimeout(t);
  }, [flugRunter, flugUnten]);
  // Achterbahn: Die Luke geht erst für die Rückkehr auf und nach dem Sinken wieder zu — beides weit nach dem Start
  // (das Tor beim Start nimmt den Motor oben mit)
  const bahnAb = party?.flug?.bahn ? party.flug.ab : 0;
  useEffect(() => {
    if (!bahnAb) return undefined;
    const z = bahnZeiten();
    const jetzt = Date.now() + zeitVersatz.current;
    const uhren = [z.fahrtEnde, z.sinkAb + BAHN.dachZu[0]].map((s) => bahnAb + s * 1000 - jetzt).filter((ms) => ms > -500).map((ms) => setTimeout(() => sound.dachMotor(), Math.max(0, ms)));
    return () => uhren.forEach(clearTimeout);
  }, [bahnAb]);
  // (Der Drop hat keinen eigenen Ton mehr: Knall, Tröte und Jubel waren zusammengesetzte Behelfe — der Drop ist die
  // Musik selbst. Nutzer 25.11.2026.)
  // beim Betreten die Aufnahmen holen, damit der erste Schluck nicht stumm bleibt
  useEffect(() => {
    if (status === "da") {
      sound.vorladen();
      sound.vorladenParty();
      sound.setzeRaumLaut(0.6);
    }
  }, [status]);
  // die Töne teilt sich der Partykeller mit dem Spieleabend: beim Gehen wieder auf normale Lautstärke
  useEffect(() => () => {
    sound.setzeRaumLaut(1);
    sound.setzeEinzelLaut(null);
  }, []);
  // einzelne Töne (Feuerwerk, Dachmotor …): eigene Regler im Menü, gemerkt in diesem Browser
  const [toene, setToene] = useState(ladeToene);
  useEffect(() => {
    sound.setzeEinzelLaut(tonKarte(toene));
  }, [toene]);
  const toeneAendern = useCallback((teil) => {
    setToene((alt) => {
      const neu = sauberToene({ ...alt, ...teil });
      speichereToene(neu);
      return neu;
    });
  }, []);
  // der Saalstand nennt den eigenen Rausch und das Glas auch nach dem Neuladen
  useEffect(() => {
    const m = view?.leute.find((p) => p.id === view.du);
    if (!m) return;
    if (m.rausch) setMeinRausch((alt) => (!alt || m.rausch.seit > alt.seit ? m.rausch : alt));
    // das Glas nur beim ersten Stand eines Saals (Neuladen): danach kommen die Meldungen direkt und sind neuer
    if (glasAusStand.current !== view.code) {
      glasAusStand.current = view.code;
      setMeinGlas(m.glas || null);
    }
  }, [view]);
  // Tanz aus dem Rad: gleich selbst tanzen und es allen sagen
  const tanzen = (id) => {
    setMeinTanz(id === "stopp" ? null : id);
    szeneRef.current?.tanz(id);
    senden("pk:geste", { tanz: id, tempo: meinTempo });
    setRadOffen(false);
    szeneRef.current?.mausFangen();
  };
  // Tanztempo: im Rad oder mit + und − (auch mitten im Tanz); die Szene tanzt sofort im neuen Tempo, alle anderen
  // bekommen es über den Server
  const tempoWahl = useCallback(
    (t) => {
      const neu = tanzTempo(t);
      setMeinTempo(neu);
      try {
        localStorage.setItem("partykeller.tanztempo", String(neu));
      } catch {
        /* nicht gemerkt */
      }
      szeneRef.current?.tanzTempo(neu);
      senden("pk:geste", { tempo: neu });
    },
    [senden],
  );
  const meinTempoRef = useRef(meinTempo);
  meinTempoRef.current = meinTempo;
  const meinTanzRef = useRef(meinTanz);
  meinTanzRef.current = meinTanz;
  useEffect(() => {
    if (status !== "da") return undefined;
    const onKey = (e) => {
      if (fensterRef.current || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const t = e.target;
      if (t instanceof HTMLElement && (t.closest("input, textarea, select") || t.isContentEditable)) return;
      const schritt = e.key === "+" ? 1 : e.key === "-" ? -1 : 0;
      if (!schritt) return;
      const i = TANZ_TEMPI.indexOf(meinTempoRef.current);
      const neu = TANZ_TEMPI[Math.max(0, Math.min(TANZ_TEMPI.length - 1, i + schritt))];
      if (neu === meinTempoRef.current) return;
      e.preventDefault();
      tempoWahl(neu);
      hinweis(`Tanztempo ${TANZ_TEMPO_NAMEN[neu]}${meinTanzRef.current ? "" : " — gilt beim nächsten Tanz"}`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, tempoWahl, hinweis]);
  // Runde 85: Foto-Modus mit O — Leiste, Chat, Hinweise (und, wenn nicht anders gewählt, die Namensschilder) weg
  useEffect(() => {
    if (status !== "da") return undefined;
    const onKey = (e) => {
      if (e.code !== "KeyO" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || fensterRef.current) return;
      const t = e.target;
      if (t instanceof HTMLElement && (t.closest("input, textarea, select") || t.isContentEditable)) return;
      e.preventDefault();
      setFoto((f) => !f);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status]);
  // Nach dem Betreten (oder Neuladen) das gemerkte Tempo in die Szene und, falls nötig, an den Server
  const tempoGemeldet = useRef(null);
  useEffect(() => {
    if (!view || view.du === undefined || view.du === null) return;
    szeneRef.current?.tanzTempo(meinTempo, view.du);
    if (tempoGemeldet.current === view.code) return;
    tempoGemeldet.current = view.code;
    const m = view.leute.find((p) => p.id === view.du);
    if (m && tanzTempo(m.tanzTempo) !== meinTempo) senden("pk:geste", { tempo: meinTempo });
  }, [view, meinTempo, senden]);
  // Umziehen (seit 29.11.2026 EINE Umkleide, Nutzer): Das Menü öffnet dieselbe Leiste wie die Kabine neben der Fotobox —
  // Blob und Party-Sachen zusammen, die Kamera von vorn; jede Wahl sitzt sofort, die Musik läuft weiter
  const umkleideVorn = useRef(false);
  const umziehen = () => {
    setUmkleideStart(null);
    setBlobSkin(kellerSkin(loadPrefs().skin));
    setMenueOffen(false);
    setKleiderOffen(true);
    umkleideVorn.current = true;
    szeneRef.current?.setVorn(true);
  };
  const [blobSkin, setBlobSkin] = useState(() => kellerSkin(loadPrefs().skin));
  const blobZeit = useRef(null);
  const blobSetzen = (teil) => {
    const p = loadPrefs();
    // (die erste eigene Wahl von Hut, Outfit oder Accessoire hier geht vom Blob OHNE Sachen aus — sonst kämen mit dem
    // Hut auch Outfit und Accessoire aus den anderen Spielen zurück)
    const sachen = teil.h !== undefined || teil.o !== undefined || teil.a !== undefined;
    const skin = normalizeSkin({ ...(sachen ? kellerSkin(p.skin) : p.skin), ...teil }, 0);
    savePrefs({ ...p, skin });
    merkeAussehen(); // ab jetzt gilt dieses Aussehen an jedem Gerät mit demselben Konto
    // (gebündelt: Durchklicken der Hüte baut die Figur nicht bei jedem Klick für alle neu)
    // wer hier selbst Hut, Outfit oder Accessoire wählt, trägt die Blob-Sachen ab jetzt auch im Partykeller
    if (teil.h !== undefined || teil.o !== undefined || teil.a !== undefined) {
      try {
        localStorage.setItem(BLOB_SACHEN, "1");
      } catch { /* privates Fenster */ }
    }
    setBlobSkin(kellerSkin(skin));
    clearTimeout(blobZeit.current);
    blobZeit.current = setTimeout(() => senden("pk:profil", { skin: kellerSkin(skin) }), 250);
  };
  // gespeichertes Outfit anziehen (Umkleide, Reiter „Outfits“): Blob, Party-Sachen und Leuchtstäbe auf einmal. Wer ein
  // Outfit mit Hut, Outfit oder Accessoire des Blobs gespeichert hat, trägt diese Blob-Sachen ab jetzt auch hier.
  const outfitAnziehen = ({ skin, teile, stab, stabFarbe }) => {
    const p = loadPrefs();
    const neu = normalizeSkin(skin, 0);
    if (neu.h || neu.o || neu.a) {
      try {
        localStorage.setItem(BLOB_SACHEN, "1");
      } catch { /* privates Fenster */ }
    }
    savePrefs({ ...p, skin: neu });
    setBlobSkin(kellerSkin(neu));
    clearTimeout(blobZeit.current);
    senden("pk:profil", { skin: kellerSkin(neu) });
    partyPrefsAendern({ teile, stab, stabFarbe });
    merkeAussehen();
  };
  const umkleideAendern = (d) => {
    setUmkleide(d);
    szeneRef.current?.anprobieren(d.skin);
  };
  const umkleideFertig = () => {
    const alt = loadPrefs();
    const neu = { name: cleanName(umkleide.name) || alt.name, skin: normalizeSkin(umkleide.skin, 0) };
    savePrefs(neu);
    merkeAussehen(); // ab jetzt gilt dieses Aussehen an jedem Gerät mit demselben Konto
    senden("pk:profil", neu);
    szeneRef.current?.anprobieren(null);
    setUmkleide(null);
    szeneRef.current?.mausFangen();
  };
  // Name direkt im Menü ändern (ohne den Umweg über „Umziehen“): speichern, ans Konto melden, dem Saal sagen
  const nameAendern = (roh) => {
    const alt = loadPrefs();
    const name = cleanName(roh);
    if (!name || name === alt.name) return;
    savePrefs({ name, skin: alt.skin });
    merkeAussehen();
    senden("pk:profil", { name });
  };
  const umkleideAbbrechen = useCallback(() => {
    szeneRef.current?.anprobieren(null);
    setUmkleide(null);
    szeneRef.current?.mausFangen();
  }, []);

  const partyPrefsAendern = useCallback((teil) => {
    setPartyPrefs((alt) => {
      const neu = { ...alt, ...teil };
      speicherePartyPrefs(neu);
      return neu;
    });
    // Leuchtstäbe oder Party-Sachen geändert: das gehört zum Aussehen am Konto
    if ("stab" in teil || "stabFarbe" in teil || "teile" in teil) queueMicrotask(() => merkeAussehen());
  }, []);
  // Musik-Frage beim Betreten: Enter = mit Musik, Esc = ohne — eine Taste genügt, auch wenn die Maus gefangen ist.
  // (Vorher öffnete Esc erst das Menü, das man wieder schließen musste, bevor man klicken konnte.)
  const musikAntwort = useCallback(
    (mit) => {
      partyPrefsAendern(mit ? { musik: true, gefragt: true } : { gefragt: true });
      szeneRef.current?.mausFangen();
    },
    [partyPrefsAendern],
  );
  useEffect(() => {
    if (!musikFrage) return undefined;
    const onKey = (e) => {
      if (e.key !== "Enter" && e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      musikAntwort(e.key === "Enter");
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [musikFrage, musikAntwort]);
  // (steht hier unten, weil es partyPrefsAendern braucht)
  // anderes Mikrofon gewählt: im Betrieb wechseln; gibt es das Gerät nicht mehr, zurück auf das des Systems
  useEffect(() => {
    sprachRef.current?.setGeraet(partyPrefs.mikroGeraet)?.catch(() => {
      hinweis("Dieses Mikrofon lässt sich nicht öffnen — ich nehme wieder das Standard-Mikrofon.");
      partyPrefsAendern({ mikroGeraet: "" });
    });
  }, [partyPrefs.mikroGeraet, hinweis, partyPrefsAendern]);
  // beim ersten Betreten einmal sagen, dass es Blitzlicht gibt und wo man es dämpft
  useEffect(() => {
    if (status !== "da" || partyPrefs.hinweis) return;
    hinweis("Hier gibt es Blitzlicht und das Bild wackelt im Bass. Beides stellst du im Menü (Taste M) ab.");
    partyPrefsAendern({ hinweis: true });
  }, [status, partyPrefs.hinweis, hinweis, partyPrefsAendern]);
  /** Über den DJ abstimmen (ui/DjAbstimmung.jsx): dafür oder die eigene Stimme zurücknehmen. */
  const abstimmen = (was) => {
    const p = partyRef.current;
    if (!p) return;
    const key = was === "skip" ? p.video?.nr ?? null : p.dj;
    if (key === null || key === undefined) return;
    const an = meineStimmen[was] !== key;
    setMeineStimmen((m) => ({ ...m, [was]: an ? key : null }));
    socketRef.current?.emit("pk:party", { art: "abstimmen", was, an }, (res) => {
      if (res && !res.ok) {
        setMeineStimmen((m) => ({ ...m, [was]: an ? null : key }));
        if (res.error) hinweis(res.error);
      }
    });
  };
  // Eigene Wertung für den DJ (Runde 65: hier statt im Pult-Tablet, damit die App „DJ“ im Menü dieselbe zeigt).
  // Der Server sagt nur Schnitt und Zahl; welche Sterne man selbst gegeben hat, merkt sich die Seite je DJ.
  const [meineSterne, setMeineSterne] = useState({ dj: null, wert: 0 });
  const bewerte = (wert) => {
    const p = partyRef.current;
    if (!p || p.dj === null || p.dj === undefined) return;
    const vorher = meineSterne;
    setMeineSterne({ dj: p.dj, wert });
    socketRef.current?.emit("pk:party", { art: "sterne", wert }, (res) => {
      if (res && !res.ok) {
        setMeineSterne(vorher);
        if (res.error) hinweis(res.error);
      }
    });
  };
  const djAdmin = !!(party && view?.leute.find((x) => x.id === party.dj)?.admin);
  const partySenden = useCallback(
    (daten, antwort) => {
      cb.current.showMerke?.(daten); // (Lichtshow: läuft eine Aufnahme, gehört Licht und Effekte dazu)
      // viele Lieder auf einmal: Das Tablet zeigt selbst an, wie viele hineinkamen und warum der Rest nicht (bleibt stehen)
      if (typeof antwort === "function") return void socketRef.current?.emit("pk:party", daten, (res) => antwort(res || null));
      if (daten?.art !== "wunsch") return senden("pk:party", daten);
      // beim eigenen Wunsch: sagen, wo er gelandet ist (der DJ kann „ans Ende“, „als Nächstes“ oder „zufällig“ einstellen)
      socketRef.current?.emit("pk:party", daten, (res) => {
        if (res && !res.ok && res.error) hinweis(res.error);
        else if (res?.platz) hinweis(res.platz === 1 ? "Dein Wunsch steht ganz vorn in der Playlist." : `Dein Wunsch steht auf Platz ${res.platz} der Playlist.`);
      });
    },
    [senden, hinweis],
  );
  // ── Lichtshow des DJs je Lied (Runde 48) ──
  // Während einer Aufnahme kommt jede Licht- und Effekt-Aktion mit der Stelle im Lied dazu
  cb.current.showMerke = (daten) => {
    const a = aufnahmeRef.current;
    const p = partyRef.current;
    if (!a || !p?.video || p.video.nr !== a.nr) return;
    const s = schrittAus(daten, liedStelle(p.video, serverJetzt()));
    if (!s) return;
    fuegeAn(a.schritte, s);
    setAufnahme({ nr: a.nr, id: a.id, n: a.schritte.length });
  };
  /** was: "start" (Aufnahme beginnt), "fertig" (merken), "weg" (verwerfen), "loeschen" (gemerkte Show löschen). */
  const showAktion = (was) => {
    const p = partyRef.current;
    if (was === "start") {
      if (!p?.video) return;
      // (die Grundstellung gilt ab Liedanfang — so sieht das Lied beim nächsten Mal von Beginn an so aus)
      aufnahmeRef.current = { nr: p.video.nr, id: p.video.id, titel: p.video.titel || "", schritte: [grundstellung(p, 0)] };
      setAufnahme({ nr: p.video.nr, id: p.video.id, n: 1 });
      // eine gemerkte Show läuft während der Aufnahme nicht mit
      if (p.lichtshow) senden("pk:party", { art: "show", nr: p.video.nr, schritte: null });
      return;
    }
    if (was === "loeschen") {
      if (!p?.video) return;
      merkeShow(p.video.id, null);
      if (p.lichtshow) senden("pk:party", { art: "show", nr: p.video.nr, schritte: null });
      hinweis("Lichtshow für dieses Lied gelöscht.");
      setShowRev((r) => r + 1);
      return;
    }
    const a = aufnahmeRef.current;
    aufnahmeRef.current = null;
    setAufnahme(null);
    if (!a || was !== "fertig") return;
    if (a.schritte.length < 2) {
      hinweis("Nichts aufgenommen — mach während des Lieds etwas an Licht oder Effekten.");
      return;
    }
    if (merkeShow(a.id, a.schritte)) hinweis(`Lichtshow für ${a.titel ? `„${a.titel}“` : "dieses Lied"} gemerkt (${a.schritte.length} Schritte). Beim nächsten Mal läuft sie von selbst.`);
    else hinweis("Die Lichtshow ließ sich in diesem Browser nicht speichern.");
    setShowRev((r) => r + 1);
  };
  cb.current.showAktion = showAktion;

  // Der DJ merkt sich den Takt je Lied: Wer ein Lied einmal mitgetippt hat, bekommt Tempo und Schlag beim nächsten
  // Auflegen von selbst (außer der Takt ist fest für alle Lieder eingestellt).
  const istDjJetzt = !!party && !!view && party.dj === view.du;
  // Pult-Look (seit 3.12.2026, VIP): Der Server beginnt bei jedem neuen DJ beim normalen Pult; wer mit Pass ans Pult
  // tritt, bekommt seine gemerkte Wahl (prefs.js) von selbst. Einmal je Antreten — wählt er im Tablet „Standard“, bleibt das.
  const lookGeschickt = useRef(false);
  useEffect(() => {
    if (!istDjJetzt) {
      lookGeschickt.current = false;
      return;
    }
    if (lookGeschickt.current || !binVip) return;
    lookGeschickt.current = true;
    const look = ladePultLook();
    if (look !== "standard") senden("pk:party", { art: "pultlook", look });
  }, [istDjJetzt, binVip, senden]);
  // Dropzeit je Lied: Hat der DJ für dieses Lied schon einmal eine Stelle gemerkt, stellt sein Browser sie beim Start
  // wieder ein; jede Zeit, die er einstellt, wird gemerkt. (Löschen: PartyPult nimmt sie zuerst aus dem Speicher.)
  const dropNr = party?.video?.nr;
  const dropId = party?.video?.id;
  const dropBei = party?.video?.dropBei;
  // Lichtshow: Ein neues Lied beendet die Aufnahme (gemerkt wird, was bis dahin da ist); hat der DJ für das neue Lied
  // eine gemerkt, schickt sein Browser sie zum Server — der spielt sie zur rechten Stelle für alle ab
  // (auch schon für das Lied, das im Übergang hereinkommt: seine Show beginnt mit seinem Anfang, nicht erst danach)
  const kommtNr = party?.wechsel?.video?.nr ?? null;
  const kommtId = party?.wechsel?.video?.id ?? null;
  useEffect(() => {
    if (aufnahmeRef.current && aufnahmeRef.current.nr !== dropNr) cb.current.showAktion?.("fertig");
    if (!istDjJetzt) return;
    for (const [nr, id] of [[kommtNr, kommtId], [dropNr, dropId]]) {
      if (!nr || !id || showGesendet.current.has(nr)) continue;
      showGesendet.current.add(nr);
      const s = ladeShow(id);
      if (s) partySenden({ art: "show", nr, schritte: s });
    }
  }, [istDjJetzt, dropNr, dropId, kommtNr, kommtId, partySenden]);
  useEffect(() => {
    if (!istDjJetzt || !dropId) return;
    if (typeof dropBei === "number") merkeDropzeit(dropId, dropBei);
    else {
      const sek = ladeDropzeit(dropId);
      if (sek) partySenden({ art: "dropzeit", sek, nr: dropNr });
    }
  }, [istDjJetzt, dropNr, dropId, dropBei, partySenden]);
  useEffect(() => {
    const v = party?.video;
    if (!istDjJetzt || !v) return;
    // „für alle Lieder“: Tempo und Schlag gehören dann zum ganzen Set, nicht zu diesem Lied — nichts merken oder holen
    if (party.taktFest) return;
    // mitten im Übergang laufen zwei Lieder: Was der DJ jetzt verstellt, lässt sich keinem von beiden sicher zuordnen
    if (party.wechsel) return;
    if (party.taktAb !== null) {
      // rel: vom Liedanfang bis zum Schlag, auf einen Schlag gekürzt (der Anker darf beliebig weit im Lied liegen)
      const schlag = 60000 / party.tempo;
      merkeTakt(v.id, party.tempo, (((party.taktAb - v.startAt) % schlag) + schlag) % schlag);
      taktGeholt.current = v.nr;
      return;
    }
    if (taktGeholt.current === v.nr) {
      // nur das Tempo verstellt (ohne zu tippen): auch das gilt für dieses Lied
      if (party.tempo !== tempoZuBeginn.current) {
        tempoZuBeginn.current = party.tempo;
        merkeTakt(v.id, party.tempo, ladeTakte()[v.id]?.rel || 0);
      }
      return;
    }
    taktGeholt.current = v.nr;
    tempoZuBeginn.current = party.tempo;
    const t = ladeTakte()[v.id];
    if (t && Number.isFinite(t.tempo) && Number.isFinite(t.rel)) partySenden({ art: "regler", tempo: t.tempo, taktAb: Math.round(v.startAt + t.rel) });
  }, [istDjJetzt, party, partySenden]);
  const serverJetzt = useCallback(() => Date.now() + zeitVersatz.current, []);
  // Serverzeit der Stelle, die man gerade hört (für alles, was im Takt laufen soll)
  const taktJetzt = useCallback(() => Date.now() + zeitVersatz.current + tonVersatz.current, []);
  const mausTempoAendern = (v) => {
    setMausTempo(v);
    speichereMausTempo(v);
    szeneRef.current?.setMausTempo(v);
  };
  const weiter = (zu) => {
    zu(false);
    szeneRef.current?.mausFangen();
  };
  // Stimm-Rad (Runde 86): Effekt merken und sagen, was jetzt läuft. Das Rad schließt — außer man hört sich gerade
  // selbst an (dann will man vergleichen).
  const stimmWahl = (id) => {
    partyPrefsAendern({ stimmFilter: id });
    if (mikroTestRef.current) return;
    weiter(setStimmRadOffen);
    hinweis(sprachAn ? `Stimm-Effekt: ${effekt(id).name}` : `Stimm-Effekt: ${effekt(id).name} — wirkt, sobald dein Sprachchat an ist`);
  };
  // ohne VIP-Pass: aus dem Rad direkt ins Menü zur App „VIP“
  const stimmRadVip = () => {
    setStimmRadOffen(false);
    try {
      sessionStorage.setItem("partykeller.menue", "vip");
    } catch { /* nicht gemerkt */ }
    setMenueOffen(true);
  };
  // ── Runde 85: Karte, Hingehen, Feststecken, Lied-Verlauf, Foto-Modus, Chat-Zeilen, Tab-Titel ────────────────────
  // Fragen an die Szene für die Karte und die Leute-Liste (gleich bleibend: die Szene steckt in der Ref)
  const karteFragen = useRef(null);
  if (!karteFragen.current) {
    karteFragen.current = {
      meinOrt: () => szeneRef.current?.meinOrt?.() || null,
      leute: () => szeneRef.current?.leuteOrte?.() || [],
      moebel: (e) => szeneRef.current?.karteMoebel?.(e) || { rechtecke: [], kreise: [] },
      versteckt: (id) => !!szeneRef.current?.versteckt?.(id),
    };
  }
  // hinlaufen (Karte, „Hingehen“): klappt es, geht das Menü zu — man will zusehen. → { ok, hinweis? }
  const geheHin = (ziel, name) => {
    const r = szeneRef.current?.geheZu?.(ziel, { abstand: ziel.abstand || 0 }) || { ok: false, hinweis: "Einen Moment, der Saal lädt noch." };
    if (r.ok) {
      weiter(setMenueOffen);
      hinweis(r.hinweis || (name ? `Unterwegs: ${name}.` : "Unterwegs."));
    }
    return r;
  };
  // „Ich stecke fest“: zurück an den Eingang
  const feststecken = () => {
    const r = szeneRef.current?.rausHelfen?.() || { ok: false };
    if (r.ok) {
      weiter(setMenueOffen);
      hinweis("Du stehst wieder am Eingang.");
    }
    return r;
  };
  // Lied-Verlauf des Saals (App „DJ“): jetzt = Serverzeit beim Ankommen (die Zeiten im Verlauf sind Serverzeit)
  const holeVerlauf = useCallback(
    () =>
      new Promise((fertig) => {
        const s = socketRef.current;
        if (!s?.connected) {
          fertig(null);
          return;
        }
        const uhr = setTimeout(() => fertig(null), 5000);
        s.emit("pk:verlauf", {}, (res) => {
          clearTimeout(uhr);
          fertig(res ? { ...res, jetzt: serverJetzt() } : null);
        });
      }),
    [serverJetzt],
  );
  // Foto-Modus: die Marke oben zeigt sich kurz und verschwindet dann (am Handy holt jedes Tippen sie zurück)
  const fotoMarkeZeigen = useCallback(() => {
    setFotoMarke(true);
    clearTimeout(fotoUhr.current);
    fotoUhr.current = setTimeout(() => setFotoMarke(false), 2600);
  }, []);
  useEffect(() => {
    if (foto) fotoMarkeZeigen();
    return () => clearTimeout(fotoUhr.current);
  }, [foto, fotoMarkeZeigen]);
  const fotoSchalten = (an) => {
    setFoto(an);
    if (an) weiter(setMenueOffen);
  };
  // jedes Fenster beendet den Foto-Modus (es läge sonst unsichtbar über dem Bild)
  useEffect(() => {
    if (fensterOffen) setFoto(false);
  }, [fensterOffen]);
  // Kommen und Gehen: graue Zeilen im Chat (im Streamer-Modus aus wie der ganze Chat)
  cb.current.chatSystem = (da, weg) => {
    const zeilen = [...da.map((n) => `${n} ist gekommen.`), ...weg.map((n) => `${n} ist gegangen.`)];
    if (!zeilen.length) return;
    const t = Date.now();
    const neu = zeilen.map((text) => ({ nr: (chatNr.current += 1), id: null, system: true, text, t }));
    setChat((c) => [...c, ...neu].slice(-CHAT_MAX));
    setTimeout(() => setChatTakt((x) => x + 1), CHAT_ZEIGT_MS + 50);
  };
  // der Tab ist wieder sichtbar: der Titel wird wieder normal
  useEffect(() => {
    const sichtbar = () => {
      if (!document.hidden) setTabMeldung(null);
    };
    document.addEventListener("visibilitychange", sichtbar);
    return () => document.removeEventListener("visibilitychange", sichtbar);
  }, []);

  // ── Abgeleitetes ───────────────────────────────────────────────────────────────────────
  const ich = view?.du ?? null;
  const schildTeile = (p) => teileFuerSchild(p, ich, meineTeile, teileNeu);
  // (djWartet: die Verbindung des DJs ist kurz weg, das Pult wartet noch auf ihn — Runde 48)
  const djDa = !!party && !!view && (party.djWartet || view.leute.some((p) => p.id === party.dj && p.connected));
  const istDj = djDa && party.dj === ich;
  // DJ-Schlange: stand man an und steht jetzt selbst am Pult, hat der Server übergeben — das soll man nicht verpassen
  const inSchlange = !!party && (party.schlange || []).some((x) => x.id === ich);
  const warInSchlange = useRef(false);
  useEffect(() => {
    if (warInSchlange.current && !inSchlange && istDj) {
      hinweis("Du bist dran! Das Pult gehört dir — deine vorgemerkten Lieder stehen in der Playlist.");
      if (document.hidden) setTabMeldung("Du bist dran am DJ-Pult"); // (Runde 85)
    }
    warInSchlange.current = inSchlange;
  }, [inSchlange, istDj, hinweis]);
  const link = view ? `${window.location.origin}/partykeller/${view.code}` : "";
  const einladen = async () => {
    try {
      if (navigator.share && istTouch()) {
        await navigator.share({ title: "Partykeller", text: "Komm in den Partykeller!", url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      setKopiert(true);
      setTimeout(() => setKopiert(false), 1800);
    } catch {
      // (im Streamer-Modus nie den Link ins Bild schreiben)
      hinweis(streamerRef.current ? "Kopieren ging nicht. Schalte kurz den Streamer-Modus aus, dann steht der Link im Menü unter „Leute“." : `Link: ${link}`);
    }
  };
  const zielText = fadenZiel?.knopf
    ? KNOEPFE.find((k) => k.id === fadenZiel.knopf)?.name || null
    : fadenZiel?.mix ? fadenZiel.text
    : fadenZiel?.servieren !== undefined ? (() => {
      const b = schicht?.bestellungen.find((x) => x.nr === fadenZiel.servieren);
      return b ? `Servieren: ${REZEPTE[b.rezept]?.name || "Getränk"} für ${gastVon(schicht, view?.leute || [], b)}` : "Servieren";
    })()
    : fadenZiel?.geld ? `${view?.leute.find((p) => p.stange === fadenZiel.geld)?.name || "Der Person an der Stange"} einen Schein zuwerfen`
    : fadenZiel?.arm !== undefined ? "Armdrücken"
    : fadenZiel?.doener ? "Döner holen"
    : fadenZiel?.laden ? "Laden: Kleidung und Effekte"
    : fadenZiel?.tafel ? "Tafel: Verstecken im Dunkeln"
    : fadenZiel?.marshNehmen ? "Marshmallow nehmen"
    : fadenZiel?.teleskop ? "Durchs Teleskop schauen"
    : fadenZiel?.rakete ? "Rakete zünden"
    : fadenZiel?.karaoke !== undefined && fadenZiel !== null ? "Lied wählen"
    : fadenZiel?.kaefig ? "In den Käfig"
    : fadenZiel?.kreis ? "In den Tanzkreis"
    : fadenZiel?.casino ? { roulette: "Roulette", rad: "Glücksrad", rennen: "Pferderennen: wetten", bj: "Blackjack", schalter: "Preisschalter", tresor: "Tresor" }[fadenZiel.casino] || "Casino"
    : fadenZiel?.automat !== undefined && fadenZiel !== null ? "Am Automaten ziehen (5 Jetons)"
    : fadenZiel?.steherKippe ? "Dem Türsteher die Kippe geben"
    : fadenZiel?.steherFessel ? "Dem Türsteher Handschellen anlegen"
    : fadenZiel?.steherWaffe ? "Pistole aus dem Holster nehmen"
    : fadenZiel?.kaugummi ? "Kaugummi ziehen"
    : fadenZiel?.taxi ? "Taxi: in einen anderen Partykeller"
    : fadenZiel?.bude ? `${SPEISEN[fadenZiel.bude]?.name || "Essen"} holen`
    : fadenZiel?.wiesenbar ? "Bierstand: selbst zapfen"
    : fadenZiel?.rad ? "Riesenrad: eine Runde fahren"
    : fadenZiel?.geister ? "Geisterbahn: einsteigen"
    : fadenZiel?.schiess ? "Schießbude: zehn Schuss"
    : fadenZiel?.rutsche ? "Rutsche: hinunter in den Pool"
    : fadenZiel?.lukas ? "Hau den Lukas: Hammer nehmen"
    : fadenZiel?.bulle ? "Mechanischer Bulle: aufsitzen"
    : fadenZiel?.darts !== undefined ? "Darts werfen"
    : fadenZiel?.greifer ? (fadenZiel.besetzt ? "Greifautomat (besetzt)" : "Greifautomat spielen")
    : fadenZiel?.kicker !== undefined ? "Kicker spielen"
    : fadenZiel?.flipper !== undefined ? "Flipper spielen"
    : fadenZiel?.gestell ? (partyPrefs.teile.ding === DING.peitsche ? "Handschellen nehmen" : "Peitsche nehmen")
    : fadenZiel?.maske ? (partyPrefs.teile.kopf === MASKE ? "Ledermaske absetzen" : "Ledermaske aufsetzen")
    : fadenZiel?.kreuz ? "Am Andreaskreuz festmachen"
    : fadenZiel?.bett ? "Aufs Bett legen"
    : fadenZiel?.aufzug ? { ruf: "Aufzug rufen", offen: "Aufzug: einsteigen", kommt: "Der Aufzug kommt …", wahl: "Etage wählen", faehrt: "Der Aufzug fährt …", notruf: "Notruf" }[fadenZiel.aufzug] || "Aufzug"
    : fadenZiel?.konfetti ? "Konfetti hinunterwerfen"
    : fadenZiel?.tier !== undefined ? "Ins Schwimmtier setzen"
    : fadenZiel?.tierRaus ? "Aussteigen"
    : fadenZiel?.bar2 ? "Getränk bestellen"
    : fadenZiel?.eisbar ? "Getränk bestellen"
    : fadenZiel?.billard ? "Billard spielen"
    : fadenZiel?.bar3 ? "Getränk bestellen"
    : fadenZiel?.kippe ? "Kippe nehmen"
    : fadenZiel?.pult ? (istDj ? "Tablet öffnen" : djDa ? "Musik wünschen oder als DJ anstellen" : "Als DJ anmelden")
    : fadenZiel?.bar ? (meineSchicht ? "Weiter mixen oder Feierabend" : "Getränk bestellen")
    : fadenZiel?.sofa !== undefined ? "Hinsetzen"
    : fadenZiel?.klo ? { wand: "An die Wand kritzeln", becken: "Gesicht waschen", schuessel: "In die Schüssel übergeben" }[fadenZiel.klo] || null
    : fadenZiel?.umkleide ? "Umziehen"
    : fadenZiel?.fotobox ? "Vier Fotos machen"
    : fadenZiel?.flasche ? "Flasche drehen"
    : fadenZiel?.pong ? { andere: "Das andere Ende ist dran", fliegt: "Der Ball fliegt …", aus: "Gewonnen — gleich wird neu aufgebaut" }[fadenZiel.pong.zug] || "Du bist dran — ziel auf einen Becher"
    : fadenZiel?.pongHin !== undefined ? "Bierpong spielen"
    : fadenZiel?.anstossen !== undefined ? `Mit ${view?.leute.find((p) => p.id === fadenZiel.anstossen)?.name || "der Person"} anstoßen`
    : fadenZiel?.chips ? "Chips essen"
    : fadenZiel?.stange ? "An die Stange"
    : fadenZiel?.hockey !== undefined ? "Airhockey spielen"
    : fadenZiel?.anhaengen !== undefined ? `An ${view?.leute.find((p) => p.id === fadenZiel.anhaengen)?.name || "die Person"} hängen`
    : fadenZiel?.malen !== undefined ? `${view?.leute.find((p) => p.id === fadenZiel.malen)?.name || "Dem Schläfer"} ins Gesicht malen`
    : null;
  const ichSitze = Number.isInteger(view?.leute.find((p) => p.id === ich)?.sitz);
  const dingBenutzbar = DING_BENUTZBAR.has(partyPrefs.teile.ding);
  // was man gerade Gemeinsames tut: an der Stange, im Tanzkreis, in der Polonaise
  const meineFigur = view?.leute.find((p) => p.id === ich);
  const anStange = !!meineFigur?.stange;
  const amTisch = meineFigur?.hockey === 0 || meineFigur?.hockey === 1;
  const amArm = meineFigur?.arm === 0 || meineFigur?.arm === 1;
  const amGeraet = meineFigur?.geraet?.art || (darts ? "darts" : null); // Spaßraum: "darts" | "greifer" | "kicker"
  // im Wagen der Geisterbahn (ab dem Einsteigen bis zum Ausstieg): keine Knöpfe im Bild, nur das Dunkel (Runde 71).
  // Die Fahrt kommt mit pk:partyfx (meineGeister); der Saalstand kennt sie nur nach dem Betreten (Neuladen mitten in der
  // Fahrt) und wird währenddessen nicht neu geschickt — darum beides, und je Ende geprüft
  const fahrtJetzt = meineGeister || meineFigur?.geister || null;
  const serverMs = Date.now() + zeitVersatz.current;
  const inGeisterbahn = !!fahrtJetzt && serverMs >= fahrtJetzt.ein && serverMs < fahrtJetzt.bis;
  // (einmal neu zeichnen beim Einsteigen und beim Ausstieg — dazwischen ändert sich am Saalstand nichts)
  const [, setGeisterTakt] = useState(0);
  const fahrtEin = fahrtJetzt?.ein ?? null;
  const fahrtBis = fahrtJetzt?.bis ?? null;
  useEffect(() => {
    if (fahrtEin === null || fahrtBis === null) return undefined;
    const jetzt = Date.now() + zeitVersatz.current;
    const uhren = [fahrtEin, fahrtBis].filter((t) => t > jetzt).map((t) => setTimeout(() => setGeisterTakt((n) => n + 1), t - jetzt + 50));
    return () => uhren.forEach((u) => clearTimeout(u));
  }, [fahrtEin, fahrtBis]);
  // jemand im Fadenkreuz, mit dem man eine Geste machen kann (Tasten 1 bis 3)
  const zielPerson = fadenZiel?.person !== undefined ? view?.leute.find((p) => p.id === fadenZiel.person) || null : null;
  const katerNamen = kater && view ? vertauscht(view.leute) : null;
  const imKreis = !!view?.kreis?.leute.includes(ich);
  const haengtAn = Number.isInteger(meineFigur?.folgt) ? view.leute.find((p) => p.id === meineFigur.folgt)?.name || null : null;
  const kreisStand = !view?.kreis ? "keiner" : imKreis ? "drin" : "offen";
  // Tanzkreis aus dem Tänze-Rad: eröffnen, dazukommen oder verlassen
  const kreisKnopf = () => {
    cb.current.kreis(kreisStand === "drin" ? "raus" : kreisStand === "offen" ? "dazu" : "auf");
    setRadOffen(false);
    szeneRef.current?.mausFangen();
  };
  // draußen ist die Musik leiser, an einer offenen Tür lauter (den Klang selbst kann die Seite nicht verändern)
  // (während einer Durchsage läuft die Musik bei allen leiser, damit man den DJ versteht)
  // (während der eigenen Aufnahme fürs Stöhnen ist die Musik aus — sie käme sonst mit aufs Band)
  const musikLaut = party && !tonAus && !nimmtAuf ? (party.laut / 100) * (partyPrefs.laut / 100) * aussenLaut * (durchsageAktiv ? 0.3 : 1) : 0;

  let statusText = null;
  if (view && !fensterOffen) {
    if (teleskop) statusText = istTouch() ? "Teleskop · wischen: schwenken" : "Teleskop · Maus: schwenken · E, Esc oder eine Lauftaste: zurück";
    else if (istTouch()) statusText = "Wischen zum Umschauen, tippen zum Laufen · tippe aufs Pult für Musik, auf die Bar für ein Getränk, aufs Sofa zum Sitzen";
    else if (!gesperrt) statusText = "Maus frei · Klick ins Bild: wieder umschauen · M: Menü";
    // Laufen und E stehen hier bewusst nicht: Bewegung ist klar, und E zeigt das Fadenkreuz an, sobald man etwas anschaut
    else if (schlaf) statusText = null;
    else if (amTisch) statusText = istTouch() ? "Airhockey: Finger bewegt deinen Schläger · bis 7 Tore" : "Airhockey: Die Maus bewegt deinen Schläger · bis 7 Tore · Lauftaste: gehen";
    else if (amArm) statusText = "Armdrücken · Lauftaste: gehen";
    else if (amGeraet === "darts") statusText = "Darts: Maus zielt (der Punkt wackelt — je mehr du getrunken hast, desto mehr) · Klick oder Leertaste wirft · Lauftaste: gehen";
    else if (amGeraet === "greifer") statusText = "Greifautomat: Maus oder WASD fährt · Klick, E oder Leertaste: zugreifen";
    else if (amGeraet === "billard") {
      const b = billard || view?.billard;
      statusText = b && b.sieger !== null && b.sieger !== undefined ? "Billard: Spiel vorbei — gleich wird neu aufgebaut · W/S: gehen" : billardHud?.meinZug ? "Billard: Maus oder A/D zielt (Umschalt: fein) · Klick oder Leertaste halten lädt die Kraft, loslassen stößt · W/S: gehen" : `Billard: ${b?.namen?.[b.dran] || "der andere"} ist dran · W/S: gehen`;
    }
    else if (amGeraet === "kicker") statusText = "Kicker: Maus vor und zurück schiebt die Stangen · Klick oder Leertaste schießt · bis 5 Tore · Lauftaste: gehen";
    else if (amGeraet === "lukas") statusText = "Hau den Lukas: Leertaste, Klick oder E schlägt zu — je höher der Balken, desto höher der Klotz · W/S: Hammer weglegen";
    else if (amGeraet === "flipper") statusText = "Flipper: Leertaste halten und loslassen schießt die Kugel ab · A/D oder die Maustasten: Klappen · W/S: gehen";
    else if (anStange) statusText = meineFigur.stange >= 3 ? "Du tanzt im Käfig · G: Tanz wählen · Lauftaste: aussteigen" : "Du tanzt an der Stange · Lauftaste: herunterkommen";
    else if (imKreis) statusText = "Tanzkreis: Alle 12 Sekunden tanzt der Nächste in der Mitte · G: deinen Tanz für die Mitte wählen · Lauftaste: gehen";
    else if (haengtAn) statusText = `Polonaise hinter ${haengtAn} · Lauftaste: loslassen`;
    // (je Platz, was dort geht — auf dem Dach gibt es keine Chips; Runde 56)
    else if (ichSitze && SITZE[meineFigur.sitz]?.feuer) statusText = meinMarsh ? "Du sitzt am Feuer · F halten: rösten · F kurz: essen · Lauftaste: aufstehen" : "Du sitzt am Feuer · E mit Blick auf die Dose: Marshmallow nehmen · Lauftaste: aufstehen";
    else if (ichSitze && SITZE[meineFigur.sitz]?.dach) statusText = "Du sitzt in der Runde · E: Flasche drehen · Lauftaste: aufstehen";
    else if (ichSitze) statusText = "Du sitzt · E: Chips essen oder (mit Blick darauf) die Flasche drehen · Lauftaste: aufstehen";
    else if (meineFigur?.haltung === "sitzt") statusText = "Du sitzt auf dem Boden · H: hinlegen · Lauftaste: aufstehen";
    else if (meineFigur?.haltung === "liegt") statusText = "Du liegst auf dem Boden · H oder Lauftaste: aufstehen";
    // sonst (auch am Pult) steht hier nichts mehr: Was man mit einer Taste tun kann, zeigt die Hotbar als Kästen
    // (Nutzer 26.11.2026 — vorher eine lange Zeile „Q: trinken · B: abbeißen · G: Tänze · …“)
  }
  // Hotbar: am Rechner, sobald die Maus gefangen ist — nicht am Airhockey-Tisch und beim Armdrücken (dort zählt nur das Spiel)
  const hotbarDa = !!view && !fensterOffen && gesperrt && !schlaf && !istTouch() && !amTisch && !amArm && !amGeraet && !inGeisterbahn;
  const dingArt = dingBenutzbar ? Object.keys(DING).find((k) => DING[k] === partyPrefs.teile.ding) : null;

  const tagRef = (key) => (el) => {
    if (el) tagRefs.current.set(key, el);
    else tagRefs.current.delete(key);
  };

  // (Runde 85: bei verborgenem Tab steht vorn, was los ist — „Anna hat dich erwähnt“, „Du bist dran am DJ-Pult“)
  const seo = <SEO {...KELLER_SEO} title={tabMeldung ? `${tabMeldung} · ${KELLER_SEO.title}` : KELLER_SEO.title} jsonLd={spielJsonLd()} />;

  if (ohne3d) {
    return (
      <div className="flex-1 grid place-items-center p-6 text-center">
        {seo}
        <div className="sa-panel p-6 max-w-md grid gap-3">
          <h1 className="font-extrabold text-xl">Der Partykeller braucht 3D</h1>
          <p className="text-[var(--sa-dim)]">Dein Browser kann die 3D-Ansicht gerade nicht zeigen. Mit eingeschalteter Hardwarebeschleunigung klappt es meistens.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`sa-stage sa-steht${foto ? " pk-foto" : ""}${foto && partyPrefs.fotoNamen ? " pk-foto-namen" : ""}`} onPointerDownCapture={foto ? fotoMarkeZeigen : undefined}>
      {seo}
      {/* hinter dem Spielbild: hier liegen die YouTube-Player; an der LED-Wand ist das Spielbild durchsichtig */}
      {wandMoeglich.current && <div className="pk-videowand" ref={setWandEl} aria-hidden="true" />}
      <canvas ref={canvasRef} aria-label="Partykeller: Saal mit Tanzfläche, Bar und DJ-Pult" />
      <div className={`sa-tags${kater ? " pk-kater" : ""}`} aria-live="polite">
        {status === "da" && view &&
          // (beim Verstecken im Dunkeln keine Namen über Sucher und Versteckten — sie verrieten jedes Versteck; Gefundene
          // tragen ihn wieder, mit „gefunden“. Das gilt nur im Bild derer, die mitspielen: Alle anderen sehen jeden Namen
          // wie immer, mit einem kleinen „Verstecken“ daran.)
          view.leute.filter((p) => !(p.id === ich && ansicht === "ich") && !(versteckDabei(view.versteck, ich) && ["sucher", "versteckt"].includes(versteckRolle(view.versteck, p.id)))).map((p) => (
            <div key={p.id} ref={tagRef(`person:${p.id}`)} className="sa-tag" style={{ visibility: "hidden" }}>
              {sterneFlug && sterneFlug.dj === p.id && <div key={sterneFlug.nr} className="pk-sterneflug" aria-label={`${sterneFlug.wert} Sterne für den DJ`}>{"★".repeat(sterneFlug.wert)}</div>}
              {blasen[p.id] && !partyPrefs.streamer && <div className="pk-blase">{blasen[p.id].text}</div>}
              {/* farbiges Namensschild (Effekt, Runde 53): Rahmen und Name in der gewählten Farbe */}
              <div className={`sa-name${p.connected ? "" : " sa-off"}${namensFarbe(schildTeile(p)) ? (namensFarbe(schildTeile(p)) === "regenbogen" ? " pk-name-farbe pk-name-regenbogen" : " pk-name-farbe") : ""}`} style={namensFarbe(schildTeile(p)) && namensFarbe(schildTeile(p)) !== "regenbogen" ? { "--pk-name": namensFarbe(schildTeile(p)) } : undefined}>
                <span className="sa-chip" style={{ background: skinColor(normalizeSkin(p.skin, p.id)) }} />
                {/* Kater-Brille: bei den anderen steht der Name des Nächsten */}
                <span>{katerNamen && p.id !== ich ? katerNamen.get(p.id) : p.name}</span>
                {p.id === ich && <small>du</small>}
                {/* Betreiber (Runde 74): Abzeichen in Rot oder Schatten — gewählt in der Umkleide */}
                {p.admin && <BetreiberAbzeichen art={betreiberArt(schildTeile(p))} />}
                {/* VIP mit Stufe nach Monaten (Runde 60): das Abzeichen wechselt mit der Stufe */}
                {p.vip && !p.admin && <small className="pk-vip pk-vip-stufe"><VipAbzeichen stufe={p.vipStufe || 1} gross={15} /><span>VIP</span></small>}
                {p.pass && !p.admin && <small>Pass</small>}
                {p.id === view.hostId && <Crown size={12} aria-label="Gastgeber" className="text-[var(--sa-messing)]" />}
                {p.id === party?.dj && <small>DJ</small>}
                {versteckDabei(view.versteck, ich) && versteckRolle(view.versteck, p.id) === "gefunden" && <small className="pk-vs-gefunden">gefunden</small>}
                {versteckLaeuft(view.versteck) && !versteckDabei(view.versteck, ich) && versteckRolle(view.versteck, p.id) && <small title="spielt gerade Verstecken im Dunkeln">Verstecken</small>}
                {sprachIds.has(p.id) && p.connected && <Mic size={13} aria-label={spricht.has(p.id) ? "spricht gerade" : "Mikrofon an"} className={spricht.has(p.id) ? "pk-spricht" : "pk-mikro"} />}
                {!p.connected && <small>weg</small>}
              </div>
            </div>
          ))}
        {status === "da" && view && (
          <div ref={tagRef("npc:bar")} className="sa-tag" style={{ visibility: "hidden" }}>
            {npcSpruch.bar && <div className="pk-blase">{npcSpruch.bar}</div>}
            <div className="sa-name">Barkeeper</div>
          </div>
        )}
        {status === "da" && view && (
          <div ref={tagRef("npc:tuer")} className="sa-tag" style={{ visibility: "hidden" }}>
            {steherSpruch && <div className="pk-blase">{steherSpruch}</div>}
            <div className="sa-name">Türsteher</div>
          </div>
        )}
        {status === "da" && view && (
          <div ref={tagRef("npc:doener")} className="sa-tag" style={{ visibility: "hidden" }}>
            {npcSpruch.doener && <div className="pk-blase">{npcSpruch.doener}</div>}
            <div className="sa-name">Dönermann</div>
          </div>
        )}
      </div>

      <div className="sa-hud">
        {/* Runde 85: Foto-Modus — nur diese Marke bleibt, kurz (am Handy mit Knopf zum Beenden) */}
        {foto && (
          <div className={`pk-foto-marke${fotoMarke ? "" : " weg"}`} role="status">
            <span>Foto-Modus</span>
            {istTouch() ? (
              <button type="button" onClick={() => setFoto(false)}>Foto-Modus aus</button>
            ) : (
              <span><kbd>O</kbd> zurück</span>
            )}
          </div>
        )}
        {/* Leiste oben links: nur noch am Handy (seit Runde 53, Nutzer 29.11.2026: „oben links das Menü könnte man
            entfernen, da man dort eh nicht wirklich zugreifen kann außer mit zweimal Esc“) — am Rechner öffnet M das Menü,
            Saal-Code und Einladen stehen dort im ersten Reiter „Leute“, die Tänze in der Leiste unten (G) */}
        {view && istTouch() && (
          <div className="sa-panel sa-roombar">
            <span className="sa-code" title={view.oeffentlich ? "Öffentlich: steht in der Liste, jeder kann dazukommen" : "Nur mit Link"}>{partyPrefs.streamer ? "•••••" : view.code}</span>
            <button type="button" className="sa-btn sa-btn-sm" onClick={einladen} title="Link kopieren">
              {kopiert ? <Check size={14} /> : <Link2 size={14} />}<span>{kopiert ? "Kopiert" : "Einladen"}</span>
            </button>
            <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost" onClick={() => setMenueOffen(true)} title="Menü: Ton, Bild, Blob umziehen, Leute (Taste M)">
              <Menu size={14} /><span>Menü</span>
            </button>
            <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost" onClick={() => setRadOffen((o) => !o)} title="Tänze (Taste G)" aria-expanded={radOffen}>
              <Music size={14} /><span>Tänze</span>
            </button>
            {sprachAn && (
              <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost" onClick={() => setStimmRadOffen((o) => !o)} aria-expanded={stimmRadOffen}>
                <Mic size={14} /><span>Stimme</span>
              </button>
            )}
            <span className="sa-sep" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5 px-1 text-sm text-[var(--sa-dim)]" title={`Im Partykeller (höchstens ${view.max})`}>
              <Users size={14} />{view.leute.length}/{view.max}
            </span>
          </div>
        )}

        {statusText && (
          <div className={`sa-panel sa-status${hotbarDa ? " pk-status-hoch" : ""}`}>
            <span>{statusText}</span>
            {/* Maus frei (Esc): das Menü auch per Klick — Esc öffnet es nicht mehr (Runde 60) */}
            {!gesperrt && !istTouch() && !teleskop && (
              <button type="button" className="sa-btn sa-btn-sm sa-btn-ghost pk-status-menue" style={{ pointerEvents: "auto", marginLeft: 10 }} onClick={() => setMenueOffen(true)} title="Menü: Leute, Ton, Bild, Aussehen (Taste M)">
                <Menu size={14} /><span>Menü</span>
              </button>
            )}
          </div>
        )}

        {hotbarDa && (
          <Hotbar
            glas={meinGlas}
            doener={meinDoener}
            speise={meineSpeise}
            ding={dingArt ? { art: dingArt, name: TEILE.ding[partyPrefs.teile.ding - 1] } : null}
            uebel={rauschJetzt(meinRausch, Date.now() + zeitVersatz.current) >= 3}
            dj={istDj}
            sagt={sagt}
            stab={partyPrefs.stab ? STAEBE[partyPrefs.stab - 1] : null}
            haltung={meineFigur?.haltung || null}
            schicht={meineSchicht}
            stimme={effekt(filterFuer(partyPrefs.stimmFilter, binVip))}
          />
        )}

        {/* Teleskop (Dach, Runde 55): runde Blende wie durchs Okular */}
        {teleskop && <div className="pk-teleskop" aria-hidden="true" />}
        {gesperrt && !fensterOffen && !siehtVorn && (
          <div className={`sa-faden${zielText || zielPerson ? " sa-faden-ziel" : ""}`} aria-hidden="true">
            <i />
            {!zielText && zielPerson && !frage && (
              <span className="pk-faden-zwei">
                {zweiFuer(zielPerson).map((z) => (
                  <React.Fragment key={z.id}>
                    <kbd>{z.taste}</kbd>
                    <em>{z.name}</em>
                  </React.Fragment>
                ))}
              </span>
            )}
            {zielText && (
              <span>
                <kbd>E</kbd>
                {zielText}
              </span>
            )}
          </div>
        )}

        {/* (der große Hinweis „Q Trinken“ ist seit 26.11.2026 ein Kasten in der Hotbar, mit den Schlucken als Zahl) */}

        {party?.video && view && !umkleide && (
          <PartyMusik
            video={party.video}
            wechsel={party.wechsel}
            blende={party.blende}
            naechstesDa={party.wuensche.length > 0}
            laut={musikLaut}
            erlaubt={partyPrefs.musik}
            istDj={istDj}
            serverJetzt={serverJetzt}
            onErlauben={() => partyPrefsAendern({ musik: true })}
            onTitel={(nr, titel) => partySenden({ art: "titel", nr, titel })}
            onEnde={(nr) => partySenden({ art: "ende", nr })}
            onAusklang={(nr) => partySenden({ art: "ausklang", nr })}
            kommende={party.wuensche}
            onGesperrt={(m) => socketRef.current?.emit("pk:party", { art: "gesperrt", ...m })}
            onDauer={(nr, sek) => setDauer({ nr, sek })}
            onVersatz={(ms) => {
              tonVersatz.current = ms;
              szeneRef.current?.setTonVersatz(ms);
            }}
            wandEl={wandMoeglich.current && partyPrefs.videoWand ? wandEl : null}
            laufRef={wandLauf}
            wandEcken={() => {
              const e = szeneRef.current?.videoEcken() || null;
              return [e, e]; // beide Decks am selben Fleck: das hörbare liegt vorn
            }}
            onWand={(belegt) => szeneRef.current?.videoWand(belegt[0] || belegt[1])}
          />
        )}

        {/* Karaoke: das Lied der Kabine, in der man steht (eigener Player; die Saalmusik ist dort still) */}
        {meineKabine >= 0 && kabinen[meineKabine] && view && !umkleide && (
          <KaraokeBild
            key={meineKabine}
            video={kabinen[meineKabine]}
            laut={tonAus ? 0 : partyPrefs.laut / 100}
            erlaubt={partyPrefs.musik}
            serverJetzt={serverJetzt}
            onErlauben={() => partyPrefsAendern({ musik: true, gefragt: true })}
            onTitel={(nr, titel) => senden("pk:kabine", { art: "titel", nr, titel })}
            onEnde={(nr) => senden("pk:kabine", { art: "ende", nr })}
            wandEl={wandMoeglich.current ? wandEl : null}
            laufRef={karaokeLauf}
            ecken={() => szeneRef.current?.karaokeEcken(meineKabine) || null}
            onLoch={(an) => szeneRef.current?.karaokeLoch(an ? meineKabine : -1)}
          />
        )}
        {casinoOffen && view && (
          <CasinoPanel
            spiel={casinoOffen}
            touch={istTouch()}
            casino={casino}
            du={view.du}
            leute={view.leute}
            jetzt={() => Date.now() + zeitVersatz.current}
            schulter={partyPrefs.teile.schulter || 0}
            onAktion={(daten) =>
              new Promise((fertig) => {
                socketRef.current?.emit("pk:casino", daten, (res) => {
                  if (res && !res.ok && res.error) hinweis(res.error);
                  fertig(res || null);
                });
              })
            }
            onSchulter={(nr) => partyPrefsAendern({ teile: { ...partyPrefs.teile, schulter: nr } })}
            onZu={() => weiter(() => setCasinoOffen(null))}
          />
        )}
        {imCasinoJetzt && !casinoOffen && Number.isFinite(casino?.jetons) && <CasinoJetons jetons={casino.jetons} pleiteAb={casino.pleiteAb} jetzt={() => Date.now() + zeitVersatz.current} />}
        {ladenOffen && view && (
          <LadenHaus
            partyPrefs={partyPrefs}
            onPartyPrefs={partyPrefsAendern}
            vip={binVip}
            admin={!!view.admin}
            onVip={() => {
              try {
                sessionStorage.setItem("partykeller.menue", "vip");
              } catch { /* nicht gemerkt */ }
              setLadenOffen(false);
              setMenueOffen(true);
            }}
            onUmkleide={() => {
              setLadenOffen(false);
              umziehen();
            }}
            onAnprobieren={(platz, nr) => {
              setLadenOffen(false);
              szeneRef.current?.umdrehen(); // (mit dem Rücken zur Theke — sonst ist vor einem kein Platz für die Kamera)
              umziehen();
              setUmkleideStart({ platz, nr });
            }}
            onZu={() => weiter(setLadenOffen)}
          />
        )}
        {taxiOffen && view && (
          <TaxiWahl
            liste={taxiListe}
            hier={view.code}
            onFahren={(code) => {
              setTaxiOffen(false);
              zuSaal(code);
            }}
            onUebersicht={() => {
              setTaxiOffen(false);
              navigate("/partykeller");
            }}
            onZu={() => {
              setTaxiOffen(false);
              szeneRef.current?.mausFangen();
            }}
          />
        )}
        {tafelOffen && view && (
          <VersteckTafel
            v={view.versteck || null}
            ich={view.du}
            namen={new Map(view.leute.map((p) => [p.id, p.name]))}
            onAktion={(art) => {
              cb.current.versteck(art);
              // (gestartet oder eröffnet: die Tafel geht zu — beim Starten geht ohnehin das Licht aus)
              if (art === "starten" || art === "schliessen") {
                setTafelOffen(false);
                szeneRef.current?.mausFangen();
              }
            }}
            onZu={() => {
              setTafelOffen(false);
              szeneRef.current?.mausFangen();
            }}
          />
        )}
        {aufzugOffen !== null && view && (
          <AufzugWahl
            hier={aufzugOffen}
            onWahl={(ebene) => cb.current.aufzugZiel(ebene)}
            onZu={() => {
              setAufzugOffen(null);
              szeneRef.current?.mausFangen();
            }}
          />
        )}
        {karaokeOffen !== null && view && (
          <KaraokeWahl
            name={KABINEN[karaokeOffen]?.name || "Kabine"}
            video={kabinen[karaokeOffen] || null}
            sprachAn={sprachAn}
            onLied={(link) => senden("pk:kabine", { art: "lied", link })}
            onStopp={() => senden("pk:kabine", { art: "stopp" })}
            onZu={() => {
              setKaraokeOffen(null);
              szeneRef.current?.mausFangen();
            }}
          />
        )}

        {pultOffen && party && view && (
          <PartyPult
            party={party}
            verbunden={status === "da"}
            balken={szeneRef.current?.netzBalken?.() ?? 3}
            ich={ich}
            vip={binVip}
            onEvent={(art, mehr) => senden("pk:event", { ...mehr, art })}
            istDj={istDj}
            djDa={djDa}
            musikErlaubt={partyPrefs.musik}
            sammlungNr={sammlungNr}
            dauer={dauer && party.video && dauer.nr === party.video.nr ? dauer.sek : 0}
            serverJetzt={serverJetzt}
            taktJetzt={taktJetzt}
            senden={partySenden}
            meineStimmen={meineStimmen}
            onAbstimmen={abstimmen}
            meineSterne={meineSterne}
            onSterne={bewerte}
            djAdmin={djAdmin}
            lichtshow={{ aufnahme: aufnahme && party?.video && aufnahme.nr === party.video.nr ? aufnahme.n : null, gespeichert: party?.video ? ladeShow(party.video.id)?.length || 0 : 0, laeuft: party?.lichtshow?.schritte || 0 }}
            onShow={showAktion}
            blitzGedaempft={!!partyPrefs.blitz}
            onBlitzVoll={() => partyPrefsAendern({ blitz: false })}
            saalEvent={() => cb.current.saalEvent}
            onTipp={() => cb.current.tipp()}
            onZu={() => weiter(setPultOffen)}
          />
        )}

        {stimmRadOffen && view && (
          <StimmRad
            klein={istTouch()}
            aktuell={partyPrefs.stimmFilter}
            vip={binVip}
            sprachAn={sprachAn}
            test={mikroTest}
            onWahl={stimmWahl}
            onVip={stimmRadVip}
            onSprach={() => sprachSchalten(true)}
            onTest={mikroTestSchalten}
            onZu={() => weiter(setStimmRadOffen)}
          />
        )}
        {radOffen && view && <TanzRad klein={istTouch()} aktuell={meinTanz} tempo={meinTempo} onTempo={tempoWahl} onWahl={tanzen} onVorschau={(id) => szeneRef.current?.tanzVorschau(id)} kreis={kreisStand} onKreis={kreisKnopf} onZu={() => weiter(setRadOffen)} haltung={meineFigur?.haltung || null} onHaltung={(art) => { cb.current.haltung(art); weiter(setRadOffen); }} />}
        {kleiderOffen && view && (
          <PartyUmkleide
            partyPrefs={partyPrefs}
            onPartyPrefs={partyPrefsAendern}
            admin={!!view.admin}
            vip={binVip}
            monate={view.vip ? vipMonate : 0}
            skin={blobSkin}
            onBlob={blobSetzen}
            andenken={new Set(view.andenken || [])}
            geschenke={new Set(view.geschenke || [])}
            onOutfit={outfitAnziehen}
            start={umkleideStart}
            onProbe={anprobieren}
            onVip={() => {
              // die Umkleide schließen und das Menü beim Reiter „VIP“ öffnen
              try {
                sessionStorage.setItem("partykeller.menue", "vip");
              } catch { /* nicht gemerkt */ }
              if (umkleideVorn.current) szeneRef.current?.setVorn(false);
              umkleideVorn.current = false;
              setKleiderOffen(false);
              setMenueOffen(true);
            }}
            onZu={() => {
              if (umkleideVorn.current) szeneRef.current?.setVorn(false);
              umkleideVorn.current = false;
              weiter(setKleiderOffen);
            }}
          />
        )}
        {/* einmal beim ersten Betreten: mit oder ohne Musik? (YouTube wird erst nach dieser Zusage geladen) */}
        {musikFrage && (
          <div className="sa-menue-hintergrund">
            <div className="pk-tanz-kasten pk-musikfrage" role="dialog" aria-modal="true" aria-label="Musik einschalten?">
              <b>Musik einschalten?</b>
              <span>Im Partykeller läuft, was der DJ auflegt — als YouTube-Video. Dafür lädt die Seite den Player von YouTube; dabei gehen Daten an Google.</span>
              <div className="pk-foto-knoepfe">
                <button type="button" className="sa-btn" autoFocus onClick={() => musikAntwort(true)}>
                  <span>Mit Musik</span><kbd>Enter</kbd>
                </button>
                <button type="button" className="sa-btn sa-btn-ghost" onClick={() => musikAntwort(false)}>
                  <span>Ohne Musik</span><kbd>Esc</kbd>
                </button>
              </div>
              <small>Das lässt sich im Menü unter „Ton“ jederzeit ändern.</small>
            </div>
          </div>
        )}

        {barOffen && view && (() => {
          // an der großen Bar (nicht Bar 2/3, Eisbar, Festwiese): wer Schicht hat, Cocktail-Sorten, „Schicht übernehmen“
          const sz = szeneRef.current;
          const ort = sz?.aufWiese?.() ? "wiese" : sz?.inEisbar?.() ? "eis" : null;
          const amTresen = !ort && (typeof sz?.anSchichtBar === "function" ? sz.anSchichtBar() : true);
          const namen = (schicht?.leute || []).map((l) => view.leute.find((p) => p.id === l.id)?.name).filter(Boolean);
          return <BarKarte ort={ort} letztes={letztesGetraenk} onWahl={bestellen} onZu={() => weiter(setBarOffen)} tresen={amTresen ? { namen, frei: (schicht?.leute.length || 0) < SCHICHT.max, onSchicht: schichtAn } : null} />;
        })()}
        {budeOffen && view && <BudenKarte was={budeOffen} onWahl={(sorte) => budeHolen(budeOffen, sorte)} onZu={() => weiter(setBudeOffen)} />}
        {tresenDa && view && (
          <SchichtKarte gedient={schicht?.leute.find((l) => l.id === view.du)?.gedient || 0} onWeiter={() => weiter(setTresenOffen)} onFeierabend={schichtAus} />
        )}
        {abrechnung && (
          <SchichtAbrechnung
            a={abrechnung}
            onZu={() => {
              setAbrechnung(null);
              szeneRef.current?.mausFangen();
            }}
          />
        )}
        {fotoStand && (
          <div className={`pk-foto-lauf${fotoStand.blitz ? " pk-foto-blitz" : ""}`} aria-live="polite">
            {fotoStand.zaehler !== null && <b>{fotoStand.zaehler}</b>}
            <span>Bild {Math.min(4, fotoStand.nr + (fotoStand.zaehler !== null ? 1 : 0))} von 4</span>
          </div>
        )}
        {fotoBild && <FotoStreifen bild={fotoBild} onZu={() => weiter(() => setFotoBild(null))} />}
        {kritzelOffen && <KritzelWand striche={kritzel} onStrich={(punkte, farbe, dick) => senden("pk:kritzeln", { punkte, farbe, dick })} onZu={() => weiter(setKritzelOffen)} />}

        {/* Am Handy gibt es keine Tasten: Trinken, Chips und Aufstehen als Knöpfe */}
        {view && !fensterOffen && !schlaf && istTouch() && (
          <div className="pk-hand">
            {zweiZiel !== null && zweiFuer(view.leute.find((p) => p.id === zweiZiel)).map((z) => <button key={z.id} type="button" className="sa-btn" onClick={() => cb.current.zwei(z.id, zweiZiel)}><span>{z.name}</span></button>)}
            {zweiZiel !== null && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => setZweiZiel(null)}><span>Doch nicht</span></button>}
            {amArm && <button type="button" className="sa-btn" onClick={() => cb.current.arm({ art: "druck", taste: 0 })}><span>Links</span></button>}
            {amArm && <button type="button" className="sa-btn" onClick={() => cb.current.arm({ art: "druck", taste: 1 })}><span>Rechts</span></button>}
            {amArm && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => cb.current.arm({ art: "ab" })}><span>Tisch verlassen</span></button>}
            {!amArm && zweiZiel === null && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => setSagOffen(true)}><span>Sagen</span></button>}
            {!ichSitze && !anStange && !amTisch && !amArm && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => szeneRef.current?.springe()}><span>Springen</span></button>}
            {anStange && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => cb.current.stange(false)}><span>Herunter</span></button>}
            {amTisch && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => cb.current.hockey({ art: "ab" })}><span>Tisch verlassen</span></button>}
            {amGeraet === "darts" && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => szeneRef.current?.dartsAus()}><span>Aufhören</span></button>}
            {amGeraet === "billard" && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => cb.current.billard({ art: "ab" })}><span>Tisch verlassen</span></button>}
            {amGeraet === "kicker" && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => cb.current.kicker({ art: "ab" })}><span>Kicker verlassen</span></button>}
            {amGeraet === "greifer" && <button type="button" className="sa-btn" onClick={() => cb.current.greifer({ art: "los" })}><span>Zugreifen</span></button>}
            {amGeraet === "flipper" && (
              <button type="button" className="sa-btn" onPointerDown={() => szeneRef.current?.flipperZiehen(true)} onPointerUp={() => szeneRef.current?.flipperZiehen(false)} onPointerLeave={() => szeneRef.current?.flipperZiehen(false)}>
                <span>Abschuss (halten)</span>
              </button>
            )}
            {amGeraet === "flipper" && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => cb.current.flipper({ art: "ab" })}><span>Flipper verlassen</span></button>}
            {imKreis && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => cb.current.kreis("raus")}><span>Kreis verlassen</span></button>}
            {haengtAn && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => cb.current.folgen(null)}><span>Loslassen</span></button>}
            {dingBenutzbar && <button type="button" className="sa-btn" onClick={() => cb.current.ding()}><span>{TEILE.ding[partyPrefs.teile.ding - 1]}</span></button>}
            {meinDoener > 0 && <button type="button" className="sa-btn" onClick={() => cb.current.doener("biss")}><span>Abbeißen</span></button>}
            {/* Dach (Runde 55): Marshmallow rösten (gedrückt halten) und essen; aus dem Teleskop zurück */}
            {meinMarsh && (
              <button type="button" className="sa-btn" onPointerDown={() => cb.current.marsh("halten")} onPointerUp={() => cb.current.marsh("los")} onPointerLeave={() => cb.current.marsh("los")}>
                <span>Rösten (halten)</span>
              </button>
            )}
            {meinMarsh && <button type="button" className="sa-btn" onClick={() => cb.current.marsh("essen")}><span>Marshmallow essen</span></button>}
            {teleskop && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => szeneRef.current?.teleskopZu()}><span>Zurück</span></button>}
            {meinGlas && <button type="button" className="sa-btn" onClick={() => cb.current.schluck()}><span>Trinken</span></button>}
            {/* (Chips nur auf den Sofas im Saal — auf dem Dach gibt es keine; Runde 55) */}
            {ichSitze && !SITZE[view?.leute.find((p) => p.id === ich)?.sitz]?.dach && <button type="button" className="sa-btn" onClick={() => cb.current.essen()}><span>Chips</span></button>}
            {ichSitze && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => cb.current.aufstehen()}><span>Aufstehen</span></button>}
            {meineFigur?.bett && !meineFigur.fessel && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => cb.current.bett(false)}><span>Aufstehen</span></button>}
            {meineFigur?.haltung && <button type="button" className="sa-btn sa-btn-ghost" onClick={() => cb.current.haltung(null)}><span>Aufstehen</span></button>}
            {meineFigur?.fessel && <button type="button" className="sa-btn" onClick={() => cb.current.ruetteln()}><span>Rütteln</span></button>}
          </div>
        )}

        {/* Chat-Verlauf: frische Sätze 14 Sekunden lang, beim Tippen die letzten acht. Im Streamer-Modus aus (wie die Blasen). */}
        {view && !partyPrefs.streamer && !fensterOffen && (() => {
          const jetzt = Date.now();
          const zeilen = sagOffen ? chat.slice(-8) : chat.filter((z) => jetzt - z.t < CHAT_ZEIGT_MS).slice(-5);
          if (!zeilen.length) return null;
          return (
            <div className="pk-chat" aria-live="polite" aria-label="Chat">
              {zeilen.map((z) => {
                // Runde 85: Kommen und Gehen grau, ohne Namen davor
                if (z.system) return <p key={z.nr} className="pk-chat-system">{z.text}</p>;
                const p = view.leute.find((q) => q.id === z.id);
                return (
                  <p key={z.nr} className={z.du ? "pk-chat-du" : undefined}>
                    <b style={{ color: p ? skinColor(normalizeSkin(p.skin, p.id)) : undefined }}>{z.id === view.du ? "Du" : p?.name || "Jemand"}</b>
                    <span>{z.text}</span>
                  </p>
                );
              })}
            </div>
          );
        })()}
        {sagOffen && view && <Sprechfeld onSenden={(text) => cb.current.sagen(text)} onZu={() => weiter(setSagOffen)} />}
        {frage && view && !fensterOffen && (
          <div className="sa-panel pk-frage" role="status">
            <span>{`${view.leute.find((p) => p.id === frage.von)?.name || "Jemand"} ${ZWEI.find((z) => z.id === frage.art)?.frage || (frage.art === "fesseln" ? "will dich mit Handschellen ans Bett fesseln" : "")}`}</span>
            {istTouch() ? (
              <button type="button" className="sa-btn" onClick={() => cb.current.ja()}><span>Mitmachen</span></button>
            ) : (
              <small><kbd>E</kbd><span>mitmachen</span></small>
            )}
          </div>
        )}
        {amArm && arm && !fensterOffen && <ArmAnzeige arm={arm} namen={arm.sp.map((id) => view?.leute.find((p) => p.id === id)?.name || "")} versatz={zeitVersatz.current} touch={istTouch()} />}

        {amTisch && hockey && !fensterOffen && (
          <div className="sa-panel pk-hockey" role="status">
            <b style={{ color: "#19d3c5" }}>{hockey.tore[0]}</b>
            <span>:</span>
            <b style={{ color: "#ff3f9e" }}>{hockey.tore[1]}</b>
            <small>{hockey.phase === "ende" ? `${hockey.namen[hockey.sieger] || "?"} gewinnt — gleich Revanche` : hockey.phase === "ueben" ? "Übung: Ein Gegner fehlt, Tore zählen nicht" : `${hockey.namen[0] || "?"} gegen ${hockey.namen[1] || "?"}`}</small>
          </div>
        )}

        {amGeraet === "lukas" && meineFigur?.geraet && !fensterOffen && <LukasMesser ab={meineFigur.geraet.ab} seed={meineFigur.geraet.seed} versatz={zeitVersatz} />}
        {status === "da" && view?.versteck && <VersteckHud v={view.versteck} ich={view.du} namen={new Map(view.leute.map((p) => [p.id, p.name]))} versatz={zeitVersatz} pfiffAb={pfiffAb} />}

        {schiessHud && !fensterOffen && (
          <div className="sa-panel pk-spiel" role="status">
            <b>
              {schiessHud.punkte} Punkte · Schuss {schiessHud.schuss}/{schiessHud.max} · {schiessHud.rest} s
            </b>
            <small>Klick oder Leertaste: schießen · Enten 1, Sterne 2, Scheiben 3, goldene Enten 5 · ab 12 Punkten ein Kuscheltier</small>
          </div>
        )}
        {bulleHud && !fensterOffen && (
          <div className="sa-panel pk-bulle" role="status">
            <b>{bulleHud.sek.toFixed(1).replace(".", ",")} s</b>
            <div className={"pk-bulle-kreis" + (bulleHud.rasend ? " rasend" : "")} aria-label="Gleichgewicht">
              <i style={{ left: 50 + bulleHud.g.x * 50 + "%", top: 50 - bulleHud.g.y * 50 + "%" }} />
            </div>
            <small>WASD: Gewicht verlagern, Punkt in der Mitte halten · Leertaste: absteigen</small>
          </div>
        )}

        {amGeraet === "darts" && darts && !fensterOffen && (
          <div className="sa-panel pk-spiel" role="status">
            <div className="pk-spiel-pfeile">
              {[0, 1, 2].map((i) => (
                <span key={i} className={darts.pfeile[i] ? "an" : ""}>{darts.pfeile[i] ? (darts.pfeile[i].p ? `${darts.pfeile[i].feld} · ${darts.pfeile[i].p}` : "daneben") : `Pfeil ${i + 1}`}</span>
              ))}
            </div>
            <b>{darts.summe}</b>
            <small>{darts.pfeile.length === 3 ? "Runde vorbei — der nächste Wurf beginnt eine neue" : "Punkte in dieser Runde"}</small>
          </div>
        )}
        {amGeraet === "flipper" && flipperHud && !fensterOffen && (
          <div className="sa-panel pk-spiel pk-spiel-seite" role="status">
            <b>{flipperHud.punkte.toLocaleString("de-DE")}</b>
            <small>
              {flipperHud.ende
                ? "Spiel vorbei — Leertaste oder E: neues Spiel"
                : `Kugel ${flipperHud.nr} von 3${flipperHud.mal > 1 ? ` · Punkte × ${flipperHud.mal}` : ""}${flipperHud.imLauf ? " · Leertaste halten und loslassen" : ""}`}
            </small>
            {flipperHud.imLauf && !flipperHud.ende && (
              <div className="pk-flipper-kraft" aria-label="Kraft des Abschusses">
                <i style={{ width: Math.round(flipperHud.kraft * 100) + "%" }} />
              </div>
            )}
          </div>
        )}
        {amGeraet === "billard" && (billard || view?.billard) && !fensterOffen && (() => {
          const b = billard || view.billard;
          const name = (i) => b.namen?.[i] || (b.plaetze?.[i] === null ? "frei" : "?");
          return (
            <div className="sa-panel pk-spiel pk-spiel-seite" role="status">
              <b>{b.punkte?.[0] ?? 0} : {b.punkte?.[1] ?? 0}</b>
              <small>
                {b.sieger === -1 ? "Unentschieden" : b.sieger === 0 || b.sieger === 1 ? `${name(b.sieger)} gewinnt` : `${name(0)} gegen ${name(1)} · ${(b.k || []).filter((q, i) => i > 0 && !q.drin).length} Kugeln übrig`}
              </small>
              {billardHud?.kraft !== null && billardHud?.kraft !== undefined && (
                <div className="pk-flipper-kraft" aria-label="Kraft des Stoßes">
                  <i style={{ width: Math.round(billardHud.kraft * 100) + "%" }} />
                </div>
              )}
            </div>
          );
        })()}
        {amGeraet === "kicker" && kicker && !fensterOffen && (
          <div className="sa-panel pk-hockey" role="status">
            <b style={{ color: "#19d3c5" }}>{kicker.t?.[0] ?? 0}</b>
            <span>:</span>
            <b style={{ color: "#ff3f9e" }}>{kicker.t?.[1] ?? 0}</b>
            <small>{kicker.ph === "ende" ? `${kicker.sg === kicker.bot ? "Der Automat" : kicker.n?.[kicker.sg] || "?"} gewinnt — gleich Revanche` : `${kicker.bot === 0 ? "Automat" : kicker.n?.[0] || "?"} gegen ${kicker.bot === 1 ? "Automat" : kicker.n?.[1] || "?"}`}</small>
          </div>
        )}

        {schlaf && view && (
          <div className="pk-schlaf" role="status">
            <b>Du bist eingeschlafen</b>
            <span>Du wachst auf, sobald dein Rausch etwas nachgelassen hat. Bis dahin kann dir jeder ins Gesicht malen.</span>
          </div>
        )}

        {menueOffen && view && (
          <KellerMenue
            view={view}
            teileVon={schildTeile}
            verbunden={status === "da"}
            balken={szeneRef.current?.netzBalken?.() ?? 3}
            djId={party?.dj ?? null}
            party={party}
            meineStimmen={meineStimmen}
            onAbstimmen={abstimmen}
            meineSterne={meineSterne}
            onSterne={bewerte}
            onParty={(daten) => senden("pk:party", daten)}
            onPult={() => {
              setMenueOffen(false);
              cb.current.pult();
            }}
            djAdmin={djAdmin}
            link={link}
            kopiert={kopiert}
            mausTempo={mausTempo}
            onMausTempo={mausTempoAendern}
            partyPrefs={partyPrefs}
            onPartyPrefs={partyPrefsAendern}
            rausch={rauschJetzt(meinRausch, serverJetzt())}
            onUmziehen={umziehen}
            onName={nameAendern}
            onEinladen={einladen}
            onKicken={(id) => senden("pk:kicken", { person: id })}
            onSecurity={(id) => cb.current.security(id)}
            onAdmin={(art, mehr) => senden("pk:admin", { art, ...mehr })}
            toene={toene}
            onToene={toeneAendern}
            onEvent={(art, mehr) => senden("pk:event", { ...mehr, art })}
            abfahrt={flugUnten && !!flugJetzt(party?.flug, serverJetzt())}
            flugArt={(() => {
              // Runde 46: was gerade läuft — das Menü zeigt die Extras eines Ereignisses nur währenddessen
              // (party?.: nach einem Saalwechsel kommt der Saal vor der Musik an — war das Menü offen, stürzte die Seite ab)
              const f = flugJetzt(party?.flug, serverJetzt());
              return !f ? null : f.bahn ? "bahn" : f.kipp ? "kipp" : f.unten ? "unten" : f.oben ? "oben" : "unterwegs";
            })()}
            sprach={{ an: sprachAn, stumm: sprachStumm, laut: stimmLaut, ids: sprachIds, spricht, test: mikroTest, haelt: pttHaelt, pegel: () => sprachRef.current?.pegel() || 0, torOffen: () => sprachRef.current?.torOffen() !== false, geraete: mikroGeraete }}
            onMikroTest={mikroTestSchalten}
            onStimme={(daten) => socketRef.current?.emit("pk:stimme", { daten }, (res) => res && !res.ok && res.error && hinweis(res.error))}
            onAufnahme={setNimmtAuf}
            onSprach={sprachWahl}
            onSprachStumm={setSprachStumm}
            onStimmLaut={stimmLautAendern}
            onZu={() => weiter(setMenueOffen)}
            karte={karteFragen.current}
            onGehe={geheHin}
            onFeststecken={feststecken}
            hinweisVerlauf={hinweisVerlauf}
            handy={istTouch()}
            holeVerlauf={holeVerlauf}
            foto={foto}
            onFoto={fotoSchalten}
            onStimmRad={() => {
              setMenueOffen(false);
              setStimmRadOffen(true);
            }}
          />
        )}

        {/* Sprachchat läuft: immer sichtbar, ob das eigene Mikrofon offen ist */}
        {sprachAn && (
          <MikroKnopf
            stumm={sprachStumm}
            ptt={partyPrefs.ptt}
            haelt={pttHaelt}
            taste={partyPrefs.pttTaste.name}
            test={mikroTest}
            spricht={spricht.has(ich)}
            pegel={() => sprachRef.current?.pegel() || 0}
            onStumm={() => setSprachStumm((s) => !s)}
            onHalten={setPttHaelt}
          />
        )}

        {/* Durchsage des DJs: solange sie läuft, steht oben, wer spricht */}
        {durchsageAktiv && (
          <div className={`sa-panel pk-durchsage${ichSage ? " ich" : ""}`} role="status">
            <Megaphone size={16} aria-hidden="true" />
            <span>{ichSage ? "Du machst eine Durchsage — alle hören dich" : `Durchsage von ${party.djName || "dem DJ"}`}</span>
          </div>
        )}

        {/* Geschenk vom Betreiber (Runde 69): nur bei der Person, die es bekommt — seit Runde 75 ein Fenster mittig */}
        {geschenkKarte && (
          <GeschenkKarte
            key={geschenkKarte.nr}
            stueck={geschenkKarte.stueck}
            grund={geschenkKarte.grund}
            dauerhaft={geschenkKarte.dauerhaft}
            von={geschenkKarte.von}
            szene={szeneRef.current}
            onZu={() => weiter(() => setGeschenkKarte(null))}
            onDanke={dankeSagen}
          />
        )}

        {/* Bon der Barkeeper-Schicht (Runde 82): Bestellungen und Rezept am linken Rand, solange man hinter der Bar steht */}
        {meineSchicht && view && !fensterOffen && (
          <SchichtBon schicht={schicht} ich={view.du} leute={view.leute} jetzt={serverJetzt} mix={mixStand} ergebnis={schichtErgebnis} touch={istTouch()} tastenAn onErgebnisZu={() => setSchichtErgebnis(null)} />
        )}
        <div className="sa-toasts">
          {hinweise.map((h) => (
            <div key={h.id} className="sa-panel sa-toast">{h.text}</div>
          ))}
          {status === "getrennt" && <div className="sa-panel sa-toast">Verbindung weg — verbinde neu …</div>}
        </div>

        {umkleide && <Umkleide entwurf={umkleide} onAendern={umkleideAendern} onFertig={umkleideFertig} onAbbrechen={umkleideAbbrechen} />}

        {/* Eingang (Runde 66): Gästeliste, Einlass, Fehler — deckt das Spielbild, bis der Club fertig geladen ist */}
        {tuer !== "offen" && (
          <StartSchirm
            status={status === "getrennt" ? "verbinde" : status}
            lobbys={lobbys}
            laden={laden}
            code={code || null}
            saal={view ? { host: view.leute.find((p) => p.id === view.hostId)?.name || "", leute: view.leute.length } : null}
            fehler={fehler}
            vipOk={new URLSearchParams(window.location.search).get("vip") === "ok"}
            name={startName}
            weg={tuer === "geht"}
            infoPfad={INFO_PFAD}
            onRein={zuSaal}
            onOeffnen={oeffnen}
            onName={startNameAendern}
            onNochmal={() => {
              setStatus("verbinde");
              betreten();
            }}
            onListe={() => navigate("/partykeller")}
          />
        )}
      </div>
    </div>
  );
}
