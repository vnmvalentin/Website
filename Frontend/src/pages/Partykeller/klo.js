// klo.js — das Klo hinter der rechten Wand des Saals (seit 25.11.2026 außen angebaut; vorher ein Raum in der Ecke): Lage, Kritzelwand, Stifte. Der Server entscheidet
// (Backend/partykeller/keller.js KLO, KRITZEL_… — Werte gleich halten). Rein, ohne three.js.
//
// Im Klo: zwei Kabinen (wer sich dort übergibt, trifft die Schüssel — keine Pfütze im Saal), ein Waschbecken (die
// Bemalung aus dem Schlaf geht ab) und eine Wand, die jeder bekritzeln kann. Das Gekritzel bleibt, solange der Saal
// offen ist.

/** Raum: x0…x1 × z0…z1; tuer: Öffnung in der Wand zum Saal (bei x0). */
// (seit 26.11.2026 gut doppelt so groß — vorher 3,55 × 6,25 m mit zwei Kabinen und einem Becken)
export const KLO = { x0: 20.03, x1: 26.4, z0: 5.6, z1: 13.85, hoch: 3.0, tuer: { z0: 7.75, z1: 9.4 } };
/** Die Schüsseln der drei Kabinen an der Rückwand, die Waschbecken an der rechten Wand, die Pissoirs neben der Tür. */
export const KABINEN_ZAHL = 3;
const KABINE_BREIT = (KLO.x1 - KLO.x0) / KABINEN_ZAHL;
export const SCHUESSELN = Array.from({ length: KABINEN_ZAHL }, (_, i) => ({ x: Math.round((KLO.x0 + KABINE_BREIT * (i + 0.5)) * 100) / 100, z: 13.25 }));
export const BECKEN = [{ x: 26.0, z: 7.2 }, { x: 26.0, z: 8.7 }, { x: 26.0, z: 10.2 }];
export const PISSOIRS = [{ x: 20.3, z: 10.3 }, { x: 20.3, z: 11.2 }];
/** Kritzelwand an der Innenseite der vorderen Wand: Breite × Höhe in Metern, Mitte in y, Größe des Bilds in Punkten. */
// (Breite und Höhe im selben Verhältnis wie das Bild: Striche liegen als Anteile 0…1 beim Server)
export const WAND = { b: 4.2, h: 2.49, y: 1.5, pxB: 640, pxH: 380 };
/** Stifte (Nummer = Stelle in der Liste; Zahl wie KRITZEL_FARBEN im Backend). */
// (seit 26.11.2026 zehn statt sechs; neue Farben hinten anhängen — die Nummer steht in jedem Strich)
export const STIFTE = ["#16131a", "#e02a52", "#2f6bff", "#2fb36a", "#f2a91b", "#b44dff", "#ffffff", "#ff7ab8", "#19c3d3", "#8a5a2b"];
export const STIFT_NAMEN = ["Schwarz", "Rot", "Blau", "Grün", "Gelb", "Lila", "Weiß", "Rosa", "Türkis", "Braun"];
/** Strichstärken (Nummer = Stelle in der Liste, wie KRITZEL_DICKEN im Backend): so viel breiter als der feine Strich. */
export const DICKEN = [1, 2.4, 5, 10];
export const DICKEN_NAMEN = ["Fein", "Mittel", "Dick", "Sehr dick"];
/** Breite eines Strichs in Bildpunkten auf einem Bild der Breite b. */
export function strichBreite(strich, b) {
  const mal = DICKEN[strich?.d] || 1;
  return strich?.f === STIFTE.length ? Math.max(12, b / 26) * Math.min(mal, 3.2) : Math.max(2, b / 160) * mal;
}
export const KRITZEL_PUNKTE = 80;
/** „Stift“ mit dieser Nummer wischt weg, was darunter steht (wie RADIERER im Backend). */
export const RADIERER = STIFTE.length;

export const imKlo = (x, z) => x > KLO.x0 && x < KLO.x1 && z > KLO.z0 && z < KLO.z1;

/**
 * Einen Strich auf höchstens KRITZEL_PUNKTE Punkte bringen (gleichmäßig ausgedünnt, Anfang und Ende bleiben) und
 * auf drei Stellen runden — so, wie ihn der Server annimmt.
 */
export function kuerze(punkte) {
  const n = punkte.length;
  const aus = [];
  const soll = Math.min(n, KRITZEL_PUNKTE);
  for (let i = 0; i < soll; i += 1) {
    const p = punkte[soll === 1 ? 0 : Math.round((i * (n - 1)) / (soll - 1))];
    aus.push([Math.round(Math.max(0, Math.min(1, p[0])) * 1000) / 1000, Math.round(Math.max(0, Math.min(1, p[1])) * 1000) / 1000]);
  }
  return aus;
}

/** Den Untergrund der Wand malen: helle Kacheln. */
export function maleWand(c, b, h) {
  c.fillStyle = "#d6d9df";
  c.fillRect(0, 0, b, h);
  c.strokeStyle = "rgba(120, 126, 140, 0.35)";
  c.lineWidth = 1;
  const kachel = b / 16;
  for (let x = 0; x <= b; x += kachel) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, h);
    c.stroke();
  }
  for (let y = 0; y <= h; y += kachel) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(b, y);
    c.stroke();
  }
}

/** Einen Strich ({ p: [[x, y], …] (0…1), f: Stift, d?: Strichstärke }) auf ein Bild der Größe b × h malen. */
export function maleStrich(c, strich, b, h) {
  const p = strich?.p;
  if (!Array.isArray(p) || !p.length) return;
  const radiert = strich.f === RADIERER;
  // der Radierer nimmt weg, was auf der Ebene der Striche steht (maleAlle) — breit wie ein Schwamm
  c.globalCompositeOperation = radiert ? "destination-out" : "source-over";
  c.strokeStyle = radiert ? "#000000" : STIFTE[strich.f] || STIFTE[0];
  c.fillStyle = c.strokeStyle;
  c.lineWidth = strichBreite(strich, b);
  c.lineCap = "round";
  c.lineJoin = "round";
  if (p.length === 1) {
    c.beginPath();
    c.arc(p[0][0] * b, p[0][1] * h, c.lineWidth * 0.7, 0, Math.PI * 2);
    c.fill();
    return;
  }
  c.beginPath();
  c.moveTo(p[0][0] * b, p[0][1] * h);
  for (let i = 1; i < p.length; i += 1) c.lineTo(p[i][0] * b, p[i][1] * h);
  c.stroke();
}

/**
 * Die ganze Wand malen: Kacheln, darüber alle Striche. Die Striche liegen auf einer eigenen Ebene (`ebene`: ein
 * zweites Canvas derselben Größe), damit der Radierer nur sie wegnimmt und die Kacheln stehen bleiben.
 */
export function maleAlle(c, ebene, striche, b, h) {
  const e = ebene.getContext("2d");
  e.globalCompositeOperation = "source-over";
  e.clearRect(0, 0, b, h);
  for (const s of Array.isArray(striche) ? striche : []) maleStrich(e, s, b, h);
  e.globalCompositeOperation = "source-over";
  maleWand(c, b, h);
  c.drawImage(ebene, 0, 0);
}
