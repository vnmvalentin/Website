// npm test -- Partykeller — Runde 86 (4.12.2026): Tablet auf M aufgeräumt. Der Stimm-Effekt hat ein eigenes Rad auf
// Taste J (wie die Tänze auf G), der VIP-Pass steht groß oben rechts auf dem Startbildschirm (mit Bildern aus dem Spiel)
// statt als App im Raster. Geprüft werden die Zuordnungen und die Verdrahtung; wie es aussieht, zeigt der Prüfstand.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { FILTER, PTT_BELEGT, pttTaste } from "../sprach.js";
import { EFFEKT_ICON, EFFEKT_TEXT, effekt } from "../stimmEffekt.js";
import { TASTEN } from "../hilfe.js";
import { MARKEN } from "../orte.js";

const quelle = (datei) => readFileSync(new URL(datei, import.meta.url), "utf8");
const oeffentlich = (pfad) => new URL(`../../../../public${pfad}`, import.meta.url);

test("Stimm-Effekte: jeder hat ein Zeichen und einen Satz, Unbekanntes wird „Normal“", () => {
  for (const f of FILTER) {
    assert.ok(EFFEKT_ICON[f.id], `Zeichen für ${f.id}`);
    assert.ok(EFFEKT_TEXT[f.id]?.length > 10, `Satz für ${f.id}`);
    assert.equal(effekt(f.id).name, f.name);
  }
  assert.equal(effekt("quatsch").id, "normal");
  assert.equal(effekt(undefined).Icon, EFFEKT_ICON.normal);
});

test("Taste J: gehört dem Spiel (nicht als Push-to-talk wählbar) und steht in der Hilfe", () => {
  assert.ok(PTT_BELEGT.has("KeyJ"));
  assert.equal(pttTaste({ code: "KeyJ", name: "J" }).code, "KeyT", "eine früher gewählte Taste J fällt auf T zurück");
  const alle = TASTEN.flatMap((a) => a.tasten);
  assert.ok(alle.some((t) => t.taste === "J" && /Stimm-Effekt/.test(t.was)));
  // keine andere Zeile der Hilfe belegt J schon
  assert.equal(alle.filter((t) => t.taste.split(/[\s/–-]+/).includes("J")).length, 1);
});

test("Verdrahtung: J öffnet das Stimm-Rad, es zählt als offenes Fenster und Esc schließt es", () => {
  const s = quelle("../scene/saalSzene.js");
  assert.match(s, /if \(taste === "j" && !e\.repeat\) \{\s*e\.preventDefault\(\);\s*opts\.onStimmRad\?\.\(\);/);
  const k = quelle("../Keller.jsx");
  assert.match(k, /onStimmRad: \(\) => cb\.current\.stimmRad\(\)/);
  assert.match(k, /cb\.current\.stimmRad = \(\) => setStimmRadOffen\(\(o\) => !o\)/);
  assert.match(k, /const fensterOffen = [^;]*\|\| stimmRadOffen \|\|/);
  assert.match(k, /if \(pultOffen \|\| radOffen \|\| stimmRadOffen \|\|/, "Esc schließt das Rad");
  assert.match(k, /<StimmRad\s+klein=\{istTouch\(\)\}/);
  assert.match(k, /onVip=\{stimmRadVip\}/);
  assert.match(k, /stimme=\{effekt\(filterFuer\(partyPrefs\.stimmFilter, binVip\)\)\}/, "Leiste zeigt den Effekt, der wirklich läuft");
  assert.match(quelle("../ui/Hotbar.jsx"), /taste="J" name=/);
});

test("Stimm-Rad: 1–6 wählen, J und Esc schließen, ohne Pass öffnet jeder Effekt außer Normal die App „VIP“", () => {
  const r = quelle("../ui/StimmRad.jsx");
  assert.match(r, /if \(t === "escape" \|\| t === "j"\)/);
  assert.match(r, /n >= 1 && n <= FILTER\.length/);
  assert.match(r, /const zu = \(id\) => !vip && id !== "normal";/);
  assert.match(r, /const waehle = \(id\) => \(zu\(id\) \? onVip\(\) : onWahl\(id\)\);/);
  assert.match(r, /useEffect\(\(\) => \(\) => testAus\.current\?\.\(false\), \[\]\);/, "Selbst anhören endet mit dem Rad");
  assert.match(r, /<VipBand zu=\{gesperrt\} klein \/>/);
});

test("Tablet: kein Stimm-Effekt mehr unter den Apps, VIP nur im Dock, dafür die Karte oben rechts", () => {
  const m = quelle("../ui/KellerMenue.jsx");
  assert.ok(!m.includes("unten={"), "Stimm-Effekt unter den Apps ist weg");
  assert.ok(!m.includes("pk-m-effekte"), "auch seine Knöpfe");
  assert.match(m, /nurDock: x\.id === "vip"/);
  assert.match(m, /ecke=\{\s*\/\/[^\n]*\n\s*<VipKarte vip=\{vip\}/);
  // Karte „Du“: kein Saal-Code (steht oben in der Leiste) und keine VIP-Stufe (steht auf der VIP-Karte)
  const widget = m.slice(m.indexOf("widget={"), m.indexOf("ecke={"));
  assert.ok(!/Saal <b>/.test(widget) && !/VIP \{stufenName/.test(widget));
  // App „Sprachchat“: welcher Effekt läuft, und der Weg zum Rad
  assert.match(m, /onClick=\{\(\) => onStimmRad\?\.\(\)\}/);
  const g = quelle("../ui/TabletGeraet.jsx");
  assert.match(g, /apps\.filter\(\(a\) => !a\.nurDock\)\.map/, "Startbildschirm ohne nurDock");
  const dock = g.slice(g.indexOf('className="pk-tg-dock-apps"'), g.indexOf("dockRechts &&"));
  assert.ok(dock.includes("apps.map(") && !dock.includes("nurDock"), "im Dock stehen alle Apps");
});

test("VIP-Karte: Bilder liegen bereit, Orte gibt es auf der Karte, Preis nur, wenn verkauft wird", () => {
  const v = quelle("../ui/VipKarte.jsx");
  const bilder = [...v.matchAll(/bild: "([^"]+)"/g)].map((x) => x[1]);
  const orte = [...v.matchAll(/ort: "([^"]+)"/g)].map((x) => x[1]);
  assert.ok(bilder.length >= 3);
  for (const b of bilder) assert.ok(existsSync(oeffentlich(b)), `${b} fehlt`);
  for (const o of orte) assert.ok(MARKEN.some((m) => m.name === o && m.vip), `${o} ist ein VIP-Ort auf der Karte`);
  assert.match(v, /const preis = !vip && salesVisible\(\) \?/);
  assert.match(v, /const r = onGehe\(ziel, b\.ort\)/);
  // flach: kein Leuchten, kein Verlauf
  const css = quelle("../ui/vipKarte.css") + quelle("../ui/stimmRad.css");
  assert.ok(!/gradient|text-shadow|drop-shadow|blur\(/.test(css));
  for (const m of css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) assert.ok(Number(m[1]) >= 12, `Schrift ${m[1]} px`);
});
