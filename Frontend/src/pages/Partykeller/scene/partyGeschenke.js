// scene/partyGeschenke.js — Geschenke vom Betreiber (Runde 69, 3.12.2026; Liste: ../teile.js GESCHENKE, Server:
// Backend/partykeller/geschenke.js). Nutzer: „Ich kann als Admin bestimmten Leuten ein ganz spezielles Item/Cosmetic
// geben, was es so sonst gar nicht zu kriegen gibt … muss extrem cool und einzigartig sein + auffallen.“
//
//   geschenk 1   Sternenmantel         Umhang aus Nachthimmel: Nebel ziehen, Sterne funkeln, goldener Saum mit
//                                      Schimmer, Stern als Schließe; beim Gehen rieselt Sternenstaub hinterher
//   geschenk 2   Planetenring          schräger Ring um den Kopf (Bänder, Lücke, kreisende Funken), drei Monde
//                                      mit Schweif auf eigenen Bahnen
//   geschenk 3   Goldene Schallplatte  dreht sich hinter dem Kopf wie ein Heiligenschein, dahinter ein Kranz aus
//                                      Strahlen, Noten steigen auf
//
// Alles leuchtet aus sich selbst (keine neuen Lichter): eigene Programme (ShaderMaterial, ohne Tonemapping) und
// additive Formen. Gerufen aus baueTeile (partyTeile.js) mit dessen Helfern; was dort an der Figur hängt, verschwindet
// beim Umziehen mit ihr. Keine zwei Flächen liegen in derselben Ebene (der Prüfer im Test: flaechenPruefung.js);
// Schweife sind EIN Schlauch (Worldflip/scene/schlauch.js), keine Kugelketten.
//
// Dazu createGeschenkMoment: der Moment des Schenkens für alle im Saal (Lichtkegel, Ring am Boden, aufsteigende
// Funken um die beschenkte Person; Konfetti und Jubel kommen aus saalSzene.js und Keller.jsx).
//
// Maße wie in partyTeile.js: Kopf = Kugel 0,43 (Gesicht nach +z), Körper = Kapsel mit Radius 0,42 (gerades Stück
// ±0,095), die Naht zum Kopf liegt bei y ≈ 0,42.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createSchlauch } from "../../Worldflip/scene/schlauch.js";

const KOPF_R = 0.43;
const RUMPF_R = 0.42;
const RUMPF_GERADE = 0.095;

/** Nummern am Platz „geschenk“ (../teile.js GESCHENKE) */
export const GESCHENK = Object.freeze({ mantel: 1, ring: 2, platte: 3 });

/** Leinwand → Textur (über weg freigegeben); ohne Browser (Tests in Node) null — die Stücke kommen ohne aus. */
function gemalt(b, h, malen, weg) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = b;
  c.height = h;
  malen(c.getContext("2d"), b, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  weg?.(t);
  return t;
}
/** Weicher, runder Lichtpunkt (Sternenstaub, Glanz um Monde und Schließe) */
const lichtPunkt = (weg) =>
  gemalt(64, 64, (x) => {
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.25, "rgba(255,255,255,0.75)");
    gr.addColorStop(0.6, "rgba(255,255,255,0.18)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
  }, weg);

/** Ebener Schnitt durch eine Kugel (Radius u, Mitte bei y = mitteY): vorn auf Höhe yVorn, hinten auf yHinten → Kreis */
function reif(u, mitteY, yVorn, yHinten) {
  const zBei = (y) => Math.sqrt(Math.max(0, u * u - (y - mitteY) ** 2));
  const zv = zBei(yVorn);
  const zh = -zBei(yHinten);
  return { y: (yVorn + yHinten) / 2, z: (zv + zh) / 2, kipp: Math.atan2(yHinten - yVorn, zv - zh), r: Math.hypot(yHinten - yVorn, zv - zh) / 2 };
}

// Rauschen für die Programme (Wert-Rauschen, vier Lagen)
const RAUSCHEN = `
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float rauschen(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * rauschen(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return s;
}
`;

// ── Sternenmantel: Stoff ──
const MANTEL_VERT = `
varying vec2 vUv;
varying float vAussen;
varying vec3 vNorm;
varying vec3 vBlick;
void main() {
  vUv = uv;
  // zeigt die Normale von der Figur weg? (welche Seite außen ist, hängt am Umlauf der Drehform — so ist es egal)
  vAussen = dot(normal, normalize(vec3(position.x, 0.0, position.z) + vec3(1e-5)));
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNorm = normalize(normalMatrix * normal);
  vBlick = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;
const MANTEL_FRAG = `
uniform float uZeit;
uniform float uKick;
varying vec2 vUv;
varying float vAussen;
varying vec3 vNorm;
varying vec3 vBlick;
${RAUSCHEN}
void main() {
  bool aussen = gl_FrontFacing == (vAussen > 0.0);
  // Nebel: zwei Lagen Rauschen, die langsam gegeneinander ziehen
  vec2 p = vec2(vUv.x * 5.0, vUv.y * 2.6);
  float n = fbm(p + vec2(uZeit * 0.04, -uZeit * 0.06));
  float m = fbm(p * 1.9 + n * 1.6 - vec2(uZeit * 0.05, 0.0));
  vec3 farbe = mix(vec3(0.010, 0.012, 0.060), vec3(0.050, 0.016, 0.130), vUv.y);
  vec3 nebel = mix(vec3(0.55, 0.07, 0.62), vec3(0.05, 0.55, 0.85), smoothstep(0.3, 0.7, m));
  farbe += nebel * smoothstep(0.42, 0.85, n * 0.6 + m * 0.6) * 0.8;
  // kleine Sterne: je Zelle höchstens einer, jeder funkelt in eigenem Takt
  vec2 g = vUv * vec2(70.0, 38.0);
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = h21(id);
  float d = length(f - (vec2(h21(id + 1.7), h21(id + 9.2)) - 0.5) * 0.55);
  float funkeln = 0.55 + 0.45 * sin(uZeit * (1.5 + h * 5.0) + h * 40.0);
  farbe += vec3(1.0, 0.95, 0.85) * step(0.78, h) * smoothstep(0.16, 0.02, d) * funkeln * 1.7;
  // wenige große Sterne mit Kreuz
  vec2 g2 = vUv * vec2(16.0, 9.0);
  vec2 id2 = floor(g2);
  float h2 = h21(id2 + 31.0);
  vec2 q = fract(g2) - 0.5 - (vec2(h21(id2 + 4.0), h21(id2 + 8.0)) - 0.5) * 0.5;
  float kreuz = max(0.0, 1.0 - abs(q.x) * 28.0) * max(0.0, 1.0 - abs(q.y) * 4.0) + max(0.0, 1.0 - abs(q.y) * 28.0) * max(0.0, 1.0 - abs(q.x) * 4.0);
  float kern = smoothstep(0.09, 0.0, length(q));
  farbe += vec3(0.85, 0.95, 1.0) * (kreuz * 0.8 + kern * 2.0) * step(0.8, h2) * (0.6 + 0.4 * sin(uZeit * 2.2 + h2 * 20.0));
  // Saum: goldenes Band, über das ein Schimmer läuft
  float saum = smoothstep(0.88, 0.92, vUv.y);
  float schimmer = 0.75 + 0.6 * pow(0.5 + 0.5 * sin(vUv.x * 36.0 - uZeit * 2.6), 6.0);
  farbe = mix(farbe, vec3(1.0, 0.72, 0.22) * schimmer, saum);
  // Kante: der Umriss leuchtet leicht violett (hebt ihn im dunklen Saal vom Hintergrund ab)
  float rand = pow(1.0 - abs(dot(vNorm, vBlick)), 2.5);
  farbe += vec3(0.35, 0.25, 0.9) * rand * 0.6 * (1.0 - saum);
  if (!aussen) farbe = farbe * 0.55 + vec3(0.05, 0.015, 0.09); // Futter
  farbe *= 1.0 + uKick * 0.3;
  gl_FragColor = vec4(farbe, 1.0);
  #include <colorspace_fragment>
}
`;

const MANTEL_VORN = 0.4; // so weit (Bogenmaß) reicht der Mantel auf jeder Seite nach vorn

// ── Planetenring ──
const RING_INNEN = 0.6;
const RING_AUSSEN = 0.94;
const RING_VERT = `
varying vec2 vP;
void main() {
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const RING_FRAG = `
uniform float uZeit;
uniform float uKick;
varying vec2 vP;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  float r = (length(vP) - ${RING_INNEN.toFixed(2)}) / ${(RING_AUSSEN - RING_INNEN).toFixed(2)};
  float a = atan(vP.y, vP.x);
  // Bänder wie bei einem echten Ringplaneten, innen pfirsich, Mitte rosa, außen eisblau
  float baender = 0.55 + 0.25 * sin(r * 38.0) + 0.2 * sin(r * 91.0 + 1.3);
  vec3 farbe = mix(mix(vec3(1.0, 0.62, 0.32), vec3(0.95, 0.42, 0.85), smoothstep(0.15, 0.55, r)), vec3(0.35, 0.85, 1.0), smoothstep(0.62, 0.95, r)) * baender;
  float alpha = (0.5 + 0.4 * baender) * smoothstep(0.0, 0.06, r) * smoothstep(1.0, 0.93, r);
  alpha *= smoothstep(0.025, 0.05, abs(r - 0.68)); // die Lücke
  // Funken laufen um den Ring
  float u = fract((a + uZeit * 0.45) / 6.28318) * 56.0;
  vec2 z = vec2(u, r * 5.0);
  vec2 id = floor(z);
  float h = h21(id);
  float d = length(fract(z) - 0.5 - (vec2(h21(id + 3.0), h21(id + 5.0)) - 0.5) * 0.5);
  float funke = step(0.7, h) * smoothstep(0.22, 0.0, d) * (0.5 + 0.5 * sin(uZeit * (3.0 + h * 4.0) + h * 30.0));
  farbe = farbe * (1.0 + uKick * 0.5) + vec3(1.0) * funke * 1.6;
  gl_FragColor = vec4(farbe, max(alpha, funke * 0.9));
  #include <colorspace_fragment>
}
`;
/** Monde: Bahn-Radius, Neigung (x, z), Tempo (rad/s, Vorzeichen = Richtung), Größe, Farbe */
const MONDE = [
  { r: 1.0, kx: 0.5, kz: -0.2, tempo: 1.5, gross: 0.065, farbe: "#8ff4ff" },
  { r: 1.1, kx: -0.35, kz: 0.45, tempo: -1.05, gross: 0.08, farbe: "#ff8a3a" },
  { r: 1.2, kx: 0.15, kz: 0.75, tempo: 0.75, gross: 0.055, farbe: "#ff6fd8" },
];
const SCHWEIF_BOGEN = 0.9; // so lang ist der Schweif (Bogenmaß der Bahn)

// ── Schallplatte ──
const PLATTE_R = 0.5;
const PLATTE_DICK = 0.024;

/** Der Kranz aus Strahlen hinter der Platte: n Dreiecke, innen hell, außen klar (zum additiven Zeichnen). */
function strahlenKranz(n, r0, rLang, rKurz, breit, farbe) {
  const pos = [];
  const col = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const r1 = i % 2 ? rKurz : rLang;
    pos.push(Math.cos(a - breit) * r0, Math.sin(a - breit) * r0, 0, Math.cos(a + breit) * r0, Math.sin(a + breit) * r0, 0, Math.cos(a) * r1, Math.sin(a) * r1, 0);
    col.push(farbe.r, farbe.g, farbe.b, farbe.r, farbe.g, farbe.b, 0, 0, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
/** Zwei gegenüberliegende Glanz-Keile auf der Platte (bleiben stehen, während sie sich dreht — wie Licht auf Vinyl) */
function glanzKeile(r) {
  const a = new THREE.CircleGeometry(r, 10, 0.5, 0.32);
  const b = new THREE.CircleGeometry(r, 10, 0.5 + Math.PI, 0.32);
  const g = mergeGeometries([a, b], false);
  a.dispose();
  b.dispose();
  return g;
}

/**
 * Baut das Geschenk am Platz „geschenk“ (falls eins gewählt ist). h: die Helfer aus baueTeile (partyTeile.js).
 * Vor dem Bau ruft baueTeile ohneUnterGeschenk (der Sternenmantel ersetzt Rückenstücke).
 */
export function baueGeschenkTeile(h) {
  const { teile, K, R, std, leucht, gold, teil, gruppe, kugel, laeufe, weg, dinge, geos, mats } = h;
  const nr = teile.geschenk;
  if (!nr) return;

  if (nr === GESCHENK.mantel) {
    // ── Sternenmantel ── Länger und weiter als der Königsumhang (Treue-Stück), dafür ohne Pelz: der Himmel selbst ist
    // der Stoff. Kragen aus Gold, vorn ein leuchtender Stern als Schließe.
    const g = gruppe(R, 0, 0.4, 0);
    const profil = [[0.3, 0.0], [0.41, -0.08], [0.5, -0.25], [0.55, -0.45], [0.59, -0.7], [0.64, -0.92], [0.69, -1.1], [0.73, -1.22]].map(([x, y]) => new THREE.Vector2(x, y));
    const stoff = new THREE.ShaderMaterial({
      uniforms: { uZeit: { value: 0 }, uKick: { value: 0 } },
      vertexShader: MANTEL_VERT,
      fragmentShader: MANTEL_FRAG,
      side: THREE.DoubleSide,
    });
    mats.add(stoff);
    // (reicht vorn ein Stück um die Seiten herum: auch von vorn sieht man links und rechts den Himmel)
    teil(new THREE.LatheGeometry(profil, 44, Math.PI / 2 - MANTEL_VORN, Math.PI + 2 * MANTEL_VORN), stoff, g);
    // Kragen: goldener Reif auf den Schultern (liegt auf der oberen Halbkugel des Körpers)
    const k = reif(RUMPF_R + 0.045, RUMPF_GERADE, 0.2, 0.36);
    const kg = gruppe(R, 0, k.y, k.z);
    kg.rotation.x = k.kipp;
    teil(new THREE.TorusGeometry(k.r, 0.045, 10, 36), gold(), kg).rotation.x = Math.PI / 2;
    // Schließe: fünfzackiger Stern, 1 cm vor dem Reif, mit weichem Glanz dahinter
    const form = new THREE.Shape();
    for (let i = 0; i < 10; i += 1) {
      const w = Math.PI / 2 + (i / 10) * Math.PI * 2;
      const rr = i % 2 ? 0.032 : 0.078;
      if (i) form.lineTo(Math.cos(w) * rr, Math.sin(w) * rr);
      else form.moveTo(Math.cos(w) * rr, Math.sin(w) * rr);
    }
    const sternGeo = new THREE.ExtrudeGeometry(form, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 1 });
    sternGeo.center();
    const stern = teil(sternGeo, leucht("#fff0b3"), kg, 0, 0, k.r + 0.045 + 0.025);
    stern.castShadow = false;
    const punktTex = lichtPunkt(weg);
    const glanzMat = new THREE.SpriteMaterial({ map: punktTex, color: "#ffd36b", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    mats.add(glanzMat);
    const glanz = new THREE.Sprite(glanzMat);
    glanz.position.set(0, 0, k.r + 0.045 + 0.05);
    glanz.scale.setScalar(0.32);
    kg.add(glanz);

    // Sternenstaub: rieselt vom Saum und bleibt in der Luft stehen, während man weitergeht — deshalb hängt er nicht an
    // der Figur, sondern im Raum (an der Wurzel der Szene, sobald die Figur dort steht; mit ihr unsichtbar)
    const N = 60;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const staubGeo = new THREE.BufferGeometry();
    staubGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    staubGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geos.add(staubGeo);
    const staubMat = new THREE.PointsMaterial({ size: 0.09, map: punktTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true });
    mats.add(staubMat);
    const staub = new THREE.Points(staubGeo, staubMat);
    staub.frustumCulled = false;
    dinge.push(staub); // (beim Umziehen: removeFromParent, egal wo er hängt)
    const STAUB_FARBEN = ["#ffffff", "#9fe8ff", "#ffb3f0", "#ffe08a"].map((c) => new THREE.Color(c));
    const korn = Array.from({ length: N }, (_, i) => ({ t0: -99, leben: 1, v: new THREE.Vector3(), farbe: STAUB_FARBEN[i % STAUB_FARBEN.length] }));
    let naechstes = 0;
    let quelle = 0;
    let bilder = 0;
    const ort = new THREE.Vector3();
    let wehen = 0;
    laeufe.push((time, dt, ctx) => {
      stoff.uniforms.uZeit.value = time;
      stoff.uniforms.uKick.value = ctx.kick || 0;
      wehen += ((ctx.geht ? 0.32 : 0.03) - wehen) * Math.min(1, dt * 3);
      g.rotation.x = wehen + Math.sin(time * 2.1) * 0.02 + (ctx.kick || 0) * 0.035;
      glanz.scale.setScalar(0.28 + Math.sin(time * 3.1) * 0.04 + (ctx.kick || 0) * 0.08);
      // Staub an die Wurzel hängen und mit der Figur ein- und ausblenden
      let wurzel = R;
      let sicht = true;
      for (let o = R; o; o = o.parent) {
        if (!o.visible) sicht = false;
        wurzel = o;
      }
      if (wurzel.isScene && staub.parent !== wurzel) wurzel.add(staub);
      staub.visible = sicht && staub.parent === wurzel;
      if (!staub.visible) return;
      bilder += 1;
      // neue Körner vom unteren Teil des Mantels (erst ab dem dritten Bild: vorher steht die Figur noch im Ursprung)
      quelle += (bilder > 2 ? (ctx.geht ? 28 : 12) : 0) * dt;
      while (quelle >= 1) {
        quelle -= 1;
        const i = naechstes;
        naechstes = (naechstes + 1) % N;
        const kk = korn[i];
        const w = Math.PI / 2 - MANTEL_VORN + 0.05 + Math.random() * (Math.PI + 2 * MANTEL_VORN - 0.1);
        const y = -0.5 - Math.random() * 0.7;
        const rr = 0.56 + (-y - 0.5) * 0.2 + 0.02;
        ort.set(Math.sin(w) * rr, y, Math.cos(w) * rr).applyMatrix4(g.matrixWorld);
        pos.set([ort.x, ort.y, ort.z], i * 3);
        kk.v.set((Math.random() - 0.5) * 0.3, 0.1 + Math.random() * 0.2, (Math.random() - 0.5) * 0.3);
        kk.t0 = time;
        kk.leben = 1.4 + Math.random() * 0.8;
      }
      for (let i = 0; i < N; i += 1) {
        const kk = korn[i];
        const alter = time - kk.t0;
        const o = i * 3;
        if (alter < 0 || alter > kk.leben) {
          col[o] = col[o + 1] = col[o + 2] = 0;
          continue;
        }
        pos[o] += kk.v.x * dt;
        pos[o + 1] += kk.v.y * dt;
        pos[o + 2] += kk.v.z * dt;
        kk.v.multiplyScalar(Math.max(0, 1 - dt * 0.8));
        const hell = Math.sin((alter / kk.leben) * Math.PI) * (0.65 + 0.35 * Math.sin(time * 9 + i * 1.7));
        col[o] = kk.farbe.r * hell;
        col[o + 1] = kk.farbe.g * hell;
        col[o + 2] = kk.farbe.b * hell;
      }
      staubGeo.attributes.position.needsUpdate = true;
      staubGeo.attributes.color.needsUpdate = true;
    });
    return;
  }

  if (nr === GESCHENK.ring) {
    // ── Planetenring ── Der Ring sitzt über der Stirn (vorn hoch, hinten tief), damit er das Gesicht nicht kreuzt
    const pg = gruppe(K, 0, 0.22, 0);
    pg.rotation.set(-0.25, 0, 0.3);
    const ringMat = new THREE.ShaderMaterial({
      uniforms: { uZeit: { value: 0 }, uKick: { value: 0 } },
      vertexShader: RING_VERT,
      fragmentShader: RING_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    mats.add(ringMat);
    const ring = teil(new THREE.RingGeometry(RING_INNEN, RING_AUSSEN, 128, 2), ringMat, pg);
    ring.rotation.x = -Math.PI / 2;
    ring.castShadow = false;
    // Monde auf eigenen Bahnen um den Kopf, jeder mit Schweif und Glanz
    const punktTex = lichtPunkt(weg);
    const monde = MONDE.map((m, i) => {
      const bahn = gruppe(K, 0, 0.12, 0);
      bahn.rotation.set(m.kx, 0, m.kz);
      const dreh = new THREE.Group();
      dreh.rotation.y = i * 2.1;
      bahn.add(dreh);
      const farbe = new THREE.Color(m.farbe);
      const mond = teil(kugel(m.gross, 16), leucht(m.farbe), dreh, m.r, 0, 0);
      mond.castShadow = false;
      const glanzMat = new THREE.SpriteMaterial({ map: punktTex, color: m.farbe, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      mats.add(glanzMat);
      const glanz = new THREE.Sprite(glanzMat);
      glanz.position.set(m.r, 0, 0);
      glanz.scale.setScalar(m.gross * 5);
      dreh.add(glanz);
      // Schweif: ein Schlauch auf der Bahn hinter dem Mond, zur Spitze dünner und dunkler (additiv: dunkel = klar)
      const schweifMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      mats.add(schweifMat);
      const PUNKTE = 22;
      const schweif = createSchlauch({ punkte: PUNKTE, radius: (k) => m.gross * 0.7 * (1 - k * 0.85), rund: 6, material: schweifMat, farbe: (k) => farbe.clone().multiplyScalar(0.9 * (1 - k) ** 2) });
      const seite = Math.sign(m.tempo); // (der Mond läuft bei positivem Tempo nach −z, der Schweif liegt dahinter)
      schweif.setze(Array.from({ length: PUNKTE }, (_, k) => {
        const w = seite * (k / (PUNKTE - 1)) * SCHWEIF_BOGEN;
        return new THREE.Vector3(Math.cos(w) * m.r, 0, Math.sin(w) * m.r);
      }));
      geos.add(schweif.mesh.geometry);
      dreh.add(schweif.mesh);
      return { dreh, mond, glanz, m };
    });
    laeufe.push((time, dt, ctx) => {
      const kick = ctx.kick || 0;
      ringMat.uniforms.uZeit.value = time;
      ringMat.uniforms.uKick.value = kick;
      for (const x of monde) {
        x.dreh.rotation.y += x.m.tempo * dt;
        x.mond.scale.setScalar(1 + kick * 0.3);
        x.glanz.scale.setScalar(x.m.gross * (5 + Math.sin(time * 4 + x.m.r * 9) * 0.6 + kick * 2));
      }
    });
    return;
  }

  if (nr === GESCHENK.platte) {
    // ── Goldene Schallplatte ── hinter dem Kopf, 18 cm Luft bis zum Hinterkopf; von vorn sieht man den goldenen Rand
    // und die Strahlen um den Kopf, von hinten die ganze Platte mit Etikett
    const pl = gruppe(K, 0, 0.1, -(KOPF_R + 0.19 + PLATTE_DICK / 2));
    const dreh = new THREE.Group();
    pl.add(dreh);
    const rillen = gemalt(512, 512, (x, b) => {
      const m = b / 2;
      const gr = x.createRadialGradient(m, m, 0, m, m, m);
      gr.addColorStop(0, "#fff4c2");
      gr.addColorStop(0.5, "#f2c14e");
      gr.addColorStop(1, "#b8861b");
      x.fillStyle = gr;
      x.fillRect(0, 0, b, b);
      // Rillen: feine Kreise, abwechselnd dunkel und hell; dazwischen zwei glatte Bänder (Pausen zwischen Liedern)
      for (let r = 0.37; r < 0.985; r += 0.0085) {
        if (Math.abs(r - 0.6) < 0.012 || Math.abs(r - 0.8) < 0.012) continue;
        x.strokeStyle = Math.round(r / 0.0085) % 2 ? "rgba(90,55,0,0.38)" : "rgba(255,240,190,0.3)";
        x.lineWidth = 1.3;
        x.beginPath();
        x.arc(m, m, r * m, 0, Math.PI * 2);
        x.stroke();
      }
      // Etikett: tiefes Violett mit goldener Schrift
      x.fillStyle = "#2a0b47";
      x.beginPath();
      x.arc(m, m, 0.34 * m, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = "#f2c14e";
      x.lineWidth = 4;
      x.beginPath();
      x.arc(m, m, 0.31 * m, 0, Math.PI * 2);
      x.stroke();
      x.fillStyle = "#ffd86b";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.font = "bold 34px sans-serif";
      x.fillText("PARTY", m, m - 0.15 * m);
      x.fillText("KELLER", m, m + 0.15 * m);
      x.font = "bold 18px sans-serif";
      x.fillText("★ GOLD ★", m, m + 0.25 * m);
      x.fillStyle = "#120612";
      x.beginPath();
      x.arc(m, m, 0.03 * m, 0, Math.PI * 2);
      x.fill();
    }, weg);
    const deckel = rillen ? std("#ffffff", { map: rillen, emissive: "#ffffff", emissiveMap: rillen, emissiveIntensity: 0.75, metalness: 0.5, roughness: 0.32 }) : gold();
    const scheibeGeo = new THREE.CylinderGeometry(PLATTE_R, PLATTE_R, PLATTE_DICK, 72, 1);
    scheibeGeo.rotateX(Math.PI / 2); // Achse nach z: die Platte steht hinter dem Kopf
    const scheibe = teil(scheibeGeo, [gold(), deckel, deckel], dreh);
    scheibe.castShadow = false;
    // Glanz-Keile vorn und hinten, 7 mm vor der Fläche
    const glanzMat = leucht("#fff6da", { transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const glanzVorn = teil(glanzKeile(PLATTE_R * 0.94), glanzMat, pl, 0, 0, PLATTE_DICK / 2 + 0.007);
    const glanzHinten = teil(glanzKeile(PLATTE_R * 0.94), glanzMat, pl, 0, 0, -PLATTE_DICK / 2 - 0.007);
    glanzVorn.castShadow = glanzHinten.castShadow = false;
    // Strahlenkranz 3 cm hinter der Platte (dreht sich langsam gegenläufig, pocht im Takt)
    const strahlenMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
    mats.add(strahlenMat);
    const strahlen = teil(strahlenKranz(18, PLATTE_R * 0.96, 0.98, 0.8, 0.075, new THREE.Color(1.0, 0.78, 0.32)), strahlenMat, pl, 0, 0, -PLATTE_DICK / 2 - 0.03);
    strahlen.castShadow = false;
    // Noten steigen vom Rand auf und verblassen
    const noten = ["♪", "♫", "♪", "♫"].map((zeichen, i) => {
      const tex = gemalt(128, 128, (x) => {
        x.fillStyle = "#ffd86b";
        x.textAlign = "center";
        x.textBaseline = "middle";
        x.font = "bold 96px serif";
        x.fillText(zeichen, 64, 70);
      }, weg);
      const mat = new THREE.SpriteMaterial({ map: tex, color: "#ffe39a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      mats.add(mat);
      const s = new THREE.Sprite(mat);
      pl.add(s);
      return { s, mat, versatz: i / 4, seite: i % 2 ? 1 : -1 };
    });
    laeufe.push((time, dt, ctx) => {
      const kick = ctx.kick || 0;
      dreh.rotation.z -= 3.49 * dt; // 33⅓ Umdrehungen in der Minute
      dreh.scale.setScalar(1 + kick * 0.04);
      strahlen.rotation.z += 0.35 * dt;
      strahlen.scale.setScalar(1 + kick * 0.12 + Math.sin(time * 1.7) * 0.03);
      glanzVorn.rotation.z = glanzHinten.rotation.z = Math.sin(time * 0.7) * 0.15;
      for (const n of noten) {
        const t = (time / 2.6 + n.versatz) % 1;
        const w = Math.PI / 2 + n.seite * (0.75 + n.versatz * 0.6);
        n.s.position.set(Math.cos(w) * (PLATTE_R + 0.06) + n.seite * t * 0.18, Math.sin(w) * (PLATTE_R + 0.06) + t * 0.55, 0.05);
        n.s.scale.setScalar(0.13 + t * 0.06);
        n.mat.opacity = Math.sin(t * Math.PI);
      }
    });
  }
}

/**
 * Der Sternenmantel ersetzt Umhang, Schwanz, Flügel und Rucksack (sie stäken durch ihn hindurch). → der Satz, mit dem
 * baueTeile baut; vorab: beim Vorab-Übersetzen alles bauen (dort soll jedes Stück einmal vorkommen).
 */
export function ohneUnterGeschenk(teile, vorab = false) {
  if (vorab || teile?.geschenk !== GESCHENK.mantel || (!teile.ruecken && !teile.fluegel)) return teile;
  return { ...teile, ruecken: 0, fluegel: 0 };
}

// ── Der Moment des Schenkens ───────────────────────────────────────────────────────────────────────────────────────
const MOMENT_S = 7.2; // so lange steht der Lichtkegel
const KEGEL_HOCH = 4.2;
const KEGEL_VERT = `
varying vec3 vP;
varying vec3 vNorm;
varying vec3 vBlick;
void main() {
  vP = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNorm = normalize(normalMatrix * normal);
  vBlick = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;
const KEGEL_FRAG = `
uniform float uZeit;
uniform float uHell;
varying vec3 vP;
varying vec3 vNorm;
varying vec3 vBlick;
void main() {
  float y = clamp(vP.y / ${KEGEL_HOCH.toFixed(1)}, 0.0, 1.0);
  float hell = pow(1.0 - y, 1.6) * smoothstep(0.0, 0.04, y);
  float streifen = 0.65 + 0.35 * sin(atan(vP.z, vP.x) * 9.0 + uZeit * 1.5 + y * 3.0);
  float kante = pow(abs(dot(vNorm, vBlick)), 1.5);
  gl_FragColor = vec4(vec3(1.0, 0.86, 0.55) * hell * streifen * kante * 0.6 * uHell, 1.0);
  #include <colorspace_fragment>
}
`;
const BODEN_VERT = `
varying vec2 vP;
void main() {
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const BODEN_FRAG = `
uniform float uZeit;
uniform float uHell;
varying vec2 vP;
void main() {
  float r = length(vP);
  float a = atan(vP.y, vP.x);
  float band = smoothstep(0.75, 0.95, r) * smoothstep(1.3, 1.12, r);
  float striche = 0.55 + 0.45 * step(0.0, sin(a * 18.0 - uZeit * 3.0));
  gl_FragColor = vec4(vec3(1.0, 0.8, 0.4) * band * striche * 0.9 * uHell, 1.0);
  #include <colorspace_fragment>
}
`;
const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Der Moment, wenn der Betreiber jemandem ein Geschenk macht: Lichtkegel von oben, ein Ring am Boden und Funken, die
 * um die Person aufsteigen — gut sieben Sekunden, er folgt ihr, wenn sie sich bewegt. Immer nur einer (ein neuer löst
 * den alten ab). → { start(id, time), update(time, ortVon), dispose }
 * ortVon(id) → { x, y, z, zeigen } (Halter der Figur; zeigen: ist sie gerade zu sehen) oder null (dann ist er vorbei)
 */
export function createGeschenkMoment(scene, { low = false } = {}) {
  const g = new THREE.Group();
  g.visible = false;
  scene.add(g);
  const kegelGeo = new THREE.CylinderGeometry(0.45, 1.25, KEGEL_HOCH, 40, 1, true);
  kegelGeo.translate(0, KEGEL_HOCH / 2, 0);
  const kegelMat = new THREE.ShaderMaterial({ uniforms: { uZeit: { value: 0 }, uHell: { value: 0 } }, vertexShader: KEGEL_VERT, fragmentShader: KEGEL_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const kegel = new THREE.Mesh(kegelGeo, kegelMat);
  g.add(kegel);
  // Ring 3,5 cm über dem Boden (nicht in seiner Ebene)
  const bodenGeo = new THREE.RingGeometry(0.75, 1.3, 72, 1);
  const bodenMat = new THREE.ShaderMaterial({ uniforms: { uZeit: { value: 0 }, uHell: { value: 0 } }, vertexShader: BODEN_VERT, fragmentShader: BODEN_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const boden = new THREE.Mesh(bodenGeo, bodenMat);
  boden.rotation.x = -Math.PI / 2;
  boden.position.y = 0.035;
  g.add(boden);
  // Funken: Bahnen aus der Zeit (Schraube nach oben), ein Zeichenaufruf
  const N = low ? 40 : 90;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const funkenGeo = new THREE.BufferGeometry();
  funkenGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  funkenGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const punktTex = lichtPunkt(null);
  const funkenMat = new THREE.PointsMaterial({ size: 0.11, map: punktTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const funken = new THREE.Points(funkenGeo, funkenMat);
  funken.frustumCulled = false;
  g.add(funken);
  const FARBEN = ["#fff3c4", "#ffd36b", "#ffffff", "#ffb3f0"].map((c) => new THREE.Color(c));
  const zufall = (n) => {
    const s = Math.sin(n * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
  let id = null;
  let t0 = 0;
  return {
    start(neu, time) {
      id = neu;
      t0 = time;
    },
    update(time, ortVon) {
      if (id === null) return;
      const t = time - t0;
      const o = ortVon(id);
      if (!o || t > MOMENT_S || t < 0) {
        id = null;
        g.visible = false;
        return;
      }
      g.visible = o.zeigen !== false;
      if (!g.visible) return;
      g.position.set(o.x, o.y, o.z);
      const hell = smooth(0, 0.45, t) * (1 - smooth(MOMENT_S - 1.6, MOMENT_S, t));
      kegelMat.uniforms.uZeit.value = time;
      kegelMat.uniforms.uHell.value = hell;
      bodenMat.uniforms.uZeit.value = time;
      bodenMat.uniforms.uHell.value = hell;
      for (let i = 0; i < N; i += 1) {
        const phase = (t * 0.38 + zufall(i + 1)) % 1;
        const w = i * 2.399 + t * (1.4 + (i % 3) * 0.45);
        const r = (0.35 + 0.8 * zufall(i + 7)) * (1 - phase * 0.45);
        const o3 = i * 3;
        pos[o3] = Math.cos(w) * r;
        pos[o3 + 1] = 0.1 + phase * (KEGEL_HOCH - 0.6);
        pos[o3 + 2] = Math.sin(w) * r;
        const c = FARBEN[i % FARBEN.length];
        const k = hell * Math.sin(phase * Math.PI) * (0.6 + 0.4 * Math.sin(time * 11 + i));
        col[o3] = c.r * k;
        col[o3 + 1] = c.g * k;
        col[o3 + 2] = c.b * k;
      }
      funkenGeo.attributes.position.needsUpdate = true;
      funkenGeo.attributes.color.needsUpdate = true;
    },
    dispose() {
      g.removeFromParent();
      for (const x of [kegelGeo, kegelMat, bodenGeo, bodenMat, funkenGeo, funkenMat]) x.dispose();
      punktTex?.dispose();
    },
  };
}
