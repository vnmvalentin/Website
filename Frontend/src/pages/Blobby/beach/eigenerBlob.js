// beach/eigenerBlob.js — der eigene Blob für Blobby 3D: derselbe wie in Worldflip und am Spieleabend (dort im Menü
// bzw. vor dem Spiegel gestaltet, gespeichert in den Worldflip-Einstellungen). Laden-Teile nur, solange gekauft.
import { loadPrefs } from "../../Worldflip/prefs.js";

/** { c, h, f, m, … } — geht beim Erstellen und Beitreten an den Server, der ihn an alle im Raum weiterreicht */
export function eigenerBlob() {
  try {
    return loadPrefs().skin || null;
  } catch {
    return null;
  }
}
