// scene/schicht3d.js — die Barkeeper-Schicht im Bild (Runde 78, 4.12.2026): Stammgäste auf den Barhockern mit ihren
// Schildern (Name, Bestellung mit Geduld, was sie zum Getränk sagen), was die Schicht mit den Händen tut (shaken,
// eingießen, zapfen, rühren, ein Stück nehmen, über den Tresen reichen) und der Barkeeper, der in der Pause auf dem
// letzten Hocker sein Bier trinkt. Die Mixstation an der Rückwand (Fass, Flaschen, Gläser …) baut seit Runde 82
// scene/mixstation3d.js — sie hängt an dieser Gruppe und ist damit dort zu sehen, wo die Schicht zu sehen ist.
//
// Der Server (Backend/partykeller/schicht.js) sagt, wer kommt, sitzt, trinkt und geht — mit Zeiten in Serverzeit. Wo
// ein Stammgast gerade ist, folgt allein aus diesen Zeiten: Alle sehen ihn an derselben Stelle, auch wer später kommt.
// Die Szene (saalSzene.js) ruft setze / fx / tut / reiche, jedes Bild update, für jede Figur haende und für den
// Barkeeper keeper.
//
// Schilder: Die Namen der Leute hängt die Seite als HTML über die Köpfe (Keller.jsx). Die Stammgäste gibt es nur in
// der Szene — ihre Schilder sind deshalb Bilder im Raum (ein Sprite je Gast: Namensschild und Sprechblase auf einer
// Leinwand), gemalt wie .sa-name und .pk-blase (Spieleabend/ui/theme.css) und immer gleich groß auf dem Bildschirm.
// Neu gemalt wird nur, wenn sich der Inhalt ändert (der Geduldsbalken in 60 Stufen).
import * as THREE from "three";
import { createAvatar } from "../../Worldflip/scene/avatars.js";
import { HAND_RUHE } from "../../Worldflip/scene/blobRig.js";
import { normalizeSkin, randomSkin } from "../../Worldflip/skins.js";
import { REZEPTE, SCHICHT, SPRUECHE, ZEIT, rezeptFarbe, spruch, sterneText } from "../schicht.js";
import { baueGlas } from "./barDinge.js";

const lerp = (a, b, t) => a + (b - a) * t;
const klemme = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const sanft = (p) => p * p * (3 - 2 * p);
const winkelLerp = (a, b, t) => a + (((((b - a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI) * t;

// ── Wege und Zeiten ──
// Ein Stammgast kommt schräg aus dem Saal (START_X) an den Tresen vor seinen Hocker (VOR_X) und steigt hinauf; beim
// Gehen umgekehrt. Wer weiter hinten sitzt (z unter −4,4), kommt von hinten — so führt kein Weg durch die Säule bei
// (12,4 | −4,4).
const START_X = 11.9;
const VOR_X = 14.3;
const SEITE_Z = -4.4;
const AUF_MS = 500; // auf den Hocker steigen bzw. herunter
const WACHS_MS = 320; // so lange wächst ein Gast beim Kommen aus dem Boden (und schrumpft am Ende des Gehens)
const SPRUCH_MS = 6000; // so lange steht der Bestellsatz in der Blase, danach nur noch das Getränk
const REAKTION_MS = 3400; // was der Gast zum Getränk sagt
const SAUER_MS = 3000;
const SCHLUCK_S = 1.6; // wie ein Schluck der Leute (saalSzene.js TRINK_S)
const GANG = 1.4; // m/s, bei denen der Gang („walk“) mit Tempo 1 läuft (im Prüfstand nach Bild abgestimmt)
const REICH_S = 1.15; // Glas über den Tresen reichen: hin, kurz halten, zurück
// So lange hält eine Bewegung nach der letzten Meldung (die Seite meldet beim Drücken und beim Loslassen; der Server
// reicht höchstens alle 250 ms weiter). Zapfen dauert bis zum Strich gut 2,6 s.
const TUT_DAUER = { shaken: 3, giessen: 3, ruehren: 3, zapfen: 4, stueck: 0.6 };
const BLICK_SITZ = Math.PI / 2; // auf dem Hocker: Blick über den Tresen (+x)
const OBEN = new THREE.Vector3(0, 1, 0);
// Im Sitzen sitzt der Kopf tiefer über dem Halter als im Stehen (die Beine knicken ein): um so viel sinkt das Schild
// (beim Barkeeper sein Namensschild) mit dem Anteil, den der Halter auf dem Weg zur Sitzhöhe schon gestiegen ist.
const SITZ_SENKE = 0.72;

// Barkeeper in der Pause: hinter dem Tresen nach vorn um das Ende der Theke (z 3,65) herum auf den letzten Hocker —
// zwischen Thekenende und Treppe zur Empore (x ab 17,5, z ab 3,4) hindurch.
const KEEPER_WEG = [
  { x: 18.35, z: 2.4 },
  { x: 17.2, z: 3.45 },
  { x: 16.6, z: 4.45 },
  { x: 15.5, z: 4.2 },
  { x: 15.15, z: 3.35 },
];
const KEEPER_TEMPO = 1.5;
const KEEPER_SCHLUCK_ALLE = 9; // s

// (Die zwei Zapfanlagen auf dem vorderen Tresen gab es von Runde 78 bis 81. Seit Runde 82 kommt das Bier aus dem Fass
// an der Mixstation hinter der Schicht — Nutzer: „ein fass für das bier“.)

// ── Schilder ──
const SCHRIFT = '"Rubik", "Inter", ui-sans-serif, system-ui, sans-serif';
const SCHILD_B = 280;
const SCHILD_H = 132;
const BLASE_MAX = 260; // .pk-blase max-width
const PLUS_B = 120;
const PLUS_H = 44;
const PLUS_UEBER = 100; // so hoch (px) über dem Fuß des Schilds beginnt „+N“ — über der Blase mit Spruch und Sternen

function rund(c, x, y, b, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + b, y, x + b, y + h, r);
  c.arcTo(x + b, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + b, y, r);
  c.closePath();
}

/** Text in Zeilen bis zur Breite (höchstens zwei, sonst gekürzt). */
function umbrechen(c, text, breit) {
  const woerter = String(text || "").split(/\s+/).filter(Boolean);
  const zeilen = [];
  let z = "";
  for (const w of woerter) {
    const probe = z ? `${z} ${w}` : w;
    if (!z || c.measureText(probe).width <= breit) z = probe;
    else {
      zeilen.push(z);
      z = w;
    }
  }
  if (z) zeilen.push(z);
  if (zeilen.length > 2) {
    zeilen.length = 2;
    zeilen[1] = `${zeilen[1]}…`;
  }
  return zeilen;
}

const geduldFarbe = (a) => (a > 0.5 ? "#2fb873" : a > 0.25 ? "#f2b51b" : "#e0413a");

/** Pseudozufall aus einer Zahl (das Aussehen eines Stammgasts ist bei allen gleich). */
function zufall(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Matcap für Chrom (Zapfanlage, Shaker, Barlöffel). Der Keller hat kein Spiegelbild der Umgebung, Metall wirkt dort
 * unter dem warmen Licht wie helles Holz — das Matcap trägt Glanz und Spiegelung selbst: helle und dunkle Streifen
 * quer (stehende Rohre), oben heller, unten dunkler, ein Schimmer der Lichtbänder in Pink und Türkis.
 */
export function chromMatcap() {
  const n = 128;
  const canvas = document.createElement("canvas");
  canvas.width = n;
  canvas.height = n;
  const c = canvas.getContext("2d");
  c.fillStyle = "#1d2026";
  c.fillRect(0, 0, n, n);
  c.save();
  c.beginPath();
  c.arc(n / 2, n / 2, n / 2, 0, Math.PI * 2);
  c.clip();
  const quer = c.createLinearGradient(0, 0, n, 0);
  for (const [p, f] of [[0, "#1d2026"], [0.18, "#5a616c"], [0.3, "#e6ebf0"], [0.42, "#8a929d"], [0.6, "#3b4048"], [0.76, "#cdd3da"], [0.88, "#69707b"], [1, "#1d2026"]]) quer.addColorStop(p, f);
  c.fillStyle = quer;
  c.fillRect(0, 0, n, n);
  const hoch = c.createLinearGradient(0, 0, 0, n);
  hoch.addColorStop(0, "rgba(255, 255, 255, 0.32)");
  hoch.addColorStop(0.3, "rgba(255, 255, 255, 0)");
  hoch.addColorStop(0.7, "rgba(0, 0, 0, 0)");
  hoch.addColorStop(1, "rgba(0, 0, 0, 0.4)");
  c.fillStyle = hoch;
  c.fillRect(0, 0, n, n);
  c.fillStyle = "rgba(255, 79, 160, 0.22)";
  c.fillRect(0, n * 0.62, n, n * 0.06);
  c.fillStyle = "rgba(46, 196, 182, 0.18)";
  c.fillRect(0, n * 0.8, n, n * 0.06);
  const licht = c.createRadialGradient(n * 0.3, n * 0.27, 0, n * 0.3, n * 0.27, n * 0.13);
  licht.addColorStop(0, "rgba(255, 255, 255, 0.85)");
  licht.addColorStop(1, "rgba(255, 255, 255, 0)");
  c.fillStyle = licht;
  c.fillRect(0, 0, n, n);
  c.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Getränk eines Rezepts als Glas: { art, sorte } (art wie bar.js GETRAENKE). */
const glasZu = (rezept) => {
  const r = REZEPTE[rezept];
  if (!r) return { art: "bier", sorte: null };
  return { art: r.art, sorte: r.art === "cocktail" ? rezept : null };
};

function raeumGlas(g) {
  if (!g) return;
  g.group.removeFromParent();
  g.group.traverse((o) => {
    if (o.isSprite) {
      o.material.map?.dispose();
      o.material.dispose();
    }
    if (!o.isMesh) return;
    o.geometry.dispose();
    o.material.dispose();
  });
}

/**
 * @param {object} o
 * @param {THREE.Scene} o.scene
 * @param {number} o.groesse   Maßstab der Figuren (saalSzene.js GROESSE)
 * @param {number} o.fuss      Halterhöhe im Stehen (saalSzene.js FUSS)
 * @param {number} o.kopf      Höhe der Namensschilder im Stehen (saalSzene.js KOPF)
 * @param {number} o.sitzHoch  Halterhöhe auf dem Barhocker
 * @param {(holder: THREE.Object3D) => void} o.vorbereiten  Schatten und Spiegel für eine neue Figur (wie figur())
 * @param {(id: number) => ({ x: number, z: number } | undefined)} o.figurVon  Figur einer Person (Blick des Barkeepers)
 * @param {{ x: number, z: number }} o.keeperOrt  wo der Barkeeper sonst steht (saal.bar.keeper)
 */
export function baueSchicht3d({ scene, groesse, fuss, kopf, sitzHoch, vorbereiten, figurVon, keeperOrt }) {
  const gruppe = new THREE.Group();
  gruppe.name = "schicht";
  scene.add(gruppe);
  const pr = Math.min(2, window.devicePixelRatio || 1);
  /** Höhe des Schilds über einer Figur, deren Halter auf y steht (zwischen Stehen und Sitzen gleitend). */
  const schildHoehe = (y) => y - fuss + kopf - SITZ_SENKE * klemme((y - fuss) / Math.max(0.01, sitzHoch - fuss));

  // Chrom für alles Metall der Schicht (ein Material: Shaker und Löffel aller Figuren)
  const chromM = new THREE.MeshMatcapMaterial({ matcap: chromMatcap() });

  // ── Stand ──
  let stand = null; // letzter pk:schicht
  const dran = new Map(); // id -> slot (wer hinter dem Tresen steht)
  const rezeptVon = new Map(); // Bestellnummer -> Rezept (bleibt, wenn der Zettel weg ist: fürs Glas des Gasts)
  const gaeste = new Map(); // nr -> Gast im Bild
  let jetzt = 0; // Uhr der Szene im letzten Bild (s)
  let serverT = 0; // Serverzeit im letzten Bild (ms)

  // ── Stammgäste ──
  function wegVon(hocker, raus) {
    const h = SCHICHT.hocker[hocker] || SCHICHT.hocker[0];
    const seite = h.z < SEITE_Z ? -1 : 1;
    return { sitz: h, vor: { x: VOR_X, z: h.z }, aussen: { x: START_X, z: h.z + seite * (raus ? 2.0 : 1.7) } };
  }

  function neuesSchild() {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(SCHILD_B * pr);
    canvas.height = Math.round(SCHILD_H * pr);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, toneMapped: false, fog: false });
    const sprite = new THREE.Sprite(mat);
    sprite.center.set(0.5, 0);
    sprite.renderOrder = 30;
    sprite.visible = false;
    sprite.name = "schicht-schild";
    gruppe.add(sprite);
    return { sprite, canvas, ctx: canvas.getContext("2d"), tex, key: "" };
  }

  /** Namensschild (unten) und Sprechblase (darüber) auf die Leinwand. inhalt: { name, chip, zeilen, balken } */
  function maleSchild(s, inhalt) {
    const c = s.ctx;
    c.setTransform(pr, 0, 0, pr, 0, 0);
    c.clearRect(0, 0, SCHILD_B, SCHILD_H);
    c.textBaseline = "middle";
    const abstand = "letterSpacing" in c;
    // Namensschild wie .sa-name: Punkt in der Farbe des Blobs, Name, klein „Stammgast“
    c.font = `700 13px ${SCHRIFT}`;
    const nameB = c.measureText(inhalt.name).width;
    c.font = `600 11px ${SCHRIFT}`;
    if (abstand) c.letterSpacing = "0.88px";
    const kleinB = c.measureText("STAMMGAST").width;
    if (abstand) c.letterSpacing = "0px";
    const tagB = Math.min(SCHILD_B - 2, 9 + 9 + 6 + nameB + 6 + kleinB + 9);
    const tagH = 24;
    const tx = Math.round((SCHILD_B - tagB) / 2) + 0.5;
    const ty = SCHILD_H - tagH - 0.5;
    rund(c, tx, ty, tagB, tagH, 5);
    c.fillStyle = "rgba(22, 17, 19, 0.82)";
    c.fill();
    c.strokeStyle = "rgba(255, 240, 220, 0.1)";
    c.lineWidth = 1;
    c.stroke();
    c.beginPath();
    c.arc(tx + 9 + 4.5, ty + tagH / 2, 4.5, 0, Math.PI * 2);
    c.fillStyle = inhalt.chip;
    c.fill();
    c.font = `700 13px ${SCHRIFT}`;
    c.fillStyle = "#f6ecdf";
    c.textAlign = "left";
    c.fillText(inhalt.name, tx + 9 + 9 + 6, ty + tagH / 2 + 0.5);
    c.font = `600 11px ${SCHRIFT}`;
    if (abstand) c.letterSpacing = "0.88px";
    c.fillStyle = "rgba(246, 236, 223, 0.46)";
    c.fillText("STAMMGAST", tx + 9 + 9 + 6 + nameB + 6, ty + tagH / 2 + 0.5);
    if (abstand) c.letterSpacing = "0px";
    // Sprechblase wie .pk-blase: creme, dunkle Schrift, 14 px, Ecken 12, Innenabstand 6 × 11
    if (inhalt.zeilen.length || inhalt.balken) {
      c.font = `600 14px ${SCHRIFT}`;
      const innen = BLASE_MAX - 22;
      const reihen = [];
      for (const z of inhalt.zeilen) {
        const punkt = z.punkt ? 16 : 0;
        for (const [i, t] of umbrechen(c, z.text, innen - punkt).entries()) reihen.push({ text: t, punkt: i === 0 ? z.punkt : null, sterne: !!z.sterne, b: c.measureText(t).width + (i === 0 ? punkt : 0) });
      }
      const breit = Math.min(innen, Math.max(inhalt.balken ? 132 : 0, ...reihen.map((r) => r.b)));
      const zeileH = 18.2;
      const h = 12 + reihen.length * zeileH + (inhalt.balken ? (reihen.length ? 10 : 6) : 0);
      const bx = Math.round((SCHILD_B - breit - 22) / 2);
      const by = ty - 5 - h;
      rund(c, bx, by, breit + 22, h, 12);
      c.fillStyle = "#f6ecdf";
      c.fill();
      c.textAlign = "left";
      reihen.forEach((r, i) => {
        const y = by + 6 + zeileH * (i + 0.5) + 0.5;
        let x = bx + 11 + (breit - r.b) / 2;
        if (r.punkt) {
          c.beginPath();
          c.arc(x + 5, y, 5, 0, Math.PI * 2);
          c.fillStyle = r.punkt;
          c.fill();
          c.strokeStyle = "rgba(22, 19, 26, 0.35)";
          c.stroke();
          x += 16;
        }
        c.fillStyle = r.sterne ? "#c47d00" : "#16131a";
        c.fillText(r.text, x, y);
      });
      if (inhalt.balken) {
        const yb = by + h - 6 - 6;
        rund(c, bx + 11, yb, breit, 6, 3);
        c.fillStyle = "rgba(22, 19, 26, 0.14)";
        c.fill();
        const a = inhalt.balken.anteil;
        if (a > 0.005) {
          rund(c, bx + 11, yb, Math.max(6, breit * a), 6, 3);
          c.fillStyle = geduldFarbe(a);
          c.fill();
        }
      }
    }
    s.tex.needsUpdate = true;
  }

  function neuerGast(g) {
    const look = Number.isFinite(g.look) ? Math.abs(Math.floor(g.look)) : g.nr;
    const skin = normalizeSkin(randomSkin([], zufall(look + 17)), look);
    const av = createAvatar(20000 + (look % 1000), skin);
    const holder = new THREE.Group();
    holder.scale.setScalar(groesse);
    holder.add(av.group);
    av.group.position.y = -fuss / groesse;
    holder.name = "stammgast";
    vorbereiten(holder);
    gruppe.add(holder);
    const w = wegVon(g.hocker, false);
    const neu = {
      nr: g.nr,
      hocker: g.hocker,
      name: String(g.name || "Gast"),
      ab: g.ab,
      zustand: g.zustand,
      bis: g.bis,
      sterne: g.sterne,
      av,
      holder,
      schild: neuesSchild(),
      glas: null,
      glasRezept: null,
      gedientAb: null,
      reaktion: null,
      danach: null,
      x: w.aussen.x,
      z: w.aussen.z,
      r: Math.atan2(w.vor.x - w.aussen.x, w.vor.z - w.aussen.z),
      reAn: false,
      liAn: false,
      imStand: true,
    };
    gaeste.set(g.nr, neu);
    return neu;
  }

  function entsorgeGast(g) {
    raeumGlas(g.glas);
    g.glas = null;
    g.holder.removeFromParent();
    g.holder.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry?.dispose?.();
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) m?.dispose?.();
    });
    g.schild.sprite.removeFromParent();
    g.schild.tex.dispose();
    g.schild.sprite.material.dispose();
    gaeste.delete(g.nr);
  }

  /**
   * Wo ein Stammgast zur Serverzeit t ist: { x, z, y (Halter), r (Blick, null = beibehalten), sitzt, geht (m/s),
   * wachs (0…1) }. Kommen: Weg aus dem Saal, dann auf den Hocker. Gehen: herunter, Weg in den Saal, am Ende weg.
   */
  function lageKommen(g, t) {
    const w = wegVon(g.hocker, false);
    const s = t - g.ab;
    const lauf = ZEIT.kommt - AUF_MS;
    if (s < lauf) {
      const p = klemme(s / lauf);
      const lang = Math.hypot(w.vor.x - w.aussen.x, w.vor.z - w.aussen.z);
      return { x: lerp(w.aussen.x, w.vor.x, p), z: lerp(w.aussen.z, w.vor.z, p), y: fuss, r: Math.atan2(w.vor.x - w.aussen.x, w.vor.z - w.aussen.z), sitzt: false, geht: lang / (lauf / 1000), wachs: sanft(klemme(s / WACHS_MS)) };
    }
    if (s < ZEIT.kommt) {
      const p = sanft(klemme((s - lauf) / AUF_MS));
      return { x: lerp(w.vor.x, w.sitz.x, p), z: w.sitz.z, y: lerp(fuss, sitzHoch, p) + Math.sin(p * Math.PI) * 0.12, r: BLICK_SITZ, sitzt: p > 0.45, geht: 0, wachs: 1 };
    }
    return { x: w.sitz.x, z: w.sitz.z, y: sitzHoch, r: null, sitzt: true, geht: 0, wachs: 1 };
  }
  function lage(g, t) {
    if (g.zustand !== "geht" || !Number.isFinite(g.bis)) return lageKommen(g, t);
    const los = g.bis - ZEIT.geht;
    if (t < los) return lageKommen(g, t);
    const von = lageKommen(g, los);
    const w = wegVon(g.hocker, true);
    const s = t - los;
    const wachs = sanft(klemme((ZEIT.geht - s) / WACHS_MS));
    // (noch auf dem Weg herein, als es hieß „geht“ — Feierabend: gleich zurück in den Saal)
    const ab = von.sitzt ? AUF_MS : 0;
    if (s < ab) {
      const p = sanft(klemme(s / AUF_MS));
      return { x: lerp(w.sitz.x, w.vor.x, p), z: w.sitz.z, y: lerp(sitzHoch, fuss, p) + Math.sin(p * Math.PI) * 0.1, r: -BLICK_SITZ, sitzt: p < 0.55, geht: 0, wachs };
    }
    const start = von.sitzt ? w.vor : von;
    const p = klemme((s - ab) / (ZEIT.geht - ab));
    const lang = Math.hypot(w.aussen.x - start.x, w.aussen.z - start.z);
    return { x: lerp(start.x, w.aussen.x, p), z: lerp(start.z, w.aussen.z, p), y: fuss, r: Math.atan2(w.aussen.x - start.x, w.aussen.z - start.z), sitzt: false, geht: lang / ((ZEIT.geht - ab) / 1000), wachs };
  }

  const bestellungFuer = (nr) => stand?.bestellungen?.find((b) => b.gast === nr) || null;

  function inhaltVon(g, t) {
    const zeilen = [];
    let balken = null;
    if (g.reaktion && t >= g.reaktion.bis && g.danach) {
      g.reaktion = { ...g.danach, ab: t, bis: t + g.danach.dauer };
      g.danach = null;
    }
    const re = g.reaktion && t < g.reaktion.bis ? g.reaktion : null;
    const b = bestellungFuer(g.nr);
    if (re) zeilen.push(...re.zeilen);
    else if (b && g.zustand === "wartet" && t >= b.ab) {
      if (t < b.ab + SPRUCH_MS) zeilen.push({ text: spruch(SPRUECHE.bestellt[b.rezept], g.nr) });
      zeilen.push({ text: REZEPTE[b.rezept]?.name || "Getränk", punkt: rezeptFarbe(b.rezept) });
      balken = { anteil: Math.round(klemme((b.bis - t) / Math.max(1, b.bis - b.ab)) * 60) / 60 };
    }
    return { name: g.name, chip: g.av.color, zeilen, balken };
  }
  const inhaltKey = (i) => `${i.name}|${i.chip}|${i.zeilen.map((z) => `${z.text}~${z.punkt || ""}`).join("^")}|${i.balken ? i.balken.anteil : "-"}`;

  // ── „+N“ über dem Gast (Trinkgeld) ──
  const schwebende = [];
  function plus(x, y, z, kk) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(PLUS_B * pr);
    canvas.height = Math.round(PLUS_H * pr);
    const c = canvas.getContext("2d");
    c.setTransform(pr, 0, 0, pr, 0, 0);
    const text = `+${kk}`;
    c.font = `800 22px ${SCHRIFT}`;
    c.textBaseline = "middle";
    c.textAlign = "left";
    const tb = c.measureText(text).width;
    const x0 = (PLUS_B - (tb + 24)) / 2;
    // Kronkorken: gezackter Rand, goldene Mitte
    c.beginPath();
    for (let i = 0; i <= 42; i += 1) {
      const w = (i / 42) * Math.PI * 2;
      const r = i % 2 ? 9.5 : 8.2;
      c.lineTo(x0 + 9.5 + Math.cos(w) * r, PLUS_H / 2 + Math.sin(w) * r);
    }
    c.fillStyle = "#d9a21c";
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = "rgba(22, 17, 19, 0.9)";
    c.stroke();
    c.beginPath();
    c.arc(x0 + 9.5, PLUS_H / 2, 5.2, 0, Math.PI * 2);
    c.fillStyle = "#ffd23f";
    c.fill();
    c.lineWidth = 4;
    c.lineJoin = "round";
    c.strokeStyle = "rgba(22, 17, 19, 0.9)";
    c.strokeText(text, x0 + 24, PLUS_H / 2 + 1);
    c.fillStyle = "#ffd23f";
    c.fillText(text, x0 + 24, PLUS_H / 2 + 1);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, toneMapped: false, fog: false }));
    sprite.center.set(0.5, -PLUS_UEBER / PLUS_H);
    sprite.visible = false; // (bis update es setzt)
    sprite.renderOrder = 31;
    gruppe.add(sprite);
    schwebende.push({ sprite, ab: jetzt, x, y, z });
    while (schwebende.length > 6) wegSchweben(schwebende[0]);
  }
  function wegSchweben(s) {
    s.sprite.removeFromParent();
    s.sprite.material.map.dispose();
    s.sprite.material.dispose();
    schwebende.splice(schwebende.indexOf(s), 1);
  }

  // ── Was die Schicht mit den Händen tut ──
  const tutVon = new Map(); // id -> { was, ab, bis } (Uhr der Szene, s)
  const reichtVon = new Map(); // id -> { ab, glas: { art, sorte } }
  const requisiten = new Map(); // id -> Requisiten an den Händen dieser Figur

  /** Shaker, Flasche, Barlöffel, Rührglas und Bierglas — je Figur eigene (die Szene räumt eine Figur ganz ab). */
  function baueRequisiten(re, li) {
    const metall = chromM;
    // Shaker: mit beiden Händen gehalten, die Mitte liegt im Ursprung (haende() legt ihn zwischen die Hände). Er hängt
    // nicht an einer Hand, sondern am Körper (inner): die Hände greifen von hinten, der Shaker bleibt von vorn zu sehen.
    const shaker = new THREE.Group();
    const becher = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.056, 0.24, 14).translate(0, -0.06, 0), metall);
    const deckel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.072, 0.08, 14).translate(0, 0.1, 0), metall);
    const kappe = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.04, 10).translate(0, 0.16, 0), metall);
    shaker.add(becher, deckel, kappe);
    const flasche = new THREE.Group();
    const flM = new THREE.MeshStandardMaterial({ color: "#2f6b4f", roughness: 0.2, metalness: 0.1 });
    const bauch = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.048, 0.2, 12).translate(0, 0.1, 0), flM);
    const hals = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.04, 0.13, 10).translate(0, 0.262, 0), flM);
    const etikett = new THREE.Mesh(new THREE.CylinderGeometry(0.0485, 0.0505, 0.08, 12, 1, true).translate(0, 0.095, 0), new THREE.MeshStandardMaterial({ color: "#efe4cf", roughness: 0.8 }));
    flasche.add(bauch, hals, etikett);
    flasche.position.set(0, -0.06, 0.03);
    // Barlöffel: die Hand hält ihn oben, der Stiel reicht bis auf den Boden des Rührglases (ruehren in haende())
    const loeffel = new THREE.Group();
    const stab = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.4, 6).translate(0, -0.2, 0), metall);
    const kopfL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), metall);
    kopfL.scale.set(1, 0.45, 1.4);
    kopfL.position.y = -0.4;
    loeffel.add(stab, kopfL);
    loeffel.position.set(0, 0.02, 0.03);
    // Rührglas: dickes Glas, halb voll
    const ruehr = new THREE.Group();
    const glasM = new THREE.MeshStandardMaterial({ color: "#dff2ff", roughness: 0.15, transparent: true, opacity: 0.32, depthWrite: false });
    const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.062, 0.17, 14).translate(0, 0.085, 0), glasM);
    const rein = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.056, 0.09, 14).translate(0, 0.057, 0), new THREE.MeshStandardMaterial({ color: "#e3b25a", roughness: 0.35 }));
    ruehr.add(wand, rein);
    ruehr.position.set(0, 0.06, 0.04);
    // Bierglas zum Zapfen: die Hand hält es höher als ein Getränk (um die Mitte), damit sie über der Platte bleibt
    const bier = baueGlas("bier");
    bier.group.position.set(0, -0.12, 0.04);
    for (const r of [flasche, loeffel, bier.group]) {
      r.visible = false;
      re.add(r);
    }
    ruehr.visible = false;
    li.add(ruehr);
    shaker.visible = false;
    (re.parent || re).add(shaker);
    return { re, li, shaker, flasche, loeffel, ruehr, bier, reichGlas: null };
  }
  function entsorgeRequisiten(id) {
    const r = requisiten.get(id);
    if (!r) return;
    for (const teil of [r.shaker, r.flasche, r.loeffel, r.ruehr]) {
      teil.removeFromParent();
      teil.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry.dispose();
        if (o.material !== chromM) o.material.dispose(); // (Chrom teilen sich alle — es geht erst mit dispose())
      });
    }
    raeumGlas(r.bier);
    raeumGlas(r.reichGlas);
    requisiten.delete(id);
  }

  const achse = new THREE.Vector3();
  /** Hand aus der Ruhe zu (x, y, z), Anteil w. */
  const setzeHand =(hand, ruhe, x, y, z, w) => hand.position.set(lerp(ruhe.x, x, w), lerp(ruhe.y, y, w), lerp(ruhe.z, z, w));

  /** Was jemand hinter dem Tresen gerade tut (shaken, zapfen, giessen, ruehren, stueck; null = nichts mehr). */
  function tut(id, was) {
    if (!Number.isInteger(id)) return;
    if (!was) {
      const alt = tutVon.get(id);
      if (alt) alt.bis = Math.min(alt.bis, jetzt + 0.15);
      return;
    }
    if (!Object.hasOwn(TUT_DAUER, was)) return;
    const alt = tutVon.get(id);
    const lang = TUT_DAUER[was];
    if (alt && alt.was === was && jetzt < alt.bis && was !== "stueck") alt.bis = jetzt + lang;
    else tutVon.set(id, { was, ab: jetzt, bis: jetzt + lang });
  }
  /** Die Schicht reicht ein Glas über den Tresen (pk:glas von, pk:schichtfx serviert). glas: { art, sorte } */
  function reiche(id, glas) {
    if (!Number.isInteger(id) || !dran.has(id)) return;
    const alt = reichtVon.get(id);
    if (alt && jetzt - alt.ab < 0.3) return; // (Glas und Ereignis kommen kurz nacheinander: einmal reichen)
    reichtVon.set(id, { ab: jetzt, glas: glas && glas.art ? { art: glas.art, sorte: glas.sorte || null } : { art: "bier", sorte: null } });
    tutVon.delete(id);
  }

  // ── Barkeeper in der Pause ──
  const kp = { modus: "steht", ab: 0, glas: null, schluckAb: 0 };
  const keeperPfad = () => [keeperOrt, ...KEEPER_WEG];
  function pfadLage(pfad, s, tempo) {
    let rest = s * tempo;
    for (let i = 1; i < pfad.length; i += 1) {
      const a = pfad[i - 1];
      const b = pfad[i];
      const l = Math.hypot(b.x - a.x, b.z - a.z);
      if (rest <= l) {
        const p = l > 0 ? rest / l : 1;
        return { x: lerp(a.x, b.x, p), z: lerp(a.z, b.z, p), r: Math.atan2(b.x - a.x, b.z - a.z), fertig: false };
      }
      rest -= l;
    }
    const a = pfad[pfad.length - 2];
    const b = pfad[pfad.length - 1];
    return { x: b.x, z: b.z, r: Math.atan2(b.x - a.x, b.z - a.z), fertig: true };
  }
  const pfadDauer = (pfad, tempo) => {
    let l = 0;
    for (let i = 1; i < pfad.length; i += 1) l += Math.hypot(pfad[i].x - pfad[i - 1].x, pfad[i].z - pfad[i - 1].z);
    return l / tempo;
  };

  return {
    gruppe,
    /** Stand vom Server (pk:schicht oder null). t: Serverzeit jetzt (ms). */
    setze(st, t) {
      stand = st && typeof st === "object" ? st : null;
      if (Number.isFinite(t)) serverT = t;
      dran.clear();
      for (const p of stand?.leute || []) if (Number.isInteger(p.id)) dran.set(p.id, p.slot === 1 ? 1 : 0);
      for (const b of stand?.bestellungen || []) if (REZEPTE[b.rezept]) rezeptVon.set(b.nr, b.rezept);
      const da = new Set();
      for (const g of stand?.gaeste || []) {
        if (!Number.isInteger(g.nr) || !Number.isInteger(g.hocker) || !SCHICHT.hocker[g.hocker]) continue;
        da.add(g.nr);
        const alt = gaeste.get(g.nr) || neuerGast(g);
        Object.assign(alt, { hocker: g.hocker, ab: g.ab, zustand: g.zustand, bis: g.bis, sterne: g.sterne, imStand: true });
        if (g.name) alt.name = String(g.name);
      }
      // Wer nicht mehr im Stand ist: bleibt, bis sein Weg hinaus zu Ende ist (die eigene Uhr kann etwas nachgehen)
      for (const g of gaeste.values()) {
        if (da.has(g.nr)) continue;
        g.imStand = false;
        if (g.zustand !== "geht" || !Number.isFinite(g.bis) || t >= g.bis) entsorgeGast(g);
      }
      if (rezeptVon.size > 80) for (const nr of [...rezeptVon.keys()].slice(0, rezeptVon.size - 80)) rezeptVon.delete(nr);
    },
    /** Steht id gerade hinter dem Tresen? */
    dran: (id) => dran.has(id),
    /** Platz hinter dem Tresen (0 | 1) oder null. */
    slotVon: (id) => (dran.has(id) ? dran.get(id) : null),
    /** Hat jemand Schicht (der Barkeeper macht Pause)? */
    pause: () => !!stand?.pause,
    /**
     * Wo der Stammgast nr gerade ist (Runde 82: Servieren per Fadenkreuz). → { x, y, z } — y: Höhe des Halters wie bei den Figuren —
     * oder null, solange er nicht im Bild ist.
     */
    ortVon(nr) {
      const g = gaeste.get(nr);
      if (!g || !g.holder.visible) return null;
      return { x: g.x, y: g.holder.position.y, z: g.z };
    },
    /** Einmalige Ereignisse (pk:schichtfx). t: Serverzeit (ms). */
    fx(d, t) {
      if (!d || typeof d !== "object") return;
      if (d.art === "tut") tut(d.wer, d.was);
      else if (d.art === "serviert") {
        const rezept = rezeptVon.get(d.nr) || null;
        reiche(d.wer, rezept ? glasZu(rezept) : null);
        const g = Number.isInteger(d.gast) ? gaeste.get(d.gast) : null;
        if (!g) return;
        const n = klemme(Math.round(Number(d.sterne) || 1), 1, 5);
        const liste = n >= 4 ? SPRUECHE.gut : n === 3 ? SPRUECHE.mittel : SPRUECHE.schlecht;
        g.reaktion = { zeilen: [{ text: spruch(liste, g.nr + n) }, { text: sterneText(n), sterne: true }], ab: t, bis: t + REAKTION_MS, geste: n >= 4 ? "daumen" : n <= 2 ? "achsel" : null };
        g.danach = d.einen ? { zeilen: [{ text: spruch(SPRUECHE.einen, g.nr) }], dauer: 3000, geste: null } : null;
        g.gedientAb = t;
        g.glasRezept = rezept;
        g.zustand = "trinkt";
        if (d.kk > 0) plus(g.x, schildHoehe(g.holder.position.y), g.z, Math.round(d.kk));
      } else if (d.art === "sauer") {
        const g = gaeste.get(d.gast);
        if (!g) return;
        g.reaktion = { zeilen: [{ text: spruch(SPRUECHE.sauer, g.nr) }], ab: t, bis: t + SAUER_MS, geste: "sauer" };
        g.danach = null;
      }
    },
    tut,
    reiche,
    /**
     * Hände einer Figur hinter dem Tresen (aus haltung in saalSzene.js, jedes Bild). → Bitmaske: 1 = rechte Hand
     * gesetzt, 2 = linke Hand gesetzt.
     */
    haende(f, time) {
      const id = f.id;
      if (!dran.has(id)) {
        if (requisiten.has(id)) entsorgeRequisiten(id);
        tutVon.delete(id);
        reichtVon.delete(id);
        return 0;
      }
      const [re, li] = f.av.hands;
      let r = requisiten.get(id);
      if (r && (r.re !== re || r.li !== li)) {
        entsorgeRequisiten(id); // (die Figur wurde neu gebaut — andere Hände)
        r = null;
      }
      if (!r) {
        r = baueRequisiten(re, li);
        requisiten.set(id, r);
      }
      r.shaker.visible = false;
      r.flasche.visible = false;
      r.loeffel.visible = false;
      r.ruehr.visible = false;
      r.bier.group.visible = false;
      // über den Tresen reichen (hat Vorrang)
      const rei = reichtVon.get(id);
      if (rei) {
        const s = time - rei.ab;
        if (s >= REICH_S) {
          reichtVon.delete(id);
          raeumGlas(r.reichGlas);
          r.reichGlas = null;
        } else {
          if (!r.reichGlas || r.reichGlas.art !== rei.glas.art || (r.reichGlas.sorte || null) !== (rei.glas.sorte || null)) {
            raeumGlas(r.reichGlas);
            r.reichGlas = baueGlas(rei.glas.art, rei.glas.sorte);
            r.reichGlas.setze(1);
            re.add(r.reichGlas.group);
          }
          r.reichGlas.group.visible = s < 0.6; // (danach hält es der Gast)
          const w = sanft(klemme(Math.min(s / 0.3, (REICH_S - s) / 0.4)));
          setzeHand(re, HAND_RUHE[0], -0.12, 1.3, 1.08, w);
          return 1;
        }
      }
      const tu = tutVon.get(id);
      if (!tu || time >= tu.bis + 0.2) {
        if (tu) tutVon.delete(id);
        return 0;
      }
      const s = time - tu.ab;
      // weich hinein und am Ende weich zurück
      const w = sanft(klemme(Math.min(s / 0.2, (tu.bis + 0.2 - time) / 0.2)));
      if (tu.was === "shaken") {
        // schräg neben dem Kopf (rechts), die rechte Hand unten am Becher, die linke oben an der Kappe; geschüttelt wird
        // entlang des Shakers
        const hin = Math.sin(s * 16) * 0.07;
        setzeHand(re, HAND_RUHE[0], -0.52 + hin * 0.62, 1.32 + hin * 0.78, 0.5, w);
        setzeHand(li, HAND_RUHE[1], -0.27 + hin * 0.62, 1.64 + hin * 0.78, 0.5, w);
        r.shaker.visible = w > 0.3;
        r.shaker.position.addVectors(re.position, li.position).multiplyScalar(0.5);
        r.shaker.position.z += 0.13; // (vor den Händen)
        achse.subVectors(li.position, re.position);
        if (achse.lengthSq() > 1e-6) r.shaker.quaternion.setFromUnitVectors(OBEN, achse.normalize());
        return 3;
      }
      if (tu.was === "giessen") {
        r.flasche.visible = true;
        r.ruehr.visible = true;
        r.flasche.rotation.z = lerp(0, -2.0, w);
        setzeHand(li, HAND_RUHE[1], 0.24, 1.06, 0.64, w);
        setzeHand(re, HAND_RUHE[0], -0.02, 1.42 + Math.sin(s * 3.1) * 0.015, 0.62, w);
        return 3;
      }
      if (tu.was === "zapfen") {
        // die rechte Hand hält das Glas rechts vor dem Körper unter den Hahn (seit Runde 82 am Fass der Mixstation) — es
        // läuft voll —, die linke zieht den Griff zu sich
        r.bier.group.visible = true;
        r.bier.setze(klemme(s / 2.6, 0.05, 1));
        const zug = sanft(klemme(s / 0.35));
        setzeHand(re, HAND_RUHE[0], -0.44, 1.24, 0.57, w);
        setzeHand(li, HAND_RUHE[1], -0.37, 1.6 - 0.03 * zug, 0.56 - 0.07 * zug, w);
        return 3;
      }
      if (tu.was === "ruehren") {
        r.ruehr.visible = true;
        r.loeffel.visible = true;
        // die linke Hand hält das Rührglas rechts vor der Brust (über der Platte), die rechte rührt von oben: der Löffel
        // reicht bis auf den Boden und zieht kleine Kreise
        const k = s * 10;
        setzeHand(li, HAND_RUHE[1], -0.28, 1.2, 0.58, w);
        setzeHand(re, HAND_RUHE[0], -0.28 + Math.cos(k) * 0.02, 1.66, 0.59 + Math.sin(k) * 0.02, w);
        return 3;
      }
      // ein Stück (Limette, Minze, Zucker): kurz nach vorn unten greifen und zurück
      const p = Math.sin(Math.PI * klemme(s / 0.6));
      setzeHand(re, HAND_RUHE[0], -0.24, 1.1, 0.78, p);
      return 1;
    },
    /**
     * Barkeeper (saalSzene.js keeper) während der Pause: geht auf den letzten Hocker, trinkt dort ein Bier und schaut
     * der Schicht zu; danach zurück hinter den Tresen. → true, solange er nicht an seinem Platz steht (dann rechnet die
     * Szene ihn nicht selbst).
     */
    keeper(k, time, dt) {
      const pause = !!stand?.pause;
      const sitz = SCHICHT.hocker[SCHICHT.pause];
      const pfad = keeperPfad();
      const geh = pfadDauer(pfad, KEEPER_TEMPO);
      if (pause && (kp.modus === "steht" || kp.modus === "zurueck")) {
        // Wie weit er ist, folgt aus der Serverzeit seit Beginn der Pause (die früheste Schicht, die noch läuft): Alle
        // sehen ihn an derselben Stelle, und wer mitten in der Pause kommt, sieht ihn schon sitzen.
        let seit = 0;
        if (kp.modus === "steht" && serverT > 0) {
          const anfang = Math.min(...(stand.leute || []).map((p) => (Number.isFinite(p.seit) ? p.seit : Infinity)));
          if (Number.isFinite(anfang)) seit = klemme((serverT - anfang) / 1000, 0, 3600);
        }
        kp.modus = "hin";
        kp.ab = time - seit;
      } else if (!pause && (kp.modus === "hin" || kp.modus === "sitzt")) {
        kp.modus = "zurueck";
        kp.ab = time;
      }
      if (kp.modus === "steht") return false;
      const s = time - kp.ab;
      let x;
      let z;
      let y = fuss;
      let r = k.r;
      let sitzt = false;
      let geht = 0;
      if (kp.modus === "hin") {
        if (s < geh) {
          const l = pfadLage(pfad, s, KEEPER_TEMPO);
          ({ x, z, r } = l);
          geht = KEEPER_TEMPO;
        } else {
          const p = sanft(klemme((s - geh) / (AUF_MS / 1000)));
          const ende = pfad[pfad.length - 1];
          x = sitz.x;
          z = lerp(ende.z, sitz.z, p);
          y = lerp(fuss, sitzHoch, p) + Math.sin(p * Math.PI) * 0.12;
          r = winkelLerp(k.r, BLICK_SITZ, 1 - Math.exp(-dt * 8));
          sitzt = p > 0.45;
          if (p >= 1) {
            kp.modus = "sitzt";
            kp.ab = time;
            kp.schluckAb = time + 2;
          }
        }
      } else if (kp.modus === "sitzt") {
        x = sitz.x;
        z = sitz.z;
        y = sitzHoch;
        sitzt = true;
        // er schaut der Schicht zu (der nächsten Person hinter dem Tresen)
        let ziel = null;
        let weit = Infinity;
        for (const pid of dran.keys()) {
          const f = figurVon(pid);
          if (!f) continue;
          const d = Math.hypot(f.x - x, f.z - z);
          if (d < weit) {
            weit = d;
            ziel = f;
          }
        }
        r = winkelLerp(k.r, ziel ? Math.atan2(ziel.x - x, ziel.z - z) : BLICK_SITZ, 1 - Math.exp(-dt * 3));
      } else {
        // zurück: vom Hocker herunter, den Weg rückwärts, am Platz wieder er selbst
        const ab = AUF_MS / 1000;
        const rueck = [...pfad].reverse();
        if (s < ab) {
          const p = sanft(klemme(s / ab));
          x = sitz.x;
          z = lerp(sitz.z, rueck[0].z, p);
          y = lerp(sitzHoch, fuss, p) + Math.sin(p * Math.PI) * 0.1;
          sitzt = p < 0.55;
          r = winkelLerp(k.r, 0, 1 - Math.exp(-dt * 8));
        } else {
          const l = pfadLage(rueck, s - ab, KEEPER_TEMPO);
          ({ x, z, r } = l);
          geht = KEEPER_TEMPO;
          if (l.fertig) {
            kp.modus = "steht";
            x = keeperOrt.x;
            z = keeperOrt.z;
            geht = 0;
          }
        }
      }
      k.x = x;
      k.z = z;
      k.r = geht ? winkelLerp(k.r, r, 1 - Math.exp(-dt * 10)) : r;
      // (sein Namensschild — Keller.jsx über bildschirm("npc:bar") — geht mit ihm auf den Hocker)
      k.hoch = schildHoehe(y) - kopf;
      k.holder.position.set(x, y, z);
      k.holder.rotation.y = k.r;
      k.av.streckeBeine(false);
      if (sitzt) k.av.bewegung("sit");
      else if (geht) k.av.bewegung("walk", { tempo: Math.round(klemme(geht / GANG, 0.7, 1.6) * 10) / 10 });
      else k.av.bewegung("idle");
      // Bier in der linken Hand, solange er sitzt; ab und zu ein Schluck
      const [kre, kli] = k.av.hands;
      if (kp.modus === "sitzt" && !kp.glas) {
        kp.glas = baueGlas("bier");
        kli.add(kp.glas.group);
      } else if (kp.modus !== "sitzt" && kp.glas) {
        raeumGlas(kp.glas);
        kp.glas = null;
        kli.position.copy(HAND_RUHE[1]);
      }
      let kopfNeigung = 0;
      if (kp.glas) {
        const seit = time - kp.schluckAb;
        if (seit > KEEPER_SCHLUCK_ALLE) kp.schluckAb = time;
        const schluck = seit >= 0 && seit < SCHLUCK_S;
        const p = schluck ? sanft(klemme(Math.min(seit / 0.35, (SCHLUCK_S - seit) / 0.35))) : 0;
        kli.position.set(lerp(0.4, 0.08, p), lerp(1.08, 1.4, p), 0.62);
        kopfNeigung = -0.28 * p;
        kp.glas.setze(0.35 + 0.65 * (1 - ((time - kp.ab) % 240) / 240));
      }
      k.av.neige(0, kopfNeigung);
      // ein Glas reichen (der Barkeeper springt für einen Gast aus dem Saal ein): wie sonst, nur vom Hocker aus
      if (k.gibt > 0) {
        k.gibt = Math.max(0, k.gibt - dt);
        const p = Math.min(1, k.gibt / 0.25, (1 - k.gibt) / 0.25);
        setzeHand(kre, HAND_RUHE[0], -0.25, 1.3, 1.05, p);
        if (k.gibt === 0) kre.position.copy(HAND_RUHE[0]);
      }
      k.av.update(time, dt);
      if (kp.modus === "steht") {
        k.hoch = 0;
        k.av.neige(0, 0);
      }
      return true;
    },
    /**
     * Jedes Bild: Stammgäste setzen und bewegen, Schilder malen und ausrichten. t: Serverzeit (ms). sicht: { schilder
     * (dürfen die Schilder zu sehen sein — Ebene, Raum), kamera, hoehe (Bildhöhe in CSS-Pixeln) }
     */
    update(time, dt, t, sicht) {
      jetzt = time;
      serverT = t;
      const fov = sicht.kamera?.isPerspectiveCamera ? sicht.kamera.fov : 60;
      const k = (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2)) / Math.max(1, sicht.hoehe || 1);
      for (const g of [...gaeste.values()]) {
        if (!g.imStand && (g.zustand !== "geht" || !Number.isFinite(g.bis) || t >= g.bis)) {
          entsorgeGast(g);
          continue;
        }
        const l = lage(g, t);
        g.x = l.x;
        g.z = l.z;
        if (l.r !== null) g.r = l.geht ? winkelLerp(g.r, l.r, 1 - Math.exp(-dt * 10)) : winkelLerp(g.r, l.r, 1 - Math.exp(-dt * 8));
        else g.r = winkelLerp(g.r, BLICK_SITZ, 1 - Math.exp(-dt * 6));
        g.holder.position.set(l.x, l.y - fuss * (1 - l.wachs), l.z); // (beim Wachsen bleiben die Füße am Boden)
        g.holder.rotation.y = g.r;
        g.holder.scale.setScalar(groesse * Math.max(0.001, l.wachs));
        g.holder.visible = l.wachs > 0.01;
        g.av.streckeBeine(false);
        if (l.sitzt) g.av.bewegung("sit");
        else if (l.geht) g.av.bewegung("walk", { tempo: Math.round(klemme(l.geht / GANG, 0.7, 1.6) * 10) / 10 });
        else g.av.bewegung("idle");
        // Glas: wer bedient ist und noch sitzt, hält sein Getränk und trinkt ab und zu (beim Gehen bleibt es stehen)
        const trinkt = g.zustand === "trinkt" && l.sitzt;
        if (trinkt && !g.glas) {
          const rez = g.glasRezept || "bier";
          const gl = glasZu(rez);
          g.glas = baueGlas(gl.art, gl.sorte);
          g.av.hands[1].add(g.glas.group);
          if (g.gedientAb === null) g.gedientAb = Number.isFinite(g.bis) ? g.bis - 26000 : t;
        } else if (!trinkt && g.glas) {
          raeumGlas(g.glas);
          g.glas = null;
        }
        const [re, li] = g.av.hands;
        let reAn = false;
        let liAn = false;
        let kopfNeigung = 0;
        if (g.glas) {
          const lang = Math.max(4000, (g.bis || t) - g.gedientAb);
          g.glas.setze(0.12 + 0.88 * klemme(1 - (t - g.gedientAb) / lang));
          const seit = ((t / 1000 + g.nr * 1.37) % 7.5) - 2.2;
          const p = seit >= 0 && seit < SCHLUCK_S ? sanft(klemme(Math.min(seit / 0.35, (SCHLUCK_S - seit) / 0.35))) : 0;
          li.position.set(lerp(0.4, 0.08, p), lerp(1.08, 1.4, p), 0.62);
          kopfNeigung = -0.28 * p;
          liAn = true;
        }
        // Gesten zur Reaktion: Daumen hoch, Achselzucken, wütend die Fäuste
        const re2 = g.reaktion && t < g.reaktion.bis ? g.reaktion : null;
        if (re2?.geste) {
          const s = (t - re2.ab) / 1000;
          if (re2.geste === "daumen" && s < 1.5) {
            setzeHand(re, HAND_RUHE[0], -0.36, 1.62, 0.5, sanft(klemme(Math.min(s / 0.25, (1.5 - s) / 0.3))));
            reAn = true;
          } else if (re2.geste === "achsel" && s < 1.3) {
            const w = sanft(klemme(Math.min(s / 0.25, (1.3 - s) / 0.3)));
            setzeHand(re, HAND_RUHE[0], -0.78, 1.22, 0.4, w);
            reAn = true;
            if (!g.glas) {
              setzeHand(li, HAND_RUHE[1], 0.78, 1.22, 0.4, w);
              liAn = true;
            }
          } else if (re2.geste === "sauer" && s < 2.2) {
            const w = sanft(klemme(Math.min(s / 0.2, (2.2 - s) / 0.3)));
            const zitter = Math.sin(s * 22) * 0.06;
            setzeHand(re, HAND_RUHE[0], -0.42, 1.72 + zitter, 0.42, w);
            setzeHand(li, HAND_RUHE[1], 0.42, 1.72 - zitter, 0.42, w);
            reAn = true;
            liAn = true;
            kopfNeigung = 0.15 * w;
          }
        }
        if (!reAn && g.reAn) re.position.copy(HAND_RUHE[0]);
        if (!liAn && g.liAn) li.position.copy(HAND_RUHE[1]);
        g.reAn = reAn;
        g.liAn = liAn;
        g.av.neige(0, kopfNeigung);
        g.av.update(time, dt);
        // Schild über dem Kopf
        const s = g.schild;
        const inhalt = inhaltVon(g, t);
        const key = inhaltKey(inhalt);
        if (key !== s.key) {
          s.key = key;
          maleSchild(s, inhalt);
        }
        s.sprite.visible = !!sicht.schilder && g.holder.visible && l.wachs > 0.6;
        s.sprite.position.set(l.x, schildHoehe(l.y), l.z);
        s.sprite.scale.set(SCHILD_B * k, SCHILD_H * k, 1);
      }
      // „+N“ steigt über dem Schild des Gasts auf und vergeht (in Bildpunkten über dem Fuß des Schilds: über der Blase
      // mit Spruch und Sternen, gleich weit, wie nah man auch steht)
      for (const p of [...schwebende]) {
        const s = time - p.ab;
        if (s > 1.8) {
          wegSchweben(p);
          continue;
        }
        p.sprite.visible = !!sicht.schilder;
        p.sprite.position.set(p.x, p.y, p.z);
        p.sprite.center.y = -(PLUS_UEBER + s * 30) / PLUS_H;
        p.sprite.scale.set(PLUS_B * k, PLUS_H * k, 1);
        p.sprite.material.opacity = klemme((1.8 - s) / 0.5);
      }
    },
    /** Wo ein Stammgast gerade sitzt oder geht (Prüfstand). */
    _gaeste: () => [...gaeste.values()].map((g) => ({ nr: g.nr, name: g.name, hocker: g.hocker, zustand: g.zustand, x: Math.round(g.x * 100) / 100, z: Math.round(g.z * 100) / 100, y: Math.round(g.holder.position.y * 100) / 100, glas: g.glas ? `${g.glas.art}:${g.glas.sorte || ""}` : null, schild: g.schild.key })),
    _keeper: () => ({ ...kp, glas: !!kp.glas }),
    _serverT: () => serverT,
    dispose() {
      for (const g of [...gaeste.values()]) entsorgeGast(g);
      for (const id of [...requisiten.keys()]) entsorgeRequisiten(id);
      for (const p of [...schwebende]) wegSchweben(p);
      raeumGlas(kp.glas);
      kp.glas = null;
      chromM.matcap.dispose();
      chromM.dispose();
      gruppe.removeFromParent();
    },
  };
}
