// partykeller/socket.js — Socket.io-Anbindung des Partykellers (eigenes Spiel; Regeln in keller.js).
//
// Protokoll (Präfix `pk:`; Antworten per Ack `{ ok, error?, … }`)
//   Client → Server
//     pk:liste       {}                           Startseite: öffentliche Säle (Ack: liste [{ code, host, leute, max, dj, titel }])
//     pk:erstellen   { name, token, skin, oeffentlich? }  neuen Partykeller öffnen (Ack: code); oeffentlich: false = nur per Link
//     pk:beitreten   { code, name, token, skin }  beitreten oder wiederverbinden (Token = eigene Figur); voll → Absage
//     pk:profil      { name?, skin? }             Name oder Aussehen ändern
//     pk:ort         { x, z, r, n? }              eigene Position im Saal (ca. 10× je Sekunde)
//     pk:geste       { tanz }                     Tanz aus dem Rad (groove, salsa, … oder „stopp“)
//     pk:trinken     {}                           an der Bar ein Getränk nehmen (eine Stufe betrunkener)
//     pk:uebergeben  { klo? }                     sich übergeben (nur auf eigenen Wunsch, ab „betrunken“); klo: über der Schüssel (keine Pfütze)
//     pk:waschen     {}                           am Waschbecken im Klo: Bemalung aus dem Gesicht
//     pk:kritzeln    { punkte, farbe }            ein Strich an die Kritzelwand im Klo → an alle: pk:kritzel { strich }
//     pk:anstossen   { person }                   mit jemandem anstoßen (beide mit Glas) → an alle: pk:anstossen { a, b }
//     pk:flasche     {}                           im Sitzen die Flasche der Sitzecke drehen → an alle: pk:flasche { ecke, ab, sitz, wer, von, runden }
//     pk:pong        { x, y }                     Bierpong: Wurf auf eine Stelle des Tischs → an alle: pk:pong { stand, wurf? }
//     pk:status      { tablet?, stab? }           Menü oder Pult-Tablet offen: die Figur hält ein Tablet; stab: Leuchtstäbe (0 = keine, 1–8 Farbe)
//     pk:party       { art, … }                   DJ-Pult (party.js): dj | video | pause | spulen | stopp | weiter | regler | wunsch | effekt | ausklang …
//     pk:verlauf     {}                           Lied-Verlauf des Saals fürs Tablet (Ack: liste [{ id, nr, titel, von, um }], nr = laufendes Lied)
//     pk:sprach      { an, hoeren? }              Sprachchat an/aus; hoeren: nur zuhören ohne Mikrofon (für Durchsagen)
//     pk:durchsage   { an }                       nur der DJ mit Mikrofon: Durchsage an alle → an alle: pk:durchsage { id | null }
//     pk:kicken      { person }                   Gastgeber oder Betreiber der Seite: jemanden hinauswerfen
//     pk:sprung      { leicht? }                  Sprung (Leertaste) → an die anderen: pk:sprung { id, leicht }
//     pk:huepf       { h }                        Hüpfburg: Hüpfer mit Schwung beginnt (h m hoch; nur auf dem Polster) → an die anderen: pk:huepf { id, h }
//     pk:foto        {}                           Fotobox ausgelöst (nur in der Kabine) → an die anderen: pk:foto { id, name } (Fotowand)
//     pk:admin       { art, person? }             nur der Betreiber der Seite: pult (DJ vom Pult nehmen) | kritzel (Kritzelwand leeren) | pass (jemandem den Pass geben oder nehmen)
//                                                 | geschenk { person, stueck, weg?, grund? } (Stück, das es nur vom Betreiber gibt — geschenke.js; → an alle pk:partyfx { art: "geschenk", id, stueck }, an die beschenkte Person dazu { grund, dauerhaft, von })
//     pk:danke       {}                           „Danke sagen“ im Fenster nach einem Geschenk (Runde 75) → an die Betreiber im Saal: pk:hinweis
//     pk:event       { art }                      Betreiber oder wer einen Pass hat: abfahrt | auftauchen | gewitter | ueberladung
//                                                 (wuerfel | wuerfelAuf | wuerfelWelt { welt }: der DJ am Pult — Illusionswürfel)
//     pk:schicht     { art, … }                   Barkeeper-Schicht (schicht.js): an | aus | servieren { nr, drink } | tut { was }
//     pk:verlassen   {}
//   Server → Client
//     pk:schicht     Stand der Schicht (wer, Zettel, Stammgäste; rev, serverNow) oder null
//     pk:schichtfx   { art: serviert | sauer | tut, … }  einmaliges Ereignis an der Bar
//     pk:feierabend  { gedient, schnitt, trinkgeld, punkte, beste, minuten }  Abrechnung an die Person, die Schicht hatte
//     pk:keller      Zustand aus Sicht des Empfängers (keller.js sichtFuer): Leute, Party, Gastgeber
//     pk:ort         { id, x, z, r, n? }          jemand anderes ist gelaufen
//     pk:orte        [{ id, x, z, r, n? }, …]      mehrere sind gelaufen (gesammelt, höchstens alle 50 ms je Empfänger)
//     pk:geste       { id, tanz }
//     pk:rausch      { id, stufe, seit, glas, serverNow }  jemand hat einen Schluck genommen (auch an einen selbst)
//     pk:glas        { id, glas, neu }            jemand hat ein Glas bekommen ({ art, rest })
//     pk:kotzen      { id, ab, rausch, pfuetze, serverNow }  jemand übergibt sich ab der Serverzeit `ab`
//     pk:bauch       { id, bauch, biss?, serverNow }  Chips gegessen (biss) oder das Abklingen hat das Tempo gewechselt
//     pk:gemalt      { id, gemalt, von }          jemandem wurde im Schlaf etwas ins Gesicht gemalt
//     pk:ding        { id, ding }                 jemand benutzt die Sache in seiner Hand (Tröte, Konfetti-Kanone)
//                                                 (Pistole, Runde 70: dazu zucken = IDs derer, die nah beim Schuss stehen)
//     pk:dingWeg     { ding, text }               die eigene Sache ist weg (Pistole: Polizei oder Türsteher hat sie)
//     pk:status      { id, tablet, stab }
//     pk:party       Stand des Pults (DJ, Video, Regler, Wünsche; mit rev und serverNow)
//     pk:partyfx     { art, von }                 einmaliger Effekt: konfetti | nebel | blitz | feuer | co2
//     pk:hinweis     { text }
//     pk:rausgeworfen { von }
const { createKeller } = require("./keller");
const { baueSprachZugang } = require("./sprachZugang");
const { meldeSpielAn } = require("../lib/spielStatistik");

const TICK_MS = 5000;
const MAX_EVENTS_PER_SECOND = 60; // Laufen schickt ~10 Positionen je Sekunde, der Airhockey-Schläger bis zu 30

let keller = null;
// Kronkorken für Spielzeit (index.js reicht die Funktion beim ersten Socket herein; ohne sie sammelt niemand)
let spielzeitFn = null;
// Trinkgeld der Barkeeper-Schicht als Kronkorken (Runde 78; index.js reicht die Funktion herein, ohne sie nur Punkte)
let trinkgeldFn = null;
meldeSpielAn("partykeller", () => (keller ? keller.stats() : { raeume: 0, spieler: 0 }));

function getKeller(io) {
  if (!keller) {
    // DJ-Wertungen über den Abend hinaus (wertungen.js) — fällt der Speicher aus, läuft der Partykeller ohne ihn
    let wertungen = null;
    try {
      wertungen = require("./wertungen").createWertungen();
    } catch (e) {
      console.error("[partykeller] DJ-Wertungen werden nicht gemerkt:", e?.message || e);
    }
    // Andenken an Einsätze je Konto (andenken.js, Runde 53) — ohne Speicher gelten sie nur für den Abend
    let andenkenSpeicher = null;
    try {
      andenkenSpeicher = require("./andenken").createAndenken();
    } catch (e) {
      console.error("[partykeller] Andenken werden nicht gemerkt:", e?.message || e);
    }
    // Geschenke vom Betreiber je Konto (geschenke.js, Runde 69) — ohne Speicher gelten sie nur für den Abend
    let geschenkeSpeicher = null;
    try {
      geschenkeSpeicher = require("./geschenke").createGeschenke();
    } catch (e) {
      console.error("[partykeller] Geschenke werden nicht gemerkt:", e?.message || e);
    }
    keller = createKeller({ send: (id, event, payload) => io.to(id).emit(event, payload), sprachZugang: baueSprachZugang(), wertungen, ortBuendelMs: 50, spielzeit: (kontoId) => (spielzeitFn ? spielzeitFn(kontoId) : null), andenkenSpeicher, geschenkeSpeicher, trinkgeld: (kontoId, menge) => (trinkgeldFn ? trinkgeldFn(kontoId, menge) : null) });
    setInterval(() => {
      try {
        keller.tick();
      } catch (e) {
        console.error("[partykeller] Tick-Fehler:", e);
      }
    }, TICK_MS).unref();
  }
  return keller;
}

const ACTIONS = {
  "pk:erstellen": "erstellen",
  "pk:beitreten": "beitreten",
  "pk:profil": "profil",
  "pk:ort": "ort",
  "pk:geste": "geste",
  "pk:sprung": "sprung",
  "pk:huepf": "huepf", // Runde 71: Hüpfburg mit Schwung
  "pk:foto": "foto", // Runde 69: Fotobox ausgelöst → die anderen machen die Bilder für ihre Fotowand mit
  "pk:admin": "admin",
  "pk:danke": "danke", // Runde 75: „Danke sagen“ nach einem Geschenk vom Betreiber
  "pk:event": "event",
  "pk:trinken": "trinken",
  "pk:schluck": "schluck",
  "pk:uebergeben": "uebergeben",
  "pk:anstossen": "anstossen",
  "pk:flasche": "flasche",
  "pk:waschen": "waschen",
  "pk:kritzeln": "kritzeln",
  "pk:sitzen": "sitzen",
  "pk:aufstehen": "aufstehen",
  "pk:essen": "essen",
  "pk:malen": "malen",
  "pk:ding": "ding",
  "pk:automat": "automat",
  "pk:casino": "casino",
  "pk:kaugummi": "kaugummi",
  "pk:kippe": "kippe",
  "pk:steher": "steher", // Runde 70, Geheimnis „Polizei“: { art: "fesseln" | "waffe" } am Türsteher
  "pk:nehmen": "nehmen",
  "pk:bett": "bett",
  "pk:haltung": "haltung",
  "pk:schwimmtier": "schwimmtier",
  "pk:tierSchubs": "tierSchubs",
  "pk:stimme": "stimme",
  "pk:kreuz": "kreuz",
  "pk:rutsche": "rutsche",
  "pk:aufzug": "aufzug", // Runde 59: Fahrt wählen ({ nach }) oder Notruf ({ art: "notruf" })
  "pk:rad": "rad", // Runde 59: Riesenrad auf der Festwiese
  "pk:geister": "geister", // Runde 71: Geisterbahn auf der Festwiese
  "pk:schiess": "schiess", // Runde 59: Schießbude ({ art: "start" | "ende", treffer, punkte })
  "pk:absturz": "absturz",
  "pk:versteck": "versteck", // Verstecken im Dunkeln (Runde 59): eroeffnen | mitmachen | aussteigen | starten | schliessen | gefunden | pfeifen
  "pk:bulle": "bulle",
  "pk:lukas": "lukas",
  "pk:dart": "dart",
  "pk:greifer": "greifer",
  "pk:kicker": "kicker",
  "pk:flipper": "flipper",
  "pk:fesseln": "fesseln",
  "pk:security": "security",
  "pk:faellt": "faellt",
  "pk:folgen": "folgen",
  "pk:kreis": "kreis",
  "pk:stange": "stange",
  "pk:hockey": "hockey",
  "pk:pong": "pong",
  "pk:billard": "billard", // (Runde 59: Billard im Anbau)
  "pk:eishockey": "eishockey", // (Runde 60: Eishockey in der Eisbar)
  "pk:geld": "geld",
  "pk:sagen": "sagen",
  "pk:zuzweit": "zuzweit",
  "pk:arm": "arm",
  "pk:doener": "doener",
  "pk:marsh": "marsh", // Dach (Runde 55): Marshmallow nehmen, ans Feuer halten, essen
  "pk:rakete": "rakete", // Dach (Runde 55): Rakete von der Rampe
  "pk:konfetti": "konfetti",
  "pk:sprach": "sprach",
  "pk:signal": "signal",
  "pk:durchsage": "durchsage",
  "pk:kabine": "kabine",
  "pk:verlauf": "verlauf", // Runde 85: was lief gerade (Ack: liste [{ id, nr, titel, von, um }], nr = das laufende)
  "pk:status": "status",
  "pk:party": "party",
  "pk:kicken": "kicken",
  "pk:liste": "liste",
  "pk:schicht": "schicht", // Runde 78: Barkeeper-Schicht
  "pk:verlassen": "verlassen",
};

// ctx.isAdmin: ob hinter dem Socket die Twitch-Sitzung des Betreibers steckt (index.js)
// ctx.istVip: () => hat das Konto hinter dem Socket den VIP-Pass (billing/entitlements.js isVip)? Wird bei jedem
//   Betreten neu gefragt — wer den Pass gerade gekauft hat, hat ihn nach dem Zurückkommen ohne Neustart.
// ctx.spielzeit: (kontoId) => { gutgeschrieben, stand } — eine Minute Spielzeit als Kronkorken gutschreiben
//   (kontoStore.verdieneKronkorken); gilt für den ganzen Partykeller, gesetzt beim ersten Socket.
// ctx.trinkgeld: (kontoId, menge) => { gutgeschrieben, stand } — Trinkgeld der Barkeeper-Schicht (Runde 78), ebenso
function registerPartykellerSocket(socket, io, ctx = {}) {
  if (typeof ctx.spielzeit === "function") spielzeitFn = ctx.spielzeit;
  if (typeof ctx.trinkgeld === "function") trinkgeldFn = ctx.trinkgeld;
  const kellerCtx = {
    admin: ctx.isAdmin === true,
    kontoId: ctx.kontoId || null, // Konto hinter dem Socket (für die DJ-Wertung über den Abend hinaus)
    // Partykeller-Sachen aus dem Laden, die das Konto besitzt (Artikel-IDs) — bei jedem Betreten und Umziehen neu gefragt
    ladenBesitz: () => (typeof ctx.ladenBesitz === "function" ? ctx.ladenBesitz() : []),
    get vip() {
      try {
        return typeof ctx.istVip === "function" && ctx.istVip() === true;
      } catch (e) {
        console.error("[partykeller] VIP-Prüfung:", e?.message || e);
        return false;
      }
    },
    // Monate mit VIP-Pass (ctx.vipMonate: () => Zahl, billing/vipTreue.js) — daraus wird die Stufe am Namensschild
    get vipMonate() {
      try {
        return typeof ctx.vipMonate === "function" ? Math.floor(Number(ctx.vipMonate()) || 0) : 0;
      } catch (e) {
        console.error("[partykeller] VIP-Monate:", e?.message || e);
        return 0;
      }
    },
  };
  let windowStart = Date.now();
  let count = 0;
  const limited = () => {
    const t = Date.now();
    if (t - windowStart > 1000) {
      windowStart = t;
      count = 0;
    }
    count += 1;
    return count > MAX_EVENTS_PER_SECOND;
  };

  for (const [event, method] of Object.entries(ACTIONS)) {
    socket.on(event, (payload, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};
      if (limited()) return reply({ ok: false, error: "Zu viele Anfragen." });
      try {
        reply(getKeller(io)[method](socket.id, payload && typeof payload === "object" ? payload : {}, kellerCtx));
      } catch (e) {
        console.error(`[partykeller] ${event}:`, e);
        reply({ ok: false, error: "Serverfehler." });
      }
    });
  }

  socket.on("disconnect", () => {
    if (keller) keller.trennen(socket.id);
  });
}

module.exports = { registerPartykellerSocket };
