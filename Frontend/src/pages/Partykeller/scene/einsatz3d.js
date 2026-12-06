// scene/einsatz3d.js — was man bei den Einsätzen SIEHT (Abläufe: ../einsatz.js): die Streifenwagen mit Blaulicht, die
// vier Polizisten (erst in Uniform mit Waffe, nach dem Enthüllen als Stripper an Stangen und in Käfigen) und die zwei
// Security-Leute, die jemanden hinaustragen. Die Gäste selbst lenkt saalSzene.js; von hier kommt nur, wo die getragene
// Person gerade ist.
//
// Die Figuren entstehen erst beim ersten Einsatz (eine Razzia kostet acht Figuren — beim Laden wäre das verschenkt).
// Keine Lampen: Blaulichter leuchten selbst, ihr Schein ist ein Sprite.
import * as THREE from "three";
import { createAvatar } from "../../Worldflip/scene/avatars.js";
import { normalizeSkin } from "../../Worldflip/skins.js";
import { baueTeile } from "./partyTeile.js";
import { baueWaffe, uniformAn } from "./uniform.js";
import { sauberTeile } from "../teile.js";
import { STANGE } from "../tanzen.js";
import { stangenStand, stangenTempo } from "../stangenTanz.js";
import { greifeStange, ladeStangenTanz, stangenHalter } from "./stangenTanz3d.js";
import { KAEFIG, KAEFIGE } from "../ebenen.js";
import { LOSE } from "../absturz.js";
import { EINSATZ_TUER, RAUSWURF_ZIEL, RAZZIA_KAMERA, RAZZIA_POLIZEI, RAZZIA_T, RAZZIA_WAGEN, SANI_LAUF, SANI_WEG, SECURITY_T, razziaPhase, zwischen } from "../einsatz.js";

const lerp = (a, b, p) => a + (b - a) * p;
const glatt = (p) => p * p * (3 - 2 * p);
const klemm = (p) => Math.max(0, Math.min(1, p));

/** Weicher runder Fleck für den Schein der Blaulichter. */
function scheinTextur() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  v.addColorStop(0, "rgba(255,255,255,1)");
  v.addColorStop(0.35, "rgba(255,255,255,0.45)");
  v.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = v;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Punkt auf einem Linienzug beim Anteil p (nach Länge, gleich schnell) → { x, z, r } (r: Blick in Laufrichtung). */
function aufWeg(punkte, p) {
  const stuecke = [];
  let ges = 0;
  for (let i = 1; i < punkte.length; i += 1) {
    const l = Math.hypot(punkte[i].x - punkte[i - 1].x, punkte[i].z - punkte[i - 1].z);
    stuecke.push(l);
    ges += l;
  }
  let rest = klemm(p) * ges;
  for (let i = 0; i < stuecke.length; i += 1) {
    const a = punkte[i];
    const b = punkte[i + 1];
    if (rest <= stuecke[i] || i === stuecke.length - 1) {
      const q = stuecke[i] > 0 ? klemm(rest / stuecke[i]) : 1;
      return { x: lerp(a.x, b.x, q), z: lerp(a.z, b.z, q), r: Math.atan2(b.x - a.x, b.z - a.z) };
    }
    rest -= stuecke[i];
  }
  const z = punkte[punkte.length - 1];
  return { x: z.x, z: z.z, r: 0 };
}

/**
 * @param {{ scene: THREE.Scene, groesse: number, fuss: number, onKonfetti?: (x, y, z) => void }} o
 *   groesse/fuss: Maßstab und Halterhöhe der Figuren (wie in saalSzene.js); onKonfetti: Konfetti beim Enthüllen
 */
export function baueEinsatz({ scene, groesse, fuss, onKonfetti, streamer = false }) {
  const weg = [];
  const scheinTex = scheinTextur();
  weg.push(scheinTex);
  const gruppe = new THREE.Group();
  scene.add(gruppe);

  // ── Figuren (erst beim ersten Einsatz gebaut) ──
  function figur(id, skin, gross = 1) {
    const av = createAvatar(id, normalizeSkin(skin, id));
    const holder = new THREE.Group();
    holder.scale.setScalar(groesse * gross);
    holder.add(av.group);
    av.group.position.y = -fuss / groesse;
    holder.visible = false;
    gruppe.add(holder);
    return { av, holder, gross };
  }
  let polizei = null; // [{ pz, uniform, stripper, kleid, teile, waffe }] — die Truppe des laufenden Einsatzes
  // je Art eine eigene Truppe (seit 29.11.2026: Polizei, Feuerwehr, Sanitäter), gebaut beim ersten Einsatz dieser Art
  const truppen = {};
  let einsatzArt = "polizei";
  // Farben der Figuren je Art: Kopf und Hände (die Uniform deckt den Körper); Sanitäter ohne Outfit — die Ärmel des
  // Ninja-Outfits wären schwarz zu Weiß
  const TRUPPE_SKIN = { polizei: { c: 7, o: 9 }, feuerwehr: { c: 0, o: 9 }, sanitaeter: { c: 1, o: 0 } };
  let security = null; // [figur, figur]
  const LEER = sauberTeile(null);
  // Streamer-Modus (eigene Einstellung, saalSzene.js setStreamer): Die Schwestern ziehen sich dann ohne Brust aus
  // (Nutzer 30.11.2026: „Man sieht die Nippel bei den Stripperinnen trotz Streamer-Modus“). Ändert man ihn, werden
  // ihre Teile neu gebaut (setStreamer).
  let zahm = !!streamer;
  const stripperSatz = (frau, i, haare) => ({ ...LEER, waesche: i % 2 ? 1 : 2, brille: frau ? 0 : 2, ...(frau ? { haare, brust: zahm ? 0 : 1 } : {}) });
  function polizeiBauen(art = "polizei") {
    // die Truppe einer anderen Art ausblenden (sie bleibt gebaut für den nächsten Einsatz ihrer Art)
    for (const t of Object.values(truppen)) {
      if (t === truppen[art]) continue;
      for (const p of t) {
        p.uniform.holder.visible = false;
        p.stripper.holder.visible = false;
      }
    }
    einsatzArt = art;
    if (truppen[art]) {
      polizei = truppen[art];
      return;
    }
    const s = TRUPPE_SKIN[art] || TRUPPE_SKIN.polizei;
    polizei = truppen[art] = RAZZIA_POLIZEI.map((pz, i) => {
      // in Uniform (scene/uniform.js): grimmig; bei Polizei und Feuerwehr Ärmel, Hosenbeine und Schuhe dunkel (Outfit
      // „Ninja“ — sein Kopfteil blendet die Uniform aus). Als Stripper: dieselbe Figur ohne alles, mit Sternaugen —
      // Mütze, Helm oder Haube bleibt.
      const basis = art === "polizei" ? 9100 : art === "feuerwehr" ? 9200 : 9300;
      // Krankenschwestern: Frauen — lange Haare (je eine andere Farbe), ausgezogen mit Brust (Nutzer 29.11.2026, abends)
      const frau = art === "sanitaeter";
      const haare = frau ? [1, 2, 4, 5][i] : 0;
      const uniform = figur(basis + i, { c: s.c, h: 0, f: frau ? 13 : 3, m: 0, o: s.o, a: 0 });
      const kleid = uniformAn(uniform.av, { art });
      const uniformTeile = frau ? baueTeile(uniform.av, { ...LEER, haare }, basis + i, {}) : null;
      const stripper = figur(basis + 10 + i, { c: s.c, h: 0, f: 13, m: 0, o: 0, a: 0 });
      const muetze = uniformAn(stripper.av, { nurMuetze: true, art });
      const teile = baueTeile(stripper.av, stripperSatz(frau, i, haare), basis + 10 + i, {});
      return { pz, uniform, stripper, kleid, muetze, teile, uniformTeile, frau, haare, basis, waffe: baueWaffe(uniform.av.hands[0], art) };
    });
  }
  // Wagen je Art: Polizei weiß mit blauem Streifen; Feuerwehr rot mit weißem Streifen und Leiter auf dem Dach;
  // Krankenwagen weiß mit rotem Streifen und rotem Kreuz an den Seiten. Umgefärbt wird an den Materialien der Wagen.
  const WAGEN_FARBEN = {
    polizei: { lack: "#eef1f6", lackGlanz: "#3a3f4a", streifen: "#1d4fd6", streifenGlanz: "#0b2266" },
    feuerwehr: { lack: "#c8241c", lackGlanz: "#4a0806", streifen: "#f2f4f7", streifenGlanz: "#6a6e76" },
    sanitaeter: { lack: "#f4f6f8", lackGlanz: "#4a4f58", streifen: "#e2321f", streifenGlanz: "#5a0a06" },
  };
  function wagenFaerben(art) {
    const f = WAGEN_FARBEN[art] || WAGEN_FARBEN.polizei;
    weissM.color.set(f.lack);
    weissM.emissive.set(f.lackGlanz);
    blauM.color.set(f.streifen);
    blauM.emissive.set(f.streifenGlanz);
    for (const w of wagen) {
      w.leiter.visible = art === "feuerwehr";
      w.kreuz.visible = art === "sanitaeter";
    }
  }
  function securityBauen() {
    if (security) return;
    security = [0, 1].map((i) => figur(9120 + i, { c: 12, h: 0, f: 1, m: 0, o: 1, a: 0 }, 1.12));
  }

  // ── Streifenwagen: weiß mit blauem Streifen, Lichtleiste mit Blau und Rot, die abwechselnd blitzen ──
  const weissM = new THREE.MeshStandardMaterial({ color: "#eef1f6", roughness: 0.35, metalness: 0.25, emissive: "#3a3f4a", emissiveIntensity: 0.4 });
  const blauM = new THREE.MeshStandardMaterial({ color: "#1d4fd6", roughness: 0.4, emissive: "#0b2266", emissiveIntensity: 0.6 });
  const glasM = new THREE.MeshStandardMaterial({ color: "#11161f", roughness: 0.2, metalness: 0.6 });
  const reifenM = new THREE.MeshStandardMaterial({ color: "#0c0c10", roughness: 0.9 });
  const lampeBlau = new THREE.MeshBasicMaterial({ color: "#3d7bff", toneMapped: false });
  const lampeRot = new THREE.MeshBasicMaterial({ color: "#ff2a3a", toneMapped: false });
  const scheinBlau = new THREE.SpriteMaterial({ map: scheinTex, color: "#3d7bff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const scheinRot = new THREE.SpriteMaterial({ map: scheinTex, color: "#ff2a3a", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const leisteM = new THREE.MeshStandardMaterial({ color: "#1a1b20", roughness: 0.5 });
  const silberLeiter = new THREE.MeshStandardMaterial({ color: "#c9ced8", metalness: 0.8, roughness: 0.3, emissive: "#4a4f58", emissiveIntensity: 0.4 });
  const kreuzRot = new THREE.MeshBasicMaterial({ color: "#e2321f", toneMapped: false });
  weg.push(silberLeiter, kreuzRot);
  weg.push(weissM, blauM, glasM, reifenM, lampeBlau, lampeRot, scheinBlau, scheinRot, leisteM);
  const box = (w, h, d, m, x, y, z, g) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    weg.push(geo);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const wagen = RAZZIA_WAGEN.map(() => {
    const g = new THREE.Group();
    g.visible = false;
    box(4.4, 0.62, 1.84, weissM, 0, 0.62, 0, g);
    for (const s of [-1, 1]) box(4.0, 0.16, 0.02, blauM, 0, 0.66, s * 0.93, g); // Streifen 1 cm vor der Flanke
    box(2.3, 0.58, 1.64, glasM, -0.15, 1.22, 0, g);
    box(2.4, 0.06, 1.72, weissM, -0.15, 1.54, 0, g);
    box(0.36, 0.12, 1.3, leisteM, -0.15, 1.63, 0, g);
    const lampen = [box(0.3, 0.12, 0.5, lampeBlau, -0.15, 1.7, -0.36, g), box(0.3, 0.12, 0.5, lampeRot, -0.15, 1.7, 0.36, g)];
    for (const [dx, dz] of [[-1.4, -0.92], [1.4, -0.92], [-1.4, 0.92], [1.4, 0.92]]) {
      const geo = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14);
      weg.push(geo);
      const rad = new THREE.Mesh(geo, reifenM);
      rad.position.set(dx, 0.2, dz);
      rad.rotation.x = Math.PI / 2;
      g.add(rad);
    }
    // Leiter auf dem Dach (Feuerwehr) und rotes Kreuz an beiden Seiten (Krankenwagen) — je nach Art sichtbar
    const leiter = new THREE.Group();
    leiter.visible = false;
    g.add(leiter);
    for (const s of [-1, 1]) box(4.2, 0.07, 0.07, silberLeiter, 0.2, 1.8, s * 0.32, leiter);
    for (let i = 0; i < 11; i += 1) box(0.05, 0.05, 0.6, silberLeiter, -1.8 + i * 0.4, 1.8, 0, leiter);
    const kreuz = new THREE.Group();
    kreuz.visible = false;
    g.add(kreuz);
    for (const s of [-1, 1]) {
      box(0.18, 0.5, 0.02, kreuzRot, 1.2, 0.95, s * 0.935, kreuz);
      box(0.5, 0.18, 0.02, kreuzRot, 1.2, 0.95, s * 0.937, kreuz);
    }
    const sb = new THREE.Sprite(scheinBlau);
    sb.position.set(-0.15, 1.75, -0.4);
    sb.scale.setScalar(5);
    const sr = new THREE.Sprite(scheinRot);
    sr.position.set(-0.15, 1.75, 0.4);
    sr.scale.setScalar(5);
    g.add(sb, sr);
    gruppe.add(g);
    return { g, lampen, leiter, kreuz };
  });
  // ── Feuer am Sofa (Geheimnis: Kippe am Sofa, bis die Feuerwehr hereinstürmt): Flammen und ein warmer Schein ──
  const feuerG = new THREE.Group();
  feuerG.visible = false;
  gruppe.add(feuerG);
  const flammen = ["#ff5a1a", "#ff8a1f", "#ffb52e", "#ffd86a", "#ff7a1f", "#ffa21f"].map((farbe, i) => {
    const m = new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
    const geo = new THREE.ConeGeometry(0.32 - (i % 3) * 0.06, 1.2 - (i % 3) * 0.2, 8);
    weg.push(m, geo);
    const f = new THREE.Mesh(geo, m);
    feuerG.add(f);
    return { f, w: (i / 6) * Math.PI * 2, r: i < 3 ? 0.25 : 0.55 };
  });
  const feuerSchein = new THREE.Sprite(new THREE.SpriteMaterial({ map: scheinTex, color: "#ff7a1f", transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  weg.push(feuerSchein.material);
  feuerSchein.scale.setScalar(5);
  feuerSchein.position.y = 1.0;
  feuerG.add(feuerSchein);
  let feuer = null; // { x, z, ab } — Uhr der Szene beim Ausbruch
  // Eigene Abläufe (Nutzer 29.11.2026, abends: „Krankenschwester und Feuerwehr eigene Sequenzen“): Die Feuerwehr läuft
  // zum Feuer und löscht, die Schwestern laufen zu der Person, die umgekippt ist, knien sich hin, eine gibt die Spritze —
  // dann steht sie wieder auf. Danach wie bei der Razzia: ausziehen, Stangen und Käfige. Zeiten wie die Razzia (RAZZIA_T).
  let einsatzZiel = null; // { x, z }: Feuer bzw. die umgekippte Person
  let patient = null; // { id, ab (Uhr der Szene), ziel } — liegt, bis die Spritze wirkt
  // wen der laufende Krankenwagen-Einsatz holt — bleibt bis zum nächsten Einsatz (patient ist nach der Spritze weg)
  let einsatzPatient = null;
  /** Wo Truppenmitglied i beim Einsatz steht (vor dem Ausziehen) und wohin es schaut. */
  function standVon(i) {
    const pz = RAZZIA_POLIZEI[i];
    const z0 = einsatzZiel;
    if (einsatzArt === "feuerwehr" && z0) {
      // vor dem Feuer im Halbkreis (das Sofa steht an der linken Wand: die Leute stehen rechts davon, Blick nach −x)
      const x = z0.x + 2.7 + (i % 2) * 0.5;
      const z = z0.z + (i - 1.5) * 1.15;
      return { x, z, r: Math.atan2(z0.x - x, z0.z - z) };
    }
    if (einsatzArt === "sanitaeter" && z0) {
      // im Kreis um die Person, Blick zu ihr — schräg vor und hinter ihr, so dass gerade vor und gerade hinter ihr frei
      // bleibt (dort steht die Kamera der Person, wenn sie aufsteht). Der Kreis dreht sich deshalb mit ihrem Blick
      // (../absturz.js LOSE.blick; mit Blick −0,78 kniete sonst eine Schwester genau in der Kamera).
      const w = (i / 4) * Math.PI * 2 + Math.PI / 4 - LOSE.blick;
      const x = z0.x + Math.cos(w) * 1.05;
      const z = z0.z + Math.sin(w) * 1.05;
      return { x, z, r: Math.atan2(z0.x - x, z0.z - z) };
    }
    return { x: pz.stand.x, z: pz.stand.z, r: Math.PI };
  }
  // Wasserstrahlen der Feuerwehr: je Strahl 36 Tropfen auf einem Bogen vom Strahlrohr ins Feuer (ein Zeichenaufruf)
  const TROPFEN = 36;
  const strahlGeo = new THREE.BufferGeometry();
  strahlGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(4 * TROPFEN * 3), 3));
  const strahlMat = new THREE.PointsMaterial({ color: "#bfe8ff", size: 0.16, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, map: scheinTex });
  weg.push(strahlGeo, strahlMat);
  const strahlen = new THREE.Points(strahlGeo, strahlMat);
  strahlen.frustumCulled = false;
  strahlen.visible = false;
  gruppe.add(strahlen);
  const strahlVon = new THREE.Vector3();

  let razziaAb = null; // Uhr der Szene beim Start
  const kamPos = new THREE.Vector3();
  const kamZiel = new THREE.Vector3();
  let secur = null; // { an, ab, ort }
  let konfettiGezeigt = false;

  function setzeFigur(f, x, y, z, r, bewegung, opts) {
    f.holder.visible = true;
    f.holder.position.set(x, fuss + y, z);
    f.holder.rotation.set(0, r, 0);
    f.av.bewegung(bewegung, opts);
  }

  /**
   * Jedes Bild. takt/bpm: Schlag der Musik (oder null); → { blau: 0 | 1 Blaulicht gerade an, blink: welche Farbe,
   *   getragen: { id, x, y, z, liegt } | null (die Person, die gerade getragen wird oder fliegt), landung: id | null
   *   (in diesem Bild auf der Straße gelandet) }
   */
  function update(dt, time, { takt = null, bpm = 0 } = {}) {
    const aus = { blau: 0, blink: 0, getragen: null, landung: null };
    // ── Feuer: brennt, bis die Feuerwehr hereinstürmt (höchstens 40 s), flackert, wird zuletzt kleiner ──
    if (feuer) {
      const s = time - feuer.ab;
      // (gelöscht wird, sobald die Feuerwehr am Feuer steht: im Abschnitt „haende“ — dort heißt er „löschen“)
      const loesch = razziaAb !== null && einsatzArt === "feuerwehr" ? time - razziaAb - RAZZIA_T.haende[0] : -1;
      const gross = s < 0 ? 0 : Math.min(1, s / 2.5) * (loesch > 0 ? Math.max(0, 1 - loesch / 5.5) : 1);
      if (gross <= 0 && (loesch > 5.5 || s > 60)) feuer = null;
      feuerG.visible = !!feuer && gross > 0;
      if (feuerG.visible) {
        feuerG.position.set(feuer.x, 0.5, feuer.z);
        flammen.forEach(({ f, w, r }, i) => {
          const fl = 0.75 + 0.25 * Math.sin(time * (9 + i) + i * 1.7);
          f.position.set(Math.cos(w + time * 0.3) * r, 0.45 * fl * gross, Math.sin(w + time * 0.3) * r);
          f.scale.set(gross, fl * gross, gross);
        });
        feuerSchein.material.opacity = 0.75 * gross * (0.85 + 0.15 * Math.sin(time * 13));
      }
    }
    // ── Razzia ──
    const sek = razziaAb === null ? -1 : time - razziaAb;
    const phase = razziaPhase(sek);
    // (nur wenn er vorbei ist — nicht, solange die Startzeit noch ein paar Millisekunden in der Zukunft liegt: Der
    // Uhrenabgleich mit dem Server lässt sie manchmal so ankommen, und der Einsatz war dann im ersten Bild schon „vorbei“)
    if (razziaAb !== null && !phase && sek > 0) {
      razziaAb = null;
      for (const w of wagen) w.g.visible = false;
      for (const p of polizei || []) {
        p.uniform.holder.visible = false;
        p.stripper.holder.visible = false;
      }
    }
    if (phase) {
      const T = RAZZIA_T;
      const blink = Math.floor(time * 6) % 2;
      aus.blink = blink;
      aus.blau = sek < T.enthuellen[0] ? 1 : 0;
      // Wagen: fahren von links heran, stehen, fahren nach rechts davon
      wagen.forEach((w, i) => {
        const halt = RAZZIA_WAGEN[i];
        let x = halt.x;
        // (sie stehen nach 4 s — dann steigen die Polizisten aus, noch in der Zwischensequenz)
        if (sek < T.anfahrt[1]) x = lerp(halt.x - 40, halt.x, 1 - Math.pow(1 - klemm(sek / 4), 3));
        else if (sek > T.abgang[0] + 3.5) x = halt.x + Math.pow(klemm((sek - T.abgang[0] - 3.5) / 3.5), 2) * 50;
        w.g.visible = true;
        w.g.position.set(x, 0, halt.z);
        const an = sek < T.tanzen[0] || sek > T.abgang[0];
        w.lampen[0].visible = an && blink === 0;
        w.lampen[1].visible = an && blink === 1;
        scheinBlau.opacity = an && blink === 0 ? 0.85 : 0;
        scheinRot.opacity = an && blink === 1 ? 0.85 : 0;
      });
      // Polizisten
      if (polizei) {
        polizei.forEach((p, i) => {
          const pz = p.pz;
          const halt = RAZZIA_WAGEN[pz.wagen];
          const ausWagen = { x: halt.x + (i % 2 ? 0.9 : -0.9), z: halt.z - 1.4 };
          const zurReihe = [ausWagen, { x: ausWagen.x, z: 20.6 }, pz.reihe];
          const st = standVon(i);
          // (die Schwestern am Rand der Tanzfläche entlang zur gestürzten Person — ../einsatz.js SANI_WEG)
          const sani = einsatzArt === "sanitaeter";
          const rein = [pz.reihe, EINSATZ_TUER.aussen, EINSATZ_TUER.innen, ...(sani ? SANI_WEG : []), st];
          const laufBis = T.sturm[1] + (sani ? SANI_LAUF : 0);
          // (an der Stange: dorthin, wo die Kür beginnt — scene/stangenTanz3d.js)
          const anStange = pz.buehne.art === "stange";
          const stangeX = (pz.buehne.nr ? -1 : 1) * STANGE.x;
          const buehne = anStange ? stangenHalter(stangenStand(0), stangeX, STANGE.z, !!pz.buehne.nr, groesse * p.stripper.gross) : { x: KAEFIGE[pz.buehne.nr].x, z: KAEFIGE[pz.buehne.nr].z };
          // aussteigen, wenn der Wagen steht (in der Zwischensequenz), bis zum Enthüllen in Uniform
          const aussteigen = T.anfahrt[1] - 2.5;
          const uniformDa = sek >= aussteigen && sek < T.enthuellen[0];
          p.uniform.holder.visible = uniformDa;
          // (das Strahlrohr trägt die Feuerwehr von Anfang an, die Spritze erst die Schwester, die sie gibt)
          p.waffe.visible = uniformDa && (einsatzArt === "feuerwehr" ? true : einsatzArt === "sanitaeter" ? i === 1 && sek >= T.haende[0] : sek >= T.sturm[0]);
          p.kleid.griff.visible = !p.waffe.visible;
          p.stripper.holder.visible = sek >= T.enthuellen[0] && sek < T.abgang[1] - 3.6;
          // (die Waffe steckt bis zum Stürmen im Holster: dessen Griff ist dann zu sehen)
          if (sek < T.anfahrt[1] && uniformDa) {
            // aus dem Wagen vor die Tür, in einer Reihe aufstellen
            const q = klemm((sek - aussteigen - i * 0.15) / 2.1);
            const o = aufWeg(zurReihe, glatt(q));
            setzeFigur(p.uniform, o.x, 0, o.z, q >= 1 ? Math.PI : o.r, q >= 1 ? "idle" : "jog", { tempo: 1.3 });
          } else if (sek >= T.sammeln[0] && sek < T.sammeln[1]) {
            // warten vor der Tür, zur Tür gewandt, während drinnen alle nach vorn laufen
            setzeFigur(p.uniform, pz.reihe.x, 0, pz.reihe.z, Math.PI, "idle");
          } else if (sek >= T.sturm[0] && sek < laufBis) {
            // stürmen: im Laufschritt hinein (versetzt, damit nicht alle zugleich durch die Tür drängen), die Waffe vor sich
            const q = klemm((sek - T.sturm[0] - i * 0.12) / (laufBis - T.sturm[0] - 0.4));
            const o = aufWeg(rein, glatt(q));
            setzeFigur(p.uniform, o.x, 0, o.z, q >= 1 ? st.r : o.r, q >= 1 ? "idle" : "jog", { tempo: 1.6 });
            p.uniform.av.hands[0].position.set(-0.3, 1.35, 0.85);
          } else if (uniformDa && einsatzArt === "feuerwehr") {
            // löschen: am Feuer, das Strahlrohr vor sich, leicht hin und her schwenkend
            setzeFigur(p.uniform, st.x, 0, st.z, st.r + Math.sin(time * 1.3 + i) * 0.12, "idle");
            p.uniform.av.hands[0].position.set(-0.22, 1.4, 1.0);
          } else if (uniformDa && einsatzArt === "sanitaeter") {
            // um die Person herum: zwei knien (0, 2), eine gibt die Spritze (1: Hand hoch, dann hinunter), eine schaut zu
            const s2 = sek - T.haende[0];
            const kniet = i === 0 || i === 2;
            setzeFigur(p.uniform, st.x, kniet ? -0.32 : 0, st.z, st.r, kniet ? "sit" : "idle");
            if (i === 1) {
              const stich = klemm((s2 - 2.2) / 0.6);
              p.uniform.av.hands[0].position.set(-0.2, lerp(2.1, 1.0, glatt(stich)), lerp(0.55, 1.05, glatt(stich)));
            }
          } else if (uniformDa) {
            // Hände hoch! — die Waffe auf die Gäste gerichtet (sie stehen vor der Tanzfläche, also Richtung −z)
            setzeFigur(p.uniform, pz.stand.x, 0, pz.stand.z, Math.PI + Math.sin(time * 0.7 + i) * 0.25, "idle");
            p.uniform.av.hands[0].position.set(-0.25, 1.5, 0.95);
          }
          if (!uniformDa || (sek < T.sturm[0] && einsatzArt !== "feuerwehr")) p.uniform.av.hands[0].position.set(-0.5, 0.98, 0.5);
          if (p.stripper.holder.visible) {
            const s = sek - T.enthuellen[0];
            const tanzAb = T.enthuellen[1] + 1.4;
            if (sek < T.enthuellen[0] + 0.8) {
              // Uniform weg: Drehung mit Hüpfer, Konfetti
              const q = s / 0.8;
              setzeFigur(p.stripper, st.x, Math.sin(q * Math.PI) * 0.6, st.z, q * Math.PI * 2, "idle");
            } else if (sek < tanzAb) {
              // zur Stange bzw. in den Käfig
              if (anStange) ladeStangenTanz();
              p.stangeZaehl = 0;
              p.stangeLetzt = null;
              const q = glatt(klemm((sek - T.enthuellen[0] - 0.8) / (tanzAb - T.enthuellen[0] - 0.8)));
              const o = aufWeg([st, buehne], q);
              const hoch = pz.buehne.art === "kaefig" && q > 0.92 ? KAEFIG.hoch * klemm((q - 0.92) / 0.08) : 0;
              setzeFigur(p.stripper, o.x, hoch, o.z, o.r, "jog", { tempo: 1.4 });
            } else if (sek < T.abgang[0]) {
              // tanzen: an der Stange die Kür (wie die Gäste — ../stangenTanz.js; beide Stangen zugleich, gespiegelt),
              // im Käfig auf dem Podest
              if (anStange) {
                p.stangeZaehl = (p.stangeZaehl || 0) + dt * stangenTempo(bpm, takt !== null);
                const stand = stangenStand(p.stangeZaehl);
                const h = stangenHalter(stand, stangeX, STANGE.z, !!pz.buehne.nr, groesse * p.stripper.gross);
                setzeFigur(p.stripper, h.x, STANGE.podestH + h.hoch, h.z, h.r, h.clip, { fade: 0, takt: stand.b });
                greifeStange(p.stripper.av, p.stripper.holder, stand, stangeX, STANGE.z, !!pz.buehne.nr, STANGE.podestH + h.hoch);
                p.stangeLetzt = { x: h.x, z: h.z, hoch: STANGE.podestH + h.hoch };
              } else setzeFigur(p.stripper, buehne.x, KAEFIG.hoch, buehne.z, 0, i % 2 ? "twerk" : "shuffle", { fade: 0.3, bpm: takt === null ? 0 : bpm, takt: takt === null ? null : takt + i });
            } else {
              // abgehen: zurück zu den Wagen (wer gerade oben an der Stange hing, rutscht erst hinunter)
              const von = p.stangeLetzt || buehne;
              const runter = von.hoch ? von.hoch * (1 - glatt(klemm((sek - T.abgang[0]) / 0.6))) : 0;
              const warte = von.hoch ? 0.5 : 0;
              const q = klemm((sek - T.abgang[0] - warte) / (3.4 - warte));
              // die Hände lassen die Stange los (sonst blieben die Arme dorthin ausgestreckt)
              p.stripper.av.hands[0].position.set(-0.5, 0.98, 0.5);
              p.stripper.av.hands[1].position.set(0.5, 0.98, 0.5);
              const o = aufWeg([von, EINSATZ_TUER.innen, EINSATZ_TUER.aussen, { x: ausWagen.x, z: 20.6 }, ausWagen], q);
              setzeFigur(p.stripper, o.x, runter, o.z, o.r, runter > 0.02 ? "idle" : "jog", { tempo: 1.3 });
            }
          }
          if (p.uniform.holder.visible) {
            p.uniform.av.update(time, dt);
            p.uniformTeile?.update?.(time, dt, { kick: 0, geht: false });
          }
          // (erst die Figur, dann ihre Teile — wie im Saal: sonst lagen Haare und Schmuck ein Bild hinter dem Körper und
          // die langen Haare stachen beim Tanzen in ihn hinein, Runde 70)
          if (p.stripper.holder.visible) {
            p.stripper.av.update(time, dt);
            p.teile.update?.(time, dt, { kick: 0, geht: true, tanzt: true, twerk: false });
          }
        });
        if (sek >= T.enthuellen[0] && !konfettiGezeigt) {
          konfettiGezeigt = true;
          polizei.forEach((p, i) => {
            const st = standVon(i);
            onKonfetti?.(st.x, 2.2, st.z);
          });
        }
      }
    }

    // Wasserstrahlen: vom Strahlrohr (Hand vorn, gut 1,4 m über dem Boden) im Bogen ins Feuer
    const loeschtJetzt = phase === "haende" && einsatzArt === "feuerwehr" && polizei && einsatzZiel;
    strahlen.visible = !!loeschtJetzt;
    if (loeschtJetzt) {
      const pos = strahlGeo.attributes.position.array;
      polizei.forEach((p, i) => {
        const h = p.uniform.holder;
        strahlVon.set(Math.sin(h.rotation.y) * 0.85, 1.55, Math.cos(h.rotation.y) * 0.85).add(h.position);
        const zx = einsatzZiel.x + Math.sin(i * 2.1) * 0.25;
        const zz = einsatzZiel.z + Math.cos(i * 1.7) * 0.25;
        for (let k = 0; k < TROPFEN; k += 1) {
          const u = (time * 1.6 + k / TROPFEN) % 1;
          const o = (i * TROPFEN + k) * 3;
          pos[o] = lerp(strahlVon.x, zx, u);
          pos[o + 1] = lerp(strahlVon.y, 0.7, u) + Math.sin(u * Math.PI) * 0.9;
          pos[o + 2] = lerp(strahlVon.z, zz, u);
        }
      });
      strahlGeo.attributes.position.needsUpdate = true;
    }

    // ── Security ──
    if (secur && security) {
      const s = time - secur.ab;
      const T = SECURITY_T;
      if (s > T.ende + 0.6) {
        secur = null;
        for (const f of security) f.holder.visible = false;
      } else {
        const ziel = secur.ort;
        const seiten = [-0.75, 0.75];
        // (Geheimnis seit 27.11.2026) Wer voll gefressen ist, wird nicht getragen, sondern als Kugel hinausgerollt: Die
        // beiden schieben ihn von hinten durch die Tür und geben ihm draußen einen Tritt, dass er die Straße hinunterrollt.
        if (secur.rollen) {
          rollenSchritt(s, ziel, aus, time, dt);
          return aus;
        }
        security.forEach((f, i) => {
          const neben = { x: ziel.x + seiten[i], z: ziel.z };
          const tuer = { x: EINSATZ_TUER.innen.x + seiten[i] * 0.6, z: EINSATZ_TUER.innen.z };
          const draussen = { x: EINSATZ_TUER.aussen.x + seiten[i] * 0.6, z: EINSATZ_TUER.aussen.z };
          if (s < T.hin[1]) {
            const o = aufWeg([tuer, neben], glatt(klemm(s / T.hin[1])));
            setzeFigur(f, o.x, 0, o.z, o.r, s < T.hin[1] - 0.2 ? "jog" : "idle", { tempo: 1.3 });
          } else if (s < T.packen[1]) setzeFigur(f, neben.x, 0, neben.z, i ? -Math.PI / 2 : Math.PI / 2, "idle");
          else if (s < T.raus[1]) {
            const o = aufWeg([neben, tuer, draussen], glatt(klemm((s - T.raus[0]) / (T.raus[1] - T.raus[0]))));
            setzeFigur(f, o.x, 0, o.z, o.r, "jog", { tempo: 1.1 });
          } else setzeFigur(f, draussen.x, 0, draussen.z, 0, "idle");
          // die Hände greifen zu, sobald gepackt wird
          const greift = s >= T.packen[0] && s < T.raus[1];
          f.av.hands[i ? 1 : 0].position.set(i ? 0.3 : -0.3, greift ? 1.45 : 0.98, greift ? 0.7 : 0.5);
          f.av.update(time, dt);
        });
        // die getragene Person: zwischen den beiden, flach auf ihren Händen; dann der Wurf auf die Straße
        if (s >= T.packen[0] && s < T.raus[1]) {
          let o;
          if (s < T.packen[1]) o = { x: ziel.x, z: ziel.z, r: 0 };
          else o = aufWeg([ziel, EINSATZ_TUER.innen, EINSATZ_TUER.aussen], glatt(klemm((s - T.raus[0]) / (T.raus[1] - T.raus[0]))));
          const hebt = klemm((s - T.packen[0]) / (T.packen[1] - T.packen[0]));
          aus.getragen = { id: secur.an, x: o.x, y: 1.0 * hebt, z: o.z, r: o.r, liegt: hebt };
        } else if (s >= T.wurf[0] && s < T.wurf[1]) {
          const q = (s - T.wurf[0]) / (T.wurf[1] - T.wurf[0]);
          const o = zwischen(EINSATZ_TUER.aussen, RAUSWURF_ZIEL, q);
          aus.getragen = { id: secur.an, x: o.x, y: 1.0 + 4 * q * (1 - q) * 3.2 - q * 1.0, z: o.z, r: Math.atan2(RAUSWURF_ZIEL.x - EINSATZ_TUER.aussen.x, RAUSWURF_ZIEL.z - EINSATZ_TUER.aussen.z), liegt: 1, dreh: q * Math.PI * 2 };
        } else if (s >= T.wurf[1] && !secur.gelandet) {
          secur.gelandet = true;
          aus.landung = secur.an;
        }
      }
    }
    return aus;
  }

  /** Security rollt jemanden hinaus (s: Sekunden seit Start). Schreibt aus.getragen / aus.landung wie beim Tragen. */
  function rollenSchritt(s, ziel, aus, time, dt) {
    const T = SECURITY_T;
    const weg = [ziel, EINSATZ_TUER.innen, EINSATZ_TUER.aussen];
    const lang = Math.hypot(EINSATZ_TUER.innen.x - ziel.x, EINSATZ_TUER.innen.z - ziel.z) + Math.hypot(EINSATZ_TUER.aussen.x - EINSATZ_TUER.innen.x, EINSATZ_TUER.aussen.z - EINSATZ_TUER.innen.z);
    const raus = glatt(klemm((s - T.raus[0]) / (T.raus[1] - T.raus[0])));
    const kugel = s < T.raus[0] ? { ...ziel, r: Math.atan2(EINSATZ_TUER.innen.x - ziel.x, EINSATZ_TUER.innen.z - ziel.z) } : aufWeg(weg, raus);
    const KR = 0.9; // ungefährer Halbmesser der Kugel: so viel Drehung je Meter
    security.forEach((f, i) => {
      const quer = i ? 0.5 : -0.5;
      const hinter = (o, abst) => ({ x: o.x - Math.sin(o.r) * abst + Math.cos(o.r) * quer, z: o.z - Math.cos(o.r) * abst - Math.sin(o.r) * quer });
      const neben = { x: ziel.x + seiten2[i], z: ziel.z };
      if (s < T.hin[1]) {
        const o = aufWeg([{ x: EINSATZ_TUER.innen.x + seiten2[i] * 0.6, z: EINSATZ_TUER.innen.z }, neben, hinter({ ...ziel, r: kugel.r }, 1.6)], glatt(klemm(s / T.hin[1])));
        setzeFigur(f, o.x, 0, o.z, o.r, s < T.hin[1] - 0.2 ? "jog" : "idle", { tempo: 1.3 });
      } else if (s < T.raus[1]) {
        // hinter die Kugel treten und schieben (die Hände vorn auf Bauchhöhe)
        const h = hinter(kugel, s < T.raus[0] ? 1.0 + (1 - klemm((s - T.packen[0]) / (T.packen[1] - T.packen[0]))) * 0.6 : 1.25);
        setzeFigur(f, h.x, 0, h.z, kugel.r, s < T.raus[0] ? "idle" : "jog", { tempo: 1.2 });
      } else {
        // draußen: einer tritt zu, beide schauen hinterher
        const tuer = { x: EINSATZ_TUER.aussen.x + seiten2[i] * 0.6, z: EINSATZ_TUER.aussen.z - 0.6 };
        setzeFigur(f, tuer.x, 0, tuer.z, Math.atan2(RAUSWURF_ZIEL.x - tuer.x, RAUSWURF_ZIEL.z - tuer.z), "idle");
      }
      const schiebt = s >= T.packen[0] && s < T.raus[1];
      f.av.hands[i ? 1 : 0].position.set(i ? 0.32 : -0.32, schiebt ? 1.15 : 0.98, schiebt ? 0.75 : 0.5);
      f.av.hands[i ? 0 : 1].position.set(i ? -0.5 : 0.5, 0.98, 0.5);
      f.av.update(time, dt);
    });
    if (s >= T.packen[0] && s < T.raus[1]) {
      // erst wackelt die Kugel an Ort und Stelle (zusammenrollen), dann rollt sie zur Tür hinaus
      const wackel = s < T.raus[0] ? Math.sin((s - T.packen[0]) * 14) * 0.25 * klemm((s - T.packen[0]) / 0.3) : 0;
      aus.getragen = { id: secur.an, x: kugel.x, y: 0, z: kugel.z, r: kugel.r, liegt: 0, roll: (raus * lang) / KR + wackel };
    } else if (s >= T.wurf[0] && s < T.wurf[1]) {
      // der Tritt: schnell los, dann langsamer, ein paar Hüpfer auf dem Pflaster
      const q = (s - T.wurf[0]) / (T.wurf[1] - T.wurf[0]);
      const p = 1 - (1 - q) * (1 - q);
      const o = zwischen(EINSATZ_TUER.aussen, RAUSWURF_ZIEL, p);
      const strecke = Math.hypot(RAUSWURF_ZIEL.x - EINSATZ_TUER.aussen.x, RAUSWURF_ZIEL.z - EINSATZ_TUER.aussen.z);
      aus.getragen = { id: secur.an, x: o.x, y: Math.abs(Math.sin(q * Math.PI * 3)) * 0.5 * (1 - q), z: o.z, r: Math.atan2(RAUSWURF_ZIEL.x - EINSATZ_TUER.aussen.x, RAUSWURF_ZIEL.z - EINSATZ_TUER.aussen.z), liegt: 0, roll: lang / KR + (p * strecke) / KR };
    } else if (s >= T.wurf[1] && !secur.gelandet) {
      secur.gelandet = true;
      aus.landung = secur.an;
    }
  }
  const seiten2 = [-0.75, 0.75];

  return {
    update,
    /**
     * Einsatz ab jetzt (ab: Uhr der Szene beim Start — bei Spätkommern in der Vergangenheit); art: polizei (Razzia),
     * feuerwehr, sanitaeter — Ablauf gleich, Truppe und Wagen je Art.
     */
    /** Streamer-Modus an/aus: die Stripperinnen der Schwestern-Truppe mit bzw. ohne Brust (Teile neu bauen). */
    setStreamer(an) {
      if (zahm === !!an) return;
      zahm = !!an;
      for (const t of Object.values(truppen)) {
        t.forEach((p, i) => {
          if (!p.frau) return;
          p.teile?.dispose?.();
          p.teile = baueTeile(p.stripper.av, stripperSatz(true, i, p.haare), p.basis + 10 + i, {});
        });
      }
    },
    razzia(ab, art = "polizei", extra = {}) {
      polizeiBauen(art);
      wagenFaerben(art);
      einsatzZiel = extra.ziel && Number.isFinite(extra.ziel.x) ? { x: extra.ziel.x, z: extra.ziel.z } : feuer ? { x: feuer.x, z: feuer.z } : null;
      if (art === "sanitaeter" && Number.isInteger(extra.patient) && (!patient || patient.id !== extra.patient)) patient = { id: extra.patient, ab: ab - 5, ziel: einsatzZiel };
      einsatzPatient = art === "sanitaeter" && Number.isInteger(extra.patient) ? extra.patient : null;
      razziaAb = ab;
      konfettiGezeigt = false;
    },
    /** Security holt die Person an (stand bei ort, als gerufen wurde); ab: Uhr der Szene beim Start. */
    security(an, ab, ort, rollen = false) {
      securityBauen();
      secur = { an, ab, ort: { x: ort.x, z: ort.z }, gelandet: false, rollen };
    },
    /** Es brennt am Sofa bei (x, z) seit ab (Uhr der Szene) — bis die Feuerwehr da ist. */
    feuer(x, z, ab) {
      feuer = { x, z, ab };
    },
    /** Jemand ist umgekippt (Geheimnis Krankenwagen): liegt ab ab (Uhr der Szene) an ziel, bis die Spritze wirkt. */
    umgekippt(id, ab, ziel) {
      patient = { id, ab, ziel: ziel && Number.isFinite(ziel.x) ? { x: ziel.x, z: ziel.z } : null };
    },
    /**
     * Wer gerade umgekippt daliegt (id) oder null: vom Umkippen bis zur Spritze der Schwester (Mitte des Abschnitts
     * „haende“ des Krankenwagen-Einsatzes); ohne Einsatz höchstens 30 s.
     */
    liegtAm(time) {
      if (!patient) return null;
      const s = time - patient.ab;
      if (razziaAb !== null && einsatzArt === "sanitaeter") {
        if (time - razziaAb < RAZZIA_T.haende[0] + 3) return patient.id;
        patient = null;
        return null;
      }
      if (s > 30) {
        patient = null;
        return null;
      }
      return s >= 0 ? patient.id : null;
    },
    /** Wohin der Einsatz geht (Feuer bzw. Person am Boden) oder null */
    get ziel() {
      return einsatzZiel;
    },
    /** Art des laufenden (oder letzten) Einsatzes */
    get art() {
      return einsatzArt;
    },
    /** Wen der laufende (oder letzte) Krankenwagen-Einsatz holt (ID) oder null — auch nach der Spritze noch. */
    get patientId() {
      return einsatzPatient;
    },
    /** Läuft gerade eine Razzia? → Abschnitt oder null (sek seit Start: aus razzia()). */
    razziaPhase: (time) => (razziaAb === null ? null : razziaPhase(time - razziaAb)),
    razziaSek: (time) => (razziaAb === null ? null : time - razziaAb),
    /**
     * Zwischensequenz der Razzia (alle sehen dieselbe Kamerafahrt, ../einsatz.js RAZZIA_KAMERA): → { pos, ziel } oder
     * null, wenn gerade keine läuft. Die Einstellung auf die Wagen schwenkt mit ihnen mit.
     */
    kamera(time) {
      if (razziaAb === null) return null;
      const sek = time - razziaAb;
      if (sek < 0 || sek >= RAZZIA_T.anfahrt[1]) return null;
      const e = RAZZIA_KAMERA.find((k) => sek < k.bis) || RAZZIA_KAMERA[RAZZIA_KAMERA.length - 1];
      kamPos.set(e.pos.x - (e.ziel === "wagen" ? sek * 0.5 : 0), e.pos.y, e.pos.z);
      if (e.ziel === "wagen") kamZiel.set(wagen[1].g.position.x, 1.0, RAZZIA_WAGEN[1].z);
      else kamZiel.set(0, 1.3, 16.8);
      return { pos: kamPos, ziel: kamZiel };
    },
    /** Kennung der laufenden Razzia (ihre Startzeit) — so wird jede Razzia nur einmal gelenkt. */
    get razziaNr() {
      return razziaAb;
    },
    /** Laufender Security-Einsatz: { an, sek (seit Start), ab } oder null. */
    securityStand: (time) => (secur ? { an: secur.an, sek: time - secur.ab, ab: secur.ab } : null),
    dispose() {
      gruppe.removeFromParent();
      // (die Figuren haben eigene Formen und Materialien — alles unter der Gruppe gehört nur diesem Bauteil)
      gruppe.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry?.dispose?.();
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) m?.dispose?.();
      });
      for (const t of Object.values(truppen)) for (const p of t) {
        p.teile?.dispose?.();
        p.uniformTeile?.dispose?.();
      }
      for (const x of weg) x.dispose();
    },
  };
}
