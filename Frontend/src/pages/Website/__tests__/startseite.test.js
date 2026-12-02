// npm test -- Website — Startseite: Texte vollständig auf Englisch; „Neu seit deinem letzten Besuch“ (utils/updatesGesehen.js,
// zeigt heute die Glocke).
import { test } from "node:test";
import assert from "node:assert/strict";
import { missingKeys } from "../../../i18n/core.js";
import { STARTSEITE_TEXTE } from "../startseiteTexte.js";
import { neueUpdates, merkeGesehen, liesGesehen, teileVersion } from "../../../utils/updatesGesehen.js";

function speicher(start = {}) {
  const m = new Map(Object.entries(start));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}

test("Englisch ist vollständig (Startseite)", () => {
  assert.deepEqual(missingKeys(STARTSEITE_TEXTE.dict("de"), STARTSEITE_TEXTE.dict("en")), []);
});

test("Neu seit dem letzten Besuch: erster Besuch zeigt nichts, danach nur Neueres", () => {
  const s = speicher();
  const v = (n) => ({ version: `v6.${n}: Titel ${n}`, date: `${n}.11.2026`, sections: [] });
  assert.deepEqual(neueUpdates([v(25), v(24)], s), []);
  assert.equal(liesGesehen(s), "v6.25: Titel 25");
  assert.deepEqual(neueUpdates([v(27), v(26), v(25), v(24)], s).map((u) => u.version), ["v6.27: Titel 27", "v6.26: Titel 26"]);
  merkeGesehen("v6.27: Titel 27", s);
  assert.deepEqual(neueUpdates([v(27), v(26)], s), []);
  // Unbekannter Merker (Liste umgebaut): nichts zeigen, auf die neueste setzen
  merkeGesehen("v1.0: gibt es nicht", s);
  assert.deepEqual(neueUpdates([v(28)], s), []);
  assert.equal(liesGesehen(s), "v6.28: Titel 28");
  assert.deepEqual(teileVersion("v6.25: Clash Royale Stats, Win Tracker"), { nummer: "v6.25", titel: "Clash Royale Stats, Win Tracker" });
  assert.deepEqual(teileVersion("v7"), { nummer: "v7", titel: "v7" });
});
