// umkleide.js — was die Umkleide über ein Stück wissen muss und das Zufalls-Outfit (Runde 53, 29.11.2026). Rein, ohne
// React und three.js (node --test). Die Oberfläche steht in ui/PartyUmkleide.jsx.
import { GRUPPEN, TEILE, imVipPass, jetztKaufbar, ladenStueck, nurVip, vomOrt } from "./teile.js";
import { treueAb } from "./treue.js";

/** Diese Gruppen würfelt „Zufall“ (nicht: Hand, Spaßteile, Effekte, Betreiber). */
export const ZUFALL_GRUPPEN = new Set(["Kopf", "Gesicht", "Oberkörper", "Arme & Hände", "Beine & Füße", "Rücken"]);
/** Wie oft bei „Zufall“ ein Platz leer bleibt (sonst wäre jede Figur mit allem behängt). */
export const ZUFALL_LEER = { haare: 0.25, haarfarbe: 0.1, kopf: 0.6, brille: 0.7, bart: 0.75, gesicht: 0.7, ohr: 0.7, oberteil: 0.2, jacke: 0.65, hals: 0.7, arm: 0.7, handschuhe: 0.8, schmuck: 0.75, tattoo: 0.8, guertel: 0.7, beine: 0.15, struempfe: 0.75, schuhe: 0.1, ruecken: 0.8, fluegel: 0.85 };

/**
 * Wie steht es um ein Stück? → { art, preis?, cent?, saisonZu? }
 *   frei       tragen (nichts zu kaufen, oder schon gekauft, oder im Pass enthalten und man hat ihn)
 *   kaufen     Laden-Stück, das man noch nicht hat (preis: Kronkorken, cent: Echtgeld, vip: im Pass enthalten)
 *   vip        nur mit VIP-Pass (alte VIP-Stücke)
 *   ort        gibt es nur an seinem Ort (Kippe, Peitsche, Maske) oder als Gewinn
 * versteckte Andenken stehen gar nicht in der Liste (siehe zeigen).
 */
export function stueckStand(platz, nr, { besitz, vip, admin, monate = 0 }) {
  if (vomOrt(platz, nr)) return { art: "ort" };
  if (admin) return { art: "frei" };
  // Treue-Stück (Runde 60): nur über die Monate mit VIP-Pass — nichts zu kaufen (ab = ab diesem Monat)
  const ab = treueAb(platz, nr);
  if (ab) return vip && monate >= ab ? { art: "frei" } : { art: "treue", ab };
  const s = ladenStueck(platz, nr);
  if (s) {
    if (besitz?.has?.(s.id) || (vip && imVipPass(platz, nr))) return { art: "frei" };
    return { art: "kaufen", preis: s.preis, cent: s.cent || 0, vip: !!s.vip, saisonZu: !jetztKaufbar(platz, nr) };
  }
  if (!vip && nurVip(platz, nr)) return { art: "vip" };
  return { art: "frei" };
}

/**
 * Ein zufälliges Outfit aus allem, was man tragen darf (pure, für Tests): teile = jetziger Satz, darf(platz, nr) →
 * tragbar? zufall = () => 0…1. Hand, Spaßteile und Effekte bleiben, wie sie sind.
 */
export function zufallsOutfit(teile, darf, zufall = Math.random) {
  const aus = { ...teile };
  for (const g of GRUPPEN) {
    if (!ZUFALL_GRUPPEN.has(g.name)) continue;
    for (const [platz] of g.plaetze) {
      const moeglich = (TEILE[platz] || []).map((_, i) => i + 1).filter((nr) => darf(platz, nr));
      aus[platz] = !moeglich.length || zufall() < (ZUFALL_LEER[platz] ?? 0.5) ? 0 : moeglich[Math.floor(zufall() * moeglich.length) % moeglich.length];
    }
  }
  // (Runde 75: der Ganzkörper-Skin des Betreibers deckte das gewürfelte Outfit ganz zu — „Zufall“ legt ihn ab)
  if (aus.ganz) aus.ganz = 0;
  return aus;
}
