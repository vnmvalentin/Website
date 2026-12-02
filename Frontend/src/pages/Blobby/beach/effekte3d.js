// beach/effekte3d.js — was man in Blobby 3D beim Schlag sieht (18.11.2026: „mehr Effekte beim Schlag gegen den Ball“):
//   Treffer   ein Ring, der vom Ball aus aufgeht, und Funken, die wegspritzen — weiß beim Schlag, hellblau beim
//             Zuspiel, orange und kräftiger beim Schmetterball
//   Schweif   hinter einem Schmetterball, bis der nächste ihn berührt oder er landet
//   Landung   Sand spritzt auf, ein flacher Ring läuft über den Boden
// Alles kleine Schilder (Sprites) aus zwei Texturen, flach gefärbt, ohne Leuchten. Die Schilder werden einmal angelegt
// und wiederverwendet — beim Schlag entsteht nichts Neues, das Bild stockt nicht.
import * as THREE from "three";

const FARBE = { 1: 0xffffff, 2: 0x8fd3ff, 3: 0xff7a2e };
const STAERKE = { 1: { n: 10, tempo: 360, ring: 96 }, 2: { n: 8, tempo: 280, ring: 80 }, 3: { n: 20, tempo: 620, ring: 150 } };
const SAND = 0xf2dfb6;

function textur(male) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  male(c.getContext("2d"));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** @returns {{ treffer, landung, spur, update, dispose }} */
export function erzeugeEffekte(scene) {
  const punktTex = textur((g) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(32, 32, 26, 0, Math.PI * 2); g.fill(); });
  const ringTex = textur((g) => { g.strokeStyle = "#fff"; g.lineWidth = 7; g.beginPath(); g.arc(32, 32, 26, 0, Math.PI * 2); g.stroke(); });
  const frei = [punktTex, ringTex];
  const mache = (tex, n) => Array.from({ length: n }, () => {
    // Ohne Tiefenprüfung: Ring und Funken entstehen IM Ball und wären sonst die ersten Bilder lang von ihm verdeckt
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
    frei.push(mat);
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    sp.renderOrder = 4;
    scene.add(sp);
    return { sp, mat, leben: 0, dauer: 1, vx: 0, vy: 0, vz: 0, g: 0, von: 1, bis: 1, deck: 1 };
  });
  const funken = mache(punktTex, 72);
  const ringe = mache(ringTex, 8);
  // Flacher Ring am Boden für die Landung
  const bodenMat = new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, color: SAND });
  const bodenGeo = new THREE.PlaneGeometry(1, 1);
  frei.push(bodenMat, bodenGeo);
  const boden = { mesh: new THREE.Mesh(bodenGeo, bodenMat), leben: 0, dauer: 1 };
  boden.mesh.rotation.x = -Math.PI / 2;
  boden.mesh.visible = false;
  boden.mesh.renderOrder = 2;
  scene.add(boden.mesh);

  let naechster = 0;
  const hash = (i) => Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1);
  function nimm(liste) {
    // Das Schild mit dem wenigsten Restleben wiederverwenden
    let best = liste[0];
    for (const e of liste) { if (e.leben <= 0) return e; if (e.leben < best.leben) best = e; }
    return best;
  }
  function funke(x, y, z, farbe, { vx = 0, vy = 0, vz = 0, g = 0, dauer = 420, von = 9, bis = 2, deck = 1 }) {
    const e = nimm(funken);
    e.sp.position.set(x, y, z);
    e.mat.color.set(farbe);
    Object.assign(e, { vx, vy, vz, g, dauer, leben: dauer, von, bis, deck });
    e.sp.visible = true;
  }

  /** Ballberührung. art: 1 Schlag, 2 Zuspiel, 3 Schmetterball (wie ev[1] aus sim.js) */
  function treffer(pos, art) {
    const s = STAERKE[art] || STAERKE[1];
    const farbe = FARBE[art] || FARBE[1];
    const r = nimm(ringe);
    r.sp.position.copy(pos);
    r.mat.color.set(farbe);
    Object.assign(r, { dauer: art === 3 ? 340 : 260, leben: art === 3 ? 340 : 260, von: 26, bis: s.ring, deck: 0.9 });
    r.sp.visible = true;
    for (let i = 0; i < s.n; i++) {
      // Gleichmäßig über die Kugel verteilte Richtungen, je Schlag leicht gedreht
      const k = naechster++;
      const y = 1 - ((i + 0.5) / s.n) * 2, ring = Math.sqrt(1 - y * y), a = i * 2.39996 + hash(k) * 6.28;
      const tempo = s.tempo * (0.55 + hash(k + 7) * 0.6);
      funke(pos.x, pos.y, pos.z, i % 3 === 0 ? 0xffffff : farbe, {
        vx: Math.cos(a) * ring * tempo, vy: y * tempo + 60, vz: Math.sin(a) * ring * tempo,
        g: 900, dauer: 320 + hash(k + 3) * 260, von: art === 3 ? 13 : 9, bis: 2,
      });
    }
  }

  /** Der Ball ist im Sand gelandet */
  function landung(pos) {
    boden.mesh.position.set(pos.x, 1.2, pos.z);
    boden.leben = boden.dauer = 420;
    boden.mesh.visible = true;
    for (let i = 0; i < 14; i++) {
      const k = naechster++;
      const a = (i / 14) * Math.PI * 2 + hash(k) * 0.5, tempo = 120 + hash(k + 5) * 170;
      funke(pos.x, 6, pos.z, SAND, { vx: Math.cos(a) * tempo, vy: 180 + hash(k + 9) * 220, vz: Math.sin(a) * tempo, g: 1100, dauer: 380 + hash(k + 2) * 240, von: 11, bis: 3, deck: 0.85 });
    }
  }

  /** Schweif hinter dem Schmetterball: in jedem Bild einen verblassenden Punkt an der Stelle des Balls lassen */
  function spur(pos, groesse) {
    funke(pos.x, pos.y, pos.z, FARBE[3], { dauer: 190, von: groesse * 1.5, bis: groesse * 0.3, deck: 0.38 });
  }

  function update(dtMs) {
    const dt = dtMs / 1000;
    for (const liste of [funken, ringe]) {
      for (const e of liste) {
        if (e.leben <= 0) continue;
        e.leben -= dtMs;
        if (e.leben <= 0) { e.sp.visible = false; continue; }
        const t = 1 - e.leben / e.dauer;
        e.vy -= e.g * dt;
        e.sp.position.x += e.vx * dt;
        e.sp.position.y = Math.max(2, e.sp.position.y + e.vy * dt);
        e.sp.position.z += e.vz * dt;
        const gr = e.von + (e.bis - e.von) * t;
        e.sp.scale.set(gr, gr, 1);
        e.mat.opacity = e.deck * (1 - t * t);
      }
    }
    if (boden.leben > 0) {
      boden.leben -= dtMs;
      const t = 1 - Math.max(0, boden.leben) / boden.dauer;
      boden.mesh.visible = boden.leben > 0;
      boden.mesh.scale.setScalar(40 + t * 150);
      bodenMat.opacity = 0.75 * (1 - t);
    }
  }

  function dispose() {
    for (const e of [...funken, ...ringe]) scene.remove(e.sp);
    scene.remove(boden.mesh);
    for (const d of frei) d.dispose();
  }

  return { treffer, landung, spur, update, dispose };
}
