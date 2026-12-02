// pages/Website/ladenKauf.jsx — gemeinsame Bausteine von Laden (/laden, Laden.jsx) und Unterstützen (/unterstuetzen,
// Unterstuetzen.jsx): der Hinweis nach der Rückkehr von der Bezahlseite und das Fenster „Kauf bestätigen“.
// Die Daten dazu (Katalog, eigener Stand, Rückkehr) liefert useLaden.js.
// Seit 02.12.2026 bestätigt das Fenster nur noch Beiträge auf /unterstuetzen: Designs gehen ausschließlich über den
// Warenkorb (LadenWarenkorb.jsx), der Einzelkauf eines Designs ist auch am Server zu.
//
// Rechtliches, das nicht „wegdesignt“ werden darf (wie im PremiumDialog): der Knopf nennt die Zahlungspflicht, und ohne
// Haken zum sofortigen Beginn geht es nicht weiter (das Backend prüft mit). Wortlaut in ladenTexte.js ↔ /widerruf.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Dialog } from "../../components/ui";
import { starteKauf, euro } from "../../utils/laden.js";
import { merkeErwartung, vergissErwartung } from "./useLaden.js";

/** Zeile über dem Inhalt nach der Rückkehr von der Bezahlseite */
export function KaufHinweis({ hinweis, t }) {
  if (!hinweis) return null;
  const gut = hinweis === "danke" || hinweis === "dankeFertig" || hinweis === "geschenkDanke";
  return (
    <p role="status" className={`mb-5 rounded-md border px-4 py-3 text-sm ${gut ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-100" : "border-line bg-white/[0.03] text-white/70"}`}>
      {t[hinweis]}
    </p>
  );
}

/**
 * Fenster „Kauf bestätigen“.
 * @param {object} props
 * @param {{ typ: "unterstuetzer", betragCent: number, aufListe: boolean } | null} props.kauf
 * @param {string} props.returnPath   Seite, auf die Stripe zurückschickt (muss das Backend kennen: ladenDienst.js RUECKWEGE)
 * @param {number} [props.anzahlVorher]  bisherige Beiträge — daran erkennt die Rückkehr den neuen
 */
export function KaufFenster({ kauf, onClose, t, lang, returnPath, anzahlVorher = 0 }) {
  const [zustimmung, setZustimmung] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState("");
  const offen = Boolean(kauf);

  useEffect(() => {
    if (!offen) return;
    setZustimmung(false);
    setBusy(false);
    setFehler("");
  }, [offen]);

  const name = t.unterstuetzungName;
  const preis = kauf?.betragCent;

  const kaufen = async () => {
    setBusy(true);
    setFehler("");
    merkeErwartung({ typ: "unterstuetzer", anzahl: anzahlVorher });
    try {
      await starteKauf({ betragCent: kauf.betragCent, aufListe: kauf.aufListe, zustimmung, lang, returnPath });
    } catch {
      vergissErwartung();
      setFehler(t.fehler);
      setBusy(false);
    }
  };

  const link = "text-accent-soft hover:text-white underline-offset-2 hover:underline";
  return (
    <Dialog
      open={offen}
      onClose={onClose}
      dismissible={!busy}
      kicker={t.unterstuetzenKicker}
      title={t.kaufTitel}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>{t.abbrechen}</Button>
          <Button onClick={kaufen} disabled={!zustimmung} loading={busy} loadingText={t.oeffne}>{t.zahlungspflichtig}</Button>
        </>
      )}
    >
      {kauf && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-sm font-semibold text-white">{name}</p>
            <p className="text-lg font-bold text-white tabular-nums whitespace-nowrap">
              {euro(preis, lang)} <span className="text-xs font-semibold text-white/55">{t.einmalig}</span>
            </p>
          </div>
          <p className="text-xs text-white/50">{t.hinweisEu}</p>
          <label className="flex items-start gap-3 p-3 rounded-md bg-white/[0.04] cursor-pointer select-none">
            <input type="checkbox" className="mt-0.5 w-4 h-4 accent-accent shrink-0" checked={zustimmung} onChange={(e) => setZustimmung(e.target.checked)} />
            <span className="text-xs text-white/75">{t.zustimmung}</span>
          </label>
          <p className="text-xs text-white/55">
            {t.rechtsTexte.vor}
            <Link to="/agb" target="_blank" className={link}>{t.rechtsTexte.agb}</Link>
            {t.rechtsTexte.mitte}
            <Link to="/widerruf" target="_blank" className={link}>{t.rechtsTexte.widerruf}</Link>
            {t.rechtsTexte.nach}
          </p>
          {fehler && <p className="text-xs text-red-300">{fehler}</p>}
        </div>
      )}
    </Dialog>
  );
}
