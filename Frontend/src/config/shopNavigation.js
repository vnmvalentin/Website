// config/shopNavigation.js — der Reiter „Shop“ im Kopf und im Handy-Menü (components/Layout.jsx), rechts von „Contact“.
// Bewusst NICHT in navigation.js: der Reiter hat keine Übersichtsseite, gehört nicht ins Verzeichnis oder auf die
// Startseite und ist erst zu sehen, wenn verkauft werden darf (config/legal.js salesVisible — prüft Layout.jsx).
//
// Die Punkte je Spiel springen im Laden zum Abschnitt des Spiels (pages/Website/Laden.jsx, id „designs-<spiel>“).
// Neues Spiel mit Designs im Katalog (Backend/laden/katalog.js) → hier einen Punkt ergänzen; fehlt er, meldet es der
// Test pages/Website/__tests__/ladenDesigns.test.js.
//
// Seit 29.11.2026 oben der Punkt „Kronkorken“ (Reiter der Währung im Laden). Der Partykeller hat seine Texte schon hier;
// sein Punkt in SHOP_SPIELE kommt dazu, sobald es Artikel für ihn gibt (der Test verlangt genau die Spiele mit Artikeln).
import { ShoppingBag, Sparkles, Palette, Goal, Orbit, Volleyball, Sprout, PartyPopper } from "lucide-react";
import { KronkorkenIconNeutral } from "../components/kronkorkenZeichen.js";

const TEXTE = {
  de: {
    label: "Shop",
    tagline: "Kronkorken, Abo & Designs",
    kronkorken: { label: "Kronkorken", description: "Beim Spielen sammeln und gegen Sachen für die Spiele tauschen." },
    abo: { label: "Premium-Abo", description: "Für Streamer: vier Stream-Szenen und acht Extras, auch für Win Challenge und Bingo." },
    designs: { label: "Alle Designs", description: "Aussehen für die Spiele. Nur Optik, nie ein Vorteil." },
    "flick-soccer": { label: "Flick Soccer", description: "Scheiben-Designs." },
    worldflip: { label: "Worldflip & Spieleabend", description: "Outfits, Accessoires, Hüte und Muster für deinen Blob — auch in Blobby 3D." },
    blobby: { label: "Blobby Volley", description: "Stoffe für deinen Blob, Bälle und Plätze." },
    garden: { label: "Virtual Farm", description: "Deko-Pakete, Tier-Themen, Kostüme, Fellmuster und Hüte." },
    partykeller: { label: "Partykeller", description: "Kleidung und Accessoires für Kronkorken." },
  },
  en: {
    label: "Shop",
    tagline: "Bottle caps, subscription & designs",
    kronkorken: { label: "Bottle caps", description: "Collect them while playing and swap them for items in the games." },
    abo: { label: "Premium subscription", description: "For streamers: four stream scenes and eight extras, including Win Challenge and bingo." },
    designs: { label: "All designs", description: "Looks for the games. Cosmetic only, never an advantage." },
    "flick-soccer": { label: "Flick Soccer", description: "Disc designs." },
    worldflip: { label: "Worldflip & game night", description: "Outfits, accessories, hats and patterns for your blob — in Blobby 3D too." },
    blobby: { label: "Blobby Volley", description: "Skins for your blob, balls and courts." },
    garden: { label: "Virtual Farm", description: "Decoration packs, animal themes, costumes, fur patterns and hats." },
    partykeller: { label: "Partykeller", description: "Clothes and accessories for bottle caps." },
  },
};

/** Spiele mit eigenem Punkt im Reiter — Kennungen wie `spiel` im Katalog */
export const SHOP_SPIELE = [
  { spiel: "flick-soccer", icon: Goal },
  { spiel: "worldflip", icon: Orbit },
  { spiel: "blobby", icon: Volleyball },
  { spiel: "garden", icon: Sprout },
  // seit 29.11.2026: Kleidung und Accessoires für Kronkorken (Backend/laden/katalogPartykeller.js)
  { spiel: "partykeller", icon: PartyPopper },
];

/** Der Reiter in der Form eines Eintrags aus NAV_CATEGORIES (navigation.js) */
export function shopKategorie(lang = "de") {
  const t = TEXTE[lang] || TEXTE.de;
  return {
    key: "shop",
    label: t.label,
    to: "/laden",
    icon: ShoppingBag,
    tagline: t.tagline,
    links: [
      // (Reihenfolge wie die Reiter im Laden: Abo & VIP-Pass, Kronkorken, Designs)
      { id: "shop-abo", to: "/laden#abo", icon: Sparkles, ...t.abo },
      { id: "shop-kronkorken", to: "/laden#kronkorken", icon: KronkorkenIconNeutral, ...t.kronkorken },
      { id: "shop-designs", to: "/laden#designs", icon: Palette, ...t.designs },
      ...SHOP_SPIELE.map((s) => ({ id: `shop-${s.spiel}`, to: `/laden#designs-${s.spiel}`, icon: s.icon, ...t[s.spiel] })),
    ],
  };
}
