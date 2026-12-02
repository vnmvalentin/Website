// ui/Hotbar.jsx — die Leiste unten in der Mitte: ein Kasten je Sache, die man gerade mit einer Taste tun kann.
//
// Ersetzt seit dem 26.11.2026 die lange Textzeile („Q: trinken · B: abbeißen · G: Tänze · …“ — Nutzer: „besser
// markieren, wenn man etwas machen kann“). Links stehen die Dinge, die man gerade HAT (Glas, Döner, Sache in der Hand)
// — sie erscheinen erst dann und sind hervorgehoben; rechts die, die immer gehen (Leuchtstäbe, Tänze, Sagen, von
// vorne). Die Leuchtstäbe sind in ihrer Farbe umrandet, solange man sie in den Händen hält.
//
// Nur Anzeige: Im Spiel ist die Maus gefangen, gedrückt werden die Tasten. Am Handy gibt es die Leiste nicht.
import React from "react";
import { Armchair, Bed, Beer, Camera, Cigarette, Droplets, Link2, Megaphone, MessageCircle, Music, PartyPopper, Sandwich, Spline, Undo2, Wand } from "lucide-react";

const REGENBOGEN = "linear-gradient(90deg, #ff3b3b, #ffe53b, #3dff6e, #3fa9ff, #b44dff)";

/**
 * Ein Kasten. da: man hat die Sache gerade (hervorgehoben); an: sie läuft gerade (z. B. Durchsage);
 * rand: Farbe des Rands (Leuchtstäbe) — "regenbogen" für den Verlauf; zahl: kleine Zahl unten rechts (Schlucke, Bisse).
 */
function Kasten({ Icon, taste, name, da = false, an = false, rand = null, zahl = null }) {
  const stil = rand === "regenbogen" ? { background: `linear-gradient(var(--pk-hb-fl), var(--pk-hb-fl)) padding-box, ${REGENBOGEN} border-box`, borderColor: "transparent" } : rand ? { borderColor: rand } : undefined;
  return (
    <div className={`pk-hb-kasten${da ? " da" : ""}${an ? " an" : ""}${rand ? " rand" : ""}`} style={stil}>
      <kbd>{taste}</kbd>
      <Icon size={24} aria-hidden="true" style={rand && rand !== "regenbogen" ? { color: rand } : undefined} />
      {zahl !== null && <em>{zahl}</em>}
      <span>{name}</span>
    </div>
  );
}

const DING_ICON = { kippe: Cigarette, troete: Megaphone, kanone: PartyPopper, peitsche: Spline, handschellen: Link2 };

/**
 * @param {{ glas: { rest: number } | null, doener: number, ding: { art: "kippe" | "troete" | "kanone", name: string } | null,
 *   uebel: boolean, dj: boolean, sagt: boolean, stab: { farbe: string | null } | null }} props
 *   glas/doener/ding: was man in der Hand hat; uebel: so betrunken, dass K geht; dj: man legt auf (X = Durchsage);
 *   stab: die Leuchtstäbe, die man gerade hält (null = keine); haltung: man sitzt oder liegt am Boden (Taste H: stehen →
 *   sitzen → liegen → stehen, Runde 49)
 */
export default function Hotbar({ glas = null, doener = 0, ding = null, uebel = false, dj = false, sagt = false, stab = null, haltung = null }) {
  return (
    <div className="pk-hotbar" role="group" aria-label="Was du gerade tun kannst">
      {glas && <Kasten Icon={Beer} taste="Q" name={glas.art === "trichter" ? "Zu zweit" : "Trinken"} da zahl={glas.rest} />}
      {/* der Trichter geht nur zu zweit — allein steckt man ihn mit R wieder weg (Runde 60) */}
      {glas?.art === "trichter" && <Kasten Icon={Undo2} taste="R" name="Wegstecken" da />}
      {doener > 0 && <Kasten Icon={Sandwich} taste="B" name="Abbeißen" da zahl={doener} />}
      {ding && <Kasten Icon={DING_ICON[ding.art] || PartyPopper} taste="F" name={ding.name} da />}
      {uebel && <Kasten Icon={Droplets} taste="K" name="Übergeben" da />}
      {dj && <Kasten Icon={Megaphone} taste="X" name={sagt ? "Du sprichst" : "Durchsage"} da an={sagt} />}
      {(glas || doener > 0 || ding || uebel || dj) && <i className="pk-hb-trenner" aria-hidden="true" />}
      <Kasten Icon={Wand} taste="L" name="Stäbe" rand={stab ? stab.farbe || "regenbogen" : null} />
      <Kasten Icon={Music} taste="G" name="Tänze" />
      <Kasten Icon={haltung === "sitzt" ? Bed : Armchair} taste="H" name={haltung === "sitzt" ? "Hinlegen" : haltung === "liegt" ? "Aufstehen" : "Hinsetzen"} an={!!haltung} />
      <Kasten Icon={MessageCircle} taste="↵" name="Sagen" />
      <Kasten Icon={Camera} taste="C" name="Von vorne" />
    </div>
  );
}
