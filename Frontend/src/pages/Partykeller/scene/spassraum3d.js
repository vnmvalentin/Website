// scene/spassraum3d.js — der Spaßraum unter den VIP-Räumen (Runde 37, Maße: ../aussen.js SPASS): eine Halle, deren
// Boden 1,1 m unter dem Hof liegt; vorn führen breite Stufen über die ganze Breite hinunter. Darin der mechanische
// Bulle auf seiner Matte (../bulle.js — wer reitet, steuert scene/saalSzene.js), drei Flipper und eine Jukebox, an der
// Rückwand die Bestenliste des Bullen. Die spielbaren Geräte (Darts, Greifautomat, Kicker — Runde 38) baut
// scene/spassSpiele3d.js.
//
// Keine Lampen (feste Zahl, docs/ARBEITSWEISE-SPIELE.md): Neonleisten, Bildschirme und der Teppich leuchten selbst.
// Keine Flächen aufeinander: Verkleidungen 2 cm vor den Wänden, die Decke 2 cm unter den Böden der VIP-Räume.
import * as THREE from "three";
import { SPASS, SPASS_FENSTER } from "../aussen.js";
import { baueLukas } from "./lukas3d.js";
import { BULLE } from "../bulle.js";
import { baueSpassSpiele } from "./spassSpiele3d.js";
import { verschmelze } from "./verschmelzen.js";

/** infoTex: Titel und wer am Pult steht als Bild (scene/technik.js) — die Bildschirme im Raum zeigen es. */
export function baueSpassraum({ root, low = false, infoTex = null }) {
  const S = SPASS;
  const F = -S.tief; // Hallenboden
  const geos = [];
  const mats = [];
  const texs = [];
  const g = new THREE.Group();
  root.add(g);
  const bewegt = new THREE.Group(); // was sich bewegt oder ein Ziel ist: nicht verschmelzen
  g.add(bewegt);
  const basis = (farbe, o = {}) => {
    const m = new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false, ...o });
    mats.push(m);
    return m;
  };
  const matt = (farbe, glanz = 0.3, o = {}) => {
    const m = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.6, emissive: farbe, emissiveIntensity: glanz, ...o });
    mats.push(m);
    return m;
  };
  const teil = (geo, mat, x, y, z, eltern = g) => {
    geos.push(geo);
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    eltern.add(o);
    return o;
  };
  const kasten = (w, h, d, m, x, y, z, eltern) => teil(new THREE.BoxGeometry(w, h, d), m, x, y, z, eltern);
  const zyl = (r0, r1, h, m, x, y, z, eltern, seg = 16) => teil(new THREE.CylinderGeometry(r0, r1, h, seg), m, x, y, z, eltern);
  const leinwand = (b, h, malen) => {
    const c = document.createElement("canvas");
    c.width = b;
    c.height = h;
    malen(c.getContext("2d"), b, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    texs.push(t);
    return { c, t };
  };
  const breit = S.x1 - S.x0;
  const tief = S.z1 - S.z0;
  const mx = (S.x0 + S.x1) / 2;
  const hoch = S.decke - F;

  // ── Boden: Teppich mit Neonmuster (leuchtet leicht), vorn die Stufen ──
  const teppich = leinwand(256, 256, (x, b, h) => {
    x.fillStyle = "#120f2a";
    x.fillRect(0, 0, b, h);
    const farben = ["#ff3f9e", "#19d3c5", "#ffd23f", "#8b5cff"];
    const zf = (n) => {
      const w = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
      return w - Math.floor(w);
    };
    for (let i = 0; i < 22; i += 1) {
      x.strokeStyle = farben[i % 4];
      x.lineWidth = 4;
      const cx = zf(i * 1.7) * b;
      const cy = zf(i * 3.1 + 2) * h;
      x.save();
      x.translate(cx, cy);
      x.rotate(zf(i * 5.3) * Math.PI * 2);
      x.translate(-cx, -cy);
      x.beginPath();
      if (i % 3 === 0) x.arc(cx, cy, 9, 0, Math.PI * 2);
      else if (i % 3 === 1) {
        x.moveTo(cx - 9, cy + 7);
        x.lineTo(cx, cy - 9);
        x.lineTo(cx + 9, cy + 7);
        x.closePath();
      } else {
        x.moveTo(cx - 10, cy);
        x.lineTo(cx - 3, cy - 6);
        x.lineTo(cx + 3, cy + 6);
        x.lineTo(cx + 10, cy);
      }
      x.stroke();
      x.restore();
    }
  });
  teppich.t.wrapS = teppich.t.wrapT = THREE.RepeatWrapping;
  teppich.t.repeat.set(breit / 3, (S.stufen - S.z0) / 3);
  const bodenGeo = new THREE.PlaneGeometry(breit, S.stufen - S.z0).rotateX(-Math.PI / 2);
  teil(bodenGeo, basis("#ffffff", { map: teppich.t }), mx, F, (S.z0 + S.stufen) / 2);
  // Stufen: sechs über die ganze Breite (jede ein Kasten bis hinunter zum Boden, die Kanten leuchten)
  const STUFEN = 6;
  const stufeT = (S.z1 - S.stufen) / STUFEN;
  const stufeM = matt("#24213a", 0.25);
  const kanteM = basis("#19d3c5");
  for (let i = 0; i < STUFEN; i += 1) {
    const oben = F + (S.tief * (i + 1)) / STUFEN;
    const z0 = S.stufen + i * stufeT;
    kasten(breit, oben - F, stufeT, stufeM, mx, (oben + F) / 2 - 0.002 * i, z0 + stufeT / 2);
    kasten(breit, 0.025, 0.04, kanteM, mx, oben + 0.0125, z0 + 0.03);
  }
  // Absatz oben an den Stufen bis an die Hofmauer und die Schwelle in der Tür (bis zum Hofboden bei z 3,4)
  kasten(breit, 0.12, 0.2, stufeM, mx, -0.06 - 0.001, S.z1 + 0.1);
  kasten(S.tuer.x1 - S.tuer.x0, 0.12, 0.31, stufeM, (S.tuer.x0 + S.tuer.x1) / 2, -0.065, S.z1 + 0.365); // (1 cm hinter der Rückseite der Wand darunter)
  // ── Wände (innen dunkel mit Neonleisten) und Decke ──
  const wandM = matt("#2c2650", 0.55);
  // links (außen −38,25): endet vorn an der Rückseite der Hofmauer (z 3,1) — 10 cm weiter lag ihre Außenfläche in
  // einer Ebene mit der Stirn der Mauer (Flächen-Prüfer, Runde 61)
  kasten(0.25, hoch + 0.25, tief + 0.4, wandM, S.x0 - 0.125, F + (hoch + 0.25) / 2, (S.z0 + S.z1) / 2);
  kasten(breit + 0.27, hoch + 0.25, 0.22, wandM, mx - 0.12, F + (hoch + 0.25) / 2, S.z0 - 0.11 - 0.02); // hinten (bis −14,02)
  // rechts vor der Saalschale — seit 27.11.2026 mit der Fensterfront zum Saal (../aussen.js SPASS_FENSTER): die Wand in
  // vier Stücken um die Öffnung, dazu Laibung, Rahmen auf beiden Seiten, Sprossen und Glas (unten)
  const SF = SPASS_FENSTER;
  const wX = S.x1 + 0.085 + 0.005;
  const wZ0 = (S.z0 + S.z1) / 2 - (tief + 0.1) / 2;
  const wZ1 = (S.z0 + S.z1) / 2 + (tief + 0.1) / 2;
  kasten(0.17, SF.y0 - F, tief + 0.1, wandM, wX, (F + SF.y0) / 2, (S.z0 + S.z1) / 2);
  kasten(0.17, S.decke - SF.y1, tief + 0.1, wandM, wX, (SF.y1 + S.decke) / 2, (S.z0 + S.z1) / 2);
  kasten(0.17, SF.y1 - SF.y0, SF.z0 - wZ0, wandM, wX, (SF.y0 + SF.y1) / 2, (wZ0 + SF.z0) / 2);
  kasten(0.17, SF.y1 - SF.y0, wZ1 - SF.z1, wandM, wX, (SF.y0 + SF.y1) / 2, (SF.z1 + wZ1) / 2);
  {
    // Laibung: kleidet den Hohlraum zwischen Saalwand (x −20), Außenschale und dieser Wand aus — 1 cm in die Öffnung
    // hinein und 5 mm vor beiden Wandflächen, damit keine Fläche auf einer anderen liegt
    const xa = wX - 0.085 + 0.005; // Innenseite dieser Wand (zum Spaßraum) + 5 mm
    const xb = -20.005;
    const lx = (xa + xb) / 2;
    const ld = xb - xa;
    const laibM = matt("#1b1830", 0.35);
    const zm = (SF.z0 + SF.z1) / 2;
    const zl = SF.z1 - SF.z0;
    kasten(ld, 0.04, zl, laibM, lx, SF.y0 + 0.01, zm); // unten
    kasten(ld, 0.04, zl, laibM, lx, SF.y1 - 0.01, zm); // oben
    for (const z of [SF.z0 + 0.01, SF.z1 - 0.01]) kasten(ld, SF.y1 - SF.y0 - 0.06, 0.04, laibM, lx, (SF.y0 + SF.y1) / 2, z);
    // Glas in der Mitte der Laibung (eine Fläche je Feld wäre gleich: eine reicht), sehr leicht getönt
    const glas = teil(new THREE.PlaneGeometry(zl - 0.04, SF.y1 - SF.y0 - 0.04), basis("#bfe8ff", { transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide }), lx, (SF.y0 + SF.y1) / 2, zm);
    glas.rotation.y = Math.PI / 2;
    // Rahmen wie am Fenster vom Hof (türkis, leuchtet leicht): außen ringsum, Sprossen zwischen den Feldern — je einer
    // vor der Saalwand (3 cm davor) und einer vor dieser Wand im Spaßraum
    const rahmenM = matt("#19d3c5", 0.6);
    for (const [xr, d] of [[-19.97, 1], [xa - 0.035, -1]]) {
      // Pfosten über die ganze Höhe samt Ober- und Unterholm, 4 mm dicker als die Holme; Holme und Sprossen enden in
      // ihnen bzw. in den Holmen — so liegt keine Fläche des Rahmens auf einer anderen
      for (const z of [SF.z0 - 0.05, SF.z1 + 0.05]) kasten(0.054, SF.y1 - SF.y0 + 0.16, 0.1, rahmenM, xr, (SF.y0 + SF.y1) / 2, z);
      kasten(0.05, 0.08, zl + 0.16, rahmenM, xr, SF.y1 + 0.04, zm);
      kasten(0.05, 0.08, zl + 0.16, rahmenM, xr, SF.y0 - 0.04, zm);
      for (let i = 1; i < SF.felder; i += 1) kasten(0.03, SF.y1 - SF.y0 + 0.02, 0.06, rahmenM, xr + d * 0.012, (SF.y0 + SF.y1) / 2, SF.z0 + (zl * i) / SF.felder);
    }
    // Fensterbank auf der Saalseite: ein schmales Brett über den Sofalehnen
    kasten(0.24, 0.05, zl + 0.3, matt("#2a2730", 0.3), -19.97 + 0.12, SF.y0 - 0.115, zm); // (1 cm unter dem Rahmen)
  }
  // vorn unter der Hofmauer bis zum Hallenboden (die Mauer selbst steht auf dem Hof)
  kasten(breit, S.tief, 0.3, wandM, mx, F + S.tief / 2 - 0.001, S.z1 + 0.35);
  // Decke: zwei Platten — unter den VIP-Räumen dünn (2 cm unter ihren Böden), daneben das Dach der Halle
  // (seit Runde 59 ohne Brüstung: auf dem Dach steht jetzt die Halle des Casinos, scene/casino3d.js — ihre Wände stehen
  // dort, wo die Brüstung war)
  const deckeM = matt("#231e40", 0.5);
  const ANBAU_X0 = -26.5;
  kasten(S.x1 + 0.18 - ANBAU_X0, 0.08, tief + 0.3, deckeM, (ANBAU_X0 + S.x1 + 0.18) / 2, S.decke + 0.04, (S.z0 + S.z1) / 2 + 0.05);
  // (das Dach liegt 1 cm hinter der Außenfläche der linken Wand und 1 cm unter ihrer Oberkante: bündig lagen Stirn
  // und Oberseite mit der Wand in einer Ebene — vom Hof aus über 17 m)
  kasten(ANBAU_X0 - 0.02 - (S.x0 - 0.24), 0.24, tief + 0.55, deckeM, (S.x0 - 0.24 + ANBAU_X0 - 0.02) / 2, S.decke + 0.12, (S.z0 + S.z1) / 2 + 0.05);
  // Neon: Leisten unter der Decke (längs) und an den Wänden auf Hüfthöhe
  const neon = ["#ff3f9e", "#19d3c5", "#8b5cff"];
  for (let i = 0; i < 4; i += 1) kasten(0.06, 0.04, tief - 3.6, basis(neon[i % 3]), S.x0 + 2.2 + i * ((breit - 4.4) / 3), S.decke - 0.03, (S.z0 + S.stufen) / 2);
  kasten(0.03, 0.05, tief - 0.4, basis("#ff3f9e"), S.x0 + 0.02, F + 1.0, (S.z0 + S.z1) / 2 - 1);
  kasten(breit - 0.4, 0.05, 0.03, basis("#19d3c5"), mx, F + 1.0, S.z0 + 0.02);
  kasten(0.03, 0.05, tief - 0.4, basis("#8b5cff"), S.x1 - 0.02, F + 1.0, (S.z0 + S.z1) / 2 - 1);
  // Schriftzug an der Rückwand
  const titel = leinwand(1024, 200, (x, b, h) => {
    x.font = "900 120px Rubik, Arial, sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = "#ffd23f";
    x.fillText("SPASSRAUM", b / 2, h / 2 + 6, b - 20);
  });
  teil(new THREE.PlaneGeometry(6.0, 1.17), basis("#ffffff", { map: titel.t, transparent: true, depthWrite: false }), -24.2, F + 3.6, S.z0 + 0.03);

  // ── Mechanischer Bulle auf seiner Matte ──
  const B = BULLE;
  // Matte: weiche Fläche mit dickem Luftring
  zyl(B.matte, B.matte, 0.16, matt("#c8372d", 0.25, { roughness: 0.8 }), B.x, F + 0.08, B.z, g, 40);
  const ring = teil(new THREE.TorusGeometry(B.matte, 0.3, 10, 48), matt("#2f6fd6", 0.3, { roughness: 0.7 }), B.x, F + 0.3, B.z);
  ring.rotation.x = Math.PI / 2;
  zyl(0.55, 0.7, 0.32, matt("#2a2b33", 0.2, { metalness: 0.5 }), B.x, F + 0.32, B.z);
  // der Bulle: dreht, kippt und nickt um seinen Sattel (bulleGruppe), der Sockel bleibt stehen
  const bulleGruppe = new THREE.Group();
  bulleGruppe.position.set(B.x, F + B.sattel, B.z);
  bewegt.add(bulleGruppe);
  const fellM = matt("#5a3420", 0.25, { roughness: 0.8 });
  const dunkel = matt("#241612", 0.2);
  zyl(0.18, 0.18, 0.62, matt("#5d606b", 0.2, { metalness: 0.6 }), 0, -0.52, 0, bulleGruppe);
  const rumpf = teil(new THREE.SphereGeometry(0.5, 18, 12), fellM, 0, -0.05, 0, bulleGruppe);
  rumpf.scale.set(0.82, 0.72, 1.7);
  const kopf = teil(new THREE.SphereGeometry(0.3, 14, 10), fellM, 0, 0.12, 0.92, bulleGruppe);
  kopf.scale.set(0.9, 0.95, 1.2);
  teil(new THREE.SphereGeometry(0.17, 12, 8), matt("#d2a184", 0.2), 0, 0.02, 1.2, bulleGruppe).scale.set(1.1, 0.8, 0.8);
  for (const s of [-1, 1]) {
    const horn = teil(new THREE.ConeGeometry(0.07, 0.5, 10), matt("#efe6d2", 0.3), s * 0.36, 0.34, 0.9, bulleGruppe);
    horn.rotation.z = -s * 1.1;
    for (const dz of [-0.55, 0.55]) {
      const bein = zyl(0.08, 0.06, 0.4, dunkel, s * 0.22, -0.5, dz, bulleGruppe, 8);
      bein.rotation.x = dz > 0 ? -0.6 : 0.6; // (die Beine sind angezogen: er steht nicht, er hängt am Sockel)
    }
  }
  const schwanz = teil(new THREE.CylinderGeometry(0.02, 0.03, 0.6, 6), dunkel, 0, 0.05, -0.95, bulleGruppe);
  schwanz.rotation.x = 0.9;
  kasten(0.56, 0.06, 0.7, matt("#1a1a20", 0.2), 0, 0.31, -0.08, bulleGruppe); // Sattel
  zyl(0.035, 0.035, 0.3, matt("#c9ccd6", 0.4, { metalness: 0.8 }), 0, 0.42, 0.25, bulleGruppe, 8); // Griff
  // unsichtbares Ziel um den Bullen (eigenes Material)
  const bulleZiel = kasten(2.0, 2.4, 2.8, new THREE.MeshBasicMaterial({ visible: false }), B.x, F + 1.2, B.z, bewegt);
  mats.push(bulleZiel.material);
  // Bestenliste an der Rückwand hinter dem Bullen
  const tafel = leinwand(512, 384, () => {});
  const tafelM = basis("#ffffff", { map: tafel.t });
  kasten(3.3, 2.5, 0.08, matt("#0d0c18", 0.1), B.x, F + 2.6, S.z0 + 0.06);
  teil(new THREE.PlaneGeometry(3.1, 2.3), tafelM, B.x, F + 2.6, S.z0 + 0.11);
  const maleTafel = (liste) => {
    const x = tafel.c.getContext("2d");
    x.fillStyle = "#0d0c18";
    x.fillRect(0, 0, 512, 384);
    x.fillStyle = "#ff3f9e";
    x.font = "900 46px Rubik, Arial, sans-serif";
    x.textAlign = "center";
    x.fillText("BULLE — BESTZEITEN", 256, 58, 490);
    x.font = "700 34px Rubik, Arial, sans-serif";
    const l = (liste || []).slice(0, 5);
    if (!l.length) {
      x.fillStyle = "#9aa0b4";
      x.fillText("Noch niemand. Du zuerst?", 256, 200, 480);
    }
    l.forEach((e, i) => {
      x.fillStyle = i === 0 ? "#ffd23f" : "#e9e4d8";
      x.textAlign = "left";
      x.fillText(`${i + 1}. ${String(e.name).slice(0, 16)}`, 34, 126 + i * 54, 330);
      x.textAlign = "right";
      x.fillText(`${Number(e.sek).toFixed(1)} s`, 478, 126 + i * 54);
    });
    tafel.t.needsUpdate = true;
  };
  maleTafel([]);

  // ── Darts, Greifautomat, Kicker (spielbar seit Runde 38) ──
  const spiele = baueSpassSpiele({ root: g, low });

  // (die Flipper baut seit Runde 39 scene/spassSpiele3d.js — spielbar)

  // ── Jukebox an der Rückwand ──
  const jx = -34.2;
  kasten(1.1, 1.6, 0.6, matt("#3a2416", 0.3), jx, F + 0.8, S.z0 + 0.35);
  const bogen = teil(new THREE.TorusGeometry(0.55, 0.06, 8, 24, Math.PI), basis("#ffd23f"), jx, F + 1.6, S.z0 + 0.66);
  bogen.rotation.z = 0;
  kasten(0.9, 0.5, 0.02, basis("#ff9a1f"), jx, F + 1.15, S.z0 + 0.66);

  // ── Bildschirm mit Titel und wer am Pult steht (seit 27.11.2026, Nutzer: „ein paar Screens nur mit Titel und wer
  // dran ist in den Spaßraum“): an der Rückwand über der Jukebox — wer durch die Hoftür kommt, hat ihn vor sich.
  // (Zuerst drei, dazu an der linken Wand und an der Hofmauer; am selben Tag: „nur einen Screen statt 3“. Der eine ist
  // dafür größer.) Das Bild malt scene/technik.js; es ändert sich nur bei neuem Lied/DJ.
  if (infoTex) {
    const SW = 3.2;
    const SH = 1.8;
    // Rahmen 3,5 cm hinter der Bildfläche, 2 cm vor der Wand (Wandfläche bei z −13,82); Unterkante 14 cm über dem
    // Bogen der Jukebox
    const y = F + 3.25;
    const z = S.z0 + 0.105;
    kasten(SW + 0.16, SH + 0.16, 0.06, matt("#0d0c18", 0.1), jx, y, z - 0.035);
    teil(new THREE.PlaneGeometry(SW, SH), basis("#ffffff", { map: infoTex }), jx, y, z);
  }

  // ── Hau den Lukas (vorn rechts an der Hofmauer) — seit 27.11.2026, eigene Gruppe (die Hüpfburg steht seit Runde 46 im
  // Hof: scene/aussen3d.js) ──
  const lukas = baueLukas({ g, F });

  // Hindernisse (für das Laufen): Flipper, Jukebox, Greifautomat und Kicker, der Bulle (nur Sockel und Rumpf),
  // Hau den Lukas
  const rechtecke = [
    { x0: S.x1 - 1.35, x1: S.x1, z0: -7.15, z1: -2.05 },
    { x0: jx - 0.6, x1: jx + 0.6, z0: S.z0, z1: S.z0 + 0.7 },
    ...spiele.hindernisse.rechtecke,
    ...lukas.hindernisse,
  ];
  const kreise = [{ x: B.x, z: B.z, r: 0.95 }];

  // Leistung: alles Feste je Material zu einer Form (der Bulle und das Ziel hängen in „bewegt“)
  geos.push(...verschmelze(g, (o) => !o.material.transparent && o.material.visible !== false));

  /** Jedes Bild: Lage des Bullen ({ kipp, nick, dreh, hub } aus ../bulle.js). */
  function update(lage) {
    bulleGruppe.position.y = F + B.sattel + lage.hub;
    bulleGruppe.rotation.set(-lage.nick, lage.dreh, lage.kipp, "YXZ");
  }
  function dispose() {
    spiele.dispose();
    lukas.dispose();
    g.removeFromParent();
    for (const o of [...geos, ...mats, ...texs]) o.dispose();
  }
  return { gruppe: g, ziele: { bulle: bulleZiel, lukas: lukas.ziel }, bulle: bulleGruppe, update, bestenliste: maleTafel, hindernisse: { rechtecke, kreise }, spiele, lukas, dispose, low };
}
