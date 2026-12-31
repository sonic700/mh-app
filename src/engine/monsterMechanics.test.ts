import { expect, it } from 'vitest';
import { MOVES_BY_MONSTER } from '../data/monsterMechanics';
import { MONSTERS } from '../data/monsters';
import { createInitialGameState } from './save/initialState';
import { dispatchTargetHunt } from './actions';
import { stepGameState } from './simulation';
import { advanceThreat, failedDefense, pressureHit, signatureMove } from './monsterMechanics';
import { computeHunterStats } from './stats';
import { deal } from './combatReport';

function battle(id: string) {
  let s = dispatchTargetHunt({ ...createInitialGameState(), hr: 8 }, id);
  for (let i = 0; i < 20 && !s.combat; i++) s = stepGameState(s, 250, () => .5).state;
  const c = s.combat!;
  c.elapsedMs = 9000;
  expect(advanceThreat(c, s, computeHunterStats(s), 100)).toBe(true);
  return c;
}

it('全部怪物具有独立招式，部位压制可打断雷炮并进入爆发期', () => {
  expect(Object.keys(MOVES_BY_MONSTER).sort()).toEqual(Object.keys(MONSTERS).sort());
  const c = battle('rey_dau');
  pressureHit(c, 'body', 210, 1, 0);
  expect(c.bigAttackChargeMs).toBeGreaterThan(0);
  pressureHit(c, 'head', 210, 1, 0);
  expect(c.bigAttackChargeMs).toBe(0);
  expect(c.report?.interrupts).toBe(1);
  expect(pressureHit(c,'body',100,1,0)).toBe(160);
  deal(c, 500); deal(c, 50, 'allies');
  expect(c.report?.bestBurst).toBe(500);
});

it('拘束、连击和半血形态分别生效', () => {
  const c = battle('arkveld');
  failedDefense(c);
  expect(c.actionLockMs).toBeGreaterThan(1000);
  const q = battle('quematrice');
  failedDefense(q);
  expect(q.monsterNextAttackMs).toBe(550);
  const z = battle('zoh_shia');
  expect(signatureMove(z).target).toBe('break');
  z.monsterHp = z.monsterMaxHp / 2;
  expect(signatureMove(z).target).toBe('head');
});
