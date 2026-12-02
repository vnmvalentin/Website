// scene/achterbahn3d.js — die Achterbahn in der Stadt (Strecke und Ablauf: ../achterbahn.js): Schiene mit Schwellen
// und Stützen, Röhre unter der Erde mit zwei Portalen, Glasröhre in einer Unterwasser-Halle (Wasser, Grund, Felsen,
// Tang, Fischschwärme, Rochen, Lichtstrahlen, Blasen), das Tor in der Rückwand des Saals (zwei Platten fahren hoch in
// einen Kasten) und das Fahrgestell unter den Plattformen.
//
// Neue Lichter gibt es nicht (feste Zahl, docs/ARBEITSWEISE-SPIELE.md): Schiene, Röhre und Unterwasserwelt leuchten
// selbst (MeshBasicMaterial). Die Fahrgäste beleuchten die Strahler über der Tanzfläche — die fahren mit (saal.js).
//
// Die Unterwasser-Halle ist ein undurchsichtiger Kasten ganz unter dem Boden der Stadt; die Röhre kommt durch je ein
// Loch in seinen Seitenwänden herein (../achterbahn.js hallenLoecher). Seit Runde 38 gibt es zwei weitere Hallen —
// Lava-Höhle und Weltraum (scene/achterbahnHallen.js); in ihnen fährt der Zug ohne Röhre.
import * as THREE from "three";
import { ROEHRE, SCHIENE_TIEF, STADT_BODEN, TOR, TRICHTER, WASSER, ZUG, roehrenStuecke, strecke, stuetzen as stuetzenListe, trichterR, trichterRand } from "../achterbahn.js";
import { MUND_R, baueAll, baueLava, baueWaende, muenderInHallen } from "./achterbahnHallen.js";
import { baueFeld } from "./feld3d.js";

const zufall = (n) => {
  const w = Math.sin(n * 12.9898 + 7.1) * 43758.5453;
  return w - Math.floor(w);
};

function leinwand(b, h, malen) {
  const c = document.createElement("canvas");
  c.width = b;
  c.height = h;
  malen(c.getContext("2d"), b, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * @param {{ root: THREE.Object3D, low?: boolean, wandMat: THREE.Material, halbX: number, halbZ: number, hoehe: number, zugTeile: { flaeche: THREE.Group, buehne: THREE.Group } }} o
 */
export function baueAchterbahn({ root, low = false, wandMat, halbX: HX, halbZ: HZ, hoehe: H, zugTeile }) {
  const geos = [];
  const mats = [];
  const texs = [];
  const basis = (o) => {
    const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o });
    mats.push(m);
    return m;
  };
  const mesh = (geo, mat, eltern) => {
    geos.push(geo);
    const o = new THREE.Mesh(geo, mat);
    eltern.add(o);
    return o;
  };
  const st = strecke();
  const instanzen = []; // weitere InstancedMesh, die beim Aufräumen mit weg müssen
  const tmpM = new THREE.Matrix4();
  const tmpV = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const tmpS = new THREE.Vector3();
  const vR = new THREE.Vector3();
  const vU = new THREE.Vector3();
  const vB = new THREE.Vector3();
  /** Matrix für ein Teil an Stützstelle i, seitlich a, hoch b (im Querschnitt), Achsen wie der Zug dort. */
  const lageBei = (i, a, b, sx = 1, sy = 1, sz = 1) => {
    const P = st.pos[i];
    const R = st.rechts[i];
    const U = st.oben[i];
    const T = st.vorn[i];
    vR.set(R[0], R[1], R[2]);
    vU.set(U[0], U[1], U[2]);
    vB.set(-T[0], -T[1], -T[2]);
    tmpM.makeBasis(vR, vU, vB);
    tmpQ.setFromRotationMatrix(tmpM);
    tmpV.set(P[0] + R[0] * a + U[0] * b, P[1] + R[1] * a + U[1] * b, P[2] + R[2] * a + U[2] * b);
    return tmpM.compose(tmpV, tmpQ, tmpS.set(sx, sy, sz));
  };
  /**
   * Ein Querschnitt (Punkte [seitlich, hoch]) entlang der Stützstellen `idx` gezogen. zu: der Querschnitt ist
   * geschlossen (Rohr). vLang: so viele Meter Strecke laufen über die Höhe der Textur.
   */
  function zieh(idx, profil, { zu = true, vLang = 6 } = {}) {
    const pkt = zu ? [...profil, profil[0]] : profil;
    const n = pkt.length;
    const pos = new Float32Array(idx.length * n * 3);
    const uv = new Float32Array(idx.length * n * 2);
    idx.forEach((i, k) => {
      const P = st.pos[i];
      const R = st.rechts[i];
      const U = st.oben[i];
      pkt.forEach(([a, b], j) => {
        const o = (k * n + j) * 3;
        pos[o] = P[0] + R[0] * a + U[0] * b;
        pos[o + 1] = P[1] + R[1] * a + U[1] * b;
        pos[o + 2] = P[2] + R[2] * a + U[2] * b;
        uv[(k * n + j) * 2] = j / (n - 1);
        uv[(k * n + j) * 2 + 1] = (i * st.ds) / vLang;
      });
    });
    const ind = [];
    for (let k = 0; k < idx.length - 1; k += 1) {
      for (let j = 0; j < n - 1; j += 1) {
        const a = k * n + j;
        const b = a + 1;
        const c = a + n;
        const d = c + 1;
        ind.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(ind);
    return g;
  }
  const kreis = (r, mx, my, n) => Array.from({ length: n }, (_, j) => [mx + r * Math.cos((j / n) * Math.PI * 2), my + r * Math.sin((j / n) * Math.PI * 2)]);
  const bereich = (von, bis, schritt) => {
    const a = [];
    for (let i = von; i < bis; i += schritt) a.push(i);
    a.push(bis);
    return a;
  };

  // ── Strecke (gehört zur Stadt: sichtbar, wenn draußen gezeichnet wird) ──
  const gruppe = new THREE.Group();
  gruppe.visible = false;
  root.add(gruppe);
  // die Schiene beginnt hinter dem Haus (Kasten des Tors bis z −14,9)
  let ab = 0;
  while (ab < st.n - 1 && st.pos[ab][2] > -HZ - 1.4) ab += 1;
  const ende = st.n - 1;
  const schritt = low ? 3 : 2;
  const idx = bereich(ab, ende, schritt);
  const schieneM = basis({ color: "#8fa3b8", side: THREE.DoubleSide });
  const holmM = basis({ color: "#2a2e38", side: THREE.DoubleSide });
  const ledM = basis({ color: "#ff3f9e", side: THREE.DoubleSide });
  const ST = SCHIENE_TIEF;
  for (const s of [-1, 1]) mesh(zieh(idx, kreis(0.1, s * 1.0, -ST - 0.1, 6)), schieneM, gruppe);
  // Holm unter der Schiene (kastenförmig) mit Leuchtband an beiden Seiten
  const HY = -ST - 0.62;
  mesh(zieh(idx, [[0.28, HY + 0.24], [-0.28, HY + 0.24], [-0.28, HY - 0.24], [0.28, HY - 0.24]]), holmM, gruppe);
  for (const s of [-1, 1]) mesh(zieh(idx, [[s * 0.31, HY - 0.05], [s * 0.31, HY + 0.05]], { zu: false }), ledM, gruppe);
  // Schwellen alle 2,5 m (Querträger unter beiden Schienen und ein Steg hinunter zum Holm)
  const schwellenOrte = [];
  for (let i = ab; i <= ende; i += 5) schwellenOrte.push(i);
  const schwellen = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.12, 0.22), holmM, schwellenOrte.length);
  const stege = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), holmM, schwellenOrte.length);
  geos.push(schwellen.geometry, stege.geometry);
  schwellenOrte.forEach((i, k) => {
    schwellen.setMatrixAt(k, lageBei(i, 0, -ST - 0.26));
    stege.setMatrixAt(k, lageBei(i, 0, -ST - 0.5));
  });
  schwellen.frustumCulled = false;
  stege.frustumCulled = false;
  gruppe.add(schwellen, stege);
  // Stützen: in der Röhre entlang „unten“ bis zu ihrem Boden; alle anderen (über der Erde, Lava, Glasröhre, Beine des
  // Trichters) rechnet ../achterbahn.js stuetzen() — seit Runde 49 nur noch die, durch die der Zug nie fährt
  const roehren = roehrenStuecke();
  const inRoehre = (i) => roehren.some((r) => i >= r.von && i <= r.bis);
  const stuetzOrte = [];
  for (let i = ab + 6; i <= ende; i += 14) {
    if (!inRoehre(i)) continue;
    const lang = ROEHRE.r - ROEHRE.mitte + HY - 0.24 - 0.05;
    if (lang > 0.3) stuetzOrte.push({ m: lageBei(i, 0, HY - 0.24 - lang, 1, lang, 1).clone() });
  }
  const achseY = new THREE.Vector3(0, 1, 0);
  const richtung = new THREE.Vector3();
  for (const s of stuetzenListe()) {
    const dicke = s.art === "glas" ? 1.8 : s.art === "lava" ? 1.6 : s.art === "bein" ? 1.35 : 1;
    richtung.set(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]);
    const lang = richtung.length();
    tmpQ.setFromUnitVectors(achseY, richtung.normalize());
    tmpV.set(s.a[0], s.a[1], s.a[2]);
    stuetzOrte.push({ m: new THREE.Matrix4().compose(tmpV, tmpQ, tmpS.set(dicke, lang, dicke)) });
  }
  // ── Trichter (seit 27.11.2026, ../achterbahn.js TRICHTER): Kegel aus dunklem Glas, auf seiner Innenwand liegt die
  // Schiene (die Wand steht TRICHTER.abstand hinter ihr — Konsolen tragen den Holm). Seit Runde 49 läuft der obere Rand
  // wie eine Schraube eine Runde hinunter (trichterRand): Die Auffahrt kommt über den niedrigen Teil des Rands herein,
  // statt durch die Wand. Leuchtringe in zwei Farben (nur so weit, wie die Wand reicht), Rippen entlang der Wand, oben
  // ein heller Rand, Beine schräg nach außen. Unter dem unteren Rand fährt der Zug hinaus.
  {
    const T = TRICHTER;
    const rBei = (y) => trichterR(y) + T.abstand;
    const start = -Math.PI / 2 + T.stufe; // die Stufe im Rand
    const SEG = low ? 64 : 128;
    const ZEILEN = 18;
    // Wand: Gitter über Winkel (von der Stufe eine ganze Runde) und Höhe (vom unteren Rand bis zum Rand bei diesem Winkel)
    const wandPos = new Float32Array((SEG + 1) * (ZEILEN + 1) * 3);
    const wandInd = [];
    for (let a = 0; a <= SEG; a += 1) {
      // (die letzte Spalte liegt eine Winzigkeit vor der Stufe: dort ist der Rand eine Windung tiefer)
      const w = start + (Math.PI * 2 * Math.min(a, SEG - 0.001)) / SEG;
      const oben = trichterRand(w);
      for (let k = 0; k <= ZEILEN; k += 1) {
        const y = T.wandUnten + ((oben - T.wandUnten) * k) / ZEILEN;
        const r = rBei(y);
        wandPos.set([T.x + Math.cos(w) * r, y, T.z + Math.sin(w) * r], (a * (ZEILEN + 1) + k) * 3);
      }
    }
    for (let a = 0; a < SEG; a += 1) {
      for (let k = 0; k < ZEILEN; k += 1) {
        const p = a * (ZEILEN + 1) + k;
        const q = p + ZEILEN + 1;
        wandInd.push(p, q, p + 1, q, q + 1, p + 1);
      }
    }
    const wandGeo = new THREE.BufferGeometry();
    wandGeo.setAttribute("position", new THREE.BufferAttribute(wandPos, 3));
    wandGeo.setIndex(wandInd);
    const kegel = mesh(wandGeo, basis({ color: "#141a33", transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }), gruppe);
    kegel.renderOrder = 4;
    // Ringe: ab der Stufe so weit herum, wie die Wand auf ihrer Höhe reicht
    const ringPink = basis({ color: "#ff3f9e" });
    const ringTuerkis = basis({ color: "#19d3c5" });
    const tiefsterRand = T.wandOben - (T.oben - T.unten) / T.runden;
    for (let y = T.wandUnten + 1.5, k = 0; y < T.wandOben - 0.5; y += 3, k += 1) {
      const bogen = y <= tiefsterRand ? Math.PI * 2 : (Math.PI * 2 * (T.wandOben - y)) / (T.wandOben - tiefsterRand);
      const ring = mesh(new THREE.TorusGeometry(rBei(y) + 0.06, 0.09, 5, Math.max(8, Math.round(((low ? 48 : 96) * bogen) / (Math.PI * 2))), bogen), k % 2 ? ringTuerkis : ringPink, gruppe);
      ring.position.set(T.x, y, T.z);
      // (der Torus liegt in xy und beginnt bei +x: um x um 90° gedreht läuft sein Winkel wie hier, x = cos, z = sin;
      // dann um y um −start, so beginnt er an der Stufe)
      ring.rotation.set(Math.PI / 2, -start, 0, "YXZ");
    }
    // heller Rand oben: ein Rohr entlang der Schraube, an der Stufe senkrecht hinunter
    const randPunkte = [];
    for (let a = 0; a <= SEG; a += 1) {
      const w = start + (Math.PI * 2 * Math.min(a, SEG - 0.001)) / SEG;
      const y = trichterRand(w);
      const r = rBei(y) + 0.1;
      randPunkte.push(new THREE.Vector3(T.x + Math.cos(w) * r, y, T.z + Math.sin(w) * r));
    }
    randPunkte.push(randPunkte[0].clone());
    const randM = basis({ color: "#ffe9a8" });
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(randPunkte, false, "catmullrom", 0), low ? SEG : SEG * 2, 0.32, 8, false), randM, gruppe);
    const stahlM = basis({ color: "#3a404c" });
    // Rippen außen an der Wand, je vom unteren bis zum oberen Rand
    for (let k = 0; k < 16; k += 1) {
      const w = start + 0.05 + (k / 16) * Math.PI * 2;
      const oben = trichterRand(w);
      const lang = Math.hypot(rBei(oben) - rBei(T.wandUnten), oben - T.wandUnten);
      const neig = Math.atan2(rBei(oben) - rBei(T.wandUnten), oben - T.wandUnten);
      const rm = (rBei(T.wandUnten) + rBei(oben)) / 2 + 0.2; // (außen an der Wand)
      const r = mesh(new THREE.BoxGeometry(0.18, lang, 0.3), stahlM, gruppe);
      r.position.set(T.x + Math.cos(w) * rm, (T.wandUnten + oben) / 2, T.z + Math.sin(w) * rm);
      r.rotation.set(0, -w, -neig, "YXZ");
    }
    // Konsolen: vom Holm hinüber zur Wand, alle 4 m (die Wand steht seit Runde 49 weiter weg)
    const konsolen = [];
    for (let i = 0; i < st.n; i += 8) {
      const P = st.pos[i];
      const U = st.oben[i];
      const rP = Math.hypot(P[0] - T.x, P[2] - T.z);
      if (rP > T.rOben + 1 || P[1] > T.oben + 0.5 || P[1] < T.wandUnten + 1) continue;
      // so weit entlang „unten“, bis die Wand erreicht ist
      let lang = 0;
      for (let d = 0.1; d < 4; d += 0.05) {
        const q = [P[0] - U[0] * (-HY + 0.24 + d), P[1] - U[1] * (-HY + 0.24 + d), P[2] - U[2] * (-HY + 0.24 + d)];
        if (Math.hypot(q[0] - T.x, q[2] - T.z) >= rBei(q[1]) || q[1] < T.wandUnten) {
          lang = d;
          break;
        }
      }
      if (lang > 0.05) konsolen.push(lageBei(i, 0, HY - 0.24 - lang / 2, 1, lang, 1).clone());
    }
    const konsole = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 1, 0.3), stahlM, konsolen.length);
    geos.push(konsole.geometry);
    konsolen.forEach((m, k) => konsole.setMatrixAt(k, m));
    konsole.frustumCulled = false;
    gruppe.add(konsole);
    instanzen.push(konsole);
  }
  // Festwiese auf dem Feld hinter der Stadt (seit Runde 49: Ringe um die Schrauben, Riesenrad, Discokugel im Trichter …)
  const feld = baueFeld({ gruppe, low });
  const stuetzGeo = new THREE.CylinderGeometry(0.28, 0.34, 1, 10, 1, true).translate(0, 0.5, 0);
  const stuetzen = new THREE.InstancedMesh(stuetzGeo, basis({ color: "#3a404c" }), stuetzOrte.length);
  geos.push(stuetzGeo);
  stuetzOrte.forEach((s, k) => stuetzen.setMatrixAt(k, s.m));
  stuetzen.frustumCulled = false;
  gruppe.add(stuetzen);

  // ── Röhre unter der Erde: Beton mit Lichtbändern, unter Wasser aus Glas mit Spanten ──
  const tunnelTex = leinwand(256, 128, (x, b, h) => {
    x.fillStyle = "#1d2029";
    x.fillRect(0, 0, b, h);
    for (let i = 0; i < 1400; i += 1) {
      const g = 24 + Math.floor(zufall(i) * 22);
      x.fillStyle = `rgb(${g}, ${g + 2}, ${g + 8})`;
      x.fillRect(zufall(i * 3.1) * b, zufall(i * 5.7) * h, 2, 2);
    }
    // Lichtbänder längs oben links und rechts (u = 1/8 und 3/8 des Umfangs: 45° über der Seite)
    for (const u of [0.125, 0.375]) {
      x.fillStyle = "#19d3c5";
      x.fillRect(u * b - 3, 0, 6, h);
    }
    // Boden dunkler, ein Ring alle 6 m
    x.fillStyle = "#121319";
    x.fillRect(0.68 * b, 0, 0.14 * b, h);
    x.fillStyle = "#ff3f9e";
    x.fillRect(0, 0, b, 5);
  });
  tunnelTex.wrapS = THREE.RepeatWrapping;
  tunnelTex.wrapT = THREE.RepeatWrapping;
  texs.push(tunnelTex);
  const betonM = basis({ map: tunnelTex, side: THREE.DoubleSide });
  const glasM = basis({ color: "#8fe6ff", transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const spantM = basis({ color: "#5b7488" });
  const spantOrte = [];
  for (const r of roehren) {
    const ri = bereich(r.von, r.bis, low ? 6 : 4);
    const rohr = mesh(zieh(ri, kreis(ROEHRE.r, 0, ROEHRE.mitte, low ? 20 : 28)), r.glas ? glasM : betonM, gruppe);
    if (r.glas) {
      rohr.renderOrder = 5;
      for (let i = r.von; i <= r.bis; i += 10) spantOrte.push(i);
    }
  }
  const spantGeo = new THREE.TorusGeometry(ROEHRE.r + 0.05, 0.12, 6, low ? 24 : 36);
  const spanten = new THREE.InstancedMesh(spantGeo, spantM, Math.max(1, spantOrte.length));
  geos.push(spantGeo);
  spanten.count = spantOrte.length;
  spantOrte.forEach((i, k) => spanten.setMatrixAt(k, lageBei(i, 0, ROEHRE.mitte)));
  spanten.frustumCulled = false;
  gruppe.add(spanten);
  // Portale: ein dicker Ring mit Leuchtkante, wo die Röhre aus dem Boden kommt (halb in der Erde)
  const portalM = basis({ color: "#3b3f4a" });
  const portalLicht = basis({ color: "#19d3c5" });
  for (const r of roehren) {
    if (r.glas) continue;
    for (const i of [r.von, r.bis]) {
      if (st.pos[i][1] < -3) continue;
      const ring = mesh(new THREE.TorusGeometry(ROEHRE.r + 0.4, 0.55, 8, 40), portalM, gruppe);
      ring.matrixAutoUpdate = false;
      ring.matrix.copy(lageBei(i, 0, ROEHRE.mitte));
      const kante = mesh(new THREE.TorusGeometry(ROEHRE.r - 0.05, 0.12, 6, 40), portalLicht, gruppe);
      kante.matrixAutoUpdate = false;
      kante.matrix.copy(lageBei(i, 0, ROEHRE.mitte));
    }
  }
  // Tunnelmünder in den offenen Hallen (Lava, Weltraum): derselbe Ring, wo die Röhre aus der Wand kommt
  for (const i of muenderInHallen()) {
    const ring = mesh(new THREE.TorusGeometry(MUND_R, 0.55, 8, 40), portalM, gruppe);
    ring.matrixAutoUpdate = false;
    ring.matrix.copy(lageBei(i, 0, ROEHRE.mitte));
    const kante = mesh(new THREE.TorusGeometry(ROEHRE.r - 0.05, 0.12, 6, 40), portalLicht, gruppe);
    kante.matrixAutoUpdate = false;
    kante.matrix.copy(lageBei(i, 0, ROEHRE.mitte));
  }

  // ── Unterwasser-Halle (nur, solange der Zug unter der Erde ist) ──
  const wasser = new THREE.Group();
  wasser.visible = false;
  root.add(wasser);
  const W = WASSER;
  const wx = (W.x0 + W.x1) / 2;
  const wz = (W.z0 + W.z1) / 2;
  // Wände der Halle: undurchsichtig (verdecken alles über der Erde — der Boden der Stadt ist von unten keine Fläche),
  // in den Seitenwänden je ein Loch, durch das die Röhre hereinkommt. Farbe nach der Tiefe: oben hell, unten dunkel.
  // (Erst war es ein Kasten, der als Hintergrund ohne Tiefe gezeichnet wurde: Durch ihn sah man die LED-Wand und die
  // Schiene über der Erde im Wasser schweben.)
  const wasserM = basis({ vertexColors: true, side: THREE.DoubleSide });
  // (Decke, Boden und Wände mit den Löchern für die Röhre: scene/achterbahnHallen.js baueWaende, unten)
  const faerben = (geo) => {
    const farbe = new THREE.Color();
    const pos = geo.attributes.position;
    const f = new Float32Array(pos.count * 3);
    const hell = new THREE.Color("#2a9cc4");
    const dunkel = new THREE.Color("#04192c");
    for (let i = 0; i < pos.count; i += 1) {
      farbe.copy(dunkel).lerp(hell, Math.max(0, Math.min(1, (pos.getY(i) - W.unten) / (W.oben - W.unten))));
      f.set([farbe.r, farbe.g, farbe.b], i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(f, 3));
    return geo;
  };
  baueWaende(W, wasser, wasserM, mesh, faerben);
  // Grund: Sand mit Dünen, Farbe nach Höhe
  const grundGeo = new THREE.PlaneGeometry(W.x1 - W.x0, W.z1 - W.z0, low ? 30 : 60, low ? 14 : 28);
  grundGeo.rotateX(-Math.PI / 2);
  grundGeo.translate(wx, W.grund, wz);
  {
    const pos = grundGeo.attributes.position;
    const f = new Float32Array(pos.count * 3);
    const sand = new THREE.Color("#7f7350");
    const tief = new THREE.Color("#2d3a40");
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dy = Math.sin(x * 0.21) * 0.9 + Math.sin(z * 0.33 + x * 0.07) * 0.7 + Math.sin(x * 0.6 + z * 0.5) * 0.25;
      pos.setY(i, W.grund + dy);
      c.copy(tief).lerp(sand, 0.45 + dy * 0.22);
      f.set([c.r, c.g, c.b], i * 3);
    }
    grundGeo.setAttribute("color", new THREE.BufferAttribute(f, 3));
  }
  mesh(grundGeo, basis({ vertexColors: true }), wasser);
  // Lichtnetz auf dem Grund (wandert langsam)
  const netzTex = leinwand(256, 256, (x, b, h) => {
    x.clearRect(0, 0, b, h);
    x.strokeStyle = "rgba(190, 245, 255, 0.55)";
    x.lineWidth = 3;
    for (let i = 0; i < 26; i += 1) {
      x.beginPath();
      const cx = zufall(i * 2.3) * b;
      const cy = zufall(i * 4.1) * h;
      const r = 14 + zufall(i * 6.7) * 26;
      for (let k = 0; k <= 7; k += 1) {
        const w = (k / 7) * Math.PI * 2;
        const rr = r * (0.75 + zufall(i * 9 + k) * 0.5);
        if (k === 0) x.moveTo(cx + Math.cos(w) * rr, cy + Math.sin(w) * rr);
        else x.lineTo(cx + Math.cos(w) * rr, cy + Math.sin(w) * rr);
      }
      x.stroke();
    }
  });
  netzTex.wrapS = THREE.RepeatWrapping;
  netzTex.wrapT = THREE.RepeatWrapping;
  netzTex.repeat.set(9, 4);
  texs.push(netzTex);
  const netzGeo = grundGeo.clone();
  netzGeo.translate(0, 0.06, 0);
  netzGeo.deleteAttribute("color");
  mesh(netzGeo, basis({ map: netzTex, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }), wasser);
  // Felsen
  const FELS = low ? 16 : 34;
  const felsGeo = new THREE.IcosahedronGeometry(1, 0);
  const felsen = new THREE.InstancedMesh(felsGeo, basis({ color: "#ffffff" }), FELS);
  geos.push(felsGeo);
  const fc = new THREE.Color();
  for (let i = 0; i < FELS; i += 1) {
    const x = W.x0 + 3 + zufall(i * 1.7) * (W.x1 - W.x0 - 6);
    const z = W.z0 + 2 + zufall(i * 3.3) * (W.z1 - W.z0 - 4);
    const s = 1.2 + zufall(i * 5.1) * 3.2;
    tmpQ.setFromEuler(new THREE.Euler(zufall(i) * 3, zufall(i * 2) * 3, zufall(i * 4) * 3));
    felsen.setMatrixAt(i, tmpM.compose(tmpV.set(x, W.grund + s * 0.2, z), tmpQ, tmpS.set(s, s * (0.5 + zufall(i * 8) * 0.5), s * (0.8 + zufall(i * 9) * 0.4))));
    felsen.setColorAt(i, fc.setHSL(0.55 + zufall(i * 7) * 0.08, 0.25, 0.14 + zufall(i * 11) * 0.12));
  }
  felsen.frustumCulled = false;
  wasser.add(felsen);
  // Tang: wiegt sich (jedes Bild neu gesetzt, nur solange man unten ist)
  const TANG = low ? 30 : 70;
  const tangGeo = new THREE.PlaneGeometry(0.7, 1, 1, 1).translate(0, 0.5, 0);
  const tang = new THREE.InstancedMesh(tangGeo, basis({ color: "#ffffff", side: THREE.DoubleSide }), TANG);
  geos.push(tangGeo);
  const tangOrt = Array.from({ length: TANG }, (_, i) => ({
    x: W.x0 + 2 + zufall(i * 2.9 + 1) * (W.x1 - W.x0 - 4),
    z: W.z0 + 1 + zufall(i * 3.7 + 2) * (W.z1 - W.z0 - 2),
    h: 3 + zufall(i * 5.3) * 8,
    r: zufall(i * 6.1) * Math.PI,
    p: zufall(i * 8.3) * 6,
  }));
  tangOrt.forEach((t, i) => tang.setColorAt(i, fc.setHSL(0.3 + zufall(i * 4.4) * 0.08, 0.6, 0.22 + zufall(i * 3.3) * 0.12)));
  tang.frustumCulled = false;
  wasser.add(tang);
  // Fische: drei Schwärme, die um die Röhre ziehen
  const fischGeo = new THREE.BufferGeometry();
  fischGeo.setAttribute("position", new THREE.Float32BufferAttribute([
    0, 0, 0.5, 0, 0.17, 0.02, -0.09, 0, 0.02,
    0, 0, 0.5, 0.09, 0, 0.02, 0, 0.17, 0.02,
    0, 0, 0.5, -0.09, 0, 0.02, 0, -0.14, 0.02,
    0, 0, 0.5, 0, -0.14, 0.02, 0.09, 0, 0.02,
    0, 0, -0.32, -0.09, 0, 0.02, 0, 0.17, 0.02,
    0, 0, -0.32, 0, 0.17, 0.02, 0.09, 0, 0.02,
    0, 0, -0.32, 0, -0.14, 0.02, -0.09, 0, 0.02,
    0, 0, -0.32, 0.09, 0, 0.02, 0, -0.14, 0.02,
    0, 0, -0.28, 0, 0.2, -0.58, 0, -0.2, -0.58,
  ], 3));
  geos.push(fischGeo);
  const fischM = basis({ color: "#ffffff", side: THREE.DoubleSide });
  // Bahn eines Schwarms: Mitte c + a·cos w + b·sin w. Einer zieht über der Glasröhre entlang, zwei kreisen um sie
  // herum (senkrecht zur Röhre) — so schwimmen sie nah vorbei, aber nie durch das Glas.
  const SCHWAERME = [
    { c: [0, -2.6, 52], a: [33, 0, 0], b: [0, 0, 13], tempo: 0.16, farbe: 0.12, gross: 1.7 },
    { c: [18, -13.5, 54], a: [0, 0, 12.5], b: [0, 9.5, 0], tempo: -0.35, farbe: 0.55, gross: 1.9 },
    { c: [-16, -13.5, 55], a: [0, 0, 12.5], b: [0, 9.5, 0], tempo: 0.3, farbe: 0.95, gross: 2.1 },
  ];
  const JE = low ? 24 : 48;
  const fische = new THREE.InstancedMesh(fischGeo, fischM, SCHWAERME.length * JE);
  const fischEigen = [];
  SCHWAERME.forEach((sw, s) => {
    for (let k = 0; k < JE; k += 1) {
      const n = s * JE + k;
      fischEigen.push({ sw, w: zufall(n * 1.3) * 0.7, dx: (zufall(n * 2.1) - 0.5) * 3, dy: (zufall(n * 3.7) - 0.5) * 2.2, dz: (zufall(n * 5.9) - 0.5) * 3, wackel: zufall(n * 7.7) * 6 });
      fische.setColorAt(n, fc.setHSL((sw.farbe + (zufall(n) - 0.5) * 0.06 + 1) % 1, 0.85, 0.55 + zufall(n * 4) * 0.15));
    }
  });
  fische.frustumCulled = false;
  wasser.add(fische);
  // zwei Rochen ziehen große Kreise
  const rochenM = basis({ color: "#2b3946", side: THREE.DoubleSide });
  const rochenBauch = basis({ color: "#9fb3bf", side: THREE.DoubleSide });
  const rochen = [0, 1].map((k) => {
    const g = new THREE.Group();
    const koerper = new THREE.Shape();
    koerper.moveTo(0, 1.1);
    koerper.quadraticCurveTo(1.0, 0.6, 2.4, -0.1);
    koerper.quadraticCurveTo(0.9, -0.35, 0, -0.9);
    koerper.quadraticCurveTo(-0.9, -0.35, -2.4, -0.1);
    koerper.quadraticCurveTo(-1.0, 0.6, 0, 1.1);
    // (Spitze nach +z, der Schwanz zeigt nach hinten; Rücken und Bauch 10 cm auseinander — sonst flimmern sie)
    const kg = new THREE.ShapeGeometry(koerper, 6).rotateX(Math.PI / 2);
    const oben = mesh(kg, rochenM, g);
    oben.position.y = 0.05;
    const bauch = mesh(kg.clone(), rochenBauch, g);
    bauch.position.y = -0.05;
    const schwanz = mesh(new THREE.CylinderGeometry(0.02, 0.06, 2.2, 5).rotateX(Math.PI / 2), rochenM, g);
    schwanz.position.z = -1.9;
    g.scale.setScalar(k ? 1.6 : 2.1);
    wasser.add(g);
    return { g, ab: k * 3.1 };
  });
  // Lichtstrahlen von oben (drehen sich zur Kamera)
  const strahlTex = leinwand(64, 256, (x, b, h) => {
    const v = x.createLinearGradient(0, 0, 0, h);
    v.addColorStop(0, "rgba(200, 250, 255, 0.9)");
    v.addColorStop(1, "rgba(200, 250, 255, 0)");
    x.fillStyle = v;
    x.fillRect(0, 0, b, h);
    const q = x.createLinearGradient(0, 0, b, 0);
    q.addColorStop(0, "rgba(0,0,0,1)");
    q.addColorStop(0.5, "rgba(0,0,0,0)");
    q.addColorStop(1, "rgba(0,0,0,1)");
    x.globalCompositeOperation = "destination-out";
    x.fillStyle = q;
    x.fillRect(0, 0, b, h);
  });
  texs.push(strahlTex);
  const strahlM = basis({ map: strahlTex, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const strahlGeo = new THREE.PlaneGeometry(5, 24).translate(0, -12, 0);
  geos.push(strahlGeo);
  const strahlen = Array.from({ length: low ? 4 : 8 }, (_, i) => {
    const o = new THREE.Mesh(strahlGeo, strahlM);
    o.position.set(W.x0 + 6 + zufall(i * 3.9) * (W.x1 - W.x0 - 12), W.oben - 0.2, W.z0 + 4 + zufall(i * 6.2) * (W.z1 - W.z0 - 8));
    o.rotation.z = (zufall(i * 1.1) - 0.5) * 0.35;
    wasser.add(o);
    return o;
  });
  // Blasen
  const BLASEN = low ? 80 : 180;
  const blasenPos = new Float32Array(BLASEN * 3);
  for (let i = 0; i < BLASEN; i += 1) blasenPos.set([W.x0 + zufall(i * 1.9) * (W.x1 - W.x0), W.unten + 8 + zufall(i * 2.7) * 20, W.z0 + zufall(i * 3.1) * (W.z1 - W.z0)], i * 3);
  const blasenGeo = new THREE.BufferGeometry();
  blasenGeo.setAttribute("position", new THREE.BufferAttribute(blasenPos, 3));
  geos.push(blasenGeo);
  const blasen = new THREE.Points(blasenGeo, new THREE.PointsMaterial({ color: "#d4f6ff", size: 0.16, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false }));
  mats.push(blasen.material);
  blasen.frustumCulled = false;
  wasser.add(blasen);

  // ── Tor in der Rückwand: zwei Platten (innen Ziegel wie die Wand, außen Blech) fahren hoch in einen Kasten ──
  const torG = new THREE.Group();
  root.add(torG);
  const blechTex = leinwand(64, 128, (x, b, h) => {
    x.fillStyle = "#3a3f4a";
    x.fillRect(0, 0, b, h);
    for (let y = 0; y < h; y += 8) {
      x.fillStyle = "#4b515e";
      x.fillRect(0, y, b, 3);
      x.fillStyle = "#262a32";
      x.fillRect(0, y + 6, b, 2);
    }
  });
  blechTex.wrapS = THREE.RepeatWrapping;
  blechTex.wrapT = THREE.RepeatWrapping;
  blechTex.repeat.set(6, 5);
  texs.push(blechTex);
  const blechM = basis({ map: blechTex });
  const TH = TOR.hoch / 2;
  const tafel = (y0, z) => {
    const g = new THREE.Group();
    torG.add(g);
    // Innenseite: dieselbe Abwicklung wie die Wand in saal.js (u = x / Wandbreite + 0,5, v = y / Höhe)
    const innen = new THREE.PlaneGeometry(TOR.x * 2, TH);
    innen.translate(0, y0 + TH / 2, 0);
    const uv = innen.attributes.uv;
    const p = innen.attributes.position;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, p.getX(i) / (HX * 2) + 0.5, p.getY(i) / H);
    const fl = mesh(innen, wandMat, g);
    fl.position.z = z;
    // (2 cm hinter der Ziegelseite: genau dahinter flimmerten die beiden Flächen)
    const blech = mesh(new THREE.BoxGeometry(TOR.x * 2, TH, 0.06), blechM, g);
    blech.position.set(0, y0 + TH / 2, z - 0.07);
    return g;
  };
  const tafelUnten = tafel(0, -HZ - 0.02);
  const tafelOben = tafel(TH, -HZ - 0.13);
  // Kasten über dem Tor (außen) und Pfosten an den Seiten; davor eine Warnleiste und ein Blinklicht
  const kastenM = basis({ color: "#2c2f38" });
  // (5 cm schmaler als das Loch in der Außenschale, die Pfosten 3 cm hinter der Innenwand: keine Flächen aufeinander)
  const torKasten = mesh(new THREE.BoxGeometry(TOR.x * 2 + 0.6, H + 0.1 - TOR.hoch + 0.05, 0.6), kastenM, torG);
  torKasten.position.set(0, (TOR.hoch - 0.05 + H + 0.1) / 2, -HZ - 0.57);
  for (const s of [-1, 1]) {
    const pf = mesh(new THREE.BoxGeometry(0.28, H + 0.1, 0.24), kastenM, torG);
    pf.position.set(s * (TOR.x + 0.15), (H + 0.1) / 2, -HZ - 0.15);
  }
  const warnTex = leinwand(128, 16, (x, b, h) => {
    for (let i = 0; i < b; i += 16) {
      x.fillStyle = "#f2c21b";
      x.fillRect(i, 0, 8, h);
      x.fillStyle = "#15151a";
      x.fillRect(i + 8, 0, 8, h);
    }
  });
  warnTex.wrapS = THREE.RepeatWrapping;
  warnTex.repeat.set(10, 1);
  texs.push(warnTex);
  const warn = mesh(new THREE.PlaneGeometry(TOR.x * 2 + 0.6, 0.22), basis({ map: warnTex }), torG);
  warn.position.set(0, TOR.hoch + 0.08, -HZ - 0.89);
  warn.rotation.y = Math.PI;
  const blinkM = basis({ color: "#3a2206" });
  for (const s of [-1, 1]) {
    const b = mesh(new THREE.SphereGeometry(0.16, 10, 8), blinkM, torG);
    b.position.set(s * (TOR.x + 0.1), TOR.hoch + 0.45, -HZ - 0.95);
  }
  // Schwelle (der Saalboden liegt 12 cm über der Stadt)
  const schwelle = mesh(new THREE.BoxGeometry(TOR.x * 2, 0.13, 0.9), kastenM, torG);
  schwelle.position.set(0, STADT_BODEN + 0.06, -HZ - 0.45);

  // ── Fahrgestell unter den Plattformen (fährt mit dem Zug; in Ruhe ausgeblendet) ──
  const gestell = new THREE.Group();
  gestell.visible = false;
  zugTeile.flaeche.add(gestell);
  const stahlM = basis({ color: "#30343e" });
  const traeger = mesh(new THREE.BoxGeometry(0.6, 0.32, 15.6), stahlM, gestell);
  traeger.position.set(0, -0.67, ZUG.z - 0.05);
  for (const z of [-6.6, -2.4, 1.6]) {
    const q = mesh(new THREE.BoxGeometry(10.8, 0.22, 0.36), stahlM, gestell);
    q.position.set(0, -0.62, z);
  }
  const drehgestell = mesh(new THREE.BoxGeometry(2.5, 0.36, 3.2), stahlM, gestell);
  drehgestell.position.set(0, -0.96, ZUG.z);
  // (seit Runde 49 liegt die Schiene 2,2 m tief: ein Mast trägt den Radrahmen über ihr)
  const radRahmen = mesh(new THREE.BoxGeometry(2.3, 0.22, 2.8), stahlM, gestell);
  radRahmen.position.set(0, -ST + 0.42, ZUG.z);
  const mast = mesh(new THREE.BoxGeometry(0.9, 1, 1.4), stahlM, gestell);
  mast.scale.y = -0.96 - 0.18 - (-ST + 0.53);
  mast.position.set(0, (-0.96 - 0.18 + (-ST + 0.53)) / 2, ZUG.z);
  const radM = basis({ color: "#a8b3c0" });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const rad = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 14).rotateZ(Math.PI / 2), radM, gestell);
      rad.position.set(sx * 1.0, -ST + 0.18, ZUG.z + sz * 1.15);
    }
  }
  // Scheinwerfer vorn am DJ-Ende (Fahrtrichtung −z): Scheibe und ein Lichtkegel
  const lampeM = basis({ color: "#fff3d6" });
  const kegelM = basis({ color: "#fff1cc", transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const kegelGeo = new THREE.ConeGeometry(2.6, 16, 18, 1, true).rotateX(Math.PI / 2).translate(0, 0, -8);
  geos.push(kegelGeo);
  for (const s of [-1, 1]) {
    const scheibe = mesh(new THREE.CircleGeometry(0.22, 16), lampeM, gestell);
    scheibe.position.set(s * 3, -0.3, -13.08);
    scheibe.rotation.y = Math.PI;
    const k = new THREE.Mesh(kegelGeo, kegelM);
    k.position.set(s * 3, -0.3, -13.1);
    k.rotation.x = -0.06;
    gestell.add(k);
  }

  // die zwei neuen Hallen (Runde 38)
  const lava = baueLava({ root, low });
  const all = baueAll({ root, low });
  /** Ist der Zug nah genug an der Halle, dass man sie sieht (aus der Röhre, die hineinführt)? */
  const nahAn = (h, p) => Math.max(h.x0 - p[0], p[0] - h.x1, h.z0 - p[2], p[2] - h.z1, 0) < 45 && p[1] < 1;

  const fischQ = new THREE.Quaternion();
  const fischE = new THREE.Euler();
  const vorwaerts = new THREE.Vector3();
  const tangE = new THREE.Euler();
  /**
   * Jedes Bild. bahn: Stand der Fahrt (../achterbahn.js bahnStand) oder null; sichtbar: die Stadt wird gezeichnet;
   * kamera: Ort der Kamera (für die Lichtstrahlen unter Wasser).
   */
  // uhr: Serverzeit (ms) für das Riesenrad der Festwiese (Runde 59)
  function update(dt, time, { bahn = null, sichtbar = false, kamera = null, uhr = null } = {}) {
    gruppe.visible = sichtbar || !!(bahn && bahn.unterwegs);
    const tor = bahn ? bahn.tor : 0;
    // die untere Platte fährt doppelt so weit wie die obere: oben liegen beide hinter der Wand
    tafelUnten.position.y = TOR.hoch * tor;
    tafelOben.position.y = TH * tor;
    const bewegt = tor > 0.002 && tor < 0.998;
    blinkM.color.set(bewegt && Math.floor(time * 3) % 2 ? "#ff9a1f" : "#3a2206");
    gestell.visible = !!(bahn && bahn.unterwegs);
    const unten = !!(bahn && bahn.unterwegs && bahn.tief);
    wasser.visible = unten && nahAn(W, bahn.pos);
    lava.gruppe.visible = unten && nahAn(lava.halle, bahn.pos);
    all.gruppe.visible = unten && nahAn(all.halle, bahn.pos);
    lava.update(dt, time);
    feld.update(dt, time, uhr, kamera);
    all.update(dt, time);
    if (!wasser.visible) return;
    // Lichtnetz wandert, Blasen steigen, Tang wiegt sich, Fische ziehen, Rochen gleiten
    netzTex.offset.set(time * 0.012, time * 0.007);
    const bp = blasenGeo.attributes.position;
    for (let i = 0; i < BLASEN; i += 1) {
      let y = bp.getY(i) + dt * (0.9 + (i % 5) * 0.12);
      if (y > W.oben - 0.5) y = W.unten + 6;
      bp.setXYZ(i, bp.getX(i) + Math.sin(time * 2 + i) * dt * 0.15, y, bp.getZ(i));
    }
    bp.needsUpdate = true;
    tangOrt.forEach((t, i) => {
      tangE.set(Math.sin(time * 0.7 + t.p) * 0.12, t.r, Math.sin(time * 0.9 + t.p * 1.3) * 0.16);
      tang.setMatrixAt(i, tmpM.compose(tmpV.set(t.x, W.grund - 0.2, t.z), tmpQ.setFromEuler(tangE), tmpS.set(1, t.h, 1)));
    });
    tang.instanceMatrix.needsUpdate = true;
    fischEigen.forEach((f, n) => {
      const sw = f.sw;
      const w = time * sw.tempo + f.w;
      const co = Math.cos(w);
      const si = Math.sin(w);
      const x = sw.c[0] + sw.a[0] * co + sw.b[0] * si + f.dx;
      // (nicht in den Sand und nicht aus dem Wasser)
      const y = Math.max(W.grund + 2.2, Math.min(W.oben - 0.6, sw.c[1] + sw.a[1] * co + sw.b[1] * si + f.dy));
      const z = sw.c[2] + sw.a[2] * co + sw.b[2] * si + f.dz;
      // Richtung: Ableitung der Bahn
      vorwaerts.set(-sw.a[0] * si + sw.b[0] * co, -sw.a[1] * si + sw.b[1] * co, -sw.a[2] * si + sw.b[2] * co).multiplyScalar(Math.sign(sw.tempo));
      fischE.set(-Math.atan2(vorwaerts.y, Math.hypot(vorwaerts.x, vorwaerts.z)), Math.atan2(vorwaerts.x, vorwaerts.z) + Math.sin(time * 9 + f.wackel) * 0.12, 0, "YXZ");
      fische.setMatrixAt(n, tmpM.compose(tmpV.set(x, y, z), fischQ.setFromEuler(fischE), tmpS.setScalar(sw.gross)));
    });
    fische.instanceMatrix.needsUpdate = true;
    rochen.forEach((r, k) => {
      const tempo = k ? -0.09 : 0.07;
      const rx = k ? 26 : 32;
      const rz = k ? 11 : 14;
      const w = time * tempo + r.ab;
      r.g.position.set(wx + Math.cos(w) * rx, (k ? -8 : -18) + Math.sin(time * 0.3 + k) * 1.5, wz + Math.sin(w) * rz);
      // Blick in Flugrichtung (Ableitung der Ellipse), dazu ein leichtes Schaukeln wie Flügelschläge
      const vx = -Math.sin(w) * rx * Math.sign(tempo);
      const vz = Math.cos(w) * rz * Math.sign(tempo);
      r.g.rotation.set(Math.sin(time * 1.3 + k) * 0.08, Math.atan2(vx, vz), Math.sin(time * 1.1 + k) * 0.18, "YXZ");
    });
    if (kamera) for (const o of strahlen) o.rotation.y = Math.atan2(kamera.x - o.position.x, kamera.z - o.position.z);
    strahlM.opacity = 0.18 + Math.sin(time * 0.6) * 0.05;
  }

  function dispose() {
    lava.dispose();
    feld.dispose();
    all.dispose();
    for (const o of [gruppe, wasser, torG]) o.removeFromParent();
    gestell.removeFromParent();
    for (const x of [...geos, ...mats, ...texs]) x.dispose();
    for (const im of [schwellen, stege, stuetzen, spanten, felsen, tang, fische, ...instanzen]) im.dispose();
  }

  return { gruppe, wasser, hallen: [wasser, lava.gruppe, all.gruppe], update, dispose, feld };
}
