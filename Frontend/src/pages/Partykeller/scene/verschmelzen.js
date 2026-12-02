// scene/verschmelzen.js — viele feste Einzelteile zu wenigen Formen zusammenlegen.
//
// Jedes Mesh kostet einen Zeichenaufruf (und mit Schatten einen zweiten). Der Saal besteht aus ein paar hundert
// Kästen und Zylindern, von denen sich die meisten ein Material teilen und nie bewegen: Hocker, Stehtische, Sofas,
// Traversen. Die werden hier je Material zu EINER Form verschmolzen — das Bild bleibt dasselbe, die Zahl der
// Zeichenaufrufe fällt deutlich (gemessen: siehe docs/ARBEITSWEISE-SPIELE.md, Partykeller Runde 9).
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import * as THREE from "three";

/**
 * Verschmilzt die direkten Mesh-Kinder von `eltern`, die sich Material und Schatten-Einstellungen teilen.
 * Erst rufen, wenn alle Teile an ihrem Platz stehen (Lage, Drehung und Größe werden in die Form eingerechnet).
 *
 * @param {THREE.Object3D} eltern
 * @param {(mesh: THREE.Mesh) => boolean} nehmen welche Teile mitmachen (nichts, was sich später bewegt, einzeln
 *   ein- und ausgeblendet oder per Fadenkreuz getroffen wird)
 * @returns {THREE.BufferGeometry[]} die neuen Formen (zum Entsorgen)
 */
export function verschmelze(eltern, nehmen = () => true) {
  const gruppen = new Map();
  for (const o of eltern.children) {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.children.length || !o.visible || !nehmen(o)) continue;
    const key = `${o.material.uuid}|${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}|${o.renderOrder}`;
    if (!gruppen.has(key)) gruppen.set(key, []);
    gruppen.get(key).push(o);
  }
  const neu = [];
  for (const teile of gruppen.values()) {
    if (teile.length < 2) continue;
    const formen = teile.map((o) => {
      o.updateMatrix();
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      // nur was alle Formen haben: Lage, Flächenrichtung, Textur-Koordinaten
      for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
      return g.applyMatrix4(o.matrix);
    });
    const form = formen.every((g) => g.attributes.normal && g.attributes.uv) ? mergeGeometries(formen, false) : null;
    for (const g of formen) g.dispose();
    if (!form) continue;
    const mesh = new THREE.Mesh(form, teile[0].material);
    mesh.castShadow = teile[0].castShadow;
    mesh.receiveShadow = teile[0].receiveShadow;
    mesh.renderOrder = teile[0].renderOrder;
    for (const o of teile) {
      o.removeFromParent();
      o.geometry.dispose();
    }
    eltern.add(mesh);
    neu.push(form);
  }
  return neu;
}

/**
 * Wie verschmelze, aber über den ganzen Baum unter `wurzel`: Alle festen Meshes — auch die in Untergruppen — werden
 * je Material zu einer Form zusammengelegt und hängen danach direkt an `wurzel`. Für fertige Bauteile aus vielen
 * Einzelteilen (ein Boxenturm aus den Stream-Szenen hat 107 Meshes in vier Gruppen).
 * ausser: Knoten, deren ganzer Ast unberührt bleibt (was sich später bewegt, z. B. die Membranen).
 * Die alten Formen werden NICHT entsorgt: Solche Bauteile teilen sich Formen, auch mit dem, was stehen bleibt.
 *
 * @param {THREE.Object3D} wurzel
 * @param {{ ausser?: Set<THREE.Object3D> | THREE.Object3D[], nehmen?: (mesh: THREE.Mesh) => boolean }} [o]
 * @returns {THREE.BufferGeometry[]} die neuen Formen (zum Entsorgen)
 */
export function verschmelzeTief(wurzel, { ausser = [], nehmen = () => true } = {}) {
  const tabu = new Set(ausser);
  wurzel.updateMatrixWorld(true);
  const zurueck = new THREE.Matrix4().copy(wurzel.matrixWorld).invert();
  const gruppen = new Map();
  const sammle = (o) => {
    if (tabu.has(o) || !o.visible) return;
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && !o.material.transparent && nehmen(o)) {
      const key = `${o.material.uuid}|${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}|${o.renderOrder}`;
      if (!gruppen.has(key)) gruppen.set(key, []);
      gruppen.get(key).push(o);
    }
    for (const k of o.children) sammle(k);
  };
  for (const k of wurzel.children) sammle(k);
  const neu = [];
  const lage = new THREE.Matrix4();
  for (const teile of gruppen.values()) {
    if (teile.length < 2) continue;
    const formen = teile.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
      return g.applyMatrix4(lage.multiplyMatrices(zurueck, o.matrixWorld));
    });
    const form = formen.every((g) => g.attributes.normal && g.attributes.uv) ? mergeGeometries(formen, false) : null;
    for (const g of formen) g.dispose();
    if (!form) continue;
    const mesh = new THREE.Mesh(form, teile[0].material);
    mesh.castShadow = teile[0].castShadow;
    mesh.receiveShadow = teile[0].receiveShadow;
    mesh.renderOrder = teile[0].renderOrder;
    for (const o of teile) o.removeFromParent();
    wurzel.add(mesh);
    neu.push(form);
  }
  return neu;
}
