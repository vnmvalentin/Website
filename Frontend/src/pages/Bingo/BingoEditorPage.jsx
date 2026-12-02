import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { TwitchAuthContext } from "../../components/TwitchAuthContext";
import BingoGrid from "./BingoGrid";
import SEO from "../../components/SEO";
import {
  getSession,
  getThemes,
  kick,
  setSettings,
  setStyle,
  setWords,
  randomize,
  startSession,
  stopSession,
  markCell,
} from "../../utils/bingoApi";
import { Copy, Users, Palette, Type, Trash2, Link as LinkIcon, Hash } from "lucide-react";
import { useLanguage } from "../../i18n/language";
import { BINGO_TEXTS, bingoErrorText } from "./bingoI18n";

// --- HELPERS ---
function normalizeWordsText(text) {
  const lines = String(text || "").split("\n").map((s) => s.trim()).filter(Boolean);
  const out = [];
  const seen = new Set();
  for (const w of lines) {
    const key = w.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(w);
  }
  return out;
}

// Check ob Styles gleich sind
function stylesAreEqual(s1, s2) {
    if (!s1 || !s2) return false;
    return (
        s1.textScale == s2.textScale && 
        s1.cardOpacity == s2.cardOpacity &&
        s1.cardBg === s2.cardBg &&
        s1.textColor === s2.textColor &&
        s1.lineColor === s2.lineColor &&
        s1.lineWidth == s2.lineWidth
    );
}

function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

export default function BingoEditorPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(TwitchAuthContext);
  const { lang } = useLanguage({ supported: BINGO_TEXTS.langs });
  const t = BINGO_TEXTS.dict(lang);

  // Layout State
  const [activeTab, setActiveTab] = useState("words");

  // Fehler vom Server als { err }, übersetzt erst beim Anzeigen
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [me, setMe] = useState(null);

  const refreshNonceRef = useRef(0);
  const themesRef = useRef([]);

  // Style State
  const [localStyle, setLocalStyle] = useState({ 
    textScale: 0.8, cardOpacity: 0.6, cardBg: "#000000",
    textColor: "#ffffff", lineColor: "#ffffff", lineWidth: 2 
  });
  
  const debouncedStyle = useDebounce(localStyle, 500);
  const styleInitialized = useRef(false);

  // Gameplay State
  const [markMode, setMarkMode] = useState("x");
  const [markColor, setMarkColor] = useState("#22c55e");
  
  // Inputs
  const [customName, setCustomName] = useState("");
  const [wordsText, setWordsText] = useState("");

  const [copied, setCopied] = useState("");
  const [busy, setBusy] = useState({ randomize: false, start: false, stop: false, words: false, grid: false });

  // Permissions & Roles
  const isHost = useMemo(() => me?.role === "host", [me]);
  const canEditDesign = !!me?.permissions?.canEditDesign;
  const canEditWords = !!me?.permissions?.canEditWords;
  const canRandomize = !!me?.permissions?.canRandomize;
  const canMark = !!me?.permissions?.canMark;

  const overlayUrl = useMemo(() => {
    if (!me?.overlayKey) return "";
    // ?lang nur für die Meldung „Overlay nicht gefunden“ im OBS-Fenster
    return `${window.location.origin}/bingo/overlay/${me.overlayKey}${lang === "de" ? "" : `?lang=${lang}`}`;
  }, [me?.overlayKey, lang]);

  const markActive = useMemo(() => {
    if (!session) return false;
    return session.mode === "single" || !!session.locked;
  }, [session]);

  const lockWordsAndRandomize = useMemo(() => session?.mode === "group" && !!session?.locked, [session]);
  const lockGridSize = useMemo(() => session?.mode === "group" && !!session?.locked, [session]);

  // Initial Load
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const json = await getThemes();
        if (!alive) return;
        themesRef.current = json.themes || [];
      } catch { /* ignore */ }
    })();
    return () => { alive = false; };
  }, []);

  const initWordEditorFromSession = (sess) => {
    if (!sess) return;
    const themeId = sess.theme?.id || "";
    const themeName = sess.theme?.name || (themeId === "custom" ? "Custom Bingo" : "Bingo");
    setCustomName(themeName);
    let words = Array.isArray(sess.theme?.words) ? sess.theme.words : null;
    if (!words) {
      const th = (themesRef.current || []).find((x) => String(x.id) === String(themeId));
      words = Array.isArray(th?.words) ? th.words : [];
    }
    setWordsText((words || []).join("\n"));
  };

  const load = async (forceInitWords = false) => {
    setError(null);
    try {
      if (!user) { setLoading(false); return; }
      const json = await getSession(sessionId);
      refreshNonceRef.current = json.session?.refreshNonce || 0;
      setSession(json.session);
      setMe(json.me);

      if (!styleInitialized.current && json.session?.style) {
        setLocalStyle(json.session.style);
        styleInitialized.current = true;
      }
      setLoading(false);
      if (forceInitWords) initWordEditorFromSession(json.session);
    } catch (e) {
      setError({ err: e });
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    load(true);
  }, [sessionId, user]);

  // Polling
  useEffect(() => {
    if (!user) return;
    let alive = true;
    const timer = setInterval(async () => {
      try {
        if (document.hidden) return; 
        
        const json = await getSession(sessionId);
        const nonce = json.session?.refreshNonce || 0;
        if (!alive) return;
        if (nonce === refreshNonceRef.current) return;
        
        refreshNonceRef.current = nonce;
        setSession(json.session);
        setMe(json.me);
        
        if (activeTab !== 'design' && json.session?.style) {
             setLocalStyle(json.session.style);
        }

      } catch { /* ignore */ }
    }, 3000); 
    return () => { alive = false; clearInterval(timer); };
  }, [sessionId, user, activeTab]);

  // Sync Style
  useEffect(() => {
    if (!styleInitialized.current) return;
    if (!session) return;
    if (activeTab !== "design") return; // WICHTIG: Nur im Design Tab syncen

    if (!stylesAreEqual(debouncedStyle, session.style)) {
      setStyle(sessionId, debouncedStyle).catch(() => {});
    }
  }, [debouncedStyle, sessionId, session, activeTab]);

  // Actions
  const doCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(""), 900);
    } catch { /* ignore */ }
  };

  const doKick = async (twitchId) => {
    try { await kick(sessionId, twitchId); await load(false); } catch (e) { setError({ err: e }); }
  };

  const doRandomize = async () => {
    setBusy(b => ({ ...b, randomize: true }));
    try { await randomize(sessionId); await load(true); } 
    catch (e) { setError({ err: e }); } finally { setBusy(b => ({ ...b, randomize: false })); }
  };

  const doStart = async () => {
    setBusy(b => ({ ...b, start: true }));
    try { await startSession(sessionId); await load(false); } 
    catch (e) { setError({ err: e }); } finally { setBusy(b => ({ ...b, start: false })); }
  };

  const doStop = async () => {
    setBusy(b => ({ ...b, stop: true }));
    try { await stopSession(sessionId); await load(false); } 
    catch (e) { setError({ err: e }); } finally { setBusy(b => ({ ...b, stop: false })); }
  };

  const doMark = async (idx) => {
    if (!session || !me || !markActive || !canMark) return;
    if (markMode === "none") return;
    const currentCard = me.card || [];
    const cell = currentCard[idx];
    
    let nextMark = "none";
    let nextColor = "";
    if (markMode === "x") nextMark = cell?.mark === "x" ? "none" : "x";
    else if (markMode === "color") {
      nextMark = cell?.mark === "color" ? "none" : "color";
      nextColor = markColor;
    }

    const newCard = [...currentCard];
    newCard[idx] = { ...newCard[idx], mark: nextMark, markColor: nextColor };
    setMe({ ...me, card: newCard });

    try { await markCell(sessionId, idx, nextMark, nextColor); }
    catch (e) { setError({ err: e }); setMe({ ...me, card: currentCard }); }
  };

  const updateLocalStyle = (patch) => setLocalStyle(prev => ({ ...prev, ...patch }));

  // Optimistic Grid Change
  const handleGridChange = async (newSize) => {
    if (newSize === session.gridSize) return;
    const oldSize = session.gridSize;
    const oldCard = me.card;
    const tempSession = { ...session, gridSize: newSize };
    setSession(tempSession);

    const newCount = newSize * newSize;
    const tempCard = Array.from({ length: newCount }, (_, i) => 
        (oldCard && oldCard[i]) ? oldCard[i] : { text: "", mark: "none" }
    );
    setMe(prev => ({ ...prev, card: tempCard }));

    setBusy(b => ({ ...b, grid: true }));
    try {
        await setSettings(sessionId, { gridSize: newSize });
        await load(false);
    } catch (e) {
        setError({ err: e });
        setSession(prev => ({ ...prev, gridSize: oldSize }));
        setMe(prev => ({ ...prev, card: oldCard }));
    } finally {
        setBusy(b => ({ ...b, grid: false }));
    }
  };

  const applyWords = async () => {
    setBusy(b => ({ ...b, words: true }));
    try {
      const words = normalizeWordsText(wordsText);
      await setWords(sessionId, { customName: customName?.trim() || "Custom Bingo", words });
      await load(true);
    } catch (e) { setError({ err: e }); } finally { setBusy(b => ({ ...b, words: false })); }
  };

  if (!user) return <div className="p-10 text-white/50">{t.loginNeeded}</div>;
  if (loading || !session || !me) return <div className="p-10 text-white/40 animate-pulse">{t.loading}</div>;

  const joinLink = session.joinKey ? `${window.location.origin}/Bingo/join/${session.joinKey}${lang === "de" ? "" : `?lang=${lang}`}` : "";
  const joinCode = session.joinKey || "";

  return (
    <div className="page-fade max-w-7xl mx-auto px-4 py-8 text-white">
        <SEO title={t.seoEditTitle} />
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-6 border-b border-white/10">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">{session.theme?.name || "Bingo"}</h1>
          <div className="flex gap-2 text-sm mt-1 text-white/50">
             <span className="uppercase tracking-wider font-semibold text-white/70">{t.modes[session.mode] || session.mode}</span>
             <span>•</span>
             <span className="uppercase">{session.locked ? t.statusRunning : t.statusSetup}</span>
          </div>
        </div>
        <div className="flex gap-3">
             {overlayUrl && (
                <button 
                  onClick={() => doCopy(overlayUrl, "overlay")}
                  className="px-4 py-2 bg-accent/10 hover:bg-accent/20 text-accent-soft border border-accent/30 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                >
                  <Copy size={16} /> {copied === "overlay" ? t.copied : t.browserSource}
                </button>
             )}
             <button onClick={() => navigate("/Bingo")} className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-medium">{t.back}</button>
        </div>
      </div>

      {error && <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-4 text-red-200 mb-6">{bingoErrorText(error.err, lang)}</div>}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: TABS & CONTROLS */}
        <div className="xl:col-span-5 flex flex-col h-full min-h-[500px]">
            {/* Tab Headers */}
            <div className="flex border-b border-white/10 mb-4">
                <button onClick={() => setActiveTab("words")} className={`flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium transition-colors border-b-2 -mb-px ${activeTab === "words" ? "border-accent text-white" : "border-transparent text-white/50 hover:text-white"}`}><Type size={16} /> {t.tabWords}
                </button>
                <button onClick={() => setActiveTab("design")} className={`flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium transition-colors border-b-2 -mb-px ${activeTab === "design" ? "border-accent text-white" : "border-transparent text-white/50 hover:text-white"}`}><Palette size={16} /> {t.tabDesign}
                </button>
                
                {session.mode === "group" && (
                  <button onClick={() => setActiveTab("participants")} className={`flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium transition-colors border-b-2 -mb-px ${activeTab === "participants" ? "border-accent text-white" : "border-transparent text-white/50 hover:text-white"}`}><Users size={16} /> {t.tabParticipants}
                  </button>
                )}
            </div>

            <div className="flex-1 bg-black/30 border border-white/10 rounded-lg p-5 relative overflow-hidden">
                
                {/* 1. WORDS TAB */}
                {activeTab === "words" && (
                    <div className="h-full flex flex-col gap-4">
                        <div>
                            <label className="text-xs text-white/50 uppercase tracking-wider font-bold mb-1.5 block">{t.titleLabel}</label>
                            <input 
                                value={customName} 
                                onChange={e => setCustomName(e.target.value)} 
                                disabled={!canEditWords || lockWordsAndRandomize}
                                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 focus:border-white/30 outline-none" 
                                placeholder={t.titlePlaceholder}
                            />
                        </div>
                        <div className="flex-1 flex flex-col">
                            <label className="text-xs text-white/50 uppercase tracking-wider font-bold mb-1.5 flex justify-between">
                                <span>{t.wordListLabel}</span>
                                <span>{t.wordCount(normalizeWordsText(wordsText).length)}</span>
                            </label>
                            <textarea 
                                className="flex-1 w-full bg-white/5 border border-white/10 rounded-lg p-4 focus:border-white/30 outline-none resize-none text-sm leading-relaxed" 
                                disabled={!canEditWords || lockWordsAndRandomize} 
                                value={wordsText} 
                                onChange={e => setWordsText(e.target.value)}
                                placeholder={t.wordsPlaceholder} 
                            />
                        </div>
                        <button 
                            disabled={!canEditWords || lockWordsAndRandomize || busy.words} 
                            className="w-full py-3 rounded-lg bg-accent text-on-accent font-bold hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors" 
                            onClick={applyWords}
                        >
                            {busy.words ? t.saving : t.saveList}
                        </button>
                        {lockWordsAndRandomize && <div className="text-center text-xs text-white/40">{t.lockedWhileRunning}</div>}
                    </div>
                )}

                {/* 2. DESIGN TAB */}
                {activeTab === "design" && (
                    <div className="h-full overflow-y-auto pr-2 custom-scrollbar space-y-6">
                         
                         {/* Grid Size */}
                         <div>
                             <label className="text-xs text-white/50 uppercase tracking-wider font-bold mb-2 block">{t.gridSize}</label>
                             <div className="grid grid-cols-3 gap-2">
                                 {[3, 4, 5].map(n => (
                                     <button 
                                        key={n}
                                        disabled={!canEditDesign || lockGridSize || busy.grid}
                                        onClick={() => handleGridChange(n)}
                                        className={`py-2 rounded-lg border font-bold text-sm transition-colors ${session.gridSize === n ? "bg-accent text-on-accent border-accent" : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10"}`}
                                     >
                                         {n}x{n}
                                     </button>
                                 ))}
                             </div>
                         </div>

                         {/* Colors */}
                         <div className="space-y-4">
                             <label className="text-xs text-white/50 uppercase tracking-wider font-bold block border-b border-white/5 pb-2">{t.colors}</label>
                             <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs text-white/70 block mb-1">{t.colorText}</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" disabled={!canEditDesign} value={localStyle.textColor || "#ffffff"} onChange={e => updateLocalStyle({ textColor: e.target.value })} className="h-8 w-8 rounded overflow-hidden border-none bg-transparent cursor-pointer" />
                                        <span className="text-xs text-white/40 font-mono">{localStyle.textColor}</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs text-white/70 block mb-1">{t.colorCard}</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" disabled={!canEditDesign} value={localStyle.cardBg || "#000000"} onChange={e => updateLocalStyle({ cardBg: e.target.value })} className="h-8 w-8 rounded overflow-hidden border-none bg-transparent cursor-pointer" />
                                        <span className="text-xs text-white/40 font-mono">{localStyle.cardBg}</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs text-white/70 block mb-1">{t.colorLines}</label>
                                    <div className="flex items-center gap-2">
                                        <input type="color" disabled={!canEditDesign} value={localStyle.lineColor || "#ffffff"} onChange={e => updateLocalStyle({ lineColor: e.target.value })} className="h-8 w-8 rounded overflow-hidden border-none bg-transparent cursor-pointer" />
                                        <span className="text-xs text-white/40 font-mono">{localStyle.lineColor}</span>
                                    </div>
                                </div>
                             </div>
                         </div>

                         {/* Sliders */}
                         <div className="space-y-4">
                             <label className="text-xs text-white/50 uppercase tracking-wider font-bold block border-b border-white/5 pb-2">{t.adjust}</label>
                             
                             <div>
                                <div className="flex justify-between text-xs mb-1">
                                    <span className="text-white/70">{t.fontSize}</span>
                                    <span className="text-white/40">{Math.round(localStyle.textScale * 100)}%</span>
                                </div>
                                <input type="range" min="0.7" max="1.8" step="0.1" disabled={!canEditDesign} value={localStyle.textScale ?? 0.8} onChange={e => updateLocalStyle({ textScale: Number(e.target.value) })} className="w-full accent-white" />
                             </div>

                             <div>
                                <div className="flex justify-between text-xs mb-1">
                                    <span className="text-white/70">{t.opacity}</span>
                                    <span className="text-white/40">{Math.round(localStyle.cardOpacity * 100)}%</span>
                                </div>
                                <input type="range" min="0" max="1" step="0.05" disabled={!canEditDesign} value={localStyle.cardOpacity ?? 0.6} onChange={e => updateLocalStyle({ cardOpacity: Number(e.target.value) })} className="w-full accent-white" />
                             </div>

                             <div>
                                <div className="flex justify-between text-xs mb-1">
                                    <span className="text-white/70">{t.lineWidth}</span>
                                    <span className="text-white/40">{localStyle.lineWidth}px</span>
                                </div>
                                <input type="range" min="0" max="10" step="1" disabled={!canEditDesign} value={localStyle.lineWidth ?? 2} onChange={e => updateLocalStyle({ lineWidth: Number(e.target.value) })} className="w-full accent-white" />
                             </div>
                         </div>
                    </div>
                )}

                {/* 3. PARTICIPANTS TAB */}
                {activeTab === "participants" && session.mode === "group" && (
                    <div className="h-full flex flex-col gap-4">
                        
                        {/* INVITE AREA (CODE & LINK) */}
                        {isHost && (
                             <div className="space-y-3 bg-white/5 border border-white/10 rounded-lg p-4">
                                <h3 className="text-sm font-bold text-white/80 uppercase tracking-wide">{t.invite}</h3>
                                
                                {/* Lobby Code */}
                                <div>
                                    <div className="text-xs text-white/50 mb-1">{t.lobbyCode}</div>
                                    <div className="flex gap-2">
                                        <div className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 font-mono text-center tracking-widest text-lg select-all">
                                            {joinCode}
                                        </div>
                                        <button 
                                            onClick={() => doCopy(joinCode, "code")}
                                            className="px-3 bg-white/10 hover:bg-white/20 rounded-lg border border-white/5 transition-colors"
                                            title={t.copyCode}
                                        >
                                            {copied === "code" ? <CheckIcon /> : <Copy size={18} />}
                                        </button>
                                    </div>
                                </div>

                                {/* Link */}
                                <div>
                                    <div className="text-xs text-white/50 mb-1">{t.directLink}</div>
                                    <div className="flex gap-2">
                                        <input 
                                            readOnly 
                                            value={joinLink}
                                            className="flex-1 bg-black/20 border border-white/5 rounded-lg px-3 py-2 text-xs text-white/40 truncate select-all" 
                                        />
                                        <button 
                                            onClick={() => doCopy(joinLink, "join")}
                                            className="px-3 bg-white/5 hover:bg-white/10 rounded-lg border border-white/5 transition-colors"
                                            title={t.copyLink}
                                        >
                                            {copied === "join" ? <CheckIcon /> : <LinkIcon size={16} />}
                                        </button>
                                    </div>
                                </div>

                                <div className="text-xs text-white/40 text-center pt-1">
                                    {t.codeHint}
                                </div>
                             </div>
                        )}

                        <div className="flex-1 overflow-y-auto pr-1 space-y-2 custom-scrollbar">
                            <h3 className="text-xs font-bold text-white/40 uppercase tracking-wide mt-2">{t.joined(session.participants?.length || 0)}</h3>
                            {(session.participants || []).map(p => (
                                <div key={p.twitchId} className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-2 h-2 rounded-full ${p.role === 'host' ? "bg-accent-soft" : "bg-emerald-500"}`} />
                                        <div className="flex flex-col">
                                            <span className="font-semibold text-sm">{p.twitchLogin}</span>
                                            <span className="text-xs text-white/40 uppercase tracking-wider">{t.roles[p.role] || p.role}</span>
                                        </div>
                                    </div>
                                    {isHost && p.role !== 'host' && (
                                        <button onClick={() => doKick(p.twitchId)} title={t.kick} aria-label={t.kick} className="p-2 text-white/30 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"><Trash2 size={16} /></button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>

        {/* RIGHT COLUMN: PREVIEW */}
        <div className="xl:col-span-7 flex flex-col gap-6">
            
            {/* Toolbar */}
            <div className="flex items-center justify-between p-2 bg-black/30 border border-white/10 rounded-lg">
                 <div className="flex items-center gap-2">
                    <span className="text-xs text-white/40 uppercase font-bold px-2 hidden sm:block">{t.tool}</span>
                    <button onClick={() => setMarkMode("none")} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${markMode === "none" ? "bg-accent text-on-accent" : "text-white/60 hover:bg-white/5"}`}>{t.toolMouse}</button>
                    <button onClick={() => setMarkMode("x")} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${markMode === "x" ? "bg-red-500 text-white shadow-lg shadow-red-500/20" : "text-white/60 hover:bg-white/5"}`}>X</button>
                    <button onClick={() => setMarkMode("color")} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${markMode === "color" ? "bg-emerald-600 text-white shadow-lg shadow-emerald-500/20" : "text-white/60 hover:bg-white/5"}`}>
                        <span>{t.toolColor}</span>
                        {markMode === "color" && <input type="color" value={markColor} onChange={e => setMarkColor(e.target.value)} className="w-4 h-4 rounded overflow-hidden border-none bg-transparent cursor-pointer" />}
                    </button>
                 </div>
                 
                 <button disabled={!canRandomize || lockWordsAndRandomize || busy.randomize} onClick={doRandomize} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-medium hover:bg-white/10 text-white/70">
                    {busy.randomize ? "..." : t.shuffle}
                 </button>
            </div>

            {/* Grid */}
            <div className="flex flex-col gap-4">
                <div className="w-full bg-black/30 border border-white/10 rounded-md p-4 sm:p-8 flex items-center justify-center relative min-h-[400px]">
                    <div className="w-full max-w-[600px] aspect-square">
                        <BingoGrid 
                            gridSize={session.gridSize} 
                            cells={me.card} 
                            style={localStyle} 
                            interactive={markActive && canMark} 
                            disabled={!markActive || !canMark} 
                            onCellClick={(idx) => doMark(idx)} 
                        />
                    </div>
                </div>

                {!markActive && (
                    <div className="bg-white/5 border border-line rounded-lg p-4 text-center animate-pulse">
                        <h3 className="font-bold text-white text-lg">{t.waitingTitle}</h3>
                        <p className="text-white/50 text-sm">{t.waitingText}</p>
                    </div>
                )}
            </div>

            {/* Host Controls */}
            {isHost && session.mode === "group" && (
                <div className="grid grid-cols-1">
                    <button 
                        onClick={session.locked ? doStop : doStart} 
                        disabled={busy.start || busy.stop}
                        className={`w-full py-4 rounded-lg border text-lg font-bold uppercase transition-colors ${
                            session.locked 
                            ? "bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20 hover:text-red-200" 
                            : "bg-emerald-500 text-black hover:bg-emerald-400 border-emerald-400"
                        }`}
                    >
                        {session.locked ? t.stopSession : t.startGame}
                    </button>
                </div>
            )}
        </div>
      </div>
    </div>
  );
}

// Kleines Helper Icon für Success
function CheckIcon() {
    return <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-400"><polyline points="20 6 9 17 4 12"></polyline></svg>
}