import type { ActiveCombatState } from '../types/game';
import { newReport } from './combatReport';

export function proc(c: ActiveCombatState, label: string) {
  c.lastProc = label;
  c.procUntil = c.elapsedMs + 1250;
}

export function punish(c: ActiveCombatState, duration: number, label: string) {
  const r = c.report ??= newReport();
  if (c.bigAttackChargeMs > 0) r.interrupts++;
  c.bigAttackChargeMs = 0;
  c.pressure = 0;
  c.hazardMs = 0;
  c.openingMs = Math.max(c.openingMs ?? 0, duration);
  c.downMs = Math.max(c.downMs, duration);
  c.monsterNextAttackMs = duration + 1050;
  c.nextMoveMs = c.elapsedMs + duration + 8500;
  proc(c, label);
}

export function tickOpening(c: ActiveCombatState, dt: number) {
  c.openingMs = Math.max(0, (c.openingMs ?? 0) - dt);
  c.riposteMs = Math.max(0, (c.riposteMs ?? 0) - dt);
  if (c.report && !c.openingMs && !c.downMs && !c.stunRemainingMs) c.report.burst = 0;
}
