// dreh.cjs — dreht kurze Hochkant-Clips (1080 × 1920) aus dem echten Partykeller. Anleitung: LIESMICH.md.
//
//   node scripts/partykellerVideos/dreh.cjs liste                 alle Drehbücher
//   node scripts/partykellerVideos/dreh.cjs pruefen               Drehbücher ohne Browser prüfen (Zeiten, Sprechtempo, Geheimnisse)
//   node scripts/partykellerVideos/dreh.cjs texte [id|alle]       nur Sprechtext (.txt) und Untertitel (.srt) schreiben
//   node scripts/partykellerVideos/dreh.cjs bilder <id|alle>      Probelauf: ein Standbild je Passage + Bogen (unsichtbar)
//   node scripts/partykellerVideos/dreh.cjs dreh <id|alle>        Clip aufnehmen (.mp4 ohne Ton) + Texte
//       (statt einer id gehen auch mehrere, mit Komma getrennt: dreh dach-auf,flut,tornado)
//       --sichtbar    mit Fenster aufnehmen (nur falls die unsichtbare Aufnahme ruckelt; das Fenster holt sich den Fokus)
//       --aus=<ordner>  Zielordner (sonst <Benutzer>/Videos/vnmvalentin/partykeller)
//       --quer        nur mit bilder: Standbilder quer in 1440 × 900 (Hintergrund fürs Titelbild, scripts/titelbilder.cjs)
//
// Aufbau: Attrappe (attrappe.cjs, Port 3366) + eigener Vite (vite.video.mjs, Port 5366) + Chrome über Puppeteer.
// Die Kamera ist die eigene Figur im Browser („ich“), gesteuert über die Prüf-Haken der Szene (__pkSzene._stell,
// _ebene, _blick, _gehe …). Gäste, DJ und Regie sind echte Verbindungen aus Node. Aufgenommen wird Bild für Bild
// über Chromes Screencast (wie record.cjs der übrigen Videos), ffmpeg setzt sie zu 30 Bildern je Sekunde zusammen.
// Ton gibt es keinen: YouTube wird in der Aufnahme nie geladen (Rechte), der Clip ist stumm.
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { spawn, execFileSync } = require("child_process");

const FRONTEND = path.resolve(__dirname, "..", "..");
const PORT_API = Number(process.env.PK_VIDEO_PORT) || 3366;
const PORT_VITE = Number(process.env.PK_VIDEO_VITE) || 5366;
const BASIS = `http://localhost:${PORT_VITE}`;
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

const args = process.argv.slice(2);
const schalter = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("=")).map(([k, v]) => [k, v ?? true]));
const [befehl = "liste", welches = "alle"] = args.filter((a) => !a.startsWith("--"));
const AUS = path.resolve(schalter.aus || process.env.PK_VIDEO_AUS || path.join(os.homedir(), "Videos", "vnmvalentin", "partykeller"));

const { DREHBUECHER, TABU } = require("./drehbuecher.cjs");

// ── Drehbücher prüfen (ohne Browser) ───────────────────────────────────────────────────────────────────────
const WORTE_JE_S = 3.2; // schneller spricht man nicht verständlich
function pruefe(c) {
  const fehler = [];
  if (!/^[a-z0-9-]+$/.test(c.id)) fehler.push("id nur aus a–z, 0–9, -");
  if (!(c.dauer >= 15 && c.dauer <= 40)) fehler.push(`Dauer ${c.dauer} s liegt nicht zwischen 15 und 40`);
  if (!c.passagen?.length) fehler.push("keine Passagen");
  let ende = 0;
  for (const [i, p] of (c.passagen || []).entries()) {
    if (p.von < ende - 0.001) fehler.push(`Passage ${i + 1} beginnt vor dem Ende der vorigen`);
    if (p.bis <= p.von) fehler.push(`Passage ${i + 1}: bis ≤ von`);
    if (p.bis > c.dauer + 0.001) fehler.push(`Passage ${i + 1} endet nach dem Clip`);
    const worte = p.text.trim().split(/\s+/).length;
    if (worte / (p.bis - p.von) > WORTE_JE_S) fehler.push(`Passage ${i + 1}: ${worte} Wörter in ${(p.bis - p.von).toFixed(1)} s ist zu schnell`);
    if (TABU.test(p.text)) fehler.push(`Passage ${i + 1} verrät ein Geheimnis: „${p.text}“`);
    ende = p.bis;
  }
  const erste = c.passagen?.[0];
  if (erste && (erste.von !== 0 || erste.bis > 2.6)) fehler.push("Der Aufhänger (erste Passage) muss bei 0 beginnen und nach höchstens 2,6 s enden");
  for (const s of c.ablauf || []) if (!(s.t >= 0 && s.t <= c.dauer)) fehler.push(`Schritt ${s.tu} bei t=${s.t} liegt außerhalb des Clips`);
  return fehler;
}

// ── Texte: Sprechtext und Untertitel ───────────────────────────────────────────────────────────────────────
const zeit = (s, trenner) => {
  const ms = Math.round(s * 1000);
  const p = (n, l = 2) => String(n).padStart(l, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}${trenner}${p(ms % 1000, 3)}`;
};
const kurz = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")},${Math.round((s % 1) * 10)}`;
function schreibeTexte(c) {
  fs.mkdirSync(AUS, { recursive: true });
  const srt = c.passagen.map((p, i) => `${i + 1}\n${zeit(p.von, ",")} --> ${zeit(p.bis, ",")}\n${p.text}\n`).join("\n");
  fs.writeFileSync(path.join(AUS, `${c.id}.srt`), srt, "utf8");
  const txt = [
    `${c.titel}  (${c.id}.mp4, ${c.dauer} s)`,
    `Zeigt: ${c.zeigt}`,
    "",
    "Sprechtext — jede Zeile in ihrem Zeitfenster sprechen. Die erste Zeile ist der Aufhänger.",
    "",
    ...c.passagen.map((p) => `[${kurz(p.von)} – ${kurz(p.bis)}]  ${p.text}${p.bild ? `\n      (im Bild: ${p.bild})` : ""}`),
    "",
    "Das Video hat keinen Ton. Musik darunter nur aus einer Quelle, deren Lizenz Videos erlaubt — nicht von YouTube.",
    "",
  ].join("\n");
  fs.writeFileSync(path.join(AUS, `${c.id}.txt`), txt, "utf8");
}

// ── Prozesse: Attrappe und Vite ────────────────────────────────────────────────────────────────────────────
const antwortet = (port, pfad = "/") => new Promise((res) => {
  const anfrage = http.get({ host: "localhost", port, path: pfad, timeout: 1500 }, (r) => { r.resume(); res(true); });
  anfrage.on("error", () => res(false));
  anfrage.on("timeout", () => { anfrage.destroy(); res(false); });
});
const eigene = [];
async function starte(name, port, datei, argumente, pfad) {
  if (await antwortet(port, pfad)) { console.log(`· ${name} läuft schon auf ${port} — wird mitbenutzt`); return; }
  const kind = spawn(process.execPath, [datei, ...argumente], { cwd: FRONTEND, env: { ...process.env, PK_VIDEO_PORT: String(PORT_API), PK_VIDEO_VITE: String(PORT_VITE) }, stdio: ["ignore", "pipe", "pipe"] });
  kind.stderr.on("data", (d) => { const t = String(d); if (/error|fehler|warn/i.test(t)) process.stdout.write(`[${name}] ${t}`); });
  eigene.push(kind);
  for (let i = 0; i < 120; i += 1) {
    if (await antwortet(port, pfad)) { console.log(`· ${name} bereit auf ${port}`); return; }
    await warte(500);
  }
  throw new Error(`${name} antwortet nicht auf Port ${port}`);
}
const beende = () => { for (const k of eigene.splice(0)) { try { k.kill(); } catch { /* schon weg */ } } };

// ── Gäste: echte Verbindungen aus Node ─────────────────────────────────────────────────────────────────────
const { io } = require(path.join(FRONTEND, "node_modules", "socket.io-client"));
const NAMEN = ["Mia", "Jonas", "Lea", "Finn", "Emma", "Noah", "Lina", "Ben", "Hanna", "Paul", "Nele", "Tim", "Sofia"];
class Gast {
  constructor(name, rolle, nr) {
    this.name = name;
    this.nr = nr;
    this.ort = { x: 0, z: 0, r: 0, e: 0 };
    this.socket = io(`http://127.0.0.1:${PORT_API}`, { transports: ["websocket"], extraHeaders: { cookie: `pkrolle=${rolle}` }, reconnection: false });
    this.takt = setInterval(() => this.melde(), 2000); // wie ein echter Browser: alle zwei Sekunden im Stand
  }
  sende(ev, daten = {}, still = false) {
    return new Promise((res) => {
      const uhr = setTimeout(() => res({ ok: false, error: "keine Antwort" }), 4000);
      this.socket.emit(ev, daten, (r) => {
        clearTimeout(uhr);
        if (r && r.ok === false && !still) console.log(`   ! ${this.name}: ${ev} ${JSON.stringify(daten).slice(0, 80)} → ${r.error}`);
        res(r || { ok: true });
      });
    });
  }
  async betritt(code) {
    // (die Verbindung steht oft schon, bevor man an der Reihe ist — dann käme „connect“ nie mehr)
    if (!this.socket.connected) await new Promise((res, rej) => { this.socket.once("connect", res); this.socket.once("connect_error", rej); });
    const skin = { c: (this.nr * 3 + 1) % 8, h: (this.nr * 2) % 7, f: (this.nr * 5 + 2) % 10 };
    const r = await this.sende("pk:beitreten", { code, name: this.name, token: `video-${this.nr}-${Math.random().toString(36).slice(2, 12)}`, skin });
    if (!r.ok) throw new Error(`${this.name} kommt nicht hinein: ${r.error}`);
  }
  melde() { if (this.socket.connected) this.socket.emit("pk:ort", { x: this.ort.x, z: this.ort.z, r: this.ort.r, e: this.ort.e }, () => {}); }
  stell(x, z, r = this.ort.r, e = this.ort.e) { this.ort = { x, z, r, e }; this.melde(); }
  async laufe(x, z, sek) {
    const von = { ...this.ort };
    const r = Math.atan2(x - von.x, z - von.z);
    const schritte = Math.max(1, Math.round(sek * 12));
    for (let i = 1; i <= schritte; i += 1) {
      this.stell(von.x + ((x - von.x) * i) / schritte, von.z + ((z - von.z) * i) / schritte, r);
      await warte((sek * 1000) / schritte);
    }
  }
  weg() { clearInterval(this.takt); this.socket.close(); }
}

// ── Orte: Namen aus den Dateien des Spiels, keine abgeschriebenen Koordinaten ──────────────────────────────
// "scene/technik.js#TANZFLAECHE", "rutsche.js#RUTSCHE.start", "bar.js#SITZE.3" — Rechtecke (x0 … z1) zählen als ihre
// Mitte. { ort, dx, dz } verschiebt; [x, z] sind feste Zahlen (nur wo es keinen Namen gibt).
const ortSchluessel = (o) => (typeof o === "string" ? o : o && !Array.isArray(o) && typeof o.ort === "string" ? o.ort : null);
function sammleOrte(c) {
  const alle = new Set();
  const lauf = (v) => {
    if (!v || typeof v !== "object") return;
    for (const [k, w] of Object.entries(v)) {
      if (["ort", "auf", "um", "nach"].includes(k)) { const s = ortSchluessel(w); if (s && s.includes("#")) alle.add(s); }
      if (w && typeof w === "object") lauf(w);
    }
  };
  lauf(c.aufbau);
  lauf(c.ablauf);
  return [...alle];
}
async function loeseOrte(page, liste) {
  const roh = await page.evaluate(async (specs) => {
    const aus = {};
    for (const s of specs) {
      const [datei, pfad] = s.split("#");
      try {
        const m = await import(/* @vite-ignore */ `/src/pages/Partykeller/${datei}`);
        let v = m;
        for (const t of pfad.split(".")) v = v?.[t];
        if (!v || typeof v !== "object") { aus[s] = null; continue; }
        const x = Number.isFinite(v.x) ? v.x : (v.x0 + v.x1) / 2;
        const z = Number.isFinite(v.z) ? v.z : (v.z0 + v.z1) / 2;
        aus[s] = Number.isFinite(x) && Number.isFinite(z) ? [x, z] : null;
      } catch (e) {
        aus[s] = null;
      }
    }
    return aus;
  }, liste);
  const fehlt = Object.entries(roh).filter(([, v]) => !v).map(([k]) => k);
  if (fehlt.length) throw new Error(`Diese Orte gibt es im Spiel nicht (mehr): ${fehlt.join(", ")} — Drehbuch anpassen`);
  return roh;
}
function punkt(orte, o) {
  if (Array.isArray(o)) return o;
  if (typeof o === "string") return orte[o];
  const [x, z] = Array.isArray(o.ort) ? o.ort : orte[o.ort];
  return [x + (o.dx || 0), z + (o.dz || 0)];
}

// ── Seite: Hilfen für die Kamera-Figur ─────────────────────────────────────────────────────────────────────
function seitenHilfen() {
  const vd = { n: -0.05, lauf: 0 };
  vd.blick = (r, n = vd.n) => { vd.lauf += 1; vd.n = n; window.__pkSzene._blick(r, n); };
  vd.blickAuf = (x, z, n) => { const o = window.__pkSzene._ort(); vd.blick(Math.atan2(x - o.x, z - o.z), n); };
  // weicher Schwenk: von der jetzigen Richtung auf dem kürzeren Weg zur neuen (oder um einen Winkel weiter)
  vd.schwenk = (ziel, n1, ms, um) => {
    vd.lauf += 1;
    const nr = vd.lauf;
    const r0 = window.__pkSzene._ort().r;
    const n0 = vd.n;
    let dr = um !== null && um !== undefined ? um : ziel - r0;
    if (um === null || um === undefined) dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    const t0 = performance.now();
    const bild = () => {
      if (vd.lauf !== nr) return;
      const k = Math.min(1, (performance.now() - t0) / ms);
      const w = k * k * (3 - 2 * k);
      vd.n = n0 + ((n1 ?? n0) - n0) * w;
      window.__pkSzene._blick(r0 + dr * w, vd.n);
      if (k < 1) requestAnimationFrame(bild);
    };
    requestAnimationFrame(bild);
  };
  vd.sende = (ev, daten) => new Promise((res) => {
    const s = window.__pkSocket;
    if (!s) return res({ ok: false, error: "kein __pkSocket (vite.video.mjs)" });
    const uhr = setTimeout(() => res({ ok: false, error: "keine Antwort" }), 4000);
    s.emit(ev, daten || {}, (r) => { clearTimeout(uhr); res(r || { ok: true }); });
  });
  window.__vd = vd;
}

// ── Ein Schritt des Drehbuchs ──────────────────────────────────────────────────────────────────────────────
async function schritt(s, ctx) {
  const { page, orte, gaeste, dj, regie } = ctx;
  const P = (o) => punkt(orte, o);
  const ziele = s.wer === "gaeste" ? gaeste : s.wer === "dj" ? [dj] : s.wer === "regie" ? [regie] : /^gast:\d+$/.test(s.wer || "") ? [gaeste[Number(s.wer.split(":")[1])]] : null;
  if (ziele && ziele.some((g) => !g)) throw new Error(`Schritt ${s.tu}: „${s.wer}“ ist in diesem Clip nicht besetzt`);

  if (!ziele) {
    // die Kamera-Figur im Browser
    const melde = (r, was) => { if (r && r.ok === false) console.log(`   ! ich: ${was} → ${r.error}`); };
    if (s.tu === "stell") {
      const [x, z] = P(s.ort);
      await page.evaluate((x, z, e) => (e === null ? window.__pkSzene._stell(x, z) : window.__pkSzene._ebene(e, x, z)), x, z, s.ebene ?? null);
    } else if (s.tu === "blick") {
      if (s.auf !== undefined) { const [x, z] = P(s.auf); await page.evaluate((x, z, n) => window.__vd.blickAuf(x, z, n), x, z, s.n ?? -0.05); } else await page.evaluate((r, n) => window.__vd.blick(r, n), s.r ?? 0, s.n ?? -0.05);
    } else if (s.tu === "schwenk") {
      if (s.auf !== undefined) {
        const [x, z] = P(s.auf);
        await page.evaluate((x, z, n, ms) => { const o = window.__pkSzene._ort(); window.__vd.schwenk(Math.atan2(x - o.x, z - o.z), n, ms, null); }, x, z, s.n ?? null, (s.dauer || 2) * 1000);
      } else await page.evaluate((um, n, ms) => window.__vd.schwenk(0, n, ms, um), s.um || 0, s.n ?? null, (s.dauer || 2) * 1000);
    } else if (s.tu === "gehe") {
      const [x, z] = P(s.ort);
      await page.evaluate((x, z) => window.__pkSzene._gehe(x, z), x, z);
    } else if (s.tu === "abstand") await page.evaluate((a) => window.__pkSzene._abstand(a), s.a);
    else if (s.tu === "vorn") await page.evaluate((an) => window.__pkSzene._vorn(an), s.an !== false);
    else if (s.tu === "tanz") {
      await page.evaluate((t) => window.__pkSzene.tanz(t), s.tanz);
      melde(await page.evaluate((t) => window.__vd.sende("pk:geste", { tanz: t }), s.tanz), `tanz ${s.tanz}`);
    } else if (s.tu === "sende") melde(await page.evaluate((ev, d) => window.__vd.sende(ev, d), s.ev, s.daten || {}), s.ev);
    else if (s.tu === "taste") await page.keyboard.press(s.taste);
    else if (s.tu === "benutze") await page.evaluate(() => window.__pkSzene._benutze());
    else if (s.tu === "knopf") await page.evaluate((id) => window.__pkKnopf(id), s.id);
    else if (s.tu === "klick") {
      const ok = await page.evaluate((text) => { const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim().includes(text)); if (b) b.click(); return !!b; }, s.text);
      if (!ok) console.log(`   ! ich: Knopf „${s.text}“ nicht gefunden`);
    } else if (s.tu === "warte") await warte((s.sek || 1) * 1000);
    else throw new Error(`Unbekannter Schritt für die Kamera-Figur: ${s.tu}`);
    return;
  }

  // Gäste, DJ, Regie
  if (s.tu === "verteile") {
    // alle im Kreis (r) oder Block um einen Ort, Blick zur Mitte oder auf ein Ziel
    const [mx, mz] = P(s.ort);
    const blick = s.auf !== undefined ? P(s.auf) : null;
    ziele.forEach((g, i) => {
      // bogen [von, bis] in Grad (0 = Richtung +z, zum Eingang): lässt z. B. die Seite zur Kamera frei
      const [b0, b1] = s.bogen || [0, 360];
      const w = ((b0 + ((b1 - b0) * (s.bogen ? i + 0.5 : i)) / ziele.length) * Math.PI) / 180 + (s.dreh || 0);
      const rad = (s.r ?? 2.6) * (s.zweiRinge && i % 2 ? 0.55 : 1);
      // reihe: Abstand in Metern — alle nebeneinander auf einer Linie quer (x), statt im Kreis
      const x = s.reihe ? mx + (i - (ziele.length - 1) / 2) * s.reihe : mx + Math.sin(w) * rad;
      const z = s.reihe ? mz : mz + Math.cos(w) * rad * (s.flach ?? 1);
      const [bx, bz] = blick || [mx, mz];
      g.stell(x, z, Math.atan2(bx - x, bz - z), s.ebene ?? 0);
    });
    return;
  }
  for (const [i, g] of ziele.entries()) {
    if (s.tu === "stell") {
      const [x, z] = P(s.ort);
      const r = s.auf !== undefined ? Math.atan2(P(s.auf)[0] - x, P(s.auf)[1] - z) : (s.r ?? g.ort.r);
      g.stell(x, z, r, s.ebene ?? 0);
    } else if (s.tu === "laufe") { const [x, z] = P(s.ort); g.laufe(x, z, s.dauer || 3); } else if (s.tu === "tanz") await g.sende("pk:geste", { tanz: Array.isArray(s.tanz) ? s.tanz[i % s.tanz.length] : s.tanz });
    else if (s.tu === "teile") await g.sende("pk:status", { teile: Array.isArray(s.teile) ? s.teile[i % s.teile.length] : s.teile, ...(s.stab !== undefined ? { stab: Array.isArray(s.stab) ? s.stab[i % s.stab.length] : s.stab } : {}) });
    else if (s.tu === "sende") await g.sende(s.ev, typeof s.daten === "function" ? s.daten(i) : s.daten || {}, s.still);
    else if (s.tu === "sprung") await g.sende("pk:sprung", {});
    else if (s.tu === "auflegen") {
      // ans Pult, DJ werden, „Musik läuft“ (der Browser lädt in der Aufnahme nie etwas von YouTube: nur der Stand)
      const [x, z] = orte["scene/technik.js#DJ_PLATZ"];
      g.stell(x, z, 0, 0);
      await warte(250);
      await g.sende("pk:party", { art: "dj" });
      await g.sende("pk:party", { art: "video", url: "partykeller", titel: s.titel || "" });
      await g.sende("pk:party", { art: "regler", tempo: s.tempo ?? 140, farbe: s.farbe ?? 0, rauch: s.rauch ?? 35, strobo: s.strobo ?? 0, bass: s.bass ?? 60 });
    } else if (s.tu === "pult") await g.sende("pk:party", s.daten);
    else if (s.tu === "event") await g.sende("pk:event", { art: s.art });
    else throw new Error(`Unbekannter Schritt für ${s.wer}: ${s.tu}`);
  }
}

// ── Ein Clip ───────────────────────────────────────────────────────────────────────────────────────────────
async function drehe(browser, c, nurBilder) {
  console.log(`\n▶ ${c.id} — ${c.titel} (${c.dauer} s${nurBilder ? ", Standbilder" : ""})`);
  const quer = nurBilder && schalter.quer === true;
  const breit = quer ? 1440 : nurBilder ? 540 : 1080;
  const hoch = quer ? 900 : (breit * 16) / 9;
  const page = await browser.newPage();
  await page.setViewport({ width: breit, height: hoch, deviceScaleFactor: 1 });
  const fehler = [];
  page.on("pageerror", (e) => { fehler.push(e.message); console.log("   ! Seitenfehler:", e.message.slice(0, 160)); });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
  await page.setCookie({ name: "pkrolle", value: c.besetzung?.ich || "gast", url: BASIS });
  await page.evaluateOnNewDocument((name) => {
    // eigener Blob, Musik-Frage beantwortet (ohne YouTube), Streamer-Modus an (Videos für TikTok/Shorts)
    localStorage.setItem("spieleabend.prefs", JSON.stringify({ name, skin: { c: 1, h: 6, f: 9 } }));
    localStorage.setItem("partykeller.prefs", JSON.stringify({ musik: false, gefragt: true, hinweis: true, blitz: false, wackeln: true, streamer: true, videoWand: false }));
    // Zeigersperre gibt es ohne Fenster nicht: nachstellen, damit das Spiel sich „im Spiel“ fühlt
    let el = null;
    Object.defineProperty(Document.prototype, "pointerLockElement", { get: () => el, configurable: true });
    Element.prototype.requestPointerLock = function sperre() { el = this; document.dispatchEvent(new Event("pointerlockchange")); return Promise.resolve(); };
    Document.prototype.exitPointerLock = function frei() { el = null; document.dispatchEvent(new Event("pointerlockchange")); };
  }, c.besetzung?.name || "Valentin");

  const leute = [];
  try {
    await page.goto(`${BASIS}/partykeller`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => b.textContent.includes("Nur mit Link")), { timeout: 90000 });
    // (seit Runde 66 wählt „Nur mit Link“ nur aus — geöffnet wird mit „Aufschließen“ auf dem Startbildschirm)
    await page.evaluate(() => {
      [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Nur mit Link")).click();
      [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Aufschließen")).click();
    });
    // (den Code aus dem Saal lesen, nicht aus der Adresse: Im Streamer-Modus steht dort seit 3.12.2026 /partykeller/stream)
    await page.waitForFunction(() => window.__pkSzene && window.__pkView && /^[A-Z2-9]{4,8}$/.test(window.__pkView()?.code || ""), { timeout: 90000 });
    const code = await page.evaluate(() => window.__pkView().code);
    await page.evaluate(seitenHilfen);
    if (!c.hud) await page.addStyleTag({ content: ".sa-hud, .sa-toasts, .sa-topbar { display: none !important; }" });
    // (Titelbild: auch ohne Namensschilder über den Köpfen)
    if (quer) await page.addStyleTag({ content: ".sa-name { display: none !important; }" });

    // Besetzung
    const b = c.besetzung || {};
    const gaeste = [];
    for (let i = 0; i < (b.gaeste || 0); i += 1) gaeste.push(new Gast(NAMEN[i % NAMEN.length], b.gaesteRolle || "gast", i));
    const dj = b.dj ? new Gast(b.djName || "DJ Tobi", "vip", 20) : null;
    const regie = b.regie ? new Gast("Regie", "admin", 21) : null;
    leute.push(...gaeste, ...(dj ? [dj] : []), ...(regie ? [regie] : []));
    for (const g of leute) { await g.betritt(code); await warte(120); }

    const orte = await loeseOrte(page, [...new Set([...sammleOrte(c), "scene/technik.js#DJ_PLATZ", "klo.js#KLO"])]);
    const ctx = { page, orte, gaeste, dj, regie };
    // die Regie parkt im WC — dort sieht sie in keinem Bild jemand
    if (regie) regie.stell(orte["klo.js#KLO"][0], orte["klo.js#KLO"][1], 0, 0);

    await warte(2500); // die Ankunft überschreibt die erste Position — deshalb erst danach aufbauen
    for (const s of c.aufbau || []) await schritt(s, ctx);
    await warte(600);
    // (Kamera-Schritte des Aufbaus noch einmal: der erste _stell nach dem Laden geht manchmal verloren)
    for (const s of (c.aufbau || []).filter((x) => !x.wer && ["stell", "blick", "abstand", "vorn"].includes(x.tu))) await schritt(s, ctx);
    await page.mouse.click(breit / 2, hoch * 0.5);
    await warte((c.vorlauf ?? 4) * 1000); // Shader, Figuren und Lichter einschwingen lassen

    // Aufnahme
    const bilder = [];
    let client = null;
    let aufnahmeAus = false;
    const bildOrdner = path.join(AUS, `${c.id}_bilder`);
    fs.rmSync(bildOrdner, { recursive: true, force: true });
    fs.mkdirSync(bildOrdner, { recursive: true });
    if (!nurBilder) {
      client = await page.createCDPSession();
      client.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
        // (nach dem Stopp trudeln noch Bilder ein — der Ordner ist dann schon weg, das brach den ganzen Lauf ab)
        if (aufnahmeAus) return;
        const datei = path.join(bildOrdner, `f${String(bilder.length).padStart(5, "0")}.jpg`);
        bilder.push({ t: metadata.timestamp, datei });
        fs.writeFileSync(datei, Buffer.from(data, "base64"));
        client.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
      });
      await client.send("Page.startScreencast", { format: "jpeg", quality: 92, everyNthFrame: 1 });
    }
    const t0 = Date.now();
    const sek = () => (Date.now() - t0) / 1000;
    const plan = [
      ...(c.ablauf || []).map((s) => ({ t: s.t, lauf: () => schritt(s, ctx).catch((e) => { fehler.push(e.message); console.log("   ! Schritt:", e.message); }) })),
      ...(nurBilder ? c.passagen.map((p, i) => ({ t: (p.von + p.bis) / 2, lauf: () => page.screenshot({ path: path.join(bildOrdner, `p${String(i + 1).padStart(2, "0")}.jpg`), type: "jpeg", quality: quer ? 92 : 72 }) })) : []),
    ].sort((a, b2) => a.t - b2.t);
    for (const p of plan) {
      const rest = p.t - sek();
      if (rest > 0) await warte(rest * 1000);
      await p.lauf();
    }
    const rest = c.dauer - sek();
    if (rest > 0) await warte(rest * 1000);
    aufnahmeAus = true;
    if (client) await client.send("Page.stopScreencast").catch(() => {});

    if (nurBilder) {
      await bogen(c, bildOrdner);
    } else {
      const mp4 = path.join(AUS, `${c.id}.mp4`);
      schneide(bilder, mp4, c.dauer);
      fs.rmSync(bildOrdner, { recursive: true, force: true });
      console.log(`   ✔ ${mp4}  (${bilder.length} Bilder ≈ ${(bilder.length / c.dauer).toFixed(1)} je Sekunde, ${(fs.statSync(mp4).size / 1e6).toFixed(1)} MB)`);
      if (bilder.length / c.dauer < 20) console.log("   ! unter 20 Bildern je Sekunde — mit --sichtbar noch einmal drehen");
    }
    schreibeTexte(c);
  } finally {
    for (const g of leute) g.weg();
    await page.close().catch(() => {});
  }
  return fehler;
}

// Kontaktbogen der Standbilder: alle Passagen nebeneinander, mit Nummer
async function bogen(c, ordner) {
  const sharp = require(path.join(FRONTEND, "node_modules", "sharp"));
  const dateien = fs.readdirSync(ordner).filter((f) => /^p\d+\.jpg$/.test(f)).sort();
  const b = 270;
  const h = 480;
  const teile = await Promise.all(dateien.map(async (f, i) => ({ input: await sharp(path.join(ordner, f)).resize(b, h).toBuffer(), left: i * (b + 6), top: 0 })));
  const ziel = path.join(AUS, `${c.id}_bogen.jpg`);
  await sharp({ create: { width: dateien.length * (b + 6) - 6, height: h, channels: 3, background: "#111111" } }).composite(teile).jpeg({ quality: 78 }).toFile(ziel);
  console.log(`   ✔ ${ziel}  (${dateien.length} Passagen)`);
}

function ffmpegPfad() {
  const kandidaten = [process.env.FFMPEG, "C:\\Program Files\\ShareX\\ffmpeg.exe"].filter(Boolean);
  for (const k of kandidaten) if (fs.existsSync(k)) return k;
  try { return require("ffmpeg-static"); } catch { /* nicht installiert */ }
  return "ffmpeg"; // im PATH
}
function schneide(bilder, mp4, dauer) {
  if (bilder.length < 2) throw new Error("Chrome hat keine Bilder geliefert");
  const zeilen = [];
  bilder.forEach((f, i) => {
    const naechstes = bilder[i + 1];
    zeilen.push(`file '${f.datei.replace(/\\/g, "/")}'`, `duration ${(naechstes ? Math.max(0.001, naechstes.t - f.t) : 0.2).toFixed(4)}`);
  });
  zeilen.push(`file '${bilder[bilder.length - 1].datei.replace(/\\/g, "/")}'`);
  const liste = path.join(path.dirname(bilder[0].datei), "liste.txt");
  fs.writeFileSync(liste, zeilen.join("\n"));
  execFileSync(ffmpegPfad(), ["-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", liste, "-t", String(dauer),
    "-vf", "scale=1080:1920:flags=lanczos:out_range=tv,fps=30,format=yuv420p", "-color_range", "tv", "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", mp4], { stdio: "inherit" });
}

// ── Ablauf ─────────────────────────────────────────────────────────────────────────────────────────────────
(async () => {
  // (mehrere auf einmal: mit Komma getrennt)
  const wahl = welches === "alle" ? DREHBUECHER : DREHBUECHER.filter((c) => welches.split(",").includes(c.id));
  if (befehl === "liste") {
    for (const c of DREHBUECHER) console.log(`${c.id.padEnd(22)} ${String(c.dauer).padStart(2)} s  ${c.titel}`);
    console.log(`\n${DREHBUECHER.length} Drehbücher. Ziel der Dateien: ${AUS}`);
    return;
  }
  if (befehl === "pruefen") {
    let schlecht = 0;
    for (const c of DREHBUECHER) { const f = pruefe(c); if (f.length) { schlecht += 1; console.log(`✖ ${c.id}\n   ${f.join("\n   ")}`); } }
    const doppelt = DREHBUECHER.map((c) => c.id).filter((id, i, a) => a.indexOf(id) !== i);
    if (doppelt.length) { schlecht += 1; console.log(`✖ doppelte id: ${doppelt.join(", ")}`); }
    console.log(schlecht ? `\n${schlecht} Drehbücher mit Fehlern` : `✔ ${DREHBUECHER.length} Drehbücher in Ordnung`);
    process.exitCode = schlecht ? 1 : 0;
    return;
  }
  if (!wahl.length) { console.error(`Kein Drehbuch „${welches}“ — siehe: node scripts/partykellerVideos/dreh.cjs liste`); process.exitCode = 1; return; }
  for (const c of wahl) { const f = pruefe(c); if (f.length) { console.error(`✖ ${c.id}: ${f.join("; ")}`); process.exitCode = 1; return; } }
  if (befehl === "texte") { for (const c of wahl) schreibeTexte(c); console.log(`✔ Texte für ${wahl.length} Clips in ${AUS}`); return; }
  if (befehl !== "dreh" && befehl !== "bilder") { console.error(`Unbekannter Befehl „${befehl}“`); process.exitCode = 1; return; }

  const puppeteer = require(path.join(FRONTEND, "node_modules", "puppeteer"));
  let browser = null;
  const probleme = [];
  try {
    await starte("Attrappe", PORT_API, path.join(__dirname, "attrappe.cjs"), [], "/api/x");
    await starte("Vite", PORT_VITE, path.join(FRONTEND, "node_modules", "vite", "bin", "vite.js"), ["--config", path.join(__dirname, "vite.video.mjs")], "/");
    const sichtbar = schalter.sichtbar === true;
    browser = await puppeteer.launch({
      headless: !sichtbar,
      defaultViewport: null,
      args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--hide-scrollbars", "--autoplay-policy=no-user-gesture-required", "--mute-audio",
        "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-background-timer-throttling", ...(sichtbar ? ["--window-size=620,1000", "--window-position=20,20"] : [])],
    });
    for (const c of wahl) {
      try {
        const f = await drehe(browser, c, befehl === "bilder");
        if (f.length) probleme.push(`${c.id}: ${f.length} Meldungen`);
      } catch (e) {
        probleme.push(`${c.id}: ${e.message}`);
        console.log(`   ✖ ${c.id}: ${e.message}`);
      }
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    beende();
  }
  console.log(probleme.length ? `\nMit Problemen:\n  ${probleme.join("\n  ")}` : `\n✔ ${wahl.length} Clip(s) fertig in ${AUS}`);
  process.exitCode = probleme.length ? 1 : 0;
})().catch((e) => { console.error(e); beende(); process.exitCode = 1; });
