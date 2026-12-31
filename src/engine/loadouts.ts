import { openingEstimate } from './monsterMechanics';
import { currentTactics } from './tactics';
import { computeWeaponTalentEffects } from './weaponTalents';
import { DECORATION_LIST, DECORATIONS } from '../data/decorations';
import { gearBill, affordable, gearStatus, type GearSource, type WeaponScope } from './gearAvailability';
import { ARMOR_LIST, WEAPON_LIST, ARMORS } from '../data/equipment';
import { MONSTERS } from '../data/monsters';
import { SKILLS } from '../data/skills';
import type { ArmorSlot, GameState, MonsterDefinition, SkillId } from '../types/game';
import { getAllOwnedWeaponDefs, resolveWeapon } from './artian';
import { resolveArmor } from './charms';
import { armorDefenseBonus, computeHunterStats, targetDps, recommendedDefense } from './stats';

export type SmartLoadoutMode = 'target_dps' | 'survival' | 'gather' | 'stable' | 'break';
export interface BuildOptions {
  scope?: WeaponScope;
  source?: GearSource;
  keepWeapon?: boolean;
  lockCharmId?: string | null;
}

function optionsFor(state: GameState, options: BuildOptions) {
  const source = options.source ?? 'owned';
  const scope = options.keepWeapon ? 'exact' : options.scope ?? 'type';
  const current = resolveWeapon(state, state.equippedWeaponId);
  const weapons = getAllOwnedWeaponDefs(state);
  const armors = [...state.ownedArmorIds];
  if (source !== 'owned') {
    const include = (item: (typeof ARMOR_LIST)[number] | (typeof WEAPON_LIST)[number]) => {
      const status = gearStatus(state, item);
      return status === 'craft' || (source === 'ideal' && status === 'missing');
    };
    weapons.push(...WEAPON_LIST.filter(include));
    armors.push(...ARMOR_LIST.filter(include).map(a => a.id));
  }
  return {
    weapons: weapons.filter(w => scope === 'all' || (scope === 'type' ? w.type === current.type : w.id === current.id)),
    armors,
    fits: (id: string, armor: GameState['equippedArmor']) => source !== 'craft' || affordable(state, gearBill(state, id, armor).cost),
  };
}

export interface MetaBuildTemplate {
  id: string;
  name: string;
  tag: string;
  accentColor: string;
  summary: string;
  armor: Record<ArmorSlot, string>;
}

export const META_BUILD_TEMPLATES: MetaBuildTemplate[] = [
  {
    id: 'meta_gore_crit',
    name: '黑蚀无我满暴流 (α)',
    tag: '极限输出',
    accentColor: '#c382ff',
    summary: '黑蚀上位α4件套克服狂龙症+无我境界+精神抖擞，轻松拉满100%弱点会心！',
    armor: {
      helm: 'gore_hr_helm',
      chest: 'gore_hr_chest',
      arms: 'gore_hr_arms',
      waist: 'gore_hr_waist',
      legs: 'gore_hr_legs',
      charm: 'charm_crit',
    },
  },
  {
    id: 'meta_arkveld_vamp',
    name: '锁刃加速再生流 (α)',
    tag: '稳挂历战',
    accentColor: '#6ad196',
    summary: '锁刃上位α4件套加速再生回血+锁刃刺击280无视肉质固伤，安逸挂机0猫车！',
    armor: {
      helm: 'arkveld_hr_helm',
      chest: 'arkveld_hr_chest',
      arms: 'arkveld_hr_arms',
      waist: 'arkveld_hr_waist',
      legs: 'arkveld_hr_legs',
      charm: 'charm_breaker',
    },
  },
  {
    id: 'meta_nu_counter',
    name: '狱焰逆袭碰瓷流 (α)',
    tag: '红血爆发',
    accentColor: '#ff7847',
    summary: '狱焰蛸上位α4件套黑炎叛逆+逆袭+怨恨，挨打留红血反而伤害暴涨！',
    armor: {
      helm: 'nu_udra_hr_helm',
      chest: 'nu_udra_hr_chest',
      arms: 'nu_udra_hr_arms',
      waist: 'nu_udra_hr_waist',
      legs: 'nu_udra_hr_legs',
      charm: 'charm_counter',
    },
  },
  {
    id: 'meta_zoh_tank',
    name: '白炽超恢复铁壁套 (α)',
    tag: '防猫车抗压',
    accentColor: '#69c9ff',
    summary: '白炽龙上位α4件套超恢复力+10%常驻减伤+高防御，克制历战大招！',
    armor: {
      helm: 'zoh_shia_hr_helm',
      chest: 'zoh_shia_hr_chest',
      arms: 'zoh_shia_hr_arms',
      waist: 'zoh_shia_hr_waist',
      legs: 'zoh_shia_hr_legs',
      charm: 'charm_guard',
    },
  },
];

const SLOTS: ArmorSlot[] = ['helm', 'chest', 'arms', 'waist', 'legs', 'charm'];

export function totalOverflowLevels(overflows?: Partial<Record<SkillId, number>>): number {
  if (!overflows) return 0;
  return Object.values(overflows).reduce((sum, n) => sum + (n ?? 0), 0);
}

function slotPotentialValue(
  state: GameState,
  weaponId: string,
  equippedArmor: Record<ArmorSlot, string | null>
): number {
  const totalOwnedDecos = Object.values(state.ownedDecorations ?? {}).reduce((a, b) => a + b, 0);
  if (totalOwnedDecos <= 0) return 0;
  let pts = 0;
  const w = resolveWeapon(state, weaponId);
  for (const s of w.decoSlots ?? []) pts += s;
  for (const slot of SLOTS) {
    const a = resolveArmor(state, equippedArmor[slot]);
    if (!a?.decoSlots) continue;
    for (const s of a.decoSlots) pts += s;
  }
  return Math.min(pts, totalOwnedDecos * 3) * 1.8;
}

export function scoreLoadout(
  state: GameState,
  mode: SmartLoadoutMode,
  target: MonsterDefinition,
  includeSlotPotential = false
): number {
  const stats = computeHunterStats(state);
  const overflowPenalty = totalOverflowLevels(stats.skillOverflows) * 14;
  const slotBonus = includeSlotPotential
    ? slotPotentialValue(state, state.equippedWeaponId, state.equippedArmor)
    : 0;

  if (mode === 'stable' || mode === 'break') {
    const diff = state.combat?.difficulty ?? state.difficulty;
    const defense = recommendedDefense(target, diff);
    const res = stats.elementRes[target.element] ?? 0;
    const safety = Math.min(1.15, (stats.defense + res * 2) / defense) * stats.maxHp / 125;
    const breakPower = stats.partBreakMult * resolveWeapon(state, state.equippedWeaponId).partBreakPower / 20;
    const weapon = resolveWeapon(state, state.equippedWeaponId);
    const talents = computeWeaponTalentEffects(state, weapon.type);
    const openings = openingEstimate(target, currentTactics(state, weapon.type), stats, talents.triggers.has('smash'));
    const damage = targetDps(stats, target) * (1 + openings * .2);
    const score = mode === 'break' ? damage * breakPower : damage * Math.min(1, safety) + 85 * Math.min(1, safety) + 8 * breakPower
      + (stats.skills.divine_blessing ?? 0) * 4 + (stats.skills.health_boost ?? 0) * 3;
    return score * 10 + slotBonus - overflowPenalty;
  }
  if (mode === 'target_dps') {
    const dps = targetDps(stats, target);
    const hasRegen = stats.activeSetBonuses.some(
      (s) => s.id === 'arkveld_hunger' || s.id === 'guardian_arkveld' || s.id === 'zoh_shia'
    );
    const condSkillBonus =
      (stats.skills.agitator ?? 0) * 6.5 +
      (stats.skills.burst ?? 0) * 5.5 +
      (stats.skills.flayer ?? 0) * 5.0 +
      (stats.skills.counterstrike ?? 0) * 4.5 +
      (stats.skills.partbreaker ?? 0) * 3.0;
    return dps * 10 + stats.defense * 0.22 + (hasRegen ? 12 : 0) + condSkillBonus + slotBonus - overflowPenalty;
  }
  if (mode === 'survival') {
    const res = stats.elementRes[target.element] ?? 0;
    const db = stats.skills.divine_blessing ?? 0;
    const regenBonus = stats.activeSetBonuses.reduce((sum, s) => {
      if (s.id === 'zoh_shia') return sum + (s.pieces >= 4 ? 140 : 60);
      if (s.id === 'arkveld_hunger' || s.id === 'guardian_arkveld') return sum + (s.pieces >= 4 ? 110 : 50);
      if (s.id === 'gravios' || s.id === 'uth_duna') return sum + (s.pieces >= 4 ? 90 : 35);
      return sum;
    }, 0);
    return (
      stats.defense * 2.2 +
      stats.maxHp * 1.6 +
      db * 28 +
      res * 3.5 +
      regenBonus +
      targetDps(stats, target) * 0.4 +
      slotBonus -
      overflowPenalty
    );
  }
  // gather mode
  return (
    stats.gatherBonusPct * 12 +
    stats.adaptabilityLevel * 45 +
    stats.defense * 0.35 +
    stats.maxHp * 0.2 +
    slotBonus -
    overflowPenalty
  );
}

/**
 * Automatically packs all owned decorations into the equipped armor + charm + weapon slots
 * without EVER overflowing any skill past its maxLevel!
 */
export function optimizeDecorationsForGear(
  state: GameState,
  weaponId: string,
  equippedArmor: Record<ArmorSlot, string | null>,
  mode: SmartLoadoutMode,
  target: MonsterDefinition
): {
  armorDecorations: Record<string, Array<string | null>>;
  weaponDecorations: Record<string, Array<string | null>>;
  socketedCount: number;
} {
  // Fresh inventory pool of ALL owned decorations (reclaiming jewels from unequipped gear!)
  const pool: Record<string, number> = { ...(state.ownedDecorations ?? {}) };
  const armorDecorations: Record<string, Array<string | null>> = {};
  const weaponDecorations: Record<string, Array<string | null>> = {};

  interface SlotRef {
    ownerKind: 'armor' | 'weapon';
    ownerId: string;
    slotIndex: number;
    slotSize: 1 | 2 | 3;
  }

  const allSlots: SlotRef[] = [];
  const weapon = resolveWeapon(state, weaponId);
  if (weapon.decoSlots && weapon.decoSlots.length > 0) {
    weaponDecorations[weapon.id] = weapon.decoSlots.map(() => null);
    weapon.decoSlots.forEach((slotSize, idx) => {
      allSlots.push({ ownerKind: 'weapon', ownerId: weapon.id, slotIndex: idx, slotSize });
    });
  }

  for (const slot of SLOTS) {
    const aid = equippedArmor[slot];
    if (!aid) continue;
    const armor = resolveArmor(state, aid);
    if (!armor?.decoSlots || armor.decoSlots.length === 0) continue;
    armorDecorations[aid] = armor.decoSlots.map(() => null);
    armor.decoSlots.forEach((slotSize, idx) => {
      allSlots.push({ ownerKind: 'armor', ownerId: aid, slotIndex: idx, slotSize });
    });
  }

  if (allSlots.length === 0) {
    return { armorDecorations: {}, weaponDecorations: {}, socketedCount: 0 };
  }

  // Pack smallest slots first (1 -> 2 -> 3) so Lv1 jewels don't hog Lv3 slots!
  allSlots.sort((a, b) => a.slotSize - b.slotSize);

  let socketedCount = 0;
  let workingState: GameState = {
    ...state,
    equippedWeaponId: weaponId,
    equippedArmor,
    armorDecorations,
    weaponDecorations,
  };

  for (const sRef of allSlots) {
    const curStats = computeHunterStats(workingState);
    const baseScore = scoreLoadout(workingState, mode, target, false);

    let bestDecoId: string | null = null;
    let bestScore = baseScore;

    for (const deco of DECORATION_LIST) {
      if (deco.slotSize > sRef.slotSize) continue;
      if ((pool[deco.id] ?? 0) <= 0) continue;
      // Strict anti-overflow guard: skip any jewel whose skill is already capped!
      const curLv = curStats.skills[deco.skillId] ?? 0;
      const cap = SKILLS[deco.skillId]?.maxLevel ?? 5;
      if (curLv >= cap) continue;
      // Skip element jewels on non-elemental / status weapons in DPS mode
      if (
        (deco.skillId === 'element_boost' || deco.skillId === 'crit_element') &&
        curStats.element === 'none'
      ) {
        continue;
      }

      if (sRef.ownerKind === 'weapon') {
        weaponDecorations[sRef.ownerId][sRef.slotIndex] = deco.id;
      } else {
        armorDecorations[sRef.ownerId][sRef.slotIndex] = deco.id;
      }
      const trialScore = scoreLoadout(workingState, mode, target, false);
      // Slight preference for matching slot size exactly when scores tie
      const tieBonus = deco.slotSize === sRef.slotSize ? 0.05 : 0;
      if (trialScore + tieBonus > bestScore) {
        bestScore = trialScore + tieBonus;
        bestDecoId = deco.id;
      }
    }

    if (sRef.ownerKind === 'weapon') {
      weaponDecorations[sRef.ownerId][sRef.slotIndex] = bestDecoId;
    } else {
      armorDecorations[sRef.ownerId][sRef.slotIndex] = bestDecoId;
    }
    if (bestDecoId && DECORATIONS[bestDecoId]) {
      pool[bestDecoId] -= 1;
      socketedCount += 1;
    }
    workingState = {
      ...workingState,
      armorDecorations,
      weaponDecorations,
    };
  }

  // Strip empty slot arrays cleanly
  for (const [k, arr] of Object.entries(armorDecorations)) {
    if (!arr.some(Boolean)) delete armorDecorations[k];
  }
  for (const [k, arr] of Object.entries(weaponDecorations)) {
    if (!arr.some(Boolean)) delete weaponDecorations[k];
  }

  return { armorDecorations, weaponDecorations, socketedCount };
}

export function buildRecommendedLoadout(
  state: GameState,
  mode: SmartLoadoutMode,
  options: BuildOptions = {}
): {
  weaponId: string;
  equippedArmor: Record<ArmorSlot, string | null>;
  armorDecorations: Record<string, Array<string | null>>;
  weaponDecorations: Record<string, Array<string | null>>;
  socketedCount: number;
  overflowBefore: number;
  overflowAfter: number;
  summary: string;
} {
  const target = state.combat
    ? MONSTERS[state.combat.monsterId]
    : MONSTERS[state.targetMonsterId] ?? MONSTERS.chatacabra;

  const overflowBefore = totalOverflowLevels(computeHunterStats(state).skillOverflows);

  // 1. Choose Weapon (unless keepWeapon is explicitly requested)
  let bestWeaponId = state.equippedWeaponId;
  const { weapons: ownedWeapons, armors, fits } = optionsFor(state, options);
  if (mode !== 'gather' && ownedWeapons.length > 1) {
    let bestWeaponScore = -Infinity;
    for (const w of ownedWeapons) {
      const candState: GameState = { ...state, equippedWeaponId: w.id };
      const sc = scoreLoadout(candState, mode, target, true);
      if (sc > bestWeaponScore) {
        bestWeaponScore = sc;
        bestWeaponId = w.id;
      }
    }
  }

  // 2. Gather owned armors + all melded charms per slot
  const bySlot: Record<ArmorSlot, string[]> = {
    helm: [],
    chest: [],
    arms: [],
    waist: [],
    legs: [],
    charm: [],
  };
  for (const aid of armors) {
    const a = ARMORS[aid];
    if (a) bySlot[a.slot].push(aid);
  }
  for (const mc of state.meldedCharms ?? []) {
    bySlot.charm.push(mc.id);
  }

  const lockedCharm =
    options.lockCharmId !== undefined && options.lockCharmId !== null
      ? options.lockCharmId
      : null;
  if (lockedCharm) {
    bySlot.charm = [lockedCharm];
  }

  // Evaluate armor combinations cleanly with empty decorations + open-slot potential,
  // then auto-pack optimal non-overflowing decorations onto the best combinations!
  const blankDecoState: GameState = {
    ...state,
    equippedWeaponId: bestWeaponId,
    armorDecorations: {},
    weaponDecorations: {},
  };

  const candidates: Array<Record<ArmorSlot, string | null>> = [];

  // Candidate 0: Current equipped armor (with locked charm if requested)
  candidates.push({
    ...state.equippedArmor,
    ...(lockedCharm ? { charm: lockedCharm } : {}),
  });

  // Candidate A: Greedy start from highest base piece per slot
  const greedy: Record<ArmorSlot, string | null> = {
    ...state.equippedArmor,
    ...(lockedCharm ? { charm: lockedCharm } : {}),
  };
  for (const slot of SLOTS) {
    if (slot === 'charm' && lockedCharm) continue;
    const list = bySlot[slot];
    if (list.length === 0) continue;
    let bestId = greedy[slot];
    let bestVal = -Infinity;
    for (const aid of list) {
      const a = resolveArmor(state, aid);
      if (!a) continue;
      const enh = a.slot !== 'charm' ? (state.armorEnhanceLevels?.[aid] ?? 0) : 0;
      const def = a.defense + (a.slot !== 'charm' ? armorDefenseBonus(a.rarity, enh) : 0);
      const val =
        mode === 'gather'
          ? (a.skills.botanist ?? 0) * 500 + (a.skills.adaptability ?? 0) * 150 + def
          : mode === 'survival'
            ? def * 2 + (a.skills.health_boost ?? 0) * 40 + (a.skills.divine_blessing ?? 0) * 35
            : def * 0.5 + a.rarity * 25;
      if (val > bestVal) {
        bestVal = val;
        bestId = aid;
      }
    }
    greedy[slot] = bestId;
  }
  candidates.push(greedy);

  // Candidate B: Owned full/4-piece set keys (preserves strong 4pc set bonuses while letting 1 off-piece prevent overflow!)
  const ownedSetCounts: Record<string, Record<ArmorSlot, string | null>> = {};
  for (const aid of armors) {
    const a = ARMORS[aid];
    if (!a || a.slot === 'charm') continue;
    if (!ownedSetCounts[a.setKey]) {
      ownedSetCounts[a.setKey] = { ...greedy };
    }
    ownedSetCounts[a.setKey][a.slot] = aid;
  }
  for (const map of Object.values(ownedSetCounts)) {
    candidates.push(map);
  }

  // Refine each candidate with 3 passes of coordinate ascent (aware of overflow penalties & slot potential!)
  const rankedSeeds: Array<{ armor: Record<ArmorSlot, string | null>; score: number }> = [];
  const seenKeys = new Set<string>();

  const seeds = candidates.filter(a => fits(bestWeaponId, a)).sort((a,b) =>
    scoreLoadout({ ...blankDecoState, equippedArmor: b }, mode, target, true) - scoreLoadout({ ...blankDecoState, equippedArmor: a }, mode, target, true));
  for (const seed of [candidates[0], ...seeds.slice(0, 4)]) {
    const cur = { ...seed };
    if (lockedCharm) cur.charm = lockedCharm;
    for (let pass = 0; pass < 3; pass++) {
      let changed = false;
      for (const slot of SLOTS) {
        if (slot === 'charm' && lockedCharm) continue;
        const list = bySlot[slot];
        if (list.length === 0) continue;
        let slotBestId = cur[slot];
        let slotBestScore = scoreLoadout(
          { ...blankDecoState, equippedArmor: cur },
          mode,
          target,
          true
        );
        for (const aid of list) {
          const trial = { ...cur, [slot]: aid };
          if (!fits(bestWeaponId, trial)) continue;
          const sc = scoreLoadout(
            { ...blankDecoState, equippedArmor: trial },
            mode,
            target,
            true
          );
          if (sc > slotBestScore) {
            slotBestScore = sc;
            slotBestId = aid;
          }
        }
        if (slotBestId !== cur[slot]) {
          cur[slot] = slotBestId;
          changed = true;
        }
      }
      if (!changed) break;
    }
    const sig = SLOTS.map((s) => cur[s] ?? '').join('|');
    if (!seenKeys.has(sig)) {
      seenKeys.add(sig);
      rankedSeeds.push({
        armor: cur,
        score: scoreLoadout({ ...blankDecoState, equippedArmor: cur }, mode, target, true),
      });
    }
  }

  // Take top 3 distinct armor+charm finalists and run full anti-overflow decoration optimization on each!
  rankedSeeds.sort((a, b) => b.score - a.score);
  const finalists = rankedSeeds.slice(0, 3);

  let bestArmor: Record<ArmorSlot, string | null> = finalists[0]?.armor ?? { ...state.equippedArmor };
  let bestDecos = optimizeDecorationsForGear(state, bestWeaponId, bestArmor, mode, target);
  let bestFinalScore = -Infinity;

  for (const cand of finalists) {
    const decos = optimizeDecorationsForGear(state, bestWeaponId, cand.armor, mode, target);
    const sc = scoreLoadout(
      {
        ...state,
        equippedWeaponId: bestWeaponId,
        equippedArmor: cand.armor,
        armorDecorations: decos.armorDecorations,
        weaponDecorations: decos.weaponDecorations,
      },
      mode,
      target,
      false
    );
    if (sc > bestFinalScore) {
      bestFinalScore = sc;
      bestArmor = cand.armor;
      bestDecos = decos;
    }
  }

  const finalStats = computeHunterStats({
    ...state,
    equippedWeaponId: bestWeaponId,
    equippedArmor: bestArmor,
    armorDecorations: bestDecos.armorDecorations,
    weaponDecorations: bestDecos.weaponDecorations,
  });
  const overflowAfter = totalOverflowLevels(finalStats.skillOverflows);
  const charmObj = resolveArmor(state, bestArmor.charm);
  const decoNote = bestDecos.socketedCount > 0 ? ` · 自动嵌珠${bestDecos.socketedCount}颗` : '';
  const overflowNote =
    overflowBefore > overflowAfter
      ? ` · 消除${overflowBefore - overflowAfter}级溢出`
      : overflowAfter === 0
        ? ' · 0溢出'
        : '';

  const summary = lockedCharm && charmObj
    ? `围绕【${charmObj.name}】混装重配：${targetDps(finalStats, target)} DPS · 防${finalStats.defense}${decoNote}${overflowNote}`
    : mode !== 'survival' && mode !== 'gather'
      ? `针对【${target.name}】推荐：${resolveWeapon(state, bestWeaponId).name} · ${targetDps(finalStats, target)} DPS · 防${finalStats.defense}${decoNote}${overflowNote}`
      : mode === 'survival'
        ? `防猫车高防配装：防${finalStats.defense} · 体力${finalStats.maxHp}${decoNote}${overflowNote}`
        : `区域挂机采集专精：采集+${finalStats.gatherBonusPct}% · 环境适应Lv.${finalStats.adaptabilityLevel}${decoNote}`;

  return {
    weaponId: bestWeaponId,
    equippedArmor: bestArmor,
    armorDecorations: bestDecos.armorDecorations,
    weaponDecorations: bestDecos.weaponDecorations,
    socketedCount: bestDecos.socketedCount,
    overflowBefore,
    overflowAfter,
    summary,
  };
}

export interface DesiredSkillBuildOptions extends BuildOptions {
  preferHighestGearLevel?: boolean;
  allowCraftableDecorations?: boolean;
}

export interface DesiredSkillBuildResult {
  weaponId: string;
  equippedArmor: Record<ArmorSlot, string | null>;
  armorDecorations: Record<string, Array<string | null>>;
  weaponDecorations: Record<string, Array<string | null>>;
  socketedCount: number;
  achieved: Partial<Record<SkillId, number>>;
  missing: Array<{ skillId: SkillId; current: number; target: number }>;
  allMet: boolean;
  overflowAfter: number;
  craftableDecorations: Record<string, number>;
  craftableDecoTotalCost: { zenny: number; materials: Record<string, number> };
  summary: string;
}

function canAffordCostFrom(
  zenny: number,
  mats: Record<string, number>,
  cost: { zenny: number; materials: Record<string, number> }
): boolean {
  if (zenny < cost.zenny) return false;
  return Object.entries(cost.materials).every(([id, qty]) => (mats[id] ?? 0) >= qty);
}

function armorGearLevelScore(state: GameState, aid: string | null): number {
  const a = resolveArmor(state, aid);
  if (!a) return 0;
  if (a.slot === 'charm') {
    return a.rarity * 18;
  }
  const enh = state.armorEnhanceLevels?.[a.id] ?? 0;
  const effDef = a.defense + armorDefenseBonus(a.rarity, enh);
  return (a.rank === 'high' ? 1350 : 0) + a.rarity * 140 + effDef * 1.2;
}

function scoreDesiredSkills(
  state: GameState,
  desired: Partial<Record<SkillId, number>>,
  targetMonster: MonsterDefinition,
  includeSlotPotential = false,
  preferHighestGearLevel = true,
  allowCraftableDecorations = true
): number {
  const stats = computeHunterStats(state);
  let score = 0;

  for (const [sid, wantRaw] of Object.entries(desired) as Array<[SkillId, number]>) {
    const cap = SKILLS[sid]?.maxLevel ?? 5;
    const want = Math.max(0, Math.min(cap, wantRaw));
    if (want <= 0) continue;
    const cur = stats.skills[sid] ?? 0;
    const matched = Math.min(cur, want);
    score += matched * 10_000_000;
    if (matched >= want) score += 100_000;
    // Slight bonus for extra useful non-overflowing levels up to cap
    if (cur > want) score += (cur - want) * 35;
  }

  // Penalize wasted overflow levels strongly so mixed sets replace redundant pieces cleanly!
  score -= totalOverflowLevels(stats.skillOverflows) * 20_000;

  // By default, prioritize highest gear level (HR rank + rarity + defense) so solver builds from top-tier gear!
  if (preferHighestGearLevel) {
    for (const slot of SLOTS) {
      score += armorGearLevelScore(state, state.equippedArmor[slot]);
    }
  }

  if (includeSlotPotential) {
    // Value open decoration slots heavily during armor search because owned OR craftable jewels can complete desired skills!
    const owned = state.ownedDecorations ?? {};
    let usefulDecoCount = 0;
    for (const d of DECORATION_LIST) {
      if ((owned[d.id] ?? 0) > 0) usefulDecoCount += owned[d.id];
      else if (
        allowCraftableDecorations &&
        (desired[d.skillId] ?? 0) > 0 &&
        state.hr >= d.unlockHr &&
        canAffordCostFrom(state.zenny, state.materials, d.craftCost)
      ) {
        usefulDecoCount += 2;
      }
    }
    if (usefulDecoCount > 0) {
      let slotScore = 0;
      const w = resolveWeapon(state, state.equippedWeaponId);
      for (const s of w.decoSlots ?? []) slotScore += s * 140;
      for (const slot of SLOTS) {
        const a = resolveArmor(state, state.equippedArmor[slot]);
        for (const s of a?.decoSlots ?? []) slotScore += s * 140;
      }
      score += Math.min(slotScore, usefulDecoCount * 420);
    }
  }

  // Tie-breakers: DPS, defense, and active set bonuses
  score += targetDps(stats, targetMonster) * 2.2 + stats.defense * 0.35 + stats.activeSetBonuses.length * 40;
  return score;
}

function optimizeDecorationsForDesiredSkills(
  state: GameState,
  weaponId: string,
  equippedArmor: Record<ArmorSlot, string | null>,
  desired: Partial<Record<SkillId, number>>,
  targetMonster: MonsterDefinition,
  preferHighestGearLevel = true,
  allowCraftableDecorations = true
): {
  armorDecorations: Record<string, Array<string | null>>;
  weaponDecorations: Record<string, Array<string | null>>;
  socketedCount: number;
  craftableDecorations: Record<string, number>;
  craftableDecoTotalCost: { zenny: number; materials: Record<string, number> };
} {
  const pool: Record<string, number> = { ...(state.ownedDecorations ?? {}) };
  const gear = gearBill(state, weaponId, equippedArmor).cost;
  let remZenny = state.zenny - gear.zenny;
  const remMats: Record<string, number> = { ...state.materials };
  for (const [id, qty] of Object.entries(gear.materials)) remMats[id] = (remMats[id] ?? 0) - qty;
  const craftableDecorations: Record<string, number> = {};
  const craftableDecoTotalCost: { zenny: number; materials: Record<string, number> } = {
    zenny: 0,
    materials: {},
  };
  const armorDecorations: Record<string, Array<string | null>> = {};
  const weaponDecorations: Record<string, Array<string | null>> = {};

  interface SlotRef {
    ownerKind: 'armor' | 'weapon';
    ownerId: string;
    slotIndex: number;
    slotSize: 1 | 2 | 3;
  }

  const allSlots: SlotRef[] = [];
  const weapon = resolveWeapon(state, weaponId);
  if (weapon.decoSlots && weapon.decoSlots.length > 0) {
    weaponDecorations[weapon.id] = weapon.decoSlots.map(() => null);
    weapon.decoSlots.forEach((slotSize, idx) => {
      allSlots.push({ ownerKind: 'weapon', ownerId: weapon.id, slotIndex: idx, slotSize });
    });
  }
  for (const slot of SLOTS) {
    const aid = equippedArmor[slot];
    if (!aid) continue;
    const armor = resolveArmor(state, aid);
    if (!armor?.decoSlots || armor.decoSlots.length === 0) continue;
    armorDecorations[aid] = armor.decoSlots.map(() => null);
    armor.decoSlots.forEach((slotSize, idx) => {
      allSlots.push({ ownerKind: 'armor', ownerId: aid, slotIndex: idx, slotSize });
    });
  }

  if (allSlots.length === 0) {
    return {
      armorDecorations: {},
      weaponDecorations: {},
      socketedCount: 0,
      craftableDecorations,
      craftableDecoTotalCost,
    };
  }

  // Pack smallest slots first (1 -> 2 -> 3) so Lv1 jewels never hog Lv3 slots!
  allSlots.sort((a, b) => a.slotSize - b.slotSize);

  let socketedCount = 0;
  let workingState: GameState = {
    ...state,
    equippedWeaponId: weaponId,
    equippedArmor,
    armorDecorations,
    weaponDecorations,
  };

  for (const sRef of allSlots) {
    const curStats = computeHunterStats(workingState);
    const baseScore = scoreDesiredSkills(
      workingState,
      desired,
      targetMonster,
      false,
      preferHighestGearLevel,
      allowCraftableDecorations
    );

    let bestDecoId: string | null = null;
    let bestNeedsCraft = false;
    let bestScore = baseScore;

    for (const deco of DECORATION_LIST) {
      if (deco.slotSize > sRef.slotSize) continue;
      const curLv = curStats.skills[deco.skillId] ?? 0;
      const cap = SKILLS[deco.skillId]?.maxLevel ?? 5;
      if (curLv >= cap) continue;

      const hasOwned = (pool[deco.id] ?? 0) > 0;
      const wantThisSkill = (desired[deco.skillId] ?? 0) > curLv;
      const canCraftNew =
        !hasOwned &&
        allowCraftableDecorations &&
        wantThisSkill &&
        state.hr >= deco.unlockHr &&
        canAffordCostFrom(remZenny, remMats, deco.craftCost);

      if (!hasOwned && !canCraftNew) continue;

      if (sRef.ownerKind === 'weapon') {
        weaponDecorations[sRef.ownerId][sRef.slotIndex] = deco.id;
      } else {
        armorDecorations[sRef.ownerId][sRef.slotIndex] = deco.id;
      }
      const trialScore = scoreDesiredSkills(
        workingState,
        desired,
        targetMonster,
        false,
        preferHighestGearLevel,
        allowCraftableDecorations
      );
      const exactFitBonus = deco.slotSize === sRef.slotSize ? 0.5 : 0;
      // Prefer already-owned jewel on exact ties so we only prompt to craft jewels that genuinely upgrade target skills!
      const craftTiePenalty = canCraftNew ? -2 : 0;
      if (trialScore + exactFitBonus + craftTiePenalty > bestScore) {
        bestScore = trialScore + exactFitBonus + craftTiePenalty;
        bestDecoId = deco.id;
        bestNeedsCraft = canCraftNew;
      }
    }

    if (sRef.ownerKind === 'weapon') {
      weaponDecorations[sRef.ownerId][sRef.slotIndex] = bestDecoId;
    } else {
      armorDecorations[sRef.ownerId][sRef.slotIndex] = bestDecoId;
    }
    if (bestDecoId && DECORATIONS[bestDecoId]) {
      const chosen = DECORATIONS[bestDecoId];
      if (bestNeedsCraft) {
        remZenny -= chosen.craftCost.zenny;
        craftableDecoTotalCost.zenny += chosen.craftCost.zenny;
        for (const [matId, qty] of Object.entries(chosen.craftCost.materials)) {
          remMats[matId] = Math.max(0, (remMats[matId] ?? 0) - qty);
          craftableDecoTotalCost.materials[matId] =
            (craftableDecoTotalCost.materials[matId] ?? 0) + qty;
        }
        craftableDecorations[bestDecoId] = (craftableDecorations[bestDecoId] ?? 0) + 1;
      } else {
        pool[bestDecoId] -= 1;
      }
      socketedCount += 1;
    }
    workingState = {
      ...workingState,
      armorDecorations,
      weaponDecorations,
    };
  }

  for (const [k, arr] of Object.entries(armorDecorations)) {
    if (!arr.some(Boolean)) delete armorDecorations[k];
  }
  for (const [k, arr] of Object.entries(weaponDecorations)) {
    if (!arr.some(Boolean)) delete weaponDecorations[k];
  }

  return {
    armorDecorations,
    weaponDecorations,
    socketedCount,
    craftableDecorations,
    craftableDecoTotalCost,
  };
}

/**
 * Classic Monster Hunter Skill-Target Auto-Builder (指定技能自动配装器):
 * Given user-specified target skill levels (e.g. 攻击5 + 看破5 + 弱特5 + 属性3),
 * automatically searches owned 5-slot armors + owned/melded charms + owned/craftable decorations
 * (defaulting to highest gear level first!) to maximize exact target-skill coverage with zero overflow!
 */
export function buildLoadoutForDesiredSkills(
  state: GameState,
  desiredSkills: Partial<Record<SkillId, number>>,
  options: DesiredSkillBuildOptions = {
    scope: 'type',
    preferHighestGearLevel: true,
    allowCraftableDecorations: true,
  }
): DesiredSkillBuildResult {
  const targetMonster = state.combat
    ? MONSTERS[state.combat.monsterId]
    : MONSTERS[state.targetMonsterId] ?? MONSTERS.chatacabra;

  const cleanDesired: Partial<Record<SkillId, number>> = {};
  for (const [sid, lv] of Object.entries(desiredSkills) as Array<[SkillId, number]>) {
    if (SKILLS[sid] && lv > 0) {
      cleanDesired[sid] = Math.min(SKILLS[sid].maxLevel, Math.floor(lv));
    }
  }

  const preferHighestGearLevel = options.preferHighestGearLevel !== false;
  const allowCraftableDecorations = options.allowCraftableDecorations !== false;

  // 1. Optional weapon search if keepWeapon === false
  let bestWeaponId = state.equippedWeaponId;
  const { weapons: ownedWeapons, armors, fits } = optionsFor(state, options);
  const keepWeapon = options.keepWeapon === true || options.scope === 'exact';
  if (!keepWeapon) {
    let bestWScore = -Infinity;
    for (const w of ownedWeapons) {
      const weaponTierBonus = preferHighestGearLevel
        ? (w.rank === 'high' ? 1350 : 0) + w.rarity * 140
        : 0;
      const sc =
        scoreDesiredSkills(
          { ...state, equippedWeaponId: w.id, armorDecorations: {}, weaponDecorations: {} },
          cleanDesired,
          targetMonster,
          true,
          preferHighestGearLevel,
          allowCraftableDecorations
        ) + weaponTierBonus;
      if (sc > bestWScore) {
        bestWScore = sc;
        bestWeaponId = w.id;
      }
    }
  }

  // 2. Gather owned pieces per slot (ONLY owned armors + owned fixed charms + melded god charms!)
  const bySlot: Record<ArmorSlot, string[]> = {
    helm: [],
    chest: [],
    arms: [],
    waist: [],
    legs: [],
    charm: [],
  };
  for (const aid of armors) {
    const a = ARMORS[aid];
    if (a) bySlot[a.slot].push(aid);
  }
  for (const mc of state.meldedCharms ?? []) {
    bySlot.charm.push(mc.id);
  }
  const lockedCharm = options.lockCharmId ?? null;
  if (lockedCharm) {
    bySlot.charm = [lockedCharm];
  }

  const blankDecoState: GameState = {
    ...state,
    equippedWeaponId: bestWeaponId,
    armorDecorations: {},
    weaponDecorations: {},
  };

  // Helper: score an individual piece's direct contribution to desiredSkills + gear level + slot value
  const pieceDesiredAffinity = (aid: string): number => {
    const a = resolveArmor(state, aid);
    if (!a) return 0;
    let pts = 0;
    for (const [sid, lv] of Object.entries(a.skills) as Array<[SkillId, number]>) {
      if ((cleanDesired[sid] ?? 0) > 0) pts += lv * 100;
    }
    for (const s of a.decoSlots ?? []) pts += s * 22;
    return pts + (preferHighestGearLevel ? armorGearLevelScore(state, aid) * 0.25 : a.defense * 0.1);
  };

  // Seed candidates: current armor, highest-gear-level base, skill-greedy start, and top-4 charms
  const seeds: Array<Record<ArmorSlot, string | null>> = [];
  seeds.push({ ...state.equippedArmor, ...(lockedCharm ? { charm: lockedCharm } : {}) });

  const highestGearSeed: Record<ArmorSlot, string | null> = { ...state.equippedArmor };
  for (const slot of SLOTS) {
    if (slot === 'charm' && lockedCharm) {
      highestGearSeed.charm = lockedCharm;
      continue;
    }
    const sorted = [...bySlot[slot]].sort(
      (a, b) => armorGearLevelScore(state, b) - armorGearLevelScore(state, a)
    );
    if (sorted.length > 0) highestGearSeed[slot] = sorted[0];
  }
  seeds.push(highestGearSeed);

  const skillGreedy: Record<ArmorSlot, string | null> = { ...state.equippedArmor };
  for (const slot of SLOTS) {
    if (slot === 'charm' && lockedCharm) {
      skillGreedy.charm = lockedCharm;
      continue;
    }
    const sorted = [...bySlot[slot]].sort((a, b) => pieceDesiredAffinity(b) - pieceDesiredAffinity(a));
    if (sorted.length > 0) skillGreedy[slot] = sorted[0];
  }
  seeds.push(skillGreedy);

  if (!lockedCharm && bySlot.charm.length > 1) {
    const topCharms = [...bySlot.charm]
      .sort((a, b) => pieceDesiredAffinity(b) - pieceDesiredAffinity(a))
      .slice(0, 4);
    for (const cid of topCharms) {
      seeds.push({ ...skillGreedy, charm: cid });
      seeds.push({ ...highestGearSeed, charm: cid });
    }
  }

  // Coordinate ascent (4 passes) across all seeds
  const finalistsMap = new Map<string, { armor: Record<ArmorSlot, string | null>; score: number }>();
  for (const seed of seeds) {
    const cur = { ...seed };
    if (lockedCharm) cur.charm = lockedCharm;
    if (!fits(bestWeaponId, cur)) continue;
    for (let pass = 0; pass < 4; pass++) {
      let changed = false;
      const slotOrder: ArmorSlot[] =
        pass === 0 ? ['charm', 'helm', 'chest', 'arms', 'waist', 'legs'] : SLOTS;
      for (const slot of slotOrder) {
        if (slot === 'charm' && lockedCharm) continue;
        const list = bySlot[slot];
        if (list.length === 0) continue;
        let bestId = cur[slot];
        let bestSc = scoreDesiredSkills(
          { ...blankDecoState, equippedArmor: cur },
          cleanDesired,
          targetMonster,
          true,
          preferHighestGearLevel,
          allowCraftableDecorations
        );
        for (const aid of list) {
          const trial = { ...cur, [slot]: aid };
          if (!fits(bestWeaponId, trial)) continue;
          const sc = scoreDesiredSkills(
            { ...blankDecoState, equippedArmor: trial },
            cleanDesired,
            targetMonster,
            true,
            preferHighestGearLevel,
            allowCraftableDecorations
          );
          if (sc > bestSc) {
            bestSc = sc;
            bestId = aid;
          }
        }
        if (bestId !== cur[slot]) {
          cur[slot] = bestId;
          changed = true;
        }
      }
      if (!changed) break;
    }
    const sig = SLOTS.map((s) => cur[s] ?? '').join('|');
    const sc = scoreDesiredSkills(
      { ...blankDecoState, equippedArmor: cur },
      cleanDesired,
      targetMonster,
      true,
      preferHighestGearLevel,
      allowCraftableDecorations
    );
    const prev = finalistsMap.get(sig);
    if (!prev || sc > prev.score) finalistsMap.set(sig, { armor: cur, score: sc });
  }

  // Evaluate top 4 finalists with FULL decoration auto-socketing (owned + optional craftable jewels)!
  const finalists = [...finalistsMap.values()].sort((a, b) => b.score - a.score).slice(0, 4);
  for (const armor of [seeds[0], highestGearSeed]) {
    if (fits(bestWeaponId, armor)) finalists.push({ armor, score: 0 });
  }
  let winnerArmor: Record<ArmorSlot, string | null> = finalists[0]?.armor ?? { ...state.equippedArmor };
  let winnerDecos = optimizeDecorationsForDesiredSkills(
    state,
    bestWeaponId,
    winnerArmor,
    cleanDesired,
    targetMonster,
    preferHighestGearLevel,
    allowCraftableDecorations
  );
  let winnerScore = -Infinity;

  for (const cand of finalists) {
    const decos = optimizeDecorationsForDesiredSkills(
      state,
      bestWeaponId,
      cand.armor,
      cleanDesired,
      targetMonster,
      preferHighestGearLevel,
      allowCraftableDecorations
    );
    const sc = scoreDesiredSkills(
      {
        ...state,
        equippedWeaponId: bestWeaponId,
        equippedArmor: cand.armor,
        armorDecorations: decos.armorDecorations,
        weaponDecorations: decos.weaponDecorations,
      },
      cleanDesired,
      targetMonster,
      false,
      preferHighestGearLevel,
      allowCraftableDecorations
    );
    if (sc > winnerScore) {
      winnerScore = sc;
      winnerArmor = cand.armor;
      winnerDecos = decos;
    }
  }

  const finalStats = computeHunterStats({
    ...state,
    equippedWeaponId: bestWeaponId,
    equippedArmor: winnerArmor,
    armorDecorations: winnerDecos.armorDecorations,
    weaponDecorations: winnerDecos.weaponDecorations,
  });

  const achieved: Partial<Record<SkillId, number>> = {};
  const missing: Array<{ skillId: SkillId; current: number; target: number }> = [];
  for (const [sid, want] of Object.entries(cleanDesired) as Array<[SkillId, number]>) {
    const cur = finalStats.skills[sid] ?? 0;
    achieved[sid] = cur;
    if (cur < want) missing.push({ skillId: sid, current: cur, target: want });
  }
  const allMet = missing.length === 0;
  const overflowAfter = totalOverflowLevels(finalStats.skillOverflows);

  const tagParts = (Object.entries(cleanDesired) as Array<[SkillId, number]>).map(
    ([sid, want]) => `${SKILLS[sid].name}${achieved[sid] ?? 0}/${want}`
  );
  const summary = `🎯 指定技能配装完成（${tagParts.join(' · ')}）· 自动嵌珠${winnerDecos.socketedCount}颗 · ${
    allMet ? '全部达标!' : `尚缺${missing.length}项`
  }${overflowAfter === 0 ? ' · 0溢出' : ''}`;

  return {
    weaponId: bestWeaponId,
    equippedArmor: winnerArmor,
    armorDecorations: winnerDecos.armorDecorations,
    weaponDecorations: winnerDecos.weaponDecorations,
    socketedCount: winnerDecos.socketedCount,
    achieved,
    missing,
    allMet,
    overflowAfter,
    craftableDecorations: winnerDecos.craftableDecorations,
    craftableDecoTotalCost: winnerDecos.craftableDecoTotalCost,
    summary,
  };
}
