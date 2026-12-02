// garden/core/werkzeug.js
// Der Werkzeugkasten — Kauf und Verbrauch, serverseitig.
//
// ── WARUM DAS HIERHER MUSSTE ─────────────────────────────────────────────────
// Gold gehört seit v3.0 dem Server, das Gekaufte lag aber im Browser
// (`toolInventory` kam aus dem PUT). Zwischen „bezahlt" und „gespeichert" klaffte
// damit eine Lücke, und JEDER Weg, der den Browserstand verwirft, fiel genau
// hinein: ein Nachladen nach Serverkonflikt, eine Migration beim Deploy, ein
// zweiter Tab, ein Verbindungsabriss. Ergebnis: Gold weg, Gießkanne nicht da.
// Genau das ist zweimal gemeldet worden („zehn gekauft, sechs bekommen" und
// „nach dem Deploy sind die Pflanztöpfe weg").
//
// Dagegen hilft kein besseres Nachreichen, sondern nur, die beiden Hälften in
// EINEN Schritt zu legen: hier wird Gold abgebucht UND das Werkzeug eingetragen.
// Dasselbe Muster wie beim Samenkauf (kaufeSamen in routes/gardenGameRoutes.js)
// und beim Briefkasten — überall dort, wo Wert entsteht oder wandert.
//
// Der Preis wird deshalb ebenfalls hier gerechnet und nicht mehr aus der Anfrage
// übernommen. Der Browser zeigt ihn nur an; die Formeln unten sind der Sollwert.

const { wirkung, belohnungsLevel } = require("./skills");

/**
 * Muss zu BACKPACK_MAX_LEVEL im GameContainer passen.
 *
 * BALANCING Aug 2026: war 25 (300 Plätze, Vollausbau ~2,1 Mrd). Bei Einkommen im
 * zweistelligen Milliardenbereich (Legendäre + Rainbow + Party + Skillbaum + Tiere
 * stapeln sich) war das nach wenigen Tagen erledigt — und blieb danach für immer
 * die einzige Stelle, an der noch Gold auszugeben gewesen wäre. 50 Stufen (550
 * Plätze) ziehen dieselbe Formel einfach weiter: Stufe 30 ≈ 10 Mrd, Stufe 40 ≈
 * 821 Mrd, Stufe 49 (letzter Kauf) ≈ 42,4 Billionen, in Summe ≈ 119,5 Billionen —
 * weit unter GOLD_MAX (9 Billiarden), aber endlich ein Ziel, das mit dem
 * Lategame-Einkommen mithält. Bestehende Käufe unter Stufe 25 sind unverändert,
 * die Formel selbst (rucksackPreis) bleibt gleich.
 */
const BACKPACK_MAX_LEVEL = 50;
/**
 * Wie viele Steinfelder es überhaupt gibt — Spiegel von STEINFELDER_GESAMT in
 * Frontend/.../GameContainer.jsx bzw. STEIN_REIHEN/STEIN_WEG_REIHEN in
 * engine/MapConfig.js. UNVERÄNDERT seit v3.3, auch nach dem v2-Fundament: 16
 * Erweiterungsreihen, davon 2 Holzwege, mal 14 Spalten (15 minus Wegspalte) =
 * 196. v2 kürzt nur den ACKER um eine Bande (siehe MapConfig.js), das
 * Steinfeld selbst bleibt exakt, was es war.
 */
const STEINFELDER_GESAMT = (16 - 2) * (15 - 1);
/** Aufladungen je gekaufter Spitzhacke. */
const HACKE_LADUNGEN = 4;

// rauschTraenke steht bewusst NICHT hier: getrunken wird über core/rausch.js (trinken),
// weil dabei auch die Wirkung eingetragen wird — ein bloßes Herunterzählen wäre ein
// verschenkter Trank.
const VERBRAUCHSGUeTER = { pickaxeUses: true, plantPots: true, wateringCans: true };

/**
 * Preis der nächsten Spitzhacke: 50.000 · 1,42^n.
 *
 * BALANCING v2: war 1,26^n (letzter Kauf ≈ 4,1 Mrd über alle 49 Käufe für die
 * 196 Steinfelder). Der ursprüngliche v2-Plan war, das Steinfeld selbst um zwei
 * Bänder zu vergrößern und die alte Kurve einfach weiterlaufen zu lassen — DAS
 * ist wieder verworfen (das Steinfeld bleibt bei 196, siehe STEINFELDER_GESAMT),
 * also muss jetzt die Kurve selbst die Arbeit machen: 50.000 · 1,42^n über
 * dieselben 49 Käufe (196 ÷ 4 Ladungen) landet beim letzten Kauf (n=48) bei
 * ≈ 1,02 Billionen. Muss zu getPickaxePrice im GameContainer passen.
 */
function pickaxePreis(gekauft) {
    return Math.floor(50000 * Math.pow(1.42, Math.max(0, Number(gekauft) || 0)));
}

/** Preis der nächsten Rucksackstufe: 20.000 · 1,55^n. */
function rucksackPreis(level) {
    return Math.max(1, Math.floor(20000 * Math.pow(1.55, Math.max(0, Number(level) || 0))));
}

/**
 * Der Werkzeugladen. `price` ist der Grundpreis; Spitzhacke und Rucksack rechnen
 * über die Formeln oben, weil ihr Preis mit jedem Kauf steigt.
 */
const WERKZEUGE = {
    pickaxe: { art: "verbrauch", feld: "pickaxeUses", menge: HACKE_LADUNGEN, bestand: null },
    shovel: { art: "einmalig", feld: "hasShovel", preis: 1000000, bestand: 1 },
    plant_pot: { art: "verbrauch", feld: "plantPots", menge: 1, preis: 1800, bestand: 10 },
    // Kein Lagerbestand: der Preis steigt exponentiell mit jeder Stufe (siehe
    // rucksackPreis) und bremst damit von selbst. Ein Limit von 1 pro Zehn-Minuten-
    // Rotation obendrauf hieß nur, dass volles Gold nutzlos herumlag — das war nie
    // die Absicht.
    backpack_upgrade: { art: "rucksack", preis: null, bestand: null },
    watering_can: { art: "verbrauch", feld: "wateringCans", menge: 1, preis: 5000, bestand: 10 },
    chest: { art: "einmalig", feld: "hasChest", preis: 750000, bestand: 1 },
    // Die Vitrine gibt es seit 22.11.2026 nicht mehr zu kaufen (aus dem Ladenregal genommen, siehe
    // TOOL_SHOP_ITEMS in routes/gardenGameRoutes.js). Der Eintrag bleibt, damit alte Spielstände ihr
    // hasVitrine behalten, bis migrations/schauplaetze.js sie umgestellt hat.
    vitrine: { art: "einmalig", feld: "hasVitrine", preis: 5000000, bestand: 1 },
    // Haus-Ausbau (22.11.2026, Wunsch des Betreibers): der Anbau macht das Haus nach rechts
    // breiter — ein Schauraum, in dem die Altäre stehen. Auf jedem Altar liegt ein Erntestück
    // in echter Größe und Farbe, für Besucher sichtbar. Altäre kauft man einzeln, höchstens
    // ALTAR_MAX; der Preis steigt mit jedem (altarPreis). Gelagert wird in `vitrineItems`
    // (core/economy.js ABLAGEN.vitrine: ein Stück je Altar).
    anbau: { art: "einmalig", feld: "hasAnbau", preis: 20000000, bestand: null },
    altar: { art: "altar", feld: "altare", preis: 2000000, bestand: null, braucht: "hasAnbau" },
    // Angeln (06.11., core/angeln.js): ohne Angel kein Wurf. Die Profi-Angel macht den
    // Fangbalken im Drill größer (Anzeige im AngelFenster) und setzt die Angel voraus.
    // 07.11.: 50.000 / 50 Mio waren nach einer halben Stunde bzw. am ersten Tag erreicht.
    angel: { art: "einmalig", feld: "hasAngel", preis: 750000, bestand: null },
    profiangel: { art: "einmalig", feld: "hasProfiAngel", preis: 250000000, bestand: null, braucht: "hasAngel" },
    // Aquarium (21.11., core/angeln.js): steht im Haus, darin schwimmen bis zu AQUARIUM_MAX
    // Fische — für Besucher sichtbar. Kostet keine Rucksackplätze.
    aquarium: { art: "einmalig", feld: "hasAquarium", preis: 25000000, bestand: null },
    // Köder: werden beim Auswerfen verbraucht, kein Rotations-Vorrat.
    koeder_wurm: { art: "verbrauch", feld: "koederWurm", menge: 10, preis: 500, bestand: null },
    koeder_teig: { art: "verbrauch", feld: "koederTeig", menge: 10, preis: 30000, bestand: null }, // preis = Anfangspreis, wächst mit (KOEDER_PREIS)
    koeder_leucht: { art: "verbrauch", feld: "koederLeucht", menge: 5, preis: 300000, bestand: null }, // preis = Anfangspreis, wächst mit (KOEDER_PREIS)
    // Rauschtrank (21.11., core/rausch.js): füllt den Ernte-Rausch zehn Minuten lang dreimal
    // so schnell. preis = Preis auf Level 1, wächst mit dem Level (rauschtrankPreis);
    // höchstens RAUSCHTRANK_MAX im Besitz.
    rauschtrank: { art: "verbrauch", feld: "rauschTraenke", menge: 1, preis: 25000, bestand: null },
};

/**
 * Preis des Rauschtranks nach Level (Entscheidung des Betreibers, 21.11.2026): ×10 je
 * zehn Level, dieselbe Kurve wie Missionen und Händler-Aufträge und wie sie bei Level 50
 * gedeckelt (belohnungsLevel) — 25.000 auf Level 1, 250.000 auf Level 11, rund 2 Mrd ab
 * Level 50. Auf zwei Stellen gerundet, damit im Laden keine krummen Beträge stehen.
 *
 * Die erste Fassung rechnete mit dem Ertrag des Ackers. Das ließ sich aushebeln: Acker
 * kurz leeren, zum Mindestpreis kaufen. Zusammen mit der Besitzgrenze geht auch das
 * Horten auf niedrigem Level nicht mehr.
 */
function rauschtrankPreis(state) {
    return nachLevel(state, Number(WERKZEUGE.rauschtrank.preis) || 0);
}
/** `basis` auf Level 1, ×10 je zehn Level, ab Level 50 gedeckelt, auf zwei Stellen gerundet. */
function nachLevel(state, basis) {
    const roh = basis * Math.pow(10, (belohnungsLevel(state?.xp) - 1) / 10);
    const stelle = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, roh))) - 1));
    return Math.round(roh / stelle) * stelle;
}
/** So viele Altäre passen in den Anbau (Spiegel: Frontend ui/HausInnen.jsx ALTAR_PLAETZE). */
const ALTAR_MAX = 10;
/**
 * Preis des nächsten Altars: 2 Mio · 2,5^n (n = schon gekaufte), auf zwei Stellen gerundet —
 * 2 / 5 / 13 / 31 / 78 / 200 / 490 Mio, dann 1,2 / 3,1 / 7,6 Mrd; alle zehn zusammen rund
 * 12,7 Mrd. Der erste kostet weniger als früher die Vitrine (5 Mio für zwölf Plätze), der
 * letzte ist ein Ziel fürs späte Spiel.
 */
function altarPreis(gekauft) {
    const roh = (Number(WERKZEUGE.altar.preis) || 0) * Math.pow(2.5, Math.max(0, Math.floor(Number(gekauft) || 0)));
    const stelle = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, roh))) - 1));
    return Math.round(roh / stelle) * stelle;
}

/** So viele Rauschtränke darf man höchstens besitzen (Spiegel: ui/laden/LadenFenster.jsx). */
const RAUSCHTRANK_MAX = 3;

const STANDARD = {
    pickaxeUses: 0, pickaxesBought: 0, hasShovel: false, hasChest: false, hasVitrine: false,
    backpackUpgraded: false, backpackLevel: 0, plantPots: 0, wateringCans: 0,
    hasAngel: false, hasProfiAngel: false, hasAquarium: false, koederWurm: 0, koederTeig: 0, koederLeucht: 0,
    hasAnbau: false, altare: 0,
    rauschTraenke: 0,
};

/** Werkzeugkasten eines Spielstands — immer vollständig, nie undefined. */
function werkzeugVon(state) {
    const roh = state?.toolInventory && typeof state.toolInventory === "object" ? state.toolInventory : {};
    const raus = { ...STANDARD };
    for (const [k, v] of Object.entries(STANDARD)) {
        const w = roh[k];
        raus[k] = typeof v === "boolean" ? w === true : Math.max(0, Math.floor(Number(w) || 0));
    }
    raus.backpackUpgraded = raus.backpackLevel > 0 || roh.backpackUpgraded === true;
    return raus;
}

/** Was der nächste Kauf dieses Werkzeugs kostet. */
function preisFuer(state, toolId) {
    const w = werkzeugVon(state);
    const eintrag = WERKZEUGE[toolId];
    if (!eintrag) return null;
    if (toolId === "pickaxe") {
        // „Bergmann" ist ein Preisnachlass, gedeckelt bei 60 %.
        const nachlass = Math.min(0.6, wirkung(state, "bergbau"));
        return Math.max(1, Math.floor(pickaxePreis(w.pickaxesBought) * (1 - nachlass)));
    }
    if (toolId === "backpack_upgrade") {
        // "Lagerist" ist seit v2 (Punkt 4) ein Preisnachlass, kein zweiter Rucksack-
        // Ausbau mehr — analog zu "Bergmann" bei der Spitzhacke oben. Gedeckelt bei
        // 60 %, dieselbe Grenze wie dort, auch wenn 8 Stufen à 5 % (40 %) sie nie
        // erreichen — falls die Staffel künftig wächst, ist die Grenze schon da.
        const nachlass = Math.min(0.6, wirkung(state, "lagerist"));
        return Math.max(1, Math.floor(rucksackPreis(w.backpackLevel) * (1 - nachlass)));
    }
    if (toolId === "watering_can") {
        // 07.11.: fest 5.000 Gold war ab der Wochenmitte fast gratis — ein Guss nimmt bis zu
        // 90 Minuten von einer Pflanze, die dann Millionen wert ist. Jetzt: das Dreifache des
        // Katalogwerts der übersprungenen Zeit einer Durchschnittspflanze deines Ackers
        // (echter Verdienst liegt 10–30× darüber, ein Guss lohnt sich also weiter).
        // Am Anfang bleibt es bei 5.000.
        // Gezählt wird nur Zeit, die ein Guss wirklich überspringen kann (höchstens eine Ernte).
        const { stundenErtrag } = require("./angeln"); // lazy: angeln lädt werkzeug
        const { stufeVon, giesskanneMinuten } = require("./skills");
        const { SEED_CATALOGUE } = require("./catalogue");
        const katalog = new Map(SEED_CATALOGUE.map((k) => [k.id, k]));
        const stunden = giesskanneMinuten(stufeVon(state || {}, "giesskanne")) / 60;
        const pflanzen = Object.values(state?.plotPlants || {});
        const zyklusH = (pf) => {
            const k = katalog.get(pf?.seedId);
            if (!k) return 0;
            return pf.singleUse === false ? (Number(k.fruitCycleSec) || 0) / 3600 : ((Number(k.growMinSec) || 0) + (Number(k.growMaxSec) || 0)) / 2 / 3600;
        };
        const jeGuss = pflanzen.length
            ? pflanzen.reduce((sum, pf) => sum + stundenErtrag(pf) * Math.min(stunden, zyklusH(pf)), 0) / pflanzen.length
            : 0;
        return Math.max(Number(eintrag.preis) || 0, Math.round(3 * jeGuss));
    }
    if (KOEDER_PREIS[toolId]) {
        // Köder wachsen mit dem Fang (07.11.): ein Stück kostet einen festen Anteil dessen,
        // was ein Fisch mit diesem Köder im Schnitt bringt (core/angeln.js ackerWert × Ø wert).
        // Vorher fest 50 Gold je Wurm — ab der ersten Woche praktisch gratis.
        const { ackerWert } = require("./angeln"); // lazy: angeln lädt werkzeug
        const k = KOEDER_PREIS[toolId];
        let jeStueck = Math.max(k.mindest, Math.round(k.einheiten * ackerWert(state || {})));
        // Leuchtköder zusätzlich nach Level (Wunsch des Betreibers, 21.11.2026): gemessen mit
        // dem Simulator lag der Acker-Preis auf Level 50 noch beim Mindestpreis (60.000 je
        // Stück) bei Milliarden Einkommen am Tag — der beste Köder war damit gratis. Dieselbe
        // Kurve wie beim Rauschtrank (×10 je zehn Level, bei 50 gedeckelt); es gilt der höhere
        // der beiden Preise. Fünf Stück kosten ab Level 50 rund 2,4 Mrd.
        if (k.jeLevel) jeStueck = Math.max(jeStueck, nachLevel(state, k.jeLevel));
        return jeStueck * (Number(eintrag.menge) || 1);
    }
    if (toolId === "rauschtrank") return rauschtrankPreis(state);
    if (toolId === "altar") return altarPreis(w.altare);
    return Math.max(0, Number(eintrag.preis) || 0);
}

/**
 * Köderpreis je Stück in Fischwert-Einheiten (ackerWert = Wert eines Fischs mit wert 1).
 * Ø Fang: Wurm ≈ 2, Teig ≈ 2,5, Leuchtköder ≈ 4 Einheiten → Anteil 25 / 35 / 45 %.
 * `mindest` = Preis je Stück am Spielanfang. Spiegel der Texte: ui/laden/LadenFenster.jsx.
 */
const KOEDER_PREIS = {
    koeder_wurm: { einheiten: 0.5, mindest: 50 },
    koeder_teig: { einheiten: 0.9, mindest: 3000 },
    // jeLevel = Preis je Stück auf Level 1 für die Level-Kurve (nachLevel); bis Level 11
    // liegt sie unter dem Mindestpreis und ändert nichts.
    koeder_leucht: { einheiten: 1.8, mindest: 60000, jeLevel: 6000 },
};

function fehler(status, text, extra = null) {
    return { ok: false, status, error: text, ...(extra || {}) };
}

/**
 * Ein Werkzeug kaufen. Prüft Preis, Gold, Vorrat und Einmaligkeit, bucht ab und
 * trägt ein — alles in einem Schritt, ohne await dazwischen. Zwei gleichzeitige
 * Anfragen können sich damit nicht überholen.
 *
 * @param {Function} restVorrat  (toolId) => wie viele dieser Spieler noch nehmen darf
 * @param {Function} merkeKauf   (toolId) => auf den Vorrat anrechnen
 */
function kaufeWerkzeug(state, toolId, { restVorrat, merkeKauf, freigelegteFelder = 0, goldMax = Infinity } = {}) {
    const eintrag = WERKZEUGE[String(toolId || "")];
    if (!eintrag) return fehler(400, "Dieses Werkzeug gibt es nicht.");
    // Nicht mehr im Regal — ohne diese Zeile ließe sie sich über die Schnittstelle weiter kaufen.
    if (toolId === "vitrine") return fehler(400, "Die Vitrine gibt es nicht mehr — bau dein Haus aus und stell Altäre auf.");
    const w = werkzeugVon(state);

    if (eintrag.art === "einmalig" && w[eintrag.feld] === true) {
        return fehler(400, "Das hast du schon.");
    }
    if (eintrag.braucht && w[eintrag.braucht] !== true) {
        return fehler(400, eintrag.braucht === "hasAnbau"
            ? "Altäre stehen im Anbau — bau zuerst dein Haus aus."
            : "Dafür brauchst du zuerst eine einfache Angel.");
    }
    if (eintrag.art === "altar" && w.altare >= ALTAR_MAX) {
        return fehler(400, `Mehr als ${ALTAR_MAX} Altäre passen nicht in den Anbau.`);
    }
    if (toolId === "rauschtrank" && w.rauschTraenke >= RAUSCHTRANK_MAX) {
        return fehler(400, `Mehr als ${RAUSCHTRANK_MAX} Rauschtränke kannst du nicht tragen.`);
    }
    if (toolId === "backpack_upgrade" && w.backpackLevel >= BACKPACK_MAX_LEVEL) {
        return fehler(400, `Der Rucksack ist voll ausgebaut (${50 + BACKPACK_MAX_LEVEL * 10} Plätze).`);
    }
    if (toolId === "pickaxe") {
        // Nicht mehr Aufladungen horten, als das Grundstück überhaupt hergibt.
        const offen = Math.max(0, STEINFELDER_GESAMT - Math.max(0, Number(freigelegteFelder) || 0));
        if (offen === 0) return fehler(400, "Dein Grundstück ist komplett freigelegt.");
        if (w.pickaxeUses >= offen) {
            return fehler(400, `Du hast schon genug Aufladungen für die restlichen ${offen} Steinfelder.`);
        }
    }
    if (eintrag.bestand !== null && typeof restVorrat === "function") {
        if (restVorrat(toolId) <= 0) return fehler(409, "Für diese Rotation ausverkauft.", { stock: 0 });
    }

    const preis = preisFuer(state, toolId);
    const gold = Math.max(0, Number(state.gold) || 0);
    if (gold < preis) {
        return fehler(400, `Dafür fehlen dir ${(preis - gold).toLocaleString("de-DE")} Gold.`);
    }

    // Ab hier wird nichts mehr abgelehnt: abbuchen und eintragen gehören zusammen.
    state.gold = Math.min(goldMax, gold - preis);
    if (eintrag.art === "einmalig") {
        w[eintrag.feld] = true;
    } else if (eintrag.art === "altar") {
        w.altare = Math.min(ALTAR_MAX, w.altare + 1);
    } else if (eintrag.art === "rucksack") {
        w.backpackLevel += 1;
        w.backpackUpgraded = true;
        state.toolInventory = w;
        state.inventoryMaxSlots = rucksackPlaetze(state);
    } else {
        w[eintrag.feld] += eintrag.menge;
        if (toolId === "pickaxe") w.pickaxesBought += 1;
    }
    state.toolInventory = w;
    if (typeof merkeKauf === "function" && eintrag.bestand !== null) merkeKauf(toolId);

    // Reststand NACH dem Kauf, fürs Nachziehen im Laden — dieselbe Anzeige-
    // Wahrheit, die schon der Samenkauf zurückgibt (siehe kaufeSamen). Ohne das
    // wusste der Browser nur, dass SEIN eigener Klick den Vorrat um eins senkt,
    // nie den echten Server-Stand: eine Antwort, die eine Verbindungsstörung
    // verschluckte, gab die lokale Reservierung zurück, obwohl der Kauf beim
    // Server längst durch war — der Laden zeigte dann mehr an, als noch da war.
    const stock = (eintrag.bestand !== null && typeof restVorrat === "function")
        ? restVorrat(toolId)
        : null;

    return { ok: true, gold: state.gold, bezahlt: preis, toolInventory: w, stock };
}

/**
 * Buy-All (v2, Punkt 12): dasselbe Werkzeug wiederholt kaufen, bis der nächste
 * Kauf aus IRGENDEINEM Grund scheitert — Gold, Rotations-Vorrat, eigener
 * Deckel (Spitzhacke: freigelegte Steinfelder; Rucksack: BACKPACK_MAX_LEVEL)
 * oder Einmaligkeit. Braucht keine Sonderfälle je Werkzeugart: `kaufeWerkzeug`
 * kennt sie schon alle, hier wird nur so lange wiederholt, wie es klappt.
 *
 * EIN Request statt N vom Client — sonst weiss der Browser bei einem
 * Fehlschlag mittendrin nicht, wie viele Käufe DAVOR schon durch waren, und
 * es gäbe N Kassen-Sounds hintereinander statt einem.
 */
function kaufeWerkzeugAlle(state, toolId, opts = {}) {
    let anzahl = 0;
    let bezahltGesamt = 0;
    let ersterFehler = null;
    let letzteAntwort = null;
    // Notbremse, kein erwarteter Fall — 200 reicht für jede Preiskurve in
    // diesem Spiel bei weitem, verhindert aber eine Endlosschleife, falls sich
    // ein Preis mal auf 0 verrechnet.
    for (let i = 0; i < 200; i++) {
        const antwort = kaufeWerkzeug(state, toolId, opts);
        if (!antwort.ok) { if (anzahl === 0) ersterFehler = antwort; break; }
        anzahl++;
        bezahltGesamt += antwort.bezahlt || 0;
        letzteAntwort = antwort;
    }
    if (anzahl === 0) return ersterFehler;
    return {
        ok: true, gold: state.gold, bezahltGesamt, anzahl,
        toolInventory: letzteAntwort.toolInventory, stock: letzteAntwort.stock,
    };
}

/**
 * Ein Verbrauchsgut aufbrauchen. Der Browser meldet nur, DASS er es benutzt —
 * heruntergezählt wird hier, damit ein verworfener Browserstand nichts erfindet
 * und nichts verschluckt.
 */
/**
 * Rucksackplätze — vom Server gerechnet, nicht aus dem Speicherstand des Browsers.
 *
 * 50 Grundplätze + 10 je Rucksackstufe. Bis November 2026 kam die Zahl aus dem PUT
 * und war bei 340 gedeckelt: frei eintragbar bis 340, und gleichzeitig brachten die
 * seit August kaufbaren Stufen 30–50 keinen einzigen Platz mehr. Ein bisher
 * gespeicherter höherer Wert (alte Lagerist-Plätze) bleibt erhalten, höchstens 340.
 */
function rucksackPlaetze(state) {
    const stufe = Math.min(BACKPACK_MAX_LEVEL, Math.max(0, Math.floor(Number(werkzeugVon(state).backpackLevel) || 0)));
    const alt = Math.min(340, Math.max(50, Number(state?.inventoryMaxSlots) || 50));
    return Math.max(50 + stufe * 10, alt);
}

/**
 * Wie viele Steinfelder dieser Spieler freilegen DARF: eins je verbrauchtem
 * Spitzhacken-Schlag. Für Spielstände von vor dieser Zählung gilt, was schon
 * freigelegt ist — das lässt sich im Nachhinein nicht mehr prüfen.
 */
function steinfelderErlaubt(state) {
    const n = Number(state?.steinfelderErlaubt);
    if (Number.isFinite(n) && n >= 0) return n;
    return Array.isArray(state?.plotUnlockedCells) ? state.plotUnlockedCells.length : 0;
}

function verbraucheWerkzeug(state, feld, anzahl = 1) {
    const key = String(feld || "");
    if (!VERBRAUCHSGUeTER[key]) return fehler(400, "Das lässt sich nicht verbrauchen.");
    const n = Math.max(1, Math.min(64, Math.floor(Number(anzahl) || 1)));
    const w = werkzeugVon(state);
    if (w[key] < n) return fehler(400, "Davon hast du nicht genug.");
    w[key] -= n;
    state.toolInventory = w;
    if (key === "pickaxeUses") state.steinfelderErlaubt = steinfelderErlaubt(state) + n;
    return { ok: true, toolInventory: w, verbraucht: n };
}

module.exports = {
    WERKZEUGE, STANDARD, BACKPACK_MAX_LEVEL, STEINFELDER_GESAMT, HACKE_LADUNGEN, RAUSCHTRANK_MAX, rauschtrankPreis,
    ALTAR_MAX, altarPreis,
    werkzeugVon, preisFuer, kaufeWerkzeug, kaufeWerkzeugAlle, verbraucheWerkzeug, pickaxePreis, rucksackPreis,
    rucksackPlaetze, steinfelderErlaubt,
};
