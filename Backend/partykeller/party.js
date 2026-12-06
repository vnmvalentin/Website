// partykeller/party.js — die Regeln des DJ-Pults: wer auflegt, welches Video läuft, Regler, Musikwünsche, Effekte.
//
// Wer im Saal ist, kann sich am Pult als DJ anmelden (immer nur eine Person). Der DJ startet YouTube-Videos und stellt
// ein, was alle sehen und hören: Lautstärke, Nebel, Blitzlicht, Tempo der Lichter, Farbe, Laser, Discokugel,
// Lichtkegel. Alle anderen können Musikwünsche abgeben, die der DJ mit einem Klick spielt.
//
// Der Server spielt nichts ab: Er merkt sich, WELCHES Video seit WANN läuft (video.startAt in Serverzeit, bei Pause
// die Stelle in Sekunden). Jeder Browser rechnet daraus seine Stelle und spult dorthin — so hören alle dasselbe, auch
// wer später hereinkommt. Wie lang ein Video ist und wie es heißt, weiß nur der Browser; er meldet Titel und Ende.
//
// Reine Funktionen auf einem Zustand (room.party), ohne Netz testbar; keller.js ruft sie auf und verschickt den Stand.

const PARTY = "party"; // person.raum muss so heißen (keller.js setzt es für alle: der ganze Saal ist der Partykeller)
const WUNSCH_MAX = 12; // so viele offene Wünsche von Gästen
// so lang wird die Playlist höchstens (Wünsche und Lieder des DJs zusammen). Seit 4.12.2026 200 statt 100 (Nutzer:
// „können wir 200 lieder in die dj queue erlauben?“) — so passt eine ganze YouTube-Playlist (VIELE_MAX) hinein.
const LISTE_MAX = 200;
const VIELE_MAX = 200; // so viele Lieder nimmt „viele auf einmal“ höchstens entgegen (eine YouTube-Playlist, ein Ordner)
const BLENDE_MAX = 12; // Übergang: so viele Sekunden laufen zwei Lieder höchstens übereinander
// Übergang: so lange vor dem ersten Ton bekommt jeder Browser Bescheid, damit das nächste Lied schon geladen ist
const VORLAUF_MS = 1500;
const AUSKLANG_AB_S = 20; // „das Lied ist gleich zu Ende“ glaubt der Server erst nach so vielen Sekunden
const WUNSCH_MS = 3000; // höchstens ein Musikwunsch je Person in dieser Zeit
const EFFEKT_MS = 700; // Konfetti, Nebelstoß, Feuer … nicht im Dauerfeuer
// salve: eine Salve Raketen auf einmal (zu sehen nur bei offenem Dach)
// (laserkaefig seit 27.11.2026: Laser bilden einen Käfig um die Tanzfläche — Frontend scene/laserKaefig.js)
// (vorhang seit 27.11.2026: Funkenvorhang über die ganze Breite der Bühne — Frontend scene/effekte.js)
const EFFEKTE = ["konfetti", "nebel", "blitz", "feuer", "co2", "funken", "blasen", "ballons", "schaum", "blender", "salve", "laserkaefig", "vorhang"];
// Drop: der DJ zählt an der Leinwand herunter, alle gehen in die Hocke und springen zur Zeit `um` gemeinsam hoch
const DROP_VORLAUF_MS = 4000;
const DROP_PAUSE_MS = 20 * 1000; // frühestens so lange nach dem letzten Drop
// Dropzeit: Der DJ legt für das laufende Lied fest, bei welcher Sekunde der Drop kommt (video.dropBei). Der Server
// zählt dann von selbst DROP_VORLAUF_MS vorher herunter (dropFaellig) — einmal je Durchlauf der Stelle.
const DROP_SPAET_MS = 1000; // ist die Stelle näher als das (oder vorbei), wird nicht mehr angezählt
// Dach auf: das Dach über der Tanzfläche fährt auseinander, die Fläche hebt mit allen darauf ab, Feuerwerk, zurück.
// Der DJ bestimmt, wann es wieder hinuntergeht (Aktion „landen“, frühestens nach dem Steigen); sonst landet die Fläche
// nach FLUG_MAX_MS von selbst. Vom Landen bis das Dach zu ist, vergehen FLUG_ENDE_MS.
// (Frontend: pages/Partykeller/flug.js FLUG.steigen, FLUG_MAX_S, FLUG_ENDE_S — gleich halten.) Einmal je Lied.
const FLUG_AUF_MS = 16 * 1000;
const FLUG_MAX_MS = 180 * 1000;
const FLUG_ENDE_MS = 14500;
const FLUG_MS = FLUG_MAX_MS + FLUG_ENDE_MS; // längste Dauer des ganzen Ablaufs
/** Läuft „Dach auf“ gerade noch (bis das Dach wieder zu ist)? */
const flugLaeuft = (p, jetzt) => !!p.flug && jetzt < (p.flug.runter ?? p.flug.ab + FLUG_MAX_MS) + FLUG_ENDE_MS;
// Illusionswürfel (Runde 61): höchstens so lange zu, so lange dauert das Öffnen (Frontend: wuerfel.js WUERFEL_ZEIT max/auf)
const WUERFEL_MAX_MS = 180000;
const WUERFEL_AUF_MS = 5000;
const STERNE_MS = 1000; // die Wertung für den DJ nicht im Dauerfeuer ändern
const FARBEN = 9; // Farbstimmungen der Lichter (Frontend: scene/technik.js STIMMUNGEN); die letzte ist „Eigene“
const EIGEN_VORGABE = ["#ff3f9e", "#19d3c5"]; // die zwei Farben der Stimmung „Eigene“, bis der DJ sie wählt
const FARBWERT = /^#[0-9a-f]{6}$/;
const STROBO_STUFEN = 4; // 0 aus, 1 langsam, 2 mittel, 3 schnell (im Takt; im Frontend höchstens 5 Blitze je Sekunde)
const TITEL_MAX = 80;
// Lied-Verlauf (Runde 85, Nutzer 4.12.2026: „Was lief gerade?“): so viele gestartete Lieder merkt sich der Saal. Das
// Tablet holt sie nur auf Anfrage (pk:verlauf) — im Pult-Stand, der bei jeder Aktion an alle geht, stehen sie nicht.
const VERLAUF_MAX = 20;
const SPUL_MAX = 12 * 3600;
// DJ-Schlange (seit 26.11.2026): Wer auflegen will, während schon jemand am Pult steht, stellt sich an. Nach
// DJ_LIEDER Liedern ist der Nächste dran — aber nur, wenn jemand wartet; sonst legt der DJ einfach weiter auf.
// Wer wartet, kann bis zu DJ_LIEDER Lieder vormerken (p.vor): Sie werden bei der Übergabe seine Playlist, und das
// erste läuft ohne Pause an.
const DJ_LIEDER = 5;
const SCHLANGE_MAX = 16;
// Gesperrte Lieder (seit 26.11.2026): Altersbeschränkte Videos (ab 18) spielt YouTube in keinem eingebetteten Player
// ab, auch nicht nach Anmeldung — der Player meldet Fehler 150 und zeigt „nur auf YouTube verfügbar“ (gemessen). Dasselbe
// gilt, wenn der Kanal das Einbetten verbietet (101/150) oder das Video weg ist (100). Das trifft jeden im Saal gleich,
// deshalb darf jeder Browser es melden (Aktion „gesperrt“); der Server merkt sich die Lieder für den Abend.
const SPERR_FEHLER = [100, 101, 150];
const GESPERRT_MAX = 300;

// Zahlen-Regler mit ihren Grenzen; Schalter (an/aus) stehen in SCHALTER
// bass: wie wuchtig man den Schlag SIEHT (Bildwackeln, Boxen, zitternde Gläser) — den Ton von YouTube ändert nichts
// wunschJe: so viele offene Wünsche darf ein Gast gleichzeitig in der Liste haben (0 = unbegrenzt)
const WUNSCH_JE_MAX = 10;
const REGLER = { laut: [0, 100], rauch: [0, 100], strobo: [0, STROBO_STUFEN - 1], tempo: [60, 220], farbe: [0, FARBEN - 1], blende: [0, BLENDE_MAX], bass: [0, 100], wunschJe: [0, WUNSCH_JE_MAX] };
// taktFest: das Tempo wurde im Takt mitgetippt und gilt so für alle Lieder (das Pult zeigt den Knopf dann angemalt);
// beben: das Bild wackelt im Bass; pyro: Flammen schießen von selbst zum Anfang jeder Phrase
// uv: Schwarzlicht — der Saal wird dunkel, nur was selbst leuchtet, ist zu sehen
// wunschAn: Gäste dürfen sich Lieder wünschen (aus: die Wunschliste ist gesperrt)
// wunschAuto (seit 26.11.2026): Wünsche laufen von selbst, wenn sie in der Playlist dran sind (an, wie bisher) — oder
//   sie warten, bis der DJ sie annimmt (aus): Ein wartender Wunsch (w.wartet) wird beim Weiterschalten übersprungen.
const SCHALTER = ["laser", "kugel", "kegel", "boden", "taktFest", "beben", "pyro", "uv", "wunschAn", "wunschAuto"];

// Lichtshow je Lied (seit Runde 48, 28.11.2026 — Nutzer: „Lichtshow meinte ich eigentlich für den DJ speichern pro
// Lied“): Der DJ nimmt im Tablet auf, was er während eines Lieds an Licht und Effekten macht — mit der Stelle im Lied;
// sein Browser merkt es sich je Lied. Legt er das Lied wieder auf, schickt der Browser die Schritte her (Aktion „show“),
// und der Server spielt sie zur rechten Stelle für alle ab (showFaellig, keller.js showPlanen) — auch wenn der DJ
// gerade tanzt oder sein Tab im Hintergrund liegt.
// Ein Schritt: { t: Stelle im Lied (s), e: Effekt } oder { t, r: { farbe, strobo, rauch, eigen, laser, kugel, … } }.
const SHOW_MAX = 400;
const SHOW_REGLER = ["farbe", "strobo", "rauch"];
const SHOW_SCHALTER = ["laser", "kugel", "kegel", "boden", "uv", "pyro"];
const SHOW_VERPASST_S = 1.5; // Effekte, die so lange vorbei sind (Show mitten im Lied gesetzt, vorgespult), entfallen

// Abstimmen über den DJ (seit Runde 47, 28.11.2026 — Nutzer: „Voteskippen oder Votekicken bei DJs“): Gäste im Saal
// (nicht der DJ) stimmen, das laufende Lied zu überspringen (ab der Hälfte) oder den DJ abzuwählen (ab 60 %) — je
// mindestens STIMMEN_MIN Stimmen. Wer abgewählt wurde, legt ABGEWAEHLT_MS lang nicht auf; den Betreiber wählt man nicht ab.
const STIMMEN_ANTEIL = { skip: 0.5, kick: 0.6 };
// Reißt die Verbindung des DJs ab (Tab im Hintergrund, WLAN), bleibt ihm das Pult so lange (seit Runde 48, 28.11.2026 —
// Nutzer: „manchmal wechselt der DJ mitten im Lied“: Bis dahin galt das Pult beim kleinsten Abriss als frei, und wer am
// Pult das Tablet öffnete, wurde sofort DJ). keller.js setzt person.wegSeit.
const DJ_WEG_MS = 60_000;
/** Steht x (noch) am Pult? Verbunden — oder erst so kurz weg, dass das Pult auf ihn wartet. */
const amPult = (x, jetzt) => x.connected || (Number.isFinite(x.wegSeit) && jetzt - x.wegSeit < DJ_WEG_MS);
const STIMMEN_MIN = 2;
const ABGEWAEHLT_MS = 5 * 60_000;
const STIMM_MS = 800; // nicht im Dauerfeuer umschalten
// wunschOrt (seit 26.11.2026, Wunsch des Nutzers): wohin ein neuer Wunsch in die Playlist kommt —
//   "ende": hinten an (Vorgabe, wie bisher) · "naechstes": vor die Lieder des DJs, hinter Wünsche, die dort schon
//   warten (zwei schnelle Wünsche behalten ihre Reihenfolge) · "zufall": an eine zufällige Stelle der Playlist
const WUNSCH_ORTE = ["ende", "naechstes", "zufall"];
// kamera (seit 27.11.2026, Wunsch des Nutzers): was die Kamera-Leinwand neben dem Musikvideo zeigt — "auto": im Saal
//   abwechselnd DJ und Publikum, beim Fliegen die Drohne · "dj" · "menge" (Blick von der Bühne aufs Publikum) ·
//   "drohne" (kreist über der Tanzfläche). Die Browser rechnen das Bild selbst (Frontend scene/kamera.js).
const KAMERAS = ["auto", "dj", "menge", "drohne"];
// pultLook (seit 3.12.2026, Nutzer wählte aus der Ideenliste „Pult-Looks in Gold, Holz oder Neon · VIP“): wie das Pult
//   aussieht, solange dieser DJ auflegt. Nur mit VIP-Pass (der Betreiber auch); ein neuer DJ beginnt wieder bei
//   "standard" — sein Browser schickt die eigene, gemerkte Wahl von selbst (Frontend prefs.js). Frontend: technik.js.
const PULT_LOOKS = ["standard", "gold", "holz", "neon"];

/** Stelle für einen neuen Wunsch in der Playlist (0 = als Nächstes). zufall: Zahl in [0, 1). */
function wunschStelle(p, zufall) {
  const n = p.wuensche.length;
  if (p.wunschOrt === "naechstes") {
    const i = p.wuensche.findIndex((w) => !w.wunsch);
    return i < 0 ? n : i;
  }
  if (p.wunschOrt === "zufall") return Math.min(n, Math.floor(zufall() * (n + 1)));
  return n;
}

/** YouTube-Adresse oder nackte Video-ID → ID (11 Zeichen) oder null. Fremde Seiten werden nicht angenommen. */
function videoId(text) {
  const s = String(text || "").trim().slice(0, 300);
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
  let id = null;
  if (host === "youtu.be") id = u.pathname.split("/")[1];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else {
      const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?#]+)/);
      id = m ? m[1] : null;
    }
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

function neueParty() {
  return {
    dj: null, // ID der Person am Pult
    djLieder: 0, // so viele Lieder hat der DJ am Pult schon gestartet (ab DJ_LIEDER ist der Nächste aus der Schlange dran)
    schlange: [], // IDs der Leute, die als Nächste auflegen wollen (der Reihe nach)
    vor: {}, // vorgemerkte Lieder der Wartenden: { [Personen-ID]: [{ id, titel }] }
    video: null, // { id, nr, von, titel, startAt, pauseBei }
    wuensche: [], // [{ id, von, titel }]
    laut: 60, rauch: 45, strobo: 0, tempo: 150, farbe: 0,
    eigen: [...EIGEN_VORGABE], // zwei Farben der Stimmung „Eigene“ (farbe === FARBEN - 1)
    laser: true, kugel: true, kegel: true, boden: true, taktFest: false, beben: true, pyro: true, uv: false,
    bass: 60,
    // Musikwünsche: an/aus und wie viele offene Wünsche je Gast (0 = unbegrenzt). Bleibt beim Wechsel des DJs stehen.
    wunschAn: true,
    wunschAuto: true,
    wunschJe: 0,
    wunschOrt: "ende",
    kamera: "auto", // Kamera-Leinwand (KAMERAS) — bleibt beim Wechsel des DJs stehen
    pultLook: "standard", // Aussehen des Pults (PULT_LOOKS) — gilt nur für den DJ, der es gewählt hat
    lichtshow: null, // { nr, schritte, i, bei }: Lichtshow des DJs für das laufende Lied (Aktion „show“)
    // Abstimmungen: skip gilt für ein Lied (nr), kick für einen DJ; ids = wer dafür ist. abgewaehlt: { [ID]: bis }
    stimmen: { skip: { nr: null, ids: [] }, kick: { dj: null, ids: [] } },
    abgewaehlt: {},
    sterne: {}, // Wertung für den DJ, der gerade auflegt: { [Personen-ID]: 1…5 } — beginnt bei jedem DJ neu
    fertig: [], // abgeschlossene Wertungen, die keller.js noch am Konto merken muss: [{ dj, summe, stimmen }]
    drop: null, // { um }: laufender Drop (Serverzeit des Sprungs)
    dropAb: 0,
    flug: null, // { ab, runter }: „Dach auf“ läuft seit `ab`; runter = wann der DJ gelandet hat (null: noch oben)
    flugNr: 0, // Nummer des Lieds, bei dem das Dach zuletzt aufging (einmal je Lied)
    wuerfel: null, // Illusionswürfel (Runde 61, keller.js Event „wuerfel“): { ab, bis, welt, weltAb, vor, start }
    // Takt-Anker: Serverzeit eines Schlags (vom DJ mitgetippt). null = die Lichter zählen ab Liedanfang.
    taktAb: null,
    blende: 8, // Übergang in Sekunden (0 = harter Wechsel; das Tablet bietet 0, 4, 8, 12)
    // Übergang { ab, um, ziel }: seit `ab` blendet das laufende Lied aus; das Ziel ({ id, von, titel, nr, startAt },
    // null = Stille) läuft ab ziel.startAt leise mit und ist um `um` allein zu hören
    wechsel: null,
    nr: 0, // zählt gestartete Videos (Meldungen „Titel“ und „Ende“ gelten nur für das laufende)
    verlauf: [], // gestartete Lieder, das neueste hinten: [{ id, nr, titel, von, um }] (höchstens VERLAUF_MAX)
    gesperrt: {}, // Lieder, die YouTube nicht eingebettet abspielt: { [Video-ID]: Fehler des Players } (höchstens GESPERRT_MAX)
    rev: 0, // zählt jede Änderung: der Browser nimmt immer den Stand mit der höheren Zahl
    effektAb: 0,
  };
}

/** Stelle im laufenden Video in Sekunden. */
function stelle(video, jetzt) {
  if (!video) return 0;
  return video.pauseBei !== null ? video.pauseBei : Math.max(0, (jetzt - video.startAt) / 1000);
}

/** Ein gestartetes Lied in den Verlauf (Säle von vor Runde 85 haben noch keinen). */
function merkeLied(p, lied, jetzt) {
  if (!Array.isArray(p.verlauf)) p.verlauf = [];
  p.verlauf.push({ id: lied.id, nr: lied.nr, titel: lied.titel || "", von: typeof lied.von === "string" ? lied.von : "", um: jetzt });
  if (p.verlauf.length > VERLAUF_MAX) p.verlauf.splice(0, p.verlauf.length - VERLAUF_MAX);
}
/** Der Verlauf für das Tablet: das neueste zuerst. */
const verlaufFuer = (p) => (Array.isArray(p.verlauf) ? p.verlauf.slice().reverse().map((l) => ({ ...l })) : []);

function starte(p, id, von, titel, jetzt) {
  p.nr += 1;
  if (p.dj !== null) p.djLieder += 1;
  p.video = { id, nr: p.nr, von, titel: titel || "", startAt: jetzt, pauseBei: null };
  merkeLied(p, p.video, jetzt);
  // der mitgetippte Schlag gehörte zum alten Lied; nur ein fest eingestellter Takt läuft weiter
  if (!p.taktFest) p.taktAb = null;
}

/** Anfang des laufenden Lieds verschieben (Spulen, Weiter nach Pause): der Takt-Anker wandert mit dem Lied mit. */
function setzeStart(p, startAt) {
  if (p.taktAb !== null) p.taktAb += startAt - p.video.startAt;
  p.video.startAt = startAt;
  p.video.dropWeg = false; // nach Spulen oder Pause kann die Dropzeit wieder drankommen
}

/**
 * Musik anhalten (für ein Ereignis wie die Razzia — keller.js): wie der Knopf „Pause“ des DJs. → die Nummer des
 * angehaltenen Lieds oder null (lief nichts oder war schon angehalten).
 */
function anhalten(p, jetzt) {
  if (p.wechsel) schliesseWechsel(p);
  if (!p.video || p.video.pauseBei !== null) return null;
  p.video.pauseBei = Math.round(stelle(p.video, jetzt) * 10) / 10;
  return p.video.nr;
}
/** Angehaltene Musik weiterlaufen lassen — nur dasselbe Lied (nr), und nur, wenn es noch angehalten ist. */
function fortsetzen(p, jetzt, nr) {
  if (!p.video || p.video.nr !== nr || p.video.pauseBei === null) return false;
  setzeStart(p, jetzt - p.video.pauseBei * 1000);
  p.video.pauseBei = null;
  return true;
}

/** Wann (Serverzeit) der eingestellte Drop des laufenden Lieds fällt — oder null (keiner, Pause, schon gewesen). */
function dropUm(p) {
  const v = p.video;
  if (!v || v.pauseBei !== null || typeof v.dropBei !== "number" || v.dropWeg) return null;
  return v.startAt + v.dropBei * 1000;
}

/**
 * Ist die Dropzeit des laufenden Lieds in DROP_VORLAUF_MS dran? Dann den Drop anzählen (true = der Stand hat sich
 * geändert). Ist die Stelle schon zu nah oder vorbei, verfällt sie für diesen Durchlauf.
 */
function dropFaellig(p, jetzt) {
  const um = dropUm(p);
  if (um === null || jetzt < um - DROP_VORLAUF_MS - 60) return false;
  p.video.dropWeg = true;
  if (jetzt > um - DROP_SPAET_MS) return false;
  p.drop = { um };
  p.dropAb = um - DROP_VORLAUF_MS + DROP_PAUSE_MS;
  p.rev += 1;
  return true;
}

/**
 * Zum nächsten Lied wechseln (ziel: { id, von, titel } oder null = Stille). Mit eingestelltem Übergang laufen beide
 * Lieder eine Weile übereinander: Das neue beginnt nach kurzem Vorlauf leise und wird lauter, das alte leiser (das
 * machen die Browser, jeder mit zwei Playern). Abgeschlossen wird der Wechsel von wechselFaellig.
 */
function wechsle(p, ziel, jetzt) {
  if (p.blende > 0 && p.video && p.video.pauseBei === null) {
    let neu = null;
    if (ziel) {
      p.nr += 1;
      if (p.dj !== null) p.djLieder += 1;
      neu = { id: ziel.id, von: ziel.von, titel: ziel.titel || "", nr: p.nr, startAt: jetzt + VORLAUF_MS };
      merkeLied(p, neu, jetzt + VORLAUF_MS);
    }
    p.wechsel = { ab: jetzt, um: jetzt + VORLAUF_MS + p.blende * 1000, ziel: neu };
    return;
  }
  p.wechsel = null;
  if (ziel) starte(p, ziel.id, ziel.von, ziel.titel, jetzt);
  else p.video = null;
}

/** Einen laufenden Übergang abschließen: Das Ziel ist jetzt das Lied (es läuft seit seinem Anfang im Übergang weiter). */
function schliesseWechsel(p) {
  const ziel = p.wechsel.ziel;
  p.wechsel = null;
  if (ziel) {
    p.video = { id: ziel.id, nr: ziel.nr, von: ziel.von, titel: ziel.titel, startAt: ziel.startAt, pauseBei: null };
    if (!p.taktFest) p.taktAb = null;
  } else p.video = null;
}

/** Ist ein angekündigter Wechsel dran? Dann ausführen (true = der Stand hat sich geändert). */
function wechselFaellig(p, jetzt) {
  if (!p.wechsel || jetzt < p.wechsel.um) return false;
  schliesseWechsel(p);
  p.rev += 1;
  return true;
}

const sauber = (t) => String(t || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, TITEL_MAX);

/** Warum ein Lied nicht läuft, als Satzende (code: Fehler des YouTube-Players). */
const sperrGrund = (code) => (code === 100 ? "gibt es bei YouTube nicht mehr" : "läuft nur direkt auf YouTube (ab 18 oder vom Kanal nicht freigegeben)");
const liedName = (titel) => (titel ? `„${titel}“` : "Ein Lied");
/** Ist das Lied heute schon als gesperrt gemeldet? (hasOwn: IDs wie „constructor“ sind elf Zeichen lang) */
const istGesperrt = (p, id) => Object.hasOwn(p.gesperrt, id);
/** Fehlertext für jemanden, der ein gesperrtes Lied hinzufügen will — oder null. */
const gesperrtFehler = (p, id) => (istGesperrt(p, id) ? `Dieses Lied ${sperrGrund(p.gesperrt[id])} — such dir ein anderes aus.` : null);
function merkeGesperrt(p, id, code) {
  if (!istGesperrt(p, id)) {
    const alle = Object.keys(p.gesperrt);
    if (alle.length >= GESPERRT_MAX) delete p.gesperrt[alle[0]];
  }
  p.gesperrt[id] = code;
}

/** Wer aus der Schlange als Nächstes dran ist: die erste Person, die noch im Saal und verbunden ist (oder null). */
function naechsterDj(p, leute) {
  for (const id of p.schlange) {
    const x = leute.find((q) => q.id === id && q.raum === PARTY && q.connected);
    if (x) return x;
  }
  return null;
}

/**
 * Das Pult geht an den Nächsten aus der Schlange (null: niemand wartet — dann ändert sich nichts). Die Playlist bleibt
 * ganz (Runde 76, Nutzer: „Beim Wechsel vom DJ die übrigen Lieder immer übernehmen“ — bis dahin gingen die Lieder, die
 * der alte DJ selbst eingereiht hatte, mit ihm). Die vorgemerkten Lieder des neuen DJs stehen danach vorn.
 */
function uebergib(p, leute) {
  const neu = naechsterDj(p, leute);
  if (!neu) return null;
  trittAn(p, neu);
  return neu;
}

/**
 * Der Auftritt des DJs endet: seine Wertung abschließen. Gab es Stimmen, kommt das Ergebnis in p.fertig
 * ({ dj, summe, stimmen }) — keller.js holt es dort ab und merkt es am Konto des DJs (wertungen.js). Danach ist die
 * Wertung leer für den Nächsten.
 */
function schliesseWertung(p) {
  const w = Object.values(p.sterne);
  if (p.dj !== null && w.length) p.fertig.push({ dj: p.dj, summe: w.reduce((a, b) => a + b, 0), stimmen: w.length });
  p.sterne = {};
}

/** Jemand steht jetzt am Pult: raus aus der Schlange, die Zählung beginnt neu, Vorgemerktes kommt vorn in die Playlist. */
function trittAn(p, neu) {
  schliesseWertung(p); // (bei einer Übergabe steht hier noch der alte DJ)
  p.schlange = p.schlange.filter((id) => id !== neu.id);
  p.dj = neu.id;
  p.djLieder = 0;
  p.pultLook = "standard"; // (der Look gehört dem DJ, der ihn gewählt hat)
  const da = new Set(p.wuensche.map((w) => w.id));
  if (p.video) da.add(p.video.id);
  const set = (p.vor[neu.id] || []).filter((l) => !da.has(l.id)).map((l) => ({ id: l.id, von: neu.name, titel: l.titel, wunsch: false }));
  delete p.vor[neu.id];
  p.wuensche.unshift(...set);
}

/** Neue Liste in zufälliger Reihenfolge (Fisher-Yates; zufall: Zahl in [0, 1) — Tests geben einen festen Würfel). */
function mische(liste, zufall = Math.random) {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(zufall() * (i + 1)));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Das nächste Lied aus der Playlist nehmen — Wünsche, die noch auf das Okay des DJs warten, bleiben stehen. → Lied oder undefined */
function nimm(p) {
  const i = p.wuensche.findIndex((w) => !w.wartet);
  return i < 0 ? undefined : p.wuensche.splice(i, 1)[0];
}
const hatNaechstes = (p) => p.wuensche.some((w) => !w.wartet);

/** Läuft nichts und steht etwas (Spielbares) in der Playlist, beginnt das erste Lied. */
function spieleAn(p, jetzt) {
  if (p.video || p.wechsel || !hatNaechstes(p)) return;
  const erstes = nimm(p);
  starte(p, erstes.id, erstes.von, erstes.titel, jetzt);
}

const uebergabeText = (neu) => `${DJ_LIEDER} Lieder gespielt — jetzt legt ${neu.name} auf.`;

/** Hat der DJ seine Lieder gespielt und wartet jemand? Dann wechselt das Pult vor dem nächsten Lied. → neuer DJ oder null */
function wechsleDj(p, leute) {
  return p.dj !== null && p.djLieder >= DJ_LIEDER ? uebergib(p, leute) : null;
}

/**
 * Eine Aktion im Partykeller. person: { id, name, raum, wunschAb }, leute: alle im Haus.
 * zufall: Würfel für die zufällige Stelle eines Wunsches (Tests geben einen festen).
 * → { ok, error?, effekt? } — bei ok hat sich p geändert (rev zählt hoch), außer bei `still`.
 */
/** Wer über den DJ abstimmen darf: alle im Saal außer dem DJ. */
const waehler = (p, leute) => leute.filter((x) => x.raum === PARTY && x.connected && x.id !== p.dj);
/** So viele Stimmen braucht es bei n Wählern (mindestens STIMMEN_MIN). */
const stimmenNoetig = (was, n) => Math.max(STIMMEN_MIN, Math.ceil(n * STIMMEN_ANTEIL[was]));
/** Stimmen eines anderen Lieds oder DJs verfallen; abgelaufene Sperren fallen weg. */
function stimmenAufraeumen(p, jetzt = 0) {
  if (!p.stimmen) p.stimmen = { skip: { nr: null, ids: [] }, kick: { dj: null, ids: [] } };
  if (!p.abgewaehlt) p.abgewaehlt = {}; // (Räume von vor Runde 47)
  const nr = p.video ? p.video.nr : null;
  if (p.stimmen.skip.nr !== nr) p.stimmen.skip = { nr, ids: [] };
  if (p.stimmen.kick.dj !== p.dj) p.stimmen.kick = { dj: p.dj, ids: [] };
  if (jetzt) for (const [id, bis] of Object.entries(p.abgewaehlt || {})) if (bis <= jetzt) delete p.abgewaehlt[id];
}
/** Fehlertext, wenn person gerade nicht auflegen darf (abgewählt), sonst null. */
function abgewaehltFehler(p, person, jetzt) {
  const bis = (p.abgewaehlt || {})[person.id];
  if (!bis || bis <= jetzt) return null;
  const min = Math.max(1, Math.ceil((bis - jetzt) / 60_000));
  return `Du wurdest gerade abgewählt — in ${min === 1 ? "einer Minute" : `${min} Minuten`} kannst du wieder auflegen.`;
}

function aktion(p, person, leute, daten, jetzt, zufall = Math.random) {
  if (person.raum !== PARTY) return { ok: false, error: "Dafür musst du im Partykeller sein." };
  const art = daten.art;
  const djDa = leute.find((x) => x.id === p.dj && x.raum === PARTY && amPult(x, jetzt));
  const istDj = !!djDa && djDa.id === person.id;
  const nurDj = () => (istDj ? null : { ok: false, error: "Das macht der DJ — melde dich am Pult an." });
  const fertig = (mehr = {}) => {
    p.rev += 1;
    return { ok: true, ...mehr };
  };

  if (art === "dj") {
    if (daten.an === false) {
      if (p.dj !== person.id) return { ok: true, still: true };
      schliesseWertung(p);
      p.dj = null;
      p.djLieder = 0;
      // wartet jemand, rückt er gleich nach
      const neu = uebergib(p, leute);
      if (neu) spieleAn(p, jetzt);
      return fertig({ hinweis: neu ? `${person.name} gibt das Pult frei — jetzt legt ${neu.name} auf.` : `${person.name} gibt das Pult frei.` });
    }
    if (istDj) return { ok: true, still: true };
    if (djDa) return { ok: false, error: djDa.connected ? `${djDa.name} steht schon am Pult.` : `${djDa.name} ist kurz weg — das Pult wartet noch eine Minute.` };
    const sperre = abgewaehltFehler(p, person, jetzt);
    if (sperre) return { ok: false, error: sperre };
    trittAn(p, person);
    return fertig({ hinweis: `${person.name} ist jetzt DJ.` });
  }

  // DJ-Schlange: sich anstellen (an: false = wieder gehen). Nur solange jemand am Pult steht — sonst meldet man sich
  // einfach als DJ an.
  if (art === "schlange") {
    if (daten.an === false) {
      if (!p.schlange.includes(person.id)) return { ok: true, still: true };
      p.schlange = p.schlange.filter((id) => id !== person.id);
      delete p.vor[person.id];
      return fertig();
    }
    if (istDj) return { ok: false, error: "Du legst gerade auf." };
    if (!djDa) return { ok: false, error: "Das Pult ist frei — melde dich einfach als DJ an." };
    if (p.schlange.includes(person.id)) return { ok: true, still: true };
    const sperre = abgewaehltFehler(p, person, jetzt);
    if (sperre) return { ok: false, error: sperre };
    if (p.schlange.length >= SCHLANGE_MAX) return { ok: false, error: "Die DJ-Schlange ist voll." };
    // mit VIP-Pass stellt man sich vorn an: hinter die VIPs, die schon warten, vor alle anderen
    if (person.vip) {
      const vorn = p.schlange.findIndex((id) => !leute.find((q) => q.id === id)?.vip);
      p.schlange.splice(vorn < 0 ? p.schlange.length : vorn, 0, person.id);
    } else p.schlange.push(person.id);
    // der DJ hat seine Lieder schon gespielt und es läuft nichts mehr: dann geht das Pult sofort über
    if (p.djLieder >= DJ_LIEDER && !p.video && !p.wechsel) {
      const neu = uebergib(p, leute);
      if (neu) {
        spieleAn(p, jetzt);
        return fertig({ hinweis: uebergabeText(neu) });
      }
    }
    return fertig({ hinweis: `${person.name} will als Nächstes auflegen.` });
  }
  // Lieder für den eigenen Auftritt vormerken (nur wer in der Schlange steht; höchstens DJ_LIEDER)
  if (art === "vormerken") {
    if (!p.schlange.includes(person.id)) return { ok: false, error: "Stell dich erst in die DJ-Schlange." };
    const id = videoId(daten.url);
    if (!id) return { ok: false, error: "Das ist kein YouTube-Link." };
    const sperre = gesperrtFehler(p, id);
    if (sperre) return { ok: false, error: sperre };
    const liste = p.vor[person.id] || (p.vor[person.id] = []);
    if (liste.some((l) => l.id === id)) return { ok: false, error: "Das hast du schon vorgemerkt." };
    if (liste.length >= DJ_LIEDER) return { ok: false, error: `Mehr als ${DJ_LIEDER} Lieder merkst du nicht vor.` };
    liste.push({ id, titel: sauber(daten.titel) });
    return fertig();
  }
  if (art === "vorWeg") {
    const liste = p.vor[person.id];
    const i = Number(daten.i);
    if (!liste || !Number.isInteger(i) || !liste[i]) return { ok: false, error: "Dieses Lied ist nicht vorgemerkt." };
    liste.splice(i, 1);
    return fertig();
  }

  if (art === "wunsch") {
    const id = videoId(daten.url);
    if (!id) return { ok: false, error: "Das ist kein YouTube-Link." };
    const sperre = gesperrtFehler(p, id);
    if (sperre) return { ok: false, error: sperre };
    // der DJ kann Wünsche sperren oder je Gast begrenzen (gezählt wird, was von einem noch in der Liste steht)
    if (!p.wunschAn) return { ok: false, error: "Der DJ nimmt gerade keine Musikwünsche an." };
    if (p.wunschJe > 0 && p.wuensche.filter((w) => w.wunsch && w.vonId === person.id).length >= p.wunschJe) {
      return { ok: false, error: p.wunschJe === 1 ? "Du hast schon einen Wunsch in der Liste — warte, bis er gespielt ist." : `Du hast schon ${p.wunschJe} Wünsche in der Liste — warte, bis einer gespielt ist.` };
    }
    if (jetzt < (person.wunschAb || 0)) return { ok: false, error: "Einen Moment — ein Wunsch nach dem anderen." };
    if (p.video?.id === id || p.wuensche.some((w) => w.id === id)) return { ok: false, error: "Das steht schon auf der Liste." };
    if (p.wuensche.filter((w) => w.wunsch).length >= WUNSCH_MAX || p.wuensche.length >= LISTE_MAX) return { ok: false, error: "Die Wunschliste ist voll." };
    person.wunschAb = jetzt + WUNSCH_MS;
    const stelle = wunschStelle(p, zufall);
    p.wuensche.splice(stelle, 0, { id, von: person.name, vonId: person.id, titel: sauber(daten.titel), wunsch: true, ...(p.wunschAuto ? {} : { wartet: true }) });
    // platz: wo der Wunsch gelandet ist (1 = als Nächstes) — bekommt nur, wer ihn abgegeben hat
    return fertig({ hinweis: `${person.name} wünscht sich ein Lied.`, platz: stelle + 1 });
  }

  // Den DJ bewerten (1–5 Sterne, 0 nimmt die Wertung zurück): jeder Gast eine Stimme, änderbar; nicht der DJ selbst
  if (art === "sterne") {
    if (!djDa) return { ok: false, error: "Gerade legt niemand auf." };
    if (istDj) return { ok: false, error: "Dich selbst bewertest du nicht." };
    const wert = Number(daten.wert);
    if (!Number.isInteger(wert) || wert < 0 || wert > 5) return { ok: false, error: "Ein bis fünf Sterne." };
    if ((p.sterne[person.id] || 0) === wert) return { ok: true, still: true, meine: wert };
    if (jetzt < (person.sterneAb || 0)) return { ok: false, error: "Einen Moment." };
    person.sterneAb = jetzt + STERNE_MS;
    if (wert) p.sterne[person.id] = wert;
    else delete p.sterne[person.id];
    // sterneFx: alle sehen kurz Sterne über dem DJ aufsteigen (ohne dass jemand erfährt, von wem)
    return fertig({ meine: wert, ...(wert ? { sterneFx: wert } : {}) });
  }

  // Abstimmen (Runde 47): was = "skip" (dieses Lied überspringen) | "kick" (den DJ abwählen); an = dafür / zurücknehmen
  if (art === "abstimmen") {
    const was = daten.was;
    if (was !== "skip" && was !== "kick") return { ok: false, error: "Worüber?" };
    if (!djDa) return { ok: false, error: "Gerade legt niemand auf." };
    if (istDj) return { ok: false, error: "Über dich selbst stimmst du nicht ab." };
    if (was === "skip" && !p.video) return { ok: false, error: "Gerade läuft kein Lied." };
    if (was === "kick" && djDa.admin) return { ok: false, error: "Den Betreiber wählt man nicht ab." };
    stimmenAufraeumen(p, jetzt);
    const liste = p.stimmen[was].ids;
    const an = daten.an !== false;
    if (liste.includes(person.id) === an) return { ok: true, still: true, meine: an };
    if (jetzt < (person.stimmAb || 0)) return { ok: false, error: "Einen Moment." };
    person.stimmAb = jetzt + STIMM_MS;
    if (an) liste.push(person.id);
    else liste.splice(liste.indexOf(person.id), 1);
    const n = waehler(p, leute).length;
    const da = liste.filter((id) => waehler(p, leute).some((x) => x.id === id)).length;
    if (!an || da < stimmenNoetig(was, n)) return fertig({ meine: an });
    // genug Stimmen: ausführen
    if (was === "skip") {
      p.stimmen.skip = { nr: null, ids: [] };
      const neuerDj = wechsleDj(p, leute);
      wechsle(p, nimm(p) || null, jetzt);
      return fertig({ meine: false, hinweis: `Abgestimmt: Das Lied wird übersprungen.${neuerDj ? ` ${uebergabeText(neuerDj)}` : ""}` });
    }
    const name = djDa.name;
    p.abgewaehlt[djDa.id] = jetzt + ABGEWAEHLT_MS;
    verlaesst(p, djDa.id, leute);
    p.stimmen.kick = { dj: null, ids: [] };
    const neu = leute.find((x) => x.id === p.dj);
    if (neu) spieleAn(p, jetzt);
    return fertig({ meine: false, hinweis: `Abgestimmt: ${name} gibt das Pult ab.${neu ? ` Jetzt legt ${neu.name} auf.` : ""}` });
  }

  // Lichtshow für das laufende Lied (Runde 48): schritte (oder null = keine) — nur der DJ, nur für dieses Lied
  if (art === "show") {
    const nein = nurDj();
    if (nein) return nein;
    // (auch das Lied, das gerade im Übergang hereinkommt — seine Show beginnt mit seinem Anfang)
    const kommt = p.wechsel && p.wechsel.ziel;
    if (!(p.video && daten.nr === p.video.nr) && !(kommt && daten.nr === kommt.nr)) return { ok: false, error: "Das Lied läuft nicht mehr." };
    if (daten.schritte === null) {
      if (!p.lichtshow) return { ok: true, still: true };
      p.lichtshow = null;
      return fertig();
    }
    const schritte = sauberShow(daten.schritte);
    if (!schritte) return { ok: false, error: "Diese Lichtshow ist leer." };
    p.lichtshow = { nr: daten.nr, schritte, i: 0, bei: -1 };
    return fertig();
  }

  // Titel und Ende meldet der Browser, in dem das Video läuft (jeder im Raum darf; es gilt nur für das laufende Video)
  if (art === "titel") {
    const t = sauber(daten.titel);
    if (!t) return { ok: true, still: true };
    // (der Verlauf bekommt den Titel mit, sobald ihn ein Browser kennt)
    const imVerlauf = Array.isArray(p.verlauf) ? p.verlauf.find((l) => l.nr === daten.nr && !l.titel) : null;
    if (imVerlauf) imVerlauf.titel = t;
    if (p.video && daten.nr === p.video.nr && !p.video.titel) {
      p.video.titel = t;
      return fertig();
    }
    const kommt = p.wechsel && p.wechsel.ziel;
    if (kommt && daten.nr === kommt.nr && !kommt.titel) {
      kommt.titel = t;
      return fertig();
    }
    const w = p.wuensche.find((x) => x.id === daten.id && !x.titel);
    if (w) {
      w.titel = t;
      return fertig();
    }
    for (const liste of Object.values(p.vor)) {
      const l = liste.find((x) => x.id === daten.id && !x.titel);
      if (l) {
        l.titel = t;
        return fertig();
      }
    }
    return { ok: true, still: true };
  }
  if (art === "ende") {
    if (!p.video || daten.nr !== p.video.nr) return { ok: true, still: true };
    // erst gegen Ende glauben: ein Video läuft mindestens ein paar Sekunden
    if (stelle(p.video, jetzt) < 5) return { ok: true, still: true };
    // mitten im Übergang zu Ende: das nächste Lied läuft schon — es übernimmt sofort
    if (p.wechsel) {
      schliesseWechsel(p);
      return fertig();
    }
    // das Lied ist von selbst zu Ende: das nächste aus der Playlist beginnt sofort (ausblenden gibt es hier nichts mehr)
    // hat der DJ seine Lieder gespielt und wartet jemand, geht das Pult vorher über (seine vorgemerkten Lieder zuerst)
    const neuerDj = wechsleDj(p, leute);
    const naechstes = nimm(p);
    if (naechstes) starte(p, naechstes.id, naechstes.von, naechstes.titel, jetzt);
    else p.video = null;
    return fertig(neuerDj ? { hinweis: uebergabeText(neuerDj) } : {});
  }
  // „Das Lied ist gleich zu Ende“ (der Browser kennt die Länge): mit eingestelltem Übergang beginnt das nächste aus
  // der Playlist schon jetzt und die beiden laufen ineinander. Ohne Übergang oder ohne nächstes Lied passiert nichts.
  if (art === "ausklang") {
    if (!p.video || daten.nr !== p.video.nr || p.wechsel || p.blende <= 0 || p.video.pauseBei !== null) return { ok: true, still: true };
    if (stelle(p.video, jetzt) < AUSKLANG_AB_S) return { ok: true, still: true };
    // letztes Lied des DJs und jemand wartet: Der Nächste übernimmt schon jetzt, sein erstes Lied läuft im Übergang an
    const neuerDj = wechsleDj(p, leute);
    const mehr = neuerDj ? { hinweis: uebergabeText(neuerDj) } : {};
    if (!hatNaechstes(p)) return neuerDj ? fertig(mehr) : { ok: true, still: true };
    wechsle(p, nimm(p), jetzt);
    return fertig(mehr);
  }
  // Ein Lied, das YouTube nicht eingebettet abspielt (siehe SPERR_FEHLER): Der Browser meldet es, sobald sein Player es
  // merkt — beim Vorab-Prüfen der nächsten Lieder (ohne nr) oder beim Laden (nr des laufenden bzw. kommenden Lieds).
  // Läuft es gerade, kommt sofort das nächste; kommt es im Übergang, blendet das laufende stattdessen ins übernächste
  // über; steht es in der Playlist, fliegt es heraus. Ein übersprungenes Lied zählt nicht zu den Liedern des DJs.
  if (art === "gesperrt") {
    const id = videoId(daten.id);
    const code = Number(daten.code);
    if (!id || !SPERR_FEHLER.includes(code)) return { ok: false, error: "Ungültige Meldung." };
    merkeGesperrt(p, id, code);
    const passt = (v) => v && v.id === id && (daten.nr === undefined || daten.nr === v.nr);
    const zurueck = () => {
      if (p.dj !== null && p.djLieder > 0) p.djLieder -= 1;
    };
    if (passt(p.video)) {
      const text = `${liedName(p.video.titel)} ${sperrGrund(code)} — übersprungen.`;
      // mitten im Übergang: das nächste Lied läuft schon — es übernimmt sofort
      if (p.wechsel) {
        schliesseWechsel(p);
        return fertig({ hinweis: text });
      }
      zurueck();
      const neuerDj = wechsleDj(p, leute);
      const naechstes = nimm(p);
      if (naechstes) starte(p, naechstes.id, naechstes.von, naechstes.titel, jetzt);
      else p.video = null;
      return fertig({ hinweis: neuerDj ? `${text} ${uebergabeText(neuerDj)}` : text });
    }
    const ziel = p.wechsel && p.wechsel.ziel;
    if (passt(ziel)) {
      zurueck();
      const naechstes = nimm(p);
      if (naechstes) wechsle(p, naechstes, jetzt);
      else p.wechsel = null; // nichts mehr da: das laufende Lied spielt zu Ende
      return fertig({ hinweis: `${liedName(ziel.titel)} ${sperrGrund(code)} — übersprungen.` });
    }
    const raus = p.wuensche.find((w) => w.id === id);
    if (raus) p.wuensche = p.wuensche.filter((w) => w.id !== id);
    let vorgemerkt = false;
    for (const liste of Object.values(p.vor)) {
      const i = liste.findIndex((l) => l.id === id);
      if (i >= 0) {
        liste.splice(i, 1);
        vorgemerkt = true;
      }
    }
    if (raus) return fertig({ hinweis: `${liedName(raus.titel)} ${sperrGrund(code)} — aus der Playlist genommen.` });
    return vorgemerkt ? fertig() : { ok: true, still: true };
  }

  const nein = nurDj();
  if (nein) return nein;

  // Pult-Look: nur der DJ selbst, Gold/Holz/Neon nur mit VIP-Pass (der Betreiber auch); zurück auf „standard“ darf jeder DJ
  if (art === "pultlook") {
    if (!PULT_LOOKS.includes(daten.look)) return { ok: false, error: "Ungültiger Wert." };
    if (daten.look !== "standard" && !person.vip && !person.admin) return { ok: false, error: "Pult-Looks gibt es mit dem VIP-Pass." };
    if (daten.look === p.pultLook) return { ok: true, still: true };
    p.pultLook = daten.look;
    return fertig();
  }

  // Fünf Lieder gespielt und jemand wartet: Ein weiteres startet der DJ nicht mehr. Läuft noch eins, bleibt es dabei
  // (mit „Weiter“ übergibt er sofort); läuft nichts mehr, geht das Pult jetzt über.
  const startet = art === "video" || art === "wunschSpielen" || ((art === "liste" || art === "listeViele") && !p.video && !p.wechsel);
  if (startet && p.djLieder >= DJ_LIEDER) {
    const wartet = naechsterDj(p, leute);
    if (wartet && (p.video || p.wechsel)) return { ok: false, error: `Deine ${DJ_LIEDER} Lieder sind gespielt — danach ist ${wartet.name} dran. Mit „Weiter“ übergibst du sofort.` };
    if (wartet) {
      const neu = uebergib(p, leute);
      spieleAn(p, jetzt);
      return fertig({ hinweis: uebergabeText(neu) });
    }
  }

  if (art === "video") {
    const id = videoId(daten.url);
    if (!id) return { ok: false, error: "Das ist kein YouTube-Link." };
    const sperre = gesperrtFehler(p, id);
    if (sperre) return { ok: false, error: sperre };
    wechsle(p, { id, von: person.name, titel: sauber(daten.titel) }, jetzt);
    p.wuensche = p.wuensche.filter((w) => w.id !== id);
    return fertig();
  }
  // Playlist: der DJ hängt Lieder an (ohne Wartezeit, auch mit Titel aus seinen Favoriten)
  if (art === "liste") {
    const id = videoId(daten.url);
    if (!id) return { ok: false, error: "Das ist kein YouTube-Link." };
    const sperre = gesperrtFehler(p, id);
    if (sperre) return { ok: false, error: sperre };
    if (p.wuensche.some((w) => w.id === id)) return { ok: false, error: "Das steht schon in der Playlist." };
    if (p.wuensche.length >= LISTE_MAX) return { ok: false, error: "Die Playlist ist voll." };
    p.wuensche.push({ id, von: person.name, titel: sauber(daten.titel), wunsch: false });
    // läuft gerade nichts, beginnt die Playlist gleich
    if (!p.video && !p.wechsel) {
      const erstes = nimm(p);
      starte(p, erstes.id, erstes.von, erstes.titel, jetzt);
    }
    return fertig();
  }
  // Viele Lieder auf einmal (eine eingefügte YouTube-Playlist, ein Ordner aus den Favoriten): Was schon in der Playlist
  // steht oder nicht mehr hineinpasst, bleibt weg — der Hinweis sagt, wie viele dazugekommen sind.
  // zufall: true (seit 30.11.2026, Nutzer: „eine Playlist random abspielen können oder einen Ordner“) — die Lieder kommen
  // in zufälliger Reihenfolge hinein. Gemischt wird vor dem Abschneiden: Passt nicht alles hinein, ist es eine zufällige
  // Auswahl, nicht immer der Anfang.
  if (art === "listeViele") {
    const gemischt = daten.zufall === true;
    const alle = Array.isArray(daten.lieder) ? daten.lieder.slice(0, VIELE_MAX) : [];
    const roh = gemischt ? mische(alle, zufall) : alle;
    const da = new Set(p.wuensche.map((w) => w.id));
    let neu = 0;
    let gesperrt = 0; // heute schon als gesperrt gemeldete Lieder bleiben weg
    let doppelt = 0; // stand schon in der Playlist (oder zweimal in der Liste)
    let uebrig = 0; // hätte gepasst, aber die Playlist war voll
    for (const l of roh) {
      const id = videoId(l && l.id);
      if (!id) continue;
      if (da.has(id)) {
        doppelt += 1;
        continue;
      }
      da.add(id);
      if (istGesperrt(p, id)) {
        gesperrt += 1;
        continue;
      }
      if (p.wuensche.length >= LISTE_MAX) {
        uebrig += 1;
        continue;
      }
      p.wuensche.push({ id, von: person.name, titel: sauber(l.titel), wunsch: false });
      neu += 1;
    }
    // viele: die Zahlen für das Tablet des DJs (Rückmeldung eines Gastes 2.12.2026: „nimmt er manchmal Playlisten nicht,
    // weil die zu groß sind?“ — eine lange Liste füllte die Playlist, die nächste wurde mit einem Satz abgelehnt, der
    // nach 3,6 s wieder weg war). Jede Antwort sagt jetzt, wie viele von wie vielen hineinkamen und warum der Rest nicht.
    const viele = { neu, von: roh.length, doppelt, gesperrt, uebrig, max: LISTE_MAX };
    if (!neu) return { ok: false, viele, error: roh.length ? (uebrig ? `Die Playlist ist voll (${LISTE_MAX} Lieder) — nimm erst Lieder heraus oder warte, bis welche gelaufen sind.` : gesperrt ? "Diese Lieder stehen schon in der Playlist oder laufen nur direkt auf YouTube." : "Das steht alles schon in der Playlist.") : "Darin war kein Lied." };
    if (!p.video && !p.wechsel) {
      const erstes = nimm(p);
      starte(p, erstes.id, erstes.von, erstes.titel, jetzt);
    }
    const ohne = gesperrt ? `, ${gesperrt} ${gesperrt === 1 ? "lief" : "liefen"} nur direkt auf YouTube` : "";
    const menge = uebrig ? `${neu} von ${neu + uebrig} Liedern` : `${neu} ${neu === 1 ? "Lied" : "Lieder"}`;
    return fertig({ viele, hinweis: `${person.name} legt ${menge}${gemischt && neu > 1 ? " in zufälliger Reihenfolge" : ""} in die Playlist${uebrig ? ` (jetzt voll, mehr als ${LISTE_MAX} passen nicht hinein)` : ""}${ohne}.` });
  }
  // Playlist mischen (seit 30.11.2026, wie oben): Die Lieder des DJs tauschen ihre Plätze; Wünsche der Gäste bleiben,
  // wo sie stehen — wohin ein Wunsch kommt, hat der DJ eingestellt und dem Gast gesagt (wunschOrt).
  // Playlist leeren (Runde 76, Nutzer: „als aktiver DJ die komplette Queue leeren können“): alles, auch Wünsche der
  // Gäste und die, die noch auf das Okay warten. Was gerade läuft (oder überblendet wird), spielt zu Ende.
  if (art === "leeren") {
    const n = p.wuensche.length;
    if (!n) return { ok: true, still: true };
    p.wuensche = [];
    return fertig({ hinweis: `${person.name} leert die Playlist (${n === 1 ? "ein Lied" : `${n} Lieder`}).` });
  }
  if (art === "mischen") {
    const plaetze = [];
    p.wuensche.forEach((w, i) => {
      if (!w.wunsch) plaetze.push(i);
    });
    if (plaetze.length < 2) return { ok: false, error: "Zum Mischen braucht es mindestens zwei eigene Lieder in der Playlist." };
    const neu = mische(plaetze.map((i) => p.wuensche[i]), zufall);
    plaetze.forEach((i, k) => {
      p.wuensche[i] = neu[k];
    });
    return fertig({ hinweis: `${person.name} mischt die Playlist.` });
  }
  if (art === "pause") {
    if (!p.video) return { ok: false, error: "Es läuft gerade nichts." };
    // Pause mitten im Übergang: der Wechsel ist damit vollzogen, angehalten wird das neue Lied
    if (p.wechsel) schliesseWechsel(p);
    if (!p.video) return fertig();
    if (p.video.pauseBei === null) p.video.pauseBei = Math.round(stelle(p.video, jetzt) * 10) / 10;
    else {
      setzeStart(p, jetzt - p.video.pauseBei * 1000);
      p.video.pauseBei = null;
    }
    return fertig();
  }
  if (art === "spulen") {
    if (!p.video) return { ok: false, error: "Es läuft gerade nichts." };
    const sek = Number(daten.sek);
    if (!Number.isFinite(sek)) return { ok: false, error: "Ungültige Stelle." };
    const s = Math.max(0, Math.min(SPUL_MAX, sek));
    if (p.video.pauseBei === null) setzeStart(p, jetzt - s * 1000);
    else p.video.pauseBei = s;
    return fertig();
  }
  if (art === "stopp") {
    if (!p.video && !p.wechsel) return { ok: true, still: true };
    p.video = null;
    p.wechsel = null;
    return fertig();
  }
  if (art === "weiter") {
    // nächstes Lied der Playlist (oder Stille, wenn sie leer ist) — mit Übergang, wenn einer eingestellt ist
    const neuerDj = wechsleDj(p, leute);
    wechsle(p, nimm(p) || null, jetzt);
    return fertig(neuerDj ? { hinweis: uebergabeText(neuerDj) } : {});
  }
  if (art === "wunschSpielen" || art === "wunschWeg" || art === "wunschVor") {
    const i = Number(daten.i);
    if (!Number.isInteger(i) || !p.wuensche[i]) return { ok: false, error: "Dieses Lied steht nicht mehr in der Playlist." };
    const [w] = p.wuensche.splice(i, 1);
    delete w.wartet; // spielen oder nach vorn holen heißt auch: angenommen
    if (art === "wunschSpielen") wechsle(p, w, jetzt);
    else if (art === "wunschVor") p.wuensche.unshift(w); // als Nächstes
    return fertig();
  }
  // einen wartenden Wunsch annehmen: Er bleibt an seiner Stelle und läuft, wenn er dran ist
  if (art === "wunschOk") {
    const w = p.wuensche[Number(daten.i)];
    if (!w) return { ok: false, error: "Dieses Lied steht nicht mehr in der Playlist." };
    if (!w.wartet) return { ok: true, still: true };
    delete w.wartet;
    spieleAn(p, jetzt);
    return fertig();
  }
  if (art === "wunschNach") {
    // ein Lied an eine beliebige Stelle der Playlist schieben. Gesucht wird nach der Kennung, nicht nach dem Platz:
    // Während man zieht, kann sich die Liste ändern (ein Lied beginnt, ein Wunsch kommt dazu).
    const von = p.wuensche.findIndex((w) => w.id === daten.id);
    const nach = Number(daten.nach);
    if (von < 0) return { ok: false, error: "Dieses Lied steht nicht mehr in der Playlist." };
    if (!Number.isInteger(nach)) return { ok: false, error: "Wohin?" };
    const [w] = p.wuensche.splice(von, 1);
    p.wuensche.splice(Math.max(0, Math.min(p.wuensche.length, nach)), 0, w);
    return fertig();
  }
  if (art === "regler") {
    let geaendert = false;
    for (const [name, [min, max]] of Object.entries(REGLER)) {
      if (daten[name] === undefined) continue;
      const v = Number(daten[name]);
      if (!Number.isFinite(v)) return { ok: false, error: "Ungültiger Wert." };
      const neu = Math.round(Math.max(min, Math.min(max, v)));
      if (neu !== p[name]) {
        p[name] = neu;
        geaendert = true;
      }
    }
    for (const name of SCHALTER) {
      if (typeof daten[name] !== "boolean" || daten[name] === p[name]) continue;
      p[name] = daten[name];
      geaendert = true;
      // wieder „von selbst“: was noch wartete, gilt damit als angenommen
      if (name === "wunschAuto" && p.wunschAuto) {
        for (const w of p.wuensche) delete w.wartet;
        spieleAn(p, jetzt);
      }
    }
    // wohin neue Wünsche kommen (ändert nichts an dem, was schon in der Playlist steht)
    if (daten.wunschOrt !== undefined) {
      if (!WUNSCH_ORTE.includes(daten.wunschOrt)) return { ok: false, error: "Ungültiger Wert." };
      if (daten.wunschOrt !== p.wunschOrt) {
        p.wunschOrt = daten.wunschOrt;
        geaendert = true;
      }
    }
    // was die Kamera-Leinwand zeigt
    if (daten.kamera !== undefined) {
      if (!KAMERAS.includes(daten.kamera)) return { ok: false, error: "Ungültiger Wert." };
      if (daten.kamera !== p.kamera) {
        p.kamera = daten.kamera;
        geaendert = true;
      }
    }
    // die zwei Farben der Stimmung „Eigene“
    if (daten.eigen !== undefined) {
      const e = Array.isArray(daten.eigen) ? daten.eigen.map((f) => String(f).toLowerCase()) : [];
      if (e.length !== 2 || !e.every((f) => FARBWERT.test(f))) return { ok: false, error: "Ungültige Farbe." };
      if (e[0] !== p.eigen[0] || e[1] !== p.eigen[1]) {
        p.eigen = e;
        geaendert = true;
      }
    }
    // Takt-Anker: Serverzeit eines Schlags (null = wieder ab Liedanfang zählen). Nur in der Nähe von jetzt sinnvoll.
    if (daten.taktAb !== undefined) {
      const ab = daten.taktAb === null ? null : Number(daten.taktAb);
      if (ab !== null && (!Number.isFinite(ab) || Math.abs(ab - jetzt) > SPUL_MAX * 1000)) return { ok: false, error: "Ungültiger Wert." };
      const neu = ab === null ? null : Math.round(ab);
      if (neu !== p.taktAb) {
        p.taktAb = neu;
        geaendert = true;
      }
    }
    return geaendert ? fertig() : { ok: true, still: true };
  }
  if (art === "drop") {
    if (!p.video || p.video.pauseBei !== null) return { ok: false, error: "Für den Drop muss Musik laufen." };
    if (jetzt < p.dropAb) return { ok: false, error: "Der nächste Drop braucht noch einen Moment." };
    p.dropAb = jetzt + DROP_PAUSE_MS;
    p.drop = { um: jetzt + DROP_VORLAUF_MS };
    return fertig({ hinweis: `${person.name} zählt den Drop an!` });
  }
  // Dropzeit des laufenden Lieds: sek = Stelle im Lied (null löscht sie). Gilt, bis das Lied wechselt; der Browser des
  // DJs merkt sie sich je Lied und stellt sie beim nächsten Mal von selbst wieder ein.
  if (art === "dropzeit") {
    if (!p.video) return { ok: false, error: "Es läuft gerade nichts." };
    if (daten.nr !== undefined && daten.nr !== p.video.nr) return { ok: true, still: true };
    if (daten.sek === null) {
      if (typeof p.video.dropBei !== "number") return { ok: true, still: true };
      p.video.dropBei = null;
      return fertig();
    }
    const sek = Number(daten.sek);
    if (!Number.isFinite(sek) || sek < DROP_VORLAUF_MS / 1000 || sek > SPUL_MAX) return { ok: false, error: "Die Dropzeit muss mindestens 4 Sekunden nach dem Anfang liegen." };
    const neu = Math.round(sek * 10) / 10;
    if (p.video.dropBei === neu) return { ok: true, still: true };
    p.video.dropBei = neu;
    p.video.dropWeg = false;
    return fertig();
  }
  // Dach auf: alles Weitere (Dach, Höhe der Fläche, Feuerwerk) rechnet jeder Browser aus der Zeit seit `ab`
  if (art === "flug") {
    if (!p.video || p.video.pauseBei !== null) return { ok: false, error: "Für „Dach auf“ muss Musik laufen." };
    if (flugLaeuft(p, jetzt)) return { ok: false, error: p.flug.bahn ? "Die Achterbahn ist gerade unterwegs." : p.flug.kipp ? "Die Tanzfläche kippt gerade." : "Das Dach ist schon offen." };
    if (p.wuerfel && jetzt < (p.wuerfel.bis ?? p.wuerfel.ab + WUERFEL_MAX_MS) + WUERFEL_AUF_MS) return { ok: false, error: "Erst wenn der Würfel wieder offen ist." };
    if (p.flugNr === p.video.nr) return { ok: false, error: "Das Dach geht nur einmal je Lied auf." };
    p.flugNr = p.video.nr;
    p.flug = { ab: jetzt, runter: null };
    return fertig({ hinweis: `${person.name} öffnet das Dach — alle auf die Tanzfläche!` });
  }
  // Landen: die Tanzfläche sinkt wieder (erst wenn sie oben angekommen ist; ohne Musik geht es auch)
  if (art === "landen") {
    if (flugLaeuft(p, jetzt) && p.flug.bahn) return { ok: false, error: "Die Achterbahn kommt von selbst zurück." };
    if (flugLaeuft(p, jetzt) && p.flug.kipp) return { ok: false, error: "Die Tanzfläche fährt von selbst wieder hinunter." };
    if (!flugLaeuft(p, jetzt) || p.flug.runter !== null || jetzt >= p.flug.ab + FLUG_MAX_MS) return { ok: false, error: "Die Tanzfläche ist nicht oben." };
    if (jetzt < p.flug.ab + FLUG_AUF_MS) return { ok: false, error: "Erst wenn die Tanzfläche oben ist." };
    p.flug.runter = jetzt;
    return fertig({ hinweis: `${person.name} landet die Tanzfläche.` });
  }
  if (art === "effekt") {
    if (!EFFEKTE.includes(daten.effekt)) return { ok: false, error: "Unbekannter Effekt." };
    if (jetzt < p.effektAb) return { ok: true, still: true };
    p.effektAb = jetzt + EFFEKT_MS;
    return { ok: true, still: true, effekt: daten.effekt };
  }
  return { ok: false, error: "Unbekannte Aktion." };
}

/** Jemand verlässt den Partykeller (anderer Raum, gegangen): war es der DJ, ist das Pult wieder frei. */
function verlaesst(p, personId, leute = []) {
  // wer geht, nimmt seine Wertung für den DJ mit — und seinen Platz in der Schlange samt vorgemerkten Liedern
  const hatte = personId in p.sterne || p.schlange.includes(personId) || personId in p.vor || (p.stimmen && (p.stimmen.skip.ids.includes(personId) || p.stimmen.kick.ids.includes(personId)));
  delete p.sterne[personId];
  if (p.stimmen) for (const was of ["skip", "kick"]) p.stimmen[was].ids = p.stimmen[was].ids.filter((id) => id !== personId);
  p.schlange = p.schlange.filter((id) => id !== personId);
  delete p.vor[personId];
  if (p.dj !== personId) {
    if (hatte) p.rev += 1;
    return hatte;
  }
  schliesseWertung(p);
  p.dj = null;
  p.djLieder = 0;
  // wartet jemand, rückt er nach (leute: alle im Saal)
  uebergib(p, leute.filter((x) => x.id !== personId));
  p.rev += 1;
  return true;
}

/** Schritte einer Lichtshow prüfen → nach der Stelle sortiert, nur Bekanntes; null, wenn nichts übrig bleibt. */
function sauberShow(schritte) {
  if (!Array.isArray(schritte)) return null;
  const aus = [];
  for (const s of schritte.slice(0, SHOW_MAX)) {
    const t = Math.round(Number(s?.t) * 10) / 10;
    if (!Number.isFinite(t) || t < 0 || t > 12 * 3600) continue;
    if (typeof s.e === "string") {
      if (EFFEKTE.includes(s.e)) aus.push({ t, e: s.e });
      continue;
    }
    if (!s.r || typeof s.r !== "object") continue;
    const r = {};
    for (const n of SHOW_REGLER) {
      const v = Number(s.r[n]);
      if (s.r[n] === undefined || s.r[n] === null || !Number.isFinite(v)) continue;
      const [min, max] = REGLER[n];
      r[n] = Math.round(Math.max(min, Math.min(max, v)));
    }
    for (const n of SHOW_SCHALTER) if (typeof s.r[n] === "boolean") r[n] = s.r[n];
    if (Array.isArray(s.r.eigen)) {
      const e = s.r.eigen.map((f) => String(f).toLowerCase());
      if (e.length === 2 && e.every((f) => FARBWERT.test(f))) r.eigen = e;
    }
    if (Object.keys(r).length) aus.push({ t, r });
  }
  aus.sort((a, b) => a.t - b.t);
  return aus.length ? aus : null;
}

/**
 * Lichtshow weiterspielen (keller.js ruft es zur Zeit des nächsten Schritts): alle Schritte bis zur jetzigen Stelle im
 * Lied. Einstellungen gelten auch, wenn man an ihnen vorbeigespult hat; Effekte nur, wenn sie gerade dran sind.
 * → { effekte: [Name], geaendert } oder null (keine Show für das laufende Lied, Pause).
 */
function showFaellig(p, jetzt) {
  const s = p.lichtshow;
  const spur = showSpur(p);
  if (!spur || (spur.pauseBei !== null && spur.pauseBei !== undefined)) return null;
  const pos = Math.max(0, (jetzt - spur.startAt) / 1000);
  // zurückgespult: ab der neuen Stelle weiter (was davor kam, gilt als gewesen — die Einstellungen von dort neu)
  if (pos < s.bei - 0.5) s.i = 0;
  const effekte = [];
  let geaendert = false;
  while (s.i < s.schritte.length && s.schritte[s.i].t <= pos + 0.03) {
    const x = s.schritte[s.i];
    s.i += 1;
    if (x.e) {
      if (pos - x.t <= SHOW_VERPASST_S) effekte.push(x.e);
      continue;
    }
    for (const [n, v] of Object.entries(x.r)) {
      if (n === "eigen") {
        if (v[0] !== p.eigen[0] || v[1] !== p.eigen[1]) {
          p.eigen = [...v];
          geaendert = true;
        }
      } else if (p[n] !== v) {
        p[n] = v;
        geaendert = true;
      }
    }
  }
  s.bei = pos;
  if (geaendert) p.rev += 1;
  return { effekte, geaendert };
}

/** Wann der nächste Schritt der Lichtshow dran ist (Serverzeit in ms) — oder null. */
function showNaechster(p, jetzt) {
  const s = p.lichtshow;
  const spur = showSpur(p);
  if (!spur || (spur.pauseBei !== null && spur.pauseBei !== undefined)) return null;
  const pos = Math.max(0, (jetzt - spur.startAt) / 1000);
  const i = pos < s.bei - 0.5 ? 0 : s.i;
  const x = s.schritte[i];
  return x ? spur.startAt + x.t * 1000 : null;
}

/** Zu welchem Lied die Lichtshow gehört: das laufende oder das, das im Übergang hereinkommt (sonst null). */
function showSpur(p) {
  const s = p.lichtshow;
  if (!s) return null;
  if (p.video && p.video.nr === s.nr) return p.video;
  const kommt = p.wechsel && p.wechsel.ziel;
  return kommt && kommt.nr === s.nr ? kommt : null;
}

/** Was alle vom Partykeller sehen. jetzt: für „der DJ ist kurz weg, das Pult wartet“ (djWartet). */
function sicht(p, leute, jetzt = Date.now()) {
  const dj = leute.find((x) => x.id === p.dj) || null;
  return {
    dj: dj ? dj.id : null,
    // die Verbindung des DJs ist weg, das Pult wartet noch auf ihn (DJ_WEG_MS) — die Seiten zählen ihn als da
    djWartet: !!dj && !dj.connected && amPult(dj, jetzt),
    djName: dj ? dj.name : null,
    // DJ-Schlange: wie viele Lieder der DJ schon gestartet hat (von djMax), wer wartet und was jeder vorgemerkt hat
    djLieder: p.djLieder,
    djMax: DJ_LIEDER,
    schlange: p.schlange.map((id) => leute.find((x) => x.id === id)).filter(Boolean).map((x) => ({ id: x.id, name: x.name, vip: !!x.vip, vor: (p.vor[x.id] || []).map((l) => ({ ...l })) })),
    video: p.video ? { ...p.video } : null,
    wuensche: p.wuensche.map((w) => ({ ...w })),
    laut: p.laut, rauch: p.rauch, strobo: p.strobo, tempo: p.tempo, farbe: p.farbe, eigen: [...p.eigen],
    wunschAn: p.wunschAn, wunschAuto: p.wunschAuto, wunschJe: p.wunschJe, wunschOrt: p.wunschOrt,
    kamera: p.kamera,
    // (ohne DJ am Pult immer das normale Pult; Säle von vor Runde 69 kennen das Feld nicht)
    pultLook: dj ? p.pultLook || "standard" : "standard",
    // Lichtshow des DJs für dieses Lied: wie viele Schritte (null = keine)
    lichtshow: showSpur(p) ? { nr: p.lichtshow.nr, schritte: p.lichtshow.schritte.length } : null,
    // Abstimmungen (Runde 47): wie viele dafür sind und wie viele es braucht (wer, bleibt beim Server)
    stimmen: (() => {
      const w = waehler(p, leute);
      const zaehle = (liste) => liste.filter((id) => w.some((x) => x.id === id)).length;
      const s = p.stimmen || { skip: { nr: null, ids: [] }, kick: { dj: null, ids: [] } };
      return {
        skip: p.video && s.skip.nr === p.video.nr ? zaehle(s.skip.ids) : 0,
        kick: p.dj !== null && s.kick.dj === p.dj ? zaehle(s.kick.ids) : 0,
        skipNoetig: stimmenNoetig("skip", w.length),
        kickNoetig: stimmenNoetig("kick", w.length),
      };
    })(),
    laser: p.laser, kugel: p.kugel, kegel: p.kegel, boden: p.boden, taktFest: p.taktFest, beben: p.beben, pyro: p.pyro,
    taktAb: p.taktAb,
    blende: p.blende,
    bass: p.bass,
    uv: p.uv,
    // Wertung für den DJ: Schnitt auf eine Stelle und Zahl der Stimmen (wer wie gestimmt hat, bleibt beim Server)
    sterne: (() => {
      const w = Object.values(p.sterne);
      return { zahl: w.length, schnitt: w.length ? Math.round((w.reduce((a, b) => a + b, 0) / w.length) * 10) / 10 : 0 };
    })(),
    drop: p.drop ? { um: p.drop.um } : null,
    // Dach auf: seit wann (auch nach dem Ende noch — die Browser rechnen selbst, ob es noch läuft) und bei welchem Lied
    // unten: statt „Dach auf“ die Abfahrt nach unten in die Halle unter dem Keller (keller.js event) — dieselbe Zeitleiste
    flug: p.flug ? { ab: p.flug.ab, runter: p.flug.runter ?? null, unten: !!p.flug.unten, ...(p.flug.bahn ? { bahn: true } : {}), ...(p.flug.kipp ? { kipp: p.flug.kipp } : {}) } : null,
    wuerfel: p.wuerfel ? { ...p.wuerfel } : null,
    flugNr: p.flugNr,
    // läuft ein Übergang: seit wann das laufende Lied leiser wird, wann es verstummt ist und welches Lied dazukommt
    // (video: null = es blendet in die Stille) — die Browser spielen beide und blenden über
    wechsel: p.wechsel
      ? { ab: p.wechsel.ab, um: p.wechsel.um, titel: p.wechsel.ziel?.titel || "", video: p.wechsel.ziel ? { ...p.wechsel.ziel, pauseBei: null } : null }
      : null,
    rev: p.rev,
  };
}

module.exports = { VERLAUF_MAX, verlaufFuer, SHOW_MAX, sauberShow, showFaellig, showNaechster, DJ_WEG_MS, STIMMEN_ANTEIL, STIMMEN_MIN, ABGEWAEHLT_MS, stimmenNoetig, DJ_LIEDER, SCHLANGE_MAX, WUNSCH_JE_MAX, WUNSCH_ORTE, KAMERAS, PULT_LOOKS, PARTY, neueParty, aktion, verlaesst, sicht, videoId, stelle, anhalten, fortsetzen, wechselFaellig, dropFaellig, dropUm, WUERFEL_MAX_MS, WUERFEL_AUF_MS, FLUG_MS, FLUG_AUF_MS, FLUG_MAX_MS, FLUG_ENDE_MS, DROP_VORLAUF_MS, DROP_PAUSE_MS, STERNE_MS, LISTE_MAX, VIELE_MAX, WUNSCH_MAX, EFFEKTE, FARBEN, STROBO_STUFEN, BLENDE_MAX, VORLAUF_MS };
