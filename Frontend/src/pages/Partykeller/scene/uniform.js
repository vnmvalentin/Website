// scene/uniform.js — Polizeiuniform für die Figuren der Razzia (Rückmeldung des Nutzers vom 27.11.2026: „bessere
// Uniformen, Stern auf der Cap, richtige Uniform statt Anzug, Handschellen an der Seite und Gürtel, richtige Hose, die
// Pistolen sollen besser aussehen als eckige Stäbe“).
//
// Gebaut aus eigenen Teilen an Körper und Kopf der Figur (Maße wie in partyTeile.js: Körper = Kapsel mit Radius 0,42,
// gerades Stück −0,095 … +0,095, vorn +z; Kopf = Kugel 0,43). Ärmel, Hosenbeine und Schuhe kommen von der Figur selbst
// (Outfit „Ninja“: dunkle Glieder — sein Kopfteil wird ausgeblendet). Alle Abstände so, dass keine Fläche in einer
// anderen liegt.
import * as THREE from "three";

const RUMPF_R = 0.42;
const GERADE = 0.095;
const KOPF_R = 0.43;

/** Fünfzackiger Stern (flach, Mitte im Nullpunkt, zeigt nach +z). */
function sternGeo(aussen, innen, tiefe = 0.012) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const w = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? innen : aussen;
    const x = Math.cos(w) * r;
    const y = Math.sin(w) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: tiefe, bevelEnabled: false });
}

/**
 * Uniform an die Figur av hängen. mitWaffe: Pistole im Holster (die gezogene hält die Hand — baueWaffe); nurMuetze:
 * nur die Mütze (die Stripper nach dem Ausziehen).
 * → { muetze, dispose } (muetze: Gruppe am Kopf, bleibt beim Ausziehen — sie hängt man an die zweite Figur um)
 */
// Drei Arten (seit 29.11.2026): polizei (blau, Mütze mit Stern), feuerwehr (dunkle Jacke mit gelben Leuchtstreifen,
// roter Helm), sanitaeter (weiß mit rotem Kreuz, Haube). Holster und Handschellen trägt nur die Polizei.
const ARTEN = {
  polizei: { jacke: "#1f2f55", hose: "#141a2c", hemd: "#a9c8ee" },
  feuerwehr: { jacke: "#3a332a", hose: "#2e2922", streifen: "#e8ff3a" },
  sanitaeter: { jacke: "#eef1f4", hose: "#e4e8ee", kreuz: "#d81e2e" },
};
export function uniformAn(av, { mitWaffe = true, nurMuetze = false, art = "polizei" } = {}) {
  const A = ARTEN[art] || ARTEN.polizei;
  const polizei = !A.streifen && !A.kreuz;
  const geos = [];
  const mats = [];
  const g = (geo) => (geos.push(geo), geo);
  const m = (o) => {
    const x = new THREE.MeshStandardMaterial({ roughness: 0.62, ...o });
    mats.push(x);
    return x;
  };
  const teil = (geo, mat, eltern, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g(geo), mat);
    o.position.set(x, y, z);
    o.castShadow = true;
    eltern.add(o);
    return o;
  };
  // (helle Stoffe leuchten leicht: im dunklen Saal wäre Weiß sonst grau)
  const jackeM = m({ color: A.jacke, ...(A.kreuz ? { emissive: A.jacke, emissiveIntensity: 0.25 } : {}) });
  const hemdM = m({ color: A.hemd || A.jacke });
  const hoseM = m({ color: A.hose, ...(A.kreuz ? { emissive: A.hose, emissiveIntensity: 0.2 } : {}) });
  const lederM = m({ color: "#0c0c10", roughness: 0.35, metalness: 0.2 });
  const silberM = m({ color: "#c9ced8", metalness: 0.85, roughness: 0.25, emissive: "#4a4f58", emissiveIntensity: 0.4 });
  const goldM = m({ color: "#e9b93a", metalness: 0.75, roughness: 0.3, emissive: "#8a6410", emissiveIntensity: 0.6 });
  const R = av.rumpf;
  const koerper = new THREE.Group();
  koerper.visible = !nurMuetze; // (nach dem Ausziehen: nur noch die Mütze)
  R.add(koerper);
  // Jacke: um den ganzen Körper, 1,4 cm über der Haut
  teil(new THREE.CapsuleGeometry(RUMPF_R + 0.014, GERADE * 2, 6, 28), jackeM, koerper);
  if (polizei) {
    // Hemdbrust vorn (hellblau) mit dunkler Krawatte
    const latz = teil(new THREE.CylinderGeometry(RUMPF_R + 0.024, RUMPF_R + 0.024, 0.34, 10, 1, true, -0.26, 0.52), hemdM, koerper, 0, 0.13, 0);
    latz.material.side = THREE.DoubleSide;
    const krawatte = teil(new THREE.BoxGeometry(0.07, 0.3, 0.015), lederM, koerper, 0, 0.12, RUMPF_R + 0.034);
    krawatte.rotation.x = -0.05;
    // Stern an der linken Brust (vom Gegenüber aus rechts)
    const stern = teil(sternGeo(0.07, 0.03), goldM, koerper, 0.17, 0.2, Math.sqrt(RUMPF_R ** 2 - 0.17 ** 2) + 0.03);
    stern.rotation.y = Math.asin(0.17 / RUMPF_R);
  }
  if (A.streifen) {
    // Feuerwehr: zwei gelbe Leuchtstreifen rund um die Jacke (2 cm über dem Stoff)
    const leucht = new THREE.MeshBasicMaterial({ color: A.streifen, toneMapped: false });
    mats.push(leucht);
    for (const y of [0.16, -0.06]) {
      const r = RUMPF_R + 0.024 - (Math.max(0, Math.abs(y) - GERADE) ** 2) * 0.6;
      teil(new THREE.CylinderGeometry(r, r, 0.07, 32, 1, true), leucht, koerper, 0, y, 0).material.side = THREE.DoubleSide;
    }
  }
  if (A.kreuz) {
    // Krankenschwester: Brust unter dem Kittel (im Stoff des Kittels; Nutzer: „sollten wirklich weiblich sein“), das Kreuz
    // sitzt darüber in der Mitte
    for (const vz of [-1, 1]) {
      const b = teil(new THREE.SphereGeometry(0.2, 16, 12), jackeM, koerper, vz * 0.19, 0.16, RUMPF_R - 0.06);
      b.scale.set(1, 0.9, 0.78);
    }
    // Sanitäter: rotes Kreuz auf der Brust
    const rot = m({ color: A.kreuz, emissive: A.kreuz, emissiveIntensity: 0.35 });
    // (klein und zwischen der Brust, auf dem Ausschnitt)
    const z = Math.sqrt(RUMPF_R ** 2 - 0.1 ** 2) + 0.03;
    teil(new THREE.BoxGeometry(0.045, 0.13, 0.02), rot, koerper, 0, 0.3, z - 0.07).rotation.x = -0.45;
    teil(new THREE.BoxGeometry(0.13, 0.045, 0.02), rot, koerper, 0, 0.3, z - 0.068).rotation.x = -0.45;
  }
  // Hose: untere Halbkugel und ein Band darüber, dunkler als die Jacke, 2,6 cm über der Haut
  teil(new THREE.SphereGeometry(RUMPF_R + 0.026, 28, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), hoseM, koerper, 0, -GERADE, 0);
  teil(new THREE.CylinderGeometry(RUMPF_R + 0.026, RUMPF_R + 0.026, GERADE, 28, 1, true), hoseM, koerper, 0, -GERADE / 2, 0);
  // Gürtel mit Schnalle
  const guertel = teil(new THREE.TorusGeometry(RUMPF_R + 0.036, 0.03, 6, 40), lederM, koerper, 0, -0.005, 0);
  guertel.rotation.x = Math.PI / 2;
  teil(new THREE.BoxGeometry(0.1, 0.07, 0.02), silberM, koerper, 0, -0.005, RUMPF_R + 0.072);
  // Holster rechts (x −), darin der Griff der Pistole — nur bei der Polizei (sonst ein leerer Griff, damit die Szene
  // ihn wie gewohnt ein- und ausblenden kann)
  const holster = new THREE.Group();
  holster.visible = polizei;
  holster.position.set(-RUMPF_R - 0.05, -0.1, 0.06);
  holster.rotation.z = 0.12;
  koerper.add(holster);
  teil(new THREE.BoxGeometry(0.075, 0.2, 0.13), lederM, holster);
  const griff = teil(new THREE.BoxGeometry(0.05, 0.1, 0.07), m({ color: "#26282e", roughness: 0.5 }), holster, 0, 0.13, 0.02);
  griff.visible = mitWaffe;
  // Handschellen links (x +): zwei Ringe an einer kurzen Kette (nur Polizei)
  if (polizei) {
    for (const [dy, dz] of [[-0.06, 0.02], [-0.16, 0.05]]) {
      const ring = teil(new THREE.TorusGeometry(0.052, 0.012, 6, 16), silberM, koerper, RUMPF_R + 0.06, dy - 0.04, dz);
      ring.rotation.y = Math.PI / 2;
    }
    teil(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 5), silberM, koerper, RUMPF_R + 0.06, -0.15, 0.035);
  }
  // Mütze (am Kopf, eigene Gruppe): Krone weitet sich nach oben, Schirm, goldenes Band, Stern vorn
  const muetze = new THREE.Group();
  av.kopf.add(muetze);
  const kroneY = KOPF_R * 0.86;
  if (A.streifen) {
    // Feuerwehrhelm: rote Kuppel über dem Oberkopf, breiter Rand, nach hinten länger (Nackenschutz), Abzeichen vorn
    const rot = m({ color: "#c8241c", roughness: 0.3, emissive: "#5a0a08", emissiveIntensity: 0.45 });
    teil(new THREE.SphereGeometry(KOPF_R + 0.05, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), rot, muetze, 0, 0.02, 0);
    const rand = teil(new THREE.CylinderGeometry(0.5, 0.52, 0.03, 32), rot, muetze, 0, 0.2, -0.05);
    rand.rotation.x = -0.12;
    teil(new THREE.BoxGeometry(0.09, 0.1, 0.02), goldM, muetze, 0, 0.36, Math.sqrt((KOPF_R + 0.05) ** 2 - 0.36 ** 2) + 0.012).rotation.x = -0.75;
  } else if (A.kreuz) {
    // Haube der Krankenschwester: kleines weißes Schiffchen oben, vorn ein rotes Kreuz
    const weiss = m({ color: "#ffffff", emissive: "#d8dde6", emissiveIntensity: 0.35 });
    const haube = teil(new THREE.BoxGeometry(0.42, 0.13, 0.2), weiss, muetze, 0, KOPF_R - 0.02, 0.06);
    haube.rotation.x = -0.35;
    const rot = m({ color: A.kreuz, emissive: A.kreuz, emissiveIntensity: 0.4 });
    const vorn = new THREE.Group();
    vorn.position.set(0, KOPF_R + 0.01, 0.17);
    vorn.rotation.x = -0.35;
    muetze.add(vorn);
    teil(new THREE.BoxGeometry(0.035, 0.09, 0.012), rot, vorn);
    teil(new THREE.BoxGeometry(0.09, 0.035, 0.012), rot, vorn, 0, 0, 0.001);
  } else {
    teil(new THREE.CylinderGeometry(0.37, 0.335, 0.2, 28), jackeM, muetze, 0, kroneY, -0.02);
    const band = teil(new THREE.TorusGeometry(0.342, 0.022, 6, 32), goldM, muetze, 0, kroneY - 0.07, -0.02);
    band.rotation.x = Math.PI / 2;
    const schirm = teil(new THREE.CylinderGeometry(0.24, 0.24, 0.022, 20, 1, false, -Math.PI / 2, Math.PI), lederM, muetze, 0, kroneY - 0.1, 0.24);
    schirm.rotation.x = 0.28;
    const mStern = teil(sternGeo(0.075, 0.032), goldM, muetze, 0, kroneY + 0.01, 0.34);
    mStern.rotation.x = -0.12;
  }
  if (av.hut) av.hut.visible = false;
  for (const o of av.outfitTeile || []) if (o) o.visible = false;
  return {
    muetze,
    /** Griff der Pistole im Holster (ausblenden, solange die Hand sie hält). */
    griff,
    /** Die Mütze auf einen anderen Kopf setzen (beim Ausziehen behält man sie). */
    muetzeAuf(kopf) {
      kopf.add(muetze);
    },
    dispose() {
      koerper.removeFromParent();
      muetze.removeFromParent();
      for (const x of [...geos, ...mats]) x.dispose();
    },
  };
}

/**
 * Pistole für die Hand (Lauf nach vorn, +z): Griff schräg, Schlitten mit Kimme und Korn, Abzugsbügel, Mündung.
 * → Gruppe (an die Hand gehängt) mit dispose()
 */
/**
 * Was die Truppe in der Hand hält: Polizei die Pistole, Feuerwehr ein Strahlrohr mit Schlauch, Sanitäter eine
 * Riesenspritze (alle mit dem Lauf nach vorn, +z).
 */
export function baueWaffe(hand, art = "polizei") {
  if (art === "feuerwehr" || art === "sanitaeter") return baueGeraet(hand, art);
  return bauePistole(hand);
}
function baueGeraet(hand, art) {
  const g = new THREE.Group();
  const geos = [];
  const mats = [];
  const teil = (geo, mat, x, y, z) => {
    geos.push(geo);
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  };
  if (art === "feuerwehr") {
    const messing = new THREE.MeshStandardMaterial({ color: "#d9a93a", metalness: 0.8, roughness: 0.3, emissive: "#6a4a10", emissiveIntensity: 0.5 });
    const schlauchM = new THREE.MeshStandardMaterial({ color: "#c8241c", roughness: 0.6, emissive: "#4a0806", emissiveIntensity: 0.4 });
    mats.push(messing, schlauchM);
    teil(new THREE.CylinderGeometry(0.03, 0.045, 0.3, 14), messing, 0, 0.04, 0.12).rotation.x = Math.PI / 2;
    teil(new THREE.TorusGeometry(0.05, 0.014, 6, 14), messing, 0, 0.04, 0.0);
    const weg = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.04, -0.03), new THREE.Vector3(0, -0.05, -0.15), new THREE.Vector3(0.05, -0.35, -0.2), new THREE.Vector3(0.1, -0.7, -0.12)]);
    teil(new THREE.TubeGeometry(weg, 16, 0.035, 8), schlauchM, 0, 0, 0);
  } else {
    const glas = new THREE.MeshStandardMaterial({ color: "#bfe6ff", roughness: 0.1, transparent: true, opacity: 0.55, emissive: "#3a6a8a", emissiveIntensity: 0.4 });
    const weiss = new THREE.MeshStandardMaterial({ color: "#f4f6f8", roughness: 0.4, emissive: "#9aa3ad", emissiveIntensity: 0.3 });
    const stahl = new THREE.MeshStandardMaterial({ color: "#d4d8de", metalness: 0.85, roughness: 0.2 });
    mats.push(glas, weiss, stahl);
    teil(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 14), glas, 0, 0.04, 0.12).rotation.x = Math.PI / 2;
    teil(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6), weiss, 0, 0.04, -0.06).rotation.x = Math.PI / 2;
    teil(new THREE.CylinderGeometry(0.04, 0.04, 0.015, 12), weiss, 0, 0.04, -0.12).rotation.x = Math.PI / 2;
    teil(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 5), stahl, 0, 0.04, 0.31).rotation.x = Math.PI / 2;
  }
  g.scale.setScalar(1.7);
  g.position.set(0, -0.09, 0.1);
  hand.add(g);
  g.dispose = () => {
    g.removeFromParent();
    for (const x of [...geos, ...mats]) x.dispose();
  };
  return g;
}
function bauePistole(hand) {
  const g = new THREE.Group();
  const geos = [];
  const mats = [];
  const teil = (geo, mat, x, y, z) => {
    geos.push(geo);
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  };
  const schwarz = new THREE.MeshStandardMaterial({ color: "#16171c", metalness: 0.6, roughness: 0.35 });
  const grau = new THREE.MeshStandardMaterial({ color: "#4a4f5a", metalness: 0.85, roughness: 0.22, emissive: "#22252b", emissiveIntensity: 0.4 });
  mats.push(schwarz, grau);
  const griff = teil(new THREE.BoxGeometry(0.052, 0.14, 0.075), schwarz, 0, -0.02, -0.01);
  griff.rotation.x = -0.28;
  teil(new THREE.BoxGeometry(0.056, 0.055, 0.25), grau, 0, 0.075, 0.08); // Schlitten
  teil(new THREE.BoxGeometry(0.05, 0.035, 0.2), schwarz, 0, 0.035, 0.07); // Rahmen unter dem Schlitten
  const muendung = teil(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 10), schwarz, 0, 0.078, 0.211);
  muendung.rotation.x = Math.PI / 2;
  const buegel = teil(new THREE.TorusGeometry(0.03, 0.0065, 5, 12, Math.PI), schwarz, 0, 0.02, 0.045);
  buegel.rotation.set(0, Math.PI / 2, Math.PI);
  teil(new THREE.BoxGeometry(0.01, 0.014, 0.012), schwarz, 0, 0.108, 0.19); // Korn
  teil(new THREE.BoxGeometry(0.04, 0.012, 0.012), schwarz, 0, 0.108, -0.035); // Kimme
  // Die Hand ist eine Kugel mit 0,14 Halbmesser — darin verschwand die Pistole ganz (Nutzer: „die Griffe sieht man bei
  // den dicken Händen nicht“). Größer und tiefer gesetzt: Der Griff schaut unten aus der Faust, Schlitten und Lauf vorn.
  g.scale.setScalar(1.7);
  g.position.set(0, -0.09, 0.1);
  hand.add(g);
  g.dispose = () => {
    g.removeFromParent();
    for (const x of [...geos, ...mats]) x.dispose();
  };
  return g;
}
