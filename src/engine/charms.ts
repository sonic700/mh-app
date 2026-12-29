import { ARMORS } from '../data/equipment';
import { SKILLS } from '../data/skills';
import type {
  ArmorDefinition,
  GameState,
  MeldedCharmInstance,
  SkillId,
} from '../types/game';

export const MAX_MELDED_CHARMS = 40;

export type CharmMeldingTier = 'basic' | 'high' | 'god';

export interface CharmMeldingConfig {
  id: CharmMeldingTier;
  name: string;
  badge: string;
  color: string;
  requiresHighRank: boolean;
  pointCost: number;
  zenny: number;
  materials: Record<string, number>;
  desc: string;
}

export const CHARM_MELDING_TIERS: Record<CharmMeldingTier, CharmMeldingConfig> = {
  basic: {
    id: 'basic',
    name: '幽玄炼金',
    badge: 'R5~R6',
    color: '#34d399',
    requiresHighRank: false,
    pointCost: 120,
    zenny: 1200,
    materials: {},
    desc: '随时可刷！随机产出 1~2 技能组合 + 最多 ②① 孔护石，开荒补技能利器。',
  },
  high: {
    id: 'high',
    name: '霸气炼金',
    badge: 'R6~R7',
    color: '#f59e0b',
    requiresHighRank: true,
    pointCost: 260,
    zenny: 3600,
    materials: {},
    desc: '上位解禁！必出双技能组合 + ②①~③② 孔护石，高概率出弱特/超心/攻击/挑战者。',
  },
  god: {
    id: 'god',
    name: '神威炼金',
    badge: 'R7~R8 神护石',
    color: '#c084fc',
    requiresHighRank: true,
    pointCost: 420,
    zenny: 6800,
    materials: { orichalcite: 2 },
    desc: '终局追梦！必出核心输出双技能组 + 最高 ③②① / ③③ 顶级孔位，专出毕业神护石！',
  },
};

const META_SKILLS: SkillId[] = [
  'weakness_exploit',
  'critical_boost',
  'agitator',
  'attack_boost',
  'critical_eye',
  'burst',
  'flayer',
  'maximum_might',
  'counterstrike',
  'resentment',
];

const UTILITY_SKILLS: SkillId[] = [
  'divine_blessing',
  'partbreaker',
  'focus',
  'health_boost',
  'element_boost',
  'crit_element',
  'antivirus',
  'defense_boost',
  'botanist',
  'adaptability',
];

const ALL_MELD_SKILLS: SkillId[] = [...META_SKILLS, ...UTILITY_SKILLS];

function pickOne<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

export function rollMeldedCharm(
  tier: CharmMeldingTier,
  rng: () => number = Math.random
): MeldedCharmInstance {
  let rarity: 5 | 6 | 7 | 8 = 5;
  const skills: Partial<Record<SkillId, number>> = {};
  let decoSlots: Array<1 | 2 | 3> = [];

  if (tier === 'basic') {
    rarity = rng() < 0.4 ? 6 : 5;
    const s1 = pickOne(ALL_MELD_SKILLS, rng);
    const lv1 = Math.min(SKILLS[s1].maxLevel, rng() < 0.35 ? 2 : 1);
    skills[s1] = lv1;
    if (rng() < 0.72) {
      const pool2 = ALL_MELD_SKILLS.filter((s) => s !== s1);
      const s2 = pickOne(pool2, rng);
      skills[s2] = Math.min(SKILLS[s2].maxLevel, rng() < 0.25 ? 2 : 1);
    }
    const slotRoll = rng();
    decoSlots =
      slotRoll < 0.18 ? [2, 1] : slotRoll < 0.48 ? [2] : slotRoll < 0.8 ? [1, 1] : [1];
  } else if (tier === 'high') {
    rarity = rng() < 0.52 ? 7 : 6;
    const s1 = rng() < 0.7 ? pickOne(META_SKILLS, rng) : pickOne(ALL_MELD_SKILLS, rng);
    const lv1 = Math.min(SKILLS[s1].maxLevel, rng() < 0.22 ? 3 : rng() < 0.72 ? 2 : 1);
    skills[s1] = lv1;
    const pool2 = ALL_MELD_SKILLS.filter((s) => s !== s1);
    const s2 = pickOne(pool2, rng);
    const lv2 = Math.min(SKILLS[s2].maxLevel, rng() < 0.45 ? 2 : 1);
    skills[s2] = lv2;
    const slotRoll = rng();
    decoSlots =
      slotRoll < 0.18
        ? [3, 2]
        : slotRoll < 0.42
          ? [3, 1]
          : slotRoll < 0.72
            ? [2, 2]
            : [2, 1];
  } else {
    // god tier: R7~R8 guaranteed meta primary + high secondary + top deco slots!
    rarity = rng() < 0.65 ? 8 : 7;
    const s1 = pickOne(META_SKILLS, rng);
    const lv1 = Math.min(SKILLS[s1].maxLevel, rng() < 0.36 ? 3 : 2);
    skills[s1] = lv1;
    const pool2 = (rng() < 0.65 ? META_SKILLS : ALL_MELD_SKILLS).filter((s) => s !== s1);
    const s2 = pickOne(pool2, rng);
    const lv2 = Math.min(SKILLS[s2].maxLevel, rng() < 0.22 ? 3 : rng() < 0.7 ? 2 : 1);
    skills[s2] = lv2;
    const slotRoll = rng();
    decoSlots =
      slotRoll < 0.14
        ? [3, 3]
        : slotRoll < 0.38
          ? [3, 2, 1]
          : slotRoll < 0.7
            ? [3, 2]
            : [3, 1, 1];
  }

  const primarySkillId = Object.keys(skills)[0] as SkillId;
  const shortSkill = SKILLS[primarySkillId]?.name.slice(0, 4) ?? '神秘';
  const prefix =
    rarity === 8
      ? '神威护石'
      : rarity === 7
        ? '霸气护石'
        : rarity === 6
          ? '幽玄护石'
          : '神秘护石';

  return {
    id: `mcharm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: `${prefix}·${shortSkill}`,
    rarity,
    skills,
    decoSlots,
    locked: false,
    createdAt: Date.now(),
  };
}

export function evaluateCharmGrade(charm: MeldedCharmInstance): {
  grade: 'S' | 'A' | 'B' | 'C';
  label: string;
  color: string;
  score: number;
} {
  let skillPts = 0;
  for (const [sid, lv] of Object.entries(charm.skills) as Array<[SkillId, number]>) {
    const weight = META_SKILLS.includes(sid) ? 2.4 : 1.5;
    skillPts += lv * weight;
  }
  const slotPts = charm.decoSlots.reduce((sum, s) => sum + s * 1.15, 0);
  const score = Math.round((skillPts + slotPts) * 10) / 10;
  if (score >= 15.5) return { grade: 'S', label: '神护石', color: '#fde047', score };
  if (score >= 11.5) return { grade: 'A', label: '极品', color: '#c084fc', score };
  if (score >= 7.2) return { grade: 'B', label: '良品', color: '#38bdf8', score };
  return { grade: 'C', label: '普通', color: '#9ca3af', score };
}

export function charmDismantleRefund(charm: MeldedCharmInstance): {
  guildPoints: number;
  orichalcite: number;
} {
  return {
    guildPoints: charm.rarity >= 8 ? 160 : charm.rarity === 7 ? 110 : charm.rarity === 6 ? 70 : 45,
    orichalcite: charm.rarity >= 8 ? 1 : 0,
  };
}

export function meldedCharmToArmorDefinition(charm: MeldedCharmInstance): ArmorDefinition {
  const skillNames = (Object.entries(charm.skills) as Array<[SkillId, number]>)
    .map(([sid, lv]) => `${SKILLS[sid]?.name ?? sid}Lv.${lv}`)
    .join(' + ');
  return {
    id: charm.id,
    name: charm.name,
    setName: '神秘炼金',
    setKey: 'charm',
    slot: 'charm',
    rank: charm.rarity >= 7 ? 'high' : 'low',
    rarity: charm.rarity,
    unlockHr: 1,
    defense: charm.rarity * 3,
    elementRes: {},
    skills: { ...charm.skills },
    decoSlots: [...charm.decoSlots],
    craftCost: { zenny: 0, materials: {} },
    description: `神秘炼金护石技能组：${skillNames}`,
  };
}

export function resolveArmor(
  state: Pick<GameState, 'meldedCharms'> | undefined,
  armorId: string | null | undefined
): ArmorDefinition | null {
  if (!armorId) return null;
  if (ARMORS[armorId]) return ARMORS[armorId];
  const melded = state?.meldedCharms?.find((c) => c.id === armorId);
  if (melded) return meldedCharmToArmorDefinition(melded);
  return null;
}

export function isOwnedArmorInState(
  state: Pick<GameState, 'ownedArmorIds' | 'meldedCharms'>,
  armorId: string
): boolean {
  return (
    state.ownedArmorIds.includes(armorId) ||
    Boolean(state.meldedCharms?.some((c) => c.id === armorId))
  );
}
