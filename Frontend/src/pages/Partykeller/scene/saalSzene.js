// scene/saalSzene.js — die 3D-Szene des Partykellers: der Saal (saal.js), die Blobs aller Leute, Laufen und Kamera.
//
// Reine Darstellung: Der Server (Backend/partykeller/keller.js) sagt, wer da ist und was am Pult läuft; der eigene
// Browser läuft selbst und meldet seine Position (onOrt). Bedienung wie im Spieleabend: Klick ins Bild fängt die Maus
// (Umschauen), WASD läuft, Umschalt rennt, E oder Klick benutzt das Pult im Fadenkreuz, V wechselt die Ansicht, L nimmt
// die Leuchtstäbe in die Hand, Esc öffnet das Menü. Am Handy: wischen zum Umschauen, auf den Boden tippen zum Laufen, aufs Pult tippen.
//
// Bar und Sofa (Regeln: Backend/partykeller/keller.js, Zahlen: ../bar.js): An der Bar bekommt man ein Glas in die Hand
// und trinkt mit Q in Schlucken; wer zu viel hat, übergibt sich (Pfütze, in der man ausrutscht). Auf den Sofas sitzt man
// (E), isst im Sitzen Chips (E, macht dick) und schläft sehr betrunken ein — Schlafenden malt man mit E ins Gesicht.
//
// Schnittstelle (opts): onOrt(o), onPult(), onZiel(z | null), onSperre(an), onMenue(auf?), onAnsicht(a), onStab(), onFrame(),
// onBar(), onSchluck(), onSitzen(platz), onAufstehen(), onEssen(), onMalen(id), onSchlaf(an), onRutsch(), onDing()
//
// Tanzkreis, Polonaise, Stange (../tanzen.js): Wer im Tanzkreis ist, wird vom eigenen Browser auf seinen Platz am Ring
// geführt (einer tanzt in der Mitte, die anderen klatschen im Takt); wer sich an jemanden hängt, läuft ihm nach; an
// der Stange dreht man sich um sie. opts: onFolgen(id | null), onKreis("raus"), onStange(an).
//
// „Dach auf“ (../flug.js, Dach und Feuerwerk in dach.js, Plattform in technik.js): Der DJ öffnet das Dach, die
// Tanzfläche hebt mit allen ab, die beim Abheben darauf stehen. Höhe gibt es sonst nirgends in der Szene — deshalb
// hier an einer Stelle: hochBei(x, z) für alles, was auf der Fläche steht oder liegt, ichHoch() für einen selbst.
// Solange die Fläche schwebt, ist ihr Rand eine Grenze (flugGrenze). opts: onFlug("oben" | "unten" | "gelandet"),
// onKnall({ weit, gross }).
//
// Party-Sachen (../teile.js, gebaut in partyTeile.js): Sachen für die linke Hand, Party-Kleidung und Spaßteile hängen
// je Person an der Figur; F benutzt die Sache in der Hand (Tröte, Konfetti-Kanone).
import * as THREE from "three";
import { createAvatar } from "../../Worldflip/scene/avatars.js";
import { HAND_RUHE, ladeBlobRave } from "../../Worldflip/scene/blobRig.js";
import { rauschJetzt } from "../rausch.js";
import { CHIPS_NAH, CHIPS_ORTE, GETRAENKE, SCHLAF_AB, SITZE, bauchJetzt, flascheWinkel, naechsterSitz } from "../bar.js";
import { FEUERSCHALE, MARSH_DOSE, RAMPE, TELESKOP, marshRoest } from "../dachSpiele.js";
import { baueMarshSpiess, teleskopAuge } from "./dachDinge.js";
import { DING, DING_BENUTZBAR, PARTNER, STREAMER_OHNE, TEILE, hatTeile, sauberTeile } from "../teile.js";
import { KREIS, STANGE, kreisMitte, kreisPlatz, tanzTempo } from "../tanzen.js";
import { HOCKEY, begrenze, startPlatz } from "../hockey.js";
import { PONG, TISCH as PONG_TISCH, endeBei, zugVon } from "../bierpong.js";
import { baueTeile, createKonfettiSchuesse } from "./partyTeile.js";
import { baueBart } from "./partyBart.js";
import { baueEffekte } from "./partyEffekte.js";
import { baueEinsatz } from "./einsatz3d.js";
import { baueSteherGeheim } from "./steherGeheim.js";
import { baueCasino } from "./casino3d.js";
import { CASINO, HALLE_DECKE, imCasino, inHalle } from "../casino.js";
import { baueVerstecken } from "./verstecken3d.js";
import { RAUSWURF_ZIEL, RAZZIA_T, SECURITY_T, razziaPlatz } from "../einsatz.js";
import { KOTZ_S, baueBemalung, baueGlas, baueSchweber, baueWangen, createPfuetzen, createSchwall, glasSorte } from "./barDinge.js";
import { HOCKER_HOCH, SCHICHT, TECHNIK_NAMEN, hinterBar, inHinterBar } from "../schicht.js";
import { baueSchicht3d } from "./schicht3d.js";
import { baueMixstation } from "./mixstation3d.js";
import { drinkFuerServer, mixDeko, mixEis, mixGiessen, mixGlas, mixStueck, mixTechnik, mixWeg, mixZapfen, neuerMix } from "../mixen.js";
import { STAEBE, stabNr } from "../staebe.js";
import { normalizeSkin } from "../../Worldflip/skins.js";
import { BAR_ZONE, BLOB, SAAL, baueSaal } from "./saal.js";
import { BUEHNE, DJ_PLATZ, DJ_ZONE, DROP_S, SCHIRM, TANZFLAECHE, VIDEO_WAND, buehneHoch, plattformBei, plattformNah } from "./technik.js";
import { landeAuf, oberflaecheBei, oberflaecheVon, ueberHindernis } from "../moebel.js";
import { baueRaster, kuerze, sucheWeg, wegLaenge } from "../wegweiser.js";
import { karteFuer } from "../orte.js";
import { LUKE } from "./dach.js";
import { flugJetzt } from "../flug.js";
import { RUTSCH as KIPP_RUTSCH, rutschen as kippRutschen } from "../kippen.js";
import { ZUG, zugMatrix } from "../achterbahn.js";
import { RUTSCHE, rutscheBahn, rutscheDauer, rutscheStand } from "../rutsche.js";
import { ABSTURZ, LOSE, drueckt as drueckLose, stueckStand } from "../absturz.js";
import { BIERSTAND, BUDEN, BUDEN_ESSEN, RAD_FAHRT, SCHIESSBUDE, SPEISEN, radSitz, wieseKamera } from "../festwiese.js";
import { baueSpeiseHand, entsorgeSpeise, speiseKey } from "./budenEssen3d.js";
import { GEISTER, sitzOrt as geisterSitz, wagenOrt as geisterWagen } from "../geisterbahn.js";
import * as geisterKlang from "../geisterKlang.js";
import * as aufzugR from "../aufzug.js";
import { baueAufzug } from "./aufzug3d.js";
import { BULLE, abgeworfen, abwurfRichtung, bulleLage, bulleRuhe, bulleSchub, gleichgewicht } from "../bulle.js";
import { rutscheRahmen } from "./rutsche3d.js";
import { DARTS, DARTS_HOCH, DARTS_NAH, GREIFER, GREIFER_FELD, KICKER, dartsWackeln } from "../spassSpiele.js";
import { FLIPPER, neuesSpiel as neuesFlipperSpiel, schritt as flipperSchritt } from "../flipper.js";
import { HALLE } from "./unterwelt.js";
import { baueBlitze } from "./blitze.js";
import { baueWetter } from "./wetter3d.js";
import { SCHALL, blitzeZwischen, wetterBei } from "../wetter.js";
import { baueFesttage } from "./festtage3d.js";
import { festWetter } from "../festtage.js";
import { hammerLage, lukasWelt } from "../lukas.js";
import { HUEPFBURG, HUEPFEN, aufPolster, huepfStand, katapult, naechsteHoehe } from "../huepfburg.js";
import { BAELLEBAD, badPlatz, badSoll, imBaellebad } from "../baellebad.js";
import { TORNADO, tornadoBahn, tornadoStaerke } from "../tornado.js";
import { FLUT, FLUT_DAUER, SCHWIMMTIERE, flutPegel, flutSchwall, tierLage } from "../flut.js";
import { UFO, gastLage, ufoLage, ufoZiel } from "../ufo.js";
import { baueTornado } from "./tornado3d.js";
import { SCHWEBEN, WUERFEL_SPRUNG, baueWuerfel } from "./wuerfel3d.js";
import { WUERFEL, imWuerfel, wuerfelGrenze, wuerfelJetzt, wuerfelSchnitt } from "../wuerfel.js";
import { maleHandTablet } from "../tabletLook.js";
import { baueFlut } from "./flut3d.js";
import { baueUfo } from "./ufo3d.js";
import { baueFlieger } from "./flieger.js";
import { baueOstereier } from "./ostereier.js";
import { createGeschenkMoment } from "./partyGeschenke.js";
import { KLO, imKlo } from "../klo.js";
import { ANBAU, BILLARD_ORT, EISBAR as EISBAR_ORT, anbauKamera, anbauLaut, eckeFrei, imAnbau, inEisbar } from "../anbau.js";
import { TISCH as BILLARD_TISCH } from "../billard.js";
import { aufEis, gleite as eisGleite, SCHLITTSCHUH } from "../eishockey.js"; // (Runde 60: Eisfläche der Eisbar)
import { ARM, ARM_ZIEL, GELD, ZWEI, ZWEI_ABSTAND, ZWEI_NAH, ZWEI_S } from "../zuzweit.js";
import { baueKuss } from "./zweiDinge.js";
import { DOENER, FLAECHEN, HOF, POOL, SPASS, SPRUECHE, STEHER, STRASSE, TUER_EINGANG, TUER_HOF, amNotausgang, begehbar, musikFaktor, notausgangKamera, zoneBei } from "../aussen.js";
import { erreichbar } from "../raeume.js";
import { baueDoenerHand, baueNass } from "./aussen3d.js";
import { raumFaktor, stimmLaut } from "../sprach.js";
import { baueKamera } from "./kamera3d.js";
import { AUFZUG, BAR2, BAR3, BETT, BETT_OBEN, aufBett, inBettZone, KREUZ, kreuzManschette, VIP_PFAD, VIP_TANZ, DACH, EBENE, EMPORE, EMPORE2, KABINE, KABINEN, KAEFIG, KAEFIGE, TREPPE, UG, amTreppenfuss, anKabinenTuer, begrenzeOben, ebeneHoch, kabineBei, kaefigHoch, kaefigSchacht, poolTief, VIP_RAEUME, vipRaumBei } from "../ebenen.js";
import { FOTO, FOTOBOX, FOTO_ADRESSE, STREIFEN, STREIFEN_H, UMKLEIDE, ausschnitt, bildPlatz, fotoStand, inFotobox, inUmkleide } from "../fotobox.js";
import { WAND_STREIFEN, aufhaengen } from "../fotowand.js";
import { stangenStand, stangenTempo } from "../stangenTanz.js";
import { greifeStange, ladeStangenTanz, stangenHalter } from "./stangenTanz3d.js";

const GROESSE = 1.25; // Blobs so groß wie im Spieleabend
const FUSS = 0.55; // Halterhöhe, damit eine stehende Figur auf dem Boden steht
const KOPF = 2.9; // Höhe des Namensschilds über dem Boden
const SCHILD_GANZ = 0.68; // (Runde 75) so viel höher über dem Ganzkörper-Skin des Betreibers (über den Hornspitzen)
const AUGE = 2.25; // Augenhöhe in der Ich-Sicht
const LAUF = 3.6;
const RENNEN = 1.6;
const GREIFWEITE = 5;
const NEIGUNG_MIN = -1.3;
const NEIGUNG_MAX = 1.2; // weit nach oben: wer unten bleibt, schaut der schwebenden Tanzfläche durch die Dachluke nach
const TASTEN = { shift: "sprint", w: "vor", arrowup: "vor", s: "zurueck", arrowdown: "zurueck", a: "links", d: "rechts", arrowleft: "drehLinks", arrowright: "drehRechts" };
// Getanzt wird nur, was man im Tänze-Rad wählt (Nutzerwunsch 23.11.2026: keine Tänze von selbst). Der gewählte Tanz
// bleibt auch beim Laufen und endet erst mit „Aufhören“. Seit 29.11.2026 (Nutzerwunsch: „beim Tanzen gleich schnell
// bewegen wie normal“) ohne Abzug — vorher 0,6 des Lauftempos.
const TANZ_LAUF = 1; // so viel vom Lauftempo bleibt, solange man tanzt
// Hausdrink: so viel schneller als Gehen rollt man (rund 10 m/s — Rennen ist das 1,6-fache). Beim Rollen duckt sich
// die Figur zur Kugel: klein = Maßstab gegenüber dem Stehen, mitte = Drehpunkt über den Füßen (Einheiten der Figur),
// r = Halbmesser der Kugel in Metern (so hoch hängt der Drehpunkt; abgestimmt nach Bildern im Prüfstand)
const ROLL_TEMPO = 2.8;
const ROLL = { klein: 0.72, mitte: 0.85, r: 0.85 };
// Halbmesser des Körpers als Kugel (Rumpf 0,42 × Größe × geduckt) — eine dicke Figur rollt auf einer größeren Kugel
const RUMPF_ROLL = 0.42 * 1.25 * ROLL.klein;
const ZUCK_S = 0.85; // so lange zuckt, wen die Peitsche trifft
// Klaps (Runde 47): hin (s), zurück (s), Abstand hinter der Person (m), Ausholen [von, bis] (s), Treffer (s — der Ton
// kommt bei 0,8 s: Keller.jsx), so lange wackelt der Hintern (s)
const KLAPS = { hin: 0.55, zurueck: 0.55, abstand: 1.05, ausholen: [0.3, 0.6], trifft: 0.8, wackeln: 1.4 };
const KLAPS_HAND = { oben: new THREE.Vector3(-0.42, 1.75, -0.12), drauf: new THREE.Vector3(-0.2, 0.85, 0.72) };
// Sich von vorne ansehen (Taste C halten): so weit steht die Kamera vor der Figur
const VORN_ABSTAND = 4.2;
// steht vor der Figur eine Wand: erst näher heran, dann schräg von der Seite (Bogenmaß) — im äußersten Fall im Profil
const VORN_WINKEL = [0, 0.6, -0.6, 1.0, -1.0, 1.45, -1.45];
const VORN_NAEHER = [1, 0.76, 0.58];
// Bildwackeln im Bass: Ausschlag bei voller Stärke (Meter nach unten, Bogenmaß Nicken und Rollen, Grad Blickwinkel)
// (seit 30.11.2026 gut doppelt so stark und mit Nicken — Nutzer: „Das Basswackeln funktioniert nicht mehr“. Gemessen lief
// es noch, aber die Kamera sackte nur 3 cm ab, ohne zu kippen: Das Pult rückte auf der Tanzfläche um 1,8 Pixel je Schlag,
// jetzt um 10. Das Nicken bewegt das ganze Bild, gleich wie weit die Kamera hinter der Figur steht.)
const BEBEN = { senk: 0.11, nicken: 0.016, rollen: 0.014, weit: 2.6 };
// Kamera hinter der Figur: Abstand per Mausrad. Unter NAH springt sie in die Ich-Sicht (Abstand 0).
const ABSTAND = { nah: 2.4, weit: 10, normal: 5.2 };
const TRINK_S = 1.6; // so lange dauert der Schluck
const TRICHTER_S = 3.2; // der Trichter läuft länger
const ESS_S = 0.8; // so lange dauert der Griff in die Chips
const NUTZ_S = 1.0; // so lange hebt man die Sache in der Hand zum Benutzen
// Sitzen auf dem Sofa: so viel höher steht der Halter (die Sitzfläche liegt auf 0,55), so viel tiefer das Auge
const SITZ_HOCH = 0.22;
const SITZ_AUGE = 0.55;
// am Boden sitzen (Runde 49): der Halter so viel tiefer als im Stehen (das Sofa trägt bei SITZ_HOCH auf 0,55 m), das
// Auge so viel tiefer
const BODEN_SITZ = SITZ_HOCH - 0.55;
const BODEN_SITZ_AUGE = SITZ_AUGE + 0.55;
// auf dem Bullen: so hoch über dem Halter der Figur liegen die Augen (in der Ich-Sicht sitzt dort die Kamera)
const BULLE_AUGE = 1.2;
// Chips: je Stufe so viel breiter und höher (Stufe 6 = gut doppelt so breit)
const DICK_BREIT = 0.2;
const DICK_HOCH = 0.025;
// Ausrutschen in einer Pfütze: so lange schlittert man ohne Halt, danach so lange nicht noch einmal
const RUTSCH_S = 0.9;
const RUTSCH_PAUSE_MS = 2600;
// Leuchtstab: dünne Kapsel, gegriffen im unteren Viertel (Maße in Einheiten des Blobs)
const STAB = { r: 0.034, lang: 0.52, griff: 0.15 };
// Ansatz des Arms (Koordinaten des Blobs): der Stab verlängert den Arm und zeigt dabei etwas nach oben und vorn
const STAB_SCHULTER = { x: 0.42, y: 1.22 };
// „Dach auf“: Wer auf der schwebenden Tanzfläche steht, bleibt so weit vom Rand weg; wer unten ist, so weit davor.
const FLUG_RAND = 0.4;
// Springen (Leertaste; am Handy der Knopf „Springen“). Die Bahn folgt allein aus der Zeit seit dem Absprung — so
// rechnet jeder Browser denselben Bogen, der Server reicht nur „X springt“ weiter. Im Saal: gut 1 m hoch, 0,64 s.
// Schwebt die Fläche über dem Dach, ist die Schwerkraft schwach (gLeicht): 6,6 m hoch, gut 4 s in der Luft.
const SPRUNG = { v: 6.4, g: 20, gLeicht: 3.1 };
// Kamera von hinten und von vorn: so hoch springt die Figur im Bild, bevor die Kamera mit nach oben geht
const SPRUNG_KAMERA_AB = 1.2;
// Bällebad (Runde 69): Halbmesser des Kopfs im Bild (Kugel 0,43 in Worldflip/scene/avatars.js, mal GROESSE) — auf dem
// Scheitel liegen nach dem Auftauchen ein paar Bälle
const KOPF_HALB = 0.43 * GROESSE;
// Zeitlupe vor dem Drop: Vom Beginn des Herunterzählens an läuft alles im Bild langsamer (Figuren, Tänze, Teilchen,
// die eigenen Schritte) — erst wenig (von), zum Drop hin immer mehr (bis) — und der Blick wird enger; auf den Drop
// schnappt es zurück. Die Musik läuft normal. (Erste Fassung: nur die letzte Sekunde — Nutzer 25.11.2026: „länger
// machen, ab Countdown-Anfang“.)
const ZEITLUPE = { von: 0.6, bis: 0.22, enger: 9 };
// Überladung: so viele Schläge bleibt es dunkel, bevor alles auf einmal zündet; Lichtgewitter: so lange zucken Blitze
const UEBERLADUNG_SCHLAEGE = 4;
const GEWITTER_S = 7;
const lerp = (a, b, t) => a + (b - a) * t;

// Kürzester Weg von a nach b, auch wenn a viele Umdrehungen weit weg liegt: An der rechten Stange wächst der Winkel
// ohne Ende; der Rest einer negativen Zahl ist in JS negativ, und wer herunterkam, drehte sich bei den anderen
// sekunden- bis minutenlang weiter, bis der Winkel abgebaut war (Nutzer 25.11.2026). Deshalb der doppelte Rest.
const winkelLerp = (a, b, t) => a + (((((b - a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI) * t;

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ low?: boolean, ansicht?: "ich" | "folge", mausTempo?: number, onOrt?: Function, onPult?: Function, onZiel?: Function, onSperre?: Function, onMenue?: Function, onAnsicht?: Function, onFrame?: Function }} opts
 */
export function createSaalSzene(canvas, opts = {}) {
  const low = !!opts.low;
  // alpha: das Bild kann an der LED-Wand durchsichtig sein — dahinter liegt das Musikvideo (technik.js VIDEO_WAND)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, alpha: !!opts.alpha, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // (Leistung, seit 29.11.2026: Die Fehlerprüfung jedes neuen Shaders fragt beim ersten Benutzen Protokolle beim
  // Grafiktreiber ab und wartet dafür auf ihn — gemessen 7 % der Rechenzeit, wenn gekleidete Gäste erscheinen. Am Bild
  // ändert sie nichts; beim Entwickeln bleibt sie an, damit kaputte Shader auffallen.)
  renderer.debug.checkShaderErrors = !!import.meta.env?.DEV;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#07060b");
  // Sichtweite bis zu den Sternen: bei offenem Dach sieht man Himmel und Stadt (scene/dach.js)
  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 460);
  const saal = baueSaal({ low });
  scene.add(saal.root);
  // Casino (Runde 59): die Halle auf dem Dach der Spielhalle und die vier Schilder mit den Ziffern im Club
  // (scene/casino3d.js). Beides hängt am Saal — im Untergeschoss wird es mit ihm ausgeblendet.
  const casino3d = baueCasino({ eltern: saal.root, hinweisEltern: saal.root, groesse: GROESSE, fuss: FUSS, low });
  const hind = saal.hindernisse;
  // begehbar: der Saal (in seinen eigenen Grenzen) und draußen Straße, Hof und die beiden Türdurchgänge (../aussen.js)
  const flaechen = [{ name: "saal", x0: -hind.grenzeX, x1: hind.grenzeX, z0: -hind.grenzeZ, z1: hind.grenzeZ }, ...FLAECHEN.slice(1)];
  // ohne VIP-Pass: ohne den Spaßraum und seine Tür (seit Runde 39 nur für VIPs; der Server prüft es auch)
  const flaechenOhneSpass = flaechen.filter((f) => f.name !== "spass" && f.name !== "tuerSpass");

  // die Rave-Tänze schon beim Aufbau errechnen (einmalig) — nicht erst, wenn die Musik einsetzt
  ladeBlobRave();
  // Stadt, Himmel und Feuerwerk vorab übersetzen: sonst stünde das Bild kurz, wenn das Dach zum ersten Mal aufgeht
  saal.vorbereiten(renderer, camera, scene);
  // … und nach dem Aufbau alles Übrige, was erst später sichtbar wird (Konfetti, Funken, Schaum, Pfützen …): Jeder
  // Effekt kostete beim ersten Auslösen sonst ein Standbild von rund 0,1 s. Beim Laden fällt das nicht auf.
  // (Runde 66: der Startbildschirm zeigt, wie weit das ist — opts.onAufbau({ anteil 0…1, schritt, fertig }); er bleibt
  // stehen, bis fertig kommt, damit niemand den Club mit halb geladenen Bildern sieht. Ohne compileAsync oder bei einem
  // Fehler dort geht es trotzdem weiter, sonst käme „fertig“ nie.)
  let ladeAnteil = -1;
  const meldeLaden = (anteil, schritt, fertig = false) => {
    const a = Math.round(Math.max(0, Math.min(1, anteil)) * 100) / 100;
    if (a === ladeAnteil && !fertig) return;
    ladeAnteil = a;
    opts.onAufbau?.({ anteil: a, schritt, fertig });
  };
  meldeLaden(0.04, "licht");
  setTimeout(() => {
    if (disposed) return;
    const weiter = () => !disposed && vorabLaden();
    const p = renderer.compileAsync?.(scene, camera);
    if (p?.then) p.then(weiter, weiter);
    else weiter();
  }, 0);

  // ── Zustand ──
  let ich = null;
  let disposed = false;
  let pausiert = false;
  let gesperrt = false;
  let selbstFrei = false;
  let menueAb = 0;
  let ansicht = opts.ansicht === "folge" ? "folge" : "ich";
  let abstandMerk = Math.max(ABSTAND.nah, Math.min(ABSTAND.weit, Number(opts.abstand) || ABSTAND.normal)); // letzter Abstand hinter der Figur
  let abstand = ansicht === "folge" ? abstandMerk : 0; // 0 = Ich-Sicht
  let abstandIst = abstand;
  let mausTempo = opts.mausTempo || 1;
  let neigung = -0.05;
  let partyVersatz = 0;
  let raketenZahl = 0; // Prüfstand: wie viele Raketen gestartet sind (Runde 46: beim Kippboden keine)
  let tonVersatz = 0; // so weit liegt das, was man hört, vor der Sollstelle (ms) — der Takt der Lichter folgt dem Ohr
  let blitzDaempfen = false;
  let wackeln = true; // eigene Einstellung „Bildwackeln“
  let beben = 0; // geglätteter Ausschlag
  let ortGesendet = 0;
  let ortOffen = false;
  let auto = null; // { punkte: Vector2[], danach }
  let zielKey = "";
  const meinOrt = { x: -10.2, z: 16.5, r: Math.PI / 2 }; // bis der Server den Platz sagt: am Ende des Gehwegs beim Zaun (dort kommt man an)
  const tasten = new Set();
  // Sprünge: id -> { ab (Uhr der Szene), leicht }; die eigene Taste (gehalten: gleich wieder abspringen) und der Knopf am Handy
  const sprungVon = new Map();
  let sprungTaste = false;
  let sprungWunsch = false;
  /** So hoch ist die Person gerade in der Luft (0 = am Boden); ein beendeter Sprung wird dabei abgeräumt. */
  const sprungHoch = (id, time) => {
    const s = sprungVon.get(id);
    if (!s) return 0;
    const seit = time - s.ab;
    const h = (s.v ?? SPRUNG.v) * seit - 0.5 * (s.g ?? (s.leicht ? SPRUNG.gLeicht : SPRUNG.g)) * seit * seit; // (s.v/s.g: Sprung im Illusionswürfel)
    if (seit > 0 && h <= 0) {
      sprungVon.delete(id);
      return 0;
    }
    return Math.max(0, h);
  };
  /**
   * Füße über dem Boden der Ebene, so wie sie für Möbel zählen (../moebel.js): oben auf einem Möbel dessen Höhe; im
   * Sprung der Bogen — und wer von einem Möbel abgesprungen ist, sinkt von dessen Höhe gleichmäßig bis zur Landung
   * (s.von), so kommt er über die Sitzgruppe hinweg, statt mitten im Sprung an ihr hängen zu bleiben.
   */
  const fussHoch = (id, time) => {
    const f = figuren.get(id);
    const bett = f?.bettH || 0;
    const s = sprungVon.get(id);
    const luft = sprungHoch(id, time);
    if (!s || luft <= 0) return bett;
    const dauer = (2 * (s.v ?? SPRUNG.v)) / (s.g ?? (s.leicht ? SPRUNG.gLeicht : SPRUNG.g));
    return Math.max(luft, bett, (s.von || 0) * Math.max(0, 1 - (time - s.ab) / dauer));
  };
  const figuren = new Map(); // id -> Figur
  // Hüpfburg (Runde 71, Nutzer: „wirklich bouncy“, ../huepfburg.js): je Person der laufende Hüpfer
  // { ab, h, y0, n (zählt die Hüpfer: Salto abwechselnd vor und zurück), naechst? (gemeldete Höhe für den nächsten),
  // warLuft }. Die eigene Figur holt mit der Leertaste Schwung (huepfSchwung) und fliegt nach einer harten Landung
  // daneben mit hoch (katapultIch).
  const huepfVon = new Map();
  let huepfSchwung = false;
  let huepfTasteVor = false; // war die Leertaste im Bild davor schon unten? (frischer Druck)
  let katapultIch = 0;
  /** Jemand landet in der Hüpfburg (aus Höhe h): Delle und Wellen im Polster, Klang, Katapult für die eigene Figur. */
  const huepfLandung = (f, h, time) => {
    const staerke = Math.min(1, h / HUEPFEN.max);
    saal.aussen.huepfburg.landung(f.x, f.z, staerke, time);
    opts.onHuepfLandung?.(f.id, staerke);
    if (f.id === ich) return;
    const me = figuren.get(ich);
    // (gilt für den nächsten eigenen Absprung — zuerst nur, wer gerade unten war: das traf bloß 4 von 10 Landungen daneben)
    if (huepfVon.has(ich) && me) katapultIch = Math.max(katapultIch, katapult(h, Math.hypot(f.x - me.x, f.z - me.z)));
  };
  /**
   * Ein Bild Hüpfburg für Figur f (aufP: steht auf dem Polster) → Stand des Hüpfers (../huepfburg.js huepfStand, dazu
   * tempo in m/s und salto = Winkel) oder null. Wer aufs Polster kommt, beginnt zu hüpfen; wer im Flug durch die Öffnung
   * hinaus ist, fällt bis auf den Hof und hört dann auf. Nach jeder Landung (Einsinken) beginnt der nächste Hüpfer: die
   * eigene Figur rechnet seine Höhe (Schwung, Katapult) und meldet sie, wenn sie über der Grundhöhe liegt; für die anderen
   * gilt die gemeldete Höhe, sonst klingt es ab wie bei ihnen selbst.
   */
  const huepfSchritt = (f, aufP, time) => {
    let s = huepfVon.get(f.id);
    if (!s) {
      if (!aufP) return null;
      s = { ab: time, h: HUEPFEN.basis, y0: 0, n: f.id, warLuft: true };
      huepfVon.set(f.id, s);
    }
    let st = huepfStand(s, time, aufP ? 0 : -HUEPFBURG.polster);
    if (st.fertig) {
      if (!aufP) {
        huepfVon.delete(f.id);
        return null;
      }
      let h;
      if (f.id === ich) {
        h = naechsteHoehe(s.h, huepfSchwung, katapultIch);
        huepfSchwung = false;
        katapultIch = 0;
        if (h > HUEPFEN.basis + 0.01) opts.onHuepf?.(h);
      } else h = s.naechst ?? naechsteHoehe(s.h, false);
      s = { ab: time, h, y0: 0, n: s.n + 1, warLuft: true };
      huepfVon.set(f.id, s);
      st = huepfStand(s, time, 0);
    }
    if (s.warLuft && !st.luft && aufP) huepfLandung(f, s.h, time);
    s.warLuft = st.luft;
    // auf dem Weg nach unten (oder eingesunken): dann zählt eine gehaltene Leertaste als Schwung
    s.unten = !st.luft || time - s.ab > Math.sqrt((2 * Math.max(0, s.h - Math.min(s.y0 || 0, s.h))) / HUEPFEN.g);
    st.tempo = st.luft ? Math.sqrt(2 * HUEPFEN.g * Math.max(0, s.h - st.y)) : 0;
    // Salto ab HUEPFEN.salto: einmal ganz herum, zwischen Absprung und Landung (am Anfang und Ende gerade)
    const u = Math.min(1, Math.max(0, (st.flug - 0.14) / 0.72));
    st.salto = st.luft && s.h >= HUEPFEN.salto ? (s.n % 2 ? 1 : -1) * Math.PI * 2 * u * u * (3 - 2 * u) : 0;
    return st;
  };
  // gewählter Tanz je Person (fehlt = keiner) — nicht an der Figur: die Meldung kann vor der Figur ankommen, und beim
  // Umziehen wird die Figur neu gebaut
  const tanzVon = new Map();
  const tanzTempoVon = new Map(); // id -> wie schnell (TANZ_TEMPI, fehlt = 1)
  const tanzFrisch = new Map(); // id -> wann zuletzt ein Tanz direkt gemeldet wurde (der Saalstand über React kann älter sein)
  const fruehOrt = new Map(); // id -> Position, die ankam, bevor es die Figur gab
  // Zustände je Person — eigene Listen statt Felder an der Figur: die Figur wird beim Umziehen neu gebaut
  const rauschVon = new Map(); // id -> { stufe, seit } (Serverzeit)
  const tabletVon = new Set(); // wer gerade ins Menü oder aufs Pult-Tablet schaut
  const trinkt = new Map(); // id -> Sekunden, die der Schluck noch dauert
  const trinkLang = new Map(); // id -> so lange dauert dieser Schluck insgesamt (Trichter: länger)
  const stabVon = new Map(); // id -> Nummer der Leuchtstäbe in den Händen (fehlt = keine)
  const stabFrisch = new Map(); // id -> wann zuletzt direkt gemeldet (der Saalstand über React kann älter sein)
  const glasVon = new Map(); // id -> { art, rest, leer? } Glas in der Hand (leer: nur noch, bis der letzte Schluck getan ist)
  const sitzVon = new Map(); // id -> Nummer des Sitzplatzes (../bar.js SITZE)
  // rotes Zimmer (seit 27.11.2026): wer auf dem Bett liegt, wer gefesselt ist ({ von, bis } in Serverzeit), wer gerade
  // an den Handschellen rüttelt und wer von der Peitsche getroffen zuckt (Restzeit in Sekunden)
  const bettVon = new Map(); // id -> true
  // am Boden sitzen oder liegen, wo man gerade ist (Runde 49, Nutzer: „hinsetzen / hinlegen können“; Server: p.haltung)
  const haltungVon = new Map(); // id -> "sitzt" | "liegt"
  let bjSass = false; // saß man im letzten Bild am Blackjack-Tisch? (Runde 60: beim Hinsetzen einmal zum Tisch drehen)
  const kreuzVon = new Map(); // id -> true: steht festgemacht am Andreaskreuz (seit 27.11.2026)
  const fesselVon = new Map();
  const ruettelt = new Map();
  const zuckt = new Map();
  // Klaps (seit Runde 47 eine Soloaktion): wer einen bekommt → Uhr der Szene, zu der die Hand trifft (danach wackelt der
  // Hintern, die Figur hüpft kurz)
  const klapsBei = new Map();
  // Hausdrink (seit 27.11.2026): wer davon getrunken hat, rollt eine Weile wie eine Kugel — und viel schneller
  const rolltBis = new Map(); // id -> Uhr der Szene, bis zu der man rollt
  const bauchVon = new Map(); // id -> { stufe, seit, schnell } dick von Chips
  const gemaltVon = new Map(); // id -> [Motive] im Gesicht
  const isst = new Map(); // id -> Sekunden, die der Griff in die Chips noch dauert
  const kotzt = new Map(); // id -> Serverzeit, zu der es losgeht
  const teileVon = new Map(); // id -> Party-Sachen (sauberer Satz aus ../teile.js)
  /**
   * Partner-Shirts (Runde 53, ../teile.js PARTNER): Steht jemand mit der passenden Hälfte höchstens 2 m entfernt auf
   * derselben Ebene, leuchtet das Motiv auf (scene/partyKleidung.js liest ctx.partner).
   */
  function partnerNah(f) {
    const mein = teileVon.get(f.id)?.oberteil;
    const passt = PARTNER[mein];
    if (!passt) return false;
    const o = f.id === ich ? meinOrt : f;
    const eb = f.id === ich ? meineEbene : f.ebene || 0;
    for (const [id, t] of teileVon) {
      if (id === f.id || t.oberteil !== passt) continue;
      const g = figuren.get(id);
      if (!g) continue;
      const q = id === ich ? meinOrt : g;
      if ((id === ich ? meineEbene : g.ebene || 0) === eb && Math.hypot(q.x - o.x, q.z - o.z) <= 2) return true;
    }
    return false;
  }
  const folgtVon = new Map(); // id -> ID der Person, an der man hängt (Polonaise)
  const stangeVon = new Map(); // wer an einer Stange tanzt: id -> 0 (rechts) | 1 (links, gespiegelt)
  const stangeX = (nr) => (nr ? -STANGE.x : STANGE.x);
  // Airhockey: wer an welcher Seite steht; der eigene Schläger folgt der Maus (hockeyZiel, Tischmaß)
  const hockeyVon = new Map(); // id -> Seite (0 oder 1)
  let hockeyZiel = null;
  let hockeyGesendet = 0;
  let hockeyStand = null; // letzter Stand vom Server
  let hockeyKey = "";
  const hockeyNamen = () => [0, 1].map((s) => [...hockeyVon].find(([, seite]) => seite === s)?.[0]).map((id) => namen.get(id) || "");
  const namen = new Map(); // id -> Name (für die Anzeigetafel)
  /** Den eigenen Schläger um (dx, dy) Bildpunkte der Maus verschieben: von der eigenen Seite aus gesehen. */
  const hockeyZug = (dx, dy, faktor) => {
    const seite = hockeyVon.get(ich);
    if (seite === undefined || !hockeyZiel) return;
    const r = seite ? -1 : 1; // Seite 0 schaut nach +x: Maus hoch = +x, Maus rechts = +z
    hockeyZiel = begrenze(seite, hockeyZiel.x - dy * faktor * r, hockeyZiel.y + dx * faktor * r);
    saal.hockey.eigen(seite, hockeyZiel);
    hockeyOffen = true;
    hockeySenden();
  };
  // Höchstens dreißigmal je Sekunde melden — aber die letzte Stelle immer nachreichen (auch aus der Bildschleife).
  // Vorher blieb sie liegen, wenn die Maus kurz nach einer Meldung anhielt: Der Schläger am Server stand dann woanders
  // als der im Bild, und der Puck ging scheinbar durch ihn hindurch.
  let hockeyOffen = false;
  const hockeySenden = () => {
    const uhr = performance.now();
    if (!hockeyOffen || !hockeyZiel || uhr - hockeyGesendet <= 33) return;
    hockeyGesendet = uhr;
    hockeyOffen = false;
    opts.onHockey?.({ art: "zug", x: Math.round(hockeyZiel.x * 1000) / 1000, y: Math.round(hockeyZiel.y * 1000) / 1000 });
  };
  // Runde 46: Schläge mit dem eigenen Schläger erkennt der Tisch selbst (scene/hockey3d.js) — hier gehen sie mit der
  // geschätzten Serverzeit hinaus; den Ton gibt es sofort (der Server schickt ihn diesem Browser nicht noch einmal)
  saal.hockey.onSchlag = (d) => {
    opts.onHockey?.({ art: "schlag", ...d, t: Math.round(Date.now() + partyVersatz) });
    opts.onHockeyKlack?.();
  };
  // „Dach auf“ (../flug.js): Stand im laufenden Bild; ichOben = man stand beim Abheben auf der Tanzfläche
  let fl = null;
  // Rutsche (../rutsche.js): wer gerade rutscht → Startzeit beim Server
  const rutschVon = new Map();
  const rutschtIch = () => rutschVon.has(ich);
  // Festwiese (Runde 59): wer im Riesenrad sitzt — id → { gondel, platz, ab, bis } (Serverzeit; ../festwiese.js)
  const radVon = new Map();
  // Geisterbahn (Runde 71): wer im Wagen sitzt — id → { ab, bis, ein, platz, wagen } (Serverzeit; ../geisterbahn.js)
  const geisterVon = new Map();
  /** Fährt diese Person gerade im Haus oder darunter? (dann scheint ihr Schild nicht hinaus und keins hinein) */
  const geisterDrin = (id) => {
    const g = geisterVon.get(id);
    const ms = Date.now() + partyVersatz;
    return !!g && ms >= g.ab && ms < g.bis && saal.geister.imHaus(geisterWagen(g.wagen, ms));
  };
  let geisterMein = null; // die eigene Fahrt in diesem Bild: { tau, platz } (ab dem Einsteigen) oder null
  // Aufzug (Runde 59): die laufende Fahrt { ab, von, nach, leute, stecken, bis } (Serverzeit; ../aufzug.js) oder null
  // (seit Runde 60 läuft man selbst in die Kabine: aufzugZ = Stand vom Server { wo, offen, fahrt, rev }, ../aufzug.js)
  let aufzugZ = { wo: 0, offen: null, fahrt: null, rev: 0 };
  let aufzugDa = null; // Ankunft (an) der Fahrt, die einem schon gemeldet wurde
  let aufzugGetauscht = null; // Abfahrt (los) der Fahrt, bei der schon alle umgesetzt wurden
  let kabinenRuck = 0; // so ruckelt die Kabine gerade (Kamera)
  let kabinenKamera = 0; // 0 … 1: so weit ist die Kamera schon in den Kabinenraum geholt
  /** Steht man selbst im Kabinenraum seiner Etage? */
  const inKabineIch = () => aufzugR.inKabine(meineEbene, meinOrt.x, meinOrt.z);
  /** … und die Tür ist zu? (dann sieht man nichts von draußen, und draußen sieht einen niemand) */
  const kabineZu = () => inKabineIch() && aufzugR.tuerBei(aufzugZ, meineEbene, Date.now() + partyVersatz) < 0.01;
  /** Steht diese andere Figur in einer Kabine mit geschlossener Tür? */
  const figurInKabineZu = (f) => !!aufzugR.AUFZUG_HALTE[f.ebene || 0] && Number.isFinite(f.x) && aufzugR.inKabine(f.ebene || 0, f.x, f.z) && aufzugR.tuerBei(aufzugZ, f.ebene || 0, Date.now() + partyVersatz) < 0.01;
  function aufzugSetze(z) {
    if (!z || typeof z !== "object" || (z.rev | 0) < (aufzugZ.rev | 0)) return;
    aufzugZ = { wo: z.wo | 0, offen: z.offen || null, fahrt: z.fahrt || null, rev: z.rev | 0 };
  }
  // Schießbude: die eigene Runde { ab (Uhr der Szene), schuss, treffer, punkte, letzter, gemeldet } oder null
  let schiessIch = null;
  let pruefHimmelFest = false; // Prüfstand (_himmelFest): Himmel fest um den Saal wie bis Runde 58
  const ruVorn = new THREE.Vector3();
  const ruOben = new THREE.Vector3();
  const ruRechts = new THREE.Vector3();
  const ruM = new THREE.Matrix4();
  // Mechanischer Bulle (../bulle.js): wer reitet ({ id, ab = Serverzeit, seed }); das eigene Gleichgewicht ({ x zur
  // Seite, y nach vorn }, im Kreis mit Halbmesser 1)
  let reiter = null;
  let bestGemalt = "[]";
  // Hau den Lukas (seit 27.11.2026): Schwung je Spieler { t, kraft, glocke } — t: Sekunden seit dem Schlag (Taste)
  let lukasGemalt = "[]";
  let schiessGemalt = "[]"; // Bestenliste der Schießbude (Runde 59), zuletzt gemalt
  const lukasSchwung = new Map();
  const LUKAS_TREFFER_S = 0.16; // so lange saust der Hammer herunter
  const LUKAS_SCHWUNG_S = 1.2; // bis er wieder über der Schulter ist
  /** Hammer 0 = über der Schulter … 1 = auf dem Kissen, aus der Zeit seit dem Schlag. */
  const lukasA = (t) => (t < LUKAS_TREFFER_S ? (t / LUKAS_TREFFER_S) ** 2 : t < 0.55 ? 1 : Math.max(0, 1 - (t - 0.55) / 0.6));
  const hammerRichtung = new THREE.Vector3();
  const Y_ACHSE = new THREE.Vector3(0, 1, 0);
  let dartsBestGemalt = "";
  let bulleG = { x: 0, y: 0 };
  let bulleAbGeschickt = false;
  let bulleHudAb = 0;
  let bulleHudAn = false;
  const bulleSattel = new THREE.Vector3();
  const bulleQ = new THREE.Quaternion();
  const bulleRollQ = new THREE.Quaternion();
  const bulleNickQ = new THREE.Quaternion();
  const bulleAuge = new THREE.Vector3();
  // Ich-Sicht aus dem Kopf (Fallen, Fliegen, Getragenwerden): Anteil der Überblendung, Lage, Drehung
  let koerperBlend = 0;
  let koerperHeben = 0;
  const koerperPos = new THREE.Vector3();
  const koerperVor = new THREE.Vector3();
  const koerperQ = new THREE.Quaternion();
  const koerperNick = new THREE.Quaternion();
  const KOERPER_UM = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI); // die Kamera schaut nach −z, die Figur nach +z
  const X_ACHSE_K = new THREE.Vector3(1, 0, 0);
  const ACHSE_Z = new THREE.Vector3(0, 0, 1);
  const ACHSE_X = new THREE.Vector3(1, 0, 0);
  // So lehnt sich ein fremder Reiter (sein Gleichgewicht kennt nur sein Browser): mit dem, wohin der Bulle ihn drückt
  const bulleLehnt = { x: 0, y: 0 };
  function bulleAuf(id, ab, seed) {
    reiter = { id, ab, seed };
    bulleLehnt.x = 0;
    bulleLehnt.y = 0;
    if (id === ich) {
      bulleG = { x: 0, y: 0 };
      bulleAbGeschickt = false;
      auto = null;
      rutsch = null;
    }
  }
  // Achterbahn (../achterbahn.js): Lage des Zugs im laufenden Bild; zugFern: er ist weit weg vom Saal
  let zugAn = false;
  /** Wie schwerelos man gerade ist (0…1, nur in der Weltraum-Halle). */
  const schwebeAnteil = () => (zugAn && fl?.bahn ? fl.bahn.schwerelos || 0 : 0);
  let zugFern = false;
  const zugM = new THREE.Matrix4();
  const zugArr = new Array(16);
  const zugP = new THREE.Vector3();
  const zugQ = new THREE.Quaternion();
  const zugS = new THREE.Vector3();
  let meinBoden = 0; // so hoch steht man selbst gerade über dem Saalboden (schwebende Plattform + DJ-Podest)
  let badHinweis = false; // der Hinweis zum Bällebad kommt einmal je Besuch (Runde 69)
  let ichOben = false;
  let flugGesperrt = false;
  // (zwei Plattformen heben ab: die Tanzfläche und, getrennt davon, die des DJs auf der Bühne)
  let ichTeil = null; // auf welcher Plattform man beim Abheben stand: "flaeche" | "buehne" | null
  const aufKacheln = (x, z) => x > TANZFLAECHE.x0 && x < TANZFLAECHE.x1 && z > TANZFLAECHE.z0 && z < TANZFLAECHE.z1;
  // Anstoßen (wer hebt gerade sein Glas: id -> Sekunden, die es noch dauert) und Flaschendrehen (Ecke -> Dreh vom Server)
  const stoesst = new Map();
  // Runde 22: Gesten zu zweit (id -> { mit, art, t, p, kuss? }), Knutschflecken (id -> Zahl), Armdrücken (id -> Seite),
  // wer gerade einen Schein wirft (id -> Sekunden, die der Arm noch oben ist)
  const zweiVon = new Map();
  // Trichter-Halter: id -> { fuer: wer trinkt, t: Sekunden seit Beginn } — er dreht sich hin, tritt heran und hält hoch
  const halterVon = new Map();
  const HALTER_HAND = [new THREE.Vector3(-0.22, 2.3, 1.15), new THREE.Vector3(0.22, 2.2, 1.1)];
  const kussVon = new Map();
  const armVon = new Map();
  const wirft = new Map();
  let armStand = null; // letzter Stand des Armdrückens vom Server (pk:arm)
  let frageOffen = false; // jemand hat einen selbst gefragt: E macht mit
  const WURF_S = 0.5;
  // Runde 23: Döner in der Hand (id -> Bisse, die noch übrig sind), Musik draußen, Türsteher
  const doenerVon = new Map();
  // Runde 84: was es ist, wenn es kein Döner ist — Zuckerwatte oder Crêpe von den Buden der Festwiese (id → { art, sorte })
  const speiseVon = new Map();
  // Marshmallow am Spieß (Dach, Runde 55): id → { roest (s), halt (Serverzeit, seit der er über dem Feuer ist) | null }
  const marshVon = new Map();
  // Raketen von der Rampe (Dach, Runde 55), die im nächsten Bild starten: { ab (Serverzeit), farbe (Farbton 0…1), nr }
  const raketenNeu = [];
  let aussenLaut = 1; // so laut ist die Musik dort, wo man steht (1 = im Saal)
  /** Wo man auf einer Etage vor dem Aufzug steht (Saal, Dachterrasse, Untergeschoss). */
  /** Was E an der Aufzugtür gerade tut: "offen" (Tür ist auf — einsteigen), "kommt" (unterwegs) oder "ruf". */
  const aufzugZiel = () => {
    const t = Date.now() + partyVersatz;
    const st = aufzugR.standBei(aufzugZ, t);
    return st.fahrt ? "kommt" : st.wo === meineEbene && aufzugR.tuerBei(aufzugZ, meineEbene, t) > 0.3 ? "offen" : "ruf";
  };
  const aufzugHalt = (ebene) => (ebene === EBENE.dach ? AUFZUG.oben : ebene === EBENE.keller ? AUFZUG.keller : AUFZUG.unten);
  let kabGemeldet = -1; // Karaoke-Kabine, in der man steht (−1 = keine) — gemeldet über opts.onKabine
  let aussenGemeldet = 1;
  let keeperTanzBis = 0; // Geheimnis: so lange (Uhr des Bilds) tanzt der Barkeeper
  let steherWirftBis = 0; // Geheimnis: so lange zeigt der Türsteher zur Straße
  let steherScharf = true; // der Türsteher spricht einen wieder an, wenn man von weiter weg kommt
  // Die Hände hängen an einem Knochen, der tiefer sitzt als der Halter der Figur: So viel muss auf die Höhe einer
  // Hand, damit sie im Saal dort landet, wo sie soll (im Prüfstand gemessen: _zwei().haende).
  const HAND_TIEF = 0.48;
  const ZWEI_HAND = { umarmen: [new THREE.Vector3(-0.45, 1.3, 1.0), new THREE.Vector3(0.45, 1.3, 1.0)], five: [new THREE.Vector3(-0.3, 2.0, 0.8), null], kuss: [null, null], klaps: [new THREE.Vector3(-0.75, 0.8, 1.05), null] };
  const WURF_HAND = new THREE.Vector3(-0.3, 1.75, 0.95);
  const freiIch = () => !sitzVon.has(ich) && !stangeVon.has(ich) && !hockeyVon.has(ich) && !armVon.has(ich) && !kaefigVon.has(ich) && !geraetVon.has(ich) && !dartsIch && !kreuzVon.has(ich);
  // Spaßraum (Runde 38): Darts zielt man nur im eigenen Browser (dartsIch = Nummer der Scheibe); am Greifautomaten und
  // am Kicker steht man laut Server (p.geraet → geraetVon). Den eigenen Kran und die eigenen Stangen führt die Maus
  // sofort, der Server bekommt sie gedrosselt.
  let dartsIch = null;
  const dartsBlick = { u: 0, v: 0.19 }; // wohin man zielt (ohne Wackeln) — anfangs auf die 20
  let dartsWurfAb = 0;
  const geraetVon = new Map(); // id → { art: "greifer" } | { art: "kicker", seite }
  const kranIch = { x: 0, z: 0 };
  let kranGesendet = 0;
  let kranOffen = false;
  let kickerC = 0;
  let kickerGesendet = 0;
  let kickerOffen = false;
  let billardHudAb = 0; // (Runde 59) wann die Seite zuletzt Kraft und Zug am Billardtisch bekam
  const dartHand = new THREE.Vector3();
  // Flipper (Runde 39): das eigene Spiel läuft hier im Browser (../flipper.js); Maustasten schlagen die Klappen
  let flipperSpiel = null;
  let flipperGesendet = 0;
  let flipperStandAb = 0;
  let flipperZiehen = false; // Abzug über den Knopf am Handy
  let mausL = false;
  let mausR = false;
  let fingerFlipper = null; // am Handy: Finger links oder rechts im Bild = Klappe
  let flipperBestGemalt = "";
  const spassVon = new Set(); // wer in den Spaßraum darf (VIP, Pass, Betreiber) — für die Tür
  function flipperLauf(dt) {
    const g = geraetVon.get(ich);
    if (g?.art !== "flipper" || !flipperSpiel) return;
    const ein = {
      links: !pausiert && (tasten.has("links") || tasten.has("drehLinks") || mausL || fingerFlipper === 0),
      rechts: !pausiert && (tasten.has("rechts") || tasten.has("drehRechts") || mausR || fingerFlipper === 1),
      ziehen: !pausiert && (sprungTaste || flipperZiehen),
    };
    const was = flipperSchritt(flipperSpiel, Math.min(0.05, dt), ein);
    if (was.length) opts.onFlipperTon?.(was);
    if (was.includes("ende")) opts.onFlipper?.({ art: "ende", punkte: flipperSpiel.punkte });
    saal.spass.spiele.flipperZeige(g.nr, { eigen: flipperSpiel });
    const uhr = performance.now();
    if (uhr - flipperGesendet > 100) {
      flipperGesendet = uhr;
      const k = flipperSpiel.kugel;
      opts.onFlipper?.({ art: "zug", b: [Math.round(k.u * 1000) / 1000, Math.round(k.v * 1000) / 1000], f: [ein.links ? 1 : 0, ein.rechts ? 1 : 0], p: flipperSpiel.punkte, k: flipperSpiel.nr });
    }
    if (uhr - flipperStandAb > 120) {
      flipperStandAb = uhr;
      opts.onFlipperStand?.({ punkte: flipperSpiel.punkte, nr: flipperSpiel.nr, ende: flipperSpiel.ende, kraft: flipperSpiel.kraft, mal: flipperSpiel.mal, imLauf: flipperSpiel.imLauf });
    }
  }
  function dartsAn(nr) {
    dartsIch = nr;
    dartsBlick.u = 0;
    dartsBlick.v = 0.19;
    const d = DARTS[nr];
    meinOrt.x = d.steh.x;
    meinOrt.z = d.steh.z;
    meinOrt.r = -Math.PI / 2; // zur Scheibe an der linken Wand
    neigung = 0;
    ortOffen = true;
    opts.onDarts?.({ an: true, nr });
  }
  function dartsAus() {
    if (dartsIch === null) return;
    dartsIch = null;
    saal.spass.spiele.zeigeZiel(null);
    opts.onDarts?.({ an: false });
  }
  function dartsWerfen() {
    if (dartsIch === null || performance.now() - dartsWurfAb < 650) return;
    dartsWurfAb = performance.now();
    const w = dartsWackeln(zeitJetzt, rauschJetzt(rauschVon.get(ich), Date.now() + partyVersatz));
    opts.onDart?.({ nr: dartsIch, u: Math.round((dartsBlick.u + w.u) * 1000) / 1000, v: Math.round((dartsBlick.v + w.v) * 1000) / 1000 });
  }
  const greiferBegrenzt = (x, z) => ({ x: Math.max(GREIFER_FELD.x0, Math.min(GREIFER_FELD.x1, x)), z: Math.max(GREIFER_FELD.z0, Math.min(GREIFER_FELD.z1, z)) });
  function kranZug(dx, dz) {
    if (geraetVon.get(ich)?.art !== "greifer") return;
    Object.assign(kranIch, greiferBegrenzt(kranIch.x + dx, kranIch.z + dz));
    saal.spass.spiele.eigenerKran(kranIch.x, kranIch.z);
    kranOffen = true;
  }
  function kranSenden() {
    const uhr = performance.now();
    if (!kranOffen || uhr - kranGesendet < 100) return;
    kranGesendet = uhr;
    kranOffen = false;
    // (geschickt wird, wo der Kran gerade IST — er fährt langsam, so sehen alle dasselbe)
    const k = saal.spass.spiele.kranIst();
    opts.onGreifer?.({ art: "zug", x: Math.round(k.x * 1000) / 1000, z: Math.round(k.z * 1000) / 1000 });
    if (Math.hypot(k.x - kranIch.x, k.z - kranIch.z) > 0.005) kranOffen = true;
  }
  function kickerZug(dy, faktor) {
    const g = geraetVon.get(ich);
    if (g?.art !== "kicker") return;
    // Maus nach vorn = Stangen von einem weg (Seite 0 steht bei −z und schaut nach +z, Seite 1 umgekehrt)
    kickerC = Math.max(-1, Math.min(1, kickerC + (g.seite ? dy : -dy) * faktor));
    saal.spass.spiele.eigeneStangen(g.seite, kickerC);
    kickerOffen = true;
  }
  function kickerSenden() {
    const uhr = performance.now();
    if (!kickerOffen || uhr - kickerGesendet <= 33) return;
    kickerGesendet = uhr;
    kickerOffen = false;
    opts.onKicker?.({ art: "zug", c: Math.round(kickerC * 1000) / 1000 });
  }
  /** Klick, E oder Leertaste an einem Gerät: werfen, Greifer fallen lassen, schießen. → true, wenn es eins war */
  function geraetAktion() {
    if (dartsIch !== null) {
      dartsWerfen();
      return true;
    }
    const g = geraetVon.get(ich);
    if (g?.art === "flipper") {
      // E am Flipper: nach dem Spiel ein neues (Klappen und Abzug haben eigene Tasten)
      if (flipperSpiel?.ende) flipperSpiel = neuesFlipperSpiel();
      return true;
    }
    if (g?.art === "lukas") {
      opts.onLukas?.({ art: "schlag" });
      return true;
    }
    if (g?.art === "greifer") {
      kranOffen = true;
      kranGesendet = 0;
      kranSenden();
      opts.onGreifer?.({ art: "los" });
      return true;
    }
    if (g?.art === "kicker") {
      opts.onKicker?.({ art: "schuss" });
      return true;
    }
    return false;
  }
  const flaschenDreh = new Map();
  const ANSTOSS_S = 0.9;
  /** So hoch über dem Saalboden liegt der Boden an der Stelle (x, z): die schwebende Tanzfläche oder 0. */
  // (bei der Abfahrt ist fl.hoehe negativ: die Plattformen hängen dann tief unter dem Saalboden)
  // (beim Kippboden hebt sich nur die Tanzfläche, die Bühne bleibt unten)
  const teilHoch = (teil) => (!fl || fl.hoehe === 0 || !teil ? 0 : teil === "buehne" ? (fl.kipp ? 0 : buehneHoch(fl.hoehe)) : fl.hoehe);
  // Kippboden (../kippen.js): Drehung der Tanzfläche um ihre Mitte in diesem Bild (wie scene/technik.js); kippHalb
  // dreht Figuren und Kamera nur zum Teil mit (sie halten sich ja gerade); kippV: eigene Rutsch-Geschwindigkeit
  const KIPP_MITTE = { x: (TANZFLAECHE.x0 + TANZFLAECHE.x1) / 2, z: (TANZFLAECHE.z0 + TANZFLAECHE.z1) / 2 };
  const kippQ = new THREE.Quaternion();
  const kippFigurQ = new THREE.Quaternion();
  const kippKameraQ = new THREE.Quaternion();
  const kippE = new THREE.Euler();
  const EINS_Q = new THREE.Quaternion();
  let kippV = { x: 0, z: 0 };
  /** Punkt auf der Tanzfläche (Ruhelage, schon um die Hubhöhe angehoben) → wo er auf der gekippten Fläche ist. */
  function kippAuf(v) {
    v.x -= KIPP_MITTE.x;
    v.y -= fl.hoehe;
    v.z -= KIPP_MITTE.z;
    v.applyQuaternion(kippQ);
    v.x += KIPP_MITTE.x;
    v.y += fl.hoehe;
    v.z += KIPP_MITTE.z;
    return v;
  }
  // Zeitlupe vor dem Drop: eigene Uhr des Bilds (läuft langsamer) und der Rückstand der Tänze in Schlägen
  let zeitBild = 0;
  let taktRueckstand = 0;
  let lupeAnteil = 0;
  let dropAlt = null;
  // Überladung ({ um, bis } in Serverzeit: so lange ist es dunkel) und Lichtgewitter (bis wann, Uhr des Bilds)
  let ueberladung = null;
  let nachblitz = 0;
  let gewitterBis = 0;
  let gewitterIn = 0;
  let gewitterHell = 0;
  const gewitter = baueBlitze(scene, { zahl: low ? 4 : 8, glieder: 10, dick: 0.06 });
  // ── Wetter über der Stadt (seit 27.11.2026, ../wetter.js, scene/wetter3d.js): Regen ab und zu, manchmal ein Gewitter.
  // Alles aus der Serverzeit — alle sehen denselben Schauer und denselben Blitz. Regen sieht man nur im Freien (Straße,
  // Hof, Dach, über den Dächern); drinnen hört man ihn leise aufs Dach trommeln, im Untergeschoss gar nicht.
  const wetter3d = baueWetter({ scene, low });
  renderer.compileAsync?.(wetter3d.regen, camera, scene)?.catch?.(() => {}); // (der Regen zeichnet sich ab dem ersten Bild nicht mehr: vorab übersetzen)
  // ── Festtagsdeko (Runde 69, ../festtage.js, scene/festtage3d.js): im Dezember Weihnachten mit Schnee, im Oktober
  // Halloween — nach dem Kalender in deutscher Zeit aus der Serverzeit; sonst wird nichts geladen ──
  const festtage3d = baueFesttage({ scene, saal, renderer, camera, low });
  let wetterHell = 0;
  // ── Events der Runde 45 (seit 27.11.2026): Tornado, Flut, Ufo — Startzeit vom Server (pk:partyfx), Ablauf aus
  // ../tornado.js, ../flut.js, ../ufo.js; alle sehen dasselbe ──
  const tornado3d = baueTornado({ eltern: scene, low, hoehe: 7.2 });
  // ── Illusionswürfel (Runde 61, ../wuerfel.js, scene/wuerfel3d.js): Stand aus der Serverzeit (party.wuerfel). Beim
  // Dichtwerden entscheidet sich, wer drin ist — danach ist die Wand für beide Seiten eine Grenze (wuerfelGrenze).
  const wuerfel3d = baueWuerfel({ eltern: scene, low });
  setTimeout(() => !disposed && wuerfel3d.vorbereiten(renderer, camera, scene), 1500);
  let wf = null; // wuerfelJetzt() dieses Bilds
  let wuerfelZu = false;
  let ichImWuerfel = false;
  let wuerfelProbe = null; // Prüfstand: fester Stand statt Serverzeit (_wuerfel)
  /** Schwebt diese Figur gerade im dichten Würfel? (die eigene: beim Schließen entschieden) */
  const imWuerfelJetzt = (f) => wuerfelZu && (f.id === ich ? ichImWuerfel : (f.ebene || 0) === EBENE.saal && imWuerfel(f.x, f.z));
  // Solange die Wände fahren (noch nicht oder nicht mehr dicht), zählt, wo man gerade steht.
  /** Steht man selbst im Kasten (dicht: beim Schließen entschieden; sonst nach dem Ort)? */
  const wuerfelInnen = () => (wuerfelZu ? ichImWuerfel : !!wf && meineEbene === EBENE.saal && imWuerfel(meinOrt.x, meinOrt.z));
  /** Auf welcher Seite der Wand steht diese Figur? */
  const wuerfelSeite = (f) => (f.id === ich ? wuerfelInnen() : (f.ebene || 0) === EBENE.saal && imWuerfel(f.x, f.z));
  /** Steht die Wand schon so hoch, dass sie zwischen einem selbst und der Stelle (x, z) den Blick versperrt? */
  const wuerfelTrennt = (x, z) => !!wf && wf.wand > 0.5 && imWuerfel(x, z) !== wuerfelInnen();
  /** Ziel für E hinter der Wand (Person oder Stelle unter dem Fadenkreuz)? */
  function wuerfelZielWeg(z) {
    if (!wf || wf.wand <= 0.5 || meineEbene !== EBENE.saal) return false;
    const wer = z.person ?? z.anhaengen ?? z.anstossen ?? z.malen;
    const p = wer !== undefined ? figuren.get(wer) : zielTreffer?.point;
    return !!p && wuerfelTrennt(p.x, p.z);
  }
  function wuerfelSchritt(dt, time, ms) {
    wf = wuerfelProbe ? wuerfelJetzt(wuerfelProbe.w, wuerfelProbe.ms ?? ms) : wuerfelJetzt(saal.technik.stand.wuerfel, ms);
    const dicht = !!wf && wf.dicht;
    if (dicht !== wuerfelZu) {
      wuerfelZu = dicht;
      ichImWuerfel = false;
      if (dicht && figuren.has(ich)) {
        // wer auf der gläsernen VIP-Fläche, im Käfig, auf dem Sofa oder an der Stange ist, bleibt, wo er ist
        const frei = meineEbene === EBENE.saal && !sitzVon.has(ich) && !stangeVon.has(ich) && !kaefigVon.has(ich) && !hockeyVon.has(ich);
        ichImWuerfel = frei && imWuerfel(meinOrt.x, meinOrt.z, -0.25);
        if (frei) {
          // wer genau in der Wand stand, wird auf seine Seite gestellt
          [meinOrt.x, meinOrt.z] = wuerfelGrenze(meinOrt.x, meinOrt.z, ichImWuerfel);
          auto = null;
          ortOffen = true;
        }
        opts.onWuerfel?.(ichImWuerfel ? "drin" : "draussen");
      } else if (!dicht) opts.onWuerfel?.("offen");
    }
    // versetzt worden (neuer DJ ans Pult, Security, Ufo …): steht man danach deutlich auf der anderen Seite, gilt die
    else if (dicht && meineEbene === EBENE.saal && imWuerfel(meinOrt.x, meinOrt.z, ichImWuerfel ? -1.2 : 1.2) !== ichImWuerfel && imWuerfel(meinOrt.x, meinOrt.z) !== ichImWuerfel) ichImWuerfel = !ichImWuerfel;
    // Boxen, Nebelmaschinen, Flammenwerfer und Schaumkanonen fahren in den Boden, während die Wände hochfahren (und beim
    // Öffnen wieder herauf) — zügiger als die Wand, damit die Boxentürme nicht lange durch sie hindurchragen
    saal.technik.versenke(wf ? wf.wand * 1.8 : 0);
    wuerfel3d.update(dt, time, wf, { a: saal.technik.farben.a, b: saal.technik.farben.b, kick: saal.technik.spielt ? saal.technik.kick : 0, bass: saal.technik.spielt ? saal.technik.kick : 0, daempfen: blitzDaempfen, camera });
  }
  const flut3d = baueFlut({ eltern: scene, halbX: SAAL.halbX, halbZ: SAAL.halbZ, low });
  // Effekte an den Figuren (Runde 53): Lichtspuren, Sprung-Glitzer, Kuss-Herzen, Aura (./partyEffekte.js)
  const effekte = baueEffekte({ eltern: scene, low });
  const ufo3d = baueUfo({ eltern: scene });
  let tornadoAb = null;
  let tornadoSek = null;
  let tornadoGepackt = false;
  const tornadoVon = new Map(); // id → { x, z } (wo die Figur beim Sog stand)
  let kloTuerVorher = false; // Klotür im vorigen Bild offen? (Musik im WC)
  let flutAb = null;
  let flutSek = null;
  let flutPegelJetzt = 0;
  // Schwimmtiere (seit 29.11.2026, Nutzer: „Hitbox der Reifen und Schwimmringe und reinsetzen mit rumtreiben“):
  // wer in welchem sitzt (id → Nummer), wo ein Tier nach dem Aussteigen treibt (Stelle + Zeit), Strömung und Paddeln
  const tierVon = new Map();
  const tierLos = SCHWIMMTIERE.map(() => null);
  const TIER = { treiben: 0.45, paddeln: 1.5, radius: 0.72, hoch: 0.15 };
  const tierGeschubst = SCHWIMMTIERE.map(() => 0); // wann zuletzt ein Schubs gemeldet wurde (je Tier)
  const reitetTier = () => tierVon.has(ich) && flutSek !== null && flutPegelJetzt > 0.3 && meineEbene === EBENE.saal;
  /** Lage von Schwimmtier i jetzt: unter dem, der drin sitzt; sonst wo es nach dem Aussteigen treibt; sonst sein Weg. */
  function tierOrt(i) {
    for (const [id, nr] of tierVon) {
      if (nr !== i) continue;
      const f = figuren.get(id);
      const o = id === ich ? meinOrt : f;
      // (Kopf von Ente und Flamingo in Blickrichtung — vorher um 180° verdreht: man saß rückwärts auf der Ente)
      if (o) return { x: o.x, z: o.z, y: flutPegelJetzt, dreh: o.r ?? 0, sichtbar: true, wer: id };
    }
    const l = tierLage(flutSek, i);
    const los = tierLos[i];
    if (!los || !l.sichtbar) return l;
    const s = zeitJetzt - los.t;
    return { x: los.x + Math.sin(s * 0.3 + i) * 0.6 * Math.min(1, s / 6), z: los.z + Math.cos(s * 0.27 + i * 2) * 0.6 * Math.min(1, s / 6), y: l.y, dreh: l.dreh, sichtbar: true };
  }
  let ufoEvt = null; // { ab, opfer, gast: { x, y, z }, ziel, versetzt }
  let ufoSek = null;
  let ufoLageJetzt = null;
  /** Jedes Bild, früh: Zeiten der Events, wer vom Tornado gepackt wird, Wasser, Ufo (und wohin der eigene Gast muss). */
  function eventsSchritt(dt, time) {
    const ms = Date.now() + partyVersatz;
    // Tornado
    tornadoSek = tornadoAb !== null ? (ms - tornadoAb) / 1000 : null;
    if (tornadoSek !== null && tornadoSek > TORNADO.dauer) {
      tornadoAb = null;
      tornadoSek = null;
      tornadoVon.clear();
    }
    if (tornadoSek !== null && !tornadoGepackt && tornadoSek >= TORNADO.sog) {
      // beim Sog: wer jetzt auf der Tanzfläche steht (nicht auf dem Sofa, nicht an der Stange), wird gepackt
      tornadoGepackt = true;
      for (const f of figuren.values()) {
        const o = f.id === ich ? meinOrt : f;
        const eb = f.id === ich ? meineEbene : f.ebene || 0;
        if (eb === EBENE.saal && plattformBei(o.x, o.z) === "flaeche" && !sitzVon.has(f.id) && !stangeVon.has(f.id) && !geraetVon.has(f.id)) tornadoVon.set(f.id, { x: o.x, z: o.z });
      }
    }
    tornado3d.update(dt, time, tornadoSek !== null ? tornadoStaerke(tornadoSek) : 0, saal.technik.farben.a);
    wuerfelSchritt(dt, time, ms);
    // Flut
    flutSek = flutAb !== null ? (ms - flutAb) / 1000 : null;
    if (flutSek !== null && flutSek > FLUT_DAUER) {
      flutAb = null;
      flutSek = null;
      tierVon.clear();
      tierLos.fill(null);
    }
    flutPegelJetzt = flutSek !== null ? flutPegel(flutSek) : 0;
    if (flutSek !== null) {
      const waten = [];
      for (const f of figuren.values()) {
        const eb = f.id === ich ? meineEbene : f.ebene || 0;
        if (eb === EBENE.saal && zoneBei(f.x, f.z) === "saal") waten.push({ id: f.id, x: f.x, z: f.z, geht: !!f.geht });
      }
      flut3d.update(dt, time, { sek: flutSek, pegel: flutPegelJetzt, schwall: flutSchwall(flutSek), waten, lagen: SCHWIMMTIERE.map((_, i) => tierOrt(i)) });
    } else flut3d.update(dt, time, {});
    // Ufo
    ufoSek = ufoEvt ? (ms - ufoEvt.ab) / 1000 : null;
    if (ufoSek !== null && ufoSek > UFO.ende) {
      ufoEvt = null;
      ufoSek = null;
    }
    ufoLageJetzt = ufoEvt ? ufoLage(ufoSek, ufoEvt.gast, ufoEvt.ziel) : null;
    const gl = ufoEvt ? gastLage(ufoSek) : null;
    ufo3d.update(dt, time, ufoLageJetzt, gl && gl.art === "sinkt" ? 0 : ufoEvt ? ufoEvt.gast.y : 0);
    // der eigene Gast an Bord: sobald er weg ist, steht er (unsichtbar) schon auf der Straße — und fliegt nicht mehr mit
    if (ufoEvt && ufoEvt.opfer === ich && gl && (gl.art === "weg" || gl.art === "sinkt") && !ufoEvt.versetzt) {
      ufoEvt.versetzt = true;
      meineEbene = EBENE.saal;
      meinOrt.x = ufoEvt.ziel.x;
      meinOrt.z = ufoEvt.ziel.z;
      meinOrt.r = 0;
      auto = null;
      ortOffen = true;
      ichTeil = null;
      ichOben = false;
      opts.onFlug?.("gelandet");
    }
  }
  /** Wird man selbst gerade vom Tornado oder vom Ufo getragen? Dann läuft man nicht selbst. */
  const gepacktIch = () => (tornadoSek !== null && tornadoVon.has(ich) && tornadoSek < TORNADO.landen) || (ufoEvt !== null && ufoEvt.opfer === ich && ufoSek !== null && ufoSek >= UFO.strahl && ufoSek < UFO.absetzen);
  let wetterZuletzt = null; // bis zu welcher Serverzeit die Blitze schon gezählt sind
  let wetterVersatz = 0; // nur für den Prüfstand (_wetterZeit): Wetter einer anderen Zeit zeigen
  let regenGemeldet = 0;
  let wetterJetzt = { regen: 0, wolken: 0, gewitter: false, schauer: null, imFreien: false };
  const donnerWarten = []; // [{ um (performance.now), laut, rate }]
  const wetterNachblitz = []; // [{ um (performance.now), hell }] — der Himmel flackert einmal nach
  function wetterSchritt(dt, time, schnitt, draussen) {
    const ms = Date.now() + partyVersatz + wetterVersatz;
    const w = festWetter(wetterBei(ms), festtage3d.festtag); // (im Dezember Schnee statt Regen, kein Gewitter)
    const zone = zoneBei(meinOrt.x, meinOrt.z);
    const imFreien = (!!schnitt || rutschtIch() || meineEbene === EBENE.dach || (meineEbene === EBENE.saal && draussen && (zone === "strasse" || zone === "hof" || zone === "festwiese")) || camera.position.y > SAAL.hoehe + 0.4) && !inKabineIch(); // (Runde 59: in der Aufzugkabine regnet es nicht)
    const unten = meineEbene === EBENE.keller;
    wetterJetzt = { ...w, imFreien };
    // Blitze seit dem letzten Bild (nach einer Pause des Fensters höchstens die letzten zwei Sekunden)
    if (wetterZuletzt === null || ms - wetterZuletzt > 2000) wetterZuletzt = ms - 20;
    if (w.gewitter && w.schauer) {
      for (const b of blitzeZwischen(w.schauer, wetterZuletzt + 1, ms)) {
        wetter3d.schlag(b.x, b.z, b.stark);
        // Schein am Himmel und im Grundlicht: ein Blitz und 0,19 s später ein zweiter, schwächerer — zwei in einer
        // Fünftelsekunde, weit unter der Grenze von fünf je Sekunde; mit „Blitzlicht dämpfen“ nur ein schwacher Schein
        if (imFreien) {
          wetterHell = Math.max(wetterHell, (blitzDaempfen ? 0.15 : 0.95) * b.stark);
          if (!blitzDaempfen) wetterNachblitz.push({ um: performance.now() + 190, hell: 0.7 * b.stark });
        }
        // der Donner kommt mit dem Schall: 180–340 m → gut eine halbe bis eine Sekunde später; ferner klingt er tiefer
        donnerWarten.push({ um: performance.now() + (b.weit / SCHALL) * 1000, laut: (imFreien ? 1 : unten ? 0.15 : 0.5) * (0.6 + 0.4 * b.stark), rate: 1.05 - (b.weit - 180) / 800 });
      }
    }
    wetterZuletzt = ms;
    for (let i = donnerWarten.length - 1; i >= 0; i -= 1) {
      if (performance.now() < donnerWarten[i].um) continue;
      opts.onDonner?.(donnerWarten[i]);
      donnerWarten.splice(i, 1);
    }
    for (let i = wetterNachblitz.length - 1; i >= 0; i -= 1) {
      if (performance.now() < wetterNachblitz[i].um) continue;
      wetterHell = Math.max(wetterHell, wetterNachblitz[i].hell);
      wetterNachblitz.splice(i, 1);
    }
    wetterHell *= Math.exp(-dt * 3.5);
    saal.wetter(w.wolken, wetterHell * 1.6, time);
    wetter3d.update(dt, time, { dichte: imFreien ? w.regen : 0, schnee: imFreien ? w.schnee : 0, kamera: camera.position, hell: wetterHell, hoehePx: renderer.domElement.height });
    // Regen als Ton: draußen voll, drinnen trommelt er leise aufs Dach, unten in den Kabinen hört man nichts
    const laut = w.regen * (imFreien ? 1 : unten ? 0 : 0.25);
    if (Math.abs(laut - regenGemeldet) > 0.02 || (laut === 0 && regenGemeldet !== 0)) {
      regenGemeldet = laut;
      opts.onRegen?.(Math.round(laut * 100) / 100);
    }
  }
  // Event „Flieger“: drei Jets mit Rauchfahnen knapp über dem Dach (scene/flieger.js)
  const flieger = baueFlieger(scene, { low });
  // Geheimnisse: Spiegelregen, Kaugummiblase, Leuchten vom Hausdrink (scene/ostereier.js)
  const eier = baueOstereier(scene, { low });
  // Geschenk vom Betreiber (Runde 69): Lichtkegel, Ring und Funken um die beschenkte Person (scene/partyGeschenke.js)
  const geschenkMoment = createGeschenkMoment(scene, { low });
  // Echter Spiegel im WC: Für sein Bild wird die eigene Figur kurz eingeblendet — in der Ich-Sicht ist sie sonst
  // unsichtbar, und man sähe im Spiegel alle außer sich selbst.
  // ── Alles einmal an die Grafikkarte geben (Runde 61, Nutzer: „kurzer Hänger beim ersten Betreten vom Keller“) ──
  // Übersetzt sind die Programme nach dem Laden (compileAsync oben) — aber Formen und Texturen lädt three.js erst hoch,
  // wenn ein Teil zum ersten Mal im Bild liegt. Gemessen: beim ersten Blick von der Straße auf den Club 281 Formen und
  // 19 Texturen in EINEM Bild (das Zehnfache eines normalen Bilds), im Flur zum Billard 38 + 24, in der Eisbar 68 + 12,
  // im Untergeschoss 27. Deshalb nach dem Übersetzen jedes Teil einmal zeichnen — in Portionen über einige Dutzend
  // Bilder (jede höchstens rund 5 ms, damit es nicht selbst zum Hänger wird): von weit oben mit einer Kamera, in deren
  // Bild die ganze Welt liegt, in einen einzigen Bildpunkt des Schirms (nicht in ein eigenes Ziel — das bräuchte von
  // jedem Material eine zweite Programm-Variante, siehe Spiegel). Zu sehen ist davon nichts. Nebenbei ist damit jedes
  // Programm einmal benutzt (three.js fragt beim ersten Mal seine Werte beim Treiber ab).
  //  · Eine Portion = die Teile, die für diesen Durchgang auf einer eigenen Ebene (layers) liegen; die Kamera sieht nur
  //    diese Ebene. Die Lichter liegen dauerhaft mit darauf: Ihre Zahl bestimmt die Programme, sie muss dieselbe sein
  //    wie im Hauptbild.
  //  · Ausgeblendetes (Spielgeräte im Spaßraum, Billard und Eisbar hinter ihren Türen, Halle der Abfahrt, Stadt über
  //    dem Dach …) wird für seinen Durchgang eingeblendet und danach wieder aus — nie eine Gruppe mit Licht.
  //  · Spiegel und alles mit eigenem onBeforeRender bleiben außen vor (sie zeichnen selbst).
  // Texturen aus Bilddateien, die erst später ankommen, holt texturenNachladen in kleinen Portionen nach.
  const EBENE_VORAB = 30;
  let vorabStand = null; // Prüfstand: { ms, bilder, teile, formen, texturen, laengste } des Durchgangs
  let vorabLaeuft = false;
  function vorabLaden() {
    if (disposed || vorabLaeuft) return;
    vorabLaeuft = true;
    vorabDurchgang(scene, {
      melde: (was, anteil, fertig) => meldeLaden(was === "bilder" ? 0.35 + 0.27 * anteil : 0.62 + 0.38 * anteil, was, fertig),
      ende: (stand) => {
        vorabStand = stand;
        texturenNachladen();
      },
    });
  }
  /**
   * Ein Durchgang für alles unter `wurzel`: erst die Texturen, dann die Teile in Portionen (siehe oben).
   * melde(was: "bilder" | "teile", anteil 0…1, fertig?) nach jedem Schritt, ende(stand) am Schluss.
   * → false, wenn die Wurzel in einer ausgeblendeten Gruppe mit Licht hängt (dann geschieht nichts).
   */
  function vorabDurchgang(wurzel, { melde = null, ende = null } = {}) {
    const t0 = performance.now();
    const m = renderer.info.memory;
    const vor = { formen: m.geometries, texturen: m.textures };
    const kam = new THREE.OrthographicCamera(-1000, 1000, 1000, -1000, 1, 3000);
    kam.up.set(0, 0, -1);
    kam.position.set(0, 1500, 0);
    kam.lookAt(0, 0, 0);
    kam.updateMatrixWorld(true);
    kam.layers.set(EBENE_VORAB);
    const ohneHaken = THREE.Object3D.prototype.onBeforeRender;
    // ausgeblendete Vorfahren der Wurzel (das Innere der Geisterbahn ist aus, bis man drin ist)
    const oben = [];
    for (let p = wurzel.parent; p && p !== scene; p = p.parent) {
      if (p.visible) continue;
      if (enthaeltLicht(p)) return false;
      oben.unshift(p);
    }
    // die Lichter der ganzen Szene auf die Ebene (auch bei einem Teilbaum: ihre Zahl bestimmt die Programme)
    if (wurzel !== scene) {
      scene.traverse((o) => {
        if (o.isLight) o.layers.enable(EBENE_VORAB);
      });
    }
    const teile = []; // { o, zeigen: ausgeblendete Vorfahren (und o selbst) }
    const sammle = (o, zeigen) => {
      let z = zeigen;
      if (o.isLight) {
        o.layers.enable(EBENE_VORAB);
        return;
      }
      if (typeof o.getRenderTarget === "function" || o.onBeforeRender !== ohneHaken) return;
      if (!o.visible) {
        if (enthaeltLicht(o)) return;
        z = [...zeigen, o];
      }
      if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material) teile.push({ o, zeigen: z });
      for (const c of o.children) sammle(c, z);
    };
    sammle(wurzel, oben);
    const bereich = new THREE.Vector4();
    const schnitt = new THREE.Vector4();
    let i = 0;
    let stueck = 40;
    const portionen = []; // Prüfstand: [Teile, ms] je Portion
    let bilder = 0;
    let laengste = 0;
    const schritt = () => {
      if (disposed) return;
      const tS = performance.now();
      const bis = Math.min(teile.length, i + stueck);
      const gezeigt = [];
      for (let k = i; k < bis; k += 1) {
        const t = teile[k];
        if (!t.o.parent) continue; // inzwischen entfernt
        t.o.layers.enable(EBENE_VORAB);
        for (const v of t.zeigen) {
          if (v.visible) continue;
          v.visible = true;
          gezeigt.push(v);
        }
      }
      renderer.getViewport(bereich);
      renderer.getScissor(schnitt);
      const schnittAn = renderer.getScissorTest();
      const schatten = renderer.shadowMap.autoUpdate;
      const matrizen = scene.matrixWorldAutoUpdate;
      try {
        renderer.shadowMap.autoUpdate = false;
        scene.matrixWorldAutoUpdate = false; // (die Matrizen stimmen vom Hauptbild; wo etwas steht, ist hier ohnehin gleich)
        renderer.setViewport(0, 0, 1, 1);
        renderer.setScissor(0, 0, 1, 1);
        renderer.setScissorTest(true);
        renderer.render(scene, kam);
      } catch (e) {
        console.warn("[partykeller] vorab laden:", e?.message || e);
        i = teile.length;
      } finally {
        renderer.shadowMap.autoUpdate = schatten;
        scene.matrixWorldAutoUpdate = matrizen;
        renderer.setViewport(bereich);
        renderer.setScissor(schnitt);
        renderer.setScissorTest(schnittAn);
        for (const v of gezeigt) v.visible = false;
        for (let k = i; k < bis; k += 1) teile[k].o.layers.disable(EBENE_VORAB);
      }
      const ms = performance.now() - tS;
      laengste = Math.max(laengste, ms);
      if (import.meta.env.DEV) portionen.push([bis - i, Math.round(ms * 10) / 10]);
      bilder += 1;
      i = Math.max(i, bis);
      melde?.("teile", i / Math.max(1, teile.length), i >= teile.length);
      // die nächste Portion so groß, dass sie rund 5 ms braucht — sie wächst höchstens auf das Anderthalbfache (teure
      // Teile liegen in Haufen beieinander: 300 auf einmal brauchten gemessen bis zu 123 ms), zwischen 8 und 160 Teilen
      stueck = Math.max(8, Math.min(160, Math.round(stueck * Math.min(1.5, 5 / Math.max(0.5, ms)))));
      if (i < teile.length) requestAnimationFrame(schritt);
      else ende?.({ ms: Math.round(performance.now() - t0), bilder, teile: teile.length, formen: m.geometries - vor.formen, texturen: m.textures - vor.texturen, laengste: Math.round(laengste * 10) / 10, portionen });
    };
    // zuerst die Texturen einzeln (sie sind das Teure: je Bild so viele, wie in rund 4 ms gehen, mindestens eine),
    // dann die Teile in Portionen
    const offen = offeneTexturen(wurzel);
    const texAlle = Math.max(1, offen.length);
    melde?.("bilder", 0, false);
    if (!teile.length) melde?.("teile", 1, true);
    const texSchritt = () => {
      if (disposed) return;
      const tS = performance.now();
      while (offen.length && performance.now() - tS < 4) ladeTextur(offen.pop());
      melde?.("bilder", 1 - offen.length / texAlle, false);
      const ms = performance.now() - tS;
      laengste = Math.max(laengste, ms);
      bilder += 1;
      if (import.meta.env.DEV) portionen.push(["tex", Math.round(ms * 10) / 10]);
      requestAnimationFrame(offen.length ? texSchritt : schritt);
    };
    requestAnimationFrame(texSchritt);
    return true;
  }
  const TEX_FELDER = ["map", "emissiveMap", "alphaMap", "normalMap", "roughnessMap", "metalnessMap", "bumpMap", "aoMap", "lightMap"];
  /** Texturen an Materialien der Szene (oder unter `wurzel`), deren Bild fertig ist und die noch nie auf der Grafikkarte waren. */
  function offeneTexturen(wurzel = scene) {
    const liste = [];
    const gesehen = new Set();
    wurzel.traverse((o) => {
      if (!o.material) return;
      for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
        for (const feld of TEX_FELDER) {
          const tex = mat?.[feld];
          if (!tex?.isTexture || tex.isVideoTexture || tex.isRenderTargetTexture || tex.isCompressedTexture || gesehen.has(tex)) continue;
          gesehen.add(tex);
          const bild = tex.image;
          const fertig = bild && (bild.complete === undefined ? (bild.width || 0) > 0 : bild.complete && bild.naturalWidth > 0);
          if (fertig && tex.version > 0 && !renderer.properties.get(tex).__webglTexture) liste.push(tex);
        }
      }
    });
    return liste;
  }
  function ladeTextur(tex) {
    try {
      renderer.initTexture(tex);
    } catch {
      /* diese eine nicht — sie lädt dann beim ersten Hinsehen */
    }
  }
  /**
   * Texturen, deren Bilddatei erst nach vorabLaden ankommt (Plakate, Fotos): alle 400 ms nachsehen und höchstens zwei
   * hochladen, eine halbe Minute lang. Laufende Leinwände fasst das nicht an (nur, was noch nie hochgeladen war).
   */
  function texturenNachladen() {
    const ende = performance.now() + 30000;
    const schritt = () => {
      if (disposed || performance.now() > ende) return;
      for (const tex of offeneTexturen().slice(0, 2)) ladeTextur(tex);
      setTimeout(schritt, 400);
    };
    setTimeout(schritt, 400);
  }
  // ── Das Innere der Geisterbahn vorab (Runde 77, Nutzer: „beim ersten Einfahren hat es kurz gelagged (im ersten
  // Fahrstuhl der Geisterbahn)“) ──
  // Es entsteht erst beim Einsteigen (geisterbahn3d.js, je Bild ein Raum) — also lange nach dem Vorab-Laden beim Start.
  // Gemessen ohne das hier: beim Einfahren durch Tür A 6 neue Programme, 94 Formen und 13 Texturen in EINEM Bild =
  // 382 ms Standbild; in der Fahrt noch einmal bis 364 ms. Deshalb, sobald es gebaut ist (und noch einmal, wenn der
  // Bausatz mit der Deko da ist): seine Programme im Hintergrund übersetzen (compileAsync nimmt auch Ausgeblendetes, und
  // jedes Teil mit seiner eigenen Variante), danach alles in Portionen hochladen wie beim Start (vorabDurchgang).
  let geisterVorab = 0; // Stand von saal.geister.innenNeu, für den vorbereitet wird
  let geisterVorabLaeuft = false;
  let geisterVorabStand = null; // Prüfstand: wie vorabStand, dazu gesamt (ms ab dem Anstoß) und stufe
  function geisterVorbereiten() {
    const neu = saal.geister.innenNeu;
    if (disposed || geisterVorabLaeuft || neu === geisterVorab) return;
    geisterVorab = neu;
    geisterVorabLaeuft = true;
    const t0 = performance.now();
    const fertig = (stand) => {
      geisterVorabLaeuft = false;
      geisterVorabStand = { ...stand, gesamt: Math.round(performance.now() - t0), stufe: neu };
    };
    const innen = saal.geister.innen;
    let uebersetzt;
    try {
      uebersetzt = Promise.resolve(renderer.compileAsync?.(innen, camera, scene));
    } catch (e) {
      uebersetzt = Promise.reject(e);
    }
    uebersetzt
      .catch((e) => console.warn("[partykeller] Geisterbahn vorbereiten:", e?.message || e))
      .then(() => {
        if (disposed) return;
        if (vorabDurchgang(innen, { ende: fertig }) === false) fertig({});
      })
      .catch((e) => {
        console.warn("[partykeller] Geisterbahn vorab laden:", e?.message || e);
        fertig({});
      });
  }
  // Spiegel (WC, Wasser unten) zeichnen ihr Bild in ein eigenes Bild statt auf den Schirm — dafür braucht jedes Material
  // eine eigene Programm-Variante (ohne Tonemapping, anderer Farbraum). Beim ersten Spiegelbild wurden sie alle auf
  // einmal übersetzt: gemessen 1,3 s Standbild beim ersten Betreten des WCs (Nutzer 26.11.2026: „lagged komplett bei
  // der Aktivierung vom Spiegel“). Deshalb kurz nach dem Start im Hintergrund vorbereiten (compileAsync: der Browser
  // übersetzt parallel) — und den WC-Spiegel erst zeigen, wenn das fertig ist (bis dahin die hellblaue Platte).
  let spiegelGeplant = false;
  let spiegelVorbereitet = false;
  let spiegelBereit = false;
  function spiegelVorbereiten() {
    if (spiegelVorbereitet) return;
    spiegelVorbereitet = true;
    const ziel = saal.kloSpiegel?.getRenderTarget?.();
    if (!ziel) {
      spiegelBereit = true;
      return;
    }
    const vorher = renderer.getRenderTarget();
    let fertig = Promise.resolve();
    try {
      renderer.setRenderTarget(ziel);
      const fuerBild = renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(null);
      // (und der Spiegel selbst — sein Material zeichnet auf den Schirm und war bis dahin nie zu sehen)
      fertig = Promise.all([fuerBild, renderer.compileAsync(saal.kloSpiegel, camera, scene)]);
    } catch (e) {
      console.warn("[partykeller] Spiegel vorbereiten:", e?.message || e);
    } finally {
      renderer.setRenderTarget(vorher);
    }
    // danach einmal unsichtbar aus dem WC heraus in das Spiegelbild zeichnen: Die erste Benutzung eines Programms
    // kostet noch einmal (three.js fragt dann seine Werte beim Grafiktreiber ab) — gemessen gut 100 ms, die sonst
    // beim Betreten anfielen
    const einueben = () => {
      try {
        const kam = new THREE.PerspectiveCamera(75, 2, 0.05, 40);
        kam.position.set((KLO.x0 + KLO.x1) / 2 + 1.2, 1.6, (KLO.z0 + KLO.z1) / 2);
        kam.lookAt(KLO.x0, 1.4, (KLO.z0 + KLO.z1) / 2);
        const schatten = renderer.shadowMap.autoUpdate;
        const vor = renderer.getRenderTarget();
        renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(ziel);
        renderer.render(scene, kam);
        // die eigene Figur: in der Ich-Sicht unsichtbar, im Spiegel zu sehen — ihr erstes Zeichnen (Formen und Bilder
        // auf die Grafikkarte) fiele sonst genau auf das Betreten
        const f = figuren.get(ich);
        if (f) {
          const war = f.holder.visible;
          f.holder.visible = true;
          kam.position.set(f.holder.position.x, f.holder.position.y + 1.4, f.holder.position.z + 2.5);
          kam.lookAt(f.holder.position.x, f.holder.position.y + 1, f.holder.position.z);
          renderer.render(scene, kam);
          f.holder.visible = war;
        }
        renderer.setRenderTarget(vor);
        renderer.shadowMap.autoUpdate = schatten;
      } catch (e) {
        console.warn("[partykeller] Spiegel einüben:", e?.message || e);
      }
      spiegelBereit = true;
    };
    fertig.then(
      () => setTimeout(einueben, 0),
      () => (spiegelBereit = true),
    );
  }
  // Kamera-Leinwand (seit 27.11.2026, ../kamera.js, scene/kamera3d.js): eine zweite Kamera zeichnet den Saal in ein
  // kleines Bild für die Leinwände an LED-Wand und Bühne. Erst, wenn der Spiegel fertig vorbereitet ist (spiegelBereit):
  // Bis Runde 82 zeichnete sie in ein eigenes Bildziel und brauchte dessen Programm-Varianten; seitdem zeichnet sie in
  // eine Ecke des Spielbilds und nutzt die des Hauptbilds — nur wenn das Kopieren dort nicht geht, wieder das Bildziel.
  // Vorher bleibt ihr Feld schwarz. Im Sparmodus nicht.
  const kamera3d = low ? null : baueKamera({ renderer });
  let kamGezeigt = false; // hat die Leinwand schon ein Bild?
  let kamTex = null; // das Bild, das die Leinwände gerade zeigen (wechselt, wenn sich die Größe des Spielbilds ändert)
  let kamUhr = 0; // Sekunden seit dem letzten Kamerabild
  let kamDt = 1 / 60; // geglättete Dauer eines Bilds
  let kamZeichnet = false; // für den Prüfstand: wurde im letzten Bild gezeichnet?
  let kamPause = false; // für den Prüfstand: Kamera anhalten (Kosten messen)
  let kamMs = 0; // für den Prüfstand: Zeit im Browser je Kamerabild (gleitender Schnitt)
  /**
   * Ein Kamerabild, wenn es Zeit ist und eine Fläche der Kamera im Blick liegt. draussen: man steht nicht im Saal;
   * dt: echte Dauer des letzten Bilds. Gerufen VOR dem Hauptbild (Runde 82). → true, wenn gezeichnet wurde: Dann hat
   * dieses Zeichnen die Matrizen der Szene schon gerechnet.
   * Gemessen (27.11.2026): Ein Kamerabild kostet 3–6 ms im Browser — fast nur Zeichenaufrufe (200–360), kaum Pixel.
   * Deshalb 24 Bilder je Sekunde wie Film statt jedes Bild, auf langsamen Rechnern weniger: unter 45 Bildern je
   * Sekunde 12, unter 28 nur 6 (dort kostet ein Kamerabild so viel wie ein halbes Hauptbild).
   * Runde 82: Mit zwölf tanzenden Gästen zeigt die Publikumskamera rund 1000 Zeichenaufrufe (6–11 ms im Prüfstand) —
   * deshalb bekommt sie höchstens ein Achtel der Zeit: Wird ein Kamerabild teuer, kommen weniger (mindestens 8 je
   * Sekunde), statt dass das Spielbild langsamer wird.
   */
  /**
   * Was beim Kamerabild aus sein muss: die Flächen selbst (die Grafikkarte läse und schriebe dasselbe Bild), alles an
   * der Spielkamera (Gläser, Leuchtstäbe der Ich-Sicht) und der WC-Spiegel (zeichnete sonst sein eigenes Bild mit).
   * r82: false nur für den Prüfstand (_kamVergleich) — ohne die Ausblendungen aus Runde 82.
   */
  function kamAus(r82 = true) {
    // (und das Innere der Geisterbahn: Es liegt unter der Erde, keine Kamera im Saal sieht es — gezeichnet hätte es
    // trotzdem, sobald es im Blickwinkel lag, und dafür neue Programm-Varianten gebraucht: gemessen 285 ms Standbild im
    // zweiten Aufzug der Geisterbahn, Runde 77)
    const aus = [...saal.technik.kamera.tafeln, ...saal.wiese.kameraTafeln, camera, saal.geister.innen];
    if (saal.kloSpiegel) aus.push(saal.kloSpiegel);
    // (die Kamera steht im Saal: Untergeschoss, Leute darin und auf dem Dach sieht sie nicht — außer bei einem Flug)
    if (!fl) {
      aus.push(...sichtGruppen().saal.filter((o) => o.visible));
      for (const fg of figuren.values()) if (fg.id !== ich && fg.holder.visible && figurVerdeckt(fg, "saal")) aus.push(fg.holder);
      // (Runde 82) wie sichtAus("saal"): die Barkeeper auf dem Dach und im Keller, das Casino hinter der geschlossenen
      // Tür des Foyers — gemessen gut 30 Aufrufe je Kamerabild, mit _kamVergleich 0 Bildpunkte anders. Nur unsichtbar,
      // nicht ohne Matrix wie dort: Das Kamerabild rechnet die Matrizen für das ganze Bild (das Hauptbild danach nicht).
      if (r82) {
        for (const npc of [keeperDach, keeperKeller]) if (npc.holder.visible) aus.push(npc.holder);
        if (saal.oben.vipTuerOffen(2) < 0.02 && casino3d.gruppe.visible) aus.push(casino3d.gruppe);
      }
    }
    return aus;
  }
  function kameraSchritt(draussen, ichZeigen, dt) {
    kamZeichnet = false;
    kamUhr += dt;
    kamDt += (Math.min(dt, 0.2) - kamDt) * 0.05;
    if (!kamera3d || !spiegelBereit || kamPause) return false;
    // (Runde 77) in der Geisterbahn hinter geschlossenen Türen oder unter der Erde sieht man keine der Flächen —
    // kameraImBild prüft nur den Blickwinkel, nicht, ob Erde dazwischen liegt
    if (sichtJetzt === "geister") return false;
    const k = saal.technik.kamera;
    // (seit 3.12.2026 zeigt auch der Bildschirm der Festwiese das Kamerabild — Nutzer: „beim Screen die Kamera vom DJ
    // abgebildet, damit man es besser sieht“. Draußen also nur, wenn man ihn sieht; drinnen wie bisher die Flächen an
    // LED-Wand und Bühne, beim Fliegen auch er.)
    const wieseSieht = saal.wiese.kameraImBild(camera);
    if (draussen ? !wieseSieht : !wieseSieht && !k.imBild(camera)) return false;
    // (draußen höchstens 12: gemessen 3.12.2026 vor dem Wiesen-Bildschirm kostete das Kamerabild bei 24 je Sekunde
    // rund 5 ms je Hauptbild, und man steht dort mindestens 8 m davor — 12 Bilder reichen, um den DJ zu erkennen)
    const knapp = kamMs > 0 ? 1 / Math.max(8, Math.min(24, 125 / kamMs)) : 0; // (Runde 82: 125 ms je Sekunde)
    const abstand = Math.max(knapp, kamDt > 1 / 28 ? 1 / 6 : kamDt > 1 / 45 || draussen ? 1 / 12 : 1 / 24);
    if (kamGezeigt && kamUhr < abstand) return false;
    kamUhr = Math.min(kamUhr - abstand, abstand);
    kamera3d.stelle(k.lage, k.bezug);
    const f = figuren.get(ich);
    const t0 = performance.now();
    const gezeichnet = kamera3d.zeichne(scene, kamAus(), f && ichZeigen ? [f.holder] : []);
    kamMs += (performance.now() - t0 - kamMs) * 0.1;
    if (!gezeichnet) return false; // (Spielbild zu klein für die Ecke)
    kamZeichnet = true;
    if (kamera3d.textur !== kamTex) {
      kamTex = kamera3d.textur;
      kamGezeigt = true;
      k.bild(kamTex);
      saal.wiese.setKamera(kamTex);
    }
    return true;
  }
  // ── Nicht zeichnen, was man von hier aus nicht sehen kann (Leistung, seit 29.11.2026, Nutzer: „Performance schärfen,
  // alles soll gleich aussehen“) ──
  // Gemessen: Im Untergeschoss gehörten von gut 1400 Zeichenaufrufen je Bild nur rund 140 zum Untergeschoss — three.js
  // zeichnete den Saal darüber, Bühne, Spaßraum, Straße und Stadt mit, die man von dort nie sieht (es ist rundum zu). Auf
  // der Dachterrasse dasselbe mit Bühnentechnik und Spaßraum unter dem geschlossenen Dach. Ausgeblendet wird nur für ein
  // Bild (sichtAus → zeichnen → sichtZurueck), nie ein Licht oder eine Gruppe mit Licht (deren Zahl bestimmt die Shader),
  // nie die eigene Figur. Geprüft mit _sichtVergleich: dasselbe Bild mit und ohne Ausblenden, Pixel für Pixel.
  let sichtListen = null;
  const enthaeltLicht = (o) => {
    let ja = false;
    o.traverse((x) => {
      if (x.isLight) ja = true;
    });
    return ja;
  };
  function sichtGruppen() {
    if (sichtListen) return sichtListen;
    const g = (x) => x?.gruppe || x?.g || null;
    const keller = g(saal.keller);
    const ohneLicht = (liste) => liste.filter((o) => o && !o.isLight && !enthaeltLicht(o));
    sichtListen = {
      // im Untergeschoss: alles im Saal-Baum außer dem Untergeschoss selbst
      keller: ohneLicht(saal.root.children.filter((o) => o !== keller)),
      // auf dem Dach (Luke zu): Spaßraum und Untergeschoss liegen unter dem geschlossenen Dach. (Die Bühnentechnik
      // nicht: Teile von ihr ragen über das Dach — im Pixelvergleich bis zu 3 % des Bilds anders.)
      dach: ohneLicht([g(saal.spass), keller]),
      // im Saal: das Untergeschoss unter dem Boden
      saal: ohneLicht([keller]),
      // in der Halle des Casinos bei geschlossener Tür (Runde 59): alles außer dem Casino und dem Anbau mit dem Foyer
      casino: ohneLicht(saal.root.children.filter((o) => o !== casino3d.gruppe && o !== saal.oben.ziele.aufzugOben.parent)),
      // in der Aufzugkabine (Runde 59): nichts vom Saal — sie steht weit draußen, rundum zu
      kabine: ohneLicht(saal.root.children),
      // auf der Festwiese (Runde 60), Pixel für Pixel nachgeprüft: Vom Platz hinter dem Haus ist nur das Untergeschoss
      // ganz verdeckt — Spaßraum und Casino sieht man links neben dem Haus von außen, Lichtkegel der Bühnentechnik
      // ragen aus dem Dach. Von Gasse und Weg rechts am Haus sind auch Spaßraum und Casino ganz verdeckt (0 Bildpunkte
      // Unterschied, gut 600 Zeichenaufrufe weniger); die Bühnentechnik bleibt auch dort.
      wiese: ohneLicht([keller]),
      wieseOst: ohneLicht([g(saal.spass), keller, casino3d.gruppe]),
      // (Runde 61) draußen auf Straße und Hof, Pixel für Pixel nachgeprüft (324 Ansichten): Das Untergeschoss ist von
      // dort nie zu sehen (bis 103 Zeichenaufrufe). Von der Straße bei geschlossenen Türen auch der Spaßraum nicht (bis
      // 264) — bei offener Tür könnte man durch den Saal und die Fensterfront der Sitzecken hineinsehen, dann bleibt er.
      draussen: ohneLicht([keller]),
      strasseZu: ohneLicht([g(saal.spass), keller]),
      // (Runde 76, Leistungs-Check: im Hof die meisten Zeichenaufrufe überhaupt, gut 1900) im Hof bei geschlossener Tür
      // auch die Geisterbahn — sie steht hinter dem Haus, von drei Stellen im Hof in je acht Blicken 0 Bildpunkte
      // Unterschied (rund 90 Aufrufe). Von der Straße sieht man sie am rechten Ende (128 Bildpunkte): dort bleibt sie.
      // Casino, Spaßraum und Bühnentechnik sieht man vom Hof aus über das Dach bzw. durch die Halle — bleiben.
      hof: ohneLicht([keller, g(saal.geister)]),
      // (Runde 82, Leistungs-Check: der Spaßraum war mit gut 2100 Aufrufen der teuerste Ort — ohne eigene Regel) im
      // Spaßraum bei geschlossener Tür sieht man durch die Fensterfront in den Saal und durch die Fenster vorn in den
      // Hof — Untergeschoss und Geisterbahn (hinter dem Haus) nie. Das Casino darüber blendet sichtAus aus. Die Stadt
      // bleibt: Durch die Hoffenster sieht man Hof und Himmel.
      spass: ohneLicht([keller, g(saal.geister)]),
      // im Anbau rechts neben der Bar bei geschlossener Saaltür (Runde 60): nur Flur, Billardzimmer und Eisbar
      anbau: ohneLicht(saal.root.children.filter((o) => !saal.anbau.gruppen.includes(o))),
      // (Runde 71) in der Geisterbahn bei geschlossenen Türen bzw. unter der Erde: nur die Geisterbahn selbst
      geister: ohneLicht(saal.root.children.filter((o) => o !== saal.geister.gruppe)),
    };
    return sichtListen;
  }
  /**
   * Wo steht die Kamera so, dass ganze Bereiche verdeckt sind? → "keller" | "dach" | "saal" | null. Im Zweifel null
   * (dann wird alles gezeichnet): bei jedem Flug (Dach auf, Abfahrt, Achterbahn, Kippboden), in der Fotobox, draußen.
   */
  let sichtAbgeschaltet = false; // Prüfstand: Ausblenden aus (_sichtAbschalten), um Bilder mit und ohne zu vergleichen
  /** (Runde 82) Steht man im Spaßraum, die Kamera auch, und ist seine Tür zum Hof zu? (nicht auf der Rutsche, nicht im Flug) */
  function spassZu() {
    if (meineEbene !== EBENE.saal || fl || foto || rutschtIch() || zoneBei(meinOrt.x, meinOrt.z) !== "spass") return false;
    const k = camera.position;
    return saal.aussen.spassOffen < 0.02 && k.x > SPASS.x0 + 0.02 && k.x < SPASS.x1 - 0.02 && k.z > SPASS.z0 + 0.02 && k.z < SPASS.z1 - 0.02 && k.y > -SPASS.tief && k.y < SPASS.decke - 0.05;
  }
  function sichtOrt() {
    // in der Kabine bei geschlossener Tür sieht man nur die Kabine — außer in der letzten halben Sekunde der Fahrt: Da
    // wird die Ziel-Etage schon hinter der geschlossenen Tür gezeichnet, damit ihr erstes Bild (Matrizen, Texturen)
    // nicht in den Moment fällt, in dem die Tür aufgeht (gemessen: sonst 70–95 ms Lücke beim Öffnen)
    if (kabineZu() && !sichtAbgeschaltet && !(aufzugZ.fahrt && Date.now() + partyVersatz > aufzugZ.fahrt.an - 500)) return "kabine";
    if (foto || fl || sichtAbgeschaltet) return null;
    if (geisterVon.has(ich) && saal.geister.kameraDrin(camera.position, Date.now() + partyVersatz)) return "geister"; // (Runde 71)
    if (meineEbene === EBENE.keller) return camera.position.y < UG.hoch + KABINE.hoch - 0.05 ? "keller" : null;
    if (meineEbene === EBENE.dach) return camera.position.y > DACH.hoch + 0.3 ? "dach" : null;
    // (Runde 60) auf der Festwiese, unterhalb der Dachkante und nicht im Riesenrad: auf dem Platz hinter dem Haus
    // "wiese", in Gasse und Weg rechts am Haus (z über −15,9) "wieseOst" — was dort jeweils ganz verdeckt ist: sichtGruppen
    if (meineEbene === EBENE.saal && zoneBei(meinOrt.x, meinOrt.z) === "festwiese" && !radVon.has(ich) && camera.position.y < SAAL.hoehe - 1) return meinOrt.z > -15.9 ? "wieseOst" : "wiese";
    if (meineEbene === EBENE.empore && inHalle(camera.position.x, camera.position.z, EBENE.empore) && camera.position.y > CASINO.boden + 0.1 && camera.position.y < HALLE_DECKE - 0.1 && saal.oben.vipTuerOffen(2) < 0.02) return "casino";
    if (meineEbene === EBENE.saal && saal.anbau.tuerOffen < 0.02 && saal.anbau.kameraDrin(camera.position)) return "anbau"; // (Runde 60)
    if ((meineEbene === EBENE.saal || meineEbene === EBENE.empore) && zoneBei(meinOrt.x, meinOrt.z) === "saal" && camera.position.y > 0.2 && camera.position.y < SAAL.hoehe - 0.2) return "saal";
    if (spassZu()) return "spass"; // (Runde 82)
    // (Runde 61) zu Fuß auf Straße oder Hof (nicht auf der Rutsche, nicht über der Dachkante): sichtGruppen draussen / strasseZu
    if (meineEbene === EBENE.saal && !rutschtIch() && camera.position.y > 0.3 && camera.position.y < SAAL.hoehe - 1) {
      const zn = zoneBei(meinOrt.x, meinOrt.z);
      if (zn === "strasse") return saal.aussen.offen.every((v) => v < 0.02) ? "strasseZu" : "draussen";
      if (zn === "hof") return saal.aussen.offen[1] < 0.02 ? "hof" : "draussen";
    }
    return null;
  }
  /** Liegt diese Figur für den Ort verdeckt (andere Ebene, im Haus)? Die eigene nie. */
  function figurVerdeckt(f, ort) {
    if (!ort || f.id === ich) return false;
    const eb = f.ebene || 0;
    if (ort === "keller") return eb !== EBENE.keller;
    if (ort === "dach") return eb === EBENE.keller || eb === EBENE.empore || (eb === EBENE.saal && ["saal", "spass"].includes(zoneBei(f.x, f.z)));
    if (ort === "saal") return eb === EBENE.keller || eb === EBENE.dach;
    if (ort === "spass") return eb === EBENE.keller || imCasino(f.x, f.z, eb); // (Runde 82: das Casino liegt darüber)
    if (ort === "wiese") return eb === EBENE.keller;
    if (ort === "wieseOst" || ort === "strasseZu") return eb === EBENE.keller || (eb === EBENE.saal && zoneBei(f.x, f.z) === "spass");
    if (ort === "draussen" || ort === "hof") return eb === EBENE.keller;
    if (ort === "casino") return !imCasino(f.x, f.z, eb);
    if (ort === "anbau") return !(eb === EBENE.saal && imAnbau(f.x, f.z));
    if (ort === "kabine") return !((f.ebene || 0) === meineEbene && aufzugR.inKabine(meineEbene, f.x, f.z));
    if (ort === "geister") return !geisterVon.has(f.id);
    return false;
  }
  /**
   * Für das nächste Bild ausblenden → Liste der Objekte, die zurückgestellt werden müssen. Die großen Gruppen rechnen
   * dabei auch ihre Matrizen nicht (bis sie wieder zu sehen sind — dann rechnet das nächste Bild alles neu); die
   * Figuren schon (ihre Lage braucht das Spiel weiter).
   */
  const KEINE_MATRIX = () => {};
  function sichtAus(ort) {
    const weg = [];
    const aus = (o) => {
      if (!o || !o.visible) return;
      weg.push(o);
      o.visible = false;
    };
    for (const o of sichtGruppen()[ort]) {
      if (!o.visible) continue;
      aus(o);
      o.updateMatrixWorld = KEINE_MATRIX;
    }
    for (const f of figuren.values()) if (figurVerdeckt(f, ort)) aus(f.holder);
    // im dichten Illusionswürfel: Laser, Lichtkegel und Nebel des Saals reichen sonst durch die Bildschirme herein; wer
    // draußen steht, ist hinter der Wand
    // (schon beim Schließen: Lichtkegel und Laser, sobald sich die Decke schiebt — sie kämen durch die Bildschirme;
    // Figuren draußen, sobald die Wände ganz oben sind)
    if (ort === "saal" && wf && wuerfelInnen()) {
      if (wf.decke > 0.02) for (const o of saal.technik.wuerfelWeg) aus(o);
      if (wf.wand > 0.999) for (const f of figuren.values()) if (f.id !== ich && !wuerfelSeite(f)) aus(f.holder);
    }
    if (ort === "keller") for (const npc of [keeper, keeperDach, steher, doenerMann]) aus(npc.holder);
    else if (ort === "dach") for (const npc of [keeper, keeperKeller]) aus(npc.holder);
    // (Runde 82, Spaßraum: den Dach-Barkeeper verdeckt die Saalwand vor den Hoffenstern — nachgerechnet und 0 Bildpunkte)
    else if (ort === "saal" || ort === "spass") for (const npc of [keeperDach, keeperKeller]) aus(npc.holder);
    else if (ort === "draussen" || ort === "strasseZu" || ort === "hof") aus(keeperKeller.holder);
    else if (ort === "casino" || ort === "anbau") for (const npc of [keeper, keeperDach, keeperKeller, steher, doenerMann]) aus(npc.holder);
    // (Runde 78: Stammgäste, Zapfanlage und Schilder der Barkeeper-Schicht — wie der Barkeeper)
    if (ort === "keller" || ort === "dach" || ort === "casino" || ort === "anbau" || ort === "kabine") aus(schicht3d.gruppe);
    // das Casino ist vom Saal aus nur durch die offene Tür des Foyers zu sehen (Runde 59), aus dem Spaßraum darunter nie
    // (Runde 82: seine Fassade liegt in der Ebene der Hoffenster; gut 160 Aufrufe)
    if (((ort === "saal" && saal.oben.vipTuerOffen(2) < 0.02) || ort === "spass") && casino3d.gruppe.visible) {
      aus(casino3d.gruppe);
      casino3d.gruppe.updateMatrixWorld = KEINE_MATRIX;
    }
    else if (ort === "kabine") for (const npc of [keeper, keeperDach, keeperKeller, steher, doenerMann]) aus(npc.holder);
    return weg;
  }
  function sichtZurueck(weg) {
    for (const o of weg) {
      o.visible = true;
      if (Object.hasOwn(o, "updateMatrixWorld")) delete o.updateMatrixWorld;
    }
  }

  // ── Party-Sachen vorab übersetzen (Leistung, seit 29.11.2026) ──
  // Kam jemand mit Kleidung, Haaren oder Effekten, deren Material-Variante noch niemand im Saal trug, übersetzte die
  // Grafikkarte im selben Bild bis zu 14 Programme (je eins fürs Hauptbild und eins für Kamera-Leinwand und Spiegel) —
  // gemessen 430–520 ms Standbild, wenn zwölf gekleidete Gäste kamen. Deshalb ziehen nach dem Laden nacheinander 16
  // Probe-Figuren weit unter dem Saal je ein Stück jedes Platzes an (Figur k das k-te), three.js übersetzt ihre
  // Programme im Hintergrund (compileAsync, für beide Ziele), danach sind sie wieder weg. Zu sehen ist davon nichts.
  let teileVorbereitet = false;
  async function teileVorbereiten() {
    if (teileVorbereitet) return;
    teileVorbereitet = true;
    const plaetze = Object.keys(sauberTeile(null));
    const meist = Math.max(...plaetze.map((p) => TEILE[p]?.length || 0));
    const ziel = saal.kloSpiegel?.getRenderTarget?.() || null;
    const effekteGruppe = scene.getObjectByName("partyEffekte");
    for (let k = 1; k <= meist && !disposed; k += 1) {
      const satz = Object.fromEntries(plaetze.map((p) => [p, k <= (TEILE[p]?.length || 0) ? k : 0]));
      let probe = null;
      try {
        const av = createAvatar(9100 + k, normalizeSkin({ c: k % 8, h: 0, f: k % 6, m: 0, o: 0, a: 0 }, 9100 + k));
        const holder = new THREE.Group();
        holder.scale.setScalar(GROESSE);
        holder.add(av.group);
        holder.position.set(0, -400, 0);
        scene.add(holder);
        probe = { av, holder, teile: baueTeile(av, satz, 9100 + k, { vorab: true }) };
        probe.teile.update?.(0, 0.016, { kick: 0, geht: false });
        await renderer.compileAsync(holder, camera, scene);
        if (ziel) {
          // (die zweite Variante: ohne Tonemapping, anderer Farbraum — wie beim Zeichnen in ein eigenes Bild)
          const vorher = renderer.getRenderTarget();
          renderer.setRenderTarget(ziel);
          const fertig = renderer.compileAsync(holder, camera, scene);
          renderer.setRenderTarget(vorher);
          await fertig;
        }
      } catch (e) {
        console.warn("[partykeller] Party-Sachen vorbereiten:", e?.message || e);
      } finally {
        if (probe) {
          probe.teile?.dispose?.();
          entsorge(probe);
        }
      }
      await new Promise((r) => setTimeout(r, 30));
    }
    // die Effekte (Spuren, Glitzer, Aura …): ihre Formen gibt es von Anfang an, sichtbar werden sie erst mit dem ersten Träger
    if (effekteGruppe && !disposed) {
      const war = [];
      effekteGruppe.traverse((o) => {
        war.push([o, o.visible]);
        o.visible = true;
      });
      try {
        await renderer.compileAsync(effekteGruppe, camera, scene);
        if (ziel) {
          const vorher = renderer.getRenderTarget();
          renderer.setRenderTarget(ziel);
          const fertig = renderer.compileAsync(effekteGruppe, camera, scene);
          renderer.setRenderTarget(vorher);
          await fertig;
        }
      } catch (e) {
        console.warn("[partykeller] Effekte vorbereiten:", e?.message || e);
      } finally {
        for (const [o, v] of war) o.visible = v;
      }
    }
  }
  if (saal.kloSpiegel) {
    const spiegelBild = saal.kloSpiegel.onBeforeRender;
    saal.kloSpiegel.onBeforeRender = function spiegelMitMir(...a) {
      const f = figuren.get(ich);
      const war = f ? f.holder.visible : false;
      if (f) f.holder.visible = true;
      // (mitten im Hauptbild: die Matrizen sind schon gerechnet — kein zweiter Durchgang durch die Szene)
      const szene = a[1];
      const matrizen = szene?.matrixWorldAutoUpdate;
      if (szene) szene.matrixWorldAutoUpdate = false;
      try {
        spiegelBild.apply(this, a);
      } finally {
        if (szene) szene.matrixWorldAutoUpdate = matrizen;
      }
      if (f) f.holder.visible = war;
    };
  }
  const KUGEL_ORT = new THREE.Vector3((TANZFLAECHE.x0 + TANZFLAECHE.x1) / 2, SAAL.hoehe - 1.9, (TANZFLAECHE.z0 + TANZFLAECHE.z1) / 2);
  const eiOrt = { x: 0, y: 0, z: 0, r: 0 };
  /** Mund der Figur id in Weltkoordinaten (Kaugummiblase) — wie mundOrt, aber ohne Bezug zu einer Hand. */
  const mundWeltV = new THREE.Vector3();
  const mundWelt = (id) => {
    const f = figuren.get(id);
    if (!f?.av?.kopf) return null;
    return f.av.kopf.localToWorld(mundWeltV.set(0, -0.17, 0.42));
  };
  const figurOrt = (id) => {
    const f = figuren.get(id);
    if (!f) return null;
    eiOrt.x = f.holder.position.x;
    eiOrt.y = f.holder.position.y;
    eiOrt.z = f.holder.position.z;
    eiOrt.r = f.holder.rotation.y;
    return eiOrt;
  };
  // Geheimnis „Kippe für den Türsteher“: Er geht durch die Tür auf die Tanzfläche, tanzt und kommt zurück.
  // steherWeg = wie weit er auf diesem Weg ist (Meter); 0 = an seinem Platz.
  const STEHER_PFAD = [[STEHER.x, STEHER.z], [0, 15.3], [0, 12.2], [4.2, 1.6]];
  const STEHER_STUECKE = STEHER_PFAD.slice(1).map(([x, z], i) => Math.hypot(x - STEHER_PFAD[i][0], z - STEHER_PFAD[i][1]));
  const STEHER_LANG = STEHER_STUECKE.reduce((a, b) => a + b, 0);
  let steherWeg = 0;
  let steherTanzBis = 0;
  let steherGeht = false;
  const steherPunkt = (s, ziel) => {
    let rest = Math.max(0, Math.min(STEHER_LANG, s));
    for (let i = 0; i < STEHER_STUECKE.length; i += 1) {
      if (rest <= STEHER_STUECKE[i] || i === STEHER_STUECKE.length - 1) {
        const p = STEHER_STUECKE[i] ? rest / STEHER_STUECKE[i] : 0;
        ziel.x = lerp(STEHER_PFAD[i][0], STEHER_PFAD[i + 1][0], p);
        ziel.z = lerp(STEHER_PFAD[i][1], STEHER_PFAD[i + 1][1], p);
        ziel.r = Math.atan2(STEHER_PFAD[i + 1][0] - STEHER_PFAD[i][0], STEHER_PFAD[i + 1][1] - STEHER_PFAD[i][1]);
        return ziel;
      }
      rest -= STEHER_STUECKE[i];
    }
    return ziel;
  };
  const steherZiel = { x: 0, z: 0, r: 0 };
  const gwA = new THREE.Vector3();
  const gwB = new THREE.Vector3();
  // Runde 25: oben. Die eigene Ebene (../ebenen.js: 0 Saal, 1 Treppe, 2 Empore, 3 Dach) — die der anderen steht an
  // ihrer Figur (f.ebene, kommt mit der gemeldeten Stelle). Gogo-Käfige: id -> 0 (rechts) | 1 (links).
  let meineEbene = EBENE.saal;
  let darfVip = false; // Pass oder Betreiber: nur dann geht es die Treppe hinauf
  let sichtfeld = 70; // Blickwinkel der Kamera in Grad (Runde 85: Regler „Sichtfeld“ im Menü, 60–100)
  let vipNeinAb = 0;
  const kaefigVon = new Map();
  const hochBei = (x, z) => teilHoch(plattformBei(x, z));
  /** Eigene Höhe: wer mit abgehoben ist, steht auf seiner Plattform. */
  // (dazu die Höhe der eigenen Ebene: so gelten „auf gleicher Höhe“-Fragen auch auf Empore und Dach)
  // Gogo-Käfige: Sie fliegen bei „Dach auf“ mit und fahren bei der Abfahrt durch ihren eigenen Schacht mit hinunter.
  const kaefigHub = () => (fl && !fl.kipp ? kaefigHoch(fl.hoehe) : 0);
  /** Der Käfig ist zu: Solange die Tanzfläche abgehoben ist (oder gerade abhebt), kommt niemand hinein oder heraus. */
  // (bei der Achterbahn und beim Kippboden fahren die Käfige nicht mit: dann bleiben sie offen)
  const kaefigZu = () => !!fl && !fl.bahn && !fl.kipp && (fl.gesperrt || Math.abs(fl.hoehe) > 0.02);
  const ichHoch = () => (ichOben ? teilHoch(ichTeil) : kaefigVon.has(ich) ? kaefigHub() : 0) + ebeneHoch(meineEbene, meinOrt.z) + poolTief(meineEbene, meinOrt.x, meinOrt.z);
  const PLATTFORMEN = { flaeche: TANZFLAECHE, buehne: { x0: -BUEHNE.x, x1: BUEHNE.x, z0: BUEHNE.z0, z1: BUEHNE.z1 } };
  /**
   * Schwebt die Tanzfläche, ist ihr Rand eine Grenze: wer oben ist, bleibt oben (Geländer), wer unten ist, kommt
   * nicht darunter. → [x, z]
   */
  function flugGrenze(x, z) {
    if (!flugGesperrt) return [x, z];
    if (ichOben) {
      // (Kippboden: nur die Tanzfläche zählt — wer auf der Bühne steht, läuft frei)
      if (fl?.kipp && ichTeil !== "flaeche") return [x, z];
      // oben bleibt man auf seiner Plattform (die des DJs ist klein: dort reicht ein schmalerer Rand)
      const F = PLATTFORMEN[ichTeil];
      const R = ichTeil === "buehne" ? 0.3 : FLUG_RAND;
      return [Math.max(F.x0 + R, Math.min(F.x1 - R, x)), Math.max(F.z0 + R, Math.min(F.z1 - R, z))];
    }
    // unten: unter keine der beiden Plattformen (beim Kippboden nur nicht auf die Tanzfläche)
    for (const F of fl?.kipp ? [PLATTFORMEN.flaeche] : Object.values(PLATTFORMEN)) {
      const R = FLUG_RAND;
      if (x <= F.x0 - R || x >= F.x1 + R || z <= F.z0 - R || z >= F.z1 + R) continue;
      const raus = [[x - (F.x0 - R), "x0"], [F.x1 + R - x, "x1"], [z - (F.z0 - R), "z0"], [F.z1 + R - z, "z1"]].sort((a, b) => a[0] - b[0])[0][1];
      if (raus === "x0") x = F.x0 - R;
      else if (raus === "x1") x = F.x1 + R;
      else if (raus === "z0") z = F.z0 - R;
      else z = F.z1 + R;
    }
    return [x, z];
  }
  /**
   * Kippboden: Wer oben steht, rutscht bergab (Lauftasten gegen das Gefälle halten einen oben — sie wirken danach in
   * bewege()). Wer schnell genug über den Rand rutscht, fällt hinunter neben die Fläche (alle sehen ihn hinfallen) und
   * kommt nicht wieder hinauf, bis sie unten ist.
   */
  function kippRutsch(dt) {
    if (!fl?.kipp || !ichOben || ichTeil !== "flaeche" || fl.hoehe < 0.3 || faellt.has(ich)) {
      kippV = { x: 0, z: 0 };
      return;
    }
    kippV = kippRutschen(kippV, fl.kipp.kx, fl.kipp.kz, dt);
    const nx = meinOrt.x + kippV.x * dt;
    const nz = meinOrt.z + kippV.z * dt;
    const F = TANZFLAECHE;
    const R = FLUG_RAND;
    const raus = nx < F.x0 + R || nx > F.x1 - R || nz < F.z0 + R || nz > F.z1 - R;
    if (raus && Math.hypot(kippV.x, kippV.z) > KIPP_RUTSCH.abAb) {
      // über die Kante: neben der Fläche landen (ein Stück vom Rand weg), hinfallen
      const raum = 0.7;
      meinOrt.x = nx < F.x0 + R ? F.x0 - R - raum : nx > F.x1 - R ? F.x1 + R + raum : Math.max(F.x0, Math.min(F.x1, nx));
      meinOrt.z = nz < F.z0 + R ? F.z0 - R - raum : nz > F.z1 - R ? F.z1 + R + raum : Math.max(F.z0, Math.min(F.z1, nz));
      ichOben = false;
      ichTeil = null;
      const richtung = Math.atan2(kippV.x, kippV.z);
      kippV = { x: 0, z: 0 };
      auto = null;
      umfallen(ich, richtung, false, 2.4);
      opts.onFaellt?.(richtung);
      opts.onFlug?.("abgerutscht");
    } else {
      [meinOrt.x, meinOrt.z] = flugGrenze(nx, nz);
      // an der Kante hält man sich noch einmal fest
      if (raus) kippV = { x: kippV.x * 0.3, z: kippV.z * 0.3 };
    }
    ortOffen = true;
  }
  /** Höhe des Bodens an der Stelle (x, z): die schwebende Plattform dort oder 0. */
  const bodenBei = hochBei;
  /** Übergibt sich die Person gerade? (Dann bleibt sie stehen.) */
  const kotztGerade = (id, serverJetzt) => {
    const ab = kotzt.get(id);
    return ab !== undefined && serverJetzt - ab > -300 && serverJetzt - ab < KOTZ_S * 1000;
  };
  let kreis = null; // Tanzkreis { x, z, leute, seit } oder null
  let loseAb = 0; // Lauftaste löst aus Kreis, Polonaise und Stange — nicht bei jedem Bild neu melden
  // Ring am Boden, der den Tanzkreis zeigt
  const kreisRing = new THREE.Mesh(new THREE.RingGeometry(KREIS.r - 0.55, KREIS.r - 0.47, 48), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }));
  kreisRing.rotation.x = -Math.PI / 2;
  kreisRing.visible = false;
  scene.add(kreisRing);
  const LEER_SATZ = sauberTeile(null);
  // Streamer-Modus (eigene Einstellung, nur im eigenen Bild): Pimmel und Brüste sieht man bei niemandem — auch nicht
  // an der Stange und nicht an sich selbst. Der Satz der anderen bleibt, wie er ist; er wird nur anders gezeichnet.
  let streamer = !!opts.streamer;
  // (welche Plätze: ../teile.js STREAMER_OHNE — dieselbe Liste markiert die Umkleide, Runde 75)
  const zahm = (satz) => {
    if (!streamer || !satz || !STREAMER_OHNE.some((p) => satz[p])) return satz;
    const aus = { ...satz };
    for (const p of STREAMER_OHNE) aus[p] = 0;
    return aus;
  };
  /**
   * Die vier Ecken des Musikvideos an der LED-Wand im Bild (oben links, oben rechts, unten rechts, unten links, in
   * Bildpunkten) — oder null, wenn das Feld nicht zu sehen sein kann: kein Player dahinter, man ist über dem Dach,
   * eine Ecke liegt hinter der Kamera oder das ganze Feld außerhalb des Bilds. Der Player parkt dann außerhalb.
   * ueberall: auch über dem Dach (die Leinwand auf der Bühne fliegt mit hinaus — technik.js SCHIRM).
   */
  function videoEcken(m = saal.technik.videoLoch, hb = VIDEO_WAND.b / 2, hh = VIDEO_WAND.h / 2, ueberall = false) {
    if (!m.visible || (!ueberall && camera.position.y > SAAL.hoehe)) return null;
    const breite = canvas.clientWidth;
    const hoehe = canvas.clientHeight;
    let drin = false;
    const aus = [];
    for (const [x, y] of [[-hb, hh], [hb, hh], [hb, -hh], [-hb, -hh], [0, 0]]) {
      tmpV.set(x, y, 0);
      m.localToWorld(tmpV).project(camera);
      if (tmpV.z > 1 || tmpV.z < -1) return null;
      if (Math.abs(tmpV.x) < 1 && Math.abs(tmpV.y) < 1) drin = true;
      if (aus.length < 4) aus.push({ x: (tmpV.x * 0.5 + 0.5) * breite, y: (-tmpV.y * 0.5 + 0.5) * hoehe });
    }
    return drin ? aus : null;
  }
  const nutzt = new Map(); // id -> Sekunden, die das Benutzen der Sache in der Hand noch dauert
  const konfetti = createKonfettiSchuesse(scene);
  // Einsätze (seit 27.11.2026): Razzia (Betreiber) und Security (VIP) — Wagen, Polizisten, Security-Leute (einsatz3d.js)
  const einsatz = baueEinsatz({ scene, groesse: GROESSE, fuss: FUSS, streamer, onKonfetti: (x, y, z) => konfetti.schuss(x, y, z, Math.random() * 6.28, zeitJetzt) });
  // Aufzugkabine (Runde 59, scene/aufzug3d.js): steht weit draußen — gezeichnet wird sie nur, wenn man selbst fährt.
  // Ihre Materialien gleich vorab übersetzen, sonst stünde das Bild beim ersten Einsteigen kurz.
  // (Runde 60: drei Schächte mit Tür und EIN Kabinenraum, der am Halt der Kabine steht — man läuft selbst hinein)
  const aufzug3d = baueAufzug({ scene, hoch: { 0: SAAL.hoehe - 0.1, 3: 3.5, 4: KABINE.hoch + 0.03 } });
  for (const g of aufzug3d.gruppen) renderer.compileAsync?.(g, camera, scene)?.catch?.(() => {});
  // der Schacht im Saal ist ein Hindernis (auf dem Dach: ../ebenen.js DACH_HINDERNISSE; im Untergeschoss liegt er
  // außerhalb der Lobby) — durch die offene Tür führt ../aufzug.js kabinenSchritt (siehe kollision)
  hind.rechtecke.push({ ...aufzugR.schachtRechteck(0, BLOB), umgehen: true });
  // Verstecken im Dunkeln (Runde 59, scene/verstecken3d.js): Tafel, Dunkelheit, Taschenlampe (ein Spotlicht, das immer
  // da ist — die Zahl der Lichter bleibt gleich), Finden im Lichtkegel
  const versteck = baueVerstecken({ scene, root: saal.root, fuss: FUSS, low });
  setTimeout(() => !disposed && versteck.vorbereiten(renderer, camera), 0); // (nach dem Aufbau: alle Lichter sind dann da)
  /** Effekte, die leuchten (Spuren, Glitzer, Herzen, Namensfarbe, Aura): beim Verstecken an Mitspielenden aus. */
  // (nur wenn wirklich etwas leuchtet — ein geänderter Satz baut die Party-Sachen der Figur neu, das kostet ein Standbild)
  const LEUCHT_EFFEKTE = ["spur", "glitzer", "herzen", "namensfarbe", "aura"];
  const ohneLeuchten = (id, satz) => {
    if (!satz || !LEUCHT_EFFEKTE.some((k) => satz[k]) || !versteck.leise(id)) return satz;
    const aus = { ...satz };
    for (const k of LEUCHT_EFFEKTE) if (aus[k]) aus[k] = 0;
    return aus;
  };
  let versteckZiel = null; // Platz an der Tafel, an den man sich im nächsten Bild stellt (neue Runde)
  let razziaJetzt = null; // Abschnitt der laufenden Razzia im laufenden Bild (einsatz.js) oder null
  let liegtJetzt = null; // wer gerade umgekippt daliegt (Krankenwagen), im laufenden Bild
  let pruefZuschauer = false; // Prüfstand: beim Einsatz nicht nach vorn gestellt werden (_zuschauer)
  let razziaGelenkt = null; // für welche Razzia die eigene Figur schon nach vorn geschickt wurde
  let razziaZiel = null; // der eigene Platz dabei ({ x, z, r })
  let einsatzBlau = 0; // Blaulicht der Razzia im Saal: 0 aus, 1 blau, 2 rot
  let securityWurf = null; // für welchen Security-Einsatz man selbst schon auf die Straße gestellt wurde
  // ── Hinfallen (seit 27.11.2026, Wunsch des Nutzers: „richtiges Hinfallen beim Ausrutschen und beim Rauswurf“) ──
  // Die Figur kippt beschleunigt um (rueck: nach hinten, sonst in Richtung yaw), schlägt auf, federt nach, bleibt
  // liegen und steht wieder auf. Ohne Physik: Der Halter dreht sich um seinen Punkt 0,55 m über den Füßen — liegend ist
  // das genau die Höhe des Körpers über dem Boden. Die Arme fliegen beim Kippen hoch und liegen danach ausgebreitet.
  const faellt = new Map(); // id -> { ab (Uhr der Szene), dauer, yaw, rueck }
  const FALL = { kipp: 0.42, feder: 0.22, auf: 0.7 };
  const umfallen = (id, yaw, rueck = false, dauer = 2.6) => faellt.set(id, { ab: zeitJetzt, dauer, yaw, rueck });
  /** Winkel der gefallenen Figur (0 = steht, π/2 = liegt) und Hüpfer beim Aufschlag, s Sekunden nach dem Fall. */
  function fallStand(s, dauer) {
    if (s < FALL.kipp) return { w: Math.pow(s / FALL.kipp, 2) * (Math.PI / 2), hops: 0, kippt: true };
    if (s < FALL.kipp + FALL.feder) {
      const q = Math.sin(((s - FALL.kipp) / FALL.feder) * Math.PI);
      return { w: Math.PI / 2 - q * 0.14, hops: q * 0.09, kippt: false };
    }
    if (s < dauer - FALL.auf) return { w: Math.PI / 2, hops: 0, kippt: false };
    const q = (s - (dauer - FALL.auf)) / FALL.auf;
    return { w: (Math.PI / 2) * (1 - q * q * (3 - 2 * q)), hops: 0, kippt: false };
  }
  // Hinausgeworfen (Türsteher): in hohem Bogen von der Tür ans Ende der Straße, dort hingefallen. id -> { ab, von, nach }
  const wuerfe = new Map();
  const RAUSWURF_S = 1.0;
  // (boden, hoch, dauer: Bodenhöhe, Bogenhöhe und Dauer — der Bulle im Spaßraum wirft flach und kurz, Runde 37)
  // (fall: von boden[0] auf boden[1] mit Schwerkraft statt gleichmäßig — der Sturz von der VIP-Empore, ../absturz.js;
  // ab: Uhr der Szene beim Start, wenn er schon früher begann)
  const werfen = (id, von, nach, { boden = 0, hoch = 3.5, dauer = RAUSWURF_S, fall = false, ab = zeitJetzt } = {}) => wuerfe.set(id, { ab, von: { x: von.x, z: von.z }, nach: { x: nach.x, z: nach.z }, boden, hoch, dauer, fall });
  // Sturz von der VIP-Empore (Geheimnis, ../absturz.js): wie lange man schon gegen das lose Stück drückt, wann zuletzt,
  // wann man es dem Server zuletzt gemeldet hat; wann es zuletzt mit jemandem hinunterfiel (Uhr der Szene) und bis wann
  // man selbst noch fällt
  let loseDruck = 0;
  let loseZuletzt = -1;
  let loseGemeldet = 0;
  let stueckAb = null;
  let sturzIchBis = -1;
  // Handschellen am Bett: je Hand eine Kette zur Öse am Pfosten am Kopfende — nur, solange jemand gefesselt ist
  const ketteMat = new THREE.MeshStandardMaterial({ color: "#c9ccd4", metalness: 0.85, roughness: 0.25, emissive: "#5a5d66", emissiveIntensity: 0.5 });
  const ketten = [0, 1].map(() => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 6), ketteMat);
    m.visible = false;
    scene.add(m);
    return m;
  });
  const kHand = new THREE.Vector3();
  const kOese = new THREE.Vector3();
  const kAchse = new THREE.Vector3(0, 1, 0);
  /** Ketten an die Hände der gefesselten Figur f hängen (rechte Hand → Pfosten bei +z, linke → bei −z); null = keine. */
  function kettenSetzen(f) {
    ketten.forEach((k, i) => {
      k.visible = !!f;
      if (!f) return;
      f.av.hands[i].getWorldPosition(kHand);
      kOese.set(BETT.oese.x, ebeneHoch(EBENE.empore, BETT.z) + BETT.oese.y, BETT.z + (i ? -1 : 1) * BETT.oese.z);
      const lang = kHand.distanceTo(kOese);
      k.position.copy(kHand).add(kOese).multiplyScalar(0.5);
      k.quaternion.setFromUnitVectors(kAchse, kOese.sub(kHand).normalize());
      k.scale.set(1, Math.max(0.01, lang), 1);
    });
  }
  let zeitJetzt = 0; // Uhr der Szene im laufenden Bild
  const frisch = new Map(); // "was:id" -> wann zuletzt direkt gemeldet (glas, bauch, gemalt)
  const istFrisch = (was, id) => performance.now() - (frisch.get(`${was}:${id}`) || -1e9) < 1500;
  const merkeFrisch = (was, id) => frisch.set(`${was}:${id}`, performance.now());
  // die Kacheln der Tanzfläche liegen 5 cm über dem Estrich
  const pfuetzen = createPfuetzen(scene, (x, z) => (aufKacheln(x, z) ? 0.05 : 0) + bodenBei(x, z));
  // Runde 24: wer aus dem Pool kommt, tropft und hinterlässt nasse Tritte
  const nass = baueNass({ scene, hoehe: (x, z) => (aufKacheln(x, z) ? 0.05 : 0) + bodenBei(x, z) });
  const nasse = []; // wer in diesem Bild tropft: { x, y, z, id }
  const NASS_S = 40;
  const schwall = createSchwall(scene);
  const schwallFaelle = [];
  let rutsch = null; // { t, vx, vz }: man schlittert gerade
  let rutschAb = 0;
  let aufstehAb = 0;
  let schlafGemeldet = false;
  /** Schläft diese Person auf dem Sofa ihren Rausch aus? */
  const schlaeft = (id, serverJetzt) => sitzVon.has(id) && rauschJetzt(rauschVon.get(id), serverJetzt) >= SCHLAF_AB;
  let unscharf = -1; // zuletzt gesetzte Unschärfe des Bilds (betrunken)
  // Sich von vorne ansehen: solange Taste C gehalten wird (vornTaste) oder im Menü eingeschaltet (vornFest, fürs Handy)
  let vornTaste = false;
  let vornFest = false;
  let vornGemeldet = false;
  // Tänze-Rad offen (radSicht): man sieht sich von vorn in der Mitte des Rads, etwas weiter weg; vorschauTanz ist der
  // Tanz unter dem Mauszeiger — er läuft nur an der eigenen Figur und nur hier (undefined = keine Vorschau).
  // Umkleide (spiegel): von vorn, die Figur links im Bild — rechts liegt die Leiste mit den Sachen.
  let radSicht = false;
  let vorschauTanz;
  let spiegel = false;
  // Teleskop auf dem Dach (Runde 55): man schaut durchs Okular — { gier, nick }: Schwenk gegen die Rohrrichtung — oder null
  let fernrohr = null;
  const fernrohrBlick = { auge: new THREE.Vector3(), richtung: new THREE.Vector3() };
  let fHalt = null; // F gedrückt (performance.now) mit einem Marshmallow am Feuer: so lange röstet er
  const amFeuer = () => meineEbene === EBENE.dach && Math.hypot(meinOrt.x - FEUERSCHALE.x, meinOrt.z - FEUERSCHALE.z) <= FEUERSCHALE.nah - 0.1;
  function teleskopAn() {
    if (fernrohr) return;
    fernrohr = { gier: 0, nick: 0 };
    saal.mondGesicht?.(true);
    opts.onTeleskop?.(true);
  }
  function teleskopAus() {
    if (!fernrohr) return;
    fernrohr = null;
    saal.mondGesicht?.(false);
    opts.onTeleskop?.(false);
  }
  // Umkleide: Blickrichtung beim Öffnen — die Kamera bleibt dort, während man die Figur mit gedrückter Maustaste dreht
  // (Nutzer 29.11.2026: „mit Mausklick gedrückt halten drehen können und nicht automatisch“); null = keine Umkleide
  let spiegelBlick = null;
  let spiegelUmgedreht = false; // fürs Anprobieren aus dem Laden umgedreht (umdrehen): beim Schließen wieder zurück
  let drehZug = null; // { id, x }: Maustaste oder Finger liegt gerade auf dem Bild und dreht die eigene Figur
  const vonVorn = () => (vornTaste || vornFest || radSicht || spiegel) && !anprobe;
  /** Schaut man gerade durch die Augen der eigenen Figur? (Dann ist sie ausgeblendet.) */
  // (durchs Teleskop: die Kamera sitzt am Okular — die eigene Figur ist dann wie in der Ich-Sicht ausgeblendet)
  const ichSicht = () => (ansicht === "ich" || !!fernrohr) && !anprobe && !vonVorn() && !foto;
  // Fotobox (../fotobox.js): läuft gerade eine Aufnahme, schaut man durch die Kamera vor der Kabine (wie in den
  // Spiegel einer echten Box) — { ab: Uhr der Szene, gemacht, key, streifen: Canvas }
  let foto = null;
  function fotoStart() {
    if (foto) return;
    foto = { ab: zeitJetzt, gemacht: 0, key: "", streifen: neuerStreifen() };
    auto = null;
    opts.onFotoLos?.(); // (die anderen machen die Bilder für ihre Fotowand mit — Runde 69)
  }
  /** Leerer Streifen mit Fuß: Name, darunter die Adresse der Seite, dann das Datum. */
  function neuerStreifen() {
    const streifen = document.createElement("canvas");
    streifen.width = STREIFEN.b;
    streifen.height = STREIFEN_H;
    const c = streifen.getContext("2d");
    c.fillStyle = "#f6f1e7";
    c.fillRect(0, 0, STREIFEN.b, STREIFEN_H);
    c.fillStyle = "#16131a";
    c.textAlign = "center";
    // Fuß des Streifens: Name, darunter die Adresse der Seite, dann das Datum
    c.font = '900 28px Rubik, "Arial Black", Arial, sans-serif';
    c.fillText("PARTYKELLER", STREIFEN.b / 2, STREIFEN_H - 47);
    c.font = "700 16px Rubik, Arial, sans-serif";
    c.fillText(FOTO_ADRESSE, STREIFEN.b / 2, STREIFEN_H - 27);
    c.font = "500 13px Rubik, Arial, sans-serif";
    c.fillStyle = "#5c5661";
    c.fillText(`Fotobox · ${new Date().toLocaleDateString("de-DE")}`, STREIFEN.b / 2, STREIFEN_H - 9);
    return streifen;
  }
  // ── Fotowand im Eingang (Runde 69, ../fotowand.js): die Streifen des Abends, neuester links ──
  // Eigene Streifen hängen, sobald sie fertig sind. Löst jemand anderes aus (pk:foto), macht diese Szene dieselben vier
  // Bilder aus der Kamera der Box mit (fremdFoto) — es geht kein Bild über den Server.
  let wandListe = [];
  /** Verkleinert an die Wand hängen (ein ganzer Streifen hat 520 × 1594 Bildpunkte, an der Wand reichen 218 × 668). */
  function anWand(streifen, name) {
    const klein = document.createElement("canvas");
    klein.width = WAND_STREIFEN.b;
    klein.height = WAND_STREIFEN.h;
    klein.getContext("2d").drawImage(streifen, 0, 0, klein.width, klein.height);
    wandListe = aufhaengen(wandListe, { bild: klein, name: name || "" });
    saal.fotowand.haenge(wandListe);
  }
  const fremde = []; // laufende Aufnahmen anderer: { ab, gemacht, streifen, name }
  const fotoKam = new THREE.PerspectiveCamera(66, STREIFEN.bildB / STREIFEN.bildH, 0.05, 80);
  fotoKam.position.set(FOTOBOX.kamera.x, FOTOBOX.kamera.y, FOTOBOX.kamera.z);
  fotoKam.lookAt(FOTOBOX.x, FOTOBOX.blick.y, FOTOBOX.blick.z);
  const fotoGroesse = new THREE.Vector2();
  /**
   * Vor dem Hauptbild: fällige Bilder fremder Aufnahmen machen. Gezeichnet wird in eine Ecke des Spielbilds (nur
   * dieses Rechteck, Schere an) und sofort in den Streifen kopiert; das Hauptbild danach malt die Ecke wieder ganz
   * über. So gilt dasselbe wie beim eigenen Foto: Belichtung 2,5, Tonemapping, keine neuen Programm-Varianten (ein
   * eigenes Bildziel bräuchte die — siehe kamera3d.js). Kostet ein kleines Bild, viermal je Streifen.
   */
  function fremdSchritt(time) {
    for (let i = fremde.length - 1; i >= 0; i -= 1) {
      const fr = fremde[i];
      const st = fotoStand(time - fr.ab);
      if (!st) {
        // (fehlt ein Bild — die Seite lag im Hintergrund —, hängt der Streifen nicht)
        if (fr.gemacht === FOTO.bilder) anWand(fr.streifen, fr.name);
        fremde.splice(i, 1);
        continue;
      }
      if (fr.gemacht >= st.nr) continue;
      const leinwand = renderer.domElement;
      const pr = renderer.getPixelRatio();
      const b = Math.min(STREIFEN.bildB, leinwand.width);
      const h = Math.min(Math.round((b * STREIFEN.bildH) / STREIFEN.bildB), leinwand.height);
      renderer.getSize(fotoGroesse);
      const f = figuren.get(ich);
      const warIch = f ? f.holder.visible : false;
      const warKam = camera.visible;
      const belichtung = renderer.toneMappingExposure;
      const schatten = renderer.shadowMap.autoUpdate;
      try {
        if (f) f.holder.visible = true; // (in der Ich-Sicht sonst unsichtbar)
        camera.visible = false; // (was an der Spielkamera hängt: Gläser, Leuchtstäbe)
        renderer.toneMappingExposure = 2.5; // wie beim eigenen Foto
        renderer.shadowMap.autoUpdate = false;
        renderer.setScissorTest(true);
        renderer.setScissor(0, 0, b / pr, h / pr);
        renderer.setViewport(0, 0, b / pr, h / pr);
        renderer.render(scene, fotoKam);
        while (fr.gemacht < st.nr) {
          const p = bildPlatz(fr.gemacht);
          fr.streifen.getContext("2d").drawImage(leinwand, 0, leinwand.height - h, b, h, p.x, p.y, STREIFEN.bildB, STREIFEN.bildH);
          fr.gemacht += 1;
        }
      } catch (e) {
        console.warn("[partykeller] Fotowand:", e?.message || e);
        fremde.splice(i, 1);
      } finally {
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, fotoGroesse.x, fotoGroesse.y);
        renderer.toneMappingExposure = belichtung;
        renderer.shadowMap.autoUpdate = schatten;
        camera.visible = warKam;
        if (f) f.holder.visible = warIch;
      }
    }
  }
  // ── Bild der eigenen Figur fürs Geschenk-Fenster (Runde 75, Nutzer: „ein richtiges Aufploppfenster … mit dem Bild,
  // was man bekommen hat“) ── Eine Kamera kreist langsam um die eigene Figur; ihr Bild entsteht wie die Fotowand in einer
  // Ecke des Spielbilds (Schere, vor dem Hauptbild) und wird sofort in die Leinwand des Fensters kopiert. Kein eigenes
  // Bildziel: das bräuchte neue Programm-Varianten (kamera3d.js). Die nahe Ebene liegt kurz vor der Figur — eine Wand
  // zwischen Kamera und Figur schneidet sie weg. Gezeichnet wird jedes zweite Bild (im Sparmodus jedes vierte).
  const portraetKam = new THREE.PerspectiveCamera(36, 1, 1, 30);
  let portraet = null; // { leinwand, start (Winkel zur Blickrichtung der Figur), ab (Uhr der Szene) } oder null
  const PORTRAET = { abstand: 4.4, mitte: 1.55, hoch: 0.55, nah: 1.35, tempo: 0.42 };
  function portraetSchritt(time) {
    const ziel = portraet.leinwand;
    const f = figuren.get(ich);
    if (!ziel?.isConnected || !f) return;
    if (bild % (low ? 4 : 2) !== 0) return;
    const leinwand = renderer.domElement;
    const pr = renderer.getPixelRatio();
    const b = Math.min(ziel.width, leinwand.width, leinwand.height);
    if (b < 8) return;
    const p = f.holder.position;
    const w = f.holder.rotation.y + portraet.start + (time - portraet.ab) * PORTRAET.tempo;
    portraetKam.position.set(p.x + Math.sin(w) * PORTRAET.abstand, p.y + PORTRAET.mitte + PORTRAET.hoch, p.z + Math.cos(w) * PORTRAET.abstand);
    portraetKam.near = PORTRAET.abstand - PORTRAET.nah;
    portraetKam.far = PORTRAET.abstand + 30;
    portraetKam.aspect = ziel.width / ziel.height;
    portraetKam.updateProjectionMatrix();
    portraetKam.lookAt(p.x, p.y + PORTRAET.mitte, p.z);
    renderer.getSize(fotoGroesse);
    const warIch = f.holder.visible;
    const warKam = camera.visible;
    const belichtung = renderer.toneMappingExposure;
    const schatten = renderer.shadowMap.autoUpdate;
    try {
      f.holder.visible = true; // (in der Ich-Sicht sonst unsichtbar)
      camera.visible = false; // (was an der Spielkamera hängt: Gläser, Leuchtstäbe)
      // (etwas heller als das Spielbild, damit die Figur auch in dunklen Ecken erkennbar ist — nicht 2,2 wie vor dem Spiegel
      // der Umkleide: im Lichtkegel des Geschenk-Moments brannte die Figur damit weiß aus, Prüfstand Runde 75)
      renderer.toneMappingExposure = Math.max(belichtung, 1.4);
      renderer.shadowMap.autoUpdate = false;
      const h = Math.round((b * ziel.height) / ziel.width);
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, b / pr, h / pr);
      renderer.setViewport(0, 0, b / pr, h / pr);
      renderer.render(scene, portraetKam);
      ziel.getContext("2d").drawImage(leinwand, 0, leinwand.height - h, b, h, 0, 0, ziel.width, ziel.height);
    } catch (e) {
      console.warn("[partykeller] Bild fürs Geschenk:", e?.message || e);
      portraet = null;
    } finally {
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, fotoGroesse.x, fotoGroesse.y);
      renderer.toneMappingExposure = belichtung;
      renderer.shadowMap.autoUpdate = schatten;
      camera.visible = warKam;
      f.holder.visible = warIch;
    }
  }
  /** Nach dem Zeichnen eines Bilds: fällige Aufnahmen aus dem Spielbild in den Streifen kopieren, Stand melden. */
  function fotoSchritt(time) {
    const st = fotoStand(time - foto.ab);
    if (!st) {
      const bild = foto.streifen.toDataURL("image/jpeg", 0.9);
      anWand(foto.streifen, namen.get(ich));
      foto = null;
      opts.onFotoStand?.(null);
      opts.onFoto?.(bild);
      return;
    }
    while (foto.gemacht < st.nr) {
      // das Spielbild ist in diesem Augenblick frisch gezeichnet — nur jetzt lässt es sich kopieren
      const quelle = renderer.domElement;
      const a = ausschnitt(quelle.width, quelle.height);
      const p = bildPlatz(foto.gemacht);
      foto.streifen.getContext("2d").drawImage(quelle, a.x, a.y, a.b, a.h, p.x, p.y, STREIFEN.bildB, STREIFEN.bildH);
      foto.gemacht += 1;
      opts.onFotoKlick?.();
    }
    const zaehler = st.zaehler === null ? null : Math.ceil(st.zaehler);
    const key = `${zaehler}|${st.nr}|${st.blitz ? 1 : 0}`;
    if (key !== foto.key) {
      foto.key = key;
      opts.onFotoStand?.({ zaehler, nr: st.nr, blitz: st.blitz });
    }
  }

  /**
   * Schatten nur von den großen Teilen einer Figur (Körper, Kopf, Arme, Beine). Jedes Teil, das Schatten wirft, wird
   * ein zweites Mal gezeichnet — bei neun Figuren waren das mehrere hundert Zeichenaufrufe für Augen, Hände und
   * Knöpfe, deren Schatten niemand sieht.
   */
  function schattenNurGrosses(holder) {
    holder.traverse((o) => {
      if (!o.isMesh) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      o.castShadow = !low && o.geometry.boundingSphere.radius > 0.24;
    });
  }

  // ── Barkeeper: eine Figur hinter dem Tresen, die sich dem nächsten Gast zuwendet ──
  const keeper = (() => {
    const av = createAvatar(9001, normalizeSkin({ c: 1, h: 0, f: 5, m: 0, o: 1, a: 0 }, 9001)); // Smoking, Schnurrbart
    const holder = new THREE.Group();
    holder.scale.setScalar(GROESSE);
    holder.add(av.group);
    av.group.position.y = -FUSS / GROESSE;
    schattenNurGrosses(holder);
    holder.position.set(saal.bar.keeper.x, FUSS, saal.bar.keeper.z);
    scene.add(holder);
    return { av, holder, x: saal.bar.keeper.x, z: saal.bar.keeper.z, r: -Math.PI / 2, gibt: 0 };
  })();
  // Barkeeper-Schicht (Runde 78, scene/schicht3d.js): Stammgäste auf den Barhockern mit Schildern, die Zapfanlage, was
  // die Schicht mit den Händen tut, und der Barkeeper, der in der Pause auf dem letzten Hocker sitzt
  const schicht3d = baueSchicht3d({
    scene,
    groesse: GROESSE,
    fuss: FUSS,
    kopf: KOPF,
    // (auf dem Hocker wie auf dem Sofa: dort trägt die Sitzfläche auf 0,55 m den Halter bei FUSS + SITZ_HOCH)
    sitzHoch: FUSS + SITZ_HOCH + HOCKER_HOCH - 0.55,
    vorbereiten: (holder) => {
      schattenNurGrosses(holder);
      saal.unterwelt.fuerSpiegel(renderer, camera, scene, holder);
    },
    figurVon: (id) => figuren.get(id),
    keeperOrt: saal.bar.keeper,
  });
  /** Hat man selbst gerade Schicht hinter der großen Bar? */
  const schichtIch = () => meineEbene === EBENE.saal && schicht3d.dran(ich);
  // Mixstation an der Rückwand (Runde 82, scene/mixstation3d.js): Fass, Gläser, Flaschen, Eis, Schalen, Deko — man
  // mixt mit dem Fadenkreuz. Was im Glas ist, steht in mixStand (../mixen.js); die Seite bekommt es über onMix.
  let mixStand = neuerMix();
  let mixHalt = null; // wer gerade hält: "maus", "e", "finger<id>", "test"
  let mixFinger = null; // Finger, der hält (Handy)
  let mixSendet = false;
  let mixSlotGezeigt = null;
  let mixRevGezeigt = -1;
  let mixMeldeKey = "";
  let mixMeldeT = -1;
  let mixAbstandVorher = 0; // Abstand der Kamera vor der Schicht (auf Schicht: Ich-Sicht)
  let schichtStand = null; // letzter pk:schicht (für das Servieren per Fadenkreuz)
  const mixstation = baueMixstation({
    eltern: schicht3d.gruppe,
    onFluss: (art, id, dt) => {
      if (art === "zapfen") mixZapfen(mixStand, dt);
      else mixGiessen(mixStand, id, dt);
    },
    onFertig: (id) => {
      mixTechnik(mixStand, id);
      mixHalt = null;
      opts.onTut?.(null);
    },
  });
  // Barkeeperin der kleinen Bar auf der Dachterrasse (Nutzer 29.11.2026: „Bar im Dachgeschoss muss Barkeeper haben“):
  // steht zwischen Tresen (Hinterkante z 11,85, oben3d.js) und Rückwand (z 13,0), im Hawaiihemd, und schaut sonst zur
  // Terrasse (−z).
  const keeperDach = (() => {
    // (Orange: Grün war unter dem warmen Licht der Terrasse fast schwarz)
    const av = createAvatar(9004, normalizeSkin({ c: 4, h: 0, f: 2, m: 0, o: 2, a: 0 }, 9004));
    // nachts auf dem Dach kommt kaum Licht an: leicht in den eigenen Farben leuchten (wie der Dönermann), an eigenen
    // Kopien der Materialien — sonst leuchtete jeder orange Gast mit
    av.group.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material) || !o.material?.emissive) return;
      o.material = o.material.clone();
      o.material.emissive.copy(o.material.color);
      o.material.emissiveIntensity = 0.38;
    });
    const holder = new THREE.Group();
    holder.scale.setScalar(GROESSE);
    holder.add(av.group);
    av.group.position.y = -FUSS / GROESSE;
    schattenNurGrosses(holder);
    const z = 12.42;
    holder.position.set(BAR2.x, DACH.hoch + FUSS, z);
    holder.rotation.y = Math.PI;
    scene.add(holder);
    // lange braune Haare (Nutzer 29.11.2026, abends: „Barkeeperin braucht noch lange Haare“)
    const teile = baueTeile(av, { ...sauberTeile(null), haare: 2 }, 9004, {});
    return { av, holder, x: BAR2.x, z, r: Math.PI, gibt: 0, teile };
  })();
  // Barkeeper der Bar in der Karaoke-Lobby (Runde 55): steht zwischen Tresen und Regal an der Vorderwand, in Weste mit
  // Fliege und pinkem Irokesen, und schaut sonst in die Lobby (−z). Leuchtet leicht wie die Barkeeperin auf dem Dach.
  const keeperKeller = (() => {
    const av = createAvatar(9005, normalizeSkin({ c: 6, h: 0, f: 1, m: 0, o: 0, a: 0 }, 9005));
    av.group.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material) || !o.material?.emissive) return;
      o.material = o.material.clone();
      o.material.emissive.copy(o.material.color);
      o.material.emissiveIntensity = 0.32;
    });
    const holder = new THREE.Group();
    holder.scale.setScalar(GROESSE);
    holder.add(av.group);
    av.group.position.y = -FUSS / GROESSE;
    schattenNurGrosses(holder);
    const z = UG.z1 - 1.3;
    holder.position.set(BAR3.x, UG.hoch + FUSS, z);
    holder.rotation.y = Math.PI;
    scene.add(holder);
    const teile = baueTeile(av, { ...sauberTeile(null), oberteil: 7, haare: 8, haarfarbe: 5 }, 9005, {});
    return { av, holder, x: BAR3.x, z, r: Math.PI, gibt: 0, teile };
  })();
  // Türsteher rechts neben dem Eingang: steht da, mustert, wer kommt, und lässt jeden durch
  const steher = (() => {
    const av = createAvatar(9002, normalizeSkin({ c: 4, h: 0, f: 0, m: 0, o: 1, a: 0 }, 9002));
    const holder = new THREE.Group();
    holder.scale.setScalar(GROESSE * 1.12); // ein Schrank
    holder.add(av.group);
    av.group.position.y = -FUSS / GROESSE;
    schattenNurGrosses(holder);
    holder.position.set(STEHER.x, FUSS, STEHER.z);
    scene.add(holder);
    return { av, holder, x: STEHER.x, z: STEHER.z, r: 0 };
  })();
  // GEHEIMNIS „Polizei“ (Runde 70): Holster an seiner Hüfte; gefesselt die Hände hinter dem Rücken (scene/steherGeheim.js).
  // tuerStand: was der Server schickt (pk:keller tuer) — null = frei, Pistole im Holster
  const steherGeheim = baueSteherGeheim(steher.av);
  let tuerStand = null;
  // Dönermann in der Bude: gebräunt, Schnurrbart und Vollbart, Kochmütze. Er hält einen Döner bereit und reicht ihn
  // über die Theke, wenn jemand bestellt.
  const doenerMann = (() => {
    const av = createAvatar(9003, normalizeSkin({ c: 4, h: 14, f: 5, m: 0, o: 0, a: 0 }, 9003)); // Orange, Kochmütze, Schnurrbart
    // Hautton: wo die Farbe des Blobs (Orange) vorkommt, ein warmes Braun — an eigenen Kopien der Materialien,
    // damit kein Gast in Orange mit umgefärbt wird
    av.group.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material) || !o.material?.color) return;
      const haut = o.material.color.getHexString() === "ff8a3d";
      o.material = o.material.clone();
      if (haut) o.material.color.set("#c98f5e");
      // in der Bude kommt kein Licht des Saals an: er leuchtet leicht in den eigenen Farben, sonst stünde dort eine
      // schwarze Figur (Mütze und Haut waren im ersten Bild fast schwarz)
      if (o.material.emissive) {
        o.material.emissive.copy(o.material.color);
        o.material.emissiveIntensity = 0.42;
      }
    });
    // Vollbart: derselbe wie bei den Gästen (scene/partyBart.js), fast schwarz
    av.kopf.add(baueBart(2, "#1c1410"));
    const holder = new THREE.Group();
    holder.scale.setScalar(GROESSE);
    holder.add(av.group);
    av.group.position.y = -FUSS / GROESSE;
    schattenNurGrosses(holder);
    holder.position.set(DOENER.mann.x, FUSS, DOENER.mann.z);
    scene.add(holder);
    av.hands[0].add(baueDoenerHand());
    return { av, holder, x: DOENER.mann.x, z: DOENER.mann.z, r: Math.PI, gibt: 0 };
  })();
  // Verkäufer in den Buden der Festwiese (Runde 84, Nutzer 4.12.2026: „die stände von der festwiese sollten auch sachen
  // verkaufen (zuckerwatte und crepe)“): wie der Dönermann — sie leuchten leicht (in der Bude kommt kein Licht an),
  // halten ihre Ware und reichen sie beim Kaufen über die Theke. Rosa mit Schleife an der Zuckerwatte, Türkis mit
  // Kochmütze an den Crêpes. Sie stehen in der Gruppe der Wiese (saal.wiese.budenLeute): sichtbar wie die Buden;
  // gezeichnet und gerechnet nur, wenn man draußen nah genug ist.
  const budenKam = new THREE.Vector3(); // (wo die Kamera steht — entscheidet, ob die Verkäufer gezeichnet werden)
  const budenVerkaeufer = Object.fromEntries(
    BUDEN.filter((b) => b.essen).map((b, k) => {
      const seed = 9010 + k;
      const skin = b.essen === "zuckerwatte" ? { c: 1, h: 24, f: 9, m: 0, o: 0, a: 0 } : { c: 2, h: 14, f: 9, m: 0, o: 0, a: 0 };
      const av = createAvatar(seed, normalizeSkin(skin, seed));
      av.group.traverse((o) => {
        if (!o.isMesh || Array.isArray(o.material) || !o.material?.color) return;
        o.material = o.material.clone(); // (eigene Kopien: kein Gast in derselben Farbe leuchtet mit)
        if (o.material.emissive) {
          o.material.emissive.copy(o.material.color);
          o.material.emissiveIntensity = 0.42;
        }
      });
      const holder = new THREE.Group();
      holder.scale.setScalar(GROESSE);
      holder.add(av.group);
      av.group.position.y = -FUSS / GROESSE;
      schattenNurGrosses(holder);
      // Mitte der Bude, auf ihrem Boden (Oberkante 9 cm); die Theke steht 0,6 m davor
      holder.position.set(b.x, FUSS + 0.09, b.z);
      holder.rotation.y = -Math.PI / 2;
      saal.wiese.budenLeute.add(holder);
      const ware = baueSpeiseHand({ art: b.essen, sorte: BUDEN_ESSEN[b.essen].sorten[0] });
      av.hands[0].add(ware.group);
      return [b.essen, { av, holder, x: b.x, z: b.z, r: -Math.PI / 2, gibt: 0 }];
    }),
  );
  let echtSkin = null; // das eigene Aussehen, wie es der Server kennt
  let anprobe = null; // Aussehen, das man gerade anprobiert (Umziehen): die Kamera schaut dann von vorn auf den eigenen Blob
  /** Steht jemand anderes am Pult? Dann ist die Fläche dahinter für mich gesperrt. */
  const zoneGesperrt = () => {
    const dj = saal.technik.stand.dj;
    return dj !== null && dj !== undefined && figuren.has(dj);
  };
  const ray = new THREE.Raycaster();
  // Runde 46: welcher Treffer zuletzt gefunden wurde — das Fadenkreuz prüft danach, ob er im eigenen Raum liegt
  // (zielIm → ../raeume.js erreichbar; vorher ging der Strahl durch jede Wand)
  let zielTreffer = null;
  {
    const einer = ray.intersectObject.bind(ray);
    const viele = ray.intersectObjects.bind(ray);
    ray.intersectObject = (...a) => {
      const h = einer(...a);
      zielTreffer = h[0] || null;
      return h;
    };
    ray.intersectObjects = (...a) => {
      const h = viele(...a);
      zielTreffer = h[0] || null;
      return h;
    };
  }
  const ndc = new THREE.Vector2();
  const tmpV = new THREE.Vector3();
  const bodenEbene = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  /** Stand des Airhockey-Tischs übernehmen; ändert sich Spielstand oder Phase, erfährt es die Seite. */
  function hockeyNeu(st) {
    hockeyStand = st;
    saal.hockey.setze(st, hockeyNamen(), Date.now() + partyVersatz);
    const key = `${st.t}|${st.ph}|${st.sg}`;
    if (key !== hockeyKey) {
      hockeyKey = key;
      opts.onHockeyStand?.({ tore: st.t, phase: st.ph, sieger: st.sg, namen: hockeyNamen() });
    }
  }

  // Schatten nur von Teilen, deren Schatten man sieht (Leistung, seit 29.11.2026): Knöpfe, Ringe, Nieten, Piercings,
  // Schnallen … liegen im Schatten des Körpers oder sind kleiner als ein Punkt der Schattenkarte. Gemessen mit
  // _schattenVergleich an der tanzenden, gekleideten Menge: rund 300 Schattenwerfer weniger je zwölf Gäste, 0 Pixel
  // Unterschied (bei 15 cm waren es schon einige — deshalb 10). Teile mit wechselnder Form (Glieder, Haare:
  // frustumCulled aus) behalten ihren Schatten, ihre Hüllkugel stimmt nicht.
  const SCHATTEN_AB = 0.1;
  const schattenKugel = new THREE.Sphere();
  function kleineOhneSchatten(holder) {
    holder.updateWorldMatrix(true, true);
    holder.traverse((o) => {
      if (!o.isMesh || !o.castShadow || !o.geometry || o.frustumCulled === false) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      schattenKugel.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      if (schattenKugel.radius < SCHATTEN_AB) o.castShadow = false;
    });
  }

  // ── Figuren ──
  function figur(p) {
    let f = figuren.get(p.id);
    const sk = JSON.stringify(p.skin || null);
    if (f && f.skin !== sk) {
      entsorge(f);
      figuren.delete(p.id);
      f = null;
    }
    if (!f) {
      const av = createAvatar(p.id, normalizeSkin(p.skin, p.id));
      const holder = new THREE.Group();
      holder.scale.setScalar(GROESSE);
      holder.add(av.group);
      av.group.position.y = -FUSS / GROESSE;
      schattenNurGrosses(holder);
      scene.add(holder);
      const ort = p.ort || { x: 0, z: 11.6, r: Math.PI };
      f = { id: p.id, av, holder, skin: sk, x: ort.x, z: ort.z, r: ort.r, ziel: null, zielAb: 0, tempo: 0, bewegtBis: 0, geht: 0 };
      holder.position.set(f.x, FUSS, f.z);
      holder.rotation.y = f.r;
      figuren.set(p.id, f);
      // die Figur spiegelt sich im Wasser der Halle unter dem Keller: ihre Materialien dafür gleich vorbereiten
      saal.unterwelt.fuerSpiegel(renderer, camera, scene, holder);
    }
    return f;
  }
  function entsorge(f) {
    f.holder.removeFromParent();
    // (das Tablet in der Hand teilt Form, Material und Bild mit allen anderen Figuren: nicht mit abräumen)
    f.tab?.removeFromParent();
    f.holder.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry?.dispose?.();
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) m?.dispose?.();
    });
    f.bemalung?.dispose();
  }

  function setze(v, meineId) {
    if (disposed || !v) return;
    if (v.aufzug) aufzugSetze(v.aufzug); // (Runde 60: wo die Kabine steht — auch für alle, die später kommen)
    tuerStand = v.tuer || null;
    steherGeheim.setze(tuerStand);
    const erstes = ich !== meineId;
    ich = meineId;
    // Verstecken im Dunkeln: beginnt eine neue Runde und man spielt mit, stellt man sich an seinen Platz an der Tafel
    // (gestellt wird im nächsten Bild — bewege —, sonst setzte einen das Aufstehen vom Sofa weiter unten wieder davor;
    // Sitz, Stange, Geräte hat der Server beim Start schon gelöst)
    const vs = versteck.setze(v, meineId, Date.now() + partyVersatz);
    if (vs.platz) versteckZiel = vs.platz;
    // Bestzeiten am mechanischen Bullen: die Tafel im Spaßraum nur neu malen, wenn sich etwas geändert hat
    const best = JSON.stringify(v.bulleBest || []);
    if (best !== bestGemalt) {
      bestGemalt = best;
      saal.spass.bestenliste(v.bulleBest || []);
    }
    // die besten Schläge am Lukas (seit 27.11.2026)
    const lukasBest = JSON.stringify(v.lukasBest || []);
    if (lukasBest !== lukasGemalt) {
      lukasGemalt = lukasBest;
      saal.spass.lukas.bestenliste(v.lukasBest || []);
    }
    // die besten Runden an der Schießbude auf der Festwiese (Runde 59)
    const schiessBest = JSON.stringify(v.schiessBest || []);
    if (schiessBest !== schiessGemalt) {
      schiessGemalt = schiessBest;
      saal.wiese.bestenliste(v.schiessBest || []);
    }
    const da = new Set();
    for (const p of v.leute) {
      da.add(p.id);
      if (p.id === meineId) echtSkin = p.skin;
      const f = figur(p.id === meineId && anprobe ? { ...p, skin: anprobe } : p);
      if (p.id === ich) {
        if (erstes && p.ort) Object.assign(meinOrt, p.ort);
        // Der Saalstand kommt über React und damit später an als Positionen, die inzwischen direkt eintrafen —
        // er darf eine frischere Position nicht mit seiner älteren überschreiben (die Figur stünde sonst wieder am
        // alten Platz, bis sie sich das nächste Mal bewegt).
      } else if (fruehOrt.has(p.id)) neuesZiel(f, fruehOrt.get(p.id));
      else if (p.ort && (!f.ziel || performance.now() - f.zielAb > 1500)) neuesZiel(f, p.ort);
      // Rausch und Tablet stehen im Saalstand für alle, die später kommen; frischere Meldungen gehen vor
      if (p.rausch && (rauschVon.get(p.id)?.seit || 0) < p.rausch.seit) rauschVon.set(p.id, p.rausch);
      // Sitzplatz: kommt nur über den Saalstand. Wer aufsteht, steht vor dem Sofa (im Sofa selbst käme man nicht weg).
      const sitzAlt = sitzVon.get(p.id);
      if (Number.isInteger(p.sitz) && SITZE[p.sitz]) sitzVon.set(p.id, p.sitz);
      else {
        sitzVon.delete(p.id);
        if (p.id === ich && sitzAlt !== undefined) {
          Object.assign(meinOrt, { x: SITZE[sitzAlt].ab.x, z: SITZE[sitzAlt].ab.z });
          ortOffen = true;
        }
      }
      // Polonaise und Stange kommen nur über den Saalstand. Wer von der Stange kommt, steht neben dem Podest.
      if (Number.isInteger(p.folgt)) folgtVon.set(p.id, p.folgt);
      else folgtVon.delete(p.id);
      namen.set(p.id, p.name || "");
      // Greifautomat und Kicker (Runde 38): wer davor steht, steht fest; wer geht, steht daneben (der Server sagt, wo)
      const warAmGeraet = geraetVon.has(p.id);
      if (p.vip || p.pass || p.admin) spassVon.add(p.id);
      else spassVon.delete(p.id);
      if (p.geraet && (p.geraet.art === "greifer" || p.geraet.art === "kicker" || p.geraet.art === "flipper" || p.geraet.art === "lukas" || p.geraet.art === "billard")) {
        geraetVon.set(p.id, p.geraet);
        if (p.geraet.art === "flipper") {
          if (p.id === ich) {
            if (!warAmGeraet || !flipperSpiel) flipperSpiel = neuesFlipperSpiel();
          } else saal.spass.spiele.flipperZeige(p.geraet.nr, { name: p.name || "" });
        }
        if (p.id === ich && !warAmGeraet) {
          if (p.ort) Object.assign(meinOrt, p.ort);
          kranIch.x = saal.spass.spiele.kranIst().x;
          kranIch.z = saal.spass.spiele.kranIst().z;
          kickerC = 0;
          if (p.geraet.art === "kicker") saal.spass.spiele.eigeneStangen(p.geraet.seite, 0);
          if (p.geraet.art === "billard") saal.anbau.billard.einsteigen();
          dartsAus();
        }
      } else if (warAmGeraet) {
        const alt = geraetVon.get(p.id);
        geraetVon.delete(p.id);
        if (alt?.art === "flipper") saal.spass.spiele.flipperZeige(alt.nr, { eigen: null, fremd: null });
        if (p.id === ich) {
          flipperSpiel = null;
          mausL = false;
          mausR = false;
          saal.spass.spiele.eigeneStangen(null);
          if (p.ort) Object.assign(meinOrt, p.ort);
          ortOffen = true;
        }
      }
      // Airhockey: wer an den Tisch tritt, steht an seinem Platz; wer geht, steht daneben (der Server sagt, wo)
      const amTisch = hockeyVon.has(p.id);
      if (p.hockey === 0 || p.hockey === 1) {
        hockeyVon.set(p.id, p.hockey);
        if (p.id === ich && !amTisch) {
          hockeyZiel = startPlatz(p.hockey);
          saal.hockey.eigen(p.hockey, hockeyZiel);
          if (p.ort) Object.assign(meinOrt, p.ort);
        }
      } else if (amTisch) {
        hockeyVon.delete(p.id);
        if (p.id === ich) {
          hockeyZiel = null;
          saal.hockey.eigen(null, null);
          if (p.ort) Object.assign(meinOrt, p.ort);
          ortOffen = true;
        }
      }
      const stangeWar = stangeVon.get(p.id);
      // Gogo-Käfige: Stange Nr. 3 und 4 (eigene Liste — im Käfig bleibt das Outfit, und man dreht sich nicht um eine Stange)
      const warImKaefig = kaefigVon.has(p.id);
      if (p.stange === 3 || p.stange === 4) kaefigVon.set(p.id, p.stange - 3);
      else if (warImKaefig) {
        kaefigVon.delete(p.id);
        if (p.id === ich && p.ort) {
          Object.assign(meinOrt, p.ort);
          ortOffen = true;
        }
      }
      if (p.stange === 1 || p.stange === 2) stangeVon.set(p.id, p.stange === 2 ? 1 : 0);
      else if (stangeVon.delete(p.id) && p.id === ich) {
        Object.assign(meinOrt, { x: stangeX(stangeWar), z: STANGE.z + 2 });
        ortOffen = true;
      }
      if (!istFrisch("glas", p.id)) {
        if (p.glas && GETRAENKE[p.glas.art]) glasVon.set(p.id, p.glas);
        else if (!glasVon.get(p.id)?.leer) glasVon.delete(p.id);
      }
      if (!istFrisch("bauch", p.id)) {
        if (p.bauch) bauchVon.set(p.id, p.bauch);
        else bauchVon.delete(p.id);
      }
      if (!istFrisch("gemalt", p.id)) {
        if (p.gemalt?.length) gemaltVon.set(p.id, p.gemalt);
        else gemaltVon.delete(p.id);
      }
      if (!istFrisch("doener", p.id)) {
        if (p.doener > 0) doenerVon.set(p.id, p.doener);
        else doenerVon.delete(p.id);
        if (p.doener > 0 && p.speise && SPEISEN[p.speise.art]) speiseVon.set(p.id, { art: p.speise.art, sorte: p.speise.sorte });
        else speiseVon.delete(p.id);
      }
      if (!istFrisch("marsh", p.id)) {
        if (p.marsh) marshVon.set(p.id, { roest: Number(p.marsh.roest) || 0, halt: Number.isFinite(p.marsh.halt) ? p.marsh.halt : null });
        else marshVon.delete(p.id);
      }
      if (!istFrisch("kuss", p.id)) {
        if (p.kuss > 0) kussVon.set(p.id, p.kuss);
        else kussVon.delete(p.id);
      }
      if (p.haltung === "sitzt" || p.haltung === "liegt") haltungVon.set(p.id, p.haltung);
      else haltungVon.delete(p.id);
      if (!istFrisch("tier", p.id)) {
        if (Number.isInteger(p.tier)) tierVon.set(p.id, p.tier);
        else tierVon.delete(p.id);
      }
      // Bett im roten Zimmer: wer aufsteht, steht neben dem Bett (der Server stellt einen dorthin)
      const lag = bettVon.has(p.id);
      if (p.bett) bettVon.set(p.id, true);
      else if (lag) {
        bettVon.delete(p.id);
        if (p.id === ich) {
          Object.assign(meinOrt, { x: BETT.ab.x, z: BETT.ab.z });
          ortOffen = true;
        }
      }
      // Andreaskreuz: wer losgemacht wird, steht davor (der Server stellt einen dorthin)
      const hing = kreuzVon.has(p.id);
      if (p.kreuz) kreuzVon.set(p.id, true);
      else if (hing) {
        kreuzVon.delete(p.id);
        if (p.id === ich) {
          Object.assign(meinOrt, { x: KREUZ.ab.x, z: KREUZ.ab.z });
          ortOffen = true;
        }
      }
      // Riesenrad (Runde 59): wer später kommt, sieht die Mitfahrenden in ihren Gondeln
      if (p.rad && Number.isFinite(p.rad.bis) && !radVon.has(p.id)) radVon.set(p.id, p.rad);
      // Geisterbahn (Runde 71): ebenso — wer neu lädt, sitzt wieder im Wagen (der Blick zählt dann vom Wagen aus)
      if (p.geister && Number.isFinite(p.geister.bis) && !geisterVon.has(p.id)) {
        geisterVon.set(p.id, p.geister);
        if (p.id === ich) meinOrt.r = 0;
      }
      // mechanischer Bulle: wer oben sitzt (der Abwurf kommt als eigenes Ereignis — hier nur, falls es verloren ging)
      if (p.bulle && (!reiter || reiter.id !== p.id || reiter.ab !== p.bulle.ab)) bulleAuf(p.id, p.bulle.ab, p.bulle.seed);
      else if (!p.bulle && reiter && reiter.id === p.id) reiter = null;
      if (p.fessel && p.bett) fesselVon.set(p.id, p.fessel);
      else fesselVon.delete(p.id);
      // Armdrücken: wer an den Tisch tritt, steht an seinem Platz; wer geht, steht daneben (der Server sagt, wo)
      const drueckt = armVon.has(p.id);
      if (p.arm === 0 || p.arm === 1) {
        armVon.set(p.id, p.arm);
        if (p.id === ich && !drueckt && p.ort) Object.assign(meinOrt, p.ort);
      } else if (drueckt) {
        armVon.delete(p.id);
        if (p.id === ich && p.ort) {
          Object.assign(meinOrt, p.ort);
          ortOffen = true;
        }
      }
      // gewählter Tanz: steht im Saalstand für alle, die später kommen (auch für einen selbst nach dem Neuladen)
      if ((p.id !== ich || erstes) && performance.now() - (tanzFrisch.get(p.id) || -1e9) > 1500) {
        if (p.tanz) tanzVon.set(p.id, p.tanz);
        else tanzVon.delete(p.id);
        if (p.tanzTempo !== undefined) tanzTempoVon.set(p.id, tanzTempo(p.tanzTempo));
      }
      if (p.id !== ich) {
        if (p.tablet) tabletVon.add(p.id);
        else tabletVon.delete(p.id);
        if (!istFrisch("teile", p.id)) {
          if (hatTeile(p.teile)) teileVon.set(p.id, sauberTeile(p.teile));
          else teileVon.delete(p.id);
        }
        // Leuchtstäbe: eine Meldung, die eben direkt kam, ist neuer als dieser Stand
        if (performance.now() - (stabFrisch.get(p.id) || -1e9) > 1500) {
          if (stabNr(p.stab)) stabVon.set(p.id, stabNr(p.stab));
          else stabVon.delete(p.id);
        }
      }
    }
    fruehOrt.clear();
    for (const [id, f] of figuren) {
      if (da.has(id)) continue;
      entsorge(f);
      figuren.delete(id);
      rauschVon.delete(id);
      for (const m of [glasVon, sitzVon, bauchVon, gemaltVon, isst, kotzt, teileVon, nutzt, folgtVon, stangeVon, sprungVon, zweiVon, kussVon, armVon, wirft, doenerVon, speiseVon, kaefigVon, bettVon, kreuzVon, fesselVon, ruettelt, zuckt, rolltBis, haltungVon, tierVon, huepfVon]) m.delete(id);
      tabletVon.delete(id);
      trinkt.delete(id);
      stabVon.delete(id);
      stabFrisch.delete(id);
      tanzFrisch.delete(id);
      tanzVon.delete(id);
      tanzTempoVon.delete(id);
    }
    if (v.party) saal.technik.setze(v.party);
    pfuetzen.setze(v.pfuetzen);
    kreis = v.kreis && Array.isArray(v.kreis.leute) && v.kreis.leute.length ? v.kreis : null;
    if (v.hockey && !hockeyStand) hockeyNeu(v.hockey);
    // Spaßraum: Pfeile in den Scheiben, beste Runden, Greifautomat, Kicker
    if (v.darts) saal.spass.spiele.setzeDarts(v.darts);
    const dBest = JSON.stringify(v.dartsBest || []);
    if (dBest !== dartsBestGemalt) {
      dartsBestGemalt = dBest;
      saal.spass.spiele.maleDartsBest(v.dartsBest || []);
    }
    if (v.greifer) saal.spass.spiele.setzeGreifer(v.greifer, typeof v.serverNow === "number" ? v.serverNow : Date.now() + partyVersatz);
    if (v.kicker && !saal.spass.spiele.kickerStand()) saal.spass.spiele.setzeKicker(v.kicker);
    if (v.billard) saal.anbau.billard.setze(v.billard); // (Runde 59: Billard im Anbau)
    if (v.eishockey) saal.anbau.eis.setze(v.eishockey, ich); // (Runde 60: Eishockey in der Eisbar)
    const fBest = JSON.stringify(v.flipperBest || []);
    if (fBest !== flipperBestGemalt) {
      flipperBestGemalt = fBest;
      saal.spass.spiele.maleFlipperBest(v.flipperBest || []);
    }
    // ein Flipper ist frei geworden (wer spielte, ist gegangen): nichts mehr darauf zeigen
    (v.flipper || []).forEach((id, nr) => {
      if (id === null || id === undefined) saal.spass.spiele.flipperZeige(nr, { eigen: nr === geraetVon.get(ich)?.nr && geraetVon.get(ich)?.art === "flipper" ? flipperSpiel : null, fremd: null });
    });
    for (const id of [...geraetVon.keys()]) if (!da.has(id)) geraetVon.delete(id);
    if (v.pong) saal.pong.setze(v.pong);
    if (v.arm) armStand = v.arm;
    if (Array.isArray(v.geld)) saal.geld.setze(v.geld);
    for (const id of [...hockeyVon.keys()]) if (!da.has(id)) hockeyVon.delete(id);
  }

  /**
   * Neue Position einer anderen Figur. Positionen kommen etwa zehnmal je Sekunde; aus dem Abstand zweier Meldungen
   * ergibt sich, wie schnell die Figur unterwegs ist. Sie läuft dann gleichmäßig in diesem Tempo hinterher, statt zu
   * jedem Punkt zu sprinten und dort zu warten (das sah aus wie Hoppeln: zehnmal je Sekunde Laufen–Stehen–Laufen).
   */
  function neuesZiel(f, o) {
    // Aufzug (Runde 60): eine Meldung noch von der alten Etage, obwohl die Kabine schon abgefahren ist → gleich an die
    // Stelle in der Kabine der Ziel-Etage (sonst spränge die Figur für ein paar Bilder zurück)
    {
      const af = aufzugZ.fahrt;
      if (af && Array.isArray(af.leute) && af.leute.includes(f.id) && (o.e | 0) === af.von && aufzugGetauscht === af.los && aufzugR.inKabine(af.von, o.x, o.z)) o = { ...o, ...aufzugR.umsetzen(af.von, af.nach, o), e: af.nach };
    }
    f.ebene = o.e | 0; // Ebene der Figur (Treppe, Empore, Dach) — kommt mit jeder gemeldeten Stelle
    const jetzt = performance.now();
    if (f.ziel) {
      const weit = Math.hypot(o.x - f.ziel.x, o.z - f.ziel.z);
      if (weit > 0.02) {
        const dt = Math.max(0.05, Math.min(0.4, (jetzt - f.zielAb) / 1000));
        // geglättet: einzelne Meldungen kommen mal früher, mal später an
        const neu = Math.min(LAUF * RENNEN * 1.3, weit / dt);
        f.tempo = f.tempo > 0.1 ? f.tempo + (neu - f.tempo) * 0.5 : neu;
        f.bewegtBis = jetzt + 260;
      }
    }
    f.zielAb = jetzt;
    f.ziel = { x: o.x, z: o.z, r: o.r };
  }
  function ortVon(id, o) {
    if (id === ich) return;
    versteck.ort(id, o); // (Verstecken: wann der Ort kam — der Sucher zeigt Versteckte nur, solange er frisch ist)
    const f = figuren.get(id);
    if (f) neuesZiel(f, o);
    // die Figur gibt es noch nicht (der Saalstand mit dem Neuen ist noch unterwegs): aufheben, bis sie da ist
    else fruehOrt.set(id, o);
  }

  /**
   * Liegt zwischen der eigenen Figur und dem Punkt (x, z) kein Möbel? Für die Kamera von vorn: Sie soll nicht hinter
   * dem Tresen oder in einem Sofa stehen. Geprüft an ein paar Stellen der Strecke, ohne die Stelle der Figur selbst.
   */
  function sichtFrei(x, z) {
    for (let i = 2; i <= 8; i += 1) {
      const px = meinOrt.x + ((x - meinOrt.x) * i) / 8;
      const pz = meinOrt.z + ((z - meinOrt.z) * i) / 8;
      for (const r of hind.rechtecke) if (px > r.x0 && px < r.x1 && pz > r.z0 && pz < r.z1) return false;
    }
    return true;
  }

  // ── Laufen ──
  /** Punkt aus Wänden und Möbeln herausschieben. */
  function kollision(x, z, fussVorgabe = null) {
    // Aufzug (Runde 60): im Kabinenraum, auf der Schwelle und beim Schritt durch die offene Tür gelten die Wände der
    // Kabine (../aufzug.js kabinenSchritt); sonst ist der Schacht ein Hindernis wie jedes andere
    if (aufzugR.AUFZUG_HALTE[meineEbene]) {
      const ak = aufzugR.kabinenSchritt(meineEbene, meinOrt, { x, z }, aufzugR.passierbar(aufzugZ, meineEbene, Date.now() + partyVersatz));
      if (ak) return [ak.x, ak.z];
    }
    // Füße über dem Boden der Ebene: im Sprung oder oben auf Bett, Sofa oder Tisch (bettH, ../moebel.js). Möbel mit
    // `sprung` darunter sind dann kein Hindernis (Nutzer 29.11.2026: „auf alle Tische und Sofas raufspringen“). Wer im
    // Sprung herunterkommt und dabei über einem Möbel ist, landet oben, wenn eine Fläche höchstens 0,5 m weg ist —
    // sonst schiebt die Begrenzung ihn hinaus.
    const luft = sprungHoch(ich, zeitJetzt);
    let fuss = fussVorgabe ?? fussHoch(ich, zeitJetzt);
    // Wer oben auf einem Möbel steht und über die Kante läuft, kommt unten an (nächste Stelle neben dem Möbel) — außer
    // das wäre weit weg (eine ganze Sitzgruppe: Lobby, VIP): dann bleibt er oben und muss hinunterspringen.
    if (fussVorgabe === null && luft <= 0 && fuss > 0.3) {
      const von = oberflaecheVon(meineEbene, meinOrt.x, meinOrt.z);
      if (von) {
        // erst ganz normal (Wände, Ränder): Wer gegen die Wand neben der Bank läuft, steht danach weiter auf ihr
        const ebeneVorher = meineEbene;
        const [ox, oz] = kollision(x, z, fuss);
        if (meineEbene === ebeneVorher && oberflaecheBei(meineEbene, ox, oz)) return [ox, oz];
        meineEbene = ebeneVorher;
        const [ux, uz] = kollision(x, z, 0);
        if (meineEbene === ebeneVorher && Math.hypot(ux - x, uz - z) <= 0.9) return [ux, uz];
        meineEbene = ebeneVorher;
        return [Math.max(von.x0, Math.min(von.x1, x)), Math.max(von.z0, Math.min(von.z1, z))];
      }
    }
    // oben gelten eigene Flächen (Treppe, Empore, Dach); an den Enden der Treppe wechselt die Ebene
    if (meineEbene !== EBENE.saal) {
      // aufs Bett (Runde 48): über die Matratze nur im Sprung oder wenn man schon auf ihr steht; wer zwischen Matratze
      // und Boden aufkommt, landet auf der Matratze (wenn er von außen kam und nah genug ist) oder daneben
      const vomBett = aufBett(meineEbene, meinOrt.x, meinOrt.z);
      const mitBett = meineEbene === EBENE.empore && (vomBett || luft > 0.3);
      let b = begrenzeOben(meineEbene, x, z, mitBett, fuss);
      if (mitBett && luft <= 0.3 && inBettZone(b.ebene, b.x, b.z) && !aufBett(b.ebene, b.x, b.z)) {
        const nx = Math.max(BETT_OBEN.x0, Math.min(BETT_OBEN.x1, b.x));
        const nz = Math.max(BETT_OBEN.z0, Math.min(BETT_OBEN.z1, b.z));
        b = !vomBett && Math.hypot(nx - b.x, nz - b.z) < 0.4 ? { x: nx, z: nz, ebene: b.ebene } : begrenzeOben(meineEbene, x, z, false, fuss);
      }
      // Sofas und Tische oben (VIP-Flächen, Lobby, Bänke der Kabinen): hätten sie geschoben, wird im Sprung gelandet
      if (luft > 0.02 && b.ebene === meineEbene) {
        const frei = begrenzeOben(meineEbene, x, z, mitBett, 9);
        if (Math.hypot(frei.x - b.x, frei.z - b.z) > 1e-6) {
          const l = landeAuf(meineEbene, frei.x, frei.z, fuss);
          if (l) b = { x: l.x, z: l.z, ebene: b.ebene };
        }
      }
      meineEbene = b.ebene;
      if (meineEbene !== EBENE.saal) return [b.x, b.z];
      x = b.x;
      z = b.z;
    }
    for (let runde = 0; runde < 2; runde += 1) {
      // ohne Pass bleibt der Spaßraum zu: wer in die Tür läuft, bekommt einmal Bescheid
      if (!darfVip && runde === 0 && x < -29.7 && x > -31.3 && z < 4.0 && z > 2.0 && performance.now() - vipNeinAb > 4000) {
        vipNeinAb = performance.now();
        opts.onVipNein?.("spass");
      }
      ({ x, z } = begehbar(x, z, darfVip ? flaechen : flaechenOhneSpass));
      // im Sprung über einer Sitzecke heruntergekommen: oben landen statt hinausgeschoben zu werden
      if (runde === 0 && luft > 0.02) {
        const imMoebel = hind.kreise.some((k) => k.sprung !== undefined && !ueberHindernis(k, fuss) && Math.hypot(x - k.x, z - k.z) < k.r) || hind.rechtecke.some((r) => r.sprung !== undefined && !ueberHindernis(r, fuss) && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
        const l = imMoebel ? landeAuf(EBENE.saal, x, z, fuss) : null;
        if (l) {
          x = l.x;
          z = l.z;
          fuss = l.hoch;
        }
      }
      // Schwimmtiere (Flut): Wer dagegenläuft, schubst ein freies Tier vor sich her (Nutzer 29.11.2026, abends: „nicht so
      // hart … man sollte sie wegstoßen“); nur ein besetztes Tier ist ein Hindernis — aber ein weiches (man rutscht ab)
      if (runde === 0 && flutSek !== null && flutPegelJetzt > 0.35) {
        for (let i = 0; i < SCHWIMMTIERE.length; i += 1) {
          if (tierVon.get(ich) === i) continue;
          const o = tierOrt(i);
          if (!o.sichtbar) continue;
          const dx = x - o.x;
          const dz = z - o.z;
          const d = Math.hypot(dx, dz);
          const r = TIER.radius + BLOB;
          if (d >= r || d < 1e-4) continue;
          if (o.wer !== undefined) {
            x = o.x + (dx / d) * r;
            z = o.z + (dz / d) * r;
            continue;
          }
          // das Tier weicht um die Überlappung aus (in der Halle), man selbst kommt fast ungebremst weiter
          const nx = Math.max(-hind.grenzeX + 0.7, Math.min(hind.grenzeX - 0.7, o.x - (dx / d) * (r - d) * 1.05));
          const nz = Math.max(-hind.grenzeZ + 0.7, Math.min(hind.grenzeZ - 0.7, o.z - (dz / d) * (r - d) * 1.05));
          tierLos[i] = { x: nx, z: nz, t: zeitJetzt };
          const jetzt = performance.now();
          if (jetzt - (tierGeschubst[i] || 0) > 120) {
            tierGeschubst[i] = jetzt;
            opts.onTierSchubs?.(i, Math.round(nx * 100) / 100, Math.round(nz * 100) / 100);
          }
          // (die eigene Stelle bleibt: Das Tier ist schon um die Überlappung weitergerückt)
        }
      }
      for (const k of hind.kreise) {
        if (k.weg || ueberHindernis(k, fuss)) continue; // (weg: im Illusionswürfel versenkt, technik.js versenke)
        const dx = x - k.x;
        const dz = z - k.z;
        const d = Math.hypot(dx, dz);
        if (d >= k.r) continue;
        const n = d > 1e-4 ? k.r / d : 1;
        x = k.x + (d > 1e-4 ? dx * n : k.r);
        z = k.z + dz * n;
      }
      for (const r of hind.rechtecke) {
        if (r.weg || x <= r.x0 || x >= r.x1 || z <= r.z0 || z >= r.z1) continue;
        if (ueberHindernis(r, fuss)) continue;
        const raus = [[x - r.x0, "x0"], [r.x1 - x, "x1"], [z - r.z0, "z0"], [r.z1 - z, "z1"]].sort((a, b) => a[0] - b[0])[0][1];
        if (raus === "x0") x = r.x0;
        else if (raus === "x1") x = r.x1;
        else if (raus === "z0") z = r.z0;
        else z = r.z1;
      }
      // DJ-Fläche: steht jemand anderes am Pult, bleibt man davor
      if (zoneGesperrt() && saal.technik.stand.dj !== ich && x > DJ_ZONE.x0 && x < DJ_ZONE.x1 && z > DJ_ZONE.z0 && z < DJ_ZONE.z1) x = x < 0 ? DJ_ZONE.x0 : DJ_ZONE.x1;
      [x, z] = flugGrenze(x, z);
      // Illusionswürfel: solange er dicht ist, bleibt man auf seiner Seite der Wand
      if (wuerfelZu && meineEbene === EBENE.saal) [x, z] = wuerfelGrenze(x, z, ichImWuerfel);
    }
    // Fuß der Treppe zur Empore: mit Pass (oder als Betreiber) geht es hinauf
    if (amTreppenfuss(x, z) && z < TREPPE.unten + 0.14) {
      if (darfVip) meineEbene = EBENE.treppe;
      else if (performance.now() - vipNeinAb > 4000) {
        vipNeinAb = performance.now();
        opts.onVipNein?.();
      }
    }
    return [x, z];
  }

  /** Wegpunkte von hier zum Ziel: gerade — außer ein Möbel mit `umgehen` (das Pult) steht quer, dann außen herum. */
  function weg(x, z, zx, zz) {
    const punkte = [];
    const dx = zx - x;
    const dz = zz - z;
    for (const r of hind.rechtecke) {
      if (!r.umgehen) continue;
      const vonVorn = z > r.z1 && zz < r.z0;
      const vonHinten = z < r.z0 && zz > r.z1;
      if (!vonVorn && !vonHinten) continue;
      const xa = x + (dx * (r.z1 - z)) / dz;
      const xb = x + (dx * (r.z0 - z)) / dz;
      if ((xa < r.x0 && xb < r.x0) || (xa > r.x1 && xb > r.x1)) continue;
      const rand = 0.2;
      const xs = Math.abs(x - r.x0) + Math.abs(zx - r.x0) < Math.abs(x - r.x1) + Math.abs(zx - r.x1) ? r.x0 - rand : r.x1 + rand;
      punkte.push(new THREE.Vector2(xs, vonVorn ? r.z1 + rand : r.z0 - rand), new THREE.Vector2(xs, vonVorn ? r.z0 - rand : r.z1 + rand));
    }
    punkte.push(new THREE.Vector2(zx, zz));
    return punkte;
  }
  function geheNach(x, z, danach = null) {
    const [zx, zz] = kollision(x, z);
    auto = { punkte: weg(meinOrt.x, meinOrt.z, zx, zz), danach, stau: 0 };
  }

  // ── Wege über Türen und Ebenen (Runde 85: Karte im Tablet, „Hingehen“ in der Leute-Liste — ../wegweiser.js) ──
  // Das Raster je Ebene entsteht beim ersten Weg dorthin (und neu, wenn der Pass dazukommt oder geht: ohne ihn zählt der
  // Spaßraum nicht). frei: dieselben Flächen und Möbel wie beim Laufen (kollision), aber ohne Nebenwirkungen und ohne
  // das, was sich bewegt (Schwimmtiere, DJ-Fläche, Illusionswürfel) — daran gleitet man beim Laufen wie sonst entlang.
  const raster = new Map();
  let rasterMs = 0; // wie lange das letzte Raster gebraucht hat (Prüfstand)
  function freiAuf(e, x, z) {
    if (e === EBENE.saal) {
      const b = begehbar(x, z, darfVip ? flaechen : flaechenOhneSpass);
      if (b.x !== x || b.z !== z) return false;
      for (const k of hind.kreise) if (!k.weg && !ueberHindernis(k, 0) && Math.hypot(x - k.x, z - k.z) < k.r) return false;
      for (const r of hind.rechtecke) if (!r.weg && !ueberHindernis(r, 0) && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return false;
      return true;
    }
    const b = begrenzeOben(e, x, z, false, 0);
    return b.ebene === e && Math.abs(b.x - x) < 1e-6 && Math.abs(b.z - z) < 1e-6;
  }
  function rasterAuf(e) {
    const key = `${e}:${darfVip ? 1 : 0}`;
    if (!raster.has(key)) {
      const t0 = performance.now();
      raster.set(key, baueRaster((x, z) => freiAuf(e, x, z), karteFuer(e).rahmen));
      rasterMs = performance.now() - t0;
    }
    return raster.get(key);
  }
  /** Bedienung mit dem Finger? (Hinweise der Wegsuche nennen dann keine Tasten — Handy-Durchgang Runde 85) */
  const amHandy = () => !!window.matchMedia?.("(pointer: coarse)").matches;
  /** Ist man gerade an etwas gebunden, von dem man nicht einfach loslaufen kann? → Satz dazu oder null */
  function gebunden() {
    const handy = amHandy();
    if (radVon.has(ich) || geisterVon.has(ich)) return "Erst endet die Fahrt.";
    if (reiter && reiter.id === ich) return handy ? "Erst vom Bullen absteigen." : "Erst vom Bullen absteigen (Leertaste).";
    if (inKabineIch()) return handy ? "Du bist im Aufzug: Tipp ins Bild und wähl eine Etage." : "Du bist im Aufzug: Wähl mit E eine Etage.";
    if (fesselVon.has(ich)) return handy ? "Gefesselt kommst du nicht weg — rüttel mit dem Knopf „Rütteln“ an den Handschellen." : "Gefesselt kommst du nicht weg — rüttel mit der Leertaste an den Handschellen.";
    if (liegtJetzt === ich) return "Du liegst am Boden, bis die Krankenschwestern da sind.";
    if (versteck.blind()) return "Beim Verstecken wartest du an der Tafel, bis gesucht wird.";
    if (schichtIch()) return handy ? "Du hast Schicht hinter der Bar. Feierabend machst du am Tresen." : "Du hast Schicht hinter der Bar. Feierabend machst du mit E am Tresen.";
    if (geraetVon.has(ich) || dartsIch !== null) return "Hör erst an dem Spiel auf, an dem du gerade stehst.";
    if (tierVon.has(ich)) return "Steig erst aus dem Schwimmtier.";
    return null;
  }
  /** Was einen festhält und sich ohne Weiteres beenden lässt (wie vor der Razzia): aufstehen, loslassen, raus. */
  function loesen() {
    if (sitzVon.has(ich)) opts.onAufstehen?.();
    if (stangeVon.has(ich) || kaefigVon.has(ich)) opts.onStange?.(false);
    if (hockeyVon.has(ich)) opts.onHockey?.({ art: "ab" });
    if (armVon.has(ich)) opts.onArm?.({ art: "ab" });
    if (bettVon.has(ich) && !fesselVon.has(ich)) opts.onBett?.(false);
    if (kreuzVon.has(ich)) opts.onKreuz?.(false);
    if (kreis?.leute.includes(ich)) opts.onKreis?.("raus");
    if (folgtVon.has(ich)) opts.onFolgen?.(null);
  }
  const AUFZUG_VOR = { [EBENE.saal]: AUFZUG.unten, [EBENE.dach]: AUFZUG.oben, [EBENE.keller]: AUFZUG.keller };
  const ETAGE_ZIEL = { [EBENE.saal]: "in den Saal", [EBENE.empore]: "in den Saal (von dort die Treppe hinauf)", [EBENE.dach]: "aufs Dach", [EBENE.keller]: "ins Untergeschoss" };
  const TREPPE_X = (TREPPE.x0 + TREPPE.x1) / 2;
  /** Eine Strecke auf der eigenen Ebene als Fahrplan (auto); danach: was am Ende passiert. → false: kein Weg */
  function etappe(e, nach, abstand, navi, danach) {
    let punkte = sucheWeg(rasterAuf(e), meinOrt, nach);
    if (!punkte) return false;
    if (abstand > 0) punkte = kuerze(meinOrt, punkte, abstand);
    if (!punkte.length) {
      auto = null;
      danach?.();
      return true;
    }
    auto = { punkte: punkte.map((p) => new THREE.Vector2(p.x, p.z)), danach, stau: 0, navi, rennen: wegLaenge(meinOrt, punkte) > 12 };
    return true;
  }
  /** Gerade Strecke (Treppe hinauf oder hinunter: dort wechselt kollision die Ebene). */
  function gerade(x, z, navi, danach) {
    auto = { punkte: [new THREE.Vector2(x, z)], danach, stau: 0, navi };
  }
  /**
   * Zu einer Stelle laufen, auch durch Türen und über die Treppe zur Empore (Runde 85). ziel: { x, z, e }; abstand:
   * so weit davor stehen bleiben (zu einer Person). Zu Dach und Untergeschoss führt der Weg bis vor den Aufzug.
   * → { ok, hinweis? } (hinweis: was man selbst noch tun muss, oder warum es nicht geht)
   */
  function geheZu(ziel, { abstand = 0, versuche = 0, stufe = 0 } = {}) {
    const halt = gebunden();
    if (halt) return { ok: false, hinweis: halt };
    if (stufe > 4) return { ok: false, hinweis: "Hier geht es nicht weiter — lauf das letzte Stück selbst." };
    loesen();
    if (fernrohr) teleskopAus();
    rutsch = null;
    const zielE = ziel.e === EBENE.treppe ? EBENE.empore : ziel.e || 0;
    const navi = { ziel, abstand, versuche, stufe };
    const weiter = () => {
      const r = geheZu(ziel, { abstand, stufe: stufe + 1 });
      if (!r.ok && r.hinweis) opts.onHinweis?.(r.hinweis);
    };
    if (zielE === EBENE.empore && !darfVip) return { ok: false, hinweis: "Auf die VIP-Empore kommst du nur mit VIP-Pass." };
    // auf der Treppe: erst an das Ende, das zum Ziel führt
    if (meineEbene === EBENE.treppe) {
      gerade(TREPPE_X, zielE === EBENE.empore ? TREPPE.oben - 0.4 : TREPPE.unten + 0.7, navi, weiter);
      return { ok: true };
    }
    if (meineEbene === zielE) {
      if (!etappe(zielE, ziel, abstand, navi, null)) {
        return { ok: false, hinweis: zielE === EBENE.saal && !darfVip && zoneBei(ziel.x, ziel.z) === "spass" ? "In den Spaßraum kommst du nur mit VIP-Pass." : "Dorthin finde ich keinen Weg." };
      }
      return { ok: true };
    }
    // Empore ↔ Saal über die Treppe
    if (meineEbene === EBENE.empore) {
      const ok = etappe(EBENE.empore, { x: TREPPE_X, z: TREPPE.oben - 0.25 }, 0, navi, () => gerade(TREPPE_X, TREPPE.unten + 0.7, navi, weiter));
      return ok ? { ok: true } : { ok: false, hinweis: "Zur Treppe finde ich keinen Weg." };
    }
    if (meineEbene === EBENE.saal && zielE === EBENE.empore) {
      const ok = etappe(EBENE.saal, { x: TREPPE_X, z: TREPPE.unten + 0.55 }, 0, navi, () => gerade(TREPPE_X, TREPPE.oben - 0.4, navi, weiter));
      return ok ? { ok: true } : { ok: false, hinweis: "Zur Treppe finde ich keinen Weg." };
    }
    // Dach und Untergeschoss: bis vor den Aufzug, fahren muss man selbst
    const vor = AUFZUG_VOR[meineEbene];
    if (!vor) return { ok: false, hinweis: "Dorthin finde ich keinen Weg." };
    const text = amHandy() ? `Steig in den Aufzug, tipp ins Bild und fahr ${ETAGE_ZIEL[zielE] || "weiter"}.` : `Steig in den Aufzug und fahr mit E ${ETAGE_ZIEL[zielE] || "weiter"}.`;
    const ok = etappe(meineEbene, vor, 0, navi, () => opts.onHinweis?.(text));
    return ok ? { ok: true, hinweis: `Der Weg führt zum Aufzug. ${text}` } : { ok: false, hinweis: "Zum Aufzug finde ich keinen Weg." };
  }
  /** Festgelaufen (stau): einen neuen Weg von hier suchen — zweimal, dann aufgeben. */
  function festgelaufen() {
    const n = auto?.navi;
    auto = null;
    if (!n) return;
    if (n.versuche < 2) {
      const r = geheZu(n.ziel, { abstand: n.abstand, versuche: n.versuche + 1, stufe: n.stufe });
      if (!r.ok && r.hinweis) opts.onHinweis?.(r.hinweis);
    } else opts.onHinweis?.("Hier geht es nicht weiter — lauf das letzte Stück selbst.");
  }
  /**
   * „Ich stecke fest“ (Runde 85): zurück an den Eingang im Saal. Was sich beenden lässt (Sofa, Stange, Tanzkreis …),
   * endet dabei; Fahrten, Aufzug, Schicht und Fesseln nicht — dafür ein Satz, was man stattdessen tun kann.
   */
  function rausHelfen() {
    const halt = gebunden();
    if (halt) return { ok: false, hinweis: halt };
    loesen();
    if (fernrohr) teleskopAus();
    rutsch = null;
    auto = null;
    meineEbene = EBENE.saal;
    Object.assign(meinOrt, { x: 0, z: 11.6, r: Math.PI });
    neigung = 0;
    ortOffen = true;
    return { ok: true };
  }
  function blickAuf(x, y, z) {
    const dx = x - meinOrt.x;
    const dz = z - meinOrt.z;
    meinOrt.r = Math.atan2(dx, dz);
    neigung = Math.max(NEIGUNG_MIN, Math.min(NEIGUNG_MAX, Math.atan2(y - AUGE, Math.max(0.3, Math.hypot(dx, dz)))));
    ortOffen = true;
  }

  // ── Schlittschuhlaufen auf der Eisfläche der Eisbar (Runde 60, ../eishockey.js) ──
  // Auf dem Eis hat die eigene Figur Schwung: Lauftasten schieben an, ohne Taste gleitet man aus; an Bande und Tor ist
  // der Schwung in der Richtung weg (ein wenig prallt man zurück). Neben dem Eis steht man sofort.
  const eisV = { x: 0, z: 0 };
  /** (vx, vz): gewünschte Richtung, l: ihre Länge. → true, wenn das Eis die Bewegung übernommen hat. */
  function eisLauf(dt, vx, vz, l) {
    if (meineEbene !== EBENE.saal || !aufEis(meinOrt.x, meinOrt.z) || reitetTier() || dt <= 0) {
      eisV.x = 0;
      eisV.z = 0;
      return false;
    }
    eisGleite(eisV, l > 0 ? vx / l : 0, l > 0 ? vz / l : 0, tasten.has("sprint") && !pausiert, dt);
    if (eisV.x === 0 && eisV.z === 0) return true;
    const sx = meinOrt.x + eisV.x * dt;
    const sz = meinOrt.z + eisV.z * dt;
    const [nx, nz] = kollision(sx, sz);
    if (Math.abs(nx - sx) > 1e-4) eisV.x *= -SCHLITTSCHUH.bande;
    if (Math.abs(nz - sz) > 1e-4) eisV.z *= -SCHLITTSCHUH.bande;
    if (auto && Math.hypot(nx - meinOrt.x, nz - meinOrt.z) < 0.004) {
      auto.stau += dt;
      if (auto.stau > 0.5) festgelaufen(); // festgelaufen: Ziel aufgeben (ein Weg aus der Karte sucht neu)
    }
    meinOrt.x = nx;
    meinOrt.z = nz;
    ortOffen = true;
    return true;
  }

  function bewege(dt) {
    const f = figuren.get(ich);
    if (!f) return;
    // Verstecken im Dunkeln: neue Runde — an den eigenen Platz an der Tafel (Sucher davor, Blick zur Wand)
    if (versteckZiel) {
      const pl = versteckZiel;
      versteckZiel = null;
      auto = null;
      rutsch = null;
      if (fernrohr) teleskopAus();
      meineEbene = EBENE.saal;
      Object.assign(meinOrt, { x: pl.x, z: pl.z, r: pl.r });
      neigung = 0;
      ortOffen = true;
    }
    // Razzia (einsatz.js): Am Ende der Zwischensequenz — die Polizisten stehen vor der Tür — einmal je Razzia alles
    // beenden, was man gerade tut, und direkt an den eigenen Platz vor der Tanzfläche gestellt werden, zum Eingang
    // gewandt (Nutzer, Runde 36: beim Hinlaufen blieb man draußen am roten Band hängen). Gefesselt bleibt gefesselt.
    const rSek = einsatz.razziaSek(zeitJetzt);
    // (wer umgekippt daliegt, bleibt liegen — die Krankenschwestern kommen zu ihm. Und er bleibt auch nach der Spritze,
    // wo er gestürzt ist: Er steht dort auf, statt mitten im Abschnitt „haende“ zu den anderen vor die Tanzfläche
    // gestellt zu werden — Nutzer 30.11.2026: „die Person, die hochgeholt wird, nicht auch zum Eingang teleportieren“.)
    const istPatient = liegtJetzt === ich || (einsatz.art === "sanitaeter" && einsatz.patientId === ich);
    const platzieren = !istPatient && !pruefZuschauer && ((razziaJetzt === "anfahrt" && rSek >= RAZZIA_T.anfahrt[1] - 0.8) || razziaJetzt === "sammeln" || razziaJetzt === "sturm" || razziaJetzt === "haende");
    if (platzieren && razziaGelenkt !== einsatz.razziaNr) {
      razziaGelenkt = einsatz.razziaNr;
      if (sitzVon.has(ich)) opts.onAufstehen?.();
      if (stangeVon.has(ich) || kaefigVon.has(ich)) opts.onStange?.(false);
      if (hockeyVon.has(ich)) opts.onHockey?.({ art: "ab" });
      if (armVon.has(ich)) opts.onArm?.({ art: "ab" });
      if (bettVon.has(ich) && !fesselVon.has(ich)) opts.onBett?.(false);
      if (kreuzVon.has(ich)) opts.onKreuz?.(false);
      if (kreis?.leute.includes(ich)) opts.onKreis?.("raus");
      if (folgtVon.has(ich)) opts.onFolgen?.(null);
      const ids = [...figuren.keys()].sort((a, b) => a - b);
      razziaZiel = razziaPlatz(Math.max(0, ids.indexOf(ich)));
      // Feuerwehr und Schwestern: Blick zum Feuer bzw. zu der Person am Boden (bei der Razzia zum Eingang)
      const ez = einsatz.art !== "polizei" ? einsatz.ziel : null;
      if (ez) razziaZiel = { ...razziaZiel, r: Math.atan2(ez.x - razziaZiel.x, ez.z - razziaZiel.z) };
      rutsch = null;
      auto = null;
      if (!fesselVon.has(ich)) {
        meineEbene = EBENE.saal;
        Object.assign(meinOrt, { x: razziaZiel.x, z: razziaZiel.z, r: razziaZiel.r });
        ortOffen = true;
      }
    }
    // Bulle (Runde 37, seit Runde 38 in alle Richtungen): oben bleibt man sitzen; mit A/D (←/→) und W/S verlagert man
    // sein Gewicht gegen die Stöße, Leertaste: absteigen. Liegt der Schwerpunkt außerhalb des Kreises, fliegt man in
    // diese Richtung ab (der Server misst die Zeit und stellt einen auf die Matte).
    if (reiter && reiter.id === ich) {
      auto = null;
      rutsch = null;
      f.geht = 0;
      meinOrt.x = BULLE.x;
      meinOrt.z = BULLE.z;
      if (!bulleAbGeschickt) {
        const sek = (Date.now() + partyVersatz - reiter.ab) / 1000;
        const lage = bulleLage(sek, reiter.seed);
        // (die Pfeiltasten heißen in der Szene „drehen“ — auf dem Bullen verlagern sie wie A/D das Gewicht)
        const eingabe = pausiert
          ? { x: 0, y: 0 }
          : { x: (tasten.has("rechts") || tasten.has("drehRechts") ? 1 : 0) - (tasten.has("links") || tasten.has("drehLinks") ? 1 : 0), y: (tasten.has("vor") ? 1 : 0) - (tasten.has("zurueck") ? 1 : 0) };
        bulleG = gleichgewicht(bulleG, lage, eingabe, dt);
        const wirft = abgeworfen(bulleG);
        if (wirft || (sprungTaste && !pausiert)) {
          bulleAbGeschickt = true;
          // in die Richtung, in die man kippt (vom Bullen aus, mit seiner Drehung); wer gerade sitzt und absteigt: rechts
          const g = wirft || Math.hypot(bulleG.x, bulleG.y) > 0.25 ? bulleG : { x: 1, y: 0 };
          opts.onBulle?.({ an: false, r: Math.round(abwurfRichtung(g, lage) * 100) / 100 });
        }
        if (performance.now() - bulleHudAb > 60) {
          bulleHudAb = performance.now();
          bulleHudAn = true;
          const l = Math.max(1, Math.hypot(bulleG.x, bulleG.y));
          opts.onBulleStand?.({ g: { x: bulleG.x / l, y: bulleG.y / l }, sek, rasend: lage.rasend > 0 });
        }
      }
      return;
    }
    if (bulleHudAn) {
      bulleHudAn = false;
      opts.onBulleStand?.(null);
    }
    // Rutsche (Runde 37): unterwegs bewegt man sich nicht; am Ende steht man im Pool (der Server setzt einen auch dort hin)
    if (rutschVon.has(ich)) {
      auto = null;
      rutsch = null;
      f.geht = 0;
      if ((Date.now() + partyVersatz - rutschVon.get(ich)) / 1000 >= rutscheDauer()) {
        rutschVon.delete(ich);
        meineEbene = EBENE.saal;
        Object.assign(meinOrt, { x: RUTSCHE.landung.x, z: RUTSCHE.landung.z, r: 0 });
        f.x = meinOrt.x;
        f.z = meinOrt.z;
        ortOffen = true;
      }
      return;
    }
    // Riesenrad, Aufzug, Schießbude (Runde 59): unterwegs bzw. an der Theke bewegt man sich nicht; am Ende steht man, wo
    // der Server einen auch hinstellt (vor der Tür der Ziel-Etage, am Tor des Riesenrads)
    {
      const jetzt = Date.now() + partyVersatz;
      const rd = radVon.get(ich);
      if (rd && jetzt >= rd.bis) {
        radVon.delete(ich);
        meineEbene = EBENE.saal;
        Object.assign(meinOrt, { x: RAD_FAHRT.aus.x + rd.platz * 0.9, z: RAD_FAHRT.aus.z, r: 0 }); // (Runde 60: Blick zum Club, das Rad im Rücken)
        f.x = meinOrt.x;
        f.z = meinOrt.z;
        ortOffen = true;
      }
      // Geisterbahn (Runde 71): nach der Fahrt am Ausstieg neben dem Bahnsteig (wie der Server, Blick zum Platz)
      const gb = geisterVon.get(ich);
      if (gb && jetzt >= gb.bis) {
        geisterVon.delete(ich);
        geisterKlang.ende();
        meineEbene = EBENE.saal;
        Object.assign(meinOrt, { x: GEISTER.aus.x + gb.platz * 0.9, z: GEISTER.aus.z, r: 0 });
        f.x = meinOrt.x;
        f.z = meinOrt.z;
        neigung = 0;
        ortOffen = true;
      }
      // Aufzug (Runde 60): Abfahrt — die Tür ist zu. Wer mitfährt, steht ab jetzt an derselben Stelle der Kabine der
      // Ziel-Etage (derselbe Raum, der Blick dreht mit dem Halt: im Bild ändert sich nichts). Die anderen Mitfahrenden
      // werden im selben Bild umgesetzt (ihre eigene Meldung käme ein paar Bilder später). Wer drin steht, aber nicht
      // mitfährt (die neunte Person), steht vor der Tür.
      {
        const af = aufzugZ.fahrt;
        if (af && Array.isArray(af.leute) && jetzt >= af.los && aufzugGetauscht !== af.los) {
          aufzugGetauscht = af.los;
          for (const g of figuren.values()) {
            if (g.id === ich || !af.leute.includes(g.id) || (g.ebene || 0) !== af.von || !Number.isFinite(g.x)) continue;
            const o = aufzugR.umsetzen(af.von, af.nach, { x: g.x, z: g.z, r: g.r });
            g.x = o.x;
            g.z = o.z;
            g.r = o.r;
            g.ebene = af.nach;
            if (g.ziel) g.ziel = aufzugR.umsetzen(af.von, af.nach, g.ziel);
          }
          if (meineEbene === af.von && aufzugR.inKabine(af.von, meinOrt.x, meinOrt.z)) {
            if (af.leute.includes(ich)) {
              Object.assign(meinOrt, aufzugR.umsetzen(af.von, af.nach, meinOrt));
              meineEbene = af.nach;
            } else Object.assign(meinOrt, aufzugR.vorTuer(af.von, 0.7));
            f.x = meinOrt.x;
            f.z = meinOrt.z;
            f.r = meinOrt.r;
            auto = null;
            ortOffen = true;
          }
        }
        if (af && Array.isArray(af.leute) && af.leute.includes(ich) && jetzt >= af.an && aufzugDa !== af.an) {
          aufzugDa = af.an;
          opts.onAufzugDa?.(af.nach);
        }
      }
      if (radVon.has(ich) || schiessIch || geisterVon.has(ich)) {
        auto = null;
        rutsch = null;
        f.geht = 0;
        if (schiessIch) {
          meinOrt.x = SCHIESSBUDE.stand.x;
          meinOrt.z = SCHIESSBUDE.stand.z;
          f.x = meinOrt.x;
          f.z = meinOrt.z;
          schiessSchritt();
        }
        return;
      }
    }
    // auf dem Sofa: man bleibt am Platz (umschauen geht weiter); eine Lauftaste heißt „aufstehen“
    const platz = sitzVon.get(ich);
    if (platz !== undefined) {
      const s = SITZE[platz];
      auto = null;
      rutsch = null;
      meinOrt.x = s.x;
      meinOrt.z = s.z;
      f.geht = 0;
      f.x = s.x;
      f.z = s.z;
      f.r = winkelLerp(f.r, s.r, Math.min(1, dt * 10));
      const will = !pausiert && (tasten.has("vor") || tasten.has("zurueck") || tasten.has("links") || tasten.has("rechts"));
      if (will && performance.now() - aufstehAb > 700) {
        aufstehAb = performance.now();
        opts.onAufstehen?.();
      }
      return;
    }
    // am Andreaskreuz: stehen bleiben (umsehen geht), eine Lauftaste macht los
    if (kreuzVon.has(ich)) {
      auto = null;
      rutsch = null;
      meinOrt.x = KREUZ.x;
      meinOrt.z = KREUZ.z;
      f.geht = 0;
      f.x = KREUZ.x;
      f.z = KREUZ.z;
      const will = !pausiert && (tasten.has("vor") || tasten.has("zurueck") || tasten.has("links") || tasten.has("rechts"));
      if (will && performance.now() - aufstehAb > 700) {
        aufstehAb = performance.now();
        opts.onKreuz?.(false);
      }
      return;
    }
    // Tornado und Ufo: gepackt läuft man nicht selbst — die Bahn setzt die Figur weiter unten (meinOrt folgt ihr dort)
    if (gepacktIch()) {
      auto = null;
      rutsch = null;
      f.geht = 0;
      return;
    }
    // auf dem Bett im roten Zimmer: genauso — liegen bleiben, eine Lauftaste heißt „aufstehen“ (gefesselt sagt der
    // Server Nein; losrütteln geht mit der Leertaste)
    if (bettVon.has(ich)) {
      auto = null;
      rutsch = null;
      meinOrt.x = BETT.x;
      meinOrt.z = BETT.z;
      f.geht = 0;
      f.x = BETT.x;
      f.z = BETT.z;
      const will = !pausiert && (tasten.has("vor") || tasten.has("zurueck") || tasten.has("links") || tasten.has("rechts"));
      if (will && performance.now() - aufstehAb > 700) {
        aufstehAb = performance.now();
        opts.onBett?.(false);
      }
      return;
    }
    // am Blackjack-Tisch (Runde 60): auf dem Hocker bleiben (umsehen geht), eine Lauftaste heißt „aufstehen“
    const bjIch = casino3d.bjSitz(ich);
    if (bjIch && meineEbene === EBENE.empore) {
      auto = null;
      rutsch = null;
      if (!bjSass) meinOrt.r = bjIch.r; // (beim Hinsetzen einmal zum Tisch drehen)
      bjSass = true;
      meinOrt.x = bjIch.x;
      meinOrt.z = bjIch.z;
      f.geht = 0;
      f.x = bjIch.x;
      f.z = bjIch.z;
      f.r = meinOrt.r;
      const will = !pausiert && (tasten.has("vor") || tasten.has("zurueck") || tasten.has("links") || tasten.has("rechts"));
      if (will && performance.now() - aufstehAb > 700) {
        aufstehAb = performance.now();
        opts.onBjAuf?.();
      }
      return;
    }
    bjSass = false;
    // am Boden sitzen oder liegen (Runde 49): am Platz bleiben (umsehen geht), eine Lauftaste heißt „aufstehen“
    if (haltungVon.has(ich)) {
      auto = null;
      rutsch = null;
      f.geht = 0;
      const will = !pausiert && (tasten.has("vor") || tasten.has("zurueck") || tasten.has("links") || tasten.has("rechts"));
      if (will && performance.now() - aufstehAb > 700) {
        aufstehAb = performance.now();
        opts.onHaltung?.(null);
      }
      return;
    }
    // Stange, Tanzkreis, Polonaise: der eigene Browser führt die Figur; eine Lauftaste löst sich daraus
    const willWeg = !pausiert && (tasten.has("vor") || tasten.has("zurueck") || tasten.has("links") || tasten.has("rechts"));
    const melde = (fn) => {
      if (!willWeg || performance.now() - loseAb < 700) return;
      loseAb = performance.now();
      fn();
    };
    /** Auf einen Punkt zulaufen (höchstens so schnell); true, solange man noch unterwegs ist. */
    const hin = (x, z, tempo) => {
      const dx = x - meinOrt.x;
      const dz = z - meinOrt.z;
      const d = Math.hypot(dx, dz);
      const schritt = Math.min(d, tempo * dt);
      if (d > 0.01) {
        const [nx, nz] = flugGrenze(meinOrt.x + (dx / d) * schritt, meinOrt.z + (dz / d) * schritt);
        const kam = Math.hypot(nx - meinOrt.x, nz - meinOrt.z);
        meinOrt.x = nx;
        meinOrt.z = nz;
        ortOffen = true;
        // am Rand der schwebenden Fläche geht es nicht weiter: stehen bleiben statt auf der Stelle zu laufen
        if (kam < schritt * 0.2) {
          f.x = nx;
          f.z = nz;
          return false;
        }
      }
      f.x = meinOrt.x;
      f.z = meinOrt.z;
      return d > 0.12;
    };
    const sendeOrt = () => {
      const uhr = performance.now();
      if (!ortOffen || uhr - ortGesendet <= 100) return;
      ortGesendet = uhr;
      ortOffen = false;
      opts.onOrt?.({ x: Math.round(meinOrt.x * 100) / 100, z: Math.round(meinOrt.z * 100) / 100, r: Math.round(meinOrt.r * 100) / 100, n: Math.round(neigung * 100) / 100, e: meineEbene });
    };
    // Spaßraum (Runde 38): an der Wurflinie, vor dem Greifautomaten, am Kicker steht man fest. Darts und Kicker: eine
    // Lauftaste geht weg. Am Greifautomaten fahren WASD den Kran (weg geht es über den Knopf oben — oder nach dem Greifen).
    if (dartsIch !== null || geraetVon.has(ich)) {
      auto = null;
      rutsch = null;
      f.geht = 0;
      f.x = meinOrt.x;
      f.z = meinOrt.z;
      f.r = meinOrt.r;
      const g = geraetVon.get(ich);
      if (g?.art === "flipper") {
        // A/D (←/→) und die Maustasten schlagen die Klappen, die Leertaste zieht den Abzug; W/S geht weg
        flipperLauf(dt);
        if (!pausiert && (tasten.has("vor") || tasten.has("zurueck")) && performance.now() - loseAb > 700) {
          loseAb = performance.now();
          opts.onFlipper?.({ art: "ab" });
        }
        return;
      }
      if (g?.art === "lukas") {
        // Hau den Lukas: Leertaste, Klick oder E schlägt (geraetAktion); W/S legt den Hammer weg
        if (!pausiert && (tasten.has("vor") || tasten.has("zurueck")) && performance.now() - loseAb > 700) {
          loseAb = performance.now();
          opts.onLukas?.({ art: "ab" });
        }
        return;
      }
      if (g?.art === "greifer") {
        if (!pausiert) {
          const vx = (tasten.has("rechts") || tasten.has("drehRechts") ? 1 : 0) - (tasten.has("links") || tasten.has("drehLinks") ? 1 : 0);
          const vz = (tasten.has("zurueck") ? 1 : 0) - (tasten.has("vor") ? 1 : 0);
          if (vx || vz) kranZug(vx * 0.45 * dt, vz * 0.45 * dt);
        }
        kranSenden();
        return;
      }
      if (g?.art === "billard") {
        // Billard im Anbau (Runde 59): A/D (←/→) und die Maus zielen (Umschalt: fein), Maus oder Leertaste gehalten lädt
        // die Kraft, loslassen stößt; man steht dabei hinter der Weißen. W/S geht weg.
        const links = tasten.has("links") || tasten.has("drehLinks") ? 1 : 0;
        const rechts = tasten.has("rechts") || tasten.has("drehRechts") ? 1 : 0;
        const b = saal.anbau.billard.lauf(dt, { ich, platz: g.platz, drehen: pausiert ? 0 : (rechts - links) * (tasten.has("sprint") ? 0.22 : 0.9), halten: !pausiert && (mausL || sprungTaste), jetzt: Date.now() + partyVersatz });
        if (b.ort) {
          Object.assign(meinOrt, b.ort);
          f.x = b.ort.x;
          f.z = b.ort.z;
          f.r = b.ort.r;
        }
        if (b.ziel) opts.onBillard?.({ art: "ziel", dx: b.ziel[0], dy: b.ziel[1] });
        if (b.stoss) opts.onBillard?.({ art: "stoss", ...b.stoss });
        if (performance.now() - billardHudAb > 110) {
          billardHudAb = performance.now();
          opts.onBillardHud?.(saal.anbau.billard.kraft, saal.anbau.billard.meinZug());
        }
        if (!pausiert && (tasten.has("vor") || tasten.has("zurueck")) && performance.now() - loseAb > 700) {
          loseAb = performance.now();
          opts.onBillard?.({ art: "ab" });
        }
        return;
      }
      kickerSenden();
      melde(() => {
        if (dartsIch !== null) dartsAus();
        else if (g?.art === "kicker") opts.onKicker?.({ art: "ab" });
      });
      return;
    }
    if (hockeyVon.has(ich)) {
      // am Airhockey-Tisch: man steht am Platz, die Maus führt den Schläger; eine Lauftaste geht weg
      auto = null;
      rutsch = null;
      f.geht = 0;
      f.x = meinOrt.x;
      f.z = meinOrt.z;
      f.r = meinOrt.r;
      hockeySenden();
      melde(() => opts.onHockey?.({ art: "ab" }));
      return;
    }
    if (kaefigVon.has(ich)) {
      // im Gogo-Käfig: man tanzt am Platz; eine Lauftaste steigt aus
      auto = null;
      rutsch = null;
      const kf = KAEFIGE[kaefigVon.get(ich)];
      meinOrt.x = kf.x;
      meinOrt.z = kf.z;
      f.x = kf.x;
      f.z = kf.z;
      f.r = meinOrt.r;
      f.geht = 0;
      // (in der Luft steigt niemand aus: erst wenn der Käfig wieder steht)
      if (!kaefigZu()) melde(() => opts.onStange?.(false));
      return;
    }
    if (armVon.has(ich)) {
      // am Stehtisch beim Armdrücken: man steht am Platz; eine Lauftaste geht weg
      auto = null;
      rutsch = null;
      f.geht = 0;
      f.x = meinOrt.x;
      f.z = meinOrt.z;
      f.r = meinOrt.r;
      melde(() => opts.onArm?.({ art: "ab" }));
      return;
    }
    if (stangeVon.has(ich)) {
      // an der Stange: die Bildschleife dreht die Figur um sie herum
      auto = null;
      rutsch = null;
      meinOrt.x = stangeX(stangeVon.get(ich));
      meinOrt.z = STANGE.z;
      f.geht = 0;
      melde(() => opts.onStange?.(false));
      return;
    }
    const meinPlatz = kreisPlatz(kreis, ich, Date.now() + partyVersatz);
    if (meinPlatz) {
      auto = null;
      rutsch = null;
      f.geht = hin(meinPlatz.x, meinPlatz.z, LAUF * 1.4) ? 1 : 0;
      // am Ring schaut man zur Mitte; wer in der Mitte tanzt, dreht sich frei mit der Maus
      if (!meinPlatz.mitte) meinOrt.r = winkelLerp(meinOrt.r, meinPlatz.r, Math.min(1, dt * 6));
      f.r = meinOrt.r;
      ortOffen = true;
      sendeOrt();
      melde(() => opts.onKreis?.("raus"));
      return;
    }
    const vorne = figuren.get(folgtVon.get(ich));
    if (vorne) {
      // Polonaise: einen Schritt hinter dem Vordermann, Blick auf dessen Rücken
      auto = null;
      rutsch = null;
      const zx = vorne.x - Math.sin(vorne.r) * 1.25;
      const zz = vorne.z - Math.cos(vorne.r) * 1.25;
      const weit = Math.hypot(zx - meinOrt.x, zz - meinOrt.z);
      const [nx, nz] = kollision(meinOrt.x + ((zx - meinOrt.x) / Math.max(0.001, weit)) * Math.min(weit, Math.min(LAUF * RENNEN * 1.25, weit * 5) * dt), meinOrt.z + ((zz - meinOrt.z) / Math.max(0.001, weit)) * Math.min(weit, Math.min(LAUF * RENNEN * 1.25, weit * 5) * dt));
      f.geht = Math.hypot(nx - meinOrt.x, nz - meinOrt.z) > 0.3 * dt ? 1 : 0;
      meinOrt.x = nx;
      meinOrt.z = nz;
      meinOrt.r = winkelLerp(meinOrt.r, Math.atan2(vorne.x - nx, vorne.z - nz), Math.min(1, dt * 8));
      f.x = nx;
      f.z = nz;
      f.r = meinOrt.r;
      ortOffen = true;
      sendeOrt();
      melde(() => opts.onFolgen?.(null));
      return;
    }
    // man übergibt sich: stehen bleiben, bis es vorbei ist (Nutzer 24.11.2026)
    if (kotztGerade(ich, Date.now() + partyVersatz)) {
      auto = null;
      rutsch = null;
      f.geht = 0;
      f.x = meinOrt.x;
      f.z = meinOrt.z;
      f.r = meinOrt.r;
      sendeOrt();
      return;
    }
    // Security holt einen: nichts mehr tun können; beim Wurf steht man schon dort, wo man landet (am Ende der Straße)
    const sec = einsatz.securityStand(zeitJetzt);
    if (sec && sec.an === ich) {
      auto = null;
      rutsch = null;
      f.geht = 0;
      if (sec.sek >= SECURITY_T.wurf[0] && securityWurf !== sec.ab) {
        securityWurf = sec.ab;
        meineEbene = EBENE.saal;
        meinOrt.x = RAUSWURF_ZIEL.x;
        meinOrt.z = RAUSWURF_ZIEL.z;
        meinOrt.r = Math.PI / 2;
        ortOffen = true;
      }
      f.x = meinOrt.x;
      f.z = meinOrt.z;
      sendeOrt();
      return;
    }
    // ausgerutscht: man schlittert ein Stück weiter, ohne lenken zu können
    if (rutsch) {
      rutsch.t -= dt;
      const tempo = LAUF * 2.1 * Math.max(0, rutsch.t / RUTSCH_S);
      const [nx, nz] = kollision(meinOrt.x + rutsch.vx * tempo * dt, meinOrt.z + rutsch.vz * tempo * dt);
      meinOrt.x = nx;
      meinOrt.z = nz;
      ortOffen = true;
      auto = null;
      f.geht = 0;
      f.x = nx;
      f.z = nz;
      f.r = meinOrt.r;
      if (rutsch.t <= 0) rutsch = null;
      return;
    }
    // hingefallen: liegen bleiben, bis man wieder steht
    const meinFall = faellt.get(ich);
    if (meinFall && zeitJetzt - meinFall.ab < meinFall.dauer) {
      auto = null;
      f.geht = 0;
      f.x = meinOrt.x;
      f.z = meinOrt.z;
      sendeOrt();
      return;
    }
    // Razzia: in der Zwischensequenz steht man still; danach am eigenen Platz vor der Tanzfläche stehen bleiben, zum
    // Eingang gewandt (hin läuft man von selbst — Tasten zählen nicht)
    const razziaFest = razziaJetzt === "anfahrt" || razziaJetzt === "sammeln" || razziaJetzt === "sturm" || razziaJetzt === "haende";
    if (razziaJetzt === "anfahrt" && razziaGelenkt !== einsatz.razziaNr) {
      auto = null;
      f.geht = 0;
      f.x = meinOrt.x;
      f.z = meinOrt.z;
      sendeOrt();
      return;
    }
    if (razziaFest && razziaZiel && razziaGelenkt === einsatz.razziaNr) {
      // auf dem Platz bleiben — auch wenn eine späte Meldung (Aufstehen vom Sofa …) einen woandershin stellen wollte
      auto = null;
      if (!fesselVon.has(ich) && Math.hypot(meinOrt.x - razziaZiel.x, meinOrt.z - razziaZiel.z) > 0.3) {
        meineEbene = EBENE.saal;
        meinOrt.x = razziaZiel.x;
        meinOrt.z = razziaZiel.z;
      }
      // (nur bei der Razzia wird der Blick festgehalten — bei Feuerwehr und Schwestern darf man sich umsehen)
      if (einsatz.art === "polizei") meinOrt.r = winkelLerp(meinOrt.r, razziaZiel.r, Math.min(1, dt * 6));
      f.geht = 0;
      f.x = meinOrt.x;
      f.z = meinOrt.z;
      f.r = meinOrt.r;
      ortOffen = true;
      sendeOrt();
      return;
    }
    let vx = 0;
    let vz = 0;
    if (!pausiert && !razziaFest) {
      const vor = (tasten.has("vor") ? 1 : 0) - (tasten.has("zurueck") ? 1 : 0);
      const seit = (tasten.has("rechts") ? 1 : 0) - (tasten.has("links") ? 1 : 0);
      const dreh = (tasten.has("drehLinks") ? 1 : 0) - (tasten.has("drehRechts") ? 1 : 0);
      if (dreh) {
        meinOrt.r += dreh * dt * 2.4;
        ortOffen = true;
      }
      if (vor || seit) {
        auto = null;
        const s = Math.sin(meinOrt.r);
        const c = Math.cos(meinOrt.r);
        // vorwärts = Blickrichtung (sin r, cos r); rechts davon = (−cos r, sin r)
        vx = s * vor - c * seit;
        vz = c * vor + s * seit;
      }
    }
    let blickBleibt = vx !== 0 || vz !== 0;
    if (auto && !blickBleibt) {
      const p = auto.punkte[0];
      const dx = p.x - meinOrt.x;
      const dz = p.y - meinOrt.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.12) {
        auto.punkte.shift();
        if (!auto.punkte.length) {
          const danach = auto.danach;
          auto = null;
          danach?.();
        }
      } else {
        vx = dx / d;
        vz = dz / d;
        meinOrt.r = winkelLerp(meinOrt.r, Math.atan2(vx, vz), 1 - Math.exp(-dt * 10));
      }
      blickBleibt = false;
    }
    // betrunken: die Beine laufen nicht mehr ganz dorthin, wohin man will
    const suff = Math.min(6, rauschJetzt(rauschVon.get(ich), Date.now() + partyVersatz));
    if (suff > 0.3 && (vx !== 0 || vz !== 0)) {
      const t = performance.now() / 1000;
      const w = (Math.sin(t * 1.3) * 0.085 + Math.sin(t * 2.9 + 1) * 0.04) * suff;
      const cw = Math.cos(w);
      const sw = Math.sin(w);
      [vx, vz] = [vx * cw - vz * sw, vx * sw + vz * cw];
    }
    // umgekippt (Krankenwagen): man liegt und kommt nicht vom Fleck, bis die Spritze wirkt
    // (ebenso im Sturz von der VIP-Empore, bis man unten liegt)
    // (beim Verstecken: der Sucher steht fest an der Tafel, solange sich die anderen verstecken)
    if (liegtJetzt === ich || zeitJetzt < sturzIchBis || versteck.blind()) {
      vx = 0;
      vz = 0;
    }
    // im Schwimmtier: man treibt mit einer langsamen Strömung (aus der Zeit, für jedes Tier anders) und paddelt mit den
    // Lauftasten; gegen Möbel und Wände stößt das Tier wie zu Fuß (Füße auf Bodenhöhe)
    if (reitetTier()) {
      const nr = tierVon.get(ich);
      const lp = Math.hypot(vx, vz);
      const px = lp > 0 ? (vx / lp) * TIER.paddeln : 0;
      const pz = lp > 0 ? (vz / lp) * TIER.paddeln : 0;
      const sx = Math.sin(zeitJetzt * 0.23 + nr * 1.7) * TIER.treiben;
      const sz = Math.cos(zeitJetzt * 0.19 + nr * 2.3) * TIER.treiben;
      const [nx, nz] = kollision(meinOrt.x + (px + sx) * dt, meinOrt.z + (pz + sz) * dt, 0);
      meinOrt.x = nx;
      meinOrt.z = nz;
      ortOffen = true;
      vx = 0;
      vz = 0;
    }
    const l = Math.hypot(vx, vz);
    if (eisLauf(dt, vx, vz, l)) {
      // (Runde 60) auf der Eisfläche: Schlittschuhe — die Bewegung macht eisLauf
    } else if (l > 0) {
      // wer tanzt, zieht langsamer durch den Saal (der Tanz läuft dabei weiter)
      // (im Becken schwimmt man: gut halb so schnell)
      // nach dem Hausdrink: man rollt — und zwar sehr schnell (Nutzer 27.11.2026: „extrem schnell“)
      const rollt = (rolltBis.get(ich) || 0) > zeitJetzt && !figuren.get(ich)?.imPool;
      const tempo = rollt ? LAUF * ROLL_TEMPO : LAUF * ((tasten.has("sprint") && !pausiert) || auto?.rennen ? RENNEN : 1) * (tanzVon.has(ich) ? TANZ_LAUF : 1) * (figuren.get(ich)?.imPool ? 0.55 : 1) * (figuren.get(ich)?.imBad ? BAELLEBAD.lauf : 1) * (flutPegelJetzt > FLUT.watenAb && meineEbene === EBENE.saal && zoneBei(meinOrt.x, meinOrt.z) === "saal" ? FLUT.waten : 1);
      const [nx, nz] = kollision(meinOrt.x + (vx / l) * tempo * dt, meinOrt.z + (vz / l) * tempo * dt);
      const bewegt = Math.hypot(nx - meinOrt.x, nz - meinOrt.z);
      if (auto && bewegt < tempo * dt * 0.25) {
        auto.stau += dt;
        if (auto.stau > 0.5) festgelaufen(); // festgelaufen: Ziel aufgeben (ein Weg aus der Karte sucht neu)
      }
      meinOrt.x = nx;
      meinOrt.z = nz;
      ortOffen = true;
      // Geheimnis (../absturz.js): auf der VIP-Empore gegen das lose Stück Geländer drücken — es wackelt, und nach einer
      // Weile fragt der Browser den Server, ob es nachgibt (hält ein Einsatz noch Pause, hält es; dann alle 3 s wieder)
      if (meineEbene === EBENE.empore && drueckLose(nx, nz, vx / l, vz / l)) {
        loseDruck += dt;
        loseZuletzt = zeitJetzt;
        if (loseDruck >= ABSTURZ.druck && performance.now() > loseGemeldet) {
          loseGemeldet = performance.now() + 3000;
          opts.onAbsturz?.();
        }
      }
      // in eine Pfütze getreten: ausrutschen (in Laufrichtung weiter)
      if (performance.now() > rutschAb && pfuetzen.trifft(nx, nz, Date.now() + partyVersatz)) {
        rutsch = { t: RUTSCH_S, vx: vx / l, vz: vz / l };
        rutschAb = performance.now() + RUTSCH_PAUSE_MS;
        opts.onRutsch?.();
        // … und dabei richtig hinfallen: nach hinten, auf den Rücken (alle sehen es — der Server reicht es weiter)
        umfallen(ich, meinOrt.r, true, 2.4);
        opts.onFaellt?.(meinOrt.r);
      }
    } else if (sprungVon.has(ich) || (f.bettH || 0) > 0.01) {
      // ohne Lauftaste im Sprung oder auf einem Möbel: Landen und Hinunterschieben gelten auch im Stand (sonst bliebe,
      // wer über einer Sitzgruppe die Taste loslässt, neben dem Tisch in ihr stehen)
      const [nx, nz] = kollision(meinOrt.x, meinOrt.z);
      if (Math.hypot(nx - meinOrt.x, nz - meinOrt.z) > 1e-4) {
        meinOrt.x = nx;
        meinOrt.z = nz;
        ortOffen = true;
      }
    }
    // Barkeeper-Schicht (Runde 78): hinter dem Tresen bleibt man im Gang zwischen Theke und Regal (../schicht.js)
    if (schichtIch()) {
      const [hx, hz] = inHinterBar(meinOrt.x, meinOrt.z);
      if (hx !== meinOrt.x || hz !== meinOrt.z) {
        meinOrt.x = hx;
        meinOrt.z = hz;
        ortOffen = true;
      }
    }
    f.geht = l > 0 ? 1 : 0;
    f.x = meinOrt.x;
    f.z = meinOrt.z;
    f.r = meinOrt.r;
    const jetzt = performance.now();
    // Auch im Stehen alle zwei Sekunden: Die Meldung darf verloren gehen (volatile) — ging gerade die LETZTE verloren,
    // stünde man bei den anderen sonst dauerhaft falsch (und der Sprachchat rechnete mit dem falschen Abstand).
    if ((ortOffen && jetzt - ortGesendet > 100) || jetzt - ortGesendet > 2000) {
      ortGesendet = jetzt;
      ortOffen = false;
      opts.onOrt?.({ x: Math.round(meinOrt.x * 100) / 100, z: Math.round(meinOrt.z * 100) / 100, r: Math.round(meinOrt.r * 100) / 100, n: Math.round(neigung * 100) / 100, e: meineEbene });
    }
  }

  // ── Fadenkreuz, Klick, Tasten ──
  /** Was man auf Treppe, Empore oder Dach im Fadenkreuz hat (der Strahl ist schon gesetzt). */
  function zielOben(strahlAusMitte) {
    const nah = (t, mehr = 1) => t && (!strahlAusMitte || t.distance < GREIFWEITE + mehr);
    // VIP-Räume auf der linken Fläche: einen Automaten ansehen (ziehen), das Gestell im roten Zimmer (Peitsche, Handschellen)
    if (meineEbene === EBENE.empore) {
      // (seit Runde 59 stehen die Automaten im Casino; dazu Tische, Rad, Rennbahn, Preisschalter, Tresor — E öffnet die
      // Oberfläche des Spiels)
      const au = ray.intersectObjects(casino3d.ziele.automaten, false)[0];
      if (nah(au, 2)) return { automat: au.object.userData.automat };
      // (Runde 60, Nutzer: „das Prompt geht nicht weg, wenn ich woanders hingucken will“ — Ursache: In der Ansicht von
      // hinten steht die Kamera HINTER der Figur. Dreht man sich von einem Ding weg, liegt es zwischen Kamera und Figur,
      // und der Strahl aus der Bildmitte trifft es von hinten — der Hinweis blieb. Deshalb zählt ein Treffer nur, wenn
      // er VOR der Figur liegt (in ihrer Blickrichtung) und nah genug an ihr: gemessen von der Figur, je Ding eigene
      // Weite — nicht „bis 8 m vor der Kamera“.)
      const ct = ray.intersectObjects(casino3d.ziele.tische, false)[0];
      if (ct && (!strahlAusMitte || (Math.hypot(ct.point.x - meinOrt.x, ct.point.z - meinOrt.z) < (ct.object.userData.weit || 2.6) && (ct.point.x - meinOrt.x) * Math.sin(meinOrt.r) + (ct.point.z - meinOrt.z) * Math.cos(meinOrt.r) > 0))) return { casino: ct.object.userData.casino };
      if (nah(ray.intersectObject(saal.oben.ziele.maske, false)[0], 2)) return { maske: true };
      if (nah(ray.intersectObject(saal.oben.ziele.gestell, false)[0], 2)) return { gestell: true };
      // ans Andreaskreuz: nur, wenn dort niemand steht
      if (!kreuzVon.size && nah(ray.intersectObject(saal.oben.ziele.kreuz, false)[0], 2.4)) return { kreuz: true };
      // aufs Bett: nur, wenn es frei ist und man nicht schon darauf liegt
      if (!bettVon.size && nah(ray.intersectObject(saal.oben.ziele.bett, false)[0], 2.4)) return { bett: true };
    }
    if (meineEbene === EBENE.empore && nah(ray.intersectObjects(saal.oben.ziele.konfetti, false)[0])) return { konfetti: true };
    if (meineEbene === EBENE.dach) {
      // im Sitzen (Runde 56): In der Runde dreht E die Flasche in der Mitte — dort gibt es nichts anderes, also ohne
      // genaues Hinsehen; auf der Bank an der Feuerschale geht es an die Dose. (Vorher stand beides im Saal-Zweig von
      // zielImRoh, den man oben nie erreicht — die Flasche ließ sich auf dem Dach gar nicht drehen.)
      if (sitzVon.has(ich)) {
        const meinSitz = SITZE[sitzVon.get(ich)];
        if (!meinSitz || schlaeft(ich, Date.now() + partyVersatz)) return null;
        if (meinSitz.feuer) return !marshVon.has(ich) && nah(ray.intersectObject(saal.oben.ziele.dose, false)[0], 2) ? { marshNehmen: true } : null;
        return meinSitz.dach ? { flasche: true } : null;
      }
      if (nah(ray.intersectObject(saal.oben.ziele.aufzugOben, false)[0])) return { aufzug: aufzugZiel() };
      // die Rutsche hinten auf der Terrasse (Runde 37)
      if (!rutschtIch() && freiIch() && nah(ray.intersectObject(saal.rutsche.ziel, false)[0], 1.5)) return { rutsche: true };
      if (nah(ray.intersectObject(saal.oben.ziele.bar2, false)[0])) return { bar2: true };
      // Runde 55: Dose mit Marshmallows, Teleskop, Raketenrampe; die Plätze der Runde und an der Feuerschale
      if (!marshVon.has(ich) && freiIch() && nah(ray.intersectObject(saal.oben.ziele.dose, false)[0], 1.5)) return { marshNehmen: true };
      if (freiIch() && nah(ray.intersectObject(saal.oben.ziele.teleskop, false)[0], 1.5)) return { teleskop: true };
      if (freiIch() && nah(ray.intersectObject(saal.oben.ziele.rampe, false)[0], 1.5)) return { rakete: true };
      const ds = freiIch() ? ray.intersectObjects(saal.oben.ziele.dachSitze, false)[0] : null;
      if (nah(ds, 1.5) && ![...sitzVon.values()].includes(ds.object.userData.platz)) return { sofa: ds.object.userData.platz };
    }
    // Untergeschoss: die Aufzugtür im Flur und der Bildschirm der Kabine, in der man steht
    if (meineEbene === EBENE.keller) {
      if (nah(ray.intersectObject(saal.keller.ziele.aufzug, false)[0], 1.5)) return { aufzug: aufzugZiel() };
      const kar = ray.intersectObjects(saal.keller.ziele.karaoke, false)[0];
      if (kar && kabineBei(meinOrt.x, meinOrt.z, meineEbene) === kar.object.userData.k) return { karaoke: kar.object.userData.k };
      // die Bar in der Lobby (Runde 55)
      if (saal.keller.ziele.bar3 && nah(ray.intersectObject(saal.keller.ziele.bar3, false)[0])) return { bar3: true };
    }
    // Leute auf derselben Ebene: Gesten zu zweit (nicht mit jemandem, der auf dem Bett liegt — dort gilt F mit Handschellen)
    for (const f of figuren.values()) {
      if (f.id === ich || zweiVon.has(f.id) || bettVon.has(f.id) || bettVon.has(ich) || (f.flug || 0) !== ichHoch()) continue;
      const weit = Math.hypot(meinOrt.x - f.x, meinOrt.z - f.z);
      if (weit > ZWEI_NAH || weit < 0.4) continue;
      if (ray.ray.distanceToPoint(tmpV.set(f.x, 1.4 + (f.hoch || 0), f.z)) < 0.7 || ray.ray.distanceToPoint(tmpV.set(f.x, 2.15 + (f.hoch || 0), f.z)) < 0.6) return { person: f.id };
    }
    return null;
  }
  /** Was unter dem Fadenkreuz (bzw. der Maus) liegt und benutzt werden kann — nur im eigenen Raum (Runde 46). */
  function zielIm(strahlAusMitte) {
    zielTreffer = null;
    // Aufzug (Runde 60): in der Kabine gilt E der Tafel (Etage wählen) bzw. unterwegs dem roten Knopf — egal wohin man schaut
    if (inKabineIch()) {
      const af = aufzugR.standBei(aufzugZ, Date.now() + partyVersatz).fahrt;
      return { aufzug: !af ? "wahl" : aufzugR.fahrtStand(af, Date.now() + partyVersatz)?.phase === "steckt" ? "notruf" : "faehrt" };
    }
    if (schichtIch()) return zielSchicht(strahlAusMitte); // (Runde 82: Mixstation, Gäste, Tresen — statt des Mixfensters)
    const z = zielImRoh(strahlAusMitte);
    return z && imRaum(z) && !wuerfelZielWeg(z) ? z : null;
  }
  // ── Barkeeper-Schicht an der Mixstation (Runde 82) ──
  const mixAuge = new THREE.Vector3();
  // der vordere Tresen (Platte x 15,83–16,88): dorthin schauen und E — die Karte der Schicht (Feierabend)
  const TRESEN_BOX = new THREE.Box3(new THREE.Vector3(15.8, 0, -7.6), new THREE.Vector3(16.9, 1.45, 3.6));
  /** Was hinter der Bar unter dem Fadenkreuz liegt: etwas an der eigenen Station, ein Gast mit Bestellung, der Tresen. */
  function zielSchicht(strahlAusMitte) {
    if (strahlAusMitte) ndc.set(0, 0);
    ray.setFromCamera(ndc, camera);
    const slot = schicht3d.slotVon(ich);
    mixAuge.set(meinOrt.x, meinBoden + AUGE, meinOrt.z);
    const m = slot === null ? null : mixstation.ziel(ray.ray, slot, mixAuge);
    if (m) return { mix: m.key, art: m.art, id: m.id, text: m.text, halten: m.halten };
    const s = servierZiel();
    if (s !== null) return { servieren: s };
    if (ray.ray.intersectBox(TRESEN_BOX, tmpV) && tmpV.distanceTo(ray.ray.origin) < 4.5) return { bar: true };
    return null;
  }
  /** Bestellung, deren Gast unter dem Strahl ist (Stammgast auf dem Hocker oder jemand aus dem Saal). → nr oder null */
  function servierZiel() {
    const jetzt = Date.now() + partyVersatz;
    let beste = null;
    let besteW = Infinity;
    for (const b of schichtStand?.bestellungen || []) {
      let o = null;
      if (b.gast !== null && b.gast !== undefined) {
        if (jetzt < b.ab) continue; // (setzt sich noch)
        o = schicht3d.ortVon(b.gast);
      } else {
        const f = figuren.get(b.von);
        if (f) o = { x: f.x, y: FUSS + (f.hoch || 0), z: f.z };
      }
      if (!o || Math.hypot(o.x - meinOrt.x, o.z - meinOrt.z) > 4.5) continue;
      const w = Math.min(ray.ray.distanceToPoint(tmpV.set(o.x, o.y + 0.85, o.z)) / 0.7, ray.ray.distanceToPoint(tmpV.set(o.x, o.y + 1.6, o.z)) / 0.6);
      if (w < 1 && w < besteW) {
        beste = b.nr;
        besteW = w;
      }
    }
    return beste;
  }
  /** Kurz etwas tun, das andere an den Händen sehen (ein Stück nehmen). */
  function mixTutKurz(was) {
    opts.onTut?.(was);
    setTimeout(() => {
      if (!disposed && !mixHalt) opts.onTut?.(null);
    }, 450);
  }
  /** An der Station etwas benutzen (z aus zielSchicht). quelle: was hält — "maus", "e", "finger<id>", "tipp". */
  function mixBenutze(z, quelle) {
    const slot = schicht3d.slotVon(ich);
    if (slot === null || !z?.mix) return;
    const m = mixStand;
    const sag = (t) => {
      if (t) opts.onHinweis?.(t);
      return !!t;
    };
    if (z.art === "glas") {
      if (!sag(mixGlas(m, z.id))) mixstation.nimmGlas(slot, z.id);
      return;
    }
    if (z.art === "weg") {
      mixWegkippen();
      return;
    }
    if (!m.drink.glas) {
      sag("Erst ein Glas nehmen — die Gläser stehen auf dem Brett über der Station.");
      return;
    }
    if (z.art === "eis") {
      if (!sag(mixEis(m, z.id)) && m.drink.eis === z.id) mixstation.wirf(slot, "eis", z.id);
      return;
    }
    if (z.art === "stueck") {
      if (!sag(mixStueck(m, z.id))) {
        mixstation.wirf(slot, "stueck", z.id);
        mixTutKurz("stueck");
      }
      return;
    }
    if (z.art === "deko") {
      if (!sag(mixDeko(m, z.id)) && m.drink.deko.includes(z.id)) mixstation.wirf(slot, "deko", z.id);
      return;
    }
    // Flasche, Zapfhahn, Shaken, Rühren: solange man hält (ein kurzes Tippen am Handy hält nicht)
    if (!z.halten || quelle === "tipp") return;
    if (mixstation.halten(slot, z.art, z.id)) {
      mixHalt = quelle;
      opts.onTut?.(z.art === "flasche" ? "giessen" : z.art === "zapfen" ? "zapfen" : z.id);
    }
  }
  /** Loslassen (quelle "alle": egal, wer hält). */
  function mixLoslassen(quelle) {
    if (!mixHalt || (quelle !== "alle" && quelle !== mixHalt)) return;
    mixHalt = null;
    mixFinger = null;
    const r = mixstation.loslassen();
    opts.onTut?.(null);
    if (r?.art === "technik" && r.anteil < 1 && r.anteil > 0) opts.onHinweis?.(`${TECHNIK_NAMEN[r.id]}: länger halten.`);
  }
  /** Das Glas in die Spüle kippen (Taste R oder die Spüle anklicken). */
  function mixWegkippen() {
    const slot = schicht3d.slotVon(ich);
    if (slot === null) return;
    mixLoslassen("alle");
    if (!mixStand.drink.glas) {
      opts.onHinweis?.("Da ist kein Glas zum Wegkippen.");
      return;
    }
    mixstation.kippe(slot);
    mixWeg(mixStand);
  }
  /** Servieren: das Glas geht an den Gast, den man anschaut — der Server bewertet und zahlt das Trinkgeld. */
  function mixServieren(nr) {
    if (mixSendet) return;
    if (!mixStand.drink.glas) {
      opts.onHinweis?.("Erst ein Getränk mixen — dann den Gast anschauen und klicken.");
      return;
    }
    mixLoslassen("alle");
    mixSendet = true;
    const m = mixStand;
    Promise.resolve(opts.onServieren?.(nr, drinkFuerServer(m)))
      .then((res) => {
        if (disposed) return;
        if (res?.ok && mixStand === m) mixWeg(m);
        else if (res && !res.ok && res.error) opts.onHinweis?.(res.error);
      })
      .catch(() => {})
      .finally(() => {
        mixSendet = false;
      });
  }
  /** Der Seite sagen, was im Glas ist (höchstens zehnmal je Sekunde). */
  function mixMelden(time) {
    const h = mixstation.haltStand();
    const key = `${mixStand.rev}|${h ? `${h.art}:${h.id}:${h.anteil === null ? "" : Math.round(h.anteil * 25)}` : ""}`;
    if (key === mixMeldeKey || time - mixMeldeT < 0.1) return;
    mixMeldeKey = key;
    mixMeldeT = time;
    const d = mixStand.drink;
    opts.onMix?.({ drink: { ...d, zutaten: { ...d.zutaten }, deko: [...d.deko] }, gemischt: mixStand.gemischt, halt: h });
  }
  /** Liegt das Ziel z im Raum, in dem man steht (in einer Tür: in einem der beiden)? */
  function imRaum(z) {
    const ichDa = { x: meinOrt.x, z: meinOrt.z, ebene: meineEbene };
    const wer = z.person ?? z.anhaengen ?? z.anstossen ?? z.malen;
    if (wer !== undefined) {
      const f = figuren.get(wer);
      return !f || erreichbar(ichDa, { x: f.x, z: f.z });
    }
    if (z.geld) return erreichbar(ichDa, { x: stangeX(z.geld - 1), z: STANGE.z });
    if ((z.chips && !z.ort) || z.kreis || z.steherKippe || z.steherFessel || z.steherWaffe) return true; // (im Sitzen, um einen herum, beim Türsteher)
    if (z.tier !== undefined || z.tierRaus) return true; // (Schwimmtier: nach Abstand gewählt, ohne Strahl)
    const p = zielTreffer?.point;
    return !p || erreichbar(ichDa, { x: p.x, z: p.z });
  }
  /** Auf der Festwiese (Runde 59): das Taxi zurück, das Tor des Riesenrads, die Theke der Schießbude. */
  function zielWiese(strahlAusMitte) {
    const W = saal.wiese.ziele;
    const dran = (h, mehr) => h && (!strahlAusMitte || h.distance < GREIFWEITE + mehr);
    if (!freiIch() || radVon.has(ich) || schiessIch || geisterVon.has(ich)) return null;
    if (dran(ray.intersectObject(W.rad, false)[0], 3)) return { rad: true };
    if (dran(ray.intersectObject(saal.geister.ziele.kasse, false)[0], 3)) return { geister: true }; // (Runde 71: Kasse der Geisterbahn)
    if (dran(ray.intersectObject(W.schiess, false)[0], 4)) return { schiess: true };
    if (dran(ray.intersectObject(W.bar, false)[0], 2)) return { wiesenbar: true }; // (Runde 60: Bierstand)
    // (Runde 84: Theken der Zuckerwatte- und der Crêpe-Bude — nur mit leerer Hand, wie der Döner)
    if (!doenerVon.has(ich)) for (const was of Object.keys(BUDEN_ESSEN)) if (W[was] && dran(ray.intersectObject(W[was], false)[0], 2)) return { bude: was };
    return null;
  }
  function zielImRoh(strahlAusMitte) {
    if (strahlAusMitte) ndc.set(0, 0);
    ray.setFromCamera(ndc, camera);
    if (meineEbene !== EBENE.saal) return zielOben(strahlAusMitte); // oben gibt es nur, was dort steht
    if (zoneBei(meinOrt.x, meinOrt.z) === "festwiese") return zielWiese(strahlAusMitte); // (Runde 59: ebenso auf der Festwiese)
    // Knöpfe auf dem Pult zuerst (sie liegen im Kasten des Pults)
    const knopf = ray.intersectObjects(saal.technik.knoepfe.teile, false)[0];
    if (knopf && knopf.distance < GREIFWEITE) return { knopf: knopf.object.userData.knopf };
    const hit = ray.intersectObjects(saal.technik.pult.teile, false)[0];
    if (hit && (!strahlAusMitte || hit.distance < GREIFWEITE)) return { pult: true };
    const bar = ray.intersectObjects(saal.bar.teile, false)[0];
    if (bar && (!strahlAusMitte || bar.distance < GREIFWEITE)) return { bar: true };
    // Anbau (Runde 59): Tresen der Eisbar, Billardtisch zum Einsteigen — nur, wenn man drin steht (vom Saal aus läge
    // der Treffer hinter der Wand, und er verdeckte Ziele davor)
    if (imAnbau(meinOrt.x, meinOrt.z)) {
      const eis = ray.intersectObject(saal.anbau.ziele.eisbar, false)[0];
      if (eis && (!strahlAusMitte || eis.distance < GREIFWEITE)) return { eisbar: true };
      const bt = !geraetVon.has(ich) && freiIch() ? ray.intersectObject(saal.anbau.ziele.billard, false)[0] : null;
      if (bt && (!strahlAusMitte || bt.distance < GREIFWEITE + 1.5)) return { billard: true };
    }
    // Flut: im Schwimmtier gibt es nur „aussteigen“; sonst das nächste freie Tier, auf das man schaut (die Kamera steht
    // bis zu 4 m hinter einem — gezählt wird der Abstand der Figur zum Tier)
    if (flutSek !== null && flutPegelJetzt > 0.35 && zoneBei(meinOrt.x, meinOrt.z) === "saal") {
      if (reitetTier()) return { tierRaus: true };
      // (das nächste freie Tier vor einem — höchstens 2,6 m weg und nicht mehr als gut 55° neben der Blickrichtung;
      // ein Strahl aus der Kamera, die 4 m hinter einem steht, ging an einem flachen Ring im Wasser zu oft vorbei)
      let bestes = null;
      for (let i = 0; i < SCHWIMMTIERE.length; i += 1) {
        const o = tierOrt(i);
        const weit = Math.hypot(o.x - meinOrt.x, o.z - meinOrt.z);
        if (!o.sichtbar || o.wer !== undefined || weit > 2.6) continue;
        const neben = Math.abs(((Math.atan2(o.x - meinOrt.x, o.z - meinOrt.z) - meinOrt.r + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
        if (neben < 0.95 && (!bestes || weit < bestes.weit)) bestes = { i, weit };
      }
      if (bestes) return { tier: bestes.i };
    }
    // jemand schläft auf dem Sofa und man schaut ihn aus der Nähe an: ins Gesicht malen
    const jetzt = Date.now() + partyVersatz;
    if (!schlaeft(ich, jetzt)) {
      for (const f of figuren.values()) {
        if (f.id === ich || !schlaeft(f.id, jetzt) || (gemaltVon.get(f.id)?.length || 0) >= 3) continue;
        tmpV.set(f.x, 1.9, f.z);
        const weit = ray.ray.origin.distanceTo(tmpV);
        if (weit < GREIFWEITE + 1.5 && ray.ray.distanceToPoint(tmpV) < 0.9) return { malen: f.id };
      }
    }
    // im Sitzen: die Flasche auf dem Tisch der eigenen Ecke ansehen = drehen; sonst die Chips (ohne hinsehen zu müssen)
    if (sitzVon.has(ich)) {
      if (schlaeft(ich, jetzt)) return null;
      const meinSitz = SITZE[sitzVon.get(ich)];
      if (!meinSitz || meinSitz.tier) return null; // auf dem Schwimmtier gibt es weder Chips noch Flasche
      // (die Plätze auf dem Dach regelt zielOben — Runde 56)
      const fl2 = ray.intersectObjects(saal.flaschen.teile, false)[0];
      if (fl2 && fl2.object.userData.ecke === meinSitz.ecke) return { flasche: true };
      return { chips: true };
    }
    // beide mit Glas und nah beieinander: anstoßen
    if (glasVon.has(ich) && !glasVon.get(ich).leer) {
      for (const f of figuren.values()) {
        if (f.id === ich || !glasVon.has(f.id) || glasVon.get(f.id).leer || sitzVon.has(f.id)) continue;
        if ((f.flug || 0) !== ichHoch()) continue;
        if (Math.hypot(meinOrt.x - f.x, meinOrt.z - f.z) > 3) continue;
        if (ray.ray.distanceToPoint(tmpV.set(f.x, 1.6 + (f.hoch || 0), f.z)) < 0.8) return { anstossen: f.id };
      }
    }
    // im Stehen: die Schale selbst ansehen
    const schale = ray.intersectObjects(saal.chips.teile, false)[0];
    if (schale && (!strahlAusMitte || schale.distance < GREIFWEITE)) return { chips: true, ort: schale.object.position };
    // jemandem von hinten auf den Rücken schauen: sich anhängen (Polonaise)
    // (nicht im Klo: dort steht man hintereinander vor Wand und Becken und will nicht aneinanderhängen)
    if (!stangeVon.has(ich) && !(kreis && kreis.leute.includes(ich)) && !imKlo(meinOrt.x, meinOrt.z)) {
      for (const f of figuren.values()) {
        if (f.id === ich || sitzVon.has(f.id) || stangeVon.has(f.id) || folgtVon.get(ich) === f.id) continue;
        const dx = meinOrt.x - f.x;
        const dz = meinOrt.z - f.z;
        const weit = Math.hypot(dx, dz);
        if (weit > 3.4 || weit < 0.4 || dx * Math.sin(f.r) + dz * Math.cos(f.r) > -0.3 * weit) continue; // nur von hinten
        if ((f.flug || 0) !== ichHoch()) continue; // der eine schwebt, der andere nicht
        if (ray.ray.distanceToPoint(tmpV.set(f.x, 1.5 + (f.hoch || 0), f.z)) < 0.75) return { anhaengen: f.id };
      }
    }
    if (armVon.has(ich)) return null; // wer drückt, hat die Hand am Tisch
    // jemanden in der Nähe ansehen: Geste zu zweit (Tasten 1 bis 3; am Handy tippen)
    if (freiIch() && !(kreis && kreis.leute.includes(ich))) {
      for (const f of figuren.values()) {
        if (f.id === ich || sitzVon.has(f.id) || stangeVon.has(f.id) || hockeyVon.has(f.id) || armVon.has(f.id) || zweiVon.has(f.id) || bettVon.has(f.id)) continue;
        if ((f.flug || 0) !== ichHoch()) continue; // der eine schwebt, der andere nicht
        const weit = Math.hypot(meinOrt.x - f.x, meinOrt.z - f.z);
        if (weit > ZWEI_NAH || weit < 0.4) continue;
        // Bauch oder Kopf im Fadenkreuz (in der Ich-Sicht schaut man geradeaus auf Kopfhöhe)
        if (ray.ray.distanceToPoint(tmpV.set(f.x, 1.4 + (f.hoch || 0), f.z)) < 0.7 || ray.ray.distanceToPoint(tmpV.set(f.x, 2.15 + (f.hoch || 0), f.z)) < 0.6) return { person: f.id };
      }
    }
    if (hockeyVon.has(ich)) return null; // wer spielt, hat die Hände am Schläger
    const kl = ray.intersectObjects(saal.klo.teile, false)[0];
    if (kl && (!strahlAusMitte || kl.distance < GREIFWEITE)) return { klo: kl.object.userData.klo };
    const box = ray.intersectObjects(saal.fotobox.teile, false)[0];
    if (box && (!strahlAusMitte || box.distance < GREIFWEITE + 2)) return { fotobox: true };
    const tisch = ray.intersectObjects(saal.hockey.ziele, false)[0];
    if (tisch && (!strahlAusMitte || tisch.distance < GREIFWEITE + 1)) {
      const seite = tisch.object.userData.seite;
      if (![...hockeyVon.values()].includes(seite)) return { hockey: seite };
    }
    // Gogo-Käfig neben der Bühne (frei): hineinsteigen. Aufzug in der Vorderwand: aufs Dach fahren.
    const kf = ray.intersectObjects(saal.oben.ziele.kaefige, false)[0];
    if (kf && (!strahlAusMitte || kf.distance < GREIFWEITE + 1.5) && freiIch() && !kaefigZu() && ![...kaefigVon.values()].includes(kf.object.userData.nr)) return { kaefig: kf.object.userData.nr + 3 };
    const lift = ray.intersectObject(saal.oben.ziele.aufzugUnten, false)[0];
    if (lift && (!strahlAusMitte || lift.distance < GREIFWEITE + 1) && freiIch()) return { aufzug: aufzugZiel() };
    // Geheimnisse draußen: dem Türsteher die Kippe aus der eigenen Hand hinhalten; am Kaugummiautomaten ziehen
    if (strahlAusMitte && steherWeg === 0 && teileVon.get(ich)?.ding === DING.kippe && Math.hypot(meinOrt.x - steher.x, meinOrt.z - steher.z) < 4 && ray.ray.distanceToPoint(tmpV.set(steher.x, 1.9, steher.z)) < 1.2) return { steherKippe: true };
    // GEHEIMNIS „Polizei“: mit den Handschellen in der Hand ihn fesseln; ist er gefesselt, die Pistole aus dem Holster
    if (strahlAusMitte && steherWeg === 0 && Math.hypot(meinOrt.x - steher.x, meinOrt.z - steher.z) < 4 && ray.ray.distanceToPoint(tmpV.set(steher.x, 1.5, steher.z)) < 1.3) {
      if (!tuerStand && teileVon.get(ich)?.ding === DING.handschellen) return { steherFessel: true };
      if (tuerStand?.gefesselt && tuerStand.waffe) return { steherWaffe: true };
    }
    const kg = ray.intersectObject(saal.aussen.ziele.kaugummi, false)[0];
    if (kg && (!strahlAusMitte || kg.distance < GREIFWEITE + 1.5)) return { kaugummi: true };
    // Spaßraum (Runde 38): Dartscheibe (von weiter weg: man geht an die Wurflinie), Greifautomat, Kicker (die angesehene
    // Längsseite; ist sie besetzt, die andere)
    if (meineEbene === EBENE.saal && zoneBei(meinOrt.x, meinOrt.z) === "spass" && freiIch() && !reiter) {
      const sp = saal.spass.spiele;
      const ds = ray.intersectObjects(sp.ziele.darts, false)[0];
      if (ds && (!strahlAusMitte || ds.distance < 9)) return { darts: ds.object.userData.dartsNr };
      const gr = ray.intersectObject(sp.ziele.greifer, false)[0];
      const grSt = sp.greiferStand?.();
      if (gr && (!strahlAusMitte || gr.distance < GREIFWEITE + 3)) return { greifer: true, besetzt: !!grSt && grSt.id !== null && grSt.id !== ich };
      const fz = ray.intersectObjects(sp.ziele.flipper, false)[0];
      if (fz && (!strahlAusMitte || fz.distance < GREIFWEITE + 3)) {
        const nr = fz.object.userData.flipperNr;
        const belegt = [...geraetVon.values()].some((x) => x.art === "flipper" && x.nr === nr);
        if (!belegt) return { flipper: nr };
      }
      const ki = ray.intersectObjects(sp.ziele.kicker, false)[0];
      if (ki && (!strahlAusMitte || ki.distance < GREIFWEITE + 3)) {
        const sp2 = sp.kickerStand()?.sp || [null, null];
        const seite = meinOrt.z < KICKER.z ? 0 : 1; // die Seite, auf der man steht (ist sie besetzt, die andere)
        if (sp2[seite] === null) return { kicker: seite };
        if (sp2[1 - seite] === null) return { kicker: 1 - seite };
      }
    }
    // der mechanische Bulle im Spaßraum (Runde 37)
    // (vom Saal aus nicht: seit 27.11.2026 sieht man ihn durch die Fensterfront — ein Klick hätte einen gegen die Wand geschickt)
    // Hau den Lukas im Spaßraum (seit 27.11.2026): der ganze Turm ist das Ziel
    const lu = meineEbene === EBENE.saal && zoneBei(meinOrt.x, meinOrt.z) === "spass" && !geraetVon.has(ich) ? ray.intersectObject(saal.spass.ziele.lukas, false)[0] : null;
    if (lu && (!strahlAusMitte || lu.distance < GREIFWEITE + 3) && freiIch()) return { lukas: true };
    const bu = meineEbene === EBENE.saal && !reiter && zoneBei(meinOrt.x, meinOrt.z) !== "saal" ? ray.intersectObject(saal.spass.ziele.bulle, false)[0] : null;
    if (bu && (!strahlAusMitte || bu.distance < GREIFWEITE + 3) && freiIch()) return { bulle: true }; // (groß: auch von der Kamera aus weiter weg)
    // das Taxi am Bordstein: in einen anderen Partykeller fahren
    const tx = meineEbene === EBENE.saal ? ray.intersectObject(saal.aussen.ziele.taxi, false)[0] : null;
    if (tx && (!strahlAusMitte || tx.distance < GREIFWEITE + 2)) return { taxi: true };
    // Dönerbude vor der Tür: die Theke ansehen (mit Döner in der Hand gibt es keinen zweiten)
    const bude = ray.intersectObject(saal.aussen.ziele.doener, false)[0];
    if (bude && (!strahlAusMitte || bude.distance < GREIFWEITE + 1) && freiIch() && !doenerVon.has(ich)) return { doener: true };
    // Laden vor dem Club (Runde 53): die Theke ansehen → E öffnet den Laden (ui/LadenHaus.jsx)
    const laden = meineEbene === EBENE.saal && saal.aussen.ziele.laden ? ray.intersectObject(saal.aussen.ziele.laden, false)[0] : null;
    if (laden && (!strahlAusMitte || laden.distance < GREIFWEITE + 1.5) && freiIch()) return { laden: true };
    // Tafel fürs Verstecken im Dunkeln (Runde 59) an der Vorderwand links neben dem Eingang
    const vtafel = meineEbene === EBENE.saal ? ray.intersectObject(versteck.tafelZiel, false)[0] : null;
    if (vtafel && (!strahlAusMitte || vtafel.distance < GREIFWEITE + 2.5) && freiIch()) return { tafel: true };
    // Aschenbecher im Hof: eine Kippe nehmen (wer schon eine hat, raucht mit F)
    const ascher = ray.intersectObject(saal.aussen.ziele.ascher, false)[0];
    if (ascher && (!strahlAusMitte || ascher.distance < GREIFWEITE) && freiIch() && teileVon.get(ich)?.ding !== DING.kippe) return { kippe: true };
    const pole = ray.intersectObjects(saal.stange.teile, false)[0];
    // (stange: 1 = rechts, 2 = links — nur, wenn diese Stange frei ist)
    // … tanzt dort schon jemand anderes, wirft man ihm aus der Nähe Scheine zu
    if (pole) {
      const nr = pole.object.userData.nr;
      const dran = [...stangeVon].find(([, s]) => s === nr);
      if (!dran) {
        if (!strahlAusMitte || pole.distance < GREIFWEITE + 1) return { stange: nr + 1 };
      } else if (dran[0] !== ich && freiIch() && Math.hypot(stangeX(nr) - meinOrt.x, STANGE.z - meinOrt.z) < GELD.nah) return { geld: nr + 1 };
    }
    // Stehtisch fürs Armdrücken: die angesehene Seite, ist sie besetzt, die andere
    const at = ray.intersectObjects(saal.arm.ziele, false)[0];
    if (at && (!strahlAusMitte || at.distance < GREIFWEITE + 1.5) && freiIch()) {
      const besetzt = new Set(armVon.values());
      const seite = at.object.userData.seite;
      if (!besetzt.has(seite)) return { arm: seite };
      if (!besetzt.has(1 - seite)) return { arm: 1 - seite };
    }
    const uk = ray.intersectObjects(saal.umkleide.teile, false)[0];
    if (uk && (!strahlAusMitte || uk.distance < GREIFWEITE + 2)) return { umkleide: true };
    // Bierpong: wer hinter einem Ende steht, zielt mit dem Fadenkreuz auf den Tisch; sonst führt E an das nähere Ende
    const pt = ray.intersectObject(saal.pong.ziel, false)[0];
    if (pt && (!strahlAusMitte || pt.distance < GREIFWEITE + 3) && !sitzVon.has(ich) && !stangeVon.has(ich)) {
      const ende = endeBei(meinOrt.x, meinOrt.z);
      if (ende === null) return { pongHin: meinOrt.x > PONG.x ? 1 : 0 };
      // Runde 46: wer ist dran? (am anderen Ende steht niemand → man darf allein weiterwerfen; wie der Server)
      const amEnde = [false, false];
      for (const f of figuren.values()) {
        if (f.id === ich || sitzVon.has(f.id)) continue;
        const e = endeBei(f.x, f.z);
        if (e !== null) amEnde[e] = true;
      }
      const zug = saal.pong.fliegt() ? "fliegt" : zugVon(saal.pong.stand(), ende, amEnde);
      return { pong: { x: Math.round((pt.point.x - PONG.x) * 1000) / 1000, y: Math.round((pt.point.z - PONG.z) * 1000) / 1000, zug } };
    }
    // Schwimmtier im Pool: ansehen und hineinsetzen (ein Sitzplatz wie auf dem Sofa)
    const tier = ray.intersectObjects(saal.aussen.ziele.tiere, false)[0];
    if (tier && (!strahlAusMitte || tier.distance < GREIFWEITE + 2) && freiIch() && ![...sitzVon.values()].includes(tier.object.userData.platz)) return { sofa: tier.object.userData.platz };
    const sofa = ray.intersectObjects(saal.sofas.teile, false)[0];
    if (sofa && (!strahlAusMitte || sofa.distance < GREIFWEITE + 1)) {
      const nr = naechsterSitz(sofa.point.x, sofa.point.z, new Set(sitzVon.values()));
      if (nr >= 0) return { sofa: nr };
    }
    // Tanzkreis: Wer daneben steht und sonst nichts im Blick hat, kommt mit E dazu (seit 27.11.2026 — vorher nur
    // über das Tänze-Rad und den Knopf oben; Nutzer: „besser beitreten“)
    if (strahlAusMitte && kreis && !kreis.leute.includes(ich) && freiIch() && meineEbene === 0 && kreis.leute.length < KREIS.max && Math.hypot(meinOrt.x - kreis.x, meinOrt.z - kreis.z) < KREIS.r + 2.5) return { kreis: true };
    return null;
  }
  const anDerBar = () => meinOrt.x >= BAR_ZONE.x0 && meinOrt.z >= BAR_ZONE.z0 && meinOrt.z <= BAR_ZONE.z1;
  // ── Schießbude auf der Festwiese (Runde 59): zehn Schuss, höchstens SCHIESSBUDE.sek Sekunden. Getroffen wird hier im
  // Browser (Strahl aus der Bildmitte auf die laufenden Ziele); der Server prüft nur das Ergebnis. ──
  const schussStrahl = new THREE.Raycaster();
  const BILDMITTE = new THREE.Vector2(0, 0);
  function schiessMelden() {
    const s = schiessIch;
    if (s) s.gemeldet = zeitJetzt;
    opts.onSchiessStand?.(s ? { schuss: s.schuss, max: SCHIESSBUDE.schuss, treffer: s.treffer, punkte: s.punkte, rest: Math.max(0, Math.ceil(SCHIESSBUDE.sek - (zeitJetzt - s.ab))) } : null);
  }
  function schuss() {
    const s = schiessIch;
    if (!s || s.schuss >= SCHIESSBUDE.schuss) return;
    s.schuss += 1;
    s.letzter = zeitJetzt;
    schussStrahl.setFromCamera(BILDMITTE, camera);
    // (die Ziele laufen: die Hüllkugel jedes Mal neu rechnen — sonst prüft three.js gegen eine alte und verfehlt sie)
    for (const im of saal.wiese.zielReihen) im.boundingSphere = null;
    const hit = schussStrahl.intersectObjects(saal.wiese.zielReihen, false)[0];
    let punkte = 0;
    if (hit && hit.instanceId !== undefined && saal.wiese.treffer(hit.object.userData.reihe, hit.instanceId, zeitJetzt)) {
      punkte = SCHIESSBUDE.reihen[hit.object.userData.reihe].punkte;
      s.treffer += 1;
      s.punkte += punkte;
    }
    saal.wiese.schuss(zeitJetzt); // (Runde 60: Rückstoß und Mündungsblitz am Gewehr in der Hand)
    opts.onSchuss?.(punkte);
    schiessMelden();
  }
  function schiessSchritt() {
    const s = schiessIch;
    if (!s) return;
    if (zeitJetzt - s.ab >= SCHIESSBUDE.sek || (s.schuss >= SCHIESSBUDE.schuss && zeitJetzt - s.letzter > 0.7)) {
      schiessIch = null;
      saal.wiese.schiessRunde(null);
      saal.wiese.gewehr.visible = false;
      opts.onSchiessStand?.(null);
      opts.onSchiessEnde?.({ treffer: s.treffer, punkte: s.punkte });
      return;
    }
    if (zeitJetzt - s.gemeldet > 0.25) schiessMelden();
  }
  function benutze(z) {
    if (!z) return;
    // Barkeeper-Schicht (Runde 82): an der Station, beim Gast, am Tresen (dort die Karte mit „Feierabend“)
    if (z.mix) {
      mixBenutze(z, "tipp");
      return;
    }
    if (z.servieren !== undefined) {
      mixServieren(z.servieren);
      return;
    }
    if (z.bar && schichtIch()) {
      opts.onBar?.();
      return;
    }
    // ohne Pass (Runde 39): wer durchs Fenster auf ein Gerät im Spaßraum zielt, erfährt gleich, warum er nicht hinkommt
    if (!darfVip && (z.darts !== undefined || z.greifer || z.flipper !== undefined || z.kicker !== undefined || z.bulle || z.lukas)) {
      opts.onVipNein?.("spass");
      return;
    }
    // Spaßraum (Runde 38): zur Wurflinie, vor den Automaten, an die Längsseite des Kickers — dort geht es los
    if (z.darts !== undefined) {
      const d = DARTS[z.darts];
      if (Math.hypot(meinOrt.x - d.steh.x, meinOrt.z - d.steh.z) <= DARTS_NAH) dartsAn(z.darts);
      else geheNach(d.steh.x, d.steh.z, () => dartsAn(z.darts));
      return;
    }
    if (z.greifer) {
      if (Math.hypot(meinOrt.x - GREIFER.steh.x, meinOrt.z - GREIFER.steh.z) < 1.2) opts.onGreifer?.({ art: "an" });
      else geheNach(GREIFER.steh.x, GREIFER.steh.z, () => opts.onGreifer?.({ art: "an" }));
      return;
    }
    if (z.flipper !== undefined) {
      const o = FLIPPER.orte[z.flipper];
      if (Math.hypot(meinOrt.x - o.x, meinOrt.z - o.z) < 1.2) opts.onFlipper?.({ art: "an", nr: z.flipper });
      else geheNach(o.x, o.z, () => opts.onFlipper?.({ art: "an", nr: z.flipper }));
      return;
    }
    if (z.kicker !== undefined) {
      const sz = KICKER.z + (z.kicker ? 1 : -1) * KICKER.steh;
      if (Math.hypot(meinOrt.x - KICKER.x, meinOrt.z - sz) < 1.4) opts.onKicker?.({ art: "an", seite: z.kicker });
      else geheNach(KICKER.x, sz, () => opts.onKicker?.({ art: "an", seite: z.kicker }));
      return;
    }
    if (z.knopf) {
      opts.onKnopf?.(z.knopf);
      return;
    }
    if (z.malen !== undefined) {
      opts.onMalen?.(z.malen);
      return;
    }
    if (z.flasche) {
      opts.onFlasche?.();
      return;
    }
    if (z.klo) {
      opts.onKlo?.(z.klo);
      return;
    }
    if (z.umkleide) {
      // in der Kabine: gleich loslegen; sonst erst hineingehen. Mit dem Rücken zum Spiegel — die Kamera steht davor.
      const los = () => {
        blickAuf(UMKLEIDE.x, 1.6, UMKLEIDE.z0 - 4);
        opts.onUmkleide?.();
      };
      if (inUmkleide(meinOrt.x, meinOrt.z)) los();
      else geheNach(UMKLEIDE.steh.x, UMKLEIDE.steh.z, los);
      return;
    }
    if (z.fotobox) {
      // in der Kabine: gleich auslösen; sonst erst hineingehen und sich zur Kamera drehen
      const los = () => {
        blickAuf(FOTOBOX.kamera.x, FOTOBOX.kamera.y, FOTOBOX.kamera.z);
        fotoStart();
      };
      if (inFotobox(meinOrt.x, meinOrt.z)) los();
      else geheNach(FOTOBOX.steh.x, FOTOBOX.steh.z, los);
      return;
    }
    if (z.person !== undefined) {
      opts.onPerson?.(z.person);
      return;
    }
    if (z.konfetti) {
      opts.onKonfetti?.();
      return;
    }
    if (z.tier !== undefined || z.tierRaus) {
      opts.onTier?.(z.tierRaus ? null : z.tier);
      return;
    }
    if (z.bar2) {
      if (Math.hypot(BAR2.x - meinOrt.x, BAR2.z - meinOrt.z) < BAR2.nah) opts.onBar?.();
      else geheNach(BAR2.x, BAR2.z, () => opts.onBar?.());
      return;
    }
    if (z.eisbar) {
      if (Math.hypot(EISBAR_ORT.x - meinOrt.x, EISBAR_ORT.z - meinOrt.z) < EISBAR_ORT.nah) opts.onBar?.();
      else geheNach(EISBAR_ORT.x, EISBAR_ORT.z, () => opts.onBar?.());
      return;
    }
    if (z.billard) {
      // an die nächste Seite des Tischs gehen und einsteigen
      const rx = BILLARD_TISCH.l + BILLARD_TISCH.rahmen + 0.75;
      const rz = BILLARD_TISCH.b + BILLARD_TISCH.rahmen + 0.75;
      const seiten = [[BILLARD_ORT.x - rx, BILLARD_ORT.z], [BILLARD_ORT.x + rx, BILLARD_ORT.z], [BILLARD_ORT.x, BILLARD_ORT.z - rz], [BILLARD_ORT.x, BILLARD_ORT.z + rz]];
      const [sx, sz] = seiten.sort((a, c) => Math.hypot(a[0] - meinOrt.x, a[1] - meinOrt.z) - Math.hypot(c[0] - meinOrt.x, c[1] - meinOrt.z))[0];
      if (Math.hypot(BILLARD_ORT.x - meinOrt.x, BILLARD_ORT.z - meinOrt.z) < BILLARD_ORT.nah - 0.2) opts.onBillard?.({ art: "an" });
      else geheNach(sx, sz, () => opts.onBillard?.({ art: "an" }));
      return;
    }
    if (z.bar3) {
      if (Math.hypot(BAR3.x - meinOrt.x, BAR3.z - meinOrt.z) < BAR3.nah) opts.onBar?.();
      else geheNach(BAR3.x, BAR3.z, () => opts.onBar?.());
      return;
    }
    if (z.aufzug) {
      // Aufzug (Runde 60): an die Tür treten und die Kabine rufen — die Tür geht auf, hinein läuft man selbst; die
      // Etage wählt man drinnen (E in der Kabine → ui/AufzugWahl.jsx)
      const von = aufzugHalt(meineEbene);
      if (z.aufzug !== "ruf") return; // (Tür offen: hineinlaufen; unterwegs: warten; in der Kabine regelt E die Tafel)
      const fahre = () => opts.onAufzugRuf?.();
      if (Math.hypot(von.x - meinOrt.x, von.z - meinOrt.z) < AUFZUG.nah) fahre();
      else geheNach(von.x, von.z, fahre);
      return;
    }
    if (z.kreis) {
      opts.onKreis?.("dazu");
      return;
    }
    if (z.kaefig) {
      const kf = KAEFIGE[z.kaefig - 3];
      if (Math.hypot(kf.x - meinOrt.x, kf.z - meinOrt.z) < 4.5) opts.onStange?.(true, z.kaefig);
      else geheNach(kf.x, kf.z + 2.9, () => opts.onStange?.(true, z.kaefig)); // (vor die Treppe des Käfigs)
      return;
    }
    if (z.steherKippe) {
      opts.onKippeGeben?.();
      return;
    }
    if (z.steherFessel || z.steherWaffe) {
      if (z.steherFessel) opts.onSteherFesseln?.();
      else opts.onSteherWaffe?.();
      return;
    }
    if (z.kaugummi) {
      opts.onKaugummi?.();
      return;
    }
    if (z.taxi) {
      opts.onTaxi?.();
      return;
    }
    // Festwiese (Runde 59): ans Tor des Riesenrads bzw. an die Theke der Schießbude, dann geht es los
    if (z.rad) {
      const T = RAD_FAHRT.tor;
      if (Math.hypot(T.x - meinOrt.x, T.z - meinOrt.z) < RAD_FAHRT.nah) opts.onRad?.();
      else geheNach(T.x, T.z, () => opts.onRad?.());
      return;
    }
    // Geisterbahn (Runde 71): an die Kasse, dann setzt der Server einen in den nächsten Wagen
    if (z.geister) {
      const K = GEISTER.kasse;
      if (Math.hypot(K.stand.x - meinOrt.x, K.stand.z - meinOrt.z) < K.nah) opts.onGeister?.();
      else geheNach(K.stand.x, K.stand.z, () => opts.onGeister?.());
      return;
    }
    if (z.bude) {
      // Buden der Festwiese (Runde 84): an die Theke, dann die Karte mit den Sorten
      const B = BUDEN_ESSEN[z.bude];
      const auf = () => opts.onBude?.(z.bude);
      if (Math.hypot(B.x - meinOrt.x, B.z - meinOrt.z) < B.nah) auf();
      else geheNach(B.x, B.z, auf);
      return;
    }
    if (z.wiesenbar) {
      // Bierstand auf der Festwiese (Runde 60): an die Theke, dann die Karte
      const B = BIERSTAND.bar;
      if (Math.hypot(B.x - meinOrt.x, B.z - meinOrt.z) < B.nah) opts.onBar?.();
      else geheNach(B.x, B.z, () => opts.onBar?.());
      return;
    }
    if (z.schiess) {
      const S = SCHIESSBUDE.stand;
      if (Math.hypot(S.x - meinOrt.x, S.z - meinOrt.z) < SCHIESSBUDE.nah) opts.onSchiess?.();
      else geheNach(S.x, S.z, () => opts.onSchiess?.());
      return;
    }
    if (z.rutsche) {
      opts.onRutsche?.();
      return;
    }
    if (z.lukas) {
      opts.onLukas?.({ art: "an" });
      return;
    }
    if (z.bulle) {
      opts.onBulle?.({ an: true });
      return;
    }
    if (z.automat !== undefined) {
      opts.onAutomat?.(z.automat);
      return;
    }
    if (z.casino) {
      opts.onCasino?.(z.casino);
      return;
    }
    if (z.gestell) {
      opts.onGestell?.();
      return;
    }
    if (z.maske) {
      opts.onMaske?.();
      return;
    }
    if (z.kreuz) {
      opts.onKreuz?.(true);
      return;
    }
    if (z.bett) {
      opts.onBett?.(true);
      return;
    }
    if (z.kippe) {
      opts.onKippe?.();
      return;
    }
    if (z.karaoke !== undefined) {
      opts.onKaraoke?.(z.karaoke);
      return;
    }
    // Dach (Runde 55): Marshmallow aus der Dose, durchs Teleskop schauen, Rakete zünden
    if (z.marshNehmen) {
      const nehmen = () => opts.onMarsh?.("nehmen");
      if (sitzVon.has(ich) || Math.hypot(MARSH_DOSE.x - meinOrt.x, MARSH_DOSE.z - meinOrt.z) < MARSH_DOSE.nah - 0.3) nehmen();
      else geheNach(MARSH_DOSE.x - 0.9, MARSH_DOSE.z - 0.7, nehmen);
      return;
    }
    if (z.teleskop) {
      if (Math.hypot(TELESKOP.x - meinOrt.x, TELESKOP.z - meinOrt.z) < TELESKOP.nah) teleskopAn();
      else geheNach(TELESKOP.x, TELESKOP.z + 1.0, () => teleskopAn());
      return;
    }
    if (z.rakete) {
      const zuenden = () => opts.onZuenden?.();
      if (Math.hypot(RAMPE.x - meinOrt.x, RAMPE.z - meinOrt.z) < RAMPE.nah - 0.3) zuenden();
      else geheNach(RAMPE.x - 1.4, RAMPE.z, zuenden);
      return;
    }
    if (z.laden) {
      opts.onLaden?.();
      return;
    }
    if (z.tafel) {
      opts.onTafel?.();
      return;
    }
    if (z.doener) {
      const holen = () => opts.onDoener?.("holen");
      if (Math.hypot(DOENER.x - meinOrt.x, DOENER.z - meinOrt.z) < DOENER.nah) holen();
      else geheNach(DOENER.x, DOENER.z, holen);
      return;
    }
    if (z.geld) {
      opts.onGeld?.(z.geld);
      return;
    }
    if (z.arm !== undefined) {
      const hin = () => opts.onArm?.({ art: "an", seite: z.arm });
      if (Math.hypot(ARM.x - meinOrt.x, ARM.z - meinOrt.z) < ARM.nah) hin();
      else geheNach(ARM.x - 1.4, ARM.z + (z.arm ? 1 : -1) * ARM.ab, hin);
      return;
    }
    if (z.anstossen !== undefined) {
      opts.onAnstossen?.(z.anstossen);
      return;
    }
    if (z.chips) {
      // sitzend oder nah genug an einer Schale: zugreifen; sonst erst an den Tisch treten (Antippen aus der Ferne)
      const nah = sitzVon.has(ich) || CHIPS_ORTE.some((c) => Math.hypot(c.x - meinOrt.x, c.z - meinOrt.z) <= CHIPS_NAH);
      if (nah || !z.ort) opts.onEssen?.();
      else geheNach(z.ort.x + 1.5, z.ort.z + 0.4, () => opts.onEssen?.());
      return;
    }
    if (z.anhaengen !== undefined) {
      opts.onFolgen?.(z.anhaengen);
      return;
    }
    if (z.pong) {
      opts.onPong?.(z.pong);
      return;
    }
    if (z.pongHin !== undefined) {
      geheNach(PONG.x + (z.pongHin ? 1 : -1) * (PONG_TISCH.l + 0.75), PONG.z, () => blickAuf(PONG.x, PONG.hoch, PONG.z));
      return;
    }
    if (z.hockey !== undefined) {
      const sx = HOCKEY.x + (z.hockey ? 1 : -1) * (HOCKEY.steh + 0.6);
      // (selbst: dieser Browser erkennt Schläge mit dem eigenen Schläger selbst — Runde 46)
      if (Math.hypot(HOCKEY.x - meinOrt.x, HOCKEY.z - meinOrt.z) < HOCKEY.nah) opts.onHockey?.({ art: "an", seite: z.hockey, selbst: true });
      else geheNach(sx, HOCKEY.z, () => opts.onHockey?.({ art: "an", seite: z.hockey, selbst: true }));
      return;
    }
    if (z.stange) {
      const sx = stangeX(z.stange - 1);
      if (Math.hypot(sx - meinOrt.x, STANGE.z - meinOrt.z) < STANGE.nah) opts.onStange?.(true, z.stange);
      else geheNach(sx, STANGE.z + 2.2, () => opts.onStange?.(true, z.stange));
      return;
    }
    if (z.sofa !== undefined) {
      const s = SITZE[z.sofa];
      // in Reichweite: gleich hinsetzen; sonst erst vor das Sofa treten
      if (Math.hypot(s.x - meinOrt.x, s.z - meinOrt.z) < 4) opts.onSitzen?.(z.sofa);
      else geheNach(s.ab.x, s.ab.z, () => opts.onSitzen?.(z.sofa));
      return;
    }
    if (z.bar) {
      // an der Bar: gleich bestellen; sonst erst an den Tresen treten (zwischen zwei Hocker)
      if (anDerBar()) opts.onBar?.();
      else {
        const zz = Math.max(BAR_ZONE.z0 + 1.2, Math.min(BAR_ZONE.z1 - 1.2, meinOrt.z));
        geheNach(saal.bar.davor, zz, () => {
          blickAuf(saal.bar.keeper.x, 1.7, saal.bar.keeper.z);
          opts.onBar?.();
        });
      }
      return;
    }
    if (z.pult) {
      const o = saal.technik.pult.ort;
      // in Reichweite: gleich; sonst erst vor das Pult treten
      if (Math.hypot(o.x - meinOrt.x, o.z - meinOrt.z) < GREIFWEITE) opts.onPult?.();
      else geheNach(o.x, o.z + 1.6, () => {
        blickAuf(o.x, o.y, o.z);
        opts.onPult?.();
      });
    }
  }
  function onSperre() {
    const vorher = gesperrt;
    gesperrt = document.pointerLockElement === canvas;
    opts.onSperre?.(gesperrt);
    if (!gesperrt) {
      zielKey = "";
      opts.onZiel?.(null);
      if (fernrohr) {
        teleskopAus();
        return;
      }
      // mit Esc gelöst (nicht von der Szene selbst): Menü auf — aber nicht, wenn man nur aus dem Fenster getabbt ist
      // (Alt+Tab, anderes Fenster angeklickt: Nutzer 26.11.2026). Der Browser löst die Maus dabei genauso; ob das
      // Fenster den Fokus verliert, meldet er je nach Browser kurz davor oder kurz danach — deshalb einen Moment
      // warten und dann nachsehen.
      // (seit Runde 60 öffnet das NICHT mehr das Menü — Nutzer 1.12.2026: „Escape öffnet nicht das Menü, sondern blendet
      // nur den Mauszeiger ein (einfacher, bei Notifications dann diese zu drücken)“. Die Szene läuft weiter, ein Klick
      // ins Bild fängt die Maus wieder; das Menü öffnet M oder der Knopf in der Zeile unten.)
      if (vorher && !selbstFrei && !disposed) menueAb = performance.now();
      selbstFrei = false;
    }
  }
  function mausFrei() {
    if (document.pointerLockElement === canvas) {
      selbstFrei = true;
      document.exitPointerLock?.();
    }
  }
  function mausFangen() {
    if (gesperrt) return;
    try {
      // rohe Mausdaten, wo es geht (ohne Beschleunigung des Systems); kurz nach Esc lehnt der Browser ab
      const p = canvas.requestPointerLock?.({ unadjustedMovement: true });
      p?.catch?.(() => canvas.requestPointerLock?.()?.catch?.(() => {}));
    } catch {
      /* dann fängt der nächste Klick */
    }
  }
  let erste = true; // erstes Mausereignis nach dem Fangen verwerfen (Browser liefert dort Ausreißer)
  function onMaus(e) {
    if (!gesperrt || pausiert) return;
    if (erste) {
      erste = false;
      return;
    }
    if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
    // Teleskop: die Maus schwenkt das Rohr (es steht auf seinem Stativ: nur ein Stück) — langsam, es vergrößert stark
    if (fernrohr) {
      fernrohr.gier = Math.max(-0.9, Math.min(0.9, fernrohr.gier - e.movementX * 0.0005 * mausTempo));
      fernrohr.nick = Math.max(-0.3, Math.min(0.75, fernrohr.nick - e.movementY * 0.0005 * mausTempo));
      return;
    }
    // Spaßraum: Darts zielen, den Kran fahren, die Stangen schieben
    if (dartsIch !== null) {
      dartsBlick.u = Math.max(-0.55, Math.min(0.55, dartsBlick.u + e.movementX * 0.0007 * mausTempo));
      dartsBlick.v = Math.max(-0.55, Math.min(0.55, dartsBlick.v - e.movementY * 0.0007 * mausTempo));
      return;
    }
    if (geraetVon.get(ich)?.art === "greifer") {
      kranZug(e.movementX * 0.0012 * mausTempo, e.movementY * 0.0012 * mausTempo);
      return;
    }
    if (geraetVon.get(ich)?.art === "kicker") {
      kickerZug(e.movementY, 0.0042 * mausTempo);
      return;
    }
    if (geraetVon.get(ich)?.art === "billard") {
      saal.anbau.billard.drehe(e.movementX * 0.0016 * mausTempo);
      return;
    }
    if (hockeyVon.has(ich)) {
      hockeyZug(e.movementX, e.movementY, 0.0036 * mausTempo); // mit dem Tisch gewachsen: derselbe Mausweg reicht wieder über die Hälfte
      return;
    }
    meinOrt.r -= e.movementX * 0.0024 * mausTempo;
    neigung = Math.max(NEIGUNG_MIN, Math.min(NEIGUNG_MAX, neigung - e.movementY * 0.0024 * mausTempo));
    ortOffen = true;
  }
  // Zeiger: Maus fängt beim Klick; Finger wischt zum Umschauen und tippt zum Laufen
  let finger = null;
  // die rechte Maustaste gehört dem Spiel (Armdrücken), nicht dem Menü des Browsers
  const onKontext = (e) => e.preventDefault();
  function onRunter(e) {
    // Umkleide: gedrückt halten und ziehen dreht die eigene Figur (auch mit dem Finger); die Leiste liegt daneben
    if (spiegel && spiegelBlick !== null && (e.pointerType !== "mouse" || e.button === 0)) {
      drehZug = { id: e.pointerId, x: e.clientX };
      canvas.setPointerCapture?.(e.pointerId);
      return;
    }
    if (pausiert) return;
    // an der Schießbude (Runde 60): die linke Maustaste schießt, am Handy ein Tipp ins Bild
    if (schiessIch && (e.pointerType !== "mouse" || (gesperrt && e.button === 0))) {
      schuss();
      return;
    }
    // auf der Eisfläche (Runde 60): Klick = Schuss, wenn der Puck nah vor einem liegt (sonst passiert nichts weiter)
    if (e.pointerType === "mouse" && gesperrt && e.button === 0 && meineEbene === EBENE.saal && aufEis(meinOrt.x, meinOrt.z)) saal.anbau.eis.schuss();
    // am Billardtisch (Runde 59): die linke Maustaste gehalten lädt die Kraft, loslassen stößt
    if (geraetVon.get(ich)?.art === "billard" && e.pointerType === "mouse" && gesperrt) {
      if (e.button === 0) mausL = true;
      return;
    }
    // am Flipper: linke und rechte Maustaste = linke und rechte Klappe; am Handy die linke und rechte Bildhälfte
    if (geraetVon.get(ich)?.art === "flipper" && (e.pointerType !== "mouse" || gesperrt)) {
      if (e.pointerType === "mouse") {
        if (e.button === 0) mausL = true;
        if (e.button === 2) mausR = true;
      } else {
        const r = canvas.getBoundingClientRect();
        fingerFlipper = e.clientX - r.left < r.width / 2 ? 0 : 1;
      }
      return;
    }
    if (e.pointerType === "mouse") {
      // Armdrücken: linke und rechte Maustaste im Wechsel
      if (gesperrt && armVon.has(ich) && (e.button === 0 || e.button === 2)) {
        opts.onArm?.({ art: "druck", taste: e.button === 2 ? 1 : 0 });
        return;
      }
      if (e.button !== 0) return;
      if (!gesperrt) {
        erste = true;
        mausFangen();
        return;
      }
      if (geraetAktion()) return;
      const z = zielIm(true);
      if (z?.mix) mixBenutze(z, "maus"); // (Runde 82: gedrückt halten an der Mixstation)
      else benutze(z);
      return;
    }
    // Handy auf Schicht (Runde 82): ein Finger auf Flasche, Zapfhahn, Shaker oder Löffel hält, solange er liegt
    if (schichtIch() && mixFinger === null) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      const z = zielIm(false);
      if (z?.mix && z.halten) {
        mixBenutze(z, `finger${e.pointerId}`);
        if (mixHalt) {
          mixFinger = e.pointerId;
          canvas.setPointerCapture?.(e.pointerId);
          return;
        }
      }
    }
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY, weit: 0 };
  }
  function onBewegt(e) {
    // (nach rechts ziehen dreht die Vorderseite nach rechts: r wächst — die Kamera steht vor der Figur)
    if (drehZug && e.pointerId === drehZug.id) {
      meinOrt.r = (((meinOrt.r + (e.clientX - drehZug.x) * 0.012) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      drehZug.x = e.clientX;
      return;
    }
    if (!finger || e.pointerId !== finger.id) return;
    const dx = e.clientX - finger.x;
    const dy = e.clientY - finger.y;
    finger.x = e.clientX;
    finger.y = e.clientY;
    finger.weit += Math.abs(dx) + Math.abs(dy);
    // Teleskop am Handy: wischen schwenkt das Rohr
    if (fernrohr) {
      fernrohr.gier = Math.max(-0.9, Math.min(0.9, fernrohr.gier - dx * 0.0015));
      fernrohr.nick = Math.max(-0.3, Math.min(0.75, fernrohr.nick - dy * 0.0015));
      return;
    }
    if (dartsIch !== null) {
      dartsBlick.u = Math.max(-0.55, Math.min(0.55, dartsBlick.u + dx * 0.0012));
      dartsBlick.v = Math.max(-0.55, Math.min(0.55, dartsBlick.v - dy * 0.0012));
      return;
    }
    if (geraetVon.get(ich)?.art === "greifer") {
      kranZug(dx * 0.002, dy * 0.002);
      return;
    }
    if (geraetVon.get(ich)?.art === "kicker") {
      kickerZug(dy, 0.007);
      return;
    }
    if (hockeyVon.has(ich)) {
      hockeyZug(dx, dy, 0.0062);
      return;
    }
    meinOrt.r += dx * 0.005;
    neigung = Math.max(NEIGUNG_MIN, Math.min(NEIGUNG_MAX, neigung + dy * 0.004));
    ortOffen = true;
  }
  function onHoch(e) {
    if (drehZug && e.pointerId === drehZug.id) {
      drehZug = null;
      return;
    }
    // (Runde 82: losgelassen — die Flasche geht zurück, der Hahn zu)
    if (mixFinger !== null && e.pointerId === mixFinger) {
      mixLoslassen(`finger${e.pointerId}`);
      return;
    }
    if (e.pointerType === "mouse" && e.button === 0) mixLoslassen("maus");
    if (e.pointerType === "mouse") {
      if (e.button === 0) mausL = false;
      if (e.button === 2) mausR = false;
    } else fingerFlipper = null;
    if (!finger || e.pointerId !== finger.id) return;
    const getippt = finger.weit < 12;
    finger = null;
    if (!getippt || pausiert) return;
    if (geraetAktion()) return; // (am Handy: Tippen wirft, lässt fallen, schießt)
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const z = zielIm(false);
    if (z) {
      benutze(z);
      return;
    }
    ray.setFromCamera(ndc, camera);
    bodenEbene.constant = -meinBoden;
    if (ray.ray.intersectPlane(bodenEbene, tmpV)) geheNach(tmpV.x, tmpV.z);
  }
  function tasteRunter(e) {
    const t = e.target;
    if (t instanceof HTMLElement && (t.closest("input, textarea, select, [role=dialog]") || t.isContentEditable)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const taste = e.key.toLowerCase();
    // Esc bei freier Maus: nur offene Fenster schließen (false) — das Menü öffnet Esc nicht mehr (Runde 60), dafür M
    if (taste === "escape") {
      if (performance.now() - menueAb > 400) opts.onMenue?.(false);
      return;
    }
    if (pausiert) return;
    // im Teleskop: E oder eine Lauftaste — wieder zurück
    if (fernrohr && (taste === "e" || TASTEN[taste])) {
      if (taste === "e") e.preventDefault();
      teleskopAus();
      if (taste === "e") return;
    }
    // M: Menü (ist es offen, schließt es sich selbst — dann ist die Szene pausiert und kommt hier nicht an)
    if (taste === "m" && !e.repeat) {
      e.preventDefault();
      opts.onMenue?.();
      return;
    }
    // E und G öffnen Fenster mit Eingabefeld: ohne preventDefault landete der Buchstabe gleich darin
    if (taste === "e" && !e.repeat) {
      e.preventDefault();
      // Aufzug (Runde 59): in der Kabine ist E der rote Knopf (er antwortet nur, wenn sie feststeckt); im Riesenrad und
      // an der Schießbude nichts
      // (Runde 60: in der Kabine wählt E die Etage; unterwegs ist E der rote Knopf — er antwortet nur, wenn sie feststeckt)
      if (inKabineIch()) {
        const af = aufzugR.standBei(aufzugZ, Date.now() + partyVersatz).fahrt;
        if (!af) opts.onAufzug?.(meineEbene);
        else if (aufzugR.fahrtStand(af, Date.now() + partyVersatz)?.phase === "steckt") opts.onAufzugNotruf?.();
        return;
      }
      if (radVon.has(ich) || schiessIch || geisterVon.has(ich)) return;
      // jemand hat einen gefragt (Umarmen, High five, Küsschen): E macht mit — das geht allem anderen vor
      if (frageOffen) opts.onJa?.();
      else if (geraetAktion()) return;
      else if (!vonVorn() && !foto) {
        // von vorn zeigt die Bildmitte auf einen selbst, nicht auf Pult oder Bar
        const z = zielIm(true);
        if (z?.mix) mixBenutze(z, "e"); // (Runde 82: E gedrückt halten an der Mixstation)
        else benutze(z);
      }
      return;
    }
    // C halten: sich von vorne ansehen
    if (taste === "c") {
      vornTaste = true;
      return;
    }
    if (taste === "g" && !e.repeat) {
      e.preventDefault();
      opts.onTanzRad?.();
      return;
    }
    // J: Stimm-Rad (Runde 86 — die Stimm-Effekte vom Startbildschirm des Tablets auf eine eigene Taste)
    if (taste === "j" && !e.repeat) {
      e.preventDefault();
      opts.onStimmRad?.();
      return;
    }
    // P: pfeifen beim Verstecken im Dunkeln (nur wer versteckt ist, während gesucht wird — der Server prüft)
    if (taste === "p" && !e.repeat && versteck.leise(ich)) {
      opts.onPfeifen?.();
      return;
    }
    // F: die Sache in der Hand benutzen (Tröte, Konfetti-Kanone)
    if (taste === "f" && !e.repeat) {
      // Marshmallow (Dach, Runde 55): an der Feuerschale F halten = rösten, kurz drücken oder weg vom Feuer = essen
      if (marshVon.has(ich)) {
        if (amFeuer()) {
          fHalt = performance.now();
          opts.onMarsh?.("halten");
        } else opts.onMarsh?.("essen");
        return;
      }
      if (DING_BENUTZBAR.has(teileVon.get(ich)?.ding)) opts.onDing?.();
      return;
    }
    // K: sich übergeben (nur auf eigenen Wunsch — der Server sagt, ob einem schlecht genug ist)
    if (taste === "k" && !e.repeat) {
      opts.onKotzen?.();
      return;
    }
    // Q: ein Schluck aus dem Glas in der Hand
    if (taste === "q" && !e.repeat) {
      if (glasVon.has(ich)) opts.onSchluck?.();
      return;
    }
    // R (Runde 60): den Trichter wieder wegstecken — er geht nur zu zweit, und allein wurde man ihn nicht mehr los
    // (X ist die Durchsage des DJs)
    if (taste === "r" && !e.repeat) {
      // (Runde 82: hinter der Bar kippt R das Glas an der Mixstation weg)
      if (schichtIch()) {
        mixWegkippen();
        return;
      }
      if (glasVon.get(ich)?.art === "trichter" && !glasVon.get(ich).leer) opts.onTrichterWeg?.();
      return;
    }
    // H (Runde 49): am Boden hinsetzen, noch einmal: hinlegen, noch einmal: aufstehen
    if (taste === "h" && !e.repeat) {
      const jetzt = haltungVon.get(ich) || null;
      // (Runde 73: beim Verstecken im Bällebad nicht abtauchen — gleich obenauf treiben)
      if (jetzt === null && versteck.versteckt(ich) && meineEbene === EBENE.saal && imBaellebad(meinOrt.x, meinOrt.z)) {
        opts.onHinweis?.("Beim Verstecken kannst du im Bällebad nicht abtauchen. Du treibst obenauf.");
        opts.onHaltung?.("liegt");
        return;
      }
      opts.onHaltung?.(jetzt === null ? "sitzt" : jetzt === "sitzt" ? "liegt" : null);
      return;
    }
    if (taste === "l" && !e.repeat) {
      opts.onStab?.(); // Leuchtstäbe in die Hand nehmen oder wegstecken
      return;
    }
    if (taste === "v" && !e.repeat) {
      setAbstand(abstand > 0 ? 0 : abstandMerk);
      return;
    }
    // Leertaste: springen (gehalten: nach dem Landen gleich wieder)
    if (taste === " ") {
      e.preventDefault();
      // Schießbude (Runde 59): die Leertaste schießt
      if (schiessIch) {
        if (!e.repeat) schuss();
        return;
      }
      // am Flipper: die Leertaste zieht den Abzug (gehalten), nach dem Spiel beginnt sie ein neues
      if (geraetVon.get(ich)?.art === "flipper") {
        if (!e.repeat && flipperSpiel?.ende) flipperSpiel = neuesFlipperSpiel();
        else sprungTaste = true;
        return;
      }
      // am Billardtisch: gehalten lädt die Kraft (wie die Maustaste)
      if (geraetVon.get(ich)?.art === "billard") {
        sprungTaste = true;
        return;
      }
      // an einem Gerät im Spaßraum: werfen, fallen lassen, schießen (statt springen)
      if (!e.repeat && geraetAktion()) return;
      if (dartsIch !== null || geraetVon.has(ich)) return;
      if (haltungVon.has(ich) || bjSass) return; // (am Boden sitzend oder liegend springt man nicht — eine Lauftaste steht auf; am Blackjack-Tisch genauso)
      // auf dem Bett springt man nicht — gefesselt rüttelt man an den Handschellen (jeder Tastendruck ein Ruck)
      if (bettVon.has(ich)) {
        if (!e.repeat && fesselVon.has(ich)) opts.onRuetteln?.();
        return;
      }
      sprungTaste = true;
      return;
    }
    // 1 bis 4: Geste zu zweit mit der Person im Fadenkreuz (Umarmen, High five, Küsschen; Klaps nur bei Riesen-Hintern)
    if ((taste === "1" || taste === "2" || taste === "3" || taste === "4") && !e.repeat) {
      const z = vonVorn() || foto ? null : zielIm(true);
      const geste = ZWEI[Number(taste) - 1];
      if (z?.person !== undefined && (!geste.nurPo || teileVon.get(z.person)?.po)) opts.onZwei?.(geste.id, z.person);
      return;
    }
    // B: vom Döner abbeißen
    if (taste === "b" && !e.repeat) {
      if (doenerVon.get(ich) > 0) opts.onDoener?.("biss");
      return;
    }
    // Enter: etwas sagen (Sprechblase über dem Kopf)
    if (taste === "enter" && !e.repeat) {
      e.preventDefault();
      opts.onSagen?.();
      return;
    }
    const was = TASTEN[taste];
    if (was) {
      tasten.add(was);
      if (taste.startsWith("arrow")) e.preventDefault();
    }
  }
  function tasteHoch(e) {
    if (e.key.toLowerCase() === "c") vornTaste = false;
    if (e.key.toLowerCase() === "e") mixLoslassen("e");
    // Marshmallow: F losgelassen — kurz gedrückt heißt essen, lang heißt „aus dem Feuer nehmen“
    if (e.key.toLowerCase() === "f" && fHalt !== null) {
      const kurz = performance.now() - fHalt < 280;
      fHalt = null;
      opts.onMarsh?.(kurz ? "essen" : "los");
    }
    if (e.key === " ") sprungTaste = false;
    const was = TASTEN[e.key.toLowerCase()];
    if (was) tasten.delete(was);
  }
  const onBlur = () => {
    mixLoslassen("alle");
    if (fHalt !== null) {
      fHalt = null;
      opts.onMarsh?.("los");
    }
    tasten.clear();
    vornTaste = false;
    sprungTaste = false;
  };
  /** Mausrad: hinein bis in die Ich-Sicht, hinaus hinter die Figur. */
  function onRad(e) {
    if (pausiert || anprobe) return;
    e.preventDefault();
    if (e.deltaY > 0) setAbstand(abstand === 0 ? ABSTAND.nah : abstand * 1.16 + 0.15);
    else if (e.deltaY < 0) setAbstand(abstand <= ABSTAND.nah + 0.05 ? 0 : Math.max(ABSTAND.nah, abstand / 1.16 - 0.15));
  }
  canvas.addEventListener("wheel", onRad, { passive: false });
  document.addEventListener("pointerlockchange", onSperre);
  document.addEventListener("mousemove", onMaus);
  canvas.addEventListener("pointerdown", onRunter);
  canvas.addEventListener("contextmenu", onKontext);
  canvas.addEventListener("pointermove", onBewegt);
  canvas.addEventListener("pointerup", onHoch);
  canvas.addEventListener("pointercancel", onHoch);
  window.addEventListener("keydown", tasteRunter);
  window.addEventListener("keyup", tasteHoch);
  window.addEventListener("blur", onBlur);

  /** Abstand der Kamera zur Figur setzen: 0 (oder zu nah) = Ich-Sicht, sonst von hinten. Meldet die Änderung. */
  function setAbstand(a, melden = true) {
    const neu = a < ABSTAND.nah ? 0 : Math.min(ABSTAND.weit, a);
    if (neu === abstand) return;
    // aus der Ich-Sicht heraus: die Kamera fährt von der Figur weg, statt hinter ihr aufzutauchen
    if (abstand === 0) {
      abstandIst = 0.8;
    }
    abstand = neu;
    if (neu > 0) abstandMerk = neu;
    ansicht = neu > 0 ? "folge" : "ich";
    if (melden) opts.onAnsicht?.(ansicht, abstandMerk);
  }
  function setAnsicht(a) {
    setAbstand(a === "folge" ? abstandMerk : 0, false);
  }
  function setPause(an) {
    pausiert = !!an;
    if (pausiert) {
      mixLoslassen("alle");
      tasten.clear();
      vornTaste = false; // das Loslassen der Taste käme im Fenster nicht mehr an
      // ein Fenster braucht den Zeiger: die gefangene Maus freigeben (ohne dass dabei das Menü aufgeht)
      mausFrei();
    }
  }

  // ── Größe ──
  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  /** Bildschirmpunkt eines Ankers („person:ID“ = über dem Kopf) oder null, wenn er hinter der Kamera liegt. */
  function bildschirm(key) {
    const f = key === "npc:bar" ? keeper : key === "npc:tuer" ? steher : key === "npc:doener" ? doenerMann : figuren.get(Number(key.split(":")[1]));
    if (!f) return null;
    // der eine schwebt, der andere nicht: dazwischen liegt die Tanzfläche — das Schild schiene sonst durch sie hindurch
    if (Math.abs((f.hoch || 0) - meinBoden) > 2.5) return null;
    if (spiegel && f.id !== ich) return null; // vor dem Spiegel der Umkleide sieht man nur sich
    // Aufzug: durch die geschlossene Kabinentür scheint kein Schild — weder hinein noch hinaus
    if (f.id !== ich) {
      const fDrin = f.id !== undefined && figurInKabineZu(f);
      const ichDrin = kabineZu();
      if ((fDrin || ichDrin) && !(fDrin && ichDrin && (f.ebene || 0) === meineEbene)) return null;
    }
    if (f.imUfo) return null; // (an Bord des Ufos: kein Schild über der leeren Stelle)
    // Illusionswürfel: durch die Wand scheint kein Schild — weder hinein noch hinaus
    // (Barkeeper, Türsteher und Dönermann stehen immer draußen)
    // (schon ab 40 % Wandhöhe: Die Schilder hängen auf 2,9 m, die Wand steht dann auf 2,7 m)
    if (wf && wf.wand > 0.4 && f.id !== ich && (f.id === undefined ? wuerfelInnen() : wuerfelSeite(f) !== wuerfelInnen())) return null;
    // (beide draußen, der Kasten steht dazwischen: auch dann scheint kein Schild hindurch)
    if (wf && wf.wand > 0.4 && f.id !== ich && meineEbene === EBENE.saal && (f.ebene || 0) === EBENE.saal && !wuerfelInnen() && wuerfelSchnitt(meinOrt.x, meinOrt.z, f.x, f.z, -0.1) < 1) return null;
    // an einem Gerät im Spaßraum ist die eigene Figur ausgeblendet — ihr Schild hinge sonst mitten im Bild
    if (f.id === ich && (geraetVon.has(ich) || dartsIch !== null)) return null;
    // drinnen und draußen: das Schild schiene durch die Wand — nur wer nah an der Tür dazwischen steht, bleibt beschriftet
    if (zoneBei(f.x, f.z) !== zoneBei(meinOrt.x, meinOrt.z) && Math.hypot(f.x - meinOrt.x, f.z - meinOrt.z) > 6) return null;
    // (der Anbau rechts neben der Bar zählt in zoneBei zum Saal: dort nach Räumen — nur durch die Tür bzw. den Vorhang, Runde 59)
    if ((imAnbau(f.x, f.z) || imAnbau(meinOrt.x, meinOrt.z)) && !erreichbar({ x: meinOrt.x, z: meinOrt.z, ebene: EBENE.saal }, { x: f.x, z: f.z })) return null;
    // zwischen Untergeschoss und dem Rest liegt der Boden: keine Namen hindurch
    if (f.id !== ich && ((f.ebene || 0) === EBENE.keller) !== (meineEbene === EBENE.keller)) return null;
    // Geisterbahn (Runde 71): aus dem Haus und unter der Wiese scheint kein Schild hinaus und keins hinein — nur wer im selben Wagen sitzt
    if (f.id !== ich && (geisterDrin(f.id) || geisterDrin(ich)) && geisterVon.get(f.id)?.ab !== geisterVon.get(ich)?.ab) return null;
    // Achterbahn: weit weg vom Saal sieht man nur die Namen derer, mit denen man fährt (oder die, die im Saal blieben)
    if (zugFern && !!f.imZug !== !!figuren.get(ich)?.imZug) return null;
    // (wer getragen wird oder durch die Luft fliegt, ist nicht dort, wo er zuletzt stand: das Schild folgt dem Körper)
    const plus = f.schildPlus || 0; // (Runde 75: Höllenfürst — Hörner und Krone ragen übers Schild hinaus)
    if (f.schildAmHalter) tmpV.set(f.holder.position.x, f.holder.position.y + 1.2 + plus, f.holder.position.z).project(camera);
    else if (f.imZug) tmpV.set(f.x, KOPF + plus + (f.hoch || 0) + (f.luft || 0), f.z).applyMatrix4(zugM).project(camera);
    else if (f.aufKipp && fl?.kipp) kippAuf(tmpV.set(f.x, KOPF + plus + (f.hoch || 0) + (f.luft || 0), f.z)).project(camera);
    else tmpV.set(f.x, KOPF + plus + (f.hoch || 0) + (f.luft || 0) + (f.tauch || 0), f.z).project(camera);
    if (tmpV.z > 1 || tmpV.z < -1) return null;
    return { x: (tmpV.x * 0.5 + 0.5) * canvas.clientWidth, y: (-tmpV.y * 0.5 + 0.5) * canvas.clientHeight };
  }

  // ── Kater-Brille ──
  // Das fertige Bild noch einmal halb durchsichtig und versetzt darüber: eine zweite Leinwand über dem Spielbild, in die
  // gleich nach dem Zeichnen das Spielbild kopiert wird (halbe Auflösung — das zweite Bild ist ohnehin unscharf).
  let geist = null;
  function doppelt(staerke, time) {
    if (staerke <= 0) {
      if (geist) geist.style.display = "none";
      return;
    }
    if (!geist) {
      geist = document.createElement("canvas");
      geist.setAttribute("aria-hidden", "true");
      geist.className = "pk-doppelt";
      canvas.parentElement?.insertBefore(geist, canvas.nextSibling);
    }
    const b = canvas.clientWidth;
    const h = canvas.clientHeight;
    const gb = Math.max(1, Math.round(b / 2));
    const gh = Math.max(1, Math.round(h / 2));
    if (geist.width !== gb || geist.height !== gh) {
      geist.width = gb;
      geist.height = gh;
    }
    const s = geist.style;
    s.display = "";
    s.left = `${canvas.offsetLeft}px`;
    s.top = `${canvas.offsetTop}px`;
    s.width = `${b}px`;
    s.height = `${h}px`;
    s.opacity = String(0.45 * staerke);
    // das zweite Bild wandert langsam, liegt aber nie auf dem ersten (sonst sähe man kurz wieder einfach)
    s.transform = `translate(${Math.round((24 + Math.sin(time * 0.7) * 10) * (0.4 + 0.6 * staerke))}px, ${Math.round(Math.cos(time * 0.53) * 8 * staerke)}px)`;
    const c = geist.getContext("2d");
    c.clearRect(0, 0, gb, gh);
    c.drawImage(canvas, 0, 0, gb, gh);
  }

  // ── Bildschleife ──
  const clock = new THREE.Clock();
  let raf = 0;
  let bild = 0;
  let sichtJetzt = null; // sichtOrt() dieses Bilds (Leistung: was verdeckt ist, wird nicht gezeichnet und nicht bewegt)

  const raeumGlas = (g) => {
    g.group.removeFromParent();
    g.group.traverse((o) => {
      // (der Schein um den Hausdrink ist ein Sprite mit eigener Textur)
      if (o.isSprite) {
        o.material.map?.dispose();
        o.material.dispose();
      }
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.dispose();
    });
  };
  /**
   * Das Glas in der rechten Hand: gebaut, sobald die Figur eines hat, neu bei einem anderen Getränk; der Füllstand
   * folgt den Schlucken. → das Glas oder null.
   */
  function glasAn(f) {
    const g = glasVon.get(f.id);
    // (neu auch bei einer anderen Cocktail-Sorte — Barkeeper-Schicht, Runde 78)
    if ((g?.art || null) !== (f.glas?.art || null) || (g ? glasSorte(g.art, g.sorte) : null) !== (f.glas?.sorte ?? null)) {
      if (f.glas) raeumGlas(f.glas);
      f.glas = g ? baueGlas(g.art, g.sorte) : null;
      if (f.glas) f.av.hands[1].add(f.glas.group); // linke Hand: die rechte hält die Party-Sache
    }
    if (f.glas) {
      f.glas.setze(g.rest / GETRAENKE[g.art].schlucke);
      f.glas.leuchte?.(zeitJetzt, saal.technik.spielt ? saal.technik.takt - taktRueckstand : null);
    }
    return f.glas;
  }
  // das eigene Glas in der Ich-Sicht: hängt an der Kamera (die eigene Figur ist dort ausgeblendet)
  let sichtGlas = null;
  function glasInSicht() {
    const g = glasVon.get(ich);
    const art = g && ichSicht() && !tabletVon.has(ich) && !schiessIch ? g.art : null; // (an der Schießbude hält man das Gewehr)
    const sorte = art ? glasSorte(art, g.sorte) : null;
    if (art !== (sichtGlas?.art || null) || sorte !== (sichtGlas?.sorte ?? null)) {
      if (sichtGlas) {
        raeumGlas(sichtGlas);
        sichtGlas.halter.removeFromParent();
      }
      sichtGlas = art ? baueGlas(art, sorte) : null;
      if (sichtGlas) {
        sichtGlas.halter = new THREE.Group();
        sichtGlas.halter.scale.setScalar(0.62);
        sichtGlas.halter.add(sichtGlas.group);
        camera.add(sichtGlas.halter);
      }
    }
    if (!sichtGlas) return;
    sichtGlas.setze(g.rest / GETRAENKE[g.art].schlucke);
    sichtGlas.leuchte?.(zeitJetzt, saal.technik.spielt ? saal.technik.takt - taktRueckstand : null);
    // beim Schluck wandert es zur Bildmitte und kippt zum Mund
    const schluck = trinkt.get(ich) || 0;
    const lang = trinkLang.get(ich) || TRINK_S;
    const p = schluck > 0 ? Math.min(1, (lang - schluck) / 0.35, schluck / 0.35) : 0;
    const w = p * p * (3 - 2 * p);
    if (art === "trichter" && schluck > 0) sichtGlas.setze(schluck / lang); // er läuft leer, solange man trinkt
    sichtGlas.halter.position.set(lerp(-0.36, -0.05, w), lerp(-0.4, -0.2, w), -0.62);
    sichtGlas.halter.rotation.x = w * 0.95;
  }

  // der eigene Döner in der Ich-Sicht: hängt wie das Glas an der Kamera, rechts unten; beim Biss kommt er zum Mund.
  // (Bis 25.11.2026 fehlte das: In der Ich-Sicht ist die eigene Figur ausgeblendet — der Döner war dann einfach weg.)
  let sichtDoener = null;
  let sichtDoenerKey = null; // (Runde 84) was gerade an der Kamera hängt: "doener" oder Art und Sorte
  let sichtSpeise = null; // (Runde 84) Zuckerwatte oder Crêpe: { setze(anteil) }
  function doenerInSicht() {
    const an = doenerVon.has(ich) && ichSicht() && !tabletVon.has(ich);
    const sp = speiseVon.get(ich) || null;
    const key = speiseKey(sp);
    if (an && sichtDoener && sichtDoenerKey !== key) {
      entsorgeSpeise({ group: sichtDoener });
      sichtDoener = null;
    }
    if (an && !sichtDoener) {
      sichtDoener = new THREE.Group();
      sichtDoener.scale.setScalar(0.62);
      sichtSpeise = sp ? baueSpeiseHand(sp) : null;
      sichtDoener.add(sichtSpeise ? sichtSpeise.group : baueDoenerHand());
      sichtDoenerKey = key;
      camera.add(sichtDoener);
    }
    if (sichtDoener) sichtDoener.visible = an;
    if (!an) return;
    if (sichtSpeise && sp) sichtSpeise.setze((doenerVon.get(ich) || 0) / BUDEN_ESSEN[sp.art].bisse);
    const biss = isst.get(ich) || 0;
    const p = biss > 0 ? Math.min(1, (ESS_S - biss) / 0.25, biss / 0.25) : 0;
    const w = p * p * (3 - 2 * p);
    sichtDoener.position.set(lerp(0.36, 0.05, w), lerp(-0.44, -0.3, w), -0.62);
    sichtDoener.rotation.x = w * 0.45;
  }

  // der eigene Marshmallow in der Ich-Sicht (Dach, Runde 55): rechts unten im Bild; über dem Feuer nach vorn gestreckt
  let sichtMarsh = null;
  function marshInSicht(time) {
    const m = marshVon.get(ich);
    const an = !!m && ichSicht() && !fernrohr && !tabletVon.has(ich);
    if (an && !sichtMarsh) {
      sichtMarsh = baueMarshSpiess();
      sichtMarsh.g.scale.setScalar(0.7);
      camera.add(sichtMarsh.g);
    }
    if (sichtMarsh) sichtMarsh.g.visible = an;
    if (!an) return;
    sichtMarsh.faerben(marshRoest(m, Date.now() + partyVersatz), !!m.halt, time);
    sichtMarsh.g.position.set(0.32, m.halt ? -0.36 : -0.48, m.halt ? -0.55 : -0.62);
    sichtMarsh.g.rotation.set(0, Math.PI, 0); // (im Bild der Kamera zeigt −z nach vorn: der Stab kippt von +y dorthin)
  }

  // die eigene Kippe in der Ich-Sicht: zwischen den Fingern rechts unten; beim Ziehen (F) kommt sie zum Mund, glüht auf,
  // und kurz darauf zieht der Rauch vor einem weg. (Wie beim Döner fehlte das bis 25.11.2026.)
  let sichtKippe = null;
  function kippeInSicht(time) {
    const rest = nutzt.get(ich) || 0;
    const hat = teileVon.get(ich)?.ding === DING.kippe && ichSicht() && !tabletVon.has(ich);
    const an = hat && (!doenerVon.has(ich) || rest > 0); // mit Döner in der Hand sieht man sie nur beim Ziehen
    if (hat && !sichtKippe) {
      const g = new THREE.Group();
      const stab = new THREE.Group();
      stab.rotation.set(-1.15, 0, 0.35);
      const stueck = (r, h, y, farbe) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false }));
        m.position.y = y;
        stab.add(m);
        return m;
      };
      stueck(0.011, 0.05, 0.025, "#b07a34");
      stueck(0.011, 0.12, 0.11, "#d9d4c8");
      const glut = stueck(0.0115, 0.02, 0.18, "#ff6a1f");
      g.add(stab);
      const wolken = [0, 1, 2].map(() => {
        const w = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: "#c9ccd6", transparent: true, opacity: 0, depthWrite: false }));
        w.visible = false;
        camera.add(w);
        return w;
      });
      camera.add(g);
      sichtKippe = { g, glut, wolken, zugAb: -1e9, zog: false };
    }
    if (!sichtKippe) return;
    const k = sichtKippe;
    k.g.visible = an;
    if (rest > 0 && !k.zog) k.zugAb = time;
    k.zog = rest > 0;
    const p = rest > 0 ? Math.min(1, (NUTZ_S - rest) / 0.2, rest / 0.25) : 0;
    const w = p * p * (3 - 2 * p);
    k.g.position.set(lerp(0.3, 0.04, w), lerp(-0.34, -0.17, w), lerp(-0.6, -0.42, w));
    const t = time - k.zugAb;
    k.glut.material.color.set(t > 0 && t < 0.8 ? "#ffd27a" : "#ff6a1f");
    k.wolken.forEach((wolke, i) => {
      const s = (t - 1.0 - i * 0.22) / 1.7; // 0 … 1: so weit ist diese Wolke
      wolke.visible = hat && s > 0 && s < 1;
      if (!wolke.visible) return;
      wolke.position.set((i - 1) * 0.06 * s, -0.2 + 0.16 * s, -0.5 - s * 0.9);
      wolke.scale.setScalar(0.4 + s * 2.4);
      wolke.material.opacity = 0.34 * (1 - s) * Math.min(1, s * 8);
    });
  }

  /** Was man einer Figur ansieht: rote Wangen und Nase, Bemalung, „Zzz“ im Schlaf, Bläschen bei viel Rausch. */
  function gesicht(f, suff, time, pennt) {
    if (suff > 0.8 || f.wangen) {
      f.wangen ||= baueWangen(f.av.kopf);
      f.wangen.setze((suff - 0.8) / 2.4, suff >= 3);
    }
    const flecken = kussVon.get(f.id) || 0;
    if (flecken || f.kuss) {
      f.kuss ||= baueKuss(f.av.kopf);
      f.kuss.setze(flecken);
    }
    const motive = gemaltVon.get(f.id);
    if (motive || f.bemalung) {
      f.bemalung ||= baueBemalung(f.av.kopf);
      f.bemalung.setze(motive || []);
    }
    const art = pennt ? "z" : suff >= 4 ? "blase" : null;
    if (art || f.schweber) {
      f.schweber ||= baueSchweber(f.holder);
      f.schweber.zeige(art, time, f.id * 0.37, sitzVon.has(f.id) ? 1.85 : haltungVon.get(f.id) === "sitzt" ? 1.5 : haltungVon.get(f.id) === "liegt" ? 0.9 : 2.3);
    }
  }

  /**
   * Wo der Mund einer Figur ist — im Raum, in dem ihre Hände gesetzt werden (für alles, was man zum Mund führt:
   * Kippe, Döner). Gerechnet aus dem Kopf, nicht geschätzt: so stimmt es auch im Sitzen, gebückt und mit dickem Bauch.
   */
  const mundV = new THREE.Vector3();
  function mundOrt(f, hand) {
    mundV.set(0, -0.17, 0.42);
    f.av.kopf.localToWorld(mundV);
    return hand.parent.worldToLocal(mundV);
  }

  /** Tablet (vor der Brust) einer Figur, beim ersten Gebrauch gebaut. */
  // Tablet in der Hand (Runde 65, Nutzer 2.12.2026): Der Schirm zeigt den Startbildschirm des Menüs (../tabletLook.js) —
  // ein Bild für alle Figuren, jede Minute mit der Uhrzeit neu gemalt. Gehäuse, Form und Material teilen sich alle.
  const handTab = (() => {
    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = 332;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    // (die Oberkante des Bilds liegt auf der Seite weg vom Körper — wer hinter der Figur steht, sieht es aufrecht)
    tex.center.set(0.5, 0.5);
    tex.rotation = Math.PI;
    let minute = -1;
    const male = () => {
      const d = new Date();
      if (d.getMinutes() === minute) return;
      minute = d.getMinutes();
      maleHandTablet(cv.getContext("2d"), cv.width, cv.height, `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
      tex.needsUpdate = true;
    };
    male();
    return {
      male,
      plattenGeo: new THREE.BoxGeometry(0.64, 0.03, 0.44),
      schirmGeo: new THREE.PlaneGeometry(0.57, 0.37),
      gehaeuse: new THREE.MeshStandardMaterial({ color: "#16161c", roughness: 0.5 }),
      // selbstleuchtend wie ein Bildschirm, etwas gedämpft (sonst wirkt er im dunklen Saal wie eine Lampe)
      bild: new THREE.MeshBasicMaterial({ map: tex, color: "#d6d6dc", toneMapped: false }),
      tex,
    };
  })();
  function requisiten(f) {
    if (f.tab) return;
    const [re] = f.av.hands;
    f.tab = new THREE.Group();
    const platte = new THREE.Mesh(handTab.plattenGeo, handTab.gehaeuse);
    const schirm = new THREE.Mesh(handTab.schirmGeo, handTab.bild);
    schirm.rotation.x = -Math.PI / 2;
    schirm.position.y = 0.017;
    f.tab.add(platte, schirm);
    // vor der Brust, der Schirm zum eigenen Gesicht gekippt (von vorn sieht man die dunkle Rückseite)
    f.tab.position.set(0.03, 1.18, 0.78);
    f.tab.rotation.x = -0.8;
    f.tab.visible = false;
    re.parent.add(f.tab);
  }

  /**
   * Hände, Neigen und Schwanken einer Figur: Tablet halten und darauf tippen, das Glas halten und daraus trinken, in
   * die Chips greifen, betrunken wanken, sich übergeben, auf dem Sofa schlafen. Vor av.update rufen — der Arm zieht
   * sich dann zur gesetzten Hand. Die Ruhelage muss exakt stehen, sonst bleibt der Arm gestreckt (blobRig.js);
   * deshalb merkt sich die Figur je Hand, ob sie gesetzt war.
   */
  function haltung(f, dt, time, suff, serverJetzt, pennt) {
    const hatTablet = tabletVon.has(f.id) && !f.geht;
    // Der DJ hinter seinem Pult hält kein Tablet: Er arbeitet an den Knöpfen und Reglern (Nutzer 24.11.2026)
    const mischt = hatTablet && f.id === saal.technik.stand.dj && f.x > DJ_ZONE.x0 && f.x < DJ_ZONE.x1 && f.z > DJ_ZONE.z0 && f.z < DJ_ZONE.z1;
    let stoss = stoesst.get(f.id) || 0;
    if (stoss > 0) {
      stoss = Math.max(0, stoss - dt);
      if (stoss > 0) stoesst.set(f.id, stoss);
      else stoesst.delete(f.id);
    }
    let schluck = trinkt.get(f.id) || 0;
    if (schluck > 0) {
      schluck = Math.max(0, schluck - dt);
      if (schluck > 0) trinkt.set(f.id, schluck);
      else {
        trinkt.delete(f.id);
        if (glasVon.get(f.id)?.leer) glasVon.delete(f.id); // der letzte Schluck ist getan: das Glas ist weg
      }
    }
    let biss = isst.get(f.id) || 0;
    if (biss > 0) {
      biss = Math.max(0, biss - dt);
      if (biss > 0) isst.set(f.id, biss);
      else isst.delete(f.id);
    }
    const glas = glasAn(f);
    if (hatTablet && !mischt) requisiten(f);
    const [re, li] = f.av.hands;
    // Marshmallow am Spieß in der rechten Hand (Dach, Runde 55): bräunt, solange er über dem Feuer ist
    if (marshVon.has(f.id) || f.marsh) {
      if (!f.marsh) {
        f.marsh = baueMarshSpiess();
        re.add(f.marsh.g);
      }
      const m = marshVon.get(f.id);
      f.marsh.g.visible = !!m;
      if (m) f.marsh.faerben(marshRoest(m, Date.now() + partyVersatz), !!m.halt, time);
    }
    // Döner in der rechten Hand: da, solange Bisse übrig sind — und bis der letzte Biss getan ist
    // (Runde 84: oder Zuckerwatte bzw. Crêpe von den Buden der Festwiese — speiseVon sagt, was; neu gebaut, wenn es
    // wechselt; die Wolke schrumpft und der Crêpe wird kürzer mit jedem Biss)
    if (doenerVon.has(f.id) || f.doener) {
      if (doenerVon.get(f.id) === 0 && !isst.has(f.id)) {
        doenerVon.delete(f.id);
        speiseVon.delete(f.id);
      }
      const sp = speiseVon.get(f.id) || null;
      const key = speiseKey(sp);
      if (f.doener && doenerVon.has(f.id) && f.doenerKey !== key) {
        entsorgeSpeise({ group: f.doener });
        f.doener = null;
      }
      if (!f.doener && doenerVon.has(f.id)) {
        f.doenerDing = sp ? baueSpeiseHand(sp) : null;
        f.doener = f.doenerDing ? f.doenerDing.group : baueDoenerHand();
        f.doenerKey = key;
        re.add(f.doener);
      }
      if (f.doener) {
        f.doener.visible = doenerVon.has(f.id);
        if (f.doenerDing && sp && f.doener.visible) f.doenerDing.setze((doenerVon.get(f.id) || 0) / BUDEN_ESSEN[sp.art].bisse);
      }
    }
    // Aufteilung: Die rechte Hand hält die Party-Sache (Tröte, Ballon …) und greift in die Chips; die linke hält das
    // Glas. (Bis 24.11. war es umgekehrt — der Nutzer wollte die Sachen rechts.)
    // rechte Hand: mischen, aufs Tablet tippen, die Sache benutzen, Chips zum Mund
    let reAn = true;
    if (mischt) {
      // am Pult: die Hand dreht an den Knöpfen der Leiste und greift immer wieder nach vorn zum Player
      const vor = Math.sin(time * 0.7 + f.id) > 0.55 ? 1 : 0;
      re.position.set(-0.34 + Math.sin(time * 1.9 + f.id) * 0.14, 1.0 + Math.abs(Math.sin(time * 6.2)) * 0.035 + vor * 0.06, 0.6 + vor * 0.34);
    } else if (hatTablet) {
      // tippen: die Hand wandert über den Schirm und stößt immer wieder kurz darauf
      re.position.set(-0.06 + Math.sin(time * 5.3 + f.id) * 0.12, 1.3 + Math.sin(time * 3.7 + f.id) * 0.05 - Math.max(0, Math.sin(time * 12.4)) * 0.04, 0.6);
    } else if (marshVon.get(f.id)?.halt) {
      // Marshmallow ins Feuer halten: der Arm streckt den Spieß nach vorn
      re.position.set(-0.24, 1.06 + Math.sin(time * 3 + f.id) * 0.02, 0.98);
    } else if (nutzt.get(f.id) > 0) {
      // die Sache in der Hand benutzen: die Tröte an den Mund, die Kanone über den Kopf
      const rest = Math.max(0, nutzt.get(f.id) - dt);
      if (rest > 0) nutzt.set(f.id, rest);
      else nutzt.delete(f.id);
      const p = Math.min(1, (NUTZ_S - rest) / 0.2, rest / 0.25);
      const w = p * p * (3 - 2 * p);
      if (teileVon.get(f.id)?.ding === DING.kippe) {
        // Kippe: der Filter kommt an die Lippen (er sitzt gut 13 cm über und 8 cm vor der Hand)
        const m = mundOrt(f, re);
        re.position.set(lerp(HAND_RUHE[0].x, m.x, w), lerp(HAND_RUHE[0].y, m.y - 0.13, w), lerp(HAND_RUHE[0].z, m.z - 0.04, w));
      } else if (teileVon.get(f.id)?.ding === DING.troete) re.position.set(lerp(-0.5, -0.1, w), lerp(0.98, 1.36, w), 0.5);
      else if (teileVon.get(f.id)?.ding === DING.peitsche) {
        // Peitsche: über die Schulter ausholen, nach vorn unten schnalzen, kurz halten, zurück
        const t = NUTZ_S - rest;
        const aus = Math.min(1, t / 0.2);
        const vor = Math.max(0, Math.min(1, (t - 0.2) / 0.1));
        const zur = Math.max(0, Math.min(1, (t - 0.55) / 0.4));
        tmpV.set(lerp(HAND_RUHE[0].x, -0.44, aus), lerp(HAND_RUHE[0].y, 1.95, aus), lerp(HAND_RUHE[0].z, -0.25, aus));
        tmpV.set(lerp(tmpV.x, -0.3, vor), lerp(tmpV.y, 1.12, vor), lerp(tmpV.z, 1.05, vor));
        re.position.set(lerp(tmpV.x, HAND_RUHE[0].x, zur), lerp(tmpV.y, HAND_RUHE[0].y, zur), lerp(tmpV.z, HAND_RUHE[0].z, zur));
      } else re.position.set(lerp(-0.5, -0.46, w), lerp(0.98, 1.85, w), lerp(0.5, 0.42, w));
    } else if (biss > 0) {
      const p = Math.min(1, (ESS_S - biss) / 0.25, biss / 0.25);
      const w = p * p * (3 - 2 * p);
      if (doenerVon.has(f.id)) {
        // Döner: das obere Ende (27 cm über der Hand) kommt an den Mund (Nutzer 25.11.2026: vorher blieb die Hand auf
        // Brusthöhe und es sah aus, als bisse man in die Luft)
        const m = mundOrt(f, re);
        re.position.set(lerp(HAND_RUHE[0].x, m.x, w), lerp(HAND_RUHE[0].y, m.y - 0.27, w), lerp(HAND_RUHE[0].z, m.z - 0.02, w));
      } else re.position.set(lerp(-0.42, -0.07, w), lerp(0.9, 1.42, w), lerp(0.75, 0.6, w));
    } else reAn = false;
    // linke Hand: Glas zum Mund, anstoßen, mischen, das Tablet halten oder das Glas vor sich halten
    let liAn = true;
    const trichter = glas?.art === "trichter";
    if (schluck > 0) {
      const lang = trinkLang.get(f.id) || TRINK_S;
      const p = Math.min(1, (lang - schluck) / 0.35, schluck / 0.35);
      const w = p * p * (3 - 2 * p);
      if (trichter) {
        // Trichter über den Kopf, der Schlauch hängt zum Mund; er läuft leer, solange man trinkt
        li.position.set(lerp(0.4, 0.1, w), lerp(1.08, 2.0, w), lerp(0.62, 0.56, w));
        glas.setze(schluck / lang);
      } else li.position.set(lerp(0.4, 0.08, w), lerp(1.08, 1.4, w), 0.62);
    } else if (stoss > 0 && glas) {
      // anstoßen: das Glas nach vorn oben strecken und kurz halten
      const p = Math.min(1, (ANSTOSS_S - stoss) / 0.22, stoss / 0.3);
      const w = p * p * (3 - 2 * p);
      li.position.set(lerp(0.4, 0.16, w), lerp(1.08, 1.62, w), lerp(0.62, 1.02, w));
    } else if (mischt) {
      const vor = Math.sin(time * 0.53 + f.id * 2) > 0.4 ? 1 : 0;
      li.position.set(0.3 + Math.sin(time * 1.4 + f.id * 3) * 0.16, 1.0 + Math.abs(Math.sin(time * 5.1 + 1)) * 0.035 + vor * 0.06, 0.6 + vor * 0.34);
    } else if (hatTablet) li.position.set(0.36, 1.16, 0.74);
    else if (glas) li.position.set(0.4, pennt ? 0.86 : 1.08, 0.62);
    else liAn = false;
    // Polonaise: beide Hände nach vorn auf die Schultern des Vordermanns (die linke nur, wenn sie kein Glas hält)
    if (folgtVon.has(f.id) && !hatTablet && !(schluck > 0)) {
      re.position.set(-0.3, 1.34, 0.86);
      reAn = true;
      if (!glas) {
        li.position.set(0.3, 1.34, 0.86);
        liAn = true;
      }
    }
    // Airhockey: die rechte Hand liegt vorn auf dem Schläger
    if (hockeyVon.has(f.id) && !hatTablet) {
      re.position.set(-0.22, 1.02, 0.95);
      reAn = true;
    }
    // Spaßraum: am Kicker beide Hände an den Griffen, am Greifautomaten rechts am Knüppel, links am Knopf
    const ger = geraetVon.get(f.id);
    if (ger && !hatTablet) {
      if (ger.art === "kicker") {
        const ruck = Math.sin(time * 9 + f.id) * 0.03;
        re.position.set(-0.5, 0.98 + ruck, 0.85);
        li.position.set(0.5, 0.98 - ruck, 0.85);
      } else if (ger.art === "lukas") {
        // Hau den Lukas: beide Hände am Stiel (rechts oben, links am Ende), der Hammer folgt dem Schwung
        const sw = lukasSchwung.get(f.id);
        const hl = hammerLage(sw ? lukasA(sw.t) : 0);
        if (!f.lukasHammer) {
          f.lukasHammer = saal.spass.lukas.hammer();
          re.parent.add(f.lukasHammer);
        }
        hammerRichtung.fromArray(hl.richtung);
        f.lukasHammer.position.fromArray(hl.griff);
        f.lukasHammer.quaternion.setFromUnitVectors(Y_ACHSE, hammerRichtung);
        re.position.fromArray(hl.griff).addScaledVector(hammerRichtung, 0.1);
        li.position.fromArray(hl.griff).addScaledVector(hammerRichtung, -0.12);
      } else if (ger.art === "flipper") {
        // die Finger an den Knöpfen links und rechts am Gehäuse
        re.position.set(-0.46, 0.92, 0.55);
        li.position.set(0.46, 0.92, 0.55);
      } else {
        re.position.set(-0.3, 0.95, 0.85);
        li.position.set(0.3, 0.95, 0.85);
      }
      reAn = true;
      liAn = true;
    }
    // Stange (Runde 79): die Hände greifen sie, wo die Kür es will (../stangenTanz.js) — die freie geht in die Ruhelage,
    // dann führt die Bewegung den Arm. (Lage und Drehung des Halters stehen schon: haltung kommt danach.)
    if (stangeVon.has(f.id) && f.stangeStand) {
      greifeStange(f.av, f.holder, f.stangeStand, stangeX(stangeVon.get(f.id)), STANGE.z, !!stangeVon.get(f.id), f.holder.position.y - FUSS);
      reAn = true;
      liAn = true;
    }
    // schwimmen: im Becken paddeln die Hände abwechselnd nach vorn
    if (f.imPool && f.geht && !reAn && !liAn) {
      const w = time * 6.5 + f.id;
      re.position.set(-0.45, 1.2 + Math.sin(w) * 0.16, 0.75 + Math.cos(w) * 0.3);
      li.position.set(0.45, 1.2 - Math.sin(w) * 0.16, 0.75 - Math.cos(w) * 0.3);
      reAn = true;
      liAn = true;
    }
    // Armdrücken: die rechten Hände treffen sich über der Tischmitte und kippen mit dem Stand zur Seite des Verlierers;
    // die linke stützt sich auf die Tischkante. (Maße im Saal, deshalb durch die Größe der Figur geteilt.)
    const armSeite = armVon.get(f.id);
    if (armSeite !== undefined) {
      const lage = armStand ? Math.max(-1, Math.min(1, armStand.st / ARM_ZIEL)) : 0; // > 0: Seite 0 drückt hinüber
      f.armLage = (f.armLage || 0) + (lage - (f.armLage || 0)) * Math.min(1, dt * 14);
      const zittert = armStand?.ph === "los" ? Math.sin(time * 43 + f.id) * 0.012 : 0;
      re.position.set((f.armLage * 0.36 * (armSeite ? -1 : 1) + zittert) / GROESSE, (ARM.hoch + 0.42 - FUSS - Math.abs(f.armLage) * 0.3) / GROESSE + HAND_TIEF, (ARM.ab - 0.02) / GROESSE);
      li.position.set(0.3, (ARM.hoch + 0.08 - FUSS) / GROESSE + HAND_TIEF, (ARM.ab - 0.38) / GROESSE);
      reAn = true;
      liAn = true;
    }
    // Trichter halten: beide Hände hoch zum Trichter des anderen, solange der trinkt
    const ht = halterVon.get(f.id);
    if (ht && armSeite === undefined && !stangeVon.has(f.id) && !sitzVon.has(f.id)) {
      re.position.lerpVectors(HAND_RUHE[0], HALTER_HAND[0], ht.p);
      li.position.lerpVectors(HAND_RUHE[1], HALTER_HAND[1], ht.p);
      reAn = true;
      liAn = true;
    }
    // Geste zu zweit: die Hände gehen aus der Ruhe zum anderen und zurück (zw.p läuft 0 → 1 → 0)
    const zw = zweiVon.get(f.id);
    if (zw && zw.solo && armSeite === undefined && !stangeVon.has(f.id)) {
      // Klaps: die rechte Hand holt über die Schulter aus und klatscht auf Hüfthöhe nach vorn (Treffer bei KLAPS.trifft)
      const t = zw.t;
      const K = KLAPS;
      if (t < K.ausholen[0]) re.position.copy(HAND_RUHE[0]);
      else if (t < K.ausholen[1]) re.position.lerpVectors(HAND_RUHE[0], KLAPS_HAND.oben, (t - K.ausholen[0]) / (K.ausholen[1] - K.ausholen[0]));
      else if (t < K.trifft) re.position.lerpVectors(KLAPS_HAND.oben, KLAPS_HAND.drauf, ((t - K.ausholen[1]) / (K.trifft - K.ausholen[1])) ** 2);
      else if (t < K.trifft + 0.18) re.position.copy(KLAPS_HAND.drauf);
      else re.position.lerpVectors(KLAPS_HAND.drauf, HAND_RUHE[0], Math.min(1, (t - K.trifft - 0.18) / 0.4));
      reAn = true;
    } else if (zw && armSeite === undefined && !stangeVon.has(f.id)) {
      const [zRe, zLi] = ZWEI_HAND[zw.art] || [];
      if (zRe) {
        re.position.lerpVectors(HAND_RUHE[0], zRe, zw.p);
        reAn = true;
      }
      if (zLi) {
        li.position.lerpVectors(HAND_RUHE[1], zLi, zw.p);
        liAn = true;
      }
    }
    // einen Schein werfen: der rechte Arm schnellt nach vorn oben
    let wurf = wirft.get(f.id) || 0;
    if (wurf > 0) {
      wurf = Math.max(0, wurf - dt);
      if (wurf > 0) wirft.set(f.id, wurf);
      else wirft.delete(f.id);
      if (!reAn) {
        re.position.lerpVectors(HAND_RUHE[0], WURF_HAND, Math.sin((1 - wurf / WURF_S) * Math.PI));
        reAn = true;
      }
    }
    // Razzia: Hände hoch, solange die Polizisten die Waffen ziehen (bis sie sich als Stripper zeigen)
    // (nur bei der Polizei — Feuerwehr und Schwestern haben ihre eigenen Abläufe)
    if ((razziaJetzt === "sturm" || razziaJetzt === "haende") && einsatz.art === "polizei") {
      const zittern = Math.sin(time * 9 + f.id) * 0.02;
      re.position.set(-0.42, 2.05 + zittern, 0.22);
      li.position.set(0.42, 2.05 - zittern, 0.22);
      reAn = true;
      liAn = true;
    }
    // hingefallen: beim Kippen fliegen die Arme hoch, liegend sind sie ausgebreitet
    const fa = faellt.get(f.id);
    if (fa) {
      const kippt = time - fa.ab < FALL.kipp;
      re.position.set(kippt ? -0.62 : -0.88, kippt ? 1.75 : 1.0, kippt ? 0.25 : 0.05);
      li.position.set(kippt ? 0.62 : 0.88, kippt ? 1.75 : 1.0, kippt ? 0.25 : 0.05);
      reAn = true;
      liAn = true;
    }
    // ans Bett gefesselt: beide Arme über dem Kopf, zu den Pfosten am Kopfende (beim Rütteln zerren sie daran)
    if (fesselVon.has(f.id) && bettVon.has(f.id)) {
      const zerr = ruettelt.has(f.id) ? Math.sin(time * 40) * 0.07 : 0;
      re.position.set(-0.55 + zerr, 1.62 - Math.abs(zerr), 0.08);
      li.position.set(0.55 - zerr, 1.62 - Math.abs(zerr), 0.08);
      reAn = true;
      liAn = true;
    }
    // am Andreaskreuz festgemacht: beide Hände oben in den Manschetten (die Lage kommt aus dem Kreuz selbst, ebenen.js
    // KREUZ); trifft die Peitsche, zerren sie kurz daran
    if (kreuzVon.has(f.id)) {
      const zerr = zuckt.has(f.id) ? Math.sin(time * 40) * 0.05 : 0;
      for (const [hand, s] of [[re, -1], [li, 1]]) {
        const m = kreuzManschette(s);
        hand.position.set((m.x - KREUZ.x) / GROESSE + s * zerr, (m.y - FUSS) / GROESSE + HAND_TIEF - Math.abs(zerr), (m.z - KREUZ.z) / GROESSE);
      }
      reAn = true;
      liAn = true;
    }
    // schwerelos im Weltraum (Achterbahn): Arme weit ausgebreitet, sie treiben langsam auf und ab
    if (f.imZug && schwebeAnteil() > 0.3 && !hatTablet) {
      const ph = time * 0.9 + f.id;
      re.position.set(-0.95, 1.55 + Math.sin(ph) * 0.25, 0.15);
      li.position.set(0.95, 1.55 - Math.sin(ph) * 0.25, 0.15);
      reAn = true;
      liAn = true;
    }
    // auf dem Bullen: die linke Hand am Griff, die rechte schwingt über dem Kopf wie beim Rodeo
    if (reiter && reiter.id === f.id) {
      const sw = time * 6.5 + f.id;
      re.position.set(-0.52 + Math.sin(sw) * 0.14, 1.95 + Math.cos(sw * 2) * 0.05, 0.08 + Math.cos(sw) * 0.14);
      li.position.set(0.08, 0.98, 0.62);
      reAn = true;
      liAn = true;
    }
    // Barkeeper-Schicht (Runde 78): hinter dem Tresen shaken, eingießen, zapfen, rühren, ein Stück nehmen, ein Glas
    // über den Tresen reichen (scene/schicht3d.js — mit Shaker, Flasche, Löffel und Glas in den Händen)
    const schichtHaende = schicht3d.haende(f, time);
    if (schichtHaende & 1) reAn = true;
    if (schichtHaende & 2) liAn = true;
    if (!reAn && f.reAn) re.position.copy(HAND_RUHE[0]);
    if (!liAn && f.liAn) li.position.copy(HAND_RUHE[1]);
    f.reAn = reAn;
    f.liAn = liAn;
    // an der Stange sind die Hände frei: kein Glas, nichts in der Hand
    if (glas) glas.group.visible = (!hatTablet || mischt) && !stangeVon.has(f.id) && !(mischt && !(schluck > 0));
    if (f.tab) f.tab.visible = hatTablet && !mischt;
    if (hatTablet && !mischt) handTab.male(); // (malt nur, wenn eine neue Minute angebrochen ist)
    const wank = suff > 0.05 ? Math.min(6, suff) : 0;
    f.holder.rotation.z = wank && !pennt ? Math.sin(time * 1.15 + f.id) * 0.03 * wank : 0;
    let rumpf = (hatTablet ? (mischt ? 0.14 : 0.07) : 0) + (wank ? Math.sin(time * 0.8 + f.id * 2) * 0.03 * wank : 0);
    let kopf = hatTablet ? (mischt ? 0.22 : 0.42) : schluck > 0 ? (trichter ? -0.5 : -0.28) : 0;
    const kotzAb = kotzt.get(f.id);
    const kotzSeit = kotzAb === undefined ? -9 : (serverJetzt - kotzAb) / 1000;
    if (kotzSeit > -0.35 && kotzSeit < KOTZ_S) {
      // weit vornüber, solange es läuft
      const p = Math.max(0, Math.min(1, (kotzSeit + 0.35) / 0.3, (KOTZ_S - kotzSeit) / 0.3));
      rumpf = 0.7 * p;
      kopf = 0.4 * p;
    } else if (pennt) {
      // nach hinten an die Lehne gesunken, der Kopf im Nacken (so sieht man das Gesicht — und was hineingemalt wird);
      // er hebt und senkt sich im Atem
      rumpf = -0.1;
      kopf = -0.3 + Math.sin(time * 1.1 + f.id) * 0.05;
    }
    // Küsschen: beide beugen sich vor
    if (zw?.art === "kuss") rumpf += 0.28 * zw.p;
    f.av.neige(rumpf, kopf);
    return hatTablet;
  }

  // ── Leuchtstäbe ──
  // Sie leuchten selbst (ungetönt, kein eigenes Licht in der Szene — die Zahl der Lichter bleibt gleich).
  const stabFarbe = new THREE.Color();
  const stabRichtung = new THREE.Vector3();
  const OBEN = new THREE.Vector3(0, 1, 0);
  /** Farbe eines Stabs: fest — oder beim Regenbogen langsam durch alle Farben, die zweite Hand versetzt. */
  function faerbeStab(mat, nr, time, versatz) {
    const s = STAEBE[nr - 1];
    if (!s) return;
    if (s.farbe) mat.color.set(s.farbe);
    else mat.color.copy(stabFarbe.setHSL((((time * 0.22 + versatz) % 1) + 1) % 1, 1, 0.56));
  }
  function neuerStab() {
    const geo = new THREE.CapsuleGeometry(STAB.r, STAB.lang, 4, 10);
    geo.translate(0, STAB.lang / 2 + STAB.r - STAB.griff, 0); // Nullpunkt = Griff
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ toneMapped: false }));
  }
  /**
   * Leuchtstäbe einer Figur, nach av.update rufen (dann stehen die Hände dort, wo die Bewegung sie hinführt). Jeder
   * Stab hängt an seiner Hand und verlängert den Arm: Hände oben → Stäbe nach oben, in Ruhe schräg nach vorn oben.
   * Wer ein Tablet hält, hat keine Hand frei; beim Trinken hält die rechte das Glas.
   */
  function staebe(f, dt, time) {
    // (beim Verstecken im Dunkeln leuchten die Stäbe der Mitspielenden nicht — sie verrieten sonst jedes Versteck)
    const nr = stangeVon.has(f.id) || versteck.leise(f.id) ? 0 : stabVon.get(f.id) || 0;
    if (!nr) {
      if (f.staebe) for (const m of f.staebe) m.visible = false;
      return;
    }
    if (!f.staebe) {
      f.staebe = f.av.hands.map((hand) => {
        const m = neuerStab();
        m.userData.dir = new THREE.Vector3(0, 0.6, 0.8);
        hand.add(m);
        return m;
      });
    }
    const amTablet = tabletVon.has(f.id) && !f.geht;
    const k = 1 - Math.exp(-dt * 16);
    f.staebe.forEach((m, i) => {
      m.visible = !amTablet && !(i === 1 && (trinkt.get(f.id) > 0 || glasVon.has(f.id)));
      if (!m.visible) return;
      const hand = f.av.hands[i].position;
      stabRichtung.set(hand.x - (i ? STAB_SCHULTER.x : -STAB_SCHULTER.x), hand.y - STAB_SCHULTER.y, hand.z).normalize();
      // kräftig nach oben: mit hängenden Armen zeigte der Stab sonst waagrecht nach vorn und verschwand hinter der Hand
      stabRichtung.y += 1.8;
      stabRichtung.z += 0.3;
      // weich nachführen: die Hand zittert in manchen Tänzen, der Stab soll schwingen, nicht flattern
      m.userData.dir.lerp(stabRichtung.normalize(), k).normalize();
      m.quaternion.setFromUnitVectors(OBEN, m.userData.dir);
      faerbeStab(m.material, nr, time, f.id * 0.37 + i * 0.5);
    });
  }
  // In der Ich-Sicht ist die eigene Figur ausgeblendet: die eigenen Stäbe hängen dann unten im Bild an der Kamera
  // und schwingen im Takt mit. Ohne Tiefenprüfung, damit sie an einer Wand nicht im Mauerwerk stecken.
  scene.add(camera);
  const sichtStaebe = [0, 1].map(() => {
    const m = neuerStab();
    m.material.depthTest = false;
    m.material.depthWrite = false;
    m.renderOrder = 50;
    m.frustumCulled = false;
    m.visible = false;
    m.scale.setScalar(0.46); // so nah vor der Kamera füllten sie in voller Größe das halbe Bild
    camera.add(m);
    return m;
  });
  function staebeInSicht(time) {
    const nr = stabVon.get(ich) || 0;
    const zeigen = nr > 0 && ichSicht() && !tabletVon.has(ich);
    const tk = saal.technik;
    const stark = tk.spielt ? 1 : 0.2;
    const ph = tk.spielt ? tk.takt * Math.PI : time * 1.3; // ein Hin und Her je zwei Schläge
    sichtStaebe.forEach((m, i) => {
      m.visible = zeigen && !(i === 1 && (trinkt.get(ich) > 0 || glasVon.has(ich)));
      if (!m.visible) return;
      const vz = i ? 1 : -1; // rechte Hand zuerst (im Bild rechts: die Kamera schaut nach −z, rechts ist +x)
      const schwung = Math.sin(ph + i * Math.PI);
      m.position.set(-vz * 0.56, -0.43 + schwung * 0.03 * stark + (tk.spielt ? tk.kick * 0.025 : 0), -0.75);
      m.rotation.set(-0.45 + schwung * 0.28 * stark, 0, vz * 0.3 + Math.sin(ph) * 0.22 * stark);
      faerbeStab(m.material, nr, time, ich * 0.37 + i * 0.5);
    });
  }

  function frame() {
    raf = requestAnimationFrame(frame);
    const dtEcht = Math.min(0.05, clock.getDelta());
    // Zeitlupe in der letzten Sekunde vor dem Drop (dropIn stammt aus dem vorigen Bild — das reicht)
    const dropVor = saal.technik.dropIn;
    const lupe = dropVor !== null && dropVor > 0 && dropVor <= DROP_S && !anprobe && !foto;
    const lupeFort = lupe ? 1 - dropVor / DROP_S : 0; // 0 am Anfang des Countdowns, 1 beim Drop
    const dt = dtEcht * (lupe ? lerp(ZEITLUPE.von, ZEITLUPE.bis, lupeFort) : 1);
    // der Drop selbst: in der Halle unter dem Keller bricht der Kern aus (Schockwelle, Ringe und Blitze drehen durch)
    if (dropAlt !== null && dropAlt > 0 && dropVor !== null && dropVor <= 0) saal.unterwelt.ausbruch();
    dropAlt = dropVor;
    zeitBild += dt;
    const time = zeitBild;
    // die Tänze hängen am Takt der Musik: in der Zeitlupe fallen sie zurück und springen zum Drop wieder auf den Schlag
    taktRueckstand = lupe ? taktRueckstand + (dtEcht - dt) * (saal.technik.stand.tempo / 60) : 0;
    lupeAnteil = lupe ? lupeAnteil + (lupeFort - lupeAnteil) * Math.min(1, dtEcht * 9) : 0;
    bild += 1;
    zeitJetzt = time;
    sichtJetzt = sichtOrt();
    razziaJetzt = einsatz.razziaPhase(time);
    liegtJetzt = einsatz.liegtAm(time);
    // das lose Stück Geländer an der VIP-Empore: lässt man los, kommt es zur Ruhe; nach einem Sturz liegt es unten
    if (time - loseZuletzt > 0.15) loseDruck = Math.max(0, loseDruck - dt * 1.5);
    saal.oben.lose({ wackeln: Math.min(1, loseDruck / ABSTURZ.druck), stueck: stueckStand(stueckAb === null ? null : time - stueckAb), time });
    // „Dach auf“: Stand aus der Serverzeit. Beim Abheben entscheidet sich, wer mitfliegt — danach ist der Rand zu.
    fl = flugJetzt(saal.technik.stand.flug, Date.now() + partyVersatz);
    eventsSchritt(dt, time);
    if (fl?.kipp) {
      kippQ.setFromEuler(kippE.set(fl.kipp.kx, 0, fl.kipp.kz));
      kippFigurQ.slerpQuaternions(EINS_Q, kippQ, 0.5);
      kippKameraQ.slerpQuaternions(EINS_Q, kippQ, 0.35);
    }
    const sperre = !!fl && fl.gesperrt;
    if (sperre !== flugGesperrt && (!sperre || figuren.has(ich))) {
      // Wer beim Start auf der gläsernen VIP-Tanzfläche (oder ihrem Steg) steht, kommt mit (Nutzer 29.11.2026: „VIP-
      // Tanzfläche bei Events mitnehmen oder Spieler runterteleportieren“): Die Glasfläche selbst kann nicht mit — sie hängt
      // vor der Dachluke an Schrägseilen und läge der Bahn im Weg —, also steht man im selben Augenblick vorn auf der
      // Tanzfläche und gehört damit zu denen, die abheben (Dach auf, Abfahrt, Achterbahn, Kippboden).
      if (sperre && meineEbene === EBENE.empore && !sitzVon.has(ich) && [VIP_TANZ, VIP_PFAD].some((r) => meinOrt.x > r.x0 - 0.3 && meinOrt.x < r.x1 + 0.3 && meinOrt.z > r.z0 - 0.3 && meinOrt.z < r.z1 + 0.3)) {
        meineEbene = EBENE.saal;
        meinOrt.x = Math.max(TANZFLAECHE.x0 + 1.2, Math.min(TANZFLAECHE.x1 - 1.2, meinOrt.x * 1.4));
        meinOrt.z = TANZFLAECHE.z1 - 0.9 - Math.random() * 1.4;
        auto = null;
        ortOffen = true;
        opts.onHinweis?.("Von der Glasfläche runter auf die Tanzfläche — du fährst mit.");
      }
      // großzügig: wer knapp neben einer Plattform steht, fliegt mit (und wird gleich daraufgestellt); der DJ gehört auch aus zwei Metern Abstand noch auf seine Bühne
      ichTeil = sperre && !sitzVon.has(ich) && !stangeVon.has(ich) && !hockeyVon.has(ich) ? plattformNah(meinOrt.x, meinOrt.z, saal.technik.stand.dj === ich && meinOrt.z < BUEHNE.z1 + 1 ? 2 : 0.7) : null;
      // (beim Kippboden fährt nur die Tanzfläche — wer auf der Bühne steht, bleibt einfach stehen)
      if (fl?.kipp && ichTeil === "buehne") ichTeil = null;
      ichOben = !!ichTeil;
      kippV = { x: 0, z: 0 };
      flugGesperrt = sperre;
      // („kaefig“: wer im Gogo-Käfig tanzt, fliegt bei „Dach auf“ mit seinem Käfig)
      opts.onFlug?.(sperre ? (ichOben ? "oben" : kaefigVon.has(ich) ? "kaefig" : "unten") : "gelandet");
      if (sperre && !sitzVon.has(ich) && !stangeVon.has(ich) && !hockeyVon.has(ich)) {
        // wer genau auf der Kante stand, wird auf seine Seite gestellt
        [meinOrt.x, meinOrt.z] = flugGrenze(meinOrt.x, meinOrt.z);
        auto = null;
        ortOffen = true;
      }
    }
    // Hüpfburg (Runde 71): auf dem Polster holt die Leertaste Schwung für den nächsten Hüpfer, statt zu springen — wie
    // auf dem Trampolin beim Herunterkommen: gehalten zählt sie nur auf dem Weg nach unten und im Polster (wer loslässt,
    // hört sofort auf), ein frischer Druck und der Knopf am Handy werden für den nächsten Absprung gemerkt
    const ichHuepft = huepfVon.has(ich);
    if (ichHuepft && !pausiert && ((sprungTaste && !huepfTasteVor) || sprungWunsch || (sprungTaste && huepfVon.get(ich).unten))) huepfSchwung = true;
    huepfTasteVor = sprungTaste;
    // Absprung: nur aus dem Stand oder Lauf (nicht im Sitzen, an der Stange, am Tisch, beim Ausrutschen oder vor einer Kamera)
    // (am Flipper zieht die Leertaste den Abzug — dort springt man nicht mit)
    if ((sprungTaste || sprungWunsch) && !ichHuepft && !pausiert && figuren.has(ich) && !reitetTier() && !geraetVon.has(ich) && !(reiter && reiter.id === ich) && !rutschtIch() && !sprungVon.has(ich) && !sitzVon.has(ich) && !stangeVon.has(ich) && !hockeyVon.has(ich) && !rutsch && !foto && !anprobe && !kotztGerade(ich, Date.now() + partyVersatz)) {
      const leicht = ichOben && !!fl && Math.abs(fl.hoehe) > 2; // über dem Dach und in der Halle unter dem Keller
      // (im dichten Illusionswürfel: langsam hinauf und wieder herunter — für die anderen zählt es als „leicht“)
      const imW = wuerfelZu && ichImWuerfel;
      sprungVon.set(ich, { ab: time, leicht: leicht || imW, von: figuren.get(ich)?.bettH || 0, ...(imW ? WUERFEL_SPRUNG : {}) });
      opts.onSprung?.(leicht || imW);
    }
    sprungWunsch = false;
    kippRutsch(dt);
    bewege(dt);

    const k = 1 - Math.exp(-dt * 10);
    const uhr = performance.now();
    const bpm = saal.technik.stand.tempo;
    const taktJetzt = saal.technik.spielt ? saal.technik.takt - taktRueckstand : null;
    const selbstSchnell = tasten.has("sprint") && !pausiert;
    const serverJetzt = Date.now() + partyVersatz;
    // Drop (technik.dropIn: Sekunden bis zum Sprung): Hocke wächst beim Herunterzählen, dann 0,7 s Sprung
    const dropIn = saal.technik.dropIn;
    const dropHocke = dropIn !== null && dropIn > 0 && dropIn <= DROP_S ? Math.pow(1 - dropIn / DROP_S, 1.6) : 0;
    const dropSprung = dropIn !== null && dropIn <= 0 && dropIn > -0.7 ? 4 * (-dropIn / 0.7) * (1 + dropIn / 0.7) : 0;
    const wuchtHoch = saal.unterwelt.wucht(time) * 0.75;
    // Einsätze: Wagen, Polizisten, Security; wer gerade getragen wird oder fliegt — und wer auf der Straße landet
    const ein = einsatz.update(dt, time, { takt: taktJetzt, bpm });
    einsatzBlau = ein.blau ? 1 + ein.blink : 0;
    if (ein.landung !== null) {
      umfallen(ein.landung, Math.atan2(RAUSWURF_ZIEL.x, RAUSWURF_ZIEL.z - 15.4), false, 2.8);
      opts.onAufprall?.(ein.landung); // (für den Ton: dumpfer Schlag auf der Straße)
    }
    // Achterbahn: Lage des Zugs in diesem Bild — aus demselben Stand, aus dem die Technik nachher die Plattformen setzt
    // (ihre Matrix stammt erst aus saal.update am Ende des Bilds: damit hingen Figuren und Kamera ein Bild hinterher,
    // bei 30 m/s einen halben Meter)
    zugAn = !!(fl && fl.bahn && fl.bahn.unterwegs);
    if (zugAn) {
      zugM.fromArray(zugMatrix(fl.bahn, zugArr));
      zugM.decompose(zugP, zugQ, zugS);
      zugFern = Math.hypot(fl.bahn.pos[0] - ZUG.x, fl.bahn.pos[1], fl.bahn.pos[2] - ZUG.z) > 12;
    } else zugFern = false;
    // fährt man selbst mit und ist unter der Erde, bleiben alle oben (und die drei Leute vom Haus) unsichtbar: unter
    // Wasser sähe man sie sonst durch den Boden, der nur von oben eine Fläche hat
    const zugUnten = zugAn && fl.bahn.tief && ichOben;
    for (const npc of [keeper, keeperDach, keeperKeller, steher, doenerMann]) npc.holder.visible = !zugUnten;
    schicht3d.gruppe.visible = !zugUnten; // (Runde 78: Stammgäste der Schicht ebenso)
    // (der Barkeeper im Untergeschoss wird nur gezeichnet, wenn man selbst unten ist — von oben sieht man ihn nie)
    if (meineEbene !== EBENE.keller) keeperKeller.holder.visible = false;
    // mechanischer Bulle: bockt, solange jemand oben sitzt, sonst wiegt er sich leicht
    const bLage = reiter ? bulleLage((serverJetzt - reiter.ab) / 1000, reiter.seed) : bulleRuhe(time);
    saal.spass.update(bLage);
    // Hau den Lukas: Schwung je Spieler; im Augenblick des Treffers fliegt der Klotz (und der Ton kommt)
    for (const [id, sw] of lukasSchwung) {
      const vor = sw.t;
      sw.t += dt;
      if (vor < LUKAS_TREFFER_S && sw.t >= LUKAS_TREFFER_S) {
        saal.spass.lukas.schlag(sw.kraft, sw.glocke);
        opts.onLukasTreffer?.({ id, kraft: sw.kraft, glocke: sw.glocke });
      }
      if (sw.t > LUKAS_SCHWUNG_S) lukasSchwung.delete(id);
    }
    let lukasSpielt = false;
    for (const f of figuren.values()) {
      if (geraetVon.get(f.id)?.art === "lukas") lukasSpielt = true;
      if (f.lukasHammer && geraetVon.get(f.id)?.art !== "lukas") f.lukasHammer.visible = false;
      else if (f.lukasHammer) f.lukasHammer.visible = true;
    }
    saal.spass.lukas.update(dt, { spielt: lukasSpielt });
    // Hüpfburg: wer gerade einsinkt, drückt das Polster ein (so tief, wie die Füße unter der Oberfläche sind)
    const huepfKontakte = [];
    for (const [id, s] of huepfVon) {
      const f = figuren.get(id);
      const y = f ? huepfStand(s, time).y : 0;
      if (y < 0) huepfKontakte.push({ x: f.x, z: f.z, tief: -y });
    }
    saal.aussen.huepfburg.update(dt, time, huepfKontakte);
    // Spaßraum-Spiele: Pfeile fliegen, Kran fährt, Stangen und Ball; beim Zielen der Punkt auf der Scheibe (wackelt)
    // (nur, wenn man hineinsehen kann — saal.js blendet die Geräte sonst aus; alles läuft nach der Uhr weiter)
    if (saal.spass.spiele.gruppe.visible) saal.spass.spiele.update(dt, time, serverJetzt);
    if (dartsIch !== null) {
      const w = dartsWackeln(time, rauschJetzt(rauschVon.get(ich), serverJetzt));
      saal.spass.spiele.zeigeZiel(dartsIch, dartsBlick.u + w.u, dartsBlick.v + w.v);
    }
    if (reiter && reiter.id !== ich) {
      // ein fremder Reiter lehnt sich ein Stück dorthin, wohin der Bulle ihn wirft, und fängt sich wieder
      const sb = bulleSchub(bLage);
      const k = 1 - Math.exp(-dt * 7);
      bulleLehnt.x += (Math.max(-0.9, Math.min(0.9, sb.x / 4)) - bulleLehnt.x) * k;
      bulleLehnt.y += (Math.max(-0.9, Math.min(0.9, sb.y / 4)) - bulleLehnt.y) * k;
    }
    saal.spass.bulle.updateMatrixWorld(true);
    // Druckwelle unten in der Halle: Trifft ihre Wand die Tanzfläche, wirft sie alle darauf um (vom Kern weg)
    const umwurf = saal.unterwelt.umwerfen(time);
    if (umwurf) for (const f of figuren.values()) if (f.flug < -3 && !faellt.has(f.id)) umfallen(f.id, umwurf.richtung + (Math.random() - 0.5) * 0.5, false, 2.6 + Math.random() * 0.6);
    const badLeute = []; // wer gerade im Bällebad steckt (die Bälle weichen ihnen aus; Runde 69)
    for (const f of figuren.values()) {
      let lauftempo = selbstSchnell ? LAUF * RENNEN : LAUF;
      if (f.id !== ich && f.ziel) {
        const dx = f.ziel.x - f.x;
        const dz = f.ziel.z - f.z;
        const d = Math.hypot(dx, dz);
        // „geht“ hält über die Lücke zwischen zwei Meldungen hinweg — sonst wechselte die Bewegung zehnmal je Sekunde
        const unterwegs = uhr < f.bewegtBis;
        f.geht = unterwegs || d > 0.3 ? 1 : 0;
        if (!unterwegs && d < 0.05) f.tempo = 0;
        // weit weg (Neuladen, Sprung): hinstellen statt hinlaufen
        if (d > 8) {
          f.x = f.ziel.x;
          f.z = f.ziel.z;
        } else if (d > 0.005) {
          // im gemeldeten Tempo hinterher; wächst der Rückstand, etwas schneller (holt ihn in 0,3 s auf)
          lauftempo = Math.max(f.tempo, d / 0.3);
          const schritt = Math.min(d, lauftempo * dt);
          f.x += (dx / d) * schritt;
          f.z += (dz / d) * schritt;
        }
        // Blick wie gemeldet (so sieht sich der andere auch selbst) — nicht in Laufrichtung, die bei jedem Anhalten kippte
        f.r = winkelLerp(f.r, f.ziel.r, k);
      }
      // auf dem Sofa: am Platz, Blick wie das Sofa steht
      const platz = sitzVon.get(f.id);
      const sitzt = platz !== undefined;
      if (sitzt && f.id !== ich) {
        f.x = SITZE[platz].x;
        f.z = SITZE[platz].z;
        f.r = winkelLerp(f.r, SITZE[platz].r, k);
        f.geht = 0;
      }
      // am Stehtisch beim Armdrücken: am eigenen Platz, dem anderen zugewandt (der Saalstand mit dem Platz kommt später
      // an als die letzte gemeldete Stelle — ohne das blieben die anderen neben dem Tisch stehen)
      const armPlatz = armVon.get(f.id);
      if (armPlatz !== undefined && f.id !== ich) {
        f.x = ARM.x;
        f.z = ARM.z + (armPlatz ? 1 : -1) * ARM.ab;
        f.r = armPlatz ? Math.PI : 0; // fest gesetzt: weich gedreht zöge die alte gemeldete Richtung jedes Bild dagegen
        f.geht = 0;
      }
      // an der Stange (seit Runde 79, 4.12.2026): eine Kür aus Stangen-Figuren statt im Kreis herum (../stangenTanz.js) —
      // Stangenlauf, Feuerwehrmann, Rücken an der Stange, Klettern, kopfüber, Spirale hinunter, auf den Knien. Jeder
      // beginnt beim Stangenlauf, wenn er an die Stange geht; gezählt wird im Tempo der Musik. An der linken Stange
      // läuft alles gespiegelt.
      const anStange = stangeVon.has(f.id);
      let stangeHoch = 0;
      if (anStange) {
        ladeStangenTanz();
        f.stangeZaehl = (f.stangeZaehl || 0) + dt * stangenTempo(bpm, taktJetzt !== null);
        f.stangeStand = stangenStand(f.stangeZaehl);
        const links = !!stangeVon.get(f.id);
        f.stangeHalter = stangenHalter(f.stangeStand, stangeX(stangeVon.get(f.id)), STANGE.z, links, GROESSE);
        f.x = f.stangeHalter.x;
        f.z = f.stangeHalter.z;
        f.r = f.stangeHalter.r;
        f.geht = 0;
        stangeHoch = STANGE.podestH + f.stangeHalter.hoch;
      } else if (f.stangeZaehl !== undefined) {
        f.stangeZaehl = undefined;
        f.stangeStand = null;
        f.stangeHalter = null;
      }
      // im Gogo-Käfig: auf dem Podest in der Mitte
      const imKaefig = kaefigVon.get(f.id);
      if (imKaefig !== undefined) {
        f.x = KAEFIGE[imKaefig].x;
        f.z = KAEFIGE[imKaefig].z;
        f.geht = 0;
        if (f.id !== ich) f.r = 0; // zum Saal gewandt (fest gesetzt, siehe Armdrücken)
        stangeHoch = KAEFIG.hoch;
      }
      // am Blackjack-Tisch (Runde 60): auf dem Hocker (scene/casino3d.js bjSitz; die Höhe der Sitzfläche gegenüber dem
      // Sofa kommt über stangeHoch dazu, die Haltung ist dieselbe wie auf dem Sofa)
      const amBj = !sitzt && !anStange && (f.id === ich ? meineEbene : f.ebene || 0) === EBENE.empore ? casino3d.bjSitz(f.id) : null;
      if (amBj) {
        f.x = amBj.x;
        f.z = amBj.z;
        f.geht = 0;
        stangeHoch = SITZ_HOCH + amBj.hoch - 0.55;
      }
      // im Tanzkreis: wer gerade in der Mitte tanzt
      const imKreis = !sitzt && !anStange && kreis && kreis.leute.includes(f.id);
      const inMitte = imKreis && kreisMitte(kreis, serverJetzt) === f.id;
      const suff = rauschJetzt(rauschVon.get(f.id), serverJetzt);
      const pennt = sitzt && suff >= SCHLAF_AB;
      // am Boden (Runde 49): sitzen mit gestreckten Beinen oder auf dem Rücken liegen — nicht, solange man an etwas ist
      // im Schwimmtier (Flut): sitzen, auf Höhe des Wassers (die Höhe kommt über bettH dazu, wie bei Möbeln)
      const imTier = !sitzt && !anStange && tierVon.has(f.id) && flutSek !== null && flutPegelJetzt > 0.3;
      // umgekippt (Geheimnis Krankenwagen): liegt auf dem Rücken, bis die Spritze wirkt
      const umgekippt = liegtJetzt === f.id && !sitzt && !anStange;
      const amBoden = umgekippt ? "liegt" : imTier ? "sitzt" : sitzt || anStange || imKaefig !== undefined ? null : haltungVon.get(f.id) || null;
      // Schluckauf: ab „beschwipst“ alle paar Sekunden ein kleiner Hüpfer (nicht im Sitzen)
      const hick = !sitzt && !amBoden && suff >= 2 ? Math.max(0, 1 - Math.abs((((time * 0.27 + f.id * 0.37) % 1) + 1) % 1 - 0.04) / 0.04) : 0;
      // der Hüpfer beginnt: einmal melden (für den Ton)
      if (hick > 0 && !f.hickAn) opts.onHicks?.(f.id);
      f.hickAn = hick > 0;
      // Drop: alle, die stehen, gehen beim Herunterzählen in die Hocke und springen zur selben Zeit hoch
      const hocke = sitzt || amBoden ? 0 : dropHocke;
      const sprung = sitzt || amBoden ? 0 : dropSprung;
      // wer auf einer schwebenden Plattform steht (Tanzfläche oder die des DJs), fährt mit ihr hoch
      // (bei den anderen kommt die Höhe ihrer Ebene dazu; die eigene steckt in ichHoch)
      // (wer im Gogo-Käfig tanzt, fliegt mit dem Käfig)
      // (Sitzplätze auf dem Dach — Runde 55 — liegen auf der Höhe ihrer Ebene: SITZE[platz].e; die Sofas im Saal auf 0)
      f.flug = imKaefig !== undefined ? kaefigHub() : sitzt ? (SITZE[platz].e ? ebeneHoch(SITZE[platz].e, SITZE[platz].z) : 0) : anStange ? 0 : f.id === ich ? ichHoch() : hochBei(f.x, f.z) + ebeneHoch(f.ebene || 0, f.z) + poolTief(f.ebene || 0, f.x, f.z);
      f.hoch = f.flug;
      if (f.id === ich) meinBoden = f.hoch;
      // eigener Sprung (Leertaste): in der Luft streckt sich die Figur ein wenig
      // Hüpfburg (seit 27.11.2026; federt seit Runde 71 wie echt — huepfSchritt, ../huepfburg.js): auf dem Polster hüpft
      // man von selbst und sinkt bei jeder Landung ein; wer dort sitzt oder liegt, tut das oben auf dem Polster
      const aufP = !sitzt && !anStange && (f.id === ich ? meineEbene : f.ebene || 0) === EBENE.saal && aufPolster(f.x, f.z);
      if (sitzt || anStange || amBoden) huepfVon.delete(f.id);
      const hz = sitzt || anStange || amBoden ? null : huepfSchritt(f, aufP, time);
      f.luft = sitzt || anStange ? 0 : amBoden ? (aufP ? HUEPFBURG.polster : 0) : sprungHoch(f.id, time) + (hz ? HUEPFBURG.polster + hz.y : 0);
      // auf dem Bett (Runde 48): man steht auf der Matratze; ein Sprung zeigt nur, was über sie hinausgeht (so hüpft man
      // auf ihr, ohne an die Decke zu stoßen). Herunter geht es weich (fallen statt springen)
      // (seit 29.11.2026 genauso auf Sofas und Tischen, ../moebel.js: wer in der Fläche oben steht, steht auf dem Möbel —
      // am Boden kommt man dort nicht hin; bettH heißt weiter so, gilt aber für alle Möbel)
      const ebF = f.id === ich ? meineEbene : f.ebene || 0;
      const obenFrei = !sitzt && !anStange && !bettVon.has(f.id);
      // (auf der Ente sitzt man oben auf dem Rücken, in Ring und Flamingo drin)
      const bettSoll = imTier ? Math.max(0, flutPegelJetzt + (SCHWIMMTIERE[tierVon.get(f.id)]?.art === "ente" ? 0.34 : -TIER.hoch)) : obenFrei ? Math.max(aufBett(ebF, f.x, f.z) ? BETT_OBEN.hoch : 0, oberflaecheBei(ebF, f.x, f.z)) : 0;
      f.bettH = bettSoll >= (f.bettH || 0) ? bettSoll : Math.max(bettSoll, (f.bettH || 0) - dt * 3.2);
      if (f.bettH > 0) f.luft = Math.max(f.luft, f.bettH);
      if (!sitzt && !anStange && !amBoden && sprungVon.get(f.id)?.von) f.luft = Math.max(f.luft, fussHoch(f.id, time));
      // (in der Hüpfburg nach dem Tempo: schnell gestreckt, im Scheitel rund, beim Einsinken gestaucht — hockeG unten)
      const streck = hz ? Math.min(1, hz.tempo / 7) : Math.min(1, f.luft / 0.5);
      // Illusionswürfel: wer drin ist, schwebt eine Handbreit über dem Boden und wiegt sich dabei (jeder in seinem Takt)
      if (wf && wf.hell > 0 && !sitzt && !anStange && !amBoden && imWuerfelJetzt(f)) f.luft += wf.hell * (SCHWEBEN.hoch + SCHWEBEN.wiegen * Math.sin(time * 0.9 + f.id * 1.7));
      // Pool: wer im Becken steht, sinkt bis zur Brust ein und treibt leicht auf und ab; wer hineinkommt, platscht
      const imPool = !sitzt && !anStange && !rutschVon.has(f.id) && f.x > POOL.x0 && f.x < POOL.x1 && f.z > POOL.z0 && f.z < POOL.z1 && f.luft < 0.3;
      if (imPool && !f.imPool) {
        saal.aussen.platsch(f.x, f.z);
        opts.onPlatsch?.(f.id);
      }
      f.imPool = imPool;
      // Bällebad (Runde 69, ../baellebad.js): wer drin steht, steckt bis zum Hals in den Bällen, abgetaucht (Haltung
      // „sitzt“) ganz, obenauf (Haltung „liegt“) halb; auf dem Kissenrand steht man etwas höher. Wer hineinkommt — aus
      // dem Sprung oder über den Rand —, bringt die Bälle zum Spritzen; wer auftaucht, trägt ein paar auf dem Kopf.
      // (Im Sprung zählt das Bad nicht: badSoll ist dann 0 — man schießt aus den Bällen und taucht beim Landen ein.)
      const badFrei = !sitzt && !anStange && imKaefig === undefined && ebF === EBENE.saal;
      // (Runde 73, Nutzer: „Bällebad müssen wir aufpassen für Verstecken, da man dort komplett untergeht“ — wer versteckt
      // ist, taucht nicht ab: im Sitzen treibt er obenauf wie im Liegen, der Kopf bleibt in jedem Browser sichtbar)
      const badHaltung = amBoden === "sitzt" && versteck.versteckt(f.id) ? "liegt" : amBoden;
      const badZiel = badFrei ? badSoll(f.x, f.z, badHaltung, f.luft) : 0;
      const imBad = badFrei && imBaellebad(f.x, f.z) && f.luft < 0.3;
      if (imBad && !f.imBad) {
        const staerke = (f.badLuft || 0) >= 0.3 ? 1 : 0.3;
        saal.aussen.baellebad.spritz(f.x, f.z, staerke);
        opts.onBaelle?.(f.id, staerke);
        if (f.id === ich && !badHinweis) {
          badHinweis = true;
          opts.onHinweis?.("Bällebad: H taucht ab, noch einmal H treibt obenauf, Leertaste springt heraus.");
        }
      }
      if (imBad && f.badTaucht && amBoden === null) saal.aussen.baellebad.kopfBaelle(f.id);
      f.badTaucht = imBad && badHaltung === "sitzt";
      f.imBad = imBad;
      f.badHaltung = badHaltung;
      f.badLuft = f.luft;
      f.tauch = (f.tauch || 0) + ((imPool ? -POOL.tief + Math.sin(time * 1.7 + f.id) * 0.05 : badZiel + (imBad ? Math.sin(time * 1.3 + f.id) * 0.03 : 0)) - (f.tauch || 0)) * Math.min(1, dt * (imPool ? 6 : imBad ? 5 : 10));
      // … und ist danach eine Weile nass: es tropft, und auf dem Boden bleiben nasse Tritte
      if (imPool) f.nassBis = time + NASS_S;
      else if (time < (f.nassBis || 0) && !sitzt) {
        nasse.push({ x: f.x, y: f.hoch + f.luft, z: f.z, id: f.id });
        if (!f.nassOrt || Math.hypot(f.x - f.nassOrt.x, f.z - f.nassOrt.z) > 0.6) {
          f.nassOrt = { x: f.x, z: f.z };
          if (f.luft < 0.05 && !anStange) nass.tritt(f.x, f.z);
        }
      }
      if (f.id === ich) meinBoden = f.hoch + f.tauch;
      // (Sitzplätze können ihre eigene Höhe haben: auf dem Schwimmtier sitzt man tiefer als auf dem Sofa)
      // (unten in der Halle: trifft die Hülle des Ausbruchs die Plattform, werden alle darauf kurz hochgeworfen)
      const gestossen = f.flug < -3 ? wuchtHoch : 0;
      f.holder.position.set(f.x, FUSS + (sitzt ? SITZE[platz].hoch ?? SITZ_HOCH : amBoden === "sitzt" ? BODEN_SITZ : 0) + hick * 0.11 + sprung * 1.15 + gestossen + stangeHoch + f.hoch + f.luft + f.tauch, f.z);
      // unter der niedrigen Decke des Untergeschosses (2,9 m): Wer auf einem Sofa oder einer Bank steht, zieht den Kopf
      // ein — die Figur ist 2,6 m groß, auf 0,42 m Polster stieße sie sonst durch die Decke (../moebel.js)
      const unterDecke = (f.id === ich ? meineEbene : f.ebene || 0) === EBENE.keller && f.bettH > 0.05 ? Math.min(1, Math.max(0, (1 - (KABINE.hoch - 0.12 - f.bettH) / 2.6) / 0.24)) : 0;
      // (Hüpfburg: gestaucht beim Einsinken, im Salto zusammengekauert)
      const hockeG = Math.max(hocke, unterDecke, hz ? hz.quetsch * 0.85 + 0.45 * Math.abs(Math.sin(hz.salto / 2)) : 0);
      f.holder.scale.set(GROESSE * (1 + 0.13 * hockeG - 0.05 * streck), GROESSE * (1 - 0.24 * hockeG + 0.08 * sprung + 0.09 * streck), GROESSE * (1 + 0.13 * hockeG - 0.05 * streck));
      f.holder.rotation.y = f.r;
      // ausgerutscht: die eigene Figur kippt nach hinten weg
      // (das Kippen beim Ausrutschen macht seit 27.11.2026 das Hinfallen — weiter unten, für alle sichtbar)
      f.holder.rotation.x = 0;
      f.holder.rotation.z = 0; // (die Achterbahn dreht den Halter am Ende des Bilds mit — das nicht ins nächste mitnehmen)
      if (f.imPool && f.geht) f.holder.rotation.x = 0.4; // schwimmen: nach vorn gelegt
      if (f.imBad) {
        // im Bällebad: wer geht, stapft vorgebeugt und schwankt von Seite zu Seite
        if (f.geht && !amBoden) {
          f.holder.rotation.x = 0.16;
          f.holder.rotation.z = Math.sin(time * 6.5 + f.id) * 0.1;
        }
        // (Scheitel: wie hoch der Kopf im letzten Bild über dem Halter saß — so wackelt er mit Tanz und Gang — plus Halbmesser)
        const kopfUeber = f.av?.kopf ? f.av.kopf.matrixWorld.elements[13] - f.holder.matrixWorld.elements[13] : 2.2 - FUSS;
        badLeute.push({ id: f.id, x: f.x, z: f.z, r: badPlatz(f.badHaltung ?? amBoden), laeuft: !!f.geht && !amBoden, kopf: f.holder.position.y + kopfUeber + KOPF_HALB });
      }
      // in der Ich-Sicht stünde die eigene Figur vor der Kamera
      // am Airhockey-Tisch stünde die eigene Figur zwischen Kamera und Tisch
      // vor dem Spiegel der Umkleide sieht man nur sich: die anderen liefen sonst durchs Bild (Nutzer 24.11.2026)
      // (am Lukas schaut die Kamera von hinten: dort sieht man sich selbst schlagen)
      f.holder.visible = f.id === ich ? geraetVon.get(ich)?.art === "lukas" || !(ichSicht() || hockeyVon.has(ich) || geraetVon.has(ich) || dartsIch !== null) : !spiegel;
      // Schritte so schnell, wie die Figur wirklich läuft (in Zehnteln, damit die Bewegung nicht jedes Bild neu ansetzt)
      // Trichter halten: zum Trinkenden drehen und herantreten (nur im Bild — die Stelle im Saal bleibt)
      const ht2 = halterVon.get(f.id);
      if (ht2) {
        ht2.t += dt;
        const g2 = figuren.get(ht2.fuer);
        if (ht2.t >= TRICHTER_S || !g2) halterVon.delete(f.id);
        else {
          ht2.p = Math.min(1, ht2.t / 0.35, (TRICHTER_S - ht2.t) / 0.35);
          const dx = g2.x - f.x;
          const dz = g2.z - f.z;
          const weit = Math.hypot(dx, dz) || 1;
          f.holder.rotation.y = winkelLerp(f.r, Math.atan2(dx, dz), ht2.p);
          const ran = Math.max(0, weit - 1.55) * ht2.p; // (näher stießen die großen Köpfe aneinander)
          f.holder.position.x += (dx / weit) * ran;
          f.holder.position.z += (dz / weit) * ran;
        }
      }
      // Geste zu zweit: beide drehen sich zueinander und rücken zusammen; zur Halbzeit sitzt der Knutschfleck
      const zw = zweiVon.get(f.id);
      if (zw) {
        zw.t += dt;
        const g = figuren.get(zw.mit);
        if (zw.t >= ZWEI_S || !g) zweiVon.delete(f.id);
        else if (zw.solo) {
          // Klaps: im Bogen um die Person herum hinter sie (Abstand KLAPS.abstand), dort klatschen, zurück
          const K = KLAPS;
          const w0 = Math.min(1, zw.t / K.hin, (ZWEI_S - zw.t) / K.zurueck);
          const w = w0 * w0 * (3 - 2 * w0);
          const a0 = Math.atan2(f.x - g.x, f.z - g.z);
          const a = winkelLerp(a0, (g.holder?.rotation.y ?? g.r) + Math.PI, w);
          const r0 = Math.hypot(f.x - g.x, f.z - g.z);
          const r = r0 + (K.abstand - r0) * w;
          const px = g.x + Math.sin(a) * r;
          const pz = g.z + Math.cos(a) * r;
          f.holder.position.x += px - f.x;
          f.holder.position.z += pz - f.z;
          f.holder.rotation.y = winkelLerp(f.r, Math.atan2(g.x - px, g.z - pz), Math.min(1, w * 1.5));
          // Treffer: die Person hüpft, der Hintern wackelt (einmal je Klaps)
          if (!zw.traf && zw.t >= K.trifft) {
            zw.traf = true;
            klapsBei.set(zw.mit, zeitJetzt);
            zuckt.set(zw.mit, ZUCK_S - 0.25);
          }
        } else {
          zw.p = Math.sin((zw.t / ZWEI_S) * Math.PI);
          // Kuss-Herzen (Runde 53): zur Mitte der Geste steigen Herzen auf — in der Farbe dessen, der den Effekt trägt
          if (zw.art === "kuss" && !zw.herz && zw.t >= ZWEI_S / 2) {
            zw.herz = true;
            const nr = teileVon.get(f.id)?.herzen || 0;
            if (nr > 0) {
              f.av.kopf.getWorldPosition(tmpV);
              const gx = tmpV.x;
              const gy = tmpV.y;
              const gz = tmpV.z;
              g.av.kopf.getWorldPosition(tmpV);
              effekte.kuss((gx + tmpV.x) / 2, (gy + tmpV.y) / 2 + 0.2, (gz + tmpV.z) / 2, nr, time);
            }
          }
          if (zw.kuss !== undefined && zw.t >= ZWEI_S / 2) {
            merkeFrisch("kuss", f.id);
            kussVon.set(f.id, zw.kuss);
            zw.kuss = undefined;
          }
          const dx = g.x - f.x;
          const dz = g.z - f.z;
          const weit = Math.hypot(dx, dz) || 1;
          const zu = Math.min(1, zw.t / 0.25, (ZWEI_S - zw.t) / 0.25);
          f.holder.rotation.y = winkelLerp(f.r, Math.atan2(dx, dz), zu);
          const ran = Math.max(0, (weit - ZWEI_ABSTAND[zw.art]) / 2) * zw.p;
          f.holder.position.x += (dx / weit) * ran;
          f.holder.position.z += (dz / weit) * ran;
        }
      }
      const amTablet = haltung(f, dt, time, suff, serverJetzt, pennt);
      if (anStange) f.holder.rotation.z = 0; // (die Kür lehnt sich selbst — und die Griffe sind mit geradem Halter gerechnet)
      // ── rotes Zimmer und Hausdrink (seit 27.11.2026) ──
      // Auf dem Bett: auf dem Rücken, der Kopf am Kopfteil (gefesselt: Arme über dem Kopf zu den Pfosten — haltung);
      // rüttelt man an den Handschellen, ruckt der ganze Körper. Nach dem Hausdrink rollt man wie eine Kugel: Die Figur
      // dreht sich um ihre Mitte in Laufrichtung, so weit, wie sie gerollt ist (bei allen — aus der Bewegung gerechnet).
      const liegt = bettVon.has(f.id);
      let ruck = ruettelt.get(f.id) || 0;
      if (ruck > 0) {
        ruck = Math.max(0, ruck - dt);
        if (ruck > 0) ruettelt.set(f.id, ruck);
        else ruettelt.delete(f.id);
      }
      const rollt = !liegt && !sitzt && !anStange && imKaefig === undefined && !f.imPool && (rolltBis.get(f.id) || 0) > time;
      if (liegt) {
        f.holder.position.set(BETT.lage.x, ebeneHoch(EBENE.empore, BETT.z) + BETT.lage.y + (ruck > 0 ? Math.abs(Math.sin(time * 38)) * 0.05 : 0), BETT.z);
        f.holder.rotation.set(-Math.PI / 2, Math.PI / 2, ruck > 0 ? Math.sin(time * 31) * 0.07 : 0, "YXZ");
      } else if (amBoden === "liegt") {
        // auf dem Rücken, die Füße dorthin, wohin man schaute (wie nach dem Hinfallen nach hinten: der Halter dreht um
        // seinen Punkt 0,55 m über den Füßen — das ist liegend die Höhe des Körpers über dem Boden)
        f.holder.rotation.set(-Math.PI / 2, f.r, 0, "YXZ");
      } else if (rollt) {
        const dx = f.x - (f.rollX ?? f.x);
        const dz = f.z - (f.rollZ ?? f.z);
        const weg = Math.hypot(dx, dz);
        if (weg > 0.001 && weg < 2) {
          f.rollRichtung = winkelLerp(f.rollRichtung ?? Math.atan2(dx, dz), Math.atan2(dx, dz), Math.min(1, dt * 14));
          f.rollW = ((f.rollW || 0) + weg / ROLL.r) % (Math.PI * 2);
        }
        // zur Kugel geduckt: kleiner, um die eigene Mitte gedreht, so hoch, dass nichts in den Boden taucht
        f.av.group.position.y = -ROLL.mitte;
        f.holder.scale.setScalar(GROESSE * ROLL.klein);
        f.holder.position.y += ROLL.r - FUSS;
        f.holder.rotation.set(f.rollW || 0, f.rollRichtung ?? f.r, 0, "YXZ");
      }
      // am Andreaskreuz: mit dem Rücken daran, Blick ins Zimmer (+z) — auch wenn man sich selbst gerade umsieht
      const amKreuz = kreuzVon.has(f.id) && !liegt;
      if (amKreuz) {
        f.holder.position.x = KREUZ.x;
        f.holder.position.z = KREUZ.z;
        f.holder.rotation.y = 0;
      }
      // hingefallen (Ausrutschen, Rauswurf, Druckwelle): umkippen, aufschlagen, liegen, aufstehen
      let fallend = false;
      let rolltGetragen = false;
      let heben = 0; // auf das Gesicht gefallen: so weit hebt die Ich-Sicht den Blick (sonst nur Boden)
      const fa = faellt.get(f.id);
      if (fa && !liegt) {
        const s = time - fa.ab;
        if (s >= fa.dauer) faellt.delete(f.id);
        else {
          fallend = true;
          const st = fallStand(s, fa.dauer);
          f.holder.rotation.set((fa.rueck ? -1 : 1) * st.w, fa.yaw, 0, "YXZ");
          f.holder.position.y += st.hops;
          // (auf dem Bauch: das Bild war fast drei Sekunden schwarz — der Blick ging ins Pflaster. Jetzt schaut man aus
          // Bodenhöhe nach vorn die Straße entlang.)
          if (!fa.rueck) heben = 1.3 * Math.min(1, st.w / (Math.PI / 2));
        }
      }
      // getragen (Security) oder im Flug auf die Straße (Security, Türsteher): Lage kommt vom Einsatz bzw. vom Wurf
      f.schildAmHalter = false;
      if (ein.getragen && ein.getragen.id === f.id) {
        f.schildAmHalter = true;
        const g = ein.getragen;
        if (g.roll !== undefined) {
          // (Geheimnis) voll gefressen: die Security rollt einen hinaus — zur Kugel geduckt wie nach dem Hausdrink, aber
          // so dick, wie man ist; die Kugel dreht sich um ihre Mitte, so weit sie gerollt ist
          rolltGetragen = true;
          const kr = Math.max(ROLL.r, RUMPF_ROLL * (1 + (f.dick || 0) * DICK_BREIT) + 0.04);
          f.av.group.position.y = -ROLL.mitte;
          f.holder.scale.setScalar(GROESSE * ROLL.klein);
          f.holder.position.set(g.x, kr + g.y + (f.hoch || 0), g.z);
          f.holder.rotation.set(g.roll, g.r, 0, "YXZ");
        } else {
          f.holder.position.set(g.x, FUSS + g.y + (f.hoch || 0), g.z);
          f.holder.rotation.set((-Math.PI / 2) * g.liegt, g.r, g.dreh || 0, "YXZ");
        }
        fallend = true;
      }
      const wu = wuerfe.get(f.id);
      if (wu) {
        const q = (time - wu.ab) / (wu.dauer || RAUSWURF_S);
        const wb0 = Array.isArray(wu.boden) ? wu.boden[0] : wu.boden || 0;
        const wb1 = Array.isArray(wu.boden) ? wu.boden[1] : wb0;
        if (q >= 1) {
          wuerfe.delete(f.id);
          umfallen(f.id, Math.atan2(wu.nach.x - wu.von.x, wu.nach.z - wu.von.z), false, 2.8);
          opts.onAufprall?.(f.id);
        } else {
          f.schildAmHalter = true;
          f.holder.position.set(wu.von.x + (wu.nach.x - wu.von.x) * q, FUSS + wb0 + (wb1 - wb0) * (wu.fall ? q * q : Math.min(1, q)) + 4 * q * (1 - q) * (wu.hoch ?? 3.5), wu.von.z + (wu.nach.z - wu.von.z) * q);
          f.holder.rotation.set(-1.2, Math.atan2(wu.nach.x - wu.von.x, wu.nach.z - wu.von.z), q * Math.PI * 2, "YXZ");
          fallend = true;
        }
      }
      // Tornado: wer beim Sog auf der Tanzfläche stand, kreist im Trichter hoch und landet woanders (../tornado.js)
      const tor = tornadoSek !== null ? tornadoVon.get(f.id) : null;
      const tb = tor ? tornadoBahn(tornadoSek, tor, f.id) : null;
      if (tb) {
        f.schildAmHalter = true;
        f.x = tb.x;
        f.z = tb.z;
        if (f.id === ich) {
          meinOrt.x = tb.x;
          meinOrt.z = tb.z;
        }
        f.holder.position.set(tb.x, FUSS + tb.h, tb.z);
        f.holder.rotation.set(tb.kipp, tb.w, Math.sin(tb.roll) * 0.4, "YXZ");
        fallend = true;
      }
      // Ufo: der Gast steigt im Strahl, ist weg (an Bord), sinkt auf der Straße herunter (../ufo.js)
      f.imUfo = false;
      if (ufoEvt && ufoSek !== null && ufoEvt.opfer === f.id) {
        const gl = gastLage(ufoSek);
        if (gl.art === "steigt") {
          f.schildAmHalter = true;
          f.holder.position.y += gl.h;
          f.holder.rotation.set(0, time * 1.6, 0, "YXZ");
          fallend = true;
        } else if (gl.art === "weg") {
          f.holder.visible = false;
          f.imUfo = true;
        } else if (gl.art === "sinkt") {
          f.schildAmHalter = true;
          f.x = ufoEvt.ziel.x;
          f.z = ufoEvt.ziel.z;
          f.holder.position.set(ufoEvt.ziel.x, FUSS + gl.h, ufoEvt.ziel.z);
          f.holder.rotation.set(0, time * 1.6, 0, "YXZ");
          fallend = true;
        }
      }
      // (am Boden liegen braucht „YXZ“ — mit „XYZ“ kippte man je nach Blickrichtung auf die Seite statt auf den Rücken;
      // Nutzer 29.11.2026: „sollte auf dem Rücken liegen statt auf der Seite“)
      if (!liegt && amBoden !== "liegt" && !rollt && !fallend && f.holder.rotation.order !== "XYZ") f.holder.rotation.order = "XYZ";
      // Hüpfburg (Runde 71): Salto bei hohen Hüpfern — um die Querachse in Hüfthöhe (der Halter steht an den Füßen, darum
      // mitversetzen). Die eigene Figur nicht in der Ich-Sicht (die Kamera dreht nicht mit).
      if (hz && hz.salto && !liegt && !rollt && !fallend && !(f.id === ich && ichSicht())) {
        const c = 1.15;
        const th = hz.salto;
        f.holder.rotation.set(th, f.r, 0, "YXZ");
        f.holder.position.x -= c * Math.sin(th) * Math.sin(f.r);
        f.holder.position.y += c * (1 - Math.cos(th));
        f.holder.position.z -= c * Math.sin(th) * Math.cos(f.r);
      }
      if (!rollt && !rolltGetragen && f.av.group.position.y !== -FUSS / GROESSE) f.av.group.position.y = -FUSS / GROESSE;
      // Ich-Sicht beim Fliegen, Fallen und Getragenwerden: die Kamera hängt dann am Kopf der eigenen Figur (unten)
      if (f.id === ich) {
        f.koerperSicht = fallend;
        f.koerperHeben = heben;
      }
      // Tempo im Bild (für das Treten der Luftballons)
      f.vx = dt > 0 && f.rollX !== undefined ? (f.x - f.rollX) / dt : 0;
      f.vz = dt > 0 && f.rollZ !== undefined ? (f.z - f.rollZ) / dt : 0;
      f.rollX = f.x;
      f.rollZ = f.z;
      // von der Peitsche getroffen: ein Hüpfer, kurz gestaucht (der Hieb trifft eine Viertelsekunde nach dem Ausholen)
      const zk = zuckt.get(f.id);
      if (zk !== undefined) {
        const rest = zk - dt;
        if (rest <= 0) zuckt.delete(f.id);
        else zuckt.set(f.id, rest);
        const seit = ZUCK_S - rest - 0.25;
        if (seit > 0 && !liegt) {
          const p = Math.sin(Math.min(1, seit / 0.45) * Math.PI);
          f.holder.position.y += 0.22 * p;
          f.holder.scale.y *= 1 - 0.12 * p;
        }
      }
      // dick von Chips: weich zum Soll, der Körper wird nur neu gesetzt, wenn sich etwas ändert
      const dickSoll = bauchJetzt(bauchVon.get(f.id), serverJetzt);
      f.dick = (f.dick || 0) + (dickSoll - (f.dick || 0)) * Math.min(1, dt * 4);
      if (Math.abs(f.dick - (f.dickGesetzt || 0)) > 0.004) {
        f.dickGesetzt = f.dick < 0.01 ? 0 : f.dick;
        f.av.setBauch(1 + f.dickGesetzt * DICK_BREIT, 1 + f.dickGesetzt * DICK_HOCH);
      }
      // Der Tanz aus dem Rad läuft weiter, auch während man durch den Saal zieht. Alle Tänze richten sich nach dem
      // Tempo der Musik; die Rave-Tänze laufen genau auf den Schlag (jede Figur um ganze Schläge versetzt, damit
      // nicht alle dasselbe Bein heben). Ohne gewählten Tanz: laufen oder stehen. Das eigene Tanztempo (½× … 2×)
      // geht auf den Takt — der Versatz um ganze Schläge davor, damit halb und doppelt auf dem Schlag bleiben.
      const tk = tanzTempoVon.get(f.id) || 1;
      const tanzArt = (fade, versatz) => ({ fade, tempo: tk, bpm: taktJetzt === null ? 0 : bpm, takt: taktJetzt === null ? null : (taktJetzt + versatz) * tk });
      // (auf den Kissen der Runde auf dem Dach sitzt man wie am Boden: die Beine nach vorn)
      f.av.streckeBeine(amBoden === "sitzt" || (sitzt && !!SITZE[platz].boden));
      if (sitzt || amBj || amBoden === "sitzt") f.av.bewegung("sit");
      else if (amBoden === "liegt") f.av.bewegung("idle");
      else if (liegt || rollt || fallend || amKreuz) f.av.bewegung("idle");
      else if (imKaefig !== undefined) f.av.bewegung(tanzVon.get(f.id) || "shuffle", tanzArt(0.3, f.id % 4));
      else if (anStange) f.av.bewegung(f.stangeHalter.clip, { fade: 0, takt: f.stangeStand.b });
      else if (amTablet && !f.geht) f.av.bewegung("idle");
      // Tanzkreis: in der Mitte der eigene Tanz (ohne Wahl: Toprock), am Ring klatschen alle im selben Takt
      else if (inMitte) f.av.bewegung(tanzVon.get(f.id) || "toprock", tanzArt(0.3, 0));
      else if (imKreis && !f.geht) f.av.bewegung("clapjump", { fade: 0.3, bpm: taktJetzt === null ? 0 : bpm, takt: taktJetzt === null ? time * 2 : taktJetzt });
      // (bei einem selbst geht die Vorschau aus dem Tänze-Rad vor)
      else if (f.id === ich && vorschauTanz !== undefined) f.av.bewegung(vorschauTanz, tanzArt(0.2, 0));
      else if (tanzVon.has(f.id)) f.av.bewegung(tanzVon.get(f.id), tanzArt(0.3, f.id % 4));
      else if (f.geht) f.av.bewegung("jog", { tempo: Math.round(Math.max(0.8, Math.min(1.9, (lauftempo / LAUF) * 1.15)) * 10) / 10 });
      else f.av.bewegung("idle");
      // Bulle: im Sattel, mit ihm gedreht und gekippt; man selbst neigt sich dazu mit dem eigenen Gleichgewicht (nach
      // vorn/hinten und zur Seite), fremde Reiter mit dem, wohin der Bulle sie gerade wirft
      if (reiter && reiter.id === f.id) {
        bulleSattel.set(0, 0.34 + FUSS * 0.8, -0.1).applyMatrix4(saal.spass.bulle.matrixWorld);
        f.holder.position.copy(bulleSattel);
        saal.spass.bulle.getWorldQuaternion(bulleQ);
        f.holder.quaternion.copy(bulleQ);
        const lehnt = f.id === ich ? bulleG : bulleLehnt;
        f.holder.quaternion.multiply(bulleNickQ.setFromAxisAngle(ACHSE_X, Math.max(-1.2, Math.min(1.2, lehnt.y)) * 0.42)).multiply(bulleRollQ.setFromAxisAngle(ACHSE_Z, Math.max(-1.2, Math.min(1.2, lehnt.x)) * 0.45));
        f.schildAmHalter = true;
        f.av.bewegung("sit");
      }
      // Rutsche: sitzend in der Rinne, senkrecht zu ihr (Gefälle, Schräglage in der Wendel) — zuletzt gesetzt
      const ru = rutschVon.get(f.id);
      if (ru !== undefined) {
        const rs = rutscheStand((serverJetzt - ru) / 1000);
        if (!rs) {
          if (f.id !== ich) rutschVon.delete(f.id);
        } else {
          const { U } = rutscheRahmen(rutscheBahn(), Math.round(rs.s / 0.25));
          f.holder.position.set(rs.pos[0] + U[0] * FUSS, rs.pos[1] + U[1] * FUSS, rs.pos[2] + U[2] * FUSS);
          ruVorn.set(rs.vorn[0], rs.vorn[1], rs.vorn[2]);
          ruOben.set(U[0], U[1], U[2]);
          ruM.makeBasis(ruRechts.crossVectors(ruOben, ruVorn), ruOben, ruVorn);
          f.holder.quaternion.setFromRotationMatrix(ruM);
          f.x = rs.pos[0];
          f.z = rs.pos[2];
          f.hoch = rs.pos[1];
          f.schildAmHalter = true;
          f.av.bewegung("sit");
        }
      }
      // Riesenrad (Runde 59): in der Gondel sitzend, Blick nach −x — Lage aus der Serverzeit (../festwiese.js radSitz)
      const rdF = radVon.get(f.id);
      if (rdF) {
        if (serverJetzt >= rdF.bis) {
          if (f.id !== ich) radVon.delete(f.id);
        } else if (serverJetzt >= rdF.ab) {
          const s = radSitz(rdF.gondel, rdF.platz, serverJetzt);
          f.holder.position.set(s.x, s.y - 0.2 + FUSS, s.z);
          f.holder.rotation.set(0, RAD_FAHRT.blick, 0);
          f.x = s.x;
          f.z = s.z;
          f.schildAmHalter = true;
          f.av.bewegung("sit");
          if (f.id === ich) f.holder.visible = false; // (man schaut aus den eigenen Augen)
        }
      }
      // Geisterbahn (Runde 71): im Wagen sitzend, ab `ein` (der Wagen steht am Einstieg) — Lage aus der Serverzeit
      const gbF = geisterVon.get(f.id);
      if (gbF) {
        if (serverJetzt >= gbF.bis) {
          if (f.id !== ich) geisterVon.delete(f.id);
        } else if (serverJetzt >= gbF.ein) {
          const s = geisterSitz(geisterWagen(gbF.wagen, serverJetzt), gbF.platz);
          // (die Sitzhaltung trägt den Kopf gut 0,5 m vor den Halter — er hing über der Brüstung und füllte beim Nachbarn
          // ein Drittel des Bildes; Prüfstand 3.12. Halter darum 0,4 m zurück, dann sitzt die Figur auf der Bank)
          f.holder.position.set(s.x - Math.sin(s.r) * 0.4, s.y - 0.2 + FUSS, s.z - Math.cos(s.r) * 0.4);
          f.holder.rotation.set(0, s.r, 0);
          f.x = s.x;
          f.z = s.z;
          f.schildAmHalter = true;
          f.av.bewegung("sit");
          if (f.id === ich) f.holder.visible = false;
        }
      }
      // Aufzug (Runde 59): wer mitfährt, steht in der Kabine (weit draußen, ../aufzug.js KABINE_RAUM) — zu sehen nur für
      // die, die selbst mitfahren; für alle anderen ist er hinter der Tür verschwunden
      // (seit Runde 60 steht die Kabine wirklich hinter der Tür: Wer in ihr steht, während die Tür zu ist, ist von
      // draußen nicht zu sehen — die Wände sind dicht, aber die Kamera von hinten kann durch sie hindurchstehen)
      if (f.id !== ich) {
        const weg = figurInKabineZu(f) && !((f.ebene || 0) === meineEbene && inKabineIch());
        if (weg) {
          f.holder.visible = false;
          f.kabineWeg = true;
        } else if (f.kabineWeg) {
          f.kabineWeg = false;
          f.holder.visible = true;
        }
      }
      // Achterbahn: Wer auf den Plattformen steht, fährt mit. Gerechnet wird alles wie im Saal (dort läuft man auf
      // ihnen herum), gezeichnet mit der Lage des Zugs — ganz am Ende, nach allen anderen Verschiebungen.
      f.imZug = zugAn && imKaefig === undefined && !sitzt && !anStange && (f.id === ich ? ichOben : !!plattformBei(f.x, f.z));
      if (f.imZug) {
        // Weltraum (Runde 38): schwerelos heben alle ab, schweben auf und ab und purzeln langsam — im Takt des Zugs,
        // also auch, wenn er sich in der Rolle einmal ganz umdreht
        const sw = schwebeAnteil();
        if (sw > 0.01) {
          const ph = time * 0.7 + f.id * 1.7;
          f.holder.position.y += sw * (1.25 + 0.4 * Math.sin(ph));
          f.holder.rotation.x = sw * 0.55 * Math.sin(ph * 0.8);
          f.holder.rotation.z = sw * 0.5 * Math.cos(ph * 0.6);
        }
        f.holder.position.applyMatrix4(zugM);
        f.holder.quaternion.premultiply(zugQ);
      } else if (zugUnten) f.holder.visible = false; // (unter der Erde sähe man sie durch den Boden im Saal stehen)
      // Kippboden: wer auf der Tanzfläche steht, steht auf der gekippten Fläche (und neigt sich halb mit)
      f.aufKipp = !!fl?.kipp && imKaefig === undefined && !sitzt && !anStange && (f.id === ich ? ichOben && ichTeil === "flaeche" : plattformBei(f.x, f.z) === "flaeche");
      if (f.aufKipp) {
        kippAuf(f.holder.position);
        f.holder.quaternion.premultiply(kippFigurQ);
      }
      // (verdeckt: auf einer anderen Ebene, die man von hier aus nicht sieht — Skelett und Kleidung ruhen, bis die Figur
      // wieder zu sehen ist; Lage und Zustand laufen weiter)
      const ruht = sichtJetzt !== null && figurVerdeckt(f, sichtJetzt);
      if (!ruht) f.av.update(time, dt);
      // nach dem Update (es setzt die Augen jedes Bild neu): müde Augen ab „betrunken“, im Schlaf zu
      if (pennt) f.av.augen.scale.y = 0.1;
      else if (suff >= 3) f.av.augen.scale.y *= Math.max(0.5, 1 - (suff - 3) * 0.17);
      gesicht(f, suff, time, pennt);
      // Party-Sachen: neu gebaut, wenn sich der Satz ändert (auch nach dem Umziehen — die Figur ist dann neu)
      // an der Stange: das eigene Outfit und alles Gewählte ist weg — lange Haare, Brüste und Unterwäsche, nichts
      // in den Händen (Nutzer 24.11.2026)
      const eigen = ohneLeuchten(f.id, teileVon.get(f.id)); // (Verstecken: Leucht-Effekte der Mitspielenden aus)
      // in der Eisbar (Runde 59) trägt jeder die Fellmütze aus scene/anbau3d.js — der eigene Hut ruht so lange
      const eisig = !anStange && !!(eigen?.kopf || eigen?.schuhe) && (f.id === ich ? meineEbene : f.ebene || 0) === EBENE.saal && inEisbar(f.x, f.z);
      const satz = zahm(anStange ? { ...LEER_SATZ, brust: 1, waesche: 1 } : eisig ? { ...eigen, kopf: 0, schuhe: 0 } : eigen);
      const satzKey = satz ? JSON.stringify(satz) + (anStange ? "|stange" : "") : "";
      if (satzKey !== (f.teileKey || "")) {
        f.teile?.dispose();
        f.teile = satz ? baueTeile(f.av, satz, f.id, { stange: anStange }) : null;
        f.teileKey = satzKey;
        // (Runde 75: über dem Höllenfürsten hängt das Schild höher — sonst säße es zwischen Hörnern und Flammenkrone)
        f.schildPlus = satz?.ganz ? SCHILD_GANZ : 0;
        if (f.teile) kleineOhneSchatten(f.holder);
      }
      if (f.teile && !ruht) {
        const tanz = tanzVon.get(f.id);
        const klapsSeit = klapsBei.has(f.id) ? zeitJetzt - klapsBei.get(f.id) : Infinity;
        if (klapsSeit > KLAPS.wackeln) klapsBei.delete(f.id);
        f.teile.update(time, dt, { kick: saal.technik.spielt ? saal.technik.kick : 0, geht: !!f.geht, tanzt: (!!tanz && !sitzt) || anStange, twerk: tanz === "twerk" && !sitzt, camera, klaps: klapsSeit <= KLAPS.wackeln ? 1 - klapsSeit / KLAPS.wackeln : 0, partner: partnerNah(f) });
      }
      saal.anbau.figur(f, f.id === ich ? meineEbene : f.ebene || 0, time, ruht); // (Eisbar: Pelz, Atem, Zittern)
      staebe(f, dt, time);
      // Effekte (Runde 53): Spuren nur, wer steht oder geht (auch oben auf Möbeln — dann auf deren Fläche), nicht im
      // Sprung, auf der Hüpfburg, gekippt, getragen oder liegend; die eigene Aura nicht in der Ich-Sicht (man stünde in ihr)
      if (eigen) {
        const huepftGerade = (f.luft || 0) - (f.bettH || 0) > 0.05;
        effekte.figur({
          id: f.id, holder: f.holder, teile: f.id === ich && ichSicht() ? { ...eigen, aura: 0 } : eigen, x: f.x, z: f.z, r: f.r,
          boden: f.holder.position.y - FUSS,
          steht: !sitzt && !anStange && imKaefig === undefined && !amBoden && !fallend && !liegt && !rollt && !f.aufKipp && !sprungVon.has(f.id) && !huepftGerade,
          tanzt: !!tanzVon.get(f.id) && !f.geht, springt: sprungVon.has(f.id), farbe: f.av.color,
          kick: saal.technik.spielt ? saal.technik.kick : 0,
        }, time);
      }
      // Schwall: vom Mund nach vorn (der Kopf hängt dabei weit vorn)
      const kotzAb = kotzt.get(f.id);
      if (kotzAb !== undefined) {
        const seit = (serverJetzt - kotzAb) / 1000;
        if (seit > KOTZ_S + 0.6) kotzt.delete(f.id);
        else if (seit > 0) schwallFaelle.push({ x: f.x + Math.sin(f.r) * 0.75, y: (sitzt ? 1.5 : 1.7) + f.hoch, z: f.z + Math.cos(f.r) * 0.75, r: f.r, seit, boden: bodenBei(f.x + Math.sin(f.r) * 1.15, f.z + Math.cos(f.r) * 1.15) });
      }
    }
    // Bällebad: Bälle weichen aus, Spritzer fliegen (liegt alles still und ist keiner drin, rechnet es nichts)
    saal.aussen.baellebad.update(dt, time, badLeute, camera.position);
    // Ketten der Handschellen: an die Hände dessen, der gefesselt auf dem Bett liegt (die Zeit kennt der Server)
    let gefesselt = null;
    for (const [id, fe] of fesselVon) if (bettVon.has(id) && fe.bis > serverJetzt && figuren.has(id)) gefesselt = figuren.get(id);
    kettenSetzen(gefesselt);
    // Luftballons: wer auf dem Saalboden läuft, tritt sie (nur, solange welche herumliegen)
    if (saal.technik.ballonsDa) {
      const fuesse = [];
      for (const f of figuren.values()) {
        const e = f.id === ich ? meineEbene : f.ebene || 0;
        if (e !== EBENE.saal || sitzVon.has(f.id) || stangeVon.has(f.id) || kaefigVon.has(f.id)) continue;
        // (Werte aus dem Bild: weit gesprungene Figuren — Neuladen, Sprung über 8 m — treten nichts)
        const vx = Math.abs(f.vx) < 30 ? f.vx : 0;
        const vz = Math.abs(f.vz) < 30 ? f.vz : 0;
        fuesse.push({ x: f.x, z: f.z, y: (f.hoch || 0) + (f.luft || 0), vx, vz });
      }
      saal.technik.ballonFuesse(fuesse);
    }
    konfetti.update(time);
    effekte.update(dt, time, { kick: saal.technik.spielt ? saal.technik.kick : 0, camera });
    // Ring des Tanzkreises: pulsiert im Takt
    kreisRing.visible = !!kreis;
    if (kreis) {
      kreisRing.position.set(kreis.x, 0.075 + hochBei(kreis.x, kreis.z), kreis.z);
      kreisRing.material.color.copy(saal.technik.farben.a).lerp(saal.technik.farben.b, 0.5 + 0.5 * Math.sin(time * 1.3));
      kreisRing.material.opacity = 0.4 + 0.4 * (saal.technik.spielt ? saal.technik.kick : 0.3);
    }
    // Raketen von der Rampe auf dem Dach (Runde 55): die Serverzeit des Starts in die Uhr dieses Bilds umrechnen
    while (raketenNeu.length) {
      const rk = raketenNeu.shift();
      const t0 = time + Math.max(0, (rk.ab - serverJetzt) / 1000);
      saal.rakete?.({ t0, x: RAMPE.x, y0: DACH.hoch + 1.25, z: RAMPE.z - 0.28 + (rk.nr % 3) * 0.28, farbe: rk.farbe });
      saal.oben.rampeAbschuss?.(t0);
    }
    // Flaschendrehen: jede Flasche läuft aus und bleibt beim gelosten Platz stehen; dann erfährt es die Seite
    for (const [ecke, dreh] of flaschenDreh) {
      const { winkel, fertig } = flascheWinkel(dreh, serverJetzt);
      saal.flaschen.gruppen[ecke].rotation.y = winkel;
      if (fertig && !dreh.gemeldet) {
        dreh.gemeldet = true;
        opts.onFlascheFertig?.(dreh);
      }
    }
    schwall.update(schwallFaelle);
    schwallFaelle.length = 0;
    pfuetzen.update(serverJetzt);
    staebeInSicht(time);
    glasInSicht(dt);
    doenerInSicht();
    marshInSicht(time);
    kippeInSicht(time);
    // der Seite sagen, ob man selbst gerade schläft (sie legt dann einen Schleier übers Bild)
    const ichPenne = schlaeft(ich, serverJetzt);
    if (ichPenne !== schlafGemeldet) {
      schlafGemeldet = ichPenne;
      opts.onSchlaf?.(ichPenne);
    }

    // Barkeeper: schaut zum nächsten Gast vor der Bar (sonst in den Saal), reicht beim Bestellen das Glas herüber
    // (Runde 78: hat jemand Schicht, geht er auf den letzten Hocker und macht Pause — das rechnet scene/schicht3d.js)
    if (!schicht3d.keeper(keeper, time, dt)) {
      let gast = null;
      let gastWeit = 6.5;
      for (const f of figuren.values()) {
        const d = Math.hypot(f.x - keeper.x, f.z - keeper.z);
        if (f.x < keeper.x - 0.8 && d < gastWeit) {
          gast = f;
          gastWeit = d;
        }
      }
      keeper.r = winkelLerp(keeper.r, gast ? Math.atan2(gast.x - keeper.x, gast.z - keeper.z) : -Math.PI / 2, 1 - Math.exp(-dt * 5));
      keeper.holder.rotation.y = keeper.r;
      if (keeper.gibt > 0) {
        keeper.gibt = Math.max(0, keeper.gibt - dt);
        const p = Math.min(1, keeper.gibt / 0.25, (1 - keeper.gibt) / 0.25);
        keeper.av.hands[0].position.set(lerp(HAND_RUHE[0].x, -0.25, p), lerp(HAND_RUHE[0].y, 1.3, p), lerp(HAND_RUHE[0].z, 1.05, p));
        if (keeper.gibt === 0) keeper.av.hands[0].position.copy(HAND_RUHE[0]);
      }
      // Geheimnis: hat jemand an der Bar „tanz“ gesagt, legt er ein paar Sekunden los (im Takt, wenn Musik läuft)
      if (time < keeperTanzBis) keeper.av.bewegung("twist", { fade: 0.3, bpm: saal.technik.spielt ? saal.technik.stand.tempo : 0, takt: saal.technik.spielt ? saal.technik.takt : null });
      else keeper.av.bewegung("idle");
      keeper.av.update(time, dt);
    }
    // Stammgäste der Schicht: kommen, sitzen, trinken, gehen; ihre Schilder nur, wo man die Bar sehen kann (auf der
    // Saalebene im Saal — nicht von der Empore, aus dem Anbau, der Kabine, dem geschlossenen Würfel oder der Bahn)
    schicht3d.update(time, dt, serverJetzt, {
      schilder: meineEbene === EBENE.saal && Math.abs(meinBoden) < 2.5 && zoneBei(meinOrt.x, meinOrt.z) === "saal" && !imAnbau(meinOrt.x, meinOrt.z) && !kabineZu() && !spiegel && !foto && !zugFern && !geisterDrin(ich) && !(wf && wf.wand > 0.4 && wuerfelInnen()),
      kamera: camera,
      hoehe: canvas.clientHeight,
    });
    // Mixstation (Runde 82): Flaschen, Hahn, Shaker und Löffel bewegen; was dabei ins Glas läuft, zählt ../mixen.js
    mixstation.update(dt, time, camera);
    const mixSlot = schichtIch() ? schicht3d.slotVon(ich) : null;
    if (mixSlot === null && mixHalt) mixLoslassen("alle");
    if (mixSlot !== mixSlotGezeigt || mixStand.rev !== mixRevGezeigt) {
      mixSlotGezeigt = mixSlot;
      mixRevGezeigt = mixStand.rev;
      mixstation.zeige(mixSlot, mixStand);
    }
    if (mixSlot !== null) mixMelden(time);
    // Barkeeperin auf dem Dach und Barkeeper in der Karaoke-Lobby (Runde 55): dasselbe für Gäste vor ihrem Tresen. Nur
    // rechnen, wenn man selbst auf der Ebene ist oder sie im Bild sein kann (bei „Dach auf“ fliegt man an der Terrasse
    // vorbei) — sonst stehen sie still.
    for (const [nk, nEbene, nAktiv] of [[keeperDach, EBENE.dach, meineEbene === EBENE.dach || ichHoch() > 4], [keeperKeller, EBENE.keller, meineEbene === EBENE.keller]]) {
      if (!nAktiv) continue;
      let gastD = null;
      let weitD = 6.5;
      for (const f of figuren.values()) {
        if ((f.id === ich ? meineEbene : f.ebene || 0) !== nEbene) continue;
        const d = Math.hypot(f.x - nk.x, f.z - nk.z);
        if (f.z < nk.z - 0.8 && d < weitD) {
          gastD = f;
          weitD = d;
        }
      }
      nk.r = winkelLerp(nk.r, gastD ? Math.atan2(gastD.x - nk.x, gastD.z - nk.z) : Math.PI, 1 - Math.exp(-dt * 5));
      nk.holder.rotation.y = nk.r;
      if (nk.gibt > 0) {
        nk.gibt = Math.max(0, nk.gibt - dt);
        const p = Math.min(1, nk.gibt / 0.25, (1 - nk.gibt) / 0.25);
        nk.av.hands[0].position.set(lerp(HAND_RUHE[0].x, -0.25, p), lerp(HAND_RUHE[0].y, 1.3, p), lerp(HAND_RUHE[0].z, 1.05, p));
        if (nk.gibt === 0) nk.av.hands[0].position.copy(HAND_RUHE[0]);
      }
      if (time < keeperTanzBis) nk.av.bewegung("twist", { fade: 0.3, bpm: saal.technik.spielt ? saal.technik.stand.tempo : 0, takt: saal.technik.spielt ? saal.technik.takt : null });
      else nk.av.bewegung("idle");
      nk.av.update(time, dt);
      nk.teile.update(time, dt, { kick: 0, geht: false });
    }
    // Türsteher: schaut dem Nächsten auf dem Gehweg entgegen; wer von weiter weg auf die Tür zukommt, bekommt einen Spruch
    let kommt = null;
    let kommtWeit = 7;
    for (const f of figuren.values()) {
      const d = Math.hypot(f.x - steher.x, f.z - steher.z);
      if (f.z > TUER_EINGANG.z + 0.3 && d < kommtWeit) {
        kommt = f;
        kommtWeit = d;
      }
    }
    steher.r = winkelLerp(steher.r, kommt ? Math.atan2(kommt.x - steher.x, kommt.z - steher.z) : 0, 1 - Math.exp(-dt * 4));
    steher.holder.rotation.y = steher.r;
    // Geheimnis: wirft er jemanden raus, streckt er den Arm zur Straße hin aus
    if (time < steherWirftBis) steher.av.hands[0].position.set(-0.9, 1.75, 0.35);
    else if (steherWirftBis) {
      steher.av.hands[0].position.copy(HAND_RUHE[0]);
      steherWirftBis = 0;
    }
    // Geheimnis: Kippe bekommen → er läuft durch die Tür auf die Tanzfläche, tanzt eine halbe Minute und geht zurück
    const sollWeg = time < steherTanzBis ? STEHER_LANG : 0;
    steherGeht = steherWeg !== sollWeg;
    if (steherGeht || steherWeg > 0) {
      const hin = sollWeg > steherWeg;
      if (steherGeht) steherWeg += Math.sign(sollWeg - steherWeg) * Math.min(Math.abs(sollWeg - steherWeg), dt * 6.5);
      steherPunkt(steherWeg, steherZiel);
      steher.x = steherZiel.x;
      steher.z = steherZiel.z;
      steher.holder.position.set(steherZiel.x, FUSS + hochBei(steherZiel.x, steherZiel.z), steherZiel.z);
      // im Gehen schaut er in Laufrichtung, beim Tanzen zur Bühne
      steher.r = steherGeht ? steherZiel.r + (hin ? 0 : Math.PI) : Math.PI;
      steher.holder.rotation.y = steher.r;
    }
    if (steherGeht) steher.av.bewegung("jog", { tempo: 1.3 });
    else if (steherWeg > 0) steher.av.bewegung("shuffle", { fade: 0.3, bpm: saal.technik.spielt ? saal.technik.stand.tempo : 0, takt: saal.technik.spielt ? saal.technik.takt : null });
    else steher.av.bewegung("idle");
    steherGeheim.update(); // (gefesselt: die Hände bleiben hinter dem Rücken)
    steher.av.update(time, dt);
    // Dönermann: schaut dem Nächsten vor der Theke entgegen, hält den Döner vor sich und reicht ihn beim Bestellen hinaus
    let kunde = null;
    let kundeWeit = 5.5;
    for (const f of figuren.values()) {
      const d = Math.hypot(f.x - doenerMann.x, f.z - doenerMann.z);
      if (f.z < doenerMann.z - 0.9 && f.z > TUER_EINGANG.z && d < kundeWeit) {
        kunde = f;
        kundeWeit = d;
      }
    }
    doenerMann.r = winkelLerp(doenerMann.r, kunde ? Math.atan2(kunde.x - doenerMann.x, kunde.z - doenerMann.z) : Math.PI, 1 - Math.exp(-dt * 4));
    doenerMann.holder.rotation.y = doenerMann.r;
    doenerMann.gibt = Math.max(0, doenerMann.gibt - dt);
    const reicht = doenerMann.gibt > 0 ? Math.sin((1 - doenerMann.gibt / 0.9) * Math.PI) : 0;
    doenerMann.av.hands[0].position.set(lerp(-0.32, -0.12, reicht), lerp(1.18, 1.3, reicht), lerp(0.62, 1.2, reicht));
    doenerMann.av.bewegung("idle");
    doenerMann.av.update(time, dt);
    // Verkäufer der Festwiese (Runde 84): schauen dem Nächsten vor ihrer Theke entgegen und reichen beim Kaufen die Ware
    // hinaus — wie der Dönermann. Gezeichnet und gerechnet nur, wenn die Kamera in der Budengasse oder an ihren beiden
    // Enden steht: Die Buden öffnen sich zur Gasse, von Platz und Weg verdecken Zaun und Seitenwände sie (gemessen: beide
    // zusammen 45 Zeichenaufrufe und 0,5 ms je Bild, wenn man vor ihnen steht)
    const kp = camera.getWorldPosition(budenKam);
    const budenNah = meineEbene === EBENE.saal && kp.x > 43.5 && kp.z > -26 && kp.z < 22;
    for (const v of Object.values(budenVerkaeufer)) {
      const nah = budenNah && Math.hypot(kp.x - v.x, kp.z - v.z) < 30;
      v.holder.visible = nah;
      if (!nah) continue;
      let vorn = null;
      let vornWeit = 5;
      for (const f of figuren.values()) {
        const d = Math.hypot(f.x - v.x, f.z - v.z);
        if (f.x < v.x - 1.2 && d < vornWeit && (f.ebene || 0) === EBENE.saal) {
          vorn = f;
          vornWeit = d;
        }
      }
      v.r = winkelLerp(v.r, vorn ? Math.atan2(vorn.x - v.x, vorn.z - v.z) : -Math.PI / 2, 1 - Math.exp(-dt * 4));
      v.holder.rotation.y = v.r;
      v.gibt = Math.max(0, v.gibt - dt);
      const gibt = v.gibt > 0 ? Math.sin((1 - v.gibt / 0.9) * Math.PI) : 0;
      v.av.hands[0].position.set(lerp(-0.32, -0.12, gibt), lerp(1.18, 1.3, gibt), lerp(0.62, 1.2, gibt));
      v.av.bewegung("idle");
      v.av.update(time, dt);
    }
    const zumSteher = Math.hypot(meinOrt.x - STEHER.x, meinOrt.z - STEHER.z);
    if (zumSteher > STEHER.fern) steherScharf = true;
    else if (steherScharf && steherWeg === 0 && zumSteher < STEHER.nah && meinOrt.z > TUER_EINGANG.z + 0.6) {
      steherScharf = false;
      opts.onSteher?.(Math.floor(Math.random() * SPRUECHE.length), steherGeheim.gefesselt);
    }

    // Kamera
    const s = Math.sin(meinOrt.r);
    const c = Math.cos(meinOrt.r);
    const cn = Math.cos(neigung);
    // „Dach auf“: wer mitfliegt, dessen Kamera steigt mit. Solange sie dabei durch das Dach muss, bleibt sie über
    // der Luke (sonst führe sie durch die Dachplatte); weiter oben darf sie wieder bis über die Saalwände hinaus.
    // fh: wie hoch einen „Dach auf“, die Abfahrt oder der Käfig gerade trägt — OHNE die Höhe der Ebene. (Bis
    // 27.11.2026 stand hier ichHoch() samt Ebene: Auf der Empore (3,8 m) galt man dadurch als fliegend, und die Kamera
    // klemmte auf den Bereich unter der Dachluke, mitten über dem Saal — in der VIP-Lounge stand sie bis zu 10 m
    // hinter einem, und Wände und Decken der VIP-Räume galten für sie nicht.)
    const fh = ichHoch() - ebeneHoch(meineEbene, meinOrt.z) - poolTief(meineEbene, meinOrt.x, meinOrt.z);
    const mh = meinBoden;
    // eigener Sprung: die Ich-Sicht springt ganz mit; von hinten und von vorn hüpft die Figur erst im Bild und die
    // Kamera steigt nur bei den hohen Sprüngen über dem Dach hinterher
    const luftIch = figuren.get(ich)?.luft || 0;
    const mhK = mh + Math.max(0, luftIch - SPRUNG_KAMERA_AB);
    const eng = fh > 0.3 ? 1 - Math.max(0, Math.min(1, (fh - 9) / 3)) : 0;
    // Abfahrt: im Schacht bleibt die Kamera über der eigenen Plattform; tief in der Halle hat sie freien Raum
    // (wer im Käfig mitfährt, bleibt im Schacht des Käfigs)
    const SCH = fh < -0.3 ? (ichTeil ? PLATTFORMEN[ichTeil] : kaefigVon.has(ich) ? kaefigSchacht(KAEFIGE[kaefigVon.get(ich)]) : null) : null;
    const frei = SCH ? Math.max(0, Math.min(1, (-fh + HALLE.decke - 6) / 5)) : 0;
    // Im Klo (ein kleiner Raum mit eigener Decke) bleibt die Kamera in seinen Wänden und unter seiner Decke.
    const imK = imKlo(meinOrt.x, meinOrt.z);
    // draußen bleibt die Kamera über dem Gehweg bzw. im Hof (sonst stünde sie in der Fassade oder in einem Haus)
    const zoneIch = zoneBei(meinOrt.x, meinOrt.z);
    // im Untergeschoss bleibt die Kamera in den Wänden der Kabine bzw. des Flurs und unter der Decke
    const kabIch = kabineBei(meinOrt.x, meinOrt.z, meineEbene);
    // in einem VIP-Raum im Anbau: in dessen Wänden und unter seiner Decke (seit 27.11.2026)
    const imV = vipRaumBei(meinOrt.x, meinOrt.z, meineEbene);
    const vR = imV >= 0 ? VIP_RAEUME.raeume[imV] : null;
    // in der Halle des Casinos (Runde 59): die Kamera bleibt in der Halle, darf weit zurück und bis unter die hohe Decke
    const imHalleIch = vR?.id === "casino" && inHalle(meinOrt.x, meinOrt.z, meineEbene);
    const vTZ = vR ? (vR.z0 + vR.z1) / 2 : 0;
    const imDurchgang = !!vR && meinOrt.x > VIP_RAEUME.x1 - 0.9;
    // im Anbau rechts neben der Bar (Runde 59): in dessen Räumen bzw. im Gang durch die Tür und den Vorhang
    // (Runde 81: am Notausgang hinten rechts genauso — ein schmaler Gang durch die Tür bis auf die Festwiese)
    const anbauAus = meineEbene === EBENE.saal && Math.abs(fh) < 0.3 ? anbauKamera(meinOrt.x, meinOrt.z) || notausgangKamera(meinOrt.x, meinOrt.z) : null;
    // im dichten Illusionswürfel bleibt die Kamera zwischen dessen Wänden (sonst sähe man von hinten auf die Bildschirme)
    const wuerfelAus = wf && wf.wand > 0.4 && wuerfelInnen() ? { x0: WUERFEL.x0 - 0.1, x1: WUERFEL.x1 + 0.1, z0: WUERFEL.z0 - 0.1, z1: WUERFEL.z1 + 0.1 } : null;
    const AUS = wuerfelAus ? wuerfelAus : anbauAus ? anbauAus : imDurchgang ? { x0: VIP_RAEUME.x0 - 0.15, x1: -19.25, z0: vTZ - 0.9, z1: vTZ + 0.9 } : vR ? (vR.id === "casino" ? { x0: CASINO.halle.x0 - 0.15, x1: imHalleIch ? -26.51 : VIP_RAEUME.x1 + 0.15, z0: (imHalleIch ? CASINO.halle.z0 : vR.z0) - 0.15, z1: vR.z1 + 0.15 } : { x0: VIP_RAEUME.x0 - 0.15, x1: VIP_RAEUME.x1 + 0.15, z0: vR.z0 - 0.15, z1: vR.z1 + 0.15 }) : kabIch >= 0 ? { x0: KABINEN[kabIch].x0 - 0.15, x1: KABINEN[kabIch].x1 + 0.15, z0: KABINEN[kabIch].z0 - 0.15, z1: KABINEN[kabIch].z1 + 0.15 } : meineEbene === EBENE.keller ? { x0: UG.x0 - 0.15, x1: UG.x1 + 0.15, z0: UG.flurZ - 0.15, z1: UG.z1 + 0.15 } : zoneIch === "festwiese" ? wieseKamera(meinOrt.x, meinOrt.z) : zoneIch === "strasse" ? { x0: STRASSE.x0, x1: STRASSE.x1, z0: STRASSE.z0 + 0.45, z1: STRASSE.z1 + 0.4 } : meineEbene === EBENE.saal && zoneIch === "spass" ? { x0: SPASS.x0, x1: SPASS.x1, z0: SPASS.z0, z1: SPASS.z1 + 0.4 } : zoneIch === "hof" ? { x0: HOF.x0, x1: meinOrt.z > TUER_EINGANG.z ? -20.95 : HOF.x1 - 0.45, z0: HOF.z0, z1: HOF.z1 } : meineEbene === EBENE.dach ? { x0: DACH.x0 - 2.5, x1: DACH.x1 + 2.5, z0: DACH.z0 - 3, z1: DACH.z1 + 2.5 } : null;
    const camX = (x) => (AUS ? Math.max(AUS.x0 + 0.35, Math.min(AUS.x1 - 0.35, x)) : SCH ? Math.max(lerp(SCH.x0 + 0.35, -HALLE.radius + 25, frei), Math.min(lerp(SCH.x1 - 0.35, HALLE.radius - 25, frei), x)) : imK ? Math.max(KLO.x0 + 0.3, Math.min(KLO.x1 - 0.25, x)) : Math.max(lerp(-SAAL.halbX + 0.4, -LUKE.x + 0.5, eng), Math.min(lerp(SAAL.halbX - 0.4, LUKE.x - 0.5, eng), x)));
    const camZ = (z) => (AUS ? Math.max(AUS.z0 + 0.35, Math.min(AUS.z1 - 0.35, z)) : SCH ? Math.max(lerp(SCH.z0 + 0.35, HALLE.mitteZ - HALLE.radius + 25, frei), Math.min(lerp(SCH.z1 - 0.35, HALLE.mitteZ + HALLE.radius - 25, frei), z)) : imK ? Math.max(KLO.z0 + 0.3, Math.min(KLO.z1 - 0.25, z)) : Math.max(lerp(-SAAL.halbZ + 0.4, LUKE.z0 + 0.5, eng), Math.min(lerp(SAAL.halbZ - 0.4, LUKE.z1 - 0.5, eng), z)));
    // Billard (Runde 59): beim Zielen hinter der Weißen entlang der Queue, sonst von der eigenen Seite auf den Tisch
    const billardKam = geraetVon.get(ich)?.art === "billard" ? saal.anbau.billard.kamera(geraetVon.get(ich).platz, dtEcht) : null;
    if (foto) {
      // Fotobox: man sieht sich durch die Kamera vor der Kabine
      camera.position.set(FOTOBOX.kamera.x, FOTOBOX.kamera.y, FOTOBOX.kamera.z);
    } else if (anprobe) {
      // Umziehen: von vorn auf den eigenen Blob schauen
      camera.position.set(meinOrt.x + s * 4.4, 2.3 + mh, meinOrt.z + c * 4.4);
    } else if (dartsIch !== null) {
      // Darts: aus den Augen an der Wurflinie auf die Scheibe (der Blickwinkel wird enger — wie Zielen)
      const d = DARTS[dartsIch];
      camera.position.set(d.steh.x - 0.2, mh + AUGE - 0.1, d.steh.z);
    } else if (geraetVon.get(ich)?.art === "greifer") {
      // Greifautomat: über die eigene Schulter von schräg oben in den Glaskasten
      camera.position.set(GREIFER.x + 0.1, mh + 2.15, GREIFER.steh.z + 0.75);
    } else if (geraetVon.get(ich)?.art === "kicker") {
      // Kicker: von hinter dem eigenen Platz schräg auf den Tisch
      const s = geraetVon.get(ich).seite ? 1 : -1;
      // (seit Runde 39 höher und steiler — Nutzer: „eher von bisschen weiter oben zeigen statt so seitlich“)
      camera.position.set(KICKER.x, mh + 4.2, KICKER.z + s * (KICKER.steh - 0.35));
    } else if (geraetVon.get(ich)?.art === "lukas") {
      // Hau den Lukas: von hinten rechts, damit man Hammer, Klotz und Glocke zugleich sieht
      // (Abstände wie beim ungedrehten Lukas: 2 m links vom Stehplatz, 2,5 m dahinter — seit Runde 73 mit ihm gedreht)
      const kp = lukasWelt(-0.06 - 2.0, 1.94 + 2.5);
      camera.position.set(kp.x, mh + 2.8, kp.z);
    } else if (geraetVon.get(ich)?.art === "flipper") {
      // Flipper: knapp über dem eigenen Kopf, steil auf das Spielfeld — Klappen unten im Bild, Pilze oben, der Aufsatz
      // bleibt darüber (die Punkte stehen im Kasten oben)
      camera.position.set(FLIPPER.mitteX - 1.25, mh + 2.0, FLIPPER.orte[geraetVon.get(ich).nr].z);
    } else if (billardKam) {
      camera.position.set(billardKam.pos.x, billardKam.pos.y, billardKam.pos.z);
    } else if (hockeyVon.has(ich)) {
      // Airhockey: von hinter dem eigenen Platz schräg auf den Tisch
      const d = hockeyVon.get(ich) ? 1 : -1;
      camera.position.set(HOCKEY.x + d * (HOCKEY.steh + 0.75), 3.05, HOCKEY.z);
    } else if (vonVorn()) {
      // sich von vorne ansehen: die Kamera steht vor der Figur und schaut sie an; mit der Maus dreht man sich davor.
      // Steht man mit dem Gesicht zur Wand, ist davor kein Platz — dann schaut sie schräg von der Seite (der erste
      // Winkel, bei dem sie im Saal bleibt), statt einem im Gesicht zu kleben.
      let vx = 0;
      let vz = 0;
      // im Sitzen zählt, wohin die Figur schaut (wie das Sofa steht), nicht wohin man sich gerade umsieht
      const vr = spiegel && spiegelBlick !== null ? spiegelBlick : sitzVon.has(ich) ? SITZE[sitzVon.get(ich)].r : meinOrt.r;
      const vornWeit = radSicht ? 6.4 : spiegel ? 4.4 : VORN_ABSTAND;
      suche: for (const w of VORN_WINKEL) {
        for (const nah of VORN_NAEHER) {
          vx = meinOrt.x + Math.sin(vr + w) * vornWeit * nah;
          vz = meinOrt.z + Math.cos(vr + w) * vornWeit * nah;
          // auf der schwebenden Fläche steht kein Möbel im Weg — dort zählt nur, ob die Kamera Platz hat
          if (camX(vx) === vx && camZ(vz) === vz && (fh !== 0 || sichtFrei(vx, vz))) break suche;
        }
      }
      camera.position.set(camX(vx), 2.2 + mhK, camZ(vz));
    } else if (ansicht === "ich") {
      camera.position.set(meinOrt.x + s * 0.3, mh + luftIch + AUGE - (sitzVon.has(ich) ? (SITZE[sitzVon.get(ich)].boden ? BODEN_SITZ_AUGE : SITZ_AUGE) : bjSass ? SITZ_AUGE - 0.07 : haltungVon.get(ich) === "sitzt" ? BODEN_SITZ_AUGE : haltungVon.get(ich) === "liegt" ? AUGE - 0.45 : dropHocke * 0.55 - dropSprung * 1.15), meinOrt.z + c * 0.3);
    } else {
      // hinter und über der Figur (Abstand per Mausrad); an den Wänden rückt sie näher, statt hindurchzuschauen
      // an einer Tür der VIP-Räume und in ihnen rückt die Kamera weich heran (1,6 m): so geht sie mit durch die Tür,
      // statt beim Wechsel der Wände zu springen
      const nahTuer = meineEbene === EBENE.empore && meinOrt.x < -18.6 && VIP_RAEUME.raeume.some((r) => Math.abs(meinOrt.z - (r.z0 + r.z1) / 2) < 1.2);
      abstandIst += (((vR && !imHalleIch) || nahTuer || anbauAus?.eng ? Math.min(abstand, 1.6) : anbauAus ? Math.min(abstand, anbauAus.weit || 3.0) : abstand) - abstandIst) * (1 - Math.exp(-dt * 10));
      const ab = abstandIst;
      // (Eisbar, Runde 61: ein L — aus dem Viertel hinter der inneren Ecke rückt die Kamera zur Figur heran, ../anbau.js)
      const [zx, zz] = eckeFrei(anbauAus?.ecke, meinOrt.x, meinOrt.z, camX(meinOrt.x - s * ab * cn), camZ(meinOrt.z - c * ab * cn));
      // unter der gläsernen VIP-Tanzfläche und ihrem Pfad (seit 27.11.2026): unter der Glasplatte bleiben
      const unterGlas = meineEbene === EBENE.saal && fh === 0 && [VIP_TANZ, VIP_PFAD].some((r) => zx > r.x0 - 0.4 && zx < r.x1 + 0.4 && zz > r.z0 - 0.4 && zz < r.z1 + 0.4);
      // im Saal bleibt sie unter der Decke; wer schwebt, hat nach oben Platz, aber nichts unter der Fläche zu suchen
      tmpV.set(zx, mhK + Math.max(0.6, Math.min(meineEbene === EBENE.keller ? KABINE.hoch - 0.3 : fh !== 0 || meineEbene === EBENE.dach || zoneIch === "festwiese" ? 40 :(imDurchgang || nahTuer ? EMPORE.hoch + VIP_RAEUME.tuerH - 0.2 : vR ? (imHalleIch ? HALLE_DECKE - 0.3 : EMPORE.hoch + VIP_RAEUME.hoch - 0.25) : anbauAus ? (anbauAus.hoch || ANBAU.hoch) - 0.25 : imK ? KLO.hoch - 0.25 : zoneIch === "spass" ? SPASS.decke - 0.3 : unterGlas ? EMPORE.hoch - 0.3 : SAAL.hoehe - 0.5) - mh, AUGE + 1.3 * Math.min(1, ab / ABSTAND.normal) - Math.sin(neigung) * ab)), zz);
      // fest an der Figur: kein Nachziehen (das fühlte sich an, als käme die Kamera verspätet hinterher). Weich ist
      // nur der Abstand beim Zoomen (abstandIst oben).
      camera.position.copy(tmpV);
      // Illusionswürfel: wer draußen steht, dessen Kamera fährt nicht durch die Wand in den Kasten — sie rückt heran
      if (wf && wf.wand > 0.4 && meineEbene === EBENE.saal && !wuerfelInnen() && camera.position.y < WUERFEL.hoch + 0.5) {
        const k = wuerfelSchnitt(meinOrt.x, meinOrt.z, tmpV.x, tmpV.z);
        if (k < 1) camera.position.set(meinOrt.x + (tmpV.x - meinOrt.x) * k, tmpV.y, meinOrt.z + (tmpV.z - meinOrt.z) * k);
      }
    }
    // in der Halle bleibt die Kamera unter deren Decke (außerhalb des Schachts wäre darüber nichts)
    if (SCH && frei > 0) camera.position.y = Math.min(camera.position.y, HALLE.decke - 0.6);
    // Bällebad (Runde 69): wer darin steckt, dessen Kamera bleibt über den Bällen — unter ihrer Fläche (und unter dem
    // Hof) wäre nichts zu sehen. Abgetaucht schaut man so knapp über die Bälle. (Höhe vor dem Ausrichten setzen: der
    // Blick unten geht von der Kamera aus.)
    if (figuren.get(ich)?.imBad && meineEbene === EBENE.saal) camera.position.y = Math.max(camera.position.y, BAELLEBAD.oben + (imBaellebad(camera.position.x, camera.position.z) ? 0.26 : 0.3));
    if (foto) camera.lookAt(FOTOBOX.x, FOTOBOX.blick.y, FOTOBOX.blick.z);
    else if (anprobe) camera.lookAt(meinOrt.x - s * 0.9, 1.5 + mh, meinOrt.z - c * 0.9);
    else if (dartsIch !== null) camera.lookAt(DARTS[dartsIch].x, mh + DARTS_HOCH, DARTS[dartsIch].z);
    else if (geraetVon.get(ich)?.art === "greifer") camera.lookAt(GREIFER.x, mh + 1.25, GREIFER.z);
    else if (geraetVon.get(ich)?.art === "kicker") camera.lookAt(KICKER.x, mh + KICKER.hoch - 0.05, KICKER.z + (geraetVon.get(ich).seite ? -0.1 : 0.1));
    else if (geraetVon.get(ich)?.art === "lukas") {
      const lz = lukasWelt(0.3, -0.6);
      camera.lookAt(lz.x, mh + 2.0, lz.z);
    }
    else if (geraetVon.get(ich)?.art === "flipper") camera.lookAt(FLIPPER.mitteX - 0.25, mh + 1.16, FLIPPER.orte[geraetVon.get(ich).nr].z);
    else if (billardKam) camera.lookAt(billardKam.ziel.x, billardKam.ziel.y, billardKam.ziel.z);
    else if (hockeyVon.has(ich)) camera.lookAt(HOCKEY.x - (hockeyVon.get(ich) ? 1 : -1) * 0.25, HOCKEY.hoch - 0.1, HOCKEY.z);
    else if (vonVorn()) {
      // in der Umkleide schaut die Kamera rechts an der Figur vorbei: so steht sie links im Bild, neben der Leiste
      const seit = spiegel ? 1.25 : 0;
      // (dreht sich die Figur im Spiegel, zählt die feste Blickrichtung — sonst wanderte der Blick mit ihr im Kreis)
      const lc = spiegel && spiegelBlick !== null ? Math.cos(spiegelBlick) : c;
      const ls = spiegel && spiegelBlick !== null ? Math.sin(spiegelBlick) : s;
      camera.lookAt(meinOrt.x + lc * seit, (sitzVon.has(ich) ? 1.35 : 1.55) + mhK, meinOrt.z - ls * seit);
    }
    else camera.lookAt(camera.position.x + s * cn * 10, camera.position.y + Math.sin(neigung) * 10 + (ansicht === "folge" ? -1.2 * Math.min(1, abstandIst / ABSTAND.normal) : 0), camera.position.z + c * cn * 10);

    // Betrunken: das Bild schwankt langsam (rollt, driftet zur Seite, nickt), der Blickwinkel atmet, und ab der
    // dritten Stufe wird es unscharf. Klingt mit dem Rausch von selbst ab.
    const suff = anprobe ? 0 : Math.min(6, rauschJetzt(rauschVon.get(ich), serverJetzt));
    if (suff > 0.05) {
      camera.rotateZ(Math.sin(time * 0.9) * 0.02 * suff);
      camera.rotateY(Math.sin(time * 0.63 + 1) * 0.018 * suff);
      camera.rotateX(Math.cos(time * 0.77) * 0.011 * suff);
    }
    // Bulle: in der Ich-Sicht sitzt die Kamera im Kopf des Reiters und macht jedes Kippen und Drehen mit; von hinten
    // bleibt sie stehen und man sieht ihn bocken
    if (reiter && reiter.id === ich && ansicht === "ich" && !vonVorn() && figuren.get(ich)) {
      const rh = figuren.get(ich).holder;
      camera.position.copy(bulleAuge.set(0, BULLE_AUGE, 0.3).applyQuaternion(rh.quaternion).add(rh.position));
      saal.spass.bulle.getWorldQuaternion(bulleQ);
      camera.quaternion.premultiply(bulleQ);
    }
    // Rutsche: die Kamera fährt mit — von hinten über der Figur, in der Ich-Sicht aus ihrem Kopf
    if (rutschtIch()) {
      const rs = rutscheStand((serverJetzt - rutschVon.get(ich)) / 1000);
      if (rs) {
        const [px, py, pz] = rs.pos;
        const [vx, vy, vz] = rs.vorn;
        if (ansicht === "ich") {
          camera.position.set(px + vx * 0.3, py + 1.9, pz + vz * 0.3);
          camera.lookAt(px + vx * 8, py + vy * 8 + 1.2, pz + vz * 8);
        } else {
          camera.position.set(px - vx * 4.2, py + 2.6 - vy * 2, pz - vz * 4.2);
          camera.lookAt(px + vx * 3, py + 1.1, pz + vz * 3);
        }
      }
    }
    // Riesenrad, Aufzug, Schießbude (Runde 59): aus den eigenen Augen, umsehen mit der Maus
    {
      const rd = radVon.get(ich);
      if (rd && serverJetzt >= rd.ab && serverJetzt < rd.bis) {
        const s = radSitz(rd.gondel, rd.platz, serverJetzt);
        camera.position.set(s.x, s.y + AUGE * 0.62, s.z);
        camera.rotation.set(neigung, meinOrt.r + Math.PI, 0, "YXZ");
      }
      // Geisterbahn (Runde 71): aus den eigenen Augen nach vorn, der Blick dreht mit Wagen und Sitz; die Maus schaut
      // sich um (meinOrt.r zählt ab dem Einsteigen vom Wagen aus). Bei Schrecks und Stößen wackelt die Kamera.
      const gb = geisterVon.get(ich);
      geisterMein = null;
      if (gb && serverJetzt >= gb.ein && serverJetzt < gb.bis) {
        const s = geisterSitz(geisterWagen(gb.wagen, serverJetzt), gb.platz);
        const w = saal.geister.wackeln;
        const zz = () => (Math.random() - 0.5) * w;
        // Auge 14 cm nach außen (weg vom Nachbarn) und 12 cm nach vorn: sonst füllte die Figur daneben ein Drittel des Bildes
        const aus = gb.platz === 1 ? 0.14 : -0.14;
        const ax = -Math.cos(s.r) * aus + Math.sin(s.r) * 0.12;
        const az = Math.sin(s.r) * aus + Math.cos(s.r) * 0.12;
        camera.position.set(s.x + ax + zz() * 0.05, s.y + AUGE * 0.62 + zz() * 0.06, s.z + az + zz() * 0.05);
        camera.rotation.set(neigung + zz() * 0.03, s.r + meinOrt.r + Math.PI + zz() * 0.03, 0, "YXZ");
        geisterMein = { tau: (serverJetzt - gb.ab) / 1000, platz: gb.platz };
        geisterKlang.schritt(geisterMein.tau, camera);
      }
      // Aufzug (Runde 60): Türen, Anzeigen, Kabinenraum am richtigen Halt. Steht man drin, bleibt die Kamera im Raum
      // (weich hineingeholt, damit sie beim Durchgehen nicht springt); steht man davor, steht sie nicht im Schacht.
      {
        const drin = inKabineIch();
        const ruck = aufzug3d.update(aufzugZ, serverJetzt, time, drin);
        kabinenRuck = ruck ? (Math.random() - 0.5) * 0.03 * ruck : 0;
        const AK = aufzugR.AUFZUG_KABINE;
        const tief = drin ? aufzugR.zuLokal(meineEbene, meinOrt.x, meinOrt.z).ld : 0;
        kabinenKamera += ((drin && (tief > 0.3 || kabineZu()) ? 1 : 0) - kabinenKamera) * (1 - Math.exp(-dt * 8));
        if (kabinenKamera < 0.002) kabinenKamera = 0;
        if (aufzugR.AUFZUG_HALTE[meineEbene]) {
          const l = aufzugR.zuLokal(meineEbene, camera.position.x, camera.position.z);
          // (Runde 61) Durch die OFFENE Tür darf die Kamera hindurch: In der Ich-Sicht sitzt sie 30 cm vor der Figur
          // und kam deshalb vor ihr an der Schachtkante an — dort hielt die Regel „nicht im Schacht“ sie 0,65 m Weg
          // (rund 0,2 s) fest, dann sprang sie 0,69 m in einem Bild hinterher (Nutzer: „kurzer Hänger beim Reinlaufen“).
          // inTuer: seitlich in der lichten Weite der Tür, 12 cm Luft zu den Blättern.
          const inTuer = Math.abs(l.la) < (AK.tuer * aufzugR.tuerBei(aufzugZ, meineEbene, Date.now() + partyVersatz)) / 2 - 0.12;
          if (kabinenKamera > 0) {
            const k = kabineZu() ? 1 : kabinenKamera;
            const ziel = aufzugR.zuWelt(meineEbene, Math.max(-AK.b / 2 + 0.22, Math.min(AK.b / 2 - 0.22, l.la)), Math.min(AK.t - 0.22, inTuer ? l.ld : Math.max(0.22, l.ld)));
            camera.position.x += (ziel.x - camera.position.x) * k;
            camera.position.z += (ziel.z - camera.position.z) * k;
            const oben = aufzugR.ETAGE_HOCH[meineEbene] + AK.h - 0.22;
            if (camera.position.y > oben) camera.position.y += (oben - camera.position.y) * k;
            camera.position.y += kabinenRuck * 2;
            if (kabinenRuck) camera.rotateX(kabinenRuck);
          } else if (!drin && !inTuer && l.ld > -AK.wand - 0.25 && l.ld < AK.t + 0.4 && Math.abs(l.la) < AK.b / 2 + 0.4 && camera.position.y < aufzug3d.hoch[meineEbene] + aufzugR.ETAGE_HOCH[meineEbene] + 0.3) {
            const raus = aufzugR.zuWelt(meineEbene, l.la, -AK.wand - 0.25);
            camera.position.x = raus.x;
            camera.position.z = raus.z;
          }
        }
      }
      if (schiessIch) {
        camera.position.set(SCHIESSBUDE.stand.x, AUGE * 0.9, SCHIESSBUDE.stand.z);
        camera.rotation.set(neigung, meinOrt.r + Math.PI, 0, "YXZ");
      }
    }
    // Achterbahn: wer mitfährt, dessen Kamera fährt mit (gerechnet wie im Saal, dann mit der Lage des Zugs); im Weltraum
    // schwebt sie mit der eigenen Figur hoch und neigt sich leicht
    if (zugAn && figuren.get(ich)?.imZug) {
      const sw = schwebeAnteil();
      if (sw > 0.01) {
        const ph = time * 0.7 + ich * 1.7;
        camera.position.y += sw * (1.25 + 0.4 * Math.sin(ph));
        camera.rotateZ(sw * 0.18 * Math.sin(ph * 0.6));
      }
      camera.position.applyMatrix4(zugM);
      camera.quaternion.premultiply(zugQ);
    }
    // Kippboden: wer oben steht, dessen Kamera kippt mit (die Lage ganz, die Blickrichtung zum Teil)
    if (fl?.kipp && figuren.get(ich)?.aufKipp) {
      kippAuf(camera.position);
      camera.quaternion.premultiply(kippKameraQ);
    }
    // Wer selbst fliegt, fällt oder hinausgetragen wird, sieht in der Ich-Sicht aus dem eigenen Kopf: Die Kamera hängt am
    // Kopf der Figur und macht jede Drehung mit (Nutzer 27.11.2026: „in der First Person das Wegfliegen richtig sehen“ —
    // vorher blieb sie aufrecht an der alten Stelle stehen). Hinein und heraus weich übergeblendet; wer auf das Gesicht
    // fällt, sieht nicht nur Boden (der Blick hebt sich etwas).
    const fi = figuren.get(ich);
    const koerperSoll = ansicht === "ich" && !vonVorn() && !anprobe && !foto && fi?.koerperSicht ? 1 : 0;
    koerperBlend += (koerperSoll - koerperBlend) * Math.min(1, dtEcht * (koerperSoll ? 10 : 4));
    if (koerperSoll) koerperHeben = fi.koerperHeben || 0;
    if (koerperBlend > 0.002 && fi?.av?.kopf) {
      fi.holder.updateMatrixWorld(true);
      fi.holder.getWorldQuaternion(koerperQ).multiply(KOERPER_UM);
      if (koerperHeben) koerperQ.multiply(koerperNick.setFromAxisAngle(X_ACHSE_K, koerperHeben));
      fi.av.kopf.getWorldPosition(koerperPos).add(koerperVor.set(0, 0, -0.28).applyQuaternion(koerperQ));
      koerperPos.y += koerperHeben * 0.25; // auf dem Bauch ein Stück über dem Boden, sonst steckt das Auge im Pflaster
      camera.position.lerp(koerperPos, koerperBlend);
      camera.quaternion.slerp(koerperQ, koerperBlend);
    }
    // an Bord des Ufos: Blick aus der Untertasse nach unten auf die Stadt (der eigene Gast ist dort unsichtbar)
    if (ufoEvt && ufoEvt.opfer === ich && ufoSek !== null && gastLage(ufoSek).art === "weg" && ufoLageJetzt?.sichtbar) {
      camera.position.set(ufoLageJetzt.x, ufoLageJetzt.y - 1.2, ufoLageJetzt.z);
      camera.lookAt(ufoLageJetzt.x * 0.6, 0, ufoLageJetzt.z * 0.6);
    }
    // Sturz von der VIP-Empore (../absturz.js) in der Ich-Sicht: aus dem Kopf der fallenden Figur, den Blick auf den Boden,
    // der näher kommt (am Kopf hängend sah man beim Überschlag im Prüfstand nur die schwarze Decke)
    if (zeitJetzt < sturzIchBis && ansicht === "ich" && !vonVorn() && fi) {
      const hp = fi.holder.position;
      camera.position.set(hp.x, hp.y + 1.1, hp.z + 0.25);
      camera.lookAt(hp.x, 0, LOSE.landung - 2.4);
    }
    const blur = low || suff < 2.5 ? 0 : Math.round((suff - 2) * 2) / 4;
    // Überladung: erst ist der Strom weg (fast schwarz), dann zündet alles auf einmal — Flammen, CO₂, Funken,
    // Blender, Konfetti, Lichtgewitter; unten drehen Ringe und Blitze durch. Der helle Nachblitz entfällt, wenn man
    // das Blitzlicht gedämpft hat.
    let dunkel = false;
    if (ueberladung) {
      if (serverJetzt >= ueberladung.bis) {
        ueberladung = null;
        for (const art of ["feuer", "co2", "funken", "blender", "konfetti"]) saal.technik.effekt(art);
        saal.unterwelt.schub();
        gewitterBis = time + 4;
        nachblitz = blitzDaempfen ? 0 : 1;
      } else dunkel = serverJetzt >= ueberladung.um;
    }
    nachblitz = Math.max(0, nachblitz - dtEcht * 3.5);
    const hell = dunkel ? 0.06 : 1 + nachblitz * 0.9;
    const filterKey = `${blur}|${Math.round(hell * 25)}`;
    if (filterKey !== unscharf) {
      unscharf = filterKey;
      canvas.style.filter = `${blur ? `blur(${blur}px) ` : ""}${hell !== 1 ? `brightness(${hell.toFixed(2)})` : ""}`.trim();
    }

    // Bildwackeln im Bass: auf jeden Schlag sackt das Bild kurz ab, nickt nach unten, rollt ein wenig und der Blick wird enger. Je
    // näher an Tanzfläche und Boxen und je lauter der DJ, desto stärker. Schalter des DJs (beben) und eigener (wackeln).
    const tk = saal.technik;
    let soll = 0;
    if (wackeln && tk.stand.beben && tk.spielt && !anprobe) {
      const weg = Math.hypot(meinOrt.x * 0.6, meinOrt.z + 6); // Abstand zur Bühnenseite der Tanzfläche (quer zählt weniger)
      const naehe = Math.max(0.3, Math.min(1, 1.25 - weg / 16));
      soll = tk.kick * tk.kick * naehe * (0.35 + 0.65 * (tk.stand.laut / 100)) * tk.bass; // Regler „Bass“ des DJs
    }
    // schlägt sofort aus, klingt weich ab
    beben = soll > beben ? soll : beben + (soll - beben) * Math.min(1, dt * 18);
    camera.position.y -= beben * BEBEN.senk;
    camera.rotateX(-beben * BEBEN.nicken);
    camera.rotateZ(beben * BEBEN.rollen * (Math.floor(tk.takt) % 2 ? 1 : -1));
    // Ausbruch unten in der Halle: trifft die Hülle die Plattform, ruckt das Bild (nur wer unten steht; eigener Schalter)
    const wu = wackeln && meinBoden < -3 ? saal.unterwelt.wucht(time) : 0;
    if (wu > 0) {
      camera.position.y += wu * 0.3;
      camera.rotateZ(Math.sin(time * 41) * 0.03 * wu);
    }
    // Teleskop (Dach, Runde 55): die Kamera sitzt am Okular und schaut das Rohr entlang; wer weggeht, ist heraus
    if (fernrohr) {
      if (meineEbene !== EBENE.dach || Math.hypot(meinOrt.x - TELESKOP.x, meinOrt.z - TELESKOP.z) > TELESKOP.nah + 0.6) teleskopAus();
      else {
        teleskopAuge(DACH.hoch, fernrohrBlick);
        camera.position.copy(fernrohrBlick.auge);
        const fb = TELESKOP.blick + fernrohr.gier;
        const fn = TELESKOP.neigung + fernrohr.nick;
        camera.lookAt(camera.position.x + Math.sin(fb) * Math.cos(fn) * 10, camera.position.y + Math.sin(fn) * 10, camera.position.z + Math.cos(fb) * Math.cos(fn) * 10);
      }
    }
    // Marshmallow: wer mit gedrückter F-Taste vom Feuer weggeht, nimmt ihn heraus
    if (fHalt !== null && !amFeuer()) {
      fHalt = null;
      opts.onMarsh?.("los");
    }
    const blickwinkel = (foto ? 66 : fernrohr ? 9 : dartsIch !== null ? 30 : geraetVon.get(ich)?.art === "flipper" ? 44 : sichtfeld) - beben * BEBEN.weit - lupeAnteil * ZEITLUPE.enger + (suff > 0.05 ? Math.sin(time * 0.5) * 0.8 * suff : 0);
    if (Math.abs(camera.fov - blickwinkel) > 0.01) {
      camera.fov = blickwinkel;
      camera.updateProjectionMatrix();
    }

    // der Seite sagen, ob man sich gerade von vorne ansieht (das Fadenkreuz läge sonst auf dem eigenen Bauch)
    if (vonVorn() !== vornGemeldet) {
      vornGemeldet = vonVorn();
      opts.onVorn?.(vornGemeldet);
    }
    // Fadenkreuz: was liegt in Reichweite? (jedes dritte Bild)
    if (gesperrt && !pausiert && bild % 3 === 0) {
      const z = vonVorn() || foto ? null : zielIm(true);
      const key = z ? z.knopf || (z.mix ? `mix:${z.mix}` : z.servieren !== undefined ? `serv${z.servieren}` : z.tier !== undefined ? `tier${z.tier}` : z.tierRaus ? "tierraus" : z.person !== undefined ? `person${z.person}` : z.geld ? `geld${z.geld}` : z.arm !== undefined ? `arm${z.arm}` : z.doener ? "doener" : z.laden ? "laden" : z.tafel ? "tafel" : z.marshNehmen ? "marsh" : z.teleskop ? "teleskop" : z.rakete ? "rakete" : z.kippe ? "kippe" : z.kaefig ? `kaefig${z.kaefig}` : z.aufzug ? `aufzug${z.aufzug}` : z.rutsche ? "rutsche" : z.lukas ? "lukas" : z.bulle ? "bulle" : z.taxi ? "taxi" : z.geister ? "geister" : z.rad ? "rad" : z.schiess ? "schiess" : z.bude ? `bude${z.bude}` : z.wiesenbar ? "wiesenbar" : z.konfetti ? "konfetti" : z.bar2 ? "bar2" : z.bar3 ? "bar3" : z.eisbar ? "eisbar" : z.billard ? "billard" : z.bar ? "bar" : z.sofa !== undefined ? `sofa${z.sofa}` : z.chips ? "chips" : z.malen !== undefined ? `malen${z.malen}` : z.fotobox ? "fotobox" : z.umkleide ? "umkleide" : z.klo ? `klo${z.klo}` : z.flasche ? "flasche" : z.anstossen !== undefined ? `prost${z.anstossen}` : z.anhaengen !== undefined ? `an${z.anhaengen}` : z.stange ? `stange${z.stange}` : z.pong ? `pong${z.pong.zug || ""}` : z.pongHin !== undefined ? "ponghin" : z.hockey !== undefined ? `hockey${z.hockey}` : z.steherKippe ? "steherKippe" : z.steherFessel ? "steherFessel" : z.steherWaffe ? "steherWaffe" : z.kaugummi ? "kaugummi" : "pult") : "";
      if (key !== zielKey) {
        zielKey = key;
        opts.onZiel?.(z);
      }
      saal.pong.zeige(z?.pong || null); // der Ring auf dem Tisch folgt dem Fadenkreuz
    }

    // Meter → Bildpunkte in einem Meter Abstand (Teilchen von Feuer und CO₂ rechnen damit ihre Größe)
    const punktMass = renderer.domElement.height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    // Eingang und Hoftür fahren auf, solange jemand davor oder dahinter steht
    const tuerNah = [false, false];
    let notNah = false;
    const hofTuerZ = (TUER_HOF.z0 + TUER_HOF.z1) / 2;
    for (const f of figuren.values()) {
      if (Math.abs(f.z - TUER_EINGANG.z) < 2.0 && Math.abs(f.x) < 2.6) tuerNah[0] = true; // (die Ankommenden stehen ab 2,2 m davor: sie halten die Tür nicht offen)
      if (Math.abs(f.x - TUER_HOF.x) < 2.5 && Math.abs(f.z - hofTuerZ) < 2.3) tuerNah[1] = true;
      // (Runde 81: der Notausgang hinten rechts schwingt nach außen auf — nur auf Höhe des Saals, nicht von der Empore)
      if (!notNah && (f.id === ich ? meineEbene : f.ebene || 0) === EBENE.saal && amNotausgang(f.x, f.z)) notNah = true;
    }
    // Razzia: Zwischensequenz — alle sehen dieselbe Kamerafahrt auf der Straße (die Stadt wird dafür mit gezeichnet)
    const schnitt = einsatz.kamera(time);
    if (schnitt) {
      camera.position.copy(schnitt.pos);
      camera.lookAt(schnitt.ziel);
    }
    const draussenIch = zoneBei(meinOrt.x, meinOrt.z) !== "saal" || meineEbene === EBENE.dach || !!schnitt || rutschtIch();
    const kabJetzt = kabineBei(meinOrt.x, meinOrt.z, meineEbene);
    if (kabJetzt !== kabGemeldet) {
      kabGemeldet = kabJetzt;
      opts.onKabine?.(kabJetzt);
    }
    // Musik: draußen leise, an einer offenen Tür lauter. Weich nachgeführt; gemeldet wird nur, was man hört.
    // (auf dem Dach kommt die Musik durch die Decke: leiser als im Saal, lauter als auf der Straße)
    // (im Untergeschoss dringt sie gedämpft durch die Decke in den Flur; in der Karaoke-Kabine läuft nur deren Lied)
    // (im WC seit 29.11.2026: bei geschlossener Tür gedämpft, offen fast wie im Saal — Nutzer: „auf Toilette die Musik
    // leiser, wenn die Tür geschlossen ist“; die Türlage vom vorigen Bild reicht). Das WC zählt in zoneBei zum Saal —
    // deshalb hier nach seinen eigenen Maßen (KLO) fragen; die erste Fassung fragte nach einer Zone „klo“, die es nie gab.
    const ichImKlo = meineEbene === EBENE.saal && imKlo(meinOrt.x, meinOrt.z);
    // (Runde 71: in der Geisterbahn, im Haus und darunter, hört man von der Party fast nichts)
    const lautSoll = geisterVon.has(ich) && saal.geister.imHaus(camera.position) ? 0.03 : meineEbene === EBENE.dach ? 0.45 : meineEbene === EBENE.keller ? (kabJetzt >= 0 ? 0 : 0.3) : ichImKlo ? (kloTuerVorher ? 0.75 : 0.18) : meineEbene === EBENE.saal && imAnbau(meinOrt.x, meinOrt.z) ? anbauLaut(meinOrt.x, meinOrt.z, saal.anbau.tuerOffen) : musikFaktor(meinOrt.x, meinOrt.z, saal.aussen.offen);
    aussenLaut += (lautSoll - aussenLaut) * Math.min(1, dt * 4);
    if (Math.abs(lautSoll - aussenLaut) < 0.01) aussenLaut = lautSoll;
    if (Math.abs(aussenLaut - aussenGemeldet) > 0.03 || (aussenLaut === lautSoll && aussenGemeldet !== lautSoll)) {
      aussenGemeldet = aussenLaut;
      opts.onAussen?.(Math.round(aussenLaut * 100) / 100);
    }
    // steht jemand an der Klotür (davor oder dahinter)? Dann fährt sie auf
    let kloTuer = false;
    const tuerZ = (KLO.tuer.z0 + KLO.tuer.z1) / 2;
    for (const f of figuren.values()) {
      if (Math.abs(f.x - KLO.x0) < 2.1 && Math.abs(f.z - tuerZ) < 1.5) {
        kloTuer = true;
        break;
      }
    }
    // Tür des Spaßraums: auf, solange jemand mit Pass davor oder dahinter steht (für alle anderen bleibt sie zu)
    const spassTuerAuf = () => {
      for (const f of figuren.values()) {
        const darf = f.id === ich ? darfVip : spassVon.has(f.id);
        if (darf && (f.id === ich ? meineEbene : f.ebene || 0) === EBENE.saal && Math.abs(f.x + 30.5) < 1.6 && Math.abs(f.z - 3.25) < 2.0) return true;
      }
      return false;
    };
    // Türen der VIP-Räume (Anbau an der linken Wand, Höhe der Empore): auf, solange dort oben jemand davor oder dahinter steht
    const vipTueren = VIP_RAEUME.raeume.map((r) => {
      const tz = (r.z0 + r.z1) / 2;
      for (const f of figuren.values()) {
        const eb = f.id === ich ? meineEbene : f.ebene || 0;
        if (eb === EBENE.empore && Math.abs(f.x + 20) < 2.1 && Math.abs(f.z - tz) < 1.6) return true;
      }
      return false;
    });
    // Schiebetüren der Karaoke-Kabinen: auf, solange jemand im Untergeschoss davor oder dahinter steht
    const kabTueren = KABINEN.map((_, k) => {
      for (const f of figuren.values()) if ((f.id === ich ? meineEbene : f.ebene || 0) === EBENE.keller && anKabinenTuer(k, f.x, f.z)) return true;
      return false;
    });
    // Lichtgewitter: Blitze schlagen von oben in die Tanzfläche ein (wo immer sie gerade ist: im Saal, über dem
    // Dach oder in der Halle unter dem Keller)
    if (time < gewitterBis) {
      gewitterIn -= dt;
      if (gewitterIn <= 0) {
        gewitterIn = 0.06 + Math.random() * 0.2;
        const by = saal.technik.flugHoch;
        gwB.set(TANZFLAECHE.x0 + Math.random() * (TANZFLAECHE.x1 - TANZFLAECHE.x0), by + 0.07, TANZFLAECHE.z0 + Math.random() * (TANZFLAECHE.z1 - TANZFLAECHE.z0));
        gwA.set(gwB.x + (Math.random() - 0.5) * 5, by + (by === 0 ? SAAL.hoehe - 0.8 : 24), gwB.z + (Math.random() - 0.5) * 5);
        gewitter.schlag(gwA, gwB, Math.random() < 0.6 ? "#e2ecff" : saal.technik.farben.a, 0.12 + Math.random() * 0.1, 0.07, by === 0 ? 0.06 : 0.16, 0.05);
        gewitterHell = blitzDaempfen ? 0.15 : 0.85;
      }
    }
    gewitter.update(dt);
    // (Runde 71: in der Geisterbahn ist von der Deko nichts zu sehen — festtage3d kennt "geister" nicht, "kabine" blendet
    // dort alles aus. Sonst sah man aus Schacht A von unten die Schneehaufen, die unter dem Haus im Boden stecken.)
    festtage3d.update(dtEcht, time, { ms: Date.now() + partyVersatz, sicht: sichtJetzt === "geister" ? "kabine" : sichtJetzt });
    wetterSchritt(dtEcht, time, schnitt, draussenIch);
    eier.update(dtEcht, time, figurOrt, mundWelt);
    geschenkMoment.update(time, (id) => {
      const o = figurOrt(id);
      if (o) o.zeigen = id === ich || !!figuren.get(id)?.holder.visible; // (in der Ich-Sicht ist die eigene Figur aus)
      return o;
    });
    // der echte Spiegel im WC wird nur gezeichnet, solange man selbst dort steht (er kostet ein zweites Bild) — und erst,
    // wenn seine Programme im Hintergrund fertig sind (siehe spiegelVorbereiten; angestoßen 4 s nach dem Start, wenn der
    // Saal steht)
    if (!spiegelGeplant && time > 4) {
      spiegelGeplant = true;
      setTimeout(spiegelVorbereiten, 0); // (außerhalb des Zeichnens: dort darf das Ziel nicht umgestellt werden)
    }
    if (saal.kloSpiegel) saal.kloSpiegel.visible = spiegelBereit && meineEbene === EBENE.saal && imKlo(meinOrt.x, meinOrt.z);
    if (spiegelBereit && !teileVorbereitet && time > 6) setTimeout(() => teileVorbereiten(), 0);
    flieger.update(dtEcht);
    gewitterHell *= Math.exp(-dtEcht * 9);
    kloTuerVorher = kloTuer;
    saal.update(dt, time, { uhr: Date.now() + partyVersatz, himmelFest: pruefHimmelFest, jetzt: Date.now() + partyVersatz + tonVersatz, daempfen: blitzDaempfen, gesperrt: zoneGesperrt(), punktMass, flug: fl, kloTuer, kabTueren, vipTueren, tueren: tuerNah, notausgang: notNah, spassTuer: spassTuerAuf(), aussen: draussenIch, kaefige: [0, 1].map((nr) => [...kaefigVon.values()].includes(nr)), kameraY: camera.position.y, kamera: camera.position, kameraObj: camera, geister: geisterMein, blitzHell: Math.max(gewitterHell, wetterHell), blaulicht: einsatzBlau });
    geisterVorbereiten(); // (Runde 77: das eben gebaute Innere der Geisterbahn vorab übersetzen und hochladen)
    // Casino (Runde 59): nur rechnen, wenn es zu sehen sein kann — sonst stehen Dealer, Kugel und Pferde still
    {
      const nahGenug = Math.hypot(camera.position.x + 32, camera.position.z + 5.5) < 70;
      const sicht = nahGenug && sichtJetzt !== "keller" && sichtJetzt !== "spass" && !(sichtJetzt === "saal" && saal.oben.vipTuerOffen(2) < 0.02);
      let leute = null;
      if (sicht) {
        leute = [];
        for (const f of figuren.values()) if (imCasino(f.x, f.z, f.id === ich ? meineEbene : f.ebene || 0)) leute.push(f);
      }
      casino3d.update(dt, time, Date.now() + partyVersatz, sicht, { kick: saal.technik.spielt ? saal.technik.kick : 0, ich, figuren: leute });
    }
    // Bierpong: der Ball fliegt; in dem Bild, in dem er ankommt, erfährt es die Seite (für den Ton)
    // Anbau (Runde 59): Tür, Vorhang, Billard abspielen, Barkeeper und Atem in der Eisbar; die Töne des Billards an die
    // Seite — laut nur, wer im Anbau ist (durch die offene Tür leise)
    saal.anbau.update(dt, time, { jetzt: Date.now() + partyVersatz, ich: figuren.has(ich) && !pausiert && !geraetVon.has(ich) && !sitzVon.has(ich) ? { id: ich, x: meinOrt.x, z: meinOrt.z, vx: eisV.x, vz: eisV.z, r: meinOrt.r, ebene: meineEbene } : null, kamera: camera.position, figuren: figuren.values(), ebeneVon: (fg) => (fg.id === ich ? meineEbene : fg.ebene || 0), wo: (id) => figuren.get(id) || null });
    // Eishockey (Runde 60): eigene Schläge an den Server, Töne an die Seite (nur wer in der Eisbar ist, hört sie)
    for (const s of saal.anbau.eis.schlaege.splice(0)) opts.onEishockey?.(s);
    if (saal.anbau.eis.klaenge.length) {
      const kp = camera.position;
      const drin = inEisbar(kp.x, kp.z) && kp.y < 5;
      const liste = saal.anbau.eis.klaenge.splice(0);
      if (drin) opts.onEisTon?.(liste.map((k) => ({ ...k, laut: Math.max(0, 1 - Math.hypot(k.x - kp.x, k.z - kp.z) / 18) })));
    }
    if (saal.anbau.billard.klaenge.length) {
      const kp = camera.position;
      const drin = imAnbau(kp.x, kp.z) && kp.y < ANBAU.hoch + 0.2;
      opts.onBillardTon?.(saal.anbau.billard.klaenge.splice(0).map((k) => ({ ...k, laut: (drin ? 1 : 0.3 * saal.anbau.tuerOffen) * Math.max(0, 1 - Math.hypot(k.x - kp.x, k.z - kp.z) / (drin ? 12 : 20)) })));
    }
    const pongWas = saal.pong.update(dt);
    if (pongWas) opts.onPongAnkunft?.(pongWas);
    // Raketen, die in diesem Bild geplatzt sind: der Seite melden (für den Ton), mit Abstand zur eigenen Kamera
    if (saal.knalle.length) {
      for (const kn of saal.knalle) opts.onKnall?.({ weit: camera.position.distanceTo(tmpV.set(kn.x, kn.y, kn.z)), gross: kn.gross });
      saal.knalle.length = 0;
    }
    if (saal.starts.length) {
      raketenZahl += saal.starts.length;
      for (const st of saal.starts) opts.onRakete?.({ weit: camera.position.distanceTo(tmpV.set(st.x, st.y, st.z)) });
      saal.starts.length = 0;
    }
    // in der Fotobox heller (wie ein Blitz, der die ganze Aufnahme über leuchtet): die Kabine hat kein eigenes Licht
    // vor dem Spiegel der Umkleide ebenso (auch bei Schwarzlicht): sonst erkennt man in der dunklen Ecke nicht, was man anzieht
    // Verstecken im Dunkeln (Runde 59): Taschenlampe, Finden, Versteckte beim Sucher ausblenden (nach den Figuren)
    versteck.update(dt, time, { figuren, meinOrt, neigung, meineEbene, ichSicht: ichSicht(), camera, jetzt: Date.now() + partyVersatz, onGefunden: (id) => opts.onGefunden?.(id) });
    // (… und im Dunkeln die Belichtung auf ein Zehntel — verstecken3d.js)
    renderer.toneMappingExposure = (foto ? 2.5 : spiegel ? 2.2 : 1.05 * (1 - 0.6 * saal.technik.uvAnteil)) * versteck.belichtung;
    // bei langsamen Bildern den Schatten nur jedes zweite Bild neu rechnen
    if (saal.schattenLicht) saal.schattenLicht.shadow.autoUpdate = dt < 0.022 || bild % 2 === 0;
    nass.update(dt, time, nasse);
    nasse.length = 0;
    // fremde Aufnahmen für die Fotowand: vor dem Hauptbild (es malt die Ecke danach wieder über)
    if (fremde.length) fremdSchritt(time);
    if (portraet) portraetSchritt(time); // (Runde 75: Bild der eigenen Figur im Geschenk-Fenster — ebenso vor dem Hauptbild)
    versteck.vorRender(); // (Verstecken: Lampen und Selbstleuchtendes nur fürs Zeichnen dimmen — danach zurück)
    // Kamera-Leinwand (Runde 82): ihr Bild VOR dem Hauptbild in eine Ecke des Spielbilds (das Hauptbild malt sie wieder
    // über), mit allem, was sichtAus gleich verbirgt; die eigene Figur nur, wenn sie nicht unter der Erde mitfährt.
    // Hat sie gezeichnet, stehen alle Matrizen schon — das Hauptbild rechnet sie nicht ein zweites Mal (zwischen beiden
    // bewegt sich nichts: sichtAus schaltet nur Sichtbarkeit, die Geisterbahn nur Lampen).
    const matrizenFertig = kameraSchritt(draussenIch, !zugUnten, dtEcht);
    // Verdecktes ausblenden (sichtAus); der Schatten der Spots fällt im Untergeschoss und auf dem Dach nirgends hin, wo
    // man hinsieht — dort wird er nicht neu gerechnet (zurück im Saal im nächsten Bild wieder)
    const sichtWeg = sichtJetzt ? sichtAus(sichtJetzt) : null;
    if (saal.schattenLicht && (sichtJetzt === "keller" || sichtJetzt === "dach")) saal.schattenLicht.shadow.autoUpdate = false;
    saal.geister.vorRender(scene); // (Runde 71: in der Geisterbahn die Figuren so dunkel wie der Raum)
    const matrizen = scene.matrixWorldAutoUpdate;
    if (matrizenFertig) scene.matrixWorldAutoUpdate = false;
    try {
      renderer.render(scene, camera);
    } finally {
      scene.matrixWorldAutoUpdate = matrizen;
    }
    saal.geister.nachRender();
    if (sichtWeg) sichtZurueck(sichtWeg);
    versteck.nachRender();
    // Kater-Brille: ab Stufe 5 sieht man doppelt (im Sparmodus nicht — dort verschwimmen nur die Namen)
    doppelt(low ? 0 : Math.max(0, Math.min(1, (suff - 4.7) / 0.8)), time);
    if (foto) fotoSchritt(time);
    opts.onFrame?.();
  }
  raf = requestAnimationFrame(frame);

  function dispose() {
    disposed = true;
    kamera3d?.dispose();
    versteck.dispose();
    wetter3d.dispose();
    festtage3d.dispose();
    tornado3d.dispose();
    wuerfel3d.dispose();
    for (const x of [handTab.plattenGeo, handTab.schirmGeo, handTab.gehaeuse, handTab.bild, handTab.tex]) x.dispose();
    flut3d.dispose();
    effekte.dispose();
    ufo3d.dispose();
    opts.onRegen?.(0);
    cancelAnimationFrame(raf);
    geisterKlang.ende();
    ro.disconnect();
    document.removeEventListener("pointerlockchange", onSperre);
    document.removeEventListener("mousemove", onMaus);
    canvas.removeEventListener("pointerdown", onRunter);
    canvas.removeEventListener("contextmenu", onKontext);
    geist?.remove();
    canvas.removeEventListener("pointermove", onBewegt);
    canvas.removeEventListener("pointerup", onHoch);
    canvas.removeEventListener("pointercancel", onHoch);
    canvas.removeEventListener("wheel", onRad);
    canvas.style.filter = "";
    window.removeEventListener("keydown", tasteRunter);
    window.removeEventListener("keyup", tasteHoch);
    window.removeEventListener("blur", onBlur);
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
    mixstation.dispose();
    schicht3d.dispose(); // (vor den Figuren: Shaker & Co. hängen an deren Händen)
    for (const f of figuren.values()) entsorge(f);
    einsatz.dispose();
    entsorge(keeper);
    keeperDach.teile.dispose();
    entsorge(keeperDach);
    keeperKeller.teile.dispose();
    entsorge(keeperKeller);
    entsorge(steher);
    nass.dispose();
    entsorge(doenerMann);
    for (const v of Object.values(budenVerkaeufer)) entsorge(v);
    if (sichtDoener) entsorgeSpeise({ group: sichtDoener });
    for (const m of sichtStaebe) {
      m.geometry.dispose();
      m.material.dispose();
    }
    figuren.clear();
    if (sichtGlas) raeumGlas(sichtGlas);
    konfetti.dispose();
    flieger.dispose();
    eier.dispose();
    geschenkMoment.dispose();
    kreisRing.geometry.dispose();
    kreisRing.material.dispose();
    for (const k of ketten) k.geometry.dispose();
    ketteMat.dispose();
    pfuetzen.dispose();
    schwall.dispose();
    saal.dispose();
    renderer.dispose();
  }

  return {
    setze,
    ortVon,
    bildschirm,
    /** Runde 85: zu einer Stelle laufen (Karte, Leute-Liste). ziel { x, z, e }, { abstand } → { ok, hinweis? } */
    geheZu: (ziel, o = {}) => geheZu(ziel, o),
    /** Runde 85: „Ich stecke fest“ — zurück an den Eingang. → { ok, hinweis? } */
    rausHelfen: () => rausHelfen(),
    /** Runde 85: wo man selbst steht (Karte): { x, z, r, e }; laeuft: ein Weg aus der Karte läuft gerade */
    meinOrt: () => ({ x: meinOrt.x, z: meinOrt.z, r: meinOrt.r, e: meineEbene, laeuft: !!auto?.navi }),
    /**
     * Runde 85: wo die anderen gerade stehen (Karte, „Hingehen“): [{ id, x, z, e }]. Wer sich beim Verstecken versteckt,
     * fehlt — bei allen, nicht nur beim Sucher (sonst könnte jemand es ihm sagen).
     */
    leuteOrte: () => [...figuren.values()].filter((f) => f.id !== ich && Number.isFinite(f.x) && Number.isFinite(f.z) && !versteck.versteckt(f.id)).map((f) => ({ id: f.id, x: f.x, z: f.z, e: f.ebene || 0 })),
    /** Runde 85: versteckt sich diese Person gerade beim Verstecken? (Leute-Liste: dann kein Ort, kein „Hingehen“) */
    versteckt: (id) => versteck.versteckt(id),
    /** Runde 85: Möbel einer Ebene für die Karte (nur das Erdgeschoss hat sie in der Szene): { rechtecke, kreise } */
    karteMoebel: (e) => (e === EBENE.saal ? { rechtecke: hind.rechtecke.filter((r) => !r.weg && Number.isFinite(r.x0 + r.x1 + r.z0 + r.z1)).map((r) => ({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1 })), kreise: hind.kreise.filter((k) => !k.weg).map((k) => ({ x: k.x, z: k.z, r: k.r })) } : { rechtecke: [], kreise: [] }),
    /** Runde 85: Sichtfeld in Grad (60–100) */
    setSichtfeld: (grad) => {
      const g = Number(grad);
      sichtfeld = Number.isFinite(g) ? Math.max(60, Math.min(100, g)) : 70;
    },
    dispose,
    setAnsicht,
    setPause,
    /**
     * Ein Fenster ist zu: sofort weiterspielen — Pause aus und die Maus wieder fangen, ohne dass man erst ins Bild
     * klicken muss. (Die Pause nimmt die Seite erst einen Augenblick später zurück; darauf zu warten hieße, dass der
     * Aufruf verpufft.) Lehnt der Browser ab (kurz nach Esc), fängt der nächste Klick.
     */
    mausFangen: () => {
      pausiert = false;
      erste = true;
      if (!window.matchMedia?.("(pointer: coarse)").matches) mausFangen();
    },
    setMausTempo: (f) => {
      mausTempo = Math.max(0.2, Math.min(4, Number(f) || 1));
    },
    /**
     * Barkeeper-Schicht (pk:schicht, Runde 78): wer hinter dem Tresen steht, Stammgäste, Zettel, Pause des Barkeepers.
     * versatzMs: Abstand der Serveruhr. Wer die Schicht übernimmt, steht danach an seinem Platz hinter dem Tresen; wer
     * Feierabend hat, wieder davor (wie der Server — die eigene Figur läuft im eigenen Browser).
     */
    schicht: (st, versatzMs) => {
      if (disposed) return;
      if (Number.isFinite(versatzMs)) partyVersatz = versatzMs;
      const war = schicht3d.slotVon(ich);
      schicht3d.setze(st, Date.now() + partyVersatz);
      schichtStand = st || null;
      const slot = schicht3d.slotVon(ich);
      if (slot !== null && (meineEbene !== EBENE.saal || !hinterBar(meinOrt.x, meinOrt.z, 0.3))) {
        const pl = SCHICHT.plaetze[slot];
        Object.assign(meinOrt, { x: pl.x, z: pl.z, r: Math.PI * 1.5 });
        meineEbene = EBENE.saal;
        auto = null;
        ortOffen = true;
      } else if (slot === null && war !== null && meineEbene === EBENE.saal && hinterBar(meinOrt.x, meinOrt.z, 0.3)) {
        Object.assign(meinOrt, { x: SCHICHT.vor, z: Math.max(-7.0, Math.min(3.0, meinOrt.z)), r: Math.PI * 1.5 });
        auto = null;
        ortOffen = true;
      }
      // (Runde 82) Schicht beginnt: Blick auf die Mixstation hinter einem, in der Ich-Sicht. Feierabend: Kamera wie
      // vorher, das Glas an der Station ist weg.
      if (war === null && slot !== null) {
        meinOrt.r = Math.PI * 0.5;
        neigung = -0.55;
        ortOffen = true;
        mixStand = neuerMix();
        if (abstand > 0) {
          mixAbstandVorher = abstand;
          setAbstand(0);
        }
      } else if (war !== null && slot === null) {
        mixLoslassen("alle");
        mixStand = neuerMix();
        if (mixAbstandVorher && abstand === 0) setAbstand(mixAbstandVorher);
        mixAbstandVorher = 0;
        mixMeldeKey = "";
        opts.onMix?.(null);
      }
    },
    /** Einmaliges Ereignis am Tresen (pk:schichtfx): serviert (Gast reagiert, Schicht reicht), sauer, tut. */
    schichtFx: (d) => {
      if (disposed || !d) return;
      schicht3d.fx(d, Number.isFinite(d.serverNow) ? d.serverNow : Date.now() + partyVersatz);
    },
    /** Was man selbst hinter dem Tresen gerade tut (von der Mixstation über onTut): shaken, zapfen, giessen, ruehren, stueck, null. */
    schichtTut: (was) => {
      if (!disposed) schicht3d.tut(ich, was ?? null);
    },
    /**
     * Steht man an der großen Bar (gleiche Regel wie der Server, Backend keller.js) oder hinter ihr auf Schicht? Die
     * Seite zeigt damit die Cocktail-Sorten und „Schicht übernehmen“ nur dort (nicht an Bar 2, Bar 3, Eisbar, Wiese).
     */
    anSchichtBar: () => schichtIch() || (meineEbene === EBENE.saal && meinOrt.x >= 13.2 && meinOrt.x <= 20.15 && meinOrt.z >= -8.6 && meinOrt.z <= 4.6 && !imAnbau(meinOrt.x, meinOrt.z)),
    /** Stand des Pults (pk:party) samt Abstand der Serveruhr zur eigenen (ms). */
    party: (stand, versatzMs = 0) => {
      if (stand) saal.technik.setze(stand);
      partyVersatz = versatzMs;
    },
    /** Einmaliger Effekt (pk:partyfx). d: was der Server mitschickt — bei der Überladung Startzeit und Schlaglänge. */
    /**
     * Geheimnis ausgelöst (pk:partyfx geheim): wer = "bar" (Barkeeper tanzt) | "tuer" (Türsteher wirft jemanden raus;
     * ichFliege: man selbst — dann steht man danach am Ende der Straße) | "doener" (nur die Sprechblase, Keller.jsx).
     */
    geheim: (wer, ichFliege = false, ms = 0, id = null) => {
      if (wer === "bar") keeperTanzBis = zeitJetzt + 8;
      else if (wer === "tuerTanz") steherTanzBis = zeitJetzt + Math.max(5, (Number(ms) || 30000) / 1000);
      else if (wer === "tuer") {
        steherWirftBis = zeitJetzt + 2.5;
        // (seit 27.11.2026 fliegt man in hohem Bogen ans Ende der Straße und fällt dort hin — bei allen zu sehen)
        const fl2 = figuren.get(id);
        if (fl2) werfen(id, { x: fl2.x, z: fl2.z }, RAUSWURF_ZIEL);
        if (ichFliege && freiIch()) {
          auto = null;
          meineEbene = EBENE.saal;
          meinOrt.x = -17.5;
          meinOrt.z = 17.6;
          meinOrt.r = Math.PI / 2;
          ortOffen = true;
        }
      }
    },
    /** Geheimnis: Spiegelregen von der Discokugel (jemand hat sie mit der Konfetti-Kanone getroffen). */
    glitzer: () => eier.glitzer(tmpV.copy(KUGEL_ORT).setY(KUGEL_ORT.y + hochBei(KUGEL_ORT.x, KUGEL_ORT.z) * 0)),
    /** Geheimnis: Kaugummiblase vor dem Gesicht der Figur id. */
    kaugummi: (id) => eier.kaugummi(id),
    /**
     * Geschenk-Fenster (Runde 75): leinwand (Canvas im Fenster) bekommt laufend das Bild der eigenen Figur, von einer
     * Kamera, die langsam um sie kreist; hinten: beginnt hinter ihr (Umhang). null hört auf.
     */
    portraet: (leinwand, { hinten = false } = {}) => {
      portraet = leinwand ? { leinwand, start: hinten ? Math.PI - 0.7 : 0.55, ab: zeitJetzt } : null;
    },
    /** Geschenk vom Betreiber (Runde 69): der Moment für alle — Lichtkegel um die Figur id, zwei Konfetti-Schüsse. */
    geschenk: (id) => {
      geschenkMoment.start(id, zeitJetzt);
      const f = figuren.get(id);
      if (!f || (id !== ich && !f.holder.visible)) return;
      const y = f.holder.position.y + 2.4;
      konfetti.schuss(f.holder.position.x, y, f.holder.position.z, f.r || 0, zeitJetzt);
      konfetti.schuss(f.holder.position.x, y, f.holder.position.z, (f.r || 0) + Math.PI, zeitJetzt + 0.25);
    },
    /** Geheimnis: die Figur id leuchtet (Hausdrink getrunken). */
    // Hausdrink: Funken um die Figur — und genauso lange rollt sie (Nutzer 27.11.2026)
    glanz: (id, sek) => {
      eier.glanz(id, sek);
      rolltBis.set(id, zeitJetzt + sek);
    },
    /** Rotes Zimmer: jemand rüttelt an den Handschellen (der Körper ruckt kurz). */
    ruetteln: (id) => ruettelt.set(id, 0.35),
    /** Jemand anderes ist hingefallen (in einer Pfütze ausgerutscht: nach hinten, r = Blickrichtung). */
    faellt: (id, r = 0) => umfallen(id, r, true, 2.4),
    /** Jemand sitzt auf dem mechanischen Bullen (ab = Startzeit beim Server, seed = Zufall für seine Bewegung). */
    bulle: (id, ab, seed) => bulleAuf(id, ab, seed),
    /** Der Reiter fliegt ab (r: wohin): im flachen Bogen vom Sattel auf die Matte. */
    bulleAb: (id, r) => {
      if (reiter && reiter.id === id) reiter = null;
      if (!figuren.has(id)) return;
      const nach = { x: BULLE.x + Math.sin(r) * (BULLE.matte - 0.4), z: BULLE.z + Math.cos(r) * (BULLE.matte - 0.4) };
      werfen(id, BULLE, nach, { boden: [-SPASS.tief + BULLE.sattel + 0.25, -SPASS.tief + 0.16], hoch: 0.9, dauer: 0.7 });
      if (id === ich) {
        Object.assign(meinOrt, { x: nach.x, z: nach.z });
        ortOffen = true;
      }
    },
    /**
     * Geheimnis (../absturz.js): id ist an der losen Stelle von der VIP-Empore gestürzt (ab = Serverzeit, x = wo). Fällt
     * mit dem Stück Geländer in den Saal; wer es selbst ist, steht danach dort unten (der Server hat einen schon hingesetzt).
     */
    absturz: (id, ab, x) => {
      if (!Number.isFinite(x)) return;
      const s0 = zeitJetzt - (Date.now() + partyVersatz - (Number(ab) || Date.now() + partyVersatz)) / 1000;
      stueckAb = s0;
      if (figuren.has(id)) werfen(id, { x, z: LOSE.kante }, { x, z: LOSE.landung }, { boden: [EMPORE.hoch, 0], hoch: 0.45, dauer: ABSTURZ.s, fall: true, ab: s0 });
      if (id === ich) {
        auto = null;
        rutsch = null;
        loseDruck = 0;
        sturzIchBis = s0 + ABSTURZ.s;
        meineEbene = EBENE.saal;
        // (der Blick geht schräg zur Tanzfläche — von hinten sieht man sich vor der Empore herunterfallen, danach die
        // Gäste und die Schwestern; mit Blick 0 schaute man unten unter die dunkle Empore)
        Object.assign(meinOrt, { x, z: LOSE.landung, r: LOSE.blick });
        ortOffen = true;
      }
    },
    /** Jemand rutscht vom Dach in den Pool (ab = Startzeit beim Server). */
    /** Verstecken im Dunkeln: jemand hat gepfiffen (pk:partyfx „pfiff“) — Welle dort; → { laut, pan } für den Ton. */
    pfiff: (x, z, e = 0) => versteck.pfiff(x, z, e),
    /** Prüfstand: Dunkelheit, Taschenlampe, wie lange wer im Lichtkegel steht. */
    _versteck: () => versteck._info(),
    rutsche: (id, ab) => {
      if (!figuren.has(id)) return;
      rutschVon.set(id, ab);
      if (id === ich) {
        auto = null;
        rutsch = null;
      }
    },
    /** Razzia (Betreiber): ab = Startzeit beim Server (Spätkommer steigen mittendrin ein). */
    razzia: (ab, art = "polizei", extra = {}) => einsatz.razzia(zeitJetzt - (Date.now() + partyVersatz - ab) / 1000, art, extra),
    /** Geheimnis Krankenwagen: id ist umgekippt (ab = Serverzeit) und liegt, bis die Schwestern kommen. */
    umgekippt: (id, ab, ziel) => einsatz.umgekippt(id, zeitJetzt - (Date.now() + partyVersatz - ab) / 1000, ziel),
    /** Geheimnis: Feuer am Sofa bei (x, z), ab = Serverzeit des Ausbruchs (pk:partyfx feuer). */
    feuer: (x, z, ab) => einsatz.feuer(x, z, zeitJetzt - (Date.now() + partyVersatz - ab) / 1000),
    /** Security holt die Person an (stand bei ort, als gerufen wurde); ab = Startzeit beim Server. */
    security: (an, ab, ort, rollen = false) => einsatz.security(an, zeitJetzt - (Date.now() + partyVersatz - ab) / 1000, ort, rollen),
    /**
     * Man selbst wurde von der Security hinausgeworfen (Zeit vom Server): ans Ende der Straße stellen — falls das Bild
     * es nicht schon getan hat (lief der Tab im Hintergrund, rechnete die Szene nicht mit).
     */
    securityRaus: (ab) => {
      const sec = einsatz.securityStand(zeitJetzt);
      if (sec && sec.an === ich && securityWurf === sec.ab) return;
      securityWurf = sec ? sec.ab : ab;
      auto = null;
      meineEbene = EBENE.saal;
      Object.assign(meinOrt, { x: RAUSWURF_ZIEL.x, z: RAUSWURF_ZIEL.z, r: Math.PI / 2 });
      ortOffen = true;
    },
    /** Geheimnis „Prost“: alle genannten Figuren mit Glas heben es. */
    prost: (ids) => {
      for (const id of ids) if (glasVon.has(id)) stoesst.set(id, ANSTOSS_S);
    },
    /** Jemand zieht an einem Automaten im VIP-Raum: Walzen drehen und halten (nr, [a, b, c], Gewinn 0 | 1 | 2). */
    automat: (nr, walzen, gewinn, jackpot = false, topf = null) => casino3d.automat(nr, walzen, gewinn, jackpot, topf),
    /** Casino (Runde 59): Stand vom Server an die Halle (setStand, runde, einsatz, bj, tresor, setCode). */
    casino: casino3d,
    partyEffekt: (art, d = null) => {
      if (art === "salve") saal.salve();
      else if (art === "gewitter") gewitterBis = zeitJetzt + GEWITTER_S;
      else if (art === "flieger") flieger.start(d?.seite);
      // Druckwelle: seit 27.11.2026 ein eigenes Ereignis (der Ausbruch gehört dem Drop — Nutzer: „für den Drop passt es,
      // so lassen“): Der Kern lädt sich auf, dann rollt eine Wand aus Licht und Gischt über das Wasser und wirft alle um
      else if (art === "druckwelle") saal.unterwelt.druckwelle();
      else if (art === "ueberladung") {
        const um = Number.isFinite(d?.um) ? d.um : Date.now() + partyVersatz;
        ueberladung = { um, bis: um + UEBERLADUNG_SCHLAEGE * Math.max(250, Math.min(1000, Number(d?.schlagMs) || 400)) };
      } else saal.technik.effekt(art);
    },
    /**
     * Jemand anderes hat in der Fotobox ausgelöst (pk:foto, Runde 69): dieselben vier Bilder aus der Kamera der Box
     * mitmachen und den Streifen an die Fotowand hängen. Höchstens drei zugleich.
     */
    fremdFoto: (id, name) => {
      if (id === ich || fremde.length >= 3) return;
      fremde.push({ ab: zeitJetzt, gemacht: 0, streifen: neuerStreifen(), name: String(name || "") });
    },
    /** Jemand anderes springt (pk:sprung); leicht: mit wenig Schwerkraft (über dem Dach). */
    sprung: (id, leicht = false) => {
      if (id !== ich && figuren.has(id)) sprungVon.set(id, { ab: zeitJetzt, leicht: !!leicht, von: figuren.get(id).bettH || 0, ...(leicht && imWuerfelJetzt(figuren.get(id)) ? WUERFEL_SPRUNG : {}) });
    },
    /**
     * Jemand anderes hüpft in der Hüpfburg mit Schwung (pk:huepf, Runde 71): h = Höhe des Hüpfers, der bei ihm gerade
     * beginnt. Gerade eingesunken oder eben erst abgesprungen: von dort aus mit dieser Höhe; sonst beim nächsten Absprung.
     */
    huepf: (id, h) => {
      if (id === ich || !figuren.has(id) || !(h > 0)) return;
      const s = huepfVon.get(id);
      if (!s) return; // (steht bei mir noch nicht auf dem Polster: dort beginnt er in der Grundhöhe)
      const st = huepfStand(s, zeitJetzt);
      if (!st.fertig && (!st.luft || zeitJetzt - s.ab < 0.35)) huepfVon.set(id, { ab: zeitJetzt, h, y0: st.y, n: s.n + 1, warLuft: true });
      else s.naechst = h;
    },
    /** Selbst springen (Knopf am Handy; am Rechner die Leertaste). */
    springe: () => {
      sprungWunsch = true;
    },
    /** Tänze-Rad offen: sich von vorn in der Mitte des Rads sehen. */
    radSicht: (an) => {
      radSicht = !!an;
      if (!an) vorschauTanz = undefined;
    },
    /** Vorschau eines Tanzes an der eigenen Figur (nur bei einem selbst; undefined = wieder der gewählte Tanz). */
    tanzVorschau: (name) => {
      vorschauTanz = name || undefined;
    },
    /** Umkleide: sich von vorn sehen, die Figur links im Bild. */
    spiegel: (an) => {
      spiegel = !!an;
      if (spiegel && spiegelBlick === null) spiegelBlick = meinOrt.r;
      else if (!spiegel && spiegelBlick !== null) {
        meinOrt.r = spiegelBlick + (spiegelUmgedreht ? Math.PI : 0); // wieder so dastehen wie vor dem Umziehen
        spiegelUmgedreht = false;
        spiegelBlick = null;
        drehZug = null;
      }
    },
    /**
     * Für die Umkleide umdrehen (Runde 56): aus dem Laden zum Anprobieren — vor der Theke wäre vor einem kein Platz für
     * die Kamera, man sah sich von hinten. Vor spiegel(true) aufrufen; spiegel(false) dreht einen wieder zur Theke.
     */
    umdrehen: () => {
      if (spiegel) return;
      meinOrt.r += Math.PI;
      spiegelUmgedreht = true;
    },
    /** Die Kritzelwand im Klo neu malen: alle Striche ([{ p, f }]). */
    kritzel: (striche) => saal.klo.kritzel(striche),
    /** Geste zu zweit (pk:zuzweit): a hat gefragt, b macht mit; kuss = so viele Flecken trägt b danach. */
    zwei: (a, b, art, kuss, solo = false) => {
      if (!ZWEI_ABSTAND[art] || !figuren.has(a) || !figuren.has(b)) return;
      // Klaps (seit Runde 47): nur der Klatschende bewegt sich; die Person bekommt ihn ab (klapsBei)
      if (solo) {
        zweiVon.set(a, { mit: b, art, t: 0, p: 0, solo: true, traf: false });
        return;
      }
      zweiVon.set(a, { mit: b, art, t: 0, p: 0 });
      zweiVon.set(b, { mit: a, art, t: 0, p: 0, kuss: art === "kuss" && Number.isFinite(kuss) ? kuss : undefined });
    },
    /** Pass oder Betreiber: darf die Treppe zur Empore hinauf. */
    setVip: (an) => {
      darfVip = !!an;
    },
    /** Darts (pk:partyfx „dart“): der Pfeil fliegt aus der Hand des Werfers in die Scheibe. */
    dart: (fx) => {
      const f = figuren.get(fx.id);
      if (f) {
        wirft.set(fx.id, WURF_S);
        f.av.hands[0].getWorldPosition(dartHand);
      } else dartHand.set(DARTS[fx.nr].steh.x, 1.3, DARTS[fx.nr].steh.z);
      // (wer selbst wirft, sieht aus den Augen: der Pfeil startet unten rechts vor der Kamera)
      if (fx.id === ich && dartsIch !== null) dartHand.set(camera.position.x - 0.35, camera.position.y - 0.35, camera.position.z - 0.3);
      saal.spass.spiele.wurf(fx, dartHand, zeitJetzt);
    },
    /** Greifautomat (pk:greifer): Stand oder, während jemand fährt, nur die Stelle des Krans. */
    greifer: (st) => st && saal.spass.spiele.setzeGreifer(st, Date.now() + partyVersatz),
    /** Kicker (pk:kicker, dreißigmal je Sekunde). */
    kicker: (st) => st && saal.spass.spiele.setzeKicker(st),
    /** Billard im Anbau (pk:billard, Runde 59): Stand — bei einem Stoß dazu der Stoß, der dann abgespielt wird. */
    billard: (m) => {
      if (!m) return;
      if (m.stoss) saal.anbau.billard.stoss(m, Date.now() + partyVersatz);
      else if (m.stand) saal.anbau.billard.setze(m.stand);
    },
    /** Eishockey in der Eisbar (pk:eishockey, Runde 60): Stand vom Server; zwingend = der Server hat den eigenen Schlag abgelehnt. */
    eishockey: (m, zwingend = false) => m?.stand && saal.anbau.eis.setze(m.stand, ich, zwingend),
    /** Billard: Kraft beim Laden (0 … 1 oder null), ist man selbst am Zug, rollen die Kugeln? */
    billardStand: () => ({ kraft: saal.anbau.billard.kraft, meinZug: saal.anbau.billard.meinZug(), rollt: saal.anbau.billard.rollt }),
    /** Flipper der anderen (pk:flipper): Kugel, Klappen, Punkte — oder `aus`, wenn das Gerät frei wurde. */
    flipperFremd: (d) => {
      if (!d || !Number.isInteger(d.nr)) return;
      if (d.nr === geraetVon.get(ich)?.nr && geraetVon.get(ich)?.art === "flipper") return; // (das eigene Spiel zeigt sich selbst)
      saal.spass.spiele.flipperZeige(d.nr, { fremd: d.aus ? null : d });
    },
    /** Handy: Abzug über den Knopf (gehalten). */
    flipperZiehen: (an) => {
      flipperZiehen = !!an;
    },
    /** Wie laut und von wo man den Kicker hört (0 … 1, Seite −1 … 1) — nur im Spaßraum. */
    klangKicker: () => {
      if (meineEbene !== EBENE.saal || zoneBei(meinOrt.x, meinOrt.z) !== "spass") return { laut: 0, pan: 0 };
      const dx = KICKER.x - meinOrt.x;
      const dz = KICKER.z - meinOrt.z;
      const d = Math.hypot(dx, dz);
      return { laut: Math.max(0, Math.min(1, 1.2 - d / 12)), pan: d > 0.5 ? Math.max(-0.9, Math.min(0.9, (dx * -Math.cos(meinOrt.r) + dz * Math.sin(meinOrt.r)) / d)) : 0 };
    },
    /** Die Seite meldet sich vom Gerät ab (Knopf oben). */
    dartsAus: () => dartsAus(),
    /** Jemand wirft von der Empore Konfetti hinunter (pk:konfetti). */
    konfetti: (id) => {
      const f = figuren.get(id);
      // von der Kante, an der die Person steht: rechts die Empore über der Bar, links die zweite VIP-Fläche
      const links = !!f && f.x < 0;
      konfetti.schuss(links ? EMPORE2.x1 + 0.2 : EMPORE.x0 - 0.2, EMPORE.hoch + 1.4, f ? f.z : 0, links ? Math.PI / 2 : -Math.PI / 2, zeitJetzt);
      if (f) wirft.set(id, WURF_S);
    },
    _oben: () => ({ ebene: meineEbene, ort: [Math.round(meinOrt.x * 100) / 100, Math.round(meinOrt.z * 100) / 100], auto: auto ? auto.punkte.map((p) => [p.x, p.y]) : null, razzia: razziaJetzt, kaefig: [...kaefigVon], hoehen: [...figuren.values()].map((f) => [f.id, f.ebene || 0, Math.round((f.hoch || 0) * 100) / 100]) }),
    _ebene: (e, x, z) => {
      meineEbene = e;
      auto = null;
      meinOrt.x = x;
      meinOrt.z = z;
      ortOffen = true;
    },
    /** Döner in der Hand (pk:doener): rest = Bisse, die übrig sind; biss = gerade abgebissen. */
    /** Marshmallow am Spieß (pk:marsh): m = { roest, halt } oder null. */
    marsh: (id, m) => {
      merkeFrisch("marsh", id);
      if (m) marshVon.set(id, { roest: Number(m.roest) || 0, halt: Number.isFinite(m.halt) ? m.halt : null });
      else marshVon.delete(id);
    },
    /** Jemand isst seinen Marshmallow: die Hand geht zum Mund. */
    marshEssen: (id) => {
      isst.set(id, ESS_S);
    },
    /** Rakete von der Rampe auf dem Dach (pk:rakete): startet zur Serverzeit d.ab; farbe: Farbe des Blobs ("#rrggbb"). */
    rakete: (d, farbe) => {
      if (!d || !Number.isFinite(d.ab)) return;
      const hsl = { h: 0.9, s: 1, l: 0.6 };
      try {
        new THREE.Color(farbe || "#ff3f9e").getHSL(hsl);
      } catch {
        /* Farbe unbekannt: pink */
      }
      raketenNeu.push({ ab: d.ab, farbe: hsl.h, nr: d.nr || 0 });
    },
    /** Schaut man gerade durchs Teleskop? (Prüfstand und Hinweise) */
    teleskop: () => !!fernrohr,
    /** Aus dem Teleskop zurück (Knopf am Handy). */
    teleskopZu: () => teleskopAus(),
    /** Prüfstand: das Teleskop schwenken (gier, nick: Bogenmaß gegen die Rohrrichtung). */
    /** Prüfstand (Runde 84): Verkäufer der Festwiese — wo, ob gezeichnet, ob sie gerade etwas reichen. */
    _buden: () => Object.fromEntries(Object.entries(budenVerkaeufer).map(([k, v]) => [k, { x: v.x, z: v.z, sichtbar: v.holder.visible, gibt: Math.round(v.gibt * 100) / 100, r: Math.round(v.r * 100) / 100 }])),
    /** Prüfstand (Runde 84): die Gruppe der Verkäufer (für _sichtVergleich: was sie an Zeichenaufrufen kosten). */
    _budenGruppe: () => saal.wiese.budenLeute,
    /** Prüfstand (Runde 84): was man selbst in der Hand isst. */
    _speise: () => ({ rest: doenerVon.get(ich) ?? null, speise: speiseVon.get(ich) || null, sicht: sichtDoenerKey }),
    _teleskop: (gier = 0, nick = 0) => {
      if (!fernrohr) teleskopAn();
      fernrohr.gier = gier;
      fernrohr.nick = nick;
    },
    // speise (Runde 84): beim Holen an den Buden der Festwiese { art: "zuckerwatte" | "crepe", sorte } — sonst Döner
    doener: (id, rest, biss = false, speise = null) => {
      merkeFrisch("doener", id);
      if (rest > 0 || biss) doenerVon.set(id, Math.max(0, rest));
      else doenerVon.delete(id);
      if (rest > 0 && !biss) {
        // gerade geholt: wer es verkauft, reicht es über die Theke
        if (speise && SPEISEN[speise.art]) speiseVon.set(id, { art: speise.art, sorte: speise.sorte });
        else speiseVon.delete(id);
        const v = speise ? budenVerkaeufer[speise.art] : null;
        if (v) v.gibt = 0.9;
        else doenerMann.gibt = 0.9;
      }
      if (biss) isst.set(id, ESS_S);
    },
    /** Rausch ohne Schluck setzen (der Döner macht nüchterner). */
    nuechtern: (id, r) => {
      if (r && Number.isFinite(r.stufe) && Number.isFinite(r.seit)) rauschVon.set(id, { stufe: r.stufe, seit: r.seit });
    },
    /** Prüfstand: wo rechte Hand und Mund jeder Figur im Saal sind (Kippe und Döner sollen an den Mund). */
    _mund: () =>
      [...figuren.values()].map((f) => {
        const r2 = (v) => Math.round(v * 100) / 100;
        return { id: f.id, hand: f.av.hands[0].getWorldPosition(new THREE.Vector3()).toArray().map(r2), mund: f.av.kopf.localToWorld(new THREE.Vector3(0, -0.17, 0.42)).toArray().map(r2), doener: [doenerVon.get(f.id) ?? null, f.doener ? f.doener.visible : null, f.doener ? f.doener.parent === f.av.hands[0] : null, f.av.hands[0].geometry?.boundingSphere?.radius ?? null] };
      }),
    _pool: () => [...figuren.values()].map((f) => ({ id: f.id, imPool: !!f.imPool, tauch: Math.round((f.tauch || 0) * 100) / 100, nass: (f.nassBis || 0) > zeitJetzt, sitz: sitzVon.get(f.id) ?? null })),
    /** Bällebad (Runde 69): wer steckt wie tief, wie hoch ist die Kamera, was fliegt. */
    _bad: () => ({ leute: [...figuren.values()].map((f) => ({ id: f.id, imBad: !!f.imBad, tauch: Math.round((f.tauch || 0) * 100) / 100, haltung: haltungVon.get(f.id) ?? null, kopf: f.av?.kopf ? Math.round((f.av.kopf.getWorldPosition(new THREE.Vector3()).y + KOPF_HALB) * 100) / 100 : null, hoehe: Math.round((new THREE.Box3().setFromObject(f.holder).max.y - f.holder.position.y + FUSS) * 100) / 100 })), kameraY: Math.round(camera.position.y * 100) / 100, ...saal.aussen.baellebad.stand() }),
    _aussen: () => ({ zone: zoneBei(meinOrt.x, meinOrt.z), offen: saal.aussen.offen.map((v) => Math.round(v * 100) / 100), notausgang: Math.round(saal.notausgang.offen * 100) / 100, laut: Math.round(aussenLaut * 100) / 100, doener: [...doenerVon] }),
    /** Knutschflecken einer Figur (nach dem Waschbecken: 0). */
    kuss: (id, zahl) => {
      merkeFrisch("kuss", id);
      if (zahl > 0) kussVon.set(id, zahl);
      else kussVon.delete(id);
    },
    /** Eine Frage an einen selbst ist offen (dann macht E mit) oder vorbei. */
    frage: (an) => {
      frageOffen = !!an;
    },
    /** Jemand wirft einen Schein an die Stange nr (1 = rechts, 2 = links); zahl = so viele liegen danach (pk:geld). */
    geld: (von, nr, zahl) => {
      const f = figuren.get(von);
      const s = nr === 2 ? 1 : 0;
      wirft.set(von, WURF_S);
      saal.geld.wurf(s, f ? { x: f.x + Math.sin(f.r) * 0.6, y: 1.9 + (f.hoch || 0), z: f.z + Math.cos(f.r) * 0.6 } : { x: stangeX(s), y: 2, z: STANGE.z + 3 }, zahl);
    },
    /** Stand des Armdrückens (pk:arm): { sp, ph, st, los, sg }. */
    arm: (st) => {
      if (st) armStand = st;
    },
    _zwei: () => ({
      zwei: [...zweiVon.keys()],
      kuss: [...kussVon],
      arm: [...armVon],
      geld: saal.geld._liegt(),
      frage: frageOffen,
      // wo die rechten Hände der beiden am Stehtisch im Saal sind (sie sollen sich über der Tischmitte treffen)
      haende: [...armVon.keys()].map((id) => figuren.get(id)?.av.hands[0].getWorldPosition(new THREE.Vector3()).toArray().map((v) => Math.round(v * 100) / 100)),
    }),
    /** Zwei stoßen an (pk:anstossen): beide heben ihr Glas. */
    anstossen: (a, b) => {
      for (const id of [a, b]) if (glasVon.has(id)) stoesst.set(id, ANSTOSS_S);
    },
    /** Die Flasche einer Sitzecke dreht sich (pk:flasche): { ecke, ab, sitz, wer, von, runden }. */
    flasche: (dreh) => {
      if (dreh && saal.flaschen.gruppen[dreh.ecke] && SITZE[dreh.sitz] && Number.isFinite(dreh.ab)) flaschenDreh.set(dreh.ecke, { ...dreh });
    },
    /** Kann man sich gerade übergeben? (betrunken genug — die Seite zeigt dann die Taste an) */
    rauschStufe: () => rauschJetzt(rauschVon.get(ich), Date.now() + partyVersatz),
    setBlitzDaempfen: (an) => {
      blitzDaempfen = !!an;
    },
    /** Abstand zwischen dem, was man hört, und der Sollstelle des Lieds (ms; misst ui/PartyMusik.jsx). */
    setTonVersatz: (ms) => {
      tonVersatz = Math.max(-2000, Math.min(2000, Number(ms) || 0));
    },
    /** Eigene Einstellung: wackelt das Bild im Bass mit? */
    /** Eigene Einstellung „Streamer-Modus“: Pimmel und Brüste bei niemandem zeichnen. */
    setStreamer: (an) => {
      streamer = !!an;
      einsatz.setStreamer(streamer); // (auch die Stripperinnen beim Krankenwagen-Einsatz)
    },
    /** Musikvideo an der LED-Wand: Loch auf/zu (an = ein Player liegt dahinter) und seine Ecken im laufenden Bild. */
    videoWand: (an) => saal.technik.videoWand(an),
    // (steht die Leinwand auf der Bühne oben — „Dach auf“, Abfahrt —, liegt das Video auf ihr, auch über den Dächern)
    // (im Untergeschoss nie: Die Leinwand liegt dann zwar oft „im Blick“ — durch Decke und Wände —, und lag ihr Bild
    // zufällig hinter dem offenen Bildschirm einer Karaoke-Kabine, schien das Musikvideo dort durch; Nutzer 29.11.2026)
    videoEcken: () => (meineEbene === EBENE.keller ? null : saal.technik.schirmOben ? videoEcken(saal.technik.flugLoch, SCHIRM.video.b / 2, SCHIRM.video.h / 2, true) : videoEcken()),
    /** Karaoke: Ecken des Bildschirms der Kabine k im Bild (wie videoEcken) — und das Loch dafür öffnen (k oder −1). */
    /** Tafel in der Lobby des Untergeschosses: was in welcher Kabine läuft (je Kabine { titel } oder null). */
    kabinenTafel: (kabinen) => saal.keller.tafel(Array.isArray(kabinen) ? kabinen : []),
    karaokeEcken: (k) => (saal.keller.karaokeLoecher[k] ? videoEcken(saal.keller.karaokeLoecher[k], KABINE.schirm.b / 2, KABINE.schirm.h / 2) : null),
    karaokeLoch: (k) => saal.keller.karaokeAn(k),
    /** Mit dem Aufzug auf eine andere Etage fahren (Saal, Dachterrasse, Untergeschoss): man steht dort vor der Tür. */
    aufzugFahren: (ziel) => {
      if (![EBENE.saal, EBENE.dach, EBENE.keller].includes(ziel) || ziel === meineEbene) return;
      meineEbene = ziel;
      Object.assign(meinOrt, aufzugHalt(ziel));
      meinOrt.r = Math.PI;
      auto = null;
      ortOffen = true;
    },
    setWackeln: (an) => {
      wackeln = !!an;
    },
    /** Jemand hat an der Bar getrunken (pk:rausch): Rausch merken, die Figur nimmt einen Schluck, der Barkeeper reicht das Glas. */
    rausch: (id, r) => {
      if (!r || !Number.isFinite(r.stufe) || !Number.isFinite(r.seit)) return;
      rauschVon.set(id, { stufe: r.stufe, seit: r.seit });
      const lang = glasVon.get(id)?.art === "trichter" ? TRICHTER_S : TRINK_S;
      trinkt.set(id, lang);
      trinkLang.set(id, lang);
      // Trichter: der Server nennt, wer ihn hält
      if (lang === TRICHTER_S && Number.isInteger(r.halter) && figuren.has(r.halter)) halterVon.set(r.halter, { fuer: id, t: 0, p: 0 });
      // das Glas nach diesem Schluck; das letzte bleibt leer in der Hand, bis der Schluck getan ist
      if (r.glas !== undefined) {
        merkeFrisch("glas", id);
        const alt = glasVon.get(id);
        if (r.glas && GETRAENKE[r.glas.art]) glasVon.set(id, r.glas);
        else if (alt) glasVon.set(id, { art: alt.art, sorte: alt.sorte, rest: 0, leer: true });
      }
    },
    /**
     * Jemand hat an der Bar ein Glas bekommen (pk:glas): der Barkeeper reicht es herüber. von (Barkeeper-Schicht,
     * Runde 78): wer es über den Tresen reicht — dann die Schicht, nicht der Barkeeper.
     */
    glas: (id, glas, neu = false, von = null) => {
      merkeFrisch("glas", id);
      if (glas && GETRAENKE[glas.art]) glasVon.set(id, glas);
      else glasVon.delete(id);
      if (neu && Number.isInteger(von) && schicht3d.dran(von)) {
        schicht3d.reiche(von, glas);
        return;
      }
      // (der Kurze, den ein Stammgast der Schicht ausgibt: kommt vom Gast, nicht vom Barkeeper auf seinem Hocker)
      if (neu && schicht3d.dran(id)) return;
      // wer auf der Dachterrasse bestellt, bekommt das Glas von der Barkeeperin dort
      if (neu) {
        const eb = id === ich ? meineEbene : figuren.get(id)?.ebene || 0;
        const wer = id === ich ? meinOrt : figuren.get(id);
        // (in der Eisbar im Anbau reicht der Barkeeper dort das Glas herüber — Runde 59)
        if (eb === EBENE.saal && wer && inEisbar(wer.x, wer.z)) saal.anbau.keeperGibt();
        else (eb === EBENE.dach ? keeperDach : eb === EBENE.keller ? keeperKeller : keeper).gibt = 1;
      }
    },
    /** Chips gegessen oder das Abklingen läuft anders (pk:bauch); biss: die Figur greift in die Schale. */
    bauch: (id, bauch, biss = false) => {
      merkeFrisch("bauch", id);
      if (bauch && Number.isFinite(bauch.stufe) && Number.isFinite(bauch.seit)) bauchVon.set(id, bauch);
      else bauchVon.delete(id);
      if (biss) isst.set(id, ESS_S);
    },
    /** Jemandem wurde etwas ins Gesicht gemalt (pk:gemalt). */
    gemalt: (id, motive) => {
      merkeFrisch("gemalt", id);
      if (Array.isArray(motive) && motive.length) gemaltVon.set(id, motive);
      else gemaltVon.delete(id);
    },
    /** Jemand übergibt sich ab der Serverzeit `ab` (pk:kotzen): Schwall, Pfütze, danach nüchterner. */
    kotzen: (id, ab, rausch, pfuetze) => {
      if (Number.isFinite(ab)) kotzt.set(id, ab);
      if (rausch && Number.isFinite(rausch.stufe) && Number.isFinite(rausch.seit)) rauschVon.set(id, { stufe: rausch.stufe, seit: rausch.seit });
      pfuetzen.dazu(pfuetze);
    },
    /** Party-Sachen einer Person (ohne Angabe: man selbst): Satz aus ../teile.js. */
    teile: (satz, id = ich) => {
      if (id === null || id === undefined) return;
      merkeFrisch("teile", id);
      if (hatTeile(satz)) teileVon.set(id, sauberTeile(satz));
      else teileVon.delete(id);
    },
    /**
     * Jemand benutzt die Sache in seiner Hand (pk:ding): Tröte ausrollen, Konfetti-Kanone abfeuern. zucken: wen der
     * Server nennt, der zuckt zusammen (der Schuss aus der Pistole des Türstehers — wer in der Nähe steht).
     */
    ding: (id, was, an, zucken) => {
      const f = figuren.get(id);
      if (!f) return;
      nutzt.set(id, NUTZ_S);
      // Peitsche: wen der Server als getroffen nennt, der zuckt zusammen
      if (was === DING.peitsche && an !== undefined && an !== null) zuckt.set(an, ZUCK_S);
      if (Array.isArray(zucken)) for (const wer of zucken) zuckt.set(wer, ZUCK_S + 0.2);
      f.teile?.benutze(zeitJetzt + 0.2); // erst heben, dann wirkt es
      if (was === DING.kanone) konfetti.schuss(f.x + Math.sin(f.r) * 0.4, 2.3 + (f.hoch || 0), f.z + Math.cos(f.r) * 0.4, f.r, zeitJetzt + 0.2);
    },
    /**
     * Wie laut und von wo man etwas hört, das bei dieser Person geschieht: → { laut (0,12…1), pan (−1 links … 1 rechts) }.
     * Bei einem selbst: volle Lautstärke aus der Mitte.
     */
    /** Steht man beim Türsteher (und er an seinem Platz)? — F mit den Handschellen fesselt dann ihn (Runde 70). */
    amSteher: () => steherWeg === 0 && Math.hypot(meinOrt.x - steher.x, meinOrt.z - steher.z) < 4,
    klangVon: (id) => {
      const f = figuren.get(id);
      if (!f || id === ich) return { laut: 1, pan: 0 };
      // durch den Boden zum Untergeschoss und durch die Wände der Karaoke-Kabinen hört man nichts (laut 0: die Seite
      // spielt den Klang dann gar nicht) — sonst störten Tröte und Rülpser aus dem Saal beim Singen
      const fe = f.ebene || 0;
      if ((fe === EBENE.keller) !== (meineEbene === EBENE.keller) || kabineBei(f.x, f.z, fe) !== kabineBei(meinOrt.x, meinOrt.z, meineEbene)) return { laut: 0, pan: 0 };
      const dx = f.x - meinOrt.x;
      const dz = f.z - meinOrt.z;
      const d = Math.hypot(dx, dz);
      // rechts vom Blick (sin r, cos r) liegt (−cos r, sin r)
      const seit = d > 0.01 ? (dx * -Math.cos(meinOrt.r) + dz * Math.sin(meinOrt.r)) / d : 0;
      return { laut: Math.max(0.12, Math.min(1, 1.15 - d / 16)), pan: Math.max(-0.9, Math.min(0.9, seit)) };
    },
    /**
     * Sprachchat: wie man die Stimme dieser Person hört → { abstand (Meter, mit Höhe), laut (0…1), pan (−1…1) }.
     * Anders als klangVon wird es mit dem Abstand ganz still, und Wände zählen (../sprach.js). null: Figur fehlt noch.
     */
    stimmeVon: (id) => {
      const f = figuren.get(id);
      if (!f || id === ich) return null;
      const dx = f.x - meinOrt.x;
      const dz = f.z - meinOrt.z;
      const flach = Math.hypot(dx, dz);
      const abstand = Math.hypot(flach, ebeneHoch(f.ebene || 0, f.z) - ebeneHoch(meineEbene, meinOrt.z));
      const seit = flach > 0.01 ? (dx * -Math.cos(meinOrt.r) + dz * Math.sin(meinOrt.r)) / flach : 0;
      const zone = (x, z, e) => (kabineBei(x, z, e) >= 0 ? `kabine${kabineBei(x, z, e)}` : zoneBei(x, z));
      const raum = raumFaktor({ zone: zone(meinOrt.x, meinOrt.z, meineEbene), ebene: meineEbene }, { zone: zone(f.x, f.z, f.ebene || 0), ebene: f.ebene || 0 }, abstand);
      return { abstand, laut: stimmLaut(abstand) * raum, pan: Math.max(-0.85, Math.min(0.85, seit)) };
    },
    /** Steht man im Untergeschoss? Dann hört man vom Saal nichts (Effekte, Feuerwerk). */
    imKeller: () => meineEbene === EBENE.keller,
    /**
     * Empfang fürs Tablet (Runde 65 — nur zum Anschauen, der Nutzer wollte Mobilfunkbalken „damit es realistischer
     * wirkt“): 4 unter freiem Himmel und auf dem Dach, 3 im Saal, 2 hinter dicken Wänden (Empore und VIP-Räume,
     * Eisbar), 1 im Untergeschoss.
     */
    netzBalken: () => {
      if (meineEbene === EBENE.keller) return 1;
      if (meineEbene === EBENE.dach) return 4;
      if (meineEbene !== EBENE.saal) return 2;
      if (inEisbar(meinOrt.x, meinOrt.z)) return 2;
      return zoneBei(meinOrt.x, meinOrt.z) === "saal" ? 3 : 4;
    },
    /** Sitzt man selbst gerade? (Die Seite zeigt dann andere Knöpfe.) */
    sitzt: () => sitzVon.has(ich),
    /** Tanzkreis aus eigener Sicht: "keiner" | "offen" (es gibt einen, man ist nicht drin) | "drin". */
    /** Bierpong (pk:pong): neuer Stand der Becher und, bei einem Wurf, der Ball von der Hand des Werfers zum Tisch. */
    pong: (d) => {
      if (!d) return;
      if (d.stand) saal.pong.setze(d.stand);
      if (!d.wurf) return;
      const f = figuren.get(d.wurf.von);
      const von = f ? { x: f.x + Math.sin(f.r) * 0.45, y: 1.4 + (f.hoch || 0), z: f.z + Math.cos(f.r) * 0.45 } : { x: PONG.x + (d.wurf.seite ? 1 : -1) * (PONG_TISCH.l + 0.6), y: 1.4, z: PONG.z };
      saal.pong.wurf(d.wurf, von);
      if (f && !nutzt.has(f.id)) nutzt.set(f.id, 0.55); // der Wurfarm geht kurz hoch
    },
    _pong: () => saal.pong._becher(),
    /** Stand des Airhockey-Tischs (pk:hockey, dreißigmal je Sekunde). */
    hockey: (st) => st && hockeyNeu(st),
    /** An welcher Seite des Airhockey-Tischs man selbst steht (0 | 1) oder null. */
    hockeySeite: () => (hockeyVon.has(ich) ? hockeyVon.get(ich) : null),
    /** Wie laut und von wo man den Airhockey-Tisch hört. */
    klangTisch: () => {
      if (meineEbene === EBENE.keller) return { laut: 0, pan: 0 }; // der Tisch steht im Saal über dem Untergeschoss
      const dx = HOCKEY.x - meinOrt.x;
      const dz = HOCKEY.z - meinOrt.z;
      const d = Math.hypot(dx, dz);
      return { laut: Math.max(0, Math.min(1, 1.2 - d / 12)), pan: d > 0.5 ? Math.max(-0.9, Math.min(0.9, (dx * -Math.cos(meinOrt.r) + dz * Math.sin(meinOrt.r)) / d)) : 0 };
    },
    kreisStand: () => (!kreis ? "keiner" : kreis.leute.includes(ich) ? "drin" : "offen"),
    /** Schaut jemand ins Menü oder aufs Pult-Tablet (ohne Angabe: man selbst)? Die Figur hält dann ein Tablet. */
    tablet: (an, id = ich) => {
      if (id === null || id === undefined) return;
      if (an) tabletVon.add(id);
      else tabletVon.delete(id);
    },
    /** Leuchtstäbe in den Händen (ohne Angabe: man selbst): nr = Farbe aus staebe.js, 0 = keine. */
    stab: (nr, id = ich) => {
      if (id === null || id === undefined) return;
      stabFrisch.set(id, performance.now());
      if (stabNr(nr)) stabVon.set(id, stabNr(nr));
      else stabVon.delete(id);
    },
    /** Tanz aus dem Rad: id = wer (ohne Angabe: man selbst), name = Bewegung oder „stopp“. */
    tanz: (name, id = ich) => {
      if (id === null || id === undefined) return;
      tanzFrisch.set(id, performance.now());
      if (name && name !== "stopp") tanzVon.set(id, name);
      else tanzVon.delete(id);
    },
    /** Wie schnell jemand tanzt (TANZ_TEMPI): id = wer (ohne Angabe: man selbst). Gilt auch mitten im Tanz. */
    tanzTempo: (t, id = ich) => {
      if (id === null || id === undefined) return;
      if (id !== ich) tanzFrisch.set(id, performance.now());
      tanzTempoVon.set(id, tanzTempo(t));
    },
    /** Sich von vorne ansehen, fest eingeschaltet (Menü, fürs Handy); am Rechner reicht es, C zu halten. */
    setVorn: (an) => {
      vornFest = !!an;
    },
    /** Umziehen: Aussehen anprobieren (null = wieder das echte); die Kamera schaut solange von vorn. */
    anprobieren: (skin) => {
      anprobe = skin || null;
      const f = figuren.get(ich);
      if (f) figur({ id: ich, skin: anprobe || echtSkin, ort: { ...meinOrt } });
    },
    /** Als DJ hinter das Pult gehen und in den Saal schauen. */
    zumDjPlatz: () => geheNach(DJ_PLATZ.x, DJ_PLATZ.z, () => blickAuf(0, 1.8, 0)),
    /**
     * Neu am Pult (pk:zumPult, seit 27.11.2026): sofort hinter das Pult versetzen, egal wo man gerade ist (Untergeschoss,
     * Dach, Spaßraum). Was einen festhielt (Sofa, Stange …), hat der Server schon gelöst. Fliegt die Bühne gerade (Dach
     * auf, Abfahrt, Achterbahn), steht man auf ihr und fliegt mit — beim Kippboden bleibt die Bühne ohnehin unten.
     */
    zumPult: () => {
      meineEbene = EBENE.saal;
      meinOrt.x = DJ_PLATZ.x;
      meinOrt.z = DJ_PLATZ.z;
      meinOrt.r = 0;
      neigung = -0.05;
      auto = null;
      ortOffen = true;
      if (flugGesperrt && fl && !fl.kipp) {
        ichTeil = "buehne";
        ichOben = true;
        opts.onFlug?.("oben");
      }
    },
    /** Riesenrad (pk:partyfx rad, Runde 59): id steigt zur Serverzeit d.ab in Gondel d.gondel (Platz d.platz), bis d.bis. */
    rad: (id, d) => {
      if (!d || !Number.isFinite(d.ab) || !Number.isFinite(d.bis)) return;
      radVon.set(id, { gondel: d.gondel, platz: d.platz, ab: d.ab, bis: d.bis });
      if (id === ich) {
        auto = null;
        rutsch = null;
        meinOrt.r = RAD_FAHRT.blick; // (Blick über den Platz auf den Club und die Stadt)
        neigung = -0.05;
      }
    },
    /** Geisterbahn (pk:partyfx geister, Runde 71): id sitzt ab d.ein im Wagen d.wagen (Platz d.platz), Abfahrt d.ab, bis d.bis. */
    geister: (id, d) => {
      if (!d || !Number.isFinite(d.ab) || !Number.isFinite(d.bis) || !Number.isFinite(d.ein)) return;
      geisterVon.set(id, { ab: d.ab, bis: d.bis, ein: d.ein, platz: d.platz === 1 ? 1 : 0, wagen: d.wagen });
      if (id === ich) {
        auto = null;
        rutsch = null;
        meinOrt.r = 0; // (ab jetzt zählt der Blick vom Wagen aus: geradeaus nach vorn)
        neigung = -0.04;
      }
    },
    /** Aufzug (pk:partyfx aufzug, Runde 59): die Fahrt für alle — wer mitfährt, steht bis d.bis in der Kabine. */
    aufzugStand: (z) => aufzugSetze(z),
    /** Kann man in der Kabine gerade eine Etage wählen? (man steht drin und sie fährt nicht) */
    inKabine: () => inKabineIch(),
    /** Steht man auf der Festwiese? (Seit Runde 60 geht man zu Fuß hin — die Karte am Bierstand hat dort mehr Getränke.) */
    aufWiese: () => meineEbene === EBENE.saal && zoneBei(meinOrt.x, meinOrt.z) === "festwiese",
    /** Steht man in der Eisbar? (Runde 62: Am Eistresen gibt es eine eigene Karte.) */
    inEisbar: () => meineEbene === EBENE.saal && inEisbar(meinOrt.x, meinOrt.z),
    /** Schießbude (Runde 59): die eigene Runde beginnt (der Server hat zugestimmt). */
    schiessStart: () => {
      schiessIch = { ab: zeitJetzt, schuss: 0, treffer: 0, punkte: 0, letzter: zeitJetzt, gemeldet: 0 };
      saal.wiese.schiessRunde(zeitJetzt);
      // (Runde 60: das Gewehr hängt an der Kamera, solange man schießt)
      if (saal.wiese.gewehr.parent !== camera) camera.add(saal.wiese.gewehr);
      saal.wiese.gewehr.visible = true;
      meinOrt.r = -Math.PI / 2; // (zu den Zielen)
      neigung = -0.1;
      ortOffen = true;
      schiessMelden();
    },
    /** Bestenliste der Schießbude (pk:partyfx schiessBest bzw. Saalstand). */
    schiessBest: (liste) => saal.wiese.bestenliste(Array.isArray(liste) ? liste : []),
    /** Prüfstand: Himmel fest um den Saal (wie bis Runde 58) — für Bilder vorher/nachher. */
    _himmelFest: (an) => {
      pruefHimmelFest = !!an;
    },
    /** Prüfstand: Aufzugkabine ganz weg (false) bzw. wie immer (true) — um ihre Kosten außerhalb der Fahrt zu messen. */
    _kabine: (an) => {
      aufzug3d.kabine.visible = !!an;
    },
    /** Prüfstand: laufende Fahrten (Aufzug, Riesenrad) und die Runde an der Schießbude. */
    _fahrt: () => ({ aufzug: aufzugZ, imAufzug: inKabineIch(), tuer: aufzugR.tuerBei(aufzugZ, meineEbene, Date.now() + partyVersatz), kamera: [camera.position.x, camera.position.y, camera.position.z], rad: [...radVon.entries()], schiess: schiessIch, ebene: meineEbene, ort: { ...meinOrt } }),
    /** Prüfstand */
    _ort: () => ({ ...meinOrt }),
    _gehe: (x, z) => geheNach(x, z),
    _rasterMs: () => rasterMs,
    _auto: () => (auto ? { punkte: auto.punkte.map((p) => [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100]), rennen: !!auto.rennen, navi: !!auto.navi } : null),
    _blick: (r, n = -0.05) => {
      meinOrt.r = r;
      neigung = n;
      ortOffen = true;
    },
    /** Prüfstand: Kamera-Leinwand — welche Kamera, wo sie steht, ob gezeichnet wird. */
    /** Tornado (pk:partyfx tornado): ab = Serverzeit des Starts. */
    tornado: (ab) => {
      tornadoAb = Number(ab) || Date.now() + partyVersatz;
      tornadoGepackt = false;
      tornadoVon.clear();
    },
    /** Flut (pk:partyfx flut): ab = Serverzeit des Starts. */
    flut: (ab) => {
      flutAb = Number(ab) || Date.now() + partyVersatz;
      tierVon.clear();
      tierLos.fill(null);
    },
    /** Ufo (pk:partyfx ufo): ab, opfer (ID des Gasts), gast { x, z } — die Höhe ist die der fliegenden Fläche jetzt. */
    ufo: (d) => {
      if (!d || !d.gast) return;
      const ab = Number(d.ab) || Date.now() + partyVersatz;
      ufoEvt = { ab, opfer: d.opfer, gast: { x: d.gast.x, y: saal.technik.flugHoch, z: d.gast.z }, ziel: ufoZiel(ab), versetzt: false };
    },
    /** Jemand setzt sich in ein Schwimmtier oder steigt aus (pk:tier): nr = Tier oder null; beim Aussteigen tier + los. */
    tier: (d) => {
      if (!d) return;
      // (ohne id: jemand hat ein freies Tier geschubst — es treibt von der neuen Stelle aus weiter)
      if (!Number.isInteger(d.id)) {
        if (Number.isInteger(d.tier) && d.los) tierLos[d.tier] = { x: d.los.x, z: d.los.z, t: zeitJetzt };
        return;
      }
      merkeFrisch("tier", d.id);
      if (Number.isInteger(d.nr)) tierVon.set(d.id, d.nr);
      else {
        tierVon.delete(d.id);
        if (Number.isInteger(d.tier) && d.los) tierLos[d.tier] = { x: d.los.x, z: d.los.z, t: zeitJetzt };
      }
    },
    /** Prüfstand: Stand der Events. */
    _raketen: () => raketenZahl,
    _events: () => ({ tornado: tornadoSek, gepackt: [...tornadoVon.keys()], flut: flutSek, pegel: flutPegelJetzt, ufo: ufoSek, ufoLage: ufoLageJetzt, gast: ufoEvt ? gastLage(ufoSek).art : null }),
    /** Hau den Lukas (pk:partyfx lukas): jemand hat zugeschlagen — der Hammer saust herunter, dann fliegt der Klotz. */
    lukasSchlag: (id, kraft, glocke) => {
      lukasSchwung.set(id, { t: 0, kraft: Math.max(0, Math.min(100, Number(kraft) || 0)), glocke: !!glocke });
    },
    /** Prüfstand: Wetter jetzt (aus der Serverzeit) und ob man im Freien steht. */
    _wetter: () => ({ ...wetterJetzt, schauer: wetterJetzt.schauer ? { ...wetterJetzt.schauer } : null }),
    /** Prüfstand: das Wetter zur Serverzeit ms zeigen (danach läuft die Zeit von dort weiter). */
    _wetterZeit: (ms) => {
      wetterVersatz = ms - (Date.now() + partyVersatz);
      wetterZuletzt = null;
    },
    /** Prüfstand: Festtagsdeko erzwingen ("weihnachten" | "halloween" | null = keine; undefined = nach dem Kalender). */
    _festtag: (f) => festtage3d.zwinge(f),
    /** Prüfstand: { festtag, bereit, erzwungen, orte } der Festtagsdeko. */
    _festtagStand: () => festtage3d.stand(),
    _kamLeinwand: (pause, weg) => ((kamPause = typeof pause === "boolean" ? pause : kamPause), weg && kamera3d && (kamera3d.weg = weg), { art: saal.technik.kamera.art, lage: { ...saal.technik.kamera.lage }, an: kamGezeigt, zeichnet: kamZeichnet, ms: Math.round(kamMs * 100) / 100, bildMs: Math.round(kamDt * 1000 * 10) / 10, pos: kamera3d ? kamera3d.kamera.position.toArray() : null, weg: kamera3d?.weg ?? null, bild: kamTex ? [kamTex.image.width, kamTex.image.height] : null }),
    _info: () => ({ ...renderer.info.render, geometrien: renderer.info.memory.geometries, programme: renderer.info.programs?.length ?? null, figuren: figuren.size }),
    /** Nur für den Prüfstand (Leistungsmessung): die Szene selbst, um Gruppen probeweise auszublenden. */
    _scene: () => scene,
    /** Prüfstand (Leistung): die Teile des Saals (Gruppen je Bereich), um ihre Kosten einzeln zu messen. */
    _saal: () => saal,
    _renderer: () => renderer,
    _shaderPruefung: (an) => {
      renderer.debug.checkShaderErrors = !!an;
    },
    _teileVorbereitet: () => teileVorbereitet,
    /** Prüfstand (Leistung, Runde 61): was der Durchgang „alles einmal an die Grafikkarte“ gekostet und geladen hat. */
    _vorabLaden: () => vorabStand,
    _geisterVorab: () => geisterVorabStand,
    /**
     * Prüfstand (Leistung): dasselbe Bild mit neu gerechnetem Schatten zweimal — alle Schattenwerfer gegen ohne die
     * kleinen Teile der Figuren (Radius in Metern unter grenze). → { kleine, anders, pixel }
     */
    _schattenVergleich: (grenze = 0.1) => {
      const w = 640;
      const h = 360;
      const rt = new THREE.WebGLRenderTarget(w, h);
      const a = new Uint8Array(w * h * 4);
      const b = new Uint8Array(w * h * 4);
      const kleine = [];
      const kugel = new THREE.Sphere();
      for (const f of figuren.values()) {
        f.holder.updateWorldMatrix(true, true);
        f.holder.traverse((o) => {
          if (!o.isMesh || !o.castShadow || !o.geometry) return;
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
          kugel.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
          if (kugel.radius < grenze) kleine.push(o);
        });
      }
      const licht = saal.schattenLicht;
      const vorher = renderer.getRenderTarget();
      renderer.setRenderTarget(rt);
      if (licht) licht.shadow.needsUpdate = true;
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(rt, 0, 0, w, h, a);
      for (const o of kleine) o.castShadow = false;
      if (licht) licht.shadow.needsUpdate = true;
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(rt, 0, 0, w, h, b);
      for (const o of kleine) o.castShadow = true;
      if (licht) licht.shadow.needsUpdate = true;
      renderer.setRenderTarget(vorher);
      rt.dispose();
      let anders = 0;
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) anders += 1;
      return { kleine: kleine.length, anders, pixel: w * h };
    },
    _vorabAus: () => {
      teileVorbereitet = true;
    },
    _sichtAbschalten: (an) => {
      sichtAbgeschaltet = !!an;
    },
    /**
     * Prüfstand (Leistung): das jetzige Bild zweimal in ein Ziel zeichnen — mit und ohne Ausblenden des Verdeckten —
     * und die Pixel vergleichen. → { ort, pixel, anders, aufrufeMit, aufrufeOhne }
     */
    /** Prüfstand (Runde 82): das Kamerabild mit und ohne die Ausblendungen aus Runde 82, Pixel für Pixel. */
    _kamVergleich: () => {
      if (!kamera3d) return null;
      const k = saal.technik.kamera;
      kamera3d.stelle(k.lage, k.bezug);
      const w = 512;
      const h = 288;
      const rt = new THREE.WebGLRenderTarget(w, h);
      const bilder = [new Uint8Array(w * h * 4), new Uint8Array(w * h * 4)];
      const aufrufe = [];
      const schatten = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      const vorher = renderer.getRenderTarget();
      try {
        [false, true].forEach((r82, i) => {
          const aus = kamAus(r82);
          const war = aus.map((o) => o.visible);
          aus.forEach((o) => (o.visible = false));
          renderer.setRenderTarget(rt);
          renderer.render(scene, kamera3d.kamera);
          aufrufe.push(renderer.info.render.calls);
          renderer.readRenderTargetPixels(rt, 0, 0, w, h, bilder[i]);
          aus.forEach((o, j) => (o.visible = war[j]));
        });
      } finally {
        renderer.setRenderTarget(vorher);
        renderer.shadowMap.autoUpdate = schatten;
        rt.dispose();
      }
      const [a, b] = bilder;
      let anders = 0;
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) anders += 1;
      return { art: k.art, anders, aufrufeOhne: aufrufe[0], aufrufeMit: aufrufe[1], vipTuer: saal.oben.vipTuerOffen(2) };
    },
    _sichtVergleich: (nur = null) => {
      const ort = sichtOrt();
      const w = 480;
      const h = 270;
      const rt = new THREE.WebGLRenderTarget(w, h);
      const a = new Uint8Array(w * h * 4);
      const b = new Uint8Array(w * h * 4);
      const schatten = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      const vorher = renderer.getRenderTarget();
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
      const ohne = renderer.info.render.calls;
      renderer.readRenderTargetPixels(rt, 0, 0, w, h, a);
      // nur: zur Fehlersuche nur eine Gruppe (Schlüssel von saal) oder "figuren" ausblenden
      let weg = [];
      if (nur === "figuren") {
        for (const f of figuren.values()) if (figurVerdeckt(f, ort) && f.holder.visible) {
          f.holder.visible = false;
          weg.push(f.holder);
        }
      } else if (nur) {
        const grp = nur.isObject3D ? nur : saal[nur]?.gruppe || saal[nur]?.g; // (Runde 61: auch ein Objekt selbst)
        if (grp?.visible) {
          grp.visible = false;
          weg.push(grp);
        }
      } else if (ort) weg = sichtAus(ort);
      renderer.render(scene, camera);
      const mit = renderer.info.render.calls;
      renderer.readRenderTargetPixels(rt, 0, 0, w, h, b);
      sichtZurueck(weg);
      renderer.setRenderTarget(vorher);
      renderer.shadowMap.autoUpdate = schatten;
      rt.dispose();
      let anders = 0;
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) anders += 1;
      return { ort, pixel: w * h, anders, aufrufeMit: mit, aufrufeOhne: ohne };
    },
    _stell: (x, z) => {
      auto = null;
      meinOrt.x = x;
      meinOrt.z = z;
      ortOffen = true;
    },
    _abstand: (a) => setAbstand(a),
    _vorn: (an) => {
      vornTaste = !!an;
    },
    _figuren: () => [...figuren.values()].map((f) => ({ id: f.id, x: f.x, z: f.z, geht: f.geht, tempo: f.tempo, tanz: tanzVon.get(f.id) || null, glas: glasVon.get(f.id) || null, sitz: sitzVon.get(f.id) ?? null, haltung: haltungVon.get(f.id) || null, dick: Math.round((f.dick || 0) * 100) / 100, gemalt: gemaltVon.get(f.id) || [], teile: teileVon.get(f.id) || null, folgt: folgtVon.get(f.id) ?? null, stange: stangeVon.has(f.id), hockey: hockeyVon.get(f.id) ?? null, luft: Math.round((f.luft || 0) * 100) / 100 })),
    _hockey: () => ({ stand: hockeyStand, ziel: hockeyZiel, puck: saal.hockey._puck() }),
    /** Prüfstand: wo die Kamera steht und was an der Bildstelle (nx, ny: −1 … 1) als Erstes getroffen wird. */
    /**
     * Prüfstand (Runde 79): Kür an der Stange messen — Figur und Zählzeit, waagrechter Abstand von Rumpf, Kopf und den
     * greifenden Händen zur Mitte der Stange (Saal-Meter), Höhe von Kopf und Füßen.
     */
    _stange: (id) => {
      const f = figuren.get(id);
      if (!f?.stangeStand || !stangeVon.has(id)) return null;
      const sx = stangeX(stangeVon.get(id));
      const welt = (o) => o.getWorldPosition(new THREE.Vector3());
      const achse = (p) => Math.round(Math.hypot(p.x - sx, p.z - STANGE.z) * 1000) / 1000;
      const links = !!stangeVon.get(id);
      const kopf = welt(f.av.kopf);
      return {
        figur: f.stangeStand.figur,
        b: Math.round(f.stangeStand.b * 100) / 100,
        clip: f.stangeHalter.clip,
        rumpf: achse(welt(f.av.rumpf)),
        kopf: achse(kopf),
        kopfY: Math.round(kopf.y * 100) / 100,
        haende: f.av.hands.map((h, i) => (f.stangeStand.griffe[links ? 1 - i : i] === null ? null : achse(welt(h)))),
        fuesse: f.av.fuesse.map((o) => Math.round(welt(o).y * 100) / 100),
      };
    },
    _kamera: (nx = 0, ny = 0) => {
      const strahl = new THREE.Raycaster();
      strahl.setFromCamera(new THREE.Vector2(nx, ny), camera);
      const t = strahl.intersectObjects(scene.children, true).find((x) => x.object.visible && x.object.material?.visible !== false);
      return { ort: camera.position.toArray().map((v) => Math.round(v * 100) / 100), fov: Math.round(camera.fov), weit: t ? Math.round(t.distance * 100) / 100 : null, art: t ? `${t.object.geometry?.type} ${t.object.material?.color?.getHexString?.() || ""}` : null, bei: t ? t.point.toArray().map((v) => Math.round(v * 100) / 100) : null };
    },
    _hockeyZug: (dx, dy) => hockeyZug(dx, dy, 0.0026),
    /** Prüfstand (Spaßraum): Kran an eine Stelle im Automaten fahren, Stangen auf c stellen, Darts-Ziel setzen. */
    _kran: (x, z) => kranZug(x - kranIch.x, z - kranIch.z),
    _stangen: (c) => kickerZug(((geraetVon.get(ich)?.seite ? 1 : -1) * (c - kickerC)) / 0.0042, 0.0042),
    _darts: (u, v) => {
      dartsBlick.u = u;
      dartsBlick.v = v;
    },
    _flipper: () => flipperSpiel,
    _billard: () => ({ stand: saal.anbau.billard.stand, rollt: saal.anbau.billard.rollt, meinZug: saal.anbau.billard.meinZug(), kraft: saal.anbau.billard.kraft, tuer: saal.anbau.tuerOffen }),
    _billardDreh: (dw) => saal.anbau.billard.drehe(dw),
    /** Prüfstand (Runde 60): Eishockey-Stand, eigenes Tempo auf dem Eis, Schuss auslösen, Türen und Sicht im Anbau. */
    _eis: () => ({ ...saal.anbau.eis._stand(), v: { ...eisV }, sicht: saal.anbau._sicht() }),
    _eisSchuss: () => saal.anbau.eis.schuss(),
    _anbau: () => saal.anbau,
    _geraet: () => ({ darts: dartsIch, geraet: geraetVon.get(ich) || null, kran: saal.spass.spiele.kranIst(), kicker: saal.spass.spiele.kickerStand() }),
    _kreis: () => kreis,
    _ziel: () => zielIm(true),
    /**
     * Prüfstand (nur DEV): Flächen in derselben Ebene suchen (scene/flaechenPruefung.js, Runde 60) — die ganze Welt
     * oder mit { x, z, r } nur ein Umkreis; weitere Angaben wie dort (abstand, flaeche, alle, auchAusgeblendet).
     * → Promise<Funde[]> (jeder mit .text)
     */
    /** Prüfstand: Stand des Illusionswürfels; mit (w, ms) ein fester Stand statt der Serverzeit (null: wieder echt). */
    _wuerfel: (w, ms) => {
      if (w !== undefined) wuerfelProbe = w ? { w, ms } : null;
      return { ...wuerfel3d._info(), zu: wuerfelZu, drin: ichImWuerfel, stand: wf };
    },
    // (Prüfstand) Stand der Geisterbahn; { weg: true } nimmt sie für einen Bildzeit-Vergleich aus der Szene, { weg: false } zurück
    _geister: import.meta.env.DEV
      ? (o = {}) => {
          if (o.weg === true) saal.root.remove(saal.geister.gruppe);
          if (o.weg === false) saal.root.add(saal.geister.gruppe);
          // { strahl: [x, y] } (Bildkoordinaten −1…1): was dort zuerst getroffen wird (nur Sichtbares)
          let strahl;
          if (o.strahl) {
            const rc = new THREE.Raycaster();
            rc.setFromCamera(new THREE.Vector2(o.strahl[0], o.strahl[1]), camera);
            const sichtbar = (x) => {
              for (let p = x; p; p = p.parent) if (!p.visible) return false;
              return true;
            };
            strahl = rc
              .intersectObject(scene, true)
              .filter((h) => sichtbar(h.object))
              .slice(0, 4)
              .map((h) => ({ figur: (() => { for (const [id, f] of figuren) for (let p = h.object; p; p = p.parent) if (p === f.holder) return id; return null; })(), kette: (() => { const k = []; for (let p = h.object; p && k.length < 7; p = p.parent) k.push(`${p.type}:${p.name}:${Object.keys(p.userData || {}).join("+")}`); return k.join(" < "); })(), welt: (() => { const v = new THREE.Vector3(); h.object.getWorldPosition(v); return [v.x, v.y, v.z].map((x) => +x.toFixed(2)); })(), d: +h.distance.toFixed(2), p: [h.point.x, h.point.y, h.point.z].map((v) => +v.toFixed(2)), typ: h.object.type, name: h.object.name, eltern: h.object.parent?.name || h.object.parent?.type, farbe: h.object.material?.color?.getHexString?.(), seite: h.object.material?.side, punkte: h.object.geometry?.attributes?.position?.count }));
          }
          // { figuren: true }: wo die Figuren im Wagen sitzen (Halter) und wo ihr Körper wirklich ist (Hülle)
          const figurenLage = o.figuren
            ? [...geisterVon.keys()].map((id) => {
                const f = figuren.get(id);
                if (!f) return { id, fehlt: true };
                const b = new THREE.Box3().setFromObject(f.holder);
                const r = (v) => [v.x, v.y, v.z].map((x) => +x.toFixed(2));
                return { id, halter: r(f.holder.position), dreh: +f.holder.rotation.y.toFixed(2), sichtbar: f.holder.visible, min: r(b.min), max: r(b.max) };
              })
            : undefined;
          return { strahl, figurenLage, von: [...geisterVon.entries()], mein: geisterMein, stand: saal.geister._stand(), sicht: sichtOrt(), kamera: [camera.position.x, camera.position.y, camera.position.z], jetzt: Date.now(), versatz: partyVersatz };
        }
      : undefined,
    _flaechen: import.meta.env.DEV ? async (o = {}) => (await import("./flaechenPruefung.js")).findeFlaechen(scene, o.x !== undefined ? { ...o, bei: { x: o.x, z: o.z, r: o.r, y: o.y } } : o) : undefined,
    _benutze: () => benutze(zielIm(true)),
    _schicht: () => ({ gaeste: schicht3d._gaeste(), keeper: schicht3d._keeper(), ich: schicht3d.slotVon(ich), pause: schicht3d.pause() }),
    // Runde 82: Mixstation — stand(), ziele(), schau(key) richtet die Kamera auf ein Ziel (mehrmals rufen: die Kamera
    // steht vor der Figur), ziel() was das Fadenkreuz trifft, druck(key)/los() halten und loslassen wie mit der Maus
    _mix: {
      stand: () => ({ ...mixstation._stand(), drink: JSON.parse(JSON.stringify(mixStand.drink)), gemischt: mixStand.gemischt, rev: mixStand.rev, abstand }),
      ziele: () => mixstation._ziele(schicht3d.slotVon(ich) ?? 0),
      schau: (key) => {
        const slot = schicht3d.slotVon(ich);
        const p = key === "tresen" ? new THREE.Vector3(16.3, 1.2, meinOrt.z) : mixstation._zielMitte(slot ?? 0, key);
        if (!p) return false;
        const c = camera.position;
        meinOrt.r = Math.atan2(p.x - c.x, p.z - c.z);
        neigung = Math.max(NEIGUNG_MIN, Math.min(NEIGUNG_MAX, Math.atan2(p.y - c.y, Math.max(0.05, Math.hypot(p.x - c.x, p.z - c.z)))));
        ortOffen = true;
        return true;
      },
      schauAuf: (x, y, z) => {
        const c = camera.position;
        meinOrt.r = Math.atan2(x - c.x, z - c.z);
        neigung = Math.max(NEIGUNG_MIN, Math.min(NEIGUNG_MAX, Math.atan2(y - c.y, Math.max(0.05, Math.hypot(x - c.x, z - c.z)))));
        ortOffen = true;
      },
      ziel: () => {
        const z = zielIm(true);
        return z ? { mix: z.mix, servieren: z.servieren, bar: z.bar, text: z.text } : null;
      },
      druck: () => {
        const z = zielIm(true);
        if (z?.mix) mixBenutze(z, "test");
        else benutze(z);
        return z ? z.mix || (z.servieren !== undefined ? `serv${z.servieren}` : z.bar ? "bar" : "?") : null;
      },
      los: () => mixLoslassen("test"),
      kippen: () => mixWegkippen(),
      gruppe: () => mixstation.gruppe,
    },
    /** Prüfstand: bei Einsätzen am Platz bleiben (um Feuerwehr und Schwestern aus der Nähe zu fotografieren). */
    _zuschauer: (an) => {
      pruefZuschauer = !!an;
    },
    /** Prüfstand: so laut ist die Musik gerade dort, wo man steht (Faktor 0 … 1, weich nachgeführt). */
    _musikLaut: () => aussenLaut,
    /** Prüfstand: wie viele Meshes hängen gerade an der eigenen Figur (nach dem Ausziehen wieder so viele wie vorher)? */
    _meshZahl: () => {
      let n = 0;
      figuren.get(ich)?.holder.traverse((o) => {
        if (o.isMesh) n += 1;
      });
      return n;
    },
    /** Prüfstand: Blickrichtung der eigenen Figur (Umkleide: Drehen mit gedrückter Maus). */
    _richtung: () => meinOrt.r,
    /** Prüfstand: Lagen der Schwimmtiere jetzt (Flut) und wer drin sitzt. */
    _tiere: () => (flutSek === null ? null : SCHWIMMTIERE.map((_, i) => tierOrt(i))),
    /** Prüfstand: Stand der Effekte (Runde 53) — wie viele Spuren, Glitzer und Herzen gerade leben, wessen Aura an ist. */
    _effekte: () => effekte._stand(),
    _technik: () => saal.technik,
    _foto: () => fotoStart(),
    /** Prüfstand: Namen an der Fotowand (neuester zuerst) und wie viele fremde Aufnahmen gerade laufen. */
    _fotowand: () => ({ namen: wandListe.map((e) => e.name), laufen: fremde.length }),
    _zeit: () => zeitBild,
    _flug: () => (fl ? { ...fl, ichOben, eigeneHoehe: ichHoch(), kamera: camera.position.toArray().map((n) => Math.round(n * 100) / 100) } : null),
  };
}

export { BLOB };
