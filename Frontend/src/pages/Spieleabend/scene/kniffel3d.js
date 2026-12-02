// scene/kniffel3d.js — Kniffel auf dem Tisch: fünf Würfel in einer runden Filzschale.
//
// Beim Wurf springen die freien Würfel hoch, drehen sich und landen mit der gewürfelten Zahl oben. Gehaltene Würfel
// liegen in einer Reihe vor dem Platz, der gerade dran ist — so sehen alle, was er behält. Den Punktezettel zeigt die
// Seite daneben (ui/KniffelZettel.jsx); gewürfelt wird mit dem Knopf in der Statuszeile oder der Leertaste.
//
// Schnittstelle wie alle Spielobjekte (siehe vierGewinnt3d.js): setze, treffer, hover, klick, update, anker, restZeit.
import * as THREE from "three";

const W = 0.21; // Kantenlänge eines Würfels
const SCHALE_R = 1.05;
const HALTE_R = 1.5; // so weit vor der Tischmitte liegen gehaltene Würfel
const ROLL = 0.95; // Dauer eines Wurfs (s)

// Augen je Seite des Würfels in der Reihenfolge der Box-Seiten: +x, −x, +y, −y, +z, −z (gegenüber ergibt immer 7)
const SEITEN = [3, 4, 1, 6, 2, 5];
// Drehung, mit der die Augenzahl oben liegt: [x, z]
const OBEN = { 1: [0, 0], 6: [Math.PI, 0], 2: [-Math.PI / 2, 0], 5: [Math.PI / 2, 0], 3: [0, Math.PI / 2], 4: [0, -Math.PI / 2] };
const PUNKTE = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

function augenTextur(n) {
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 96;
  const g = c.getContext("2d");
  g.fillStyle = "#f4efe2";
  g.fillRect(0, 0, 96, 96);
  g.strokeStyle = "rgba(60, 40, 20, 0.25)";
  g.lineWidth = 4;
  g.strokeRect(2, 2, 92, 92);
  g.fillStyle = n === 1 ? "#c8372d" : "#22201f";
  for (const [x, y] of PUNKTE[n]) {
    g.beginPath();
    g.arc(48 + x * 25, 48 + y * 25, n === 1 ? 13 : 9.5, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createKniffelSpiel({ low = false, sound, platzRichtung }) {
  const group = new THREE.Group();
  const texs = SEITEN.map(augenTextur);
  const seitenMats = texs.map((t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 }));
  const filz = new THREE.MeshStandardMaterial({ color: "#0e3a26", roughness: 1 });
  const leder = new THREE.MeshStandardMaterial({ color: "#3a2014", roughness: 0.7 });
  const ringMat = new THREE.MeshBasicMaterial({ color: "#ffd86a", transparent: true, opacity: 0.9 });
  const geos = [];
  const merke = (g) => {
    geos.push(g);
    return g;
  };

  // Schale: Filzboden mit Lederrand
  const boden = new THREE.Mesh(merke(new THREE.CylinderGeometry(SCHALE_R, SCHALE_R, 0.02, 48)), filz);
  boden.position.y = 0.01;
  boden.receiveShadow = !low;
  const randM = new THREE.Mesh(merke(new THREE.TorusGeometry(SCHALE_R, 0.06, 10, 48)), leder);
  randM.rotation.x = Math.PI / 2;
  randM.position.y = 0.05;
  randM.castShadow = !low;
  group.add(boden, randM);

  const wGeo = merke(new THREE.BoxGeometry(W, W, W));
  const ringGeo = merke(new THREE.RingGeometry(W * 0.72, W * 0.9, 24));
  // Ruheplätze in der Schale (leicht versetzt, damit es nicht wie ein Lineal aussieht)
  const RUHE = [[-0.5, -0.12], [-0.22, 0.2], [0.04, -0.2], [0.3, 0.16], [0.56, -0.1]];
  const wuerfel = RUHE.map(([x, z], i) => {
    const mesh = new THREE.Mesh(wGeo, seitenMats);
    mesh.castShadow = !low;
    mesh.receiveShadow = !low;
    mesh.rotation.order = "YXZ"; // erst die Augenzahl nach oben, dann um die Hochachse drehen
    mesh.userData.wuerfel = i;
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    group.add(mesh, ring);
    return { mesh, ring, lage: new THREE.Vector3(x, 0.02 + W / 2, z), ziel: new THREE.Vector3(x, 0.02 + W / 2, z), wert: i + 1, gier: i * 0.7, roll: null, heb: 0, hebSoll: 0, gehalten: false };
  });

  let nr = null;
  let seq = 0;
  let klickbar = false;
  let gewaehlt = null;

  function zielSetzen(sicht) {
    const d = platzRichtung(sicht.amZug);
    const quer = new THREE.Vector3(d.z, 0, -d.x);
    wuerfel.forEach((w, i) => {
      const halten = sicht.wuerfe > 0 && sicht.gehalten[i];
      w.gehalten = halten;
      if (halten) w.ziel.copy(d).multiplyScalar(HALTE_R).addScaledVector(quer, (i - 2) * 0.27).setY(W / 2 + 0.004);
      else w.ziel.set(RUHE[i][0], 0.02 + W / 2, RUHE[i][1]);
    });
  }

  function setze({ partie, sicht, meinPlatz }) {
    if (!partie) {
      nr = null;
      seq = 0;
      klickbar = false;
      wuerfel.forEach((w, i) => {
        w.gehalten = false;
        w.roll = null;
        w.ziel.set(RUHE[i][0], 0.02 + W / 2, RUHE[i][1]);
      });
      return;
    }
    const neuePartie = partie.nr !== nr;
    nr = partie.nr;
    zielSetzen(sicht);
    if (!neuePartie && sicht.wurfSeq > seq) {
      // neuer Wurf: alle freien Würfel rollen (beim ersten Wurf eines Zugs alle)
      sound.wuerfelRollt();
      wuerfel.forEach((w, i) => {
        if (sicht.gehalten[i] && sicht.wuerfe > 1) {
          w.wert = sicht.wuerfel[i];
          return;
        }
        w.roll = {
          t: -i * 0.05,
          von: w.lage.clone(),
          nach: new THREE.Vector3(RUHE[i][0] + (Math.random() - 0.5) * 0.16, 0.02 + W / 2, RUHE[i][1] + (Math.random() - 0.5) * 0.16),
          wert: sicht.wuerfel[i],
          gier: Math.random() * Math.PI * 2,
          dreh: new THREE.Vector3(8 + Math.random() * 6, 6 + Math.random() * 5, 7 + Math.random() * 6),
        };
      });
    } else if (neuePartie || !wuerfel.some((w) => w.roll)) {
      wuerfel.forEach((w, i) => {
        w.wert = sicht.wuerfel[i];
      });
    }
    seq = sicht.wurfSeq;
    klickbar = !!partie.laeuft && meinPlatz !== null && sicht.amZug === meinPlatz && sicht.wuerfe > 0 && sicht.wuerfe < 3;
    if (!klickbar) {
      gewaehlt = null;
      wuerfel.forEach((w) => {
        w.hebSoll = 0;
      });
    }
  }

  function treffer(ray) {
    if (!klickbar || wuerfel.some((w) => w.roll)) return null;
    const hit = ray.intersectObjects(wuerfel.map((w) => w.mesh), false)[0];
    return hit ? { art: "wuerfel", wuerfel: hit.object.userData.wuerfel } : null;
  }
  function hover(hit) {
    wuerfel.forEach((w, i) => {
      w.hebSoll = (hit && hit.wuerfel === i) || gewaehlt === i ? 1 : 0;
    });
  }
  function klick(hit, touch) {
    if (!hit) {
      gewaehlt = null;
      hover(null);
      return null;
    }
    if (touch && gewaehlt !== hit.wuerfel) {
      gewaehlt = hit.wuerfel;
      hover(hit);
      return null;
    }
    gewaehlt = null;
    hover(null);
    sound.hopp(hit.wuerfel);
    return { art: "halten", wuerfel: hit.wuerfel };
  }

  function update(dt, time) {
    for (const w of wuerfel) {
      w.heb += (w.hebSoll - w.heb) * Math.min(1, dt * 14);
      const [rx, rz] = OBEN[w.wert] || OBEN[1];
      if (w.roll) {
        const r = w.roll;
        r.t += dt;
        if (r.t < 0) continue;
        const q = Math.min(1, r.t / ROLL);
        // Flug in zwei Bögen: hoch hinaus, einmal aufsetzen, ausrollen
        const hoch = q < 0.62 ? Math.sin((q / 0.62) * Math.PI) * 0.55 : Math.sin(((q - 0.62) / 0.38) * Math.PI) * 0.12;
        w.lage.lerpVectors(r.von, r.nach, 1 - (1 - q) * (1 - q));
        w.mesh.position.set(w.lage.x, w.lage.y + hoch, w.lage.z);
        const rest = (1 - q) * (1 - q);
        const [zx, zz] = OBEN[r.wert];
        w.mesh.rotation.set(zx + r.dreh.x * rest, r.gier + r.dreh.y * rest, zz + r.dreh.z * rest);
        if (q >= 1) {
          w.wert = r.wert;
          w.gier = r.gier;
          w.roll = null;
        }
        w.ring.visible = false;
        continue;
      }
      // zum Ziel gleiten (Schale ↔ Reihe der gehaltenen Würfel)
      w.lage.lerp(w.ziel, Math.min(1, dt * 9));
      w.mesh.position.set(w.lage.x, w.lage.y + w.heb * 0.06, w.lage.z);
      w.mesh.rotation.set(rx, w.gier, rz);
      w.ring.visible = w.gehalten;
      if (w.gehalten) {
        w.ring.position.set(w.lage.x, 0.006, w.lage.z);
        w.ring.material.opacity = 0.7 + Math.sin(time * 4) * 0.2;
      }
    }
  }

  function anker(key, out) {
    if (key === "brett") return out.set(0, 0.35, 0);
    return null;
  }

  function dispose() {
    geos.forEach((g) => g.dispose());
    texs.forEach((t) => t.dispose());
    [...seitenMats, filz, leder, ringMat].forEach((m) => m.dispose());
  }

  return {
    group,
    setze,
    treffer,
    hover,
    klick,
    update,
    anker,
    restZeit: () => (wuerfel.some((w) => w.roll) ? ROLL : 0),
    dispose,
  };
}
