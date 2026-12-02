// CardsPage.jsx — /clash/karten (alle Karten als Raster oder Tabelle; Reiter „Evolutionen“ und „Helden“ mit Nutzung und
// Siegquote der jeweiligen Form; Auswertung wahlweise nur aus den Top 100 / 200 / 500; Filter nach Art, Seltenheit und
// Nutzung, Sortierung auf- oder absteigend) und /clash/karten/:id (eine Karte: Formen, Eigenschaften, Kampfwerte, Rolle in
// den Decks der Besten, Karte gegen Karte, passende Kartenspiele).
// Kampfwerte: data/cardStats.json (Wiki, Turnierniveau). Nutzung/Siegquote: Meta-Schnappschuss (/api/clash/scout/meta).
// Karte gegen Karte und — bei einer Win-Condition — ihr Deck-Typ gegen andere Typen: /api/clash/scout/matchups/card/:id
// (45 Tage Verlauf, Backend scoutMatchups.js).
import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { ALL_CARDS, cardImageUrl } from '../data/cards';
import { ELIXIR_COST } from '../data/cardElixir';
import { CARD_ATTRS, bingoAttrLabel } from '../data/bingoAttributes';
import { DUEL_STATS, STATS, STATS_FETCHED_ISO, fmtDate as fmtIso } from '../clash/quizData';
import { pick } from '../clash/clashI18n';
import { SITE_URL } from '../constants';
import { CrBattle, CrCards, CrCrown, CrElixir, CrSearch, CrSkull, CrSword } from '../ui/CrIcons';
import searchImg from '../../../assets/clashRoyale/ui/search.webp';
import swordImg from '../../../assets/clashRoyale/ui/sword.webp';
import scrollImg from '../../../assets/clashRoyale/ui/icon_daily_task_scroll_opened.webp';
import cardsImg from '../../../assets/clashRoyale/ui/cards.webp';
import bannerArt from '../../../assets/clashRoyale/bg/battle_healer.webp';
import ScoutFrame from './ScoutFrame';
import { Banner, Bar, CardArt, DeckLine, Panel, ScoutCard, Seg, SortControl, Stat, TowerIcon } from './parts';
import { useScout } from './scoutApi';
import { fmtNum, fmtPct, useScoutText } from './scoutI18n';
import { CARD_BY_ID, cardType, localCard, sortBy } from './scoutUtil';
import { CardRecords, TypeRows } from './matchupParts';
import { useMuSource } from './matchupUtil';

const RARITIES = ['Common', 'Rare', 'Epic', 'Legendary', 'Champion'];
const RARITY_ORDER = Object.fromEntries(RARITIES.map((r, i) => [r, i]));
// Eigenschaften, die auf der Kartenseite als Marken erscheinen (Kosten, Seltenheit und Art stehen schon woanders)
const SHOWN_ATTR = /^(move_|range_|target_|splash|swarm|single|speed_)/;
const GOOD = '#7ee79a';
const BAD = '#ff8f91';

// Auswertung nur aus den Kämpfen der Top N (wie in der Rangliste); 1000 = alles Gesammelte
const TOPS = ['100', '200', '500', '1000'];
// Reiter der Kartenliste: alle Karten oder nur eine Sonderform — dann zählen Nutzung und Siegquote dieser Form
const TABS = ['all', 'ev1', 'hero'];
const FORM_FIELD = { ev1: 'ev', hero: 'hero' };
const hasForm = (id, form) => cardImageUrl(id, form) !== cardImageUrl(id);

/** @param {string} [top] '100' | '200' | '500' | '1000' — fehlt die Teil-Auswertung noch, ist meta null */
function useMetaCards(top = '1000') {
  const { data } = useScout(top === '1000' ? '/meta' : `/meta?top=${top}`);
  const meta = data?.meta || null;
  const byId = useMemo(() => new Map((meta?.cards || []).filter((c) => c.id).map((c) => [c.id, c])), [meta]);
  return { meta, byId, loaded: !!data };
}

export function CardsPage() {
  const { t, lang, q } = useScoutText();
  const [top, setTop] = useState('1000');
  const [tab, setTab] = useState('all');
  const { meta, byId, loaded } = useMetaCards(top);
  // Zahlen einer Karte im gewählten Reiter: die der Karte insgesamt oder die ihrer Evolution bzw. Heldenform.
  // share = Anteil dieser Form an allen Einsätzen der Karte
  const statOf = (id) => {
    const m = byId.get(id);
    if (!m || tab === 'all') return m;
    const f = m[FORM_FIELD[tab]];
    return f ? { ...f, share: m.uses ? f.uses / m.uses : 0 } : undefined;
  };
  const [type, setType] = useState('all');
  const [rarity, setRarity] = useState('all');
  const [minUsage, setMinUsage] = useState('0');
  const [view, setView] = useState('grid');
  const [sort, setSort] = useState({ by: 'rarity', dir: 'asc' });
  const [text, setText] = useState('');

  // Turmtruppen: alle aus dem Kartenkatalog des Spiels, dazu Nutzung und Siegquote aus der Auswertung (meistgespielte zuerst)
  const { data: catalog } = useScout('/catalog');
  const towers = useMemo(() => {
    const stats = new Map((meta?.towers || []).map((c) => [c.name, c]));
    const known = (catalog?.towers || []).map((c) => ({ name: c.name, icon: c.icon, ...stats.get(c.name) }));
    const rest = (meta?.towers || []).filter((c) => !known.some((k) => k.name === c.name));
    return [...known, ...rest].sort((a, b) => (b.uses || 0) - (a.uses || 0));
  }, [catalog, meta]);

  const list = useMemo(() => {
    const needle = text.trim().toLowerCase();
    const min = Number(minUsage) / 100;
    const filtered = ALL_CARDS.filter((c) => (tab === 'all' || hasForm(c.id, tab))
      && (type === 'all' || cardType(c.id) === type)
      && (rarity === 'all' || c.rarity === rarity)
      && (!min || (statOf(c.id)?.usage ?? 0) >= min)
      && (!needle || c.name.toLowerCase().includes(needle)));
    const value = {
      name: (c) => c.name,
      elixir: (c) => ELIXIR_COST[c.id] ?? 99,
      // Wie im Spiel: innerhalb einer Seltenheit nach Elixier, billigste zuerst — in beide Sortierrichtungen
      // (Seltenheit × 100, die Kosten mit dem Vorzeichen der Richtung dazu), danach erst der Name
      rarity: (c) => (RARITY_ORDER[c.rarity] ?? -1) * 100 + (sort.dir === 'asc' ? 1 : -1) * (ELIXIR_COST[c.id] ?? 50),
      usage: (c) => statOf(c.id)?.usage ?? -1,
      winRate: (c) => statOf(c.id)?.winRate ?? -1,
    }[sort.by];
    return sortBy(filtered, value, sort.dir);
  }, [type, rarity, minUsage, sort, text, byId, tab]); // eslint-disable-line react-hooks/exhaustive-deps

  // Namen sortiert man von A bis Z, Zahlen meist von oben — beim Wechsel der Spalte die passende Richtung vorgeben
  const pickSort = (by, dir) => setSort((prev) => (by !== prev.by ? { by, dir: by === 'name' || by === 'elixir' ? 'asc' : 'desc' } : { by, dir }));
  const head = (id, label, cls = '') => (
    <th className={cls} aria-sort={sort.by === id ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
      <button type="button" onClick={() => pickSort(id, sort.by === id ? (sort.dir === 'asc' ? 'desc' : 'asc') : undefined)}>
        {label}{sort.by === id && (sort.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
      </button>
    </th>
  );
  // Bei Evolutionen und Helden geht es um die Häufigkeit: meistgespielte zuerst, sobald es Zahlen gibt
  const pickTab = (id) => { setTab(id); if (id !== 'all' && meta) setSort({ by: 'usage', dir: 'desc' }); };
  const peak = Math.max(0.01, ...list.map((c) => statOf(c.id)?.usage ?? 0));
  // Reiter „Evolutionen“ und „Helden“: die Karte im Bild dieser Form
  const shown = (id) => (tab === 'all' ? localCard(id) : { ...localCard(id), variant: tab });
  const sortOptions = [
    { id: 'name', label: t.sortName }, { id: 'elixir', label: t.sortElixir }, { id: 'rarity', label: t.sortRarity },
    ...(meta ? [{ id: 'usage', label: t.sortUsage }, { id: 'winRate', label: t.sortWinRate }] : []),
  ];

  return (
    <ScoutFrame seo={{ title: t.cardsTitle, description: t.cardsSeo, path: '/clash/karten' }}>
      <Banner art={bannerArt} badge={<img src={cardsImg} alt="" />} title={t.cardsTitle} sub={t.cardsSub} />
      <Panel className="mt-4">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <Seg label={t.cardsTitle} value={tab} onChange={pickTab} options={TABS.map((id) => ({ id, label: t.cardTabs[id] }))} />
          <span className="crs-topseg">
            <span className="crs-topseg-label" aria-hidden="true">Top</span>
            <Seg label="Top" value={top} onChange={setTop} options={TOPS.map((id) => ({ id, label: fmtNum(Number(id), lang) }))} />
          </span>
        </div>
        {tab !== 'all' && <p className="text-sm crs-muted mb-3">{t.formsSub[tab]}</p>}
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <select className="crs-select" value={type} onChange={(e) => setType(e.target.value)} aria-label={t.cardType}>
            {['all', 'troop', 'spell', 'building'].map((id) => <option key={id} value={id}>{id === 'all' ? `${t.cardType}: ${t.filterAll}` : t.types[id]}</option>)}
          </select>
          <select className="crs-select" value={rarity} onChange={(e) => setRarity(e.target.value)} aria-label={t.sortRarity}>
            <option value="all">{t.sortRarity}: {t.filterAll}</option>
            {RARITIES.map((r) => <option key={r} value={r}>{t.rarity[r]}</option>)}
          </select>
          {meta && (
            <select className="crs-select" value={minUsage} onChange={(e) => setMinUsage(e.target.value)} aria-label={t.usage}>
              <option value="0">{t.usage}: {t.filterAll}</option>
              {[1, 5, 10, 20].map((p) => <option key={p} value={p}>{t.usageFrom(p)}</option>)}
            </select>
          )}
          <div className="flex-1" />
          <div className="relative w-full sm:w-52">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"><CrSearch size={18} /></span>
            <input type="text" className="cr-input h-10 pl-9 pr-3 text-sm" placeholder={t.cardSearchPh} aria-label={t.cardSearchPh}
              value={text} onChange={(e) => setText(e.target.value)} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <Seg label={t.view} value={view} onChange={setView} options={[{ id: 'grid', label: t.viewGrid }, { id: 'table', label: t.viewTable }]} />
          <SortControl options={sortOptions} value={sort.by} dir={sort.dir} onChange={pickSort} />
          <span className="text-sm crs-muted crs-num">{t.cardsN(list.length)}</span>
        </div>
        {!meta && loaded && <p className="text-xs crs-muted mb-3">{top === '1000' ? t.noMetaYet : t.tierNotYet}</p>}

        {view === 'grid' ? (
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-x-3 gap-y-4">
            {list.map((c) => {
              const m = statOf(c.id);
              return (
                <ScoutCard key={c.id} card={shown(c.id)} link level={false}>
                  <span className="block mt-1 text-center text-[13px] font-semibold leading-tight text-white">{c.name}</span>
                  {/* Nur die zwei wichtigen Werte: Nutzung und Siegquote (Elixier steht in der Tabellenansicht) */}
                  {meta && (
                    <span className="flex items-center justify-center gap-1 text-[11.5px] crs-muted crs-num">
                      {m ? <>
                        <span title={t.usage}>{fmtPct(m.usage, lang)}</span> · <span title={t.winRate} style={{ color: m.winRate >= 0.5 ? GOOD : BAD }}>{fmtPct(m.winRate, lang)}</span>
                      </> : '–'}
                    </span>
                  )}
                  {/* Sonderform: welcher Teil der Einsätze dieser Karte in dieser Form lief */}
                  {meta && m && tab !== 'all' && <span className="block text-center text-xs crs-muted crs-num">{t.formShare(fmtPct(m.share, lang))}</span>}
                </ScoutCard>
              );
            })}
          </div>
        ) : (
          <div className="crs-scroll-x">
            <table className="crs-table">
              <thead>
                <tr>
                  {head('name', t.colCard)}
                  {head('elixir', t.sortElixir, 'num')}
                  {head('rarity', t.sortRarity)}
                  {head('usage', t.usage)}
                  {head('winRate', t.winRate, 'num')}
                </tr>
              </thead>
              <tbody>
                {list.map((c) => {
                  const m = statOf(c.id);
                  return (
                    <tr key={c.id}>
                      <td className="name">
                        <Link to={`/clash/karten/${c.id}${q}`} className="crs-link inline-flex items-center gap-3">
                          <span className="w-9 shrink-0 crs-card"><span className="crs-card-art block"><CardArt card={{ id: c.id, variant: tab === 'all' ? undefined : tab }} /></span></span>
                          {c.name}
                        </Link>
                      </td>
                      <td className="num"><span className="inline-flex items-center gap-1"><CrElixir size={14} />{ELIXIR_COST[c.id] ?? '–'}</span></td>
                      <td>{t.rarity[c.rarity] || c.rarity}</td>
                      <td className="w-[34%]">
                        {m ? (
                          <span className="flex items-center gap-3">
                            <Bar value={m.usage / peak} className="flex-1" />
                            <span className="w-12 text-right font-cr text-white crs-num">{fmtPct(m.usage, lang)}</span>
                          </span>
                        ) : '–'}
                      </td>
                      <td className="num font-cr" style={m ? { color: m.winRate >= 0.5 ? GOOD : BAD } : undefined}>{m ? fmtPct(m.winRate, lang) : '–'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!list.length && <p className="crs-empty">{t.nothingHere}</p>}
      </Panel>

      {/* Turmtruppen: gehören zum Deck, haben aber keine eigene Kartenseite — ein Klick zeigt die Decks, die sie spielen */}
      {tab === 'all' && towers.length > 0 && (
        <Panel className="mt-4" title={t.towerTroops} icon={<TowerIcon size={28} />}>
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-x-3 gap-y-4">
            {towers.map((c) => (
              <Link key={c.name} to={`/clash/decks?${new URLSearchParams({ turm: c.name, ...(lang === 'en' ? { lang: 'en' } : null) })}`} className="crs-card crs-cardlink" title={t.decksWithShort}>
                <span className="crs-card-art block"><CardArt card={{ name: c.name, icon: c.icon }} /></span>
                <span className="block mt-1 text-center text-[13px] font-semibold leading-tight text-white">{c.name}</span>
                {meta && (
                  <span className="flex items-center justify-center gap-1 text-[11.5px] crs-muted crs-num">
                    {c.uses ? <>
                      <span title={t.usage}>{fmtPct(c.usage, lang)}</span> · <span title={t.winRate} style={{ color: c.winRate >= 0.5 ? GOOD : BAD }}>{fmtPct(c.winRate, lang)}</span>
                    </> : '–'}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </Panel>
      )}
    </ScoutFrame>
  );
}

export function CardDetailPage() {
  const { id } = useParams();
  const { t, lang, q } = useScoutText();
  const { meta, byId } = useMetaCards();
  const [form, setForm] = useState('base');
  const card = CARD_BY_ID[id];

  // Welche Karten stehen in den Decks der Besten am häufigsten daneben, und welche Decks enthalten sie
  const { partners, decks } = useMemo(() => {
    if (!meta?.decks || !card) return { partners: [], decks: [] };
    const withCard = meta.decks.filter((d) => d.cards.some((c) => c.id === card.id));
    const count = new Map();
    for (const d of withCard) for (const c of d.cards) if (c.id && c.id !== card.id) count.set(c.id, (count.get(c.id) || 0) + d.uses);
    return {
      partners: [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([cid]) => localCard(cid)).filter(Boolean),
      decks: withCard.slice(0, 4),
    };
  }, [meta, card]);
  // Matchups (45 Tage): fehlt die Auswertung noch, bleiben die beiden Flächen einfach weg
  const { data: muRes } = useScout(card ? `/matchups/card/${card.id}` : null);
  const mu = muRes?.matchups || null;
  const muSource = useMuSource();

  if (!card) {
    return (
      <ScoutFrame seo={{ title: t.cardsTitle, description: t.cardsSeo, path: '/clash/karten', noindex: true }}>
        <Panel className="text-center">
          <p className="crs-title text-xl mb-3">{t.cardUnknown}</p>
          <Link to={`/clash/karten${q}`} className="cr-arcade-btn cr-arcade-btn--sm cr-arcade-btn--blue">{t.cardsTitle}</Link>
        </Panel>
      </ScoutFrame>
    );
  }

  const base = cardImageUrl(card.id);
  const forms = ['base', 'ev1', 'hero'].filter((f) => f === 'base' || cardImageUrl(card.id, f) !== base);
  const shownForm = forms.includes(form) ? form : 'base';
  const stats = STATS[card.id];
  const m = byId.get(card.id);
  const attrs = (CARD_ATTRS[card.id] || []).filter((a) => SHOWN_ATTR.test(a));
  const type = cardType(card.id);
  const games = [
    { to: `/clash/zoom${q}`, img: searchImg, label: t.gameZoom },
    { to: `/clash/stats-duell${q}`, img: swordImg, label: t.gameDuel },
    { to: `/clash/wordle${q}`, img: scrollImg, label: t.gameWordle },
  ];
  // Suchtreffer: eigener Titel und eigene Beschreibung je Karte (sonst hätten 120 Seiten denselben Text) und der Pfad
  // Stats › Karten › Karte als Brotkrumen unter dem Treffer. Die Seiten werden vorgerendert (Frontend/prerender.js).
  const facts = [typeof ELIXIR_COST[card.id] === 'number' ? t.elixirN(ELIXIR_COST[card.id]) : null, t.rarity[card.rarity] || card.rarity]
    .filter(Boolean).join(', ');
  const langQ = lang === 'en' ? '?lang=en' : '';
  const crumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t.crumbStats, item: `${SITE_URL}/clash${langQ}` },
      { '@type': 'ListItem', position: 2, name: t.cardsTitle, item: `${SITE_URL}/clash/karten${langQ}` },
      { '@type': 'ListItem', position: 3, name: card.name, item: `${SITE_URL}/clash/karten/${card.id}${langQ}` },
    ],
  };

  return (
    <ScoutFrame seo={{ title: t.cardSeoTitle(card.name), description: t.cardSeo(card.name, facts), path: `/clash/karten/${card.id}`, jsonLd: crumbs }}>
      <div className="grid lg:grid-cols-[300px_minmax(0,1fr)] gap-4 items-start">
        {/* sticky am Hüllelement: die Fläche selbst ist position: relative (.cr-arcade-panel) */}
        <div className="lg:sticky lg:top-4">
          <Panel className="flex flex-col items-center cr-anim-rise">
            <div className="w-48 crs-card"><span className="crs-card-art block"><CardArt card={{ id: card.id, name: card.name, variant: shownForm === 'base' ? undefined : shownForm }} /></span></div>
            {forms.length > 1 && (
              <Seg className="mt-4" label={card.name} value={shownForm} onChange={setForm} options={forms.map((f) => ({ id: f, label: t.forms[f] }))} />
            )}
            <h1 className="crs-title text-3xl text-center mt-4">{card.name}</h1>
            <div className="flex flex-wrap justify-center gap-2 mt-3">
              <span className="crs-tagchip"><CrElixir size={15} /> {ELIXIR_COST[card.id] ?? '–'}</span>
              <span className="crs-tagchip">{t.rarity[card.rarity] || card.rarity}</span>
              {type && <span className="crs-tagchip">{t.types[type]}</span>}
            </div>
            {attrs.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5 mt-3">
                {attrs.map((a) => <span key={a} className="crs-role">{bingoAttrLabel(a, lang)}</span>)}
              </div>
            )}
            <Link to={`/clash/decks?karten=${card.id}${lang === 'en' ? '&lang=en' : ''}`} className="cr-arcade-btn cr-arcade-btn--sm cr-arcade-btn--blue mt-4">{t.decksWithShort}</Link>
          </Panel>
        </div>

        <div className="flex flex-col gap-4 min-w-0">
          <Panel title={t.usageTop} icon={<CrCrown size={28} />}>
            {m ? (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-[110px_minmax(0,1fr)_56px] items-center gap-3 text-sm">
                  <span className="font-semibold text-white">{t.usage}</span>
                  <Bar value={m.usage} />
                  <span className="font-cr text-base text-white text-right crs-num">{fmtPct(m.usage, lang)}</span>
                </div>
                <div className="grid grid-cols-[110px_minmax(0,1fr)_56px] items-center gap-3 text-sm">
                  <span className="font-semibold text-white">{t.winRate}</span>
                  <Bar value={m.winRate} color={m.winRate >= 0.5 ? '#4fd36d' : '#ff6b6d'} />
                  <span className="font-cr text-base text-white text-right crs-num">{fmtPct(m.winRate, lang)}</span>
                </div>
                {m.special > 0 && <p className="text-xs crs-muted">{t.playedSpecial(fmtPct(m.special, lang))}</p>}
              </div>
            ) : <p className="text-sm crs-muted">{meta ? t.notInMeta : t.noMetaYet}</p>}
          </Panel>

          {mu && (
            <Panel title={t.muCardTitle} sub={t.muCardSub(card.name)} icon={<CrBattle size={28} />}>
              {mu.hard.length || mu.easy.length ? (
                <div className="grid md:grid-cols-2 gap-x-8 gap-y-5">
                  <CardRecords title={t.vsCardsHard} icon={<CrSkull size={20} />} list={mu.hard} tone="hard" />
                  <CardRecords title={t.vsCardsEasy} icon={<CrCrown size={20} />} list={mu.easy} tone="easy" />
                </div>
              ) : <p className="crs-empty">{t.muCardNone}</p>}
              <p className="text-xs crs-muted mt-4">{muSource(mu)}</p>
            </Panel>
          )}

          {mu?.type?.vs?.length > 0 && (
            <Panel title={t.muTypeTitle(card.name)} sub={t.muTypesSub} icon={<CrSword size={28} />}>
              <TypeRows list={mu.type.vs} />
              <p className="text-xs crs-muted mt-4">{muSource(mu, mu.type.n)}</p>
            </Panel>
          )}

          {stats && (
            <Panel title={t.stats} icon={<CrSword size={28} />}>
              <div className="crs-stats crs-stats--3">
                {DUEL_STATS.filter((s) => typeof stats[s.key] === 'number').map((s) => (
                  <Stat key={s.key} label={pick(s.label, lang)} value={s.format(stats[s.key], lang)} sub={stats.of?.[s.key] ? pick(stats.of[s.key], lang) : undefined} />
                ))}
              </div>
              <p className="text-xs crs-muted mt-3">{t.statsNote(fmtIso(STATS_FETCHED_ISO, lang))}</p>
            </Panel>
          )}

          {partners.length > 0 && (
            <Panel title={t.oftenWith} icon={<CrCards size={28} />}>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {partners.map((c) => <ScoutCard key={c.id} card={c} link level={false} />)}
              </div>
            </Panel>
          )}

          {decks.length > 0 && (
            <Panel title={t.decksWith}>
              <div className="flex flex-col gap-2.5">
                {decks.map((d) => (
                  <DeckLine key={d.cards.map((c) => c.id || c.name).join(',')} cards={d.cards} tower={d.tower} level={false}
                    figures={[{ value: fmtPct(d.winRate, lang), label: t.winRate, tone: d.winRate >= 0.5 ? GOOD : BAD }, { value: d.uses, label: t.usesLabel }]}>
                    {t.usedBy(d.players)}
                  </DeckLine>
                ))}
              </div>
            </Panel>
          )}

          <Panel title={t.playWith}>
            <div className="grid sm:grid-cols-3 gap-2">
              {games.map((g) => (
                <Link key={g.to} to={g.to} className="cr-tile-btn px-3 py-2.5">
                  <img src={g.img} alt="" className="h-9 w-9 object-contain shrink-0" draggable={false} />
                  <span className="font-cr text-[1.05rem] text-white">{g.label}</span>
                </Link>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </ScoutFrame>
  );
}
