// npm test -- Partykeller — Runde 85 (4.12.2026): Karte im Tablet mit Wegsuche, „Hingehen“ und Orte in der Leute-Liste,
// „Zurück zum Eingang“, alle Tasten, Hinweise länger und zum Nachlesen, Kommen/Gehen und Erwähnungen im Chat, Lied-Verlauf,
// „Nochmal“ an der Bar, Name und Farbe in der Leiste, Foto-Modus, Sichtfeld. Geprüft werden die reinen Rechnungen und die
// Verdrahtung; wie weit die Figur in der echten Szene kommt, misst der Prüfstand. Server: Backend/…/runde85.test.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { baueRaster, freiBei, kuerze, sichtFrei, sucheWeg, wegLaenge } from "../wegweiser.js";
import { BAR_SAAL, KARTEN, MARKEN, MARKEN_FARBEN, TANZ_SAAL, karteFuer, ortVon, zielBei } from "../orte.js";
import { HINWEISE_MAX, TASTEN, erwaehnt, hinweisDauer, kommenGehen, merkeHinweis } from "../hilfe.js";
import { glasAnzeige, lesbar, nochmalFuer, speiseAnzeige } from "../inDerHand.js";
import { PTT_BELEGT, pttTaste } from "../sprach.js";
import { sichtfeldWert } from "../prefs.js";
import { MENUE_APP_FARBEN } from "../tabletLook.js";
import { FLAECHEN, begehbar } from "../aussen.js";
import { karteFuer as barKarte } from "../bar.js";

const quelle = (datei) => readFileSync(new URL(datei, import.meta.url), "utf8");
const drin = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;

// ── Wegsuche ─────────────────────────────────────────────────────────────────────────────────────────────────────
// Zwei Räume 6 × 4 m, dazwischen eine Wand bei x = 6 mit einer Tür (z 1,5 … 2,4): geradeaus geht es nicht.
const zweiRaeume = (x, z) => x > 0 && x < 12 && z > 0 && z < 4 && !(x > 5.8 && x < 6.2 && !(z > 1.5 && z < 2.4));
const RAHMEN = { x0: 0, x1: 12, z0: 0, z1: 4 };

test("Wegsuche: durch die Tür statt gegen die Wand, jede Strecke über freie Zellen", () => {
  const r = baueRaster(zweiRaeume, RAHMEN, 0.25);
  const von = { x: 1, z: 0.5 };
  const nach = { x: 11, z: 0.5 };
  assert.equal(sichtFrei(r, von, nach), false, "geradeaus durch die Wand");
  const weg = sucheWeg(r, von, nach);
  assert.ok(Array.isArray(weg) && weg.length >= 2, "ein Weg mit Knick");
  const letzter = weg[weg.length - 1];
  assert.ok(Math.hypot(letzter.x - nach.x, letzter.z - nach.z) < 0.3, "endet am Ziel");
  // durch die Tür: irgendwo auf dem Weg wird x = 6 im Türspalt überquert
  let a = von;
  let durchTuer = false;
  for (const p of weg) {
    assert.ok(sichtFrei(r, a, p), `Strecke frei: ${JSON.stringify(a)} → ${JSON.stringify(p)}`);
    if ((a.x - 6) * (p.x - 6) <= 0) {
      const t = (6 - a.x) / (p.x - a.x || 1);
      const z = a.z + t * (p.z - a.z);
      if (z > 1.5 && z < 2.4) durchTuer = true;
    }
    a = p;
  }
  assert.ok(durchTuer, "geht durch die Tür");
  // zusammengezogen: höchstens ein paar Knicke, nicht eine Zelle je Schritt
  assert.ok(weg.length <= 4, `wenige Punkte (${weg.length})`);
  assert.ok(wegLaenge(von, weg) < 13, "kein großer Umweg");
});

test("Wegsuche: schon da → [], abgeschlossenes Ziel → null, Ziel im Möbel → nächste freie Stelle", () => {
  const r = baueRaster(zweiRaeume, RAHMEN, 0.25);
  assert.deepEqual(sucheWeg(r, { x: 3, z: 2 }, { x: 3.05, z: 2 }), []);
  const zu = baueRaster((x, z) => zweiRaeume(x, z) && !(x > 5.8 && x < 6.2), RAHMEN, 0.25); // Tür zu
  assert.equal(sucheWeg(zu, { x: 1, z: 1 }, { x: 11, z: 3 }), null);
  const mitKiste = baueRaster((x, z) => zweiRaeume(x, z) && !(x > 2 && x < 4 && z > 1 && z < 3), RAHMEN, 0.25);
  const w = sucheWeg(mitKiste, { x: 0.5, z: 0.5 }, { x: 3, z: 2 });
  assert.ok(w && w.length, "Weg zur Kiste");
  const ende = w[w.length - 1];
  assert.ok(freiBei(mitKiste, ende.x, ende.z), "endet auf einer freien Stelle");
  assert.ok(Math.hypot(ende.x - 3, ende.z - 2) < 1.3, "dicht an der Kiste");
});

test("Wegsuche: keine Ecke wird geschnitten, kuerze hört vor dem Ziel auf", () => {
  // L-förmiger Gang: unten waagrecht, rechts senkrecht — die Diagonale über die Innenecke ist zu
  const L = (x, z) => (z > 0 && z < 1 && x > 0 && x < 6) || (x > 5 && x < 6 && z > 0 && z < 6);
  const r = baueRaster(L, { x0: 0, x1: 6, z0: 0, z1: 6 }, 0.25);
  const von = { x: 0.5, z: 0.5 };
  const w = sucheWeg(r, von, { x: 5.5, z: 5.5 });
  let a = von;
  for (const p of w) {
    assert.ok(sichtFrei(r, a, p), "nie über die Innenecke");
    a = p;
  }
  const k = kuerze(von, w, 1);
  const e = k[k.length - 1];
  assert.ok(Math.abs(Math.hypot(e.x - 5.5, e.z - 5.5) - 1) < 0.05, "hört 1 m vor dem Ziel auf");
});

// ── Orte und Karte ───────────────────────────────────────────────────────────────────────────────────────────────
test("Karte: jeder Ort liegt auf seiner Karte und auf begehbarem Boden, Farben für jede Art", () => {
  assert.deepEqual(KARTEN.map((k) => k.ebene), [0, 2, 3, 4]);
  assert.equal(karteFuer(1).ebene, 2, "die Treppe gehört zur Empore");
  for (const o of MARKEN) {
    const k = karteFuer(o.e);
    assert.ok(drin(k.rahmen, o.x, o.z), `${o.name}: im Rahmen der Karte`);
    assert.ok(k.flaechen.some((f) => drin(f, o.x, o.z)), `${o.name}: auf einer Fläche der Karte`);
    if (o.e === 0) assert.deepEqual(begehbar(o.x, o.z), { x: o.x, z: o.z }, `${o.name}: begehbar`);
    assert.ok(MARKEN_FARBEN[o.art], `${o.name}: Farbe für ${o.art}`);
  }
  // die Orte, die Spieler am meisten suchen, sind da
  for (const name of ["Tanzfläche", "Bar", "Eingang", "WC", "Döner", "Riesenrad", "Zuckerwatte", "Crêpes", "Dachbar", "Lobby-Bar", "Casino"]) {
    assert.ok(MARKEN.some((m) => m.name === name), name);
  }
  // die Karte des Erdgeschosses umfasst alle Flächen (keine abgeschnittenen Ecken)
  const k0 = KARTEN[0];
  for (const f of FLAECHEN) assert.ok(f.x0 >= k0.rahmen.x0 && f.x1 <= k0.rahmen.x1 && f.z0 >= k0.rahmen.z0 && f.z1 <= k0.rahmen.z1, `${f.name} im Rahmen`);
});

test("Orte: Tanzfläche und Bar wie in der Szene (technik.js, saal.js — dort nicht ohne Browser ladbar)", () => {
  const t = quelle("../scene/technik.js");
  const nx = Number(t.match(/const NX = (\d+)/)[1]);
  const nz = Number(t.match(/const NZ = (\d+)/)[1]);
  const kachel = Number(t.match(/const KACHEL = ([\d.]+)/)[1]);
  assert.deepEqual(TANZ_SAAL, { x0: -(nx * kachel) / 2, x1: (nx * kachel) / 2, z0: Math.round((-2.4 - (nz * kachel) / 2) * 10) / 10, z1: Math.round((-2.4 + (nz * kachel) / 2) * 10) / 10 });
  const s = quelle("../scene/saal.js").match(/export const BAR_ZONE = \{ x0: ([-\d.]+), z0: ([-\d.]+), z1: ([-\d.]+) \}/);
  assert.deepEqual(BAR_SAAL, { x0: Number(s[1]), z0: Number(s[2]), z1: Number(s[3]) });
});

test("Orte: wo jemand ist, in Worten — und wohin „Hingehen“ führt", () => {
  const p = (ort, mehr = {}) => ({ id: 7, ort, ...mehr });
  assert.equal(ortVon(p({ x: 0, z: -2, e: 0 })), "auf der Tanzfläche");
  assert.equal(ortVon(p({ x: 14, z: -2, e: 0 })), "an der Bar");
  assert.equal(ortVon(p({ x: 0, z: -2, e: 0 }), 7), "am DJ-Pult");
  assert.equal(ortVon(p(null, { rad: { bis: 1 } })), "im Riesenrad");
  assert.equal(ortVon(p({ x: 1, z: 1, e: 3 })), "auf der Dachterrasse");
  assert.equal(ortVon(p({ x: 0, z: 0, e: 1 })), "auf der Treppe zur Empore");
  assert.equal(ortVon(p(null)), null, "ohne Ort (beim Verstecken verborgen) kein Text");
  // Hingehen: neben die Person; Riesenrad und DJ zu ihrem Ort
  assert.deepEqual(zielBei(p(null), { x: 3, z: 4, e: 0 }), { x: 3, z: 4, e: 0, abstand: 1.3 });
  const rad = MARKEN.find((m) => m.name === "Riesenrad");
  assert.deepEqual(zielBei(p(null, { rad: {} }), { x: 0, z: 0, e: 0 }), { x: rad.x, z: rad.z, e: 0, abstand: 0.3 });
  const pult = MARKEN.find((m) => m.name === "DJ-Pult");
  assert.equal(zielBei(p(null), { x: 0, z: -11.5, e: 0 }, 7).z, pult.z);
  assert.equal(zielBei(p(null), null), null);
});

// ── Hilfe: Tasten, Hinweise, Chat ────────────────────────────────────────────────────────────────────────────────
test("Tasten: jede Buchstabentaste der Hilfe ist für Push-to-talk gesperrt (sonst täte sie beides)", () => {
  const codes = new Set();
  for (const a of TASTEN) {
    for (const t of a.tasten) {
      for (const teil of t.taste.split(/[\s/–-]+/)) {
        if (/^[A-Z]$/.test(teil)) codes.add(`Key${teil}`);
        if (/^\d$/.test(teil)) codes.add(`Digit${teil}`);
      }
    }
  }
  for (const c of codes) assert.ok(PTT_BELEGT.has(c), `${c} ist gesperrt`);
  assert.ok(codes.has("KeyO") && codes.has("KeyH") && codes.has("Digit9"));
  // eine früher gewählte Taste O fällt auf T zurück
  assert.equal(pttTaste({ code: "KeyO", name: "O" }).code, "KeyT");
});

test("Hinweise: kurze 3,6 s, lange länger (höchstens 9 s); gleiche hintereinander zählen statt doppelt", () => {
  assert.equal(hinweisDauer("Prost!"), 3600);
  assert.equal(hinweisDauer("x".repeat(80)), 6000);
  assert.equal(hinweisDauer("x".repeat(500)), 9000);
  assert.equal(hinweisDauer(undefined), 3600);
  let l = [];
  l = merkeHinweis(l, "A", 1);
  l = merkeHinweis(l, "A", 2);
  l = merkeHinweis(l, "B", 3);
  assert.deepEqual(l, [{ text: "A", t: 2, mal: 2 }, { text: "B", t: 3, mal: 1 }]);
  for (let i = 0; i < 40; i += 1) l = merkeHinweis(l, `H${i}`, i);
  assert.equal(l.length, HINWEISE_MAX);
  assert.equal(l[l.length - 1].text, "H39");
  assert.equal(merkeHinweis(l, "", 1), l);
});

test("Chat: Erwähnung nur als ganzes Wort; Kommen und Gehen ohne einen selbst", () => {
  assert.equal(erwaehnt("hey anna, komm mal", "Anna"), true);
  assert.equal(erwaehnt("@ANNA!", "Anna"), true);
  assert.equal(erwaehnt("Johanna tanzt", "Anna"), false);
  assert.equal(erwaehnt("Annas Drink", "Anna"), false);
  assert.equal(erwaehnt("Grüße an Jörg-Ü", "Jörg-Ü"), true);
  assert.equal(erwaehnt("a b c", "A"), false, "zu kurze Namen zählen nicht");
  const alt = new Map([[1, "Anna"], [2, "Ben"], [3, "Ich"]]);
  const neu = new Map([[1, "Anna"], [3, "Ich"], [4, "Cem"]]);
  assert.deepEqual(kommenGehen(alt, neu, 3), { da: ["Cem"], weg: ["Ben"] });
  assert.deepEqual(kommenGehen(new Map(), new Map([[3, "Ich"]]), 3), { da: [], weg: [] });
});

// ── In der Hand, Bar, Einstellungen ──────────────────────────────────────────────────────────────────────────────
test("Leiste: Cocktail mit Name und Farbe, Zuckerwatte und Crêpe mit eigenem Symbol", () => {
  const mojito = glasAnzeige({ art: "cocktail", sorte: "mojito", rest: 3 });
  assert.equal(mojito.name, "Mojito");
  assert.match(mojito.farbe, /^#[0-9a-f]{6}$/i);
  assert.equal(glasAnzeige({ art: "bier", rest: 4 }).name, "Bier");
  assert.equal(glasAnzeige({ art: "trichter", rest: 1 }).name, "Zu zweit");
  assert.equal(glasAnzeige(null), null);
  const watte = speiseAnzeige({ art: "zuckerwatte", sorte: "blau" });
  const crepe = speiseAnzeige({ art: "crepe", sorte: "schoko" });
  const doener = speiseAnzeige(null);
  assert.equal(watte.name, "Zuckerwatte");
  assert.equal(watte.farbe, "#8fd3ff");
  assert.equal(crepe.name, "Crêpe");
  assert.equal(doener.name, "Döner");
  assert.notEqual(watte.Icon, doener.Icon);
  assert.notEqual(crepe.Icon, doener.Icon);
  assert.notEqual(crepe.Icon, watte.Icon);
  // dunkle Farben (Schoko, Glühwein) werden auf der dunklen Leiste aufgehellt, helle bleiben (Prüfstand Runde 85)
  assert.equal(crepe.farbe, "#a59289");
  assert.equal(glasAnzeige({ art: "gluehwein", rest: 3 }).farbe, "#c58f96");
  assert.equal(lesbar("#8fd3ff"), "#8fd3ff");
  assert.equal(lesbar("rot"), null);
});

test("Bar: „Nochmal“ nur, wenn diese Bar es hat", () => {
  const gross = barKarte(null).filter(([art]) => art !== "cocktail");
  assert.equal(nochmalFuer({ art: "cocktail", sorte: "mojito" }, gross, true).name, "Mojito");
  assert.equal(nochmalFuer({ art: "cocktail", sorte: "mojito" }, barKarte("eis"), false), null, "kein Mojito an der Eisbar");
  assert.equal(nochmalFuer({ art: "bier" }, gross, true).name, "Bier");
  assert.equal(nochmalFuer({ art: "mass" }, gross, true), null, "Maß nur am Bierstand");
  assert.equal(nochmalFuer({ art: "mass" }, barKarte("wiese"), false).art, "mass");
  assert.equal(nochmalFuer(null, gross, true), null);
  const q = quelle("../ui/BarKarte.jsx");
  assert.match(q, /nochmalFuer\(letztes, karte, !!tresen\)/);
  assert.match(q, /className="sa-btn pk-bar-nochmal" autoFocus/);
  assert.match(quelle("../Keller.jsx"), /if \(res\?\.ok\) setLetztesGetraenk\(sorte \? \{ art, sorte \} : \{ art \}\)/);
});

test("Einstellungen: Sichtfeld 60–100 (Vorgabe 70)", () => {
  assert.equal(sichtfeldWert(undefined), 70);
  assert.equal(sichtfeldWert(85.4), 85);
  assert.equal(sichtfeldWert(120), 70);
  assert.equal(sichtfeldWert("90"), 90);
});

// ── Verdrahtung ──────────────────────────────────────────────────────────────────────────────────────────────────
test("Menü: Apps Karte und Hilfe, Farben im Tablet in der Hand in derselben Reihenfolge", () => {
  const m = quelle("../ui/KellerMenue.jsx");
  const reiter = [...m.matchAll(/\{ id: "(\w+)", name: "[^"]+", Icon: \w+, farbe: "(#[0-9a-f]{6})"/gi)].map((x) => ({ id: x[1], farbe: x[2].toLowerCase() }));
  assert.ok(reiter.some((r) => r.id === "karte") && reiter.some((r) => r.id === "hilfe"));
  assert.deepEqual(reiter.filter((r) => r.id !== "events").map((r) => r.farbe), MENUE_APP_FARBEN.map((f) => f.toLowerCase()));
  assert.match(m, /<KarteApp karte=\{karte\}/);
  assert.match(m, /<HilfeApp handy=\{handy\}/);
  assert.match(m, /zielBei\(p, live, djId\)/);
  assert.match(m, /karte\?\.versteckt\?\.\(p\.id\)/, "Versteckte ohne Ort");
  assert.match(m, /onPartyPrefs\(\{ sichtfeld: Number\(e\.target\.value\) \}\)/);
});

test("Seite: Hinweise, Chat, Tab-Titel, Foto-Modus, Lied-Verlauf, Sichtfeld verdrahtet", () => {
  const k = quelle("../Keller.jsx");
  assert.match(k, /setTimeout\(\(\) => setHinweise\(\(h\) => h\.filter\(\(x\) => x\.id !== id\)\), hinweisDauer\(text\)\)/);
  assert.match(k, /setHinweisVerlauf\(\(l\) => merkeHinweis\(l, text\)\)/);
  assert.match(k, /kommenGehen\(new Map\(vorher\.leute/);
  assert.match(k, /vorher\.code === v\.code/, "nicht nach einem Saalwechsel");
  assert.match(k, /erwaehnt\(d\.text,/);
  assert.match(k, /if \(mich && document\.hidden\) setTabMeldung/);
  assert.match(k, /if \(document\.hidden\) setTabMeldung\("Du bist dran am DJ-Pult"\)/);
  assert.match(k, /title=\{tabMeldung \?/);
  assert.match(k, /s\.emit\("pk:verlauf"/);
  assert.match(k, /e\.code !== "KeyO"/);
  assert.match(k, /if \(fensterOffen\) setFoto\(false\)/);
  assert.match(k, /setSichtfeld\?\.\(partyPrefs\.sichtfeld\)/);
  assert.match(k, /z\.system\) return <p key=\{z\.nr\} className="pk-chat-system">/);
  // im Streamer-Modus kein Chat — auch keine Zeilen fürs Kommen und Gehen
  assert.match(k, /\{view && !partyPrefs\.streamer && !fensterOffen && \(\(\) => \{\s*const jetzt = Date\.now\(\);\s*const zeilen = sagOffen/);
  const s = quelle("../scene/saalSzene.js");
  assert.match(s, /leuteOrte: \(\) => \[\.\.\.figuren\.values\(\)\]\.filter\(\(f\) => f\.id !== ich && [^\n]*!versteck\.versteckt\(f\.id\)\)/);
  assert.match(s, /: sichtfeld\) - beben/);
  const css = quelle("../ui/orientierung.css");
  assert.match(css, /\.sa-stage\.pk-foto \.sa-hud > :not\(\.pk-foto-marke\) \{ visibility: hidden !important; \}/);
  assert.match(css, /\.sa-stage\.pk-foto:not\(\.pk-foto-namen\) \.sa-tags \{ visibility: hidden; \}/);
});

test("Handy: keine Tasten in Hinweisen, Namen in „Leute“ ganz, nichts ragt aus dem Bild (Handy-Durchgang)", () => {
  const s = quelle("../scene/saalSzene.js");
  assert.match(s, /const amHandy = \(\) => !!window\.matchMedia\?\.\("\(pointer: coarse\)"\)\.matches;/);
  assert.match(s, /amHandy\(\) \? `Steig in den Aufzug, tipp ins Bild und fahr /);
  assert.match(s, /handy \? "Du bist im Aufzug: Tipp ins Bild und wähl eine Etage\." : "Du bist im Aufzug: Wähl mit E eine Etage\."/);
  // Casino: am Handy nur „Schließen“
  assert.match(quelle("../ui/CasinoPanel.jsx"), /\{touch \? "Schließen" : spiel === "bj"/);
  assert.match(quelle("../Keller.jsx"), /<CasinoPanel\s+spiel=\{casinoOffen\}\s+touch=\{istTouch\(\)\}/);
  // Karte: Tipp-Sprache und größerer Fangbereich für den Finger
  const k = quelle("../ui/KarteApp.jsx");
  assert.match(k, /let bestD = handy \? TREFFER_FINGER : TREFFER_PX;/);
  assert.match(k, /handy \? "Tipp auf einen Ort oder auf den Boden/);
  assert.match(quelle("../ui/KellerMenue.jsx"), /<KarteApp karte=\{karte\} leute=\{leuteFarben\} vip=\{vip\} handy=\{handy\}/);
  // Leute: Knöpfe rutschen in die nächste Zeile, statt den Namen zu verdrängen
  assert.match(quelle("../ui/KellerMenue.jsx"), /<ul className="pk-t-liste pk-m-leute">/);
  const o = quelle("../ui/orientierung.css");
  assert.match(o, /\.pk-m-leute > li \{ flex-wrap: wrap;/);
  assert.match(o, /\.pk-m-leute > li > \.pk-t-titel \{ flex: 1 1 150px; \}/);
  // Tänze und Bar-Karte rollen, die Reiter brechen um; die Liste links im Tablet rollt
  const t = quelle("../../Spieleabend/ui/theme.css");
  assert.match(t, /\.pk-tanz-kasten \{[^}]*max-height: calc\(100% - 12px\); overflow-y: auto;/);
  assert.match(t, /\.pk-tanz-kasten \.pk-tanz-satz \{[^}]*flex-wrap: wrap; width: auto; max-width: 100%;/);
  assert.match(t, /\.pk-t-nav \{[^}]*overflow-y: auto; \}/);
  // Tablet quer: ohne Gehäuse und Home-Leiste
  const g = quelle("../ui/tabletGeraet.css");
  assert.match(g, /@media \(max-height: 500px\) \{[\s\S]*?\.pk-tg-kamera, \.pk-tg-taste, \.pk-tg-heim \{ display: none; \}/);
  assert.match(g, /@media \(pointer: coarse\) \{\s*\.pk-tg-heim \{ height: 24px; \}/);
  assert.match(quelle("../ui/schicht.css"), /@media \(pointer: coarse\) \{ \.pk-bar-nochmal small \{ display: none; \} \}/);
});
