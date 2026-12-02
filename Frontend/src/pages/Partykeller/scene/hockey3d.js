// scene/hockey3d.js — der Airhockey-Tisch in der Szene: Tisch, Puck, zwei Schläger, Anzeigetafel darüber.
// Der Server rechnet (Backend/partykeller/airhockey.js) und schickt dreißigmal je Sekunde, wo Puck und Schläger sind.
// Seit Runde 46 rechnet der Browser den Puck von dort bis jetzt weiter und erkennt Schläge mit dem eigenen Schläger
// selbst (gemeldet über onSchlag). Maße, Lage und Physik: ../hockey.js.
import * as THREE from "three";
import { HOCKEY, HOCKEY_ZIEL, SCHLAEGER_MAX, TISCH, begrenze, puckLauf, schlage, startPlatz, weiche } from "../hockey.js";

const FARBEN = ["#19d3c5", "#ff3f9e"]; // Seite 0, Seite 1

/** @param {{ root: THREE.Group, low: boolean }} o → { ziele, hindernis, setze, eigen, update, dispose } */
export function baueHockey({ root, low, hoehe = 7.5 }) {
  const g = new THREE.Group();
  g.position.set(HOCKEY.x, 0, HOCKEY.z);
  root.add(g);
  const weg = [];
  const mat = (p, basis = false) => {
    const m = basis ? new THREE.MeshBasicMaterial({ toneMapped: false, ...p }) : new THREE.MeshStandardMaterial({ roughness: 0.6, ...p });
    weg.push(m);
    return m;
  };
  const teil = (geo, m, x, y, z, schatten = true) => {
    weg.push(geo);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = schatten && !low;
    o.receiveShadow = !low;
    g.add(o);
    return o;
  };
  const H = HOCKEY.hoch;
  const L = TISCH.l;
  const B = TISCH.b;
  const dunkel = mat({ color: "#17171c", roughness: 0.4, metalness: 0.3 });
  // Korpus und Beine
  teil(new THREE.BoxGeometry(L * 2 + 0.3, 0.3, B * 2 + 0.3), dunkel, 0, H - 0.17, 0);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) teil(new THREE.BoxGeometry(0.14, H - 0.3, 0.14), dunkel, x * (L - 0.05), (H - 0.3) / 2, z * (B - 0.05));
  // Spielfläche: hell, leuchtet leicht selbst (im dunklen Saal sonst nicht zu lesen)
  const flaeche = teil(new THREE.BoxGeometry(L * 2, 0.02, B * 2), mat({ color: "#dfe9ff", roughness: 0.25, emissive: "#8fa8e0", emissiveIntensity: 0.45 }), 0, H - 0.01, 0, false);
  flaeche.castShadow = false;
  // Linien: Mitte, Mittelkreis, je Hälfte ein Farbstreifen vor dem Tor
  const linie = mat({ color: "#c8372d" }, true);
  teil(new THREE.BoxGeometry(0.025, 0.004, B * 2), linie, 0, H + 0.002, 0, false);
  const kreis = teil(new THREE.RingGeometry(0.28, 0.305, 32), linie, 0, H + 0.003, 0, false);
  kreis.rotation.x = -Math.PI / 2;
  [0, 1].forEach((s) => {
    const halb = teil(new THREE.RingGeometry(TISCH.tor + 0.08, TISCH.tor + 0.105, 24, 1, 0, Math.PI), mat({ color: FARBEN[s] }, true), (s ? 1 : -1) * L, H + 0.003, 0, false);
    halb.rotation.set(-Math.PI / 2, 0, s ? Math.PI / 2 : -Math.PI / 2);
  });
  // Banden: zwei lange, an den Stirnseiten je zwei kurze links und rechts vom Tor
  const bande = mat({ color: "#2a2b33", roughness: 0.35, metalness: 0.5 });
  for (const vz of [-1, 1]) teil(new THREE.BoxGeometry(L * 2 + 0.16, 0.09, 0.08), bande, 0, H + 0.035, vz * (B + 0.04));
  const kurz = B - TISCH.tor;
  for (const vx of [-1, 1]) {
    for (const vz of [-1, 1]) teil(new THREE.BoxGeometry(0.08, 0.09, kurz), bande, vx * (L + 0.04), H + 0.035, vz * (TISCH.tor + kurz / 2));
    // Torschlitz: dunkel, mit Farbkante der Seite, die hier verteidigt
    teil(new THREE.BoxGeometry(0.1, 0.05, TISCH.tor * 2), mat({ color: "#050507" }, true), vx * (L + 0.05), H + 0.012, 0, false);
    teil(new THREE.BoxGeometry(0.03, 0.03, TISCH.tor * 2 + 0.1), mat({ color: FARBEN[vx < 0 ? 0 : 1] }, true), vx * (L + 0.11), H + 0.07, 0, false);
  }
  // Puck und Schläger
  const puck = teil(new THREE.CylinderGeometry(TISCH.puck, TISCH.puck, 0.022, 20), mat({ color: "#ffd23f", emissive: "#ffd23f", emissiveIntensity: 0.5 }), 0, H + 0.012, 0);
  const schlaeger = [0, 1].map((s) => {
    const m = mat({ color: FARBEN[s], roughness: 0.35, emissive: FARBEN[s], emissiveIntensity: 0.3 });
    const fuss = teil(new THREE.CylinderGeometry(TISCH.schlaeger, TISCH.schlaeger, 0.03, 22), m, startPlatz(s).x, H + 0.016, 0);
    const knauf = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.1, 14), m);
    weg.push(knauf.geometry);
    knauf.position.y = 0.065;
    fuss.add(knauf);
    return fuss;
  });

  // Anzeigetafel über dem Tisch (von beiden Längsseiten zu lesen). Jede Seite hat ihr eigenes Bild: Wer von der
  // Tanzfläche (−z) schaut, hat Seite 0 (−x) rechts vor sich — mit einem Bild für beide Seiten standen die Zahlen
  // dort verkehrt herum (Nutzer, 27.11.2026).
  const tafelBild = () => {
    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = 160;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    weg.push(tex);
    return { cv, tex, m: mat({ map: tex }, true) };
  };
  const vorn = tafelBild(); // schaut nach +z (Eingang): Seite 0 links
  const hinten = tafelBild(); // schaut nach −z (Tanzfläche): Seite 0 rechts
  const tafel = teil(new THREE.PlaneGeometry(1.6, 0.5), vorn.m, 0, 3.05, 0, false);
  teil(new THREE.BoxGeometry(1.7, 0.6, 0.05), dunkel, 0, 3.05, 0, false).renderOrder = -1;
  tafel.position.z = 0.03;
  const tafel2 = teil(tafel.geometry, hinten.m, 0, 3.05, -0.03, false);
  tafel2.rotation.y = Math.PI;
  // die Tafel hängt an zwei Stäben von der Decke (so lang, wie der Saal hoch ist)
  for (const x of [-0.7, 0.7]) teil(new THREE.CylinderGeometry(0.012, 0.012, hoehe - 3.3, 6), dunkel, x, 3.3 + (hoehe - 3.3) / 2, 0, false);
  let tafelStand = "";
  function male(t, ph, sg, namen) {
    const key = `${t}|${ph}|${sg}|${namen}`;
    if (key === tafelStand) return;
    tafelStand = key;
    const text = ph === "ende" ? `${namen[sg] || "?"} gewinnt!` : ph === "spiel" ? `bis ${HOCKEY_ZIEL} Tore` : ph === "ueben" ? "Übung — ein Gegner fehlt" : "Airhockey — tritt an den Tisch";
    for (const [bild, links] of [[vorn, 0], [hinten, 1]]) {
      const c = bild.cv.getContext("2d");
      c.fillStyle = "#07070b";
      c.fillRect(0, 0, 512, 160);
      c.textBaseline = "middle";
      c.textAlign = "center";
      c.font = "900 96px Rubik, Arial, sans-serif";
      c.fillStyle = FARBEN[links];
      c.fillText(String(t[links]), 150, 70);
      c.fillStyle = FARBEN[1 - links];
      c.fillText(String(t[1 - links]), 362, 70);
      c.fillStyle = "#ffffff";
      c.fillText(":", 256, 62);
      c.font = "700 24px Rubik, Arial, sans-serif";
      c.fillStyle = "rgba(255,255,255,0.75)";
      c.fillText(text, 256, 136, 480);
      bild.tex.needsUpdate = true;
    }
  }
  male([0, 0], "leer", null, []);

  // unsichtbare Ziele an den kurzen Seiten: darauf schaut man, um mitzuspielen
  const zielMat = new THREE.MeshBasicMaterial({ visible: false });
  weg.push(zielMat);
  const ziele = [0, 1].map((s) => {
    const z = teil(new THREE.BoxGeometry(L + 0.5, 1.5, B * 2 + 0.6), zielMat, (s ? 1 : -1) * (L / 2 + 0.25), 0.9, 0, false);
    z.userData.seite = s;
    return z;
  });

  // wohin Puck und Schläger sollen (vom Server), und der eigene Schläger (folgt sofort der Maus)
  const soll = { p: [0, 0], s: [[startPlatz(0).x, 0], [startPlatz(1).x, 0]] };
  let eigenSeite = null;
  let eigenZiel = null;
  let puckWeg = 0; // der Puck liegt im Tor: kurz ausblenden
  // Runde 46: der Puck im Browser — vom letzten Stand des Servers bis jetzt weitergerechnet (../hockey.js puckVoraus)
  // und am eigenen Schläger gestoßen (schlage). Den Schlag meldet onSchlag; bis der Server ihn kennt (hn), wird sein
  // Puck nicht übernommen. Sprünge beim Abgleich blendet `versatz` weich aus.
  const lokal = { x: 0, y: 0, vx: 0, vy: 0 };
  let lokalAn = false; // erst mit einem Stand, der Tempo und Zeit trägt
  let ruht = true; // Pause, Tor, Spielende: der Puck liegt, wo der Server ihn hinlegt
  const versatz = { x: 0, y: 0 };
  let warte = null; // { n, bis } — eigener Schlag gemeldet, beim Server noch nicht angekommen
  let schlagNr = 0;
  let sendeAb = 0; // höchstens alle 30 ms ein Schlag (an der Bande eingeklemmt stößt es jedes Bild)
  let schlagOffen = false;
  let onSchlag = null;
  const ich = { x: startPlatz(0).x, y: 0 }; // eigener Schläger (Tischmaß)
  const ichV = { x: 0, y: 0 };
  // die anderen Schläger laut Server (Stelle, Tempo, Zeit des Stands): der Puck im Browser prallt auch an ihnen ab —
  // ohne sie flog er dort hindurch, während er am Server abprallte, und lag beim Abgleich hinter dem eigenen Schläger
  const fremd = [0, 1].map(() => ({ x: 0, y: 0, vx: 0, vy: 0, ts: 0 }));
  const fS = { x: 0, y: 0 };
  const fV = { x: 0, y: 0 };
  let uhrVersatz = NaN; // Serverzeit − performance.now()
  /** Den Puck p an den Schlägern abprallen lassen, die nicht der eigene sind (Serverzeit jetzt, ms). */
  const fremdeStossen = (p, jetzt) => {
    for (let s = 0; s < 2; s += 1) {
      const f = fremd[s];
      if ((s === eigenSeite && eigenZiel) || !f.ts) continue;
      const alt = Math.max(0, Math.min(0.1, (jetzt - f.ts) / 1000));
      const b = begrenze(s, f.x + f.vx * alt, f.y + f.vy * alt);
      fS.x = b.x;
      fS.y = b.y;
      fV.x = f.vx;
      fV.y = f.vy;
      schlage(p, fS, fV);
    }
  };

  return {
    ziele,
    /** Standfläche des Tischs (Saalmaß), um die die Blobs herumlaufen. */
    hindernis: { x0: HOCKEY.x - L - 0.2, x1: HOCKEY.x + L + 0.2, z0: HOCKEY.z - B - 0.2, z1: HOCKEY.z + B + 0.2, umgehen: true },
    /**
     * Stand vom Server (pk:hockey bzw. view.hockey); namen: [Name Seite 0, Name Seite 1]; serverJetzt: geschätzte
     * Serverzeit in ms (für das Weiterrechnen des Pucks).
     */
    setze(st, namen = [], serverJetzt = NaN) {
      if (!st) return;
      if (Array.isArray(st.s)) soll.s = st.s;
      if (Array.isArray(st.s) && Number.isFinite(st.ts)) {
        st.s.forEach(([x, y], s) => {
          const f = fremd[s];
          const d = f.ts ? (st.ts - f.ts) / 1000 : 0;
          if (d > 0.005) {
            const k = Math.min(1, SCHLAEGER_MAX / (Math.hypot(x - f.x, y - f.y) / d || 1));
            f.vx = ((x - f.x) / d) * k;
            f.vy = ((y - f.y) / d) * k;
          } else if (!f.ts) f.vx = f.vy = 0;
          if (d >= 0) Object.assign(f, { x, y, ts: st.ts });
        });
      }
      if (Number.isFinite(serverJetzt)) uhrVersatz = serverJetzt - performance.now();
      male(st.t || [0, 0], st.ph || "leer", st.sg ?? null, namen);
      if (st.was?.some((w) => w.startsWith("tor"))) puckWeg = 0.5;
      if (Array.isArray(st.p)) soll.p = st.p;
      const hn = Array.isArray(st.hn) && eigenSeite !== null ? Number(st.hn[eigenSeite]) || 0 : 0;
      schlagNr = Math.max(schlagNr, hn);
      if (!Array.isArray(st.v) || !Array.isArray(st.p) || !Number.isFinite(st.ts) || !Number.isFinite(serverJetzt)) {
        lokalAn = false;
        return;
      }
      // ein erkannter Schlag ist noch nicht hinaus (höchstens alle 30 ms einer; oder mehrere Stände kamen im selben Takt):
      // der Puck im Browser bleibt, wie er ist — sonst ging der Schlag verloren und hinaus ging ein falscher Stand
      if (schlagOffen) return;
      if (warte) {
        // eigener Schlag noch nicht beim Server: sein Puck kennt ihn nicht (höchstens kurz warten)
        if (hn < warte.n && performance.now() < warte.bis) return;
        warte = null;
      }
      const war = lokalAn && !ruht ? { x: lokal.x + versatz.x, y: lokal.y + versatz.y } : null;
      ruht = !!st.ru;
      lokal.x = st.p[0];
      lokal.y = st.p[1];
      lokal.vx = ruht ? 0 : st.v[0];
      lokal.vy = ruht ? 0 : st.v[1];
      if (!ruht) {
        // bis jetzt vorausrechnen — MIT dem eigenen Schläger: der Server stößt ihn nicht (selbst), und ohne ihn sprang
        // der Puck beim Vorausrechnen über den Schläger hinweg und lag danach dahinter (Prüfstand Runde 46)
        const alt = Math.max(0, Math.min(0.3, (serverJetzt - st.ts) / 1000));
        const n = Math.min(75, Math.max(1, Math.ceil(alt / 0.004)));
        for (let i = 0; i < n; i += 1) {
          const w = puckLauf(lokal, alt / n);
          if (w === "tor0" || w === "tor1") {
            ruht = true;
            break;
          }
          fremdeStossen(lokal, st.ts + ((i + 1) / n) * alt * 1000);
          if (eigenSeite !== null && eigenZiel && schlage(lokal, ich, ichV)) schlagOffen = true;
        }
      }
      // was eben zu sehen war, bleibt stehen und läuft weich in den neuen Stand (nicht nach Tor/Pause: dort springt er)
      if (war && !ruht && Math.hypot(war.x - lokal.x, war.y - lokal.y) < 0.9) {
        versatz.x = war.x - lokal.x;
        versatz.y = war.y - lokal.y;
      } else {
        versatz.x = 0;
        versatz.y = 0;
      }
      lokalAn = true;
    },
    /** Der eigene Schläger: Seite (oder null) und wohin er gerade soll — er folgt ohne den Umweg über den Server. */
    eigen(seite, ziel) {
      if (seite !== eigenSeite && seite !== null) {
        const sp = startPlatz(seite);
        ich.x = sp.x;
        ich.y = sp.y;
        schlaeger[seite].position.set(sp.x, schlaeger[seite].position.y, sp.y);
      }
      eigenSeite = seite;
      eigenZiel = ziel;
    },
    /** Wer meldet, dass der eigene Schläger den Puck getroffen hat: ({ n, p: [x, y], v: [vx, vy] }) → void. */
    set onSchlag(fn) {
      onSchlag = fn;
    },
    update(dt) {
      const k = 1 - Math.exp(-dt * 28);
      puckWeg = Math.max(0, puckWeg - dt);
      puck.visible = puckWeg <= 0;
      const eigen = eigenSeite !== null && eigenZiel;
      if (lokalAn) {
        // Puck und eigener Schläger in Teilschritten zusammen (wie am Server: sonst lägen beide nach einem Bild schon
        // aneinander vorbei)
        const n = Math.max(1, Math.min(16, Math.ceil(dt / 0.004)));
        const t = dt / n;
        for (let i = 0; i < n; i += 1) {
          if (eigen) {
            const dx = eigenZiel.x - ich.x;
            const dy = eigenZiel.y - ich.y;
            const d = Math.hypot(dx, dy);
            const weit = Math.min(d, SCHLAEGER_MAX * t);
            ichV.x = d > 1e-6 ? ((dx / d) * weit) / t : 0;
            ichV.y = d > 1e-6 ? ((dy / d) * weit) / t : 0;
            ich.x += ichV.x * t;
            ich.y += ichV.y * t;
          }
          if (ruht || puckWeg > 0) {
            // Pause: der Puck liegt still, der eigene Schläger bleibt davor (wie am Server: airhockey.js weiche)
            if (eigen) weiche(ich, lokal);
            continue;
          }
          const w = puckLauf(lokal, t);
          if (w === "tor0" || w === "tor1") {
            ruht = true; // liegt im Tor: der Server entscheidet
            break;
          }
          if (Number.isFinite(uhrVersatz)) fremdeStossen(lokal, performance.now() + uhrVersatz);
          if (eigen && schlage(lokal, ich, ichV)) schlagOffen = true;
        }
        const uhr = performance.now();
        if (schlagOffen && uhr - sendeAb >= 30) {
          schlagOffen = false;
          sendeAb = uhr;
          schlagNr += 1;
          warte = { n: schlagNr, bis: uhr + 400 };
          onSchlag?.({ n: schlagNr, p: [Math.round(lokal.x * 1000) / 1000, Math.round(lokal.y * 1000) / 1000], v: [Math.round(lokal.vx * 1000) / 1000, Math.round(lokal.vy * 1000) / 1000] });
        }
        const weg = Math.exp(-dt * 12);
        versatz.x *= weg;
        versatz.y *= weg;
        puck.position.x = lokal.x + versatz.x;
        puck.position.z = lokal.y + versatz.y;
      } else {
        // älterer Server (ohne Tempo im Stand): weich zur Stelle, die er schickt
        puck.position.x += (soll.p[0] - puck.position.x) * k;
        puck.position.z += (soll.p[1] - puck.position.z) * k;
        if (eigen) {
          const dx = eigenZiel.x - ich.x;
          const dy = eigenZiel.y - ich.y;
          const d = Math.hypot(dx, dy);
          const weit = Math.min(d, SCHLAEGER_MAX * dt);
          if (d > 1e-6) {
            ich.x += (dx / d) * weit;
            ich.y += (dy / d) * weit;
          }
        }
      }
      schlaeger.forEach((m, s) => {
        if (s === eigenSeite && eigen) {
          // der eigene Schläger: so, wie er hier gerechnet wird (weicht an der Bande dem eingeklemmten Puck)
          m.position.x = ich.x;
          m.position.z = ich.y;
          return;
        }
        const [x, y] = soll.s[s];
        m.position.x += (x - m.position.x) * k;
        m.position.z += (y - m.position.z) * k;
      });
    },
    /** Prüfstand: der Puck im Browser und der eigene Schläger. */
    _puck: () => ({ x: lokal.x, y: lokal.y, vx: lokal.vx, vy: lokal.vy, an: lokalAn, ruht, warte: warte ? warte.n : null, nr: schlagNr, ich: { ...ich } }),
    dispose() {
      g.removeFromParent();
      for (const x of weg) x.dispose();
    },
  };
}
