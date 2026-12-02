// Sprechfeld.jsx — ein kurzer Satz für die Sprechblase über dem eigenen Kopf. Enter schickt ab, Esc bricht ab.
// Der Server säubert und begrenzt den Text (und verwäscht ihn, wenn man betrunken ist): Backend/partykeller/lallen.js.
import React, { useEffect, useRef, useState } from "react";

const TEXT_MAX = 80; // wie TEXT_MAX in lallen.js

/** @param {{ onSenden: (text: string) => void, onZu: () => void }} props */
export default function Sprechfeld({ onSenden, onZu }) {
  const [text, setText] = useState("");
  const feld = useRef(null);
  useEffect(() => {
    feld.current?.focus();
  }, []);
  return (
    <form
      className="sa-panel pk-sagen"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) onSenden(text);
        else onZu();
      }}
    >
      <label htmlFor="pk-sagen-feld">Sagen</label>
      <input
        id="pk-sagen-feld"
        ref={feld}
        type="text"
        value={text}
        maxLength={TEXT_MAX}
        autoComplete="off"
        enterKeyHint="send"
        placeholder="Was willst du sagen?"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onZu();
          }
        }}
      />
      <small>{`${text.length}/${TEXT_MAX}`}</small>
      <button type="submit" className="sa-btn"><span>Sagen</span></button>
    </form>
  );
}
