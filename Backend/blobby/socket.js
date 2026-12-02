// backend/blobby/socket.js
// Blobby Volley online: Blobs, ein Pfeiler in der Mitte, ein Ball. Spieler treten per
// Link-Code bei (gleicher Ablauf wie Connect4), die Physik läuft server-autoritativ mit
// 75 Hz und wird als Schnappschuss verteilt.
//
// Die Konstanten und die Reihenfolge der Rechenschritte sind aus Blobby Volley 2
// übernommen (GameConstants.h / PhysicWorld::step) — deshalb fühlt sich das Spiel wie das
// Original an: fester Sprungimpuls mit "Halten = höher", und ein Ballabpraller in Richtung
// Blob-Mitte → weg. Die Richtung steuert man über die Stelle, an der man den Ball trifft.
//
// EINE bewusste Abweichung: Im Original ist die Abprallgeschwindigkeit immer gleich. Hier
// kommt die eigene Anfahrgeschwindigkeit anteilig dazu (BLOB_MOMENTUM_TRANSFER), damit ein
// Sprungschlag schärfer ist als ein Ball, den man nur auf sich fallen lässt. Wer passiv
// stehen bleibt, bekommt weiterhin exakt den Originalwert.
//
// Erweiterungen gegenüber dem Original (alle über die Raumeinstellungen steuerbar):
//   · 2v2 auf breiterem Feld
//   · Blobs dürfen über den Pfeiler auf die andere Seite und stoßen sich gegenseitig an
//   · Berührungslimit abschaltbar
//   · Powerups, die über dem Pfeiler schweben
//   · Partyregeln, frei kombinierbar: Doppelball, Wind, Riesenball, Mini-Netz
//   · „König des Strandes“: kurze Partien, der Sieger bleibt, die Warteschlange rückt nach

// ── Weltmaße (Originalkoordinaten, y zeigt nach unten) ──────────────────────
const WORLD_H = 600;
const GROUND_Y = 500;              // Sandoberkante — hier endet der Ballwechsel
const FIELD_W = { "1v1": 800, "2v2": 1200 };

// ── Blob ────────────────────────────────────────────────────────────────────
const BLOBBY_HEIGHT = 89;
const BLOBBY_HALF_H = BLOBBY_HEIGHT / 2;
const BLOBBY_UPPER_SPHERE = 19;    // Abstand Mittelpunkt → obere Kugel
const BLOBBY_UPPER_RADIUS = 25;
const BLOBBY_LOWER_SPHERE = 13;    // Abstand Mittelpunkt → untere Kugel
const BLOBBY_LOWER_RADIUS = 33;

// ── Ball ────────────────────────────────────────────────────────────────────
const BALL_RADIUS = 31.5;
// Aufschlaghöhe (Ballmittelpunkt), höher als im Original. Der Ball fällt dadurch 560 statt
// 453 ms, bevor er den Sand erreicht — genug Zeit, den Sprung in Ruhe zu setzen.
// Gemessen über 156 Kombinationen aus Druckzeitpunkt und Haltedauer geht der Aufschlag von
// hier in ALLEN Varianten über das Netz, und zwar auf einem breiten Plateau (Höhe 180-240
// mal Versatz 10-40 durchgehend). Der Wert liegt also nicht auf einer Messerschneide.
const STANDARD_BALL_HEIGHT = 220;

// ── Pfeiler / Netz ──────────────────────────────────────────────────────────
// Etwas breiter als im Original (dort 7): erst dadurch ist die Kante ein Absatz, auf
// dem ein Blob wirklich stehen bleibt, statt sofort herunterzurutschen.
const NET_RADIUS = 14;
const NET_BASE_TOP = 284;          // y der Pfeilerkante ohne Powerup
const NET_DAMPING = 0.85;          // Kante schluckt etwas Tempo

// ── Bewegung ────────────────────────────────────────────────────────────────
const BLOBBY_SPEED = 4.5;
const BLOBBY_JUMP_ACCELERATION = 15.1;
const BLOBBY_JUMP_BUFFER = 0.44;   // solange Sprung gehalten wird und es aufwärts geht
const GRAVITATION = 0.88;
const BALL_GRAVITATION = 0.287;
// ── Wie schnell der Ball vom Blob wegfliegt ─────────────────────────────────
// Die RICHTUNG ist wie im Original die Hüllennormale (Blob-Mitte → weg); gezielt wird über
// die Trefferstelle. Nur das TEMPO ist hier anders gelöst als im Original, wo es fest war:
//
//   Tempo = BALL_HIT_BASE
//         + BLOB_MOMENTUM_TRANSFER * (wie schnell der Blob in den Ball fährt)
//         + BALL_INCOMING_TRANSFER * (wie schnell der Ball ankommt)
//
// Die drei Werte sind bewusst so gewählt:
//   · Wer nur dasteht und den Ball auf sich fallen lässt, bekommt kaum Tempo — der Ball
//     plumpst hoch und muss gespielt werden, statt von allein zurückzufliegen.
//   · Wer dem Ball entgegenspringt, bekommt den mit Abstand größten Anteil. Der Sprung ist
//     damit der eigentliche Schlag.
//   · Das Tempo des ankommenden Balls zählt nur SCHWACH mit. Physikalisch käme es voll dazu,
//     aber dann wäre ein hoch fallender Ball von allein ein Schmetterball, ohne dass jemand
//     etwas dafür getan hätte — und ein Teil davon geht ohnehin ins Umkehren der Flugrichtung.
const BALL_HIT_BASE = 5;
const BLOB_MOMENTUM_TRANSFER = 0.9;
const BALL_INCOMING_TRANSFER = 0.25;
const BALL_MIN_HIT_VELOCITY = 4;    // sonst bleibt der Ball im Blob liegen
const BALL_MAX_HIT_VELOCITY = 23;

// ── Powerups ────────────────────────────────────────────────────────────────
// Reihenfolge ist Protokoll: im Schnappschuss geht nur der Index raus.
const POWERUP_TYPES = ["speed", "grow", "shrink", "netHigh", "netLow"];
const POWERUP_RADIUS = 21;         // gezeichnete Größe
// Fangradius, absichtlich größer als die gezeichnete Kugel. Das Powerup schwebt über dem
// Pfeiler, und genau dort kann man nicht stehen — der Blob kommt seitlich nie näher als
// 14 px heran. Mit dem Sichtradius traf man es nur, wenn man auf ±7 px genau am Pfeiler
// klebte; gemessen gelang „danebenstellen und hochspringen" in 2 von 5 Startpositionen.
const POWERUP_GRAB_RADIUS = 38;
// Feste Schwebehöhe statt eines Abstands zur Pfeilerkante. Zwei Gründe: Mit angehobener
// Kante (netHigh) landete das Powerup bei y=92 und war dort für niemanden mehr erreichbar —
// früher fing es der Ball ab, und der sammelt nicht mehr ein. Außerdem sprang es mitten im
// Schweben um 68 px, sobald jemand die Kante verstellte.
const POWERUP_Y = 175;
const POWERUP_SPEED_FACTOR = 1.65;
const POWERUP_GROW_SCALE = 1.4;
const POWERUP_SHRINK_SCALE = 0.65;
const POWERUP_NET_SHIFT = 68;      // um so viel wandert die Kante hoch bzw. runter

// ── Regeln & Takt ───────────────────────────────────────────────────────────
const TICK_HZ = 75;                // Originaltakt von Blobby Volley
const TICK_MS = 1000 / TICK_HZ;
// Jeder Frame geht raus (75 Hz).
//
// Hier stand lange 2, mit der Begründung, der Client-Puffer richte sich nach dem Jitter und
// nicht nach dem Paketabstand. Das war nachweislich falsch: Der Puffer läuft leer, sobald
// der ABSTAND zweier Ankünfte ihn übersteigt — er muss also den größten Paketabstand
// abdecken, nicht nur dessen Schwankung. Bei 37,5 Hz sind das 26,7 ms Grundabstand (lokal
// auf Windows sogar 31 ms wegen der Timerauflösung), und damit war unter 45-58 ms Puffer
// nichts zu holen. Seit die Vorhersage weg ist, ist dieser Puffer direkt Eingabe-
// verzögerung: gemessen 126-145 ms bei 70 ms Ping.
//
// Der alte Einwand gegen 75 Hz war TCP-Head-of-Line-Blocking. Der wurde auf dem alten Host
// erhoben, der die VM bis 245 ms einfror — unter diesen Bedingungen sah jede Messung
// schlecht aus. Ein Schnappschuss ist rund 200 Byte, 75/s sind also ~15 KB/s je Spieler.
const SNAPSHOT_EVERY = 1;
const SCORE_TO_WIN = 15;
const WIN_BY = 2;
const SERVE_FRAMES = Math.round(1.2 * TICK_HZ);   // Ball hängt vor dem Aufschlag
const POINT_FRAMES = Math.round(1.1 * TICK_HZ);   // Pause nach einem Punkt
const EFFECT_FRAMES = Math.round(10 * TICK_HZ);   // Wirkdauer eines Powerups
const POWERUP_SPAWN_FRAMES = Math.round(10 * TICK_HZ);
const POWERUP_LIFETIME = Math.round(18 * TICK_HZ);

// ── Partyregeln (Ausbauplan „blobby-party“) ─────────────────────────────────
// Frei kombinierbar, nur auf dem klassischen Feld — Ego 3D rechnet seine Physik im Browser
// des Hosts und kennt diese Regeln nicht. Ohne Rangliste: Blobby bleibt ein Spiel unter Freunden.
const PARTY_RULES = ["doppelball", "wind", "riesenball", "mininetz"];
const GIANT_BALL_SCALE = 1.6;      // Riesenball: Radius ×1,6 …
const GIANT_BALL_GRAVITY = 0.72;   // … und er schwebt (Schwerkraft ×0,72), sonst wäre er kaum zu spielen
const MINI_NET_DROP = 110;         // Mini-Netz: Kante so viel tiefer (Pfeiler 106 statt 216 px hoch)
// Wind: seitlicher Schub auf den Ball in px/Frame², je Aufschlag neu ausgewürfelt (Richtung und
// Stärke). 0,06 ist rund ein Fünftel der Ballschwerkraft — deutlich spürbar, aber spielbar.
const WIND_MIN = 0.03;
const WIND_MAX = 0.08;
const WIND_MAX_VX = 16;            // sonst schaukelt der Wind einen langen Flug unbegrenzt auf
// König des Strandes: kurze Partien bis 7 (ohne zwei Punkte Abstand), danach eine Pause zum
// Lesen des Ergebnisses, dann rücken die Nächsten aus der Warteschlange gegen den Sieger nach.
const KING_SCORE = 7;
const KING_WIN_BY = 1;
const KING_PAUSE_MS = 4000;

// Accessoire des Blobs (Laden: Sonnenbrille, Strohhut …) als kleine Zahl. Was sie bedeutet, weiß nur der Browser
// (Frontend/src/pages/Blobby/zier.js); hier wird sie nur geprüft, je Verbindung gemerkt und weitergereicht.
const cleanZier = (z) => (Number.isInteger(z) && z >= 0 && z <= 15 ? z : 0);
const zierVon = (game, socketId) => game.zier?.get(socketId) || 0;
// Weitere Laden-Designs (Frontend/src/pages/Blobby/designs.js): Stoff des Blobs, Ball und Platz — ebenfalls nur
// kleine Zahlen, die der Server prüft, je Verbindung merkt und mit den Spielern weiterreicht.
const LOOK_ARTEN = ['stoff', 'ball', 'platz'];
const cleanDesign = (n) => (Number.isInteger(n) && n >= 0 && n <= 31 ? n : 0);
const cleanLook = (l) => Object.fromEntries(LOOK_ARTEN.map((art) => [art, cleanDesign(l?.[art])]));
const lookVon = (game, socketId) => game.look?.get(socketId) || cleanLook(null);
// Blobby 3D zeigt die Blobs aus Worldflip (Frontend/src/pages/Worldflip/skins.js): Farbe, Hut, Gesicht, Muster,
// Outfit, Accessoire als kleine Zahlen. Auch hier weiß nur der Browser, was sie bedeuten.
const SKIN_TEILE = ['c', 'h', 'f', 'm', 'o', 'a'];
const cleanSkin = (k) => (k && typeof k === 'object'
  ? Object.fromEntries(SKIN_TEILE.map((t) => [t, Number.isInteger(k[t]) && k[t] >= 0 && k[t] < 64 ? k[t] : 0]))
  : null);
const skinVon = (game, socketId) => game.skin?.get(socketId) || null;

const hasRule = (settings, rule) => (settings.party || []).includes(rule);
const scoreToWin = (settings) => (settings.koenig ? KING_SCORE : SCORE_TO_WIN);
const winBy = (settings) => (settings.koenig ? KING_WIN_BY : WIN_BY);

// ── Raumverwaltung ──────────────────────────────────────────────────────────
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // ohne I/O/0/1
const RECONNECT_GRACE_MS = 2 * 60 * 1000;
const STALE_SWEEP_MS = 5 * 60 * 1000;
const STALE_AFTER_MS = 30 * 60 * 1000;

const games = new Map();       // code -> game
const socketIndex = new Map(); // socket.id -> { code, role, slot }
// Zählt jede (Wieder-)Verbindung eines Sitzplatzes hoch. Der Host einer Beach-Partie sieht
// daran, dass ein Mitspieler neu verbunden ist und die direkte Leitung neu aufbauen muss.
let connCounter = 0;
// Begonnene Partien seit Prozessstart (auch Revanchen). Der Hauptprozess liest den Stand über /healthz
// (blobby/statistikBruecke.js) und zählt den Zuwachs für den Admin-Reiter „Spiele“.
let partienGesamt = 0;

function generateCode() {
  let code;
  do {
    code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
  } while (games.has(code));
  return code;
}

// Ungerade Plätze spielen links, gerade rechts — wer als Zweiter kommt, landet also
// automatisch im anderen Team.
const teamOf = (slot) => (slot % 2 === 1 ? 1 : 2);
const otherTeam = (team) => (team === 1 ? 2 : 1);

// field: "classic" = Original von der Seite, Physik hier auf dem Server.
//        "beach"   = 3D-Feld (Frontend/src/pages/Blobby/beach/). Die Physik rechnet der
//                    Browser des Hosts; dieser Prozess verwaltet nur Raum, Plätze und
//                    Punktestand und vermittelt die direkte Verbindung (bb:*-Ereignisse).
function defaultSettings() {
  return { mode: "1v1", crossNet: true, maxTouches: 0, powerups: false, field: "classic", party: [], koenig: false };
}

function sanitizeSettings(raw = {}, prev = defaultSettings()) {
  const mode = raw.mode === "2v2" || raw.mode === "1v1" ? raw.mode : prev.mode;
  const field = raw.field === "beach" || raw.field === "classic" ? raw.field : (prev.field || "classic");
  // Partyregeln und König nur auf dem klassischen Feld (Ego 3D rechnet beim Host)
  const party = field === "beach" ? [] : PARTY_RULES.filter((r) => (Array.isArray(raw.party) ? raw.party : prev.party || []).includes(r));
  const koenig = field === "beach" ? false : typeof raw.koenig === "boolean" ? raw.koenig : !!prev.koenig;
  return {
    mode,
    crossNet: typeof raw.crossNet === "boolean" ? raw.crossNet : prev.crossNet,
    // Mit zwei Bällen lässt sich nicht sinnvoll mitzählen, wer wie oft dran war
    maxTouches: party.includes("doppelball") ? 0 : Number(raw.maxTouches) === 3 ? 3 : 0,   // 0 = unbegrenzt
    // Blobby 3D spielt ohne Powerups (18.11.2026)
    powerups: field === "beach" ? false : typeof raw.powerups === "boolean" ? raw.powerups : prev.powerups,
    field,
    party,
    koenig,
  };
}
const isBeach = (game) => game.settings.field === "beach";

const slotsFor = (settings) => (settings.mode === "2v2" ? [1, 2, 3, 4] : [1, 2]);

// Startplätze: im 1v1 je ein Viertel neben dem Pfeiler, im 2v2 einer vorn, einer hinten
function slotStartX(slot, settings) {
  const netX = FIELD_W[settings.mode] / 2;
  const frac = settings.mode === "2v2" ? (slot <= 2 ? 0.36 : 0.8) : 0.5;
  const dist = netX * frac;
  return teamOf(slot) === 1 ? netX - dist : netX + dist;
}

// Der Aufschlagball hängt nicht genau über dem Blob, sondern ein Stück Richtung Netz.
// Genau über dem Kopf zeigt die Abprallnormale senkrecht nach oben — der Ball fliegt dann
// nur hoch und fällt zurück. Mit diesem Versatz trifft ihn ein simpler Sprung seitlich am
// Kopf und schickt ihn direkt auf die andere Seite.
// Gemessen als "geht über das Netz, nur W gedrückt": 25 px schaffen das in allen 156
// geprüften Timing-Varianten.
//
// Achtung beim Nachmessen: Ob der Aufschlag ein DIREKTER PUNKT wird, ist ein völlig anderes
// (und viel unruhigeres) Maß — der Ball prallt bei starken Aufschlägen von der Rückwand
// zurück, und wo er dann landet, hängt chaotisch am Anstoßwinkel. Danach zu optimieren
// führt zu Zufallszahlen. Ein Aufschlag muss übers Netz; ob der Gegner ihn annimmt, ist
// nicht seine Sache.
const SERVE_BALL_OFFSET = 25;

function serveBallX(serveTeam, settings) {
  const from = slotStartX(serveTeam === 1 ? 1 : 2, settings);
  return from + (serveTeam === 1 ? SERVE_BALL_OFFSET : -SERVE_BALL_OFFSET);
}

// ── Effekte & abgeleitete Werte ─────────────────────────────────────────────

const hasEffect = (w, type, pred) =>
  w.effects.some((e) => POWERUP_TYPES[e.t] === type && pred(e));

function netTopY(w) {
  let top = w.netBase ?? NET_BASE_TOP;
  if (hasEffect(w, "netHigh", () => true)) top -= POWERUP_NET_SHIFT;
  if (hasEffect(w, "netLow", () => true)) top += POWERUP_NET_SHIFT;
  return top;
}

function blobScale(w, slot) {
  const team = teamOf(slot);
  let s = 1;
  if (hasEffect(w, "grow", (e) => e.team === team)) s *= POWERUP_GROW_SCALE;
  if (hasEffect(w, "shrink", (e) => e.team !== team)) s *= POWERUP_SHRINK_SCALE;
  return s;
}

const blobSpeedFactor = (w, slot) =>
  hasEffect(w, "speed", (e) => e.team === teamOf(slot)) ? POWERUP_SPEED_FACTOR : 1;

function applyEffect(w, typeIndex, team) {
  const existing = w.effects.find((e) => e.t === typeIndex && e.team === team);
  if (existing) { existing.left = EFFECT_FRAMES; return; }
  // Netzhöhe kennt nur eine Richtung gleichzeitig
  const type = POWERUP_TYPES[typeIndex];
  if (type === "netHigh" || type === "netLow") {
    w.effects = w.effects.filter((e) => {
      const t = POWERUP_TYPES[e.t];
      return t !== "netHigh" && t !== "netLow";
    });
  }
  w.effects.push({ t: typeIndex, team, left: EFFECT_FRAMES });
}

const groundPlaneFor = (scale) => GROUND_Y - BLOBBY_HALF_H * scale;

// Während Aufschlag und Punktpause zählt keine Taste — die Schwerkraft läuft weiter, ein
// Blob in der Luft landet also noch, danach steht alles still bis zum Anpfiff.
const FROZEN_INPUT = { left: false, right: false, jump: false };

// Jede Eingabe trägt eine laufende Nummer und den Frame, ab dem der Server sie rechnet.
// Beides geht im Schnappschuss zurück an den Client: nur damit kann er seine eigene
// Vorhersage an der richtigen Stelle mit dem Serverstand vergleichen.
const blankInput = (frame) => ({ left: false, right: false, jump: false, seq: 0, since: frame });

// ── Welt ────────────────────────────────────────────────────────────────────

function newWorld(settings, serveTeam = 1) {
  const width = FIELD_W[settings.mode];
  const w = {
    width,
    netX: width / 2,
    frame: 0,
    lastSnapFrame: 0,
    phase: "serve",          // serve | rally | point
    phaseFrames: SERVE_FRAMES,
    serveTeam,
    ball: { x: 0, y: STANDARD_BALL_HEIGHT, vx: 0, vy: 0 },
    ballPrev: { x: 0, y: STANDARD_BALL_HEIGHT },
    blobs: {},
    inputs: {},
    touching: {},            // Ball lag im letzten Frame an diesem Blob an
    lastTouchFrame: {},      // Frame der letzten gezählten Berührung je Platz
    touches: 0,              // Berührungen des Teams, das zuletzt drangewesen ist
    lastHit: 0,              // Platz der letzten Berührung
    lastTeam: 0,
    score: { 1: 0, 2: 0 },
    lastScorer: 0,
    pointReason: "",         // ground | touches
    effects: [],
    powerup: null,           // { t, x, y, life }
    held: {},                // Platz -> eingesammelter, noch nicht gezündeter Typ
    nextPowerupIn: POWERUP_SPAWN_FRAMES,
    // Partyregeln: Ballgröße und -schwerkraft, Pfeilerkante, Wind, zweiter Ball
    ballR: hasRule(settings, "riesenball") ? BALL_RADIUS * GIANT_BALL_SCALE : BALL_RADIUS,
    ballG: hasRule(settings, "riesenball") ? BALL_GRAVITATION * GIANT_BALL_GRAVITY : BALL_GRAVITATION,
    netBase: NET_BASE_TOP + (hasRule(settings, "mininetz") ? MINI_NET_DROP : 0),
    wind: 0,
    ball2: null,             // Doppelball: zweiter Ball mit eigener Flugstrecke und Anlage
    ball2Prev: { x: 0, y: STANDARD_BALL_HEIGHT },
    touching2: {},
  };
  for (const slot of [1, 2, 3, 4]) {
    w.blobs[slot] = { x: slotStartX(slot, settings), y: groundPlaneFor(1), vy: 0, grounded: true, jumpWasDown: false };
    w.inputs[slot] = blankInput(0);
    w.touching[slot] = false;
  }
  w.ball.x = serveBallX(serveTeam, settings);
  servePartyBalls(w, settings, serveTeam);
  return w;
}

// Doppelball: der zweite Ball hängt über dem Aufschlagplatz der ANDEREN Seite — beide Teams
// schlagen gleichzeitig auf. Wind: je Aufschlag neu (Richtung und Stärke).
function servePartyBalls(w, settings, serveTeam) {
  if (hasRule(settings, "doppelball")) {
    w.ball2 = { x: serveBallX(otherTeam(serveTeam), settings), y: STANDARD_BALL_HEIGHT, vx: 0, vy: 0 };
    w.ball2Prev = { x: w.ball2.x, y: w.ball2.y };
    w.touching2 = {};
  }
  if (hasRule(settings, "wind")) {
    const strength = WIND_MIN + Math.random() * (WIND_MAX - WIND_MIN);
    w.wind = Math.random() < 0.5 ? -strength : strength;
  }
}

// Blobs zurück auf ihre Startplätze, Ball hängt über dem Aufschläger
function resetForServe(w, settings, serveTeam) {
  w.phase = "serve";
  w.phaseFrames = SERVE_FRAMES;
  w.serveTeam = serveTeam;
  w.ball = { x: serveBallX(serveTeam, settings), y: STANDARD_BALL_HEIGHT, vx: 0, vy: 0 };
  for (const slot of [1, 2, 3, 4]) {
    const scale = blobScale(w, slot);
    w.blobs[slot] = { x: slotStartX(slot, settings), y: groundPlaneFor(scale), vy: 0, grounded: true, jumpWasDown: false };
    w.touching[slot] = false;
  }
  w.touches = 0;
  w.lastHit = 0;
  w.lastTeam = 0;
  w.lastTouchFrame = {};
  servePartyBalls(w, settings, serveTeam);
}

function hasWon(game, team) {
  const w = game.world;
  const s = w.score[team], o = w.score[otherTeam(team)];
  return s >= scoreToWin(game.settings) && s - o >= winBy(game.settings);
}

// ── Physik ──────────────────────────────────────────────────────────────────

// Ein Blob-Frame. Reihenfolge wie im Original: Sprung, Sprungpuffer, Horizontaltempo,
// Schwerkraft, Integration, Boden. Der Blob kollidiert NICHT mit dem Ball — nur der
// Ball prallt ab.
function stepBlob(b, inp, scale, speedFactor) {
  const plane = groundPlaneFor(scale);
  const onSand = b.y >= plane - 0.001;
  const onGround = b.grounded || onSand;
  // Im Sand federt man wie im Original weiter, solange die Taste gehalten wird. Auf einem
  // Absatz — Pfeilerkante oder fremder Kopf — braucht es dagegen einen neuen Tastendruck:
  // sonst landet man dort und wird sofort ein zweites Mal katapultiert, diesmal aus 216 px
  // Höhe, und fliegt weit über das Feld hinaus.
  const freshPress = inp.jump && !b.jumpWasDown;
  const mayJump = inp.jump && onGround && (onSand || freshPress);
  b.jumpWasDown = inp.jump;
  b.grounded = false;
  if (mayJump) b.vy = -BLOBBY_JUMP_ACCELERATION;
  if (inp.jump && b.vy < 0) b.vy -= BLOBBY_JUMP_BUFFER;
  const vx = ((inp.right ? 1 : 0) - (inp.left ? 1 : 0)) * BLOBBY_SPEED * speedFactor;
  b.vx = vx;              // gemerkt für den Ballabpraller (siehe ballBlobCollision)
  b.vy += GRAVITATION;
  b.x += vx;
  b.y += b.vy;
  if (b.y > plane) { b.y = plane; b.vy = 0; b.grounded = true; }
}

// Seitenwände des Spielfelds
function clampToField(b, scale, width) {
  const r = BLOBBY_LOWER_RADIUS * scale;
  if (b.x < r) b.x = r;
  if (b.x > width - r) b.x = width - r;
}

// Getrennte Hälften: das Netz ist für den Blob undurchlässig
function clampToHalf(b, slot, scale, w) {
  const r = BLOBBY_LOWER_RADIUS * scale;
  if (teamOf(slot) === 1) {
    const maxX = w.netX - NET_RADIUS - r;
    if (b.x > maxX) b.x = maxX;
  } else {
    const minX = w.netX + NET_RADIUS + r;
    if (b.x < minX) b.x = minX;
  }
}

// Offene Hälften: der Pfeiler ist ein solider Klotz, auf dem man landen kann. Aufgelöst
// wird entlang der Achse mit der kleineren Überlappung — steht der Blob oben drauf, ist
// das die senkrechte, und er bleibt stehen.
function blobNetCollision(b, scale, w) {
  const halfW = BLOBBY_LOWER_RADIUS * scale;
  const halfH = BLOBBY_HALF_H * scale;
  const netTop = netTopY(w);
  const left = w.netX - NET_RADIUS;
  const right = w.netX + NET_RADIUS;

  if (b.x + halfW <= left || b.x - halfW >= right) return;
  if (b.y + halfH <= netTop) return;

  const pushLeft = (b.x + halfW) - left;
  const pushRight = right - (b.x - halfW);
  const pushUp = (b.y + halfH) - netTop;
  const pushX = pushLeft < pushRight ? -pushLeft : pushRight;

  if (pushUp <= Math.abs(pushX)) {
    b.y -= pushUp;
    // Nur wer fällt, landet. Ein aufsteigender Blob, der die Kante streift, darf NICHT
    // als stehend gelten — sonst greift die gehaltene Sprungtaste sofort wieder und man
    // bekommt mitten im Sprung einen zweiten vollen Impuls.
    if (b.vy >= 0) { b.vy = 0; b.grounded = true; }
  } else {
    b.x += pushX;
  }
}

// Blob gegen Blob: als Kasten gerechnet, damit man sauber auf dem Kopf des anderen
// stehen kann statt abzurutschen.
function blobBlobCollision(a, sa, b, sb) {
  const halfW = BLOBBY_LOWER_RADIUS * sa + BLOBBY_LOWER_RADIUS * sb;
  const halfH = BLOBBY_HALF_H * sa + BLOBBY_HALF_H * sb;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const ox = halfW - Math.abs(dx);
  const oy = halfH - Math.abs(dy);
  if (ox <= 0 || oy <= 0) return;

  if (oy < ox) {
    const upper = dy < 0 ? b : a;
    upper.y -= oy;
    if (upper.vy >= 0) { upper.vy = 0; upper.grounded = true; }
  } else {
    const push = ox / 2;
    if (dx < 0) { b.x -= push; a.x += push; }
    else { b.x += push; a.x -= push; }
  }
}

// Ein Ball, der zwischen Blob und Seitenwand oder Pfeiler klemmt, prallt mehrmals kurz
// hintereinander am selben Blob ab. Geometrisch sind das echte, getrennte Berührungen —
// gespielt hat der Spieler aber nur EINMAL. Innerhalb dieses Fensters zählt derselbe Blob
// deshalb nur eine Berührung. Der Abpraller selbst bleibt unangetastet: der Ball steckt
// nie im Blob fest, er wird nur nicht doppelt aufs Konto geschrieben.
// Ohne das beendete in der Messung jeder neunte Laufschlag in Wandnähe die Rally sofort.
const TOUCH_RECOUNT_FRAMES = 10;   // ~133 ms

// Zählt eine Berührung und beendet den Ballwechsel beim Überschreiten des Limits
function registerTouch(game, slot) {
  const w = game.world;
  const team = teamOf(slot);
  const last = w.lastTouchFrame[slot];
  const rebound = last !== undefined && w.frame - last < TOUCH_RECOUNT_FRAMES;
  w.lastTouchFrame[slot] = w.frame;
  w.lastHit = slot;
  // Hat zwischendurch die andere Seite gespielt, ist es eine echte neue Berührung —
  // dann greift das Fenster nicht.
  if (rebound && w.lastTeam === team) return;
  if (w.lastTeam !== team) { w.lastTeam = team; w.touches = 0; }
  w.touches += 1;
  const limit = game.settings.maxTouches;
  if (limit > 0 && w.touches > limit) endRally(game, otherTeam(team), "touches");
}

function endRally(game, scorer, reason) {
  const w = game.world;
  if (w.phase !== "rally") return;
  w.score[scorer] += 1;
  w.lastScorer = scorer;
  w.pointReason = reason;
  w.phase = "point";
  w.phaseFrames = POINT_FRAMES;
  if (hasWon(game, scorer)) game.pendingFinish = scorer;
}

// ── Der Blob als EIN Körper ─────────────────────────────────────────────────
// Kollidiert wird nicht gegen zwei Kreise, sondern gegen ihre konvexe Hülle — einen
// abgerundeten Kegel aus zwei Kappen und zwei Tangenten.
//
// Warum: Die beiden Kreise überschneiden sich, und an ihren Schnittpunkten (±23 px auf
// Taillenhöhe) hat die Vereinigung eine EINSPRINGENDE Kante. Löst man dort gegen den Kopf
// auf, landet der Ball zwangsläufig in der unteren Kugel — und umgekehrt. Er rutscht dann
// sichtbar durch den Kopf, egal wie sauber die einzelne Kugel gerechnet ist. Eine konvexe
// Form hat diese Kante nicht: jeder Punkt außerhalb hat genau eine nächste Stelle.
function blobShape(b, scale) {
  return {
    ax: b.x, ay: b.y - BLOBBY_UPPER_SPHERE * scale, ar: BLOBBY_UPPER_RADIUS * scale,
    bx: b.x, by: b.y + BLOBBY_LOWER_SPHERE * scale, br: BLOBBY_LOWER_RADIUS * scale,
  };
}

// Vorzeichenbehafteter Abstand eines Punktes zur um `pad` aufgeblasenen Hülle, dazu die
// nach außen zeigende Normale. Außerhalb ist der Wert der exakte Euklidische Abstand —
// darauf beruht die Kegelverfolgung unten.
function blobDistance(px, py, s, pad) {
  const R1 = s.ar + pad;
  const R2 = s.br + pad;
  let ux = s.bx - s.ax;
  let uy = s.by - s.ay;
  const L = Math.hypot(ux, uy) || 1e-6;
  ux /= L; uy /= L;
  const sinA = (R2 - R1) / L;
  const cosA = Math.sqrt(Math.max(0, 1 - sinA * sinA));

  const rx = px - s.ax;
  const ry = py - s.ay;
  const along = rx * ux + ry * uy;
  const side = rx * -uy + ry * ux;
  const reach = Math.abs(side) * sinA + along * cosA;

  if (reach <= 0) {                       // obere Kappe
    const d = Math.hypot(rx, ry) || 1e-6;
    return { d: d - R1, nx: rx / d, ny: ry / d };
  }
  if (reach >= L * cosA) {                // untere Kappe
    const qx = px - s.bx, qy = py - s.by;
    const d = Math.hypot(qx, qy) || 1e-6;
    return { d: d - R2, nx: qx / d, ny: qy / d };
  }
  const sg = side < 0 ? -1 : 1;           // Flanke
  const ex = -uy * sg, ey = ux * sg;
  return {
    d: Math.abs(side) * cosA - along * sinA - R1,
    nx: ex * cosA - ux * sinA,
    ny: ey * cosA - uy * sinA,
  };
}

// Erste Berührung der Ballstrecke mit der Hülle. Kegelverfolgung: Der Abstand ist exakt,
// also darf man immer genau so weit vorrücken, ohne die Oberfläche zu überspringen. Das
// erwischt auch den schnellsten Ball, der sonst in einem Frame durch den Blob hindurchspringt.
function sweepBlob(px, py, vx, vy, s, pad) {
  let probe = blobDistance(px, py, s, pad);
  if (probe.d <= 0) return { t: 0, d: probe.d, nx: probe.nx, ny: probe.ny };
  const len = Math.hypot(vx, vy);
  if (len < 1e-9) return null;
  let t = 0;
  for (let i = 0; i < 32; i++) {
    t += probe.d / len;
    if (t > 1) return null;
    probe = blobDistance(px + vx * t, py + vy * t, s, pad);
    if (probe.d <= 0.02) return { t, d: probe.d, nx: probe.nx, ny: probe.ny };
  }
  return null;   // streift die Hülle bestenfalls — nächster Frame fängt es auf
}

// Ball gegen einen Blob. Der Stoß gilt nur beim EINTRITT, sonst würde der Ball am Blob
// kleben und jeden Frame neu beschleunigt. Liegt er trotzdem in der Hülle, wird er in
// jedem Fall herausgeschoben — sichtbar drinstecken darf er nie.
// bs: der Ball mit seiner Flugstrecke und seiner Anlage je Platz (Doppelball hat zwei davon)
function ballBlobCollision(game, slot, bs) {
  const w = game.world;
  const ball = bs.ball;
  const touching = bs.touching;
  const shape = blobShape(w.blobs[slot], blobScale(w, slot));
  const p0 = bs.prev;

  const hit = sweepBlob(p0.x, p0.y, ball.x - p0.x, ball.y - p0.y, shape, w.ballR);
  const here = blobDistance(ball.x, ball.y, shape, w.ballR);
  // Entscheidend ist, ob der Ball schon zu Frame-BEGINN anlag — nicht, wo er am Ende liegt.
  // Ein steigender Blob (15 px/Frame) ist schneller als der weggestoßene Ball (13,1 px/Frame)
  // und holt ihn im nächsten Frame wieder ein; am Frame-Ende ist der Ball dann längst wieder
  // draußen. Nur an `here` geprüft sah das jedes Mal wie ein neuer Treffer aus: ein einziger
  // Sprungschlag zählte als vier Berührungen, in der Ecke als acht, beim Nachlaufen als
  // siebzehn. Mit `maxTouches: 3` verlor damit der erste Schlag eines Ballwechsels den Punkt.
  const start = blobDistance(p0.x, p0.y, shape, w.ballR);
  const blocked = touching[slot] && (start.d <= 0.01 || here.d <= 0.01);

  if (hit && !blocked) {
    // Berührpunkt auf dem Flugweg, nicht die (schon durchflogene) Endposition
    const cx = p0.x + (ball.x - p0.x) * hit.t - hit.d * hit.nx;
    const cy = p0.y + (ball.y - p0.y) * hit.t - hit.d * hit.ny;
    ball.x = cx;
    ball.y = cy;
    // Der Restweg beginnt an der Oberfläche — sonst prüft der nächste Blob im 2v2 noch
    // gegen die alte, längst verlassene Strecke.
    p0.x = cx;
    p0.y = cy;
    // Beide Anteile entlang der Stoßrichtung messen. Positiv heißt jeweils "bewegt sich
    // auf den anderen zu"; ein wegziehender Blob ergibt 0 und bremst damit nicht — sonst
    // könnte man den Ball durch Rückwärtslaufen künstlich abtöten.
    const blob = w.blobs[slot];
    const blobClosing = Math.max(0, (blob.vx || 0) * hit.nx + (blob.vy || 0) * hit.ny);
    const ballClosing = Math.max(0, -(ball.vx * hit.nx + ball.vy * hit.ny));
    const speed = Math.max(BALL_MIN_HIT_VELOCITY, Math.min(BALL_MAX_HIT_VELOCITY,
      BALL_HIT_BASE + blobClosing * BLOB_MOMENTUM_TRANSFER + ballClosing * BALL_INCOMING_TRANSFER));
    ball.vx = hit.nx * speed;
    ball.vy = hit.ny * speed;
    ball.x += ball.vx;
    ball.y += ball.vy;
    registerTouch(game, slot);
    // Der Kontakt bleibt gesetzt. Ob der Ball wirklich entkommen ist, entscheidet der
    // NÄCHSTE Frame anhand des Abstands — nicht die Annahme, ein Stoß reiche dafür immer.
    touching[slot] = true;
    return;
  }

  if (here.d < 0) {                       // getragen statt gestoßen
    ball.x -= here.d * here.nx;
    ball.y -= here.d * here.ny;
    touching[slot] = true;
    return;
  }
  // Anliegen heißt anliegen, nicht "hat mal gestreift": sonst bliebe die Sperre gesetzt,
  // während der Ball längst frei ist, und der nächste Treffer würde verschluckt. Geprüft
  // werden beide Enden der Flugstrecke — sonst reißt der Kontakt genau in dem Frame ab, in
  // dem der Blob den Ball vor sich herschiebt, und der Stoß zählt sofort wieder neu.
  touching[slot] = start.d <= 0.01 || here.d <= 0.01;
}

function ballNetCollision(w, ball) {
  const R = w.ballR;
  const netTop = netTopY(w);
  const dx = ball.x - w.netX;
  const dy = ball.y - netTop;
  const d = Math.hypot(dx, dy);

  // Pfeilerkante (Kugel obendrauf) — hier entscheiden sich die Glücksbälle
  if (d < R + NET_RADIUS) {
    const nx = d < 1e-6 ? 0 : dx / d;
    const ny = d < 1e-6 ? -1 : dy / d;
    const dot = ball.vx * nx + ball.vy * ny;
    if (dot < 0) {
      ball.vx = (ball.vx - 2 * dot * nx) * NET_DAMPING;
      ball.vy = (ball.vy - 2 * dot * ny) * NET_DAMPING;
    }
    ball.x = w.netX + nx * (R + NET_RADIUS);
    ball.y = netTop + ny * (R + NET_RADIUS);
    return;
  }

  // Pfeilerkörper darunter — senkrechte Wand
  if (ball.y > netTop) {
    if (ball.x < w.netX && ball.x + R > w.netX - NET_RADIUS) {
      ball.x = w.netX - NET_RADIUS - R;
      if (ball.vx > 0) ball.vx = -ball.vx;
    } else if (ball.x >= w.netX && ball.x - R < w.netX + NET_RADIUS) {
      ball.x = w.netX + NET_RADIUS + R;
      if (ball.vx < 0) ball.vx = -ball.vx;
    }
  }
}

// ── Powerups ────────────────────────────────────────────────────────────────

function spawnPowerup(w) {
  const t = Math.floor(Math.random() * POWERUP_TYPES.length);
  w.powerup = { t, x: w.netX, y: POWERUP_Y, life: POWERUP_LIFETIME };
}

// Einsammeln zündet NICHT mehr sofort, sondern legt das Powerup in den Slot des Spielers.
// Gezündet wird per Leertaste (bv:power) — man entscheidet also selbst, wann es wirkt.
function collectPowerup(w, slot) {
  w.held[slot] = w.powerup.t;
  w.powerup = null;
  w.nextPowerupIn = POWERUP_SPAWN_FRAMES;
}

// Slot voll? Dann geht dieser Spieler leer aus und das Powerup schwebt weiter. Bewusst so
// herum: Wer schon eines hat, soll es erst einsetzen, statt es unbemerkt zu überschreiben.
const canHold = (w, slot) => slot > 0 && w.held[slot] === undefined;

// Zünden. In der Punktpause gesperrt — die Wirkdauer liefe dort ungenutzt ab.
function usePowerup(game, slot) {
  const w = game.world;
  const t = w.held[slot];
  if (t === undefined || w.phase === "point") return false;
  delete w.held[slot];
  applyEffect(w, t, teamOf(slot));
  return true;
}

// Eingesammelt wird nur durch einen Blob, der hochspringt — der Ball löst nichts aus.
function stepPowerups(game, slots) {
  const w = game.world;

  for (let i = w.effects.length - 1; i >= 0; i--) {
    w.effects[i].left -= 1;
    if (w.effects[i].left <= 0) w.effects.splice(i, 1);
  }

  if (!game.settings.powerups) {
    w.powerup = null;
    return;
  }

  // Der Timer läuft auch in Aufschlag und Punktpause weiter: Ballwechsel sind oft kürzer
  // als das Intervall, sonst käme nie eines.
  if (!w.powerup) {
    w.nextPowerupIn -= 1;
    if (w.nextPowerupIn <= 0) spawnPowerup(w);
    return;
  }

  const p = w.powerup;
  p.life -= 1;
  if (p.life <= 0) {
    w.powerup = null;
    w.nextPowerupIn = POWERUP_SPAWN_FRAMES;
    return;
  }

  // Eingesammelt wird ausschließlich mit dem eigenen Blob — man muss hochspringen. Der
  // Ball holt es NICHT mehr ab: Das passierte oft nebenbei, ohne dass jemand darauf
  // gezielt hätte, und verteilte die Powerups eher nach Zufall als nach Können.
  for (const slot of slots) {
    if (!canHold(w, slot)) continue;
    const b = w.blobs[slot];
    const scale = blobScale(w, slot);
    const nearestX = Math.max(b.x - BLOBBY_LOWER_RADIUS * scale, Math.min(p.x, b.x + BLOBBY_LOWER_RADIUS * scale));
    const nearestY = Math.max(b.y - BLOBBY_HALF_H * scale, Math.min(p.y, b.y + BLOBBY_HALF_H * scale));
    if (Math.hypot(p.x - nearestX, p.y - nearestY) < POWERUP_GRAB_RADIUS) {
      collectPowerup(w, slot);
      return;
    }
  }
}

// ── Ein Weltschritt ─────────────────────────────────────────────────────────

function stepWorld(game) {
  const w = game.world;
  const settings = game.settings;
  const slots = slotsFor(settings);
  w.frame += 1;

  stepPowerups(game, slots);

  // Vor dem Aufschlag und in der Punktpause sind die Blobs festgenagelt — alle starten
  // vom selben Platz, niemand kann sich einen Vorlauf verschaffen.
  const listening = w.phase === "rally";
  const scales = {};
  for (const slot of slots) {
    scales[slot] = blobScale(w, slot);
    stepBlob(w.blobs[slot], listening ? w.inputs[slot] : FROZEN_INPUT, scales[slot], blobSpeedFactor(w, slot));
    clampToField(w.blobs[slot], scales[slot], w.width);
    if (settings.crossNet) blobNetCollision(w.blobs[slot], scales[slot], w);
    else clampToHalf(w.blobs[slot], slot, scales[slot], w);
  }
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      blobBlobCollision(w.blobs[slots[i]], scales[slots[i]], w.blobs[slots[j]], scales[slots[j]]);
    }
  }
  for (const slot of slots) {
    const b = w.blobs[slot];
    clampToField(b, scales[slot], w.width);
    const plane = groundPlaneFor(scales[slot]);
    if (b.y > plane) { b.y = plane; b.vy = 0; b.grounded = true; }
  }

  if (w.phase !== "rally") {
    w.phaseFrames -= 1;
    if (w.phaseFrames <= 0) {
      if (w.phase === "serve") {
        w.phase = "rally";           // ab jetzt fällt der Ball
      } else {
        resetForServe(w, settings, w.lastScorer || w.serveTeam);
      }
    }
    // Im Aufschlag hängt der Ball, in der Punktpause bleibt er liegen
    return;
  }

  const balls = [{ ball: w.ball, prev: w.ballPrev, touching: w.touching }];
  if (w.ball2) balls.push({ ball: w.ball2, prev: w.ball2Prev, touching: w.touching2 });
  const R = w.ballR;
  for (const bs of balls) {
    const ball = bs.ball;
    bs.prev.x = ball.x;   // Startpunkt der Flugstrecke für die Blob-Kollision
    bs.prev.y = ball.y;
    ball.vy += w.ballG;
    if (w.wind) ball.vx = Math.max(-WIND_MAX_VX, Math.min(WIND_MAX_VX, ball.vx + w.wind));
    ball.x += ball.vx;
    ball.y += ball.vy;

    for (const slot of slots) ballBlobCollision(game, slot, bs);
    if (w.phase !== "rally") return;   // Berührungslimit hat den Ballwechsel beendet
    ballNetCollision(w, ball);

    // Seitenwände
    if (ball.x - R < 0 && ball.vx < 0) {
      ball.vx = -ball.vx;
      ball.x = R;
    } else if (ball.x + R > w.width && ball.vx > 0) {
      ball.vx = -ball.vx;
      ball.x = w.width - R;
    }

    // Boden → Punkt für die andere Seite (Doppelball: der erste Ball im Sand entscheidet)
    if (ball.y + R >= GROUND_Y) {
      ball.y = GROUND_Y - R;
      ball.vx = 0;
      ball.vy = 0;
      endRally(game, ball.x < w.netX ? 2 : 1, "ground");
      return;
    }
  }
}

// ── Zustand für die Clients ─────────────────────────────────────────────────

// Lobby-Zustand: ändert sich selten, geht nur bei echten Ereignissen raus
function sanitize(game) {
  const players = {};
  for (const slot of [1, 2, 3, 4]) {
    const p = game.players[slot];
    // rtt/jit werden vom Client gemeldet (bv:rtt) und nur weiterverteilt — beide Seiten
    // sollen die Verbindungsqualität des jeweils anderen sehen.
    players[slot] = p
      ? { name: p.name, connected: p.connected, rtt: p.rtt ?? null, jit: p.jit ?? null, conn: p.conn ?? 0, zier: p.zier || 0, ...cleanLook(p.look), skin: p.skin || null }
      : null;
  }
  return {
    code: game.code,
    status: game.status,
    settings: { ...game.settings },
    slots: slotsFor(game.settings),
    hostSlot: game.hostSlot,
    players,
    score: { ...game.world.score },
    winner: game.winner,
    rematch: { ...game.rematch },
    spectatorCount: game.spectators.size,
    scoreToWin: scoreToWin(game.settings),
    winBy: winBy(game.settings),
    // König des Strandes: wer gerade König ist (Team, Namen, Siege in Folge), die Warteschlange
    // (Zuschauer in Beitrittsreihenfolge) und wie lange die Pause vor dem Wechsel dauert
    king: game.king ? { team: game.king.team, names: game.king.names, streak: game.king.streak } : null,
    queue: game.settings.koenig ? [...game.spectators.values()] : [],
    kingPauseMs: KING_PAUSE_MS,
    // Beach: Jede neue Partie (Start, Revanche, Zurück in die Lobby) bekommt eine neue
    // Nummer — daran erkennt der Host, dass er die Welt neu aufsetzen muss.
    matchId: game.matchId,
    serveTeam: game.world.serveTeam,
  };
}

const round2 = (n) => Math.round(n * 100) / 100;
const inputMask = (i) => (i.left ? 1 : 0) | (i.right ? 2 : 0) | (i.jump ? 4 : 0);

// Physik-Schnappschuss: bewusst kurze Feldnamen, das geht ~37× pro Sekunde raus.
// vx/vy des Balls kommen mit, damit der Client die wenigen Frames Netzlaufzeit
// ballistisch vorausrechnen kann statt hinterherzuhängen. Maßstab und Tempofaktor der
// Blobs stehen mit im Paket — dann muss der Client die Powerup-Wirkung nicht nachrechnen.
function snapshot(game) {
  const w = game.world;
  const slots = slotsFor(game.settings);
  const pl = {};
  const im = {};
  for (const slot of slots) {
    const b = w.blobs[slot];
    // x, y, vy, Maßstab, Tempofaktor, steht-auf-etwas, Nummer der gerechneten Eingabe,
    // und seit wie vielen Frames sie gilt. Die letzten beiden Felder sind der Anker für
    // die Vorhersage: Der Client weiß damit, welcher seiner eigenen Frames diesem
    // Serverstand entspricht, und kann den echten Fehler bestimmen statt zu raten.
    pl[slot] = [
      round2(b.x), round2(b.y), round2(b.vy),
      round2(blobScale(w, slot)), blobSpeedFactor(w, slot), b.grounded ? 1 : 0,
      w.inputs[slot].seq, w.frame - w.inputs[slot].since,
      // Feld 8: eingesammeltes, noch nicht gezündetes Powerup (-1 = Slot leer)
      w.held[slot] ?? -1,
    ];
    im[slot] = inputMask(w.inputs[slot]);
  }
  return {
    f: w.frame,
    ph: w.phase,
    pf: w.phaseFrames,   // Restframes der Aufschlag-/Punktpause (für den Countdown)
    pr: w.pointReason,
    b: [round2(w.ball.x), round2(w.ball.y), round2(w.ball.vx), round2(w.ball.vy)],
    pl,
    im,
    nt: netTopY(w),
    sc: [w.score[1], w.score[2]],
    tc: w.touches,
    lh: w.lastHit,
    ef: w.effects.map((e) => [e.t, e.team, e.left]),
    pu: w.powerup ? [round2(w.powerup.x), round2(w.powerup.y), w.powerup.t] : null,
    // Partyregeln: zweiter Ball wie b, Wind in px/Frame², Ballradius (nur wenn nicht Standard)
    b2: w.ball2 ? [round2(w.ball2.x), round2(w.ball2.y), round2(w.ball2.vx), round2(w.ball2.vy)] : undefined,
    wd: w.wind ? Math.round(w.wind * 1000) / 1000 : undefined,
    br: w.ballR !== BALL_RADIUS ? w.ballR : undefined,
    // Selbstauskunft des Servers für die Diagnose (?net=1 im Client):
    // sh = tatsächlich gerechnete Frames der letzten Sekunde (soll 75)
    // sb = längste Event-Loop-Blockade der letzten Sekunde in ms
    sh: hzLastSec,
    sb: lagWorstLastSec,
  };
}

function broadcast(io, game) {
  game.updatedAt = Date.now();
  io.to(game.code).emit("bv:state", sanitize(game));
}

function broadcastOrCleanup(io, game) {
  const anyPlayer = [1, 2, 3, 4].some((s) => game.players[s]);
  if (!anyPlayer && game.spectators.size === 0) {
    games.delete(game.code);
    stopLoopIfIdle();
    return;
  }
  broadcast(io, game);
}

// ── Globale Physikschleife ──────────────────────────────────────────────────
// Ein Timer für alle Räume statt einer pro Partie. Die Schleife holt verpasste Frames
// nach (setInterval ist unter Last ungenau), damit die Simulation nicht langsamer wird.

let loopHandle = null;
let loopIo = null;
let lastLoopAt = 0;
let loopCarry = 0;   // Rest-Millisekunden, die noch keinen ganzen Frame ergeben haben

// ── Event-Loop-Überwachung ──────────────────────────────────────────────────
// Der Physiktakt kann nur so gleichmäßig laufen wie der Node-Event-Loop — und der gehört
// diesem Prozess nicht allein: Discord-Bot, Twitch-IRC und die synchronen SQLite-Stores
// laufen im selben Thread. Blockiert einer davon, steht die Simulation still, ganz
// unabhängig davon, wie wenig Mathematik das Spiel selbst braucht.
//
// Gemessen wird die Verspätung eines Timers, der alle LAG_PROBE_MS feuern soll. Der Wert
// geht im Schnappschuss an die Clients und ist dort unter ?net=1 sichtbar — damit lässt
// sich ohne Serverzugriff unterscheiden, ob ein Ruckler vom Netz oder vom Server kommt.
const LAG_PROBE_MS = 20;
const LAG_LOG_THRESHOLD = 150;   // ab hier eine Zeile ins Serverlog

let lagProbe = null;
let lagProbeAt = 0;
let lagWorst = 0;            // schlimmste Blockade in der laufenden Sekunde
let lagWorstLastSec = 0;
let framesThisSec = 0;
let hzLastSec = TICK_HZ;
let secStartedAt = 0;

function startLagProbe() {
  if (lagProbe) return;
  lagProbeAt = Date.now();
  secStartedAt = lagProbeAt;
  lagProbe = setInterval(() => {
    const now = Date.now();
    const late = now - lagProbeAt - LAG_PROBE_MS;
    lagProbeAt = now;
    if (late > lagWorst) lagWorst = late;
    if (late > LAG_LOG_THRESHOLD) {
      console.warn(`[blobby] Event-Loop ${Math.round(late)} ms blockiert — die Physik stand so lange still.`);
    }
    if (now - secStartedAt >= 1000) {
      hzLastSec = Math.round((framesThisSec * 1000) / (now - secStartedAt));
      lagWorstLastSec = Math.round(lagWorst);
      framesThisSec = 0;
      lagWorst = 0;
      secStartedAt = now;
    }
  }, LAG_PROBE_MS);
  if (typeof lagProbe.unref === "function") lagProbe.unref();
}

function stopLagProbe() {
  if (!lagProbe) return;
  clearInterval(lagProbe);
  lagProbe = null;
}

// Beach-Partien laufen nie in dieser Schleife — gerechnet wird beim Host
const isLive = (game) =>
  !isBeach(game) &&
  game.status === "playing" && slotsFor(game.settings).every((s) => game.players[s]?.connected);

function ensureLoop(io) {
  loopIo = io;
  if (loopHandle) return;
  lastLoopAt = Date.now();
  loopCarry = 0;
  startLagProbe();
  // Kürzer als ein Frame takten: der Rest-Zähler bestimmt, wie viele Frames wirklich
  // fällig sind, und feineres Wecken hält die Schnappschüsse gleichmäßig.
  loopHandle = setInterval(runLoop, 5);
}

function stopLoopIfIdle() {
  if (!loopHandle) return;
  for (const game of games.values()) if (isLive(game)) return;
  clearInterval(loopHandle);
  loopHandle = null;
  stopLagProbe();
}

function runLoop() {
  const now = Date.now();
  // Angesammelte Zeit in ganze Frames umrechnen und den Rest aufheben. Runden wäre hier
  // falsch: Windows weckt Timer nur alle ~15,6 ms, und round(15,6/13,33) = 1 ließe die
  // Simulation mit 64 statt 75 Hz laufen — das Spiel liefe in Zeitlupe, und jede
  // Client-Vorhersage würde dem Server unaufhaltsam davonrennen.
  // Aufhol-Fenster: Alles, was länger als diese Spanne blockiert war, ist verlorene
  // Simulationszeit — der Server läuft dann dauerhaft langsamer als Echtzeit. Auf dem
  // Live-Server gemessen: nur ~50 statt 75 Frames/s, also ein Drittel weg. 8 Frames
  // (107 ms) waren zu knapp für einen Prozess, der sich den Event-Loop mit Discord-Bot,
  // Twitch-IRC und synchronen SQLite-Schreibvorgängen teilt.
  // Das ist ein Pflaster: Die eigentliche Lösung ist, die Schleife dort herauszulösen.
  loopCarry = Math.min(loopCarry + (now - lastLoopAt), 24 * TICK_MS);
  lastLoopAt = now;
  const steps = Math.floor(loopCarry / TICK_MS);
  loopCarry -= steps * TICK_MS;
  if (steps > 0) framesThisSec += steps;

  for (const game of steps > 0 ? games.values() : []) {
    if (!isLive(game)) continue;
    for (let i = 0; i < steps; i++) {
      stepWorld(game);
      if (game.pendingFinish) break;
    }

    if (game.pendingFinish) {
      game.status = "finished";
      game.winner = game.pendingFinish;
      game.pendingFinish = 0;
      game.updatedAt = now;
      if (game.settings.koenig) crownKing(game);
      loopIo.to(game.code).emit("bv:tick", snapshot(game));
      broadcast(loopIo, game);
      if (game.settings.koenig) scheduleKingRotation(game);
      continue;
    }

    // Nicht "frame % N": holt die Schleife mehrere Frames auf einmal nach, würde ein
    // Vielfaches sonst übersprungen und der Schnappschuss ausfallen
    if (game.world.frame - game.world.lastSnapFrame >= SNAPSHOT_EVERY) {
      // Um SNAPSHOT_EVERY weiterzählen statt auf den aktuellen Frame zu setzen: Holt die
      // Schleife mehrere Frames auf einmal nach, ginge der Rest sonst verloren und die
      // Sendekadenz driftete gegenüber der Simulation.
      game.world.lastSnapFrame += SNAPSHOT_EVERY
        * Math.floor((game.world.frame - game.world.lastSnapFrame) / SNAPSHOT_EVERY);
      loopIo.to(game.code).emit("bv:tick", snapshot(game));
    }
    // Punktestand wandert im Tick mit; die Lobby-Karten aktualisiert ein eigener
    // Broadcast, sobald sich der Stand wirklich ändert
    if (game.world.score[1] !== game.lastSentScore[1] || game.world.score[2] !== game.lastSentScore[2]) {
      game.lastSentScore = { ...game.world.score };
      broadcast(loopIo, game);
    }
    game.updatedAt = now;
  }
  stopLoopIfIdle();
}

// ── Partien ─────────────────────────────────────────────────────────────────

function newGame(code, settings) {
  return {
    code,
    settings,
    world: newWorld(settings, 1),
    status: "waiting",       // waiting | playing | finished
    winner: 0,
    hostSlot: 1,
    players: { 1: null, 2: null, 3: null, 4: null },
    spectators: new Map(),
    look: new Map(),         // socketId → { stoff, ball, platz } (cleanLook), wie zier
    skin: new Map(),         // socketId → Worldflip-Blob für Blobby 3D (cleanSkin)
    zier: new Map(),         // socketId → Accessoire (cleanZier), auch für Zuschauer, die später nachrücken
    rematch: { 1: false, 2: false, 3: false, 4: false },
    pendingFinish: 0,
    lastSentScore: { 1: 0, 2: 0 },
    matchId: 0,
    king: null,              // König des Strandes: { team, names, key, streak }
    kingTimer: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

function startIfReady(game, io) {
  if (game.status !== "waiting") return;
  if (!slotsFor(game.settings).every((s) => game.players[s])) return;
  game.status = "playing";
  game.matchId += 1;
  partienGesamt += 1;
  resetForServe(game.world, game.settings, game.world.serveTeam);
  ensureLoop(io);
}

function resetForRematch(game, io, serveTeam = game.winner || 1) {
  game.world = newWorld(game.settings, serveTeam);
  game.winner = 0;
  game.rematch = { 1: false, 2: false, 3: false, 4: false };
  game.pendingFinish = 0;
  game.lastSentScore = { 1: 0, 2: 0 };
  game.matchId += 1;
  game.status = slotsFor(game.settings).every((s) => game.players[s]) ? "playing" : "waiting";
  if (game.status === "playing") {
    partienGesamt += 1;
    ensureLoop(io);
  }
}

// ── König des Strandes ──────────────────────────────────────────────────────
// Sieger bleiben auf ihren Plätzen. Ihre Serie zählt weiter, solange dieselben Spieler gewinnen;
// gewinnen die Herausforderer, sind sie die neuen Könige (Serie 1).
function crownKing(game) {
  const team = game.winner;
  const seats = slotsFor(game.settings).filter((s) => teamOf(s) === team && game.players[s]);
  const names = seats.map((s) => game.players[s].name);
  const key = [...names].sort().join("|");
  const same = game.king && game.king.team === team && game.king.key === key;
  game.king = { team, names, key, streak: same ? game.king.streak + 1 : 1 };
}

function scheduleKingRotation(game) {
  clearTimeout(game.kingTimer);
  game.kingTimer = setTimeout(() => rotateKing(game, loopIo), KING_PAUSE_MS);
}

// Zuschauer auf einen freien Platz setzen (König: der Nächste aus der Warteschlange)
function promoteSpectator(game, slot, socketId, name, io) {
  game.spectators.delete(socketId);
  game.players[slot] = { name, connected: true, socketId, disconnectTimer: null, conn: ++connCounter, zier: zierVon(game, socketId), look: lookVon(game, socketId), skin: skinVon(game, socketId) };
  socketIndex.set(socketId, { code: game.code, role: "player", slot });
  game.world.inputs[slot] = blankInput(game.world.frame);
  io.to(socketId).emit("bv:slot", { slot, spectator: false, reason: "koenig" });
}

// Nach der Pause: Verlierer ans Ende der Warteschlange, die Nächsten rücken nach, neue Partie
// (die Herausforderer schlagen auf). Wartet niemand, spielen dieselben gleich noch einmal.
function rotateKing(game, io) {
  game.kingTimer = null;
  if (!io || games.get(game.code) !== game || game.status !== "finished" || !game.settings.koenig) return false;
  const winTeam = game.winner;
  const queue = [...game.spectators.entries()];   // [socketId, Name] in Beitrittsreihenfolge
  for (const slot of slotsFor(game.settings).filter((s) => teamOf(s) !== winTeam)) {
    const next = queue.shift();
    if (!next) break;
    demoteToSpectator(game, slot, io, "koenig");   // landet hinten in der Warteschlange
    promoteSpectator(game, slot, next[0], next[1], io);
  }
  resetForRematch(game, io, otherTeam(winTeam));
  broadcast(io, game);
  return true;
}

// Freie Plätze aus der Warteschlange füllen (König: wenn jemand mitten in der Partie geht)
function fillFromQueue(game, io) {
  for (const slot of slotsFor(game.settings)) {
    if (game.players[slot]) continue;
    const next = game.spectators.entries().next().value;
    if (!next) return;
    promoteSpectator(game, slot, next[0], next[1], io);
  }
}

// Zurück in den Wartezustand: alles außer Sitzplätzen und Einstellungen auf Anfang
function resetToLobby(game) {
  game.world = newWorld(game.settings, 1);
  game.status = "waiting";
  game.winner = 0;
  game.rematch = { 1: false, 2: false, 3: false, 4: false };
  game.pendingFinish = 0;
  game.lastSentScore = { 1: 0, 2: 0 };
}

// Ein Sitzplatz wird frei — die Partie geht zurück in den Wartezustand, damit über
// denselben Link jemand neu einsteigen kann
function freeSlot(game, slot, io) {
  clearDisconnectTimer(game.players[slot]);
  game.players[slot] = null;
  if (game.hostSlot === slot) {
    game.hostSlot = [1, 2, 3, 4].find((s) => game.players[s]) || 1;
  }
  resetToLobby(game);
  // König des Strandes: der Nächste aus der Warteschlange rückt sofort nach
  if (io && game.settings.koenig) {
    fillFromQueue(game, io);
    startIfReady(game, io);
  }
}

function clearDisconnectTimer(player) {
  if (player?.disconnectTimer) {
    clearTimeout(player.disconnectTimer);
    player.disconnectTimer = null;
  }
}

// Platz → Zuschauer (z. B. wenn der Host von 2v2 auf 1v1 wechselt)
function demoteToSpectator(game, slot, io, reason) {
  const p = game.players[slot];
  if (!p) return;
  clearDisconnectTimer(p);
  game.players[slot] = null;
  // Nur wer noch dran hängt, wird Zuschauer — sonst bliebe eine Karteileiche in der Liste
  if (p.socketId && p.connected) {
    game.spectators.set(p.socketId, p.name);
    socketIndex.set(p.socketId, { code: game.code, role: "spectator", slot: null });
    io.to(p.socketId).emit("bv:slot", { slot: null, spectator: true, reason });
  }
}

function registerBlobbySocket(socket, io) {
  socket.on("bv:create", (payload = {}, ack) => {
    const name = String(payload.name || "").trim().slice(0, 24) || "Spieler";
    const settings = sanitizeSettings(payload.settings);
    const code = generateCode();
    const game = newGame(code, settings);
    game.zier.set(socket.id, cleanZier(payload.zier));
    game.look.set(socket.id, cleanLook(payload.look));
    game.skin.set(socket.id, cleanSkin(payload.skin));
    game.players[1] = { name, connected: true, socketId: socket.id, disconnectTimer: null, conn: ++connCounter, zier: zierVon(game, socket.id), look: lookVon(game, socket.id), skin: skinVon(game, socket.id) };
    games.set(code, game);
    socket.join(code);
    socketIndex.set(socket.id, { code, role: "player", slot: 1 });
    if (typeof ack === "function") ack({ ok: true, code, slot: 1 });
    broadcast(io, game);
  });

  socket.on("bv:join", (payload = {}, ack) => {
    const code = String(payload.code || "").trim().toUpperCase();
    const name = String(payload.name || "").trim().slice(0, 24) || "Spieler";
    const game = games.get(code);
    if (!game) {
      if (typeof ack === "function") ack({ ok: false, error: "Spiel nicht gefunden." });
      return;
    }

    game.spectators.delete(socket.id);
    game.zier.set(socket.id, cleanZier(payload.zier));
    game.look.set(socket.id, cleanLook(payload.look));
    game.skin.set(socket.id, cleanSkin(payload.skin));
    const seats = slotsFor(game.settings);

    // Reconnect: derselbe Name hält den Sitzplatz für die Gnadenfrist
    for (const slot of seats) {
      const p = game.players[slot];
      if (p && !p.connected && p.name === name) {
        clearDisconnectTimer(p);
        p.connected = true;
        p.socketId = socket.id;
        p.conn = ++connCounter;
        p.zier = zierVon(game, socket.id);
        p.look = lookVon(game, socket.id);
        p.skin = skinVon(game, socket.id);
        socket.join(code);
        socketIndex.set(socket.id, { code, role: "player", slot });
        game.world.inputs[slot] = blankInput(game.world.frame);
        if (typeof ack === "function") ack({ ok: true, code, slot });
        if (game.status === "playing") ensureLoop(io);
        broadcast(io, game);
        return;
      }
    }

    const slot = seats.find((s) => !game.players[s]);

    if (slot) {
      game.players[slot] = { name, connected: true, socketId: socket.id, disconnectTimer: null, conn: ++connCounter, zier: zierVon(game, socket.id), look: lookVon(game, socket.id), skin: skinVon(game, socket.id) };
      socket.join(code);
      socketIndex.set(socket.id, { code, role: "player", slot });
      startIfReady(game, io);
      if (typeof ack === "function") ack({ ok: true, code, slot });
      broadcast(io, game);
      return;
    }

    game.spectators.set(socket.id, name);
    socket.join(code);
    socketIndex.set(socket.id, { code, role: "spectator", slot: null });
    if (typeof ack === "function") ack({ ok: true, code, slot: null, spectator: true });
    broadcast(io, game);
  });

  // Nur der Host, nur solange noch niemand spielt
  socket.on("bv:settings", (payload = {}) => {
    const entry = socketIndex.get(socket.id);
    if (!entry || entry.role !== "player") return;
    const game = games.get(entry.code);
    if (!game || game.status === "playing" || entry.slot !== game.hostSlot) return;

    game.settings = sanitizeSettings(payload, game.settings);
    game.king = null;
    // Beim Wechsel auf 1v1 verlieren die hinteren Plätze ihren Sitz
    for (const slot of [3, 4]) {
      if (!slotsFor(game.settings).includes(slot)) demoteToSpectator(game, slot, io);
    }
    resetToLobby(game);
    startIfReady(game, io);
    broadcast(io, game);
  });

  // Seitenwechsel in der Lobby: auf einen freien Platz des anderen Teams
  socket.on("bv:swap", () => {
    const entry = socketIndex.get(socket.id);
    if (!entry || entry.role !== "player") return;
    const game = games.get(entry.code);
    if (!game || game.status === "playing") return;
    const target = slotsFor(game.settings).find(
      (s) => !game.players[s] && teamOf(s) !== teamOf(entry.slot)
    );
    if (!target) return;
    game.players[target] = game.players[entry.slot];
    game.players[entry.slot] = null;
    if (game.hostSlot === entry.slot) game.hostSlot = target;
    socketIndex.set(socket.id, { code: entry.code, role: "player", slot: target });
    game.world.inputs[entry.slot] = blankInput(game.world.frame);
    socket.emit("bv:slot", { slot: target, spectator: false });
    resetToLobby(game);
    startIfReady(game, io);
    broadcast(io, game);
  });

  // Der Client schickt nur bei Änderungen — gehaltene Tasten kosten kein Netz
  socket.on("bv:input", (payload = {}) => {
    const entry = socketIndex.get(socket.id);
    if (!entry || entry.role !== "player") return;
    const game = games.get(entry.code);
    if (!game) return;
    const prev = game.world.inputs[entry.slot];
    const seq = Number(payload.seq) || 0;
    if (seq && prev && seq < prev.seq) return;   // überholtes Paket
    game.world.inputs[entry.slot] = {
      left: !!payload.left,
      right: !!payload.right,
      jump: !!payload.jump,
      seq,
      since: game.world.frame,
    };
  });

  // Eingesammeltes Powerup zünden (Leertaste)
  socket.on("bv:power", () => {
    const entry = socketIndex.get(socket.id);
    if (!entry || entry.role !== "player") return;
    const game = games.get(entry.code);
    if (!game || game.status !== "playing") return;
    usePowerup(game, entry.slot);
  });

  socket.on("bv:ping", (payload = {}, ack) => {
    if (typeof ack === "function") ack({ c: payload.c, t: Date.now() });
  });

  // Gemessene Verbindungsqualität des Clients. Der Server glaubt sie ungeprüft — sie wird
  // nur angezeigt und beeinflusst die Simulation nicht, ein gefälschter Wert schadet also
  // niemandem außer der eigenen Anzeige. Rausgeschickt wird nur bei sichtbarer Änderung,
  // sonst löst die Anzeige im Sekundentakt einen Lobby-Broadcast aus.
  socket.on("bv:rtt", ({ rtt, jit } = {}) => {
    const entry = socketIndex.get(socket.id);
    if (!entry || entry.role !== "player") return;
    const game = games.get(entry.code);
    const p = game?.players[entry.slot];
    if (!p) return;
    const nextRtt = Math.max(0, Math.min(2000, Math.round(Number(rtt) || 0)));
    const nextJit = Math.max(0, Math.min(2000, Math.round(Number(jit) || 0)));
    const changed = Math.abs(nextRtt - (p.rtt ?? -99)) >= 8 || Math.abs(nextJit - (p.jit ?? -99)) >= 8;
    p.rtt = nextRtt;
    p.jit = nextJit;
    if (changed) broadcast(io, game);
  });

  socket.on("bv:rematch", () => {
    const entry = socketIndex.get(socket.id);
    if (!entry || entry.role !== "player") return;
    const game = games.get(entry.code);
    if (!game || game.status !== "finished" || game.settings.koenig) return;
    game.rematch[entry.slot] = true;
    if (slotsFor(game.settings).every((s) => game.rematch[s])) resetForRematch(game, io);
    broadcast(io, game);
  });

  // ── Beach 3D ──────────────────────────────────────────────────────────────
  // Hier wird nichts gerechnet. Der Server reicht nur weiter — Verbindungsaufbau für die
  // direkte Leitung (bb:signal) und, solange die nicht steht oder nie zustande kommt, die
  // Spieldaten selbst (bb:relay). Den Punktestand meldet der Host (bb:score).
  const beachEntry = () => {
    const entry = socketIndex.get(socket.id);
    if (!entry) return null;
    const game = games.get(entry.code);
    if (!game || !isBeach(game)) return null;
    return { entry, game };
  };
  const socketOfSlot = (game, slot) => game.players[slot]?.connected ? game.players[slot].socketId : null;

  socket.on("bb:signal", (payload = {}) => {
    const ctx = beachEntry();
    if (!ctx || ctx.entry.role !== "player") return;
    const target = socketOfSlot(ctx.game, Number(payload.to));
    if (!target || target === socket.id) return;
    // SDP-Angebote sind ein paar KB groß; alles deutlich darüber ist kein Verbindungsaufbau
    const data = payload.data;
    if (!data || JSON.stringify(data).length > 20000) return;
    io.to(target).emit("bb:signal", { from: ctx.entry.slot, data });
  });

  socket.on("bb:relay", (payload = {}) => {
    const ctx = beachEntry();
    if (!ctx) return;
    const { entry, game } = ctx;
    const msg = payload.msg;
    if (!msg || typeof msg !== "object") return;
    const from = entry.role === "player" ? entry.slot : 0;
    if (payload.to === "host") {
      if (entry.role !== "player") return;   // Zuschauer schicken nichts an den Host
      const target = socketOfSlot(game, game.hostSlot);
      if (target && target !== socket.id) io.to(target).emit("bb:relay", { from, msg });
      return;
    }
    // Ab hier sendet nur der Host — er verteilt den Spielstand
    if (entry.role !== "player" || entry.slot !== game.hostSlot) return;
    if (payload.to === "spectators") {
      for (const id of game.spectators.keys()) io.to(id).emit("bb:relay", { from, msg });
      return;
    }
    const target = socketOfSlot(game, Number(payload.to));
    if (target && target !== socket.id) io.to(target).emit("bb:relay", { from, msg });
  });

  socket.on("bb:score", (payload = {}) => {
    const ctx = beachEntry();
    if (!ctx) return;
    const { entry, game } = ctx;
    if (entry.role !== "player" || entry.slot !== game.hostSlot || game.status !== "playing") return;
    // Meldung aus einer älteren Partie (vor Revanche/Lobby) verwerfen
    if (Number(payload.matchId) !== game.matchId) return;
    const sc = Array.isArray(payload.sc) ? payload.sc : [];
    const a = Math.max(0, Math.min(99, Math.floor(Number(sc[0]) || 0)));
    const b = Math.max(0, Math.min(99, Math.floor(Number(sc[1]) || 0)));
    game.world.score = { 1: a, 2: b };
    game.lastSentScore = { 1: a, 2: b };
    const winner = Number(payload.winner);
    if ((winner === 1 || winner === 2) && hasWon(game, winner)) {
      game.status = "finished";
      game.winner = winner;
    }
    broadcast(io, game);
  });

  socket.on("bv:leave", () => handleLeave(socket, io, { immediate: true }));
  socket.on("disconnect", () => handleLeave(socket, io, { immediate: false }));
}

function handleLeave(socket, io, { immediate }) {
  const entry = socketIndex.get(socket.id);
  if (!entry) return;
  socketIndex.delete(socket.id);
  if (immediate) socket.leave(entry.code);

  const game = games.get(entry.code);
  if (!game) return;

  if (entry.role === "spectator") {
    game.spectators.delete(socket.id);
    game.zier?.delete(socket.id);
    game.look?.delete(socket.id);
    game.skin?.delete(socket.id);
    broadcastOrCleanup(io, game);
    return;
  }

  const player = game.players[entry.slot];
  if (!player || player.socketId !== socket.id) return; // Sitzplatz wurde schon übernommen

  if (immediate) {
    freeSlot(game, entry.slot, io);
    io.to(game.code).emit("bv:playerLeft", { name: player.name });
    broadcastOrCleanup(io, game);
    stopLoopIfIdle();
    return;
  }

  // Verbindung weg: Simulation pausiert (isLive prüft "connected"), Sitzplatz bleibt reserviert
  player.connected = false;
  game.world.inputs[entry.slot] = blankInput(game.world.frame);
  broadcast(io, game);
  stopLoopIfIdle();
  player.disconnectTimer = setTimeout(() => {
    const g = games.get(entry.code);
    if (!g) return;
    const p = g.players[entry.slot];
    if (!p || p.connected || p.socketId !== socket.id) return;
    freeSlot(g, entry.slot, io);
    io.to(g.code).emit("bv:playerLeft", { name: p.name });
    broadcastOrCleanup(io, g);
  }, RECONNECT_GRACE_MS);
}

setInterval(() => {
  const now = Date.now();
  for (const [code, game] of games) {
    const hasSomeone =
      [1, 2, 3, 4].some((s) => game.players[s]?.connected) || game.spectators.size > 0;
    if (!hasSomeone && now - game.updatedAt > STALE_AFTER_MS) {
      for (const s of [1, 2, 3, 4]) clearDisconnectTimer(game.players[s]);
      clearTimeout(game.kingTimer);
      games.delete(code);
    }
  }
  stopLoopIfIdle();
  // unref: hält den Prozess nicht allein am Leben (im Betrieb tut das der HTTP-Server; Tests
  // können so socket.js laden und trotzdem enden)
}, STALE_SWEEP_MS).unref?.();

// Kurzbericht für /healthz des eigenen Prozesses (Backend/blobbyServer.js). Dieselben
// Zahlen, die auch im Schnappschuss als `sh`/`sb` beim Client landen — damit lässt sich von
// außen prüfen, ob der abgetrennte Prozess wirklich seine 75 Frames schafft, ohne dass
// jemand mitspielen muss.
function blobbyStats() {
  let live = 0;
  let spieler = 0;
  for (const game of games.values()) {
    if (isLive(game)) live += 1;
    for (const slot of [1, 2, 3, 4]) if (game.players[slot]?.connected) spieler += 1;
  }
  return {
    rooms: games.size,
    live,
    spieler,
    partien: partienGesamt,
    looping: !!loopHandle,
    // hz ist nur aussagekräftig, solange die Schleife läuft — steht sie, ist der letzte
    // gemessene Wert alt und würde als Ausfall missverstanden.
    hz: loopHandle ? hzLastSec : null,
    worstBlockMs: loopHandle ? lagWorstLastSec : null,
    targetHz: TICK_HZ,
  };
}

module.exports = {
  registerBlobbySocket,
  blobbyStats,
  // Nur für Tests: Welt und Raumablauf ohne Netz durchspielen
  _intern: { newGame, newWorld, stepWorld, sanitizeSettings, snapshot, sanitize, crownKing, rotateKing, freeSlot, games, socketIndex, hasWon, netTopY, PARTY_RULES, KING_SCORE, cleanZier, zierVon, cleanLook, lookVon, cleanSkin, skinVon, promoteSpectator },
  // für Tests / den Client-Renderer: dieselben Maße, damit nichts auseinanderläuft
  BLOBBY_CONSTANTS: {
    WORLD_H, GROUND_Y, FIELD_W,
    BLOBBY_HEIGHT, BLOBBY_UPPER_SPHERE, BLOBBY_UPPER_RADIUS, BLOBBY_LOWER_SPHERE, BLOBBY_LOWER_RADIUS,
    BALL_RADIUS, NET_RADIUS, NET_BASE_TOP,
    BLOBBY_SPEED, BLOBBY_JUMP_ACCELERATION, BLOBBY_JUMP_BUFFER, GRAVITATION, TICK_HZ,
    SCORE_TO_WIN, POWERUP_TYPES, POWERUP_RADIUS,
  },
};
