import { deal, newReport } from './combatReport';
import { advanceThreat, pressureHit, failedDefense, signatureMove, openingEstimate } from './monsterMechanics';
import { punish } from './combatWindows';
import { MOVES, HELM } from '../data/weaponActions';
import { POTION, TRIP } from '../config/gameplay';
import { monsterParts } from '../data/monsterParts';
import { choosePart, currentTactics, decideDefense, intentFor, offlineTactics, shouldBurst, tripThreshold } from './tactics';
import { freshStamina, recoverStamina } from './stamina';
import { POTION_PACK_COST, POTION_PACK_QTY } from '../config/economy';
import {
  BATTLE_LIMIT_MS, EVENT_EXPIRE_MS, GATHER_DURATION_MS, OFFLINE_CAP_SEC, OFFLINE_THRESHOLD_SEC, RESTING_DURATION_MS,
  SOS_FLARE_LIMIT, SOS_REGEN_MS, TRACKING_DURATION_MS, WEATHER_DURATION_MS,
} from '../config/gameplay';
import { talentAction, advanceCycle, interruptWeapon, songMultiplier } from './weaponMechanics';
import { applyBooks, bookEstimate, silkDefense, tickBooks } from './researchEffects';
import { applyRelics } from '../data/weaponRelics';
import { RANDOM_EVENT_TEMPLATES } from '../data/events';
import { DECORATIONS, DECORATION_POOL_BY_TIER } from '../data/decorations';
import { WEAPON_TYPE_META } from '../data/equipment';
import { MATERIALS } from '../data/materials';
import { attackProfile, MONSTERS } from '../data/monsters';
import { SUPPORT_NPCS } from '../data/npcs';
import { ZONES } from '../data/zones';
import { fireSosFlare, potionDelay } from './actions';
import { resolveWeapon } from './artian';
import {
  computeCrownSummary,
  CROWN_META,
  formatSizeCm,
  getMonsterResearchInfo,
  rollMonsterSizeEncounter,
} from './crowns';
import { generateInvestigations } from './investigations';
import { computeWeaponTalentEffects, getWeaponMasteryProgress } from './weaponTalents';
import type {
  ActiveCombatState,
  ActiveRandomEvent,
  FloatingDamage,
  GameState,
  HuntDifficulty,
  LogEntry,
  MonsterDefinition,
  OfflineReport,
  StatusType,
  WeatherPhase,
  ZoneId,
} from '../types/game';
import {
  bossWallProfile,
  DIFFICULTY_META, elementMatch, matchText, targetDps,
  calculateHunterHit,
  calculateMonsterHit,
  computeHunterStats,
  hrExpNeeded,
  isTemperedUnlocked,
  npcExpNeeded,
  recommendedDefense,
} from './stats';

const WEATHER_CYCLE: WeatherPhase[] = ['plenty', 'fallow', 'inclemency'];
const MAX_LOGS = 70;

let uidCounter = 1;
function makeId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

function pushLog(
  logs: LogEntry[],
  kind: LogEntry['kind'],
  text: string,
  now: number
): LogEntry[] {
  const entry: LogEntry = { id: makeId('log'), timestamp: now, kind, text };
  const next = [entry, ...logs];
  return next.length > MAX_LOGS ? next.slice(0, MAX_LOGS) : next;
}

function randInt(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function addMaterial(
  bag: Record<string, number>,
  matId: string,
  qty: number
): Record<string, number> {
  if (qty <= 0) return bag;
  return { ...bag, [matId]: (bag[matId] ?? 0) + qty };
}

function consumeInvestigationUse(state: GameState, contractId: string): GameState['investigations'] {
  return (state.investigations ?? [])
    .map((c) => (c.id === contractId ? { ...c, usesLeft: c.usesLeft - 1 } : c))
    .filter((c) => c.usesLeft > 0);
}

export function createCombatState(
  monster: MonsterDefinition,
  difficulty: HuntDifficulty,
  source: 'encounter' | 'targeted',
  hasGoreSet: boolean,
  hpRatio = 1,
  activeInv: GameState['activeInvestigation'] = null,
  encounterCtx?: {
    weather?: WeatherPhase;
    record?: GameState['codex'][string];
    huntStreak?: number;
    rng?: () => number;
  }
): ActiveCombatState {
  const diff = DIFFICULTY_META[difficulty];
  const sizeRoll = rollMonsterSizeEncounter(
    monster.id,
    difficulty,
    encounterCtx?.weather ?? 'plenty',
    Boolean(activeInv) || (encounterCtx?.huntStreak ?? 0) >= 5,
    encounterCtx?.record,
    encounterCtx?.rng ?? Math.random
  );
  const maxHp = Math.round(
    monster.maxHp * diff.hpMult * bossWallProfile(monster).hpBonusMult * sizeRoll.hpMult
  );
  const startHp = Math.max(1, Math.round(maxHp * hpRatio));
  const mods = activeInv?.contract.modifiers ?? [];
  const baseLimit = BATTLE_LIMIT_MS[source][difficulty];
  return {
    monsterId: monster.id,
    report: newReport(),
    difficulty,
    source,
    monsterHp: startHp,
    monsterMaxHp: maxHp,
    monsterSizeCm: sizeRoll.sizeCm,
    monsterCrown: sizeRoll.crown,
    enraged: false,
    ...freshStamina(), tripProgress: 0, trips: 0, downMs: 0,
    partBreakProgress: 0,
    partBroken: false,
    tailSeverProgress: 0,
    tailSevered: false,
    koProgress: 0,
    woundProgress: 0,
    flayerProgress: 0,
    hitComboCount: 0,
    hunterRedHp: 0,
    counterstrikeRemainingMs: 0,
    doshagumaMightRemainingMs: 0,
    burstRemainingMs: 0,
    frenzyStage: hasGoreSet ? 'infected' : 'none',
    frenzyProgress: 0,
    frenzyTimerMs: 0,
    potionCooldownMs: 0, actionName: '', actionLockMs: 0, weaponCooldownMs: 0,
    weaponGauge: 0,
    weaponStage: 0,
    weaponSpecialBuffMs: 0,
    bigAttackChargeMs: 0,
    stunRemainingMs: 0,
    paralyzeRemainingMs: 0,
    statusProgress: 0,
    statusThreshold: 0,
    statusProcs: 0,
    poisonRemainingMs: 0,
    poisonTickMs: 0,
    sleepRemainingMs: 0,
    hunterNextAttackMs: 700,
    monsterNextAttackMs: Math.round(attackProfile(monster, difficulty).attackIntervalMs * 0.85),
    npcNextAttackMs: 1100,
    npcSkillCooldownMs: 4200,
    palicoCooldownMs: 5500,
    kaiBuffRemainingMs: 0,
    minaBuffRemainingMs: 0,
    sosAlly: null,
    cartsUsed: activeInv?.cartsUsed ?? 0,
    maxCarts: mods.includes('one_cart') ? 1 : 3,
    elapsedMs: 0,
    limitMs: Math.round(baseLimit * (mods.includes('tight_timer') ? 0.68 : 1)),
  };
}

function gatherPoolForDifficulty(zoneId: ZoneId, difficulty: HuntDifficulty) {
  const pool = ZONES[zoneId].gatherPool;
  const filtered = pool.filter((e) =>
    difficulty === 'low' ? !e.highRankOnly : !e.lowRankOnly
  );
  return filtered.length > 0 ? filtered : pool;
}

function primaryMonsterDrop(monster: MonsterDefinition, difficulty: HuntDifficulty) {
  return (
    monster.drops.find(
      (d) =>
        !d.partBreakOnly &&
        !d.tailSeverOnly &&
        (difficulty === 'low' ? !d.highRankOnly : !d.lowRankOnly)
    ) ?? monster.drops[0]
  );
}

function pickWeighted<T extends { weight: number }>(items: T[], rng: () => number): T {
  const total = items.reduce((sum, item) => sum + Math.max(0, item.weight), 0);
  let roll = rng() * total;
  for (const item of items) {
    roll -= Math.max(0, item.weight);
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}

function pickZoneMonster(
  zoneId: ZoneId,
  weather: WeatherPhase,
  hr: number,
  rng: () => number
): MonsterDefinition {
  const zone = ZONES[zoneId];
  const candidates = zone.monsterPool
    .map((entry) => {
      const m = MONSTERS[entry.monsterId];
      const weight =
        entry.weight + (weather === 'inclemency' ? (entry.inclemencyBoost ?? 0) : 0);
      const hrFactor = m && m.unlockHr > hr + 1 ? 0.3 : 1;
      return { monster: m, weight: weight * hrFactor };
    })
    .filter((c) => Boolean(c.monster));
  return pickWeighted(candidates, rng).monster;
}

function awardHrExp(
  hr: number,
  hrExp: number,
  gain: number,
  logs: LogEntry[],
  now: number
): { hr: number; hrExp: number; logs: LogEntry[] } {
  let nextHr = hr;
  let nextExp = hrExp + gain;
  let nextLogs = logs;
  while (nextExp >= hrExpNeeded(nextHr)) {
    nextExp -= hrExpNeeded(nextHr);
    nextHr += 1;
    nextLogs = pushLog(
      nextLogs,
      'system',
      `★ 猎人等级提升至 HR ${nextHr}！新区域、强敌与 5 部位防具图纸已解禁。`,
      now
    );
  }
  return { hr: nextHr, hrExp: nextExp, logs: nextLogs };
}

function awardNpcExp(
  state: GameState,
  gain: number,
  logs: LogEntry[],
  now: number
): { npcLevels: GameState['npcLevels']; npcExp: GameState['npcExp']; logs: LogEntry[] } {
  const id = state.activeNpcId;
  let lv = state.npcLevels[id] ?? 1;
  let exp = (state.npcExp[id] ?? 0) + gain;
  let nextLogs = logs;
  while (exp >= npcExpNeeded(lv)) {
    exp -= npcExpNeeded(lv);
    lv += 1;
    nextLogs = pushLog(
      nextLogs,
      'npc',
      `✦ 同行支援猎人【${SUPPORT_NPCS[id].name}】默契提升至 Lv.${lv}！`,
      now
    );
  }
  return {
    npcLevels: { ...state.npcLevels, [id]: lv },
    npcExp: { ...state.npcExp, [id]: exp },
    logs: nextLogs,
  };
}

function spawnRandomEvent(zoneId: ZoneId, rng: () => number): ActiveRandomEvent | null {
  const pool = RANDOM_EVENT_TEMPLATES.filter((t) => t.zones.includes(zoneId));
  if (pool.length === 0) return null;
  const tpl = pool[Math.floor(rng() * pool.length)];
  return {
    id: makeId('evt'),
    templateId: tpl.id,
    title: tpl.title,
    description: tpl.description,
    zoneId,
    choices: tpl.choices,
    autoChoiceIndex: tpl.autoChoiceIndex,
    expiresInMs: EVENT_EXPIRE_MS,
    maxExpiresMs: EVENT_EXPIRE_MS,
  };
}

export function resolveRandomEventChoice(
  state: GameState,
  choiceIndex: 0 | 1,
  isAuto = false,
  rng: () => number = Math.random,
  now: number = Date.now()
): GameState {
  const evt = state.activeEvent;
  if (!evt) return state;

  const stats = computeHunterStats(state);
  const hasGore = stats.activeSetBonuses.some((s) => s.id === 'gore_eclipse');
  let next: GameState = {
    ...state,
    activeEvent: null,
    totalEvents: state.totalEvents + 1,
  };
  const prefix = isAuto ? '【自动事件】' : '【随机事件】';
  const choice = evt.choices[choiceIndex];

  switch (evt.templateId) {
    case 'kunafa_caravan': {
      if (choiceIndex === 0) {
        next.potions += 3;
        next.materials = addMaterial(next.materials, 'earth_crystal', 3);
        next.materials = addMaterial(next.materials, 'herb', 4);
        next.logs = pushLog(
          next.logs,
          'event',
          `${prefix}${evt.title} → ${choice.label}：恢复药×3、大地结晶×3、药草×4。`,
          now
        );
      } else {
        const z = 320 + state.hr * 45;
        const exp = 65 + state.hr * 15;
        next.zenny += z;
        const hrRes = awardHrExp(next.hr, next.hrExp, exp, next.logs, now);
        next.hr = hrRes.hr;
        next.hrExp = hrRes.hrExp;
        next.logs = pushLog(
          hrRes.logs,
          'event',
          `${prefix}${evt.title} → ${choice.label}：获得 ${z}z 与 ${exp} HR经验。`,
          now
        );
      }
      break;
    }

    case 'lightning_vein': {
      if (choiceIndex === 0) {
        next.materials = addMaterial(next.materials, 'fulgurite_shard', 2);
        next.materials = addMaterial(next.materials, 'earth_crystal', 3);
        next.logs = pushLog(next.logs, 'event', `${prefix}采得 闪电熔岩片×2、大地结晶×3。`, now);
      } else {
        next.materials = addMaterial(next.materials, 'fulgurite_shard', 4);
        next.materials = addMaterial(next.materials, 'earth_crystal', 4);
        if (rng() < 0.55 && !next.combat) {
          const m = MONSTERS.balahara;
          next.phase = 'combat';
          next.combat = createCombatState(m, next.difficulty, 'encounter', hasGore);
          next.logs = pushLog(
            next.logs,
            'danger',
            `${prefix}挖出 闪电熔岩片×4！震动惊动【${m.name}】，进入遭遇战！`,
            now
          );
        } else {
          next.logs = pushLog(next.logs, 'event', `${prefix}深入矿脉满载而归：闪电熔岩片×4！`, now);
        }
      }
      break;
    }

    case 'wudwud_barter': {
      if (choiceIndex === 0) {
        next.materials = addMaterial(next.materials, 'scarlet_amber', 2);
        next.materials = addMaterial(next.materials, 'honey', 4);
        next.logs = pushLog(next.logs, 'event', `${prefix}森狸人换给你 绯红琥珀×2、蜂蜜×4！`, now);
      } else {
        next.materials = addMaterial(next.materials, 'machalite_ore', 4);
        next.guildPoints += 60;
        next.logs = pushLog(next.logs, 'event', `${prefix}发现秘道矿脉：燕雀石×4、调查点数+60！`, now);
      }
      break;
    }

    case 'azuz_forge_ember': {
      if (choiceIndex === 0) {
        next.materials = addMaterial(next.materials, 'oil_sludge_core', 2);
        next.materials = addMaterial(next.materials, 'dragonite_ore', 3);
        next.logs = pushLog(next.logs, 'event', `${prefix}采得 阿孜兹燃石×2、辉龙石×3！`, now);
      } else {
        next.hunterHp = stats.maxHp;
        next.potions += 4;
        next.zenny += 450;
        next.logs = pushLog(next.logs, 'event', `${prefix}火窑休整完毕：体力全满、恢复药×4、450z！`, now);
      }
      break;
    }

    case 'ancient_relic_cache': {
      if (choiceIndex === 0) {
        next.materials = addMaterial(next.materials, 'ancient_wyvern_coin', 2);
        next.materials = addMaterial(next.materials, 'frost_crystal', 3);
        next.logs = pushLog(next.logs, 'event', `${prefix}回收 古龙人硬币×2、冰结结晶×3！`, now);
      } else {
        const exp = 160 + state.hr * 25;
        next.guildPoints += 120;
        const hrRes = awardHrExp(next.hr, next.hrExp, exp, next.logs, now);
        next.hr = hrRes.hr;
        next.hrExp = hrRes.hrExp;
        next.logs = pushLog(hrRes.logs, 'event', `${prefix}拓印遗迹壁画：HR经验+${exp}、调查点数+120！`, now);
      }
      break;
    }

    case 'wyveria_dragontorch_pulse': {
      if (choiceIndex === 0) {
        next.materials = addMaterial(next.materials, 'wyvern_milk_crystal', 2);
        next.materials = addMaterial(next.materials, 'ancient_wyvern_coin', 2);
        next.logs = pushLog(next.logs, 'event', `${prefix}采集到 龙乳结晶×2、古龙人硬币×2！`, now);
      } else {
        const exp = 190 + state.hr * 28;
        next.guildPoints += 95;
        const hrRes = awardHrExp(next.hr, next.hrExp, exp, next.logs, now);
        next.hr = hrRes.hr;
        next.hrExp = hrRes.hrExp;
        next.logs = pushLog(hrRes.logs, 'event', `${prefix}上报龙灯共振数据：HR经验+${exp}、调查点数+95！`, now);
      }
      break;
    }

    case 'falling_boulder_ambush': {
      const weather = next.weatherByZone[evt.zoneId];
      const monster = pickZoneMonster(evt.zoneId, weather, next.hr, rng);
      if (choiceIndex === 0 && !next.combat) {
        next.phase = 'combat';
        next.combat = createCombatState(monster, next.difficulty, 'encounter', hasGore, 0.72);
        next.logs = pushLog(
          next.logs,
          'crit',
          `${prefix}落石精准砸中【${monster.name}】，削去 28% 生命并开战！`,
          now
        );
      } else {
        const drop = primaryMonsterDrop(monster, next.difficulty);
        if (drop) next.materials = addMaterial(next.materials, drop.materialId, 2);
        const exp = Math.round(monster.hrExpReward * 0.45);
        const hrRes = awardHrExp(next.hr, next.hrExp, exp, next.logs, now);
        next.hr = hrRes.hr;
        next.hrExp = hrRes.hrExp;
        next.logs = pushLog(
          hrRes.logs,
          'event',
          `${prefix}收集【${monster.name}】遗落物：${MATERIALS[drop?.materialId ?? '']?.name ?? '痕迹'}×2。`,
          now
        );
      }
      break;
    }

    case 'palico_plunder': {
      const pool = gatherPoolForDifficulty(evt.zoneId, next.difficulty);
      if (choiceIndex === 0) {
        const rareEntry = pool[pool.length - 1];
        next.materials = addMaterial(next.materials, rareEntry.materialId, 2);
        const z = 180 + next.hr * 35;
        next.zenny += z;
        next.logs = pushLog(
          next.logs,
          'loot',
          `${prefix}艾露猫献上战利品：${MATERIALS[rareEntry.materialId]?.name}×2 与 ${z}z！`,
          now
        );
      } else {
        next.potions += 5;
        next.hunterHp = stats.maxHp;
        next.logs = pushLog(next.logs, 'event', `${prefix}艾露猫现场调合：恢复药×5、体力回满！`, now);
      }
      break;
    }

    case 'npc_sparring': {
      if (choiceIndex === 0) {
        const npcGain = 75 + next.hr * 12;
        const hrGain = 60 + next.hr * 12;
        const npcRes = awardNpcExp(next, npcGain, next.logs, now);
        next.npcLevels = npcRes.npcLevels;
        next.npcExp = npcRes.npcExp;
        const hrRes = awardHrExp(next.hr, next.hrExp, hrGain, npcRes.logs, now);
        next.hr = hrRes.hr;
        next.hrExp = hrRes.hrExp;
        next.logs = pushLog(
          hrRes.logs,
          'npc',
          `${prefix}与【${SUPPORT_NPCS[next.activeNpcId].name}】合练默契大增！`,
          now
        );
      } else {
        const pool = gatherPoolForDifficulty(evt.zoneId, next.difficulty);
        const oreEntry = pool[0];
        next.hunterHp = stats.maxHp;
        next.zenny += 260;
        next.materials = addMaterial(next.materials, oreEntry.materialId, 3);
        next.logs = pushLog(next.logs, 'npc', `${prefix}整备完毕：体力全满、260z。`, now);
      }
      break;
    }
  }

  return next;
}

export interface StepResult {
  state: GameState;
  floatingDamages: FloatingDamage[];
}

function finalizeVictory(
  state: GameState,
  combat: ActiveCombatState,
  monster: MonsterDefinition,
  outcome: 'slain' | 'captured',
  rng: () => number,
  now: number
): GameState {
  const diff = DIFFICULTY_META[combat.difficulty];
  // 远征只结算随行补给和行囊，不触发常规胜利回血、掉落及连猎。
  if (combat.expeditionBuffs) {
    state.combat = { ...combat, monsterHp: 0 };
    return state;
  }
  const stats = computeHunterStats(state);
  const gainedNames: string[] = [];
  const prevRec = state.codex[monster.id] ?? {
    kills: 0,
    highRankKills: 0,
    temperedKills: 0,
    partBreaks: 0,
    tailSevers: 0,
    fastestMs: null,
  };
  const researchBefore = getMonsterResearchInfo(prevRec);
  const crownSummary = computeCrownSummary(state.codex);
  const feverActive = (state.huntStreak ?? 0) >= 5;
  const dropBoostMult =
    1 +
    researchBefore.dropBonusPct / 100 +
    crownSummary.rareDropPctBonus / 100 +
    (feverActive ? 0.15 : 0);

  for (const drop of monster.drops) {
    if (drop.partBreakOnly || drop.tailSeverOnly) continue;
    if (drop.highRankOnly && combat.difficulty === 'low') continue;
    if (drop.lowRankOnly && combat.difficulty !== 'low') continue;
    const chance = Math.min(1, drop.chance * (combat.difficulty === 'low' ? 1 : 1.18) * dropBoostMult);
    if (rng() <= chance) {
      const bonusScale = combat.difficulty === 'tempered' ? 1.5 : combat.difficulty === 'high' ? 1.2 : 1;
      const qty = Math.max(1, Math.round(randInt(drop.minQty, drop.maxQty, rng) * bonusScale));
      state.materials = addMaterial(state.materials, drop.materialId, qty);
      gainedNames.push(`${MATERIALS[drop.materialId]?.name ?? drop.materialId}×${qty}`);
    }
  }

  // Authentic MH Capture Bonus: extra rare drop!
  if (outcome === 'captured') {
    const rareDrop =
      monster.drops.find((d) => MATERIALS[d.materialId]?.category === 'rare') ??
      monster.drops[monster.drops.length - 1] ??
      monster.drops[0];
    if (rareDrop) {
      state.materials = addMaterial(state.materials, rareDrop.materialId, 1);
      gainedNames.push(`捕获追加:${MATERIALS[rareDrop.materialId]?.name ?? rareDrop.materialId}×1`);
    }
  }

  // Tempered guaranteed badge drop & R8 Artian Parts + Oricalcite drops from High/Tempered Apexes!
  const isEndgameTarget =
    Boolean(monster.isApex) ||
    monster.id === 'gore_magala' ||
    monster.id === 'arkveld' ||
    monster.id === 'zoh_shia';
  if (combat.difficulty === 'tempered') {
    const badges = monster.isApex ? 2 : 1;
    state.materials = addMaterial(state.materials, 'tempered_badge', badges);
    gainedNames.push(`历战狩猎之证×${badges}`);

    const artParts = isEndgameTarget ? randInt(2, 3, rng) : 1;
    state.materials = addMaterial(state.materials, 'artian_part_r8', artParts);
    gainedNames.push(`⚙古代机械零件(R8)×${artParts}`);

    const oriQty = isEndgameTarget ? randInt(3, 5, rng) : randInt(2, 3, rng);
    state.materials = addMaterial(state.materials, 'orichalcite', oriQty);
    gainedNames.push(`七彩矿石×${oriQty}`);
  } else if (combat.difficulty === 'high') {
    if (isEndgameTarget && rng() < 0.5) {
      state.materials = addMaterial(state.materials, 'artian_part_r8', 1);
      gainedNames.push(`⚙古代机械零件(R8)×1`);
    }
    if (rng() < (isEndgameTarget ? 0.65 : 0.35)) {
      const oriQty = isEndgameTarget ? randInt(2, 3, rng) : randInt(1, 2, rng);
      state.materials = addMaterial(state.materials, 'orichalcite', oriQty);
      gainedNames.push(`七彩矿石×${oriQty}`);
    }
  }

  // Armor Sphere reward (铠玉 / 上铠玉 / 重铠玉)
  const sphereId =
    combat.difficulty === 'tempered'
      ? 'heavy_armor_sphere'
      : combat.difficulty === 'high'
        ? 'armor_sphere_plus'
        : 'armor_sphere';
  const sphereQty = monster.isApex ? 2 : 1;
  state.materials = addMaterial(state.materials, sphereId, sphereQty);
  gainedNames.push(`${MATERIALS[sphereId].name}×${sphereQty}`);

  // Appraisal Decoration Drop (宝珠鉴定奖励 — 14-day grind cadence)
  const decoChance =
    combat.difficulty === 'tempered' ? 0.38 : combat.difficulty === 'high' ? 0.18 : 0.08;
  if (rng() < decoChance) {
    const tier: 1 | 2 | 3 =
      combat.difficulty === 'tempered'
        ? rng() < 0.55
          ? 3
          : 2
        : combat.difficulty === 'high'
          ? rng() < 0.55
            ? 2
            : 1
          : 1;
    const pool = DECORATION_POOL_BY_TIER[tier];
    const decoId = pool[Math.floor(rng() * pool.length) % pool.length];
    if (decoId && DECORATIONS[decoId]) {
      state.ownedDecorations = {
        ...state.ownedDecorations,
        [decoId]: (state.ownedDecorations?.[decoId] ?? 0) + 1,
      };
      gainedNames.push(`💎${DECORATIONS[decoId].name}`);
    }
  }

  let zReward = Math.round(monster.zennyReward * diff.rewardMult);
  let expReward = Math.round(monster.hrExpReward * diff.rewardMult);

  // Active High-Risk Field Investigation Resolution (Multi-Stage Gauntlet + Jackpot Rewards!)
  const activeInv = state.activeInvestigation;
  if (activeInv) {
    const { contract, stageIndex } = activeInv;
    const mods = contract.modifiers;
    const stageBountyHit =
      (mods.includes('capture_bounty') && outcome === 'captured') ||
      (mods.includes('tail_bounty') && combat.tailSevered);
    const bountyDone = activeInv.bountySatisfied || stageBountyHit;
    const hasBountyMod = mods.includes('capture_bounty') || mods.includes('tail_bounty');

    if (stageIndex + 1 < contract.monsterIds.length) {
      const nextMonster = MONSTERS[contract.monsterIds[stageIndex + 1]] ?? monster;
      state.activeInvestigation = {
        ...activeInv,
        stageIndex: stageIndex + 1,
        cartsUsed: combat.cartsUsed,
        bountySatisfied: bountyDone,
      };
      state.targetMonsterId = nextMonster.id;
      state.activeZoneId = nextMonster.zoneId;
      state.logs = pushLog(
        state.logs,
        'crit',
        `⚔ 【车轮死斗 · 第 ${stageIndex + 1}/${contract.monsterIds.length} 阶段突破！】紧接着迎战下一目标【${nextMonster.name}】（保留已猫车 ${combat.cartsUsed}/${combat.maxCarts}）！`,
        now
      );
    } else {
      // Final stage cleared -> Pay out Investigation Jackpot!
      const extraZ = Math.round(zReward * Math.max(0.4, contract.rewardMult - 1));
      const extraExp = Math.round(expReward * Math.max(0.4, contract.rewardMult - 1));
      zReward += extraZ;
      expReward += extraExp;
      let doubledFirst = false;
      for (const [matId, baseQty] of Object.entries(contract.bonusMaterials)) {
        const bonusMult = hasBountyMod && bountyDone && !doubledFirst ? 2 : 1;
        if (bonusMult === 2) doubledFirst = true;
        const qty = baseQty * bonusMult;
        state.materials = addMaterial(state.materials, matId, qty);
        gainedNames.push(
          `📜${MATERIALS[matId]?.name ?? matId}×${qty}${bonusMult === 2 ? '(悬赏翻倍!)' : ''}`
        );
      }
      if (contract.guaranteedDecoTier && contract.guaranteedDecoCount) {
        const pool = DECORATION_POOL_BY_TIER[contract.guaranteedDecoTier];
        for (let d = 0; d < contract.guaranteedDecoCount; d++) {
          const decoId = pool[Math.floor(rng() * pool.length) % pool.length];
          if (decoId && DECORATIONS[decoId]) {
            state.ownedDecorations = {
              ...state.ownedDecorations,
              [decoId]: (state.ownedDecorations?.[decoId] ?? 0) + 1,
            };
            gainedNames.push(`📜保底💎${DECORATIONS[decoId].name}`);
          }
        }
      }
      state.investigations = consumeInvestigationUse(state, contract.id);
      state.activeInvestigation = null;
      state.logs = pushLog(
        state.logs,
        'crit',
        `📜 【生态调查达成！】完成【${contract.title}】${
          hasBountyMod ? (bountyDone ? '（悬赏条件达成 · 稀有报酬翻倍！）' : '（未触发附加悬赏）') : ''
        }！`,
        now
      );
    }
  }

  // Automatic Gold Crown Bonus Payout!
  const crown = combat.monsterCrown ?? 'none';
  if (crown === 'gold_large') {
    const rareDrop =
      monster.drops.find((d) => MATERIALS[d.materialId]?.category === 'rare') ?? monster.drops[0];
    if (rareDrop) {
      state.materials = addMaterial(state.materials, rareDrop.materialId, 1);
      gainedNames.push(`👑大金冠追加:${MATERIALS[rareDrop.materialId]?.name ?? rareDrop.materialId}×1`);
    }
  } else if (crown === 'gold_small') {
    const tier: 1 | 2 | 3 =
      combat.difficulty === 'tempered' ? 3 : combat.difficulty === 'high' ? 2 : 1;
    const pool = DECORATION_POOL_BY_TIER[tier];
    const decoId = pool[Math.floor(rng() * pool.length) % pool.length];
    if (decoId && DECORATIONS[decoId]) {
      state.ownedDecorations = {
        ...state.ownedDecorations,
        [decoId]: (state.ownedDecorations?.[decoId] ?? 0) + 1,
      };
      gainedNames.push(`👑小金冠追加:💎${DECORATIONS[decoId].name}`);
    }
  }

  state.zenny += zReward;
  const crownPtsMult = crown === 'gold_large' || crown === 'gold_small' ? 1.5 : crown === 'silver_large' ? 1.25 : 1;
  state.guildPoints += Math.round(monster.rank * 25 * diff.rewardMult * crownPtsMult);
  state.totalKills += 1;

  // Automatic Weapon Mastery EXP & Talent Points!
  const victoryWeapon = resolveWeapon(state, state.equippedWeaponId);
  const masteryBefore = getWeaponMasteryProgress(state, victoryWeapon.type);
  const masteryGain = Math.max(20, Math.round(monster.rank * 35 * diff.rewardMult));
  state.weaponMasteryExp = {
    ...(state.weaponMasteryExp ?? {}),
    [victoryWeapon.type]: (state.weaponMasteryExp?.[victoryWeapon.type] ?? 0) + masteryGain,
  };
  const masteryAfter = getWeaponMasteryProgress(state, victoryWeapon.type);
  if (masteryAfter.level > masteryBefore.level) {
    state.logs = pushLog(
      state.logs,
      'crit',
      `🌳 【武器熟练度升级！】${WEAPON_TYPE_META[victoryWeapon.type].name} 熟练度升至 Lv.${masteryAfter.level}（获得 +${
        masteryAfter.level - masteryBefore.level
      } 天赋点，可在工坊点亮流派天赋树！）`,
      now
    );
  }

  // Auto Hunt Streak & FEVER Mode (100% passive!)
  state.huntStreak = (state.huntStreak ?? 0) + 1;
  state.bestHuntStreak = Math.max(state.bestHuntStreak ?? 0, state.huntStreak);
  if (state.huntStreak === 5) {
    state.logs = pushLog(
      state.logs,
      'crit',
      '🔥 【5连猎达成 · FEVER 狂热暴走！】全自动激活：会心+10%、攻速持续飙升、稀世掉率+15%、金冠概率大幅提升！',
      now
    );
  } else if (state.huntStreak > 5 && state.huntStreak % 5 === 0) {
    state.logs = pushLog(
      state.logs,
      'crit',
      `🔥 【${state.huntStreak} 连猎狂热！】手感火热，攻速与爆率持续拉满！`,
      now
    );
  }

  const wasTemperedUnlocked = isTemperedUnlocked(state);
  const isNewRecord = prevRec.fastestMs === null || combat.elapsedMs < prevRec.fastestMs;
  const sizeCm = combat.monsterSizeCm;
  let newSizeRecord: 'smallest' | 'largest' | null = null;
  let nextSmallest = prevRec.smallestCm ?? null;
  let nextLargest = prevRec.largestCm ?? null;
  if (typeof sizeCm === 'number' && sizeCm > 0) {
    if (nextSmallest === null || sizeCm < nextSmallest) {
      nextSmallest = sizeCm;
      if (prevRec.smallestCm !== undefined && prevRec.smallestCm !== null) newSizeRecord = 'smallest';
    }
    if (nextLargest === null || sizeCm > nextLargest) {
      nextLargest = sizeCm;
      if (prevRec.largestCm !== undefined && prevRec.largestCm !== null) newSizeRecord = 'largest';
    }
  }
  let newCrownUnlocked: 'gold_small' | 'gold_large' | 'silver_large' | null = null;
  const hasSmallGold = Boolean(prevRec.hasSmallGold) || crown === 'gold_small';
  const hasLargeSilver = Boolean(prevRec.hasLargeSilver) || crown === 'silver_large' || crown === 'gold_large';
  const hasLargeGold = Boolean(prevRec.hasLargeGold) || crown === 'gold_large';
  if (crown === 'gold_small' && !prevRec.hasSmallGold) newCrownUnlocked = 'gold_small';
  else if (crown === 'gold_large' && !prevRec.hasLargeGold) newCrownUnlocked = 'gold_large';
  else if (crown === 'silver_large' && !prevRec.hasLargeSilver && !prevRec.hasLargeGold) newCrownUnlocked = 'silver_large';

  const updatedRec = {
    ...prevRec,
    kills: prevRec.kills + 1,
    highRankKills: prevRec.highRankKills + (combat.difficulty === 'high' ? 1 : 0),
    temperedKills: prevRec.temperedKills + (combat.difficulty === 'tempered' ? 1 : 0),
    fastestMs: isNewRecord ? combat.elapsedMs : prevRec.fastestMs,
    smallestCm: nextSmallest,
    largestCm: nextLargest,
    hasSmallGold,
    hasLargeSilver,
    hasLargeGold,
  };
  state.codex = {
    ...state.codex,
    [monster.id]: updatedRec,
  };
  const researchAfter = getMonsterResearchInfo(updatedRec);
  const researchLeveledUp = researchAfter.level > researchBefore.level;
  if (newCrownUnlocked === 'gold_small' || newCrownUnlocked === 'gold_large') {
    const nextCrowns = computeCrownSummary(state.codex);
    state.logs = pushLog(
      state.logs,
      'crit',
      `👑 【新金冠点亮！】记录【${monster.name}】${CROWN_META[newCrownUnlocked].label}（${
        sizeCm ? formatSizeCm(sizeCm) : ''
      }）！金冠墙 ${nextCrowns.totalGoldCount}/${nextCrowns.totalPossible}（全队永久攻+${nextCrowns.attackPctBonus}%）！`,
      now
    );
  }
  if (researchLeveledUp) {
    state.logs = pushLog(
      state.logs,
      'crit',
      `📖 【生态研究升级！】对【${monster.name}】研究升至 Lv.${researchAfter.level}（看破增伤 +${researchAfter.damageBonusPct}% · 掉率 +${researchAfter.dropBonusPct}%）！`,
      now
    );
  }
  if (monster.id === 'zoh_shia' && prevRec.kills === 0) {
    state.logs = pushLog(
      state.logs,
      'crit',
      '🌟 【下位主线通关！】成功击败下位最终BOSS【白炽龙】！【上位任务】与全 30 套【上位装备 (α)】全面解禁！',
      now
    );
  }
  if (!wasTemperedUnlocked && isTemperedUnlocked(state)) {
    state.logs = pushLog(
      state.logs,
      'crit',
      '🔥 【历战个体解禁！】成功讨伐上位终局强敌，最高难度【历战个体】已全面开放！',
      now
    );
  }

  state.lastDefeat = null;
  state.lastVictory = {
    report: combat.report,
    id: makeId('vic'),
    monsterId: monster.id,
    monsterName: monster.name,
    difficulty: combat.difficulty,
    outcome,
    elapsedMs: combat.elapsedMs,
    isNewRecord,
    maxSingleHit: combat.maxSingleHit ?? 0,
    headBroken: Boolean(combat.headBroken),
    partBroken: combat.partBroken,
    tailSevered: combat.tailSevered,
    clashesWon: combat.clashesWon ?? 0,
    zennyGained: zReward,
    expGained: expReward,
    rewards: gainedNames,
    createdAt: now,
    sizeCm,
    crown,
    newCrownUnlocked,
    newSizeRecord,
    researchLevel: researchAfter.level,
    researchLeveledUp,
  };

  const hrRes = awardHrExp(state.hr, state.hrExp, expReward, state.logs, now);
  state.hr = hrRes.hr;
  state.hrExp = hrRes.hrExp;
  const npcRes = awardNpcExp(state, Math.round(expReward * 0.6), hrRes.logs, now);
  state.npcLevels = npcRes.npcLevels;
  state.npcExp = npcRes.npcExp;
  const verb = outcome === 'captured' ? '捕获成功' : '讨伐成功';
  const lootWord = outcome === 'captured' ? '捕获报酬' : '剥取';
  state.logs = pushLog(
    npcRes.logs,
    'loot',
    `🏆 【${diff.shortLabel}${verb}】${monster.name}(${(combat.elapsedMs / 1000).toFixed(
      1
    )}s) +${zReward}z | ${lootWord}：${gainedNames.join('、') || '无'}`,
    now
  );

  state.hunterHp = Math.min(stats.maxHp, state.hunterHp + Math.round(stats.maxHp * 0.4));
  state.combat = null;
  state.phaseProgressMs = 0;

  if (state.mode === 'hunt') {
    state.phase = 'tracking';
    state.phaseDurationMs = TRACKING_DURATION_MS;
    if (!state.activeEvent && rng() < 0.14) {
      const evt = spawnRandomEvent(monster.zoneId, rng);
      if (evt) state.activeEvent = evt;
    }
  } else {
    state.phase = 'gathering';
    state.phaseDurationMs = GATHER_DURATION_MS;
  }

  return state;
}

function computeStatusThreshold(
  monster: MonsterDefinition,
  difficulty: HuntDifficulty,
  status: StatusType,
  procs: number
): number {
  const base =
    status === 'blast' ? 95 : status === 'poison' ? 115 : status === 'paralysis' ? 140 : 145;
  const rankScale = 1 + (monster.rank - 1) * 0.16;
  const diffScale = difficulty === 'tempered' ? 1.45 : difficulty === 'high' ? 1.2 : 1;
  let affinityMult = 1;
  if (status === 'poison' && (monster.id === 'rompopolo' || monster.id === 'gypceros')) {
    affinityMult = 1.55;
  } else if (status === 'paralysis' && monster.id === 'nerscylla') {
    affinityMult = 0.75;
  } else if (status === 'paralysis' && monster.id === 'lala_barina') {
    affinityMult = 1.45;
  } else if (status === 'sleep' && monster.id === 'nerscylla') {
    affinityMult = 1.45;
  }
  const escalation = 1 + procs * 0.45;
  return Math.max(60, Math.round(base * rankScale * diffScale * affinityMult * escalation));
}

export function stepGameState(
  prevState: GameState,
  rawDeltaMs: number,
  rng: () => number = Math.random,
  now: number = Date.now()
): StepResult {
  const deltaMs = Math.min(2000, Math.max(0, rawDeltaMs)) * prevState.gameSpeed;
  if (deltaMs <= 0) return { state: prevState, floatingDamages: [] };

  // 防止加速或掉帧使一次更新跨过多个攻击窗口。
  if (deltaMs > 300) {
    const steps = Math.ceil(deltaMs / 300);
    let state = prevState;
    const floatingDamages: FloatingDamage[] = [];
    for (let i = 0; i < steps; i++) {
      const step = stepGameState(state, deltaMs / steps / prevState.gameSpeed, rng, now);
      state = step.state;
      floatingDamages.push(...step.floatingDamages);
    }
    return { state, floatingDamages };
  }
  let state: GameState = { ...prevState, lastSavedAt: now };
  const floatingDamages: FloatingDamage[] = [];
  const stats = computeHunterStats(state);
  const npc = SUPPORT_NPCS[state.activeNpcId];
  const npcLv = state.npcLevels[state.activeNpcId] ?? 1;
  const hasGore = stats.activeSetBonuses.some((s) => s.id === 'gore_eclipse');

  if (state.hunterHp > stats.maxHp) state.hunterHp = stats.maxHp;

  // 0. SOS flare cooldown and passive regeneration
  state.sosCooldownMs = Math.max(0, (state.sosCooldownMs ?? 0) - deltaMs);
  if ((state.sosFlares ?? 0) < SOS_FLARE_LIMIT) {
    state.sosFlareRegenMs = (state.sosFlareRegenMs ?? SOS_REGEN_MS) - deltaMs;
    if (state.sosFlareRegenMs <= 0) {
      state.sosFlares = Math.min(SOS_FLARE_LIMIT, (state.sosFlares ?? 0) + 1);
      state.sosFlareRegenMs = SOS_REGEN_MS;
    }
  } else {
    state.sosFlareRegenMs = SOS_REGEN_MS;
  }

  // 1. Dynamic Wilds Weather rotation
  state.weatherTimerMs -= deltaMs;
  if (state.weatherTimerMs <= 0) {
    state.weatherTimerMs = WEATHER_DURATION_MS;
    const nextWeatherByZone = { ...state.weatherByZone };
    for (const zid of Object.keys(nextWeatherByZone) as ZoneId[]) {
      const idx = WEATHER_CYCLE.indexOf(nextWeatherByZone[zid]);
      nextWeatherByZone[zid] = WEATHER_CYCLE[(idx + 1) % WEATHER_CYCLE.length];
    }
    state.weatherByZone = nextWeatherByZone;
    const activeZone = ZONES[state.activeZoneId];
    const newPhase = nextWeatherByZone[state.activeZoneId];
    const wInfo = activeZone.weatherInfo[newPhase];
    if (!state.activeInvestigation) {
      state.investigations = generateInvestigations(state, rng);
    }
    state.logs = pushLog(
      state.logs,
      newPhase === 'inclemency' ? 'danger' : 'system',
      `☁ ${activeZone.name}气候更迭 →【${wInfo.name}】：${wInfo.desc}（生态调查板已刷新）`,
      now
    );
  }

  if (!state.investigations || state.investigations.length === 0) {
    state.investigations = generateInvestigations(state, rng);
  }

  // 2. Active Random Event auto-countdown
  if (state.activeEvent) {
    const remaining = state.activeEvent.expiresInMs - deltaMs;
    if (remaining <= 0) {
      state = resolveRandomEventChoice(state, state.activeEvent.autoChoiceIndex, true, rng, now);
    } else {
      state.activeEvent = { ...state.activeEvent, expiresInMs: remaining };
    }
  }

  // 休整也消耗同一场战斗的时间。到点优先结算，不允许本帧再攻击或发奖。
  if (state.combat && (state.phase === 'combat' || state.phase === 'resting')) {
    const c = state.combat;
    const before = c.limitMs - c.elapsedMs;
    const remaining = before - deltaMs;
    const name = MONSTERS[c.monsterId].name;
    const hunt = c.source === 'targeted';
    if (remaining <= .000001) {
      if (state.activeInvestigation) {
        const invTitle = state.activeInvestigation.contract.title;
        state.investigations = consumeInvestigationUse(state, state.activeInvestigation.contract.id);
        state.activeInvestigation = null;
        state.logs = pushLog(
          state.logs,
          'danger',
          `☠ 【调查超时失败】未能限时完成【${invTitle}】（契约次数 -1），恢复常规挂机。`,
          now
        );
      } else {
        state.logs = pushLog(state.logs, hunt ? 'danger' : 'system', hunt
          ? '【讨伐超时】' + name + ' 未被击败，任务失败，重新寻迹。'
          : '【怪物离场】' + name + ' 离开了原野，未获得讨伐奖励。', now);
      }
      if (hunt) {
        state.lastDefeat = {
          report: c.report,
          id: makeId('def'),
          monsterId: c.monsterId,
          monsterName: name,
          difficulty: c.difficulty,
          reason: 'timeout',
          elapsedMs: c.limitMs,
          remainingHpPct: Math.max(1, Math.round((c.monsterHp / Math.max(1, c.monsterMaxHp)) * 100)),
          cartsUsed: c.cartsUsed,
          maxCarts: c.maxCarts,
          partBroken: c.partBroken,
        };
      }
      state.combat = null;
      if (state.phase !== 'resting') {
        state.phase = state.mode === 'hunt' ? 'tracking' : 'gathering';
        state.phaseProgressMs = 0;
        state.phaseDurationMs = state.mode === 'hunt' ? TRACKING_DURATION_MS : GATHER_DURATION_MS;
        return { state, floatingDamages };
      }
    } else {
      for (const seconds of hunt ? [30, 10] : [10]) {
        if (before > seconds * 1000 && remaining <= seconds * 1000) {
          state.logs = pushLog(state.logs, 'danger', name + (hunt ? ' · 讨伐剩余 ' : ' · 即将离场，剩余 ') + seconds + ' 秒！', now);
        }
      }
      if (state.phase === 'resting') state.combat = { ...c, elapsedMs: c.elapsedMs + deltaMs };
    }
  }

  // 3. Resting phase (after carting 1/3 or 2/3, resume same monster; after 3/3 quest fail, fresh loop!)
  if (state.phase === 'resting') {
    state.phaseProgressMs += deltaMs;
    const healRate = (stats.maxHp / RESTING_DURATION_MS) * deltaMs;
    state.hunterHp = Math.min(stats.maxHp, state.hunterHp + healRate);
    if (state.phaseProgressMs >= RESTING_DURATION_MS) {
      state.hunterHp = stats.maxHp;
      state.phaseProgressMs = 0;
      if (state.combat) {
        // Returning from 1st/2nd cart to finish the fight!
        state.phase = 'combat';
        state.combat = {
          ...state.combat,
          ...freshStamina(),
          potionCooldownMs: 0, actionLockMs: 0, weaponCooldownMs: 0,
          talentHits: 0, talentChain: 0, storedHits: 0, aerialStacks: 0, powder: 0, riposteMs: 0,
          weaponStage: 0, weaponGauge: 0, weaponSpecialBuffMs: 0,
          hunterRedHp: 0,
          bigAttackChargeMs: 0,
          monsterNextAttackMs: 1400,
        };
        state.logs = pushLog(
          state.logs,
          'system',
          `⛺ 营地紧急补给完毕，重新投入战斗！（已力尽 ${state.combat.cartsUsed}/${state.combat.maxCarts}）`,
          now
        );
      } else if (state.mode === 'hunt') {
        state.phase = 'tracking';
        state.phaseDurationMs = TRACKING_DURATION_MS;
        state.logs = pushLog(state.logs, 'system', '⛺ 休整完毕，重新出发寻迹！', now);
      } else {
        state.phase = 'gathering';
        state.phaseDurationMs = GATHER_DURATION_MS;
        state.logs = pushLog(state.logs, 'system', '⛺ 休整完毕，重新投入原野采集！', now);
      }
    }
    return { state, floatingDamages };
  }

  // 4. Gathering phase
  if (state.phase === 'gathering') {
    if (state.hunterHp < stats.maxHp) {
      state.hunterHp = Math.min(stats.maxHp, state.hunterHp + (stats.maxHp * 0.04 * deltaMs) / 1000);
    }

    state.phaseProgressMs += deltaMs;
    if (state.phaseProgressMs >= state.phaseDurationMs) {
      state.phaseProgressMs = 0;
      state.phaseDurationMs = GATHER_DURATION_MS;

      const zone = ZONES[state.activeZoneId];
      const weather = state.weatherByZone[state.activeZoneId];
      const wInfo = zone.weatherInfo[weather];
      const diff = DIFFICULTY_META[state.difficulty];

      const picked = pickWeighted(gatherPoolForDifficulty(state.activeZoneId, state.difficulty), rng);
      const baseQty = randInt(picked.minQty, picked.maxQty, rng);
      const bonusMult =
        wInfo.gatherMultiplier *
        (1 + stats.gatherBonusPct / 100) *
        (picked.plentyBonus && weather === 'plenty' ? 1.25 : 1);
      let finalQty = Math.max(1, Math.round(baseQty * bonusMult * 1.45));
      if (state.activeNpcId === 'mina' && rng() < 0.25) finalQty += 1;

      state.materials = addMaterial(state.materials, picked.materialId, finalQty);
      state.totalGathers += 1;
      const guildPts = randInt(10, 20, rng);
      const zGain = Math.round((randInt(28, 58, rng) + state.hr * 6) * diff.rewardMult);
      state.guildPoints += guildPts;
      state.zenny += zGain;
      const hrRes = awardHrExp(state.hr, state.hrExp, 12 + state.hr * 3, state.logs, now);
      state.hr = hrRes.hr;
      state.hrExp = hrRes.hrExp;
      state.logs = pushLog(
        hrRes.logs,
        'gather',
        `⛏ 在${zone.name}采得 ${MATERIALS[picked.materialId]?.name ?? picked.materialId} ×${finalQty}（+${zGain}z）`,
        now
      );

      // Roll for Monster Encounter (relaxed pacing)
      const encounterRate = Math.min(0.32, Math.max(0.08, 0.15 + wInfo.encounterRateBonus));
      if (rng() < encounterRate) {
        const monster = pickZoneMonster(state.activeZoneId, weather, state.hr, rng);
        const shouldEvade =
          state.encounterPolicy === 'evade_all' ||
          (state.encounterPolicy === 'skip_apex' && Boolean(monster.isApex));

        if (shouldEvade) {
          state.logs = pushLog(
            state.logs,
            'system',
            `🦅 遭遇【${monster.name}】！按策略骑乘鹭鹰龙迅速脱离，继续采集。`,
            now
          );
        } else {
          state.phase = 'combat';
          state.combat = createCombatState(monster, state.difficulty, 'encounter', hasGore, 1, null, {
            weather,
            record: state.codex?.[monster.id],
            huntStreak: state.huntStreak ?? 0,
            rng,
          });
          const cTag =
            state.combat.monsterCrown && state.combat.monsterCrown !== 'none'
              ? `【${CROWN_META[state.combat.monsterCrown].short} ${formatSizeCm(state.combat.monsterSizeCm ?? 0)}】`
              : '';
          state.logs = pushLog(
            state.logs,
            cTag ? 'crit' : 'danger',
            `${cTag ? '👑 ' : '⚠ '}${diff.shortLabel}遭遇战！${cTag}【${monster.name}】现身，与【${npc.name}】迎击！`,
            now
          );
          return { state, floatingDamages };
        }
      } else if (!state.activeEvent && rng() < 0.16) {
        const evt = spawnRandomEvent(state.activeZoneId, rng);
        if (evt) {
          state.activeEvent = evt;
          state.logs = pushLog(state.logs, 'event', `✦ 触发随机事件【${evt.title}】！`, now);
        }
      }
    }
    return { state, floatingDamages };
  }

  // 5. Tracking phase (Targeted Hunt)
  if (state.phase === 'tracking') {
    if (state.hunterHp < stats.maxHp) {
      state.hunterHp = Math.min(stats.maxHp, state.hunterHp + (stats.maxHp * 0.08 * deltaMs) / 1000);
    }
    state.phaseProgressMs += deltaMs;
    if (state.phaseProgressMs >= state.phaseDurationMs) {
      state.phaseProgressMs = 0;
      const target = MONSTERS[state.targetMonsterId] ?? MONSTERS.chatacabra;
      state.activeZoneId = target.zoneId;
      state.phase = 'combat';
      state.combat = createCombatState(
        target,
        state.difficulty,
        'targeted',
        hasGore,
        1,
        state.activeInvestigation,
        {
          weather: state.weatherByZone[target.zoneId],
          record: state.codex?.[target.id],
          huntStreak: state.huntStreak ?? 0,
          rng,
        }
      );
      const cTag =
        state.combat.monsterCrown && state.combat.monsterCrown !== 'none'
          ? `【${CROWN_META[state.combat.monsterCrown].short} ${formatSizeCm(state.combat.monsterSizeCm ?? 0)}】`
          : '';
      state.logs = pushLog(
        state.logs,
        cTag ? 'crit' : 'combat',
        `${cTag ? '👑 稀世体型出没！' : '🎯 '}锁定${cTag}【${DIFFICULTY_META[state.difficulty].shortLabel}·${target.name}】（斩${target.hitzones.slash}/打${target.hitzones.blunt}/弹${target.hitzones.ammo}），${matchText(target, stats.element, stats.status)}，讨伐开始！`,
        now
      );
    }
    return { state, floatingDamages };
  }

  // ===== 6. COMBAT PHASE =====
  if (state.phase === 'combat' && state.combat) {
    const monster = MONSTERS[state.combat.monsterId] ?? MONSTERS.chatacabra;
    const zone = ZONES[monster.zoneId];
    const weather = state.weatherByZone[monster.zoneId];
    const wInfo = zone.weatherInfo[weather];
    const weapon = resolveWeapon(state, state.equippedWeaponId);
    const diff = DIFFICULTY_META[state.combat.difficulty];
    const invMods = state.activeInvestigation?.contract.modifiers ?? [];
    const hasIronShell = invMods.includes('iron_shell');
    const hasFrenziedAtk = invMods.includes('frenzied_atk');
    const hasNoSos = invMods.includes('no_sos');
    const research = getMonsterResearchInfo(state.codex?.[monster.id]);
    const researchPartMult = 1 + research.partBonusPct / 100;
    const talents = computeWeaponTalentEffects(state, weapon.type);
    const factor = elementMatch(monster, stats.element).multiplier;
    const highResist = stats.element !== 'none' && (monster.elemHitzones[stats.element] ?? 0) === 0;
    if (highResist && !state.combat.elapsedMs) {
      state.logs = pushLog(state.logs, 'danger', monster.name + ' · ' + matchText(monster, stats.element) + '，可更换克制武器提升输出。', now);
    }

    let combat: ActiveCombatState = {
      ...state.combat,
      report: { ...(state.combat.report ?? newReport()) },
      elapsedMs: state.combat.elapsedMs + deltaMs,
      potionCooldownMs: Math.max(0, state.combat.potionCooldownMs - deltaMs),
      weaponCooldownMs: Math.max(0, state.combat.weaponCooldownMs - deltaMs),
      actionLockMs: Math.max(0, state.combat.actionLockMs - deltaMs),
      stunRemainingMs: Math.max(0, state.combat.stunRemainingMs - deltaMs),
      paralyzeRemainingMs: Math.max(0, state.combat.paralyzeRemainingMs - deltaMs),
      poisonRemainingMs: Math.max(0, (state.combat.poisonRemainingMs ?? 0) - deltaMs),
      sleepRemainingMs: Math.max(0, (state.combat.sleepRemainingMs ?? 0) - deltaMs),
      kaiBuffRemainingMs: Math.max(0, state.combat.kaiBuffRemainingMs - deltaMs),
      minaBuffRemainingMs: Math.max(0, state.combat.minaBuffRemainingMs - deltaMs),
      counterstrikeRemainingMs: Math.max(0, state.combat.counterstrikeRemainingMs - deltaMs),
      doshagumaMightRemainingMs: Math.max(0, state.combat.doshagumaMightRemainingMs - deltaMs),
      burstRemainingMs: Math.max(0, state.combat.burstRemainingMs - deltaMs),
      weaponSpecialBuffMs: Math.max(0, (state.combat.weaponSpecialBuffMs ?? 0) - deltaMs),
      hunterRedHp: Math.max(0, state.combat.hunterRedHp - (deltaMs / 1000) * 3.8),
      hunterNextAttackMs: state.combat.hunterNextAttackMs - deltaMs,
      monsterNextAttackMs:
        state.combat.monsterNextAttackMs -
        deltaMs *
          (state.combat.actPhase === 'dying' ? 1.12 : 1) *
          (state.combat.monsterCrown === 'gold_small' ? 1.06 : 1),
      npcNextAttackMs: state.combat.npcNextAttackMs - deltaMs,
      npcSkillCooldownMs: state.combat.npcSkillCooldownMs - deltaMs,
      palicoCooldownMs: state.combat.palicoCooldownMs - deltaMs,
    };

    const tactics = currentTactics(state, weapon.type);
    combat.downMs = Math.max(0, combat.downMs - deltaMs);
    if (tickBooks(combat, deltaMs, tactics.scrolls)) {
      const label = combat.book === 'red' ? '朱之书' : '苍之书';
      floatingDamages.push({ id: makeId('swap'), value: label, xPct: 30, createdAt: now });
    }

    // 3-Act Climax Combat Drama (100% Automatic Idle Resolution — zero manual QTE!)
    if (!combat.roarDone) {
      combat.roarDone = true;
      combat.actPhase = 'opening';
      state.logs = pushLog(
        state.logs,
        'combat',
        `📣 【${monster.name}】发出震耳生态咆哮！猎人压低重心迎战（第一幕 · 试探破甲）！`,
        now
      );
    }

    const hpRatio = combat.monsterHp / Math.max(1, combat.monsterMaxHp);

    // Automatic Ecological Turf War (地盘争夺双龙乱入 — 100% pure idle spectacle!)
    if (!combat.turfWarChecked && combat.elapsedMs >= 5500 && hpRatio > 0.32) {
      combat.turfWarChecked = true;
      const turfChance = weather === 'inclemency' ? 0.22 : 0.14;
      const intruders = zone.monsterPool
        .map((e) => MONSTERS[e.monsterId])
        .filter((m): m is MonsterDefinition => Boolean(m) && m.id !== monster.id);
      if (intruders.length > 0 && rng() < turfChance) {
        const sortedIntruders = [...intruders].sort((a, b) => (b.isApex ? 1 : 0) - (a.isApex ? 1 : 0) || b.rank - a.rank);
        const intruder = sortedIntruders[Math.floor(rng() * Math.min(3, sortedIntruders.length))];
        const turfDmg = Math.max(80, Math.round(combat.monsterMaxHp * 0.2));
        deal(combat, Math.min(combat.monsterHp - 1, turfDmg), 'environment');
        combat.downMs = Math.max(combat.downMs, 3200);
        if (combat.bigAttackChargeMs) punish(combat, 3600, '打断 · 破绽');

        // Auto-drop a shiny Turf War reward straight into inventory!
        const shinyMatId =
          combat.difficulty === 'tempered'
            ? rng() < 0.45
              ? 'artian_part_r8'
              : 'heavy_armor_sphere'
            : combat.difficulty === 'high'
              ? rng() < 0.45
                ? 'orichalcite'
                : 'armor_sphere_plus'
              : 'armor_sphere';
        const shinyQty = shinyMatId === 'artian_part_r8' ? 1 : 2;
        state.materials = addMaterial(state.materials, shinyMatId, shinyQty);
        const bonusLootText = `${MATERIALS[shinyMatId]?.name ?? shinyMatId}×${shinyQty}`;

        combat.turfWar = {
          intruderId: intruder.id,
          intruderName: intruder.name,
          damage: turfDmg,
          bonusLootText,
          triggeredAt: now,
        };
        floatingDamages.push({
          id: makeId('turf'),
          value: turfDmg,
          isCrit: true,
          isFocusStrike: true,
          label: `⚡地盘争夺·${intruder.name}!`,
          xPct: 62,
          createdAt: now,
        });
        state.logs = pushLog(
          state.logs,
          'crit',
          `⚡ 【生态地盘争夺！】${intruder.name} 突然空降乱入与 ${monster.name} 激战！轰掉 ${turfDmg} 血量并震落闪光掉落物【${bonusLootText}】！`,
          now
        );
      }
    }

    if (hpRatio <= 0.2) {
      combat.actPhase = 'dying';
      combat.dyingTimerMs = (combat.dyingTimerMs ?? 0) + deltaMs;
      if (!combat.dyingAnnounced) {
        combat.dyingAnnounced = true;
        state.logs = pushLog(
          state.logs,
          'danger',
          `💀 【${monster.name}】亮起濒死骷髅头！退守巢穴展开最后死斗（攻速+12%）——${
            state.finishPolicy === 'capture' ? '猎人准备自动设陷捕获！' : '猎人蓄力准备自动绝命终结！'
          }`,
          now
        );
      }
      if (state.finishPolicy === 'capture' && combat.dyingTimerMs >= 1200) {
        combat.monsterHp = 0;
        floatingDamages.push({
          id: makeId('autocap'),
          value: 'CAPTURED!',
          isFocusStrike: true,
          label: '🕸自动设陷捕获',
          xPct: 62,
          createdAt: now,
        });
        state.logs = pushLog(
          state.logs,
          'crit',
          `🕸 自动触发麻痹陷阱+捕获用麻醉玉！成功活捉濒死的【${monster.name}】（追加稀有报酬）！`,
          now
        );
        finalizeVictory(state, combat, monster, 'captured', rng, now);
        return { state, floatingDamages };
      }
      if (state.finishPolicy !== 'capture' && !combat.finalStrikeUsed && combat.dyingTimerMs >= 800) {
        combat.finalStrikeUsed = true;
        const finHit = calculateHunterHit(
          stats,
          monster,
          combat,
          { isFocusStrike: true, weaponMotionMult: 1.45, extraTag: '绝命全力一击!' },
          rng
        );
        deal(combat, finHit.damage);
        combat.maxSingleHit = Math.max(combat.maxSingleHit ?? 0, finHit.damage);
        floatingDamages.push({
          id: makeId('autofin'),
          value: finHit.damage,
          isCrit: true,
          isFocusStrike: true,
          label: '⚔绝命全力一击!',
          xPct: 64,
          createdAt: now,
        });
        state.logs = pushLog(
          state.logs,
          'crit',
          `⚔ 倾尽全力的自动绝命一击！狠狠劈向濒死的【${monster.name}】，爆出 ${finHit.damage} 终结伤害！`,
          now
        );
        if (combat.monsterHp <= 0) {
          finalizeVictory(state, combat, monster, 'slain', rng, now);
          return { state, floatingDamages };
        }
      }
    } else if (hpRatio <= 0.62) {
      combat.actPhase = 'climax';
      if (!combat.clashTriggered && hpRatio <= 0.58 && (monster.rank >= 2 || combat.difficulty !== 'low')) {
        combat.clashTriggered = true;
        const recDef = recommendedDefense(monster, combat.difficulty);
        const defRatio = stats.defense / Math.max(1, recDef);
        const winChance = Math.max(
          0.22,
          Math.min(0.92, 0.42 + (defRatio - 0.85) * 0.45 + (tactics.counter + tactics.dodge) * 0.002)
        );
        if (rng() < winChance) {
          const clashHit = calculateHunterHit(
            stats,
            monster,
            combat,
            { isFocusStrike: true, weaponMotionMult: 1.25, extraTag: '自动角力压制!' },
            rng
          );
          deal(combat, clashHit.damage);
          combat.maxSingleHit = Math.max(combat.maxSingleHit ?? 0, clashHit.damage);
          combat.clashesWon = (combat.clashesWon ?? 0) + 1;
          combat.downMs = Math.max(combat.downMs, 3800);
          if (combat.bigAttackChargeMs) punish(combat, 3600, '打断 · 破绽');
          combat.stamina = Math.min(100, combat.stamina + 25);
          combat.exhausted = false;
          combat.lastDefense = '自动角力压制';
          floatingDamages.push({
            id: makeId('aclash'),
            value: clashHit.damage,
            isCrit: true,
            isFocusStrike: true,
            label: '⚡自动相杀压制!',
            xPct: 60,
            createdAt: now,
          });
          state.logs = pushLog(
            state.logs,
            'crit',
            `⚡ 【荒野角力相杀】猎人稳住架势自动压制【${monster.name}】！震飞倒地 3.8s 并爆出 ${clashHit.damage} 伤害！`,
            now
          );
          if (combat.monsterHp <= 0) {
            finalizeVictory(state, combat, monster, 'slain', rng, now);
            return { state, floatingDamages };
          }
        } else {
          const clashDmg = Math.max(8, Math.round(stats.maxHp * (defRatio < 0.85 ? 0.16 : 0.09)));
          state.hunterHp = Math.max(1, state.hunterHp - clashDmg);
          combat.hunterRedHp = Math.min(stats.maxHp * 0.45, combat.hunterRedHp + clashDmg * 0.65);
          combat.lastDefense = '角力硬拼';
          if ((stats.skills.counterstrike ?? 0) > 0) combat.counterstrikeRemainingMs = 35_000;
          floatingDamages.push({
            id: makeId('aclash_hit'),
            value: `-${clashDmg}`,
            isIncoming: true,
            label: '角力硬拼!',
            xPct: 32,
            createdAt: now,
          });
          state.logs = pushLog(
            state.logs,
            'danger',
            `⚔ 【荒野角力硬拼】${monster.name}蛮力震退猎人（-${clashDmg}HP）${
              defRatio < 0.85 ? '，防具阶位偏低较吃亏！' : '，双方拉开架势继续死斗！'
            }`,
            now
          );
        }
      }
    }

    const demon = weapon.type === 'dual_blades' && combat.weaponStage > 0;
    recoverStamina(combat, deltaMs, demon);
    if (demon && (combat.exhausted || combat.stamina <= tactics.plan.reserve)) {
      combat.weaponCooldownMs = 4000;
      combat.weaponStage = combat.weaponGauge = combat.weaponSpecialBuffMs = 0;
    }
    if (advanceThreat(combat, state, stats, deltaMs)) {
      const move = signatureMove(combat);
      state.logs = pushLog(state.logs, 'danger', move.name + ' · ' + move.hint, now);
    }
    const intent = intentFor(tactics, monster, combat, state.hunterHp / stats.maxHp);
    const mightMs = stats.activeSetBonuses.some(s => (s.id === 'doshaguma_might' || s.id === 'guardian_doshaguma') && s.pieces >= 4) ? 25_000 : 20_000;
    const dotRate = stats.activeSetBonuses.reduce((maxRate, s) => {
      if (s.id === 'rompopolo') return Math.max(maxRate, s.pieces >= 4 ? 0.08 : 0.04);
      if (s.id === 'rathian') return Math.max(maxRate, s.pieces >= 4 ? 0.09 : 0.05);
      if (s.id === 'rathalos' && s.pieces >= 4) return Math.max(maxRate, 0.06);
      if (s.id === 'guardian_rathalos' && s.pieces >= 4) return Math.max(maxRate, 0.07);
      return maxRate;
    }, 0);
    if (dotRate > 0 && combat.venomMs) {
      const tick = Math.min(deltaMs, combat.venomMs);
      deal(combat, factor * stats.trueRaw * dotRate * tick / 1000);
      combat.venomMs -= tick;
    }

    // Authentic MH Poison Ailment DoT (18s true damage every 2s, ignores hitzones!)
    if ((combat.poisonRemainingMs ?? 0) > 0 && combat.monsterHp > 0) {
      combat.poisonTickMs = (combat.poisonTickMs ?? 2000) - deltaMs;
      if (combat.poisonTickMs <= 0) {
        combat.poisonTickMs += 2000;
        const poisonResist = monster.id === 'rompopolo' || monster.id === 'gypceros' ? 0.5 : 1;
        const poisonTickDmg = Math.max(
          12,
          Math.round((30 + monster.rank * 16) * diff.hpMult * poisonResist)
        );
        deal(combat, poisonTickDmg);
        floatingDamages.push({
          id: makeId('pois'),
          value: poisonTickDmg,
          isFlayerPop: true,
          label: '☠剧毒',
          xPct: 72,
          createdAt: now,
        });
      }
    }
    if (hasGore !== (combat.frenzyStage !== 'none')) {
      combat.frenzyStage = hasGore ? 'infected' : 'none';
      combat.frenzyTimerMs = combat.frenzyProgress = 0;
    }

    // HBG Ignition Mode (龙热机关龙弹) expiry
    if (weapon.type === 'heavy_bowgun' && combat.weaponStage === 1 && combat.weaponSpecialBuffMs <= 0) {
      combat.weaponStage = 0;
      combat.weaponGauge = 0;
    }

    // Frenzy Overcome countdown (60s duration, then re-infects if Gore set still equipped)
    if (combat.frenzyStage === 'overcome') {
      combat.frenzyTimerMs = Math.max(0, combat.frenzyTimerMs - deltaMs);
      if (combat.frenzyTimerMs <= 0 && hasGore) {
        combat.frenzyStage = 'infected';
        combat.frenzyProgress = 0;
      }
    }

    // Monster Enrage trigger on High Rank & Tempered below 68% HP (or 85% HP under frenzied_atk modifier!)
    const enrageThreshold = hasFrenziedAtk ? 0.85 : 0.68;
    if (!combat.enraged && (combat.difficulty !== 'low' || hasFrenziedAtk) && combat.monsterHp < combat.monsterMaxHp * enrageThreshold) {
      combat.enraged = true;
      state.logs = pushLog(
        state.logs,
        'danger',
        `💢 【${monster.name}】进入愤怒状态！攻速与伤害飙升${
          (stats.skills.agitator ?? 0) > 0 ? '（你的【挑战者】技能已激活！）' : ''
        }`,
        now
      );
    }

    // Environmental hazard chip damage (mitigated by adaptability)
    if (wInfo.envDamagePerTick > 0 && stats.adaptabilityLevel < 2) {
      const envMult = stats.adaptabilityLevel === 1 ? 0.4 : 1;
      const envDmg = (wInfo.envDamagePerTick * envMult * deltaMs) / 3000;
      state.hunterHp = Math.max(1, state.hunterHp - envDmg);
      // Environment tick creates tiny red HP too (authentic Resentment synergy!)
      combat.hunterRedHp = Math.min(25, combat.hunterRedHp + envDmg);
    }

    // A) Hunter attack
    const pauseForPotion = !combat.potionCooldownMs && intent.heal &&
      (state.potions > 0 || (state.autoBuyPotions && state.zenny >= POTION_PACK_COST));
    const attackReady = !pauseForPotion && !combat.actionLockMs && combat.hunterNextAttackMs <= 0 && combat.monsterHp > 0;
    if (attackReady) {
      const lock = MOVES[weapon.type].lock + (weapon.type === 'longsword' && tactics.plan.follow ? HELM.followLock : 0);
      const plunge = talents.triggers.has('plunge') && (combat.downMs > 0 || combat.stunRemainingMs > 0);
      const allowed = (plunge && tactics.plan.timing !== 'hold') || shouldBurst(tactics, monster, combat, intent, lock);
      const prevStage = combat.weaponStage;
      const prevGauge = combat.weaponGauge;
      const cycle = advanceCycle(weapon.type, combat, tactics.plan, allowed);
      const silkMove = applyBooks(combat, weapon.type, cycle, allowed, tactics.scrolls);
      if (combat.expeditionBuffs) applyRelics(combat, cycle, !!silkMove);
      if (talents.gaugeGainPct > 0 && combat.weaponGauge > prevGauge) {
        const extraG = Math.round((combat.weaponGauge - prevGauge) * (talents.gaugeGainPct / 100));
        combat.weaponGauge = Math.min(100, combat.weaponGauge + extraG);
      }

      let weaponMotionMult = cycle.motion;
      const weaponElemMult = cycle.element;
      let extraTag = cycle.tag;
      const shell = cycle.shell * (1 + talents.shellPct / 100);
      let bonusPartMult = cycle.part;
      const bonusKoMult = cycle.ko * (1 + talents.koPct / 100);
      const isSignatureHeavy = cycle.special;

      // Universal weapon finisher talent boost
      if (isSignatureHeavy && talents.finisherPct > 0) {
        weaponMotionMult *= 1 + talents.finisherPct / 100;
      }

      // 操虫棍空战升虫流: 每轮滞空叠升虫威能(上限5层, T5觉醒升至8层!), 飞天螺旋斩按层数引爆升虫巨伤!
      if (weapon.type === 'insect_glaive' && (talents.triggers.has('flight') || talents.triggers.has('lift'))) {
        const maxStacks = 5 + talents.maxAerialStacksBonus;
        if (isSignatureHeavy) {
          const stacks = combat.aerialStacks ?? 0;
          if (stacks > 0) {
            weaponMotionMult *= 1 + stacks * (talents.triggers.has('lift') ? .21 : .065);
            extraTag = `空战升虫×${stacks}!`;
            if (!talents.triggers.has('flight')) combat.aerialStacks = 0;
          }
        } else {
          combat.aerialStacks = Math.min(maxStacks, (combat.aerialStacks ?? 0) + 1);
        }
      }

      // 操虫棍走地相杀流 T5: 释放奥义保留双灯精华极速续航!
      if (
        weapon.type === 'insect_glaive' &&
        isSignatureHeavy &&
        talents.unlockedIds.includes('insect_glaive_b5')
      ) {
        combat.weaponStage = Math.max(combat.weaponStage, 2);
      }

      // 太刀圆月登龙流: 登龙/兜割标注重现圆月追击!
      if (
        weapon.type === 'longsword' &&
        isSignatureHeavy &&
        talents.signatures.has('ls_harvest_moon')
      ) {
        extraTag = '🌕圆月登龙兜割!';
      }

      let nextInterval = Math.round(stats.attackIntervalMs * cycle.delay * (tactics.preset === 'safe' ? 1.25 : 1));
      if (dotRate > 0) combat.venomMs = 4000;
      const target = choosePart(tactics, monster, weapon, combat, intent, rng);
      const route = talentAction(state, combat, stats, monster, talents, target, isSignatureHeavy, prevStage);
      weaponMotionMult *= route.motion;
      bonusPartMult *= route.part;
      nextInterval *= route.delay;
      combat.lastTarget = target;
      const zone = target === 'weak' ? 1 : monsterParts(monster).zones[target];
      nextInterval = Math.round(nextInterval * (1 - (intent.greed - 50) * .002) * (combat.exhausted ? 1.2 : 1));
      combat.hunterNextAttackMs = Math.max(combat.actionLockMs, combat.hunterNextAttackMs + nextInterval);
      combat.hitComboCount += 1;

      // 连击 (Burst) activates on combo >= 3 and refreshes 6s
      if ((stats.skills.burst ?? 0) > 0 && combat.hitComboCount >= 3) {
        combat.burstRemainingMs = 6000;
      }

      // 黑蚀龙狂龙症 (Frenzy) buildup -> Overcome!
      if (combat.frenzyStage === 'infected') {
        const antiSpeed = 1 + ([0, 0.15, 0.3, 0.45][stats.skills.antivirus ?? 0] ?? 0);
        combat.frenzyProgress += 18 * antiSpeed;
        if (combat.frenzyProgress >= 100) {
          combat.frenzyStage = 'overcome';
          combat.frenzyTimerMs = 60_000;
          combat.frenzyProgress = 100;
          state.logs = pushLog(
            state.logs,
            'crit',
            `🟣 克服狂龙症！【黑蚀龙之力】触发：60s内会心+${
              15 + ([0, 3, 6, 10][stats.skills.antivirus ?? 0] ?? 0)
            }%！`,
            now
          );
        }
      }

      const hit = calculateHunterHit(
        stats,
        monster,
        combat,
        {
          weaponMotionMult,
          weaponElemMult,
          extraTag,
          shell,
          intervalMs: nextInterval,
          zone,
          ironShell: hasIronShell,
          researchDamageBonusPct: research.damageBonusPct,
          enrageAtkPct: talents.enrageAtkPct,
          executePct: talents.executePct,
          woundBurstPct: talents.woundBurstPct,
        },
        rng
      );

      // Authentic MH 2.0x Wake-Up Hit on Sleeping Monster!
      const isWakeUpHit = (combat.sleepRemainingMs ?? 0) > 0;
      if (isWakeUpHit) {
        hit.damage = Math.round(hit.damage * 2.0);
        hit.isCrit = true;
        hit.activeSynergies.unshift('💤2×眠斩核爆!');
        combat.sleepRemainingMs = 0;
        state.logs = pushLog(
          state.logs,
          'crit',
          `💤 【2.0× 眠斩核爆！】趁【${monster.name}】熟睡精准劈下双倍重击，爆出 ${hit.damage} 伤害将其惊醒！`,
          now
        );
      }

      hit.damage = pressureHit(combat, target, hit.damage, stats.partBreakMult * bonusPartMult,
        monster.elemHitzones[stats.element] ?? 0);
      deal(combat, hit.damage);
      combat.maxSingleHit = Math.max(combat.maxSingleHit ?? 0, hit.damage);

      // Authentic MH 4 Status Ailments (1/3 hit proc buildup + escalating threshold!)
      if (stats.status !== 'none' && stats.statusValue > 0 && combat.monsterHp > 0) {
        const threshold = computeStatusThreshold(
          monster,
          combat.difficulty,
          stats.status,
          combat.statusProcs ?? 0
        );
        combat.statusThreshold = threshold;
        const statusActive =
          (stats.status === 'poison' && (combat.poisonRemainingMs ?? 0) > 0) ||
          (stats.status === 'paralysis' && combat.paralyzeRemainingMs > 0) ||
          (stats.status === 'sleep' && (combat.sleepRemainingMs ?? 0) > 0);
        const procRollChance = weapon.attackIntervalMs < 1100 ? 0.42 : 0.36;
        if (!statusActive && !isWakeUpHit && rng() < procRollChance) {
          const buildup = Math.max(
            10,
            Math.round((stats.statusValue / 10) * (weapon.attackIntervalMs < 1100 ? 1.12 : 1.32))
          );
          combat.statusProgress = (combat.statusProgress ?? 0) + buildup;
          if (combat.statusProgress >= threshold) {
            combat.statusProgress = 0;
            combat.statusProcs = (combat.statusProcs ?? 0) + 1;
            combat.statusThreshold = computeStatusThreshold(
              monster,
              combat.difficulty,
              stats.status,
              combat.statusProcs
            );
            if (stats.status === 'poison') {
              combat.poisonRemainingMs = 18_000;
              combat.poisonTickMs = 1800;
              floatingDamages.push({
                id: makeId('st_pois'),
                value: 'POISON!',
                isFlayerPop: true,
                label: '☠剧毒触发(18s)',
                xPct: 62,
                createdAt: now,
              });
              state.logs = pushLog(
                state.logs,
                'crit',
                `☠ 【剧毒异常触发！】${monster.name} 陷入剧毒状态（18s 持续无视肉质真伤）！`,
                now
              );
            } else if (stats.status === 'paralysis') {
              combat.paralyzeRemainingMs = Math.max(combat.paralyzeRemainingMs, 4800);
              if (combat.bigAttackChargeMs) punish(combat, 3600, '打断 · 破绽');
              floatingDamages.push({
                id: makeId('st_para'),
                value: 'PARALYSIS!',
                isFocusStrike: true,
                label: '⚡麻痹4.8s(+12%伤)',
                xPct: 62,
                createdAt: now,
              });
              state.logs = pushLog(
                state.logs,
                'crit',
                `⚡ 【麻痹异常触发！】${monster.name} 全身麻痹僵直 4.8s（打断大招 + 全队增伤 12%）！`,
                now
              );
            } else if (stats.status === 'blast') {
              const blastDmg = Math.max(
                90,
                Math.round(
                  (135 + monster.rank * 42 + stats.trueRaw * 0.45) *
                    (combat.difficulty === 'tempered' ? 1.45 : combat.difficulty === 'high' ? 1.2 : 1)
                )
              );
              deal(combat, blastDmg);
              combat.maxSingleHit = Math.max(combat.maxSingleHit ?? 0, blastDmg);
              combat.partBreakProgress += 140;
              floatingDamages.push({
                id: makeId('st_blast'),
                value: blastDmg,
                isCrit: true,
                isFocusStrike: true,
                label: '💥爆破引爆!',
                xPct: 64,
                createdAt: now,
              });
              state.logs = pushLog(
                state.logs,
                'crit',
                `💥 【爆破异常引爆！】无视肉质炸出 ${blastDmg} 固定真伤并大幅削减部位耐久！`,
                now
              );
            } else if (stats.status === 'sleep') {
              combat.sleepRemainingMs = 5500;
              if (combat.bigAttackChargeMs) punish(combat, 3600, '打断 · 破绽');
              floatingDamages.push({
                id: makeId('st_sleep'),
                value: 'SLEEP!',
                isFlayerPop: true,
                label: '💤昏睡·下击2×眠斩!',
                xPct: 62,
                createdAt: now,
              });
              state.logs = pushLog(
                state.logs,
                'crit',
                `💤 【睡眠异常触发！】${monster.name} 陷入深度昏睡（打断大招 · 下一击触发 2.0× 眠斩核爆）！`,
                now
              );
            }
          }
        }
      }
      if (talents.lifestealPct > 0) {
        const heal = Math.max(1, Math.round((hit.damage * talents.lifestealPct) / 100));
        state.hunterHp = Math.min(stats.maxHp, state.hunterHp + heal);
      }

      if (route.extra && combat.monsterHp > 0) {
        deal(combat, route.extra);
        floatingDamages.push({ id: makeId('route'), value: route.extra, weaponType: weapon.type,
          label: combat.procUntil && combat.procUntil >= combat.elapsedMs ? combat.lastProc : weapon.type === 'insect_glaive' ? '猎虫共击' : '追击',
          xPct: 72, createdAt: now });
      }

      // 太刀樱花气刃派生流: 升刃自动追加【🌸 樱花气刃斩】撕裂伤口!
      if (
        weapon.type === 'longsword' &&
        talents.signatures.has('ls_sakura_followup') &&
        combat.weaponStage > prevStage &&
        combat.monsterHp > 0
      ) {
        const sakuraHit = calculateHunterHit(
          stats,
          monster,
          combat,
          {
            weaponMotionMult: 1.08,
            weaponElemMult: 1.25,
            extraTag: '🌸樱花气刃斩!',
            researchDamageBonusPct: research.damageBonusPct,
          },
          rng
        );
        deal(combat, sakuraHit.damage);
        combat.woundProgress += 40;
        combat.maxSingleHit = Math.max(combat.maxSingleHit ?? 0, sakuraHit.damage);
        floatingDamages.push({
          id: makeId('sakura'),
          value: sakuraHit.damage,
          weaponType: 'longsword',
          signatureMove: '🌸樱花气刃斩!',
          isCrit: sakuraHit.isCrit,
          isFocusStrike: true,
          label: '🌸樱花气刃斩!',
          xPct: 68,
          createdAt: now,
        });
        state.logs = pushLog(
          state.logs,
          'crit',
          `🌸 【樱花气刃派生】太刀升刃顺势派生樱花气刃斩，连斩 ${sakuraHit.damage} 伤害并撕裂伤口！`,
          now
        );
      }
      if (isSignatureHeavy || extraTag?.startsWith('气刃大回旋')) {
        state.logs = pushLog(state.logs, 'crit', weapon.name + ' · ' + extraTag + '，造成 ' + hit.damage + ' 伤害', now);
      }

      if (target === 'legs' && !combat.downMs && !combat.stunRemainingMs && combat.monsterHp > 0) {
        combat.tripProgress += Math.min(2200, nextInterval) * Math.sqrt(weaponMotionMult);
        if (combat.tripProgress >= tripThreshold(monster, combat.trips, diff.hpMult)) {
          combat.tripProgress = 0;
          combat.trips++;
          combat.downMs = TRIP.durationMs;
          if (combat.bigAttackChargeMs) punish(combat, 3600, '打断 · 破绽');
          combat.monsterNextAttackMs = Math.max(combat.monsterNextAttackMs, 900);
          state.logs = pushLog(state.logs, 'crit', monster.name + '失衡倒地 4 秒！' +
            (tactics.rules.some(r => r.id === 'down' && r.enabled) ? ' 转攻' + monster.weakPartName : ''), now);
        }
      }
      // 溅射可磨损外壳，但只有斩击尾部才能主动断尾；攻头可独立触发破头/破角。
      // Build Part Break & Head Break
      combat.partBreakProgress +=
        weapon.partBreakPower * (target === 'break' ? 1.45 : .7) * stats.partBreakMult * bonusPartMult * researchPartMult * (hit.isCrit ? 1.15 : 1);
      if ((target === 'head' || target === 'weak') && !combat.headBroken) {
        combat.headBreakProgress =
          (combat.headBreakProgress ?? 0) +
          weapon.partBreakPower * 1.25 * stats.partBreakMult * bonusPartMult * researchPartMult * (hit.isCrit ? 1.15 : 1);
      }

      // Build Tail Sever (SLASH weapons ONLY!)
      if (target === 'tail' && monster.canSeverTail && !combat.tailSevered && weapon.tailSeverPower > 0) {
        combat.tailSeverProgress += weapon.tailSeverPower * 3.1 * stats.partBreakMult * bonusPartMult * researchPartMult;
      }

      // Build KO Stun (BLUNT / Shield weapons!)
      if (weapon.koPower > 0 && combat.stunRemainingMs <= 0) {
        const doshaKoMult = stats.activeSetBonuses.some((s) => s.id === 'doshaguma_might' && s.pieces >= 4)
          ? 1.25
          : 1;
        combat.koProgress += weapon.koPower * (target === 'head' ? 1.55 : .45) * bonusKoMult * doshaKoMult;
        if (combat.koProgress >= monster.koThreshold * diff.hpMult * 0.72) {
          combat.koProgress = 0;
          combat.stunRemainingMs = 3500;
          if (combat.bigAttackChargeMs) punish(combat, 3600, '打断 · 破绽'); // interrupt tempered ultimate!
          if (stats.activeSetBonuses.some((s) => s.id === 'doshaguma_might' || s.id === 'guardian_doshaguma')) {
            combat.doshagumaMightRemainingMs = mightMs;
          }
          state.logs = pushLog(
            state.logs,
            'crit',
            `💫 打击气绝(KO)！【${monster.name}】被砸晕倒地 3.5s，全队伤害 +20%！`,
            now
          );
        }
      }

      // Build Wound + 锁刃刺击 (Flayer datamined 34% proc!)
      let woundAdd = weapon.woundPower * stats.woundGainMult * (hit.isWeak ? 1.15 : 0.9);
      const flayerLv = stats.skills.flayer ?? 0;
      if (flayerLv > 0 && rng() < 0.34) {
        const flayerMult = [1, 1.05, 1.1, 1.15, 1.22, 1.3][flayerLv] ?? 1.05;
        woundAdd *= flayerMult;
        combat.flayerProgress += 34 * nextInterval / 1300;
        if (combat.flayerProgress >= 100 && combat.monsterHp > 0) {
          combat.flayerProgress -= 100;
          const fixedPop = Math.round(([0, 140, 175, 210, 245, 280][flayerLv] ?? 140) * factor);
          deal(combat, fixedPop);
          floatingDamages.push({
            id: makeId('flay'),
            value: fixedPop,
            isFlayerPop: true,
            isCrit: true,
            label: '锁刃刺击!',
            xPct: 58,
            createdAt: now,
          });
          state.logs = pushLog(
            state.logs,
            'crit',
            `⚡ 【锁刃刺击 Lv.${flayerLv}】引爆！造成 ${fixedPop} 点无视肉质固定伤害！`,
            now
          );
        }
      }
      combat.woundProgress += woundAdd;

      // 锁刃龙之饥饿 / 护锁刃龙之命脉 / 白炽龙之脉动 (加速再生 / 超恢复力) — Accumulate attack time.
      const regenSet = stats.activeSetBonuses.reduce<{ pct: number; label: string } | null>((best, s) => {
        const entry =
          s.id === 'zoh_shia'
            ? { pct: s.pieces >= 4 ? 0.15 : 0.08, label: '超恢复力' }
            : s.id === 'guardian_arkveld'
              ? { pct: s.pieces >= 4 ? 0.14 : 0.07, label: '护龙再生' }
              : s.id === 'arkveld_hunger'
                ? { pct: s.pieces >= 4 ? 0.13 : 0.06, label: '加速再生' }
                : null;
        return entry && (!best || entry.pct > best.pct) ? entry : best;
      }, null);
      combat.regenMs = regenSet ? (combat.regenMs ?? 0) + nextInterval : 0;
      if (regenSet && combat.regenMs >= 6000) {
        combat.regenMs -= 6000;
        const healAmt = Math.round(stats.maxHp * regenSet.pct);
        state.hunterHp = Math.min(stats.maxHp, state.hunterHp + healAmt);
        floatingDamages.push({
          id: makeId('arkheal'),
          value: `+${healAmt}`,
          isHeal: true,
          label: regenSet.label,
          xPct: 30,
          createdAt: now,
        });
      }

      const isNotableSpecial =
        isSignatureHeavy ||
        extraTag === '全弹发射' ||
        extraTag?.startsWith('气刃大回旋') ||
        extraTag === '三连突';

      floatingDamages.push({
        id: makeId('dmg'),
        value: hit.damage,
        weaponType: weapon.type,
        signatureMove: isWakeUpHit ? '💤2×眠斩核爆!' : silkMove ?? (isNotableSpecial ? (extraTag ?? combat.actionName) : undefined),
        isCrit: hit.isCrit || isSignatureHeavy || isWakeUpHit,
        isFocusStrike: isSignatureHeavy || isWakeUpHit,
        isWeak: hit.isWeak,
        label: hit.activeSynergies[0],
        xPct: 54 + rng() * 24,
        createdAt: now,
      });

      // Check Tail Sever (斩击断尾!)
      if (
        monster.canSeverTail &&
        !combat.tailSevered &&
        combat.tailSeverProgress >= monster.tailSeverThreshold * (1 + (diff.hpMult - 1) * 0.45)
      ) {
        combat.tailSevered = true;
        if (combat.bigAttackChargeMs && signatureMove(combat).target === 'tail') punish(combat, 4300, '断尾 · 招式中断');
        combat.monsterNextAttackMs += 1100;
        const tailDrops = monster.drops.filter((d) => d.tailSeverOnly);
        const granted: string[] = [];
        for (const d of tailDrops) {
          if (rng() <= d.chance) {
            const q = randInt(d.minQty, d.maxQty, rng);
            state.materials = addMaterial(state.materials, d.materialId, q);
            granted.push(`${MATERIALS[d.materialId]?.name ?? d.materialId}×${q}`);
          }
        }
        const prevRec = state.codex[monster.id] ?? {
          kills: 0,
          highRankKills: 0,
          temperedKills: 0,
          partBreaks: 0,
          tailSevers: 0,
          fastestMs: null,
        };
        state.codex = {
          ...state.codex,
          [monster.id]: { ...prevRec, tailSevers: prevRec.tailSevers + 1 },
        };
        state.logs = pushLog(
          state.logs,
          'crit',
          `✂ 斩击断尾成功！【${monster.name}】尾巴被切断（怪物攻击 -12%）！${
            granted.length > 0 ? ` 断尾剥取：${granted.join('、')}` : ''
          }`,
          now
        );
      }

      // Check Head Break (经典破头/破角!)
      if (
        !combat.headBroken &&
        (combat.headBreakProgress ?? 0) >= monster.partBreakThreshold * 0.85 * (1 + (diff.hpMult - 1) * 0.45)
      ) {
        combat.headBroken = true;
        if (combat.bigAttackChargeMs && signatureMove(combat).target === 'head') punish(combat, 4500, '破头 · 招式中断');
        combat.monsterNextAttackMs += 750;
        const headDrop = primaryMonsterDrop(monster, combat.difficulty);
        let headLoot = '';
        if (headDrop) {
          state.materials = addMaterial(state.materials, headDrop.materialId, 1);
          headLoot = ` 破头掉落：${MATERIALS[headDrop.materialId]?.name ?? headDrop.materialId}×1`;
        }
        state.logs = pushLog(
          state.logs,
          'crit',
          `💥 头部破坏！【${monster.name}】头部/双角受创硬直！${headLoot}`,
          now
        );
      }

      // Check Part Break
      if (
        !combat.partBroken &&
        combat.partBreakProgress >= monster.partBreakThreshold * (1 + (diff.hpMult - 1) * 0.45)
      ) {
        combat.partBroken = true;
        if (combat.bigAttackChargeMs && ['break', 'body'].includes(signatureMove(combat).target)) punish(combat, 4200, '破甲 · 招式中断');
        combat.monsterNextAttackMs += 900;
        const pbDrops = monster.drops.filter((d) => d.partBreakOnly);
        const granted: string[] = [];
        for (const d of pbDrops) {
          if (rng() <= d.chance) {
            const q = randInt(d.minQty, d.maxQty, rng);
            state.materials = addMaterial(state.materials, d.materialId, q);
            granted.push(`${MATERIALS[d.materialId]?.name ?? d.materialId}×${q}`);
          }
        }
        const prevRec = state.codex[monster.id] ?? {
          kills: 0,
          highRankKills: 0,
          temperedKills: 0,
          partBreaks: 0,
          tailSevers: 0,
          fastestMs: null,
        };
        state.codex = {
          ...state.codex,
          [monster.id]: { ...prevRec, partBreaks: prevRec.partBreaks + 1 },
        };
        state.logs = pushLog(
          state.logs,
          'crit',
          `💥 部位破坏！「${monster.breakablePartName}」已被击碎（肉质软化物理+15% · 怪攻-8%）！${
            granted.length > 0 ? ` 额外掉落：${granted.join('、')}` : ''
          }`,
          now
        );
      }

      // Check MH Wilds Focus Strike (集中弱点攻击)
      if (combat.monsterHp > 0 && combat.woundProgress >= monster.woundThreshold) {
        combat.woundProgress = 0;
        const focusHit = calculateHunterHit(stats, monster, combat, { isFocusStrike: true }, rng);
        deal(combat, focusHit.damage);
        combat.maxSingleHit = Math.max(combat.maxSingleHit ?? 0, focusHit.damage);
        combat.monsterNextAttackMs += 1150;
        if (combat.bigAttackChargeMs) punish(combat, 3600, '打断 · 破绽'); // Interrupt charged ultimate!
        floatingDamages.push({
          id: makeId('fs'),
          value: focusHit.damage,
          isCrit: true,
          isFocusStrike: true,
          label: '集中弱点攻击!',
          xPct: 68,
          createdAt: now,
        });
        const baseDrop = primaryMonsterDrop(monster, combat.difficulty);
        if (baseDrop && rng() < 0.6) {
          state.materials = addMaterial(state.materials, baseDrop.materialId, 1);
        }
        state.logs = pushLog(
          state.logs,
          'crit',
          `🔥 伤口破坏·集中弱点攻击！精准撕裂「${monster.weakPartName}」爆出 ${focusHit.damage} 伤害并打断怪物！`,
          now
        );
      }
    }

    // B) Fixed-State Support NPC Attack & Active Signature Skill
    if (combat.npcNextAttackMs <= 0 && combat.monsterHp > 0) {
      combat.npcNextAttackMs = Math.max(-deltaMs, combat.npcNextAttackMs) + npc.attackIntervalMs;
      const npcHz = (monster.hitzones[npc.damageType] ?? 60) / 60;
      const npcPower =
        (npc.baseAttack * 0.78 + state.hr * 4.5 + (npcLv - 1) * 4.8) *
        npcHz * songMultiplier(weapon.type, combat) *
        (combat.kaiBuffRemainingMs > 0 ? 1.15 : 1) *
        (combat.minaBuffRemainingMs > 0 ? 1.12 : 1);
      const npcDmg = Math.max(8, Math.round(npcPower * (0.9 + rng() * 0.2)));
      deal(combat, npcDmg, 'allies');
      combat.partBreakProgress += npcDmg * (npc.damageType === 'blunt' ? 0.55 : 0.25);
      if (npc.damageType === 'blunt' && combat.stunRemainingMs <= 0) {
        combat.koProgress += 18;
      }

      floatingDamages.push({
        id: makeId('npc'),
        value: npcDmg,
        isNpc: true,
        label: npc.name,
        xPct: 56 + rng() * 14,
        createdAt: now,
      });
    }

    if (combat.npcSkillCooldownMs <= 0 && combat.monsterHp > 0) {
      combat.npcSkillCooldownMs = npc.skillCooldownMs;
      const skillDmg = Math.round(
        (npc.baseAttack * 2.4 + state.hr * 8.5 + (npcLv - 1) * 9) * (0.95 + rng() * 0.12)
      );
      deal(combat, skillDmg, 'allies');

      floatingDamages.push({
        id: makeId('npcs'),
        value: skillDmg,
        isNpc: true,
        isCrit: true,
        label: `${npc.name}·${npc.skillName.split(' ')[0]}`,
        xPct: 62,
        createdAt: now,
      });

      const quote = npc.battleQuotes[Math.floor(rng() * npc.battleQuotes.length)];
      const effects: string[] = [`造成 ${skillDmg} 伤害`];

      if (npc.stunDurationMs) {
        combat.stunRemainingMs = Math.max(combat.stunRemainingMs, npc.stunDurationMs);
        if (combat.bigAttackChargeMs) punish(combat, 3600, '打断 · 破绽');
        effects.push(`砸晕 ${(npc.stunDurationMs / 1000).toFixed(1)}s`);
      }
      if (npc.paralyzeDurationMs) {
        combat.paralyzeRemainingMs = Math.max(combat.paralyzeRemainingMs, npc.paralyzeDurationMs);
        combat.minaBuffRemainingMs = 8000;
        effects.push('麻痹 + 鬼人粉尘');
      }
      if (npc.id === 'kai') {
        combat.kaiBuffRemainingMs = 9000;
        effects.push('吹奏攻/会心旋律 9s');
      }
      if (npc.healPctOnSkill) {
        const healAmt = Math.round(stats.maxHp * npc.healPctOnSkill);
        state.hunterHp = Math.min(stats.maxHp, state.hunterHp + healAmt);
        floatingDamages.push({
          id: makeId('heal'),
          value: `+${healAmt}`,
          isHeal: true,
          xPct: 32,
          createdAt: now,
        });
        effects.push(`回复 ${healAmt} 体力`);
      }

      state.logs = pushLog(
        state.logs,
        'npc',
        `🛡 【${npc.name}】发动「${npc.skillName}」(${effects.join('，')}) ${quote}`,
        now
      );
    }

    // C) Palico Support Action
    if (combat.palicoCooldownMs <= 0 && combat.monsterHp > 0) {
      combat.palicoCooldownMs = 13500;
      if (state.hunterHp < stats.maxHp * 0.65) {
        const heal = Math.round(stats.maxHp * 0.11);
        state.hunterHp = Math.min(stats.maxHp, state.hunterHp + heal);
        floatingDamages.push({
          id: makeId('pheal'),
          value: `+${heal}`,
          isHeal: true,
          label: '回复蜜虫',
          xPct: 34,
          createdAt: now,
        });
      } else {
        const plunderDmg = Math.round(14 + state.palicoLevel * 3.5);
        deal(combat, plunderDmg, 'allies');
        const stolen = primaryMonsterDrop(monster, combat.difficulty);
        if (stolen && rng() < 0.45) {
          state.materials = addMaterial(state.materials, stolen.materialId, 1);
          state.logs = pushLog(
            state.logs,
            'loot',
            `🐱 艾露猫发动掠夺刀，顺走 ${MATERIALS[stolen.materialId]?.name}×1！`,
            now
          );
        }
      }
    }

    // Auto-SOS Flare on danger (Tempered / already carted / critical HP < 35%) — blocked under no_sos modifier!
    if (
      !hasNoSos &&
      state.autoSosOnDanger &&
      !combat.sosAlly &&
      state.sosFlares > 0 &&
      state.sosCooldownMs <= 0 &&
      (combat.difficulty === 'tempered' ||
        combat.cartsUsed >= 1 ||
        state.hunterHp < stats.maxHp * 0.35)
    ) {
      const flared = fireSosFlare({ ...state, combat }, rng, true);
      state = flared;
      if (flared.combat) combat = flared.combat;
    }

    // C-2) SOS Chad Hunter Ally Combat Loop!
    if (combat.sosAlly && combat.monsterHp > 0) {
      if (combat.report) combat.report.assisted = true;
      const ally = {
        ...combat.sosAlly,
        remainingMs: combat.sosAlly.remainingMs - deltaMs,
        nextAttackMs: combat.sosAlly.nextAttackMs - deltaMs,
      };
      if (ally.remainingMs <= 0) {
        state.logs = pushLog(
          state.logs,
          'npc',
          `🎆 救难猛男【${ally.name}】支援时间结束，帅气撤离！${ally.leaveQuote}`,
          now
        );
        combat.sosAlly = null;
      } else {
        if (ally.nextAttackMs <= 0) {
          ally.nextAttackMs = ally.attackIntervalMs;
          const allyHz = (monster.hitzones[ally.damageType] ?? 62) / 60;
          // Scales cleanly with player DPS & difficulty so the Chad always feels heroic!
          const chadBase = Math.max(
            stats.estimatedDps * (ally.attackIntervalMs / 1000) * .42,
            (30 + state.hr * 5) * Math.sqrt(diff.hpMult) * .34
          );
          const chadDmg = Math.max(
            8,
            Math.round(chadBase * songMultiplier(weapon.type, combat) * ally.powerMult * allyHz * (0.92 + rng() * 0.22))
          );
          deal(combat, chadDmg, 'rescue');
          combat.partBreakProgress += chadDmg * .85;
          combat.woundProgress += chadDmg * 0.22;
          if (monster.canSeverTail && !combat.tailSevered && ally.damageType === 'slash') {
            combat.tailSeverProgress += chadDmg * 0.48;
          }
          if (ally.damageType === 'blunt' && combat.stunRemainingMs <= 0) {
            combat.koProgress += 34;
            if (combat.koProgress >= monster.koThreshold * diff.hpMult * 0.72) {
              combat.koProgress = 0;
              combat.stunRemainingMs = 3500;
              if (combat.bigAttackChargeMs) punish(combat, 3600, '打断 · 破绽');
              state.logs = pushLog(
                state.logs,
                'crit',
                `💫 救难猛男【${ally.name}】一锤把【${monster.name}】砸晕倒地 3.5s！`,
                now
              );
            }
          }
          floatingDamages.push({
            id: makeId('sos'),
            value: chadDmg,
            isSos: true,
            isCrit: true,
            label: `🎆${ally.name.slice(0, 6)}`,
            xPct: 60 + rng() * 20,
            createdAt: now,
          });
        }
        combat.sosAlly = ally;
      }
    }

    // D) Monster Attack (with Tempered Charged Ultimate & Real Cart Risk!)
    if (
      combat.monsterHp > 0 &&
      combat.stunRemainingMs <= 0 && combat.downMs <= 0 &&
      combat.paralyzeRemainingMs <= 0 &&
      (combat.sleepRemainingMs ?? 0) <= 0
    ) {
      const speedMult = combat.enraged ? 1.18 : 1.0;
      const interval = attackProfile(monster, combat.difficulty).attackIntervalMs;

      // Tempered ultimate charging countdown
      if (combat.bigAttackChargeMs > 0) {
        combat.bigAttackChargeMs -= deltaMs;
        if (combat.bigAttackChargeMs <= 0) {
          combat.bigAttackChargeMs = 0;
          combat.monsterNextAttackMs = Math.round(interval / speedMult);
          const incoming = calculateMonsterHit(
            stats,
            monster,
            {
              difficulty: combat.difficulty,
              enraged: combat.enraged,
              tailSevered: combat.tailSevered,
              isBigAttack: true,
              npcDamageReductionPct: npc.damageReductionPct ?? 0,
              hasRedHp: combat.hunterRedHp > 0.5,
              frenziedAtk: hasFrenziedAtk,
              talentDamageReductionPct: talents.dmgReductionPct,
            },
            rng
          );
          const move = signatureMove(combat);
          let defense = decideDefense(tactics, weapon.type, combat, intent, true, rng(), false, talents.triggers.has('brace'));
          if (defense === 'hit') defense = silkDefense(combat, weapon.type, tactics.scrolls);
          if (move.threat !== 'blast' && move.threat !== 'crystal') incoming.damage = Math.max(1, Math.round(incoming.damage * .78));
          if (defense === 'hit') interruptWeapon(weapon.type, combat);
          if (defense === 'native') {
            const riposte = Math.round(stats.trueRaw * (1 + talents.counterDmgPct / 100));
            deal(combat, riposte);
            if (combat.report) { combat.report.counters++; combat.report.interrupts++; }
            combat.riposteMs = 2800;
            punish(combat, talents.triggers.has('parry') ? 5000 : 3200, move.name + ' · 相杀');
            floatingDamages.push({ id: makeId('parry'), value: riposte, label: '相杀反击', isCrit: true, xPct: 66, createdAt: now });
          } else if (defense === 'roll') {
            combat.riposteMs = 2400;
            combat.hunterNextAttackMs += 750;
            combat.lastDefense = '翻滚避开大招';
            floatingDamages.push({ id: makeId('dodge'), defense: 'roll', value: '回避', xPct: 32, createdAt: now });
            state.logs = pushLog(state.logs, 'combat', combat.lastDefense, now);
          } else {
            if (defense === 'guard') {
              incoming.damage = Math.max(3, Math.round(incoming.damage * .4));
              combat.hunterNextAttackMs += 400;
            }
            if (defense === 'hit') failedDefense(combat);
            combat.lastDefense = defense === 'guard' ? '重格挡' : '承受大招';
            state.hunterHp = Math.max(0, state.hunterHp - incoming.damage);
            combat.hunterRedHp = Math.min(stats.maxHp * 0.55, combat.hunterRedHp + incoming.damage * 0.55);
            if ((stats.skills.counterstrike ?? 0) > 0) combat.counterstrikeRemainingMs = 35_000;
            if (stats.activeSetBonuses.some((s) => s.id === 'doshaguma_might' || s.id === 'guardian_doshaguma')) {
              combat.doshagumaMightRemainingMs = mightMs;
            }
            floatingDamages.push({
              id: makeId('ult'),
              value: `-${incoming.damage}`,
              isIncoming: true,
              isBigAttack: true,
              defense: defense === 'guard' ? 'guard' : undefined,
              label: defense === 'guard' ? '重格挡' : incoming.blessed ? '大招·精灵加护!' : move.name,
              xPct: 32,
              createdAt: now,
            });
            state.logs = pushLog(
              state.logs,
              'danger',
              `⚡ 【${move.name}】${monster.name} 释放重击，造成 ${incoming.damage} 伤害！${
                (stats.skills.counterstrike ?? 0) > 0 ? '（触发【逆袭】+攻击！）' : ''
              }`,
              now
            );
          }
        }
      } else if (combat.monsterNextAttackMs <= 0) {
          combat.monsterNextAttackMs = Math.round(interval / speedMult);
          const incoming = calculateMonsterHit(
            stats,
            monster,
            {
              difficulty: combat.difficulty,
              enraged: combat.enraged,
              tailSevered: combat.tailSevered,
              partBroken: combat.partBroken,
              isBigAttack: false,
              npcDamageReductionPct: npc.damageReductionPct ?? 0,
              hasRedHp: combat.hunterRedHp > 0.5,
              frenziedAtk: hasFrenziedAtk,
              talentDamageReductionPct: talents.dmgReductionPct,
            },
            rng
          );

          // Weapon-specific reactive defensive & counter mechanics (boosted by Weapon Talent Tree!)
          const wind = stats.activeSetBonuses.some(s => s.id === 'hirabami' && s.pieces >= 4);
          let defense = decideDefense(tactics, weapon.type, combat, intent, false, rng(), wind);
          if (defense === 'hit' && talents.counterChanceBonus > 0 && rng() * 100 < talents.counterChanceBonus) {
            defense = 'native';
          }
          if (defense === 'hit') interruptWeapon(weapon.type, combat);
          const native = defense === 'native';
          if (native && combat.report) combat.report.counters++;
          if (native || defense === 'roll') combat.riposteMs = 2400;
          if (defense === 'hit') combat.talentChain = 0;
          const counterMult = 1 + talents.counterDmgPct / 100;
          const slide = native && (weapon.type === 'bow' || weapon.type === 'light_bowgun');
          combat.lastDefense = native ? '武器反应' : '硬抗';
          if (defense === 'roll' || slide) {
            combat.lastDefense = slide ? '滑步' : '翻滚';
            combat.hunterNextAttackMs += slide ? 250 : 620;
            floatingDamages.push({ id: makeId('evade'), defense: 'roll', value: '回避', label: combat.lastDefense, xPct: 32, createdAt: now });
            state.logs = pushLog(state.logs, 'combat', combat.lastDefense + '避开攻击，耐力 ' + Math.floor(combat.stamina), now);
          } else if (weapon.type === 'longsword' && native) {
            // 居合/见切无伤弹反 + 直升刃色! (居合水月流红刃触发【🌊水月居合绝杀!】)
            combat.weaponStage = Math.min(3, combat.weaponStage + 1);
            combat.weaponGauge = 0;
            const isSuigetsu = talents.signatures.has('ls_iai_suigetsu') && combat.weaponStage >= 3;
            const tag = isSuigetsu ? '🌊水月居合绝杀!' : '居合见切!';
            const counterHit = calculateHunterHit(
              stats,
              monster,
              combat,
              { weaponMotionMult: 1.25 * counterMult * (isSuigetsu ? 1.35 : 1), extraTag: tag, researchDamageBonusPct: research.damageBonusPct },
              rng
            );
            deal(combat, counterHit.damage);
            floatingDamages.push({
              id: makeId('iai'),
              value: counterHit.damage,
              weaponType: 'longsword',
              signatureMove: tag,
              isCrit: true,
              isFocusStrike: true,
              label: tag,
              xPct: 62,
              createdAt: now,
            });
            state.logs = pushLog(
              state.logs,
              'crit',
              `⚡ 太刀【${tag.replace('!', '')}】完美弹反！无伤闪避并反斩 ${counterHit.damage} 伤害，刃色跃升！`,
              now
            );
          } else if (weapon.type === 'dual_blades' && native) {
            // 双剑精准回避·蓝鬼人身法!
            combat.weaponStage = 1;
            combat.weaponGauge = 100;
            combat.weaponSpecialBuffMs = talents.signatures.has('db_blue_demon_ext') ? 14_000 : 10_000;
            const counterHit = calculateHunterHit(
              stats,
              monster,
              combat,
              { weaponMotionMult: 1.15 * counterMult, weaponElemMult: 1.25, extraTag: '蓝鬼人回避!', researchDamageBonusPct: research.damageBonusPct },
              rng
            );
            deal(combat, counterHit.damage);
            floatingDamages.push({
              id: makeId('bd'),
              value: counterHit.damage,
              weaponType: 'dual_blades',
              signatureMove: '蓝鬼人身法!',
              isCrit: true,
              isFocusStrike: true,
              label: '蓝鬼人身法!',
              xPct: 60,
              createdAt: now,
            });
            state.logs = pushLog(
              state.logs,
              'crit',
              `💠 双剑【精准回避·蓝鬼人】触发！无伤身法增伤，反手追击 ${counterHit.damage}！`,
              now
            );
          } else if (weapon.type === 'sns' && native) {
            // 单手剑精准防御反击!
            const reduced = Math.max(2, Math.round(incoming.damage * 0.35));
            state.hunterHp = Math.max(0, state.hunterHp - reduced);
            const snsTag = talents.signatures.has('sns_shoryugeki_ko') ? '灭·升龙盾反!' : '反击旋风刈!';
            const counterHit = calculateHunterHit(
              stats,
              monster,
              combat,
              { weaponMotionMult: 1.35 * counterMult, extraTag: snsTag, researchDamageBonusPct: research.damageBonusPct },
              rng
            );
            deal(combat, counterHit.damage);
            combat.koProgress += Math.round(22 * (1 + talents.koPct / 100));
            floatingDamages.push({
              id: makeId('pg'),
              value: `-${reduced}`,
              isIncoming: true,
              defense: 'guard', label: '精准防御',
              xPct: 32,
              createdAt: now,
            });
            floatingDamages.push({
              id: makeId('pgc'),
              value: counterHit.damage,
              weaponType: 'sns',
              signatureMove: snsTag,
              isCrit: true,
              isFocusStrike: true,
              label: snsTag,
              xPct: 64,
              createdAt: now,
            });
          } else if (weapon.type === 'greatsword' && native) {
            // 大剑相杀斩 (减伤55% + 触发逆袭/红血碰瓷 + 强力相杀追击!)
            const reduced = Math.max(3, Math.round(incoming.damage * 0.45));
            state.hunterHp = Math.max(0, state.hunterHp - reduced);
            combat.hunterRedHp = Math.min(stats.maxHp * 0.5, combat.hunterRedHp + reduced * 0.65);
            if ((stats.skills.counterstrike ?? 0) > 0) combat.counterstrikeRemainingMs = 35_000;
            if (stats.activeSetBonuses.some((s) => s.id === 'doshaguma_might' || s.id === 'guardian_doshaguma')) {
              combat.doshagumaMightRemainingMs = mightMs;
            }
            const offsetHit = calculateHunterHit(
              stats,
              monster,
              combat,
              { weaponMotionMult: 1.4 * counterMult, extraTag: '相杀斩!', researchDamageBonusPct: research.damageBonusPct },
              rng
            );
            deal(combat, offsetHit.damage);
            floatingDamages.push({
              id: makeId('off'),
              value: offsetHit.damage,
              weaponType: 'greatsword',
              signatureMove: '相杀斩!',
              isCrit: true,
              isFocusStrike: true,
              label: '相杀斩!',
              xPct: 62,
              createdAt: now,
            });
            state.logs = pushLog(
              state.logs,
              'crit',
              `⚔ 大剑【相杀斩】硬撼成功！减伤55%并触发逆袭/红血，反击 ${offsetHit.damage} 伤害！`,
              now
            );
          } else if (weapon.type === 'hammer' && native) {
            // 大锤【水上打】精准弹反重击反砸!
            const reduced = Math.max(2, Math.round(incoming.damage * 0.35));
            state.hunterHp = Math.max(0, state.hunterHp - reduced);
            const counterHit = calculateHunterHit(
              stats,
              monster,
              combat,
              { weaponMotionMult: 1.38 * counterMult, extraTag: '🌊水上打反砸!', researchDamageBonusPct: research.damageBonusPct },
              rng
            );
            deal(combat, counterHit.damage);
            combat.koProgress += Math.round(28 * (1 + talents.koPct / 100));
            floatingDamages.push({
              id: makeId('ws'),
              value: counterHit.damage,
              weaponType: 'hammer',
              signatureMove: '🌊水上打反砸!',
              isCrit: true,
              isFocusStrike: true,
              label: '🌊水上打反砸!',
              xPct: 62,
              createdAt: now,
            });
            state.logs = pushLog(
              state.logs,
              'crit',
              `🌊 大锤【水上打】精准弹开猛攻！减伤65%并反砸 ${counterHit.damage} 伤害！`,
              now
            );
          } else if (weapon.type === 'switch_axe' && native) {
            // 斩斧【属性充填反击】瞬满高出力+强力反斩!
            const reduced = Math.max(2, Math.round(incoming.damage * 0.3));
            state.hunterHp = Math.max(0, state.hunterHp - reduced);
            combat.weaponGauge = 100;
            combat.weaponStage = Math.max(combat.weaponStage, 1);
            const counterHit = calculateHunterHit(
              stats,
              monster,
              combat,
              { weaponMotionMult: 1.42 * counterMult, weaponElemMult: 1.3, extraTag: '⚡属性充填反击!', researchDamageBonusPct: research.damageBonusPct },
              rng
            );
            deal(combat, counterHit.damage);
            floatingDamages.push({
              id: makeId('sac'),
              value: counterHit.damage,
              weaponType: 'switch_axe',
              signatureMove: '⚡属性充填反击!',
              isCrit: true,
              isFocusStrike: true,
              label: '⚡属性充填反击!',
              xPct: 62,
              createdAt: now,
            });
            state.logs = pushLog(
              state.logs,
              'crit',
              `⚡ 斩斧【属性充填反击】硬顶成功！瞬间满高出力并爆出 ${counterHit.damage} 反斩！`,
              now
            );
          } else if (weapon.type === 'insect_glaive' && native) {
            const isGroundOffset = talents.signatures.has('ig_ground_offset');
            if (isGroundOffset) {
              // 操虫棍走地急袭相杀流: 硬撼减伤60% + 触发逆袭红血 + 强力急袭相杀反击!
              const reduced = Math.max(2, Math.round(incoming.damage * 0.4));
              state.hunterHp = Math.max(0, state.hunterHp - reduced);
              combat.hunterRedHp = Math.min(stats.maxHp * 0.45, combat.hunterRedHp + reduced * 0.65);
              if ((stats.skills.counterstrike ?? 0) > 0) combat.counterstrikeRemainingMs = 35_000;
              const offsetHit = calculateHunterHit(
                stats,
                monster,
                combat,
                { weaponMotionMult: 1.38 * counterMult, extraTag: '⚔急袭相杀斩!', researchDamageBonusPct: research.damageBonusPct },
                rng
              );
              deal(combat, offsetHit.damage);
              combat.weaponStage = Math.min(3, combat.weaponStage + 1);
              floatingDamages.push({
                id: makeId('igoff'),
                value: offsetHit.damage,
                weaponType: 'insect_glaive',
                signatureMove: '⚔急袭相杀斩!',
                isCrit: true,
                isFocusStrike: true,
                label: '⚔急袭相杀斩!',
                xPct: 62,
                createdAt: now,
              });
              state.logs = pushLog(
                state.logs,
                'crit',
                `⚔ 操虫棍【走地急袭相杀】硬撼反击 ${offsetHit.damage} 伤害并采集精华！`,
                now
              );
            } else {
              // 操虫棍撑杆跃空闪避地面攻击 + 空中下戳追击!
              if (talents.signatures.has('ig_aerial_stack')) {
                combat.aerialStacks = Math.min(5 + talents.maxAerialStacksBonus, (combat.aerialStacks ?? 0) + 1);
              }
              const aerialHit = calculateHunterHit(
                stats,
                monster,
                combat,
                { weaponMotionMult: 1.25 * counterMult, extraTag: '跃空急袭!', researchDamageBonusPct: research.damageBonusPct },
                rng
              );
              deal(combat, aerialHit.damage);
              combat.weaponStage = Math.min(3, combat.weaponStage + 1);
              combat.weaponGauge = 0;
              floatingDamages.push({
                id: makeId('igv'),
                value: aerialHit.damage,
                weaponType: 'insect_glaive',
                signatureMove: '跃空闪避!',
                isCrit: true,
                isFocusStrike: true,
                label: '跃空闪避!',
                xPct: 62,
                createdAt: now,
              });
              state.logs = pushLog(
                state.logs,
                'crit',
                `🦅 操虫棍撑杆跃空闪避！无伤躲开攻势并急袭下戳 ${aerialHit.damage} 伤害！`,
                now
              );
            }
          } else {
            // Standard hit (with HBG 30% Auto-Guard Shield & Insect Glaive Orange Extract 15% DR!)
            const guard = weapon.type === 'lance' && native;
            if (guard) combat.weaponSpecialBuffMs = 3500;
            const redShield = weapon.type === 'charge_blade' && native && combat.weaponSpecialBuffMs > 0;
            const autoGuard = (weapon.type === 'charge_blade' || weapon.type === 'heavy_bowgun' || weapon.type === 'gunlance') && native;
            if (guard || autoGuard) {
              combat.lastDefense = guard ? '精准防御' : '格挡';
              combat.hunterNextAttackMs += guard ? 100 : 300;
            }
            const igOrangeDr =
              (weapon.type === 'insect_glaive' && combat.weaponStage >= 3) ||
              (weapon.type === 'hunting_horn' && combat.weaponSpecialBuffMs > 0)
                ? 0.85
                : 1;
            const finalDmg = Math.max(
              3,
              Math.round(
                incoming.damage *
                  (guard ? 0.25 : redShield ? 0.35 : autoGuard ? (weapon.type === 'gunlance' ? 0.48 : 0.6) : 1) *
                  igOrangeDr
              )
            );
            state.hunterHp = Math.max(0, state.hunterHp - finalDmg);
            combat.hunterRedHp = Math.min(stats.maxHp * 0.5, combat.hunterRedHp + finalDmg * 0.5);
            if ((stats.skills.counterstrike ?? 0) > 0) {
              combat.counterstrikeRemainingMs = 35_000;
            }
            if (stats.activeSetBonuses.some((s) => s.id === 'doshaguma_might' || s.id === 'guardian_doshaguma')) {
              combat.doshagumaMightRemainingMs = mightMs;
            }

            floatingDamages.push({
              id: makeId('inc'),
              value: `-${finalDmg}`,
              isIncoming: true,
              defense: guard || autoGuard ? 'guard' : undefined,
              label: guard ? '精准防御' : redShield ? '红盾' : autoGuard ? '自动护盾' : incoming.blessed ? '精灵加护!' : undefined,
              xPct: 32,
              createdAt: now,
            });
          }
      }
    }
    if (combat.monsterHp > 0) {
      // Auto-potion check (Note: for 碰瓷红血流, drinking heals green HP, slightly preserving strategy by user threshold!)
      if (!combat.potionCooldownMs && state.hunterHp > 0 && (pauseForPotion || state.hunterHp <= stats.maxHp * state.autoPotionThreshold)) {
        if (state.potions <= 0 && state.autoBuyPotions && state.zenny >= POTION_PACK_COST) {
          state.zenny -= POTION_PACK_COST;
          state.potions += POTION_PACK_QTY;
          state.logs = pushLog(
            state.logs,
            'system',
            `🧪 自动补购 恢复药×${POTION_PACK_QTY}（-${POTION_PACK_COST}z）`,
            now
          );
        }
        if (state.potions > 0) {
          state.potions -= 1;
          potionDelay(combat);
          const heal = Math.round(stats.maxHp * POTION.heal);
          state.hunterHp = Math.min(stats.maxHp, state.hunterHp + heal);
          combat.hunterRedHp = Math.max(0, combat.hunterRedHp - heal * 0.5);
          floatingDamages.push({
            id: makeId('pot'),
            value: `+${heal}`,
            isHeal: true,
            label: '恢复药',
            xPct: 30,
            createdAt: now,
          });
        }
      }
    }

    // E) Victory!
    if (combat.monsterHp <= 0) {
      finalizeVictory(state, combat, monster, 'slain', rng, now);
      return { state, floatingDamages };
    }

    // F) Hunter Cart / 3-Cart Quest Fail! (人真的会死!)
    if (state.hunterHp <= 0) {
      const nextCarts = combat.cartsUsed + 1;
      state.totalCarts += 1;
      const penalty = Math.min(state.zenny, Math.round(monster.zennyReward * diff.rewardMult * 0.14));
      state.zenny -= penalty;
      state.hunterHp = 1;
      state.phase = 'resting';
      state.phaseProgressMs = 0;
      state.phaseDurationMs = RESTING_DURATION_MS;

      if (nextCarts >= combat.maxCarts) {
        // 猫车上限任务失败！中断连猎狂热并记录死因复盘
        state.lastDefeat = {
          report: combat.report,
          id: makeId('def'),
          monsterId: combat.monsterId,
          monsterName: monster.name,
          difficulty: combat.difficulty,
          reason: 'carts',
          elapsedMs: combat.elapsedMs,
          remainingHpPct: Math.max(1, Math.round((combat.monsterHp / Math.max(1, combat.monsterMaxHp)) * 100)),
          cartsUsed: nextCarts,
          maxCarts: combat.maxCarts,
          partBroken: combat.partBroken,
        };
        state.combat = null;
        state.huntStreak = 0;
        if (state.activeInvestigation) {
          const invTitle = state.activeInvestigation.contract.title;
          state.investigations = consumeInvestigationUse(state, state.activeInvestigation.contract.id);
          state.activeInvestigation = null;
          state.logs = pushLog(
            state.logs,
            'danger',
            `☠ 【调查任务失败 · ${combat.maxCarts}猫力尽】未能完成【${invTitle}】（契约次数 -1，-${penalty}z）！建议调整配装、强化防具或更换支援猎人后再次挑战！`,
            now
          );
        } else {
          state.logs = pushLog(
            state.logs,
            'danger',
            `☠ 【任务失败 · ${combat.maxCarts}猫力尽】不敌 ${diff.shortLabel}·${monster.name}！已护送回大本营（-${penalty}z）。建议强化5部位防具、切换阿莱萨/锁刃再生流，或降低难度先刷素材！`,
            now
          );
        }
      } else {
        // 1猫 / 2猫：回营地休整后继续打残血怪物
        state.combat = {
          ...combat,
          cartsUsed: nextCarts,
          hunterRedHp: 0,
          bigAttackChargeMs: 0,
        };
        state.logs = pushLog(
          state.logs,
          'danger',
          `💀 力尽猫车 (${nextCarts}/${combat.maxCarts})！被猫车送回大本营休整（-${penalty}z），体力恢复后将继续讨伐残血【${monster.name}】！`,
          now
        );
      }
      return { state, floatingDamages };
    }

    state.combat = combat;
  }

  return { state, floatingDamages };
}

export function computeOfflineProgress(
  state: GameState,
  rawElapsedSec: number,
  rng: () => number = Math.random
): { report: OfflineReport; nextState: GameState } | null {
  if (!Number.isFinite(rawElapsedSec) || rawElapsedSec < OFFLINE_THRESHOLD_SEC) return null;
  const elapsedSec = Math.min(OFFLINE_CAP_SEC, Math.floor(rawElapsedSec));
  const initial = state;
  let secondsLeft = elapsedSec * state.gameSpeed;
  let timeouts = 0, escapes = 0;
  // 只逐步结算进入后台时正在进行的战斗，最多一场。其余循环采用批量估算。
  while (secondsLeft > 0 && state.combat && (state.phase === 'combat' || state.phase === 'resting')) {
    const active = state.combat;
    const stepMs = Math.min(250, secondsLeft * 1000);
    const result = stepGameState(state, stepMs / state.gameSpeed, rng, state.lastSavedAt + stepMs / state.gameSpeed);
    state = result.state;
    secondsLeft = Math.max(0, secondsLeft - stepMs / 1000);
    if (!state.combat && active.elapsedMs + stepMs >= active.limitMs - .000001) {
      if (active.source === 'targeted') timeouts++;
      else escapes++;
    }
  }
  if (state.phase === 'resting' && !state.combat && secondsLeft > 0) {
    const rest = Math.min(secondsLeft * 1000, state.phaseDurationMs - state.phaseProgressMs);
    for (let ms = rest; ms > 0; ms -= 1000) {
      state = stepGameState(state, Math.min(ms, 1000) / state.gameSpeed, rng).state;
    }
    secondsLeft -= rest / 1000;
  }
  const stats = computeHunterStats(state);
  const diff = DIFFICULTY_META[state.difficulty];
  const npc = SUPPORT_NPCS[state.activeNpcId];
  const npcDps = (npc.baseAttack + state.hr * 5) / (npc.attackIntervalMs / 1000);
  const weapon = resolveWeapon(state, state.equippedWeaponId);
  const tactics = currentTactics(state, weapon.type);
  const estimateHunt = (monster: MonsterDefinition, seconds: number, source: ActiveCombatState['source']) => {
    const estimate = offlineTactics(tactics, monster, weapon);
    const limit = BATTLE_LIMIT_MS[source][state.difficulty] / 1000;
    const tracking = source === 'targeted' ? TRACKING_DURATION_MS / 1000 : 0;
    const expired = () => {
      const attempts = Math.floor(seconds / (limit + tracking));
      if (source === 'targeted') timeouts += attempts;
      else escapes += attempts;
      return { count: 0, estimate };
    };
    const talents = computeWeaponTalentEffects(state, weapon.type);
    const openings = openingEstimate(monster, tactics, stats, talents.triggers.has('smash'));
    const hunterDps = targetDps(stats, monster) * bookEstimate(tactics.scrolls) * estimate.output * (1 + openings * .2);
    if (!hunterDps) return expired();
    const duration = monster.maxHp * diff.hpMult * bossWallProfile(monster).hpBonusMult / (hunterDps + npcDps);
    const hit = calculateMonsterHit(stats, monster, { difficulty: state.difficulty, enraged: false,
      tailSevered: false, isBigAttack: false, npcDamageReductionPct: npc.damageReductionPct ?? 0,
      hasRedHp: false }, () => .5).damage;
    const interval = attackProfile(monster, state.difficulty).attackIntervalMs / 1000;
    const pressure = state.difficulty === 'low' ? 1 : state.difficulty === 'high' ? 1.28 : 1.36;
    const damage = hit * estimate.incoming * pressure * (1 - openings * .22) * duration / interval;
    const available = state.autoBuyPotions && (state.zenny >= POTION_PACK_COST || state.potions > 0)
      ? Infinity : state.potions / Math.max(1, seconds / (duration + 3.4));
    const doses = state.autoPotionThreshold || tactics.rules.some(r => r.id === 'heal' && r.enabled)
      ? Math.min(available, Math.ceil(duration * 1000 / POTION.cooldown[state.difficulty]),
        Math.max(0, damage / stats.maxHp - .5) / POTION.heal) : 0;
    const danger = damage / (stats.maxHp * (2.2 + doses * POTION.heal * .8));
    const efficiency = Math.max(0.08, Math.min(0.95, 1.05 / (1 + Math.max(0, danger - 0.45) * 0.72)));
    const expectedCarts = danger > 1.1 ? Math.min(2, (danger - .9) * .8) : 0;
    const combatSec = duration + (doses * POTION.delay + expectedCarts * RESTING_DURATION_MS) / 1000;
    if (combatSec >= limit) return expired();
    const count = Math.floor(seconds / (combatSec + tracking) * efficiency);
    carts += Math.floor(count * expectedCarts);
    return { count, estimate };
  };

  const materialsGained: Record<string, number> = {};
  let zennyGained = 0;
  let expGained = 0;
  let kills = 0;
  let carts = 0;
  let gatherCycles = 0;
  let eventsTriggered = 0;

  let next = { ...state, materials: { ...state.materials }, codex: { ...state.codex } };

  if (state.mode === 'hunt') {
    const monster = MONSTERS[state.targetMonsterId] ?? MONSTERS.chatacabra;
    const { count, estimate } = estimateHunt(monster, secondsLeft, 'targeted');
    kills = count;

    for (let i = 0; i < Math.min(kills, 160); i++) {
      const scale = kills > 160 ? kills / 160 : 1;
      for (const drop of monster.drops) {
        if (drop.highRankOnly && state.difficulty === 'low') continue;
        if (drop.lowRankOnly && state.difficulty !== 'low') continue;
        const rate = drop.tailSeverOnly ? estimate.tail : drop.partBreakOnly ? estimate.part : 1;
        if (rate > 0 && rng() < drop.chance * rate) {
          const q = Math.max(1, Math.round(randInt(drop.minQty, drop.maxQty, rng) * scale));
          materialsGained[drop.materialId] = (materialsGained[drop.materialId] ?? 0) + q;
        }
      }
    }
    if (state.difficulty === 'tempered' && kills > 0) {
      materialsGained.tempered_badge = (materialsGained.tempered_badge ?? 0) + kills;
    }
    zennyGained = Math.round(kills * monster.zennyReward * diff.rewardMult);
    expGained = Math.round(kills * monster.hrExpReward * diff.rewardMult);
    if (kills > 0) {
      const prevRec = next.codex[monster.id] ?? {
        kills: 0,
        highRankKills: 0,
        temperedKills: 0,
        partBreaks: 0,
        tailSevers: 0,
        fastestMs: null,
      };
      let smallestCm = prevRec.smallestCm ?? null;
      let largestCm = prevRec.largestCm ?? null;
      let hasSmallGold = Boolean(prevRec.hasSmallGold);
      let hasLargeSilver = Boolean(prevRec.hasLargeSilver);
      let hasLargeGold = Boolean(prevRec.hasLargeGold);
      const rolls = Math.min(kills, 25);
      for (let c = 0; c < rolls; c++) {
        const enc = rollMonsterSizeEncounter(
          monster.id,
          state.difficulty,
          'fallow',
          false,
          prevRec,
          rng
        );
        if (smallestCm === null || enc.sizeCm < smallestCm) smallestCm = enc.sizeCm;
        if (largestCm === null || enc.sizeCm > largestCm) largestCm = enc.sizeCm;
        if (enc.crown === 'gold_small') hasSmallGold = true;
        if (enc.crown === 'silver_large' || enc.crown === 'gold_large') hasLargeSilver = true;
        if (enc.crown === 'gold_large') hasLargeGold = true;
      }
      next.codex[monster.id] = {
        ...prevRec,
        kills: prevRec.kills + kills,
        highRankKills: prevRec.highRankKills + (state.difficulty === 'high' ? kills : 0),
        temperedKills: prevRec.temperedKills + (state.difficulty === 'tempered' ? kills : 0),
        smallestCm,
        largestCm,
        hasSmallGold,
        hasLargeSilver,
        hasLargeGold,
      };
    }
  } else {
    const totalCycles = Math.floor(secondsLeft / 3.4);
    const encounterFrac = state.encounterPolicy === 'evade_all' ? 0 : 0.2;
    gatherCycles = Math.round(totalCycles * (1 - encounterFrac));
    eventsTriggered = Math.max(0, Math.floor(gatherCycles * 0.14));

    const sampleSteps = Math.min(gatherCycles, 150);
    const scale = gatherCycles / Math.max(1, sampleSteps);
    const activePool = gatherPoolForDifficulty(state.activeZoneId, state.difficulty);
    for (let i = 0; i < sampleSteps; i++) {
      const picked = pickWeighted(activePool, rng);
      const qty = Math.max(
        1,
        Math.round(randInt(picked.minQty, picked.maxQty, rng) * (1 + stats.gatherBonusPct / 100) * scale)
      );
      materialsGained[picked.materialId] = (materialsGained[picked.materialId] ?? 0) + qty;
    }
    zennyGained += Math.round((gatherCycles * (26 + state.hr * 4) + eventsTriggered * 140) * diff.rewardMult);
    expGained += gatherCycles * (8 + state.hr * 2) + eventsTriggered * 45;

    if (encounterFrac > 0) {
      const avgMonster = pickZoneMonster(state.activeZoneId, 'fallow', state.hr, rng);
      if (state.encounterPolicy !== 'skip_apex' || !avgMonster.isApex) {
        kills = estimateHunt(avgMonster, secondsLeft * encounterFrac, 'encounter').count;
      }
      for (let i = 0; i < Math.min(kills, 80); i++) {
        const kScale = kills > 80 ? kills / 80 : 1;
        for (const drop of avgMonster.drops) {
          if (drop.highRankOnly && state.difficulty === 'low') continue;
          if (drop.lowRankOnly && state.difficulty !== 'low') continue;
          if (!drop.partBreakOnly && !drop.tailSeverOnly && rng() <= drop.chance) {
            const q = Math.max(1, Math.round(randInt(drop.minQty, drop.maxQty, rng) * kScale));
            materialsGained[drop.materialId] = (materialsGained[drop.materialId] ?? 0) + q;
          }
        }
      }
      zennyGained += Math.round(kills * avgMonster.zennyReward * diff.rewardMult);
      expGained += Math.round(kills * avgMonster.hrExpReward * diff.rewardMult);
    }
  }

  for (const [matId, qty] of Object.entries(materialsGained)) {
    next.materials[matId] = (next.materials[matId] ?? 0) + qty;
  }
  next.zenny += zennyGained;
  next.totalGathers += gatherCycles;
  next.totalKills += kills;
  next.totalCarts += carts;
  next.totalEvents += eventsTriggered;

  const hrRes = awardHrExp(next.hr, next.hrExp, expGained, next.logs, Date.now());
  next.hr = hrRes.hr;
  next.hrExp = hrRes.hrExp;
  const npcRes = awardNpcExp(next, Math.round(expGained * 0.5), hrRes.logs, Date.now());
  next.npcLevels = npcRes.npcLevels;
  next.npcExp = npcRes.npcExp;
  next.logs = npcRes.logs;

  // 现场战斗奖励已随状态入账，这里只汇总到报告，不再发放。
  for (const [id, qty] of Object.entries(state.materials)) {
    const gained = qty - (initial.materials[id] ?? 0);
    if (gained > 0) materialsGained[id] = (materialsGained[id] ?? 0) + gained;
  }
  if (state.totalKills > initial.totalKills && initial.combat) {
    const defeated = MONSTERS[initial.combat.monsterId];
    expGained += Math.round(defeated.hrExpReward * diff.rewardMult);
    zennyGained += Math.round(defeated.zennyReward * diff.rewardMult);
  }
  const report: OfflineReport = {
    elapsedSec,
    mode: state.mode,
    difficulty: state.difficulty,
    zoneId: state.activeZoneId,
    targetMonsterId: state.mode === 'hunt' ? state.targetMonsterId : null,
    gatherCycles,
    kills: next.totalKills - initial.totalKills,
    carts: next.totalCarts - initial.totalCarts,
    timeouts, escapes,
    zennyGained,
    expGained,
    materialsGained,
    eventsTriggered,
  };

  next.pendingOfflineReport = report;
  next.lastSavedAt = Date.now();
  return { report, nextState: next };
}
