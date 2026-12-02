// zahlenschloss.js — das Schloss an der Haustür im Wald als Gegenstand zum Anfassen: je Zeichen ein Messingrad mit
// den Ziffern 0–9, darüber und darunter ein Pfeil, unten ein Riegel. Man zielt mit dem Fadenkreuz auf einen Pfeil
// und drückt E (oder klickt); der Riegel prüft die Stellung. Vorher wurden die Ziffern getippt und standen nur in
// einer Einblendung — der Nutzer wollte ein Schloss, an dem man dreht.
//
// Die Gruppe schaut mit +z zum Spieler, x nach rechts, y nach oben; (0, 0) ist die Mitte der Räder.
import * as THREE from 'three';
import { drawSymbol } from './symbols';

const ABSTAND = 0.145;  // von Rad zu Rad
const RAD_R = 0.056;
const PFEIL_Y = 0.108;
const RIEGEL_Y = -0.205;
const FENSTER = 0.021;  // halbe Höhe des Sichtfensters: genau eine Ziffer
const SCHRITT = (Math.PI * 2) / 10;

function leinwand(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

/** Ziffern 0–9 untereinander auf Messing: wird um das Rad gewickelt. */
function ziffernTextur() {
  // Ein Feld ist so breit wie das Rad und so hoch wie ein Zehntel seines Umfangs — sonst stehen die Ziffern gestaucht da
  const B = 168;
  const [c, x] = leinwand(B, 640);
  x.fillStyle = '#b39a5e';
  x.fillRect(0, 0, B, 640);
  for (let k = 0; k < 10; k++) {
    // Kerbe zwischen den Ziffern
    x.fillStyle = 'rgba(20,14,6,0.55)';
    x.fillRect(0, k * 64 - 1, B, 2);
    x.fillStyle = '#0d0905';
    x.font = 'bold 54px Georgia, serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(String(k), B / 2, k * 64 + 35);
  }
  // Abrieb
  x.fillStyle = 'rgba(40,30,12,0.18)';
  for (let i = 0; i < 90; i++) x.fillRect((i * 37) % B, (i * 151) % 640, 14, 1);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Messingleiste mit den Zeichen in der Reihenfolge der Räder. */
function zeichenTextur(order) {
  const w = 96 * order.length;
  const [c, x] = leinwand(w, 96);
  const g = x.createLinearGradient(0, 0, 0, 96);
  g.addColorStop(0, '#8c7442');
  g.addColorStop(1, '#5e4b28');
  x.fillStyle = g;
  x.fillRect(0, 0, w, 96);
  x.strokeStyle = 'rgba(0,0,0,0.5)';
  x.lineWidth = 5;
  x.strokeRect(4, 4, w - 8, 88);
  order.forEach((id, i) => {
    drawSymbol(x, id, 48 + i * 96 + 1.5, 49.5, 58, { fill: 'rgba(255,240,200,0.3)' });
    drawSymbol(x, id, 48 + i * 96, 48, 58, { fill: '#1a1208' });
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Mantel eines liegenden Rads (Achse = x). Bildkoordinate v läuft einmal um den Umfang, die Ziffern stehen aufrecht. */
function radGeometrie(breite) {
  const n = 40;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let j = 0; j <= n; j++) {
    const a = (j / n) * Math.PI * 2;
    const y = Math.sin(a) * RAD_R;
    const z = Math.cos(a) * RAD_R;
    pos.push(-breite / 2, y, z, breite / 2, y, z);
    uv.push(0, j / n, 1, j / n);
    if (j < n) {
      const k = j * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Drehwinkel, bei dem die Ziffer k nach vorn zeigt */
const winkel = (k) => (1 - (k + 0.5) / 10) * Math.PI * 2;

/**
 * @param {{ keep: (x:any)=>any, order: string[] }} p  order = Zeichen der Räder von links nach rechts
 */
export function buildCodeLock({ keep, order }) {
  const n = order.length;
  const group = new THREE.Group();
  const breite = ABSTAND * n + 0.09;
  // Alles matt und dunkel: Man steht mit der Taschenlampe einen Meter davor — mit Glanz oder hellen Farben war das
  // ganze Schloss im Lichtkegel weiß und keine Ziffer zu lesen.
  const eisen = keep(new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 1 }));
  const dunkel = keep(new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 1 }));
  const messing = keep(new THREE.MeshStandardMaterial({ color: 0x4e3f20, roughness: 1 }));
  const teil = (geo, mat, x, y, z, eltern = group) => {
    const m = new THREE.Mesh(keep(geo), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    eltern.add(m);
    return m;
  };

  // Grundplatte mit vier Nieten, oben die Leiste mit den Zeichen
  teil(new THREE.BoxGeometry(breite, 0.58, 0.018), eisen, 0, 0.005, 0.009);
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    teil(new THREE.SphereGeometry(0.009, 8, 6), dunkel, sx * (breite / 2 - 0.022), 0.005 + sy * 0.268, 0.02);
  }
  const leiste = teil(new THREE.PlaneGeometry(ABSTAND * n, 0.095),
    keep(new THREE.MeshStandardMaterial({ map: keep(zeichenTextur(order)), color: 0x6a6252, roughness: 1 })), 0, 0.225, 0.0195);
  leiste.castShadow = false;

  const radGeo = keep(radGeometrie(0.092));
  const radMat = keep(new THREE.MeshStandardMaterial({ map: keep(ziffernTextur()), color: 0x6e6658, roughness: 1 }));
  const pfeilGeo = keep(new THREE.CylinderGeometry(0.034, 0.034, 0.016, 3));
  pfeilGeo.rotateX(-Math.PI / 2); // Spitze nach oben, Fläche zum Spieler

  /** @type {{ rad: THREE.Mesh, ist: number, soll: number, auf: THREE.Mesh, ab: THREE.Mesh }[]} */
  const spalten = [];
  /** Alle Knöpfe: Pfeile und Riegel — für Schweben und Drücken */
  const knoepfe = [];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * ABSTAND;
    // Schacht, in dem das Rad sitzt: zwei Wangen und ein dunkler Grund
    teil(new THREE.BoxGeometry(0.11, 0.13, 0.004), dunkel, x, 0, 0.02).castShadow = false;
    for (const s of [-1, 1]) teil(new THREE.BoxGeometry(0.008, 0.13, 0.07), eisen, x + s * 0.052, 0, 0.05);
    // Blende über und unter dem Sichtfenster: Zu sehen ist nur die Ziffer, die gilt
    for (const s of [-1, 1]) teil(new THREE.BoxGeometry(0.112, 0.065 - FENSTER, 0.006), eisen, x, s * (FENSTER + (0.065 - FENSTER) / 2), 0.087);
    const rad = new THREE.Mesh(radGeo, radMat);
    rad.position.set(x, 0, 0.03);
    rad.rotation.x = winkel(0);
    rad.castShadow = true;
    group.add(rad);
    const auf = teil(pfeilGeo, messing, x, PFEIL_Y, 0.027);
    const ab = teil(pfeilGeo, messing, x, -PFEIL_Y, 0.027);
    ab.rotation.z = Math.PI;
    const sp = { rad, ist: winkel(0), soll: winkel(0), auf, ab };
    spalten.push(sp);
    knoepfe.push({ type: 'up', i, mesh: auf, druck: 0 }, { type: 'down', i, mesh: ab, druck: 0 });
  }

  // Riegel: Querstange in zwei Führungen. Ziehen = nach unten.
  const riegel = new THREE.Group();
  riegel.position.set(0, RIEGEL_Y, 0);
  group.add(riegel);
  teil(new THREE.BoxGeometry(breite - 0.1, 0.03, 0.026), messing, 0, 0, 0.045, riegel);
  for (const s of [-1, 1]) {
    teil(new THREE.BoxGeometry(0.022, 0.03, 0.03), messing, s * (breite / 2 - 0.07), 0, 0.03, riegel);
    teil(new THREE.BoxGeometry(0.034, 0.085, 0.012), dunkel, s * (breite / 2 - 0.07), RIEGEL_Y - 0.012, 0.022);
  }
  const riegelKnopf = { type: 'lever', i: -1, mesh: riegel, druck: 0 };
  knoepfe.push(riegelKnopf);

  let schwebt = null;
  let offen = false;
  let ruckeln = 0;

  return {
    group,
    /**
     * Worauf der Blick trifft. lx, ly = Treffpunkt in der Ebene des Schlosses (Koordinaten der Gruppe).
     * @returns {{ type:'up'|'down'|'lever', i:number }|null}
     */
    hit(lx, ly) {
      if (offen) return null;
      if (Math.abs(ly - RIEGEL_Y) < 0.04 && Math.abs(lx) < breite / 2 - 0.02) return { type: 'lever', i: -1 };
      const i = Math.round(lx / ABSTAND + (n - 1) / 2);
      if (i < 0 || i >= n || Math.abs(lx - (i - (n - 1) / 2) * ABSTAND) > 0.066) return null;
      // Auf dem Rad selbst: obere Hälfte dreht hoch, untere runter — so trifft man auch ohne den kleinen Pfeil
      if (ly > 0.006 && ly < 0.16) return { type: 'up', i };
      if (ly < -0.006 && ly > -0.16) return { type: 'down', i };
      return null;
    },
    /** Rad i um eine Ziffer weiter (dir = +1 hoch, −1 runter) */
    turn(i, dir) {
      spalten[i].soll -= dir * SCHRITT;
      const k = knoepfe.find((b) => b.i === i && b.type === (dir > 0 ? 'up' : 'down'));
      if (k) k.druck = 1;
    },
    /** Riegel gezogen: stimmt die Stellung, bleibt er unten; sonst ruckt er nur. */
    lever(richtig) {
      riegelKnopf.druck = 1;
      if (richtig) offen = true; else ruckeln = 0.35;
    },
    /** Welcher Knopf unter dem Fadenkreuz liegt (oder null) */
    hover(btn) { schwebt = btn; },
    update(dt) {
      for (const sp of spalten) {
        const d = sp.soll - sp.ist;
        if (Math.abs(d) > 1e-4) {
          sp.ist += d * Math.min(1, dt * 16);
          sp.rad.rotation.x = sp.ist;
        }
      }
      for (const b of knoepfe) {
        b.druck = Math.max(0, b.druck - dt * 5);
        const an = schwebt && schwebt.type === b.type && schwebt.i === b.i;
        if (b.type === 'lever') {
          const unten = offen ? 1 : b.druck;
          b.mesh.position.y = RIEGEL_Y - unten * 0.034 + (ruckeln > 0 ? Math.sin(ruckeln * 70) * 0.004 : 0);
          b.mesh.position.z = an && !offen ? 0.006 : 0;
        } else {
          b.mesh.position.z = 0.027 - b.druck * 0.008;
          b.mesh.scale.setScalar(an ? 1.22 : 1);
        }
      }
      ruckeln = Math.max(0, ruckeln - dt);
    },
  };
}
