// Pult-Look (Runde 69, 3.12.2026): Die Wahl merkt sich der Browser und schickt sie beim nächsten Auflegen von selbst.
// Im Prüfstand fiel der gemerkte Text zuerst immer auf „standard“ zurück (die allgemeine Lesehilfe nimmt nur Objekte).
// Server-Seite: Backend/partykeller/__tests__/pultlook.test.js. Ausführen: npm test -- Partykeller
import { test } from "node:test";
import assert from "node:assert/strict";

const speicher = new Map();
globalThis.localStorage = {
  getItem: (k) => (speicher.has(k) ? speicher.get(k) : null),
  setItem: (k, v) => speicher.set(k, String(v)),
  removeItem: (k) => speicher.delete(k),
};
const { PULT_LOOKS, ladePultLook, merkePultLook } = await import("../prefs.js");

test("Gemerkter Pult-Look kommt zurück; Unsinn wird zum normalen Pult", () => {
  assert.equal(ladePultLook(), "standard");
  for (const look of PULT_LOOKS) {
    merkePultLook(look);
    assert.equal(ladePultLook(), look);
  }
  merkePultLook("platin");
  assert.equal(ladePultLook(), "standard");
  speicher.set("partykeller.pultlook", "{kaputt");
  assert.equal(ladePultLook(), "standard");
  speicher.set("partykeller.pultlook", JSON.stringify({ look: "gold" }));
  assert.equal(ladePultLook(), "standard");
});
