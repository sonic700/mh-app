import { it, expect } from 'vitest';
import { createInitialGameState } from './save/initialState';
import { hatch, manageBug } from './kinsects';
import { startRun } from './expeditions';

it('卵与亲本检查、定向遗传、放归保留图鉴与本局向导', () => {
  const s = hatch(hatch(createInitialGameState(), 11), 962);
  expect(hatch(s, 33)).toBe(s);
  s.settlement.timber = 3;
  expect(hatch(s, 1, [1, 1])).toBe(s);
  const next = hatch(s, 1, [1, 2]);
  const [child, b, a] = next.settlement.colony;
  expect(child).toMatchObject({ species: a.species, trait: b.trait, generation: 2 });
  expect(next.settlement.timber).toBe(0);
  const run = startRun(manageBug(next, child.id), 67);
  const released = manageBug(run, child.id, true);
  expect(released.settlement.guide).toBeUndefined();
  expect(released.settlement.run?.scout).toEqual(child);
  expect(released.settlement.catalog).toContain(a.species);
});
