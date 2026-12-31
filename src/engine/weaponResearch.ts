import { CONDITIONS, defaultScrolls, STYLES } from '../data/weaponResearch';
import type { GameState, ScrollPlan, WeaponType } from '../types/game';
import { getMasteryLevelForExp } from './weaponTalents';

export const REQUIREMENTS = [
  '本武器熟练 Lv.2',
  '据点升到 Lv.2',
  '发现隐藏虫巢并撤回',
  '同行传授一次',
  '击败远征霸主',
];
export function learned(state: GameState, type: WeaponType) {
  const s = state.settlement;
  return [
    getMasteryLevelForExp(state.weaponMasteryExp[type] ?? 0) >= 2,
    s.level >= 2,
    s.secrets > 0,
    s.taught.length > 0,
    s.victories > 0,
  ];
}

export function restoreScrolls(raw?: ScrollPlan) {
  const out = defaultScrolls();
  if (!raw) return out;
  for (const key of ['red', 'blue'] as const) {
    const row = raw[key];
    if (Array.isArray(row) && row.length === 5 && row.every((x) => [0, 1, 2].includes(x))) out[key] = [...row];
  }
  if (typeof raw.style === 'string' && Object.hasOwn(STYLES, raw.style)) out.style = raw.style;
  if (raw.opening === 'blue') out.opening = 'blue';
  for (const [key] of CONDITIONS) {
    const value = raw.when?.[key];
    if (['red', 'blue', 'skip'].includes(value)) out.when[key] = value;
  }
  return out;
}

export const SKILL_HINTS = [
  ['开场或切书立即就绪，仍受硬直限制', '起手重击，破位加倍', '起手恢复 20 耐力与半只翔虫'],
  ['每三击追加连击伤害', '每三击加强破位与眩晕', '每三击回 12 耐力，缩短硬直'],
  ['加速本武器资源循环', '绝招后返还资源或延长强化', '绝招回 25 耐力与半只翔虫'],
  ['受大招威胁时耗 1 虫脱离', '险受大招时耗 1 虫反击，硬直中失效', '耗 1 虫化解重击并回耐'],
  ['耗 1 虫追击，缩短间隔', '耗 2 虫重击，倒地增伤', '耗 2 虫强力破位与眩晕'],
];
