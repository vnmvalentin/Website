// scene/budenEssen3d.js — was man an den Buden der Festwiese bekommt (Runde 84, Nutzer 4.12.2026: „die stände von der
// festwiese sollten auch sachen verkaufen (zuckerwatte und crepe)“): Zuckerwatte am Stiel und Crêpe in der Papiertüte,
// für die Hand der Figur, die Ich-Sicht und die Verkäufer in den Buden. Sorten und Farben: ../festwiese.js SPEISEN.
//
// Aufbau wie der Döner (scene/aussen3d.js baueDoenerHand): eine Gruppe, unten in der Hand, nach oben gerichtet, leicht
// nach vorn gekippt. Je Ding höchstens drei Netze (Wolke bzw. Füllung in EINER Form mit Farben je Eckpunkt), damit eine
// volle Gasse nicht viele Zeichenaufrufe kostet. setze(anteil): wie viel noch übrig ist (1 = ganz, 0 = gleich weg) —
// die Wolke schrumpft, der Crêpe wird kürzer.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SPEISEN } from "../festwiese.js";

const mat = (mehr) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...mehr });

/** Eine Form einfärben (Farbe je Eckpunkt) und an ihren Platz schieben. */
function gefaerbt(geo, hex, x = 0, y = 0, z = 0, s = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.deleteAttribute("uv");
  if (s !== 1) g.scale(s, s, s);
  g.translate(x, y, z);
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const f = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) f.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(f, 3));
  return g;
}

/** Zuckerwatte: weißer Stiel, darauf eine Wolke aus neun Bällchen (Einhorn: drei Farben im Wechsel). */
function baueZuckerwatte(farben) {
  const group = new THREE.Group();
  const stiel = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.34, 6), mat({ color: "#f4efe6", emissive: "#f4efe6", emissiveIntensity: 0.15 }));
  stiel.position.y = 0.12;
  group.add(stiel);
  // Bällchen um die Mitte (fest gewählt, nicht gewürfelt: alle sehen dieselbe Wolke)
  const BAELLE = [
    [0, 0, 0, 0.11], [0.08, 0.03, 0.02, 0.085], [-0.08, 0.02, -0.02, 0.085], [0.02, 0.04, 0.08, 0.08], [-0.02, 0.03, -0.08, 0.08],
    [0.05, 0.1, -0.03, 0.07], [-0.05, 0.09, 0.04, 0.07], [0.03, -0.06, 0.05, 0.075], [-0.04, -0.05, -0.05, 0.075],
  ];
  const teile = BAELLE.map(([x, y, z, r], i) => gefaerbt(new THREE.IcosahedronGeometry(1, 1), farben[i % farben.length], x, y, z, r));
  const wolkeGeo = mergeGeometries(teile);
  for (const t of teile) t.dispose();
  // (leuchtet leicht in den eigenen Farben: nachts auf der Wiese sonst ein grauer Klumpen)
  const wolke = new THREE.Mesh(wolkeGeo, mat({ vertexColors: true, roughness: 1, emissive: "#ffffff", emissiveIntensity: 0.0 }));
  wolke.material.onBeforeCompile = (s) => {
    // Eigenleuchten in der Farbe des Eckpunkts (emissive ist eine Farbe für alle — die Wolke hat aber mehrere)
    s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vColor.rgb * 0.62;");
  };
  wolke.material.customProgramCacheKey = () => "zuckerwatte";
  group.add(wolke);
  const setze = (anteil) => {
    const a = Math.max(0, Math.min(1, anteil));
    const s = 0.32 + 0.68 * a;
    wolke.scale.setScalar(s);
    // (die Wolke bleibt auf dem Stiel: Stielende bei 0,29 m, die Mitte so weit darüber, wie sie noch groß ist)
    wolke.position.y = 0.29 + 0.1 * s;
  };
  setze(1);
  group.rotation.x = 0.3;
  return { group, setze };
}

/** Crêpe: zur Tüte gefaltet, unten in weißem Papier, oben die Füllung mit ein paar Stücken darauf. */
function baueCrepe(farben) {
  const group = new THREE.Group();
  const H = 0.24; // Höhe des Crêpes
  // der Crêpe selbst: ein Kegel mit der Spitze nach unten, offen oben (dort sitzt die Füllung)
  const teig = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.012, H, 14, 1, true), mat({ color: "#e2ad62", emissive: "#e2ad62", emissiveIntensity: 0.16, side: THREE.DoubleSide }));
  teig.geometry.translate(0, H / 2, 0);
  group.add(teig);
  // Papier um die untere Hälfte, 4 mm weiter als der Teig (nichts liegt aufeinander)
  const papier = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.02, 0.13, 14, 1, true), mat({ color: "#f6f3ec", emissive: "#f6f3ec", emissiveIntensity: 0.14, side: THREE.DoubleSide }));
  papier.position.y = 0.062;
  group.add(papier);
  // Füllung: flache Kuppel in der ersten Farbe, darauf drei Stücke in der zweiten (Banane, Zucker, Zimt)
  const kuppel = gefaerbt(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), farben[0], 0, 0, 0, 1);
  kuppel.scale(0.078, 0.35 * 0.078, 0.078);
  const stuecke = [[0.03, 0.02, 0.01], [-0.025, 0.018, 0.03], [0.0, 0.022, -0.035]].map(([x, y, z]) => {
    const s = gefaerbt(new THREE.CylinderGeometry(1, 1, 0.3, 10), farben[1] || farben[0], 0, 0, 0, 1);
    s.scale(0.018, 0.018, 0.018);
    s.translate(x, y, z);
    return s;
  });
  const fuellGeo = mergeGeometries([kuppel, ...stuecke]);
  kuppel.dispose();
  for (const s of stuecke) s.dispose();
  const fuellung = new THREE.Mesh(fuellGeo, mat({ vertexColors: true, roughness: 0.6 }));
  fuellung.material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vColor.rgb * 0.2;");
  };
  fuellung.material.customProgramCacheKey = () => "crepeFuellung";
  group.add(fuellung);
  const setze = (anteil) => {
    const a = Math.max(0, Math.min(1, anteil));
    // oben abgebissen: der Teig wird kürzer (bis auf das Papier), die Füllung sitzt immer auf seinem Rand
    const h = 0.42 + 0.58 * a;
    teig.scale.set(0.82 + 0.18 * a, h, 0.82 + 0.18 * a);
    fuellung.position.y = H * h - 0.004;
    fuellung.scale.setScalar(0.8 + 0.2 * a);
  };
  setze(1);
  group.rotation.x = 0.3;
  return { group, setze };
}

/**
 * Essen für die Hand. speise: { art: "zuckerwatte" | "crepe", sorte } (aus pk:doener / dem Saalstand).
 * → { group, setze(anteil), key } — key: woran man sieht, ob ein neues Ding gebaut werden muss — oder null.
 */
export function baueSpeiseHand(speise) {
  const S = speise && SPEISEN[speise.art];
  if (!S) return null;
  const sorte = S.sorten[speise.sorte] || Object.values(S.sorten)[0];
  const ding = speise.art === "zuckerwatte" ? baueZuckerwatte(sorte.farben) : baueCrepe(sorte.farben);
  return { ...ding, key: speiseKey(speise) };
}

/** Schlüssel für ein Essen (gleicher Schlüssel = gleiches Ding in der Hand); Döner: "doener". */
export const speiseKey = (speise) => (speise && SPEISEN[speise.art] ? `${speise.art}:${speise.sorte}` : "doener");

/** Alles freigeben, was baueSpeiseHand angelegt hat. */
export function entsorgeSpeise(ding) {
  ding?.group.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    o.material.dispose();
  });
  ding?.group.removeFromParent();
}
