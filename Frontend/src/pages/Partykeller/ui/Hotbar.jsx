// ui/Hotbar.jsx — die Leiste unten in der Mitte: ein Kasten je Sache, die man gerade mit einer Taste tun kann.
//
// Ersetzt seit dem 26.11.2026 die lange Textzeile („Q: trinken · B: abbeißen · G: Tänze · …“ — Nutzer: „besser
// markieren, wenn man etwas machen kann“). Links stehen die Dinge, die man gerade HAT (Glas, Döner, Sache in der Hand)
// — sie erscheinen erst dann und sind hervorgehoben; rechts die, die immer gehen (Leuchtstäbe, Tänze, Sagen, von
// vorne, Menü). Die Leuchtstäbe sind in ihrer Farbe umrandet, solange man sie in den Händen hält.
// (M fürs Menü seit Runde 80 — Nutzer 4.12.2026: „in der Leiste unten gar nicht mehr den Shortcut von M für Menü“;
// er stand nur noch in der Zeile, die bei freier Maus erscheint)
//
// Runde 85 (Nutzer 4.12.2026): Glas und Essen zeigen, WAS man hat — der Cocktail mit Namen und in seiner Farbe, die
// Zuckerwatte als Lolli, der Crêpe als Stück; Bier, Kurzer & Co. mit ihrem Namen aus der Karte.
//
// Runde 86 (Nutzer 4.12.2026): J öffnet das Stimm-Rad — der Kasten zeigt den Effekt, der gerade läuft (ohne VIP-Pass
// immer „Stimme“, weil dann nur „Normal“ geht).
//
// Nur Anzeige: Im Spiel ist die Maus gefangen, gedrückt werden die Tasten. Am Handy gibt es die Leiste nicht.
import React from "react";
import { Armchair, Bed, Camera, Cigarette, ClipboardList, Crosshair, Droplets, Link2, Megaphone, MessageCircle, Mic, Music, PartyPopper, Spline, Tablet, Trash2, Undo2, Wand } from "lucide-react";
import { glasAnzeige, speiseAnzeige } from "../inDerHand.js";

const REGENBOGEN = "linear-gradient(90deg, #ff3b3b, #ffe53b, #3dff6e, #3fa9ff, #b44dff)";

/**
 * Ein Kasten. da: man hat die Sache gerade (hervorgehoben); an: sie läuft gerade (z. B. Durchsage);
 * rand: Farbe des Rands (Leuchtstäbe) — "regenbogen" für den Verlauf; zahl: kleine Zahl unten rechts (Schlucke, Bisse).
 */
function Kasten({ Icon, taste, name, da = false, an = false, rand = null, zahl = null, farbe = null }) {
  const stil = rand === "regenbogen" ? { background: `linear-gradient(var(--pk-hb-fl), var(--pk-hb-fl)) padding-box, ${REGENBOGEN} border-box`, borderColor: "transparent" } : rand ? { borderColor: rand } : undefined;
  return (
    <div className={`pk-hb-kasten${da ? " da" : ""}${an ? " an" : ""}${rand ? " rand" : ""}`} style={stil}>
      <kbd>{taste}</kbd>
      <Icon size={24} aria-hidden="true" style={rand && rand !== "regenbogen" ? { color: rand } : farbe ? { color: farbe } : undefined} />
      {zahl !== null && <em>{zahl}</em>}
      <span>{name}</span>
    </div>
  );
}

const DING_ICON = { kippe: Cigarette, troete: Megaphone, kanone: PartyPopper, peitsche: Spline, handschellen: Link2, pistole: Crosshair };

/**
 * @param {{ glas: { rest: number } | null, doener: number, ding: { art: "kippe" | "troete" | "kanone", name: string } | null,
 *   uebel: boolean, dj: boolean, sagt: boolean, stab: { farbe: string | null } | null }} props
 *   glas/doener/ding: was man in der Hand hat (speise: was es zu essen ist, null = Döner); uebel: so betrunken, dass K geht; dj: man legt auf (X = Durchsage);
 *   stab: die Leuchtstäbe, die man gerade hält (null = keine); haltung: man sitzt oder liegt am Boden (Taste H: stehen →
 *   sitzen → liegen → stehen, Runde 49); schicht: man steht hinter der Bar (Runde 82: R kippt das Glas an der
 *   Mixstation weg, 1–9 wählen einen Zettel im Bon); stimme: der Stimm-Effekt, der läuft ({ id, name, Icon } aus
 *   ../stimmEffekt.js, Runde 86)
 */
export default function Hotbar({ glas = null, doener = 0, speise = null, ding = null, uebel = false, dj = false, sagt = false, stab = null, haltung = null, schicht = false, stimme = null }) {
  const g = glasAnzeige(glas);
  const s = speiseAnzeige(speise);
  return (
    <div className="pk-hotbar" role="group" aria-label="Was du gerade tun kannst">
      {g && <Kasten Icon={g.Icon} taste="Q" name={g.name} farbe={g.farbe} da zahl={glas.rest} />}
      {/* der Trichter geht nur zu zweit — allein steckt man ihn mit R wieder weg (Runde 60) */}
      {glas?.art === "trichter" && !schicht && <Kasten Icon={Undo2} taste="R" name="Wegstecken" da />}
      {schicht && <Kasten Icon={Trash2} taste="R" name="Wegkippen" da />}
      {schicht && <Kasten Icon={ClipboardList} taste="1–9" name="Zettel" da />}
      {doener > 0 && <Kasten Icon={s.Icon} taste="B" name={s.name} farbe={s.farbe} da zahl={doener} />}
      {ding && <Kasten Icon={DING_ICON[ding.art] || PartyPopper} taste="F" name={ding.name} da />}
      {uebel && <Kasten Icon={Droplets} taste="K" name="Übergeben" da />}
      {dj && <Kasten Icon={Megaphone} taste="X" name={sagt ? "Du sprichst" : "Durchsage"} da an={sagt} />}
      {(glas || doener > 0 || ding || uebel || dj || schicht) && <i className="pk-hb-trenner" aria-hidden="true" />}
      <Kasten Icon={Wand} taste="L" name="Stäbe" rand={stab ? stab.farbe || "regenbogen" : null} />
      <Kasten Icon={Music} taste="G" name="Tänze" />
      <Kasten Icon={stimme?.Icon || Mic} taste="J" name={stimme && stimme.id !== "normal" ? stimme.name : "Stimme"} an={!!stimme && stimme.id !== "normal"} />
      <Kasten Icon={haltung === "sitzt" ? Bed : Armchair} taste="H" name={haltung === "sitzt" ? "Hinlegen" : haltung === "liegt" ? "Aufstehen" : "Hinsetzen"} an={!!haltung} />
      <Kasten Icon={MessageCircle} taste="↵" name="Sagen" />
      <Kasten Icon={Camera} taste="C" name="Von vorne" />
      <Kasten Icon={Tablet} taste="M" name="Menü" />
    </div>
  );
}
