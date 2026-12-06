// scene/stangenMoves.js — die Posen der Kür an der Stange (Runde 79). Lädt erst, wenn jemand an der Stange tanzt.
//
// Wie die Rave-Tänze (StreamScenes/raveMoves.js) nicht aufgenommen, sondern aus Posen errechnet: je Figur eine
// Funktion „Zählzeit → Pose“ (Hüfte, Rumpf, Kopf, Hand- und Fußziele), Arme und Beine folgen per Zwei-Knochen-IK.
// Den Ablauf (Höhe, Drehung um die Stange, wo die Stange steht, Griffe) bestimmt ../stangenTanz.js aus derselben
// Zählung — die Beine greifen deshalb hier dort um die Stange, wo sie gerade ist. Die Hände an der Stange setzt das
// Spiel jedes Bild genau (scene/stangenTanz3d.js); die Arme hier sind nur der Weg dorthin bzw. die freien Arme.
//
// Maße im Skelett der Datei (Figur ≈ 3,2 hoch, Blick nach +z, links = +x); Blob-Maß = Datei × 0,7.
// Fußziele liegen im Raum der Figur, Handziele relativ zur Schulter im Rahmen des Oberkörpers.
import { buildPoseClips } from "../../StreamScenes/raveMoves.js";
import { HINTEN, STANGEN_FIGUREN, ZAEHLER, bodenTief, drehung, feuerZug, kletterZug, kopfKipp, rueckenTief, stangenClip, stangenStand } from "../stangenTanz.js";

const KS = 0.7; // Blob-Maß je Einheit der Datei
const GROUND = 0.022; // Höhe des Fußknochens, wenn die Sohle auf dem Boden steht
const PI = Math.PI;
const klemm = (x) => Math.min(1, Math.max(0, x));
const glatt = (x) => {
  const t = klemm(x);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, j) => lerp(v, b[j], t));

/** Fußziel im Raum der Figur (x wie angegeben: + links). toe > 0: Zehen nach unten gestreckt. */
const fuss = (x, lift, z, yaw = 0, toe = 0) => ({ pos: [x, GROUND + lift, z], yaw, toe });
/** Handziel relativ zur Schulter (x wie angegeben), pole: wohin der Ellbogen zeigt. */
const hand = (x, y, z, pole) => ({ pos: [x, y, z], pole });

/** Zwei Handziele mischen (k = 0 … 1). */
const mischArm = (a, b, k) => ({ pos: lerp3(a.pos, b.pos, k), pole: lerp3(a.pole, b.pole, k) });

/** Zwei Posen mischen (k = 0 … 1). */
function misch(a, b, k) {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const h = (p, q) => ({ pos: lerp3(p.pos, q.pos, k), pole: lerp3(p.pole, q.pole, k) });
  const f = (p, q) => ({ pos: lerp3(p.pos, q.pos, k), yaw: lerp(p.yaw, q.yaw, k), toe: lerp(p.toe, q.toe, k) });
  return {
    hip: lerp3(a.hip, b.hip, k), hipRot: lerp3(a.hipRot, b.hipRot, k), spine: lerp3(a.spine, b.spine, k), head: lerp3(a.head, b.head, k),
    armL: h(a.armL, b.armL), armR: h(a.armR, b.armR), legL: f(a.legL, b.legL), legR: f(a.legR, b.legR),
  };
}

/** Wo die Stange in der Figur gerade steht (Maß der Datei). */
const stangeBei = (b, figurStart) => {
  const s = stangenStand(figurStart + b).stange;
  return [s[0] / KS, s[1] / KS];
};
const START = Object.fromEntries(STANGEN_FIGUREN.map((f, i) => [f, i * ZAEHLER]));

// Arme: linke Hand oben an der Stange (die Stange steht links), rechte locker an der Seite
const ARM_STANGE = hand(0.42, 0.55, 0.1, [1, -0.5, -0.3]);
const ARM_SEITE = hand(-0.28, -0.66, 0.06, [-1, 0.2, -0.6]);

/** Stand an der Stange — so beginnt und endet jede Figur am Boden. Gewicht auf dem rechten Bein, linkes Knie vor. */
const STEHEN = {
  hip: [-0.05, -0.03, 0],
  hipRot: [0, -0.1, 0.06],
  spine: [0.02, 0.06, 0.06],
  head: [-0.04, -0.18, 0.06],
  armL: ARM_STANGE,
  armR: ARM_SEITE,
  legL: fuss(0.12, 0.03, 0.08, 0.05, 0.35),
  legR: fuss(-0.12, 0, -0.03, -0.2, 0.1),
};

/** Klammer oben: das linke Bein um die Stange gehakt, das rechte gestreckt nach vorn, der rechte Arm zur Seite. */
function klammer(b, stange) {
  const [px, pz] = stange;
  const w = Math.sin(PI * b / 4);
  return {
    hip: [0.04, -0.02, 0],
    hipRot: [0.12, 0.08, 0.16],
    spine: [-0.04, 0.12 + 0.05 * w, 0.14],
    head: [-0.18 + 0.06 * w, -0.3, 0.1],
    armL: hand(0.42, 0.42, 0.08, [1, -0.5, -0.3]),
    armR: hand(-0.86, 0.12 + 0.08 * w, 0.18, [-1, 0.3, -0.4]),
    legL: fuss(px + 0.04, 0.42, pz - 0.26, 0.2, 0.7),
    legR: fuss(-0.22, 0.5 + 0.04 * w, 0.84, -0.15, 1.1),
  };
}

/** Am Anfang aus dem Stand herein, am Ende wieder hinein (für die Figuren, die am Boden beginnen und enden). */
const imStand = (b, p, ein = 0.5, aus = 0.6) => misch(misch(STEHEN, p, glatt(b / ein)), STEHEN, glatt((b - (ZAEHLER - aus)) / aus));

/** Die Posen je Figur (exportiert für die Prüfung, dass jede Figur so endet, wie die nächste beginnt). */
export const STANGEN_POSEN = {
  /**
   * Stangenlauf: ein Schritt je Zählzeit, die Füße gestreckt, die Hüfte schwingt über das Standbein. Der Standfuß
   * wandert genau so weit nach hinten, wie die Figur um die Stange weiterkommt — er steht still auf dem Podest.
   */
  lauf: {
    beats: ZAEHLER,
    offen: true,
    pose(b) {
      // Weg der Hüfte je Zählzeit (Datei): Bogen um die Stange × Abstand der Stange
      const WEG = Math.hypot(0.55, 0.06) / KS;
      const dreh = (x) => drehung("lauf", Math.max(0, Math.min(ZAEHLER, x)));
      const schritt = (n) => (dreh(n + 1) - dreh(n)) * WEG;
      const k = Math.min(ZAEHLER - 1, Math.floor(b));
      const f = b - k;
      const bein = (s, gerade) => {
        // gerade: linkes Bein steht auf geraden Zählzeiten
        const steht = (k % 2 === 0) === gerade;
        const x = s * 0.07;
        if (steht) return fuss(x, 0, schritt(k) / 2 - (dreh(b) - dreh(k)) * WEG, s * 0.12, 0.25);
        const von = -schritt(k - 1) / 2;
        const nach = schritt(k + 1) / 2;
        const lift = Math.sin(PI * f);
        return fuss(x, 0.2 * lift, lerp(von, nach, glatt(f)), s * 0.12, 0.25 + 0.7 * lift);
      };
      const c = Math.sin(PI * b); // > 0: links steht (gerade Zählzeiten), < 0: rechts
      const u = b / ZAEHLER;
      const hoch = Math.sin(PI * u) ** 2; // der freie Arm geht über die Seite nach oben und wieder hinab
      return imStand(b, {
        hip: [0.07 * c, -0.05 - 0.03 * Math.abs(Math.sin(PI * b)), 0],
        hipRot: [0.04, -0.16 * c, 0.09 * c],
        spine: [0.04, 0.12 * c, 0.1],
        head: [-0.05, -0.32 + 0.08 * Math.sin(PI * b / 2), 0.08],
        armL: ARM_STANGE,
        armR: hand(-0.5 - 0.12 * hoch, -0.5 + 0.95 * hoch, -0.2 + 0.32 * Math.sin(2 * PI * u), [-1, -0.2, -0.5]),
        legL: bein(1, true),
        legR: bein(-1, false),
      }, 0.4, 0.5);
    },
  },

  /** Feuerwehrmann: das rechte Bein holt Schwung, dann Knie zusammen hoch, zurückgelehnt in Drehungen hinunter. */
  feuer: {
    beats: ZAEHLER,
    offen: true,
    pose(b) {
      const zug = feuerZug(b);
      const schwung = Math.sin(PI * klemm(b / 0.7));
      const w = Math.sin(PI * b / 2);
      const knie = (s) => fuss(s * lerp(0.14, 0.06, zug), 0.15 * schwung * (s < 0 ? 1 : 0) + 0.5 * zug, lerp(0, -0.06, zug) + (s < 0 ? 0.38 * schwung : 0), 0, lerp(0.2, 1.0, zug));
      return imStand(b, {
        hip: [0.05 * zug, -0.04 - 0.07 * zug, -0.04 * zug],
        hipRot: [0.18 * zug, -0.1 * zug, 0.26 * zug],
        spine: [-0.04, 0.05 * w, 0.1 * zug],
        head: [-0.36 * zug + 0.08 * w * zug, -0.12, 0.1 * zug],
        armL: hand(0.3, 0.6, 0.22, [1, -0.5, -0.3]),
        armR: hand(0.55, 0.12, 0.48, [-1, -0.5, -0.4]),
        legL: knie(1),
        legR: knie(-1),
      }, 0.35, 0.6);
    },
  },

  /** Rücken an der Stange: Hände über den Kopf nach hinten, mit offenen Knien in die Hocke, Körperwelle nach oben. */
  ruecken: {
    beats: ZAEHLER,
    offen: true,
    pose(b) {
      const tief = rueckenTief(b) / KS;
      const offen = glatt((b - 1.2) / 1.6) * (1 - glatt((b - 4.8) / 1.6));
      const wipp = b > 3.5 && b < 4.6 ? 0.06 * Math.sin(PI * (b - 3.5) / 0.55) : 0; // unten zweimal die Knie auf und zu
      const welle = klemm((b - 4.6) / 2.4);
      const huefte = Math.sin(PI * welle);
      const brust = Math.sin(PI * klemm((welle - 0.18) / 0.82));
      const kopf = Math.sin(PI * klemm((welle - 0.35) / 0.65));
      const s = HINTEN[1] / KS; // Stange im Rücken (z < 0)
      const haende = (x) => hand(x, 0.36, s * 0.62, [Math.sign(x) * -1, 0.4, 0.5]);
      const bein = (sx) => fuss(sx * (0.2 + 0.16 * offen + Math.abs(wipp)), 0, 0.1 + 0.08 * offen, sx * (0.15 + 0.55 * offen), 0.2);
      return imStand(b, {
        hip: [0, -tief, 0.04 + 0.14 * huefte],
        hipRot: [0.1 * offen - 0.28 * huefte, 0, 0],
        spine: [0.06 * offen + 0.24 * brust - 0.08 * huefte, 0, 0],
        head: [0.1 + 0.08 * offen - 0.3 * kopf, 0.15 * Math.sin(PI * b / 4), 0],
        armL: haende(-0.16),
        armR: haende(0.16),
        legL: bein(1),
        legR: bein(-1),
      }, 1.0, 1.0);
    },
  },

  /** Hand über Hand hinauf; die Füße klemmen die Stange (links davor, rechts dahinter), oben in die Klammer. */
  klettern: {
    beats: ZAEHLER,
    offen: true,
    pose(b) {
      const [px, pz] = stangeBei(b, START.klettern);
      const { k, f } = kletterZug(b);
      const ZUG_D = 1.08 / 4 / KS; // ein Zug in der Datei
      const Y0 = 0.62; // Füße beim Nachfassen (Knie oben)
      // im Zug bleiben die Füße an ihrer Stelle der Stange: im Raum der Figur sinken sie um die gewonnene Höhe
      let y;
      if (k < 0) y = lerp(0, Y0 - ZUG_D, glatt((b - 0.3) / 0.7));
      else if (k > 3) y = Y0 - ZUG_D;
      else y = f < 0.4 ? Y0 - ZUG_D * (1 - glatt(f / 0.4)) : Y0 - ZUG_D * glatt((f - 0.4) / 0.6);
      const zieht = k >= 0 && k <= 3 ? Math.sin(PI * klemm((f - 0.4) / 0.6)) : 0;
      // (Hüfte an der Stange, Oberkörper und Kopf lehnen sich weg — sonst stieß der große Kopf an die Stange)
      const klemmt = {
        hip: [0.1, -0.04, 0.02],
        hipRot: [0.2, 0.15, 0.12 + 0.04 * zieht],
        spine: [0.1 - 0.08 * zieht, 0.15, 0.14],
        head: [-0.35, 0.1, 0.12],
        armL: hand(0.32, 0.6, 0.12, [1, -0.5, -0.3]),
        armR: hand(0.6, 0.35, 0.36, [-1, -0.5, -0.4]),
        // (die Stange zwischen dem linken Schienbein vorn und dem rechten Fuß dahinter — der kommt von der nahen Seite,
        // quer unter dem Körper hindurch reichten die kurzen Beine des Blobs nicht)
        legL: fuss(px, y, pz + 0.18, 0.3, 0.6),
        legR: fuss(px - 0.12, y + 0.06, pz - 0.12, 0.7, 0.6),
      };
      let p = misch(STEHEN, klemmt, glatt(b / 0.9));
      // (klammer mit der Zählzeit der Figur: am Ende steht sie genau so, wie kopfüber beginnt)
      if (b >= 5) p = misch(klemmt, klammer(b, [px, pz]), glatt((b - 5) / 1.1));
      return p;
    },
  },

  /** Kopfüber: die Beine haken sich oben um die Stange, der Körper kippt nach hinten, die Arme hängen hinunter. */
  kopf: {
    beats: ZAEHLER,
    offen: true,
    pose(b) {
      const [px, pz] = stangeBei(b, START.kopf);
      const kipp = kopfKipp(b);
      const w = Math.sin(PI * b / 2);
      const kopfueber = {
        hip: [0, 0.02, 0.18],
        hipRot: [-(PI - 0.4) + 0.06 * w, 0.1 * w, 0],
        spine: [-0.12, 0, 0.04 * w],
        head: [-0.25, 0.2 * w, 0],
        // (im gekippten Oberkörper ist „über dem Kopf“ unten: die Arme hängen zum Boden, leicht gespreizt)
        armL: hand(0.34 + 0.06 * w, 0.8, 0.1, [1, -0.2, -0.5]),
        armR: hand(-0.34 + 0.06 * w, 0.8, 0.1, [-1, -0.2, -0.5]),
        legL: fuss(px + 0.12, 1.66, pz - 0.14, 0, 1.2),
        legR: fuss(px - 0.08, 1.72, pz + 0.14, 0, 1.2),
      };
      return misch(klammer(b, [px, pz]), kopfueber, kipp);
    },
  },

  /** In einer Spirale hinunter: das linke Bein gehakt, das rechte schwingt gestreckt von vorn zur Seite; unten landen. */
  gleiten: {
    beats: ZAEHLER,
    offen: true,
    pose(b) {
      const [px, pz] = stangeBei(b, START.gleiten);
      const u = klemm((b - 0.5) / 6);
      const p = klammer(b, [px, pz]);
      const bein = [lerp(-0.22, -0.72, Math.sin(PI * u)), 0.5 - 0.12 * Math.sin(PI * u), lerp(0.84, -0.1, u)];
      const offen = {
        ...p,
        hipRot: [0.12, 0.08 - 0.25 * u, 0.2],
        spine: [-0.08, 0.12 - 0.2 * u, 0.2],
        head: [-0.25, -0.3 + 0.4 * u, 0.12],
        armR: hand(-0.8, 0.3 - 0.2 * u, 0.1 - 0.3 * u, [-1, 0.3, -0.4]),
        legR: fuss(bein[0], bein[1], bein[2], -0.2, 1.1),
      };
      // (aus der Klammer, in der kopfüber aufhört, ins gestreckte Bein; unten in den Stand)
      return misch(misch(p, offen, glatt(b / 0.8)), STEHEN, glatt((b - 6.9) / 1.0));
    },
  },

  /** Auf den Knien: zweimal eine Körperwelle, dann die Haare nach vorn und zurück werfen, wieder aufstehen. */
  boden: {
    beats: ZAEHLER,
    offen: true,
    pose(b) {
      const tief = bodenTief(b) / KS;
      const knie = glatt(b / 1.5) * (1 - glatt((b - 6.5) / 1.4));
      // zwei Wellen; der Oberkörper kommt nach (weich ein- und ausgeblendet, sonst ruckte er zu Beginn)
      const huelle = b > 1.5 && b < 5.5 ? glatt((b - 1.5) / 0.6) * (1 - glatt((b - 4.9) / 0.6)) : 0;
      const welle = huelle * Math.sin(PI * (b - 1.5) / 2);
      const w2 = huelle * Math.sin(PI * (b - 1.5) / 2 - 0.9);
      const wurf = b > 5.5 && b < 6.6 ? Math.sin(PI * (b - 5.5) / 0.55) : 0; // Haare: vor (+), zurück (−)
      const handHaar = b > 5.4 && b < 6.8 ? Math.sin(PI * (b - 5.4) / 1.4) : 0;
      // (der Fuß liegt auf dem Spann: der Knöchel steht höher als im Stand, sonst sinkt der Fuß ins Podest)
      const bein = (s) => fuss(s * 0.2, 0.14 * knie, lerp(0.02, -0.44, knie), s * 0.1, lerp(0.2, 1.45, knie));
      const kniend = {
        hip: [0.02, -tief, 0.1 * welle],
        hipRot: [-0.22 * welle, 0, 0.05],
        spine: [0.12 + 0.2 * w2 + 0.45 * Math.max(0, wurf), 0.1, 0.05],
        head: [-0.2 * w2 + 0.4 * wurf, -0.2, 0.05],
        armL: hand(0.4, 0.45, 0.12, [1, -0.5, -0.3]),
        armR: mischArm(hand(-0.36, -0.42 + 0.2 * welle, 0.28, [-1, 0.2, -0.6]), hand(-0.1, 0.6, 0.12, [-1, -0.2, -0.4]), handHaar),
        legL: bein(1),
        legR: bein(-1),
      };
      return imStand(b, kniend, 0.2, 0.3);
    },
  },
};

/**
 * Alle Clips der Kür (je Figur und gespiegelt für die linke Stange) für das Skelett der Blobs bauen. Auf
 * Zählzeiten geeicht (userData.beats = 8): Das Spiel gibt die Zählzeit als Takt mit (blobRig.js bewegung).
 */
export function baueStangenClips(restScene) {
  const eintraege = STANGEN_FIGUREN.map((f) => [stangenClip(f), STANGEN_POSEN[f], true]);
  return buildPoseClips(restScene, eintraege);
}
