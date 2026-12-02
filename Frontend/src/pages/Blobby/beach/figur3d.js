// beach/figur3d.js — die Figuren in Blobby 3D: die Blobs aus Worldflip und vom Spieleabend (Worldflip/scene/avatars.js,
// mit Hut, Gesicht, Muster und allem, was man dort gewählt hat) statt der einfachen Blobby-Körper. Dazu die Bewegung
// der beiden schwebenden Hände beim Schlag:
//   Linksklick (Schlag, sim.js swing 1)    eine Hand holt aus und zieht nach vorn oben durch
//   Rechtsklick (Zuspiel, sim.js swing 2)  beide Hände gehen unten zusammen und heben den Ball nach oben
// Die Regeln dazu rechnet sim.js; hier wird nur gezeigt, was dort passiert (der Schnappschuss trägt den laufenden Schlag).
//
// Maße: Der Blob der Physik ist 89 Einheiten hoch, die Figur 2,21 Avatar-Einheiten (Scheitel) — deshalb Faktor 40.
// Die Figur schaut in Avatar-Koordinaten nach +z, im Feld ist vorn +x: eine Vierteldrehung.
import { createAvatar } from "../../Worldflip/scene/avatars.js";
import { normalizeSkin } from "../../Worldflip/skins.js";

const MASS = 40;
const FUSS = -44.5;            // Unterkante des Blobs, von seiner Mitte aus
const RUHE = [[-0.5, 0.98, 0.5], [0.5, 0.98, 0.5]];
// Aufschlag: beide Arme nach oben vorn gestreckt, die Hände links und rechts oben am Ball (er liegt vor dem Gesicht:
// Mitte 0 / 1,76 / 1,15, Radius 0,95 in Figur-Maßen)
const HALTEN = [[-0.84, 2.0, 1.1], [0.84, 2.0, 1.1]];
const DAUER = { 1: 0.36, 2: 0.46 };   // Sekunden für die ganze Bewegung

const weich = (t) => t * t * (3 - 2 * t);
const misch = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// Weg über Stützpunkte [[zeit, [x, y, z]], …] — zwischen ihnen weich
function weg(punkte, t) {
  for (let i = 1; i < punkte.length; i++) {
    if (t <= punkte[i][0]) {
      const [t0, p0] = punkte[i - 1], [t1, p1] = punkte[i];
      return misch(p0, p1, weich((t - t0) / (t1 - t0)));
    }
  }
  return punkte[punkte.length - 1][1];
}

/**
 * Figur eines Platzes setzen oder tauschen, wenn sich das Aussehen geändert hat.
 * b = { group } der Blob-Halter aus renderBeach.js; danach trägt er figur, arm.
 * @param {object|null} skin   { c, h, f, m, … } wie in Worldflip; fehlt er (Übungsgegner), kommt das Aussehen des Platzes
 * @param {string} teamFarbe   Reif unter der Figur — die Farben der Blobs sind frei, das Team muss trotzdem erkennbar sein
 */
export function setzeFigur(b, slot, skin, teamFarbe) {
  const s = normalizeSkin(skin, slot - 1);
  const key = JSON.stringify(s) + teamFarbe;
  if (b.figurKey === key) return;
  entsorgeFigur(b);
  const av = createAvatar(slot - 1, s, teamFarbe);
  av.group.scale.setScalar(MASS);
  av.group.rotation.y = Math.PI / 2;
  av.group.position.y = FUSS;
  b.group.add(av.group);
  b.figur = av;
  b.figurKey = key;
  b.arm = { art: 0, t: 0, gesehen: 0 };
  b.ghost = null; // Durchscheinen der eigenen Figur neu anwenden
}

export function entsorgeFigur(b) {
  if (!b.figur) return;
  b.group.remove(b.figur.group);
  b.figur.group.traverse((o) => {
    o.geometry?.dispose?.();
    for (const m of [].concat(o.material || [])) m.dispose?.();
  });
  b.figur = null;
  b.figurKey = null;
}

/**
 * Hände bewegen. sw: laufender Schlag aus dem Schnappschuss (0 keiner, 1 Schlag, 2 Zuspiel); pitch: Blick nach oben
 * oder unten — wer hochschaut, schlägt höher; haelt: die Figur hält den Ball vor dem Aufschlag in beiden Händen.
 * Die Arme der Figur ziehen sich zu den Händen (Worldflip/scene/blobRig.js), der Körper holt mit aus.
 */
export function bewegeArme(b, sw, pitch, dtMs, haelt = false) {
  const a = b.arm;
  const [rechts, links] = b.figur.hands;
  if (sw && sw !== a.gesehen) { a.art = sw; a.t = 0; }
  a.gesehen = sw;
  if (a.art) {
    a.t += dtMs / 1000 / DAUER[a.art];
    if (a.t >= 1) a.art = 0;
  }
  const hoch = Math.max(-0.4, Math.min(0.5, pitch * 0.55));
  let r = RUHE[0], l = RUHE[1];
  let rumpf = 0;
  if (a.art === 1) {
    // Schlag wie beim Volleyball: die freie Hand zeigt zum Ball, die Schlaghand holt weit hinter dem Kopf aus,
    // zieht über den höchsten Punkt nach vorn durch und schwingt vor dem Körper aus. Der Körper geht mit:
    // erst zurück ins Hohlkreuz, dann nach vorn.
    r = weg([[0, RUHE[0]], [0.3, [-0.78, 2.05, -0.5]], [0.52, [-0.16, 2.3 + hoch, 1.12]], [0.74, [0.12, 1.15, 1.0]], [1, RUHE[0]]], a.t);
    l = weg([[0, RUHE[1]], [0.26, [0.34, 2.0 + hoch * 0.5, 0.72]], [0.56, [0.62, 1.0, 0.25]], [1, RUHE[1]]], a.t);
    rumpf = a.t < 0.3 ? -0.3 * weich(a.t / 0.3) : a.t < 0.56 ? -0.3 + 0.62 * weich((a.t - 0.3) / 0.26) : 0.32 * (1 - weich((a.t - 0.56) / 0.44));
  } else if (a.art === 2) {
    // Zuspiel von unten: Hände zusammen, tief in die Knie, dann gestreckt nach oben
    r = weg([[0, RUHE[0]], [0.3, [-0.13, 0.62, 0.86]], [0.64, [-0.16, 2.1 + hoch, 0.78]], [1, RUHE[0]]], a.t);
    l = weg([[0, RUHE[1]], [0.3, [0.13, 0.62, 0.86]], [0.64, [0.16, 2.1 + hoch, 0.78]], [1, RUHE[1]]], a.t);
    rumpf = a.t < 0.3 ? 0.34 * weich(a.t / 0.3) : a.t < 0.64 ? 0.34 - 0.5 * weich((a.t - 0.3) / 0.34) : -0.16 * (1 - weich((a.t - 0.64) / 0.36));
  } else if (haelt) {
    // Aufschlag: der Ball liegt vor der Brust in beiden Händen (sim.js HAND_FORWARD / HAND_UP)
    r = HALTEN[0];
    l = HALTEN[1];
  }
  rechts.position.set(r[0], r[1], r[2]);
  links.position.set(l[0], l[1], l[2]);
  b.figur.neige(rumpf, 0);
}

/**
 * Beine: laufen, wenn sich die Figur über den Sand bewegt; abspringen, in der Luft die Beine anziehen, landen und
 * abfedern; sonst stehen. src: Lage aus dem Schnappschuss ({ x, y, z }); sc: Größe der Figur.
 */
export function bewegeBeine(b, src, sc, dtMs) {
  const lauf = b.lauf || (b.lauf = { x: src.x, z: src.z, tempo: 0, luft: false, landet: 0 });
  const dt = Math.max(1, dtMs) / 1000;
  // geglättet: der Schnappschuss kommt in Schritten, die Figur soll nicht zwischen Stehen und Laufen flackern
  const v = Math.hypot(src.x - lauf.x, src.z - lauf.z) / dt;
  lauf.tempo += (v - lauf.tempo) * Math.min(1, dt * 10);
  lauf.x = src.x;
  lauf.z = src.z;
  const luft = src.y - 44.5 * sc > 6;
  if (lauf.luft && !luft) lauf.landet = 0.26;   // gerade gelandet: kurz in die Knie
  lauf.luft = luft;
  if (lauf.landet > 0) lauf.landet -= dt;
  if (luft) b.figur.bewegung("jumpStart", { einmal: true, tempo: 1.5, fade: 0.06 });
  else if (lauf.landet > 0 && lauf.tempo < 200) b.figur.bewegung("jumpLand", { einmal: true, tempo: 1.6, fade: 0.06 });
  else if (lauf.tempo > 60) b.figur.bewegung("jog", { tempo: Math.min(1.6, 0.8 + lauf.tempo / 500), fade: 0.12 });
  else b.figur.bewegung("idle", { fade: 0.15 });
}

/**
 * Schlussbild: Sieger tanzen, Verlierer stehen mit hängendem Kopf da und halten sich die Hände vors Gesicht.
 * t: Zeit in Sekunden (das Schluchzen wippt leicht).
 */
export function endeHaltung(b, gewinnt, t) {
  const [rechts, links] = b.figur.hands;
  if (gewinnt) {
    b.figur.bewegung("groove", { fade: 0.25 });
    rechts.position.set(RUHE[0][0], RUHE[0][1], RUHE[0][2]);
    links.position.set(RUHE[1][0], RUHE[1][1], RUHE[1][2]);
    b.figur.neige(0, 0);
    return;
  }
  const schluchz = Math.max(0, Math.sin(t * 5.2)) * 0.035;
  b.figur.bewegung("idle", { tempo: 0.5, fade: 0.25 });
  rechts.position.set(-0.19, 1.52 - schluchz, 0.56);
  links.position.set(0.19, 1.52 - schluchz, 0.56);
  b.figur.neige(0.24 + schluchz, 0.42);
}

/**
 * Eigene Figur von hinten: durchscheinend, damit sie den Ball nicht verdeckt. Merkt je Material den vollen Zustand
 * (manche Teile sind von sich aus durchscheinend, z. B. Wackelpudding).
 */
export function setzeGeist(b, an, deckkraft) {
  b.figur.group.traverse((o) => {
    for (const m of [].concat(o.material || [])) {
      if (!m.userData.voll) m.userData.voll = { transparent: m.transparent, opacity: m.opacity };
      const voll = m.userData.voll;
      m.transparent = an || voll.transparent;
      m.opacity = an ? voll.opacity * deckkraft : voll.opacity;
      m.needsUpdate = true;
    }
  });
}
