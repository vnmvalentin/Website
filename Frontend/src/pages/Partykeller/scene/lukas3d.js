// scene/lukas3d.js — Hau den Lukas im Spaßraum (seit 27.11.2026, ../lukas.js): Sockel mit Schlagfläche, ein Turm mit
// Skala (seit Runde 73 an der linken Wand vor den Dartscheiben), eine Schiene mit dem Klotz, oben die Glocke, an den Seiten Lämpchen, die bis zur erreichten
// Höhe aufleuchten, daneben die Tafel mit den besten Schlägen. Der Hammer liegt am Sockel, solange niemand spielt;
// wer spielt, hält einen eigenen (hammer() baut ihn, saalSzene.js hängt ihn an die Figur).
//
// Keine Lichter (feste Zahl): Lämpchen, Glocke und Skala leuchten selbst. Keine Flächen aufeinander: Skala 1 cm vor dem
// Turm, Schiene 4 cm davor, Rahmen der Tafel 2 cm vor der Wand.
import * as THREE from "three";
import { HAMMER_STIEL, LUKAS, LUKAS_STUFEN, LUKAS_TURM, klotzHoehe, lukasWelt } from "../lukas.js";

const LAMPEN = 12;

/**
 * @param {{ g: THREE.Group, F: number }} o g: Gruppe des Spaßraums, F: Höhe seines Bodens
 * → { ziel, hindernisse, update(dt, o), schlag(kraft, glocke), bestenliste(liste), hammer(), dispose }
 */
export function baueLukas({ g: raum, F }) {
  // eigene Gruppe: der Spaßraum verschmilzt seine direkten Teile je Material — Klotz, Kissen und Glocke bewegen sich
  // (seit Runde 73 gedreht: die Gruppe sitzt auf der Mitte der Schlagfläche und dreht sich zu LUKAS.blick; gebaut wird
  // darin wie vorher mit Blick nach −z — x, z unten sind Abstände von der Schlagfläche)
  const g = new THREE.Group();
  g.position.set(LUKAS.x, 0, LUKAS.z);
  g.rotation.y = LUKAS.blick + Math.PI;
  raum.add(g);
  const weg = [];
  const neu = (geo, m, x, y, z, eltern = g) => {
    weg.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    eltern.add(o);
    return o;
  };
  const mat = (m) => {
    weg.push(m);
    return m;
  };
  const holz = mat(new THREE.MeshStandardMaterial({ color: "#7a4a26", roughness: 0.7, emissive: "#3a2010", emissiveIntensity: 0.35 }));
  const dunkel = mat(new THREE.MeshStandardMaterial({ color: "#2a1a12", roughness: 0.8, emissive: "#140c08", emissiveIntensity: 0.3 }));
  const rot = mat(new THREE.MeshStandardMaterial({ color: "#d8262a", roughness: 0.4, emissive: "#5a0c0c", emissiveIntensity: 0.5 }));
  const stahl = mat(new THREE.MeshStandardMaterial({ color: "#c9ccd4", metalness: 0.75, roughness: 0.3, emissive: "#55585f", emissiveIntensity: 0.45 }));
  const gold = mat(new THREE.MeshStandardMaterial({ color: "#f2c230", metalness: 0.8, roughness: 0.25, emissive: "#6a4a08", emissiveIntensity: 0.6 }));
  const T = LUKAS_TURM;
  const X = 0;
  // Der Turm steht frei 0,6 m hinter der Schlagfläche; seine Vorderseite (Skala, Schiene, Glocke) schaut zum Spieler (+z)
  const turmZ = -0.6;
  const vorn = turmZ + 0.09; // Vorderseite des Turms (18 cm tief)

  // ── Sockel und Schlagfläche ──
  neu(new THREE.BoxGeometry(1.3, 0.22, 1.25), dunkel, X, F + 0.11, (0 + turmZ) / 2);
  // Schlagfläche (Runde 60 neu gebaut — Nutzer: „roter Punkt, wo man draufschlägt, hat komische Texturen“): Der Ständer
  // reichte bis F + 0,70, genau so hoch wie die Oberseite des roten Kissens — beide Deckel lagen in einer Ebene und
  // flimmerten als dunkler Kreis mitten im Rot; beim Schlag (Kissen wird flacher) stach der Ständer ganz durch.
  // Jetzt von unten nach oben, jedes Teil endet AUF dem darunter: Ständer bis 0,55, Stahlteller bis 0,59, Kissen darauf.
  // Das Kissen hat seinen Nullpunkt unten (staucht sich zum Teller hin) und oben einen kleineren Rand (gepolstert).
  neu(new THREE.CylinderGeometry(0.12, 0.16, 0.33, 12), dunkel, X, F + 0.22 + 0.165, 0);
  neu(new THREE.CylinderGeometry(0.27, 0.25, 0.04, 24), stahl, X, F + 0.57, 0);
  const kissenForm = new THREE.CylinderGeometry(0.215, 0.24, 0.12, 24);
  kissenForm.translate(0, 0.06, 0);
  const kissen = neu(kissenForm, rot, X, F + 0.59, 0);
  // ── Turm mit Skala ──
  const turmH = T.glocke - 0.05;
  neu(new THREE.BoxGeometry(0.46, turmH, 0.18), holz, X, F + turmH / 2, turmZ);
  const skalaC = document.createElement("canvas");
  skalaC.width = 128;
  skalaC.height = 1024;
  {
    const c = skalaC.getContext("2d");
    const v = c.createLinearGradient(0, 1024, 0, 0);
    v.addColorStop(0, "#2a9d4a");
    v.addColorStop(0.5, "#f2c230");
    v.addColorStop(1, "#d8262a");
    c.fillStyle = v;
    c.fillRect(0, 0, 128, 1024);
    c.fillStyle = "rgba(0,0,0,0.55)";
    for (let i = 0; i <= 20; i += 1) c.fillRect(i % 2 ? 84 : 70, 1024 - (i / 20) * 1000 - 12, i % 2 ? 44 : 58, 6);
    c.save();
    c.translate(46, 1024);
    c.rotate(-Math.PI / 2);
    c.font = '900 40px Rubik, "Arial Black", sans-serif';
    c.textBaseline = "middle";
    c.fillStyle = "#1a0c06";
    LUKAS_STUFEN.forEach((s, i) => c.fillText(s, 24 + (i / LUKAS_STUFEN.length) * 1000, 0, 1000 / LUKAS_STUFEN.length - 30));
    c.restore();
  }
  const skalaTex = new THREE.CanvasTexture(skalaC);
  skalaTex.colorSpace = THREE.SRGBColorSpace;
  weg.push(skalaTex);
  const schieneH = T.schieneBis - T.schieneVon;
  neu(new THREE.PlaneGeometry(0.34, schieneH), mat(new THREE.MeshBasicMaterial({ map: skalaTex, toneMapped: false })), X, F + T.schieneVon + schieneH / 2, vorn + 0.01);
  // Schiene vor der Skala, Klotz darauf
  neu(new THREE.CylinderGeometry(0.018, 0.018, schieneH + 0.2, 8), stahl, X, F + T.schieneVon + schieneH / 2, vorn + 0.06);
  const klotz = neu(new THREE.BoxGeometry(0.2, 0.12, 0.12), rot, X, F + T.schieneVon, vorn + 0.06);
  // Lämpchen links und rechts der Skala (eins je Zwölftel der Höhe)
  const lampeGeo = new THREE.SphereGeometry(0.035, 10, 8);
  weg.push(lampeGeo);
  const lampeM = mat(new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }));
  const lampen = new THREE.InstancedMesh(lampeGeo, lampeM, LAMPEN * 2);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < LAMPEN; i += 1) {
    for (const s of [0, 1]) {
      m4.makeTranslation(X + (s ? 0.255 : -0.255), F + T.schieneVon + ((i + 0.5) / LAMPEN) * schieneH, vorn + 0.02);
      lampen.setMatrixAt(i * 2 + s, m4);
      lampen.setColorAt(i * 2 + s, new THREE.Color("#2a1810"));
    }
  }
  g.add(lampen);
  // Glocke oben, mit Schild
  const glocke = new THREE.Group();
  glocke.position.set(X, F + T.glocke, vorn + 0.06);
  g.add(glocke);
  const glockeForm = new THREE.LatheGeometry([0.02, 0.1, 0.15, 0.17, 0.2].map((r, i) => new THREE.Vector2(r, -i * 0.05)), 20);
  weg.push(glockeForm);
  const glockeM = new THREE.Mesh(glockeForm, gold);
  glockeM.position.y = 0.1;
  glocke.add(glockeM);
  neu(new THREE.BoxGeometry(0.62, 0.05, 0.12), dunkel, X, F + T.glocke + 0.13, turmZ + 0.02);
  const schildC = document.createElement("canvas");
  schildC.width = 512;
  schildC.height = 128;
  {
    const c = schildC.getContext("2d");
    c.fillStyle = "#1a0c06";
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = "#f2c230";
    c.font = '900 66px Rubik, "Arial Black", sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("HAU DEN LUKAS", 256, 68, 490);
  }
  const schildTex = new THREE.CanvasTexture(schildC);
  schildTex.colorSpace = THREE.SRGBColorSpace;
  weg.push(schildTex);
  // Schild über der Glocke auf einem Brett, das oben auf dem Turm steckt (Rückseite dunkel)
  neu(new THREE.BoxGeometry(1.46, 0.4, 0.04), dunkel, X, F + T.glocke + 0.4, turmZ);
  neu(new THREE.PlaneGeometry(1.4, 0.35), mat(new THREE.MeshBasicMaterial({ map: schildTex, toneMapped: false })), X, F + T.glocke + 0.4, turmZ + 0.025);

  // ── Hammer: liegt am Sockel, solange niemand spielt ──
  const hammerForm = () => {
    const h = new THREE.Group();
    const stiel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, HAMMER_STIEL + 0.18, 8), holz);
    stiel.position.y = HAMMER_STIEL / 2 - 0.09;
    const kopf = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.2), dunkel);
    kopf.position.y = HAMMER_STIEL;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.21, 0.21), stahl);
    band.position.y = HAMMER_STIEL;
    for (const o of [stiel, kopf, band]) weg.push(o.geometry);
    h.add(stiel, kopf, band);
    return h; // y-Achse = Stiel, Griff im Ursprung
  };
  const liegt = hammerForm();
  liegt.scale.setScalar(1.25); // (Figuren-Maß: der Hammer in der Hand hängt am Halter der Figur mit Größe 1,25)
  liegt.position.set(X + 0.75, F + 0.25, 0 + 0.25);
  liegt.rotation.set(0, 0.3, Math.PI / 2 - 0.15);
  g.add(liegt);

  // ── Tafel mit den besten Schlägen: auf einem Ständer links neben dem Turm ──
  const tafelC = document.createElement("canvas");
  tafelC.width = 512;
  tafelC.height = 512;
  const tafelTex = new THREE.CanvasTexture(tafelC);
  tafelTex.colorSpace = THREE.SRGBColorSpace;
  weg.push(tafelTex);
  const TX = X - 1.55;
  neu(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 8), stahl, TX, F + 0.7, turmZ);
  neu(new THREE.CylinderGeometry(0.28, 0.32, 0.06, 16), dunkel, TX, F + 0.03, turmZ);
  neu(new THREE.BoxGeometry(1.36, 1.36, 0.06), dunkel, TX, F + 2.05, turmZ);
  neu(new THREE.PlaneGeometry(1.24, 1.24), mat(new THREE.MeshBasicMaterial({ map: tafelTex, toneMapped: false })), TX, F + 2.05, turmZ + 0.035);
  function bestenliste(liste = []) {
    const c = tafelC.getContext("2d");
    c.fillStyle = "#120d1a";
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = "#f2c230";
    c.font = '900 44px Rubik, "Arial Black", sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("STÄRKSTE SCHLÄGE", 256, 52, 480);
    c.font = '700 34px "DM Sans", Arial, sans-serif';
    if (!liste.length) {
      c.fillStyle = "rgba(244,239,230,0.6)";
      c.fillText("Noch niemand. Du zuerst?", 256, 260, 470);
    }
    liste.slice(0, LUKAS.best).forEach((e, i) => {
      const y = 116 + i * 48;
      c.textAlign = "left";
      c.fillStyle = i === 0 ? "#f2c230" : "#f4efe6";
      c.fillText(`${i + 1}. ${e.name}`, 36, y, 340);
      c.textAlign = "right";
      c.fillText(String(e.kraft), 476, y);
    });
    tafelTex.needsUpdate = true;
  }
  bestenliste([]);

  // Ziel fürs Fadenkreuz: der ganze Turm samt Sockel (unsichtbar)
  /** Rechteck im ungedrehten Bau → umschließendes Rechteck der Welt (bei Vierteldrehungen genau). */
  function inWelt(r) {
    const e = [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]].map(([a, b]) => lukasWelt(a, b));
    return { x0: Math.min(...e.map((p) => p.x)), x1: Math.max(...e.map((p) => p.x)), z0: Math.min(...e.map((p) => p.z)), z1: Math.max(...e.map((p) => p.z)) };
  }
  const ziel = neu(new THREE.BoxGeometry(1.4, T.glocke + 0.3, 1.6), mat(new THREE.MeshBasicMaterial({ visible: false })), X, F + (T.glocke + 0.3) / 2, (0 + turmZ) / 2 + 0.1);

  let flug = null; // { t, kraft, glocke }
  let klingeln = 0;
  const lampFarbe = new THREE.Color();
  const aus = new THREE.Color("#2a1810");
  const farbeBei = (u) => lampFarbe.setHSL(0.33 - 0.33 * u, 0.95, 0.55);
  return {
    /** Die Gruppe (saal.js blendet sie aus, solange man nicht in den Spaßraum sehen kann). */
    gruppe: g,
    ziel,
    /** Hindernisse beim Laufen (ohne Blob-Radius): Sockel und Turm. */
    hindernisse: [{ x0: X - 0.65, x1: X + 0.65, z0: turmZ - 0.2, z1: 0 + 0.35 }, { x0: TX - 0.35, x1: TX + 0.35, z0: turmZ - 0.3, z1: turmZ + 0.3 }].map(inWelt),
    /** Ein Schlag: der Klotz fliegt (kraft 0…100), bei glocke klingelt sie. */
    schlag(kraft, mitGlocke) {
      flug = { t: 0, kraft, glocke: !!mitGlocke };
      kissen.scale.y = 0.6;
    },
    bestenliste,
    /** Einen Hammer für die Hand bauen (Griff im Ursprung, Stiel längs y). */
    hammer: hammerForm,
    /** Jedes Bild. spielt: hat jemand den Hammer (dann liegt keiner am Sockel). */
    update(dt, { spielt = false } = {}) {
      liegt.visible = !spielt;
      kissen.scale.y += (1 - kissen.scale.y) * Math.min(1, dt * 8);
      let h = 0;
      if (flug) {
        flug.t += dt;
        const k = klotzHoehe(flug.t, flug.kraft);
        h = k.h;
        if (flug.glocke && flug.t >= T.flugS && klingeln <= 0 && flug.t < T.flugS + 0.1) klingeln = 1.2;
        if (k.fertig) flug = null;
      }
      klotz.position.y = F + T.schieneVon + h * schieneH;
      // die Lämpchen bis zur Höhe des Klotzes; klingelt die Glocke, blinken alle
      klingeln = Math.max(0, klingeln - dt);
      const blink = klingeln > 0 && Math.floor(klingeln * 10) % 2 === 0;
      for (let i = 0; i < LAMPEN; i += 1) {
        const an = blink || (i + 0.5) / LAMPEN <= h + 0.001;
        const c = an ? farbeBei(i / (LAMPEN - 1)) : aus;
        lampen.setColorAt(i * 2, c);
        lampen.setColorAt(i * 2 + 1, c);
      }
      if (lampen.instanceColor) lampen.instanceColor.needsUpdate = true;
      glocke.rotation.z = klingeln > 0 ? Math.sin(klingeln * 40) * 0.25 * Math.min(1, klingeln) : 0;
    },
    /** Für die Töne: so hoch steht der Klotz (0…1) und ob die Glocke gerade klingelt. */
    get klingelt() {
      return klingeln > 0;
    },
    dispose() {
      g.removeFromParent();
      for (const x of weg) x.dispose();
    },
  };
}
