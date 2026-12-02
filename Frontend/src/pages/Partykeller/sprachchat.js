// sprachchat.js — der Sprachchat im Partykeller: Mikrofon, Verbindungen zu den Leuten in der Nähe, Klang im Raum.
//
// Aufbau:
//   · Das eigene Mikrofon läuft durch einen Lautstärkeregler und einen Stimmfilter (Telefon, Roboter …) und geht
//     erst dann hinaus — die anderen hören einen also schon gefiltert:
//       Mikrofon → eingang (Lautstärke) → Pegelmesser
//                                       → vorlauf (30 ms) → tor (Rauschsperre) → Filter → summe → sendeRegler (0 = stumm) → hinaus zu den anderen
//                                                        → testRegler (Selbsttest) → eigener Lautsprecher
//     Stumm heißt: der sendeRegler steht auf null. Das Mikrofon selbst bleibt offen — so zeigt die Pegelanzeige auch
//     dann etwas, wenn einen niemand hört (Push-to-talk, Selbsttest).
//   · Durchsage des DJs (seit 26.11.2026): Solange sie läuft, gilt der DJ für alle als „steht direkt neben mir“ —
//     jeder verbindet sich mit ihm und hört ihn in voller Lautstärke, egal wo im Partykeller. Wer den Sprachchat nicht
//     eingeschaltet hat, hört trotzdem zu: Der Sprachchat läuft dann ohne Mikrofon (mikroHolen(true)) und verbindet
//     sich nur mit dem DJ. Der DJ selbst verbindet sich für die Dauer mit allen (setIchSage).
//   · Hall der Durchsage (seit 27.11.2026, für alle, nicht nur mit Pass): Solange man selbst eine Durchsage macht,
//     läuft die gefilterte Stimme zusätzlich durch einen Nachhall wie aus der Anlage eines großen Saals und geht mit
//     hinaus (summe → Hochpass → Vorverzögerung → Hall → hallNass → sendeRegler). Gerechnet wird beim Sprecher — so
//     hören ihn alle gleich, auch wer nur zuhört.
//   · Rauschsperre (seit 26.11.2026): Unter einer einstellbaren Schwelle bleibt das Tor zu — Tastatur, Maus und
//     Raumgeräusche gehen nicht hinaus. Gemessen wird VOR dem Tor, fünfzigmal je Sekunde; der Ton selbst läuft 30 ms
//     verzögert hindurch, damit das Tor schon offen ist, wenn der Anfang eines Worts ankommt. Nach dem letzten lauten
//     Augenblick bleibt es noch kurz offen (leise Wortenden, Atempausen).
//   · Der Browser bereitet das Mikrofon selbst auf (Echo-Unterdrückung, Rauschunterdrückung, automatische
//     Lautstärke). Das ist abschaltbar: Die Echo-Unterdrückung dämpft die eigene Stimme, sobald aus dem Lautsprecher
//     etwas kommt — im Selbsttest also dauernd —, und die automatische Lautstärke „pumpt“ bei langem Sprechen.
//   · Zu jeder Person in der Nähe gibt es eine eigene Verbindung (WebRTC). Verabredet wird sie über den
//     Partykeller-Server (`senden` / `signal`); der Ton selbst läuft über den eigenen Vermittler der Seite — nie direkt
//     von Browser zu Browser, sonst sähen die Leute einander die IP-Adresse (`zugang.nurRelay`, Backend
//     partykeller/sprachZugang.js).
//   · Jede fremde Stimme hat einen eigenen Lautstärke- und Seitenregler: leiser mit dem Abstand, von links oder rechts,
//     dazu die Lautstärke, die man dieser Person selbst gegeben hat. Die Regeln stehen in sprach.js.
//   · Von zwei Leuten bietet immer die mit der kleineren Nummer die Verbindung an — so gibt es nie zwei Angebote
//     gleichzeitig.
//
// Nichts wird aufgenommen oder gespeichert. Ohne Klick läuft nichts: `mikroHolen` fragt den Browser nach dem Mikrofon.
import { SPRACH, auswahl, filterId, persLaut } from "./sprach.js";

const TAKT_MS = 120;
const TOR_TAKT_MS = 20; // so oft prüft die Rauschsperre den Pegel
const TOR_VORLAUF_S = 0.03; // so viel später kommt der Ton am Tor an als die Messung
const TOR_HALTEN_MS = 350; // so lange bleibt das Tor nach dem letzten lauten Augenblick offen
const PAUSE_MS = 4000; // nach einem Abbruch so lange kein neuer Versuch mit dieser Person

/** Kennlinie für den Verzerrer (Telefon, Megafon): je größer `staerke`, desto kratziger. */
function kennlinie(staerke) {
  const n = 1024;
  const k = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const x = (i / (n - 1)) * 2 - 1;
    k[i] = ((1 + staerke) * x) / (1 + staerke * Math.abs(x));
  }
  return k;
}

/** Nachhall eines großen Raums: abklingendes Rauschen als Impulsantwort. */
function hallAntwort(ctx, sekunden = 2.2, kurve = 2.6) {
  const n = Math.floor(ctx.sampleRate * sekunden);
  const puffer = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let k = 0; k < 2; k += 1) {
    const d = puffer.getChannelData(k);
    for (let i = 0; i < n; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** kurve;
  }
  return puffer;
}

/** So viel Hall kommt bei einer Durchsage dazu (der trockene Ton bleibt voll). */
const DURCHSAGE_HALL = 0.6;

/**
 * @param {{ senden: (an: number, daten: object) => void, ortVon: (id: number) => ({ abstand: number, laut: number, pan: number } | null),
 *   onSpricht?: (ids: Set<number>) => void, stummSeite?: () => boolean }} o
 *   senden: Nachricht zum Verbinden an eine Person (läuft über den Partykeller-Server)
 *   ortVon: wo die Person gerade steht, von einem selbst aus (Szene: stimmeVon) — null, solange es sie im Bild nicht gibt
 *   onSpricht: wer gerade spricht (auch man selbst), nur bei Änderung
 *   stummSeite: der Ton der ganzen Seite ist aus → auch die Stimmen
 */
/**
 * Die Mikrofone des Geräts: [{ id, name }]. Braucht keinen laufenden Sprachchat — das Menü fragt, sobald der Reiter
 * offen ist. Solange der Browser das Mikrofon für die Seite noch nie erlaubt hat, gibt er weder Namen noch Kennungen
 * heraus: Dann ist die Liste leer (das Menü sagt, warum).
 */
export async function mikroGeraete() {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  const alle = await navigator.mediaDevices.enumerateDevices();
  return alle.filter((d) => d.kind === "audioinput" && d.deviceId && d.deviceId !== "default" && d.deviceId !== "communications").map((d, i) => ({ id: d.deviceId, name: d.label || `Mikrofon ${i + 1}` }));
}

export function createSprachchat({ senden, ortVon, onSpricht, stummSeite = () => false }) {
  let ctx = null;
  let mikro = null; // MediaStream vom Mikrofon
  let quelle = null;
  let ausgang = null; // was hinausgeht (nach dem Filter)
  let eingang = null; // Lautstärke des eigenen Mikrofons
  let vorlauf = null; // kurze Verzögerung vor dem Tor
  let tor = null; // Rauschsperre: 1 = offen, 0 = zu
  let torSchwelle = 0; // Effektivwert, ab dem das Tor aufgeht (0 = Rauschsperre aus)
  let torOffenBis = 0;
  let torUhr = 0;
  let torOffen = true;
  const verarb = { echo: false, rausch: true, agc: false }; // was der Browser am Mikrofon aufbereitet (Vorgaben wie in prefs.js)
  let summe = null; // die gefilterte Stimme, bevor sie hinausgeht
  let sendeRegler = null; // 0 = niemand hört einen (stumm, Push-to-talk ohne Taste, Selbsttest)
  let testRegler = null; // Selbsttest: die eigene Stimme auf dem eigenen Lautsprecher
  let mikroFaktor = 1;
  let test = false;
  let geraet = ""; // gewähltes Mikrofon (deviceId), leer = das des Systems
  let durchsage = null; // ID des DJs, solange er eine Durchsage macht (man hört ihn überall voll)
  let ichSage = false; // man macht selbst gerade die Durchsage: mit allen verbinden
  let hallNass = null; // Anteil des Durchsage-Halls, der hinausgeht (0 = aus)
  let hallAn = false;
  let meinPegel = null;
  let kette = []; // Bausteine des laufenden Filters (zum Abbauen)
  let zugang = null;
  let ich = null;
  let stumm = false;
  let filter = "normal";
  let gesamt = 1;
  let uhr = 0;
  let sprichtAlt = "";
  const leute = new Set(); // wer sein Mikrofon an hat (ohne einen selbst)
  const laut = new Map(); // id -> eigene Lautstärke für diese Person
  const peers = new Map(); // id -> { pc, wartend, audio, quelle, pegel, gain, pan }
  const pause = new Map(); // id -> Zeit, ab der wieder verbunden werden darf
  const messfeld = new Float32Array(512);

  const pegelVon = (analyser) => {
    analyser.getFloatTimeDomainData(messfeld);
    let s = 0;
    for (let i = 0; i < messfeld.length; i += 1) s += messfeld[i] * messfeld[i];
    return Math.sqrt(s / messfeld.length);
  };

  /** Den Stimmfilter zwischen Mikrofon und Ausgang neu stecken. */
  function steckeFilter() {
    if (!ctx || !tor) return;
    tor.disconnect();
    for (const k of kette) {
      try {
        k.stop?.();
      } catch {
        /* lief nicht */
      }
      k.disconnect();
    }
    kette = [];
    const neu = (k) => {
      kette.push(k);
      return k;
    };
    const bq = (type, frequency, Q = 0.7) => {
      const f = neu(ctx.createBiquadFilter());
      f.type = type;
      f.frequency.value = frequency;
      f.Q.value = Q;
      return f;
    };
    const gain = (v) => {
      const g = neu(ctx.createGain());
      g.gain.value = v;
      return g;
    };
    const zerre = (staerke) => {
      const w = neu(ctx.createWaveShaper());
      w.curve = kennlinie(staerke);
      return w;
    };
    const reihe = (...k) => {
      let von = tor;
      for (const n of k) {
        von.connect(n);
        von = n;
      }
      von.connect(summe);
    };
    if (filter === "telefon") reihe(bq("highpass", 420), bq("lowpass", 2900), zerre(6), gain(0.9));
    else if (filter === "megafon") reihe(bq("bandpass", 1700, 0.6), gain(3), zerre(45), bq("highpass", 500), gain(0.55));
    else if (filter === "dumpf") reihe(bq("lowpass", 420, 2), gain(1.5));
    else if (filter === "roboter") {
      // Ringmodulator: die Stimme wird mit einem tiefen Ton vervielfacht
      const ring = gain(0);
      const ton = neu(ctx.createOscillator());
      ton.frequency.value = 52;
      ton.connect(ring.gain);
      ton.start();
      tor.connect(ring);
      const hell = bq("highpass", 180);
      ring.connect(hell);
      const raus = gain(1.6);
      hell.connect(raus);
      raus.connect(summe);
    } else if (filter === "hall") {
      const direkt = gain(0.85);
      tor.connect(direkt);
      direkt.connect(summe);
      const hall = neu(ctx.createConvolver());
      hall.buffer = hallAntwort(ctx);
      const nass = gain(0.7);
      tor.connect(hall);
      hall.connect(nass);
      nass.connect(summe);
    } else tor.connect(summe);
  }

  /** Den sendeRegler und den testRegler nach dem Stand stellen (weich, damit es nicht knackt). */
  function stelleRegler() {
    if (!ctx || !sendeRegler) return;
    const t = ctx.currentTime;
    sendeRegler.gain.setTargetAtTime(stumm || test ? 0 : 1, t, 0.015);
    testRegler.gain.setTargetAtTime(test ? 1 : 0, t, 0.015);
  }

  const mikroWunsch = () => ({ audio: { echoCancellation: verarb.echo, noiseSuppression: verarb.rausch, autoGainControl: verarb.agc, ...(geraet ? { deviceId: { exact: geraet } } : {}) }, video: false });

  /** Rauschsperre: fünfzigmal je Sekunde den Pegel vor dem Tor ansehen und das Tor öffnen oder schließen. */
  function torTakt() {
    if (!ctx || !tor || !meinPegel) return;
    const jetzt = performance.now();
    if (torSchwelle <= 0) torOffenBis = Infinity;
    else {
      if (torOffenBis === Infinity) torOffenBis = 0;
      if (pegelVon(meinPegel) >= torSchwelle) torOffenBis = jetzt + TOR_HALTEN_MS;
    }
    const offen = jetzt < torOffenBis;
    if (offen === torOffen) return;
    torOffen = offen;
    // schnell auf (das Wort soll nicht angeschnitten werden), weich zu (kein Knacken)
    tor.gain.setTargetAtTime(offen ? 1 : 0, ctx.currentTime, offen ? 0.004 : 0.05);
  }

  /** Das Mikrofon neu öffnen (anderes Gerät, andere Aufbereitung) und an die laufende Kette hängen. */
  async function mikroNeu() {
    if (!mikro || !ctx) return;
    const frisch = await navigator.mediaDevices.getUserMedia(mikroWunsch());
    if (!ctx) {
      for (const t of frisch.getTracks()) t.stop(); // inzwischen ausgeschaltet
      return;
    }
    quelle.disconnect();
    for (const t of mikro.getTracks()) t.stop();
    mikro = frisch;
    quelle = ctx.createMediaStreamSource(mikro);
    quelle.connect(eingang);
  }

  /**
   * Fragt den Browser nach dem Mikrofon. Wirft, wenn es keins gibt oder die Person ablehnt. Muss aus einem Klick kommen.
   * ohneMikro: nur zuhören (Durchsagen des DJs) — es wird nichts gefragt und nichts aufgenommen; hinaus geht Stille.
   */
  async function mikroHolen(ohneMikro = false) {
    if (ctx) return;
    if (typeof RTCPeerConnection === "undefined" || (!ohneMikro && !navigator.mediaDevices?.getUserMedia)) throw new Error("Dein Browser kann keinen Sprachchat.");
    if (!ohneMikro) {
      try {
        mikro = await navigator.mediaDevices.getUserMedia(mikroWunsch());
      } catch (e) {
        // das gemerkte Mikrofon gibt es nicht mehr (abgesteckt): mit dem des Systems weiter
        if (!geraet || (e?.name !== "OverconstrainedError" && e?.name !== "NotFoundError")) throw e;
        geraet = "";
        mikro = await navigator.mediaDevices.getUserMedia(mikroWunsch());
      }
    }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    await ctx.resume().catch(() => {});
    quelle = mikro ? ctx.createMediaStreamSource(mikro) : ctx.createGain(); // ohne Mikrofon: ein stummer Platzhalter
    ausgang = ctx.createMediaStreamDestination();
    eingang = ctx.createGain();
    eingang.gain.value = mikroFaktor;
    summe = ctx.createGain();
    sendeRegler = ctx.createGain();
    sendeRegler.gain.value = stumm || test ? 0 : 1;
    testRegler = ctx.createGain();
    testRegler.gain.value = test ? 1 : 0;
    meinPegel = ctx.createAnalyser();
    meinPegel.fftSize = 512;
    vorlauf = ctx.createDelay(0.2);
    vorlauf.delayTime.value = TOR_VORLAUF_S;
    tor = ctx.createGain();
    torOffen = true;
    torOffenBis = 0;
    quelle.connect(eingang);
    eingang.connect(meinPegel);
    eingang.connect(vorlauf);
    vorlauf.connect(tor);
    if (!torUhr) torUhr = setInterval(torTakt, TOR_TAKT_MS);
    summe.connect(sendeRegler);
    sendeRegler.connect(ausgang);
    summe.connect(testRegler);
    testRegler.connect(ctx.destination);
    // Hall der Durchsage: läuft immer mit, ist aber nur offen, solange man selbst durchsagt. Der Hochpass hält den
    // Hall schlank (tiefe Anteile machen ihn dumpf), die Vorverzögerung trennt ihn hörbar von der Stimme.
    const hallVor = ctx.createBiquadFilter();
    hallVor.type = "highpass";
    hallVor.frequency.value = 280;
    const hallWeg = ctx.createDelay(0.2);
    hallWeg.delayTime.value = 0.045;
    const hall = ctx.createConvolver();
    hall.buffer = hallAntwort(ctx, 1.9, 2.2);
    hallNass = ctx.createGain();
    hallNass.gain.value = hallAn ? DURCHSAGE_HALL : 0;
    summe.connect(hallVor);
    hallVor.connect(hallWeg);
    hallWeg.connect(hall);
    hall.connect(hallNass);
    hallNass.connect(sendeRegler);
    steckeFilter();
  }

  /** Ein anderes Mikrofon nehmen (deviceId, leer = das des Systems). Läuft der Sprachchat, wird im Betrieb gewechselt. */
  async function setGeraet(id) {
    const neu = typeof id === "string" ? id : "";
    if (neu === geraet) return;
    geraet = neu;
    await mikroNeu();
  }

  /**
   * Was der Browser am Mikrofon aufbereitet: { echo, rausch, agc } (fehlende Felder bleiben). Läuft das Mikrofon,
   * wird es mit den neuen Einstellungen neu geöffnet.
   */
  async function setVerarbeitung(o = {}) {
    let neu = false;
    for (const k of ["echo", "rausch", "agc"]) {
      if (typeof o[k] !== "boolean" || o[k] === verarb[k]) continue;
      verarb[k] = o[k];
      neu = true;
    }
    if (neu) await mikroNeu();
  }

  function schliesse(id, sagEs = false, pauseMs = 0) {
    const p = peers.get(id);
    if (!p) return;
    peers.delete(id);
    if (pauseMs) pause.set(id, Date.now() + pauseMs);
    if (sagEs) senden(id, { ende: true });
    p.pc.onicecandidate = null;
    p.pc.ontrack = null;
    p.pc.onconnectionstatechange = null;
    try {
      p.pc.close();
    } catch {
      /* war schon zu */
    }
    p.quelle?.disconnect();
    p.pegel?.disconnect();
    p.gain?.disconnect();
    p.pan?.disconnect();
    if (p.audio) {
      p.audio.pause();
      p.audio.srcObject = null;
    }
  }

  /** Die Stimme der anderen Person an den eigenen Lautsprecher hängen: Pegelmesser → Lautstärke → Seite. */
  function anschliessen(p, stream) {
    if (p.quelle || !ctx) return;
    // Chrome lässt den Ton einer Verbindung nur fließen, wenn er auch an einem (stummen) Audio-Element hängt
    p.audio = new Audio();
    p.audio.muted = true;
    p.audio.srcObject = stream;
    p.audio.play().catch(() => {});
    p.quelle = ctx.createMediaStreamSource(stream);
    p.pegel = ctx.createAnalyser();
    p.pegel.fftSize = 512;
    p.gain = ctx.createGain();
    p.gain.gain.value = 0; // der nächste Takt stellt die richtige Lautstärke ein
    p.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    p.quelle.connect(p.pegel);
    p.quelle.connect(p.gain);
    if (p.pan) {
      p.gain.connect(p.pan);
      p.pan.connect(ctx.destination);
    } else p.gain.connect(ctx.destination);
  }

  function neuerPeer(id) {
    schliesse(id);
    const pc = new RTCPeerConnection({ iceServers: zugang.iceServers || [], iceTransportPolicy: zugang.nurRelay ? "relay" : "all" });
    const p = { pc, wartend: [], audio: null, quelle: null, pegel: null, gain: null, pan: null };
    peers.set(id, p);
    for (const t of ausgang.stream.getAudioTracks()) pc.addTrack(t, ausgang.stream);
    pc.onicecandidate = (e) => e.candidate && senden(id, { ice: e.candidate.toJSON() });
    pc.ontrack = (e) => anschliessen(p, e.streams[0] || new MediaStream([e.track]));
    pc.onconnectionstatechange = () => {
      if (peers.get(id) === p && (pc.connectionState === "failed" || pc.connectionState === "closed")) schliesse(id, true, PAUSE_MS);
    };
    return p;
  }

  async function anbieten(id) {
    const p = neuerPeer(id);
    try {
      await p.pc.setLocalDescription(await p.pc.createOffer());
      if (peers.get(id) === p) senden(id, { sdp: { type: p.pc.localDescription.type, sdp: p.pc.localDescription.sdp } });
    } catch {
      schliesse(id, false, PAUSE_MS);
    }
  }

  /** Eine Nachricht zum Verbinden ist angekommen (vom Partykeller-Server weitergereicht). */
  async function signal(von, daten) {
    if (!zugang || !daten || !leute.has(von)) return;
    if (daten.ende) {
      schliesse(von, false, PAUSE_MS);
      return;
    }
    try {
      if (daten.sdp?.type === "offer") {
        const p = neuerPeer(von);
        await p.pc.setRemoteDescription(daten.sdp);
        for (const c of p.wartend.splice(0)) await p.pc.addIceCandidate(c).catch(() => {});
        await p.pc.setLocalDescription(await p.pc.createAnswer());
        if (peers.get(von) === p) senden(von, { sdp: { type: p.pc.localDescription.type, sdp: p.pc.localDescription.sdp } });
      } else if (daten.sdp?.type === "answer") {
        const p = peers.get(von);
        if (!p || p.pc.signalingState !== "have-local-offer") return;
        await p.pc.setRemoteDescription(daten.sdp);
        for (const c of p.wartend.splice(0)) await p.pc.addIceCandidate(c).catch(() => {});
      } else if (daten.ice) {
        const p = peers.get(von);
        if (!p) return;
        if (p.pc.remoteDescription) await p.pc.addIceCandidate(daten.ice).catch(() => {});
        else p.wartend.push(daten.ice);
      }
    } catch {
      schliesse(von, true, PAUSE_MS);
    }
  }

  /** Läuft ein paar Mal je Sekunde: Verbindungen auf- und abbauen, Lautstärke und Seite nachführen, wer spricht. */
  function takt() {
    if (!zugang || !ctx) return;
    const jetzt = Date.now();
    const orte = new Map();
    const kandidaten = [];
    for (const id of leute) {
      let o = ortVon(id);
      // Durchsage: der DJ gilt als „direkt neben mir“ (voll, aus der Mitte); mache ich sie selbst, verbinde ich mich
      // mit allen — hören will ich sie dabei nur so laut, wie sie wirklich stehen
      if (id === durchsage) o = { abstand: 0, laut: 1, pan: 0 };
      else if (ichSage) o = { abstand: 0, laut: o ? o.laut : 0, pan: o ? o.pan : 0 };
      if (!o) continue;
      orte.set(id, o);
      kandidaten.push({ id, abstand: o.abstand, verbunden: peers.has(id) });
    }
    const halten = auswahl(kandidaten, ichSage ? 64 : SPRACH.max);
    for (const id of [...peers.keys()]) if (!halten.has(id)) schliesse(id, true, 1500);
    for (const id of halten) {
      if (!peers.has(id) && ich < id && !((pause.get(id) || 0) > jetzt)) anbieten(id);
    }
    const leise = stummSeite();
    const t = ctx.currentTime;
    const spricht = [];
    if (!stumm && !test && meinPegel && pegelVon(meinPegel) > SPRACH.spricht) spricht.push(ich);
    for (const [id, p] of peers) {
      if (!p.gain) continue;
      const o = orte.get(id);
      const ziel = leise || !o ? 0 : Math.max(0, Math.min(2.5, o.laut * persLaut(laut.get(id) ?? 1) * gesamt));
      p.gain.gain.setTargetAtTime(ziel, t, 0.08);
      if (p.pan && o) p.pan.pan.setTargetAtTime(o.pan, t, 0.08);
      if (pegelVon(p.pegel) > SPRACH.spricht) spricht.push(id);
    }
    const key = spricht.sort((a, b) => a - b).join(",");
    if (key !== sprichtAlt) {
      sprichtAlt = key;
      onSpricht?.(new Set(spricht));
    }
  }

  function trennAlle() {
    for (const id of [...peers.keys()]) schliesse(id);
    pause.clear();
  }

  return {
    mikroHolen,
    /** Der Server hat den Zugang gegeben (auch nach einer neuen Verbindung zum Server): ab jetzt wird verbunden. */
    start(neuerZugang, meineId) {
      trennAlle();
      zugang = neuerZugang;
      ich = meineId;
      if (!uhr) uhr = setInterval(takt, TAKT_MS);
    },
    /** Wer außer einem selbst sein Mikrofon an hat. Wer es ausmacht oder geht, wird getrennt. */
    setLeute(ids) {
      leute.clear();
      for (const id of ids) if (id !== ich) leute.add(id);
      for (const id of [...peers.keys()]) if (!leute.has(id)) schliesse(id);
    },
    signal,
    /** Eigenes Mikrofon stumm (die Verbindungen bleiben, man hört weiter zu). Auch Push-to-talk ohne Taste ist „stumm“. */
    setStumm(an) {
      stumm = !!an;
      stelleRegler();
    },
    /** Selbsttest: die eigene Stimme (mit Filter und Lautstärke) auf dem eigenen Lautsprecher. Solange hört einen sonst niemand. */
    setTest(an) {
      test = !!an;
      stelleRegler();
    },
    /** Lautstärke des eigenen Mikrofons (0 … 2, 1 = unverändert). */
    setMikroLaut(v) {
      mikroFaktor = Math.max(0, Math.min(2, Number(v) || 0));
      if (eingang && ctx) eingang.gain.setTargetAtTime(mikroFaktor, ctx.currentTime, 0.03);
    },
    setGeraet,
    setVerarbeitung,
    /** Rauschsperre: Effektivwert (0 … 1), ab dem man zu hören ist; 0 schaltet sie aus. */
    setTor(schwelle) {
      torSchwelle = Math.max(0, Math.min(1, Number(schwelle) || 0));
    },
    /** Ist das Tor der Rauschsperre gerade offen? (für die Anzeige) */
    torOffen: () => torOffen,
    geraete: mikroGeraete,
    /** Wer gerade eine Durchsage macht (ID des DJs oder null): Den hört man überall in voller Lautstärke. */
    setDurchsage(id) {
      durchsage = Number.isInteger(id) ? id : null;
    },
    /** Man macht selbst die Durchsage: für die Dauer mit allen verbinden, auch mit denen, die weit weg stehen. */
    setIchSage(an) {
      ichSage = !!an;
    },
    /** Hall der Durchsage an oder aus (an, solange man selbst durchsagt — für alle, auch ohne Pass). */
    setDurchsageHall(an) {
      hallAn = !!an;
      if (hallNass && ctx) hallNass.gain.setTargetAtTime(hallAn ? DURCHSAGE_HALL : 0, ctx.currentTime, hallAn ? 0.01 : 0.4);
    },
    /** Hat dieser Sprachchat ein Mikrofon (oder hört er nur zu)? */
    hatMikro: () => !!mikro,
    /** Pegel des eigenen Mikrofons gerade (Effektivwert 0 … 1, nach dem Lautstärkeregler) — auch wenn einen niemand hört. */
    pegel: () => (meinPegel ? pegelVon(meinPegel) : 0),
    /** Ist das Mikrofon geöffnet (nach mikroHolen)? */
    bereit: () => !!ctx,
    setFilter(id) {
      const neu = filterId(id);
      if (neu === filter) return;
      filter = neu;
      steckeFilter();
    },
    /** Lautstärke einer einzelnen Person (0 … 2). */
    setLaut(id, v) {
      laut.set(id, persLaut(v));
    },
    /** Lautstärke aller Stimmen (0 … 1). */
    setGesamt(v) {
      gesamt = Math.max(0, Math.min(1, Number(v) || 0));
    },
    /** Die Verbindung zum Server ist weg: alle Gespräche enden, das Mikrofon bleibt bereit. */
    trennAlle() {
      trennAlle();
      zugang = null;
    },
    /** Alles aus: Verbindungen zu, Mikrofon freigeben. */
    aus() {
      clearInterval(uhr);
      uhr = 0;
      trennAlle();
      zugang = null;
      leute.clear();
      for (const t of mikro?.getTracks() || []) t.stop();
      mikro = null;
      quelle = null;
      eingang = null;
      clearInterval(torUhr);
      torUhr = 0;
      vorlauf = null;
      tor = null;
      summe = null;
      sendeRegler = null;
      testRegler = null;
      hallNass = null;
      test = false;
      kette = [];
      ctx?.close().catch(() => {});
      ctx = null;
      if (sprichtAlt) onSpricht?.(new Set());
      sprichtAlt = "";
    },
    /** Für den Prüfstand: Stand je Verbindung. */
    _stand: () => ({ filter, stumm, test, mikroFaktor, torSchwelle, torOffen, tor: tor ? Math.round(tor.gain.value * 100) / 100 : null, verarb: { ...verarb }, sendet: sendeRegler ? Math.round(sendeRegler.gain.value * 100) / 100 : null, probe: testRegler ? Math.round(testRegler.gain.value * 100) / 100 : null, hall: hallNass ? Math.round(hallNass.gain.value * 100) / 100 : null, ich, zugang: !!zugang, mein: meinPegel ? Math.round(pegelVon(meinPegel) * 1000) / 1000 : null, orte: [...leute].map((id) => [id, ortVon(id)]), pause: [...pause], leute: [...leute], peers: [...peers].map(([id, p]) => ({ id, zustand: p.pc.connectionState, laut: p.gain ? Math.round(p.gain.gain.value * 100) / 100 : null, pan: p.pan ? Math.round(p.pan.pan.value * 100) / 100 : null, pegel: p.pegel ? Math.round(pegelVon(p.pegel) * 1000) / 1000 : null })) }),
  };
}
