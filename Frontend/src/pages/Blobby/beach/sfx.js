// Blobby 3D — Töne. Seit dem 18.11.2026 echte, gemeinfreie Aufnahmen (public/media/blobby3d/klang/, Quellen in der
// README dort): Ballschlag, Schmetterball, Zuspiel, Sand, Pfiff, Jubel, Armschwung. Der Nutzer mochte die im Browser
// erzeugten Töne nicht; sie bleiben nur als Rückfall, solange eine Datei noch lädt oder fehlt.
//
// Je Klang mehrere Varianten, zufällig gewählt und leicht in der Tonhöhe gestreut — sonst klingt jeder Schlag gleich.
const STORE_KEY = "blobby_sound";
const KLANG = "/media/blobby3d/klang/";
const LAUT = 0.42;   // Aufnahmen spielen leiser als ihre volle Spitze (0,62 war dem Nutzer hier „bisschen zu laut“)
const DATEIEN = {
  schlag: ["schlag-1", "schlag-2", "schlag-3", "schlag-4"],
  schmetter: ["schmetter-1", "schmetter-2"],
  zuspiel: ["zuspiel-1", "zuspiel-2"],
  sand: ["sand-1", "sand-2"],
  pfiff: ["pfiff"],
  jubel: ["jubel"],
  hecht: ["hecht"],
  wusch: ["wusch-1", "wusch-2", "wusch-3"],
};

function readMuted() {
  try { return localStorage.getItem(STORE_KEY) === "0"; } catch { return false; }
}

const PEGEL_KEY = "blobby3d_laut";
function readPegel() {
  try {
    const roh = localStorage.getItem(PEGEL_KEY);
    const v = roh === null ? 1 : Number(roh);
    return v >= 0 && v <= 1 ? v : 1;
  } catch {
    return 1;
  }
}

export function createSfx() {
  let ctx = null;
  let muted = readMuted();
  let pegel = readPegel();   // Lautstärke-Regler im Spielmenü (0 … 1)
  let noise = null;
  const puffer = {};      // Dateiname → AudioBuffer (sobald geladen)
  let geladen = false;
  const zuletzt = {};     // Klang → zuletzt gespielte Variante (nicht zweimal dieselbe hintereinander)

  function ladeAlle(c) {
    if (geladen) return;
    geladen = true;
    for (const name of Object.values(DATEIEN).flat()) {
      fetch(`${KLANG}${name}.ogg`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((b) => c.decodeAudioData(b))
        .then((buf) => { puffer[name] = buf; })
        .catch(() => { /* fehlt oder nicht lesbar: der erzeugte Ton springt ein */ });
    }
  }

  // Erst bei der ersten Eingabe anlegen — vorher verweigert der Browser den Ton ohnehin
  function ready() {
    if (muted) return null;
    try {
      if (!ctx) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        ctx = new Ctor();
        const len = Math.floor(ctx.sampleRate * 0.3);
        noise = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        ladeAlle(ctx);
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }

  /** Aufnahme spielen. true = gespielt, false = (noch) nicht da → Rückfall. tempo: Tonhöhe/Tempo, streu: Streuung */
  function spiele(klang, vol = 1, { tempo = 1, streu = 0.06, delay = 0 } = {}) {
    const c = ready();
    if (!c) return true;   // stumm: auch kein Rückfall
    const da = DATEIEN[klang].filter((n) => puffer[n]);
    if (!da.length) return false;
    let name = da[Math.floor(Math.random() * da.length)];
    if (da.length > 1 && name === zuletzt[klang]) name = da[(da.indexOf(name) + 1) % da.length];
    zuletzt[klang] = name;
    const src = c.createBufferSource();
    src.buffer = puffer[name];
    src.playbackRate.value = tempo * (1 + (Math.random() * 2 - 1) * streu);
    const g = c.createGain();
    g.gain.value = Math.max(0, vol) * LAUT * pegel;
    src.connect(g).connect(c.destination);
    src.start(c.currentTime + delay);
    return true;
  }

  function tone(from, to, secs, gain, type = "sine", delay = 0) {
    const c = ready();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + secs);
    g.gain.setValueAtTime(Math.max(0.0002, gain * pegel), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + secs);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + secs + 0.02);
  }

  function hiss(secs, gain, freq, q = 0.8) {
    const c = ready();
    if (!c || !noise) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noise;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, gain * pegel), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + secs);
    src.connect(filter).connect(g).connect(c.destination);
    src.start(t);
    src.stop(t + secs + 0.02);
  }

  return {
    /** Ballberührung. kind: 1 Schlag, 2 Zuspiel, 3 Schmetterball, 4 hochgeworfen (Aufschlag). vol 0…1 */
    touch(kind, vol = 1) {
      if (kind === 3) {
        if (!spiele("schmetter", vol)) { tone(170, 48, 0.2, 0.5 * vol); hiss(0.09, 0.3 * vol, 1800); }
      } else if (kind === 1) {
        if (!spiele("schlag", 0.9 * vol)) { tone(230, 80, 0.13, 0.36 * vol); hiss(0.06, 0.18 * vol, 2200); }
      } else if (kind === 2) {
        if (!spiele("zuspiel", 0.7 * vol, { tempo: 1.05 })) tone(430, 300, 0.1, 0.2 * vol);
      } else if (kind === 4) {
        if (!spiele("wusch", 0.35 * vol, { tempo: 1.25 })) hiss(0.1, 0.05, 1200, 0.5);
      } else {
        tone(190, 95, 0.09, 0.22 * vol);
      }
    },
    /** Eigener Schlag in die Luft (der Arm) */
    swing() { if (!spiele("wusch", 0.4)) hiss(0.13, 0.07, 900, 0.5); },
    dash() { if (!spiele("hecht", 0.7, { tempo: 0.9 })) hiss(0.2, 0.09, 500, 0.4); },
    /**
     * Punkt. won: true eigener Punkt, false Punkt der anderen, null Zuschauer. grund: "ground", "out", "touches".
     * Erst der Ball im Sand, dann der Pfiff; beim eigenen Punkt jubelt jemand.
     */
    point(won, grund = "ground") {
      if (grund !== "touches") spiele("sand", 0.8, { streu: 0.1 });
      if (!spiele("pfiff", 0.5, { delay: 0.14, streu: 0.02 })) {
        if (won) { tone(660, 660, 0.12, 0.16, "triangle"); tone(880, 880, 0.2, 0.16, "triangle", 0.11); }
        else { tone(330, 220, 0.28, 0.14, "triangle"); }
      }
      if (won) spiele("jubel", 0.45, { delay: 0.3, streu: 0.03 });
    },
    get muted() { return muted; },
    /** Lautstärke 0 … 1 (Regler im Spielmenü); 0 ist stumm. */
    get volume() { return pegel; },
    setVolume(v) {
      pegel = Math.max(0, Math.min(1, Number(v) || 0));
      try { localStorage.setItem(PEGEL_KEY, String(pegel)); } catch { /* privates Fenster */ }
    },
    setMuted(v) {
      muted = !!v;
      try { localStorage.setItem(STORE_KEY, muted ? "0" : "1"); } catch { /* privates Fenster */ }
    },
    close() {
      try { ctx?.close(); } catch { /* schon zu */ }
      ctx = null;
    },
  };
}
