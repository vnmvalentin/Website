// ui/FeedbackReiter.jsx — Feedback direkt aus dem Menü des Partykellers (Runde 62, Nutzer 2.12.2026: „ein Feedback
// button ins M Menü unten einbauen“). Der Partykeller läuft ohne die Hülle der Website, das Feedback-Fenster aus der
// Kopfzeile (components/Layout.jsx) gibt es hier also nicht — dieselbe Schnittstelle, eigenes kleines Formular.
//
// POST /api/feedback/main { message, user, seite }: geht mit und ohne Konto. Wer angemeldet ist, bekommt die Antwort
// in die Glocke der Website; ohne Konto steht der Name der Figur dabei.
import React, { useState } from "react";
import { Check, Send } from "lucide-react";

const MIN = 5;
const MAX = 2000;

/** @param {{ name?: string }} props  name: Name der eigenen Figur (steht dabei, wenn man kein Konto hat); der Saal steht in der Adresse */
export default function FeedbackReiter({ name = "" }) {
  const [text, setText] = useState("");
  const [stand, setStand] = useState("offen"); // offen | sendet | gesendet | fehler
  const [fehler, setFehler] = useState("");
  const zuKurz = text.trim().length < MIN;

  async function senden() {
    if (zuKurz || stand === "sendet") return;
    setStand("sendet");
    setFehler("");
    try {
      const res = await fetch("/api/feedback/main", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ message: text.trim(), user: name || undefined, seite: window.location.pathname }),
      });
      if (res.ok) {
        setStand("gesendet");
        setText("");
        return;
      }
      // (die Bremse des Servers nennt selbst, warum: zu viele Nachrichten in kurzer Zeit)
      const antwort = await res.json().catch(() => null);
      setFehler(typeof antwort?.error === "string" ? antwort.error : "Das hat nicht geklappt. Versuch es gleich noch einmal.");
      setStand("fehler");
    } catch {
      setFehler("Keine Verbindung zum Server. Dein Text steht noch da — versuch es gleich noch einmal.");
      setStand("fehler");
    }
  }

  if (stand === "gesendet") {
    return (
      <section role="status">
        <span className="pk-t-label">Feedback</span>
        <p className="pk-m-feedback-dank"><Check size={16} aria-hidden="true" /><span>Angekommen, danke. Ich lese jede Nachricht selbst.</span></p>
        <button type="button" className="pk-t-btn" onClick={() => setStand("offen")}><span>Noch etwas schreiben</span></button>
      </section>
    );
  }
  return (
    <section>
      <label className="pk-t-label" htmlFor="pk-feedback-text">Feedback</label>
      <p className="pk-t-leer">Was fehlt, was nervt, was ist kaputt? Die Nachricht landet direkt bei mir. Bist du auf der Website angemeldet, antworte ich dir über die Glocke.</p>
      <textarea
        id="pk-feedback-text"
        className="pk-t-feld pk-m-feedback-text"
        value={text}
        maxLength={MAX}
        rows={7}
        placeholder="Zum Beispiel: Am Aufzug im Untergeschoss bleibe ich hängen, wenn …"
        disabled={stand === "sendet"}
        onChange={(e) => setText(e.target.value)}
      />
      {stand === "fehler" && <p role="alert" className="pk-m-feedback-fehler">{fehler}</p>}
      <div className="pk-m-zeile">
        <small className="pk-t-leer">{text.length} / {MAX}</small>
        <button type="button" className="pk-t-btn pk-t-haupt" disabled={zuKurz || stand === "sendet"} onClick={senden}>
          <Send size={15} /><span>{stand === "sendet" ? "Sende …" : "Absenden"}</span>
        </button>
      </div>
    </section>
  );
}
