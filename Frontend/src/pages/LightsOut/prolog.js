// prolog.js — der Anfang von Lights Out, zu Hause. Spielbar, ohne Monster, etwa zwanzig Minuten.
// Er baut sich bewusst langsam auf: erst ein ganz normaler Abend (kochen, essen, Post), dann Geschichte, dann
// kippt es Stück für Stück. Nicht jeder Abschnitt ist unheimlich: Die Küche und der Weg in den Keller kommen
// ohne Schreck aus (Wunsch des Nutzers: Schrecks gut verpacken, dazwischen Alltägliches).
//
// Ablauf (schritt):
//   ankommen   man steht im dunklen Flur, draußen regnet es → Licht anmachen
//   paket      an der Tür liegt ein Paket von Jonas → aufheben
//   tragen     zum Esstisch bringen (bleibt zu)
//   abend      kochen (koch: Topf → füllen → Herd → warten → Nudeln → Teller → Tisch); während das Wasser heiß
//              wird, das Paket öffnen: Brief, Prospekt, Foto; auf der Konsole blinkt der Anrufbeantworter (Mama)
//   band       beim Essen das Diktiergerät: Jonas erzählt vom See und von Erlengrund; nebenbei geht im Flur das Licht aus
//   still      das Band ist aus. Ein paar Atemzüge nur Regen
//   wasser     im Bad läuft Wasser, das niemand aufgedreht hat → abdrehen
//   zurueck    zurück ins Wohnzimmer
//   summen     das Band läuft von allein wieder an, jemand summt, die Glühbirne platzt
//   dunkel     kein Strom; die Augen gewöhnen sich, an der Wand steht Schrift
//   spuren     Abdrücke führen zur Kommode im Flur — dort liegt die Taschenlampe
//   lampe      Lampe in der Hand; eine Ratte huscht durch den Lichtkegel
//   keller     die Sicherung ist heraus: durchs Treppenhaus (Licht an der Zeitschaltuhr) in den Keller. Im
//              eigenen Abteil steht der Karton „See“ (freiwillig). Am Ende des Gangs der Sicherungskasten
//   hoch       Sicherung ist drin, das Treppenlicht läuft ab. Im Gang liegt ein Schwimmflügel, oben fällt die
//              Wohnungstür zu → zurück nach oben, aufschließen
//   heim       der Strom ist wieder da; ein paar ruhige Atemzüge
//   klopfen    es klopft → spion: der Nachbar steht davor und sagt nichts; das Treppenlicht läuft ab und mit ihm
//              fällt im ganzen Haus der Strom aus
//   tuer       Tür öffnen: niemand. Hinter einem geht die Schlafzimmertür auf (hand) — angeleuchtet schlägt sie zu
//   nachbar    dreht man sich zurück, steht er in der Tür; sie fliegt zu
//   schluessel Autoschlüssel nehmen → Ende, weiter mit der Fahrt (game.js, Vorspann ab dem Auto)
//
// Die Geschichte: Jonas sollte am See auf die kleine Schwester Marie aufpassen und war kurz weg. Lena (man selbst)
// hat sie im Wasser gefunden und nach ihm gerufen. Das will er in Erlengrund vergessen.
//
// Hier lernt man ohne Gefahr die eine Regel, die später überall gilt: Was im Dunkeln leuchtet, sieht man nur
// ohne Lampe (dunkelsicht.js).
//
// Eigene kleine Welt mit eigener Steuerung statt einer fünften Ebene in game.js: Dort hängt alles am Kachelraster
// und am Monster. Nach außen dieselbe Schnittstelle wie createGame (play, whenReady, dispose …), damit
// LightsOut.jsx beide gleich behandelt.
import * as THREE from 'three';
import { createAssets, createPostFX } from '../ClashRoyale/modes/scene3d/kit';
import { createFlashlight } from './viewmodel';
import { createDunkelsicht } from './dunkelsicht';
import { buildHome, HOME, bodenY, homeBild } from './homeWorld';
import { loadMonsterKit, buildMonsterModel } from './monsterModel';
import { pickQuality, lockPointer, MOUSE_SPIKE } from './game';
import { NOTES } from './lore';

const EYE = 1.6;
const PLAYER_R = 0.3;
const WALK = 2.2;
const SNEAK = 1.2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * Gesprochene Zeilen: [Kennung, Sprecher, Text, Pause danach in Sekunden]. Zur Kennung kann eine Aufnahme liegen
 * (public/media/lightsout/voice/<Kennung>.ogg); fehlt sie, hört man nur Gemurmel und liest den Untertitel.
 * Die Zeilen laufen nacheinander — wie lang eine dauert, bestimmt die Aufnahme (sonst die Textlänge).
 */
const AB = [
  ['ab_01', 'Mama', 'Lena, ich bin’s, Mama. Jonas geht seit einer Woche nicht ans Telefon. Weißt du, wo er steckt?', 1.3],
  ['ab_02', 'Mama', 'Am Sonntag ist Maries Tag. Dreizehn Jahre. Ich stelle wieder Blumen an den Steg.', 1.6],
  ['ab_03', 'Mama', 'Kommt doch dieses Jahr. Beide. Bitte.', 1.2],
];
// Jonas erklärt auf dem Band nicht, was am See geschehen ist — Lena war dabei. Er redet darüber, was es mit ihm
// macht und was er vorhat. Was damals war, setzt sich für den Spieler aus Mamas Anruf, den Fotos, dem Karton im
// Keller und Lenas eigenen Gedanken zusammen.
const BAND = [
  ['band_01', 'Jonas', 'Lena. Wenn du das hörst, bin ich schon dort.', 1.4],
  ['band_02', 'Jonas', 'Ich kann das nicht am Telefon. Du würdest mich nur wieder beruhigen, und ich würde es wieder glauben.', 1.6],
  ['band_03', 'Jonas', 'Ich schlafe nicht mehr. Ich mache die Augen zu, und ich stehe wieder am Kiosk und zähle das Wechselgeld.', 1.6],
  ['band_04', 'Jonas', 'Zehn Minuten. Du hast mich nie gefragt, warum es zehn waren. Dafür habe ich dich gehasst. Und geliebt. Beides.', 1.8],
  ['band_05', 'Jonas', 'Dich höre ich auch. Jede Nacht. Wie du am Steg meinen Namen rufst.', 1.6],
  ['band_06', 'Jonas', 'Ich will das nicht mehr hören, Lena. Ich will nicht mehr wissen, wie sie geklungen hat.', 2.8],
  ['band_07', 'Jonas', 'Es gibt einen Ort. Sanatorium Erlengrund, der Prospekt liegt bei. Vierzig Tage im Dunkeln, und es ist weg. Einfach weg.', 1.4],
  ['band_08', 'Jonas', 'Das Haus ist seit Jahren zu. Aber die Zimmer sind noch da. Ich mache es allein.', 1.6],
  ['band_09', 'Jonas', 'Sag Mama, ich komme am Sonntag nicht. Sag ihr irgendwas.', 1.8],
  ['band_10', 'Jonas', 'Such mich nicht. Wenn ich wiederkomme, weiß ich nicht mehr, warum ich weg war. Und das ist gut so.', 2.2],
];
/** Mama ruft an, während das Essen auf dem Herd steht. Lenas Antworten stehen nur als Text da (sie bleibt stumm). */
const ANRUF = [
  ['anruf_01', 'Mama', 'Lena? Gut, dass du da bist. Hast du meine Nachricht gehört?', 0.8],
  ['lena_01', 'Lena', 'Ich bin eben erst heimgekommen.', 0.6],
  ['anruf_02', 'Mama', 'Er geht nicht ran. Seit einer Woche. Bei der Arbeit sagen sie, er hat Urlaub genommen. Davon hat er mir kein Wort gesagt.', 1.0],
  ['lena_02', 'Lena', 'Er hat mir ein Paket geschickt. Es liegt hier auf dem Tisch.', 0.8],
  ['anruf_03', 'Mama', 'Ein Paket? Mach es auf, ja? Und ruf mich an. Egal wie spät.', 1.2],
  ['anruf_04', 'Mama', 'Und Lena. Sonntag. Ich weiß, du willst nicht. Aber es sind dreizehn Jahre, und ich schaffe den Steg nicht mehr allein.', 1.2],
  ['lena_03', 'Lena', 'Ich überleg es mir, Mama.', 0.8],
  ['anruf_05', 'Mama', 'Das sagst du jedes Jahr.', 1.4],
];
/** Nachrichten im Fernsehen: Im Erlenwald verschwinden Menschen. Lena bringt das erst mit dem Prospekt zusammen. */
const TV = [
  ['tv_01', 'Nachrichten', 'Die Polizei bittet erneut um Hinweise zu vier Menschen, die seit dem Frühjahr im Erlenwald verschwunden sind.', 1.2],
  ['tv_02', 'Nachrichten', 'Zuletzt im Oktober ein 31-jähriger Mann aus Kassel. Sein Wagen stand am Waldparkplatz, der Schlüssel steckte.', 1.2],
  ['tv_03', 'Nachrichten', 'Alle vier waren allein unterwegs. Keiner hatte Gepäck für mehr als einen Tag dabei.', 1.2],
  ['tv_04', 'Nachrichten', 'Das Gelände um das frühere Sanatorium Erlengrund ist seit gestern gesperrt.', 1.6],
];
/** Nach dieser Zeile des Bands geht im Flur von allein das Licht aus */
const BAND_FLUR_AUS = 5;
/** Alle Zeilen mit Kennung, Sprecher und Text — Vorlage für Aufnahmen */
export const PROLOG_STIMMEN = [...AB, ...ANRUF.filter((z) => z[1] !== 'Lena'), ...TV, ...BAND].map(([id, who, text]) => ({ id, who, text }));

/**
 * @param {{ renderer: THREE.WebGLRenderer, container: HTMLElement, audio: any, autoQuality?: string }} host  Hülle aus game.js (createHost)
 * @param {{ sensitivity?:number, volume?:number, softScares?:boolean, quality?:string }} opts
 * @param {{ onHud:(h:object)=>void, onEnd:(r:object)=>void, onPause:(p:boolean)=>void, onNote:(n:object|null)=>void, onFade:(on:boolean, mode?:string)=>void }} cb
 */
export function createProlog(host, opts, cb) {
  const { renderer, container, audio } = host;
  const canvasEl = renderer.domElement;
  const disposables = [];
  const keep = (x) => { disposables.push(x); return x; };
  let sensitivity = opts.sensitivity ?? 1;
  const softScares = !!opts.softScares;
  audio?.setVolume(opts.volume ?? 0.8);
  audio?.preloadVoices?.(PROLOG_STIMMEN.map((z) => z.id));

  const quality = pickQuality(host, opts.quality);
  renderer.shadowMap.enabled = quality.shadow > 0;
  renderer.shadowMap.needsUpdate = true;
  renderer.setPixelRatio(Math.min(quality.ratio, Math.max(1, window.devicePixelRatio || 1)));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  scene.fog = new THREE.FogExp2(0x000000, 0.045);
  const camera = new THREE.PerspectiveCamera(72, 1, 0.04, 40);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  const assets = createAssets(renderer, { timeoutMs: 15000 });
  const post = createPostFX(renderer, scene, camera, {
    bloom: quality.bloom ? { strength: 0.3, radius: 0.45, threshold: 1.5 } : false, vignette: 0, samples: quality.samples,
  });
  const draw = () => { if (quality.post) post.render(); else renderer.render(scene, camera); };

  // Restlicht vom Fenster: gerade so viel, dass gewöhnte Augen Umrisse erkennen
  const hemi = new THREE.HemisphereLight(0x8090b0, 0x1a1612, 0.03);
  scene.add(hemi);

  // Taschenlampe wie im Spiel — bis man sie von der Kommode nimmt, bleibt sie weg
  const flash = new THREE.SpotLight(0xffe8c4, 0, 24, 0.48, 0.55, 1.4);
  flash.castShadow = quality.shadow > 0;
  flash.shadow.mapSize.set(quality.shadow || 512, quality.shadow || 512);
  flash.shadow.camera.near = 0.2;
  flash.shadow.camera.far = 24;
  flash.shadow.bias = -0.0006;
  const spill = new THREE.PointLight(0xffe8c4, 0, 3.2, 1.5);
  camera.add(flash, flash.target, spill);
  const torch = createFlashlight({ assets, camera, keep });
  flash.position.copy(torch.tipOffset);
  flash.target.position.set(0, -0.1, -4);

  const home = buildHome({ scene, keep, assets });
  home.setAb('blink');

  // ── Was im Dunkeln leuchtet ─────────────────────────────────────────────
  // Erst nach dem Stromausfall (dunkelAn): Vorher ist die Wohnung einfach nur dunkel.
  const dunkel = createDunkelsicht({ scene, keep });
  let dunkelAn = false;
  const T2 = HOME.T / 2;
  dunkel.schrift(['ICH WAR NUR', 'KURZ WEG'], { x: HOME.schrift[0], y: HOME.schrift[1], z: T2, n: [0, 1] }, { w: 2.5, h: 1.25, seed: 19 });
  // Jonas' Hände: die Nordwand entlang, um die Ecke bis zum Durchgang
  dunkel.hand({ x: 3.85, y: 1.3, z: T2, n: [0, 1], dreh: -0.5 }, { seed: 1 });
  dunkel.hand({ x: 4.5, y: 1.22, z: T2, n: [0, 1], dreh: -0.9 }, { seed: 2 });
  dunkel.hand({ x: 5 - T2, y: 1.2, z: 0.6, n: [-1, 0], dreh: 0.6 }, { seed: 3 });
  dunkel.hand({ x: 5 - T2, y: 1.14, z: 1.3, n: [-1, 0], dreh: 0.3 }, { seed: 0 });
  // Kleine nackte Füße: aus dem Bad, den Flur hinauf bis vor die Kommode. Dazu kleine Hände in Kinderhöhe.
  const klein = (e) => { e.mesh.scale.multiplyScalar(0.66); return e; };
  [[5.12, 5.42, 1.75], [5.36, 5.28, 2.1], [5.52, 5.0, 2.75], [5.7, 4.72, 2.85], [5.74, 4.42, 3.0], [5.92, 4.14, 2.85], [5.9, 3.86, 2.6], [6.02, 3.66, 2.2]]
    .forEach(([x, z, dreh], i) => klein(dunkel.fuss({ x, z, dreh }, { links: i % 2 === 0, seed: i })));
  klein(dunkel.hand({ x: 5 + T2, y: 0.78, z: 4.95, n: [1, 0], dreh: 0.25 }, { seed: 2 }));
  klein(dunkel.hand({ x: 5 + T2, y: 0.74, z: 4.2, n: [1, 0], dreh: -0.3 }, { seed: 3 }));
  const handAufKommode = klein(dunkel.hand({ x: HOME.kommode[0] - 0.04, y: 0.85, z: HOME.kommode[1] + 0.16, n: 'boden', dreh: 1.3 }, { seed: 1 }));
  // … und am Rand der Wanne
  const [wx, , wz] = HOME.bad.wanne;
  klein(dunkel.hand({ x: wx + 0.345, y: 0.565, z: wz - 0.25, n: 'boden', dreh: 1.6 }, { seed: 0 }));
  klein(dunkel.hand({ x: wx + 0.345, y: 0.565, z: wz - 0.02, n: 'boden', dreh: 1.5 }, { seed: 3 }));
  // Im Kellergang: dieselben kleinen Füße, vom Fuß der Treppe bis hinter die Stelle, an der man am Kasten stand.
  // Sie erscheinen erst, wenn die Sicherung wieder drin ist (staerke 0 → 0,75).
  const kellerSpuren = [];
  for (let i = 0; i < 12; i++) {
    const e = klein(dunkel.fuss({ x: 8.22 + (i % 2 ? 0.1 : -0.1), y: HOME.keller.y, z: -0.5 + i * 0.5, dreh: Math.PI + (i % 2 ? 0.12 : -0.1) }, { links: i % 2 === 0, seed: i }));
    e.staerke = 0;
    kellerSpuren.push(e);
  }

  // ── Der Nachbar ─────────────────────────────────────────────────────────
  // Schwarze Gestalt mit schiefem Kopf. Man sieht ihn nur im Gegenlicht des Treppenhauses.
  let nachbar = null;
  const kitBereit = loadMonsterKit().then((kit) => {
    if (!kit || disposed) return;
    nachbar = buildMonsterModel(kit, 'nachbar');
    if (!nachbar) return;
    // Reines Schwarz ohne Glanz: Angeleuchtet sähe man sonst die Gelenke der Gliederpuppe
    const schwarz = keep(new THREE.MeshBasicMaterial({ color: 0x020203 }));
    nachbar.group.traverse((o) => { if (o.isMesh) { o.material = schwarz; o.castShadow = false; } });
    nachbar.group.visible = false;
    scene.add(nachbar.group);
    nachbar.update(0.016, { speed: 0 });
  });

  // ── Spieler und Eingabe ─────────────────────────────────────────────────
  const player = {
    x: HOME.start.x, z: HOME.start.z, y: bodenY(HOME.start.x, HOME.start.z), yaw: HOME.start.yaw, pitch: -0.08,
    bob: 0, stride: 0, adapt: 0.6, light: false, hatLampe: false, moving: false, lightOn: false,
  };
  const keys = new Set();
  let ePressed = false;
  let paused = true;
  let ended = false;
  let disposed = false;
  let reading = false;
  let time = 0;
  let shake = 0;
  let fear = 0;
  let schritt = 'draussen';
  let message = { text: '', until: 0 };
  let line = null;
  let lineUntil = 0;
  let flickerUntil = 0;
  let blackoutUntil = 0;
  const say = (text, secs = 4) => { message = { text, until: time + secs }; };
  const sprich = (who, text, secs) => { line = { who, text }; lineUntil = time + secs; };
  /** Geplante Schritte: [Zeitpunkt, Funktion] */
  const plan = [];
  const spaeter = (secs, fn) => plan.push([time + secs, fn]);

  const gelesen = new Set();
  let abGehoert = false;
  /** Was man in den Händen hält: '' | paket | topf | teller */
  let traegt = '';
  /**
   * Kochen: '' (noch nicht dran) → topf (steht auf der Ablage) → fuellen (in der Hand) → laeuft (im Becken, Wasser
   * läuft) → voll → zumHerd (in der Hand) → herd (steht, Platte aus) → heizt → kocht → drin (Nudeln im Wasser) →
   * fertig → teller (Teller in der Hand) → gefuellt → tisch
   */
  let koch = '';
  /**
   * Soße, läuft neben dem Nudelwasser her: messer (Messer aus dem Block holen) → zwiebel (schneiden) → pfanne
   * (Platte an) → rein (Zwiebeln in die Pfanne) → brat → glas (Tomaten holen) → giessen → ruehren (dreimal, mit
   * Pausen) → fertig. So steht man nicht mehr untätig neben dem Topf.
   */
  let sos = 'messer';
  let sosSeit = 0;
  let sosTon = null;
  let schnitte = 0;
  let ruehrN = 0;
  let ruehrAb = 0;
  /** Wo das Messer ist: block | hand | brett | tisch */
  let messerWo = 'block';
  // Fernseher
  let tvAn = false;
  let tvT = 0;
  let tvGesehen = false;
  let tvSpukAb = Infinity;
  // Kleiderschrank
  let schrankK = 0;
  let schrankZiel = 0;
  let kochSeit = 0;
  let kochTon = null;
  let hahnTon = null;
  let ausgepackt = false;
  let kuehlGesagt = false;
  // Treppenhaus und Keller
  let treppeBis = 45; // man hat unten gerade das Treppenlicht angemacht
  let albrechtGesagt = false;
  // Anruf von Mama: 0 = kommt noch, 1 = es klingelt, 2 = Gespräch, 3 = vorbei
  let anruf = 0;
  let klingelN = 0;
  let klingelAt = 0;
  // Sitzen und essen
  let sitzt = '';
  let sitzTief = 0;
  let essen = 1;
  let tellerWo = '';
  let getraenk = false;
  let heimEnde = Infinity;
  // Keller: Schalter im Sicherungskasten (Lenas sind 3, 7, 8, 11 und stehen unten), Karton, das Mädchen
  const BRANDT = [3, 7, 8, 11];
  const schalterOben = Array.from({ length: 13 }, (_, n) => !BRANDT.includes(n));
  for (const n of BRANDT) home.setSchalter(n, false);
  let kisteK = 0;
  let kindSeit = -1;
  let kindGesehen = -1;
  let treppeWar = false;
  let abteilK = 0;
  let abteilZiel = 0;
  let kisteGesehen = false;
  let fluegelGesagt = false;
  let heimSeit = 0;
  /** Laufende Ansage (Anrufbeantworter oder Band): Zeilen nacheinander, je mit eigener Dauer */
  let rede = null;
  let bandRauschen = null;
  let regen = null;
  let regenTuer = null;
  let wasserTon = null;
  let tropfen = null;
  let wasserK = 0;
  let hahnAn = false;
  let stillSeit = 0;
  let summenT = -1;
  let summenNah = 0;
  let ratteAb = 0;
  let schriftBlick = 0;
  let dunkelSeit = 0;
  let keinStromGesagt = false;
  const vorn = { k: 0, ziel: 0, tempo: 1 };
  const hinten = { k: 0, ziel: 0, tempo: 0.45 };
  let handWeg = 0; // 0 = greift, 1 = weg
  let handZieht = false;
  let handLicht = 0;
  let handSeit = 0;
  /** Schlafzimmer- und Badtür, die man selbst bedient (k: 0 = zu, 1 = offen). Das Bad steht anfangs offen. */
  const schlafT = { k: 0, ziel: 0, tempo: 1.7 };
  const badT = { k: 1, ziel: 1, tempo: 1.7 };
  // Schluss: siehe „Der Schluss“ weiter unten
  let variante = opts.variante || (Math.random() < 0.5 ? 'spion' : 'hinten');
  let sprungAt = Infinity;
  let sprungT = -1;
  let lauerAb = 0;
  let lauer = null;
  let handPhase = 0; // 0 = kommt noch, 1 = hängt an der Tür, 2 = vorbei
  let handAb = 0;
  let klopfAb = Infinity;
  let spionT = 0;
  let klopfAt = 0;
  let ratte = null;

  const onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    if (paused || ended) return;
    if (reading) {
      if ([' ', 'e', 'enter'].includes(k)) {
        e.preventDefault();
        if (!e.repeat) schliesseNotiz();
      }
      return;
    }
    if (['w', 'a', 's', 'd', 'c', 'e', 'f', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (schritt === 'spion') return;
    if (k === 'f' && !e.repeat && player.hatLampe) {
      torch.click();
      audio?.click();
      player.light = !player.light;
    }
    if (k === 'e' && !e.repeat) ePressed = true;
    // Im Sitzen steht jede Bewegungstaste auf — auch ein kurzes Antippen
    if (sitzt && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) aufstehen();
    keys.add(k);
  };
  const onKeyUp = (e) => keys.delete(e.key.toLowerCase());
  const onMouse = (e) => {
    if (paused || ended || reading || schritt === 'spion' || document.pointerLockElement !== canvasEl) return;
    // (ein einzelner riesiger Sprung ist ein Aussetzer des Browsers — beim Nutzer drehte sich die Kamera von selbst weg)
    if (Math.abs(e.movementX) > MOUSE_SPIKE || Math.abs(e.movementY) > MOUSE_SPIKE) return;
    player.yaw -= e.movementX * 0.0022 * sensitivity;
    player.pitch = clamp(player.pitch - e.movementY * 0.0022 * sensitivity, -1.35, 1.35);
  };
  const onLockChange = () => {
    if (document.pointerLockElement !== canvasEl && !ended && !paused) {
      paused = true;
      keys.clear();
      cb.onPause?.(true);
    }
  };
  const onBlur = () => keys.clear();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('mousemove', onMouse);
  document.addEventListener('pointerlockchange', onLockChange);

  function collide(px, pz) {
    let x = px;
    let z = pz;
    for (let pass = 0; pass < 2; pass++) {
      for (const b of home.kaesten) {
        if (b.aus) continue;
        const cx = clamp(x, b.minX, b.maxX);
        const cz = clamp(z, b.minZ, b.maxZ);
        const dx = x - cx;
        const dz = z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= PLAYER_R * PLAYER_R) continue;
        if (d2 > 1e-9) {
          const d = Math.sqrt(d2);
          x = cx + (dx / d) * PLAYER_R;
          z = cz + (dz / d) * PLAYER_R;
        } else {
          // Mittelpunkt steckt im Kasten: zur nächsten Seite hinaus
          const l = x - b.minX; const r = b.maxX - x; const o = z - b.minZ; const u = b.maxZ - z;
          const m = Math.min(l, r, o, u);
          if (m === l) x = b.minX - PLAYER_R; else if (m === r) x = b.maxX + PLAYER_R; else if (m === o) z = b.minZ - PLAYER_R; else z = b.maxZ + PLAYER_R;
        }
      }
    }
    return [x, z];
  }

  /** Winkel zwischen Blickrichtung und einem Punkt (Bogenmaß) */
  const blick = new THREE.Vector3();
  const hin = new THREE.Vector3();
  function winkelZu(x, y, z) {
    blick.set(-Math.sin(player.yaw) * Math.cos(player.pitch), Math.sin(player.pitch), -Math.cos(player.yaw) * Math.cos(player.pitch));
    hin.set(x - player.x, y - (EYE + player.y), z - player.z).normalize();
    return Math.acos(clamp(blick.dot(hin), -1, 1));
  }
  const abstand = (x, z) => Math.hypot(x - player.x, z - player.z);
  /** In welchem Raum man steht: wohn | kueche | bad | flur | schlaf | treppe (Treppenhaus und Keller) */
  const raum = () => raumVon(player.x, player.z);

  // ── Notizen ─────────────────────────────────────────────────────────────
  /** Wie ein Fundstück aussieht, wenn man es in die Hand nimmt (LightsOut.jsx zeichnet je Art ein anderes Blatt) */
  const ART = { p1: 'brief', p2: 'prospekt', p3: 'foto', p4: 'foto', p5: 'karton', p6: 'karten' };
  const bilder = new Map();
  function lies(id, { text = null, ohneMarie = false } = {}) {
    const n = NOTES.home.find((x) => x.id === id);
    if (!n) return;
    gelesen.add(id);
    reading = true;
    keys.clear();
    audio?.paper();
    // Fotos und der Prospekt werden groß gezeigt: dasselbe Bild wie auf dem Tisch, nur feiner gemalt
    const schluessel = id + (ohneMarie ? ':ohne' : '');
    if (!bilder.has(schluessel)) bilder.set(schluessel, homeBild(id, ohneMarie));
    cb.onNote?.({ id: n.id, title: n.title, text: text || n.text, paused: true, art: ART[id] || '', bild: bilder.get(schluessel) });
  }
  function schliesseNotiz() {
    reading = false;
    last = performance.now();
    cb.onNote?.(null);
  }

  // ── Sprechen (Anrufbeantworter, Band) ───────────────────────────────────
  /** Zeilen nacheinander abspielen. device: Klang des Geräts; beiZeile(i) nach jeder Zeile, fertig() am Ende. */
  function rede_start(zeilen, device, { beiZeile = null, fertig = null } = {}) {
    rede = { zeilen, device, i: 0, at: time + 0.5, beiZeile, fertig };
  }
  function redeSchritt() {
    if (!rede || time < rede.at) return;
    if (rede.i >= rede.zeilen.length) {
      const f = rede.fertig;
      rede = null;
      f?.();
      return;
    }
    const [id, who, text, pause] = rede.zeilen[rede.i];
    let dauer = audio?.voice?.(id, { device: rede.device }) || 0;
    if (!dauer) {
      // keine Aufnahme: Gemurmel in der Länge, die man zum Lesen braucht
      dauer = 1.1 + text.length * 0.058;
      if (who === 'Mama') audio?.phoneVoice(dauer * 0.9, { pitch: 205, level: 0.9, dropouts: 0.03 });
      else if (who !== 'Lena') audio?.phoneVoice(dauer * 0.9, { level: 0.75, dropouts: 0.06 });
    }
    sprich(who, text, dauer + 0.4);
    rede.at = time + dauer + pause;
    rede.beiZeile?.(rede.i);
    rede.i++;
  }

  // ── Ablauf ──────────────────────────────────────────────────────────────
  function schalter(name) {
    const leuchtet = home.schalte(name);
    audio?.lightSwitch(leuchtet);
    if (!home.strom && !keinStromGesagt) {
      keinStromGesagt = true;
      say('Kein Strom.', 2.5);
    }
  }
  function paketNehmen() {
    traegt = 'paket';
    home.tragen(camera);
    audio?.handle();
    if (schritt !== 'draussen') schritt = 'tragen';
  }
  function tuerAufschliessen() {
    vorn.ziel = 1;
    vorn.tempo = 0.9;
    home.setTuerSperre(false);
    audio?.jingle?.(...HOME.wohnungstuer);
    audio?.unlock();
    audio?.doorOpen?.(...HOME.wohnungstuer);
  }
  // ── Sitzen ──────────────────────────────────────────────────────────────
  // Auf dem Sofa oder am Esstisch: Man sitzt, sieht sich um, isst, schaltet den Fernseher. Eine Bewegungstaste
  // steht wieder auf.
  function hinsetzen(wo) {
    const platz = HOME.sitze[wo];
    sitzt = wo;
    player.x = platz.x;
    player.z = platz.z;
    player.yaw = platz.yaw;
    player.pitch = -0.2;
    keys.clear();
    audio?.handle();
    if (traegt === 'saft') {
      home.legeSaft('couch');
      traegt = '';
      getraenk = true;
    }
    // Nach dem Keller beginnt die Uhr erst zu laufen, wenn man es sich bequem gemacht hat
    if (schritt === 'heim' && wo === 'sofa' && klopfAb === Infinity) {
      klopfAb = time + 28 + Math.random() * 40;
      tvSpukAb = Math.random() < 0.7 ? time + 9 + Math.random() * 14 : Infinity;
    }
  }
  function aufstehen() {
    [player.x, player.z] = HOME.sitze[sitzt].auf;
    sitzt = '';
  }
  function bissen() {
    essen = Math.max(0, essen - 1 / 7);
    home.setEssen(essen);
    audio?.handle();
    if (essen < 0.06) say('Satt.', 2.5);
  }
  function saftNehmen() {
    traegt = 'saft';
    home.legeSaft('hand', camera);
    audio?.handle();
  }
  function anrufAnnehmen() {
    anruf = 2;
    audio?.phonePickup?.();
    rede_start(ANRUF, 'machine', { fertig: () => { anruf = 3; audio?.click(); } });
  }
  function paketAbstellen() {
    traegt = '';
    home.abstellen();
    audio?.handle();
    schritt = 'abend';
    koch = 'topf';
    say('Von Jonas. Nach einer Woche Funkstille. Erst mal etwas essen.', 5.5);
  }
  function paketOeffnen() {
    // Das Messer bleibt neben dem Karton liegen
    messerAblegen('tisch');
    ausgepackt = true;
    home.auspacken();
    audio?.paper();
    spaeter(0.35, () => audio?.paper());
    say('Sein Diktiergerät. Ein alter Prospekt. Ein Foto.', 4.5);
  }

  // ── Kochen ──────────────────────────────────────────────────────────────
  // Jeder Handgriff ist ein Tastendruck; gewartet wird in echter Zeit (Wasser 38 s, Nudeln 32 s) — in den Pausen
  // öffnet man das Paket und hört den Anrufbeantworter ab. Kein Schreck, nichts kann schiefgehen.
  const KOCH = { fuellen: 4.5, heizen: 55, garen: 45 };
  function topfNehmen() {
    traegt = 'topf';
    home.topfNehmen(camera);
    audio?.handle();
    koch = koch === 'topf' ? 'fuellen' : 'zumHerd';
  }
  function topfFuellen() {
    traegt = '';
    home.topfStellen('spuele');
    home.setKuechenhahn(true);
    audio?.click();
    const [hx, hy, hz] = HOME.kueche.hahn;
    hahnTon = audio?.loop?.('water_run', hx, hy, hz, { gain: 0.7, ref: 1.4 }) || null;
    koch = 'laeuft';
    kochSeit = time;
  }
  function topfAufHerd() {
    traegt = '';
    home.topfStellen('herd');
    audio?.handle(true);
    koch = 'herd';
  }
  function herdAn() {
    home.setHerd(true);
    audio?.click();
    koch = 'heizt';
    kochSeit = time;
    say('Das dauert ein paar Minuten.', 3.5);
  }
  function nudelnRein() {
    home.nudelnRein();
    audio?.splash?.(...HOME.kueche.herd);
    koch = 'drin';
    kochSeit = time;
  }
  function tellerNehmen() {
    traegt = 'teller';
    home.tellerNehmen(camera);
    audio?.handle();
    koch = 'teller';
  }
  function tellerFuellen() {
    home.tellerFuellen();
    home.setHerd(false);
    home.setDampf(false);
    kochTon?.stop();
    kochTon = null;
    audio?.click();
    koch = 'gefuellt';
  }
  function sosseDrauf() {
    home.sosseAufTeller();
    home.setPfanne(false);
    sosTon?.stop();
    sosTon = null;
    audio?.click();
    koch = 'angerichtet';
  }
  /** wo: 'tisch' (Esstisch) oder 'couch' (vor dem Fernseher) */
  function tellerAbstellen(wo = 'tisch') {
    traegt = '';
    if (wo === 'couch') home.tellerAufCouchtisch(); else home.tellerAufTisch();
    tellerWo = wo;
    audio?.handle(true);
    koch = 'tisch';
  }
  // Soße
  function messerNehmen() {
    traegt = 'messer';
    messerWo = 'hand';
    home.legeMesser('hand', camera);
    audio?.handle();
  }
  function messerAblegen(wo) {
    traegt = '';
    messerWo = wo;
    home.legeMesser(wo);
    audio?.handle(true);
  }
  function schneiden() {
    sos = 'zwiebel';
    schnitte++;
    home.setZwiebel(schnitte / 5);
    audio?.handle(true);
    shake = Math.max(shake, 0.04);
    if (schnitte >= 5) {
      sos = 'pfanne';
      messerAblegen('brett');
    }
  }
  function pfanneAn() {
    home.setPfanne(true);
    audio?.click();
    sos = 'rein';
  }
  function zwiebelnRein() {
    home.zwiebelnInPfanne();
    sos = 'brat';
    sosSeit = time;
    // (fürs Brutzeln gibt es noch keine freie Aufnahme: leises Wasserrauschen als Ersatz)
    sosTon = audio?.loop?.('water_run', ...HOME.kueche.pfanne, { gain: 0.14, ref: 1.1 }) || null;
  }
  function glasNehmen() {
    traegt = 'glas';
    home.legeGlas('hand', camera);
    audio?.handle();
    sos = 'giessen';
  }
  function giessen() {
    traegt = '';
    home.legeGlas('leer');
    home.sosseInPfanne();
    audio?.splash?.(...HOME.kueche.pfanne);
    sos = 'ruehren';
    ruehrN = 0;
    ruehrAb = time + 6;
  }
  function ruehren() {
    home.ruehren();
    audio?.handle();
    ruehrN++;
    ruehrAb = time + 8;
    if (ruehrN >= 3) {
      sos = 'fertig';
      say('Die Soße ist fertig. Sie kann auf der Platte warm bleiben.', 4);
    }
  }
  // Fernseher: Man setzt sich aufs Sofa, schaltet ein und blättert durch die Sender. Die Meldung über die
  // Vermissten läuft nur auf dem Nachrichtensender — der Nutzer wollte nicht, dass sie von allein kommt.
  const KANAELE = ['show', 'koch', 'film', 'wetter', 'vermisst'];
  let kanal = 0;
  let kanalSeit = 0;
  let kanalGesagt = false;
  function tvStumm() {
    if (rede?.tv) { rede = null; line = null; }
  }
  function tvSchalten() {
    if (!home.strom) { say('Kein Strom.', 2.5); return; }
    tvAn = !tvAn;
    if (tvAn) {
      audio?.tvOn?.();
      kanalSeit = time;
      kanalGesagt = false;
      home.setTv(KANAELE[kanal]);
    } else {
      audio?.tvOff?.();
      home.setTv('aus');
      tvStumm();
    }
  }
  function tvUmschalten() {
    tvStumm();
    kanal = (kanal + 1) % KANAELE.length;
    kanalSeit = time;
    kanalGesagt = false;
    home.setTv(KANAELE[kanal]);
    audio?.click();
  }
  function tvSchritt() {
    if (!tvAn || kanalGesagt || time - kanalSeit < 1.6 || rede) return;
    kanalGesagt = true;
    const murmel = (who, text, secs, pitch) => {
      sprich(who, text, secs);
      audio?.phoneVoice?.(secs * 0.85, { pitch, level: 0.5, dropouts: 0.02 });
    };
    const k = KANAELE[kanal];
    if (k === 'show') murmel('Quiz', 'Für 2 500 Euro: Welcher Fluss fließt durch Kassel?', 4.5, 170);
    else if (k === 'koch') murmel('Kochsendung', 'Und jetzt lassen wir das Ganze eine gute Stunde schmoren.', 4.5, 120);
    else if (k === 'film') murmel('Film', '„Du hättest nicht zurückkommen sollen, Karl.“', 4, 110);
    else if (k === 'wetter') murmel('Wetter', 'Es bleibt regnerisch. In der Nacht sinkt die Temperatur auf sechs Grad, im Erlenwald auf vier.', 6, 150);
    else {
      rede_start(TV, 'machine', { fertig: () => { tvGesehen = true; } });
      rede.tv = true;
    }
  }
  function kuehlschrank() {
    home.setKuehl(!home.kuehlAuf);
    audio?.click();
    if (home.kuehlAuf && !kuehlGesagt) {
      kuehlGesagt = true;
      say('Senf, Eier, eine halbe Flasche Saft. Nudeln gehen immer.', 4.5);
    }
  }
  function kochSchritt() {
    if (koch === 'laeuft') {
      const k = clamp((time - kochSeit) / KOCH.fuellen, 0, 1);
      home.setTopfWasser(k);
      if (k >= 1) {
        home.setKuechenhahn(false);
        hahnTon?.stop();
        hahnTon = null;
        audio?.click();
        koch = 'voll';
      }
    } else if (koch === 'heizt' && time - kochSeit > KOCH.heizen) {
      koch = 'kocht';
      home.setDampf(true);
      // (für kochendes Wasser gibt es noch keine freie Aufnahme: gedämpftes Wasserrauschen als Ersatz)
      kochTon = audio?.loop?.('water_run_b', ...HOME.kueche.herd, { gain: 0.3, ref: 1.2, lowpass: 700 }) || null;
      say('Das Wasser kocht.', 3.5);
    } else if (koch === 'drin' && time - kochSeit > KOCH.garen) {
      koch = 'fertig';
      say('Die Nudeln sind fertig.', 3.5);
    }
    // Mama ruft an, sobald das Wasser eine Weile auf dem Herd steht
    if (anruf === 0 && schritt === 'abend' && !['', 'topf', 'fuellen', 'laeuft', 'voll', 'zumHerd', 'herd'].includes(koch) && time - kochSeit > 22 && !rede && home.strom) {
      anruf = 1;
      klingelN = 0;
      klingelAt = 0;
    }
    if (anruf === 1 && time > klingelAt) {
      if (klingelN >= 9) anruf = 3;
      else {
        klingelN++;
        klingelAt = time + 3.4;
        audio?.phoneRing?.();
      }
    }
    if (sos === 'brat' && time - sosSeit > 12) {
      sos = 'glas';
      say('Die Zwiebeln sind glasig.', 3.5);
    }
    if (schrankK !== schrankZiel) {
      schrankK += Math.sign(schrankZiel - schrankK) * Math.min(Math.abs(schrankZiel - schrankK), 0.03);
      home.setSchrank(schrankK);
    }
  }
  function abAbhoeren() {
    abGehoert = true;
    home.setAb('an');
    const [tx, ty, tz] = HOME.telefon;
    audio?.beep(tx, ty, tz);
    rede_start(AB, 'machine', {
      fertig: () => {
        audio?.beep(tx, ty, tz);
        home.setAb('aus');
        sprich('', 'Keine weiteren Nachrichten.', 2.4);
      },
    });
  }
  function bandAb() {
    if (tvAn) tvSchalten();
    schritt = 'band';
    home.setBand(true);
    audio?.tapeButton(false);
    bandRauschen = audio?.phoneLine() || null;
    bandRauschen?.set(0.18);
    rede_start(BAND, 'tape', {
      beiZeile: (i) => {
        // Mitten in Jonas' Erzählung geht im Flur das Licht aus. Niemand war am Schalter.
        if (i === BAND_FLUR_AUS && home.istAn('flur')) {
          spaeter(3.2, () => {
            audio?.lightSwitch(false);
            home.schalte('flur', false);
          });
        }
      },
      fertig: () => {
        sprich('', 'Das Band läuft leer.', 3);
        spaeter(3.4, bandAus);
      },
    });
  }
  function bandAus() {
    bandRauschen?.stop();
    bandRauschen = null;
    home.setBand(false);
    audio?.tapeButton(true);
    if (schritt === 'band') {
      schritt = 'still';
      stillSeit = time;
    }
  }
  function wasserAn() {
    schritt = 'wasser';
    hahnAn = true;
    home.setHahn(true);
    home.setWasser(Math.max(wasserK, 0.02));
    const [hx, hy, hz] = HOME.bad.hahn;
    wasserTon = audio?.loop?.('water_run_b', hx, hy, hz, { gain: 0.8, ref: 1.6 }) || null;
  }
  function wasserZu() {
    hahnAn = false;
    home.setHahn(false);
    wasserTon?.stop();
    wasserTon = null;
    audio?.click();
    schritt = 'zurueck';
    say('Du hast den Hahn nicht aufgedreht.', 4);
    // Kaum ist das Wasser aus, hört man es noch im Bad: Drüben läuft das Band wieder an
    spaeter(1.3, () => { if (schritt === 'zurueck') summenAn(); });
  }
  function summenAn() {
    schritt = 'summen';
    summenT = 0;
    summenNah = 0;
    // Saß man im Dunkeln, geht die Lampe über dem Tisch jetzt von allein an
    if (!home.istAn('wohn')) home.schalte('wohn', true);
    home.setBand(true);
    bandRauschen = audio?.phoneLine() || null;
    bandRauschen?.set(0.5);
    const [bx, by, bz] = home.orte.band;
    // „Guten Abend, gut' Nacht“ — Zeile um Zeile, immer wieder von vorn, bis man am Tisch steht
    let zeile = 0;
    const summe = () => {
      if (schritt !== 'summen') return;
      audio?.hum(bx, by, bz, zeile++ % 4);
      spaeter(2.6, summe);
    };
    spaeter(0.6, summe);
    spaeter(3, () => { if (schritt === 'summen' && raum() !== 'wohn') sprich('', 'Im Wohnzimmer summt jemand.', 4.5); });
  }
  function platzen() {
    bandRauschen?.stop();
    bandRauschen = null;
    home.setBand(false);
    line = null;
    // Die Sicherung fliegt heraus — die Birne bleibt heil und brennt wieder, sobald der Strom zurück ist
    home.setStrom(false);
    if (sitzt) aufstehen();
    tvAn = false;
    home.setTv('aus');
    sosTon?.stop();
    sosTon = null;
    audio?.lightSwitch(false);
    audio?.powerDown();
    shake = 0.45;
    fear = 0.8;
    schritt = 'dunkel';
    dunkelSeit = time;
    dunkelAn = true;
    summenT = -1;
    // Was sich im Dunkeln verändert hat: der Stuhl, das Familienfoto, die Wanne
    home.stuhlDrehen();
    home.setFamilie(true);
    wasserK = 0.95;
    home.setWasser(wasserK);
    const [hx, hy, hz] = HOME.bad.hahn;
    tropfen = audio?.loop?.('drip_loop', hx, hy, hz, { gain: 0.9, ref: 1.5 }) || null;
    audio?.startAmbience('halls');
    spaeter(1.6, () => say('Der Strom ist weg.', 3.5));
  }
  function nimmLampe() {
    player.hatLampe = true;
    player.light = true;
    home.lampeAblage.visible = false;
    audio?.handle();
    torch.click();
    schritt = 'lampe';
    say('F schaltet die Lampe. Im Licht siehst du die Abdrücke nicht.', 6);
    ratteAb = time + 5;
    spaeter(14, () => {
      if (schritt !== 'lampe') return;
      schritt = 'keller';
      say('Die Sicherung ist rausgeflogen. Der Kasten hängt im Keller.', 5.5);
    });
  }

  // ── Treppenhaus und Keller ──────────────────────────────────────────────
  // Ein ruhiger Gang hinunter und wieder herauf. Das Treppenlicht hängt an einer Zeitschaltuhr: Taster drücken,
  // gut eine halbe Minute Licht, dann klackt es und ist dunkel. Der einzige Schreck ist leise: Wenn die Sicherung
  // wieder drin ist, liegt hinter einem ein Schwimmflügel im Gang, und oben fällt die Wohnungstür zu.
  const TREPPENLICHT = 34;
  function tuerRaus() {
    vorn.ziel = 1;
    vorn.tempo = 0.9;
    home.setTuerSperre(false);
    audio?.doorOpen?.(...HOME.wohnungstuer);
  }
  function taster() {
    treppeBis = time + TREPPENLICHT;
    audio?.lightSwitch(true);
  }
  function abteilAuf() {
    abteilZiel = 1;
    audio?.unlock();
    audio?.creak(...HOME.keller.abteilTuer);
  }
  function kisteAnsehen() {
    if (kisteGesehen) { lies('p5'); return; }
    // Erst gehen die Klappen auf, dann sieht man hinein
    kisteGesehen = true;
    kisteK = 0.001;
    audio?.paper();
    spaeter(1.2, () => lies('p5'));
  }
  /** Ein Schalter im Sicherungskasten. Stehen alle zwölf oben, ist der Strom wieder da. */
  function schalterUm(n) {
    schalterOben[n] = !schalterOben[n];
    home.setSchalter(n, schalterOben[n]);
    audio?.lightSwitch(schalterOben[n]);
    if (!schalterOben[n] && !BRANDT.includes(n)) say('Das war nicht deiner. Auf dem Zettel im Kasten steht, welche zu dir gehören.', 5);
    if (schalterOben.slice(1).every(Boolean)) sicherungRein();
  }
  function sicherungRein() {
    home.setStrom(true);
    audio?.lightSwitch(true);
    schritt = 'hoch';
    say('Drin. Oben müsste es wieder gehen.', 4);
    // Hinter einem, unter der Kellerlampe: ein kleines Mädchen mit Schwimmflügeln. Der Karton im Abteil liegt
    // umgekippt. Man sieht sie nur, bis die Zeitschaltuhr abläuft — danach liegt dort ein Schwimmflügel.
    treppeBis = Math.max(treppeBis, time + 10);
    home.setKind(true);
    home.kisteUmwerfen();
    kindSeit = time;
    kindGesehen = -1;
    for (const e of kellerSpuren) e.staerke = 0.75;
    spaeter(5, () => {
      vorn.ziel = 0;
      vorn.tempo = 7;
      home.setTuerSperre(true);
      audio?.bang(...HOME.wohnungstuer);
      spaeter(1.4, () => say('Oben ist eine Tür zugefallen.', 4));
    });
  }
  function tuerHeim() {
    vorn.ziel = 1;
    vorn.tempo = 0.9;
    home.setTuerSperre(false);
    audio?.unlock();
    audio?.doorOpen?.(...HOME.wohnungstuer);
    // Am anderen Ende des Flurs steht die Schlafzimmertür einen Spalt offen, Finger an der Kante — das Erste, was
    // man sieht, wenn die Wohnungstür aufgeht (Wunsch des Nutzers)
    schlafT.k = 0;
    schlafT.ziel = 0;
    hinten.ziel = 1;
    hinten.tempo = 0.6;
    home.setHand(0);
    handWeg = 0;
    handZieht = false;
    handLicht = 0;
    handSeit = time;
    handPhase = 1;
    spaeter(1.5, () => audio?.creakLoud?.(...HOME.schlafTuer));
  }
  function kellerSchritt(dt) {
    if (kisteK > 0 && kisteK < 1) {
      kisteK = Math.min(1, kisteK + dt * 1.4);
      home.setKiste(kisteK);
    }
    if (abteilK !== abteilZiel) {
      abteilK += Math.sign(abteilZiel - abteilK) * Math.min(Math.abs(abteilZiel - abteilK), dt * 0.9);
      home.setAbteil(abteilK);
    }
    if (schritt !== 'keller' && schritt !== 'hoch' && schritt !== 'draussen') return;
    const an = time < treppeBis;
    if (an !== treppeWar) {
      treppeWar = an;
      if (!an) audio?.lightSwitch(false);
    }
    // (heller als im Türspion: Dort soll der Nachbar nur ein Umriss sein, hier muss man die Stufen sehen)
    home.setTreppe(an ? 4.4 : 0);
    if (schritt !== 'hoch') return;
    // Das Mädchen: sobald man es eine Dreiviertelsekunde im Blick hatte, geht das Licht aus
    if (kindSeit >= 0) {
      const [mx, my, mz] = HOME.keller.fluegel;
      if (kindGesehen < 0 && player.y < -2.9 && winkelZu(mx, my + 0.8, mz) < 0.45) kindGesehen = time;
      if ((kindGesehen >= 0 && time - kindGesehen > 0.75) || time - kindSeit > 16) {
        home.setKind(false);
        home.fluegel.visible = true;
        treppeBis = time;
        kindSeit = -1;
        fear = Math.max(fear, 0.75);
      }
    }
    // Der Schwimmflügel im Gang
    const [fx, fy, fz] = HOME.keller.fluegel;
    if (!fluegelGesagt && abstand(fx, fz) < 2.2 && player.lightOn && winkelZu(fx, fy, fz) < 0.5) {
      fluegelGesagt = true;
      fear = Math.max(fear, 0.55);
      say(kisteGesehen ? 'Der lag eben noch im Karton.' : 'Ein Schwimmflügel. Orange. Der lag vorhin nicht hier.', 5);
    }
    // Wieder in der Wohnung: Tür zu, durchatmen
    if (player.z > 1.5 && raum() === 'flur') {
      schritt = 'heim';
      heimSeit = time;
      // Es klopft erst, wenn man es sich bequem gemacht hat (hinsetzen) — spätestens nach knapp drei Minuten
      klopfAb = Infinity;
      tvSpukAb = Infinity;
      heimEnde = time + 170;
      vorn.ziel = 0;
      vorn.tempo = 1.8;
      home.setTuerSperre(true);
      home.setTreppe(0);
      treppeBis = -1;
      spaeter(0.5, () => audio?.handle(true));
      spaeter(1.6, () => say(home.istAn('flur') ? 'Der Strom ist wieder da.' : 'Der Strom müsste wieder da sein.', 4));
    }
  }
  /**
   * Wege der Ratte, immer an einer Wand entlang. Sie läuft erst los, wenn einer davon mitten im Lichtkegel liegt
   * (vorher huschte sie neben der Kommode weg, während man auf die Lampe sah — der Nutzer hat sie nie gesehen).
   */
  const RATTENWEGE = [
    [[6.0, 5.9], [5.3, 1.2]], [[5.3, 1.2], [6.0, 5.9]], [[6.0, 3.3], [5.15, 1.95]],
    [[4.6, 0.3], [0.9, 0.3]], [[0.9, 0.3], [4.6, 0.3]], [[2.6, 3.3], [4.4, 4.2]], [[4.8, 6.2], [3.9, 4.6]],
    [[2.8, 4.7], [0.5, 6.15]], [[5.4, 7.2], [3.4, 8.6]], [[-0.5, 0.6], [-3.1, 3.6]],
  ];
  const raumVon = (x, z) => {
    if (z < 0.05 || x > 6.66) return 'treppe';
    if (x >= 5) return z < 6.4 ? 'flur' : 'schlaf';
    if (z < 4.4) return x < 0 ? 'stube' : 'wohn';
    if (z >= 7) return 'schlaf';
    return x < 3 ? 'kueche' : 'bad';
  };
  function ratteLos(weg = null) {
    let w = weg;
    if (!w) {
      // Der Weg, dessen Mitte am nächsten an der Blickmitte liegt — er muss im Lichtkegel liegen. Wartet man schon
      // lange, reicht auch der Rand des Bilds.
      const grenze = time - ratteAb > 20 ? 0.75 : 0.42;
      let best = grenze;
      for (const kandidat of RATTENWEGE) {
        const [a, b] = kandidat;
        const mx = (a[0] + b[0]) / 2;
        const mz = (a[1] + b[1]) / 2;
        const d = abstand(mx, mz);
        if (d < 1.0 || d > 4.4 || raumVon(mx, mz) !== raum()) continue;
        const wk = winkelZu(mx, 0.05, mz);
        if (wk < best) { best = wk; w = kandidat; }
      }
    }
    if (!w) return false;
    const [von, nach] = w;
    ratte = { t: 0, von, nach, dauer: Math.hypot(nach[0] - von[0], nach[1] - von[1]) / 2.7 };
    home.ratte.visible = true;
    audio?.ratSqueak?.(von[0], 0.1, von[1]);
    spaeter(0.5, () => audio?.ratSqueak?.(nach[0], 0.1, nach[1]));
    return true;
  }
  function spionAn() {
    schritt = 'spion';
    spionT = 0;
    keys.clear();
    line = null;
    home.setTreppe(2.6);
    if (nachbar) {
      nachbar.group.visible = true;
      nachbar.group.position.set(5.8, 0, -1.25);
      nachbar.group.rotation.y = 0;
    }
    camera.fov = 104;
    camera.updateProjectionMatrix();
    sprungT = -1;
    sprungAt = variante === 'spion' ? 3.4 + Math.random() * 4.8 : Infinity;
  }
  // ── Der Schluss ─────────────────────────────────────────────────────────
  // Rückmeldung des Nutzers: Die alte Kette (Hand → umdrehen → Nachbar in der Tür) sah man kommen, man sah ihn
  // „spawnen“, und der Weg hinaus war versperrt. Jetzt ist nichts davon fest:
  //   · Wann die Hand an der Schlafzimmertür erscheint und wann es klopft, ist Zufall.
  //   · Welcher Schreck kommt, auch (variante): 'spion' = er springt mitten im Blick durch den Spion an die Linse;
  //     'hinten' = der Spion bleibt ruhig, die Tür geht auf, man darf hinaus — und irgendwann steht er dort, wo man
  //     gerade nicht hinsieht (ist man im Treppenhaus: in der eigenen Wohnung; ist man drinnen: in der Tür).
  //   · Er wird nur hingestellt, während er außerhalb des Blickfelds liegt.
  // Kein Schrei, keine Musik: der Schreck ist ein Schlag gegen Holz (audio.scareHit).
  function spionAus(gesprungen = false) {
    if (nachbar) nachbar.group.visible = false;
    camera.fov = 72;
    camera.updateProjectionMatrix();
    last = performance.now();
    if (!gesprungen) {
      schritt = 'tuer';
      return;
    }
    // Zurückgeprallt von der Tür
    schritt = 'nachspion';
    player.z = Math.max(player.z, 1.45);
    player.pitch = -0.1;
    shake = softScares ? 0.25 : 0.9;
    fear = 1;
    spaeter(2.4, () => { home.setTreppe(0); audio?.lightSwitch(false); });
    // Die Klinke bewegt sich noch einmal, dann ist Ruhe
    spaeter(6.5, () => audio?.unlock());
    spaeter(10, () => {
      schritt = 'schluessel';
      say('Raus hier. Zu Jonas.', 3.5);
    });
  }
  function tuerAuf() {
    schritt = 'offen';
    vorn.ziel = 1;
    vorn.tempo = 0.9;
    home.setTuerSperre(false);
    audio?.doorOpen?.(...HOME.wohnungstuer);
    audio?.creak(...HOME.wohnungstuer);
    spaeter(1.8, () => say('Niemand.', 2.5));
    lauer = null;
    lauerAb = time + 7 + Math.random() * 10;
  }
  /** Variante 'hinten': Er steht dort, wo man gerade nicht hinsieht. */
  function lauerSchritt() {
    if (!lauer) {
      if (time < lauerAb) return;
      const draussen = player.z < -0.3;
      if (!draussen && player.z < 1.7) return; // zu nah an der Tür: Dort ist kein Platz, ihn ungesehen hinzustellen
      const ort = draussen ? [5.8, 2.5] : [5.8, -0.42];
      if (abstand(ort[0], ort[1]) < 1.7 || winkelZu(ort[0], 1.5, ort[1]) < 1.25) return;
      if (nachbar) {
        nachbar.group.visible = true;
        nachbar.group.position.set(ort[0], 0, ort[1]);
        nachbar.group.rotation.y = draussen ? Math.PI : 0;
      }
      if (draussen) {
        // In der eigenen Wohnung, im Licht des Flurs
        if (!home.istAn('flur')) home.schalte('flur', true);
      } else {
        // In der Tür, hinter ihm geht das Treppenlicht an — das Klacken des Tasters ist alles, was man hört
        home.setTreppe(3.4);
        audio?.lightSwitch(true);
      }
      lauer = { seit: time, draussen, ort, gesehen: -1 };
      return;
    }
    if (lauer.gesehen < 0 && winkelZu(lauer.ort[0], 1.5, lauer.ort[1]) < 0.5) lauer.gesehen = time;
    if (lauer.gesehen >= 0 && time - lauer.gesehen > 0.38) lauerSchlag(true);
    else if (lauer.gesehen < 0 && time - lauer.seit > 22) lauerSchlag(false);
  }
  function lauerSchlag(gesehen) {
    schritt = 'schreck';
    // die eigene Lampe setzt aus — er bleibt ein Umriss
    blackoutUntil = time + 0.7;
    audio?.scareHit(softScares);
    shake = softScares ? 0.2 : 0.85;
    fear = 1;
    const { draussen } = lauer;
    spaeter(gesehen ? 0.5 : 0, () => {
      if (nachbar) nachbar.group.visible = false;
      if (draussen) {
        // Das Flurlicht setzt aus; wenn es wiederkommt, ist der Flur leer
        home.flackern('flur', 0);
        spaeter(1.9, () => home.flackern('flur', 1));
      } else {
        vorn.ziel = 0;
        vorn.tempo = 11;
        home.setTuerSperre(true);
        audio?.doorSlam();
        home.setTreppe(0);
        // wer im Türbogen steht, wird vom Blatt in den Flur geschoben
        if (player.x > 5.2 && player.z > 0 && player.z < 1.15) player.z = 1.15;
      }
      schritt = 'schluessel';
      spaeter(2.6, () => say('Raus hier. Zu Jonas.', 3.5));
    });
  }
  /** Die Hand an der Schlafzimmertür: ein leiser Moment irgendwann nach dem Keller, kein Schreck mit Knall. */
  function handSchritt(dt, lightOn) {
    if (handPhase === 0) {
      if (time < handAb) return;
      const [hx, hy, hz] = HOME.hand;
      // nur wenn die Tür zu ist, man nicht im Schlafzimmer steht und gerade nicht hinsieht
      if (schlafT.k < 0.02 && schlafT.ziel === 0 && raum() !== 'schlaf' && winkelZu(hx, hy, hz) > 0.9) {
        hinten.ziel = 1;
        hinten.tempo = 0.3;
        home.setHand(0);
        handWeg = 0;
        handZieht = false;
        handLicht = 0;
        handSeit = time;
        handPhase = 1;
        audio?.creakLoud?.(...HOME.schlafTuer);
      } else if (time > handAb + 30) handPhase = 2;
      return;
    }
    if (handPhase !== 1) return;
    const [hx, hy, hz] = HOME.hand;
    // (nur aus der Wohnung heraus: Vom Treppenhaus aus liegt die Wand dazwischen)
    const sieht = hinten.k > 0.5 && player.z > 0.2 && (lightOn || home.istAn('flur')) && abstand(hx, hz) < 7.5 && winkelZu(hx, hy, hz) < 0.3;
    handLicht = sieht ? handLicht + dt : Math.max(0, handLicht - dt);
    if (handLicht > 0.9 || time - handSeit > 45) {
      // Die Finger gleiten weg, die Tür drückt sich leise ins Schloss
      if (handLicht > 0.9) fear = Math.max(fear, 0.6);
      handZieht = true;
      hinten.ziel = 0;
      hinten.tempo = 2.2;
      handPhase = 2;
      spaeter(0.45, () => audio?.unlock());
    }
  }
  function nimmSchluessel() {
    schritt = 'ende';
    home.schluessel.visible = false;
    audio?.jingle(...HOME.schluessel);
    cb.onFade?.(true);
    spaeter(1.1, () => {
      ended = true;
      cb.onEnd?.({ result: 'escaped', prolog: true, level: 0, time });
    });
  }

  /** Das, worauf man gerade schaut und was sich benutzen lässt: { label, act } oder null. */
  function ziel() {
    const liste = [];
    const o = home.orte;
    // Lichtschalter gehen immer
    for (const [name, [x, y, z]] of Object.entries(HOME.schalter)) {
      liste.push({ ort: [x, y, z], label: home.istAn(name) ? 'Licht aus' : 'Licht an', act: () => schalter(name), weit: 0.3, reich: 1.6 });
    }
    if (schritt === 'draussen') {
      if (!traegt) liste.push({ ort: [HOME.paket[0], 0.1, HOME.paket[2]], label: 'Paket aufheben', act: paketNehmen, weit: 0.45 });
      liste.push(traegt === 'paket'
        ? { ort: [5.8, 1.1, -0.05], label: 'Wohnungstür aufschließen', act: tuerAufschliessen, weit: 0.6, reich: 1.7 }
        : { ort: [5.8, 1.1, -0.05], label: 'Wohnungstür', act: () => say('Das Paket liegt noch vor der Tür.', 3), weit: 0.6, reich: 1.7 });
      for (const [x, y, z] of HOME.taster) liste.push({ ort: [x, y, z], label: 'Treppenlicht', act: taster, weit: 0.3, reich: 1.6 });
      if (!traegt) liste.push({ ort: HOME.briefkasten, label: 'Briefkasten', act: () => lies('p0'), weit: 0.3, reich: 1.6 });
    }
    // Hinsetzen: aufs Sofa oder an den Esstisch
    if (!sitzt && (!traegt || traegt === 'saft') && ['abend', 'heim'].includes(schritt)) {
      liste.push({ ort: [HOME.sitze.sofa.x, 0.45, HOME.sitze.sofa.z + 0.05], label: 'Hinsetzen', act: () => hinsetzen('sofa'), weit: 0.45, reich: 1.8 });
      if (!traegt) liste.push({ ort: [HOME.sitze.stuhl.x, 0.5, HOME.sitze.stuhl.z - 0.05], label: 'Hinsetzen', act: () => hinsetzen('stuhl'), weit: 0.4, reich: 1.6 });
    }
    // Essen: nur im Sitzen, am Platz mit dem Teller
    if (koch === 'tisch' && essen > 0.06 && schritt === 'abend' && !traegt) {
      const [cx, cy, cz] = HOME.couchtisch;
      const ort = tellerWo === 'couch' ? [cx - 0.1, cy + 0.03, cz] : [HOME.kueche.essen[0], HOME.kueche.essen[1] + 0.03, HOME.kueche.essen[2]];
      const amPlatz = (tellerWo === 'couch' && sitzt === 'sofa') || (tellerWo === 'tisch' && sitzt === 'stuhl');
      liste.push(amPlatz
        ? { ort, label: 'Essen', act: bissen, weit: 0.4, reich: 2.2 }
        : { ort, label: 'Teller', act: () => say('Setz dich zum Essen.', 3), weit: 0.35, reich: 1.8 });
    }
    // Telefon: Mama ruft an
    if (anruf === 1) liste.push({ ort: [HOME.telefon[0], home.konsoleOben + 0.03, HOME.telefon[2]], label: 'Abheben', act: anrufAnnehmen, weit: 0.4, reich: 1.8 });
    if (schritt === 'tragen') liste.push({ ort: HOME.tisch, label: 'Paket abstellen', act: paketAbstellen, weit: 0.5, reich: 2.1 });
    if (schritt === 'abend') {
      // Küche: immer nur der nächste Handgriff
      const K = HOME.kueche;
      const hoeher = ([x, y, z], dy) => [x, y + dy, z];
      if (koch === 'topf') liste.push({ ort: hoeher(K.topf, 0.07), label: 'Topf nehmen', act: topfNehmen, weit: 0.4 });
      if (koch === 'fuellen') liste.push({ ort: hoeher(K.spuele, 0.14), label: 'Topf unter den Hahn stellen', act: topfFuellen, weit: 0.5 });
      if (koch === 'voll') liste.push({ ort: hoeher(K.spuele, 0.1), label: 'Topf nehmen', act: topfNehmen, weit: 0.5 });
      if (koch === 'zumHerd') liste.push({ ort: K.herd, label: 'Topf auf den Herd stellen', act: topfAufHerd, weit: 0.5 });
      if (koch === 'herd') liste.push({ ort: hoeher(K.herd, 0.07), label: 'Herd anschalten', act: herdAn, weit: 0.45 });
      if (koch === 'kocht') liste.push({ ort: hoeher(K.nudeln, 0.1), label: 'Nudeln ins Wasser geben', act: nudelnRein, weit: 0.35 });
      if (koch === 'fertig' && sos === 'fertig' && !traegt) liste.push({ ort: hoeher(K.teller, 0.04), label: 'Teller nehmen', act: tellerNehmen, weit: 0.4 });
      if (koch === 'teller') liste.push({ ort: hoeher(K.herd, 0.07), label: 'Nudeln auf den Teller', act: tellerFuellen, weit: 0.5 });
      if (koch === 'gefuellt') liste.push({ ort: hoeher(K.pfanne, 0.05), label: 'Soße darübergeben', act: sosseDrauf, weit: 0.5 });
      if (koch === 'angerichtet') {
        liste.push({ ort: HOME.tisch, label: 'Teller abstellen', act: () => tellerAbstellen('tisch'), weit: 0.5, reich: 2.1 });
        liste.push({ ort: HOME.couchtisch, label: 'Teller abstellen', act: () => tellerAbstellen('couch'), weit: 0.5, reich: 2.1 });
      }
      // Soße: Messer, Zwiebel, Pfanne, Tomaten, umrühren
      const messerOrt = { block: [K.messer[0], K.messer[1] + 0.22, K.messer[2]], brett: [K.brett[0] + 0.11, K.brett[1] + 0.03, K.brett[2] + 0.02], tisch: [1.98, HOME.tisch[1] + 0.03, 2.0] }[messerWo];
      if (messerOrt && !traegt) liste.push({ ort: messerOrt, label: 'Messer nehmen', act: messerNehmen, weit: 0.3 });
      if (traegt === 'messer') {
        liste.push({ ort: [K.messer[0], K.messer[1] + 0.15, K.messer[2]], label: 'Messer zurückstecken', act: () => messerAblegen('block'), weit: 0.3 });
        if (sos === 'messer' || sos === 'zwiebel') liste.push({ ort: [K.brett[0] - 0.05, K.brett[1] + 0.04, K.brett[2]], label: 'Zwiebel schneiden', act: schneiden, weit: 0.4 });
      }
      if (!traegt) {
        if (sos === 'pfanne') liste.push({ ort: hoeher(K.pfanne, 0.05), label: 'Platte unter der Pfanne anschalten', act: pfanneAn, weit: 0.4 });
        if (sos === 'rein') liste.push({ ort: [K.brett[0] - 0.05, K.brett[1] + 0.04, K.brett[2]], label: 'Zwiebeln in die Pfanne geben', act: zwiebelnRein, weit: 0.4 });
        if (sos === 'glas') liste.push({ ort: hoeher(K.glas, 0.08), label: 'Glas Tomaten nehmen', act: glasNehmen, weit: 0.35 });
        if (sos === 'ruehren' && time > ruehrAb) liste.push({ ort: hoeher(K.pfanne, 0.05), label: 'Soße umrühren', act: ruehren, weit: 0.4 });
      }
      if (sos === 'giessen') liste.push({ ort: hoeher(K.pfanne, 0.05), label: 'Tomaten in die Pfanne gießen', act: giessen, weit: 0.5 });
      // Das Paket ist mit Band zugeklebt: Man braucht das Messer aus der Küche
      if (!ausgepackt) {
        const ort = [1.72, HOME.tisch[1] + 0.07, 2.1];
        if (traegt === 'messer') liste.push({ ort, label: 'Paket aufschneiden', act: paketOeffnen, weit: 0.4 });
        else if (!traegt) liste.push({ ort, label: 'Paket von Jonas', act: () => say('Mit Paketband zugeklebt. In der Küche steckt ein Messer im Block.', 4.5), weit: 0.4 });
      }
    }
    if (schritt === 'abend' && ausgepackt && !traegt) {
      liste.push({ ort: o.brief, label: 'Brief lesen', act: () => lies('p1') });
      liste.push({ ort: o.prospekt, label: 'Prospekt ansehen', act: () => lies('p2') });
      liste.push({ ort: o.foto, label: 'Foto ansehen', act: () => lies('p3') });
      if (!rede) {
        const alles = gelesen.has('p1') && gelesen.has('p2') && gelesen.has('p3');
        let warum = '';
        if (!alles) warum = 'Erst ansehen, was er dazugelegt hat.';
        else if (koch !== 'tisch' || essen > 0.2) warum = 'Erst essen. Das Band läuft nicht weg.';
        else if (!abGehoert) warum = 'Erst der Anrufbeantworter. Er blinkt schon den ganzen Abend.';
        liste.push(warum
          ? { ort: o.band, label: 'Diktiergerät', act: () => say(warum, 3.5) }
          : { ort: o.band, label: 'Band abspielen', act: bandAb });
      }
    }
    // Fernseher: vom Sofa aus. Blick auf den Bildschirm = ein- und umschalten, Blick auf die Fernbedienung = aus.
    if (!traegt && ['abend', 'heim'].includes(schritt)) {
      const [cx, cy, cz] = HOME.couchtisch;
      const fb = [cx + 0.3, cy + 0.02, cz + 0.06];
      if (sitzt === 'sofa') {
        liste.push({ ort: HOME.tv, label: tvAn ? 'Umschalten' : 'Fernseher einschalten', act: tvAn ? tvUmschalten : tvSchalten, weit: 0.2, reich: 4.5 });
        if (tvAn) liste.push({ ort: fb, label: 'Fernseher ausschalten', act: tvSchalten, weit: 0.25, reich: 2.2 });
      } else if (!sitzt) {
        liste.push({ ort: fb, label: 'Fernbedienung', act: () => (tvAn ? tvSchalten() : say('Setz dich erst aufs Sofa.', 3)), weit: 0.3, reich: 1.9 });
      }
    }
    // Saft: nach dem Keller aus dem Kühlschrank, dann aufs Sofa
    if (schritt === 'heim' && !getraenk) {
      if (!traegt && home.kuehlAuf) liste.push({ ort: [0.52, 1.08, 6.74], label: 'Saft nehmen', act: saftNehmen, weit: 0.25, reich: 1.8 });
    }
    // Kleiderschrank: erst die Tür, dann der Schuhkarton darin
    if (!traegt && raum() === 'schlaf' && !['spion', 'ende', 'schreck'].includes(schritt)) {
      if (!schrankZiel) liste.push({ ort: HOME.schlaf.schrank, label: 'Kleiderschrank öffnen', act: () => { schrankZiel = 1; audio?.doorOpen?.(...HOME.schlaf.schrank); }, weit: 0.4, reich: 1.9 });
      else if (schrankK > 0.8) liste.push({ ort: HOME.schlaf.karton, label: 'Schuhkarton ansehen', act: () => lies('p6'), weit: 0.4, reich: 2.0 });
    }
    // Kühlschrank: geht immer, solange man die Hände frei hat
    if (!traegt && raum() === 'kueche') {
      liste.push({ ort: HOME.kueche.kuehl, label: home.kuehlAuf ? 'Kühlschrank schließen' : 'Kühlschrank öffnen', act: kuehlschrank, weit: 0.4, reich: 1.7 });
    }
    // Treppenhaus und Keller
    if (schritt === 'keller' || schritt === 'hoch') {
      if (schritt === 'keller' && vorn.ziel === 0) liste.push({ ort: [5.8, 1.1, 0.05], label: 'Wohnungstür öffnen', act: tuerRaus, weit: 0.7, reich: 1.7 });
      if (schritt === 'hoch' && vorn.ziel === 0 && player.z < 0) liste.push({ ort: [5.8, 1.1, -0.05], label: 'Wohnungstür aufschließen', act: tuerHeim, weit: 0.7, reich: 1.7 });
      for (const [x, y, z] of HOME.taster) liste.push({ ort: [x, y, z], label: 'Treppenlicht', act: taster, weit: 0.3, reich: 1.6 });
      const KE = HOME.keller;
      if (abteilZiel === 0) liste.push({ ort: KE.abteilTuer, label: 'Dein Kellerabteil aufschließen', act: abteilAuf, weit: 0.45, reich: 1.7 });
      else if (abteilK > 0.8 && kindSeit < 0 && schritt === 'keller') liste.push({ ort: KE.kiste, label: kisteGesehen ? 'Karton ansehen' : 'Karton öffnen', act: kisteAnsehen, weit: 0.45, reich: 2.0 });
      if (schritt === 'keller') {
        // Sicherungskasten: jeder der zwölf Schalter einzeln
        liste.push({ ort: [KE.kasten[0], KE.kasten[1] - 0.2, KE.kasten[2]], label: 'Zettel im Sicherungskasten', act: () => say('Albrecht 1, 2, 5, 9. Brandt 3, 7, 8, 11. Haus 4, 6, 10, 12.', 6), weit: 0.1, reich: 1.6 });
        for (let n = 1; n <= 12; n++) liste.push({ ort: home.schalterOrt(n), label: `Schalter ${n} ${schalterOben[n] ? 'ausschalten' : 'einschalten'}`, act: () => schalterUm(n), weit: 0.045, reich: 1.5 });
      }
    }
    // Telefon und Familienfoto auf der Konsole
    const [tx, , tz] = HOME.telefon;
    if (!abGehoert && !rede && home.strom && schritt !== 'draussen' && anruf !== 1) {
      liste.push({ ort: [tx, home.konsoleOben + 0.03, tz], label: 'Anrufbeantworter abhören', act: abAbhoeren, weit: 0.32, reich: 1.7 });
    }
    const [fx, , fz] = HOME.familie;
    if (!['spion', 'ende', 'schreck'].includes(schritt)) {
      liste.push({
        ort: [fx, home.konsoleOben + 0.13, fz], label: 'Familienfoto', weit: 0.26, reich: 1.7,
        act: () => (dunkelAn
          ? lies('p4', { ohneMarie: true, text: 'Der Zeltplatz am See. Jonas zieht eine Grimasse, du stehst daneben. Zwischen euch ist Platz, als hätte dort jemand gestanden.' })
          : lies('p4')),
      });
    }
    if (schritt === 'wasser') liste.push({ ort: HOME.bad.hahn, label: 'Wasser abdrehen', act: wasserZu, weit: 0.4, reich: 1.6 });
    if (schritt === 'spuren' || schritt === 'dunkel') {
      liste.push({ ort: [HOME.kommode[0], home.kommodeOben + 0.03, HOME.kommode[1] - 0.12], label: 'Taschenlampe nehmen', act: nimmLampe, weit: 0.5 });
    }
    if (schritt === 'klopfen') liste.push({ ort: [5.8, 1.5, 0.05], label: 'durch den Spion sehen', act: spionAn, weit: 0.6, reich: 1.5 });
    if (schritt === 'tuer') liste.push({ ort: [5.8, 1.1, 0.05], label: 'Tür öffnen', act: tuerAuf, weit: 0.7, reich: 1.7 });
    if (schritt === 'schluessel') liste.push({ ort: HOME.schluessel, label: 'Autoschlüssel nehmen', act: nimmSchluessel, weit: 0.45 });
    if ((schritt === 'keller' || schritt === 'hoch') && raum() === 'treppe') {
      liste.push({ ort: HOME.haustuer, label: 'Haustür', act: () => say('Draußen schüttet es. Der Sicherungskasten hängt im Keller.', 4), weit: 0.45, reich: 1.8 });
    }
    // Zimmertüren: selbst auf und zu. Offen fasst man das Blatt an, zu die Tür in ihrer Öffnung.
    if (!['spion', 'ende', 'schreck'].includes(schritt)) {
      const bedienen = (t, ort) => () => {
        t.ziel = t.ziel ? 0 : 1;
        if (t.ziel) audio?.doorOpen?.(...ort); else spaeter(0.5, () => audio?.unlock());
      };
      liste.push(badT.ziel
        ? { ort: [4.3, 1.05, 5.86], label: 'Badtür schließen', act: bedienen(badT, HOME.bad.tuer), weit: 0.3, reich: 2.1 }
        : { ort: [5.0, 1.05, 5.45], label: 'Badtür öffnen', act: bedienen(badT, HOME.bad.tuer), weit: 0.5, reich: 1.6 });
      // (solange die Hand an der Schlafzimmertür hängt, bedient man sie nicht)
      if (handPhase !== 1 && hinten.k < 0.02) {
        liste.push(schlafT.ziel
          ? { ort: [6.2, 1.05, 7.15], label: 'Schlafzimmertür schließen', act: bedienen(schlafT, HOME.schlafTuer), weit: 0.3, reich: 2.1 }
          : { ort: [5.8, 1.05, 6.4], label: 'Schlafzimmertür öffnen', act: bedienen(schlafT, HOME.schlafTuer), weit: 0.5, reich: 1.6 });
      }
    }
    // Dinge zum Ansehen: nichts davon muss man tun. Sie erzählen nebenbei, wer hier wohnt.
    if (!traegt && !rede && !['spion', 'ende', 'schreck', 'offen'].includes(schritt)) {
      const hier = raum();
      for (const d of DINGE) {
        if (d.raum !== hier || (d.wenn && !d.wenn())) continue;
        liste.push({ ort: d.ort, label: d.label, weit: d.weit || 0.26, reich: d.reich || 1.8, act: d.act || (() => say(typeof d.text === 'function' ? d.text() : d.text, 5.5)) });
      }
    }
    let best = null;
    let bestW = 9;
    for (const t of liste) {
      const [x, y, z] = t.ort;
      if (abstand(x, z) > (t.reich || 1.9)) continue;
      const w = winkelZu(x, y, z);
      if (w < (t.weit || 0.3) && w < bestW) { best = t; bestW = w; }
    }
    return best;
  }

  /**
   * Was sich in der Wohnung ansehen lässt, ohne dass es der Geschichte dient (Wunsch des Nutzers: etwas zu erkunden
   * haben statt nur dem nächsten Schritt zu folgen). raum = wo man dafür stehen muss.
   */
  const DINGE = [
    { raum: 'stube', ort: [-3.5, 1.5, 2.3], label: 'Fenster', text: 'Die Straße ist leer. Nur die Laterne und der Regen.', reich: 2.2 },
    { raum: 'stube', ort: [-3.4, 1.1, 0.62], label: 'Bücherregal', text: 'Krimis, ein Atlas, drei Naturführer von Jonas. Die hat er nie abgeholt.' },
    { raum: 'kueche', ort: HOME.kueche.kalender, label: 'Kalender', text: 'Der Sonntag ist eingekreist. Ohne ein Wort daneben.' },
    { raum: 'wohn', ort: [0.5, 0.7, 0.55], label: 'Pflanze', text: 'Braucht Wasser. Seit Tagen.' },
    { raum: 'wohn', ort: [4.25, 1.5, 0.1], label: 'Bild', text: 'Ein Druck vom Flohmarkt. Jonas fand ihn scheußlich und hat ihn dir trotzdem aufgehängt.' },
    { raum: 'kueche', ort: [0.1, 1.6, 5.5], label: 'Fenster', text: 'Im Hof steht das Fahrrad von Herrn Albrecht. Im Regen, wie immer.', reich: 2.2 },
    { raum: 'kueche', ort: [0.36, 0.4, 4.82], label: 'Mülleimer', text: 'Müsste runter. Morgen.' },
    { raum: 'bad', ort: [4.45, 1.5, 4.55], label: 'Spiegelschrank', text: 'Zahnbürste, Pflaster. Die Schlaftabletten, die Mama dir mitgegeben hat. Ungeöffnet.' },
    {
      raum: 'bad', ort: [3.43, 0.5, 5.35], label: 'Badewanne', weit: 0.35, wenn: () => !hahnAn,
      text: () => (wasserK > 0.5 ? 'Bis zum Rand voll. Das Wasser ist kalt.' : 'Du duschst im Stehen. In der Wanne hast du seit dreizehn Jahren nicht gelegen.'),
    },
    { raum: 'flur', ort: [HOME.kommode[0], 0.6, HOME.kommode[1]], label: 'Kommode', text: 'In der obersten Schublade liegt die Taschenlampe. Für alle Fälle.', wenn: () => !dunkelAn },
    { raum: 'flur', ort: HOME.schluessel, label: 'Schlüsselbrett', text: 'Wohnungsschlüssel, Kellerschlüssel, Autoschlüssel.', wenn: () => schritt !== 'schluessel' },
    { raum: 'schlaf', ort: HOME.schlaf.nachttisch, label: 'Nachttisch', text: 'Ein Wecker, ein Glas Wasser, ein Buch mit Eselsohr auf Seite zwölf. Seit März.' },
    { raum: 'schlaf', ort: HOME.schlaf.bett, label: 'Bett', text: 'Frisch bezogen. Seit Wochen.', weit: 0.4 },
    { raum: 'schlaf', ort: HOME.schlaf.fenster, label: 'Fenster', text: 'Gegenüber brennt nirgends Licht.', reich: 2.2 },
  ];

  function zielText() {
    switch (schritt) {
      case 'draussen': return traegt === 'paket'
        ? ['Schließ deine Wohnungstür auf.', '']
        : ['Feierabend. Geh hinauf zu deiner Wohnung.', 'Eine halbe Treppe höher, die Tür links.'];
      case 'tragen': return ['Mach Licht und stell das Paket auf den Esstisch.', 'Der Schalter ist an der Wand rechts im Flur.'];
      case 'abend': {
        // Was man tun kann, solange nichts auf einen wartet: Paket, Post, Anrufbeantworter
        const offen = [['p1', 'Brief'], ['p2', 'Prospekt'], ['p3', 'Foto']].filter(([id]) => !gelesen.has(id)).map(([, n]) => n);
        const ab = abGehoert ? '' : 'Auf der Konsole blinkt der Anrufbeantworter.';
        const nebenher = () => {
          if (!ausgepackt) return 'Das Paket wartet auf dem Esstisch.';
          if (offen.length) return `Sieh dir an, was Jonas geschickt hat: ${offen.join(' · ')}`;
          return ab;
        };
        // Soße: der nächste Handgriff, oder null, wenn sie gerade von allein gart
        const sosHinweis = () => {
          switch (sos) {
            case 'messer': return ['Für die Soße: Hol das Messer aus dem Block und schneide die Zwiebel.', ''];
            case 'zwiebel': return ['Schneide die Zwiebel auf dem Brett.', ''];
            case 'pfanne': return ['Schalte die Platte unter der Pfanne an.', ''];
            case 'rein': return ['Gib die Zwiebeln in die Pfanne.', ''];
            case 'glas': return ['Hol das Glas Tomaten. Es steht neben der Spüle.', ''];
            case 'giessen': return ['Gieß die Tomaten in die Pfanne.', ''];
            case 'ruehren': return time > ruehrAb ? ['Rühr die Soße um.', ''] : null;
            default: return null;
          }
        };
        switch (koch) {
          case 'topf': return ['Koch dir etwas. Die Küche liegt hinter dem Essplatz.', 'Der Topf steht auf dem Herd.'];
          case 'fuellen': return ['Füll den Topf an der Spüle.', ''];
          case 'laeuft': return ['Das Wasser läuft.', ''];
          case 'voll': return ['Der Topf ist voll.', ''];
          case 'zumHerd': return ['Stell den Topf auf den Herd.', ''];
          case 'herd': return ['Schalte den Herd an.', ''];
          case 'heizt': return (anruf === 1 ? ['Das Telefon klingelt.', ''] : null) || sosHinweis() || ['Das Wasser braucht ein paar Minuten.', nebenher()];
          case 'kocht': return ['Das Wasser kocht. Gib die Nudeln hinein.', 'Die Packung steht neben dem Herd.'];
          case 'drin': return sosHinweis() || ['Die Nudeln brauchen noch einen Moment.', nebenher()];
          case 'fertig': return sosHinweis() || (sos === 'fertig' ? ['Alles fertig. Hol dir einen Teller.', ''] : ['Die Nudeln sind fertig, die Soße braucht noch.', '']);
          case 'teller': return ['Füll den Teller am Herd.', ''];
          case 'gefuellt': return ['Gib die Soße darüber.', ''];
          case 'angerichtet': return ['Stell den Teller ab: auf den Esstisch oder auf den Couchtisch vor dem Fernseher.', ''];
          default: break;
        }
        if (anruf === 1) return ['Das Telefon klingelt.', ''];
        if (essen > 0.2) return sitzt ? ['Iss.', ''] : ['Setz dich zum Essen.', ''];
        if (!tvGesehen && !tvAn) return ['Mach es dir gemütlich.', 'Setz dich aufs Sofa und schalte den Fernseher ein.'];
        if (!tvGesehen) return ['Schalte durch die Sender.', ''];
        if (!ausgepackt) return ['Mach das Paket auf.', messerWo === 'tisch' ? ab : 'Es ist zugeklebt. Das Messer liegt in der Küche.'];
        if (offen.length) return ['Sieh dir an, was Jonas geschickt hat.', `${offen.join(' · ')}${ab ? ` — ${ab}` : ''}`];
        if (ab) return ['Hör den Anrufbeantworter ab.', 'Er steht auf der Konsole an der Wand zum Flur.'];
        return ['Iss. Und spiel das Band ab.', ''];
      }
      case 'keller': {
        if (raum() !== 'treppe') return ['Die Sicherung ist heraus. Der Kasten hängt im Keller.', 'Durch die Wohnungstür ins Treppenhaus.'];
        if (player.y > -2.9) return ['Geh die Treppe hinunter in den Keller.', 'Die Taster mit dem Glimmlämpchen schalten das Treppenlicht.'];
        return ['Der Sicherungskasten hängt am Ende des Gangs.', abteilZiel ? '' : 'Das mittlere Abteil ist deins.'];
      }
      case 'hoch': return ['Geh wieder nach oben.', ''];
      case 'heim': {
        if (sitzt === 'sofa') return tvAn ? ['', ''] : ['Schalte den Fernseher ein.', ''];
        if (!getraenk && traegt !== 'saft') return ['Der Strom ist wieder da. Hol dir etwas zu trinken.', 'Im Kühlschrank steht Saft.'];
        return ['Setz dich aufs Sofa.', ''];
      }
      case 'band': return ['Hör dir das Band an.', ''];
      case 'wasser': return ['Im Bad läuft Wasser.', ''];
      case 'zurueck': return ['Geh zurück ins Wohnzimmer.', ''];
      case 'dunkel': return ['Warte, bis sich deine Augen an das Dunkel gewöhnen.', ''];
      case 'spuren': return ['Folge den Abdrücken.', ''];
      case 'lampe': return ['F schaltet die Lampe.', ''];
      case 'klopfen': return ['Es klopft an der Wohnungstür.', ''];
      case 'tuer': return ['Mach die Tür auf.', ''];
      case 'schluessel': return ['Nimm die Autoschlüssel. Fahr nach Erlengrund.', 'Sie hängen neben der Wohnungstür.'];
      default: return ['', ''];
    }
  }

  const HINWEIS_NACH = 28;
  let hinweisStand = '';
  let hinweisAb = 0;
  let hudAt = 0;
  let hudLine = null;
  function update(dt) {
    time += dt;
    for (let i = plan.length - 1; i >= 0; i--) {
      if (time >= plan[i][0]) {
        const [, fn] = plan.splice(i, 1)[0];
        fn();
      }
    }
    redeSchritt();
    if (line && time > lineUntil) line = null;
    fear = Math.max(0, fear - dt * 0.35);

    // Bewegung
    player.moving = false;
    if (sitzt && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].some((k) => keys.has(k))) aufstehen();
    sitzTief += ((sitzt ? 0.42 : 0) - sitzTief) * Math.min(1, dt * 7);
    // Am Hauseingang: Herr Albrecht ruft durch seine Tür; in der Wohnung angekommen fällt die Tür ins Schloss
    if (schritt === 'draussen') {
      if (!albrechtGesagt && player.y > -0.3 && player.x < 6.4 && player.z < -0.3) {
        albrechtGesagt = true;
        sprich('Herr Albrecht', 'Frau Brandt? Ihr Paket liegt vor der Tür. Ich hab es für Sie angenommen.', 5);
        audio?.phoneVoice?.(4, { pitch: 95, level: 0.4, dropouts: 0.02 });
        spaeter(5.4, () => sprich('Lena', 'Danke, Herr Albrecht.', 2.4));
      }
      if (player.z > 1.3 && raum() === 'flur') {
        schritt = 'tragen';
        vorn.ziel = 0;
        vorn.tempo = 1.8;
        home.setTuerSperre(true);
        home.setTreppe(0);
        treppeBis = -1;
        spaeter(0.5, () => audio?.handle(true));
      }
    }
    if (schritt !== 'spion' && schritt !== 'ende' && !sitzt) {
      let mx = 0;
      let mz = 0;
      if (keys.has('w') || keys.has('arrowup')) mz -= 1;
      if (keys.has('s') || keys.has('arrowdown')) mz += 1;
      if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
      if (keys.has('d') || keys.has('arrowright')) mx += 1;
      if (mx || mz) {
        const sneaking = keys.has('c');
        const len = Math.hypot(mx, mz);
        const sp = (sneaking ? SNEAK : WALK) * dt;
        const sin = Math.sin(player.yaw);
        const cos = Math.cos(player.yaw);
        [player.x, player.z] = collide(player.x + ((mx * cos + mz * sin) / len) * sp, player.z + ((-mx * sin + mz * cos) / len) * sp);
        player.moving = true;
        player.stride += sp;
        player.bob += sp * (sneaking ? 2.2 : 3);
        if (player.stride > (sneaking ? 1.1 : 1.6)) {
          player.stride = 0;
          audio?.footstep(false, ['wohn', 'stube', 'flur', 'schlaf'].includes(raum()) ? 'wood' : 'tile', sneaking);
        }
      }
    }
    // Höhe: auf der Treppe gleitet der Blick mit, statt von Stufe zu Stufe zu springen
    const sollY = bodenY(player.x, player.z);
    player.y += (sollY - player.y) * Math.min(1, dt * 14);

    kochSchritt();
    tvSchritt(dt);
    kellerSchritt(dt);
    // Nach dem Keller, manchmal: Der Fernseher geht von allein an. Die Meldung hat jetzt einen fünften Namen.
    if (schritt === 'heim' && time > tvSpukAb && home.strom) {
      tvSpukAb = Infinity;
      tvStumm();
      kanal = 4;
      kanalGesagt = true;
      const lief = tvAn;
      home.setTv('rauschen');
      audio?.tvOn?.();
      spaeter(1.3, () => {
        if (!home.strom) return;
        home.setTv('vermisst5');
        sprich('Nachrichten', '… und seit heute Abend ein fünfter Name.', 4.5);
        audio?.phoneVoice?.(3.5, { pitch: 150, level: 0.6, dropouts: 0.05 });
      });
      spaeter(14, () => {
        if (!home.strom) return;
        if (lief && tvAn) home.setTv('vermisst');
        else if (!tvAn) { home.setTv('aus'); audio?.tvOff?.(); }
      });
    }
    // Nach dem Keller: Der Strom ist da, man hat die Wohnung für sich. Irgendwann klopft es — wann, ist Zufall.
    if (schritt === 'heim' && (time > klopfAb || time > heimEnde)) {
      if (sitzt) aufstehen();
      // (hängt die Hand noch an der Tür, verschwindet sie jetzt von selbst)
      if (handPhase === 1) { handZieht = true; hinten.ziel = 0; hinten.tempo = 2.2; }
      handPhase = 2;
      schritt = 'klopfen';
      klopfAt = 0;
    }

    // Stille nach dem Band, dann das Wasser
    if (schritt === 'still' && time - stillSeit > 22) wasserAn();
    if (hahnAn) {
      wasserK = Math.min(0.8, wasserK + dt / 55);
      home.setWasser(wasserK);
    }
    // Es summt, bis man nachsieht. Erst wenn man am Tisch steht, wird die Birne heller, flackert und platzt.
    if (summenT >= 0) {
      summenT += dt;
      if (raum() === 'wohn' && abstand(HOME.lampe[0], HOME.lampe[2]) < 3.3) summenNah += dt;
      const unruhe = clamp((summenNah - 1) / 4, 0, 1);
      home.flackern('wohn', Math.random() < unruhe * 0.45 ? 0.2 + Math.random() * 0.5 : 1 + clamp(summenNah / 5, 0, 1) * 0.5);
      if (summenNah > 5.5 || summenT > 75) platzen();
    }
    if (summenT >= 0) {
      const unruhe = clamp((summenNah - 1) / 4, 0, 1);
      home.flackern('flur', Math.random() < unruhe * 0.3 ? 0.3 : 1);
    }

    // Augen und Lampe: Wo Licht brennt, gewöhnt sich nichts
    const hell = raum() === 'treppe' ? time < treppeBis : home.istAn(raum());
    let lightOn = player.light && player.hatLampe;
    if (time < flickerUntil) lightOn = lightOn && Math.random() < 0.45;
    if (time < blackoutUntil || schritt === 'spion') lightOn = false;
    player.lightOn = lightOn;
    player.adapt = lightOn || hell ? Math.max(0, player.adapt - dt * 3) : Math.min(1, player.adapt + dt * 0.5);
    // Halb so stark wie draußen: In den engen Zimmern steht man dicht vor der Wand, mit voller Stärke wird sie weiß
    flash.intensity = lightOn ? 13 : 0;
    spill.intensity = lightOn ? 0.6 : 0;
    hemi.intensity = 0.035 + player.adapt * 0.85;
    dunkel.update(player.adapt, lightOn || hell || !dunkelAn, dt);
    handAufKommode.mesh.position.y = home.kommodeOben + 0.004;

    // Die Schrift bemerken
    if (schritt === 'dunkel') {
      const [sx, sy, sz] = HOME.schrift;
      if (dunkel.sicht > 0.55 && winkelZu(sx, sy, sz) < 0.55) schriftBlick += dt;
      if (schriftBlick > 0.9) {
        schritt = 'spuren';
        say('Jonas’ Schrift. Die stand vorhin nicht da.', 5);
      } else if (time - dunkelSeit > 18) {
        schritt = 'spuren';
        say('An der Wand leuchtet etwas.', 4);
      }
    }

    // Ratte
    if (ratte) {
      ratte.t += dt / ratte.dauer;
      const k = Math.min(1, ratte.t);
      const x = ratte.von[0] + (ratte.nach[0] - ratte.von[0]) * k;
      const z = ratte.von[1] + (ratte.nach[1] - ratte.von[1]) * k;
      home.ratte.position.set(x, Math.abs(Math.sin(ratte.t * 40)) * 0.012, z);
      // Modell schaut nach +x
      home.ratte.rotation.y = Math.atan2(-(ratte.nach[1] - ratte.von[1]), ratte.nach[0] - ratte.von[0]);
      if (k >= 1) { home.ratte.visible = false; ratte = null; }
    }

    // Klopfen, bis man nachsieht — laut genug für die ganze Wohnung
    if (schritt === 'klopfen' && time > klopfAt) {
      klopfAt = time + 6.5;
      audio?.knockLoud?.(...HOME.wohnungstuer);
    }

    // Türspion
    if (schritt === 'spion') {
      spionT += dt;
      if (spionT > 1.4 && spionT < 1.4 + dt * 1.5) sprich('Lena', 'Herr Albrecht? Ist alles in Ordnung?', 3.2);
      if (sprungT < 0) {
        if (spionT > 6 && spionT < 6 + dt * 1.5) sprich('', 'Er antwortet nicht.', 2.6);
        // Treppenhauslicht: läuft ab wie an einer Zeitschaltuhr — klack, dunkel
        home.setTreppe(spionT < 9 ? 2.6 * (Math.random() < 0.03 ? 0.6 : 1) : 0);
        if (spionT >= 9 && spionT < 9 + dt * 1.5) audio?.lightSwitch(false);
        if (spionT > 10.2) spionAus();
        else if (spionT > sprungAt) {
          // Variante 'spion': ohne Vorwarnung steht er an der Linse und schlägt gegen die Tür
          sprungT = 0;
          line = null;
          audio?.scareHit(softScares);
        }
      } else {
        sprungT += dt;
        if (nachbar) nachbar.group.position.z = -1.25 + 0.87 * Math.min(1, sprungT / 0.08);
        if (sprungT > 0.42) spionAus(true);
      }
    }
    if (schritt === 'offen') lauerSchritt();
    if (schritt === 'heim' || schritt === 'hoch') handSchritt(dt, lightOn);

    // Türen
    const schlafSetzen = () => home.setSchlafTuer(hinten.k, schlafT.k);
    for (const [t, setzen] of [[vorn, home.setVorn], [hinten, schlafSetzen], [schlafT, schlafSetzen], [badT, home.setBadTuer]]) {
      if (t.k !== t.ziel) {
        const d = t.ziel - t.k;
        t.k += Math.sign(d) * Math.min(Math.abs(d), dt * t.tempo);
        setzen(t.k);
      }
    }
    // Die aufschwingende Wohnungstür schiebt einen zurück
    if (vorn.k > 0.02 && vorn.ziel === 1 && vorn.k < 1 && player.x > 5.2 && player.z > 0 && player.z < 1.2) player.z = Math.min(1.2, player.z + dt * 1.6);

    if (handZieht && handWeg < 1) {
      handWeg = Math.min(1, handWeg + dt * 6);
      home.setHand(handWeg);
    }
    // Ratte: läuft los, sobald einer ihrer Wege mitten im Lichtkegel liegt
    if (ratteAb && time > ratteAb && !ratte && lightOn && ratteLos()) ratteAb = 0;

    home.tick(dt);
    audio?.heartbeat(fear * 0.8);

    // Benutzen
    const t = schritt === 'spion' ? null : ziel();
    if (ePressed) {
      ePressed = false;
      t?.act();
    }

    if (time > hudAt || line !== hudLine) {
      hudAt = time + 0.1;
      hudLine = line;
      // Der Hinweis, was als Nächstes dran ist, erscheint erst, wenn eine Weile nichts vorangeht — sonst läuft man
      // nur der Zeile oben links hinterher (Rückmeldung des Nutzers: „alles am Schnürchen“)
      const stand = `${schritt}|${koch}|${sos}|${ruehrN}|${ausgepackt}|${abGehoert}|${gelesen.size}|${tvAn}|${sitzt}|${Math.round(essen * 7)}|${traegt}|${anruf}|${getraenk}`;
      if (stand !== hinweisStand) {
        hinweisStand = stand;
        hinweisAb = time + (['draussen', 'dunkel'].includes(schritt) ? 0 : HINWEIS_NACH);
      }
      const [goal, sub] = time >= hinweisAb ? zielText() : ['', ''];
      cb.onHud?.({
        plain: true, peephole: schritt === 'spion', goal, sub, prompt: t ? t.label : '', hold: 0, hidden: false,
        message: time < message.until ? message.text : '', time, fear, light: player.light,
        battery: 100, stamina: 100, line,
      });
    }
  }

  function render(dt) {
    if (schritt === 'spion') {
      // Auge am Spion: knapp vor der Tür, Blick ins Treppenhaus
      camera.position.set(5.8, 1.5, -0.1);
      camera.rotation.set(-0.04, 0, 0);
    } else {
      const sneaking = keys.has('c');
      const bobY = Math.sin(player.bob) * (sneaking ? 0.02 : 0.04);
      const bobX = Math.cos(player.bob * 0.5) * 0.025;
      camera.position.set(player.x + Math.cos(player.yaw) * bobX, player.y + EYE - (sneaking ? 0.35 : 0) - sitzTief + bobY, player.z - Math.sin(player.yaw) * bobX);
      const sx = shake > 0 ? (Math.random() - 0.5) * shake * 0.05 : 0;
      const sy = shake > 0 ? (Math.random() - 0.5) * shake * 0.05 : 0;
      camera.rotation.set(player.pitch + sy, player.yaw + sx, 0);
    }
    const tilt = torch.update(dt, {
      yaw: player.yaw, pitch: player.pitch, bob: player.bob, moving: player.moving, sprint: false, sneak: keys.has('c'),
      hidden: false, away: !player.hatLampe || schritt === 'spion', shake,
    });
    flash.target.position.set(-tilt.x * 2.2, -0.1 + tilt.y * 2.2, -4);
    // Der Nachbar steht fast still — nur ganz langsam, damit er nicht wie ein Aufsteller wirkt
    if (nachbar?.group.visible) nachbar.update(dt * 0.25, { speed: 0 });
    audio?.setListener(camera.position.x, camera.position.y, camera.position.z, -Math.sin(player.yaw), -Math.cos(player.yaw));
    draw();
  }

  // ── Vorwärmen ───────────────────────────────────────────────────────────
  // Alles Versteckte (Nachbar, Hand, Ratte, Scherben, Wasser, Leuchtschrift) einmal zeichnen, bevor es zum ersten
  // Mal ins Bild kommt — sonst hängt das Bild genau im Schreckmoment. Die Lichter bleiben, wie sie sind (ihre Zahl
  // ist fest).
  async function warm() {
    if (disposed) return;
    const hidden = [];
    scene.traverse((o) => { if (!o.visible && !o.isLight) { hidden.push(o); o.visible = true; } });
    for (const e of dunkel.zeichen) e.mat.opacity = 0.01;
    try {
      if (renderer.compileAsync) {
        if (quality.post) renderer.setRenderTarget(post.composer.readBuffer);
        const p = renderer.compileAsync(scene, camera);
        renderer.setRenderTarget(null);
        await p;
      }
    } catch { /* dann übersetzt eben das Zeichnen */ }
    if (disposed) return;
    const orte = [[player.x, player.z], [5.8, 3.2], [3.6, 3.0], [4.2, 5.4], [1.6, 5.4], [5.6, -2.2], [7.6, -4.1], [8.3, 3.0]];
    for (const [x, z] of orte) {
      camera.position.set(x, bodenY(x, z) + EYE, z);
      for (let i = 0; i < 4; i++) {
        camera.rotation.set(0, (i * Math.PI) / 2, 0);
        camera.updateMatrixWorld();
        draw();
      }
    }
    for (const o of hidden) o.visible = false;
    for (const e of dunkel.zeichen) e.mat.opacity = 0;
    render(0);
  }

  let raf = 0;
  let last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    shake = Math.max(0, shake - dt * 1.5);
    if (!paused && !ended && !reading) update(dt);
    render(paused || reading ? 0 : dt);
  };

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    post.setSize(w, h);
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();
  raf = requestAnimationFrame(loop);

  const readyPromise = Promise.race([
    Promise.all([assets.ready(), kitBereit]).then(() => new Promise((r) => setTimeout(r, 0))).then(warm),
    new Promise((r) => setTimeout(r, 12000)),
  ]).then(() => true);

  // Hinter dem Startfenster bleibt es schwarz, bis man „Los“ drückt
  cb.onFade?.(true, 'hard');
  let begonnen = false;

  return {
    seed: 0,
    level: 0,
    prolog: true,
    play() {
      if (ended) return;
      audio?.resume();
      paused = false;
      last = performance.now();
      cb.onPause?.(false);
      // (erst danach: Lehnt der Browser sofort ab, muss die Pause das letzte Wort haben)
      lockPointer(canvasEl, () => {
        if (ended || paused) return;
        paused = true;
        keys.clear();
        cb.onPause?.(true);
      });
      if (!begonnen) {
        begonnen = true;
        // Regen am Wohnzimmerfenster — im Flur hört man ihn nur leise
        regen = audio?.loop?.('rain_window', -3.5, 1.5, 2.3, { gain: 0.32, ref: 2.6 }) || null;
        regenTuer = audio?.loop?.('rain_window', HOME.haustuer[0], HOME.haustuer[1], HOME.haustuer[2], { gain: 0.3, ref: 2.2 }) || null;
        audio?.doorSlam();
        cb.onFade?.(false, 'slow');
      }
    },
    whenReady: () => readyPromise,
    setSensitivity(v) { sensitivity = v; },
    setVolume(v) { audio?.setVolume(v); },
    /** Die Grafikstufe gilt ab der nächsten Ebene — für die paar Minuten in der Wohnung wird nichts neu übersetzt. */
    setQuality() {},
    net() {},
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('mousemove', onMouse);
      document.removeEventListener('pointerlockchange', onLockChange);
      bandRauschen?.stop();
      regen?.stop();
      regenTuer?.stop();
      wasserTon?.stop();
      tropfen?.stop();
      hahnTon?.stop();
      kochTon?.stop();
      sosTon?.stop();
      audio?.stopAmbience();
      audio?.heartbeat(0);
      nachbar?.dispose();
      for (const d of disposables) d.dispose?.();
      post.dispose();
      assets.dispose();
    },
    // Für den Prüfstand
    _debug: {
      player, scene, camera, renderer, home, dunkel, flash, vorn, hinten, gelesen,
      get schritt() { return schritt; }, set schritt(v) { schritt = v; },
      get time() { return time; }, get paused() { return paused; }, get nachbar() { return nachbar; },
      get reading() { return reading; }, get rede() { return rede; }, get wasserK() { return wasserK; },
      get abGehoert() { return abGehoert; }, set abGehoert(v) { abGehoert = v; }, get traegt() { return traegt; },
      /** Laufende Ansage sofort zu Ende bringen (Prüfstand) */
      redeVor() { if (rede) { rede.i = rede.zeilen.length; rede.at = 0; } },
      get koch() { return koch; }, get kochSeit() { return kochSeit; }, set kochSeit(v) { kochSeit = v; },
      get ausgepackt() { return ausgepackt; }, get treppeBis() { return treppeBis; }, get abteilK() { return abteilK; },
      get heimSeit() { return heimSeit; }, set heimSeit(v) { heimSeit = v; }, kellerSpuren, zielText,
      ziel, lies, schliesseNotiz, schalter, paketNehmen, paketAbstellen, paketOeffnen, abAbhoeren, bandAb, wasserAn, wasserZu, summenAn,
      topfNehmen, topfFuellen, topfAufHerd, herdAn, nudelnRein, tellerNehmen, tellerFuellen, tellerAbstellen, kuehlschrank,
      sosseDrauf, messerNehmen, messerAblegen, schneiden, pfanneAn, zwiebelnRein, glasNehmen, giessen, ruehren, tvSchalten,
      get sos() { return sos; }, get sosSeit() { return sosSeit; }, set sosSeit(v) { sosSeit = v; }, get ruehrAb() { return ruehrAb; }, set ruehrAb(v) { ruehrAb = v; },
      get tvT() { return tvT; }, set tvT(v) { tvT = v; }, get tvGesehen() { return tvGesehen; }, get tvSpukAb() { return tvSpukAb; }, set tvSpukAb(v) { tvSpukAb = v; },
      get messerWo() { return messerWo; }, get schrankK() { return schrankK; },
      hinsetzen, aufstehen, bissen, saftNehmen, anrufAnnehmen, tvUmschalten, schalterUm, tuerAufschliessen, schalterOben,
      get sitzt() { return sitzt; }, get essen() { return essen; }, get anruf() { return anruf; }, get kanal() { return kanal; },
      get kindSeit() { return kindSeit; }, get heimEnde() { return heimEnde; }, set heimEnde(v) { heimEnde = v; },
      tuerRaus, taster, abteilAuf, kisteAnsehen, sicherungRein, tuerHeim,
      platzen, nimmLampe, ratteLos, spionAn, spionAus, tuerAuf, lauerSchlag, nimmSchluessel, schlafT, badT,
      get variante() { return variante; }, set variante(v) { variante = v; }, get lauer() { return lauer; },
      get lauerAb() { return lauerAb; }, set lauerAb(v) { lauerAb = v; }, get handPhase() { return handPhase; },
      get handAb() { return handAb; }, set handAb(v) { handAb = v; }, get klopfAb() { return klopfAb; }, set klopfAb(v) { klopfAb = v; },
      get sprungAt() { return sprungAt; }, set sprungAt(v) { sprungAt = v; }, get ratte() { return ratte; },
    },
  };
}
