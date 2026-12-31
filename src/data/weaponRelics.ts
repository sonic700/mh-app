import type { ActiveCombatState } from '../types/game';
import type { advanceCycle } from '../engine/weaponMechanics';

export const RELICS = [
  ['回音石', '每次切书后首击追加一段冲击'],
  ['青丝结', '绝招回复半只翔虫'],
  ['逆鳞', '怪物愤怒时攻击间隔缩短 20%'],
  ['破城槌', '未破位时破坏积累翻倍，破位后伤害 +15%'],
  ['霜钉', '倒地时追击伤害 +40%'],
  ['沸血', '虫技追加一段斩击'],
  ['旅人铃', '战胜后恢复 18% 体力'],
  ['寻金针', '战胜后多得 3 木材'],
  ['虫笛', '战胜精英后多得 2 枚卵'],
  ['磐石', '眩晕积累翻倍'],
  ['风车', '每三击回复 18 耐力'],
  ['断潮', '怪物蓄力时破位与伤害翻倍'],
  ['朱砂', '朱书每四击追加追击'],
  ['苍玉', '苍书绝招缩短一半硬直'],
  ['余烬', '怪物濒死时攻击间隔减半'],
] as const;

export function applyRelics(c: ActiveCombatState, move: ReturnType<typeof advanceCycle>, silk: boolean) {
  for (const id of c.expeditionBuffs ?? []) {
    switch (id) {
      case 0:
        if (c.swaps && c.scrollHits === 1) move.motion += 1;
        break;
      case 1:
        if (move.special) c.silk = Math.min(2, (c.silk ?? 0) + 0.5);
        break;
      case 2:
        if (c.enraged) move.delay *= 0.8;
        break;
      case 3:
        if (c.partBroken) move.motion *= 1.15;
        else move.part *= 2;
        break;
      case 4:
        if (c.downMs || c.stunRemainingMs) move.motion *= 1.4;
        break;
      case 5:
        if (silk) move.motion += 0.9;
        break;
      case 9:
        move.ko *= 2;
        break;
      case 10:
        if (c.scrollHits! % 3 === 0) c.stamina = Math.min(100, c.stamina + 18);
        break;
      case 11:
        if (c.bigAttackChargeMs) {
          move.motion *= 2;
          move.part *= 2;
        }
        break;
      case 12:
        if (c.book === 'red' && c.scrollHits! % 4 === 0) move.motion += 0.7;
        break;
      case 13:
        if (c.book === 'blue' && move.special) c.actionLockMs *= 0.5;
        break;
      case 14:
        if (c.monsterHp < c.monsterMaxHp * 0.2) move.delay *= 0.5;
        break;
    }
  }
}
