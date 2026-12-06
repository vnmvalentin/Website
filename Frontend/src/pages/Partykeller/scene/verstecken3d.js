// scene/verstecken3d.js — was man bei „Verstecken im Dunkeln“ sieht (Runde 59, Regeln: ../verstecken.js und
// Backend/partykeller/verstecken.js): die Tafel an der Vorderwand, die Dunkelheit im ganzen Club, Notausgang-Schilder,
// die Taschenlampe des Suchers (bei allen), die Ringe über Gefundenen und die Welle eines Pfiffs. Im Browser des Suchers
// prüft es außerdem, wen sein Lichtkegel trifft, und blendet Versteckte aus, deren Ort der Server gerade nicht schickt.
//
// Seit Runde 61 gilt das alles nur im Bild derer, die mitspielen (`dabei`): Wer nicht an der Runde teilnimmt, sieht den
// Club unverändert hell, keine Lampe, keine Ringe, keine Wellen — nur die Tafel an der Wand zeigt, dass gespielt wird.
//
// Dunkel, ohne die Zahl der Lichter zu ändern (sonst übersetzt three.js alle Shader neu — Standbild):
// - die Taschenlampe ist EIN Spotlicht, das immer da ist (Stärke 0 außerhalb der Runde);
// - die Belichtung sinkt auf ein Zehntel (`belichtung` — saalSzene.js rechnet sie ein), die Taschenlampe leuchtet um
//   denselben Faktor stärker, damit ihr Kegel normal hell aussieht;
// - alle anderen Lampen werden nur für die Dauer des Zeichnens gedimmt und danach zurückgesetzt (vorRender/nachRender):
//   viele setzen ihre Stärke jedes Bild neu, andere nie — mit Zurücksetzen gibt es kein Aufschaukeln;
// - was selbst leuchtet und nicht von der Belichtung erfasst wird (toneMapped: false — Laser, Kacheln, Lampenschirme;
//   eigene Shader — Lichtkegel, Nebel), wird ebenso nur für das Zeichnen abgedunkelt (Farbe × 0,005) bzw. ausgeblendet.
//   Ausgenommen ist, was zu diesem Spiel gehört (userData.versteckFrei: Schilder, Lampe, Ringe), und der WC-Spiegel.
import * as THREE from "three";
//
// Seit Runde 70 (Nutzer 3.12.2026: „die Taschenlampe … leuchtet nur, wenn man vor der Wand steht — in den Raum rein
// leuchtet man nicht“) zwei Gründe behoben, beide gemessen:
// - Reichweite: 15 m mit steilem Abklingen (Exponent 1,5) — ab 10 m kam kaum noch Licht an, die Bühne (25 m) war
//   schwarz, die nahe Wand dagegen grell. Jetzt ../verstecken.js LAMPE: 28 m, Exponent 0,6, etwas weiter offen.
// - Die Mitte des Saals antwortete gar nicht auf Licht: Kacheln der Tanzfläche, LED-Wand, Leuchtschriften, Neon sind
//   MeshBasicMaterial (selbstleuchtend — im Dunkeln nur gedimmt), Bühne und Pult Metall (ohne Umgebungsbild wirft
//   Metall das Licht einer Lampe kaum zurück). Im Dunkeln zeichnen sie deshalb einen beleuchtbaren Ersatz (gleiche
//   Farbe, gleiches Bild, matt) bzw. weniger metallisch — auch das nur fürs Zeichnen, danach wieder das Original. Die
//   Programme der Ersätze übersetzt vorbereiten() schon beim Aufbau (sonst stünde das Bild beim Licht-aus).
import { LAMPE, TAFEL, VERSTECK, dabei, imKegel, laeuft, stand, restSek, uhr, versteckt } from "../verstecken.js";
import { erreichbar } from "../raeume.js";
import { ebeneHoch } from "../ebenen.js";

const DUNKEL_BELICHTUNG = 0.1; // so viel Belichtung bleibt, wenn das Licht aus ist
const HEMI_REST = 0.55; // so viel vom Grundlicht bleibt (mit der Belichtung zusammen gut 5 % — man ahnt Umrisse)
const ERSATZ_AB = 0.8; // ab dieser Dunkelheit zeichnet Selbstleuchtendes seinen beleuchtbaren Ersatz (davor: gedimmt)
const METALL = { ab: 0.3, faktor: 0.3 }; // im Dunkeln: Metall ab dieser Stärke auf diesen Anteil (wirft Licht zurück)
const ERSATZ_RIESIG = 60; // so groß (Radius in m) ist Himmel, Stadt, Boden draußen — die bleiben einfach gedimmt
const FRISCH_S = 2.6; // so lange nach dem letzten Ort zeigt der Browser des Suchers einen Versteckten noch
const PRUEF_S = 0.1; // so oft prüft der Sucher seinen Lichtkegel

function leinwand(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { c, x: c.getContext("2d"), tex };
}

/** Notausgang-Schild: grün, weißer Rahmen einer Tür, Pfeil, Schrift. */
function schildBild() {
  const { c, x, tex } = leinwand(256, 96);
  x.fillStyle = "#0fb35a";
  x.fillRect(0, 0, 256, 96);
  x.strokeStyle = "#ffffff";
  x.lineWidth = 7;
  x.strokeRect(14, 14, 44, 68);
  x.fillStyle = "#ffffff";
  x.beginPath();
  x.moveTo(70, 48);
  x.lineTo(96, 30);
  x.lineTo(96, 40);
  x.lineTo(120, 40);
  x.lineTo(120, 56);
  x.lineTo(96, 56);
  x.lineTo(96, 66);
  x.closePath();
  x.fill();
  x.font = "800 30px Rubik, Arial, sans-serif";
  x.textBaseline = "middle";
  x.fillText("AUSGANG", 128, 50, 120);
  tex.needsUpdate = true;
  void c;
  return tex;
}

/**
 * @param {{ scene: THREE.Scene, root: THREE.Object3D, fuss: number, low: boolean }} o
 *   root: der Saal (scene/saal.js root) — in ihn kommen Tafel und Schilder, gegen ihn prüft der Sucher die Sichtlinie.
 */
export function baueVerstecken({ scene, root, fuss, low }) {
  const weg = [];
  const frei = (m) => {
    m.userData.versteckFrei = true;
    weg.push(m);
    return m;
  };
  const gruppe = new THREE.Group();
  root.add(gruppe);

  // ── Tafel an der Vorderwand links neben dem Eingang ──
  const tafelBild = leinwand(1024, 680);
  weg.push(tafelBild.tex);
  const rahmenM = new THREE.MeshStandardMaterial({ color: "#14121a", roughness: 0.6, metalness: 0.2 });
  const tafelM = new THREE.MeshBasicMaterial({ map: tafelBild.tex, color: "#e9e6f2" });
  weg.push(rahmenM, tafelM);
  // (Rahmen 6 cm tief an der Wand, die Fläche 1,5 cm davor — keine Flächen aufeinander)
  const rahmenGeo = new THREE.BoxGeometry(TAFEL.breit + 0.16, TAFEL.hoch + 0.16, 0.06);
  const tafelGeo = new THREE.PlaneGeometry(TAFEL.breit, TAFEL.hoch);
  weg.push(rahmenGeo, tafelGeo);
  const rahmen = new THREE.Mesh(rahmenGeo, rahmenM);
  rahmen.position.set(TAFEL.x, TAFEL.unten + TAFEL.hoch / 2, 14 - 0.03 - 0.01);
  gruppe.add(rahmen);
  const flaeche = new THREE.Mesh(tafelGeo, tafelM);
  flaeche.position.set(TAFEL.x, TAFEL.unten + TAFEL.hoch / 2, 14 - 0.075);
  flaeche.rotation.y = Math.PI;
  gruppe.add(flaeche);
  // unsichtbares Ziel fürs Fadenkreuz: ein Kasten vor der Tafel (man trifft ihn auch schräg von der Seite)
  const zielM = new THREE.MeshBasicMaterial({ visible: false });
  const zielGeo = new THREE.BoxGeometry(TAFEL.breit + 0.3, TAFEL.hoch + 0.6, 0.6);
  weg.push(zielM, zielGeo);
  const tafelZiel = new THREE.Mesh(zielGeo, zielM);
  tafelZiel.position.set(TAFEL.x, TAFEL.unten + TAFEL.hoch / 2, 14 - 0.4);
  gruppe.add(tafelZiel);

  // ── Notausgang-Schilder (nur im Dunkeln): über dem Eingang, an Hoftür, WC-Tür und Aufzug ──
  const schildTex = schildBild();
  const schildM = frei(new THREE.MeshBasicMaterial({ map: schildTex, toneMapped: false }));
  weg.push(schildTex);
  const schildGeo = new THREE.PlaneGeometry(0.64, 0.24);
  weg.push(schildGeo);
  const schilder = [];
  // [x, y, z, Drehung] — je 4 cm vor der Wand
  for (const [x, y, z, ry] of [[0, 3.35, 13.95, Math.PI], [-19.95, 2.95, 9.05, Math.PI / 2], [19.95, 2.95, 8.58, -Math.PI / 2], [17.4, 3.25, 13.95, Math.PI]]) {
    const s = new THREE.Mesh(schildGeo, schildM);
    s.position.set(x, y, z);
    s.rotation.y = ry;
    s.visible = false;
    gruppe.add(s);
    schilder.push(s);
  }

  // ── Taschenlampe: ein Spotlicht, immer in der Szene (Stärke 0, solange niemand sucht) ──
  const lampe = new THREE.SpotLight("#fff1d6", 0, LAMPE.weit, LAMPE.winkel, LAMPE.rand, LAMPE.abfall);
  lampe.castShadow = false;
  lampe.userData.versteckLampe = true;
  scene.add(lampe, lampe.target);
  // der sichtbare Kegel (für alle außer dem Sucher selbst in der Ich-Sicht): zur Spitze hell, nach vorn ausklingend
  // (seit Runde 70 länger: die Lampe reicht weiter)
  const kegelLang = 11;
  const kegelGeo = new THREE.ConeGeometry(Math.tan(LAMPE.winkel * 0.82) * kegelLang, kegelLang, 24, 6, true);
  kegelGeo.translate(0, -kegelLang / 2, 0);
  kegelGeo.rotateX(-Math.PI / 2); // Spitze im Ursprung, öffnet nach +z
  const farben = [];
  const pos = kegelGeo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const t = Math.max(0, Math.min(1, pos.getZ(i) / kegelLang));
    const k = (1 - t) * (1 - t) * 0.9 + 0.04;
    farben.push(k, k * 0.95, k * 0.82);
  }
  kegelGeo.setAttribute("color", new THREE.Float32BufferAttribute(farben, 3));
  // (beide Seiten zählen beim Addieren doppelt — mit 0,16 sah der Kegel von der Seite aus wie ein fester weißer Keil)
  const kegelM = frei(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  weg.push(kegelGeo);
  const kegel = new THREE.Mesh(kegelGeo, kegelM);
  kegel.frustumCulled = false;
  kegel.visible = false;
  scene.add(kegel);
  const kopfGeo = new THREE.SphereGeometry(0.07, 10, 8);
  const kopfM = frei(new THREE.MeshBasicMaterial({ color: "#fff6dc", toneMapped: false }));
  weg.push(kopfGeo);
  const kopf = new THREE.Mesh(kopfGeo, kopfM);
  kopf.visible = false;
  scene.add(kopf);

  // ── Ringe über Gefundenen (grün, leuchten auch im Dunkeln) und Wellen von Pfiffen ──
  const ringGeo = new THREE.TorusGeometry(0.42, 0.045, 8, 32);
  const ringM = frei(new THREE.MeshBasicMaterial({ color: "#3dff8a", toneMapped: false }));
  weg.push(ringGeo);
  const ringe = [];
  const welleGeo = new THREE.TorusGeometry(1, 0.035, 6, 40);
  weg.push(welleGeo);
  const wellen = [];

  // ── Zustand ──
  let v = null; // Saalstand.versteck
  let ich = null;
  let namen = new Map();
  let nrGesehen = 0;
  let dunkel = 0; // 0 … 1 (weich ein- und ausgeblendet)
  const zuletzt = new Map(); // id → { t (performance.now), n } — wann der Ort zuletzt kam (für den Sucher), Neigung
  const treffer = new Map(); // id → Sekunden im Lichtkegel (Sucher)
  const gemeldet = new Map(); // id → performance.now der Meldung (nicht doppelt)
  let pruefUhr = 0;
  const ray = new THREE.Raycaster();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const richtung = new THREE.Vector3();
  let tafelKey = "";
  let tafelUhr = 0;
  let kameraJetzt = null;
  const zeigt = []; // (Prüfstand) Versteckte, die der Sucher gerade sehen könnte
  let eigen = { x: 0, z: 0, r: 0, e: 0 };

  // Lampen und Selbstleuchtendes, das im Dunkeln gedimmt wird (alle 2 s neu gesammelt, solange es dunkel ist)
  let lichter = [];
  let leuchten = [];
  let sammelUhr = Infinity;
  // (eigene Shader — Lichtkegel, Nebel, Flammen, Effekte an Figuren — rechnen die Belichtung meist nicht ein: im Dunkeln
  // ganz aus; nur der Spiegel im WC ist auch ein Shader und bleibt)
  // (gemerkt werden die OBJEKTE, nicht ihre Materialien: Die Technik tauscht Materialien von Lasern und Kacheln im Takt
  // aus — eine Liste der Materialien kannte die gerade eingesetzten nicht, und die leuchteten voll weiter)
  const selbstLeuchtend = (x) => x && !x.userData.versteckFrei && (x.toneMapped === false || x.isShaderMaterial);
  function sammeln() {
    lichter = [];
    leuchten = [];
    scene.traverse((o) => {
      if (o.isLight && !o.userData.versteckLampe) lichter.push(o);
      if (!o.material || o.isReflector) return;
      leuchten.push(o);
    });
  }

  // ── Beleuchtbarer Ersatz für Selbstleuchtendes (Runde 70, siehe oben) ──
  // Je Original-Material EIN Ersatz (geteilt wie das Original). Was das Programm bestimmt (Bild, Vertex-Farben, Seiten,
  // Durchsicht), wird nur beim Anlegen übernommen — ändert es sich am Original, wird der Ersatz neu übersetzt; Farbe,
  // Deckkraft und Tiefe jedes Bild (die Technik färbt Kacheln im Takt).
  const ersatz = new WeakMap();
  const ersatzListe = [];
  const programmGleich = (e, m) => !!e.map === !!m.map && !!e.alphaMap === !!m.alphaMap && e.vertexColors === m.vertexColors && e.side === m.side && e.transparent === m.transparent && e.alphaTest > 0 === m.alphaTest > 0 && e.fog === m.fog;
  function ersatzFuer(m) {
    let e = ersatz.get(m);
    if (!e) {
      e = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 });
      e.userData.versteckErsatz = true;
      ersatz.set(m, e);
      ersatzListe.push(e);
    }
    if (!programmGleich(e, m)) {
      e.vertexColors = m.vertexColors;
      e.side = m.side;
      e.transparent = m.transparent;
      e.fog = m.fog;
      e.map = m.map;
      e.alphaMap = m.alphaMap;
      e.alphaTest = m.alphaTest;
      e.needsUpdate = true;
    }
    e.map = m.map;
    e.alphaMap = m.alphaMap;
    e.alphaTest = m.alphaTest;
    e.color.copy(m.color);
    e.opacity = m.opacity;
    e.depthWrite = m.depthWrite;
    e.depthTest = m.depthTest;
    e.colorWrite = m.colorWrite;
    e.polygonOffset = m.polygonOffset;
    e.polygonOffsetFactor = m.polygonOffsetFactor;
    e.polygonOffsetUnits = m.polygonOffsetUnits;
    return e;
  }
  // (Himmel, Stadt, Boden draußen: riesige Formen — sie bleiben gedimmt wie bisher, die Lampe reicht nicht hin)
  const riesig = new WeakMap();
  function nichtRiesig(o) {
    let r = riesig.get(o);
    if (r === undefined) {
      const g = o.geometry;
      if (g && !g.boundingSphere) g.computeBoundingSphere?.();
      o.getWorldScale(a);
      r = !!g?.boundingSphere && g.boundingSphere.radius * Math.max(Math.abs(a.x), Math.abs(a.y), Math.abs(a.z)) < ERSATZ_RIESIG;
      riesig.set(o, r);
    }
    return r;
  }
  // (nur ganz normal gemischte, nicht fast durchsichtige — Lichtflecke und Schein werden addiert und bleiben gedimmt)
  const beleuchtbar = (o, m) => !!m && m.isMeshBasicMaterial === true && !m.userData.versteckFrei && m.visible !== false && m.blending === THREE.NormalBlending && m.opacity >= 0.25 && o.isMesh && nichtRiesig(o);

  const gemerkt = [];
  const dieses = new Set();
  const getauscht = []; // [Objekt, Original-Material, …] — nach dem Zeichnen zurück
  const metalle = new Set();
  const metallWar = []; // [Material, Metallstärke vorher, …] — nach dem Zeichnen zurück
  function vorRender() {
    // (blieb nach einem Fehler beim Zeichnen etwas getauscht oder gedimmt, erst zurück — sonst behielte es das für immer)
    if (gemerkt.length || getauscht.length || metallWar.length) nachRender();
    dieses.clear();
    metalle.clear();
    if (dunkel < 0.002) return;
    // (Selbstleuchtendes auf 0,5 % — linear gerechnet: Nach der Umrechnung für den Bildschirm sind 3 % noch knapp 20 %
    // Helligkeit, die Laserfächer standen damit im Schwarz deutlich da; 0,5 % sind gut 6 %)
    const k = 1 - 0.995 * dunkel;
    for (const l of lichter) {
      gemerkt.push(l, l.intensity);
      l.intensity *= l.isHemisphereLight ? 1 - (1 - HEMI_REST) * dunkel : 1 - dunkel;
    }
    const tauschen = dunkel > ERSATZ_AB;
    for (const o of leuchten) {
      const mm = o.material;
      if (Array.isArray(mm)) {
        for (const x of mm) if (selbstLeuchtend(x)) dieses.add(x);
        continue;
      }
      // (der Ersatz nimmt die Farbe des Originals VOR dem Dimmen unten)
      if (tauschen && beleuchtbar(o, mm)) {
        getauscht.push(o, mm);
        o.material = ersatzFuer(mm);
        continue;
      }
      if (selbstLeuchtend(mm)) dieses.add(mm);
      else if (tauschen && mm.isMeshStandardMaterial && mm.metalness > METALL.ab && !mm.userData.versteckFrei) metalle.add(mm);
    }
    for (const m of dieses) {
      if (m.isShaderMaterial || !m.color) {
        gemerkt.push(m, m.visible);
        if (dunkel > 0.5) m.visible = false;
      } else {
        gemerkt.push(m, m.color.r, m.color.g, m.color.b);
        m.color.multiplyScalar(k);
      }
    }
    // Metall: weniger metallisch, damit der Lichtfleck der Lampe darauf zu sehen ist (die Rauheit bleibt)
    for (const m of metalle) {
      metallWar.push(m, m.metalness);
      m.metalness *= METALL.faktor;
    }
  }
  let zuletztGetauscht = 0; // (Prüfstand) so viele Objekte zeichneten im letzten Bild ihren Ersatz
  function nachRender() {
    zuletztGetauscht = getauscht.length / 2;
    for (let i = 0; i < getauscht.length; i += 2) getauscht[i].material = getauscht[i + 1];
    getauscht.length = 0;
    for (let i = 0; i < metallWar.length; i += 2) metallWar[i].metalness = metallWar[i + 1];
    metallWar.length = 0;
    for (let i = 0; i < gemerkt.length; ) {
      const o = gemerkt[i];
      if (o.isLight) {
        o.intensity = gemerkt[i + 1];
        i += 2;
      } else if (o.isShaderMaterial || !o.color) {
        o.visible = gemerkt[i + 1];
        i += 2;
      } else {
        o.color.setRGB(gemerkt[i + 1], gemerkt[i + 2], gemerkt[i + 3]);
        i += 4;
      }
    }
    gemerkt.length = 0;
  }

  // ── Tafel malen (nur wenn sich etwas ändert; während der Runde einmal je Sekunde für die Uhr) ──
  function tafelMalen(jetzt) {
    const st = stand(v);
    const rest = laeuft(v) ? restSek(v, jetzt) : 0;
    const key = JSON.stringify([v?.phase || null, v?.leute || [], v?.gefunden || [], v?.eroeffner, v?.sucher, rest, v?.ergebnis?.gewinner || null, [...namen.entries()].filter(([id]) => v?.leute?.includes(id))]);
    if (key === tafelKey) return;
    tafelKey = key;
    const { x, c, tex } = tafelBild;
    const w = c.width;
    const h = c.height;
    x.fillStyle = "#101018";
    x.fillRect(0, 0, w, h);
    x.strokeStyle = "#2f2a44";
    x.lineWidth = 6;
    x.strokeRect(10, 10, w - 20, h - 20);
    x.textAlign = "left";
    x.textBaseline = "alphabetic";
    x.fillStyle = "#ffd23f";
    x.font = "900 76px Rubik, Arial, sans-serif";
    x.fillText("VERSTECKEN IM DUNKELN", 44, 96, w - 88);
    const name = (id) => namen.get(id) || "Gast";
    x.font = "700 44px Rubik, Arial, sans-serif";
    let y = 190;
    const zeile = (text, farbe = "#e9e6f2", font = "700 44px Rubik, Arial, sans-serif") => {
      x.fillStyle = farbe;
      x.font = font;
      x.fillText(text, 44, y, w - 88);
      y += 62;
    };
    if (!v) {
      // (kurze Zeilen: fillText staucht zu lange zusammen, aus ein paar Metern war es dann nicht mehr zu lesen)
      zeile("Einer sucht mit der Taschenlampe,");
      zeile("alle anderen verstecken sich.");
      zeile("Nicht in den VIP-Bereichen.");
      zeile(`${Math.round(VERSTECK.verstecktMs / 1000)} s verstecken · ${Math.round(VERSTECK.suchMs / 60000)} min suchen`);
      y += 24;
      zeile("E · Runde eröffnen", "#19d3c5", "800 58px Rubik, Arial, sans-serif");
    } else if (v.phase === "offen") {
      zeile(`${name(v.eroeffner)} startet die Runde.`);
      zeile(`Dabei (${v.leute.length}):`, "#19d3c5", "800 48px Rubik, Arial, sans-serif");
      const liste = v.leute.map(name);
      // (vier Namen je Zeile: bei 16 Leuten reicht der Platz bis über die letzte Zeile)
      for (let i = 0; i < liste.length; i += 4) zeile(liste.slice(i, i + 4).join("  ·  "), "#e9e6f2", "700 38px Rubik, Arial, sans-serif");
      y = Math.max(y, h - 44);
      zeile("E · mitmachen", "#19d3c5", "800 54px Rubik, Arial, sans-serif");
    } else if (laeuft(v)) {
      zeile(`${name(v.sucher)} sucht`, "#ff3f9e", "800 58px Rubik, Arial, sans-serif");
      zeile(v.phase === "verstecken" ? `Verstecken: noch ${rest} s` : `Noch ${st.noch} von ${st.von} versteckt · ${uhr(rest)}`);
      const gef = (v.gefunden || []).map(name);
      if (gef.length) zeile(`Gefunden: ${gef.join(", ")}`, "#3dff8a");
    } else if (v.phase === "ende" && v.ergebnis) {
      const e = v.ergebnis;
      zeile(e.gewinner === "sucher" ? `${name(e.sucher)} hat alle gefunden!` : e.gewinner === "versteckte" ? `${e.von - e.gefunden} von ${e.von} blieben unentdeckt!` : "Runde vorbei.", "#ffd23f", "800 54px Rubik, Arial, sans-serif");
      if (e.mutigster !== null && e.mutigster !== undefined) zeile(`Am mutigsten: ${name(e.mutigster)} (${e.pfiffe}× gepfiffen)`);
      y += 20;
      zeile("Gleich ist die Tafel wieder frei.", "#9a96b0");
    }
    tex.needsUpdate = true;
  }

  /**
   * Saalstand übernehmen. → { platz } wenn gerade eine neue Runde begonnen hat und man mitspielt (dorthin stellt
   * sich der eigene Browser selbst — der Server hat es für die anderen schon getan), sonst {}.
   */
  function setze(view, meineId, jetzt) {
    ich = meineId;
    v = view?.versteck || null;
    namen = new Map((view?.leute || []).map((p) => [p.id, p.name || "Gast"]));
    // Orte, die im Saalstand stehen, zählen als frisch (für den Sucher: der Server schickt nur nahe)
    for (const p of view?.leute || []) if (p.ort) zuletzt.set(p.id, { t: performance.now(), n: p.ort.n ?? zuletzt.get(p.id)?.n ?? 0 });
    tafelMalen(jetzt);
    if (v && laeuft(v) && v.nr && v.nr !== nrGesehen) {
      nrGesehen = v.nr;
      treffer.clear();
      gemeldet.clear();
      if (v.leute.includes(meineId)) {
        if (meineId === v.sucher) return { platz: { ...VERSTECK.sucher } };
        const i = v.leute.filter((x) => x !== v.sucher).indexOf(meineId);
        return { platz: { ...VERSTECK.plaetze[Math.max(0, i) % VERSTECK.plaetze.length] } };
      }
    }
    return {};
  }
  /** Ort einer anderen Person kam an (pk:ort) — Zeit und Neigung merken. */
  function ort(id, o) {
    zuletzt.set(id, { t: performance.now(), n: Number.isFinite(o?.n) ? o.n : zuletzt.get(id)?.n ?? 0 });
  }

  /** Lampe und Kegel an eine Stelle (Weltkoordinaten), Richtung r/n. */
  function lampeSetzen(x, y, z, r, n, zeigeKegel) {
    const cn = Math.cos(n);
    richtung.set(Math.sin(r) * cn, Math.sin(n), Math.cos(r) * cn);
    lampe.position.set(x, y, z);
    lampe.target.position.set(x + richtung.x * 6, y + richtung.y * 6, z + richtung.z * 6);
    lampe.target.updateMatrixWorld();
    kopf.position.set(x, y, z);
    kegel.position.set(x, y, z);
    kegel.lookAt(x + richtung.x, y + richtung.y, z + richtung.z);
    kegel.visible = zeigeKegel;
    kopf.visible = true;
  }

  /** Steht die Sichtlinie von a nach b frei? (Wände, Möbel, Theken — nicht: Unsichtbares, Durchsichtiges, Figuren) */
  function sichtFrei(von, nach) {
    richtung.subVectors(nach, von);
    const d = richtung.length();
    richtung.divideScalar(d);
    ray.set(von, richtung);
    ray.camera = kameraJetzt; // (Sprites im Saal brauchen sie beim Strahltest)
    ray.near = 0.25;
    ray.far = Math.max(0.3, d - 0.35);
    for (const h of ray.intersectObject(root, true)) {
      const m = h.object.material;
      const mm = Array.isArray(m) ? m[0] : m;
      if (!mm || mm.visible === false || mm.userData?.versteckFrei) continue;
      if (mm.transparent && mm.opacity < 0.5) continue;
      if (mm.blending === THREE.AdditiveBlending) continue;
      let sichtbar = true;
      for (let o = h.object; o && o !== root; o = o.parent) if (!o.visible) sichtbar = false;
      if (!sichtbar) continue;
      return false;
    }
    return true;
  }

  /**
   * Jedes Bild (nach den Figuren — es blendet beim Sucher Versteckte aus, deren Ort zu alt ist).
   * ctx: { figuren (Map), meinOrt, neigung, meineEbene, ichSicht, camera, jetzt (Serverzeit ms), onGefunden(id) }
   */
  function update(dt, time, ctx) {
    eigen = { x: ctx.meinOrt.x, z: ctx.meinOrt.z, r: ctx.meinOrt.r, e: ctx.meineEbene };
    kameraJetzt = ctx.camera;
    const an = laeuft(v);
    // (mit: die Runde läuft UND man spielt selbst mit — nur dann Dunkelheit, Lampe, Ringe; siehe oben)
    const mit = dabei(v, ich);
    dunkel = mit ? Math.min(1, dunkel + dt / 1.2) : Math.max(0, dunkel - dt / 2);
    for (const s of schilder) s.visible = dunkel > 0.01;
    // (die Uhr auf der Tafel: viermal je Sekunde nachsehen — gemalt wird nur, wenn sich etwas geändert hat)
    tafelUhr += dt;
    if (an && tafelUhr > 0.25) {
      tafelUhr = 0;
      tafelMalen(ctx.jetzt);
    }
    if (dunkel > 0.002) {
      sammelUhr += dt;
      if (sammelUhr > 2) {
        sammelUhr = 0;
        sammeln();
      }
    } else sammelUhr = Infinity;

    // Taschenlampe: an der Figur des Suchers, solange gesucht wird (beim Verstecken ist sie aus)
    const sucher = mit && v.phase === "suchen" ? v.sucher : null;
    const fs = sucher !== null ? ctx.figuren.get(sucher) : null;
    let lampeAn = false;
    if (sucher === ich) {
      // eigene Lampe: in der Ich-Sicht an der Kamera (leicht darunter), sonst vor der Figur in Brusthöhe
      if (ctx.ichSicht) {
        ctx.camera.getWorldPosition(a);
        ctx.camera.getWorldDirection(b);
        lampeSetzen(a.x + b.x * 0.3, a.y - 0.25, a.z + b.z * 0.3, Math.atan2(b.x, b.z), Math.asin(Math.max(-1, Math.min(1, b.y))), false);
        kopf.visible = false;
      } else if (fs) {
        const boden = fs.holder.position.y - fuss;
        lampeSetzen(fs.x + Math.sin(ctx.meinOrt.r) * 0.55, boden + 1.5, fs.z + Math.cos(ctx.meinOrt.r) * 0.55, ctx.meinOrt.r, ctx.neigung, true);
      }
      lampeAn = true;
    } else if (fs && fs.holder.visible) {
      const boden = fs.holder.position.y - fuss;
      const n = zuletzt.get(sucher)?.n ?? 0;
      lampeSetzen(fs.x + Math.sin(fs.r) * 0.55, boden + 1.5, fs.z + Math.cos(fs.r) * 0.55, fs.r, n, true);
      lampeAn = true;
    }
    if (!lampeAn) {
      kegel.visible = false;
      kopf.visible = false;
    }
    // (im Dunkeln um den Faktor der gesenkten Belichtung stärker — der Kegel soll normal hell aussehen)
    lampe.intensity = lampeAn ? LAMPE.staerke / (1 - (1 - DUNKEL_BELICHTUNG) * dunkel) : 0;

    // Sucher: Versteckte nur zeigen, solange ihr Ort frisch ist (der Server schickt nur nahe); Lichtkegel prüfen
    zeigt.length = 0;
    if (an && v.sucher === ich) {
      const jetztMs = performance.now();
      for (const f of ctx.figuren.values()) {
        if (!versteckt(v, f.id)) continue;
        const z = zuletzt.get(f.id);
        if (!z || (jetztMs - z.t) / 1000 > FRISCH_S || v.phase !== "suchen") f.holder.visible = false;
        else zeigt.push(f.id);
      }
      pruefUhr += dt;
      if (v.phase === "suchen" && lampeAn && pruefUhr >= PRUEF_S) {
        const schritt = pruefUhr;
        pruefUhr = 0;
        const lr = Math.atan2(lampe.target.position.x - lampe.position.x, lampe.target.position.z - lampe.position.z);
        const ln = Math.atan2(lampe.target.position.y - lampe.position.y, Math.hypot(lampe.target.position.x - lampe.position.x, lampe.target.position.z - lampe.position.z));
        for (const f of ctx.figuren.values()) {
          if (!versteckt(v, f.id) || !f.holder.visible) {
            treffer.delete(f.id);
            continue;
          }
          const fe = f.ebene || 0;
          let sieht = fe === ctx.meineEbene && erreichbar({ x: ctx.meinOrt.x, z: ctx.meinOrt.z, ebene: ctx.meineEbene }, { x: f.x, z: f.z });
          if (sieht) {
            const boden = f.holder.position.y - fuss;
            sieht = false;
            for (const hy of [0.75, 1.6]) {
              if (imKegel(lampe.position.x, lampe.position.y, lampe.position.z, lr, ln, f.x, boden + hy, f.z) < 0) continue;
              b.set(f.x, boden + hy, f.z);
              if (sichtFrei(lampe.position, b)) {
                sieht = true;
                break;
              }
            }
          }
          const t = Math.max(0, (treffer.get(f.id) || 0) + (sieht ? schritt : -schritt * 2));
          treffer.set(f.id, t);
          const alt = gemeldet.get(f.id);
          if (t >= VERSTECK.finden.ms / 1000 && (!alt || jetztMs - alt > 2000)) {
            gemeldet.set(f.id, jetztMs);
            ctx.onGefunden?.(f.id);
          }
        }
      }
    } else {
      treffer.clear();
      pruefUhr = 0;
    }

    // Ringe über Gefundenen (solange die Runde läuft)
    const gef = mit ? v.gefunden || [] : [];
    while (ringe.length < gef.length) {
      const r = new THREE.Mesh(ringGeo, ringM);
      r.rotation.x = Math.PI / 2;
      scene.add(r);
      ringe.push(r);
    }
    ringe.forEach((r, i) => {
      const f = i < gef.length ? ctx.figuren.get(gef[i]) : null;
      r.visible = !!f && f.holder.visible;
      if (!r.visible) return;
      r.position.set(f.x, f.holder.position.y - fuss + 3.0 + Math.sin(time * 2 + i) * 0.06, f.z);
      r.rotation.z = time * 1.4;
    });

    // Wellen der Pfiffe: wachsen und verblassen in 1,4 s
    for (let i = wellen.length - 1; i >= 0; i -= 1) {
      const w = wellen[i];
      w.t += dt;
      const p = w.t / 1.4;
      if (p >= 1) {
        scene.remove(w.mesh);
        w.mesh.material.dispose();
        wellen.splice(i, 1);
        continue;
      }
      w.mesh.scale.setScalar(0.4 + p * 3.2);
      w.mesh.material.opacity = 0.9 * (1 - p);
    }
  }

  /**
   * Jemand hat gepfiffen (pk:partyfx „pfiff“): eine Welle an seiner Stelle; → { laut, pan } für den Ton von dort
   * (weiter weg leiser, aber nie ganz still — gerade das verrät die Richtung; auf einer anderen Ebene gedämpft).
   */
  function pfiff(x, z, e = 0) {
    // (wer nicht mitspielt, sieht und hört keinen Pfiff — der Server schickt ihn auch nur den Mitspielenden)
    if (!dabei(v, ich)) return null;
    const m = frei(new THREE.MeshBasicMaterial({ color: "#ffd23f", transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false }));
    const mesh = new THREE.Mesh(welleGeo, m);
    mesh.position.set(x, ebeneHoch(e, z) + 1.6, z);
    mesh.rotation.x = Math.PI / 2;
    scene.add(mesh);
    wellen.push({ mesh, t: 0 });
    const dx = x - eigen.x;
    const dz = z - eigen.z;
    const d = Math.hypot(dx, dz);
    const seit = d > 0.01 ? (dx * -Math.cos(eigen.r) + dz * Math.sin(eigen.r)) / d : 0;
    const ebeneAnders = (e || 0) !== (eigen.e || 0);
    return { laut: Math.max(0.2, Math.min(1, 1.1 - d / 30)) * (ebeneAnders ? 0.4 : 1), pan: Math.max(-0.9, Math.min(0.9, seit)) };
  }

  /**
   * Shader vorab übersetzen (kurz nach dem Aufbau): Schilder, Lampenkopf, Kegel, Ring und Welle sind bis zur ersten
   * Runde unsichtbar — compileAsync nimmt nur Sichtbares mit, und beim Licht-aus stand das Bild sonst über 100 ms.
   * Die Materialien werden beim Aufruf gesammelt; danach ist gleich alles wieder unsichtbar.
   */
  function vorbereiten(renderer, camera) {
    if (!renderer?.compileAsync) return;
    const probe = new THREE.Group();
    const ring = new THREE.Mesh(ringGeo, ringM);
    const welleM = frei(new THREE.MeshBasicMaterial({ color: "#ffd23f", transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false }));
    const welle = new THREE.Mesh(welleGeo, welleM);
    probe.add(ring, welle);
    scene.add(probe);
    const waren = [...schilder, kegel, kopf].map((o) => [o, o.visible]);
    for (const [o] of waren) o.visible = true;
    // (Runde 70: dazu die beleuchtbaren Ersätze — einmal alle eintauschen, übersetzen lassen, gleich wieder zurück;
    // das Übersetzen wird beim Aufruf angestoßen, das Tauschen danach ändert nichts mehr daran)
    sammeln();
    const paare = [];
    for (const o of leuchten) {
      const m = o.material;
      if (Array.isArray(m) || !beleuchtbar(o, m)) continue;
      paare.push(o, m);
      o.material = ersatzFuer(m);
    }
    try {
      renderer.compileAsync(scene, camera)?.catch?.(() => {});
    } finally {
      for (let i = 0; i < paare.length; i += 2) paare[i].material = paare[i + 1];
      for (const [o, war] of waren) o.visible = war;
      scene.remove(probe);
    }
  }

  function dispose() {
    nachRender();
    for (const r of ringe) scene.remove(r);
    for (const w of wellen) {
      scene.remove(w.mesh);
      w.mesh.material.dispose();
    }
    scene.remove(lampe, lampe.target, kegel, kopf);
    root.remove(gruppe);
    for (const x of weg) x.dispose?.();
    for (const e of ersatzListe) e.dispose();
  }

  return {
    tafelZiel,
    vorbereiten,
    setze,
    ort,
    update,
    vorRender,
    nachRender,
    pfiff,
    dispose,
    /** Belichtung im Dunkeln (1 = normal) — saalSzene.js rechnet sie in renderer.toneMappingExposure ein. */
    get belichtung() {
      return 1 - (1 - DUNKEL_BELICHTUNG) * dunkel;
    },
    /** Sucher beim Verstecken: sieht nichts und steht fest. */
    blind: () => !!v && v.phase === "verstecken" && v.sucher === ich,
    /** Spielt id gerade mit (sucht oder versteckt)? Dann leuchtet an ihm nichts (Leuchtstäbe, Aura, Spuren …). */
    // (nur im Bild der Mitspielenden: alle anderen sehen Leuchtstäbe, Aura und Spuren wie immer)
    leise: (id) => dabei(v, ich) && (id === v.sucher || versteckt(v, id)),
    /**
     * Ist id gerade versteckt (Runde läuft, noch nicht gefunden)? Für alle gleich, auch wer nicht mitspielt — so sieht
     * jeder Browser einen Versteckten im Bällebad gleich tief (Runde 73: abtauchen geht dann nicht).
     */
    versteckt: (id) => versteckt(v, id),
    /** Prüfstand: Stand der Lampe und wie lange jemand schon im Kegel steht. */
    _info: () => ({ dunkel, dabei: dabei(v, ich), ringe: ringe.filter((r) => r.visible).length, kegel: kegel.visible, schilder: schilder.filter((s) => s.visible).length, lampe: lampe.intensity, lampePos: lampe.position.toArray().map((x) => Math.round(x * 100) / 100), treffer: Object.fromEntries(treffer), zeigt: [...zeigt], alter: Object.fromEntries([...zuletzt].map(([id, z]) => [id, Math.round((performance.now() - z.t) / 100) / 10])), lichter: lichter.length, leuchten: leuchten.length, low, ersatz: ersatzListe.length, getauscht: zuletztGetauscht, metalle: metalle.size }),
  };
}
