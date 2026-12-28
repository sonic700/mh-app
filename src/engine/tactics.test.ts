import { describe, expect, it } from 'vitest';
import { WEAPON_LIST, WEAPONS } from '../data/equipment';
import { MONSTER_LIST, MONSTERS } from '../data/monsters';
import { PRESETS, TARGETS, presetFor, redistribute } from '../data/tactics';
import { advance, startHunt } from '../tests/helpers';
import { setHunterTactics, craftOrEquipWeapon } from './actions';
import { choosePart, currentTactics, decideDefense, intentFor, offlineTactics, viableWeights } from './tactics';
import { exportSaveCode, importSaveCode } from './storage';
import { restoreTactics } from './save/validation';

const monster = MONSTERS.arkveld;
const fighting = advance(startHunt({ hr: 8, targetMonsterId: 'arkveld' }), 6);
const sword = WEAPONS.hope_longsword;
const balanced = presetFor('longsword');

describe('目标分配', () => {
  it('单项拉到顶再拉回仍保持非负整数，总和 100', () => {
    let w = balanced.weights;
    for (const part of TARGETS) {
      for (const n of [100, 0, 31, 99, 42, 7]) {
        w = redistribute(w, part, n);
        expect(w[part]).toBe(n);
        expect(Object.values(w).reduce((a, b) => a + b)).toBe(100);
        expect(Object.values(w).every(x => x >= 0 && Number.isInteger(x))).toBe(true);
      }
    }
  });

  it('全部武器与怪物都有有效目标；破坏后和断尾后重新分配', () => {
    for (const m of MONSTER_LIST) for (const w of WEAPON_LIST.filter(item => item.series === 'hope')) {
      const t = presetFor(w.type, 'sever');
      const weights = viableWeights(t, m, w);
      expect(Object.values(weights).reduce((a,b) => a+b)).toBeCloseTo(1);
      if (!w.tailSeverPower || !m.canSeverTail) expect(weights.tail).toBe(0);
      expect(viableWeights(t, m, w, { partBroken: true, tailSevered: true })).toMatchObject({ tail: 0, break: 0 });
    }
    const onlyLegs = { ...balanced, weights: redistribute(balanced.weights, 'legs', 100) };
    expect(viableWeights(onlyLegs, MONSTERS.hirabami, sword).head).toBe(1);
  });

  it('倒地和断尾条件冲突时按优先级选择；可停用', () => {
    const t = presetFor('longsword', 'sever');
    const c = { ...fighting.combat!, downMs: 3000, tailSevered: true };
    const pick = () => choosePart(t, monster, sword, c, intentFor(t, monster, c, 1), () => 0);
    expect(pick()).toBe('weak');
    t.rules.reverse();
    expect(pick()).toBe('legs');
    t.rules.forEach(r => { r.enabled = false; });
    expect(pick()).toBe('head');
  });

  it('离线估算区分采尾、保命与输出', () => {
    const estimate = (preset: typeof PRESETS[number]) => offlineTactics(presetFor('longsword', preset), monster, sword);
    expect(estimate('sever').tail).toBeGreaterThan(estimate('balanced').tail);
    expect(estimate('safe').incoming).toBeLessThan(estimate('tank').incoming);
    expect(estimate('rush').output).toBeGreaterThan(estimate('safe').output);
    expect(offlineTactics(balanced, monster, WEAPONS.hope_hammer).tail).toBe(0);
  });
});

it('存档按武器类型隔离，损坏的单项配置不影响其他武器', () => {
  const leg = presetFor('longsword', 'trip');
  const state = setHunterTactics(fighting, leg);
  const changed = craftOrEquipWeapon(state, 'hope_greatsword');
  expect(currentTactics(changed, 'greatsword').preset).toBe('balanced');
  const tank = presetFor('greatsword', 'tank');
  const reloaded = importSaveCode(exportSaveCode(setHunterTactics(changed, tank)))!;
  expect(reloaded.tactics).toEqual({ longsword: leg, greatsword: tank });
  for (const invalid of [{ greed: 101 }, { rules: leg.rules.map(() => leg.rules[0]) }, { weights: { ...leg.weights, head: 92 } }]) {
    expect(restoreTactics({ ...reloaded.tactics, longsword: { ...leg, ...invalid } })).toEqual({ greatsword: tank });
  }
  expect(restoreTactics(undefined)).toEqual({});
});

it('无盾武器不能重格挡，硬抗不消耗耐力，耗尽后不能回避', () => {
  const c = { ...fighting.combat!, bigAttackChargeMs: 10 };
  const t = presetFor('longsword', 'tank');
  expect(decideDefense(t, 'longsword', c, intentFor(t, monster, c, 1), false, 0, false)).toBe('hit');
  expect(c.stamina).toBe(100);
  const intent = intentFor(balanced, monster, c, 1);
  expect(decideDefense(balanced, 'longsword', c, intent, true, 0, false)).toBe('roll');
  expect(decideDefense(balanced, 'lance', c, intent, true, 0, false)).toBe('guard');
  expect(c.stamina).toBe(45);
  c.exhausted = true;
  expect(decideDefense(balanced, 'longsword', c, intent, true, 0, false)).toBe('hit');
});

it('旧存档保留原战术，非法招式字段独立回退', () => {
  const original = presetFor('longsword', 'trip');
  const legacy = { ...original, plan: undefined };
  const invalid = { ...original, plan: { timing: 'bad', level: -1, reserve: 120, follow: true } };
  expect(restoreTactics({ longsword: legacy }).longsword).toEqual(original);
  expect(restoreTactics({ longsword: invalid }).longsword?.plan).toEqual({ ...original.plan, follow: true });
});

it('招式硬直禁止主动回避与格挡，扫射期间护盾关闭', () => {
  const c = { ...fighting.combat!, actionLockMs: 50 };
  const intent = intentFor(balanced, monster, c, 1);
  expect(decideDefense(balanced, 'lance', c, intent, true, 0, false)).toBe('hit');
  expect(decideDefense(balanced, 'longsword', c, intent, false, 0, false)).toBe('hit');
  c.actionLockMs = 0;
  c.weaponStage = 1;
  expect(decideDefense({ ...balanced, dodge: 0 }, 'heavy_bowgun', c, intent, false, 0, false)).toBe('hit');
});
