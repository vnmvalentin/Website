// scene/flaechenPruefung.js — findet Flächen, die in derselben Ebene liegen und sich überdecken (seit Runde 60).
//
// Warum: Zwei Flächen in einer Ebene flimmern („overlappen“, „komische Texturen“) — die Grafikkarte kann nicht
// entscheiden, welche vorn liegt. Das ist hier oft passiert (Dönerbude, Buden der Festwiese, Billardtisch, Hau den
// Lukas) und fällt auf einem einzelnen Prüfbild nicht immer auf. Dieser Prüfer rechnet es aus, statt hinzusehen.
//
// GEBRAUCH
//   Im Prüfstand (nur DEV), nachdem die Szene steht:
//     const funde = await page.evaluate(() => __pkSzene._flaechen());              // die ganze Welt
//     const funde = await page.evaluate(() => __pkSzene._flaechen({ x: 9, z: -2, r: 4 }));  // nur im Umkreis von 4 m
//   Jeder Fund: { a, b, flaeche (m²), ort { x, y, z }, normale, inSich, versteckt, text }. `text` ist eine Zeile zum
//   Ausgeben. a/b nennen Namen (soweit vergeben), Form mit Maßen und Farbe — damit findet man die Zeile im Code.
//   Für ein einzelnes Bauteil ohne Szene (Test, Probe-Seite): findeFlaechen(gruppe) bzw. berichte(findeFlaechen(gruppe)).
//   Ein neues Bauteil ist erst fertig, wenn der Prüfer in seinem Umkreis nichts meldet.
//
// WAS GEMELDET WIRD
//   Paare von Dreiecken mit gleicher Ebene (Abstand ≤ `abstand`, Vorgabe 2 mm), die in dieselbe Richtung schauen und
//   sich überdecken; je Paar von Meshes und Ebene zusammengezählt, gemeldet ab `flaeche` (Vorgabe 10 cm²). Auch innerhalb EINES
//   Mesh (`inSich`): verschmelzen.js legt viele Kästen zu einer Form zusammen — der Fehler bleibt darin stecken.
//   Rücken an Rücken (zwei Kästen stoßen aneinander) flimmert nicht und wird nicht gemeldet, außer eine der beiden
//   Flächen ist von beiden Seiten sichtbar (DoubleSide). Ausnahme: Was auf einer beidseitigen Fläche STEHT (seine
//   Unterseite schaut nach unten), sähe man nur von unter dem Boden — nicht gemeldet.
//   Ebenso zwei Unterseiten auf gleicher Höhe (Wand und Teppich stehen beide auf dem Rohboden).
// WAS NICHT GEMELDET WIRD
//   Durchsichtiges und Additives (Glas, Lichtkegel, Nebel), Unsichtbares (material.visible false — Zielkästen),
//   Abziehbilder mit polygonOffset, Flächen mit gleichem Material ohne Textur (gleiche Farbe: man sieht nichts —
//   mit `alle: true` trotzdem), Figuren mit Skelett, Punkte und Linien, alles mit `userData.flaechenOk = true` und
//   was gerade ausgeblendet ist (visible false: geparkte Effekte, Bauteile eines laufenden Events — die prüft man,
//   während sie zu sehen sind, oder mit `auchAusgeblendet: true`).
// GRENZE
//   2 mm reichen nur aus der Nähe. Der Tiefenpuffer löst in 30 m etwa 0,5 mm auf, in 100 m etwa 6 mm: Was man nur von
//   weit weg sieht (Kulisse, Fassade von der Achterbahn aus), mit `abstand: 0.02` prüfen.
//
// SO BAUT MAN OHNE FUND
//   Zierband, Schild, Skala: als dünne Platte 1–2 cm VOR dem Träger und schmaler als er. Deckel und Auflagen enden auf
//   dem Teil darunter, nicht auf gleicher Höhe mit dessen Oberseite (ein Stab, der bis zur Oberkante einer Scheibe
//   reicht, teilt sich mit ihr die Fläche — Hau den Lukas). Innenteile zwischen die Außenteile und ein Stück zurück.
//   Gestreiftes als EINE Fläche mit gemalter Textur. Ein Abziehbild direkt auf einer Fläche: polygonOffset am Material.
import * as THREE from "three";

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _i = new THREE.Matrix4();

/** Zählt dieses Mesh mit? (siehe oben „was nicht gemeldet wird“) */
function zaehlt(o) {
  if (!o.isMesh || o.isSkinnedMesh || o.userData?.flaechenOk) return false;
  const m = o.material;
  if (!m || Array.isArray(m)) return !!m && m.some((x) => zaehltMaterial(x));
  return zaehltMaterial(m);
}
function zaehltMaterial(m) {
  if (!m || m.visible === false || m.colorWrite === false) return false;
  if (m.transparent || (m.blending !== undefined && m.blending !== THREE.NormalBlending)) return false;
  if (m.polygonOffset) return false;
  return true;
}

function nameVon(o) {
  const kette = [];
  for (let x = o; x && kette.length < 4; x = x.parent) if (x.name) kette.unshift(x.name);
  const g = o.geometry;
  const p = g?.parameters;
  const r = (v) => Math.round(v * 1000) / 1000;
  let form = g?.type?.replace("Geometry", "") || "Form";
  if (p) {
    if (g.type === "BoxGeometry") form += ` ${r(p.width)}×${r(p.height)}×${r(p.depth)}`;
    else if (g.type === "PlaneGeometry") form += ` ${r(p.width)}×${r(p.height)}`;
    else if (g.type === "CylinderGeometry") form += ` r${r(p.radiusTop)}/${r(p.radiusBottom)} h${r(p.height)}`;
    else if (g.type === "CircleGeometry" || g.type === "SphereGeometry") form += ` r${r(p.radius)}`;
  }
  const m = Array.isArray(o.material) ? o.material[0] : o.material;
  const farbe = m?.color ? `#${m.color.getHexString()}` : "";
  const bild = m?.map ? " +Bild" : "";
  return `${kette.length ? `${kette.join("/")} · ` : ""}${form}${farbe ? ` ${farbe}${bild}` : ""}`;
}

/** Fläche des Schnitts zweier Dreiecke in der Ebene (2D, je sechs Zahlen) und sein Schwerpunkt → [fläche, u, v]. */
function schnitt2d(p, q) {
  // q im Gegenuhrzeigersinn ordnen, dann p an den drei Kanten von q abschneiden (Sutherland–Hodgman)
  const qo = (q[2] - q[0]) * (q[5] - q[1]) - (q[4] - q[0]) * (q[3] - q[1]) < 0 ? [q[0], q[1], q[4], q[5], q[2], q[3]] : q;
  let poly = [p[0], p[1], p[2], p[3], p[4], p[5]];
  for (let k = 0; k < 3 && poly.length >= 6; k += 1) {
    const ax = qo[k * 2];
    const ay = qo[k * 2 + 1];
    const bx = qo[((k + 1) % 3) * 2];
    const by = qo[((k + 1) % 3) * 2 + 1];
    const aus = [];
    const n = poly.length / 2;
    for (let i = 0; i < n; i += 1) {
      const x1 = poly[i * 2];
      const y1 = poly[i * 2 + 1];
      const x2 = poly[((i + 1) % n) * 2];
      const y2 = poly[((i + 1) % n) * 2 + 1];
      const s1 = (bx - ax) * (y1 - ay) - (by - ay) * (x1 - ax);
      const s2 = (bx - ax) * (y2 - ay) - (by - ay) * (x2 - ax);
      if (s1 >= 0) aus.push(x1, y1);
      if (s1 >= 0 !== s2 >= 0) {
        const t = s1 / (s1 - s2);
        aus.push(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t);
      }
    }
    poly = aus;
  }
  const n = poly.length / 2;
  if (n < 3) return [0, 0, 0];
  let f = 0;
  let su = 0;
  let sv = 0;
  for (let i = 0; i < n; i += 1) {
    const x1 = poly[i * 2];
    const y1 = poly[i * 2 + 1];
    const x2 = poly[((i + 1) % n) * 2];
    const y2 = poly[((i + 1) % n) * 2 + 1];
    const k = x1 * y2 - x2 * y1;
    f += k;
    su += (x1 + x2) * k;
    sv += (y1 + y2) * k;
  }
  if (Math.abs(f) < 1e-12) return [0, 0, 0];
  return [Math.abs(f) / 2, su / (3 * f), sv / (3 * f)];
}

/**
 * Sucht unter `wurzel` nach Flächen in derselben Ebene, die sich überdecken.
 *
 * @param {THREE.Object3D} wurzel
 * @param {{ abstand?: number, flaeche?: number, alle?: boolean, auchAusgeblendet?: boolean, bei?: { x: number, z: number, r?: number, y?: number }, maxDreiecke?: number }} [o]
 *   abstand: so nah beieinander gelten zwei Ebenen als dieselbe (m); flaeche: ab so viel Überdeckung je Mesh-Paar (m²);
 *   alle: auch gleiches Material ohne Textur und Unterseiten; auchAusgeblendet: auch was gerade visible false hat (auch
 *   an einer Gruppe darüber) — der Fund trägt dann `versteckt`; bei: nur Funde im Umkreis r (Vorgabe 3 m).
 * @returns {{ a: string, b: string, flaeche: number, ort: { x: number, y: number, z: number }, normale: number[], inSich: boolean, versteckt: boolean, text: string }[]}
 *   die größten zuerst
 */
export function findeFlaechen(wurzel, o = {}) {
  const { abstand = 0.002, flaeche = 0.001, alle = false, auchAusgeblendet = false, bei = null, maxDreiecke = 1500000 } = o;
  const nurSichtbar = !auchAusgeblendet;
  wurzel.updateMatrixWorld?.(true);
  const meshes = []; // { o, versteckt, doppelt, gleichKey }
  // je Dreieck 14 Zahlen: 9 Ecken, Ebene d, 3 Normale (gedreht auf die halbe Kugel), Vorzeichen
  const daten = [];
  const vonMesh = [];
  let zuViel = false;
  const nimm = (mi, doppelt) => {
    const ux = _b.x - _a.x;
    const uy = _b.y - _a.y;
    const uz = _b.z - _a.z;
    const vx = _c.x - _a.x;
    const vy = _c.y - _a.y;
    const vz = _c.z - _a.z;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 2e-6) return; // (kleiner als 1 mm²: entartet)
    nx /= l;
    ny /= l;
    nz /= l;
    // auf die halbe Kugel drehen (erste deutliche Komponente positiv) und merken, wohin die Fläche wirklich schaut
    let vor = 1;
    if (Math.abs(nx) > 1e-4 ? nx < 0 : Math.abs(ny) > 1e-4 ? ny < 0 : nz < 0) {
      vor = -1;
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const d = nx * _a.x + ny * _a.y + nz * _a.z;
    daten.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z, d, nx, ny, nz, doppelt ? 0 : vor);
    vonMesh.push(mi);
  };
  const sammle = (obj, versteckt) => {
    const v = versteckt || obj.visible === false;
    if (v && nurSichtbar) return;
    if (zaehlt(obj) && obj.geometry?.attributes?.position && !zuViel) {
      const g = obj.geometry;
      const pos = g.attributes.position;
      const idx = g.index;
      const mats = Array.isArray(obj.material) ? obj.material : null;
      const mat0 = mats ? mats.find(zaehltMaterial) : obj.material;
      const mi = meshes.length;
      // „gleich“: ohne Textur und in Art und Farben gleich — liegen zwei solche Flächen in einer Ebene, sieht man nichts
      meshes.push({ o: obj, versteckt: v, gleich: !mats && !mat0.map && !mat0.emissiveMap ? `${mat0.type}|${mat0.color?.getHexString?.() ?? ""}|${mat0.emissive?.getHexString?.() ?? ""}|${mat0.emissiveIntensity ?? ""}|${mat0.metalness ?? ""}|${mat0.roughness ?? ""}` : null });
      const zahl = idx ? idx.count : pos.count;
      const gruppen = mats && g.groups.length ? g.groups : [{ start: 0, count: zahl, materialIndex: 0 }];
      const kopien = obj.isInstancedMesh ? obj.count : 1;
      for (let k = 0; k < kopien && !zuViel; k += 1) {
        if (obj.isInstancedMesh) {
          obj.getMatrixAt(k, _i);
          _m.multiplyMatrices(obj.matrixWorld, _i);
        } else _m.copy(obj.matrixWorld);
        for (const gr of gruppen) {
          const m = mats ? mats[gr.materialIndex] : mat0;
          if (!zaehltMaterial(m)) continue;
          const doppelt = m.side === THREE.DoubleSide;
          const bis = Math.min(zahl, gr.start + gr.count);
          for (let i = gr.start; i + 2 < bis; i += 3) {
            const i0 = idx ? idx.getX(i) : i;
            const i1 = idx ? idx.getX(i + 1) : i + 1;
            const i2 = idx ? idx.getX(i + 2) : i + 2;
            _a.fromBufferAttribute(pos, i0).applyMatrix4(_m);
            _b.fromBufferAttribute(pos, i1).applyMatrix4(_m);
            _c.fromBufferAttribute(pos, i2).applyMatrix4(_m);
            nimm(mi, doppelt);
            if (vonMesh.length > maxDreiecke) {
              zuViel = true;
              break;
            }
          }
        }
      }
    }
    for (const k of obj.children) sammle(k, v);
  };
  sammle(wurzel, false);

  // Eimer: Richtung auf 0,01 gerundet (plus Nachbarn über die Sortierung nach d), darin nach der Ebene sortiert
  const N = vonMesh.length;
  const eimer = new Map();
  for (let t = 0; t < N; t += 1) {
    const q = t * 14;
    const key = `${Math.round(daten[q + 10] * 100)},${Math.round(daten[q + 11] * 100)},${Math.round(daten[q + 12] * 100)}`;
    let e = eimer.get(key);
    if (!e) eimer.set(key, (e = []));
    e.push(t);
  }
  const paare = new Map(); // "a|b" → { fl, x, y, z, n }
  const p2 = new Array(6);
  const q2 = new Array(6);
  for (const e of eimer.values()) {
    if (e.length < 2) continue;
    e.sort((s, t) => daten[s * 14 + 9] - daten[t * 14 + 9]);
    for (let i = 0; i < e.length; i += 1) {
      const s = e[i] * 14;
      const nx = daten[s + 10];
      const ny = daten[s + 11];
      const nz = daten[s + 12];
      // Achsen in der Ebene
      let ux;
      let uy;
      let uz;
      if (Math.abs(nx) < 0.9) {
        // u = n × X
        ux = 0;
        uy = nz;
        uz = -ny;
      } else {
        // u = n × Y
        ux = -nz;
        uy = 0;
        uz = nx;
      }
      const ul = Math.hypot(ux, uy, uz);
      ux /= ul;
      uy /= ul;
      uz /= ul;
      const wx = ny * uz - nz * uy;
      const wy = nz * ux - nx * uz;
      const wz = nx * uy - ny * ux;
      for (let k = 0; k < 3; k += 1) {
        p2[k * 2] = daten[s + k * 3] * ux + daten[s + k * 3 + 1] * uy + daten[s + k * 3 + 2] * uz;
        p2[k * 2 + 1] = daten[s + k * 3] * wx + daten[s + k * 3 + 1] * wy + daten[s + k * 3 + 2] * wz;
      }
      const pu0 = Math.min(p2[0], p2[2], p2[4]);
      const pu1 = Math.max(p2[0], p2[2], p2[4]);
      const pv0 = Math.min(p2[1], p2[3], p2[5]);
      const pv1 = Math.max(p2[1], p2[3], p2[5]);
      for (let j = i + 1; j < e.length; j += 1) {
        const t = e[j] * 14;
        if (daten[t + 9] - daten[s + 9] > abstand) break;
        if (nx * daten[t + 10] + ny * daten[t + 11] + nz * daten[t + 12] < 0.99995) continue;
        // Der Vergleich der Ebenen über d gilt nur für genau gleiche Richtungen. Weit vom Ursprung (Achterbahn, 100 m
        // und mehr) haben zwei leicht verkippte Flächen zufällig dasselbe d, obwohl sie Zentimeter auseinanderliegen:
        // deshalb den wirklichen Abstand der Ecken des zweiten Dreiecks von der Ebene des ersten nachmessen.
        const ds = daten[s + 9];
        let weg = 0;
        for (let k = 0; k < 3; k += 1) weg = Math.max(weg, Math.abs(nx * daten[t + k * 3] + ny * daten[t + k * 3 + 1] + nz * daten[t + k * 3 + 2] - ds));
        if (weg > abstand * 2.5) continue;
        const va = daten[s + 13];
        const vb = daten[t + 13];
        if (va !== 0 && vb !== 0 && va !== vb) continue; // Rücken an Rücken, beide einseitig
        // etwas steht auf einer von beiden Seiten sichtbaren Fläche (Boden, Platte): Seine Unterseite sähe man nur von
        // unter dem Boden aus — nicht gemeldet (mit `alle` doch)
        if (!alle && va !== vb && Math.abs(ny) > 0.7 && (va === 0 ? vb : va) * ny < 0) continue;
        // zwei Unterseiten auf gleicher Höhe (beide schauen nach unten: Dinge, die auf demselben Boden stehen) sieht
        // man nicht — nicht gemeldet (mit `alle` doch)
        if (!alle && va === vb && va !== 0 && va * ny < -0.7) continue;
        const ma = vonMesh[e[i]];
        const mb = vonMesh[e[j]];
        if (!alle && meshes[ma].gleich && meshes[ma].gleich === meshes[mb].gleich) continue;
        for (let k = 0; k < 3; k += 1) {
          q2[k * 2] = daten[t + k * 3] * ux + daten[t + k * 3 + 1] * uy + daten[t + k * 3 + 2] * uz;
          q2[k * 2 + 1] = daten[t + k * 3] * wx + daten[t + k * 3 + 1] * wy + daten[t + k * 3 + 2] * wz;
        }
        if (Math.min(q2[0], q2[2], q2[4]) >= pu1 || Math.max(q2[0], q2[2], q2[4]) <= pu0 || Math.min(q2[1], q2[3], q2[5]) >= pv1 || Math.max(q2[1], q2[3], q2[5]) <= pv0) continue;
        const [fl, su, sv] = schnitt2d(p2, q2);
        if (fl < 1e-6) continue;
        // je Mesh-Paar UND Ebene: dasselbe Paar kann sich an mehreren Stellen berühren (Boden, Decke)
        const key = `${ma <= mb ? `${ma}|${mb}` : `${mb}|${ma}`}|${Math.round(nx * 100)},${Math.round(ny * 100)},${Math.round(nz * 100)}|${Math.round(daten[s + 9] * 200)}`;
        let p = paare.get(key);
        if (!p) paare.set(key, (p = { fl: 0, x: 0, y: 0, z: 0, n: [nx, ny, nz], a: Math.min(ma, mb), b: Math.max(ma, mb) }));
        const d = daten[s + 9];
        p.fl += fl;
        p.x += (su * ux + sv * wx + d * nx) * fl;
        p.y += (su * uy + sv * wy + d * ny) * fl;
        p.z += (su * uz + sv * wz + d * nz) * fl;
      }
    }
  }
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const funde = [];
  for (const p of paare.values()) {
    if (p.fl < flaeche) continue;
    const ort = { x: r3(p.x / p.fl), y: r3(p.y / p.fl), z: r3(p.z / p.fl) };
    if (bei && (Math.hypot(ort.x - bei.x, ort.z - bei.z) > (bei.r ?? 3) || (bei.y !== undefined && Math.abs(ort.y - bei.y) > (bei.r ?? 3)))) continue;
    const a = nameVon(meshes[p.a].o);
    const b = p.a === p.b ? a : nameVon(meshes[p.b].o);
    const fund = { a, b, flaeche: Math.round(p.fl * 10000) / 10000, ort, normale: p.n.map((v) => Math.round(v * 100) / 100), inSich: p.a === p.b, versteckt: meshes[p.a].versteckt || meshes[p.b].versteckt };
    // die beiden Meshes selbst, nicht aufzählbar (gehen nicht mit durch page.evaluate): zum Nachsehen im Prüfstand,
    // woher ein Teil kommt (Elternkette, Hüllkasten)
    Object.defineProperty(fund, "meshes", { value: [meshes[p.a].o, meshes[p.b].o], enumerable: false });
    fund.text = `${fund.flaeche.toFixed(4)} m² bei (${ort.x}, ${ort.y}, ${ort.z}) Richtung [${fund.normale.join(", ")}]${fund.versteckt ? " (ausgeblendet)" : ""}: ${fund.inSich ? `in sich — ${a}` : `${a}  ×  ${b}`}`;
    funde.push(fund);
  }
  funde.sort((x, y) => y.flaeche - x.flaeche);
  if (zuViel) funde.unvollstaendig = true; // (mehr als maxDreiecke — den Rest nicht gesehen)
  return funde;
}

/** Die Funde als Text, eine Zeile je Fund (für die Konsole des Prüfstands). */
export function berichte(funde) {
  if (!funde.length) return "Keine Flächen in derselben Ebene.";
  return `${funde.length} Fund(e)${funde.unvollstaendig ? " (unvollständig: zu viele Dreiecke)" : ""}:\n${funde.map((f) => `  ${f.text}`).join("\n")}`;
}
