import { WEAPON_LIST, WEAPONS, WEAPON_TYPE_META } from '../data/equipment';
import type {
  ArtianRollType,
  ArtianWeaponInstance,
  ElementType,
  GameState,
  WeaponDefinition,
  WeaponType,
} from '../types/game';

export const MAX_ARTIAN_WEAPONS = 12;
export const MAX_ARTIAN_ROLLS = 5;

export const ARTIAN_ROLL_META: Record<
  ArtianRollType,
  { label: string; short: string; effect: string; color: string }
> = {
  attack: {
    label: '基础攻击强化',
    short: '攻+8',
    effect: '基础面板攻击 +8',
    color: '#fb7185',
  },
  affinity: {
    label: '会心率强化',
    short: '会心+6%',
    effect: '武器会心率 +6%',
    color: '#f2c97d',
  },
  element: {
    label: '属性强化',
    short: '属+55',
    effect: '武器属性值 +55',
    color: '#57b3f5',
  },
  sharpness: {
    label: '斩味强化',
    short: '白斩/锋利',
    effect: '首条晋升白斩(×1.32物理/×1.15属性)，溢出额外攻+5',
    color: '#e2e8f0',
  },
};

export const ARTIAN_ELEMENT_CONFIG: Record<
  ElementType,
  {
    prefix: string;
    gemId: string;
    gemSource: string;
    label: string;
    color: string;
  }
> = {
  fire: {
    prefix: '狱焰',
    gemId: 'nu_udra_gem',
    gemSource: '狱焰蛸·霸主宝玉',
    label: '火属性',
    color: '#f2784b',
  },
  water: {
    prefix: '波衣',
    gemId: 'uth_duna_gem',
    gemSource: '波衣龙·霸主宝玉',
    label: '水属性',
    color: '#57b3f5',
  },
  thunder: {
    prefix: '苍雷',
    gemId: 'rey_dau_plate',
    gemSource: '煌雷龙·霸主逆鳞',
    label: '雷属性',
    color: '#f2cf52',
  },
  ice: {
    prefix: '冻峰',
    gemId: 'jin_dahaad_gem',
    gemSource: '冻峰龙·霸主宝玉',
    label: '冰属性',
    color: '#7ee0f2',
  },
  dragon: {
    prefix: '锁刃',
    gemId: 'arkveld_gem',
    gemSource: '锁刃龙·霸主龙玉',
    label: '龙属性',
    color: '#c07af5',
  },
  none: {
    prefix: '炽白',
    gemId: 'zoh_shia_gem',
    gemSource: '白炽龙·终局龙玉',
    label: '纯物理(+12攻)',
    color: '#e2d9c8',
  },
};

const BASE_PROFILE_BY_TYPE: Record<WeaponType, WeaponDefinition> = Object.fromEntries(
  (Object.keys(WEAPON_TYPE_META) as WeaponType[]).map((type) => [
    type,
    WEAPON_LIST.find((w) => w.type === type && w.rank === 'high' && w.rarity === 6) ??
      WEAPON_LIST.find((w) => w.type === type) ??
      WEAPONS.hope_longsword,
  ])
) as Record<WeaponType, WeaponDefinition>;

export function artianCraftCost(element: ElementType): {
  zenny: number;
  materials: Record<string, number>;
} {
  const gemId = ARTIAN_ELEMENT_CONFIG[element].gemId;
  return {
    zenny: 6800,
    materials: {
      artian_part_r8: 3,
      [gemId]: 1,
      orichalcite: 4,
    },
  };
}

export function artianReinforceCost(currentRollCount: number): {
  zenny: number;
  materials: Record<string, number>;
} {
  const step = Math.max(1, currentRollCount + 1);
  return {
    zenny: 1800 + step * 600,
    materials: {
      orichalcite: 2 + Math.floor(step / 2),
    },
  };
}

export function artianResetCost(): {
  zenny: number;
  materials: Record<string, number>;
} {
  return {
    zenny: 3200,
    materials: {
      orichalcite: 5,
    },
  };
}

export function rollArtianBonus(
  element: ElementType,
  existingRolls: ArtianRollType[],
  rng: () => number = Math.random
): ArtianRollType {
  // Authentic MH Wilds cap: at most 2 sharpness rolls, element roll only on elemental weapons
  const sharpCount = existingRolls.filter((r) => r === 'sharpness').length;
  const pool: Array<{ roll: ArtianRollType; weight: number }> = [
    { roll: 'attack', weight: 38 },
    { roll: 'affinity', weight: 28 },
  ];
  if (element !== 'none') {
    pool.push({ roll: 'element', weight: 28 });
  }
  if (sharpCount < 2) {
    pool.push({ roll: 'sharpness', weight: sharpCount === 0 ? 22 : 10 });
  }
  const total = pool.reduce((sum, item) => sum + item.weight, 0);
  let pick = rng() * total;
  for (const item of pool) {
    pick -= item.weight;
    if (pick <= 0) return item.roll;
  }
  return 'attack';
}

export function artianToWeaponDefinition(inst: ArtianWeaponInstance): WeaponDefinition {
  const template = BASE_PROFILE_BY_TYPE[inst.type] ?? WEAPONS.hope_longsword;
  const meta = WEAPON_TYPE_META[inst.type];
  const atkRolls = inst.rolls.filter((r) => r === 'attack').length;
  const affRolls = inst.rolls.filter((r) => r === 'affinity').length;
  const elemRolls = inst.rolls.filter((r) => r === 'element').length;
  const sharpRolls = inst.rolls.filter((r) => r === 'sharpness').length;

  const baseRaw =
    220 +
    (inst.basePartBonus === 'attack' ? 15 : 0) +
    (inst.element === 'none' ? 12 : 0);
  const overflowSharpRaw = Math.max(0, sharpRolls - 1) * 5;
  const trueRaw = baseRaw + atkRolls * 8 + overflowSharpRaw;

  const affinity =
    5 + (inst.basePartBonus === 'affinity' ? 15 : 0) + affRolls * 6;

  const elementValue =
    inst.element === 'none' ? 0 : 340 + elemRolls * 55;

  const sharpness = sharpRolls >= 1 ? 'white' : 'blue';
  const sharpPartBoost = sharpRolls >= 2 ? 1.08 : 1;

  return {
    id: inst.id,
    series: 'arkveld',
    name: inst.name,
    rank: 'high',
    type: inst.type,
    damageType: meta.damageType,
    rarity: 8,
    decoSlots: [3, 3, 3],
    isArtian: true,
    trueRaw,
    affinity,
    element: inst.element,
    elementValue,
    sharpness,
    motionValue: template.motionValue,
    attackIntervalMs: template.attackIntervalMs,
    woundPower: Math.round(template.woundPower * 1.06),
    partBreakPower: Math.round(template.partBreakPower * 1.06 * sharpPartBoost),
    koPower: Math.round(template.koPower * 1.06),
    tailSeverPower: Math.round(template.tailSeverPower * 1.06 * sharpPartBoost),
    skills: {},
    craftCost: artianCraftCost(inst.element),
    unlockHr: 8,
    description: `R8 古代机械武器 · 3×③级孔自由嵌石 · ${
      inst.basePartBonus === 'attack' ? '3×攻击零件底座' : '3×会心零件底座'
    } · 复原词条 ${inst.rolls.length}/${MAX_ARTIAN_ROLLS}`,
  };
}

export function resolveWeapon(
  state: Pick<GameState, 'artianWeapons'> | undefined | null,
  weaponId: string
): WeaponDefinition {
  if (Object.hasOwn(WEAPONS, weaponId)) return WEAPONS[weaponId];
  const found = state?.artianWeapons?.find((w) => w.id === weaponId);
  if (found) return artianToWeaponDefinition(found);
  return WEAPONS.hope_longsword;
}

export function isKnownWeaponInState(
  state: Pick<GameState, 'artianWeapons'> | undefined | null,
  weaponId: string
): boolean {
  return (
    Object.hasOwn(WEAPONS, weaponId) ||
    Boolean(state?.artianWeapons?.some((w) => w.id === weaponId))
  );
}

export function getAllOwnedWeaponDefs(
  state: Pick<GameState, 'ownedWeaponIds' | 'artianWeapons'>
): WeaponDefinition[] {
  const std = state.ownedWeaponIds
    .map((id) => WEAPONS[id])
    .filter((w): w is WeaponDefinition => Boolean(w));
  const artians = (state.artianWeapons ?? []).map(artianToWeaponDefinition);
  return [...std, ...artians];
}

export function evaluateArtianGrade(inst: ArtianWeaponInstance): {
  label: string;
  color: string;
} {
  if (inst.rolls.length < MAX_ARTIAN_ROLLS) {
    return { label: `复原中 ${inst.rolls.length}/${MAX_ARTIAN_ROLLS}`, color: '#94a3b8' };
  }
  const atk = inst.rolls.filter((r) => r === 'attack').length;
  const elem = inst.rolls.filter((r) => r === 'element').length;
  const sharp = inst.rolls.filter((r) => r === 'sharpness').length;
  const aff = inst.rolls.filter((r) => r === 'affinity').length;
  if (sharp === 1 && (atk >= 4 || (inst.element !== 'none' && atk + elem >= 4))) {
    return { label: '✨ 传世毕业胚', color: '#f2c97d' };
  }
  if (sharp >= 1 && atk + elem + aff >= 3) {
    return { label: '★ 极品复原', color: '#c084fc' };
  }
  return { label: '已满 5 词条', color: '#6ad196' };
}
