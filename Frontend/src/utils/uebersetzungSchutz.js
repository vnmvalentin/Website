// uebersetzungSchutz.js — Browser-Übersetzung (Google Translate, Edge, Safari) bringt React nicht mehr zum Absturz.
//
// Die Seite ist deutsch. Wer sie übersetzen lässt, bekommt jeden Textknoten durch <font><font>…</font></font> ersetzt,
// React hält aber weiter den alten Textknoten fest. Tauscht es danach ein Element direkt vor so einem Text aus (Symbol
// neben Knopftext: Ladekreis statt Ball, Haken statt Kopieren), ruft es insertBefore(neu, alterText) auf. Der alte Text
// hängt nicht mehr im Knopf, der Browser wirft NotFoundError, und die ganze Seite fällt auf die Fehleranzeige
// (Fehlerprotokoll 20.11.2026, /blobby: Klick auf „Partie erstellen“). Das Muster steht dutzendfach auf der Seite.
//
// Abhilfe wie im React-Projekt vorgeschlagen (facebook/react#11538): insertBefore und removeChild nachsichtig machen,
// wenn der Bezugsknoten nicht mehr Kind ist. Neues wird dann am Ende angehängt statt verworfen (sichtbar, notfalls an
// leicht anderer Stelle), das Entfernen eines schon entfernten Knotens wird übersprungen. In allen anderen Fällen
// läuft die Originalfunktion unverändert.
//
// Wo sich Text neben einem wechselnden Symbol ändert, den Text trotzdem in ein eigenes <span> setzen: Dann stimmt auch
// die Reihenfolge, und der neue Text erscheint (unübersetzt) statt des alten übersetzten.

/**
 * Einmal beim Start (main.jsx), vor dem ersten Rendern.
 * @param {Function|null} [NodeKlasse]  die DOM-Klasse Node (austauschbar für Tests)
 * @returns {boolean} ob der Schutz jetzt neu installiert wurde
 */
export function installiereUebersetzungSchutz(NodeKlasse = typeof Node === "function" ? Node : null) {
  const proto = NodeKlasse?.prototype;
  if (!proto || typeof proto.insertBefore !== "function" || typeof proto.removeChild !== "function") return false;
  if (proto.__uebersetzungSchutz) return false;

  const einfuegen = proto.insertBefore;
  const entfernen = proto.removeChild;
  const hinweis = (was) => {
    if (import.meta.env?.DEV) console.warn(`[Übersetzungs-Schutz] ${was}: Knoten wurde von außen verändert (Browser-Übersetzung?)`);
  };

  proto.insertBefore = function insertBefore(neu, bezug) {
    if (bezug && bezug.parentNode !== this) {
      hinweis("insertBefore");
      return einfuegen.call(this, neu, null);
    }
    return einfuegen.apply(this, arguments);
  };
  proto.removeChild = function removeChild(kind) {
    if (kind && kind.parentNode !== this) {
      hinweis("removeChild");
      return kind;
    }
    return entfernen.apply(this, arguments);
  };
  Object.defineProperty(proto, "__uebersetzungSchutz", { value: true });
  return true;
}
