// Achterbahn (27.11.2026, seit Runde 38 länger): Zeitleiste und Strecke — beginnt und endet in der Ruhelage, keine
// Sprünge, das Tor ist offen, solange der Zug hindurchfährt, die Luke, solange er durchs Dach sinkt; nichts fährt durch
// Haus oder Hochhaus; Kettenlift, Absturz, drei Hallen unter der Stadt, schwerelos im Weltraum.
import { test } from "node:test";
import assert from "node:assert/strict";
import { BAHN, HALLEN, HOCHHAEUSER, ROEHRE, STRECKE, TOR, TRICHTER, WASSER, ZUG, ZUG_MASS, bahnDauer, bahnFrei, bahnStand, bahnZeiten, hallenLoecher, portalLoecher, roehrenStuecke, strecke, trichterR, wasserLoecher, zugMatrix } from "../achterbahn.js";
import { SPASS } from "../aussen.js";
import { flugJetzt } from "../flug.js";

const RUHE = [ZUG.x, 0, ZUG.z];
const nahe = (a, b, eps = 1e-6) => a.every((v, i) => Math.abs(v - b[i]) < eps);

test("Dauer wie im Server (Backend keller.js BAHN_RUNTER_MS, danach FLUG_ENDE_MS 14,5 s)", () => {
  const d = bahnDauer();
  assert.equal(Math.round((d.runter * 1000) / 10) * 10, 165090, "Backend keller.js BAHN_RUNTER_MS gleich halten");
  assert.ok(Math.abs(d.gesamt - d.runter - 14.5) < 1e-9);
  // flugJetzt liefert für party.flug mit bahn den Stand der Bahn — ohne Höhe (die Lage steckt in bahn)
  const f = flugJetzt({ ab: 0, runter: 165090, unten: false, bahn: true }, 30000);
  assert.equal(f.hoehe, 0);
  assert.equal(f.oben, false);
  assert.ok(f.gesperrt && f.bahn && f.bahn.unterwegs);
  assert.equal(flugJetzt({ ab: 0, runter: 165090, bahn: true }, d.gesamt * 1000 + 10), null);
});

test("Beginnt und endet in der Ruhelage; Zählen, Geländer und Sperre wie bei „Dach auf“", () => {
  const z = bahnZeiten();
  const a = bahnStand(0.5);
  assert.ok(nahe(a.pos, RUHE) && nahe(a.q, [0, 0, 0, 1]));
  assert.equal(a.gesperrt, false);
  assert.ok(a.zaehler > 7);
  assert.equal(bahnStand(BAHN.heben[0] + 0.01).gesperrt, true);
  const e = bahnStand(z.ende - 0.01);
  assert.ok(nahe(e.pos, RUHE, 1e-3) && nahe(e.q, [0, 0, 0, 1], 1e-3));
  assert.equal(e.gesperrt, false);
  assert.equal(e.gelaender, 0);
  assert.equal(bahnStand(z.ende + 0.01), null);
  // die Matrix in Ruhe lässt jeden Punkt, wo er ist
  const m = zugMatrix(a);
  assert.ok(nahe(m, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], 1e-9));
});

test("Keine Sprünge: Lage und Drehung ändern sich stetig, höchstens Achterbahn-Tempo", () => {
  const z = bahnZeiten();
  let alt = bahnStand(0);
  let vmax = 0;
  let wmax = 0;
  for (let t = 0.02; t < z.ende; t += 0.02) {
    const s = bahnStand(t);
    vmax = Math.max(vmax, Math.hypot(s.pos[0] - alt.pos[0], s.pos[1] - alt.pos[1], s.pos[2] - alt.pos[2]) / 0.02);
    const d = Math.abs(s.q.reduce((sum, v, i) => sum + v * alt.q[i], 0));
    wmax = Math.max(wmax, (2 * Math.acos(Math.min(1, d))) / 0.02);
    alt = s;
  }
  assert.ok(vmax < 42, `höchstes Tempo ${vmax.toFixed(1)} m/s`);
  assert.ok(wmax < 3.4, `schnellste Drehung ${wmax.toFixed(2)} rad/s`);
  // ein echter Looping: irgendwo steht der Zug kopf
  assert.ok(strecke().oben.some((o) => o[1] < -0.95));
});

test("Schneller und länger als bis Runde 41: über 2,5 Minuten auf der Schiene, im Mittel über 60 km/h", () => {
  const st = strecke();
  assert.ok(st.dauer > 140, `${st.dauer.toFixed(1)} s auf der Schiene`);
  assert.ok(st.lang / st.dauer > 60 / 3.6, `im Mittel ${((st.lang / st.dauer) * 3.6).toFixed(0)} km/h`);
});

test("Schrauben-Serie: drei ganze Rollen hintereinander; danach steht der Zug wieder aufrecht", () => {
  const rollen = STRECKE.filter((p) => typeof p.rolle === "number" && !p.leicht).map((p) => p.rolle);
  assert.ok(Math.max(...rollen) >= Math.PI * 6 - 1e-9, "drei ganze Rollen");
  assert.ok(Math.abs(Math.max(...rollen) % (Math.PI * 2)) < 1e-9 || Math.abs((Math.max(...rollen) % (Math.PI * 2)) - Math.PI * 2) < 1e-9, "endet aufrecht");
});

test("Trichter: die Schiene liegt auf dem Kegel, steile Schräglage, die Fläche dreht sich zweimal um sich selbst", () => {
  const st = strecke();
  let drin = 0;
  let steil = 0;
  for (let i = 0; i < st.n; i += 1) {
    const [x, y, z] = st.pos[i];
    const r = Math.hypot(x - TRICHTER.x, z - TRICHTER.z);
    // (nur die Runden selbst: die Auffahrt kommt von außen an den Rand, die Ausfahrt verlässt den Grund)
    if (r > TRICHTER.rOben + 0.5 || y > TRICHTER.oben + 0.5 || y < TRICHTER.unten + 0.3) continue;
    drin += 1;
    assert.ok(Math.abs(r - trichterR(y)) < 1.2, `Trichter bei y ${y.toFixed(1)}: r ${r.toFixed(1)} statt ${trichterR(y).toFixed(1)}`);
    steil = Math.max(steil, Math.acos(Math.min(1, st.oben[i][1])));
  }
  assert.ok(drin > 400, "2½ Runden im Trichter");
  assert.ok(steil > 1.0, `Schräglage bis ${((steil * 180) / Math.PI).toFixed(0)}°`);
  const dreh = STRECKE.filter((p) => typeof p.dreh === "number").map((p) => p.dreh);
  assert.ok(Math.abs(Math.max(...dreh) - Math.PI * 4) < 1e-9, "zwei ganze Drehungen — danach steht der Zug wieder wie vorher");
});

test("Wie eine echte Bahn: Kettenlift langsam auf über 50 m, dann Absturz auf weit über 100 km/h", () => {
  const st = strecke();
  let kuppe = 0;
  for (let i = 0; i < st.n; i += 1) if (st.pos[i][1] > st.pos[kuppe][1]) kuppe = i;
  assert.ok(st.pos[kuppe][1] > 50, `Kuppe auf ${st.pos[kuppe][1].toFixed(1)} m`);
  // hinauf geht es gleichmäßig (Kette): auf dem Weg zur Kuppe nie schneller als 7 m/s (seit 27.11.2026 statt 4,5 —
  // Nutzer: „wesentlich schneller das Ganze“)
  for (let i = st.schieneAb + 20; i < kuppe; i += 1) assert.ok(st.v[i] <= 7.01, `Lift bei ${i}: ${st.v[i].toFixed(1)} m/s`);
  // … und es ist der erste Teil der Fahrt (gleich hinter dem Haus)
  assert.ok(st.t[kuppe] < 30, `Kuppe nach ${st.t[kuppe].toFixed(1)} s`);
  // fast senkrecht hinunter
  let steil = 0;
  for (let i = kuppe; i < kuppe + 120; i += 1) steil = Math.min(steil, st.vorn[i][1]);
  assert.ok(steil < -0.9, `steilste Stelle ${steil.toFixed(2)}`);
  // fünf Sekunden nach der Kuppe ist man schneller als 35 m/s (126 km/h)
  let i5 = kuppe;
  while (st.t[i5] < st.t[kuppe] + 5) i5 += 1;
  assert.ok(Math.max(...st.v.slice(kuppe, i5)) > 35);
});

test("Drei Hallen unter der Stadt: Lava, Unterwasser, Weltraum — jede einige Sekunden lang, schwerelos im All", () => {
  const z = bahnZeiten();
  const zeit = {};
  let schwer = 0;
  let kopf = false;
  for (let t = 0; t < z.ende; t += 0.1) {
    const s = bahnStand(t);
    if (s.halle) zeit[s.halle] = (zeit[s.halle] || 0) + 0.1;
    if (s.schwerelos > 0.5) {
      schwer += 0.1;
      assert.equal(s.halle, "all", `schwerelos nur im Weltraum (${t.toFixed(1)} s)`);
      // die Rolle: im All steht der Zug einmal kopf (der Looping liegt woanders)
      if (s.q && Math.abs(1 - 2 * (s.q[0] ** 2 + s.q[2] ** 2)) > 0.9 && 1 - 2 * (s.q[0] ** 2 + s.q[2] ** 2) < 0) kopf = true;
    }
  }
  assert.ok(zeit.lava > 6, `Lava ${zeit.lava?.toFixed(1)} s`);
  // (Unterwasser seit Runde 49 nur noch gut 4 s: Nutzer wollte dort kein Abbremsen mehr — 24 statt 10 m/s)
  assert.ok(zeit.wasser > 3.5, `Unterwasser ${zeit.wasser?.toFixed(1)} s`);
  assert.ok(zeit.all > 12, `Weltraum ${zeit.all?.toFixed(1)} s`);
  assert.ok(schwer > 8, `schwerelos ${schwer.toFixed(1)} s`);
  assert.ok(kopf, "im Weltraum dreht sich der Zug einmal ganz um");
  // die Hallen überschneiden sich nicht und liegen nicht unter Haus oder Spaßraum
  for (const a of HALLEN) {
    assert.ok(a.oben < -0.5, `${a.name} liegt unter dem Boden`);
    for (const b of HALLEN) if (a !== b) assert.ok(a.x1 < b.x0 || b.x1 < a.x0 || a.z1 < b.z0 || b.z1 < a.z0, `${a.name} und ${b.name}`);
    assert.ok(a.x1 < SPASS.x0 || a.x0 > 20 || a.z1 < -14 || a.z0 > 14, `${a.name} nicht unter dem Haus`);
  }
  // in den Hallen bleibt der Zug von Decke und Boden weg (der Zug mit Leuten ist gut 4 m hoch)
  const st = strecke();
  for (const h of HALLEN) {
    for (let i = 0; i < st.n; i += 2) {
      const p = st.pos[i];
      if (!(p[0] > h.x0 + 1 && p[0] < h.x1 - 1 && p[2] > h.z0 + 1 && p[2] < h.z1 - 1 && p[1] < h.oben)) continue;
      assert.ok(h.oben - p[1] > 6 && p[1] - h.grund > 6, `${h.name} bei ${p.map((v) => v.toFixed(0))}`);
    }
  }
});

test("Tor: offen, solange der Zug im Saal fährt und hindurch; erst zu, wenn er ganz draußen ist", () => {
  const z = bahnZeiten();
  for (let t = BAHN.heben[0]; t < z.torZu + 6; t += 0.05) {
    const s = bahnStand(t);
    const hinten = s.pos[2] + ZUG_MASS.lang; // hinterste Kante (Tanzfläche vorn am Eingang)
    if (hinten > -14.5) {
      assert.equal(s.tor, 1, `Tor bei ${t.toFixed(2)} s`);
      assert.ok(Math.abs(s.pos[0]) < 0.01 && s.pos[1] <= BAHN.hub + 0.2, `gerade hinaus, unter der LED-Wand hindurch: ${s.pos.map((v) => v.toFixed(2))}`);
    }
  }
  // die LED-Wand (Unterkante 2,1 m) fährt so weit hoch, dass Fahrgäste (Kopf gut 2,6 m über der Fläche, auf der
  // DJ-Bühne 15 cm höher) darunter durchpassen — und das Tor ist hoch genug
  assert.ok(2.1 + TOR.hub > BAHN.hub + 0.15 + 3.2);
  assert.ok(TOR.hoch > BAHN.hub + 0.15 + 3.2);
});

test("Luke: ganz offen, solange der Zug durch das Dach sinkt; nichts fährt sonst durch das Haus", () => {
  const z = bahnZeiten();
  for (let t = 0; t < z.ende; t += 0.05) {
    const s = bahnStand(t);
    const [x, y, zz] = s.pos;
    if (t > z.fahrtEnde && y > 0.5 && y < 11 && Math.abs(zz - ZUG.z) < 0.01) assert.equal(s.luke, 1, `Luke bei ${t.toFixed(2)} s`);
    // über dem Grundriss des Hauses (mit dem halben Zug): nur in Ruhe, auf dem Weg hinaus, beim Sinken oder hoch über dem Dach
    const ueberHaus = Math.abs(x) < 20 + ZUG_MASS.breit && zz > -14 - ZUG_MASS.lang && zz < 14 + ZUG_MASS.lang;
    if (ueberHaus) assert.ok((y <= BAHN.hub + 0.2 && Math.abs(x) < 0.01) || y > 12.5 || (Math.abs(x) < 1e-6 && Math.abs(zz - ZUG.z) < 1e-6), `durchs Haus bei ${t.toFixed(2)} s: ${s.pos.map((v) => v.toFixed(1))}`);
  }
});

test("Röhren: Glas unter Wasser, Beton in den Tunneln; Löcher in den Hallenwänden ganz in der Wand; Portale nicht im Hof", () => {
  const roehren = roehrenStuecke();
  assert.equal(roehren.filter((r) => r.glas).length, 1);
  const z = bahnZeiten();
  let nass = 0;
  for (let t = 0; t < z.ende; t += 0.1) if (bahnStand(t).wasser) nass += 0.1;
  assert.ok(nass > 3.5, `unter Wasser ${nass.toFixed(1)} s`);
  // die Röhre kommt durch Löcher in die Hallen — jedes ganz in seiner Wand
  assert.equal(wasserLoecher().length, 2, "Unterwasser: je ein Loch in den Seitenwänden");
  const loecherH = hallenLoecher();
  for (const h of HALLEN) assert.equal(loecherH.filter((l) => l.halle === h.name).length, 2, `${h.name}: hinein und hinaus`);
  for (const l of loecherH) {
    const h = HALLEN.find((x) => x.name === l.halle);
    const [a0, a1] = l.achse === "x" ? [h.z0, h.z1] : [h.x0, h.x1];
    assert.equal(l.punkte.length, 48, "jeder Umfangspunkt der Röhre schneidet die Wand");
    for (const [a, y] of l.punkte) assert.ok(a > a0 && a < a1 && y > h.unten && y < h.oben, `${l.halle}: Loch bei ${a.toFixed(1)}, y ${y.toFixed(1)}`);
  }
  // Portale: wo die Röhren an die Oberfläche kommen — nicht im Hof samt Spaßraum und nicht auf der Straße
  const loecher = portalLoecher();
  assert.equal(loecher.length, 6);
  for (const l of loecher) for (const [x, zz] of l) assert.ok(!(x > -50 && x < 29 && zz > -15 && zz < 31), `Loch bei ${x.toFixed(1)}, ${zz.toFixed(1)}`);
  // zwei Röhren kommen sich nirgends so nah, dass sie sich schneiden (außerhalb der Hallen)
  const st = strecke();
  const inRoehre = (i) => roehren.some((r) => i >= r.von && i <= r.bis);
  for (let i = st.schieneAb; i < st.n; i += 6) {
    if (!inRoehre(i)) continue;
    for (let j = i + 80; j < st.n; j += 6) {
      const d = Math.hypot(st.pos[i][0] - st.pos[j][0], st.pos[i][1] - st.pos[j][1], st.pos[i][2] - st.pos[j][2]);
      assert.ok(d > 2 * ROEHRE.r + 1, `Röhre bei ${st.pos[i].map((v) => v.toFixed(0))} und Strecke bei ${st.pos[j].map((v) => v.toFixed(0))}: ${d.toFixed(1)} m`);
    }
  }
});

test("Hochhäuser stehen knapp neben der Strecke, nicht darauf; die Stadt lässt eine Gasse frei", () => {
  const st = strecke();
  for (const h of HOCHHAEUSER) {
    let d = Infinity;
    for (let i = st.schieneAb; i < st.n; i += 2) {
      const p = st.pos[i];
      if (p[1] < -6 || p[1] > h.h + 3) continue;
      d = Math.min(d, Math.hypot(Math.max(0, Math.abs(p[0] - h.x) - h.b / 2), Math.max(0, Math.abs(p[2] - h.z) - h.t / 2)));
    }
    assert.ok(d > ZUG_MASS.breit + 2, `Hochhaus ${h.x}/${h.z}: Kante ${d.toFixed(1)} m von der Strecke`);
  }
  // (eine Stelle am Kettenlift — bis Runde 41 „12 % der Strecke“; seit die Strecke länger ist, liegt dort der Tunnel)
  const mitte = st.pos[st.schieneAb + 60];
  assert.equal(bahnFrei(mitte[0], mitte[2], 5), false, "auf der Strecke kein Haus");
  assert.equal(bahnFrei(150, 150, 5), true);
});
