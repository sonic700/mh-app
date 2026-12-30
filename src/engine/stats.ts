import { attackProfile, monsterAttackScale } from '../data/monsters';
import { ATTACK_SCALE, ELEMENT_MATCH, PHYSICAL_MATCH, TRIP } from '../config/gameplay';
import { ARMORS } from '../data/equipment';
import { resolveWeapon } from './artian';
import { resolveArmor } from './charms';
import { computeCrownSummary } from './crowns';
import { computeWeaponTalentEffects } from './weaponTalents';
import { DECORATIONS } from '../data/decorations';
import { SUPPORT_NPCS } from '../data/npcs';
import { SKILLS } from '../data/skills';
import { CYCLE_FACTOR, songMultiplier } from './weaponMechanics';
import { WEAPON_BUILD_GUIDES, WEAPON_MECHANICS } from '../data/weaponBuilds';
import type {
  ActiveCombatState,
  ArmorSlot,
  BuildArchetypeInfo,
  ElementType,
  GameState,
  HuntDifficulty,
  HunterDerivedStats,
  MonsterDefinition,
  SetBonusId,
  SharpnessColor,
  SkillId,
  StatusType,
  WeaponType,
} from '../types/game';

/** Authentic MH Wilds Sharpness Raw & Element multipliers */
export const SHARPNESS_RAW_MULT: Record<SharpnessColor, number> = {
  yellow: 1.0,
  green: 1.05,
  blue: 1.2,
  white: 1.32,
};

export const SHARPNESS_ELEM_MULT: Record<SharpnessColor, number> = {
  yellow: 0.75,
  green: 1.0,
  blue: 1.0625,
  white: 1.15,
};

export const SHARPNESS_META: Record<SharpnessColor, { label: string; color: string }> = {
  yellow: { label: '黄斩', color: '#e5c14b' },
  green: { label: '绿斩', color: '#58c97a' },
  blue: { label: '蓝斩', color: '#56a6f5' },
  white: { label: '白斩', color: '#f1f5f9' },
};

export const ELEMENT_META: Record<ElementType, { label: string; color: string; bg: string }> = {
  none: { label: '物理', color: '#b5afa2', bg: 'rgba(181,175,162,0.14)' },
  fire: { label: '火', color: '#f2784b', bg: 'rgba(242,120,75,0.18)' },
  water: { label: '水', color: '#57b3f5', bg: 'rgba(87,179,245,0.18)' },
  thunder: { label: '雷', color: '#f2cf52', bg: 'rgba(242,207,82,0.18)' },
  ice: { label: '冰', color: '#7ee0f2', bg: 'rgba(126,224,242,0.18)' },
  dragon: { label: '龙', color: '#c07af5', bg: 'rgba(192,122,245,0.18)' },
};

export const STATUS_META: Record<
  StatusType,
  { label: string; icon: string; color: string; bg: string; desc: string }
> = {
  none: { label: '无异常', icon: '', color: '#9b9589', bg: 'rgba(255,255,255,0.06)', desc: '' },
  poison: {
    label: '毒',
    icon: '☠',
    color: '#c084fc',
    bg: 'rgba(168,85,247,0.22)',
    desc: '积蓄满触发 18s 持续剧毒真伤（无视肉质）',
  },
  paralysis: {
    label: '麻痹',
    icon: '⚡',
    color: '#facc15',
    bg: 'rgba(250,204,21,0.22)',
    desc: '积蓄满麻痹僵直 4.8s（打断大招 + 全队增伤 12%）',
  },
  blast: {
    label: '爆破',
    icon: '💥',
    color: '#fb923c',
    bg: 'rgba(251,146,60,0.22)',
    desc: '积蓄满瞬爆无视肉质高额固定真伤 + 大幅破位',
  },
  sleep: {
    label: '睡眠',
    icon: '💤',
    color: '#60a5fa',
    bg: 'rgba(96,165,250,0.22)',
    desc: '积蓄满令怪物昏睡，下一击触发 2.0× 眠斩核爆！',
  },
};

export function elementMatch(monster: MonsterDefinition, element: ElementType) {
  if (element === 'none') return { multiplier: PHYSICAL_MATCH, label: '纯物理' };
  const absorption = monster.elemHitzones[element] ?? 0;
  return ELEMENT_MATCH.find(entry => absorption <= entry.max)!;
}

export function matchText(monster: MonsterDefinition, element: ElementType, status?: StatusType) {
  if (element === 'none' && status && status !== 'none') {
    const sMeta = STATUS_META[status];
    return `${sMeta.icon}${sMeta.label}特效 ×${PHYSICAL_MATCH.toFixed(2)}`;
  }
  const { multiplier, label } = elementMatch(monster, element);
  const title = element === 'none' ? label : ELEMENT_META[element].label + '属性' + label;
  return title + ' ×' + multiplier.toFixed(2);
}

function expectedStatusDps(status: StatusType, statusValue: number, monster?: MonsterDefinition): number {
  if (status === 'none' || statusValue <= 0) return 0;
  const base = statusValue / 100;
  switch (status) {
    case 'blast':
      return base * 6.4;
    case 'poison': {
      const resist = monster && (monster.id === 'rompopolo' || monster.id === 'gypceros') ? 0.5 : 1;
      return base * 5.2 * resist;
    }
    case 'sleep': {
      const resist = monster && monster.id === 'nerscylla' ? 0.7 : 1;
      return base * 4.8 * resist;
    }
    case 'paralysis': {
      const bonus = monster && monster.id === 'nerscylla' ? 1.25 : monster && monster.id === 'lala_barina' ? 0.7 : 1;
      return base * 4.2 * bonus;
    }
    default:
      return 0;
  }
}

// 面板 DPS 已含标准肉质，换算到目标的物理肉质、属性吸收后再应用相性。
export function targetDps(stats: HunterDerivedStats, monster: MonsterDefinition) {
  const factor = elementMatch(monster, stats.element).multiplier;
  const affinity = Math.min(1, Math.max(0, stats.weaknessAffinity / 100));
  const elem = stats.elementValue / 10 * stats.sharpnessElemMult * .95 * (1 + affinity * (stats.critElementMult - 1));
  const baseStatusDps = expectedStatusDps(stats.status, stats.statusValue);
  const targetStatusDps = expectedStatusDps(stats.status, stats.statusValue, monster);
  const raw = Math.max(0, stats.estimatedDps - elem * .18 - baseStatusDps) * monster.hitzones[stats.damageType] / 62;
  return Math.round(((raw + elem * (monster.elemHitzones[stats.element] ?? 0) / 100) * factor + targetStatusDps) * 10) / 10;
}

export const DIFFICULTY_META: Record<
  HuntDifficulty,
  {
    label: string;
    shortLabel: string;
    unlockHr: number;
    hpMult: number;
    atkMult: number;
    rewardMult: number;
    color: string;
    desc: string;
  }
> = {
  low: {
    label: '下位任务',
    shortLabel: '下位',
    unlockHr: 1,
    hpMult: 2.05,
    atkMult: ATTACK_SCALE.low,
    rewardMult: 1.0,
    color: '#6ad196',
    desc: '下位主线（预计第1~5天）：推进全5张地图直至击败下位最终BOSS「白炽龙」，点亮武器天赋树稳步突破！',
  },
  high: {
    label: '上位任务',
    shortLabel: '上位',
    unlockHr: 8,
    hpMult: 3.55,
    atkMult: ATTACK_SCALE.high,
    rewardMult: 1.9,
    color: '#f2b84b',
    desc: '击败下位「白炽龙」解禁！强敌血厚攻高，产出全29怪上位鳞皮、灵鹤石、坚龙骨、七彩矿石与R8零件！',
  },
  tempered: {
    label: '历战个体',
    shortLabel: '历战',
    unlockHr: 8,
    hpMult: 7.45,
    atkMult: ATTACK_SCALE.tempered,
    rewardMult: 3.2,
    color: '#c47dff',
    desc: '击败上位「锁刃龙」或「白炽龙」解禁！终局高难巨兽，考验满级天赋树与毕业配装！',
  },
};

/** Boss gatekeeper HP & unbreakable-shell scaling (forces real builds on late Apex & Zoh Shia!) */
export function bossWallProfile(monster: MonsterDefinition): {
  hpBonusMult: number;
  shellDrBeforeBreak: number;
  shellLabel: string | null;
  bigAttackMult: number;
} {
  if (monster.id === 'zoh_shia') {
    return {
      hpBonusMult: 1.36,
      shellDrBeforeBreak: 0.24,
      shellLabel: '炽白晶壳-24%',
      bigAttackMult: 1.82,
    };
  }
  if (monster.isApex && monster.rank >= 5) {
    return {
      hpBonusMult: 1.16,
      shellDrBeforeBreak: 0.15,
      shellLabel: '霸主硬壳-15%',
      bigAttackMult: 1.74,
    };
  }
  return {
    hpBonusMult: 1,
    shellDrBeforeBreak: 0,
    shellLabel: null,
    bigAttackMult: 1.65,
  };
}

/** Canonical MH Wilds: High Rank unlocks after defeating Low Rank final boss Zoh Shia (白炽龙)! */
export function isHighRankUnlocked(state: GameState): boolean {
  return (state.codex.zoh_shia?.kills ?? 0) >= 1;
}

/** Tempered Endgame unlocks after defeating High Rank Arkveld or High Rank Zoh Shia! */
export function isTemperedUnlocked(state: GameState): boolean {
  return (
    isHighRankUnlocked(state) &&
    ((state.codex.arkveld?.highRankKills ?? 0) >= 1 ||
      (state.codex.zoh_shia?.highRankKills ?? 0) >= 1)
  );
}

export function isDifficultyUnlocked(state: GameState, difficulty: HuntDifficulty): boolean {
  if (difficulty === 'low') return true;
  if (difficulty === 'high') return isHighRankUnlocked(state);
  return isTemperedUnlocked(state);
}

export const ARMOR_SLOTS_ALL: ArmorSlot[] = ['helm', 'chest', 'arms', 'waist', 'legs', 'charm'];

export function hrExpNeeded(hr: number): number {
  return Math.round(1200 * Math.pow(hr, 2.55));
}

export function npcExpNeeded(level: number): number {
  return Math.round(680 * Math.pow(level, 1.95));
}

export function armorDefenseBonus(rarity: number, level: number): number {
  const clamped = Math.max(0, Math.min(5, level));
  const perLevel = rarity >= 5 ? 10 : rarity >= 3 ? 8 : 6;
  return clamped * perLevel;
}

export function armorEnhanceCost(
  currentLevel: number,
  rarity: number
): { zenny: number; sphereId: string; sphereQty: number } {
  const nextLv = currentLevel + 1;
  const sphereId =
    rarity >= 5
      ? 'heavy_armor_sphere'
      : rarity >= 3
        ? 'armor_sphere_plus'
        : 'armor_sphere';
  const qtyTable = [0, 3, 6, 10, 15, 22];
  return {
    zenny: Math.round((420 + rarity * 360) * nextLv),
    sphereId,
    sphereQty: qtyTable[nextLv] ?? 22,
  };
}

export function usedDecorationCount(state: GameState, decoId: string): number {
  let used = 0;
  for (const slots of Object.values(state.armorDecorations ?? {})) {
    for (const id of slots) {
      if (id === decoId) used += 1;
    }
  }
  for (const slots of Object.values(state.weaponDecorations ?? {})) {
    for (const id of slots) {
      if (id === decoId) used += 1;
    }
  }
  return used;
}

export function availableDecorationCount(state: GameState, decoId: string): number {
  return Math.max(0, (state.ownedDecorations?.[decoId] ?? 0) - usedDecorationCount(state, decoId));
}

export function weaponEnhanceCost(
  currentLevel: number,
  rarity: number
): { zenny: number; oreId: string; oreQty: number } {
  const nextLv = currentLevel + 1;
  const oreId =
    rarity >= 6
      ? 'novacrystal'
      : rarity >= 5
        ? 'fucium_ore'
        : rarity >= 4
          ? 'carbalite_ore'
          : rarity >= 3
            ? 'machalite_ore'
            : 'earth_crystal';
  const qtyTable = [0, 4, 8, 13, 20, 28];
  return {
    zenny: Math.round((520 + rarity * 440) * nextLv),
    oreId,
    oreQty: qtyTable[nextLv] ?? 28,
  };
}

export function getDominantHunterVisualSet(equippedArmor: Record<ArmorSlot, string | null>): string {
  // Prioritize Chest visual if high-tier set, else count matching setKeys across 5 armor pieces
  const counts: Record<string, number> = {};
  for (const slot of ['helm', 'chest', 'arms', 'waist', 'legs'] as const) {
    const id = equippedArmor[slot];
    if (!id) continue;
    const armor = ARMORS[id];
    if (!armor || armor.setKey === 'charm') continue;
    counts[armor.setKey] = (counts[armor.setKey] ?? 0) + (slot === 'chest' ? 1.5 : 1);
  }
  let best = 'hope';
  let bestScore = 0;
  for (const [k, score] of Object.entries(counts)) {
    if (score > bestScore) {
      bestScore = score;
      best = k;
    }
  }
  return best;
}

function detectBuildArchetype(
  weaponType: WeaponType,
  skills: Partial<Record<SkillId, number>>,
  setBonuses: Array<{ id: SetBonusId; pieces: number }>,
  elementValue: number,
  maxAffinity: number,
  npcId: string
): BuildArchetypeInfo {
  const hasSet = (id: SetBonusId, minP = 2) =>
    setBonuses.some((s) => s.id === id && s.pieces >= minP);

  const counterScore =
    (skills.counterstrike ?? 0) * 2 +
    (skills.resentment ?? 0) +
    (hasSet('nu_udra_mutiny') ? 4 : 0) +
    (hasSet('doshaguma_might') ? 3 : 0);
  const critScore =
    (hasSet('gore_eclipse') ? 5 : 0) +
    (skills.antivirus ?? 0) * 1.5 +
    (skills.maximum_might ?? 0) * (weaponType === 'dual_blades' ? 0.6 : 2) +
    (skills.critical_boost ?? 0) +
    (maxAffinity >= 75 ? 3 : 0);
  const flayerScore = (hasSet('arkveld_hunger') ? 5 : 0) + (skills.flayer ?? 0) * 1.6;
  const elemScore =
    elementValue >= 200
      ? (skills.crit_element ?? 0) * 2.2 +
        (skills.element_boost ?? 0) * 1.8 +
        (hasSet('rey_dau_voltage') ? 4 : 0) +
        (weaponType === 'dual_blades' || weaponType === 'heavy_bowgun' ? 2 : 0)
      : 0;
  const tankScore =
    (skills.defense_boost ?? 0) +
    (skills.divine_blessing ?? 0) * 2 +
    (skills.health_boost ?? 0) * 1.5 +
    (npcId === 'alessa' ? 2 : 0);

  // Weapon-specific archetype routing!
  switch (weaponType) {
    case 'hunting_horn':
    case 'lance':
    case 'gunlance':
    case 'switch_axe':
    case 'charge_blade':
    case 'light_bowgun':
    case 'bow': {
      const guide = WEAPON_BUILD_GUIDES[weaponType][critScore >= 6 ? 1 : 0];
      return { id: guide.id, name: guide.name, badgeColor: guide.badgeColor, weaponType,
        damageSignature: guide.damageSignature, summary: WEAPON_MECHANICS[weaponType].shortDesc };
    }
    case 'greatsword':
      if (counterScore >= 5) {
        return {
          id: 'gs_counter',
          weaponType,
          name: '大剑 · 碰瓷相杀真蓄流',
          badgeColor: '#ff7847',
          damageSignature: '相杀霸体+逆袭怨恨 · 单发真蓄核爆',
          summary: '利用相杀斩吃招留红血触发逆袭(+25攻)+怨恨(+25攻)，真蓄力斩单跳破千！',
        };
      }
      if (critScore >= 6) {
        return {
          id: 'gs_crit',
          weaponType,
          name: '大剑 · 黑蚀满暴真蓄流',
          badgeColor: '#c382ff',
          damageSignature: '100%真蓄超会心 · 极速切尾',
          summary: '吃满精神抖擞+黑蚀狂龙克服，真蓄力斩刀刀满暴轻松斩断历战龙尾！',
        };
      }
      return {
        id: 'gs_standard',
        weaponType,
        name: '大剑 · 集中相杀真蓄流',
        badgeColor: '#f2c97d',
        damageSignature: '3段真蓄 ×2.95 · 相杀反击',
        summary: '受击会丢失蓄力，怪物出手快时可选二段强蓄。',
      };

    case 'longsword':
      if (critScore >= 7 && critScore >= flayerScore) {
        return {
          id: 'gore_full_crit',
          weaponType,
          name: '太刀 · 黑蚀无我红刃满暴流',
          badgeColor: '#c382ff',
          damageSignature: '红刃登龙 ×4 · 居合升刃',
          summary: '居合升刃，倒地时消耗红刃集中爆发。',
        };
      }
      if (flayerScore >= 5) {
        return {
          id: 'ls_arkveld',
          weaponType,
          name: '太刀 · 锁刃红刃再生刺击流',
          badgeColor: '#e2e8f0',
          damageSignature: '红刃吸血续航 · 280刺击固伤',
          summary: '保持红刃高速连斩，维持加速再生与锁刃刺击。',
        };
      }
      if (counterScore >= 6) {
        return {
          id: 'counter_resentment',
          weaponType,
          name: '太刀 · 逆袭怨恨红刃反击流',
          badgeColor: '#ff7847',
          damageSignature: '霸体换血+红刃高攻',
          summary: '兼顾居合升刃与逆袭怨恨爆发，高风险高上限。',
        };
      }
      return {
        id: 'ls_standard',
        weaponType,
        name: '太刀 · 居合红刃连斩流',
        badgeColor: '#e8bd68',
        damageSignature: '居合升刃 · 登龙降刃',
        summary: '红刃普攻 +20%，间隔缩短 15%。登龙降一刃，追加追击再降一刃。',
      };

    case 'sns':
      if (flayerScore >= 5 || tankScore >= 6) {
        return {
          id: 'sns_guard_arkveld',
          weaponType,
          name: '片手 · 精准防反不死锁刃流',
          badgeColor: '#58d697',
          damageSignature: '38%精准防反 · 吸血盾击全能',
          summary: '高概率精准防御挡下历战大招并瞬发反击旋风刈，吸血稳挂0猫车！',
        };
      }
      if (elemScore >= 4) {
        return {
          id: 'sns_elem',
          weaponType,
          name: '片手 · 速攻属性防反流',
          badgeColor: '#69c9ff',
          damageSignature: '高频属性贴身 · 盾打兼顾断尾',
          summary: '高攻速持续倾泻属性伤害，同时兼顾斩击断尾与盾击气绝！',
        };
      }
      return {
        id: 'sns_standard',
        weaponType,
        name: '片手 · 精准防反全能流',
        badgeColor: '#72d6a3',
        damageSignature: '防反旋风刈 · 断尾+气绝双修',
        summary: '全游最全能武器，既有精准格挡反击，又能切尾巴与盾击打晕。',
      };

    case 'dual_blades':
      if (elemScore >= 4) {
        return {
          id: 'db_elem_blue',
          weaponType,
          name: '双剑 · 蓝鬼人属性会心流',
          badgeColor: '#69c9ff',
          damageSignature: '鬼人属伤×1.25 · 蓝鬼人无伤增伤',
          summary: '鬼人化放大属性伤害+精准回避蓝鬼人+20%增伤，融化高属吸收弱点！',
        };
      }
      if (flayerScore >= 5) {
        return {
          id: 'db_vamp',
          weaponType,
          name: '双剑 · 鬼人加速再生吸血流',
          badgeColor: '#e2e8f0',
          damageSignature: '连续命中每6秒吸血 · 连击绞肉机',
          summary: '超高速鬼人连斩疯狂触发锁刃加速再生，几乎每秒都在回血！',
        };
      }
      if (counterScore >= 6) {
        return {
          id: 'counter_resentment',
          weaponType,
          name: '双剑 · 逆袭怨恨狂斩流',
          badgeColor: '#ff7847',
          damageSignature: '红血怨恨+黑炎高频灼伤',
          summary: '利用狱焰蛸黑炎双刃+红血怨恨，每一刀都附带灼热高伤！',
        };
      }
      return {
        id: 'db_standard',
        weaponType,
        name: '双剑 · 鬼人蓝身法极速流',
        badgeColor: '#7cc9f7',
        damageSignature: '攻速+20% · 32%完美回避蓝鬼人',
        summary: '极速叠满鬼人化与蓝鬼人闪避增伤（注意双剑耗耐不依赖精神抖擞）。',
      };

    case 'hammer':
      if (counterScore >= 5) {
        return {
          id: 'hm_counter',
          weaponType,
          name: '大锤 · 逆袭怨恨浑身一锤流',
          badgeColor: '#ff7847',
          damageSignature: '逆袭换血 · 浑身蓄力 ×2.35',
          summary: '逆袭+怨恨+辟兽之力叠满面板，浑身蓄力猛击砸晕并打出恐怖重创！',
        };
      }
      if (critScore >= 6) {
        return {
          id: 'hm_crit',
          weaponType,
          name: '大锤 · 黑蚀满暴气绝流',
          badgeColor: '#c382ff',
          damageSignature: '满暴浑身重击 · 全程KO控场',
          summary: '高会心超心放大浑身蓄力伤害，配合打击气绝让怪物躺着挨打！',
        };
      }
      return {
        id: 'hm_ko_control',
        weaponType,
        name: '大锤 · 气绝浑身破甲流',
        badgeColor: '#f5a553',
        damageSignature: '超高KO眩晕 · 浑身蓄力打断大招',
        summary: '消耗 18 耐力发动浑身蓄力猛击，攻击头部提升气绝积累。',
      };

    case 'heavy_bowgun':
      if (critScore >= 6) {
        return {
          id: 'hbg_crit_ignition',
          weaponType,
          name: '重弩 · 抖擞黑蚀机关龙弹流',
          badgeColor: '#c382ff',
          damageSignature: '100%吃满精神抖擞 · 满暴加特林',
          summary: '减少额外翻滚，保留耐力维持精神抖擞；机关扫射时护盾关闭。',
        };
      }
      if (elemScore >= 4) {
        return {
          id: 'hbg_elem_turret',
          weaponType,
          name: '重弩 · 龙热属性贯通炮台流',
          badgeColor: '#69c9ff',
          damageSignature: '远程减伤+护盾 · 高频属性贯通',
          summary: '安全距离倾泻属性弹并积蓄龙热槽，远程融化弱弹/弱属强敌！',
        };
      }
      return {
        id: 'hbg_standard',
        weaponType,
        name: '重弩 · 龙热护盾炮台流',
        badgeColor: '#69b8f5',
        damageSignature: '龙热扫射 1.8× 射速 · 暂停护盾',
        summary: '龙热槽满后可扫射 6 秒，期间护盾失效。',
      };

    case 'insect_glaive':
      if (critScore >= 6 && critScore >= flayerScore) {
        return {
          id: 'ig_spiral_crit',
          weaponType,
          name: '虫棍 · 黑蚀三灯螺旋满暴流',
          badgeColor: '#c382ff',
          damageSignature: '三灯齐亮 · 螺旋斩 ×3.6',
          summary: '三灯强化叠加满会心超心，飞天螺旋斩多段贯通切尾破背，空战输出炸裂！',
        };
      }
      if (flayerScore >= 5) {
        return {
          id: 'ig_arkveld_aerial',
          weaponType,
          name: '虫棍 · 锁刃苍空连击吸血流',
          badgeColor: '#58d697',
          damageSignature: '橙灯减伤15%+跃空闪避24% · 连击吸血',
          summary: '三灯连击高频触发锁刃加速再生与280刺击固伤，高空游龙安逸站撸历战！',
        };
      }
      if (counterScore >= 6) {
        return {
          id: 'ig_counter',
          weaponType,
          name: '虫棍 · 三灯逆袭螺旋流',
          badgeColor: '#ff7847',
          damageSignature: '橙灯霸体+逆袭怨恨 · 螺旋反打',
          summary: '橙灯减伤配合逆袭怨恨，以高机动三灯循环打出爆发螺旋斩！',
        };
      }
      return {
        id: 'ig_standard',
        weaponType,
        name: '虫棍 · 猎虫三灯飞天螺旋流',
        badgeColor: '#63d9a8',
        damageSignature: '消耗三灯 · 飞天螺旋斩 ×3.6',
        summary: '集齐三灯后可释放飞天螺旋斩，消耗全部精华后重新采灯。',
      };
  }
}

export function computeHunterStats(state: GameState): HunterDerivedStats {
  const weapon = resolveWeapon(state, state.equippedWeaponId);
  const enhanceLv = state.weaponEnhanceLevels[weapon.id] ?? 0;
  const npc = SUPPORT_NPCS[state.activeNpcId];
  const npcLv = state.npcLevels[state.activeNpcId] ?? 1;

  const rawSkills: Partial<Record<SkillId, number>> = {};
  const uncappedSkills: Partial<Record<SkillId, number>> = {};
  const addSkills = (source?: Partial<Record<SkillId, number>>) => {
    if (!source) return;
    for (const [k, v] of Object.entries(source) as Array<[SkillId, number]>) {
      const cap = SKILLS[k]?.maxLevel ?? 5;
      uncappedSkills[k] = (uncappedSkills[k] ?? 0) + v;
      rawSkills[k] = Math.min(cap, uncappedSkills[k]!);
    }
  };

  addSkills(weapon.skills);
  const weaponSocketed = state.weaponDecorations?.[weapon.id];
  if (weaponSocketed && weapon.decoSlots) {
    for (let i = 0; i < Math.min(weaponSocketed.length, weapon.decoSlots.length); i++) {
      const decoId = weaponSocketed[i];
      const deco = decoId ? DECORATIONS[decoId] : null;
      if (deco && deco.slotSize <= weapon.decoSlots[i]) {
        addSkills({ [deco.skillId]: deco.skillLevel });
      }
    }
  }

  let defense = 10 + state.hr * 3;
  const elementRes: Record<ElementType, number> = {
    none: 0,
    fire: 0,
    water: 0,
    thunder: 0,
    ice: 0,
    dragon: 0,
  };

  const setPieceCounts: Partial<Record<SetBonusId, number>> = {};

  for (const slot of ARMOR_SLOTS_ALL) {
    const armorId = state.equippedArmor[slot];
    if (!armorId) continue;
    const armor = resolveArmor(state, armorId);
    if (!armor) continue;
    const armEnh = state.armorEnhanceLevels?.[armorId] ?? 0;
    defense += armor.defense + (armor.slot !== 'charm' ? armorDefenseBonus(armor.rarity, armEnh) : 0);
    addSkills(armor.skills);
    const socketed = state.armorDecorations?.[armorId];
    if (socketed && armor.decoSlots) {
      for (let i = 0; i < Math.min(socketed.length, armor.decoSlots.length); i++) {
        const decoId = socketed[i];
        const deco = decoId ? DECORATIONS[decoId] : null;
        if (deco && deco.slotSize <= armor.decoSlots[i]) {
          addSkills({ [deco.skillId]: deco.skillLevel });
        }
      }
    }
    if (armor.setBonusId) {
      setPieceCounts[armor.setBonusId] = (setPieceCounts[armor.setBonusId] ?? 0) + 1;
    }
    for (const [el, val] of Object.entries(armor.elementRes) as Array<[ElementType, number]>) {
      elementRes[el] += val;
    }
  }

  const activeSetBonuses = (Object.entries(setPieceCounts) as Array<[SetBonusId, number]>)
    .filter(([, count]) => count >= 2)
    .map(([id, pieces]) => ({ id, pieces }));

  const has = (id: SetBonusId, min = 2) => (setPieceCounts[id] ?? 0) >= min;
  defense +=
    (has('chatacabra') ? 18 : 0) +
    (has('gypceros') ? 20 : 0) +
    (has('jin_dahaad') ? 35 : 0) +
    (has('gravios') ? 40 : 0) +
    (has('guardian_doshaguma', 4) ? 28 : 0) +
    (has('zoh_shia') ? 25 : 0);
  const hasRey2 = activeSetBonuses.some((s) => s.id === 'rey_dau_voltage' && s.pieces >= 2);

  // Skill levels
  const atkLv = rawSkills.attack_boost ?? 0;
  const critEyeLv = rawSkills.critical_eye ?? 0;
  const wexLv = rawSkills.weakness_exploit ?? 0;
  const cbLv = rawSkills.critical_boost ?? 0;
  const mmLv = rawSkills.maximum_might ?? 0;
  const elemLv = rawSkills.element_boost ?? 0;
  const ceLv = rawSkills.crit_element ?? 0;
  const pbLv = rawSkills.partbreaker ?? 0;
  const focusLv = rawSkills.focus ?? 0;
  const hpLv = rawSkills.health_boost ?? 0;
  const defLv = rawSkills.defense_boost ?? 0;
  const dbLv = rawSkills.divine_blessing ?? 0;
  const botLv = rawSkills.botanist ?? 0;
  const adaptLv = rawSkills.adaptability ?? 0;

  // Authentic MH Wilds Attack Boost
  const flatAtk = [0, 3, 5, 7, 8, 9][atkLv] ?? 0;
  const pctAtk = [0, 0, 0, 0, 0.02, 0.04][atkLv] ?? 0;
  const npcAtkBonus = ((npc.atkBonusPct ?? 0) + Math.min(10, (npcLv - 1) * 1.1)) / 100;
  const enhanceMult = 1 + enhanceLv * 0.035;
  const fireBonus =
    (weapon.element === 'fire' && has('quematrice', 4) ? 0.08 : 0) +
    (weapon.element === 'thunder' && has('guardian_fulgur_anjanath', 4) ? 0.08 : 0) +
    (has('congalala', 4) ? 0.06 : 0) +
    (has('blangonga') ? 0.06 : 0) +
    (has('rathalos', 4) ? 0.07 : 0) +
    (has('guardian_rathalos', 4) ? 0.08 : 0) +
    (has('xu_wu', 4) ? 0.1 : 0) +
    (has('guardian_arkveld', 4) ? 0.06 : 0);

  const crowns = computeCrownSummary(state.codex);
  const talents = computeWeaponTalentEffects(state, weapon.type);
  const feverActive = (state.huntStreak ?? 0) >= 5;
  const trueRaw = Math.round(
    (weapon.trueRaw * enhanceMult + flatAtk + state.hr * 1.4) *
      (1 + pctAtk + npcAtkBonus + fireBonus + crowns.attackPctBonus / 100 + talents.rawPct / 100)
  );

  const sharpnessRawMult = SHARPNESS_RAW_MULT[weapon.sharpness];
  const sharpnessElemMult = SHARPNESS_ELEM_MULT[weapon.sharpness];

  // Element
  const setElement =
    (weapon.element === 'fire' && has('quematrice') ? 0.18 : 0) +
    (weapon.element === 'fire' && has('yian_kut_ku') ? 0.16 : 0) +
    (weapon.element === 'fire' && has('rathalos') ? 0.22 : 0) +
    (weapon.element === 'fire' && has('guardian_rathalos') ? 0.24 : 0) +
    (weapon.element === 'water' && has('balahara') ? 0.18 : 0) +
    (weapon.element === 'thunder' && has('guardian_fulgur_anjanath') ? 0.22 : 0) +
    (weapon.element === 'ice' && has('jin_dahaad', 4) ? 0.25 : 0) +
    (weapon.element === 'ice' && has('blangonga', 4) ? 0.24 : 0) +
    (weapon.element === 'dragon' && has('guardian_ebony_odogaron') ? 0.2 : 0) +
    (weapon.element !== 'none' && has('zoh_shia', 4) ? 0.18 : 0);
  const elemPct = setElement + ([0, 0.1, 0.2, 0.3][elemLv] ?? 0) + (hasRey2 ? 0.14 : 0) + talents.elemPct / 100;
  const elemFlat = [0, 0, 20, 40][elemLv] ?? 0;
  const elementValue =
    weapon.element === 'none'
      ? 0
      : Math.round((weapon.elementValue * (1 + enhanceLv * 0.05) + elemFlat) * (1 + elemPct));
  const status: StatusType = weapon.status ?? 'none';
  const statusValue =
    status === 'none' || !weapon.statusValue
      ? 0
      : Math.round((weapon.statusValue * (1 + enhanceLv * 0.04) + elemFlat * 0.5) * (1 + talents.elemPct / 150));

  // Affinity (Base + Crit Eye + Max Might [50% uptime on stamina-heavy Dual Blades!] + NPC + Set Bonuses)
  const critEyeBonus = [0, 4, 8, 12, 16, 20][critEyeLv] ?? 0;
  const maxMightRaw = [0, 10, 20, 30][mmLv] ?? 0;
  const maxMightBonus = WEAPON_MECHANICS[weapon.type].staminaHeavy && !has('balahara', 4) && !has('guardian_fulgur_anjanath')
    ? Math.round(maxMightRaw * 0.5)
    : maxMightRaw;
  const npcAffBonus = npc.affinityBonusPct ?? 0;
  const setAffBonus =
    (has('lala_barina') ? 6 : 0) +
    (has('balahara', 4) ? 6 : 0) +
    (hasRey2 ? 6 : 0) +
    (has('yian_kut_ku', 4) ? 8 : 0) +
    (has('nerscylla') ? 8 : 0) +
    (has('rathalos') ? 5 : 0) +
    (has('guardian_rathalos') ? 6 : 0) +
    (has('blangonga', 4) ? 8 : 0) +
    (has('guardian_ebony_odogaron') ? 6 : 0) +
    (has('guardian_fulgur_anjanath', 4) ? 10 : 0) +
    (has('xu_wu') ? 8 : 0);
  const affinity = Math.min(
    100,
    weapon.affinity +
      critEyeBonus +
      maxMightBonus +
      npcAffBonus +
      setAffBonus +
      crowns.affinityBonus +
      talents.critBonus +
      (feverActive ? 10 : 0)
  );

  // Datamined 5-level Weakness Exploit (weakspot +5..30%, wound extra +3..20%)
  const wexWeak = [0, 5, 10, 15, 20, 30][wexLv] ?? 0;
  const wexWound = [0, 3, 5, 10, 15, 20][wexLv] ?? 0;
  const weaknessAffinity = Math.min(100, affinity + wexWeak);
  const woundAffinity = Math.min(100, affinity + wexWeak + wexWound);

  // Datamined 5-level Critical Boost (1.25 -> 1.40) + Weapon Talent Crit Damage Bonus!
  const critMultiplier = Math.round((([1.25, 1.28, 1.31, 1.34, 1.37, 1.4][cbLv] ?? 1.25) + talents.critDmgPct / 100) * 100) / 100;
  const critElementMult = [1.0, 1.15, 1.25, 1.35][ceLv] ?? 1.0;

  // Defense & HP
  const defBonus = [0, 15, 30, 48, 70, 95][defLv] ?? 0;
  const allResBonus = [0, 0, 2, 4, 6, 10][defLv] ?? 0;
  defense += defBonus + crowns.defenseBonus + talents.flatDefBonus;
  for (const el of ['fire', 'water', 'thunder', 'ice', 'dragon'] as const) {
    elementRes[el] += allResBonus;
  }

  const hpBonus = [0, 25, 50, 85][hpLv] ?? 0;
  const maxHp =
    100 +
    (state.hr - 1) * 5 +
    hpBonus +
    (has('chatacabra', 4) ? 20 : 0) +
    (has('uth_duna') ? 18 : 0) +
    (has('congalala') ? 16 : 0) +
    (has('rathian', 4) ? 24 : 0);

  const streakSpeedBonus = Math.min(0.24, (state.huntStreak ?? 0) * 0.02);
  const speedReduction =
    ([0, 0.04, 0.08, 0.12][focusLv] ?? 0) +
    (has('hirabami') ? 0.05 : 0) +
    (has('guardian_ebony_odogaron', 4) ? 0.05 : 0) +
    (has('xu_wu') ? 0.04 : 0) +
    streakSpeedBonus +
    talents.speedPct / 100;
  const attackIntervalMs = Math.max(480, Math.round(weapon.attackIntervalMs * (1 - Math.min(0.55, speedReduction))));
  const woundGainMult = 1 + ([0, 0.15, 0.3, 0.45][focusLv] ?? 0) + talents.woundPct / 100;

  const partBreakMult =
    1 +
    (has('ajarakan') ? 0.2 : 0) +
    (has('nerscylla', 4) ? 0.25 : 0) +
    (has('xu_wu', 4) ? 0.25 : 0) +
    ([0, 0.1, 0.2, 0.3][pbLv] ?? 0) +
    (npc.partBreakBonusPct ?? 0) / 100 +
    talents.partBreakPct / 100;

  const divineBlessingChance = [0, 0.25, 0.3, 0.35][dbLv] ?? 0;
  const divineBlessingReduction = [0, 0.25, 0.38, 0.5][dbLv] ?? 0;
  const gatherBonusPct = [0, 25, 55, 90][botLv] ?? 0;

  const archetype = detectBuildArchetype(
    weapon.type,
    rawSkills,
    activeSetBonuses,
    elementValue,
    weaknessAffinity,
    state.activeNpcId
  );

  // Representative DPS preview against a standard 62 hitzone / 18 elem monster
  const goreBonusAff = activeSetBonuses.some((s) => s.id === 'gore_eclipse')
    ? 15 + ([0, 3, 6, 10][rawSkills.antivirus ?? 0] ?? 0)
    : 0;
  const avgAff = Math.max(0, Math.min(100, weaknessAffinity + goreBonusAff * 0.7)) / 100;
  const avgRaw = trueRaw * (weapon.motionValue / 100) * sharpnessRawMult * 0.62 * (1 + avgAff * (critMultiplier - 1));
  const avgElem = (elementValue / 10) * sharpnessElemMult * 0.18 * (1 + avgAff * (critElementMult - 1));
  const cycle = CYCLE_FACTOR[weapon.type];
  const venomDps = has('rompopolo') ? trueRaw * (has('rompopolo', 4) ? .08 : .04) : 0;
  const statusDps = expectedStatusDps(status, statusValue);
  const estimatedDps = Math.round((avgRaw * cycle * 1000 / attackIntervalMs + avgElem * .95 + venomDps + statusDps) * 10) / 10;

  const skillOverflows: Partial<Record<SkillId, number>> = {};
  for (const [k, total] of Object.entries(uncappedSkills) as Array<[SkillId, number]>) {
    const cap = SKILLS[k]?.maxLevel ?? 5;
    if (total > cap) skillOverflows[k] = total - cap;
  }

  return {
    maxHp,
    trueRaw,
    damageType: weapon.damageType,
    motionValue: weapon.motionValue,
    element: weapon.element,
    elementValue,
    status,
    statusValue,
    affinity,
    mightAffinity: maxMightBonus,
    weaknessAffinity,
    woundAffinity,
    critMultiplier,
    critElementMult,
    sharpness: weapon.sharpness,
    sharpnessRawMult,
    sharpnessElemMult,
    defense,
    elementRes,
    attackIntervalMs,
    partBreakMult,
    woundGainMult,
    gatherBonusPct,
    divineBlessingChance,
    divineBlessingReduction,
    adaptabilityLevel: adaptLv,
    skills: rawSkills,
    skillOverflows,
    activeSetBonuses,
    archetype,
    estimatedDps,
  };
}

export interface HitRollResult {
  damage: number;
  isCrit: boolean;
  isWeak: boolean;
  activeSynergies: string[];
}

export function calculateHunterHit(
  stats: HunterDerivedStats,
  monster: MonsterDefinition,
  combat: Partial<ActiveCombatState>,
  options: {
    isFocusStrike?: boolean;
    weaponMotionMult?: number;
    weaponElemMult?: number;
    extraTag?: string;
    zone?: number;
    shell?: number;
    intervalMs?: number;
    ironShell?: boolean;
    researchDamageBonusPct?: number;
    enrageAtkPct?: number;
    executePct?: number;
    woundBurstPct?: number;
  } = {},
  rng: () => number = Math.random
): HitRollResult {
  const factor = elementMatch(monster, stats.element).multiplier;
  const activeSynergies: string[] = [];
  if (stats.element !== 'none' && (monster.elemHitzones[stats.element] ?? 0) === 0) {
    activeSynergies.push('高抗减伤');
  }
  if (options.extraTag) activeSynergies.push(options.extraTag);
  const isStunned = (combat.stunRemainingMs ?? 0) > 0;
  const isParalyzed = (combat.paralyzeRemainingMs ?? 0) > 0;
  const enraged = Boolean(combat.enraged);
  const hasWound = (combat.woundProgress ?? 0) >= monster.woundThreshold * 0.45;
  const isWeak = Boolean(options.isFocusStrike || (options.zone !== undefined ? options.zone >= .9 : isStunned || rng() < .62));

  // Conditional True Raw bonuses (real MH Wilds meta skills!)
  let bonusRaw = 0;
  let bonusElem = 0;
  let bonusAff = 0;
  let pctRawMult = songMultiplier(stats.archetype.weaponType, combat);
  const interval = (options.intervalMs ?? stats.attackIntervalMs) / 1000;
  if (combat.partBroken && stats.activeSetBonuses.some(s => s.id === 'ajarakan' && s.pieces >= 4)) pctRawMult *= 1.15;
  if (combat.burstRemainingMs && stats.activeSetBonuses.some(s => s.id === 'lala_barina' && s.pieces >= 4)) pctRawMult *= 1.09;
  if (combat.burstRemainingMs && stats.activeSetBonuses.some(s => s.id === 'guardian_ebony_odogaron' && s.pieces >= 4)) pctRawMult *= 1.12;

  // 1. 黑蚀龙之力 (Frenzy) + 无我境界 (Antivirus)
  const goreSet = stats.activeSetBonuses.find((s) => s.id === 'gore_eclipse');
  if (goreSet) {
    if (combat.frenzyStage === 'infected' && goreSet.pieces >= 4) {
      bonusRaw += 10;
    } else if (combat.frenzyStage === 'overcome') {
      const antiAff = [0, 3, 6, 10][stats.skills.antivirus ?? 0] ?? 0;
      bonusAff += 15 + antiAff;
      if (goreSet.pieces >= 4) bonusRaw += 15;
      activeSynergies.push('狂龙克服');
    }
  }

  // 2. 逆袭 (Counterstrike) — 碰瓷流核心!
  const csLv = stats.skills.counterstrike ?? 0;
  if (csLv > 0 && (combat.counterstrikeRemainingMs ?? 0) > 0) {
    bonusRaw += [0, 10, 15, 25][csLv] ?? 0;
    activeSynergies.push('逆袭');
  }

  // 3. 怨恨 (Resentment) + 狱焰蛸之叛逆 — 碰瓷红血流核心!
  const resLv = stats.skills.resentment ?? 0;
  const nuSet = stats.activeSetBonuses.find((s) => s.id === 'nu_udra_mutiny');
  let flatBonusDamage = (options.shell ?? 0) * stats.trueRaw;
  if ((combat.hunterRedHp ?? 0) > 0.5) {
    if (resLv > 0) {
      bonusRaw += [0, 5, 10, 15, 20, 25][resLv] ?? 0;
      activeSynergies.push('怨恨');
    }
    if (nuSet) {
      flatBonusDamage += 24 * interval;
      if (nuSet.pieces >= 4) pctRawMult *= 1.12;
      activeSynergies.push('黑炎叛逆');
    }
  }

  // 4. 挑战者 (Agitator) — Monster Enraged!
  const agiLv = stats.skills.agitator ?? 0;
  if (agiLv > 0 && enraged) {
    bonusRaw += [0, 4, 8, 12, 16, 20][agiLv] ?? 0;
    bonusAff += [0, 3, 5, 7, 10, 15][agiLv] ?? 0;
    activeSynergies.push('挑战者');
  }

  // 5. 连击 (Burst)
  const burstLv = stats.skills.burst ?? 0;
  if (burstLv > 0 && (combat.burstRemainingMs ?? 0) > 0) {
    bonusRaw += [0, 8, 10, 12, 15, 18][burstLv] ?? 0;
    bonusElem += [0, 20, 30, 40, 50, 60][burstLv] ?? 0;
    activeSynergies.push('连击');
  }

  // 6. 辟兽之力 / 护辟兽之力
  const doshaSet = stats.activeSetBonuses.find((s) => s.id === 'doshaguma_might' || s.id === 'guardian_doshaguma');
  if (doshaSet && (combat.doshagumaMightRemainingMs ?? 0) > 0) {
    bonusRaw += doshaSet.pieces >= 4 ? 24 : doshaSet.id === 'guardian_doshaguma' ? 14 : 12;
    activeSynergies.push(doshaSet.id === 'guardian_doshaguma' ? '护辟兽之力' : '辟兽之力');
  }

  // 7. NPC Melody/Powder Buffs
  if ((combat.kaiBuffRemainingMs ?? 0) > 0) {
    pctRawMult *= 1.15;
    bonusAff += 12;
  }
  if ((combat.minaBuffRemainingMs ?? 0) > 0) {
    pctRawMult *= 1.12;
  }
  if (isStunned) pctRawMult *= 1.2;
  if (isParalyzed) pctRawMult *= 1.12;

  // Affinity Roll
  const baseAff = hasWound && isWeak ? stats.woundAffinity : isWeak ? stats.weaknessAffinity : stats.affinity;
  const fatigue = (combat.stamina ?? 100) < 80 ? stats.mightAffinity : 0;
  const finalAff = Math.max(0, Math.min(100, baseAff + bonusAff - fatigue));
  const isCrit = rng() * 100 < finalAff;

  // Authentic MH Wilds Physical Hitzone Formula (Slash vs Blunt vs Ammo + Part Break Softening + Boss/Iron Shell!)
  const hzVal = monster.hitzones[stats.damageType] ?? 55;
  const bossWall = bossWallProfile(monster);
  let softMult = 1;
  if (combat.partBroken) {
    softMult = 1.15;
    activeSynergies.push('破位软化');
  } else {
    if (bossWall.shellDrBeforeBreak > 0) {
      softMult *= 1 - bossWall.shellDrBeforeBreak;
      if (bossWall.shellLabel) activeSynergies.push(bossWall.shellLabel);
    }
    if (options.ironShell) {
      softMult *= 0.82;
      activeSynergies.push('硬化减伤');
    }
  }
  const effectiveHz = hzVal * (options.zone ?? (isWeak ? 1 : .72)) * softMult / 100;
  const totalRaw = (stats.trueRaw + bonusRaw) * pctRawMult;

  let physDamage =
    totalRaw *
    (stats.motionValue / 100) *
    (options.weaponMotionMult ?? 1) *
    stats.sharpnessRawMult *
    effectiveHz;
  if (isCrit) physDamage *= stats.critMultiplier;

  // Authentic MH Wilds Elemental Hitzone Formula
  const elemHz = (monster.elemHitzones[stats.element] ?? 0) / 100;
  let elemDamage =
    stats.element === 'none'
      ? 0
      : ((stats.elementValue + bonusElem) / 10) *
        (options.weaponElemMult ?? 1) * Math.pow(interval, .72) *
        stats.sharpnessElemMult *
        elemHz;
  if (isCrit) elemDamage *= stats.critElementMult;

  let total = physDamage + elemDamage * (options.zone ?? 1) + flatBonusDamage;
  if (combat.downMs && !isStunned) total *= TRIP.damageBonus;

  if (options.isFocusStrike) {
    const pbMult = 1 + ([0, 0.1, 0.2, 0.3][stats.skills.partbreaker ?? 0] ?? 0) + (options.woundBurstPct ?? 0) / 100;
    total *= 2.25 * pbMult;
    const reySet = stats.activeSetBonuses.find((s) => s.id === 'rey_dau_voltage');
    if (reySet && reySet.pieces >= 4) {
      total += 180;
      activeSynergies.push('煌雷爆伤');
    }
  }

  if (enraged && (options.enrageAtkPct ?? 0) > 0) {
    total *= 1 + (options.enrageAtkPct ?? 0) / 100;
  }
  const lowHpTarget =
    typeof combat.monsterHp === 'number' &&
    typeof combat.monsterMaxHp === 'number' &&
    combat.monsterMaxHp > 0 &&
    combat.monsterHp / combat.monsterMaxHp <= 0.35;
  if (lowHpTarget && (options.executePct ?? 0) > 0) {
    total *= 1 + (options.executePct ?? 0) / 100;
    activeSynergies.push('斩杀增伤');
  }

  const variance = 0.94 + rng() * 0.12;
  const researchMult = 1 + (options.researchDamageBonusPct ?? 0) / 100;
  return {
    damage: Math.max(1, Math.round(Math.max(6, total * variance) * factor * researchMult)),
    isCrit,
    isWeak,
    activeSynergies,
  };
}

export function recommendedDefense(monster: MonsterDefinition, difficulty: HuntDifficulty): number {
  if (difficulty === 'tempered') return Math.round(monster.rank * 110 + (monster.isApex ? 48 : 0));
  if (difficulty === 'high') return Math.round(monster.rank * 76 + (monster.isApex ? 25 : 0));
  return monster.rank <= 1
    ? 88
    : Math.round(monster.rank * 68 + (monster.id === 'zoh_shia' ? 24 : 0));
}

export function calculateMonsterHit(
  stats: HunterDerivedStats,
  monster: MonsterDefinition,
  options: {
    difficulty: HuntDifficulty;
    enraged: boolean;
    tailSevered: boolean;
    partBroken?: boolean;
    isBigAttack: boolean;
    npcDamageReductionPct: number;
    hasRedHp: boolean;
    frenziedAtk?: boolean;
    talentDamageReductionPct?: number;
  },
  rng: () => number = Math.random
): { damage: number; blessed: boolean } {
  const attackScale = monsterAttackScale(monster, options.difficulty);
  // Real MH Defense formula + Tier Pressure when walking into high-tier monsters under-geared!
  const defMult = 160 / (160 + stats.defense);
  const recDef = recommendedDefense(monster, options.difficulty);
  const tierGapMult =
    stats.defense < recDef
      ? 1 + Math.min(0.95, ((recDef - stats.defense) / Math.max(1, recDef)) * 1.25)
      : 1;
  const res = stats.elementRes[monster.element] ?? 0;
  const resMult = Math.max(0.65, Math.min(1.22, 1 - res * 0.015));
  const npcMult = Math.max(0.55, 1 - options.npcDamageReductionPct / 100);
  const talentDrMult = Math.max(0.55, 1 - (options.talentDamageReductionPct ?? 0) / 100);
  const rangedMult = stats.damageType === 'ammo' ? 0.82 : 1.0;
  const enrageMult = options.enraged ? 1.22 : 1.0;
  const frenziedMult = options.frenziedAtk ? 1.28 : 1.0;
  const tailMult = options.tailSevered ? 0.88 : 1.0;
  const breakMult = options.partBroken ? 0.92 : 1.0;
  const bigMult = options.isBigAttack ? bossWallProfile(monster).bigAttackMult : 1.0;
  const nu4Mult =
    options.hasRedHp && stats.activeSetBonuses.some((s) => s.id === 'nu_udra_mutiny' && s.pieces >= 4)
      ? 0.85
      : 1.0;

  const armorMult = stats.activeSetBonuses.reduce((mult, s) => s.pieces < 4 ? mult :
    mult * (
      s.id === 'uth_duna' ? 0.88 :
      s.id === 'jin_dahaad' ? 0.92 :
      s.id === 'gypceros' ? 0.92 :
      s.id === 'gravios' ? 0.86 :
      s.id === 'zoh_shia' ? 0.90 : 1
    ), 1);
  let dmg = armorMult *
    attackProfile(monster, options.difficulty).attack *
    attackScale *
    defMult *
    tierGapMult *
    resMult *
    npcMult *
    talentDrMult *
    rangedMult *
    enrageMult *
    frenziedMult *
    tailMult *
    breakMult *
    bigMult *
    nu4Mult;

  let blessed = false;
  if (stats.divineBlessingChance > 0 && rng() < stats.divineBlessingChance) {
    dmg *= 1 - stats.divineBlessingReduction;
    blessed = true;
  }

  const variance = 0.92 + rng() * 0.16;
  return {
    damage: Math.max(4, Math.round(dmg * variance)),
    blessed,
  };
}
