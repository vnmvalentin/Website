// engine/pixelEffekte.js — Effekte aus pixelfx (utils/pixelfx, MIT) in der Farm-Welt.
//
// Zwei Sorten:
//  - einmalige Effekte an einer Stelle (Level-Aufstieg an der Figur, Platscher beim Fang, Puff beim Käfer),
//    gestartet über die spiel…-Methoden, gemalt in zeichneLuft;
//  - Leben in der Welt, das nichts speichert: ab und zu ein Schmetterling (Frühling, Sommer, selten im Herbst),
//    der in Schlangenlinien über die Karte zieht, und ab und zu ein Vogel. Beides nur bei Tag und trockenem Wetter.
//
// Gemalt wird in Weltkoordinaten über karte.aufrecht(x, fussY) — dieselbe Schnittstelle wie engine/teichLeben.js:
// In der Draufsicht steht die Kamera schon (aufrecht prüft nur, ob der Punkt im Bild liegt), in 2,5D setzt sie den
// Maßstab am Fußpunkt. Effekte stehen deshalb in beiden Ansichten aufrecht und gleich groß wie die Figuren.

import { FxSpieler } from "../../../utils/pixelfx/abspielen.js";
import * as levelUp from "../../../utils/pixelfx/fx/ui/level-up.js";
import * as platscher from "../../../utils/pixelfx/fx/water/splash.js";
import * as puff from "../../../utils/pixelfx/fx/spawn/poof.js";
import * as schmetterling from "../../../utils/pixelfx/fx/critters/butterfly.js";
import * as vogel from "../../../utils/pixelfx/fx/critters/bird.js";

// Weltpixel je Effektpunkt. Die Übungsfigur von pixelfx ist 38 Punkte hoch, unsere Figur 80 Weltpixel —
// bei 2 stehen Säule und Schrift des Level-Aufstiegs genau um sie herum.
const K = 2;
// Der Puff ist für eine ganze Figur gedacht; für einen Käfer reicht die halbe Größe
const K_KLEIN = 1;

const NASS = new Set(["rain", "thunder", "snow", "storm"]);

// Schmetterlingsarten: Farbreihe von dunkel nach hell (palette) und Flecken (spots), je Zelle gewürfelt
const FALTER = [
    // Zitronenfalter
    { palette: ["#2a1a04", "#5c3a06", "#9a6a0a", "#d8a818", "#f5d838", "#fff08a", "#fffbe0"], spots: ["#3a1a08", "#8a4a10", "#e08a1a", "#ffe0a0"] },
    // Kohlweißling
    { palette: ["#1e1e26", "#4a4a58", "#8a8a98", "#c8c8d0", "#ebebef", "#f8f8fa", "#ffffff"], spots: ["#14141a", "#2a2a33", "#4a4a55", "#8a8a95"] },
    // Tagpfauenauge
    { palette: ["#1e0806", "#4a120c", "#8a2414", "#c43c1c", "#e8642a", "#f6a050", "#ffe0b0"], spots: ["#0c1430", "#2a4a9a", "#f0d050", "#fff8d0"] },
    // Bläuling (das Original von pixelfx, etwas gedeckter)
    { palette: ["#0b0f24", "#16224f", "#1f3f8a", "#2f74c8", "#4fb4f0", "#a0e6ff", "#f0fbff"], spots: ["#3a1a08", "#c8641a", "#ffb43c", "#fff0b0"] },
];
// Schmetterlinge (04.12., Wunsch des Betreibers: „nicht dauerhaft, nur ab und zu, und random über die Map
// fliegen statt auf einer Stelle“). Vorher stand in gut der Hälfte aller 7 × 7-Felder dauerhaft einer und
// kreiste um seinen Platz. Jetzt taucht ab und zu einer am Rand des Bildausschnitts auf und zieht quer
// darüber, mal zu zweit, mit kurzen Pausen in der Luft. Wer weit aus dem Bild ist, ist weg.
/**
 * Sekunden zwischen zwei Auftritten (von–bis) je Jahreszeit; Winter keine. Ein Flug quer durchs Bild
 * dauert gemessen 30–40 s — mit diesen Pausen ist im Sommer etwa ein Viertel der Zeit einer zu sehen.
 * (Frühere Messungen: 8–22 s Pause und Kurven bis 0,6 rad/s → drei gleichzeitig, kreisend; 45–100 s →
 * 60 % der Zeit einer im Bild. Beides wirkte wieder „dauerhaft“.)
 */
const FALTER_PAUSE_S = { fruehling: [100, 180], sommer: [90, 160], herbst: [200, 340] };
/** Höchstens so viele gleichzeitig (zwei nur, wenn ein Paar zusammen kommt). */
const FALTER_GLEICHZEITIG = { fruehling: 2, sommer: 2, herbst: 1 };
/** Weltpixel je Sekunde (von–bis); die Figur läuft etwa dreimal so schnell. */
const FALTER_TEMPO = [55, 75];
/** So lange (ab dem Moment, in dem er sicher zu sehen ist) kurvt er im Bild; danach zieht er geradeaus hinaus. */
const FALTER_LEBEN_S = 18;
/** Wie stark der Kurs höchstens dreht (rad/s) — klein genug, dass er nicht im Kreis fliegt. */
const FALTER_DRIFT_MAX = 0.25;

// Vögel: im Schnitt alle 35 s einer, quer durchs Bild
const VOGEL_PAUSE_MS = [22000, 48000];
const VOGEL_TEMPO = 150; // Weltpixel je Sekunde

const zufall = (von, bis) => von + Math.random() * (bis - von);

export class PixelEffekte {
    constructor() {
        this.spieler = new FxSpieler();
        this._zuletzt = 0;
        this._levelEintrag = null;
        this._vogel = null;
        this._naechsterVogel = 0;
        // Je Falterart ein Streifen, einmal geholt (der Schlüssel im FxSpieler wäre je Bild neu zu bauen)
        this._falterStreifen = [];
        /** Fliegende Schmetterlinge: { x, y, zx, zy, kurs, drift, tempo, alter, ph, art, pauseBis, imBild } */
        this._falterListe = [];
        this._naechsterFalter = 0;
        this._vogelStreifen = null;
    }

    /**
     * Level-Aufstieg: Lichtsäule um die Figur, „LEVEL 14!“ darüber. Läuft mit der Figur mit (figur = das lebende
     * Spielerobjekt, Fuß 20 unter figur.y). Ein neuer ersetzt einen laufenden.
     */
    spielLevel(figur, level) {
        if (!figur || !Number.isFinite(figur.x) || !Number.isFinite(figur.y)) return;
        if (this._levelEintrag) this._levelEintrag.stop = true;
        const text = Number.isFinite(Number(level)) ? `LEVEL ${Number(level)}!` : "LEVEL UP!";
        this._levelEintrag = this.spieler.spiele(levelUp, { x: figur.x, y: figur.y + 20, k: K, figur, optionen: { text } });
    }

    /**
     * Neue Medaille einer Sorte (Meisterschaft): dieselbe Lichtsäule wie beim Level, in den Farben der Medaille
     * (`farben` = acht Töne dunkel → hell, ui/meisterLook.js saeulenFarben) und mit „GOLD!“ oder „STERN 2!“.
     * Teilt sich den Platz mit dem Level-Aufstieg: kommt beides mit derselben Ernte, steht der neuere.
     */
    spielMedaille(figur, text, farben) {
        if (!figur || !Number.isFinite(figur.x) || !Number.isFinite(figur.y)) return;
        if (this._levelEintrag) this._levelEintrag.stop = true;
        const optionen = { text: String(text || "MEDAILLE!").toUpperCase() };
        if (Array.isArray(farben) && farben.length === 8) optionen.palette = farben;
        this._levelEintrag = this.spieler.spiele(levelUp, { x: figur.x, y: figur.y + 20, k: K, figur, optionen });
    }

    /** Ein Fisch kommt aus dem Wasser: Wasserkrone an der Stelle des Schwimmers (ohne den Stein des Originals). */
    spielPlatscher(x, y) {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        this.spieler.spiele(platscher, { x, y, k: K, optionen: { stone: false } });
    }

    /** Käfer oder Unkraut weggeklickt: kleiner Comic-Puff. */
    spielPuff(x, y) {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        this.spieler.spiele(puff, { x, y, k: K_KLEIN });
    }

    _lebendig(lage) {
        return Boolean(lage) && !lage.einfach && (lage.nacht || 0) < 0.35 && !NASS.has(lage.wetter) && (lage.partikel ?? 1) >= 0.3;
    }

    /**
     * Schmetterlinge, Vogel und alle einmaligen Effekte. Einmal je Bild aufrufen, nach den Figuren.
     * lage: { now, saison, nacht, wetter, layout, bereich: { x0, y0, x1, y1 } (sichtbare Welt), einfach, partikel }
     */
    zeichneLuft(ctx, karte, lage) {
        const now = lage?.now || Date.now();
        const dt = this._zuletzt ? Math.min(0.1, Math.max(0, (now - this._zuletzt) / 1000)) : 0;
        this._zuletzt = now;
        this.spieler.weiter(dt);
        const basisAlpha = ctx.globalAlpha;
        if (this._lebendig(lage) && lage.bereich) {
            this._falter(ctx, karte, lage, now, dt);
            this._vogelZeichnen(ctx, karte, lage, now);
        } else {
            this._vogel = null;
            this._falterListe.length = 0;
            this._naechsterFalter = 0;
        }
        for (const e of this.spieler.laufend) {
            if (e.t < 0) continue;
            if (e.figur) { e.x = e.figur.x; e.y = e.figur.y + 20; }
            if (!karte.aufrecht(e.x, e.y)) continue;
            e.streifen.male(ctx, e.t, e.x, e.y, e.k);
            ctx.globalAlpha = basisAlpha;
        }
        ctx.globalAlpha = basisAlpha;
    }

    /**
     * Ein neuer Schmetterling (manchmal zwei) knapp außerhalb des Sichtbereichs, mit Kurs ins Bild hinein.
     * In 2,5D ist lage.bereich größer als das Bild (Trapez samt Rand); gezielt wird deshalb in lage.kern,
     * den Teil, der sicher zu sehen ist. In der Draufsicht ist beides dasselbe.
     */
    _falterLosschicken(lage, max) {
        const { x0, y0, x1, y1 } = lage.bereich;
        const kern = lage.kern || lage.bereich;
        const rand = 60;
        const seite = Math.floor(Math.random() * 4);
        // Start auf Höhe des sichtbaren Teils, damit der Weg ins Bild nicht unnötig lang wird
        const x = seite === 0 ? x0 - rand : seite === 1 ? x1 + rand : zufall(kern.x0, kern.x1);
        const y = seite === 2 ? y0 - rand : seite === 3 ? y1 + rand : zufall(kern.y0, kern.y1);
        // Ziel irgendwo im inneren Teil des Bildes — von dort zieht er frei weiter
        const kw = kern.x1 - kern.x0, kh = kern.y1 - kern.y0;
        const zx = kern.x0 + kw * zufall(0.25, 0.75), zy = kern.y0 + kh * zufall(0.25, 0.75);
        const kurs = Math.atan2(zy - y, zx - x);
        const art = Math.floor(Math.random() * FALTER.length);
        const neu = (dx, dy) => ({
            x: x + dx, y: y + dy, zx: zx + dx, zy: zy + dy, kurs, drift: 0, tempo: zufall(FALTER_TEMPO[0], FALTER_TEMPO[1]),
            alter: 0, ph: Math.random() * 100, art, pauseBis: 0, imBild: -1,
        });
        this._falterListe.push(neu(0, 0));
        // jeder vierte kommt zu zweit, dieselbe Art, dicht daneben — aber nie über die Höchstzahl hinaus
        // (Messung 04.12.: Paar kam, während der vorige noch abflog → drei gleichzeitig)
        if (Math.random() < 0.25 && this._falterListe.length < max) this._falterListe.push(neu(zufall(-40, 40), zufall(20, 40)));
    }

    _falter(ctx, karte, lage, now, dt) {
        const pause = FALTER_PAUSE_S[lage.saison];
        const max = FALTER_GLEICHZEITIG[lage.saison] || 0;
        const liste = this._falterListe;
        if (!pause || !max) { liste.length = 0; return; }
        const { x0, y0, x1, y1 } = lage.bereich;
        const kern = lage.kern || lage.bereich;
        // Der erste kommt bald nach dem Start, danach nach der Pause der Jahreszeit
        if (!this._naechsterFalter) this._naechsterFalter = now + zufall(3000, 9000);
        if (now >= this._naechsterFalter) {
            if (liste.length < max) this._falterLosschicken(lage, max);
            this._naechsterFalter = now + zufall(pause[0], pause[1]) * 1000;
        }
        const zeit = now / 1000;
        const basisAlpha = ctx.globalAlpha;
        for (let i = liste.length - 1; i >= 0; i--) {
            const f = liste[i];
            f.alter += dt;
            // Die Flugzeit im Bild zählt ab dem Moment, in dem er sicher zu sehen ist. Kommt er nie an
            // (die Figur läuft weg), zieht er nach einer Minute trotzdem ab.
            const abflug = f.imBild >= 0 ? f.alter - f.imBild > FALTER_LEBEN_S : f.alter > 60;
            // Kurs: eine langsame Drift, die sich zufällig ändert, dazu Schlenker hin und her. Beim Abflug
            // läuft die Drift aus, dann geht es geradeaus aus dem Bild.
            // Auf dem Weg ins Bild hält er auf sein Ziel zu (sonst dreht er auf den langen Wegen der 2,5D-Ansicht
            // ab, bevor man ihn je sieht — Messung 04.12.); erst im Bild oder am Ziel fliegt er frei.
            if (f.imBild < 0 && !abflug && Math.hypot(f.zx - f.x, f.zy - f.y) > 50) {
                f.kurs = Math.atan2(f.zy - f.y, f.zx - f.x);
            } else if (abflug) {
                f.drift *= 0.9;
            } else {
                f.drift = Math.max(-FALTER_DRIFT_MAX, Math.min(FALTER_DRIFT_MAX, f.drift + (Math.random() - 0.5) * dt * 0.6));
            }
            f.kurs += f.drift * dt;
            const k = f.kurs + Math.sin(f.alter * 1.6 + f.ph) * 0.55 + Math.sin(f.alter * 4.1 + f.ph * 2) * 0.25;
            // ab und zu kurz in der Luft stehen bleiben
            if (!abflug && f.alter > f.pauseBis && Math.random() < dt / 10) f.pauseBis = f.alter + zufall(0.8, 1.8);
            const tempo = f.alter < f.pauseBis ? f.tempo * 0.12 : f.tempo;
            f.x += Math.cos(k) * tempo * dt;
            f.y += Math.sin(k) * tempo * dt * 0.8;
            if (f.imBild < 0 && f.x > kern.x0 && f.x < kern.x1 && f.y > kern.y0 && f.y < kern.y1) f.imBild = f.alter;
            // Weg ist er erst, wenn er auch den äußeren Rand verlassen hat — vorher kann er noch am Bildrand flattern
            const draussen = f.x < x0 - 80 || f.x > x1 + 80 || f.y < y0 - 80 || f.y > y1 + 80;
            const weit = f.x < x0 - 420 || f.x > x1 + 420 || f.y < y0 - 420 || f.y > y1 + 420;
            if ((draussen && abflug) || (weit && (f.imBild >= 0 || f.alter > 12)) || f.alter > 120) {
                liste.splice(i, 1);
                continue;
            }
            if (!karte.aufrecht(f.x, f.y)) continue;
            const streifen = this._falterStreifen[f.art] || (this._falterStreifen[f.art] = this.spieler.streifen(schmetterling, FALTER[f.art], 15));
            // Steht in der Luft: Ursprung ist die Mitte des Falters, gut 40 Weltpixel über seinem Punkt am Boden,
            // leicht auf und ab. Das eigene Leuchten des Originals (es ist für die Nacht gemacht) bei Tag nur angedeutet.
            streifen.male(ctx, zeit + f.ph, f.x, f.y - 44 - Math.sin(f.alter * 2.3 + f.ph) * 6, K, { licht: 0.2 });
            ctx.globalAlpha = basisAlpha;
        }
    }

    _vogelZeichnen(ctx, karte, lage, now) {
        const { x0, y0, x1, y1 } = lage.bereich;
        if (!this._vogel) {
            if (!this._naechsterVogel) this._naechsterVogel = now + VOGEL_PAUSE_MS[0] * 0.5;
            if (now < this._naechsterVogel) return;
            const nachRechts = Math.random() < 0.5;
            this._vogel = {
                x: nachRechts ? x0 - 160 : x1 + 160,
                y: y0 + (y1 - y0) * (0.25 + Math.random() * 0.5),
                richtung: nachRechts ? 1 : -1,
                ziel: nachRechts ? x1 + 200 : x0 - 200,
                phase: Math.random() * 3,
                zuletzt: now,
            };
        }
        const v = this._vogel;
        const dt = Math.min(0.1, Math.max(0, (now - v.zuletzt) / 1000));
        v.zuletzt = now;
        v.x += v.richtung * VOGEL_TEMPO * dt;
        // Der Bildausschnitt wandert mit der Figur — das Ziel mitziehen, sonst fliegt er ewig
        v.ziel = v.richtung > 0 ? Math.max(v.ziel, x1 + 200) : Math.min(v.ziel, x0 - 200);
        if ((v.richtung > 0 && v.x > v.ziel) || (v.richtung < 0 && v.x < v.ziel) || v.y < y0 - 400 || v.y > y1 + 400) {
            this._vogel = null;
            this._naechsterVogel = now + VOGEL_PAUSE_MS[0] + Math.random() * (VOGEL_PAUSE_MS[1] - VOGEL_PAUSE_MS[0]);
            return;
        }
        if (!karte.aufrecht(v.x, v.y)) return;
        const basisAlpha = ctx.globalAlpha;
        // Hoch über dem Boden: 150 Weltpixel über dem Punkt, über dem er gerade ist; der Effekt schaut nach rechts
        if (!this._vogelStreifen) this._vogelStreifen = this.spieler.streifen(vogel, {}, 20);
        this._vogelStreifen.male(ctx, (now / 1000) + v.phase, v.x, v.y - 150, K, { spiegeln: v.richtung < 0, licht: 0.3 });
        ctx.globalAlpha = basisAlpha;
    }
}
