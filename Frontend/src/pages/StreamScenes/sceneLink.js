// sceneLink.js — Verbindungen der 3D-Stream-Szenen nach außen.
//
//   • createControlLink — Steuerpult (/stream-szenen): fragt /api/stream-scenes/live (Kanalbetreiber; alter Link: /live/:key)
//     alle 1,5 s ab, meldet geänderte Einstellungen und neue einmalige Befehle (Drop …).
//   • createMusicFeed   — YTMusicApp auf dem Streamer-PC (ws://localhost:<port>/ws/scene):
//     Bass/Mitten/Höhen, erkannte Kicks, Tempo und der laufende Song. Verbindet sich von selbst neu.
//   • createBeatClock   — Takt der Szene: läuft mit fester BPM oder rastet auf die Kicks der Musik ein.
//   • requestBlob       — Blobs der Zuschauer (Aussehen aus dem Partykeller am Konto), gebündelt geladen.

// ── Steuerpult ──────────────────────────────────────────────────────────────
export function createControlLink(key, { onSettings, onCommand, onError } = {}) {
  let stopped = false;
  let timer = 0;
  let settingsSeq = -1;
  let commandSeq = null;           // erster Abruf: nur merken, alten Befehl nicht ausführen
  const poll = async () => {
    try {
      const url = key ? `/api/stream-scenes/live/${encodeURIComponent(key)}` : '/api/stream-scenes/live';
      const res = await fetch(url, { cache: 'no-store' });
      if (res.status === 404) { onError?.('Unbekannter Steuer-Link — im Steuerpult neu kopieren.'); }
      else if (res.ok) {
        const live = await res.json();
        if (live.settingsSeq !== settingsSeq) { settingsSeq = live.settingsSeq; onSettings?.(live.settings, live.channel); }
        if (commandSeq === null) commandSeq = live.commandSeq;
        else if (live.commandSeq > commandSeq) {
          commandSeq = live.commandSeq;
          // Befehle, die beim Abruf schon älter als 20 s sind (Quelle war aus), verfallen
          if (live.command && Date.now() - live.command.at < 20000) onCommand?.(live.command.type);
        }
      }
    } catch { /* offline — beim nächsten Abruf wieder */ }
    if (!stopped) timer = setTimeout(poll, 1500);
  };
  poll();
  return { stop() { stopped = true; clearTimeout(timer); } };
}

// ── Musik (YTMusicApp) ──────────────────────────────────────────────────────
export function createMusicFeed(port, { onAudio, onSong, onStatus } = {}) {
  let ws = null;
  let stopped = false;
  let retry = 0;
  let connected = false;
  const setStatus = (c) => { if (c !== connected) { connected = c; onStatus?.(c); } };
  const connect = () => {
    if (stopped) return;
    try { ws = new WebSocket(`ws://localhost:${port}/ws/scene`); } catch { schedule(); return; }
    ws.onopen = () => setStatus(true);
    ws.onmessage = (e) => {
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.type === 'audio') onAudio?.(m);
      else if (m.type === 'song') onSong?.(m);
    };
    ws.onclose = () => { setStatus(false); schedule(); };
    ws.onerror = () => { try { ws.close(); } catch { /* schon zu */ } };
  };
  const schedule = () => { if (!stopped) { clearTimeout(retry); retry = setTimeout(connect, 5000); } };
  connect();
  return {
    get connected() { return connected; },
    stop() { stopped = true; clearTimeout(retry); try { ws?.close(); } catch { /* egal */ } },
  };
}

// ── Takt ────────────────────────────────────────────────────────────────────
/**
 * Fortlaufender Takt (1 = ein Schlag). Ohne Musik mit fester BPM; mit Musik übernimmt er deren
 * Tempo (sobald die Erkennung sicher genug ist) und zieht die Phase sanft auf die erkannten Kicks.
 */
export function createBeatClock(startBpm = 124) {
  let beat = 0;
  let manualBpm = startBpm;
  let musicBpm = 0;
  let lastMusicAt = -1e9;
  let pendingKick = false;
  const clock = {
    get beat() { return beat; },
    get bpm() { return musicBpm > 0 && performance.now() - lastMusicAt < 4000 ? musicBpm : manualBpm; },
    get locked() { return musicBpm > 0 && performance.now() - lastMusicAt < 4000; },
    setManualBpm(b) { if (Number.isFinite(b) && b >= 40 && b <= 240) manualBpm = b; },
    /** Musik-Rahmen aus createMusicFeed. */
    music(m) {
      const hasPhase = typeof m.phase === 'number' && m.level > 0.02;
      if (m.level > 0.02 && m.bpm > 60 && m.conf > 0.15) {
        // Mit Taktraster ist das Tempo schon genau (ausgeglichen über ~8 s) → direkt; sonst weich
        musicBpm = hasPhase || !(musicBpm > 0 && Math.abs(m.bpm - musicBpm) < 4) ? m.bpm : musicBpm + (m.bpm - musicBpm) * 0.2;
        lastMusicAt = performance.now();
      }
      if (hasPhase) {
        // Die App kennt die Lage im Schlag (0 = Kick): sanft dorthin ziehen, auch bei großem Versatz
        // (gemessen: danach liegt der Takt der Szene 8–16 ms neben der echten Kick)
        const frac = beat - Math.floor(beat);
        let err = m.phase - frac;
        err -= Math.round(err);
        beat += err * 0.25;
        pendingKick = false;
      } else if (m.beat) pendingKick = true;
    },
    step(dt) {
      beat += dt * clock.bpm / 60;
      if (pendingKick) {
        pendingKick = false;
        if (clock.locked) {
          // auf den nächsten ganzen Schlag ziehen (nur kleine Abweichungen — Offbeats ignorieren)
          const err = Math.round(beat) - beat;
          if (Math.abs(err) < 0.3) beat += err * 0.35;
        }
      }
      return beat;
    },
  };
  return clock;
}

/** So lange gilt ein geladenes Aussehen, bevor neu gefragt wird. */
const LOOK_TTL = 60_000;

// ── Blobs der Zuschauer (Stream Starting, seit 1.12.2026) ───────────────────
// Wer im Partykeller sein Aussehen am Konto hat (Blob + Party-Sachen), tanzt damit; alle anderen bekommen einen
// festen Zufalls-Blob (blobFigure.js). Der Schlüssel "streamer" steht für den Kanalbetreiber am Pult.
const blobCache = new Map();     // Twitch-ID | "streamer" → { blob, at }
const blobWaiting = new Map();   // dito → [callbacks]
let blobTimer = 0;

async function flushBlobs() {
  blobTimer = 0;
  const keys = [...blobWaiting.keys()].slice(0, 100);
  const cbs = new Map(keys.map((k) => [k, blobWaiting.get(k)]));
  for (const k of keys) blobWaiting.delete(k);
  let data = { blobs: {}, streamer: null };
  try {
    const ids = keys.filter((k) => k !== 'streamer' && !k.startsWith('login:'));
    const namen = keys.filter((k) => k.startsWith('login:')).map((k) => k.slice(6));
    const res = await fetch(`/api/stream-scenes/blobs?ids=${ids.join(',')}&logins=${namen.join(',')}`);
    if (res.ok) data = await res.json();
  } catch { /* ohne Netz: Zufalls-Blobs */ }
  for (const [k, list] of cbs) {
    const blob = (k === 'streamer' ? data.streamer : k.startsWith('login:') ? data.logins?.[k.slice(6)] : data.blobs?.[k]) || null;
    blobCache.set(k, { blob, at: Date.now() });
    for (const cb of list) cb(blob);
  }
  if (blobWaiting.size && !blobTimer) blobTimer = setTimeout(flushBlobs, 250);
}

// Ohne Twitch-ID (Abspann: nur Namen aus den Credits) wird über den Twitch-Namen gesucht
const blobKey = (userId, login = '') => (userId === 'streamer' ? 'streamer'
  : /^\d{1,20}$/.test(String(userId || '')) ? String(userId)
    : /^[a-z0-9_]{2,25}$/i.test(String(login || '')) ? `login:${String(login).toLowerCase()}` : '');

/** Blob eines Zuschauers ({ skin, teile } oder null = keiner am Konto); userId "streamer" = der Kanalbetreiber. */
export function requestBlob(userId, cb, login = '') {
  const id = blobKey(userId, login);
  if (!id) { cb(null); return; }           // Testmodus, Statisten: keine Twitch-ID
  const hit = blobCache.get(id);
  if (hit && Date.now() - hit.at < LOOK_TTL) { cb(hit.blob); return; }
  if (!blobWaiting.has(id)) blobWaiting.set(id, []);
  blobWaiting.get(id).push(cb);
  if (!blobTimer) blobTimer = setTimeout(flushBlobs, 250);
}

/** Bekannter Blob ohne Laden (für den ersten Bau einer Figur). */
export function cachedBlob(userId, login = '') {
  return blobCache.get(blobKey(userId, login))?.blob || null;
}
