import { expect, it } from 'vitest';
import { ARTS, defaultScrolls } from '../data/weaponResearch';
import { MONSTERS } from '../data/monsters';
import { presetFor } from '../data/tactics';
import { WEAPON_TYPE_META } from '../data/equipment';
import { createCombatState } from './simulation';
import { applyBooks, silkDefense, tickBooks } from './researchEffects';
import { advanceCycle } from './weaponMechanics';
import type { WeaponType } from '../types/game';
import { migrateSave } from './save/migrations';
import { createInitialGameState } from './save/initialState';

const combat = () => createCombatState(MONSTERS.chatacabra, 'low', 'targeted', false);
it.each(Object.keys(WEAPON_TYPE_META) as WeaponType[])('%s 双书切换和两种翔虫开销', (type) => {
  const c = combat(),
    p = defaultScrolls();
  expect(ARTS[type].every((slot) => new Set(slot).size === 3)).toBe(true);
  tickBooks(c, 250, p);
  expect(c.book).toBe('red');
  const move = () => advanceCycle(type, c, presetFor(type).plan, true);
  expect(applyBooks(c, type, move(), true, p)).toBe(ARTS[type][4][0]);
  expect(c.silk).toBe(1);
  expect(silkDefense(c, type, p)).toBe('roll');
  expect(c.silk).toBe(0);
  c.downMs = 1000;
  tickBooks(c, 21000, p);
  expect(c.book).toBe('blue');
  expect(applyBooks(c, type, move(), true, p)).toBe(ARTS[type][4][1]);
  expect(c.silk).toBe(0);
  c.downMs = 0;
  tickBooks(c, 1, p);
  expect(c.swaps).toBe(2);
});

it('危险优先于倒地；保守与蓄势不提前消耗虫', () => {
  const c = combat(),
    p = defaultScrolls();
  c.bigAttackChargeMs = c.downMs = 500;
  p.style = 'guard';
  tickBooks(c, 250, p);
  expect(c.book).toBe('red');
  const m = advanceCycle('bow', c, presetFor('bow').plan, true);
  expect(applyBooks(c, 'bow', m, true, p)).toBeUndefined();
  p.style = 'wait';
  c.downMs = 0;
  expect(silkDefense(c, 'bow', p)).toBe('hit');
  expect(applyBooks(c, 'bow', m, true, p)).toBeUndefined();
  expect(c.silk).toBe(2);
});

it('读档还原自定义双书并剔除尚未解锁的招式', () => {
  const s = createInitialGameState();
  const p = defaultScrolls();
  p.style = 'rush';
  p.opening = 'blue';
  p.red = [1, 2, 1, 0, 2];
  p.when.rage = 'blue';
  s.tactics.bow = { ...presetFor('bow'), scrolls: p };
  expect(migrateSave(s, 0)?.tactics.bow?.scrolls).toEqual({ ...p, red: [1, 0, 1, 0, 0] });
});
