// npm test -- Admin — utils/uebersetzungSchutz.js mit einer kleinen Node-Attrappe (kein DOM im Testlauf). Liegt hier,
// weil die Frontend-Tests nur unter src/pages gesucht werden.
import test from "node:test";
import assert from "node:assert/strict";
import { installiereUebersetzungSchutz } from "../../../utils/uebersetzungSchutz.js";

// Verhält sich bei insertBefore/removeChild wie der Browser: fremder Bezugsknoten → NotFoundError
function attrappe() {
  return class Knoten {
    constructor(name) { this.name = name; this.kinder = []; this.parentNode = null; }
    insertBefore(neu, bezug) {
      if (bezug != null && bezug.parentNode !== this) throw new Error("NotFoundError");
      if (neu.parentNode) neu.parentNode.removeChild(neu);
      const i = bezug == null ? this.kinder.length : this.kinder.indexOf(bezug);
      this.kinder.splice(i, 0, neu);
      neu.parentNode = this;
      return neu;
    }
    removeChild(kind) {
      if (kind.parentNode !== this) throw new Error("NotFoundError");
      this.kinder.splice(this.kinder.indexOf(kind), 1);
      kind.parentNode = null;
      return kind;
    }
  };
}

// Wie Google Translate: Textknoten raus, <font> an seine Stelle
function uebersetze(eltern, text) {
  const font = new eltern.constructor("font");
  eltern.insertBefore(font, text);
  eltern.removeChild(text);
  return font;
}

test("ohne Schutz: Einfügen vor übersetztem Text wirft (der Fehler aus /blobby)", () => {
  const K = attrappe();
  const knopf = new K("button");
  const symbol = knopf.insertBefore(new K("svg"), null);
  const text = knopf.insertBefore(new K("#text"), null);
  uebersetze(knopf, text);
  knopf.removeChild(symbol);
  assert.throws(() => knopf.insertBefore(new K("svg-lade"), text), /NotFoundError/);
});

test("mit Schutz: Neues wird angehängt statt abzustürzen", () => {
  const K = attrappe();
  assert.equal(installiereUebersetzungSchutz(K), true);
  const knopf = new K("button");
  const symbol = knopf.insertBefore(new K("svg"), null);
  const text = knopf.insertBefore(new K("#text"), null);
  uebersetze(knopf, text);
  knopf.removeChild(symbol);
  const lade = new K("svg-lade");
  assert.equal(knopf.insertBefore(lade, text), lade);
  assert.deepEqual(knopf.kinder.map((k) => k.name), ["font", "svg-lade"]);
  // Entfernen des schon ersetzten Texts: übersprungen, kein Fehler
  assert.equal(knopf.removeChild(text), text);
  assert.deepEqual(knopf.kinder.map((k) => k.name), ["font", "svg-lade"]);
});

test("mit Schutz: der Normalfall bleibt unverändert", () => {
  const K = attrappe();
  installiereUebersetzungSchutz(K);
  const liste = new K("ul");
  const b = liste.insertBefore(new K("b"), null);
  liste.insertBefore(new K("a"), b);
  assert.deepEqual(liste.kinder.map((k) => k.name), ["a", "b"]);
  liste.removeChild(b);
  assert.deepEqual(liste.kinder.map((k) => k.name), ["a"]);
});

test("nur einmal installiert, ohne DOM nichts", () => {
  const K = attrappe();
  assert.equal(installiereUebersetzungSchutz(K), true);
  assert.equal(installiereUebersetzungSchutz(K), false);
  assert.equal(installiereUebersetzungSchutz(null), false);
});
