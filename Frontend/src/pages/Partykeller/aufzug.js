// aufzug.js — der Aufzug (Runde 59: er fährt wirklich; Runde 60 neu: man LÄUFT selbst hinein und hinaus).
//
// Nutzer am 1.12.2026: „Fahrstuhl ist immer noch komisch (sollte er sich nicht öffnen, wodurch man rein kann) und dann
// schließen und öffnen statt wieder teleportieren in den Fahrstuhl“. Bis dahin stand die Kabine als eigener Raum 700 m
// entfernt, und wer fuhr, wurde hinein- und am Ziel wieder hinausgestellt. Jetzt:
//   E an der Tür ruft die Kabine → die Tür geht AUF → man läuft hinein → E in der Kabine: Etage wählen → Tür zu, Fahrt,
//   Tür auf → man läuft hinaus. Wer nicht in der Kabine steht, fährt nicht mit.
// An jedem Halt (Saal, Dachterrasse, Untergeschoss) gibt es hinter der Tür denselben begehbaren Kabinenraum
// (AUFZUG_KABINE). Es gibt nur EINE Kabine: Sie steht dort, wo `wo` sagt. Während der Fahrt ist die Tür zu — in dem
// Moment werden die Mitfahrenden von der Kabine der einen Etage an dieselbe Stelle der Kabine der anderen gesetzt
// (gleiche Lage relativ zur Tür, Blick mitgedreht). Weil der Raum derselbe ist und die Tür zu, ändert sich im Bild
// nichts; draußen sieht man es nicht (geschlossener Kasten). Erst die Tür öffnet den Blick auf die neue Etage.
//
// Der Stand Z kommt vom Server (pk:partyfx aufzug { z } und im Saalstand), alle Zeiten sind Serverzeit (ms):
//   { wo, offen: { ab, bis } | null, fahrt: { ab, zu, los, an, von, nach, leute | null, stecken, offenAb? } | null, rev }
//   offen: die Tür an der Etage `wo` geht ab `ab` auf (auf s), bleibt offen und geht ab `bis` wieder zu (zu s).
//   fahrt: ab `ab` schließt die Tür (zu ms; 0 = sie war schon zu), bei `los` fährt die Kabine ab — der Server sieht nach,
//          wer drin steht (`leute`, bis dahin null) —, bei `an` ist sie da und die Tür geht auf.
// Jeder Browser rechnet Tür und Fahrt aus der Zeit (kein Ortsstrom für die Kabine).
//
// GEHEIMNIS (nirgends erklärt, nie ins Update-Log): Fahren fünf oder mehr mit, ruckelt die Kabine und bleibt zwischen
// zwei Etagen stecken (stecken.ms), das Licht flackert; der rote Knopf (E) ist der Notruf und antwortet mit Text.
//
// Rein, ohne three.js. Werte wie im Server (Backend/partykeller/aufzug.js — der Test aufzug.test.js vergleicht).

/** Höhe des Bodens je Etage (Ebene: 0 Saal, 3 Dachterrasse, 4 Untergeschoss; ../ebenen.js EBENE). */
export const ETAGE_HOCH = { 0: 0, 3: 9.82, 4: -4.2 };
/**
 * zu/auf: so lange schließt bzw. öffnet die Tür (s); tempo: m/s im Schacht; offenMs: so lange bleibt die Tür offen,
 * bevor sie von selbst zugeht (steht jemand drin, bleibt sie offen); max: so viele fahren höchstens mit; stecken: ab so
 * vielen Leuten, bei welchem Anteil der Strecke, wie lange, und so lange hält es danach (ms).
 */
export const AUFZUG_FAHRT = { zu: 1.2, auf: 1.0, tempo: 2.2, offenMs: 7000, max: 8, stecken: { ab: 5, anteil: 0.45, ms: 20000, pauseMs: 600000 } };
/**
 * Der Kabinenraum (innen): b breit, t tief, h hoch; tuer/tuerH: Öffnung der Tür; wand: Dicke der Schachtwand.
 * (Unter die 2,9-m-Decke des Untergeschosses muss er passen; die Blobs sind 2,6 m groß, Augenhöhe 2,25 m.)
 */
export const AUFZUG_KABINE = { b: 2.4, t: 3.2, h: 2.72, tuer: 1.6, tuerH: 2.5, wand: 0.12 };
/**
 * Die drei Halte: x/z = Mitte der Türschwelle, w = Richtung in die Kabine hinein (sin w, cos w) — im Saal und auf dem
 * Dach geht es nach +x (die Kabine steht in der Ecke vorn rechts, die Tür schaut in den Raum), im Untergeschoss auch
 * (seit Runde 62: in der rechten Stirnwand der Lobby).
 */
export const AUFZUG_HALTE = {
  0: { x: 16.5, z: 12.6, w: Math.PI / 2 },
  3: { x: 15.9, z: 11.85, w: Math.PI / 2 }, // (das Geländer hinten am Deck, z 13,1, liegt so in der Schachtwand)
  // (Runde 62, Nutzer 2.12.2026: „momentan steht man fast in Raum 1 drin, wenn man aus dem Aufzug kommt“ — bis dahin
  // stand der Schacht in der Ecke der Lobby, Tür zur Kabinenwand (x 17,5 / z 12,95, w 0), 2,5 m vor der Tür von
  // Kabine 1. Jetzt sitzt er in der rechten Stirnwand der Lobby, die Kabine liegt außerhalb dahinter: Man tritt nach −x
  // in die Lobby, 5 m von der Kabinenwand entfernt. Die Lobby endet bei x 18,3 — einen Blob-Radius vor der Schwelle.)
  4: { x: 18.75, z: 15.0, w: Math.PI / 2 },
};
export const AUFZUG_ETAGEN = [0, 3, 4];
const BLOB = 0.45; // Radius eines Blobs (scene/saal.js BLOB)
/** So nah an der Schwelle (davor) kann man die Kabine rufen. */
export const AUFZUG_RUF_NAH = 3.4;

/** Welt → Lage relativ zur Tür des Halts e: la quer (rechts positiv, wenn man hineinschaut), ld in die Kabine hinein. */
export function zuLokal(e, x, z) {
  const h = AUFZUG_HALTE[e];
  const s = Math.sin(h.w);
  const c = Math.cos(h.w);
  const dx = x - h.x;
  const dz = z - h.z;
  return { la: dx * c - dz * s, ld: dx * s + dz * c };
}
/** Lage relativ zur Tür des Halts e → Welt. */
export function zuWelt(e, la, ld) {
  const h = AUFZUG_HALTE[e];
  const s = Math.sin(h.w);
  const c = Math.cos(h.w);
  return { x: h.x + la * c + ld * s, z: h.z - la * s + ld * c };
}
/** Steht die Stelle (Mitte eines Blobs) im Kabinenraum der Etage e? */
export function inKabine(e, x, z) {
  if (!AUFZUG_HALTE[e]) return false;
  const { la, ld } = zuLokal(e, x, z);
  return ld > 0 && ld < AUFZUG_KABINE.t && Math.abs(la) < AUFZUG_KABINE.b / 2;
}
/** Wo man vor der Tür des Halts steht (1,1 m davor) — fürs Hinlaufen und für Prüfstände. */
export const vorTuer = (e, weit = 1.1) => zuWelt(e, 0, -weit);
/**
 * Dieselbe Stelle in der Kabine einer anderen Etage: { x, z, r } → { x, z, r } (der Blick dreht mit dem Halt). Die
 * Stelle wird dabei in den Raum geholt (wer auf der Schwelle stand, steht danach knapp dahinter).
 */
export function umsetzen(von, nach, ort) {
  const K = AUFZUG_KABINE;
  const l = zuLokal(von, ort.x, ort.z);
  const la = Math.max(-K.b / 2 + BLOB, Math.min(K.b / 2 - BLOB, l.la));
  const ld = Math.max(BLOB, Math.min(K.t - BLOB, l.ld));
  return { ...zuWelt(nach, la, ld), r: (ort.r || 0) + AUFZUG_HALTE[nach].w - AUFZUG_HALTE[von].w };
}
/** Der Grundriss des Schachts an Etage e (außen, samt Wand) als Rechteck in der Welt — Hindernis, wenn die Tür zu ist. */
export function schachtRechteck(e, rand = 0) {
  const K = AUFZUG_KABINE;
  const a = zuWelt(e, -K.b / 2 - K.wand - rand, -rand);
  const b = zuWelt(e, K.b / 2 + K.wand + rand, K.t + K.wand + rand);
  return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) };
}

/**
 * Ein Schritt an der Kabine der Etage e: von `alt` nach `neu` (Mitte des Blobs), `offen` = man kann durch die Tür.
 * → { x, z } wenn die Kabine den Schritt regelt (man steht drin, auf der Schwelle oder tritt durch die offene Tür),
 * sonst null (dann gelten die normalen Wände und Möbel — der Schacht ist dort ein Hindernis).
 */
export function kabinenSchritt(e, alt, neu, offen) {
  if (!AUFZUG_HALTE[e]) return null;
  const K = AUFZUG_KABINE;
  const a = zuLokal(e, alt.x, alt.z);
  const n = zuLokal(e, neu.x, neu.z);
  // so weit neben der Mitte passt ein Blob noch durch (10 cm Nachsicht: er ist rund und streift den Rahmen nur)
  const halbTuer = K.tuer / 2 - BLOB + 0.1;
  const halbRaum = K.b / 2 - BLOB;
  const altDrin = a.ld > -0.449 && a.ld < K.t && Math.abs(a.la) < K.b / 2 && (a.ld > BLOB - 0.02 || Math.abs(a.la) <= halbTuer + 0.02);
  if (!altDrin) {
    // von draußen: nur durch die offene Tür, und nur wer vor ihr steht
    if (!offen || n.ld <= -0.449 || n.ld > BLOB + 0.3 || Math.abs(n.la) > halbTuer + 0.25 || a.ld > 0) return null;
    return zuWelt(e, Math.max(-halbTuer, Math.min(halbTuer, n.la)), n.ld);
  }
  let la = n.la;
  let ld = Math.min(n.ld, K.t - BLOB);
  if (ld >= BLOB) la = Math.max(-halbRaum, Math.min(halbRaum, la));
  else if (!offen && a.ld >= BLOB - 0.02) {
    // Tür zu: an der Innenseite bleiben
    ld = BLOB;
    la = Math.max(-halbRaum, Math.min(halbRaum, la));
  } else if (!offen) {
    // Tür zu, aber man steht auf der Schwelle (sie ging gerade zu): dorthin, wo man näher dran ist
    ld = a.ld >= 0 ? BLOB : Math.min(n.ld, -0.5);
    la = Math.max(-halbTuer, Math.min(halbTuer, la));
  } else if (Math.abs(la) > halbTuer) {
    // neben der Öffnung ist Wand: wer innen stand, bleibt innen an ihr; wer in der Öffnung stand, bleibt in ihr
    if (a.ld >= BLOB - 0.02) {
      ld = BLOB;
      la = Math.max(-halbRaum, Math.min(halbRaum, la));
    } else la = Math.max(-halbTuer, Math.min(halbTuer, la));
  }
  return zuWelt(e, la, ld);
}

/** Dauer der reinen Fahrt (ms) von Ebene `von` nach `nach`, mit oder ohne Steckenbleiben. */
export function fahrtMs(von, nach, stecken = false) {
  const F = AUFZUG_FAHRT;
  const weg = Math.abs((ETAGE_HOCH[nach] ?? 0) - (ETAGE_HOCH[von] ?? 0));
  return Math.round((weg / F.tempo) * 1000) + (stecken ? F.stecken.ms : 0);
}

/**
 * Den Stand zur Zeit t lesen: Ist die Fahrt angekommen, steht die Kabine an der neuen Etage und die Tür geht auf (der
 * Server meldet dasselbe gleich danach — so hängt das Öffnen nicht an der Laufzeit der Meldung).
 */
export function standBei(Z, t) {
  if (!Z) return { wo: 0, offen: null, fahrt: null };
  const f = Z.fahrt;
  if (f && Array.isArray(f.leute) && t >= f.an) return { wo: f.nach, offen: { ab: f.an, bis: f.an + AUFZUG_FAHRT.offenMs }, fahrt: null };
  return Z;
}
/** Wie weit ist die Tür an Etage e zur Zeit t offen (0 zu … 1 offen)? */
export function tuerBei(Z, e, t) {
  const F = AUFZUG_FAHRT;
  const s = standBei(Z, t);
  if (s.fahrt) {
    const f = s.fahrt;
    if (e !== f.von || !(f.zu > 0)) return 0;
    // (vor dem Schließen kann sie noch im Aufgehen sein: offenAb)
    if (t <= f.ab) return Number.isFinite(f.offenAb) ? Math.max(0, Math.min(1, (t - f.offenAb) / (F.auf * 1000))) : 1;
    return Math.max(0, 1 - (t - f.ab) / f.zu);
  }
  if (!s.offen || e !== s.wo || t < s.offen.ab) return 0;
  if (t >= s.offen.bis) return Math.max(0, 1 - (t - s.offen.bis) / (F.zu * 1000));
  return Math.min(1, (t - s.offen.ab) / (F.auf * 1000));
}
/** Kann man an Etage e gerade durch die Tür gehen? (fast ganz offen und noch nicht am Schließen) */
export function passierbar(Z, e, t) {
  const s = standBei(Z, t);
  if (s.fahrt) return e === s.fahrt.von && s.fahrt.zu > 0 && t < s.fahrt.ab;
  return !!s.offen && e === s.wo && t < s.offen.bis && tuerBei(Z, e, t) > 0.85;
}
/** An welcher Etage steht der Kabinenraum zur Zeit t? (ab der Abfahrt schon am Ziel — die Tür ist zu) */
export function kabineBei(Z, t) {
  const s = standBei(Z, t);
  if (!s.fahrt) return s.wo;
  return Array.isArray(s.fahrt.leute) && t >= s.fahrt.los ? s.fahrt.nach : s.fahrt.von;
}

/**
 * Stand der Fahrt f zur Serverzeit t (ms), zwischen Abfahrt und Ankunft →
 * { phase: "faehrt" | "steckt", anteil (0…1 der Strecke), hoehe (Boden der Kabine), ruck (0…1) } oder null.
 */
export function fahrtStand(f, t) {
  if (!f || !(t >= f.los) || t >= f.an) return null;
  const F = AUFZUG_FAHRT;
  const im = (t - f.los) / 1000;
  const h0 = ETAGE_HOCH[f.von] ?? 0;
  const h1 = ETAGE_HOCH[f.nach] ?? 0;
  const weg = Math.abs(h1 - h0) / F.tempo;
  const steckt = f.stecken ? F.stecken.ms / 1000 : 0;
  const halt = weg * F.stecken.anteil; // nach so vielen Sekunden Fahrt bleibt sie stecken
  let phase = "faehrt";
  let s = im; // Sekunden reine Fahrt
  let ruck = 0;
  if (steckt && im >= halt && im < halt + steckt) {
    phase = "steckt";
    s = halt;
    ruck = Math.max(0, 1 - (im - halt) / 0.6); // der Ruck beim Anhalten
  } else if (steckt && im >= halt + steckt) {
    s = im - steckt;
    if (im < halt + steckt + 0.5) ruck = 0.6; // und beim Anfahren
  }
  // sanft anfahren und bremsen
  const glatt = weg > 0 ? Math.min(1, Math.max(0, s / weg)) : 1;
  const anteil = glatt * glatt * (3 - 2 * glatt);
  return { phase, anteil, hoehe: h0 + (h1 - h0) * anteil, ruck };
}
