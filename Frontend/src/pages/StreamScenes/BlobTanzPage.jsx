// BlobTanzPage.jsx — /tanzfigur: den eigenen Blob für die Stream-Szenen einkleiden (seit 2.12.2026).
//
// Vorher stand hier der Baukasten der alten Tanzfigur. Seit im Stream Blobs tanzen, bearbeitet die Seite genau das
// Aussehen, das auch die Umkleide im Partykeller bearbeitet — derselbe Speicher (Spieleabend/prefs.js für den Blob,
// Partykeller/prefs.js für die Party-Sachen), kein zweiter. Jede Wahl ist sofort gemerkt: im Browser, und wer
// angemeldet ist, am Konto (Partykeller/konto.js). Die Szenen holen das Aussehen über die Twitch-ID
// (GET /api/stream-scenes/blobs) — ein Konto ohne Twitch findet der Stream nicht.
//
// Was man noch nicht hat (Laden, VIP-Pass, Treue-Monate), trägt ein Schloss; ein Klick zeigt es zur Probe in der
// Vorschau und sagt, wie man es bekommt. Der Server prüft beim Ausliefern an den Stream noch einmal.
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, Dices, Gem, Lock } from 'lucide-react';
import { TwitchAuthContext } from '../../components/TwitchAuthContext';
import { Button, Card, Page, PageHeader, Tabs, TwitchLoginButton } from '../../components/ui';
import { useKonto } from '../../utils/konto.js';
import { useLadenBesitz } from '../../utils/ladenBesitz.js';
import { getBillingStatus } from '../../utils/billingApi.js';
import { kkText } from '../../config/kronkorken.js';
import { loadPrefs, savePrefs } from '../Spieleabend/prefs.js';
import { SKIN_ACCESSOIRES, SKIN_COLORS, SKIN_FACES, SKIN_HATS, SKIN_MUSTER, SKIN_OUTFITS, farbeErlaubt, normalizeSkin, waehlbareAccessoires, waehlbareHuete, waehlbareMuster, waehlbareOutfits } from '../Worldflip/skins.js';
import { partykellerKonto } from '../Partykeller/konto.js';
import { ladePartyPrefs, merkeAussehen, speicherePartyPrefs } from '../Partykeller/prefs.js';
import { GRUPPEN, HAAR_FARBEN, TEILE, ersetzt, versteckt, vomOrt } from '../Partykeller/teile.js';
import { stueckStand, zufallsOutfit } from '../Partykeller/umkleide.js';
import { NIE_IM_STREAM } from './blobFigure';
import { PREVIEW_DANCES } from './blobPreview';
import { hasWebGL } from './sceneKit';

/** Gruppen der Party-Sachen, die es auf der Tanzfläche gibt (Effekte und das Casino-Tier gehören in den Partykeller). */
const OHNE_GRUPPEN = new Set(['Effekte', 'Schulter']);
const KURZ = { 'In der Hand': 'Hand', Oberkörper: 'Körper', 'Arme & Hände': 'Arme', 'Beine & Füße': 'Beine', Spaßteile: 'Spaß' };
const REITER = [
  { value: 'blob', label: 'Blob' },
  ...GRUPPEN.filter((g) => !g.nurAdmin && !OHNE_GRUPPEN.has(g.name) && g.name !== 'In der Hand').map((g) => ({ value: g.name, label: KURZ[g.name] || g.name })),
  { value: 'In der Hand', label: 'Hand' },
];
/** Dieselbe Marke wie in Partykeller/Keller.jsx: wer Hut, Outfit oder Accessoire selbst wählt, trägt sie auch im Keller. */
const BLOB_SACHEN = 'partykeller.blobSachen';

/** Eine Zeile „Titel ‹ Name ›“ für Gesicht, Muster, Hut, Outfit, Accessoire des Blobs. */
function Reihe({ titel, namen, wert, erlaubt = null, onWert }) {
  const liste = erlaubt || namen.map((_, i) => i);
  const pos = Math.max(0, liste.indexOf(wert));
  const schritt = (d) => onWert(liste[(pos + d + liste.length) % liste.length]);
  const knopf = 'flex h-9 w-9 items-center justify-center rounded-md border border-line text-white/70 transition-colors hover:border-accent hover:text-white';
  return (
    <div className="flex items-center gap-2">
      <span className="w-24 shrink-0 text-sm text-white/60">{titel}</span>
      <button type="button" className={knopf} onClick={() => schritt(-1)} aria-label={`${titel}: zurück`}><ChevronLeft size={18} /></button>
      <span className="min-w-0 flex-1 truncate text-center text-sm font-semibold">{namen[wert] ?? namen[0]}</span>
      <button type="button" className={knopf} onClick={() => schritt(1)} aria-label={`${titel}: weiter`}><ChevronRight size={18} /></button>
    </div>
  );
}

export default function BlobTanzPage() {
  const { user } = useContext(TwitchAuthContext);
  const { konto } = useKonto();
  const canvasRef = useRef(null);
  const previewRef = useRef(null);
  const [skin, setSkin] = useState(() => normalizeSkin(loadPrefs().skin, 0));
  const [partyPrefs, setPartyPrefs] = useState(ladePartyPrefs);
  const [reiter, setReiter] = useState('blob');
  const [auswahl, setAuswahl] = useState(null); // { platz, nr }: ein gesperrtes Stück, zur Probe in der Vorschau
  const [dance, setDance] = useState('handsup');
  const [loading, setLoading] = useState(true);
  const [geladenOk, setGeladenOk] = useState(true);
  const [vip, setVip] = useState({ aktiv: false, monate: 0 });
  const webgl = useMemo(() => hasWebGL(), []);
  const besitz = useLadenBesitz('partykeller');
  const besitzBlob = useLadenBesitz('worldflip');

  useEffect(() => { document.title = 'Dein Blob für die Tanzfläche — vnmvalentin'; }, []);

  // Stand vom Konto übernommen (Anmeldung, anderes Gerät): Anzeige neu lesen
  partykellerKonto.useAnbindung(() => {
    setSkin(normalizeSkin(loadPrefs().skin, 0));
    setPartyPrefs(ladePartyPrefs());
  });

  // VIP-Pass und Treue-Monate hängen an der Twitch-Anmeldung
  useEffect(() => {
    if (!user) { setVip({ aktiv: false, monate: 0 }); return undefined; }
    let lebt = true;
    getBillingStatus()
      .then((s) => { if (lebt) setVip({ aktiv: !!s?.vip?.active, monate: Number(s?.vipMonate) || 0 }); })
      .catch(() => {});
    return () => { lebt = false; };
  }, [user]);

  // 3D-Vorschau (three.js erst hier laden)
  useEffect(() => {
    if (!webgl) { setLoading(false); return undefined; }
    let weg = false;
    import('./blobPreview').then(({ createBlobPreview }) => {
      if (weg || !canvasRef.current) return;
      const p = createBlobPreview(canvasRef.current);
      previewRef.current = p;
      p.setLook({ skin, teile: partyPrefs.teile });
      p.setDance(dance);
      p.ready.then((ok) => { if (!weg) { setGeladenOk(ok); setLoading(false); } });
    });
    return () => { weg = true; previewRef.current?.dispose(); previewRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webgl]);

  const teileKey = JSON.stringify(partyPrefs.teile);
  const skinKey = JSON.stringify(skin);
  const probeKey = auswahl ? `${auswahl.platz}:${auswahl.nr}` : '';
  useEffect(() => {
    const teile = auswahl ? { ...partyPrefs.teile, [auswahl.platz]: auswahl.nr } : partyPrefs.teile;
    previewRef.current?.setLook({ skin, teile });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teileKey, skinKey, probeKey]);
  useEffect(() => { previewRef.current?.setDance(dance); }, [dance]);

  const stand = (platz, nr) => stueckStand(platz, nr, { besitz, vip: vip.aktiv, admin: false, monate: vip.monate });
  // Andenken an Einsätze und Sachen, die es nur an ihrem Ort im Partykeller gibt, stehen hier nicht zur Wahl
  const zeigen = (platz, nr) => !ersetzt(platz, nr) && !versteckt(platz, nr, null) && !vomOrt(platz, nr);
  const darf = (platz, nr) => zeigen(platz, nr) && stand(platz, nr).art === 'frei';

  const setzeTeile = (teile) => {
    setAuswahl(null);
    // (wer etwas in die Hand nimmt, legt die Leuchtstäbe weg — wie in der Umkleide des Partykellers)
    const neu = { ...ladePartyPrefs(), teile, ...(teile.ding ? { stab: 0 } : {}) };
    speicherePartyPrefs(neu);
    setPartyPrefs(ladePartyPrefs());
    merkeAussehen();
  };
  const klick = (platz, nr) => {
    if (!nr || darf(platz, nr)) setzeTeile({ ...partyPrefs.teile, [platz]: nr });
    else setAuswahl({ platz, nr });
  };
  const setzeBlob = (teil) => {
    const p = loadPrefs();
    const neu = normalizeSkin({ ...p.skin, ...teil }, 0);
    savePrefs({ ...p, skin: neu });
    if (teil.h !== undefined || teil.o !== undefined || teil.a !== undefined) {
      try { localStorage.setItem(BLOB_SACHEN, '1'); } catch { /* privates Fenster */ }
    }
    setSkin(neu);
    merkeAussehen();
  };
  const zufall = () => setzeTeile(zufallsOutfit(partyPrefs.teile, darf));

  const gruppe = GRUPPEN.find((g) => g.name === reiter);
  const plaetze = gruppe ? gruppe.plaetze.filter(([platz]) => !NIE_IM_STREAM.includes(platz)) : [];
  const sel = auswahl ? { ...auswahl, name: TEILE[auswahl.platz]?.[auswahl.nr - 1] || '', ...stand(auswahl.platz, auswahl.nr) } : null;
  const muster = waehlbareMuster(besitzBlob);

  const kachel = (an, zu, gewaehlt) => `relative flex min-h-11 flex-col items-start justify-center gap-0.5 rounded-md border px-3 py-1.5 text-left text-sm transition-colors ${
    an ? 'border-accent bg-accent/15 text-white' : gewaehlt ? 'border-white/70 text-white' : zu ? 'border-line text-white/50 hover:text-white/80' : 'border-line text-white/80 hover:border-accent hover:text-white'}`;

  return (
    <Page width="wide">
      <PageHeader
        title="Dein Blob für die Tanzfläche"
        description="Schreibst du in meinem Stream in den Chat, läuft dein Blob auf die Tanzfläche, sitzt im Abspann im Kino und wohnt in der Pause auf dem Planeten. Hier ziehst du ihn an — es ist derselbe Blob wie im Partykeller, mit denselben Sachen."
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        {/* Vorschau */}
        <Card className="self-start p-4 lg:sticky lg:top-24">
          <div className="relative mx-auto aspect-[3/4] w-full max-w-[420px]">
            {webgl ? (
              <canvas ref={canvasRef} data-blob-vorschau className="absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing" />
            ) : (
              <p className="absolute inset-0 flex items-center justify-center text-center text-sm text-white/60">Die Vorschau braucht WebGL. Deine Auswahl wird trotzdem gemerkt.</p>
            )}
            {loading && webgl && <p className="absolute inset-0 flex items-center justify-center text-sm text-white/50">Blob wird geladen …</p>}
            {!loading && webgl && !geladenOk && <p className="absolute inset-0 flex items-center justify-center text-center text-sm text-white/60">Die Bewegungen konnten nicht geladen werden. Lade die Seite neu.</p>}
            {sel && <p className="absolute left-2 top-2 rounded-md border border-line bg-surface px-2 py-1 text-xs text-white/80">Zur Probe: {sel.name}</p>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {PREVIEW_DANCES.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={dance === d.id}
                onClick={() => setDance(d.id)}
                className={`rounded-md border px-2.5 py-1 text-sm transition-colors ${dance === d.id ? 'border-accent bg-accent/15 text-white' : 'border-line text-white/60 hover:text-white'}`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => previewRef.current?.resetView()}>Von vorn</Button>
            <Button variant="secondary" size="sm" icon={Dices} onClick={zufall}>Zufall</Button>
          </div>
          <p className="mt-3 text-xs text-white/55">Gedrückt halten und ziehen dreht den Blob.</p>
        </Card>

        {/* Auswahl */}
        <div className="min-w-0">
          <Tabs items={REITER} value={reiter} onChange={(v) => { setReiter(v); setAuswahl(null); }} label="Körperstellen" />

          <div className="mt-4 space-y-5">
            {reiter === 'blob' && (
              <Card className="space-y-3 p-4">
                <div>
                  <p className="mb-2 text-sm text-white/60">Farbe</p>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Farbe">
                    {SKIN_COLORS.map((c, i) => [c, i]).filter(([, i]) => farbeErlaubt(i, besitzBlob)).map(([c, i]) => (
                      <button
                        key={c.name}
                        type="button"
                        role="radio"
                        aria-checked={skin.c === i}
                        aria-label={c.name}
                        title={c.name}
                        onClick={() => setzeBlob({ c: i })}
                        className={`h-9 w-9 rounded-md border-2 transition-colors ${skin.c === i ? 'border-white' : 'border-transparent hover:border-white/50'}`}
                        style={{ background: c.css || c.hex }}
                      />
                    ))}
                  </div>
                </div>
                <Reihe titel="Gesicht" namen={SKIN_FACES} wert={skin.f} onWert={(f) => setzeBlob({ f })} />
                {muster.length > 1 && <Reihe titel="Muster" namen={SKIN_MUSTER} wert={skin.m || 0} erlaubt={muster} onWert={(m) => setzeBlob({ m })} />}
                <Reihe titel="Hut" namen={SKIN_HATS} wert={skin.h || 0} erlaubt={waehlbareHuete(besitzBlob)} onWert={(h) => setzeBlob({ h })} />
                <Reihe titel="Outfit" namen={SKIN_OUTFITS} wert={skin.o || 0} erlaubt={waehlbareOutfits(besitzBlob)} onWert={(o) => setzeBlob({ o })} />
                <Reihe titel="Accessoire" namen={SKIN_ACCESSOIRES} wert={skin.a || 0} erlaubt={waehlbareAccessoires(besitzBlob)} onWert={(a) => setzeBlob({ a })} />
                <p className="text-xs text-white/55">Muster und weitere Hüte, Outfits und Accessoires für den Blob gibt es im <Link to="/laden#designs-worldflip" className="text-accent-soft underline underline-offset-2">Laden</Link>.</p>
              </Card>
            )}

            {plaetze.map(([platz, label]) => (
              <section key={platz}>
                <h2 className="mb-2 font-display text-base font-bold">{label}</h2>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4" role="radiogroup" aria-label={label}>
                  <button type="button" role="radio" aria-checked={!partyPrefs.teile[platz]} className={kachel(!partyPrefs.teile[platz], false, false)} onClick={() => klick(platz, 0)}>
                    <span>Nichts</span>
                  </button>
                  {(TEILE[platz] || []).map((name, i) => {
                    const nr = i + 1;
                    if (!zeigen(platz, nr)) return null;
                    const st = stand(platz, nr);
                    const an = partyPrefs.teile[platz] === nr;
                    const gewaehlt = auswahl?.platz === platz && auswahl?.nr === nr;
                    return (
                      <button key={name} type="button" role="radio" aria-checked={an} data-zu={st.art !== 'frei' ? '1' : undefined} className={kachel(an, st.art !== 'frei', gewaehlt)} onClick={() => klick(platz, nr)}>
                        <span className="flex items-center gap-1.5">
                          {platz === 'haarfarbe' && <i className="inline-block h-3 w-3 rounded-full" style={{ background: HAAR_FARBEN[nr - 1] }} aria-hidden="true" />}
                          <span>{name}</span>
                          {an && <Check size={14} className="text-accent" aria-hidden="true" />}
                        </span>
                        {st.art === 'kaufen' && <small className="flex items-center gap-1 text-xs text-white/55"><Lock size={12} aria-hidden="true" /><span>{st.vip && vip.aktiv ? 'VIP' : kkText(st.preis)}</span></small>}
                        {st.art === 'vip' && <small className="flex items-center gap-1 text-xs text-white/55"><Gem size={12} aria-hidden="true" /><span>VIP-Pass</span></small>}
                        {st.art === 'treue' && <small className="flex items-center gap-1 text-xs text-white/55"><Gem size={12} aria-hidden="true" /><span>ab Monat {st.ab}</span></small>}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}

            {reiter === 'Spaßteile' && (
              <p className="text-sm text-white/60">Brust, „Unten“, Kostüm und Flitzer stehen hier nicht: Die zeige ich im Stream bei niemandem. Im Partykeller wählst du sie in der Umkleide.</p>
            )}

            {/* Weg zu einem gesperrten Stück */}
            {sel && (
              <Card className="flex flex-wrap items-center gap-3 p-4" data-weg>
                <p className="min-w-0 flex-1 text-sm text-white/80">
                  <b className="font-semibold text-white">{sel.name}</b>{' — '}
                  {sel.art === 'kaufen' && (sel.saisonZu
                    ? 'gibt es nur zu seiner Jahreszeit im Laden.'
                    : `kostet ${kkText(sel.preis)}${sel.cent ? ` oder ${(sel.cent / 100).toFixed(2).replace('.', ',')} €` : ''}${sel.vip ? ' und ist im VIP-Pass enthalten' : ''}.`)}
                  {sel.art === 'vip' && 'gehört zum VIP-Pass des Partykellers.'}
                  {sel.art === 'treue' && `bekommst du ab dem ${sel.ab}. Monat mit VIP-Pass. Kaufen kann man es nicht.`}
                  {' '}In der Vorschau trägst du es zur Probe; gemerkt wird es erst, wenn es dir gehört.
                </p>
                {sel.art === 'kaufen' && !sel.saisonZu && <Button to="/laden#designs-partykeller" size="sm">Zum Laden</Button>}
                {(sel.art === 'vip' || sel.art === 'treue') && <Button to="/laden#vip" size="sm">Zum VIP-Pass</Button>}
                <Button variant="ghost" size="sm" onClick={() => setAuswahl(null)}>Schließen</Button>
              </Card>
            )}
          </div>

          {/* Wo es gespeichert ist */}
          <Card className="mt-6 p-4" data-konto>
            {user ? (
              <p className="text-sm text-white/80">
                <span className="mr-1.5 inline-flex align-[-2px] text-accent"><Check size={16} aria-hidden="true" /></span>
                <span>Gespeichert an deinem Konto. Jede Änderung gilt sofort — im Stream siehst du sie spätestens eine Minute später, im Partykeller beim nächsten Betreten.</span>
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <p className="min-w-0 flex-1 text-sm text-white/80">
                  {konto
                    ? 'Dein Konto ist nicht mit Twitch verbunden. Der Stream erkennt dich an deinem Twitch-Namen im Chat — ohne Twitch tanzt dort ein Zufalls-Blob für dich.'
                    : 'Deine Auswahl liegt bisher nur in diesem Browser. Der Stream erkennt dich an deinem Twitch-Namen im Chat: Melde dich mit Twitch an, dann tanzt genau dieser Blob.'}
                </p>
                <TwitchLoginButton size="sm" />
              </div>
            )}
          </Card>
        </div>
      </div>
    </Page>
  );
}
