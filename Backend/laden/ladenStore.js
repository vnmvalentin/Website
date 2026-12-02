// laden/ladenStore.js — Käufe des Ladens je Konto (Kosmetik), Unterstützer-Beiträge und die Zustimmung zum Verzicht
// auf das Widerrufsrecht vor einem Kauf (Nachweis mit Zeitpunkt). data/laden.db, Env LADEN_DB.
// Kartendaten liegen nie hier — die kennt nur Stripe.
'use strict';

const Database = require('better-sqlite3');
const { dataPath } = require('../lib/dataDir');

function createLadenStore({ datei = process.env.LADEN_DB || dataPath('laden.db'), now = Date.now } = {}) {
  const db = new Database(datei);
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS zahlungen (
      session_id TEXT PRIMARY KEY,
      konto_id TEXT NOT NULL,
      typ TEXT NOT NULL,
      artikel_id TEXT,
      betrag_cent INTEGER NOT NULL,
      bezahlt INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS zahlungen_konto ON zahlungen (konto_id);
    CREATE TABLE IF NOT EXISTS besitz (
      konto_id TEXT NOT NULL,
      artikel_id TEXT NOT NULL,
      seit INTEGER NOT NULL,
      PRIMARY KEY (konto_id, artikel_id)
    ) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS unterstuetzer (
      konto_id TEXT PRIMARY KEY,
      summe_cent INTEGER NOT NULL,
      anzahl INTEGER NOT NULL,
      erster INTEGER NOT NULL,
      letzter INTEGER NOT NULL,
      auf_liste INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS zustimmungen (
      konto_id TEXT NOT NULL,
      art TEXT NOT NULL,
      at INTEGER NOT NULL
    );
  `);
  // Nachgerüstet: Stripe-Zahlung (payment_intent) für Erstattungen und Rückbuchungen, Zeitpunkt der Rücknahme
  // Vom Betreiber vergebene Designs (Admin-Reiter „Designs“, adminGeschenke.js): der Besitz steht wie bei einem Kauf
  // in `besitz`; hier steht nur, DASS es vergeben wurde — damit es sich wieder nehmen lässt und eine Erstattung
  // einer Zahlung für dasselbe Design es nicht mitnimmt.
  db.exec(`
    CREATE TABLE IF NOT EXISTS geschenke (
      konto_id TEXT NOT NULL,
      artikel_id TEXT NOT NULL,
      seit INTEGER NOT NULL,
      notiz TEXT NOT NULL DEFAULT '',
      login TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (konto_id, artikel_id)
    );
  `);
  // Wunschliste: Designs, die sich ein Konto gemerkt hat (kostet nichts, verpflichtet zu nichts)
  db.exec(`
    CREATE TABLE IF NOT EXISTS wunsch (
      konto_id TEXT NOT NULL,
      artikel_id TEXT NOT NULL,
      seit INTEGER NOT NULL,
      PRIMARY KEY (konto_id, artikel_id)
    );
  `);
  // „Neu im Inventar“ (21.11.2026): `gezeigt` am Besitz = wann das Konto den Hinweis zu diesem Design gesehen hat
  // (NULL = noch nicht). Alles, was es vor diesem Update schon gab, gilt als gezeigt — sonst bekäme jeder beim ersten
  // Besuch eine Liste seiner alten Käufe. Nachträge (katalog.js `nachtrag`: später zu einem Design Dazugekommenes)
  // haben ihre eigene Liste, wer sie schon gesehen hat.
  if (!db.prepare('PRAGMA table_info(besitz)').all().some((s) => s.name === 'gezeigt')) {
    db.exec('ALTER TABLE besitz ADD COLUMN gezeigt INTEGER; UPDATE besitz SET gezeigt = seit;');
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS nachtrag_gezeigt (
      konto_id TEXT NOT NULL,
      artikel_id TEXT NOT NULL,
      nachtrag_id TEXT NOT NULL,
      at INTEGER NOT NULL,
      PRIMARY KEY (konto_id, artikel_id, nachtrag_id)
    );
  `);
  // Käufe mit Kronkorken (seit 29.11.2026, konto/kronkorken.js): der Besitz steht wie bei einem Kauf mit Geld in
  // `besitz`; hier steht, DASS er mit Kronkorken bezahlt ist — damit das Entfernen einer Vergabe oder die Erstattung
  // einer Zahlung fürs selbe Design ihn nicht mitnimmt. Abgebucht wird im Geldbeutel des Kontos (konten.db).
  db.exec(`
    CREATE TABLE IF NOT EXISTS kk_kaeufe (
      konto_id TEXT NOT NULL,
      artikel_id TEXT NOT NULL,
      preis_kk INTEGER NOT NULL,
      at INTEGER NOT NULL,
      PRIMARY KEY (konto_id, artikel_id)
    );
  `);
  const spalten = new Set(db.prepare('PRAGMA table_info(zahlungen)').all().map((s) => s.name));
  if (!spalten.has('payment_intent')) db.exec('ALTER TABLE zahlungen ADD COLUMN payment_intent TEXT');
  if (!spalten.has('zurueck')) db.exec('ALTER TABLE zahlungen ADD COLUMN zurueck INTEGER');
  db.exec('CREATE INDEX IF NOT EXISTS zahlungen_pi ON zahlungen (payment_intent)');
  // Warenkorb und Geschenke (Runde 60, 01.12.2026):
  //   - Ein Warenkorb ist EINE Stripe-Sitzung mit mehreren Posten. Jeder Posten bekommt seine eigene Zeile in
  //     `zahlungen` (der erste unter der Sitzungs-ID, die weiteren als „<Sitzung>#2“, „#3“ …) mit seinem Preis — so
  //     stimmen Kaufverlauf und Summen, und eine Erstattung nimmt über payment_intent alle Posten zurück.
  //   - `fuer_konto`: das beschenkte Konto (NULL = für sich selbst). Bezahlt hat `konto_id`, der Besitz liegt beim
  //     Beschenkten; `besitz.von_konto` merkt, von wem ein Stück kam („Geschenk von …“ im Fenster „Neu im Inventar“).
  //   - Verschenkte Pässe (Premium-Abo, VIP-Pass für eine feste Zeit) stehen als typ „pass“ mit artikel_id
  //     „pass:<plan>:<monate>“ hier; die Freischaltung selbst liegt in billing.db (grants / plan_grants).
  if (!spalten.has('fuer_konto')) db.exec('ALTER TABLE zahlungen ADD COLUMN fuer_konto TEXT');
  if (!db.prepare('PRAGMA table_info(besitz)').all().some((s) => s.name === 'von_konto')) db.exec('ALTER TABLE besitz ADD COLUMN von_konto TEXT');

  const st = {
    zahlung: db.prepare('SELECT 1 FROM zahlungen WHERE session_id = ?'),
    neueZahlung: db.prepare(`INSERT INTO zahlungen (session_id, konto_id, typ, artikel_id, betrag_cent, bezahlt, payment_intent, fuer_konto)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`),
    zahlungZuPi: db.prepare('SELECT * FROM zahlungen WHERE payment_intent = ? AND zurueck IS NULL ORDER BY rowid'),
    zurueck: db.prepare('UPDATE zahlungen SET zurueck = ? WHERE session_id = ?'),
    // „noch bezahlt“ gilt für den, dem es gehört: beim Geschenk der Beschenkte (fuer_konto), sonst der Käufer
    artikelNochBezahlt: db.prepare("SELECT 1 FROM zahlungen WHERE COALESCE(fuer_konto, konto_id) = ? AND artikel_id = ? AND typ = 'artikel' AND zurueck IS NULL"),
    besitzNeuVon: db.prepare('INSERT OR IGNORE INTO besitz (konto_id, artikel_id, seit, von_konto) VALUES (?, ?, ?, ?)'),
    // Geschenk-Bezahlseiten der letzten Zeit (Bremse gegen Belästigung: jede geöffnete Geschenk-Bezahlseite zählt)
    geschenkVersuche: db.prepare("SELECT COUNT(*) AS n FROM zustimmungen WHERE konto_id = ? AND art LIKE 'widerruf-geschenk%' AND at > ?"),
    fuerUmzug: db.prepare('UPDATE zahlungen SET fuer_konto = ? WHERE fuer_konto = ?'),
    vonUmzug: db.prepare('UPDATE besitz SET von_konto = ? WHERE von_konto = ?'),
    besitzEinzelnWeg: db.prepare('DELETE FROM besitz WHERE konto_id = ? AND artikel_id = ?'),
    unterstuetzungWeniger: db.prepare('UPDATE unterstuetzer SET summe_cent = MAX(0, summe_cent - ?), anzahl = anzahl - 1 WHERE konto_id = ?'),
    besitzNeu: db.prepare('INSERT OR IGNORE INTO besitz (konto_id, artikel_id, seit) VALUES (?, ?, ?)'),
    besitzVon: db.prepare('SELECT artikel_id FROM besitz WHERE konto_id = ? ORDER BY seit'),
    geschenkNeu: db.prepare('INSERT OR REPLACE INTO geschenke (konto_id, artikel_id, seit, notiz, login) VALUES (?, ?, ?, ?, ?)'),
    geschenk: db.prepare('SELECT 1 FROM geschenke WHERE konto_id = ? AND artikel_id = ?'),
    geschenkWeg: db.prepare('DELETE FROM geschenke WHERE konto_id = ? AND artikel_id = ?'),
    geschenkeAlle: db.prepare('SELECT * FROM geschenke ORDER BY seit DESC'),
    geschenkeUmzug: db.prepare('INSERT OR IGNORE INTO geschenke (konto_id, artikel_id, seit, notiz, login) SELECT ?, artikel_id, seit, notiz, login FROM geschenke WHERE konto_id = ?'),
    geschenkeWeg: db.prepare('DELETE FROM geschenke WHERE konto_id = ?'),
    wunschVon: db.prepare('SELECT artikel_id FROM wunsch WHERE konto_id = ? ORDER BY seit'),
    wunschAn: db.prepare('INSERT OR IGNORE INTO wunsch (konto_id, artikel_id, seit) VALUES (?, ?, ?)'),
    wunschAus: db.prepare('DELETE FROM wunsch WHERE konto_id = ? AND artikel_id = ?'),
    wunschZahl: db.prepare('SELECT COUNT(*) AS n FROM wunsch WHERE konto_id = ?'),
    wunschUmzug: db.prepare('INSERT OR IGNORE INTO wunsch (konto_id, artikel_id, seit) SELECT ?, artikel_id, seit FROM wunsch WHERE konto_id = ?'),
    wunschWeg: db.prepare('DELETE FROM wunsch WHERE konto_id = ?'),
    besitzt: db.prepare('SELECT 1 FROM besitz WHERE konto_id = ? AND artikel_id = ?'),
    besitzMitStand: db.prepare('SELECT artikel_id, gezeigt, von_konto FROM besitz WHERE konto_id = ? ORDER BY seit'),
    gezeigt: db.prepare('UPDATE besitz SET gezeigt = ? WHERE konto_id = ? AND artikel_id = ? AND gezeigt IS NULL'),
    nachtragGezeigt: db.prepare('INSERT OR IGNORE INTO nachtrag_gezeigt (konto_id, artikel_id, nachtrag_id, at) VALUES (?, ?, ?, ?)'),
    nachtraegeVon: db.prepare('SELECT artikel_id, nachtrag_id FROM nachtrag_gezeigt WHERE konto_id = ?'),
    nachtragUmzug: db.prepare('INSERT OR IGNORE INTO nachtrag_gezeigt (konto_id, artikel_id, nachtrag_id, at) SELECT ?, artikel_id, nachtrag_id, at FROM nachtrag_gezeigt WHERE konto_id = ?'),
    nachtragWeg: db.prepare('DELETE FROM nachtrag_gezeigt WHERE konto_id = ?'),
    // Kaufverlauf für den Betreiber: neueste zuerst
    kaeufe: db.prepare('SELECT * FROM zahlungen ORDER BY bezahlt DESC LIMIT ?'),
    unterstuetzer: db.prepare('SELECT * FROM unterstuetzer WHERE konto_id = ?'),
    unterstuetzt: db.prepare(`INSERT INTO unterstuetzer (konto_id, summe_cent, anzahl, erster, letzter, auf_liste)
      VALUES (@kontoId, @betrag, 1, @t, @t, @liste)
      ON CONFLICT(konto_id) DO UPDATE SET summe_cent = summe_cent + excluded.summe_cent, anzahl = anzahl + 1,
        letzter = excluded.letzter, auf_liste = MAX(auf_liste, excluded.auf_liste)`),
    liste: db.prepare('UPDATE unterstuetzer SET auf_liste = ? WHERE konto_id = ?'),
    dankesliste: db.prepare('SELECT konto_id, erster FROM unterstuetzer WHERE auf_liste = 1 ORDER BY erster'),
    alleUnterstuetzer: db.prepare('SELECT konto_id FROM unterstuetzer'),
    zustimmung: db.prepare('INSERT INTO zustimmungen (konto_id, art, at) VALUES (?, ?, ?)'),
    summen: db.prepare("SELECT typ, COUNT(*) AS n, SUM(betrag_cent) AS cent FROM zahlungen WHERE zurueck IS NULL GROUP BY typ"),
    // Konto zusammengeführt / gelöscht
    zahlungUmzug: db.prepare('UPDATE zahlungen SET konto_id = ? WHERE konto_id = ?'),
    besitzUmzug: db.prepare('INSERT OR IGNORE INTO besitz (konto_id, artikel_id, seit, gezeigt, von_konto) SELECT ?, artikel_id, seit, gezeigt, von_konto FROM besitz WHERE konto_id = ?'),
    besitzWeg: db.prepare('DELETE FROM besitz WHERE konto_id = ?'),
    unterstuetzerWeg: db.prepare('DELETE FROM unterstuetzer WHERE konto_id = ?'),
    zustimmungUmzug: db.prepare('UPDATE zustimmungen SET konto_id = ? WHERE konto_id = ?'),
    kkKauf: db.prepare('SELECT 1 FROM kk_kaeufe WHERE konto_id = ? AND artikel_id = ?'),
    kkKaufNeu: db.prepare('INSERT INTO kk_kaeufe (konto_id, artikel_id, preis_kk, at) VALUES (?, ?, ?, ?)'),
    kkKaeufeUmzug: db.prepare('INSERT OR IGNORE INTO kk_kaeufe (konto_id, artikel_id, preis_kk, at) SELECT ?, artikel_id, preis_kk, at FROM kk_kaeufe WHERE konto_id = ?'),
    kkKaeufeWeg: db.prepare('DELETE FROM kk_kaeufe WHERE konto_id = ?'),
    kkSumme: db.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(preis_kk), 0) AS kk FROM kk_kaeufe'),
  };

  /**
   * Bezahlte Sitzung verbuchen — jede Stripe-Sitzung nur einmal.
   * @returns {boolean} true, wenn neu verbucht
   */
  const verbuche = db.transaction(({ sessionId, kontoId, typ, artikelId = null, betragCent, aufListe = false, paymentIntent = null, fuerKonto = null }) => {
    if (st.zahlung.get(sessionId)) return false;
    const t = now();
    const fuer = fuerKonto && fuerKonto !== kontoId ? fuerKonto : null;
    st.neueZahlung.run(sessionId, kontoId, typ, artikelId, betragCent, t, paymentIntent, fuer);
    if (typ === 'artikel' && artikelId) {
      const wem = fuer || kontoId;
      st.besitzNeuVon.run(wem, artikelId, t, fuer ? kontoId : null);
      st.wunschAus.run(wem, artikelId); // gekauft: kein Wunsch mehr
    }
    if (typ === 'unterstuetzer') st.unterstuetzt.run({ kontoId, betrag: betragCent, t, liste: aufListe ? 1 : 0 });
    return true;
  });

  /**
   * Bezahlten Warenkorb verbuchen (Runde 60): mehrere Designs in EINER Stripe-Sitzung, für sich selbst oder als
   * Geschenk (`fuerKonto`). Jeder Posten bekommt seine Zeile in `zahlungen` mit seinem Preis; die Sitzung nur einmal.
   * Hat der Besitzer ein Stück inzwischen schon (z. B. in der Zwischenzeit mit Kronkorken gekauft), bleibt die Zahlung
   * trotzdem als Buchung stehen — der Dienst meldet es im Protokoll (Erstattung von Hand).
   * @param {{ sessionId: string, kontoId: string, fuerKonto?: string|null, paymentIntent?: string|null,
   *   posten: { artikelId: string, betragCent: number }[] }} k
   * @returns {{ neu: string[], schon: string[] } | null}  null = diese Sitzung war schon verbucht
   */
  const verbucheKorb = db.transaction(({ sessionId, kontoId, fuerKonto = null, paymentIntent = null, posten }) => {
    if (st.zahlung.get(sessionId)) return null;
    const t = now();
    const fuer = fuerKonto && fuerKonto !== kontoId ? fuerKonto : null;
    const wem = fuer || kontoId;
    const neu = [];
    const schon = [];
    posten.forEach(({ artikelId, betragCent }, i) => {
      st.neueZahlung.run(i === 0 ? sessionId : `${sessionId}#${i + 1}`, kontoId, 'artikel', artikelId, betragCent, t, paymentIntent, fuer);
      if (st.besitzt.get(wem, artikelId)) schon.push(artikelId);
      else { st.besitzNeuVon.run(wem, artikelId, t, fuer ? kontoId : null); neu.push(artikelId); }
      st.wunschAus.run(wem, artikelId);
    });
    return { neu, schon };
  });

  /**
   * Erstattete oder zurückgebuchte Zahlung zurücknehmen: das Design ist weg (außer eine zweite, gültige Zahlung deckt
   * es), der Beitrag zählt nicht mehr; war es der letzte Beitrag, verschwindet der Unterstützer samt Dankesliste.
   * Die Buchung selbst bleibt mit Zeitpunkt der Rücknahme stehen. Jede Zahlung nur einmal.
   * Seit Runde 60 kann eine Zahlung mehrere Posten haben (Warenkorb) und einem anderen Konto gehören (Geschenk):
   * `posten` nennt alle, die Felder davor beschreiben den ersten (wie bisher). `besitzer` = wem das Stück gehörte.
   * @returns {{ kontoId: string, typ: string, artikelId: string|null, nochUnterstuetzer: boolean,
   *   posten: { typ: string, artikelId: string|null, kontoId: string, besitzer: string }[] } | null}
   */
  const nimmZurueck = db.transaction((paymentIntent) => {
    if (!paymentIntent) return null;
    const zeilen = st.zahlungZuPi.all(paymentIntent);
    if (!zeilen.length) return null;
    const t = now();
    for (const z of zeilen) st.zurueck.run(t, z.session_id);
    let nochUnterstuetzer = Boolean(st.unterstuetzer.get(zeilen[0].konto_id));
    const posten = [];
    for (const z of zeilen) {
      const besitzer = z.fuer_konto || z.konto_id;
      // … oder der Betreiber hat es vergeben (geschenke), oder es ist mit Kronkorken bezahlt
      if (z.typ === 'artikel' && z.artikel_id && !st.artikelNochBezahlt.get(besitzer, z.artikel_id) && !st.geschenk.get(besitzer, z.artikel_id)
        && !st.kkKauf.get(besitzer, z.artikel_id)) {
        st.besitzEinzelnWeg.run(besitzer, z.artikel_id);
      }
      if (z.typ === 'unterstuetzer' && st.unterstuetzer.get(z.konto_id)) {
        st.unterstuetzungWeniger.run(z.betrag_cent, z.konto_id);
        if (st.unterstuetzer.get(z.konto_id).anzahl <= 0) st.unterstuetzerWeg.run(z.konto_id);
        nochUnterstuetzer = Boolean(st.unterstuetzer.get(z.konto_id));
      }
      posten.push({ typ: z.typ, artikelId: z.artikel_id, kontoId: z.konto_id, besitzer });
    }
    const z = zeilen[0];
    return { kontoId: z.konto_id, typ: z.typ, artikelId: z.artikel_id, nochUnterstuetzer, posten };
  });

  /** Ziel übernimmt Besitz, Beiträge und Zustimmungen der Quelle */
  const zusammenfuehren = db.transaction((ziel, quelle) => {
    if (ziel === quelle) return;
    st.zahlungUmzug.run(ziel, quelle);
    st.fuerUmzug.run(ziel, quelle);
    st.vonUmzug.run(ziel, quelle);
    st.besitzUmzug.run(ziel, quelle);
    st.besitzWeg.run(quelle);
    st.wunschUmzug.run(ziel, quelle);
    st.wunschWeg.run(quelle);
    st.geschenkeUmzug.run(ziel, quelle);
    st.geschenkeWeg.run(quelle);
    st.nachtragUmzug.run(ziel, quelle);
    st.nachtragWeg.run(quelle);
    st.kkKaeufeUmzug.run(ziel, quelle);
    st.kkKaeufeWeg.run(quelle);
    const q = st.unterstuetzer.get(quelle);
    if (q) {
      const z = st.unterstuetzer.get(ziel);
      if (z) {
        db.prepare(`UPDATE unterstuetzer SET summe_cent = summe_cent + ?, anzahl = anzahl + ?, erster = MIN(erster, ?),
          letzter = MAX(letzter, ?), auf_liste = MAX(auf_liste, ?) WHERE konto_id = ?`).run(q.summe_cent, q.anzahl, q.erster, q.letzter, q.auf_liste, ziel);
        st.unterstuetzerWeg.run(quelle);
      } else {
        db.prepare('UPDATE unterstuetzer SET konto_id = ? WHERE konto_id = ?').run(ziel, quelle);
      }
    }
    st.zustimmungUmzug.run(ziel, quelle);
  });

  return {
    verbuche,
    verbucheKorb,
    nimmZurueck,
    /** Wie viele Geschenk-Bezahlseiten dieses Konto seit `seit` (ms) geöffnet hat */
    geschenkVersuche: (kontoId, seit) => st.geschenkVersuche.get(kontoId, seit).n,
    besitz: (kontoId) => st.besitzVon.all(kontoId).map((r) => r.artikel_id),
    besitzt: (kontoId, artikelId) => Boolean(st.besitzt.get(kontoId, artikelId)),
    /** Besitz mit dem Stand des Hinweises „Neu im Inventar“: [{ artikelId, gezeigt: boolean }] */
    besitzMitStand: (kontoId) => st.besitzMitStand.all(kontoId).map((r) => ({ artikelId: r.artikel_id, gezeigt: r.gezeigt !== null, vonKonto: r.von_konto || null })),
    /** Hinweis zu diesen Designs gesehen (nur, was das Konto besitzt und noch offen war) */
    markiereGezeigt: db.transaction((kontoId, artikelIds) => { const t = now(); for (const id of artikelIds) st.gezeigt.run(t, kontoId, id); }),
    /** Gesehene Nachträge eines Kontos: [{ artikelId, nachtragId }] */
    nachtraegeGezeigt: (kontoId) => st.nachtraegeVon.all(kontoId).map((r) => ({ artikelId: r.artikel_id, nachtragId: r.nachtrag_id })),
    markiereNachtraege: db.transaction((kontoId, paare) => { const t = now(); for (const [a, n] of paare) st.nachtragGezeigt.run(kontoId, a, n, t); }),
    /** Alle Zahlungen, neueste zuerst — auch zurückgenommene (mit Zeitpunkt) und die gelöschter Konten */
    kaeufe: (limit = 500) => st.kaeufe.all(Math.max(1, Math.min(5000, Number(limit) || 500))).map((r) => ({
      sessionId: r.session_id, kontoId: r.konto_id, typ: r.typ, artikelId: r.artikel_id, betragCent: r.betrag_cent, bezahlt: r.bezahlt, zurueck: r.zurueck || null,
      fuerKonto: r.fuer_konto || null, // Geschenk: das beschenkte Konto
    })),
    /** Design ohne Zahlung vergeben (Betreiber). Erneut vergeben ändert nur Notiz und Zeitpunkt. */
    schenke: db.transaction((kontoId, artikelId, notiz = '', login = '') => {
      const t = now();
      st.geschenkNeu.run(kontoId, artikelId, t, String(notiz), String(login));
      st.besitzNeu.run(kontoId, artikelId, t);
      st.wunschAus.run(kontoId, artikelId);
    }),
    /** Vergabe entfernen; das Design geht mit, außer eine gültige Zahlung deckt es. @returns {boolean} gab es die Vergabe */
    nimmGeschenk: db.transaction((kontoId, artikelId) => {
      if (st.geschenkWeg.run(kontoId, artikelId).changes === 0) return false;
      if (!st.artikelNochBezahlt.get(kontoId, artikelId) && !st.kkKauf.get(kontoId, artikelId)) st.besitzEinzelnWeg.run(kontoId, artikelId);
      return true;
    }),
    /**
     * Mit Kronkorken gekauft (abgebucht ist schon, ladenDienst.kaufeMitKronkorken). Der Besitz ist neu (gezeigt NULL →
     * „Neu im Inventar“), ein Wunsch fällt weg. Wirft, wenn das Konto den Artikel schon hat — dann bucht der Dienst zurück.
     */
    verbucheKronkorkenKauf: db.transaction((kontoId, artikelId, preisKk) => {
      if (st.besitzt.get(kontoId, artikelId)) throw new Error('schon im Besitz');
      const t = now();
      st.kkKaufNeu.run(kontoId, artikelId, preisKk, t);
      st.besitzNeu.run(kontoId, artikelId, t);
      st.wunschAus.run(kontoId, artikelId);
    }),
    /**
     * Set mit Kronkorken (Runde 53): jedes Stück wie ein einzelner Kronkorken-Kauf mit seinem Anteil am Preis — alles
     * in einem Schritt. Wirft, wenn eines schon im Besitz ist (dann ist nichts eingetragen, der Dienst bucht zurück).
     * @param {{ artikelId: string, preisKk: number }[]} posten
     */
    verbucheSetKauf: db.transaction((kontoId, posten) => {
      const t = now();
      for (const { artikelId, preisKk } of posten) {
        if (st.besitzt.get(kontoId, artikelId)) throw new Error(`schon im Besitz: ${artikelId}`);
        st.kkKaufNeu.run(kontoId, artikelId, preisKk, t);
        st.besitzNeu.run(kontoId, artikelId, t);
        st.wunschAus.run(kontoId, artikelId);
      }
    }),
    geschenke: () => st.geschenkeAlle.all().map((r) => ({ kontoId: r.konto_id, artikelId: r.artikel_id, seit: r.seit, notiz: r.notiz, login: r.login })),
    wunsch: (kontoId) => st.wunschVon.all(kontoId).map((r) => r.artikel_id),
    /** Design auf die Wunschliste setzen oder herunternehmen; höchstens `max` Einträge. @returns {boolean} hat geklappt */
    setzeWunsch: (kontoId, artikelId, an, max = 200) => {
      if (!an) { st.wunschAus.run(kontoId, artikelId); return true; }
      if (st.wunschZahl.get(kontoId).n >= max) return false;
      st.wunschAn.run(kontoId, artikelId, now());
      return true;
    },
    unterstuetzer: (kontoId) => {
      const r = st.unterstuetzer.get(kontoId);
      return r ? { summeCent: r.summe_cent, anzahl: r.anzahl, seit: r.erster, aufListe: Boolean(r.auf_liste) } : null;
    },
    setzeDankesliste: (kontoId, an) => st.liste.run(an ? 1 : 0, kontoId).changes > 0,
    dankesliste: () => st.dankesliste.all().map((r) => ({ kontoId: r.konto_id, seit: r.erster })),
    unterstuetzerIds: () => st.alleUnterstuetzer.all().map((r) => r.konto_id),
    merkeZustimmung: (kontoId, art) => st.zustimmung.run(kontoId, art, now()),
    summen: () => Object.fromEntries(st.summen.all().map((r) => [r.typ, { anzahl: r.n, cent: r.cent || 0 }])),
    /** Käufe mit Kronkorken insgesamt: { anzahl, kk } */
    kronkorkenSumme: () => { const r = st.kkSumme.get(); return { anzahl: r.n, kk: r.kk }; },
    zusammenfuehren,
    // Konto gelöscht: Käufe bleiben als Buchung (Aufbewahrungspflicht), aber ohne Besitz, Dankesliste und Konto-Bezug
    kontoLoeschen: db.transaction((kontoId) => {
      st.besitzWeg.run(kontoId);
      st.wunschWeg.run(kontoId);
      st.geschenkeWeg.run(kontoId);
      st.nachtragWeg.run(kontoId);
      st.kkKaeufeWeg.run(kontoId);
      st.unterstuetzerWeg.run(kontoId);
      st.zahlungUmzug.run('geloescht', kontoId);
      st.fuerUmzug.run('geloescht', kontoId);
      st.vonUmzug.run(null, kontoId); // Geschenke bleiben beim Beschenkten, aber ohne Bezug zum gelöschten Konto
      st.zustimmungUmzug.run('geloescht', kontoId);
    }),
    close: () => db.close(),
  };
}

module.exports = { createLadenStore };
