// scene/partyEffekte.js — Effekte an den Figuren (Runde 53, 29.11.2026; Plätze und Farben in ../teile.js EFFEKT_FARBEN):
//   • Lichtspuren: wo jemand geht oder tanzt, leuchten Fußabdrücke kurz auf dem Boden auf und verblassen
//   • Sprung-Glitzer: beim Absprung und bei der Landung stiebt eine kleine Glitzerwolke um die Füße
//   • Kuss-Herzen: beim Küsschen steigen Herzen in der eigenen Farbe zwischen den beiden auf
//   • Aura: ein Schimmer um die Figur, der im Takt pulsiert (Schatten liegt dunkel um sie, die anderen leuchten)
// (die Farbe des Namensschilds macht Keller.jsx an den Namen über den Köpfen)
//
// Alles aus wenigen, wiederverwendeten Teilen: Spuren und Herzen je ein InstancedMesh, Glitzer eine Punktwolke, Auren
// teilen sich Form und Stoff je Art. Keine Lichter (ihre Zahl bestimmt den Shader). Die Auren hängen NICHT am Halter
// der Figur (saalSzene.js entsorge räumt beim Umziehen alles darunter weg, auch geteilte Stoffe) — sie liegen in der
// eigenen Gruppe und übernehmen jedes Bild Lage, Drehung und Größe des Halters. Im Sparmodus weniger von allem.
import * as THREE from "three";
import { EFFEKT_FARBEN } from "../teile.js";

const SPUR = { leben: 3.2, abstand: 0.5, seite: 0.2, breit: 0.32, lang: 0.5 };
const GLITZER = { leben: 1.1, g: 6.5 };
const HERZ = { leben: 1.9, gross: 0.2 };

function leinwand(b, h, malen) {
  const c = document.createElement("canvas");
  c.width = b;
  c.height = h;
  malen(c.getContext("2d"), b, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Fußabdruck von oben (Spitze nach +y der Leinwand): Ballen mit Zehen und Ferse, weich auslaufend, weiß auf schwarz. */
function spurTextur() {
  return leinwand(64, 128, (x) => {
    x.fillStyle = "#000";
    x.fillRect(0, 0, 64, 128);
    // weicher Schein um den Abdruck, dann der Abdruck selbst
    x.filter = "blur(9px)";
    x.fillStyle = "rgba(255,255,255,0.45)";
    x.beginPath();
    x.ellipse(32, 62, 26, 52, 0, 0, Math.PI * 2);
    x.fill();
    x.filter = "blur(2px)";
    x.fillStyle = "#fff";
    x.beginPath();
    x.ellipse(32, 46, 21, 30, 0, 0, Math.PI * 2); // Ballen
    x.fill();
    x.beginPath();
    x.ellipse(32, 98, 15, 19, 0, 0, Math.PI * 2); // Ferse
    x.fill();
    for (const [zx, zy, r] of [[16, 14, 6], [26, 9, 6.5], [37, 9, 6.5], [47, 14, 6]]) {
      x.beginPath();
      x.arc(zx, zy, r, 0, Math.PI * 2);
      x.fill();
    }
  });
}

/** Senkrechter Verlauf für die Aura: unten kräftig, nach oben aus; dazu weiche Flammen-Streifen (Kanal grün = Alpha). */
function auraTextur() {
  const t = leinwand(128, 128, (x, b, h) => {
    x.fillStyle = "#000";
    x.fillRect(0, 0, b, h);
    let s = 7;
    const zufall = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    for (let i = 0; i < 26; i += 1) {
      const cx = zufall() * b;
      const w = 6 + zufall() * 14;
      const g = x.createLinearGradient(0, h, 0, 0);
      g.addColorStop(0, `rgba(255,255,255,${0.55 + zufall() * 0.45})`);
      g.addColorStop(0.35 + zufall() * 0.3, "rgba(255,255,255,0.25)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.filter = "blur(4px)";
      // zweimal (um die Naht bei u = 0/1 gekachelt)
      for (const dx of [-b, 0, b]) x.fillRect(cx - w / 2 + dx, 0, w, h);
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Funkelstern für den Glitzer: vier Strahlen und ein heller Kern */
function sternTextur() {
  return leinwand(64, 64, (x) => {
    x.fillStyle = "#000";
    x.fillRect(0, 0, 64, 64);
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 14);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    x.filter = "blur(1px)";
    x.fillStyle = "#fff";
    x.beginPath();
    x.moveTo(32, 2);
    x.lineTo(35, 29);
    x.lineTo(62, 32);
    x.lineTo(35, 35);
    x.lineTo(32, 62);
    x.lineTo(29, 35);
    x.lineTo(2, 32);
    x.lineTo(29, 29);
    x.closePath();
    x.fill();
  });
}

/**
 * Stoff der Aura: Flammen-Streifen (Karte, Kanal grün) laufen langsam um die Figur; unten kräftig, nach oben aus. Am
 * stärksten schräg zur Kamera — weder als Schleier mitten vor dem Körper noch als harte Kante an der Silhouette (die
 * erste Fassung mit einfachem Stoff sah aus wie eine Glasröhre bzw. ein Scheinwerferkegel).
 */
function auraStoff(farbe, dunkel, karte, wiederholen) {
  return new THREE.ShaderMaterial({
    uniforms: { farbe: { value: new THREE.Color(farbe) }, karte: { value: karte }, staerke: { value: 1 }, versatz: { value: 0 }, wdh: { value: wiederholen } },
    vertexShader: `
      varying vec2 vUv;
      varying float vSeite;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        vSeite = abs(dot(n, normalize(-mv.xyz)));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 farbe;
      uniform sampler2D karte;
      uniform float staerke;
      uniform float versatz;
      uniform float wdh;
      varying vec2 vUv;
      varying float vSeite;
      void main() {
        float streifen = texture2D(karte, vec2(vUv.x * wdh + versatz, vUv.y)).g;
        float hoch = pow(1.0 - vUv.y, 1.7) * smoothstep(0.0, 0.05, vUv.y);
        float schraeg = vSeite * (1.0 - vSeite) * 4.0;
        float a = clamp(streifen * hoch * (0.25 + 0.75 * schraeg) * staerke, 0.0, 1.0);
        gl_FragColor = vec4(farbe, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: dunkel ? THREE.NormalBlending : THREE.AdditiveBlending,
  });
}

/**
 * Stoff der Lichtspuren: Farbe je Abdruck (instanceColor) und eigene Deckkraft (Attribut aAlpha) — so leuchten sie auch
 * auf den hellen Kacheln der Tanzfläche (rein additiv verschwand Türkis auf Türkis) und verblassen trotzdem weich.
 */
function spurStoff(karte) {
  return new THREE.ShaderMaterial({
    uniforms: { karte: { value: karte } },
    vertexShader: `
      attribute float aAlpha;
      varying vec2 vUv;
      varying float vA;
      varying vec3 vFarbe;
      void main() {
        vUv = uv;
        vA = aAlpha;
        vFarbe = instanceColor;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D karte;
      varying vec2 vUv;
      varying float vA;
      varying vec3 vFarbe;
      void main() {
        float form = texture2D(karte, vUv).g;
        // Kern heller als der Rand
        vec3 c = mix(vFarbe, vec3(1.0), smoothstep(0.75, 1.0, form) * 0.45);
        gl_FragColor = vec4(c * 1.6, min(1.0, form * 1.2) * vA);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
}

/** Runder Fleck für den Boden unter der Aura */
function fleckTextur() {
  return leinwand(64, 64, (x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(0.6, "rgba(255,255,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
  });
}

function herzForm(s) {
  const f = new THREE.Shape();
  f.moveTo(0, -0.12 * s);
  f.bezierCurveTo(-0.04 * s, -0.08 * s, -0.135 * s, -0.02 * s, -0.135 * s, 0.045 * s);
  f.bezierCurveTo(-0.135 * s, 0.1 * s, -0.09 * s, 0.125 * s, -0.06 * s, 0.125 * s);
  f.bezierCurveTo(-0.03 * s, 0.125 * s, -0.008 * s, 0.11 * s, 0, 0.085 * s);
  f.bezierCurveTo(0.008 * s, 0.11 * s, 0.03 * s, 0.125 * s, 0.06 * s, 0.125 * s);
  f.bezierCurveTo(0.09 * s, 0.125 * s, 0.135 * s, 0.1 * s, 0.135 * s, 0.045 * s);
  f.bezierCurveTo(0.135 * s, -0.02 * s, 0.04 * s, -0.08 * s, 0, -0.12 * s);
  return f;
}

const _farbe = new THREE.Color();
/** Farbe eines Effekts: fester Wert, „blob“ (Farbe der Figur) oder „regenbogen“ (Farbton aus `ton` 0…1) */
function farbeVon(wert, blob, ton, out = _farbe) {
  if (wert === "regenbogen") return out.setHSL(((ton % 1) + 1) % 1, 0.95, 0.58);
  if (wert === "blob") return out.copy(blob || out.set("#ffffff"));
  return out.set(wert || "#ffffff");
}

/**
 * @param {{ eltern: THREE.Object3D, low?: boolean }} o
 * @returns {{ figur: Function, kuss: Function, update: Function, dispose: Function }}
 */
export function baueEffekte({ eltern, low = false }) {
  const g = new THREE.Group();
  g.name = "partyEffekte";
  eltern.add(g);
  const weg = [];

  // ── Lichtspuren ──
  const SPUREN = low ? 60 : 220;
  const spurGeo = new THREE.PlaneGeometry(SPUR.breit, SPUR.lang);
  spurGeo.rotateX(-Math.PI / 2); // flach, Spitze nach −z (die Drehung je Abdruck richtet sie nach vorn)
  const spurTex = spurTextur();
  spurTex.colorSpace = THREE.NoColorSpace;
  const spurMat = spurStoff(spurTex);
  const spurAlpha = new THREE.InstancedBufferAttribute(new Float32Array(SPUREN), 1);
  spurGeo.setAttribute("aAlpha", spurAlpha);
  weg.push(spurGeo, spurTex, spurMat);
  const spuren = new THREE.InstancedMesh(spurGeo, spurMat, SPUREN);
  spuren.frustumCulled = false;
  spuren.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(SPUREN * 3), 3);
  spuren.renderOrder = 3;
  g.add(spuren);
  const spurZustand = Array.from({ length: SPUREN }, () => ({ t: -99, farbe: new THREE.Color() }));
  let spurNr = 0;
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);
  const NULL_M = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < SPUREN; i += 1) spuren.setMatrixAt(i, NULL_M);
  function spur(x, y, z, r, links, farbe, time) {
    const i = spurNr % SPUREN;
    spurNr += 1;
    const st = spurZustand[i];
    st.t = time;
    st.farbe.copy(farbe);
    spuren.setColorAt(i, farbe);
    spuren.instanceColor.needsUpdate = true;
    // Spitze in Laufrichtung (r: Blickrichtung, 0 = +z); linker Fuß gespiegelt
    q.setFromAxisAngle(Y, r + Math.PI);
    // (0,055 über dem Boden: die Kacheln der Tanzfläche liegen 5 cm hoch auf — darunter sah man nichts)
    spuren.setMatrixAt(i, m4.compose(v.set(x, y + 0.055, z), q, s3.set(links ? -1 : 1, 1, 1)));
    spuren.instanceMatrix.needsUpdate = true;
  }

  // ── Glitzer ──
  const GLITZ = low ? 90 : 320;
  const glitzPos = new Float32Array(GLITZ * 3).fill(-1000);
  const glitzFarbe = new Float32Array(GLITZ * 3);
  const glitzGeo = new THREE.BufferGeometry();
  glitzGeo.setAttribute("position", new THREE.BufferAttribute(glitzPos, 3));
  glitzGeo.setAttribute("color", new THREE.BufferAttribute(glitzFarbe, 3));
  const glitzTex = sternTextur();
  const glitzMat = new THREE.PointsMaterial({ size: 0.24, map: glitzTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  weg.push(glitzGeo, glitzTex, glitzMat);
  const glitzer = new THREE.Points(glitzGeo, glitzMat);
  glitzer.frustumCulled = false;
  glitzer.renderOrder = 4;
  g.add(glitzer);
  const glitzZustand = Array.from({ length: GLITZ }, () => ({ alter: 99, leben: 1, vx: 0, vy: 0, vz: 0, boden: 0, farbe: new THREE.Color(), funkel: 0 }));
  let glitzNr = 0;
  function glitzWolke(x, y, z, wert, blob, time, landung) {
    const n = low ? 12 : landung ? 26 : 34;
    for (let k = 0; k < n; k += 1) {
      const i = glitzNr % GLITZ;
      glitzNr += 1;
      const st = glitzZustand[i];
      const w = Math.random() * Math.PI * 2;
      const rad = 0.15 + Math.random() * 0.25;
      glitzPos[i * 3] = x + Math.sin(w) * rad;
      glitzPos[i * 3 + 1] = y + 0.05 + Math.random() * 0.15;
      glitzPos[i * 3 + 2] = z + Math.cos(w) * rad;
      const raus = landung ? 1.6 + Math.random() * 1.4 : 0.8 + Math.random() * 1.2;
      st.vx = Math.sin(w) * raus;
      st.vz = Math.cos(w) * raus;
      st.vy = landung ? 0.8 + Math.random() * 1.6 : 1.8 + Math.random() * 2.2;
      st.alter = 0;
      st.boden = y + 0.02;
      st.leben = GLITZER.leben * (0.7 + Math.random() * 0.5);
      st.funkel = Math.random() * 10;
      farbeVon(wert, blob, time * 0.2 + k / n, st.farbe);
    }
  }

  // ── Herzen ──
  const HERZEN = low ? 24 : 64;
  const herzGeo = new THREE.ShapeGeometry(herzForm(1 / 0.27), 10);
  herzGeo.scale(HERZ.gross, HERZ.gross, HERZ.gross);
  const herzMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, transparent: true, depthWrite: false });
  weg.push(herzGeo, herzMat);
  const herzen = new THREE.InstancedMesh(herzGeo, herzMat, HERZEN);
  herzen.frustumCulled = false;
  herzen.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(HERZEN * 3), 3);
  herzen.renderOrder = 5;
  for (let i = 0; i < HERZEN; i += 1) herzen.setMatrixAt(i, NULL_M);
  g.add(herzen);
  const herzZustand = Array.from({ length: HERZEN }, () => ({ alter: 99, leben: 1, x: 0, y: 0, z: 0, vy: 0, phase: 0, gross: 1 }));
  let herzNr = 0;

  // ── Auren ──
  // (in Einheiten des Halters: Füße bei y = −0,44, Kopf oben bei gut 2,2; der Halter ist 1,25-fach)
  // (unten weiter als oben: steigt von den Füßen auf und läuft bis über die Schultern aus)
  const auraGeo = new THREE.CylinderGeometry(0.72, 0.98, 2.3, 32, 1, true);
  auraGeo.translate(0, -0.44 + 1.15, 0);
  const innenGeo = new THREE.CylinderGeometry(0.62, 0.78, 1.8, 28, 1, true);
  innenGeo.translate(0, -0.44 + 0.9, 0);
  const fleckGeo = new THREE.CircleGeometry(1.05, 32);
  fleckGeo.rotateX(-Math.PI / 2);
  fleckGeo.translate(0, -0.43, 0);
  const auraTex = auraTextur();
  const fleckTex = fleckTextur();
  // (Alpha-Karten: Werte nicht als sRGB umrechnen, sonst wird der Schimmer dünner)
  for (const t of [auraTex, fleckTex]) t.colorSpace = THREE.NoColorSpace;
  weg.push(auraGeo, innenGeo, fleckGeo, auraTex, fleckTex);
  const ARTEN = EFFEKT_FARBEN.aura.map(([farbe, dunkel]) => {
    // dunkel (Schatten): ein Mantel aus Rauch, normal gemischt, dazu ein schwacher violetter Schimmer innen
    const aussen = auraStoff(farbe, dunkel, auraTex, 1);
    const innen = auraStoff(dunkel ? "#8a3cff" : farbe, false, auraTex, 2);
    aussen.uniforms.staerke.value = dunkel ? 1.5 : 1.1;
    innen.uniforms.staerke.value = dunkel ? 0.45 : 0.6;
    const boden = new THREE.MeshBasicMaterial({ color: dunkel ? "#000000" : farbe, alphaMap: fleckTex, transparent: true, depthWrite: false, toneMapped: false, blending: dunkel ? THREE.NormalBlending : THREE.AdditiveBlending, opacity: dunkel ? 0.6 : 0.4 });
    weg.push(aussen, innen, boden);
    return { aussen, innen, boden, dunkel, basis: [aussen.uniforms.staerke.value, innen.uniforms.staerke.value, boden.opacity] };
  });

  /** id → { aura: Group|null, auraArt, x, z, weg, links, springt, gesehen, kick } */
  const zustand = new Map();
  let bild = 0;
  const blobFarbe = new THREE.Color();

  function auraFuer(st, art) {
    if (st.aura && st.auraArt === art) return st.aura;
    if (st.aura) {
      g.remove(st.aura);
      st.aura = null;
    }
    if (!art) return null;
    const A = ARTEN[art - 1];
    if (!A) return null;
    const grp = new THREE.Group();
    const aussen = new THREE.Mesh(auraGeo, A.aussen);
    const innen = new THREE.Mesh(innenGeo, A.innen);
    const boden = new THREE.Mesh(fleckGeo, A.boden);
    for (const m of [aussen, innen, boden]) {
      m.frustumCulled = false;
      m.renderOrder = 2;
      grp.add(m);
    }
    grp.userData.huelle = [aussen, innen];
    g.add(grp);
    st.aura = grp;
    st.auraArt = art;
    return grp;
  }

  return {
    /**
     * Jedes Bild je Figur (nach dem Setzen von Halter und Party-Sachen).
     * @param {object} p
     * @param {number} p.id
     * @param {THREE.Object3D} p.holder  Halter der Figur (Lage, Drehung, Größe werden für die Aura übernommen)
     * @param {object|null} p.teile      Party-Sachen (spur, glitzer, aura …)
     * @param {number} p.x, p.z, p.r     Ort und Blickrichtung
     * @param {number} p.boden           Höhe des Bodens unter den Füßen (Welt)
     * @param {boolean} p.steht          steht auf dem Boden oder einem Möbel (nicht sitzend, liegend, fliegend, an der Stange)
     * @param {boolean} p.tanzt          tanzt gerade (ohne zu gehen: Spuren im Takt)
     * @param {boolean} p.springt        ist gerade im Sprung (Wechsel → Glitzer)
     * @param {THREE.Color|string} p.farbe  Farbe des Blobs
     * @param {number} p.kick            Bass 0…1 (für Aura und Spuren im Takt)
     * @param {number} time
     */
    figur(p, time) {
      let st = zustand.get(p.id);
      if (!st) {
        st = { aura: null, auraArt: 0, x: p.x, z: p.z, weg: 0, links: false, springt: false, kick: 0 };
        zustand.set(p.id, st);
      }
      st.gesehen = bild;
      st.letztSteht = p.steht;
      const teile = p.teile || {};
      const sichtbar = p.holder.visible !== false;
      blobFarbe.set(p.farbe || "#ffffff");
      // Lichtspuren: beim Gehen alle halben Meter ein Abdruck (abwechselnd links und rechts), beim Tanzen auf der Stelle
      // auf jeden Schlag einer
      const dx = p.x - st.x;
      const dz = p.z - st.z;
      const schritt = Math.hypot(dx, dz);
      st.x = p.x;
      st.z = p.z;
      const kickFlanke = p.kick > 0.55 && st.kick <= 0.55;
      st.kick = p.kick;
      if (teile.spur > 0 && p.steht && sichtbar && schritt < 1.5) {
        st.weg += schritt;
        const legen = st.weg >= SPUR.abstand || (p.tanzt && schritt < 0.02 && kickFlanke);
        if (legen) {
          st.weg = 0;
          st.links = !st.links;
          const r = schritt > 0.01 ? Math.atan2(dx, dz) : p.r;
          // (links: gegen den Vektor nach rechts, der zur Blickrichtung (sin r, cos r) gehört)
          const sx = Math.cos(r) * SPUR.seite * (st.links ? -1 : 1);
          const sz = -Math.sin(r) * SPUR.seite * (st.links ? -1 : 1);
          const wert = EFFEKT_FARBEN.spur[teile.spur - 1];
          spur(p.x + sx, p.boden, p.z + sz, r, st.links, farbeVon(wert, blobFarbe, time * 0.25), time);
        }
      } else st.weg = 0;
      // Glitzer beim Absprung und bei der Landung
      if (p.springt !== st.springt) {
        if (teile.glitzer > 0 && sichtbar) glitzWolke(p.x, p.boden, p.z, EFFEKT_FARBEN.glitzer[teile.glitzer - 1], blobFarbe, time, !p.springt);
        st.springt = p.springt;
      }
      // Aura: folgt dem Halter (Lage, Drehung, Größe), pulsiert im Takt
      const aura = auraFuer(st, sichtbar ? teile.aura || 0 : 0);
      if (aura) {
        aura.position.copy(p.holder.position);
        aura.quaternion.copy(p.holder.quaternion);
        aura.scale.copy(p.holder.scale);
        const puls = 1 + 0.12 * p.kick;
        for (const m of aura.userData.huelle) m.scale.set(puls, 1 + 0.05 * p.kick, puls);
        aura.visible = true;
      }
    },

    /**
     * Küsschen (Mitte der Geste): Herzen steigen von (x, y, z) auf — in der Farbe dessen, der den Effekt trägt.
     * @param {number} herzen  Nummer am Platz „herzen“ (1 …)
     */
    kuss(x, y, z, nr, time) {
      const wert = EFFEKT_FARBEN.herzen[nr - 1];
      if (!wert) return;
      const n = low ? 4 : 8;
      for (let k = 0; k < n; k += 1) {
        const i = herzNr % HERZEN;
        herzNr += 1;
        const st = herzZustand[i];
        st.alter = -k * 0.07; // nacheinander
        st.leben = HERZ.leben * (0.8 + Math.random() * 0.4);
        st.x = x + (Math.random() - 0.5) * 0.5;
        st.y = y + (Math.random() - 0.5) * 0.2;
        st.z = z + (Math.random() - 0.5) * 0.5;
        st.vy = 0.55 + Math.random() * 0.45;
        st.phase = Math.random() * 6;
        st.gross = 0.75 + Math.random() * 0.6;
        herzen.setColorAt(i, farbeVon(wert, null, time * 0.3 + k / n));
      }
      herzen.instanceColor.needsUpdate = true;
    },

    /** Jedes Bild einmal, nach allen Figuren. kick: Bass 0…1; camera: für die Herzen (zeigen zur Kamera). */
    update(dt, time, { kick = 0, camera = null } = {}) {
      // Spuren verblassen (additiv: Schwarz zeichnet nichts)
      for (let i = 0; i < SPUREN; i += 1) {
        const st = spurZustand[i];
        const alter = time - st.t;
        if (alter > SPUR.leben + 0.2) continue;
        const a = alter > SPUR.leben ? 0 : Math.min(1, alter * 12) * Math.pow(1 - alter / SPUR.leben, 1.4) * 0.9;
        spurAlpha.setX(i, a);
        // (erst nach dem Verblassen wegnehmen — im ersten Bild ist a wegen des Einblendens auch 0)
        if (alter > SPUR.leben) spuren.setMatrixAt(i, NULL_M);
      }
      spurAlpha.needsUpdate = true;
      spuren.instanceMatrix.needsUpdate = true;
      // Glitzer fliegt, fällt, funkelt und erlischt
      let glitzLebt = false;
      for (let i = 0; i < GLITZ; i += 1) {
        const st = glitzZustand[i];
        if (st.alter >= st.leben) continue;
        st.alter += dt;
        glitzLebt = true;
        st.vy -= GLITZER.g * dt;
        st.vx *= 1 - dt * 1.8;
        st.vz *= 1 - dt * 1.8;
        glitzPos[i * 3] += st.vx * dt;
        // (am Boden bleibt es liegen und funkelt aus)
        glitzPos[i * 3 + 1] += st.vy * dt;
        if (glitzPos[i * 3 + 1] < st.boden) {
          glitzPos[i * 3 + 1] = st.boden;
          st.vy = 0;
          st.vx *= 0.3;
          st.vz *= 0.3;
        }
        glitzPos[i * 3 + 2] += st.vz * dt;
        const rest = st.alter >= st.leben ? 0 : 1 - st.alter / st.leben;
        const funkel = 0.55 + 0.45 * Math.sin(time * 26 + st.funkel);
        glitzFarbe[i * 3] = st.farbe.r * rest * funkel;
        glitzFarbe[i * 3 + 1] = st.farbe.g * rest * funkel;
        glitzFarbe[i * 3 + 2] = st.farbe.b * rest * funkel;
        if (rest === 0) glitzPos[i * 3 + 1] = -1000;
      }
      glitzer.visible = glitzLebt;
      if (glitzLebt) {
        glitzGeo.attributes.position.needsUpdate = true;
        glitzGeo.attributes.color.needsUpdate = true;
      }
      // Herzen steigen schaukelnd auf, wachsen kurz und schrumpfen am Ende weg
      let herzLebt = false;
      for (let i = 0; i < HERZEN; i += 1) {
        const st = herzZustand[i];
        if (st.alter >= st.leben) continue;
        st.alter += dt;
        if (st.alter < 0) {
          herzen.setMatrixAt(i, NULL_M);
          herzLebt = true;
          continue;
        }
        herzLebt = true;
        const k = st.alter / st.leben;
        const gr = k >= 1 ? 0 : st.gross * Math.min(1, k * 6) * (k > 0.75 ? (1 - k) / 0.25 : 1);
        v.set(st.x + Math.sin(time * 3 + st.phase) * 0.12, st.y + st.vy * st.alter, st.z + Math.cos(time * 2.4 + st.phase) * 0.06);
        if (camera) q.copy(camera.quaternion);
        herzen.setMatrixAt(i, m4.compose(v, q, s3.setScalar(gr)));
      }
      herzen.visible = herzLebt;
      if (herzLebt) herzen.instanceMatrix.needsUpdate = true;
      // Auren: Stoffe pulsieren im Takt und ziehen langsam nach oben; wer in diesem Bild nicht vorkam, ist weg
      for (const A of ARTEN) {
        A.aussen.uniforms.staerke.value = A.basis[0] * (0.7 + 0.5 * kick);
        A.innen.uniforms.staerke.value = A.basis[1] * (0.55 + 0.9 * kick);
        A.boden.opacity = A.basis[2] * (0.75 + 0.4 * kick);
        A.aussen.uniforms.versatz.value = (time * 0.05) % 1;
        A.innen.uniforms.versatz.value = (-time * 0.08) % 1;
      }
      for (const [id, st] of zustand) {
        if (st.gesehen === bild) continue;
        if (st.aura) g.remove(st.aura);
        zustand.delete(id);
      }
      bild += 1;
    },

    /** Prüfstand: was gerade lebt (Zahl der Spuren, Glitzer, Herzen; Auren je Figur) und zuletzt gemeldete Zustände */
    _stand() {
      const jetzt = spurZustand.reduce((m, s) => Math.max(m, s.t), -99);
      const letzte = (spurNr + SPUREN - 1) % SPUREN;
      spuren.getMatrixAt(letzte, m4);
      return {
        spurenGelegt: spurNr,
        spurenLeben: spurZustand.filter((s) => s.t > -50 && jetzt - s.t < SPUR.leben).length,
        letzteSpur: spurNr ? { ort: v.setFromMatrixPosition(m4).toArray().map((x) => Math.round(x * 100) / 100), alpha: Math.round(spurAlpha.getX(letzte) * 100) / 100, farbe: spurZustand[letzte].farbe.getHexString() } : null,
        glitzer: glitzNr,
        herzen: herzNr,
        auren: [...zustand].filter(([, st]) => st.aura).map(([id, st]) => [id, st.auraArt]),
        figuren: [...zustand].map(([id, st]) => ({ id, weg: Math.round(st.weg * 100) / 100, steht: st.letztSteht, springt: st.springt })),
      };
    },

    dispose() {
      g.removeFromParent();
      for (const x of weg) x.dispose();
      spuren.dispose();
      herzen.dispose();
    },
  };
}
