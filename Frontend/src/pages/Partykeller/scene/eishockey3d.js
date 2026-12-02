// scene/eishockey3d.js — die Eisfläche in der Eisbar (Runde 60, Nutzer 1.12.2026: „Was genau war der Sinn der Eisbar …
// irgendwie das ganze verbessern (Eishockey, Schlittschuh?)“): Eis mit Linien, Banden, zwei Tore, Puck, Anzeigetafel —
// und Schlittschuhe für jeden, der in der Eisbar ist. Maße und Rechnung: ../eishockey.js (Server: eishockey.js).
//
// Keine Flächen aufeinander (Nutzer 1.12.2026 zum dritten Mal: „ganz wichtig für weitere Objekte“): Jede Bande ist EIN
// Kasten mit eigenem Abschluss (Holm oben, Fußleiste unten — beide breiter als der Kasten, ihre Flächen liegen also vor
// seinen); wo zwei Banden im Eck zusammenstoßen, endet die eine an der Innenseite der anderen, Holm und Fußleiste jeweils
// an deren Holm und Fußleiste. Das Eis liegt neben dem Reifboden der Bar, nicht darüber. Netze sind einzelne Flächen
// zwischen den Rohren.
import * as THREE from "three";
import { EIS, MITTE, PUCK, TOR, TOR_X, DT, MAX_SCHRITTE, SCHLAG_PAUSE_MS, TEAMS, TEAM_FARBEN, anlaufen, schritt, schuss } from "../eishockey.js";
import { EIS_HALLE, EIS_RAUM } from "../anbau.js";
import { verschmelze } from "./verschmelzen.js";

const BANDE = { dick: 0.12, hoch: 0.95, holm: 0.07, fuss: 0.12 };
/**
 * Lücken in der Westbande zur Bar hin (dort geht man aufs Eis): eine gleich hinter der Ecke der Hallenwand, eine vorn
 * bis zur Bande am blauen Tor. (Seit Runde 61 liegt das Feld längs z; die Bar steht an seiner Westseite.)
 */
export const EINGAENGE = [{ z0: -2.5, z1: -0.9 }, { z0: 3.5, z1: EIS.z1 }];
const EIS_Y = 0.006; // Höhe der Eisfläche (wie der Boden der Bar daneben)
/** So viel höher steht, wer Schlittschuhe trägt (Meter im Saal: Kufe und Stege unter der Sohle). */
export const SCHLITTSCHUH_HUB = 0.07;

function leinwand(b, h, malen) {
  const c = document.createElement("canvas");
  c.width = b;
  c.height = h;
  malen(c.getContext("2d"), b, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function zufall(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * @param {{ gruppe: THREE.Group, basis: (farbe: string, mehr?: object) => THREE.Material, weg: any[], low: boolean }} o
 *   gruppe: die Gruppe der Eisbar (wird mit ihr ein- und ausgeblendet); basis: selbstleuchtendes Material des Anbaus
 *   (dessen licht() dimmt es mit); weg: Liste zum Entsorgen.
 * → { rechtecke, setze, lauf, update, figur, schlaege, klaenge, dispose, _stand }
 */
export function baueEisflaeche({ gruppe, basis, weg }) {
  const g = new THREE.Group();
  gruppe.add(g);
  const beweglich = new Set();
  const teil = (geo, m, x = 0, y = 0, z = 0, eltern = g) => {
    weg.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = false;
    o.receiveShadow = false;
    eltern.add(o);
    return o;
  };
  const kasten = (w, h, d, m, x, y, z) => teil(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const rechtecke = [];
  const L = EIS.z1 - EIS.z0; // Länge des Felds (von Tor zu Tor, längs z)
  const D = BANDE.dick;

  // ── Eis: eine Fläche über die ganze Eishalle, von Wand zu Wand (unter den Banden durch), Linien ins Bild gemalt ──
  const FX0 = EIS_HALLE.x0; // dort endet der Reifboden der Bar (scene/anbau3d.js)
  const fb = EIS_HALLE.x1 - FX0;
  const ft = EIS_HALLE.z1 - EIS_HALLE.z0;
  const eisTex = leinwand(768, 1308, (x, b, h) => {
    const px = (wx) => ((wx - FX0) / fb) * b;
    const pz = (wz) => ((wz - EIS_HALLE.z0) / ft) * h;
    const m = b / fb; // Bildpunkte je Meter
    x.fillStyle = "#dceef5";
    x.fillRect(0, 0, b, h);
    // blasse Wolken im Eis und Kratzer von Kufen
    const r = zufall(77);
    for (let i = 0; i < 110; i += 1) {
      const gx = r() * b;
      const gy = r() * h;
      const gr = 30 + r() * 90;
      const v = x.createRadialGradient(gx, gy, 2, gx, gy, gr);
      v.addColorStop(0, "rgba(255,255,255,0.22)");
      v.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = v;
      x.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    x.lineWidth = 1;
    for (let i = 0; i < 480; i += 1) {
      x.strokeStyle = `rgba(120,160,185,${0.1 + r() * 0.16})`;
      x.beginPath();
      const sx = r() * b;
      const sy = r() * h;
      x.arc(sx, sy, 20 + r() * 140, r() * 6.3, r() * 6.3 + 0.3 + r() * 0.9);
      x.stroke();
    }
    // Linien: Mittellinie und Mittelkreis rot, zwei blaue Drittellinien, Anspielkreise, Torräume
    x.lineWidth = 0.14 * m;
    x.strokeStyle = "#c8323a";
    x.beginPath();
    x.moveTo(px(EIS.x0), pz(MITTE.z));
    x.lineTo(px(EIS.x1), pz(MITTE.z));
    x.stroke();
    x.lineWidth = 0.07 * m;
    x.beginPath();
    x.arc(px(TOR_X), pz(MITTE.z), 1.8 * m, 0, Math.PI * 2);
    x.stroke();
    x.fillStyle = "#2d5fc4";
    x.beginPath();
    x.arc(px(TOR_X), pz(MITTE.z), 0.13 * m, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = "#2d5fc4";
    x.lineWidth = 0.14 * m;
    for (const lz of [EIS.z0 + L * 0.31, EIS.z1 - L * 0.31]) {
      x.beginPath();
      x.moveTo(px(EIS.x0), pz(lz));
      x.lineTo(px(EIS.x1), pz(lz));
      x.stroke();
    }
    // Anspielkreise in den Enddritteln (rot, mit Punkt)
    x.strokeStyle = "#c8323a";
    x.fillStyle = "#c8323a";
    x.lineWidth = 0.06 * m;
    for (const kz of [EIS.z0 + L * 0.17, EIS.z1 - L * 0.17]) {
      for (const kx of [TOR_X - 3.1, TOR_X + 3.1]) {
        x.beginPath();
        x.arc(px(kx), pz(kz), 1.25 * m, 0, Math.PI * 2);
        x.stroke();
        x.beginPath();
        x.arc(px(kx), pz(kz), 0.12 * m, 0, Math.PI * 2);
        x.fill();
      }
    }
    // Torlinien (rot) und Torräume (hellblau gefüllt, Halbkreis vor der Öffnung)
    for (const [seite, tz] of [[0, EIS.z0 + TOR.tief], [1, EIS.z1 - TOR.tief]]) {
      x.strokeStyle = "#c8323a";
      x.lineWidth = 0.06 * m;
      x.beginPath();
      x.moveTo(px(EIS.x0), pz(tz));
      x.lineTo(px(EIS.x1), pz(tz));
      x.stroke();
      x.fillStyle = "rgba(90,160,230,0.35)";
      x.beginPath();
      x.arc(px(TOR_X), pz(tz), (TOR.breit / 2 + 0.25) * m, seite ? Math.PI : 0, seite ? Math.PI * 2 : Math.PI);
      x.closePath();
      x.fill();
      x.stroke();
    }
  });
  weg.push(eisTex);
  const eisM = basis("#c9dde6", { map: eisTex });
  const eis = teil(new THREE.PlaneGeometry(fb, ft), eisM, FX0 + fb / 2, EIS_Y, (EIS_HALLE.z0 + EIS_HALLE.z1) / 2);
  eis.rotation.x = -Math.PI / 2;

  // ── Banden ──
  const weissM = basis("#d9e2e6");
  const holmM = basis("#2a4f9c");
  const fussM = basis("#d9b23a");
  const schwelleM = basis("#22262c");
  /**
   * Eine Bande entlang x (bei z = innen, nach außen dick) oder entlang z; a0 … a1 = Länge; e0 / e1: Endet sie dort an
   * der Innenseite einer anderen Bande (true: Holm und Fußleiste hören 2 cm bzw. 1 cm eher auf, an Holm und Fußleiste
   * der anderen), oder steht das Ende frei bzw. bildet selbst die Ecke (false: beide stehen 2 cm bzw. 1 cm über)?
   */
  function bande(achse, innen, nachAussen, a0, a1, e0, e1) {
    const mitte = innen + (nachAussen * D) / 2;
    const l = a1 - a0;
    const m = (a0 + a1) / 2;
    const h0 = e0 ? -0.02 : 0.02;
    const h1 = e1 ? -0.02 : 0.02;
    const lH = l + h0 + h1;
    const mH = m + (h1 - h0) / 2;
    const lF = l + (h0 + h1) / 2;
    const mF = m + (h1 - h0) / 4;
    if (achse === "x") {
      kasten(l, BANDE.hoch, D, weissM, m, BANDE.hoch / 2, mitte);
      kasten(lH, BANDE.holm, D + 0.04, holmM, mH, BANDE.hoch + BANDE.holm / 2, mitte);
      kasten(lF, BANDE.fuss + 0.01, D + 0.02, fussM, mF, BANDE.fuss / 2 - 0.005, mitte);
      rechtecke.push({ x0: a0, x1: a1, z0: Math.min(innen, innen + nachAussen * D), z1: Math.max(innen, innen + nachAussen * D) });
    } else {
      kasten(D, BANDE.hoch, l, weissM, mitte, BANDE.hoch / 2, m);
      kasten(D + 0.04, BANDE.holm, lH, holmM, mitte, BANDE.hoch + BANDE.holm / 2, mH);
      kasten(D + 0.02, BANDE.fuss + 0.01, lF, fussM, mitte, BANDE.fuss / 2 - 0.005, mF);
      rechtecke.push({ x0: Math.min(innen, innen + nachAussen * D), x1: Math.max(innen, innen + nachAussen * D), z0: a0, z1: a1 });
    }
  }
  // Ostseite über die ganze Länge (samt der Ecken); hinten (rotes Tor) zwischen den Längsseiten; vorn (blaues Tor) von
  // der Ostseite bis über die Ecke zur Bar — dort steht ihr Ende frei, weil daneben ein Eingang liegt
  bande("z", EIS.x1, 1, EIS.z0 - D, EIS.z1 + D, false, false);
  bande("x", EIS.z0, -1, EIS.x0, EIS.x1, true, true);
  bande("x", EIS.z1, 1, EIS.x0 - D, EIS.x1, false, true);
  // Westseite: vor der Hallenwand durchgehend (samt der hinteren Ecke) bis zum ersten Eingang, dann das Stück zwischen
  // den Eingängen (steht frei vor der Bar)
  bande("z", EIS.x0, -1, EIS.z0 - D, EINGAENGE[0].z0, false, false);
  bande("z", EIS.x0, -1, EINGAENGE[0].z1, EINGAENGE[1].z0, false, false);
  // Schwellen in den Eingängen: flache Gummileisten (dort prallt der Puck ab, man selbst steigt darüber) — zwischen
  // den Fußleisten der Banden daneben je 1 cm frei
  for (const e of EINGAENGE) kasten(D - 0.02, 0.07, e.z1 - e.z0 - 0.04, schwelleM, EIS.x0 - D / 2, 0.035, (e.z0 + e.z1) / 2);

  // ── Tore: Rohrrahmen in der Farbe der Mannschaft, Netz als einzelne Flächen zwischen den Rohren ──
  const netzTex = leinwand(128, 128, (x, b, h) => {
    x.clearRect(0, 0, b, h);
    x.strokeStyle = "rgba(245,250,255,0.95)";
    x.lineWidth = 3;
    for (let i = 0; i <= 8; i += 1) {
      x.beginPath();
      x.moveTo((i * b) / 8, 0);
      x.lineTo((i * b) / 8, h);
      x.moveTo(0, (i * h) / 8);
      x.lineTo(b, (i * h) / 8);
      x.stroke();
    }
  });
  netzTex.wrapS = netzTex.wrapT = THREE.RepeatWrapping;
  weg.push(netzTex);
  const netz = (wdh) => {
    const t = netzTex.clone();
    t.repeat.set(wdh[0], wdh[1]);
    t.needsUpdate = true;
    weg.push(t);
    return basis("#ffffff", { map: t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide });
  };
  const RO = 0.04; // Rohrradius
  const halb = TOR.breit / 2 + RO; // Mitte der Pfosten: die lichte Breite bleibt TOR.breit
  for (const seite of [0, 1]) {
    const s = seite === 0 ? 1 : -1; // Richtung von der Bande zur Öffnung
    const hinten = (seite === 0 ? EIS.z0 : EIS.z1) + s * 0.07; // 7 cm vor der Bande (5 cm vor ihrer Fußleiste)
    const vorn = (seite === 0 ? EIS.z0 : EIS.z1) + s * TOR.tief;
    const tief = Math.abs(vorn - hinten);
    const mzT = (vorn + hinten) / 2;
    const rohrM = basis(TEAM_FARBEN[seite]);
    const rohr = (lang, x, y, z, dreh) => {
      const o = teil(new THREE.CylinderGeometry(RO, RO, lang, 10), rohrM, x, y, z);
      if (dreh === "x") o.rotation.z = Math.PI / 2;
      if (dreh === "z") o.rotation.x = Math.PI / 2;
      return o;
    };
    // Pfosten vorn (stehen 1 cm im Eis), Latte darauf; hinten zwei kürzere Stützen; oben und unten Holme nach hinten
    for (const sx of [-1, 1]) {
      rohr(TOR.hoch + 0.01, TOR_X + sx * halb, (TOR.hoch + 0.01) / 2 - 0.01 + EIS_Y, vorn);
      rohr(TOR.hoch + 0.01, TOR_X + sx * halb, (TOR.hoch + 0.01) / 2 - 0.01 + EIS_Y, hinten);
      rohr(tief, TOR_X + sx * halb, TOR.hoch + EIS_Y, mzT, "z");
    }
    rohr(2 * halb, TOR_X, TOR.hoch + EIS_Y, vorn, "x");
    rohr(2 * halb, TOR_X, TOR.hoch + EIS_Y, hinten, "x");
    // Netz: Rückwand, zwei Seiten, Dach — jede Fläche zwischen den Rohrmitten (die Rohre verdecken die Kanten)
    const y0 = EIS_Y + 0.01;
    const hN = TOR.hoch - 0.01;
    teil(new THREE.PlaneGeometry(2 * halb, hN), netz([8, 5]), TOR_X, y0 + hN / 2, hinten);
    for (const sx of [-1, 1]) teil(new THREE.PlaneGeometry(tief, hN), netz([3, 5]), TOR_X + sx * halb, y0 + hN / 2, mzT).rotation.y = Math.PI / 2;
    const dach = teil(new THREE.PlaneGeometry(2 * halb, tief), netz([8, 3]), TOR_X, TOR.hoch + EIS_Y, mzT);
    dach.rotation.x = -Math.PI / 2;
    // als Hindernis für die Figuren: der ganze Kasten (der Puck darf hinein — das rechnet ../eishockey.js)
    rechtecke.push({ x0: TOR_X - halb, x1: TOR_X + halb, z0: Math.min(vorn, hinten) - (seite ? 0 : 0.07), z1: Math.max(vorn, hinten) + (seite ? 0.07 : 0) });
  }

  // ── Anzeigetafel an der Ostwand, der Bar gegenüber (von dort und vom ganzen Eis aus zu lesen). Seitenrichtig: Wer
  // sie ansieht, hat das rote Tor links (z0) und das blaue rechts — so stehen auch die Namen darauf. ──
  const tafelBild = document.createElement("canvas");
  tafelBild.width = 1024;
  tafelBild.height = 384;
  const tafelTex = new THREE.CanvasTexture(tafelBild);
  tafelTex.colorSpace = THREE.SRGBColorSpace;
  weg.push(tafelTex);
  const TAFEL = { b: 5.6, h: 2.1, y: 3.3, z: (EIS_RAUM.z0 + EIS_RAUM.z1) / 2 };
  const rahmenM = basis("#1b2230");
  // Rahmen: ein Kasten an der Wand (seine Rückseite steckt 1 cm in ihr), das Bild 5 mm vor seiner Vorderseite und kleiner
  kasten(0.07, TAFEL.h + 0.14, TAFEL.b + 0.14, rahmenM, EIS_HALLE.x1 - 0.025, TAFEL.y, TAFEL.z);
  const tafel = teil(new THREE.PlaneGeometry(TAFEL.b, TAFEL.h), basis("#ffffff", { map: tafelTex }), EIS_HALLE.x1 - 0.065, TAFEL.y, TAFEL.z);
  tafel.rotation.y = -Math.PI / 2;
  beweglich.add(tafel);
  let tafelKey = "";
  function maleTafel(st, torZeigen) {
    const key = st ? JSON.stringify([st.tore, st.sieger, torZeigen ? st.torNr : 0]) : "-";
    if (key === tafelKey) return;
    tafelKey = key;
    const x = tafelBild.getContext("2d");
    x.fillStyle = "#0c1018";
    x.fillRect(0, 0, 1024, 384);
    const tore = st ? st.tore : [0, 0];
    x.textBaseline = "middle";
    x.font = "900 76px Rubik, 'Arial Black', sans-serif";
    x.textAlign = "left";
    x.fillStyle = TEAM_FARBEN[0];
    x.fillText(TEAMS[0].toUpperCase(), 60, 86);
    x.textAlign = "right";
    x.fillStyle = TEAM_FARBEN[1];
    x.fillText(TEAMS[1].toUpperCase(), 964, 86);
    x.textAlign = "center";
    x.fillStyle = "#ffd23f";
    x.font = "900 150px Rubik, 'Arial Black', sans-serif";
    x.fillText(`${tore[0]} : ${tore[1]}`, 512, 196);
    x.font = "700 44px Rubik, Arial, sans-serif";
    x.fillStyle = "#e8f4fa";
    let zeile = "Puck anlaufen · Klick: Schuss";
    if (st && st.sieger !== null) zeile = `${TEAMS[st.sieger]} gewinnt!`;
    else if (st && torZeigen && st.torFuer !== null) zeile = `Tor für ${TEAMS[st.torFuer]}${st.schuetze ? ` — ${String(st.schuetze).slice(0, 16)}` : ""}`;
    x.fillText(zeile, 512, 326, 960);
    tafelTex.needsUpdate = true;
  }
  maleTafel(null, false);

  // ── Puck ──
  const puckM = basis("#101216");
  const PH = 0.09;
  const puck = teil(new THREE.CylinderGeometry(PUCK.r, PUCK.r, PH, 22), puckM, MITTE.x, EIS_Y + PH / 2 + 0.002, MITTE.z);
  beweglich.add(puck);
  // heller Ring oben auf dem Puck (4 mm über dem Deckel, kleiner als er), damit man ihn auf dunklen Linien sieht
  const ring = teil(new THREE.RingGeometry(PUCK.r * 0.55, PUCK.r * 0.8, 22), basis("#e9f4fa"), 0, PH / 2 + 0.004, 0, puck);
  ring.rotation.x = -Math.PI / 2;

  // alles Feste je Material zu einer Form
  weg.push(...verschmelze(g, (o) => !beweglich.has(o)));

  // ── Stand und Rechnung ──
  let stand = null; // letzter Stand vom Server (oder der eigene, gerade gemeldete Schlag)
  const p = { x: MITTE.x, z: MITTE.z, vx: 0, vz: 0 };
  let schritte = 0; // so viele Teilschritte seit stand.ab sind schon gerechnet
  let imTor = false;
  let torBis = 0; // Uhr der Szene: so lange steht „Tor für …“ an der Tafel
  let torNrGesehen = -1;
  let pauseBis = 0; // performance.now(): bis dahin schlägt man nicht noch einmal
  let schussWunsch = 0; // performance.now(), bis zu dem ein Klick noch als Schuss gilt
  const schlaege = []; // gemeldete eigene Schläge ({ x, z, vx, vz }) — der Aufrufer leert und schickt sie
  const klaenge = []; // { art: "schlag" | "bande" | "tor", v, x, z } — der Aufrufer leert

  function uebernimm(st) {
    stand = st;
    p.x = st.x;
    p.z = st.z;
    p.vx = st.vx;
    p.vz = st.vz;
    schritte = 0;
    imTor = false;
  }

  /**
   * Stand vom Server (pk:eishockey oder im Saalstand). ich: die eigene Nummer — den eigenen Schlag hat man schon
   * gezeigt: Dann bleibt der Puck, wo er hier ist (nur Nummer und Zähler werden übernommen), sonst spränge er um die
   * Laufzeit zurück. zwingend: auch einen Stand mit gleicher Nummer nehmen (der Server hat den Schlag abgelehnt).
   */
  function setze(st, ich, zwingend = false) {
    if (!st || !Array.isArray(st.tore)) return;
    if (stand && !zwingend && st.nr <= stand.nr && !stand.eigen) return;
    if (stand && stand.eigen && st.nr <= stand.nr && !zwingend) return;
    if (stand && stand.eigen && st.von === ich && st.vx === stand.vx && st.vz === stand.vz && st.torNr === stand.torNr) {
      stand = { ...st, ab: stand.ab };
      return;
    }
    uebernimm(st);
  }

  /**
   * Jedes Bild. time: Uhr der Szene; jetzt: Serverzeit (ms); ich: { id, x, z, vx, vz, r } oder null (man steht nicht auf
   * dem Eis); sichtbar: wird die Eisbar gezeichnet (sonst nur rechnen, was nötig ist).
   */
  function update(time, jetzt, ich, sichtbar) {
    if (!stand) return;
    // den Puck bis jetzt weiterrechnen (wer spät dran ist, spult ohne Töne vor)
    const soll = Math.min(MAX_SCHRITTE, Math.max(0, Math.floor((jetzt - stand.ab) / 1000 / DT)));
    while (schritte < soll && !imTor && (p.vx !== 0 || p.vz !== 0)) {
      schritte += 1;
      const ev = schritt(p);
      if (!ev) continue;
      if (ev.art === "tor") imTor = true;
      if (soll - schritte < 40 && klaenge.length < 6 && (ev.art === "tor" || ev.v > 0.6)) klaenge.push({ art: ev.art, v: ev.v || 1, x: p.x, z: p.z });
    }
    schritte = Math.max(schritte, soll);
    // selbst schlagen: Schuss per Klick oder den Puck anlaufen
    if (ich && stand.sieger === null && !imTor && performance.now() >= pauseBis) {
      let s = performance.now() < schussWunsch ? schuss(ich, p) : null;
      if (s) schussWunsch = 0;
      if (!s) s = anlaufen(ich, p);
      if (s) {
        pauseBis = performance.now() + SCHLAG_PAUSE_MS + 80;
        const m = { x: Math.round(p.x * 1000) / 1000, z: Math.round(p.z * 1000) / 1000, vx: Math.round(s.vx * 1000) / 1000, vz: Math.round(s.vz * 1000) / 1000 };
        uebernimm({ ...stand, ...m, ab: jetzt, eigen: true });
        schlaege.push(m);
        if (klaenge.length < 6) klaenge.push({ art: "schlag", v: Math.hypot(m.vx, m.vz), x: p.x, z: p.z });
      }
    }
    if (stand.torNr !== torNrGesehen) {
      if (torNrGesehen >= 0 && stand.torNr > torNrGesehen) torBis = time + 4;
      torNrGesehen = stand.torNr;
    }
    if (!sichtbar) return;
    puck.position.set(p.x, EIS_Y + PH / 2 + 0.002, p.z);
    maleTafel(stand, time < torBis);
  }

  return {
    rechtecke,
    /** Bis hierher (x) reicht der Boden der Bar: Dort beginnt das Eis. */
    barBis: FX0,
    setze,
    update,
    /** Klick auf dem Eis: der nächste Bildlauf schießt, wenn der Puck nah genug vor einem liegt (0,25 s lang gültig). */
    schuss: () => {
      schussWunsch = performance.now() + 250;
    },
    schlaege,
    klaenge,
    /** Prüfstand: Stand, Puck jetzt. */
    _stand: () => ({ stand, puck: { ...p }, schritte, imTor }),
  };
}

/**
 * Schlittschuhe für eine Figur (in der Eisbar, wie Pelz und Mütze): je Fuß ein heller Stiefel über dem Fuß und darunter
 * eine Kufe aus Metall auf zwei Stegen. Hängen an den Füßen der Figur (blobRig.js fuesse — Zehen nach +z) und laufen
 * jede Bewegung mit. → { dispose() }
 */
export function baueSchlittschuhe(av) {
  if (!av.fuesse) return { dispose() {} };
  const geos = [];
  const dinge = [];
  const stiefel = new THREE.MeshStandardMaterial({ color: "#eef2f4", roughness: 0.55, emissive: "#8a9499", emissiveIntensity: 0.35 });
  const metall = new THREE.MeshStandardMaterial({ color: "#c9d3da", roughness: 0.25, metalness: 0.8, emissive: "#77848c", emissiveIntensity: 0.45 });
  const teil = (geo, m, eltern, x, y, z) => {
    geos.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = false;
    eltern.add(o);
    return o;
  };
  for (const fuss of av.fuesse) {
    // (der Fuß ist eine gestauchte Einheitskugel: als Kind des Fußes gelten ihre Maße — 1 = Halbachse)
    const gr = new THREE.Group();
    fuss.add(gr);
    dinge.push(gr);
    const s = teil(new THREE.SphereGeometry(1, 18, 12), stiefel, gr, 0, 0.04, 0);
    s.scale.set(1.14, 1.18, 1.1);
    // Kufe: schmale Platte unter dem Fuß, vorn und hinten überstehend, auf zwei Stegen (stecken oben im Stiefel)
    // (Maße in Halbachsen des Fußes: die Kufe endet 0,58 Fußhöhen unter der Sohle — um SCHLITTSCHUH_HUB hebt
    // scene/anbau3d.js die Figur an, damit sie auf dem Eis steht und nicht darin)
    teil(new THREE.BoxGeometry(0.14, 0.16, 2.7), metall, gr, 0, -1.5, 0.12);
    for (const z of [-0.55, 0.7]) teil(new THREE.BoxGeometry(0.3, 0.5, 0.34), metall, gr, 0, -1.2, z);
  }
  return {
    dispose() {
      for (const d of dinge) d.removeFromParent();
      for (const x of geos) x.dispose();
      stiefel.dispose();
      metall.dispose();
    },
  };
}
