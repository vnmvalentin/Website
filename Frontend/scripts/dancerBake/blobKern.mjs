// blobKern.mjs — schneidet aus der großen Bewegungs-Datei der Tanzfiguren die kleine Kern-Datei der Blobs.
//
// Die Blobs (src/pages/Worldflip/scene/blobRig.js) tragen dasselbe Skelett wie die Tanzfiguren. Jedes Spiel braucht
// sofort nur wenige Bewegungen (stehen, gehen, laufen, sitzen, springen, Siegertanz); die große Datei mit allen Tänzen
// ist gut 800 KB schwer. Diese Datei hier enthält nur das Skelett und die Bewegungen aus KERN — alles andere lädt der
// Blob erst nach, wenn ein Spiel es verlangt.
//
// Aufruf (im Ordner Frontend):  node scripts/dancerBake/blobKern.mjs
// Neue Bewegung für alle Spiele sofort: Namen in KERN ergänzen und neu laufen lassen.
// Die Ausgabe ist unkomprimiert (der Webserver packt sie beim Ausliefern).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
await MeshoptDecoder.ready;

const KERN = ['idle', 'walk', 'jog', 'sit', 'sitEnter', 'sitExit', 'jumpStart', 'jumpLand', 'groove'];
const HIER = path.dirname(fileURLToPath(import.meta.url));
const QUELLE = path.join(HIER, '../../public/media/stream3d/people/clips.glb');
const ZIEL = path.join(HIER, '../../public/media/blobs/kern.glb');

const glb = fs.readFileSync(QUELLE);
const jsonLen = glb.readUInt32LE(12);
const json = JSON.parse(glb.subarray(20, 20 + jsonLen).toString('utf8'));
const bin = glb.subarray(20 + jsonLen + 8);

// Jede Pufferansicht einmal entpacken
const entpackt = new Map();
function ansicht(i) {
  if (!entpackt.has(i)) {
    const v = json.bufferViews[i];
    const m = v.extensions?.EXT_meshopt_compression;
    if (m) {
      const ziel = new Uint8Array(m.count * m.byteStride);
      const quelle = new Uint8Array(bin.buffer, bin.byteOffset + (m.byteOffset || 0), m.byteLength);
      MeshoptDecoder.decodeGltfBuffer(ziel, m.count, m.byteStride, quelle, m.mode, m.filter);
      entpackt.set(i, ziel);
    } else {
      entpackt.set(i, new Uint8Array(bin.buffer, bin.byteOffset + (v.byteOffset || 0), v.byteLength));
    }
  }
  return entpackt.get(i);
}
const ANZAHL = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };

const teile = [];
let laenge = 0;
const neueAnsichten = [];
const neueZugriffe = [];
const umgezogen = new Map();
function zugriff(i) {
  if (umgezogen.has(i)) return umgezogen.get(i);
  const a = json.accessors[i];
  const breite = ANZAHL[a.type] * BYTES[a.componentType];
  const v = json.bufferViews[a.bufferView];
  if (v.byteStride && v.byteStride !== breite) throw new Error(`verschachtelte Ansicht bei Zugriff ${i} — nicht vorgesehen`);
  const daten = ansicht(a.bufferView).subarray(a.byteOffset || 0, (a.byteOffset || 0) + a.count * breite);
  const auf4 = (4 - (laenge % 4)) % 4;
  if (auf4) { teile.push(new Uint8Array(auf4)); laenge += auf4; }
  neueAnsichten.push({ buffer: 0, byteOffset: laenge, byteLength: daten.length });
  teile.push(daten);
  laenge += daten.length;
  const neu = { ...a, bufferView: neueAnsichten.length - 1, byteOffset: 0 };
  neueZugriffe.push(neu);
  umgezogen.set(i, neueZugriffe.length - 1);
  return neueZugriffe.length - 1;
}

const fehlt = KERN.filter((n) => !json.animations.some((a) => a.name === n));
if (fehlt.length) throw new Error(`nicht in der Quelle: ${fehlt.join(', ')}`);
const animationen = json.animations.filter((a) => KERN.includes(a.name)).map((a) => ({
  ...a,
  samplers: a.samplers.map((s) => ({ ...s, input: zugriff(s.input), output: zugriff(s.output) })),
}));

// Nur das Skelett: Netze, Materialien und die Bindematrizen fallen weg. Die Skin-Liste bleibt, weil der Lader daran
// erkennt, welche Knoten Knochen sind.
const aus = {
  asset: json.asset,
  scene: json.scene || 0,
  scenes: json.scenes,
  nodes: json.nodes.map((n) => { const { mesh, skin, ...rest } = n; return rest; }),
  skins: (json.skins || []).map((s) => ({ joints: s.joints, ...(s.skeleton !== undefined ? { skeleton: s.skeleton } : {}) })),
  animations: animationen,
  accessors: neueZugriffe,
  bufferViews: neueAnsichten,
  buffers: [{ byteLength: laenge }],
};

const pad = (buf, fuell) => { const r = (4 - (buf.length % 4)) % 4; return r ? Buffer.concat([buf, Buffer.alloc(r, fuell)]) : buf; };
const jsonBuf = pad(Buffer.from(JSON.stringify(aus), 'utf8'), 0x20);
const binBuf = pad(Buffer.concat(teile.map((t) => Buffer.from(t.buffer, t.byteOffset, t.byteLength))), 0);
const kopf = Buffer.alloc(12);
kopf.writeUInt32LE(0x46546c67, 0);
kopf.writeUInt32LE(2, 4);
kopf.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + binBuf.length, 8);
const k1 = Buffer.alloc(8); k1.writeUInt32LE(jsonBuf.length, 0); k1.writeUInt32LE(0x4e4f534a, 4);
const k2 = Buffer.alloc(8); k2.writeUInt32LE(binBuf.length, 0); k2.writeUInt32LE(0x004e4942, 4);
fs.mkdirSync(path.dirname(ZIEL), { recursive: true });
fs.writeFileSync(ZIEL, Buffer.concat([kopf, k1, jsonBuf, k2, binBuf]));
console.log(`${KERN.length} Bewegungen → ${path.relative(process.cwd(), ZIEL)}: ${(fs.statSync(ZIEL).size / 1024).toFixed(0)} KB (Quelle ${(glb.length / 1024).toFixed(0)} KB)`);
