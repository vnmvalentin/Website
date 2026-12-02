// engine/combat.js — Schaden in beide Richtungen, Gegnertod mit Beute, Telegraphen (hazards) und Flächen (zones).
//
// Telegraphen sind das Herz der Bosskämpfe: jede gefährliche Fläche wird erst sichtbar angekündigt (delay) und richtet
// dann einmalig Schaden an. So ist jeder Treffer ausweichbar. Zonen (Säure, Feuer, Giftwolke) bleiben liegen und
// ticken. friendly = trifft Gegner statt Spieler.

import { dist, dist2, distToSegment, clamp } from "./util.js";
import { floatText, burst, ring, shake, death } from "./fx.js";
import { onHitProcs, onKillProcs, onPlayerHurtProcs } from "./procs.js";
import { dropXp, dropGold, vacuumXp } from "./loot.js";
import { onBossKilled } from "./stage.js";
import { spawnEnemy, hasAffix } from "./enemies.js";
import { spawnItem, rollItem } from "./loot.js";
import { ENEMIES, ELITE_AFFIXES } from "../data/enemies.js";
import { collectEnemies, nearestInGrid } from "./grid.js";
import { noteKill } from "./timeline.js";
import { twDealt, twTaken, twHeal, twGold, twXp, twDodge, loopDodge, loopHitFloor, rewardCoeff } from "./twists.js";
import { PACTS } from "../data/weapons.js";

// Wer hat getroffen? Für "Getötet von …" auf dem Endbildschirm
export function describeAttacker(e) {
  if (!e) return null;
  return {
    name: e.isBoss ? e.name : ENEMIES[e.type]?.name ?? e.name,
    affixes: (e.affixes || []).map((a) => ELITE_AFFIXES[a]?.name).filter(Boolean),
    boss: !!e.isBoss, champion: !!e.champion,
  };
}

const ARMOR_K = 100;

// ── Kill-Serie ──────────────────────────────────────────────────────────────
// Jeder Kill innerhalb von STREAK_WINDOW Sekunden nach dem letzten verlängert die Serie. Bei runden Zahlen gibt es
// eine Meldung, und alle Erfahrungskristalle in der Welt fliegen zum Spieler ("Sog").
// 1,0 s statt 2,5 s seit 16.11.2026 (Rückmeldung: Serie riss nie). Am Test-Bot gemessen (7 Kits × 3 Seeds): beste Serie
// je Lauf ~600–4.700 statt 3.900–8.000, Serien ab 25 reißen 50–290-mal statt 2–36-mal. Erfolge in Backend/adventure/meta.js.
export const STREAK_WINDOW = 1.0;
export const STREAK_MILESTONES = [25, 50, 100, 200, 400, 800, 1600];

function bumpStreak(g) {
  const s = g.streak;
  s.n++;
  s.t = STREAK_WINDOW;
  if (s.n > (g.stats.bestStreak || 0)) g.stats.bestStreak = s.n;
  // nach dem letzten festen Meilenstein geht es alle 800 Kills weiter
  const last = STREAK_MILESTONES[STREAK_MILESTONES.length - 1];
  if (STREAK_MILESTONES.includes(s.n) || (s.n > last && s.n % 800 === 0)) {
    g.events.push({ type: "streak", n: s.n });
    vacuumXp(g);
    ring(g, g.player.x, g.player.y, 240, "#5ec8ff", 0.5);
  }
}

// Die Spezialfähigkeit (R) lädt durch Kills schneller: jeder Kill schenkt ein Stück Abklingzeit, Große viel mehr
const KILL_CHARGE = 0.12;
function chargeSpecial(g, e) {
  const cd = g.player.cds?.special;
  if (cd) cd.t += KILL_CHARGE * (e.giant || e.champion ? 12 : e.elite ? 4 : e.tier === "futter" ? 1 : 2);
}

export function updateStreak(g, dt) {
  const s = g.streak;
  if (s.n > 0 && (s.t -= dt) <= 0) s.n = 0;
}

// Woran ein Gegner gestorben ist — bestimmt, wie er abgeht (engine/fx.js death)
function deathKind(e, opts) {
  if (e.freezeT > 0) return "shatter";
  if (opts.kind) return opts.kind;
  if (opts.color === "#ff9a3c" || e.burnT > 0) return "burn";
  if (opts.color === "#9be05a" || opts.color === "#b7f06b") return "poison";
  if ((opts.knockback || 0) >= 200) return "blast";
  return "hit";
}
const DEATH_COLOR = { burn: "#ff9a3c", shatter: "#bfe8ff", poison: "#8be04e", shock: "#fff3a0" };

// ── Spieler → Gegner ────────────────────────────────────────────────────────
export function damageEnemy(g, e, amount, opts = {}) {
  if (!e || e.dead || e.invuln || amount <= 0) return 0;
  const p = g.player;
  const proc = opts.proc ?? 1;
  let dmg = amount;
  let crit = false;
  if (opts.canCrit !== false && g.rng.chance(p.stats.critChance)) {
    crit = true;
    dmg *= p.stats.critMult;
  }
  if (e.isBoss || e.elite) dmg *= p.stats.bossDamage;
  // Glückspilz: Krits werfen Gold ab
  if (crit && p.items.glueckspilz && proc > 0 && g.rng.chance(0.3 * proc)) { p.gold += Math.max(1, Math.round(p.items.glueckspilz * g.coeff)); g.stats.goldCollected += 1; }
  if (e.damageTakenMult) dmg *= e.damageTakenMult;
  // Pakt „Berserker“: je weniger Leben, desto mehr Schaden
  if (p.pacts.berserker) dmg *= 1 + PACTS.berserker.rage * (1 - Math.max(0, p.hp) / p.stats.maxHp);
  dmg *= twDealt(g); // Wendung „Glaskanone“

  e.hp -= dmg;
  e.flash = 0.08;
  e.aggro = true;
  g.stats.damageDealt += dmg;

  if (!opts.silent) {
    const color = opts.color || (crit ? "#ffd84a" : "#ffffff");
    // Der tödliche Treffer auf Futter bekommt keine Zahl — der Abgang selbst ist die Rückmeldung, und eine Horde
    // würde sonst unter Zahlen verschwinden
    if (!(e.tier === "futter" && e.hp <= 0 && !crit)) floatText(g, e.x, e.y - e.r - 6, Math.round(dmg), color, { size: crit ? 19 : opts.small ? 12 : 15, dmg: true });
    if (proc > 0) g.fx.sfx[crit ? "crit" : "hit"]++;
  }
  if (opts.knockback && !e.isBoss && !e.giant && e.ai !== "turret") {
    const a = Math.atan2(e.y - (opts.fromY ?? p.y), e.x - (opts.fromX ?? p.x));
    e.kbx += Math.cos(a) * opts.knockback;
    e.kby += Math.sin(a) * opts.knockback;
  }

  if (proc > 0) {
    if (p.stats.lifeOnHit > 0) healPlayer(g, p.stats.lifeOnHit * proc, true);
    if (crit && p.items.blutpakt) healPlayer(g, p.stats.maxHp * 0.02 * p.items.blutpakt * proc, true);
    onHitProcs(g, e, proc, opts);
  }
  if (e.hp <= 0) {
    e.deathKind = deathKind(e, opts);
    e.deathFrom = { x: opts.fromX ?? p.x, y: opts.fromY ?? p.y };
    killEnemy(g, e);
  }
  return dmg;
}

export function killEnemy(g, e) {
  if (e.dead) return;
  e.dead = true;
  e.hp = 0;
  g.fx.sfx.kill++;
  const kind = e.deathKind || "hit";
  burst(g, e.x, e.y, DEATH_COLOR[kind] || (e.elite ? "#ffd84a" : "#b8b0a0"), e.isBoss ? 40 : 10, e.isBoss ? 320 : 170);
  if (!e.isEgg) death(g, e, kind, e.deathFrom?.x ?? g.player.x, e.deathFrom?.y ?? g.player.y);
  if (e.isBoss) {
    onBossKilled(g, e);
    return;
  }
  if (!e.isMinion) { g.stats.kills++; noteKill(g); if (!e.isEgg) { bumpStreak(g); chargeSpecial(g, e); } }
  if (e.isEgg) return;
  // Pakte: „Blutzoll“ heilt je Kill, „Kettenreaktion“ lässt jeden dritten Getöteten explodieren (die Explosion kann
  // weitere auslösen; ohne Item-Effekte, sonst schaukelt es sich auf)
  const pk = g.player.pacts;
  if (pk.blutzoll && !e.isMinion) healPlayer(g, g.player.stats.maxHp * PACTS.blutzoll.killHeal, true);
  if (pk.kettenreaktion && g.hazards.length < 220 && g.rng.chance(1 / 3)) {
    addHazard(g, { shape: "circle", x: e.x, y: e.y, r: 95 * Math.sqrt(g.player.stats.area), delay: 0.12, dmg: g.player.stats.damage * PACTS.kettenreaktion.blast, friendly: true, proc: 0, color: "#ff9a3c" });
  }
  // Fluch: +50 % Beute; Blutmond: viele Gegner, dafür nur 60 % Gold/Erfahrung pro Kill
  const reward = (e.reward ?? 0) * (g.curse ? 1.5 : 1) * (g.horde?.blood > 0 ? 0.6 : 1);
  if (reward > 0) {
    dropXp(g, e.x, e.y, reward * 0.35 * rewardCoeff(g) * twXp(g)); // als Kristall — gutgeschrieben wird beim Einsammeln (loot.js)
    // Kleinbeträge (Futter) werden gewürfelt statt auf 1 aufgerundet: sonst gäbe jede Horde ein Vermögen
    const gold = reward * 0.18 * rewardCoeff(g) * g.player.stats.gold * twGold(g);
    if (gold >= 1 || g.rng.chance(gold)) dropGold(g, e.x, e.y, Math.max(1, gold) / g.player.stats.gold);
  }
  if (hasAffix(e, "eis")) {
    addHazard(g, { shape: "circle", x: e.x, y: e.y, r: 130, delay: 0.9, dmg: e.dmg * 1.2, effect: "freeze", color: "#7fd6ff", src: e });
  }
  if (hasAffix(e, "teilend")) {
    for (const s of [-1, 1]) {
      const c = spawnEnemy(g, e.type, e.x + s * e.r, e.y, { split: true });
      if (c) { c.kbx = s * 300; c.spawnT = 0.25; }
    }
  }
  if (e.giant) {
    g.stats.giants = (g.stats.giants || 0) + 1;
    g.pickups.push({ type: "heal", x: e.x, y: e.y, value: g.player.stats.maxHp * 0.2, t: 0, vx: 0, vy: 0 });
    ring(g, e.x, e.y, 180, "#e8e2d4", 0.5);
    shake(g, 8);
    burst(g, e.x, e.y, "#d8cdb8", 26, 300, 0.6, 6);
    g.events.push({ type: "giantDead", name: e.name });
  }
  if (e.champion) {
    g.stats.champions = (g.stats.champions || 0) + 1;
    spawnItem(g, e.x, e.y, rollItem(g, { uncommon: 88, legendary: 12 }));
    ring(g, e.x, e.y, 200, "#f5cf4a", 0.6);
    shake(g, 10);
    g.events.push({ type: "championDead", name: e.name });
  }
  onKillProcs(g, e);
}

// ── Gegner → Spieler ────────────────────────────────────────────────────────
export function hurtPlayer(g, amount, opts = {}) {
  const p = g.player;
  if (!p.alive || g.over) return false;
  if (p.buffs.invuln > 0 || p.dash?.invuln) return false;
  // Ab Zyklus 2 wirkt Ausweichen schwächer (Zyklus-Druck), in der Wendung „Nebel“ gar nicht (engine/twists.js)
  const dodge = p.stats.dodge * loopDodge(g) * twDodge(g);
  if (!opts.unavoidable && dodge > 0 && g.rng.chance(dodge)) {
    floatText(g, p.x, p.y - 34, "Ausgewichen", "#9ad1ff", { size: 13 });
    return false;
  }
  // Schwarzer Schild: alle 8/n Sekunden einen Treffer komplett abfangen
  if (p.items.schwarzschild && g.time >= (p.blockReadyT ?? 0)) {
    p.blockReadyT = g.time + 8 / p.items.schwarzschild;
    floatText(g, p.x, p.y - 34, "Geblockt", "#c9c3d1", { size: 14 });
    ring(g, p.x, p.y, 44, "#c9c3d1", 0.3);
    return false;
  }
  let dmg = amount;
  if (p.buffs.guard > 0) dmg *= 0.5;
  const armor = p.stats.armor;
  dmg *= armor >= 0 ? ARMOR_K / (ARMOR_K + armor) : 2 - ARMOR_K / (ARMOR_K - armor);

  // Kettenhemd: fester Abzug pro Treffer (ein Treffer macht immer mindestens 1)
  if (p.items.kettenhemd) dmg = Math.max(Math.min(dmg, 1), dmg - 3 * p.items.kettenhemd);
  dmg *= twTaken(g); // Wendung „Glaskanone“
  // Ab Zyklus 2: jeder Treffer kostet mindestens einen wachsenden Anteil des Lebens — Rüstung und Leben allein tragen
  // sonst beliebig weit (engine/twists.js, Zyklus-Druck)
  // (Flächen ticken alle paar Zehntelsekunden: dort nur der halbe Mindestschaden)
  const floor = loopHitFloor(g) * (opts.unavoidable ? 0.5 : 1);
  if (floor > 0) dmg = Math.max(dmg, p.stats.maxHp * floor);

  if (p.shield > 0) {
    const absorbed = Math.min(p.shield, dmg);
    p.shield -= absorbed;
    dmg -= absorbed;
  }
  p.hp -= dmg;
  p.lastHurt = g.time;
  p.hurtFlash = 0.15;
  g.stats.damageTaken += dmg;
  g.fx.sfx.hurt++;
  if (dmg >= 1) floatText(g, p.x, p.y - 34, Math.round(dmg), "#ff5a4a", { size: 16 });
  const src = opts.source ?? g.curAttacker;
  if (src) g.lastHit = describeAttacker(src);
  // Erste Hilfe: unter 25 % einmal kräftig heilen, dann Abklingzeit
  if (p.items.erstehilfe && p.hp > 0 && p.hp < p.stats.maxHp * 0.25 && g.time >= (p.firstAidT ?? -1)) {
    p.firstAidT = g.time + 60 / (1 + 0.5 * (p.items.erstehilfe - 1));
    healPlayer(g, p.stats.maxHp * 0.3);
    ring(g, p.x, p.y, 90, "#7be06b", 0.5);
  }
  shake(g, Math.min(10, 3 + (dmg / p.stats.maxHp) * 30));

  applyStatus(g, opts.effect);
  onPlayerHurtProcs(g);

  if (p.hp <= 0) {
    if (p.items.phoenixfeder > 0) {
      p.items.phoenixfeder--;
      if (p.items.phoenixfeder <= 0) delete p.items.phoenixfeder;
      p.hp = p.stats.maxHp;
      p.buffs.invuln = 2.5;
      floatText(g, p.x, p.y - 50, "Wiedergeboren!", "#ff9a3c", { size: 22, life: 1.6 });
      ring(g, p.x, p.y, 260, "#ff9a3c", 0.6);
      g.events.push({ type: "itemsChanged" });
      return true;
    }
    p.hp = 0;
    p.alive = false;
    g.over = true;
    g.deathCause = g.lastHit || null;
    g.events.push({ type: "gameOver" });
  }
  return true;
}

export function applyStatus(g, effect) {
  const st = g.player.status;
  switch (effect) {
    case "poison": st.poisonT = 4; st.poisonDps = Math.max(st.poisonDps, 2 + g.coeff * 1.5); break;
    case "burn": st.burnT = 3; st.burnDps = Math.max(st.burnDps, 3 + g.coeff * 2); break;
    case "freeze": st.freezeT = Math.max(st.freezeT, 0.6); break;
    case "web": st.slowT = Math.max(st.slowT, 1.5); st.slowPct = Math.max(st.slowPct, 0.5); break;
    case "slow": st.slowT = Math.max(st.slowT, 1.5); st.slowPct = Math.max(st.slowPct, 0.35); break;
    case "stun": st.stunT = Math.max(st.stunT, 0.5); break;
    default: break;
  }
}

export function healPlayer(g, amount, silent = false) {
  const p = g.player;
  if (!p.alive || amount <= 0) return;
  amount *= twHeal(g); // Wendungen „Dürre“ (halb) und „Nebel“ (mehr)
  const before = p.hp;
  p.hp = Math.min(p.stats.maxHp, p.hp + amount);
  const healed = p.hp - before;
  if (!silent && healed >= 1) floatText(g, p.x, p.y - 40, `+${Math.round(healed)}`, "#7be06b");
}

// ── Telegraphen ─────────────────────────────────────────────────────────────
// shape circle {x,y,r} · line {x,y,x2,y2,w} · ring {x,y,r,rIn}
export function addHazard(g, h) {
  g.hazards.push({ t: 0, maxDelay: h.delay, color: "#ff4a3a", src: h.friendly ? null : g.curAttacker, ...h });
}

function insideHazard(h, x, y, r) {
  if (h.shape === "circle") return dist2(x, y, h.x, h.y) < (h.r + r) * (h.r + r);
  if (h.shape === "line") return distToSegment(x, y, h.x, h.y, h.x2, h.y2) < h.w / 2 + r;
  if (h.shape === "ring") { const d = dist(x, y, h.x, h.y); return d < h.r + r && d > h.rIn - r; }
  return false;
}

export function updateHazards(g, dt) {
  const p = g.player;
  const keep = [];
  for (const h of g.hazards) {
    // Angriffe normaler Gegner verfallen, wenn der Angreifer vorher stirbt; Explodierer tragen ihren Kreis mit sich
    const ref = h.follow ?? h.owner;
    if (ref !== undefined) {
      const o = g.enemies.find((e) => e.uid === ref);
      if (!o || o.dead) continue;
      if (h.follow !== undefined) { h.x = o.x; h.y = o.y; }
    }
    h.delay -= dt;
    h.t += dt;
    if (h.delay > 0) { keep.push(h); continue; }
    // auslösen
    if (h.friendly) {
      // Kreise fragen das Raumgitter, Linien und Ringe (selten) gehen alle Gegner durch
      for (const e of h.shape === "circle" ? collectEnemies(g, h.x, h.y, h.r, hazardHits) : g.enemies) {
        if (!e.dead && insideHazard(h, e.x, e.y, e.r)) {
          damageEnemy(g, e, h.dmg, { proc: h.proc ?? 0.5, knockback: h.knockback, fromX: h.x, fromY: h.y });
          if (h.effect === "freeze" && !e.isBoss) e.freezeT = Math.max(e.freezeT, 1.5);
          if (h.effect === "burn") { e.burnT = 3; e.burnDps = Math.max(e.burnDps, h.dmg * 0.15); }
          if (h.effect === "chill" && !e.isBoss) { e.slowT = Math.max(e.slowT, 2); e.slowPct = Math.max(e.slowPct, 0.5); }
          if (h.effect === "poison") addPoison(e, h.dmg * 0.3, 3);
        }
      }
    } else if (h.dmg > 0 && p.alive && insideHazard(h, p.x, p.y, p.r * 0.8)) {
      hurtPlayer(g, h.dmg, { effect: h.effect, source: h.src });
    }
    if (h.onResolve) h.onResolve(g, h);
    if (h.shape === "circle") ring(g, h.x, h.y, h.r, h.impactColor || h.color, 0.3);
    if (h.shake) shake(g, h.shake);
  }
  g.hazards = keep;
}

// ── Flächen ─────────────────────────────────────────────────────────────────
export function addZone(g, z) {
  g.zones.push({ tickT: 0, tick: 0.5, src: z.friendly ? null : g.curAttacker, ...z });
}

export function updateZones(g, dt) {
  const p = g.player;
  for (const z of g.zones) {
    z.t -= dt;
    z.tickT -= dt;
    // Seuchenkessel: Pfütze kriecht zum nächsten Gegner
    if (z.seek) {
      const e = nearestEnemy(g, z.x, z.y, 500);
      if (e) { const a = Math.atan2(e.y - z.y, e.x - z.x); z.x += Math.cos(a) * z.seek * dt; z.y += Math.sin(a) * z.seek * dt; }
    }
    if (z.tickT > 0) continue;
    z.tickT = z.tick;
    if (z.friendly) {
      for (const e of collectEnemies(g, z.x, z.y, z.r, zoneHits)) {
        if (e.dead) continue;
        damageEnemy(g, e, z.dmg, { proc: 0.2, canCrit: false, color: z.textColor || "#b7f06b" });
        if (z.effect === "poison") addPoison(e, z.dmg * 0.5, 2);
        if (z.effect === "slow" && !e.isBoss) { e.slowT = Math.max(e.slowT, 0.6); e.slowPct = Math.max(e.slowPct, 0.4); }
      }
    } else if (p.alive && dist2(p.x, p.y, z.x, z.y) < z.r * z.r) {
      // Flächen ohne Schaden (Sporenwolken) wirken nur ihren Zustand — kein Treffer, kein Mindestschaden ab Zyklus 2
      if (z.dmg > 0) hurtPlayer(g, z.dmg, { effect: z.effect, unavoidable: true, source: z.src });
      else if (p.buffs.invuln <= 0) applyStatus(g, z.effect);
    }
  }
  g.zones = g.zones.filter((z) => z.t > 0);
}

export function addPoison(e, dps, dur) {
  if (!e.poison) e.poison = [];
  if (e.poison.length >= 12) e.poison.shift();
  e.poison.push({ dps, t: dur });
}

// Zustände der Gegner ticken (Brand, Gift, Frost) — läuft einmal pro Gegner und Tick
export function tickEnemyStatus(g, e, dt) {
  e.flash = Math.max(0, e.flash - dt);
  if (e.freezeT > 0) e.freezeT -= dt;
  if (e.slowT > 0) e.slowT -= dt; else e.slowPct = 0;
  e.dotT = (e.dotT || 0) - dt;
  if (e.dotT > 0) return;
  e.dotT = 0.5;
  let dot = 0;
  if (e.burnT > 0) { e.burnT -= 0.5; dot += e.burnDps * 0.5; }
  if (e.poison?.length) {
    for (const s of e.poison) { s.t -= 0.5; dot += s.dps * 0.5; }
    e.poison = e.poison.filter((s) => s.t > 0);
  }
  if (dot > 0) damageEnemy(g, e, dot, { proc: 0, canCrit: false, color: e.burnT > 0 ? "#ff9a3c" : "#9be05a" });
}

// Eigene Trefferlisten für Telegraphen und Flächen: der Schaden darin löst Item-Effekte aus, die selbst wieder
// enemiesNear rufen — die bekommen jedes Mal eine frische Liste
const hazardHits = [];
const zoneHits = [];

export function enemiesNear(g, x, y, r) {
  return collectEnemies(g, x, y, r, []);
}

export function nearestEnemy(g, x, y, maxR = Infinity, exclude = null) {
  return nearestInGrid(g, x, y, maxR, exclude);
}

export const armorReduction = (armor) => clamp(armor / (ARMOR_K + Math.max(0, armor)), 0, 0.95);
