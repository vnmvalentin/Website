// scene/unterwelt.js — die Halle unter dem Keller: Ziel der „Abfahrt“ (../flug.js UNTEN, Server: pk:event abfahrt).
//
// Tanzfläche und DJ-Bühne fahren durch zwei Schächte im Saalboden (saal.js schneidet die Löcher, hier stehen die
// Schachtwände) in eine riesige runde Halle und bleiben dort schweben. Was man sieht (Wunsch des Nutzers, 25.11.2026:
// „in einer riesigen Halle schweben und sich denken: Holy Shit, was geht hier ab“):
//   • der Reaktor-Kern hinter dem DJ: eine glühende Kugel, um die vier riesige Ringe kreisen — je stärker der Bass,
//     desto schneller; zwischen Ringen, Kern und Tanzfläche zucken Blitze (blitze.js)
//   • der Boden der Halle ist schwarzes, spiegelglattes Wasser: Kern, Ringe, Blitze, Plattformen und Figuren spiegeln
//     sich darin (Reflector — die Szene wird dafür ein zweites Mal gezeichnet, ohne den Saal darüber)
//   • Pfeiler mit Lichtleisten ringsum (geben den Maßstab), ein Energiestrahl durch den Kern, aufsteigende Funken
// Alles leuchtet selbst: neue Lichter gibt es nicht (ihre Zahl bestimmt den Shader). Im Sparmodus statt des Spiegels
// eine dunkle Fläche und weniger Teile. Die Gruppe ist nur sichtbar, solange eine Abfahrt läuft.
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { baueBlitze } from "./blitze.js";
import { punktTextur } from "./technik.js";
import { umlaufWinkel, walStand } from "../flug.js";
import { baueHallenWand, baueSchachtWarp } from "./hallenWand.js";
import { baueQuallen } from "./quallen.js";

/** Maße der Halle (Meter; y = 0 ist der Saalboden). kern: Mitte und Radius der Kugel; ringe: Radien der Ringe. */
// Der Kern hängt hinter dem DJ, seine Mitte knapp unter der Höhe der Tanzfläche (../flug.js UNTEN.tief = 90): Über
// das Pult hinweg sieht man ihn als glühende Wand; seine Ringe steigen fast 60 m über die Tanzfläche und tauchen 30 m
// unter ihr ins Wasser. Der größte Ring bleibt 8 m von der Plattform des DJs weg (erste Fassung: Kern auf Augenhöhe, Radius 14 —
// auf dem Bild war er ein Ball in der Ferne, nicht „gigantisch“; zweite: 35 m unter der Tanzfläche — von ihr aus kaum zu sehen).
export const HALLE = { decke: -14, wasser: -121, radius: 185, mitteZ: -50, kern: { x: 0, y: -95, z: -85, r: 20 }, ringe: [42, 52, 62] };

function leinwand(b, h, malen) {
  const c = document.createElement("canvas");
  c.width = b;
  c.height = h;
  malen(c.getContext("2d"), b, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function zufall(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/**
 * @param {{ root: THREE.Group, low: boolean, schaechte: { x0, x1, z0, z1 }[], farben: { a: THREE.Color, b: THREE.Color },
 *   huelle: () => THREE.Object3D[] }} o
 *   schaechte: die Löcher im Saalboden (erstes = Tanzfläche); huelle: liefert alles vom Saal, was unten niemand sieht
 *   (wird ausgeblendet, solange die Kamera tief in der Halle ist, und immer fürs Spiegelbild)
 */
export function baueUnterwelt({ root, low = false, schaechte, farben, huelle }) {
  const geos = [];
  const mats = [];
  const texs = [];
  const gruppe = new THREE.Group();
  gruppe.visible = false;
  root.add(gruppe);
  // Umlauf: Die Plattformen sollen um den Kern kreisen. Bewegt wird dafür nicht die Plattform (an ihr hängen Laufen,
  // Kamera, Sprünge und alle Positionen im Netz), sondern die Halle: Wand, Pfeiler, Wasser und Funken drehen sich um
  // die senkrechte Achse durch den Kern — von der Tanzfläche aus ist das dasselbe. Kern, Ringe, Trümmer, Schächte und
  // die Decke drehen sich nicht mit.
  const welt = new THREE.Group();
  welt.position.set(HALLE.kern.x, 0, HALLE.kern.z);
  gruppe.add(welt);
  const innen = new THREE.Group();
  innen.position.set(-HALLE.kern.x, 0, -HALLE.kern.z);
  welt.add(innen);
  const basis = (o) => {
    const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
    mats.push(m);
    return m;
  };
  const netz = (geo, mat, x = 0, y = 0, z = 0, eltern = innen) => {
    geos.push(geo);
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    eltern.add(o);
    return o;
  };
  const H = HALLE;
  const hoehe = H.decke - H.wasser;
  const r = zufall(311);

  // ── Schächte: vier Wände je Loch. Seit Runde 55 (29.11.2026) ein Warp statt der gemalten Balken: Lichtstreifen und
  // Ringe rasen mit der Fahrt nach oben, je schneller, desto länger (scene/hallenWand.js) ──
  const warp = baueSchachtWarp();
  mats.push(warp.mat);
  const keinM = basis({ visible: false });
  for (const s of schaechte) {
    // oben und unten offen: die beiden Deckflächen des Kastens bekommen ein unsichtbares Material
    netz(new THREE.BoxGeometry(s.x1 - s.x0, -H.decke, s.z1 - s.z0), [warp.mat, warp.mat, keinM, keinM, warp.mat, warp.mat], (s.x0 + s.x1) / 2, H.decke / 2, (s.z0 + s.z1) / 2, gruppe);
  }
  // Rahmen aus Licht um jedes Loch an der Unterseite der Hallendecke: Wenn die Plattform hindurchfährt, reißt dort ein
  // leuchtender Kranz auf (rahmenUpdate); sonst glimmt er im Takt
  const rahmenM = basis({ color: "#ffffff" });
  const rahmen = schaechte.map((s) => {
    const rg = new THREE.Group();
    rg.position.set((s.x0 + s.x1) / 2, H.decke - 0.08, (s.z0 + s.z1) / 2);
    const bx = s.x1 - s.x0;
    const bz = s.z1 - s.z0;
    for (const [w, d, x, z] of [[bx + 1.6, 0.8, 0, -bz / 2 - 0.4], [bx + 1.6, 0.8, 0, bz / 2 + 0.4], [0.8, bz, -bx / 2 - 0.4, 0], [0.8, bz, bx / 2 + 0.4, 0]]) netz(new THREE.BoxGeometry(w, 0.1, d), rahmenM, x, 0, z, rg);
    gruppe.add(rg);
    return rg;
  });

  // ── Halle: Decke mit den beiden Löchern, runde Wand, Pfeiler ──
  const form = new THREE.Shape();
  // (größer als die Halle und um die Achse des Kerns: die Wand dreht sich darunter weg, die Löcher bleiben über den Schächten)
  form.absarc(H.kern.x, -H.kern.z, H.radius + 60, 0, Math.PI * 2, false);
  for (const s of schaechte) {
    const loch = new THREE.Path();
    loch.moveTo(s.x0, -s.z1);
    loch.lineTo(s.x1, -s.z1);
    loch.lineTo(s.x1, -s.z0);
    loch.lineTo(s.x0, -s.z0);
    loch.closePath();
    form.holes.push(loch);
  }
  const decke = netz(new THREE.ShapeGeometry(form, 48), basis({ color: "#05060a", side: THREE.DoubleSide }), 0, H.decke, 0, gruppe);
  decke.rotation.x = -Math.PI / 2;
  // Wand: seit Runde 55 (29.11.2026, Nutzer: „noch krasser, es catched mich nicht“) EIN riesiger Bildschirm — fünf
  // Motive, die mit Bass und Schlag leben, beim Kollaps dunkel werden und beim Drop springen (scene/hallenWand.js).
  // Vorher: gemalte Paneele mit Logen-Fenstern (Runde 53), davor dunkle Platten mit Lichtschlitzen.
  const wand = baueHallenWand({ radius: H.radius, hoehe, kern: H.kern });
  // (die Decke darüber: ein Wirbel aus Licht um die Achse des Kerns — sie dreht sich nicht mit der Halle)
  decke.material = wand.deckenMat;
  wand.mesh.position.set(0, (H.decke + H.wasser) / 2, H.mitteZ);
  innen.add(wand.mesh);
  const kernV = (H.kern.y - H.wasser) / hoehe; // Höhe des Kerns auf der Wand (0 unten … 1 oben)
  const kernWelt = new THREE.Vector3(H.kern.x, H.kern.y, H.kern.z);
  const kernLokal = new THREE.Vector3();
  const pfeilerTex = leinwand(32, 256, (c, b, h) => {
    c.fillStyle = "#0a0b12";
    c.fillRect(0, 0, b, h);
    c.fillStyle = "#ffffff";
    c.fillRect(13, 0, 6, h);
    c.fillStyle = "#0a0b12";
    for (let i = 0; i < 8; i += 1) c.fillRect(13, i * 32 + 26, 6, 6);
  });
  pfeilerTex.repeat.set(1, 3);
  texs.push(pfeilerTex);
  const PFEILER = low ? 8 : 14;
  const pfeilerGeo = new THREE.BoxGeometry(9, hoehe, 9);
  geos.push(pfeilerGeo);
  const pfeilerM = basis({ map: pfeilerTex });
  const pfeiler = new THREE.InstancedMesh(pfeilerGeo, pfeilerM, PFEILER);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const achseY = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < PFEILER; i += 1) {
    const w = (i / PFEILER) * Math.PI * 2 + 0.22;
    m4.compose(new THREE.Vector3(Math.sin(w) * (H.radius - 32), (H.decke + H.wasser) / 2, H.mitteZ + Math.cos(w) * (H.radius - 32)), q.setFromAxisAngle(achseY, w), new THREE.Vector3(1, 1, 1));
    pfeiler.setMatrixAt(i, m4);
  }
  pfeiler.frustumCulled = false;
  innen.add(pfeiler);

  // ── Wasser: schwarzer Spiegel (im Sparmodus und für alle, die oben im Saal geblieben sind: eine dunkle Fläche) ──
  const wasserGeo = new THREE.CircleGeometry(H.radius, 64);
  geos.push(wasserGeo);
  const billig = netz(wasserGeo, basis({ color: "#03040a" }), 0, H.wasser, H.mitteZ);
  billig.rotation.x = -Math.PI / 2;
  let spiegel = null;
  let huelleWeg = false; // der Saal ist gerade ausgeblendet (Kamera tief in der Halle)
  const gemerkt = new Map();
  /**
   * Den Saal über der Halle aus- oder wieder einblenden (jedes Teil bekommt zurück, was es vorher hatte). Solange er
   * weg ist, rechnet three.js auch seine Matrizen nicht (Leistung, seit 29.11.2026: gut 2000 Teile je Bild, die man
   * nicht sieht) — beim Einblenden rechnet das nächste Bild alles neu.
   */
  const KEINE_MATRIX = () => {};
  const blende = (weg) => {
    if (weg) {
      for (const o of huelle()) {
        gemerkt.set(o, o.visible);
        o.visible = false;
        o.updateMatrixWorld = KEINE_MATRIX;
      }
    } else {
      for (const [o, an] of gemerkt) {
        o.visible = an;
        delete o.updateMatrixWorld;
      }
      gemerkt.clear();
    }
  };
  if (!low) {
    spiegel = new Reflector(wasserGeo, { textureWidth: 1024, textureHeight: 1024, color: 0x6a7384, clipBias: 0.003 });
    spiegel.rotation.x = -Math.PI / 2;
    spiegel.position.set(0, H.wasser, H.mitteZ);
    spiegel.visible = false;
    innen.add(spiegel);
    // fürs Spiegelbild den Saal weglassen: er läge im Blick der gespiegelten Kamera und kostete hunderte Zeichenaufrufe
    const zeichne = spiegel.onBeforeRender;
    spiegel.onBeforeRender = (...a) => {
      const schon = huelleWeg;
      if (!schon) blende(true);
      // (das Spiegelbild entsteht mitten im Hauptbild: Alle Matrizen sind für dieses Bild schon gerechnet — ein zweiter
      // Durchgang durch die ganze Szene kostete gemessen ein Drittel der Rechenzeit der Matrizen in der Halle)
      const szene = a[1];
      const matrizen = szene?.matrixWorldAutoUpdate;
      if (szene) szene.matrixWorldAutoUpdate = false;
      try {
        zeichne.apply(spiegel, a);
      } finally {
        if (szene) szene.matrixWorldAutoUpdate = matrizen;
      }
      if (!schon) blende(false);
    };
  }

  // ── Reaktor-Kern: glühende Kugel mit Schein, vier Ringe, Energiestrahl ──
  const K = H.kern;
  const kern = new THREE.Group();
  kern.position.set(K.x, K.y, K.z);
  gruppe.add(kern);
  const plasmaTex = leinwand(256, 128, (c, b, h) => {
    c.fillStyle = "#9a9a9a";
    c.fillRect(0, 0, b, h);
    for (let i = 0; i < 90; i += 1) {
      const x = r() * b;
      const y = r() * h;
      const rad = 6 + r() * 26;
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      const hell = r() < 0.55;
      g.addColorStop(0, hell ? "rgba(255,255,255,0.9)" : "rgba(40,40,40,0.8)");
      g.addColorStop(1, hell ? "rgba(255,255,255,0)" : "rgba(40,40,40,0)");
      c.fillStyle = g;
      // auch über den Rand hinaus: die Textur wiederholt sich nahtlos
      for (const dx of [-b, 0, b]) c.fillRect(x - rad + dx, y - rad, rad * 2, rad * 2);
    }
  });
  texs.push(plasmaTex);
  const kugelM = basis({ map: plasmaTex });
  const kugel = netz(new THREE.SphereGeometry(K.r, 40, 28), kugelM, 0, 0, 0, kern);
  const punktTex = punktTextur();
  texs.push(punktTex);
  const scheinM = new THREE.SpriteMaterial({ map: punktTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  mats.push(scheinM);
  const schein = new THREE.Sprite(scheinM);
  kern.add(schein);
  const ringTex = leinwand(512, 32, (c, b, h) => {
    c.fillStyle = "#101219";
    c.fillRect(0, 0, b, h);
    c.fillStyle = "#1c202c";
    for (let i = 0; i < 32; i += 1) c.fillRect(i * 16 + 1, 2, 14, h - 4);
    // Lichtfelder: Gruppen von drei, dazwischen dunkles Metall
    c.fillStyle = "#ffffff";
    for (let i = 0; i < 32; i += 1) if (i % 4 !== 3) c.fillRect(i * 16 + 4, 11, 8, 10);
  });
  ringTex.repeat.set(10, 2);
  texs.push(ringTex);
  const ringe = H.ringe.map((radius, i) => {
    const mat = basis({ map: ringTex });
    const halter = new THREE.Group();
    kern.add(halter);
    netz(new THREE.TorusGeometry(radius, 1.5 + i * 0.45, 8, low ? 64 : 120), mat, 0, 0, 0, halter);
    // jeder Ring kreist um seine eigene, gekippte Achse — abwechselnd links- und rechtsherum
    halter.rotation.set(0.5 + i * 0.83, i * 1.3, 0);
    return { halter, mat, radius, tempo: (0.16 + i * 0.05) * (i % 2 ? -1 : 1), achse: new THREE.Vector3(Math.sin(i * 2.1), Math.cos(i * 1.4), Math.sin(i * 0.7 + 1)).normalize() };
  });
  const strahlM = basis({ color: "#ffffff", transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const strahl = netz(new THREE.CylinderGeometry(0.8, 0.8, hoehe, 10, 1, true), strahlM, K.x, (H.decke + H.wasser) / 2, K.z);
  strahl.frustumCulled = false;

  // ── Funken: steigen langsam aus dem Wasser auf (ein Zeichenaufruf) ──
  const FUNKEN = low ? 120 : 420;
  const funkenPos = new Float32Array(FUNKEN * 3);
  const funkenTempo = new Float32Array(FUNKEN);
  for (let i = 0; i < FUNKEN; i += 1) {
    const w = r() * Math.PI * 2;
    const weit = Math.sqrt(r()) * (H.radius - 40);
    funkenPos[i * 3] = Math.sin(w) * weit;
    funkenPos[i * 3 + 1] = H.wasser + r() * hoehe;
    funkenPos[i * 3 + 2] = H.mitteZ + Math.cos(w) * weit;
    funkenTempo[i] = 1.5 + r() * 4;
  }
  const funkenGeo = new THREE.BufferGeometry();
  funkenGeo.setAttribute("position", new THREE.BufferAttribute(funkenPos, 3));
  geos.push(funkenGeo);
  const funkenM = new THREE.PointsMaterial({ map: punktTex, size: 0.9, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  mats.push(funkenM);
  const funken = new THREE.Points(funkenGeo, funkenM);
  funken.frustumCulled = false;
  innen.add(funken);

  // ── Quallen beim Drop (Runde 55, Nutzer: „beim Drop maybe auch Quallen hochsteigen lassen“): steigen aus dem Wasser
  // rund um die Plattformen auf — außerhalb der Bahn, auf der die Plattformen um den Kern ziehen (scene/quallen.js) ──
  const quallen = baueQuallen({ low });
  innen.add(quallen.gruppe);
  let quallenNeu = false;

  // ── Arena an der Wand (seit 29.11.2026, Nutzer: „die Wände bei dem ‚Saal‘ extrem cooler machen, da sie langweilig
  // sind“ — gemeint die Halle der Abfahrt): zwei Ränge, deren Brüstungen Laufschrift-Banden sind, dahinter ein Meer aus
  // Leuchtstäben, das auf den Schlag hüpft (bis Runde 55 darunter eine Lichtorgel — jetzt ist die Wand selbst der
  // Bildschirm, hallenWand.js); eine dritte Bande knapp über dem Wasser; Suchscheinwerfer vom oberen Rang, die durch die Halle schwenken. Alles
  // leuchtet selbst (keine Lichter: ihre Zahl bestimmt den Shader), hängt in `innen` (dreht sich beim Umlauf mit der
  // Wand) und spiegelt sich im Wasser. Je Teil ein Zeichenaufruf. ──
  const RANG = [{ boden: -74.3 }, { boden: -46.3 }]; // Boden der beiden Ränge (y)
  const RANG_TIEF = 8; // so weit ragen die Ränge in die Halle
  const BRUEST = 3; // Höhe der Brüstung (= Bande)
  const banden = [];
  const bandeTex = (malen, wieOft) => {
    const t = leinwand(1024, 64, malen);
    // (von innen gesehen läuft eine Zylinderfläche spiegelverkehrt: negativ wiederholen, sonst steht die Schrift falsch)
    t.repeat.set(-wieOft, 1);
    texs.push(t);
    return t;
  };
  const schriftTex = bandeTex((c, b, h) => {
    c.fillStyle = "#000000";
    c.fillRect(0, 0, b, h);
    c.fillStyle = "#ffffff";
    c.fillRect(0, 3, b, 3);
    c.fillRect(0, h - 6, b, 3);
    c.font = '900 40px Rubik, "Arial Black", sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("PARTYKELLER", 256, h / 2 + 2);
    c.fillText("PARTYKELLER", 768, h / 2 + 2);
    for (const x of [0, 512, 1024]) {
      c.beginPath();
      c.moveTo(x, h / 2 - 13);
      c.lineTo(x + 13, h / 2);
      c.lineTo(x, h / 2 + 13);
      c.lineTo(x - 13, h / 2);
      c.fill();
    }
  }, 40);
  const pfeilTex = bandeTex((c, b, h) => {
    c.fillStyle = "#000000";
    c.fillRect(0, 0, b, h);
    c.fillStyle = "#ffffff";
    for (let x = 0; x < b; x += 64) {
      c.beginPath();
      c.moveTo(x, 8);
      c.lineTo(x + 26, h / 2);
      c.lineTo(x, h - 8);
      c.lineTo(x + 16, h - 8);
      c.lineTo(x + 42, h / 2);
      c.lineTo(x + 16, 8);
      c.closePath();
      c.fill();
    }
  }, 90);
  const bande = (radius, y, tex, tempo) => {
    const m = basis({ map: tex, side: THREE.BackSide });
    netz(new THREE.CylinderGeometry(radius, radius, BRUEST, 128, 1, true), m, 0, y, H.mitteZ);
    banden.push({ m, tex, tempo });
  };
  const rangBodenM = basis({ color: "#05060b", side: THREE.DoubleSide });
  const kanteM = basis({ color: "#ffffff" });
  for (const [i, rg] of RANG.entries()) {
    // Boden des Rangs (von der Tanzfläche aus sieht man seine Unterseite), vorn eine Lichtkante, darauf die Bande
    const boden = netz(new THREE.RingGeometry(H.radius - RANG_TIEF, H.radius + 0.5, 128, 1), rangBodenM, 0, rg.boden, H.mitteZ);
    boden.rotation.x = -Math.PI / 2;
    netz(new THREE.CylinderGeometry(H.radius - RANG_TIEF, H.radius - RANG_TIEF, 0.45, 128, 1, true), kanteM, 0, rg.boden - 0.25, H.mitteZ);
    bande(H.radius - RANG_TIEF, rg.boden + BRUEST / 2, i ? pfeilTex : schriftTex, i ? -0.035 : 0.022);
  }
  // die dritte Bande: knapp über dem Wasser an der Wand (unter der Tanzfläche — sie spiegelt sich doppelt)
  bande(H.radius - 0.6, H.wasser + 16, schriftTex, -0.018);

  // Leuchtstäbe auf den Rängen: je Rang ein paar Hundert Punkte knapp über der Brüstung, jeder hüpft in eigenem Takt
  const STAEBE = low ? 0 : 1600;
  const stabPos = new Float32Array(STAEBE * 3);
  const stabBasis = new Float32Array(STAEBE * 2); // je Punkt: Grundhöhe, Versatz im Takt
  const stabFarbe = new Float32Array(STAEBE * 3);
  const STAB_FARBEN = ["#ff3f9e", "#19d3c5", "#ffd23f", "#8fd1ff", "#ffffff", "#b8ff5a"].map((f) => new THREE.Color(f));
  for (let i = 0; i < STAEBE; i += 1) {
    const rg = RANG[i % RANG.length];
    // (gleichmäßig um die Halle verteilt mit etwas Streuung — reiner Zufall klumpt)
    const w = ((i / STAEBE) * Math.PI * 2) + (r() - 0.5) * 0.012;
    const weit = H.radius - 1 - r() * (RANG_TIEF - 2.2);
    stabPos[i * 3] = Math.sin(w) * weit;
    stabPos[i * 3 + 2] = H.mitteZ + Math.cos(w) * weit;
    stabBasis[i * 2] = rg.boden + BRUEST + 0.4 + r() * 1.6;
    stabBasis[i * 2 + 1] = r() * Math.PI * 2;
    stabPos[i * 3 + 1] = stabBasis[i * 2];
    const f = STAB_FARBEN[Math.floor(r() * STAB_FARBEN.length)];
    stabFarbe.set([f.r, f.g, f.b], i * 3);
  }
  const stabGeo = new THREE.BufferGeometry();
  stabGeo.setAttribute("position", new THREE.BufferAttribute(stabPos, 3));
  stabGeo.setAttribute("color", new THREE.BufferAttribute(stabFarbe, 3));
  geos.push(stabGeo);
  // (1,5 m sah man aus 150 m Abstand kaum — im Prüfbild nur Krümel über der Bande)
  const stabM = new THREE.PointsMaterial({ map: punktTex, size: 3.2, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  mats.push(stabM);
  const staebe = new THREE.Points(stabGeo, stabM);
  staebe.frustumCulled = false;
  staebe.visible = STAEBE > 0;
  innen.add(staebe);

  const segC = new THREE.Color();

  // Suchscheinwerfer: Lichtkegel vom oberen Rang, die langsam durch die Halle schwenken (durchsichtig, nach außen
  // verblassend — kein Licht, nur ein Schein)
  const KEGEL = low ? 4 : 8;
  const KEGEL_LANG = 170;
  const kegelTex = leinwand(4, 128, (c, b, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    // (v = 1 an der Spitze = oben im Bild der Leinwand: dort hell, zum offenen Ende hin weg)
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.45)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, b, h);
  });
  kegelTex.wrapS = kegelTex.wrapT = THREE.ClampToEdgeWrapping;
  texs.push(kegelTex);
  const kegelGeo = new THREE.ConeGeometry(9, KEGEL_LANG, 24, 1, true).translate(0, -KEGEL_LANG / 2, 0);
  geos.push(kegelGeo);
  const kegelM = basis({ map: kegelTex, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const kegel = new THREE.InstancedMesh(kegelGeo, kegelM, KEGEL);
  kegel.frustumCulled = false;
  kegel.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(KEGEL * 3), 3);
  innen.add(kegel);
  const kegelVon = Array.from({ length: KEGEL }, (_, i) => {
    const w = (i / KEGEL) * Math.PI * 2 + 0.4;
    return new THREE.Vector3(Math.sin(w) * (H.radius - RANG_TIEF - 1), RANG[1].boden + BRUEST + 0.5, H.mitteZ + Math.cos(w) * (H.radius - RANG_TIEF - 1));
  });
  const kegelP = new THREE.Vector3();
  const kegelQ = new THREE.Quaternion();
  const kegelS = new THREE.Vector3(1, 1, 1);
  const kegelRunter = new THREE.Vector3(0, -1, 0);
  const kegelM4 = new THREE.Matrix4();

  /** Jedes Bild: Banden laufen, Leuchtstäbe hüpfen, die Kegel schwenken. */
  function arenaUpdate(dt, time, { glatt: g, schub: sb, kick: k, eng: e, knall: kn, farbe: fb, a, b }) {
    const dunkel = 1 - 0.75 * e; // beim Kern-Kollaps wird die Halle dunkel …
    const hell = (0.7 + 0.7 * g + 0.6 * sb + 1.2 * kn) * dunkel; // … und beim Ausbruch blitzt sie auf
    for (const [i, bd] of banden.entries()) {
      bd.tex.offset.x += bd.tempo * dt * (1 + 2.5 * g + 4 * kn);
      bd.m.color.copy(i % 2 ? b : a).lerp(weiss, 0.15).multiplyScalar(Math.min(1.6, 0.55 + 0.45 * hell));
    }
    kanteM.color.copy(fb).multiplyScalar(Math.min(1.5, 0.5 + 0.5 * hell));
    // Leuchtstäbe: auf den Schlag hoch, jeder etwas versetzt
    if (STAEBE) {
      for (let i = 0; i < STAEBE; i += 1) {
        const ph = stabBasis[i * 2 + 1];
        stabPos[i * 3 + 1] = stabBasis[i * 2] + (0.35 + 0.9 * g) * Math.abs(Math.sin(time * 3.1 + ph)) + 0.5 * k * Math.sin(ph * 3);
      }
      stabGeo.attributes.position.needsUpdate = true;
      stabM.opacity = Math.min(1, (0.55 + 0.35 * g + 0.4 * kn) * dunkel);
    }
    // Kegel: jeder zielt auf einen Punkt, der langsam durch die Luft über dem Wasser wandert
    for (let i = 0; i < KEGEL; i += 1) {
      const von = kegelVon[i];
      kegelP.set(Math.sin(time * (0.11 + (i % 3) * 0.03) + i * 2.4) * 70, -72 + Math.sin(time * 0.19 + i * 1.3) * 20, H.mitteZ + Math.cos(time * (0.09 + (i % 4) * 0.02) + i * 1.7) * 70);
      kegelP.sub(von).normalize();
      kegelQ.setFromUnitVectors(kegelRunter, kegelP);
      kegel.setMatrixAt(i, kegelM4.compose(von, kegelQ, kegelS));
      kegel.setColorAt(i, segC.copy(i % 2 ? b : a).lerp(weiss, 0.35).multiplyScalar(Math.min(1.4, (0.6 + 0.5 * g + 0.8 * kn) * dunkel)));
    }
    kegel.instanceMatrix.needsUpdate = true;
    kegel.instanceColor.needsUpdate = true;
  }

  // ── Trümmer-Gürtel: leuchtende Splitter kreisen um den Kern, innen schnell zwischen den Ringen, außen langsam in
  // weitem Bogen um die Tanzfläche herum (ein Zeichenaufruf) ──
  const TR = low ? 50 : 150;
  const trGeo = new THREE.OctahedronGeometry(1, 0).scale(0.62, 1.7, 0.62);
  {
    // jede der acht Flächen bekommt eine eigene Helligkeit — wie von einer Seite angestrahlt (die Halle hat kein
    // Licht, das das täte; einfarbig waren die Splitter im Bild flache Rauten)
    const p = trGeo.attributes.position;
    const hell = new Float32Array(p.count * 3);
    const licht = new THREE.Vector3(0.5, 0.75, 0.43).normalize();
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i);
      b.fromBufferAttribute(p, i + 1);
      c.fromBufferAttribute(p, i + 2);
      const h = 0.16 + 0.84 * Math.pow(Math.max(0, b.sub(a).cross(c.sub(a)).normalize().dot(licht) * 0.5 + 0.5), 1.6);
      for (let k = 0; k < 3; k += 1) hell.set([h, h, h], (i + k) * 3);
    }
    trGeo.setAttribute("color", new THREE.BufferAttribute(hell, 3));
  }
  geos.push(trGeo);
  const truemmer = new THREE.InstancedMesh(trGeo, basis({ vertexColors: true }), TR);
  truemmer.frustumCulled = false;
  kern.add(truemmer);
  const trDaten = Array.from({ length: TR }, () => {
    const nah = r() < 0.5;
    return {
      rad: nah ? 26 + r() * 32 : 104 + r() * 44, // (dazwischen liegen die Plattformen: dort fliegt nichts)
      w: r() * Math.PI * 2,
      y: (r() - 0.5) * (nah ? 34 : 80),
      tempo: (nah ? 0.5 : 0.15) * (0.6 + r() * 0.8) * (r() < 0.85 ? 1 : -1),
      gross: 0.5 + Math.pow(r(), 3) * 4.2,
      achse: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(),
      dreh: r() * 6,
      hell: 0.35 + r() * 0.65,
      farbB: r() < 0.5,
    };
  });
  const trP = new THREE.Vector3();
  const trS = new THREE.Vector3();
  const trQ = new THREE.Quaternion();
  const trC = new THREE.Color();

  // ── Schockwellen: Lichtringe, die aus dem Kern über die ganze Halle laufen — alle acht Schläge einer, beim Drop
  // und bei der Überladung ein großer. Sie ziehen auf Höhe der Tanzfläche unter den Füßen durch. ──
  const welleGeo = new THREE.TorusGeometry(1, 0.012, 6, 128);
  geos.push(welleGeo);
  const wellen = [0, 1, 2, 3].map(() => {
    const mat = basis({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = new THREE.Mesh(welleGeo, mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.frustumCulled = false;
    mesh.visible = false;
    kern.add(mesh);
    return { mesh, mat, alter: 9, dauer: 3, stark: 1 };
  });
  let welleNr = -1;
  let welleNaechste = 0;
  const welleLos = (stark, dauer) => {
    const w = wellen[welleNaechste];
    welleNaechste = (welleNaechste + 1) % wellen.length;
    Object.assign(w, { alter: 0, dauer, stark });
  };

  // ── Ausbruch (Drop und Event „Druckwelle“, seit 27.11.2026 groß — Nutzer: „die Explosion unten ist noch nicht so
  // cool, es passiert fast gar nichts“): Eine Hülle aus Licht bläht sich vom Kern bis an die Wand der Halle, Funken
  // schießen in alle Richtungen hinaus, zwei Plasmasäulen fahren aus den Polen, ein Blitzgewitter, die Trümmer fliegen
  // weit hinaus und kommen langsam zurück. Wo die Hülle die Plattformen erreicht, werden alle kurz hochgeworfen und das
  // Bild ruckt (saalSzene.js liest `wucht`). Ohne weißes Bild: Die Hülle leuchtet nur an ihrem Rand — wo man schräg auf
  // sie blickt —, von innen gesehen ist sie fast durchsichtig. ──
  const huelleM = new THREE.ShaderMaterial({
    uniforms: { farbe: { value: new THREE.Color() }, staerke: { value: 0 } },
    vertexShader: "varying vec3 vN; varying vec3 vBlick; void main() { vec4 w = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vBlick = normalize(-w.xyz); gl_Position = projectionMatrix * w; }",
    fragmentShader: "uniform vec3 farbe; uniform float staerke; varying vec3 vN; varying vec3 vBlick; void main() { float rand = 1.0 - abs(dot(normalize(vN), normalize(vBlick))); gl_FragColor = vec4(farbe * staerke * pow(rand, 2.4), 1.0); }",
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  mats.push(huelleM);
  const ausHuelle = netz(new THREE.SphereGeometry(1, 48, 32), huelleM, 0, 0, 0, kern);
  ausHuelle.visible = false;
  ausHuelle.frustumCulled = false;
  const AUS_FUNKEN = low ? 260 : 900;
  const ausPos = new Float32Array(AUS_FUNKEN * 3);
  const ausTempo = new Float32Array(AUS_FUNKEN * 3);
  const ausGeo = new THREE.BufferGeometry();
  ausGeo.setAttribute("position", new THREE.BufferAttribute(ausPos, 3));
  geos.push(ausGeo);
  const ausM = new THREE.PointsMaterial({ map: punktTex, size: 2.4, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  mats.push(ausM);
  const ausFunken = new THREE.Points(ausGeo, ausM);
  ausFunken.visible = false;
  ausFunken.frustumCulled = false;
  kern.add(ausFunken);
  const AUS = { huelleS: 2.6, funkenS: 3.4, sturmS: 1.5, weit: H.radius + 25 };
  let ausNeu = false; // beim nächsten Bild starten (ausbruch() kennt die Uhr der Szene nicht)
  let ausAb = -99; // Uhr der Szene beim letzten Ausbruch
  let sturmBis = -99;
  let knallWeit = 0; // wie weit die Trümmer hinausgeschleudert sind (klingt langsamer ab als knall)
  let wuchtAb = -99; // da hat die Hülle die Plattformen erreicht
  let nachWellen = []; // [{ in: Sekunden, stark, dauer }]: Wellen, die kurz nach dem Ausbruch folgen
  const huelleRadius = (s) => K.r + (AUS.weit - K.r) * (1 - Math.exp(-s * 1.5));

  // ── Druckwelle (Event „Druckwelle“, seit 27.11.2026 ein eigenes Bild — Nutzer: der große Ausbruch passt zum Drop, die
  // Druckwelle soll etwas anderes sein): Der Kern lädt sich auf (zieht sich zusammen, glüht, die Ringe bremsen fast bis
  // zum Stillstand), dann löst sich eine Wand aus Licht und rollt mit Gischt über das Wasser durch die ganze Halle. Wo sie
  // die Tanzfläche trifft, wirft sie alle um (saalSzene.js fragt `umwerfen`), das Bild ruckt (`wucht`), an den Pfeilern
  // blitzt sie auf. Kein weißes Bild: Die Wand ist nur unten am Wasser hell und wird nach oben durchsichtig. ──
  const DW = { lade: 1.4, tempo: 62, hoch: 75, dauer: 4.4 };
  const dwTex = leinwand(8, 256, (c, b, h) => {
    const v = c.createLinearGradient(0, h, 0, 0);
    // (die Tanzfläche liegt gut 30 m über dem Wasser, also bei 40 % der Wandhöhe — dort muss die Wand noch kräftig sein)
    v.addColorStop(0, "rgba(255,255,255,1)");
    v.addColorStop(0.2, "rgba(255,255,255,0.85)");
    v.addColorStop(0.55, "rgba(255,255,255,0.5)");
    v.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = v;
    c.fillRect(0, 0, b, h);
  });
  dwTex.wrapT = THREE.ClampToEdgeWrapping;
  texs.push(dwTex);
  const dwM = basis({ map: dwTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const dwWand = netz(new THREE.CylinderGeometry(1, 1, 1, 96, 1, true), dwM, K.x, H.wasser + DW.hoch / 2, K.z, gruppe);
  dwWand.visible = false;
  dwWand.frustumCulled = false;
  const GISCHT = low ? 300 : 900;
  const gPos = new Float32Array(GISCHT * 3);
  const gDaten = Array.from({ length: GISCHT }, () => ({ w: r() * Math.PI * 2, dr: (r() - 0.3) * 6, hoch: 2 + Math.pow(r(), 2) * 22, ph: r() * 6.28 }));
  const gGeo = new THREE.BufferGeometry();
  gGeo.setAttribute("position", new THREE.BufferAttribute(gPos, 3));
  geos.push(gGeo);
  const gM = new THREE.PointsMaterial({ map: punktTex, size: 1.6, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  mats.push(gM);
  const gischt = new THREE.Points(gGeo, gM);
  gischt.visible = false;
  gischt.frustumCulled = false;
  gruppe.add(gischt);
  let dwNeu = false;
  let dwAb = -99;
  let dwTrifft = -99;
  let umwerfenNr = 0;
  let umwerfenGemeldet = 0;
  let umwerfenRichtung = 0;

  // ── Rochen: zwei riesige leuchtende Rochen (26 m Spannweite) ziehen in weitem Bogen über und um die Tanzfläche.
  // Eine Fläche, deren Flügel als Welle schlagen; dahinter ein langer Schwanz. ──
  const SPANN = 13;
  const rochenGeo = new THREE.PlaneGeometry(2, 2, 18, 8).rotateX(-Math.PI / 2);
  geos.push(rochenGeo);
  const roPos = rochenGeo.attributes.position;
  const roGrund = [];
  const roFarbe = new Float32Array(roPos.count * 3);
  for (let i = 0; i < roPos.count; i += 1) {
    const x = roPos.getX(i);
    const z = roPos.getZ(i);
    const ax = Math.abs(x);
    // Raute mit nach hinten gezogenen Flügelspitzen; die Nase zeigt nach −z
    const X = x * SPANN;
    const Z = z * 8.5 * (1 - Math.pow(ax, 1.25)) + ax * ax * 5.5;
    roGrund.push([X, Z, ax]);
    roPos.setXYZ(i, X, 0, Z);
    roFarbe.set([1, 1, 1], i * 3);
  }
  // Haut: fast schwarz, darauf eine leuchtende Zeichnung — helle Säume an Vorder- und Hinterkante, ein Rückgrat,
  // Rippenbögen und Punktreihen (wie ein Tiefseetier). Die erste Fassung war eine hellgraue Fläche: ein Papierflieger.
  const hautTex = leinwand(256, 128, (c, b, h) => {
    c.fillStyle = "#05070d";
    c.fillRect(0, 0, b, h);
    const saum = c.createLinearGradient(0, 0, 0, h);
    saum.addColorStop(0, "rgba(255,255,255,0.95)");
    saum.addColorStop(0.09, "rgba(255,255,255,0)");
    saum.addColorStop(0.9, "rgba(255,255,255,0)");
    saum.addColorStop(1, "rgba(255,255,255,0.85)");
    c.fillStyle = saum;
    c.fillRect(0, 0, b, h);
    c.strokeStyle = "rgba(255,255,255,0.9)";
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(b / 2, 4);
    c.lineTo(b / 2, h - 4);
    c.stroke();
    // Rippenbögen vom Rückgrat in die Flügel
    c.lineWidth = 1.4;
    c.strokeStyle = "rgba(255,255,255,0.5)";
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k += 1) {
        c.beginPath();
        c.moveTo(b / 2, 22 + k * 22);
        c.quadraticCurveTo(b / 2 + s * 55, 14 + k * 24, b / 2 + s * (112 - k * 6), 44 + k * 16);
        c.stroke();
      }
    }
    // Punktreihen
    c.fillStyle = "rgba(255,255,255,0.95)";
    for (const s of [-1, 1]) {
      for (let k = 0; k < 9; k += 1) {
        c.beginPath();
        c.arc(b / 2 + s * (14 + k * 12), 30 + k * 4.5, 2.2 - k * 0.12, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(b / 2 + s * (10 + k * 11), 92 - k * 3, 1.8, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
  hautTex.wrapS = hautTex.wrapT = THREE.ClampToEdgeWrapping;
  texs.push(hautTex);
  rochenGeo.setAttribute("color", new THREE.BufferAttribute(roFarbe, 3));
  // Schwanz: setzt an der Hinterkante des Leibs an (dort liegt der Rücken 0,9 über der Flügelebene — die erste
  // Fassung hing darunter frei in der Luft) und läuft spitz aus
  const schwanzGeo = new THREE.CylinderGeometry(0.03, 0.34, 15, 6).rotateX(Math.PI / 2).translate(0, 0.9, 8.3 + 7.5);
  geos.push(schwanzGeo);
  const rochenM = basis({ map: hautTex, side: THREE.DoubleSide });
  const rochen = [0, 1].map((i) => {
    const g = new THREE.Group();
    g.visible = false;
    const leib = new THREE.Mesh(rochenGeo, rochenM);
    leib.frustumCulled = false;
    g.add(leib, new THREE.Mesh(schwanzGeo, rochenM));
    gruppe.add(g);
    return { g, richtung: i ? -1 : 1, versatz: i * Math.PI };
  });

  // ── Wal aus Licht: taucht alle 50 s aus dem Wasser, springt in einem Bogen über die Tanzfläche und taucht wieder
  // ein (../flug.js walStand — für alle zur selben Zeit). 34 m lang: Leib als Drehkörper, Fluke, zwei Brustflossen.
  // Dunkle Haut mit leuchtenden Längsfurchen und Punkten; wo er das Wasser durchstößt, läuft ein Lichtring auseinander.
  const walTex = leinwand(256, 256, (c, b, h) => {
    // (nicht schwarz: vor der schwarzen Halle sah man sonst nur die Punkte — ein Netz statt eines Körpers)
    const haut = c.createLinearGradient(0, 0, b, 0);
    haut.addColorStop(0, "#3a4763");
    haut.addColorStop(0.5, "#141b2c");
    haut.addColorStop(1, "#3a4763");
    c.fillStyle = haut;
    c.fillRect(0, 0, b, h);
    // Kehlfurchen: Längslinien auf der Bauchseite (die Abwicklung läuft waagerecht einmal um den Leib)
    c.strokeStyle = "rgba(255,255,255,0.75)";
    c.lineWidth = 1.6;
    for (let i = 0; i < 9; i += 1) {
      const x = b * 0.5 + (i - 4) * 9;
      c.beginPath();
      c.moveTo(x, h * 0.96);
      c.lineTo(x + (i - 4) * 1.5, h * 0.42);
      c.stroke();
    }
    // Punkte über Rücken und Flanken, zum Schwanz hin dichter
    c.fillStyle = "rgba(255,255,255,0.95)";
    for (let i = 0; i < 150; i += 1) {
      const y = Math.pow(r(), 0.7) * h;
      c.beginPath();
      c.arc(r() * b, y, 0.8 + r() * 2.1, 0, Math.PI * 2);
      c.fill();
    }
    // zwei helle Ringe um den Schwanzstiel
    c.fillRect(0, 14, b, 3);
    c.fillRect(0, 26, b, 2);
  });
  texs.push(walTex);
  const walM = basis({ map: walTex, side: THREE.DoubleSide });
  const walG = new THREE.Group();
  walG.visible = false;
  walG.scale.setScalar(1.3); // 44 m lang
  gruppe.add(walG);
  {
    // Umriss (Radius, Stelle entlang des Leibs): Kopf bei −17, Schwanzstiel bei +17
    const umriss = [[0.01, -17], [1.9, -16.2], [3.5, -13], [4.4, -7.5], [4.5, -2], [3.9, 4], [2.7, 9.5], [1.4, 13.5], [0.75, 16], [0.5, 17]].map(([rad, y]) => new THREE.Vector2(rad, y));
    const leib = netz(new THREE.LatheGeometry(umriss, 20).rotateX(Math.PI / 2).scale(1, 0.86, 1), walM, 0, 0, 0, walG);
    leib.frustumCulled = false;
  }
  const flukeForm = new THREE.Shape();
  flukeForm.moveTo(0, 0);
  flukeForm.quadraticCurveTo(3, 0.6, 6.4, 3.4);
  flukeForm.quadraticCurveTo(3.4, 2.2, 0, 2.6);
  flukeForm.quadraticCurveTo(-3.4, 2.2, -6.4, 3.4);
  flukeForm.quadraticCurveTo(-3, 0.6, 0, 0);
  const fluke = new THREE.Group();
  fluke.position.set(0, 0, 16.6);
  walG.add(fluke);
  netz(new THREE.ShapeGeometry(flukeForm, 10).rotateX(Math.PI / 2), walM, 0, 0, 0, fluke); // liegt flach, die Spitzen nach hinten
  const flossen = [-1, 1].map((s) => {
    const halter = new THREE.Group();
    halter.position.set(s * 3.9, -1.6, -6.5);
    walG.add(halter);
    const fl2 = netz(new THREE.SphereGeometry(1, 12, 8).scale(3.6, 0.22, 1.25).translate(3.2, 0, 0), walM, 0, 0, 0, halter);
    fl2.scale.x = s;
    return { halter, s };
  });
  // Lichtringe auf dem Wasser, wo er auf- und eintaucht
  const spritzer = [0, 1].map(() => {
    const mat = basis({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = new THREE.Mesh(welleGeo, mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.frustumCulled = false;
    mesh.visible = false;
    gruppe.add(mesh);
    return { mesh, mat, alter: 9 };
  });
  const walP = new THREE.Vector3();
  const walV = new THREE.Vector3();
  let walHoeheAlt = null;
  /** Ort des Wals an der Stelle p seines Bogens (links der Tanzfläche aus dem Wasser, über sie hinweg, rechts hinein). */
  const walOrt = (p, flHoch, ziel) => {
    const fx2 = (F.x0 + F.x1) / 2;
    const fz2 = (F.z0 + F.z1) / 2;
    const grund = H.wasser - 9;
    return ziel.set(fx2 - 56 + 112 * p, grund + (flHoch + 15 - grund) * 4 * p * (1 - p), fz2 - 4 - 10 * p);
  };

  // ── Blitze zwischen Ringen, Kern und Tanzfläche ──
  const blitze = baueBlitze(gruppe, { zahl: low ? 6 : 12, glieder: 12, dick: 0.3 });
  const blitz = { hell: 0, farbe: new THREE.Color("#cfe4ff") };
  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();
  const farbe = new THREE.Color();
  const weiss = new THREE.Color("#ffffff");
  const arenaA = new THREE.Color();
  const arenaB = new THREE.Color();
  const quallenA = new THREE.Color();
  const quallenB = new THREE.Color();
  const qDreh = new THREE.Quaternion();
  let glatt = 0; // geglätteter Bass (schnell hoch, langsam herunter): treibt Ringe und Blitze
  let hoeheAlt = 0;
  let warpWeg = 0; // Meter, die die Plattform seit dem Laden gefahren ist (der Warp im Schacht läuft damit)
  let warpTempo = 0; // geglättete Fahrgeschwindigkeit (m/s)
  const quallenPunkt = new THREE.Vector3();
  let blitzIn = 0;
  let schub = 0;
  let warmBis = 0;
  let kollaps = 0; // 0…1: wie weit der Kern vor dem Drop zusammengezogen ist
  let knall = 0; // klingt nach dem Ausbruch ab
  let farbDreh = 0; // so weit ist der Farbton der Halle verschoben (nach jedem Ausbruch ein Stück weiter)
  let farbZiel = 0;
  let anlauf = low ? 0 : 6; // so viele Bilder nach dem Aufbau läuft die Halle unsichtbar mit
  const F = schaechte[0];

  /**
   * Der Spiegel zeichnet in ein eigenes Zwischenbild — dafür braucht jedes Material eine zweite Fassung. Ohne
   * Vorbereitung entstanden sie alle im ersten Bild unter der Hallendecke: 0,35 s Standbild (gemessen). Für alles
   * rufen, was sich im Wasser spiegeln kann: die Halle, die Plattformen, jede Figur.
   */
  function fuerSpiegel(renderer, camera, scene, objekt) {
    const ziel = spiegel?.getRenderTarget?.();
    if (!ziel || !renderer.compileAsync) return;
    const vorher = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(ziel);
      renderer.compileAsync(objekt, camera, scene).catch(() => {});
    } catch {
      /* dann eben beim ersten Blick */
    } finally {
      renderer.setRenderTarget(vorher);
    }
  }

  /** Punkt auf einem Ring (Weltkoordinaten). */
  const aufRing = (ring, winkel, ziel) => ring.halter.localToWorld(ziel.set(Math.cos(winkel) * ring.radius, Math.sin(winkel) * ring.radius, 0));

  /**
   * Jedes Bild. fl: Stand der Abfahrt (null oder ein Flug nach oben = nichts zu sehen); kick: 0…1 auf den Schlag;
   * bass: Regler des DJs (0…1); kameraY: Höhe der Kamera (entscheidet über Spiegel und Saal); daempfen: Blitzlicht
   * gedämpft (eigene Einstellung) — dann zucken weniger Blitze und der Lichtschein bleibt schwach.
   */
  function update(dt, time, { fl = null, kick = 0, bass = 0.6, kameraY = 0, daempfen = false, schlag = null, dropIn = null, ausblenden = false } = {}) {
    const aktiv = !!fl && !!fl.unten;
    if (gruppe.visible !== aktiv) {
      gruppe.visible = aktiv;
      warmBis = aktiv ? time + 0.6 : 0;
    }
    // (ausblenden: die Kamera fährt mit der Achterbahn durch die Unterwasser-Halle — von unten sähe man Stadt und
    // Saal durch den Boden, der nur von oben eine Fläche hat)
    const tief = (aktiv && kameraY < H.decke - 1.5) || ausblenden;
    if (tief !== huelleWeg) {
      blende(tief);
      huelleWeg = tief;
    }
    blitz.hell *= Math.exp(-dt * 7);
    // Beim Laden: ein paar Bilder lang wird die Halle samt Spiegel wirklich gezeichnet (man sieht sie nicht — sie
    // liegt unter dem Boden). Das allererste Spiegelbild kostet 0,3 s; so fällt es in die Ladezeit statt in die
    // erste Abfahrt.
    if (!aktiv && anlauf > 0) {
      anlauf -= 1;
      gruppe.visible = anlauf > 0;
      for (const ro of rochen) ro.g.visible = anlauf > 0;
      for (const w of wellen) w.mesh.visible = anlauf > 0;
      walG.visible = anlauf > 0;
      blitze.mesh.visible = anlauf > 0;
      if (spiegel) {
        spiegel.visible = anlauf > 0;
        spiegel.frustumCulled = false;
      }
    }
    if (!aktiv) return;
    const flHoch = fl.hoehe;
    // Schächte: der Warp läuft mit der Fahrt (Weg und Tempo, weich nachgeführt)
    const gefahren = Math.abs(flHoch - hoeheAlt);
    warpWeg += gefahren;
    warpTempo += ((dt > 0 ? Math.min(40, gefahren / dt) : 0) - warpTempo) * Math.min(1, dt * 5);
    hoeheAlt = flHoch;
    // den Spiegel nur für die, die unten sind (von oben durch den Schacht reicht die dunkle Fläche)
    if (spiegel) {
      // Warmlaufen: Das erste Spiegelbild jeder Abfahrt hält das Bild 0,2 s an (gemessen, auch wenn alle Materialien
      // vorbereitet sind). Deshalb wird der Spiegel gleich beim Start einmal gezeichnet — während alle noch auf die
      // Leinwand schauen — und nicht erst mitten in der Fahrt unter der Hallendecke.
      const warm = time < warmBis;
      spiegel.frustumCulled = !warm;
      spiegel.visible = warm || kameraY < H.decke + 3;
      billig.visible = !spiegel.visible;
    }
    // Bass: springt mit dem Schlag hoch und klingt weich ab
    const stark = kick * (0.35 + 0.65 * bass);
    glatt = stark > glatt ? stark : glatt + (stark - glatt) * Math.min(1, dt * 2.2);
    schub *= Math.exp(-dt * 0.9);
    // Kern-Kollaps: Während der Countdown zum Drop läuft, zieht sich der Kern zusammen und wird dunkel, die Ringe
    // rasen, die Trümmer stürzen nach innen. Auf den Drop bricht er aus (ausbruch): größer als zuvor, Trümmer fliegen
    // nach außen, Schockwellen — und die Halle hat danach eine andere Farbe. Bewusst ohne weißes Bild: hell wird nur
    // der Kern selbst und sein Schein (Nutzer 25.11.2026: „nicht zu hell, wir wollen niemanden flashbangen“).
    const kollapsSoll = dropIn !== null && dropIn > 0 && dropIn <= 4 ? 1 - dropIn / 4 : 0;
    kollaps = kollapsSoll > kollaps ? kollapsSoll : kollaps + (kollapsSoll - kollaps) * Math.min(1, dt * 6);
    knall *= Math.exp(-dt * 1.7);
    knallWeit *= Math.exp(-dt * 0.55);
    farbDreh += (farbZiel - farbDreh) * Math.min(1, dt * 1.6);
    // Ausbruch: Start, Hülle, Funken, nachfolgende Wellen, Treffer auf den Plattformen
    if (ausNeu) {
      ausNeu = false;
      ausAb = time;
      sturmBis = time + AUS.sturmS;
      wuchtAb = -99;
      for (let i = 0; i < AUS_FUNKEN; i += 1) {
        // gleichmäßig über die Kugel verteilt, von ihrer Oberfläche aus, verschieden schnell
        const u = Math.random() * 2 - 1;
        const w = Math.random() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        const tempo = 45 + Math.random() * 110;
        ausTempo.set([s * Math.cos(w) * tempo, u * tempo, s * Math.sin(w) * tempo], i * 3);
        ausPos.set([s * Math.cos(w) * K.r, u * K.r, s * Math.sin(w) * K.r], i * 3);
      }
    }
    const seit = time - ausAb;
    ausHuelle.visible = seit >= 0 && seit < AUS.huelleS;
    if (ausHuelle.visible) {
      const rad = huelleRadius(seit);
      ausHuelle.scale.setScalar(rad);
      huelleM.uniforms.farbe.value.copy(farbe).lerp(weiss, 0.25);
      huelleM.uniforms.staerke.value = (daempfen ? 0.9 : 1.8) * Math.pow(1 - seit / AUS.huelleS, 1.4);
      // erreicht die Hülle die Tanzfläche (Abstand Kern → Mitte der Fläche), werden alle hochgeworfen
      const zurFlaeche = Math.hypot((F.x0 + F.x1) / 2 - K.x, flHoch - K.y, (F.z0 + F.z1) / 2 - K.z);
      if (wuchtAb < ausAb && rad >= zurFlaeche) wuchtAb = time;
    }
    ausFunken.visible = seit >= 0 && seit < AUS.funkenS;
    if (ausFunken.visible) {
      const bremse = Math.exp(-dt * 0.9);
      for (let i = 0; i < AUS_FUNKEN * 3; i += 1) {
        ausTempo[i] *= bremse;
        ausPos[i] += ausTempo[i] * dt;
      }
      ausGeo.attributes.position.needsUpdate = true;
      ausM.color.copy(farbe).lerp(weiss, 0.45 * Math.max(0, 1 - seit));
      ausM.opacity = Math.pow(1 - seit / AUS.funkenS, 1.2);
    }
    // Druckwelle: laden, dann die Wand aus Licht mit Gischt
    if (dwNeu) {
      dwNeu = false;
      dwAb = time;
    }
    const dws = time - dwAb;
    const lade = dws >= 0 && dws < DW.lade ? dws / DW.lade : 0;
    const wSek = dws - DW.lade;
    dwWand.visible = wSek >= 0 && wSek < DW.dauer;
    gischt.visible = dwWand.visible;
    let pfeilerBlitz = 0;
    if (dwWand.visible) {
      const rad = K.r + DW.tempo * wSek;
      dwWand.scale.set(rad, DW.hoch, rad);
      dwM.color.copy(farbe).lerp(weiss, 0.45);
      // (kurz bevor sie durch einen selbst läuft, wird sie durchsichtiger — kein greller Vorhang vor der Kamera)
      const nah = Math.min(1, Math.abs(rad - Math.hypot((F.x0 + F.x1) / 2 - K.x, (F.z0 + F.z1) / 2 - K.z)) / 12);
      dwM.opacity = (daempfen ? 0.45 : 0.85) * Math.min(1, wSek * 4) * Math.pow(1 - wSek / DW.dauer, 1.1) * (0.35 + 0.65 * nah);
      // Gischt: an der Vorderkante, wo die Wand über das Wasser läuft
      for (let i = 0; i < GISCHT; i += 1) {
        const g = gDaten[i];
        const rr = rad + g.dr;
        gPos[i * 3] = K.x + Math.cos(g.w) * rr;
        gPos[i * 3 + 1] = H.wasser + g.hoch * (0.4 + 0.6 * Math.abs(Math.sin(wSek * 3 + g.ph)));
        gPos[i * 3 + 2] = K.z + Math.sin(g.w) * rr;
      }
      gGeo.attributes.position.needsUpdate = true;
      gM.color.copy(farbe).lerp(weiss, 0.7);
      gM.opacity = 0.9 * Math.pow(1 - wSek / DW.dauer, 1.3);
      // an der Tanzfläche: alle umwerfen (einmal je Welle), das Bild ruckt
      const fx2 = (F.x0 + F.x1) / 2 - K.x;
      const fz2 = (F.z0 + F.z1) / 2 - K.z;
      if (dwTrifft < dwAb && rad >= Math.hypot(fx2, fz2)) {
        dwTrifft = time;
        wuchtAb = time;
        umwerfenNr += 1;
        umwerfenRichtung = Math.atan2(fx2, fz2);
      }
      // die Pfeiler stehen 118 … 188 m vom Kern: dort blitzen sie auf, während die Wand vorbeizieht
      pfeilerBlitz = rad > 110 && rad < 195 ? Math.sin(((rad - 110) / 85) * Math.PI) : 0;
    }
    if (nachWellen.length) {
      for (const w of nachWellen) w.in -= dt;
      for (const w of nachWellen.filter((x) => x.in <= 0)) welleLos(w.stark, w.dauer);
      nachWellen = nachWellen.filter((x) => x.in > 0);
    }
    const eng = kollaps * kollaps * (3 - 2 * kollaps);
    // (beim Laden der Druckwelle bremsen die Ringe fast bis zum Stillstand — danach reißt sie die Welle wieder an)
    const antrieb = (0.3 + 3.4 * glatt + 5 * schub + 7 * eng + 14 * knall) * (1 - 0.9 * lade);
    // (die Trümmer fliegen beim Ausbruch bis auf das 2,6-Fache hinaus und kommen in einigen Sekunden zurück)
    const trWeit = (1 - 0.4 * eng) * (1 + 0.45 * knall + 1.6 * knallWeit);
    for (const ring of ringe) {
      ring.halter.scale.setScalar(1 + 0.32 * knall);
      ring.halter.quaternion.premultiply(qDreh.setFromAxisAngle(ring.achse, ring.tempo * antrieb * dt));
      ring.mat.color.copy(farben.a).lerp(farben.b, 0.5 + 0.5 * Math.sin(time * 0.3 + ring.radius)).lerp(weiss, 0.25).offsetHSL(farbDreh, 0, 0).multiplyScalar(0.55 + 0.75 * glatt + schub);
    }
    // Kern: Plasma wandert, die Farbe pendelt zwischen den beiden Farben der Stimmung und glüht mit dem Bass auf
    plasmaTex.offset.x = time * 0.013;
    plasmaTex.offset.y = Math.sin(time * 0.11) * 0.2;
    kugel.rotation.y = time * 0.05;
    farbe.copy(farben.a).lerp(farben.b, 0.5 + 0.5 * Math.sin(time * 0.23)).lerp(weiss, 0.28).offsetHSL(farbDreh, 0, 0);
    kugel.scale.setScalar((1 - 0.7 * eng) * (1 + 1.1 * knall) * (1 - 0.35 * lade * lade));
    kugelM.color.copy(farbe).multiplyScalar((1.15 + 0.7 * glatt + schub) * (1 - 0.82 * eng) + 0.7 * knall + 1.2 * lade);
    scheinM.color.copy(farbe);
    scheinM.opacity = Math.min(0.72, (0.3 + 0.3 * glatt) * (1 - 0.85 * eng) + 0.4 * knall);
    schein.scale.setScalar(K.r * (5.2 + 1.4 * glatt + 2 * schub) * (1 - 0.6 * eng) * (1 + 0.7 * knall));
    strahlM.color.copy(farbe);
    // beim Ausbruch: die Säule durch den Kern wird für ein paar Sekunden zu zwei dicken Plasmasäulen
    strahlM.opacity = Math.min(0.7, 0.05 + 0.14 * glatt + 0.55 * knall);
    const dick = 1 + 1.6 * glatt + 2 * schub + 16 * knall;
    strahl.scale.set(dick, 1, dick);
    pfeilerM.color.copy(farben.b).lerp(farben.a, 0.5 + 0.5 * Math.sin(time * 0.17)).offsetHSL(farbDreh, 0, 0).multiplyScalar((0.45 + 0.55 * kick) * (1 - 0.6 * eng) * (1 + 2.2 * pfeilerBlitz));
    // Arena an der Wand (Banden, Leuchtstäbe, Kegel) in den Farben der Stimmung; die Schachtwände dazu
    arenaA.copy(farben.a).offsetHSL(farbDreh, 0, 0);
    arenaB.copy(farben.b).offsetHSL(farbDreh, 0, 0);
    arenaUpdate(dt, time, { glatt, schub, kick, eng, knall: Math.min(1, knall + 0.6 * pfeilerBlitz), farbe, a: arenaA, b: arenaB });
    warp.update({ weg: warpWeg, tempo: warpTempo, a: arenaA, b: arenaB, daempfen });
    // Rahmen um die Deckenlöcher: glimmen im Takt; fährt die Plattform gerade hindurch, reißt dort ein Kranz aus Licht auf
    const durch = Math.max(0, 1 - Math.abs(flHoch - H.decke) / 14);
    rahmenM.color.copy(arenaA).lerp(arenaB, 0.5).multiplyScalar(Math.min(1.5, (0.25 + 0.35 * kick + 1.2 * durch) * (1 - 0.7 * eng)));
    for (const rg of rahmen) rg.scale.set(1 + 0.6 * durch, 1, 1 + 0.6 * durch);
    funkenM.color.copy(farbe);
    for (let i = 0; i < FUNKEN; i += 1) {
      funkenPos[i * 3 + 1] += funkenTempo[i] * dt * (1 + 2 * glatt);
      if (funkenPos[i * 3 + 1] > H.decke) funkenPos[i * 3 + 1] = H.wasser;
    }
    funkenGeo.attributes.position.needsUpdate = true;
    // Umlauf um den Kern (die Halle dreht sich um seine Achse)
    welt.rotation.y = umlaufWinkel(fl.sek);
    innen.updateWorldMatrix(true, false);
    // die Wand als Bildschirm: wo auf ihr der Kern liegt (die Wand dreht sich mit der Halle um seine Achse)
    innen.worldToLocal(kernLokal.copy(kernWelt));
    const kernU = (((Math.atan2(kernLokal.x, kernLokal.z - H.mitteZ) / (Math.PI * 2)) % 1) + 1) % 1;
    wand.update(dt, time, { glatt, kick, schub, eng, knall, schlag, a: arenaA, b: arenaB, kernU, kernV, daempfen });
    // Quallen: beim Drop rund um die Plattformen aus dem Wasser — weiter vom Kern weg als die Bahn der Plattformen
    // (125 … 155 m statt rund 85 — mit 115 m standen die Schirme direkt hinter dem Geländer; die Kamera von hinten
    // käme hinein), damit keine Plattform durch einen Schirm fährt
    if (quallenNeu) {
      quallenNeu = false;
      const fx0 = (F.x0 + F.x1) / 2 - K.x;
      const fz0 = (F.z0 + F.z1) / 2 - K.z;
      const wp = Math.atan2(fx0, fz0);
      const n = low ? 5 : 12;
      const punkte = [];
      for (let i = 0; i < n; i += 1) {
        const w = wp + (-1 + (2 * (i + 0.5)) / n) * 1.8 + (Math.random() - 0.5) * 0.15;
        const weit = 125 + Math.random() * 30;
        quallenPunkt.set(K.x + Math.sin(w) * weit, H.wasser - 6 - Math.random() * 4, K.z + Math.cos(w) * weit);
        punkte.push(innen.worldToLocal(quallenPunkt).clone());
      }
      quallen.start(punkte, H.decke);
    }
    quallen.update(dt, time, { a: quallenA.copy(arenaA).offsetHSL(0, 0.1, 0), b: quallenB.copy(arenaB).offsetHSL(0.08, 0.1, 0), daempfen });
    // Trümmer-Gürtel
    trDaten.forEach((t, i) => {
      t.w += t.tempo * dt * (0.6 + 2.2 * glatt + 3 * schub);
      trP.set(Math.cos(t.w) * t.rad * trWeit, (t.y + Math.sin(time * 0.3 + i) * 1.6) * trWeit, Math.sin(t.w) * t.rad * trWeit);
      truemmer.setMatrixAt(i, m4.compose(trP, trQ.setFromAxisAngle(t.achse, t.dreh + time * 0.5), trS.setScalar(t.gross)));
      truemmer.setColorAt(i, trC.copy(t.farbB ? farben.b : farben.a).lerp(weiss, 0.3).multiplyScalar(t.hell * (0.75 + 0.9 * glatt + schub)));
    });
    truemmer.instanceMatrix.needsUpdate = true;
    truemmer.instanceColor.needsUpdate = true;
    // Schockwellen: alle acht Schläge eine
    const achtel = Math.floor((schlag ?? time * 2) / 8);
    if (achtel !== welleNr) {
      if (welleNr !== -1) welleLos(0.7, 3.2);
      welleNr = achtel;
    }
    for (const w of wellen) {
      if (w.alter >= w.dauer) {
        w.mesh.visible = false;
        continue;
      }
      const vorher = K.r + (H.radius + 30 - K.r) * Math.pow(w.alter / w.dauer, 0.8);
      w.alter += dt;
      const p = Math.min(1, w.alter / w.dauer);
      const weit = K.r + (H.radius + 30 - K.r) * Math.pow(p, 0.8);
      w.mesh.visible = true;
      w.mesh.scale.setScalar(weit);
      w.mat.color.copy(farbe).lerp(weiss, 0.4);
      w.mat.opacity = Math.pow(1 - p, 1.4) * w.stark;
      // läuft die Welle unter der Tanzfläche durch (rund 83 m vom Kern), leuchtet dort kurz alles auf (höchstens 0,45:
      // die großen Wellen des Ausbruchs sind fast doppelt so stark — ohne Deckel wurde es zu hell)
      if (vorher < 83 && weit >= 83) blitz.hell = Math.max(blitz.hell, Math.min(0.45, (daempfen ? 0.12 : 0.4) * w.stark));
    }
    // Rochen: kreisen gegenläufig um die Tanzfläche, mal hoch darüber, mal fast auf Augenhöhe
    const unten = flHoch < -40;
    const fx = (F.x0 + F.x1) / 2;
    const fz = (F.z0 + F.z1) / 2;
    for (let i = 0; i < roPos.count; i += 1) {
      const [, , ax] = roGrund[i];
      roPos.setY(i, Math.sin(time * 1.5 - ax * 2.4) * Math.pow(ax, 1.4) * 4.6 + (1 - ax) * 0.9);
    }
    roPos.needsUpdate = true;
    rochenM.color.copy(farben.a).lerp(farben.b, 0.5 + 0.5 * Math.sin(time * 0.2)).lerp(weiss, 0.35).multiplyScalar(1.0 + 0.8 * glatt + schub);
    rochen.forEach((ro, i) => {
      ro.g.visible = unten;
      if (!unten) return;
      const a = ro.versatz + time * 0.17 * ro.richtung;
      const weit = 36 + 9 * Math.sin(time * 0.11 + i * 2);
      ro.g.position.set(fx + Math.cos(a) * weit, flHoch + 15 + 9 * Math.sin(time * 0.19 + i * 3), fz + Math.sin(a) * weit);
      // Nase in Flugrichtung (Tangente des Kreises), leicht in die Kurve gelegt
      ro.g.rotation.set(0, -a + (ro.richtung > 0 ? Math.PI : 0), -0.28 * ro.richtung, "YXZ");
    });
    // Wal
    const wal = flHoch < -60 ? walStand(fl.sek, fl.runter) : null;
    walG.visible = !!wal;
    if (wal) {
      walOrt(wal.p, flHoch, walP);
      walOrt(Math.min(1, wal.p + 0.01), flHoch, walV);
      walG.position.copy(walP);
      // der Kopf liegt bei −z: die Rückseite schaut dorthin, wo er herkommt
      walG.lookAt(walV.sub(walP).multiplyScalar(-1).add(walP));
      walG.rotateZ(Math.sin(wal.p * Math.PI) * 0.5); // dreht sich im Sprung auf die Seite
      fluke.rotation.x = Math.sin(time * 2.6) * 0.38;
      for (const f of flossen) f.halter.rotation.z = f.s * (-0.35 + Math.sin(time * 1.3) * 0.25);
      walM.color.copy(farbe).lerp(weiss, 0.3).multiplyScalar(1.1 + 0.6 * glatt);
      // beim Durchstoßen des Wassers: ein Lichtring an der Stelle
      if (walHoeheAlt !== null && (walHoeheAlt - H.wasser) * (walP.y - H.wasser) < 0) {
        const sp = spritzer[walP.y > walHoeheAlt ? 0 : 1];
        sp.alter = 0;
        sp.mesh.position.set(walP.x, H.wasser + 0.3, walP.z);
      }
      walHoeheAlt = walP.y;
    } else walHoeheAlt = null;
    for (const sp of spritzer) {
      if (sp.alter >= 3) {
        sp.mesh.visible = false;
        continue;
      }
      sp.alter += dt;
      sp.mesh.visible = true;
      sp.mesh.scale.setScalar(6 + 42 * Math.pow(sp.alter / 3, 0.6));
      sp.mat.color.copy(farbe).lerp(weiss, 0.5);
      sp.mat.opacity = Math.pow(Math.max(0, 1 - sp.alter / 3), 1.3) * 0.9;
    }
    // Blitze: je stärker der Bass, desto öfter. Vom Ring zum Kern, von Ring zu Ring — und immer wieder quer durch
    // die Halle bis an den Rand der Tanzfläche.
    blitzIn -= dt * (daempfen ? 0.35 : 1);
    // kurz nach dem Ausbruch: Blitzgewitter (bei gedämpftem Blitzlicht deutlich weniger)
    if (time < sturmBis) blitzIn = Math.min(blitzIn, daempfen ? 0.18 : 0.04);
    if (blitzIn <= 0) {
      const wild = Math.min(1.6, glatt + schub * 1.5);
      blitzIn = 0.5 / (0.5 + 9 * wild) + Math.random() * 0.12;
      const ring = ringe[Math.floor(Math.random() * ringe.length)];
      aufRing(ring, Math.random() * Math.PI * 2, pA);
      const wurf = Math.random();
      if (wurf < 0.4 + 0.25 * wild) {
        // zur Tanzfläche: an eine Stelle ihres Geländers
        const u = Math.random();
        const seite = Math.floor(Math.random() * 4);
        pB.set(seite < 2 ? F.x0 + (F.x1 - F.x0) * u : seite === 2 ? F.x0 : F.x1, flHoch + 0.4 + Math.random() * 0.8, seite === 0 ? F.z0 : seite === 1 ? F.z1 : F.z0 + (F.z1 - F.z0) * u);
        blitze.schlag(pA, pB, "#d6e6ff", 0.16 + Math.random() * 0.1, 0.045, 0.5, 0.05);
        blitz.hell = Math.max(blitz.hell, daempfen ? 0.15 : 0.6);
      } else if (wurf < 0.75) {
        // zum Kern
        pB.copy(pA).sub(kern.position).normalize().multiplyScalar(K.r).add(kern.position);
        blitze.schlag(pA, pB, farbe, 0.12 + Math.random() * 0.08, 0.1, 0.4);
      } else {
        aufRing(ringe[(ringe.indexOf(ring) + 1) % ringe.length], Math.random() * Math.PI * 2, pB);
        blitze.schlag(pA, pB, farbe, 0.12 + Math.random() * 0.08, 0.08, 0.4);
      }
    }
    blitze.update(dt);
  }

  function dispose() {
    blende(false);
    blitze.dispose();
    spiegel?.dispose?.();
    spiegel?.material?.dispose?.();
    wand.dispose();
    quallen.dispose();
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  }

  const api = {
    gruppe,
    update,
    dispose,
    /**
     * Alles vorab für die Grafikkarte übersetzen (beim Aufbau der Szene). Übersetzt wird nur, was sichtbar ist —
     * die Gruppe und der Spiegel werden dafür einen Augenblick lang eingeschaltet. Ohne das stand das Bild beim
     * ersten Einfahren in den Schacht 0,3 s.
     */
    vorbereiten(renderer, camera, scene, mehr = []) {
      const war = [gruppe.visible, spiegel ? spiegel.visible : false, blitze.mesh.visible];
      const mehrTeile = [...rochen.map((ro) => ro.g), ...wellen.map((w) => w.mesh), walG, ...spritzer.map((sp) => sp.mesh), ausHuelle, ausFunken, dwWand, gischt, quallen.gruppe];
      const mehrWar = mehrTeile.map((o) => o.visible);
      mehrTeile.forEach((o) => {
        o.visible = true;
      });
      gruppe.visible = true;
      if (spiegel) spiegel.visible = true;
      blitze.mesh.visible = true;
      renderer.compileAsync?.(gruppe, camera, scene)?.catch?.(() => {});
      // … und noch einmal für das Spiegelbild im Wasser, samt allem, was sich darin sonst noch zeigt (Plattformen)
      for (const o of [gruppe, ...mehr]) fuerSpiegel(renderer, camera, scene, o);
      [gruppe.visible, , blitze.mesh.visible] = war;
      if (spiegel) spiegel.visible = war[1];
      mehrTeile.forEach((o, i) => {
        o.visible = mehrWar[i];
      });
    },
    fuerSpiegel,
    /** Schein des letzten Blitzes, der die Tanzfläche traf (für das Licht auf den Figuren). */
    blitz,
    /** Überladung: Ringe und Blitze drehen ein paar Sekunden lang durch. */
    schub: () => {
      schub = 1;
      welleLos(1.6, 2.2);
      welleLos(1.0, 3.4);
    },
    /** Der Drop (und das Event „Druckwelle“): der Kern bricht aus, danach trägt die Halle eine andere Farbe. */
    ausbruch: () => {
      schub = 1;
      knall = 1;
      knallWeit = 1;
      kollaps = 0;
      farbZiel += 0.31;
      ausNeu = true;
      quallenNeu = true; // (Runde 55) — beim nächsten Bild, wenn die Uhr der Szene bekannt ist
      welleLos(1.8, 2.0);
      nachWellen = [{ in: 0.3, stark: 1.3, dauer: 2.8 }, { in: 0.65, stark: 1.0, dauer: 3.6 }];
    },
    /**
     * Stoß der Hülle auf die Plattformen: 0 … 1 … 0 über 0,7 s ab dem Treffer (time: Uhr der Szene) — dann werden alle
     * auf der Tanzfläche kurz hochgeworfen und das Bild ruckt.
     */
    wucht: (time) => {
      const s = time - wuchtAb;
      return s >= 0 && s < 0.7 ? Math.sin((s / 0.7) * Math.PI) : 0;
    },
    /** Das Event „Druckwelle“: laden, dann rollt die Wand aus Licht durch die Halle und wirft alle um. */
    druckwelle: () => {
      dwNeu = true;
    },
    /**
     * Hat die Wand der Druckwelle gerade die Tanzfläche erreicht? → { richtung } (vom Kern weg — dorthin fallen alle)
     * einmal je Welle, sonst null.
     */
    umwerfen: () => {
      if (umwerfenNr === umwerfenGemeldet) return null;
      umwerfenGemeldet = umwerfenNr;
      return { richtung: umwerfenRichtung };
    },
    /** Farbe des Kerns im laufenden Bild (für das Grundlicht unten). */
    kernFarbe: farbe,
  };
  // Prüfstand: den Drop ohne Musik auslösen und die Motive der Wand durchschalten (gruppe.userData.unterwelt)
  gruppe.userData.unterwelt = { ausbruch: api.ausbruch, naechstes: wand.naechstes, motiv: wand.motiv };
  return api;
}
