import { MONSTER_LIST } from '../data/monsters';
import type {
  GameState,
  HuntDifficulty,
  MonsterCodexRecord,
  MonsterCrownType,
  WeatherPhase,
} from '../types/game';

/** Authentic MH Wilds baseline monster lengths (cm) across all 29 main roster monsters */
export const BASE_MONSTER_SIZE_CM: Record<string, number> = {
  chatacabra: 742,
  quematrice: 1124,
  balahara: 1680,
  doshaguma: 1218,
  lala_barina: 960,
  rey_dau: 1945,
  rompopolo: 1150,
  uth_duna: 2180,
  ajarakan: 1285,
  nu_udra: 1620,
  hirabami: 1510,
  gore_magala: 1790,
  jin_dahaad: 4410,
  arkveld: 2150,
  congalala: 985,
  gypceros: 1090,
  yian_kut_ku: 970,
  rathian: 1755,
  nerscylla: 1080,
  rathalos: 1710,
  gravios: 2140,
  blangonga: 1015,
  guardian_doshaguma: 1265,
  guardian_rathalos: 1745,
  guardian_ebony_odogaron: 1410,
  guardian_fulgur_anjanath: 1660,
  xu_wu: 1490,
  guardian_arkveld: 2195,
  zoh_shia: 2980,
};

export const CROWN_META: Record<
  MonsterCrownType,
  { label: string; short: string; color: string; bg: string; scaleClass: string; desc: string }
> = {
  none: {
    label: '标准体型',
    short: '',
    color: '#a8a194',
    bg: 'rgba(255,255,255,0.06)',
    scaleClass: 'scale-100',
    desc: '常规生态个体',
  },
  silver_large: {
    label: '大银冠',
    short: '🥈银冠',
    color: '#cbd5e1',
    bg: 'rgba(203,213,225,0.20)',
    scaleClass: 'scale-[1.06]',
    desc: '大型银冠个体，血量+4%，调查点数+25%',
  },
  gold_small: {
    label: '最小金冠',
    short: '👑小金冠',
    color: '#34d399',
    bg: 'rgba(52,211,153,0.22)',
    scaleClass: 'scale-[0.82]',
    desc: '稀有迷你金冠！身法敏捷，通关必追加宝珠鉴定与×1.5调查点数，点亮永久金冠墙！',
  },
  gold_large: {
    label: '最大金冠',
    short: '👑大金冠',
    color: '#f2c97d',
    bg: 'rgba(242,201,125,0.24)',
    scaleClass: 'scale-[1.14]',
    desc: '稀有巨型金冠！血量+8%，通关必追加稀世素材/铠玉与×1.5调查点数，点亮永久金冠墙！',
  },
};

export const MAX_RESEARCH_LEVEL = 10;
const RESEARCH_THRESHOLDS = [0, 2, 5, 9, 15, 23, 34, 48, 66, 90];

export interface MonsterResearchInfo {
  level: number;
  points: number;
  nextPoints: number | null;
  progressPct: number;
  damageBonusPct: number;
  dropBonusPct: number;
  partBonusPct: number;
  crownChanceBonus: number;
}

export function getMonsterResearchInfo(record?: MonsterCodexRecord): MonsterResearchInfo {
  const pts = record
    ? Math.floor(
        record.kills +
          record.partBreaks * 0.4 +
          record.tailSevers * 0.5 +
          record.highRankKills * 0.6 +
          record.temperedKills * 1.2 +
          (record.hasSmallGold ? 3 : 0) +
          (record.hasLargeGold ? 3 : 0)
      )
    : 0;

  let level = 1;
  for (let i = RESEARCH_THRESHOLDS.length - 1; i >= 0; i--) {
    if (pts >= RESEARCH_THRESHOLDS[i]) {
      level = i + 1;
      break;
    }
  }
  const curThreshold = RESEARCH_THRESHOLDS[level - 1] ?? 0;
  const nextThreshold = level < MAX_RESEARCH_LEVEL ? RESEARCH_THRESHOLDS[level] : null;
  const progressPct =
    nextThreshold !== null
      ? Math.min(100, Math.round(((pts - curThreshold) / Math.max(1, nextThreshold - curThreshold)) * 100))
      : 100;

  return {
    level,
    points: pts,
    nextPoints: nextThreshold,
    progressPct,
    damageBonusPct: (level - 1) * 3, // Lv.1: 0% ... Lv.10: +27%!
    dropBonusPct: (level - 1) * 4, // Lv.1: 0% ... Lv.10: +36%!
    partBonusPct: (level - 1) * 3, // Lv.1: 0% ... Lv.10: +27%!
    crownChanceBonus: level >= 10 ? 0.035 : level >= 5 ? 0.015 : 0,
  };
}

export interface CrownCollectionSummary {
  totalPossible: number;
  smallGoldCount: number;
  largeGoldCount: number;
  totalGoldCount: number;
  attackPctBonus: number;
  affinityBonus: number;
  defenseBonus: number;
  rareDropPctBonus: number;
  title: string;
  nextMilestone: { count: number; title: string; rewardDesc: string } | null;
}

export const CROWN_MILESTONES = [
  { count: 5, title: '新锐测量师', rewardDesc: '全武器会心 +2%', atkPct: 0, aff: 2, def: 0, dropPct: 0 },
  { count: 15, title: '禁地博物家', rewardDesc: '全武器攻击 +4% · 防御 +12', atkPct: 4, aff: 0, def: 12, dropPct: 0 },
  { count: 30, title: '荒野金冠猎手', rewardDesc: '全武器会心 +4% · 稀世掉率 +10%', atkPct: 0, aff: 4, def: 0, dropPct: 10 },
  { count: 45, title: '苍蓝星大宗师', rewardDesc: '全武器攻击 +6% · 防御 +24', atkPct: 6, aff: 0, def: 24, dropPct: 0 },
  { count: 58, title: '👑 封禁之地神话', rewardDesc: '全武器攻击 +10% · 会心 +6% · 掉率 +20%', atkPct: 10, aff: 6, def: 0, dropPct: 20 },
] as const;

export function computeCrownSummary(
  codex: Record<string, MonsterCodexRecord> | undefined
): CrownCollectionSummary {
  let smallGoldCount = 0;
  let largeGoldCount = 0;
  for (const m of MONSTER_LIST) {
    const rec = codex?.[m.id];
    if (rec?.hasSmallGold) smallGoldCount += 1;
    if (rec?.hasLargeGold) largeGoldCount += 1;
  }
  const totalGoldCount = smallGoldCount + largeGoldCount;
  const totalPossible = MONSTER_LIST.length * 2;

  let attackPctBonus = Math.round(totalGoldCount * 0.6 * 10) / 10;
  let rareDropPctBonus = Math.round(totalGoldCount * 0.4 * 10) / 10;
  let affinityBonus = 0;
  let defenseBonus = 0;
  let title = '生态见习生';
  let nextMilestone: CrownCollectionSummary['nextMilestone'] = null;

  for (const ms of CROWN_MILESTONES) {
    if (totalGoldCount >= ms.count) {
      title = ms.title;
      attackPctBonus += ms.atkPct;
      affinityBonus += ms.aff;
      defenseBonus += ms.def;
      rareDropPctBonus += ms.dropPct;
    } else if (!nextMilestone) {
      nextMilestone = { count: ms.count, title: ms.title, rewardDesc: ms.rewardDesc };
    }
  }

  return {
    totalPossible,
    smallGoldCount,
    largeGoldCount,
    totalGoldCount,
    attackPctBonus: Math.round(attackPctBonus * 10) / 10,
    affinityBonus,
    defenseBonus,
    rareDropPctBonus: Math.round(rareDropPctBonus * 10) / 10,
    title,
    nextMilestone,
  };
}

export function rollMonsterSizeEncounter(
  monsterId: string,
  difficulty: HuntDifficulty,
  weather: WeatherPhase,
  isInvestigation: boolean,
  record?: MonsterCodexRecord,
  rng: () => number = Math.random
): { sizeCm: number; crown: MonsterCrownType; hpMult: number; atkSpeedMult: number } {
  const baseCm = BASE_MONSTER_SIZE_CM[monsterId] ?? 1500;
  const research = getMonsterResearchInfo(record);

  let goldChance = 0.055; // 5.5% small gold, 5.5% large gold baseline
  if (difficulty === 'high') goldChance += 0.025;
  if (difficulty === 'tempered') goldChance += 0.055;
  if (isInvestigation) goldChance += 0.035;
  if (weather === 'inclemency') goldChance += 0.02;
  goldChance += research.crownChanceBonus;
  goldChance = Math.min(0.18, goldChance);

  const silverChance = 0.11;
  const roll = rng();
  let crown: MonsterCrownType = 'none';
  let ratio = 0.91 + rng() * 0.2;

  if (roll < goldChance) {
    crown = 'gold_small';
    ratio = 0.81 + rng() * 0.08;
  } else if (roll < goldChance * 2) {
    crown = 'gold_large';
    ratio = 1.2 + rng() * 0.09;
  } else if (roll < goldChance * 2 + silverChance) {
    crown = 'silver_large';
    ratio = 1.12 + rng() * 0.07;
  }

  const sizeCm = Math.round(baseCm * ratio * 10) / 10;
  const hpMult = crown === 'gold_large' ? 1.08 : crown === 'silver_large' ? 1.04 : 1;
  const atkSpeedMult = crown === 'gold_small' ? 1.06 : 1;
  return { sizeCm, crown, hpMult, atkSpeedMult };
}

export function formatSizeCm(cm: number): string {
  return `${cm.toFixed(1)} cm`;
}

export function getResearchSummaryForState(state: GameState, monsterId: string) {
  return getMonsterResearchInfo(state.codex?.[monsterId]);
}
