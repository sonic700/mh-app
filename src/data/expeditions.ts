import type { Expedition } from '../types/game';
import { MONSTERS } from './monsters';

export const STOPS = {
  hunt: ['兽径', '狩猎 · 木材 +3'],
  elite: ['险峰', '精英 · 木材 +6 / 卵 +1'],
  boss: ['禁域之巅', '霸主 · 木材 +12 / 卵 +3'],
  camp: ['遗弃营地', '体力 +40% / 药 +1'],
  merchant: ['行商', '用 2 木材换 2 瓶药'],
  nest: ['隐秘虫巢', '卵 +2 · 发现秘技'],
  ruin: ['风蚀遗迹', '损失 15% 体力换取遗物'],
  grove: ['古树丛', '木材 +2'],
} as const;
export type Stop = keyof typeof STOPS;

export function seeded(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export function routes(run: Expedition, depth = run.depth) {
  const random = seeded(run.seed + Math.imul(depth + 1, 2654435761));
  const pool = Object.values(MONSTERS)
    .filter((m) => m.unlockHr <= run.hr)
    .sort((a, b) => a.rank - b.rank);
  const last = depth === run.length - 1;
  const rest: Stop[] = ['grove', 'ruin', 'camp', 'merchant', 'nest'];
  const choices: Stop[] = last
    ? ['boss']
    : depth === 0
      ? ['hunt', 'grove']
      : depth === run.length - 2
        ? ['camp', 'elite']
        : depth === 3
          ? ['nest', 'elite']
          : [
              depth % 3 === 2 ? 'elite' : 'hunt',
              random() < 0.23 ? 'elite' : rest[Math.floor(random() * rest.length)],
            ];
  if (choices[0] === choices[1]) choices[1] = 'camp';
  return choices.map((kind) => {
    const rank =
      kind === 'boss'
        ? 1
        : Math.min(0.95, (kind === 'elite' ? 0.4 : 0) + (depth / run.length) * 0.44 + random() * 0.35);
    const monster = ['boss', 'elite', 'hunt'].includes(kind)
      ? pool[Math.floor(rank * (pool.length - 1))]
      : undefined;
    return { kind, monster };
  });
}
