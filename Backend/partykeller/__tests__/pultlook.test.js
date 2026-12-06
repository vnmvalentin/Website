// Partykeller, Pult-Looks (Runde 69, 3.12.2026): Gold, Holz, Neon — nur der DJ selbst und nur mit VIP-Pass (der
// Betreiber auch); ein neuer DJ beginnt wieder beim normalen Pult. Frontend: PULT_LOOKS in prefs.js gleich halten.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const party = require("../party");

const person = (id, mehr = {}) => ({ id, name: `P${id}`, raum: party.PARTY, connected: true, ...mehr });

function saal() {
  const p = party.neueParty();
  const leute = [person("vip", { vip: true }), person("gast"), person("chef", { admin: true })];
  return { p, leute, jetzt: 1_000_000 };
}

test("Nur der DJ wählt den Look; ohne Pass nur das normale Pult", () => {
  const { p, leute, jetzt } = saal();
  assert.equal(party.sicht(p, leute, jetzt).pultLook, "standard");
  // niemand am Pult: nicht der DJ
  assert.equal(party.aktion(p, leute[0], leute, { art: "pultlook", look: "gold" }, jetzt).ok, false);
  // Gast als DJ: kein Gold, aber „standard“ geht
  assert.equal(party.aktion(p, leute[1], leute, { art: "dj" }, jetzt).ok, true);
  const r = party.aktion(p, leute[1], leute, { art: "pultlook", look: "gold" }, jetzt);
  assert.equal(r.ok, false);
  assert.match(r.error, /VIP-Pass/);
  assert.equal(party.aktion(p, leute[1], leute, { art: "pultlook", look: "standard" }, jetzt).ok, true);
  // ein anderer als der DJ darf es auch mit Pass nicht
  assert.equal(party.aktion(p, leute[0], leute, { art: "pultlook", look: "neon" }, jetzt).ok, false);
  assert.equal(party.sicht(p, leute, jetzt).pultLook, "standard");
});

test("VIP-DJ und Betreiber: Gold, Holz, Neon; Unsinn wird abgelehnt", () => {
  const { p, leute, jetzt } = saal();
  party.aktion(p, leute[0], leute, { art: "dj" }, jetzt);
  for (const look of ["gold", "holz", "neon"]) {
    const rev = p.rev;
    assert.equal(party.aktion(p, leute[0], leute, { art: "pultlook", look }, jetzt).ok, true);
    assert.equal(party.sicht(p, leute, jetzt).pultLook, look);
    assert.equal(p.rev, rev + 1);
  }
  // derselbe Look noch einmal: nichts geändert
  assert.equal(party.aktion(p, leute[0], leute, { art: "pultlook", look: "neon" }, jetzt).still, true);
  for (const look of ["platin", "", null, 3, { look: "gold" }]) assert.equal(party.aktion(p, leute[0], leute, { art: "pultlook", look }, jetzt).ok, false);
  party.aktion(p, leute[0], leute, { art: "dj", an: false }, jetzt);
  party.aktion(p, leute[2], leute, { art: "dj" }, jetzt);
  assert.equal(party.aktion(p, leute[2], leute, { art: "pultlook", look: "holz" }, jetzt).ok, true);
});

test("Neuer DJ beginnt beim normalen Pult; ohne DJ sehen alle das normale Pult", () => {
  const { p, leute, jetzt } = saal();
  party.aktion(p, leute[0], leute, { art: "dj" }, jetzt);
  party.aktion(p, leute[0], leute, { art: "pultlook", look: "gold" }, jetzt);
  // das Pult geht an den Nächsten aus der Schlange
  assert.equal(party.aktion(p, leute[1], leute, { art: "schlange" }, jetzt).ok, true);
  party.aktion(p, leute[0], leute, { art: "dj", an: false }, jetzt);
  assert.equal(p.dj, "gast");
  assert.equal(party.sicht(p, leute, jetzt).pultLook, "standard");
  // frei: normales Pult, auch wenn im Stand noch etwas stünde
  p.pultLook = "neon";
  party.aktion(p, leute[1], leute, { art: "dj", an: false }, jetzt);
  assert.equal(p.dj, null);
  assert.equal(party.sicht(p, leute, jetzt).pultLook, "standard");
});

test("Seite und Server kennen dieselben Looks", () => {
  const datei = fs.readFileSync(path.join(__dirname, "../../../Frontend/src/pages/Partykeller/prefs.js"), "utf8");
  const m = datei.match(/export const PULT_LOOKS = \[([^\]]*)\]/);
  assert.ok(m, "prefs.js: PULT_LOOKS fehlt");
  const seite = m[1].split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
  assert.deepEqual(seite, party.PULT_LOOKS);
});
