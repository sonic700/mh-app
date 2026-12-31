import type { ActiveCombatState, HuntReport } from '../types/game';

export function newReport(): HuntReport {
  return { hunter: 0, allies: 0, rescue: 0, environment: 0, assisted: false, counters: 0,
    interrupts: 0, missed: 0, bestBurst: 0, burst: 0 };
}

export function deal(c: ActiveCombatState, amount: number, source: 'hunter' | 'allies' | 'rescue' | 'environment' = 'hunter') {
  const damage = Math.min(c.monsterHp, amount);
  c.monsterHp -= damage;
  const r = c.report ??= newReport();
  r[source] += damage;
  if (source === 'hunter' && (c.openingMs || c.downMs || c.stunRemainingMs)) {
    r.burst += damage;
    r.bestBurst = Math.max(r.bestBurst, r.burst);
  }
}
