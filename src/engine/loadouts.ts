import { ARMORS } from '../data/equipment';
import { getAllOwnedWeaponDefs, resolveWeapon } from './artian';
import { resolveArmor } from './charms';
import { MONSTERS } from '../data/monsters';
import type { ArmorSlot, GameState, MonsterDefinition } from '../types/game';
import { armorDefenseBonus, computeHunterStats, targetDps } from './stats';

export type SmartLoadoutMode = 'target_dps' | 'survival' | 'gather';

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

function scoreLoadout(
  state: GameState,
  mode: SmartLoadoutMode,
  target: MonsterDefinition
): number {
  const stats = computeHunterStats(state);
  if (mode === 'target_dps') {
    const dps = targetDps(stats, target);
    const hasRegen = stats.activeSetBonuses.some(
      (s) => s.id === 'arkveld_hunger' || s.id === 'guardian_arkveld' || s.id === 'zoh_shia'
    );
    return dps * 10 + stats.defense * 0.22 + (hasRegen ? 12 : 0);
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
    return stats.defense * 2.2 + stats.maxHp * 1.6 + db * 28 + res * 3.5 + regenBonus + targetDps(stats, target) * 0.4;
  }
  // gather mode
  return (
    stats.gatherBonusPct * 12 +
    stats.adaptabilityLevel * 45 +
    stats.defense * 0.35 +
    stats.maxHp * 0.2
  );
}

export function buildRecommendedLoadout(
  state: GameState,
  mode: SmartLoadoutMode
): {
  weaponId: string;
  equippedArmor: Record<ArmorSlot, string | null>;
  summary: string;
} {
  const target = state.combat
    ? MONSTERS[state.combat.monsterId]
    : MONSTERS[state.targetMonsterId] ?? MONSTERS.chatacabra;

  // 1. Choose Weapon (for target_dps: best owned weapon including R8 Artian; for survival/gather: keep current weapon)
  let bestWeaponId = state.equippedWeaponId;
  const ownedWeapons = getAllOwnedWeaponDefs(state);
  if (mode === 'target_dps' && ownedWeapons.length > 1) {
    let bestWeaponScore = -Infinity;
    for (const w of ownedWeapons) {
      const candState: GameState = { ...state, equippedWeaponId: w.id };
      const sc = targetDps(computeHunterStats(candState), target);
      if (sc > bestWeaponScore) {
        bestWeaponScore = sc;
        bestWeaponId = w.id;
      }
    }
  }

  // 2. Gather owned armors per slot
  const bySlot: Record<ArmorSlot, string[]> = {
    helm: [],
    chest: [],
    arms: [],
    waist: [],
    legs: [],
    charm: [],
  };
  for (const aid of state.ownedArmorIds) {
    const a = ARMORS[aid];
    if (a) bySlot[a.slot].push(aid);
  }
  for (const mc of state.meldedCharms ?? []) {
    bySlot.charm.push(mc.id);
  }

  // Build candidate baselines: current armor + any owned 4-piece set baselines + greedy per-slot
  const candidates: Array<Record<ArmorSlot, string | null>> = [];

  // Candidate A: Greedy start from highest base piece per slot
  const greedy: Record<ArmorSlot, string | null> = { ...state.equippedArmor };
  for (const slot of SLOTS) {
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

  // Candidate B: Owned full/4-piece set keys (preserves strong set bonuses!)
  const ownedSetCounts: Record<string, Record<ArmorSlot, string | null>> = {};
  for (const aid of state.ownedArmorIds) {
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

  // Refine each candidate with 2 passes of coordinate ascent on exact scoreLoadout
  let globalBest: Record<ArmorSlot, string | null> = { ...state.equippedArmor };
  let globalScore = -Infinity;

  for (const seed of candidates) {
    const cur = { ...seed };
    for (let pass = 0; pass < 2; pass++) {
      for (const slot of SLOTS) {
        const list = bySlot[slot];
        if (list.length === 0) continue;
        let slotBestId = cur[slot];
        let slotBestScore = scoreLoadout({ ...state, equippedWeaponId: bestWeaponId, equippedArmor: cur }, mode, target);
        for (const aid of list) {
          const trial = { ...cur, [slot]: aid };
          const sc = scoreLoadout({ ...state, equippedWeaponId: bestWeaponId, equippedArmor: trial }, mode, target);
          if (sc > slotBestScore) {
            slotBestScore = sc;
            slotBestId = aid;
          }
        }
        cur[slot] = slotBestId;
      }
    }
    const finalScore = scoreLoadout({ ...state, equippedWeaponId: bestWeaponId, equippedArmor: cur }, mode, target);
    if (finalScore > globalScore) {
      globalScore = finalScore;
      globalBest = cur;
    }
  }

  const finalStats = computeHunterStats({ ...state, equippedWeaponId: bestWeaponId, equippedArmor: globalBest });
  const summary =
    mode === 'target_dps'
      ? `针对【${target.name}】最优：${resolveWeapon(state, bestWeaponId).name} · ${targetDps(finalStats, target)} DPS · 防${finalStats.defense}`
      : mode === 'survival'
        ? `防猫车高防配装：防${finalStats.defense} · 体力${finalStats.maxHp} · ${finalStats.archetype.name}`
        : `区域挂机采集专精：采集+${finalStats.gatherBonusPct}% · 环境适应Lv.${finalStats.adaptabilityLevel}`;

  return { weaponId: bestWeaponId, equippedArmor: globalBest, summary };
}
