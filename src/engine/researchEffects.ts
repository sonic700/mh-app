import { ARTS, CONDITIONS, defaultScrolls } from '../data/weaponResearch';
import type { ActiveCombatState as Combat, Book, ScrollPlan, WeaponType } from '../types/game';
import type { advanceCycle } from './weaponMechanics';

const base = defaultScrolls();
const refill = (c: Combat, n: number) => {
  c.stamina = Math.min(100, c.stamina + n);
};
const grounded = (c: Combat) => c.downMs > 0 || c.stunRemainingMs > 0 || c.paralyzeRemainingMs > 0;

export function tickBooks(c: Combat, ms: number, plan = base) {
  const matches = {
    danger: c.bigAttackChargeMs > 0,
    down: grounded(c),
    tired: c.stamina < 25,
    rage: c.enraged,
    finish: c.monsterHp <= c.monsterMaxHp * 0.2,
  };
  let book: Book = plan.opening;
  for (const [key] of CONDITIONS) {
    const target = plan.when[key];
    if (matches[key] && target !== 'skip') {
      book = target;
      break;
    }
  }
  const swapped = c.book && c.book !== book;
  if (swapped) {
    c.swaps = (c.swaps ?? 0) + 1;
    c.scrollHits = 0;
  }
  if (c.book !== book && plan[book][0] === 0 && c.hunterNextAttackMs > 0) {
    c.hunterNextAttackMs = 0;
  }
  c.book = book;
  c.silk = Math.min(2, (c.silk ?? 2) + ms / 10500);
  return swapped;
}

function display(c: Combat, name: string) {
  c.silkAction = name;
  c.silkUntil = c.elapsedMs + 2000;
}

export function silkDefense(c: Combat, type: WeaponType, plan = base) {
  const id = plan[c.book ?? plan.opening][3];
  if ((c.silk ?? 0) < 1 || plan.style === 'wait' || (id === 1 && c.actionLockMs > 0)) return 'hit';
  c.silk = (c.silk ?? 1) - 1;
  display(c, ARTS[type][3][id]);
  if (id === 2) refill(c, 35);
  return id === 1 ? 'native' : 'roll';
}

function advanceResource(c: Combat, type: WeaponType, refund: boolean) {
  switch (type) {
    case 'longsword':
      if (c.weaponStage < 3) c.weaponGauge = Math.min(100, c.weaponGauge + (refund ? 45 : 20));
      break;
    case 'insect_glaive':
      if (refund) c.weaponStage = Math.min(3, c.weaponStage + 1);
      else if (c.weaponStage < 3) c.weaponGauge = Math.min(100, c.weaponGauge + 50);
      break;
    case 'dual_blades':
      if (refund) c.weaponSpecialBuffMs += 1800;
      else if (!c.weaponStage) c.weaponGauge = Math.min(100, c.weaponGauge + 45);
      break;
    case 'light_bowgun':
      if (refund) c.hunterNextAttackMs -= 320;
      else c.weaponStage = Math.max(0, c.weaponStage - 1);
      break;
    case 'heavy_bowgun':
      if (refund) c.weaponSpecialBuffMs = Math.min(8000, c.weaponSpecialBuffMs + 300);
      else if (!c.weaponStage) c.weaponGauge = Math.min(100, c.weaponGauge + 30);
      break;
    case 'switch_axe':
      c.weaponGauge = Math.min(100, c.weaponGauge + 25);
      break;
    case 'lance':
      if (refund) refill(c, 18);
      else c.weaponSpecialBuffMs = 1800;
      break;
    case 'gunlance':
      if (refund) c.weaponCooldownMs = Math.max(0, c.weaponCooldownMs - 3000);
      else c.weaponStage = Math.min(6, c.weaponStage + 1);
      break;
    case 'hunting_horn':
      if (refund) c.weaponSpecialBuffMs += 3500;
      else c.weaponStage = Math.min(3, c.weaponStage + 1);
      break;
    default: {
      const max = type === 'charge_blade' ? 5 : type === 'bow' || type === 'sns' ? 3 : 2;
      c.weaponStage = Math.min(max, c.weaponStage + 1);
      c.weaponGauge = Math.round((100 * c.weaponStage) / max);
    }
  }
}

export function applyBooks(
  c: Combat,
  type: WeaponType,
  cycle: ReturnType<typeof advanceCycle>,
  allowed: boolean,
  plan: ScrollPlan = base,
) {
  const ids = plan[c.book ?? plan.opening];
  const [open, chain, power, , art] = ids;
  const hits = (c.scrollHits = (c.scrollHits ?? 0) + 1);
  const move = (slot: number) => display(c, ARTS[type][slot][ids[slot]]);
  if (hits === 1) {
    if (open === 1) {
      cycle.motion *= 1.18;
      cycle.part *= 2;
    }
    if (open === 2) {
      refill(c, 20);
      c.silk = Math.min(2, c.silk! + 0.5);
    }
    move(0);
  } else if (!(hits % 3)) {
    if (!chain) cycle.motion += 0.22;
    if (chain === 1) {
      cycle.part *= 1.55;
      cycle.ko *= 1.6;
    }
    if (chain === 2) {
      refill(c, 12);
      c.actionLockMs *= 0.5;
    }
    move(1);
  }
  if ((!power && !cycle.special && hits % 5 === 1) || (power === 1 && cycle.special)) {
    advanceResource(c, type, !!power);
    move(2);
  }
  if (power === 2 && cycle.special) {
    refill(c, 25);
    c.silk = Math.min(2, c.silk! + 0.5);
    move(2);
  }
  const down = grounded(c);
  const cost = art ? 2 : 1;
  const reserve = plan.style === 'balanced' && !down ? 1 : 0;
  if (!allowed || plan.style === 'guard' || (plan.style === 'wait' && !down) || c.silk! < cost + reserve) return;
  c.silk! -= cost;
  if (!art) {
    cycle.motion += 0.46;
    cycle.delay *= 0.85;
  }
  if (art === 1) cycle.motion += down ? 1.85 : 1.18;
  if (art === 2) {
    cycle.motion += 0.8;
    cycle.part *= 2.2;
    cycle.ko *= 2.2;
  }
  switch (type) {
    case 'greatsword':
      if (cycle.special) c.weaponStage = Math.max(c.weaponStage, 1);
      else if (c.weaponStage) cycle.part *= 1.45;
      break;
    case 'longsword':
      if (c.weaponStage === 3) c.woundProgress += 24;
      break;
    case 'sns':
      if (cycle.special || c.weaponStage >= 2) cycle.ko *= 1.7;
      break;
    case 'dual_blades':
      if (c.weaponStage) refill(c, 16);
      break;
    case 'hammer':
      if (c.downMs) c.downMs += 600;
      break;
    case 'hunting_horn':
      if (c.weaponSpecialBuffMs) c.npcSkillCooldownMs -= 2000;
      break;
    case 'lance':
      c.weaponSpecialBuffMs = 2400;
      break;
    case 'gunlance':
      c.weaponCooldownMs = Math.max(0, c.weaponCooldownMs - 4000);
      break;
    case 'switch_axe':
      if (c.weaponStage || cycle.special) cycle.element *= 1.4;
      else c.weaponGauge = Math.min(100, c.weaponGauge + 25);
      break;
    case 'charge_blade':
      if (c.weaponSpecialBuffMs) c.weaponStage = Math.min(5, c.weaponStage + 1);
      break;
    case 'insect_glaive':
      if (c.weaponStage === 3 || cycle.special) {
        cycle.motion += 0.35;
        cycle.part *= 1.25;
      }
      break;
    case 'light_bowgun':
      c.weaponStage = Math.max(0, c.weaponStage - 1);
      break;
    case 'heavy_bowgun':
      if (c.weaponStage) c.weaponSpecialBuffMs += 1000;
      else c.weaponGauge = Math.min(100, c.weaponGauge + 18);
      break;
    case 'bow':
      if (c.weaponStage === 3 || cycle.special) c.woundProgress += 30;
      break;
  }
  move(4);
  return c.silkAction;
}

export function bookEstimate(plan = base) {
  const rate = (book: Book) => {
    const [open, chain, power, , art] = plan[book];
    return (
      [1.013, 1.01, 1][open] *
      [1.045, 1.01, 1][chain] *
      [1.03, 1.035, 1.01][power] *
      (1 + { rush: 1, balanced: 0.7, guard: 0, wait: 0.35 }[plan.style] * [0.06, 0.07, 0.04][art])
    );
  };
  const opening = rate(plan.opening);
  return 0.78 * opening + 0.22 * (plan.when.down === 'skip' ? opening : rate(plan.when.down));
}
