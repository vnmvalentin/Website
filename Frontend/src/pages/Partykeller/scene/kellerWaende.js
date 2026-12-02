// scene/kellerWaende.js — Wände im Untergeschoss (seit 29.11.2026, Nutzer: „im Keller die Wände cooler machen, die sind
// sehr nackig und langweilig“): Schallschutz-Schaum in den Karaoke-Kabinen, gemusterte Tapete im Flur und in der Lobby,
// eine Lichtleiste unter der Decke und gerahmte Plakate. Die Muster sind gemalt (Canvas) und kacheln nach Metern — dafür
// gibt keller3d.js jedem Kasten Textur-Koordinaten in Metern (uvMeter).
import * as THREE from "three";

/** Textur-Koordinaten eines Kastens in Metern (je Fläche: Breite × Höhe), damit Muster nicht gestreckt werden. */
export function uvMeter(geo, w, h, d, kachel = 1) {
  const uv = geo.attributes.uv;
  // Flächen von BoxGeometry: +x, −x (Tiefe × Höhe), +y, −y (Breite × Tiefe), +z, −z (Breite × Höhe), je 4 Ecken
  const mass = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f += 1) {
    for (let k = 0; k < 4; k += 1) {
      const i = f * 4 + k;
      uv.setXY(i, (uv.getX(i) * mass[f][0]) / kachel, (uv.getY(i) * mass[f][1]) / kachel);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

function canvas(n) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  return [c, c.getContext("2d")];
}

/** Schaumstoff-Platten mit Keilen (Kabinen): je Platte 4 × 4 Keile, abwechselnd quer und längs — Licht von oben links. */
export function schaumTextur() {
  const [c, x] = canvas(256);
  x.fillStyle = "#2c2140";
  x.fillRect(0, 0, 256, 256);
  const z = 64;
  for (let j = 0; j < 4; j += 1) {
    for (let i = 0; i < 4; i += 1) {
      const quer = (i + j) % 2 === 0;
      const x0 = i * z;
      const y0 = j * z;
      for (let k = 0; k < 4; k += 1) {
        // vier Keile je Feld: helle Kante oben/links, dunkle unten/rechts
        const g = quer ? x.createLinearGradient(0, y0 + k * 16, 0, y0 + k * 16 + 16) : x.createLinearGradient(x0 + k * 16, 0, x0 + k * 16 + 16, 0);
        g.addColorStop(0, "#5a4680");
        g.addColorStop(0.45, "#3a2c56");
        g.addColorStop(1, "#1b1428");
        x.fillStyle = g;
        if (quer) x.fillRect(x0 + 1, y0 + k * 16, z - 2, 16);
        else x.fillRect(x0 + k * 16, y0 + 1, 16, z - 2);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Tapete (Flur und Lobby): dunkles Aubergine mit feinen Rauten in mattem Gold und schmalen Streifen. */
export function tapeteTextur() {
  const [c, x] = canvas(256);
  x.fillStyle = "#3a2c4e";
  x.fillRect(0, 0, 256, 256);
  x.fillStyle = "#43345a";
  for (let i = 0; i < 4; i += 1) x.fillRect(i * 64 + 28, 0, 8, 256);
  x.strokeStyle = "rgba(201, 160, 92, 0.55)";
  x.lineWidth = 2;
  for (let j = 0; j < 4; j += 1) {
    for (let i = 0; i < 4; i += 1) {
      const cx = i * 64 + 32;
      const cy = j * 64 + 32;
      x.beginPath();
      x.moveTo(cx, cy - 18);
      x.lineTo(cx + 12, cy);
      x.lineTo(cx, cy + 18);
      x.lineTo(cx - 12, cy);
      x.closePath();
      x.stroke();
      x.fillStyle = "rgba(201, 160, 92, 0.5)";
      x.fillRect(cx - 2, cy - 2, 4, 4);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Ein Plakat (Canvas): Titel, Untertitel, Farbe — mit gemaltem Mikrofon. */
export function plakatTextur(titel, unter, farbe) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 360;
  const x = c.getContext("2d");
  x.fillStyle = "#141019";
  x.fillRect(0, 0, 256, 360);
  x.strokeStyle = farbe;
  x.lineWidth = 6;
  x.strokeRect(10, 10, 236, 340);
  // Mikrofon: Kopf, Gitter, Griff
  x.fillStyle = farbe;
  x.beginPath();
  x.arc(128, 120, 46, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = "#141019";
  x.lineWidth = 4;
  for (let i = -2; i <= 2; i += 1) {
    x.beginPath();
    x.moveTo(128 + i * 18, 78);
    x.lineTo(128 + i * 18, 162);
    x.stroke();
  }
  x.fillStyle = "#e9e4f2";
  x.fillRect(116, 164, 24, 70);
  x.textAlign = "center";
  // Titel und Zeile darunter so klein wie nötig, damit sie in den Rahmen passen (innen 236 px; Rand je 12 px Luft —
  // seit dem 29.11.2026: „SING LAUTER“ neben Kabine 4 lief über den Rahmen hinaus, Nutzer: „Plakat ein bisschen bugged“)
  const passend = (text, gross, gewicht, familie) => {
    let px = gross;
    x.font = `${gewicht} ${px}px ${familie}`;
    while (px > 12 && x.measureText(text).width > 212) {
      px -= 1;
      x.font = `${gewicht} ${px}px ${familie}`;
    }
  };
  x.fillStyle = farbe;
  passend(titel, 40, 900, "Gabarito, Arial, sans-serif");
  x.fillText(titel, 128, 290);
  x.fillStyle = "#e9e4f2";
  passend(unter, 20, 700, "Arial, sans-serif");
  x.fillText(unter, 128, 322);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
