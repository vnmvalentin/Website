// scene/quallen.js — Quallen beim Drop in der Halle unter dem Keller (Runde 55, 29.11.2026; Nutzer: „beim Drop maybe
// auch Quallen hochsteigen lassen“). Riesige, halb durchsichtige Quallen steigen aus dem Wasser rund um die Plattformen
// und treiben in gut 30 Sekunden bis unter die Decke, dann verblassen sie.
//
// Gebaut aus zwei Instanz-Formen (zwei Zeichenaufrufe, im Spiegel zwei weitere): der Schirm (Kugelkappe mit welligem
// Rand; der Rand leuchtet, die Mitte bleibt fast durchsichtig — Leuchten von der Seite, nicht von vorn) und die
// Tentakel (je Tentakel EIN Schlauch, der im Vertex-Shader schwingt — keine Kugelketten, Memory „Keine Kugelketten“;
// in der Mitte vier dickere, gekräuselte Mundarme). Der Schirm zieht sich im eigenen Takt zusammen; bei jedem Zug
// steigt die Qualle etwas schneller. Groß, weil sie aus 40–90 m Abstand gesehen werden: Schirm 9–15 m Halbmesser,
// Tentakel bis dreimal so lang — eine Qualle füllt von der Tanzfläche aus 15–30° des Bilds.
// Keine Lichter, kein Weiß (additiv, der hellste Rand bleibt in der Farbe der Stimmung).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const SCHIRM_VERTEX = `
attribute float aPhase;
attribute float aSicht;
attribute float aFarbe;
uniform float uZeit;
varying vec3 vN;
varying vec3 vBlick;
varying float vSicht;
varying float vFarbe;
varying float vTiefe;
varying float vWinkel;
void main() {
  vec3 p = position;
  float t = clamp((1.0 - p.y) / 1.3, 0.0, 1.0); // 0 oben, 1 am Rand
  float zug = 0.5 + 0.5 * sin(uZeit * 1.9 + aPhase);
  float wink = atan(p.z, p.x);
  p.xz *= 1.0 - 0.2 * zug * t * t;
  p.y *= 1.0 + 0.12 * zug;
  p.xz *= 1.0 + 0.05 * sin(wink * 8.0 + uZeit * 2.0 + aPhase) * t * t * t;
  vec4 w = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  vN = normalize(normalMatrix * mat3(instanceMatrix) * normal);
  vBlick = normalize(-w.xyz);
  vSicht = aSicht;
  vFarbe = aFarbe;
  vTiefe = t;
  vWinkel = wink;
  gl_Position = projectionMatrix * w;
}`;

const SCHIRM_FRAGMENT = `
uniform vec3 uA, uB;
uniform float uHell;
varying vec3 vN;
varying vec3 vBlick;
varying float vSicht;
varying float vFarbe;
varying float vTiefe;
varying float vWinkel;
void main() {
  float rand = 1.0 - abs(dot(normalize(vN), normalize(vBlick)));
  vec3 farbe = mix(uA, uB, vFarbe);
  farbe = farbe * farbe * 1.5; // satter: Biolumineszenz, nicht Milchglas
  // Rand und Saum leuchten, die Mitte bleibt ein Hauch; acht Kanäle vom Scheitel zum Rand und ein Ring darin (wie bei
  // echten Quallen) geben dem Schirm Halt — ohne sie war er im Bild ein weißer Klecks
  float kanal = pow(abs(cos(vWinkel * 4.0)), 24.0) * smoothstep(0.05, 0.4, vTiefe) * 0.35;
  float ring = smoothstep(0.08, 0.0, abs(vTiefe - 0.32)) * 0.3;
  float licht = 0.025 + 0.6 * pow(rand, 2.6) + 0.3 * smoothstep(0.8, 1.0, vTiefe) + kanal + ring;
  gl_FragColor = vec4(farbe * licht * vSicht * uHell, 1.0);
  #include <colorspace_fragment>
}`;

const TENTAKEL_VERTEX = `
attribute float aPhase;
attribute float aSicht;
attribute float aFarbe;
attribute float aT;
attribute float aWurzel;
uniform float uZeit;
varying float vSicht;
varying float vFarbe;
varying float vT;
void main() {
  vec3 p = position;
  float t = aT;
  float zug = 0.5 + 0.5 * sin(uZeit * 1.9 + aPhase);
  // die Wurzel sitzt am Rand des Schirms und geht mit ihm zusammen; nach unten schwingen die Tentakel immer weiter aus
  p.xz *= 1.0 - 0.2 * zug * (1.0 - t);
  float s = t * t;
  p.x += sin(uZeit * 1.25 + t * 5.0 + aPhase + aWurzel * 3.1) * s * 0.55;
  p.z += cos(uZeit * 1.05 + t * 4.2 + aPhase * 1.3 + aWurzel * 2.3) * s * 0.55;
  p.y += 0.25 * zug * s;
  vec4 w = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  vSicht = aSicht;
  vFarbe = aFarbe;
  vT = t;
  gl_Position = projectionMatrix * w;
}`;

const TENTAKEL_FRAGMENT = `
uniform vec3 uA, uB;
uniform float uHell;
varying float vSicht;
varying float vFarbe;
varying float vT;
void main() {
  vec3 farbe = mix(uB, uA, vFarbe);
  farbe = farbe * farbe * 1.5;
  gl_FragColor = vec4(farbe * (0.42 * (1.0 - vT * 0.8)) * vSicht * uHell, 1.0);
  #include <colorspace_fragment>
}`;

/** Einen Schlauch (oben bei 0, nach unten lang) mit Attribut aT (0 oben … 1 Spitze) und aWurzel bauen. */
function schlauch(r0, r1, lang, x, z, wurzel, kraus = 0) {
  const geo = new THREE.CylinderGeometry(r0, r1, lang, 6, 28, true);
  geo.translate(0, -lang / 2, 0);
  const pos = geo.attributes.position;
  const t = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    t[i] = Math.min(1, Math.max(0, -y / lang));
    // gekräuselte Mundarme: der Querschnitt wellt sich über die Länge
    if (kraus) {
      const f = 1 + kraus * Math.sin(t[i] * 38 + Math.atan2(pos.getZ(i), pos.getX(i)) * 2);
      pos.setX(i, pos.getX(i) * f);
      pos.setZ(i, pos.getZ(i) * f);
    }
    pos.setX(i, pos.getX(i) + x);
    pos.setZ(i, pos.getZ(i) + z);
  }
  geo.setAttribute("aT", new THREE.BufferAttribute(t, 1));
  geo.setAttribute("aWurzel", new THREE.BufferAttribute(new Float32Array(pos.count).fill(wurzel), 1));
  geo.deleteAttribute("uv");
  geo.deleteAttribute("normal");
  return geo;
}

/**
 * @param {{ low?: boolean }} o → { gruppe, start(liste), update(dt, time, { a, b, daempfen }), aktiv(), dispose }
 *   start(liste): liste = [{ x, y, z }] Startpunkte (im Raum der Gruppe) — eine Qualle je Punkt (höchstens N)
 */
export function baueQuallen({ low = false } = {}) {
  const N = low ? 5 : 12;
  const ARME = low ? 6 : 10;
  const gruppe = new THREE.Group();
  gruppe.visible = false;
  const weg = [];
  const uniforms = { uZeit: { value: 0 }, uHell: { value: 1 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() } };
  const mitAttribut = (geo) => {
    for (const [name, wert] of [["aPhase", 0], ["aSicht", 0], ["aFarbe", 0]]) geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(N).fill(wert), 1));
    return geo;
  };
  // Schirm: Kugelkappe (oben bei y = 1, Rand bei y ≈ −0,25)
  const schirmGeo = mitAttribut(new THREE.SphereGeometry(1, 40, 18, 0, Math.PI * 2, 0, Math.PI * 0.58));
  const schirmM = new THREE.ShaderMaterial({ uniforms, vertexShader: SCHIRM_VERTEX, fragmentShader: SCHIRM_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const schirm = new THREE.InstancedMesh(schirmGeo, schirmM, N);
  // Tentakel: ARME dünne am Rand (unterschiedlich lang), vier gekräuselte Mundarme in der Mitte
  const teile = [];
  for (let i = 0; i < ARME; i += 1) {
    const w = (i / ARME) * Math.PI * 2;
    teile.push(schlauch(0.035, 0.008, 2.4 + 0.9 * Math.sin(i * 2.7) ** 2, Math.cos(w) * 0.84, Math.sin(w) * 0.84, i / ARME));
  }
  for (let i = 0; i < 4; i += 1) {
    const w = (i / 4) * Math.PI * 2 + 0.4;
    teile.push(schlauch(0.11, 0.03, 1.9 + 0.3 * i, Math.cos(w) * 0.16, Math.sin(w) * 0.16, 0.5 + i * 0.1, 0.35));
  }
  const tentakelGeo = mitAttribut(mergeGeometries(teile));
  for (const t of teile) t.dispose();
  // (die Tentakel hängen am Rand: unter die Kappe schieben)
  tentakelGeo.translate(0, -0.2, 0);
  const tentakelM = new THREE.ShaderMaterial({ uniforms, vertexShader: TENTAKEL_VERTEX, fragmentShader: TENTAKEL_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const tentakel = new THREE.InstancedMesh(tentakelGeo, tentakelM, N);
  for (const m of [schirm, tentakel]) {
    m.frustumCulled = false;
    m.renderOrder = 3;
    gruppe.add(m);
  }
  weg.push(schirmGeo, tentakelGeo, schirmM, tentakelM);

  // je Qualle: Start, Ort, Größe, Takt — und wie sichtbar sie gerade ist
  const qu = Array.from({ length: N }, (_, i) => ({ ab: -1, x: 0, y: 0, z: 0, gross: 10, tempo: 2.8, phase: i * 1.7, farbe: (i % 3) / 2 }));
  let laeuft = false;
  let uhr = 0;
  let oben = -36; // bis hierher steigen sie (Mitte des Schirms)
  const m4 = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const e = new THREE.Euler();
  const LEBEN = 36; // Sekunden von „aus dem Wasser“ bis „verblasst“
  const DECKE_ABSTAND = 22; // so weit unter der Decke laufen sie aus (die Tentakel hängen darunter)

  return {
    gruppe,
    /** Der Drop: an jedem Punkt der Liste steigt eine Qualle auf (leicht versetzt). */
    start(liste, decke = -14) {
      oben = decke - DECKE_ABSTAND;
      liste.slice(0, N).forEach((pt, i) => {
        const o = qu[i];
        o.ab = uhr + i * 0.45 + Math.random() * 1.2;
        o.x = pt.x;
        o.y = pt.y;
        o.z = pt.z;
        o.gross = 9 + Math.random() * 6;
        o.tempo = 3.6 + Math.random() * 1.2;
        o.phase = Math.random() * Math.PI * 2;
        o.farbe = Math.random();
        o.dreh = Math.random() * Math.PI * 2;
      });
      for (let i = liste.length; i < N; i += 1) qu[i].ab = -1;
      laeuft = true;
      gruppe.visible = true;
    },
    aktiv: () => laeuft,
    update(dt, time, { a, b, daempfen = false } = {}) {
      uhr = time;
      if (!laeuft) return;
      uniforms.uZeit.value = time;
      uniforms.uHell.value = daempfen ? 0.75 : 1;
      if (a) uniforms.uA.value.copy(a);
      if (b) uniforms.uB.value.copy(b);
      const phaseA = schirmGeo.attributes.aPhase;
      const sichtA = schirmGeo.attributes.aSicht;
      const farbeA = schirmGeo.attributes.aFarbe;
      const phaseT = tentakelGeo.attributes.aPhase;
      const sichtT = tentakelGeo.attributes.aSicht;
      const farbeT = tentakelGeo.attributes.aFarbe;
      let noch = false;
      qu.forEach((o, i) => {
        const alter = o.ab < 0 ? -1 : time - o.ab;
        let sicht = 0;
        if (alter >= 0 && alter < LEBEN) {
          noch = true;
          // steigen: im Mittel o.tempo m/s, bei jedem Zug des Schirms ein Schub (Ableitung von sin passt zum Takt im Shader)
          // erst zügig, dann immer langsamer bis kurz unter die Decke (nähert sich „oben“, ohne anzustoßen)
          const weg = Math.max(1, oben - o.y);
          const hoch = o.y + weg * (1 - Math.exp((-alter * o.tempo * 1.25) / weg)) + Math.sin(time * 1.9 + o.phase) * 0.9;
          const drift = Math.sin(alter * 0.21 + o.phase) * 6;
          // aus dem Wasser einblenden, am Ende verblassen
          sicht = Math.min(1, alter / 2.5) * Math.min(1, (LEBEN - alter) / 6);
          p.set(o.x + drift, hoch, o.z + Math.cos(alter * 0.17 + o.phase) * 5);
          e.set(Math.sin(alter * 0.5 + o.phase) * 0.12, o.dreh + alter * 0.05, Math.cos(alter * 0.43 + o.phase) * 0.12);
          q.setFromEuler(e);
          s.set(o.gross, o.gross * 0.78, o.gross); // (flacher Schirm: die halbe Kugel wirkte wie eine Glaskuppel)
          schirm.setMatrixAt(i, m4.compose(p, q, s));
          tentakel.setMatrixAt(i, m4);
        } else {
          schirm.setMatrixAt(i, m4.makeScale(0, 0, 0));
          tentakel.setMatrixAt(i, m4);
        }
        phaseA.setX(i, o.phase);
        phaseT.setX(i, o.phase);
        sichtA.setX(i, sicht);
        sichtT.setX(i, sicht);
        farbeA.setX(i, o.farbe);
        farbeT.setX(i, o.farbe);
      });
      for (const at of [phaseA, sichtA, farbeA, phaseT, sichtT, farbeT]) at.needsUpdate = true;
      schirm.instanceMatrix.needsUpdate = true;
      tentakel.instanceMatrix.needsUpdate = true;
      if (!noch && qu.every((o) => o.ab < 0 || time - o.ab >= LEBEN)) {
        laeuft = false;
        gruppe.visible = false;
      }
    },
    /** Für das Vorab-Übersetzen: die beiden Formen. */
    teile: [schirm, tentakel],
    dispose() {
      gruppe.removeFromParent();
      for (const x of weg) x.dispose();
    },
  };
}
