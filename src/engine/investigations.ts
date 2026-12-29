import { MATERIALS } from '../data/materials';
import { MONSTER_LIST } from '../data/monsters';
import type {
  GameState,
  HuntDifficulty,
  InvestigationContract,
  InvestigationModifierId,
  MonsterDefinition,
} from '../types/game';
import { isHighRankUnlocked, isTemperedUnlocked } from './stats';

export const INVESTIGATION_REFRESH_COST = 60;

export const INVESTIGATION_MODIFIER_META: Record<
  InvestigationModifierId,
  { label: string; short: string; desc: string; color: string }
> = {
  one_cart: {
    label: '1猫即败',
    short: '💀1猫',
    desc: '仅限 1 次猫车机会，力尽即任务失败！建议换高防装、阿莱萨或开自动捕获。',
    color: '#fb7185',
  },
  tight_timer: {
    label: '极限限时',
    short: '⏱限时68%',
    desc: '任务时限缩至 68%，考验属性克制武器与高输出配装！',
    color: '#fbbf24',
  },
  frenzied_atk: {
    label: '狂暴猛攻',
    short: '🔥攻+28%',
    desc: '怪物攻击 +28% 且 85% 血即发怒（触发挑战者），防具强化与精灵加护很关键！',
    color: '#f97316',
  },
  iron_shell: {
    label: '硬化外壳',
    short: '🪨破位前-18%',
    desc: '部位破坏前物理伤害 -18%，建议战术调高破位权重或用打击/炮击/破坏王破甲！',
    color: '#94a3b8',
  },
  no_sos: {
    label: '孤狼禁烟火',
    short: '🚫禁SOS',
    desc: '禁止发射救难信号烟火，全凭自身配装与同行支援猎人硬实力！',
    color: '#c084fc',
  },
  capture_bounty: {
    label: '活捉悬赏',
    short: '🕸需捕获',
    desc: '濒死时采用【🕸自动设陷捕获】收尾，可额外翻倍领取稀世宝玉悬赏！',
    color: '#34d399',
  },
  tail_bounty: {
    label: '断尾悬赏',
    short: '✂需断尾',
    desc: '战斗中成功切断尾巴，可额外翻倍领取稀世宝玉悬赏（需斩击武器）！',
    color: '#f2c97d',
  },
};

function pickRareDropId(m: MonsterDefinition, diff: HuntDifficulty): string {
  const rankDrops = m.drops.filter((d) =>
    diff === 'low' ? !d.highRankOnly : !d.lowRankOnly
  );
  const source = rankDrops.length > 0 ? rankDrops : m.drops;
  const rare =
    source.find((d) => MATERIALS[d.materialId]?.category === 'rare') ??
    source.find((d) => d.partBreakOnly || d.tailSeverOnly) ??
    source[source.length - 1] ??
    source[0];
  return rare?.materialId ?? 'earth_crystal';
}

function sphereForDifficulty(diff: HuntDifficulty): string {
  if (diff === 'tempered') return 'heavy_armor_sphere';
  if (diff === 'high') return 'armor_sphere_plus';
  return 'armor_sphere';
}

function decoTierForDifficulty(diff: HuntDifficulty): 1 | 2 | 3 {
  if (diff === 'tempered') return 3;
  if (diff === 'high') return 2;
  return 1;
}

function pickFrom<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

let invSeq = 1;
function makeInvId(): string {
  invSeq += 1;
  return `inv_${Date.now().toString(36)}_${invSeq}`;
}

export function generateInvestigations(
  state: GameState,
  rng: () => number = Math.random
): InvestigationContract[] {
  const unlockedMonsters = MONSTER_LIST.filter((m) => state.hr >= m.unlockHr);
  const pool = unlockedMonsters.length > 0 ? unlockedMonsters : [MONSTER_LIST[0]];
  const sortedByRank = [...pool].sort((a, b) => b.rank - a.rank || b.unlockHr - a.unlockHr);
  const topPool = sortedByRank.slice(0, Math.min(6, sortedByRank.length));

  const hrUnlocked = isHighRankUnlocked(state);
  const tempUnlocked = isTemperedUnlocked(state);
  const activeDiff: HuntDifficulty =
    state.difficulty === 'tempered' && tempUnlocked
      ? 'tempered'
      : state.difficulty === 'high' && hrUnlocked
        ? 'high'
        : hrUnlocked
          ? 'high'
          : 'low';

  const sphereId = sphereForDifficulty(activeDiff);
  const decoTier = decoTierForDifficulty(activeDiff);
  const contracts: InvestigationContract[] = [];

  // 1. ★ 生态悬赏单 (Free accept, 1 bounty/tactical modifier, steady jackpot)
  const m1 = pickFrom(topPool, rng);
  const mod1: InvestigationModifierId = m1.canSeverTail && rng() < 0.5
    ? 'tail_bounty'
    : rng() < 0.65
      ? 'capture_bounty'
      : 'iron_shell';
  const rare1 = pickRareDropId(m1, activeDiff);
  contracts.push({
    id: makeInvId(),
    title: `★ 生态悬赏 · ${m1.name}`,
    tier: 'standard',
    difficulty: activeDiff,
    zoneId: m1.zoneId,
    monsterIds: [m1.id],
    modifiers: [mod1],
    usesLeft: 3,
    maxUses: 3,
    pointCost: 0,
    rewardMult: 1.65,
    bonusMaterials: {
      [rare1]: 1,
      [sphereId]: 3,
    },
    guaranteedDecoTier: decoTier,
    guaranteedDecoCount: 1,
  });

  // 2. ★★ 高危赌局 (1-Cart or Tight-Timer + Frenzied/Iron Shell -> Big Gem + Jewel payout!)
  const m2 = pickFrom(topPool, rng);
  const hardA: InvestigationModifierId = rng() < 0.55 ? 'one_cart' : 'tight_timer';
  const hardB: InvestigationModifierId = rng() < 0.5 ? 'frenzied_atk' : 'iron_shell';
  const rare2 = pickRareDropId(m2, activeDiff);
  const bonus2: Record<string, number> = {
    [rare2]: 2,
    [sphereId]: 5,
  };
  if (activeDiff !== 'low') {
    bonus2.hunter_symbol_s = 2;
    bonus2.artian_part_r8 = activeDiff === 'tempered' ? 2 : 1;
    bonus2.orichalcite = activeDiff === 'tempered' ? 4 : 2;
  }
  if (activeDiff === 'tempered') bonus2.tempered_badge = 2;
  contracts.push({
    id: makeInvId(),
    title: `★★ 高危调查 · ${m2.name}`,
    tier: 'risk',
    difficulty: activeDiff,
    zoneId: m2.zoneId,
    monsterIds: [m2.id],
    modifiers: [hardA, hardB],
    usesLeft: 2,
    maxUses: 2,
    pointCost: 30,
    rewardMult: 2.35,
    bonusMaterials: bonus2,
    guaranteedDecoTier: decoTier,
    guaranteedDecoCount: 1,
  });

  // 3. ★★ 精英特命 (Top Monster + Solo/Frenzied + Bounty -> Highest single-target payout!)
  const m3 = sortedByRank[0];
  const mod3A: InvestigationModifierId = rng() < 0.5 ? 'no_sos' : 'frenzied_atk';
  const mod3B: InvestigationModifierId = m3.canSeverTail && rng() < 0.45 ? 'tail_bounty' : 'capture_bounty';
  const m3Diff = tempUnlocked && rng() < 0.5 ? 'tempered' : activeDiff;
  const rare3 = pickRareDropId(m3, m3Diff);
  const bonus3: Record<string, number> = {
    [rare3]: 2,
    [sphereId]: 6,
  };
  if (activeDiff !== 'low') {
    bonus3.monster_hardbone = 3;
    bonus3.artian_part_r8 = m3Diff === 'tempered' ? 2 : 1;
    bonus3.orichalcite = m3Diff === 'tempered' ? 5 : 3;
  }
  if (activeDiff === 'tempered') bonus3.tempered_badge = 3;
  contracts.push({
    id: makeInvId(),
    title: `★★ 霸主特命 · ${m3.name}`,
    tier: 'risk',
    difficulty: m3Diff,
    zoneId: m3.zoneId,
    monsterIds: [m3.id],
    modifiers: [mod3A, mod3B],
    usesLeft: 2,
    maxUses: 2,
    pointCost: 45,
    rewardMult: 2.65,
    bonusMaterials: bonus3,
    guaranteedDecoTier: tempUnlocked ? 3 : decoTier,
    guaranteedDecoCount: 2,
  });

  // 4. ★★★ 双怪连续车轮战 (2 different monsters back-to-back carrying over carts!)
  const g1 = pickFrom(topPool, rng);
  const g2Candidates = pool.filter((m) => m.id !== g1.id && m.element !== g1.element);
  const g2 =
    g2Candidates.length > 0
      ? pickFrom(g2Candidates.slice(0, Math.min(8, g2Candidates.length)), rng)
      : pool.find((m) => m.id !== g1.id) ?? g1;
  const gMod: InvestigationModifierId = rng() < 0.5 ? 'one_cart' : 'frenzied_atk';
  const gRare1 = pickRareDropId(g1, activeDiff);
  const gRare2 = pickRareDropId(g2, activeDiff);
  const bonus4: Record<string, number> = {
    [gRare1]: 2,
    [sphereId]: 8,
  };
  bonus4[gRare2] = (bonus4[gRare2] ?? 0) + 2;
  if (activeDiff !== 'low') {
    bonus4.hunter_symbol_s = 3;
    bonus4.artian_part_r8 = activeDiff === 'tempered' ? 3 : 2;
    bonus4.orichalcite = activeDiff === 'tempered' ? 6 : 4;
  }
  if (activeDiff === 'tempered') bonus4.tempered_badge = 4;
  contracts.push({
    id: makeInvId(),
    title: `★★★ 车轮死斗 · ${g1.name}＆${g2.name}`,
    tier: 'gauntlet',
    difficulty: activeDiff,
    zoneId: g1.zoneId,
    monsterIds: [g1.id, g2.id],
    modifiers: [gMod, 'no_sos'],
    usesLeft: 1,
    maxUses: 1,
    pointCost: 60,
    rewardMult: 3.4,
    bonusMaterials: bonus4,
    guaranteedDecoTier: activeDiff === 'low' ? 1 : activeDiff === 'high' ? 2 : 3,
    guaranteedDecoCount: 2,
  });

  return contracts;
}
