import { expect, it } from 'vitest';
import { createInitialGameState } from './save/initialState';
import { migrateSave } from './save/migrations';
import { upgrade } from './settlement';
import { lesson } from './companions';
import { learned } from './weaponResearch';

it('老存档补初始虫卵，损坏的远征不会使主存档报废', () => {
  const s = createInitialGameState();
  const legacy = { ...s, settlement: undefined, hr: 4 };
  expect(migrateSave(legacy, 1)?.settlement).toEqual(s.settlement);
  const broken = {
    ...legacy,
    settlement: { run: { depth: 222 }, colony: [null], taught: ['invalid'], level: 999 },
  };
  expect(migrateSave(broken, 1)).toMatchObject({
    hr: 4,
    settlement: { run: null, level: 1, colony: [], taught: [] },
  });
});

it('升级、礼物和传授有实际花费，已授课不能重复领卵', () => {
  const s = createInitialGameState();
  expect(upgrade(s)).toBe(s);
  expect(lesson(s)).toBe(s);
  s.settlement.timber = 10;
  const done = lesson(lesson(lesson(upgrade(s), true), true));
  expect(done.settlement).toMatchObject({ level: 2, eggs: 3, timber: 0, taught: ['olivia'] });
  expect(learned(done, 'bow')).toEqual([false, true, false, true, false]);
  expect(lesson(done)).toBe(done);
});
