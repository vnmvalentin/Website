// scene/wetter3d.js — Regen um die Kamera und Blitze über der Stadt (seit 27.11.2026, ../wetter.js). Die Wolkendecke
// gehört zum Himmel (scene/dach.js wetter).
//
// Regen: Striche in einer Kiste um die Kamera, ein Zeichenaufruf. Wo ein Tropfen gerade ist, rechnet die Grafikkarte
// aus seiner Zufallszahl und der Zeit — jedes Bild kostet in JavaScript nichts. Die Tropfen sind an die Welt gebunden
// (nicht an die Kamera): Wer läuft, läuft durch den Regen. Die Kiste wandert mit, Tropfen, die hinten hinausfallen,
// kommen vorn wieder herein. Wie dicht es regnet, blendet Tropfen aus (je Tropfen eine Schwelle).
//
// Blitze: gezackte Bahnen aus scene/blitze.js, dick und weit weg (180–340 m), von den Wolken bis auf die Dächer.
// Keine Lichter (feste Zahl): Was hell wird, sind die Wolken (dach.wetter) und das Grundlicht (saal.update blitzHell).
//
// Schnee (seit Runde 69, im Dezember statt Regen — ../festtage.js festWetter): Punkte in einer Kiste um die Kamera wie
// beim Regen, ein Zeichenaufruf, gerechnet auf der Grafikkarte. Flocken fallen langsam (gut 1 m/s), treiben im Wind und
// taumeln; wie dicht es schneit, blendet Flocken aus.
import * as THREE from "three";
import { baueBlitze } from "./blitze.js";

const BOX = new THREE.Vector3(34, 20, 34); // Kiste um die Kamera, in der es regnet (Meter)
const FALL = new THREE.Vector3(1.4, -11.5, 0.7); // Tropfen fallen mit 11,5 m/s, leicht schräg im Wind
const SCHNEE_BOX = new THREE.Vector3(30, 16, 30); // Kiste um die Kamera, in der es schneit (Meter)

/** @param {{ scene: THREE.Scene, low?: boolean }} o → { regen, blitze, update(dt, time, o), dispose } */
export function baueWetter({ scene, low = false }) {
  const N = low ? 700 : 2200;
  const seed = new Float32Array(N * 2 * 3);
  const ende = new Float32Array(N * 2);
  for (let i = 0; i < N; i += 1) {
    const s = [Math.random(), Math.random(), Math.random()];
    for (let j = 0; j < 2; j += 1) {
      seed.set(s, (i * 2 + j) * 3);
      ende[i * 2 + j] = j;
    }
  }
  const geo = new THREE.BufferGeometry();
  // (die Lage rechnet der Shader; position braucht three.js trotzdem — für die Zahl der Punkte)
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3));
  geo.setAttribute("seed", new THREE.BufferAttribute(seed, 3));
  geo.setAttribute("ende", new THREE.BufferAttribute(ende, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uZeit: { value: 0 },
      uKam: { value: new THREE.Vector3() },
      uBox: { value: BOX.clone() },
      uFall: { value: FALL.clone() },
      uDichte: { value: 0 },
      uHell: { value: 0 },
    },
    vertexShader: `
      attribute vec3 seed;
      attribute float ende;
      uniform float uZeit;
      uniform vec3 uKam;
      uniform vec3 uBox;
      uniform vec3 uFall;
      uniform float uDichte;
      varying float vA;
      void main() {
        // jeder Tropfen fällt etwas anders schnell; die Kiste wandert mit der Kamera, der Tropfen nicht
        vec3 p = seed * uBox + uFall * uZeit * (0.85 + 0.3 * seed.y);
        p = uKam + mod(p - uKam + 0.5 * uBox, uBox) - 0.5 * uBox;
        p -= normalize(uFall) * 0.6 * ende;
        float an = step(seed.z, uDichte);
        // nah an der Kamera und oben in der Kiste blasser (sonst Striche quer durchs Bild)
        float nah = smoothstep(0.6, 2.5, distance(p, uKam));
        vA = an * nah * (1.0 - 0.75 * ende);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uHell;
      varying float vA;
      void main() {
        if (vA < 0.01) discard;
        gl_FragColor = vec4(vec3(0.72, 0.78, 0.9) * (1.0 + 1.6 * uHell), vA * 0.42);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const regen = new THREE.LineSegments(geo, mat);
  regen.frustumCulled = false;
  scene.add(regen);
  // Schnee: position = Zufallslage in der Kiste (0…1), zufall = Schwelle für die Dichte und Größe der Flocke
  const NS = low ? 600 : 1800;
  const schneeGeo = new THREE.BufferGeometry();
  const lageS = new Float32Array(NS * 3);
  const zufallS = new Float32Array(NS);
  for (let i = 0; i < NS; i += 1) {
    lageS.set([Math.random(), Math.random(), Math.random()], i * 3);
    zufallS[i] = Math.random();
  }
  schneeGeo.setAttribute("position", new THREE.BufferAttribute(lageS, 3));
  schneeGeo.setAttribute("zufall", new THREE.BufferAttribute(zufallS, 1));
  const schneeMat = new THREE.ShaderMaterial({
    uniforms: {
      uZeit: { value: 0 },
      uKam: { value: new THREE.Vector3() },
      uBox: { value: SCHNEE_BOX.clone() },
      uDichte: { value: 0 },
      uPx: { value: 540 },
    },
    vertexShader: `
      attribute float zufall;
      uniform float uZeit;
      uniform vec3 uKam;
      uniform vec3 uBox;
      uniform float uDichte;
      uniform float uPx;
      varying float vA;
      void main() {
        vec3 s = position;
        float fall = 0.8 + 0.6 * s.y;
        vec3 p = s * uBox + vec3(0.45 * uZeit, -fall * uZeit, 0.2 * uZeit);
        p.x += 0.4 * sin(uZeit * (0.5 + zufall) + s.z * 40.0);
        p.z += 0.4 * cos(uZeit * (0.4 + 0.8 * zufall) + s.x * 40.0);
        p = uKam + mod(p - uKam + 0.5 * uBox, uBox) - 0.5 * uBox;
        float an = step(zufall, uDichte);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float d = max(-mv.z, 0.05);
        // nah an der Kamera blasser (keine Flecken quer durchs Bild), am Rand der Kiste ausblenden (kein Rand sichtbar)
        vA = an * smoothstep(0.35, 1.3, d) * (1.0 - smoothstep(0.38, 0.5, max(abs(p.x - uKam.x) / uBox.x, max(abs(p.y - uKam.y) / uBox.y, abs(p.z - uKam.z) / uBox.z))));
        gl_PointSize = an * min(uPx * projectionMatrix[1][1] * (0.04 + 0.035 * zufall) / d, 22.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vA;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float r = dot(q, q) * 4.0;
        if (r > 1.0 || vA < 0.01) discard;
        gl_FragColor = vec4(vec3(0.86, 0.9, 0.97), vA * (1.0 - r * r) * 0.85);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const schnee = new THREE.Points(schneeGeo, schneeMat);
  schnee.frustumCulled = false;
  schnee.visible = false;
  scene.add(schnee);
  // dicke, weite Blitze (weiter weg als die des Lichtgewitters im Saal)
  // (zuerst 1,1 m dick und 0,3 s: aus 200–340 m kaum zu sehen)
  const blitze = baueBlitze(scene, { zahl: 3, glieder: 16, dick: 2.4 });
  const von = new THREE.Vector3();
  const nach = new THREE.Vector3();

  return {
    regen,
    schnee,
    blitze,
    /** Ein Blitz schlägt ein: bei (x, z) in der Stadt, Stärke 0…1. */
    schlag(x, z, stark = 1) {
      von.set(x + (Math.random() - 0.5) * 60, 150 + Math.random() * 50, z + (Math.random() - 0.5) * 60);
      nach.set(x, 6 + Math.random() * 20, z);
      blitze.schlag(von, nach, "#e6eeff", 0.34 + 0.18 * stark, 0.09, 2.4 * stark, 1.0);
    },
    /**
     * Jedes Bild. dichte 0…1 (0: kein Regen zu sehen, z. B. drinnen), schnee 0…1 (ebenso), kamera: Stelle der
     * Kamera, hell: Blitzschein, hoehePx: Höhe des Bilds in Pixeln (Größe der Flocken).
     */
    update(dt, time, { dichte = 0, schnee: schneeDichte = 0, kamera, hell = 0, hoehePx = 1080 }) {
      regen.visible = dichte > 0.01;
      if (regen.visible) {
        mat.uniforms.uZeit.value = time % 600; // (kleine Zahlen: Kommastellen auf der Grafikkarte reichen)
        mat.uniforms.uKam.value.copy(kamera);
        mat.uniforms.uDichte.value = dichte;
        mat.uniforms.uHell.value = hell;
      }
      schnee.visible = schneeDichte > 0.01;
      if (schnee.visible) {
        // (die Kiste ist 16 m hoch, Flocken fallen gut 1 m/s: nach 600 s springt die Zeit zurück — das sieht man nicht,
        // die Lage wiederholt sich in der Kiste)
        schneeMat.uniforms.uZeit.value = time % 600;
        schneeMat.uniforms.uKam.value.copy(kamera);
        schneeMat.uniforms.uDichte.value = schneeDichte;
        schneeMat.uniforms.uPx.value = hoehePx / 2;
      }
      blitze.update(dt);
    },
    dispose() {
      regen.removeFromParent();
      geo.dispose();
      mat.dispose();
      schnee.removeFromParent();
      schneeGeo.dispose();
      schneeMat.dispose();
      blitze.dispose();
    },
  };
}
