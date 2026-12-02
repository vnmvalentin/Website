// scene/memory3d.js — Memory auf dem Tisch: 24 Karten in vier Reihen, verdeckt mit gemustertem Rücken.
//
// Eine Karte dreht sich beim Aufdecken um (hebt dabei kurz ab), ein gefundenes Paar fliegt auf den Stapel vor dem
// Platz, der es gefunden hat — so sieht man am Tisch, wer wie viele Paare hat. Welches Motiv wo liegt, weiß der
// Browser erst, wenn der Server die Karte aufdeckt (sicht.karten[i] ist sonst null).
//
// Schnittstelle wie alle Spielobjekte (siehe vierGewinnt3d.js): setze, treffer, hover, klick, update, anker, restZeit.
import * as THREE from "three";

const SPALTEN = 6;
const REIHEN = 4;
const KARTEN = SPALTEN * REIHEN;
const K = 0.38; // Kantenlänge einer Karte
const ABSTAND = 0.44;
const DICKE = 0.018;
const STAPEL_R = 1.62; // so weit vor der Tischmitte liegen die gewonnenen Paare

const FARBEN = ["#e23a3a", "#f4a20d", "#2f9e4a", "#2f6fd6", "#8a4fd1", "#18a3a3", "#d6418a", "#7a5a32", "#1f3d5a", "#5f8f1f", "#ee6a1f", "#3a3a44"];

/** Zwölf Motive: je eine klare Form in eigener Farbe (auch ohne Farbe unterscheidbar). */
const FORMEN = [
  (g) => g.arc(0, 0, 34, 0, Math.PI * 2), // Kreis
  (g) => g.rect(-30, -30, 60, 60), // Quadrat
  (g) => { g.moveTo(0, -36); g.lineTo(34, 28); g.lineTo(-34, 28); g.closePath(); }, // Dreieck
  (g) => { for (let i = 0; i < 10; i += 1) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 16 : 38; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }, // Stern
  (g) => { g.moveTo(0, 32); g.bezierCurveTo(-50, -4, -26, -42, 0, -16); g.bezierCurveTo(26, -42, 50, -4, 0, 32); }, // Herz
  (g) => { g.arc(0, 0, 36, 0.6, Math.PI * 2 - 0.6); g.arc(16, 0, 26, Math.PI * 2 - 0.95, 0.95, true); g.closePath(); }, // Mond
  (g) => { g.moveTo(0, -40); g.lineTo(28, 0); g.lineTo(0, 40); g.lineTo(-28, 0); g.closePath(); }, // Raute
  (g) => { g.rect(-12, -36, 24, 72); g.rect(-36, -12, 72, 24); }, // Kreuz
  (g) => { g.arc(0, 0, 36, 0, Math.PI * 2); g.moveTo(18, 0); g.arc(0, 0, 18, 0, Math.PI * 2, true); }, // Ring
  (g) => { g.moveTo(0, -40); g.bezierCurveTo(36, 4, 28, 38, 0, 38); g.bezierCurveTo(-28, 38, -36, 4, 0, -40); }, // Tropfen
  (g) => { for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2; g.moveTo(Math.cos(a) * 22 + 15, Math.sin(a) * 22); g.arc(Math.cos(a) * 22, Math.sin(a) * 22, 15, 0, Math.PI * 2); } }, // Blume
  (g) => { g.moveTo(8, -40); g.lineTo(-24, 6); g.lineTo(-2, 6); g.lineTo(-10, 40); g.lineTo(24, -8); g.lineTo(2, -8); g.closePath(); }, // Blitz
];

function textur(malen, groesse = 128) {
  const c = document.createElement("canvas");
  c.width = groesse;
  c.height = groesse;
  malen(c.getContext("2d"), groesse);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function rund(g, s, r) {
  g.beginPath();
  g.moveTo(r, 0);
  g.arcTo(s, 0, s, s, r);
  g.arcTo(s, s, 0, s, r);
  g.arcTo(0, s, 0, 0, r);
  g.arcTo(0, 0, s, 0, r);
  g.closePath();
}

export function createMemorySpiel({ low = false, sound, platzRichtung }) {
  const group = new THREE.Group();
  const texs = [];
  const kante = new THREE.MeshStandardMaterial({ color: "#efe6d2", roughness: 0.8 });
  const rueckTex = textur((g, s) => {
    g.fillStyle = "#efe6d2";
    g.fillRect(0, 0, s, s);
    rund(g, s, 14);
    g.fillStyle = "#1f5c57";
    g.fill();
    g.strokeStyle = "#d9a441";
    g.lineWidth = 3;
    for (let i = -s; i < s * 2; i += 16) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + s, s);
      g.moveTo(i + s, 0);
      g.lineTo(i, s);
      g.stroke();
    }
    g.lineWidth = 9;
    g.strokeStyle = "#efe6d2";
    rund(g, s, 14);
    g.stroke();
  });
  texs.push(rueckTex);
  const rueck = new THREE.MeshStandardMaterial({ map: rueckTex, roughness: 0.75 });
  const leer = new THREE.MeshStandardMaterial({ color: "#f6f0e2", roughness: 0.8 });
  const bilder = FORMEN.map((form, m) => {
    const t = textur((g, s) => {
      g.fillStyle = "#f6f0e2";
      g.fillRect(0, 0, s, s);
      g.lineWidth = 7;
      g.strokeStyle = FARBEN[m];
      g.strokeRect(6, 6, s - 12, s - 12);
      g.translate(s / 2, s / 2);
      g.fillStyle = FARBEN[m];
      g.beginPath();
      form(g);
      g.fill("evenodd");
    });
    texs.push(t);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
  });
  const geo = new THREE.BoxGeometry(K, DICKE, K);

  const platzVon = (i) => new THREE.Vector3((((i % SPALTEN) - (SPALTEN - 1) / 2) * ABSTAND), DICKE / 2 + 0.004, (Math.floor(i / SPALTEN) - (REIHEN - 1) / 2) * ABSTAND);
  // Karten: Rücken oben (+y), Bild unten (−y); aufgedeckt ist die Karte um ihre z-Achse gedreht
  const karten = [];
  for (let i = 0; i < KARTEN; i += 1) {
    const mesh = new THREE.Mesh(geo, [kante, kante, rueck, leer, kante, kante]);
    mesh.castShadow = !low;
    mesh.receiveShadow = !low;
    mesh.userData.karte = i;
    const heim = platzVon(i);
    mesh.position.copy(heim);
    group.add(mesh);
    karten.push({ mesh, heim, motiv: null, auf: 0, soll: 0, heb: 0, hebSoll: 0, gefunden: null, flug: null, lage: heim.clone(), dreh: 0 });
  }

  let nr = null;
  let klickbar = false;
  let gewaehlt = null; // am Handy: erst antippen (Karte hebt sich), zweites Tippen deckt auf
  const stapelZahl = [0, 0, 0, 0];

  function zeigeMotiv(k, m) {
    if (m === null || m === undefined || k.motiv === m) return;
    k.motiv = m;
    k.mesh.material = [kante, kante, rueck, bilder[m] || leer, kante, kante];
  }

  /** Wo die n-te gewonnene Karte von Platz p liegt (leicht versetzter Stapel vor seinem Stuhl). */
  function stapelPlatz(p, n) {
    const d = platzRichtung(p);
    const quer = new THREE.Vector3(d.z, 0, -d.x);
    const paar = Math.floor(n / 2);
    return {
      pos: d.clone().multiplyScalar(STAPEL_R).addScaledVector(quer, ((paar % 3) - 1) * 0.2 + (n % 2) * 0.05).setY(DICKE / 2 + 0.004 + n * (DICKE + 0.001)),
      dreh: Math.atan2(d.x, d.z) + ((n * 37) % 11) * 0.03 - 0.15,
    };
  }

  function zumStapel(k, p, sofort, warte = 0) {
    const ziel = stapelPlatz(p, stapelZahl[p]);
    stapelZahl[p] += 1;
    k.gefunden = p;
    k.soll = 1;
    if (sofort) {
      k.auf = 1;
      k.lage.copy(ziel.pos);
      k.dreh = ziel.dreh;
      k.flug = null;
    } else k.flug = { t: -warte, von: k.lage.clone(), nach: ziel.pos, drehVon: k.dreh, drehNach: ziel.dreh };
  }

  function zurueck(k) {
    k.gefunden = null;
    k.flug = null;
    k.soll = 0;
    k.auf = 0;
    k.lage.copy(k.heim);
    k.dreh = 0;
    k.hebSoll = 0;
  }

  function setze({ partie, sicht, meinPlatz }) {
    if (!partie) {
      // Wartestand: alle Karten liegen verdeckt und ordentlich da
      if (nr !== null) karten.forEach(zurueck);
      stapelZahl.fill(0);
      nr = null;
      klickbar = false;
      gewaehlt = null;
      return;
    }
    const neuePartie = partie.nr !== nr;
    if (neuePartie) {
      karten.forEach(zurueck);
      stapelZahl.fill(0);
      nr = partie.nr;
    }
    let paarNeu = false;
    let umgedreht = false;
    karten.forEach((k, i) => {
      const m = sicht.karten[i];
      const g = sicht.gefunden[i];
      if (m !== null) zeigeMotiv(k, m);
      if (g !== null) {
        if (k.gefunden === null) {
          // frisch gefunden: erst ganz aufdecken lassen, dann zum Stapel
          zumStapel(k, g, neuePartie, 0.55);
          paarNeu = paarNeu || !neuePartie;
        }
      } else {
        const offen = m !== null;
        if (offen && k.soll === 0) umgedreht = true;
        k.soll = offen ? 1 : 0;
        if (neuePartie) k.auf = k.soll;
      }
    });
    if (umgedreht) sound.hopp(sicht.zuege);
    if (paarNeu) sound.imZiel();
    klickbar = !!partie.laeuft && meinPlatz !== null && sicht.amZug === meinPlatz && !sicht.wartet;
    if (!klickbar) {
      gewaehlt = null;
      karten.forEach((k) => {
        k.hebSoll = 0;
      });
    }
  }

  const ziele = () => karten.filter((k) => k.gefunden === null && k.soll === 0).map((k) => k.mesh);
  function treffer(ray) {
    if (!klickbar) return null;
    const hit = ray.intersectObjects(ziele(), false)[0];
    return hit ? { art: "karte", karte: hit.object.userData.karte } : null;
  }
  function hover(hit) {
    karten.forEach((k, i) => {
      k.hebSoll = (hit && hit.karte === i) || gewaehlt === i ? 1 : 0;
    });
  }
  function klick(hit, touch) {
    if (!hit) {
      gewaehlt = null;
      hover(null);
      return null;
    }
    if (touch && gewaehlt !== hit.karte) {
      gewaehlt = hit.karte;
      hover(hit);
      return null;
    }
    gewaehlt = null;
    hover(null);
    return { karte: hit.karte };
  }

  const glatt = (t) => t * t * (3 - 2 * t);
  function update(dt) {
    for (const k of karten) {
      // umdrehen
      if (k.auf !== k.soll) k.auf = k.soll > k.auf ? Math.min(k.soll, k.auf + dt / 0.32) : Math.max(k.soll, k.auf - dt / 0.32);
      k.heb += (k.hebSoll - k.heb) * Math.min(1, dt * 14);
      let extraY = Math.sin(k.auf * Math.PI) * 0.2 + k.heb * 0.05;
      // zum Stapel fliegen
      if (k.flug) {
        const f = k.flug;
        f.t += dt;
        if (f.t > 0) {
          const q = Math.min(1, f.t / 0.6);
          const e = glatt(q);
          k.lage.lerpVectors(f.von, f.nach, e);
          k.dreh = f.drehVon + (f.drehNach - f.drehVon) * e;
          extraY += Math.sin(q * Math.PI) * 0.35;
          if (q >= 1) k.flug = null;
        }
      }
      k.mesh.position.set(k.lage.x, k.lage.y + extraY, k.lage.z);
      k.mesh.rotation.set(0, k.dreh, glatt(k.auf) * Math.PI);
    }
  }

  function anker(key, out) {
    if (key === "brett") return out.set(0, 0.3, 0);
    return null;
  }

  function dispose() {
    geo.dispose();
    texs.forEach((t) => t.dispose());
    [kante, rueck, leer, ...bilder].forEach((m) => m.dispose());
  }

  return {
    group,
    setze,
    treffer,
    hover,
    klick,
    update,
    anker,
    restZeit: () => (karten.some((k) => k.flug || k.auf !== k.soll) ? 0.7 : 0),
    dispose,
  };
}
