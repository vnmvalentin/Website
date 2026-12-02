// garden/core/reskins.js
// Kosmetische Reskins für Schuppen, Briefkasten und Namensschild.
// Rein optisch — keine Werte, keine Vorteile, nur ein anderer Look. Genau
// deswegen dürfen sie richtig teuer sein: sie kosten nichts außer Gold, das
// sonst nur auf dem Konto steht.
//
// MUSS ZU ui/reskins.js (Frontend) PASSEN — dieselbe Liste baut dort den
// Laden auf. Läuft eine der beiden auseinander, verspricht der Laden etwas,
// das der Server nicht kennt (siehe core/deko.js für denselben Grundsatz).
const BASIS = "/garden-assets/world";

const RESKIN_KATALOG = {
    // Sortiert nach Preis aufsteigend (Feedback 01.09.: "am teuersten unten im
    // Menü") — reskinUebersicht reicht diese Reihenfolge unverändert an
    // GoldShopModal durch, die Liste hier IST die Anzeigereihenfolge.
    shed: [
        { id: "forge", name: "Alchemistenschmiede", price: 1_000_000, image: `${BASIS}/shed_variants/forge.png` },
        { id: "seedsman", name: "Globaler Saatenhandel", price: 3_000_000, image: `${BASIS}/shed_variants/seedsman.png` },
        { id: "herbs", name: "Kräuterkammer", price: 10_000_000, image: `${BASIS}/shed_variants/herbs.png` },
        { id: "orbital", name: "Orbitalstation", price: 25_000_000, image: `${BASIS}/shed_variants/orbital.png` },
        { id: "celestial", name: "Himmelskristall-Schrein", price: 50_000_000, image: `${BASIS}/shed_variants/celestial.png` },
        { id: "observatory", name: "Druidenhütte", price: 75_000_000, image: `${BASIS}/shed_variants/observatory.png` },
        { id: "void_weaver", name: "Leerenweber-Schrein", price: 100_000_000, image: `${BASIS}/shed_variants/void_weaver.png` },
        // Aus den Deko-Paketen im Laden der Website (21.11.2026, gelieferte Bilder, Frontend tools/paketGebaeude.cjs):
        // kein Goldpreis — frei, solange das Konto das Paket `laden` besitzt (gleicheLadenAb), auch für alle, die es
        // schon vorher gekauft haben. IDs nie umbenennen. Spiegel: Frontend ui/reskins.js, Türmaße engine/hausTuer.js.
        { id: "paket_spuk", name: "Hexenhaus", price: null, laden: "gf-deko-spuk", image: `${BASIS}/shed_variants/paket_spuk.png` },
        { id: "paket_feen", name: "Pilzhütte", price: null, laden: "gf-deko-feen", image: `${BASIS}/shed_variants/paket_feen.png` },
        { id: "paket_lava", name: "Gluthütte", price: null, laden: "gf-deko-lava", image: `${BASIS}/shed_variants/paket_lava.png` },
        { id: "paket_schrott", name: "Schrottbunker", price: null, laden: "gf-deko-schrott", image: `${BASIS}/shed_variants/paket_schrott.png` },
        { id: "paket_tiefsee", name: "Riffhütte", price: null, laden: "gf-deko-tiefsee", image: `${BASIS}/shed_variants/paket_tiefsee.png` },
        { id: "paket_galaxie", name: "Nebelhütte", price: null, laden: "gf-deko-galaxie", image: `${BASIS}/shed_variants/paket_galaxie.png` },
    ],
    mailbox: [
        { id: "dark", name: "Schattenpost", price: 1_500_000, image: `${BASIS}/mailbox_variants/dark.png` },
        { id: "rusty", name: "Rostiger Postkasten", price: 2_500_000, image: `${BASIS}/mailbox_variants/rusty.png` },
        { id: "brick", name: "Backstein-Postkasten", price: 5_000_000, image: `${BASIS}/mailbox_variants/brick.png` },
        { id: "cyber", name: "Cyber-Postfach", price: 10_000_000, image: `${BASIS}/mailbox_variants/cyber.png` },
        { id: "future", name: "Zukunftspost", price: 25_000_000, image: `${BASIS}/mailbox_variants/future.png` },
        { id: "magepunk", name: "Magepunk-Postfach", price: 35_000_000, image: `${BASIS}/mailbox_variants/magepunk.png` },
        { id: "nature", name: "Waldpostkasten", price: 50_000_000, image: `${BASIS}/mailbox_variants/nature.png` },
        // Aus den Deko-Paketen (21.11.2026) — wie die Schuppen oben. Spiegel: Frontend engine/Renderer.js MAILBOX_RESKIN_BILD.
        { id: "paket_spuk", name: "Spuk-Briefkasten", price: null, laden: "gf-deko-spuk", image: `${BASIS}/mailbox_variants/paket_spuk.png` },
        { id: "paket_feen", name: "Feen-Briefkasten", price: null, laden: "gf-deko-feen", image: `${BASIS}/mailbox_variants/paket_feen.png` },
        { id: "paket_lava", name: "Glut-Briefkasten", price: null, laden: "gf-deko-lava", image: `${BASIS}/mailbox_variants/paket_lava.png` },
        { id: "paket_schrott", name: "Schrott-Briefkasten", price: null, laden: "gf-deko-schrott", image: `${BASIS}/mailbox_variants/paket_schrott.png` },
        { id: "paket_tiefsee", name: "Riff-Briefkasten", price: null, laden: "gf-deko-tiefsee", image: `${BASIS}/mailbox_variants/paket_tiefsee.png` },
        { id: "paket_galaxie", name: "Sternen-Briefkasten", price: null, laden: "gf-deko-galaxie", image: `${BASIS}/mailbox_variants/paket_galaxie.png` },
    ],
    // Kein Bildwechsel — eine reine Farb-/Rahmen-Variante des Namensschilds über
    // dem Spieler, deshalb ohne `image`, dafür mit `farbe`.
    // 06.11.: Hüte für die eigene Figur, Hüte für die eigenen Tiere und Tapeten fürs Haus.
    // Ohne Bild: gezeichnet wird im Browser (engine/huete.js, ui/HausInnen.jsx THEMEN).
    hut: [
        { id: "muetze", name: "Strickmütze", price: 250_000 },
        { id: "blumenkranz", name: "Blumenkranz", price: 500_000 },
        { id: "kochmuetze", name: "Kochmütze", price: 1_000_000 },
        { id: "partyhut", name: "Partyhut", price: 2_000_000 },
        { id: "piratenhut", name: "Piratenhut", price: 5_000_000 },
        { id: "zylinder", name: "Zylinder", price: 10_000_000 },
        { id: "zauberhut", name: "Zauberhut", price: 25_000_000 },
        { id: "krone", name: "Krone", price: 100_000_000 },
        // Aus dem Laden der Website (Backend/laden/katalog.js, Spur D 18.11.2026): kein Goldpreis — frei, solange das
        // Konto den Artikel `laden` besitzt (gleicheLadenAb). IDs nie umbenennen: Käufe hängen am Artikel.
        { id: "erdbeermuetze", name: "Erdbeermütze", price: null, laden: "gf-hut-erdbeere" },
        { id: "imkerhut", name: "Imkerhut", price: null, laden: "gf-hut-imker" },
    ],
    // Fellmuster der eigenen Katze aus dem Laden der Website (18.11.2026): kein Goldpreis, kein Reiter im Gold-Shop —
    // gewählt wird in der Umkleide (core/wardrobe.js FELLMUSTER, dieselben IDs). Hier stehen sie, damit gleicheLadenAb
    // sie wie die Laden-Hüte freischaltet und nach einer Erstattung wegnimmt; „anlegen“ gibt es für sie nicht.
    fell: [
        { id: "siam", name: "Siam", price: null, laden: "gf-fell-siam" },
        { id: "schneetiger", name: "Schneetiger", price: null, laden: "gf-fell-schneetiger" },
        { id: "kuh", name: "Kuhflecken", price: null, laden: "gf-fell-kuh" },
        { id: "galaxie", name: "Galaxie", price: null, laden: "gf-fell-galaxie" },
        { id: "panda", name: "Panda", price: null, laden: "gf-fell-panda" },
        { id: "fuchs", name: "Fuchs", price: null, laden: "gf-fell-fuchs" },
        { id: "rauch", name: "Rauch", price: null, laden: "gf-fell-rauch" },
        { id: "biene", name: "Biene", price: null, laden: "gf-fell-biene" },
    ],
    // Besondere Katzen-Kostüme aus dem Laden der Website (18.11.2026, gelieferte Bilder): wie „fell“ nur hier, damit
    // gleicheLadenAb sie freischaltet; gewählt wird in der Umkleide (core/wardrobe.js LADEN_KOSTUEME, dieselben IDs).
    kostuem: [
        { id: "drachenritter", name: "Drachenritter", price: null, laden: "gf-kostuem-drachenritter" },
        { id: "waldlaeufer", name: "Waldläufer", price: null, laden: "gf-kostuem-waldlaeufer" },
        { id: "frostsoldat", name: "Frostsoldat", price: null, laden: "gf-kostuem-frostsoldat" },
        { id: "geisterpirat", name: "Geisterpirat", price: null, laden: "gf-kostuem-geisterpirat" },
        { id: "kapitaen", name: "Kapitän", price: null, laden: "gf-kostuem-kapitaen" },
        { id: "pharao", name: "Pharao", price: null, laden: "gf-kostuem-pharao" },
        { id: "samurai", name: "Neon-Samurai", price: null, laden: "gf-kostuem-samurai" },
        { id: "tiefsee", name: "Tiefseewächter", price: null, laden: "gf-kostuem-tiefsee" },
        { id: "cyborg", name: "Cyborg", price: null, laden: "gf-kostuem-cyborg" },
        { id: "schattenninja", name: "Schattenninja", price: null, laden: "gf-kostuem-schattenninja" },
        { id: "sternenmagier", name: "Sternenmagier", price: null, laden: "gf-kostuem-sternenmagier" },
        { id: "hoellenritter", name: "Höllenritter", price: null, laden: "gf-kostuem-hoellenritter" },
        { id: "wikinger", name: "Wikinger", price: null, laden: "gf-kostuem-wikinger" },
        { id: "tueftler", name: "Tüftler", price: null, laden: "gf-kostuem-tueftler" },
        { id: "nekromant", name: "Nekromant", price: null, laden: "gf-kostuem-nekromant" },
        { id: "paladin", name: "Paladin", price: null, laden: "gf-kostuem-paladin" },
    ],
    // Tier-Themen aus dem Laden der Website (18.11.2026): EIN Thema für alle eigenen Tiere, an- und abgelegt wie ein
    // Tierhut (Gold-Shop, Reiter „Tier-Themen“). Im Laden ein Bundle je Thema; die Bilder liegen je Tierart unter
    // animals/<tier>/<thema>-1.png und -2.png (Frontend tools/tierThemen.cjs), gezeichnet in engine/Renderer.js.
    tierthema: [
        { id: "lava", name: "Lava", price: null, laden: "gf-tiere-lava" },
        { id: "eis", name: "Eis", price: null, laden: "gf-tiere-eis" },
        { id: "schatten", name: "Schatten", price: null, laden: "gf-tiere-schatten" },
        { id: "roboter", name: "Roboter", price: null, laden: "gf-tiere-roboter" },
    ],
    tierhut: [
        { id: "schleife", name: "Schleife", price: 200_000 },
        { id: "blumenkranz", name: "Blumenkranz", price: 400_000 },
        { id: "partyhut", name: "Partyhut", price: 1_500_000 },
        { id: "zylinder", name: "Zylinder", price: 8_000_000 },
        { id: "krone", name: "Krone", price: 60_000_000 },
    ],
    tapete: [
        { id: "seedsman", name: "Samenhandlung", price: 500_000 },
        { id: "herbs", name: "Kräuterstube", price: 1_000_000 },
        { id: "forge", name: "Schmiede", price: 2_500_000 },
        { id: "observatory", name: "Sternwarte", price: 8_000_000 },
        { id: "celestial", name: "Kristallzimmer", price: 15_000_000 },
        { id: "orbital", name: "Raumstation", price: 30_000_000 },
        { id: "void_weaver", name: "Schattenzimmer", price: 50_000_000 },
    ],
    // Wandbilder fürs Haus (22.11.2026, Wunsch des Betreibers: „Bilder oder Dekorationen im Gold-Shop"): hängen
    // rechts vom Fenster an der Stelle des Bilds, das sonst zum Zimmer gehört. Ohne Bilddatei — gemalt wird im
    // Browser (ui/hausRaum.js `schmuck`, dieselben IDs).
    wandbild: [
        { id: "sonnenblumen", name: "Sonnenblumen", price: 300_000 },
        { id: "berge", name: "Bergsee", price: 750_000 },
        { id: "fisch", name: "Kapitaler Fang", price: 1_500_000 },
        { id: "katze", name: "Katzenporträt", price: 3_000_000 },
        { id: "leuchtturm", name: "Leuchtturm", price: 6_000_000 },
        { id: "sternennacht", name: "Sternennacht", price: 12_000_000 },
        { id: "wappen", name: "Hofwappen", price: 25_000_000 },
    ],
    // Möbel fürs Haus (22.11.2026, Wunsch des Betreibers: „neue Möbel"). Anders als die übrigen Kategorien wird hier
    // nichts „angelegt": jedes gekaufte Möbel steht im Haus und lässt sich dort umstellen oder wegräumen
    // (core/haus.js). Ohne Bilddatei — gemalt wird im Browser (ui/hausMoebel.js, dieselben IDs).
    moebel: [
        { id: "zimmerpalme", name: "Zimmerpalme", price: 400_000 },
        { id: "sessel", name: "Ohrensessel", price: 800_000 },
        { id: "buecherregal", name: "Bücherregal", price: 1_500_000 },
        { id: "sofa", name: "Sofa", price: 3_000_000 },
        { id: "esstisch", name: "Esstisch mit Stühlen", price: 5_000_000 },
        { id: "katzenbaum", name: "Kratzbaum", price: 8_000_000 },
        { id: "standuhr", name: "Standuhr", price: 15_000_000 },
        { id: "kamin", name: "Kamin", price: 40_000_000 },
    ],
    nameplate: [
        // `bg2` ist der zweite Farbverlaufs-Halt (Feedback 01.09.: "Textur statt
        // flacher Farbe") — ein diagonaler Verlauf von `bg` nach `bg2` statt einer
        // flachen Füllung, gezeichnet in _drawPlayerNametag (Renderer.js). Rein
        // kosmetisch wie der Rest hier, kein drittes Feld, weil ein Farbverlauf
        // ohne echte Textur-Grafik auskommt.
        { id: "gold", name: "Gold", price: 1_000_000, farbe: { bg: "#fef3c7", bg2: "#fcd34d", border: "#92400e", text: "#78350f" } },
        { id: "royal", name: "Königlich", price: 2_000_000, farbe: { bg: "#ede9fe", bg2: "#c4b5fd", border: "#5b21b6", text: "#4c1d95" } },
        { id: "neon", name: "Neon", price: 25_000_000, farbe: { bg: "#022c22", bg2: "#065f46", border: "#10b981", text: "#6ee7b7" } },
        { id: "rose", name: "Rosenquarz", price: 50_000_000, farbe: { bg: "#fce7f3", bg2: "#f9a8d4", border: "#be185d", text: "#831843" } },
        { id: "obsidian", name: "Obsidian", price: 5_000_000, farbe: { bg: "#18181b", bg2: "#3f3f46", border: "#71717a", text: "#e4e4e7" } },
        // Nicht käuflich: Belohnung der Saisonziele (core/saisonziele.js).
        { id: "kirschbluete", name: "Kirschblüte", price: null, saison: "fruehling", farbe: { bg: "#fdf2f8", bg2: "#fbcfe8", border: "#db2777", text: "#831843" } },
        { id: "sonnenglut", name: "Sonnenglut", price: null, saison: "sommer", farbe: { bg: "#fff7ed", bg2: "#fdba74", border: "#c2410c", text: "#7c2d12" } },
        { id: "laubgold", name: "Laubgold", price: null, saison: "herbst", farbe: { bg: "#fde68a", bg2: "#d97706", border: "#78350f", text: "#451a03" } },
        { id: "raureif", name: "Raureif", price: null, saison: "winter", farbe: { bg: "#f0f9ff", bg2: "#bae6fd", border: "#0369a1", text: "#0c4a6e" } },
        // Sammelziel: alle vier Jahreszeiten-Schilder (core/saisonziele.js).
        { id: "jahreskreis", name: "Jahreskreis", price: null, saison: "alle", farbe: { bg: "#fbcfe8", bg2: "#bae6fd", border: "#6d28d9", text: "#3b0764" } },
    ],
};

const KATEGORIEN = Object.keys(RESKIN_KATALOG);

function katalogFuer(kategorie) {
    return RESKIN_KATALOG[String(kategorie || "")] || null;
}

function eintragFuer(kategorie, id) {
    const liste = katalogFuer(kategorie);
    if (!liste) return null;
    return liste.find((r) => r.id === String(id || "")) || null;
}

/** Lazy wie bei Quests/Skills: legt die Struktur an, wenn sie noch fehlt. */
function bringeReskinsAufStand(state) {
    if (!state.reskins || typeof state.reskins !== "object") state.reskins = {};
    if (!state.reskins.gekauft || typeof state.reskins.gekauft !== "object") state.reskins.gekauft = {};
    if (!state.reskins.ausgeruestet || typeof state.reskins.ausgeruestet !== "object") state.reskins.ausgeruestet = {};
    for (const kat of KATEGORIEN) {
        if (!Array.isArray(state.reskins.gekauft[kat])) state.reskins.gekauft[kat] = [];
    }
    return state.reskins;
}

function reskinKaufen(state, kategorie, id) {
    const eintrag = eintragFuer(kategorie, id);
    if (!eintrag) return { ok: false, status: 400, error: "Diesen Reskin gibt es nicht." };
    const r = bringeReskinsAufStand(state);
    if (r.gekauft[kategorie].includes(eintrag.id)) return { ok: false, status: 400, error: "Schon gekauft." };
    if (eintrag.laden) return { ok: false, status: 400, error: "Gibt es im Laden der Website." };
    if (eintrag.saison || !(Number(eintrag.price) > 0)) return { ok: false, status: 400, error: "Gibt es nur über die Saisonziele." };
    const kontostand = Number(state.gold) || 0;
    if (kontostand < eintrag.price) return { ok: false, status: 400, error: "Nicht genug Gold." };
    state.gold = kontostand - eintrag.price;
    r.gekauft[kategorie].push(eintrag.id);
    // Frisch Gekauftes gleich anlegen — wer extra nochmal ins Menü tippen muss,
    // um das gerade Gekaufte überhaupt zu sehen, hält es leicht für kaputt.
    r.ausgeruestet[kategorie] = eintrag.id;
    // KEIN `gold` hier drin (Lehre aus core/quests.js questAbholen): die Antwort-
    // Hülle in gardenGameRoutes.js mischt ergebnis per Spread in ein Objekt, das
    // schon sein eigenes `gold` führt — der Kontostand kommt von DORT.
    return { ok: true, kategorie, id: eintrag.id };
}

/** Ohne Gold freischalten (Saisonziele). true, wenn es vorher noch fehlte. */
function schalteFrei(state, kategorie, id) {
    const eintrag = eintragFuer(kategorie, id);
    if (!eintrag) return false;
    const r = bringeReskinsAufStand(state);
    if (r.gekauft[kategorie].includes(eintrag.id)) return false;
    r.gekauft[kategorie].push(eintrag.id);
    return true;
}

/**
 * Designs aus dem Laden der Website mit dem Besitz des Kontos abgleichen: gekaufte freischalten, erstattete wieder
 * wegnehmen (und ablegen, falls getragen). besitzt(artikelId) → true | false | null (null = unbekannt, z. B. Laden
 * nicht erreichbar: dann bleibt alles, wie es ist).
 * @returns {boolean} true, wenn sich etwas geändert hat (dann speichern)
 */
function gleicheLadenAb(state, besitzt) {
    if (typeof besitzt !== "function") return false;
    const r = bringeReskinsAufStand(state);
    let geaendert = false;
    for (const kat of KATEGORIEN) {
        for (const eintrag of RESKIN_KATALOG[kat]) {
            if (!eintrag.laden) continue;
            const hat = besitzt(eintrag.laden);
            if (hat !== true && hat !== false) continue;
            const drin = r.gekauft[kat].includes(eintrag.id);
            if (hat && !drin) {
                r.gekauft[kat].push(eintrag.id);
                geaendert = true;
            } else if (!hat && drin) {
                r.gekauft[kat] = r.gekauft[kat].filter((x) => x !== eintrag.id);
                if (r.ausgeruestet[kat] === eintrag.id) r.ausgeruestet[kat] = null;
                geaendert = true;
            }
        }
    }
    return geaendert;
}

function reskinAusruesten(state, kategorie, id) {
    if (!KATEGORIEN.includes(String(kategorie || ""))) return { ok: false, status: 400, error: "Unbekannte Kategorie." };
    const r = bringeReskinsAufStand(state);
    // Leer/null = zurück zum Standard-Look.
    if (id === null || id === undefined || id === "") {
        r.ausgeruestet[kategorie] = null;
        return { ok: true, kategorie, id: null };
    }
    const gewuenscht = String(id);
    if (!r.gekauft[kategorie].includes(gewuenscht)) return { ok: false, status: 400, error: "Noch nicht gekauft." };
    r.ausgeruestet[kategorie] = gewuenscht;
    return { ok: true, kategorie, id: gewuenscht };
}

/** Für die eigene Laden-Ansicht: Katalog samt "schon gekauft" je Stück. */
function reskinUebersicht(state) {
    const r = bringeReskinsAufStand(state);
    const katalog = {};
    for (const kat of KATEGORIEN) {
        katalog[kat] = RESKIN_KATALOG[kat].map((eintrag) => ({
            ...eintrag,
            gekauft: r.gekauft[kat].includes(eintrag.id),
        }));
    }
    return { katalog, ausgeruestet: r.ausgeruestet };
}

/** Für die Welt-Momentaufnahme (siehe world/lobby.js): nur, was gerade sichtbar
 *  sein muss — Bildpfade fürs eigene UND fremde Grundstück, Nameplate-Farbe. */
function ausgeruesteteReskins(state) {
    const r = bringeReskinsAufStand(state);
    return { ...r.ausgeruestet };
}

module.exports = {
    schalteFrei, gleicheLadenAb,
    RESKIN_KATALOG, KATEGORIEN, katalogFuer, eintragFuer,
    reskinKaufen, reskinAusruesten, reskinUebersicht, ausgeruesteteReskins, bringeReskinsAufStand,
};
