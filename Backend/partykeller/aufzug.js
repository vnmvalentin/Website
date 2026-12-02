// partykeller/aufzug.js — der Aufzug (Runde 59: er fährt wirklich; Runde 60: man läuft selbst hinein und hinaus). Rein,
// ohne Netz. Eine Kabine je Saal. E an der Tür ruft sie, die Tür geht auf, wer hineinläuft und eine Etage wählt, fährt —
// zusammen mit allen, die in dem Moment in der Kabine stehen. Wer davor wartet, bleibt stehen. Hinter jeder Tür liegt
// derselbe Kabinenraum; bei der Abfahrt (Tür zu) setzt der Server die Mitfahrenden an dieselbe Stelle der Kabine der
// Ziel-Etage. Stand: { wo, offen: { ab, bis } | null, fahrt: { ab, zu, los, an, von, nach, leute | null, stecken } | null }.
// GEHEIMNIS (nie ins Update-Log): Fahren fünf oder mehr mit, bleibt sie zwischen zwei Etagen stecken (höchstens einmal
// in stecken.pauseMs je Saal); der Notruf antwortet mit einem Satz.
// (Frontend: pages/Partykeller/aufzug.js — Werte und Rechnungen gleich halten, der Test aufzug.test.js vergleicht.)

const ETAGE_HOCH = { 0: 0, 3: 9.82, 4: -4.2 };
const AUFZUG_FAHRT = { zu: 1.2, auf: 1.0, tempo: 2.2, offenMs: 7000, max: 8, stecken: { ab: 5, anteil: 0.45, ms: 20000, pauseMs: 600000 } };
const AUFZUG_KABINE = { b: 2.4, t: 3.2, h: 2.72, tuer: 1.6, tuerH: 2.5, wand: 0.12 };
const AUFZUG_HALTE = {
  0: { x: 16.5, z: 12.6, w: Math.PI / 2 },
  3: { x: 15.9, z: 11.85, w: Math.PI / 2 },
  4: { x: 18.75, z: 15.0, w: Math.PI / 2 }, // (seit Runde 62 in der rechten Stirnwand der Lobby — Frontend aufzug.js)
};
const AUFZUG_ETAGEN = [0, 3, 4];
const AUFZUG_RUF_NAH = 3.4;
const BLOB = 0.45;

function zuLokal(e, x, z) {
  const h = AUFZUG_HALTE[e];
  const s = Math.sin(h.w);
  const c = Math.cos(h.w);
  const dx = x - h.x;
  const dz = z - h.z;
  return { la: dx * c - dz * s, ld: dx * s + dz * c };
}
function zuWelt(e, la, ld) {
  const h = AUFZUG_HALTE[e];
  const s = Math.sin(h.w);
  const c = Math.cos(h.w);
  return { x: h.x + la * c + ld * s, z: h.z - la * s + ld * c };
}
/** Steht die Stelle im Kabinenraum der Etage e (samt Schwelle: rand > 0 nimmt die Öffnung der Tür dazu)? */
function inKabine(e, x, z, rand = 0) {
  if (!AUFZUG_HALTE[e]) return false;
  const { la, ld } = zuLokal(e, x, z);
  return ld > -rand && ld < AUFZUG_KABINE.t && Math.abs(la) < AUFZUG_KABINE.b / 2;
}
/** Dieselbe Stelle in der Kabine einer anderen Etage ({ x, z, r }; der Blick dreht mit dem Halt). */
function umsetzen(von, nach, ort) {
  const K = AUFZUG_KABINE;
  const l = zuLokal(von, ort.x, ort.z);
  const la = Math.max(-K.b / 2 + BLOB, Math.min(K.b / 2 - BLOB, l.la));
  const ld = Math.max(BLOB, Math.min(K.t - BLOB, l.ld));
  return { ...zuWelt(nach, la, ld), r: (ort.r || 0) + AUFZUG_HALTE[nach].w - AUFZUG_HALTE[von].w };
}

function fahrtMs(von, nach, stecken = false) {
  const F = AUFZUG_FAHRT;
  const weg = Math.abs((ETAGE_HOCH[nach] ?? 0) - (ETAGE_HOCH[von] ?? 0));
  return Math.round((weg / F.tempo) * 1000) + (stecken ? F.stecken.ms : 0);
}

/** Der Stand zur Zeit t (eine angekommene Fahrt ist dann „Tür offen an der neuen Etage“). */
function standBei(Z, t) {
  if (!Z) return { wo: 0, offen: null, fahrt: null };
  const f = Z.fahrt;
  if (f && Array.isArray(f.leute) && t >= f.an) return { wo: f.nach, offen: { ab: f.an, bis: f.an + AUFZUG_FAHRT.offenMs }, fahrt: null };
  return Z;
}
function tuerBei(Z, e, t) {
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

/**
 * Die Tür an der Etage, an der die Kabine steht, öffnen (oder offen halten) → neues `offen`. Geht sie gerade zu, fährt
 * sie von dort wieder auf, wo sie ist.
 */
function oeffne(Z, t, dauer = AUFZUG_FAHRT.offenMs) {
  const s = standBei(Z, t);
  const jetzt = tuerBei(s, s.wo, t);
  const ab = jetzt > 0 ? t - Math.round(jetzt * AUFZUG_FAHRT.auf * 1000) : t;
  return { ab, bis: Math.max(t + dauer, s.offen && t < s.offen.bis ? s.offen.bis : 0) };
}

/**
 * Eine Fahrt planen: aus dem Stand Z (keine Fahrt unterwegs) zur Zeit t nach `nach`. Ist die Tür offen (oder geht sie
 * gerade auf oder zu), schließt sie erst. → { ab, zu, los, an, von, nach, leute: null, stecken: false }
 * (`leute`, `stecken` und damit `an` stehen erst bei der Abfahrt fest: abfahrt())
 */
function planeFahrt(Z, t, nach) {
  const F = AUFZUG_FAHRT;
  const s = standBei(Z, t);
  const von = s.wo;
  let ab = t;
  let zu = 0;
  const o = s.offen;
  if (o && t < o.bis + F.zu * 1000 && tuerBei(s, von, t) > 0) {
    if (t >= o.bis) {
      // sie geht schon zu: einfach zu Ende schließen
      ab = o.bis;
    } else {
      // offen oder im Aufgehen: erst ganz auf, dann zu
      ab = Math.max(t, o.ab + F.auf * 1000);
    }
    zu = F.zu * 1000;
  }
  const los = ab + zu;
  return { ab, zu, los, an: los + fahrtMs(von, nach), von, nach, leute: null, stecken: false, ...(zu && ab > t ? { offenAb: o.ab } : {}) };
}
/**
 * Abfahrt: jetzt steht fest, wer drin ist (IDs, höchstens max) — und ob sie stecken bleibt (zuletztGesteckt: wann zuletzt
 * in diesem Saal, oder null). → die Fahrt mit leute, stecken, an
 */
function abfahrt(f, leute, zuletztGesteckt = null) {
  const S = AUFZUG_FAHRT.stecken;
  const dabei = leute.slice(0, AUFZUG_FAHRT.max);
  const stecken = dabei.length >= S.ab && (zuletztGesteckt === null || f.los - zuletztGesteckt >= S.pauseMs);
  return { ...f, leute: dabei, stecken, an: f.los + fahrtMs(f.von, f.nach, stecken) };
}
/** Ab wann steckt die Kabine fest (Serverzeit)? — für den Notruf (nur dann antwortet jemand). */
function steckZeit(f) {
  const F = AUFZUG_FAHRT;
  const weg = Math.abs((ETAGE_HOCH[f.nach] ?? 0) - (ETAGE_HOCH[f.von] ?? 0)) / F.tempo;
  const ab = f.los + weg * F.stecken.anteil * 1000;
  return { ab, bis: ab + F.stecken.ms };
}

/** Was der Notruf antwortet (der Reihe nach, je Fahrt höchstens einmal je drei Sekunden). */
const NOTRUF = [
  "Notruf: „Ja, hallo? Bleiben Sie ruhig, wir schicken jemanden.“",
  "Notruf: „Haben Sie schon versucht, gemeinsam zu hüpfen? … Das war ein Scherz. Bitte nicht hüpfen.“",
  "Notruf: „Der Techniker steht im Stau. Hinter der Achterbahn.“",
  "Notruf: „Wie viele sind Sie da drin? Fünf? Das erklärt einiges.“",
  "Notruf: „Gleich geht's weiter. Erzählen Sie sich solange einen Witz.“",
];

module.exports = { ETAGE_HOCH, AUFZUG_FAHRT, AUFZUG_KABINE, AUFZUG_HALTE, AUFZUG_ETAGEN, AUFZUG_RUF_NAH, NOTRUF, zuLokal, zuWelt, inKabine, umsetzen, fahrtMs, standBei, tuerBei, oeffne, planeFahrt, abfahrt, steckZeit };
