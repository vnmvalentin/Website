// scene/spassSpiele3d.js — die spielbaren Geräte im Spaßraum (Runde 38; Maße und Zeitleisten: ../spassSpiele.js):
// zwei Dartscheiben mit Wurflinie, Pfeilen und Tafel der besten Runden, der Greifautomat (Kran, Greifer, Kuscheltiere,
// Klappe, Steuerknüppel) und der Kicker (Stangen mit Figuren, Ball, Zählperlen).
//
// Keine Lampen (feste Zahl, docs/ARBEITSWEISE-SPIELE.md): Was gesehen werden soll, leuchtet matt in der eigenen Farbe.
// Keine Flächen aufeinander: Teile liegen ein paar Millimeter vor oder zwischen ihren Trägern.
// Die Szene (saalSzene.js) gibt den Stand vom Server weiter (setze*) und ruft update() jedes Bild.
import * as THREE from "three";
import { SPASS } from "../aussen.js";
import {
  DARTS,
  DARTS_HOCH,
  DARTS_LINIE,
  DARTS_SCHEIBE,
  GREIFER,
  GREIFER_KLAPPE,
  GREIF_ABLAUF,
  GREIF_HOCH,
  KICKER,
  KICKER_SCHUSS_MS,
  KICKER_STANGEN,
  KICKER_TISCH,
  PLUESCH_ORTE,
  ZAHLEN,
  greiferLage,
  kickerFiguren,
} from "../spassSpiele.js";
import { ABSCHUSS, BAHNEN, BUMPER as F_BUMPER, EINWEG, FLIPPER, KLAPPE, KUGEL_R, PFOSTEN, SCHLEUDER, WAENDE, ZIELE as F_ZIELE } from "../flipper.js";
import { PLUESCH, bauePluesch } from "./pluesch.js";
import { verschmelze } from "./verschmelzen.js";

const FARBE_SEITE = ["#19d3c5", "#ff3f9e"]; // Kicker: Seite 0 türkis, Seite 1 pink (wie beim Airhockey)
const GREIF_TEMPO = 0.45; // m/s, so schnell fährt der Kran (für alle gleich gezeichnet)

export function baueSpassSpiele({ root, low = false }) {
  const F = -SPASS.tief; // Hallenboden
  const geos = [];
  const mats = [];
  const texs = [];
  const g = new THREE.Group();
  root.add(g);
  const fest = new THREE.Group(); // Unbewegtes: wird am Ende verschmolzen
  g.add(fest);
  const basis = (farbe, o = {}) => {
    const m = new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false, ...o });
    mats.push(m);
    return m;
  };
  const std = (farbe, o = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.6, emissive: farbe, emissiveIntensity: 0.3, ...o });
    mats.push(m);
    return m;
  };
  const teil = (geo, mat, eltern = fest, x = 0, y = 0, z = 0) => {
    geos.push(geo);
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    eltern.add(o);
    return o;
  };
  const gruppe = (eltern = g, x = 0, y = 0, z = 0) => {
    const o = new THREE.Group();
    o.position.set(x, y, z);
    eltern.add(o);
    return o;
  };
  const kasten = (w, h, d, m, x, y, z, eltern = fest) => teil(new THREE.BoxGeometry(w, h, d), m, eltern, x, y, z);
  const zyl = (r0, r1, h, m, x, y, z, eltern = fest, seg = 14) => teil(new THREE.CylinderGeometry(r0, r1, h, seg), m, eltern, x, y, z);
  const leinwand = (b, h, malen) => {
    const c = document.createElement("canvas");
    c.width = b;
    c.height = h;
    malen(c.getContext("2d"), b, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    texs.push(t);
    return { c, t };
  };
  const ziel = (w, h, d, x, y, z, daten) => {
    // unsichtbares Ziel fürs Fadenkreuz — jedes mit eigenem Material (sonst legt das Verschmelzen sie zusammen)
    const m = new THREE.MeshBasicMaterial({ visible: false });
    mats.push(m);
    const o = teil(new THREE.BoxGeometry(w, h, d), m, g, x, y, z);
    o.userData = daten;
    return o;
  };

  // ════════════════════════════ Darts ════════════════════════════
  const R = DARTS_SCHEIBE.r;
  const scheibe = leinwand(512, 512, (x, b) => {
    const c = b / 2;
    const k = c / R; // Bildpunkte je Meter
    x.fillStyle = "#121212";
    x.fillRect(0, 0, b, b);
    // Felder: abwechselnd schwarz/creme, Doppel- und Dreifachring abwechselnd rot/grün
    for (let s = 0; s < 20; s += 1) {
      const a0 = ((s - 0.5) / 20) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((s + 0.5) / 20) * Math.PI * 2 - Math.PI / 2;
      const ring = s % 2 ? "#1f8a45" : "#c8282a";
      const feld = s % 2 ? "#eadfc4" : "#161616";
      for (const [r, f] of [[DARTS_SCHEIBE.doppel[1], ring], [DARTS_SCHEIBE.doppel[0], feld], [DARTS_SCHEIBE.dreifach[1], ring], [DARTS_SCHEIBE.dreifach[0], feld]]) {
        x.fillStyle = f;
        x.beginPath();
        x.moveTo(c, c);
        x.arc(c, c, r * k, a0, a1);
        x.closePath();
        x.fill();
      }
    }
    x.fillStyle = "#1f8a45";
    x.beginPath();
    x.arc(c, c, DARTS_SCHEIBE.bull * k, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#c8282a";
    x.beginPath();
    x.arc(c, c, DARTS_SCHEIBE.auge * k, 0, Math.PI * 2);
    x.fill();
    // Drahtspinne: feine helle Linien zwischen den Feldern und um die Ringe
    x.strokeStyle = "rgba(220, 220, 225, 0.55)";
    x.lineWidth = 1.2;
    for (const r of [DARTS_SCHEIBE.doppel[1], DARTS_SCHEIBE.doppel[0], DARTS_SCHEIBE.dreifach[1], DARTS_SCHEIBE.dreifach[0], DARTS_SCHEIBE.bull]) {
      x.beginPath();
      x.arc(c, c, r * k, 0, Math.PI * 2);
      x.stroke();
    }
    for (let s = 0; s < 20; s += 1) {
      const a = ((s + 0.5) / 20) * Math.PI * 2 - Math.PI / 2;
      x.beginPath();
      x.moveTo(c + Math.cos(a) * DARTS_SCHEIBE.bull * k, c + Math.sin(a) * DARTS_SCHEIBE.bull * k);
      x.lineTo(c + Math.cos(a) * DARTS_SCHEIBE.doppel[1] * k, c + Math.sin(a) * DARTS_SCHEIBE.doppel[1] * k);
      x.stroke();
    }
    // Zahlen im schwarzen Rand
    x.fillStyle = "#f2efe6";
    x.font = "700 34px Rubik, Arial, sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    ZAHLEN.forEach((zahl, s) => {
      const a = (s / 20) * Math.PI * 2 - Math.PI / 2;
      const r = ((DARTS_SCHEIBE.doppel[1] + R) / 2) * k;
      x.fillText(String(zahl), c + Math.cos(a) * r, c + Math.sin(a) * r);
    });
  });
  const scheibeM = basis("#ffffff", { map: scheibe.t });
  const rahmenM = std("#2a2a30", { emissiveIntensity: 0.15 });
  const brettM = std("#3a2416", { emissiveIntensity: 0.25 });
  const linieM = basis("#ffd23f");
  const dartsZiele = [];
  /** Punkt (u rechts, v oben) auf Scheibe nr → Welt (die Scheibe schaut nach +x: rechts ist −z). */
  const aufScheibe = (nr, u, v, aus = new THREE.Vector3(), vor = 0) => aus.set(DARTS[nr].x + 0.075 + vor, F + DARTS_HOCH + v, DARTS[nr].z - u);
  DARTS.forEach((d, nr) => {
    const s = teil(new THREE.CircleGeometry(R, low ? 32 : 64), scheibeM, fest, d.x + 0.075, F + DARTS_HOCH, d.z);
    s.rotation.y = Math.PI / 2;
    const rahmen = teil(new THREE.TorusGeometry(R + 0.02, 0.03, 8, 48), rahmenM, fest, d.x + 0.06, F + DARTS_HOCH, d.z);
    rahmen.rotation.y = Math.PI / 2;
    kasten(0.04, 1.4, 1.4, brettM, d.x + 0.02, F + DARTS_HOCH, d.z); // Brett dahinter (vorn bei +0,04)
    kasten(0.04, 0.02, 1.3, linieM, d.x + DARTS_LINIE, F + 0.012, d.z); // Wurflinie
    dartsZiele.push(ziel(0.12, 1.3, 1.3, d.x + 0.1, F + DARTS_HOCH, d.z, { dartsNr: nr }));
  });
  // Tafel der besten Runden zwischen den Scheiben
  const tafelD = leinwand(512, 400, () => {});
  const tafelDM = basis("#ffffff", { map: tafelD.t });
  const tz = (DARTS[0].z + DARTS[1].z) / 2;
  kasten(0.06, 1.25, 1.65, std("#0d0c18", { emissiveIntensity: 0.1 }), SPASS.x0 + 0.05, F + 2.35, tz);
  const tafelFl = teil(new THREE.PlaneGeometry(1.55, 1.15), tafelDM, fest, SPASS.x0 + 0.085, F + 2.35, tz);
  tafelFl.rotation.y = Math.PI / 2;
  function maleDartsBest(liste) {
    const x = tafelD.c.getContext("2d");
    x.fillStyle = "#0d0c18";
    x.fillRect(0, 0, 512, 400);
    x.fillStyle = "#19d3c5";
    x.font = "900 44px Rubik, Arial, sans-serif";
    x.textAlign = "center";
    x.fillText("DARTS — BESTE RUNDE", 256, 58, 490);
    x.font = "700 34px Rubik, Arial, sans-serif";
    const l = (liste || []).slice(0, 5);
    if (!l.length) {
      x.fillStyle = "#9aa0b4";
      x.fillText("Drei Pfeile, wer schafft 180?", 256, 210, 480);
    }
    l.forEach((e, i) => {
      x.fillStyle = i === 0 ? "#ffd23f" : "#e9e4d8";
      x.textAlign = "left";
      x.fillText(`${i + 1}. ${String(e.name).slice(0, 16)}`, 30, 128 + i * 56, 340);
      x.textAlign = "right";
      x.fillText(String(e.punkte), 482, 128 + i * 56);
    });
    tafelD.t.needsUpdate = true;
  }
  maleDartsBest([]);
  // Pfeile: Spitze bei 0, der Pfeil zeigt nach +x (aus der Scheibe heraus)
  const spitzeM = std("#c9ccd6", { metalness: 0.7, roughness: 0.3, emissiveIntensity: 0.25 });
  const schaftM = std("#2a2a30", { emissiveIntensity: 0.2 });
  const flugM = [basis("#ff3f9e", { side: THREE.DoubleSide }), basis("#19d3c5", { side: THREE.DoubleSide })];
  const spitzeGeo = new THREE.ConeGeometry(0.006, 0.05, 8).rotateZ(Math.PI / 2).translate(0.025, 0, 0);
  const lauf = new THREE.CylinderGeometry(0.011, 0.009, 0.07, 10).rotateZ(Math.PI / 2).translate(0.085, 0, 0);
  const schaftGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.06, 6).rotateZ(Math.PI / 2).translate(0.15, 0, 0);
  const flugGeo = new THREE.PlaneGeometry(0.06, 0.05).translate(0.19, 0.0, 0);
  geos.push(spitzeGeo, lauf, schaftGeo, flugGeo);
  function baueDart(farbe) {
    const d = new THREE.Group();
    d.add(new THREE.Mesh(spitzeGeo, spitzeM), new THREE.Mesh(lauf, spitzeM), new THREE.Mesh(schaftGeo, schaftM));
    for (const w of [0, Math.PI / 2]) {
      const f = new THREE.Mesh(flugGeo, flugM[farbe]);
      f.rotation.x = w;
      d.add(f);
    }
    d.visible = false;
    g.add(d);
    return d;
  }
  // je Scheibe drei steckende Pfeile und einer im Flug
  const steckt = DARTS.map(() => [0, 1, 2].map(() => baueDart(0)));
  const fliegt = DARTS.map(() => ({ d: baueDart(1), ab: 0, von: new THREE.Vector3(), nach: new THREE.Vector3(), n: 0, kipp: 0 }));
  const FLUG_S = 0.38;
  let dartsStand = [null, null];
  const kippVon = (u, v, n) => Math.sin(u * 91 + v * 57 + n * 13) * 0.12; // jeder Pfeil steckt etwas anders schief
  function setzeDarts(stand) {
    dartsStand = stand || [null, null];
    dartsStand.forEach((r, nr) => {
      steckt[nr].forEach((d, i) => {
        const p = r?.pfeile?.[i];
        const imFlug = fliegt[nr].ab > 0 && fliegt[nr].n === i + 1;
        d.visible = !!p && !imFlug && Math.hypot(p.u, p.v) < 0.7;
        if (!p) return;
        aufScheibe(nr, p.u, p.v, d.position, -0.012);
        d.rotation.set(0, 0, 0.18 + kippVon(p.u, p.v, i));
        d.rotateY(kippVon(p.v, p.u, i));
      });
    });
  }
  /** Ein Wurf (pk:partyfx „dart“): Pfeil von der Hand (Welt) zur Landestelle. */
  function wurf(fx, von, zeit) {
    const f = fliegt[fx.nr];
    if (!f) return;
    f.ab = zeit;
    f.n = fx.n;
    f.von.copy(von);
    aufScheibe(fx.nr, fx.u, fx.v, f.nach, -0.012);
    f.kipp = kippVon(fx.u, fx.v, fx.n - 1);
    f.d.visible = true;
    // die alten Pfeile der Scheibe räumen, wenn eine neue Runde beginnt
    if (fx.n === 1) steckt[fx.nr].forEach((d) => (d.visible = false));
  }
  // Zielpunkt beim Zielen (nur im eigenen Bild)
  const zielPunkt = new THREE.Group();
  const zielM = basis("#ff2a5f", { transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  teil(new THREE.RingGeometry(0.014, 0.019, 24), zielM, zielPunkt);
  teil(new THREE.CircleGeometry(0.004, 12), zielM, zielPunkt);
  zielPunkt.rotation.y = Math.PI / 2;
  zielPunkt.renderOrder = 20;
  zielPunkt.visible = false;
  g.add(zielPunkt);
  function zeigeZiel(nr, u, v) {
    zielPunkt.visible = nr !== null && nr !== undefined;
    if (zielPunkt.visible) aufScheibe(nr, u, v, zielPunkt.position, 0.004);
  }

  // ════════════════════════════ Greifautomat ════════════════════════════
  const GX = GREIFER.x;
  const GZ = GREIFER.z;
  const B = GREIFER.breit;
  const T = GREIFER.tief;
  const FACH = F + 1.0; // Boden des Fachs mit den Tieren
  const GLAS_H = 1.15;
  const gehaeuseM = std("#c41f6e", { emissiveIntensity: 0.45 });
  const dunkelM = std("#1b1626", { emissiveIntensity: 0.25 });
  const chromM = std("#c9ccd6", { metalness: 0.75, roughness: 0.3, emissiveIntensity: 0.25 });
  kasten(B, 1.0, T, gehaeuseM, GX, F + 0.5, GZ);
  // Boden des Fachs (dunkel) — um die Klappe herum, dort ist ein Schacht
  const KL = 0.28; // Kantenlänge des Schachts
  const kx = GREIFER_KLAPPE.x;
  const kz = GREIFER_KLAPPE.z;
  const innen = { x0: -B / 2 + 0.04, x1: B / 2 - 0.04, z0: -T / 2 + 0.04, z1: T / 2 - 0.04 };
  kasten(kx - KL / 2 - innen.x0, 0.02, innen.z1 - innen.z0, dunkelM, GX + (innen.x0 + kx - KL / 2) / 2, FACH + 0.01, GZ);
  kasten(innen.x1 - (kx - KL / 2), 0.02, kz - KL / 2 - innen.z0, dunkelM, GX + (kx - KL / 2 + innen.x1) / 2, FACH + 0.01, GZ + (innen.z0 + kz - KL / 2) / 2);
  // Schacht: schwarzes Loch mit Wänden aus Plexiglas
  // (über dem Deckel des Gehäuses, unter den Bodenplatten daneben: sonst sah man durch den Schacht das Pink)
  kasten(KL - 0.01, 0.006, KL - 0.01, basis("#000000"), GX + kx, FACH + 0.005, GZ + kz);
  const plexiM = basis("#bfe8ff", { transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  for (const [dx, dz, w, d] of [[-KL / 2, 0, 0.012, KL], [0, -KL / 2, KL, 0.012]]) teil(new THREE.BoxGeometry(w, 0.26, d), plexiM, g, GX + kx + dx, FACH + 0.13, GZ + kz + dz);
  // Glas ringsum (zwischen den Pfosten, 2 cm nach innen), Pfosten an den Ecken
  const glasM = basis("#bfe8ff", { transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    teil(new THREE.PlaneGeometry(B - 0.12, GLAS_H - 0.02), glasM, g, GX, FACH + GLAS_H / 2, GZ + s * (T / 2 - 0.03));
    const seite = teil(new THREE.PlaneGeometry(T - 0.12, GLAS_H - 0.02), glasM, g, GX + s * (B / 2 - 0.03), FACH + GLAS_H / 2, GZ);
    seite.rotation.y = Math.PI / 2;
    for (const t of [-1, 1]) kasten(0.06, GLAS_H, 0.06, chromM, GX + s * (B / 2 - 0.03), FACH + GLAS_H / 2, GZ + t * (T / 2 - 0.03));
  }
  // Dach mit Leuchtschrift und Lauflichtern
  kasten(B + 0.04, 0.3, T + 0.04, gehaeuseM, GX, FACH + GLAS_H + 0.15, GZ);
  const schild = leinwand(512, 96, (x, b, h) => {
    x.fillStyle = "#1a0b24";
    x.fillRect(0, 0, b, h);
    x.font = "900 66px Rubik, Arial, sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = "#ffd23f";
    x.fillText("GREIFER", b / 2, h / 2 + 4, b - 24);
  });
  teil(new THREE.PlaneGeometry(B - 0.1, 0.22), basis("#ffffff", { map: schild.t }), fest, GX, FACH + GLAS_H + 0.15, GZ + T / 2 + 0.025);
  const lampenM = [basis("#ffe68a"), basis("#ff7ac0")];
  const lampen = [];
  for (let i = 0; i < 12; i += 1) lampen.push(teil(new THREE.SphereGeometry(0.022, 8, 6), lampenM[i % 2], g, GX - B / 2 + 0.07 + (i * (B - 0.14)) / 11, FACH + GLAS_H + 0.32, GZ + T / 2 + 0.03));
  // Bedienpult vorn mit Knüppel und Knopf, darunter die Ausgabe
  kasten(B - 0.2, 0.08, 0.26, dunkelM, GX, F + 0.96, GZ + T / 2 + 0.13);
  const knueppel = gruppe(g, GX - 0.2, F + 1.0, GZ + T / 2 + 0.14);
  teil(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 8).translate(0, 0.1, 0), chromM, knueppel);
  teil(new THREE.SphereGeometry(0.045, 12, 10), basis("#e0283c"), knueppel, 0, 0.21, 0);
  const knopf = zyl(0.05, 0.05, 0.04, basis("#ffd23f"), GX + 0.22, F + 1.02, GZ + T / 2 + 0.14, g);
  kasten(0.32, 0.26, 0.02, dunkelM, GX + 0.34, F + 0.3, GZ + T / 2 + 0.012); // Ausgabefach
  const klappeAus = kasten(0.3, 0.12, 0.02, std("#3a2c4a", { emissiveIntensity: 0.3 }), GX + 0.34, F + 0.36, GZ + T / 2 + 0.03, g);
  const greiferZiel = ziel(B + 0.3, 2.4, T + 0.5, GX, F + 1.2, GZ + 0.1, { greifer: true });
  // Kran unter dem Dach: zwei Schienen (längs z), eine Brücke (fährt in z), ein Wagen (fährt auf ihr in x)
  const KRAN_Y = FACH + GLAS_H - 0.06;
  for (const s of [-1, 1]) kasten(0.03, 0.03, T - 0.14, chromM, GX + s * (B / 2 - 0.1), KRAN_Y, GZ);
  const bruecke = gruppe(g, GX, KRAN_Y - 0.035, GZ);
  teil(new THREE.BoxGeometry(B - 0.22, 0.025, 0.04), chromM, bruecke);
  const wagen = gruppe(bruecke, 0, -0.03, 0);
  teil(new THREE.BoxGeometry(0.08, 0.04, 0.08), dunkelM, wagen);
  const seil = teil(new THREE.CylinderGeometry(0.004, 0.004, 1, 5).translate(0, -0.5, 0), basis("#1a1a1a"), wagen);
  const kralle = gruppe(g);
  zyl(0.045, 0.03, 0.07, chromM, 0, 0, 0, kralle, 12);
  const finger = [0, 1, 2].map((i) => {
    const arm = gruppe(kralle);
    arm.rotation.y = (i * Math.PI * 2) / 3;
    const gelenk = gruppe(arm, 0, -0.03, 0.035);
    // ein gebogener Finger aus zwei Stücken (oben gerade, unten nach innen)
    teil(new THREE.BoxGeometry(0.018, 0.09, 0.012).translate(0, -0.045, 0), chromM, gelenk);
    const spitze = gruppe(gelenk, 0, -0.088, 0);
    spitze.rotation.x = 0.7;
    teil(new THREE.BoxGeometry(0.018, 0.06, 0.012).translate(0, -0.03, 0), chromM, spitze);
    return gelenk;
  });
  // Kuscheltiere im Fach (je Platz eins; neu gebaut, wenn sich die Belegung ändert) und das am Greifer hängende
  let tiereStand = "";
  let haufen = [];
  const plueschGruppe = gruppe(g);
  const imGreifer = { g: null, art: 0 };
  const faellt = { g: null, art: 0 };
  const plueschWeg = (o) => {
    if (!o) return;
    o.removeFromParent();
    o.traverse((m) => {
      if (m.isMesh) {
        m.geometry.dispose();
        m.material.dispose();
      }
    });
  };
  // (eigene Helfer: was hier gebaut wird, räumt plueschWeg wieder weg — nicht die Liste des Automaten)
  const plH = {
    teil: (geo, mat, eltern, x = 0, y = 0, z = 0) => {
      const o = new THREE.Mesh(geo, mat);
      o.position.set(x, y, z);
      eltern.add(o);
      return o;
    },
    std: (farbe, o = {}) => new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.6, ...o }),
    gruppe: (eltern, x = 0, y = 0, z = 0) => {
      const o = new THREE.Group();
      o.position.set(x, y, z);
      eltern.add(o);
      return o;
    },
  };
  const neuesTier = (nr, eltern) => (PLUESCH[nr] ? bauePluesch(PLUESCH[nr], plH, eltern) : null);
  function setzeTiere(tiere) {
    const key = (tiere || []).join(",");
    if (key === tiereStand) return;
    tiereStand = key;
    for (const o of haufen) plueschWeg(o);
    haufen = (tiere || []).map((nr, i) => {
      const o = neuesTier(nr, plueschGruppe);
      if (!o) return null;
      const p = PLUESCH_ORTE[i];
      o.position.set(GX + p.x, FACH + 0.02, GZ + p.z);
      o.rotation.y = Math.sin(i * 2.7) * 0.6;
      o.rotation.z = Math.sin(i * 1.9) * 0.15;
      return o;
    });
  }
  let greiferStand = null;
  const kranIst = { x: GREIFER_KLAPPE.x, z: GREIFER_KLAPPE.z };
  let kranZiel = { x: GREIFER_KLAPPE.x, z: GREIFER_KLAPPE.z };
  let greiferVersatz = 0; // Serverzeit − eigene Uhr
  function setzeGreifer(st, serverJetzt = Date.now()) {
    if (!st) return;
    if (st.zug) {
      kranZiel = { x: st.x, z: st.z };
      return;
    }
    greiferVersatz = serverJetzt - Date.now();
    greiferStand = st;
    if (!st.faellt) kranZiel = { x: st.x, z: st.z };
    // ein gefangenes Tier nimmt der Server sofort aus dem Haufen — liegen lassen, bis der Greifer es packt
    const tiere = [...(st.tiere || [])];
    if (st.faellt?.fang && st.faellt.platz >= 0) tiere[st.faellt.platz] = st.faellt.tier;
    setzeTiere(tiere);
  }
  /** Der eigene Kran (wer spielt, steuert ohne Umweg über den Server). */
  function eigenerKran(x, z) {
    kranZiel = { x, z };
  }

  // ════════════════════════════ Kicker ════════════════════════════
  const KX = KICKER.x;
  const KZ = KICKER.z;
  const L = KICKER_TISCH.l;
  const BT = KICKER_TISCH.b;
  const FELD_Y = F + KICKER.hoch; // Spielfläche
  const holzM = std("#2d2340", { emissiveIntensity: 0.3 });
  const bandeM = std("#3d2f5a", { emissiveIntensity: 0.35 });
  // Körper des Tischs unter der Fläche, Beine
  kasten(L + 0.28, 0.32, BT + 0.28, holzM, KX, FELD_Y - 0.17, KZ);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kasten(0.1, KICKER.hoch - 0.33, 0.1, holzM, KX + sx * (L / 2 + 0.02), F + (KICKER.hoch - 0.33) / 2, KZ + sz * (BT / 2 + 0.02));
  // Spielfeld mit Linien (1 cm über dem Körper)
  const rasen = leinwand(512, 290, (x, b, h) => {
    x.fillStyle = "#1f7a3c";
    x.fillRect(0, 0, b, h);
    for (let i = 0; i < 8; i += 1) {
      x.fillStyle = i % 2 ? "#1f7a3c" : "#238643";
      x.fillRect((i * b) / 8, 0, b / 8, h);
    }
    x.strokeStyle = "#e9f4ea";
    x.lineWidth = 3;
    x.strokeRect(4, 4, b - 8, h - 8);
    x.beginPath();
    x.moveTo(b / 2, 4);
    x.lineTo(b / 2, h - 4);
    x.stroke();
    x.beginPath();
    x.arc(b / 2, h / 2, h * 0.16, 0, Math.PI * 2);
    x.stroke();
    for (const s of [0, 1]) x.strokeRect(s ? b - 4 - b * 0.08 : 4, h * 0.3, b * 0.08, h * 0.4);
  });
  const feld = teil(new THREE.PlaneGeometry(L, BT), basis("#ffffff", { map: rasen.t }), fest, KX, FELD_Y, KZ);
  feld.rotation.x = -Math.PI / 2;
  // Banden: längs (die Stangen gehen hindurch), an den Stirnseiten mit Torloch
  const BH = 0.16;
  for (const s of [-1, 1]) kasten(L + 0.28, BH, 0.12, bandeM, KX, FELD_Y + BH / 2, KZ + s * (BT / 2 + 0.06));
  const TOR = KICKER_TISCH.tor;
  for (const s of [-1, 1]) {
    const x = KX + s * (L / 2 + 0.07);
    const seitenB = (BT - TOR) / 2;
    for (const t of [-1, 1]) kasten(0.14, BH, seitenB - 0.004, bandeM, x, FELD_Y + BH / 2, KZ + t * (TOR / 2 + seitenB / 2 - 0.002));
    kasten(0.14, BH - 0.1, TOR, bandeM, x, FELD_Y + 0.1 + (BH - 0.1) / 2, KZ); // über dem Tor
    kasten(0.1, 0.09, TOR - 0.02, basis("#06060a"), x + s * 0.03, FELD_Y + 0.05, KZ); // dunkles Tor dahinter
  }
  // Zählperlen über den Stirnseiten (je Seite fünf; gezählte rücken zur Seite)
  const perlen = [0, 1].map((seite) => {
    const x = KX + (seite ? 1 : -1) * (L / 2 + 0.07);
    kasten(0.012, 0.012, BT * 0.62, chromM, x, FELD_Y + BH + 0.08, KZ);
    return [0, 1, 2, 3, 4].map((i) => teil(new THREE.SphereGeometry(0.03, 10, 8), basis(FARBE_SEITE[seite]), g, x, FELD_Y + BH + 0.08, KZ - BT * 0.28 + i * 0.07));
  });
  // Stangen mit Figuren und Griff (Seite 0 greift von −z, Seite 1 von +z)
  const STANGE_Y = FELD_Y + 0.12;
  const STANGE_L = 2.6; // so lang, dass der Griff auch ganz eingeschoben nicht in die Bande fährt
  const figM = FARBE_SEITE.map((f) => std(f, { emissiveIntensity: 0.5 }));
  const kopfM = std("#f1d6b8", { emissiveIntensity: 0.35 });
  const griffM = std("#1a1a22", { emissiveIntensity: 0.15 });
  const stangen = KICKER_STANGEN.map((st) => {
    const halter = gruppe(g, KX + st.x, STANGE_Y, KZ); // fährt quer (z)
    const dreh = gruppe(halter); // dreht beim Schuss um die Stange
    const seitenZ = st.seite ? 1 : -1;
    teil(new THREE.CylinderGeometry(0.014, 0.014, STANGE_L, 8).rotateX(Math.PI / 2), chromM, dreh);
    const griff = teil(new THREE.CylinderGeometry(0.034, 0.03, 0.2, 10).rotateX(Math.PI / 2), griffM, dreh, 0, 0, seitenZ * (STANGE_L / 2 + 0.06));
    griff.castShadow = false;
    // Figuren sitzen fest auf der Stange: ihre Teile hängen direkt an „dreh“ und werden je Material verschmolzen
    // (Leistung 26.11.2026: vorher drei Zeichenaufrufe je Figur, 22 Figuren — jetzt vier je Stange)
    for (const y of kickerFiguren(KICKER_STANGEN.indexOf(st), 0)) {
      teil(new THREE.BoxGeometry(0.05, 0.1, 0.04), figM[st.seite], dreh, 0, -0.035, y);
      teil(new THREE.SphereGeometry(0.026, 10, 8), kopfM, dreh, 0, 0.04, y);
      teil(new THREE.BoxGeometry(0.06, 0.045, KICKER_TISCH.fuss * 1.4), figM[st.seite], dreh, 0, -0.1, y); // Fuß (endet 1 cm über dem Rasen)
    }
    geos.push(...verschmelze(dreh));
    return { st, halter, dreh };
  });
  const ball = teil(new THREE.SphereGeometry(KICKER_TISCH.ball, 16, 12), std("#f4f1e8", { emissiveIntensity: 0.45 }), g, KX, FELD_Y + KICKER_TISCH.ball, KZ);
  // Ziel: der ganze Tisch bis in Augenhöhe (welche Seite, entscheidet, wo man steht — die Szene fragt das)
  const kickerZiele = [ziel(L + 0.4, 1.8, BT + 1.6, KX, F + 0.9, KZ, { kicker: true })];
  let kickerStand = null;
  let kickerAb = 0; // wann der Stand ankam (performance.now)
  let kickerEigen = null; // { seite, c } — die eigenen Stangen folgen der Maus sofort
  function setzeKicker(st) {
    if (!st) return;
    kickerStand = st;
    kickerAb = performance.now();
    perlen.forEach((reihe, s) => reihe.forEach((p, i) => (p.position.z = KZ - BT * 0.28 + i * 0.07 + (i < (st.t?.[s] || 0) ? BT * 0.2 : 0))));
  }
  function eigeneStangen(seite, c) {
    kickerEigen = seite === null ? null : { seite, c };
  }

  // ════════════════════════════ Flipper (Runde 39) ════════════════════════════
  // Drei Geräte an der rechten Wand; Spielfeld wie ../flipper.js (u quer, v längs): im Brett liegt (u, v) bei
  // (u, Höhe, 0,61 − v), das Brett ist 0,12 rad nach hinten geneigt. Die Kugel zeichnet, wer spielt, aus seinem eigenen
  // Spiel; bei den anderen kommt sie zehnmal je Sekunde vom Server (pk:flipper).
  const FH = 1.19; // Höhe der Spielfläche über dem Boden (Mitte)
  const feldTex = leinwand(256, 512, (x, b, hh) => {
    const pu = (u) => ((u + 0.32) / 0.64) * b;
    const pv = (v) => (1 - v / 1.22) * hh;
    const v = x.createLinearGradient(0, 0, 0, hh);
    v.addColorStop(0, "#1a1046");
    v.addColorStop(1, "#0a2a4a");
    x.fillStyle = v;
    x.fillRect(0, 0, b, hh);
    // Ringe um die Pilze, Pfeile zu den Bahnen, Lampen-Einsätze
    x.lineWidth = 3;
    for (const bu of F_BUMPER) {
      x.strokeStyle = "#ffd23f";
      x.beginPath();
      x.arc(pu(bu.u), pv(bu.v), (bu.r + 0.012) * (b / 0.64), 0, Math.PI * 2);
      x.stroke();
    }
    const pfeil = (u, v, farbe) => {
      x.fillStyle = farbe;
      x.beginPath();
      x.moveTo(pu(u), pv(v + 0.05));
      x.lineTo(pu(u - 0.022), pv(v));
      x.lineTo(pu(u + 0.022), pv(v));
      x.closePath();
      x.fill();
    };
    BAHNEN.forEach((u, i) => pfeil(u, 0.98, ["#19d3c5", "#ff3f9e", "#ffd23f"][i]));
    for (const [u, v, f] of [[-0.18, 0.5, "#ff3f9e"], [0.13, 0.5, "#19d3c5"], [-0.02, 0.42, "#ffd23f"]]) pfeil(u, v, f);
    // Schriftzug in der Mitte
    x.save();
    x.translate(pu(-0.02), pv(0.62));
    x.fillStyle = "rgba(255, 210, 63, 0.85)";
    x.font = "900 34px Rubik, Arial, sans-serif";
    x.textAlign = "center";
    x.fillText("KELLER", 0, 0);
    x.fillText("BALL", 0, 34);
    x.restore();
    // Abschussbahn
    x.fillStyle = "#0a0a14";
    x.fillRect(pu(0.255), 0, pu(0.305) - pu(0.255), hh);
  });
  const feldM = basis("#ffffff", { map: feldTex.t });
  const schieneM = std("#c9ccd6", { metalness: 0.7, roughness: 0.3, emissiveIntensity: 0.35 });
  const gehaeuseFM = std("#2d2a3c", { emissiveIntensity: 0.3 });
  const kugelFM = std("#e6e9f0", { metalness: 0.9, roughness: 0.15, emissiveIntensity: 0.4 });
  const klappeFM = std("#f4f1e8", { emissiveIntensity: 0.5 });
  const flipperBest = leinwand(512, 256, () => {});
  const flipperGeraete = FLIPPER.orte.map((o) => {
    const fl = gruppe(g, FLIPPER.mitteX, F, o.z);
    fl.rotation.y = -Math.PI / 2; // die Rückwand an der Saalwand, der Spieler steht im Raum
    const flFest = gruppe(fl);
    // Beine: vorn kürzer, weil die Wanne mit dem Spielfeld zum Spieler hin abfällt (Oberkanten stecken in der Wanne)
    for (const [dx, dz, h] of [[-0.3, -0.6, 0.97], [0.3, -0.6, 0.97], [-0.3, 0.6, 0.83], [0.3, 0.6, 0.83]]) kasten(0.07, h, 0.07, dunkelM, dx, h / 2, dz, flFest);
    kasten(0.72, 0.9, 0.12, gehaeuseFM, 0, 1.6, -0.74, flFest); // Aufsatz hinter dem Spielfeld
    // Knöpfe an den Seiten (dort liegen die Hände)
    for (const s of [-1, 1]) zyl(0.025, 0.025, 0.03, basis("#ff3f9e"), s * 0.372, 1.0, 0.5, flFest, 10).rotation.z = Math.PI / 2;
    // Brett: Spielfläche, Wände, Pfosten (fest), dazu was sich bewegt
    const brett = gruppe(fl, 0, FH, 0);
    brett.rotation.x = 0.12;
    const brettFest = gruppe(brett);
    // Wanne unter dem Spielfeld, Seitenleisten und Vorderkante darüber: alles kippt mit dem Brett (vorher lag das
    // Gehäuse waagerecht und schluckte das untere Drittel samt Klappen)
    kasten(0.72, 0.3, 1.38, gehaeuseFM, 0, -0.16, 0.02, brettFest);
    for (const s of [-1, 1]) kasten(0.04, 0.11, 1.38, gehaeuseFM, s * 0.35, 0.035, 0.02, brettFest);
    kasten(0.72, 0.11, 0.04, gehaeuseFM, 0, 0.035, 0.72, brettFest);
    const flaeche = teil(new THREE.PlaneGeometry(0.64, 1.22), feldM, brettFest, 0, 0, 0);
    flaeche.rotation.x = -Math.PI / 2;
    // Glas darüber (nur angedeutet, sonst spiegelte nichts)
    const scheibe = teil(new THREE.PlaneGeometry(0.66, 1.24), basis("#bfe8ff", { transparent: true, opacity: 0.06, depthWrite: false }), brett, 0, 0.07, 0);
    scheibe.rotation.x = -Math.PI / 2;
    for (const [u0, v0, u1, v1] of WAENDE) {
      const lang = Math.hypot(u1 - u0, v1 - v0);
      const w = kasten(lang + 0.006, 0.028, 0.008, schieneM, (u0 + u1) / 2, 0.014, 0.61 - (v0 + v1) / 2, brettFest);
      w.rotation.y = Math.atan2(v1 - v0, u1 - u0);
    }
    for (const p of PFOSTEN) zyl(p.r, p.r, 0.03, schieneM, p.u, 0.015, 0.61 - p.v, brettFest, 8);
    // Einweg-Klappe oben an der Abschussbahn: ein dünnes Blech (immer gezeichnet)
    kasten(0.004, 0.022, EINWEG[3] - EINWEG[1], schieneM, EINWEG[0], 0.011, 0.61 - (EINWEG[1] + EINWEG[3]) / 2, brettFest);
    // Pilze (leuchten auf, wenn getroffen)
    const pilze = F_BUMPER.map((bu, i) => {
      const m = basis(["#ff3f9e", "#19d3c5", "#ffd23f"][i]);
      zyl(bu.r * 0.8, bu.r, 0.024, dunkelM, bu.u, 0.012, 0.61 - bu.v, brettFest, 16);
      const kappe = zyl(bu.r, bu.r * 0.85, 0.014, m, bu.u, 0.031, 0.61 - bu.v, brett, 16);
      return { m, kappe, farbe: new THREE.Color(m.color) };
    });
    // Schleudern: ein Gummi vor einem dunklen Dreieck
    const schleudern = SCHLEUDER.map((sl) => {
      const m = basis("#f4f1e8");
      const lang = Math.hypot(sl.u1 - sl.u0, sl.v1 - sl.v0);
      const gummi = kasten(lang, 0.02, 0.01, m, (sl.u0 + sl.u1) / 2, 0.012, 0.61 - (sl.v0 + sl.v1) / 2, brett);
      gummi.rotation.y = Math.atan2(sl.v1 - sl.v0, sl.u1 - sl.u0);
      return m;
    });
    // Fallziele (fahren hinunter, wenn getroffen) und Lampen der Rollbahnen
    const ziele = F_ZIELE.map((z) => kasten(0.01, 0.03, z.v1 - z.v0 - 0.004, basis("#ff9a1f"), z.u + 0.006, 0.015, 0.61 - (z.v0 + z.v1) / 2, brett));
    const lampen = BAHNEN.map((u) => {
      const m = basis("#3a3a46");
      const l = teil(new THREE.CircleGeometry(0.012, 12), m, brett, u, 0.002, 0.61 - 1.11);
      l.rotation.x = -Math.PI / 2;
      return m;
    });
    // Klappen: Drehpunkt, ein Stück in Richtung Spitze (links nach +x, rechts nach −x)
    const klappen = [0, 1].map((seite) => {
      const p = seite ? KLAPPE.rechts : KLAPPE.links;
      const dreh = gruppe(brett, p.u, 0.012, 0.61 - p.v);
      const k = kasten(KLAPPE.lang, 0.018, 0.016, klappeFM, (seite ? -1 : 1) * KLAPPE.lang * 0.5, 0, 0, dreh);
      k.scale.z = 1.2;
      zyl(0.011, 0.011, 0.02, std("#ff3f9e", { emissiveIntensity: 0.5 }), 0, 0, 0, dreh, 10);
      return dreh;
    });
    const kugel = teil(new THREE.SphereGeometry(KUGEL_R, 14, 10), kugelFM, brett, ABSCHUSS.u, KUGEL_R, 0.61 - ABSCHUSS.v);
    const abzug = zyl(0.008, 0.008, 0.12, schieneM, ABSCHUSS.u, 0.012, 0.61 + 0.06, brett, 8);
    abzug.rotation.x = Math.PI / 2;
    // Punktanzeige im Aufsatz (eigene Leinwand je Gerät)
    const anzeige = leinwand(256, 160, () => {});
    teil(new THREE.PlaneGeometry(0.62, 0.39), basis("#ffffff", { map: anzeige.t }), fl, 0, 1.8, -0.675);
    const titel = leinwand(256, 96, (x, b, hh) => {
      const v = x.createLinearGradient(0, 0, b, 0);
      v.addColorStop(0, "#ff3f9e");
      v.addColorStop(1, "#8b5cff");
      x.fillStyle = v;
      x.fillRect(0, 0, b, hh);
      x.fillStyle = "#ffd23f";
      x.font = "900 54px Rubik, Arial, sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText("KELLER BALL", b / 2, hh / 2 + 3, b - 16);
    });
    teil(new THREE.PlaneGeometry(0.62, 0.2), basis("#ffffff", { map: titel.t }), flFest, 0, 1.49, -0.675);
    geos.push(...verschmelze(brettFest, (o) => !o.material.transparent));
    geos.push(...verschmelze(flFest, (o) => !o.material.transparent));
    return { fl, brett, pilze, schleudern, ziele, lampen, klappen, kugel, abzug, anzeige, w: [KLAPPE.ruhe, KLAPPE.ruhe], fremd: null, angezeigt: "" };
  });
  const flipperZiele = flipperGeraete.map((d, nr) => ziel(1.3, 2.0, 0.9, FLIPPER.mitteX, F + 1.0, FLIPPER.orte[nr].z, { flipperNr: nr }));
  // Bestenliste an der Rückwand unter dem Schriftzug (bis 27.11.2026 über den Geräten — dort ist seitdem die
  // Fensterfront zum Saal, die Tafel hing mitten in ihr)
  kasten(2.6, 1.15, 0.06, std("#0d0c18", { emissiveIntensity: 0.1 }), -23.2, F + 1.8, SPASS.z0 + 0.06);
  teil(new THREE.PlaneGeometry(2.45, 1.05), basis("#ffffff", { map: flipperBest.t }), g, -23.2, F + 1.8, SPASS.z0 + 0.095);
  function maleFlipperBest(liste) {
    const x = flipperBest.c.getContext("2d");
    x.fillStyle = "#0d0c18";
    x.fillRect(0, 0, 512, 256);
    x.fillStyle = "#ffd23f";
    x.font = "900 36px Rubik, Arial, sans-serif";
    x.textAlign = "center";
    x.fillText("FLIPPER — HIGHSCORES", 256, 42, 490);
    x.font = "700 27px Rubik, Arial, sans-serif";
    const l = (liste || []).slice(0, 5);
    if (!l.length) {
      x.fillStyle = "#9aa0b4";
      x.fillText("Noch niemand. Leertaste: Kugel abschießen", 256, 140, 480);
    }
    l.forEach((e, i) => {
      x.fillStyle = i === 0 ? "#ffd23f" : "#e9e4d8";
      x.textAlign = "left";
      x.fillText(`${i + 1}. ${String(e.name).slice(0, 16)}`, 26, 86 + i * 36, 300);
      x.textAlign = "right";
      x.fillText(Number(e.punkte).toLocaleString("de-DE"), 486, 86 + i * 36);
    });
    flipperBest.t.needsUpdate = true;
  }
  maleFlipperBest([]);
  function maleAnzeige(d, punkte, kugelNr, ende, name) {
    const key = `${punkte}|${kugelNr}|${ende}|${name}`;
    if (key === d.angezeigt) return;
    d.angezeigt = key;
    const x = d.anzeige.c.getContext("2d");
    x.fillStyle = "#120a1e";
    x.fillRect(0, 0, 256, 160);
    x.textAlign = "center";
    x.fillStyle = "#ff9a1f";
    x.font = "900 56px 'Courier New', monospace";
    x.fillText(punkte === null ? "— — —" : Number(punkte).toLocaleString("de-DE"), 128, 76, 240);
    x.font = "700 24px Rubik, Arial, sans-serif";
    x.fillStyle = "#e9e4d8";
    x.fillText(punkte === null ? "Frei — E zum Spielen" : ende ? "Spiel vorbei" : `Kugel ${kugelNr} von 3${name ? " · " + name : ""}`, 128, 126, 240);
    d.anzeige.t.needsUpdate = true;
  }
  flipperGeraete.forEach((d) => maleAnzeige(d, null, 0, false, ""));
  /**
   * Stand eines Geräts zeigen. eigen: das eigene laufende Spiel (../flipper.js) — oder fremd: { b, f, p, k } vom Server
   * (null: niemand spielt). name: wer spielt.
   */
  function flipperZeige(nr, { eigen = null, fremd, name = "" } = {}) {
    const d = flipperGeraete[nr];
    if (!d) return;
    if (fremd !== undefined) d.fremd = fremd;
    d.eigen = eigen;
    d.name = name;
  }
  function flipperUpdate(dt, zeit) {
    flipperGeraete.forEach((d) => {
      const s = d.eigen;
      const f = d.fremd;
      let kugelPos = null;
      if (s) {
        kugelPos = s.kugel;
        d.w = [s.klappe[0].w, s.klappe[1].w];
        d.abzug.position.z = 0.61 + 0.06 + s.kraft * 0.03;
        d.pilze.forEach((p, i) => p.m.color.copy(p.farbe).multiplyScalar(s.zeit - s.blitz.bumper[i] < 0.12 ? 2.2 : 1));
        d.schleudern.forEach((m, i) => m.color.set(s.zeit - s.blitz.schleuder[i] < 0.1 ? "#ffd23f" : "#f4f1e8"));
        d.ziele.forEach((z, i) => (z.visible = s.ziele[i]));
        d.lampen.forEach((m, i) => m.color.set(s.bahnen[i] ? ["#19d3c5", "#ff3f9e", "#ffd23f"][i] : "#3a3a46"));
        maleAnzeige(d, s.punkte, s.nr, s.ende, "");
      } else if (f) {
        if (f.b) kugelPos = { u: f.b[0], v: f.b[1] };
        // Klappen der anderen: nur „oben“ oder „unten“ kommt an — weich hinüber
        [0, 1].forEach((i) => {
          const zielW = f.f?.[i] ? KLAPPE.oben : KLAPPE.ruhe;
          d.w[i] += (zielW - d.w[i]) * Math.min(1, dt * 30);
        });
        maleAnzeige(d, f.p ?? 0, f.k || 1, false, d.name || "");
      } else {
        d.w = [KLAPPE.ruhe, KLAPPE.ruhe];
        maleAnzeige(d, null, 0, false, "");
      }
      d.kugel.visible = !!kugelPos;
      if (kugelPos) d.kugel.position.set(kugelPos.u, KUGEL_R, 0.61 - kugelPos.v);
      d.klappen[0].rotation.y = d.w[0];
      d.klappen[1].rotation.y = -d.w[1];
      if (!s) d.pilze.forEach((p) => p.m.color.copy(p.farbe).multiplyScalar(0.8 + 0.25 * Math.max(0, Math.sin(zeit * 3 + p.farbe.r * 5))));
    });
  }

  // Hindernisse (für das Laufen): Greifautomat, Kicker (mit den Griffen)
  const rechtecke = [
    { x0: GX - B / 2 - 0.05, x1: GX + B / 2 + 0.05, z0: GZ - T / 2 - 0.05, z1: GZ + T / 2 + 0.3 },
    { x0: KX - L / 2 - 0.25, x1: KX + L / 2 + 0.25, z0: KZ - BT / 2 - 0.55, z1: KZ + BT / 2 + 0.55 },
    { x0: FLIPPER.mitteX - 0.8, x1: SPASS.x1, z0: FLIPPER.orte[0].z - 0.75, z1: FLIPPER.orte[2].z + 0.75 }, // Flipper
  ];

  geos.push(...verschmelze(fest, (o) => !o.material.transparent && o.material.visible !== false));

  const vorn = new THREE.Vector3();
  const zielQ = new THREE.Quaternion();
  const ACHSE = new THREE.Vector3(1, 0, 0);
  /** Jedes Bild. zeit: Uhr der Szene (s); jetzt: Serverzeit (ms). */
  function update(dt, zeit, jetzt) {
    // Darts: fliegende Pfeile (Bogen, Spitze voraus); angekommen stecken sie
    fliegt.forEach((f, nr) => {
      if (!f.ab) return;
      const u = (zeit - f.ab) / FLUG_S;
      if (u >= 1) {
        f.ab = 0;
        f.d.visible = false;
        setzeDarts(dartsStand);
        const d = steckt[nr][f.n - 1];
        if (d) {
          d.position.copy(f.nach);
          d.rotation.set(0, 0, 0.18 + f.kipp);
          d.visible = true;
        }
        return;
      }
      f.d.position.lerpVectors(f.von, f.nach, u);
      f.d.position.y += Math.sin(u * Math.PI) * 0.22;
      // Richtung: Ableitung der Bahn — der Pfeil zeigt mit der Spitze voraus (sein −x)
      vorn.subVectors(f.nach, f.von).multiplyScalar(1 / FLUG_S);
      vorn.y += (Math.cos(u * Math.PI) * Math.PI * 0.22) / FLUG_S;
      zielQ.setFromUnitVectors(ACHSE, vorn.normalize().negate());
      f.d.quaternion.copy(zielQ);
    });
    // Greifautomat: Lauflichter; der Kran fährt zum Ziel oder spielt seinen Ablauf ab
    const takt = Math.floor(zeit * 6);
    lampen.forEach((l, i) => (l.visible = (i + takt) % 3 !== 0));
    const st = greiferStand;
    let lage = null;
    if (st?.faellt) {
      lage = greiferLage(st.faellt, jetzt + greiferVersatz - st.faellt.ab);
      kranIst.x = lage.x;
      kranIst.z = lage.z;
    } else {
      const dx = kranZiel.x - kranIst.x;
      const dz = kranZiel.z - kranIst.z;
      const d = Math.hypot(dx, dz);
      const s = Math.min(d, GREIF_TEMPO * dt);
      if (d > 1e-6) {
        kranIst.x += (dx / d) * s;
        kranIst.z += (dz / d) * s;
      }
    }
    const y = lage ? lage.y : GREIF_HOCH.oben;
    bruecke.position.z = GZ + kranIst.z;
    wagen.position.x = kranIst.x;
    kralle.position.set(GX + kranIst.x, FACH + y, GZ + kranIst.z);
    seil.scale.y = Math.max(0.02, KRAN_Y - 0.065 - (FACH + y));
    const zu = lage ? lage.zu : 0;
    finger.forEach((f) => (f.rotation.x = -0.55 + zu * 0.5));
    // gefangenes Tier: hängt am Greifer; herausgerutscht oder losgelassen: fällt
    const fang = st?.faellt && (st.faellt.fang || st.faellt.rutscht) ? st.faellt : null;
    const artJetzt = fang ? fang.tier : 0;
    if (lage?.tier !== null && lage?.tier !== undefined && artJetzt) {
      if (imGreifer.art !== artJetzt || !imGreifer.g) {
        plueschWeg(imGreifer.g);
        imGreifer.g = neuesTier(artJetzt, g);
        imGreifer.art = artJetzt;
      }
      imGreifer.g.visible = true;
      imGreifer.g.position.set(GX + kranIst.x, FACH + lage.tier - 0.12, GZ + kranIst.z);
      // das Tier im Haufen ist solange weg (es hängt ja am Greifer)
      if (haufen[st.faellt.platz]) haufen[st.faellt.platz].visible = false;
    } else if (imGreifer.g) imGreifer.g.visible = false;
    if (lage?.fallend && artJetzt) {
      if (faellt.art !== artJetzt || !faellt.g) {
        plueschWeg(faellt.g);
        faellt.g = neuesTier(artJetzt, g);
        faellt.art = artJetzt;
      }
      faellt.g.visible = lage.fallend.y > (lage.fallend.klappe ? -0.3 : GREIF_HOCH.tief - 0.1);
      faellt.g.position.set(GX + lage.fallend.x, FACH + lage.fallend.y - 0.12, GZ + lage.fallend.z);
      // zurück im Haufen: das alte Tier erscheint wieder, sobald das fallende unten ist
      if (!lage.fallend.klappe && lage.fallend.y <= GREIF_HOCH.tief - 0.07 && haufen[st.faellt.platz]) {
        haufen[st.faellt.platz].visible = true;
        faellt.g.visible = false;
      }
    } else if (faellt.g) faellt.g.visible = false;
    if (!st?.faellt) for (const o of haufen) if (o) o.visible = true;
    // die Ausgabeklappe schwingt auf, kurz nachdem das Tier in den Schacht gefallen ist
    const klappeMs = st?.faellt?.fang ? jetzt + greiferVersatz - st.faellt.ab - GREIF_ABLAUF.auf : -1;
    klappeAus.rotation.x = klappeMs > 250 && klappeMs < 1400 ? -0.6 : 0;
    // Knüppel neigt sich in Fahrtrichtung, der Knopf glimmt
    knueppel.rotation.set((kranZiel.z - kranIst.z) * 3, 0, -(kranZiel.x - kranIst.x) * 3);
    knopf.material.color.set(st && st.id !== null && !st.faellt && Math.floor(zeit * 3) % 2 ? "#fff3a0" : "#ffd23f");

    flipperUpdate(dt, zeit);
    // Kicker: Stangen fahren und schießen, der Ball rollt zwischen zwei Ständen weiter
    const k = kickerStand;
    if (k) {
      const alt = Math.min(0.06, (performance.now() - kickerAb) / 1000);
      stangen.forEach(({ st: stange, halter, dreh }, i) => {
        const c = kickerEigen && kickerEigen.seite === stange.seite ? kickerEigen.c : k.c[stange.seite];
        halter.position.z = KZ + kickerFiguren(i, c)[0] - kickerFiguren(i, 0)[0];
        const seit = (k.k[stange.seite] || 9999) + alt * 1000;
        const p = seit < KICKER_SCHUSS_MS ? seit / KICKER_SCHUSS_MS : 1;
        const schwung = p < 1 ? Math.sin(p * Math.PI) * 1.25 : 0;
        dreh.rotation.z = (stange.seite ? -1 : 1) * schwung;
      });
      const [bx, by, vx, vy] = k.b;
      const imSpiel = k.ph === "spiel";
      ball.position.set(KX + bx + (imSpiel ? vx * alt : 0), FELD_Y + KICKER_TISCH.ball + (Math.abs(bx) > L / 2 ? -0.08 : 0), KZ + by + (imSpiel ? vy * alt : 0));
      ball.rotation.z -= (vx * dt) / KICKER_TISCH.ball;
      ball.rotation.x += (vy * dt) / KICKER_TISCH.ball;
    }
    return lage;
  }

  function dispose() {
    g.removeFromParent();
    for (const o of [...geos, ...mats, ...texs]) o.dispose();
    for (const o of haufen) plueschWeg(o);
    plueschWeg(imGreifer.g);
    plueschWeg(faellt.g);
  }

  return {
    gruppe: g,
    ziele: { darts: dartsZiele, greifer: greiferZiel, kicker: kickerZiele, flipper: flipperZiele },
    flipperZeige,
    maleFlipperBest,
    hindernisse: { rechtecke, kreise: [] },
    setzeDarts,
    maleDartsBest,
    wurf,
    zeigeZiel,
    aufScheibe,
    setzeGreifer,
    greiferStand: () => greiferStand,
    eigenerKran,
    kranIst: () => ({ ...kranIst }),
    setzeKicker,
    eigeneStangen,
    kickerStand: () => kickerStand,
    update,
    dispose,
  };
}
