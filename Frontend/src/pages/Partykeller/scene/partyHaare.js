// scene/partyHaare.js — alle Frisuren im Partykeller (seit Runde 55, 29.11.2026). Nutzer: „Lange Haare sehen komisch
// aus von der Seite (wie Koteletten, weil sie so abgetrennt sind) — außerdem sehen alle Haare wie ein Topfschnitt aus.“
//
// Vorher: eine Halbkugel mit waagerechtem Rand rundum (Topfschnitt), dahinter ein flacher Vorhang und zwei einzelne
// Strähnen vor den Schultern. Jetzt:
//   • Haarkappe mit geformtem Haaransatz (kappeGeo): vorn hoch über den Augen, an den Schläfen hinter die Augen zurück,
//     an den Seiten tief, hinten bis in den Nacken; der Rand ist leicht unregelmäßig, die Kappe läuft zum Rand hin dünn
//     aus (keine Stufe), Strähnen als Textur in Fließrichtung, bei den langen Haaren ein Seitenscheitel.
//   • Lange Haare (1–5): EINE Haarmasse (maehne) von den Schläfen über den Hinterkopf bis über den Rücken, mit Dicke.
//     Sie wird jedes Bild neu gelegt: oben am Kopf, darunter fällt sie nach unten (Richtung der Schwerkraft im Raum der
//     Figur), schwingt mit einer Feder nach, wenn sich Kopf oder Figur bewegen, und wird aus Körper und Kopf
//     herausgeschoben — so sticht sie bei keinem Tanz hinein und hängt beim Liegen nach unten.
//   • Zopf: hoher Pferdeschwanz, der genauso nachschwingt (ein Schlauch); Dutt: Knoten oben; Irokese: ein Kamm aus einem
//     Stück mit Zacken; Afro: dicke lockige Kugel (Kappe mit Locken-Verschiebung und Locken-Textur); Pony: Fransen bis
//     knapp über die Augen.
//
// Maße des Kopfs (Worldflip/scene/avatars.js): Kugel mit Radius 0,43 um den Nullpunkt der Gruppe K, Gesicht nach +z,
// Augen (Radius 0,115) bei (±0,16 | 0,06 | 0,36) — von vorn gesehen 24° neben der Mitte, oben bis 65° unter dem
// Scheitel. Körper (blobRig.js): Kapsel Radius 0,42, gerades Stück 0,19, Mitte im Nullpunkt von R.
// Winkel hier: phi um die Hochachse, 0 = vorn (+z), +π/2 = Seite +x; theta vom Scheitel (0) nach unten.
import * as THREE from "three";
import { createSchlauch } from "../../Worldflip/scene/schlauch.js";
import { HAAR_FARBEN, LANGE_HAARE, haarFarbe } from "../teile.js";

const KOPF_R = 0.43;
const RUMPF_R = 0.42;
const RUMPF_HALB = 0.095; // halbes gerades Stück der Körperkapsel
const LUFT = 0.012; // so weit liegt die Kappe am Rand über der Haut (nie zwei Flächen aufeinander)
const GRAD = Math.PI / 180;
/** Kopfstücke, die den Kopf nicht bedecken (Hasenohren, Teufelshörner, Heiligenschein, Kopfhörer): Frisur bleibt voll. */
const FREI_KOPF = new Set([3, 7, 8, 11]);

const klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const weich = (a, b, v) => {
  const t = klemm((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Winkel auf −π … π */
const winkel = (p) => Math.atan2(Math.sin(p), Math.cos(p));

// ── Herausschieben mit Stetigkeit (Runde 70, 03.12.2026) ──
// Nutzer: „die langen Haare gehen oft durch den Körper beim Strippen“. Gemessen (an der Stange, Twerk, Sideflip): Jeder
// Punkt der Mähne wurde einzeln auf kürzestem Weg aus dem Körper geschoben. Fällt eine Strähne aber quer durch den
// Körper (schräg an der Stange, vornübergebeugt beim Twerk), liegt ihr nächster Punkt schon jenseits der Achse und
// kommt auf der ANDEREN Seite heraus — die Fläche zwischen den beiden Punkten ging mitten durch den Körper (bis 0,41
// tief, also durch die Mitte). Dazu kannte die Mähne weder Brust noch Arme und Beine.
// Jetzt: Jeder Punkt kennt seinen Vorgänger auf derselben Strähne und bleibt auf dessen Seite; von dort darf er je
// Schritt nur 35° um Körper, Brust oder Glied herum (die Sehne zwischen beiden bleibt dann außerhalb der Haut).
const COS_STETIG = Math.cos(35 * GRAD);
const SIN_STETIG = Math.sin(35 * GRAD);
/** Achse der Körperkapsel (Raum des Körpers) */
const RUMPF_A = new THREE.Vector3(0, -RUMPF_HALB, 0);
const RUMPF_B = new THREE.Vector3(0, RUMPF_HALB, 0);
/** Brust (partyTeile.js, Platz „brust“): zwei Kugeln im Raum des Körpers */
const BRUST = [new THREE.Vector3(-0.2, 0.2, 0.34), new THREE.Vector3(0.2, 0.2, 0.34)];
const BRUST_R = 0.18;
const _a = new THREE.Vector3();
const _m = new THREE.Vector3();
const _n = new THREE.Vector3();
const _q = new THREE.Vector3();
const _r = new THREE.Vector3();
const _s = new THREE.Vector3();
const _t = new THREE.Vector3();

/** nächster Punkt der Strecke a–b zu p → out */
function aufStrecke(p, a, b, out) {
  _q.subVectors(b, a);
  const l2 = _q.lengthSq();
  const k = l2 > 1e-12 ? klemm(_t.subVectors(p, a).dot(_q) / l2) : 0;
  return out.copy(a).addScaledVector(_q, k);
}

/**
 * Schiebt p aus der Kapsel um die Strecke a–b (Radius rr; a = b: Kugel) → true, wenn p sich bewegt hat.
 * vor: der Punkt davor auf derselben Strähne (schon draußen) oder null. Ohne vor auf kürzestem Weg hinaus (stimmt nur
 * für Punkte knapp unter der Haut). Mit vor bleibt p auf dessen Seite, höchstens 35° weiter um die Kapsel herum — auch
 * dann, wenn p selbst schon wieder draußen liegt, die Strecke von vor zu p aber hindurchführt (dafür genügt die Mitte:
 * die Schritte einer Strähne sind kurz). Exportiert für __tests__/haare.test.js.
 */
export function ausKapsel(p, a, b, rr, vor) {
  aufStrecke(p, a, b, _a);
  _r.subVectors(p, _a);
  const dd = _r.length();
  if (dd >= rr) {
    if (!vor) return false;
    _m.addVectors(p, vor).multiplyScalar(0.5);
    if (_m.distanceToSquared(aufStrecke(_m, a, b, _s)) >= rr * rr) return false;
  }
  if (dd > 1e-6) _r.divideScalar(dd);
  else _r.set(0, 0, -1);
  if (vor) {
    _n.subVectors(vor, aufStrecke(vor, a, b, _s));
    const nl = _n.length();
    if (nl > 1e-6) {
      _n.divideScalar(nl);
      const c = _r.dot(_n);
      if (c < COS_STETIG) {
        _m.copy(_r).addScaledVector(_n, -c);
        const ml = _m.length();
        if (ml < 1e-6) _r.copy(_n);
        else _r.copy(_n).multiplyScalar(COS_STETIG).addScaledVector(_m, SIN_STETIG / ml);
      }
    }
  }
  p.copy(_a).addScaledVector(_r, rr);
  return true;
}

/** Haaransatz als Kurve über den Abstand von vorn (0 … π): [[Winkel, Grad unter dem Scheitel], …], weich verbunden. */
function ansatz(punkte) {
  return (phi) => {
    const a = Math.abs(winkel(phi));
    for (let k = 1; k < punkte.length; k += 1) {
      if (a <= punkte[k][0]) {
        const [a0, d0] = punkte[k - 1];
        const [a1, d1] = punkte[k];
        const t = (a - a0) / (a1 - a0);
        return (d0 + (d1 - d0) * t * t * (3 - 2 * t)) * GRAD;
      }
    }
    return punkte[punkte.length - 1][1] * GRAD;
  };
}

/** Haaransätze je Frisur (vorn → Schläfe hinter dem Auge → Seite → Nacken). */
const ANSATZ = {
  // lange Haare: hoch über der Stirn, an den Seiten tief, hinten bis in den Nacken
  lang: ansatz([[0, 52], [0.25, 49], [0.5, 50], [0.85, 64], [1.15, 90], [1.6, 110], [2.2, 126], [Math.PI, 132]]),
  // zurückgekämmt (Zopf, Dutt): etwas höher und glatter
  zurueck: ansatz([[0, 50], [0.18, 47], [0.42, 42], [0.7, 52], [0.95, 70], [1.3, 96], [1.9, 116], [2.5, 132], [Math.PI, 138]]),
  // Pony: über der Stirn bis knapp über die Augen (Augen oben bei 65°)
  pony: ansatz([[0, 61], [0.5, 61], [0.75, 66], [1.0, 80], [1.35, 94], [2.0, 116], [2.6, 130], [Math.PI, 134]]),
  // Afro: rundum voll, die Stirn frei
  afro: ansatz([[0, 47], [0.6, 53], [0.9, 68], [1.3, 100], [2.0, 120], [Math.PI, 132]]),
};

/** Strähnen (Graustufen, mal die Haarfarbe): senkrechte Linien in Fließrichtung, ein heller Glanzstreifen. */
const straehnenBild = {};
/** oben: auch oben im Bild enden die Strähnen einzeln (die Mähne: ihr oberer Rand liegt auf der Kappe) */
function straehnenCanvas(oben = false) {
  if (straehnenBild[oben]) return straehnenBild[oben];
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#d9d9d9";
  x.fillRect(0, 0, 128, 256);
  let s = 7;
  const z = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
  for (let i = 0; i < 150; i += 1) {
    const u = z() * 128;
    const hell = 150 + Math.floor(z() * 105);
    x.strokeStyle = `rgb(${hell},${hell},${hell})`;
    x.lineWidth = 0.8 + z() * 1.6;
    x.beginPath();
    const w = z() * 6;
    for (let v = 0; v <= 256; v += 16) x.lineTo(u + Math.sin(v * 0.03 + w) * 2.2, v);
    x.stroke();
  }
  // Glanz: ein heller Streifen quer zu den Strähnen
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.18, "rgba(255,255,255,0)");
  g.addColorStop(0.3, "rgba(255,255,255,0.28)");
  g.addColorStop(0.42, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 256);
  // Unten im Bild (= am Haaransatz der Kappe und an den Spitzen der langen Haare) enden die Strähnen einzeln, jede
  // woanders: Das Material schneidet dort mit alphaTest aus — statt einer glatten Kante (Topfschnitt) ein Rand aus
  // Strähnen. Je 2 px eine Strähne, 0 … 30 px vom unteren Rand weg.
  for (let u = 0; u < 128; u += 2) {
    const lang = 3 + Math.floor(z() * 18 * (0.5 + 0.5 * Math.abs(Math.sin(u * 0.21))));
    x.clearRect(u, 256 - lang, 2, lang);
    if (oben) {
      const o = 2 + Math.floor(z() * 30);
      x.clearRect(u, 0, 2, o);
    }
  }
  straehnenBild[oben] = c;
  return c;
}
/** Locken (Afro): viele kleine Ringe, hell und dunkel durcheinander. */
let lockenBild = null;
function lockenCanvas() {
  if (lockenBild) return lockenBild;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = "#c4c4c4";
  x.fillRect(0, 0, 128, 128);
  let s = 11;
  const z = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
  for (let i = 0; i < 260; i += 1) {
    const hell = 120 + Math.floor(z() * 135);
    x.strokeStyle = `rgb(${hell},${hell},${hell})`;
    x.lineWidth = 1.2 + z() * 1.4;
    x.beginPath();
    x.arc(z() * 128, z() * 128, 2 + z() * 4, z() * 6, z() * 6 + 4.2);
    x.stroke();
  }
  lockenBild = c;
  return c;
}

/**
 * Haarkappe: Gitter über (phi, theta) von oben bis zum Haaransatz. dick(theta, phi, rand) = Dicke über der Haut
 * (rand: Abstand zum Ansatz in Bogenmaß); delle(theta, phi) = Vertiefung (Scheitel); wirr: wie unregelmäßig der Rand.
 */
function kappeGeo({ bis, dick, delle = null, wirr = 0.035, n = 56, m = 18, uWdh = 6 }) {
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= n; i += 1) {
    const phi = -Math.PI + (i / n) * Math.PI * 2;
    const rand0 = bis(phi) + wirr * (Math.sin(phi * 17) * 0.6 + Math.sin(phi * 29 + 1.3) * 0.4);
    for (let j = 0; j <= m; j += 1) {
      const t = j / m;
      const th = rand0 * t;
      const r = KOPF_R + LUFT + dick(th, phi, rand0 - th) - (delle ? delle(th, phi) : 0);
      const st = Math.sin(th);
      pos.push(r * st * Math.sin(phi), r * Math.cos(th), r * st * Math.cos(phi));
      uv.push((i / n) * uWdh, 1 - t);
    }
  }
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < m; j += 1) {
      const a = i * (m + 1) + j;
      const b = a + m + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Matrix von o in den Raum von ziel (beide im selben Baum, ziel ein Vorfahr) → true, wenn ziel gefunden wurde. */
function relativ(o, ziel, out) {
  out.identity();
  let x = o;
  while (x && x !== ziel) {
    x.updateMatrix();
    out.premultiply(x.matrix);
    x = x.parent;
  }
  return x === ziel;
}

/**
 * Was alle bewegten Haare brauchen: Kopf und Körper im Raum der Figur (innen), Schwerkraft dort, und eine Feder,
 * die dem Kopf nachläuft (in Weltkoordinaten — so schwingen die Haare auch, wenn die ganze Figur läuft oder sich dreht).
 */
function haarPhysik(av, K, R, { brust = false } = {}) {
  const innen = av.innen;
  const Mk = new THREE.Matrix4();
  const Mr = new THREE.Matrix4();
  const MkInv = new THREE.Matrix4();
  const MrInv = new THREE.Matrix4();
  const welt = new THREE.Matrix4();
  const weltInv = new THREE.Matrix4();
  const g = new THREE.Vector3(0, -1, 0);
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  const kopfMitte = new THREE.Vector3();
  const lag = new THREE.Vector3(); // wie weit die Haare dem Kopf hinterherhängen (Raum der Figur)
  const feder = { pos: new THREE.Vector3(), tempo: new THREE.Vector3(), alt: new THREE.Vector3(), zug: new THREE.Vector3(), los: false };
  // Arme und Beine (Raum der Figur, blobRig.js): je Glied die Punkte und ein Kasten drumherum (spart fast alle Prüfungen)
  const glieder = [];
  for (let s = 0; s < 2; s += 1) {
    if (av.armPunkte?.[s]) glieder.push({ punkte: av.armPunkte[s], bein: false, s, r: 0, min: new THREE.Vector3(), max: new THREE.Vector3() });
    if (av.beinPunkte?.[s]) glieder.push({ punkte: av.beinPunkte[s], bein: true, s, r: 0, min: new THREE.Vector3(), max: new THREE.Vector3() });
  }
  // Liegt die Figur, fallen die Haare zum Boden — und nicht hindurch: Boden = tiefster Punkt von Körper und Kopf in
  // Richtung der Schwerkraft. Nur im Liegen (weich ein- und ausgeblendet: ein Salto ist kein Liegen)
  const boden = { w: 0, tiefe: 0 };
  const letzt = { p: null, r: new THREE.Vector3() }; // zuletzt aus dem Körper geschobener Punkt, im Raum des Körpers
  return {
    innen,
    Mk,
    kopfMitte,
    g,
    lag,
    boden,
    /** Jedes Bild zuerst: Lagen messen, Feder weiterrechnen. → false, wenn die Figur (noch) kein Skelett-Raum hat */
    schritt(dt, ctx) {
      if (!innen || !relativ(K, innen, Mk) || !relativ(R, innen, Mr)) return false;
      MkInv.copy(Mk).invert();
      MrInv.copy(Mr).invert();
      kopfMitte.setFromMatrixPosition(Mk);
      innen.updateWorldMatrix(true, false);
      welt.copy(innen.matrixWorld);
      weltInv.copy(welt).invert();
      // Schwerkraft im Raum der Figur (liegt sie, fallen die Haare zum Boden, nicht zu den Füßen)
      v.copy(kopfMitte).applyMatrix4(welt);
      w.copy(v);
      w.y -= 1;
      w.applyMatrix4(weltInv);
      g.copy(w).sub(kopfMitte).normalize();
      for (const gl of glieder) {
        gl.r = (av.gliedRadius ? av.gliedRadius(gl.s, gl.bein) : gl.bein ? 0.098 : 0.078) + 0.03;
        gl.min.set(Infinity, Infinity, Infinity);
        gl.max.set(-Infinity, -Infinity, -Infinity);
        for (const p of gl.punkte) {
          gl.min.min(p);
          gl.max.max(p);
        }
        gl.min.subScalar(gl.r);
        gl.max.addScalar(gl.r);
      }
      // Boden: Achse des Körpers mehr als 60° aus der Senkrechten = liegt (auch vornübergebeugt — dann sind die Füße
      // das Tiefste, und der Boden liegt dort)
      v.set(0, 1, 0).transformDirection(Mr);
      boden.w += (Math.abs(v.dot(g)) < 0.5 ? 1 - boden.w : -boden.w) * Math.min(1, (dt || 0.016) * 3);
      if (boden.w > 0.001) {
        const rr = RUMPF_R * Mr.getMaxScaleOnAxis();
        let t = Math.max(w.copy(RUMPF_A).applyMatrix4(Mr).dot(g), w.copy(RUMPF_B).applyMatrix4(Mr).dot(g)) + rr;
        t = Math.max(t, kopfMitte.dot(g) + KOPF_R);
        for (const gl of glieder) for (const p of gl.punkte) t = Math.max(t, p.dot(g) + gl.r);
        boden.tiefe = t - 0.015;
      }
      // Feder: läuft dem Punkt unter dem Kopf hinterher
      const f = feder;
      w.copy(kopfMitte).addScaledVector(g, 0.4).applyMatrix4(welt); // Weltlage des Nackens
      if (!f.los || f.pos.distanceToSquared(w) > 9) {
        f.pos.copy(w);
        f.alt.copy(w);
        f.tempo.set(0, 0, 0);
        f.zug.set(0, 0, 0);
        f.los = true;
      }
      const d = Math.min(0.05, Math.max(0.001, dt || 0.016));
      // Fahrtwind: wer läuft, dem wehen die Haare nach hinten (Geschwindigkeit des Nackens, geglättet)
      v.copy(w).sub(f.alt).divideScalar(d);
      f.zug.lerp(v, Math.min(1, d * 6));
      f.alt.copy(w);
      v.copy(w).sub(f.pos).multiplyScalar(55).addScaledVector(f.tempo, -7.5);
      f.tempo.addScaledVector(v, d);
      f.pos.addScaledVector(f.tempo, d);
      // Versatz in Weltkoordinaten → Raum der Figur
      v.copy(f.pos).addScaledVector(f.zug, -0.05).applyMatrix4(weltInv);
      w.copy(w).applyMatrix4(weltInv);
      lag.copy(v).sub(w);
      // im Takt wippen
      lag.addScaledVector(g, -(ctx?.kick || 0) * 0.03);
      if (lag.length() > 0.35) lag.setLength(0.35);
      return true;
    },
    /**
     * Punkt (Raum der Figur) aus dem Körper schieben: Kapsel + luft, dazu die Brust, wenn die Figur eine hat.
     * vor: Punkt davor auf derselben Strähne (ausKapsel) — dann bleibt die Strähne auf ihrer Seite des Körpers.
     */
    ausKoerper(p, luft, vor = null) {
      v.copy(p).applyMatrix4(MrInv);
      // (der Punkt davor ist meist der, den dieser Aufruf zuletzt hatte: dann liegt er im Raum des Körpers schon vor)
      const rv = vor ? (vor === letzt.p ? w.copy(letzt.r) : w.copy(vor).applyMatrix4(MrInv)) : null;
      let weg = ausKapsel(v, RUMPF_A, RUMPF_B, RUMPF_R + luft, rv);
      // (die Brust liegt vorn, samt Luft ab z = 0,34 − 0,18 − luft: alles dahinter muss nicht geprüft werden)
      const vorn = BRUST[0].z - BRUST_R - luft;
      if (brust && (v.z > vorn || (rv && rv.z > vorn))) {
        for (const c of BRUST) weg = ausKapsel(v, c, c, BRUST_R + luft, rv) || weg;
        // (wo die Brust am Körper ansetzt, schöbe sie in ihn hinein: danach noch einmal knapp aus dem Körper)
        if (weg) ausKapsel(v, RUMPF_A, RUMPF_B, RUMPF_R + luft, null);
      }
      letzt.p = p;
      letzt.r.copy(v);
      if (weg) p.copy(v.applyMatrix4(Mr));
    },
    /**
     * Zwei Nachbarn derselben Zeile (Raum der Figur): liegt die Mitte zwischen ihnen im Körper — die Strähnen sind zu
     * beiden Seiten eines Grats gefallen, etwa über die Schulter im Salto —, gehen beide um so viel hinaus, dass die
     * Mitte auf der Haut liegt (die Haare spannen sich darüber wie ein Tuch).
     */
    ausKoerperQuer(pa, pb, luft) {
      // (nah beieinander kann die Mitte kaum tiefer liegen als die beiden: bei 0,15 Abstand 6 mm — die Luft ist größer)
      if (pa.distanceToSquared(pb) < 0.0225) return;
      v.addVectors(pa, pb).multiplyScalar(0.5);
      w.copy(v).applyMatrix4(MrInv);
      if (!ausKapsel(w, RUMPF_A, RUMPF_B, RUMPF_R + luft, null)) return;
      w.applyMatrix4(Mr).sub(v);
      pa.add(w);
      pb.add(w);
    },
    /** Punkt (Raum der Figur) aus Armen und Beinen schieben (je Glied nur das nächste Stück; vor wie bei ausKoerper) */
    ausGliedern(p, vor = null) {
      for (const gl of glieder) {
        if (p.x < gl.min.x || p.y < gl.min.y || p.z < gl.min.z || p.x > gl.max.x || p.y > gl.max.y || p.z > gl.max.z) continue;
        const pk = gl.punkte;
        let best = -1;
        let bestD = gl.r * gl.r;
        for (let k = 0; k < pk.length - 1; k += 1) {
          const d = p.distanceToSquared(aufStrecke(p, pk[k], pk[k + 1], v));
          if (d < bestD) {
            bestD = d;
            best = k;
          }
        }
        if (best >= 0) ausKapsel(p, pk[best], pk[best + 1], gl.r, vor);
      }
    },
    /** Im Liegen nicht unter den Boden (boden): was tiefer wäre, liegt auf ihm und breitet sich vom Kopf weg aus */
    aufBoden(p) {
      if (boden.w <= 0.001) return;
      const zuTief = p.dot(g) - boden.tiefe;
      if (zuTief <= 0) return;
      v.copy(p).sub(kopfMitte);
      v.addScaledVector(g, -v.dot(g));
      const l = v.length();
      p.addScaledVector(g, -zuTief * boden.w);
      if (l > 1e-3) p.addScaledVector(v, (zuTief * boden.w) / l);
    },
    /** Punkt (Raum der Figur) aus dem Kopf schieben */
    ausKopf(p, luft) {
      v.copy(p).applyMatrix4(MkInv);
      const dd = v.length();
      const rr = KOPF_R + luft;
      if (dd >= rr) return;
      if (dd < 1e-4) v.set(0, 0, -rr);
      else v.multiplyScalar(rr / dd);
      p.copy(v.applyMatrix4(Mk));
    },
  };
}

/**
 * Lange Haare: die Haarmasse über Hinterkopf, Seiten und Rücken. Spalten von der einen Schläfe über den Hinterkopf
 * zur anderen; Zeilen von oben (unter der Kappe) bis zu den Spitzen. Zwei Lagen (außen/innen) mit geschlossenen Rändern.
 */
function baueMaehne({ av, K, R, mat, teil, laeufe, geos, mats, weg, kappeR, bis, koerperLuft = 0.055, brust = false }) {
  const phys = haarPhysik(av, K, R, { brust });
  if (!phys.innen) return;
  const NC = 21;
  const NR = 16;
  const PHI = 1.95; // so weit reicht die Masse von hinten nach vorn (68° neben der Nase: hinter den Augen)
  const SL = 0.34; // bis hier liegt sie am Kopf, danach fällt sie
  const anzahl = NC * NR * 2;
  const pos = new Float32Array(anzahl * 3);
  const uv = new Float32Array(anzahl * 2);
  const idx = [];
  const at = (lage, i, j) => lage * NC * NR + i * NR + j;
  for (let lage = 0; lage < 2; lage += 1) {
    for (let i = 0; i < NC; i += 1) {
      for (let j = 0; j < NR; j += 1) {
        const k = at(lage, i, j);
        uv[k * 2] = (i / (NC - 1)) * 4;
        uv[k * 2 + 1] = 1 - j / (NR - 1);
      }
    }
  }
  for (let i = 0; i < NC - 1; i += 1) {
    for (let j = 0; j < NR - 1; j += 1) {
      const a = at(0, i, j);
      const b = at(0, i + 1, j);
      idx.push(a, b, a + 1, b, b + 1, a + 1); // außen
      const c = at(1, i, j);
      const d = at(1, i + 1, j);
      idx.push(c, c + 1, d, d, c + 1, d + 1); // innen (umgekehrt)
    }
  }
  // Ränder: die beiden Seiten und unten die Spitzen
  for (const i of [0, NC - 1]) {
    for (let j = 0; j < NR - 1; j += 1) {
      const a = at(0, i, j);
      const c = at(1, i, j);
      if (i === 0) idx.push(a, a + 1, c, c, a + 1, c + 1);
      else idx.push(a, c, a + 1, c, c + 1, a + 1);
    }
  }
  for (let i = 0; i < NC - 1; i += 1) {
    const a = at(0, i, NR - 1);
    const b = at(0, i + 1, NR - 1);
    const c = at(1, i, NR - 1);
    const d = at(1, i + 1, NR - 1);
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  // (eigenes Bild: oben enden die Strähnen ebenfalls einzeln — so ist der obere Rand auf der Kappe keine Linie)
  const tex = new THREE.CanvasTexture(straehnenCanvas(true));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  weg(tex);
  const maehneM = mat.clone();
  maehneM.map = tex;
  mats.add(maehneM);
  const mesh = teil(geo, maehneM, phys.innen);
  // (Runde 82: statt frustumCulled = false eine Kugel, die jedes Bild mitgerechnet wird — sonst zeichnete three.js
  // die Mähne auch hinter einem und in jedem Schattenbild)
  geo.boundingSphere = new THREE.Sphere();
  mesh.userData.kugelJeBild = true; // (Prüfstand: Weglassen außerhalb des Bilds geprüft)
  const kMin = new THREE.Vector3();
  const kMax = new THREE.Vector3();
  geos.add(geo);

  // feste Werte je Spalte
  const spalten = Array.from({ length: NC }, (_, i) => {
    const psi = -1 + (2 * i) / (NC - 1);
    const phi = Math.PI + psi * PHI;
    const th0 = bis(phi) - 0.45; // oben: auf der Kappe, ein gutes Stück über ihrem Rand
    const thL = (112 + 17 * Math.pow(1 - Math.abs(psi), 1.4)) * GRAD; // hier verlässt sie den Kopf
    // Länge des fallenden Teils: hinten länger, an den Seiten kürzer, die Spitzen nicht in einer Linie
    const lang = 0.6 + 0.14 * (1 - psi * psi) + 0.035 * Math.sin(psi * 9.3) + 0.02 * Math.sin(psi * 23);
    return { psi, phi, th0, thL, lang };
  });
  const P = Array.from({ length: NC * NR }, () => new THREE.Vector3());
  const JL = Math.round(SL * (NR - 1)); // letzte Zeile am Kopf: hier verlässt die Strähne ihn
  const L = new THREE.Vector3();
  const Z = new THREE.Vector3(); // wohin der Punkt ohne Hindernis fiele
  const Zvor = new THREE.Vector3();
  const n = new THREE.Vector3();
  const h = new THREE.Vector3();
  laeufe.push((time, dt, ctx) => {
    if (!phys.schritt(dt, ctx)) return;
    const { g, lag, Mk, kopfMitte } = phys;
    for (let i = 0; i < NC; i += 1) {
      const sp = spalten[i];
      const sinP = Math.sin(sp.phi);
      const cosP = Math.cos(sp.phi);
      for (let j = 0; j < NR; j += 1) {
        const s = j / (NR - 1);
        const p = P[i * NR + j];
        if (s <= SL) {
          // am Kopf: vom Ansatz unter der Kappe über den Hinterkopf, dabei langsam vom Kopf weg (Volumen)
          const t = s / SL;
          const th = sp.th0 + (sp.thL - sp.th0) * t;
          // (oben genau auf der Kappe, darunter vom Kopf weg: Volumen)
          const r = Math.max(kappeR(th, sp.phi) + 0.006, KOPF_R + 0.03 + 0.025 * weich(0.3, 1, t));
          const st = Math.sin(th);
          p.set(r * st * sinP, r * Math.cos(th), r * st * cosP).applyMatrix4(Mk);
          // (gebeugt oder mit zurückgelegtem Kopf liegt der Nacken schon am Rücken: der untere Teil am Kopf geht aus
          // dem Körper, und die Strähne beginnt außerhalb)
          if (j >= JL - 2) phys.ausKoerper(p, koerperLuft);
          if (j === JL) L.copy(p);
        } else {
          // fällt: von der Stelle, an der sie den Kopf verlässt, der Schwerkraft nach; schwingt nach
          const t = (s - SL) / (1 - SL);
          const wipp = Math.pow(t, 1.25);
          Z.copy(L).addScaledVector(g, sp.lang * t).addScaledVector(lag, wipp);
          // leichtes Wehen quer, je Spalte etwas versetzt
          h.set(-g.z, 0, g.x);
          Z.addScaledVector(h, Math.sin(time * 1.3 + sp.psi * 2.2) * 0.012 * wipp);
          // Die Strähne geht vom Punkt davor aus ihren Schritt weiter (nicht zu ihrem Ziel Z): hat Körper, Arm oder Bein
          // sie beiseitegeschoben, hängt sie von dort weiter herab, statt durch den Körper zu ihrem Ziel zu springen.
          // Ein Schritt ist kurz (≈ 0,07) — was dabei hineinragt, liegt knapp unter der Haut und geht zur richtigen
          // Seite hinaus (Runde 70: vorher sprang jeder Punkt einzeln zu seinem Ziel und kam oft drüben heraus).
          const vor = P[i * NR + j - 1];
          if (j === JL + 1) p.copy(Z);
          else p.copy(vor).add(Z).sub(Zvor);
          Zvor.copy(Z);
          // im Liegen auf dem Boden statt hindurch; nicht in Kopf, Glieder und Körper, der Körper zuletzt
          phys.aufBoden(p);
          phys.ausKopf(p, 0.05);
          phys.ausGliedern(p, vor);
          phys.ausKoerper(p, koerperLuft, vor);
        }
      }
    }
    // quer: benachbarte Strähnen, die zu beiden Seiten eines Grats gefallen sind (ausKoerperQuer)
    for (let j = JL + 1; j < NR; j += 1) {
      for (let i = 0; i < NC - 1; i += 1) phys.ausKoerperQuer(P[i * NR + j], P[(i + 1) * NR + j], koerperLuft);
    }
    // zwei Lagen: außen und innen um die Mitte, die Dicke nimmt zu den Spitzen ab
    kMin.set(Infinity, Infinity, Infinity);
    kMax.set(-Infinity, -Infinity, -Infinity);
    for (let i = 0; i < NC; i += 1) {
      for (let j = 0; j < NR; j += 1) {
        const s = j / (NR - 1);
        const p = P[i * NR + j];
        kMin.min(p);
        kMax.max(p);
        n.copy(p).sub(kopfMitte);
        const quer = weich(SL, SL + 0.2, s);
        if (quer > 0) {
          h.copy(n).addScaledVector(g, -n.dot(g));
          n.lerp(h, quer);
        }
        n.normalize();
        // (oben läuft die Dicke auf null aus — die Kante liegt flach auf der Kappe)
        const dick = 0.03 * (1 - 0.65 * s) * weich(0, 0.18, s);
        const a = at(0, i, j) * 3;
        const b = at(1, i, j) * 3;
        pos[a] = p.x + n.x * dick;
        pos[a + 1] = p.y + n.y * dick;
        pos[a + 2] = p.z + n.z * dick;
        pos[b] = p.x - n.x * dick * 0.8;
        pos[b + 1] = p.y - n.y * dick * 0.8;
        pos[b + 2] = p.z - n.z * dick * 0.8;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
    // Kugel um die Mitte der Strähnen, plus die größte Dicke (0,03)
    geo.boundingSphere.center.addVectors(kMin, kMax).multiplyScalar(0.5);
    geo.boundingSphere.radius = kMin.distanceTo(kMax) / 2 + 0.035;
  });
}

/**
 * Pferdeschwanz: ab dem Haargummi hoch am Hinterkopf, schwingt nach (wie die Mähne).
 * tief: unter Hut oder Mütze sitzt er im Nacken — hoch oben stach er durch Krempe, Mütze und Helm (Runde 70).
 */
function baueZopf({ av, K, R, farbe, std, laeufe, dinge, geos, teil, gruppe, tief = false, brust = false }) {
  const phys = haarPhysik(av, K, R, { brust });
  // Haargummi: hoch am Hinterkopf, 52° unter dem Scheitel (ein hoher Pferdeschwanz steht erst ab, dann fällt er);
  // tief 100°: unter dem Rand jeder Kopfbedeckung
  const thG = (tief ? 100 : 52) * GRAD;
  const ansatzK = new THREE.Vector3(0, Math.cos(thG), -Math.sin(thG)).multiplyScalar(KOPF_R + 0.035);
  const nachAussen = new THREE.Vector3(0, Math.cos(thG), -Math.sin(thG));
  const gummi = gruppe(K, ansatzK.x, ansatzK.y, ansatzK.z);
  gummi.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nachAussen);
  teil(new THREE.TorusGeometry(0.06, 0.022, 6, 16), std("#ff4fa3", { emissive: "#ff4fa3", emissiveIntensity: 0.4 }), gummi).rotation.x = Math.PI / 2;
  if (!phys.innen) return;
  const N = 12;
  const zopf = createSchlauch({ punkte: N, rund: 12, material: std(farbe, { roughness: 0.6, emissive: farbe, emissiveIntensity: 0.12 }), radius: (k) => 0.06 * (1 - 0.6 * k) + 0.05 * Math.sin(Math.min(1, k * 1.25) * Math.PI) });
  zopf.mesh.castShadow = true;
  phys.innen.add(zopf.mesh);
  dinge.push(zopf.mesh);
  geos.add(zopf.mesh.geometry);
  const punkte = Array.from({ length: N }, () => new THREE.Vector3());
  const a = new THREE.Vector3();
  const raus = new THREE.Vector3();
  const Z = new THREE.Vector3();
  const Zvor = new THREE.Vector3();
  laeufe.push((time, dt, ctx) => {
    if (!phys.schritt(dt, ctx)) return;
    const { g, lag, Mk } = phys;
    a.copy(ansatzK).applyMatrix4(Mk);
    raus.copy(nachAussen).transformDirection(Mk);
    for (let i = 0; i < N; i += 1) {
      const k = i / (N - 1);
      const p = punkte[i];
      // erst ein Stück nach hinten-oben aus dem Gummi, dann fällt er
      // (erst ein Stück nach hinten weg — wie ein echter hoher Zopf —, dann fällt er im Bogen)
      Z.copy(a).addScaledVector(raus, (tief ? 0.1 : 0.2) * Math.min(1, k * 2.2)).addScaledVector(g, (tief ? 0.85 : 1.0) * Math.pow(Math.max(0, k - 0.08), 1.15)).addScaledVector(lag, Math.pow(k, 1.2) * 1.2);
      if (i === 0) p.copy(Z);
      else {
        // wie die Mähne: vom Punkt davor ein Schritt weiter, dann Boden, Kopf, Glieder, Körper
        p.copy(punkte[i - 1]).add(Z).sub(Zvor);
        phys.aufBoden(p);
        phys.ausKopf(p, 0.09);
        phys.ausGliedern(p, punkte[i - 1]);
        phys.ausKoerper(p, 0.09, punkte[i - 1]);
      }
      Zvor.copy(Z);
    }
    zopf.setze(punkte);
  });
}

/** Irokese: ein Kamm aus einem Stück von der Stirn bis in den Nacken, mit nach hinten geneigten Zacken. */
function kammGeo() {
  const N = 64;
  const ZACKEN = 7;
  const a0 = -0.82;
  const a1 = 2.1;
  const pos = [];
  const idx = [];
  for (let i = 0; i <= N; i += 1) {
    const t = i / N;
    const al = a0 + (a1 - a0) * t;
    const d = new THREE.Vector3(0, Math.cos(al), -Math.sin(al));
    const tang = new THREE.Vector3(0, -Math.sin(al), -Math.cos(al));
    const zack = 1 - Math.abs(((t * ZACKEN) % 1) * 2 - 1); // 0 in der Kerbe, 1 an der Spitze
    const ende = weich(0, 0.08, t) * weich(1, 0.85, t);
    const hoehe = (0.1 + 0.14 * Math.pow(zack, 1.6)) * (0.35 + 0.65 * ende) * (0.85 + 0.25 * Math.sin(t * Math.PI));
    const breit = 0.06 * (0.6 + 0.4 * ende);
    const basis = d.clone().multiplyScalar(KOPF_R + 0.005);
    const spitze = d.clone().multiplyScalar(KOPF_R + hoehe).addScaledVector(tang, 0.07 * zack * ende);
    pos.push(basis.x - breit, basis.y, basis.z, spitze.x, spitze.y, spitze.z, basis.x + breit, basis.y, basis.z);
  }
  for (let i = 0; i < N; i += 1) {
    const a = i * 3;
    const b = a + 3;
    idx.push(a, b, a + 1, b, b + 1, a + 1); // linke Flanke
    idx.push(a + 1, b + 1, a + 2, b + 1, b + 2, a + 2); // rechte Flanke
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Frisur bauen. Lange Haare (11, die alten 1–5 mit fester Farbe, auch an der Stange), Zopf 6, Dutt 7, Irokese 8, Afro 9,
 * Pony 10. Unter der
 * hochgezogenen Kapuze (oberteil 4) gibt es keine Haare außer dem Pony (der schaut vorn heraus).
 * @param {object} h Helfer aus baueTeile (partyTeile.js): av, teile, K, R, std, teil, gruppe, laeufe, weg, geos, dinge
 * @param {{ stange?: boolean }} mehr
 */
export function baueHaare(h, mehr = {}) {
  const { av, teile, K, std, teil, gruppe, weg } = h;
  const kapuzeAuf = teile.oberteil === 4;
  const ha = teile.haare || 0;
  const lang = mehr.stange || (ha >= 1 && ha <= 5) || ha === LANGE_HAARE;
  if (!lang && !(ha >= 6 && ha <= 10)) return;
  if (kapuzeAuf && ha !== 10) return;
  // Unter einem Hut oder bedeckenden Kopfstück liegt nur die flache Kappe an (Volumen, Dutt, Kamm und Afro hätten ihn
  // durchstoßen)
  const hutDa = !!av.hut && av.hut.visible && av.hut.children.length > 0;
  const flach = (!!teile.kopf && !FREI_KOPF.has(teile.kopf)) || (hutDa && !mehr.stange);
  // (feste Farbe nur noch bei den alten langen Haaren 1–5 und an der Stange ohne Frisur: blond; „Lange Haare“ 11 wie alle
  // anderen Frisuren nach der Haarfarbe — Runde 72)
  const farbe = lang && !teile.haarfarbe && ha !== LANGE_HAARE ? HAAR_FARBEN[(ha || 1) - 1] || HAAR_FARBEN[0] : haarFarbe(teile);
  const tex = new THREE.CanvasTexture(straehnenCanvas());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  weg(tex);
  // (alphaTest: die Strähnen-Enden unten im Bild schneiden den Rand aus — straehnenCanvas)
  const mat = std(farbe, { map: tex, alphaTest: 0.5, roughness: 0.58, side: THREE.DoubleSide, emissive: farbe, emissiveIntensity: 0.12 });
  // ohne Bild für Formen ohne passende Textur-Koordinaten (Kamm, Wulst um den Dutt)
  const voll = std(farbe, { roughness: 0.62, side: THREE.DoubleSide, emissive: farbe, emissiveIntensity: 0.12 });
  const g = gruppe(K);

  if (lang) {
    // Seitenscheitel links (vom Gegenüber rechts); die andere Seite fällt etwas tiefer in die Stirn
    const bis = (phi) => ANSATZ.lang(phi) + 6 * GRAD * Math.exp(-(((winkel(phi) + 0.22) / 0.32) ** 2));
    // (unter dem Bügel der Kopfhörer liegt die Kappe flach an — sonst verschwände der Bügel im Haar)
    const flachLang = flach || teile.kopf === 11;
    const dick = (th, phi, r) => (flachLang ? 0.008 : 0.05 * (1 - 0.35 * (th / 2.2) ** 2)) * weich(0, 0.3, r);
    const delle = (th, phi) => (flach ? 0 : 0.016 * Math.exp(-(((winkel(phi) - 0.34) / 0.06) ** 2)) * weich(0.15, 0.45, th) * weich(1.0, 0.8, th));
    teil(kappeGeo({ bis, dick, delle }), mat, g);
    // (die Mähne liegt oben bündig auf der Kappe: sie bekommt deren Oberfläche)
    const kappeR = (th, phi) => KOPF_R + LUFT + dick(th, phi, bis(phi) - th) - delle(th, phi);
    // (Kragen von Hoodie und Jacken stehen vom Körper ab: die Haare fallen dann weiter außen darüber)
    baueMaehne({ ...h, mat, R: h.R, kappeR, bis, koerperLuft: teile.oberteil === 3 || teile.jacke ? 0.11 : 0.055, brust: !!teile.brust });
    return;
  }
  if (ha === 6) {
    // Zopf: glatt zurückgekämmt, hoher Pferdeschwanz
    teil(kappeGeo({ bis: ANSATZ.zurueck, dick: (th, phi, r) => 0.016 * weich(0, 0.2, r), wirr: 0.02 }), mat, g);
    baueZopf({ ...h, farbe, tief: flach, brust: !!teile.brust });
    return;
  }
  if (ha === 7) {
    // Dutt: zurückgekämmt, oben am Hinterkopf ein Knoten (unter einem Hut nur die Kappe)
    teil(kappeGeo({ bis: ANSATZ.zurueck, dick: (th, phi, r) => 0.016 * weich(0, 0.2, r), wirr: 0.02 }), mat, g);
    if (!flach) {
      const thD = 30 * GRAD;
      const richt = new THREE.Vector3(0, Math.cos(thD), -Math.sin(thD));
      const knoten = gruppe(g, ...richt.clone().multiplyScalar(KOPF_R + 0.1).toArray());
      knoten.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), richt);
      const kugelGeo = new THREE.SphereGeometry(0.15, 20, 14);
      kugelGeo.scale(1, 0.78, 1);
      teil(kugelGeo, mat, knoten);
      // um den Knoten gewickelt: ein Wulst am Ansatz
      teil(new THREE.TorusGeometry(0.13, 0.04, 8, 22), voll, knoten, 0, -0.06, 0).rotation.x = Math.PI / 2;
    }
    return;
  }
  if (ha === 8) {
    // Irokese: die Seiten rasiert, auf der Mitte ein Kamm aus einem Stück (unter einem Hut nur eine kurze, flache Kappe)
    if (flach) teil(kappeGeo({ bis: ANSATZ.zurueck, dick: (th, phi, r) => 0.008 * weich(0, 0.2, r), wirr: 0.02 }), mat, g);
    else teil(kammGeo(), voll, g);
    return;
  }
  if (ha === 9) {
    // Afro: dicke, lockige Kugel — Locken als Verschiebung und als Bild; die Stirn bleibt frei
    const locken = new THREE.CanvasTexture(lockenCanvas());
    locken.colorSpace = THREE.SRGBColorSpace;
    locken.wrapS = locken.wrapT = THREE.RepeatWrapping;
    locken.repeat.set(1, 3);
    weg(locken);
    const afroM = std(farbe, { map: locken, roughness: 0.95, side: THREE.DoubleSide, emissive: farbe, emissiveIntensity: 0.12 });
    // (der Afro schluckt jedes Kopfstück — Ohren, Hörner, Heiligenschein, Kopfhörer lägen in ihm: dann flach)
    const flachAfro = flach || !!teile.kopf;
    const dick = (th, phi, r) => {
      if (flachAfro) return 0.01 * weich(0, 0.2, r);
      const voll = 0.24 + 0.05 * Math.cos(winkel(phi) - Math.PI) * 0.5 + 0.03 * (1 - th / 2.2);
      const lockig = 0.028 * (Math.sin(th * 19) * Math.sin(phi * 17) + 0.6 * Math.sin(th * 33 + phi * 7) * Math.sin(phi * 27 + 1)) / 1.6;
      return (voll + lockig) * weich(0, 0.55, r);
    };
    teil(kappeGeo({ bis: ANSATZ.afro, dick, wirr: 0.02, n: 84, m: 30, uWdh: 10 }), afroM, g);
    return;
  }
  // Pony: Fransen über der Stirn bis knapp über die Augen, der Rest kurz
  const fransen = (phi) => {
    const a = Math.abs(winkel(phi));
    if (a > 0.8) return 0;
    return (1 - Math.abs(((phi * 9.5 + 20) % 1) * 2 - 1)) * 4.5 * GRAD * weich(0.8, 0.5, a);
  };
  // (schräg: auf der einen Seite etwas höher als auf der anderen — kein gerader Rand quer über die Stirn)
  const schraeg = (phi) => (Math.abs(winkel(phi)) < 0.85 ? 3.5 * GRAD * (winkel(phi) / 0.85) * weich(0.85, 0.6, Math.abs(winkel(phi))) : 0);
  const bis = (phi) => ANSATZ.pony(phi) - fransen(phi) + schraeg(phi);
  // Volumen oben, Seiten und Nacken kurz und anliegend (sonst wird es ein Pilzkopf); vorn behalten die Fransen bis an
  // ihre Spitzen etwas Dicke — sie liegen auf der Stirn wie echte Fransen
  const dick = (th, phi, r) => {
    const vorn = weich(0.95, 0.55, Math.abs(winkel(phi)));
    const oben = 1 - weich(0.5, 1.4, th);
    const sonst = (0.012 + 0.05 * oben + 0.02 * vorn) * weich(0, 0.16, r);
    return Math.max(sonst, 0.024 * vorn * weich(0, 0.03, r));
  };
  teil(kappeGeo({ bis, dick, wirr: 0.015, n: 96 }), mat, g);
}
