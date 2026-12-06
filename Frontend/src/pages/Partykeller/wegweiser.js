// wegweiser.js — Wege durch den Partykeller (Runde 85, Nutzer 4.12.2026: Karte im Tablet „dorthin laufen“ und
// „Hingehen“ in der Leute-Liste). Rein, ohne three.js.
//
// Bis Runde 84 lief man per Klick nur geradeaus (scene/saalSzene.js weg: höchstens um das Pult herum) — durch eine Tür
// in einen anderen Raum kam man so nicht, man lief gegen die Wand und blieb stehen. Hier entsteht aus der Prüfung der
// Szene „darf die Mitte einer Figur hier stehen?“ (frei(x, z): Flächen, Wände, Möbel — dieselbe wie beim Laufen) ein
// Raster je Ebene; darauf sucht A* mit acht Nachbarn den kürzesten Weg, danach werden die Treppenstufen des Rasters
// zu geraden Strecken zusammengezogen (nur, wo die Strecke ganz über freie Zellen führt).
//
// Ein Raster für das ganze Erdgeschoss (Saal, Straße, Hof, Spaßraum, Anbau, Festwiese: etwa 111 × 85 m) hat bei
// ZELLE 0,35 m rund 77 000 Zellen — die Szene baut es erst, wenn jemand den Weg sucht, und behält es.

/** Kantenlänge einer Zelle in Metern: klein genug für die engsten Durchgänge (Notausgang 0,5 m, WC-Tür 0,85 m). */
export const ZELLE = 0.35;

/**
 * Raster bauen. frei(x, z) → true, wenn die Mitte einer Figur dort stehen darf; rahmen: { x0, x1, z0, z1 }.
 * → { x0, z0, zelle, nx, nz, feld } (feld: 1 = frei, je Zelle; Zeile für Zeile)
 */
export function baueRaster(frei, rahmen, zelle = ZELLE) {
  const nx = Math.max(1, Math.ceil((rahmen.x1 - rahmen.x0) / zelle));
  const nz = Math.max(1, Math.ceil((rahmen.z1 - rahmen.z0) / zelle));
  const feld = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j += 1) {
    const z = rahmen.z0 + (j + 0.5) * zelle;
    for (let i = 0; i < nx; i += 1) if (frei(rahmen.x0 + (i + 0.5) * zelle, z)) feld[j * nx + i] = 1;
  }
  return { x0: rahmen.x0, z0: rahmen.z0, zelle, nx, nz, feld };
}

const mitteVon = (r, i, j) => ({ x: r.x0 + (i + 0.5) * r.zelle, z: r.z0 + (j + 0.5) * r.zelle });
const zelleBei = (r, x, z) => [Math.floor((x - r.x0) / r.zelle), Math.floor((z - r.z0) / r.zelle)];
const istFrei = (r, i, j) => i >= 0 && j >= 0 && i < r.nx && j < r.nz && r.feld[j * r.nx + i] === 1;

/** Ist die Stelle im Raster frei? */
export const freiBei = (r, x, z) => istFrei(r, ...zelleBei(r, x, z));

/**
 * Die freie Zelle, die der Stelle am nächsten liegt (in Ringen um sie herum, höchstens `ringe` weit). → [i, j] oder null
 */
export function naechsteFreie(r, x, z, ringe = 40) {
  const [i0, j0] = zelleBei(r, x, z);
  if (istFrei(r, i0, j0)) return [i0, j0];
  for (let d = 1; d <= ringe; d += 1) {
    let best = null;
    let bestD = Infinity;
    for (let dj = -d; dj <= d; dj += 1) {
      const rand = Math.abs(dj) === d;
      for (let di = -d; di <= d; di += rand ? 1 : 2 * d) {
        if (!istFrei(r, i0 + di, j0 + dj)) continue;
        const m = mitteVon(r, i0 + di, j0 + dj);
        const dd = Math.hypot(m.x - x, m.z - z);
        if (dd < bestD) {
          bestD = dd;
          best = [i0 + di, j0 + dj];
        }
      }
    }
    if (best) return best;
  }
  return null;
}

/** Führt die Strecke a → b nur über freie Zellen? (in Schritten von einer halben Zelle) */
export function sichtFrei(r, a, b) {
  const l = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(1, Math.ceil(l / (r.zelle * 0.5)));
  for (let k = 0; k <= n; k += 1) {
    const t = k / n;
    if (!freiBei(r, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false;
  }
  return true;
}

// (kleiner Binärhaufen für A*: Zellen nach geschätzter Gesamtlänge)
function haufen() {
  const idx = [];
  const wert = [];
  return {
    get leer() {
      return idx.length === 0;
    },
    rein(i, w) {
      idx.push(i);
      wert.push(w);
      let k = idx.length - 1;
      while (k > 0) {
        const o = (k - 1) >> 1;
        if (wert[o] <= wert[k]) break;
        [idx[o], idx[k]] = [idx[k], idx[o]];
        [wert[o], wert[k]] = [wert[k], wert[o]];
        k = o;
      }
    },
    raus() {
      const oben = idx[0];
      const li = idx.pop();
      const lw = wert.pop();
      if (idx.length) {
        idx[0] = li;
        wert[0] = lw;
        let k = 0;
        for (;;) {
          const a = 2 * k + 1;
          const b = a + 1;
          let m = k;
          if (a < idx.length && wert[a] < wert[m]) m = a;
          if (b < idx.length && wert[b] < wert[m]) m = b;
          if (m === k) break;
          [idx[m], idx[k]] = [idx[k], idx[m]];
          [wert[m], wert[k]] = [wert[k], wert[m]];
          k = m;
        }
      }
      return oben;
    },
  };
}

const NACHBARN = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];

/**
 * Weg von `von` nach `nach` ({ x, z }). Liegt das Ziel in keiner freien Zelle (mitten in einem Möbel), führt der Weg
 * zur nächsten freien. → Punkte [{ x, z }] ohne den Anfang, der letzte ist das Ziel; [] = man steht schon da;
 * null = kein Weg (Ziel abgeschlossen, z. B. Spaßraum ohne Pass, oder Anfang außerhalb des Rasters).
 */
export function sucheWeg(r, von, nach) {
  const a = naechsteFreie(r, von.x, von.z, 6);
  const b = naechsteFreie(r, nach.x, nach.z, 40);
  if (!a || !b) return null;
  const start = a[1] * r.nx + a[0];
  const ende = b[1] * r.nx + b[0];
  const zielPunkt = freiBei(r, nach.x, nach.z) ? { x: nach.x, z: nach.z } : mitteVon(r, b[0], b[1]);
  if (start === ende) return Math.hypot(zielPunkt.x - von.x, zielPunkt.z - von.z) < 0.15 ? [] : [zielPunkt];
  const n = r.nx * r.nz;
  const g = new Float32Array(n).fill(Infinity);
  const her = new Int32Array(n).fill(-1);
  const fertig = new Uint8Array(n);
  const schaetze = (k) => {
    const dx = Math.abs((k % r.nx) - b[0]);
    const dz = Math.abs(Math.floor(k / r.nx) - b[1]);
    return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz);
  };
  const offen = haufen();
  g[start] = 0;
  offen.rein(start, schaetze(start));
  let gefunden = false;
  while (!offen.leer) {
    const k = offen.raus();
    if (fertig[k]) continue;
    if (k === ende) {
      gefunden = true;
      break;
    }
    fertig[k] = 1;
    const i = k % r.nx;
    const j = Math.floor(k / r.nx);
    for (const [di, dj, kosten] of NACHBARN) {
      const ni = i + di;
      const nj = j + dj;
      if (!istFrei(r, ni, nj)) continue;
      // schräg nur, wenn beide geraden Nachbarn frei sind (sonst schnitte der Weg eine Ecke)
      if (di && dj && (!istFrei(r, i + di, j) || !istFrei(r, i, j + dj))) continue;
      const nk = nj * r.nx + ni;
      if (fertig[nk]) continue;
      const neu = g[k] + kosten;
      if (neu >= g[nk]) continue;
      g[nk] = neu;
      her[nk] = k;
      offen.rein(nk, neu + schaetze(nk));
    }
  }
  if (!gefunden) return null;
  const zellen = [];
  for (let k = ende; k !== -1; k = her[k]) zellen.push(k);
  zellen.reverse();
  const roh = zellen.map((k) => mitteVon(r, k % r.nx, Math.floor(k / r.nx)));
  roh[roh.length - 1] = zielPunkt;
  // glätten: von jedem Punkt aus so weit geradeaus wie möglich
  const punkte = [];
  let hier = { x: von.x, z: von.z };
  let k = 0;
  // (steht man selbst knapp außerhalb des Rasters — am Rand einer Wand —, zählt die erste freie Zelle als Anfang)
  if (!freiBei(r, hier.x, hier.z)) {
    hier = roh[0];
    punkte.push(roh[0]);
  }
  while (k < roh.length - 1) {
    let weit = k + 1;
    for (let m = roh.length - 1; m > k + 1; m -= 1) {
      if (sichtFrei(r, hier, roh[m])) {
        weit = m;
        break;
      }
    }
    punkte.push(roh[weit]);
    hier = roh[weit];
    k = weit;
  }
  return punkte;
}

/** Länge eines Wegs ab `von`. */
export function wegLaenge(von, punkte) {
  let l = 0;
  let a = von;
  for (const p of punkte) {
    l += Math.hypot(p.x - a.x, p.z - a.z);
    a = p;
  }
  return l;
}

/**
 * Den Weg vor dem Ziel enden lassen (zu einer Person: nicht in sie hineinlaufen). → neue Punkte; ist der ganze Weg
 * kürzer als `abstand`, ein leerer.
 */
export function kuerze(von, punkte, abstand) {
  if (!punkte.length || abstand <= 0) return punkte.slice();
  const gesamt = wegLaenge(von, punkte);
  if (gesamt <= abstand) return [];
  let rest = gesamt - abstand;
  const neu = [];
  let a = von;
  for (const p of punkte) {
    const l = Math.hypot(p.x - a.x, p.z - a.z);
    if (l >= rest) {
      const t = l > 0 ? rest / l : 0;
      neu.push({ x: a.x + (p.x - a.x) * t, z: a.z + (p.z - a.z) * t });
      return neu;
    }
    rest -= l;
    neu.push(p);
    a = p;
  }
  return neu;
}
