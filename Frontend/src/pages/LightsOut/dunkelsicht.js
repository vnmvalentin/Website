// dunkelsicht.js — was man nur ohne Licht sieht. Baustein für alle Ebenen von Lights Out.
//
// Die Dunkelkur wirkt auch auf einen selbst: Haben sich die Augen an die Dunkelheit gewöhnt, tauchen Schrift,
// Handabdrücke und Fußspuren auf, die im Lampenlicht nicht zu sehen sind. Wer die Lampe anmacht, verliert sie
// sofort wieder. So wird „Licht an oder aus“ zu einer Entscheidung: Mit Licht ist man sicherer, ohne Licht sieht
// man, was hier geschehen ist.
//
// Die Zeichen sind flache Flächen dicht vor Wand oder Boden, ohne eigenes Licht (unbeleuchtetes Material, bewusst
// blass und unter der Schwelle des Nachleuchtens — kein Leuchtrand). Ihre Deckkraft folgt den Augen:
// update(adapt, licht, dt) mit adapt 0…1 (player.adapt) und licht = Lampe brennt gerade.
import * as THREE from 'three';

/** Blasses Grüngrau wie nachleuchtende Farbe; bleibt dunkel genug, dass es nicht strahlt */
const FARBE = '#b9d6c2';

function leinwand(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

/** Kleiner Zufall mit Startwert — dieselbe Schrift sieht bei jedem Start gleich aus */
function zufall(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function textur(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Mit dem Finger an die Wand geschrieben: ungleiche Buchstaben, verwischt, Zeilen fallen leicht ab. */
function schriftTextur(zeilen, seed) {
  const rng = zufall(seed);
  const [c, x] = leinwand(1024, 512);
  const hoehe = Math.min(150, 400 / zeilen.length);
  x.textBaseline = 'middle';
  x.lineCap = 'round';
  zeilen.forEach((zeile, i) => {
    let size = hoehe * 0.82;
    const font = () => { x.font = `${Math.round(size)}px "Special Elite", Georgia, serif`; };
    font();
    while (x.measureText(zeile).width > 900 && size > 30) { size -= 3; font(); }
    const breit = x.measureText(zeile).width;
    let px = (1024 - breit) / 2 + (rng() - 0.5) * 30;
    const py = 256 + (i - (zeilen.length - 1) / 2) * hoehe;
    const fall = (rng() - 0.3) * 0.05;
    for (const ch of zeile) {
      const w = x.measureText(ch).width;
      x.save();
      x.translate(px + w / 2, py + (px - 512) * fall + (rng() - 0.5) * 8);
      x.rotate((rng() - 0.5) * 0.14);
      // zweimal leicht versetzt: wirkt wie mit zwei Fingern gezogen
      x.fillStyle = 'rgba(185,214,194,0.5)';
      x.fillText(ch, -w / 2 + 3, 3);
      x.fillStyle = FARBE;
      x.fillText(ch, -w / 2, 0);
      x.restore();
      px += w;
    }
    // Wischer nach unten, wo die Hand abgerutscht ist
    for (let k = 0; k < 3; k++) {
      const sx = (1024 - breit) / 2 + rng() * breit;
      const g = x.createLinearGradient(0, py, 0, py + 60 + rng() * 50);
      g.addColorStop(0, 'rgba(185,214,194,0.35)');
      g.addColorStop(1, 'rgba(185,214,194,0)');
      x.fillStyle = g;
      x.fillRect(sx, py, 5 + rng() * 6, 110);
    }
  });
  return textur(c);
}

/** Abdruck einer flachen Hand: Ballen, vier Finger, Daumen; unten verwischt. */
function handTextur(seed) {
  const rng = zufall(seed);
  const [c, x] = leinwand(128, 160);
  x.fillStyle = FARBE;
  x.beginPath();
  x.ellipse(64, 104, 30, 34, 0, 0, Math.PI * 2);
  x.fill();
  const finger = [[-26, -0.24, 44], [-9, -0.07, 56], [9, 0.07, 54], [25, 0.22, 44]];
  for (const [dx, rot, len] of finger) {
    x.save();
    x.translate(64 + dx, 78);
    x.rotate(rot + (rng() - 0.5) * 0.08);
    x.beginPath();
    x.roundRect(-7, -len, 14, len, 7);
    x.fill();
    x.restore();
  }
  x.save();
  x.translate(92, 108);
  x.rotate(1.0);
  x.beginPath();
  x.roundRect(-7, -38, 14, 38, 7);
  x.fill();
  x.restore();
  // Lücken, wo die Haut nicht auflag
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 26; i++) {
    x.fillStyle = `rgba(0,0,0,${0.25 + rng() * 0.5})`;
    x.beginPath();
    x.ellipse(24 + rng() * 80, 20 + rng() * 120, 2 + rng() * 7, 1 + rng() * 3, rng() * 3, 0, Math.PI * 2);
    x.fill();
  }
  x.globalCompositeOperation = 'source-over';
  const g = x.createLinearGradient(0, 120, 0, 160);
  g.addColorStop(0, 'rgba(185,214,194,0.4)');
  g.addColorStop(1, 'rgba(185,214,194,0)');
  x.fillStyle = g;
  x.fillRect(40, 122, 48, 38);
  return textur(c);
}

/** Abdruck eines nackten Fußes (Ferse unten, Zehen oben). links = gespiegelt. */
function fussTextur(seed) {
  const rng = zufall(seed);
  const [c, x] = leinwand(96, 192);
  x.fillStyle = FARBE;
  x.beginPath();
  x.ellipse(46, 150, 22, 28, 0, 0, Math.PI * 2);      // Ferse
  x.ellipse(52, 74, 28, 40, 0.12, 0, Math.PI * 2);     // Ballen
  x.fill();
  x.beginPath();
  x.ellipse(38, 112, 12, 26, 0.1, 0, Math.PI * 2);     // schmale Außenkante dazwischen
  x.fill();
  [[26, 30, 11], [44, 20, 9], [58, 20, 8], [70, 26, 7], [80, 36, 6]].forEach(([zx, zy, r]) => {
    x.beginPath();
    x.ellipse(zx, zy, r, r * 1.2, 0, 0, Math.PI * 2);
    x.fill();
  });
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 20; i++) {
    x.fillStyle = `rgba(0,0,0,${0.2 + rng() * 0.5})`;
    x.beginPath();
    x.ellipse(20 + rng() * 60, 20 + rng() * 150, 2 + rng() * 6, 1 + rng() * 3, rng() * 3, 0, Math.PI * 2);
    x.fill();
  }
  return textur(c);
}

/**
 * @param {{ scene: THREE.Object3D, keep: (x:any)=>any }} p
 */
export function createDunkelsicht({ scene, keep }) {
  /** @type {{ mesh: THREE.Mesh, mat: THREE.MeshBasicMaterial, staerke: number, x:number, y:number, z:number }[]} */
  const zeichen = [];
  const texturen = new Map();
  const tex = (name, bauen) => {
    if (!texturen.has(name)) texturen.set(name, keep(bauen()));
    return texturen.get(name);
  };
  let sicht = 0;

  /**
   * Fläche dicht vor einer Wand (n = Richtung in den Raum, [nx, nz]) oder auf dem Boden (n = 'boden').
   * dreh = Drehung in der Fläche (Bogenmaß).
   */
  function flaeche(map, w, h, { x, y = 0, z, n = 'boden', dreh = 0, staerke = 1 }) {
    const mat = keep(new THREE.MeshBasicMaterial({
      map, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false, color: 0x9aa59e,
    }));
    const mesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), mat);
    if (n === 'boden') {
      mesh.rotation.set(-Math.PI / 2, 0, dreh);
      mesh.position.set(x, y + 0.012, z);
    } else {
      mesh.rotation.order = 'YXZ';
      mesh.rotation.set(0, Math.atan2(n[0], n[1]), dreh);
      mesh.position.set(x + n[0] * 0.012, y, z + n[1] * 0.012);
    }
    mesh.renderOrder = 3;
    mesh.visible = false;
    scene.add(mesh);
    const eintrag = { mesh, mat, staerke, x, y, z };
    zeichen.push(eintrag);
    return eintrag;
  }

  return {
    zeichen,
    /** Schrift an der Wand. zeilen = Text je Zeile, w/h = Größe in Metern. */
    schrift(zeilen, ort, { w = 2.4, h = 1.2, seed = 7 } = {}) {
      return flaeche(tex(`s:${zeilen.join('|')}:${seed}`, () => schriftTextur(zeilen, seed)), w, h, ort);
    },
    /** Handabdruck (Wand oder Möbel). */
    hand(ort, { groesse = 0.2, seed = 3 } = {}) {
      return flaeche(tex(`h:${seed % 4}`, () => handTextur(seed % 4 + 11)), groesse * 0.8, groesse, { staerke: 0.85, ...ort });
    },
    /** Fußabdruck am Boden; dreh = Laufrichtung, links = linker Fuß. */
    fuss(ort, { links = false, seed = 5 } = {}) {
      const e = flaeche(tex(`f:${seed % 3}`, () => fussTextur(seed % 3 + 23)), 0.105, 0.25, { staerke: 0.75, ...ort, n: 'boden' });
      if (links) e.mesh.scale.x = -1;
      return e;
    },
    /** Wie deutlich die Zeichen gerade zu sehen sind (0…1) — für Regie und Prüfstand. */
    get sicht() { return sicht; },
    /**
     * @param {number} adapt  wie weit sich die Augen gewöhnt haben (0…1)
     * @param {boolean} licht die eigene Lampe brennt
     * @param {number} dt
     */
    update(adapt, licht, dt) {
      // Erst ab halber Gewöhnung tauchen sie auf; im Licht sind sie in einem Wimpernschlag weg
      const ziel = licht ? 0 : THREE.MathUtils.smoothstep(adapt, 0.5, 1);
      const tempo = ziel < sicht ? 9 : 1.4;
      sicht += (ziel - sicht) * Math.min(1, dt * tempo);
      if (sicht < 0.004) sicht = 0;
      for (const e of zeichen) {
        e.mat.opacity = sicht * e.staerke;
        e.mesh.visible = sicht > 0;
      }
    },
  };
}
