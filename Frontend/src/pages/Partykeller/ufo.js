// ufo.js — Event „Ufo“ (seit 27.11.2026, Vorschlag 7, vom Nutzer gewählt: „Ufo bei Dach auf, das einen Gast hochbeamt
// und ihn später auf der Straße absetzt“). Rein, ohne three.js; gezeichnet in scene/ufo3d.js, ausgelöst am Server
// (keller.js event „ufo“, nur solange die Tanzfläche über dem Dach schwebt; der Server wählt den Gast — UFO_MS gleich
// halten).
//
// Ablauf (Sekunden seit dem Start, für alle gleich): Das Ufo fliegt heran und bleibt über dem Gast stehen, ein
// Lichtstrahl hebt ihn hinauf, das Ufo fliegt mit ihm eine Runde über der Stadt (er sieht sie von oben), kommt über der
// Straße vor dem Eingang zurück und setzt ihn dort mit dem Strahl ab. Dann verschwindet es nach oben.

/** Zeiten in s; ueber: so hoch steht das Ufo über dem Gast; runde: Halbmesser und Höhe der Runde über der Stadt. */
export const UFO = { an: 4, strahl: 4, oben: 7.5, weg: 10.5, zurueck: 21, ab: 24, absetzen: 27, ende: 31, ueber: 10, runde: { r: 110, y: 45 } };

const weich = (x) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

/** Wo der Gast auf der Straße abgesetzt wird (aus der Startzeit: für alle gleich). */
export function ufoZiel(ab) {
  const w = Math.sin(ab * 0.000731) * 43758.5453;
  const z = w - Math.floor(w);
  return { x: -10 + 20 * z, z: 17.6 };
}

/**
 * Lage des Ufos (Welt). gast = { x, y, z } wo der Gast beim Start stand (y: Höhe der fliegenden Fläche); ziel = Stelle
 * auf der Straße. → { x, y, z, strahl (0…1), sichtbar, dreh }
 */
export function ufoLage(sek, gast, ziel) {
  const U = UFO;
  if (sek < 0 || sek > U.ende) return { x: 0, y: 0, z: 0, strahl: 0, sichtbar: false, dreh: 0 };
  const ueber = { x: gast.x, y: gast.y + U.ueber, z: gast.z };
  const dreh = sek * 2.2;
  const rundeBei = (s) => {
    const w = ((s - U.weg) / (U.zurueck - U.weg)) * Math.PI * 1.6 - 0.6;
    return { x: Math.sin(w) * U.runde.r, y: U.runde.y, z: Math.cos(w) * U.runde.r };
  };
  if (sek < U.an) {
    // heran: von weit draußen (hinter der Bühne) in einem Bogen über den Gast
    const u = weich(sek / U.an);
    return { x: mix(-160, ueber.x, u), y: mix(70, ueber.y, u) + 6 * Math.sin(u * Math.PI), z: mix(-220, ueber.z, u), strahl: 0, sichtbar: true, dreh };
  }
  if (sek < U.oben) {
    const s = weich((sek - U.strahl) / 0.5) * (1 - weich((sek - U.oben + 0.4) / 0.4));
    return { ...ueber, y: ueber.y + 0.3 * Math.sin(sek * 3), strahl: s, sichtbar: true, dreh };
  }
  if (sek < U.weg) {
    const u = weich((sek - U.oben) / (U.weg - U.oben));
    const r = rundeBei(U.weg);
    return { x: mix(ueber.x, r.x, u), y: mix(ueber.y, r.y, u), z: mix(ueber.z, r.z, u), strahl: 0, sichtbar: true, dreh };
  }
  const ueberZiel = { x: ziel.x, y: 12, z: ziel.z };
  if (sek < U.zurueck) return { ...rundeBei(sek), strahl: 0, sichtbar: true, dreh };
  if (sek < U.ab) {
    const u = weich((sek - U.zurueck) / (U.ab - U.zurueck));
    const r = rundeBei(U.zurueck);
    return { x: mix(r.x, ueberZiel.x, u), y: mix(r.y, ueberZiel.y, u), z: mix(r.z, ueberZiel.z, u), strahl: 0, sichtbar: true, dreh };
  }
  if (sek < U.absetzen) {
    const s = weich((sek - U.ab) / 0.5) * (1 - weich((sek - U.absetzen + 0.4) / 0.4));
    return { ...ueberZiel, y: ueberZiel.y + 0.3 * Math.sin(sek * 3), strahl: s, sichtbar: true, dreh };
  }
  // davon: steil nach oben
  const u = (sek - U.absetzen) / (U.ende - U.absetzen);
  return { x: ueberZiel.x, y: ueberZiel.y + 140 * u * u, z: ueberZiel.z, strahl: 0, sichtbar: u < 0.98, dreh: dreh * (1 + u) };
}

/**
 * Was mit dem Gast ist. → { art: "da" | "steigt" | "weg" | "sinkt" | "fertig", h (Höhe über seinem Boden beim Steigen
 * bzw. über der Straße beim Sinken) }. Beim Steigen steht er an seiner Stelle auf der Fläche, beim Sinken über ziel.
 */
export function gastLage(sek) {
  const U = UFO;
  if (sek < U.strahl) return { art: "da", h: 0 };
  if (sek < U.oben) return { art: "steigt", h: (U.ueber - 0.8) * weich((sek - U.strahl - 0.3) / (U.oben - U.strahl - 0.5)) };
  if (sek < U.ab) return { art: "weg", h: 0 };
  if (sek < U.absetzen) return { art: "sinkt", h: (12 - 0.8) * (1 - weich((sek - U.ab - 0.2) / (U.absetzen - U.ab - 0.5))) };
  return { art: "fertig", h: 0 };
}
