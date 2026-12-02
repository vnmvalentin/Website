// scene/bierpong3d.js — der Bierpong-Tisch in der Szene: Tisch, je sechs Becher an den Enden, der Ball im Flug.
// Reine Darstellung: Der Server entscheidet, wo der Ball landet und welcher Becher fällt
// (Backend/partykeller/bierpong.js); hier fliegt der Ball im Bogen dorthin. Maße und Lage: ../bierpong.js.
import * as THREE from "three";
import { FLUG_S, PONG, TISCH, ballHoch, becherOrte, standNeuer } from "../bierpong.js";

const FARBEN = ["#19d3c5", "#ff3f9e"]; // Seite 0, Seite 1 (Streifen am Tischende)
const BECHER_H = 0.164; // Höhe eines Bechers (passt zum Radius TISCH.becher)

/** @param {{ root: THREE.Group, low: boolean }} o → { ziel, hindernis, setze, wurf, update, dispose } */
export function bauePong({ root, low }) {
  const g = new THREE.Group();
  g.position.set(PONG.x, 0, PONG.z);
  root.add(g);
  const weg = [];
  const mat = (p, basis = false) => {
    const m = basis ? new THREE.MeshBasicMaterial({ toneMapped: false, ...p }) : new THREE.MeshStandardMaterial({ roughness: 0.6, ...p });
    weg.push(m);
    return m;
  };
  const teil = (geo, m, x, y, z, schatten = true) => {
    weg.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = schatten && !low;
    o.receiveShadow = !low;
    g.add(o);
    return o;
  };
  const H = PONG.hoch;
  const L = TISCH.l;
  const B = TISCH.b;
  // Klapptisch: grüne Platte mit weißem Rand, die leicht selbst leuchtet (im dunklen Saal sonst nicht zu lesen)
  const gestell = mat({ color: "#2a2b33", roughness: 0.4, metalness: 0.5 });
  teil(new THREE.BoxGeometry(L * 2, 0.04, B * 2), mat({ color: "#1f7a4a", roughness: 0.5, emissive: "#1f7a4a", emissiveIntensity: 0.35 }), 0, H - 0.02, 0);
  const rand = mat({ color: "#f4f4f8" }, true);
  for (const vz of [-1, 1]) teil(new THREE.BoxGeometry(L * 2, 0.004, 0.025), rand, 0, H + 0.002, vz * (B - 0.0125), false);
  teil(new THREE.BoxGeometry(0.02, 0.004, B * 2), rand, 0, H + 0.002, 0, false);
  // (zwischen den weißen Seitenlinien: in den Ecken lagen beide Linien in einer Ebene — flaechenPruefung.js, Runde 60)
  [0, 1].forEach((s) => teil(new THREE.BoxGeometry(0.05, 0.004, B * 2 - 0.05), mat({ color: FARBEN[s] }, true), (s ? 1 : -1) * (L - 0.025), H + 0.002, 0, false));
  for (const vx of [-1, 1]) {
    for (const vz of [-1, 1]) teil(new THREE.CylinderGeometry(0.022, 0.022, H - 0.04, 8), gestell, vx * (L - 0.2), (H - 0.04) / 2, vz * (B - 0.08));
    teil(new THREE.BoxGeometry(0.03, 0.03, B * 2 - 0.16), gestell, vx * (L - 0.2), 0.25, 0, false);
  }

  // Becher: rote Partybecher (oben weiter als unten), darin Bier; ein Bauteil je Becher, damit er verschwinden kann
  const becherGeo = new THREE.CylinderGeometry(TISCH.becher, TISCH.becher * 0.68, BECHER_H, 14, 1, true);
  const bierGeo = new THREE.CircleGeometry(TISCH.becher * 0.9, 14);
  const bodenGeo = new THREE.CircleGeometry(TISCH.becher * 0.68, 14);
  weg.push(becherGeo, bierGeo, bodenGeo);
  const rot = mat({ color: "#d8202f", roughness: 0.45, side: THREE.DoubleSide, emissive: "#d8202f", emissiveIntensity: 0.25 });
  const bier = mat({ color: "#f0b63a" }, true);
  const becher = [0, 1].map((s) => becherOrte(s).map(([x, y]) => {
    const b = new THREE.Group();
    b.position.set(x, H + BECHER_H / 2, y);
    const wand = new THREE.Mesh(becherGeo, rot);
    wand.castShadow = !low;
    const fuell = new THREE.Mesh(bierGeo, bier);
    fuell.rotation.x = -Math.PI / 2;
    fuell.position.y = BECHER_H * 0.29;
    const boden = new THREE.Mesh(bodenGeo, rot);
    boden.rotation.x = -Math.PI / 2;
    boden.position.y = -BECHER_H / 2 + 0.002;
    b.add(wand, fuell, boden);
    g.add(b);
    return b;
  }));

  // die Bälle: weiß, leuchten selbst (man soll sie im Flug sehen). Seit Runde 46 jeder Wurf mit eigenem Ball — vorher
  // gab es einen: ein zweiter Wurf überschrieb den ersten in der Luft, der Ball verschwand, sein Becher blieb stehen.
  // (Der Server lässt inzwischen nur einen Ball zur Zeit fliegen; drei Bälle fangen Verspätungen im Netz ab.)
  const ballGeo = new THREE.SphereGeometry(0.04, 12, 10);
  const ballMat = mat({ color: "#fff6dc" }, true);
  weg.push(ballGeo);
  const baelle = Array.from({ length: 3 }, () => {
    const b = new THREE.Mesh(ballGeo, ballMat);
    b.visible = false;
    g.add(b);
    return b;
  });
  // Spritzer, wenn der Ball in einen Becher fällt: ein paar Tropfen, die kurz hochspringen
  const tropfenGeo = new THREE.SphereGeometry(0.014, 6, 5);
  weg.push(tropfenGeo);
  const tropfen = Array.from({ length: 6 }, () => {
    const t = new THREE.Mesh(tropfenGeo, bier);
    t.visible = false;
    g.add(t);
    return t;
  });

  // unsichtbares Ziel fürs Fadenkreuz: die Platte samt etwas Rand, auf Höhe der Becherränder
  const zielMat = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  weg.push(zielMat);
  const ziel = teil(new THREE.PlaneGeometry(L * 2 + 0.5, B * 2 + 0.5), zielMat, 0, H + BECHER_H * 0.85, 0, false);
  ziel.rotation.x = -Math.PI / 2;
  // sichtbarer Zielpunkt: ein Ring auf der Platte, dort wo das Fadenkreuz hinzeigt (nur beim Zielen)
  const marke = teil(new THREE.RingGeometry(0.055, 0.075, 20), mat({ color: "#ffffff", transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }, true), 0, H + BECHER_H + 0.005, 0, false);
  marke.rotation.x = -Math.PI / 2;
  marke.visible = false;
  // wer dran ist: der Streifen am Ende leuchtet hell und pulsiert (das andere Ende gedämpft)
  const dranM = [0, 1].map((s) => mat({ color: FARBEN[s], transparent: true, opacity: 0, depthWrite: false }, true));
  const dranStreifen = [0, 1].map((s) => teil(new THREE.PlaneGeometry(0.1, B * 2 - 0.04), dranM[s], (s ? 1 : -1) * (L - 0.06), H + 0.006, 0, false));
  dranStreifen.forEach((o) => {
    o.rotation.x = -Math.PI / 2;
    o.renderOrder = 1;
  });

  let stand = null;
  /** Bälle in der Luft: { ball, von: Vector3 (Tischraum), x, y, treffer, ziel, tisch, wer, t } */
  const fluege = [];
  let spritz = null; // { x, y, t }
  const wartet = []; // Becher, die erst mit dem Aufprall verschwinden: [seite, nr]
  let zeit = 0;

  function zeigeBecher() {
    if (!stand) return;
    becher.forEach((reihe, s) => reihe.forEach((b, i) => {
      b.visible = !!stand.b[s][i] || wartet.some(([ws, wi]) => ws === s && wi === i);
    }));
  }

  return {
    /** Ziel fürs Fadenkreuz: Treffpunkt → Tischmaß über punkt.x − PONG.x, punkt.z − PONG.z. */
    ziel,
    /** Standfläche des Tischs (Saalmaß), um die die Blobs herumlaufen. */
    hindernis: { x0: PONG.x - L - 0.1, x1: PONG.x + L + 0.1, z0: PONG.z - B - 0.1, z1: PONG.z + B + 0.1, umgehen: true },
    /** Stand vom Server: { b: [[1|0 × 6], [1|0 × 6]], sg, nr, dran, seit }. Ein älterer als der letzte wird ignoriert. */
    setze(st) {
      if (!st || !Array.isArray(st.b) || !standNeuer(st, stand)) return;
      // ein neues Spiel: was noch auf einen Aufprall wartete, gehört zum alten
      if (stand && (Number(st.seit) || 0) !== (Number(stand.seit) || 0)) wartet.length = 0;
      stand = st;
      zeigeBecher();
    },
    /** Der letzte Stand (für den Hinweis, wer dran ist). */
    stand: () => stand,
    /** Fliegt gerade ein Ball? */
    fliegt: () => fluege.length > 0,
    /**
     * Ein Wurf: von (x, y, z im Saal — die Hand des Werfers) auf die Stelle (w.x | w.y) des Tischs. Der getroffene
     * Becher verschwindet erst, wenn der Ball ankommt.
     */
    wurf(w, von) {
      const zielSeite = w.seite ? 0 : 1;
      // ein freier Ball; sind alle unterwegs (sollte nicht vorkommen), ist der älteste sofort angekommen
      let frei = baelle.find((b) => !fluege.some((f) => f.ball === b));
      if (!frei) {
        const alt = fluege.shift();
        const i = wartet.findIndex(([s, n]) => s === alt.ziel && n === alt.treffer);
        if (i >= 0) wartet.splice(i, 1);
        frei = alt.ball;
      }
      fluege.push({ ball: frei, von: new THREE.Vector3(von.x - PONG.x, von.y, von.z - PONG.z), x: w.x, y: w.y, treffer: w.treffer, ziel: zielSeite, tisch: w.tisch, wer: w.von, t: 0 });
      if (w.treffer >= 0) wartet.push([zielSeite, w.treffer]);
      frei.visible = true;
      zeigeBecher();
    },
    /** Wohin das Fadenkreuz auf dem Tisch zeigt (Tischmaß) — oder null: kein Ring. */
    zeige(punkt) {
      marke.visible = !!punkt;
      if (punkt) marke.position.set(punkt.x, H + BECHER_H + 0.005, punkt.y);
    },
    /** → { was: "treffer" | "tisch" | "daneben", wer } in dem Bild, in dem ein Ball ankommt (für den Ton), sonst null. */
    update(dt) {
      zeit += dt;
      let was = null;
      for (let k = fluege.length - 1; k >= 0; k -= 1) {
        const flug = fluege[k];
        flug.t += dt;
        const p = Math.min(1, flug.t / FLUG_S);
        const zielY = H + (flug.treffer >= 0 ? BECHER_H * 0.85 : flug.tisch ? 0.04 : -0.3);
        flug.ball.position.set(flug.von.x + (flug.x - flug.von.x) * p, zielY + ballHoch(p, flug.von.y - zielY), flug.von.z + (flug.y - flug.von.z) * p);
        if (p >= 1) {
          was = { was: flug.treffer >= 0 ? "treffer" : flug.tisch ? "tisch" : "daneben", wer: flug.wer };
          if (flug.treffer >= 0) {
            const i = wartet.findIndex(([s, n]) => s === flug.ziel && n === flug.treffer);
            if (i >= 0) wartet.splice(i, 1);
            spritz = { x: flug.x, y: flug.y, t: 0 };
          }
          flug.ball.visible = false;
          fluege.splice(k, 1);
          zeigeBecher();
        }
      }
      // Streifen „dran“: nur während eines Spiels und wenn kein Ball fliegt
      const dran = stand && (stand.sg === null || stand.sg === undefined) && !fluege.length ? stand.dran : null;
      dranM.forEach((m, s) => {
        m.opacity = dran === s ? 0.55 + 0.35 * Math.sin(zeit * 5) : 0;
        dranStreifen[s].visible = m.opacity > 0.01;
      });
      if (spritz) {
        spritz.t += dt;
        const p = spritz.t / 0.45;
        tropfen.forEach((t, i) => {
          const w = (i / tropfen.length) * Math.PI * 2;
          t.visible = p < 1;
          t.position.set(spritz.x + Math.cos(w) * 0.16 * p, H + BECHER_H * 0.85 + Math.sin(p * Math.PI) * 0.2, spritz.y + Math.sin(w) * 0.16 * p);
        });
        if (p >= 1) spritz = null;
      }
      return was;
    },
    dispose() {
      g.removeFromParent();
      for (const x of weg) x.dispose();
    },
    _becher: () => becher.map((reihe) => reihe.map((b) => (b.visible ? 1 : 0))),
  };
}
