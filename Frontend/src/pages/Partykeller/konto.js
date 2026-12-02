// konto.js — der Partykeller am Konto: Favoriten, Tempo und Dropzeit je Lied (Regeln in kontoStand.js, Speicher in prefs.js,
// Anbindung in Keller.jsx). Wer angemeldet ist (Twitch, Discord oder Gast-Konto), hat seine Sammlung auf jedem Gerät;
// ohne Anmeldung bleibt alles wie bisher im Browser. Abzeichen oder Erfahrungspunkte gibt es dafür keine.
import { spielKonto } from "../../utils/spielKonto.js";
import { fuehreZusammen } from "./kontoStand.js";
import { liesSammlung, schreibSammlung } from "./prefs.js";

export const partykellerKonto = spielKonto("partykeller", {
  lies: liesSammlung,
  schreib: schreibSammlung,
  xp: () => 0,
  zusammenfuehren: fuehreZusammen,
});
