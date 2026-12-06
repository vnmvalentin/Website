// scene/nebelBank.js — Nebelbank auf der Tanzfläche (Runde 77, Nutzer: „Können wir den Nebel bei den Effekten viel höher
// und dichter auf der Tanzfläche machen? also wirklich wie in echt dass dann die laser mit dem nebel so cool wirken“).
//
// Ein Nebelstoß füllt die Tanzfläche bis über die Köpfe: Er quillt aus den beiden Nebelmaschinen vor der Bühne, rollt in
// wenigen Sekunden über die Fläche, steigt auf rund viereinhalb Meter, hängt eine knappe halbe Minute im Raum und löst
// sich dann auf (die Hülle rechnet technik.js). Gezeichnet wird er als Stapel durchsichtiger Scheiben quer zum Blick, vom
// nahen bis zum fernen Ende der Bank: Die Scheiben setzt der Vertex-Shader aus der Kamera und zwei Zahlen, die
// onBeforeRender je Bild und je Kamera rechnet (auch Spiegel und Kamera-Leinwand). So stehen Figuren richtig im Nebel —
// was vor ihnen liegt, verdeckt sie, was dahinter liegt, nicht — ohne ein Tiefenbild der Szene. Eine Scheibe nimmt den
// Nebel ihres Abschnitts auf; endet der Blick in diesem Abschnitt am Boden, nur das Stück bis dorthin (sonst zeichneten
// die Scheiben Höhenlinien auf die Tanzfläche).
// Der Nebel selbst ist dunkel und leuchtet nur, wo Licht hineinfällt: schwach in der Farbe der Stimmung, von unten aus
// der Tanzfläche, und in den Lichtkegeln als helle Säulen. Laser, Lichtkegel und Laserkäfig fragen dieselbe Dichte ab
// (NEBEL_GLSL nebelDichte) und leuchten dort auf, wo der Nebel dicht ist — man sieht die Schwaden im Strahl ziehen; dazu
// spannen sich zwischen den Lasern einer Quelle Lichtfächer, die man nur im Nebel sieht (baueFaecher).
// (Runde 19: additive Schwaden vor der Kamera wurden zur weißen Wand. Die Bank deckt ab statt aufzuhellen, dünnt nahe der
// Kamera aus und ist nur im Licht hell.) Im Sparmodus gibt es keine Bank und keine Fächer.
import * as THREE from "three";

/** Rauschen in einer kleinen 3D-Textur (kachelt nahtlos): drei Lagen Wertrauschen, weich überblendet. */
function rauschTextur(N = 32) {
  let s = 20261203;
  const zufall = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
  const lagen = [
    [4, 0.55],
    [8, 0.3],
    [16, 0.15],
  ].map(([g, w]) => ({ g, w, v: Float32Array.from({ length: g * g * g }, zufall) }));
  const weich = (t) => t * t * (3 - 2 * t);
  const roh = new Float32Array(N * N * N);
  let min = Infinity;
  let max = -Infinity;
  for (let z = 0; z < N; z += 1) {
    for (let y = 0; y < N; y += 1) {
      for (let x = 0; x < N; x += 1) {
        let summe = 0;
        for (const { g, w, v } of lagen) {
          const fx = (x / N) * g;
          const fy = (y / N) * g;
          const fz = (z / N) * g;
          const x0 = Math.floor(fx);
          const y0 = Math.floor(fy);
          const z0 = Math.floor(fz);
          const tx = weich(fx - x0);
          const ty = weich(fy - y0);
          const tz = weich(fz - z0);
          const at = (i, j, k) => v[(k % g) * g * g + (j % g) * g + (i % g)];
          const a = at(x0, y0, z0) + (at(x0 + 1, y0, z0) - at(x0, y0, z0)) * tx;
          const b = at(x0, y0 + 1, z0) + (at(x0 + 1, y0 + 1, z0) - at(x0, y0 + 1, z0)) * tx;
          const c = at(x0, y0, z0 + 1) + (at(x0 + 1, y0, z0 + 1) - at(x0, y0, z0 + 1)) * tx;
          const d = at(x0, y0 + 1, z0 + 1) + (at(x0 + 1, y0 + 1, z0 + 1) - at(x0, y0 + 1, z0 + 1)) * tx;
          const e = a + (b - a) * ty;
          const f = c + (d - c) * ty;
          summe += (e + (f - e) * tz) * w;
        }
        const i = z * N * N + y * N + x;
        roh[i] = summe;
        if (summe < min) min = summe;
        if (summe > max) max = summe;
      }
    }
  }
  const daten = new Uint8Array(N * N * N);
  for (let i = 0; i < roh.length; i += 1) daten[i] = Math.round(((roh[i] - min) / Math.max(1e-6, max - min)) * 255);
  const t = new THREE.Data3DTexture(daten, N, N, N);
  t.format = THREE.RedFormat;
  t.type = THREE.UnsignedByteType;
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.wrapR = THREE.RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

/**
 * Die gemeinsamen Uniforms (eine Instanz für alle Materialien, die den Nebel abfragen). quellen: die beiden
 * Nebelmaschinen [{x, z}, {x, z}]; mitte/halb: Rechteck der Bank; saal: halbe Maße des Saals (Dunst) — alles in der Lage
 * der Tanzfläche in Ruhe (der Saal steht im Ursprung).
 */
export function nebelUniforms({ quellen, mitte, halb, saal }) {
  return {
    uNebelTex: { value: rauschTextur(32) },
    uNebelZeit: { value: 0 },
    uNebelBank: { value: 0 },
    uNebelDunst: { value: 0 },
    uNebelOben: { value: 1 },
    uNebelAus: { value: 0 },
    uNebelQ: { value: new THREE.Vector4(quellen[0].x, quellen[0].z, quellen[1].x, quellen[1].z) },
    uNebelMitte: { value: new THREE.Vector2(mitte.x, mitte.z) },
    uNebelHalb: { value: new THREE.Vector2(halb.x, halb.z) },
    uNebelSaal: { value: new THREE.Vector2(saal.x, saal.z) },
    uNebelInv: { value: new THREE.Matrix4() },
  };
}

/**
 * GLSL für jeden Shader mit den Uniforms von nebelUniforms: nebelDichte(Weltpunkt) → vec2(Bank, Dunst), beide 0 … etwa
 * 1,4. Die Bank kommt vom Nebelstoß (in der Lage der Tanzfläche — sie kann fliegen und kippen), der Dunst vom Regler
 * „Nebel“ und liegt im ganzen Saal. Das Rauschen (zwei Abrufe der 3D-Textur) nur, wo eins von beiden etwas ist.
 */
export const NEBEL_GLSL = /* glsl */ `
  uniform highp sampler3D uNebelTex;
  uniform float uNebelZeit;
  uniform float uNebelBank;
  uniform float uNebelDunst;
  uniform float uNebelOben;
  uniform float uNebelAus;
  uniform vec4 uNebelQ;
  uniform vec2 uNebelMitte;
  uniform vec2 uNebelHalb;
  uniform vec2 uNebelSaal;
  uniform mat4 uNebelInv;
  float nebelRand(vec2 p, vec2 mitte, vec2 halb, float innen, float aussen) {
    vec2 q = abs(p - mitte) - halb;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    return 1.0 - smoothstep(innen, aussen, d);
  }
  vec2 nebelDichte(vec3 pw) {
    if (uNebelBank + uNebelDunst < 0.001) return vec2(0.0);
    vec3 p = (uNebelInv * vec4(pw, 1.0)).xyz;
    float bank = 0.0;
    if (uNebelBank > 0.001 && p.y > -0.05 && p.y < uNebelOben * 1.35 + 0.3) {
      float r = min(distance(p.xz, uNebelQ.xy), distance(p.xz, uNebelQ.zw));
      bank = uNebelBank * nebelRand(p.xz, uNebelMitte, uNebelHalb, -1.2, 2.2) * (1.0 - smoothstep(uNebelAus - 4.0, uNebelAus, r));
    }
    float dunst = 0.0;
    if (uNebelDunst > 0.001 && pw.y > -0.3) dunst = uNebelDunst * nebelRand(pw.xz, vec2(0.0), uNebelSaal, -1.0, 0.5) * (1.0 - 0.55 * smoothstep(1.0, 7.0, pw.y));
    if (bank + dunst < 0.001) return vec2(0.0);
    vec3 s = p * vec3(0.11, 0.16, 0.11) + vec3(uNebelZeit * 0.021, -uNebelZeit * 0.012, uNebelZeit * 0.015);
    float n1 = texture(uNebelTex, s).r;
    float n2 = texture(uNebelTex, s * 2.9 + vec3(0.37, uNebelZeit * 0.04, 0.11)).r;
    float n = n1 * 0.62 + n2 * 0.38;
    if (bank > 0.0) {
      // die Oberkante wogt (höher, wo das grobe Rauschen hoch ist); oben dünner als am Boden
      float h = max(p.y, 0.0) / max(uNebelOben * (0.7 + 0.6 * n1), 0.2);
      bank *= (1.0 - smoothstep(0.55, 1.0, h)) * (1.3 - 0.7 * min(h, 1.0)) * mix(0.25, 1.35, n);
    }
    return vec2(bank, dunst * mix(0.15, 1.2, n));
  }
`;

/** Strahlen (Laser, Laserkäfig): Zylinder je Instanz; hell = Grundhelligkeit, im Nebel heller (imNebel je Dichte). */
const STRAHL_VERT = /* glsl */ `
  varying vec3 vWelt;
  varying vec3 vFarbe;
  void main() {
    vec4 p = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
    #endif
    vFarbe = vec3(1.0);
    #ifdef USE_INSTANCING_COLOR
      vFarbe = instanceColor;
    #endif
    vec4 w = modelMatrix * p;
    vWelt = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const STRAHL_FRAG = /* glsl */ `
  uniform vec3 uFarbe;
  uniform float uHell;
  uniform float uImNebel;
  uniform float uImDunst;
  varying vec3 vWelt;
  varying vec3 vFarbe;
  ${NEBEL_GLSL}
  void main() {
    vec2 d = nebelDichte(vWelt);
    gl_FragColor = vec4(uFarbe * vFarbe * uHell * (1.0 + uImNebel * d.x + uImDunst * d.y), 1.0);
    #include <colorspace_fragment>
  }
`;

/**
 * Material für Strahlen: additiv, ohne Tiefe schreiben, ohne Tonemapping (wie vorher MeshBasicMaterial mit
 * toneMapped: false). Farbe: uniforms.uFarbe, Helligkeit: uniforms.uHell (vorher opacity).
 */
export function strahlMaterial(U, { farbe = "#ffffff", hell = 1, imNebel = 1.6, imDunst = 0 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uFarbe: { value: new THREE.Color(farbe) }, uHell: { value: hell }, uImNebel: { value: imNebel }, uImDunst: { value: imDunst } },
    vertexShader: STRAHL_VERT,
    fragmentShader: STRAHL_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

// ── Lichtfächer zwischen den Lasern: Dreiecke Quelle → Ende i → Ende i+1, nur im Nebel zu sehen ──
const FAECHER_VERT = /* glsl */ `
  attribute float aLang;
  varying vec3 vWelt;
  varying float vLang;
  void main() {
    vLang = aLang;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWelt = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const FAECHER_FRAG = /* glsl */ `
  uniform vec3 uFarbe;
  uniform float uHell;
  varying vec3 vWelt;
  varying float vLang;
  ${NEBEL_GLSL}
  void main() {
    vec2 d = nebelDichte(vWelt);
    float k = uHell * (d.x + 0.25 * d.y) * (1.0 - 0.85 * vLang) * smoothstep(0.0, 0.05, vLang);
    if (k < 0.0005) discard;
    gl_FragColor = vec4(uFarbe * k, 1.0);
    #include <colorspace_fragment>
  }
`;

/**
 * Bis zu n Fächer-Dreiecke in EINEM Zeichenaufruf. setze(k, quelle, a, b) legt Dreieck k fest; fertig(zahl) zeichnet die
 * ersten `zahl`. Farbe und Helligkeit: mesh.material.uniforms.uFarbe / uHell.
 */
export function baueFaecher(U, gruppe, n) {
  const pos = new Float32Array(n * 9);
  const lang = new Float32Array(n * 3);
  for (let k = 0; k < n; k += 1) lang.set([0, 1, 1], k * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("aLang", new THREE.BufferAttribute(lang, 1));
  geo.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uFarbe: { value: new THREE.Color() }, uHell: { value: 0 } },
    vertexShader: FAECHER_VERT,
    fragmentShader: FAECHER_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  gruppe.add(mesh);
  return {
    mesh,
    setze(k, q, a, b) {
      pos[k * 9] = q.x;
      pos[k * 9 + 1] = q.y;
      pos[k * 9 + 2] = q.z;
      pos[k * 9 + 3] = a.x;
      pos[k * 9 + 4] = a.y;
      pos[k * 9 + 5] = a.z;
      pos[k * 9 + 6] = b.x;
      pos[k * 9 + 7] = b.y;
      pos[k * 9 + 8] = b.z;
    },
    fertig(zahl) {
      geo.setDrawRange(0, zahl * 3);
      geo.attributes.position.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      mesh.removeFromParent();
    },
  };
}

// ── die Bank: Scheiben quer zum Blick ──
const BANK_VERT = /* glsl */ `
  uniform float uNah;
  uniform float uQ;
  uniform float uStufen;
  uniform mat4 uKamWelt;
  varying vec3 vWelt;
  void main() {
    // position.xy: Ecke der Scheibe (−1 … 1), position.z: Nummer der Scheibe (0 = die fernste: zuerst gezeichnet)
    float d = uNah * pow(uQ, uStufen - 1.0 - position.z);
    vec3 v = vec3(position.x * d * 1.05 / projectionMatrix[0][0], position.y * d * 1.05 / projectionMatrix[1][1], -d);
    vWelt = (uKamWelt * vec4(v, 1.0)).xyz;
    gl_Position = projectionMatrix * vec4(v, 1.0);
  }
`;
const BANK_FRAG = /* glsl */ `
  uniform float uQ;
  uniform float uSigma;
  uniform vec3 uKamLokal;
  uniform vec3 uUmgebung;
  uniform vec3 uBodenLicht;
  uniform vec3 uKegelA[KEGEL];
  uniform vec3 uKegelR[KEGEL];
  uniform vec3 uKegelF[KEGEL];
  uniform float uKegelTan;
  varying vec3 vWelt;
  ${NEBEL_GLSL}
  void main() {
    float dichte = nebelDichte(vWelt).x;
    if (dichte < 0.004) discard;
    float s = distance(vWelt, cameraPosition);
    float dicke = s * (uQ - 1.0);
    // endet der Blick in diesem Abschnitt am Boden der Tanzfläche, zählt nur das Stück bis dorthin
    vec3 pl = (uNebelInv * vec4(vWelt, 1.0)).xyz;
    if (pl.y < uKamLokal.y - 1e-4) dicke = clamp(s * (uKamLokal.y / (uKamLokal.y - pl.y) - 1.0), 0.0, dicke);
    // nahe der Kamera dünn (sonst ein Schleier direkt vor dem Auge)
    dichte *= smoothstep(0.2, 1.6, s);
    float a = 1.0 - exp(-dichte * uSigma * dicke);
    if (a < 0.002) discard;
    vec3 licht = uUmgebung + uBodenLicht * exp(-max(pl.y, 0.0) * 0.8);
    for (int k = 0; k < KEGEL; k++) {
      if (dot(uKegelF[k], vec3(1.0)) < 0.001) continue;
      vec3 v = vWelt - uKegelA[k];
      float t = dot(v, uKegelR[k]);
      if (t <= 0.0) continue;
      float rad = t * uKegelTan + 0.05;
      float r = length(v - uKegelR[k] * t);
      if (r >= rad) continue;
      licht += uKegelF[k] * (1.0 - smoothstep(rad * 0.35, rad, r)) / (1.0 + t * 0.07);
    }
    gl_FragColor = vec4(licht, a);
    #include <colorspace_fragment>
  }
`;

/**
 * @param {{ U: object, gruppe: THREE.Object3D, stufen: number, kegel: { o: THREE.Object3D, km: THREE.ShaderMaterial,
 *   kegel: THREE.Object3D }[], kegelTan: number }} o
 *   kegel: die Lichtkegel (Spitze im Ursprung von o, Richtung +z; Farbe und Stärke aus ihrem Material, an, wenn
 *   kegel.visible). stufen: Zahl der Scheiben.
 * → { mesh, update({ lage, umgebung, boden, sigma }), dispose }
 */
export function baueNebelBank({ U, gruppe, stufen = 20, kegel = [], kegelTan = 0.09 }) {
  const K = Math.max(1, kegel.length);
  const pos = new Float32Array(stufen * 4 * 3);
  const idx = [];
  for (let k = 0; k < stufen; k += 1) {
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].forEach(([x, y], j) => pos.set([x, y, k], (k * 4 + j) * 3));
    const b = k * 4;
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...U,
      uNah: { value: 1 },
      uQ: { value: 1.2 },
      uStufen: { value: stufen },
      uKamWelt: { value: new THREE.Matrix4() },
      uKamLokal: { value: new THREE.Vector3() },
      uSigma: { value: 0.07 },
      uUmgebung: { value: new THREE.Color() },
      uBodenLicht: { value: new THREE.Color() },
      uKegelA: { value: Array.from({ length: K }, () => new THREE.Vector3()) },
      uKegelR: { value: Array.from({ length: K }, () => new THREE.Vector3(0, -1, 0)) },
      uKegelF: { value: Array.from({ length: K }, () => new THREE.Vector3()) },
      uKegelTan: { value: kegelTan },
    },
    defines: { KEGEL: K },
    vertexShader: BANK_VERT,
    fragmentShader: BANK_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  // vor allem anderen Durchsichtigen: Laser, Kegel und Schwaden leuchten darüber
  mesh.renderOrder = -1;
  gruppe.add(mesh);

  // Kasten der Bank in Ruhe (Rechteck mit Rand, bis über die höchste Oberkante) — in der Lage der Tanzfläche
  const mitte = U.uNebelMitte.value;
  const halb = U.uNebelHalb.value;
  const ruhe = [];
  for (const x of [mitte.x - halb.x - 2.4, mitte.x + halb.x + 2.4]) for (const y of [0, 7.5]) for (const z of [mitte.y - halb.y - 2.4, mitte.y + halb.y + 2.4]) ruhe.push(new THREE.Vector3(x, y, z));
  const ecken = ruhe.map((e) => e.clone());
  const v = new THREE.Vector3();
  const lageJetzt = new THREE.Matrix4();
  mesh.onBeforeRender = (renderer, scene, camera) => {
    const u = mat.uniforms;
    // Spanne der Bank in diesem Blick: wie weit ihre Ecken vor der Kamera liegen
    let nah = Infinity;
    let fern = -Infinity;
    for (const e of ecken) {
      const d = -v.copy(e).applyMatrix4(camera.matrixWorldInverse).z;
      if (d < nah) nah = d;
      if (d > fern) fern = d;
    }
    nah = Math.max(0.2, nah);
    fern = Math.min(90, fern);
    if (!(fern > nah + 0.2) || !camera.isPerspectiveCamera) {
      u.uNah.value = 1e6; // (hinter der Kamera — oder ein Blick ohne Perspektive: nichts zeichnen)
      return;
    }
    u.uNah.value = nah;
    u.uQ.value = (fern / nah) ** (1 / Math.max(1, stufen - 1));
    u.uKamWelt.value.copy(camera.matrixWorld);
    u.uKamLokal.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(U.uNebelInv.value);
  };

  return {
    mesh,
    /**
     * Jedes Bild, solange die Bank zu sehen ist. lage: Weltmatrix der Tanzfläche; umgebung/boden: Farben (linear) des
     * schwachen Raumlichts und des Lichts von unten aus der Tanzfläche; sigma: wie stark der Nebel abdeckt.
     */
    update({ lage, umgebung, boden, sigma = 0.07 }) {
      const u = mat.uniforms;
      u.uUmgebung.value.copy(umgebung);
      u.uBodenLicht.value.copy(boden);
      u.uSigma.value = sigma;
      lageJetzt.copy(lage);
      for (let i = 0; i < ruhe.length; i += 1) ecken[i].copy(ruhe[i]).applyMatrix4(lageJetzt);
      // Lichtkegel: Spitze und Richtung aus der Lage im Raum (die Matrizen sind vom letzten Bild — die Köpfe drehen
      // langsam, das sieht man nicht)
      kegel.forEach(({ o, km, kegel: k }, i) => {
        const an = k.visible && o.parent?.visible !== false;
        const f = an ? km.uniforms.uOpacity.value * 2.4 : 0;
        const c = km.uniforms.uColor.value;
        u.uKegelF.value[i].set(c.r * f, c.g * f, c.b * f);
        if (!an) return;
        u.uKegelA.value[i].setFromMatrixPosition(o.matrixWorld);
        u.uKegelR.value[i].setFromMatrixColumn(o.matrixWorld, 2).normalize();
      });
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      mesh.removeFromParent();
    },
  };
}
