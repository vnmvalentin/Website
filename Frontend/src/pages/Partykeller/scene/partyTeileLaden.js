// scene/partyTeileLaden.js — die Partykeller-Sachen aus dem Laden (seit 29.11.2026, für Kronkorken; Liste und Artikel:
// ../teile.js LADEN, Backend/laden/katalogPartykeller.js). Gerufen aus baueTeile (partyTeile.js) mit dessen Helfern —
// alles hängt an Kopf, Körper oder Händen und verschwindet beim Umziehen mit der Figur.
//
// Maße wie in partyTeile.js: Kopf = Kugel 0,43 (Gesicht nach +z, Augen bei ±0,16 | 0,06 | 0,47), Körper = Kapsel mit
// Radius 0,42 (gerades Stück ±0,095), die Naht zum Kopf liegt bei y ≈ 0,42. Hände: Kugeln ohne eigene Drehung.
import * as THREE from "three";

const KOPF_R = 0.43;
const RUMPF_R = 0.42;
const RUMPF_GERADE = 0.095;
/** z der Körperoberfläche vorn (bzw. hinten) auf Höhe y */
const koerperZ = (y, mehr = 0) => {
  const ueber = Math.max(0, Math.abs(y) - RUMPF_GERADE);
  return Math.sqrt(Math.max(0, (RUMPF_R + mehr) ** 2 - ueber * ueber));
};

/** Herz (Mitte im Nullpunkt, gut 0,27 breit und 0,24 hoch bei s = 1) */
function herz(s, Form = THREE.Shape) {
  const f = new Form();
  f.moveTo(0, -0.11 * s);
  f.bezierCurveTo(0.03 * s, -0.07 * s, 0.14 * s, -0.02 * s, 0.135 * s, 0.05 * s);
  f.bezierCurveTo(0.125 * s, 0.125 * s, 0.03 * s, 0.135 * s, 0, 0.07 * s);
  f.bezierCurveTo(-0.03 * s, 0.135 * s, -0.125 * s, 0.125 * s, -0.135 * s, 0.05 * s);
  f.bezierCurveTo(-0.14 * s, -0.02 * s, -0.03 * s, -0.07 * s, 0, -0.11 * s);
  return f;
}
/** Fünfzackiger Stern, eine Spitze oben */
function stern(aussen, innen, Form = THREE.Shape) {
  const f = new Form();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? innen : aussen;
    const w = Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) f.moveTo(Math.cos(w) * r, Math.sin(w) * r);
    else f.lineTo(Math.cos(w) * r, Math.sin(w) * r);
  }
  f.closePath();
  return f;
}
/** Rahmen = Umriss mit Loch (ein Stück) */
function rahmen(aussen, loch) {
  aussen.holes.push(loch);
  return new THREE.ShapeGeometry(aussen, 24);
}

/**
 * @param {object} h Helfer und Stand aus baueTeile: teile, K (Kopf), R (Körper), hands, std, leucht, gold, teil, gruppe,
 *   kugel, laeufe, HOCH, tmpA
 */
export function baueLadenTeile(h) {
  const { teile, K, R, hands, std, leucht, gold, teil, gruppe, kugel, laeufe, HOCH, tmpA, armHinauf } = h;
  // Bügel einer Brille: vom Rand des Glases am Kopf entlang nach hinten (wie in partyTeile.js)
  const buegel = (g, m) => {
    for (const vz of [-1, 1]) {
      const b = teil(new THREE.BoxGeometry(0.02, 0.025, 0.31), m, g, vz * 0.335, 0, -0.125);
      b.rotation.y = -vz * 0.33;
    }
  };

  // ── Brillen ──
  if (teile.brille === 4) {
    // Herzbrille: rosa Gläser, weißer Rahmen davor (2 mm Abstand — keine Fläche liegt auf der anderen)
    const g = gruppe(K, 0, 0.06, 0.47);
    const glas = leucht("#ff5fa8", { transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
    const weiss = leucht("#fff4fa", { side: THREE.DoubleSide });
    for (const vz of [-1, 1]) {
      teil(new THREE.ShapeGeometry(herz(1), 24), glas, g, vz * 0.16, -0.01, 0.02);
      teil(rahmen(herz(1.18), herz(0.98, THREE.Path)), weiss, g, vz * 0.16, -0.01, 0.024);
    }
    teil(new THREE.BoxGeometry(0.06, 0.022, 0.02), weiss, g, 0, 0.02, 0.022);
    buegel(g, weiss);
  } else if (teile.brille === 5) {
    // Sternbrille: goldene Sterne als Rahmen, türkise Gläser
    const g = gruppe(K, 0, 0.06, 0.47);
    const glas = leucht("#3ddbd9", { transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    const rand = leucht("#ffd23f", { side: THREE.DoubleSide });
    for (const vz of [-1, 1]) {
      teil(new THREE.ShapeGeometry(stern(0.14, 0.062)), glas, g, vz * 0.165, 0, 0.02);
      teil(rahmen(stern(0.165, 0.08), stern(0.135, 0.058, THREE.Path)), rand, g, vz * 0.165, 0, 0.024);
    }
    teil(new THREE.BoxGeometry(0.06, 0.022, 0.02), rand, g, 0, 0.02, 0.022);
    buegel(g, rand);
  }

  // ── Kopf (der Hut der Figur ist dann weg — das setzt baueTeile) ──
  if (teile.kopf >= 6 && teile.kopf <= 9) {
    const g = gruppe(K);
    if (teile.kopf === 6) {
      // Cowboyhut: Krone und Krempe aus einem Umriss gedreht; die Krempe biegt sich an den Seiten hoch, vorn und hinten
      // bleibt sie flach
      const profil = [[0.001, 0.36], [0.16, 0.355], [0.24, 0.33], [0.27, 0.25], [0.285, 0.1], [0.3, 0.02], [0.42, 0.0], [0.56, 0.01], [0.66, 0.04], [0.7, 0.08]].map(([x, y]) => new THREE.Vector2(x, y));
      const geo = new THREE.LatheGeometry(profil, 36);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i += 1) {
        const x = p.getX(i);
        const z = p.getZ(i);
        const r = Math.hypot(x, z);
        if (r < 0.36) continue;
        const seite = (x / r) ** 2; // 1 an den Seiten, 0 vorn und hinten
        p.setY(i, p.getY(i) + 0.16 * seite * ((r - 0.36) / 0.34) ** 1.6);
      }
      geo.computeVertexNormals();
      const hut = gruppe(g, 0, 0.27, -0.02);
      hut.rotation.x = -0.14; // sitzt etwas im Nacken
      teil(geo, std("#7a4a24", { roughness: 0.75, side: THREE.DoubleSide, emissive: "#3a2010", emissiveIntensity: 0.35 }), hut);
      teil(new THREE.TorusGeometry(0.292, 0.026, 6, 28), std("#2b1a10", { roughness: 0.6 }), hut, 0, 0.06, 0).rotation.x = Math.PI / 2;
      teil(new THREE.BoxGeometry(0.05, 0.04, 0.02), gold(), hut, 0.08, 0.06, 0.3);
    } else if (teile.kopf === 7) {
      // Teufelshörner: schwarzer Reif von Ohr zu Ohr, zwei rote Hörner, nach außen gebogen
      teil(new THREE.TorusGeometry(KOPF_R + 0.01, 0.02, 6, 20, Math.PI), std("#141116", { roughness: 0.4 }), g);
      const rot = std("#d81e2e", { roughness: 0.35, emissive: "#ff2030", emissiveIntensity: 0.55 });
      for (const vz of [-1, 1]) {
        const geo = new THREE.ConeGeometry(0.075, 0.3, 12, 8);
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i += 1) {
          const t = (p.getY(i) + 0.15) / 0.3; // 0 unten, 1 an der Spitze
          p.setX(i, p.getX(i) + vz * 0.1 * t * t);
        }
        geo.computeVertexNormals();
        const horn = teil(geo, rot, g, vz * 0.2, 0.43, 0.05);
        horn.rotation.z = -vz * 0.22;
        horn.rotation.x = -0.15;
      }
    } else if (teile.kopf === 8) {
      // Heiligenschein: goldener Reif, zwei Federn hinauf, oben der leuchtende Ring — er wippt
      const g2 = gold();
      teil(new THREE.TorusGeometry(KOPF_R + 0.01, 0.016, 6, 20, Math.PI), g2, g);
      const schein = gruppe(g, 0, 0.66, 0);
      teil(new THREE.TorusGeometry(0.27, 0.032, 8, 36), leucht("#ffe27a"), schein).rotation.x = Math.PI / 2;
      for (const vz of [-1, 1]) {
        const punkte = [];
        for (let i = 0; i <= 40; i += 1) {
          const t = i / 40;
          punkte.push(new THREE.Vector3(vz * (0.19 - 0.05 * t) + Math.cos(t * Math.PI * 8) * 0.018, 0.4 + 0.27 * t, Math.sin(t * Math.PI * 8) * 0.018));
        }
        teil(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte), 80, 0.006, 5), g2, g);
      }
      laeufe.push((time, dt, ctx) => {
        schein.position.y = 0.66 + Math.sin(time * 4.2) * 0.012 + ctx.kick * 0.03;
        schein.rotation.z = Math.sin(time * 2.1) * 0.06;
      });
    } else {
      // Sombrero: hohe Krone, breite Krempe mit hochgebogenem Rand, Bänder und Bommel ringsum
      const profil = [[0.001, 0.62], [0.08, 0.62], [0.17, 0.58], [0.22, 0.45], [0.25, 0.2], [0.28, 0.04], [0.34, 0.0], [0.6, -0.02], [0.82, 0.02], [0.9, 0.1], [0.93, 0.17]].map(([x, y]) => new THREE.Vector2(x, y));
      const hut = gruppe(g, 0, 0.27, 0);
      hut.rotation.x = -0.08;
      hut.scale.set(0.88, 1, 0.88); // (die volle Krempe war gut 1,1 m breit — im Gedränge zu viel)
      teil(new THREE.LatheGeometry(profil, 40), std("#d9b25a", { roughness: 0.9, side: THREE.DoubleSide, emissive: "#6a5020", emissiveIntensity: 0.35 }), hut);
      teil(new THREE.TorusGeometry(0.262, 0.03, 6, 28), std("#d92b4a"), hut, 0, 0.12, 0).rotation.x = Math.PI / 2;
      teil(new THREE.TorusGeometry(0.248, 0.022, 6, 28), std("#2f9d4f"), hut, 0, 0.24, 0).rotation.x = Math.PI / 2;
      teil(new THREE.TorusGeometry(0.93, 0.018, 6, 48), std("#d92b4a"), hut, 0, 0.17, 0).rotation.x = Math.PI / 2;
      const farben = ["#d92b4a", "#2f9d4f", "#ffd23f"].map((f) => std(f, { roughness: 0.95 }));
      const bommel = kugel(0.036, 8);
      for (let i = 0; i < 16; i += 1) {
        const w = (i / 16) * Math.PI * 2;
        teil(bommel, farben[i % 3], hut, Math.cos(w) * 0.93, 0.13, Math.sin(w) * 0.93);
      }
    }
  }

  // ── Hals ──
  if (teile.hals === 5 || teile.hals === 6) {
    // vorn am Hals, auf der Haut: Lage und Neigung aus der Oberfläche des Körpers
    const y = teile.hals === 5 ? 0.3 : 0.33;
    const z = koerperZ(y, 0.02);
    const halter = gruppe(R, 0, y, z);
    halter.rotation.x = -Math.atan2(y - RUMPF_GERADE, z); // mit der Wölbung nach oben gekippt
    if (teile.hals === 5) {
      // Fliege: zwei Dreiecke, deren Spitzen sich im Knoten treffen, weiße Punkte darauf
      const rot = std("#c8243c", { roughness: 0.55, emissive: "#c8243c", emissiveIntensity: 0.2 });
      for (const vx of [-1, 1]) {
        const fluegel = teil(new THREE.ConeGeometry(0.075, 0.16, 4), rot, halter, vx * 0.085, 0, 0.02);
        fluegel.rotation.z = vx * Math.PI / 2;
        fluegel.scale.z = 0.45;
        for (const [py, pz] of [[0.03, 0], [-0.03, 0.02], [0.0, -0.025]]) teil(kugel(0.011, 6), leucht("#fff6f0"), halter, vx * (0.1 + pz), py, 0.05);
      }
      teil(new THREE.BoxGeometry(0.05, 0.06, 0.05), std("#9a1a2e", { roughness: 0.5 }), halter, 0, 0, 0.025);
    } else {
      // Krawatte: Knoten am Hals, das Blatt liegt auf dem Bauch und hängt etwas schief
      const streifen = document.createElement("canvas");
      streifen.width = 32;
      streifen.height = 128;
      const c = streifen.getContext("2d");
      c.fillStyle = "#1f3d8a";
      c.fillRect(0, 0, 32, 128);
      c.strokeStyle = "#e9b93a";
      c.lineWidth = 5;
      for (let i = -4; i < 12; i += 1) {
        c.beginPath();
        c.moveTo(-8, i * 14);
        c.lineTo(40, i * 14 + 24);
        c.stroke();
      }
      const tex = new THREE.CanvasTexture(streifen);
      tex.colorSpace = THREE.SRGBColorSpace;
      const stoff = std("#ffffff", { map: tex, roughness: 0.6, side: THREE.DoubleSide, emissive: "#1f3d8a", emissiveIntensity: 0.15 });
      h.weg?.(tex);
      // (Knoten einfarbig: das Streifenmuster wäre auf ihm winzig)
      teil(new THREE.BoxGeometry(0.1, 0.09, 0.05), std("#1f3d8a", { roughness: 0.6, emissive: "#1f3d8a", emissiveIntensity: 0.15 }), halter, 0, -0.01, 0.02);
      // das Blatt: in Körper-Koordinaten, von unter dem Knoten bis kurz über den Bauch-Boden
      const N = 26;
      const pos = [];
      const uv = [];
      const idx = [];
      const y0 = y - 0.06;
      const y1 = -0.42;
      for (let i = 0; i <= N; i += 1) {
        const t = i / N;
        const yy = y0 + (y1 - y0) * t;
        const zz = koerperZ(yy, 0.014);
        const breit = t < 0.9 ? 0.045 + 0.05 * t : (0.045 + 0.05 * 0.9) * (1 - (t - 0.9) / 0.1);
        const mitte = 0.05 * t * t; // locker gebunden: unten etwas zur Seite
        pos.push(mitte - breit, yy, zz, mitte + breit, yy, zz);
        uv.push(0, 1 - t, 1, 1 - t);
        if (i < N) {
          const a = i * 2;
          idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      teil(geo, stoff, gruppe(R));
    }
  }

  // ── Arme: goldene Armreifen (wie die Schweißbänder zur Schulter ausgerichtet, partyTeile.js) ──
  if (teile.arm === 2) {
    const g2 = gold();
    hands.forEach((hand, i) => {
      const g = gruppe(hand);
      for (const [y, r] of [[-0.05, 0.104], [0.0, 0.11], [0.052, 0.106]]) teil(new THREE.TorusGeometry(r, 0.016, 6, 18), g2, g, 0, y, 0).rotation.x = Math.PI / 2;
      laeufe.push(() => {
        armHinauf(i, tmpA);
        g.quaternion.setFromUnitVectors(HOCH, tmpA);
        g.position.copy(tmpA).multiplyScalar(0.17);
      });
    });
  }

  // ── Rücken ──
  if (teile.ruecken === 1) {
    // Umhang: hängt am Hals, liegt über den Schultern und fällt hinten bis zu den Beinen; weht beim Laufen nach hinten
    const g = gruppe(R, 0, 0.4, 0);
    const profil = [[0.29, 0.0], [0.37, -0.08], [0.45, -0.25], [0.48, -0.42], [0.51, -0.62], [0.56, -0.82], [0.61, -1.0]].map(([x, y]) => new THREE.Vector2(x, y));
    // (Bogen: hinten herum von gut der Seite links bis gut der Seite rechts — Winkel 0 zeigt nach vorn, +z)
    teil(new THREE.LatheGeometry(profil, 30, Math.PI / 2 - 0.12, Math.PI + 0.24), std("#9b1b30", { roughness: 0.95, side: THREE.DoubleSide, emissive: "#4a0a16", emissiveIntensity: 0.45 }), g);
    const kragen = teil(new THREE.TorusGeometry(0.3, 0.03, 6, 24, Math.PI), gold(), g, 0, 0.0, 0);
    kragen.rotation.x = -Math.PI / 2; // der Bogen liegt waagerecht und läuft hinten herum
    let wehen = 0;
    laeufe.push((time, dt, ctx) => {
      wehen += ((ctx.geht ? 0.32 : 0.04) - wehen) * Math.min(1, dt * 3);
      g.rotation.x = wehen + Math.sin(time * 2.3) * 0.025 + ctx.kick * 0.04;
    });
  } else if (teile.ruecken === 2) {
    // Teufelsschwanz: ein Stück (Schlauch entlang einer Kurve) vom unteren Rücken, mit Spitze; er wedelt
    const yA = -0.28;
    const g = gruppe(R, 0, yA, -koerperZ(yA));
    const kurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0.02), new THREE.Vector3(0, -0.12, -0.16), new THREE.Vector3(0.04, -0.17, -0.4), new THREE.Vector3(0.1, -0.03, -0.6), new THREE.Vector3(0.12, 0.15, -0.66)]);
    const rot = std("#d81e2e", { roughness: 0.4, emissive: "#ff2030", emissiveIntensity: 0.45 });
    teil(new THREE.TubeGeometry(kurve, 32, 0.046, 8), rot, g);
    const spitze = teil(new THREE.ConeGeometry(0.13, 0.2, 4), rot, g);
    spitze.position.copy(kurve.getPoint(1)).addScaledVector(kurve.getTangent(1), 0.06);
    spitze.quaternion.setFromUnitVectors(HOCH, kurve.getTangent(1));
    spitze.scale.z = 0.35;
    laeufe.push((time) => {
      // (gleichmäßig, ohne den Schlag: mit dem Takt zuckte er — Nutzer 29.11.2026); hinten etwas hochgezogen beim Laufen
      g.rotation.y = Math.sin(time * 2.4) * 0.38;
      g.rotation.x = Math.sin(time * 1.2 + 0.7) * 0.06;
    });
  }
}
