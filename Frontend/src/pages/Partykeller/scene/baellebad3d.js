// scene/baellebad3d.js — das Bällebad im Hof (Runde 69, 3.12.2026; Maße und Regeln: ../baellebad.js).
//
// Gebaut aus vier Formen: der Kissenrand (alle Kissen in einer Form, Farben an den Eckpunkten), die Ball-Oberfläche
// (eine Fläche mit gemalten Bällen — sie verdeckt, was von den Figuren unter den Bällen steckt, wie das Wasser des
// Pools) und die Bälle selbst als EIN InstancedMesh: die liegenden obenauf und dahinter ein paar Dutzend, die fliegen
// (Spritzer beim Hineinspringen, Bälle auf dem Kopf nach dem Abtauchen, Bälle, die neben dem Bad liegen bleiben).
// Keine Lichter (feste Zahl); die Farben leuchten leicht selbst, damit sie im dunklen Hof satt bleiben — wie die
// Hüpfburg nebenan.
//
// Die Bälle bewegen sich nur, wenn jemand im Bad ist oder noch etwas fliegt; danach liegen sie still und werden nicht
// mehr angefasst (update kehrt sofort zurück).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BAELLEBAD, aufBadRand, ballAusweichen, imBaellebad } from "../baellebad.js";
import { HOF, POOL } from "../aussen.js";

/** Farben der Bälle (wie in echten Bällebädern: rot, gelb, blau, grün, dazu orange und pink). */
const BALL_FARBEN = ["#e8392f", "#ffc61a", "#2f74e8", "#34b84e", "#ff8a1f", "#ec4fa6"];
/** Farben der Kissen am Rand, reihum. */
const KISSEN_FARBEN = ["#d93a3a", "#2f6fd6", "#f2c230", "#34a852"];
/** So viele Bälle fliegen höchstens zugleich (Spritzer, Kopf, liegen daneben). */
const FLUG = 54;
const G = 9.81;

/**
 * Eigenleuchten in der Farbe des Balls bzw. Kissens: three.js kennt fürs Leuchten nur eine Farbe je Material, hier stehen
 * die Farben aber je Ball bzw. an den Eckpunkten — also wird das Leuchten mit der Farbe an der Stelle malgenommen. (Mit
 * weißem Leuchten allein wurden alle Farben blass und grau.)
 */
function leuchtetEigen(m) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n#ifdef USE_COLOR\n\ttotalEmissiveRadiance *= vColor.rgb;\n#endif");
  };
  m.customProgramCacheKey = () => "baellebad-eigenleuchten";
  return m;
}

/**
 * @param {{ g: THREE.Group, low?: boolean }} o
 * → { gruppe, update(dt, time, leute, kamera), spritz(x, z, staerke), kopfBaelle(id), dispose }
 *   leute: [{ id, x, z, r, laeuft, kopf }] — wer gerade im Bad steckt (r: Platz an der Oberfläche, ../baellebad.js
 *   badPlatz; kopf: Höhe des Scheitels)
 */
export function baueBaellebad({ g: raum, low = false }) {
  const B = BAELLEBAD;
  const g = new THREE.Group();
  g.name = "baellebad";
  raum.add(g);
  const weg = [];
  const breit = B.x1 - B.x0;
  const tief = B.z1 - B.z0;
  const mx = (B.x0 + B.x1) / 2;
  const mz = (B.z0 + B.z1) / 2;

  // ── Kissenrand: vier Seiten aus gepolsterten Kissen (abgerundet), reihum bunt. Die langen Seiten (entlang x) gehen
  // über die Ecken, die kurzen sitzen dazwischen; zwischen zwei Kissen bleibt ein Spalt von 1,2 cm (keine Flächen
  // aufeinander), über dem Hofboden 4 mm Luft (dessen Oberkante liegt bei 0). ──
  const SPALT = 0.012;
  const kissen = [];
  const farbe = new THREE.Color();
  let nr = 0;
  const kissenStueck = (lang, cx, cz, quer) => {
    const geo = new RoundedBoxGeometry(quer ? B.rand : lang, B.randHoch, quer ? lang : B.rand, 2, 0.085);
    geo.translate(cx, 0.004 + B.randHoch / 2, cz);
    farbe.set(KISSEN_FARBEN[nr % KISSEN_FARBEN.length]);
    nr += 1;
    const n = geo.attributes.position.count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) c.set([farbe.r, farbe.g, farbe.b], i * 3);
    geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    kissen.push(geo);
  };
  const reihe = (von, bis, fest, quer) => {
    const stuecke = Math.max(1, Math.round((bis - von) / 1.25));
    const l = (bis - von) / stuecke;
    for (let i = 0; i < stuecke; i += 1) {
      const mitte = von + (i + 0.5) * l;
      if (quer) kissenStueck(l - SPALT, fest, mitte, true);
      else kissenStueck(l - SPALT, mitte, fest, false);
    }
  };
  reihe(B.x0 - B.rand, B.x1 + B.rand, B.z0 - B.rand / 2, false); // hinten (zum Pool)
  reihe(B.x0 - B.rand, B.x1 + B.rand, B.z1 + B.rand / 2, false); // vorn (zur Mauer an der Fahrbahn)
  reihe(B.z0 + SPALT / 2, B.z1 - SPALT / 2, B.x0 - B.rand / 2, true); // links
  reihe(B.z0 + SPALT / 2, B.z1 - SPALT / 2, B.x1 + B.rand / 2, true); // rechts (zum Gehweg)
  const randGeo = mergeGeometries(kissen, false);
  for (const k of kissen) k.dispose();
  const randMat = leuchtetEigen(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, emissive: "#ffffff", emissiveIntensity: 0.32 }));
  const rand = new THREE.Mesh(randGeo, randMat);
  g.add(rand);
  weg.push(randGeo, randMat);

  // ── Oberfläche: dicht gemalte Bälle mit Glanzpunkt auf dunklem Grund (die Lücken zwischen den Bällen). Die Kachel
  // wiederholt sich nahtlos (Bälle über den Rand werden auf der Gegenseite noch einmal gemalt). ──
  const KACHEL_M = 1.3; // so viele Meter misst eine Kachel
  const px = 512;
  const c = document.createElement("canvas");
  c.width = px;
  c.height = px;
  const x2 = c.getContext("2d");
  x2.fillStyle = "#17141d";
  x2.fillRect(0, 0, px, px);
  const rPx = (B.ball / KACHEL_M) * px;
  let saat = 7;
  const zufall = () => {
    saat = (saat * 16807) % 2147483647;
    return (saat - 1) / 2147483646;
  };
  for (let i = 0; i < 120; i += 1) {
    const bx = zufall() * px;
    const by = zufall() * px;
    const f = BALL_FARBEN[Math.floor(zufall() * BALL_FARBEN.length)];
    const r = rPx * (0.9 + zufall() * 0.2);
    for (const ox of [-px, 0, px]) {
      for (const oy of [-px, 0, px]) {
        const cx = bx + ox;
        const cy = by + oy;
        if (cx < -r || cx > px + r || cy < -r || cy > px + r) continue;
        const v = x2.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
        v.addColorStop(0, "#ffffff");
        v.addColorStop(0.18, f);
        v.addColorStop(0.85, f);
        v.addColorStop(1, "#1b1720");
        x2.fillStyle = v;
        x2.beginPath();
        x2.arc(cx, cy, r, 0, Math.PI * 2);
        x2.fill();
      }
    }
  }
  const flaecheTex = new THREE.CanvasTexture(c);
  flaecheTex.colorSpace = THREE.SRGBColorSpace;
  flaecheTex.wrapS = flaecheTex.wrapT = THREE.RepeatWrapping;
  flaecheTex.repeat.set(breit / KACHEL_M, tief / KACHEL_M);
  flaecheTex.anisotropy = 4;
  const flaecheGeo = new THREE.PlaneGeometry(breit, tief);
  flaecheGeo.rotateX(-Math.PI / 2);
  const flaecheMat = new THREE.MeshStandardMaterial({ map: flaecheTex, roughness: 0.55, emissive: "#ffffff", emissiveMap: flaecheTex, emissiveIntensity: 0.3 });
  const flaeche = new THREE.Mesh(flaecheGeo, flaecheMat);
  flaeche.position.set(mx, B.oben - 0.025, mz);
  g.add(flaeche);
  weg.push(flaecheTex, flaecheGeo, flaecheMat);

  // ── Bälle: liegende (auf einem gerüttelten Raster, manche etwas eingesunken) und fliegende in einem InstancedMesh ──
  const LIEGEN = low ? 300 : 620;
  const ballGeo = new THREE.IcosahedronGeometry(B.ball, 1);
  const ballMat = leuchtetEigen(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.32, emissive: "#ffffff", emissiveIntensity: 0.34 }));
  const baelle = new THREE.InstancedMesh(ballGeo, ballMat, LIEGEN + FLUG);
  baelle.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // (Hülle von Hand: das Bad samt dem Hof rundum, wohin Bälle fliegen können — so fällt es aus dem Bild, wenn man
  // woanders hinschaut, ohne dass three.js sie jedes Mal über alle Bälle neu ausrechnet)
  baelle.boundingSphere = new THREE.Sphere(new THREE.Vector3(mx, 1, mz), Math.hypot(breit, tief) / 2 + 4);
  g.add(baelle);
  weg.push(ballGeo, ballMat);
  const spalten = Math.round(Math.sqrt((LIEGEN * breit) / tief));
  const zeilen = Math.ceil(LIEGEN / spalten);
  const basis = [];
  for (let i = 0; i < LIEGEN; i += 1) {
    const sx = (i % spalten) + 0.5 + (zufall() - 0.5) * 0.8;
    const sz = Math.floor(i / spalten) + 0.5 + (zufall() - 0.5) * 0.8;
    const x = B.x0 + B.ball * 0.6 + (sx / spalten) * (breit - B.ball * 1.2);
    const z = B.z0 + B.ball * 0.6 + (sz / zeilen) * (tief - B.ball * 1.2);
    const y = B.oben - B.ball * 0.15 + (zufall() - 0.35) * B.ball * 0.7;
    basis.push({ x, z, y, ix: x, iz: z, iy: y });
    baelle.setColorAt(i, farbe.set(BALL_FARBEN[Math.floor(zufall() * BALL_FARBEN.length)]));
  }
  const flug = Array.from({ length: FLUG }, () => ({ an: false, art: "flug", x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, bis: 0, id: null, dx: 0, dz: 0, stapel: 0, hops: 0 }));
  const m4 = new THREE.Matrix4();
  const ort = new THREE.Vector3();
  const dreh = new THREE.Quaternion();
  const mass = new THREE.Vector3(1, 1, 1);
  const null3 = new THREE.Vector3(0, 0, 0);
  const setze = (i, x, y, z, s = 1) => baelle.setMatrixAt(i, m4.compose(ort.set(x, y, z), dreh, s === 1 ? mass : null3.setScalar(s)));
  for (let i = 0; i < LIEGEN; i += 1) setze(i, basis[i].x, basis[i].y, basis[i].z);
  for (let i = 0; i < FLUG; i += 1) {
    setze(LIEGEN + i, 0, -50, 0, 0);
    baelle.setColorAt(LIEGEN + i, farbe.set(BALL_FARBEN[i % BALL_FARBEN.length]));
  }
  baelle.instanceMatrix.needsUpdate = true;
  if (baelle.instanceColor) baelle.instanceColor.needsUpdate = true;

  /** Einen freien fliegenden Ball nehmen (sonst den, der am längsten liegt). */
  let naechster = 0;
  const freierBall = () => {
    for (let k = 0; k < FLUG; k += 1) {
      const i = (naechster + k) % FLUG;
      if (!flug[i].an) {
        naechster = (i + 1) % FLUG;
        return i;
      }
    }
    let alt = 0;
    for (let i = 1; i < FLUG; i += 1) if (flug[i].art === "liegt" && (flug[alt].art !== "liegt" || flug[i].bis < flug[alt].bis)) alt = i;
    return alt;
  };
  let uhr = 0; // eigene Uhr (s): Liegezeiten zählen von hier
  let ruhig = false; // alles liegt still: update fasst nichts an
  let basisRuhig = true; // die Bälle im Bad liegen an ihrem Platz (keiner drin, nichts gleitet mehr zurück)
  const neuFarbe = (i) => {
    baelle.setColorAt(LIEGEN + i, farbe.set(BALL_FARBEN[Math.floor(Math.random() * BALL_FARBEN.length)]));
    if (baelle.instanceColor) baelle.instanceColor.needsUpdate = true;
  };

  /**
   * Jemand springt oder steigt ins Bad (staerke 0 … 1: aus dem Sprung kräftig, hineingestiegen nur ein paar): Bälle
   * spritzen auf, die meisten fallen zurück, manche über den Rand auf den Hof.
   */
  function spritz(x, z, staerke = 0.3) {
    const n = Math.round(5 + staerke * 19);
    for (let k = 0; k < n; k += 1) {
      const i = freierBall();
      const b = flug[i];
      const w = Math.random() * Math.PI * 2;
      const h = (0.6 + Math.random() * 1.6) * (0.55 + staerke * 0.6);
      b.an = true;
      b.art = "flug";
      b.x = x + Math.cos(w) * 0.35;
      b.z = z + Math.sin(w) * 0.35;
      b.y = B.oben + 0.12;
      b.vx = Math.cos(w) * h;
      b.vz = Math.sin(w) * h;
      b.vy = 2.2 + Math.random() * 2.2 * (0.6 + staerke * 0.5);
      b.hops = 0;
      neuFarbe(i);
    }
    ruhig = false;
  }
  /** Nach dem Abtauchen: wer wieder hochkommt, trägt ein paar Bälle auf dem Kopf, die gleich herunterkullern. */
  function kopfBaelle(id) {
    const n = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k += 1) {
      const i = freierBall();
      const b = flug[i];
      const w = Math.random() * Math.PI * 2;
      const r = k === 0 ? 0 : 0.16 + Math.random() * 0.08;
      b.an = true;
      b.art = "kopf";
      b.id = id;
      b.dx = Math.cos(w) * r;
      b.dz = Math.sin(w) * r;
      b.stapel = k === 0 && n > 3 ? 1 : 0;
      b.t = 0;
      b.bis = 0.9 + Math.random() * 0.7;
      neuFarbe(i);
    }
    ruhig = false;
  }

  // Wände des Hofs, an denen fliegende Bälle abprallen (die Mauer zum Gehweg steht bei x −20,62, vorn bei z 20,4)
  const WAND = { x0: HOF.x0 + 0.15, x1: -20.75, z0: HOF.z0 + 0.15, z1: HOF.z1 - 0.15 };
  const imPool = (x, z) => x > POOL.x0 && x < POOL.x1 && z > POOL.z0 && z < POOL.z1;
  /**
   * Fliegende Bälle ein Stück weiter. → 0: keiner unterwegs, 1: nur welche, die still daneben liegen (nichts neu
   * hochzuladen), 2: es hat sich etwas bewegt
   */
  function fliegen(dt, leute) {
    let aktiv = 0;
    for (let i = 0; i < FLUG; i += 1) {
      const b = flug[i];
      if (!b.an) continue;
      aktiv = Math.max(aktiv, b.art === "liegt" && uhr <= b.bis ? 1 : 2);
      if (b.art === "kopf") {
        const p = leute.find((q) => q.id === b.id);
        b.t += dt;
        if (!p || b.t >= b.bis) {
          // kullert herunter: vom Kopf weg nach außen
          const d = Math.hypot(b.dx, b.dz) || 0.1;
          b.art = "flug";
          b.vx = (b.dx / d) * (0.9 + Math.random() * 0.6);
          b.vz = (b.dz / d) * (0.9 + Math.random() * 0.6);
          b.vy = 0.8;
          b.hops = 0;
          if (!p) b.y = B.oben + 0.3;
          continue;
        }
        // auf dem Scheitel, ein wenig wackelnd (der Kopf ist rund: weiter außen tiefer)
        const aussen = Math.hypot(b.dx, b.dz);
        b.x = p.x + b.dx + Math.sin(b.t * 9 + i) * 0.015;
        b.z = p.z + b.dz;
        b.y = p.kopf + B.ball * 0.8 - aussen * aussen * 1.6 + b.stapel * B.ball * 1.7;
        setze(LIEGEN + i, b.x, b.y, b.z);
        continue;
      }
      if (b.art === "liegt") {
        if (uhr > b.bis) {
          // nach einer Weile verschwinden sie (werden kleiner): sonst läge irgendwann der ganze Hof voll
          const s = Math.max(0, 1 - (uhr - b.bis) / 0.8);
          setze(LIEGEN + i, b.x, b.y - (1 - s) * B.ball, b.z, s);
          if (s <= 0) {
            b.an = false;
            setze(LIEGEN + i, 0, -50, 0, 0);
          }
        }
        continue;
      }
      b.vy -= G * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      // Hofmauern: abprallen
      if (b.x > WAND.x1 || b.x < WAND.x0) {
        b.x = Math.max(WAND.x0, Math.min(WAND.x1, b.x));
        b.vx *= -0.5;
      }
      if (b.z > WAND.z1 || b.z < WAND.z0) {
        b.z = Math.max(WAND.z0, Math.min(WAND.z1, b.z));
        b.vz *= -0.5;
      }
      // Boden: im Bad zurück in die Bälle, auf dem Rand und auf dem Hof hüpfen sie aus und bleiben liegen, im Pool weg
      const innen = imBaellebad(b.x, b.z);
      const boden = innen ? B.oben : aufBadRand(b.x, b.z) ? B.randHoch + 0.004 + B.ball : B.ball;
      if (b.vy < 0 && b.y <= boden) {
        if (innen || imPool(b.x, b.z)) {
          b.an = false;
          setze(LIEGEN + i, 0, -50, 0, 0);
          continue;
        }
        b.y = boden;
        b.hops += 1;
        if (Math.abs(b.vy) > 1.1 && b.hops < 4) {
          b.vy = -b.vy * 0.42;
          b.vx *= 0.7;
          b.vz *= 0.7;
        } else {
          b.art = "liegt";
          b.bis = uhr + 16 + Math.random() * 10;
          b.vx = b.vy = b.vz = 0;
        }
      }
      setze(LIEGEN + i, b.x, b.y, b.z);
    }
    return aktiv;
  }

  return {
    gruppe: g,
    spritz,
    kopfBaelle,
    /**
     * Bälle bewegen: die liegenden weichen den Leuten im Bad aus (und gleiten wieder zurück), die fliegenden fliegen.
     * kamera: Ort der Kamera — weiter als 60 m weg rechnet nichts (man sieht es nicht).
     */
    update(dt, time, leute = [], kamera = null) {
      uhr += dt;
      if (ruhig && !leute.length) return;
      if (kamera && Math.hypot(kamera.x - mx, kamera.z - mz) > 60 && !leute.length) return;
      const k = Math.min(1, dt * 9);
      let bewegt = 0;
      // (die liegenden nur, solange jemand drin ist oder sie noch zurückgleiten)
      if (leute.length || !basisRuhig) {
        for (let i = 0; i < LIEGEN; i += 1) {
          const b = basis[i];
          const soll = leute.length ? ballAusweichen(b.ix, b.iz, leute) : null;
          let sy = b.iy + (soll ? soll.dy : 0);
          // um jeden, der drin steckt, wogen die Bälle sacht; wer läuft, schiebt eine kleine Welle vor sich her
          for (const p of leute) {
            const d = Math.hypot(b.ix - p.x, b.iz - p.z);
            if (d >= 1.8) continue;
            sy += Math.sin(time * 2.1 + b.ix * 3.1 + b.iz * 2.3) * 0.014 * (1 - d / 1.8);
            if (p.laeuft) sy += Math.sin(d * 8 - time * 7) * 0.022 * (1 - d / 1.8);
          }
          const sx = soll ? soll.x : b.ix;
          const sz = soll ? soll.z : b.iz;
          const ddx = (sx - b.x) * k;
          const ddy = (sy - b.y) * k;
          const ddz = (sz - b.z) * k;
          if (Math.abs(ddx) + Math.abs(ddy) + Math.abs(ddz) < 1e-5) continue;
          b.x += ddx;
          b.y += ddy;
          b.z += ddz;
          bewegt += 1;
          setze(i, b.x, b.y, b.z);
        }
        basisRuhig = !leute.length && !bewegt;
      }
      const fliegt = fliegen(dt, leute);
      if (bewegt || fliegt === 2) baelle.instanceMatrix.needsUpdate = true;
      ruhig = basisRuhig && !fliegt;
    },
    /** Für den Prüfstand: wie viele Bälle fliegen oder liegen draußen, liegt alles still? */
    stand: () => ({ fliegen: flug.filter((b) => b.an && b.art !== "liegt").length, draussen: flug.filter((b) => b.an && b.art === "liegt").length, ruhig }),
    dispose() {
      g.removeFromParent();
      baelle.dispose();
      for (const x of weg) x.dispose();
    },
  };
}
