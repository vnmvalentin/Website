// ui/reskins.js
// Bildpfade für Schuppen-Reskins — NUR fürs Zeichnen (siehe GameContainer.jsx,
// wo area.shed.image danach umgeschaltet wird). Preise, Namen und "schon
// gekauft" kommen ausschließlich vom Server (GET /api/garden/reskins, siehe
// GoldShopModal) — hier steht bewusst nichts, das etwas anderes verspricht,
// als der Server tatsächlich auszahlt (dieselbe Regel wie beim Missionsbrett,
// core/quests.js). MUSS zu core/reskins.js (Backend) UND der gleichnamigen
// Kopie in engine/Renderer.js (Briefkasten + Namensschild) passen.
const BASIS = "/garden-assets/world";

/**
 * Looks aus den Deko-Paketen werden NICHT für alle vorab geladen (zusammen rund 670 KB): Sie laden erst, wenn jemand
 * in der Welt einen trägt. GameContainer.jsx nimmt sie damit aus seiner Vorladeliste.
 */
export const istPaketLook = (pfad) => /\/paket_[a-z]+\.png$/.test(String(pfad || ""));

export const SHED_RESKIN_BILD = {
    celestial: `${BASIS}/shed_variants/celestial.png`,
    forge: `${BASIS}/shed_variants/forge.png`,
    herbs: `${BASIS}/shed_variants/herbs.png`,
    observatory: `${BASIS}/shed_variants/observatory.png`,
    orbital: `${BASIS}/shed_variants/orbital.png`,
    seedsman: `${BASIS}/shed_variants/seedsman.png`,
    void_weaver: `${BASIS}/shed_variants/void_weaver.png`,
    // Aus den Deko-Paketen im Laden der Website (21.11.2026, tools/paketGebaeude.cjs)
    paket_spuk: `${BASIS}/shed_variants/paket_spuk.png`,
    paket_feen: `${BASIS}/shed_variants/paket_feen.png`,
    paket_lava: `${BASIS}/shed_variants/paket_lava.png`,
    paket_schrott: `${BASIS}/shed_variants/paket_schrott.png`,
    paket_tiefsee: `${BASIS}/shed_variants/paket_tiefsee.png`,
    paket_galaxie: `${BASIS}/shed_variants/paket_galaxie.png`,
};
