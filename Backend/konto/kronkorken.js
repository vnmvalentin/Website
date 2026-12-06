// konto/kronkorken.js — Regeln der Website-Währung „Kronkorken“ (seit 29.11.2026). Rein, ohne Abhängigkeiten: Den
// Katalog des Ladens (laden/katalog.js) liest auch der Test im Browser-Ordner per require.
//
// Kronkorken sammelt man kostenlos beim Spielen und gibt sie im Laden für Aussehen in den Spielen aus. Kaufen kann man
// sie nicht, sie haben keinen Geldwert (AGB, Abschnitt „Kronkorken“). Gespeichert wird der Geldbeutel je Konto in
// konten.db (kontoStore.js, Tabellen kk_*). Woher sie kommen:
//   xp         1 je Erfahrungspunkt, den ein Spiel ans Konto meldet — gemessen gegen die höchste je ausgezahlte Zahl
//              je Spiel (kk_xp), damit schwankende oder zurückgesetzte XP nichts doppelt zahlen. Die XP kommen vom
//              Browser (bis 1e9 erlaubt); die Tagesgrenze ist der Schutz dagegen.
//   abzeichen  je neu erreichtem Abzeichen
//   zeit       Spielzeit in Spielen ohne XP (zuerst der Partykeller: 1 je aktiver Minute, gemeldet vom Server des Spiels)
//   trinkgeld  Trinkgeld für die Barkeeper-Schicht im Partykeller (seit 4.12.2026): je serviertem Getränk nach Sternen,
//              vom Server des Spiels bewertet (Backend/partykeller/schicht.js trinkgeldFuer), eigene Tagesgrenze
//   start      einmalig beim ersten Zugriff auf den Geldbeutel: so viele wie die XP aller Spiele (gedeckelt) plus je
//              Abzeichen — wer schon gespielt hat, fängt nicht bei null an
//
// ZAHLEN VON MIR (29.11.2026), RÜCKMELDUNG DES NUTZERS OFFEN. Eine Änderung hier gilt sofort für alle; schon Gebuchtes
// bleibt, wie es ist.
'use strict';

const REGELN = Object.freeze({
  jeXp: 1, // Kronkorken je Erfahrungspunkt
  tagXp: 400, // höchstens so viele je Kalendertag (deutsche Zeit) aus XP, über alle Spiele
  jeAbzeichen: 25,
  tagZeit: 120, // höchstens so viele je Tag aus Spielzeit, über alle Spiele
  zeitJeMinute: 1, // Richtwert für Spiele, die Spielzeit melden (der Partykeller hält sich daran)
  tagTrinkgeld: 60, // höchstens so viele je Tag als Trinkgeld hinter der Bar im Partykeller (Zahl von mir, 4.12.2026)
  trinkgeldMax: 5, // so viele gibt es höchstens für ein Getränk (perfekt, schnell und jedes fünfte in Folge)
  startXpMax: 20000, // Startguthaben aus XP höchstens so viel …
  startJeAbzeichen: 25, // … plus so viel je Abzeichen
  preisMin: 10, // Preise im Laden (katalog.js preisKk)
  preisMax: 100000,
});

/** Woher Kronkorken kommen dürfen; mit Tagesgrenze, wo es eine gibt */
const QUELLEN = Object.freeze({ xp: REGELN.tagXp, zeit: REGELN.tagZeit, trinkgeld: REGELN.tagTrinkgeld, abzeichen: null });

/** Einmaliges Startguthaben aus der Summe der XP und der Zahl der Abzeichen */
function startGuthaben(xpSumme, abzeichen) {
  const xp = Math.max(0, Math.floor(Number(xpSumme) || 0));
  const n = Math.max(0, Math.floor(Number(abzeichen) || 0));
  return Math.min(xp * REGELN.jeXp, REGELN.startXpMax) + n * REGELN.startJeAbzeichen;
}

/** Gültiger Preis eines Artikels in Kronkorken? */
const preisGueltig = (kk) => Number.isInteger(kk) && kk >= REGELN.preisMin && kk <= REGELN.preisMax;

module.exports = { REGELN, QUELLEN, startGuthaben, preisGueltig };
