// scene/partyTreue.js — die Treue-Stücke: Sachen, die es nur über die Monate mit VIP-Pass gibt (Runde 60, 01.12.2026;
// Liste und Monate: ../treue.js TEILE_TREUE, Namen: ../teile.js). Gerufen aus baueTeile (partyTeile.js) mit dessen
// Helfern — alles hängt an Kopf oder Körper und verschwindet beim Umziehen mit der Figur.
//
//   hals 7      VIP-Orden am Band        (ab Monat 2)
//   kopf 17     goldener Lorbeerkranz    (ab Monat 3)
//   ruecken 5   Königsumhang             (ab Monat 6)
//   kopf 18     Diamantkrone             (ab Monat 12)
//   fluegel 5   goldene Flügel           (ab Monat 24)
//
// Maße wie in partyTeile.js: Kopf = Kugel 0,43 (Gesicht nach +z, Augen bei ±0,16 | 0,06 | 0,47), Körper = Kapsel mit
// Radius 0,42 (gerades Stück ±0,095), die Naht zum Kopf liegt bei y ≈ 0,42.
// Jedes Stück ist aus wenigen Teilen: Wiederholtes (Blätter, Zacken, Steine) wird zu EINER Form verschmolzen — sonst
// kostete ein Kranz 30 Zeichenaufrufe je Figur. Keine zwei Flächen liegen in derselben Ebene: Auflagen sitzen
// mindestens 4 mm vor ihrem Träger und sind kleiner als er.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const KOPF_R = 0.43;
const RUMPF_R = 0.42;
const RUMPF_GERADE = 0.095;

/** Ebener Schnitt durch eine Kugel (Radius u, Mitte bei y = mitteY): vorn auf Höhe yVorn, hinten auf yHinten → Kreis */
function reif(u, mitteY, yVorn, yHinten) {
  const zBei = (y) => Math.sqrt(Math.max(0, u * u - (y - mitteY) ** 2));
  const zv = zBei(yVorn);
  const zh = -zBei(yHinten);
  return { y: (yVorn + yHinten) / 2, z: (zv + zh) / 2, kipp: Math.atan2(yHinten - yVorn, zv - zh), r: Math.hypot(yHinten - yVorn, zv - zh) / 2 };
}
/** Mehrere Formen an ihren Plätzen zu einer (m: Matrix je Form). Die Einzelformen werden gleich freigegeben. */
function verschmolzen(stuecke) {
  const fertig = stuecke.map(([geo, m]) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m);
    for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    return g;
  });
  const aus = mergeGeometries(fertig, false);
  for (const g of fertig) g.dispose();
  return aus;
}
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const lage = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, folge = "YXZ") =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, folge)), new THREE.Vector3(sx, sy, sz));
/** Leinwand → Textur (wird beim Entsorgen über weg freigegeben) */
function gemalt(b, hoch, malen, weg) {
  const c = document.createElement("canvas");
  c.width = b;
  c.height = hoch;
  malen(c.getContext("2d"), b, hoch);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  weg(t);
  return t;
}
/** Hermelin: weißer Pelz mit schwarzen Schwänzchen in versetzten Reihen (kein Zufall — der klumpt) */
function hermelin(x, x0, y0, b, h, reihen, je) {
  x.fillStyle = "#f4f0e6";
  x.fillRect(x0, y0, b, h);
  x.fillStyle = "#17141a";
  for (let j = 0; j < reihen; j += 1) {
    for (let i = 0; i < je; i += 1) {
      const px = x0 + ((i + (j % 2 ? 0.5 : 0)) / je) * b;
      const py = y0 + ((j + 0.5) / reihen) * h;
      x.beginPath();
      x.ellipse(px, py, b / je / 9, h / reihen / 3.2, 0, 0, Math.PI * 2);
      x.fill();
    }
  }
}

/**
 * @param {object} h Helfer aus baueTeile: teile, K (Kopf), R (Körper), std, leucht, gold, teil, gruppe, laeufe, weg
 */
export function baueTreueTeile(h) {
  const { teile, K, R, std, leucht, gold, teil, gruppe, laeufe, weg } = h;

  // ── VIP-Orden am Band (ab Monat 2) ──
  if (teile.hals === 7) {
    // Das Band liegt als Reif auf den Schultern (hinten knapp unter der Naht zum Kopf, vorn auf der Brust), der Orden
    // hängt vorn darunter auf dem Bauch: goldene Scheibe, darauf ein achtzackiger Stern, in der Mitte ein Stein.
    // Band: 7 cm breiter Streifen, der der Kugel folgt (Kegelstumpf: oben enger als unten) — als Ring mit rundem
    // Querschnitt war es im ersten Prüfbild nur ein dünner Draht.
    const U = RUMPF_R + 0.016;
    const BREIT = 0.07;
    const l = reif(U, RUMPF_GERADE, 0.0, 0.34);
    const g = gruppe(R, 0, l.y, l.z);
    g.rotation.x = l.kipp;
    // Abstand der Reif-Ebene von der Kugelmitte, gemessen entlang der Hochachse der Gruppe
    const d = (l.y - RUMPF_GERADE) * Math.cos(l.kipp) + l.z * Math.sin(l.kipp);
    const rBei = (t) => Math.sqrt(Math.max(0.01, U * U - (d + t) ** 2));
    teil(new THREE.CylinderGeometry(rBei(BREIT / 2), rBei(-BREIT / 2), BREIT, 40, 1, true), std("#ff3f9a", { roughness: 0.85, side: THREE.DoubleSide, emissive: "#7a1246", emissiveIntensity: 0.5 }), g);
    const yO = -0.13;
    const orden = gruppe(R, 0, yO, Math.sqrt(RUMPF_R ** 2 - Math.max(0, Math.abs(yO) - RUMPF_GERADE) ** 2) + 0.03);
    orden.rotation.x = 0.1; // liegt unten leicht am Bauch an
    const g2 = gold();
    teil(new THREE.CylinderGeometry(0.13, 0.13, 0.022, 28), g2, orden).rotation.x = Math.PI / 2;
    // Stern: acht Zacken als eine Form, 5 mm vor der Scheibe und kleiner als sie
    const stern = new THREE.Shape();
    for (let i = 0; i < 16; i += 1) {
      const r = i % 2 ? 0.052 : 0.112;
      const w = (i / 16) * Math.PI * 2 + Math.PI / 2;
      if (i === 0) stern.moveTo(Math.cos(w) * r, Math.sin(w) * r);
      else stern.lineTo(Math.cos(w) * r, Math.sin(w) * r);
    }
    stern.closePath();
    teil(new THREE.ExtrudeGeometry(stern, { depth: 0.012, bevelEnabled: false }), std("#fff1b8", { metalness: 0.6, roughness: 0.25, emissive: "#b88a1a", emissiveIntensity: 0.7 }), orden, 0, 0, 0.016);
    const stein = leucht("#ff3f9a");
    teil(new THREE.OctahedronGeometry(0.042), stein, orden, 0, 0, 0.052).scale.z = 0.5;
    laeufe.push((time, dt, ctx) => {
      // der Orden pendelt leicht nach, der Stein funkelt
      orden.rotation.z = Math.sin(time * 2.2) * 0.06 + ctx.kick * 0.05;
      stein.color.set("#ff3f9a").multiplyScalar(0.7 + 0.3 * Math.abs(Math.sin(time * 2.4)));
    });
  }

  // ── Kopf ──
  if (teile.kopf === 17) {
    // Goldener Lorbeerkranz: zwei Zweige vom Hinterkopf nach vorn, über der Stirn offen. Er liegt als Reif schräg auf
    // dem Kopf (vorn höher). Alle Blätter sind EINE Form.
    const l = reif(KOPF_R + 0.016, 0, 0.29, 0.12);
    const g = gruppe(K, 0, l.y, l.z);
    g.rotation.x = l.kipp;
    const blatt = new THREE.SphereGeometry(1, 8, 5);
    const stuecke = [];
    const JE = 9;
    const OFFEN = 0.42; // halbe Lücke über der Stirn (Bogenmaß)
    for (const seite of [-1, 1]) {
      for (let i = 0; i < JE; i += 1) {
        const t = i / (JE - 1);
        // Winkel um den Kopf: 0 = hinten, läuft auf der Seite nach vorn (vorn = π)
        const w = 0.14 + t * (Math.PI - OFFEN - 0.14);
        const gross = 0.105 + 0.03 * Math.sin(t * Math.PI); // in der Mitte des Zweigs am größten
        for (const reihe of [-1, 1]) {
          // zwei Reihen: eine steht nach oben außen, eine nach unten außen ab; die Blattspitze zeigt nach vorn
          const x = Math.sin(w) * l.r * seite;
          const z = -Math.cos(w) * l.r;
          const dreh = Math.atan2(x, z); // nach außen
          stuecke.push([blatt, lage(x * 1.03, reihe * 0.04, z * 1.04, reihe * 0.55, dreh + seite * (Math.PI / 2 - 0.5), 0, 0.04, 0.014, gross, "YXZ")]);
        }
      }
    }
    const blaetter = verschmolzen(stuecke);
    blatt.dispose();
    teil(blaetter, gold(), g);
    // der Zweig selbst: dünner Reif, über der Stirn offen
    const zweig = teil(new THREE.TorusGeometry(l.r + 0.004, 0.011, 5, 30, Math.PI * 2 - OFFEN * 2), std("#b88a1a", { metalness: 0.7, roughness: 0.4, emissive: "#6a4c08", emissiveIntensity: 0.5 }), g);
    zweig.rotation.set(Math.PI / 2, 0, Math.PI / 2 + OFFEN); // Lücke nach vorn (+z)
  } else if (teile.kopf === 18) {
    // Diamantkrone: hoher Reif aus Weißgold mit acht Zacken (vier hoch, vier niedrig), auf jeder Spitze und rund um
    // den Reif eisblaue Steine, innen eine Kappe aus violettem Samt. Anders als die goldene Krone (kopf 4) schon am
    // Umriss zu erkennen: höher, spitzer, kalt statt warm.
    const y0 = 0.34;
    const r = Math.sqrt(Math.max(0.01, (KOPF_R + 0.014) ** 2 - y0 ** 2));
    const g = gruppe(K, 0, y0, 0);
    const weissgold = std("#eef3fa", { metalness: 0.85, roughness: 0.22, emissive: "#7f93ad", emissiveIntensity: 0.55, side: THREE.DoubleSide });
    // Reif und Zacken als eine Form
    const zacke = new THREE.ConeGeometry(1, 1, 4);
    const metall = [[new THREE.CylinderGeometry(r + 0.016, r, 0.13, 28, 1, true), lage(0, 0.065, 0)]];
    const steinOrte = [];
    for (let i = 0; i < 8; i += 1) {
      const w = (i / 8) * Math.PI * 2 + Math.PI / 2; // die erste (hohe) Zacke zeigt nach vorn
      const hoch = i % 2 ? 0.14 : 0.27;
      const x = Math.cos(w) * (r + 0.012);
      const z = Math.sin(w) * (r + 0.012);
      metall.push([zacke, lage(x, 0.125 + hoch / 2, z, 0, -w, 0, 0.058, hoch, 0.03)]);
      steinOrte.push([x, 0.125 + hoch + 0.022, z, i % 2 ? 0.024 : 0.036]);
      if (i % 2 === 0) steinOrte.push([Math.cos(w) * (r + 0.028), 0.065, Math.sin(w) * (r + 0.028), 0.03]);
    }
    teil(verschmolzen(metall), weissgold, g);
    zacke.dispose();
    metall[0][0].dispose();
    // Wulst unten am Reif (steht 1 cm über, liegt nicht in der Reifwand)
    teil(new THREE.TorusGeometry(r + 0.004, 0.024, 6, 28), weissgold, g).rotation.x = Math.PI / 2;
    // alle Steine: eine Form, ein Stoff, der funkelt
    const okta = new THREE.OctahedronGeometry(1);
    const eis = leucht("#9fe8ff");
    teil(verschmolzen(steinOrte.map(([x, y, z, s]) => [okta, lage(x, y, z, 0, 0, 0, s, s * 1.35, s)])), eis, g);
    okta.dispose();
    // Samtkappe innen: Kugelkappe, 2 cm kleiner als der Reif und 3 cm über dem Kopf
    teil(new THREE.SphereGeometry(r - 0.02, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), std("#5b2a9a", { roughness: 1, emissive: "#2a1050", emissiveIntensity: 0.6 }), g, 0, 0.03, 0).scale.y = 0.7;
    laeufe.push((time) => {
      eis.color.set("#9fe8ff").multiplyScalar(0.72 + 0.28 * Math.abs(Math.sin(time * 3.1)));
    });
  }

  // ── Königsumhang (ab Monat 6) ──
  if (teile.ruecken === 5) {
    // Länger und weiter als der Umhang aus dem Laden, königsblau-violett mit goldenen Lilien, unten ein breiter Saum
    // aus Hermelin, oben ein Hermelin-Kragen über beiden Schultern. Stoff und Saum sind EINE Fläche mit gemalter
    // Textur (kein Band auf dem Stoff), der Kragen ein eigenes Stück darüber.
    const g = gruppe(R, 0, 0.4, 0);
    const profil = [[0.3, 0.0], [0.4, -0.08], [0.49, -0.25], [0.53, -0.45], [0.56, -0.68], [0.6, -0.9], [0.65, -1.1], [0.69, -1.2]].map(([x, y]) => new THREE.Vector2(x, y));
    const stoffTex = gemalt(512, 512, (x, b, hh) => {
      // LatheGeometry: u läuft um die Figur, v vom ersten Profilpunkt (oben, v = 0) zum letzten (unten, v = 1);
      // die Leinwand steht auf dem Kopf (flipY) — oben im Bild ist v = 1, also der Saum
      const saum = hh * 0.2;
      const gr = x.createLinearGradient(0, saum, 0, hh);
      gr.addColorStop(0, "#3a1d8f");
      gr.addColorStop(1, "#5a2ab8");
      x.fillStyle = gr;
      x.fillRect(0, saum, b, hh - saum);
      // goldene Lilien-Rauten in versetzten Reihen
      x.fillStyle = "#f2c230";
      for (let j = 0; j < 5; j += 1) {
        for (let i = 0; i < 8; i += 1) {
          const px = ((i + (j % 2 ? 0.5 : 0)) / 8) * b;
          const py = saum + 44 + j * 78;
          x.beginPath();
          x.moveTo(px, py - 16);
          x.quadraticCurveTo(px + 13, py, px, py + 16);
          x.quadraticCurveTo(px - 13, py, px, py - 16);
          x.fill();
          x.fillRect(px - 11, py + 8, 22, 4);
        }
      }
      hermelin(x, 0, 0, b, saum, 2, 14);
      x.fillStyle = "#f2c230";
      x.fillRect(0, saum, b, 7); // goldene Borte über dem Pelz
    }, weg);
    stoffTex.wrapS = THREE.RepeatWrapping;
    teil(new THREE.LatheGeometry(profil, 34, Math.PI / 2 - 0.2, Math.PI + 0.4), std("#ffffff", { map: stoffTex, roughness: 0.95, side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: stoffTex, emissiveIntensity: 0.38 }), g);
    // Kragen: Hermelin rundum auf den Schultern (liegt auf der oberen Halbkugel des Körpers, 5 cm dick)
    const k = reif(RUMPF_R + 0.05, RUMPF_GERADE, 0.2, 0.36);
    const kg = gruppe(R, 0, k.y, k.z);
    kg.rotation.x = k.kipp;
    const pelzTex = gemalt(256, 64, (x, b, hh) => hermelin(x, 0, 0, b, hh, 2, 12), weg);
    pelzTex.wrapS = THREE.RepeatWrapping;
    teil(new THREE.TorusGeometry(k.r, 0.075, 8, 30), std("#ffffff", { map: pelzTex, roughness: 1, emissive: "#ffffff", emissiveMap: pelzTex, emissiveIntensity: 0.35 }), kg).rotation.x = Math.PI / 2;
    // Schließe vorn: goldene Raute mit Stein, 2 cm vor dem Pelz
    const schliesse = teil(new THREE.OctahedronGeometry(0.06), gold(), kg, 0, 0, k.r + 0.085);
    schliesse.scale.z = 0.45;
    let wehen = 0;
    laeufe.push((time, dt, ctx) => {
      wehen += ((ctx.geht ? 0.3 : 0.03) - wehen) * Math.min(1, dt * 3);
      g.rotation.x = wehen + Math.sin(time * 2.1) * 0.02 + ctx.kick * 0.035;
    });
  }

  // ── Goldene Flügel (ab Monat 24) ──
  if (teile.fluegel === 5) {
    // Große Schwingen aus Gold in drei Federreihen (gemalte Federn), größer als die Engelsflügel und höher angesetzt;
    // sie schlagen im Takt wie die anderen Flügel.
    const y0 = 0.2;
    const ueber = Math.max(0, y0 - RUMPF_GERADE);
    const z0 = -Math.sqrt(RUMPF_R ** 2 - ueber ** 2) - 0.02;
    const federTex = gemalt(256, 256, (x) => {
      const gr = x.createLinearGradient(0, 256, 256, 0);
      gr.addColorStop(0, "#c98f14");
      gr.addColorStop(0.55, "#f6cf4a");
      gr.addColorStop(1, "#fff3b8");
      x.fillStyle = gr;
      x.fillRect(0, 0, 256, 256);
      x.strokeStyle = "rgba(110,70,0,0.6)";
      x.lineWidth = 2.5;
      for (let i = 0; i < 14; i += 1) {
        const sx = 10 + i * 17;
        x.beginPath();
        x.moveTo(sx, 256);
        x.quadraticCurveTo(sx + 30, 120, sx + 60, 0);
        x.stroke();
      }
      x.strokeStyle = "rgba(255,250,220,0.45)";
      x.lineWidth = 1.5;
      for (let j = 0; j < 9; j += 1) {
        x.beginPath();
        x.moveTo(0, 40 + j * 26);
        x.quadraticCurveTo(128, 20 + j * 26, 256, 40 + j * 26);
        x.stroke();
      }
    }, weg);
    const form = () => {
      const s = new THREE.Shape();
      s.moveTo(0, 0.02);
      s.quadraticCurveTo(0.14, 0.38, 0.5, 0.46);
      s.quadraticCurveTo(0.86, 0.5, 1.04, 0.3);
      const spitzen = [[0.96, 0.04], [0.82, -0.14], [0.66, -0.28], [0.48, -0.38], [0.3, -0.38], [0.12, -0.24]];
      let vor = [1.04, 0.3];
      for (const [px, py] of spitzen) {
        s.quadraticCurveTo((vor[0] + px) / 2 + 0.04, (vor[1] + py) / 2 + 0.07, px, py);
        vor = [px, py];
      }
      s.quadraticCurveTo(0.04, -0.1, 0, 0.02);
      return new THREE.ShapeGeometry(s, 16);
    };
    const hell = std("#ffffff", { map: federTex, side: THREE.DoubleSide, metalness: 0.35, roughness: 0.45, emissive: "#ffffff", emissiveMap: federTex, emissiveIntensity: 0.55 });
    const dunkler = std("#e8c060", { map: federTex, side: THREE.DoubleSide, metalness: 0.35, roughness: 0.5, emissive: "#ffffff", emissiveMap: federTex, emissiveIntensity: 0.4 });
    const fluegel = [-1, 1].map((s) => {
      const w = gruppe(R, s * 0.1, y0, z0);
      const inner = gruppe(w);
      inner.scale.set(s, 1, 1); // rechter Flügel gespiegelt
      teil(form(), hell, inner);
      // zwei Reihen kürzerer Federn davor, je 1,4 cm versetzt (keine liegt in der Ebene der anderen)
      for (const [sk, dz] of [[0.7, 0.014], [0.44, 0.028]]) {
        const reihe = teil(form(), dunkler, inner, 0.02, 0.07 * (1 - sk), dz);
        reihe.scale.set(sk, sk, 1);
      }
      return { w, s };
    });
    laeufe.push((time, dt, ctx) => {
      const kick = ctx.kick || 0;
      for (const { w, s } of fluegel) w.rotation.set(0.1, s * (0.5 - kick * 0.5 + Math.sin(time * 1.5) * 0.05), s * -0.1);
    });
  }
}
