const express = require("express");
const { readJson, writeJsonAtomic } = require("../lib/jsonFile");
const createWinchallengeRouter = require("../winchallenge/winchallengeRoutes");
const createGardenRouter = require("../garden/routes/gardenGameRoutes");
const { farmStates, setFarmState, scheduleFarmsSave } = require("../garden/store/farms");
const { getFollowerCounts } = require("../lib/twitchFollowers");
const { wendeAn, baueKatalog } = require("../garden/admin");
const {
    notifyAdminUpdate, notifyPlotChanged, istOnline, weltUebersicht, notifyWelt,
} = require("../garden/world/lobby");
const ereignisse = require("../garden/world/ereignisse");
const wettbewerb = require("../garden/world/wettbewerb");
const { SEED_CATALOGUE } = require("../garden/core/catalogue");
const analytics = require("../analytics/analyticsStore");
const { discordUebersicht } = require("./discordUebersicht");
const { dataPath } = require("../lib/dataDir");

const PATHS = {
  adventure: dataPath("adventures-users.json"),
  bingo: dataPath("bingo-sessions.json"),
};

// Über lib/jsonFile.js: atomar, und eine kaputte Datei wird nie mit {} überschrieben
// (saveJson liefert dann false; der Grund steht im Server-Log)
function loadJson(key) {
  return readJson(PATHS[key], {});
}

function saveJson(key, data) {
  return writeJsonAtomic(PATHS[key], data);
}

// HIER: 'io' aus den Argumenten entpacken
module.exports = function createAdminRouter({
  requireAuth, STREAMER_TWITCH_ID, io, liveZahlen = () => ({}), discordClient = null, kontoStatistik = null,
}) {
  const router = express.Router();

  // Helper Funktion: Sendet Update-Signal an das Dashboard
  const notifyUpdate = (types) => {
      // Wir senden an den Raum "streamer:ID" (da ist das Dashboard drin)
      // types kann z.B. ["codes", "stats"] sein
      io.to(`streamer:${STREAMER_TWITCH_ID}`).emit("admin_data_changed", types);
  };

  // Middleware: Auth Check
  router.use(requireAuth, (req, res, next) => {
    if (String(req.twitchId) !== String(STREAMER_TWITCH_ID)) {
      return res.status(403).json({ error: "Access Denied" });
    }
    next();
  });

  // --- STATS OVERVIEW ---
  // Die Farm-Zahlen kommen aus dem Arbeitsspeicher, es gibt also keinen Grund, sie separat nachzuladen.
  router.get("/stats", (req, res) => {
      const adventure = loadJson("adventure");
      const bingo = loadJson("bingo");
      const winchallenge = createWinchallengeRouter.loadDb();

      const advPlayers = Object.keys(adventure).length;
      const activeBingoSessions = Object.values(bingo).length;
      const activeChallenges = Object.values(winchallenge).length;
      const welten = weltUebersicht();
      const gardenOnline = welten.reduce((s, w) => s + w.playerCount, 0);

      res.json({
        advPlayers, activeBingoSessions, activeChallenges,
        gardenPlayers: farmStates.size, gardenOnline, gardenWorlds: welten.length,
      });
  });

  // --- BESUCHERSTATISTIK ---
  // GET /api/admin/analytics?days=30 — Tagessummen aus analytics/analyticsStore.js
  router.get("/analytics", (req, res) => {
    try {
      res.json(analytics.getReport(req.query.days));
    } catch (e) {
      console.error("[admin] Besucherstatistik nicht lesbar:", e.message);
      res.status(500).json({ error: "Statistik nicht lesbar" });
    }
  });

  // --- SPIELE ---
  // GET /api/admin/spiele?days=30 — Besucher und Partien je Spiel, Trichter Startseite → Spiel (analytics) und was
  // gerade offen ist (lib/spielStatistik.js). Live-Zahlen einzeln abgesichert: fällt ein Spiel aus, fehlt nur seine Zeile.
  router.get("/spiele", (req, res) => {
    try {
      const r = analytics.getReport(req.query.days);
      let live = {};
      try { live = liveZahlen(); } catch (e) { console.error("[admin] Live-Zahlen:", e.message); }
      res.json({
        days: r.days, from: r.from, to: r.to,
        visitors: r.totals.visitors,
        spiele: r.spiele, trichter: r.trichter, seit: r.spieleSeit,
        live, at: Date.now(),
      });
    } catch (e) {
      console.error("[admin] Spiele-Statistik nicht lesbar:", e.message);
      res.status(500).json({ error: "Statistik nicht lesbar" });
    }
  });

  // --- KONTEN ---
  // GET /api/admin/konten?days=30 — Anmeldewege und Wiederkehr neuer Konten nach 1, 7 und 30 Tagen (konto/kontoStore.js)
  router.get("/konten", (req, res) => {
    if (!kontoStatistik) return res.status(404).json({ error: "Konten nicht angeschlossen" });
    try {
      res.json(kontoStatistik(req.query.days));
    } catch (e) {
      console.error("[admin] Konten-Statistik nicht lesbar:", e.message);
      res.status(500).json({ error: "Statistik nicht lesbar" });
    }
  });

  // --- DISCORD-BOT ---
  // GET /api/admin/discord — Server, Mitglieder, Neuzugänge, Verbindung
  router.get("/discord", (req, res) => {
    try {
      res.json(discordUebersicht(discordClient));
    } catch (e) {
      console.error("[admin] Discord-Übersicht:", e.message);
      res.status(500).json({ error: "Discord-Übersicht nicht lesbar" });
    }
  });

  // --- GENERIC GETTER ---
  router.get("/data/:type", (req, res) => {
    const { type } = req.params;
    if (type === "winchallenge") {
      return res.json(createWinchallengeRouter.loadDb());
    }
    if (!PATHS[type]) return res.status(400).json({ error: "Unknown DB type" });
    const data = loadJson(type);
    res.json(data);
  });

  // --- SPECIFIC UPDATES ---

  // ADVENTURE-NUTZER BEARBEITEN (Credits gibt es seit Oktober 2026 nicht mehr)
  router.post("/update/user", (req, res) => {
    const { targetId, changes } = req.body; 
    if (!targetId) return res.status(400).json({ error: "No ID" });

    let updatedAdventure = false;

    // Adventure Data
    const advDb = loadJson("adventure");
    if (advDb[targetId] || changes.skins || changes.highScore) { 
       if (!advDb[targetId]) advDb[targetId] = {};
       if (changes.skins) advDb[targetId].skins = changes.skins;
       if (changes.powerups) advDb[targetId].powerups = changes.powerups;
       if (changes.unlockedSlots) advDb[targetId].unlockedSlots = parseInt(changes.unlockedSlots);
       if (changes.highScore) advDb[targetId].highScore = parseInt(changes.highScore);
       saveJson("adventure", advDb);
       updatedAdventure = true;
    }

    res.json({ success: true });

    // SOCKET UPDATE TRIGGERN
    const updates = ["stats"];
    if (updatedAdventure) updates.push("adventure");
    notifyUpdate(updates);
  });
  
  // Aktivitäts-Auswertung: wer ist wie lange inaktiv, wer ist zur Löschung vorgemerkt
  router.get("/winchallenge/activity", (req, res) => {
    res.json(createWinchallengeRouter.getInactivityReport());
  });

  // Follower-Zahlen aller Win-Challenge-Streamer. Bewusst eine eigene Route und
  // nicht Teil von /data/winchallenge: die Liste soll sofort stehen, die Zahlen
  // kommen von Twitch und dürfen nachladen. ?fresh=1 umgeht den Zwischenspeicher.
  router.get("/winchallenge/followers", async (req, res) => {
    const db = createWinchallengeRouter.loadDb();
    const ids = Object.entries(db).map(([id, doc]) => String(doc?.userId || id));
    try {
      const followers = await getFollowerCounts(ids, {
        maxAgeMs: req.query.fresh === "1" ? 0 : undefined,
      });
      res.json({ followers, at: Date.now() });
    } catch (e) {
      console.error("[admin] Follower-Abruf fehlgeschlagen:", e.message);
      res.status(502).json({ error: "Twitch nicht erreichbar" });
    }
  });

  // DELETE ROUTEN
  router.delete("/winchallenge/:targetId", async (req, res) => {
      const ok = await createWinchallengeRouter.removeWinchallengeUser(
        String(req.params.targetId)
      );
      if (ok) {
          res.json({ success: true });
          notifyUpdate(["winchallenge", "stats"]);
      } else {
          res.status(404).json({ error: "Not found" });
      }
  });

  router.delete("/bingo/:sessionId", (req, res) => {
      const db = loadJson("bingo");
      if (db[req.params.sessionId]) {
          delete db[req.params.sessionId];
          saveJson("bingo", db);
          res.json({ success: true });

          // Notify
          notifyUpdate(["bingo", "stats"]);
      } else {
          res.status(404).json({ error: "Not found" });
      }
  });

  // ─── GARDEN ADMIN ─────────────────────────────────────────────────────────────

  // GET /api/admin/garden/users  — summary list of all garden players
  router.get("/garden/users", (req, res) => {
    const rows = [];
    for (const [userId, state] of farmStates.entries()) {
      rows.push({
        userId,
        twitchLogin: state.twitchLogin || null,
        gold: state.gold || 0,
        inventoryCount: (state.inventory || []).length,
        harvestedCount: (state.harvestedItems || []).length,
        petCount: (state.petInventory || []).length,
        plantCount: Object.keys(state.plotPlants || {}).length,
        expansions: state.plotExpansions || 0,
        updatedAt: state.updatedAt || 0,
        // Bei Online-Spielern wirkt ein Eingriff erst nach dem Nachladen, das die
        // Patch-Route anstösst — die Anzeige macht das im Menü sichtbar.
        online: istOnline(userId),
      });
    }
    rows.sort((a, b) => b.gold - a.gold);
    res.json({ users: rows });
  });

  /**
   * GET /api/admin/garden/worlds — wer steht gerade in welcher Welt.
   *
   * Getrennt von /garden/users, weil beide etwas anderes beantworten: dort steht,
   * WER einen Spielstand hat (Datenbank, ändert sich langsam), hier, wer JETZT
   * verbunden ist (Arbeitsspeicher, ändert sich im Sekundentakt).
   */
  router.get("/garden/worlds", (req, res) => {
    const worlds = weltUebersicht();
    res.json({
      worlds,
      online: worlds.reduce((s, w) => s + w.playerCount, 0),
      at: Date.now(),
    });
  });

  // GET /api/admin/garden/catalogue  — Auswahllisten für das Admin-Menü
  router.get("/garden/catalogue", (req, res) => {
    res.json(baueKatalog(createGardenRouter.katalog));
  });

  // ─── Welt: Wetter und Party von Hand ───────────────────────────────────────
  // Beides läuft sonst aus der Uhr bzw. der Ladenrotation und gilt damit bei allen
  // gleich (siehe garden/core/tageszeit.js). Hier liegt die Ausnahme davon; sie
  // steht nur im Arbeitsspeicher und ist nach einem Neustart wieder weg.

  // GET /api/admin/garden/welt — was gerade zusätzlich gilt
  router.get("/garden/welt", (req, res) => {
    res.json({ ...ereignisse.stand(), lagen: ereignisse.WETTERLAGEN, maxMinuten: ereignisse.MAX_MINUTEN });
  });

  // POST /api/admin/garden/welt { op: "wetter"|"party"|"aus", typ?, minuten? }
  router.post("/garden/welt", (req, res) => {
    const op = String(req.body?.op || "");
    let ergebnis;
    if (op === "wetter") ergebnis = ereignisse.setzeWetter(req.body?.typ, req.body?.minuten);
    else if (op === "party") ergebnis = ereignisse.starteParty(req.body?.minuten);
    else if (op === "aus") ergebnis = ereignisse.beendeAlles();
    else return res.status(400).json({ error: "Unbekannte Aktion." });
    if (!ergebnis.ok) return res.status(400).json({ error: ergebnis.error });

    // Sofort an alle. Der Poll auf /global-shop würde es auch mitbringen, aber erst
    // nach bis zu vier Sekunden — bei einem Knopf, der etwas Sichtbares auslöst,
    // ist das der Unterschied zwischen „geht" und „hakt".
    const welt = ereignisse.stand();
    notifyWelt(welt);
    const info = op === "wetter"
      ? `Wetter auf ${req.body?.typ} gesetzt.`
      : op === "party" ? "Party gestartet." : "Wetter und Party wieder aus der Uhr.";
    res.json({ ...welt, info });
  });

  // Reiter „Wettbewerb“ im Admin-Menü: laufende Woche, Sorte, Rangliste mit Erntezeiten
  // (die Zeit entscheidet Gleichstände, deshalb muss der Admin sie sehen).
  function wettbewerbAnsicht() {
    const woche = wettbewerb.wocheVon();
    const sorte = wettbewerb.sorteVon(woche.index);
    return {
      woche: woche.index, beginn: woche.beginn, ende: woche.ende, sorte,
      sorteName: SEED_CATALOGUE.find((s) => s.id === sorte)?.name || sorte,
      rangliste: wettbewerb.rangliste(farmStates, woche.index).slice(0, 20)
        .map((e, i) => ({ platz: i + 1, userId: e.userId, name: e.name, groesse: e.groesse, at: e.at })),
    };
  }

  // GET /api/admin/garden/user/:userId  — full state for one player
  router.get("/garden/user/:userId", (req, res) => {
    const uid = String(req.params.userId);
    const state = farmStates.get(uid);
    if (!state) return res.status(404).json({ error: "Nicht gefunden" });
    res.json({ userId: uid, state, online: istOnline(uid), wettbewerb: wettbewerbAnsicht() });
  });

  // PUT /api/admin/garden/user/:userId  — patch specific fields (gold, etc.)
  router.put("/garden/user/:userId", (req, res) => {
    const uid = String(req.params.userId);
    const existing = farmStates.get(uid);
    if (!existing) return res.status(404).json({ error: "Nicht gefunden" });
    const { gold } = req.body || {};
    const updated = { ...existing };
    if (typeof gold === "number" && gold >= 0) updated.gold = Math.floor(gold);
    updated.updatedAt = Date.now();
    updated.stateVersion = (Number(updated.stateVersion) || 0) + 1;
    updated.serverAenderungAb = updated.stateVersion;
    setFarmState(farmStates, uid, updated);
    scheduleFarmsSave(farmStates);
    // Auch der schmale Gold-Weg (Tabellenzeile im Dashboard) muss den Browser des
    // Spielers erreichen, sonst steht dort weiter der alte Betrag.
    notifyAdminUpdate(uid, `Gold: ${updated.gold.toLocaleString("de-DE")}`);
    res.json({ success: true, gold: updated.gold });
  });

  /**
   * POST /api/admin/garden/user/:userId/patch
   * Eine Aktion des Admin-Menüs: Gold, Stücke geben/entfernen, Listen leeren,
   * Werkzeug und Zähler setzen. Was erlaubt ist, steht in garden/admin.js —
   * gebaut werden die Stücke dort, damit der Browser keine Werte diktieren kann.
   */
  router.post("/garden/user/:userId/patch", (req, res) => {
    const uid = String(req.params.userId);
    const existing = farmStates.get(uid);
    if (!existing) return res.status(404).json({ error: "Nicht gefunden" });

    // Auf einer Kopie arbeiten: schlägt eine Aktion mittendrin fehl (z. B. beim
    // dritten von fünf Stücken), bleibt der gespeicherte Stand unberührt.
    const entwurf = { ...existing };
    const ergebnis = wendeAn(entwurf, req.body || {}, createGardenRouter.katalog);
    if (!ergebnis.ok) {
      return res.status(ergebnis.status || 400).json({ error: ergebnis.error });
    }

    entwurf.updatedAt = Date.now();
    // Weiterzählen macht jeden PUT ungültig, der beim Spieler schon unterwegs war —
    // sonst überschriebe genau der den Eingriff (siehe erhoeheVersion in
    // gardenGameRoutes.js). Sein Browser lädt daraufhin ohnehin nach.
    entwurf.stateVersion = (Number(entwurf.stateVersion) || 0) + 1;
    entwurf.serverAenderungAb = entwurf.stateVersion;
    setFarmState(farmStates, uid, entwurf);
    scheduleFarmsSave(farmStates);
    const erreicht = notifyAdminUpdate(uid, ergebnis.info);
    // Mitspieler in derselben Welt sehen Deko und Vitrine des Grundstücks — die
    // Momentaufnahme muss also auch ohne Zutun des Besitzers neu raus.
    notifyPlotChanged(uid);
    console.log(`[Garden-Admin] ${uid}: ${ergebnis.info}`);
    res.json({ success: true, info: ergebnis.info, state: entwurf, online: erreicht, wettbewerb: wettbewerbAnsicht() });
  });

  return router;
};