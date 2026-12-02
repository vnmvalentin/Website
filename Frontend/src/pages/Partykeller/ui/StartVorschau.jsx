// ui/StartVorschau.jsx — /partykeller, wie es das Vorrendern schreibt (Runde 66b, 2.12.2026). Nutzer: „wenn ich die
// Seite reloade (/partykeller), dann geht er auf /partykeller/ und dann kommt 403 Forbidden nginx“. Ursache: Seit Runde 61
// liegt die vorgerenderte Info-Seite in dist/partykeller/info/ — damit war dist/partykeller/ ein Ordner ohne index.html,
// und nginx (try_files … $uri/ …) hängte einen Schrägstrich an und verweigerte dann das Verzeichnis.
//
// Jetzt schreibt prerender.js auch /partykeller selbst: den Startbildschirm mit Gästeliste „wird geholt …“, ohne 3D und
// ohne Server. Wer die Seite lädt, sieht ihn sofort; sobald das Spiel geladen ist, ersetzt Keller.jsx ihn durch dieselbe
// Ansicht mit echten Daten (Keller.jsx zeigt ohne Saal-Code von Anfang an die Gästeliste).
import React from "react";
import SEO from "../../../components/SEO";
import { INFO_PFAD, spielJsonLd } from "../../Website/partykellerInfoTexte.js";
import { KELLER_SEO } from "../seo.js";
import StartSchirm from "./StartSchirm.jsx";

const nichts = () => {};

export default function StartVorschau() {
  return (
    <div className="sa-stage sa-steht">
      <SEO {...KELLER_SEO} jsonLd={spielJsonLd()} />
      <StartSchirm status="start" lobbys={null} laden={{ anteil: 0, schritt: "licht", fertig: false }} code={null} name="" infoPfad={INFO_PFAD} onRein={nichts} onOeffnen={nichts} onName={nichts} onNochmal={nichts} onListe={nichts} />
    </div>
  );
}
