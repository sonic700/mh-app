import { STAMINA as S } from '../config/gameplay';
import type { ActiveCombatState, WeaponType } from '../types/game';

export const freshStamina = () => ({ stamina: S.max, recoveryDelayMs: 0, rollChainMs: 0, exhausted: false });
type Energy = ReturnType<typeof freshStamina>;

export function recoverStamina(c: Energy, ms: number, demon: boolean) {
  c.rollChainMs = Math.max(0, c.rollChainMs - ms);
  const recoveryMs = Math.max(0, ms - c.recoveryDelayMs);
  c.recoveryDelayMs = Math.max(0, c.recoveryDelayMs - ms);
  const change = demon && !c.exhausted ? -S.demonDrain * ms : S.recovery * recoveryMs;
  c.stamina = Math.max(0, Math.min(S.max, c.stamina + change / 1000));
  if (c.stamina <= 0) c.exhausted = true;
  if (c.stamina >= S.recoverAt) c.exhausted = false;
}

export function spendForMove(c: ActiveCombatState, cost: number, reserve: number) {
  return cost === 0 || (c.stamina >= cost + reserve && spend(c, cost));
}

export function rollCost(c: Energy, weapon: WeaponType) {
  return c.rollChainMs > 0 ? S.chainRoll : weapon === 'bow' ? S.bowSlide : S.roll;
}

export function spend(c: ActiveCombatState, cost: number, roll = false) {
  if (c.exhausted || c.stamina < cost) return false;
  c.stamina -= cost;
  c.exhausted = c.stamina <= 0;
  c.recoveryDelayMs = S.delayMs;
  if (roll) c.rollChainMs = S.chainMs;
  return true;
}
