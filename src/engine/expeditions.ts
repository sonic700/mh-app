import { routes, seeded, STOPS } from '../data/expeditions';
import { RELICS } from '../data/weaponRelics';
import type { Expedition, GameState, MonsterDefinition } from '../types/game';
import { createCombatState, stepGameState } from './simulation';
import { computeHunterStats, isDifficultyUnlocked } from './stats';

export function startRun(state: GameState, seed: number): GameState {
  const h = state.settlement;
  if (h.run || !isDifficultyUnlocked(state, state.difficulty)) return state;
  const scout = h.colony.find((k) => k.id === h.guide);
  const run: Expedition = {
    seed: seed >>> 0,
    depth: 0,
    length: 8 + ((seed >>> 0) % 8),
    difficulty: state.difficulty,
    hr: state.hr,
    hp: 1,
    potions: 2 + h.level + Number(scout?.trait === 2),
    timber: 0,
    eggs: 0,
    relics: [],
    offers: [],
    journal: [],
    secret: false,
    elite: false,
    scout,
  };
  return { ...state, settlement: { ...h, run, result: [] } };
}

function settle(state: GameState, run: Expedition, lost = false): GameState {
  const h = state.settlement;
  const win = !lost && run.depth === run.length;
  const factor = lost ? 0.5 : 1;
  const wood = Math.floor(run.timber * factor),
    eggs = Math.floor(run.eggs * factor);
  const title = lost ? '失利 · 带回一半行囊' : win ? '远征凯旋' : '安全撤离';
  return {
    ...state,
    settlement: {
      ...h,
      run: null,
      timber: h.timber + wood,
      eggs: h.eggs + eggs,
      victories: h.victories + Number(win),
      best: Math.max(h.best, run.depth),
      secrets: h.secrets + Number(!lost && run.secret),
      trials: h.trials + Number(!lost && run.elite),
      result: [`${title} · 木材 +${wood} / 虫卵 +${eggs}`, ...run.journal.slice(0, 4)],
    },
  };
}

export function withdraw(state: GameState): GameState {
  return state.settlement.run ? settle(state, state.settlement.run) : state;
}

export function takeRelic(state: GameState, id: number): GameState {
  const h = state.settlement,
    r = h.run;
  if (!r?.offers.includes(id)) return state;
  return { ...state, settlement: { ...h, run: { ...r, relics: [...r.relics, id], offers: [] } } };
}

// A private combat snapshot never advances the ongoing hunt or consumes its inventory.
function encounter(state: GameState, run: Expedition, m: MonsterDefinition, scale: number) {
  const rng = seeded(run.seed ^ (run.depth * 1013));
  const stats = computeHunterStats(state);
  const c = createCombatState(
    m,
    run.difficulty,
    'targeted',
    stats.activeSetBonuses.some((s) => s.id === 'gore_eclipse'),
    1,
    null,
    { rng },
  );
  c.monsterMaxHp = c.monsterHp = Math.round(c.monsterMaxHp * scale);
  c.expeditionBuffs = run.relics;
  c.maxCarts = 1;
  let sim: GameState = {
    ...state,
    mode: 'hunt',
    phase: 'combat',
    combat: c,
    activeZoneId: m.zoneId,
    targetMonsterId: m.id,
    hunterHp: Math.ceil(stats.maxHp * run.hp),
    potions: run.potions,
    gameSpeed: 1,
    autoBuyPotions: false,
    autoSosOnDanger: false,
    difficulty: run.difficulty,
    activeEvent: null,
    activeInvestigation: null,
    sosFlares: 0,
    lastVictory: null,
    lastDefeat: null,
    logs: [],
  };
  for (let t = 0; t <= c.limitMs && sim.combat && sim.combat.monsterHp > 0; t += 250) {
    sim = stepGameState(sim, 250, rng, t).state;
  }
  const won = !!sim.combat && sim.combat.monsterHp <= 0;
  const duration = Math.ceil((sim.combat?.elapsedMs ?? sim.lastDefeat?.elapsedMs ?? 0) / 1000);
  const text = won
    ? `${duration} 秒 · 切书 ${sim.combat?.swaps ?? 0} 次 · 用药 ${run.potions - sim.potions}`
    : sim.lastDefeat?.reason === 'timeout'
      ? '超时未能讨伐'
      : `力尽 · 目标剩 ${sim.lastDefeat?.remainingHpPct ?? 0}%`;
  return { won, text, hp: Math.min(1, sim.hunterHp / stats.maxHp), potions: sim.potions };
}

export function travel(state: GameState, index: number, depth: number): GameState {
  const h = state.settlement,
    active = h.run;
  if (!active || active.depth !== depth || active.offers.length) return state;
  const r = { ...active };
  const node = routes(r)[index];
  if (!node) return state;
  const { kind, monster } = node;
  let line = STOPS[kind].join(' · ');
  let reward = false;
  if (monster) {
    const fight = encounter(state, r, monster, kind === 'hunt' ? 0.72 : kind === 'elite' ? 1.06 : 1.22);
    line = `${monster.name} · ${fight.text}`;
    if (!fight.won) return settle(state, { ...r, journal: [line, ...r.journal] }, true);
    r.hp = Math.min(1, fight.hp + (r.relics.includes(6) ? 0.18 : 0));
    r.potions = fight.potions;
    r.timber += (kind === 'boss' ? 12 : kind === 'elite' ? 6 : 3) + (r.relics.includes(7) ? 3 : 0);
    if (kind === 'elite') {
      r.elite = true;
      r.eggs += r.relics.includes(8) ? 3 : 1;
    }
    if (kind === 'boss') r.eggs += 3;
    reward = true;
  } else
    switch (kind) {
      case 'camp':
        r.hp = Math.min(1, r.hp + 0.4);
        r.potions++;
        break;
      case 'merchant':
        if (r.timber < 2) return state;
        r.timber -= 2;
        r.potions += 2;
        break;
      case 'grove':
        r.timber += r.scout?.trait === 0 ? 4 : 2;
        break;
      case 'nest':
        r.secret = true;
        r.eggs += r.scout?.trait === 1 ? 3 : 2;
        break;
      case 'ruin':
        if (r.scout?.trait !== 3) {
          if (r.hp <= 0.15) return state;
          r.hp -= 0.15;
        }
        reward = true;
        break;
    }
  r.depth++;
  r.journal = [line, ...r.journal].slice(0, 15);
  if (r.depth === r.length) return settle(state, r);
  if (reward) {
    const rng = seeded(r.seed + Math.imul(r.depth, 1597334677));
    const pool = RELICS.map((_, id) => id).filter((id) => !r.relics.includes(id));
    r.offers = [];
    while (pool.length && r.offers.length < 3) r.offers.push(...pool.splice(Math.floor(rng() * pool.length), 1));
  }
  return { ...state, settlement: { ...h, run: r } };
}
