import { expect, it } from 'vitest';
import { advance, startHunt } from '../tests/helpers';
import { freshStamina, recoverStamina, rollCost, spend, spendForMove } from './stamina';
import { computeHunterStats, calculateHunterHit } from './stats';
import { MONSTERS } from '../data/monsters';

it('连续翻滚、滑步、回复延迟与恢复上限', () => {
  const c = { ...advance(startHunt(), 6).combat! };
  expect(rollCost(c, 'bow')).toBe(15);
  expect(spend(c, rollCost(c, 'longsword'), true)).toBe(true);
  expect(rollCost(c, 'longsword')).toBe(30);
  expect(c.stamina).toBe(80);
  recoverStamina(c, 850, false);
  expect(c.stamina).toBe(80);
  recoverStamina(c, 1000, false);
  expect(c.stamina).toBe(92);
  recoverStamina(c, 2000, false);
  expect(c.stamina).toBe(100);
  expect(rollCost(c, 'longsword')).toBe(20);
});

it('鬼人化消耗和力竭恢复不受时间步长影响', () => {
  const c = freshStamina();
  recoverStamina(c, 1000, true);
  expect(c.stamina).toBe(94);
  recoverStamina(c, 16000, true);
  expect(c).toMatchObject({ stamina: 0, exhausted: true });
  recoverStamina(c, 2000, false);
  expect(c.exhausted).toBe(true);
  recoverStamina(c, 500, false);
  expect(c).toMatchObject({ stamina: 30, exhausted: false });
});

it('精神抖擞在耐力不足时失效', () => {
  const state = startHunt();
  state.equippedArmor.chest = 'gore_chest';
  const stats = computeHunterStats(state);
  const roll = (stats.weaknessAffinity - 1) / 100;
  const hit = (stamina: number) => calculateHunterHit(stats, MONSTERS.arkveld, { stamina }, { zone: 1 }, () => roll);
  expect(hit(100).isCrit).toBe(true);
  expect(hit(25).isCrit).toBe(false);
});

it('招式耗耐不得侵占预留耐力，等于门槛时可释放', () => {
  const c = { ...advance(startHunt(), 6).combat!, stamina: 44 };
  expect(spendForMove(c, 25, 20)).toBe(false);
  expect(c.stamina).toBe(44);
  c.stamina++;
  expect(spendForMove(c, 25, 20)).toBe(true);
  expect(c.stamina).toBe(20);
});
