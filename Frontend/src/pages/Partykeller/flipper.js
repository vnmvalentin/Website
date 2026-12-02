// flipper.js — die Flipper im Spaßraum (Runde 39): Spielfeld, Physik und Punkte. Rein, ohne three.js und Netz.
//
// Gespielt wird im eigenen Browser (die Kugel muss sofort auf die Klappen reagieren); der Server weiß nur, wer an
// welchem Gerät steht, reicht Kugel und Klappen an die anderen weiter und führt die Bestenliste (Backend keller.js
// `flipper`). Ein Spiel: drei Kugeln. Mit der Leertaste spannt man den Abzug und schießt die Kugel die Bahn rechts
// hinauf; links und rechts schlagen die Klappen (A/D, ←/→ oder die Maustasten).
//
// Spielfeld in Metern: u quer (rechts +), v längs (von der Klappe weg nach hinten +). Die Fläche ist 0,64 × 1,22 m
// und um 6,5° geneigt (die Kugel rollt mit G zum Spieler). Teile: Wände (Strecken), oben ein Bogen, rechts die
// Abschussbahn, unten zwei Leitbleche zu den Klappen, darüber zwei Schleudern, drei Pilze (Bumper), links drei
// Fallziele, oben drei Rollbahnen. Die Zeichnung liegt in scene/spassSpiele3d.js (gleiche Maße).

/** Stehplätze vor den drei Geräten (Blick nach +x zur Wand) — Backend keller.js FLIPPER.orte gleich halten. */
export const FLIPPER = { orte: [{ x: -22.6, z: -6.4 }, { x: -22.6, z: -4.6 }, { x: -22.6, z: -2.8 }], nah: 1.8, mitteX: -21.4 };
export const KUGEL_R = 0.016;
export const G = 1.3; // m/s² entlang des Felds (6,5° Neigung, etwas lebhafter als echt)
export const KUGELN = 3;
const MITTE = -0.0225; // Mitte der Spielfläche (rechts liegt die Abschussbahn)
const H = 0.2775; // halbe Breite der Spielfläche
/** Klappen: Drehpunkt, Länge, Ruhe- und Schlagwinkel, Tempo (rad/s). Links zeigt die Spitze nach rechts unten. */
export const KLAPPE = { links: { u: MITTE - 0.1, v: 0.13 }, rechts: { u: MITTE + 0.1, v: 0.13 }, lang: 0.075, ruhe: -0.5, oben: 0.5, hoch: 28, runter: 13, dick: 0.011 };
/** Pilze: Mitte und Halbmesser. */
export const BUMPER = [
  { u: MITTE - 0.085, v: 0.8, r: 0.03 },
  { u: MITTE + 0.085, v: 0.8, r: 0.03 },
  { u: MITTE, v: 0.94, r: 0.03 },
];
/** Schleudern über den Leitblechen (Strecke; sie stößt zur Mitte hin). */
export const SCHLEUDER = [
  { u0: MITTE - 0.235, v0: 0.4, u1: MITTE - 0.15, v1: 0.245 },
  { u0: MITTE + 0.235, v0: 0.4, u1: MITTE + 0.15, v1: 0.245 },
];
/**
 * Einweg-Klappe oben an der Abschussbahn: Die Kugel kommt hinaus, aber nicht von der Spielfläche wieder hinein
 * (ohne sie rollte sie öfter zurück auf den Abzug). Eine Strecke, die nur gilt, solange die Kugel nicht in der Bahn ist.
 */
export const EINWEG = [0.255, 0.8, 0.255, 0.95];
/** Fallziele an der linken Wand (je eine kurze Strecke; getroffen fallen sie weg). */
export const ZIELE = [0.52, 0.585, 0.65].map((v) => ({ u: MITTE - H + 0.014, v0: v - 0.022, v1: v + 0.022 }));
/** Rollbahnen oben: Mitten der drei Bahnen, Pfosten dazwischen. */
export const BAHNEN = [MITTE - 0.08, MITTE, MITTE + 0.08];
export const PFOSTEN = [MITTE - 0.12, MITTE - 0.04, MITTE + 0.04, MITTE + 0.12].map((u) => ({ u, v: 1.1, r: 0.008 }));
/** Abschussbahn rechts: Mitte, Startstelle. */
export const ABSCHUSS = { u: 0.28, v: 0.05 };
/** Bogen oben: Mitte und Halbmesser (von der linken Wand bis zur rechten Außenwand). */
export const BOGEN = { u: 0.005, v: 0.915, r: 0.3 };

/** Alle festen Wände als Strecken [u0, v0, u1, v1]. */
/** Ausläufe: so breit ist die Gasse zwischen Außenwand und Leitblech (wer dort hinunterrollt, ist die Kugel los). */
export const AUSLAUF = 0.052;
export const WAENDE = (() => {
  const w = [
    [MITTE - H, -0.05, MITTE - H, BOGEN.v], // links (bis ganz hinunter: daneben läuft der linke Auslauf)
    [0.305, BOGEN.v, 0.305, -0.05], // rechts außen (Abschussbahn)
    [0.255, -0.05, 0.255, 0.8], // Trennwand der Abschussbahn (rechts davon der rechte Auslauf)
    [MITTE - H + AUSLAUF, 0.3, KLAPPE.links.u - 0.012, KLAPPE.links.v + 0.006], // Leitblech links
    [0.255 - AUSLAUF, 0.3, KLAPPE.rechts.u + 0.012, KLAPPE.rechts.v + 0.006], // Leitblech rechts
    [MITTE - H + AUSLAUF, 0.3, MITTE - H + AUSLAUF, 0.37], // oben an den Leitblechen ein kurzes Stück senkrecht
    [0.255 - AUSLAUF, 0.3, 0.255 - AUSLAUF, 0.37],
    [0.255, -0.05, 0.305, -0.05], // Boden der Abschussbahn
  ];
  // Bogen oben: von links (180°) nach rechts (0°)
  const N = 18;
  for (let i = 0; i < N; i += 1) {
    const a0 = Math.PI - (i / N) * Math.PI;
    const a1 = Math.PI - ((i + 1) / N) * Math.PI;
    w.push([BOGEN.u + BOGEN.r * Math.cos(a0), BOGEN.v + BOGEN.r * Math.sin(a0), BOGEN.u + BOGEN.r * Math.cos(a1), BOGEN.v + BOGEN.r * Math.sin(a1)]);
  }
  return w;
})();

/** Spitze einer Klappe bei Winkel w. seite: 0 links, 1 rechts. */
export function klappeSpitze(seite, w) {
  const p = seite ? KLAPPE.rechts : KLAPPE.links;
  return { u: p.u + (seite ? -1 : 1) * KLAPPE.lang * Math.cos(w), v: p.v + KLAPPE.lang * Math.sin(w) };
}

export function neuesSpiel() {
  return {
    kugel: { u: ABSCHUSS.u, v: ABSCHUSS.v, vu: 0, vv: 0 },
    imLauf: true, // in der Abschussbahn, wartet auf den Abzug
    inBahn: true, // noch in der Abschussbahn (bis sie oben herauskommt): so lange ist die Einweg-Klappe offen
    nr: 1,
    punkte: 0,
    mal: 1, // Multiplikator (alle drei Rollbahnen)
    klappe: [{ w: KLAPPE.ruhe, om: 0 }, { w: KLAPPE.ruhe, om: 0 }],
    ziele: [true, true, true],
    zieleZurueck: 0,
    bahnen: [false, false, false],
    blitz: { bumper: [-9, -9, -9], schleuder: [-9, -9] }, // wann zuletzt getroffen (Spielzeit)
    kraft: 0,
    zeit: 0,
    ende: false,
  };
}

function strecke(k, u0, v0, u1, v1, e, kick, was, name) {
  const du = u1 - u0;
  const dv = v1 - v0;
  const l2 = du * du + dv * dv || 1e-9;
  const t = Math.max(0, Math.min(1, ((k.u - u0) * du + (k.v - v0) * dv) / l2));
  const qu = u0 + t * du;
  const qv = v0 + t * dv;
  let nu = k.u - qu;
  let nv = k.v - qv;
  const d = Math.hypot(nu, nv);
  const min = KUGEL_R + 0.003;
  if (d >= min) return false;
  if (d < 1e-9) {
    nu = -dv;
    nv = du;
  }
  const l = Math.hypot(nu, nv) || 1;
  nu /= l;
  nv /= l;
  k.u = qu + nu * min;
  k.v = qv + nv * min;
  const vn = k.vu * nu + k.vv * nv;
  if (vn < 0) {
    k.vu -= (1 + e) * vn * nu;
    k.vv -= (1 + e) * vn * nv;
    if (kick && -vn > 0.25) {
      k.vu += nu * kick;
      k.vv += nv * kick;
      if (was) was.push(name);
      return true;
    }
  }
  return false;
}

function kreis(k, c, r, e, kick) {
  const du = k.u - c.u;
  const dv = k.v - c.v;
  const d = Math.hypot(du, dv);
  const min = r + KUGEL_R;
  if (d >= min || d < 1e-9) return false;
  const nu = du / d;
  const nv = dv / d;
  k.u = c.u + nu * min;
  k.v = c.v + nv * min;
  const vn = k.vu * nu + k.vv * nv;
  if (vn < 0) {
    k.vu -= (1 + e) * vn * nu;
    k.vv -= (1 + e) * vn * nv;
    if (kick) {
      k.vu += nu * kick;
      k.vv += nv * kick;
    }
    return true;
  }
  return false;
}

/** Klappe als bewegte Strecke: am Berührpunkt kommt ihr Tempo (ω × Abstand) dazu. */
function klappeStoss(k, seite, kl) {
  const p = seite ? KLAPPE.rechts : KLAPPE.links;
  const sp = klappeSpitze(seite, kl.w);
  const du = sp.u - p.u;
  const dv = sp.v - p.v;
  const l2 = du * du + dv * dv;
  const t = Math.max(0, Math.min(1, ((k.u - p.u) * du + (k.v - p.v) * dv) / l2));
  const qu = p.u + t * du;
  const qv = p.v + t * dv;
  const dick = KLAPPE.dick * (1.15 - 0.3 * t); // vorn etwas schmaler
  let nu = k.u - qu;
  let nv = k.v - qv;
  const d = Math.hypot(nu, nv);
  const min = KUGEL_R + dick;
  if (d >= min) return false;
  if (d < 1e-9) {
    nu = 0;
    nv = 1;
  } else {
    nu /= d;
    nv /= d;
  }
  k.u = qu + nu * min;
  k.v = qv + nv * min;
  // Tempo der Klappe am Berührpunkt: ω (im Uhrzeigersinn gemessen je Seite) × Abstand zum Drehpunkt
  const om = kl.om * (seite ? -1 : 1);
  const fu = -om * (qv - p.v);
  const fv = om * (qu - p.u);
  const ru = k.vu - fu;
  const rv = k.vv - fv;
  const vn = ru * nu + rv * nv;
  if (vn < 0) {
    k.vu -= 1.4 * vn * nu;
    k.vv -= 1.4 * vn * nv;
    return true;
  }
  return false;
}

/**
 * Einen Zeitschritt rechnen (dt in Sekunden). eingabe: { links, rechts, ziehen } (Tasten gedrückt). → Liste dessen, was
 * geschah: "bumper", "schleuder", "ziel", "ziele" (alle drei), "bahn", "bahnen" (alle drei), "klappe", "abschuss",
 * "verloren", "ende".
 */
export function schritt(s, dt, eingabe = {}) {
  const was = [];
  if (s.ende || !(dt > 0)) return was;
  const TEIL = 1 / 480;
  const n = Math.min(40, Math.ceil(dt / TEIL));
  const h = dt / n;
  for (let i = 0; i < n; i += 1) {
    s.zeit += h;
    // Klappen
    [eingabe.links, eingabe.rechts].forEach((an, seite) => {
      const kl = s.klappe[seite];
      const alt = kl.w;
      if (an) kl.w = Math.min(KLAPPE.oben, kl.w + KLAPPE.hoch * h);
      else kl.w = Math.max(KLAPPE.ruhe, kl.w - KLAPPE.runter * h);
      kl.om = (kl.w - alt) / h;
      if (an && alt === KLAPPE.ruhe && kl.w > alt) was.push("klappe");
    });
    const k = s.kugel;
    // Abzug: solange gezogen wird, wächst die Kraft; beim Loslassen fliegt die Kugel die Bahn hinauf
    if (s.imLauf) {
      if (eingabe.ziehen) s.kraft = Math.min(1, s.kraft + h / 1.1);
      else if (s.kraft > 0) {
        k.vv = 1.3 + 1.7 * s.kraft;
        k.vu = 0;
        s.kraft = 0;
        s.imLauf = false;
        s.inBahn = true;
        was.push("abschuss");
      }
      if (s.imLauf) {
        k.u = ABSCHUSS.u;
        k.v = ABSCHUSS.v - s.kraft * 0.03;
        k.vu = 0;
        k.vv = 0;
        continue;
      }
    }
    k.vv -= G * h;
    k.u += k.vu * h;
    k.v += k.vv * h;
    // Wände, Pfosten, Pilze, Schleudern, Ziele, Klappen
    for (const w of WAENDE) strecke(k, w[0], w[1], w[2], w[3], 0.45, 0, null, null);
    if (s.inBahn && (k.v > 1.0 || k.u < 0.22)) s.inBahn = false;
    if (!s.inBahn) strecke(k, EINWEG[0], EINWEG[1], EINWEG[2], EINWEG[3], 0.45, 0, null, null);
    for (const p of PFOSTEN) kreis(k, p, p.r, 0.5, 0);
    BUMPER.forEach((b, j) => {
      if (kreis(k, b, b.r, 0.7, 0.9)) {
        s.punkte += 100 * s.mal;
        s.blitz.bumper[j] = s.zeit;
        was.push("bumper");
      }
    });
    SCHLEUDER.forEach((sl, j) => {
      if (strecke(k, sl.u0, sl.v0, sl.u1, sl.v1, 0.5, 0.75, was, "schleuder")) {
        s.punkte += 10 * s.mal;
        s.blitz.schleuder[j] = s.zeit;
      }
    });
    ZIELE.forEach((z, j) => {
      if (!s.ziele[j]) return;
      if (strecke(k, z.u, z.v0, z.u, z.v1, 0.4, 0, null, null)) {
        s.ziele[j] = false;
        s.punkte += 250 * s.mal;
        was.push("ziel");
        if (!s.ziele.some(Boolean)) {
          s.punkte += 2000 * s.mal;
          s.zieleZurueck = s.zeit + 1.2;
          was.push("ziele");
        }
      }
    });
    if (s.zieleZurueck && s.zeit > s.zieleZurueck) {
      s.ziele = [true, true, true];
      s.zieleZurueck = 0;
    }
    klappeStoss(k, 0, s.klappe[0]);
    klappeStoss(k, 1, s.klappe[1]);
    // Rollbahnen oben: die Kugel rollt hindurch
    if (k.v > 1.065 && k.v < 1.16) {
      BAHNEN.forEach((u, j) => {
        if (!s.bahnen[j] && Math.abs(k.u - u) < 0.022) {
          s.bahnen[j] = true;
          s.punkte += 50 * s.mal;
          was.push("bahn");
          if (s.bahnen.every(Boolean)) {
            s.punkte += 1000 * s.mal;
            s.mal = Math.min(5, s.mal + 1);
            s.bahnen = [false, false, false];
            was.push("bahnen");
          }
        }
      });
    }
    // nicht schneller als 5 m/s (sonst flöge sie durch die dünnen Wände)
    const v = Math.hypot(k.vu, k.vv);
    if (v > 5) {
      k.vu *= 5 / v;
      k.vv *= 5 / v;
    }
    // zu schwach abgeschossen: zurück in der Bahn liegt sie wieder auf dem Abzug
    if (k.u > 0.255 && k.v < 0.09 && Math.abs(k.vv) < 0.15) {
      s.imLauf = true;
      s.inBahn = true;
      continue;
    }
    // ins Aus (zwischen den Klappen hindurch oder durch einen Auslauf)
    if (k.v < -0.04 && k.u < 0.255) {
      was.push("verloren");
      s.nr += 1;
      s.mal = 1;
      if (s.nr > KUGELN) {
        s.ende = true;
        s.nr = KUGELN;
        was.push("ende");
        return was;
      }
      s.imLauf = true;
      s.inBahn = true;
      s.kraft = 0;
      k.u = ABSCHUSS.u;
      k.v = ABSCHUSS.v;
      k.vu = 0;
      k.vv = 0;
    }
  }
  return was;
}
