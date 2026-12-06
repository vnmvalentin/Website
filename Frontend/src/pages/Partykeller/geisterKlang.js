// geisterKlang.js — der Ton der Geisterbahn (Runde 71; in Runde 73 neu gebaut, Nutzer: „nicht die sounds … von lights out
// nehmen da es nicht passt zu unserem game“). Nur wer selbst fährt, hört ihn; jedes Geräusch hängt an derselben Zeitachse
// wie die Bilder (geisterbahn.js fahrplan/schreckZeiten/stilleHalte, scene/geisterSchreck3d.js): tau = Sekunden seit der
// Abfahrt des eigenen Wagens. Wer mitten in der Fahrt dazukommt (neu geladen), hört ab dort weiter.
//
// Eigener Ton-Kontext: Eingang → Begrenzer → Lautstärke (Partykeller-Lautstärke × Regler „Geisterbahn“, stumm) → Ausgang,
// dazu ein kurzer Hall (Keller, Stein) und Klänge im Raum (HRTF: man hört, ob etwas links, rechts, oben oder hinter einem
// ist). Aufnahmen nur aus dem Partykeller selbst (public/media/spieleabend/klang, alle CC0, Quellen in der README dort):
// Holz knarrt, Luftstoß, Regen, Donner. Alles andere entsteht hier im Browser, ohne Datei: Brummen und Luftzug im Keller,
// Rollen und Schienenstöße (der Wagen klingt, solange er fährt — wenn er steht, wird es still), Herzschlag (nur in den
// Halten), Geisterheulen, Schrei, Glas, Fledermäuse, Spinnenklicken, mahlender Stein, Flüstern, Kirmesorgel hinter der
// falschen Tür (eigene Melodie), Aufzugsmotor, Schreck-Schlag (tiefer Stoß + schräger Akkord, direkt im Kopf).
// Was noch fehlt und besser als Aufnahme wäre: docs/partykeller/klang-lieferung/GEISTERBAHN-WUNSCHLISTE.md.
import { abonniere, einzel, getLautstaerke, isMuted } from "../Spieleabend/sound.js";
import { AUFZUEGE, GEISTER, KULISSE, RAEUME, fahrplan, ortBei, raumBei, schreckZeiten, standBei, stilleHalte } from "./geisterbahn.js";

/** vor: Lautstärke vor dem Begrenzer; nach: Verstärkung dahinter (bei 100 % Lautstärke). */
export const PEGEL = { vor: 0.46, nach: 1.0 }; // (Runde 77: vor 0,55 → 0,46 — mit dem weicheren Begrenzer schlugen Spitzen sonst knapp über 1)

const T = GEISTER.tief;
const B = GEISTER.boden;
const H = GEISTER.haus;
const R = Object.fromEntries(RAEUME.map((q) => [q.name, q]));
const ORDNER = "/media/spieleabend/klang/";
const AUFNAHMEN = ["knarzen-1", "knarzen-2", "wusch-1", "wusch-2", "wusch-3", "regen", "donner"];
/**
 * Geräusche so viele Sekunden vorher einplanen: genug für die Verzögerung bis zum Lautsprecher (ctx.outputLatency, mit
 * dem großen Puffer — siehe vorbereiten — rund 0,1 s), die beim Einplanen abgezogen wird; dann sitzen sie genau auf dem Bild.
 */
const VORLAUF = 0.3;

let ton = null; // { ctx, eingang, hallRein, nachher, messer, puffer, grund }
let laden = null;
let runde = 0; // (zählt hoch bei jedem Vorbereiten und Ende: ein spätes Laden einer alten Fahrt fängt nichts mehr an)
let abmelden = null;
let letzte = -1;
let letztesS = -1;
let gesetzt = -1;
let naechsterSchlag = 0;
let naechstesKnistern = 0;
let raumJetzt;
let messung = { spitze: 0, quadrate: 0, n: 0 };
let messPuffer = null;

function pegel() {
  if (!ton) return;
  const v = isMuted() ? 0 : PEGEL.nach * getLautstaerke() * einzel("geisterbahn");
  if (v === gesetzt) return;
  gesetzt = v;
  ton.nachher.gain.setTargetAtTime(v, ton.ctx.currentTime, 0.02);
}

/**
 * Nachhall: dumpfes Rauschen, das ausklingt (Stein, Erde). Runde 77: 1,5 statt 2,2 s lang — er war der größte feste
 * Rechenposten des Tons (ohne ihn gemessen ein Drittel weniger Rechenzeit), und nach 1,5 s ist er ohnehin 36 dB leiser;
 * die letzten 0,3 s laufen weich aus (kein Abriss).
 */
function hallAntwort(ctx) {
  const n = Math.floor(ctx.sampleRate * 1.5);
  const aus = Math.floor(ctx.sampleRate * 0.3);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let k = 0; k < 2; k += 1) {
    const d = b.getChannelData(k);
    let lp = 0;
    for (let i = 0; i < n; i += 1) {
      lp += (Math.random() * 2 - 1 - lp) * 0.32;
      d[i] = lp * Math.exp((-i / ctx.sampleRate) * 2.8) * Math.min(1, i / 300) * Math.min(1, (n - i) / aus);
    }
  }
  return b;
}

/** Ton vorbereiten (beim Einsteigen; lädt die Aufnahmen, solange der Wagen noch am Einstieg steht). */
export function vorbereiten() {
  if (laden) return laden;
  const meine = ++runde;
  const AC = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;
  if (!AC) {
    laden = Promise.resolve(null);
    return laden;
  }
  let ctx;
  // Runde 77 (Nutzer: „Der Sound in der Geisterbahn knirscht manchmal“): großer Puffer („playback“ statt des kleinsten,
  // den der Browser schafft). Gemessen setzte der Ton der Geisterbahn sonst selbst auf einem schnellen Rechner zweimal kurz
  // aus (am falschen Ausgang: Orgel, dann der Schreck) — auf einem langsameren oder neben dem Streamen öfter, und ein
  // Aussetzer knackt. Hier wird nichts gespielt, das auf eine Taste antworten müsste: Alles ist vorher eingeplant, und die
  // längere Verzögerung zieht schritt() beim Einplanen ab.
  try {
    ctx = new AC({ latencyHint: "playback" });
  } catch {
    try {
      ctx = new AC();
    } catch {
      laden = Promise.resolve(null);
      return laden;
    }
  }
  const eingang = ctx.createGain();
  eingang.gain.value = PEGEL.vor;
  // Begrenzer: Runde 77 weicher (vorher Einsatz bei −7 dB, Knie 3, 16 : 1, 2 ms) — so schnell griff er bei den tiefen
  // Schlägen (50–75 Hz, eine Schwingung dauert 13–20 ms) mitten in die Welle und verzerrte sie hörbar
  const begrenzer = ctx.createDynamicsCompressor();
  begrenzer.threshold.value = -9;
  begrenzer.knee.value = 8;
  begrenzer.ratio.value = 10;
  begrenzer.attack.value = 0.006;
  begrenzer.release.value = 0.22;
  const nachher = ctx.createGain();
  nachher.gain.value = 0;
  const messer = ctx.createAnalyser();
  messer.fftSize = 2048;
  const hall = ctx.createConvolver();
  hall.buffer = hallAntwort(ctx);
  const hallRein = ctx.createGain();
  hallRein.gain.value = 0.15;
  hallRein.connect(hall);
  hall.connect(eingang);
  eingang.connect(begrenzer);
  begrenzer.connect(nachher);
  nachher.connect(ctx.destination);
  nachher.connect(messer);
  ton = { ctx, eingang, hallRein, nachher, messer, puffer: new Map(), grund: null, weiss: null, braun: null, fackeln: null };
  pegel();
  abmelden = abonniere(pegel);
  ctx.resume?.().catch(() => {});
  laden = Promise.all(
    AUFNAHMEN.map(async (name) => {
      try {
        const r = await fetch(ORDNER + name + ".ogg");
        if (!r.ok) return;
        const buf = await ctx.decodeAudioData(await r.arrayBuffer());
        if (meine === runde && ton?.ctx === ctx) ton.puffer.set(name, buf);
      } catch {
        // (Browser ohne Ogg: der erzeugte Klang springt ein)
      }
    }),
  )
    .then(() => (meine === runde ? ton : null))
    .catch(() => null);
  return laden;
}

// ── Bausteine ──
function weiss() {
  if (!ton.weiss) {
    const c = ton.ctx;
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    ton.weiss = b;
  }
  return ton.weiss;
}
function braun() {
  if (!ton.braun) {
    const c = ton.ctx;
    const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
    const d = b.getChannelData(0);
    let l = 0;
    for (let i = 0; i < d.length; i += 1) {
      l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = l * 3.5;
    }
    ton.braun = b;
  }
  return ton.braun;
}

/** Wohin ein Klang geht: an einen Ort im Raum (HRTF) oder, ohne Ort, direkt in den Kopf. → Eingangsknoten */
function ziel(o, { ref = 1.6, hall = 0.4 } = {}) {
  const c = ton.ctx;
  const g = c.createGain();
  let aus = g;
  if (o) {
    const p = c.createPanner();
    p.panningModel = "HRTF";
    p.distanceModel = "inverse";
    p.refDistance = ref;
    p.rolloffFactor = 1.1;
    p.maxDistance = 80;
    if (p.positionX) {
      p.positionX.value = o.x;
      p.positionY.value = o.y;
      p.positionZ.value = o.z;
    } else p.setPosition(o.x, o.y, o.z);
    g.connect(p);
    aus = p;
  }
  aus.connect(ton.eingang);
  if (hall > 0) {
    const h = c.createGain();
    h.gain.value = hall;
    aus.connect(h);
    h.connect(ton.hallRein);
  }
  return g;
}

/** Hüllkurve: an (s) hoch auf laut, halten, ab (s) ausklingen. */
function huelle(param, t, an, halten, ab, laut) {
  param.setValueAtTime(0.0001, t);
  param.linearRampToValueAtTime(laut, t + an);
  param.setValueAtTime(laut, t + an + halten);
  param.exponentialRampToValueAtTime(0.0001, t + an + halten + ab);
  return t + an + halten + ab;
}

/** Gefiltertes Rauschen (weiß oder braun), Filter wandert von freq nach bis. */
function rauschen(z, t, { dauer = 0.3, an = 0.005, halten = 0, freq = 1000, bis = 0, q = 1, art = "bandpass", laut = 0.4, tief = false } = {}) {
  const c = ton.ctx;
  const s = c.createBufferSource();
  s.buffer = tief ? braun() : weiss();
  s.loop = true;
  const f = c.createBiquadFilter();
  f.type = art;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (bis) f.frequency.exponentialRampToValueAtTime(bis, t + an + halten + dauer);
  const g = c.createGain();
  const ende = huelle(g.gain, t, an, halten, dauer, laut);
  s.connect(f);
  f.connect(g);
  g.connect(z);
  s.start(t, Math.random() * 1.5);
  s.stop(ende + 0.05);
}

/** Ein Ton (Schwinger) mit Gleiten und Zittern. */
function schwinger(z, t, { freq = 440, bis = 0, gleit = 0.3, art = "sine", an = 0.005, halten = 0, dauer = 0.3, laut = 0.3, zitter = 0, zitterF = 6, verstimmt = 0 } = {}) {
  const c = ton.ctx;
  const o = c.createOscillator();
  o.type = art;
  o.frequency.setValueAtTime(freq, t);
  if (bis) o.frequency.exponentialRampToValueAtTime(bis, t + gleit);
  if (verstimmt) o.detune.value = verstimmt;
  const g = c.createGain();
  const ende = huelle(g.gain, t, an, halten, dauer, laut);
  if (zitter) {
    const l = c.createOscillator();
    l.frequency.value = zitterF;
    const lg = c.createGain();
    lg.gain.value = freq * zitter;
    l.connect(lg);
    lg.connect(o.frequency);
    l.start(t);
    l.stop(ende + 0.05);
  }
  o.connect(g);
  g.connect(z);
  o.start(t);
  o.stop(ende + 0.05);
  return o;
}

/** Aufnahme abspielen (wenn geladen). → ob sie lief */
function aufnahme(name, z, t, { laut = 0.6, rate = 1 } = {}) {
  const buf = ton.puffer.get(name);
  if (!buf) return false;
  const c = ton.ctx;
  const s = c.createBufferSource();
  s.buffer = buf;
  s.playbackRate.value = rate;
  const g = c.createGain();
  g.gain.value = laut;
  s.connect(g);
  g.connect(z);
  s.start(t);
  return true;
}
const eine = (namen) => namen[Math.floor(Math.random() * namen.length)];

// ── Geräusche (t: Startzeit im Ton-Kontext; o: Ort {x, y, z} oder null = im Kopf) ──
/** Holz knarrt (Aufnahme; sonst ein Ruckelton durch ein enges Filter). */
function knarz(t, o, laut = 0.5, rate = 1) {
  const z = ziel(o, { hall: 0.45 });
  if (aufnahme(eine(["knarzen-1", "knarzen-2"]), z, t, { laut, rate: rate * (0.94 + Math.random() * 0.12) })) return;
  const c = ton.ctx;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 650 * rate;
  f.Q.value = 5;
  f.connect(z);
  const o2 = c.createOscillator();
  o2.type = "sawtooth";
  o2.frequency.setValueAtTime(70 * rate, t);
  o2.frequency.linearRampToValueAtTime(115 * rate, t + 0.35);
  o2.frequency.linearRampToValueAtTime(58 * rate, t + 0.85);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  for (let i = 0; i < 26; i += 1) g.gain.setTargetAtTime(Math.random() * laut * 1.6, t + i * 0.034, 0.006);
  g.gain.setTargetAtTime(0, t + 0.88, 0.01);
  o2.connect(g);
  g.connect(f);
  o2.start(t);
  o2.stop(t + 0.95);
}

/** Luftstoß (Aufnahme; sonst Rauschen, dessen Filter hoch und wieder runter zieht). */
function wusch(t, o, laut = 0.5, rate = 1) {
  const z = ziel(o, { hall: 0.25, ref: 1.2 });
  if (aufnahme(eine(["wusch-1", "wusch-2", "wusch-3"]), z, t, { laut, rate })) return;
  rauschen(z, t, { an: 0.12, dauer: 0.35, freq: 400 * rate, bis: 2200 * rate, q: 1.2, laut: laut * 0.8 });
}

/** Ferner Donner (Aufnahme; sonst tiefes Grollen). */
function donner(t, laut = 0.6) {
  const z = ziel(null, { hall: 0.2 });
  if (aufnahme("donner", z, t, { laut, rate: 0.9 + Math.random() * 0.15 })) return;
  rauschen(z, t, { an: 0.08, halten: 0.6, dauer: 3.2, freq: 140, bis: 50, q: 0.7, art: "lowpass", laut: laut * 1.4, tief: true });
}

/**
 * Der Schreck-Schlag, direkt im Kopf: tiefer Stoß (fällt von 120 auf 36 Hz), Aufprall-Rauschen, darüber ein schräger
 * Streicherakkord (fünf eng beieinander liegende Töne, die nach unten rutschen) und ein hoher Kreischton.
 */
function stinger(t, stark = 1) {
  const z = ziel(null, { hall: 0.55 });
  schwinger(z, t, { freq: 120, bis: 36, gleit: 0.7, an: 0.003, halten: 0.05, dauer: 1.0, laut: 0.95 * stark });
  rauschen(z, t, { an: 0.002, dauer: 0.55, freq: 3200, bis: 260, q: 0.6, art: "lowpass", laut: 0.75 * stark });
  for (const [i, f] of [466, 494, 523, 554, 587].entries()) {
    schwinger(z, t + 0.01, { freq: f, bis: f * 0.93, gleit: 1.5, art: "sawtooth", an: 0.012, halten: 0.25, dauer: 1.3, laut: 0.07 * stark, zitter: 0.012, zitterF: 5 + i, verstimmt: (i - 2) * 9 });
  }
  schwinger(z, t + 0.02, { freq: 1760, bis: 1420, gleit: 0.9, art: "sawtooth", an: 0.01, halten: 0.1, dauer: 0.9, laut: 0.05 * stark, zitter: 0.02, zitterF: 11 });
}

/** Schrei: zwei leicht verstimmte Sägezähne durch drei Formanten („Aaah“), Tonhöhe springt hoch und fällt. */
function schrei(t, o, laut = 0.6, tief = false) {
  const c = ton.ctx;
  const z = ziel(o, { hall: 0.5, ref: 2 });
  const f0 = tief ? 210 : 480;
  const dauer = tief ? 1.5 : 1.3;
  const sum = c.createGain();
  const g = c.createGain();
  huelle(g.gain, t, 0.02, 0.45, dauer - 0.47, laut);
  for (const [f, q, k] of [[tief ? 650 : 850, 6, 1], [tief ? 1050 : 1250, 8, 0.6], [2900, 10, 0.35]]) {
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = f;
    bp.Q.value = q;
    const kg = c.createGain();
    kg.gain.value = k * 3.2;
    sum.connect(bp);
    bp.connect(kg);
    kg.connect(g);
  }
  g.connect(z);
  for (const d of [0, 9]) {
    const s = c.createOscillator();
    s.type = "sawtooth";
    s.detune.value = d;
    s.frequency.setValueAtTime(f0, t);
    s.frequency.exponentialRampToValueAtTime(f0 * 1.4, t + 0.14);
    s.frequency.exponentialRampToValueAtTime(f0 * 0.78, t + dauer);
    const l = c.createOscillator();
    l.frequency.value = 6.5 + d * 0.1;
    const lg = c.createGain();
    lg.gain.value = f0 * 0.035;
    l.connect(lg);
    lg.connect(s.frequency);
    s.connect(sum);
    s.start(t);
    l.start(t);
    s.stop(t + dauer + 0.05);
    l.stop(t + dauer + 0.05);
  }
  rauschen(z, t, { an: 0.02, halten: 0.3, dauer: dauer - 0.3, freq: 2200, q: 0.8, laut: laut * 0.18 });
}

/** Geisterheulen „Huuuu“: weicher Ton mit Zittern, durch ein „U“-Filter, mit Hauch. */
function huuu(t, o, dauer = 3, laut = 0.3, f0 = 150) {
  const c = ton.ctx;
  const z = ziel(o, { hall: 0.6, ref: 2.5 });
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 620;
  lp.Q.value = 4;
  lp.connect(z);
  for (const [art, k, d] of [["triangle", 1, 0], ["sine", 0.7, 7]]) {
    const s = c.createOscillator();
    s.type = art;
    s.detune.value = d;
    s.frequency.setValueAtTime(f0 * 0.85, t);
    s.frequency.exponentialRampToValueAtTime(f0 * 1.3, t + dauer * 0.55);
    s.frequency.exponentialRampToValueAtTime(f0 * 0.8, t + dauer);
    const l = c.createOscillator();
    l.frequency.value = 4.6;
    const lg = c.createGain();
    lg.gain.value = f0 * 0.03;
    l.connect(lg);
    lg.connect(s.frequency);
    const g = c.createGain();
    huelle(g.gain, t, dauer * 0.35, dauer * 0.3, dauer * 0.35, laut * k);
    s.connect(g);
    g.connect(lp);
    s.start(t);
    l.start(t);
    s.stop(t + dauer + 0.05);
    l.stop(t + dauer + 0.05);
  }
  rauschen(z, t, { an: dauer * 0.4, halten: dauer * 0.2, dauer: dauer * 0.4, freq: 520, q: 1.4, laut: laut * 0.22 });
}

/** Glas bricht: Krach, dann viele kleine Splitter und helle Klänge. */
function klirren(t, o, laut = 0.8, n = 24) {
  const z = ziel(o, { hall: 0.45, ref: 1.4 });
  rauschen(z, t, { an: 0.002, dauer: 0.35, freq: 4200, bis: 2400, q: 0.7, laut: laut * 0.8 });
  for (let i = 0; i < n; i += 1) {
    const ti = t + 0.02 + Math.random() ** 2 * 0.8;
    rauschen(z, ti, { an: 0.001, dauer: 0.03 + Math.random() * 0.1, freq: 3000 + Math.random() * 6000, q: 9, laut: laut * (0.15 + Math.random() * 0.3) });
    if (i % 4 === 0) schwinger(z, ti, { freq: 2400 + Math.random() * 4500, an: 0.001, dauer: 0.3 + Math.random() * 0.5, laut: laut * 0.05 });
  }
}

/** Flattern vieler Flügel: Rauschen, im Flügelschlag an und aus. */
function flattern(t, o, dauer = 1.2, laut = 0.5) {
  const c = ton.ctx;
  const z = ziel(o, { hall: 0.3, ref: 1.2 });
  const s = c.createBufferSource();
  s.buffer = weiss();
  s.loop = true;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1300;
  bp.Q.value = 1.3;
  const schlag = c.createGain();
  schlag.gain.value = 0;
  const lfo = c.createOscillator();
  // (Dreieck statt Rechteck, Runde 77: das Rechteck schaltete das Rauschen 40- bis 50-mal je Sekunde hart an und aus —
  // ein Schnarren statt Flügelschlag)
  lfo.type = "triangle";
  lfo.frequency.value = 19 + Math.random() * 6;
  const lg = c.createGain();
  lg.gain.value = 0.5;
  lfo.connect(lg);
  lg.connect(schlag.gain);
  if (c.createConstantSource) {
    const k = c.createConstantSource();
    k.offset.value = 0.5;
    k.connect(schlag.gain);
    k.start(t);
    k.stop(t + dauer + 0.1);
  }
  const g = c.createGain();
  huelle(g.gain, t, dauer * 0.25, dauer * 0.35, dauer * 0.4, laut);
  s.connect(bp);
  bp.connect(schlag);
  schlag.connect(g);
  g.connect(z);
  s.start(t, Math.random());
  lfo.start(t);
  s.stop(t + dauer + 0.1);
  lfo.stop(t + dauer + 0.1);
}

/** Fledermaus fiept (sehr hoch, kurz, dreimal). */
function fiepen(t, o, laut = 0.08) {
  const z = ziel(o, { hall: 0.2, ref: 1 });
  for (let i = 0; i < 3; i += 1) schwinger(z, t + i * 0.07, { freq: 6800, bis: 9200, gleit: 0.04, an: 0.003, dauer: 0.05, laut });
}

/**
 * Klicken (Spinnenbeine, rieselnder Staub, Fackeln): viele kurze, helle Knackser. Runde 77: zwei Rauschketten im Wechsel,
 * deren Lautstärke für jeden Knackser kurz aufgeht (und deren Filter dazwischen springt, solange sie still sind) — vorher
 * baute jeder Knackser eine eigene Kette (Quelle, Filter, Lautstärke): bei Motor und Staub 40 bis 60 auf einmal.
 * z: fertiges Ziel (sonst eins am Ort o).
 */
function klicks(t, o, dauer = 0.6, laut = 0.3, rate = 16, z = null) {
  const c = ton.ctx;
  const aus = z || ziel(o, { hall: 0.2, ref: 1.2 });
  const ketten = [0, 1].map(() => {
    const s = c.createBufferSource();
    s.buffer = weiss();
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 2;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    s.connect(f);
    f.connect(g);
    g.connect(aus);
    return { s, f, g, frei: t };
  });
  let ende = t;
  let k = 0;
  for (let ti = t; ti < t + dauer; ti += (0.4 + Math.random() * 1.2) / rate) {
    const d = 0.012 + Math.random() * 0.02;
    // (die andere Kette, wenn sie frei ist; sonst die, die es ist; sonst fällt dieser Knackser aus)
    const kk = ketten[k].frei <= ti ? ketten[k] : ketten[1 - k].frei <= ti ? ketten[1 - k] : null;
    if (!kk) continue;
    k = ketten.indexOf(kk) ^ 1;
    kk.f.frequency.setValueAtTime(2500 + Math.random() * 3000, ti);
    kk.g.gain.setValueAtTime(0.0001, ti);
    kk.g.gain.linearRampToValueAtTime(laut * (0.4 + Math.random() * 0.6), ti + 0.001);
    kk.g.gain.exponentialRampToValueAtTime(0.0001, ti + 0.001 + d);
    kk.g.gain.setValueAtTime(0, ti + 0.002 + d);
    kk.frei = ti + 0.003 + d;
    ende = Math.max(ende, kk.frei);
  }
  for (const kk of ketten) {
    kk.s.start(t, Math.random() * 1.5);
    kk.s.stop(ende + 0.02);
  }
}

/** Fauchen (die Spinne). */
function zischen(t, o, dauer = 0.8, laut = 0.5) {
  rauschen(ziel(o, { hall: 0.3, ref: 1.2 }), t, { an: 0.04, halten: dauer * 0.3, dauer: dauer * 0.7, freq: 3800, bis: 2600, q: 0.9, art: "bandpass", laut });
}

/** Stein mahlt auf Stein (Quetschwände): tiefes Rauschen, unruhig, mit Brummen darunter. */
function mahlen(t, o, dauer = 4, laut = 0.4) {
  const c = ton.ctx;
  const z = ziel(o, { hall: 0.5, ref: 2 });
  const s = c.createBufferSource();
  s.buffer = braun();
  s.loop = true;
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 320;
  lp.Q.value = 2;
  const ruck = c.createGain();
  ruck.gain.setValueAtTime(0.6, t);
  // (unruhig, aber gleitend — Runde 77: Sprünge in der Lautstärke knacken digital)
  for (let ti = t; ti < t + dauer; ti += 0.05 + Math.random() * 0.09) ruck.gain.setTargetAtTime(0.35 + Math.random() * 0.9, ti, 0.012);
  const g = c.createGain();
  huelle(g.gain, t, 0.35, Math.max(0, dauer - 0.6), 0.25, laut * 1.5);
  s.connect(lp);
  lp.connect(ruck);
  ruck.connect(g);
  g.connect(z);
  s.start(t, Math.random() * 2);
  s.stop(t + dauer + 0.1);
  // das Brummen darunter durch ein Tiefpassfilter (Runde 77: der Sägezahn ungefiltert schnarrte mit 38 harten Kanten je
  // Sekunde — gemessen der Großteil der über 500 Knackser im Quetschgang)
  const tief = c.createBiquadFilter();
  tief.type = "lowpass";
  tief.frequency.value = 150;
  tief.Q.value = 0.7;
  tief.connect(z);
  schwinger(tief, t, { freq: 38, art: "sawtooth", an: 0.35, halten: Math.max(0, dauer - 0.6), dauer: 0.25, laut: laut * 0.3 });
}

/** Dumpfer Schlag (Tür, Aufzug, Ruck). */
function rumms(t, o, laut = 0.5, freq = 70) {
  const z = ziel(o, { hall: 0.5 });
  schwinger(z, t, { freq: freq * 1.6, bis: freq * 0.55, gleit: 0.22, an: 0.002, dauer: 0.4, laut });
  rauschen(z, t, { an: 0.001, dauer: 0.16, freq: 600, bis: 150, art: "lowpass", laut: laut * 0.6 });
}

/** Metall schlägt (Riegel, Kette): unharmonische Teiltöne, kurz. */
function metall(t, o, laut = 0.4, hoch = 1) {
  const z = ziel(o, { hall: 0.55 });
  for (const [f, d, k] of [[523, 1.1, 1], [1307, 0.7, 0.6], [2217, 0.45, 0.45], [3150, 0.3, 0.3]]) schwinger(z, t, { freq: f * hoch, an: 0.001, dauer: d, laut: laut * 0.16 * k });
  rauschen(z, t, { an: 0.001, dauer: 0.06, freq: 2500, art: "highpass", laut: laut * 0.5 });
}

/** Aufzugsmotor: tiefes Surren mit Zittern; tempo > 1 = schneller (höher). */
function motor(t, o, dauer = 5, laut = 0.3, tempo = 1) {
  const c = ton.ctx;
  const z = ziel(o, { hall: 0.4, ref: 2.5 });
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 240 * tempo;
  lp.Q.value = 3;
  lp.connect(z);
  for (const [f, k] of [[46 * tempo, 1], [92.6 * tempo, 0.6], [139 * tempo, 0.25]]) {
    const g = c.createGain();
    huelle(g.gain, t, 0.35, Math.max(0, dauer - 0.7), 0.35, laut * k);
    const s = c.createOscillator();
    s.type = "sawtooth";
    s.frequency.setValueAtTime(f * 0.7, t);
    s.frequency.linearRampToValueAtTime(f, t + 0.4);
    s.frequency.setValueAtTime(f, t + Math.max(0.4, dauer - 0.4));
    s.frequency.linearRampToValueAtTime(f * 0.6, t + dauer);
    s.connect(g);
    g.connect(lp);
    s.start(t);
    s.stop(t + dauer + 0.05);
  }
  klicks(t + 0.3, o, Math.max(0.2, dauer - 0.6), laut * 0.25, 7, z);
}

/** Wassertropfen in einer Höhle. */
function tropfen(t, o, laut = 0.2) {
  schwinger(ziel(o, { hall: 0.8, ref: 1.5 }), t, { freq: 900 + Math.random() * 300, bis: 2100 + Math.random() * 500, gleit: 0.03, an: 0.001, dauer: 0.13, laut });
}

/** Flüstern (unverständlich): Rauschen in Sprachhöhe, die Lautstärke springt wie Silben. */
function fluestern(t, o, dauer = 2, laut = 0.15) {
  const c = ton.ctx;
  const z = ziel(o, { hall: 0.35, ref: 0.8 });
  for (const [f, q, k] of [[2600, 2.5, 1], [5200, 3, 0.5]]) {
    const s = c.createBufferSource();
    s.buffer = weiss();
    s.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = f;
    bp.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    for (let ti = t; ti < t + dauer; ti += 0.06 + Math.random() * 0.1) g.gain.setTargetAtTime(Math.random() < 0.3 ? 0 : Math.random() * laut * k, ti, 0.02);
    g.gain.setTargetAtTime(0, t + dauer, 0.05);
    s.connect(bp);
    bp.connect(g);
    g.connect(z);
    s.start(t, Math.random());
    s.stop(t + dauer + 0.3);
  }
}

/** Glas singt (wie ein nasser Finger auf dem Rand): zwei fast gleiche Töne schweben gegeneinander. */
function glasSingen(t, o, dauer = 8, laut = 0.07) {
  const z = ziel(o, { hall: 0.6, ref: 2 });
  for (const [f, k] of [[1046, 1], [1051.5, 0.9], [1568, 0.25]]) schwinger(z, t, { freq: f, an: 2.2, halten: Math.max(0, dauer - 3.7), dauer: 1.5, laut: laut * k });
}

/** Brummen einer kaputten Lampe (an = aussetzend wie das Flackern). */
function brummen(t, o, dauer = 1, laut = 0.1, freq = 100, aussetzend = false) {
  const c = ton.ctx;
  const z = ziel(o, { hall: 0.2, ref: 1.2 });
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = freq * 3;
  bp.Q.value = 1.5;
  const g = c.createGain();
  huelle(g.gain, t, 0.03, Math.max(0, dauer - 0.1), 0.07, laut);
  if (aussetzend) {
    const tor = c.createGain();
    tor.gain.setValueAtTime(1, t);
    // (an und aus in 4 ms statt sofort: das Flackern bleibt, das Knacken bei jedem Wechsel nicht — Runde 77)
    for (let ti = t; ti < t + dauer; ti += 0.04 + Math.random() * 0.08) tor.gain.setTargetAtTime(Math.random() < 0.5 ? 0 : 1, ti, 0.004);
    bp.connect(tor);
    tor.connect(g);
  } else bp.connect(g);
  g.connect(z);
  for (const f of [freq, freq * 2]) {
    const s = c.createOscillator();
    s.type = "sawtooth";
    s.frequency.value = f;
    s.connect(bp);
    s.start(t);
    s.stop(t + dauer + 0.05);
  }
}

/** Atmen (der Sensenmann): langsames, tiefes Ein und Aus. */
function atmen(t, o, dauer = 3, laut = 0.2) {
  const z = ziel(o, { hall: 0.4, ref: 1.2 });
  const halb = dauer / 2;
  rauschen(z, t, { an: halb * 0.7, dauer: halb * 0.3, freq: 900, q: 2.5, laut: laut * 0.7 });
  rauschen(z, t + halb, { an: 0.15, halten: halb * 0.3, dauer: halb * 0.55, freq: 520, bis: 380, q: 2, laut });
}

/** Klinge zieht durch die Luft (hohes Schleifen). */
function schliff(t, o, laut = 0.4) {
  rauschen(ziel(o, { hall: 0.4, ref: 1.2 }), t, { an: 0.02, dauer: 0.45, freq: 6500, bis: 2400, q: 6, laut });
}

/** Tür bricht auf: Holzkrach, tiefer Schlag. */
function krach(t, o, laut = 0.8) {
  const z = ziel(o, { hall: 0.5, ref: 2 });
  rauschen(z, t, { an: 0.002, dauer: 0.45, freq: 1800, bis: 300, q: 0.8, art: "lowpass", laut });
  schwinger(z, t, { freq: 90, bis: 40, gleit: 0.3, an: 0.002, dauer: 0.5, laut: laut * 0.8 });
  for (let i = 0; i < 8; i += 1) rauschen(z, t + 0.03 + Math.random() * 0.3, { an: 0.001, dauer: 0.04, freq: 900 + Math.random() * 1800, q: 4, laut: laut * 0.3 });
}

/** Brüllen (der Kürbiskopf): tiefer, rauer Ton durch „Oa“-Formanten. */
function bruellen(t, o, laut = 0.7) {
  const c = ton.ctx;
  const z = ziel(o, { hall: 0.5, ref: 2 });
  const sum = c.createGain();
  const g = c.createGain();
  huelle(g.gain, t, 0.03, 0.5, 0.7, laut);
  for (const [f, q, k] of [[520, 5, 1], [900, 6, 0.6], [2400, 8, 0.2]]) {
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = f;
    bp.Q.value = q;
    const kg = c.createGain();
    kg.gain.value = k * 3;
    sum.connect(bp);
    bp.connect(kg);
    kg.connect(g);
  }
  g.connect(z);
  const s = c.createOscillator();
  s.type = "sawtooth";
  s.frequency.setValueAtTime(95, t);
  s.frequency.exponentialRampToValueAtTime(130, t + 0.2);
  s.frequency.exponentialRampToValueAtTime(70, t + 1.25);
  // (rau: die Tonhöhe flattert sehr schnell)
  const l = c.createOscillator();
  l.frequency.value = 31;
  const lg = c.createGain();
  lg.gain.value = 22;
  l.connect(lg);
  lg.connect(s.frequency);
  s.connect(sum);
  s.start(t);
  l.start(t);
  s.stop(t + 1.3);
  l.stop(t + 1.3);
  rauschen(z, t, { an: 0.02, halten: 0.4, dauer: 0.8, freq: 1100, art: "lowpass", laut: laut * 0.3 });
}

// Kirmesorgel hinter der falschen Tür: eigene kleine Walzermelodie (8 Takte, 3/4), Bass und Nachschlag; gedämpft durch
// die Tür. Ab `aus` leiert sie aus (Tonhöhe fällt um zwei Oktaven, wie ein Band, das stehen bleibt) und verstummt.
const ORGEL_MELODIE = [[67, 1], [72, 1], [76, 1], [79, 2], [76, 1], [77, 1], [76, 1], [74, 1], [72, 2], [67, 1], [69, 1], [74, 1], [77, 1], [81, 2], [77, 1], [76, 1], [74, 1], [72, 1], [71, 2], [67, 1]];
const ORGEL_TAKTE = [[48, [60, 64, 67]], [48, [60, 64, 67]], [43, [59, 62, 67]], [48, [60, 64, 67]], [50, [62, 65, 69]], [50, [62, 65, 69]], [43, [59, 62, 67]], [43, [59, 62, 67]]];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
function orgel(t, o, aus, laut = 0.5) {
  const c = ton.ctx;
  const z = ziel(o, { hall: 0.5, ref: 2.5 });
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1100;
  lp.Q.value = 0.8;
  const bus = c.createGain();
  bus.gain.setValueAtTime(laut, t);
  bus.gain.setValueAtTime(laut, t + aus + 0.3);
  bus.gain.linearRampToValueAtTime(0.0001, t + aus + 0.6);
  lp.connect(bus);
  bus.connect(z);
  const schlag = 0.44;
  const ende = t + aus + 0.6;
  const note = (m, t0, dauer, k, art = "square") => {
    if (t0 >= ende) return;
    const s = c.createOscillator();
    s.type = art;
    s.frequency.value = hz(m);
    // ausleiern: ab t + aus rutscht alles nach unten
    const ab = t + aus;
    if (t0 < ab) {
      s.detune.setValueAtTime(0, t0);
      s.detune.setValueAtTime(0, ab);
    } else s.detune.setValueAtTime(-2400 * Math.min(1, (t0 - ab) / 0.6), t0);
    s.detune.linearRampToValueAtTime(-2400, ab + 0.6);
    const g = c.createGain();
    huelle(g.gain, t0, 0.008, Math.max(0, dauer - 0.06), 0.05, k);
    s.connect(g);
    g.connect(lp);
    s.start(t0);
    s.stop(Math.min(ende, t0 + dauer + 0.06));
  };
  let mt = t;
  for (const [m, n] of ORGEL_MELODIE) {
    note(m, mt, n * schlag * 0.92, 0.12);
    note(m + 12, mt, n * schlag * 0.92, 0.04, "triangle");
    mt += n * schlag;
  }
  ORGEL_TAKTE.forEach(([bass, akkord], i) => {
    const t0 = t + i * 3 * schlag;
    note(bass, t0, schlag * 0.8, 0.1, "triangle");
    for (const k of [1, 2]) for (const m of akkord) note(m, t0 + k * schlag, schlag * 0.45, 0.03);
  });
}

/** Herzschlag (zwei dumpfe Schläge). */
function herz(t, laut) {
  const z = ziel(null, { hall: 0 });
  schwinger(z, t, { freq: 62, bis: 38, gleit: 0.1, an: 0.004, dauer: 0.16, laut });
  schwinger(z, t + 0.24, { freq: 55, bis: 34, gleit: 0.1, an: 0.004, dauer: 0.2, laut: laut * 0.75 });
}

// ── Grundgeräusch: Brummen, Luftzug, Regen hinter den Fenstern, Rollen des Wagens ──
/** Stärke je Raum: drone (Brummen), wind (Luftzug), regen (Regen hinter den Fenstern) und wie hell er klingt. */
const RAUM_TON = {
  haus: { drone: 0.2, wind: 0.12, regen: 0, hell: 900 },
  schachtA: { drone: 0.45, wind: 0.2, regen: 0.03, hell: 700 },
  fenster: { drone: 0.4, wind: 0.25, regen: 0.32, hell: 6000 },
  spiegel: { drone: 0.35, wind: 0.1, regen: 0.06, hell: 1200 },
  wirbel: { drone: 0.7, wind: 0.4, regen: 0, hell: 800 },
  spinnen: { drone: 0.5, wind: 0.15, regen: 0, hell: 800 },
  quetsch: { drone: 0.3, wind: 0.05, regen: 0, hell: 800 },
  gruft: { drone: 0.6, wind: 0.22, regen: 0, hell: 800 },
  falsch: { drone: 0.25, wind: 0.08, regen: 0, hell: 800 },
  schachtB: { drone: 0.45, wind: 0.2, regen: 0, hell: 800 },
};
function baueGrund() {
  const c = ton.ctx;
  const quellen = [];
  const schleife = (buf) => {
    const s = c.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    s.start(c.currentTime, Math.random() * Math.max(0.1, buf.duration - 0.1));
    quellen.push(s);
    return s;
  };
  const z = ziel(null, { hall: 0.35 });
  // Brummen: zwei tiefe Töne schweben gegeneinander, eine Oktave darüber leise; das Filter atmet langsam
  const drone = c.createGain();
  drone.gain.value = 0;
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 240;
  lp.Q.value = 0.8;
  for (const [f, art, k] of [[48.5, "sine", 0.5], [51.2, "sine", 0.45], [97.3, "triangle", 0.12], [146, "sine", 0.05]]) {
    const o = c.createOscillator();
    o.type = art;
    o.frequency.value = f;
    const g = c.createGain();
    g.gain.value = k;
    o.connect(g);
    g.connect(lp);
    o.start();
    quellen.push(o);
  }
  const atem = c.createOscillator();
  atem.frequency.value = 0.07;
  const atemG = c.createGain();
  atemG.gain.value = 90;
  atem.connect(atemG);
  atemG.connect(lp.frequency);
  atem.start();
  quellen.push(atem);
  lp.connect(drone);
  drone.connect(z);
  // Luftzug: braunes Rauschen, das langsam an- und abschwillt
  const wind = c.createGain();
  wind.gain.value = 0;
  const wbp = c.createBiquadFilter();
  wbp.type = "bandpass";
  wbp.frequency.value = 380;
  wbp.Q.value = 0.6;
  const wschwell = c.createGain();
  wschwell.gain.value = 0.7;
  const wl = c.createOscillator();
  wl.frequency.value = 0.11;
  const wlg = c.createGain();
  wlg.gain.value = 0.3;
  wl.connect(wlg);
  wlg.connect(wschwell.gain);
  wl.start();
  quellen.push(wl);
  schleife(braun()).connect(wbp);
  wbp.connect(wschwell);
  wschwell.connect(wind);
  wind.connect(z);
  // Regen hinter den Fenstern (Aufnahme; sonst Rauschen)
  const regen = c.createGain();
  regen.gain.value = 0;
  const rlp = c.createBiquadFilter();
  rlp.type = "lowpass";
  rlp.frequency.value = 900;
  const rb = ton.puffer.get("regen");
  if (rb) schleife(rb).connect(rlp);
  else {
    const hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1200;
    schleife(weiss()).connect(hp);
    hp.connect(rlp);
  }
  rlp.connect(regen);
  regen.connect(z);
  // Rollen: tiefes Rauschen, so laut, wie der Wagen schnell ist
  const rollen = c.createGain();
  rollen.gain.value = 0;
  const rolp = c.createBiquadFilter();
  rolp.type = "lowpass";
  rolp.frequency.value = 190;
  rolp.Q.value = 1.5;
  schleife(braun()).connect(rolp);
  rolp.connect(rollen);
  rollen.connect(ziel(null, { hall: 0.15 }));
  return { drone, wind, regen, rlp, rollen, quellen };
}

/** Wo die Kamera ist: Raum unter der Erde, „haus“ (oben im Haus) oder null (draußen). */
function raumVon(p) {
  if (p.y < B - 0.4) return raumBei(p.x, p.z)?.name || "schachtA";
  if (p.x > H.x0 && p.x < H.x1 && p.z > H.z0 && p.z < H.z1 - 0.1) return "haus";
  return null;
}

// ── Die Fahrt: alle Geräusche mit ihrer Zeit ──
let liste = null;
function ereignisse() {
  if (liste) return liste;
  const P = fahrplan();
  const M = P.marken;
  const Z = schreckZeiten();
  const S = stilleHalte();
  const L = [];
  const dazu = (t, f) => L.push({ t, f });
  /** Ort am Wagen zur Zeit tz: vor (m nach vorn), quer (m nach rechts), hoch (m über dem Gleis). */
  const amWagen = (tz, vor = 0, quer = 0, hoch = 1.9) => {
    const o = ortBei(tz);
    const r = o.r + o.dreh;
    return { x: o.x + Math.sin(r) * vor - Math.cos(r) * quer, y: o.y + hoch, z: o.z + Math.cos(r) * vor + Math.sin(r) * quer };
  };
  const A = AUFZUEGE.A;
  const AB = AUFZUEGE.B;
  const F3 = KULISSE.fenster[2];
  const SPG = KULISSE.spiegel;
  const TUER = KULISSE.tuer;
  const Q = KULISSE.quetsch;
  const tuerA = { x: GEISTER.tuerA.x, y: 1.3, z: H.z1 };
  const tuerB = { x: GEISTER.tuerB.x, y: 1.3, z: H.z1 };

  // Abfahrt, Eingangstür
  dazu(0.3, (t) => knarz(t, amWagen(0.3, -0.6, 0, 0.4), 0.3, 1.1));
  dazu(M.tuerA + 0.15, (t) => knarz(t, tuerA, 0.45, 0.9));
  dazu(M.tuerA + 2.2, (t) => rumms(t, tuerA, 0.3, 75));
  // Aufzug A: Riegel, Motor, das Seil ächzt, es sackt ab, Bremse, weiter nach unten
  dazu(M.aufzugA + 0.4, (t) => metall(t, { x: A.x, y: B + 0.3, z: A.z }, 0.35));
  dazu(M.aufzugA + 2.0, (t) => motor(t, { x: A.x, y: B + 3.5, z: A.z }, M.sacken - M.aufzugA - 2.0, 0.3));
  dazu(M.sacken + 0.15, (t) => knarz(t, amWagen(M.sacken, 0, 0.8, 2.6), 0.55, 0.75));
  dazu(M.sacken + 0.9, (t) => metall(t, amWagen(M.sacken, 0.6, -0.9, 3.2), 0.18, 1.4));
  dazu(Z.sacken, (t) => {
    stinger(t, 0.75);
    metall(t, amWagen(Z.sacken, 0, 0, 2.4), 0.8);
    wusch(t + 0.05, amWagen(Z.sacken, 0, 0, 2.2), 0.5, 0.75);
  });
  dazu(Z.sacken + 0.5, (t) => {
    rumms(t, amWagen(Z.sacken + 0.5, 0, 0, 0.2), 0.75, 52);
    knarz(t + 0.1, amWagen(Z.sacken + 0.5, 0, -0.8, 2.6), 0.5, 0.7);
  });
  dazu(Z.sacken + 1.7, (t) => motor(t, { x: A.x, y: T + 3, z: A.z }, Math.max(0.5, M.unten - Z.sacken - 1.7), 0.25));
  dazu(M.unten, (t) => rumms(t, amWagen(M.unten, 0, 0, 0.2), 0.4, 60));
  // Tropfen in den Gängen
  for (const [tz, vor, quer] of [[M.unten + 2.5, 1.5, -1.0], [M.fenster + 6, 2.5, 1.2], [M.fenster + 15, -1.5, 1.0], [M.spiegel + 3.2, 2.0, -1.4], [M.spinne + 3, 2.4, 1.6], [M.quetsch + 1.5, 1.2, 0.6], [M.gruft + 2.5, 2.0, -1.5], [M.falsch + 1.2, 1.5, 1.2], [M.aufzugB + 3.5, 0.5, 0.9]]) {
    dazu(tz, (t) => tropfen(t, amWagen(tz, vor, quer, 2.9), 0.22));
  }

  // Fenstergang: Donner nach den Blitzen (geisterSchreck3d.js blitzBei), im stillen Halt Flüstern von hinten
  const [b0] = S.blitzHalt;
  for (const [tz, laut] of [[b0 + 1.35, 0.55], [b0 + 3.0, 0.32], [M.fenster + 5.1, 0.25], [M.fensterGeist - 5.3, 0.25]]) dazu(tz, (t) => donner(t, laut));
  dazu(b0 + 0.5, (t) => fluestern(t, amWagen(b0 + 0.5, -1.0, -0.9, 1.9), 2.2, 0.16));
  // der Geist kommt über den Friedhof heran und bricht durchs dritte Fenster
  dazu(Z.fensterGeist - 4.4, (t) => huuu(t, { x: R.fenster.x0 - 4, y: T + 1.7, z: F3.z }, 4.5, 0.28, 140));
  dazu(Z.fensterGeist, (t) => {
    stinger(t, 1);
    klirren(t, { x: R.fenster.x0, y: T + 1.7, z: F3.z }, 0.95, 28);
    schrei(t + 0.05, amWagen(Z.fensterGeist, 0.6, -0.9, 1.7), 0.75);
    wusch(t + 0.1, amWagen(Z.fensterGeist, 0, -0.5, 2.2), 0.6);
  });
  dazu(Z.fensterGeist + 0.7, (t) => klirren(t, amWagen(Z.fensterGeist + 0.7, 0, -1.2, 0.2), 0.3, 12));

  // Spiegelsaal: das Glas singt; Flüstern von hinten (dort steht das Gerippe im Spiegel); Licht brummt; es springt heraus
  dazu(M.spiegel + 0.8, (t) => glasSingen(t, { x: SPG[1].x, y: T + 1.5, z: R.spiegel.z0 }, Z.spiegelGeist - M.spiegel - 1.6, 0.07));
  dazu(M.spiegel + 5, (t) => knarz(t, amWagen(M.spiegel + 5, 1.5, 1.0, 0.1), 0.2, 0.8));
  dazu(Z.spiegelGeist - 2.6, (t) => fluestern(t, amWagen(Z.spiegelGeist - 2.6, -1.1, 0.2, 2.0), 1.9, 0.15));
  dazu(Z.spiegelGeist - 0.7, (t) => brummen(t, { x: 22.4, y: T + 2.6, z: R.spiegel.z1 - 0.2 }, 0.9, 0.08, 100, true));
  dazu(Z.spiegelGeist, (t) => {
    stinger(t, 1);
    klirren(t, { x: SPG[2].x, y: T + 1.5, z: R.spiegel.z0 }, 0.6, 14);
    schrei(t + 0.04, { x: SPG[2].x, y: T + 1.6, z: R.spiegel.z0 + 0.6 }, 0.7, true);
  });

  // Wirbeltunnel: Luft rauscht im Kreis um den Wagen, darunter Maschinenbrummen
  dazu(M.wirbel + 0.2, (t) => brummen(t, { x: 33.8, y: T + 1.45, z: KULISSE.wirbel.z }, 9.5, 0.12, 55));
  for (let i = 0; i < 9; i += 1) {
    const tz = M.wirbel + 0.5 + i * 1.05;
    const w = i * 1.7;
    dazu(tz, (t) => wusch(t, amWagen(tz, 0.4, Math.cos(w) * 1.7, 1.45 + Math.sin(w) * 1.7), 0.3, 0.8 + (i % 3) * 0.15));
  }

  // Spinnenhöhle: Klicken über einem, die Spinne fällt und faucht, krabbelt zurück; kleine Spinnen an der Wand
  const SPN = { x: 41.0, z: -73.85 };
  dazu(Z.spinne - 0.4, (t) => klicks(t, { x: SPN.x, y: T + 3.9, z: SPN.z }, 0.4, 0.3));
  dazu(Z.spinne, (t) => {
    stinger(t, 0.95);
    zischen(t, { x: SPN.x, y: T + 2.2, z: SPN.z }, 0.8, 0.6);
    klicks(t, { x: SPN.x, y: T + 2.2, z: SPN.z }, 0.7, 0.45, 22);
    wusch(t - 0.05, { x: SPN.x, y: T + 2.8, z: SPN.z }, 0.45, 1.3);
  });
  dazu(Z.spinne + 1.0, (t) => klicks(t, { x: SPN.x, y: T + 3.6, z: SPN.z }, 0.6, 0.2));
  dazu(M.spinne + 4.2, (t) => klicks(t, amWagen(M.spinne + 4.2, 1.0, 1.8, 1.0), 1.2, 0.15));

  // Quetschgang: Stein mahlt, bis der Wagen steht; ein Ruck der Decke, Staub; Stille, Lampe brummt; die Wände gehen zurück
  const [q0, q1] = S.quetschHalt;
  const QO = { x: Q.x, y: T + 1.5, z: (Q.z0 + Q.z1) / 2 };
  dazu(M.quetsch + 1.2, (t) => mahlen(t, QO, q0 + 0.3 - M.quetsch - 1.2, 0.4));
  dazu(q0 + 0.6, (t) => brummen(t, amWagen(q0, 1.6, 0, 2.7), q1 - q0 - 0.6, 0.05, 100, true));
  dazu(q0 + 1.25, (t) => {
    rumms(t, amWagen(q0 + 1.25, 0, 0, 2.8), 0.55, 48);
    klicks(t + 0.1, amWagen(q0 + 1.25, 0.3, 0.3, 2.6), 1.4, 0.12, 40);
  });
  dazu(q1 - 0.5, (t) => mahlen(t, QO, 2.2, 0.22));

  // Gruft: ein Sargdeckel; Fledermausschwarm von vorn; der Sensenmann atmet rechts; die Sense zieht über die Köpfe
  dazu(M.gruft + 0.6, (t) => knarz(t, { x: 34.3, y: T + 0.75, z: -58.4 }, 0.3, 0.6));
  dazu(Z.fledermaus - 1.0, (t) => flattern(t, amWagen(Z.fledermaus - 1.0, 5, 0, 2.4), 1.0, 0.25));
  dazu(Z.fledermaus, (t) => {
    stinger(t, 0.7);
    flattern(t, amWagen(Z.fledermaus, 0.3, 0.2, 2.1), 1.4, 0.7);
    for (let k = 0; k < 4; k += 1) fiepen(t + k * 0.13, amWagen(Z.fledermaus, 0.5 - k * 0.4, k % 2 ? 0.7 : -0.7, 2.2), 0.08);
    wusch(t + 0.1, amWagen(Z.fledermaus, 0, 0.3, 2.3), 0.5, 1.2);
  });
  dazu(Z.fledermaus + 0.8, (t) => flattern(t, amWagen(Z.fledermaus + 0.8, -2, 0.5, 2.4), 1.0, 0.3));
  dazu(M.sensenmann + 0.4, (t) => atmen(t, amWagen(M.sensenmann + 0.4, 0.6, 1.0, 2.6), 3.2, 0.2));
  dazu(Z.sense, (t) => {
    stinger(t, 1);
    wusch(t, amWagen(Z.sense, 0.4, 0.9, 2.1), 0.95, 0.75);
    schliff(t + 0.02, amWagen(Z.sense, 0.3, 0, 2.0), 0.4);
    huuu(t + 0.1, amWagen(Z.sense, -0.2, 1.1, 2.6), 1.6, 0.45, 72);
  });

  // falscher Ausgang: Kirmesorgel hinter der Tür, das Licht flackert, die Orgel leiert aus, Stille — dann bricht er durch
  const h0 = M.falschHalt;
  const TO = { x: TUER.x - 0.5, y: T + 1.3, z: TUER.z };
  dazu(M.falsch + 0.2, (t) => orgel(t, TO, h0 + 2.05 - M.falsch - 0.2, 0.55));
  dazu(h0 + 2.0, (t) => brummen(t, { x: TUER.x + 0.15, y: T + 3.0, z: TUER.z }, 0.55, 0.14, 100, true));
  dazu(Z.falsch, (t) => {
    stinger(t, 1.1);
    krach(t, { x: TUER.x, y: T + 1.2, z: TUER.z }, 0.9);
    bruellen(t + 0.06, amWagen(Z.falsch, 2.2, 0, 1.6), 0.8);
  });
  dazu(Z.falsch + 0.9, (t) => knarz(t, { x: TUER.x, y: T + 1.5, z: TUER.z }, 0.4, 0.8));

  // Aufzug B: Riegel, Motor, bleibt stecken (stiller Halt: Seil ächzt, Flüstern), ruckt an und fährt schnell hoch
  const [s0, s1] = S.stillstand;
  dazu(M.aufzugB + 0.4, (t) => metall(t, { x: AB.x, y: T + 0.3, z: AB.z }, 0.3));
  dazu(M.aufzugB + 1.2, (t) => motor(t, { x: AB.x, y: T + 4.5, z: AB.z }, s0 - M.aufzugB - 1.2, 0.3));
  dazu(s0, (t) => {
    rumms(t, amWagen(s0, 0, 0, 0.3), 0.5, 55);
    metall(t + 0.05, amWagen(s0, 0, 0.8, 2.8), 0.3, 0.8);
  });
  dazu(s0 + 1.0, (t) => knarz(t, amWagen(s0, 0, 0.9, 3.0), 0.4, 0.65));
  dazu(s0 + 1.9, (t) => fluestern(t, amWagen(s0 + 1.9, 0.2, -1.0, 2.6), 1.4, 0.14));
  dazu(s1, (t) => {
    metall(t, amWagen(s1, 0, -0.8, 2.8), 0.4, 1.2);
    motor(t, { x: AB.x, y: B - 1.5, z: AB.z }, M.oben - s1, 0.38, 1.35);
  });
  dazu(M.oben, (t) => rumms(t, amWagen(M.oben, 0, 0, 0.2), 0.4, 62));

  // Finale: von oben in die Ausgangstür, kopfüber, schreit; die Türen schwingen; draußen fallen sie zu
  dazu(Z.finale - 0.15, (t) => wusch(t, { x: GEISTER.tuerB.x, y: H.hoch, z: H.z1 - 0.3 }, 0.5, 0.7));
  dazu(Z.finale, (t) => {
    stinger(t, 1.15);
    schrei(t + 0.02, { x: GEISTER.tuerB.x, y: B + 2.0, z: H.z1 - 0.3 }, 0.85);
  });
  dazu(Z.finale + 0.7, (t) => knarz(t, tuerB, 0.4, 1.0));
  dazu(M.draussen + 0.6, (t) => rumms(t, tuerB, 0.3, 75));

  L.sort((a, b) => a.t - b.t);
  // Herzschlag nur in den Halten: in den stillen (dort kommt nichts) und am falschen Ausgang (dort schon) — vor den
  // Schrecks im Rollen nie, sonst warnt er
  const angst = [...Object.values(S).map(([a, b]) => [a + 0.3, b, 0.42]), [h0 + 0.5, Z.falsch, 0.5]];
  liste = { L, angst };
  return liste;
}

/** (Test) Zeitpunkte aller Geräusche der Fahrt, aufsteigend. */
export const klangZeiten = () => ereignisse().L.map((e) => e.t);

/** Herzschlag-Angst 0…0,5 zur Zeit tau: steigt in den Halten, klingt danach in 2 s aus. */
export function angstBei(tau) {
  let f = 0;
  for (const [a, b, oben] of ereignisse().angst) {
    if (tau >= a && tau <= b) f = Math.max(f, 0.2 + (oben - 0.2) * ((tau - a) / Math.max(0.1, b - a)));
    else if (tau > b && tau < b + 2) f = Math.max(f, oben * (1 - (tau - b) / 2));
  }
  return f;
}

/** (Prüfstand) Spitze und mittlerer Pegel am Ausgang seit dem letzten Abruf (0 … 1). */
export function _messung() {
  const m = { spitze: messung.spitze, rms: messung.n ? Math.sqrt(messung.quadrate / messung.n) : 0 };
  messung = { spitze: 0, quadrate: 0, n: 0 };
  return m;
}
function messen() {
  if (!messPuffer) messPuffer = new Float32Array(ton.messer.fftSize);
  ton.messer.getFloatTimeDomainData(messPuffer);
  for (let i = 0; i < messPuffer.length; i += 1) {
    const v = messPuffer[i];
    const a = Math.abs(v);
    if (a > messung.spitze) messung.spitze = a;
    messung.quadrate += v * v;
  }
  messung.n += messPuffer.length;
}

const ich = { x: 0, y: 0, z: 0, fx: 0, fz: 1 };
function hoerer(c) {
  const L = c.listener;
  const t = c.currentTime;
  if (L.positionX) {
    L.positionX.setTargetAtTime(ich.x, t, 0.015);
    L.positionY.setTargetAtTime(ich.y, t, 0.015);
    L.positionZ.setTargetAtTime(ich.z, t, 0.015);
    L.forwardX.setTargetAtTime(ich.fx, t, 0.015);
    L.forwardY.setTargetAtTime(0, t, 0.015);
    L.forwardZ.setTargetAtTime(ich.fz, t, 0.015);
    L.upX.value = 0;
    L.upY.value = 1;
    L.upZ.value = 0;
  } else {
    L.setPosition(ich.x, ich.y, ich.z);
    L.setOrientation(ich.fx, 0, ich.fz, 0, 1, 0);
  }
}

/**
 * Jedes Bild, solange man fährt.
 * @param {number} tau Sekunden seit der Abfahrt
 * @param {{ position: { x: number, y: number, z: number }, matrixWorld: { elements: number[] } } | null} kamera
 */
export function schritt(tau, kamera) {
  if (!laden) vorbereiten();
  if (!ton) return;
  const c = ton.ctx;
  if (c.state === "suspended") c.resume?.().catch(() => {});
  pegel(); // (der Regler „Geisterbahn“ meldet sich nicht — hier jedes Bild nachsehen, gesetzt wird nur bei Änderung)
  const jetzt = c.currentTime;
  if (kamera) {
    // Blickrichtung = −z der Kamera (dritte Spalte ihrer Weltmatrix)
    const e = kamera.matrixWorld.elements;
    const n = Math.hypot(e[8], e[10]) || 1;
    Object.assign(ich, { x: kamera.position.x, y: kamera.position.y, z: kamera.position.z, fx: -e[8] / n, fz: -e[10] / n });
    hoerer(c);
  }
  // Grundgeräusch je Raum (draußen aus)
  if (!ton.grund) ton.grund = baueGrund();
  const G = ton.grund;
  const raum = kamera ? raumVon(ich) : null;
  if (raum !== raumJetzt) {
    raumJetzt = raum;
    const w = RAUM_TON[raum] || { drone: 0, wind: 0, regen: 0, hell: 800 };
    G.drone.gain.setTargetAtTime(w.drone * 0.5, jetzt, 0.8);
    G.wind.gain.setTargetAtTime(w.wind * 0.6, jetzt, 0.8);
    G.regen.gain.setTargetAtTime(w.regen, jetzt, 0.6);
    G.rlp.frequency.setTargetAtTime(w.hell, jetzt, 0.4);
    ton.hallRein.gain.setTargetAtTime(raum ? 1 : 0.15, jetzt, 0.3);
  }
  // Rollen und Schienenstöße: nur, wenn der Wagen auf ebenem Gleis fährt (steht er, wird es still)
  const s = standBei(tau).s;
  const o = ortBei(tau);
  const eben = Math.abs(o.y - B) < 0.01 || Math.abs(o.y - T) < 0.01;
  const v = letztesS >= 0 && tau > letzte && tau - letzte < 0.5 ? (s - letztesS) / (tau - letzte) : 0;
  G.rollen.gain.setTargetAtTime(eben ? Math.min(1, v) * 0.22 : 0, jetzt, 0.12);
  if (eben && letztesS >= 0 && s > letztesS && s - letztesS < 1) {
    // Stöße an den Schienenenden (alle 1,2 m), je Achse einer (1,3 m Abstand)
    for (const versatz of [0, 1.3]) {
      const a = Math.floor((letztesS - versatz) / 1.2);
      const b = Math.floor((s - versatz) / 1.2);
      if (b > a) rumms(jetzt + Math.random() * 0.02, null, 0.05 + Math.min(1, v) * 0.04, 150);
    }
  }
  letztesS = s;
  // Verzögerung bis zum Lautsprecher (beim Einplanen abziehen; höchstens so viel, wie der Vorlauf erlaubt)
  const latenz = Math.min(VORLAUF - 0.05, Math.max(0, c.outputLatency || c.baseLatency || 0));
  // Fackeln in der Gruft knistern: rund 14 kleine Knackser je Sekunde, in Grüppchen, je Fackel ein fester Ort im Raum.
  // (Runde 77: vorher je BILD mit 25 % ein neuer Raumklang-Knoten samt Knacksern — mit 144 Bildern je Sekunde mehr als
  // doppelt so viele wie mit 60, gemessen bis 23 neue Knoten je Sekunde)
  if (raum === "gruft") {
    if (!ton.fackeln) ton.fackeln = [33.4, 38.0, 43.6].map((x) => ziel({ x, y: T + 2.5, z: R.gruft.z1 - 0.15 }, { hall: 0.2, ref: 1.2 }));
    if (naechstesKnistern < jetzt + 0.02) naechstesKnistern = jetzt + 0.02;
    if (naechstesKnistern < jetzt + 0.25) {
      const bis = jetzt + 0.4;
      klicks(naechstesKnistern, null, bis - naechstesKnistern, 0.08, 14, ton.fackeln[Math.floor(Math.random() * 3)]);
      naechstesKnistern = bis;
    }
  }
  // Geräusche der Fahrt (Sprung, z. B. neu geladen mitten in der Fahrt: nichts nachholen)
  const E = ereignisse();
  if (letzte >= 0 && tau >= letzte && tau - letzte < 1.5) {
    for (const e of E.L) {
      if (e.t <= letzte + VORLAUF || e.t > tau + VORLAUF) continue;
      e.f(Math.max(jetzt + 0.005, jetzt + (e.t - tau) - latenz));
    }
  }
  letzte = tau;
  // Herzschlag
  const angst = angstBei(tau);
  if (angst > 0.02) {
    if (naechsterSchlag < jetzt) naechsterSchlag = jetzt + 0.05;
    if (naechsterSchlag < jetzt + 0.1) {
      herz(naechsterSchlag, Math.min(0.55, angst * 1.1));
      naechsterSchlag += 60 / (70 + 160 * angst);
    }
  }
  messen();
}

/** Fahrt vorbei (oder verlassen): alles aus. */
export function ende() {
  runde += 1;
  laden = null;
  letzte = -1;
  letztesS = -1;
  raumJetzt = undefined;
  naechsterSchlag = 0;
  naechstesKnistern = 0;
  abmelden?.();
  abmelden = null;
  gesetzt = -1;
  if (ton) {
    const alt = ton;
    ton = null;
    try {
      alt.nachher.gain.setTargetAtTime(0, alt.ctx.currentTime, 0.08);
    } catch {
      // (schon zu)
    }
    setTimeout(() => {
      for (const q of alt.grund?.quellen || []) {
        try {
          q.stop();
        } catch {
          // (lief nicht)
        }
      }
      alt.ctx.close?.().catch(() => {});
    }, 700);
  }
}
