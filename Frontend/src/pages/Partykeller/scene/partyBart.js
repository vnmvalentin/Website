// scene/partyBart.js — die Bärte im Partykeller (seit Runde 62, 2.12.2026). Nutzer: „Bart Visuals verbessern (Vollbart
// sieht komisch aus) → wie bei Kopfhaaren“.
//
// Vorher: Der Vollbart war ein Streifen Kugelschale von Ohr zu Ohr — gerade Oberkante quer durchs Gesicht, gerade
// Schnitte an den Seiten, der Mund lag darunter; das sah aus wie ein Mundschutz. Schnauzer: zwei Schläuche mit Kugeln an
// den Enden; Ziegenbart: ein Kegel. Alles einfarbig und glatt.
// Jetzt gebaut wie die Haare (scene/partyHaare.js): je Bart EINE geformte Fläche über dem Gesicht mit Dicke, die zum
// Rand hin dünn ausläuft, und Strähnen als Bild — der untere Rand endet in einzelnen Strähnen statt in einer Kante.
//   • Vollbart: Koteletten vor den Ohren (reichen unter die Frisur), Wangenlinie schräg hinunter zum Schnurrbart, der
//     Mund bleibt frei (Loch in der Fläche), am Kinn am dicksten und vorn etwas länger.
//   • Schnauzer: zwei Bögen aus einem Stück mit Kerbe unter der Nase, die Enden laufen spitz nach unten aus.
//   • Ziegenbart: Fleck am Kinn, der zu einer Spitze nach vorn-unten ausläuft (rundum geschlossen).
//
// Maße des Kopfs wie in partyHaare.js: Kugel mit Radius 0,43 um den Nullpunkt der Gruppe K, Gesicht nach +z. Winkel:
// phi um die Hochachse (0 = vorn, +π/2 = Seite +x), theta vom Scheitel (0) nach unten. Die Augen reichen bis 97° hinunter
// (große Augen bis 100°), der Mund der Gesichter liegt zwischen 109° und 128° und bis 0,3 neben der Mitte.
import * as THREE from "three";

const KOPF_R = 0.43;
const LUFT = 0.009; // so weit liegt der Rand über der Haut (über der Gesichtsbemalung bei 0,006 — nie zwei Flächen aufeinander)
const GRAD = Math.PI / 180;

const klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const weich = (a, b, v) => {
  const t = klemm((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const glocke = (v, mitte, breit) => Math.exp(-(((v - mitte) / breit) ** 2));

/** Randlinie über den Abstand von vorn: [[Winkel neben der Mitte, Grad unter dem Scheitel], …], weich verbunden. */
function linie(punkte) {
  return (a) => {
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
/** Punkt auf der Kugel um den Kopf */
const aufKugel = (out, r, th, phi) => out.set(r * Math.sin(th) * Math.sin(phi), r * Math.cos(th), r * Math.sin(th) * Math.cos(phi));

/**
 * Barthaare (Graustufen, mal die Haarfarbe): kurze, leicht gewellte Strähnen von oben nach unten. Oben im Bild enden
 * sie knapp, unten weit auseinander — das Material schneidet dort mit alphaTest aus (wie bei den Haaren).
 * Ein Bild für alle Figuren; es wird nie freigegeben (128 × 128).
 */
let bartBild = null;
function bartTextur() {
  if (bartBild) return bartBild;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = "#cfcfcf";
  x.fillRect(0, 0, 128, 128);
  let s = 23;
  const z = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
  for (let i = 0; i < 230; i += 1) {
    const u = z() * 128;
    const v0 = z() * 128;
    const hell = 135 + Math.floor(z() * 120);
    x.strokeStyle = `rgb(${hell},${hell},${hell})`;
    x.lineWidth = 0.8 + z() * 1.5;
    x.beginPath();
    const w = z() * 6;
    const lang = 22 + z() * 40;
    for (let v = 0; v <= lang; v += 6) x.lineTo(u + Math.sin(v * 0.11 + w) * 1.8, v0 + v);
    x.stroke();
  }
  for (let u = 0; u < 128; u += 2) {
    x.clearRect(u, 128 - (2 + Math.floor(z() * 15 * (0.45 + 0.55 * Math.abs(Math.sin(u * 0.19))))), 2, 20);
    x.clearRect(u, 0, 2, 1 + Math.floor(z() * 5));
  }
  bartBild = new THREE.CanvasTexture(c);
  bartBild.colorSpace = THREE.SRGBColorSpace;
  bartBild.wrapS = THREE.RepeatWrapping;
  bartBild.anisotropy = 4;
  return bartBild;
}

/**
 * Eine Bartfläche über dem Gesicht: Spalten über phi (−breit … breit), Zeilen von der oberen zur unteren Randlinie.
 * dick(a, th, s): Dicke über der Haut (a = Abstand von vorn, s = 0 oben … 1 unten). mund: Loch für den Mund —
 * { zeile, oben(a), unten(a) (Grad), innen, aussen (ganz offen bis `innen`, zu ab `aussen`) }: Die Zeilen `zeile` und
 * `zeile + 1` werden dort an Ober- und Unterkante des Munds gezogen, die Felder dazwischen fehlen.
 */
function flaecheGeo({ breit, oben, unten, dick, n, m, mund = null, wirr = 0.012, uWdh = 6, randWelle = 0 }) {
  const pos = [];
  const uv = [];
  const idx = [];
  const p = new THREE.Vector3();
  const offen = [];
  for (let i = 0; i <= n; i += 1) {
    const phi = -breit + (i / n) * breit * 2;
    const a = Math.abs(phi);
    const zack = Math.sin(phi * 23) * 0.6 + Math.sin(phi * 41 + 1.3) * 0.4;
    const o = oben(a) + wirr * 0.5 * zack;
    const u = Math.max(o + 0.01, unten(a) + wirr * Math.sin(phi * 31 + 0.7));
    const w = mund ? weich(mund.aussen, mund.innen, a) : 0;
    offen.push(w);
    // Zeilen: gleichmäßig — am Mund rücken die beiden Zeilen um das Loch an dessen Kanten, die übrigen verteilen sich
    const reg = (j) => o + ((u - o) * j) / m;
    const za = mund ? reg(mund.zeile) + (mund.oben(a) * GRAD - reg(mund.zeile)) * w : 0;
    const zb = mund ? reg(mund.zeile + 1) + (mund.unten(a) * GRAD - reg(mund.zeile + 1)) * w : 0;
    for (let j = 0; j <= m; j += 1) {
      let th = reg(j);
      if (mund) th = j <= mund.zeile ? o + ((za - o) * j) / mund.zeile : zb + ((u - zb) * (j - mund.zeile - 1)) / (m - mund.zeile - 1);
      const s = (th - o) / (u - o);
      let d = dick(a, th, s);
      // an den Lippen läuft der Bart dünn aus
      if (mund && (j === mund.zeile || j === mund.zeile + 1)) d += (0.004 - d) * w;
      // (der hintere Rand vor dem Ohr ist keine gerade Linie: die letzten Spalten schwingen leicht)
      aufKugel(p, KOPF_R + LUFT + Math.max(0, d), th, phi + Math.sign(phi) * randWelle * (a / breit) ** 8 * Math.sin(th * 41));
      pos.push(p.x, p.y, p.z);
      uv.push((i / n) * uWdh, 1 - j / m);
    }
  }
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < m; j += 1) {
      if (mund && j === mund.zeile && (offen[i] > 0.02 || offen[i + 1] > 0.02)) continue;
      const k = i * (m + 1) + j;
      const l = k + m + 1;
      idx.push(k, k + 1, l, l, k + 1, l + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Vollbart: Randlinien. Oben: unter der Nase, um die Mundwinkel, die Wange hinauf, Kotelette vor dem Ohr bis unter die
// Frisur. Unten: unterm Kinn, den Kiefer entlang hinauf zum Ohr.
const VOLL_OBEN = linie([[0, 100.5], [0.3, 100.5], [0.52, 104], [0.8, 107.5], [1.0, 105.5], [1.14, 101], [1.26, 88], [1.34, 84], [1.46, 82.5]]);
const VOLL_UNTEN = linie([[0, 157], [0.5, 153], [0.9, 141], [1.2, 127], [1.36, 116], [1.46, 103]]);
function vollbartGeo() {
  const breit = 1.46;
  return flaecheGeo({
    breit,
    oben: VOLL_OBEN,
    unten: VOLL_UNTEN,
    n: 44,
    m: 13,
    uWdh: 9,
    randWelle: 0.03,
    // (das Loch hat die Form eines Lächelns: oben gerade, unten ein Bogen — bei Gesichtern ohne Mund bleibt wenig Haut)
    mund: { zeile: 3, oben: () => 108.8, unten: (a) => 111 + 16.5 * Math.sqrt(Math.max(0, 1 - (a / 0.37) ** 2)), innen: 0.27, aussen: 0.41 },
    dick: (a, th, s) => {
      const grad = th / GRAD;
      const wange = 0.02;
      // am Kinn am dicksten, vorn in der Mitte noch etwas mehr (der Bart steht dort ab)
      const kinn = 0.05 * weich(1.15, 0.35, a) * weich(118, 140, grad) + 0.02 * glocke(a, 0, 0.3) * weich(128, 146, grad);
      // der Schnurrbart: zwei Wülste über den Lippen, in der Mitte eine Kerbe
      const schnurr = 0.032 * glocke(grad, 105, 3.2) * weich(0.5, 0.3, a) * (1 - 0.45 * glocke(a, 0, 0.045));
      const rand = weich(0, 0.14, s) * (0.35 + 0.65 * weich(0, 0.16, 1 - s));
      return (wange + kinn + schnurr) * rand * weich(breit, breit - 0.3, a);
    },
  });
}

// Schnauzer: zwei Bögen, die Enden hängen etwas herunter und laufen spitz aus
const SCHN_OBEN = linie([[0, 101.5], [0.05, 100.2], [0.26, 100.8], [0.42, 105.5], [0.52, 111.5]]);
const SCHN_UNTEN = linie([[0, 106.5], [0.1, 109.3], [0.3, 110.2], [0.44, 112.6], [0.52, 112.6]]);
function schnauzerGeo() {
  const breit = 0.52;
  return flaecheGeo({
    breit,
    oben: SCHN_OBEN,
    unten: SCHN_UNTEN,
    n: 26,
    m: 5,
    uWdh: 4,
    wirr: 0.004,
    dick: (a, th, s) => 0.045 * Math.sin(Math.PI * klemm(0.08 + s * 0.8)) ** 0.7 * (0.55 + 0.45 * glocke(a, 0.17, 0.16)) * (1 - 0.5 * glocke(a, 0, 0.04)) * weich(breit, breit - 0.16, a) + 0.004,
  });
}

/**
 * Ziegenbart: Fleck unter der Unterlippe, der am Kinn zu einer Spitze nach vorn-unten ausläuft. Zwei Lagen (vorn und
 * hinten), an den Rändern verbunden — von unten und von der Seite sieht man nicht hinein.
 */
function ziegenbartGeo() {
  const N = 12;
  const M = 9;
  const BREIT = 0.31;
  const pos = [];
  const uv = [];
  const idx = [];
  const p = new THREE.Vector3();
  const raus = new THREE.Vector3();
  const zug = new THREE.Vector3(0, -1, 0.42).normalize(); // dahin wächst die Spitze
  const at = (lage, i, j) => lage * (N + 1) * (M + 1) + i * (M + 1) + j;
  for (let lage = 0; lage < 2; lage += 1) {
    for (let i = 0; i <= N; i += 1) {
      const q = -1 + (2 * i) / N; // −1 … 1 quer
      for (let j = 0; j <= M; j += 1) {
        const t = j / M;
        // oben breit auf dem Kinn, nach unten schmaler
        const phi = q * BREIT * (1 - 0.86 * t ** 1.3);
        const th = (128.5 + 22 * Math.min(1, t * 1.7)) * GRAD;
        aufKugel(p, KOPF_R + LUFT, th, phi);
        raus.copy(p).normalize();
        // ab der Kinnkante verlässt er den Kopf
        const frei = weich(0.3, 1, t);
        p.addScaledVector(zug, 0.2 * frei * frei);
        const quer = Math.cos((q * Math.PI) / 2) ** 0.6;
        const bauch = Math.sin(Math.PI * klemm(0.04 + t * 0.9)) ** 0.8;
        const d = 0.055 * quer * bauch;
        // vorn die volle Dicke nach außen; hinten liegt die Lage am Kopf an und löst sich erst mit der Spitze
        if (lage === 0) p.addScaledVector(raus, d);
        else p.addScaledVector(raus, -d * 0.7 * frei + 0.002 * (1 - frei));
        pos.push(p.x, p.y, p.z);
        uv.push(0.2 + (i / N) * 1.6, 1 - t * 0.8);
      }
    }
  }
  for (let i = 0; i < N; i += 1) {
    for (let j = 0; j < M; j += 1) {
      const a = at(0, i, j);
      const b = at(0, i + 1, j);
      idx.push(a, a + 1, b, b, a + 1, b + 1);
      const c = at(1, i, j);
      const e = at(1, i + 1, j);
      idx.push(c, e, c + 1, e, e + 1, c + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Form des Barts (1 Schnauzer, 2 Vollbart, 3 Ziegenbart) — ein Stück, Mitte im Nullpunkt des Kopfs. */
export function bartGeo(art) {
  return art === 1 ? schnauzerGeo() : art === 2 ? vollbartGeo() : ziegenbartGeo();
}

/** Was das Material eines Barts braucht (Farbe kommt dazu): Strähnen-Bild, Rand aus einzelnen Strähnen. */
export function bartMaterial() {
  return { map: bartTextur(), alphaTest: 0.5, roughness: 0.82, side: THREE.DoubleSide };
}

/** Fertiger Bart als Mesh für feste Figuren (Dönermann): gehört an den Kopf der Figur. */
export function baueBart(art, farbe, mehr = {}) {
  const m = new THREE.Mesh(bartGeo(art), new THREE.MeshStandardMaterial({ color: farbe, ...bartMaterial(), ...mehr }));
  m.name = "bart";
  return m;
}
