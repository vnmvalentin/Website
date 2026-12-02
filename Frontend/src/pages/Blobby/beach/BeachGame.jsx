// Ego-Volleyball — Spielfeld-Komponente im Blobby-Raum (statt BlobbyGame, wenn das Spielfeld
// in den Raumeinstellungen auf "Ego 3D" steht; der Einstellungswert heißt weiter "beach").
//
// Rollen:
//   · Host (wer den Raum aufgemacht hat): rechnet das Spiel in beach/hostWorker.js, nimmt
//     die Eingaben der anderen entgegen und verteilt Schnappschüsse.
//   · Mitspieler: schicken nur ihre Eingaben und zeigen, was der Host schickt.
//   · Zuschauer: bekommen die Schnappschüsse über den Server und sehen das Feld von der Seite.
//
// Angezeigt wird für alle gleich: ein Puffer aus Schnappschüssen, abgelesen an EINER Uhr
// in Spiel-Frames, ein Stück hinter dem neuesten Stand. Das ist dieselbe Regel wie im
// klassischen Modus (siehe Kopf von BlobbyRoom.jsx): keine Vorhersage, eine Wahrheit.
// Die einzige Ausnahme ist der eigene BLICK: Er kommt direkt von der Maus und läuft nie
// durchs Netz — eine Kamera, die der Maus hinterherhängt, ist unspielbar.
//
// Üben: Solange der Host auf Mitspieler wartet, kann er allein gegen den Bot spielen
// (beach/bot.js). Das läuft komplett lokal; der Server erfährt davon nichts. Ein- und
// ausgeschaltet wird es im Raum (BlobbyRoom.jsx: Knopf in der Warte-Karte).
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Maximize, Volume2, VolumeX } from "lucide-react";
import { createBeachLink } from "./link";
import { createSfx } from "./sfx";
import { eigenerLook, gezeigt } from "../designs.js";
import { teamOf, slotsFor, startYaw, inReach, TICK_MS, TICK_HZ, POWERUP_TYPES, DASH_COOLDOWN, TUNE, TUNE_GRENZEN, NET_TOP } from "./sim";
import { THIRD_CROSS, readZoom, stepZoom } from "./blick.js";
import { TEAM_COLOR } from "../render";

const KEY_MAP = {
  w: "fwd", arrowup: "fwd",
  s: "back", arrowdown: "back",
  a: "left", arrowleft: "left",
  d: "right", arrowright: "right",
  " ": "jump",
};

const IS_COARSE_POINTER = typeof window !== "undefined" && typeof window.matchMedia === "function"
  ? window.matchMedia("(pointer: coarse)").matches
  : false;

const MOUSE_RAD_PER_PX = 0.0022;
const PITCH_LIMIT = 1.45;
const SENS_KEY = "blobby_ego_sens";
// Blick beim Start: Schlagrichtung so, dass die Kamera waagrecht übers Netz schaut (renderBeach THIRD_TILT)
const START_PITCH = 0.24;
const SEND_MS = 33;          // Blick und Tasten höchstens so oft schicken …
const REPEAT_MS = 120;       // … und spätestens so oft wiederholen (die Leitung darf verlieren)
const PRACTICE_MATCH = -1;   // Kennung der Übungspartie im Schnappschuss
// Sandbox (nur Übung): Stellwerte aus sim.js TUNE — [Name im Code, Beschriftung, Schrittweite]
const TUNE_KEY = "blobby3d_sandbox2";   // 2: neue Vorgaben seit dem 20.11.2026, alte gespeicherte Werte gelten nicht mehr
const TUNE_FELDER = [
  ["hit", "Schlag", 0.5], ["spike", "Schmetterball", 0.5], ["serve", "Aufschlag", 0.5], ["set", "Zuspiel", 0.5],
  ["schweben", "Schweben", 0.02], ["dash", "Hecht-Tempo", 1], ["dashFrames", "Hecht-Dauer", 1], ["pause", "Schlagpause", 1], ["lauf", "Lauftempo", 0.2],
];
function readTune() {
  try {
    const roh = JSON.parse(localStorage.getItem(TUNE_KEY) || "null");
    const aus = { ...TUNE };
    for (const k of Object.keys(TUNE)) {
      const v = Number(roh?.[k]);
      if (Number.isFinite(v) && v >= TUNE_GRENZEN[k][0] && v <= TUNE_GRENZEN[k][1]) aus[k] = v;
    }
    return aus;
  } catch {
    return { ...TUNE };
  }
}
// Ein einzelnes Mausereignis mit so vielen Pixeln ist kein Handgriff, sondern ein Aussetzer des Browsers bei gefangener
// Maus (kommt vor, wenn viele Tasten gleichzeitig gehen) — es würde die Kamera in eine andere Richtung reißen.
const MAUS_SPRUNG = 220;

function readSens() {
  try {
    const v = Number(localStorage.getItem(SENS_KEY));
    return v >= 0.3 && v <= 2.5 ? v : 1;
  } catch {
    return 1;
  }
}


const round3 = (n) => Math.round(n * 1000) / 1000;
const num = (v, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0);

function lerpSnap(a, b, u) {
  const blobs = {};
  for (const slot in b.pl) {
    const pa = a.pl[slot] || b.pl[slot];
    const pb = b.pl[slot];
    blobs[slot] = {
      x: pa[0] + (pb[0] - pa[0]) * u,
      y: pa[1] + (pb[1] - pa[1]) * u,
      z: pa[2] + (pb[2] - pa[2]) * u,
      s: pb[4] || 1,
      yaw: pb[6] || 0,
      pitch: pb[7] || 0,
      sw: pb[8] || 0,   // laufender Schlag (1 Schlag, 2 Zuspiel) — die Figur bewegt dazu die Hände
    };
  }
  const src = u > 0.5 ? b : a;
  const ball = {
    x: a.b[0] + (b.b[0] - a.b[0]) * u,
    y: a.b[1] + (b.b[1] - a.b[1]) * u,
    z: a.b[2] + (b.b[2] - a.b[2]) * u,
    vx: b.b[3], vy: b.b[4], vz: b.b[5],
  };
  const pu = src.pu ? { x: src.pu[0], y: src.pu[1], z: src.pu[2], type: POWERUP_TYPES[src.pu[3]] || "speed" } : null;
  // sv = Platz des Aufschlägers (bis geschlagen), hv = er hält den Ball noch
  return { blobs, ball, netTop: src.nt, powerup: pu, ev: src.ev || null, sv: src.sv || 0, hv: !!src.hv };
}

const Key = ({ children }) => <span className="bv-kbd">{children}</span>;

export default function BeachGame({ socket, game, mySlot, onHud, practice = false, onPractice }) {
  const settings = game?.settings || {};
  const mode = settings.mode === "2v2" ? "2v2" : "1v1";
  const status = game?.status || "waiting";
  const isHost = !!mySlot && mySlot === game?.hostSlot;
  const matchId = game?.matchId || 0;
  const playing = status === "playing";

  const [practiceRun, setPracticeRun] = useState(0);
  const [practiceOver, setPracticeOver] = useState(0);   // Siegerteam der Übungspartie
  const canPractice = isHost && status === "waiting";
  const practising = practice && canPractice;
  const active = !!mySlot && (playing || practising);
  // Beim Üben sind alle Plätze besetzt (die fehlenden spielt der Bot)
  const slots = practising ? slotsFor(mode) : (game?.slots || []);

  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const crossRef = useRef(null);
  const arrowRef = useRef(null);
  const dashRef = useRef(null);
  const scoreRef = useRef(null);
  const scoreOtherRef = useRef(null);
  const hintRef = useRef(null);
  // Letzter Punkt: { id, team, grund } — steht kurz groß oben im Bild
  const [punkt, setPunkt] = useState(null);
  const punktTimer = useRef(0);
  useEffect(() => () => clearTimeout(punktTimer.current), []);
  const r3dRef = useRef(null);
  const linkRef = useRef(null);
  const workerRef = useRef(null);
  const sfxRef = useRef(null);
  const bufRef = useRef([]);              // [{ f, m, b, pl, ph, ... }]
  const playRef = useRef({ f: 0, live: false });
  const netRef = useRef({ lastAt: 0, gap: TICK_MS, jit: 2 });
  const keysRef = useRef({});
  const lookRef = useRef({ yaw: startYaw(mySlot || 1), pitch: START_PITCH });
  // Phase des zuletzt gezeigten Stands — um den Beginn einer neuen Angabe zu erkennen
  const letztePhaseRef = useRef(null);
  const clickRef = useRef({ hc: 0, hk: 1, dc: 0 });
  const sensRef = useRef(readSens());
  const zoomRef = useRef(readZoom());   // Abstand der Kamera (Mausrad)
  const seqRef = useRef(0);
  const seenSeqRef = useRef({});          // Host: letzte Eingabenummer je Platz
  const sentRef = useRef({ key: "", at: 0 });
  const evRef = useRef(0);
  const scoreSeenRef = useRef("");
  const punchRef = useRef(false);
  const scoreSentRef = useRef("");
  const pingRef = useRef({ rtt: null });
  const gameRef = useRef(game);
  gameRef.current = game;
  const isHostRef = useRef(isHost);
  isHostRef.current = isHost;
  const mySlotRef = useRef(mySlot);
  mySlotRef.current = mySlot;
  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  // Eigene Wahl von Ball und Platz aus dem Laden (designs.js) — einmal gelesen, nicht in jedem Bild
  const eigenRef = useRef(null);
  if (!eigenRef.current) eigenRef.current = eigenerLook();
  const practisingRef = useRef(practising);
  practisingRef.current = practising;
  const activeRef = useRef(active);
  activeRef.current = active;
  const onHudRef = useRef(onHud);
  onHudRef.current = onHud;
  const [linkInfo, setLinkInfo] = useState({ status: {}, rtt: null });
  const [failed, setFailed] = useState(false);
  const [locked, setLocked] = useState(false);
  const lockedRef = useRef(false);
  lockedRef.current = locked;
  const [full, setFull] = useState(false);
  const [muted, setMuted] = useState(false);
  const [sens, setSens] = useState(sensRef.current);
  const [vol, setVol] = useState(1);
  const [tune, setTune] = useState(readTune);
  const tuneRef = useRef(tune);
  tuneRef.current = tune;
  const [sandboxAuf, setSandboxAuf] = useState(false);
  const mausRef = useRef({ mittel: 0, frisch: true });   // Schnitt der letzten Mausbewegungen (gegen Sprünge)
  // Schlussbild: Siegerteam der echten Partie oder der Übung; „Weiter“ schließt es (bis zur nächsten Partie)
  const [endeZu, setEndeZu] = useState(false);
  useEffect(() => { setEndeZu(false); }, [matchId, status]);
  const endeTeam = practising ? practiceOver : (status === "finished" && !endeZu ? (game?.winner || 0) : 0);
  const endeRef = useRef(0);
  endeRef.current = endeTeam;
  const endeStand = practising ? (bufRef.current[bufRef.current.length - 1]?.sc || [0, 0]) : [game?.score?.[1] ?? 0, game?.score?.[2] ?? 0];
  // Großes Bild: solange gespielt wird (und im Schlussbild) füllt das Spiel das ganze Browserfenster
  const gross = !!mySlot && !IS_COARSE_POINTER && (active || endeTeam > 0);
  // Gespielt wird immer von hinten (Nutzer 18.11.2026: die Ansicht aus den Augen ist abgeschafft)
  const thirdRef = useRef(true);

  // Übung endet von selbst, sobald die echte Partie startet oder man nicht mehr Host ist
  useEffect(() => {
    if (!canPractice && practice) onPractice?.(false);
  }, [canPractice, practice, onPractice]);

  // Neuer Platz (Seitenwechsel): Blick wieder übers Netz
  useEffect(() => {
    lookRef.current = { yaw: startYaw(mySlot || 1), pitch: START_PITCH };
  }, [mySlot]);

  useEffect(() => {
    const sfx = createSfx();
    sfxRef.current = sfx;
    setMuted(sfx.muted);
    setVol(sfx.muted ? 0 : sfx.volume);
    return () => { sfx.close(); sfxRef.current = null; };
  }, []);

  // ── Schnappschuss in den Puffer ───────────────────────────────────────────
  const pushSnapRef = useRef(null);
  pushSnapRef.current = (snap) => {
    const buf = bufRef.current;
    const last = buf[buf.length - 1];
    // Neue Partie (Revanche, Übung) oder Frame-Zähler von vorn: Puffer leeren statt rückwärts spielen
    if (last && (snap.m !== last.m || snap.f < last.f - 30)) {
      buf.length = 0;
      playRef.current.live = false;
      evRef.current = snap.ev?.[0] || 0;
      scoreSeenRef.current = "";
    }
    if (last && snap.m === last.m && snap.f <= last.f) return;   // doppelt (direkt + Server)
    const now = performance.now();
    const n = netRef.current;
    if (n.lastAt) {
      const gap = now - n.lastAt;
      n.jit = n.jit * 0.9 + Math.abs(gap - n.gap) * 0.1;
      n.gap = n.gap * 0.9 + gap * 0.1;
    }
    n.lastAt = now;
    buf.push(snap);
    if (buf.length > 40) buf.shift();
    if (!playRef.current.live) {
      playRef.current.f = snap.f;
      playRef.current.live = true;
    }

    // Ballberührung: Ton für alle, Bildruck beim eigenen Schlag
    const my = mySlotRef.current;
    const ev = snap.ev;
    if (ev && ev[0] !== evRef.current) {
      evRef.current = ev[0];
      const mine = ev[2] === my;
      sfxRef.current?.touch(ev[1], mine ? 1 : 0.6);
      if (mine && ev[1] > 0) punchRef.current = true;
    }
    const scoreKey = `${snap.sc[0]}:${snap.sc[1]}`;
    if (scoreKey !== scoreSeenRef.current) {
      if (scoreSeenRef.current) {
        const [a, b] = scoreSeenRef.current.split(":").map(Number);
        const scorer = snap.sc[0] > a ? 1 : snap.sc[1] > b ? 2 : 0;
        if (scorer) sfxRef.current?.point(my ? scorer === teamOf(my) : null, snap.pr);
        if (scorer) {
          // Wer hat den Punkt geholt? Groß im Bild, bis kurz vor dem nächsten Aufschlag
          setPunkt({ id: `${snap.sc[0]}:${snap.sc[1]}`, team: scorer, grund: snap.pr });
          clearTimeout(punktTimer.current);
          punktTimer.current = setTimeout(() => setPunkt(null), 1900);
        }
      }
      scoreSeenRef.current = scoreKey;
    }
    if (snap.m === PRACTICE_MATCH && snap.wn) setPracticeOver(snap.wn);

    const me = my ? snap.pl?.[my] : null;
    const heldIdx = me ? me[5] : -1;
    onHudRef.current?.({
      phase: snap.ph, phaseFrames: snap.pf, reason: snap.pr,
      touches: snap.tc, lastHit: snap.lh,
      held: heldIdx >= 0 ? POWERUP_TYPES[heldIdx] : null,
      effects: (snap.ef || []).map(([t, team, left]) => ({
        type: POWERUP_TYPES[t], team, secs: Math.max(1, Math.ceil(left / TICK_HZ)),
      })),
    });
  };

  // ── Leitung ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return undefined;
    const link = createBeachLink({
      socket,
      mySlot,
      onStatus: (st) => setLinkInfo((prev) => ({ ...prev, status: st })),
      onMessage: (from, msg) => {
        if (msg.t === "s") {
          if (!isHostRef.current) pushSnapRef.current(msg);
        } else if (msg.t === "i") {
          if (!isHostRef.current || !workerRef.current || practisingRef.current) return;
          // Die Leitung ist ungeordnet: Ein überholtes Paket darf den neueren Stand nicht
          // zurückdrehen. Ein Neustart des Zählers (Mitspieler neu verbunden) wird angenommen.
          const s = Number(msg.s) || 0;
          const seen = seenSeqRef.current[from] || 0;
          if (s <= seen && s > seen - 200) return;
          seenSeqRef.current[from] = s;
          workerRef.current.postMessage({
            t: "input", slot: from,
            inp: {
              dx: num(msg.dx, -1, 1), dz: num(msg.dz, -1, 1), jump: !!msg.j,
              yaw: num(msg.y, -10, 10), pitch: num(msg.p, -1.5, 1.5),
              hc: msg.hc | 0, hk: msg.hk === 2 ? 2 : 1, dc: msg.dc | 0,
            },
          });
        } else if (msg.t === "u") {
          if (isHostRef.current && !practisingRef.current) workerRef.current?.postMessage({ t: "power", slot: from });
        } else if (msg.t === "p") {
          if (isHostRef.current) link.toSlot(from, { t: "q", c: msg.c });
        } else if (msg.t === "q") {
          const rtt = performance.now() - msg.c;
          if (rtt >= 0 && rtt < 5000) {
            const prev = pingRef.current.rtt;
            pingRef.current.rtt = prev == null ? rtt : prev * 0.7 + rtt * 0.3;
          }
        }
      },
    });
    linkRef.current = link;
    link.sync(gameRef.current);
    return () => { link.close(); linkRef.current = null; };
  }, [socket, mySlot]);

  useEffect(() => { linkRef.current?.sync(game); }, [game]);

  // Mitspieler messen die Laufzeit zum Host — angezeigt in der Ecke
  useEffect(() => {
    if (isHost || !mySlot) return undefined;
    const id = setInterval(() => {
      linkRef.current?.toHost({ t: "p", c: performance.now() });
      const rtt = pingRef.current.rtt;
      setLinkInfo((prev) => ({ ...prev, rtt: rtt == null ? null : Math.round(rtt) }));
    }, 1000);
    return () => clearInterval(id);
  }, [isHost, mySlot]);

  // ── Host: Spielrechnung (echte Partie oder Übung gegen den Bot) ────────────
  useEffect(() => {
    if (!isHost || !(playing || practising)) return undefined;
    let worker;
    try {
      worker = new Worker(new URL("./hostWorker.js", import.meta.url), { type: "module" });
    } catch {
      return undefined;
    }
    workerRef.current = worker;
    const g = gameRef.current;
    const buf = bufRef.current;
    const play = playRef.current;
    const solo = practising;
    scoreSentRef.current = "";
    seenSeqRef.current = {};
    sentRef.current = { key: "", at: 0 };
    setPracticeOver(0);
    worker.onmessage = (e) => {
      const m = e.data;
      if (m?.t !== "snap") return;
      const snap = { t: "s", m: solo ? PRACTICE_MATCH : matchId, ...m.snap };
      pushSnapRef.current(snap);
      if (solo) return;
      const cur = gameRef.current;
      linkRef.current?.broadcast(snap, cur?.slots || [], (cur?.spectatorCount || 0) > 0);
      // Punktestand an den Server — der führt Lobby, Anzeigetafel und Revanche
      const key = `${snap.sc[0]}:${snap.sc[1]}:${snap.wn}`;
      if (key !== scoreSentRef.current) {
        scoreSentRef.current = key;
        socket.emit("bb:score", { matchId, sc: snap.sc, winner: snap.wn });
      }
    };
    const me = mySlotRef.current;
    worker.postMessage({
      t: "start", mode: g?.settings?.mode, serveTeam: solo ? teamOf(me) : (g?.serveTeam || 1),
      maxTouches: g?.settings?.maxTouches || 0,
      powerups: !!g?.settings?.powerups,
      bots: solo ? slotsFor(g?.settings?.mode).filter((s) => s !== me) : [],
      tune: solo ? tuneRef.current : null,   // Sandbox gilt nur in der Übung
    });
    return () => {
      worker.terminate();
      if (workerRef.current === worker) workerRef.current = null;
      // Der Übungsstand soll nicht stehen bleiben, wenn die Übung endet
      if (solo) { buf.length = 0; play.live = false; }
    };
  }, [isHost, playing, practising, practiceRun, matchId, socket]);

  // Ist jemand getrennt, hält der Host die Zeit an (wie der Server im klassischen Modus)
  const someoneAway = playing && (game?.slots || []).some((s) => !game?.players?.[s]?.connected);
  useEffect(() => {
    workerRef.current?.postMessage({ t: "pause", v: someoneAway });
  }, [someoneAway, matchId, isHost, playing]);

  // ── Eingaben ──────────────────────────────────────────────────────────────
  // Laufrichtung hängt am Blick: vorwärts ist (cos yaw, sin yaw), rechts (-sin yaw, cos yaw).
  const sendInput = useCallback((force) => {
    const slot = mySlotRef.current;
    if (!slot || !activeRef.current) return;
    const k = keysRef.current;
    const { yaw, pitch } = lookRef.current;
    const f = (k.fwd ? 1 : 0) - (k.back ? 1 : 0);
    const r = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    let dx = f * c - r * s;
    let dz = f * s + r * c;
    const len = Math.hypot(dx, dz);
    if (len > 1) { dx /= len; dz /= len; }
    const cl = clickRef.current;
    const inp = {
      dx: round3(dx), dz: round3(dz), jump: !!k.jump,
      yaw: round3(yaw), pitch: round3(pitch), hc: cl.hc, hk: cl.hk, dc: cl.dc,
    };
    const key = `${inp.dx}|${inp.dz}|${inp.jump ? 1 : 0}|${inp.yaw}|${inp.pitch}|${inp.hc}|${inp.dc}`;
    const now = performance.now();
    const sent = sentRef.current;
    if (!force && (key === sent.key ? now - sent.at < REPEAT_MS : false)) return;
    sent.key = key;
    sent.at = now;
    if (isHostRef.current) {
      workerRef.current?.postMessage({ t: "input", slot, inp });
    } else {
      seqRef.current += 1;
      linkRef.current?.toHost({
        t: "i", s: seqRef.current, dx: inp.dx, dz: inp.dz, j: inp.jump ? 1 : 0,
        y: inp.yaw, p: inp.pitch, hc: inp.hc, hk: inp.hk, dc: inp.dc,
      });
    }
  }, []);

  const zuenden = useCallback(() => {
    const slot = mySlotRef.current;
    if (!slot) return;
    if (isHostRef.current) workerRef.current?.postMessage({ t: "power", slot });
    else linkRef.current?.toHost({ t: "u" });
  }, []);

  const toggleFull = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.().catch(() => { /* vom Browser verweigert — dann eben im Fenster */ });
  }, []);

  const toggleMute = useCallback(() => {
    const sfx = sfxRef.current;
    if (!sfx) return;
    sfx.setMuted(!sfx.muted);
    setMuted(sfx.muted);
    if (!sfx.muted && sfx.volume === 0) sfx.setVolume(1);
    setVol(sfx.muted ? 0 : sfx.volume);
  }, []);

  const lockMouse = useCallback(() => {
    const c = canvasRef.current;
    if (!c || !activeRef.current) return;
    mausRef.current.frisch = true;
    try {
      // Rohe Mausdaten ohne Beschleunigung des Systems, wo der Browser das kann — sonst die gewöhnliche Sperre
      let p = null;
      try { p = c.requestPointerLock?.({ unadjustedMovement: true }); } catch { p = c.requestPointerLock?.(); }
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          try { const q = c.requestPointerLock?.(); if (q && typeof q.catch === "function") q.catch(() => { /* zu schnell nach Esc — nächster Klick klappt */ }); } catch { /* nicht unterstützt */ }
        });
      }
    } catch { /* nicht unterstützt */ }
    // Beim Spielen gleich das ganze Bild (Esc gibt Maus und Vollbild zusammen wieder frei)
    const w = wrapRef.current;
    if (w && !document.fullscreenElement) w.requestFullscreen?.().catch(() => { /* verweigert: dann füllt es das Fenster */ });
  }, []);

  useEffect(() => {
    if (!mySlot) return undefined;
    const isTyping = (e) => {
      const el = e.target;
      return el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
    };
    const onDown = (e) => {
      if (isTyping(e) || !activeRef.current) return;
      const key = e.key.toLowerCase();
      if (e.repeat && (key === "e" || key === "shift" || key === "f" || key === "m" || key === "v")) return;
      if (key === "e") { zuenden(); return; }
      if (key === "f") { toggleFull(); return; }
      if (key === "m") { toggleMute(); return; }
      if (key === "shift") {
        clickRef.current.dc += 1;
        sfxRef.current?.dash();
        sendInput(true);
        return;
      }
      const k = KEY_MAP[key];
      if (!k) return;
      e.preventDefault();
      if (keysRef.current[k]) return;
      keysRef.current[k] = true;
      sendInput(true);
    };
    const onUp = (e) => {
      const k = KEY_MAP[e.key.toLowerCase()];
      if (!k || !keysRef.current[k]) return;
      keysRef.current[k] = false;
      sendInput(true);
    };
    const release = () => { keysRef.current = {}; sendInput(true); };
    const onLock = () => {
      const on = document.pointerLockElement === canvasRef.current;
      setLocked(on);
      if (!on) release();
    };
    const onMove = (e) => {
      if (document.pointerLockElement !== canvasRef.current) return;
      // Aussetzer verwerfen: das erste Ereignis nach dem Fangen und einzelne Riesensprünge weit über dem Schnitt
      const m = mausRef.current;
      const weite = Math.hypot(e.movementX, e.movementY);
      if (m.frisch) { m.frisch = false; m.mittel = 0; if (weite > 40) return; }
      if (weite > MAUS_SPRUNG && weite > m.mittel * 6 + 60) return;
      m.mittel += (weite - m.mittel) * 0.2;
      const look = lookRef.current;
      const k = MOUSE_RAD_PER_PX * sensRef.current;
      let yaw = look.yaw + e.movementX * k;
      if (yaw > Math.PI) yaw -= Math.PI * 2;
      else if (yaw < -Math.PI) yaw += Math.PI * 2;
      look.yaw = yaw;
      look.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, look.pitch - e.movementY * k));
    };
    const onMouseDown = (e) => {
      if (document.pointerLockElement !== canvasRef.current || !activeRef.current) return;
      if (e.button !== 0 && e.button !== 2) return;
      e.preventDefault();
      clickRef.current.hk = e.button === 2 ? 2 : 1;
      clickRef.current.hc += 1;
      sfxRef.current?.swing();
      // Sofort schicken, mit dem Blick dieses Augenblicks — der Schlag geht dorthin
      sendInput(true);
    };
    const onFull = () => setFull(document.fullscreenElement === wrapRef.current);
    // Blick fließt ständig; alle 33 ms reicht, weil er nur beim Schlag und für die Figur zählt
    const timer = setInterval(() => sendInput(false), SEND_MS);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", release);
    document.addEventListener("pointerlockchange", onLock);
    document.addEventListener("mousemove", onMove);
    // Mausrad: Kamera näher heran oder weiter weg — nur, solange die Maus im Spiel gefangen ist (sonst scrollt die Seite)
    const onWheel = (e) => {
      if (document.pointerLockElement !== canvasRef.current || !e.deltaY) return;
      e.preventDefault();
      zoomRef.current = stepZoom(zoomRef.current, e.deltaY);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("fullscreenchange", onFull);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", release);
      document.removeEventListener("pointerlockchange", onLock);
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("wheel", onWheel);
      document.removeEventListener("fullscreenchange", onFull);
    };
  }, [mySlot, sendInput, zuenden, toggleFull, toggleMute]);

  // Partie vorbei, Übung beendet oder Schlussbild: Maus wieder freigeben (die Knöpfe des Schlussbilds brauchen sie)
  useEffect(() => {
    if ((!active || endeTeam > 0) && document.pointerLockElement === canvasRef.current) document.exitPointerLock?.();
  }, [active, endeTeam]);

  // ── Darstellung ───────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    let ro = null;
    let instance = null;
    let resize = null;
    import("./renderBeach")
      .then(({ createBeach3D }) => {
        if (cancelled || !canvasRef.current || !wrapRef.current) return;
        instance = createBeach3D(canvasRef.current, { mode });
        if (!instance) { setFailed(true); return; }
        r3dRef.current = instance;
        resize = () => {
          const wrap = wrapRef.current;
          if (!wrap) return;
          const w = wrap.clientWidth || 0;
          const fs = document.fullscreenElement === wrap || wrap.dataset.gross === "1";
          const h = fs ? wrap.clientHeight : Math.round((w * 9) / 16);
          if (w > 0 && h > 0) instance.setSize(w, h, window.devicePixelRatio || 1);
        };
        resize();
        ro = new ResizeObserver(resize);
        ro.observe(wrapRef.current);
        document.addEventListener("fullscreenchange", resize);

        let last = performance.now();
        const frame = (now) => {
          raf = requestAnimationFrame(frame);
          let dt = now - last;
          last = now;
          if (dt > 250) dt = 250;
          const buf = bufRef.current;
          if (!buf.length) {
            // Schlussbild ohne Spielstand (Seite nach dem Ende neu geladen, später dazugekommen): die Figuren stehen trotzdem da
            if (!endeRef.current) return;
            const g0 = gameRef.current;
            const da = slotsRef.current;
            const leer = { blobs: {}, ball: { x: 0, y: -300, z: 0, vx: 0, vy: 0, vz: 0 }, netTop: NET_TOP, powerup: null, ev: null, sv: 0, hv: false, rally: false };
            const namen = {};
            const aussehen = {};
            for (const s of da) {
              leer.blobs[s] = { x: teamOf(s) === 1 ? -300 : 300, y: 44.5, z: 0, s: 1, yaw: 0, pitch: 0, sw: 0 };
              namen[s] = g0?.players?.[s]?.name || "";
              aussehen[s] = g0?.players?.[s]?.skin || null;
            }
            instance.render(leer, {
              slots: da, names: namen, skins: aussehen, ev: null, mySlot: null, look: null, dt, ende: endeRef.current,
              ball: gezeigt("ball", eigenRef.current.ball, g0?.players, da), platz: gezeigt("platz", eigenRef.current.platz, g0?.players, da),
            });
            return;
          }
          const play = playRef.current;
          const latest = buf[buf.length - 1];

          // Abstand zum neuesten Stand: beim Host ein Frame, sonst so viel, wie die
          // Leitung schwankt (ein Paketabstand plus zweimal die Schwankung).
          const n = netRef.current;
          const delayMs = isHostRef.current ? TICK_MS : Math.max(18, Math.min(220, n.gap + n.jit * 2));
          const target = latest.f - delayMs / TICK_MS;
          play.f += dt / TICK_MS;
          const err = target - play.f;
          if (Math.abs(err) > 25) play.f = target;
          else play.f += err * 0.06;

          let a = buf[0];
          let b = buf[0];
          for (let i = 1; i < buf.length; i++) {
            if (buf[i].f >= play.f) { a = buf[i - 1]; b = buf[i]; break; }
            a = buf[i]; b = buf[i];
          }
          const span = b.f - a.f || 1;
          const u = Math.max(0, Math.min(1, (play.f - a.f) / span));
          const st = lerpSnap(a, b, u);
          const phase = (u > 0.5 ? b : a).ph;
          const rally = phase === "rally";
          st.rally = rally;
          // Neue Angabe: Blick wieder übers Netz (Wunsch 22.11.2026). Wer sich im Ballwechsel umgedreht hatte, stand
          // sonst mit dem Rücken zum Netz an der Grundlinie und musste sich erst zurückdrehen. Gilt für alle auf dem
          // Feld, nicht nur für den Aufschläger; der Wechsel in die Phase „serve“ ist der Moment, in dem die Sim alle
          // auf ihre Plätze stellt (sim.js resetForServe).
          if (phase === "serve" && letztePhaseRef.current !== "serve" && mySlotRef.current) {
            lookRef.current = { yaw: startYaw(mySlotRef.current), pitch: START_PITCH };
          }
          letztePhaseRef.current = phase;

          const g = gameRef.current;
          const solo = practisingRef.current;
          const my = mySlotRef.current;
          const shown = slotsRef.current;
          const names = {};
          for (const s of shown) names[s] = g?.players?.[s]?.name || (solo ? "Bot" : "");
          // Aussehen der Figuren: der Worldflip-Blob jedes Spielers (der Server reicht ihn durch)
          const skins = {};
          for (const s of shown) skins[s] = g?.players?.[s]?.skin || null;
          const ego = !!my && activeRef.current && !endeRef.current;
          // Darf ich den Ball jetzt spielen? Beim eigenen Aufschlag immer (der Klick wirft ihn hoch)
          const ich = ego ? st.blobs[my] : null;
          const amAufschlag = ego && st.hv && st.sv === my;
          const reachNow = !!ich && rally && (amAufschlag || (!st.hv && inReach(st.ball, ich)));
          const punch = punchRef.current;
          punchRef.current = false;
          const ballView = instance.render(st, {
            slots: shown, names, skins, ev: st.ev, mySlot: ego ? my : null,
            ball: gezeigt("ball", eigenRef.current.ball, g?.players, shown),
            platz: gezeigt("platz", eigenRef.current.platz, g?.players, shown),
            look: ego ? lookRef.current : null, punch, third: thirdRef.current, reach: reachNow, zoom: zoomRef.current, dt,
            ende: endeRef.current,
          });

          // Anzeigen direkt am DOM — kein React-Render pro Bild
          if (crossRef.current) {
            crossRef.current.dataset.reach = reachNow ? "1" : "0";
            crossRef.current.style.display = ego ? "" : "none";
          }
          if (hintRef.current) {
            // Ein Wort unter dem Fadenkreuz, solange der eigene Aufschlag läuft
            const text = !ego || !rally || st.sv !== my ? "" : st.hv ? "Klick: Ball hochwerfen" : reachNow ? "Jetzt schlagen!" : "";
            if (hintRef.current.textContent !== text) hintRef.current.textContent = text;
            hintRef.current.style.display = text ? "" : "none";
          }
          if (arrowRef.current) {
            const show = ego && rally && ballView.off;
            arrowRef.current.style.display = show ? "" : "none";
            if (show) {
              arrowRef.current.style.left = `${50 + ballView.ax * 42}%`;
              arrowRef.current.style.top = `${50 - ballView.ay * 40}%`;
              arrowRef.current.style.transform =
                `translate(-50%, -50%) rotate(${Math.atan2(ballView.ax, ballView.ay)}rad)`;
            }
          }
          if (dashRef.current) {
            const cool = ego ? (latest.pl?.[my]?.[9] || 0) : 0;
            dashRef.current.style.transform = `scaleX(${1 - Math.min(1, cool / DASH_COOLDOWN)})`;
            dashRef.current.parentElement.style.display = ego ? "" : "none";
          }
          if (scoreRef.current) {
            const myTeam = my ? teamOf(my) : 1;
            const own = String(latest.sc[myTeam - 1]);
            const other = String(latest.sc[myTeam === 1 ? 1 : 0]);
            if (scoreRef.current.textContent !== own) scoreRef.current.textContent = own;
            if (scoreOtherRef.current && scoreOtherRef.current.textContent !== other) scoreOtherRef.current.textContent = other;
          }
        };
        raf = requestAnimationFrame(frame);
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      if (resize) document.removeEventListener("fullscreenchange", resize);
      r3dRef.current = null;
      instance?.dispose();
    };
  }, [mode]);

  const changeVol = (e) => {
    const v = Number(e.target.value);
    const sfx = sfxRef.current;
    if (sfx) {
      sfx.setVolume(v);
      sfx.setMuted(v === 0);
      setMuted(sfx.muted);
      if (v > 0) sfx.swing();   // gleich hören, wie laut es ist
    }
    setVol(v);
  };
  const sendeTune = (werte) => {
    setTune(werte);
    try { localStorage.setItem(TUNE_KEY, JSON.stringify(werte)); } catch { /* privates Fenster */ }
    if (practisingRef.current) workerRef.current?.postMessage({ t: "tune", tune: werte });
  };
  const changeTune = (k, v) => sendeTune({ ...tuneRef.current, [k]: Number(v) });
  const resetTune = () => sendeTune({ ...TUNE });

  const changeSens = (e) => {
    const v = Number(e.target.value);
    sensRef.current = v;
    setSens(v);
    try { localStorage.setItem(SENS_KEY, String(v)); } catch { /* privates Fenster */ }
  };

  // Anzeige der Verbindung: Host / direkt / über Server
  let linkLabel = null;
  if (practising) linkLabel = "Übung gegen den Bot";
  else if (isHost) linkLabel = "Du bist Host";
  else if (mySlot) {
    const st = linkInfo.status[game?.hostSlot];
    const how = st === "direct" ? "Direktverbindung" : "über Server";
    linkLabel = linkInfo.rtt != null ? `${how} · ${linkInfo.rtt} ms` : how;
  }

  const showMenu = active && !locked && !failed && !IS_COARSE_POINTER;
  const myTeam = mySlot ? teamOf(mySlot) : 0;
  // Anzeigetafel: die eigene Seite steht links (Zuschauer: Team 1)
  const linksTeam = myTeam || 1;
  const rechtsTeam = linksTeam === 1 ? 2 : 1;
  const teamName = (team) => slotsFor(mode).filter((s) => teamOf(s) === team)
    .map((s) => game?.players?.[s]?.name || (practising ? "Bot" : "")).filter(Boolean).join(" & ") || `Team ${team}`;
  const GRUND = { out: "Ball im Aus", touches: "zu viele Berührungen", ground: "Ball im Sand" };

  return (
    <div ref={wrapRef} data-gross={gross ? "1" : "0"} className={gross ? "fixed inset-0 z-[80] bg-black select-none" : "w-full relative bg-black select-none"}>
      <canvas
        ref={canvasRef}
        className="block w-full bv-field"
        style={full || gross ? { height: "100%", touchAction: "none" } : { aspectRatio: "16 / 9", touchAction: "none" }}
        onClick={lockMouse}
        onContextMenu={(e) => e.preventDefault()}
      />

      {/* Fadenkreuz: wird kräftig, sobald der Ball in Schlagreichweite ist */}
      <div ref={crossRef} className="bv-ego-cross" data-reach="0" style={{ display: "none", top: `${50 - THIRD_CROSS}%` }} />

      {/* Pfeil am Bildrand zum Ball, wenn er außerhalb des Blickfelds fliegt */}
      <div ref={arrowRef} className="bv-ego-arrow" style={{ display: "none" }}>
        <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
          <path d="M17 3 L30 24 L17 18 L4 24 Z" fill="#fff" stroke="#12304d" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      </div>

      {/* Hechtsprung: Balken füllt sich, bis er wieder bereit ist */}
      <div className="bv-ego-dash" style={{ display: "none" }} title="Hechtsprung">
        <div ref={dashRef} />
      </div>

      {/* Hinweis unter dem Fadenkreuz (Aufschlag) */}
      <div ref={hintRef} className="bv-ego-hint" style={{ display: "none", top: `calc(${50 - THIRD_CROSS}% + 26px)` }} />

      {/* Punktestand oben mittig, die eigene Seite links; darunter kurz, wer den letzten Punkt geholt hat */}
      {active && !endeTeam && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-none max-w-[92%]">
          <div className="bv-ego-board">
            <span className="bv-ego-team" style={{ "--team": TEAM_COLOR[linksTeam] }}>{teamName(linksTeam)}</span>
            <span ref={scoreRef} className="bv-ego-score" data-punkt={punkt?.team === linksTeam ? "1" : "0"}>0</span>
            <span className="bv-ego-colon">:</span>
            <span ref={scoreOtherRef} className="bv-ego-score" data-punkt={punkt?.team === rechtsTeam ? "1" : "0"}>0</span>
            <span className="bv-ego-team bv-ego-team-r" style={{ "--team": TEAM_COLOR[rechtsTeam] }}>{teamName(rechtsTeam)}</span>
          </div>
          {punkt && (
            <div key={punkt.id} className="bv-ego-punkt" style={{ "--team": TEAM_COLOR[punkt.team] }} role="status">
              <b>{myTeam && punkt.team === myTeam ? (slotsFor(mode).length > 2 ? "Punkt für euch!" : "Punkt für dich!") : `Punkt für ${teamName(punkt.team)}!`}</b>
              <span>{GRUND[punkt.grund] || ""}</span>
            </div>
          )}
        </div>
      )}

      {linkLabel && (
        <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/55 text-[11px] text-white/80 pointer-events-none">
          {linkLabel}
        </div>
      )}

      {active && !endeTeam && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
          <button type="button" onClick={toggleMute} className="bv-ego-tool" title={muted ? "Ton an (M)" : "Ton aus (M)"} aria-label={muted ? "Ton an" : "Ton aus"}>
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          <button type="button" onClick={toggleFull} className="bv-ego-tool" title="Vollbild (F)" aria-label="Vollbild">
            <Maximize size={15} />
          </button>
        </div>
      )}

      {/* Maus nicht gefangen: Menü. Nur die Tasten und die beiden Regler; die Partie läuft dahinter weiter. */}
      {showMenu && !endeTeam && (
        <div className="absolute inset-0 flex items-center justify-center p-4 bg-[rgb(8_16_28_/_0.55)] overflow-y-auto">
          <div className="bv-card w-full max-w-[460px] p-5 text-[var(--bv-ink)] my-auto">
            <h3 className="bv-display text-[24px] mb-3">{practising ? "Übung gegen den Bot" : "Pause"}</h3>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[14px] mb-4 items-center">
              <dt><Key>Maus</Key></dt><dd>umsehen und zielen</dd>
              <dt><Key>Linksklick</Key></dt><dd>schlagen, im Sprung schmettern</dd>
              <dt><Key>Rechtsklick</Key></dt><dd>nach oben zuspielen</dd>
              <dt className="flex gap-1"><Key>W</Key><Key>A</Key><Key>S</Key><Key>D</Key></dt><dd>laufen</dd>
              <dt><Key>Leertaste</Key></dt><dd>springen</dd>
              <dt><Key>Shift</Key></dt><dd>Hechtsprung</dd>
              <dt><Key>Mausrad</Key></dt><dd>Kamera näher oder weiter weg</dd>
              <dt><Key>Esc</Key></dt><dd>dieses Menü</dd>
            </dl>
            <label className="flex items-center gap-3 text-[13px] font-semibold mb-2">
              <span className="shrink-0 w-16">Ton</span>
              <input id="b3-ton" type="range" min="0" max="1" step="0.05" value={vol} onChange={changeVol} className="grow" style={{ accentColor: "var(--bv-sea)" }} />
              <span className="tabular-nums w-10 text-right">{Math.round(vol * 100)} %</span>
            </label>
            <label className="flex items-center gap-3 text-[13px] font-semibold mb-4">
              <span className="shrink-0 w-16">Maus</span>
              <input id="b3-maus" type="range" min="0.3" max="2.5" step="0.1" value={sens} onChange={changeSens} className="grow" style={{ accentColor: "var(--bv-sea)" }} />
              <span className="tabular-nums w-10 text-right">{sens.toFixed(1)}</span>
            </label>
            {practising && (
              <details className="mb-4 text-[13px]" open={sandboxAuf} onToggle={(e) => setSandboxAuf(e.currentTarget.open)}>
                <summary className="font-semibold cursor-pointer">Sandbox: Schlagkraft ausprobieren</summary>
                <div className="mt-2 space-y-1.5">
                  {TUNE_FELDER.map(([k, name, schritt]) => (
                    <label key={k} className="flex items-center gap-3">
                      <span className="shrink-0 w-28">{name}</span>
                      <input id={`b3-tune-${k}`} type="range" min={TUNE_GRENZEN[k][0]} max={TUNE_GRENZEN[k][1]} step={schritt} value={tune[k]} onChange={(e) => changeTune(k, e.target.value)} className="grow" style={{ accentColor: "var(--bv-coral)" }} />
                      <span className="tabular-nums w-10 text-right" style={tune[k] !== TUNE[k] ? { fontWeight: 700 } : undefined}>{tune[k]}</span>
                    </label>
                  ))}
                  <p className="bv-dim text-xs select-text">Gilt nur in der Übung. Werte: {TUNE_FELDER.map(([k]) => `${k} ${tune[k]}`).join(" · ")}</p>
                  <button type="button" className="bv-btn bv-btn-ghost" onClick={resetTune}>Zurücksetzen</button>
                </div>
              </details>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="bv-btn" onClick={lockMouse}><span>Spielen</span></button>
              {practising && (
                <button type="button" className="bv-btn bv-btn-ghost" onClick={() => onPractice?.(false)}><span>Übung beenden</span></button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Schlussbild: die Blobs stehen vorn im Sand (renderBeach „ende“), Sieger tanzen, Verlierer sitzen traurig da */}
      {endeTeam > 0 && !failed && (
        <div className="absolute inset-0 flex flex-col items-center justify-between p-6 pointer-events-none">
          <div className="bv-card px-6 py-4 text-center text-[var(--bv-ink)] pointer-events-auto">
            <p className="bv-display text-[32px] leading-tight">
              {myTeam ? (endeTeam === myTeam ? (slotsFor(mode).length > 2 ? "Ihr habt gewonnen!" : "Du hast gewonnen!") : `${teamName(endeTeam)} hat gewonnen`) : `${teamName(endeTeam)} hat gewonnen`}
            </p>
            <p className="bv-display text-[24px] bv-coral bv-num">{endeStand[linksTeam - 1]} : {endeStand[rechtsTeam - 1]}</p>
          </div>
          <div className="flex flex-wrap gap-2 pointer-events-auto">
            {practising ? (
              <>
                <button type="button" className="bv-btn" onClick={() => { setPracticeOver(0); setPracticeRun((n) => n + 1); lockMouse(); }}><span>Nochmal</span></button>
                <button type="button" className="bv-btn bv-btn-ghost" onClick={() => onPractice?.(false)}><span>Übung beenden</span></button>
              </>
            ) : (
              <button type="button" className="bv-btn" onClick={() => { setEndeZu(true); if (document.fullscreenElement) document.exitFullscreen?.(); }}><span>Weiter</span></button>
            )}
          </div>
        </div>
      )}

      {failed && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm font-semibold text-white bg-black/60">
          3D wird von diesem Browser nicht unterstützt.
        </div>
      )}
      {IS_COARSE_POINTER && mySlot && !full && (
        <p className="text-center text-xs bv-dim mt-2 bg-[var(--bv-sand)]">Ego-Volleyball braucht Maus und Tastatur.</p>
      )}
    </div>
  );
}
