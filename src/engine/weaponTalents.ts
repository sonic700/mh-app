import {
  WEAPON_TALENT_TREES,
  type TalentSignatureEffect,
  type WeaponTalentNode,
} from '../data/weaponTalents';
import type { GameState, WeaponType } from '../types/game';

export const MAX_WEAPON_MASTERY_LV = 4;
// Starting 2 pts -> Lv.4 MAX = 5 pts exact budget: Root(1) + 1 Full Branch(1+2) + Half of a 2nd Branch(1)!
export const STARTING_TALENT_POINTS = 2;

const MASTERY_EXP_THRESHOLDS = [0, 180, 520, 1200];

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
  speedPct: number;
  finisherPct: number;
  gaugeGainPct: number;
  counterChanceBonus: number;
  counterDmgPct: number;
  partBreakPct: number;
  koPct: number;
  woundPct: number;
  shellPct: number;
  dmgReductionPct: number;
  lifestealPct: number;
  signatures: Set<TalentSignatureEffect>;
}

export function getWeaponMasteryProgress(
  state: Pick<GameState, 'weaponMasteryExp' | 'weaponTalents'>,
  weaponType: WeaponType
): WeaponMasteryProgress {
  const exp = Math.max(0, Math.floor(state.weaponMasteryExp?.[weaponType] ?? 0));
  let level = 1;
  for (let i = MASTERY_EXP_THRESHOLDS.length - 1; i >= 0; i--) {
    if (exp >= MASTERY_EXP_THRESHOLDS[i]) {
      level = i + 1;
      break;
    }
  }
  const curThreshold = MASTERY_EXP_THRESHOLDS[level - 1] ?? 0;
  const nextThreshold = level < MAX_WEAPON_MASTERY_LV ? MASTERY_EXP_THRESHOLDS[level] : null;
  const progressPct =
    nextThreshold !== null
      ? Math.min(100, Math.round(((exp - curThreshold) / Math.max(1, nextThreshold - curThreshold)) * 100))
      : 100;

  const totalPoints = STARTING_TALENT_POINTS + (level - 1);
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

export function canUnlockWeaponTalent(
  state: Pick<GameState, 'weaponMasteryExp' | 'weaponTalents'>,
  weaponType: WeaponType,
  nodeId: string
): boolean {
  const tree = WEAPON_TALENT_TREES[weaponType];
  const node = tree.nodes.find((n) => n.id === nodeId);
  if (!node) return false;
  const unlocked = state.weaponTalents?.[weaponType] ?? [];
  if (unlocked.includes(nodeId)) return false;
  if (node.requires && !unlocked.includes(node.requires)) return false;
  const progress = getWeaponMasteryProgress(state, weaponType);
  return progress.availablePoints >= node.cost;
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
  let speedPct = 0;
  let finisherPct = 0;
  let gaugeGainPct = 0;
  let counterChanceBonus = 0;
  let counterDmgPct = 0;
  let partBreakPct = 0;
  let koPct = 0;
  let woundPct = 0;
  let shellPct = 0;
  let dmgReductionPct = 0;
  let lifestealPct = 0;
  const signatures = new Set<TalentSignatureEffect>();

  let aCount = 0;
  let bCount = 0;
  let cCount = 0;

  for (const node of unlockedNodes) {
    if (node.branch === 'a') aCount += 1;
    if (node.branch === 'b') bCount += 1;
    if (node.branch === 'c') cCount += 1;
    const m = node.mods;
    rawPct += m.rawPct ?? 0;
    elemPct += m.elemPct ?? 0;
    critBonus += m.critBonus ?? 0;
    speedPct += m.speedPct ?? 0;
    finisherPct += m.finisherPct ?? 0;
    gaugeGainPct += m.gaugeGainPct ?? 0;
    counterChanceBonus += m.counterChanceBonus ?? 0;
    counterDmgPct += m.counterDmgPct ?? 0;
    partBreakPct += m.partBreakPct ?? 0;
    koPct += m.koPct ?? 0;
    woundPct += m.woundPct ?? 0;
    shellPct += m.shellPct ?? 0;
    dmgReductionPct += m.dmgReductionPct ?? 0;
    lifestealPct += m.lifestealPct ?? 0;
    if (m.signature) signatures.add(m.signature);
  }

  let styleName = '基础标准流';
  let styleColor = '#a8a194';
  const maxBranch = Math.max(aCount, bCount, cCount);
  if (maxBranch > 0) {
    if (aCount === maxBranch) {
      styleName = tree.branchA.name;
      styleColor = tree.branchA.color;
    } else if (bCount === maxBranch) {
      styleName = tree.branchB.name;
      styleColor = tree.branchB.color;
    } else {
      styleName = tree.branchC.name;
      styleColor = tree.branchC.color;
    }
  }

  return {
    unlockedIds,
    styleName,
    styleColor,
    rawPct,
    elemPct,
    critBonus,
    speedPct,
    finisherPct,
    gaugeGainPct,
    counterChanceBonus,
    counterDmgPct,
    partBreakPct,
    koPct,
    woundPct,
    shellPct,
    dmgReductionPct,
    lifestealPct,
    signatures,
  };
}
