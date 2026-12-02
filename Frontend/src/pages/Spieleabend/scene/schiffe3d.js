// scene/schiffe3d.js — Schiffe versenken auf dem Tisch: zwei Meere aus je 8×8 Feldern.
//
// Das Brett dreht sich zum eigenen Platz: vorn (nah am eigenen Stuhl) liegt das eigene Meer mit der eigenen Flotte,
// dahinter das Meer des Gegners, auf das man schießt. Ein Schuss fliegt als Kugel im Bogen aufs Feld; Wasser bekommt
// einen weißen Stift, ein Treffer einen roten, versenkte Schiffe tauchen als dunkles Wrack auf. Die Flotte des Gegners
// kennt der Browser nicht (sicht.meere[p].schiffe ist für Fremde null) — erst nach dem Ende liegen alle Schiffe offen.
//
// Schnittstelle wie alle Spielobjekte (siehe vierGewinnt3d.js): setze, treffer, hover, klick, update, anker, restZeit.
import * as THREE from "three";

const N = 8;
const Z = 0.19; // Feldgröße
const G = N * Z; // Kantenlänge eines Meers
const MITTE = 0.84; // Abstand der Meeresmitte von der Tischmitte
const HOCH = 0.03; // Dicke der Meeresplatte

function meerTextur() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  const s = 512 / N;
  for (let r = 0; r < N; r += 1) {
    for (let k = 0; k < N; k += 1) {
      g.fillStyle = (r + k) % 2 ? "#06345c" : "#0a4270";
      g.fillRect(k * s, r * s, s, s);
      // kleine Welle
      g.strokeStyle = "rgba(255, 255, 255, 0.07)";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(k * s + 14, r * s + s * 0.62);
      g.quadraticCurveTo(k * s + s / 2, r * s + s * 0.42, k * s + s - 14, r * s + s * 0.62);
      g.stroke();
    }
  }
  g.strokeStyle = "rgba(3, 12, 22, 0.8)";
  g.lineWidth = 3;
  for (let i = 0; i <= N; i += 1) {
    g.beginPath();
    g.moveTo(i * s, 0);
    g.lineTo(i * s, 512);
    g.moveTo(0, i * s);
    g.lineTo(512, i * s);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createSchiffeSpiel({ low = false, sound, platzRichtung }) {
  const group = new THREE.Group();
  const tex = meerTextur();
  const wasser = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 });
  const rand = new THREE.MeshStandardMaterial({ color: "#5a3a24", roughness: 0.6 });
  const stahl = new THREE.MeshStandardMaterial({ color: "#343d48", roughness: 0.65, metalness: 0.15 });
  const wrack = new THREE.MeshStandardMaterial({ color: "#3a2f30", roughness: 0.8 });
  const weiss = new THREE.MeshStandardMaterial({ color: "#f3f1ea", roughness: 0.5 });
  const rot = new THREE.MeshStandardMaterial({ color: "#e23a3a", roughness: 0.4, emissive: "#7a1010", emissiveIntensity: 0.35 });
  const kugelMat = new THREE.MeshStandardMaterial({ color: "#22242a", roughness: 0.4, metalness: 0.5 });
  const markeMat = new THREE.MeshBasicMaterial({ color: "#ffd86a", transparent: true, opacity: 0.85 });
  const geos = [];
  const merke = (g) => {
    geos.push(g);
    return g;
  };
  const schatten = (m) => {
    m.castShadow = !low;
    m.receiveShadow = !low;
    return m;
  };

  // zwei Meere: [0] vorn (eigenes), [1] hinten (das des Gegners)
  const plattenGeo = merke(new THREE.BoxGeometry(G, HOCH, G));
  const leisteGeo = merke(new THREE.BoxGeometry(G + 0.1, HOCH + 0.03, 0.05));
  const seiten = [1, -1].map((vz) => {
    const g = new THREE.Group();
    g.position.z = vz * MITTE;
    const platte = schatten(new THREE.Mesh(plattenGeo, [rand, rand, wasser, rand, rand, rand]));
    platte.position.y = HOCH / 2;
    g.add(platte);
    for (let i = 0; i < 4; i += 1) {
      const l = schatten(new THREE.Mesh(leisteGeo, rand));
      l.rotation.y = (i * Math.PI) / 2;
      l.position.set(Math.sin((i * Math.PI) / 2) * (G / 2 + 0.025), (HOCH + 0.03) / 2, Math.cos((i * Math.PI) / 2) * (G / 2 + 0.025));
      g.add(l);
    }
    const schiffe = new THREE.Group();
    g.add(schiffe);
    group.add(g);
    return { g, schiffe, schluessel: "" };
  });
  /** Mitte von Feld f in den Koordinaten eines Meers. */
  const feldOrt = (f, out = new THREE.Vector3()) => out.set(((f % N) - (N - 1) / 2) * Z, HOCH, (Math.floor(f / N) - (N - 1) / 2) * Z);

  // Stifte: je Farbe ein Netz mit vielen Kopien (zwei Zeichenaufrufe statt bis zu 128)
  const stiftGeo = merke(new THREE.CylinderGeometry(0.032, 0.04, 0.09, 10));
  const stifte = [weiss, rot].map((m) => {
    const inst = new THREE.InstancedMesh(stiftGeo, m, N * N * 2);
    inst.count = 0;
    inst.castShadow = !low;
    inst.frustumCulled = false;
    group.add(inst);
    return inst;
  });

  // Zielmarke auf dem Meer des Gegners
  const marke = new THREE.Mesh(merke(new THREE.RingGeometry(Z * 0.3, Z * 0.46, 4, 1, Math.PI / 4)), markeMat);
  marke.rotation.x = -Math.PI / 2;
  marke.visible = false;
  seiten[1].g.add(marke);
  // Klickfläche über dem Meer des Gegners
  const pick = new THREE.Mesh(merke(new THREE.PlaneGeometry(G, G)), new THREE.MeshBasicMaterial({ visible: false }));
  pick.rotation.x = -Math.PI / 2;
  pick.position.y = HOCH + 0.01;
  seiten[1].g.add(pick);

  // die fliegende Kugel
  const kugel = new THREE.Mesh(merke(new THREE.SphereGeometry(0.05, 12, 10)), kugelMat);
  kugel.visible = false;
  group.add(kugel);
  let flug = null; // { t, von, nach, feld, seite, treffer, versenkt }

  const rumpfGeos = new Map();
  /** Schiff über seinen Feldern (grau: schwimmt, dunkel: versenkt). */
  function schiffMesh(felder, mat) {
    const l = felder.length;
    const quer = l > 1 && felder[1] - felder[0] === 1;
    if (!rumpfGeos.has(l)) {
      const rumpf = new THREE.CapsuleGeometry(Z * 0.3, l * Z - Z * 0.75, 4, 10);
      rumpf.rotateZ(Math.PI / 2);
      rumpf.scale(1, 0.55, 1);
      rumpfGeos.set(l, merke(rumpf));
    }
    const g = new THREE.Group();
    const rumpfM = schatten(new THREE.Mesh(rumpfGeos.get(l), mat));
    rumpfM.position.y = 0.035;
    const turm = schatten(new THREE.Mesh(turmGeo, mat));
    turm.position.y = 0.09;
    g.add(rumpfM, turm);
    const a = feldOrt(felder[0]);
    const b = feldOrt(felder[l - 1]);
    g.position.set((a.x + b.x) / 2, HOCH, (a.z + b.z) / 2);
    if (!quer) g.rotation.y = Math.PI / 2;
    return g;
  }
  const turmGeo = merke(new THREE.BoxGeometry(Z * 0.5, 0.06, Z * 0.34));

  let nr = null;
  let zuege = -1;
  let klickbar = false;
  let eigen = 0;
  let gegnerSchuesse = null; // Schüsse auf das hintere Meer (für treffer: nur freie Felder)
  let gewaehlt = null;
  let letzteSicht = null;
  const m4 = new THREE.Matrix4();
  const tmp = new THREE.Vector3();

  /** Stifte und Schiffe aus dem Stand aufbauen; ohneFeld: dieser Schuss fliegt noch (Stift erst beim Einschlag). */
  function zeichne(sicht, ohne = null) {
    const zahl = [0, 0];
    seiten.forEach((seite, i) => {
      const meer = sicht.meere[i === 0 ? eigen : 1 - eigen];
      const istOhne = ohne && ohne.seite === i;
      meer.schuesse.forEach((s, f) => {
        if (!s || (istOhne && ohne.feld === f)) return;
        feldOrt(f, tmp);
        tmp.z += seite.g.position.z;
        tmp.y += s === 2 ? 0.1 : 0.045;
        m4.makeTranslation(tmp.x, tmp.y, tmp.z);
        stifte[s === 2 ? 1 : 0].setMatrixAt(zahl[s === 2 ? 1 : 0], m4);
        zahl[s === 2 ? 1 : 0] += 1;
      });
      // Schiffe: eigene (und nach dem Ende alle) grau, versenkte dunkel
      const versenkt = istOhne && ohne.versenkt ? meer.versenkt.filter((v) => v.join() !== ohne.versenkt.join()) : meer.versenkt;
      const schluessel = JSON.stringify([meer.schiffe, versenkt]);
      if (schluessel === seite.schluessel) return;
      seite.schluessel = schluessel;
      seite.schiffe.clear();
      const unten = new Set(versenkt.map((v) => v.join()));
      for (const felder of meer.schiffe || []) if (!unten.has(felder.join())) seite.schiffe.add(schiffMesh(felder, stahl));
      for (const felder of versenkt) seite.schiffe.add(schiffMesh(felder, wrack));
    });
    stifte.forEach((inst, k) => {
      inst.count = zahl[k];
      inst.instanceMatrix.needsUpdate = true;
    });
  }

  function leeren() {
    stifte.forEach((inst) => {
      inst.count = 0;
    });
    seiten.forEach((s) => {
      s.schiffe.clear();
      s.schluessel = "";
    });
    flug = null;
    kugel.visible = false;
    marke.visible = false;
  }

  function setze({ partie, sicht, meinPlatz }) {
    eigen = meinPlatz ?? 0;
    const d = platzRichtung(eigen);
    group.rotation.y = Math.atan2(d.x, d.z);
    if (!partie) {
      leeren();
      nr = null;
      zuege = -1;
      klickbar = false;
      letzteSicht = null;
      return;
    }
    letzteSicht = sicht;
    gegnerSchuesse = sicht.meere[1 - eigen].schuesse;
    const l = sicht.letzter;
    if (partie.nr === nr && sicht.zuege === zuege + 1 && l) {
      // neuer Schuss: Kugel fliegt vom Schützen aufs Feld, der Stift erscheint beim Einschlag
      const seite = l.platz === eigen ? 1 : 0;
      const nach = feldOrt(l.feld).clone();
      nach.z += seiten[seite].g.position.z;
      const von = new THREE.Vector3(0, 0.5, seite === 1 ? MITTE + G / 2 + 0.3 : -MITTE - G / 2 - 0.3);
      flug = { t: 0, von, nach, feld: l.feld, seite, treffer: l.treffer, versenkt: l.versenkt };
      kugel.visible = true;
      zeichne(sicht, flug);
    } else {
      flug = null;
      kugel.visible = false;
      zeichne(sicht);
    }
    nr = partie.nr;
    zuege = sicht.zuege;
    klickbar = !!partie.laeuft && meinPlatz !== null && sicht.amZug === meinPlatz;
    if (!klickbar) {
      gewaehlt = null;
      marke.visible = false;
    }
  }

  function treffer(ray) {
    if (!klickbar) return null;
    const hit = ray.intersectObject(pick, false)[0];
    if (!hit) return null;
    const p = seiten[1].g.worldToLocal(hit.point.clone());
    const c = Math.floor(p.x / Z + N / 2);
    const r = Math.floor(p.z / Z + N / 2);
    if (c < 0 || c >= N || r < 0 || r >= N) return null;
    const feld = r * N + c;
    if (gegnerSchuesse?.[feld]) return null; // dorthin wurde schon geschossen
    return { art: "feld", feld };
  }
  function zeigeMarke(feld) {
    marke.visible = feld !== null;
    if (feld !== null) {
      feldOrt(feld, marke.position);
      marke.position.y += 0.012;
    }
  }
  function hover(hit) {
    zeigeMarke(hit ? hit.feld : gewaehlt);
  }
  function klick(hit, touch) {
    if (!hit) {
      gewaehlt = null;
      zeigeMarke(null);
      return null;
    }
    if (touch && gewaehlt !== hit.feld) {
      gewaehlt = hit.feld;
      zeigeMarke(hit.feld);
      return null;
    }
    gewaehlt = null;
    zeigeMarke(null);
    return { feld: hit.feld };
  }

  function update(dt, time) {
    if (flug) {
      flug.t += dt;
      const q = Math.min(1, flug.t / 0.55);
      kugel.position.lerpVectors(flug.von, flug.nach, q);
      kugel.position.y += Math.sin(q * Math.PI) * 0.9;
      if (q >= 1) {
        const f = flug;
        flug = null;
        kugel.visible = false;
        if (f.versenkt) sound.ausleeren();
        else if (f.treffer) sound.rauswurf();
        else sound.platsch(0.7);
        if (letzteSicht) zeichne(letzteSicht);
      }
    }
    if (marke.visible) marke.material.opacity = 0.6 + Math.sin(time * 6) * 0.25;
  }

  function anker(key, out) {
    if (key === "brett") return out.set(0, 0.35, 0);
    return null;
  }

  function dispose() {
    geos.forEach((g) => g.dispose());
    tex.dispose();
    stifte.forEach((s) => s.dispose());
    [wasser, rand, stahl, wrack, weiss, rot, kugelMat, markeMat, pick.material].forEach((m) => m.dispose());
  }

  return {
    group,
    setze,
    treffer,
    hover,
    klick,
    update,
    anker,
    restZeit: () => (flug ? 0.6 : 0),
    dispose,
  };
}
