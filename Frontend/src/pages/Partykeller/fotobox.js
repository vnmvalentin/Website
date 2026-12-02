// fotobox.js — die Fotobox vorn links im Saal: Lage und Ablauf. Rein, ohne three.js.
//
// Wer in der Kabine steht und auslöst (E), bekommt vier Bilder im Abstand von knapp zwei Sekunden; die Kamera steht
// auf einer Säule vor der Kabine. Alle, die mit in der Kabine stehen, sind auf den Bildern — den Streifen bekommt,
// wer ausgelöst hat (jeder kann selbst auslösen). Der Server weiß davon nichts: Es ist ein Bild des eigenen Browsers.

/** Lage: x = Mitte, breit × (z0…z1) = Kabine (hinten an der Eingangswand), steh = Platz davor, kamera/blick = Aufnahme. */
export const FOTOBOX = {
  x: -13.2,
  breit: 4.0,
  z0: 11.4,
  z1: 13.85,
  hoch: 2.9,
  steh: { x: -13.2, z: 12.7 },
  kamera: { x: -13.2, y: 1.85, z: 9.75 },
  blick: { y: 1.62, z: 12.8 },
};
/**
 * Umkleide neben der Fotobox, zum Eingang hin: Kabine mit Spiegel. Wer hineingeht (E), sieht sich von vorn und wählt
 * am Rand Leuchtstäbe und Party-Sachen (ui/PartyUmkleide.jsx). x = Mitte, breit × (z0…z1), steh = Platz vor dem Spiegel.
 * (Bis 26.11.2026 stand sie in der Ecke auf der anderen Seite der Fotobox; jetzt steht sie dort, wo die Garderobe war.)
 */
export const UMKLEIDE = { x: -8.6, breit: 3.0, z0: 11.7, z1: 13.85, hoch: 2.9, steh: { x: -8.6, z: 12.5 } };
/** Steht (x, z) in der Umkleide? */
export const inUmkleide = (x, z) => Math.abs(x - UMKLEIDE.x) < UMKLEIDE.breit / 2 - 0.15 && z > UMKLEIDE.z0 && z < UMKLEIDE.z1;

/** Ablauf in Sekunden: Vorlauf bis zum ersten Bild, Abstand der Bilder, Zahl der Bilder, Nachlauf nach dem letzten. */
export const FOTO = { vorlauf: 3, abstand: 1.8, bilder: 4, nach: 0.7, blitz: 0.16 };
export const FOTO_S = FOTO.vorlauf + (FOTO.bilder - 1) * FOTO.abstand + FOTO.nach;

/** Steht (x, z) in der Kabine? */
export const inFotobox = (x, z) => Math.abs(x - FOTOBOX.x) < FOTOBOX.breit / 2 - 0.15 && z > FOTOBOX.z0 && z < FOTOBOX.z1;

/**
 * Stand des Ablaufs `sek` Sekunden nach dem Auslösen (null = vorbei oder noch nicht).
 * → { nr: so viele Bilder sind gemacht, zaehler: Sekunden bis zum nächsten Bild (null nach dem letzten),
 *     blitz: gerade wurde ausgelöst }
 */
export function fotoStand(sek) {
  if (!Number.isFinite(sek) || sek < 0 || sek >= FOTO_S) return null;
  const nr = sek < FOTO.vorlauf ? 0 : Math.min(FOTO.bilder, Math.floor((sek - FOTO.vorlauf) / FOTO.abstand) + 1);
  const naechstes = FOTO.vorlauf + nr * FOTO.abstand;
  const letztes = FOTO.vorlauf + (nr - 1) * FOTO.abstand;
  return { nr, zaehler: nr < FOTO.bilder ? naechstes - sek : null, blitz: nr > 0 && sek - letztes < FOTO.blitz };
}

/** Adresse des Partykellers: steht unter „PARTYKELLER“ auf jedem Streifen (Nutzer 25.11.2026). */
export const FOTO_ADRESSE = "vnmvalentin.de/partykeller";
/** Maße des Streifens in Bildpunkten: vier Bilder untereinander, darunter Name, Adresse und Datum. */
export const STREIFEN = { b: 520, rand: 20, bildB: 480, bildH: 360, luecke: 14, fuss: 78 };
export const STREIFEN_H = STREIFEN.rand + FOTO.bilder * (STREIFEN.bildH + STREIFEN.luecke) + STREIFEN.fuss;
/** Wo Bild Nr. i (ab 0) im Streifen liegt. */
export const bildPlatz = (i) => ({ x: STREIFEN.rand, y: STREIFEN.rand + i * (STREIFEN.bildH + STREIFEN.luecke) });

/**
 * Ausschnitt aus einem Bild der Größe (b, h), der das Seitenverhältnis der Streifenbilder hat und in der Mitte
 * liegt. → { x, y, b, h }
 */
export function ausschnitt(b, h) {
  const soll = STREIFEN.bildB / STREIFEN.bildH;
  if (b / h > soll) {
    const nb = h * soll;
    return { x: (b - nb) / 2, y: 0, b: nb, h };
  }
  const nh = b / soll;
  return { x: 0, y: (h - nh) / 2, b, h: nh };
}
