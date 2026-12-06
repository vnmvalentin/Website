// scene/tracht.js — was ein Blob außer Hut und Gesicht noch tragen kann (18.11.2026):
//   Outfits      sitzen am Körper (Rüstung, Raumanzug, Hotdog …)            skins.SKIN_OUTFITS,     Skin-Feld o
//   Accessoires  am Rücken, in der Hand oder um die Figur (Flügel, Jetpack) skins.SKIN_ACCESSOIRES, Skin-Feld a
//   Laden-Hüte   ab Nummer 28 (UFO, Hai, Vulkan …)                          skins.SKIN_HATS
// Gebaut wird hier, eingehängt in avatars.js (createAvatar). Jede Funktion liefert { group, tick }, tick(zeit) bewegt
// das Teil. Maße der Figur: Körper = Kapsel, Radius 0,46, Mitte auf 0,78 (Boden 0,01, Schulter 1,55); Kopf = Kugel,
// Radius 0,43, Mitte auf 1,78; vorn ist +z. Hüte haben ihren Ursprung auf dem Scheitel.
//
// Stil wie die übrigen Hüte: einfache Körper, satte flache Farben, kein Leuchten. Lange dünne Teile (Schwanz, Schnur,
// Palmenstamm) sind EIN Stück über schlauch.js, keine Kugelketten.
import * as THREE from 'three';
import { createSchlauch } from './schlauch.js';

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });
// kräftige Farbe ohne Schatten (Flammen, Lämpchen)
const hell = (color, extra = {}) => {
  const m = new THREE.MeshBasicMaterial({ color, ...extra });
  m.toneMapped = false;
  return m;
};
const teil = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
};
const kugel = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const m = teil(new THREE.SphereGeometry(r, 14, 10), mat, x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Schlauch entlang fester Punkte; radius: Zahl oder (k) => Zahl */
function schlauch(punkte, radius, mat, rund = 6) {
  const s = createSchlauch({ punkte: punkte.length, rund, radius: typeof radius === 'function' ? radius : () => radius, material: mat });
  s.setze(punkte);
  return s;
}
/** Flache Form mit Dicke */
function platte(shape, dicke, mat) {
  return new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: dicke, bevelEnabled: false, curveSegments: 10 }), mat);
}
function stern(r = 0.1, innen = 0.45) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r * innen : r;
    if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  s.closePath();
  return s;
}
// Mantel um den Körper: offener Zylinder; winkel 0 = vorn (+z)
const mantel = (r, h, mat, von = 0, breite = Math.PI * 2, rUnten = r) =>
  new THREE.Mesh(new THREE.CylinderGeometry(r, rUnten, h, 24, 1, true, von, breite), mat);
const reif = (r, dick, mat, y) => {
  const m = teil(new THREE.TorusGeometry(r, dick, 8, 28), mat, 0, y, 0);
  m.rotation.x = Math.PI / 2;
  return m;
};

// ── Outfits (Index wie skins.SKIN_OUTFITS) ─────────────────────────────────────────────────────────────────────────
// Liefert zusätzlich `kopf`: was am Kopf sitzt (Glashelm, Stirnband) — bleibt in Form, wenn der Körper dicker wird.
/**
 * Was ein Outfit an Armen und Beinen trägt (blobRig.js kleid): aermel/hose { farbe, ab, bis, dick } — Anteil der Länge
 * (0 = Schulter bzw. Hüfte, 1 = Hand bzw. Fuß), dick = so viel dicker als das nackte Glied; handschuh/schuh: Farbe;
 * metall: glänzt wie Blech. Outfits ohne Eintrag lassen Arme und Beine in der Farbe des Blobs.
 */
export const OUTFIT_GLIEDER = Object.freeze({
  1: { aermel: { farbe: '#1d1b26', bis: 0.84, dick: 1.25 }, hose: { farbe: '#1d1b26', bis: 1, dick: 1.2 }, schuh: '#15141a' },            // Smoking
  3: { aermel: { farbe: '#aab2c0', bis: 1, dick: 1.3 }, hose: { farbe: '#aab2c0', bis: 1, dick: 1.25 }, handschuh: '#7d8594', schuh: '#7d8594', metall: true }, // Ritter
  4: { aermel: { farbe: '#eef0f4', bis: 1, dick: 1.5 }, hose: { farbe: '#eef0f4', bis: 1, dick: 1.45 }, handschuh: '#c9ced8', schuh: '#c9ced8' }, // Raumanzug
  5: { aermel: { farbe: '#d6283a', ab: 0.62, bis: 1, dick: 1.2 }, hose: { farbe: '#d6283a', ab: 0.55, bis: 1, dick: 1.2 }, handschuh: '#d6283a', schuh: '#d6283a' }, // Superheld: Stulpen und Stiefel
  7: { schuh: '#ff9ec4' },                                                                                                               // Tutu: Ballettschuhe
  8: { aermel: { farbe: '#8d97a8', bis: 1, dick: 1.3 }, hose: { farbe: '#8d97a8', bis: 1, dick: 1.3 }, handschuh: '#2a2f3a', schuh: '#2a2f3a', metall: true }, // Roboter
  9: { aermel: { farbe: '#23202b', bis: 0.84, dick: 1.15 }, hose: { farbe: '#23202b', bis: 0.9, dick: 1.15 }, schuh: '#23202b' },          // Ninja
  11: { aermel: { farbe: '#5b3fd0', bis: 0.9, dick: 1.7 }, schuh: '#6b4424' },                                                           // Zauberer-Robe: weite Ärmel
});

export function buildOutfit(kind) {
  const g = new THREE.Group();
  const kopf = new THREE.Group();
  let tick = null;
  if (kind === 1) {
    // Smoking: Jacke mit Hemdbrust, Fliege, Knöpfe
    const jacke = mantel(0.485, 0.66, std('#1d1b26', { side: THREE.DoubleSide }), 0.42, Math.PI * 2 - 0.84);
    jacke.position.y = 0.78;
    const hemd = mantel(0.478, 0.66, std('#f4f1ea'), -0.42, 0.84);
    hemd.position.y = 0.78;
    g.add(jacke, hemd);
    for (const s of [-1, 1]) {
      const fluegel = teil(new THREE.ConeGeometry(0.085, 0.17, 10), std('#c8283a'), s * 0.085, 1.27, 0.43);
      fluegel.rotation.z = s * Math.PI / 2;
      g.add(fluegel);
    }
    g.add(kugel(0.04, std('#8e1b29'), 0, 1.27, 0.44));
    for (const y of [1.02, 0.84, 0.66]) g.add(kugel(0.032, std('#1d1b26'), 0, y, 0.482));
  } else if (kind === 2) {
    // Hawaii: Bastrock und Blumenkette
    const halme = [];
    const farben = ['#d9b25a', '#c69a3e', '#e6c877'];
    for (let i = 0; i < 22; i += 1) {
      const a = (i / 22) * Math.PI * 2;
      const halter = new THREE.Group();
      halter.position.set(Math.sin(a) * 0.46, 0.64, Math.cos(a) * 0.46);
      halter.rotation.order = 'YXZ'; // erst um die Figur drehen, dann nach außen kippen
      halter.rotation.y = a;
      const halm = teil(new THREE.BoxGeometry(0.1, 0.5, 0.025), std(farben[i % 3]), 0, -0.25, 0);
      halter.add(halm);
      halter.rotation.x = -0.28;
      g.add(halter);
      halme.push(halter);
    }
    g.add(reif(0.47, 0.035, std('#7a5a22'), 0.64));
    const kette = new THREE.Group();
    kette.position.y = 1.36;
    kette.rotation.x = 0.22;
    const blueten = ['#ff5d8f', '#ffd23f', '#ff8a3d', '#f1ede4', '#a77bff'];
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      kette.add(kugel(0.085, std(blueten[i % 5]), Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4, 1, 0.6, 1));
    }
    g.add(kette);
    tick = (t) => halme.forEach((h, i) => { h.rotation.x = -0.28 + Math.sin(t * 2.2 + i * 0.9) * 0.09; });
  } else if (kind === 3) {
    // Ritter: Brustpanzer, Schulterplatten, Gürtel mit Schnalle, Wappenkreuz
    const stahl = std('#aab2c0', { roughness: 0.3, metalness: 0.55 });
    const panzer = mantel(0.495, 0.56, stahl);
    panzer.position.y = 0.92;
    g.add(panzer, reif(0.5, 0.03, std('#7d8594', { roughness: 0.3, metalness: 0.55 }), 1.2), reif(0.5, 0.03, std('#7d8594', { roughness: 0.3, metalness: 0.55 }), 0.64));
    for (const s of [-1, 1]) {
      // auf den Schultern, wo die Arme ansetzen (das Outfit wird auf den kürzeren Körper gestaucht: blobRig.js)
      g.add(kugel(0.2, stahl, s * 0.4, 1.2, 0, 1, 0.9, 1));
      g.add(kugel(0.045, std('#e8c34a', { roughness: 0.3, metalness: 0.6 }), s * 0.55, 1.24, 0));
    }
    g.add(reif(0.48, 0.05, std('#6b4424'), 0.52));
    g.add(teil(new THREE.BoxGeometry(0.16, 0.13, 0.05), std('#e8c34a', { roughness: 0.3, metalness: 0.6 }), 0, 0.52, 0.51));
    g.add(teil(new THREE.BoxGeometry(0.07, 0.3, 0.03), std('#c8283a'), 0, 0.95, 0.5));
    g.add(teil(new THREE.BoxGeometry(0.22, 0.07, 0.03), std('#c8283a'), 0, 1.0, 0.5));
  } else if (kind === 4) {
    // Raumanzug: Ringe, Schalttafel, Tornister mit Tanks, Glashelm
    const weiss = std('#eef0f4');
    g.add(reif(0.47, 0.06, weiss, 0.5), reif(0.47, 0.06, weiss, 1.08), reif(0.4, 0.07, std('#c9ced8'), 1.44));
    g.add(teil(new THREE.BoxGeometry(0.36, 0.24, 0.08), std('#c9ced8'), 0, 0.82, 0.47));
    ['#ef4b4b', '#ffd23f', '#6bd968'].forEach((c, i) => g.add(kugel(0.035, hell(c), -0.1 + i * 0.1, 0.86, 0.52)));
    g.add(teil(new THREE.BoxGeometry(0.2, 0.04, 0.03), std('#3a3f4d'), 0, 0.76, 0.52));
    g.add(teil(new THREE.BoxGeometry(0.56, 0.66, 0.26), weiss, 0, 0.86, -0.52));
    for (const s of [-1, 1]) g.add(teil(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 10), std('#8d93a6', { roughness: 0.35, metalness: 0.4 }), s * 0.15, 0.9, -0.68));
    const glas = kugel(0.57, std('#bfe6ff', { transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false }), 0, 1.8, 0);
    glas.renderOrder = 3;
    kopf.add(glas);
  } else if (kind === 5) {
    // Superheld: Umhang (weht), Gürtel, Emblem
    const geo = new THREE.PlaneGeometry(0.84, 1.3, 6, 9);
    geo.translate(0, -0.65, 0);
    const umhang = new THREE.Mesh(geo, std('#d6283a', { side: THREE.DoubleSide }));
    // dicht am Nacken angesetzt: der Körper ist oben rund, der Umhang hing sonst frei dahinter
    umhang.position.set(0, 1.44, -0.34);
    umhang.rotation.x = 0.2;
    g.add(umhang, reif(0.41, 0.045, std('#d6283a'), 1.42), reif(0.475, 0.05, std('#ffd23f'), 0.6));
    const scheibe = teil(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 20), std('#ffd23f'), 0, 1.0, 0.475);
    scheibe.rotation.x = Math.PI / 2;
    const blitz = platte(stern(0.11, 0.42), 0.03, std('#d6283a'));
    blitz.position.set(0, 1.0, 0.48);
    g.add(scheibe, blitz);
    const ruhe = geo.attributes.position.array.slice();
    tick = (t) => {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i += 1) {
        const x = ruhe[i * 3], y = ruhe[i * 3 + 1];
        const tief = -y / 1.3; // 0 am Hals, 1 am Saum
        p.setZ(i, (Math.sin(t * 3.2 + y * 4.5 + x * 2) * 0.09 - 0.12) * tief - Math.abs(x) * 0.25 * (1 - tief * 0.4));
      }
      p.needsUpdate = true;
      geo.computeVertexNormals();
    };
    tick(0);
  } else if (kind === 6) {
    // Dino: Zacken über Kopf und Rücken, heller Bauch, Schwanz (wedelt)
    const zacke = std('#ff8a3d');
    for (const [y, z, r, neig] of [[2.24, -0.06, 0.15, -0.15], [2.1, -0.32, 0.17, -0.85], [1.8, -0.47, 0.17, -1.45], [1.4, -0.46, 0.15, -1.45], [1.08, -0.53, 0.18, -1.57], [0.76, -0.53, 0.18, -1.57], [0.48, -0.48, 0.15, -1.8]]) {
      const k = teil(new THREE.ConeGeometry(r, r * 2.4, 4), zacke, 0, y, z);
      k.rotation.x = neig;
      k.scale.x = 0.45;
      (y > 1.6 ? kopf : g).add(k);
    }
    // heller Bauch: ein Stück Mantel vorn, knapp über dem Körper
    const bauch = mantel(0.464, 0.6, std('#f6ecc9'), -0.5, 1.0);
    bauch.position.y = 0.78;
    g.add(bauch);
    const gruen = std('#3f9b4b');
    const punkte = Array.from({ length: 7 }, () => V(0, 0, 0));
    const s = createSchlauch({ punkte: 7, rund: 8, radius: (k) => 0.2 - k * 0.17, material: gruen });
    g.add(s.mesh);
    tick = (t) => {
      for (let i = 0; i < 7; i += 1) {
        const k = i / 6;
        punkte[i].set(Math.sin(t * 2.6 - k * 2.2) * 0.26 * k, 0.32 + k * k * 0.3, -0.36 - k * 0.78);
      }
      s.setze(punkte);
    };
    tick(0);
  } else if (kind === 7) {
    // Tutu: drei Lagen Tüll und ein Band
    const lagen = [];
    [['#ff9ec4', 0.92, 0.66], ['#ffb9d6', 0.84, 0.6], ['#ffd3e6', 0.76, 0.54]].forEach(([c, r, y], i) => {
      const l = teil(new THREE.CylinderGeometry(0.44, r, 0.14, 28, 1, true), std(c, { side: THREE.DoubleSide, transparent: true, opacity: 0.9 }), 0, y, 0);
      g.add(l);
      lagen.push([l, i]);
    });
    g.add(reif(0.47, 0.045, std('#ff5d8f'), 0.72));
    g.add(kugel(0.07, std('#ff5d8f'), 0, 0.72, 0.5));
    for (const s of [-1, 1]) g.add(kugel(0.07, std('#ff5d8f'), s * 0.1, 0.74, 0.49, 1.3, 0.8, 0.6));
    tick = (t) => lagen.forEach(([l, i]) => { l.rotation.z = Math.sin(t * 2.4 + i) * 0.05; l.rotation.x = Math.cos(t * 2.1 + i) * 0.05; });
  } else if (kind === 8) {
    // Roboter: Brustkasten mit Lämpchen (blinken), Schrauben, Aufziehschlüssel am Rücken (dreht sich)
    const blech = std('#8d97a8', { roughness: 0.35, metalness: 0.5 });
    g.add(teil(new THREE.BoxGeometry(0.66, 0.52, 0.34), blech, 0, 0.9, 0.3));
    g.add(teil(new THREE.BoxGeometry(0.5, 0.2, 0.02), std('#2a2f3a'), 0, 0.98, 0.48));
    const lampen = ['#ef4b4b', '#ffd23f', '#6bd968', '#4d9dff'].map((c, i) => {
      const l = kugel(0.04, hell(c), -0.165 + i * 0.11, 0.98, 0.5);
      g.add(l);
      return l;
    });
    const zeiger = teil(new THREE.BoxGeometry(0.02, 0.09, 0.02), std('#ef4b4b'), 0, 0.045, 0);
    const uhr = new THREE.Group();
    uhr.position.set(0, 0.76, 0.48);
    const blatt = teil(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 16), std('#f1ede4'));
    blatt.rotation.x = Math.PI / 2;
    uhr.add(blatt, zeiger);
    g.add(uhr);
    for (const s of [-1, 1]) {
      const bolzen = teil(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 8), blech, s * 0.5, 1.2, 0);
      bolzen.rotation.z = Math.PI / 2;
      g.add(bolzen);
    }
    const schluessel = new THREE.Group();
    schluessel.position.set(0, 0.9, -0.5);
    const stiel = teil(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 8), std('#e8c34a', { roughness: 0.3, metalness: 0.6 }), 0, 0, -0.1);
    stiel.rotation.x = Math.PI / 2;
    schluessel.add(stiel);
    for (const s of [-1, 1]) schluessel.add(teil(new THREE.TorusGeometry(0.09, 0.03, 6, 14), std('#e8c34a', { roughness: 0.3, metalness: 0.6 }), s * 0.1, 0, -0.24));
    g.add(schluessel);
    tick = (t) => {
      schluessel.rotation.z = t * 2.4;
      uhr.rotation.z = Math.sin(t * 1.7) * 1.2;
      lampen.forEach((l, i) => { l.visible = Math.floor(t * 3 + i * 0.7) % 4 !== 0; });
    };
  } else if (kind === 9) {
    // Ninja: Schärpe mit Knoten, Stirnband mit wehenden Enden, zwei Schwerter über Kreuz am Rücken
    const rot = std('#c8283a');
    g.add(reif(0.475, 0.06, rot, 0.7), kugel(0.075, rot, 0.2, 0.7, 0.46));
    for (const [x, r] of [[0.17, 0.25], [0.26, -0.1]]) {
      const ende = teil(new THREE.BoxGeometry(0.07, 0.3, 0.02), rot, x, 0.54, 0.48);
      ende.rotation.z = r;
      g.add(ende);
    }
    kopf.add(reif(0.435, 0.04, rot, 1.93));
    const enden = [0.12, -0.12].map((x) => {
      const h = new THREE.Group();
      h.position.set(x, 1.93, -0.43);
      h.add(teil(new THREE.BoxGeometry(0.07, 0.02, 0.36), rot, 0, 0, -0.18));
      kopf.add(h);
      return h;
    });
    for (const s of [-1, 1]) {
      const schwert = new THREE.Group();
      schwert.position.set(0, 0.95, -0.52);
      schwert.rotation.z = s * 0.62;
      schwert.add(teil(new THREE.BoxGeometry(0.06, 0.95, 0.03), std('#2a2633'), 0, -0.05, 0));
      schwert.add(teil(new THREE.BoxGeometry(0.16, 0.035, 0.07), std('#e8c34a', { roughness: 0.3, metalness: 0.6 }), 0, 0.44, 0));
      schwert.add(teil(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 8), rot, 0, 0.58, 0));
      g.add(schwert);
    }
    tick = (t) => enden.forEach((h, i) => { h.rotation.x = -0.5 + Math.sin(t * 4 + i * 1.3) * 0.25; h.rotation.y = Math.sin(t * 2.7 + i) * 0.25; });
  } else if (kind === 10) {
    // Enten-Schwimmring
    const ring = new THREE.Group();
    ring.position.y = 0.66;
    const gelb = std('#ffd23f');
    const wulst = teil(new THREE.TorusGeometry(0.6, 0.19, 12, 30), gelb);
    wulst.rotation.x = Math.PI / 2;
    ring.add(wulst);
    ring.add(kugel(0.2, gelb, 0, 0.32, 0.66));
    const schnabel = teil(new THREE.ConeGeometry(0.08, 0.17, 10), std('#ff8a3d'), 0, 0.3, 0.88);
    schnabel.rotation.x = Math.PI / 2;
    schnabel.scale.y = 1;
    schnabel.scale.x = 1.4;
    ring.add(schnabel);
    for (const s of [-1, 1]) ring.add(kugel(0.032, std('#14121a'), s * 0.09, 0.39, 0.83));
    const buerzel = teil(new THREE.ConeGeometry(0.12, 0.26, 8), gelb, 0, 0.16, -0.76);
    buerzel.rotation.x = -2.2;
    ring.add(buerzel);
    g.add(ring);
    tick = (t) => { ring.rotation.z = Math.sin(t * 1.8) * 0.06; ring.rotation.x = Math.cos(t * 1.5) * 0.05; };
  } else if (kind === 11) {
    // Zauberer-Robe: weiter Rock mit goldenem Saum, Sterne, hoher Kragen
    const lila = std('#5b3fd0', { side: THREE.DoubleSide });
    const rock = mantel(0.47, 0.8, lila, 0, Math.PI * 2, 0.78);
    rock.position.y = 0.42;
    const saum = reif(0.78, 0.035, std('#e8c34a', { roughness: 0.3, metalness: 0.6 }), 0.03);
    const oben = mantel(0.49, 0.5, lila);
    oben.position.y = 1.04;
    const kragen = mantel(0.62, 0.3, lila, 0.5, Math.PI * 2 - 1.0, 0.44);
    kragen.position.y = 1.5;
    g.add(rock, saum, oben, kragen, reif(0.5, 0.04, std('#e8c34a', { roughness: 0.3, metalness: 0.6 }), 0.8));
    const gold = std('#ffd23f');
    [[0.3, 0.5], [1.5, 0.3], [2.6, 0.55], [3.7, 0.25], [4.9, 0.5], [5.7, 1.05], [2.0, 1.1]].forEach(([a, y], i) => {
      const r = y > 0.8 ? 0.5 : 0.47 + (0.82 - y) / 0.8 * 0.31;
      const s = platte(stern(i % 2 ? 0.06 : 0.085), 0.02, gold);
      s.position.set(Math.sin(a) * (r + 0.01), y, Math.cos(a) * (r + 0.01));
      s.rotation.y = a;
      g.add(s);
    });
  } else if (kind === 12) {
    // Hotdog: zwei Brötchenhälften, der Blob ist die Wurst, darüber Senf
    const teig = std('#e2a95c');
    for (const s of [-1, 1]) {
      const h = teil(new THREE.CapsuleGeometry(0.3, 0.86, 6, 14), teig, s * 0.5, 0.74, -0.04);
      h.scale.z = 1.25;
      g.add(h);
      g.add(kugel(0.24, std('#f3d49a'), s * 0.36, 0.74, 0.02, 0.5, 2.3, 1.2));
    }
    const p = [];
    for (let i = 0; i <= 8; i += 1) p.push(V((i % 2 ? 0.17 : -0.17), 1.32 - i * 0.125, 0.465 - Math.abs(i - 4) * 0.012));
    g.add(schlauch(p, 0.04, std('#f4c20d'), 8).mesh);
    g.add(kugel(0.38, std('#6bd968'), 0, 0.3, 0, 1.25, 0.25, 1.15));
  } else if (kind === 13) {
    // Geschenk: Karton mit Schleifenband, oben schauen Schultern und Kopf heraus
    const papier = std('#3ddbd9');
    const band = std('#ff5d8f');
    g.add(teil(new THREE.BoxGeometry(1.06, 0.96, 1.06), papier, 0, 0.5, 0));
    g.add(teil(new THREE.BoxGeometry(1.08, 0.98, 0.18), band, 0, 0.5, 0));
    g.add(teil(new THREE.BoxGeometry(0.18, 0.98, 1.08), band, 0, 0.5, 0));
    for (const s of [-1, 1]) {
      const schlaufe = teil(new THREE.TorusGeometry(0.13, 0.045, 8, 16), band, s * 0.15, 1.02, 0.5);
      schlaufe.rotation.z = s * 0.5;
      g.add(schlaufe);
    }
    g.add(kugel(0.07, band, 0, 0.98, 0.52));
  }
  return { group: g, kopf, tick };
}

// ── Accessoires (Index wie skins.SKIN_ACCESSOIRES). hands: [rechte, linke] Hand der Figur ──────────────────────────
function fluegelPaar(form, mat, { x = 0.14, y = 1.2, z = -0.44, tempo = 3, weite = 0.35, mitte = 0.3 }) {
  const g = new THREE.Group();
  const seiten = [-1, 1].map((s) => {
    const halter = new THREE.Group();
    halter.position.set(s * x, y, z);
    const f = platte(form, 0.03, mat);
    f.scale.x = s;
    halter.add(f);
    g.add(halter);
    return [halter, s];
  });
  const tick = (t) => seiten.forEach(([h, s]) => { h.rotation.y = s * (mitte + Math.sin(t * tempo) * weite); });
  tick(0);
  return { group: g, tick };
}

export function buildAccessoire(kind, hands) {
  const g = new THREE.Group();
  let tick = null;
  if (kind === 1) {
    // Luftballon an der Schnur
    const ballon = new THREE.Group();
    ballon.add(kugel(0.3, std('#ef4b4b', { roughness: 0.3 }), 0, 0, 0, 1, 1.18, 1));
    ballon.add(teil(new THREE.ConeGeometry(0.05, 0.08, 8), std('#c8283a'), 0, -0.37, 0));
    g.add(ballon);
    const punkte = Array.from({ length: 6 }, () => V(0, 0, 0));
    const schnur = createSchlauch({ punkte: 6, rund: 4, radius: () => 0.012, material: std('#f1ede4') });
    g.add(schnur.mesh);
    tick = (t) => {
      const bx = 0.78 + Math.sin(t * 1.1) * 0.12, by = 2.75 + Math.sin(t * 1.7) * 0.05, bz = -0.2 + Math.cos(t * 0.9) * 0.1;
      ballon.position.set(bx, by, bz);
      ballon.rotation.z = -0.12 + Math.sin(t * 1.1) * 0.1;
      for (let i = 0; i < 6; i += 1) {
        const k = i / 5;
        punkte[i].set(0.48 + (bx - 0.48) * k + Math.sin(k * Math.PI) * 0.06, 1.05 + (by - 0.4 - 1.05) * k, -0.1 + (bz + 0.1) * k);
      }
      schnur.setze(punkte);
    };
    tick(0);
  } else if (kind === 2) {
    // Boxhandschuhe: sitzen auf den Händen und gehen jede Bewegung mit
    hands.forEach((hand, i) => {
      const s = i === 0 ? -1 : 1;
      const h = new THREE.Group();
      h.add(kugel(0.2, std('#d6283a', { roughness: 0.35 }), 0, 0.02, 0.02, 1, 1.05, 1.15));
      h.add(kugel(0.085, std('#d6283a', { roughness: 0.35 }), -s * 0.15, 0, 0.1));
      const bund = teil(new THREE.CylinderGeometry(0.13, 0.14, 0.1, 12), std('#f1ede4'), 0, -0.19, -0.02);
      h.add(bund);
      hand.add(h);
    });
  } else if (kind === 3) {
    // Engelsflügel
    const f = new THREE.Shape();
    f.moveTo(0, 0);
    f.bezierCurveTo(0.2, 0.5, 0.75, 0.75, 1.0, 0.5);
    f.bezierCurveTo(0.95, 0.25, 0.85, 0.1, 0.8, -0.05);
    f.bezierCurveTo(0.7, -0.08, 0.62, -0.2, 0.58, -0.3);
    f.bezierCurveTo(0.48, -0.32, 0.4, -0.42, 0.34, -0.52);
    f.bezierCurveTo(0.2, -0.5, 0.08, -0.4, 0, -0.25);
    f.closePath();
    return fluegelPaar(f, std('#fbfaf5', { side: THREE.DoubleSide }), { tempo: 2.6, weite: 0.3, mitte: 0.28 });
  } else if (kind === 4) {
    // Fledermausflügel
    const f = new THREE.Shape();
    f.moveTo(0, 0.05);
    f.lineTo(0.5, 0.62);
    f.lineTo(1.05, 0.42);
    f.quadraticCurveTo(0.9, 0.2, 0.92, -0.12);
    f.quadraticCurveTo(0.74, 0.0, 0.62, -0.3);
    f.quadraticCurveTo(0.46, -0.12, 0.3, -0.42);
    f.quadraticCurveTo(0.18, -0.2, 0, -0.3);
    f.closePath();
    return fluegelPaar(f, std('#7250b0', { side: THREE.DoubleSide }), { tempo: 4.2, weite: 0.4, mitte: 0.3 });
  } else if (kind === 5) {
    // Schmetterlingsflügel
    const f = new THREE.Shape();
    f.moveTo(0, 0.05);
    f.bezierCurveTo(0.1, 0.75, 0.8, 0.95, 0.9, 0.5);
    f.bezierCurveTo(0.95, 0.25, 0.6, 0.08, 0.3, 0.02);
    f.bezierCurveTo(0.7, -0.05, 0.75, -0.45, 0.5, -0.55);
    f.bezierCurveTo(0.25, -0.62, 0.05, -0.35, 0, -0.1);
    f.closePath();
    const paar = fluegelPaar(f, std('#ff8a3d', { side: THREE.DoubleSide }), { tempo: 5.5, weite: 0.45, mitte: 0.35 });
    paar.group.children.forEach((halter) => {
      const s = halter.position.x < 0 ? -1 : 1;
      for (const [x, y, r, c] of [[0.55, 0.52, 0.13, '#2a2633'], [0.42, -0.3, 0.1, '#2a2633'], [0.56, 0.52, 0.06, '#ffd23f'], [0.42, -0.3, 0.045, '#ffd23f']]) {
        for (const z of [-0.012, 0.042]) {
          const p = teil(new THREE.CircleGeometry(r, 14), std(c, { side: THREE.DoubleSide }), s * x, y, z + (c === '#ffd23f' ? Math.sign(z) * 0.004 : 0));
          halter.add(p);
        }
      }
    });
    return paar;
  } else if (kind === 6) {
    // Jetpack mit Flammen
    const blech = std('#b9c0cc', { roughness: 0.3, metalness: 0.5 });
    const flammen = [];
    for (const s of [-1, 1]) {
      g.add(teil(new THREE.CylinderGeometry(0.13, 0.13, 0.56, 12), blech, s * 0.17, 0.95, -0.56));
      g.add(teil(new THREE.ConeGeometry(0.13, 0.18, 12), std('#d6283a'), s * 0.17, 1.32, -0.56));
      g.add(teil(new THREE.CylinderGeometry(0.09, 0.13, 0.1, 12), std('#3a3f4d'), s * 0.17, 0.63, -0.56));
      const aussen = teil(new THREE.ConeGeometry(0.1, 0.4, 8), hell('#ff8a3d'), s * 0.17, 0.38, -0.56);
      const innen = teil(new THREE.ConeGeometry(0.055, 0.26, 8), hell('#ffe27a'), s * 0.17, 0.45, -0.56);
      aussen.rotation.x = innen.rotation.x = Math.PI;
      g.add(aussen, innen);
      flammen.push(aussen, innen);
    }
    g.add(teil(new THREE.BoxGeometry(0.3, 0.3, 0.12), std('#3a3f4d'), 0, 0.98, -0.5));
    tick = (t) => flammen.forEach((f, i) => {
      const k = 0.8 + Math.sin(t * 23 + i * 2.1) * 0.2 + Math.sin(t * 37 + i) * 0.1;
      f.scale.set(1, k, 1);
      f.position.y = (i % 2 ? 0.58 - 0.13 * k : 0.58 - 0.2 * k);
    });
  } else if (kind === 7) {
    // Mini-Geist, der um die Figur kreist
    const geist = new THREE.Group();
    const stoff = std('#f4f7ff', { transparent: true, opacity: 0.92 });
    geist.add(kugel(0.17, stoff, 0, 0.05, 0));
    geist.add(teil(new THREE.CylinderGeometry(0.17, 0.2, 0.2, 14, 1, true), stoff, 0, -0.06, 0));
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const zipfel = teil(new THREE.ConeGeometry(0.075, 0.13, 6), stoff, Math.sin(a) * 0.13, -0.2, Math.cos(a) * 0.13);
      zipfel.rotation.x = Math.PI;
      geist.add(zipfel);
    }
    for (const s of [-1, 1]) geist.add(kugel(0.032, std('#14121a'), s * 0.065, 0.07, 0.15, 1, 1.4, 0.6));
    geist.add(kugel(0.028, std('#14121a'), 0, -0.01, 0.165, 1, 1.3, 0.6));
    g.add(geist);
    tick = (t) => {
      const a = t * 0.9;
      geist.position.set(Math.sin(a) * 1.0, 1.55 + Math.sin(t * 2.3) * 0.12, Math.cos(a) * 1.0);
      geist.rotation.y = a + Math.PI / 2;
      geist.rotation.z = Math.sin(t * 2.3) * 0.15;
    };
    tick(0);
  } else if (kind === 8) {
    // Planetenring mit zwei Monden
    const ring = new THREE.Group();
    ring.position.y = 0.95;
    ring.rotation.set(0.32, 0, 0.18);
    for (const [r, dick, c] of [[0.92, 0.07, '#e6c877'], [0.76, 0.05, '#c69a3e']]) {
      const band = teil(new THREE.TorusGeometry(r, dick, 6, 40), std(c));
      band.rotation.x = Math.PI / 2;
      band.scale.z = 0.18;
      ring.add(band);
    }
    const monde = [['#c9ced8', 0.07, 1.12, 1.3], ['#ff8a3d', 0.05, 1.22, -2.1]].map(([c, r, weg, tempo]) => {
      const m = kugel(r, std(c), 0, 0, 0);
      ring.add(m);
      return [m, weg, tempo];
    });
    g.add(ring);
    tick = (t) => {
      ring.rotation.y = t * 0.3;
      monde.forEach(([m, weg, tempo], i) => m.position.set(Math.sin(t * tempo + i * 2) * weg, Math.sin(t * 2 + i) * 0.05, Math.cos(t * tempo + i * 2) * weg));
    };
    tick(0);
  } else if (kind === 9) {
    // Zauberstab in der rechten Hand, der Stern dreht sich
    const stab = new THREE.Group();
    stab.rotation.set(0.5, 0, 0.25);
    stab.scale.setScalar(1.35);
    stab.add(teil(new THREE.CylinderGeometry(0.022, 0.03, 0.62, 8), std('#3a2a52'), 0, 0.24, 0));
    stab.add(teil(new THREE.CylinderGeometry(0.032, 0.032, 0.06, 8), std('#e8c34a', { roughness: 0.3, metalness: 0.6 }), 0, 0.5, 0));
    const spitze = platte(stern(0.14), 0.04, std('#ffd23f'));
    spitze.position.set(0, 0.66, -0.02);
    stab.add(spitze);
    const funken = [0, 1, 2].map((i) => {
      const f = teil(new THREE.OctahedronGeometry(0.03), hell('#fff3b0'));
      stab.add(f);
      return [f, i];
    });
    hands[0].add(stab);
    tick = (t) => {
      spitze.rotation.y = t * 2.5;
      funken.forEach(([f, i]) => {
        const a = t * 3 + i * 2.1;
        f.position.set(Math.cos(a) * 0.22, 0.66 + Math.sin(a * 1.3) * 0.1, Math.sin(a) * 0.22);
        f.scale.setScalar(0.6 + Math.abs(Math.sin(t * 5 + i)) * 0.8);
      });
    };
    tick(0);
  } else if (kind === 10) {
    // Gitarre auf dem Rücken
    const gitarre = new THREE.Group();
    gitarre.position.set(0, 0.9, -0.52);
    gitarre.rotation.z = 0.6;
    const holz = std('#c9772e');
    const flach = (r, y) => {
      const m = teil(new THREE.CylinderGeometry(r, r, 0.09, 20), holz, 0, y, 0);
      m.rotation.x = Math.PI / 2;
      return m;
    };
    gitarre.add(flach(0.27, -0.22), flach(0.2, 0.08));
    const loch = teil(new THREE.CylinderGeometry(0.08, 0.08, 0.1, 14), std('#2a1b10'), 0, -0.06, -0.005);
    loch.rotation.x = Math.PI / 2;
    gitarre.add(loch);
    gitarre.add(teil(new THREE.BoxGeometry(0.075, 0.66, 0.045), std('#5a3a1e'), 0, 0.56, -0.02));
    gitarre.add(teil(new THREE.BoxGeometry(0.13, 0.17, 0.05), std('#2a1b10'), 0, 0.95, -0.02));
    gitarre.add(teil(new THREE.BoxGeometry(0.012, 1.0, 0.012), std('#e9e4d6'), -0.015, 0.35, -0.055), teil(new THREE.BoxGeometry(0.012, 1.0, 0.012), std('#e9e4d6'), 0.015, 0.35, -0.055));
    g.add(gitarre);
  } else if (kind === 11) {
    // Schildkrötenpanzer
    const panzer = new THREE.Group();
    panzer.position.set(0, 0.85, -0.3);
    panzer.add(kugel(0.52, std('#3f8f4a'), 0, 0, 0, 1, 1.18, 0.6));
    panzer.add(kugel(0.535, std('#e0c98a'), 0, 0, 0.05, 1, 1.18, 0.42));
    const feld = std('#2c6b36');
    [[0, 0], [0, 0.34], [0, -0.34], [0.27, 0.17], [-0.27, 0.17], [0.27, -0.17], [-0.27, -0.17]].forEach(([x, y]) => {
      const tief = -Math.sqrt(Math.max(0, 1 - (x / 0.52) ** 2 - (y / 0.61) ** 2)) * 0.31;
      panzer.add(kugel(0.13, feld, x, y, tief, 1, 1, 0.3));
    });
    g.add(panzer);
  } else if (kind === 12) {
    // Regenwolke über dem Kopf
    const wolke = new THREE.Group();
    const grau = std('#aeb6c4');
    for (const [x, y, z, r] of [[0, 0, 0, 0.26], [0.27, -0.03, 0.02, 0.2], [-0.27, -0.03, -0.02, 0.21], [0.12, 0.12, -0.05, 0.19], [-0.13, 0.1, 0.06, 0.18]]) wolke.add(kugel(r, grau, x, y, z));
    wolke.scale.y = 0.8;
    g.add(wolke);
    const tropfen = Array.from({ length: 7 }, (_, i) => {
      const d = kugel(0.028, std('#4d9dff', { roughness: 0.2 }), 0, 0, 0, 1, 2.2, 1);
      g.add(d);
      return [d, i];
    });
    tick = (t) => {
      wolke.position.set(Math.sin(t * 0.8) * 0.06, 3.02 + Math.sin(t * 1.3) * 0.03, 0);
      tropfen.forEach(([d, i]) => {
        const k = (t * 0.9 + i * 0.37) % 1;
        d.position.set(wolke.position.x + Math.sin(i * 2.4) * 0.3, 2.88 - k * 0.62, Math.cos(i * 1.9) * 0.14);
        d.visible = k < 0.92;
      });
    };
    tick(0);
  } else if (kind === 13) {
    // Bienenschwarm um den Kopf
    const bienen = Array.from({ length: 5 }, (_, i) => {
      const b = new THREE.Group();
      b.add(kugel(0.06, std('#ffd23f'), 0, 0, 0, 1, 0.9, 1.4));
      b.add(kugel(0.062, std('#2a2633'), 0, 0, -0.01, 1, 0.92, 0.35));
      b.add(kugel(0.04, std('#2a2633'), 0, 0, 0.08));
      const fl = [-1, 1].map((s) => {
        const f = kugel(0.05, std('#ffffff', { transparent: true, opacity: 0.7 }), s * 0.05, 0.05, 0, 1, 0.12, 0.6);
        b.add(f);
        return f;
      });
      g.add(b);
      return [b, fl, i];
    });
    tick = (t) => bienen.forEach(([b, fl, i]) => {
      const a = t * (1.5 + i * 0.23) + i * 1.3, r = 0.72 + Math.sin(t * 1.1 + i * 2) * 0.14;
      b.position.set(Math.sin(a) * r, 1.9 + Math.sin(t * 2.1 + i * 1.7) * 0.3, Math.cos(a) * r);
      b.rotation.y = a + Math.PI / 2;
      fl.forEach((f, k) => { f.rotation.z = (k ? 1 : -1) * Math.sin(t * 40 + i) * 0.7; });
    });
    tick(0);
  } else if (kind === 14) {
    // Surfbrett auf dem Rücken
    const brett = new THREE.Group();
    brett.position.set(0.05, 1.12, -0.56);
    brett.rotation.z = -0.28;
    brett.add(kugel(0.5, std('#f6f1e2', { roughness: 0.35 }), 0, 0, 0, 0.62, 2.35, 0.09));
    brett.add(kugel(0.5, std('#3ddbd9', { roughness: 0.35 }), 0, 0, -0.004, 0.2, 2.36, 0.095));
    brett.add(kugel(0.5, std('#ff5d8f', { roughness: 0.35 }), 0, 0, -0.008, 0.07, 2.37, 0.1));
    const finne = teil(new THREE.ConeGeometry(0.07, 0.2, 4), std('#2a2633'), 0, -0.85, -0.1);
    finne.rotation.x = -Math.PI / 2;
    finne.scale.x = 0.3;
    brett.add(finne);
    g.add(brett);
  }
  return { group: g, tick };
}

// ── Laden-Hüte ab Nummer 28 (Index wie skins.SKIN_HATS); Ursprung auf dem Scheitel ─────────────────────────────────
export function buildLadenHut(kind) {
  const g = new THREE.Group();
  let tick = null;
  if (kind === 28) {
    // UFO: schwebt über dem Kopf und dreht sich, darunter der Strahl
    const ufo = new THREE.Group();
    ufo.add(kugel(0.46, std('#9aa3b3', { roughness: 0.3, metalness: 0.55 }), 0, 0, 0, 1, 0.24, 1));
    ufo.add(kugel(0.2, std('#9fe6ff', { transparent: true, opacity: 0.6, roughness: 0.1 }), 0, 0.07, 0, 1, 0.85, 1));
    ufo.add(kugel(0.07, std('#6bd968'), 0, 0.1, 0));
    const lichter = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      const l = kugel(0.04, hell(i % 2 ? '#ffd23f' : '#ff5d8f'), Math.sin(a) * 0.4, -0.03, Math.cos(a) * 0.4);
      ufo.add(l);
      return l;
    });
    const strahl = teil(new THREE.CylinderGeometry(0.1, 0.34, 0.42, 20, 1, true), hell('#b8ffc9', { transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }), 0, 0.2, 0);
    g.add(ufo, strahl);
    tick = (t) => {
      ufo.position.y = 0.5 + Math.sin(t * 2) * 0.04;
      ufo.rotation.y = t * 1.4;
      ufo.rotation.z = Math.sin(t * 1.3) * 0.08;
      lichter.forEach((l, i) => { l.visible = Math.floor(t * 4 + i) % 3 !== 0; });
      strahl.material.opacity = 0.22 + Math.sin(t * 5) * 0.06;
    };
    tick(0);
  } else if (kind === 29) {
    // Hai: hat den Kopf von oben gepackt
    const hai = new THREE.Group();
    const blau = std('#5f7f9c');
    const maul = teil(new THREE.SphereGeometry(0.47, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), blau, 0, -0.34, 0);
    maul.scale.set(1, 1.15, 1.12);
    hai.add(maul);
    hai.add(teil(new THREE.SphereGeometry(0.455, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), std('#d0463f', { side: THREE.BackSide }), 0, -0.33, 0));
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2;
      const zahn = teil(new THREE.ConeGeometry(0.045, 0.11, 4), std('#ffffff'), Math.sin(a) * 0.455, -0.4, Math.cos(a) * 0.51);
      zahn.rotation.x = Math.PI;
      hai.add(zahn);
    }
    for (const s of [-1, 1]) {
      hai.add(kugel(0.05, std('#14121a'), s * 0.3, -0.02, 0.33));
      const flosse = teil(new THREE.ConeGeometry(0.1, 0.3, 4), blau, s * 0.5, -0.1, -0.05);
      flosse.rotation.z = -s * 1.9;
      flosse.scale.z = 0.3;
      hai.add(flosse);
    }
    const rueckenflosse = teil(new THREE.ConeGeometry(0.13, 0.34, 4), blau, 0, 0.3, -0.08);
    rueckenflosse.scale.x = 0.3;
    rueckenflosse.rotation.x = -0.3;
    hai.add(rueckenflosse);
    const schwanz = new THREE.Group();
    schwanz.position.set(0, 0.02, -0.46);
    schwanz.add(kugel(0.16, blau, 0, 0, -0.08, 0.7, 0.8, 1.6));
    for (const s of [-1, 1]) {
      const f = teil(new THREE.ConeGeometry(0.09, 0.3, 4), blau, 0, s * 0.12, -0.36);
      f.rotation.x = -Math.PI / 2 + s * 0.9;
      f.scale.x = 0.3;
      schwanz.add(f);
    }
    hai.add(schwanz);
    g.add(hai);
    tick = (t) => { schwanz.rotation.y = Math.sin(t * 5) * 0.45; hai.rotation.z = Math.sin(t * 2.5) * 0.04; };
  } else if (kind === 30) {
    // Kaktus im Topf
    g.add(teil(new THREE.CylinderGeometry(0.22, 0.16, 0.2, 14), std('#c96a3d'), 0, 0.08, 0));
    g.add(teil(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 14), std('#b3582f'), 0, 0.19, 0));
    const gruen = std('#3f9b4b');
    g.add(teil(new THREE.CapsuleGeometry(0.12, 0.34, 4, 12), gruen, 0, 0.47, 0));
    for (const s of [-1, 1]) {
      const quer = teil(new THREE.CapsuleGeometry(0.06, 0.12, 4, 8), gruen, s * 0.17, 0.4 + (s > 0 ? 0.1 : 0), 0);
      quer.rotation.z = Math.PI / 2;
      g.add(quer, teil(new THREE.CapsuleGeometry(0.06, 0.12, 4, 8), gruen, s * 0.25, 0.5 + (s > 0 ? 0.1 : 0), 0));
    }
    g.add(kugel(0.075, std('#ff5d8f'), 0, 0.79, 0, 1, 0.6, 1), kugel(0.035, std('#ffd23f'), 0, 0.82, 0));
  } else if (kind === 31) {
    // Vulkan: Lava läuft herunter, Brocken springen heraus, Rauch steigt auf
    g.add(teil(new THREE.CylinderGeometry(0.13, 0.42, 0.46, 9), std('#6b4a3a', { flatShading: true }), 0, 0.18, 0));
    const lava = hell('#ff6a1f');
    g.add(teil(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 9), lava, 0, 0.41, 0));
    for (const [a, l] of [[0.4, 0.3], [2.3, 0.22], [4.4, 0.34]]) {
      const p = [0, 1, 2, 3].map((i) => {
        const k = i / 3, r = 0.11 + k * l * 0.62;
        return V(Math.sin(a) * r, 0.41 - k * l, Math.cos(a) * r);
      });
      g.add(schlauch(p, (k) => 0.045 - k * 0.012, lava).mesh);
    }
    const brocken = [0, 1, 2, 3].map((i) => {
      const b = kugel(0.04, hell(i % 2 ? '#ffb02e' : '#ff6a1f'), 0, 0, 0);
      g.add(b);
      return [b, i];
    });
    const rauch = [0, 1, 2].map((i) => {
      const r = kugel(0.09, std('#8d93a6', { transparent: true, opacity: 0.7 }), 0, 0, 0);
      g.add(r);
      return [r, i];
    });
    tick = (t) => {
      brocken.forEach(([b, i]) => {
        const k = (t * 0.8 + i * 0.27) % 1, a = i * 1.7 + Math.floor(t * 0.8 + i * 0.27) * 2.4;
        b.position.set(Math.sin(a) * k * 0.3, 0.42 + Math.sin(k * Math.PI) * 0.42, Math.cos(a) * k * 0.3);
        b.visible = k < 0.95;
      });
      rauch.forEach(([r, i]) => {
        const k = (t * 0.35 + i / 3) % 1;
        r.position.set(Math.sin(t + i * 2) * 0.05 + k * 0.12, 0.5 + k * 0.55, 0);
        r.scale.setScalar(0.6 + k * 1.2);
        r.material.opacity = 0.7 * (1 - k);
      });
    };
    tick(0);
  } else if (kind === 32) {
    // Goldfischglas: der Fisch schwimmt seine Runden
    g.add(kugel(0.3, std('#7cc4ff', { transparent: true, opacity: 0.3, roughness: 0.2, depthWrite: false }), 0, 0.27, 0, 1, 0.82, 1));
    const glas = kugel(0.36, std('#e8f6ff', { transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false }), 0, 0.32, 0);
    glas.renderOrder = 3;
    g.add(glas, teil(new THREE.TorusGeometry(0.19, 0.03, 8, 20), std('#e8f6ff', { transparent: true, opacity: 0.6 }), 0, 0.64, 0));
    g.children[g.children.length - 1].rotation.x = Math.PI / 2;
    g.add(kugel(0.2, std('#e6c877'), 0, 0.045, 0, 1, 0.22, 1));
    const fisch = new THREE.Group();
    fisch.add(kugel(0.07, std('#ff8a3d'), 0, 0, 0, 0.6, 0.85, 1.3));
    const flosse = teil(new THREE.ConeGeometry(0.06, 0.1, 4), std('#ffb02e'), 0, 0, -0.12);
    flosse.rotation.x = Math.PI / 2;
    flosse.scale.x = 0.3;
    fisch.add(flosse);
    for (const s of [-1, 1]) fisch.add(kugel(0.014, std('#14121a'), s * 0.035, 0.015, 0.06));
    g.add(fisch);
    tick = (t) => {
      const a = t * 1.3;
      fisch.position.set(Math.sin(a) * 0.15, 0.28 + Math.sin(t * 2.1) * 0.05, Math.cos(a) * 0.15);
      fisch.rotation.y = a + Math.PI / 2;
      flosse.rotation.y = Math.sin(t * 9) * 0.5;
    };
    tick(0);
  } else if (kind === 33) {
    // Burger
    const zyl = (r, h, c, y, extra) => teil(new THREE.CylinderGeometry(r, r, h, 20), std(c, extra), 0, y, 0);
    g.add(zyl(0.34, 0.1, '#d99a4e', 0.03), zyl(0.39, 0.035, '#6bd968', 0.1), zyl(0.36, 0.1, '#6b3a22', 0.165), zyl(0.33, 0.045, '#e23d3d', 0.29));
    const kaese = teil(new THREE.BoxGeometry(0.6, 0.03, 0.6), std('#ffc93a'), 0, 0.235, 0);
    kaese.rotation.y = Math.PI / 4;
    g.add(kaese);
    const deckel = teil(new THREE.SphereGeometry(0.35, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#d99a4e'), 0, 0.31, 0);
    deckel.scale.y = 0.72;
    g.add(deckel);
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4, r = 0.07 + (i % 3) * 0.08;
      const hoch = Math.sqrt(Math.max(0, 1 - (r / 0.35) ** 2)) * 0.35 * 0.72;
      g.add(kugel(0.022, std('#fff5d6'), Math.sin(a) * r, 0.315 + hoch, Math.cos(a) * r, 1, 0.5, 1.5));
    }
    g.add(teil(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), std('#e9d8b0'), 0, 0.68, 0), kugel(0.05, std('#7a9a2e'), 0, 0.82, 0));
  } else if (kind === 34) {
    // Geburtstagstorte mit flackernden Kerzen
    g.add(teil(new THREE.CylinderGeometry(0.36, 0.36, 0.2, 22), std('#ff9ec4'), 0, 0.08, 0));
    g.add(teil(new THREE.CylinderGeometry(0.25, 0.25, 0.17, 22), std('#fff5e6'), 0, 0.265, 0));
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      g.add(kugel(0.055, std('#fff5e6'), Math.sin(a) * 0.31, 0.19, Math.cos(a) * 0.31));
    }
    g.add(kugel(0.06, std('#d6283a', { roughness: 0.25 }), 0, 0.39, 0));
    const flammen = ['#4d9dff', '#ffd23f', '#6bd968', '#a77bff', '#ff8a3d'].map((c, i) => {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      g.add(teil(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 6), std(c), Math.sin(a) * 0.17, 0.43, Math.cos(a) * 0.17));
      const f = teil(new THREE.ConeGeometry(0.03, 0.08, 6), hell('#ffcf4a'), Math.sin(a) * 0.17, 0.56, Math.cos(a) * 0.17);
      g.add(f);
      return f;
    });
    tick = (t) => flammen.forEach((f, i) => { f.scale.set(1, 0.8 + Math.sin(t * 17 + i * 1.9) * 0.25, 1); f.rotation.z = Math.sin(t * 9 + i) * 0.2; });
  } else if (kind === 35) {
    // Diskokugel: dreht sich, bunte Lichtpunkte ziehen ihre Kreise
    const kette = teil(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6), std('#8d93a6'), 0, 0.78, 0);
    const kugelD = teil(new THREE.IcosahedronGeometry(0.32, 2), std('#dfe6f2', { flatShading: true, roughness: 0.18, metalness: 0.35 }), 0, 0.42, 0);
    g.add(kette, kugelD, teil(new THREE.CylinderGeometry(0.07, 0.1, 0.08, 10), std('#3a3f4d'), 0, 0.04, 0));
    const punkte = ['#ff5d8f', '#3ddbd9', '#ffd23f', '#a77bff', '#6bd968', '#ff8a3d'].map((c, i) => {
      const p = teil(new THREE.OctahedronGeometry(0.035), hell(c));
      g.add(p);
      return [p, i];
    });
    tick = (t) => {
      kugelD.rotation.y = t * 1.2;
      punkte.forEach(([p, i]) => {
        const a = t * 1.6 + (i / 6) * Math.PI * 2, hoch = Math.sin(t * 1.1 + i * 1.4);
        p.position.set(Math.sin(a) * 0.5, 0.42 + hoch * 0.25, Math.cos(a) * 0.5);
        p.rotation.y = t * 3;
      });
    };
    tick(0);
  } else if (kind === 36) {
    // Insel mit Palme
    g.add(reif(0.4, 0.06, std('#4d9dff', { roughness: 0.25 }), 0.0));
    g.add(kugel(0.38, std('#ecd59a'), 0, 0.0, 0, 1, 0.36, 1));
    const stamm = [0, 1, 2, 3, 4].map((i) => V(0.05 + Math.sin(i * 0.45) * 0.12, 0.1 + i * 0.14, 0));
    g.add(schlauch(stamm, (k) => 0.05 - k * 0.015, std('#8a5a2e'), 7).mesh);
    const krone = new THREE.Group();
    krone.position.copy(stamm[4]);
    const wedel = Array.from({ length: 6 }, (_, i) => {
      const h = new THREE.Group();
      h.rotation.y = (i / 6) * Math.PI * 2;
      const blatt = kugel(0.17, std(i % 2 ? '#3f9b4b' : '#4fb35c'), 0, -0.03, 0.17, 0.42, 0.12, 1.25);
      blatt.rotation.x = 0.5;
      h.add(blatt);
      krone.add(h);
      return [h, i];
    });
    krone.add(kugel(0.045, std('#5a3a1e'), 0.04, -0.03, 0.03), kugel(0.045, std('#5a3a1e'), -0.03, -0.04, -0.02));
    g.add(krone);
    tick = (t) => wedel.forEach(([h, i]) => { h.rotation.x = Math.sin(t * 1.8 + i * 1.1) * 0.12; });
  } else if (kind === 37) {
    // Regenbogen von Wolke zu Wolke
    ['#ef4b4b', '#ff8a3d', '#ffd23f', '#6bd968', '#4d9dff', '#a77bff'].forEach((c, i) => {
      g.add(teil(new THREE.TorusGeometry(0.47 - i * 0.045, 0.026, 6, 28, Math.PI), std(c), 0, 0.02, 0));
    });
    for (const s of [-1, 1]) {
      for (const [x, y, z, r] of [[0, 0, 0, 0.13], [0.11, -0.01, 0.03, 0.1], [-0.11, -0.01, -0.02, 0.1], [0.02, 0.06, -0.05, 0.1]]) g.add(kugel(r, std('#ffffff'), s * 0.36 + x, 0.03 + y, z + 0.02));
    }
  } else if (kind === 38) {
    // Strohhut (4.12.2026, aus Blobby Volley): breite Krempe, runder Kopf, rotes Band, leicht nach hinten gekippt.
    // Der Kopf des Blobs (Radius 0,43, Mitte 0,38 unter dem Ursprung) ist auf Höhe der Krempe 0,28 breit.
    const hut = new THREE.Group();
    hut.rotation.x = -0.1;
    const stroh = std('#e8c873', { roughness: 0.85 });
    hut.add(teil(new THREE.CylinderGeometry(0.62, 0.62, 0.025, 40), stroh, 0, -0.04, 0));
    hut.add(teil(new THREE.CylinderGeometry(0.29, 0.31, 0.24, 32), stroh, 0, 0.07, 0));
    hut.add(kugel(0.29, stroh, 0, 0.19, 0, 1, 0.3, 1));
    hut.add(teil(new THREE.CylinderGeometry(0.31, 0.316, 0.07, 32), std('#d8343f', { roughness: 0.6 }), 0, 0.0, 0)); // rundum weiter als der Hutkopf, sonst flimmern die Flächen
    // Geflecht: Ringe auf der Krempe, ein Wulst am Rand
    const dunkel = std('#c9a552', { roughness: 0.9 });
    for (const r of [0.4, 0.5]) hut.add(reif(r, 0.006, dunkel, -0.026));
    hut.add(reif(0.62, 0.016, dunkel, -0.04));
    g.add(hut);
  } else if (kind === 39) {
    // Sonnenbrille (4.12.2026, aus Blobby Volley): zwei dunkle Gläser vor den Augen (Augenhöhe 0,32 unter dem Ursprung),
    // ein Bügel läuft vorn als Steg über die Gläser und an den Seiten bis hinter die Ohren. Die Augen darunter blendet
    // avatars.js aus (ohneAugen), sonst stächen sie durch die Gläser.
    const glas = std('#1b1f2a', { roughness: 0.12, metalness: 0.5 });
    for (const s of [-1, 1]) {
      const linse = kugel(0.15, glas, s * 0.165, -0.32, 0.43, 1, 0.78, 0.32);
      linse.rotation.y = s * 0.4;
      g.add(linse);
    }
    const buegel = new THREE.Group();
    buegel.position.y = -0.28;
    buegel.rotation.x = -Math.PI / 2;
    const bogen = teil(new THREE.TorusGeometry(0.44, 0.018, 8, 48, Math.PI + 0.5), std('#2b2f3a', { roughness: 0.5 }));
    bogen.rotation.z = Math.PI - 0.25; // vorn herum, von hinter dem einen Ohr bis hinter das andere
    buegel.add(bogen);
    g.add(buegel);
  }
  // Sonnenbrille: die Augen des Gesichts gehören darunter (avatars.js blendet sie aus, solange der Hut sichtbar ist)
  return { group: g, tick, ohneAugen: kind === 39 };
}
