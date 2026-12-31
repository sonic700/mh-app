import {
  WEAPON_TALENT_TREES,
  type TalentSignatureEffect,
  type TalentProc,
  type WeaponTalentNode,
} from '../data/weaponTalents';
import type { GameState, WeaponType } from '../types/game';

export const MAX_WEAPON_MASTERY_LV = 15;
// Flexible 3-column cross-branch budget:
// Lv.1 starts at 3 pts -> Lv.15 MAX = 21 pts (3 + 14 + 4 milestone bonuses),
// enough to freely mix across all 3 columns or even unlock dual T5 capstones!
export const STARTING_TALENT_POINTS = 3;

// Cross-branch tier unlock thresholds (total points already spent in this weapon's tree, after Root):
export const TIER_SPENT_REQUIREMENTS: Record<0 | 1 | 2 | 3 | 4 | 5, number> = {
  0: 0,
  1: 1, // Unlock Root(1) -> all 3 T1 nodes open immediately
  2: 2, // Root(1) + any 1 T1(1) -> all 3 T2 nodes open across columns
  3: 5, // 5+ spent -> all 3 T3 nodes open across columns
  4: 9, // 9+ spent -> all 3 T4 nodes open across columns
  5: 13, // 13+ spent -> all 3 T5 ultimate capstones open across columns
};

const MASTERY_EXP_THRESHOLDS = [
  0, 100, 240, 440, 720, 1080, 1540, 2120, 2850, 3750, 4850, 6200, 7850, 9800, 12200,
];

export function getTotalTalentPointsForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_WEAPON_MASTERY_LV, Math.floor(level)));
  return STARTING_TALENT_POINTS + (clamped - 1) + Math.floor((clamped - 1) / 3);
}

export function getMasteryLevelForExp(exp: number): number {
  const safeExp = Math.max(0, Math.floor(exp));
  let level = 1;
  for (let i = MASTERY_EXP_THRESHOLDS.length - 1; i >= 0; i--) {
    if (safeExp >= MASTERY_EXP_THRESHOLDS[i]) {
      level = i + 1;
      break;
    }
  }
  return level;
}

export interface WeaponMasteryProgress {
  level: number;
  exp: number;
  nextExp: number | null;
  progressPct: number;
  totalPoints: number;
  spentPoints: number;
  availablePoints: number;
}

export interface ComputedWeaponTalents {
  unlockedIds: string[];
  styleName: string;
  styleColor: string;
  rawPct: number;
  elemPct: number;
  critBonus: number;
  critDmgPct: number;
  speedPct: number;
  finisherPct: number;
  gaugeGainPct: number;
  counterChanceBonus: number;
  counterDmgPct: number;
  partBreakPct: number;
  koPct: number;
  woundPct: number;
  woundBurstPct: number;
  shellPct: number;
  dmgReductionPct: number;
  flatDefBonus: number;
  lifestealPct: number;
  enrageAtkPct: number;
  executePct: number;
  maxAerialStacksBonus: number;
  triggers: Map<TalentProc, string>;
  signatures: Set<TalentSignatureEffect>;
}

export function getWeaponMasteryProgress(
  state: Pick<GameState, 'weaponMasteryExp' | 'weaponTalents'>,
  weaponType: WeaponType
): WeaponMasteryProgress {
  const exp = Math.max(0, Math.floor(state.weaponMasteryExp?.[weaponType] ?? 0));
  const level = getMasteryLevelForExp(exp);
  const curThreshold = MASTERY_EXP_THRESHOLDS[level - 1] ?? 0;
  const nextThreshold = level < MAX_WEAPON_MASTERY_LV ? MASTERY_EXP_THRESHOLDS[level] : null;
  const progressPct =
    nextThreshold !== null
      ? Math.min(100, Math.round(((exp - curThreshold) / Math.max(1, nextThreshold - curThreshold)) * 100))
      : 100;

  const totalPoints = getTotalTalentPointsForLevel(level);
  const tree = WEAPON_TALENT_TREES[weaponType];
  const unlockedIds = state.weaponTalents?.[weaponType] ?? [];
  const spentPoints = tree.nodes
    .filter((n) => unlockedIds.includes(n.id))
    .reduce((sum, n) => sum + n.cost, 0);

  return {
    level,
    exp,
    nextExp: nextThreshold,
    progressPct,
    totalPoints,
    spentPoints,
    availablePoints: Math.max(0, totalPoints - spentPoints),
  };
}

export function findUnlockedSiblingInChoiceGroup(
  state: Pick<GameState, 'weaponTalents'>,
  weaponType: WeaponType,
  nodeId: string
): WeaponTalentNode | null {
  const tree = WEAPON_TALENT_TREES[weaponType];
  const node = tree.nodes.find((n) => n.id === nodeId);
  if (!node?.choiceGroup) return null;
  const unlocked = state.weaponTalents?.[weaponType] ?? [];
  return (
    tree.nodes.find(
      (n) => n.choiceGroup === node.choiceGroup && n.id !== node.id && unlocked.includes(n.id)
    ) ?? null
  );
}

export function canSwapWeaponTalentChoice(
  state: Pick<GameState, 'weaponTalents'>,
  weaponType: WeaponType,
  nodeId: string
): boolean {
  const unlocked = state.weaponTalents?.[weaponType] ?? [];
  if (unlocked.includes(nodeId)) return false;
  return findUnlockedSiblingInChoiceGroup(state, weaponType, nodeId) !== null;
}

export function getTalentUnlockBlocker(
  state: Pick<GameState, 'weaponMasteryExp' | 'weaponTalents'>,
  weaponType: WeaponType,
  nodeId: string
): string | null {
  const tree = WEAPON_TALENT_TREES[weaponType];
  const node = tree.nodes.find((n) => n.id === nodeId);
  if (!node) return '未知天赋节点';
  const unlocked = state.weaponTalents?.[weaponType] ?? [];
  if (unlocked.includes(nodeId)) return '已点亮';

  // If the opposite choice in the same 2-way row is already lit, allow 1-tap free swap!
  if (findUnlockedSiblingInChoiceGroup(state, weaponType, nodeId)) {
    return null;
  }

  const progress = getWeaponMasteryProgress(state, weaponType);
  const rootNode = tree.nodes.find((n) => n.tier === 0);
  if (node.tier > 0 && rootNode && !unlocked.includes(rootNode.id)) {
    return `需先点亮顶部核心【${rootNode.name}】`;
  }
  if (node.tier >= 2) {
    const prevTierNodes = tree.nodes.filter(
      (n) => n.branch === node.branch && n.tier === node.tier - 1
    );
    const hasPrev = prevTierNodes.some((n) => unlocked.includes(n.id));
    if (!hasPrev) {
      return `需先点亮本流派上一层（T${node.tier - 1}）任意一个节点`;
    }
  }
  if (progress.availablePoints < node.cost) {
    return `天赋点不足（需 ${node.cost} 点，当前剩 ${progress.availablePoints} 点）`;
  }
  return null;
}

export function canUnlockWeaponTalent(
  state: Pick<GameState, 'weaponMasteryExp' | 'weaponTalents'>,
  weaponType: WeaponType,
  nodeId: string
): boolean {
  return getTalentUnlockBlocker(state, weaponType, nodeId) === null;
}

export function computeWeaponTalentEffects(
  state: Pick<GameState, 'weaponTalents'> | undefined | null,
  weaponType: WeaponType
): ComputedWeaponTalents {
  const tree = WEAPON_TALENT_TREES[weaponType];
  const unlockedIds = state?.weaponTalents?.[weaponType] ?? [];
  const unlockedNodes: WeaponTalentNode[] = tree.nodes.filter((n) => unlockedIds.includes(n.id));

  let rawPct = 0;
  let elemPct = 0;
  let critBonus = 0;
  let critDmgPct = 0;
  let speedPct = 0;
  let finisherPct = 0;
  let gaugeGainPct = 0;
  let counterChanceBonus = 0;
  let counterDmgPct = 0;
  let partBreakPct = 0;
  let koPct = 0;
  let woundPct = 0;
  let woundBurstPct = 0;
  let shellPct = 0;
  let dmgReductionPct = 0;
  let flatDefBonus = 0;
  let lifestealPct = 0;
  let enrageAtkPct = 0;
  let executePct = 0;
  let maxAerialStacksBonus = 0;
  const triggers = new Map<TalentProc, string>();
  const signatures = new Set<TalentSignatureEffect>();

  let aPts = 0;
  let bPts = 0;
  let cPts = 0;

  for (const node of unlockedNodes) {
    if (node.branch === 'a') aPts += node.cost;
    if (node.branch === 'b') bPts += node.cost;
    if (node.branch === 'c') cPts += node.cost;
    if (node.trigger) triggers.set(node.trigger, node.name);
    const m = node.mods;
    rawPct += m.rawPct ?? 0;
    elemPct += m.elemPct ?? 0;
    critBonus += m.critBonus ?? 0;
    critDmgPct += m.critDmgPct ?? 0;
    speedPct += m.speedPct ?? 0;
    finisherPct += m.finisherPct ?? 0;
    gaugeGainPct += m.gaugeGainPct ?? 0;
    counterChanceBonus += m.counterChanceBonus ?? 0;
    counterDmgPct += m.counterDmgPct ?? 0;
    partBreakPct += m.partBreakPct ?? 0;
    koPct += m.koPct ?? 0;
    woundPct += m.woundPct ?? 0;
    woundBurstPct += m.woundBurstPct ?? 0;
    shellPct += m.shellPct ?? 0;
    dmgReductionPct += m.dmgReductionPct ?? 0;
    flatDefBonus += m.flatDefBonus ?? 0;
    lifestealPct += m.lifestealPct ?? 0;
    enrageAtkPct += m.enrageAtkPct ?? 0;
    executePct += m.executePct ?? 0;
    maxAerialStacksBonus += m.maxAerialStacksBonus ?? 0;
    if (m.signature) signatures.add(m.signature);
  }

  let styleName = '基础标准流';
  let styleColor = '#a8a194';
  const rankedBranches = [
    { pts: aPts, name: tree.branchA.name, color: tree.branchA.color },
    { pts: bPts, name: tree.branchB.name, color: tree.branchB.color },
    { pts: cPts, name: tree.branchC.name, color: tree.branchC.color },
  ].sort((x, y) => y.pts - x.pts);

  if (rankedBranches[0].pts > 0) {
    if (rankedBranches[2].pts >= 3) {
      styleName = '三流派融汇流';
      styleColor = '#f2c97d';
    } else if (rankedBranches[1].pts >= 4 && rankedBranches[0].pts - rankedBranches[1].pts <= 3) {
      const s1 = rankedBranches[0].name.replace(/流$/, '').slice(0, 2);
      const s2 = rankedBranches[1].name.replace(/流$/, '').slice(0, 2);
      styleName = `${s1}×${s2}混搭`;
      styleColor = rankedBranches[0].color;
    } else {
      styleName = rankedBranches[0].name;
      styleColor = rankedBranches[0].color;
    }
  }

  return {
    unlockedIds,
    styleName,
    styleColor,
    rawPct,
    elemPct,
    critBonus,
    critDmgPct,
    speedPct,
    finisherPct,
    gaugeGainPct,
    counterChanceBonus,
    counterDmgPct,
    partBreakPct,
    koPct,
    woundPct,
    woundBurstPct,
    shellPct,
    dmgReductionPct,
    flatDefBonus,
    lifestealPct,
    enrageAtkPct,
    executePct,
    maxAerialStacksBonus,
    triggers,
    signatures,
  };
}
