// achterbahn.js — Event „Achterbahn“ (Ablauf vom Nutzer bestätigt, 27.11.2026: „die Wand fährt hoch … die Tanzfläche
// wird mitgenommen, damit alle stehen können, wo sie wollen, und der DJ fährt falschrum mit“; seit Runde 38 länger,
// Wunsch des Nutzers: „wie eine echte Achterbahn am Anfang einen Aufzug nach oben und dann schnell nach unten mit
// schnellen Kurven, Looping, Tunneln, mehreren Abteilen … wie Schwerelosigkeit im All“).
//
// Ablauf: Die LED-Wand und ein Tor in der Wand hinter dem DJ fahren hoch. Tanzfläche und DJ-Bühne heben auf ihren
// Düsen ab und schweben als ein Zug durch das Tor hinaus (der DJ vorn — er schaut wie immer in den Saal, fährt also
// rückwärts). Hinter dem Haus setzt der Zug auf die Schiene:
//   1. Kettenlift: 45° steil hinauf auf 57 m, langsam
//   2. Absturz fast senkrecht in ein Portal im Boden, unten rund 140 km/h, Tunnel
//   3. Lava-Höhle (unter der Stadt hinten rechts): offene Schiene über dem Lavasee, Feuerstöße
//   4. hinauf an die Oberfläche: Airtime-Hügel, Helix um ein Hochhaus
//   5. Portal hinunter in die Unterwasser-Halle (Glasröhre), links wieder hinauf
//   6. zwischen den Hochhäusern nach hinten, Looping
//   7. Weltraum-Halle (unter der Stadt hinten links): schwerelos eine schnelle Runde um die Erde, mit einer ganzen Rolle
//   8. durch die Südwand hinaus, Tunnel hinauf aufs freie Feld
// (seit Runde 49, 28.11.2026, Nutzer: „die erste Spirale sollte schneller sein und nicht so stoppen, nicht abbremsen
// (Weltall), genauso auch beim Wasser“ — in beiden Hallen bleibt das Tempo jetzt gleich, statt auf 30 km/h zu fallen)
//   9. Schrauben-Serie: drei ganze Rollen hintereinander auf gerader Strecke
//  10. Trichter: 2½ Runden an der Steilwand eines riesigen Kegels hinunter — die ganze Fläche dreht sich dabei
//      zweimal um sich selbst
//  11. über Airtime-Hügel quer durch die Stadt zurück, Bremsstrecke hinter das Haus
// (seit 27.11.2026 so, Nutzer: „wesentlich schneller das Ganze, mit viel mehr Kurven, Auf und Abs, Trichter, wo sich
// alle gleichzeitig im Kreis drehen, mehr Schrauben … sollte dennoch länger gehen“ — der Lift zieht mit 7 statt 4,5
// m/s, Lava, Unterwasser und Weltraum sind schneller, die Teile 8–11 kamen dazu: 2,9 statt 1,6 km)
// Am Ende der Schiene hebt der Zug wieder auf seinen Düsen ab, dreht sich in der Luft um, schwebt über die Dachluke
// und sinkt hindurch an seinen Platz.
//
// Der Server merkt sich nur, wann es losging (party.flug { ab, runter, bahn: true }, Backend/partykeller/keller.js —
// BAHN_RUNTER_MS dort gleich halten, prüft __tests__/achterbahn.test.js); alles andere rechnet jeder Browser aus der
// Zeit seit `ab`, so sehen alle dasselbe. Rein, ohne three.js.
//
// Koordinaten wie im Saal (Boden y = 0, Bühne −z, Eingang +z). Die Strecke ist der Weg des Drehpunkts ZUG (Mitte
// zwischen Tanzfläche und DJ-Bühne, Höhe des Bodens). Der Zug ist starr: Alles auf ihm wird mit seiner Lage bewegt
// (Matrix: verschieben auf den Punkt der Strecke · drehen · Drehpunkt zurück) — wer mitfährt, läuft auf ihm herum wie
// im Saal, nur dass Figuren und Kamera mit dieser Lage gezeichnet werden.

/** Drehpunkt des Zugs in Ruhe (zwischen Tanzfläche z −7,6…2,8 und DJ-Bühne z −13…−9,5). */
export const ZUG = { x: 0, z: -5.1 };
/** So weit reicht der Zug vor und hinter dem Drehpunkt (längs) und zur Seite (Tanzfläche 13,2 m breit). */
export const ZUG_MASS = { lang: 7.9, breit: 6.6 };
/**
 * Zeitleiste in Sekunden seit dem Start: zaehler — so lange zählt es herunter (Zeit, um auf die Fläche zu kommen);
 * torAuf — LED-Wand und Tor fahren hoch; heben — die Plattformen heben um `hub` Meter ab (über die Bühnenkante, die
 * Flammenwerfer und die Nebelmaschinen hinweg); schweben — Dauer des Rückflugs von der Schiene zur Luke; sinken —
 * Dauer des Sinkens durch die Luke; dachZu — so lange nach Beginn des Sinkens schließt die Luke (wie flug.js
 * FLUG.dachZu); ende — so lange nach Beginn des Sinkens ist alles vorbei (wie FLUG_ENDE_S).
 */
export const BAHN = { zaehler: 8, torAuf: [1, 7.5], heben: [8, 10.5], hub: 1.6, schweben: 10, sinken: 8, dachZu: [7.5, 14], ende: 14.5, ankunft: { x: ZUG.x, y: 16, z: ZUG.z } };
/** Tor in der Rückwand (halbe Breite, Höhe der Öffnung) und wie weit die LED-Wand davor hochfährt. */
export const TOR = { x: 7.6, hoch: 5.6, hub: 3.4, zuNach: 3 };
/**
 * Oberkante der Schiene unter dem Drehpunkt (Meter, entlang „oben“ des Zugs). Seit Runde 49 2,2 statt 1,25 (Nutzer:
 * „man fährt oft durch die Balken der Achterbahn“): Der Zug ist 16 m lang und starr — in jeder Senke hob sich die
 * Schiene vorn und hinten durch die Tanzfläche, zusammen 22 s der Fahrt. Ein Fahrwerk unter dem Drehpunkt
 * (scene/technik.js) verbindet Fläche und Schiene.
 */
export const SCHIENE_TIEF = 2.2;
/** Tunnelröhre: Halbmesser und wie hoch ihre Mitte über dem Drehpunkt liegt (der ganze Zug samt Leuten passt hinein). */
export const ROEHRE = { r: 8, mitte: 1.5 };
/**
 * Hallen unter der Stadt (ganz unter ihrem Boden bei y −0,12; undurchsichtige Kästen, die Röhre kommt durch Löcher in
 * ihren Wänden herein — hallenLoecher). wasser: hier ist die Röhre aus Glas, ringsum Wasser. lava und all: offene
 * Schiene in einer Höhle bzw. im Weltraum. grund: Boden der Szene darin (Sand, Lavasee).
 */
export const HALLEN = [
  { name: "wasser", x0: -46, x1: 46, z0: 30, z1: 72, oben: -0.6, unten: -30, grund: -23 },
  { name: "lava", x0: 52, x1: 140, z0: -214, z1: -128, oben: -2.5, unten: -60, grund: -46 },
  { name: "all", x0: -168, x1: -100, z0: -212, z1: -116, oben: -2.5, unten: -64, grund: -60 },
];
/** (die Unterwasser-Halle unter ihrem alten Namen) */
export const WASSER = HALLEN[0];
/** In welcher Halle liegt der Punkt [x, y, z]? (rand: so viel Abstand zu den Wänden) → Halle oder null */
export function halleBei(p, rand = 0) {
  return HALLEN.find((h) => p[1] < h.oben - rand && p[1] > h.unten + rand && p[0] > h.x0 + rand && p[0] < h.x1 - rand && p[2] > h.z0 + rand && p[2] < h.z1 - rand) || null;
}
const G = 9.81;
/** Boden der Stadt (scene/dach.js grund) */
export const STADT_BODEN = -0.12;

// Die Strecke: Stützpunkte des Drehpunkts. e: „Energiehöhe“ — das Tempo ist √(2g·(e − y)) wie bei einer echten Bahn
// (oben langsam, unten schnell; wo e steigt, schiebt ein Antrieb an, wo es fällt, bremst die Bahn). min: Mindesttempo
// (Kettenlift, Bremse). loop: gehört zum Looping (dort bleibt „oben“ nicht oben, sondern zeigt zur Mitte).
// rolle: Drehung um die Fahrtrichtung (rad) — nur zwischen zwei Punkten, die beide eine haben (Rolle im Weltraum).
// leicht: hier ist man schwerelos (Weltraum-Halle) — die Fahrgäste schweben.
const LOOP = { x: -72, y: 23, z: -62, r: 20, versatz: -14 };
const loopPunkte = [];
for (let w = -90; w <= 270; w += 15) {
  const t = (w * Math.PI) / 180;
  loopPunkte.push({ x: LOOP.x + (LOOP.versatz * (w + 90)) / 360, y: LOOP.y + LOOP.r * Math.sin(t), z: LOOP.z - LOOP.r * Math.cos(t), e: 50 - (w + 90) / 360, loop: w > -90 && w < 270 });
}
// Helix um das Hochhaus bei (90 | 6): eine ganze Runde und ein Viertel, abwärts, mit Halbmesser 21. Man kommt oben
// hinein — die untere Windung läuft 14 m tiefer unter der Zufahrt hindurch.
const HELIX = { x: 90, z: 6, r: 21 };
const helixPunkte = [];
for (let w = 30; w <= 420; w += 30) {
  const t = (w * Math.PI) / 180;
  helixPunkte.push({ x: HELIX.x + HELIX.r * Math.cos(t), y: 24 - (18 * w) / 450, z: HELIX.z + HELIX.r * Math.sin(t), e: 47 - w / 450 });
}
/**
 * Trichter (seit 27.11.2026): ein riesiger Kegel auf dem freien Feld hinter der Stadt. Die Schiene läuft an seiner
 * Innenwand 2½ Runden hinunter (Halbmesser von rOben auf rUnten, Höhe von oben auf unten — beides gleichmäßig, so liegt
 * sie auf einem Kegel). Die Wand des Kegels (scene/achterbahn3d.js) reicht von wandUnten bis wandOben und liegt etwas
 * außerhalb der Schiene; unter ihrem unteren Rand fährt der Zug hinaus. Die ganze Fläche dreht sich dabei zweimal um
 * sich selbst (dreh), die Schräglage darf hier steiler sein als sonst (steil).
 */
// (abstand seit Runde 49 4 statt 2,3: die Schiene liegt tiefer unter dem Zug, und die Ecken der Fläche, die sich dreht,
// ragten an den engen unteren Windungen durch die Wand; stufe: so weit hinter der Einfahrt (rad) sitzt die Stufe im
// oberen Rand — trichterRand)
export const TRICHTER = { x: 315, z: -208, oben: 38, unten: 8, rOben: 30, rUnten: 19.5, runden: 2.5, wandUnten: 16, wandOben: 41, abstand: 4, stufe: 0.9 };
/** Halbmesser der Schiene im Trichter auf Höhe y (dazu TRICHTER.abstand für die Wand). */
export const trichterR = (y) => TRICHTER.rUnten + ((y - TRICHTER.unten) * (TRICHTER.rOben - TRICHTER.rUnten)) / (TRICHTER.oben - TRICHTER.unten);
const trichterPunkte = [];
{
  const T = TRICHTER;
  const schritte = Math.round(T.runden * 12); // alle 30°
  for (let k = 0; k <= schritte; k += 1) {
    const u = k / schritte;
    const w = -Math.PI / 2 + u * T.runden * Math.PI * 2; // beginnt am Südrand, Fahrt nach +x
    const y = T.oben + (T.unten - T.oben) * u;
    const r = trichterR(y);
    // (Energiehöhe sinkt: Bremsen in der Wand halten das Tempo bei gut 20 m/s, sonst drehte es zu schnell)
    trichterPunkte.push({ x: T.x + r * Math.cos(w), y, z: T.z + r * Math.sin(w), e: 58 + (29 - 58) * u, steil: true, dreh: u * Math.PI * 4 });
  }
}
/**
 * Oberer Rand der Trichterwand beim Winkel w (rad, wie oben: x = cos, z = sin). Seit Runde 49 läuft er wie eine
 * Schraube eine Runde lang hinunter — knapp 5 m über der obersten Windung —, die Stufe sitzt gut 50° hinter der
 * Einfahrt (Nutzer: „beim Trichter fährt man durch eine Nebelwand, die lila ist“: der Zug kam von außen durch die Wand,
 * die ringsum bis 41 m reichte). Die Auffahrt kreuzt die Wand vor der Stufe, wo der Rand eine Windung tiefer liegt,
 * und die vorderen Ecken des noch geraden Zugs sind an der Stufe vorbei, bevor die Wand hoch wird.
 */
export function trichterRand(w) {
  const T = TRICHTER;
  const start = -Math.PI / 2 + T.stufe;
  const u = (((w - start) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return T.wandOben - ((T.oben - T.unten) / T.runden) * (u / (Math.PI * 2));
}
/** Unterwasser: Energiehöhe = Höhe + WASSER_TEMPO (gut 24 m/s überall, seit Runde 49). */
const WASSER_TEMPO = 29.4;
/**
 * Weltraum-Halle (seit Runde 49): eine Runde wie ein Stadion um die Erde. Auf der ersten Geraden (Einfahrt) die Rolle,
 * dann der Bogen im Süden, die Gerade im Westen, der Bogen im Norden und auf der Ostseite 12 m unter der Einfahrt
 * hindurch, gerade weiter durch die Südwand hinaus. Mitte x, Bögen um zN und zS mit Halbmesser r, Höhe von oben auf
 * unten gleichmäßig; Energiehöhe = Höhe + tempo (knapp 25 m/s, gleichmäßig — vorher bremste die Bahn hier auf 8 m/s).
 */
export const WELTRAUM = { x: -137, zN: -149, zS: -180, r: 22, ein: -128, aus: -207, oben: -15.2, unten: -34, tempo: 31, rolle: 84 };
const weltraumPunkte = [];
{
  const W = WELTRAUM;
  const pfad = []; // [x, z] alle gut 7 m
  const gerade = (x, z0, z1) => {
    const n = Math.max(1, Math.round(Math.abs(z1 - z0) / 7));
    for (let k = 0; k < n; k += 1) pfad.push([x, z0 + ((z1 - z0) * k) / n]);
  };
  const bogen = (cz, w0, w1) => {
    const n = Math.max(1, Math.round((Math.abs(w1 - w0) * W.r) / 7));
    for (let k = 0; k < n; k += 1) {
      const w = w0 + ((w1 - w0) * k) / n;
      pfad.push([W.x + W.r * Math.cos(w), cz - W.r * Math.sin(w)]);
    }
  };
  gerade(W.x + W.r, W.ein, W.zS);
  bogen(W.zS, 0, Math.PI);
  gerade(W.x - W.r, W.zS, W.zN);
  bogen(W.zN, Math.PI, Math.PI * 2);
  gerade(W.x + W.r, W.zN, W.aus);
  pfad.push([W.x + W.r, W.aus]);
  const s = [0];
  for (let i = 1; i < pfad.length; i += 1) s.push(s[i - 1] + Math.hypot(pfad[i][0] - pfad[i - 1][0], pfad[i][1] - pfad[i - 1][1]));
  const L = s[s.length - 1];
  // die Rolle: vom ersten Punkt über W.rolle Meter (der Zug steht auf der Geraden kopf, endet im Bogen)
  const rollen = s.map((_, i) => i).filter((i) => s[i] <= W.rolle);
  const rollEnde = s[rollen[rollen.length - 1]];
  pfad.forEach(([x, z], i) => {
    const y = W.oben + (W.unten - W.oben) * (s[i] / L);
    const p = { x, y: Math.round(y * 10) / 10, z: Math.round(z * 10) / 10, e: Math.round((y + W.tempo) * 10) / 10 };
    if (s[i] > 8 && s[i] < L - 14) p.leicht = true;
    if (s[i] <= W.rolle) p.rolle = (Math.PI * 2 * s[i]) / rollEnde;
    weltraumPunkte.push(p);
  });
}
export const STRECKE = [
  // im Saal und durch das Tor: auf den Düsen, langsam
  { x: 0, y: BAHN.hub, z: ZUG.z, e: 2.3 },
  { x: 0, y: BAHN.hub, z: -14, e: 2.3 },
  { x: 0, y: BAHN.hub, z: -24, e: 2.3, schiene: true }, // hier setzt der Zug auf (die Düsen brennen, bis die Schiene aus dem Boden kommt)
  // 1. Kettenlift: gerade nach hinten, 47° hinauf. Der Knick unten ist ein Bogen mit 22 m Halbmesser (bis Runde 48
  // 7 m: die Schiene stand vorn 2,6 m hoch durch die Tanzfläche)
  { x: 0, y: 1.93, z: -27.8, e: 2.6, min: 4 },
  { x: 0, y: 2.93, z: -31.5, e: 3, min: 7 },
  { x: 0, y: 4.55, z: -35, e: 0, min: 7 },
  { x: 0, y: 6.75, z: -38.1, e: 0, min: 7 },
  { x: 0, y: 8.5, z: -40, e: 0, min: 7 },
  { x: 0, y: 28.7, z: -59, e: 0, min: 7 },
  { x: 0, y: 51, z: -80, e: 0, min: 7 },
  { x: 0, y: 56.6, z: -87, e: 0, min: 5 },
  { x: 0, y: 57.2, z: -92, e: 61.5 }, // Kuppe
  // 2. Absturz fast senkrecht in den Boden, unten im Tunnel nach rechts
  { x: 0, y: 52, z: -97, e: 61.5 },
  { x: 0, y: 30, z: -102, e: 61.5 },
  { x: 0, y: 5, z: -107, e: 61 },
  { x: 0, y: -10, z: -116, e: 60.5 },
  { x: 1, y: -19, z: -130, e: 60 },
  { x: 6, y: -22, z: -146, e: 59.5 },
  { x: 22, y: -23, z: -160, e: 59 },
  { x: 40, y: -23, z: -168, e: 59 },
  // 3. Lava-Höhle: durch die Westwand hinein, tief über den See, an der Südwand entlang, eine Kuppe, Bogen nach vorn
  // und durch die Nordwand hinaus. Drinnen bremst die Bahn auf etwa 70 km/h (sonst wäre die Höhle in drei Sekunden
  // vorbei und die Kurven zu eng), am Ausgang schiebt ein Antrieb wieder an.
  { x: 60, y: -26, z: -177, e: 50 },
  { x: 79, y: -35, z: -192, e: -3 },
  { x: 100, y: -37, z: -202, e: -5 },
  { x: 120, y: -30, z: -200, e: -1 },
  { x: 130, y: -22, z: -186, e: 2.2 },
  { x: 126, y: -16, z: -168, e: 2.2 }, // (seit Runde 49 etwas langsamer: hier drehte es sich mit 3,4 rad/s am schnellsten)
  { x: 115, y: -23, z: -159, e: 0 },
  { x: 110, y: -27, z: -147, e: -1 },
  { x: 111, y: -26, z: -136, e: 20 },
  { x: 115, y: -18, z: -124, e: 50 },
  // 4. hinauf (Portal), Airtime-Hügel nach vorn, Helix um das Hochhaus
  { x: 120, y: -6, z: -113, e: 54 },
  { x: 124, y: 3, z: -104, e: 53 },
  { x: 121, y: 14, z: -82, e: 52 },
  { x: 118, y: 7.5, z: -60, e: 50 },
  { x: 115, y: 19, z: -36, e: 49 },
  { x: 112, y: 24, z: -14, e: 48 },
  ...helixPunkte,
  // 5. Portal hinunter, Glasröhre unter Wasser in einem weiten Bogen, links wieder hinauf. Seit Runde 49 ohne Bremsen:
  // Energiehöhe = Höhe + WASSER_TEMPO, also überall gut 24 m/s (vorher fiel es unten auf 10 m/s)
  { x: 72, y: 3, z: 25, e: 3 + WASSER_TEMPO },
  { x: 60, y: -6, z: 31, e: -6 + WASSER_TEMPO },
  { x: 48, y: -12, z: 41, e: -12 + WASSER_TEMPO },
  { x: 32, y: -14.5, z: 52, e: -14.5 + WASSER_TEMPO },
  { x: 12, y: -15, z: 60, e: -15 + WASSER_TEMPO },
  { x: -10, y: -15, z: 59, e: -15 + WASSER_TEMPO },
  { x: -30, y: -14.5, z: 49, e: -14.5 + WASSER_TEMPO },
  { x: -50, y: -12, z: 40, e: -12 + WASSER_TEMPO },
  { x: -62, y: -6, z: 27, e: -6 + WASSER_TEMPO },
  { x: -68, y: 2, z: 12, e: 30 },
  // 6. zwischen den Hochhäusern nach hinten, Antrieb, Looping
  { x: -72, y: 9, z: -6, e: 31 },
  { x: -74, y: 15, z: -24, e: 31 },
  { x: -72, y: 10, z: -40, e: 31 },
  { x: -72, y: 3, z: -52, e: 50 },
  ...loopPunkte,
  // 7. hinunter in den Tunnel zur Weltraum-Halle, durch ihre Nordwand hinein; drinnen eine Runde um die Erde
  // (weltraumPunkte), alles schwerelos, gleichmäßig knapp 25 m/s
  { x: -89, y: 2.5, z: -82, e: 2.5 + WELTRAUM.tempo + 2 },
  { x: -96, y: -4, z: -95, e: -4 + WELTRAUM.tempo + 1 },
  { x: -105, y: -9.6, z: -105.5, e: -9.6 + WELTRAUM.tempo },
  { x: -112, y: -13.5, z: -114.5, e: -13.5 + WELTRAUM.tempo },
  { x: WELTRAUM.x + WELTRAUM.r, y: -14.6, z: -121, e: -14.6 + WELTRAUM.tempo },
  ...weltraumPunkte,
  // 8. Antrieb: durch die Südwand hinaus, Kehre nach Osten, Tunnel hinauf aufs freie Feld (hinter der Stadt)
  { x: -108, y: -32, z: -222, e: 6 },
  { x: -98, y: -27, z: -236, e: 14 },
  { x: -80, y: -18, z: -244, e: 24 },
  { x: -58, y: -6, z: -246, e: 36 },
  { x: -34, y: 6, z: -244, e: 44 },
  { x: -10, y: 14, z: -241, e: 47 },
  { x: 12, y: 18, z: -240, e: 47 },
  { x: 32, y: 18, z: -240, e: 47 },
  // 9. Schrauben-Serie: drei ganze Rollen hintereinander, je 68 m (gut 2 rad/s — mehr erlaubt der Test nicht). Sie
  // beginnen erst 28 m nach der Kehre: direkt dahinter kamen Schräglage und Rolle zusammen auf 3,4 rad/s.
  { x: 60, y: 18, z: -240, e: 47, rolle: 0 },
  { x: 128, y: 18, z: -240, e: 47, rolle: Math.PI * 2 },
  { x: 196, y: 18, z: -240, e: 47, rolle: Math.PI * 4 },
  { x: 264, y: 18, z: -240, e: 47, rolle: Math.PI * 6 },
  // 10. Antrieb hinauf an den Rand des Trichters, dann 2½ Runden an seiner Wand hinunter
  { x: 292, y: 28, z: -240, e: 58 },
  ...trichterPunkte,
  // 11. unter dem Trichter hinaus, über Hügel quer durch die Stadt zurück, Bremsstrecke hinter das Haus
  { x: 290, y: 7, z: -191, e: 29 },
  { x: 262, y: 20, z: -186, e: 40 },
  { x: 235, y: 11, z: -176, e: 40 },
  { x: 208, y: 21, z: -164, e: 41 },
  { x: 180, y: 12, z: -152, e: 41 },
  { x: 150, y: 19, z: -142, e: 40 },
  { x: 118, y: 13, z: -136, e: 38 },
  { x: 85, y: 15, z: -132, e: 36 },
  { x: 50, y: 13, z: -130, e: 33 },
  { x: 15, y: 14, z: -131, e: 30 },
  { x: -14, y: 14, z: -122, e: 27 },
  { x: -22, y: 14, z: -104, e: 24 },
  { x: -20, y: 15, z: -86, e: 20, min: 3 },
  { x: -16, y: 16, z: -62, e: 17, min: 3 },
  { x: -16, y: 16, z: -46, e: 16.5, min: 3 }, // Ende der Schiene
];
/** Tempo am Ende der Schiene (damit fliegt der Zug los) und Anfahren/Bremsen am Anfang und Ende (m/s²). */
const ENDE_V = 3;
const ANFAHREN = 0.9;
const BREMSEN = 2.2;
const DS = 0.5; // Abstand der Stützstellen in Metern

const weich = (t, a, b) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const sanft = (x) => x * x * (3 - 2 * x);
// kleine Vektorrechnung auf [x, y, z]
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** Drehung (Quaternion [x, y, z, w]) aus den drei Achsen des Zugs in der Welt: rechts, oben, hinten (= −vorn). */
function quatAusAchsen(r, o, h) {
  const [m00, m10, m20] = r;
  const [m01, m11, m21] = o;
  const [m02, m12, m22] = h;
  const spur = m00 + m11 + m22;
  let q;
  if (spur > 0) {
    const s = 0.5 / Math.sqrt(spur + 1);
    q = [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s];
  } else if (m00 > m11 && m00 > m22) {
    const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
    q = [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
  } else if (m11 > m22) {
    const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
    q = [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s];
  } else {
    const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
    q = [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
  }
  const l = Math.hypot(...q);
  return q.map((v) => v / l);
}
/** Kugelige Überblendung zweier Drehungen (auf dem kürzeren Weg). */
export function slerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const bb = d < 0 ? b.map((v) => -v) : b;
  d = Math.abs(d);
  if (d > 0.9995) {
    const q = a.map((v, i) => v + (bb[i] - v) * t);
    const l = Math.hypot(...q);
    return q.map((v) => v / l);
  }
  const w = Math.acos(Math.min(1, d));
  const s = Math.sin(w);
  const ka = Math.sin((1 - t) * w) / s;
  const kb = Math.sin(t * w) / s;
  return a.map((v, i) => v * ka + bb[i] * kb);
}
/** Einen Punkt [x, y, z] mit der Drehung q drehen. */
export function dreheVek(q, v) {
  const [x, y, z, w] = q;
  const u = [x, y, z];
  const t = mul(cross(u, v), 2);
  return add(add(v, mul(t, w)), cross(u, t));
}

/** Zentripetale Catmull-Rom-Kurve durch die Stützpunkte: Punkt im Abschnitt i (zwischen p[i] und p[i+1]) bei u ∈ [0, 1]. */
function catmull(p, i, u) {
  const p1 = p[i];
  const p2 = p[i + 1];
  const p0 = i > 0 ? p[i - 1] : sub(mul(p1, 2), p2);
  const p3 = i + 2 < p.length ? p[i + 2] : sub(mul(p2, 2), p1);
  const t0 = 0;
  const t1 = t0 + Math.sqrt(len(sub(p1, p0))) || 1e-4;
  const t2 = t1 + (Math.sqrt(len(sub(p2, p1))) || 1e-4);
  const t3 = t2 + (Math.sqrt(len(sub(p3, p2))) || 1e-4);
  const t = t1 + (t2 - t1) * u;
  const lerpT = (a, b, ta, tb) => add(mul(a, (tb - t) / (tb - ta)), mul(b, (t - ta) / (tb - ta)));
  const a1 = lerpT(p0, p1, t0, t1);
  const a2 = lerpT(p1, p2, t1, t2);
  const a3 = lerpT(p2, p3, t2, t3);
  const b1 = lerpT(a1, a2, t0, t2);
  const b2 = lerpT(a2, a3, t1, t3);
  return lerpT(b1, b2, t1, t2);
}

let gebaut = null;
/**
 * Die Strecke als Stützstellen alle DS Meter (einmal gerechnet, dann gemerkt):
 * { n, ds, lang, pos[i], vorn[i], oben[i], rechts[i], q[i], v[i] (m/s), t[i] (Sekunden ab Abfahrt vom Hub),
 *   loop[i], leicht[i] (0…1 schwerelos), schieneAb (Index, ab dem die Schiene liegt), dauer (Sekunden auf der Strecke) }
 */
export function strecke() {
  if (gebaut) return gebaut;
  const p = STRECKE.map((k) => [k.x, k.y, k.z]);
  // fein abtasten, dann auf gleiche Abstände bringen
  const fein = [];
  const feinK = []; // Abschnitt (Index des Stützpunkts davor) und Anteil darin
  for (let i = 0; i < p.length - 1; i += 1) {
    const schritte = Math.max(8, Math.ceil(len(sub(p[i + 1], p[i])) * 4));
    for (let k = 0; k < schritte; k += 1) {
      fein.push(catmull(p, i, k / schritte));
      feinK.push(i + k / schritte);
    }
  }
  fein.push(p[p.length - 1]);
  feinK.push(p.length - 1);
  const bogen = [0];
  for (let i = 1; i < fein.length; i += 1) bogen.push(bogen[i - 1] + len(sub(fein[i], fein[i - 1])));
  const lang = bogen[bogen.length - 1];
  const n = Math.floor(lang / DS) + 1;
  const pos = [];
  const abschnitt = [];
  let j = 0;
  for (let i = 0; i < n; i += 1) {
    const s = Math.min(lang, i * DS);
    while (j < bogen.length - 2 && bogen[j + 1] < s) j += 1;
    const f = (s - bogen[j]) / (bogen[j + 1] - bogen[j] || 1);
    pos.push(add(fein[j], mul(sub(fein[j + 1], fein[j]), f)));
    abschnitt.push(feinK[j] + (feinK[j + 1] - feinK[j]) * f);
  }
  const wert = (feld, a, standard) => {
    const i = Math.min(STRECKE.length - 2, Math.floor(a));
    const f = a - i;
    const va = STRECKE[i][feld] ?? standard;
    const vb = STRECKE[i + 1][feld] ?? standard;
    return va + (vb - va) * f;
  };
  // (nur zwischen zwei Punkten, die beide eine Angabe haben — danach fällt es nicht zurück)
  const beide = (feld, a) => {
    const i = Math.min(STRECKE.length - 2, Math.floor(a));
    const va = STRECKE[i][feld];
    const vb = STRECKE[i + 1][feld];
    if (va === undefined || vb === undefined) return null;
    return typeof va === "number" ? va + (vb - va) * (a - i) : va;
  };
  const imLoop = abschnitt.map((a) => {
    const i = Math.min(STRECKE.length - 2, Math.floor(a));
    return !!(STRECKE[i].loop || STRECKE[i + 1].loop);
  });
  // Richtung
  const vorn = pos.map((_, i) => norm(sub(pos[Math.min(n - 1, i + 1)], pos[Math.max(0, i - 1)])));
  // „oben“: mitgeführt und zur Senkrechten gezogen — im Looping zeigt es zu seiner Achse (längs x). Nur mitgeführt
  // (wie zuerst gebaut) kippte es durch den seitlichen Versatz des Loopings um 30° zur Seite und ruckte am Ausgang.
  // (Beim fast senkrechten Absturz zeigt „oben“ weiter nach vorn-oben: zur Senkrechten gezogen wird nur, solange die
  // Fahrtrichtung nicht selbst fast senkrecht ist.)
  const oben0 = [];
  let o = [0, 1, 0];
  for (let i = 0; i < n; i += 1) {
    const T = vorn[i];
    o = norm(sub(o, mul(T, dot(o, T))));
    if (imLoop[i]) {
      const zuAchse = [0, LOOP.y - pos[i][1], LOOP.z - pos[i][2]];
      o = norm(sub(zuAchse, mul(T, dot(zuAchse, T))));
    } else {
      const g = sub([0, 1, 0], mul(T, T[1]));
      if (len(g) > 0.2) o = norm(add(mul(o, 0.8), mul(norm(g), 0.2)));
      o = norm(sub(o, mul(T, dot(o, T))));
    }
    oben0.push(o);
  }
  // Tempo: aus der Energiehöhe, mit Mindesttempo, sanftem Anfahren und Bremsen auf das Tempo am Ende der Schiene
  const v = pos.map((q, i) => {
    const e = wert("e", abschnitt[i], 0);
    const min = wert("min", abschnitt[i], 2.5);
    const s = i * DS;
    const roh = Math.max(min, Math.sqrt(2 * G * Math.max(0, e - q[1])));
    // (sanft anfahren nur auf den ersten Metern — vorher galt die Grenze überall und hielt den Absturz bei 66 km/h)
    const anfahren = s < 60 ? Math.sqrt(2 * ANFAHREN * s) + 0.05 : Infinity;
    return Math.max(0.05, Math.min(roh, anfahren, Math.sqrt(ENDE_V * ENDE_V + 2 * BREMSEN * Math.max(0, lang - s))));
  });
  // Schräglage in Kurven (wie bei einer echten Bahn zur Kurveninnenseite), geglättet — nicht im Looping und nicht im
  // Saal; in den Röhren auch (sie sind rund, es sieht dort nach Tempo aus)
  const roh = pos.map((_, i) => {
    if (imLoop[i] || i < 2 || i > n - 3) return 0;
    const k = mul(sub(vorn[i + 1], vorn[i - 1]), 1 / (2 * DS));
    const seite = cross(vorn[i], oben0[i]);
    // (im Trichter bis 66° — die Wand des Kegels steht 62° steil)
    const grenze = beide("steil", abschnitt[i]) ? 1.15 : 0.9;
    return Math.max(-grenze, Math.min(grenze, Math.atan2(v[i] * v[i] * dot(k, seite), G)));
  });
  const BREIT = 24; // ±12 m
  const glatt = (feld) =>
    feld.map((_, i) => {
      let s = 0;
      let z = 0;
      for (let k = -BREIT; k <= BREIT; k += 1) {
        const m = i + k;
        if (m < 0 || m >= n) continue;
        s += feld[m];
        z += 1;
      }
      return s / z;
    });
  const neigung = glatt(roh);
  // Rolle (Weltraum): Drehung um die Fahrtrichtung, dazu
  const rolle = abschnitt.map((a) => beide("rolle", a) || 0);
  // schwerelos: zwischen zwei Punkten mit „leicht“, weich ein- und ausgeblendet (±15 m)
  const leicht = glatt(glatt(abschnitt.map((a) => (beide("leicht", a) ? 1 : 0))).map((x) => Math.min(1, x * 1.4)));
  // Drehung des Zugs um seine eigene Hochachse (Trichter) — nur der Zug dreht sich, die Schiene nicht
  const dreh = abschnitt.map((a) => beide("dreh", a) || 0);
  const oben = [];
  const rechts = [];
  const q = [];
  for (let i = 0; i < n; i += 1) {
    const T = vorn[i];
    const s0 = cross(T, oben0[i]);
    const b = neigung[i] + rolle[i];
    const U = norm(add(mul(oben0[i], Math.cos(b)), mul(s0, Math.sin(b))));
    const R = norm(cross(T, U));
    oben.push(U);
    rechts.push(R);
    const d = dreh[i];
    const Td = d ? add(mul(T, Math.cos(d)), mul(R, Math.sin(d))) : T;
    const Rd = d ? sub(mul(R, Math.cos(d)), mul(T, Math.sin(d))) : R;
    q.push(quatAusAchsen(Rd, U, mul(Td, -1)));
  }
  const t = [0];
  for (let i = 1; i < n; i += 1) t.push(t[i - 1] + DS / ((v[i - 1] + v[i]) / 2));
  // (aufgesetzt wird, wo die Schiene aus dem Boden kommt — seit Runde 49 liegt sie 2,2 m unter der Fläche)
  let schieneAb = Math.round(len(sub(p[2], p[0])) / DS);
  while (schieneAb < n - 1 && pos[schieneAb][1] - SCHIENE_TIEF * oben[schieneAb][1] < STADT_BODEN) schieneAb += 1;
  gebaut = { n, ds: DS, lang, pos, vorn, oben, rechts, q, v, t, loop: imLoop, leicht, schieneAb, dauer: t[n - 1] };
  return gebaut;
}

/** Sekunde ab Start, in der der Zug die Schiene verlässt (und zum Rückflug abhebt), und in der er zu sinken beginnt. */
export function bahnZeiten() {
  const st = strecke();
  const fahrtEnde = BAHN.heben[1] + st.dauer;
  const sinkAb = fahrtEnde + BAHN.schweben;
  // das Tor schließt, sobald der Zug ganz draußen ist (hinterste Kante 1 m hinter der Wand) und noch etwas Zeit vergangen ist
  let i = 0;
  while (i < st.n - 1 && st.pos[i][2] > -14 - ZUG_MASS.lang - 1) i += 1;
  const torZu = BAHN.heben[1] + st.t[i] + TOR.zuNach;
  return { fahrtEnde, sinkAb, landung: sinkAb + BAHN.sinken, ende: sinkAb + BAHN.ende, torZu };
}

/** Lage auf der Strecke nach `tf` Sekunden Fahrt (ab dem Hub). → { i, f, s } (Stützstelle, Anteil zur nächsten, Meter) */
function aufStrecke(tf) {
  const st = strecke();
  if (tf <= 0) return { i: 0, f: 0, s: 0 };
  if (tf >= st.dauer) return { i: st.n - 1, f: 0, s: st.lang };
  let lo = 0;
  let hi = st.n - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (st.t[m] <= tf) lo = m;
    else hi = m;
  }
  const f = (tf - st.t[lo]) / (st.t[hi] - st.t[lo] || 1);
  return { i: lo, f, s: (lo + f) * st.ds };
}

const RUHE_Q = [0, 0, 0, 1];
/**
 * Stand der Fahrt zur Sekunde `sek` seit dem Start (null, wenn nichts läuft). →
 * {
 *   sek, pos: [x, y, z] (Drehpunkt in der Welt), q: Drehung des Zugs,
 *   tor: 0…1 wie weit LED-Wand und Tor oben sind, luke: 0…1 wie weit die Dachluke offen ist,
 *   gesperrt: der Rand der Plattformen ist eine Grenze, gelaender: 0…1, zaehler: Sekunden bis zum Abheben (sonst null),
 *   schirm: 0…1 wie weit die Leinwand hinter dem DJ ausgefahren sein soll (erst, wenn der Zug ganz aus dem Tor ist),
 *   duesen: 0…1 wie stark die Düsen unter dem Zug brennen, unterwegs: nicht in Ruhelage,
 *   s: Meter auf der Schiene (null davor und danach), v: Tempo in m/s, tief: unter der Erde,
 *   halle: Name der Halle, in der der Zug gerade ist (oder null), wasser: in der Glasröhre,
 *   schwerelos: 0…1 (Weltraum — die Fahrgäste schweben)
 * }
 */
export function bahnStand(sek) {
  if (!Number.isFinite(sek) || sek < 0) return null;
  const st = strecke();
  const z = bahnZeiten();
  if (sek >= z.ende) return null;
  const [h0, h1] = BAHN.heben;
  let pos = [ZUG.x, 0, ZUG.z];
  let q = RUHE_Q;
  let s = null;
  let v = 0;
  let duesen = 0;
  let schwerelos = 0;
  if (sek >= h0 && sek < h1) {
    pos = [ZUG.x, BAHN.hub * weich(sek, h0, h1), ZUG.z];
    duesen = 1;
  } else if (sek >= h1 && sek < z.fahrtEnde) {
    const a = aufStrecke(sek - h1);
    const i2 = Math.min(st.n - 1, a.i + 1);
    pos = add(st.pos[a.i], mul(sub(st.pos[i2], st.pos[a.i]), a.f));
    q = slerp(st.q[a.i], st.q[i2], a.f);
    s = a.s;
    v = st.v[a.i];
    schwerelos = st.leicht[a.i] + (st.leicht[i2] - st.leicht[a.i]) * a.f;
    // auf den Düsen, bis der Zug auf der Schiene sitzt
    duesen = 1 - Math.max(0, Math.min(1, (a.i - st.schieneAb + 4) / 6));
  } else if (sek >= z.fahrtEnde && sek < z.sinkAb) {
    // Rückflug: Hermite-Bogen vom Ende der Schiene (mit seinem Tempo) zum Punkt über der Luke, dabei umdrehen
    const u = (sek - z.fahrtEnde) / BAHN.schweben;
    const p0 = st.pos[st.n - 1];
    const m0 = mul(st.vorn[st.n - 1], ENDE_V * BAHN.schweben);
    const p1 = [BAHN.ankunft.x, BAHN.ankunft.y, BAHN.ankunft.z];
    const h00 = 2 * u ** 3 - 3 * u ** 2 + 1;
    const h10 = u ** 3 - 2 * u ** 2 + u;
    const h01 = -2 * u ** 3 + 3 * u ** 2;
    pos = add(add(mul(p0, h00), mul(m0, h10)), mul(p1, h01));
    q = slerp(st.q[st.n - 1], RUHE_Q, sanft(Math.max(0, Math.min(1, (u - 0.1) / 0.8))));
    duesen = 1;
  } else if (sek >= z.sinkAb && sek < z.landung) {
    pos = [ZUG.x, BAHN.ankunft.y * (1 - weich(sek, z.sinkAb, z.landung)), ZUG.z];
    duesen = 1;
  }
  const torAuf = weich(sek, ...BAHN.torAuf);
  const torZu = weich(sek, z.torZu, z.torZu + 6);
  const lukeAuf = weich(sek, z.fahrtEnde, z.fahrtEnde + 6.5);
  const lukeZu = weich(sek, z.sinkAb + BAHN.dachZu[0], z.sinkAb + BAHN.dachZu[1]);
  const gelaender = Math.min(weich(sek, h0 - 1, h0), 1 - weich(sek, z.landung, z.landung + 1));
  // Leinwand hinter dem DJ (seit Runde 47, Nutzer: „die Tafel, die bei Dach und Keller ausfährt, auch für Achterbahn“):
  // erst, wenn der Zug ganz draußen ist — sie ragt 6,7 m über den Boden, das Tor ist 5,6 m hoch. Unterwegs passt sie
  // durch alle Röhren (höchstens 7,6 m von deren Mitte, Halbmesser 8) und an den Hochhäusern vorbei (Prüfung in
  // __tests__/runde47.test.js); nach der Landung versinkt sie wieder wie bei „Dach auf“.
  const draussen = z.torZu - TOR.zuNach;
  const schirm = Math.min(weich(sek, draussen, draussen + 3), 1 - weich(sek, z.landung, z.landung + 1));
  const unten = pos[1] < -1;
  const halle = unten ? halleBei(pos)?.name || null : null;
  return {
    sek,
    pos,
    q,
    tor: Math.min(torAuf, 1 - torZu),
    luke: Math.min(lukeAuf, 1 - lukeZu),
    gesperrt: sek >= h0 && sek < z.landung,
    gelaender,
    schirm,
    zaehler: sek < h0 ? h0 - sek : null,
    duesen,
    unterwegs: sek >= h0 && sek < z.landung,
    s,
    v,
    tief: unten,
    halle,
    wasser: halle === "wasser" && pos[0] > WASSER.x0 + 4 && pos[0] < WASSER.x1 - 4 && pos[1] < -13,
    schwerelos,
  };
}

/** Wie lange das ganze Event dauert (Sekunden) und wann das Sinken beginnt — der Server braucht beides (BAHN_*_MS). */
export function bahnDauer() {
  const z = bahnZeiten();
  return { gesamt: z.ende, runter: z.sinkAb };
}

/**
 * Matrix (16 Zahlen, Spalten zuerst wie three.js Matrix4.elements), die einen Punkt des ruhenden Zugs (Saal-
 * Koordinaten) dorthin bringt, wo er gerade ist: verschieben auf pos · drehen um q · Drehpunkt ZUG zurück.
 */
export function zugMatrix(stand, aus = new Array(16)) {
  const [x, y, z, w] = stand.q;
  const x2 = x + x;
  const y2 = y + y;
  const z2 = z + z;
  const xx = x * x2;
  const xy = x * y2;
  const xz = x * z2;
  const yy = y * y2;
  const yz = y * z2;
  const zz = z * z2;
  const wx = w * x2;
  const wy = w * y2;
  const wz = w * z2;
  const r = [1 - (yy + zz), xy + wz, xz - wy, xy - wz, 1 - (xx + zz), yz + wx, xz + wy, yz - wx, 1 - (xx + yy)];
  const c = [ZUG.x, 0, ZUG.z];
  // t = pos − R·c
  const rc = [r[0] * c[0] + r[3] * c[1] + r[6] * c[2], r[1] * c[0] + r[4] * c[1] + r[7] * c[2], r[2] * c[0] + r[5] * c[1] + r[8] * c[2]];
  aus[0] = r[0];
  aus[1] = r[1];
  aus[2] = r[2];
  aus[3] = 0;
  aus[4] = r[3];
  aus[5] = r[4];
  aus[6] = r[5];
  aus[7] = 0;
  aus[8] = r[6];
  aus[9] = r[7];
  aus[10] = r[8];
  aus[11] = 0;
  aus[12] = stand.pos[0] - rc[0];
  aus[13] = stand.pos[1] - rc[1];
  aus[14] = stand.pos[2] - rc[2];
  aus[15] = 1;
  return aus;
}

/**
 * Abschnitte mit Röhre (unter der Erde): von wo bis wo (Index der Stützstelle) und ob sie aus Glas ist. Die Röhre
 * beginnt am Portal, sobald der Drehpunkt unter PORTAL_Y sinkt, und endet, wo er wieder darüber steigt — oder an der
 * Wand einer offenen Halle (Lava, Weltraum: dort fährt der Zug ohne Röhre).
 */
export const PORTAL_Y = 2;
const offeneHalle = (p) => {
  const h = halleBei(p);
  return !!h && h.name !== "wasser";
};
export function roehrenStuecke() {
  const st = strecke();
  const aus = [];
  let von = null;
  let glas = null;
  const istGlas = (p) => p[1] < -13 && p[0] > WASSER.x0 + 2 && p[0] < WASSER.x1 - 2 && p[2] > WASSER.z0 + 2 && p[2] < WASSER.z1 - 2;
  for (let i = 0; i < st.n; i += 1) {
    const drin = st.pos[i][1] < PORTAL_Y && i > st.schieneAb + 20 && !offeneHalle(st.pos[i]);
    const g = drin && istGlas(st.pos[i]);
    if (drin && von === null) {
      von = i;
      glas = g;
    } else if (von !== null && (!drin || g !== glas)) {
      aus.push({ von, bis: drin ? i : i - 1, glas });
      von = drin ? i : null;
      glas = g;
    }
  }
  if (von !== null) aus.push({ von, bis: st.n - 1, glas });
  return aus;
}

/**
 * Löcher im Boden der Stadt an den Portalen: wo die Röhre den Boden schneidet — etwas größer als sie (war es kleiner,
 * ragte ein Streifen Boden in die Röhre: in ihr lagen zwei dunkle Linien). → [[[x, z], …], …]
 */
export function portalLoecher() {
  const st = strecke();
  const r = ROEHRE.r + 0.15;
  const loecher = [];
  for (const stueck of roehrenStuecke()) {
    if (stueck.glas) continue;
    // nur die Enden der Röhre, die an die Oberfläche reichen
    for (const richtung of [1, -1]) {
      const start = richtung === 1 ? stueck.von : stueck.bis;
      if (st.pos[start][1] < -3) continue;
      const links = [];
      const rechtsP = [];
      for (let i = start; i >= stueck.von && i <= stueck.bis; i += richtung) {
        const c = add(st.pos[i], mul(st.oben[i], ROEHRE.mitte));
        const U = st.oben[i];
        const R = st.rechts[i];
        // Kreis c + r(cos φ · R + sin φ · U) schneidet y = STADT_BODEN
        const ry = R[1];
        const uy = U[1];
        const a = Math.hypot(ry, uy);
        if (a < 1e-6) continue; // (die Röhre liegt hier flach in der Ebene des Bodens — kommt nicht vor)
        const k = (STADT_BODEN - c[1]) / (r * a);
        if (k >= 1) break; // die Röhre liegt ganz unter dem Boden
        if (k <= -1) continue; // die Röhre liegt ganz darüber
        const basis = Math.atan2(uy, ry);
        const w = Math.acos(k);
        for (const [phi, liste] of [[basis - w, rechtsP], [basis + w, links]]) {
          const pt = add(c, add(mul(R, r * Math.cos(phi)), mul(U, r * Math.sin(phi))));
          liste.push([pt[0], pt[2]]);
        }
      }
      if (links.length > 2) loecher.push([...links, ...rechtsP.reverse()]);
    }
  }
  return loecher;
}

/**
 * Löcher in den Wänden der Hallen, durch die die Röhre hineinführt: wo ihre Oberfläche (etwas weiter) die Wand
 * schneidet. Die Hallen sind undurchsichtig — so verdecken sie alles über der Erde, und nur durch diese Löcher geht der
 * Blick weiter in die Röhre. → [{ halle, achse: "x" | "z", wert, punkte: [[a, y], …] }] (a: z bei Wänden quer zu x,
 * x bei Wänden quer zu z)
 */
export function hallenLoecher() {
  const st = strecke();
  const r = ROEHRE.r + 0.1;
  const aus = [];
  const flaeche = (i, phi) => add(st.pos[i], add(mul(st.rechts[i], r * Math.cos(phi)), mul(st.oben[i], ROEHRE.mitte + r * Math.sin(phi))));
  for (const h of HALLEN) {
    for (const [achse, wert] of [["x", h.x0], ["x", h.x1], ["z", h.z0], ["z", h.z1]]) {
      const k0 = achse === "x" ? 0 : 2;
      const quer = achse === "x" ? 2 : 0;
      const [q0, q1] = achse === "x" ? [h.z0, h.z1] : [h.x0, h.x1];
      // jede Stelle, an der die Strecke (unter der Erde) diese Wand innerhalb ihrer Fläche kreuzt
      for (let i = 1; i < st.n; i += 1) {
        const a = st.pos[i - 1];
        const b = st.pos[i];
        if ((a[k0] - wert) * (b[k0] - wert) > 0 || b[1] > h.oben - 1 || b[quer] < q0 || b[quer] > q1) continue;
        const punkte = [];
        for (let j = 0; j < 48; j += 1) {
          const phi = (j / 48) * Math.PI * 2;
          let alt = null;
          for (let m = Math.max(0, i - 120); m < Math.min(st.n, i + 120); m += 1) {
            const p = flaeche(m, phi);
            if (alt && (alt[k0] - wert) * (p[k0] - wert) <= 0) {
              const f = (wert - alt[k0]) / (p[k0] - alt[k0] || 1e-9);
              punkte.push([alt[quer] + (p[quer] - alt[quer]) * f, alt[1] + (p[1] - alt[1]) * f]);
              break;
            }
            alt = p;
          }
        }
        aus.push({ halle: h.name, achse, wert, punkte, i });
      }
    }
  }
  return aus;
}
/** (alter Name: die Löcher der Unterwasser-Halle in ihren Seitenwänden) */
export const wasserLoecher = () => hallenLoecher().filter((l) => l.halle === "wasser" && l.achse === "x").map((l) => ({ x: l.wert, punkte: l.punkte }));

/**
 * Hochhäuser an der Strecke („um die Gebäude“): so gesetzt, dass der Zug knapp daran vorbeifährt. Die Stadt
 * (scene/dach.js) setzt sie zuerst und lässt sonst entlang der Schiene eine Gasse frei. { x, z, b, t, h }
 */
export const HOCHHAEUSER = [
  { x: -57, z: -12, b: 10, t: 11, h: 52 }, // (bis Runde 37 bei −52/2 — dort ist jetzt der Hof)
  { x: -93, z: -12, b: 13, t: 13, h: 68 },
  { x: -55, z: -28, b: 10, t: 11, h: 40 },
  { x: -94, z: 18, b: 11, t: 10, h: 38 },
  { x: -104, z: -62, b: 14, t: 14, h: 74 },
  { x: 90, z: 6, b: 12, t: 13, h: 60 }, // die Helix führt um dieses Haus
  { x: 98, z: -62, b: 12, t: 12, h: 48 }, // neben den Airtime-Hügeln
  { x: 140, z: -36, b: 11, t: 12, h: 42 },
  { x: 22, z: -78, b: 12, t: 12, h: 66 }, // neben dem Kettenlift
  { x: -22, z: -138, b: 11, t: 11, h: 44 },
];

let gasse = null;
/** Ist an (x, z) mit `rand` Metern Platz zur oberirdischen Strecke? (für die Häuser der Stadt) */
export function bahnFrei(x, z, rand) {
  if (!gasse) {
    const st = strecke();
    gasse = [];
    for (let i = st.schieneAb; i < st.n; i += 8) if (st.pos[i][1] > -9) gasse.push(st.pos[i][0], st.pos[i][2]);
  }
  const grenze = (ZUG_MASS.breit + 2 + rand) ** 2;
  for (let k = 0; k < gasse.length; k += 2) {
    const dx = gasse[k] - x;
    const dz = gasse[k + 1] - z;
    if (dx * dx + dz * dz < grenze) return false;
  }
  return true;
}

/**
 * Hülle des Zugs in Saal-Koordinaten (seit Runde 49): die Plattformen samt Fahrgestell darunter und Leuten darauf, dazu
 * die Leinwand hinter dem DJ (scene/technik.js SCHIRM, bis 6,9 m). Was hier hineinragt, fährt der Zug durch.
 */
export const ZUG_HUELLE = [
  { x0: -ZUG_MASS.breit, x1: ZUG_MASS.breit, y0: -0.85, y1: 2.6, z0: ZUG.z - ZUG_MASS.lang, z1: ZUG.z + ZUG_MASS.lang },
  { x0: -5.2, x1: 5.2, y0: 0, y1: 6.9, z0: -13.3, z1: -11.9 },
];
/** Strecke a→b (Weltkoordinaten) gegen die Hülle des Zugs im Stand `stand` (mit `r` Metern Dicke)? */
function kreuztZug(stand, a, b, r) {
  const m = zugMatrix(stand);
  // starr: zurück in Saal-Koordinaten mit der transponierten Drehung
  const lokal = (p) => {
    const d = [p[0] - m[12], p[1] - m[13], p[2] - m[14]];
    return [m[0] * d[0] + m[1] * d[1] + m[2] * d[2], m[4] * d[0] + m[5] * d[1] + m[6] * d[2], m[8] * d[0] + m[9] * d[1] + m[10] * d[2]];
  };
  const la = lokal(a);
  const lb = lokal(b);
  return ZUG_HUELLE.some((k) => {
    const lo = [k.x0 - r, k.y0 - r, k.z0 - r];
    const hi = [k.x1 + r, k.y1 + r, k.z1 + r];
    let t0 = 0;
    let t1 = 1;
    for (let d = 0; d < 3; d += 1) {
      const v = lb[d] - la[d];
      if (Math.abs(v) < 1e-9) {
        if (la[d] < lo[d] || la[d] > hi[d]) return false;
        continue;
      }
      let ta = (lo[d] - la[d]) / v;
      let tb = (hi[d] - la[d]) / v;
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta);
      t1 = Math.min(t1, tb);
      if (t0 > t1) return false;
    }
    return true;
  });
}
/** Fährt der Zug irgendwann durch die Strecke a→b (Dicke r)? Geprüft an jeder Stützstelle der Schiene. */
export function zugKreuzt(a, b, r) {
  const st = strecke();
  const nah = 18 + r;
  const lo = [Math.min(a[0], b[0]) - nah, Math.min(a[1], b[1]) - nah, Math.min(a[2], b[2]) - nah];
  const hi = [Math.max(a[0], b[0]) + nah, Math.max(a[1], b[1]) + nah, Math.max(a[2], b[2]) + nah];
  for (let i = st.schieneAb; i < st.n; i += 1) {
    const P = st.pos[i];
    if (P[0] < lo[0] || P[0] > hi[0] || P[1] < lo[1] || P[1] > hi[1] || P[2] < lo[2] || P[2] > hi[2]) continue;
    if (kreuztZug({ pos: P, q: st.q[i] }, a, b, r)) return true;
  }
  return false;
}

let stuetzenListe = null;
/**
 * Stützen der Schiene (seit Runde 49 hier statt in scene/achterbahn3d.js, Nutzer: „man fährt oft durch die Balken“):
 * über der Erde senkrecht vom Holm bis zum Boden der Stadt, in der Lava-Höhle Pfeiler im See, unter der Glasröhre
 * Pfeiler im Sand, dazu die Beine des Trichters (schräg nach außen). Jede, durch die der Zug irgendwann fahren würde,
 * fällt weg — etwa die unter der Zufahrt der Helix, durch die die untere Windung führte. Im Trichter trägt die Wand die
 * Schiene (dort keine Stützen). → [{ a: [x, y, z] unten, b: [x, y, z] oben, r, art }]
 */
export function stuetzen() {
  if (stuetzenListe) return stuetzenListe;
  const st = strecke();
  const fuss = -SCHIENE_TIEF - 0.86; // Unterkante des Holms
  const T = TRICHTER;
  const imTrichter = (x, z) => Math.hypot(x - T.x, z - T.z) < trichterR(T.oben) + T.abstand + 3;
  const roehren = roehrenStuecke();
  const inRoehre = (i) => roehren.some((r) => i >= r.von && i <= r.bis);
  let ab = 0;
  while (ab < st.n - 1 && st.pos[ab][2] > -14 - 1.4) ab += 1;
  const roh = [];
  for (let i = Math.max(ab, st.schieneAb) + 6; i < st.n; i += 14) {
    const U = st.oben[i];
    const P = st.pos[i];
    const oben = P[1] + U[1] * fuss;
    if (inRoehre(i) || U[1] <= 0.75 || oben <= STADT_BODEN + 0.4) continue;
    const x = P[0] + U[0] * fuss;
    const z = P[2] + U[2] * fuss;
    if (imTrichter(x, z)) continue;
    roh.push({ a: [x, STADT_BODEN, z], b: [x, oben, z], r: 0.34, art: "stuetze" });
  }
  const lavaH = HALLEN.find((h) => h.name === "lava");
  for (let i = ab + 6; i < st.n; i += 16) {
    const P = st.pos[i];
    if (!(P[0] > lavaH.x0 + 1 && P[0] < lavaH.x1 - 1 && P[2] > lavaH.z0 + 1 && P[2] < lavaH.z1 - 1 && P[1] < lavaH.oben - 1)) continue;
    const U = st.oben[i];
    const oben = P[1] + U[1] * fuss;
    if (U[1] < 0.75 || oben - lavaH.grund < 1) continue;
    const x = P[0] + U[0] * fuss;
    const z = P[2] + U[2] * fuss;
    roh.push({ a: [x, lavaH.grund - 0.4, z], b: [x, oben, z], r: 0.55, art: "lava" });
  }
  for (const r of roehren) {
    if (!r.glas) continue;
    for (let i = r.von + 10; i < r.bis - 10; i += 24) {
      const P = st.pos[i];
      const unten = P[1] + ROEHRE.mitte - ROEHRE.r - 0.1;
      if (unten - WASSER.grund < 0.3) continue;
      roh.push({ a: [P[0], WASSER.grund - 0.5, P[2]], b: [P[0], unten, P[2]], r: 0.6, art: "glas" });
    }
  }
  // Beine des Trichters: vom unteren Rand der Wand schräg nach außen zum Boden (alle 30°, wo der Zug Platz lässt)
  const ru = trichterR(T.wandUnten) + T.abstand + 0.3;
  for (let grad = 15; grad < 360; grad += 30) {
    const w = (grad * Math.PI) / 180;
    const c = Math.cos(w);
    const s = Math.sin(w);
    roh.push({ a: [T.x + c * (ru + 6), STADT_BODEN, T.z + s * (ru + 6)], b: [T.x + c * ru, T.wandUnten, T.z + s * ru], r: 0.45, art: "bein" });
  }
  stuetzenListe = roh.filter((s) => !zugKreuzt(s.a, s.b, s.r));
  return stuetzenListe;
}
