// scene/barDinge.js — Bauteile rund um Bar und Sofa: das Glas in der Hand, Pfützen und der Schwall beim Kotzen, rote
// Wangen, die Bemalung im Gesicht, „Zzz“ und Bläschen über dem Kopf. Die Szene (saalSzene.js) hängt sie an die Figuren.
//
// Maße der Figur-Teile in Einheiten des Blobs (Kopf: Kugel mit Radius 0,43, das Gesicht zeigt nach +z).
import * as THREE from "three";
import { GETRAENKE } from "../bar.js";
import { DEKO, REZEPTE, rezeptFarbe } from "../schicht.js";

// ── Glas ────────────────────────────────────────────────────────────────────────────────────────────────────────
const GLAS_MAT = () => new THREE.MeshStandardMaterial({ color: "#dff2ff", roughness: 0.15, transparent: true, opacity: 0.32, depthWrite: false });
/**
 * Weicher runder Schein (für das Leuchten des Hausdrinks). Jedes Glas bekommt eine eigene Textur: Beim Wegräumen
 * entsorgt die Szene alles, was am Glas hängt — eine geteilte Textur wäre danach für alle anderen weg.
 */
function scheinTextur() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d");
  const v = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  v.addColorStop(0, "rgba(255,255,255,0.9)");
  v.addColorStop(0.4, "rgba(255,255,255,0.35)");
  v.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = v;
  g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Eis (Glas aus Eis, Eisbrocken im Glas): bläulich, halb durchsichtig, glatt. */
const EIS_MAT = () => new THREE.MeshStandardMaterial({ color: "#bfe6ff", roughness: 0.12, transparent: true, opacity: 0.62, side: THREE.DoubleSide });

/**
 * Dampf über einem heißen Getränk: drei weiche Schwaden, die über dem Rand (Höhe y) aufsteigen, größer werden und
 * vergehen. → tick(zeit, an) für jedes Bild. Die Textur gehört dem Glas (siehe scheinTextur).
 */
function dampfUeber(group, y) {
  const map = scheinTextur();
  const schwaden = [0, 1, 2].map((i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: "#ffffff", transparent: true, opacity: 0, depthWrite: false }));
    s.position.set((i - 1) * 0.018, y, 0);
    s.scale.setScalar(0.06);
    group.add(s);
    return s;
  });
  return (zeit, an) => {
    schwaden.forEach((s, i) => {
      const p = (zeit * 0.45 + i / 3) % 1;
      s.visible = an;
      s.position.set(Math.sin(zeit * 1.3 + i * 2.1) * 0.02 * p + (i - 1) * 0.018, y + p * 0.2, 0);
      s.scale.setScalar(0.05 + 0.11 * p);
      s.material.opacity = 0.5 * (1 - p) * Math.min(1, p * 6);
    });
  };
}

/** Zylinder, dessen Nullpunkt am Boden liegt (so lässt sich der Inhalt über scale.y leeren). */
function vomBoden(r0, r1, h, seg = 14) {
  const g = new THREE.CylinderGeometry(r0, r1, h, seg);
  g.translate(0, h / 2, 0);
  return g;
}

/**
 * Inhalt eines Glases, das oben und unten verschieden weit ist (rOben, rUnten). setze(a) füllt ihn bis zum Anteil a:
 * Er wird flacher UND oben so weit, wie das Glas an dieser Höhe ist. (Bis 27.11.2026 wurde er nur in der Höhe
 * gestaucht und blieb oben so breit wie voll — im spitzen Cocktailkelch stand er dann unten seitlich durch das Glas
 * hindurch, Meldung des Nutzers.) → { geo, setze(a), weite(a): Radius der Oberfläche beim Anteil a }
 */
function fuellung(rOben, rUnten, h, seg) {
  const geo = vomBoden(rOben, rUnten, h, seg);
  const pos = geo.attributes.position;
  const ur = Float32Array.from(pos.array);
  const weite = (a) => rUnten + (rOben - rUnten) * a;
  let stand = 1;
  return {
    geo,
    weite,
    setze(a) {
      if (Math.abs(a - stand) < 0.004) return;
      stand = a;
      for (let i = 0; i < pos.count; i += 1) {
        const y = ur[i * 3 + 1];
        const voll = weite(y / h);
        const k = voll > 1e-6 ? weite((y * a) / h) / voll : 1;
        pos.setXYZ(i, ur[i * 3] * k, y * a, ur[i * 3 + 2] * k);
      }
      pos.needsUpdate = true;
      geo.computeBoundingSphere();
    },
  };
}

/**
 * Welche Cocktail-Sorte ein Glas zeigt (Barkeeper-Schicht, Runde 78: pk:glas sorte = Rezept aus ../schicht.js). Nur
 * bekannte Cocktails, sonst null — die Szene vergleicht damit, ob das Glas in der Hand neu gebaut werden muss.
 */
export const glasSorte = (art, sorte) => (art === "cocktail" && typeof sorte === "string" && Object.hasOwn(REZEPTE, sorte) && REZEPTE[sorte].art === "cocktail" ? sorte : null);

/** Deko am Glasrand (Barkeeper-Schicht): kleine Stücke in der Farbe aus ../schicht.js DEKO. */
function dekoAmRand(group, deko, rand, oben) {
  const mat = (id) => new THREE.MeshStandardMaterial({ color: DEKO[id].farbe, roughness: 0.6 });
  for (const id of deko) {
    if (id === "minzzweig") {
      // zwei Blätter, die über den Rand ragen
      const m = mat(id);
      [[0.3, 0.012, 0.4], [-0.5, -0.008, -0.9]].forEach(([w, dy, dreh]) => {
        const blatt = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), m);
        blatt.scale.set(1, 0.32, 0.55);
        blatt.position.set(Math.cos(w) * rand * 0.55, oben + 0.02 + dy, Math.sin(w) * rand * 0.55);
        blatt.rotation.set(0.5, dreh, 0.6);
        group.add(blatt);
      });
    } else if (id === "orange") {
      // Scheibe, die auf dem Rand steckt (halb außen, halb innen)
      const scheibe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 16), mat(id));
      scheibe.rotation.x = Math.PI / 2;
      scheibe.position.set(rand - 0.004, oben - 0.012, 0);
      group.add(scheibe);
    } else if (id === "kirsche") {
      const kirsche = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), mat(id));
      kirsche.position.set(-rand * 0.98, oben + 0.004, 0.01);
      group.add(kirsche);
    } else if (id === "ananasstueck") {
      const stueck = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.022), mat(id));
      stueck.position.set(-rand + 0.012, oben - 0.006, 0);
      stueck.rotation.z = 0.5;
      group.add(stueck);
    }
    // (Schirmchen: hat der Kelch ohnehin; Kaffeebohnen schwimmen im Glas — siehe baueGlas)
  }
}

/**
 * Ein Glas für die Hand (art: jedes aus bar.js GETRAENKE). → { group, art, sorte, setze(anteil), leuchte?(zeit, takt) }
 * — anteil 0…1 ist der Füllstand; leuchte beim Hausdrink und bei allem, was dampft (jedes Bild). Der Nullpunkt liegt dort, wo die Hand greift.
 * sorte (nur beim Cocktail, Barkeeper-Schicht Runde 78): das Rezept aus ../schicht.js — Farbe aus den Zutaten, Glas
 * wie im Rezept (Longdrink, Schale, sonst der Kelch mit Schirmchen), Eis und Deko.
 */
export function baueGlas(art, sorte = null) {
  const g = GETRAENKE[art] || GETRAENKE.bier;
  const s = glasSorte(art, sorte);
  const rezept = s ? REZEPTE[s] : null;
  const group = new THREE.Group();
  const saft = new THREE.MeshStandardMaterial({ color: s ? rezeptFarbe(s) : g.farbe, roughness: 0.35 });
  let inhalt;
  let fuell;
  let schaum = null;
  let hoch;
  let leuchte = null;
  let schwimmer = null; // was auf der Oberfläche treibt (Eisbrocken)
  let dampf = null; // heiße Getränke: Schwaden über dem Rand (läuft über `leuchte`, jedes Bild)
  if (rezept?.glas === "longdrink") {
    // Longdrink (Mojito, Tequila Sunrise, Cuba Libre, Blue Lagoon): hohes gerades Glas mit Halm, Eis obenauf
    hoch = 0.21;
    const glas = new THREE.Mesh(vomBoden(0.064, 0.058, 0.27, 16), GLAS_MAT());
    fuell = fuellung(0.057, 0.052, hoch, 16);
    inhalt = new THREE.Mesh(fuell.geo, saft);
    inhalt.position.y = 0.012;
    const halm = new THREE.Mesh(vomBoden(0.0065, 0.0065, 0.33, 6), new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.6 }));
    halm.position.set(-0.022, 0.03, 0.012);
    halm.rotation.z = 0.17;
    group.add(glas, inhalt, halm);
    if (rezept.eis === "wuerfel") {
      const eis = EIS_MAT();
      schwimmer = [[-0.018, 0.012, 0.5], [0.022, -0.016, 1.2]].map(([x, z, dreh]) => {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.04, 0.042), eis);
        w.position.set(x, 0, z);
        w.rotation.set(0.3, dreh, 0.2);
        return w;
      });
    } else if (rezept.eis === "crushed") {
      // gestoßenes Eis: eine unruhige helle Schicht obenauf
      const brei = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05, 0), EIS_MAT());
      brei.scale.set(1, 0.38, 1);
      schwimmer = [brei];
    }
    if (schwimmer) group.add(...schwimmer);
    dekoAmRand(group, rezept.deko, 0.064, 0.282);
    group.position.set(0, 0.06, 0.04);
  } else if (rezept?.glas === "schale") {
    // Cocktailschale (Espresso Martini): flache Schale auf dem Stiel, obenauf Crema mit drei Kaffeebohnen
    hoch = 0.055;
    const glasM = GLAS_MAT();
    const stiel = new THREE.Mesh(vomBoden(0.011, 0.011, 0.1, 8), glasM);
    const fuss = new THREE.Mesh(vomBoden(0.055, 0.06, 0.012, 14), glasM);
    const schale = new THREE.Mesh(vomBoden(0.108, 0.03, 0.07, 18), glasM);
    schale.position.y = 0.1;
    fuell = fuellung(0.096, 0.03, hoch, 18);
    inhalt = new THREE.Mesh(fuell.geo, saft);
    inhalt.position.y = 0.104;
    schaum = new THREE.Mesh(vomBoden(0.096, 0.095, 0.01, 18), new THREE.MeshStandardMaterial({ color: "#b98d61", roughness: 0.9 }));
    const bohne = new THREE.MeshStandardMaterial({ color: DEKO.bohnen.farbe, roughness: 0.5 });
    schwimmer = [[-0.022, 0.006], [0.018, 0.016], [0.006, -0.02]].map(([x, z], i) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), bohne);
      b.scale.set(1, 0.7, 1.45);
      b.position.set(x, 0, z);
      b.rotation.y = i * 1.3;
      return b;
    });
    group.add(fuss, stiel, schale, inhalt, schaum, ...schwimmer);
    group.position.set(0, 0.02, 0.04);
  } else if (art === "cocktail") {
    // Kelch auf einem Stiel, darin ein Schirmchen
    hoch = 0.13;
    const stiel = new THREE.Mesh(vomBoden(0.012, 0.012, 0.11, 8), GLAS_MAT());
    const fuss = new THREE.Mesh(vomBoden(0.06, 0.065, 0.012, 14), stiel.material);
    const kelch = new THREE.Mesh(vomBoden(0.115, 0.02, 0.15, 16), stiel.material);
    kelch.position.y = 0.11;
    fuell = fuellung(0.1, 0.022, hoch, 16);
    inhalt = new THREE.Mesh(fuell.geo, saft);
    inhalt.position.y = 0.115;
    const stock = new THREE.Mesh(vomBoden(0.006, 0.006, 0.2, 6), new THREE.MeshStandardMaterial({ color: "#e9dcc0", roughness: 0.8 }));
    stock.position.set(0.05, 0.14, 0);
    stock.rotation.z = -0.35;
    const schirm = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.035, 10), new THREE.MeshStandardMaterial({ color: "#ffd23f", roughness: 0.7, side: THREE.DoubleSide }));
    schirm.position.set(0.118, 0.33, 0);
    schirm.rotation.z = -0.35;
    group.add(fuss, stiel, kelch, inhalt, stock, schirm);
    if (rezept) dekoAmRand(group, rezept.deko, 0.115, 0.26); // (Piña Colada: dazu das Ananasstück am Rand)
    group.position.set(0, 0.02, 0.04);
  } else if (art === "trichter") {
    // Trichter mit Schlauch: Die Hand greift am Hals; beim Trinken hält man ihn über den Kopf, der Schlauch reicht
    // zum Mund (die Szene hebt dafür die Hand, saalSzene.js haltung)
    hoch = 0.17;
    const plastik = new THREE.MeshStandardMaterial({ color: "#ff7a1a", roughness: 0.45, side: THREE.DoubleSide });
    const kegel = new THREE.CylinderGeometry(0.19, 0.03, 0.22, 18, 1, true);
    kegel.translate(0, 0.11, 0);
    const rand = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.012, 6, 20), plastik);
    rand.rotation.x = Math.PI / 2;
    rand.position.y = 0.22;
    fuell = fuellung(0.16, 0.03, hoch, 16);
    inhalt = new THREE.Mesh(fuell.geo, saft);
    inhalt.position.y = 0.02;
    schaum = new THREE.Mesh(vomBoden(0.16, 0.155, 0.025, 16), new THREE.MeshStandardMaterial({ color: "#fff8e6", roughness: 0.9 }));
    const schlauch = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 8), new THREE.MeshStandardMaterial({ color: "#e8f4ff", roughness: 0.3, transparent: true, opacity: 0.8 }));
    schlauch.position.y = -0.18;
    group.add(new THREE.Mesh(kegel, plastik), rand, inhalt, schaum, schlauch);
    group.position.set(0, 0.1, 0.04);
  } else if (art === "kurzer") {
    hoch = 0.075;
    const glas = new THREE.Mesh(vomBoden(0.045, 0.036, 0.1, 12), GLAS_MAT());
    fuell = fuellung(0.039, 0.032, hoch, 12);
    inhalt = new THREE.Mesh(fuell.geo, saft);
    inhalt.position.y = 0.012;
    group.add(glas, inhalt);
    group.position.set(0, 0.12, 0.04);
  } else if (art === "haus") {
    // Hausdrink (Geheimnis an der Bar): ein hohes Glas mit Halm; der Inhalt leuchtet selbst und springt auf jeden Schlag
    // eine Farbe im Regenbogen weiter, mit einem kurzen Aufblitzen (Nutzer 27.11.2026: „im Regenbogentakt leuchten“).
    // Leuchtet ohne Licht (MeshBasic, ohne Tonwert): auch im Schwarzlicht zu sehen.
    hoch = 0.24;
    const glas = new THREE.Mesh(vomBoden(0.07, 0.058, 0.3, 16), GLAS_MAT());
    const leucht = new THREE.MeshBasicMaterial({ color: g.farbe, toneMapped: false });
    fuell = fuellung(0.063, 0.052, hoch, 16);
    inhalt = new THREE.Mesh(fuell.geo, leucht);
    inhalt.position.y = 0.012;
    const halm = new THREE.Mesh(vomBoden(0.008, 0.008, 0.36, 6), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }));
    halm.position.set(0.022, 0.03, 0);
    halm.rotation.z = -0.16;
    // ein weicher Schein in derselben Farbe rund ums Glas (ohne ihn wirkte der Inhalt nur bunt, nicht leuchtend)
    const schein = new THREE.Sprite(new THREE.SpriteMaterial({ map: scheinTextur(), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    schein.position.y = 0.15;
    schein.scale.setScalar(0.5);
    group.add(glas, inhalt, halm, schein);
    group.position.set(0, 0.05, 0.04);
    const farbe = new THREE.Color();
    const weiss = new THREE.Color("#ffffff");
    leuchte = (zeit, takt) => {
      // ohne Musik wandert die Farbe langsam weiter; mit Musik ein Schritt je Schlag, kurz heller auf dem Schlag
      const schlag = takt === null || takt === undefined ? zeit * 1.6 : takt;
      const im = schlag - Math.floor(schlag);
      farbe.setHSL((Math.floor(schlag) * 0.137) % 1, 1, 0.55);
      farbe.multiplyScalar(1 + 1.4 * Math.pow(1 - im, 4));
      leucht.color.copy(farbe);
      halm.material.color.copy(farbe).lerp(weiss, 0.6);
      schein.material.color.copy(farbe);
    };
  } else if (art === "mass") {
    // Maßkrug vom Bierstand der Festwiese (Runde 60): dickes Glas, Henkel, hohe Schaumkrone
    hoch = 0.25;
    const glas = new THREE.Mesh(vomBoden(0.105, 0.1, 0.31, 16), GLAS_MAT());
    const henkel = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 6, 14, Math.PI), glas.material);
    henkel.rotation.z = -Math.PI / 2;
    henkel.position.set(0.105, 0.155, 0);
    fuell = fuellung(0.094, 0.09, hoch, 16);
    inhalt = new THREE.Mesh(fuell.geo, saft);
    inhalt.position.y = 0.02;
    schaum = new THREE.Mesh(vomBoden(0.097, 0.094, 0.055, 16), new THREE.MeshStandardMaterial({ color: "#fff8e6", roughness: 0.9 }));
    group.add(glas, henkel, inhalt, schaum);
    group.position.set(0, 0.05, 0.04);
  } else if (art === "gluehwein") {
    // Glühweinbecher: ein Becher aus Steingut mit Henkel, der Wein bis knapp unter den Rand
    hoch = 0.1;
    const ton = new THREE.MeshStandardMaterial({ color: "#2c4a6e", roughness: 0.7, side: THREE.DoubleSide });
    const becher = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.13, 14, 1, true).translate(0, 0.065, 0), ton);
    const grund = new THREE.Mesh(vomBoden(0.052, 0.052, 0.01, 14), ton);
    const henkel = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.011, 6, 12, Math.PI), ton);
    henkel.rotation.z = -Math.PI / 2;
    henkel.position.set(0.06, 0.065, 0);
    fuell = fuellung(0.057, 0.05, hoch, 14);
    inhalt = new THREE.Mesh(fuell.geo, saft);
    inhalt.position.y = 0.012;
    group.add(becher, grund, henkel, inhalt);
    group.position.set(0, 0.1, 0.04);
    dampf = dampfUeber(group, 0.14);
  } else if (art === "eiswodka") {
    // Eisbar (Runde 62): ein Glas AUS Eis — sechskantiger Block, oben offen, der Wodka in der Mulde. Die Wand steht
    // frei um den Sockel (der ist schmaler): nichts liegt in derselben Ebene.
    hoch = 0.085;
    const eis = EIS_MAT();
    const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.125, 6, 1, true).translate(0, 0.0625, 0), eis);
    const sockel = new THREE.Mesh(vomBoden(0.05, 0.05, 0.026, 6), eis);
    sockel.position.y = 0.002;
    fuell = fuellung(0.044, 0.04, hoch, 12);
    inhalt = new THREE.Mesh(fuell.geo, saft);
    inhalt.position.y = 0.03;
    group.add(wand, sockel, inhalt);
    group.position.set(0, 0.11, 0.04);
  } else if (art === "eisbock") {
    // Eisbar: dunkles Bier im gefrosteten Krug — das Glas ist milchig beschlagen, mit Henkel und Schaumkrone
    hoch = 0.19;
    const frost = new THREE.MeshStandardMaterial({ color: "#f2faff", roughness: 0.85, transparent: true, opacity: 0.42, depthWrite: false });
    const glas = new THREE.Mesh(vomBoden(0.088, 0.082, 0.245, 16), frost);
    const henkel = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 6, 14, Math.PI), frost);
    henkel.rotation.z = -Math.PI / 2;
    henkel.position.set(0.088, 0.125, 0);
    fuell = fuellung(0.078, 0.073, hoch, 16);
    inhalt = new THREE.Mesh(fuell.geo, saft);
    inhalt.position.y = 0.018;
    schaum = new THREE.Mesh(vomBoden(0.081, 0.078, 0.045, 16), new THREE.MeshStandardMaterial({ color: "#f3e3c2", roughness: 0.9 }));
    group.add(glas, henkel, inhalt, schaum);
    group.position.set(0, 0.06, 0.04);
  } else if (art === "gletscher") {
    // Eisbar: blauer Cocktail im breiten Becherglas, darauf treiben zwei Eisbrocken (sie sinken mit dem Füllstand)
    hoch = 0.12;
    const glas = new THREE.Mesh(vomBoden(0.088, 0.07, 0.17, 16), GLAS_MAT());
    fuell = fuellung(0.079, 0.064, hoch, 16);
    inhalt = new THREE.Mesh(fuell.geo, saft);
    inhalt.position.y = 0.014;
    const eis = EIS_MAT();
    const brocken1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 0.055), eis);
    brocken1.position.set(-0.022, 0, 0.012);
    brocken1.rotation.set(0.5, 0.4, 0.3);
    const brocken2 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.05), eis);
    brocken2.position.set(0.03, 0, -0.02);
    brocken2.rotation.set(-0.3, 1.1, 0.6);
    schwimmer = [brocken1, brocken2];
    const halm = new THREE.Mesh(vomBoden(0.007, 0.007, 0.25, 6), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 }));
    halm.position.set(0.04, 0.02, 0.03);
    halm.rotation.z = -0.2;
    group.add(glas, inhalt, brocken1, brocken2, halm);
    group.position.set(0, 0.09, 0.04);
  } else if (art === "jagertee") {
    // Eisbar: heißer Tee mit Schuss im Teeglas mit Henkel — klar, damit man den Tee sieht; er dampft
    hoch = 0.11;
    const glas = new THREE.Mesh(vomBoden(0.064, 0.056, 0.14, 14), GLAS_MAT());
    const metall = new THREE.MeshStandardMaterial({ color: "#c9b072", roughness: 0.4, metalness: 0.7 });
    const henkel = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.009, 6, 12, Math.PI), metall);
    henkel.rotation.z = -Math.PI / 2;
    henkel.position.set(0.066, 0.07, 0);
    // (Fassung: ein Reif um das untere Drittel, etwas weiter als das Glas)
    const reif = new THREE.Mesh(new THREE.CylinderGeometry(0.0655, 0.0625, 0.03, 14, 1, true).translate(0, 0.045, 0), metall);
    reif.material.side = THREE.DoubleSide;
    fuell = fuellung(0.057, 0.051, hoch, 14);
    inhalt = new THREE.Mesh(fuell.geo, saft);
    inhalt.position.y = 0.014;
    group.add(glas, henkel, reif, inhalt);
    group.position.set(0, 0.1, 0.04);
    dampf = dampfUeber(group, 0.15);
  } else {
    // Bierglas mit Schaumkrone
    hoch = 0.2;
    const glas = new THREE.Mesh(vomBoden(0.085, 0.066, 0.27, 14), GLAS_MAT());
    fuell = fuellung(0.076, 0.06, hoch, 14);
    inhalt = new THREE.Mesh(fuell.geo, saft);
    inhalt.position.y = 0.014;
    schaum = new THREE.Mesh(vomBoden(0.079, 0.076, 0.04, 14), new THREE.MeshStandardMaterial({ color: "#fff8e6", roughness: 0.9 }));
    group.add(glas, inhalt, schaum);
    group.position.set(0, 0.07, 0.04);
  }
  const boden = inhalt.position.y;
  const schaumVoll = fuell.weite(1);
  if (dampf) leuchte = (zeit) => dampf(zeit, inhalt.visible);
  // Getränke der Eisbar tragen einen Teil ihrer Farbe selbst: Die Eisbar hat kaum Licht für das, was man in der Hand
  // hält (ihre Wände leuchten selbst) — ohne das waren Tee, Schaum und der blaue Cocktail im Bild fast schwarz.
  if (g.nur === "eis") {
    group.traverse((o) => {
      if (!o.isMesh || !o.material.emissive) return;
      o.material.emissive.copy(o.material.color);
      // (dünnes Glas nur schwach: sonst liegt es wie Milch vor dem Inhalt)
      o.material.emissiveIntensity = o.material.transparent && o.material.opacity < 0.6 ? 0.12 : 0.45;
    });
  }
  return {
    group,
    art,
    sorte: s,
    setze(anteil) {
      const a = Math.max(0, Math.min(1, anteil));
      inhalt.visible = a > 0.02;
      fuell.setze(Math.max(0.02, a));
      // (Eisbrocken treiben zur Hälfte eingetaucht; im leeren Glas liegen sie am Boden)
      if (schwimmer) for (const s of schwimmer) s.position.y = boden + Math.max(0.03, hoch * a + 0.006);
      if (schaum) {
        schaum.visible = a > 0.02;
        schaum.position.y = boden + hoch * a;
        // die Krone liegt auf der Oberfläche: so weit wie das Glas an dieser Höhe
        const k = fuell.weite(a) / schaumVoll;
        schaum.scale.set(k, 1, k);
      }
    },
    leuchte,
  };
}

// ── Pfützen ─────────────────────────────────────────────────────────────────────────────────────────────────────
const PFUETZEN = 8;
const PFUETZE_R = 0.8;
/**
 * Pfützen am Boden. → { setze(liste), dazu(p), update(t), trifft(x, z, t), dispose } — Zeiten in Serverzeit (ms).
 * bodenHoehe(x, z): wie hoch der Boden dort liegt (die Tanzfläche liegt höher als der Estrich — darunter sähe man nichts).
 */
export function createPfuetzen(scene, bodenHoehe = () => 0) {
  // ein unrunder Fleck: Kreis mit verzogenem Rand
  const geo = new THREE.CircleGeometry(1, 22);
  const pos = geo.attributes.position;
  for (let i = 1; i < pos.count; i += 1) {
    const w = Math.atan2(pos.getY(i), pos.getX(i));
    const f = 1 + Math.sin(w * 3 + 0.7) * 0.14 + Math.sin(w * 5 + 2) * 0.09;
    pos.setXY(i, pos.getX(i) * f, pos.getY(i) * f);
  }
  geo.rotateX(-Math.PI / 2);
  const flecken = Array.from({ length: PFUETZEN }, () => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#96a83a", roughness: 0.22, metalness: 0.1, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  });
  const liste = new Map(); // nr -> { nr, x, z, ab, bis }
  const dazu = (p) => {
    if (p && Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.bis)) liste.set(p.nr, p);
  };
  return {
    dazu,
    setze(alle) {
      for (const p of Array.isArray(alle) ? alle : []) dazu(p);
    },
    update(t) {
      for (const [nr, p] of liste) if (t >= p.bis) liste.delete(nr);
      const da = [...liste.values()].slice(-PFUETZEN);
      flecken.forEach((m, i) => {
        const p = da[i];
        if (!p || t < p.ab) {
          m.visible = false;
          return;
        }
        m.visible = true;
        // läuft in gut einer Sekunde auseinander, trocknet in den letzten Sekunden weg
        const auf = Math.min(1, (t - p.ab) / 1300);
        // knapp über dem Boden; jede ein wenig höher als die vorige (übereinander liegende flimmern sonst)
        m.position.set(p.x, bodenHoehe(p.x, p.z) + 0.016 + i * 0.001, p.z);
        m.rotation.y = p.nr * 2.4;
        m.scale.setScalar(PFUETZE_R * (0.25 + 0.75 * auf * (2 - auf)));
        m.material.opacity = 0.9 * Math.min(1, (p.bis - t) / 5000);
      });
    },
    /** Steht (x, z) in einer Pfütze, die schon da ist? */
    trifft(x, z, t) {
      for (const p of liste.values()) if (t >= p.ab + 800 && t < p.bis - 3000 && Math.hypot(p.x - x, p.z - z) < PFUETZE_R * 0.75) return true;
      return false;
    },
    dispose() {
      geo.dispose();
      for (const m of flecken) {
        m.removeFromParent();
        m.material.dispose();
      }
    },
  };
}

// ── Schwall ─────────────────────────────────────────────────────────────────────────────────────────────────────
const TROPFEN_JE = 24;
const GLEICHZEITIG = 4;
export const KOTZ_S = 1.5; // so lange dauert es
/**
 * Der Schwall beim Kotzen: Tropfen in einem Zeichenaufruf, ihre Bahn folgt allein aus der Zeit seit Beginn (so sehen
 * alle dasselbe, ohne dass etwas mitgeschrieben wird). → { update(faelle), dispose }
 */
export function createSchwall(scene) {
  const geo = new THREE.SphereGeometry(0.085, 7, 6);
  const mat = new THREE.MeshStandardMaterial({ color: "#a8b83c", roughness: 0.35 });
  const mesh = new THREE.InstancedMesh(geo, mat, TROPFEN_JE * GLEICHZEITIG);
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  const m4 = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  return {
    /** faelle: [{ x, y, z, r, seit, boden? }] — Mund (Welt), Blickrichtung, Sekunden seit Beginn, Höhe des Bodens dort. */
    update(faelle) {
      let n = 0;
      for (const f of faelle.slice(0, GLEICHZEITIG)) {
        const dx = Math.sin(f.r);
        const dz = Math.cos(f.r);
        for (let i = 0; i < TROPFEN_JE; i += 1) {
          const alter = f.seit - 0.25 - i * 0.042;
          if (alter < 0 || alter > 0.75) continue;
          const seit = Math.sin(i * 12.9898) * 0.22; // jeder Tropfen etwas zur Seite
          const weit = (1.5 + Math.cos(i * 4.1) * 0.35) * alter;
          v.set(f.x + dx * weit - dz * seit * alter, Math.max(0.05 + (f.boden || 0), f.y - 0.4 * alter - 4.9 * alter * alter), f.z + dz * weit + dx * seit * alter);
          const gross = 0.7 + ((i * 7) % 5) * 0.14;
          m4.compose(v, q, s.setScalar(gross));
          mesh.setMatrixAt(n, m4);
          n += 1;
        }
      }
      mesh.count = n;
      if (n) mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      mesh.removeFromParent();
      geo.dispose();
      mat.dispose();
    },
  };
}

// ── Gesicht: rote Wangen und Nase ───────────────────────────────────────────────────────────────────────────────
/** Rote Wangen und Nase am Kopf (kopf: das Kopf-Mesh der Figur). → { setze(staerke 0…1, nase) } */
export function baueWangen(kopf) {
  const mat = new THREE.MeshBasicMaterial({ color: "#ff3d5e", transparent: true, opacity: 0, depthWrite: false });
  const geo = new THREE.SphereGeometry(0.095, 12, 8);
  const teile = [-1, 1].map((vz) => {
    const m = new THREE.Mesh(geo, mat);
    // auf der Kopfkugel schräg unter den Augen, flach an den Kopf gedrückt
    m.position.set(vz * 0.25, -0.09, 0.335);
    m.lookAt(m.position.clone().multiplyScalar(3));
    m.scale.set(1, 0.72, 0.22);
    m.renderOrder = 2;
    kopf.add(m);
    return m;
  });
  const nase = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff2a45" }));
  nase.position.set(0, -0.045, 0.43);
  nase.visible = false;
  kopf.add(nase);
  return {
    setze(staerke, mitNase) {
      mat.opacity = Math.max(0, Math.min(1, staerke)) * 0.8;
      for (const m of teile) m.visible = mat.opacity > 0.02;
      nase.visible = !!mitNase;
    },
  };
}

// ── Bemalung im Gesicht ─────────────────────────────────────────────────────────────────────────────────────────
// Eine Kugelkappe knapp über der Kopfhaut, darauf ein gemaltes Bild. Die Mitte des Bilds ist die Gesichtsmitte; die
// Augen liegen bei (67 | 105) und (189 | 105), ihr Rand ist rund 45 Punkte weit.
const KAPPE = { phi: 1.6, theta: 1.5, r: 0.438 };
let kappeGeo = null;
const B = 256;

const stift = (c) => {
  c.strokeStyle = "#101014";
  c.fillStyle = "#101014";
  c.lineWidth = 6;
  c.lineCap = "round";
  c.lineJoin = "round";
};
const MALER = [
  // 0 Schnurrbart: zwei geschwungene Hälften mit gezwirbelten Enden
  (c) => {
    for (const vz of [-1, 1]) {
      c.beginPath();
      c.moveTo(128, 168);
      c.bezierCurveTo(128 + vz * 22, 150, 128 + vz * 52, 186, 128 + vz * 70, 158);
      c.bezierCurveTo(128 + vz * 58, 196, 128 + vz * 18, 190, 128, 172);
      c.fill();
      c.stroke();
    }
  },
  // 1 Brille: Kringel um beide Augen, Steg und Bügel
  (c) => {
    for (const x of [67, 189]) {
      c.beginPath();
      c.ellipse(x, 105, 52, 54, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(118, 98);
    c.quadraticCurveTo(128, 88, 138, 98);
    c.moveTo(15, 100);
    c.lineTo(2, 92);
    c.moveTo(241, 100);
    c.lineTo(254, 92);
    c.stroke();
  },
  // 2 Pimmel auf der Stirn
  (c) => {
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(116, 42, 11, 10, 0, 0, Math.PI * 2);
    c.ellipse(140, 42, 11, 10, 0, 0, Math.PI * 2);
    c.moveTo(118, 34);
    c.lineTo(118, 10);
    c.quadraticCurveTo(128, -2, 138, 10);
    c.lineTo(138, 34);
    c.moveTo(128, 6);
    c.lineTo(128, 12);
    c.stroke();
  },
  // 3 Herz auf der Wange
  (c) => {
    c.fillStyle = "#e02a52";
    c.beginPath();
    c.moveTo(44, 196);
    c.bezierCurveTo(14, 172, 26, 150, 44, 166);
    c.bezierCurveTo(62, 150, 74, 172, 44, 196);
    c.fill();
  },
  // 4 Schnurrhaare: je drei Striche
  (c) => {
    c.lineWidth = 4;
    c.beginPath();
    for (const vz of [-1, 1]) {
      for (const dy of [-16, 4, 24]) {
        c.moveTo(128 + vz * 44, 168 + dy * 0.3);
        c.lineTo(128 + vz * 112, 160 + dy);
      }
    }
    c.stroke();
    c.beginPath();
    c.arc(128, 156, 8, 0, Math.PI * 2);
    c.fill();
  },
  // 5 Narbe mit Nähten auf der anderen Wange
  (c) => {
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(188, 168);
    c.lineTo(232, 204);
    for (let i = 0; i < 4; i += 1) {
      const x = 194 + i * 11;
      const y = 173 + i * 9;
      c.moveTo(x + 7, y - 8);
      c.lineTo(x - 7, y + 8);
    }
    c.stroke();
  },
];

/** Bemalung am Kopf. → { setze(motive: number[]) } — das Bild wird nur neu gemalt, wenn sich die Liste ändert. */
export function baueBemalung(kopf) {
  if (!kappeGeo) kappeGeo = new THREE.SphereGeometry(KAPPE.r, 24, 18, Math.PI / 2 - KAPPE.phi / 2, KAPPE.phi, Math.PI / 2 - KAPPE.theta / 2 - 0.04, KAPPE.theta);
  const cv = document.createElement("canvas");
  cv.width = B;
  cv.height = B;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const mesh = new THREE.Mesh(kappeGeo, mat);
  mesh.visible = false;
  mesh.renderOrder = 1;
  kopf.add(mesh);
  let stand = "";
  return {
    setze(motive) {
      const neu = (motive || []).join(",");
      if (neu === stand) return;
      stand = neu;
      const c = cv.getContext("2d");
      c.clearRect(0, 0, B, B);
      for (const m of motive || []) {
        c.save();
        stift(c);
        MALER[m]?.(c);
        c.restore();
      }
      tex.needsUpdate = true;
      mesh.visible = !!neu;
    },
    dispose() {
      tex.dispose();
    },
  };
}

// ── Über dem Kopf: „Z“ beim Schlafen, Bläschen bei viel Rausch ──────────────────────────────────────────────────
let zeichenMat = null;
function zeichen() {
  if (zeichenMat) return zeichenMat;
  const bild = (malen) => {
    const cv = document.createElement("canvas");
    cv.width = 64;
    cv.height = 64;
    malen(cv.getContext("2d"));
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false });
  };
  zeichenMat = {
    z: bild((c) => {
      c.font = "900 54px sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.lineWidth = 8;
      c.strokeStyle = "#14121a";
      c.strokeText("Z", 32, 35);
      c.fillStyle = "#ffffff";
      c.fillText("Z", 32, 35);
    }),
    blase: bild((c) => {
      c.lineWidth = 5;
      c.strokeStyle = "#d8f4ff";
      c.fillStyle = "rgba(190, 235, 255, 0.28)";
      c.beginPath();
      c.arc(32, 32, 24, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(23, 23, 5, 0, Math.PI * 2);
      c.fillStyle = "#ffffff";
      c.fill();
    }),
  };
  return zeichenMat;
}

/**
 * Drei kleine Zeichen, die über dem Kopf aufsteigen (eltern: der Halter der Figur). → { zeige(art, time, versatz) }
 * art: "z" | "blase" | null. Größe statt Deckkraft blendet sie ein und aus — so teilen sich alle Figuren ein Material.
 */
export function baueSchweber(eltern) {
  const teile = [0, 1, 2].map(() => {
    const s = new THREE.Sprite(zeichen().z);
    s.visible = false;
    eltern.add(s);
    return s;
  });
  return {
    zeige(art, time, versatz = 0, hoch = 2.5) {
      teile.forEach((s, i) => {
        if (!art) {
          s.visible = false;
          return;
        }
        s.visible = true;
        s.material = zeichen()[art];
        const p = (((time * (art === "z" ? 0.42 : 0.6) + i / 3 + versatz) % 1) + 1) % 1;
        const gross = Math.sin(p * Math.PI) * (art === "z" ? 0.2 + p * 0.22 : 0.1 + i * 0.03);
        s.scale.setScalar(Math.max(0.001, gross));
        s.position.set(0.25 + p * 0.4 + Math.sin(p * 7 + i) * 0.08, hoch + p * (art === "z" ? 0.8 : 0.5), 0.1);
      });
    },
  };
}
