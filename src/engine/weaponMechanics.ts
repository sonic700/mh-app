import type { ComputedWeaponTalents } from './weaponTalents';
import type { GameState, HunterDerivedStats, MonsterDefinition, TargetPart } from '../types/game';
import { proc, punish } from './combatWindows';
import { BLADES, HELM, MOVES } from '../data/weaponActions';
import { spendForMove } from './stamina';
import type { ActiveCombatState, WeaponPlan, WeaponType } from '../types/game';

// 估算以持续输出为基准，不假定反击必定触发。
export const CYCLE_FACTOR: Record<WeaponType, number> = {
  greatsword: 1.4, longsword: 1.38, sns: 1.16, dual_blades: 1.24, hammer: 1.32,
  hunting_horn: 1.12, lance: 1.17, gunlance: 1.43, switch_axe: 1.32, charge_blade: 1.28,
  insect_glaive: 1.49, light_bowgun: 1.04, heavy_bowgun: 1.14, bow: 1.32,
};

export function songMultiplier(type: WeaponType, c: Partial<ActiveCombatState>) {
  return type === 'hunting_horn' && (c.weaponSpecialBuffMs ?? 0) > 0 ? 1.12 : 1;
}

export function interruptWeapon(type: WeaponType, c: ActiveCombatState) {
  if (type === 'greatsword' || type === 'sns') c.weaponStage = c.weaponGauge = 0;
}

export function advanceCycle(type: WeaponType, c: ActiveCombatState, plan: WeaponPlan, allowed: boolean) {
  const move = MOVES[type];
  let motion = 1, element = 1, delay = 1, shell = 0, ko = 1, part = 1;
  let tag: string | undefined;
  let special = false;
  const n = c.weaponStage;
  const stage = (value: number, max: number) => {
    c.weaponStage = value;
    c.weaponGauge = Math.round(value * 100 / max);
  };
  const release = () => {
    if (!allowed || !spendForMove(c, move.cost, plan.reserve)) return false;
    special = true;
    motion = move.motion;
    tag = move.name;
    c.actionLockMs = move.lock;
    return true;
  };
  switch (type) {
    case 'longsword': {
      const execute = plan.execute && c.monsterHp < c.monsterMaxHp * .15;
      if (n >= (execute ? 2 : plan.level) && release()) {
        motion = n === 3 ? move.motion : HELM.yellow;
        if (plan.follow) {
          motion += HELM.follow;
          c.actionLockMs += HELM.followLock;
        }
        c.weaponStage -= plan.follow ? 2 : 1;
        c.weaponGauge = 0;
        tag = '登龙' + (plan.follow ? '追击' : '') + ' · ' + BLADES[n] + '→' + BLADES[c.weaponStage];
        delay = plan.follow ? 1.85 : 1.45;
        part = 1.5;
      } else {
        motion = [1, 1.05, 1.1, 1.2][n];
        delay = [1, 1, .95, .85][n];
        if (n === 3) tag = '红刃连斩';
        else if ((c.weaponGauge += 30) >= 100) {
          c.weaponStage++;
          c.weaponGauge = 0;
          tag = '气刃大回旋 · ' + BLADES[n + 1];
        }
      }
      break;
    }
    case 'greatsword':
      if (n >= plan.level - 1 && release()) {
        if (plan.level === 2) { motion = 1.8; tag = '强蓄力斩'; }
        part = 1.6;
        stage(0, 2);
      } else stage(Math.min(n + 1, plan.level - 1), plan.level - 1);
      break;
    case 'sns':
      if (n >= 3 && release()) { stage(0, 3); ko = 1.5; }
      else stage(Math.min(n + 1, 3), 3);
      break;
    case 'dual_blades':
      if (!n) {
        if (c.weaponCooldownMs) { motion = 1.12; tag = '鬼人强化'; }
        if (!c.exhausted) c.weaponGauge = Math.min(100, c.weaponGauge + 26);
        if (c.weaponGauge === 100 && c.stamina >= plan.level) {
          c.weaponStage = 1;
          tag = '鬼人化';
        }
      } else {
        delay = .8;
        element = 1.25;
        if (n === 4 && release()) {
          delay = 1.65;
          element = 2.1;
          c.weaponStage = 1;
        } else c.weaponStage = Math.min(n + 1, 4);
        if (c.weaponSpecialBuffMs) { motion *= 1.2; tag ??= '蓝鬼人'; }
      }
      break;
    case 'hammer':
      if (n === 2 && release()) { stage(0, 2); ko = 2.1; part = 1.65; }
      else stage(Math.min(2, n + 1), 2);
      break;
    case 'hunting_horn':
      if (n === 3 && release()) {
        c.weaponSpecialBuffMs = 8000;
        delay = 1.32;
        stage(0, 3);
      } else stage(Math.min(n + 1, 3), 3);
      break;
    case 'lance':
      stage((n + 1) % 3, 3);
      if (c.weaponSpecialBuffMs && release()) c.weaponSpecialBuffMs = 0;
      else if (!c.weaponStage) { motion = 1.35; tag = '三连突'; }
      break;
    case 'gunlance':
      if (n >= plan.level) {
        if (!c.weaponCooldownMs && release()) {
          c.weaponCooldownMs = 12000;
          shell = .58 + n * .09;
          delay = 1.55;
        } else {
          shell = n * .14;
          tag = '全弹发射';
          delay = 1.25;
        }
        stage(0, plan.level);
      } else stage(n + 1, plan.level);
      break;
    case 'switch_axe':
      if (!n) {
        c.weaponGauge = Math.min(100, c.weaponGauge + 34);
        if (c.weaponGauge === 100) c.weaponStage = 1;
      } else if (c.weaponGauge <= 75 && release()) {
        element = 2;
        delay = 1.35;
        stage(0, 1);
      } else if (c.weaponGauge === 25 && plan.timing !== 'hold') {
        tag = '斧击留能';
      } else {
        motion = 1.3;
        tag = '剑形态';
        c.weaponGauge -= 25;
        if (!c.weaponGauge) c.weaponStage = 0;
      }
      break;
    case 'charge_blade':
      if (plan.redShield && !c.weaponSpecialBuffMs && n > 0) {
        c.weaponSpecialBuffMs = 18000;
        stage(n - 1, 5);
        tag = '红盾';
      } else if (n >= plan.level && release()) {
        const left = plan.keepBottle ? 1 : 0;
        motion = 1 + (move.motion - 1) * (n - left) / 5;
        element = 1 + (n - left) * .25;
        delay = 1.32;
        stage(left, 5);
      } else stage(Math.min(n + 1, 5), 5);
      break;
    case 'insect_glaive':
      if (n === 3 && release()) {
        stage(0, 3);
        part = 1.75;
        delay = 1.25;
      } else {
        motion = n === 3 ? 1.2 : n ? 1.15 : 1;
        delay = n >= 2 ? .85 : 1;
        if (n < 3 && (c.weaponGauge += 50) >= 100) {
          c.weaponStage++;
          c.weaponGauge = 0;
          tag = ['红灯', '红白灯', '三灯齐亮'][n];
        }
      }
      break;
    case 'light_bowgun':
      if (6 - n <= plan.level && 6 - n >= 2 && release()) {
        motion += (4 - n) * .75;
        element = 1.7;
        delay = 2.05 + .35 * (4 - n);
        stage(0, 6);
      } else if (n === 5) {
        delay = 2;
        tag = '装填';
        stage(0, 6);
      } else stage(n + 1, 6);
      break;
    case 'heavy_bowgun':
      if (!n && c.weaponGauge >= 100 && release()) {
        c.weaponStage = 1;
        c.weaponSpecialBuffMs = 6000;
      }
      if (c.weaponStage) {
        motion = move.motion;
        delay = 1 / 1.8;
        tag = move.name;
        c.weaponGauge = Math.ceil(c.weaponSpecialBuffMs / 60);
      } else c.weaponGauge = Math.min(100, c.weaponGauge + 18);
      break;
    case 'bow':
      if (n === 3 && release()) {
        element = 1.65;
        delay = 1.35;
        stage(0, 3);
      } else {
        motion = [1, 1.1, 1.25, 1.25][n];
        tag = ['追踪箭', '蓄力', '满弦', '满弦'][n];
        stage(Math.min(3, n + 1), 3);
      }
      break;
  }
  if (special) c.actionName = tag ?? move.name;
  return { motion, element, delay, tag, shell, part, ko, special };
}

export function cycleStatus(type: WeaponType, c: ActiveCombatState) {
  const n = c.weaponStage;
  const seconds = Math.ceil(c.weaponSpecialBuffMs / 1000);
  const status: Record<WeaponType, string> = {
    longsword: BLADES[n] + (n === 3 ? ' · 登龙就绪' : ' · 练气 ' + c.weaponGauge + '%'),
    greatsword: '蓄力 ' + c.weaponGauge + '%',
    sns: '剑盾连击 ' + n + '/3',
    dual_blades: n ? (seconds ? '蓝鬼人 ' + seconds + 's' : '鬼人化') + ' · 乱舞 ' + (n - 1) + '/3' :
      (c.weaponCooldownMs ? '鬼人强化 · ' : '') + '充能 ' + c.weaponGauge + '%',
    hammer: '浑身蓄力 ' + n + '/2',
    hunting_horn: '音符 ' + n + '/3' + (seconds ? ' · 战歌 ' + seconds + 's' : ''),
    lance: seconds ? '反击就绪 ' + seconds + 's' : '连刺 ' + n + '/3',
    gunlance: '装填 ' + n + ' 发 · 龙击炮' + (c.weaponCooldownMs ? Math.ceil(c.weaponCooldownMs / 1000) + 's' : '可用'),
    switch_axe: (n ? '剑形态 ' : '斧形态 ') + c.weaponGauge + '%',
    charge_blade: '能量瓶 ' + n + '/5' + (seconds ? ' · 红盾 ' + seconds + 's' : ''),
    insect_glaive: ['采灯中', '红灯', '红白灯', '三灯齐亮'][n],
    light_bowgun: '余弹 ' + (6 - n) + '/6',
    heavy_bowgun: n ? '机关龙弹 · 护盾关闭 ' + seconds + 's' : '龙热 ' + c.weaponGauge + '%',
    bow: ['追踪箭就绪', '追踪标记', '蓄力', '满弦'][n],
  };
  const pct = type === 'light_bowgun' ? 100 - c.weaponGauge :
    (type === 'insect_glaive' || type === 'longsword') && n === 3 ? 100 : c.weaponGauge;
  const color = type === 'longsword' ? ['#b1aeab', '#f5f5f4', '#facc15', '#fb7185'][n] : '#81d5cb';
  return { text: status[type], pct, color };
}

// 固有反应和主动翻滚互斥。无盾武器不会通过战术获得盾牌。
export const REACTIONS: Record<WeaponType, { rate: number; shield?: boolean; evade?: boolean }> = {
  greatsword: { rate: .28 }, longsword: { rate: .26 }, sns: { rate: .38, shield: true },
  hammer: { rate: 0 }, hunting_horn: { rate: 0 }, switch_axe: { rate: 0 },
  dual_blades: { rate: .32, evade: true }, insect_glaive: { rate: .24, evade: true },
  bow: { rate: .18, evade: true }, light_bowgun: { rate: .22, evade: true },
  heavy_bowgun: { rate: .3, shield: true }, lance: { rate: .45, shield: true },
  gunlance: { rate: .3, shield: true }, charge_blade: { rate: .25, shield: true },
};

// Resolve once per weapon action, not per frame or per auxiliary hit.
export function talentAction(state: GameState, c: ActiveCombatState, stats: HunterDerivedStats,
  monster: MonsterDefinition, talents: ComputedWeaponTalents, target: TargetPart | 'weak', special: boolean, prevStage: number) {
  const t = talents.triggers;
  const n = c.talentHits = (c.talentHits ?? 0) + 1;
  const down = c.downMs > 0 || c.stunRemainingMs > 0;
  const chain = c.talentChain = Math.min(6, (c.talentChain ?? 0) + 1);
  let delay = 1, part = 1, extra = 0, motion = 1;
  const fire = (key: Parameters<typeof t.get>[0]) => proc(c, t.get(key)!);
  if (t.has('brace') && c.bigAttackChargeMs) c.actionLockMs = Math.min(180, c.actionLockMs);
  if (t.has('rapid') && !special && n % 3 === 0) { delay *= .55; fire('rapid'); }
  if (t.has('four') && n % 4 === 0) { extra += stats.trueRaw * .55; part += .7; fire('four'); }
  if (t.has('focus') && c.lastTarget === target) part += .7;
  if (t.has('cut') && n % 3 === 0) { c.woundProgress += 22; part += 1; fire('cut'); }
  if (t.has('smash') && (target === 'break' || c.bigAttackChargeMs)) part += 1;
  if (t.has('stun') && (target === 'head' || target === 'weak')) c.koProgress += 18;
  if (t.has('heal') && n % 4 === 0) { state.hunterHp = Math.min(stats.maxHp, state.hunterHp + stats.maxHp * .06); fire('heal'); }
  if (t.has('song') && n % 3 === 0) { c.npcNextAttackMs = 0; c.npcSkillCooldownMs -= 1500; fire('song'); }
  if (t.has('stamina') && n % 3 === 0) { c.stamina = Math.min(100, c.stamina + 25); c.exhausted = false; }
  if (t.has('recharge') && special) { c.weaponCooldownMs *= .6; delay *= .7; fire('recharge'); }
  if (t.has('dive') && down && special) { motion += .5; c.downMs += 450; fire('dive'); }
  if (t.has('shell') && n % 3 === 0) { extra += .54 * stats.trueRaw; fire('shell'); }
  if (t.has('mark') && n % 5 === 0) { part += 1.8; extra += stats.trueRaw; fire('mark'); }
  if (t.has('burst') && special) { motion += chain * .12; c.talentChain = 0; fire('burst'); }
  if (t.has('store')) {
    if (!special) c.storedHits = Math.min(4, (c.storedHits ?? 0) + 1);
    else { motion += (c.storedHits ?? 0) * .14; c.storedHits = 0; fire('store'); }
  }
  if (c.riposteMs) {
    if (t.has('evade')) { extra += stats.trueRaw * .62; fire('evade'); }
    if (t.has('reflect')) { extra += monster.attack * 1.35; fire('reflect'); }
    if (t.has('parry') && c.bigAttackChargeMs) punish(c, 3600, '反击打断');
    c.riposteMs = 0;
  }
  if (t.has('flight')) {
    if (special) c.weaponStage = Math.max(c.weaponStage, 1);
    delay *= 1 - Math.min(.18, (c.aerialStacks ?? 0) * .03);
  }
  if (t.has('dance')) delay *= 1 - chain * .045;
  if (t.has('plunge') && special && down) { motion += .85; fire('plunge'); }
  if (t.has('sacrifice') && special) { c.weaponStage = c.weaponGauge = 0; motion += .9; fire('sacrifice'); }
  else if (t.has('lights') && special) { c.weaponStage = 2; c.weaponGauge = 50; fire('lights'); }
  if (t.has('extract') && n % 2 === 0 && c.weaponStage < 3) { c.weaponStage++; c.weaponGauge = 0; fire('extract'); }
  if (t.has('bug')) extra += stats.trueRaw * .17;
  if (t.has('pierce') && prevStage === 3) { extra += stats.trueRaw * .56; fire('pierce'); }
  if (t.has('dust') || t.has('cloud')) {
    c.powder = (c.powder ?? 0) + 1;
    if (c.powder >= (t.has('cloud') ? 3 : 4)) {
      c.powder = 0;
      extra += stats.trueRaw * (t.has('dust') ? .95 : .55) * (1 + talents.shellPct / 100);
      fire(t.has('cloud') ? 'cloud' : 'dust');
    }
  }
  if (t.has('chainDust') && (down || c.partBroken) && n % 3 === 0) { extra += stats.trueRaw * .65; fire('chainDust'); }
  return { delay, part, motion, extra: Math.round(extra) };
}
