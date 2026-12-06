// sound.js — Klänge des Spieleabends (WebAudio). Stumm-Schalter wird gemerkt.
// Würfeln, Chips-Knuspern und der Zimmer-Spaß (Gesten, Katze, Trinken, Kissen, Schnee, Schalter, Knarzen) sind echte
// Aufnahmen (public/media/spieleabend/klang, CC0, Quellen in der README dort); im Browser entstehen nur noch die
// Brettklänge (Plastik-Klacken für Steine), kleine Melodien für Sieg und Niederlage, Piep, Ping, Wind und das Grollen
// im Dunkeln. Fehlt eine Aufnahme oder kann der Browser sie nicht lesen, springt ein erzeugter Klang ein.
const KEY = "spieleabend.muted";
const LAUT_KEY = "spieleabend.lautstaerke";
const GRUND = 0.55; // Lautstärke bei 100 %
const AUFNAHMEN = 0.62; // so viel leiser spielen alle Aufnahmen (Nutzer: „gut, aber bisschen laut“)
// Der Partykeller dreht alle Aufnahmen noch einmal herunter (dort läuft Musik; die Töne sollen „sehr nebenbei“ sein —
// Nutzer 24.11.2026). 1 = unverändert (Spieleabend).
let raumLaut = 1;
/** Aufnahmen für diesen Raum leiser stellen (1 = normal). Beim Verlassen wieder auf 1 setzen. */
export function setzeRaumLaut(f) {
  raumLaut = Math.max(0, Math.min(1, Number(f) || 0));
}
// Einzelne Aufnahmen leiser stellen (Partykeller: Menü → Ton → „Einzelne Töne“): Name der Aufnahme → Faktor 0…1.
// Was nicht genannt ist, spielt unverändert. Beim Verlassen wieder leeren.
// (Runde 72: auch Namen erzeugter Klänge — sturm, ufo, glocke — und Aufnahmen, die unter einem anderen Regler laufen:
// probe(…, { als: "huepfburg" }) — der Kissenschlag der Hüpfburg gehört zum Regler „Hüpfburg“, nicht zum Sofa)
let einzelLaut = {};
export function setzeEinzelLaut(karte) {
  einzelLaut = karte && typeof karte === "object" ? karte : {};
}
/** Faktor des Reglers für diesen Namen (1, wenn keiner gesetzt ist). Auch für Klänge mit eigenem Ton-Kontext
 * (Runde 71: die Geisterbahn spielt über den Ton von Lights Out und fragt hier nach „geisterbahn“). */
export const einzel = (name) => einzelLaut[name] ?? 1;
let ctx = null;
let master = null;
let muted = false;
let lautstaerke = 1;
try {
  muted = localStorage.getItem(KEY) === "1";
  const l = Number(localStorage.getItem(LAUT_KEY));
  if (localStorage.getItem(LAUT_KEY) !== null && Number.isFinite(l)) lautstaerke = Math.max(0, Math.min(1, l));
} catch {
  /* ohne Speicher: Ton an */
}
// Kopfleiste und Einstellungsmenü zeigen denselben Stand: wer sich anmeldet, hört Änderungen
const hoerer = new Set();
/** fn() bei jeder Änderung von Stumm oder Lautstärke; gibt das Abmelden zurück. */
export function abonniere(fn) {
  hoerer.add(fn);
  return () => hoerer.delete(fn);
}
const melden = () => hoerer.forEach((fn) => fn());

export const isMuted = () => muted;
export function setMuted(v) {
  muted = !!v;
  try {
    localStorage.setItem(KEY, muted ? "1" : "0");
  } catch {
    /* nicht gemerkt */
  }
  // ein laufendes Windrauschen (offenes Fenster) gleich mit verstummen lassen
  if (muted && wind) {
    wind.src.stop();
    wind.lfo.stop();
    wind = null;
  }
  melden();
}
export const getLautstaerke = () => lautstaerke;
/** Lautstärke 0–1 (gemerkt); 0 heißt nicht stumm, nur ganz leise — dafür gibt es setMuted. */
export function setLautstaerke(v) {
  lautstaerke = Math.max(0, Math.min(1, Number(v) || 0));
  if (master) master.gain.value = GRUND * lautstaerke;
  try {
    localStorage.setItem(LAUT_KEY, String(lautstaerke));
  } catch {
    /* nicht gemerkt */
  }
  melden();
}

function audio() {
  if (muted || typeof window === "undefined") return null;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = GRUND * lautstaerke;
      master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

// ── Aufnahmen ─────────────────────────────────────────────────────────────────────────────
const KLANG = "/media/spieleabend/klang/";
const PROBEN = {
  schuetteln: [1, 2, 3].map((i) => `wuerfel-schuetteln-${i}`),
  wurf: [1, 2, 3].map((i) => `wuerfel-wurf-${i}`),
  knusper: [1, 2, 3, 4, 5, 6, 7].map((i) => `knusper-${i}`),
  miau: ["miau-1", "miau-2", "miau-3"],
  schnurren: ["schnurren"],
  klatsch: ["klatsch-1", "klatsch-2", "klatsch-3", "klatsch-4"],
  troete: ["troete"],
  juhu: ["juhu-1", "juhu-2", "juhu-3"],
  posaune: ["posaune"],
  tanz: ["tanz"],
  hicks: ["hicks-1", "hicks-2"],
  zisch: ["zisch"],
  schluck: ["schluck-1", "schluck-2"],
  aah: ["aah"],
  ruelpser: ["ruelpser-1", "ruelpser-2", "ruelpser-3"],
  ballon: ["ballon"],
  schalter: ["schalter-1", "schalter-2"],
  knarzen: ["knarzen-1", "knarzen-2"],
  schnee: ["schnee-1", "schnee-2"],
  platsch: ["platsch-1", "platsch-2"],
  kissen: ["kissen-1", "kissen-2"],
  wusch: ["wusch-1", "wusch-2", "wusch-3"],
  plopp: ["plopp-1", "plopp-2"],
  furz: ["furz-1", "furz-2"],
  staunen: ["staunen-1", "staunen-2"],
};
// leichte Tonhöhen-Streuung: dieselbe Aufnahme klingt nicht jedes Mal gleich
const streu = (breite = 0.12) => 1 - breite / 2 + Math.random() * breite;
// Vorlauf bis zum Biss in jeder Knusper-Aufnahme (s, am Lautstärkeverlauf gemessen): so knackt es genau, wenn der
// Chip im Mund ankommt
const KNUSPER_VORLAUF = [0.5, 0.2, 0.15, 0.08, 0.18, 0.12, 0.12];
const puffer = new Map(); // name -> AudioBuffer | "laedt" | "fehlt"

function lade(name) {
  const a = audio();
  if (!a || puffer.has(name)) return;
  puffer.set(name, "laedt");
  fetch(`${KLANG}${name}.ogg`)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((b) => a.decodeAudioData(b))
    .then((buf) => puffer.set(name, buf))
    .catch(() => puffer.set(name, "fehlt"));
}

/** Aufnahmen schon einmal holen (beim Betreten des Zimmers), damit der erste Wurf nicht stumm bleibt. */
export function vorladen() {
  for (const liste of Object.values(PROBEN)) liste.forEach(lade);
}

// Aufnahmen, die nur der Partykeller braucht (vom Betreiber am 24.11.2026 geliefert, Quellen in der README des
// Klang-Ordners): eigene Liste, damit der Spieleabend sie nicht mitlädt.
const PARTY = {
  glaeser: ["glaeser"],
  kotzen: ["kotzen-1", "kotzen-2", "kotzen-3"],
  wasserhahn: ["wasserhahn"],
  klospuelung: ["klospuelung"],
  dachMotor: ["dach-motor"],
  duese: ["duese"],
  knall: ["feuerwerk-knall"],
  knistern: ["feuerwerk-knistern"],
  pfeifen: ["feuerwerk-pfeifen"],
  whiz: ["feuerwerk-whiz"],
  // geliefert am 26.11.2026: Peitsche, Schlag, Sirene, Schmatzer
  peitsche: ["peitsche"],
  schlag: ["schlag"],
  sirene: ["sirene"],
  kuss: ["kuss"],
  // geliefert am 28.11.2026: Stöhnen, wenn die Peitsche jemanden trifft (drei Ausschnitte einer Aufnahme)
  stoehnen: ["stoehnen-1", "stoehnen-2", "stoehnen-3"],
  // seit 27.11.2026: Wetter über der Stadt (CC0, dieselbe Aufnahme wie Regen und Donner der Farm)
  regen: ["regen"],
  donner: ["donner"],
  // seit 30.11.2026: Trillerpfeife beim Verstecken im Dunkeln (CC0, dieselbe Aufnahme wie der Pfiff bei Blobby 3D)
  trillerpfeife: ["trillerpfeife"],
  // seit 3.12.2026: ein Schuss (dieselbe Aufnahme wie der Schuss in der Farm, zugeschnitten)
  schuss: ["schuss"],
};
/**
 * Glocke oben am Lukas (seit 27.11.2026): angeschlagenes Metall aus vier Teiltönen, die verschieden schnell verklingen.
 * Erzeugt (eine echte Aufnahme fehlt noch — Datei glocke.ogg im Klang-Ordner würde sie ersetzen).
 */
export function glocke(laut = 1) {
  const a = audio();
  if (!a) return;
  if (probe("glocke", { laut: 0.7 * laut })) return;
  laut *= einzel("glocke");
  if (laut <= 0) return;
  const t = a.currentTime;
  const g = a.createGain();
  g.gain.value = 0.18 * laut * raumLaut;
  g.connect(master);
  for (const [f, stark, lang] of [[880, 1, 2.2], [1760 * 1.004, 0.45, 1.4], [880 * 2.76, 0.3, 0.9], [880 * 5.4, 0.18, 0.4]]) {
    const o = a.createOscillator();
    o.type = "sine";
    o.frequency.value = f;
    const h = a.createGain();
    h.gain.setValueAtTime(0.0001, t);
    h.gain.exponentialRampToValueAtTime(stark, t + 0.006);
    h.gain.exponentialRampToValueAtTime(0.0001, t + lang);
    o.connect(h).connect(g);
    o.start(t);
    o.stop(t + lang + 0.05);
  }
}
// Sturm (Partykeller-Tornado, seit 27.11.2026): tiefes, an- und abschwellendes Rauschen, solange der Wirbel steht.
// Erzeugt — eine Aufnahme (sturm.ogg) fehlt noch.
let sturmQuelle = null;
export function sturm(an) {
  const a = audio();
  if (!a) return;
  if (an && !sturmQuelle) {
    if (einzel("sturm") <= 0) return;
    const len = a.sampleRate * 2;
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const f = a.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 260;
    f.Q.value = 0.6;
    const lfo = a.createOscillator();
    lfo.frequency.value = 0.35;
    const lg = a.createGain();
    lg.gain.value = 140;
    lfo.connect(lg).connect(f.frequency);
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, a.currentTime);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, 0.32 * raumLaut * einzel("sturm")), a.currentTime + 2.2);
    src.connect(f).connect(g).connect(master);
    src.start();
    lfo.start();
    sturmQuelle = { src, lfo, g };
  } else if (!an && sturmQuelle) {
    const q = sturmQuelle;
    sturmQuelle = null;
    const t = a.currentTime;
    q.g.gain.cancelScheduledValues(t);
    q.g.gain.setTargetAtTime(0.0001, t, 0.5);
    q.src.stop(t + 2.5);
    q.lfo.stop(t + 2.5);
  }
}
/** Ufo (seit 27.11.2026): schwebendes Brummen mit Vibrato, dazu ein steigender Ton (der Strahl). Erzeugt. */
export function ufo(laut = 1) {
  const a = audio();
  laut *= einzel("ufo");
  if (!a || laut <= 0 || raumLaut <= 0) return;
  const t = a.currentTime;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12 * laut * raumLaut, t + 0.4);
  g.gain.setValueAtTime(0.12 * laut * raumLaut, t + 3.2);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 4.2);
  g.connect(master);
  for (const [f, typ] of [[110, "sawtooth"], [111.5, "sawtooth"], [660, "sine"]]) {
    const o = a.createOscillator();
    o.type = typ;
    o.frequency.setValueAtTime(f, t);
    if (f > 200) o.frequency.exponentialRampToValueAtTime(f * 2.2, t + 4);
    const vib = a.createOscillator();
    vib.frequency.value = 6;
    const vg = a.createGain();
    vg.gain.value = f * 0.03;
    vib.connect(vg).connect(o.frequency);
    const filt = a.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.value = 900;
    o.connect(filt).connect(g);
    o.start(t);
    vib.start(t);
    o.stop(t + 4.3);
    vib.stop(t + 4.3);
  }
}
/** Donner (Partykeller-Gewitter): tiefer und weicher, je weiter weg (rate < 1). */
/** Trillerpfeife (Verstecken im Dunkeln): wer versteckt ist, pfeift — leicht gestreut in der Tonhöhe. */
export function trillerpfeife(laut = 1) {
  probe(PARTY.trillerpfeife[0], { laut: 0.55 * laut, rate: streu(0.14) });
}
export function donner(laut = 1, rate = 1) {
  if (audio()) probe(PARTY.donner[0], { laut: 0.7 * laut, rate: rate * streu(0.08) });
}
// Regen als Schleife: läuft, solange es regnet; die Lautstärke folgt weich (setTargetAtTime), bei 0 hört er auf.
// (Die Aufnahme ist 6 s lang — Rauschen ohne Takt, die Naht fällt nicht auf.)
let regenQuelle = null;
export function regen(staerke = 0) {
  const a = audio();
  if (!a) return;
  const ziel = Math.max(0, Math.min(1, staerke)) * 0.5 * AUFNAHMEN * raumLaut * einzel(PARTY.regen[0]);
  if (ziel < 0.002) {
    if (regenQuelle) {
      const q = regenQuelle;
      regenQuelle = null;
      q.g.gain.setTargetAtTime(0.0001, a.currentTime, 0.4);
      q.src.stop(a.currentTime + 2);
    }
    return;
  }
  if (!regenQuelle) {
    const buf = puffer.get(PARTY.regen[0]);
    if (!buf || typeof buf === "string") {
      lade(PARTY.regen[0]);
      return;
    }
    const src = a.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = a.createGain();
    g.gain.value = 0.0001;
    src.connect(g).connect(master);
    src.start(a.currentTime, Math.random() * buf.duration);
    regenQuelle = { src, g, ziel: -1 };
  }
  if (Math.abs(regenQuelle.ziel - ziel) > 0.005) {
    regenQuelle.ziel = ziel;
    regenQuelle.g.gain.setTargetAtTime(ziel, a.currentTime, 0.5);
  }
}
/** Ein Schuss (etwas höher abgespielt: die Aufnahme ist eine Schrotflinte). Bis sie geladen ist: der Knall. */
export function schuss(laut = 1) {
  if (!audio()) return;
  if (!probe(PARTY.schuss[0], { laut: 0.85 * laut, rate: 1.18 * streu(0.08) })) knall(laut * 0.8);
}
/** Die Peitsche knallt (beim Hieb, ob sie trifft oder nicht). */
export function peitsche(laut = 1) {
  if (!audio()) return;
  if (!probe(PARTY.peitsche[0], { laut: 0.75 * laut, rate: streu(0.12) })) klackHart(0.6 * laut);
}
/** Wen die Peitsche trifft, der stöhnt (eine von drei Varianten, etwas verschieden hoch). Ohne Aufnahme still. */
export function stoehnen(laut = 1) {
  if (!audio()) return;
  probe(zufallAus(PARTY.stoehnen), { laut: 0.8 * laut, rate: streu(0.08) });
}
/**
 * Eigene Aufnahme (Partykeller, VIP: Stöhnen bei der Peitsche — Partykeller/stimme.js) als data:-Adresse abspielen.
 * Beim ersten Mal wird sie entpackt und vermessen (Stille am Anfang weg, Spitze auf 0,9) und danach nach ihrem Inhalt
 * gemerkt. Sie hängt am Regler „Stöhnen beim Peitschenhieb“. → false, wenn sie sich nicht abspielen lässt.
 */
const eigene = new Map(); // daten → { buf, ab, mal } | "laedt"
export function eigeneAufnahme(daten, laut = 1) {
  const a = audio();
  if (!a || typeof daten !== "string" || !daten.startsWith("data:audio/")) return false;
  const e = eigene.get(daten);
  if (e === undefined) {
    if (eigene.size > 40) eigene.clear();
    eigene.set(daten, "laedt");
    try {
      // (selbst entpackt statt fetch: eine strenge Inhaltsrichtlinie ließe data:-Abrufe womöglich nicht zu)
      const roh = atob(daten.slice(daten.indexOf(",") + 1));
      const bytes = new Uint8Array(roh.length);
      for (let i = 0; i < roh.length; i += 1) bytes[i] = roh.charCodeAt(i);
      a.decodeAudioData(bytes.buffer).then((buf) => {
        const werte = buf.getChannelData(0);
        let spitze = 0;
        for (let i = 0; i < werte.length; i += 1) spitze = Math.max(spitze, Math.abs(werte[i]));
        let i = 0;
        while (spitze > 1e-4 && i < werte.length && Math.abs(werte[i]) < spitze * 0.12) i += 1;
        eigene.set(daten, { buf, ab: Math.max(0, i / buf.sampleRate - 0.03), mal: spitze > 1e-4 ? Math.min(4, 0.9 / spitze) : 1 });
        eigeneAufnahme(daten, laut);
      }, () => eigene.delete(daten));
    } catch {
      eigene.delete(daten);
      return false;
    }
    return true;
  }
  if (e === "laedt") return true;
  const g = a.createGain();
  g.gain.value = 0.8 * laut * AUFNAHMEN * raumLaut * (einzelLaut["stoehnen-1"] ?? 1) * e.mal;
  const src = a.createBufferSource();
  src.buffer = e.buf;
  if (panJetzt && a.createStereoPanner) {
    const pan = a.createStereoPanner();
    pan.pan.value = panJetzt;
    src.connect(g).connect(pan).connect(master);
  } else src.connect(g).connect(master);
  src.start(a.currentTime, e.ab, 3);
  return true;
}
/** Ein dumpfer Schlag: jemand wird getroffen oder landet nach einem Wurf auf dem Boden. */
export function schlag(laut = 1) {
  if (!audio()) return;
  if (!probe(PARTY.schlag[0], { laut: 0.6 * laut, rate: streu(0.16) })) klatschen(laut, 1, 0.3, 0);
}
/** Polizeisirene (bis zu 14 s, blendet aus); ab: so viele Sekunden der Aufnahme sind schon vorbei (wer später kommt). */
export function sirene(laut = 1, ab = 0) {
  if (!audio() || ab >= 13.5) return;
  probe(PARTY.sirene[0], { laut: 0.42 * laut, ab: Math.max(0, ab) });
}
/** Die Aufnahmen des Partykellers holen (beim Betreten des Saals). */
export function vorladenParty() {
  for (const liste of Object.values(PARTY)) liste.forEach(lade);
}
/** Zwei Gläser stoßen an. */
export function anstossen(laut = 1) {
  if (!audio()) return;
  if (!probe(PARTY.glaeser[0], { laut: 0.8 * laut, rate: streu(0.14) })) klackHart(0.5 * laut, 2.1);
}
/** Wasser läuft ins Waschbecken. */
export function wasserhahn(laut = 1) {
  if (audio()) probe(PARTY.wasserhahn[0], { laut: 0.6 * laut });
}
/** Klospülung. */
export function klospuelung(laut = 1) {
  if (audio()) probe(PARTY.klospuelung[0], { laut: 0.55 * laut });
}
/** Das Dach fährt (auf oder zu): ein schweres Tor mit Motor. */
export function dachMotor(laut = 1) {
  if (audio()) probe(PARTY.dachMotor[0], { laut: 0.7 * laut, rate: 0.9 });
}
/** Die Düsen unter der Tanzfläche zünden: tiefes Fauchen. */
export function duese(laut = 1) {
  if (audio()) probe(PARTY.duese[0], { laut: 0.55 * laut, rate: 0.85 });
}
/**
 * Eine Rakete platzt. knistern: mit dem Nachknistern (die lange Aufnahme) — sonst nur der Schlag. Die Tonhöhe streut,
 * damit dieselbe Aufnahme nicht dutzendfach gleich klingt. Bis die Aufnahme geladen ist: der alte Behelf.
 */
export function feuerwerk(laut = 1, knistern = false) {
  if (!audio()) return;
  if (!probe(knistern ? PARTY.knistern[0] : PARTY.knall[0], { laut: 0.45 * laut, rate: 0.78 + Math.random() * 0.4 })) knall(laut * 0.5);
}
/** Eine Rakete steigt auf: Zischen, manchmal mit Pfeifen. */
export function raketenstart(laut = 1) {
  if (!audio()) return;
  probe(Math.random() < 0.3 ? PARTY.pfeifen[0] : PARTY.whiz[0], { laut: 0.22 * laut, rate: streu(0.3) });
}

// Raumklang: die Szene sagt, von wo der nächste Klang kommt (−1 links … 1 rechts); gilt nur für die Klänge, die im
// selben Augenblick gestartet werden (danach wieder Mitte)
let panJetzt = 0;
export function richtung(pan) {
  panJetzt = Math.max(-1, Math.min(1, Number(pan) || 0));
  queueMicrotask(() => {
    panJetzt = 0;
  });
}

/** Aufnahme abspielen; false, wenn sie (noch) nicht da ist. als: Name des Reglers, falls nicht der der Aufnahme. */
function probe(name, { start = 0, ab = 0, dauer = null, laut = 1, rate = 1, als = null } = {}) {
  const a = audio();
  const buf = a && puffer.get(name);
  if (!buf || typeof buf === "string") {
    lade(name);
    return false;
  }
  laut *= AUFNAHMEN * raumLaut * einzel(als ?? name); // Aufnahmen sind lauter abgemischt als die erzeugten Klänge
  const t = a.currentTime + Math.max(0, start);
  const src = a.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate;
  const g = a.createGain();
  g.gain.value = laut;
  if (dauer) {
    // weich ausblenden statt abzuschneiden
    g.gain.setValueAtTime(laut, t + Math.max(0, dauer - 0.08));
    g.gain.linearRampToValueAtTime(0.0001, t + dauer);
  }
  if (panJetzt && a.createStereoPanner) {
    const pan = a.createStereoPanner();
    pan.pan.value = panJetzt;
    src.connect(g).connect(pan).connect(master);
  } else src.connect(g).connect(master);
  src.start(t, ab, dauer || undefined);
  return true;
}
const zufallAus = (liste) => liste[Math.floor(Math.random() * liste.length)];

function rauschen(a, dauer) {
  const len = Math.max(1, Math.floor(a.sampleRate * dauer));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = a.createBufferSource();
  src.buffer = buf;
  return src;
}

function ton(a, { freq, typ = "sine", start = 0, dauer = 0.2, laut = 0.3, gleit = null }) {
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = typ;
  osc.frequency.setValueAtTime(freq, t);
  if (gleit) osc.frequency.exponentialRampToValueAtTime(gleit, t + dauer);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(laut, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dauer + 0.05);
}

function knack(a, { start = 0, freq = 2600, laut = 0.5, dauer = 0.05 }) {
  const t = a.currentTime + start;
  const src = rauschen(a, dauer);
  const f = a.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = 2.5;
  const g = a.createGain();
  g.gain.value = laut;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

/** Stein landet im Brett: Klacken mit kurzem Nachklappern; tiefer gefallen = etwas lauter. */
export function klack(tiefe = 1) {
  const a = audio();
  if (!a) return;
  const k = 0.55 + Math.min(1, tiefe / 6) * 0.45;
  knack(a, { freq: 2200, laut: 0.7 * k });
  ton(a, { freq: 190, typ: "triangle", dauer: 0.08, laut: 0.25 * k, gleit: 120 });
  knack(a, { start: 0.07, freq: 3200, laut: 0.22 * k, dauer: 0.03 });
}

/** Stein rutscht oben in den Schlitz. */
export function einwurf() {
  const a = audio();
  if (!a) return;
  knack(a, { freq: 4200, laut: 0.18, dauer: 0.04 });
}

/** Brett wird ausgeleert: viele Steine prasseln heraus. */
export function ausleeren() {
  const a = audio();
  if (!a) return;
  for (let i = 0; i < 14; i += 1) knack(a, { start: i * 0.035 + Math.random() * 0.03, freq: 1800 + Math.random() * 1800, laut: 0.35, dauer: 0.04 });
}

/** Würfeln: kurz in der Hand schütteln, dann fällt der Würfel auf den Tisch (passt zur Flugbahn in maedn3d.js). */
export function wuerfelRollt() {
  const a = audio();
  if (!a) return;
  const rate = 0.95 + Math.random() * 0.1;
  const geschuettelt = probe(zufallAus(PROBEN.schuetteln), { ab: 0.35, dauer: 0.42, laut: 0.75, rate });
  const geworfen = probe(zufallAus(PROBEN.wurf), { start: 0.42, laut: 1, rate });
  if (geschuettelt && geworfen) return;
  const zeiten = [0, 0.09, 0.2, 0.33, 0.45, 0.55, 0.63, 0.7, 0.76];
  zeiten.forEach((t, i) => knack(a, { start: t, freq: 1400 + Math.random() * 1600, laut: 0.55 * (1 - i / zeiten.length) + 0.08, dauer: 0.035 }));
}

/** Spielfigur setzt auf einem Feld auf. */
export function hopp(i = 0) {
  const a = audio();
  if (!a) return;
  knack(a, { freq: 900 + (i % 2) * 220, laut: 0.28, dauer: 0.03 });
}

/** Eine Figur wird rausgeworfen und fliegt heim. */
export function rauswurf() {
  const a = audio();
  if (!a) return;
  knack(a, { freq: 1700, laut: 0.7, dauer: 0.06 });
  ton(a, { freq: 620, typ: "triangle", start: 0.05, dauer: 0.5, laut: 0.18, gleit: 180 });
}

/** Figur erreicht ein Zielfeld. */
export function imZiel() {
  const a = audio();
  if (!a) return;
  ton(a, { freq: 988, dauer: 0.16, laut: 0.12 });
  ton(a, { freq: 1319, start: 0.08, dauer: 0.24, laut: 0.1 });
}

/** Jemand beißt in einen Chip; biss = Sekunden bis der Chip im Mund ist. */
export function knusper(biss = 0.45) {
  const a = audio();
  if (!a) return;
  const i = Math.floor(Math.random() * PROBEN.knusper.length);
  const vorlauf = KNUSPER_VORLAUF[i];
  // Aufnahme so starten, dass ihr Biss auf den Moment fällt, in dem der Chip im Mund ist
  const start = biss - vorlauf;
  if (probe(PROBEN.knusper[i], { start: Math.max(0, start), ab: Math.max(0, -start), laut: 0.9, rate: 0.94 + Math.random() * 0.14 })) return;
  [0.45, 0.58, 0.7, 0.83, 0.95].forEach((t, i) => knack(a, { start: t + Math.random() * 0.03, freq: 2600 + Math.random() * 2400, laut: 0.4 - i * 0.05, dauer: 0.05 }));
}

/** Kissen schwingt durch die Luft. */
export function wusch() {
  const a = audio();
  if (!a) return;
  if (probe(zufallAus(PROBEN.wusch), { laut: 0.6, rate: streu(0.2) })) return;
  const t = a.currentTime;
  const src = rauschen(a, 0.3);
  const f = a.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(500, t);
  f.frequency.exponentialRampToValueAtTime(1800, t + 0.22);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.35, t + 0.12);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

/** Kissen trifft: dumpfer Wumms mit etwas Federrascheln. */
export function kissen() {
  const a = audio();
  if (!a) return;
  if (probe(zufallAus(PROBEN.kissen), { laut: 0.95, rate: streu(0.16) })) return;
  const t = a.currentTime;
  const dumpf = rauschen(a, 0.25);
  const tp = a.createBiquadFilter();
  tp.type = "lowpass";
  tp.frequency.value = 420;
  const g = a.createGain();
  g.gain.value = 1.1;
  dumpf.connect(tp).connect(g).connect(master);
  dumpf.start(t);
  ton(a, { freq: 120, dauer: 0.22, laut: 0.4, gleit: 60 });
  for (let i = 0; i < 5; i += 1) knack(a, { start: 0.04 + i * 0.05 + Math.random() * 0.04, freq: 5000 + Math.random() * 3000, laut: 0.06, dauer: 0.06 });
}

/** Zu viele Chips: ein Rülpser. */
export function ruelpser() {
  const a = audio();
  if (!a) return;
  if (probe(zufallAus(PROBEN.ruelpser), { laut: 0.75, rate: streu(0.2) })) return;
  const t = a.currentTime;
  const osc = a.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(95, t);
  osc.frequency.linearRampToValueAtTime(70, t + 0.45);
  // leichtes Flattern der Stimmbänder
  const lfo = a.createOscillator();
  lfo.frequency.value = 23;
  const lfoG = a.createGain();
  lfoG.gain.value = 18;
  lfo.connect(lfoG).connect(osc.frequency);
  const tp = a.createBiquadFilter();
  tp.type = "lowpass";
  tp.frequency.value = 520;
  tp.Q.value = 6;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.5, t + 0.05);
  g.gain.setValueAtTime(0.5, t + 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  osc.connect(tp).connect(g).connect(master);
  osc.start(t);
  lfo.start(t);
  osc.stop(t + 0.6);
  lfo.stop(t + 0.6);
}

/** Jemand drückt aufs Furzkissen. */
export function furz(laut = 1) {
  const a = audio();
  if (!a) return;
  if (probe(zufallAus(PROBEN.furz), { laut: 0.85 * laut, rate: 0.8 + Math.random() * 0.45 })) return;
  ton(a, { freq: 140, typ: "sawtooth", dauer: 0.22, laut: 0.3 * laut, gleit: 70 });
}

/** Ein Dartpfeil steckt in der Scheibe. */
export function dart(laut = 1) {
  const a = audio();
  if (!a) return;
  knack(a, { freq: 1500, laut: 0.6 * laut, dauer: 0.04 });
  ton(a, { freq: 170, typ: "triangle", dauer: 0.09, laut: 0.3 * laut, gleit: 90 });
}

/** Jemand setzt sich an den Tisch. */
export function plopp() {
  const a = audio();
  if (!a) return;
  if (probe(zufallAus(PROBEN.plopp), { laut: 0.6, rate: streu(0.2) })) return;
  ton(a, { freq: 420, dauer: 0.16, laut: 0.25, gleit: 820 });
}

/** Küsschen: ein kurzer Schmatzer (Partykeller, Geste zu zweit). Seit 26.11.2026 eine Aufnahme; bis sie geladen ist, errechnet. */
export function kuss(laut = 1) {
  const a = audio();
  if (!a) return;
  if (probe(PARTY.kuss[0], { laut: 0.7 * laut, rate: streu(0.1) })) return;
  // Lippen lösen sich: ein sehr kurzer Ton, der steil nach oben zieht, und ein feines Knacken am Ende
  ton(a, { freq: 620, gleit: 2300, dauer: 0.07, laut: 0.16 * laut });
  knack(a, { start: 0.06, freq: 3200, laut: 0.22 * laut, dauer: 0.03 });
}

/** Du bist dran. */
export function dran() {
  const a = audio();
  if (!a) return;
  ton(a, { freq: 880, dauer: 0.18, laut: 0.12 });
  ton(a, { freq: 1320, start: 0.09, dauer: 0.22, laut: 0.1 });
}

export function sieg() {
  const a = audio();
  if (!a) return;
  [523, 659, 784, 1047].forEach((f, i) => ton(a, { freq: f, typ: "triangle", start: i * 0.11, dauer: 0.32, laut: 0.22 }));
}

export function niederlage() {
  const a = audio();
  if (!a) return;
  ton(a, { freq: 392, typ: "triangle", dauer: 0.3, laut: 0.2 });
  ton(a, { freq: 311, typ: "triangle", start: 0.22, dauer: 0.5, laut: 0.2 });
}

// ── Zimmer-Spaß (Gesten, Licht, Fenster, Katze) ────────────────────────────────────────────
// laut: 0–1, die Szene dämpft damit Klänge, die weiter weg passieren.

/** Gefiltertes Rauschen als kurzer Stoß (Klatschen, Platschen, Schnee). */
function stoss(a, { start = 0, dauer = 0.08, typ = "bandpass", freq = 1400, q = 0.9, laut = 0.5 }) {
  const t = a.currentTime + start;
  const src = rauschen(a, dauer);
  const f = a.createBiquadFilter();
  f.type = typ;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = a.createGain();
  g.gain.value = laut;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

/** Ein Ton durch ein Filter (Posaune, Tröte, Miau). punkte: [[Zeit, Frequenz], …] */
function stimme(a, { start = 0, typ = "sawtooth", punkte, filter = 1200, q = 1, laut = 0.3, dauer, vibrato = 0 }) {
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  osc.type = typ;
  osc.frequency.setValueAtTime(punkte[0][1], t);
  for (const [z, f] of punkte.slice(1)) osc.frequency.linearRampToValueAtTime(f, t + z);
  let lfo = null;
  if (vibrato) {
    lfo = a.createOscillator();
    lfo.frequency.value = 6;
    const lg = a.createGain();
    lg.gain.value = vibrato;
    lfo.connect(lg).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + dauer + 0.05);
  }
  const f = a.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = filter;
  f.Q.value = q;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(laut, t + 0.03);
  g.gain.setValueAtTime(laut, t + Math.max(0.04, dauer - 0.08));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  osc.connect(f).connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dauer + 0.05);
}

/** Klatschen: anzahl Klatscher im Abstand (passt zur Handbewegung in scene/gesten.js). */
export function klatschen(laut = 1, anzahl = 5, abstand = 0.3, start = 0.15) {
  const a = audio();
  if (!a) return;
  // echte Klatscher: je Schlag eine andere Aufnahme, leicht versetzt in Tonhöhe und Lautstärke
  if (probe(zufallAus(PROBEN.klatsch), { start, laut: 0.7 * laut, rate: streu(0.14) })) {
    for (let i = 1; i < anzahl; i += 1) probe(zufallAus(PROBEN.klatsch), { start: start + i * abstand, laut: (0.6 + Math.random() * 0.2) * laut, rate: streu(0.14) });
    return;
  }
  for (let i = 0; i < anzahl; i += 1) {
    const s = start + i * abstand;
    stoss(a, { start: s, dauer: 0.07, freq: 1300 + Math.random() * 400, q: 0.8, laut: 0.9 * laut });
    stoss(a, { start: s + 0.012, dauer: 0.05, typ: "highpass", freq: 2500, q: 0.5, laut: 0.25 * laut });
  }
}

/** Jubeln: Partytröte und eine kleine Fanfare. */
export function jubel(laut = 1) {
  const a = audio();
  if (!a) return;
  if (probe(PROBEN.troete[0], { laut: 0.55 * laut, rate: streu(0.1) })) {
    probe(zufallAus(PROBEN.juhu), { start: 0.3, laut: 0.7 * laut, rate: streu(0.1) });
    return;
  }
  stimme(a, { punkte: [[0, 330], [0.12, 520], [0.5, 560]], filter: 1800, q: 3, laut: 0.22 * laut, dauer: 0.55 });
  [659, 784, 1047].forEach((f, i) => ton(a, { freq: f, typ: "triangle", start: 0.35 + i * 0.09, dauer: 0.28, laut: 0.14 * laut }));
}

/** Schmollen: traurige Posaune, wah wah wah waaah. */
export function schmollen(laut = 1) {
  const a = audio();
  if (!a) return;
  if (probe(PROBEN.posaune[0], { laut: 0.7 * laut })) return;
  [[0, 311], [0.38, 294], [0.76, 277]].forEach(([s, f]) => stimme(a, { start: s, punkte: [[0, f], [0.3, f * 0.97]], filter: 900, q: 2, laut: 0.24 * laut, dauer: 0.34 }));
  stimme(a, { start: 1.14, punkte: [[0, 262], [1.0, 250]], filter: 800, q: 2, laut: 0.24 * laut, dauer: 1.1, vibrato: 9 });
}

/** Tanzen: vier Sekunden Groove (Bass, Bassdrum, Hi-Hat, ein paar Töne obendrauf). */
export function tanzMusik(laut = 1) {
  const a = audio();
  if (!a) return;
  if (probe(PROBEN.tanz[0], { laut: 0.6 * laut })) return;
  const schlag = 0.5;
  const bass = [65.4, 65.4, 98, 98, 110, 110, 87.3, 98];
  const oben = [523, 0, 659, 784, 0, 659, 587, 523, 0, 659, 784, 880, 784, 0, 659, 0];
  for (let i = 0; i < 8; i += 1) {
    const s = i * schlag;
    ton(a, { freq: 150, start: s, dauer: 0.16, laut: 0.5 * laut, gleit: 45 });
    stoss(a, { start: s + schlag / 2, dauer: 0.04, typ: "highpass", freq: 6500, q: 0.4, laut: 0.25 * laut });
    ton(a, { freq: bass[i], typ: "triangle", start: s, dauer: schlag * 0.9, laut: 0.28 * laut });
  }
  oben.forEach((f, i) => f && ton(a, { freq: f, typ: "square", start: i * (schlag / 2), dauer: 0.12, laut: 0.045 * laut }));
}

/** Zensur-Piep (Mittelfinger). */
export function piep(laut = 1) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + 0.05;
  const osc = a.createOscillator();
  osc.frequency.value = 1000;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.16 * laut, t + 0.01);
  g.gain.setValueAtTime(0.16 * laut, t + 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + 0.7);
}

/** Zeigen: kurzes Ping an der Stelle. */
export function ping(laut = 1) {
  const a = audio();
  if (!a) return;
  ton(a, { freq: 1320, dauer: 0.14, laut: 0.14 * laut });
  ton(a, { freq: 1760, start: 0.07, dauer: 0.3, laut: 0.12 * laut });
}

/** Schluckauf: „hick“. */
export function hicks(laut = 1, nurTief = false) {
  const a = audio();
  if (!a) return;
  // nurTief (Partykeller, Nutzer 25.11.2026: „das hohe Hicksen wegmachen“): nur die tiefe Aufnahme (hicks-1, Männerstimme)
  // und ohne Streuung nach oben — hicks-2 ist die hohe Stimme
  if (nurTief) {
    probe(PROBEN.hicks[0], { laut: 0.8 * laut, rate: 0.9 + Math.random() * 0.1 });
    return;
  }
  if (probe(zufallAus(PROBEN.hicks), { laut: 0.8 * laut, rate: streu(0.2) })) return;
  stoss(a, { dauer: 0.03, freq: 2200, q: 1.5, laut: 0.5 * laut });
  stimme(a, { typ: "triangle", punkte: [[0, 620], [0.05, 1350], [0.09, 900]], filter: 3000, laut: 0.3 * laut, dauer: 0.11 });
  stoss(a, { start: 0.07, dauer: 0.04, freq: 3400, q: 2, laut: 0.25 * laut });
}

/** Limo: Flasche zischt, drei Schlucke, „aah“. */
export function schluck(laut = 1) {
  const a = audio();
  if (!a) return;
  if (probe(PROBEN.zisch[0], { laut: 0.45 * laut })) {
    [0.4, 0.66, 0.92].forEach((s, i) => probe(PROBEN.schluck[0], { start: s, laut: 0.75 * laut, rate: 0.94 + i * 0.05 }));
    probe(PROBEN.aah[0], { start: 1.3, laut: 0.6 * laut });
    return;
  }
  stoss(a, { dauer: 0.28, typ: "highpass", freq: 4000, q: 0.5, laut: 0.35 * laut });
  [0.4, 0.66, 0.92].forEach((s) => {
    ton(a, { freq: 190, start: s, dauer: 0.12, laut: 0.35 * laut, gleit: 110 });
    stoss(a, { start: s, dauer: 0.1, typ: "lowpass", freq: 500, q: 1, laut: 0.5 * laut });
  });
  stimme(a, { start: 1.15, punkte: [[0, 240], [0.4, 200]], filter: 1100, q: 4, laut: 0.16 * laut, dauer: 0.45 });
}

// ── Partykeller: einzelne Aufnahmen, die dort anders zusammengesetzt werden als im Spieleabend ──
// Alle ohne erzeugten Ersatz: Fehlt die Aufnahme, bleibt es still (der Nutzer will dort keine erzeugten Töne).
/** Ein Schluck aus dem Glas; mitAah: danach ein zufriedenes „Aah“ (der Kurze auf ex). */
export function einSchluck(laut = 1, mitAah = false) {
  if (!audio()) return;
  probe(zufallAus(PROBEN.schluck), { laut: 0.7 * laut, rate: streu(0.14) });
  if (mitAah) probe(PROBEN.aah[0], { start: 0.55, laut: 0.55 * laut });
}
/** Das Glas wird hingestellt und eingeschenkt: ein kurzes Zischen. */
export function einschenken(laut = 1) {
  if (audio()) probe(PROBEN.zisch[0], { laut: 0.4 * laut, rate: streu(0.1) });
}
/** Jemand übergibt sich: ein tiefes, langes Aufstoßen, dann klatscht es auf den Boden. */
export function kotzen(laut = 1) {
  if (!audio()) return;
  // echte Aufnahme (seit 25.11.2026); solange sie nicht geladen ist, der alte, zusammengesetzte Klang
  if (probe(zufallAus(PARTY.kotzen), { laut: 0.85 * laut, rate: streu(0.12) })) return;
  probe(zufallAus(PROBEN.ruelpser), { laut: 0.8 * laut, rate: 0.62 });
  probe(zufallAus(PROBEN.platsch), { start: 0.55, laut: 0.8 * laut, rate: 0.7 });
  probe(zufallAus(PROBEN.platsch), { start: 0.85, laut: 0.6 * laut, rate: 0.85 });
}
/** Ausgerutscht: es zischt weg und plumpst. */
export function ausrutschen(laut = 1) {
  if (!audio()) return;
  probe(zufallAus(PROBEN.wusch), { laut: 0.6 * laut, rate: 1.25 });
  probe(zufallAus(PROBEN.kissen), { start: 0.5, laut: 0.7 * laut, rate: 0.7 });
}
/** Nur die Tröte (ohne Jubel). */
export function troete(laut = 1) {
  if (audio()) probe(PROBEN.troete[0], { laut: 0.6 * laut, rate: streu(0.12) });
}
/** Ein harter Knall: Konfetti-Kanone, Luftballon platzt (ein Plopp, viel tiefer und lauter abgespielt). */
export function knall(laut = 1) {
  if (!audio()) return;
  probe(zufallAus(PROBEN.plopp), { laut: 1.0 * laut, rate: 0.5 });
  probe(zufallAus(PROBEN.klatsch), { laut: 0.6 * laut, rate: 0.6 });
}
/** Die Menge staunt („Ohhh“) — beim Drop, bei Funken. */
export function staunen(laut = 1) {
  if (audio()) probe(zufallAus(PROBEN.staunen), { laut: 0.7 * laut, rate: streu(0.1) });
}
/** Etwas Hartes trifft etwas Hartes (Puck an Bande oder Schläger): der Aufprall eines Würfels, höher abgespielt. */
export function klackHart(laut = 1, hoch = 1) {
  if (audio()) probe(zufallAus(PROBEN.wurf), { ab: 0.02, dauer: 0.16, laut: 0.7 * laut, rate: 1.5 * hoch * streu(0.2) });
}

/** Geplatzt: Luft entweicht flatternd wie aus einem Luftballon, dann landet er. */
export function ballon(laut = 1) {
  const a = audio();
  if (!a) return;
  if (probe(PROBEN.ballon[0], { laut: 0.75 * laut, dauer: 1.75 })) {
    probe(zufallAus(PROBEN.plopp), { start: 1.65, laut: 0.5 * laut, rate: 0.8 });
    return;
  }
  const t = a.currentTime;
  const osc = a.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(460, t);
  osc.frequency.exponentialRampToValueAtTime(130, t + 1.5);
  const lfo = a.createOscillator();
  lfo.frequency.value = 31;
  const lg = a.createGain();
  lg.gain.value = 70;
  lfo.connect(lg).connect(osc.frequency);
  const f = a.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 900;
  f.Q.value = 2.5;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.45 * laut, t + 0.04);
  g.gain.setValueAtTime(0.45 * laut, t + 1.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.55);
  osc.connect(f).connect(g).connect(master);
  osc.start(t);
  lfo.start(t);
  osc.stop(t + 1.6);
  lfo.stop(t + 1.6);
  stoss(a, { dauer: 1.3, typ: "highpass", freq: 3000, q: 0.4, laut: 0.12 * laut });
  ton(a, { freq: 300, start: 1.65, dauer: 0.16, laut: 0.25 * laut, gleit: 700 });
}

/** Lichtschalter klickt. */
export function schalter() {
  const a = audio();
  if (!a) return;
  if (probe(zufallAus(PROBEN.schalter), { laut: 0.7 })) return;
  knack(a, { freq: 3800, laut: 0.45, dauer: 0.025 });
  knack(a, { start: 0.03, freq: 1600, laut: 0.25, dauer: 0.03 });
}

/** Licht aus: tiefes Grollen, das ein bisschen unheimlich klingt. */
export function dunkel() {
  const a = audio();
  if (!a) return;
  ton(a, { freq: 55, start: 0.05, dauer: 2.2, laut: 0.3 });
  ton(a, { freq: 58.3, start: 0.05, dauer: 2.2, laut: 0.25 });
  stoss(a, { start: 0.05, dauer: 1.6, typ: "lowpass", freq: 260, q: 0.7, laut: 0.35 });
}

/** Knarzen (Fenster, Dielen im Dunkeln). */
export function knarzen(laut = 1) {
  const a = audio();
  if (!a) return;
  if (probe(zufallAus(PROBEN.knarzen), { laut: 0.7 * laut, rate: streu(0.24) })) return;
  const t = a.currentTime;
  const osc = a.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(80 + Math.random() * 30, t);
  osc.frequency.linearRampToValueAtTime(130 + Math.random() * 40, t + 0.55);
  const lfo = a.createOscillator();
  lfo.frequency.value = 14 + Math.random() * 6;
  const lg = a.createGain();
  lg.gain.value = 35;
  lfo.connect(lg).connect(osc.frequency);
  const f = a.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 700;
  f.Q.value = 7;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.35 * laut, t + 0.08);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  osc.connect(f).connect(g).connect(master);
  osc.start(t);
  lfo.start(t);
  osc.stop(t + 0.65);
  lfo.stop(t + 0.65);
}

// Wind am offenen Fenster: leises Rauschen, solange es offen ist
let wind = null;
export function windAn(an) {
  const a = audio();
  if (!a) return;
  if (an && !wind) {
    const len = a.sampleRate * 2;
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const f = a.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 480;
    f.Q.value = 0.8;
    const lfo = a.createOscillator();
    lfo.frequency.value = 0.23;
    const lg = a.createGain();
    lg.gain.value = 220;
    lfo.connect(lg).connect(f.frequency);
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.09, a.currentTime + 0.8);
    src.connect(f).connect(g).connect(master);
    src.start();
    lfo.start();
    wind = { src, lfo, g };
  } else if (!an && wind) {
    const w = wind;
    wind = null;
    const t = a.currentTime;
    w.g.gain.cancelScheduledValues(t);
    w.g.gain.setValueAtTime(Math.max(0.0001, w.g.gain.value), t);
    w.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    w.src.stop(t + 0.65);
    w.lfo.stop(t + 0.65);
  }
}

/** Schnee vom Fensterbrett holen: knirschen. */
export function schneeKnirschen(laut = 1) {
  const a = audio();
  if (!a) return;
  if (probe(zufallAus(PROBEN.schnee), { laut: 0.8 * laut, rate: streu(0.16) })) return;
  for (let i = 0; i < 6; i += 1) knack(a, { start: i * 0.06 + Math.random() * 0.03, freq: 3000 + Math.random() * 2500, laut: 0.25 * laut, dauer: 0.05 });
  stoss(a, { dauer: 0.35, typ: "lowpass", freq: 900, q: 0.6, laut: 0.25 * laut });
}

/** Schneeball klatscht auf. */
export function platsch(laut = 1) {
  const a = audio();
  if (!a) return;
  if (probe(zufallAus(PROBEN.platsch), { laut: 0.9 * laut, rate: streu(0.2) })) return;
  stoss(a, { dauer: 0.18, typ: "lowpass", freq: 700, q: 0.7, laut: 0.9 * laut });
  for (let i = 0; i < 4; i += 1) knack(a, { start: 0.02 + i * 0.03, freq: 2500 + Math.random() * 3000, laut: 0.25 * laut, dauer: 0.04 });
}

/**
 * Hüpfburg (Partykeller, Runde 71): Landung auf dem Luftpolster — ein dumpfer Plumps, je höher man kam, desto tiefer und
 * lauter (staerke 0 … 1). Aufnahme: der Kissenschlag (CC0, README), tiefer abgespielt — eine freie Aufnahme einer echten
 * Hüpfburg gab es nicht (Freesound hatte unter CC0 nur einen Synthie-Klang; eine hüpfburg.ogg im Klang-Ordner würde sich
 * hier anschließen lassen). Erzeugt nur, solange die Aufnahme noch lädt.
 */
export function huepfburg(laut = 1, staerke = 0.2) {
  const a = audio();
  if (!a || laut <= 0) return;
  if (probe(zufallAus(PROBEN.kissen), { laut: (0.3 + 0.45 * staerke) * laut, rate: (0.8 - 0.24 * staerke) * streu(0.1), als: "huepfburg" })) return;
  laut *= einzel("huepfburg");
  if (laut <= 0) return;
  stoss(a, { dauer: 0.22, typ: "lowpass", freq: 300, q: 0.8, laut: (0.3 + 0.4 * staerke) * laut });
}

/** Aufs Sofa geplumpst. */
export function plumps(laut = 1) {
  const a = audio();
  if (!a) return;
  // ein Kissenschlag, tiefer abgespielt: klingt nach Hinsetzen ins Polster
  if (probe(zufallAus(PROBEN.kissen), { laut: 0.8 * laut, rate: 0.6 + Math.random() * 0.1 })) return;
  ton(a, { freq: 95, dauer: 0.3, laut: 0.5 * laut, gleit: 48 });
  stoss(a, { dauer: 0.25, typ: "lowpass", freq: 380, q: 0.8, laut: 0.7 * laut });
}

/** Die Katze miaut (zwei Formanten über einer Sägezahn-Stimme, „mi-auu“). */
export function miau(laut = 1) {
  const a = audio();
  if (!a) return;
  if (probe(zufallAus(PROBEN.miau), { laut: 0.75 * laut, rate: streu(0.2) })) return;
  const t = a.currentTime;
  const hoch = 0.9 + Math.random() * 0.25;
  const osc = a.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(470 * hoch, t);
  osc.frequency.linearRampToValueAtTime(720 * hoch, t + 0.18);
  osc.frequency.linearRampToValueAtTime(520 * hoch, t + 0.62);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.32 * laut, t + 0.06);
  g.gain.setValueAtTime(0.3 * laut, t + 0.45);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.66);
  for (const [f0, f1, f2, q, v] of [[750, 1150, 650, 6, 1], [1700, 2100, 1250, 9, 0.6]]) {
    const f = a.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.linearRampToValueAtTime(f1, t + 0.2);
    f.frequency.linearRampToValueAtTime(f2, t + 0.6);
    const fg = a.createGain();
    fg.gain.value = v * 3;
    osc.connect(f).connect(fg).connect(g);
  }
  g.connect(master);
  osc.start(t);
  osc.stop(t + 0.7);
}

/** Schnurren: tiefes, schnell pulsierendes Brummen mit Atemzügen. */
export function schnurren(dauer = 4, laut = 1) {
  const a = audio();
  if (!a) return;
  if (probe(PROBEN.schnurren[0], { laut: 0.85 * laut, dauer: Math.min(5.9, dauer) })) return;
  const t = a.currentTime;
  const len = Math.floor(a.sampleRate * dauer);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  const sr = a.sampleRate;
  let tief = 0;
  for (let i = 0; i < len; i += 1) {
    const s = i / sr;
    tief += ((Math.random() * 2 - 1) - tief) * 0.04; // weiches Rauschen
    const puls = 0.55 + 0.45 * Math.sign(Math.sin(s * Math.PI * 2 * 25)); // ~25 Schläge je Sekunde
    const atem = 0.45 + 0.55 * Math.abs(Math.sin((s * Math.PI) / 1.25)); // ein- und ausatmen
    const rand = Math.min(1, s / 0.3, (dauer - s) / 0.4);
    d[i] = tief * puls * atem * rand * 4;
  }
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = 320;
  const g = a.createGain();
  g.gain.value = 0.7 * laut;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

/**
 * Bällebad (Partykeller, Runde 69): Plastikbälle klackern durcheinander. staerke 0 … 1: aus dem Sprung mehr und länger
 * als beim Hineinsteigen. Aufnahmen (CC0, README): das Prasseln eines Würfelwurfs, beim Sprung dazu das Schütteln und ein
 * weicher Kissen-Plumps — im Browser erzeugte Klänge wirkten auf den Nutzer billig (docs/ARBEITSWEISE-SPIELE.md, Klänge).
 * Erzeugt nur, solange die Aufnahme noch lädt.
 */
export function baellebad(laut = 1, staerke = 0.3) {
  const a = audio();
  if (!a || laut <= 0) return;
  if (probe(zufallAus(PROBEN.wurf), { laut: (0.55 + staerke * 0.45) * laut, rate: streu(0.2) * 1.08, als: "baellebad" })) {
    if (staerke > 0.5) {
      probe(zufallAus(PROBEN.schuetteln), { start: 0.06, laut: 0.45 * staerke * laut, rate: streu(0.2), als: "baellebad" });
      probe(zufallAus(PROBEN.kissen), { laut: 0.35 * staerke * laut, rate: 0.75 + Math.random() * 0.1, als: "baellebad" });
    }
    return;
  }
  laut *= einzel("baellebad");
  if (laut <= 0) return;
  stoss(a, { dauer: 0.2, typ: "lowpass", freq: 380, q: 0.7, laut: (0.45 + staerke * 0.5) * laut });
  const n = Math.round(9 + staerke * 21);
  const lang = 0.3 + staerke * 0.5;
  for (let i = 0; i < n; i += 1) {
    const start = Math.random() ** 1.7 * lang;
    knack(a, { start, freq: 1100 + Math.random() * 1700, laut: (0.1 + Math.random() * 0.14) * laut * (1 - (start / lang) * 0.6), dauer: 0.02 + Math.random() * 0.025 });
  }
}
