import { MOVES } from './weaponActions';
import type { WeaponPlan, HunterTactics, TacticPreset, TacticRule, TargetPart, WeaponType } from '../types/game';

export const PART_NAMES: Record<TargetPart, string> = {
  head: '头部', legs: '腿部', tail: '尾巴', body: '躯干', break: '破坏部位',
};
export const TARGETS = Object.keys(PART_NAMES) as TargetPart[];
export const RULES: TacticRule[] = ['heal', 'danger', 'recover', 'down', 'wound', 'rage', 'severed', 'finish'];
export const PRESET_NAMES: Record<TacticPreset, string> = {
  balanced: '均衡狩猎', trip: '修脚倒地', sever: '断尾素材', ko: '爆头气绝', counter: '居合防反',
  guard: '铁壁防御', tank: '怨恨碰瓷', rush: '极限竞速', safe: '安全挂机', custom: '自定义',
};
export const PRESETS = Object.keys(PRESET_NAMES) as TacticPreset[];

type Settings = [head: number, legs: number, tail: number, body: number, part: number,
  dodge: number, counter: number, greed: number];
const SETTINGS: Record<Exclude<TacticPreset, 'custom'>, Settings> = {
  balanced: [25, 15, 20, 15, 25, 35, 50, 50],
  trip: [10, 80, 0, 5, 5, 58, 30, 43],
  sever: [5, 5, 70, 0, 20, 50, 30, 38],
  ko: [85, 5, 0, 0, 10, 32, 55, 65],
  counter: [55, 10, 15, 0, 20, 12, 100, 48],
  guard: [20, 20, 10, 30, 20, 5, 100, 18],
  tank: [35, 15, 20, 10, 20, 0, 0, 86],
  rush: [65, 0, 10, 0, 25, 5, 20, 100],
  safe: [15, 35, 5, 35, 10, 95, 50, 5],
};

export function defaultPlan(type: WeaponType, preset: TacticPreset): WeaponPlan {
  const fast = preset === 'rush' || preset === 'tank';
  return {
    timing: preset === 'trip' || preset === 'ko' ? 'down' : fast ? 'ready' : 'auto',
    reserve: fast ? 0 : preset === 'safe' || preset === 'guard' ? 35 : 15,
    level: MOVES[type].levels?.[0] ?? 0, follow: preset === 'rush', execute: preset !== 'safe',
    redShield: true, keepBottle: false,
  };
}

export function presetFor(type: WeaponType, preset: TacticPreset = 'balanced'): HunterTactics {
  const [head, legs, tail, body, part, dodge, counter, greed] = SETTINGS[preset === 'custom' ? 'balanced' : preset];
  const weights = { head, legs, tail, body, break: part };
  if (preset === 'balanced') {
    if (type === 'hammer' || type === 'hunting_horn') Object.assign(weights, { head: 45, tail: 0 });
    if (type === 'bow' || type.endsWith('bowgun')) Object.assign(weights, { break: 45, tail: 0 });
  }
  const enabled: TacticRule[] = ['down', 'heal', 'recover'];
  if (preset !== 'tank' && preset !== 'rush') enabled.push('danger');
  if (preset === 'safe' || preset === 'guard') enabled.push('rage');
  if (preset === 'sever') enabled.push('severed');
  if (preset === 'rush' || preset === 'ko') enabled.push('wound', 'finish');
  return { plan: defaultPlan(type, preset), preset, weights, dodge, counter, greed, rules: RULES.map(id => ({ id, enabled: enabled.includes(id) })) };
}

// 整数分配余数，避免拖动后总和变成 99 或 101。
export function redistribute(weights: HunterTactics['weights'], key: TargetPart, value: number) {
  const next = { ...weights, [key]: value };
  const rest = TARGETS.filter(k => k !== key);
  const total = rest.reduce((sum, k) => sum + weights[k], 0);
  let cumulative = 0, assigned = 0;
  for (const k of rest) {
    cumulative += total ? weights[k] : 1;
    const end = Math.round((100 - value) * cumulative / (total || rest.length));
    next[k] = end - assigned;
    assigned = end;
  }
  return next;
}
