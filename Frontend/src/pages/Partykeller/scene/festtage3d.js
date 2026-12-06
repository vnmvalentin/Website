// scene/festtage3d.js — Festtagsdeko im Partykeller (Runde 69, seit 3.12.2026): den ganzen Dezember Weihnachten, den
// ganzen Oktober Halloween. Welches Fest, wo was steht und wie es dann schneit: ../festtage.js. Der Schnee selbst fällt
// in scene/wetter3d.js.
//
// Modelle aus zwei freien Bausätzen (CC0): Kenney „Holiday Kit 2.0“ (public/media/partykeller/festtage/weihnachten.glb)
// und KayKit „Halloween Bits“ (public/media/stream3d/halloween/halloween.glb, dieselbe Datei wie in den Stream-Szenen).
// Geladen wird erst, wenn ein Fest beginnt — außerhalb von Oktober und Dezember kostet die Deko nichts.
//
// Leistung: keine Lichter (ihre Zahl bestimmt die Shader im ganzen Saal). Was leuchtet, leuchtet selbst: Birnen als
// Punkte (additiv), Kürbisgesichter und Laternenglas über eine Leucht-Maske im Farbatlas, alle Modelle mit einem
// Grundschein aus ihrer eigenen Farbe (sonst sind sie nachts schwarz). Je Ort (Saal, Straße, Hof, Dach, Wiese, seit Runde 73
// auch die Karaoke-Kabinen im Untergeschoss: „keller“) sind alle
// Modelle samt Schnee auf den Dächern EINE Form (ein Zeichenaufruf), dazu je Ort höchstens: Girlande, Drähte, Birnen,
// Flammen, Spinnennetze, Fledermäuse, Nebel. Was man vom Standort aus nicht sehen kann, wird nicht gezeichnet (VERBORGEN,
// nach saalSzene sichtOrt) und nicht bewegt.
//
// Keine Flächen aufeinander (docs/ARBEITSWEISE-SPIELE.md): Schneedecken sind 4 cm breiter als ihr Deckel und 3 cm in ihn
// gesteckt, Schneehaufen und liegender Schnee stecken 2–3 cm im Boden, Socken und Kranz hängen frei vor ihrer Wand.

import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BRUECKE, DACH_HINDERNISSE, EMPORE, EMPORE2, KABINE, KABINEN, KELLER_HINDERNISSE, STEG, UG, VIP_PFAD } from "../ebenen.js";
import { BUDE, BUDEN, RAD_FAHRT, radZaunLinien } from "../festwiese.js";
import { RIESENRAD } from "../feld.js";
import { HALLOWEEN, MAST_HOCH, ORTE, SCHNEEDECKEN, WEIHNACHTEN, WIESE_MASTEN, dachRechtecke, festHindernisse, festtagBei, kellerRechtecke, ortBoden } from "../festtage.js";
import { BLOB } from "./saal.js";

const BAUSATZ = {
  weihnachten: { url: "/media/partykeller/festtage/weihnachten.glb", praefix: "WX_" },
  halloween: { url: "/media/stream3d/halloween/halloween.glb", praefix: "HW_" },
};
/** Modelle, deren Ursprung (nicht die Mitte ihrer Hülle) auf x/z steht: Pfosten mit Ausleger, tote Bäume mit Wurzeln. */
const URSPRUNG = new Set(["post_lantern", "post_skull", "tree_dead_medium", "tree_dead_large_decorated"]);
/** KayKit-Farbatlas: 8 × 4 Felder; es leuchten die Kürbisgesichter (1,0) und das Laternenglas (2,3); Dochte im Feld (7,1). */
const ATLAS = { spalten: 8, zeilen: 4 };
const LEUCHT_FELDER = [[1, 0, "#ffa63a"], [2, 3, "#ffd27a"]];
const DOCHT = { u0: 7 / 8, u1: 1, v0: 1 / 4, v1: 2 / 4 };
/**
 * Wo ein Ort ganz verdeckt ist (saalSzene sichtOrt): dann wird seine Deko nicht gezeichnet. Vom Saal sieht man die Wiese
 * hinter dem Haus nicht (Rückwand zu), von draußen den Saal nur durch offene Türen (strasseZu: alle zu).
 */
const VERBORGEN = {
  saal: new Set(["keller", "kabine", "casino", "anbau", "dach", "wiese", "wieseOst", "strasseZu"]),
  strasse: new Set(["keller", "kabine", "casino", "anbau"]),
  hof: new Set(["keller", "kabine", "casino", "anbau"]),
  // (Runde 82: aus dem Spaßraum verdeckt die Saalwand das Dach, auch durch die Hoffenster)
  dach: new Set(["keller", "kabine", "casino", "anbau", "spass"]),
  wiese: new Set(["keller", "kabine", "casino", "anbau", "saal"]),
  // die Karaoke-Kabinen sieht man nur aus dem Untergeschoss (im Aufzug bei geschlossener Tür: „kabine“ — nicht)
  keller: new Set(["saal", "draussen", "strasseZu", "dach", "wiese", "wieseOst", "casino", "anbau", "kabine", "geister", "spass"]),
};
const BUNT = ["#ff4a4a", "#ffd34d", "#4dff7a", "#4dc3ff", "#ffffff", "#ff7ad9"];
const WARM = ["#ffe2a8", "#fff1d0"];
const GRUSEL = ["#ff8a1f", "#a35cff"];

/** Leinwand → Textur (sRGB). */
function leinwand(b, h, malen) {
  const c = document.createElement("canvas");
  c.width = b;
  c.height = h;
  malen(c.getContext("2d"), b, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** Zufallszahlen mit Startwert (gleiche Netze bei jedem Laden). */
function zufall(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
/** Leuchtpunkt (weicher Kreis) für Birnen und Flammen. */
const punktBild = (innen) =>
  leinwand(32, 32, (x) => {
    const v = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    v.addColorStop(0, "rgba(255,255,255,1)");
    v.addColorStop(innen, "rgba(255,255,255,0.7)");
    v.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = v;
    x.fillRect(0, 0, 32, 32);
  });
/** Spinnennetze in einem Bild: links ein rundes Netz, rechts ein Viertelnetz aus der Ecke oben links. */
function netzBild() {
  return leinwand(1024, 512, (ctx) => {
    for (const voll of [true, false]) {
      const r = zufall(voll ? 11 : 12);
      const ox = voll ? 0 : 512;
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, 0, 512, 512);
      ctx.clip();
      ctx.strokeStyle = "rgba(235,238,255,0.9)";
      ctx.lineCap = "round";
      const cx = ox + (voll ? 256 : 4);
      const cy = voll ? 256 : 4;
      const R = voll ? 248 : 496;
      const n = voll ? 13 : 8;
      const a0 = voll ? 0 : 0.04;
      const a1 = voll ? Math.PI * 2 : Math.PI / 2 - 0.04;
      const speichen = [];
      for (let i = 0; i < n; i += 1) speichen.push(a0 + (a1 - a0) * (voll ? i / n : i / (n - 1)) + (r() - 0.5) * (voll ? 0.18 : 0.1));
      ctx.lineWidth = 2.4;
      for (const a of speichen) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * R * (0.92 + r() * 0.08), cy + Math.sin(a) * R * (0.92 + r() * 0.08));
        ctx.stroke();
      }
      ctx.lineWidth = 1.7;
      const schritt = voll ? 15 : 26;
      for (let rad = voll ? 18 : 40; rad < R * 0.95; rad += schritt * (0.85 + r() * 0.3)) {
        for (let i = 0; i < speichen.length - (voll ? 0 : 1); i += 1) {
          if (r() < 0.06) continue;
          const aA = speichen[i];
          const aB = speichen[(i + 1) % speichen.length] + (voll && i === speichen.length - 1 ? Math.PI * 2 : 0);
          const am = (aA + aB) / 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(aA) * rad, cy + Math.sin(aA) * rad);
          ctx.quadraticCurveTo(cx + Math.cos(am) * rad * 0.86, cy + Math.sin(am) * rad * 0.86, cx + Math.cos(aB) * rad, cy + Math.sin(aB) * rad);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  });
}
/** Tannengrün für die Girlanden: dunkles Grün mit hellen Nadelstrichen, kachelbar. */
function nadelBild() {
  const t = leinwand(128, 64, (x, b, h) => {
    x.fillStyle = "#16371f";
    x.fillRect(0, 0, b, h);
    const r = zufall(5);
    for (let i = 0; i < 420; i += 1) {
      const px = r() * b;
      const py = r() * h;
      const w = (r() - 0.5) * 1.6;
      x.strokeStyle = r() < 0.5 ? "#2f6b3a" : r() < 0.6 ? "#3f8a4a" : "#1f4f2a";
      x.lineWidth = 1.6;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + Math.cos(w) * 9, py + Math.sin(w) * 9);
      x.stroke();
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** Nebel: weiche Schwaden, kachelbar. */
function nebelBild() {
  return leinwand(256, 256, (x) => {
    const r = zufall(9);
    for (let i = 0; i < 46; i += 1) {
      const px = r() * 256;
      const py = r() * 256;
      const rad = 22 + r() * 48;
      for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) {
        const v = x.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, rad);
        v.addColorStop(0, "rgba(255,255,255,0.16)");
        v.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = v;
        x.fillRect(px + dx - rad, py + dy - rad, rad * 2, rad * 2);
      }
    }
  });
}

/** Material der Modelle: Farbatlas, Grundschein aus der eigenen Farbe (uGrund), optional eine Leucht-Maske. */
function kitMaterial(map, maske, grund) {
  const m = new THREE.MeshLambertMaterial({ map, emissive: maske ? "#ffffff" : "#000000", emissiveMap: maske || null, emissiveIntensity: maske ? 1.6 : 1 });
  const uGrund = { value: grund };
  m.onBeforeCompile = (s) => {
    s.uniforms.uGrund = uGrund;
    s.fragmentShader = `uniform float uGrund;\n${s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * uGrund;")}`;
  };
  m.customProgramCacheKey = () => "festtage-kit";
  return m;
}

/** Bausatz laden → { vorlagen: Map name → Form (Hülle berechnet, indiziert: position/normal/uv), map } */
async function ladeBausatz({ url, praefix }) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const vorlagen = new Map();
  let map = null;
  gltf.scene.updateMatrixWorld(true);
  const inv = new THREE.Matrix4();
  const rel = new THREE.Matrix4();
  for (const wurzel of gltf.scene.children) {
    if (!wurzel.name.startsWith(praefix)) continue;
    inv.copy(wurzel.matrixWorld).invert();
    const teile = [];
    wurzel.traverse((o) => {
      if (!o.isMesh) return;
      if (!map && o.material?.map) map = o.material.map;
      const g = o.geometry.clone();
      for (const n of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(n)) g.deleteAttribute(n);
      if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
      g.applyMatrix4(rel.multiplyMatrices(inv, o.matrixWorld));
      teile.push(g);
    });
    if (!teile.length) continue;
    const form = teile.length === 1 ? teile[0] : mergeGeometries(teile, false);
    if (teile.length > 1) for (const g of teile) g.dispose();
    if (!form) continue;
    form.computeBoundingBox();
    vorlagen.set(wurzel.name.slice(praefix.length), form);
  }
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    if (o.material !== null && o.material.map !== map) o.material.map?.dispose();
    o.material.dispose();
  });
  if (map) map.colorSpace = THREE.SRGBColorSpace;
  return { vorlagen, map };
}

/** Lage eines Stücks → Matrix (Hülle mittig auf x/z, Unterkante auf y; oder der Ursprung des Modells). */
function lageVon(vorlage, d, boden, name) {
  const bb = vorlage.boundingBox;
  const k = d.s ?? d.h / Math.max(1e-3, bb.max.y - bb.min.y);
  const m = new THREE.Matrix4().makeTranslation(d.x, d.y ?? boden, d.z);
  m.multiply(new THREE.Matrix4().makeRotationY(d.rot || 0));
  m.multiply(new THREE.Matrix4().makeScale(k, k, k));
  if (!URSPRUNG.has(name)) m.multiply(new THREE.Matrix4().makeTranslation(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2));
  return { m, k };
}

/** Durchhängender Bogen von a nach b (je [x, y, z]), durch = wie tief die Mitte hängt; n Teilstücke → Punkte. */
function bogen(a, b, durch, n) {
  const p = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    p.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - durch * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t));
  }
  return p;
}

/**
 * Geländer zum Saal hin (scene/oben3d.js gelaender: Pfosten alle gut 1,3 m, Handlauf 1,27 m über der Empore): Empore über
 * der Bar, Steg, Brücke über dem Eingang (mit der Lücke des gläsernen Pfads), zweite VIP-Fläche. Je Linie die Pfosten
 * und die Seite zum Saal (Versatz der Girlande). Das hintere Geländer der Empore (mit dem losen Stück) bleibt frei.
 */
function gelaenderLinien() {
  const G = 0.08;
  const linien = [
    { a: [EMPORE.x0 + G, EMPORE.z0 + G], b: [EMPORE.x0 + G, EMPORE.z1 - G], seite: [-1, 0] },
    { a: [STEG.x0 + G, STEG.z0], b: [STEG.x0 + G, BRUECKE.z0 + G], seite: [-1, 0] },
    { a: [STEG.x0 + G, BRUECKE.z0 + G], b: [VIP_PFAD.x1 - G, BRUECKE.z0 + G], seite: [0, -1] },
    { a: [VIP_PFAD.x0 + G, BRUECKE.z0 + G], b: [EMPORE2.x1 + G, BRUECKE.z0 + G], seite: [0, -1] },
    { a: [EMPORE2.x1 - G, BRUECKE.z0 + G], b: [EMPORE2.x1 - G, EMPORE2.z0 + G], seite: [1, 0] },
  ];
  return linien.map((l) => {
    const lang = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]);
    const n = Math.max(1, Math.round(lang / 1.3));
    const pfosten = Array.from({ length: n + 1 }, (_, i) => [l.a[0] + ((l.b[0] - l.a[0]) * i) / n, l.a[1] + ((l.b[1] - l.a[1]) * i) / n]);
    return { ...l, pfosten };
  });
}

/**
 * Baut die Deko und hält sie aktuell.
 * @param {{ scene: THREE.Scene, saal: object, renderer?: THREE.WebGLRenderer, camera?: THREE.Camera, low?: boolean }} o
 */
export function baueFesttage({ scene, saal, renderer = null, camera = null, low = false }) {
  const wurzel = new THREE.Group();
  wurzel.name = "festtage";
  scene.add(wurzel);
  const bausaetze = new Map(); // fest → Promise<{ vorlagen, map }>
  let zwang; // Prüfstand: undefined = nach dem Kalender
  let fest = null; // was gerade steht (oder gebaut wird)
  let gebaut = null; // { fest, orte, weg(), ... }
  let bereit = true;
  let lauf = 0; // Nummer des letzten Bauauftrags (ein älterer, der später fertig wird, wirft sein Ergebnis weg)
  let kalender = { fest: null, bis: -Infinity };
  const flammenTex = punktBild(0.55);
  const birnenZeit = { value: 0 }; // (gemeinsam für alle Birnen-Materialien)
  const birnenPx = { value: 540 };

  function festJetzt(ms) {
    if (zwang !== undefined) return zwang;
    // (der Kalender wechselt höchstens um Mitternacht — einmal je halbe Minute nachsehen reicht)
    if (ms >= kalender.bis || ms < kalender.bis - 60000) kalender = { fest: festtagBei(ms), bis: ms + 30000 };
    return kalender.fest;
  }

  function bausatz(f) {
    if (!bausaetze.has(f)) bausaetze.set(f, ladeBausatz(BAUSATZ[f]));
    return bausaetze.get(f);
  }

  /** Alles des aktuellen Fests entfernen (Formen, Materialien, Hindernisse). */
  function abbauen() {
    if (!gebaut) return;
    gebaut.weg();
    gebaut = null;
  }

  function wechsle(f) {
    fest = f;
    lauf += 1;
    const nr = lauf;
    abbauen();
    if (!f) {
      bereit = true;
      return;
    }
    bereit = false;
    bausatz(f)
      .then((kit) => {
        if (nr !== lauf) return;
        gebaut = baue(f, kit);
        if (renderer && camera) renderer.compileAsync?.(wurzel, camera, scene)?.catch?.(() => {});
        bereit = true;
      })
      .catch((e) => {
        if (nr !== lauf) return;
        console.warn("[festtage] Deko nicht geladen:", e?.message || e);
        bausaetze.delete(f);
        bereit = true;
      });
  }

  /** Baut alle Orte für ein Fest → { orte: { name: { g, ... } }, weg() } */
  function baue(f, kit) {
    const weih = f === "weihnachten";
    const liste = weih ? WEIHNACHTEN : HALLOWEEN;
    const formen = [];
    const mats = [];
    const tex = [];
    const merk = (x, arr) => {
      arr.push(x);
      return x;
    };
    // ── Materialien ──
    let maske = null;
    if (!weih) {
      maske = merk(
        leinwand(ATLAS.spalten * 8, ATLAS.zeilen * 8, (x) => {
          x.fillStyle = "#000";
          x.fillRect(0, 0, ATLAS.spalten * 8, ATLAS.zeilen * 8);
          for (const [c, r, farbe] of LEUCHT_FELDER) {
            x.fillStyle = farbe;
            x.fillRect(c * 8, r * 8, 8, 8);
          }
        }),
        tex,
      );
      maske.flipY = false;
      maske.magFilter = THREE.NearestFilter;
      maske.minFilter = THREE.NearestFilter;
      maske.generateMipmaps = false;
    }
    const kitM = merk(kitMaterial(kit.map, maske, weih ? 0.32 : 0.22), mats);
    const drahtM = merk(new THREE.LineBasicMaterial({ color: "#1c1b22" }), mats);
    // Birnen: Größe in Metern wie Punkte im Raum, aber höchstens 26 Pixel (wer direkt neben einem Baum steht, sähe sonst
    // handtellergroße Flecken) und ganz nah ausgeblendet; Funkeln (Weihnachten) oder Flackern (Halloween) rechnet die
    // Grafikkarte aus der Zeit und einer Phase je Birne
    const birnenM = (groesse) =>
      merk(
        new THREE.ShaderMaterial({
          uniforms: { uZeit: birnenZeit, uPx: birnenPx, uGroesse: { value: groesse }, uFlackern: { value: weih ? 0 : 1 } },
          vertexShader: `
            attribute vec3 color;
            attribute float phase;
            uniform float uZeit;
            uniform float uPx;
            uniform float uGroesse;
            uniform float uFlackern;
            varying vec3 vFarbe;
            void main() {
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              float d = max(-mv.z, 0.05);
              float funkeln = 0.62 + 0.38 * max(0.0, sin(uZeit * (1.1 + fract(phase) * 1.6) + phase));
              float flackern = 0.7 + 0.18 * sin(uZeit * 7.3 + phase) + 0.12 * sin(uZeit * 17.1 + phase * 2.0);
              vFarbe = color * mix(funkeln, flackern, uFlackern) * smoothstep(0.35, 1.2, d);
              gl_PointSize = min(uPx * projectionMatrix[1][1] * uGroesse / d, 26.0);
              gl_Position = projectionMatrix * mv;
            }`,
          fragmentShader: `
            varying vec3 vFarbe;
            void main() {
              float r = length(gl_PointCoord - 0.5) * 2.0;
              if (r > 1.0) discard;
              float a = 1.0 - r;
              gl_FragColor = vec4(vFarbe * (a * a * 0.75 + step(r, 0.3) * 0.5), 1.0);
              #include <colorspace_fragment>
            }`,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
        mats,
      );
    // Weißer Punkt im Kenney-Farbatlas (aus dem liegenden Schnee): Schneedecken und Fäden nutzen ihn — so gehören sie zur Form der Modelle
    let schneeUV = null;
    if (weih) {
      const s = kit.vorlagen.get("snow-flat")?.attributes.uv;
      schneeUV = s ? [s.getX(0), s.getY(0)] : [0.5, 0.5];
    }

    const orte = {};
    for (const ort of ORTE) {
      const g = new THREE.Group();
      g.name = `festtage-${ort}`;
      wurzel.add(g);
      orte[ort] = { g, birnen: null, flammen: [], schneeflocken: null, fledermaeuse: null, nebel: null, sichtbar: true };
    }

    // ── Modelle je Ort zu einer Form ──
    const dochtSpitzen = Object.fromEntries(ORTE.map((o) => [o, []]));
    const baumLichter = Object.fromEntries(ORTE.map((o) => [o, []]));
    const uv = new THREE.Vector2();
    const v = new THREE.Vector3();
    const stueckeVon = (ort) => {
      const s = (liste[ort] || []).slice();
      // Halloween: auf jedem Mast der Lichterketten ein Kürbis (Gesicht abwechselnd nach außen gedreht)
      if (!weih && ort === "wiese") WIESE_MASTEN.forEach((m, i) => s.push({ m: i % 3 === 1 ? "pumpkin_yellow_jackolantern" : "pumpkin_orange_jackolantern", x: m.x, z: m.z, h: 0.46, rot: i * 2.39, y: MAST_HOCH - 0.01, r: 0 }));
      return s;
    };
    for (const ort of ORTE) {
      const boden = ortBoden(ort);
      const teile = [];
      for (const d of stueckeVon(ort)) {
        const vorlage = kit.vorlagen.get(d.m);
        if (!vorlage) {
          console.warn("[festtage] Modell fehlt:", d.m);
          continue;
        }
        const { m, k } = lageVon(vorlage, d, boden, d.m);
        const g = vorlage.clone().applyMatrix4(m);
        teile.push(g);
        // Kerzen (Halloween): Dochtspitzen suchen — Ecken im Docht-Feld, nach Lage gebündelt
        if (!weih && /candle/.test(d.m)) {
          const pos = g.attributes.position;
          const tc = g.attributes.uv;
          const spitzen = [];
          for (let i = 0; i < pos.count; i += 1) {
            uv.fromBufferAttribute(tc, i);
            if (uv.x < DOCHT.u0 || uv.x > DOCHT.u1 || uv.y < DOCHT.v0 || uv.y > DOCHT.v1) continue;
            v.fromBufferAttribute(pos, i);
            const nah = spitzen.find((p) => Math.hypot(p.x - v.x, p.z - v.z) < (0.03 * k) / 0.3 + 0.01);
            if (!nah) spitzen.push(v.clone());
            else if (v.y > nah.y) nah.copy(v);
          }
          for (const p of spitzen) dochtSpitzen[ort].push({ p, k });
        }
        // Weihnachten: Lichterkette als Spirale um die geschmückten Tannen
        if (weih && d.m.startsWith("tree-decorated")) baumLichter[ort].push({ x: d.x, y: d.y ?? boden, z: d.z, h: d.h, R: 0.6 * k });
      }
      // Schnee auf Dächern und Deckeln (Weihnachten)
      if (weih) {
        for (const s of SCHNEEDECKEN.filter((x) => x.ort === ort)) {
          const decke = new RoundedBoxGeometry(s.b + 0.04, 0.12, s.t + 0.04, 2, 0.045);
          if (!decke.index) decke.setIndex([...Array(decke.attributes.position.count).keys()]); // (wie die Modelle: indiziert)
          decke.translate(s.x, s.oben - 0.03 + 0.06, s.z);
          const tc = decke.attributes.uv;
          for (let i = 0; i < tc.count; i += 1) tc.setXY(i, schneeUV[0], schneeUV[1]);
          teile.push(decke);
        }
      }
      if (!teile.length) continue;
      const form = mergeGeometries(teile, false);
      for (const t of teile) t.dispose();
      if (!form) continue;
      formen.push(form);
      const mesh = new THREE.Mesh(form, kitM);
      mesh.name = `festtage-modelle-${ort}`;
      orte[ort].g.add(mesh);
    }

    // ── Lichterketten, Girlanden, Drähte ──
    const birnenJe = {}; // ort → { pos: [], farbe: [], phase: [], groesse }
    const drahtJe = {}; // ort → [x,y,z, x,y,z, …]
    const girlandeJe = {}; // ort → [TubeGeometry]
    const birne = (ort, p, farbe, phase = Math.random() * 6.3) => {
      const b = (birnenJe[ort] ||= { pos: [], farbe: [], phase: [] });
      b.pos.push(p.x, p.y, p.z);
      const c = new THREE.Color(farbe);
      b.farbe.push(c.r, c.g, c.b);
      b.phase.push(phase);
    };
    const draht = (ort, punkte) => {
      const d = (drahtJe[ort] ||= []);
      for (let i = 0; i < punkte.length - 1; i += 1) d.push(punkte[i].x, punkte[i].y, punkte[i].z, punkte[i + 1].x, punkte[i + 1].y, punkte[i + 1].z);
    };
    /**
     * Kette entlang eines Bogens: Birnen alle `abstand` m (etwas unter dem Draht), Farben im Wechsel; mit Girlande ein
     * Tannenschlauch statt Draht. vor: [dx, dz] — die Birnen sitzen so weit zum Raum hin vor der Girlande (in den Kabinen:
     * dort sind sie kleiner als der Schlauch dick ist und steckten sonst unsichtbar darin).
     */
    const kette = (ort, punkte, farben, { abstand = 0.32, girlande = 0, tiefer = 0.06, vor = null } = {}) => {
      if (girlande) {
        const kurve = new THREE.CatmullRomCurve3(punkte);
        const tube = new THREE.TubeGeometry(kurve, Math.max(4, punkte.length * 2), girlande, 6, false);
        // (Textur längs der Girlande wiederholen: je Meter 2 Kacheln)
        const lang = kurve.getLength();
        const tc = tube.attributes.uv;
        for (let i = 0; i < tc.count; i += 1) tc.setX(i, tc.getX(i) * lang * 2);
        (girlandeJe[ort] ||= []).push(tube);
      } else draht(ort, punkte);
      let rest = 0;
      let nr = (birnenJe[ort]?.pos.length || 0) / 3;
      for (let i = 0; i < punkte.length - 1; i += 1) {
        const a = punkte[i];
        const b = punkte[i + 1];
        const l = a.distanceTo(b);
        let t = rest;
        while (t < l) {
          const p = a.clone().lerp(b, t / l);
          p.y -= girlande ? girlande * (vor ? 0.25 : 0.6) : tiefer;
          if (vor) {
            p.x += vor[0];
            p.z += vor[1];
          }
          birne(ort, p, farben[nr % farben.length]);
          nr += 1;
          t += abstand;
        }
        rest = t - l;
      }
    };

    // Saal: an den Geländern zum Saal hin (Weihnachten: Tannengirlande mit bunten Birnen; Halloween: orange und violett)
    for (const l of gelaenderLinien()) {
      const off = weih ? 0.12 : 0.07;
      for (let i = 0; i < l.pfosten.length - 1; i += 1) {
        const [ax, az] = l.pfosten[i];
        const [bx, bz] = l.pfosten[i + 1];
        const y = EMPORE.hoch + 1.2;
        const pkt = bogen([ax + l.seite[0] * off, y, az + l.seite[1] * off], [bx + l.seite[0] * off, y, bz + l.seite[1] * off], weih ? 0.26 : 0.18, 10);
        kette("saal", pkt, weih ? BUNT : GRUSEL, { abstand: weih ? 0.3 : 0.26, girlande: weih ? 0.065 : 0 });
      }
    }
    if (weih) {
      // unter der Kante der Tresenplatte (Platte bis x 15,825, Unterseite 1,25 m): warmweiße Birnen
      const BX = 15.79;
      kette("saal", [new THREE.Vector3(BX, 1.24, -7.55), new THREE.Vector3(BX, 1.24, 3.55)], WARM, { abstand: 0.26, tiefer: 0.03 });
      // Fäden der Schneeflocken an der Decke
    }
    // Straße: an der Fassade unter der Leuchtschrift (Bögen, über der Tür eine Lücke für den Kranz), oben an der Dachkante
    {
      const zK = 14.46;
      const yK = 3.72;
      const stuetzen = Array.from({ length: 9 }, (_, i) => -19.6 + ((19.6 - 0.55) * i) / 8);
      const rechts = stuetzen.map((x) => -x).reverse();
      for (const seite of [stuetzen, rechts]) {
        for (let i = 0; i < seite.length - 1; i += 1) {
          const pkt = bogen([seite[i], yK, zK], [seite[i + 1], yK, zK], 0.22, 10);
          kette("strasse", pkt, weih ? BUNT : GRUSEL, { abstand: 0.3, girlande: weih ? 0.06 : 0 });
        }
      }
      // Dachkante: gerade Kette, Weihnachten mit hängenden Eiszapfen-Strängen
      const yD = 9.5;
      const zD = 14.37;
      draht("strasse", [new THREE.Vector3(-20.2, yD, zD), new THREE.Vector3(20.2, yD, zD)]);
      const r = zufall(3);
      for (let x = -20.0; x <= 20.0; x += 0.42) {
        const n = weih ? 1 + Math.floor(r() * 4) : 1;
        if (weih && n > 1) draht("strasse", [new THREE.Vector3(x, yD, zD), new THREE.Vector3(x, yD - (n - 1) * 0.22 - 0.05, zD)]);
        for (let k = 0; k < n; k += 1) birne("strasse", new THREE.Vector3(x, yD - 0.05 - k * 0.22, zD + 0.02), weih ? WARM[k % 2] : GRUSEL[Math.round(x / 0.42) % 2 ? 1 : 0]);
      }
    }
    // Karaoke-Kabinen (Runde 73): an beiden Seitenwänden über den Sofas drei Bögen (Weihnachten Tannengirlande, Halloween
    // Draht), innen über der Tür ein Bogen. 13 cm vor der Wand und unter den Lichtleisten (2,70–2,75 m, 4 cm vor der
    // Wand); über der Tür bleibt die Unterkante über der Öffnung (2,4 m).
    {
      const y0 = UG.hoch;
      for (const k of KABINEN) {
        for (const [x, raum] of [[k.x0 + 0.13, 1], [k.x1 - 0.13, -1]]) {
          const za = k.z0 + 1.7;
          const zb = k.z1 - 0.3;
          for (let i = 0; i < 3; i += 1) {
            const a = za + ((zb - za) * i) / 3;
            const b = za + ((zb - za) * (i + 1)) / 3;
            kette("keller", bogen([x, y0 + 2.5, a], [x, y0 + 2.5, b], weih ? 0.22 : 0.16, 10), weih ? BUNT : GRUSEL, { abstand: weih ? 0.28 : 0.24, girlande: weih ? 0.06 : 0, vor: weih ? [raum * 0.075, 0] : null });
          }
        }
        const zt = k.z1 - 0.12;
        kette("keller", bogen([k.tuer - 1.0, y0 + 2.68, zt], [k.tuer + 1.0, y0 + 2.68, zt], 0.14, 10), weih ? BUNT : GRUSEL, { abstand: weih ? 0.28 : 0.24, girlande: weih ? 0.06 : 0, vor: weih ? [0, -0.075] : null });
      }
    }
    // Wiese (Halloween): orange und violette Birnen auf dem Absperrgitter ums Riesenrad
    if (!weih) {
      for (const { a, b } of radZaunLinien()) {
        kette("wiese", [new THREE.Vector3(a[0], 1.16, a[1]), new THREE.Vector3(b[0], 1.16, b[1])], GRUSEL, { abstand: 0.34, tiefer: 0 });
      }
    }
    // Spirale um die geschmückten Tannen (Weihnachten)
    for (const ort of ORTE) {
      for (const t of baumLichter[ort]) {
        const y0 = t.y + 0.14 * t.h;
        const y1 = t.y + 0.93 * t.h;
        const runden = Math.max(3, Math.round(t.h * 0.9));
        const zahl = Math.round(t.h * 16);
        for (let i = 0; i < zahl; i += 1) {
          const s = i / (zahl - 1);
          const y = y0 + (y1 - y0) * s;
          const r = t.R * (1 - s) * 1.04 + 0.05;
          const w = s * runden * Math.PI * 2;
          birne(ort, new THREE.Vector3(t.x + Math.cos(w) * r, y, t.z + Math.sin(w) * r), i % 3 ? WARM[i % 2] : BUNT[i % BUNT.length]);
        }
      }
    }

    // ── Schneeflocken unter der Saaldecke (Weihnachten): langsam drehend, an Fäden ──
    if (weih) {
      const flocke = kit.vorlagen.get("snowflake-b");
      if (flocke) {
        // (über dem vorderen Saal neben der VIP-Tanzfläche, über der Empore und der zweiten VIP-Fläche — nie über
        // Tanzfläche, Käfigen und Dachluke: die fahren bei „Dach auf“ nach oben)
        const plaetze = [[-6.2, 7.5, 6.0], [-8.6, 7.0, 9.4], [-11.2, 7.7, 5.2], [-5.4, 8.2, 10.0], [6.2, 7.4, 6.2], [8.8, 7.0, 9.2], [11.0, 7.8, 5.4], [5.4, 8.2, 10.1], [16.6, 7.8, -5.0], [16.6, 8.0, -1.0], [17.0, 7.6, 2.4], [-17.6, 7.8, -9.0], [-17.6, 8.0, -3.0], [-17.4, 7.6, 3.0], [-17.6, 7.9, 8.6]];
        const bb = flocke.boundingBox;
        const form = flocke.clone().translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2);
        formen.push(form);
        const groesse = 1.0 / Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y);
        // (je Flocke zwei Scheiben über Kreuz: eine allein sähe man beim Drehen auch von der Kante — als blauen Strich)
        const im = new THREE.InstancedMesh(form, kitM, plaetze.length * 2);
        im.name = "festtage-schneeflocken";
        const r = zufall(21);
        const daten = plaetze.map(([x, y, z]) => ({ x, y, z, k: groesse * (0.8 + r() * 0.45), w: r() * 6.3, tempo: (0.25 + r() * 0.3) * (r() < 0.5 ? -1 : 1) }));
        for (const d of daten) draht("saal", [new THREE.Vector3(d.x, 9.45, d.z), new THREE.Vector3(d.x, d.y + 0.52 * d.k * (bb.max.y - bb.min.y), d.z)]);
        im.frustumCulled = false;
        orte.saal.g.add(im);
        orte.saal.schneeflocken = { im, daten };
      }
    }

    // ── Halloween: Spinnennetze, Fledermäuse, Nebel ──
    if (!weih) {
      const netzTex = merk(netzBild(), tex);
      const netzM = merk(new THREE.MeshBasicMaterial({ map: netzTex, color: "#c9cede", transparent: true, depthWrite: false, side: THREE.DoubleSide }), mats);
      const netze = { saal: [], strasse: [], wiese: [], keller: [] };
      /** Viertelnetz: Ecke P, Richtungen U (an der einen Kante entlang) und V (an der anderen), Größe s. */
      const viertel = (ort, P, U, V, s) => netze[ort].push({ P: new THREE.Vector3(...P), U: new THREE.Vector3(...U).multiplyScalar(s), V: new THREE.Vector3(...V).multiplyScalar(s), voll: false });
      /** Rundes Netz: Mitte C, Ebene aus U und V, Größe s. */
      const rund = (ort, C, U, V, s) => {
        const u = new THREE.Vector3(...U).multiplyScalar(s);
        const w = new THREE.Vector3(...V).multiplyScalar(s);
        netze[ort].push({ P: new THREE.Vector3(...C).addScaledVector(u, -0.5).addScaledVector(w, -0.5), U: u, V: w, voll: true });
      };
      // Saal: oben in den vier Ecken, in einigen Feldern der Geländer
      viertel("saal", [19.75, 9.35, -13.75], [-1, 0, 0], [0, -1, 0], 3.0);
      viertel("saal", [-19.75, 9.35, -13.75], [1, 0, 0], [0, -1, 0], 3.0);
      viertel("saal", [19.75, 9.35, 13.75], [-1, 0, 0], [0, -1, 0], 2.6);
      viertel("saal", [-19.75, 9.35, 13.75], [1, 0, 0], [0, -1, 0], 2.6);
      for (const [x, s] of [[10.1, 0.8], [5.0, 0.7], [-4.8, 0.75], [-11.2, 0.8]]) rund("saal", [x, EMPORE.hoch + 0.62, BRUECKE.z0 + 0.08 - 0.07], [1, 0, 0], [0, 1, 0], s);
      for (const [z, s] of [[-4.6, 0.75], [1.8, 0.7]]) rund("saal", [EMPORE.x0 + 0.08 - 0.07, EMPORE.hoch + 0.62, z], [0, 0, 1], [0, 1, 0], s);
      // Straße: in den oberen Ecken der Eingangstür (vor der Fassade)
      viertel("strasse", [-1.3, 3.0, 14.34], [1, 0, 0], [0, -1, 0], 0.75);
      viertel("strasse", [1.3, 3.0, 14.34], [-1, 0, 0], [0, -1, 0], 0.75);
      // Wiese: in den oberen Ecken der Budenöffnungen (unter der Blende, 3 cm vor der Vorderkante)
      for (const b of BUDEN) {
        const vorn = b.x - BUDE.tief / 2 - 0.03;
        const yB = BUDE.hoch - 0.62;
        viertel("wiese", [vorn, yB, b.z - BUDE.breit / 2 + 0.1], [0, 0, 1], [0, -1, 0], 0.7);
        viertel("wiese", [vorn, yB, b.z + BUDE.breit / 2 - 0.1], [0, 0, -1], [0, -1, 0], 0.7);
      }
      for (const [x, s] of [[35.0, 0.6], [49.5, 0.55]]) rund("wiese", [x, 0.66, RAD_FAHRT.tor.z - 0.6 + 0.06], [1, 0, 0], [0, 1, 0], s);
      // Karaoke-Kabinen: oben in beiden hinteren Ecken, 12 cm vor der Rückwand (vor ihrer Lichtleiste und dem Rahmen des
      // Bildschirms, nicht in der Ebene, in der die Leisten der Seitenwände enden); 0,65 m — der Bildschirm beginnt 0,67 m
      // neben der Seitenwand
      for (const k of KABINEN) {
        const y = UG.hoch + KABINE.hoch - 0.02;
        viertel("keller", [k.x0 + 0.01, y, k.z0 + 0.12], [1, 0, 0], [0, -1, 0], 0.65);
        viertel("keller", [k.x1 - 0.01, y, k.z0 + 0.12], [-1, 0, 0], [0, -1, 0], 0.65);
      }
      for (const ort of Object.keys(netze)) {
        if (!netze[ort].length) continue;
        const pos = [];
        const tc = [];
        const idx = [];
        for (const n of netze[ort]) {
          const u0 = n.voll ? 0 : 0.5;
          const ecken = [n.P, n.P.clone().add(n.U), n.P.clone().add(n.V), n.P.clone().add(n.U).add(n.V)];
          const b = pos.length / 3;
          for (const e of ecken) pos.push(e.x, e.y, e.z);
          // (Viertelnetz: die Ecke P ist die Ecke oben links im Bild; rundes Netz: Mitte des linken Bildteils)
          tc.push(u0, 1, u0 + 0.5, 1, u0, 0, u0 + 0.5, 0);
          idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(tc, 2));
        geo.setIndex(idx);
        formen.push(geo);
        const mesh = new THREE.Mesh(geo, netzM);
        mesh.name = `festtage-netze-${ort}`;
        mesh.renderOrder = 2;
        orte[ort].g.add(mesh);
      }

      // Fledermäuse: Rumpf, Kopf, Ohren, zwei Flügel als EINE Form; die Flügel schlagen im Shader (Attribut fluegel = Seite)
      const teileF = [];
      const mitSeite = (g, seite) => {
        if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
        for (const n of Object.keys(g.attributes)) if (n !== "position") g.deleteAttribute(n);
        g.setAttribute("fluegel", new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(seite), 1));
        teileF.push(g);
      };
      mitSeite(new THREE.SphereGeometry(0.06, 8, 6).scale(0.8, 0.7, 1.5), 0);
      mitSeite(new THREE.SphereGeometry(0.04, 6, 5).translate(0, 0, 0.09), 0);
      for (const x of [-0.022, 0.022]) mitSeite(new THREE.ConeGeometry(0.014, 0.05, 4).translate(x, 0.04, 0.1), 0);
      const umriss = new THREE.Shape();
      umriss.moveTo(0, 0.05);
      umriss.quadraticCurveTo(0.2, 0.13, 0.46, 0.06);
      umriss.quadraticCurveTo(0.4, -0.02, 0.37, -0.1);
      umriss.quadraticCurveTo(0.31, -0.03, 0.24, -0.09);
      umriss.quadraticCurveTo(0.17, -0.02, 0.1, -0.08);
      umriss.quadraticCurveTo(0.06, -0.02, 0, -0.06);
      umriss.lineTo(0, 0.05);
      for (const seite of [-1, 1]) mitSeite(new THREE.ShapeGeometry(umriss, 5).rotateX(Math.PI / 2).scale(seite, 1, 1).translate(seite * 0.035, 0, 0), seite);
      const fledForm = mergeGeometries(teileF, false);
      for (const t of teileF) t.dispose();
      formen.push(fledForm);
      const uZeit = { value: 0 };
      const fledM = merk(new THREE.MeshBasicMaterial({ color: "#2c1d38", side: THREE.DoubleSide }), mats);
      fledM.onBeforeCompile = (s) => {
        s.uniforms.uZeit = uZeit;
        s.vertexShader = `attribute float fluegel;\nattribute float schlag;\nuniform float uZeit;\n${s.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          if (fluegel != 0.0) {
            float w = fluegel * (0.15 + 0.85 * sin(uZeit * 12.0 + schlag));
            vec2 q = vec2(transformed.x - fluegel * 0.035, transformed.y);
            float c = cos(w), sn = sin(w);
            transformed.x = fluegel * 0.035 + q.x * c - q.y * sn;
            transformed.y = q.x * sn + q.y * c;
          }`,
        )}`;
      };
      fledM.customProgramCacheKey = () => "festtage-fledermaus";
      /** Schwärme je Ort: Mitte, Halbachsen, Höhe ± Schwanken, Zahl, Größe. */
      const SCHWAERME = {
        saal: [{ c: [0, 7.6, 1.0], rx: 9.5, rz: 6.5, hy: 0.6, n: low ? 6 : 12, k: 1.6 }],
        strasse: [{ c: [0, 7.6, 17.2], rx: 12, rz: 2.0, hy: 1.0, n: low ? 4 : 7, k: 1.8 }],
        wiese: [
          { c: [RIESENRAD.x, RIESENRAD.mitte + 8, RIESENRAD.z], rx: 15, rz: 8, hy: 3, n: low ? 5 : 10, k: 2.6 },
          { c: [24, 5.2, -51.5], rx: 6.5, rz: 3.2, hy: 0.9, n: low ? 3 : 6, k: 1.7 },
        ],
      };
      const r = zufall(31);
      for (const ort of Object.keys(SCHWAERME)) {
        const daten = [];
        for (const s of SCHWAERME[ort]) {
          for (let i = 0; i < s.n; i += 1) {
            daten.push({ c: s.c, rx: s.rx * (0.75 + r() * 0.35), rz: s.rz * (0.75 + r() * 0.35), hy: s.hy, k: s.k * (0.85 + r() * 0.35), tempo: (0.3 + r() * 0.25) * (i % 3 === 0 ? -1 : 1), ph: r() * 6.3, dy: (r() - 0.5) * s.hy });
          }
        }
        // (je Fledermaus ein eigener Flügeltakt: das Attribut gehört an die Form — jeder Schwarm bekommt eine eigene Kopie)
        const formS = fledForm.clone();
        formS.setAttribute("schlag", new THREE.InstancedBufferAttribute(new Float32Array(daten.map(() => r() * 6.3)), 1));
        formen.push(formS);
        const im = new THREE.InstancedMesh(formS, fledM, daten.length);
        im.name = `festtage-fledermaeuse-${ort}`;
        im.frustumCulled = false;
        orte[ort].g.add(im);
        orte[ort].fledermaeuse = { im, daten, uZeit };
      }

      // Bodennebel über dem Friedhof: drei Schichten übereinander, jede zieht anders (ein Zeichenaufruf)
      if (!low) {
        const nebelTex = merk(nebelBild(), tex);
        nebelTex.wrapS = THREE.RepeatWrapping;
        nebelTex.wrapT = THREE.RepeatWrapping;
        const NB = { x0: 25.95, x1: 32.3, z0: -58.4, z1: -50.0 }; // (Runde 73: nur über dem Friedhof rechts neben der Geisterbahn)
        const pos = [];
        const tc = [];
        const lage = [];
        const idx = [];
        [0.12, 0.38, 0.7].forEach((y, s) => {
          const b = pos.length / 3;
          for (const [x, z, u, w] of [[NB.x0, NB.z0, 0, 0], [NB.x1, NB.z0, 1, 0], [NB.x0, NB.z1, 0, 1], [NB.x1, NB.z1, 1, 1]]) {
            pos.push(x, y, z);
            tc.push(u, w);
            lage.push(s);
          }
          idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
        });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(tc, 2));
        geo.setAttribute("lage", new THREE.Float32BufferAttribute(lage, 1));
        geo.setIndex(idx);
        formen.push(geo);
        const nebelM = merk(
          new THREE.ShaderMaterial({
            uniforms: { uZeit: { value: 0 }, uBild: { value: nebelTex } },
            vertexShader: `
              attribute float lage;
              varying vec2 vUv;
              varying vec2 vRand;
              varying float vLage;
              uniform float uZeit;
              void main() {
                vRand = uv;
                vLage = lage;
                vUv = uv * vec2(2.2, 1.6) + vec2(uZeit * (0.012 + 0.008 * lage), uZeit * (0.004 - 0.005 * lage)) + lage * 0.37;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }`,
            fragmentShader: `
              uniform sampler2D uBild;
              varying vec2 vUv;
              varying vec2 vRand;
              varying float vLage;
              void main() {
                float a = texture2D(uBild, vUv).r;
                vec2 d = abs(vRand - 0.5) * 2.0;
                float rand = (1.0 - smoothstep(0.55, 1.0, d.x)) * (1.0 - smoothstep(0.5, 1.0, d.y));
                gl_FragColor = vec4(vec3(0.62, 0.66, 0.78), a * rand * (0.75 - 0.18 * vLage));
              }`,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
          mats,
        );
        const nebel = new THREE.Mesh(geo, nebelM);
        nebel.name = "festtage-nebel";
        nebel.renderOrder = 3;
        orte.wiese.g.add(nebel);
        orte.wiese.nebel = nebelM;
      }
    }

    // ── Drähte, Girlanden, Birnen und Flammen je Ort ──
    const nadelTex = weih ? merk(nadelBild(), tex) : null;
    const girlandeM = weih ? merk(new THREE.MeshLambertMaterial({ map: nadelTex, emissive: "#0d2a14", emissiveIntensity: 1 }), mats) : null;
    for (const ort of ORTE) {
      if (drahtJe[ort]?.length) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(drahtJe[ort], 3));
        formen.push(geo);
        const l = new THREE.LineSegments(geo, drahtM);
        l.name = `festtage-draehte-${ort}`;
        orte[ort].g.add(l);
      }
      if (girlandeJe[ort]?.length) {
        const geo = mergeGeometries(girlandeJe[ort], false);
        for (const t of girlandeJe[ort]) t.dispose();
        if (geo) {
          formen.push(geo);
          const mesh = new THREE.Mesh(geo, girlandeM);
          mesh.name = `festtage-girlande-${ort}`;
          orte[ort].g.add(mesh);
        }
      }
      const b = birnenJe[ort];
      if (b?.pos.length) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(b.pos, 3));
        geo.setAttribute("color", new THREE.Float32BufferAttribute(b.farbe, 3));
        geo.setAttribute("phase", new THREE.Float32BufferAttribute(b.phase, 1));
        formen.push(geo);
        // (in den Kabinen kleiner: dort steht man keine drei Meter von den Birnen weg)
        const p = new THREE.Points(geo, birnenM(ort === "strasse" || ort === "wiese" ? 0.13 : ort === "keller" ? 0.1 : 0.11));
        p.name = `festtage-birnen-${ort}`;
        orte[ort].g.add(p);
      }
      if (dochtSpitzen[ort].length) {
        const pos = [];
        for (const { p, k } of dochtSpitzen[ort]) pos.push(p.x, p.y + Math.max(0.05, 0.16 * k) * 0.35, p.z);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        formen.push(geo);
        const m = merk(new THREE.PointsMaterial({ size: 0.13, sizeAttenuation: true, map: flammenTex, color: "#ffb347", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), mats);
        const p = new THREE.Points(geo, m);
        p.name = `festtage-flammen-${ort}`;
        orte[ort].g.add(p);
        orte[ort].flammen.push(m);
      }
    }

    // ── Hindernisse: Saal, Straße, Hof, Wiese (eine Ebene, saal.hindernisse — mit Blob-Radius), Dach (DACH_HINDERNISSE) ──
    const hind = saal?.hindernisse;
    const meineKreise = [];
    if (hind?.kreise) {
      for (const ort of ["saal", "strasse", "hof", "wiese"]) {
        for (const k of festHindernisse(f, ort)) {
          const o = { x: k.x, z: k.z, r: k.r + BLOB, fest: true };
          hind.kreise.push(o);
          meineKreise.push(o);
        }
      }
    }
    const meineRechtecke = dachRechtecke(f);
    DACH_HINDERNISSE.push(...meineRechtecke);
    // Karaoke-Kabinen: die geschmückte Ecke hinten links (Rechtecke mit Rand für die Figur, ../festtage.js kellerRechtecke)
    const meineKeller = kellerRechtecke(f);
    KELLER_HINDERNISSE.push(...meineKeller);

    return {
      fest: f,
      orte,
      kitM,
      weg() {
        for (const o of meineKreise) {
          const i = hind.kreise.indexOf(o);
          if (i >= 0) hind.kreise.splice(i, 1);
        }
        for (const r of meineRechtecke) {
          const i = DACH_HINDERNISSE.indexOf(r);
          if (i >= 0) DACH_HINDERNISSE.splice(i, 1);
        }
        for (const r of meineKeller) {
          const i = KELLER_HINDERNISSE.indexOf(r);
          if (i >= 0) KELLER_HINDERNISSE.splice(i, 1);
        }
        for (const ort of ORTE) orte[ort].g.removeFromParent();
        for (const g of formen) g.dispose();
        for (const m of mats) m.dispose();
        for (const t of tex) t.dispose();
      },
    };
  }

  const dummy = new THREE.Object3D();
  const vor = new THREE.Vector3();
  return {
    /** Welches Fest gerade gilt (für das Wetter: im Dezember Schnee) — auch während die Deko noch lädt. */
    get festtag() {
      return fest;
    },
    /**
     * Jedes Bild. ms: Serverzeit (Date.now() + partyVersatz), sicht: saalSzene sichtOrt() dieses Bilds.
     */
    update(dt, time, { ms, sicht = null } = {}) {
      const f = festJetzt(ms);
      if (f !== fest) wechsle(f);
      if (!gebaut) return;
      const weih = gebaut.fest === "weihnachten";
      birnenZeit.value = time % 600;
      if (renderer) birnenPx.value = renderer.domElement.height / 2;
      for (const ort of ORTE) {
        const o = gebaut.orte[ort];
        o.sichtbar = !(sicht && VERBORGEN[ort].has(sicht));
        o.g.visible = o.sichtbar;
        if (!o.sichtbar) continue;
        for (const m of o.flammen) {
          m.size = 0.13 * (0.85 + 0.1 * Math.sin(time * 17) + 0.06 * Math.sin(time * 41));
          m.opacity = 0.8 + 0.2 * Math.sin(time * 13);
        }
        if (o.schneeflocken) {
          const { im, daten } = o.schneeflocken;
          for (let i = 0; i < daten.length; i += 1) {
            const d = daten[i];
            dummy.scale.setScalar(d.k);
            for (const k of [0, 1]) {
              // (die zweite Scheibe 1,2 cm tiefer: sonst lägen die waagrechten Kanten beider Scheiben in einer Ebene)
              dummy.position.set(d.x, d.y + 0.05 * Math.sin(time * 0.7 + d.w) - k * 0.012, d.z);
              dummy.rotation.set(0, d.w + time * d.tempo + k * Math.PI / 2, 0);
              dummy.updateMatrix();
              im.setMatrixAt(i * 2 + k, dummy.matrix);
            }
          }
          im.instanceMatrix.needsUpdate = true;
        }
        if (o.fledermaeuse) {
          const { im, daten, uZeit } = o.fledermaeuse;
          uZeit.value = time % 600;
          for (let i = 0; i < daten.length; i += 1) {
            const d = daten[i];
            const w = d.ph + time * d.tempo;
            const x = d.c[0] + Math.cos(w) * d.rx;
            const z = d.c[2] + Math.sin(w) * d.rz;
            const y = d.c[1] + d.dy + 0.5 * d.hy * Math.sin(w * 2 + d.ph) + 0.12 * Math.sin(time * 3 + d.ph);
            // Blickrichtung: dorthin, wohin es gerade fliegt (Ableitung der Ellipse)
            vor.set(-Math.sin(w) * d.rx * d.tempo, 0, Math.cos(w) * d.rz * d.tempo);
            dummy.position.set(x, y, z);
            dummy.rotation.set(0, Math.atan2(vor.x, vor.z), -0.35 * Math.sign(d.tempo));
            dummy.scale.setScalar(d.k);
            dummy.updateMatrix();
            im.setMatrixAt(i, dummy.matrix);
          }
          im.instanceMatrix.needsUpdate = true;
        }
        if (o.nebel) o.nebel.uniforms.uZeit.value = time % 1000;
      }
      // Kürbisse und Laternen flackern wie Kerzen
      if (!weih) gebaut.kitM.emissiveIntensity = 1.5 * (0.82 + 0.1 * Math.sin(time * 9.3) + 0.08 * Math.sin(time * 23.7 + 1.3));
    },
    /** Prüfstand: Fest erzwingen ("weihnachten" | "halloween" | null = keins); undefined = wieder nach dem Kalender. */
    zwinge(f) {
      zwang = f === undefined ? undefined : f === "weihnachten" || f === "halloween" ? f : null;
      kalender = { fest: null, bis: -Infinity };
      // (gleich umbauen: sonst meldete stand() bis zum nächsten Bild noch „bereit“ für das alte Fest)
      if (zwang !== undefined && zwang !== fest) wechsle(zwang);
      return zwang;
    },
    /** Prüfstand: { festtag, bereit (fertig geladen und gebaut), erzwungen } */
    stand() {
      return { festtag: fest, bereit, erzwungen: zwang !== undefined, orte: gebaut ? ORTE.filter((o) => gebaut.orte[o].g.children.length) : [] };
    },
    dispose() {
      lauf += 1;
      abbauen();
      wurzel.removeFromParent();
      flammenTex.dispose();
      for (const p of bausaetze.values()) {
        p.then((kit) => {
          for (const g of kit.vorlagen.values()) g.dispose();
          kit.map?.dispose();
        }).catch(() => {});
      }
      bausaetze.clear();
    },
  };
}
