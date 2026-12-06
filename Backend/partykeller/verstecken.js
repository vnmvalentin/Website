// partykeller/verstecken.js — „Verstecken im Dunkeln“ (Runde 59, Nutzer 30.11.2026: „ein Board, wo man sich anmelden
// kann — derjenige, der es eröffnet, kann es dann auch starten“; verstecken überall außer in den VIP-Bereichen, auch im
// Hof, auf der Straße und auf dem Dach). Regeln rein, ohne Zeitgeber und ohne Sockets — keller.js ruft sie auf, plant
// die Phasenwechsel und schickt die Nachrichten.
//
// Ablauf: An der Tafel neben dem Eingang eröffnet jemand eine Runde (phase "offen"), andere machen mit (E an der Tafel).
// Wer eröffnet hat, startet (mindestens zwei): Ein zufälliger Teilnehmer sucht, alle stehen an der Tafel, das Licht im
// ganzen Club geht aus. 45 s „verstecken“ (der Sucher sieht nichts und steht fest), dann 4 min „suchen“ mit der
// Taschenlampe. Wen der Lichtkegel des Suchers lange genug trifft, der ist gefunden und schaut zu. Alle gefunden: Der
// Sucher gewinnt; Zeit um: die Versteckten. Danach steht das Ergebnis eine Weile an der Tafel („ende“).
// Pfeifen (V2): Wer versteckt ist, darf pfeifen (Trillerpfeife, für alle zu hören, wo er steckt) — jeder Pfiff ist ein
// Mut-Punkt, am Ende wird der Mutigste genannt.
//
// Maße und Zeiten gleich halten mit Frontend/src/pages/Partykeller/verstecken.js (der Test vergleicht).

/**
 * tafel: Stelle vor der Tafel an der Vorderwand links neben dem Eingang (zwischen Brückenstütze und Umkleide); nah: so
 * nah muss man dort stehen. sucher/plaetze: wo beim Start alle stehen — der Sucher direkt vor der Tafel (Blick zur Wand),
 * die anderen in zwei Reihen dahinter (zwischen Bierpong-Tisch und Tafel, rechts bis vor den Eingang).
 * sichtNah: Orte von Versteckten bekommt der Sucher nur aus dieser Nähe (und auf derselben Ebene) — so kann niemand sie
 * aus dem Netz lesen. finden: was der Browser des Suchers prüft (Lichtkegel); pruefen: was der Server nachrechnet (mit
 * Spielraum, der Ort kann ein paar Zehntelsekunden alt sein).
 */
const VERSTECK = {
  tafel: { x: -5.6, z: 13.2 },
  nah: 3.6,
  min: 2,
  max: 16,
  verstecktMs: 45 * 1000,
  suchMs: 4 * 60 * 1000,
  endeMs: 20 * 1000,
  offenMs: 10 * 60 * 1000,
  // (Runde 70: Die Taschenlampe leuchtet jetzt durch den Saal — Frontend verstecken.js LAMPE; gefunden wird bis 16 m
  // statt 10, nachgerechnet bis 19 statt 13; Orte gibt es bis 23 m statt 14 — so weit fällt noch sichtbar Licht hin,
  // dahinter ist es unter einem Viertel von 15 m)
  sichtNah: 23,
  finden: { weit: 16, winkel: 0.3, ms: 600 },
  pruefen: { weit: 19, winkel: 0.8 },
  pfiffMs: 20 * 1000,
  sucher: { x: -5.6, z: 13.05, r: 0 },
  plaetze: [12.0, 11.0].flatMap((z) => [-6.6, -5.4, -4.2, -3.0, -1.8, -0.6, 0.6, 1.8].map((x) => ({ x, z, r: Math.PI }))),
};

const winkelAbstand = (a, b) => Math.abs((((a - b) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI);

/** Läuft gerade eine Runde (Licht aus)? */
const laeuft = (v) => !!v && (v.phase === "verstecken" || v.phase === "suchen");
/** Ist id gerade versteckt (Runde läuft, macht mit, sucht nicht, noch nicht gefunden)? */
const versteckt = (v, id) => laeuft(v) && v.leute.includes(id) && id !== v.sucher && !v.gefunden.some((g) => g.id === id);
/** Spielt id in der laufenden Runde (sucht oder ist versteckt)? Gefundene schauen nur noch zu. */
const spielt = (v, id) => laeuft(v) && (id === v.sucher || versteckt(v, id));
/** Rolle von id: "sucher" | "versteckt" | "gefunden" | "dabei" (Tafel offen oder Ergebnis) | null. */
function rolle(v, id) {
  if (!v || !v.leute.includes(id)) return null;
  if (!laeuft(v)) return "dabei";
  if (id === v.sucher) return "sucher";
  return v.gefunden.some((g) => g.id === id) ? "gefunden" : "versteckt";
}
/** Wie viele sind noch versteckt, wie viele haben sich versteckt (ohne Sucher)? */
function stand(v) {
  const von = v.leute.filter((id) => id !== v.sucher).length;
  return { noch: von - v.gefunden.length, von };
}

/** Tafel eröffnen: eine neue Runde mit id als Eröffner und erstem Teilnehmer. → { ok, v } */
function eroeffnen(v, id, t) {
  if (v && v.phase !== "ende") return { ok: false, error: v.phase === "offen" ? "Die Tafel ist schon offen — E zum Mitmachen." : "Gerade läuft eine Runde." };
  return { ok: true, v: { phase: "offen", eroeffner: id, leute: [id], sucher: null, gefunden: [], pfiffe: {}, pfiffAb: {}, ab: t, bis: t + VERSTECK.offenMs, ergebnis: null } };
}

/** Mitmachen (nur, solange die Tafel offen ist). */
function mitmachen(v, id) {
  if (!v || v.phase !== "offen") return { ok: false, error: v && laeuft(v) ? "Die Runde läuft schon — bei der nächsten." : "An der Tafel ist gerade keine Runde offen." };
  if (v.leute.includes(id)) return { ok: true };
  if (v.leute.length >= VERSTECK.max) return { ok: false, error: `Mehr als ${VERSTECK.max} gehen nicht.` };
  v.leute.push(id);
  return { ok: true };
}

/** Runde beenden: Ergebnis festhalten. gewinner: "sucher" | "versteckte" | "keiner". */
function beenden(v, t, gewinner) {
  const { noch, von } = stand(v);
  let mutigster = null;
  let meiste = 0;
  for (const [id, n] of Object.entries(v.pfiffe)) {
    if (n > meiste) {
      meiste = n;
      mutigster = Number(id);
    }
  }
  v.phase = "ende";
  v.ab = t;
  v.bis = t + VERSTECK.endeMs;
  v.ergebnis = { gewinner, sucher: v.sucher, gefunden: von - noch, von, mutigster, pfiffe: meiste };
  return v;
}

/**
 * Aussteigen (auch: den Saal verlassen). → { ok, v (neuer Stand oder null = Tafel zu), ende? (Runde dadurch beendet) }
 * Geht der Sucher, gewinnen die Versteckten; geht der letzte Versteckte, ist die Runde ohne Sieger vorbei.
 */
function aussteigen(v, id, t) {
  if (!v || !v.leute.includes(id)) return { ok: true, v };
  if (v.phase === "offen" || v.phase === "ende") {
    v.leute = v.leute.filter((x) => x !== id);
    if (v.phase === "offen" && !v.leute.length) return { ok: true, v: null };
    if (v.phase === "offen" && v.eroeffner === id) v.eroeffner = v.leute[0];
    return { ok: true, v };
  }
  if (id === v.sucher) return { ok: true, v: beenden(v, t, "versteckte"), ende: true };
  v.leute = v.leute.filter((x) => x !== id);
  v.gefunden = v.gefunden.filter((g) => g.id !== id);
  const { noch, von } = stand(v);
  if (!von) return { ok: true, v: beenden(v, t, "keiner"), ende: true };
  // (war es der letzte Versteckte, sind alle übrigen gefunden: Der Sucher gewinnt)
  if (!noch) return { ok: true, v: beenden(v, t, "sucher"), ende: true };
  return { ok: true, v };
}

/** Starten (nur, wer eröffnet hat; mindestens VERSTECK.min). random: 0 … 1 → wer sucht. */
function starten(v, id, t, random = Math.random) {
  if (!v || v.phase !== "offen") return { ok: false, error: "An der Tafel ist gerade keine Runde offen." };
  if (v.eroeffner !== id) return { ok: false, error: "Starten kann nur, wer die Tafel eröffnet hat." };
  if (v.leute.length < VERSTECK.min) return { ok: false, error: `Es braucht mindestens ${VERSTECK.min} — E an der Tafel zum Mitmachen.` };
  v.sucher = v.leute[Math.min(v.leute.length - 1, Math.floor(random() * v.leute.length))];
  v.phase = "verstecken";
  v.ab = t;
  v.bis = t + VERSTECK.verstecktMs;
  v.gefunden = [];
  v.pfiffe = {};
  v.pfiffAb = {};
  v.ergebnis = null;
  return { ok: true, v };
}

/** Uhr: Phasenwechsel, die fällig sind. → { v (null = Tafel zu), wechsel: null | "suchen" | "ende" | "zu" } */
function takt(v, t) {
  if (!v || t < v.bis) return { v, wechsel: null };
  if (v.phase === "verstecken") {
    v.phase = "suchen";
    v.ab = v.bis;
    v.bis = v.ab + VERSTECK.suchMs;
    return { v, wechsel: "suchen" };
  }
  if (v.phase === "suchen") return { v: beenden(v, t, "versteckte"), wechsel: "ende" };
  return { v: null, wechsel: "zu" };
}

/**
 * Der Sucher meldet: ziel steht in meinem Lichtkegel. Der Server rechnet mit seinen Orten nach (gleiche Ebene, Abstand,
 * Richtung — mit Spielraum). → { ok, alle? (damit sind alle gefunden), error? }
 */
function finden(v, sucherId, zielId, oS, oZ, t) {
  if (!v || v.phase !== "suchen" || v.sucher !== sucherId) return { ok: false };
  if (!versteckt(v, zielId) || !oS || !oZ) return { ok: false };
  if ((oS.e || 0) !== (oZ.e || 0)) return { ok: false };
  const dx = oZ.x - oS.x;
  const dz = oZ.z - oS.z;
  const weit = Math.hypot(dx, dz);
  if (weit > VERSTECK.pruefen.weit) return { ok: false };
  if (weit > 1.2 && winkelAbstand(Math.atan2(dx, dz), oS.r || 0) > VERSTECK.pruefen.winkel) return { ok: false };
  v.gefunden.push({ id: zielId, t });
  const { noch } = stand(v);
  if (!noch) beenden(v, t, "sucher");
  return { ok: true, alle: !noch };
}

/** Pfeifen: nur Versteckte, während gesucht wird, höchstens alle VERSTECK.pfiffMs. → { ok, warte? (s) } */
function pfeifen(v, id, t) {
  if (!v || v.phase !== "suchen" || !versteckt(v, id)) return { ok: false, error: "Pfeifen kann nur, wer versteckt ist, während gesucht wird." };
  const ab = v.pfiffAb[id] || 0;
  if (t < ab) return { ok: false, warte: Math.ceil((ab - t) / 1000) };
  v.pfiffe[id] = (v.pfiffe[id] || 0) + 1;
  v.pfiffAb[id] = t + VERSTECK.pfiffMs;
  return { ok: true };
}

/**
 * Darf der Ort von `wer` an `empf` gehen? Solange gesucht wird, bekommt der Sucher Orte von Versteckten nur aus der
 * Nähe (gleiche Ebene, VERSTECK.sichtNah); während sie sich verstecken, gar keine (er sieht ohnehin nichts).
 */
function ortFuer(v, empf, wer, oE, oW) {
  if (!laeuft(v) || empf !== v.sucher || !versteckt(v, wer)) return true;
  if (v.phase === "verstecken" || !oE || !oW) return false;
  return (oE.e || 0) === (oW.e || 0) && Math.hypot(oE.x - oW.x, oE.z - oW.z) <= VERSTECK.sichtNah;
}

/** Wo steht id beim Start? → { x, z, r } (Sucher vor der Tafel, die anderen in Reihen dahinter). */
function startPlatz(v, id) {
  if (id === v.sucher) return { ...VERSTECK.sucher };
  const i = v.leute.filter((x) => x !== v.sucher).indexOf(id);
  return { ...VERSTECK.plaetze[Math.max(0, i) % VERSTECK.plaetze.length] };
}

/** Was alle sehen (Orte stehen nicht darin — die filtert ortFuer). */
function sicht(v) {
  if (!v) return null;
  return { phase: v.phase, eroeffner: v.eroeffner, leute: [...v.leute], sucher: v.sucher, gefunden: v.gefunden.map((g) => g.id), pfiffe: { ...v.pfiffe }, ab: v.ab, bis: v.bis, ergebnis: v.ergebnis ? { ...v.ergebnis } : null, nr: v.nr || 0 };
}

module.exports = { VERSTECK, laeuft, versteckt, spielt, rolle, stand, eroeffnen, mitmachen, aussteigen, starten, takt, finden, pfeifen, ortFuer, startPlatz, sicht, beenden };
