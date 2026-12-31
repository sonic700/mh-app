import { expect, it } from 'vitest';
import { createInitialGameState } from './save/initialState';
import { migrateSave } from './save/migrations';
import { startRun, takeRelic, travel, withdraw } from './expeditions';
import { routes } from '../data/expeditions';
import { computeOfflineProgress } from './simulation';

it('独立战斗保留日常装备、补给、素材与任务，读档不刷新遗物', () => {
  const initial = createInitialGameState(1);
  const before = structuredClone(initial);
  const state = travel(startRun(initial, 88), 0, 0);
  const run = state.settlement.run!;
  expect(run.depth).toBe(1);
  expect(run.offers).toHaveLength(3);
  expect(new Set(run.offers).size).toBe(3);
  expect({ ...state, settlement: before.settlement }).toEqual(before);
  expect(initial).toEqual(before);
  expect(travel(state, 0, 1)).toBe(state);
  const restored = migrateSave(JSON.parse(JSON.stringify(state)), 1)!;
  expect(restored.settlement.run).toEqual(run);
  expect(computeOfflineProgress(restored, 3600)!.nextState.settlement.run).toEqual(run);
  const next = takeRelic(restored, run.offers[0]);
  expect(takeRelic(next, run.offers[0])).toBe(next);
  expect(travel(next, 0, 0)).toBe(next);
  const home = withdraw(next);
  expect(home.settlement.timber).toBe(3);
  expect(withdraw(home)).toBe(home);
});

it('按种子走完一局，霸主奖励只入账一次', () => {
  let state = createInitialGameState(1);
  state.weaponEnhanceLevels.hope_longsword = 5;
  state.settlement.level = 5;
  state = startRun(state, 24);
  for (let depth = 0; depth < 8; depth++) {
    const current = state.settlement.run!;
    const index = routes(current).findIndex((n) => ['camp', 'grove', 'nest'].includes(n.kind));
    state = travel(state, Math.max(index, 0), depth);
    const offer = state.settlement.run?.offers[0];
    if (offer !== undefined) state = takeRelic(state, offer);
  }
  expect(state.settlement).toMatchObject({ run: null, victories: 1, secrets: 1, best: 8 });
  expect(state.settlement.eggs).toBeGreaterThanOrEqual(7);
  expect(travel(state, 0, 7)).toBe(state);
});

it('力尽损失本次行囊的一半，不扣仓库与玩家体力', () => {
  const s = startRun(createInitialGameState(), 8);
  Object.assign(s.settlement.run!, { depth: 7, hr: 10, hp: 0.001, potions: 0, timber: 9, eggs: 5 });
  const end = travel(s, 0, 7);
  expect(end.settlement).toMatchObject({ run: null, victories: 0, eggs: 4, timber: 4 });
  expect(end.hunterHp).toBe(s.hunterHp);
});
