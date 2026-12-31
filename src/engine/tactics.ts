import { signatureMove } from './monsterMechanics';
import { STAMINA, TRIP } from '../config/gameplay';
import { monsterParts } from '../data/monsterParts';
import { presetFor, TARGETS } from '../data/tactics';
import type { ActiveCombatState, GameState, HunterTactics, MonsterDefinition, TargetPart, WeaponDefinition, WeaponType } from '../types/game';
import { REACTIONS } from './weaponMechanics';
import { computeWeaponTalentEffects } from './weaponTalents';
import { rollCost, spend } from './stamina';

export function currentTactics(state: GameState, type: WeaponType) {
  return state.tactics[type] ?? presetFor(type);
}

export function tripThreshold(m: MonsterDefinition, trips: number, hpMult: number) {
  return monsterParts(m).seconds * 1000 * (1 + TRIP.resistance * trips) * (1 + (hpMult - 1) * .25);
}

export function viableWeights(t: HunterTactics, m: MonsterDefinition, weapon: WeaponDefinition,
  c?: Pick<ActiveCombatState, 'tailSevered' | 'partBroken'>) {
  const weights = { ...t.weights };
  const { zones } = monsterParts(m);
  if (!weapon.tailSeverPower || !m.canSeverTail || c?.tailSevered) weights.tail = 0;
  if (c?.partBroken) weights.break = 0;
  for (const k of TARGETS) if (!zones[k]) weights[k] = 0;
  const sum = TARGETS.reduce((n, k) => n + weights[k], 0);
  if (!sum) weights.head = 1;
  else for (const k of TARGETS) weights[k] /= sum;
  return weights;
}

// 每个决策维度只应用第一条匹配规则，保命不阻止倒地转火。
export function intentFor(t: HunterTactics, m: MonsterDefinition, c: ActiveCombatState, hpRatio: number) {
  let target: 'weak' | 'legs' | undefined;
  let greed: number | undefined;
  let defense: 'danger' | 'recover' | undefined;
  let heal = false;
  for (const rule of t.rules) {
    if (!rule.enabled) continue;
    switch (rule.id) {
      case 'heal': if (hpRatio < .3) { heal = true; greed ??= 0; } break;
      case 'danger': if (c.bigAttackChargeMs > 0) { defense ??= 'danger'; greed ??= 0; } break;
      case 'recover': if (c.stamina < 20) defense ??= 'recover'; break;
      case 'rage': if (c.enraged) greed ??= Math.max(0, t.greed - 30); break;
      case 'finish': if (c.monsterHp < c.monsterMaxHp * .15) greed ??= 100; break;
      case 'down': if (c.downMs > 0 || c.stunRemainingMs > 0) target ??= 'weak'; break;
      case 'wound': if (c.woundProgress >= m.woundThreshold * .45) target ??= 'weak'; break;
      case 'severed': if (c.tailSevered && monsterParts(m).zones.legs) target ??= 'legs'; break;
    }
  }
  return { target, greed: greed ?? t.greed, defense, heal };
}

export function choosePart(t: HunterTactics, m: MonsterDefinition, weapon: WeaponDefinition,
  c: ActiveCombatState, intent: ReturnType<typeof intentFor>, rng: () => number): TargetPart | 'weak' {
  if (c.bigAttackChargeMs && t.preset === 'balanced') {
    const focus = signatureMove(c).target;
    if (focus !== 'tail' || (weapon.tailSeverPower && m.canSeverTail && !c.tailSevered)) return focus;
    return 'break';
  }
  if (intent.target) return intent.target;
  const weights = viableWeights(t, m, weapon, c);
  let roll = rng();
  for (const key of ['head', 'tail', 'break', 'legs', 'body'] as const) {
    roll -= weights[key];
    if (roll < 0) return key;
  }
  return 'head';
}

export function shouldBurst(t: HunterTactics, m: MonsterDefinition, c: ActiveCombatState,
  intent: ReturnType<typeof intentFor>, lockMs: number) {
  if (t.plan.timing === 'hold' || intent.defense === 'danger') return false;
  const down = c.downMs > 0 || c.stunRemainingMs > 0;
  if (t.plan.timing === 'down') return down;
  if (down || t.plan.timing === 'ready') return true;
  if (t.plan.timing === 'wound' && c.woundProgress < m.woundThreshold * .45) return false;
  const untilHit = c.bigAttackChargeMs || c.monsterNextAttackMs;
  return intent.greed >= 75 || untilHit > lockMs * (1.25 - intent.greed / 200);
}

export function decideDefense(t: HunterTactics, type: WeaponType, c: ActiveCombatState,
  intent: ReturnType<typeof intentFor>, heavy: boolean, roll: number, wind: boolean, braced = false) {
  if (c.actionLockMs > 0) return 'hit';
  const ability = REACTIONS[type];
  const caution = intent.defense === 'danger';
  const reserve = intent.defense === 'recover';
  const aggression = 1 - (intent.greed - 50) * .008;
  const evade = caution ? Math.max(85, t.dodge) : reserve ? 0 : t.dodge;
  const proficiency = ability.evade ? evade / 35 : t.counter / 50;
  const nativeCost = ability.evade ? rollCost(c, type) : ability.shield && type !== 'lance' && type !== 'sns' ? STAMINA.guard : STAMINA.perfect;
  const nativeRate = heavy ? (braced || t.preset === 'counter' || t.preset === 'guard' ? Math.min(.56, ability.rate + .18) : 0) : (type === 'heavy_bowgun' && c.weaponStage === 1) ? 0 : Math.min(.65, ability.rate * proficiency * aggression);
  if (roll < nativeRate && spend(c, nativeCost, ability.evade)) return 'native';
  const blockRate = heavy && ability.shield && !(type === 'heavy_bowgun' && c.weaponStage === 1) ? Math.min(.72, (caution ? .35 : 0) + t.counter * .004) : 0;
  if (blockRate && roll >= nativeRate && roll < Math.min(.88, nativeRate + blockRate) && spend(c, STAMINA.heavyGuard)) return 'guard';
  const reaction = Math.min(.88, nativeRate + blockRate);
  const dodgeRate = Math.min(heavy ? .7 : .78, evade * .006 * aggression + (wind && !reserve ? .12 : 0));
  if (roll >= reaction && roll < reaction + (1 - reaction) * dodgeRate && spend(c, rollCost(c, type), true)) return 'roll';
  return 'hit';
}

export function offlineTactics(t: HunterTactics, m: MonsterDefinition, weapon: WeaponDefinition) {
  const w = viableWeights(t, m, weapon);
  const { zones } = monsterParts(m);
  const raw = TARGETS.reduce((sum, k) => sum + w[k] * zones[k], 0);
  const reaction = REACTIONS[weapon.type];
  const active = (id: string) => t.rules.some(r => r.enabled && r.id === id);
  const control = w.legs * (active('down') ? .21 : .13) + (weapon.koPower ? w.head * .06 : 0);
  const output = (raw + control) / .9 * (1 + (t.greed - 50) * .002 - t.dodge * .001 + (active('finish') ? .015 : 0));
  const incoming = Math.max(.45, 1 + (t.greed - 50) * .002 - t.dodge * .003 - control
    - reaction.rate * (reaction.evade ? t.dodge : t.counter) * .004 - (active('danger') ? .05 : 0));
  const immediate = t.plan.timing === 'ready';
  const cycle = t.plan.timing === 'hold' ? .90 : immediate ? 1.05 : t.plan.timing === 'down' ? .96 : 1;
  return { output: output * cycle * (t.preset === 'safe' ? .8 : 1), incoming: incoming * (immediate ? 1.1 : 1), tail: Math.min(1, w.tail * 2.25), part: Math.min(1, .2 + w.break) };
}

export interface LiveReactionRates {
  nativeLabel: string;
  baseNativePct: number;
  talentBonusPct: number;
  totalNativePct: number;
  dodgePct: number;
  counterDmgMultPct: number;
  hasNativeReaction: boolean;
}

export function computeReactionRates(
  state: GameState,
  weaponType: WeaponType,
  hasWindSet = false
): LiveReactionRates {
  const t = currentTactics(state, weaponType);
  const ability = REACTIONS[weaponType];
  const talents = computeWeaponTalentEffects(state, weaponType);
  const aggression = 1 - (t.greed - 50) * 0.008;
  const proficiency = ability.evade ? t.dodge / 35 : t.counter / 50;
  const baseNative = Math.max(0, Math.min(0.65, ability.rate * proficiency * aggression));
  const dodgeRate = Math.max(
    0,
    Math.min(0.78, t.dodge * 0.006 * aggression + (hasWindSet ? 0.12 : 0))
  );
  // Effective combined probability matching the two-step combat check:
  // 1) decideDefense native roll (`baseNative`)
  // 2) if `hit` (prob `(1 - baseNative) * (1 - dodgeRate)`), talent bonus roll (`talentChance`) promotes to `native`!
  const talentChance = Math.max(0, Math.min(0.85, talents.counterChanceBonus / 100));
  const hitProbBeforeTalent = (1 - baseNative) * (1 - dodgeRate);
  const effectiveNative = Math.min(0.92, baseNative + hitProbBeforeTalent * talentChance);

  const labels: Record<WeaponType, string> = {
    greatsword: '相杀斩',
    longsword: talents.signatures.has('ls_iai_suigetsu') ? '水月居合' : '居合见切',
    sns: talents.signatures.has('sns_shoryugeki_ko') ? '灭·升龙盾反' : '精准盾反',
    dual_blades: '胧翔蓝鬼回避',
    hammer: '水上打弹反',
    hunting_horn: '演奏闪避',
    lance: talents.signatures.has('ln_anchor_rage') ? '锚泊精防' : '精准防御',
    gunlance: '防锋格挡',
    switch_axe: '属性充填反击',
    charge_blade: 'GP精准格挡',
    insect_glaive: talents.signatures.has('ig_ground_offset') ? '急袭相杀' : '跃空闪避',
    light_bowgun: '扇旋滑步',
    heavy_bowgun: '重盾格挡',
    bow: '身躲滑步',
  };

  return {
    nativeLabel: labels[weaponType],
    baseNativePct: Math.round(baseNative * 100),
    talentBonusPct: Math.round(talents.counterChanceBonus),
    totalNativePct: Math.round(effectiveNative * 100),
    dodgePct: Math.round((1 - baseNative) * dodgeRate * 100),
    counterDmgMultPct: 100 + Math.round(talents.counterDmgPct),
    hasNativeReaction: ability.rate > 0 || talents.counterChanceBonus > 0,
  };
}
