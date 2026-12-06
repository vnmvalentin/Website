// scene/aussen3d.js — draußen: Fassade mit Eingangstür, Gehweg mit Absperrband, Laterne und Dönerbude, dazu der
// Raucherhof an der linken Wand. Reine Darstellung; Maße und begehbare Flächen stehen in ../aussen.js.
//
// Neue Lichter gibt es nicht (die Zahl der Lichter bestimmt den Shader, siehe docs/ARBEITSWEISE-SPIELE.md): Was man
// im Dunkeln erkennen soll, leuchtet leicht selbst. Himmel und Stadt kommen aus scene/dach.js (dieselben wie bei
// „Dach auf“) — der Saal schaltet sie ein, sobald man draußen steht oder eine Tür offen ist.
import * as THREE from "three";
import { DOENER, HOF, NOTAUSGANG, POOL, SPASS, SPASS_FENSTER, STRASSE, TIER_SITZE, TUER_EINGANG, TUER_HOF } from "../aussen.js";
import { HUEPFBURG } from "../huepfburg.js";
import { baueSpassPlakate } from "./spassPlakate.js";
import { baueFassadenPlakate } from "./fassadenPlakate.js";
import { EMPORE, VIP_RAEUME, vipTuerZ } from "../ebenen.js";
import { KLO } from "../klo.js";
import { TUER_ANBAU } from "../anbau.js";
import { TOR } from "../achterbahn.js";
import { verschmelze } from "./verschmelzen.js";
import { baueStrasse } from "./strasse3d.js";
import { baueHuepfburg } from "./huepfburg3d.js";
import { huepfWaende } from "../huepfburg.js";
import { baueBaellebad } from "./baellebad3d.js";

const WAND = { x: 20, z: 14 }; // Außenmaß des Saals (die Höhe kommt vom Saal: hoehe)
const DICK = 0.27; // so dick ist die Außenschale
const SPALT = 0.03; // Abstand zur Innenwand — genau aufeinanderliegende Flächen flimmern

export function schrift(text, farbe, breite, hoch = 160) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = hoch;
  const x = c.getContext("2d");
  x.font = `900 ${Math.round(hoch * 0.66)}px Rubik, "Arial Black", sans-serif`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = "#ffffff";
  x.fillText(text, 384, hoch * 0.54, 740);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, color: farbe, toneMapped: false, depthWrite: false });
  return { mesh: new THREE.Mesh(new THREE.PlaneGeometry(breite, (breite * hoch) / 768), mat), mat, tex: t };
}

function ziegelTextur() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#3b2a25";
  x.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r += 1) {
    for (let s = -1; s < 5; s += 1) {
      const hell = 34 + ((r * 7 + s * 13) % 5) * 5;
      x.fillStyle = `rgb(${hell + 44}, ${hell + 8}, ${hell})`;
      x.fillRect(s * 64 + (r % 2 ? 32 : 0) + 2, r * 32 + 2, 60, 28);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Lichtfleck auf dem Boden unter einer Lampe: in der Mitte hell, zum Rand hin weg. */
export function fleckTextur() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const x = c.getContext("2d");
  const v = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  v.addColorStop(0, "rgba(255,255,255,1)");
  v.addColorStop(0.5, "rgba(255,255,255,0.35)");
  v.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = v;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/**
 * Döner für die Hand: Brottasche in Papier, oben schauen Fleisch und Salat heraus. Der Ursprung liegt in der Hand
 * (wie beim Glas in barDinge.js) — einfach an die Hand hängen.
 */
export function baueDoenerHand() {
  const group = new THREE.Group();
  const stueck = (geo, farbe, y, mehr = {}) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.8, emissive: farbe, emissiveIntensity: 0.18, ...mehr }));
    m.position.y = y;
    group.add(m);
    return m;
  };
  stueck(new THREE.CylinderGeometry(0.115, 0.06, 0.26, 12), "#d6aa6c", 0.15); // Brot
  stueck(new THREE.CylinderGeometry(0.09, 0.064, 0.15, 12), "#f1ece0", 0.07); // Papier
  stueck(new THREE.SphereGeometry(0.1, 12, 8), "#7a4423", 0.29).scale.set(1, 0.42, 1); // Fleisch
  stueck(new THREE.SphereGeometry(0.06, 10, 6), "#4f9a3a", 0.32).position.x = 0.05; // Salat
  stueck(new THREE.SphereGeometry(0.045, 10, 6), "#c8372d", 0.325).position.x = -0.05; // Tomate
  group.rotation.x = 0.35;
  return group;
}

/** @param {{ root: THREE.Group, low: boolean }} o → { gruppe, ziele, hindernisse, offen, update, dispose } */
export function baueAussen({ root, low, hoehe = 7.5 }) {
  const g = new THREE.Group();
  root.add(g);
  const weg = [];
  const geteilt = new Map(); // Materialien, die sich mehrere Teile teilen (Schlüssel: Art, Farbe, Angaben)
  const std = (farbe, mehr = {}) => {
    // gleiche Farbe und gleiche Angaben → dasselbe Material (sonst bleibt jedes Teil beim Verschmelzen für sich:
    // ein Zeichenaufruf je Aufruf dieser Funktion). Nicht geteilt wird, was durchscheint oder eine Textur trägt —
    // solche Materialien werden später einzeln verändert (Deckkraft, Bild).
    const key = mehr.transparent || Object.values(mehr).some((x) => x && typeof x === "object") ? null : `std|${farbe}|${JSON.stringify(mehr)}`;
    if (key && geteilt.has(key)) return geteilt.get(key);
    const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.85, ...mehr });
    weg.push(m);
    if (key) geteilt.set(key, m);
    return m;
  };
  // leuchtet leicht in der eigenen Farbe: damit man es nachts ohne eigenes Licht erkennt
  const matt = (farbe, hell = 0.35, mehr = {}) => std(farbe, { emissive: farbe, emissiveIntensity: hell, ...mehr });
  const basis = (farbe, mehr = {}) => {
    // gleiche Farbe und gleiche Angaben → dasselbe Material (sonst bleibt jedes Teil beim Verschmelzen für sich:
    // ein Zeichenaufruf je Aufruf dieser Funktion). Nicht geteilt wird, was durchscheint oder eine Textur trägt —
    // solche Materialien werden später einzeln verändert (Deckkraft, Bild).
    const key = mehr.transparent || Object.values(mehr).some((x) => x && typeof x === "object") ? null : `basis|${farbe}|${JSON.stringify(mehr)}`;
    if (key && geteilt.has(key)) return geteilt.get(key);
    const m = new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false, ...mehr });
    weg.push(m);
    if (key) geteilt.set(key, m);
    return m;
  };
  const teil = (geo, m, x, y, z, eltern = g) => {
    weg.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = false;
    o.receiveShadow = false;
    eltern.add(o);
    return o;
  };
  const kasten = (w, h, d, m, x, y, z, eltern) => teil(new THREE.BoxGeometry(w, h, d), m, x, y, z, eltern);
  const zyl = (r0, r1, h, m, x, y, z, seg = 14, eltern) => teil(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, eltern);
  const rechtecke = [];
  const kreise = [];

  // ── Außenschale: Vorderwand und linke Wand von außen, je mit Türöffnung ──
  const putz = matt("#3b3946", 0.42);
  const H = hoehe + 0.2;
  const zF = WAND.z + SPALT + DICK / 2; // Mitte der Schale vorn
  const xL = -WAND.x - SPALT - DICK / 2; // Mitte der Schale links
  const T = TUER_EINGANG;
  kasten(WAND.x + DICK + T.x0, H, DICK, putz, (-WAND.x - DICK + T.x0) / 2, H / 2, zF);
  kasten(WAND.x + DICK - T.x1, H, DICK, putz, (WAND.x + DICK + T.x1) / 2, H / 2, zF);
  kasten(T.x1 - T.x0, H - T.hoch, DICK, putz, (T.x0 + T.x1) / 2, T.hoch + (H - T.hoch) / 2, zF);
  const TH = TUER_HOF;
  // (bis zur Hoftür: seit 27.11.2026 mit drei Löchern in der Höhe der Empore — die Türen zu den VIP-Räumen im Anbau)
  const vTB = VIP_RAEUME.tuerB / 2;
  const vY0 = EMPORE.hoch;
  const vY1 = EMPORE.hoch + VIP_RAEUME.tuerH;
  // (seit 27.11.2026 dazu die Fensterfront zum Spaßraum: alle Löcher in einer Rechnung — senkrechte Streifen an allen
  // Lochkanten, je Streifen die Stücke zwischen den Löchern, wie bei den Wänden des Saals in scene/saal.js)
  const SF = SPASS_FENSTER;
  const loecherL = [
    ...VIP_RAEUME.raeume.map(vipTuerZ).map((zc) => ({ z0: zc - vTB, z1: zc + vTB, y0: vY0, y1: vY1 })),
    { z0: TH.z0, z1: TH.z1, y0: 0, y1: TH.hoch },
    { z0: SF.z0, z1: SF.z1, y0: SF.y0, y1: SF.y1 },
  ];
  const kantenL = [...new Set([-WAND.z, WAND.z, ...loecherL.flatMap((l) => [l.z0, l.z1])])].sort((p, q) => p - q);
  for (let i = 0; i < kantenL.length - 1; i += 1) {
    const [za, zb] = [kantenL[i], kantenL[i + 1]];
    const zu = loecherL.filter((l) => l.z0 <= za && l.z1 >= zb).map((l) => [l.y0, l.y1]).sort((p, q) => p[0] - q[0]);
    let y = 0;
    for (const [ya, yb] of [...zu, [H, H]]) {
      if (ya > y) kasten(DICK, ya - y, zb - za, putz, xL, (y + ya) / 2, (za + zb) / 2);
      y = Math.max(y, yb);
    }
  }
  // Rückwand und rechte Wand von außen (seit 27.11.2026: aus dem Zug der Achterbahn sieht man das Haus von allen
  // Seiten — ohne Schale sah man von hinten durch die Wand in den Saal). Hinten bleibt das Tor frei (Platten und Kasten:
  // scene/achterbahn3d.js), rechts das WC samt Dach (scene/saal.js, 3,0 m hoch, Dachplatte bis 3,12 m).
  const zB = -WAND.z - SPALT - DICK / 2;
  const torRand = TOR.x + 0.35;
  kasten(WAND.x + DICK - torRand, H, DICK, putz, -(WAND.x + DICK + torRand) / 2, H / 2, zB);
  // rechts seit Runde 81 in drei Stücken: links und rechts vom Notausgang und der Sturz darüber (Rahmen, Tür, Lampe:
  // scene/notausgang3d.js — der Rahmen steckt 1 cm in den Kanten des Lochs)
  {
    const N = NOTAUSGANG;
    kasten(N.x0 - torRand, H, DICK, putz, (torRand + N.x0) / 2, H / 2, zB);
    kasten(WAND.x + DICK - N.x1, H, DICK, putz, (N.x1 + WAND.x + DICK) / 2, H / 2, zB);
    kasten(N.x1 - N.x0, H - N.hoch, DICK, putz, (N.x0 + N.x1) / 2, N.hoch + (H - N.hoch) / 2, zB);
  }
  const xR = WAND.x + SPALT + DICK / 2;
  // (beginnt an der Innenseite der hinteren Schale: die Ecke deckt die hintere ab — beide bis in die Ecke flimmerten)
  // (seit Runde 59 mit dem Loch für die Tür in den Anbau hinten rechts — Billardzimmer und Eisbar, scene/anbau3d.js:
  // drei Stücke, links und rechts der Tür und der Sturz darüber)
  const TA = TUER_ANBAU;
  kasten(DICK, H, TA.z0 + WAND.z + SPALT, putz, xR, H / 2, (TA.z0 - WAND.z - SPALT) / 2);
  kasten(DICK, H, KLO.z0 - 0.12 - TA.z1, putz, xR, H / 2, (KLO.z0 - 0.12 + TA.z1) / 2);
  kasten(DICK, H - TA.hoch, TA.z1 - TA.z0, putz, xR, TA.hoch + (H - TA.hoch) / 2, (TA.z0 + TA.z1) / 2);
  kasten(DICK, H - 3.14, WAND.z + SPALT - (KLO.z0 - 0.12), putz, xR, 3.14 + (H - 3.14) / 2, (KLO.z0 - 0.12 + WAND.z + SPALT) / 2);
  // Sockel in dunklerem Ton und ein Streifen unter dem Dach
  const sockel = matt("#15141a", 0.25);
  kasten(WAND.x * 2 + DICK * 2, 0.5, 0.04, sockel, 0, 0.25, zF + DICK / 2 + 0.02).visible = true;

  // ── Türen: fahren auf, solange jemand in ihrer Nähe steht ──
  const tuerM = std("#2a2a33", { metalness: 0.5, roughness: 0.45, emissive: "#2a2a33", emissiveIntensity: 0.3 });
  const glasM = basis("#19d3c5", { transparent: true, opacity: 0.55 });
  const fluegel = [-1, 1].map((v) => {
    const b = (T.x1 - T.x0) / 2;
    const f = kasten(b, T.hoch, 0.08, tuerM, v * (b / 2), T.hoch / 2, WAND.z + SPALT + 0.1);
    kasten(0.06, T.hoch * 0.7, 0.1, glasM, -v * (b / 2 - 0.12), 0.2, 0, f); // Leuchtstreifen an der Stoßkante
    return { f, v, b };
  });
  const hofBlatt = kasten(0.08, TH.hoch, TH.z1 - TH.z0, tuerM, -WAND.x - SPALT - 0.1, TH.hoch / 2, (TH.z0 + TH.z1) / 2);
  kasten(0.1, 0.5, 0.5, basis("#f2e21b", { transparent: true, opacity: 0.7 }), 0, 0.5, 0, hofBlatt);
  const offen = [0, 0];

  // ── Schilder ──
  const schilder = [];
  const neon = schrift("PARTYKELLER", "#ff3f9e", 8.2);
  neon.mesh.position.set(0, 4.75, zF + DICK / 2 + 0.09); // vor der Tafel dahinter (deren Vorderseite liegt bei +0,04)
  g.add(neon.mesh);
  kasten(8.6, 1.9, 0.06, sockel, 0, 4.75, zF + DICK / 2 + 0.01);
  const hofSchild = schrift("HOF", "#f2e21b", 1.7);
  hofSchild.mesh.position.set(-WAND.x + 0.06, TH.hoch + 0.45, (TH.z0 + TH.z1) / 2);
  hofSchild.mesh.rotation.y = Math.PI / 2;
  g.add(hofSchild.mesh);
  schilder.push(neon, hofSchild);
  // ── Plakate an der Fassade (Runde 56, Nutzer: „Die Außenwand beim Spawn ist ziemlich nackig“): links zwischen dem
  // Zaun am Ende des Gehwegs und dem Kaugummiautomaten fünf nebeneinander, rechts über dem Fahrradständer dieselben
  // fünf in anderer Reihenfolge — wie in Reihe geklebte Plakate (scene/fassadenPlakate.js). Jedes auf einer eigenen
  // Tafel 5 mm vor dem Putz, das Bild 1 cm vor der Tafel: keine Fläche liegt auf einer anderen.
  const fassPlakate = baueFassadenPlakate(weg);
  const PB = 1.3; // Breite eines Plakats (Seitenverhältnis wie gezeichnet: 512 × 714)
  const PH = (PB * 714) / 512;
  const zPutz = zF + DICK / 2; // Vorderseite der Fassade
  const tafelM = matt("#0c0a16", 0.2);
  const klebe = (x, y, nr) => {
    kasten(PB + 0.1, PH + 0.1, 0.04, tafelM, x, y, zPutz + 0.025);
    teil(new THREE.PlaneGeometry(PB, PH), fassPlakate[nr].mat, x, y, zPutz + 0.056);
  };
  for (let i = 0; i < fassPlakate.length; i += 1) klebe(-18.15 + i * 1.7, 1.9, i);
  [2, 4, 0, 3, 1].forEach((nr, i) => klebe(10.95 + i * 1.7, 2.35, nr));

  // ── Gehweg: Platten, Bordstein, Gitter an beiden Enden ──
  const S = STRASSE;
  const pflaster = matt("#2c2c33", 0.22, { roughness: 0.95 });
  kasten(S.x1 - S.x0 + 0.6, 0.1, S.z1 - WAND.z, pflaster, 0, -0.05, (S.z1 + WAND.z) / 2);
  kasten(S.x1 - S.x0 + 0.6, 0.16, 0.3, matt("#4a4a52", 0.25), 0, -0.04, S.z1 + 0.15);
  const gitterM = matt("#8a8f9c", 0.3, { metalness: 0.6, roughness: 0.4 });
  // (seit Runde 60 nur noch links: am rechten Ende geht es durch das Tor zur Festwiese, scene/festwiese3d.js)
  // (die Stangen beginnen 2 cm vor dem Sockel der Fassade — bis Runde 71 stießen sie genau an ihn: zwei Flächen in
  // derselben Ebene)
  for (const x of [S.x0 - 0.1]) {
    kasten(0.06, 0.06, S.z1 - WAND.z - 0.46, gitterM, x, 1.25, (S.z1 + WAND.z) / 2 + 0.13);
    kasten(0.06, 0.06, S.z1 - WAND.z - 0.46, gitterM, x, 0.25, (S.z1 + WAND.z) / 2 + 0.13);
    for (let i = 0; i < 9; i += 1) kasten(0.04, 1.0, 0.04, gitterM, x, 0.75, WAND.z + 0.6 + i * 0.5);
  }
  // Absperrband links der Tür: Pfosten aus Messing, dazwischen ein rotes Seil, das leicht durchhängt
  const messing = std("#c9982f", { metalness: 0.7, roughness: 0.35, emissive: "#6b4d12", emissiveIntensity: 0.5 });
  const seilM = matt("#b3202e", 0.45);
  const pfosten = [[-1.75, 15.05], [-1.75, 16.45], [-4.4, 16.45], [-7.0, 16.45]];
  for (const [x, z] of pfosten) {
    zyl(0.045, 0.045, 1.25, messing, x, 0.625, z, 10);
    zyl(0.2, 0.22, 0.05, messing, x, 0.025, z, 16);
    zyl(0.07, 0.07, 0.07, messing, x, 1.28, z, 10);
    kreise.push({ x, z, r: 0.14 });
  }
  for (let i = 0; i < pfosten.length - 1; i += 1) {
    const [ax, az] = pfosten[i];
    const [bx, bz] = pfosten[i + 1];
    const bahn = new THREE.QuadraticBezierCurve3(new THREE.Vector3(ax, 1.18, az), new THREE.Vector3((ax + bx) / 2, 0.86, (az + bz) / 2), new THREE.Vector3(bx, 1.18, bz));
    teil(new THREE.TubeGeometry(bahn, 12, 0.028, 6), seilM, 0, 0, 0);
    rechtecke.push({ x0: Math.min(ax, bx) - 0.05, x1: Math.max(ax, bx) + 0.05, z0: Math.min(az, bz) - 0.05, z1: Math.max(az, bz) + 0.05 });
  }
  // Laterne am Bordstein: Mast, Ausleger, warme Leuchte und ihr Lichtfleck auf dem Pflaster
  const mastM = matt("#3a3c46", 0.3, { metalness: 0.5 });
  const fleckTex = fleckTextur();
  weg.push(fleckTex);
  // der Schein der Leuchtschrift auf der Fassade (sie war sonst nachts eine schwarze Fläche)
  teil(new THREE.PlaneGeometry(13, 6.4), basis("#ff3f9e", { map: fleckTex, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 4.3, zF + DICK / 2 + 0.012);
  const fleck = (x, z, r, farbe, staerke) => {
    const m = basis(farbe, { map: fleckTex, transparent: true, opacity: staerke, blending: THREE.AdditiveBlending, depthWrite: false });
    const o = teil(new THREE.CircleGeometry(r, 28), m, x, 0.012, z);
    o.rotation.x = -Math.PI / 2;
    return o;
  };
  const LX = -7.6;
  zyl(0.07, 0.1, 5.2, mastM, LX, 2.6, S.z1 - 0.25, 10);
  kasten(0.08, 0.08, 1.5, mastM, LX, 5.15, S.z1 - 0.95);
  kasten(0.5, 0.1, 0.34, basis("#ffd28a"), LX, 5.07, S.z1 - 1.6);
  fleck(LX, S.z1 - 1.7, 4.2, "#ffc477", 0.2);
  kreise.push({ x: LX, z: S.z1 - 0.25, r: 0.16 });
  // Fußmatte vor der Tür und Lichtschein aus dem Eingang
  kasten(2.4, 0.02, 1.0, std("#3a2f24", { roughness: 1 }), 0, 0.012, WAND.z + 0.95);

  // ── Dönerbude ──
  // Keine Fläche liegt genau auf einer anderen (das flimmert, Nutzer 25.11.2026): Theke und Rückwand sitzen zwischen
  // den Seitenwänden und ein paar Zentimeter zurück, das rote Band steht als dünne Platte vor der Theke, das Dach
  // liegt mit Luft über den Wänden und ragt rundum hinaus, und die Markise ist EINE schräge Fläche mit gemalten
  // Streifen, die frei unter der Dachkante hängt (vorher acht gekippte Kästen, die ineinander und im Dach steckten).
  const B = DOENER.bude;
  const bude = new THREE.Group();
  bude.position.set(B.x, 0, B.z);
  g.add(bude);
  const weissM = matt("#d9d4c8", 0.3);
  const rotM = matt("#c22a2a", 0.4);
  const hb = B.breit / 2;
  const ht = B.tief / 2;
  const THEKE = 1.45; // Höhe der Theke — die Blobs sind gut zwei Meter groß
  const DACH = 3.6; // lichte Höhe: der Dönermann trägt eine Kochmütze
  const WD = 0.1; // Wandstärke
  const innen = B.breit - WD * 2; // lichte Breite zwischen den Seitenwänden
  for (const v of [-1, 1]) kasten(WD, DACH, B.tief, weissM, v * (hb - WD / 2), DACH / 2, 0, bude);
  kasten(innen, DACH, WD, weissM, 0, DACH / 2, ht - WD / 2 - 0.02, bude); // Rückwand, 2 cm eingerückt
  const vornZ = -ht + 0.04; // Vorderseite der Theke: 4 cm hinter den Stirnseiten der Seitenwände
  kasten(innen, THEKE, 0.5, weissM, 0, THEKE / 2, vornZ + 0.25, bude);
  kasten(innen - 0.06, 0.24, 0.02, rotM, 0, THEKE - 0.42, vornZ - 0.012, bude); // rotes Band als Platte davor
  kasten(innen - 0.04, 0.06, 0.7, std("#b9bcc6", { metalness: 0.7, roughness: 0.3, emissive: "#5a5d66", emissiveIntensity: 0.4 }), 0, THEKE + 0.04, vornZ + 0.22, bude);
  kasten(B.breit + 0.6, 0.14, B.tief + 0.6, rotM, 0, DACH + 0.08, 0, bude); // Dach: 1 cm Luft über den Wänden
  // Markise
  const streifen = document.createElement("canvas");
  streifen.width = 256;
  streifen.height = 16;
  const sc = streifen.getContext("2d");
  for (let i = 0; i < 8; i += 1) {
    sc.fillStyle = i % 2 ? "#e9e4d8" : "#c22a2a";
    sc.fillRect(i * 32, 0, 32, 16);
  }
  const streifenTex = new THREE.CanvasTexture(streifen);
  streifenTex.colorSpace = THREE.SRGBColorSpace;
  weg.push(streifenTex);
  const markiseGeo = new THREE.PlaneGeometry(B.breit + 0.6, 1.0);
  markiseGeo.rotateX(-Math.PI / 2);
  const markise = teil(markiseGeo, std("#ffffff", { map: streifenTex, emissive: "#ffffff", emissiveMap: streifenTex, emissiveIntensity: 0.35, side: THREE.DoubleSide }), 0, DACH - 0.26, -ht - 0.3 - 0.45, bude);
  markise.rotation.x = -0.45; // vorn tiefer; die hintere Kante endet 4 cm unter dem Dach
  // innen: warmes Licht vor der Rückwand, der Drehspieß vor dem glühenden Grill, ein paar Dosen auf der Theke
  const hintenZ = ht - WD - 0.02; // Innenseite der Rückwand
  kasten(innen - 0.3, DACH - THEKE - 0.5, 0.02, basis("#ffcf8f", { transparent: true, opacity: 0.5 }), 0, THEKE + (DACH - THEKE) / 2, hintenZ - 0.04, bude);
  kasten(0.5, 1.0, 0.04, basis("#ff5a1f"), hb - 0.75, THEKE + 0.75, hintenZ - 0.1, bude);
  const spiess = zyl(0.17, 0.25, 0.85, matt("#7a4423", 0.5), hb - 0.75, THEKE + 0.75, hintenZ - 0.42, 14, bude);
  zyl(0.02, 0.02, 1.3, mastM, hb - 0.75, THEKE + 0.75, hintenZ - 0.42, 6, bude);
  for (let i = 0; i < 4; i += 1) zyl(0.05, 0.05, 0.16, i % 2 ? rotM : matt("#2f6bff", 0.4), -hb + 0.5 + i * 0.16, THEKE + 0.155, vornZ + 0.2, 10, bude);
  // Schild auf dem Dach
  kasten(2.9, 0.75, 0.08, rotM, 0, DACH + 0.16 + 0.385, -ht - 0.12, bude);
  const doenerSchild = schrift("DÖNER", "#ffd23f", 2.6);
  doenerSchild.mesh.position.set(0, DACH + 0.16 + 0.385, -ht - 0.12 - 0.07);
  doenerSchild.mesh.rotation.y = Math.PI;
  bude.add(doenerSchild.mesh);
  schilder.push(doenerSchild);
  fleck(B.x, B.z - ht - 1.1, 3.0, "#ffbf70", 0.22);
  rechtecke.push({ x0: B.x - hb - 0.1, x1: B.x + hb + 0.1, z0: B.z - ht - 0.2, z1: B.z + ht + 0.2, umgehen: true });
  // ein Stehtisch vor der Bude, nah an ihr (der zweite stand mitten auf dem Gehweg bei x 13,8 — Nutzer 3.12.2026: „den
  // einen Tisch vor dem Dönerladen entfernen, der im Weg ist zur Festwiese“)
  for (const [tx, tz] of [[B.x - 3.0, B.z - 0.6]]) {
    zyl(0.42, 0.42, 0.05, matt("#3a2416", 0.4), tx, 1.5, tz, 20);
    zyl(0.05, 0.05, 1.45, messing, tx, 0.75, tz, 8);
    zyl(0.3, 0.34, 0.04, messing, tx, 0.02, tz, 16);
    kreise.push({ x: tx, z: tz, r: 0.34 });
  }
  // unsichtbares Ziel: die Öffnung über der Theke
  const zielMat = new THREE.MeshBasicMaterial({ visible: false });
  weg.push(zielMat);
  const doenerZiel = kasten(B.breit, 2.4, 0.8, zielMat, B.x, THEKE + 0.9, B.z - ht + 0.1);

  // ── Laden vor dem Club (seit 29.11.2026, Nutzer: „einen Shop von den Kronkorken- und Echtgeld-Sachen für den
  // Partykeller direkt als Shop vor dem Gebäude“): ein kleiner Laden an der Fassade rechts der Tür — zwei
  // Schaufenster, in der Mitte die Theke (E öffnet den Laden: ui/LadenHaus.jsx), darüber ein Schild mit Kronkorken.
  // Keine Fläche liegt auf einer anderen: Seitenwände 6 cm vor der Fassade, Rückwand 3 cm davor, Glas 3 cm hinter der
  // Stirnseite der Wände, das Schild 2 cm vor seiner Tafel. ──
  const LADEN_H = { x0: 4.7, x1: 9.7, tief: 2.2, hoch: 3.1 };
  const zFa = zF + DICK / 2; // Vorderseite der Fassade
  const lz0 = zFa + 0.06; // Laden beginnt hier (Luft zur Fassade)
  const lz1 = zFa + LADEN_H.tief; // Vorderkante
  const lx = (LADEN_H.x0 + LADEN_H.x1) / 2;
  const lb = LADEN_H.x1 - LADEN_H.x0;
  const ladenWand = matt("#1c1a24", 0.3, { roughness: 0.6 });
  const ladenDunkel = matt("#0f0e14", 0.2);
  const tuerkis = basis("#19d3c5");
  const pinkB = basis("#ff3f9e");
  // Boden, Seitenwände, Rückwand (innen, vor der Fassade), Dach mit Überstand und Lichtkante darunter
  kasten(lb - 0.24, 0.02, LADEN_H.tief - 0.09, matt("#2a2633", 0.3), lx, 0.012, (lz0 + lz1) / 2 + 0.005); // (hinten 1 cm vor der Rückseite der Rückwand)
  for (const x of [LADEN_H.x0 + 0.06, LADEN_H.x1 - 0.06]) kasten(0.12, LADEN_H.hoch, LADEN_H.tief - 0.06, ladenWand, x, LADEN_H.hoch / 2, (lz0 + lz1) / 2);
  const rueckLaden = lz0 + 0.03;
  kasten(lb - 0.24, LADEN_H.hoch - 0.02, 0.04, matt("#2b1e3a", 0.55), lx, LADEN_H.hoch / 2, rueckLaden);
  kasten(lb + 0.5, 0.16, LADEN_H.tief + 0.4, ladenDunkel, lx, LADEN_H.hoch + 0.09, (lz0 + lz1) / 2 + 0.15);
  kasten(lb + 0.4, 0.035, 0.035, tuerkis, lx, LADEN_H.hoch - 0.02, lz1 + 0.33);
  // Tafel mit Schrift und einem gemalten Kronkorken links daneben
  kasten(lb - 0.1, 0.7, 0.08, ladenDunkel, lx, LADEN_H.hoch - 0.42, lz1 - 0.02);
  const ladenSchild = schrift("LADEN", "#19d3c5", 2.3);
  ladenSchild.mesh.position.set(lx + 0.45, LADEN_H.hoch - 0.42, lz1 + 0.04);
  g.add(ladenSchild.mesh);
  schilder.push(ladenSchild);
  const kkC = document.createElement("canvas");
  kkC.width = kkC.height = 128;
  {
    const x = kkC.getContext("2d");
    // Kronkorken von oben: gezackter Rand (21 Zacken), goldene Fläche, eingeprägter Ring
    x.translate(64, 64);
    x.beginPath();
    for (let i = 0; i <= 42; i += 1) {
      const w = (i / 42) * Math.PI * 2;
      const r = i % 2 ? 54 : 61;
      x.lineTo(Math.cos(w) * r, Math.sin(w) * r);
    }
    x.fillStyle = "#e9b93a";
    x.fill();
    x.beginPath();
    x.arc(0, 0, 42, 0, Math.PI * 2);
    x.fillStyle = "#c9982f";
    x.fill();
    x.strokeStyle = "#ffd978";
    x.lineWidth = 5;
    x.stroke();
    x.fillStyle = "#7a5a12";
    x.font = '900 46px Rubik, "Arial Black", sans-serif';
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText("KK", 0, 3);
  }
  const kkTex = new THREE.CanvasTexture(kkC);
  kkTex.colorSpace = THREE.SRGBColorSpace;
  weg.push(kkTex);
  teil(new THREE.CircleGeometry(0.27, 32), basis("#ffffff", { map: kkTex, transparent: true }), lx - 1.45, LADEN_H.hoch - 0.42, lz1 + 0.04);
  // zwei Schaufenster: Sockel, dahinter ein leuchtender Grund, Glas; in der Mitte die Theke
  const THEKE_B = 1.7;
  const fensterB = (lb - 0.24 - THEKE_B) / 2;
  const ladenGlas = basis("#9ff3ee", { transparent: true, opacity: 0.14, depthWrite: false });
  for (const s of [-1, 1]) {
    const fx = lx + s * (THEKE_B / 2 + fensterB / 2);
    kasten(fensterB, 0.55, 0.5, ladenWand, fx, 0.275, lz1 - 0.3);
    kasten(fensterB - 0.02, 1.85, 0.02, ladenGlas, fx, 0.55 + 0.925, lz1 - 0.08);
    kasten(fensterB - 0.06, 0.03, 0.03, s < 0 ? pinkB : tuerkis, fx, 0.56, lz1 - 0.11);
    // Ausstellung: links Sneaker auf einem Sockel und ein Zylinder, rechts Engelsflügel über einem Stapel Kronkorken
    if (s < 0) {
      zyl(0.32, 0.32, 0.3, matt("#2b2633", 0.3), fx, 0.7, lz1 - 0.65, 20);
      for (const v of [-1, 1]) {
        const schuh = teil(new THREE.CapsuleGeometry(0.08, 0.2, 4, 10), matt("#f2f2f6", 0.45), fx + v * 0.13, 0.93, lz1 - 0.65);
        schuh.rotation.x = Math.PI / 2;
        kasten(0.17, 0.035, 0.36, pinkB, fx + v * 0.13, 0.86, lz1 - 0.65);
      }
      zyl(0.16, 0.16, 0.34, matt("#141218", 0.25), fx, 1.85, lz1 - 0.75, 18);
      zyl(0.27, 0.27, 0.03, matt("#141218", 0.25), fx, 1.67, lz1 - 0.75, 22);
      zyl(0.165, 0.165, 0.06, pinkB, fx, 1.72, lz1 - 0.75, 18);
    } else {
      for (let i = 0; i < 4; i += 1) zyl(0.13, 0.13, 0.04, matt("#e9b93a", 0.5, { metalness: 0.6, roughness: 0.35 }), fx - 0.25 + (i % 2) * 0.05, 0.6 + 0.045 * i, lz1 - 0.6, 18);
      for (const v of [-1, 1]) {
        const fl = teil(new THREE.SphereGeometry(0.42, 14, 10), matt("#f4f1ea", 0.5), fx + 0.1 + v * 0.3, 1.6, lz1 - 0.75);
        fl.scale.set(0.55, 1, 0.12);
        fl.rotation.z = v * -0.45;
      }
    }
  }
  // die Theke mit einem Regal dahinter (gefaltete Sachen in den Farben des Kellers)
  kasten(THEKE_B, 1.1, 0.5, ladenWand, lx, 0.55, lz1 - 0.35);
  kasten(THEKE_B + 0.06, 0.05, 0.6, matt("#3a2c4e", 0.5), lx, 1.125, lz1 - 0.35);
  kasten(THEKE_B - 0.1, 0.04, 0.03, tuerkis, lx, 0.96, lz1 - 0.09);
  const FALT = ["#ff3f9e", "#19d3c5", "#ffd23f", "#8fd1ff", "#b8ff5a", "#ffffff"];
  for (const [j, y] of [1.35, 1.9].entries()) {
    kasten(THEKE_B, 0.04, 0.4, ladenDunkel, lx, y - 0.02, rueckLaden + 0.24);
    for (let i = 0; i < 5; i += 1) kasten(0.26, 0.12 + (i % 2) * 0.05, 0.3, matt(FALT[(i + j * 2) % FALT.length], 0.45), lx - 0.66 + i * 0.33, y + 0.06 + (i % 2) * 0.025, rueckLaden + 0.24);
  }
  fleck(lx, lz1 + 1.0, 2.6, "#19d3c5", 0.18);
  rechtecke.push({ x0: LADEN_H.x0 - 0.1, x1: LADEN_H.x1 + 0.1, z0: WAND.z, z1: lz1 + 0.15, umgehen: true });
  // unsichtbares Ziel: die Theke samt Raum darüber
  const ladenZiel = kasten(THEKE_B, 2.3, 0.7, zielMat, lx, 1.15, lz1 - 0.2);

  // ── Was sonst auf der Straße steht: Fahrbahn mit Taxi, Haltestelle, Litfaßsäule, Räder … (scene/strasse3d.js) ──
  const strasse = baueStrasse({ S, g, kasten, zyl, teil, basis, matt, std, messing, mastM, fleck, schrift, rechtecke, kreise, schilder, weg });

  // ── Raucherhof mit Pool ──
  // Der Hof ist seit Runde 24 13 × 10 m: vorn an der Tür die Raucherecke, dahinter das Becken. Das Wasser ist eine
  // durchscheinende Fläche knapp über dem gekachelten Beckenboden; wer hineinsteigt, sinkt in der Szene bis zur Brust
  // ein — der Teil unter dem Boden ist verdeckt. (Ein echtes tiefes Becken ginge nicht: der Stadtboden aus dach.js
  // liegt als eine große Fläche 12 cm unter dem Saalboden.)
  const Ho = HOF;
  const P = POOL;
  // Runde 46: der Hof reicht seitdem bis vor an die Fahrbahn (z 20,4). Die Raucherecke bleibt, wo sie war — an der Hoftür,
  // bis zur alten Vordermauer (RZ1); vorn rechts trennt eine neue Mauer den Hof vom Gehweg.
  const RZ1 = 13.4;
  const GEHWEG_X0 = -(S.x1 - S.x0 + 0.6) / 2; // linke Kante der Gehwegplatten (liegen mittig um x 0)
  const HM = { x0: -20.62, x1: -20.32 }; // Hofmauer zum Gehweg (2 cm neben der Schale des Saals)
  const hofBoden = matt("#27272c", 0.2, { roughness: 0.95 });
  const platte = (x0, x1, z0, z1) => kasten(x1 - x0, 0.1, z1 - z0, hofBoden, (x0 + x1) / 2, -0.05, (z0 + z1) / 2);
  platte(Ho.x0, P.x0, Ho.z0, Ho.z1);
  platte(P.x1, Ho.x1, Ho.z0, WAND.z);
  platte(P.x1, GEHWEG_X0, WAND.z, Ho.z1); // (Runde 46: daneben liegt der Gehweg schon — Platten übereinander flimmern)
  platte(P.x0, P.x1, Ho.z0, P.z0);
  platte(P.x0, P.x1, P.z1, Ho.z1);
  const zTex = ziegelTextur();
  weg.push(zTex);
  const mauer = (w, d, x, z, h = 3.5, unten = 0) => {
    const t = zTex.clone();
    t.needsUpdate = true;
    t.repeat.set(Math.max(w, d) / 2.2, (1.6 * h) / 3.5);
    weg.push(t);
    return kasten(w, h, d, std("#ffffff", { map: t, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.3, roughness: 0.95 }), x, unten + h / 2, z);
  };
  const MD = 0.3;
  mauer(MD, Ho.z1 - Ho.z0 + MD * 2, Ho.x0 - MD / 2, (Ho.z0 + Ho.z1) / 2);
  // hintere Mauer (seit Runde 37): links Gartenmauer, rechts davon die Front des Spaßraums (höher, bis zu seinem Dach)
  // mit der Tür hinein — die Halle selbst baut scene/spassraum3d.js
  const SP = SPASS;
  const hofRechts = Ho.x1 - DICK - SPALT; // (bis an die Außenschale des Saals)
  const SP_H = SP.decke + 0.45; // Mauer bis über das Dach der Halle (Brüstung)
  const zM = Ho.z0 - MD / 2;
  mauer(SP.x0 - 0.25 - Ho.x0, MD, (Ho.x0 + SP.x0 - 0.25) / 2, zM);
  mauer(SP.tuer.x0 - (SP.x0 - 0.25), MD, (SP.x0 - 0.25 + SP.tuer.x0) / 2, zM, SP_H);
  mauer(SP.tuer.x1 - SP.tuer.x0, MD, (SP.tuer.x0 + SP.tuer.x1) / 2, zM, SP_H - 2.6, 2.6);
  // Fenster in den Spaßraum (Runde 39, Nutzer: „Plakate … damit man die Leute heiß macht, oder ein großes breites
  // Fenster“): rechts neben der Tür, gut 6 m breit — vom Hof sieht man von oben in die Halle. Links neben der Tür hängen
  // Plakate (unten). Zwischen Tür und Fenster bleibt Platz für das Türblatt, das beim Öffnen nach rechts gleitet.
  const FE = { x0: SP.tuer.x1 + 2.0, x1: hofRechts - 0.9, y0: 0.8, y1: 2.85 };
  mauer(FE.x0 - SP.tuer.x1, MD, (SP.tuer.x1 + FE.x0) / 2, zM, SP_H);
  mauer(FE.x1 - FE.x0, MD, (FE.x0 + FE.x1) / 2, zM, FE.y0); // Brüstung
  mauer(FE.x1 - FE.x0, MD, (FE.x0 + FE.x1) / 2, zM, SP_H - FE.y1, FE.y1); // Sturz
  mauer(hofRechts - FE.x1, MD, (FE.x1 + hofRechts) / 2, zM, SP_H);
  // Scheibe in der Mitte der Mauer; Rahmen vor beiden Seiten (nie in der Laibung), Fensterbank auf dem Hof
  teil(new THREE.PlaneGeometry(FE.x1 - FE.x0, FE.y1 - FE.y0), basis("#bfe8ff", { transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }), (FE.x0 + FE.x1) / 2, (FE.y0 + FE.y1) / 2, zM);
  const fensterRahmen = matt("#19d3c5", 0.6);
  for (const [zr, d] of [[Ho.z0 + 0.03, 1], [Ho.z0 - MD - 0.03, -1]]) {
    kasten(FE.x1 - FE.x0 + 0.2, 0.08, 0.05, fensterRahmen, (FE.x0 + FE.x1) / 2, FE.y1 + 0.04, zr);
    kasten(FE.x1 - FE.x0 + 0.2, 0.08, 0.05, fensterRahmen, (FE.x0 + FE.x1) / 2, FE.y0 - 0.04, zr);
    for (const x of [FE.x0 - 0.05, FE.x1 + 0.05]) kasten(0.1, FE.y1 - FE.y0, 0.05, fensterRahmen, x, (FE.y0 + FE.y1) / 2, zr);
    // zwei Sprossen teilen die Scheibe in drei Felder
    for (let i = 1; i < 3; i += 1) kasten(0.05, FE.y1 - FE.y0, 0.03, fensterRahmen, FE.x0 + ((FE.x1 - FE.x0) * i) / 3, (FE.y0 + FE.y1) / 2, zr + d * 0.012);
  }
  kasten(FE.x1 - FE.x0 + 0.3, 0.05, 0.22, matt("#2a2730", 0.3), (FE.x0 + FE.x1) / 2, FE.y0 - 0.105, Ho.z0 + 0.11); // Fensterbank
  // Schiebetür: für alle mit VIP-Pass (oder Pass vom Betreiber) gleitet sie nach rechts zur Seite, sonst bleibt sie zu
  const spassTuerTex = (() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 360;
    const x = c.getContext("2d");
    const v = x.createLinearGradient(0, 0, 0, 360);
    v.addColorStop(0, "#1d1430");
    v.addColorStop(1, "#0c0a16");
    x.fillStyle = v;
    x.fillRect(0, 0, 256, 360);
    x.strokeStyle = "#f2c24a";
    x.lineWidth = 6;
    x.strokeRect(14, 14, 228, 332);
    x.fillStyle = "#f2c24a";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.font = "900 96px Rubik, 'Arial Black', Arial, sans-serif";
    x.fillText("VIP", 128, 150);
    x.font = "700 24px Rubik, Arial, sans-serif";
    x.fillStyle = "#e9e4d8";
    x.fillText("Nur mit VIP-Pass", 128, 222, 220);
    x.fillText("Menü (M) → VIP", 128, 256, 220);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    weg.push(t);
    return t;
  })();
  const SPT = { b: SP.tuer.x1 - SP.tuer.x0 + 0.06, h: 2.6, z: Ho.z0 + 0.12 };
  const spassBlatt = kasten(SPT.b, SPT.h, 0.05, matt("#1a1426", 0.35), (SP.tuer.x0 + SP.tuer.x1) / 2, SPT.h / 2, SPT.z);
  const blattBild = teil(new THREE.PlaneGeometry(SPT.b - 0.12, SPT.h - 0.3), basis("#ffffff", { map: spassTuerTex }), 0, 0.05, 0.035, spassBlatt);
  blattBild.renderOrder = 1;
  kasten(0.05, 0.4, 0.05, matt("#f2c24a", 0.6, { metalness: 0.6 }), SPT.b / 2 - 0.15, 0, 0.05, spassBlatt); // Griff
  let spassOffen = 0;
  // Plakate links neben der Tür: was es drinnen gibt (Bilder aus dem Spiel: public/media/partykeller/spassraum/)
  const plakate = baueSpassPlakate(weg);
  plakate.forEach((pl, i) => {
    const x = SP.tuer.x0 - 1.45 - i * 2.0;
    kasten(1.72, 2.36, 0.04, matt("#0c0a16", 0.2), x, 1.72, Ho.z0 + 0.025);
    const p = teil(new THREE.PlaneGeometry(1.62, 2.26), pl.mat, x, 1.72, Ho.z0 + 0.056);
    p.renderOrder = 1;
  });
  // Leuchtschrift über der Tür
  const spassSchild = schrift("SPASSRAUM", "#ff3f9e", 3.2);
  spassSchild.mesh.position.set((SP.tuer.x0 + SP.tuer.x1) / 2, 3.15, Ho.z0 + 0.03);
  g.add(spassSchild.mesh);
  schilder.push(spassSchild);
  kasten(SP.tuer.x1 - SP.tuer.x0 + 0.16, 0.08, 0.06, basis("#19d3c5"), (SP.tuer.x0 + SP.tuer.x1) / 2, 2.64, Ho.z0 + 0.04);
  for (const x of [SP.tuer.x0 - 0.04, SP.tuer.x1 + 0.04]) kasten(0.08, 2.64, 0.06, basis("#19d3c5"), x, 1.32, Ho.z0 + 0.04);
  mauer(HM.x1 - Ho.x0, MD, (Ho.x0 + HM.x1) / 2, Ho.z1 + MD / 2);
  mauer(HM.x1 - HM.x0, Ho.z1 - WAND.z, (HM.x0 + HM.x1) / 2, (WAND.z + Ho.z1) / 2);
  // Raucherecke an der Tür: Mülltonnen an der vorderen Mauer, Aschenbecher und zwei Getränkekisten an der hinteren
  const tonneM = [matt("#2d4a35", 0.3), matt("#3a3c46", 0.3)];
  [Ho.x1 - 1.5, Ho.x1 - 2.4].forEach((x, i) => {
    kasten(0.75, 1.3, 0.75, tonneM[i], x, 0.65, Ho.z0 + 0.6);
    kasten(0.82, 0.08, 0.82, matt("#17181c", 0.3), x, 1.34, Ho.z0 + 0.6).rotation.z = i ? 0.12 : 0;
  });
  rechtecke.push({ x0: Ho.x1 - 2.85, x1: Ho.x1 - 1.05, z0: Ho.z0, z1: Ho.z0 + 1.05 });
  zyl(0.2, 0.2, 0.06, matt("#b9bcc6", 0.35, { metalness: 0.6 }), -22.4, 1.2, 11.6, 16);
  zyl(0.045, 0.045, 1.2, mastM, -22.4, 0.6, 11.6, 8);
  zyl(0.24, 0.26, 0.04, mastM, -22.4, 0.02, 11.6, 16);
  kreise.push({ x: -22.4, z: 11.6, r: 0.24 });
  const ascherZiel = kasten(1.0, 2.7, 1.0, zielMat, -22.4, 1.35, 11.6); // bis über Kopfhöhe: in der Ich-Sicht schaut man geradeaus darüber hinweg
  [["#c8372d", Ho.x1 - 1.3], ["#2f6fd6", Ho.x1 - 2.2]].forEach(([farbe, x]) => kasten(0.75, 0.55, 0.6, matt(farbe, 0.35), x, 0.275, Ho.z1 - 0.5));
  rechtecke.push({ x0: Ho.x1 - 2.65, x1: Ho.x1 - 0.85, z0: Ho.z1 - 0.9, z1: Ho.z1 });
  // Lichterkette über die Raucherecke: ein Draht, daran warme Birnen (eine Form, ein Zeichenaufruf)
  const draht = new THREE.QuadraticBezierCurve3(new THREE.Vector3(Ho.x1 - 0.4, 3.35, Ho.z0 + 0.3), new THREE.Vector3(Ho.x1 - 3, 2.75, (Ho.z0 + RZ1) / 2), new THREE.Vector3(Ho.x1 - 5.6, 3.35, RZ1 - 0.3));
  // (das Ende hing an der alten Vordermauer — seit Runde 46 an einem Mast)
  zyl(0.05, 0.07, 3.45, mastM, Ho.x1 - 5.6, 1.725, RZ1 - 0.3, 10);
  kreise.push({ x: Ho.x1 - 5.6, z: RZ1 - 0.3, r: 0.12 });
  teil(new THREE.TubeGeometry(draht, 24, 0.012, 5), basis("#101014"), 0, 0, 0);
  const BIRNEN = low ? 9 : 15;
  const birnenGeo = new THREE.SphereGeometry(0.045, 8, 6);
  weg.push(birnenGeo);
  const birnen = new THREE.InstancedMesh(birnenGeo, basis("#ffffff"), BIRNEN);
  const m4 = new THREE.Matrix4();
  const farbe = new THREE.Color();
  const birnenFarben = ["#ffd28a", "#ffb870", "#ffe9b0"];
  for (let i = 0; i < BIRNEN; i += 1) {
    const p = draht.getPoint((i + 0.5) / BIRNEN);
    birnen.setMatrixAt(i, m4.makeTranslation(p.x, p.y - 0.08, p.z));
    birnen.setColorAt(i, farbe.set(birnenFarben[i % birnenFarben.length]));
  }
  birnen.frustumCulled = false;
  g.add(birnen);
  fleck(Ho.x1 - 2.8, (Ho.z0 + RZ1) / 2, 4.2, "#ffc98a", 0.2);

  // ── vorderer Hof (Runde 46): die Hüpfburg, eine Lichterkette an der Vordermauer, Licht auf dem Boden ──
  const huepfburg = baueHuepfburg({ g, F: 0 });
  rechtecke.push(...huepfWaende());
  // Bällebad vorn rechts (Runde 69; eigene Gruppe, kein Hindernis: über den Kissenrand steigt man hinein)
  const baellebad = baueBaellebad({ g, low });
  for (const [xa, xb] of [[HM.x0 - 0.4, -34.2], [-34.2, Ho.x0 + 0.4]]) {
    const kette = new THREE.QuadraticBezierCurve3(new THREE.Vector3(xa, 3.3, Ho.z1 - 0.12), new THREE.Vector3((xa + xb) / 2, 2.65, Ho.z1 - 0.5), new THREE.Vector3(xb, 3.3, Ho.z1 - 0.12));
    teil(new THREE.TubeGeometry(kette, 32, 0.012, 5), basis("#101014"), 0, 0, 0);
    const n = low ? 10 : 18;
    const kb = new THREE.InstancedMesh(birnenGeo, basis("#ffffff"), n);
    for (let i = 0; i < n; i += 1) {
      const p = kette.getPoint((i + 0.5) / n);
      kb.setMatrixAt(i, m4.makeTranslation(p.x, p.y - 0.08, p.z));
      kb.setColorAt(i, farbe.set(birnenFarben[(i + 1) % birnenFarben.length]));
    }
    kb.frustumCulled = false;
    g.add(kb);
  }
  fleck(-27.5, Ho.z1 - 2.6, 4.6, "#ffc98a", 0.16);
  fleck((HUEPFBURG.x0 + HUEPFBURG.x1) / 2, (HUEPFBURG.z0 + HUEPFBURG.z1) / 2, 5.2, "#ff9ad0", 0.14);

  // ── Pool ──
  const pb = P.x1 - P.x0;
  const pt = P.z1 - P.z0;
  const pmx = (P.x0 + P.x1) / 2;
  const pmz = (P.z0 + P.z1) / 2;
  // Beckenboden: helle Kacheln, die selbst leuchten (wie ein Becken mit Unterwasserlicht)
  const kachel = document.createElement("canvas");
  kachel.width = 128;
  kachel.height = 128;
  const kc = kachel.getContext("2d");
  kc.fillStyle = "#2f9fc4";
  kc.fillRect(0, 0, 128, 128);
  kc.strokeStyle = "#8fe0f2";
  kc.lineWidth = 3;
  for (let i = 0; i <= 4; i += 1) {
    kc.beginPath();
    kc.moveTo(i * 32, 0);
    kc.lineTo(i * 32, 128);
    kc.moveTo(0, i * 32);
    kc.lineTo(128, i * 32);
    kc.stroke();
  }
  const kachelTex = new THREE.CanvasTexture(kachel);
  kachelTex.colorSpace = THREE.SRGBColorSpace;
  kachelTex.wrapS = kachelTex.wrapT = THREE.RepeatWrapping;
  kachelTex.repeat.set(pb / 1.6, pt / 1.6);
  weg.push(kachelTex);
  const grundGeo = new THREE.PlaneGeometry(pb, pt);
  grundGeo.rotateX(-Math.PI / 2);
  teil(grundGeo, basis("#ffffff", { map: kachelTex }), pmx, -0.095, pmz);
  // Wasser: durchscheinend, mit hellen Wellenlinien, die langsam wandern
  const welle = document.createElement("canvas");
  welle.width = 256;
  welle.height = 256;
  const wc = welle.getContext("2d");
  wc.fillStyle = "#1c7fb0";
  wc.fillRect(0, 0, 256, 256);
  wc.strokeStyle = "rgba(210,245,255,0.55)";
  wc.lineWidth = 5;
  for (let i = 0; i < 6; i += 1) {
    wc.beginPath();
    for (let x = 0; x <= 256; x += 8) {
      const y = i * 43 + 20 + Math.sin((x / 256) * Math.PI * 2 * 2 + i * 1.3) * 9;
      if (x === 0) wc.moveTo(x, y);
      else wc.lineTo(x, y);
    }
    wc.stroke();
  }
  const wellenTex = new THREE.CanvasTexture(welle);
  wellenTex.colorSpace = THREE.SRGBColorSpace;
  wellenTex.wrapS = wellenTex.wrapT = THREE.RepeatWrapping;
  wellenTex.repeat.set(pb / 3, pt / 3);
  weg.push(wellenTex);
  const WASSER_Y = -0.03;
  const wasserGeo = new THREE.PlaneGeometry(pb, pt);
  wasserGeo.rotateX(-Math.PI / 2);
  const wasser = teil(wasserGeo, basis("#ffffff", { map: wellenTex, transparent: true, opacity: 0.62, depthWrite: false }), pmx, WASSER_Y, pmz);
  wasser.renderOrder = 1;
  // Beckenrand: helle Steinplatten rundum, etwas erhöht
  const randM = matt("#cfd3da", 0.35);
  const RB = 0.4;
  kasten(pb + RB * 2, 0.07, RB, randM, pmx, 0.035, P.z0 - RB / 2);
  kasten(pb + RB * 2, 0.07, RB, randM, pmx, 0.035, P.z1 + RB / 2);
  kasten(RB, 0.07, pt, randM, P.x0 - RB / 2, 0.035, pmz);
  kasten(RB, 0.07, pt, randM, P.x1 + RB / 2, 0.035, pmz);
  // Leiter an der Seite zur Raucherecke: zwei Bügel aus Rohr (je ein Stück)
  for (const v of [-1, 1]) {
    const buegel = new THREE.CatmullRomCurve3([new THREE.Vector3(P.x1 - 0.25, -0.1, pmz + v * 0.3), new THREE.Vector3(P.x1 - 0.25, 0.75, pmz + v * 0.3), new THREE.Vector3(P.x1 + 0.1, 0.95, pmz + v * 0.3), new THREE.Vector3(P.x1 + 0.45, 0.75, pmz + v * 0.3), new THREE.Vector3(P.x1 + 0.45, 0.05, pmz + v * 0.3)]);
    teil(new THREE.TubeGeometry(buegel, 20, 0.035, 8), std("#c9ccd6", { metalness: 0.8, roughness: 0.25, emissive: "#6a6d76", emissiveIntensity: 0.4 }), 0, 0, 0);
  }
  // Schein des Wassers auf dem Boden rundum (seit Runde 37 drei Flecken: das Becken ist 19 m lang)
  for (const f of [-1, 0, 1]) fleck(pmx + f * (pb / 3), pmz, 6.2, "#39c5ee", 0.14);
  // zwei Liegen an der vorderen Mauer (seit Runde 37 rechts vom Turm der Rutsche)
  const liegeM = matt("#e9e4d8", 0.35);
  const tuchM = matt("#19b8c4", 0.4);
  const LIEGE_X = [P.x1 - 4.4, P.x1 - 2.7];
  LIEGE_X.forEach((x) => {
    kasten(0.8, 0.12, 1.9, liegeM, x, 0.42, Ho.z1 - 1.3);
    kasten(0.8, 0.1, 0.7, liegeM, x, 0.62, Ho.z1 - 0.55).rotation.x = 0.5;
    kasten(0.7, 0.02, 1.1, tuchM, x, 0.49, Ho.z1 - 1.5);
    for (const [dx, dz] of [[-0.33, -0.8], [0.33, -0.8], [-0.33, 0.6], [0.33, 0.6]]) kasten(0.06, 0.36, 0.06, liegeM, x + dx, 0.18, Ho.z1 - 1.3 + dz);
  });
  rechtecke.push({ x0: LIEGE_X[0] - 0.5, x1: LIEGE_X[1] + 0.5, z0: Ho.z1 - 2.3, z1: Ho.z1 });

  // Schwimmtiere: ein Ring, in dem man sitzt, vorn Hals und Kopf (Hals und Kopf des Flamingos sind ein Stück)
  const tiere = TIER_SITZE.map((s, i) => {
    const tg = new THREE.Group();
    tg.position.set(s.x, WASSER_Y + 0.14, s.z);
    tg.rotation.y = s.r;
    g.add(tg);
    const m = matt(i ? "#ffd23f" : "#ff7fb0", 0.4, { roughness: 0.5 });
    const ring = teil(new THREE.TorusGeometry(0.66, 0.21, 10, 26), m, 0, 0, 0, tg);
    ring.rotation.x = Math.PI / 2;
    if (i === 0) {
      const hals = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.1, 0.7), new THREE.Vector3(0, 0.75, 0.95), new THREE.Vector3(0, 1.2, 0.8), new THREE.Vector3(0, 1.22, 1.05), new THREE.Vector3(0, 1.02, 1.2)]);
      teil(new THREE.TubeGeometry(hals, 24, 0.085, 8), m, 0, 0, 0, tg);
      const schnabel = teil(new THREE.ConeGeometry(0.075, 0.26, 8), matt("#22201f", 0.3), 0, 0.9, 1.26, tg);
      schnabel.rotation.x = 2.5;
    } else {
      teil(new THREE.SphereGeometry(0.3, 14, 10), m, 0, 0.42, 0.72, tg);
      const schnabel = teil(new THREE.ConeGeometry(0.11, 0.26, 8), matt("#ff8a3d", 0.45), 0, 0.38, 1.06, tg);
      schnabel.rotation.x = Math.PI / 2;
      for (const v of [-1, 1]) teil(new THREE.SphereGeometry(0.04, 8, 6), basis("#16131a"), v * 0.13, 0.52, 0.97, tg);
    }
    return { tg, y: WASSER_Y + 0.14, nr: i };
  });
  // unsichtbare Ziele: das Tier ansehen und E setzt einen hinein (Nummer des Sitzplatzes: 15 und 16)
  const tierZiele = TIER_SITZE.map((s, i) => {
    const z = kasten(1.9, 1.8, 1.9, zielMat, s.x, 0.8, s.z);
    z.userData.platz = 15 + i;
    return z;
  });
  // Ringe auf dem Wasser, wenn jemand hineinspringt
  const ringGeo = new THREE.RingGeometry(0.82, 1.0, 28);
  ringGeo.rotateX(-Math.PI / 2);
  weg.push(ringGeo);
  const ringe = Array.from({ length: 6 }, () => {
    const m = basis("#e8fbff", { transparent: true, opacity: 0, depthWrite: false });
    const o = new THREE.Mesh(ringGeo, m);
    o.visible = false;
    o.renderOrder = 2;
    g.add(o);
    return { o, m, t: -1 };
  });
  const platsch = (x, z) => {
    const r = ringe.find((q) => q.t < 0) || ringe[0];
    r.t = 0;
    r.o.position.set(Math.max(P.x0 + 0.3, Math.min(P.x1 - 0.3, x)), WASSER_Y + 0.012, Math.max(P.z0 + 0.3, Math.min(P.z1 - 0.3, z)));
    r.o.visible = true;
  };
  const poolLauf = (dt, time) => {
    wellenTex.offset.set(time * 0.035, Math.sin(time * 0.31) * 0.12);
    for (const tier of tiere) {
      tier.tg.position.y = tier.y + Math.sin(time * 1.25 + tier.nr * 2) * 0.03;
      tier.tg.rotation.z = Math.sin(time * 0.9 + tier.nr) * 0.035;
    }
    for (const r of ringe) {
      if (r.t < 0) continue;
      r.t += dt;
      const p = r.t / 1.3;
      if (p >= 1) {
        r.t = -1;
        r.o.visible = false;
        continue;
      }
      r.o.scale.setScalar(0.35 + p * 1.9);
      r.m.opacity = 0.75 * (1 - p);
    }
  };

  // Leistung: alles Feste je Material zu einer Form verschmelzen (Gitter, Pfosten, Putz, Bude). Nicht dabei: was
  // sich bewegt (Türen, Spieß), das Ziel fürs Fadenkreuz und alles Durchscheinende (Schilder, Lichtflecken).
  const fest = (o) => o !== spiess && o !== doenerZiel && o !== ladenZiel && o !== ascherZiel && o !== markise && o !== spassBlatt && !tierZiele.includes(o) && !o.material.transparent;
  weg.push(...verschmelze(g, fest), ...verschmelze(bude, fest));
  // (Untergruppen, die als Ganzes stehen — die Fahrräder —, je für sich)
  for (const o of [...g.children]) if (o.isGroup && o.userData.verschmelzen) weg.push(...verschmelze(o, fest));

  return {
    gruppe: g,
    /** Ziele fürs Fadenkreuz. */
    ziele: { doener: doenerZiel, laden: ladenZiel, ascher: ascherZiel, tiere: tierZiele, kaugummi: strasse.kaugummiZiel, taxi: strasse.taxiZiel },
    /** Jemand springt oder steigt ins Becken: ein Ring läuft über das Wasser. */
    platsch,
    /** Was draußen im Weg steht (Saalmaß). */
    hindernisse: { rechtecke, kreise },
    /** Wie weit die Türen offen sind: [Eingang, Hoftür], je 0 … 1. */
    offen,
    /** Wie weit die Tür des Spaßraums offen ist (0 … 1) — zu: von drinnen sieht man nur durch die Fensterfront in den Saal. */
    get spassOffen() {
      return spassOffen;
    },
    /** Die Hüpfburg im Hof (Runde 46; vorher im Spaßraum): { gruppe, update(dt, time, belegt) }. */
    huepfburg,
    /** Das Bällebad (Runde 69): { update(dt, time, leute, kamera), spritz(x, z, staerke), kopfBaelle(id), stand() }. */
    baellebad,
    /**
     * nah: [steht jemand an der Eingangstür, steht jemand an der Hoftür]; spassTuer: steht jemand mit VIP-Pass an der
     * Tür des Spaßraums (nur dann gleitet sie auf)
     */
    update(dt, time, nah = [false, false], spassTuer = false) {
      for (let i = 0; i < 2; i += 1) offen[i] += ((nah[i] ? 1 : 0) - offen[i]) * Math.min(1, dt * 6);
      spassOffen += ((spassTuer ? 1 : 0) - spassOffen) * Math.min(1, dt * 6);
      spassBlatt.position.x = (SP.tuer.x0 + SP.tuer.x1) / 2 + spassOffen * (SPT.b + 0.05);
      for (const { f, v, b } of fluegel) f.position.x = v * (b / 2 + offen[0] * (b - 0.04));
      hofBlatt.position.z = (TH.z0 + TH.z1) / 2 + offen[1] * (TH.z1 - TH.z0 - 0.05);
      spiess.rotation.y = time * 0.9;
      poolLauf(dt, time);
      neon.mat.color.set("#ff3f9e").multiplyScalar(0.82 + 0.18 * Math.sin(time * 1.9));
    },
    dispose() {
      g.removeFromParent();
      for (const x of weg) x.dispose();
      for (const s of schilder) {
        s.mesh.geometry.dispose();
        s.mat.dispose();
        s.tex.dispose();
      }
      birnen.dispose();
      huepfburg.dispose();
      baellebad.dispose();
    },
  };
}

// ── Nass vom Pool ───────────────────────────────────────────────────────────────────────────
/**
 * Wer aus dem Becken kommt, tropft eine Weile und hinterlässt nasse Tritte (auch im Saal). Zwei Formen, zwei
 * Zeichenaufrufe für alle Figuren zusammen. hoehe(x, z): Höhe des Bodens an der Stelle.
 * @param {{ scene: THREE.Scene, hoehe: (x: number, z: number) => number }} o → { tritt, update, dispose }
 */
export function baueNass({ scene, hoehe }) {
  const TRITTE = 70;
  const TROPFEN = 24;
  const TRITT_S = 22; // so lange bleibt ein Tritt, er wird dabei kleiner
  const trittGeo = new THREE.CircleGeometry(0.17, 14);
  trittGeo.rotateX(-Math.PI / 2);
  const trittMat = new THREE.MeshBasicMaterial({ color: "#7fb6d6", transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false });
  const tritte = new THREE.InstancedMesh(trittGeo, trittMat, TRITTE);
  const tropfenGeo = new THREE.SphereGeometry(0.035, 6, 5);
  const tropfenMat = new THREE.MeshBasicMaterial({ color: "#bfe6fa", toneMapped: false });
  const tropfen = new THREE.InstancedMesh(tropfenGeo, tropfenMat, TROPFEN);
  for (const im of [tritte, tropfen]) {
    im.frustumCulled = false;
    im.castShadow = false;
    im.receiveShadow = false;
    scene.add(im);
  }
  tritte.renderOrder = 1;
  const daten = Array.from({ length: TRITTE }, () => ({ x: 0, y: 0, z: 0, t: -1 }));
  let naechster = 0;
  const m4 = new THREE.Matrix4();
  const ort = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const mass = new THREE.Vector3();
  const setze = (im, i, x, y, z, s) => im.setMatrixAt(i, m4.compose(ort.set(x, y, z), q, mass.setScalar(s)));
  for (let i = 0; i < TRITTE; i += 1) setze(tritte, i, 0, -50, 0, 0);
  for (let i = 0; i < TROPFEN; i += 1) setze(tropfen, i, 0, -50, 0, 0);
  return {
    /** Ein nasser Tritt an der Stelle (x, z). */
    tritt(x, z) {
      const d = daten[naechster];
      naechster = (naechster + 1) % TRITTE;
      d.x = x;
      d.z = z;
      d.y = hoehe(x, z) + 0.016;
      d.t = 0;
    },
    /** nasse: [{ x, y, z, id }] — wer gerade tropft (y = Höhe seiner Füße). */
    update(dt, time, nasse) {
      daten.forEach((d, i) => {
        if (d.t < 0) return;
        d.t += dt;
        const p = d.t / TRITT_S;
        if (p >= 1) d.t = -1;
        setze(tritte, i, d.x, d.y, d.z, p >= 1 ? 0 : 1 - p * p);
      });
      tritte.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < TROPFEN; i += 1) {
        const f = nasse[Math.floor(i / 3)];
        if (!f) {
          setze(tropfen, i, 0, -50, 0, 0);
          continue;
        }
        const p = (time * 1.4 + f.id * 0.37 + (i % 3) * 0.33) % 1;
        setze(tropfen, i, f.x + Math.cos(i * 2.1) * 0.32, f.y + 1.55 - p * p * 1.5, f.z + Math.sin(i * 2.1) * 0.32, 1);
      }
      tropfen.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      for (const im of [tritte, tropfen]) {
        im.removeFromParent();
        im.dispose();
      }
      trittGeo.dispose();
      trittMat.dispose();
      tropfenGeo.dispose();
      tropfenMat.dispose();
    },
  };
}
