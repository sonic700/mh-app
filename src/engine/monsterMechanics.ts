import { monsterMove } from '../data/monsterMechanics';
import type { ActiveCombatState as Combat, GameState, TargetPart, HunterDerivedStats, HunterTactics, MonsterDefinition } from '../types/game';
import { punish, proc, tickOpening } from './combatWindows';

export function openingEstimate(monster: MonsterDefinition, tactics: HunterTactics, stats: HunterDerivedStats, smash: boolean) {
  const move = monsterMove(monster.id);
  const focus = tactics.preset === 'balanced' ? .65 : tactics.weights[move.target] / 100;
  const weak = (monster.elemHitzones[stats.element] ?? 0) >= 25;
  return Math.min(.9, .16 + focus * .58 + (stats.partBreakMult - 1) * .25 + (smash ? .1 : 0) + (weak ? .08 : 0));
}

export function signatureMove(c: Combat) {
  const move = monsterMove(c.monsterId);
  if (move.threat !== 'crystal' || c.monsterHp > c.monsterMaxHp / 2) return move;
  return { ...move, name: '炽白天陨', target: 'head' as const, castMs: 3300, hint: '转攻头部，打断天陨' };
}

export function advanceThreat(c: Combat, state: GameState, stats: HunterDerivedStats, dt: number) {
  tickOpening(c, dt);
  const move = signatureMove(c);
  if (c.hazardMs) {
    const tick = Math.min(c.hazardMs, dt);
    c.hazardMs -= tick;
    if (move.threat === 'venom') state.hunterHp = Math.max(1, state.hunterHp - stats.maxHp * tick / 30000);
    if (move.threat === 'drain') c.stamina = Math.max(0, c.stamina - tick * .018);
    if (move.threat === 'rage') c.monsterNextAttackMs -= tick * .7;
  }
  if (c.bigAttackChargeMs || c.downMs || c.stunRemainingMs || c.paralyzeRemainingMs || c.sleepRemainingMs) return false;
  if (c.elapsedMs < (c.nextMoveMs ?? move.firstMs)) return false;
  c.pressure = 0;
  c.bigAttackChargeMs = move.castMs;
  c.nextMoveMs = c.elapsedMs + move.castMs + (c.enraged ? 7500 : 10500);
  if (['armor','veil','crystal','dive'].includes(move.threat)) c.hazardMs = move.castMs;
  return true;
}

export function pressureHit(c: Combat, target: TargetPart | 'weak', damage: number, power: number, weakness: number) {
  const m = signatureMove(c);
  const focus = target === m.target || (m.target === 'tail' && c.tailSevered) || (m.target === 'break' && c.partBroken);
  const armored = c.hazardMs && ['armor','veil','crystal','dive'].includes(m.threat);
  const dealt = Math.max(1, Math.round(damage * (c.openingMs ? 1.6 : armored && !focus ? .63 : 1)));
  if (c.bigAttackChargeMs) {
    const efficiency = m.threat === 'drain' ? 1.3 : focus ? 2.4 : weakness >= 25 ? 1.35 : .65;
    const threshold = Math.min(c.monsterMaxHp * .125, 470 * (c.difficulty === 'low' ? 1 : c.difficulty === 'high' ? 2 : 3));
    c.pressure = (c.pressure ?? 0) + damage * efficiency * power / threshold;
    if (c.pressure >= 1) punish(c, m.threat === 'blast' ? 5500 : 3900, m.name + ' · 反噬倒地');
  }
  return dealt;
}

export function failedDefense(c: Combat) {
  const { threat, name } = signatureMove(c);
  if (c.report) c.report.missed++;
  c.hazardMs = 5500;
  if (threat === 'chain') c.monsterNextAttackMs = 550;
  if (threat === 'bind') c.actionLockMs = Math.max(c.actionLockMs, 1750);
  if (threat === 'dive') c.stamina = Math.max(0, c.stamina - 30);
  if (threat === 'veil') c.hazardMs = 8500;
  proc(c, name + ' · 命中');
}
