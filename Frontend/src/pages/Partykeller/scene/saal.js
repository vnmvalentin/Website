// scene/saal.js — der Saal des Partykellers: Halle, Bar, Sitzecken, Stehtische, Säulen, Eingang mit Garderobe.
// Die Licht- und Tontechnik (Tanzfläche, Bühne, Pult, Scheinwerfer …) baut technik.js hinein.
//
// Grundriss (von oben, Eingang unten):
//
//      ┌──────────────── LED-Wand ────────────────┐
//      │ Boxen      Bühne mit Pult         Boxen  │
//      │ Sitz-   ┌───────────────────┐            │
//      │ ecke    │                   │   Bar mit  │
//      │ Sitz-   │    Tanzfläche     │   Hockern  │
//      │ ecke    │                   │            │
//      │ Sitz-   └───────────────────┘   Kisten   │
//      │ ecke      Stehtische                     │
//      └──── Garderobe ── Eingang ── Plakate ─────┘
//
// Koordinaten: Boden y = 0, Bühne bei −z, Eingang bei +z. Die Grenzen müssen zu SAAL in Backend/partykeller/keller.js
// passen (dort halb 19,4 × 13,4 = Wand minus Blob).
import * as THREE from "three";
import { bogenhanf, pflanzeEntsorgen } from "../../Spieleabend/scene/pflanzen.js";
import { BUEHNE, TANZFLAECHE, baueTechnik, buehneHoch } from "./technik.js";
import { baueDach } from "./dach.js";
import { baueUnterwelt } from "./unterwelt.js";
import { verschmelze } from "./verschmelzen.js";
import { baueHaengeLampen } from "./tischLicht.js";
import { STANGE } from "../tanzen.js";
import { FLASCHEN } from "../bar.js";
import { FOTOBOX, UMKLEIDE } from "../fotobox.js";
import { FOTOWAND, WAND_PX, maleFotowand } from "../fotowand.js";
import { BECKEN, KABINEN_ZAHL, KLO, PISSOIRS, SCHUESSELN, WAND, maleAlle, maleWand } from "../klo.js";
import { MOEBEL_HOCH, SAAL_ECKEN } from "../moebel.js";
import { baueHockey } from "./hockey3d.js";
import { bauePong } from "./bierpong3d.js";
import { baueAussen } from "./aussen3d.js";
import { baueOben } from "./oben3d.js";
import { baueKeller } from "./keller3d.js";
import { baueAnbau } from "./anbau3d.js";
import { TUER_ANBAU } from "../anbau.js";
import { baueAchterbahn } from "./achterbahn3d.js";
import { FESTWIESE_HINDERNISSE } from "../festwiese.js";
import { GEISTER, GEISTER_HINDERNISSE } from "../geisterbahn.js";
import { baueGeisterbahn } from "./geisterbahn3d.js";
import { baueRutsche } from "./rutsche3d.js";
import { baueSpassraum } from "./spassraum3d.js";
import { TOR, halleBei } from "../achterbahn.js";
import { NOTAUSGANG, SPASS_FENSTER, TUER_EINGANG, TUER_HOF } from "../aussen.js";
import { baueNotausgang } from "./notausgang3d.js";
import { DACH, EMPORE, KAEFIGE, VIP_RAEUME, kaefigHoch, kaefigSchacht, vipTuerZ } from "../ebenen.js";
import { SCHICHT } from "../schicht.js";
import { baueArmTisch, baueGeld } from "./zweiDinge.js";
import { plakatListe, plakatTabelle } from "./vipPlakat.js";
import { schachtRechteck } from "../aufzug.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

// (hoehe: bis 25.11.2026 waren es 7,5 m — für Empore und Brücke oben braucht es Luft unter der Decke)
export const SAAL = { halbX: 20, halbZ: 14, hoehe: 9.5 };
// Löcher im Boden unter den beiden Plattformen (Tanzfläche samt Rahmen, Plattform des DJs): bei der „Abfahrt“ fahren
// sie hier hindurch; darunter stehen die Schachtwände (unterwelt.js).
const SCHAECHTE = [
  { x0: TANZFLAECHE.x0 - 0.1, x1: TANZFLAECHE.x1 + 0.1, z0: TANZFLAECHE.z0 - 0.1, z1: TANZFLAECHE.z1 + 0.1 },
  { x0: -BUEHNE.x, x1: BUEHNE.x, z0: BUEHNE.z0, z1: BUEHNE.z1 },
  // seit 27.11.2026 fahren auch die beiden Gogo-Käfige mit hinunter: je ein eigener kleiner Schacht
  ...KAEFIGE.map(kaefigSchacht),
];
export const BLOB = 0.45; // Radius eines laufenden Blobs
/** Vor der Bar (wie BAR_ZONE in Backend/partykeller/keller.js): nur wer hier steht, bekommt etwas zu trinken. */
export const BAR_ZONE = { x0: 13.2, z0: -8.6, z1: 4.6 };

function zufall(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function textur(w, h, malen, wdh = null) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  malen(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (wdh) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(wdh[0], wdh[1]);
  }
  return t;
}

/** Dunkler Estrich mit Flecken (Boden) bzw. Ziegel (Wände). */
function estrich(grund, fleck) {
  return (c, w, h) => {
    c.fillStyle = grund;
    c.fillRect(0, 0, w, h);
    const r = zufall(7);
    for (let i = 0; i < 300; i += 1) {
      c.fillStyle = `rgba(${fleck}, ${0.03 + r() * 0.05})`;
      c.fillRect(r() * w, r() * h, 6 + r() * 40, 2 + r() * 10);
    }
  };
}
function ziegel(c, w, h) {
  c.fillStyle = "#17151c";
  c.fillRect(0, 0, w, h);
  const r = zufall(19);
  const zh = h / 8;
  const zb = w / 4;
  for (let y = 0; y < 8; y += 1) {
    for (let x = -1; x < 5; x += 1) {
      const t = 30 + r() * 16;
      c.fillStyle = `rgb(${t + 8}, ${t}, ${t + 12})`;
      c.fillRect(x * zb + (y % 2 ? zb / 2 : 0) + 2, y * zh + 2, zb - 4, zh - 4);
    }
  }
}

function leuchtschrift(text, farbe, breite) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 160;
  const x = c.getContext("2d");
  x.font = '900 104px Rubik, "Arial Black", sans-serif';
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.lineWidth = 8;
  x.strokeStyle = "#ffffff";
  x.strokeText(text, 384, 84, 740);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, color: farbe, toneMapped: false });
  return { mesh: new THREE.Mesh(new THREE.PlaneGeometry(breite, (breite * 160) / 768), mat), mat, tex: t };
}

function plakat(seed) {
  return (c, w, h) => {
    const r = zufall(seed);
    const farben = ["#ff3f9e", "#19d3c5", "#f2e21b", "#2f6bff", "#ff9a1f"];
    c.fillStyle = "#101014";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i += 1) {
      c.fillStyle = farben[Math.floor(r() * farben.length)];
      c.globalAlpha = 0.5 + r() * 0.5;
      c.beginPath();
      c.arc(r() * w, r() * h * 0.7, 10 + r() * 46, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    c.fillStyle = "#ffffff";
    c.font = '900 30px Rubik, "Arial Black", sans-serif';
    c.textAlign = "center";
    c.fillText(["HEUTE", "LIVE", "TANZ", "LAUT"][seed % 4], w / 2, h - 44, w - 16);
    c.font = "700 15px Rubik, Arial, sans-serif";
    c.fillText("im Partykeller", w / 2, h - 20, w - 16);
  };
}

/**
 * Baut den ganzen Saal. Gibt Gruppe, Technik, Lampen, Hindernisse (schon um den Blob-Radius vergrößert) und Aufräumen
 * zurück.
 */
export function baueSaal({ low = false } = {}) {
  const { halbX: HX, halbZ: HZ, hoehe: H } = SAAL;
  const root = new THREE.Group();
  const hoch = new THREE.Group();
  root.add(hoch);
  const geos = [];
  const mats = [];
  const texs = [];
  const pflanzen = [];
  const mat = (o) => {
    const x = new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });
    mats.push(x);
    return x;
  };
  const leucht = (o) => {
    const x = new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
    mats.push(x);
    return x;
  };
  const tex = (...a) => {
    const t = textur(...a);
    texs.push(t);
    return t;
  };
  const teil = (geo, m, x, y, z, eltern = root) => {
    geos.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = !low;
    o.receiveShadow = !low;
    eltern.add(o);
    return o;
  };
  const kasten = (w, h, d, m, x, y, z, eltern) => teil(new THREE.BoxGeometry(w, h, d), m, x, y, z, eltern);
  const zyl = (r0, r1, h, m, x, y, z, eltern, seg = 16) => teil(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, eltern);
  const kreise = [];
  const rechtecke = [];

  // ── Halle: Boden, Wände, Decke mit Balken ──
  // Der Boden hat zwei Löcher — unter der Tanzfläche und unter der Plattform des DJs: bei der „Abfahrt“ fahren
  // beide durch sie hindurch in die Halle unter dem Keller (unterwelt.js). Sonst liegen die Plattformen darauf.
  const bodenForm = new THREE.Shape();
  bodenForm.moveTo(-HX, -HZ);
  bodenForm.lineTo(HX, -HZ);
  bodenForm.lineTo(HX, HZ);
  bodenForm.lineTo(-HX, HZ);
  bodenForm.closePath();
  for (const s of SCHAECHTE) {
    const loch = new THREE.Path();
    loch.moveTo(s.x0, -s.z1);
    loch.lineTo(s.x1, -s.z1);
    loch.lineTo(s.x1, -s.z0);
    loch.lineTo(s.x0, -s.z0);
    loch.closePath();
    bodenForm.holes.push(loch);
  }
  const bodenGeo = new THREE.ShapeGeometry(bodenForm);
  // dieselbe Abwicklung wie die frühere Fläche: die Textur einmal über den ganzen Boden
  for (let i = 0, uv = bodenGeo.attributes.uv, p = bodenGeo.attributes.position; i < uv.count; i += 1) uv.setXY(i, (p.getX(i) + HX) / (HX * 2), (p.getY(i) + HZ) / (HZ * 2));
  const boden = teil(bodenGeo, mat({ map: tex(512, 512, estrich("#1a191f", "120, 120, 140"), [8, 6]), roughness: 0.75 }), 0, 0, 0);
  boden.rotation.x = -Math.PI / 2;
  boden.castShadow = false;
  const wandMat = mat({ map: tex(256, 256, ziegel, [10, 3]), roughness: 0.95 });
  const wandMatKurz = mat({ map: tex(256, 256, ziegel, [7, 3]), roughness: 0.95 });
  // Vorderwand und linke Wand haben eine Türöffnung (Eingang, Hoftür): dort besteht die Wand aus drei Stücken —
  // links, rechts und der Sturz darüber. tuer: { a, b, hoch } entlang der Wand (von innen gesehen: −Weltachse).
  // Jedes Stück zeigt den Ausschnitt der Wand-Textur, der an seiner Stelle liegt.
  const TE = TUER_EINGANG;
  const THo = TUER_HOF;
  // Seit 27.11.2026 kann eine Wand mehrere Löcher haben, auch oben: die linke Wand die Hoftür UND die drei Türen in
  // der Höhe der Empore zu den VIP-Räumen im Anbau (scene/vipRaeume.js). Loch: { a, b, y0 = 0, hoch } (hoch = Oberkante).
  const vipLoecher = VIP_RAEUME.raeume.map((r) => ({ a: -(vipTuerZ(r) + VIP_RAEUME.tuerB / 2), b: -(vipTuerZ(r) - VIP_RAEUME.tuerB / 2), y0: EMPORE.hoch, hoch: EMPORE.hoch + VIP_RAEUME.tuerH }));
  for (const [w, x, z, ry, m, tueren] of [
    // Rückwand: seit 27.11.2026 mit dem Tor der Achterbahn hinter der LED-Wand (die Platten baut scene/achterbahn3d.js),
    // seit Runde 81 mit dem Notausgang hinten rechts (scene/notausgang3d.js; die Wand steht ungedreht: a/b = Welt-x)
    [HX * 2, 0, -HZ, 0, wandMat, [{ a: -TOR.x, b: TOR.x, hoch: TOR.hoch }, { a: NOTAUSGANG.x0, b: NOTAUSGANG.x1, hoch: NOTAUSGANG.hoch }]],
    [HX * 2, 0, HZ, Math.PI, wandMat, [{ a: -TE.x1, b: -TE.x0, hoch: TE.hoch }]],
    // (seit 27.11.2026 auch die Fensterfront zum Spaßraum über den Sitzecken — aussen.js SPASS_FENSTER)
    [HZ * 2, -HX, 0, Math.PI / 2, wandMatKurz, [{ a: -THo.z1, b: -THo.z0, hoch: THo.hoch }, ...vipLoecher, { a: -SPASS_FENSTER.z1, b: -SPASS_FENSTER.z0, y0: SPASS_FENSTER.y0, hoch: SPASS_FENSTER.y1 }]],
    // rechte Wand: die Tür zum WC, das außen angebaut ist (von innen gesehen läuft die Wand hier in +z)
    // (seit Runde 59 dazu hinten rechts die Tür in den Anbau mit Billardzimmer und Eisbar — scene/anbau3d.js)
    [HZ * 2, HX, 0, -Math.PI / 2, wandMatKurz, [{ a: KLO.tuer.z0 - 0.12, b: KLO.tuer.z1 + 0.12, hoch: 2.47 }, { a: TUER_ANBAU.z0, b: TUER_ANBAU.z1, hoch: TUER_ANBAU.hoch }]],
  ]) {
    // senkrechte Streifen an allen Lochkanten; je Streifen die Stücke zwischen den Löchern, die ihn ganz überdecken
    const kanten = [...new Set([-w / 2, w / 2, ...tueren.flatMap((t) => [t.a, t.b])])].sort((p, q) => p - q);
    const stuecke = [];
    for (let i = 0; i < kanten.length - 1; i += 1) {
      const [x0, x1] = [kanten[i], kanten[i + 1]];
      const zu = tueren.filter((t) => t.a <= x0 && t.b >= x1).map((t) => [t.y0 || 0, t.hoch]).sort((p, q) => p[0] - q[0]);
      let y = 0;
      for (const [ya, yb] of zu) {
        if (ya > y) stuecke.push([x0, x1, y, ya]);
        y = Math.max(y, yb);
      }
      if (y < H) stuecke.push([x0, x1, y, H]);
    }
    for (const [x0, x1, y0, y1] of stuecke) {
      const geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0);
      geo.translate((x0 + x1) / 2, (y0 + y1) / 2 - H / 2, 0);
      const uv = geo.attributes.uv;
      const pos = geo.attributes.position;
      for (let i = 0; i < uv.count; i += 1) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / H + 0.5);
      const wand = teil(geo, m, x, H / 2, z);
      wand.rotation.y = ry;
      wand.castShadow = false;
    }
  }
  // Decke: festes Dach mit einer Luke über der Tanzfläche (zwei Klappen), dazu Stadt und Feuerwerk — scene/dach.js
  const dach = baueDach({ root, hoch, low, halbX: HX, halbZ: HZ, hoehe: H });
  // Sockelleiste, die schwach leuchtet: gibt dem dunklen Raum einen Umriss
  const sockel = leucht({ color: "#3a1a4a" });
  // (hinten links und rechts vom Tor der Achterbahn; rechts seit Runde 81 in zwei Stücken — dazwischen der Notausgang)
  kasten(HX - TOR.x, 0.06, 0.05, sockel, -(HX + TOR.x) / 2, 0.12, -HZ + 0.03).castShadow = false;
  for (const [a, b] of [[TOR.x, NOTAUSGANG.x0], [NOTAUSGANG.x1, HX]]) kasten(b - a, 0.06, 0.05, sockel, (a + b) / 2, 0.12, -HZ + 0.03).castShadow = false;
  kasten(HX * 2, 0.06, 0.05, sockel, 0, 0.12, HZ - 0.03).castShadow = false;
  kasten(0.05, 0.06, HZ * 2, sockel, -HX + 0.03, 0.12, 0).castShadow = false;
  // (rechts in Stücken: an der Tür zum WC und an der zum Anbau — Runde 59 — lief sie sonst quer über die Schwelle)
  {
    const luecken = [[KLO.tuer.z0 - 0.12, KLO.tuer.z1 + 0.12], [TUER_ANBAU.z0, TUER_ANBAU.z1]].sort((p, q) => p[0] - q[0]);
    let z = -HZ;
    for (const [a, b] of [...luecken, [HZ, HZ]]) {
      if (a > z) kasten(0.05, 0.06, a - z, sockel, HX - 0.03, 0.12, (z + a) / 2).castShadow = false;
      z = b;
    }
  }

  // ── Technik (Tanzfläche, Bühne, Licht) ──
  const technik = baueTechnik({ root, hoch: dach, low, halbX: HX, halbZ: HZ, hoehe: H });
  kreise.push(...technik.kreise);
  rechtecke.push(...technik.rechtecke);
  // Achterbahn: Schiene durch die Stadt, Röhre, Unterwasser-Halle, Tor in der Rückwand, Fahrgestell (eigenes Bauteil)
  const bahn3d = baueAchterbahn({ root, low, wandMat, halbX: HX, halbZ: HZ, hoehe: H, zugTeile: technik.zugTeile });
  // (Runde 60: Bildschirm der Bühne auf der Festwiese — Lied und DJ; seit 3.12.2026 das Kamerabild aus dem Saal mit Lied
  // und DJ als Zeile darunter, das Bild setzt saalSzene.js kameraSchritt)
  bahn3d.feld.wiese.setTafeln({ info: technik.infoTex, band: technik.bandTex, schild: technik.kamera.schild });
  // Airhockey-Tisch vorn rechts (eigenes Bauteil)
  const hockey = baueHockey({ root, low, hoehe: H });
  rechtecke.push(hockey.hindernis);
  // Bierpong-Tisch vorn links (eigenes Bauteil)
  const pong = bauePong({ root, low });
  rechtecke.push(pong.hindernis);
  // Stehtisch fürs Armdrücken am Ende der Bar und die Scheine an den Stangen (eigene Bauteile, scene/zweiDinge.js)
  const arm = baueArmTisch({ root, low });
  kreise.push(arm.kreis);
  const geld = baueGeld({ root });
  // Draußen: Fassade, Türen, Gehweg mit Dönerbude, Raucherhof (eigenes Bauteil)
  const aussen = baueAussen({ root, low, hoehe: H });
  // Notausgang hinten rechts zur Festwiese (Runde 81, eigenes Bauteil): Zarge, Tür, Schild, Lampe, Plattenweg
  const notausgang = baueNotausgang({ root, low });
  // Rutsche vom Dach in den Pool (Runde 37, eigenes Bauteil; Bahn: ../rutsche.js)
  const rutsche = baueRutsche({ root, low });
  kreise.push(...rutsche.hindernisse.kreise);
  // Spaßraum unter den VIP-Räumen: Bulle, Darts, Kicker, Flipper (Runde 37, eigenes Bauteil)
  const spass = baueSpassraum({ root, low, infoTex: technik.infoTex });
  rechtecke.push(...spass.hindernisse.rechtecke);
  kreise.push(...spass.hindernisse.kreise);
  rechtecke.push(...aussen.hindernisse.rechtecke);
  kreise.push(...aussen.hindernisse.kreise);
  // Festwiese (seit Runde 60 hinter dem Club): Bühne, Buden, Garnituren, Riesenrad-Bühne, Masten (../festwiese.js)
  rechtecke.push(...FESTWIESE_HINDERNISSE.rechtecke);
  kreise.push(...FESTWIESE_HINDERNISSE.kreise);
  // Geisterbahn auf der Festwiese (Runde 71, eigenes Bauteil; Fahrt und Plätze: ../geisterbahn.js): Haus, Gleis, Kasse,
  // dazu die Fassade, die an beiden Seiten 40 cm über das Haus hinausragt
  const geister = baueGeisterbahn({ root, low });
  rechtecke.push(...GEISTER_HINDERNISSE.rechtecke, { x0: GEISTER.haus.x0 - 0.4, x1: GEISTER.haus.x1 + 0.4, z0: GEISTER.haus.z1 - 0.15, z1: GEISTER.haus.z1 });
  // Oben: Gogo-Käfige, VIP-Empore mit Treppe, Aufzug und Dachterrasse (eigenes Bauteil)
  // Die Käfige hängen in einer eigenen Gruppe: Unten in der Halle wird der ganze Saal ausgeblendet (huelle) — sie nicht.
  const kaefigRoot = new THREE.Group();
  root.add(kaefigRoot);
  const oben = baueOben({ root, bild: technik.wandTex, low, kaefigEltern: kaefigRoot });
  // Untergeschoss: Flur mit Aufzug und die Karaoke-Kabinen (eigenes Bauteil, liegt unter dem Saalboden)
  const keller = baueKeller({ root, infoTex: technik.infoTex });
  // Anbau rechts neben der Bar: Billardzimmer und Eisbar (Runde 59, eigenes Bauteil; die Szene ruft sein update selbst)
  const anbau = baueAnbau({ root, low });
  rechtecke.push(...anbau.rechtecke);
  kreise.push(...anbau.kreise);
  rechtecke.push(...oben.hindernisse.rechtecke);
  kreise.push(...oben.hindernisse.kreise);

  // ── Säulen mit Lichtband ──
  const saeuleM = mat({ color: "#1d1c24", roughness: 0.85 });
  const band = leucht({ color: "#19d3c5" });
  const band2 = leucht({ color: "#ff3f9e" });
  [[-12.4, -4.4], [12.4, -4.4], [-12.4, 5.4], [12.4, 5.4]].forEach(([x, z], i) => {
    kasten(0.8, H, 0.8, saeuleM, x, H / 2, z);
    for (const [dx, dz] of [[0.41, 0], [-0.41, 0], [0, 0.41], [0, -0.41]]) kasten(dx ? 0.02 : 0.08, 3.2, dz ? 0.02 : 0.08, i % 2 ? band2 : band, x + dx, 2.6, z + dz).castShadow = false;
    rechtecke.push({ x0: x - 0.4, x1: x + 0.4, z0: z - 0.4, z1: z + 0.4 });
  });

  // ── Bar an der rechten Wand: Tresen, Hocker, Flaschenregal, Kühlschränke, Leuchtschrift ──
  const holz = mat({ color: "#3a2416", roughness: 0.5 });
  const platte = mat({ color: "#17171c", roughness: 0.25, metalness: 0.4 });
  const messing = mat({ color: "#c9982f", metalness: 0.7, roughness: 0.35 });
  const BAR = { x: 16.4, z0: -7.5, z1: 3.5 };
  const barL = BAR.z1 - BAR.z0;
  const barM = (BAR.z0 + BAR.z1) / 2;
  kasten(0.8, 1.25, barL, holz, BAR.x, 0.625, barM);
  kasten(1.05, 0.08, barL + 0.3, platte, BAR.x - 0.05, 1.29, barM);
  kasten(0.04, 0.06, barL, band2, BAR.x - 0.41, 1.05, barM).castShadow = false;
  const stange = zyl(0.03, 0.03, barL, messing, BAR.x - 0.52, 0.3, barM, root, 8);
  stange.rotation.x = Math.PI / 2;
  rechtecke.push({ x0: BAR.x - 0.6, x1: BAR.x + 0.45, z0: BAR.z0 - 0.15, z1: BAR.z1 + 0.15 });
  // unsichtbarer Kasten über Tresen und Barkeeper: darauf zielt man, um etwas zu bestellen
  const barZiel = teil(new THREE.BoxGeometry(2.9, 2.7, barL), new THREE.MeshBasicMaterial({ visible: false }), BAR.x + 0.95, 1.35, barM);
  barZiel.castShadow = false;
  barZiel.receiveShadow = false;
  mats.push(barZiel.material);
  const leder = mat({ color: "#8c2f3c", roughness: 0.6 });
  for (let i = 0; i < 7; i += 1) {
    const z = BAR.z0 + 0.9 + i * 1.53;
    zyl(0.32, 0.3, 0.1, leder, BAR.x - 1.25, 1.02, z, root, 18);
    zyl(0.04, 0.04, 0.98, messing, BAR.x - 1.25, 0.49, z, root, 8);
    zyl(0.3, 0.32, 0.04, messing, BAR.x - 1.25, 0.02, z, root, 18);
    kreise.push({ x: BAR.x - 1.25, z, r: 0.34 });
  }
  // Rückwand: zwei Regalbretter mit Flaschen (als Instanzen), darunter Kühlschränke mit Leuchtfront
  const flaschenFarben = ["#2f6b4f", "#7a3b12", "#c8a23a", "#1f3d5a", "#8c2f3c", "#d8d2c4"];
  const rnd = zufall(61);
  const FL = 54;
  const flaschen = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.07, 0.42, 10), mat({ color: "#ffffff", roughness: 0.2, metalness: 0.1 }), FL);
  const haelse = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.032, 0.16, 8), mat({ color: "#ffffff", roughness: 0.2 }), FL);
  geos.push(flaschen.geometry, haelse.geometry);
  const m4 = new THREE.Matrix4();
  const farbe = new THREE.Color();
  let nr = 0;
  // (Runde 82: auf dem unteren Brett stehen über jeder Mixstation deren Gläser — scene/mixstation3d.js; dort keine
  // Flaschen)
  const glaeserFrei = (z) => SCHICHT.plaetze.some((p) => Math.abs(z - p.z) < 0.95);
  for (const y of [1.9, 2.75]) {
    kasten(0.34, 0.06, barL - 0.6, holz, HX - 0.22, y, barM).castShadow = false;
    for (let i = 0; i < FL / 2; i += 1) {
      const z = BAR.z0 + 0.5 + i * ((barL - 1) / (FL / 2 - 1));
      if (y === 1.9 && glaeserFrei(z)) continue;
      flaschen.setMatrixAt(nr, m4.makeTranslation(HX - 0.22, y + 0.24, z));
      haelse.setMatrixAt(nr, m4.makeTranslation(HX - 0.22, y + 0.53, z));
      farbe.set(flaschenFarben[Math.floor(rnd() * flaschenFarben.length)]);
      flaschen.setColorAt(nr, farbe);
      haelse.setColorAt(nr, farbe);
      nr += 1;
    }
  }
  flaschen.count = nr;
  haelse.count = nr;
  root.add(flaschen, haelse);
  kasten(0.06, 2.1, barL - 0.4, leucht({ color: "#2a1238" }), HX - 0.05, 2.35, barM).castShadow = false;
  const kuehlM = mat({ color: "#22232a", metalness: 0.5, roughness: 0.4 });
  for (const z of [BAR.z0 + 1.4, barM, BAR.z1 - 1.4]) {
    kasten(0.7, 1.1, 2.4, kuehlM, HX - 0.4, 0.55, z);
    kasten(0.02, 0.8, 2.1, leucht({ color: "#bfe8ff" }), HX - 0.76, 0.6, z).castShadow = false;
  }
  rechtecke.push({ x0: HX - 0.8, x1: HX, z0: BAR.z0, z1: BAR.z1 });
  // (Runde 82: darüber die Arbeitsplatte der Mixstationen — scene/mixstation3d.js RUECKBAR — ragt bis x 18,95 vor)
  rechtecke.push({ x0: 18.95, x1: HX, z0: -3.45, z1: 3.35 });
  // Gläser auf dem Tresen
  const glasM = mat({ color: "#ffffff", transparent: true, opacity: 0.3, roughness: 0.05 });
  const saftM = [mat({ color: "#e8a92a", roughness: 0.3 }), mat({ color: "#e2437a", roughness: 0.3 }), mat({ color: "#3fc7a0", roughness: 0.3 })];
  for (let i = 0; i < 9; i += 1) {
    const z = BAR.z0 + 0.8 + i * 1.18 + rnd() * 0.3;
    zyl(0.075, 0.06, 0.24, glasM, BAR.x - 0.15 + rnd() * 0.3, 1.45, z, root, 12).castShadow = false;
    if (i % 3 !== 2) zyl(0.066, 0.055, 0.16, saftM[i % 3], BAR.x - 0.15 + rnd() * 0.01, 1.41, z, root, 12).castShadow = false;
  }
  const schilder = [];
  // „BAR“ hängt an einer Tafel unter der Vorderkante der Empore und zeigt in den Saal. (Bis 26.11.2026 stand es an
  // der Wand auf 4,3 m — seit es die Empore gibt, war das auf Kniehöhe zwischen den VIP-Sofas und von unten verdeckt.)
  const barSchrift = leuchtschrift("BAR", "#f2e21b", 3.0);
  barSchrift.mesh.rotation.y = -Math.PI / 2;
  barSchrift.mesh.position.set(EMPORE.x0 - 0.1, EMPORE.hoch - 0.16 - 0.42, barM);
  kasten(0.06, 0.84, 3.4, mat({ color: "#121117", roughness: 0.6 }), EMPORE.x0 + 0.05, EMPORE.hoch - 0.16 - 0.42, barM).castShadow = false;
  root.add(barSchrift.mesh);
  schilder.push(barSchrift);
  // (die Getränkekisten neben der Bar sind seit Runde 25 weg: dort führt die Treppe zur Empore hinauf — scene/oben3d.js)

  // ── Sitzecken an der linken Wand: Sofa an der Wand, Sofa über Eck, niedriger Tisch, Teppich ──
  const polster = [mat({ color: "#5a2a6a", roughness: 0.9 }), mat({ color: "#1f5a66", roughness: 0.9 }), mat({ color: "#7a2633", roughness: 0.9 })];
  const dunkel = mat({ color: "#16151b", roughness: 0.8 });
  const teppichM = [mat({ color: "#2a1838", roughness: 1 }), mat({ color: "#12303a", roughness: 1 }), mat({ color: "#3a1620", roughness: 1 })];
  // unsichtbare Kästen über den Sofas: darauf zielt man, um sich zu setzen (die Plätze stehen in ../bar.js SITZE)
  const sofaZiele = [];
  const chipsZiele = [];
  const zielMat = new THREE.MeshBasicMaterial({ visible: false });
  mats.push(zielMat);
  const schaleM = mat({ color: "#c7ccd6", roughness: 0.35, metalness: 0.3 });
  const chipsM = mat({ color: "#f0c040", roughness: 0.85, flatShading: true });
  SAAL_ECKEN.forEach((z, i) => {
    const p = polster[i];
    for (const [w, d, x, zz] of [[1.5, 3.9, -19.4, z], [2.7, 1.3, -17.0, z - 2.3]]) {
      const ziel = teil(new THREE.BoxGeometry(w, 1.5, d), zielMat, x, 0.85, zz);
      ziel.castShadow = false;
      ziel.receiveShadow = false;
      sofaZiele.push(ziel);
    }
    // Schale Chips auf dem Tisch (neben der Kerze): ein Haufen, kantig wie zerbrochene Chips
    zyl(0.3, 0.18, 0.12, schaleM, -16.55, 0.57, z + 0.25, root, 18);
    const haufen = teil(new THREE.IcosahedronGeometry(0.27, 1), chipsM, -16.55, 0.62, z + 0.25);
    haufen.scale.set(1, 0.42, 1);
    haufen.rotation.y = i * 1.3;
    // unsichtbares Ziel um die Schale (größer als sie selbst: man soll sie leicht treffen)
    const chipsZiel = teil(new THREE.CylinderGeometry(0.55, 0.55, 0.6, 12), zielMat, -16.55, 0.75, z + 0.25);
    chipsZiel.castShadow = false;
    chipsZiel.receiveShadow = false;
    chipsZiele.push(chipsZiel);
    const tep = zyl(2.1, 2.1, 0.02, teppichM[i], -16.7, 0.012, z, root, 40);
    tep.castShadow = false;
    // Sofa an der Wand (Sitz, Lehne, Armlehnen)
    kasten(1.0, 0.5, 3.6, p, -19.3, 0.3, z);
    kasten(0.3, 0.6, 3.6, p, -19.75, 0.8, z);
    kasten(1.0, 0.75, 0.25, p, -19.3, 0.42, z - 1.9);
    kasten(1.0, 0.75, 0.25, p, -19.3, 0.42, z + 1.9);
    kasten(1.05, 0.08, 3.9, dunkel, -19.3, 0.04, z).castShadow = false;
    // Sofa über Eck (Rücken zur Bühne)
    kasten(2.6, 0.5, 0.95, p, -17.0, 0.3, z - 2.2);
    kasten(2.6, 0.6, 0.28, p, -17.0, 0.8, z - 2.55);
    // Tisch mit Leuchtkante und einer Kerze
    zyl(0.75, 0.75, 0.06, platte, -16.9, 0.48, z, root, 28);
    zyl(0.1, 0.34, 0.46, dunkel, -16.9, 0.23, z, root, 14);
    zyl(0.76, 0.76, 0.02, i % 2 ? band2 : band, -16.9, 0.44, z, root, 28).castShadow = false;
    zyl(0.06, 0.06, 0.12, leucht({ color: "#ffcf6a" }), -16.9, 0.57, z, root, 10).castShadow = false;
    // sprung: ab dieser Höhe der Füße ist man darüber — aufs Sofa und auf den Tisch kommt man im Sprung (../moebel.js)
    rechtecke.push({ x0: -HX, x1: -18.8, z0: z - 2.05, z1: z + 2.05, sprung: MOEBEL_HOCH.saalSofa }, { x0: -18.3, x1: -15.7, z0: z - 2.7, z1: z - 1.72, sprung: MOEBEL_HOCH.saalSofa });
    kreise.push({ x: -16.9, z, r: 0.8, sprung: MOEBEL_HOCH.saalTisch });
  });
  // je Sitzecke eine Hängelampe unter der VIP-Empore, über der Mitte von Tisch und Sofas (seit 27.11.2026; zuerst stand
  // eine kleine Lampe auf dem Tisch — Nutzer: „eher oben an die Decke des Balkons, sodass der komplette Bereich mit den
  // Sofas beleuchtet wird“). Echtes Licht, das beim Schwarzlicht an bleibt (scene/tischLicht.js baueHaengeLampen).
  // Die Platte der Empore ist 16 cm dick (scene/oben3d.js BODEN_D); das Kabel reicht 1 cm in sie hinein.
  const tischLichter = baueHaengeLampen(root, [-6.6, -0.4, 5.8].map((z) => ({ x: -17.6, z: z - 0.3 })), { decke: EMPORE.hoch - 0.15, haengt: 0.85, licht: !low });
  // Flaschendrehen: auf jedem Tisch liegt eine Flasche (dreht sich um ihre Mitte, der Hals zeigt nach +z)
  // leuchtet ein wenig selbst: die Sitzecken sind dunkel, eine dunkelgrüne Flasche auf dem schwarzen Tisch sah man nicht
  const flaschenM = mat({ color: "#6fe0a0", roughness: 0.15, metalness: 0.1, emissive: "#1f8a52", emissiveIntensity: 0.9 });
  const flaschenTeile = [];
  const flaschenZiele = [];
  FLASCHEN.forEach((f, ecke) => {
    const g = new THREE.Group();
    // (die vierte liegt seit Runde 55 auf dem Teppich der Runde auf dem Dach, ../dachSpiele.js — etwas größer, damit man
    // sie von den Kissen aus sieht)
    g.position.set(f.x, f.dach ? DACH.hoch + 0.11 : 0.585, f.z);
    g.scale.setScalar(f.dach ? 1.9 : 1.45);
    root.add(g);
    const bauch = teil(new THREE.CylinderGeometry(0.052, 0.052, 0.24, 12), flaschenM, 0, 0, -0.05, g);
    bauch.rotation.x = Math.PI / 2;
    const hals = teil(new THREE.CylinderGeometry(0.02, 0.045, 0.16, 10), flaschenM, 0, 0, 0.15, g);
    hals.rotation.x = Math.PI / 2;
    teil(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 10), messing, 0, 0, 0.235, g).rotation.x = Math.PI / 2;
    g.rotation.y = ecke * 2.1;
    flaschenTeile.push(g);
    const ziel = teil(new THREE.CylinderGeometry(f.dach ? 0.6 : 0.36, f.dach ? 0.6 : 0.36, 0.5, 10), zielMat, f.x, f.dach ? DACH.hoch + 0.3 : 0.75, f.z);
    ziel.castShadow = false;
    ziel.receiveShadow = false;
    ziel.userData.ecke = ecke;
    flaschenZiele.push(ziel);
  });
  const kellerSchrift = leuchtschrift("PARTYKELLER", "#ff3f9e", 7.4);
  kellerSchrift.mesh.rotation.y = Math.PI / 2;
  // (bis 25.11. auf 4,6 m — dort liegt jetzt die zweite VIP-Fläche davor; seit 27.11. auf 7,55 statt 7,2 m: darunter
  // hängen die Schilder über den Türen zu den VIP-Räumen)
  kellerSchrift.mesh.position.set(-HX + 0.08, 7.55, -0.4);
  root.add(kellerSchrift.mesh);
  schilder.push(kellerSchrift);

  // ── Podest mit Stange neben der Tanzfläche (Lage: ../tanzen.js STANGE) ──
  const chrom = mat({ color: "#d8dde6", metalness: 0.95, roughness: 0.12 });
  // (zwei: rechts der Tanzfläche und, gespiegelt, links — userData.nr 0 und 1)
  const podestM = mat({ color: "#17171c", roughness: 0.35, metalness: 0.4 });
  const stangeZiele = [STANGE.x, -STANGE.x].map((sx, nr) => {
    zyl(STANGE.podestR, STANGE.podestR + 0.08, STANGE.podestH, podestM, sx, STANGE.podestH / 2, STANGE.z, root, 32);
    zyl(STANGE.podestR + 0.02, STANGE.podestR + 0.02, 0.03, band, sx, STANGE.podestH - 0.02, STANGE.z, root, 32).castShadow = false;
    zyl(0.045, 0.045, H - STANGE.podestH, chrom, sx, (H + STANGE.podestH) / 2, STANGE.z, root, 14);
    zyl(0.14, 0.14, 0.04, chrom, sx, STANGE.podestH + 0.02, STANGE.z, root, 14);
    kreise.push({ x: sx, z: STANGE.z, r: STANGE.podestR });
    const ziel = teil(new THREE.CylinderGeometry(0.75, 0.75, 3.2, 12), zielMat, sx, 1.6 + STANGE.podestH, STANGE.z);
    ziel.castShadow = false;
    ziel.receiveShadow = false;
    ziel.userData.nr = nr;
    return ziel;
  });

  // (die neun Stehtische rund um die Tanzfläche sind seit 26.11.2026 weg — Nutzer: der Raum soll offener sein.
  // Geblieben ist nur der Tisch fürs Armdrücken am Ende der Bar, scene/zweiDinge.js)

  // ── Kisten der Technik neben der Bühne ──
  // (rechts standen bis Runde 81 zwei weitere bei x 14,4 und 15,9 — dort ist jetzt der Notausgang zur Festwiese)
  const caseM = mat({ color: "#1a1a20", roughness: 0.6 });
  const caseKante = mat({ color: "#8b8f99", metalness: 0.8, roughness: 0.35 });
  for (const [x, z, w, h] of [[-14.2, -12.4, 1.6, 0.9], [-15.6, -11.2, 1.1, 1.3]]) {
    kasten(w, h, 0.9, caseM, x, h / 2, z);
    kasten(w + 0.04, 0.05, 0.94, caseKante, x, h, z).castShadow = false;
    kasten(w + 0.04, 0.05, 0.94, caseKante, x, 0.025, z).castShadow = false;
    rechtecke.push({ x0: x - w / 2, x1: x + w / 2, z0: z - 0.45, z1: z + 0.45 });
  }

  // ── Eingang vorn: Tür mit grünem Schild, Fußmatte, Garderobe, Pflanzen, Plakate ──
  // (die Tür selbst ist seit Runde 23 eine echte Öffnung mit zwei Schiebeflügeln: scene/aussen3d.js)
  kasten(1.3, 0.34, 0.06, leucht({ color: "#2fe07a" }), 0, 3.85, HZ - 0.1).castShadow = false;
  const matte = kasten(3.4, 0.02, 1.4, mat({ color: "#3a2f24", roughness: 1 }), 0, 0.012, HZ - 0.9);
  matte.castShadow = false;
  // (die Garderobe mit den Jacken ist seit 26.11.2026 weg: an ihrer Stelle steht die Umkleide — siehe unten)
  // (die vierte Pflanze stand in der rechten Ecke — dort ist jetzt der Aufzug; sie steht nun neben der Tür zum WC)
  // Die dritte steht wieder in der linken Ecke, seit die Umkleide von dort weggezogen ist.
  // (Runde 60: die vierte stand genau vor der neuen Aufzugtür, die in den Raum schaut — jetzt an der Seitenwand des Schachts)
  // (die vierte bei x 17,6 / z 10,7 ist seit Runde 64 weg: Sie stand genau vor dem VIP-Plakat zwischen WC-Tür und Aufzug,
  // und daneben ist kein Platz — links die Treppe zur Empore, rechts der Schacht, davor der Weg zum Aufzug)
  for (const x of [-3.0, 3.0, -19.0]) {
    const p = bogenhanf({ low });
    p.position.set(x, 0, Math.abs(x) > 10 ? 12.6 : HZ - 0.9);
    root.add(p);
    pflanzen.push(p);
    kreise.push({ x, z: p.position.z, r: 0.45 });
  }
  const rahmenM = mat({ color: "#0c0c10", roughness: 0.6 });
  // (bei x 7,4 und 9,2 hingen bis Runde 69 zwei weitere Konzertplakate — dort hängt jetzt die Fotowand)
  [[5.6, 0], [11.0, 3]].forEach(([x, i]) => {
    kasten(1.5, 2.1, 0.05, rahmenM, x, 2.3, HZ - 0.05).castShadow = false;
    // das erste (der Tür am nächsten) wirbt für den VIP-Pass, die anderen sind Konzertplakate
    const p = teil(new THREE.PlaneGeometry(1.36, 1.96), leucht(i === 0 ? { map: tex(600, 840, plakatListe), color: "#d8d8e0" } : { map: tex(160, 230, plakat(31 + i * 7)), color: "#9a9aa8" }), x, 2.3, HZ - 0.09);
    p.rotation.y = Math.PI;
    p.castShadow = false;
  });
  // Fotowand (Runde 69, ../fotowand.js): rechts neben der Tür zwischen VIP-Plakat und Konzertplakat, die Streifen des
  // Abends auf Kork. Das Bild malt fotowand.haenge(liste) neu, sobald ein Streifen dazukommt; Rahmen und Bild liegen
  // wie bei den Plakaten. (Links neben der Tür hängt die Tafel fürs Verstecken — dort war sie zuerst geplant.)
  const FW = FOTOWAND;
  kasten(FW.breit + 0.1, FW.hoch + 0.1, 0.05, rahmenM, FW.x, FW.y, HZ - 0.05).castShadow = false;
  const fwC = document.createElement("canvas");
  fwC.width = WAND_PX.b;
  fwC.height = WAND_PX.h;
  const fwCtx = fwC.getContext("2d");
  maleFotowand(fwCtx, []);
  const fwTex = new THREE.CanvasTexture(fwC);
  fwTex.colorSpace = THREE.SRGBColorSpace;
  fwTex.anisotropy = 4;
  texs.push(fwTex);
  const fwBild = teil(new THREE.PlaneGeometry(FW.breit, FW.hoch), leucht({ map: fwTex, color: "#d0d0d8" }), FW.x, FW.y, HZ - 0.09);
  fwBild.rotation.y = Math.PI;
  fwBild.castShadow = false;
  const fwSchrift = leuchtschrift("FOTOWAND", "#f2e21b", 1.9);
  fwSchrift.mesh.rotation.y = Math.PI;
  fwSchrift.mesh.position.set(FW.x, FW.y + FW.hoch / 2 + 0.3, HZ - 0.06);
  root.add(fwSchrift.mesh);
  schilder.push(fwSchrift);
  // VIP-Plakate mit der Tabelle „Frei – VIP“ (Nutzer 26.11.2026): rechts neben der Tür zum WC und links beim Hof.
  // Eine Textur für beide; [x der Wand, z, Blickrichtung].
  const vipTex = tex(600, 840, plakatTabelle);
  // (rechts seit Runde 64, Nutzer 2.12.2026: „das VIP-Plakat geht in den Fahrstuhl rein“ — es hing bei z 10,0…11,5, der
  // Schacht steht seit Runde 60 ab z 11,28 an derselben Wand. Jetzt mittig zwischen Klo-Tür und Schacht.)
  const zwischenKloUndAufzug = (KLO.tuer.z1 + schachtRechteck(0).z0) / 2;
  for (const [s, z] of [[1, zwischenKloUndAufzug], [-1, TUER_HOF.z0 - 1.5]]) {
    kasten(0.05, 2.1, 1.5, rahmenM, s * (HX - 0.05), 2.3, z).castShadow = false;
    const p = teil(new THREE.PlaneGeometry(1.36, 1.96), leucht({ map: vipTex, color: "#d8d8e0" }), s * (HX - 0.09), 2.3, z);
    p.rotation.y = -s * (Math.PI / 2);
    p.castShadow = false;
  }

  // ── Klo vorn rechts (Lage: ../klo.js): zwei Kabinen, Waschbecken, Kritzelwand ──
  // Ein eigener, geschlossener Raum (Nutzer 25.11.2026: „getrennter von dem Ganzen“): außen dunkle Wände wie der
  // Saal, eine Decke und eine Tür, die aufgeht, wenn jemand davorsteht. Innen leuchten Kacheln, Decke und Porzellan
  // matt selbst (wie unter Neonröhren) — eine eigene Lampe gibt es nicht, die Zahl der Lichter im Saal bleibt gleich.
  const KL = KLO;
  const WD = 0.12;
  const porzellan = leucht({ color: "#dfe3ea" });
  const kloMitteX = (KL.x0 + KL.x1) / 2;
  const kloTuerM = (KL.tuer.z0 + KL.tuer.z1) / 2;
  const ohneSchatten = (o) => {
    o.castShadow = false;
    o.receiveShadow = false;
    return o;
  };
  // Wand zum Saal mit Türöffnung (Sturz darüber), vordere Wand, Dach — außen dunkel
  const kloAussen = mat({ color: "#26232e", roughness: 0.9 });
  const TUER_H = 2.35;
  const kloTief = KL.z1 - KL.z0;
  kasten(WD, KL.hoch, KL.z1 - KL.tuer.z1, kloAussen, KL.x0, KL.hoch / 2, (KL.tuer.z1 + KL.z1) / 2);
  kasten(WD, KL.hoch - TUER_H, KL.tuer.z1 - KL.tuer.z0, kloAussen, KL.x0, TUER_H + (KL.hoch - TUER_H) / 2, kloTuerM);
  kasten(WD, KL.hoch, KL.tuer.z0 - KL.z0, kloAussen, KL.x0, KL.hoch / 2, (KL.z0 + KL.tuer.z0) / 2);
  kasten(KL.x1 - KL.x0 + WD, KL.hoch, WD, kloAussen, kloMitteX, KL.hoch / 2, KL.z0);
  kasten(KL.x1 - KL.x0 + WD, 0.12, kloTief + WD, kloAussen, kloMitteX, KL.hoch + 0.06, (KL.z0 + KL.z1) / 2);
  // seit das WC außen steht, braucht es auch hinten und an der Seite eine Außenwand (vorher waren das die Wände des Saals)
  kasten(KL.x1 - KL.x0 + WD, KL.hoch, WD, kloAussen, kloMitteX, KL.hoch / 2, KL.z1 + WD / 2 + 0.01);
  kasten(WD, KL.hoch, kloTief + WD, kloAussen, KL.x1 + WD / 2 + 0.01, KL.hoch / 2, (KL.z0 + KL.z1) / 2);
  // Innen: Kacheln als Futter vor allen vier Wänden (nur von innen zu sehen), darüber die leuchtende Decke.
  // Die Kacheln sind ein Bild von 60 cm Kante (zwei mal zwei Kacheln); jede Wand zeigt so viele, wie auf sie passen —
  // einfarbig grau wirkte der Raum wie ein leerer Kasten.
  const wandKachelM = leucht({ map: tex(64, 64, (c) => {
    c.fillStyle = "#8f96a6";
    c.fillRect(0, 0, 64, 64);
    for (const [kx, ky, farbe] of [[0, 0, "#e3e7ee"], [32, 0, "#d6dbe4"], [0, 32, "#d9dee7"], [32, 32, "#e6eaf0"]]) {
      c.fillStyle = farbe;
      c.fillRect(kx + 1, ky + 1, 30, 30);
    }
  }, [1, 1]), color: "#858b9a" });
  const futter = (w, h, x, y, z, ry) => {
    const geo = new THREE.PlaneGeometry(w, h);
    for (let i = 0, uv = geo.attributes.uv; i < uv.count; i += 1) uv.setXY(i, (uv.getX(i) * w) / 0.6, (uv.getY(i) * h) / 0.6);
    const o = ohneSchatten(teil(geo, wandKachelM, x, y, z));
    o.rotation.y = ry;
    return o;
  };
  const innenX = KL.x0 + WD / 2 + 0.004;
  futter(KL.z1 - KL.tuer.z1, KL.hoch, innenX, KL.hoch / 2, (KL.tuer.z1 + KL.z1) / 2, Math.PI / 2);
  futter(KL.tuer.z1 - KL.tuer.z0, KL.hoch - TUER_H, innenX, TUER_H + (KL.hoch - TUER_H) / 2, kloTuerM, Math.PI / 2);
  futter(KL.tuer.z0 - KL.z0, KL.hoch, innenX, KL.hoch / 2, (KL.z0 + KL.tuer.z0) / 2, Math.PI / 2);
  futter(KL.x1 - KL.x0, KL.hoch, kloMitteX, KL.hoch / 2, KL.z0 + WD / 2 + 0.004, 0);
  futter(kloTief, KL.hoch, KL.x1 - 0.004, KL.hoch / 2, (KL.z0 + KL.z1) / 2, -Math.PI / 2);
  futter(KL.x1 - KL.x0, KL.hoch, kloMitteX, KL.hoch / 2, KL.z1 - 0.004, Math.PI);
  const kloDecke = ohneSchatten(teil(new THREE.PlaneGeometry(KL.x1 - KL.x0, kloTief), leucht({ color: "#aeb4c2" }), kloMitteX, KL.hoch - 0.004, (KL.z0 + KL.z1) / 2));
  kloDecke.rotation.x = Math.PI / 2;
  // Tür: ein Blatt, das außen an der Wand entlang zur Seite fährt, sobald jemand davor oder dahinter steht
  const tuerBreit = KL.tuer.z1 - KL.tuer.z0;
  const tuerBlattM = mat({ color: "#2f5f86", roughness: 0.5, metalness: 0.2 });
  const tuerBlatt = kasten(0.06, TUER_H, tuerBreit + 0.1, tuerBlattM, KL.x0 - WD / 2 - 0.04, TUER_H / 2, kloTuerM);
  const tuerSchild = ohneSchatten(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.34, 0.34), leucht({ color: "#f2e21b" })));
  geos.push(tuerSchild.geometry);
  tuerSchild.position.set(-0.04, 0.42, 0);
  tuerBlatt.add(tuerSchild);
  // Rahmen um die Tür: ein Lichtband, an dem man sie im dunklen Saal findet
  const rahmenLicht = leucht({ color: "#f2e21b" });
  ohneSchatten(kasten(0.03, 0.06, tuerBreit + 0.3, rahmenLicht, KL.x0 - WD / 2 - 0.02, TUER_H + 0.06, kloTuerM));
  for (const z of [KL.tuer.z0 - 0.1, KL.tuer.z1 + 0.1]) ohneSchatten(kasten(0.03, TUER_H + 0.06, 0.06, rahmenLicht, KL.x0 - WD / 2 - 0.02, (TUER_H + 0.06) / 2, z));
  let tuerOffen = 0;
  rechtecke.push(
    { x0: KL.x0 - WD / 2, x1: KL.x0 + WD / 2, z0: KL.tuer.z1, z1: KL.z1 },
    { x0: KL.x0 - WD / 2, x1: KL.x0 + WD / 2, z0: KL.z0, z1: KL.tuer.z0 },
    { x0: KL.x0, x1: KL.x1, z0: KL.z0 - WD / 2, z1: KL.z0 + WD / 2 },
  );
  // Kachelboden
  const kloBoden = teil(new THREE.PlaneGeometry(KL.x1 - KL.x0 - WD, KL.z1 - KL.z0 - WD), leucht({ map: tex(64, 64, (c) => {
    c.fillStyle = "#7c8291";
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = "#4c5160";
    c.fillRect(0, 0, 32, 32);
    c.fillRect(32, 32, 32, 32);
  }, [4, 7]), color: "#9aa0ae" }), kloMitteX, 0.014, (KL.z0 + KL.z1) / 2);
  kloBoden.rotation.x = -Math.PI / 2;
  ohneSchatten(kloBoden);
  // zwei Leuchtröhren an der Decke (nur Zeichnung: Lampen kommen keine dazu)
  const roehreM = leucht({ color: "#f4f8ff" });
  for (const z of [KL.z0 + kloTief * 0.3, KL.z0 + kloTief * 0.68]) ohneSchatten(kasten(KL.x1 - KL.x0 - 2.2, 0.05, 0.14, roehreM, kloMitteX, KL.hoch - 0.035, z));
  // Kabinen an der Rückwand: Trennwände dazwischen und Blenden davor, in jeder Kabine bleibt die Mitte offen
  const kabinenWand = leucht({ color: "#3f6f8f" });
  const kabBreit = (KL.x1 - KL.x0) / KABINEN_ZAHL;
  const OFFEN = 1.0; // so breit ist der Eingang einer Kabine
  for (let i = 1; i < KABINEN_ZAHL; i += 1) {
    const x = KL.x0 + kabBreit * i;
    ohneSchatten(kasten(0.08, 2.1, 2.1 - 0.06, kabinenWand, x, 1.2, KL.z1 - 1.05 - 0.03));
    ohneSchatten(kasten(kabBreit - OFFEN, 2.1, 0.08, kabinenWand, x, 1.2, KL.z1 - 2.14));
    rechtecke.push({ x0: x - 0.05, x1: x + 0.05, z0: KL.z1 - 2.1, z1: KL.z1 });
  }
  // (die äußeren Blenden enden 2 cm vor den Kacheln der Seitenwände)
  const randBreit = (kabBreit - OFFEN) / 2 - WD / 2 - 0.02;
  ohneSchatten(kasten(randBreit, 2.1, 0.08, kabinenWand, KL.x0 + WD / 2 + 0.02 + randBreit / 2, 1.2, KL.z1 - 2.14));
  ohneSchatten(kasten(randBreit, 2.1, 0.08, kabinenWand, KL.x1 - 0.02 - randBreit / 2, 1.2, KL.z1 - 2.14));
  const kloZiele = [];
  const kloZiel = (geo, x, y, z, art) => {
    const o = ohneSchatten(teil(geo, zielMat, x, y, z));
    o.userData.klo = art;
    kloZiele.push(o);
  };
  for (const s of SCHUESSELN) {
    ohneSchatten(zyl(0.21, 0.15, 0.42, porzellan, s.x, 0.21, s.z - 0.08, root, 16));
    ohneSchatten(zyl(0.23, 0.23, 0.04, leucht({ color: "#aeb4c0" }), s.x, 0.44, s.z - 0.08, root, 16));
    ohneSchatten(zyl(0.15, 0.15, 0.02, leucht({ color: "#2b4f6b" }), s.x, 0.455, s.z - 0.08, root, 14));
    ohneSchatten(kasten(0.44, 0.52, 0.18, porzellan, s.x, 0.78, s.z + 0.42));
    kreise.push({ x: s.x, z: s.z, r: 0.3 });
    kloZiel(new THREE.BoxGeometry(0.9, 1.3, 1.0), s.x, 0.65, s.z + 0.05, "schuessel");
  }
  // Waschbecken an der rechten Wand: drei in einer Reihe, darüber ein durchgehender Spiegel mit Leuchtkante
  const fussM = leucht({ color: "#8a909c" });
  const hahnM = leucht({ color: "#c9cdd6" });
  for (const b of BECKEN) {
    ohneSchatten(kasten(0.5, 0.14, 0.72, porzellan, b.x + 0.1, 0.92, b.z));
    ohneSchatten(kasten(0.06, 0.82, 0.08, fussM, b.x + 0.22, 0.44, b.z));
    ohneSchatten(kasten(0.04, 0.2, 0.05, hahnM, b.x + 0.24, 1.08, b.z));
    kloZiel(new THREE.BoxGeometry(0.8, 1.7, 1.1), b.x + 0.05, 1.25, b.z, "becken");
  }
  const beckenZ0 = BECKEN[0].z - 0.55;
  const beckenZ1 = BECKEN[BECKEN.length - 1].z + 0.55;
  ohneSchatten(kasten(0.03, 0.95, beckenZ1 - beckenZ0, leucht({ color: "#a9d4f0" }), KL.x1 - 0.04, 1.78, (beckenZ0 + beckenZ1) / 2));
  ohneSchatten(kasten(0.04, 0.05, beckenZ1 - beckenZ0 + 0.1, roehreM, KL.x1 - 0.05, 2.3, (beckenZ0 + beckenZ1) / 2));
  // Echter Spiegel (seit 27.11.2026, Wunsch des Nutzers): eine Spiegelfläche knapp vor der hellblauen Platte. Dafür
  // zeichnet der Browser die Szene ein zweites Mal — deshalb nur, solange man selbst im WC steht (saalSzene.js
  // schaltet ihn), mit kleinem Bild (512 × 256) und gar nicht im Sparmodus (dort bleibt die hellblaue Platte).
  let kloSpiegel = null;
  if (!low) {
    const sg = new THREE.PlaneGeometry(beckenZ1 - beckenZ0 - 0.06, 0.89);
    geos.push(sg);
    kloSpiegel = new Reflector(sg, { textureWidth: 512, textureHeight: 256, color: 0xc9d6e2, clipBias: 0.003 });
    kloSpiegel.position.set(KL.x1 - 0.062, 1.78, (beckenZ0 + beckenZ1) / 2);
    kloSpiegel.rotation.y = -Math.PI / 2;
    kloSpiegel.visible = false;
    root.add(kloSpiegel);
  }
  rechtecke.push({ x0: BECKEN[0].x - 0.15, x1: KL.x1, z0: BECKEN[0].z - 0.36, z1: BECKEN[BECKEN.length - 1].z + 0.36 });
  // Pissoirs an der Wand zum Saal, zwischen Tür und Kabinen, mit einer Trennblende dazwischen
  for (const p of PISSOIRS) {
    ohneSchatten(kasten(0.3, 0.62, 0.4, porzellan, KL.x0 + WD / 2 + 0.17, 0.82, p.z));
    ohneSchatten(zyl(0.17, 0.11, 0.2, porzellan, KL.x0 + WD / 2 + 0.3, 0.52, p.z, root, 14));
    ohneSchatten(kasten(0.05, 0.1, 0.05, hahnM, KL.x0 + WD / 2 + 0.1, 1.2, p.z));
    kloZiel(new THREE.BoxGeometry(0.7, 1.4, 0.7), KL.x0 + 0.4, 0.8, p.z, "schuessel");
  }
  ohneSchatten(kasten(0.42, 1.1, 0.05, kabinenWand, KL.x0 + WD / 2 + 0.23, 1.0, (PISSOIRS[0].z + PISSOIRS[1].z) / 2));
  // Kritzelwand an der Innenseite der vorderen Wand: ein Bild, das mit jedem Strich neu gemalt wird
  const kritzelBild = document.createElement("canvas");
  kritzelBild.width = WAND.pxB;
  kritzelBild.height = WAND.pxH;
  const kritzelCtx = kritzelBild.getContext("2d");
  const kritzelEbene = document.createElement("canvas"); // die Striche für sich (siehe klo.js maleAlle)
  kritzelEbene.width = WAND.pxB;
  kritzelEbene.height = WAND.pxH;
  maleWand(kritzelCtx, WAND.pxB, WAND.pxH);
  const kritzelTex = new THREE.CanvasTexture(kritzelBild);
  kritzelTex.colorSpace = THREE.SRGBColorSpace;
  kritzelTex.anisotropy = 4;
  texs.push(kritzelTex);
  const kritzelWand = ohneSchatten(teil(new THREE.PlaneGeometry(WAND.b, WAND.h), leucht({ map: kritzelTex, color: "#c4c7cf" }), kloMitteX, WAND.y, KL.z0 + WD / 2 + 0.012));
  kritzelWand.userData.klo = "wand";
  kloZiele.push(kritzelWand);
  const wcSchrift = leuchtschrift("WC", "#f2e21b", 1.7);
  wcSchrift.mesh.rotation.y = -Math.PI / 2;
  wcSchrift.mesh.position.set(KL.x0 - 0.09, 2.78, kloTuerM);
  root.add(wcSchrift.mesh);
  schilder.push(wcSchrift);

  // ── Fotobox vorn links: Kabine an der Eingangswand, davor die Kamera auf einer Säule (Lage: ../fotobox.js) ──
  const FB = FOTOBOX;
  const fbTief = FB.z1 - FB.z0;
  const fbMitte = (FB.z0 + FB.z1) / 2;
  const kabineM = mat({ color: "#7a1c2c", roughness: 0.85 });
  for (const s of [-1, 1]) kasten(0.12, FB.hoch, fbTief, kabineM, FB.x + (s * FB.breit) / 2, FB.hoch / 2, fbMitte);
  kasten(FB.breit + 0.12, 0.1, fbTief, kabineM, FB.x, FB.hoch + 0.05, fbMitte);
  kasten(FB.breit - 0.1, 0.02, fbTief - 0.1, mat({ color: "#2a2a33", roughness: 0.9 }), FB.x, 0.012, fbMitte).castShadow = false;
  // Rückwand: leuchtet selbst (bunte Streifen) — in der Kabine hängt keine Lampe, die Zahl der Lichter bleibt gleich
  const rueck = teil(new THREE.PlaneGeometry(FB.breit - 0.14, FB.hoch - 0.1), leucht({ map: tex(256, 192, (c, w, h) => {
    const farben = ["#ff3f9e", "#19d3c5", "#f2e21b", "#2f6bff", "#ff9a1f"];
    for (let i = 0; i < 10; i += 1) {
      c.fillStyle = farben[i % farben.length];
      c.fillRect((i * w) / 10, 0, w / 10 + 1, h);
    }
    c.fillStyle = "rgba(10, 8, 20, 0.45)";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(255, 255, 255, 0.85)";
    const r2 = zufall(53);
    for (let i = 0; i < 26; i += 1) {
      c.beginPath();
      c.arc(r2() * w, r2() * h, 2 + r2() * 5, 0, Math.PI * 2);
      c.fill();
    }
  }), color: "#b8b8c6" }), FB.x, FB.hoch / 2, FB.z1 - 0.06);
  rueck.rotation.y = Math.PI;
  rueck.castShadow = false;
  // Leuchtleiste über dem Eingang und zwei senkrechte an den Kanten
  const fbLicht = leucht({ color: "#fff1d0" });
  kasten(FB.breit - 0.2, 0.06, 0.06, fbLicht, FB.x, FB.hoch - 0.12, FB.z0 + 0.1).castShadow = false;
  for (const s of [-1, 1]) kasten(0.05, FB.hoch - 0.3, 0.05, fbLicht, FB.x + s * (FB.breit / 2 - 0.12), FB.hoch / 2, FB.z0 + 0.05).castShadow = false;
  const fotoSchrift = leuchtschrift("FOTOBOX", "#19d3c5", 3.0);
  fotoSchrift.mesh.rotation.y = Math.PI;
  fotoSchrift.mesh.position.set(FB.x, FB.hoch + 0.5, FB.z0 - 0.02);
  root.add(fotoSchrift.mesh);
  schilder.push(fotoSchrift);
  rechtecke.push({ x0: FB.x - FB.breit / 2 - 0.06, x1: FB.x - FB.breit / 2 + 0.06, z0: FB.z0, z1: FB.z1 }, { x0: FB.x + FB.breit / 2 - 0.06, x1: FB.x + FB.breit / 2 + 0.06, z0: FB.z0, z1: FB.z1 });
  // Kamera: Säule mit Kasten, Linse und einem Ring aus Licht
  zyl(0.08, 0.14, FB.kamera.y - 0.2, caseKante, FB.kamera.x, (FB.kamera.y - 0.2) / 2, FB.kamera.z - 0.2, root, 10);
  // (leuchtet matt selbst: in der dunklen Ecke sah man die schwarze Kamera sonst nicht)
  kasten(0.46, 0.4, 0.3, leucht({ color: "#3b3e4c" }), FB.kamera.x, FB.kamera.y, FB.kamera.z - 0.2).castShadow = false;
  kasten(0.3, 0.05, 0.02, leucht({ color: "#19d3c5" }), FB.kamera.x, FB.kamera.y - 0.28, FB.kamera.z - 0.04).castShadow = false;
  const linse = zyl(0.09, 0.09, 0.08, mat({ color: "#0a0a0e", roughness: 0.1, metalness: 0.6 }), FB.kamera.x, FB.kamera.y, FB.kamera.z - 0.02, root, 16);
  linse.rotation.x = Math.PI / 2;
  const ring = teil(new THREE.TorusGeometry(0.13, 0.02, 6, 20), fbLicht, FB.kamera.x, FB.kamera.y, FB.kamera.z - 0.04);
  ring.castShadow = false;
  kreise.push({ x: FB.kamera.x, z: FB.kamera.z - 0.2, r: 0.3 });
  // Ziele fürs Fadenkreuz: die Kamera und das Innere der Kabine
  const fotoZiele = [teil(new THREE.BoxGeometry(0.9, 1.4, 0.8), zielMat, FB.kamera.x, FB.kamera.y - 0.3, FB.kamera.z - 0.2), teil(new THREE.BoxGeometry(FB.breit - 0.3, FB.hoch - 0.2, 0.3), zielMat, FB.x, FB.hoch / 2, FB.z1 - 0.25)];
  for (const z2 of fotoZiele) {
    z2.castShadow = false;
    z2.receiveShadow = false;
  }

  // ── Umkleide neben der Fotobox, zum Eingang hin (dort hing bis 26.11.2026 die Garderobe): Kabine mit Spiegel (Lage: ../fotobox.js UMKLEIDE) ──
  const UK = UMKLEIDE;
  const ukTief = UK.z1 - UK.z0;
  const ukMitte = (UK.z0 + UK.z1) / 2;
  const ukWand = mat({ color: "#3a2a5c", roughness: 0.85 });
  for (const s of [-1, 1]) kasten(0.12, UK.hoch, ukTief, ukWand, UK.x + (s * UK.breit) / 2, UK.hoch / 2, ukMitte);
  kasten(UK.breit + 0.12, 0.1, ukTief, ukWand, UK.x, UK.hoch + 0.05, ukMitte);
  kasten(UK.breit - 0.1, 0.02, ukTief - 0.1, mat({ color: "#2a2a33", roughness: 0.9 }), UK.x, 0.012, ukMitte).castShadow = false;
  // Spiegel an der Rückwand (leuchtet selbst — ein echtes Spiegelbild gibt es nicht: die Kamera zeigt einen von vorn)
  const spiegelRahmen = teil(new THREE.PlaneGeometry(UK.breit - 0.5, UK.hoch - 0.5), leucht({ color: "#c9982f" }), UK.x, UK.hoch / 2, UK.z1 - 0.07);
  spiegelRahmen.rotation.y = Math.PI;
  spiegelRahmen.castShadow = false;
  const spiegel = teil(new THREE.PlaneGeometry(UK.breit - 0.7, UK.hoch - 0.7), leucht({ color: "#9cc4e0" }), UK.x, UK.hoch / 2, UK.z1 - 0.09);
  spiegel.rotation.y = Math.PI;
  spiegel.castShadow = false;
  // aufgezogener Vorhang, schmal an der Seitenwand zusammengeschoben (halb zugezogen verdeckte er die Figur, wenn
  // man sich von vorn ansah — Nutzer 24.11.2026); Leuchtleiste über dem Eingang, Schild
  kasten(UK.breit * 0.1, UK.hoch - 0.25, 0.14, mat({ color: "#7a1c2c", roughness: 0.9 }), UK.x - UK.breit * 0.44, (UK.hoch - 0.25) / 2, UK.z0 + 0.1);
  const ukLicht = leucht({ color: "#fff1d0" });
  kasten(UK.breit - 0.2, 0.06, 0.06, ukLicht, UK.x, UK.hoch - 0.12, UK.z0 + 0.1).castShadow = false;
  const ukSchrift = leuchtschrift("UMKLEIDE", "#ff3f9e", 2.6);
  ukSchrift.mesh.rotation.y = Math.PI;
  ukSchrift.mesh.position.set(UK.x, UK.hoch + 0.45, UK.z0 - 0.02);
  root.add(ukSchrift.mesh);
  schilder.push(ukSchrift);
  rechtecke.push({ x0: UK.x - UK.breit / 2 - 0.06, x1: UK.x - UK.breit / 2 + 0.06, z0: UK.z0, z1: UK.z1 }, { x0: UK.x + UK.breit / 2 - 0.06, x1: UK.x + UK.breit / 2 + 0.06, z0: UK.z0, z1: UK.z1 });
  const ukZiel = teil(new THREE.BoxGeometry(UK.breit - 0.3, UK.hoch - 0.2, 0.3), zielMat, UK.x, UK.hoch / 2, UK.z1 - 0.25);
  ukZiel.castShadow = false;
  ukZiel.receiveShadow = false;

  // ── Lampen: feste Zahl (technik.licht färbt und dimmt die ersten vier) ──
  const hemi = new THREE.HemisphereLight("#b9b2ff", "#1a1420", 0.34);
  const spotA = new THREE.SpotLight("#ff3f9e", 80, 30, 0.85, 0.7, 1.2);
  spotA.position.set(-3.5, H - 0.6, -2.4);
  spotA.target.position.set(-2, 0, -2.4);
  const spotB = new THREE.SpotLight("#19d3c5", 80, 30, 0.85, 0.7, 1.2);
  spotB.position.set(3.5, H - 0.6, -2.4);
  spotB.target.position.set(2, 0, -2.4);
  if (!low) {
    spotA.castShadow = true;
    spotA.shadow.mapSize.set(1024, 1024);
    spotA.shadow.bias = -0.002;
    spotA.shadow.camera.near = 1;
    spotA.shadow.camera.far = 16;
  }
  const fuell = new THREE.DirectionalLight("#ffffff", 0.22);
  fuell.position.set(2, 6, 9);
  const barLicht = new THREE.PointLight("#ffb860", 26, 13, 1.6);
  barLicht.position.set(15.4, 3.3, barM);
  const sitzLicht = new THREE.PointLight("#c890ff", 22, 13, 1.6);
  sitzLicht.position.set(-16.2, 3.2, -0.4);
  const buehnenLicht = new THREE.PointLight("#ffffff", 18, 11, 1.5);
  buehnenLicht.position.set(0, 3.6, -10.2);
  const eingangLicht = new THREE.PointLight("#9fffc8", 14, 11, 1.6);
  eingangLicht.position.set(0, 3.4, 11.6);
  root.add(hemi, spotA, spotA.target, spotB, spotB.target, fuell, barLicht, sitzLicht, buehnenLicht, eingangLicht);

  // Leistung: alle festen Möbel je Material zu einer Form verschmelzen (Hocker, Stehtische, Sofas, Kisten …).
  // Nicht dabei: was zittert (Gläser, Chips), was man mit dem Fadenkreuz trifft (unsichtbare Ziele) und alles, was
  // in einer eigenen Gruppe steckt (Flaschen, Technik, Dach).
  const beweglich = new Set([glasM, schaleM, chipsM, zielMat, barZiel.material, tuerBlattM, ...saftM]);
  geos.push(...verschmelze(root, (o) => !beweglich.has(o.material) && o !== boden && o !== kritzelWand && !stangeZiele.includes(o)));
  // Was im Bass zittert: Gläser auf dem Tresen und die Chips-Schalen (je stärker der Regler „Bass“, desto mehr)
  const zitter = [];
  root.traverse((o) => {
    if (o.isMesh && (o.material === glasM || saftM.includes(o.material) || o.material === schaleM || o.material === chipsM)) zitter.push({ o, y: o.position.y, x: o.position.x });
  });

  // die Halle unter dem Keller (Ziel der Abfahrt). Solange die Kamera tief unten ist, wird vom Saal nur noch die
  // Technik gezeichnet (Plattformen, Flammen, Konfetti) — alles andere läge hinter der Hallendecke.
  let huelleListe = null;
  const unterwelt = baueUnterwelt({
    root,
    low,
    schaechte: SCHAECHTE,
    farben: technik.farben,
    // (Schiene, Röhre und Unterwasser-Halle der Achterbahn bleiben: unter Wasser wird der Saal ausgeblendet, sie nicht)
    huelle: () => (huelleListe ||= root.children.filter((o) => !o.isLight && o !== technik.gruppe && o !== unterwelt.gruppe && o !== kaefigRoot && o !== bahn3d.gruppe && !bahn3d.hallen.includes(o))),
  });
  const blitzWeiss = new THREE.Color("#e6efff");
  const BUEHNENLICHT_Y = buehnenLicht.position.y;
  const hemiGrund = hemi.color.clone();
  // Lampen, die im Schwarzlicht mit ausgehen (technik.licht)
  const mehrLicht = [...[barLicht, sitzLicht, eingangLicht].map((licht) => ({ licht, basis: licht.intensity })), ...tischLichter.lichter];
  const SPOT_Y = spotA.position.y;
  // Ruhelage der Lampen, die mit der Achterbahn fahren
  const SPOT_A = spotA.position.clone();
  const SPOT_A_ZIEL = spotA.target.position.clone();
  const SPOT_B = spotB.position.clone();
  const SPOT_B_ZIEL = spotB.target.position.clone();
  const BUEHNENLICHT = buehnenLicht.position.clone();
  let zugLichtAn = false;
  // Fensterfront zum Spaßraum: liegt sie im Bild, müssen die Geräte dahinter gezeichnet werden (sonst nicht — Leistung)
  const fensterBox = new THREE.Box3(new THREE.Vector3(-HX - 0.6, SPASS_FENSTER.y0, SPASS_FENSTER.z0), new THREE.Vector3(-HX + 0.05, SPASS_FENSTER.y1, SPASS_FENSTER.z1));
  const fensterSicht = new THREE.Frustum();
  const fensterM = new THREE.Matrix4();
  function fensterImBild(cam) {
    if (!cam || cam.position.x < -HX) return false;
    cam.updateMatrixWorld();
    fensterM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    return fensterSicht.setFromProjectionMatrix(fensterM).intersectsBox(fensterBox);
  }
  let blauWar = false; // das Eingangslicht war eben noch Blaulicht (Razzia) — danach bekommt es seine Farbe zurück
  function update(dt, time, ctx) {
    technik.update(dt, time, ctx);
    aussen.update(dt, time, ctx.tueren, ctx.spassTuer);
    notausgang.update(dt, !!ctx.notausgang);
    // Leistung (26.11.2026): Die Geräte im Spaßraum und der Bulle kosten gut 300 Zeichenaufrufe — und wurden auch vom
    // Saal aus hinter der Wand gezeichnet. Zu sehen sind sie nur westlich der Saalwand (Hof, Spaßraum), durch die offene
    // Hoftür und von weit oben (Dach, Rutsche, Flug). Wände, Decke und Dach des Spaßraums bleiben immer.
    const kk = ctx.kamera;
    // (seit 27.11.2026 auch vom Saal aus, sobald die Fensterfront über den Sitzecken im Bild liegt)
    const spassSicht = !kk || kk.x < -SAAL.halbX + 0.2 || kk.y > 6 || (aussen.offen[1] > 0.02 && Math.hypot(kk.x - THo.x, kk.z - (THo.z0 + THo.z1) / 2) < 12) || fensterImBild(ctx.kameraObj);
    spass.spiele.gruppe.visible = spassSicht;
    spass.lukas.gruppe.visible = spassSicht; // (Runde 45: Hau den Lukas genauso)
    aussen.huepfburg.gruppe.visible = spassSicht; // (die Hüpfburg steht seit Runde 46 im Hof — dort gilt dasselbe)
    spass.bulle.visible = spassSicht;
    // (die Gogo-Käfige steigen bei „Dach auf“ über die Tanzfläche hinaus und fahren bei der Abfahrt mit hinunter)
    // (beim Kippboden bleiben die Käfige stehen)
    oben.update(dt, time, ctx.kaefige, kaefigHoch(ctx.flug?.kipp ? 0 : technik.flugHoch), ctx.vipTueren || [], { spielt: technik.spielt, takt: technik.takt, kick: technik.kick });
    // Himmel und Stadt: bei offenem Dach — und sobald man draußen steht oder durch eine offene Tür hinaussehen kann
    // (Achterbahn: das Dach geht nur für die Rückkehr auf — ohne Feuerwerk und Drohnen; die Stadt ist zu sehen,
    // sobald das Tor offen ist oder der Zug fährt)
    const bahn = ctx.flug && ctx.flug.bahn ? ctx.flug.bahn : null;
    // (Runde 46: der Kippboden auch nicht — das Dach bleibt zu; mit seiner Zeit lief draußen das Feuerwerk von „Dach auf“)
    const dachFl = bahn ? { offen: ctx.flug.offen, sek: null, oben: false, hoehe: 0 } : ctx.flug && !ctx.flug.unten && !ctx.flug.kipp ? ctx.flug : null;
    // die Kamera ist in einer Halle unter der Stadt (fährt mit): dort sieht man nur die Halle, Schiene und Zug
    // (seit Runde 38 drei Hallen: Unterwasser, Lava-Höhle, Weltraum — ../achterbahn.js HALLEN)
    const k = ctx.kamera;
    const unterWasser = !!(bahn && bahn.unterwegs && k && halleBei([k.x, k.y, k.z]));
    // (ctx.himmelFest: Prüfstand — der Himmel steht wie bis Runde 58 fest um den Saal)
    dach.update(dt, time, dachFl, ctx.punktMass, technik.spielt ? technik.kick : 0, technik.spielt ? technik.takt : null, !!ctx.aussen || aussen.offen[0] > 0.02 || aussen.offen[1] > 0.02 || notausgang.offen > 0.02 || !!(bahn && (bahn.tor > 0.001 || bahn.unterwegs) && !unterWasser), ctx.himmelFest ? null : ctx.kamera || null);
    // (3.12.2026: die LED-Tanzfläche der Festwiese läuft im Takt des Saals)
    bahn3d.feld.wiese.musik(technik.spielt, technik.takt, technik.kick, technik.farben);
    bahn3d.update(dt, time, { bahn, sichtbar: dach.draussenAn, kamera: ctx.kamera || null, uhr: ctx.uhr ?? null });
    // Geisterbahn (Runde 71): wie die Festwiese nur, wenn draußen gezeichnet wird — oder man selbst im Wagen sitzt
    geister.gruppe.visible = dach.draussenAn || !!ctx.geister;
    if (geister.gruppe.visible) geister.update(dt, time, ctx.uhr ?? Date.now(), { kamera: ctx.kameraObj || null, mein: ctx.geister || null, drin: !!ctx.geister && !!ctx.kameraObj && geister.imHaus(ctx.kameraObj.position) });
    unterwelt.update(dt, time, { fl: ctx.flug || null, kick: technik.spielt ? technik.kick : 0.12, bass: technik.bass, kameraY: ctx.kameraY || 0, daempfen: !!ctx.daempfen, schlag: technik.spielt ? technik.takt : null, dropIn: technik.dropIn, ausblenden: unterWasser });
    hockey.update(dt);
    geld.update(dt);
    keller.update(dt, ctx.kabTueren);
    // Klotür: fährt auf, solange jemand in ihrer Nähe steht (ctx.kloTuer), und danach wieder zu
    tuerOffen += ((ctx.kloTuer ? 1 : 0) - tuerOffen) * Math.min(1, dt * 7);
    tuerBlatt.position.z = kloTuerM + tuerOffen * (tuerBreit + 0.12);
    const hub = technik.kick * technik.bass;
    zitter.forEach((t, i) => {
      t.o.position.y = t.y + hub * 0.012 * (i % 2 ? 1 : 0.6);
      t.o.position.x = t.x + Math.sin(time * 47 + i * 1.7) * hub * 0.006;
    });
    technik.licht({ spotA, spotB, fuell, hemi, buehne: buehnenLicht, mehr: mehrLicht });
    // Razzia: das Licht am Eingang blinkt blau und rot (keine neue Lampe — die am Eingang wird umgefärbt)
    if (ctx.blaulicht) {
      eingangLicht.color.set(ctx.blaulicht === 2 ? "#ff2a3a" : "#3d7bff");
      eingangLicht.intensity = 48;
      blauWar = true;
    } else if (blauWar) {
      eingangLicht.color.set("#9fffc8");
      blauWar = false;
    }
    // „Dach auf“: die beiden Strahler über der Tanzfläche steigen mit ihr (die Zahl der Lichter bleibt gleich);
    // jede Rakete, die platzt, taucht den Saal kurz in ihre Farbe
    const flugHoch = technik.flugHoch;
    for (const s of [spotA, spotB]) {
      s.position.y = SPOT_Y + flugHoch;
      s.target.position.y = flugHoch;
    }
    hemi.color.copy(hemiGrund);
    if (dach.blitz.hell > 0.01) {
      hemi.color.lerp(dach.blitz.farbe, Math.min(0.75, dach.blitz.hell));
      hemi.intensity += dach.blitz.hell * 0.55;
    }
    // die Lampe über dem Pult fährt mit der Plattform des DJs (hinauf wie hinunter)
    buehnenLicht.position.y = BUEHNENLICHT_Y + buehneHoch(flugHoch);
    // Achterbahn: die beiden Strahler über der Tanzfläche und die Lampe über dem Pult fahren mit dem Zug — so sind
    // die Fahrgäste auch draußen und im Tunnel hell (keine neue Lampe)
    if (technik.imZug) {
      for (const [s, ruhe, ziel] of [[spotA, SPOT_A, SPOT_A_ZIEL], [spotB, SPOT_B, SPOT_B_ZIEL]]) {
        s.position.copy(ruhe).applyMatrix4(technik.zugMatrix);
        s.target.position.copy(ziel).applyMatrix4(technik.zugMatrix);
      }
      buehnenLicht.position.copy(BUEHNENLICHT).applyMatrix4(technik.zugMatrix);
      zugLichtAn = true;
    } else if (zugLichtAn) {
      spotA.position.copy(SPOT_A);
      spotA.target.position.copy(SPOT_A_ZIEL);
      spotB.position.copy(SPOT_B);
      spotB.target.position.copy(SPOT_B_ZIEL);
      buehnenLicht.position.copy(BUEHNENLICHT);
      zugLichtAn = false;
    }
    // in der Halle unter dem Keller: das Grundlicht nimmt die Farbe des Kerns an; trifft ein Blitz die Tanzfläche,
    // leuchtet alles kurz auf
    const tiefe = Math.max(0, Math.min(1, -flugHoch / 20));
    if (tiefe > 0) {
      hemi.color.lerp(unterwelt.kernFarbe, 0.5 * tiefe);
      hemi.intensity += 0.32 * tiefe;
    }
    // Blitze (Halle unten, Lichtgewitter im Saal): kurzer kalter Schein
    const blitzHell = Math.max(unterwelt.blitz.hell, ctx.blitzHell || 0);
    if (blitzHell > 0.01) {
      hemi.color.lerp(blitzWeiss, Math.min(0.8, blitzHell));
      hemi.intensity += blitzHell * 0.9;
    }
    // die Lichtbänder an Säulen und Tresen pumpen im Takt mit, in den Farben der laufenden Stimmung
    const puls = (0.35 + 0.65 * technik.kick) * (1 - 0.75 * technik.uvAnteil);
    band.color.copy(technik.farben.b).multiplyScalar(puls);
    band2.color.copy(technik.farben.a).multiplyScalar(puls);
    // Leuchtschriften flackern kaum merklich
    kellerSchrift.mat.color.set("#ff3f9e").multiplyScalar(0.8 + 0.2 * Math.sin(time * 1.7));
    barSchrift.mat.color.set("#f2e21b").multiplyScalar(0.85 + 0.15 * Math.sin(time * 2.3 + 1));
  }

  function dispose() {
    bahn3d.dispose();
    geister.dispose();
    rutsche.dispose();
    spass.dispose();
    technik.dispose();
    unterwelt.dispose();
    kloSpiegel?.dispose();
    dach.dispose();
    hockey.dispose();
    pong.dispose();
    arm.dispose();
    aussen.dispose();
    notausgang.dispose();
    oben.dispose();
    keller.dispose();
    anbau.dispose();
    geld.dispose();
    tischLichter.dispose();
    geos.forEach((g) => g.dispose());
    mats.forEach((x) => x.dispose());
    texs.forEach((t) => t.dispose());
    for (const s of schilder) {
      s.mesh.geometry.dispose();
      s.mat.dispose();
      s.tex.dispose();
    }
    pflanzen.forEach(pflanzeEntsorgen);
  }

  return {
    root,
    technik,
    /** Bar: Ziel fürs Fadenkreuz und der Platz des Barkeepers hinter dem Tresen. */
    bar: { teile: [barZiel], keeper: { x: BAR.x + 1.55, z: barM }, davor: BAR.x - 2.0 },
    /** Sofas: Ziele fürs Fadenkreuz (hinsetzen). */
    sofas: { teile: sofaZiele },
    /** Chips-Schalen: Ziele fürs Fadenkreuz. */
    chips: { teile: chipsZiele },
    /**
     * Klo: Ziele fürs Fadenkreuz (userData.klo = "schuessel" | "becken" | "wand") und die Kritzelwand —
     * kritzel(striche) malt sie neu ([{ p: [[x, y], …], f: Stift }]).
     */
    klo: {
      teile: kloZiele,
      kritzel: (striche) => {
        maleAlle(kritzelCtx, kritzelEbene, striche, WAND.pxB, WAND.pxH);
        kritzelTex.needsUpdate = true;
      },
    },
    /** Umkleide: Ziel fürs Fadenkreuz (der Spiegel). */
    umkleide: { teile: [ukZiel] },
    /** Fotobox: Ziele fürs Fadenkreuz (Kamera und Rückwand der Kabine). */
    fotobox: { teile: fotoZiele },
    /** Fotowand im Eingang (../fotowand.js): haenge(liste) malt sie mit diesen Streifen neu (neuester zuerst). */
    fotowand: {
      haenge: (liste) => {
        maleFotowand(fwCtx, liste);
        fwTex.needsUpdate = true;
      },
    },
    /** Flaschendrehen: Ziele fürs Fadenkreuz (userData.ecke) und die Flaschen selbst (rotation.y = Winkel). */
    flaschen: { teile: flaschenZiele, gruppen: flaschenTeile },
    /** Stange: Ziel fürs Fadenkreuz. */
    stange: { teile: stangeZiele },
    /** Airhockey-Tisch (scene/hockey3d.js). */
    hockey,
    /** Bierpong-Tisch (scene/bierpong3d.js): ziel, setze, wurf, zeige, update. */
    pong,
    /** Stehtisch fürs Armdrücken: ziele (userData.seite). */
    arm,
    /** Draußen (scene/aussen3d.js): ziele.doener, offen = [Eingang, Hoftür]. */
    aussen,
    /** Notausgang zur Festwiese (Runde 81, scene/notausgang3d.js): offen 0 … 1. */
    notausgang,
    /** Rutsche vom Dach in den Pool: ziel = unsichtbarer Kasten an der Treppe (E). */
    rutsche,
    /** Festwiese (Runde 59, scene/festwiese3d.js): ziele (rad, schiess, taxi), zielReihen, schiessRunde, treffer, bestenliste. */
    wiese: bahn3d.feld.wiese,
    /** Geisterbahn (Runde 71, scene/geisterbahn3d.js): ziele.kasse, update, kameraDrin, imHaus, vorRender, nachRender, wackeln. */
    geister,
    /** Spaßraum: ziele.bulle (E), update(lage des Bullen), bestenliste(liste). */
    spass,
    /** Der echte Spiegel über den Waschbecken im WC (null im Sparmodus): die Szene schaltet ihn nur ein, wenn man dort steht. */
    kloSpiegel,
    /** Oben (scene/oben3d.js): ziele.kaefige, konfetti, aufzugUnten, aufzugOben, bar2. */
    oben,
    /** Untergeschoss (scene/keller3d.js): ziele.aufzug, ziele.karaoke, karaokeLoecher, karaokeAn(k). */
    keller,
    /** Anbau mit Billardzimmer und Eisbar (scene/anbau3d.js): ziele, billard, figur, update, keeperGibt. */
    anbau,
    /** Scheine an den Stangen: setze([rechts, links]), wurf(nr, von, zahl). */
    geld,
    /** In diesem Bild geplatzte Raketen ({ x, y, z, gross }) — der Aufrufer leert die Liste. */
    knalle: dach.knalle,
    /** Rakete von der Rampe auf dem Dach (Runde 55) — siehe scene/dach.js rakete. */
    rakete: (rk) => dach.rakete(rk),
    /** Teleskop auf dem Dach: der Mond mit Gesicht (Geheimnis). */
    mondGesicht: (an) => dach.mondGesicht(an),
    /** In diesem Bild gestartete Raketen ({ x, y, z }) — der Aufrufer leert die Liste. */
    starts: dach.starts,
    /** Salve des DJs: acht Raketen auf einmal (nur während „Dach auf“). */
    salve: dach.salve,
    /** Wetter über der Stadt: Wolkendecke und Blitzschein (scene/dach.js wetter). */
    wetter: dach.wetter,
    /** Die Halle unter dem Keller: schub() lässt Ringe und Blitze durchdrehen (Überladung). */
    unterwelt,
    /** Was erst bei „Dach auf“ zu sehen ist, vorab für die Grafikkarte übersetzen. */
    vorbereiten: (renderer, camera, scene) => {
      unterwelt.vorbereiten(renderer, camera, scene, [technik.gruppe]);
      for (const g of [...dach.spaeter, ...technik.spaeter, bahn3d.gruppe]) renderer.compileAsync?.(g, camera, scene)?.catch?.(() => {});
      // (die Hallen der Achterbahn sind unsichtbar — übersetzt wird nur Sichtbares: dafür kurz einschalten)
      for (const g of bahn3d.hallen) {
        const war = g.visible;
        g.visible = true;
        renderer.compileAsync?.(g, camera, scene)?.catch?.(() => {});
        g.visible = war;
      }
    },
    update,
    dispose,
    schattenLicht: low ? null : spotA,
    // wo Blobs nicht hinkönnen (um den Blob-Radius vergrößert); umgehen: der Wegfinder führt außen herum
    hindernisse: {
      grenzeX: HX - 0.15 - BLOB,
      grenzeZ: HZ - 0.15 - BLOB,
      kreise: kreise.map((k) => ({ x: k.x, z: k.z, r: k.r + BLOB, sprung: k.sprung })),
      rechtecke: rechtecke.map((r) => ({ x0: r.x0 - BLOB, x1: r.x1 + BLOB, z0: r.z0 - BLOB, z1: r.z1 + BLOB, umgehen: !!r.umgehen, sprung: r.sprung })),
    },
  };
}
