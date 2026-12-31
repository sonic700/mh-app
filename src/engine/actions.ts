import { BATTLE_LIMIT_MS, POTION } from '../config/gameplay';
import { PRESET_NAMES } from '../data/tactics';
import type { HunterTactics } from '../types/game';
import {
  POTION_CRAFT_QTY, POTION_HERB_COST, POTION_PACK_COST, POTION_PACK_QTY, SOS_FLARE_POINT_COST,
} from '../config/economy';
import {
  GATHER_DURATION_MS, SOS_ALLY_DURATION_MS, SOS_COOLDOWN_MS, SOS_FLARE_LIMIT, TRACKING_DURATION_MS,
} from '../config/gameplay';
import { ARMORS, WEAPONS, WEAPON_TYPE_META } from '../data/equipment';
import { WEAPON_TALENT_TREES } from '../data/weaponTalents';
import { canUnlockWeaponTalent, findUnlockedSiblingInChoiceGroup } from './weaponTalents';
import {
  ARTIAN_TRAIT_CONFIG,
  ARTIAN_ROLL_META,
  artianCraftCost,
  artianReinforceCost,
  artianResetCost,
  isKnownWeaponInState,
  MAX_ARTIAN_ROLLS,
  MAX_ARTIAN_WEAPONS,
  resolveWeapon,
  rollArtianBonus,
  type ArtianAffinityTrait,
} from './artian';
import {
  CHARM_MELDING_TIERS,
  charmDismantleRefund,
  evaluateCharmGrade,
  isOwnedArmorInState,
  MAX_MELDED_CHARMS,
  resolveArmor,
  rollMeldedCharm,
  type CharmMeldingTier,
} from './charms';
import { DECORATIONS } from '../data/decorations';
import { MATERIALS } from '../data/materials';
import { MONSTERS } from '../data/monsters';
import { SUPPORT_NPCS } from '../data/npcs';
import { DEFAULT_SOS_HUNTERS } from '../data/sosHunters';
import { ZONES } from '../data/zones';
import type {
  ActiveSosAlly,
  ArmorSlot,
  ArtianWeaponInstance,
  EncounterPolicy,
  FinishPolicy,
  GameState,
  HuntDifficulty,
  NpcId,
  SavedEquipmentLoadout,
  SkillId,
  SosHunterProfile,
  WeaponType,
  ZoneId,
} from '../types/game';
import {
  buildLoadoutForDesiredSkills,
  buildRecommendedLoadout,
  META_BUILD_TEMPLATES,
  optimizeDecorationsForGear,
  type DesiredSkillBuildOptions,
  type SmartLoadoutMode,
  type BuildOptions,
} from './loadouts';
import { addCost, affordable, gearBill, gearStatus } from './gearAvailability';
import {
  generateInvestigations,
  INVESTIGATION_MODIFIER_META,
  INVESTIGATION_REFRESH_COST,
} from './investigations';
import {
  computeSurvivorsReward,
  type SurvivorsRewardBundle,
  type SurvivorsRunSummary,
} from './survivorsRewards';
import {
  armorDefenseBonus,
  armorEnhanceCost,
  availableDecorationCount,
  computeHunterStats,
  DIFFICULTY_META,
  isDifficultyUnlocked,
  isHighRankUnlocked,
  matchText,
  weaponEnhanceCost,
} from './stats';

function appendLog(
  state: GameState,
  kind: GameState['logs'][number]['kind'],
  text: string
): GameState['logs'] {
  const entry = {
    id: `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    kind,
    text,
  };
  return [entry, ...state.logs].slice(0, 70);
}

export function canAfford(
  state: GameState,
  cost: { zenny: number; materials: Record<string, number> }
): boolean {
  if (state.zenny < cost.zenny) return false;
  for (const [matId, qty] of Object.entries(cost.materials)) {
    if ((state.materials[matId] ?? 0) < qty) return false;
  }
  return true;
}

function deductCost(
  state: GameState,
  cost: { zenny: number; materials: Record<string, number> }
): { zenny: number; materials: Record<string, number> } {
  const nextMat = { ...state.materials };
  for (const [matId, qty] of Object.entries(cost.materials)) {
    nextMat[matId] = Math.max(0, (nextMat[matId] ?? 0) - qty);
  }
  return { zenny: state.zenny - cost.zenny, materials: nextMat };
}

export function setHuntDifficulty(state: GameState, difficulty: HuntDifficulty): GameState {
  const meta = DIFFICULTY_META[difficulty];
  if (!isDifficultyUnlocked(state, difficulty)) return state;
  return {
    ...state,
    difficulty,
    activeInvestigation: null,
    combat: null,
    phase: state.mode === 'hunt' ? 'tracking' : 'gathering',
    phaseProgressMs: 0,
    logs: appendLog(
      state,
      difficulty === 'tempered' ? 'danger' : 'system',
      `⚔ 任务难度已切换至【${meta.label}】（怪物血量×${meta.hpMult} / 攻击×${meta.atkMult} / 奖励×${meta.rewardMult}）`
    ),
  };
}

export function dispatchGatherZone(state: GameState, zoneId: ZoneId): GameState {
  const zone = ZONES[zoneId];
  if (!zone || state.hr < zone.unlockHr) return state;
  return {
    ...state,
    mode: 'gather',
    activeZoneId: zoneId,
    activeInvestigation: null,
    phase: 'gathering',
    phaseProgressMs: 0,
    phaseDurationMs: GATHER_DURATION_MS,
    combat: null,
    logs: appendLog(
      state,
      'system',
      `🧭 已指派前往【${zone.name}】(${DIFFICULTY_META[state.difficulty].shortLabel})挂机采集`
    ),
  };
}

export function dispatchTargetHunt(state: GameState, monsterId: string): GameState {
  const monster = MONSTERS[monsterId];
  if (!monster || state.hr < monster.unlockHr) return state;
  return {
    ...state,
    mode: 'hunt',
    activeZoneId: monster.zoneId,
    targetMonsterId: monster.id,
    activeInvestigation: null,
    phase: 'tracking',
    phaseProgressMs: 0,
    phaseDurationMs: TRACKING_DURATION_MS,
    combat: null,
    logs: appendLog(
      state,
      'combat',
      `🎯 指定循环讨伐【${DIFFICULTY_META[state.difficulty].shortLabel}·${monster.name}】（${ZONES[monster.zoneId].name}）· 限时 ${BATTLE_LIMIT_MS.targeted[state.difficulty] / 1000} 秒 · ${matchText(monster, resolveWeapon(state, state.equippedWeaponId).element, resolveWeapon(state, state.equippedWeaponId).status)}！`
    ),
  };
}

export function refreshInvestigations(
  state: GameState,
  free = false,
  rng: () => number = Math.random
): GameState {
  if (!free && state.guildPoints < INVESTIGATION_REFRESH_COST) return state;
  const nextBoard = generateInvestigations(state, rng);
  return {
    ...state,
    guildPoints: free ? state.guildPoints : state.guildPoints - INVESTIGATION_REFRESH_COST,
    investigations: nextBoard,
    logs: free
      ? state.logs
      : appendLog(
          state,
          'system',
          `📜 消耗 ${INVESTIGATION_REFRESH_COST} 调查点数刷新了【生态高危调查任务板】（4 份新契约）！`
        ),
  };
}

export function acceptInvestigation(state: GameState, contractId: string): GameState {
  const contract = (state.investigations ?? []).find((c) => c.id === contractId);
  if (!contract || contract.usesLeft <= 0) return state;
  if (!isDifficultyUnlocked(state, contract.difficulty)) return state;
  if (state.guildPoints < contract.pointCost) return state;
  const firstMonster = MONSTERS[contract.monsterIds[0]];
  if (!firstMonster || state.hr < firstMonster.unlockHr) return state;

  const modsText = contract.modifiers.map((m) => INVESTIGATION_MODIFIER_META[m].short).join(' ');
  return {
    ...state,
    guildPoints: state.guildPoints - contract.pointCost,
    mode: 'hunt',
    difficulty: contract.difficulty,
    activeZoneId: firstMonster.zoneId,
    targetMonsterId: firstMonster.id,
    activeInvestigation: {
      contract,
      stageIndex: 0,
      cartsUsed: 0,
      bountySatisfied: false,
    },
    phase: 'tracking',
    phaseProgressMs: 0,
    phaseDurationMs: TRACKING_DURATION_MS,
    combat: null,
    logs: appendLog(
      state,
      'crit',
      `📜 已承接【${contract.title}】(${DIFFICULTY_META[contract.difficulty].shortLabel} · ${modsText})，鹭鹰龙疾驰出击！`
    ),
  };
}

export function abandonInvestigation(state: GameState): GameState {
  if (!state.activeInvestigation) return state;
  const title = state.activeInvestigation.contract.title;
  return {
    ...state,
    activeInvestigation: null,
    combat: null,
    phase: state.mode === 'hunt' ? 'tracking' : 'gathering',
    phaseProgressMs: 0,
    phaseDurationMs: state.mode === 'hunt' ? TRACKING_DURATION_MS : GATHER_DURATION_MS,
    logs: appendLog(state, 'system', `📜 已主动放弃调查任务【${title}】，恢复常规挂机。`),
  };
}

export function setEncounterPolicy(state: GameState, policy: EncounterPolicy): GameState {
  const labels: Record<EncounterPolicy, string> = {
    fight_all: '遭遇全迎战',
    skip_apex: '避开生态霸主',
    evade_all: '鹭鹰龙撤离（纯采集）',
  };
  return {
    ...state,
    encounterPolicy: policy,
    logs: appendLog(state, 'system', `⚙ 遭遇战策略已切换为【${labels[policy]}】`),
  };
}

export function setFinishPolicy(state: GameState, policy: FinishPolicy): GameState {
  const label = policy === 'capture' ? '濒死自动设陷捕获（+稀有报酬）' : '濒死自动绝命讨伐（全额剥取）';
  return {
    ...state,
    finishPolicy: policy,
    logs: appendLog(state, 'system', `⚙ 濒死收尾策略已切换为【${label}】`),
  };
}

function applyGearSnapshot(
  state: GameState,
  weaponId: string,
  equippedArmor: Record<ArmorSlot, string | null>,
  logText: string
): GameState {
  const nextWeaponId =
    (WEAPONS[weaponId] && state.ownedWeaponIds.includes(weaponId)) ||
    state.artianWeapons?.some((w) => w.id === weaponId)
      ? weaponId
      : state.equippedWeaponId;
  const nextArmor: Record<ArmorSlot, string | null> = { ...state.equippedArmor };
  for (const slot of ['helm', 'chest', 'arms', 'waist', 'legs', 'charm'] as const) {
    const aid = equippedArmor[slot];
    if (aid === null) {
      nextArmor[slot] = null;
    } else {
      const resolved = resolveArmor(state, aid);
      if (resolved && resolved.slot === slot && isOwnedArmorInState(state, aid)) {
        nextArmor[slot] = aid;
      }
    }
  }
  const weaponChanged = nextWeaponId !== state.equippedWeaponId;
  const weapon = resolveWeapon(state, nextWeaponId);
  const combat =
    weaponChanged && state.combat
      ? {
          ...state.combat,
          talentChain: 0, talentHits: 0, storedHits: 0, powder: 0, aerialStacks: 0, riposteMs: 0,
          weaponGauge: 0,
          weaponStage: 0,
          weaponSpecialBuffMs: 0,
          weaponCooldownMs: 0,
          hitComboCount: 0,
          burstRemainingMs: 0,
          statusProgress: 0,
          statusThreshold: 0,
          hunterNextAttackMs: Math.max(state.combat.hunterNextAttackMs, weapon.attackIntervalMs),
        }
      : state.combat;

  const nextState: GameState = {
    ...state,
    equippedWeaponId: nextWeaponId,
    equippedArmor: nextArmor,
    combat,
    logs: appendLog(state, 'system', logText),
  };
  const stats = computeHunterStats(nextState);
  nextState.hunterHp = Math.min(nextState.hunterHp, stats.maxHp);
  return nextState;
}

export function saveEquipmentLoadout(
  state: GameState,
  name: string,
  overwriteId?: string
): GameState {
  const trimmed = name.trim().slice(0, 16) || `配装方案 ${(state.savedLoadouts?.length ?? 0) + 1}`;
  const list = [...(state.savedLoadouts ?? [])];
  const snapshot: SavedEquipmentLoadout = {
    id: overwriteId || `lo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    name: trimmed,
    weaponId: state.equippedWeaponId,
    equippedArmor: { ...state.equippedArmor },
  };
  const existingIdx = overwriteId ? list.findIndex((l) => l.id === overwriteId) : -1;
  if (existingIdx >= 0) {
    list[existingIdx] = snapshot;
  } else {
    if (list.length >= 8) return state;
    list.push(snapshot);
  }
  return {
    ...state,
    savedLoadouts: list,
    logs: appendLog(state, 'system', `📋 已保存配装方案【${snapshot.name}】！`),
  };
}

export function applyEquipmentLoadout(state: GameState, loadoutId: string): GameState {
  const found = (state.savedLoadouts ?? []).find((l) => l.id === loadoutId);
  if (!found) return state;
  return applyGearSnapshot(
    state,
    found.weaponId,
    found.equippedArmor,
    `📋 已一键换装方案【${found.name}】！`
  );
}

export function deleteEquipmentLoadout(state: GameState, loadoutId: string): GameState {
  const list = (state.savedLoadouts ?? []).filter((l) => l.id !== loadoutId);
  if (list.length === (state.savedLoadouts?.length ?? 0)) return state;
  return {
    ...state,
    savedLoadouts: list,
    logs: appendLog(state, 'system', '🗑 已删除一条配装方案。'),
  };
}

export function applyRecommendedLoadout(
  state: GameState,
  mode: SmartLoadoutMode,
  options?: BuildOptions
): GameState {
  const rec = buildRecommendedLoadout(state, mode, options);
  return equipPlan(state, rec, false);
}

export type GearPlan = ReturnType<typeof buildRecommendedLoadout> | ReturnType<typeof buildLoadoutForDesiredSkills>;

export function equipPlan(state: GameState, plan: GearPlan, confirmed: boolean): GameState {
  const bill = gearBill(state, plan.weaponId, plan.equippedArmor);
  const jewels = 'craftableDecorations' in plan ? plan.craftableDecorations : {};
  for (const [id, count] of Object.entries(jewels)) {
    if (!DECORATIONS[id] || state.hr < DECORATIONS[id].unlockHr) return state;
    addCost(bill.cost, DECORATIONS[id].craftCost, count);
  }
  if ((!confirmed && (bill.ids.length || Object.keys(jewels).length)) || !affordable(state, bill.cost)) return state;
  for (const id of bill.ids) if (gearStatus(state, WEAPONS[id] ?? ARMORS[id]) !== 'craft') return state;
  const paid: GameState = {
    ...state, ...deductCost(state, bill.cost),
    ownedArmorIds: [...state.ownedArmorIds, ...bill.ids.filter(id => ARMORS[id])],
    ownedWeaponIds: [...state.ownedWeaponIds, ...bill.ids.filter(id => WEAPONS[id])],
    ownedDecorations: { ...state.ownedDecorations },
  };
  for (const [id, count] of Object.entries(jewels)) paid.ownedDecorations[id] = (paid.ownedDecorations[id] ?? 0) + count;
  const pool = { ...paid.ownedDecorations };
  for (const slots of Object.values({ ...plan.armorDecorations, ...plan.weaponDecorations })) {
    for (const id of slots) if (id && !(pool[id]-- > 0)) return state;
  }
  const next = applyGearSnapshot(paid, plan.weaponId, plan.equippedArmor, plan.summary);
  if (next.equippedWeaponId !== plan.weaponId || Object.entries(plan.equippedArmor).some(([slot, id]) => next.equippedArmor[slot as ArmorSlot] !== id)) return state;
  next.armorDecorations = plan.armorDecorations;
  next.weaponDecorations = plan.weaponDecorations;
  next.hunterHp = Math.min(next.hunterHp, computeHunterStats(next).maxHp);
  return next;
}

export function applyAutoSocketDecorations(
  state: GameState,
  mode: SmartLoadoutMode = 'target_dps'
): GameState {
  const target = state.combat
    ? MONSTERS[state.combat.monsterId]
    : MONSTERS[state.targetMonsterId] ?? MONSTERS.chatacabra;
  const decos = optimizeDecorationsForGear(
    state,
    state.equippedWeaponId,
    state.equippedArmor,
    mode,
    target
  );
  const nextState: GameState = {
    ...state,
    armorDecorations: decos.armorDecorations,
    weaponDecorations: decos.weaponDecorations,
    logs: appendLog(
      state,
      'crit',
      `💎 一键防溢出自动填孔完成！已将 ${decos.socketedCount} 颗宝珠按最优非溢出方案镶嵌至当前配装！`
    ),
  };
  nextState.hunterHp = Math.min(nextState.hunterHp, computeHunterStats(nextState).maxHp);
  return nextState;
}

export function applyDesiredSkillsLoadout(
  state: GameState,
  desiredSkills: Partial<Record<SkillId, number>>,
  options?: DesiredSkillBuildOptions & { craftDecorationsIfNeeded?: boolean }
): GameState {
  const allowCraft =
    options?.allowCraftableDecorations !== false && Boolean(options?.craftDecorationsIfNeeded);
  const res = buildLoadoutForDesiredSkills(state, desiredSkills, {
    ...options,
    lockCharmId: options?.lockCharmId,
    preferHighestGearLevel: options?.preferHighestGearLevel,
    allowCraftableDecorations: allowCraft,
  });

  return equipPlan(state, res, allowCraft);
}

export function applyMetaBuildTemplate(state: GameState, templateId: string): GameState {
  const tpl = META_BUILD_TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return state;
  const nextArmor: Record<ArmorSlot, string | null> = { ...state.equippedArmor };
  let equippedCount = 0;
  for (const slot of ['helm', 'chest', 'arms', 'waist', 'legs', 'charm'] as const) {
    const aid = tpl.armor[slot];
    if (aid && state.ownedArmorIds.includes(aid)) {
      nextArmor[slot] = aid;
      equippedCount += 1;
    }
  }
  if (equippedCount === 0) {
    return {
      ...state,
      logs: appendLog(state, 'system', `📋 尚未锻造【${tpl.name}】的任意部件，请先在下方工坊锻造对应防具。`),
    };
  }
  return applyGearSnapshot(
    state,
    state.equippedWeaponId,
    nextArmor,
    `👑 已穿戴推荐流派【${tpl.name}】已拥有的 ${equippedCount}/6 件装备！`
  );
}

export function setHunterTactics(state: GameState, tactics: HunterTactics): GameState {
  const weapon = resolveWeapon(state, state.equippedWeaponId);
  return { ...state, tactics: { ...state.tactics, [weapon.type]: tactics },
    logs: appendLog(state, 'system', weapon.name + ' · 战术已更新为「' + PRESET_NAMES[tactics.preset] + '」') };
}

export function craftOrEquipWeapon(state: GameState, weaponId: string): GameState {
  const artian = state.artianWeapons?.find((w) => w.id === weaponId);
  if (artian) {
    if (state.equippedWeaponId === weaponId) return state;
    const weapon = resolveWeapon(state, weaponId);
    const combat = state.combat && { ...state.combat, talentChain: 0, talentHits: 0, storedHits: 0, powder: 0, aerialStacks: 0, riposteMs: 0, weaponGauge: 0, weaponStage: 0,
      weaponSpecialBuffMs: 0, weaponCooldownMs: 0, hitComboCount: 0, burstRemainingMs: 0,
      statusProgress: 0, statusThreshold: 0,
      hunterNextAttackMs: Math.max(state.combat.hunterNextAttackMs, weapon.attackIntervalMs) };
    const matchup = combat ? ' · ' + matchText(MONSTERS[combat.monsterId], weapon.element, weapon.status) : '';
    const nextState: GameState = {
      ...state,
      equippedWeaponId: weaponId,
      combat,
      logs: appendLog(state, 'crit', `⚙ 已换装 R8 机械武器【${weapon.name}】${matchup}`),
    };
    const nextStats = computeHunterStats(nextState);
    nextState.hunterHp = Math.min(nextState.hunterHp, nextStats.maxHp);
    return nextState;
  }

  const weapon = WEAPONS[weaponId];
  if (!weapon || state.hr < weapon.unlockHr) return state;
  if (weapon.rank === 'high' && !isHighRankUnlocked(state) && !state.ownedWeaponIds.includes(weaponId)) return state;

  if (state.equippedWeaponId === weaponId) return state;
  const combat = state.combat && { ...state.combat, talentChain: 0, talentHits: 0, storedHits: 0, powder: 0, aerialStacks: 0, riposteMs: 0, weaponGauge: 0, weaponStage: 0,
    weaponSpecialBuffMs: 0, weaponCooldownMs: 0, hitComboCount: 0, burstRemainingMs: 0,
    statusProgress: 0, statusThreshold: 0,
    hunterNextAttackMs: Math.max(state.combat.hunterNextAttackMs, weapon.attackIntervalMs) };
  const matchup = combat ? ' · ' + matchText(MONSTERS[combat.monsterId], weapon.element, weapon.status) : '';
  if (state.ownedWeaponIds.includes(weaponId)) {
    const nextState: GameState = {
      ...state,
      equippedWeaponId: weaponId, combat,
      logs: appendLog(state, 'system', `⚔ 已换装武器【${weapon.name}】${matchup}`),
    };
    const nextStats = computeHunterStats(nextState);
    nextState.hunterHp = Math.min(nextState.hunterHp, nextStats.maxHp);
    return nextState;
  }

  if (!canAfford(state, weapon.craftCost)) return state;
  const paid = deductCost(state, weapon.craftCost);
  const nextState: GameState = {
    ...state,
    ...paid,
    ownedWeaponIds: [...state.ownedWeaponIds, weaponId],
    equippedWeaponId: weaponId, combat,
    logs: appendLog(state, 'loot', `🔨 工坊锻造完成！已装备新武器【${weapon.name}】${matchup}`),
  };
  const nextStats = computeHunterStats(nextState);
  nextState.hunterHp = Math.min(nextState.hunterHp, nextStats.maxHp);
  return nextState;
}

export function craftArtianWeapon(
  state: GameState,
  type: WeaponType,
  trait: ArtianAffinityTrait,
  basePartBonus: 'attack' | 'affinity',
  customName?: string
): GameState {
  if (!isHighRankUnlocked(state)) return state;
  const list = state.artianWeapons ?? [];
  if (list.length >= MAX_ARTIAN_WEAPONS) return state;
  const cost = artianCraftCost(trait);
  if (!canAfford(state, cost)) return state;

  const paid = deductCost(state, cost);
  const cfg = ARTIAN_TRAIT_CONFIG[trait];
  const typeMeta = WEAPON_TYPE_META[type];
  const cleanName =
    customName?.trim().slice(0, 20) ||
    `机械${typeMeta.name}·${cfg.prefix}`;
  const inst: ArtianWeaponInstance = {
    id: `artian_${type}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    name: cleanName,
    type,
    element: cfg.element,
    status: cfg.status,
    basePartBonus,
    rolls: [],
    createdAt: Date.now(),
  };
  const nextArtianList = [inst, ...list];
  const weapon = resolveWeapon({ artianWeapons: nextArtianList }, inst.id);
  const combat = state.combat && {
    ...state.combat,
    weaponGauge: 0,
    weaponStage: 0,
    weaponSpecialBuffMs: 0,
    weaponCooldownMs: 0,
    hitComboCount: 0,
    burstRemainingMs: 0,
    hunterNextAttackMs: Math.max(state.combat.hunterNextAttackMs, weapon.attackIntervalMs),
  };
  return {
    ...state,
    ...paid,
    artianWeapons: nextArtianList,
    equippedWeaponId: inst.id,
    combat,
    logs: appendLog(
      state,
      'crit',
      `⚙ 【R8 机械武器组装完成！】获得【${inst.name}】（3×③级孔 · ${cfg.label} · ${
        basePartBonus === 'attack' ? '3×攻击零件' : '3×会心零件'
      }）并已装备！`
    ),
  };
}

export function reinforceArtianWeapon(
  state: GameState,
  artianId: string,
  rng: () => number = Math.random
): GameState {
  const list = state.artianWeapons ?? [];
  const idx = list.findIndex((w) => w.id === artianId);
  if (idx < 0) return state;
  const target = list[idx];
  if (target.rolls.length >= MAX_ARTIAN_ROLLS) return state;
  const cost = artianReinforceCost(target.rolls.length);
  if (!canAfford(state, cost)) return state;

  const paid = deductCost(state, cost);
  const rolled = rollArtianBonus(target.element, target.rolls, rng, target.status ?? 'none');
  const updated: ArtianWeaponInstance = {
    ...target,
    rolls: [...target.rolls, rolled],
  };
  const nextList = list.map((w, i) => (i === idx ? updated : w));
  const rollMeta = ARTIAN_ROLL_META[rolled];
  return {
    ...state,
    ...paid,
    artianWeapons: nextList,
    logs: appendLog(
      state,
      rolled === 'sharpness' || rolled === 'attack' ? 'crit' : 'loot',
      `✨ 【机械复原强化 ${updated.rolls.length}/${MAX_ARTIAN_ROLLS}】${updated.name} 觉醒词条【${rollMeta.label} (${rollMeta.short})】！`
    ),
  };
}

export function resetArtianRolls(state: GameState, artianId: string): GameState {
  const list = state.artianWeapons ?? [];
  const idx = list.findIndex((w) => w.id === artianId);
  if (idx < 0) return state;
  const target = list[idx];
  if (target.rolls.length === 0) return state;
  const cost = artianResetCost();
  if (!canAfford(state, cost)) return state;

  const paid = deductCost(state, cost);
  const nextList = list.map((w, i) => (i === idx ? { ...w, rolls: [] } : w));
  return {
    ...state,
    ...paid,
    artianWeapons: nextList,
    logs: appendLog(state, 'system', `🔄 已洗练重置【${target.name}】的全部复原词条，可重新抽取 5 条毕业词条！`),
  };
}

export function dismantleArtianWeapon(state: GameState, artianId: string): GameState {
  const list = state.artianWeapons ?? [];
  const target = list.find((w) => w.id === artianId);
  if (!target || state.equippedWeaponId === artianId) return state;
  let investedOre = 4;
  for (let i = 0; i < target.rolls.length; i++) {
    investedOre += artianReinforceCost(i).materials.orichalcite ?? 0;
  }
  const refundOre = Math.max(2, Math.round(investedOre * 0.7));
  const nextWeaponDecos = { ...(state.weaponDecorations ?? {}) };
  delete nextWeaponDecos[artianId];
  const nextLoadouts = (state.savedLoadouts ?? []).map((lo) =>
    lo.weaponId === artianId ? { ...lo, weaponId: state.equippedWeaponId } : lo
  );
  return {
    ...state,
    artianWeapons: list.filter((w) => w.id !== artianId),
    weaponDecorations: nextWeaponDecos,
    savedLoadouts: nextLoadouts,
    materials: {
      ...state.materials,
      artian_part_r8: (state.materials.artian_part_r8 ?? 0) + 1,
      orichalcite: (state.materials.orichalcite ?? 0) + refundOre,
    },
    logs: appendLog(
      state,
      'loot',
      `♻ 已拆解【${target.name}】，返还 古代机械零件(R8)×1、七彩矿石×${refundOre}，镶嵌宝珠已退回行囊。`
    ),
  };
}

export function socketWeaponDecoration(
  state: GameState,
  weaponId: string,
  slotIndex: number,
  decoId: string | null
): GameState {
  if (!isKnownWeaponInState(state, weaponId)) return state;
  const weapon = resolveWeapon(state, weaponId);
  const slotDefs = weapon.decoSlots ?? [];
  if (slotIndex < 0 || slotIndex >= slotDefs.length) return state;

  const currentSlots = slotDefs.map((_, idx) => state.weaponDecorations?.[weaponId]?.[idx] ?? null);
  const existing = currentSlots[slotIndex];
  if (existing === decoId) return state;

  if (decoId !== null) {
    const deco = DECORATIONS[decoId];
    if (!deco || deco.slotSize > slotDefs[slotIndex]) return state;
    if (availableDecorationCount(state, decoId) <= 0) return state;
  }

  const nextSlots = [...currentSlots];
  nextSlots[slotIndex] = decoId;
  const nextMap = { ...(state.weaponDecorations ?? {}) };
  if (nextSlots.some(Boolean)) nextMap[weaponId] = nextSlots;
  else delete nextMap[weaponId];

  const msg = decoId
    ? `💎 已将【${DECORATIONS[decoId].name}】镶嵌至【${weapon.name}】第 ${slotIndex + 1} 孔`
    : `💎 已从【${weapon.name}】第 ${slotIndex + 1} 孔卸下【${existing ? DECORATIONS[existing]?.name : '装饰品'}】`;

  const nextState: GameState = {
    ...state,
    weaponDecorations: nextMap,
    logs: appendLog(state, 'system', msg),
  };
  const stats = computeHunterStats(nextState);
  nextState.hunterHp = Math.min(nextState.hunterHp, stats.maxHp);
  return nextState;
}

export function enhanceEquippedWeapon(state: GameState, weaponId: string): GameState {
  const weapon = WEAPONS[weaponId];
  if (!weapon || !state.ownedWeaponIds.includes(weaponId)) return state;
  const curLv = state.weaponEnhanceLevels[weaponId] ?? 0;
  if (curLv >= 5) return state;

  const cost = weaponEnhanceCost(curLv, weapon.rarity);
  if (state.zenny < cost.zenny || (state.materials[cost.oreId] ?? 0) < cost.oreQty) {
    return state;
  }

  const nextLv = curLv + 1;
  return {
    ...state,
    zenny: state.zenny - cost.zenny,
    materials: {
      ...state.materials,
      [cost.oreId]: (state.materials[cost.oreId] ?? 0) - cost.oreQty,
    },
    weaponEnhanceLevels: { ...state.weaponEnhanceLevels, [weaponId]: nextLv },
    logs: appendLog(state, 'loot', `✨ 【${weapon.name}】强化至 +${nextLv}！`),
  };
}

export function enhanceArmor(state: GameState, armorId: string): GameState {
  const armor = ARMORS[armorId];
  if (!armor || armor.slot === 'charm' || !state.ownedArmorIds.includes(armorId)) return state;
  const curLv = state.armorEnhanceLevels?.[armorId] ?? 0;
  if (curLv >= 5) return state;

  const cost = armorEnhanceCost(curLv, armor.rarity);
  if (state.zenny < cost.zenny || (state.materials[cost.sphereId] ?? 0) < cost.sphereQty) {
    return state;
  }

  const nextLv = curLv + 1;
  const totalDef = armor.defense + armorDefenseBonus(armor.rarity, nextLv);
  return {
    ...state,
    zenny: state.zenny - cost.zenny,
    materials: {
      ...state.materials,
      [cost.sphereId]: (state.materials[cost.sphereId] ?? 0) - cost.sphereQty,
    },
    armorEnhanceLevels: { ...state.armorEnhanceLevels, [armorId]: nextLv },
    logs: appendLog(state, 'loot', `🛡 【${armor.name}】铠玉强化至 +${nextLv}（防御 ${totalDef}）！`),
  };
}

export function craftDecoration(state: GameState, decoId: string): GameState {
  const deco = DECORATIONS[decoId];
  if (!deco || state.hr < deco.unlockHr) return state;
  if (!canAfford(state, deco.craftCost)) return state;
  const paid = deductCost(state, deco.craftCost);
  return {
    ...state,
    ...paid,
    ownedDecorations: {
      ...state.ownedDecorations,
      [decoId]: (state.ownedDecorations?.[decoId] ?? 0) + 1,
    },
    logs: appendLog(state, 'loot', `💎 炼金制珠完成！获得【${deco.name}】×1`),
  };
}

export function socketDecoration(
  state: GameState,
  armorId: string,
  slotIndex: number,
  decoId: string | null
): GameState {
  const armor = resolveArmor(state, armorId);
  const slotDefs = armor?.decoSlots ?? [];
  if (!armor || !isOwnedArmorInState(state, armorId) || slotIndex < 0 || slotIndex >= slotDefs.length) {
    return state;
  }

  const currentSlots = slotDefs.map((_, idx) => state.armorDecorations?.[armorId]?.[idx] ?? null);
  const existing = currentSlots[slotIndex];
  if (existing === decoId) return state;

  if (decoId !== null) {
    const deco = DECORATIONS[decoId];
    if (!deco || deco.slotSize > slotDefs[slotIndex]) return state;
    if (availableDecorationCount(state, decoId) <= 0) return state;
  }

  const nextSlots = [...currentSlots];
  nextSlots[slotIndex] = decoId;
  const nextMap = { ...state.armorDecorations };
  if (nextSlots.some(Boolean)) nextMap[armorId] = nextSlots;
  else delete nextMap[armorId];

  const msg = decoId
    ? `💎 已将【${DECORATIONS[decoId].name}】镶嵌至【${armor.name}】第 ${slotIndex + 1} 孔`
    : `💎 已从【${armor.name}】第 ${slotIndex + 1} 孔卸下【${existing ? DECORATIONS[existing]?.name : '装饰品'}】`;

  const nextState: GameState = {
    ...state,
    armorDecorations: nextMap,
    logs: appendLog(state, 'system', msg),
  };
  const stats = computeHunterStats(nextState);
  nextState.hunterHp = Math.min(nextState.hunterHp, stats.maxHp);
  return nextState;
}

export function craftOrEquipArmor(state: GameState, armorId: string): GameState {
  const melded = state.meldedCharms?.find((c) => c.id === armorId);
  if (melded) {
    if (state.equippedArmor.charm === armorId) return state;
    const nextState: GameState = {
      ...state,
      equippedArmor: { ...state.equippedArmor, charm: armorId },
      logs: appendLog(state, 'crit', `🔮 已佩戴神秘炼金护石【${melded.name}】！`),
    };
    const stats = computeHunterStats(nextState);
    nextState.hunterHp = Math.min(nextState.hunterHp, stats.maxHp);
    return nextState;
  }

  const armor = ARMORS[armorId];
  if (!armor || state.hr < armor.unlockHr || state.equippedArmor[armor.slot] === armorId) return state;
  if (armor.rank === 'high' && !isHighRankUnlocked(state) && !state.ownedArmorIds.includes(armorId)) return state;

  if (state.ownedArmorIds.includes(armorId)) {
    const nextState: GameState = {
      ...state,
      equippedArmor: { ...state.equippedArmor, [armor.slot]: armorId },
      logs: appendLog(state, 'system', `🛡 已穿戴【${armor.name}】`),
    };
    const stats = computeHunterStats(nextState);
    nextState.hunterHp = Math.min(nextState.hunterHp, stats.maxHp);
    return nextState;
  }

  if (!canAfford(state, armor.craftCost)) return state;
  const paid = deductCost(state, armor.craftCost);
  const nextState: GameState = {
    ...state,
    ...paid,
    ownedArmorIds: [...state.ownedArmorIds, armorId],
    equippedArmor: { ...state.equippedArmor, [armor.slot]: armorId },
    logs: appendLog(state, 'loot', `🔨 工坊锻造完成！已穿戴【${armor.name}】`),
  };
  const stats = computeHunterStats(nextState);
  nextState.hunterHp = Math.min(stats.maxHp, nextState.hunterHp + 15);
  return nextState;
}

export function unequipArmorSlot(state: GameState, slot: ArmorSlot): GameState {
  const next = { ...state, equippedArmor: { ...state.equippedArmor, [slot]: null } };
  return { ...next, hunterHp: Math.min(next.hunterHp, computeHunterStats(next).maxHp) };
}

export function meldCharms(
  state: GameState,
  tier: CharmMeldingTier,
  batchCount: 1 | 5 = 1,
  rng: () => number = Math.random
): GameState {
  const cfg = CHARM_MELDING_TIERS[tier];
  if (cfg.requiresHighRank && !isHighRankUnlocked(state)) return state;
  const existing = state.meldedCharms ?? [];
  const room = MAX_MELDED_CHARMS - existing.length;
  const actualCount = Math.min(batchCount, room);
  if (actualCount <= 0) return state;

  const totalPoints = cfg.pointCost * actualCount;
  const totalZenny = cfg.zenny * actualCount;
  const totalMaterials: Record<string, number> = {};
  for (const [mid, qty] of Object.entries(cfg.materials)) {
    totalMaterials[mid] = qty * actualCount;
  }
  if (state.guildPoints < totalPoints) return state;
  if (!canAfford(state, { zenny: totalZenny, materials: totalMaterials })) return state;

  const paid = deductCost(state, { zenny: totalZenny, materials: totalMaterials });
  const created = [];
  let godCount = 0;
  for (let i = 0; i < actualCount; i++) {
    const rolled = rollMeldedCharm(tier, rng);
    const grade = evaluateCharmGrade(rolled);
    if (grade.grade === 'S') {
      rolled.locked = true;
      godCount += 1;
    }
    created.push(rolled);
  }
  const best = [...created].sort(
    (a, b) => evaluateCharmGrade(b).score - evaluateCharmGrade(a).score
  )[0];
  const bestGrade = evaluateCharmGrade(best);
  return {
    ...state,
    ...paid,
    guildPoints: state.guildPoints - totalPoints,
    meldedCharms: [...created, ...existing],
    logs: appendLog(
      state,
      godCount > 0 || bestGrade.grade === 'A' ? 'crit' : 'loot',
      `🔮 【${cfg.name} ×${actualCount}】出炉！最佳：【${best.name}】（R${best.rarity}·${bestGrade.label}）${
        godCount > 0 ? ` · 出货 ${godCount} 枚神护石并已自动锁定！` : ''
      }`
    ),
  };
}

export function toggleCharmLock(state: GameState, charmId: string): GameState {
  const list = state.meldedCharms ?? [];
  if (!list.some((c) => c.id === charmId)) return state;
  return {
    ...state,
    meldedCharms: list.map((c) => (c.id === charmId ? { ...c, locked: !c.locked } : c)),
  };
}

export function dismantleMeldedCharm(state: GameState, charmId: string): GameState {
  const list = state.meldedCharms ?? [];
  const target = list.find((c) => c.id === charmId);
  if (!target || target.locked || state.equippedArmor.charm === charmId) return state;
  const refund = charmDismantleRefund(target);
  const nextDecos = { ...state.armorDecorations };
  delete nextDecos[charmId];
  const nextLoadouts = (state.savedLoadouts ?? []).map((lo) =>
    lo.equippedArmor.charm === charmId
      ? { ...lo, equippedArmor: { ...lo.equippedArmor, charm: null } }
      : lo
  );
  return {
    ...state,
    guildPoints: state.guildPoints + refund.guildPoints,
    materials:
      refund.orichalcite > 0
        ? {
            ...state.materials,
            orichalcite: (state.materials.orichalcite ?? 0) + refund.orichalcite,
          }
        : state.materials,
    meldedCharms: list.filter((c) => c.id !== charmId),
    armorDecorations: nextDecos,
    savedLoadouts: nextLoadouts,
    logs: appendLog(
      state,
      'loot',
      `♻ 分解护石【${target.name}】，回收 ${refund.guildPoints} 调查点${
        refund.orichalcite > 0 ? ` + 七彩矿石×${refund.orichalcite}` : ''
      }。`
    ),
  };
}

export function dismantleUnlockedCharms(state: GameState): GameState {
  const list = state.meldedCharms ?? [];
  const toRemove = list.filter((c) => !c.locked && state.equippedArmor.charm !== c.id);
  if (toRemove.length === 0) return state;
  const removeIds = new Set(toRemove.map((c) => c.id));
  let pts = 0;
  let ori = 0;
  const nextDecos = { ...state.armorDecorations };
  for (const c of toRemove) {
    const r = charmDismantleRefund(c);
    pts += r.guildPoints;
    ori += r.orichalcite;
    delete nextDecos[c.id];
  }
  const nextLoadouts = (state.savedLoadouts ?? []).map((lo) =>
    lo.equippedArmor.charm && removeIds.has(lo.equippedArmor.charm)
      ? { ...lo, equippedArmor: { ...lo.equippedArmor, charm: null } }
      : lo
  );
  return {
    ...state,
    guildPoints: state.guildPoints + pts,
    materials:
      ori > 0
        ? { ...state.materials, orichalcite: (state.materials.orichalcite ?? 0) + ori }
        : state.materials,
    meldedCharms: list.filter((c) => !removeIds.has(c.id)),
    armorDecorations: nextDecos,
    savedLoadouts: nextLoadouts,
    logs: appendLog(
      state,
      'loot',
      `♻ 批量分解 ${toRemove.length} 枚未锁定护石，回收 ${pts} 调查点${
        ori > 0 ? ` + 七彩矿石×${ori}` : ''
      }（已装备与锁定神护石安全保留）。`
    ),
  };
}

export function selectSupportNpc(state: GameState, npcId: NpcId): GameState {
  const npc = SUPPORT_NPCS[npcId];
  if (!npc || state.hr < npc.unlockHr) return state;
  return {
    ...state,
    activeNpcId: npcId,
    logs: appendLog(state, 'npc', `🤝 支援猎人【${npc.name}（${npc.weaponLabel}）】已随行出击！`),
  };
}

export function craftPotionsFromHerbs(state: GameState): GameState {
  if ((state.materials.herb ?? 0) < POTION_HERB_COST) return state;
  const honeyBonus = (state.materials.honey ?? 0) >= 1 ? 1 : 0;
  const nextMat = {
    ...state.materials,
    herb: (state.materials.herb ?? 0) - POTION_HERB_COST,
    ...(honeyBonus ? { honey: (state.materials.honey ?? 0) - 1 } : {}),
  };
  const gain = POTION_CRAFT_QTY + honeyBonus;
  return {
    ...state,
    materials: nextMat,
    potions: state.potions + gain,
    logs: appendLog(state, 'system', `🧪 调合成功：获得 恢复药 ×${gain}`),
  };
}

export function buyPotionPack(state: GameState): GameState {
  if (state.zenny < POTION_PACK_COST) return state;
  return {
    ...state,
    zenny: state.zenny - POTION_PACK_COST,
    potions: state.potions + POTION_PACK_QTY,
    logs: appendLog(state, 'system', `🧪 公会补给站购入 恢复药×${POTION_PACK_QTY}（-${POTION_PACK_COST}z）`),
  };
}

export function potionDelay(c: NonNullable<GameState['combat']>) {
  c.potionCooldownMs = POTION.cooldown[c.difficulty];
  c.hunterNextAttackMs = Math.max(0, c.hunterNextAttackMs) + POTION.delay;
}

export function manualUsePotion(state: GameState): GameState {
  const stats = computeHunterStats(state);
  if (state.potions <= 0 || state.hunterHp >= stats.maxHp || state.combat?.potionCooldownMs || state.phase === 'resting') return state;
  const heal = Math.round(stats.maxHp * POTION.heal);
  const combat = state.combat && { ...state.combat, hunterRedHp: Math.max(0, state.combat.hunterRedHp - heal * .5) };
  if (combat) potionDelay(combat);
  return {
    ...state, combat,
    potions: state.potions - 1,
    hunterHp: Math.min(stats.maxHp, state.hunterHp + heal),
    logs: appendLog(state, 'system', `🧪 手动饮用恢复药，回复 ${heal} 点体力。`),
  };
}

export function sellMaterial(state: GameState, matId: string, qty: number): GameState {
  const mat = MATERIALS[matId];
  const owned = state.materials[matId] ?? 0;
  const sellQty = Math.min(owned, Math.max(0, qty));
  if (!mat || sellQty <= 0) return state;
  const earned = sellQty * mat.sellPrice;
  return {
    ...state,
    zenny: state.zenny + earned,
    materials: { ...state.materials, [matId]: owned - sellQty },
    logs: appendLog(state, 'loot', `💰 出售 ${mat.name}×${sellQty}，获得 ${earned}z。`),
  };
}

export { SOS_ALLY_DURATION_MS, SOS_COOLDOWN_MS };

export function pickSosHunterProfile(
  cloudPool: SosHunterProfile[],
  rng: () => number = Math.random
): SosHunterProfile {
  if (cloudPool.length > 0 && rng() < 0.6) {
    return cloudPool[Math.floor(rng() * cloudPool.length)];
  }
  return DEFAULT_SOS_HUNTERS[Math.floor(rng() * DEFAULT_SOS_HUNTERS.length)];
}

export function fireSosFlare(
  state: GameState,
  rng: () => number = Math.random,
  isAuto = false
): GameState {
  if (state.phase !== 'combat' || !state.combat) return state;
  if (state.activeInvestigation?.contract.modifiers.includes('no_sos')) return state;
  if (state.combat.sosAlly) return state;
  if (state.sosFlares <= 0 || state.sosCooldownMs > 0) return state;

  const stats = computeHunterStats(state);
  const profile = pickSosHunterProfile(state.cloudSosPool ?? [], rng);
  const ally: ActiveSosAlly = {
    ...profile,
    remainingMs: SOS_ALLY_DURATION_MS,
    maxDurationMs: SOS_ALLY_DURATION_MS,
    nextAttackMs: 450,
  };

  // Arrival wide-range life powder heals hunter +25% HP!
  const healAmt = Math.round(stats.maxHp * 0.25);
  const nextHp = Math.min(stats.maxHp, state.hunterHp + healAmt);

  return {
    ...state,
    hunterHp: nextHp,
    sosFlares: state.sosFlares - 1,
    sosCooldownMs: SOS_COOLDOWN_MS,
    combat: {
      ...state.combat,
      sosAlly: ally,
      report: state.combat.report && { ...state.combat.report, assisted: true },
    },
    logs: appendLog(
      state,
      'crit',
      `🎆 ${isAuto ? '[危急自动求救] ' : ''}发射救难信号烟火！${
        ally.isFromCloud ? '云端好友猛男' : '荒野传说猛男'
      }【${ally.name}】(HR${ally.hr}·${ally.archetypeTag}) 空降参战 ${SOS_ALLY_DURATION_MS / 1000}s 并撒出广域生命粉尘(+${healAmt}HP)！${ally.entryQuote}`
    ),
  };
}

export function exchangeSosFlare(state: GameState): GameState {
  if (state.sosFlares >= SOS_FLARE_LIMIT || state.guildPoints < SOS_FLARE_POINT_COST) return state;
  return {
    ...state,
    guildPoints: state.guildPoints - SOS_FLARE_POINT_COST,
    sosFlares: Math.min(SOS_FLARE_LIMIT, state.sosFlares + 1),
    logs: appendLog(state, 'system', `🎆 消耗 ${SOS_FLARE_POINT_COST} 调查点数兑换了 1 发【救难信号烟火】！`),
  };
}

export function claimSurvivorsReward(
  state: GameState,
  summary: SurvivorsRunSummary,
  rng: () => number = Math.random
): { state: GameState; bundle: SurvivorsRewardBundle } {
  const bundle = computeSurvivorsReward(state, summary, rng);
  const nextMaterials = { ...state.materials };
  for (const [matId, qty] of Object.entries(bundle.materials)) {
    nextMaterials[matId] = (nextMaterials[matId] ?? 0) + qty;
  }
  const nextDecorations = { ...(state.ownedDecorations ?? {}) };
  for (const decoId of bundle.decorations) {
    nextDecorations[decoId] = (nextDecorations[decoId] ?? 0) + 1;
  }
  const summaryText = bundle.displayItems.map((d) => d.label).join(' · ');
  const nextState: GameState = {
    ...state,
    zenny: state.zenny + bundle.zenny,
    guildPoints: state.guildPoints + bundle.guildPoints,
    materials: nextMaterials,
    ownedDecorations: nextDecorations,
    logs: appendLog(
      state,
      bundle.grade === 'S' || bundle.grade === 'A' ? 'crit' : 'loot',
      `🎮 【百兽夜行 ${bundle.grade}级评价】存活 ${Math.floor(summary.survivedSec)}s · 击破 ${summary.kills} 只！获得 +${bundle.zenny}z · +${bundle.guildPoints}点 · ${summaryText}`
    ),
  };
  return { state: nextState, bundle };
}

export function unlockWeaponTalent(
  state: GameState,
  weaponType: WeaponType,
  nodeId: string
): GameState {
  if (!canUnlockWeaponTalent(state, weaponType, nodeId)) return state;
  const tree = WEAPON_TALENT_TREES[weaponType];
  const node = tree.nodes.find((n) => n.id === nodeId);
  if (!node) return state;
  const prevList = state.weaponTalents?.[weaponType] ?? [];
  const sibling = findUnlockedSiblingInChoiceGroup(state, weaponType, nodeId);
  const nextList = sibling
    ? [...prevList.filter((id) => id !== sibling.id), nodeId]
    : [...prevList, nodeId];
  const nextTalents: Partial<Record<WeaponType, string[]>> = {
    ...(state.weaponTalents ?? {}),
    [weaponType]: nextList,
  };
  return {
    ...state,
    weaponTalents: nextTalents,
    logs: appendLog(
      state,
      'crit',
      sibling
        ? `🔄 【${WEAPON_TYPE_META[weaponType].name}流派抉择切换】由【${sibling.name}】切换为【${node.icon} ${node.name}】（${node.shortTag}）！`
        : `🌳 【${WEAPON_TYPE_META[weaponType].name}天赋解锁】激活【${node.icon} ${node.name}】（${node.shortTag}）！`
    ),
  };
}

export function resetWeaponTalents(state: GameState, weaponType: WeaponType): GameState {
  const prevList = state.weaponTalents?.[weaponType] ?? [];
  if (prevList.length === 0) return state;
  const nextTalents = { ...(state.weaponTalents ?? {}) };
  delete nextTalents[weaponType];
  return {
    ...state,
    weaponTalents: nextTalents,
    logs: appendLog(
      state,
      'system',
      `🔄 已免费重置【${WEAPON_TYPE_META[weaponType].name}】天赋树，全部天赋点已返还！`
    ),
  };
}
