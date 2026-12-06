// geisterbahn.js — die Geisterbahn auf der Festwiese (Runde 71, seit 3.12.2026; Nutzer: „Geisterbahn mit richtig guten
// jumpscares … sollte lang sein und relativ langsam (wirklich scary)“). Rein, ohne three.js: Lage, Strecke, Fahrplan,
// Räume unter der Erde und wer in welchem Wagen sitzt. Gebaut wird in scene/geisterbahn3d.js (Haus, Bahnsteig, Wagen,
// Katakomben) und scene/geisterSchreck3d.js (die Schrecks); was der Server entscheidet, steht gleich in
// Backend/partykeller/geisterbahn.js (Backend-Test geisterbahn.test.js vergleicht die Werte).
//
// Runde 73 (Nutzer: „Besseres Design was auch gut reinpasst … bisschen abstand zum riesenrad (könnten es weiter nach
// hinten machen) … lights out komplett raus lassen“, „nicht immer anhalten … mehr mit der umgebung arbeiten (können
// auch screens sein mit friedhof wie beim illusionswürfel)“): neu gebaut. Das Haus steht jetzt hinten links an der
// Wiese, 13 m weiter hinten und 6,6 m vom Gitter ums Riesenrad entfernt (vorher 0,8 m); die Kasse links vom Bahnsteig
// (rechts davon steht im Dezember der Rentierschlitten). Unten eine neue Strecke durch acht Räume: Friedhofsfenster,
// Spiegelsaal, Wirbeltunnel, Spinnenhöhle, Quetschgang, Gruft, falscher Ausgang. Die meisten Schrecks kommen im Rollen;
// angehalten wird auch dort, wo nichts passiert.
//
// Oben auf der Wiese steht nur das Geisterhaus mit dem Bahnsteig davor. Die Wagen rollen durch die linke Tür auf einen
// Aufzug, der sie 6 m tief unter die Erde bringt (die Räume reichen nach hinten unter den Zaun — dort ist sonst nichts,
// auch keine Achterbahn), und kommen mit dem zweiten Aufzug rechts im Haus wieder hoch und durch die rechte Tür hinaus.
//
// Die Wagen fahren im Kreis wie bei einer echten Geisterbahn: Alle ABSTAND Sekunden fährt einer ab, ob jemand drin
// sitzt oder nicht — sechs Wagen, jeder fährt eine Runde in WAGEN × ABSTAND Sekunden (Fahrt, Aussteigen, Vorrollen,
// Warten am Einstieg). Wo ein Wagen ist, folgt allein aus der Serverzeit; alle sehen dieselben Wagen. Der Server sagt nur,
// wer in welchem Wagen sitzt (Abfahrt ab, Platz 0/1).

const PI = Math.PI;

/**
 * Lage oben (Außenmaße, Boden der Wiese):
 *   haus: das Geisterhaus (Fassade zum Platz, +z), innen zwei Hälften (Wand bei mitte): links Tür A und Aufzug A
 *     (hinab), rechts Aufzug B und Tür B (hinauf, hinaus)
 *   tuerA/tuerB: Mitte (x) und lichte Weite der Türen in der Fassade (z = haus.z1)
 *   gleisZ: das Gleis vor dem Haus (Einstieg und Ausstieg); steg: Bahnsteig davor (dort steht man), kasse: Kartenhäuschen
 *     links vom Bahnsteig, bei (stand) drückt man E; aus: dort steht man nach der Fahrt
 *   boden: Oberkante des Bodens im Haus und der Gleise (die Wagen stehen darauf), tief: Boden unter der Erde
 * (Runde 73: alles um 5,8 m nach links und 13,4 m nach hinten; die Kasse vom rechten ans linke Ende — Platz für den
 * Schlitten der Weihnachtsdeko bei x 24,3 … 28,8, z −48,7 … −45,7.)
 */
export const GEISTER = {
  haus: { x0: 12.2, x1: 25.8, z0: -58.4, z1: -53.0, hoch: 4.6, mitte: 19.0 },
  tuerA: { x: 14.8, breit: 2.3, hoch: 2.75 },
  tuerB: { x: 23.2, breit: 2.3, hoch: 2.75 },
  gleisZ: -51.0,
  steg: { x0: 16.6, x1: 22.1, z0: -50.15, z1: -49.05 },
  kasse: { x0: 12.9, x1: 14.4, z0: -50.15, z1: -49.05, stand: { x: 13.65, z: -48.3 }, nah: 3.0 },
  aus: { x: 20.2, z: -49.6 },
  boden: 0.06,
  tief: -6.0,
};

/** Wagen: Länge (längs der Fahrt), Breite, wie hoch die Sitzbank ist; Sitze quer (links, rechts) und etwas hinter der Mitte. */
export const WAGEN_MASS = { lang: 1.9, breit: 1.5, bank: 0.52, sitz: [{ quer: -0.34, laengs: -0.18 }, { quer: 0.34, laengs: -0.18 }] };

/**
 * Takt: alle `abstand` Sekunden fährt ein Wagen ab; `wagen` Wagen; jeder braucht für die Runde wagen × abstand Sekunden.
 * fahrt: von der Abfahrt bis zum Halt am Ausstieg (danach steht man auf dem Bahnsteig; die Strecke unten braucht etwas
 * weniger — der Wagen hält den Rest am Ausstieg); aussteigen: so lange steht er dort noch; rollen: zum Einstieg vor;
 * dort wartet er bis zur nächsten Abfahrt (steh). vorlauf: so viele Sekunden vor der Abfahrt nimmt der Server noch
 * jemanden in den Wagen — sonst kommt der nächste. plaetze: zwei je Wagen.
 */
export const TAKT = { abstand: 35, wagen: 6, fahrt: 188, aussteigen: 4, rollen: 4, vorlauf: 2.5, plaetze: 2 };
export const RUNDE_S = TAKT.abstand * TAKT.wagen;
export const STEH_S = RUNDE_S - TAKT.fahrt - TAKT.aussteigen - TAKT.rollen;

// ── Strecke ──────────────────────────────────────────────────────────────────────────────────────────────────────
// Richtung r: man schaut nach (sin r, cos r) — wie meinOrt.r in der Szene (r 0 = nach +z).
// Stücke: { g: Meter geradeaus } · { b: Halbmesser, w: Drehung (r ändert sich um w) } · { h: Meter hinauf (+) / hinab (−) }
// je mit v (Tempo, m/s), optional a (Anfahren/Bremsen, m/s²), dreh (so weit dreht der Sitz sich zur Seite, + = nach
// links… wie r), marke (Name: Zeitpunkt merken, an dem der Wagen hier ankommt). { halt: Sekunden } hält an der Stelle.

const E = GEISTER;
const START = { x: 17.8, y: E.boden, z: E.gleisZ, r: -PI / 2 };
/** Bahnhof: wo der Wagen nach der Fahrt hält (Ausstieg) und wo er auf die Abfahrt wartet (Einstieg = START). */
export const AUSSTIEG = { x: 20.8, z: E.gleisZ };

const UNTEN = E.tief - E.boden; // Hub der Aufzüge (negativ)

/**
 * Die Fahrt. Was in den Räumen passiert, steht in scene/geisterSchreck3d.js — hier nur, wie schnell der Wagen fährt,
 * wo er hält und wohin er die Leute dreht. Räume: RAEUME unten. Runde 73: Nicht jeder Halt bringt einen Schreck
 * (Blitz am Fenster, Quetschgang, Stillstand im Aufzug B), und die meisten Schrecks kommen im Rollen — so lässt sich
 * nicht mehr am Bremsen ablesen, wann es kracht. Das Tempo wechselt zwischen Schleichen (0,3 m/s) und Rollen (1,05 m/s).
 */
export const STUECKE = [
  // Einstieg → links herum durch Tür A auf den Aufzug
  { g: 1.3, v: 0.9, marke: "ab" },
  { b: 1.7, w: -PI / 2, v: 0.8 },
  { g: 0.3, v: 0.8, marke: "tuerA" },
  { g: 3.0, v: 0.6 },
  { halt: 2.0, marke: "aufzugA" },
  // hinab — auf halber Höhe sackt er ab
  { h: UNTEN * 0.42, v: 0.5, a: 0.6 },
  { halt: 1.4, marke: "sacken" },
  { h: -0.55, v: 2.6, a: 9 },
  { halt: 1.1 },
  { h: UNTEN * 0.58 + 0.55, v: 0.55, a: 0.5 },
  { halt: 0.6, marke: "unten" },
  // Friedhofsfenster (Gang nach −z): links drei Fenster auf einen Friedhof bei Mondlicht. Halt vor dem zweiten — es
  // blitzt, sonst nichts; am dritten bricht im Vorbeifahren ein Geist durchs Glas
  { g: 2.4, v: 0.9, marke: "fenster" },
  { g: 2.4, v: 0.6, dreh: 0.85 },
  { g: 3.2, v: 0.55 },
  { halt: 3.0, marke: "blitzHalt" },
  { g: 2.6, v: 0.7, dreh: 1.0 },
  { g: 1.6, v: 0.55 },
  { g: 1.0, v: 0.55, marke: "fensterGeist" },
  { g: 2.8, v: 0.9, dreh: 0 },
  { b: 2.0, w: -PI / 2, v: 0.75 },
  // Spiegelsaal (nach +x): links drei Spiegel. Im Spiegel fährt der Wagen mit — leer, bis ein Gerippe darin sitzt
  { g: 1.4, v: 0.8, marke: "spiegel", dreh: 1.05 },
  { g: 5.4, v: 0.6 },
  { g: 1.6, v: 0.6, marke: "spiegelGeist" },
  { g: 3.6, v: 0.85, dreh: 0 },
  // Wirbeltunnel: das Gleis auf einer Brücke, ringsum dreht sich die bemalte Röhre
  { g: 10.0, v: 0.75, marke: "wirbel" },
  // Spinnenhöhle: gleich hinter dem Tunnel fällt die Spinne herab; rechts herum
  { g: 1.4, v: 0.9, marke: "spinne" },
  { b: 2.2, w: -PI / 2, v: 0.7 },
  // Quetschgang (nach +z): die Wände rücken heran, der Wagen bleibt stecken — und es passiert nichts
  { g: 2.6, v: 0.8, marke: "quetsch" },
  { g: 2.4, v: 0.35 },
  { halt: 3.4, marke: "quetschHalt" },
  { g: 2.8, v: 0.75 },
  // Gruft (nach −x): Fledermäuse, dann gleitet der Sensenmann rechts neben dem Wagen her und holt aus
  { b: 2.2, w: -PI / 2, v: 0.9, marke: "gruft" },
  { g: 1.6, v: 1.05, marke: "fledermaus" },
  { g: 2.2, v: 0.8 },
  { g: 3.0, v: 0.75, marke: "sensenmann", dreh: -0.35 },
  { g: 1.2, v: 0.75, marke: "sense" },
  { g: 1.2, v: 0.9, dreh: 0 },
  // falscher Ausgang: vorn eine Tür mit Licht und Kirmesmusik, der Wagen hält davor … dann geht das Licht aus
  { g: 2.4, v: 0.9, marke: "falsch" },
  { g: 1.2, v: 0.4 },
  { halt: 5.0, marke: "falschHalt" },
  { g: 2.0, v: 0.75 },
  { b: 2.2, w: PI / 2, v: 0.75 },
  { g: 2.4, v: 0.75 },
  { g: 1.2, v: 0.4 },
  { halt: 1.2, marke: "aufzugB" },
  // hinauf — auf halber Höhe bleibt er im Dunkeln stehen (nichts), oben geht es durch Tür B ins Licht: dort hängt er
  { h: -UNTEN * 0.62, v: 0.55, a: 0.6 },
  { halt: 3.6, marke: "stillstand" },
  { h: -UNTEN * 0.38, v: 1.4, a: 2.5 },
  { halt: 0.6, marke: "oben" },
  { g: 2.2, v: 0.9, marke: "tuerB" },
  { g: 0.8, v: 0.9, marke: "finale" },
  { g: 0.3, v: 0.9 },
  { b: 1.7, w: -PI / 2, v: 0.8 },
  { g: E.tuerB.x - 1.7 - AUSSTIEG.x, v: 0.6, marke: "draussen" },
];

const A_STANDARD = 0.6; // Anfahren und Bremsen (m/s²)
const DS = 0.01; // Abtastung der Strecke (m) — so fein wie die Schritte beim Rechnen: Halte liegen auf 1 cm genau am Ende ihres Stücks (bei 5 cm hielt der Aufzug 3 cm über dem Boden)

let bahn = null;
/**
 * Die Strecke als Stützstellen alle DS Meter (einmal gerechnet): pos [x, y, z, r] je Stelle, stueck (Index in
 * STUECKE), dazu je Stück, wo es beginnt (s). Rechnet in kleinen Schritten (1 cm) — ohne Zufall, überall gleich.
 */
export function strecke() {
  if (bahn) return bahn;
  const pos = [];
  const stueck = [];
  const anfang = [];
  let { x, y, z, r } = START;
  let s = 0;
  let naechste = 0; // nächste Stützstelle (s)
  const merke = (i) => {
    while (naechste <= s + 1e-9) {
      pos.push([x, y, z, r]);
      stueck.push(i);
      naechste += DS;
    }
  };
  merke(0);
  const fein = 0.01;
  STUECKE.forEach((st, i) => {
    anfang[i] = s;
    if (st.halt) return;
    const lang = st.g ?? (st.b ? Math.abs(st.w) * st.b : Math.abs(st.h));
    const n = Math.max(1, Math.round(lang / fein));
    const d = lang / n;
    for (let k = 0; k < n; k += 1) {
      if (st.g !== undefined) {
        x += Math.sin(r) * d;
        z += Math.cos(r) * d;
      } else if (st.b) {
        const dr = (st.w / lang) * d;
        const rm = r + dr / 2;
        x += Math.sin(rm) * d;
        z += Math.cos(rm) * d;
        r += dr;
      } else y += Math.sign(st.h) * d;
      s += d;
      merke(i);
    }
  });
  anfang.push(s);
  pos.push([x, y, z, r]);
  stueck.push(STUECKE.length - 1);
  bahn = { pos, stueck, anfang, lang: s, ende: { x, y, z, r } };
  return bahn;
}

/** Ort auf der Strecke bei s (Meter ab dem Einstieg) → [x, y, z, r] (gerundet zwischen zwei Stützstellen) */
export function streckeBei(s, aus = [0, 0, 0, 0]) {
  const B = strecke();
  const f = Math.max(0, Math.min(B.pos.length - 1.0001, s / DS));
  const i = Math.floor(f);
  const t = f - i;
  const a = B.pos[i];
  const b = B.pos[Math.min(B.pos.length - 1, i + 1)];
  aus[0] = a[0] + (b[0] - a[0]) * t;
  aus[1] = a[1] + (b[1] - a[1]) * t;
  aus[2] = a[2] + (b[2] - a[2]) * t;
  aus[3] = a[3] + (b[3] - a[3]) * t;
  return aus;
}

let plan = null;
/**
 * Der Fahrplan: wann der Wagen wo ist. Vorwärts gerechnet mit Anfahren und Bremsen (vor jedem Halt und jedem
 * langsameren Stück früh genug), Halte als Pausen; der Sitz dreht sich weich (Zeitkonstante 0,7 s) zu `dreh` des Stücks.
 * → { t: [], s: [], dreh: [], dauer, marken: { name: Sekunden ab Abfahrt } }
 */
export function fahrplan() {
  if (plan) return plan;
  const B = strecke();
  const n = B.pos.length;
  // Höchsttempo je Stützstelle, Halte als 0 an ihrer Stelle
  const vmax = new Float64Array(n);
  const acc = new Float64Array(n);
  const haltBei = new Map(); // Index → [Stück, …]
  for (let i = 0; i < n; i += 1) {
    const st = STUECKE[B.stueck[i]];
    vmax[i] = st.v ?? 0.5;
    acc[i] = st.a ?? A_STANDARD;
  }
  STUECKE.forEach((st, k) => {
    if (!st.halt) return;
    const i = Math.min(n - 1, Math.round(B.anfang[k] / DS));
    vmax[i] = 0;
    if (!haltBei.has(i)) haltBei.set(i, []);
    haltBei.get(i).push(k);
  });
  vmax[0] = 0;
  vmax[n - 1] = 0;
  // rückwärts: rechtzeitig bremsen
  const vlim = new Float64Array(n);
  vlim[n - 1] = 0;
  for (let i = n - 2; i >= 0; i -= 1) vlim[i] = Math.min(vmax[i], Math.sqrt(vlim[i + 1] ** 2 + 2 * acc[i] * DS));
  // vorwärts: anfahren
  const t = [0];
  const s = [0];
  const drehA = [0];
  const marken = {};
  let v = 0;
  let zeit = 0;
  let dreh = 0;
  let drehZiel = 0;
  const drehSchritt = (dt) => {
    dreh += (drehZiel - dreh) * (1 - Math.exp(-dt / 0.7));
  };
  let stueckVorher = -1;
  const stueckAn = (k) => {
    for (let j = stueckVorher + 1; j <= k; j += 1) {
      if (STUECKE[j].marke && marken[STUECKE[j].marke] === undefined) marken[STUECKE[j].marke] = zeit;
      // (ohne eigenes dreh bleibt der Sitz, wie er ist, bis ein Stück etwas anderes sagt)
      if (STUECKE[j].dreh !== undefined) drehZiel = STUECKE[j].dreh;
    }
    stueckVorher = Math.max(stueckVorher, k);
  };
  stueckAn(B.stueck[0]);
  for (let i = 0; i < n - 1; i += 1) {
    // Halte an dieser Stelle
    for (const k of haltBei.get(i) || []) {
      stueckAn(k);
      const st = STUECKE[k];
      // (während eines Halts weich in Schritten drehen, damit die Tabelle den Verlauf kennt)
      const schritte = Math.max(1, Math.round(st.halt / 0.1));
      for (let q = 0; q < schritte; q += 1) {
        zeit += st.halt / schritte;
        drehSchritt(st.halt / schritte);
        t.push(zeit);
        s.push(i * DS);
        drehA.push(dreh);
      }
      v = 0;
    }
    const v1 = Math.min(vlim[i + 1], Math.sqrt(v * v + 2 * acc[i] * DS));
    const dt = (2 * DS) / Math.max(1e-6, v + v1);
    zeit += dt;
    drehSchritt(dt);
    v = v1;
    // (erst nach dem Schritt: die Marke gilt, wenn der Wagen dort ANKOMMT — vorher fiel sie einen Schritt zu früh, beim
    // Zusammenstoß rollte er danach noch 4 cm)
    stueckAn(B.stueck[i + 1]);
    t.push(zeit);
    s.push((i + 1) * DS);
    drehA.push(dreh);
  }
  plan = { t, s, dreh: drehA, dauer: zeit, marken };
  return plan;
}

/** Stand des Wagens tau Sekunden nach der Abfahrt (0 … fahrplan().dauer) → { s, dreh } */
export function standBei(tau) {
  const P = fahrplan();
  if (tau <= 0) return { s: 0, dreh: 0 };
  if (tau >= P.dauer) return { s: P.s[P.s.length - 1], dreh: P.dreh[P.dreh.length - 1] };
  let lo = 0;
  let hi = P.t.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (P.t[m] <= tau) lo = m;
    else hi = m;
  }
  const f = (tau - P.t[lo]) / Math.max(1e-9, P.t[hi] - P.t[lo]);
  return { s: P.s[lo] + (P.s[hi] - P.s[lo]) * f, dreh: P.dreh[lo] + (P.dreh[hi] - P.dreh[lo]) * f };
}

/**
 * Wo steht Wagen w (0 … TAKT.wagen − 1) zur Serverzeit ms? Er fährt bei jeder Zeit ab, die ein Vielfaches von
 * ABSTAND ist und bei der (k mod WAGEN) = w. → { x, y, z, r (Richtung der Fahrt), dreh (Sitz), tau (Sekunden seit der
 * letzten Abfahrt dieses Wagens), ab (diese Abfahrt, ms), phase: "fahrt" | "aus" | "vor" | "steht" }
 */
export function wagenOrt(w, ms) {
  const R = RUNDE_S;
  const sek = ms / 1000;
  const tau = ((((sek - w * TAKT.abstand) % R) + R) % R);
  const ab = Math.round((sek - tau) * 1000);
  const P = fahrplan();
  const p = [0, 0, 0, 0];
  if (tau < P.dauer) {
    const st = standBei(tau);
    streckeBei(st.s, p);
    return { x: p[0], y: p[1], z: p[2], r: p[3], dreh: st.dreh, tau, ab, phase: "fahrt" };
  }
  const ende = strecke().ende;
  const e1 = TAKT.fahrt + TAKT.aussteigen;
  if (tau < e1) return { x: ende.x, y: ende.y, z: ende.z, r: ende.r, dreh: 0, tau, ab, phase: "aus" };
  if (tau < e1 + TAKT.rollen) {
    const f = (tau - e1) / TAKT.rollen;
    const k = f * f * (3 - 2 * f);
    return { x: ende.x + (START.x - ende.x) * k, y: START.y, z: START.z, r: START.r, dreh: 0, tau, ab, phase: "vor" };
  }
  return { x: START.x, y: START.y, z: START.z, r: START.r, dreh: 0, tau, ab, phase: "steht" };
}

/** Welcher Wagen fährt zur Zeit ab (ms, ein Vielfaches von ABSTAND) los? */
export const wagenFuer = (ab) => ((Math.round(ab / (TAKT.abstand * 1000)) % TAKT.wagen) + TAKT.wagen) % TAKT.wagen;

/**
 * Sitz p (0 | 1) im Wagen mit diesem Stand → { x, y (Sitzfläche), z, r (Blick: Fahrtrichtung + Drehung des Sitzes) }
 */
export function sitzOrt(o, platz) {
  const S = WAGEN_MASS.sitz[platz === 1 ? 1 : 0];
  const r = o.r + o.dreh;
  // Blick (sin r, cos r); rechts davon liegt (−cos r, sin r) — quer < 0 ist links
  return { x: o.x + Math.sin(r) * S.laengs - Math.cos(r) * S.quer, y: o.y + WAGEN_MASS.bank, z: o.z + Math.cos(r) * S.laengs + Math.sin(r) * S.quer, r };
}

// ── Räume unter der Erde ─────────────────────────────────────────────────────────────────────────────────────────
/**
 * Die Katakomben: Rechtecke (x0…x1, z0…z1) mit Deckenhöhe h über dem Boden (GEISTER.tief). Wo zwei Räume aneinander
 * stoßen, ist die Wand offen (so weit sie sich berühren); ist die Decke verschieden hoch, schließt ein Sturz darüber.
 * Die Schächte der Aufzüge (schacht: true) reichen bis unter den Boden des Hauses (oben offen).
 */
export const RAEUME = [
  { name: "schachtA", x0: 13.5, x1: 16.1, z0: -57.6, z1: -54.4, h: 6.06, schacht: true },
  { name: "fenster", x0: 12.6, x1: 16.8, z0: -76.0, z1: -57.6, h: 3.4 },
  { name: "spiegel", x0: 16.8, x1: 28.8, z0: -76.0, z1: -72.0, h: 3.2 },
  { name: "wirbel", x0: 28.8, x1: 38.8, z0: -76.4, z1: -71.6, h: 4.0 },
  { name: "spinnen", x0: 38.8, x1: 46.0, z0: -77.0, z1: -69.0, h: 4.4 },
  { name: "quetsch", x0: 40.6, x1: 44.2, z0: -69.0, z1: -64.0, h: 3.2 },
  { name: "gruft", x0: 31.0, x1: 46.0, z0: -64.0, z1: -57.6, h: 4.8 },
  { name: "falsch", x0: 21.6, x1: 31.0, z0: -64.0, z1: -57.6, h: 3.4 },
  { name: "schachtB", x0: 21.9, x1: 24.5, z0: -57.6, z1: -54.4, h: 6.06, schacht: true },
];
/** Die Aufzüge: Mitte, Maße der Bühne (b längs x, t längs z). */
export const AUFZUEGE = { A: { x: 14.8, z: -56.0, b: 2.3, t: 2.9 }, B: { x: 23.2, z: -56.0, b: 2.3, t: 2.9 } };
/** Wie weit die Räume unter der Erde reichen (für „ist die Kamera drin?“). */
export const UNTEN_HUELLE = {
  x0: Math.min(...RAEUME.map((q) => q.x0)),
  x1: Math.max(...RAEUME.map((q) => q.x1)),
  z0: Math.min(...RAEUME.map((q) => q.z0)),
  z1: Math.max(...RAEUME.map((q) => q.z1)),
};

/**
 * Die Kulissen, mit denen die Räume selbst erschrecken (Bild: scene/geisterbahn3d.js, Schrecks: scene/geisterSchreck3d.js):
 *   fenster: drei Fenster in der linken Wand des Fenstergangs (x = fenster.x0) — Mitte z, Breite, Brüstung und Sturz
 *     über dem Boden; dahinter ein Friedhof bei Nacht, gerechnet wie die Welten im Illusionswürfel (Blick durchs Glas)
 *   spiegel: drei Spiegel in der linken Wand des Spiegelsaals (z = spiegel.z0) — Mitte x, Breite, unten, oben
 *   wirbel: die drehende Röhre (Achse längs x bei z, Höhe y über dem Boden, Halbmesser r, von x0 bis x1, rad/s);
 *     brücke: so breit ist der Steg, auf dem das Gleis durch die Röhre läuft
 *   quetsch: die beweglichen Wände (ruhen 3 cm vor den Wänden des Gangs, rücken bis auf `eng` an die Gleismitte),
 *     die Decke sinkt um `decke`
 *   tuer: die Tür mit „AUSGANG“ in der Wand x = falsch.x0, genau vor dem Halt
 */
export const KULISSE = {
  fenster: [-60.8, -64.6, -68.4].map((z) => ({ z, breit: 2.4, unten: 0.85, oben: 2.65 })),
  spiegel: [19.6, 22.4, 25.2].map((x) => ({ x, breit: 2.2, unten: 0.2, oben: 2.75 })),
  wirbel: { z: -74.0, y: 1.45, r: 1.95, x0: 29.0, x1: 38.6, dreh: 0.9, bruecke: 1.9 },
  quetsch: { x: 42.4, eng: 1.08, decke: 0.5, z0: -68.7, z1: -64.6 },
  tuer: { x: 21.6, z: -61.8, breit: 1.7, hoch: 2.45 },
};

/** In welchem Raum liegt (x, z)? (mit rand Metern Abstand zur Wand) → Raum oder null */
export function raumBei(x, z, rand = 0) {
  return RAEUME.find((q) => x > q.x0 + rand && x < q.x1 - rand && z > q.z0 + rand && z < q.z1 - rand) || null;
}

/**
 * Öffnungen zwischen zwei Räumen: für jede Wand eines Raums die Stücke, an denen ein anderer Raum anliegt.
 * → [{ a, b (Namen), achse: "x" | "z", wert, von, bis, h (niedrigere Decke) }]
 */
export function oeffnungen() {
  const liste = [];
  for (let i = 0; i < RAEUME.length; i += 1) {
    for (let j = i + 1; j < RAEUME.length; j += 1) {
      const A = RAEUME[i];
      const B = RAEUME[j];
      const nah = (u, w) => Math.abs(u - w) < 1e-6;
      // senkrecht zu x (Wand bei x = wert, Stück in z)
      for (const [wa, wb] of [[A.x1, B.x0], [A.x0, B.x1]]) {
        if (!nah(wa, wb)) continue;
        const von = Math.max(A.z0, B.z0);
        const bis = Math.min(A.z1, B.z1);
        if (bis - von > 0.01) liste.push({ a: A.name, b: B.name, achse: "x", wert: wa, von, bis, h: Math.min(A.h, B.h) });
      }
      for (const [wa, wb] of [[A.z1, B.z0], [A.z0, B.z1]]) {
        if (!nah(wa, wb)) continue;
        const von = Math.max(A.x0, B.x0);
        const bis = Math.min(A.x1, B.x1);
        if (bis - von > 0.01) liste.push({ a: A.name, b: B.name, achse: "z", wert: wa, von, bis, h: Math.min(A.h, B.h) });
      }
    }
  }
  return liste;
}

let waendeListe = null;
/**
 * Die Wände der Katakomben: jede Kante jedes Raums ohne ihre Öffnungen. → [{ raum, achse ("x": Wand bei x = wert,
 * reicht in z von … bis; "z": umgekehrt), wert, von, bis, innen (+1: der Raum liegt auf der Seite größerer Werte) }]
 */
export function waende() {
  if (waendeListe) return waendeListe;
  const auf = oeffnungen();
  waendeListe = [];
  for (const q of RAEUME) {
    for (const [achse, wert, von, bis, innen] of [["x", q.x0, q.z0, q.z1, 1], ["x", q.x1, q.z0, q.z1, -1], ["z", q.z0, q.x0, q.x1, 1], ["z", q.z1, q.x0, q.x1, -1]]) {
      // Stücke abziehen, an denen ein anderer Raum anliegt
      let stuecke = [[von, bis]];
      for (const o of auf) {
        if (o.achse !== achse || Math.abs(o.wert - wert) > 1e-6 || (o.a !== q.name && o.b !== q.name)) continue;
        stuecke = stuecke.flatMap(([a, b]) => [[a, Math.min(b, o.von)], [Math.max(a, o.bis), b]]).filter(([a, b]) => b - a > 1e-6);
      }
      for (const [a, b] of stuecke) waendeListe.push({ raum: q.name, achse, wert, von: a, bis: b, innen });
    }
  }
  return waendeListe;
}

// ── Hindernisse oben (ohne Blob-Radius, wie die übrigen Hindernisse) ──────────────────────────────────────────────
/** Haus, Gleis vor dem Haus (dort fahren die Wagen) und Kartenhäuschen. */
export const GEISTER_HINDERNISSE = {
  rechtecke: [
    { x0: E.haus.x0, x1: E.haus.x1, z0: E.haus.z0, z1: E.haus.z1 },
    { x0: E.haus.x0, x1: E.haus.x1, z0: E.haus.z1, z1: E.steg.z0 },
    { x0: E.kasse.x0, x1: E.kasse.x1, z0: E.kasse.z0, z1: E.kasse.z1 },
  ],
};

/**
 * Wann gehört man in welchen Wagen? (Server: Backend/partykeller/geisterbahn.js platz — gleich rechnen.) fahrten: die
 * schon vergebenen [{ ab, leute }] → { ab, bis, ein, platz, wagen } oder null. ab: die nächste Abfahrt, die noch
 * mindestens `vorlauf` Sekunden entfernt ist und einen freien Platz hat; ein: ab dann sitzt man im Wagen (er steht am
 * Einstieg); bis: dann ist die Fahrt vorbei.
 */
export function geisterPlatz(fahrten, t) {
  const A = TAKT.abstand * 1000;
  const k0 = Math.ceil((t + TAKT.vorlauf * 1000) / A);
  for (let k = k0; k < k0 + TAKT.wagen; k += 1) {
    const ab = k * A;
    const f = fahrten.find((x) => x.ab === ab);
    const n = f ? f.leute.length : 0;
    if (n < TAKT.plaetze) return { ab, bis: ab + TAKT.fahrt * 1000, ein: Math.max(t, ab - STEH_S * 1000), platz: n, wagen: wagenFuer(ab) };
  }
  return null;
}

// ── Was nur aus der Zeit folgt: wo der Wagen bei tau steht, Schrecks, Aufzüge, Türen ─────────────────────────────
/** Lage des Wagens tau Sekunden nach seiner Abfahrt → { x, y, z, r, dreh } (wie wagenOrt in der Fahrt). */
export function ortBei(tau) {
  const st = standBei(tau);
  const p = streckeBei(st.s);
  return { x: p[0], y: p[1], z: p[2], r: p[3], dreh: st.dreh };
}

let zeiten = null;
/**
 * Wann jeder Schreck zuschlägt (Sekunden nach der Abfahrt). Bild (scene/geisterSchreck3d.js) und Ton (geisterKlang.js)
 * rechnen beide von hier aus, jeder Mitfahrende mit der Zeit seines Wagens: Aufbau davor, Schlag genau hier.
 *   sacken: der Aufzug A sackt ab (im Halt) · fensterGeist: ein Bettlaken-Geist fliegt über den Friedhof heran und
 *   bricht durchs dritte Fenster (im Rollen) · spiegelGeist: im Spiegel sitzt ein Gerippe im Wagen, dann greift es
 *   heraus (im Rollen) · spinne: die Spinne fällt vor dem Tunnelende herab (im Rollen) · fledermaus: ein Schwarm fliegt
 *   einem entgegen (im Rollen) · sense: der Sensenmann holt über den Wagen aus (im Rollen) · falsch: am falschen
 *   Ausgang geht das Licht aus, ein Kürbiskopf bricht durch die Tür (im Halt, aber erst nach gut vier Sekunden)
 *   finale: ein Geist fällt in der Ausgangstür von oben herab (im Rollen, schon im Licht)
 */
export function schreckZeiten() {
  if (zeiten) return zeiten;
  const M = fahrplan().marken;
  zeiten = {
    sacken: M.sacken + 1.4,
    fensterGeist: M.fensterGeist,
    spiegelGeist: M.spiegelGeist + 0.4,
    spinne: M.spinne + 0.25,
    fledermaus: M.fledermaus + 0.5,
    sense: M.sense + 0.2,
    falsch: M.falschHalt + 4.1,
    finale: M.finale + 0.1,
  };
  return zeiten;
}

/**
 * Halte ohne Schreck (Runde 73: „nicht immer anhalten, da es sonst zu einfach ist, die Jumpscares zu erwarten“) —
 * dort steigt der Herzschlag, aber es passiert nichts. → { name: [von, bis] } (Sekunden nach der Abfahrt)
 */
export function stilleHalte() {
  const M = fahrplan().marken;
  const dauer = (n) => STUECKE.find((st) => st.marke === n)?.halt || 0;
  return Object.fromEntries(["blitzHalt", "quetschHalt", "stillstand"].map((n) => [n, [M[n], M[n] + dauer(n)]]));
}

const glatt = (u) => {
  const k = Math.max(0, Math.min(1, u));
  return k * k * (3 - 2 * k);
};

let aufzugFenster = null;
/**
 * Höhe der Bühne eines Aufzugs (Oberkante, auf der die Schienen liegen) zur Serverzeit ms. A: steht oben, bis ein
 * Wagen darauf hält, fährt mit ihm hinab, wartet unten, bis er herunter ist, und kommt in 6 s zurück. B umgekehrt:
 * wartet unten. → { y, wagen (wer gerade darauf steht, sonst −1) }
 */
export function aufzugStand(name, ms) {
  if (!aufzugFenster) {
    const M = fahrplan().marken;
    // (4 s, bis der Wagen ganz von der Bühne gerollt ist: Bühne 2,9 m lang, Wagen 1,9 m, anfahren mit 0,6 m/s²)
    aufzugFenster = { A: { auf: M.aufzugA, ab: M.unten, rest: E.boden, weg: E.tief }, B: { auf: M.aufzugB, ab: M.oben, rest: E.tief, weg: E.boden } };
  }
  const F = aufzugFenster[name];
  const L = AUFZUEGE[name];
  for (let w = 0; w < TAKT.wagen; w += 1) {
    const o = wagenOrt(w, ms);
    if (o.phase !== "fahrt") continue;
    // (steht die Mitte des Wagens über der Bühne, trägt sie ihn — auch die letzten Zentimeter nach dem Halt unten)
    const drauf = Math.abs(o.x - L.x) < L.b / 2 && Math.abs(o.z - L.z) < L.t / 2;
    if (drauf && o.tau >= F.auf - 3 && o.tau <= F.ab + 4) return { y: o.y, wagen: w };
    const nach = o.tau - F.ab;
    if (nach > 0 && nach < 4) return { y: F.weg, wagen: -1 };
    if (nach >= 4 && nach < 10) return { y: F.weg + (F.rest - F.weg) * glatt((nach - 4) / 6), wagen: -1 };
  }
  return { y: F.rest, wagen: -1 };
}

let tuerFenster = null;
/**
 * Schwingtüren in der Fassade: der Wagen drückt die beiden Flügel auf (A nach innen, B nach außen), hinter ihm
 * schwingen sie gedämpft hin und her, bis sie wieder zu sind. → Winkel der Flügel (Bogenmaß, + = in Fahrtrichtung
 * geöffnet, 0 = zu) zur Serverzeit ms.
 */
export function tuerWinkel(name, ms) {
  if (!tuerFenster) {
    // wo die Strecke die Fassade (z = haus.z1) bei Tür A bzw. B schneidet, dann die Zeiten, zu denen die Mitte des
    // Wagens 1,4 m davor (die Nase stößt an) und 1,1 m dahinter (das Heck ist durch) ist
    const B = strecke();
    const P = fahrplan();
    const schnitt = (tx) => {
      for (let i = 1; i < B.pos.length; i += 1) {
        const a = B.pos[i - 1];
        const b = B.pos[i];
        if (Math.abs(a[0] - tx) < 0.5 && (a[2] - E.haus.z1) * (b[2] - E.haus.z1) <= 0 && Math.abs(a[1] - E.boden) < 0.01) return i * DS;
      }
      return 0;
    };
    const zeitBei = (s) => {
      for (let i = 1; i < P.s.length; i += 1) if (P.s[i] >= s) return P.t[i];
      return P.dauer;
    };
    tuerFenster = {};
    for (const [n, tx] of [["A", E.tuerA.x], ["B", E.tuerB.x]]) {
      const s = schnitt(tx);
      tuerFenster[n] = { auf: zeitBei(s - 1.7), zu: zeitBei(s + 1.1) };
    }
  }
  const F = tuerFenster[name];
  let w = 0;
  for (let k = 0; k < TAKT.wagen; k += 1) {
    const o = wagenOrt(k, ms);
    if (o.phase !== "fahrt" || o.tau < F.auf - 0.1 || o.tau > F.zu + 6) continue;
    if (o.tau < F.zu) w = 1.35 * glatt((o.tau - F.auf) / 0.4);
    else {
      const t = o.tau - F.zu;
      w = 1.35 * Math.exp(-1.6 * t) * Math.cos(3.3 * t);
    }
  }
  return w;
}
/** (Prüfstand und Test) die Zeiten, zu denen der Wagen an die Türen stößt und durch ist. */
export function tuerZeiten() {
  tuerWinkel("A", 0);
  return tuerFenster;
}
